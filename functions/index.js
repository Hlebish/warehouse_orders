const { onDocumentCreated, onDocumentUpdated, onDocumentDeleted } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onRequest, onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { setGlobalOptions } = require('firebase-functions/v2/options');
const { logger } = require('firebase-functions');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp, FieldPath } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { createHash, randomBytes } = require('crypto');
const { directPushEventId } = require('./direct-push-id');
const { forwardedRecipients } = require('./forwarded-context');
const { serverManagedPush, orderEvent, entryEvent } = require('./order-notification-events');
const {isRoutine,appendOrderPush,dispatchOrderPush}=require('./order-push-batches');
const {createInspectionHandlers}=require('./inspection-items');
const { normalizeBuybackArticle, resolveBuybackArticle, buybackArticleQuantities, buybackShippableArticles } = require('./buyback-articles');

initializeApp();
const db = getFirestore();
const messaging = getMessaging();
const ORDER_NOTIFICATION_CATEGORIES = new Set(['assembly', 'defects', 'status', 'editing', 'comments', 'questions', 'decisions']);
const IMMEDIATE_NOTIFICATION_CATEGORIES = new Set(['defects', 'questions', 'decisions', 'replies']);
// Keep in sync with validOrderArticles in firestore.rules. Imported orders must
// remain editable and collectable by ordinary warehouse staff.
const ORDER_ARTICLE_LIMIT = 500;
function canAccessBuybackProfile(profile = {}) {
  return profile.active === true && (profile.admin === true || ['accountant', 'chief_accountant', 'director'].includes(profile.role));
}
function timestampKey(value) {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return String(value || '');
}
function orderVersionKey(order = {}) {
  return timestampKey(order.updatedAt) || `${timestampKey(order.createdAt)}|${String(order.status || '')}`;
}
function notificationTagFor(data, eventId, category, target, recipientUserId) {
  const urgent = data.forceAll === true || data.isMention === true || data.isReply === true || data.isUrgent === true || data.buybackItemId || IMMEDIATE_NOTIFICATION_CATEGORIES.has(category);
  if (urgent || data.groupMessageId || data.orderBatchDelivery===true) return `event-${eventId}`;
  const scope = recipientUserId ? `recipient:${recipientUserId}` : 'broadcast';
  const digest = createHash('sha1').update(`${target}:${category}:${scope}`).digest('hex').slice(0, 24);
  return `warehouse-${digest}`;
}
async function registerNotificationBurst(notificationTag, eventId, category) {
  if (notificationTag.startsWith('event-')) return 1;
  const ref = db.collection('pushNotificationState').doc(notificationTag);
  return db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    const data = snap.data() || {};
    const recent = Date.now() - (Number(data.lastAt) || 0) <= 60000;
    const seenEvents = Array.isArray(data.eventIds) ? data.eventIds : [];
    const alreadyCounted = seenEvents.includes(eventId);
    const count = alreadyCounted ? Number(data.eventCount) || 1 : recent ? (Number(data.eventCount) || 0) + 1 : 1;
    tx.set(ref, {
      category,
      eventCount: count,
      eventIds: alreadyCounted ? seenEvents : [...seenEvents, eventId].slice(-50),
      lastAt: alreadyCounted ? Number(data.lastAt) || Date.now() : Date.now(),
      expiresAt: Date.now() + 60000,
      updatedAt: FieldValue.serverTimestamp()
    }, { merge: true });
    return count;
  });
}
function pluralRu(value, one, few, many) {
  const n = Math.abs(Number(value) || 0) % 100;
  const last = n % 10;
  return n > 10 && n < 20 ? many : last > 1 && last < 5 ? few : last === 1 ? one : many;
}
function notificationCopy(data, count, category) {
  if(data.orderBatchDelivery===true)return {title:String(data.title||'Заказы · Склад'),body:String(data.body||'Новое изменение')};
  if (data.forwardedContext && data.directChatThreadId) {
    return {title:(data.forwardedContext.isUrgent?'🚨 Срочно · ':'')+(data.forwardedContext.isReply?'Вам ответили':'Вас упомянули'),body:String(data.body||'').slice(0,500)};
  }
  if (data.directChatThreadId) {
    const rawSender = String(data.title || 'Сотрудник').trim();
    const sender = rawSender.replace(/^🚨\s*СРОЧНОЕ\s+ЛИЧНОЕ\s+СООБЩЕНИЕ\s*·\s*/iu, '') || 'Сотрудник';
    const message = String(data.body || 'Новое сообщение').trim();
    return {
      title: data.isUrgent === true ? '🚨 Срочное личное сообщение' : 'Личное сообщение',
      body: `${sender}: ${message}`.slice(0, 500)
    };
  }
  const titles = { orders: 'Новые заказы', assembly: 'Сборка заказов', status: 'Изменения статусов', editing: 'Изменения заказов', comments: 'Новые комментарии', chat: 'Общий чат', likes: 'Реакции в чате' };
  const counts = {
    orders: ['новый заказ', 'новых заказа', 'новых заказов'],
    assembly: ['обновление сборки', 'обновления сборки', 'обновлений сборки'],
    status: ['изменение статуса', 'изменения статуса', 'изменений статуса'],
    editing: ['изменение заказа', 'изменения заказа', 'изменений заказа'],
    comments: ['новый комментарий', 'новых комментария', 'новых комментариев'],
    chat: ['новое сообщение', 'новых сообщения', 'новых сообщений'],
    likes: ['новая реакция', 'новых реакции', 'новых реакций']
  };
  if (count <= 1) return { title: String(data.title || 'Заказы · Склад'), body: String(data.body || 'Новое изменение в заказе.') };
  const forms = counts[category] || ['обновление', 'обновления', 'обновлений'];
  const orderNumber = String(data.orderNumber || '').trim();
  const rawBody = String(data.body || '').trim();
  const lastBody = rawBody.replace(/^За короткое время:[^.]*\.\s*/u, '').trim();
  const detail = lastBody
    ? ` Последнее: ${orderNumber ? `заказ № ${orderNumber} · ` : ''}${lastBody}`
    : orderNumber ? ` Последнее изменение — заказ № ${orderNumber}.` : '';
  return {
    title: titles[category] || 'Обновления заказов',
    body: `За последнюю минуту: ${count} ${pluralRu(count, ...forms)}.${detail}`.slice(0, 500)
  };
}
function notificationCategoryEnabled(settings = {}, category = 'orders') {
  if (settings[category] !== undefined) return settings[category] !== false;
  return !(ORDER_NOTIFICATION_CATEGORIES.has(category) && settings.orders === false);
}
const oneCImportKey = defineSecret('ONE_C_API_KEY');

setGlobalOptions({
  region: 'europe-west1',
  memory: '256MiB',
  timeoutSeconds: 60,
  maxInstances: 5
});

const INVALID_TOKEN_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token'
]);

async function claimEvent(ref) {
  return db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists) return false;

    const data = snap.data() || {};
    if (data.sentAt) return false;

    if (data.processingAt) {
      const started = data.processingAt instanceof Timestamp
        ? data.processingAt.toMillis()
        : Date.parse(data.processingStartedAt || '');
      if (Number.isFinite(started) && Date.now() - started < 120000) throw new Error('Push event lease is active; retry after the current worker finishes.');
    }

    tx.update(ref, {
      processingAt: FieldValue.serverTimestamp(),
      processingStartedAt: new Date().toISOString()
    });
    return data;
  });
}

async function markDone(ref, fields) {
  await ref.update({
    ...fields,
    sentAt: FieldValue.serverTimestamp(),
    processingAt: FieldValue.delete(),
    processingStartedAt: FieldValue.delete()
  });
}

async function createNotificationHistory(data, eventId) {
  const category = ['orders', 'assembly', 'defects', 'status', 'editing', 'comments', 'questions', 'decisions', 'chat', 'replies', 'likes'].includes(data.category)
    ? data.category
    : (data.target === 'chat' ? 'chat' : 'orders');
  const recipientUserId = String(data.recipientUserId || '');
  const authorId = String(data.authorId || '');
  const mentionRecipientIds = new Set(Array.isArray(data.mentionRecipientIds)?data.mentionRecipientIds.map(String):[]);
  // For a direct notification, read only the recipient profile instead of querying
  // the full active-user collection. Broadcasts still use the active-user query.
  const users = recipientUserId
    ? await db.collection('users').doc(recipientUserId).get().then(user =>
        user.exists && user.data()?.active === true ? [user] : [])
    : (await db.collection('users').where('active', '==', true).get()).docs;

  const writes=[];
  let count = 0;

  for (const user of users) {
    const profile = user.data() || {};
    const isMentionRecipient=mentionRecipientIds.has(user.id);
    if (data.buybackItemId && !canAccessBuybackProfile(profile)) continue;
    if (Array.isArray(data.excludedRecipientIds) && data.excludedRecipientIds.includes(user.id)) continue;
    if (authorId && user.id === authorId && !(data.forceAll === true && recipientUserId === user.id)) continue;
    const settings = profile.notificationSettings || {};
    if (!notificationCategoryEnabled(settings, category) && !data.isMention && !isMentionRecipient && !data.buybackItemId && data.forceAll !== true && !data.directChatThreadId) continue;

    const notificationRef = user.ref.collection('notifications').doc(eventId);
    writes.push(notificationRef.create({
      title: (isMentionRecipient&&data.target!=='chat'?`Вас упомянули в заказе № ${String(data.orderNumber||'').trim()}`:String(data.title || 'Заказы · Склад')).slice(0, 120),
      message: String(data.body || 'Новое изменение.').slice(0, 500),
      body: String(data.body || 'Новое изменение.').slice(0, 500),
      orderId: String(data.orderId || ''),
      orderNumber: String(data.orderNumber || ''),
      entryId: String(data.entryId || ''),
      target: data.target === 'chat' ? 'chat' : 'site',
      category,
      isMention: data.isMention === true || data.isMention === 'true' || isMentionRecipient,
      isReply: data.isReply === true || data.isReply === 'true',
      authorId: String(data.authorId || ''),
      directChatThreadId: String(data.directChatThreadId || ''),
      directMessageId: String(data.directMessageId || ''),
      ...(data.groupMessageId ? { groupMessageId: data.groupMessageId } : {}),
      isUrgent: data.isUrgent === true,
      notificationTag: notificationTagFor(data, eventId, category, data.target === 'chat' ? 'chat' : 'site', recipientUserId),
      expiresAt: Number(data.expiresAt) || null,
      eventId,
      ...(data.orderBatchDelivery===true?{batchCount:Number(data.batchCount)||1,batchCategories:Array.isArray(data.batchCategories)?data.batchCategories:[],batchEvents:Array.isArray(data.batchEvents)?data.batchEvents:[]}:{}),
      createdAt: FieldValue.serverTimestamp(),
      read: false
    }).catch(error=>{if(![6,'already-exists','ALREADY_EXISTS'].includes(error.code))throw error;}));
    count++;
  }
  await Promise.all(writes);
  return count;
}

async function collectTokens(category='orders', recipientUserId='', authorId='', forceAll=false, buybackOnly=false, directChat=false, mentionRecipientIds=[], excludedRecipientIds=[]) {
  // Direct notifications should never enumerate every employee's devices.
  const users = recipientUserId
    ? await db.collection('users').doc(recipientUserId).get().then(user =>
        user.exists && user.data()?.active === true ? [user] : [])
    : (await db.collection('users').where('active', '==', true).get()).docs;

  const mentionedUsers=new Set(Array.isArray(mentionRecipientIds)?mentionRecipientIds.map(String):[]);
  const eligibleUsers = users.filter(user => {
    const profile = user.data() || {};
    if (buybackOnly && !canAccessBuybackProfile(profile)) return false;
    if (excludedRecipientIds.includes(user.id)) return false;
    if (authorId && user.id === authorId && !(forceAll && recipientUserId === user.id)) return false;
    return forceAll || buybackOnly || directChat || mentionedUsers.has(user.id) || notificationCategoryEnabled(profile.notificationSettings || {}, category);
  });

  if (!eligibleUsers.length) return [];

  // A device can keep the same FCM token or installation ID after switching
  // accounts. Resolve ownership BEFORE filtering eligible users, otherwise a
  // stale registration under a colleague can deliver the author's own push.
  // Include inactive accounts for ownership; never deliver to them.
  const registrations = (await db.collectionGroup('pushTokens').get()).docs
    .filter(doc => /^users\/[^/]+\/pushTokens\/[^/]+$/.test(doc.ref.path))
    .map(doc => {
      const data = doc.data() || {};
      const userId = doc.ref.parent.parent.id;
      return {
        ref: doc.ref,
        token: String(data.token || ''),
        installationId: String(data.installationId || ''),
        appId: String(data.appId || ''),
        platform: data.appId === 'warehouse_orders_android' ? 'android' : 'web',
        updatedAt: String(data.updatedAt || ''),
        registeredAt: Date.parse(String(data.updatedAt || '')) || 0,
        userId
      };
    })
    .filter(item => item.token && ['warehouse_orders','warehouse_orders_android'].includes(item.appId));

  const tokenOwners = new Map(), installationOwners = new Map();
  function recordOwner(owners, key, item) {
    if (!key) return;
    const previous = owners.get(key);
    if (!previous || item.registeredAt > previous.at) {
      owners.set(key, { uid: item.userId, at: item.registeredAt });
    } else if (item.registeredAt === previous.at && previous.uid !== item.userId) {
      // Ambiguous ownership: fail closed instead of notifying the wrong user.
      owners.set(key, { uid: null, at: previous.at });
    }
  }
  for (const item of registrations) {
    recordOwner(tokenOwners, item.token, item);
    recordOwner(installationOwners, item.installationId, item);
  }

  const eligibleIds = new Set(eligibleUsers.map(user => user.id));
  const byInstallation = new Map(), byToken = new Map();
  for (const item of registrations) {
    if (!eligibleIds.has(item.userId) || tokenOwners.get(item.token)?.uid !== item.userId ||
      (item.installationId && installationOwners.get(item.installationId)?.uid !== item.userId)) continue;
    if (item.installationId) {
      const key = item.userId + ':' + item.installationId;
      const previous = byInstallation.get(key);
      if (!previous || (item.platform==='android'&&previous.platform!=='android') ||
        (item.platform===previous.platform&&item.registeredAt>=previous.registeredAt)) byInstallation.set(key,item);
    } else {
      const previous = byToken.get(item.token);
      if (!previous || item.registeredAt >= previous.registeredAt) byToken.set(item.token,item);
    }
  }

  const result = [];
  const usedTokens = new Set();
  for (const item of [...byInstallation.values(), ...byToken.values()]) {
    if (usedTokens.has(item.token)) continue;
    usedTokens.add(item.token);
    result.push(item);
  }

  // Chats reach every registered device; other categories keep the employee's preference.
  const tokensByUser = new Map();
  for (const item of result) {
    if (!tokensByUser.has(item.userId)) tokensByUser.set(item.userId, []);
    tokensByUser.get(item.userId).push(item);
  }
  const selected = [];
  for (const [userId, items] of tokensByUser) {
    const profile = users.find(user => user.id === userId)?.data() || {};
    if (forceAll || category==='chat' || directChat || profile.extraPhoneNotifications === true) {
      selected.push(...items);
    } else {
      items.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
      if (items[0]) selected.push(items[0]);
    }
  }
  return selected;
}

exports.import1COrder = onRequest(
  { secrets: [oneCImportKey] },
  async (req, res) => {
    res.set('Content-Type', 'application/json; charset=utf-8');
    res.set('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
      return res.status(405).json({ ok: false, error: 'POST required' });
    }

    const apiKey = String(req.get('x-1c-api-key') || '');
    if (!apiKey || apiKey !== oneCImportKey.value()) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }

    try {
      // Reject oversized payloads before processing or writing to Firestore.
      const rawBodySize = req.rawBody?.length;
      if (typeof rawBodySize === 'number' && rawBodySize > 1024 * 1024) {
        return res.status(413).json({ ok: false, error: 'Request too large' });
      }

      const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};
      const number = String(body.number || '').trim();
      const client = String(body.client || '').trim();
      const sourceId = String(body.externalId || number).trim();
      const sourceType = String(body.sourceType || 'Заказ покупателя').trim();
      const rawArticles = body.articles;

      if (!number || number.length > 120) {
        return res.status(400).json({ ok: false, error: 'number is required and must be at most 120 characters' });
      }
      if (client.length > 200) {
        return res.status(400).json({ ok: false, error: 'client must be at most 200 characters' });
      }
      if (!sourceId || sourceId.length > 180) {
        return res.status(400).json({ ok: false, error: 'externalId must be at most 180 characters' });
      }
      if (sourceType.length > 100) {
        return res.status(400).json({ ok: false, error: 'sourceType must be at most 100 characters' });
      }
      if (!Array.isArray(rawArticles) || rawArticles.length === 0 || rawArticles.length > ORDER_ARTICLE_LIMIT) {
        return res.status(400).json({ ok: false, error: `articles must contain between 1 and ${ORDER_ARTICLE_LIMIT} items` });
      }

      const articles = [];
      for (const item of rawArticles) {
        const article = String(item?.article || '').trim();
        const quantity = Number(item?.quantity ?? 1);
        if (!article || article.length > 120 || !Number.isFinite(quantity) || quantity < 1 || quantity > 1000000) {
          return res.status(400).json({ ok: false, error: 'Each article needs a valid code and quantity' });
        }
        articles.push({ article, quantity });
      }

      const orderRef = db.collection('orders').doc('1c_' + encodeURIComponent(sourceId));
      const now = new Date();
      const parsedDate = body.createdAt ? new Date(body.createdAt) : now;
      const createdAt = Number.isNaN(parsedDate.getTime()) ? now : parsedDate;

      const order = {
        number,
        client,
        status: 'Создан',
        articles,
        createdAt: Timestamp.fromDate(createdAt),
        createdBy: '1c',
        createdByName: '1С',
        updatedAt: FieldValue.serverTimestamp(),
        source: '1c',
        externalId: sourceId,
        sourceType
      };

      // Serialize concurrent retries for the same external ID. A read followed
      // by set/update outside a transaction could let two first imports race.
      const updated = await db.runTransaction(async transaction => {
        const existing = await transaction.get(orderRef);
        if (!existing.exists) {
          transaction.create(orderRef, order);
          return false;
        }
        // A repeated 1C delivery must retain collection flags on unchanged rows.
        const previous=existing.data().articles||[];
        transaction.update(orderRef, {
          number,
          client,
          articles:articles.map((line,i)=>previous[i]?.article===line.article&&previous[i]?.quantity===line.quantity?previous[i]:line),
          source: '1c',
          externalId: sourceId,
          sourceType,
          updatedBy: '1c',
          updatedByName: '1С',
          updatedAt: FieldValue.serverTimestamp()
        });
        return true;
      });

      logger.info('1C order imported', { number, sourceId, updated });
      return res.status(200).json({ ok: true, id: orderRef.id, number, updated });
    } catch (error) {
      logger.error('1C order import failed', { error: String(error?.message || error) });
      return res.status(500).json({ ok: false, error: 'Import failed' });
    }
  }
);


// Admin-only backfill for the safe staff directory. It imports every active warehouse
// profile regardless of the Firebase Authentication sign-in provider (Google or email/password).
exports.syncStaffDirectory = onCall(async request => {
  if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Требуется авторизация.');
  const actorSnap = await db.collection('users').doc(request.auth.uid).get();
  const actor = actorSnap.data() || {};
  if (!actorSnap.exists || actor.active !== true || !['warehouse', 'manager', 'chief_accountant', 'accountant', 'director'].includes(actor.role)) {
    throw new HttpsError('permission-denied', 'Активный профиль сотрудника не найден.');
  }

  const usersSnap = await db.collection('users').get();
  const activeProfiles = new Map();
  for (const userDoc of usersSnap.docs) {
    const profile = userDoc.data() || {};
    if (profile.active !== true || !['warehouse', 'manager', 'chief_accountant', 'accountant', 'director'].includes(profile.role)) continue;
    const roleLabels = { warehouse: 'Кладовщик', manager: 'Менеджер', chief_accountant: 'Главный бухгалтер', accountant: 'Бухгалтер', director: 'Директор' };
    activeProfiles.set(userDoc.id, {
      displayName: String(profile.displayName || roleLabels[profile.role]).slice(0, 100),
      role: profile.role,
      roleLabel: roleLabels[profile.role],
      active: true,
      avatarUrl: typeof profile.avatarUrl === 'string' ? profile.avatarUrl.slice(0, 1000) : ''
    });
  }

  const directorySnap = await db.collection('staffDirectory').get();
  let batch = db.batch();
  let writes = 0;
  for (const [uid, profile] of activeProfiles) {
    batch.set(db.collection('staffDirectory').doc(uid), profile, { merge: true });
    writes++;
    if (writes === 450) { await batch.commit(); batch = db.batch(); writes = 0; }
  }
  for (const staffDoc of directorySnap.docs) {
    if (activeProfiles.has(staffDoc.id)) continue;
    batch.set(staffDoc.ref, { active: false }, { merge: true });
    writes++;
    if (writes === 450) { await batch.commit(); writes = 0; }
  }
  if (writes) await batch.commit();
  const staff = [...activeProfiles.entries()].map(([uid, profile]) => ({ uid, ...profile }));
  logger.info('Staff directory synchronized', { actorUid: request.auth.uid, activeStaff: staff.length });
  // Return the sanitized directory directly. This avoids relying on a client
  // collection listener for the initial staff list while keeping presence realtime.
  return { ok: true, count: staff.length, staff };
});

// Read-only staff directory endpoint. The server is the sole source of active staff;
// clients never need direct access to the users collection or to write directory records.
exports.getStaffDirectory = onCall(async request => {
  if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Требуется авторизация.');
  const actorSnap = await db.collection('users').doc(request.auth.uid).get();
  const actor = actorSnap.data() || {};
  const allowedRoles = ['warehouse', 'manager', 'chief_accountant', 'accountant', 'director'];
  if (!actorSnap.exists || actor.active !== true || !allowedRoles.includes(actor.role)) {
    throw new HttpsError('permission-denied', 'Активный профиль сотрудника не найден.');
  }
  const usersSnap = await db.collection('users').get();
  const roleLabels = { warehouse: 'Кладовщик', manager: 'Менеджер', chief_accountant: 'Главный бухгалтер', accountant: 'Бухгалтер', director: 'Директор' };
  const staff = usersSnap.docs.flatMap(userDoc => {
    const profile = userDoc.data() || {};
    if (profile.active !== true || !allowedRoles.includes(profile.role)) return [];
    return [{
      uid: userDoc.id,
      displayName: String(profile.displayName || roleLabels[profile.role]).slice(0, 100),
      role: profile.role,
      roleLabel: roleLabels[profile.role],
      active: true,
      avatarUrl: typeof profile.avatarUrl === 'string' ? profile.avatarUrl.slice(0, 1000) : ''
    }];
  });
  return { ok: true, count: staff.length, staff };
});

// Read only the current employee's private conversation summaries. The client
// falls back to this endpoint if Firestore cannot authorize its inbox query.
exports.getDirectChatThreads = onCall(async request => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Требуется авторизация.');
  const profile = await db.collection('users').doc(uid).get();
  const allowedRoles = ['warehouse', 'manager', 'chief_accountant', 'accountant', 'director'];
  if (!profile.exists || profile.data()?.active !== true || !allowedRoles.includes(profile.data()?.role)) {
    throw new HttpsError('permission-denied', 'Активный профиль сотрудника не найден.');
  }
  const snapshot = await db.collection('directChats')
    .where('participants', 'array-contains', uid)
    .limit(100)
    .get();
  const millis = value => value?.toMillis?.() || (Number.isFinite(value) ? value : null);
  return {
    threads: snapshot.docs.map(item => {
      const data = item.data() || {};
      return {
        id: item.id,
        participants: Array.isArray(data.participants) ? data.participants.filter(value => typeof value === 'string') : [],
        lastMessage: String(data.lastMessage || '').slice(0, 180),
        lastSenderId: String(data.lastSenderId || ''),
        lastMessageAt: millis(data.lastMessageAt),
        updatedAt: millis(data.updatedAt)
      };
    })
  };
});

// All client notification requests pass through this callable. Admin SDK writes
// avoid brittle client-side pushQueue rule evaluation while preserving strict
// authentication, recipient, category and administrator checks.
exports.enqueueWarehousePush = onCall(async request => {
  if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Требуется авторизация.');
  const uid = request.auth.uid;
  const profileSnap = await db.collection('users').doc(uid).get();
  if (!profileSnap.exists || profileSnap.data()?.active !== true) {
    throw new HttpsError('permission-denied', 'Активный профиль сотрудника не найден.');
  }

  const input = request.data || {};
  const allowedCategories = new Set(['orders', 'assembly', 'defects', 'status', 'editing', 'comments', 'questions', 'decisions', 'chat', 'replies', 'likes']);
  const target = input.target === 'chat' ? 'chat' : input.target === 'site' ? 'site' : '';
  const category = String(input.category || '');
  const title = String(input.title || 'Заказы · Склад');
  const body = String(input.body || 'Новое изменение в заказе.');
  const orderId = String(input.orderId || '');
  const recipientUserId = String(input.recipientUserId || '');
  const requestedOrderVersion = String(input.orderVersion || '').slice(0, 200);
  const isDeletedOrder = input.isDeleted === true;
  const forceAll = input.forceAll === true;
  const directChatThreadId = String(input.directChatThreadId || '');
  const directMessageId = String(input.directMessageId || '');
  const entryId = String(input.entryId || '');
  let excludedRecipientIds=[];
  if (entryId && (!orderId || target !== 'site' || entryId.length > 128 || entryId.includes('/'))) throw new HttpsError('invalid-argument', 'Некорректная ссылка на запись заказа.');
  const isUrgent = input.isUrgent === true;
  if (input.mentionRecipientIds !== undefined && !Array.isArray(input.mentionRecipientIds)) {
    throw new HttpsError('invalid-argument', 'Получатели упоминания должны быть списком сотрудников.');
  }
  const mentionRecipientIds = [...new Set((Array.isArray(input.mentionRecipientIds)?input.mentionRecipientIds:[]).map(value=>String(value||'')).filter(Boolean))];
  if (mentionRecipientIds.length > 20 || mentionRecipientIds.some(id=>id.length>128)) {
    throw new HttpsError('invalid-argument', 'В комментарии можно упомянуть не более 20 сотрудников.');
  }
  if (mentionRecipientIds.length && (target !== 'site' || category !== 'comments' || !orderId || recipientUserId)) {
    throw new HttpsError('invalid-argument', 'Упоминания можно отправлять только с комментарием к заказу.');
  }
  if (directChatThreadId && (!recipientUserId || category !== 'replies' || target !== 'chat' || directChatThreadId.length > 300)) {
    throw new HttpsError('invalid-argument', 'Некорректный адрес личного сообщения.');
  }
  if (directMessageId && !directChatThreadId) throw new HttpsError('invalid-argument', 'Для личного сообщения не указан чат.');

  if (!target || !allowedCategories.has(category) || title.length < 1 || title.length > 120 || body.length > 500 || recipientUserId.length > 128) {
    throw new HttpsError('invalid-argument', 'Некорректные данные уведомления.');
  }
  if (forceAll && !(profileSnap.data()?.admin === true || profileSnap.data()?.role === 'director')) {
    throw new HttpsError('permission-denied', 'Тестовые уведомления доступны только администратору.');
  }

  if (recipientUserId) {
    const recipientSnap = await db.collection('users').doc(recipientUserId).get();
    if (!recipientSnap.exists || recipientSnap.data()?.active !== true) {
      throw new HttpsError('failed-precondition', 'Получатель не найден или отключён.');
    }
  }
  if (mentionRecipientIds.length) {
    const mentionProfiles=await Promise.all(mentionRecipientIds.map(id=>db.collection('users').doc(id).get()));
    if (mentionProfiles.some((profile,index)=>!profile.exists||profile.data()?.active!==true||mentionRecipientIds[index]===uid)) {
      throw new HttpsError('failed-precondition', 'Один из сотрудников для упоминания недоступен.');
    }
  }
  if (directMessageId) {
    const thread = await db.collection('directChats').doc(directChatThreadId).get();
    const participants = thread.data()?.participants;
    if (!thread.exists || !Array.isArray(participants) || !participants.includes(uid) || !participants.includes(recipientUserId)) {
      throw new HttpsError('permission-denied', 'Получатель не входит в этот личный чат.');
    }
    const directMessage = await thread.ref.collection('messages').doc(directMessageId).get();
    if (!directMessage.exists || directMessage.data()?.authorId !== uid) {
      throw new HttpsError('permission-denied', 'Личное сообщение не найдено или не принадлежит отправителю.');
    }
  }

  const orderCategories = new Set(['orders', 'assembly', 'defects', 'status', 'editing', 'comments', 'questions', 'decisions']);
  let orderVersion = '';
  let orderNumber = '';
  if (orderCategories.has(category)) {
    if (isDeletedOrder) {
      if (category !== 'editing' || target !== 'site' || !orderId || recipientUserId
        || !(profileSnap.data()?.admin === true || profileSnap.data()?.role === 'director')) {
        throw new HttpsError('permission-denied', 'Уведомление об удалении заказа доступно только администратору.');
      }
      orderNumber = String(input.orderNumber || '').slice(0, 80);
      if (!orderNumber) throw new HttpsError('invalid-argument', 'Для уведомления об удалении нужен номер заказа.');
    } else {
      if (target !== 'site' || !orderId || recipientUserId) {
        throw new HttpsError('invalid-argument', 'Для уведомления по заказу нужны сайт и действующий заказ.');
      }
      const orderSnap = await db.collection('orders').doc(orderId).get();
      if (!orderSnap.exists) throw new HttpsError('failed-precondition', 'Заказ для уведомления не найден.');
      const orderData = orderSnap.data() || {};
      orderVersion = requestedOrderVersion || orderVersionKey(orderData);
      orderNumber = String(orderData.number || '').slice(0, 80);
    }
  } else if (category === 'replies') {
    if (!recipientUserId || (target === 'site' && !orderId) || (target === 'chat' && orderId)) {
      throw new HttpsError('invalid-argument', 'Для ответа необходимо указать получателя и корректную цель.');
    }
    if (target === 'site' && !(await db.collection('orders').doc(orderId).get()).exists) {
      throw new HttpsError('failed-precondition', 'Заказ для ответа не найден.');
    }
  } else if (category === 'chat') {
    if (target !== 'chat' || (recipientUserId && !(forceAll && recipientUserId === uid))) {
      throw new HttpsError('invalid-argument', 'Некорректная цель чат-уведомления.');
    }
  } else if (category === 'likes') {
    if (target !== 'chat' || !recipientUserId) {
      throw new HttpsError('invalid-argument', 'Для лайка необходимо указать получателя чата.');
    }
  }

  if (entryId) {
    const entry = await db.collection('orders').doc(orderId).collection('entries').doc(entryId).get();
    if (!entry.exists || entry.data().authorId !== uid) throw new HttpsError('permission-denied', 'Запись заказа не найдена или принадлежит другому сотруднику.');
    if (category==='comments' && Array.isArray(entry.data().mentionUserIds)) excludedRecipientIds=entry.data().mentionUserIds.filter(id=>typeof id==='string').slice(0,20);
  }

  // Older clients also enqueue after writing chat and order messages. Their
  // creation triggers now own delivery and have deterministic event IDs.
  if (!forceAll && target === 'chat' && (category === 'chat' || (category === 'replies' && !directChatThreadId))) {
    return { ok: true, serverManaged: true };
  }
  if (serverManagedPush(input)) return { ok: true, serverManaged: true };
  const ref = directMessageId
    ? db.collection('pushQueue').doc(directPushEventId(directChatThreadId,directMessageId,uid,recipientUserId))
    : db.collection('pushQueue').doc();
  const now = Date.now();
  try { await ref.create({
    title,
    body,
    authorId: uid,
    orderId: isDeletedOrder ? '' : orderId,
    target,
    category,
    recipientUserId,
    mentionRecipientIds,
    excludedRecipientIds,
    orderNumber,
    isMention: input.isMention === true,
    isReply: input.isReply === true,
    directChatThreadId,
    directMessageId,
    entryId,
    isUrgent,
    isDeleted: isDeletedOrder,
    forceAll,
    orderVersion,
    createdAt: new Date(now).toISOString(),
    expiresAt: now + 60000,
    sentAt: null
  });
  } catch (error) {
    if (!directMessageId || ![6,'already-exists','ALREADY_EXISTS'].includes(error.code)) throw error;
  }
  return { ok: true, eventId: ref.id };
});


/** Mirror a saved public/order message into its addressed employee's pair thread.
 * The source, recipient, and deterministic ID make event retries idempotent.
 * Photos remain in the original, where the existing access rules apply.
 */
// Read-only diagnostics: never expose tokens, message content, or other users' events.
exports.getWarehousePushDiagnostic=onCall(async request=>{
 const uid=request.auth?.uid;if(!uid)throw new HttpsError('unauthenticated','Требуется авторизация.');
 const profile=await db.collection('users').doc(uid).get();
 if(!profile.exists||profile.data()?.active!==true)throw new HttpsError('permission-denied','Активный профиль не найден.');
 const eventId=String(request.data?.eventId||'');
 if(!eventId)return {protocol:2,version:'2026.11.27.03',persistedOrderEvents:true,orderPushBatching:true};
 if(eventId.length>128||eventId.includes('/'))throw new HttpsError('invalid-argument','Некорректный идентификатор события.');
 const snap=await db.collection('pushQueue').doc(eventId).get(),data=snap.data()||{};
 if(!snap.exists||data.authorId!==uid||data.recipientUserId!==uid||data.forceAll!==true)throw new HttpsError('permission-denied','Диагностика доступна только для собственного тестового уведомления.');
 const counts=value=>({selected:Number(value?.selected)||0,accepted:Number(value?.accepted)||0,failed:Number(value?.failed)||0});
 return {protocol:2,status:String(data.deliveryStatus||(data.processingAt?'processing':'pending')),done:!!data.sentAt,acceptedCount:Number(data.acceptedCount)||0,failedCount:Number(data.failedCount)||0,platformDelivery:data.platformDelivery?{web:counts(data.platformDelivery.web),android:counts(data.platformDelivery.android)}:null};
});

function forwardedMessageRefs(sourceRef, authorId, uid) {
  const participants = [authorId, uid].sort();
  const threadRef = db.collection('directChats').doc(participants.join('__'));
  const digest = createHash('sha256').update(JSON.stringify([sourceRef.path, uid])).digest('hex');
  const messageRef = threadRef.collection('messages').doc('forwarded-' + digest);
  const eventId = directPushEventId(threadRef.id, messageRef.id, authorId, uid);
  const noticeRef = db.collection('users').doc(uid).collection('notifications').doc(eventId);
  return { participants, threadRef, messageRef, eventId, noticeRef };
}

function groupReaders(message) {
  const readers = Array.isArray(message?.readBy) ? message.readBy : [];
  const acknowledged = Array.isArray(message?.urgentAckBy) ? message.urgentAckBy : [];
  return new Set([...readers, ...acknowledged]);
}

async function forwardAddressedMessage(snapshot,kind,orderId=''){
 if(!snapshot)return;
 const source=snapshot.data()||{},authorId=source.authorId;
 if(typeof authorId!=='string'||!authorId||authorId.includes('/')||(kind==='order'&&source.kind!=='comment'))return;
 const recipients=forwardedRecipients(source);
 if(!recipients.length)return;
 const [author,order]=await Promise.all([db.collection('users').doc(authorId).get(),orderId?db.collection('orders').doc(orderId).get():Promise.resolve(null)]);
 if(!author.exists||author.data()?.active!==true||(orderId&&!order?.exists))return;
 const name=String(source.authorName||author.data()?.displayName||'Сотрудник').slice(0,120);
 const text=String(source.text||'').trim().slice(0,1000)||'Фото в исходном сообщении';
 const createdAt=Timestamp.now();
 const sourceTime=source.createdAt instanceof Timestamp?source.createdAt.toMillis():Date.parse(String(source.createdAt||''));
 const orderNumber=String(order?.data()?.number||'').slice(0,80);
 // Do not use untrusted source IDs in document paths beyond their existing snapshot path.
 for(const recipient of recipients){
  const uid=recipient.uid;
  const {participants,threadRef,messageRef,eventId,noticeRef}=forwardedMessageRefs(snapshot.ref,authorId,uid);
  const group=kind==='chat';
  const forwardedContext={kind,messageId:snapshot.id,orderId,orderNumber,isReply:recipient.isReply,isMention:recipient.isMention,isUrgent:source.isUrgent===true};
  const label=(recipient.isReply?'Ответ':'Упоминание')+' · '+(kind==='order'?'Заказ № '+orderNumber:'Общий чат');
  const body=(name+': '+text).slice(0,500);
  await db.runTransaction(async tx=>{
   const [profile,thread,existing,live]=await Promise.all([
    tx.get(db.collection('users').doc(uid)),tx.get(threadRef),tx.get(messageRef),group?tx.get(snapshot.ref):null
   ]);
   if(!profile.exists||profile.data()?.active!==true||existing.exists||(group&&!live.exists))return;
   const read=group&&groupReaders(live.data()).has(uid);
   if(thread.exists&&JSON.stringify([...(thread.data()?.participants||[])].sort())!==JSON.stringify(participants))return;
   const at=Number.isFinite(sourceTime)?Timestamp.fromMillis(sourceTime):createdAt;
   tx.create(messageRef,{text,photos:[],authorId,authorName:name,createdAt:at,readBy:read?[authorId,uid]:[authorId],isUrgent:false,urgentAckBy:[],forwardedContext});
   const previousAt=thread.data()?.lastMessageAt;
   const threadData={updatedAt:createdAt,lastMessage:(label+': '+text).slice(0,180),lastMessageAt:at,lastSenderId:authorId};
   if(!thread.exists)tx.create(threadRef,{participants,createdAt,...threadData});
   else if(!previousAt||!(previousAt instanceof Timestamp)||previousAt.toMillis()<=at.toMillis())tx.update(threadRef,threadData);
   const title=((source.isUrgent===true?'🚨 СРОЧНО · ':'')+label).slice(0,120);
   const route=group
    ? {category:'chat',groupMessageId:snapshot.id}
    : {category:'replies',directChatThreadId:threadRef.id,directMessageId:messageRef.id,forwardedContext};
   const notification={title,body,authorId,orderId:'',target:'chat',...route,isMention:recipient.isMention,isReply:recipient.isReply,isUrgent:group&&source.isUrgent===true,expiresAt:Date.now()+60000};
   tx.create(noticeRef,{...notification,message:body,eventId,notificationTag:'event-'+eventId,createdAt,read});
   if(!read)tx.create(db.collection('pushQueue').doc(eventId),{...notification,recipientUserId:uid,mentionRecipientIds:[],createdAt:new Date().toISOString(),sentAt:null});
  });
 }
}
// Read status is monotonic. All paths share the same ids, including cards and
// notifications created by older clients. No update recreates missing history.
async function syncGroupReader(sourceRef, authorId, uid, expectedCardPath = '') {
  const { messageRef, noticeRef } = forwardedMessageRefs(sourceRef, authorId, uid);
  if (expectedCardPath && expectedCardPath !== messageRef.path) return;

  await db.runTransaction(async tx => {
    const [source, card, notice] = await Promise.all([tx.get(sourceRef), tx.get(messageRef), tx.get(noticeRef)]);
    const original = source.data(), mirror = card.data();
    if (original?.authorId !== authorId || !forwardedRecipients(original).some(recipient => recipient.uid === uid)) return;
    const matches = mirror?.authorId === authorId && mirror.forwardedContext?.kind === 'chat'
      && mirror.forwardedContext.messageId === sourceRef.id;
    const cardRead = matches && Array.isArray(mirror.readBy) && mirror.readBy.includes(uid);
    if (!cardRead && !groupReaders(original).has(uid)) return;

    if (!Array.isArray(original.readBy) || !original.readBy.includes(uid)) {
      tx.update(sourceRef, { readBy: FieldValue.arrayUnion(uid) });
    }
    if (matches && !cardRead) tx.update(messageRef, { readBy: FieldValue.arrayUnion(uid) });
    if (notice.exists && !notice.data().read) tx.update(noticeRef, { read: true });
    tx.delete(db.collection('chatUnread').doc(uid + '_' + sourceRef.id));
  });
}

exports.syncGroupChatReads = onDocumentUpdated({ document: 'chatMessages/{messageId}', retry: true }, async event => {
  const before = groupReaders(event.data.before.data());
  const after = event.data.after, original = after.data();
  const readers = groupReaders(original);
  const newlyRead = forwardedRecipients(original).filter(({ uid }) => !before.has(uid) && readers.has(uid));
  await Promise.all(newlyRead.map(({ uid }) => syncGroupReader(after.ref, original.authorId, uid)));
});

exports.syncForwardedChatReads = onDocumentUpdated({ document: 'directChats/{threadId}/messages/{messageId}', retry: true }, async event => {
  const after = event.data.after, card = after.data();
  const context = card.forwardedContext;
  if (context?.kind !== 'chat' || !context.messageId) return;

  const before = new Set(event.data.before.data().readBy || []);
  const readers = (card.readBy || []).filter(uid => uid !== card.authorId && !before.has(uid));
  const sourceRef = db.collection('chatMessages').doc(context.messageId);
  await Promise.all(readers.map(uid => syncGroupReader(sourceRef, card.authorId, uid, after.ref.path)));
});

// Notifications follow the saved message, not the lifetime of the sender's browser.
async function createChatPushOnce(id,payload){
 const now=Date.now();
 try{await db.collection('pushQueue').doc(id).create({...payload,createdAt:new Date(now).toISOString(),expiresAt:now+60000,sentAt:null});}
 catch(error){if(![6,'already-exists','ALREADY_EXISTS'].includes(error.code))throw error;}
}
async function queueGroupChatPush(snapshot){
 if(!snapshot)return;
 const message=snapshot.data()||{},authorId=String(message.authorId||'');
 if(!authorId)return;
 const name=String(message.authorName||'Сотрудник').slice(0,100);
 const text=String(message.text||'').trim()||'📷 Фото';
 const id='group-'+createHash('sha256').update(snapshot.ref.path).digest('hex');
 // Addressed employees receive one targeted notification for this group message.
 // Other employees get the general-chat notification, subject to their settings.
 const excludedRecipientIds=forwardedRecipients(message).map(recipient=>recipient.uid);
 await createChatPushOnce(id,{title:'Общий чат · '+name,body:text.slice(0,500),authorId,orderId:'',target:'chat',category:'chat',recipientUserId:'',mentionRecipientIds:[],excludedRecipientIds,groupMessageId:snapshot.id,isMention:false,isReply:false,isUrgent:false});
}
exports.forwardGroupChatContext=onDocumentCreated({document:'chatMessages/{messageId}',retry:true},async event=>{
 await Promise.all([queueGroupChatPush(event.data),forwardAddressedMessage(event.data,'chat')]);
});
exports.queueDirectChatPush=onDocumentCreated({document:'directChats/{threadId}/messages/{messageId}',retry:true},async event=>{
 const message=event.data?.data()||{};
 // Forwarded cards create their own notice and push atomically.
 if(!message.authorId||message.forwardedContext)return;
 const threadId=event.params.threadId,messageId=event.params.messageId;
 const thread=await db.collection('directChats').doc(threadId).get();
 const participants=thread.data()?.participants;
 if(!thread.exists||!Array.isArray(participants)||participants.length!==2||!participants.includes(message.authorId))return;
 const recipientUserId=participants.find(uid=>uid!==message.authorId);
 if(!recipientUserId)return;
 const urgent=message.isUrgent===true;
 const name=String(message.authorName||'Сотрудник').slice(0,80);
 const body=(String(message.text||'').trim()||'📷 Фото: '+(Array.isArray(message.photos)?message.photos.length:0)).slice(0,300);
 // Same event ID as the legacy callable, so mixed client versions cannot double-send.
 await createChatPushOnce(directPushEventId(threadId,messageId,message.authorId,recipientUserId),{
  title:(urgent?'🚨 СРОЧНОЕ ЛИЧНОЕ СООБЩЕНИЕ · ':'')+name,body,authorId:message.authorId,orderId:'',target:'chat',category:'replies',recipientUserId,mentionRecipientIds:[],directChatThreadId:threadId,directMessageId:messageId,isMention:true,isReply:false,isUrgent:urgent
 });
});
async function enqueuePersistedOrderEvent(event, data, orderId, orderNumber, entryId=''){
 if(!data)return;
 const id='order-'+createHash('sha256').update(String(event.id)).digest('hex');
 const payload={...data,orderId,orderNumber:String(orderNumber||'').slice(0,80),entryId,target:'site',recipientUserId:'',mentionRecipientIds:[],isMention:false,isReply:false,isUrgent:data.isUrgent===true};
 if(isRoutine(payload)){await appendOrderPush({db,eventId:id,data:payload,eventAt:Date.parse(event.time||'')||Date.now()});return;}
 await createChatPushOnce(id,payload);
}
exports.queueOrderCreatedPush=onDocumentCreated({document:'orders/{orderId}',retry:true},async event=>{
 const order=event.data?.data();if(!order)return;
 await enqueuePersistedOrderEvent(event,orderEvent(null,order),event.params.orderId,order.number);
});
exports.queueOrderUpdatedPush=onDocumentUpdated({document:'orders/{orderId}',retry:true},async event=>{
 const before=event.data?.before?.data(),after=event.data?.after?.data();if(!before||!after)return;
 await enqueuePersistedOrderEvent(event,orderEvent(before,after),event.params.orderId,after.number);
});
exports.queueOrderDeletedPush=onDocumentDeleted({document:'orders/{orderId}',retry:true},async event=>{
 const order=event.data?.data();if(!order)return;
 const archive=await db.collection('deletedOrders').doc(event.params.orderId).get();
 const actor=archive.data()?.deletedBy;
 if(!archive.exists||!actor)return;
 await enqueuePersistedOrderEvent(event,{authorId:String(actor),title:('Заказ № '+String(order.number||'')+' удалён').slice(0,120),body:'Заказ удалён администратором.',category:'editing',isDeleted:true},'',order.number);
});
exports.forwardOrderCommentContext=onDocumentCreated({document:'orders/{orderId}/entries/{entryId}',retry:true},async event=>{
 const entry=event.data?.data();if(!entry)return;
 const payload=entryEvent(entry,forwardedRecipients(entry).map(recipient=>recipient.uid));
 const broadcast=async()=>{if(!payload)return;const order=await db.collection('orders').doc(event.params.orderId).get();if(!order.exists)return;
 await enqueuePersistedOrderEvent(event,{...payload,title:(String(order.data().client||'Клиент не указан')+' · № '+String(order.data().number||'')).slice(0,120)},event.params.orderId,order.data().number,event.params.entryId);};
 await Promise.all([broadcast(),forwardAddressedMessage(event.data,'order',event.params.orderId)]);
});

// Dedicated batch worker waits for the persisted quiet window, then seals it
// transactionally. A retry creates the same recipient queue documents.
exports.flushOrderPushBatch=onDocumentCreated({document:'orderPushBatches/{batchId}',retry:true,timeoutSeconds:60},async event=>{
 if(!event.data)return;
 await dispatchOrderPush({db,ref:event.data.ref,enabled:notificationCategoryEnabled,markDone});
});

exports.sendWarehousePush = onDocumentCreated({ document: 'pushQueue/{eventId}', retry: true }, async event => {
  const snapshot = event.data;
  if (!snapshot) return;

  const claimed = await claimEvent(snapshot.ref);
  if (!claimed) return;

  // Use the current queue document, not the original creation snapshot on retry.
  const data = claimed;
  // Discard any five-minute reminder queued by an older deployment.
  if (data.reminderForMessageId || event.params.eventId.startsWith('chat-reminder-')) {
    await markDone(snapshot.ref,{deliveryStatus:'suppressed'});
    return;
  }
  if (data.forwardedContext?.kind === 'chat') {
    data.groupMessageId=data.forwardedContext.messageId;
    data.directChatThreadId='';
    data.directMessageId='';
    data.category='chat';
  }
  const acceptedDeviceHashes=new Set(Array.isArray(data.acceptedDeviceHashes)?data.acceptedDeviceHashes:[]);
  const deviceHash=item=>createHash('sha256').update(String(item.token)).digest('hex');
  const eventId = event.params.eventId;
  const siteUrl = 'https://hlebish.github.io/warehouse_orders/';
  const orderId = String(data.orderId || '');
  const target = data.target === 'chat' ? 'chat' : 'site';
  const category = ['orders', 'assembly', 'defects', 'status', 'editing', 'comments', 'questions', 'decisions', 'chat', 'replies', 'likes'].includes(data.category) ? data.category : (target === 'chat' ? 'chat' : 'orders');
  const recipientUserId = String(data.recipientUserId || '');
  const mentionRecipientIds=Array.isArray(data.mentionRecipientIds)?[...new Set(data.mentionRecipientIds.map(String))]:[];
  const mentionRecipients=new Set(mentionRecipientIds);
  const expiresAt = Number(data.expiresAt) || (Date.parse(String(data.createdAt || '')) + 60000);
  // Persist the inbox even if the push TTL has passed. Retrying an existing
  // history document must never reset its read state.
  try {
    if (data.groupMessageId && recipientUserId) {
      // The targeted history row was created with the card. A reader may have
      // opened either chat while this notification was waiting in the queue.
      const sourceRef=db.collection('chatMessages').doc(data.groupMessageId);
      const {messageRef,noticeRef}=forwardedMessageRefs(sourceRef,data.authorId,recipientUserId);
      const [source,card,notice]=await Promise.all([sourceRef.get(),messageRef.get(),noticeRef.get()]);
      if (!source.exists || groupReaders(source.data()).has(recipientUserId) || card.data()?.readBy?.includes(recipientUserId) || notice.data()?.read) {
        await markDone(snapshot.ref,{deliveryStatus:'read',acceptedCount:acceptedDeviceHashes.size,failedCount:0});
        return;
      }
    } else if (!data.forwardedContext) await createNotificationHistory(data,eventId);
  }
  catch(error){
    await snapshot.ref.update({deliveryStatus:'retrying',processingAt:FieldValue.delete(),processingStartedAt:FieldValue.delete()});
    throw error;
  }
  if (Number.isFinite(expiresAt) && expiresAt > 0 && Date.now() > expiresAt) {
    await markDone(snapshot.ref, { deliveryStatus: acceptedDeviceHashes.size?'partial_expired':'expired', acceptedCount: acceptedDeviceHashes.size, failedCount: Number(data.failedCount)||0 });
    logger.info('Push skipped: expired before delivery', { eventId });
    return;
  }
  const alwaysRelevant = Boolean(data.entryId) || data.forceAll === true || data.isMention === true || data.isReply === true || mentionRecipientIds.length>0;
  if (orderId && data.orderVersion && !alwaysRelevant) {
    const currentOrder = await db.collection('orders').doc(orderId).get();
    const currentVersion = currentOrder.exists ? orderVersionKey(currentOrder.data()) : '';
    if (!currentOrder.exists || currentVersion !== String(data.orderVersion)) {
      await markDone(snapshot.ref, { deliveryStatus: 'stale', acceptedCount: 0, failedCount: 0 });
      logger.info('Push skipped: order changed after notification was queued', { eventId, orderId });
      return;
    }
  }
  const notificationTag = notificationTagFor(data, eventId, category, target, recipientUserId);
  const directChatThreadId = String(data.directChatThreadId || '');
  const senderId = String(data.authorId || '');
  const link = directChatThreadId && senderId
    ? `${siteUrl}?directChat=${encodeURIComponent(directChatThreadId)}&peer=${encodeURIComponent(senderId)}${data.directMessageId ? '&directMessage=' + encodeURIComponent(String(data.directMessageId)) : ''}`
    : (target === 'chat'
      ? `${siteUrl}?chat=1${data.groupMessageId ? '&groupMessage=' + encodeURIComponent(data.groupMessageId) : ''}`
      : (orderId ? `${siteUrl}?order=${encodeURIComponent(orderId)}${data.entryId ? '&entry=' + encodeURIComponent(String(data.entryId)) : ''}` : siteUrl));

  try {
    const eligibleTokenDocs = await collectTokens(category, recipientUserId, String(data.authorId || ''), data.forceAll === true, Boolean(data.buybackItemId), Boolean(directChatThreadId || (data.groupMessageId && recipientUserId)), mentionRecipientIds, Array.isArray(data.excludedRecipientIds)?data.excludedRecipientIds:[]);
    const tokenDocs=eligibleTokenDocs.filter(item=>!acceptedDeviceHashes.has(deviceHash(item)));

    if (!tokenDocs.length) {
      await markDone(snapshot.ref, {
        deliveryStatus: acceptedDeviceHashes.size?'sent':'no_devices',
        acceptedCount: acceptedDeviceHashes.size,
        failedCount: 0,
        ...(data.platformDelivery?{platformDelivery:data.platformDelivery}:{}),
        diagnostic: 'На момент обработки не найдено ни одного активного устройства с push-токеном.'
      });
      logger.info('Push skipped: no registered devices', { eventId });
      return;
    }

    const burstCount = await registerNotificationBurst(notificationTag, eventId, category);
    const pushCopy = notificationCopy(data, burstCount, category);

    let accepted = acceptedDeviceHashes.size;
    let failed = 0;
    const platformDelivery={web:{selected:0,accepted:0,failed:0},android:{selected:0,accepted:0,failed:0}};
    for(const item of eligibleTokenDocs){const platform=platformDelivery[item.platform];if(platform){platform.selected++;if(acceptedDeviceHashes.has(deviceHash(item)))platform.accepted++;}}
    const failureCodes = new Map();

    for (let i = 0; i < tokenDocs.length; i += 500) {
      const group = tokenDocs.slice(i, i + 500);

      for (const platform of ['web', 'android']) {
       for (const isMentionRecipient of [false,true]) {
        const platformGroup = group.filter(item => item.platform === platform && mentionRecipients.has(item.userId)===isMentionRecipient);
        if (!platformGroup.length) continue;


        const baseMessage = {
          tokens: platformGroup.map(item => item.token),
          data: {
            title: isMentionRecipient?`Вас упомянули в заказе № ${String(data.orderNumber||'').trim()}`.slice(0,120):pushCopy.title,
            body: pushCopy.body,
            eventId,
            link,
            orderId,
            target,
            category,
            directChatThreadId,
            directMessageId: String(data.directMessageId || ''),
            groupMessageId: String(data.groupMessageId || ''),
            authorId: senderId,
            notificationTag,
            isMention: String(isMentionRecipient || data.isMention === true || data.isMention === 'true'),
            isReply: String(data.isReply === true || data.isReply === 'true'),
            createdAt: String(data.createdAt || ''),
            expiresAt: String(expiresAt || '')
          }
        };

        const message = platform === 'android'
          ? {
              ...baseMessage,
              android: {
                priority: 'high',
                ttl: 60000
              }
            }
          : {
              ...baseMessage,
              webpush: {
                headers: {
                  Urgency: 'high',
                  // Do not deliver stale notifications after a computer wakes up.
                  TTL: '60'
                },
                fcmOptions: {
                  link
                }
              }
            };

        const response = await messaging.sendEachForMulticast(message);

        const removals = [],acceptedThisGroup=[];

      response.responses.forEach((result, index) => {
        if (result.success) {
          const hash=deviceHash(platformGroup[index]);
          if(!acceptedDeviceHashes.has(hash)){acceptedDeviceHashes.add(hash);acceptedThisGroup.push(hash);accepted++;}
          platformDelivery[platform].accepted++;
          return;
        }

        failed++;
        platformDelivery[platform].failed++;
        const code = result.error?.code || 'unknown';
        failureCodes.set(code, (failureCodes.get(code) || 0) + 1);

        if (INVALID_TOKEN_CODES.has(code)) {
          removals.push(platformGroup[index].ref.delete());
        }
      });

        // Persist successful FCM acceptances before retrying any other device.
        if(acceptedThisGroup.length)await snapshot.ref.update({acceptedDeviceHashes:FieldValue.arrayUnion(...acceptedThisGroup),acceptedCount:accepted});
        await Promise.all(removals);
      }
      }
    }

    const failures = Object.fromEntries(failureCodes);

    const retryableFailure=failed>0&&[...failureCodes.keys()].some(code=>!INVALID_TOKEN_CODES.has(code));
    if(accepted>0&&retryableFailure){
      await snapshot.ref.update({acceptedCount:accepted,failedCount:failed,failureCodes:failures,platformDelivery});
      throw new Error('Some devices did not accept the push; retry remaining devices only.');
    }
    if (accepted > 0) {
      await markDone(snapshot.ref, {
        deliveryStatus: failed ? 'partial' : 'sent',
        acceptedCount: accepted,
        failedCount: failed,
        failureCodes: failures,
        platformDelivery
      });
      logger.info('Push sent', { eventId, accepted, failed, failureCodes: failures, platformDelivery });
      return;
    }

    const onlyInvalidTokens =
      failed > 0 &&
      [...failureCodes.keys()].every(code => INVALID_TOKEN_CODES.has(code));

    if (onlyInvalidTokens) {
      await markDone(snapshot.ref, {
        deliveryStatus: 'no_valid_devices',
        acceptedCount: 0,
        failedCount: failed,
        failureCodes: failures
      });
      logger.warn('Push had no valid devices', { eventId, failed });
      return;
    }

    throw new Error(
      'FCM rejected all device deliveries for ' +
      eventId +
      ': ' +
      JSON.stringify(failures)
    );
  } catch (error) {
    await snapshot.ref.update({
      deliveryStatus: 'retrying',
      lastError: String(error?.message || error),
      processingAt: FieldValue.delete(),
      processingStartedAt: FieldValue.delete()
    });

    logger.error('Push delivery failed', {
      eventId,
      error: String(error?.message || error)
    });

    throw error;
  }
});


function buybackEventDocId(prefix, eventId) {
  return `${prefix}_${createHash('sha256').update(String(eventId)).digest('hex').slice(0, 40)}`;
}

async function syncBuybackOrderReferences(order) {
  const snap = await db.collection('buybackItems').where('status', 'in', ['active', 'expired', 'stocked']).get();
  const quantities = buybackArticleQuantities(order.articles, new Set(snap.docs.map(item => normalizeBuybackArticle(item.data().article))));
  const today = new Date().toISOString().slice(0, 10);
  let batch = db.batch();
  let writes = 0;
  for (const item of snap.docs) {
    const data = item.data();
    const matchesOrder = quantities.has(normalizeBuybackArticle(data.article));
    if (!matchesOrder) {
      // Release inventory when the linked order no longer contains its SKU.
      if (data.orderId === order.id) {
        batch.update(item.ref, {
          orderId: FieldValue.delete(), orderNumber: FieldValue.delete(),
          clientName: FieldValue.delete(), reservedAt: FieldValue.delete(),
          updatedAt: FieldValue.serverTimestamp()
        });
        writes++;
        if (writes === 450) { await batch.commit(); batch = db.batch(); writes = 0; }
      }
      continue;
    }
    if (data.orderId && data.orderId !== order.id) continue;
    batch.update(item.ref, {
      orderId: order.id,
      orderNumber: String(order.number || ''),
      clientName: String(order.client || 'Клиент не указан'),
      reservedAt: data.reservedAt || today,
      updatedAt: FieldValue.serverTimestamp()
    });
    writes++;
    if (writes === 450) { await batch.commit(); batch = db.batch(); writes = 0; }
  }
  if (writes) await batch.commit();
}

async function markBuybackItemsSold(order, eventId) {
  if (!Array.isArray(order.articles) || !order.articles.length) return;
  const markerRef = db.collection('orders').doc(order.id).collection('buybackSync').doc(buybackEventDocId('shipment', eventId));
  const result = await db.runTransaction(async transaction => {
    if ((await transaction.get(markerRef)).exists) return { skipped: true, sold: 0, unmatched: 0 };
    const soldSnap = await transaction.get(db.collection('buybackItems').where('soldByOrderId', '==', order.id));
    const snap = await transaction.get(db.collection('buybackItems').where('status', 'in', ['active', 'expired', 'stocked']));
    const entriesSnap = await transaction.get(db.collection('orders').doc(order.id).collection('entries'));
    const shippedArticles = buybackShippableArticles(order.articles, entriesSnap.docs.map(entry => entry.data()));
    const needed = buybackArticleQuantities(shippedArticles, new Set([...soldSnap.docs, ...snap.docs].map(item => normalizeBuybackArticle(item.data().article))));
    const alreadySold = new Map();
    for (const itemDoc of soldSnap.docs) {
      const item = itemDoc.data();
      if (item.status !== 'sold') continue;
      const article = normalizeBuybackArticle(item.article);
      const quantity = Math.max(0, Math.floor(Number(item.quantity) || 0));
      if (article && quantity) alreadySold.set(article, (alreadySold.get(article) || 0) + quantity);
    }
    // If the same shipped order is edited or re-shipped, only sell its
    // remaining unsynced quantity; never consume stock twice for one order.
    const remaining = new Map([...needed].map(([article, quantity]) => [article, Math.max(0, quantity - (alreadySold.get(article) || 0))]));
    const today = new Date().toISOString().slice(0, 10);
    const candidates = snap.docs.filter(item => !item.get('orderId') || item.get('orderId') === order.id).sort((a, b) =>
      Number(b.get('orderId') === order.id) - Number(a.get('orderId') === order.id) ||
      String(a.get('receivedAt') || '').localeCompare(String(b.get('receivedAt') || '')) || a.id.localeCompare(b.id)
    );
    let writes = 0;
    let soldTotal = 0;
    for (const itemDoc of candidates) {
      const item = itemDoc.data();
      const article = normalizeBuybackArticle(item.article);
      const quantityNeeded = remaining.get(article) || 0;
      const available = Math.max(0, Math.floor(Number(item.quantity) || 0));
      if (!article || !quantityNeeded || !available) continue;
      const sold = Math.min(available, quantityNeeded);
      const patch = {
        status: 'sold', soldAt: today, updatedAt: FieldValue.serverTimestamp(),
        soldByOrderId: order.id, soldByOrderNumber: String(order.number || ''),
        soldToClient: String(order.client || 'Клиент не указан'), orderId: order.id,
        orderNumber: String(order.number || ''), clientName: String(order.client || 'Клиент не указан'),
        returnedAt: FieldValue.delete(), returnedFromOrderId: FieldValue.delete(),
        returnedFromOrderNumber: FieldValue.delete(), returnedFromReturnId: FieldValue.delete(),
        returnedFromClient: FieldValue.delete(), returnedFromBuybackId: FieldValue.delete(),
        cancelledAt: FieldValue.delete(), shippedAt: FieldValue.delete()
      };
      if (sold === available) transaction.update(itemDoc.ref, patch);
      else {
        const soldRef = db.collection('buybackItems').doc(buybackEventDocId(`sold_${itemDoc.id}`, eventId));
        transaction.set(soldRef, {
          ...item, quantity: sold, ...patch, createdAt: FieldValue.serverTimestamp(),
          returnedAt: null, returnedFromOrderId: null, returnedFromOrderNumber: null,
          returnedFromReturnId: null, returnedFromClient: null, returnedFromBuybackId: null,
          cancelledAt: null, shippedAt: null
        });
        transaction.update(itemDoc.ref, {
          quantity: available - sold, orderId: FieldValue.delete(), orderNumber: FieldValue.delete(),
          clientName: FieldValue.delete(), reservedAt: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp()
        });
      }
      remaining.set(article, quantityNeeded - sold);
      soldTotal += sold;
      writes += sold === available ? 1 : 2;
    }
    if (writes > 450) throw new Error('Buyback shipment exceeds the safe transaction write limit');
    transaction.set(markerRef, { processedAt: FieldValue.serverTimestamp(), kind: 'shipment' });
    return { skipped: false, articles: [...needed.keys()], sold: soldTotal, unmatched: [...remaining.values()].reduce((sum, quantity) => sum + quantity, 0) };
  });
  if (!result.skipped) logger.info('Buyback inventory reconciled for shipped order', {
    orderId: order.id, orderNumber: String(order.number || ''), soldQuantity: result.sold,
    unmatchedQuantity: result.unmatched, articles: result.articles
  });
}

async function restoreBuybackItemsForReturn(order, returnEntry, eventId) {
  const markerRef = db.collection('orders').doc(order.id).collection('buybackSync').doc(buybackEventDocId('return', eventId));
  await db.runTransaction(async transaction => {
    if ((await transaction.get(markerRef)).exists) return;
    const soldQuery = db.collection('buybackItems').where('soldByOrderId', '==', order.id);
    const soldSnap = await transaction.get(soldQuery);
    const knownArticles = new Set(soldSnap.docs.map(item => normalizeBuybackArticle(item.data().article)));
    const remaining = new Map();
    for (const entry of Array.isArray(returnEntry.items) ? returnEntry.items : []) {
      const article = resolveBuybackArticle(entry?.article, knownArticles);
      const quantity = Math.max(0, Math.floor(Number(entry?.quantity) || 0));
      if (article && quantity) remaining.set(article, (remaining.get(article) || 0) + quantity);
    }
    const today = String(returnEntry.createdAt || new Date().toISOString()).slice(0, 10);
    let writes = 0;
    const soldItems = soldSnap.docs.slice().sort((a, b) =>
      String(a.get('soldAt') || a.get('receivedAt') || '').localeCompare(String(b.get('soldAt') || b.get('receivedAt') || '')) || a.id.localeCompare(b.id)
    );
    for (const itemDoc of soldItems) {
      const item = itemDoc.data(), article = normalizeBuybackArticle(item.article);
      if (item.status !== 'sold') continue;
      const needed = remaining.get(article) || 0, available = Math.max(0, Math.floor(Number(item.quantity) || 0));
      if (!needed || !available) continue;
      const quantity = Math.min(needed, available);
      const returnedFields = {
        status: item.stockedAt ? 'stocked' : 'active', returnedAt: today, returnedFromOrderId: order.id,
        returnedFromOrderNumber: String(order.number || ''), returnedFromReturnId: returnEntry.id,
        returnedFromClient: String(order.client || ''), updatedAt: FieldValue.serverTimestamp()
      };
      if (quantity === available) transaction.update(itemDoc.ref, {
        ...returnedFields, orderId: FieldValue.delete(), orderNumber: FieldValue.delete(),
        clientName: FieldValue.delete(), reservedAt: FieldValue.delete()
      });
      else {
        const splitRef = db.collection('buybackItems').doc(buybackEventDocId(`returned_${itemDoc.id}`, eventId));
        transaction.set(splitRef, {
          ...item, quantity, ...returnedFields, returnedFromBuybackId: itemDoc.id,
          orderId: null, orderNumber: null, clientName: null, reservedAt: null,
          createdAt: FieldValue.serverTimestamp()
        });
        transaction.update(itemDoc.ref, { quantity: available - quantity, updatedAt: FieldValue.serverTimestamp() });
      }
      remaining.set(article, needed - quantity);
      writes += quantity === available ? 1 : 2;
    }
    if (writes > 450) throw new Error('Buyback return exceeds the safe transaction write limit');
    transaction.set(markerRef, { processedAt: FieldValue.serverTimestamp(), kind: 'return', returnId: returnEntry.id });
  });
}

async function reverseBuybackReturn(orderId, returnId, eventId) {
  const markerRef = db.collection('orders').doc(orderId).collection('buybackSync').doc(buybackEventDocId('cancel', eventId));
  await db.runTransaction(async transaction => {
    if ((await transaction.get(markerRef)).exists) return;
    const returnedSnap = await transaction.get(db.collection('buybackItems').where('returnedFromReturnId', '==', returnId));
    const sourceRefs = new Map();
    for (const itemDoc of returnedSnap.docs) {
      const item = itemDoc.data();
      if (['active','stocked'].includes(item.status) && item.returnedFromBuybackId) sourceRefs.set(item.returnedFromBuybackId, db.collection('buybackItems').doc(item.returnedFromBuybackId));
    }
    const sources = new Map();
    for (const [id, ref] of sourceRefs) { const snap = await transaction.get(ref); if (snap.exists) sources.set(id, snap); }
    let writes = 0;
    for (const itemDoc of returnedSnap.docs) {
      const item = itemDoc.data();
      if (!['active','stocked'].includes(item.status)) continue;
      if (item.returnedFromBuybackId) {
        const source = sources.get(item.returnedFromBuybackId);
        if (!source) continue;
        transaction.update(source.ref, { quantity: (Number(source.get('quantity')) || 0) + (Number(item.quantity) || 0), updatedAt: FieldValue.serverTimestamp() });
        transaction.delete(itemDoc.ref);
      } else {
        transaction.update(itemDoc.ref, {
          status: 'sold', returnedAt: FieldValue.delete(), returnedFromOrderId: FieldValue.delete(),
          returnedFromOrderNumber: FieldValue.delete(), returnedFromReturnId: FieldValue.delete(),
          returnedFromClient: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp()
        });
      }
      writes++;
    }
    if (writes > 450) throw new Error('Buyback return cancellation exceeds the safe transaction write limit');
    transaction.set(markerRef, { processedAt: FieldValue.serverTimestamp(), kind: 'return-cancel', returnId });
  });
}

exports.syncBuybackFromOrder = onDocumentUpdated({ document: 'orders/{orderId}', retry: true }, async event => {
  const before = event.data?.before.data() || {}, after = event.data?.after.data() || {};
  const order = { id: event.params.orderId, ...after };
  const shipped = ['Отгружен кладовщиком','Отгружен менеджером', 'Клиент забрал самовывозом'];
  const articlesChanged = JSON.stringify(before.articles || []) !== JSON.stringify(after.articles || []);

  const previousReturns = new Map((Array.isArray(before.returns) ? before.returns : []).map(item => [item?.id, item]));
  for (const entry of Array.isArray(after.returns) ? after.returns : []) {
    if (!entry?.id) continue;
    const previous = previousReturns.get(entry.id);
    if (!previous || JSON.stringify(previous) !== JSON.stringify(entry)) {
      if (entry.status === 'cancelled' && previous?.status !== 'cancelled') await reverseBuybackReturn(order.id, entry.id, event.id);
      else if (entry.status !== 'cancelled') await restoreBuybackItemsForReturn(order, entry, event.id);
    }
  }

  // Process return cancellation first. It restores the sold quantity, after
  // which shipment reconciliation can see that the order is already covered.
  if (shipped.includes(after.status) && (!shipped.includes(before.status) || articlesChanged)) await markBuybackItemsSold(order, event.id);

  const referenceFieldsChanged = ['number', 'client'].some(key => before[key] !== after[key]) || articlesChanged;
  if (referenceFieldsChanged) await syncBuybackOrderReferences(order);
});

exports.linkBuybackToNewOrder = onDocumentCreated({ document: 'orders/{orderId}', retry: true }, async event => {
  const data = event.data?.data() || {};
  await syncBuybackOrderReferences({ id: event.params.orderId, ...data });
});

const inspectionHandlers=createInspectionHandlers({db,FieldValue,HttpsError});
exports.manageInspectionItem=onCall(inspectionHandlers.manage);
const {attachPacked}=require('./packed-items');
exports.linkInspectionItemsToNewOrder=onDocumentCreated({document:'orders/{orderId}',retry:true},async event=>{
 // Resolve existing inspection defects before awarding any collection marks.
 await inspectionHandlers.syncOrder(event.data,event.id);
 await attachPacked(db,event.data);
});
exports.linkInspectionItemsToOrderUpdate=onDocumentUpdated({document:'orders/{orderId}',retry:true},event=>{
 const before=event.data?.before.data()||{},after=event.data?.after.data()||{};
 const articleShape=order=>JSON.stringify((order.articles||[]).map(line=>({article:line.article,quantity:line.quantity||1})));
 if(articleShape(before)===articleShape(after))return;
 return inspectionHandlers.syncOrder(event.data.after,event.id,before);
});

// Ежедневная проверка сроков перекупного товара. Отправляем каждую контрольную отметку один раз.

/**
 * Reliable group-chat unread tracking. Receipts are separate from the 50-message
 * history window, so old unread messages remain visible until the recipient reads them.
 */
exports.createChatUnreadReceipts = onDocumentCreated({
  document: 'chatMessages/{messageId}',
  retry: true
}, async event => {
  const initial = event.data?.data() || {};
  const authorId = String(initial.authorId || '');
  if (!authorId) return;
  const recipientIds = [...new Set((Array.isArray(initial.notificationRecipientIds) ? initial.notificationRecipientIds : []).map(String))]
    .filter(uid => uid && uid !== authorId);
  if (!recipientIds.length) return;
  const createdAt = initial.createdAt instanceof Timestamp ? initial.createdAt : Timestamp.now();
  const preview = String(initial.text || '').trim().slice(0, 240) || '📷 Фото';
  const candidates = recipientIds.map(uid => ({ id: uid }));
  await db.runTransaction(async tx => {
    // Read the live message inside the transaction. If the recipient opened it
    // before this trigger ran, the updated readBy value prevents a stale receipt.
    const messageSnap = await tx.get(event.data.ref);
    if (!messageSnap.exists) return;
    const readers = groupReaders(messageSnap.data());
    const pending = candidates.filter(user => !readers.has(user.id));
    const refs = pending.map(user => db.collection('chatUnread').doc(user.id + '_' + event.params.messageId));
    const existing = await Promise.all(refs.map(ref => tx.get(ref)));
    pending.forEach((user, index) => {
      if (existing[index].exists) return;
      tx.create(refs[index], {
        recipientUserId: user.id,
        messageId: event.params.messageId,
        authorId,
        authorName: String(initial.authorName || 'Сотрудник').slice(0, 100),
        preview,
        createdAt,
        status: 'unread',
        isReply: Boolean(initial.replyToId)
      });
    });
  });
});


/**
 * One-time, paginated backfill for unread messages that existed before receipts
 * were introduced. It never loads the entire chat and advances a durable cursor.
 */
exports.backfillLegacyChatUnreadReceipts = onSchedule({
  schedule: 'every 5 minutes',
  timeZone: 'Europe/Kyiv',
  retryCount: 2
}, async () => {
  const stateRef = db.collection('chatSystemState').doc('legacyUnreadBackfill');
  const stateSnap = await stateRef.get();
  const state = stateSnap.data() || {};
  if (state.completed === true) return;
  let pageQuery = db.collection('chatMessages')
    .orderBy(FieldPath.documentId())
    .limit(25);
  if (state.lastMessageId) pageQuery = pageQuery.startAfter(String(state.lastMessageId));
  const page = await pageQuery.get();
  if (page.empty) {
    await stateRef.set({ completed: true, completedAt: FieldValue.serverTimestamp() }, { merge: true });
    return;
  }
  for (const messageDoc of page.docs) {
    const original = messageDoc.data() || {};
    const authorId = String(original.authorId || '');
    if (!authorId) continue;
    const recipientIds = [...new Set((Array.isArray(original.notificationRecipientIds) ? original.notificationRecipientIds : []).map(String))]
      .filter(uid => uid && uid !== authorId);
    if (!recipientIds.length) continue;
    const pendingUsers = recipientIds
      .filter(uid => !(Array.isArray(original.readBy) && original.readBy.includes(uid)))
      .map(uid => ({ id: uid }));
    const createdDate = original.createdAt instanceof Timestamp
      ? original.createdAt
      : (original.createdAt instanceof Date
        ? Timestamp.fromDate(original.createdAt)
        : Timestamp.now());
    const preview = String(original.text || original.message || original.content || '').trim().slice(0, 240) || '📷 Фото';
    await db.runTransaction(async tx => {
      const live = await tx.get(messageDoc.ref);
      if (!live.exists) return;
      const liveData = live.data() || {};
      const readers = groupReaders(liveData);
      const candidates = pendingUsers.filter(user => !readers.has(user.id));
      const refs = candidates.map(user => db.collection('chatUnread').doc(user.id + '_' + messageDoc.id));
      const existing = await Promise.all(refs.map(ref => tx.get(ref)));
      candidates.forEach((user, index) => {
        if (existing[index].exists) return;
        tx.create(refs[index], {
          recipientUserId: user.id,
          messageId: messageDoc.id,
          authorId,
          authorName: String(original.authorName || original.author || 'Сотрудник').slice(0, 100),
          preview,
          createdAt: createdDate,
          status: 'unread',
          isReply: Boolean(original.replyToId)
        });
      });
    });
  }
  await stateRef.set({
    lastMessageId: page.docs[page.docs.length - 1].id,
    processedAt: FieldValue.serverTimestamp()
  }, { merge: true });
  if (page.size < 25) {
    await stateRef.set({ completed: true, completedAt: FieldValue.serverTimestamp() }, { merge: true });
  }
});

async function checkOneBuybackDeadline(itemRef,todayUtc){
  const milestones = {
    3: { title: 'Перекупной товар залежался', body: article => `Артикул ${article}: товар находится на складе уже 3 дня. Проверьте дальнейшие действия.` },
    6: { title: 'Внимание: подходит срок возврата', body: article => `Артикул ${article}: прошло 6 из 14 дней. Срок возврата приближается — пора принять решение.` },
    10: { title: 'КРИТИЧЕСКИЙ СРОК ВОЗВРАТА', body: article => `Артикул ${article}: прошло 10 из 14 дней. До окончания срока осталось 4 дня — срочно проверьте возврат!` }
  };
  await db.runTransaction(async transaction=>{
    const snap=await transaction.get(itemRef);if(!snap.exists)return;
    const data=snap.data()||{};if(data.status!=='active')return;
    const receivedAt=String(data.receivedAt||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(receivedAt))return;
    const receivedUtc=Date.parse(receivedAt+'T00:00:00Z');if(!Number.isFinite(receivedUtc))return;
    const elapsed=Math.floor((todayUtc-receivedUtc)/86400000);
    if(elapsed>=14){transaction.update(itemRef,{status:'expired',updatedAt:FieldValue.serverTimestamp()});return;}
    const sent=Array.isArray(data.sentMilestones)?data.sentMilestones:[];
    const due=Object.keys(milestones).map(Number).filter(day=>elapsed>=day&&!sent.includes(day));
    for(const day of due){const milestone=milestones[day],eventId='buyback_'+itemRef.id+'_'+day;
      transaction.set(db.collection('pushQueue').doc(eventId),{
        title:milestone.title,body:milestone.body(String(data.article||'без артикула'))+' Количество: '+String(data.quantity||1)+'.',
        authorId:'system',orderId:'',target:'site',category:'orders',recipientUserId:'',createdAt:new Date().toISOString(),sentAt:null,buybackItemId:itemRef.id
      });
    }
    if(due.length)transaction.update(itemRef,{sentMilestones:FieldValue.arrayUnion(...due),updatedAt:FieldValue.serverTimestamp()});
  });
}

exports.checkBuybackDeadlines = onSchedule({
  schedule: 'every day 09:00',
  timeZone: 'Europe/Kyiv',
  retryCount: 2
}, async () => {
  const snap = await db.collection('buybackItems').where('status', '==', 'active').get();
  const now = new Date();
  const kyivParts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map(part => [part.type, part.value]));
  const kyivDateKey = `${kyivParts.year}-${kyivParts.month}-${kyivParts.day}`;
  const todayUtc = Date.parse(`${kyivDateKey}T00:00:00Z`);
  for (const itemDoc of snap.docs) await checkOneBuybackDeadline(itemDoc.ref,todayUtc);
});


// Read-only bridge to Warehouse Map. The function's runtime service account must be
// granted read-only access to the map project's Realtime Database via Google Cloud IAM.
// Never place a service-account key in source code or browser assets.
const { getAuth } = require('firebase-admin/auth');
const { applicationDefault } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');

// Use the Cloud Function's runtime service account via Application Default
// Credentials. Grant that identity read-only Realtime Database IAM access in
// the Warehouse Map project; no long-lived service-account key is required.
let warehouseMapApp;
function getWarehouseMapApp() {
  if (!warehouseMapApp) {
    warehouseMapApp = initializeApp({
      credential: applicationDefault(),
      databaseURL: 'https://warehouse-map-b6ed6-default-rtdb.europe-west1.firebasedatabase.app'
    }, 'warehouse-map-reader');
  }
  return warehouseMapApp;
}

const WAREHOUSE_MAP_ALLOWED_ORIGINS = new Set([
  'https://hlebish.github.io',
  'https://localhost',
  'capacitor://localhost'
]);

const { normalizeMapArticle, lookupArticleInMap } = require('./warehouse-map-lookup');

exports.lookupWarehouseMapAddress = onRequest(
  { memory: '256MiB', timeoutSeconds: 30, maxInstances: 5, invoker: 'public' },
  async (req, res) => {
    res.set('Content-Type', 'application/json; charset=utf-8');
    res.set('Cache-Control', 'no-store, max-age=0');
    res.set('Vary', 'Origin');

    const origin = String(req.get('origin') || '');
    if (origin && WAREHOUSE_MAP_ALLOWED_ORIGINS.has(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.set('Access-Control-Max-Age', '600');
    }

    if (req.method === 'OPTIONS') {
      if (origin && !WAREHOUSE_MAP_ALLOWED_ORIGINS.has(origin)) {
        return res.status(403).json({ ok: false, error: 'Origin not allowed' });
      }
      return res.status(204).send('');
    }
    if (origin && !WAREHOUSE_MAP_ALLOWED_ORIGINS.has(origin)) {
      return res.status(403).json({ ok: false, error: 'Origin not allowed' });
    }
    if (req.method !== 'POST') {
      res.set('Allow', 'POST, OPTIONS');
      return res.status(405).json({ ok: false, error: 'POST required' });
    }

    try {
      const rawBodySize = req.rawBody?.length;
      if (typeof rawBodySize === 'number' && rawBodySize > 16 * 1024) {
        return res.status(413).json({ ok: false, error: 'Request too large' });
      }

      logger.info('Warehouse Map lookup: request accepted');
      const authorization = String(req.get('authorization') || '');
      const match = authorization.match(/^Bearer\s+(.+)$/i);
      if (!match) return res.status(401).json({ ok: false, error: 'Authentication required' });

      let decoded;
      try {
        decoded = await getAuth().verifyIdToken(match[1], true);
        logger.info('Warehouse Map lookup: token verified');
      } catch (error) {
        logger.error('Warehouse Map lookup: token verification failed', {
          error: String(error?.message || error)
        });
        return res.status(401).json({ ok: false, error: 'Invalid or expired session' });
      }

      const userSnap = await db.collection('users').doc(decoded.uid).get();
      logger.info('Warehouse Map lookup: warehouse user checked', { exists: userSnap.exists });
      if (!userSnap.exists || userSnap.data()?.active !== true) {
        return res.status(403).json({ ok: false, error: 'Active warehouse account required' });
      }

      const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body : {};
      const rawArticles = Array.isArray(body.articles) ? body.articles : [body.article];
      if (!rawArticles.length || rawArticles.length > 100) {
        return res.status(400).json({ ok: false, error: 'Provide between 1 and 100 article codes' });
      }

      const articles = [];
      const seen = new Set();
      for (const raw of rawArticles) {
        const article = String(raw || '').trim();
        const normalized = normalizeMapArticle(article);
        if (!article || article.length > 120 || !normalized || normalized.length > 120) {
          return res.status(400).json({ ok: false, error: 'Each article must be a non-empty code of at most 120 characters' });
        }
        if (!seen.has(normalized)) {
          seen.add(normalized);
          articles.push({ original: article, normalized });
        }
      }

      // Only read the storage cells and unaddressed-item list. History, metadata,
      // undo data, and write paths are deliberately not exposed by this API.
      logger.info('Warehouse Map lookup: starting Realtime Database reads', {
        articleCount: articles.length
      });
      const mapRoot = getDatabase(getWarehouseMapApp()).ref('warehouse');
      const [cellsSnapshot, unaddressedSnapshot] = await Promise.all([
        mapRoot.child('cells').get(),
        mapRoot.child('unaddressed').get()
      ]);
      logger.info('Warehouse Map lookup: Realtime Database reads completed', {
        cellsExists: cellsSnapshot.exists(),
        unaddressedExists: unaddressedSnapshot.exists()
      });
      const cells = cellsSnapshot.val() || {};
      const unaddressed = unaddressedSnapshot.val() || {};
      const results = articles.map(item => {
        const found = lookupArticleInMap(cells, unaddressed, item.normalized);
        return { article: item.original, locations: found.locations, unaddressed: found.unaddressed };
      });

      return res.status(200).json({ ok: true, results });
    } catch (error) {
      logger.error('Warehouse Map lookup failed', {
        error: String(error?.message || error)
      });
      return res.status(503).json({ ok: false, error: 'Warehouse Map lookup temporarily unavailable' });
    }
  }
);


// Admin-only temporary password reset. Password changes are performed server-side
// with the Admin SDK; never expose privileged credentials in browser code.
exports.setStaffTemporaryPassword = onRequest(
  { memory: '256MiB', timeoutSeconds: 30, maxInstances: 5, invoker: 'public' },
  async (req, res) => {
    res.set('Content-Type', 'application/json; charset=utf-8');
    res.set('Cache-Control', 'no-store, max-age=0');
    res.set('Vary', 'Origin');
    const allowedOrigins = new Set(['https://hlebish.github.io', 'https://localhost', 'capacitor://localhost']);
    const origin = String(req.get('origin') || '');
    if (origin && !allowedOrigins.has(origin)) {
      return res.status(403).json({ ok: false, error: 'Origin not allowed' });
    }
    if (origin) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    }
    if (req.method === 'OPTIONS') return res.status(204).send('');
    if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST required' });

    try {
      const authorization = String(req.get('authorization') || '');
      const match = authorization.match(/^Bearer (.+)$/i);
      if (!match) return res.status(401).json({ ok: false, error: 'Authentication required' });

      const { getAuth } = require('firebase-admin/auth');
      const decoded = await getAuth().verifyIdToken(match[1], true);
      const actorSnap = await db.collection('users').doc(decoded.uid).get();
      const actor = actorSnap.data() || {};
      if (!actorSnap.exists || actor.active !== true || !(actor.admin === true || actor.role === 'director')) {
        return res.status(403).json({ ok: false, error: 'Administrator permission required' });
      }

      if (req.body?.action === 'capabilities') {
        return res.status(200).json({ ok: true, passwordMode: 'random-v1' });
      }
      if (req.body?.passwordMode !== 'random-v1') {
        return res.status(409).json({ ok: false, error: 'Refresh the app before resetting a password' });
      }

      const uid = String(req.body?.uid || '').trim();
      if (!uid || uid.length > 128) return res.status(400).json({ ok: false, error: 'Valid employee uid required' });
      if (uid === decoded.uid) return res.status(400).json({ ok: false, error: 'You cannot reset your own password here' });

      const targetSnap = await db.collection('users').doc(uid).get();
      if (!targetSnap.exists) return res.status(404).json({ ok: false, error: 'Employee profile not found' });
      if (targetSnap.data()?.active !== true) return res.status(400).json({ ok: false, error: 'Employee account is disabled' });

      // Generate a distinct 120-bit secret for each reset. The prefix satisfies
      // common upper/lowercase, digit and symbol password policies. Return it
      // only in this authorized, non-cacheable response; never persist or log it.
      const temporaryPassword = 'Aa1!' + randomBytes(15).toString('base64url');
      await getAuth().updateUser(uid, { password: temporaryPassword });
      logger.info('Temporary staff password set by administrator', { actorUid: decoded.uid, targetUid: uid });
      return res.status(200).json({ ok: true, temporaryPassword });
    } catch (error) {
      // SDK messages may contain request data; keep reset secrets out of logs.
      logger.error('Temporary staff password reset failed', { code: String(error?.code || 'unknown') });
      const code = String(error?.code || '');
      if (code === 'auth/id-token-revoked' || code === 'auth/invalid-id-token' || code === 'auth/argument-error') {
        return res.status(401).json({ ok: false, error: 'Session expired; sign in again' });
      }
      if (code === 'auth/user-not-found') return res.status(404).json({ ok: false, error: 'Authentication account not found' });
      return res.status(500).json({ ok: false, error: 'Password reset failed' });
    }
  }
);

/* Generator accounting: no physical device control. Each generator has its own
 * transaction/revision and journal; direct client writes are forbidden. */
const generatorHours = require('./generator-hours');
const {createGeneratorCorrectionsHandler}=require('./generator-corrections');
const correctGeneratorHours=createGeneratorCorrectionsHandler({db,HttpsError});
exports.stopGeneratorsAtFive = onSchedule({
  schedule: '0 17 * * *',
  timeZone: 'Europe/Kyiv',
  retryCount: 3
}, () => generatorHours.stopDueGenerators(db, Date.now()));

exports.manageGeneratorHours = onCall(async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Войдите в приложение.');
  const uid = request.auth.uid;
  const { action, expectedRevision, generatorId } = request.data || {};
  if (['adjust','previewTransfer','transfer'].includes(action)) return correctGeneratorHours(request);
  const actorRef = db.collection('users').doc(uid);
  if (action === 'clock') {
    const profile = (await actorRef.get()).data();
    if (profile?.active !== true) throw new HttpsError('permission-denied', 'Доступ отключён.');
    return { serverNowMs: Date.now() };
  }
  if (!['start', 'stop', 'reset'].includes(action) || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
    throw new HttpsError('invalid-argument', 'Некорректное действие.');
  }
  let id;
  try { id = generatorHours.validateGeneratorAction(generatorId, action); }
  catch (error) { throw new HttpsError(error.code || 'internal', error.message); }
  const stateRef = db.collection('generators').doc(id);
  return db.runTransaction(async tx => {
    const [actor, snapshot] = await Promise.all([tx.get(actorRef), tx.get(stateRef)]);
    if (!generatorHours.canOperate(actor.data())) throw new HttpsError('permission-denied', 'Недостаточно прав для учёта генератора.');
    let result;
    try {
      result = generatorHours.liveTransition(snapshot.data(), action, expectedRevision, Date.now(), uid);
    } catch (error) {
      throw new HttpsError(error.code || 'internal', error.message);
    }
    tx.set(stateRef, result.state);
    if (result.event) tx.create(stateRef.collection('journal').doc(String(result.event.revision)), result.event);
    return { generatorId: id, state: result.state, serverNowMs: Date.now() };
  });
});

// Separate callable prevents a new client from writing to an old single-generator backend.
exports.manageGeneratorHoursV2 = exports.manageGeneratorHours;

// Persistent all-time order history search. Index is maintained by Admin SDK
// and exposed only through the same active-employee access gate as orders.
const orderHistoryIndex = require('./order-history-index').createHistoryIndex(db, FieldPath);
const { onDocumentWritten } = require('firebase-functions/v2/firestore');
exports.syncOrderHistoryIndex = onDocumentWritten({document:'orders/{orderId}',retry:true},event=>orderHistoryIndex.sync(event.params.orderId));
exports.syncOrderEntryHistoryIndex = onDocumentWritten({document:'orders/{orderId}/entries/{entryId}',retry:true},event=>orderHistoryIndex.sync(event.params.orderId));
exports.backfillOrderHistoryIndex = onSchedule({schedule:'every 5 minutes',timeoutSeconds:300,maxInstances:1},async()=>{const deadline=Date.now()+230000;while(Date.now()<deadline){if((await orderHistoryIndex.backfill()).ready)break;}});
exports.searchOrderHistoryV1 = onCall({timeoutSeconds:120,memory:'512MiB'},async request=>{
  if(!request.auth?.uid)throw new HttpsError('unauthenticated','Войдите в систему.');
  const actor=(await db.collection('users').doc(request.auth.uid).get()).data();
  if(actor?.active!==true)throw new HttpsError('permission-denied','Доступ отключён.');
  const data=request.data||{};
  if(data.mode==='defects'?typeof data.article!=='string':typeof data.query!=='string')throw new HttpsError('invalid-argument','Укажите поисковый запрос.');
  return orderHistoryIndex.search(data);
});
