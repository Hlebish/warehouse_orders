const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { getApp, deleteApp } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');

assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Run against the Firestore emulator');
process.env.GCLOUD_PROJECT = 'demo-warehouse-chat';
const handlers = require('./index');
const db = getFirestore();
after(() => deleteApp(getApp()));

const sourceParams = snap => ({ messageId: snap.id });
const cardParams = snap => ({ threadId: snap.ref.parent.parent.id, messageId: snap.id });
const asEvent = (snap, params) => ({ data: snap, params });

async function updateAndTrigger(ref, changes, handler, params) {
  const before = await ref.get();
  await ref.update(changes);
  const after = await ref.get();
  const change = { data: { before, after }, params: params(after) };
  await handler.run(change);
  await handler.run(change); // Firestore may redeliver the same update.
}

async function createFixture(people) {
  const prefix = randomUUID();
  const profiles = people.map(name => db.doc('users/' + prefix + '-' + name));
  await Promise.all(profiles.map(ref => ref.set({ active: true })));
  return profiles;
}

async function saveMention(author, recipients) {
  const ref = db.collection('chatMessages').doc();
  const uids = recipients.map(user => user.id);
  await ref.set({
    authorId: author.id, authorName: 'Алиса', text: '@Борис есть вопрос',
    mentionUserIds: uids, notificationRecipientIds: uids, readBy: [author.id],
    createdAt: Timestamp.now()
  });
  return ref.get();
}

async function forward(snap) {
  const event = asEvent(snap, sourceParams(snap));
  await Promise.all([
    handlers.forwardGroupChatContext.run(event),
    handlers.createChatUnreadReceipts.run(event)
  ]);
}

async function findCard(author, recipient) {
  const thread = db.doc('directChats/' + [author.id, recipient.id].sort().join('__'));
  const cards = await thread.collection('messages').get();
  assert.equal(cards.size, 1);
  return cards.docs[0];
}

function receipt(recipient, source) {
  return db.doc('chatUnread/' + recipient.id + '_' + source.id);
}

test('one group push per recipient and one shared read state per mention, including retries', async t => {
  const [author, boris, vera, observer] = await createFixture(['author', 'boris', 'vera', 'observer']);
  const people = [author, boris, vera, observer];
  // Explicit mentions must reach a recipient who disabled general chat broadcasts.
  await boris.update({ notificationSettings: { chat: false } });
  await Promise.all(people.map(person => person.collection('pushTokens').doc('browser').set({
    token: person.id, appId: 'warehouse_orders', updatedAt: new Date().toISOString()
  })));
  const deliveries = [];
  t.mock.method(getMessaging(), 'sendEachForMulticast', async message => {
    deliveries.push(message);
    return { responses: message.tokens.map(() => ({ success: true })) };
  });

  const source = await saveMention(author, [boris, vera]);
  await forward(source);
  await forward(source);
  const cards = await Promise.all([boris, vera].map(user => findCard(author, user)));
  for (const card of cards) {
    assert.equal(card.get('forwardedContext.messageId'), source.id);
    assert.equal(card.get('text'), source.get('text'));
    await handlers.queueDirectChatPush.run(asEvent(card, cardParams(card)));
  }

  // Old unread receipts may still contain a reminder deadline after upgrading.
  const due = receipt(boris, source);
  await due.update({ nextReminderAt: Timestamp.fromMillis(1), reminderCount: 1 });
  if (handlers.repeatUnreadChatNotifications) await handlers.repeatUnreadChatNotifications.run({});
  // An earlier version may already have enqueued a repeat when deployment starts.
  const legacyReminder = db.doc('pushQueue/chat-reminder-' + due.id + '-1');
  await legacyReminder.create({
    authorId: author.id, recipientUserId: boris.id, target: 'chat', category: 'chat',
    reminderForMessageId: source.id, createdAt: new Date().toISOString()
  });
  const queue = await db.collection('pushQueue').where('authorId', '==', author.id).get();
  for (const item of queue.docs) {
    const event = asEvent(item, { eventId: item.id });
    await handlers.sendWarehousePush.run(event);
    await handlers.sendWarehousePush.run(event);
  }

  for (const person of [boris, vera, observer]) {
    const messages = deliveries.filter(message => message.tokens.includes(person.id));
    assert.equal(messages.length, 1, 'one delivery for ' + person.id);
    const payload = messages[0].data;
    assert.equal(payload.target, 'chat');
    assert.equal(payload.groupMessageId, source.id);
    assert.equal(Boolean(payload.directChatThreadId), false);
    const link = new URL(payload.link);
    assert.equal(link.searchParams.get('chat'), '1');
    assert.equal(link.searchParams.get('groupMessage'), source.id);
    assert.equal(link.searchParams.has('directChat'), false);

    const notices = await person.collection('notifications').get();
    assert.equal(notices.size, 1);
    assert.equal(notices.docs[0].get('groupMessageId'), source.id);
    assert.equal(notices.docs[0].get('read'), false);
  }
  assert.ok(deliveries.every(message => !message.tokens.includes(author.id)));
  assert.equal((await legacyReminder.get()).get('deliveryStatus'), 'suppressed');

  // A card and notice created by an older version still point to the original.
  const borisNotice = (await boris.collection('notifications').get()).docs[0].ref;
  await borisNotice.update({
    groupMessageId: FieldValue.delete(),
    directMessageId: cards[0].id,
    directChatThreadId: cardParams(cards[0]).threadId,
    forwardedContext: cards[0].get('forwardedContext')
  });
  await updateAndTrigger(cards[0].ref, { readBy: FieldValue.arrayUnion(boris.id) },
    handlers.syncForwardedChatReads, cardParams);
  assert.deepEqual((await source.ref.get()).get('readBy').sort(), [author.id, boris.id].sort());
  assert.equal((await borisNotice.get()).get('read'), true);
  assert.equal((await due.get()).exists, false);
  assert.equal((await receipt(vera, source).get()).exists, true);
  assert.equal((await cards[1].ref.get()).get('readBy').includes(vera.id), false);

  await updateAndTrigger(source.ref, { readBy: FieldValue.arrayUnion(vera.id) },
    handlers.syncGroupChatReads, sourceParams);
  assert.ok((await cards[1].ref.get()).get('readBy').includes(vera.id));
  assert.equal((await receipt(vera, source).get()).exists, false);
  assert.equal((await vera.collection('notifications').get()).docs[0].get('read'), true);
});

test('opening the original before delayed forwarding keeps its card read', async () => {
  const [author, recipient] = await createFixture(['author', 'recipient']);
  const created = await saveMention(author, [recipient]);
  await updateAndTrigger(created.ref, { readBy: FieldValue.arrayUnion(recipient.id) },
    handlers.syncGroupChatReads, sourceParams);
  await forward(created); // Creation trigger receives the stale, unread snapshot.
  const card = await findCard(author, recipient);
  assert.ok(card.get('readBy').includes(recipient.id));
  assert.equal((await receipt(recipient, created).get()).exists, false);
  const notices = await recipient.collection('notifications').get();
  assert.equal(notices.size, 1);
  assert.equal(notices.docs[0].get('read'), true);
  const pushes = await db.collection('pushQueue').where('recipientUserId', '==', recipient.id).get();
  assert.equal(pushes.size, 0);
});
