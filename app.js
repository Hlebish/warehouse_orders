import {PACKED_PHOTO_LIMIT,packedPhotoLink,packedPhotos,packedPhotoRows} from './packed-photos.mjs?v=2026.12.29.3';
import {defectFields,defectAttachments,installDefectForm,renderDefectPhotos,defectQueueRow,wireDefectQueue} from './defect-ui.mjs?v=2026.12.25.2';
import {privatePhotos} from './private-photos.mjs?v=2026.12.30.1';
import {bindPartSuggestions} from './part-suggestions.mjs?v=2026.12.28.2';
import {createStorageHint} from './storage-hint.mjs?v=2026.12.28.1';
import {orderPhotoRows,mountLibrary,loadPrototype,stockRows,availabilityRows} from './photo-library.mjs?v=2026.12.30.1';
import { planPhotoCollage } from './photo-collage.mjs?v=2026.12.25.1';
import { installPhotoZoom, inspectPreview } from './photo-zoom.mjs?v=2026.12.30.1';
import { buildArticleMovement, movementMatches, movementCategory } from './article-movement.mjs?v=2026.12.09.1';
import { parseTrustedOrderClipboard, createOrderClipboardWatcher, readOrderClipboardWithTimeout, ORDER_CLIPBOARD_INTERVAL } from './order-create-wizard.mjs?v=2026.12.24.variants';
import { createFormDraftStore, mapLimited, pushDiagnosticText } from './client-reliability.mjs?v=2026.11.27.01';
import { createPhotoTransfer } from './photo-transfer.mjs?v=2026.11.27.01';
import { watchOrderWindow, patchOrderRows, sortOrderRows, ARCHIVE_STATUSES } from './orders-window.mjs?v=2026.12.17.1';
import { createGeneratorScreen } from './generator-screen.mjs?v=2026.11.27.05';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signInWithCredential, signOut, sendPasswordResetEmail, createUserWithEmailAndPassword, updatePassword, EmailAuthProvider, reauthenticateWithCredential, GoogleAuthProvider, signInWithPopup, linkWithCredential, setPersistence, browserLocalPersistence } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import { Bytes, getFirestore, disableNetwork, enableNetwork, collection, doc, documentId, onSnapshot, setDoc, deleteDoc, getDocs, getDocsFromServer, getDoc, getDocFromServer, updateDoc, writeBatch, runTransaction, serverTimestamp, query, where, orderBy, limit, startAfter, arrayUnion, arrayRemove } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
import { getStorage, ref as storageRef, uploadBytes, uploadBytesResumable, getDownloadURL, deleteObject } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-storage.js';
import { getMessaging, getToken, deleteToken, onMessage } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-functions.js';
import { firebaseConfig, vapidKey } from './firebase-config.js';
import { orderEditSnapshot, assertOrderUnchanged } from './editing-state.mjs?v=2026.11.20.03';
import { prepareArticleEdit, remapDefectIndex, availableReturnItems, appendOrderReturn, cancelOrderReturn } from './order-integrity.mjs?v=2026.11.27.01';
import { eventSearchText, matchesSearch, normalizeSearch, orderDataText, matchesOrderFields } from "./order-search.mjs?v=2026.11.30.02";
import { orderDeliveryLabels, orderPaymentLabels, orderPaymentLabel, isOrderPaymentType, deliveryAddressLimit, mainCommentLimit, storedOrderDeliveryDetails, driverOrdersForDate, driverSheetHtml } from './order-delivery.mjs?v=2026.12.17.1';
import { drafts, draftKey } from './draft-store.mjs?v=2026.11.16.04';
import { createWarehouseMapPanel, warehouseMapUrl, warehouseMapPageUrl, mapArticleQuery, validMapCells, articleHistoryKey, buildPickTargets, warehousePickRouteUrl } from './warehouse-map-panel.mjs?v=2026.12.05.pick-route';
import { composerHtml, bindChatComposer, chatTime, chatDay } from './chat-ui.mjs?v=2026.12.03.direct-chat';
import { bindDirectChatReactions, directReactionControls, nextDirectReactions } from './direct-chat-reactions.mjs?v=2026.12.03.direct-chat';
import { createDirectChatHistory } from './direct-chat-history.mjs?v=2026.12.03.direct-chat';
import { bindDirectChatDraft } from './direct-chat-draft.mjs?v=2026.12.03.direct-chat';
import { buildOrderHistory, getOrderCreator, assemblyProgress, splitDefectDescription, formatDefectDescription, formatWorkflowDuration, orderWorkflowTimes, createVisibleCommentCounts } from './order-history.mjs?v=2026.12.17.1';
import { buildStaffConversations } from './staff-conversations.mjs?v=2026.11.16.05';
import { createForegroundSync } from './foreground-sync.mjs?v=2026.11.18.01';
import { createInspectionItems } from './inspection-items.mjs?v=2026.12.28.2';
import { createDirectChatReceipts, observeVisibleChatMessages } from './direct-chat-receipts.mjs?v=2026.12.03.direct-chat';
import { createDirectChatNoticeSync } from './direct-chat-notices.mjs?v=2026.12.03.01';
import { createPhotoSharing, decoratePhotoSharing, decorateDefectPhotoActions, deliverSharedPhoto, photoDataUrl } from './photo-sharing.mjs?v=2026.12.14.3';
import { areOrderArticlesReady, canTransitionOrderStatus, statusAfterDefectDecision } from './order-workflow.mjs?v=2026.12.17.5';
import { NOTIFICATION_CATEGORIES, NOTIFICATION_CATEGORY_KEYS, normalizeNotificationSettings, groupNotifications, NOTIFICATION_SECTIONS, normalizeChatNotice, isChatReminder, notificationLink } from './notification-settings.mjs?v=2026.12.03.mentions';
import { searchClients, searchProducts, findClientCandidates, clientPhone, clientAddress, clientComment } from './client-directory.mjs?v=2026.11.12.07';
import { shipmentOrderDateKey as getShipmentOrderDateKey, shipmentItemsForDate as buildShipmentItemsForDate } from './warehouse-operations.mjs?v=2026.12.17.1';
document.documentElement.classList.toggle('warehouse-desktop-app',window.warehouseDesktop?.isDesktopApp===true);
const firebaseApp=initializeApp(firebaseConfig),auth=getAuth(firebaseApp),db=getFirestore(firebaseApp),messaging=getMessaging(firebaseApp),storage=getStorage(firebaseApp),staffAuth=getAuth(initializeApp(firebaseConfig,'amp-staff-provisioner'));
const warehouseFunctions=getFunctions(firebaseApp,'europe-west1'),enqueueWarehousePush=httpsCallable(warehouseFunctions,'enqueueWarehousePush'),getStaffDirectoryCallable=httpsCallable(warehouseFunctions,'getStaffDirectory'),getDirectChatThreadsCallable=httpsCallable(warehouseFunctions,'getDirectChatThreads');
let signedInUser=null,profileName='',canManageUsers=false,profileUnsubscribe=null,ordersUnsubscribe=null,chatUnsubscribe=null,directChatUnsubscribe=null,chatBadgeUnsubscribe=null,chatUnreadReceiptUnsubscribe=null,notificationsUnsubscribe=null,serverCache=new Map(),entryUnsubscribes=new Map(),defectEntryUnsubscribes=new Map(),pendingWrites=new Set(),pendingOrderData=new Map(),initialCloudLoad=true;
let directChatNoticeSync=null;
let chatLegacyHistoryLoaded=false,chatLegacyHistoryLoading=false,chatLegacyHistoryCursor=null;
let ordersRetryTimer=null,ordersRetryDelay=3000,ordersConnectionNoticeShown=false,ordersListenerBlocked=false;
const roles={warehouse:'Кладовщик',manager:'Менеджер',chief_accountant:'Главный бухгалтер',accountant:'Бухгалтер',director:'Директор'};
const isManagerRole=()=>['manager','chief_accountant','accountant'].includes(state.role);
const isShipmentLocked=o=>['Отгружен кладовщиком','Отгружен менеджером','Клиент забрал самовывозом'].includes(o?.status)&&!canManageUsers;
const canEditOrder=o=>!!o&&!isShipmentLocked(o);

 // Cache derived search text per order object so typing in the search field does not
 // repeatedly rebuild article strings for every row. The signature detects local edits.
const searchDate = value => value ? [localDateKey(value),fmtDateTime(value)].join(' ') : '';
function searchableEvents(order, entries) {
  return buildOrderHistory({...order,entries},{staffDirectory}).map(event=>eventSearchText(event,searchDate)).join(' ');
}
// Orders and entries can also be edited in place. Validate the contents
// before reusing history text, and release the index when search ends.
let searchIndex=null,searchStaffKey='';
function prepareOrderSearch(query){
  if(!query){searchIndex=null;searchStaffKey='';return null;}
  const staffKey=JSON.stringify([...staffDirectory].map(([id,p])=>
    [id,typeof p==='string'?p:p?.displayName,p?.name,p?.authorName]));
  if(!searchIndex||staffKey!==searchStaffKey){
    searchIndex=new WeakMap();
    searchStaffKey=staffKey;
  }
  const words=normalizeSearch(query).split(/\s+/).filter(Boolean);
  return order=>{
    let key;
    try{key=JSON.stringify(order);}catch{}
    let cached=searchIndex.get(order);
    if(!cached||!key||key!==cached.key){
      cached={key,text:orderSearchText(order)};
      if(key&&key.length<=32768)searchIndex.set(order,cached);
      else searchIndex.delete(order);
    }
    return words.every(word=>cached.text.includes(word));
  };
}
function orderSearchText(order) {
  const articles = (order.articles || []).map(item=>[item.article,item.collected?'собрано':'не собрано',
    item.shipmentChecked?'проверено к отгрузке':''].join(' '));
  return normalizeSearch([orderDataText(order,searchDate), orderDeliveryLabels[order.deliveryType || 'city'],
    orderPaymentLabel(order.paymentType), order.assemblyInProgress?'сборка начата':'', ...articles,
    searchableEvents(order,order.entries || [])].join(' '));
}
async function indexEntryHistory() {
  clearArchiveLookup();
  if(!$('searchInput').value.trim()){$('entrySearchProgress').textContent='Введите артикул, номер, клиента, комментарий или другое слово в поиске.';return;}
  scheduleRender();
}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isoNow=()=>new Date().toISOString();
const asDate=d=>{if(!d)return null;if(typeof d.toDate==='function')return d.toDate();if(typeof d.toMillis==='function')return new Date(d.toMillis());if(d instanceof Date)return d;const out=new Date(d);return Number.isNaN(out.getTime())?null:out};
const dateFormatter=new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'short',year:'numeric'});
const dateTimeFormatter=new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const todayFormatter=new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'numeric',month:'long'});
const fmtDate=d=>{const date=asDate(d);return date?dateFormatter.format(date):'—'};
const fmtDateTime=d=>{const date=asDate(d);return date?dateTimeFormatter.format(date):'—'};
let state={orders:[],notices:[],role:'warehouse',seen:{},extraPhoneNotifications:false,notificationSettings:normalizeNotificationSettings()};
let profileAvatarUrl='',selectedAvatarFile=null,avatarPreviewUrl='',staffDirectoryUnsubscribe=null;
let activeFilter='all', selectedId=null, pendingDefectId=null, pendingNotificationOrderId='', pendingNotificationChat=false, pendingGroupMessageId='', pendingDirectChatThreadId='', pendingDirectChatPeerId='', pendingDirectMessageId='', chatReplyTo=null, chatUnread=false, chatUnreadReceiptCount=0, chatLegacyUnread=false, chatFilterText='', chatFilterMode='all', currentOrdersPage=1;
let pendingNotificationLoadId='',skipRestoredModal=false;
const pendingOrderCreateDrafts=new Map();
const ordersPageSize=50;
const notificationParams=new URLSearchParams(location.search);
pendingNotificationOrderId=notificationParams.get('order')||'';
pendingNotificationChat=notificationParams.get('chat')==='1';
pendingGroupMessageId=notificationParams.get('groupMessage')||'';
pendingDirectChatThreadId=notificationParams.get('directChat')||'';
pendingDirectChatPeerId=notificationParams.get('peer')||'';
pendingDirectMessageId=notificationParams.get('directMessage')||'';
skipRestoredModal=!!(pendingNotificationChat||pendingDirectChatThreadId||pendingNotificationOrderId);
const $=id=>document.getElementById(id), modal=$('modalBackdrop');
const generatorScreen=createGeneratorScreen({
 db,doc,collection,query,orderBy,onSnapshot,
 call:httpsCallable(warehouseFunctions,'manageGeneratorHoursV2',{timeout:15000}),
 canOperate:()=>!!signedInUser&&(canManageUsers||state.role==='warehouse'||state.role==='director')
});
function openGenerator(){
 if(!signedInUser||document.querySelector('.app-shell').hidden)return;
 const replaceSidebar=sidebarHistoryEntry;
 if(replaceSidebar)closeSidebar(true);
 showModal('Генератор','<section id="generatorScreen" aria-label="Учёт моточасов"></section>',[button('Закрыть','close')],'УЧЁТ МОТОЧАСОВ',{replaceSidebar});
 generatorScreen.open($('generatorScreen'));
}
$('generatorNavButton')?.addEventListener('click',openGenerator);
let uiStateRestored=false,lastUiSave=0;
const isAndroidWarehouse=()=>/WarehouseOrdersAndroid/.test(navigator.userAgent);
const isPhoneDevice=()=>/Android|iPhone|iPod|Mobile/i.test(navigator.userAgent);
const isAndroidClient=()=>/Android|WarehouseOrdersAndroid/i.test(navigator.userAgent);
function renderDataSyncStatus(status){
 const indicator=$('dataSyncIndicator');if(!indicator)return;
 indicator.hidden=!isAndroidClient()||status==='idle'||!signedInUser;
 indicator.dataset.state=status;
 const labels={syncing:'Обновляем данные…',waiting:'Ожидаем соединения…',offline:'Нет сети · показаны сохранённые данные',blocked:'Не удалось получить доступ к данным'};
 $('dataSyncLabel').textContent=labels[status]||'';
 $('modeLabel').textContent=status==='idle'?'Вы онлайн':status==='offline'?'Нет сети':'Обновление данных';
 $('modeSub').textContent=status==='idle'?'Подключено к облаку':labels[status]||'';
}
const foregroundDataSync=createForegroundSync({
 reconnect:async()=>{
  resumeOrdersListener();
  // A fresh transport clears Firestore's backoff after Android suspends its
  // connection. Existing listeners, cached data and queued writes stay intact.
  if(!signedInUser||navigator.onLine===false)return;
  try{await disableNetwork(db);}finally{await enableNetwork(db);}
 },
 onStateChange:renderDataSyncStatus
});
foregroundDataSync.network(navigator.onLine!==false);
const warehouseMapPanel=createWarehouseMapPanel();
const inspectionItems=createInspectionItems({
 watch:(next,error)=>onSnapshot(query(collection(db,'inspectionItems'),where('status','in',['pending','checked'])),{includeMetadataChanges:true},snapshot=>next({items:snapshot.docs.map(doc=>({id:doc.id,...doc.data()})),fromCache:snapshot.metadata.fromCache}),error),
 manage:async data=>(await httpsCallable(warehouseFunctions,'manageInspectionItem')(data)).data,
 getSession:()=>signedInUser?{uid:signedInUser.uid,role:state.role,admin:canManageUsers}:null,
 getClients:()=>clients,getProducts:()=>productsCatalog,attachPartSearch,getStorageAddresses:lookupWarehouseMapAddresses,showModal,closeModal,toast,
 decoratePhotos:root=>decorateDefectPhotoActions(root,isAndroidWarehouse()),
 preparePhotoPreviews:async files=>Promise.all((await readPhotos(files)).map(photoDataUrl)),
 wireDefectForm,upload:uploadInspectionPhotos
});
const photoSharing=createPhotoSharing({prepare:source=>Array.isArray(source)?createDefectPhotoCollage(source):window.AndroidWarehouse?.sharePhotoToViber?fetchPhotoBlob(source):fetchPhotoAsPng(source),toPng:photoBlobAsPng,notify:message=>toast(message)});
async function showArticleOnMap(article,addresses=[],articleIndex=null){
 if(!mapArticleQuery(article)){toast('В позиции не указан артикул.');return;}
 if(isPhoneDevice()||window.Capacitor?.isNativePlatform?.()){
  // Open WebGL at top level: embedded Android WebViews can render an empty iframe.
  const orderId=selectedId,uid=signedInUser?.uid,url=warehouseMapPageUrl(article,addresses,orderId,location.origin);
  if(Number.isInteger(articleIndex)&&(state.role==='warehouse'||canManageUsers))await toggleAssemblyProgress(orderId,articleIndex);
  if(selectedId===orderId&&signedInUser?.uid===uid)location.assign(url);return;
 }
 window.open(warehouseMapUrl(article,addresses),'_blank','noopener,noreferrer');
 if(Number.isInteger(articleIndex)&&(state.role==='warehouse'||canManageUsers))void toggleAssemblyProgress(selectedId,articleIndex);
}
const ordersCacheKey=uid=>'warehouse_orders_snapshot_v1_'+uid;
let ordersCacheSaveTimer=null,ordersCachePendingUid='';
function writeOrdersCache(uid){
 if(!isAndroidWarehouse()||!uid||signedInUser?.uid!==uid)return;
 try{
  // Keep a bounded snapshot; Firestore remains the source of truth.
  const orders=state.orders.slice(-2000).map(o=>({
   ...o,
   articles:Array.isArray(o.articles)?o.articles:[],
   entries:Array.isArray(o.entries)?o.entries.map(e=>({...e,photos:[]})):[]
  }));
  localStorage.setItem(ordersCacheKey(uid),JSON.stringify({savedAt:Date.now(),orders}));
 }catch(err){console.warn('Не удалось сохранить локальный снимок заказов',err);}
}
function flushOrdersCache(){
 if(ordersCacheSaveTimer!==null){clearTimeout(ordersCacheSaveTimer);ordersCacheSaveTimer=null;}
 const uid=ordersCachePendingUid;ordersCachePendingUid='';
 if(uid)writeOrdersCache(uid);
}
function saveOrdersCache(){
 if(!isAndroidWarehouse()||!signedInUser)return;
 ordersCachePendingUid=signedInUser.uid;
 if(ordersCacheSaveTimer!==null)clearTimeout(ordersCacheSaveTimer);
 ordersCacheSaveTimer=setTimeout(flushOrdersCache,200);
}
window.addEventListener('pagehide',flushOrdersCache);
function restoreOrdersCache(uid){
 if(!isAndroidWarehouse()||!uid)return false;
 try{
  const raw=localStorage.getItem(ordersCacheKey(uid));if(!raw)return false;
  const cached=JSON.parse(raw);
  if(!cached||!Array.isArray(cached.orders))return false;
  state.orders=cached.orders.filter(o=>o&&typeof o.id==='string'&&typeof o.status==='string');
  serverCache=new Map(state.orders.map(o=>[o.id,{...o,articles:Array.isArray(o.articles)?o.articles.map(x=>({...x})):[],entries:Array.isArray(o.entries)?o.entries.map(x=>({...x})):[]}]));
  return state.orders.length>0;
 }catch(err){console.warn('Не удалось восстановить локальный снимок заказов',err);return false;}
}
function saveUiState(){
  try{
    const chatBox=$('chatMessages');
    const modalOpen=!!(modal&&!modal.hidden);
    const modalTitle=$('modalTitle')?.textContent||'';
    const isChat=modalOpen&&modalTitle==='Общий чат';
    const orderId=modalOpen&&modalTitle.includes('№')&&modal.dataset.orderDetail?String(modal.dataset.orderDetail):'';
    (isAndroidWarehouse()?localStorage:sessionStorage).setItem(isAndroidWarehouse()?'warehouseUiStateAndroid':'warehouseUiState',JSON.stringify({
      scrollX:window.scrollX||0,scrollY:window.scrollY||0,
      orderFilters:Object.fromEntries(['deliveryFilter','paymentFilter','orderDateField'].map(id=>[id,$(id).value])),activeFilter,search:$('searchInput')?.value||'',
      dateFrom:$('dateFromFilter')?.value||'',dateTo:$('dateToFilter')?.value||'',
      currentOrdersPage,modalType:isChat?'chat':orderId?'order':'',
      orderId,chatScrollTop:chatBox?.scrollTop||0
    }));
  }catch{}
}
function restoreUiState(){
  if(uiStateRestored)return;
  uiStateRestored=true;
  try{
    const raw=(isAndroidWarehouse()?localStorage:sessionStorage).getItem(isAndroidWarehouse()?'warehouseUiStateAndroid':'warehouseUiState');
    if(!raw)return;
    const saved=JSON.parse(raw);
    for(const id of ['deliveryFilter','paymentFilter','orderDateField'])if(saved.orderFilters?.[id]){$(id).value=saved.orderFilters[id];$('deliveryFilter').closest('details').open=true;}
    if(saved.activeFilter)activeFilter=saved.activeFilter;
    if($('searchInput')&&typeof saved.search==='string')$('searchInput').value=saved.search;
    if($('dateFromFilter')&&typeof saved.dateFrom==='string')$('dateFromFilter').value=saved.dateFrom;
    if($('dateToFilter')&&typeof saved.dateTo==='string')$('dateToFilter').value=saved.dateTo;
    currentOrdersPage=Math.max(1,Number(saved.currentOrdersPage)||1);
    render();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      window.scrollTo(Number(saved.scrollX)||0,Number(saved.scrollY)||0);
      if(skipRestoredModal)return;
      if(saved.modalType==='order'&&saved.orderId){
        openOrder(saved.orderId);
      }else if(saved.modalType==='chat'){
        openChat();
        if(Number(saved.chatScrollTop)>0){
          const target=Number(saved.chatScrollTop);
          const restoreChatScroll=()=>{const box=$('chatMessages');if(box)box.scrollTop=target;};
          setTimeout(restoreChatScroll,500);
        }
      }
    }));
  }catch(err){console.warn('Не удалось восстановить состояние страницы',err);}
}
window.addEventListener('scroll',()=>{
  const now=Date.now();
  if(now-lastUiSave<150)return;
  lastUiSave=now;saveUiState();
},{passive:true});
window.addEventListener('pagehide',saveUiState);
window.addEventListener('beforeunload',saveUiState);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveUiState();});
document.addEventListener('input',saveUiState,true);
document.addEventListener('change',saveUiState,true);
document.addEventListener('click',()=>{setTimeout(saveUiState,0)},true);

const THEME_MIGRATION_KEY='warehouse_graphite_theme_v1';
try{
  if(localStorage.getItem(THEME_MIGRATION_KEY)!=='done'){
    localStorage.setItem('ampTheme','dark');
    localStorage.setItem(THEME_MIGRATION_KEY,'done');
  }
}catch{}
const savedTheme=localStorage.getItem('ampTheme')||'dark';
function applyTheme(theme){
  const next=theme==='dark'?'dark':'light';
  document.body.classList.toggle('dark-theme',next==='dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',next==='dark'?'#0b1016':'#e4edf3');
  localStorage.setItem('ampTheme',next);
  return next;
}
applyTheme(savedTheme);

function watchNotifications(){
  notificationsUnsubscribe?.();
  if(!signedInUser)return;
  const viewerId=signedInUser.uid;
  const noticeSync=createDirectChatNoticeSync({viewerId,
    isCurrentAccount:()=>signedInUser?.uid===viewerId,
    markRead:notice=>markNotificationItemsRead([notice]),
    onError:error=>console.warn('Не удалось синхронизировать прочтение личного уведомления',error)
  });
  directChatNoticeSync=noticeSync;
  const retryReadNotices=()=>noticeSync.retry();
  const resumeReadNotices=()=>{if(document.visibilityState==='visible')noticeSync.retry();};
  window.addEventListener('online',retryReadNotices);
  document.addEventListener('visibilitychange',resumeReadNotices);
  let knownNoticeIds=new Set(state.notices.map(n=>n.id));
  let initialSnapshot=true;
  // Only surface notifications created while this live listener is active.
  // Firestore can replay changes accumulated during sleep/offline; keep those in history, not as a toast flood.
  const listenerStartedAt=Date.now();
  const isFreshLiveNotice=n=>{
    const expiresAt=Number(n.expiresAt);
    if(Number.isFinite(expiresAt)&&expiresAt>0&&Date.now()>expiresAt)return false;
    const created=asDate(n.createdAt||n.at)?.getTime();
    return Number.isFinite(created)&&created>=listenerStartedAt-5000&&Date.now()-created<=60000;
  };
  const q=query(collection(db,'users',signedInUser.uid,'notifications'),orderBy('createdAt','desc'),limit(100));
  const unsubscribeNotices=onSnapshot(q,snap=>{
    const next=snap.docs.map(d=>({id:d.id,...d.data(),at:d.data().createdAt||d.data().at||isoNow()}))
      .filter(n=>!isChatReminder(n)&&(!n.authorId||String(n.authorId)!==String(signedInUser.uid))).map(normalizeChatNotice);
    if(!initialSnapshot){
      const freshNotices=next.filter(n=>!knownNoticeIds.has(n.id)&&!n.read&&isFreshLiveNotice(n));
      const attentionNotices=freshNotices.filter(shouldShowAttentionToast);
      freshNotices.filter(n=>!isInboxNotice(n)).forEach(showInAppNoticePopup);
      if(attentionNotices.length===1)showAttentionToast(attentionNotices[0]);
      else if(attentionNotices.length>1)showAttentionToastBatch(attentionNotices);
      for(const n of freshNotices){
        if(window.warehouseDesktop?.isDesktopApp||usesGroupMentionPopup(n)){
          void presentForegroundNotification({...n,body:n.message||n.body,link:notificationLink(n,'https://hlebish.github.io/warehouse_orders/')});
        }
      }
    }
    initialSnapshot=false;
    knownNoticeIds=new Set(next.map(n=>n.id));state.notices=next;paintNotices();refreshNotificationCenter?.();renderStaffPanel();
    noticeSync.updateNotices(next);
  },err=>console.error('Не удалось загрузить историю уведомлений',err));
  notificationsUnsubscribe=()=>{
    unsubscribeNotices();noticeSync.dispose();
    if(directChatNoticeSync===noticeSync)directChatNoticeSync=null;
    window.removeEventListener('online',retryReadNotices);
    document.removeEventListener('visibilitychange',resumeReadNotices);
  };
}
function flagOn(n,key){return n?.[key]===true||n?.[key]==='true'||n?.[key]===1}
function isMentionNotice(n){if(n?.directChatThreadId)return false;const t=String(n?.title||'').toLocaleLowerCase('ru');return flagOn(n,'isMention')||t.includes('упомянули вас')||t.includes('вас упомянули')||n?.category==='mention'}
function shouldShowAttentionToast(n){return isMentionNotice(n)||flagOn(n,'isReply')||!!(n?.directChatThreadId&&(flagOn(n,'isUrgent')||n.forwardedContext||flagOn(n,'isMention')))}
function isInboxNotice(n){return isMentionNotice(n)||flagOn(n,'isReply')||!!n?.directChatThreadId||n?.target==='chat'}
const notificationSoundUrl='./elivered-message-sound.mp3?v=2026.12.01';
let alertContext,alertBuffer,loadingAlert=false;
function prepareNotificationSound(){
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  if(!AudioContextClass)return;
  try{
    alertContext??=new AudioContextClass();
    if(alertContext.state!=='running')alertContext.resume().catch(()=>{});
    if(alertBuffer||loadingAlert)return;
    loadingAlert=true;
    fetch(notificationSoundUrl).then(response=>{
      if(!response.ok)throw new Error('Notification audio '+response.status);
      return response.arrayBuffer();
    }).then(bytes=>alertContext.decodeAudioData(bytes))
      .then(buffer=>{alertBuffer=buffer;})
      .catch(error=>console.warn('Не удалось загрузить звук уведомления',error))
      .finally(()=>{loadingAlert=false;});
  }catch(error){console.warn('Не удалось подготовить звук уведомления',error);}
}
for(const event of ['click','keydown'])document.addEventListener(event,prepareNotificationSound,{capture:true});
function playNotificationSound(){
  try{
    if(alertContext?.state==='running'&&alertBuffer){
      const source=alertContext.createBufferSource();
      source.buffer=alertBuffer;
      source.connect(alertContext.destination);
      source.start();
      return true;
    }
    if(window.warehouseDesktop?.isDesktopApp)new Audio(notificationSoundUrl).play().catch(()=>{});
  }catch(error){console.warn('Не удалось воспроизвести звук уведомления',error);}
  return false;
}
const activeInAppPopups=new Set();
function usesGroupMentionPopup(notice){
 return !!notice.groupMessageId&&shouldShowAttentionToast(notice)&&!window.warehouseDesktop?.isDesktopApp&&!window.AndroidWarehouse&&
   (!('Notification' in window)||Notification.permission!=='granted');
}
function showInAppNoticePopup(n){
 if(!n)return;
 const isDirectChat=!!n.directChatThreadId;
 if(!isDirectChat&&!usesGroupMentionPopup(n)&&(isInboxNotice(n)||!window.matchMedia?.('(min-width: 900px)').matches))return;
 const key=String(n.eventId||n.id||'');if(!key||activeInAppPopups.has(key))return;
 activeInAppPopups.add(key);
 const stack=$('toastStack');if(!stack)return;
 const card=document.createElement('article');card.className='in-app-notice-popup'+(isDirectChat?' direct-chat-notice-popup':'');
 card.dataset.noticeKey=key;
 const heading=n.forwardedContext?((n.forwardedContext.isUrgent?'Срочно · ':'')+(n.forwardedContext.isReply?'Вам ответили':'Вас упомянули')):n.directChatThreadId?'Новое личное сообщение':n.isUrgent?'🚨 Срочное сообщение':isMentionNotice(n)?'Вас упомянули':n.isReply?'Вам ответили':n.target==='chat'?'Новое сообщение в общем чате':'Новое уведомление';
 const sender=String(n.title||'Заказы · Склад');
 const message=String(n.message||n.body||'Откройте, чтобы посмотреть подробности');
 const title=document.createElement('b');title.textContent=heading;
 const who=document.createElement('strong');who.textContent=sender;
 const body=document.createElement('p');body.textContent=message;
 const actions=document.createElement('div');actions.className='in-app-notice-actions';
 const open=document.createElement('button');open.type='button';open.className='small-button primary-soft';open.textContent='Открыть';open.addEventListener('click',()=>{card.remove();activeInAppPopups.delete(key);openMentionNotice(n)});
 const close=document.createElement('button');close.type='button';close.className='small-button';close.textContent='Закрыть';close.addEventListener('click',()=>{card.remove();activeInAppPopups.delete(key)});
 actions.append(open,close);card.append(title,who,body,actions);stack.append(card);
 while(stack.querySelectorAll('.in-app-notice-popup').length>3){const oldest=stack.querySelector('.in-app-notice-popup');if(!oldest)break;activeInAppPopups.delete(oldest.dataset.noticeKey||'');oldest.remove();}
 setTimeout(()=>{card.remove();activeInAppPopups.delete(key)},12000);
}
function showAttentionToast(n){
  if(!n)return;
  if(n.directChatThreadId&&flagOn(n,'isUrgent')){openUrgentDirectNotice(n);renderStaffPanel();return;}
  if(n.directChatThreadId){showInAppNoticePopup(n);renderStaffPanel();return;}
  renderStaffPanel();
}
function showAttentionToastBatch(items){
 if(!items.length)return;
 items.filter(n=>n?.directChatThreadId&&flagOn(n,'isUrgent')).forEach(openUrgentDirectNotice);
 items.filter(n=>n?.directChatThreadId&&!flagOn(n,'isUrgent')).forEach(showInAppNoticePopup);
 renderStaffPanel();
}
function openPendingGroupChat(){
 if(!signedInUser||!pendingNotificationChat)return;
 const id=pendingGroupMessageId;
 pendingNotificationChat=false;pendingGroupMessageId='';
 openChat(id);
}
async function openPendingDirectChat(){
 const threadId=String(pendingDirectChatThreadId||''),peerId=String(pendingDirectChatPeerId||''),messageId=String(pendingDirectMessageId||'');
 if(!threadId||!peerId||!signedInUser)return;
 pendingDirectChatThreadId='';pendingDirectChatPeerId='';pendingDirectMessageId='';
 await openDirectChatByIds(threadId,peerId,messageId);
}
async function openDirectChatByIds(threadId,peerId,messageId=''){
 const requestedThreadId=String(threadId||''),id=String(peerId||'');
 if(!requestedThreadId||!id||!signedInUser)return;
 // Already delivered links can still point at the private copy of a group message.
 if(String(messageId).startsWith('forwarded-')){
  const viewer=signedInUser.uid;
  try{
   const copy=await getDoc(doc(db,'directChats',requestedThreadId,'messages',messageId));
   if(signedInUser?.uid!==viewer)return;
   const context=copy.data()?.forwardedContext;
   if(context?.kind==='chat'&&context.messageId){openChat(context.messageId);return;}
  }catch(error){console.warn('Не удалось проверить исходное сообщение',error);}
 }
 const peer=await resolveDirectChatPeer(id);
 if(!peer){toast('Не удалось найти отправителя личного сообщения. Обновите список сотрудников и откройте уведомление ещё раз.');return;}
 await openDirectChat(peer,requestedThreadId,String(messageId||''));
}
async function resolveDirectChatPeer(peerId){
 const id=String(peerId||'');if(!id)return null;
 const cached=staffDirectory.get(id);if(cached)return cached;
 try{
  const peerSnap=await getDoc(doc(db,'staffDirectory',id));
  if(peerSnap.exists()){const peer={uid:id,...peerSnap.data()};staffDirectory.set(id,peer);return peer;}
 }catch(error){console.warn('Не удалось прочитать отправителя из каталога сотрудников',error);}
 try{
  const result=await getStaffDirectoryCallable();
  const staff=Array.isArray(result.data?.staff)?result.data.staff:[];
  staff.forEach(person=>{if(person?.uid&&person.active===true)staffDirectory.set(person.uid,person)});
  return staffDirectory.get(id)||null;
 }catch(error){console.warn('Не удалось обновить каталог для личного уведомления',error);return null;}
}
async function openMentionNotice(n){
 if(n?.groupMessageId){openChat(n.groupMessageId);return;}
 if(n?.orderId){openOrderAtEntry(String(n.orderId),n.entryId||'');return;}
 if(n?.directChatThreadId&&n?.authorId){
  closeModal();
  const peer=await resolveDirectChatPeer(n.authorId);
  if(!peer){toast('Не удалось найти отправителя личного сообщения. Обновите список сотрудников и откройте уведомление ещё раз.');return;}
  await openDirectChat(peer,n.directChatThreadId,String(n.directMessageId||''));
  return;
 }
 if(n?.target==='chat'||n?.category==='chat'||n?.category==='replies'){openChat();return;}
 showNotifications();
}
function showDirectUrgentAlert(message,peer,messageId='',threadId='',noticeId=''){
 const info={message:String(message||'Срочное обращение'),peer,messageId,threadId:threadId||(directChatTarget?directChatThreadId(signedInUser?.uid,directChatTarget.uid):''),noticeId:String(noticeId||'')};
 const notice=state.notices.find(n=>!n.read&&n.directChatThreadId===info.threadId&&n.authorId===peer?.uid&&flagOn(n,'isUrgent'));
 if(!info.noticeId)info.noticeId=String(notice?.id||'');
 const key=info.noticeId||`${info.threadId}:${messageId}`;
 urgentDirectAlertCache.set(key,info);
 document.querySelector('.direct-urgent-fullscreen')?.remove();
 const overlay=document.createElement('div');overlay.className='direct-urgent-fullscreen';overlay.setAttribute('role','alertdialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','directUrgentTitle');
 const card=document.createElement('section');card.className='direct-urgent-fullscreen-card';
 const icon=document.createElement('div');icon.className='direct-urgent-fullscreen-icon';icon.textContent='🚨';
 const title=document.createElement('h2');title.id='directUrgentTitle';title.textContent='СРОЧНОЕ ЛИЧНОЕ СООБЩЕНИЕ';
 const sender=document.createElement('b');sender.className='direct-urgent-fullscreen-sender';sender.textContent=peer?.displayName||'Сотрудник';
 const text=document.createElement('p');text.className='direct-urgent-fullscreen-message';text.textContent=info.message;
 const hint=document.createElement('small');hint.textContent='Отправитель ждёт подтверждения прочтения.';
 const actions=document.createElement('div');actions.className='direct-urgent-fullscreen-actions';
 const ack=document.createElement('button');ack.type='button';ack.className='primary-button';ack.textContent='✓ Отметить прочитанным';ack.addEventListener('click',()=>void acknowledgeDirectUrgentMessage(messageId,info.threadId,info.noticeId));
 const hide=document.createElement('button');hide.type='button';hide.className='secondary-button';hide.textContent='Скрыть';hide.addEventListener('click',()=>hideUrgentDirectAlert(key));
 overlay.addEventListener('click',event=>{if(event.target===overlay)hideUrgentDirectAlert(key)});
 actions.append(ack,hide);card.append(icon,title,sender,text,hint,actions);overlay.append(card);document.body.append(overlay);
 activeUrgentDirectOverlay=overlay;
 syncUrgentDirectTrayItem(key,info);
}
const urgentDirectAlertCache=new Map(),openedUrgentNoticeIds=new Set(),hiddenUrgentNoticeIds=new Set();
let activeUrgentDirectOverlay=null;
function isUrgentNoticeHidden(id){if(!id)return false;if(hiddenUrgentNoticeIds.has(id))return true;try{return sessionStorage.getItem('hiddenUrgentDirect:'+id)==='1'}catch{return false}}
async function openUrgentDirectNotice(notice){
 const key=String(notice?.id||notice?.eventId||'');if(!key||isUrgentNoticeHidden(key)||openedUrgentNoticeIds.has(key))return;
 openedUrgentNoticeIds.add(key);
 if(notice.directMessageId){
  const threadId=String(notice.directChatThreadId||''),messageId=String(notice.directMessageId);
  const peer=staffDirectory.get(String(notice.authorId||''))||{uid:String(notice.authorId||''),displayName:String(notice.title||'Сотрудник')};
  try{
   const message=await getDoc(doc(db,'directChats',threadId,'messages',messageId));
   if(message.exists()&&Array.isArray(message.data()?.urgentAckBy)&&message.data().urgentAckBy.includes(signedInUser?.uid)){
    await markNotificationItemsRead([notice]);renderStaffPanel();return;
   }
   showDirectUrgentAlert(message.exists()?message.data()?.text:notice.message||notice.body,peer,messageId,threadId,key);
  }catch(err){console.warn('Не удалось проверить подтверждение срочного сообщения',err);showDirectUrgentAlert(notice.message||notice.body,peer,messageId,threadId,key)}
  return;
 }
 if(activeUrgentDirectOverlay&&directChatTarget?.uid===String(notice.authorId||''))return;
 await openMentionNotice(notice);
}
function syncUrgentDirectTrayItem(key,info){
 const stack=$('toastStack');if(!stack||!info)return;
 let item=[...stack.querySelectorAll('[data-urgent-direct-tray]')].find(node=>node.dataset.urgentDirectTray===key);
 if(!item){item=document.createElement('button');item.type='button';item.className='urgent-direct-tray';item.dataset.urgentDirectTray=key;item.addEventListener('click',()=>{const cached=urgentDirectAlertCache.get(key);if(cached)showDirectUrgentAlert(cached.message,cached.peer,cached.messageId,cached.threadId,cached.noticeId);else{hiddenUrgentNoticeIds.delete(key);try{sessionStorage.removeItem('hiddenUrgentDirect:'+key)}catch{}const n=state.notices.find(x=>x.id===key);if(n)void openMentionNotice(n)}});stack.append(item)}
 item.textContent='🚨 Срочное сообщение от '+String(info.peer?.displayName||'сотрудника')+' · Показать';
}
function hideUrgentDirectAlert(key){
 activeUrgentDirectOverlay?.remove();activeUrgentDirectOverlay=null;
 hiddenUrgentNoticeIds.add(key);try{sessionStorage.setItem('hiddenUrgentDirect:'+key,'1')}catch{}
 const info=urgentDirectAlertCache.get(key);if(info)syncUrgentDirectTrayItem(key,info);
 if(info?.threadId&&directChatTarget?.uid&&directChatThreadId(signedInUser?.uid,directChatTarget.uid)===info.threadId&&!modal.hidden&&$('modalTitle')?.textContent==='Личный чат')closeModal();
}
function watchChatBadge(){
  chatBadgeUnsubscribe?.();
  chatUnreadReceiptUnsubscribe?.();
  if(!signedInUser)return;
  let initialSnapshot=true;
  let knownMessageIds=new Set();
  const listenerStartedAt=Date.now();
  const isFreshLiveMessage=m=>{
    const created=asDate(m.createdAt)?.getTime();
    return Number.isFinite(created)&&created>=listenerStartedAt-5000&&Date.now()-created<=60000;
  };
  const refreshUnread=()=>{
    chatUnread=chatUnreadReceiptCount>0||chatLegacyUnread;
    paintChatBadge();
  };
  chatUnreadReceiptCount=0;
  chatLegacyUnread=false;
  chatUnreadReceiptUnsubscribe=onSnapshot(
    query(collection(db,'chatUnread'),where('recipientUserId','==',signedInUser.uid)),
    snap=>{
      chatUnreadReceiptCount=snap.size;
      refreshUnread();
    },
    err=>console.error('Не удалось проверить полный список непрочитанных сообщений',err)
  );
  const q=query(collection(db,'chatMessages'),where('createdAt','>=',new Date(0)),where('createdAt','<=',new Date('9999-12-31T23:59:59.999Z')),orderBy('createdAt','desc'),limit(50));
  chatBadgeUnsubscribe=onSnapshot(q,snap=>{
    const messages=snap.docs.map(d=>({id:d.id,...(d.data()||{})}));
    if(!initialSnapshot){
      messages.filter(m=>!knownMessageIds.has(m.id)&&m.authorId&&m.authorId!==signedInUser.uid&&isFreshLiveMessage(m)
        &&Array.isArray(m.notificationRecipientIds)&&m.notificationRecipientIds.includes(signedInUser.uid)).forEach(m=>{
        const messageText=String(m.text||m.message||m.content||'').trim()||'📷 Фото';
        const sender=chatDisplayName(m.authorName||m.author||m.userName||'Сотрудник');
        const isMention=Array.isArray(m.mentionUserIds)&&m.mentionUserIds.includes(signedInUser.uid);
        showAttentionToast({id:'chat-message:'+m.id,title:sender,message:messageText.slice(0,300),target:'chat',category:'chat',isReply:!!m.replyToId&&!isMention,isMention});
      });
    }
    initialSnapshot=false;
    knownMessageIds=new Set(messages.map(m=>m.id));
    chatLegacyUnread=messages.some(m=>m.authorId!==signedInUser.uid&&Array.isArray(m.readBy)&&!m.readBy.includes(signedInUser.uid));
    refreshUnread();
  },err=>console.error('Не удалось проверить непрочитанный чат',err));
}
function chatUnreadIndicatorMode(){return signedInUser&&localStorage.getItem('warehouse_chat_indicator_'+signedInUser.uid)==='bell'?'bell':'dot'}
function paintChatBadge(){const button=$('chatSidebarButton');if(!button)return;const unread=!!chatUnread;button.classList.toggle('has-unread-chat',unread&&chatUnreadIndicatorMode()==='dot');button.classList.toggle('has-unread-chat-bell',unread&&chatUnreadIndicatorMode()==='bell');}
async function markChatMessagesRead(messages=[]){
  if(!signedInUser)return;
  const viewerId=signedInUser.uid;
  const incoming=messages.filter(m=>m.authorId!==viewerId&&!isAddressedGroupMessage(m,viewerId)&&m.isUrgent!==true&&!(Array.isArray(m.readBy)&&m.readBy.includes(viewerId)));
  if(!incoming.length)return;
  try{
    const batch=writeBatch(db);
    incoming.forEach(m=>{
      if(!(Array.isArray(m.readBy)&&m.readBy.includes(signedInUser.uid))){
        batch.update(doc(db,'chatMessages',m.id),{readBy:arrayUnion(viewerId)});
      }
    });
    // Keep the legacy read receipt working even before the new Firestore rules
    // are deployed. Receipt cleanup is a separate best-effort operation.
    await batch.commit();
    await Promise.all(incoming.map(m=>
      deleteDoc(doc(db,'chatUnread',viewerId+'_'+m.id)).catch(err=>{
        if(err?.code!=='permission-denied')console.warn('Не удалось удалить квитанцию непрочитанного сообщения',m.id,err);
      })
    ));
  }catch(err){
    console.warn('Не удалось отметить чат прочитанным',err);
    chatUnread=true;
    paintChatBadge();
  }
}
async function markNotificationItemsRead(items=[],showToast=false){
  if(!signedInUser)return {total:0,failed:0};
  const unread=items.filter(n=>n&&!n.read);
  if(!unread.length)return {total:0,failed:0};
  const results=await Promise.all(unread.map(async n=>{
    try{
      await updateDoc(doc(db,'users',signedInUser.uid,'notifications',n.id),{read:true});
      n.read=true;
      return true;
    }catch(err){
      console.warn('Не удалось отметить уведомление',n.id,err);
      return false;
    }
  }));
  const failed=results.filter(ok=>!ok).length;
  paintNotices();
  refreshNotificationCenter?.();
  renderStaffPanel();
  if(showToast){
    if(failed===0)toast('Все уведомления отмечены прочитанными.');
    else toast('Не удалось отметить '+failed+' уведомлен'+(failed===1?'ие':'ия')+'. Проверьте доступ и повторите попытку.');
  }
  return {total:unread.length,failed};
}
async function markNotificationsRead(){
  if(!signedInUser)return;
  const unread=state.notices.filter(n=>!n.read);
  if(!unread.length){toast('Новых уведомлений нет.');return;}
  await markNotificationItemsRead(unread,true);
}

let authRevealTimer=null;
function finishInitialLoading(){window.__warehouseAppBootComplete=true;const startupFailure=$('appStartupFailure');if(startupFailure)startupFailure.hidden=true;if(authRevealTimer!==null){clearTimeout(authRevealTimer);authRevealTimer=null;}document.documentElement.classList.add('app-booted');try{if(/WarehouseOrdersAndroid/.test(navigator.userAgent)){localStorage.setItem('warehouse_android_initialized','1');window.AndroidWarehouse?.invalidateWebView?.();}}catch{}const loader=$('siteLoader');if(loader){loader.classList.add('site-loader-hidden');setTimeout(()=>{if(loader.classList.contains('site-loader-hidden'))loader.hidden=true;},380);}}
function showAuth(message='Войдите с рабочей учётной записью.'){ $('authGate').hidden=false;document.querySelector('.app-shell').hidden=true;$('authMessage').textContent=message;const loader=$('siteLoader');if(loader&&!loader.hidden&&!loader.classList.contains('site-loader-hidden')){if(authRevealTimer!==null)clearTimeout(authRevealTimer);authRevealTimer=setTimeout(()=>{authRevealTimer=null;if(!$('authGate').hidden&&document.querySelector('.app-shell').hidden)finishInitialLoading();},1800);}else{finishInitialLoading();} }
function hideAuth(){ finishInitialLoading();$('authGate').hidden=true;document.querySelector('.app-shell').hidden=false }
// Keep the existing screen and state when returning to an already-open app.
// The startup loader is reserved for a fresh page launch only.
function entryToCloud(e){
  const out={
    kind:e.kind,
    article:e.article||'',
    text:e.text||'',
    important:e.important===true,
    authorId:e.authorId||auth.currentUser.uid,
    authorName:e.author||profileName,
    createdAt:e.createdAt,
    photos:Array.isArray(e.photos)?e.photos.filter(p=>typeof p==='string'):[]
  };
  for(const k of ['decision','decisionText','decidedBy','decidedByName','decidedAt','articleIndex','replyToEntryId','replyToAuthorId','replyToAuthorName','replyToText','mentionUserIds']){
    if(e[k]!==undefined)out[k]=e[k];
  }
  return out;
}function entryFromCloud(id,d){return{id,kind:d.kind,article:d.article||'',text:d.text||'',authorId:d.authorId,author:d.authorName||'Сотрудник',createdAt:d.createdAt,photos:id?.startsWith('packed_')&&d.photos?.length===1?packedPhotos(d.photos[0]):d.photos||[],important:d.important===true,...Object.fromEntries(['decision','decisionText','decidedBy','decidedByName','decidedAt','articleIndex','replyToEntryId','replyToAuthorId','replyToAuthorName','replyToText','mentionUserIds'].filter(k=>d[k]!==undefined).map(k=>[k,d[k]]))}}
function orderToCloud(o,isNew=false){return{number:o.number,client:o.client||'',...(o.clientId?{clientId:String(o.clientId)}:{}),deliveryType:['city','pickup','post','kamyanske'].includes(o.deliveryType)?o.deliveryType:'city',...(isNew?storedOrderDeliveryDetails(o):{}),status:o.status,...(o.returnCancelled===true?{returnCancelled:true}:{}),articles:Array.isArray(o.articles)?o.articles.map(x=>({article:String(x.article||'').trim(),quantity:Math.max(1,Number(x.quantity)||1),collected:x.collected===true,shipmentChecked:x.shipmentChecked===true})).filter(x=>x.article):[],createdAt:o.createdAt,createdBy:o.createdBy||auth.currentUser.uid,createdByName:o.author||profileName,updatedAt:o.updatedAt||o.createdAt,...(!isNew&&o.updatedBy?{updatedBy:o.updatedBy,updatedByName:o.updatedByName}:{}),...(o.transferredAt?{transferredAt:o.transferredAt}:{}),...(o.resumedAt?{resumedAt:o.resumedAt}:{}),...(o.assembledAt?{assembledAt:o.assembledAt}:{}),...(o.shippedAt?{shippedAt:o.shippedAt}:{}),...(typeof o.assemblyInProgress==='boolean'?{assemblyInProgress:o.assemblyInProgress}:{}),...(o.assemblyStartedAt?{assemblyStartedAt:o.assemblyStartedAt}:{}),...(o.assemblyStartedBy?{assemblyStartedBy:o.assemblyStartedBy}:{}),...(o.assemblyStartedByName?{assemblyStartedByName:o.assemblyStartedByName}:{}),...(Array.isArray(o.returns)?{returns:o.returns}:{} )}}
function equal(a,b){return JSON.stringify(a)===JSON.stringify(b)}
async function writeAudit(action,details='',orderId='',meta={}){
 if(!signedInUser)return;
 try{
  const id=String(orderId||'');
  const order=state.orders.find(o=>o.id===id);
  const orderNumber=String(meta.orderNumber||order?.number||'');
  const safeMeta={...meta};delete safeMeta.orderNumber;
  await setDoc(doc(db,'auditLog',crypto.randomUUID()),{action:String(action||'Действие'),details:String(details||''),orderId:id,...(orderNumber?{orderNumber}:{}),actorId:signedInUser.uid,actorName:profileName||roles[state.role]||'Сотрудник',actorRole:state.role,createdAt:isoNow(),...safeMeta});
 }catch(err){console.warn('Аудит не записан',err);}
}
async function save(){
 if(!signedInUser)return;
 let saveStage='подготовка изменений';
 const touchedOrderIds=new Set();
 try{
 const currentIds=new Set(state.orders.map(o=>o.id));
 let batch=writeBatch(db),batchWrites=0;
 const flushBatch=async()=>{if(batchWrites){await batch.commit();batch=writeBatch(db);batchWrites=0;}};
 const addBatchWrite=async write=>{
   if(batchWrites>=450)await flushBatch();
   write(batch);
   batchWrites++;
 };

 for(const o of state.orders){
   const pushTasks=[];
   const base=serverCache.get(o.id),newOrder=!base;
   const hasNewDefectEntry=!newOrder&&(o.entries||[]).some(e=>e.kind==='defect'&&!(base?.entries||[]).some(old=>old.id===e.id));
   let defectNotificationQueued=false;
   const next=orderToCloud(o,newOrder),prev=base?orderToCloud(base):null;
   const orderChanged=!base||!equal(next,prev);
   const articlesChanged=!!base&&!articlesContentEqual(base.articles||[],o.articles||[]);

   if(orderChanged){
     if(base){
       next.updatedAt=isoNow();
       next.updatedBy=signedInUser.uid;
       next.updatedByName=profileName;
       o.updatedAt=next.updatedAt;
       o.updatedBy=next.updatedBy;
       o.updatedByName=profileName;
     }
     pendingWrites.add(o.id);
      touchedOrderIds.add(o.id);
     pendingOrderData.set(o.id,{...o,number:next.number,client:next.client,status:next.status,articles:next.articles||[]});
     const orderRef=doc(db,'orders',o.id);
     saveStage='обновление документа заказа '+(o.number||o.id);
      await addBatchWrite(b=>newOrder?b.set(orderRef,next):b.update(orderRef,next));

     const normalizedArticles=normalizeArticles(o.articles||[]);
     const articleBody=normalizedArticles.length
       ?normalizedArticles.map(x=>`${x.article} × ${x.quantity}`).join(', ')
       :'Все артикулы удалены.';
     const clientLabel=o.client||'Клиент не указан';
     const orderAction=newOrder?'Новый заказ':articlesChanged?'Изменены артикулы':`Статус: ${next.status}`;
     // A new defect has its own event and must not also emit a status-change push.
     if(!(next.status==='Дефект'&&hasNewDefectEntry)){
       const orderCategory=newOrder?'orders':(base?.status!==o.status?'status':'editing');
       pushTasks.push(()=>queuePush(clientLabel,orderAction,signedInUser.uid,o.id,'site',orderCategory));
     }
   }

   const oldEntries=new Map((base?.entries||[]).map(e=>[e.id,e]));
   for(const e of o.entries||[]){
     const cloud=entryToCloud(e),old=oldEntries.get(e.id);
     if(!old||!equal(cloud,entryToCloud(old))){
       saveStage='сохранение записи истории '+e.id+' заказа '+(o.number||o.id);
        await addBatchWrite(b=>b.set(doc(db,'orders',o.id,'entries',e.id),cloud));
       if(!newOrder&&e.kind!=='viewed'&&e.kind!=='system'){
         const clientLabel=o.client||'Клиент не указан';
         if(e.kind==='defect'){
           if(!defectNotificationQueued){
             pushTasks.push(()=>queuePush(clientLabel,'Добавлен дефект',signedInUser.uid,o.id,'site','defects'));
             defectNotificationQueued=true;
           }
         }else{
           const actionLabel=e.kind==='decision'?'Добавлено решение':e.kind==='question'?'Добавлен вопрос':'Новый комментарий';
           const category=e.replyToEntryId&&e.replyToAuthorId?'replies':e.kind==='decision'?'decisions':e.kind==='question'?'questions':'comments';
           const pushBody=['comment','question','decision'].includes(e.kind)?String(e.text||actionLabel).slice(0,500):actionLabel;
           const mentionRecipientIds=pendingEntryMentionIds.get(e.id)||[];
           pushTasks.push(()=>e.replyToEntryId&&e.replyToAuthorId?queuePush(clientLabel,pushBody,signedInUser.uid,o.id,'site','replies',e.replyToAuthorId,{isReply:true}):queuePush(clientLabel,pushBody,signedInUser.uid,o.id,'site',category,'',mentionRecipientIds.length?{mentionRecipientIds}:{}));
         }
       }
       oldEntries.delete(e.id);
     }else oldEntries.delete(e.id);
   }

   if(state.role==='director'||canManageUsers){
     for(const removedId of oldEntries.keys()){
       await addBatchWrite(b=>b.delete(doc(db,'orders',o.id,'entries',removedId)));
       pushTasks.push(()=>queuePush(o.client||'Клиент не указан','Удалена запись из истории заказа',signedInUser.uid,o.id,'site','editing'));
     }
   }

   // Persist the order and its changed history entries together, reducing
   // round-trips while ensuring push notifications are queued only after data commits.
   await flushBatch();
    pendingWrites.delete(o.id);
    pendingOrderData.delete(o.id);
   await Promise.all(pushTasks.map(task=>task()));
   serverCache.set(o.id,{...(serverCache.get(o.id)||o),...o,articles:normalizeArticles(o.articles||[]),entries:[...(o.entries||[])]});
 }

 for(const [id,old] of serverCache){
   if(!currentIds.has(id)&&state.role==='director'){
     for(const e of old.entries||[])await addBatchWrite(b=>b.delete(doc(db,'orders',id,'entries',e.id)));
     await addBatchWrite(b=>b.delete(doc(db,'orders',id)));
     serverCache.delete(id);
   }
 }
 await flushBatch();
 }catch(err){
   for(const id of touchedOrderIds){pendingWrites.delete(id);pendingOrderData.delete(id);}
  console.error('Ошибка сохранения заказа на этапе «'+saveStage+'»: ',err);
  const code=String(err?.code||'').trim();
  const message=String(err?.message||'').trim();
  const details=code?code.replace(/^.*?\//,''):message;
  toast(details?'Не удалось сохранить: '+details:'Не удалось сохранить изменения. Проверьте доступ и соединение.');
  throw err;
 }
}
async function submitWarehousePush(payload){
  try{
    // Enqueue through an authenticated callable so all notification requests
    // receive one server-side validation path instead of client Firestore rules.
    await enqueueWarehousePush(payload);
    return true;
  }catch(err){
    console.error('Push event was not queued',err);
    const code=String(err?.code||'').replace(/^.*?\//,'');
    const detail=err?.message&&code!=='permission-denied'?' '+err.message:'';
    toast('Не удалось создать уведомление'+(code?' ('+code+')':'')+detail+'.');
    return false;
  }
}
function orderVersionForPush(orderId){
  const order=state.orders.find(item=>item.id===orderId);
  if(!order)return '';
  const updatedAt=asDate(order.updatedAt);
  if(updatedAt)return updatedAt.toISOString();
  const createdAt=asDate(order.createdAt);
  return `${createdAt?.toISOString()||''}|${String(order.status||'')}`;
}
function queuePush(title,body,authorId,orderId='',target='site',category='',recipientUserId='',attention={}){
  const normalizedTarget=target==='chat'?'chat':'site';
  const normalizedCategory=category||(normalizedTarget==='chat'?'chat':'orders');
  const payload={
    title:String(title||'Заказы · Склад'),
    body:String(body||'Новое изменение в заказе.'),
    orderId:String(orderId||''),
    orderNumber:String(state.orders.find(item=>item.id===String(orderId||''))?.number||''),
    orderVersion:orderVersionForPush(String(orderId||'')),
    target:normalizedTarget,
    category:normalizedCategory,
    recipientUserId:String(recipientUserId||''),
    mentionRecipientIds:Array.isArray(attention.mentionRecipientIds)?[...new Set(attention.mentionRecipientIds.map(String).filter(Boolean))].slice(0,20):[],
    isMention:attention.isMention===true,
    isReply:attention.isReply===true,
    forceAll:attention.forceAll===true,
    isDeleted:attention.isDeleted===true,
    directChatThreadId:String(attention.directChatThreadId||''),
    directMessageId:String(attention.directMessageId||''),
    entryId:String(attention.entryId||''),
    isUrgent:attention.isUrgent===true
  };
  // Persisted order changes are now handled by Firestore triggers.
  // Keep the callable for explicit tests, likes and the legacy entry-deletion event.
  if(normalizedTarget==='site'&&orderId&&!attention.forceAll&&
    !(normalizedCategory==='editing'&&body==='Удалена запись из истории заказа'))return Promise.resolve(true);
  if(signedInUser?.uid!==authorId)return Promise.resolve(false);
  return submitWarehousePush(payload);
}
async function sendTestPushNotification(){
  if(!signedInUser||!canManageUsers){toast('Тестировать уведомления может только администратор.');return;}
  const ok=await queuePush('Проверка уведомления','Тестовый сигнал для вашего аккаунта — телефон и компьютер.',signedInUser.uid,'','chat','chat',signedInUser.uid,{forceAll:true});
  if(ok)toast('Тестовое уведомление отправлено на устройства вашего аккаунта.');
}
async function registerNativePushToken(token,installationId='') {
  if (!signedInUser || !token) return;
  const uid=signedInUser.uid;
  if(localStorage.getItem('warehouse_native_push_disabled_'+uid)==='1')return;
  try {
    installationId=String(installationId||'')||localStorage.getItem('ampPushInstallationId')||crypto.randomUUID();
    localStorage.setItem('ampPushInstallationId',installationId);
    const tokenRef=doc(db,'users',uid,'pushTokens',encodeURIComponent(String(token)));
    await setDoc(tokenRef,{
      token:String(token),
      installationId:String(installationId||''),
      updatedAt:isoNow(),
      userAgent:navigator.userAgent,
      appId:'warehouse_orders_android',
      platform:'android'
    },{merge:true});
    if(signedInUser?.uid===uid)void refreshPushRegistrationStatus();
  } catch(err) {
    console.warn('Не удалось зарегистрировать Android push-токен',err);
  }
}
window.registerNativePushToken=registerNativePushToken;

async function syncPushToken(requestPermission=false){
  if(isAndroidWarehouse()||window.AndroidWarehouse){
    if(!signedInUser)return;
    if(requestPermission)localStorage.removeItem('warehouse_native_push_disabled_'+signedInUser.uid);
    if(localStorage.getItem('warehouse_native_push_disabled_'+signedInUser.uid)==='1')return;
    if(window.AndroidWarehouse?.requestNativePushToken){
      window.AndroidWarehouse.requestNativePushToken();
      if(requestPermission)toast('Регистрируем Android для уведомлений. Проверьте разрешение в настройках телефона.');
    }else if(requestPermission)toast('Не найден Android-модуль уведомлений. Обновите приложение.');
    return;
  }
  // Electron uses native Windows notifications driven by the signed-in Firestore listener.
  // Remove stale FCM registrations created by older Electron builds: those tokens
  // make the service worker show a second, system-sound notification beside the
  // desktop app's silent Windows toast and built-in website sound.
  if(window.warehouseDesktop?.isDesktopApp){
    const cleanupKey='warehouse_desktop_push_cleanup_'+(signedInUser?.uid||'');
    if(signedInUser&&sessionStorage.getItem(cleanupKey)!=='done'){
      try{
        const tokenDocs=await getDocs(collection(db,'users',signedInUser.uid,'pushTokens'));
        const stale=tokenDocs.docs.filter(item=>{
          const data=item.data()||{};
          return data.platform==='web'&&data.appId==='warehouse_orders'&&/Electron/i.test(String(data.userAgent||''));
        });
        for(let index=0;index<stale.length;index+=400){
          const batch=writeBatch(db);
          stale.slice(index,index+400).forEach(item=>batch.delete(item.ref));
          await batch.commit();
        }
        sessionStorage.setItem(cleanupKey,'done');
      }catch(err){console.warn('Не удалось удалить устаревшие desktop push-токены',err);}
    }
    if(requestPermission)toast('Уведомления Windows для приложения обрабатываются автоматически.');
    return;
  }
  if(!('Notification' in window)||!('serviceWorker' in navigator)){
    if(requestPermission)toast('Этот браузер не поддерживает push-уведомления.');
    return;
  }

  if(!vapidKey||vapidKey.includes('ADD_WEB_PUSH')){
    if(requestPermission)toast('Push ещё не настроен: администратору нужно добавить VAPID-ключ Firebase.');
    return;
  }

  try{
    let permission=Notification.permission;

    if(permission!=='granted'){
      // The Electron desktop app should register itself on first sign-in instead
      // of silently skipping push setup until the user finds the web settings.
      if(!requestPermission&&!window.warehouseDesktop?.isDesktopApp)return;
      permission=await Notification.requestPermission();
    }

    if(permission!=='granted'){
      if(requestPermission)toast('Разрешение на уведомления не предоставлено.');
      return;
    }

    const registration=await navigator.serviceWorker.ready;
    const token=await getToken(messaging,{
      vapidKey,
      serviceWorkerRegistration:registration
    });

    if(!token)throw new Error('FCM token unavailable');

    const storageKey='ampPushInstallationId';
    let installationId=localStorage.getItem(storageKey);

    if(!installationId){
      installationId=crypto.randomUUID();
      localStorage.setItem(storageKey,installationId);
    }

    const tokensRef=collection(db,'users',signedInUser.uid,'pushTokens');
    const existing=await getDocs(tokensRef);
    const batch=writeBatch(db);

    for(const tokenDoc of existing.docs){
      const data=tokenDoc.data()||{};

      if(
        data.userAgent===navigator.userAgent &&
        data.token!==token &&
        data.installationId===installationId
      ){
        batch.delete(tokenDoc.ref);
      }
    }

    const tokenRef=doc(tokensRef,encodeURIComponent(token));

    batch.set(tokenRef,{
      token,
      installationId,
      updatedAt:isoNow(),
      userAgent:navigator.userAgent,
      appId:'warehouse_orders',
      platform:'web'
    },{merge:true});

    await batch.commit();

    if(requestPermission){
      toast('Push-уведомления включены на этом устройстве.');
    }
  }catch(err){
    console.error('Не удалось синхронизировать push-токен',err);

    if(requestPermission||window.warehouseDesktop?.isDesktopApp){
      toast('Не удалось включить уведомления на ПК. Проверьте подключение и разрешения Windows.');
    }
  }
}

let lastPushTokenRefreshAt=0;
function refreshPushTokenOnResume(){
  if(!signedInUser||(!isAndroidWarehouse()&&!window.AndroidWarehouse&&(!('Notification' in window)||Notification.permission!=='granted')))return;
  if(Date.now()-lastPushTokenRefreshAt<5*60*1000)return;
  lastPushTokenRefreshAt=Date.now();
  syncPushToken(false);
}
window.addEventListener('pageshow',refreshPushTokenOnResume);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshPushTokenOnResume();});

async function enablePush(){
  await syncPushToken(true);
  await refreshPushRegistrationStatus();
}
async function showForegroundPushNotification(data={},silent=false){
  if(window.warehouseDesktop?.isDesktopApp&&typeof window.warehouseDesktop.showNotification==='function'){
    window.warehouseDesktop.showNotification({
      title:String(data.title||'Заказы · Склад'),
      body:String(data.body||'Новое изменение.'),
      link:String(data.link||location.href),
      notificationTag:String(data.notificationTag||'')
    });
    return;
  }
  if(!('Notification' in window)||Notification.permission!=='granted'||!('serviceWorker' in navigator))return;
  try{
    const registration=await navigator.serviceWorker.ready;
    registration.active?.postMessage({
      type:'SHOW_FOREGROUND_NOTIFICATION',
      silent,
      title:String(data.title||'Заказы · Склад'),
      body:String(data.body||'Новое изменение.'),
      eventId:String(data.eventId||''),
      notificationTag:String(data.notificationTag||''),
      link:String(data.link||location.href),
      createdAt:String(data.createdAt||''),
      expiresAt:String(data.expiresAt||''),
      orderId:String(data.orderId||''),
      target:String(data.target||'site'),
      category:String(data.category||'orders'),
      isMention:String(data.isMention||'false'),
      isReply:String(data.isReply||'false')
    });
  }catch(err){
    console.warn('Не удалось показать системное push-уведомление',err);
  }
}
const foregroundEvents=new Map();
async function claimForegroundEvent(n){
  const now=Date.now();
  const eventId=String(n.eventId||n.id||'');
  const key=JSON.stringify([signedInUser?.uid||'',eventId||[n.target,n.category,n.orderId,n.title,n.body]]);
  const until=eventId?(Number(n.expiresAt)||now+90000):now+10000;
  for(const [id,expiry] of foregroundEvents)if(expiry<=now)foregroundEvents.delete(id);
  if(foregroundEvents.has(key))return false;
  foregroundEvents.set(key,until);
  // FCM can deliver to several tabs, and the desktop app also listens to the inbox.
  const storageKey='warehouse_push_shown_'+(signedInUser?.uid||'');
  const claim=()=>{
    try{
      const recent=JSON.parse(localStorage.getItem(storageKey)||'[]').filter(([,expiry])=>expiry>now);
      if(recent.some(([id])=>id===key))return false;
      recent.push([key,until]);
      localStorage.setItem(storageKey,JSON.stringify(recent));
    }catch{}
    return true;
  };
  if(navigator.locks){try{return await navigator.locks.request(storageKey,claim);}catch{}}
  return claim();
}
async function presentForegroundNotification(n){
  if(n.groupMessageId&&directChatNoticeSync?.hasGroupRead(n.groupMessageId,n.authorId))return;
  const viewer=signedInUser?.uid;
  const popup=usesGroupMentionPopup(n);
  if(popup&&document.visibilityState!=='visible')return;
  if(!await claimForegroundEvent(n)||signedInUser?.uid!==viewer)return;
  const silent=!shouldPlayPushSound(n)||playNotificationSound();
  if(popup)showInAppNoticePopup(n);
  else if(!window.AndroidWarehouse)await showForegroundPushNotification(n,silent);
}
const recentPushSounds=new Map();
function shouldPlayPushSound(n,now=Date.now()){
  for(const[key,time]of recentPushSounds){if(now-time>60000)recentPushSounds.delete(key)}
  const key=String(n.notificationTag||n.eventId||`${n.target||'site'}:${n.category||''}:${n.title||''}`);
  const previous=recentPushSounds.get(key)||0;
  if(now-previous<15000)return false;
  recentPushSounds.set(key,now);
  return true;
}
onMessage(messaging,async payload=>{
  let n=payload.data||payload.notification||{};
  if(isChatReminder(n))return;
  const viewer=signedInUser?.uid;
  let historyNotice=state.notices.find(item=>item.id===n.eventId);
  if(!historyNotice&&viewer&&n.eventId&&n.directChatThreadId&&String(n.directMessageId||'').startsWith('forwarded-')){
    try{historyNotice=(await getDoc(doc(db,'users',viewer,'notifications',n.eventId))).data();}
    catch(error){console.warn('Не удалось проверить источник уведомления',error);}
    if(signedInUser?.uid!==viewer)return;
  }
  if(historyNotice?.read)return;
  n=normalizeChatNotice({...n,groupMessageId:n.groupMessageId||historyNotice?.groupMessageId,forwardedContext:historyNotice?.forwardedContext});
  if(n.groupMessageId)n.link=notificationLink(n,'https://hlebish.github.io/warehouse_orders/');
  if(n.authorId&&String(n.authorId)===String(signedInUser?.uid||''))return;
  const orderId=String(n.orderId||'');
  const target=String(n.target||'site');
  if(n.title){
    // Ignore delayed FCM messages instead of replaying a backlog on browser startup.
    const now=Date.now();
    const expiresAt=Number(n.expiresAt);
    if(Number.isFinite(expiresAt)&&expiresAt>0){if(now>expiresAt)return;}
    else{const createdAt=Date.parse(String(n.createdAt||''));if(!Number.isFinite(createdAt)||createdAt>now+30000||now-createdAt>90000)return;}
    const message=`${n.title}${n.body?`: ${n.body}`:''}`;
    const eventId=String(n.eventId||'');
    const category=String(n.category||'');
    const signature=`${target}|${category}|${orderId}|${message}`;
    void presentForegroundNotification(n);
    const attention={...n,isMention:n.isMention==='true'||n.isMention===true,isReply:n.isReply==='true'||n.isReply===true};
    if(category==='mention'||category==='replies'||category==='chat'){if(shouldShowAttentionToast(attention))showAttentionToast({...attention,id:eventId||signature})}
    notify(message,orderId,target,target==='chat'?'chat':'orders');
  }
});
function stopCloud(){visibleCommentOrders.clear();prepareOrderSearch('');modal.stopLibrary?.();modal.stopPacked?.();delete modal.photoLibraryCache;recentOrderPhotos.clear();orderCommentCounts.clear();$('indexEntryHistory').disabled=false;$('indexEntryHistory').textContent='Обновить поиск по истории';$('entrySearchProgress').textContent='Поиск автоматически проверяет всю историю заказов.';clearStaffTemporaryPassword(true);lastBackendVersionCheck=0;clearArchiveLookup();persistOrderFormDraft();activeOrderFormDraft=null;fullOrderHistoryRequested=false;fullOrderHistoryReady=false;settleFullOrderHistory(false);if(generatorScreen.isOpen())closeModal();inspectionItems.stop();foregroundDataSync.reset();serverEntriesLoaded.clear();directPhotoCache.clear();directPhotoRequests.clear();flushOrdersCache();if(ordersRetryTimer!==null){clearTimeout(ordersRetryTimer);ordersRetryTimer=null}ordersRetryDelay=3000;ordersConnectionNoticeShown=false;ordersListenerBlocked=false;profileUnsubscribe?.();ordersUnsubscribe?.();chatUnsubscribe?.();chatBadgeUnsubscribe?.();chatUnreadReceiptUnsubscribe?.();notificationsUnsubscribe?.();profileUnsubscribe=ordersUnsubscribe=chatUnsubscribe=chatBadgeUnsubscribe=chatUnreadReceiptUnsubscribe=notificationsUnsubscribe=null;chatUnreadReceiptCount=0;chatLegacyUnread=false;chatUnread=false;for(const stop of entryUnsubscribes.values())stop();entryUnsubscribes.clear();for(const stop of defectEntryUnsubscribes.values())stop();defectEntryUnsubscribes.clear();serverCache.clear();state.orders=[];state.notices=[]}
let pendingOrderEntryFocus=(()=>{const params=new URLSearchParams(location.search);return params.get('order')&&params.get('entry')?{orderId:params.get('order'),entryId:params.get('entry')}:null;})();
const serverEntriesLoaded=new Set();
const visibleCommentOrders=new Map();
let commentFramePending=false;
function scheduleCommentCounts(){
 if(commentFramePending)return;
 commentFramePending=true;
 requestAnimationFrame(()=>{
  commentFramePending=false;
  if(!signedInUser||renderScheduled)return;
  const body=$('ordersBody');
  for(const row of body.querySelectorAll('tr[data-order]')){
   const order=visibleCommentOrders.get(row.dataset.order);
   if(!order)continue;
   const cell=row.querySelector('.entry-count');
   const value=String(orderCommentCounts.count(order));
   if(cell&&cell.textContent!==value){
    cell.textContent=value;
    // A later full patch must compare against the actual DOM.
    row.__orderMarkup=null;
   }
  }
 });
}
const orderCommentCounts=createVisibleCommentCounts({
 subscribe:(id,onCount,onError)=>onSnapshot(query(collection(db,'orders',id,'entries'),where('kind','==','comment')),
  {includeMetadataChanges:true},snapshot=>onCount(snapshot.size,snapshot.metadata.fromCache),
  error=>{console.warn('Не удалось загрузить количество комментариев',id,error);onError();}),
 onChange:scheduleCommentCounts
});
function openOrderAtEntry(orderId,entryId='',fromForm=false){
 pendingOrderEntryFocus=entryId?{orderId:String(orderId),entryId:String(entryId)}:null;
 const existing=state.orders.find(order=>order.id===String(orderId));
 if(entryId&&existing&&!(existing.entries||[]).some(entry=>entry.id===String(entryId))){entryUnsubscribes.get(String(orderId))?.();entryUnsubscribes.delete(String(orderId));}
 if(!entryUnsubscribes.has(String(orderId)))serverEntriesLoaded.delete(String(orderId));
 if(existing)openOrder(String(orderId),{fromForm});
 else{pendingNotificationOrderId=String(orderId);void openPendingNotificationOrder();}
}
function focusPendingOrderEntry(){
 const pending=pendingOrderEntryFocus;if(!pending||selectedId!==pending.orderId||modal.hidden||modal.dataset.orderDetail!==pending.orderId)return;
 const target=[...$('modalBody').querySelectorAll('[data-order-entry-id]')].find(node=>node.dataset.orderEntryId===pending.entryId);
 if(target){pendingOrderEntryFocus=null;requestAnimationFrame(()=>{if(!target.isConnected)return;target.classList.add('entry-notification-focus');target.setAttribute('tabindex','-1');target.scrollIntoView({behavior:'smooth',block:'center'});target.focus({preventScroll:true});setTimeout(()=>target.classList.remove('entry-notification-focus'),5000);});}
 else if(serverEntriesLoaded.has(pending.orderId)){pendingOrderEntryFocus=null;toast('Эта запись уже удалена или недоступна. Открыта история заказа.');}
}

function watchOrderEntries(id){
 if(!id||entryUnsubscribes.has(id))return;
 let firstEntries=true;
 entryUnsubscribes.set(id,onSnapshot(collection(db,'orders',id,'entries'),{includeMetadataChanges:true},es=>{
  const historyBecameLoaded=!es.metadata.fromCache&&!serverEntriesLoaded.has(id);
  if(!es.metadata.fromCache)serverEntriesLoaded.add(id);
  const entries=es.docs.map(x=>entryFromCloud(x.id,x.data())).sort((a,b)=>(asDate(a.createdAt)?.getTime()||0)-(asDate(b.createdAt)?.getTime()||0)||String(a.id).localeCompare(String(b.id)));
  const item=state.orders.find(o=>o.id===id);if(!item)return;
  const before=JSON.stringify(item.entries||[]);item.entries=entries;
  serverCache.set(id,{...serverCache.get(id),entries:entries.map(x=>({...x}))});
  saveOrdersCache();
  const entriesChanged=before!==JSON.stringify(entries);
  // Order-entry notifications come from the durable notification queue; do not show an additional generic popup here.
  const wasFirstEntries=firstEntries;firstEntries=false;
  if(entriesChanged||wasFirstEntries)scheduleRender();
  if((entriesChanged||wasFirstEntries||historyBecameLoaded)&&selectedId===id&&!modal.hidden&&modal.dataset.orderDetail===id)openOrder(id);
 }));
}
async function openPendingNotificationOrder(){
 const id=String(pendingNotificationOrderId||'');if(!id||!signedInUser)return;
 history.replaceState({},'',location.pathname+location.hash);
 const cached=state.orders.find(order=>order.id===id);
 // Show the locally cached card immediately, then fetch this exact order from
 // the server. The full collection listener can take several seconds on mobile.
 if(cached)openOrder(id);
 if(pendingNotificationLoadId===id)return;
 pendingNotificationLoadId=id;
 try{
  let snap;
  try{snap=await getDocFromServer(doc(db,'orders',id));}
  catch(serverError){console.info('Не удалось быстро перечитать заказ с сервера; используем доступный источник',serverError);snap=await getDoc(doc(db,'orders',id));}
  if(pendingNotificationOrderId!==id)return;if(!snap.exists()){pendingNotificationOrderId='';toast('Заказ не найден или уже удалён.');return;}
  const data=snap.data(),prior=serverCache.get(id),existingIndex=state.orders.findIndex(order=>order.id===id);
  const order={...(existingIndex>=0?state.orders[existingIndex]:{}),id,number:data.number||'',client:data.client||'',clientId:data.clientId||'',deliveryType:['city','pickup','post','kamyanske'].includes(data.deliveryType)?data.deliveryType:'city',...storedOrderDeliveryDetails(data),status:data.status||'Создан',returnCancelled:data.returnCancelled===true||(Array.isArray(data.returns)&&data.returns.some(r=>r?.status==='cancelled')),articles:Array.isArray(data.articles)?data.articles:[],createdAt:data.createdAt,updatedAt:data.updatedAt,transferredAt:data.transferredAt,resumedAt:data.resumedAt,assembledAt:data.assembledAt,shippedAt:data.shippedAt,assemblyInProgress:data.assemblyInProgress===true,assemblyStartedAt:data.assemblyStartedAt,assemblyStartedBy:data.assemblyStartedBy,assemblyStartedByName:data.assemblyStartedByName,returns:Array.isArray(data.returns)?data.returns:[],author:data.createdByName||'Сотрудник',createdByName:data.createdByName||'',createdBy:data.createdBy,updatedBy:data.updatedBy,updatedByName:data.updatedByName,entries:prior?.entries||state.orders[existingIndex]?.entries||[]};
  if(existingIndex>=0)state.orders[existingIndex]=order;else state.orders.unshift(order);
  serverCache.set(id,{...order,articles:order.articles.map(item=>({...item})),entries:order.entries.map(entry=>({...entry}))});saveOrdersCache();pendingNotificationOrderId='';render();openOrder(id);if(!fullOrderHistoryRequested&&ARCHIVE_STATUSES.includes(data.status)&&(asDate(data.updatedAt||data.createdAt)?.getTime()||0)<Date.now()-30*86400000)requestFullOrderHistory();
 }catch(error){console.warn('Не удалось быстро открыть заказ из уведомления',error);}
 finally{if(pendingNotificationLoadId===id)pendingNotificationLoadId='';}
}
function watchPendingDefectOrders(){
  const candidates=new Set(state.orders.filter(o=>o.status==='Дефект'||(o.entries||[]).some(e=>e.kind==='defect'&&!e.decision)).map(o=>o.id));
 for(const [id,stop] of defectEntryUnsubscribes){if(!candidates.has(id)){stop();defectEntryUnsubscribes.delete(id);}}
 for(const id of candidates){
  if(defectEntryUnsubscribes.has(id))continue;
  defectEntryUnsubscribes.set(id,onSnapshot(collection(db,'orders',id,'entries'),es=>{
   const item=state.orders.find(o=>o.id===id);if(!item)return;
   const entries=es.docs.map(x=>entryFromCloud(x.id,x.data())).sort((a,b)=>(asDate(a.createdAt)?.getTime()||0)-(asDate(b.createdAt)?.getTime()||0)||String(a.id).localeCompare(String(b.id)));
   const before=JSON.stringify(item.entries||[]);item.entries=entries;
   serverCache.set(id,{...serverCache.get(id),entries:entries.map(x=>({...x}))});
   saveOrdersCache();
   if(before!==JSON.stringify(entries))scheduleRender();
    watchPendingDefectOrders();
  },err=>console.error('Не удалось проверить дефекты заказа',id,err)));
 }
}
let fullOrderHistoryRequested=false,fullOrderHistoryReady=false;
const fullOrderHistoryWaiters=new Set();
function settleFullOrderHistory(ok){
 for(const done of [...fullOrderHistoryWaiters])done(ok);
}
function ensureFullOrderHistory(){
 if(fullOrderHistoryReady)return Promise.resolve(true);
 if(!signedInUser)return Promise.resolve(false);
 const promise=new Promise(resolve=>{
  const done=ok=>{clearTimeout(timer);fullOrderHistoryWaiters.delete(done);resolve(ok);scheduleRender();};
  const timer=setTimeout(()=>done(false),30000);fullOrderHistoryWaiters.add(done);scheduleRender();
 });
 if(!fullOrderHistoryRequested||!ordersUnsubscribe){
  fullOrderHistoryRequested=true;clearArchiveLookup();ordersListenerBlocked=false;watchOrders();scheduleRender();
 }
 return promise;
}
function requestFullOrderHistory(){
 if(fullOrderHistoryReady||fullOrderHistoryWaiters.size)return;
 void ensureFullOrderHistory().then(ok=>{if(!ok&&signedInUser)toast('Не удалось загрузить всю историю. Повторите после восстановления связи.');});
}
function watchOrders(){
 inspectionItems.start();
 if(ordersRetryTimer!==null){clearTimeout(ordersRetryTimer);ordersRetryTimer=null}
 ordersUnsubscribe?.();
 foregroundDataSync.start();
 let firstServerSnapshot=true;
 const subscribe=(next,error)=>fullOrderHistoryRequested
  ?onSnapshot(collection(db,'orders'),{includeMetadataChanges:true},next,error)
  :watchOrderWindow({db,collection,query,where,onSnapshot},next,error);
 ordersUnsubscribe=subscribe(snap=>{
   ordersRetryDelay=3000;ordersConnectionNoticeShown=false;
   foregroundDataSync.snapshot(snap.metadata);
   // Firestore provides only the documents that changed after the initial snapshot.
   // Keep a local index so each change can be applied without rescanning every order.
   const firstServer=!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites&&firstServerSnapshot;
   // The in-memory SDK cache can be empty on a cold launch. Keep the persisted
   // Android snapshot until the server confirms the complete collection.
   if(firstServer){const localIds=new Set(snap.docs.map(d=>d.id));state.orders=state.orders.filter(o=>localIds.has(o.id)||pendingWrites.has(o.id)||(!fullOrderHistoryRequested&&(o.id===selectedId||o.id===pendingNotificationOrderId)));firstServerSnapshot=false;}
   const changes=snap.docChanges();
   if(!firstServer&&!changes.length)return;
   const orderIndexById=new Map(state.orders.map((order,index)=>[order.id,index]));
   let openedOrderDetailsChanged=false;
   for(const change of changes){
     const d=change.doc;
     if(change.type==='removed'){
       if(!pendingWrites.has(d.id)){
         state.orders=state.orders.filter(o=>o.id!==d.id);
         entryUnsubscribes.get(d.id)?.();entryUnsubscribes.delete(d.id);serverCache.delete(d.id);
         orderIndexById.clear();state.orders.forEach((order,index)=>orderIndexById.set(order.id,index));
       }
       continue;
     }
     const data=d.data(),prior=serverCache.get(d.id),pending=pendingOrderData.get(d.id);
     const existingIndex=orderIndexById.get(d.id);
     const existingOrder=existingIndex===undefined?null:state.orders[existingIndex];
     const deliveryDetails=storedOrderDeliveryDetails(data);
     if(existingOrder&&selectedId===d.id&&!modal.hidden&&modal.dataset.orderDetail===d.id&&
       (existingOrder.status!==data.status||!equal(storedOrderDeliveryDetails(existingOrder),deliveryDetails)))openedOrderDetailsChanged=true;
     const order={id:d.id,number:pending?.number??data.number,client:pending?.client??(data.client||''),clientId:pending?.clientId??(data.clientId||''),deliveryType:['city','pickup','post','kamyanske'].includes(data.deliveryType)?data.deliveryType:'city',...deliveryDetails,status:pending?.status??data.status,returnCancelled:data.returnCancelled===true||(Array.isArray(data.returns)&&data.returns.some(r=>r?.status==='cancelled')),articles:pending?.articles??(Array.isArray(data.articles)?data.articles:[]),createdAt:data.createdAt,updatedAt:data.updatedAt,transferredAt:data.transferredAt,resumedAt:data.resumedAt,assembledAt:data.assembledAt,shippedAt:data.shippedAt,assemblyInProgress:data.assemblyInProgress===true,assemblyStartedAt:data.assemblyStartedAt,assemblyStartedBy:data.assemblyStartedBy,assemblyStartedByName:data.assemblyStartedByName,returns:Array.isArray(data.returns)?data.returns:[],author:data.createdByName||'Сотрудник',createdByName:data.createdByName||'',createdBy:data.createdBy,updatedBy:data.updatedBy,updatedByName:data.updatedByName,entries:prior?.entries||[],returns:Array.isArray(data.returns)?data.returns:[]};
     let at=orderIndexById.get(d.id);if(at===undefined){at=state.orders.length;state.orders.push(order);orderIndexById.set(d.id,at);}else state.orders[at]={...order,entries:state.orders[at].entries||[]};serverCache.set(d.id,{...order,articles:(order.articles||[]).map(x=>({...x})),entries:(prior?.entries||[]).map(x=>({...x}))});
     // The server sends a single summary for the new order and its related actions.
     if(pending && data.number===pending.number && data.client===pending.client && data.status===pending.status){pendingOrderData.delete(d.id);}
   }
   if(!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites){initialCloudLoad=false;if(fullOrderHistoryRequested&&!fullOrderHistoryReady){fullOrderHistoryReady=true;settleFullOrderHistory(true);}watchOrders.refreshLibrary?.();}saveOrdersCache();watchPendingDefectOrders();scheduleRender();restoreUiState();
   // Keep the open order card in sync when its status or delivery details change.
   if(openedOrderDetailsChanged&&selectedId&&!modal.hidden&&modal.dataset.orderDetail===selectedId)openOrder(selectedId);
   if(pendingNotificationOrderId)void openPendingNotificationOrder();
 },err=>{
   console.error('Не удалось обновить список заказов',err);
   ordersUnsubscribe?.();ordersUnsubscribe=null;if(fullOrderHistoryRequested){fullOrderHistoryReady=false;settleFullOrderHistory(false);scheduleRender();}
   if(!ordersConnectionNoticeShown){toast('Связь с заказами прервалась. Приложение попробует подключиться снова.');ordersConnectionNoticeShown=true}
   const retryable=['unavailable','deadline-exceeded','resource-exhausted','internal','unknown'].some(code=>err?.code===code||String(err?.code||'').endsWith('/'+code));
   foregroundDataSync.fail(!retryable);
   if(!retryable){ordersListenerBlocked=true;return}
   const delay=ordersRetryDelay;ordersRetryDelay=Math.min(ordersRetryDelay*2,60000);
   ordersRetryTimer=setTimeout(()=>{ordersRetryTimer=null;if(signedInUser&&document.visibilityState!=='hidden')watchOrders()},delay);
 });
}
function resumeOrdersListener(){if(signedInUser&&!ordersUnsubscribe&&!ordersListenerBlocked){if(ordersRetryTimer!==null){clearTimeout(ordersRetryTimer);ordersRetryTimer=null}watchOrders()}}
window.addEventListener('online',resumeOrdersListener);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resumeOrdersListener()});
document.addEventListener('visibilitychange',()=>{
 if(!isAndroidClient())return;
 if(document.visibilityState==='hidden'){foregroundDataSync.hide();flushOrdersCache();}
 else foregroundDataSync.resume();
});
window.addEventListener('online',()=>{if(isAndroidClient())foregroundDataSync.network(true);});
window.addEventListener('offline',()=>{if(isAndroidClient())foregroundDataSync.network(false);});
window.addEventListener('pageshow',()=>{if(isAndroidClient())foregroundDataSync.resume();});

let presenceUnsubscribe=null,presenceHeartbeat=null,presenceExpiryTimer=null,staffDirectoryRetryTimer=null,directThreadsUnsubscribe=null,directThreadsFallbackTimer=null,directThreadsFallbackLoading=false,currentActivity='В приложении',activityResetTimer=null,staffDirectoryLoadError=false,directThreadsLoadError=false,directThreadsErrorCode='';
const staffPresence=new Map(),staffDirectory=new Map(),directThreads=new Map();
let staffDrawerSearch='',staffDrawerUnreadOnly=false,staffDrawerItems=[];
function stopPresence(){
 staffDrawerSearch='';staffDrawerUnreadOnly=false;staffDrawerItems=[];
 directChatUnsubscribe?.();directChatUnsubscribe=null;directChatTarget=null;
 directThreadsUnsubscribe?.();directThreadsUnsubscribe=null;directThreads.clear();directThreadsLoadError=false;directThreadsErrorCode='';
 if(directThreadsFallbackTimer!==null){clearInterval(directThreadsFallbackTimer);directThreadsFallbackTimer=null}
 directThreadsFallbackLoading=false;
 if(presenceHeartbeat!==null){clearInterval(presenceHeartbeat);presenceHeartbeat=null}
 if(presenceExpiryTimer!==null){clearInterval(presenceExpiryTimer);presenceExpiryTimer=null}
 if(activityResetTimer!==null){clearTimeout(activityResetTimer);activityResetTimer=null}
 presenceUnsubscribe?.();presenceUnsubscribe=null;
 staffDirectoryUnsubscribe?.();staffDirectoryUnsubscribe=null;
 if(staffDirectoryRetryTimer!==null){clearTimeout(staffDirectoryRetryTimer);staffDirectoryRetryTimer=null}
 staffPresence.clear();staffDirectory.clear();staffDirectoryLoadError=false;renderStaffPanel();
}
function setWarehouseActivity(label='В приложении',duration=12000){
 currentActivity=String(label||'В приложении').slice(0,80);
 if(signedInUser) void writePresence();
 if(activityResetTimer!==null)clearTimeout(activityResetTimer);
 if(duration>0)activityResetTimer=setTimeout(()=>{currentActivity='В приложении';void writePresence()},duration);
}
window.setWarehouseActivity=setWarehouseActivity;
async function writePresence(){
 if(!signedInUser||!state.role)return;
 try{await setDoc(doc(db,'presence',signedInUser.uid),{active:true,activity:currentActivity,updatedAt:Date.now()},{merge:true})}
 catch(err){console.warn('Не удалось обновить присутствие сотрудника',err)}
}
function presenceLastSeenLabel(value){
 const time=Number(value||0);
 if(!Number.isFinite(time)||time<=0)return 'Последний визит неизвестен';
 const date=new Date(time),now=new Date();
 const clock=date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
 const dayStart=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();
 const visitDay=new Date(date.getFullYear(),date.getMonth(),date.getDate()).getTime();
 if(visitDay===dayStart)return 'Был(а) в сети сегодня в '+clock;
 if(visitDay===dayStart-86400000)return 'Был(а) в сети вчера в '+clock;
 return 'Был(а) в сети '+date.toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric'})+' в '+clock;
}
function renderDirectChatPresence(){
 const label=$('directChatPresence'),dot=$('directChatPresenceDot');
 if(!label||!directChatTarget?.uid)return;
 const presence=staffPresence.get(directChatTarget.uid),lastSeen=Number(presence?.updatedAt||0);
 const online=presence?.active===true&&lastSeen>0&&Date.now()-lastSeen<45000;
 label.textContent=online?'В сети':presenceLastSeenLabel(lastSeen);
 label.title=online?'Сейчас в сети':'Не в сети';
 label.classList.toggle('is-online',online);
 dot?.classList.toggle('is-online',online);
}
function renderStaffPanel(){
 renderDirectChatPresence();
 const list=$('staffPresenceList'),rail=$('staffPresenceRailAvatars');if(!list||!rail)return;
 const model=buildStaffConversations({viewerId:signedInUser?.uid,directory:staffDirectory,presence:staffPresence,threads:directThreads,notices:state.notices,search:staffDrawerSearch,unreadOnly:staffDrawerUnreadOnly});
 staffDrawerItems=model.allItems;
 const {items,unreadTotal:totalUnreadDirectMessages,onlineCount,totalPeople}=model;
 const hasUnreadDirectMessages=totalUnreadDirectMessages>0;
 const attentionNotices=(Array.isArray(state.notices)?state.notices:[]).filter(n=>!n.read&&!n.directChatThreadId&&(isMentionNotice(n)||flagOn(n,'isReply')));
 const inboxUnread=totalUnreadDirectMessages+attentionNotices.length;
 $('staffPresencePanel')?.classList.toggle('has-direct-unread',hasUnreadDirectMessages);
 const staffExpandButton=$('staffPresenceExpand');
 staffExpandButton?.classList.toggle('has-direct-unread',hasUnreadDirectMessages);
 const expandLabel=inboxUnread?`Сообщения: ${inboxUnread} новых. Открыть панель`:'Открыть сообщения и сотрудников';
 staffExpandButton?.setAttribute('aria-label',expandLabel);staffExpandButton?.setAttribute('title',expandLabel);
 $('staffPresencePanel')?.setAttribute('aria-label',expandLabel);
 $('staffPresenceToggle')?.classList.toggle('has-direct-unread',hasUnreadDirectMessages);
 $('staffPresenceToggle')?.setAttribute('aria-label',expandLabel);
 const railCount=$('staffPresenceRailCount');if(railCount){railCount.textContent=inboxUnread>99?'99+':String(inboxUnread);railCount.hidden=!inboxUnread;}
 const topCount=$('staffPresenceBadge');if(topCount){topCount.textContent=String(inboxUnread);topCount.hidden=!inboxUnread;}
 const noticeCount=$('staffDrawerNoticeCount');if(noticeCount){noticeCount.textContent=String(attentionNotices.length);noticeCount.hidden=!attentionNotices.length;}
 if($('staffPresenceSummary'))$('staffPresenceSummary').textContent=(totalUnreadDirectMessages?totalUnreadDirectMessages+' непрочитанных · ':'')+onlineCount+' в сети · '+totalPeople+' сотрудников';
 const search=$('staffDirectorySearch');if(search&&search.value!==staffDrawerSearch)search.value=staffDrawerSearch;
 $('staffFilterAll')?.setAttribute('aria-pressed',String(!staffDrawerUnreadOnly));
 $('staffFilterUnread')?.setAttribute('aria-pressed',String(staffDrawerUnreadOnly));
 const avatar=person=>person.avatarUrl?'<img src="'+esc(person.avatarUrl)+'" alt="">':'<span>'+esc(String(person.displayName||'?').trim().split(/\s+/).slice(0,2).map(part=>part[0]||'').join('').toLocaleUpperCase('ru')||'?')+'</span>';
 const railHtml=model.allItems.length?model.allItems.map(person=>'<button type="button" class="staff-rail-avatar'+(person.unreadCount?' has-direct-unread':'')+'" data-staff-rail-id="'+esc(person.uid)+'" title="'+esc(person.displayName||'Сотрудник')+(person.unreadCount?' · новых: '+person.unreadCount:'')+'" aria-label="Открыть сообщения · '+esc(person.displayName||'Сотрудник')+'"><span class="staff-avatar">'+avatar(person)+'<i class="'+(person.online?'is-online':'')+'"></i></span>'+(person.unreadCount?'<b class="staff-rail-unread staff-rail-unread-count">'+(person.unreadCount>99?'99+':person.unreadCount)+'</b>':'')+'</button>').join(''):'<span class="staff-rail-loading">—</span>';
 const timeLabel=when=>{
  if(!when)return '';
  const date=new Date(when),today=new Date();
  return date.toDateString()===today.toDateString()?date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):date.toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'});
 };
 const listHtml=items.length?items.map(person=>{
  const status=person.online?'В сети':presenceLastSeenLabel(person.lastSeen);
  const role=person.roleLabel||roles[person.role]||'';
  return '<div class="staff-conversation-row'+(person.unreadCount?' has-unread':'')+'" data-staff-conversation-id="'+esc(person.uid)+'"><button type="button" class="staff-conversation-open" data-staff-open-id="'+esc(person.uid)+'" aria-label="Открыть переписку с '+esc(person.displayName||'сотрудником')+(person.unreadCount?', непрочитанных: '+person.unreadCount:'')+'"><span class="staff-avatar">'+avatar(person)+'<i class="'+(person.online?'is-online':'')+'"></i></span><span class="staff-conversation-copy"><span class="staff-conversation-title"><b>'+esc(person.displayName||'Сотрудник')+'</b>'+(person.lastActivity?'<time title="'+esc(fmtDateTime(person.lastActivity))+'">'+esc(timeLabel(person.lastActivity))+'</time>':'')+'</span><span class="staff-conversation-meta"><span class="staff-conversation-presence'+(person.online?' is-online':'')+'" title="'+esc(person.online?person.activity:'Не в сети')+'">'+esc(status)+'</span>'+(role?'<span class="staff-conversation-role">'+esc(role)+'</span>':'')+'</span>'+(person.urgentCount?'<span class="staff-conversation-urgent">Срочное обращение</span>':'')+'<span class="staff-conversation-preview">'+esc(person.preview)+'</span></span></button><span class="staff-conversation-actions">'+(person.unreadCount?'<span class="staff-conversation-unread" aria-label="Непрочитанных сообщений: '+person.unreadCount+'">'+(person.unreadCount>99?'99+':person.unreadCount)+'</span>':'')+'<button type="button" class="staff-presence-message" data-staff-message-id="'+esc(person.uid)+'" aria-label="Написать '+esc(person.displayName||'сотруднику')+'" title="Написать личное сообщение"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.75 5.75h14.5a1.75 1.75 0 0 1 1.75 1.75v9a1.75 1.75 0 0 1-1.75 1.75H9l-4.25 2v-3.75A1.75 1.75 0 0 1 3 14.75v-7a2 2 0 0 1 1.75-2Z"/><path d="m7.5 9 4.5 3.5L16.5 9"/></svg><span>Написать</span></button></span></div>';
 }).join(''):'<div class="staff-empty">'+(staffDrawerSearch?'Сотрудники или сообщения не найдены.':staffDrawerUnreadOnly?'Непрочитанных личных сообщений нет.':staffDirectoryLoadError?'Не удалось загрузить сотрудников. Повторяем попытку…':'Здесь появятся сотрудники и личные переписки.')+'</div>';
 // Presence heartbeats usually leave both views unchanged. Avoid forced
 // layout from reading scroll positions and rebuilding the avatar images.
 const updateList=list.__staffMarkup!==listHtml,updateRail=rail.__staffMarkup!==railHtml;
 if(updateList||updateRail){
 const active=document.activeElement,focusedRow=active?.closest?.('[data-staff-conversation-id]'),focusedRail=active?.closest?.('[data-staff-rail-id]');
 const focusedPeer=focusedRow?.dataset.staffConversationId,focusedWrite=active?.hasAttribute?.('data-staff-message-id');
 const scroller=list.closest('.staff-panel-scroll'),scrollTop=scroller?.scrollTop||0,railScroll=rail.scrollTop;
 if(updateList){list.innerHTML=listHtml;list.__staffMarkup=listHtml;}
 if(updateRail){rail.innerHTML=railHtml;rail.__staffMarkup=railHtml;}
 if(scroller)scroller.scrollTop=scrollTop;rail.scrollTop=railScroll;
 if(focusedPeer){const selector=focusedWrite?'[data-staff-message-id]':'[data-staff-open-id]';const target=[...list.querySelectorAll(selector)].find(node=>(node.dataset.staffMessageId||node.dataset.staffOpenId)===focusedPeer);target?.focus({preventScroll:true});}
 else if(focusedRail){[...rail.querySelectorAll('[data-staff-rail-id]')].find(node=>node.dataset.staffRailId===focusedRail.dataset.staffRailId)?.focus({preventScroll:true});}
 }
 const urgentNotices=(Array.isArray(state.notices)?state.notices:[])
  .filter(n=>!n.read&&flagOn(n,'isUrgent')&&n.directChatThreadId&&n.authorId&&String(n.authorId)!==String(signedInUser?.uid||''))
  .sort((a,b)=>(asDate(b.createdAt||b.at)?.getTime()||0)-(asDate(a.createdAt||a.at)?.getTime()||0));
 const urgentList=$('staffUrgentList'),urgentCount=$('staffUrgentCount'),urgentSection=$('staffUrgentSection');
 const urgentNoticeIds=new Set(urgentNotices.map(n=>String(n.id)));
 $('toastStack')?.querySelectorAll('[data-urgent-direct-tray]').forEach(item=>{
  if(!urgentNoticeIds.has(item.dataset.urgentDirectTray)&&!urgentDirectAlertCache.has(item.dataset.urgentDirectTray))item.remove();
 });
 urgentNotices.forEach(n=>{
  const key=String(n.id),peer=staffDirectory.get(String(n.authorId));
  let cached=urgentDirectAlertCache.get(key);
  if(!cached)cached=[...urgentDirectAlertCache.entries()].find(([oldKey,value])=>oldKey!==key&&value.threadId===n.directChatThreadId&&value.peer?.uid===n.authorId)?.[1];
  if(cached){const oldKey=[...urgentDirectAlertCache.entries()].find(([,value])=>value===cached)?.[0];if(oldKey&&oldKey!==key){urgentDirectAlertCache.delete(oldKey);$('toastStack')?.querySelectorAll('[data-urgent-direct-tray]').forEach(item=>{if(item.dataset.urgentDirectTray===oldKey)item.remove()})}cached.noticeId=key;urgentDirectAlertCache.set(key,cached);}
  syncUrgentDirectTrayItem(key,cached||{message:String(n.message||n.body||''),peer:peer||{displayName:n.title||'Сотрудник'},messageId:'',threadId:String(n.directChatThreadId||''),noticeId:key});
 });
 const autoOpenUrgent=urgentNotices.find(n=>!isUrgentNoticeHidden(String(n.id))&&!openedUrgentNoticeIds.has(String(n.id)));
 if(autoOpenUrgent)openUrgentDirectNotice(autoOpenUrgent);
 if(urgentCount)urgentCount.textContent=String(urgentNotices.length);
 if(urgentSection)urgentSection.hidden=urgentNotices.length===0;
 if(urgentList){
  urgentList.innerHTML=urgentNotices.map(n=>{
   const sender=String(n.title||'Сотрудник');
   const message=String(n.message||n.body||'Срочное обращение');
   return '<button type="button" class="staff-urgent-card" data-staff-urgent-notice="'+esc(n.id)+'"><span class="staff-urgent-icon">!</span><span class="staff-urgent-copy"><b>'+esc(sender)+'</b><span>'+esc(message.length>110?message.slice(0,107)+'…':message)+'</span><small>'+esc(fmtDateTime(n.createdAt||n.at))+'</small></span><span class="staff-urgent-arrow">›</span></button>';
  }).join('');
  urgentList.querySelectorAll('[data-staff-urgent-notice]').forEach(button=>button.addEventListener('click',()=>{
   const notice=urgentNotices.find(n=>n.id===button.dataset.staffUrgentNotice);
   if(notice)void openMentionNotice(notice);
  }));
 }
}
async function loadStaffDirectory(){
 if(!signedInUser)return;
 try{
  const result=await getStaffDirectoryCallable();
  const staff=Array.isArray(result.data?.staff)?result.data.staff:[];
  staffDirectory.clear();
  staff.forEach(person=>{if(person?.uid&&person.active===true)staffDirectory.set(person.uid,person)});
  staffDirectoryLoadError=false;
  renderStaffPanel();
  console.info('Каталог сотрудников загружен с сервера:',staffDirectory.size);
 }catch(err){
  staffDirectoryLoadError=true;
  renderStaffPanel();
  console.warn('Не удалось загрузить каталог сотрудников с сервера',err);
  if(staffDirectoryRetryTimer!==null)clearTimeout(staffDirectoryRetryTimer);
  staffDirectoryRetryTimer=setTimeout(()=>{staffDirectoryRetryTimer=null;if(signedInUser)void loadStaffDirectory()},15000);
 }
}
function startPresence(user){
 stopPresence();if(!user)return;
 void loadStaffDirectory();
 staffDirectoryUnsubscribe=onSnapshot(collection(db,'staffDirectory'),snap=>{
  snap.forEach(item=>{const person={uid:item.id,...item.data()};if(person.active===true)staffDirectory.set(item.id,person);else staffDirectory.delete(item.id)});
  staffDirectoryLoadError=false;renderStaffPanel();
 },err=>{console.warn('Не удалось обновить каталог сотрудников в реальном времени',err);if(!staffDirectory.size)void loadStaffDirectory()});
 presenceUnsubscribe=onSnapshot(collection(db,'presence'),snap=>{
  staffPresence.clear();snap.forEach(d=>staffPresence.set(d.id,d.data()));renderStaffPanel();
 },err=>console.warn('Не удалось загрузить присутствие сотрудников',err));
 const loadDirectThreadsFallback=async()=>{
  if(!signedInUser||signedInUser.uid!==user.uid||directThreadsFallbackLoading)return;
  directThreadsFallbackLoading=true;
  try{
   const result=await getDirectChatThreadsCallable();
   if(signedInUser?.uid!==user.uid)return;
   directThreads.clear();
   (Array.isArray(result.data?.threads)?result.data.threads:[]).forEach(thread=>directThreads.set(thread.id,thread));
   directThreadsLoadError=false;directThreadsErrorCode='';renderStaffPanel();
  }catch(err){directThreadsLoadError=true;directThreadsErrorCode=String(err?.code||'').replace(/^.*?\//,'');renderStaffPanel();console.warn('Не удалось загрузить список личных переписок через сервер',err)}
  finally{directThreadsFallbackLoading=false;}
 };
 directThreadsUnsubscribe=onSnapshot(query(collection(db,'directChats'),where('participants','array-contains',user.uid)),snap=>{
  directThreads.clear();snap.forEach(d=>directThreads.set(d.id,{id:d.id,...d.data()}));directThreadsLoadError=false;directThreadsErrorCode='';renderStaffPanel();
 },err=>{directThreadsUnsubscribe=null;directThreadsErrorCode=String(err?.code||'').replace(/^.*?\//,'');console.warn('Не удалось загрузить список личных переписок напрямую; включаю безопасную серверную загрузку',err);void loadDirectThreadsFallback();if(directThreadsFallbackTimer===null)directThreadsFallbackTimer=setInterval(()=>{if(document.visibilityState==='visible')void loadDirectThreadsFallback()},8000)});
 currentActivity='В приложении';void writePresence();
 // Realtime snapshots deliver changes immediately; the heartbeat only refreshes
 // the online lease. 15 seconds is a light write rate for a small staff team.
 presenceHeartbeat=setInterval(()=>{if(document.visibilityState==='visible')void writePresence()},15000);
 presenceExpiryTimer=setInterval(renderStaffPanel,10000);
}
function isStaffPanelDesktopLayout(){return window.matchMedia('(min-width: 721px)').matches}
let staffBackdropHideTimer=null,staffDrawerReturnFocus=null,staffDrawerOpenRequest=0;
function openStaffPanel(open=true,{restoreFocus=false}={}){
 const panel=$('staffPresencePanel'),backdrop=$('staffPresenceBackdrop'),button=$('staffPresenceToggle');
 if(!panel)return;
 const wasOpen=panel.classList.contains('open');
 if(staffBackdropHideTimer!==null){clearTimeout(staffBackdropHideTimer);staffBackdropHideTimer=null;}
 if(open&&!wasOpen)staffDrawerReturnFocus=document.activeElement;
 panel.classList.toggle('open',open);
 panel.tabIndex=open?-1:0;
 panel.setAttribute('role',open?'dialog':'complementary');
 panel.setAttribute('aria-label',open?'Сообщения и сотрудники':'Открыть сообщения и сотрудников');
 if(open)panel.setAttribute('aria-modal','true');else panel.removeAttribute('aria-modal');
 document.documentElement.classList.toggle('warehouse-staff-drawer-open',open);
 const content=$('staffPresenceContent'),rail=$('staffPresenceRail');
 if(content)content.inert=!open;if(rail)rail.inert=open;
 if(backdrop){
  if(open){backdrop.hidden=false;requestAnimationFrame(()=>{if(panel.classList.contains('open'))backdrop.classList.add('is-visible');});}
  else{
   backdrop.classList.remove('is-visible');
   if(wasOpen)staffBackdropHideTimer=setTimeout(()=>{if(!panel.classList.contains('open'))backdrop.hidden=true;staffBackdropHideTimer=null;},280);
   else backdrop.hidden=true;
  }
 }
 button?.setAttribute('aria-expanded',String(open));
 $('staffPresenceExpand')?.setAttribute('aria-expanded',String(open));
 if(open&&!wasOpen)requestAnimationFrame(()=>{
  // Keep text inputs unfocused until the user explicitly taps one. Focusing
  // search here opens the Android/iOS keyboard before the drawer can be read.
  if(panel.classList.contains('open')&&(!panel.contains(document.activeElement)||rail?.contains(document.activeElement)||document.activeElement===panel))$('staffPresenceClose')?.focus({preventScroll:true});
 });
 if(!open&&wasOpen){
  const previous=staffDrawerReturnFocus;staffDrawerReturnFocus=null;
  if(restoreFocus)requestAnimationFrame(()=>{
   if(panel.classList.contains('open'))return;
   const canRestore=node=>node?.isConnected&&node.getClientRects().length&&!node.closest?.('[inert]')&&!node.closest?.('.staff-presence-content')&&!node.matches?.('input,textarea,[contenteditable]');
   const expand=$('staffPresenceExpand');
   const target=canRestore(previous)?previous:canRestore(expand)?expand:button;
   target?.focus?.({preventScroll:true});
  });
 }
}
async function openStaffConversation(uid,compose=false){
 const row=staffDrawerItems.find(person=>person.uid===uid),viewerId=signedInUser?.uid;
 if(!row||!viewerId)return;
 const request=++staffDrawerOpenRequest,uiRequest=directChatOpenRequest;
 openStaffPanel(false);
 const peer=staffDirectory.get(uid)||await resolveDirectChatPeer(uid)||row;
 if(request!==staffDrawerOpenRequest||signedInUser?.uid!==viewerId||uiRequest!==directChatOpenRequest)return;
 await openDirectChat(peer,row.threadId,compose?'':row.focusMessageId);
 if(compose&&directChatTarget?.uid===uid)$('directChatInput')?.focus({preventScroll:true});
}
$('staffPresenceToggle')?.addEventListener('click',()=>openStaffPanel(!$('staffPresencePanel').classList.contains('open'),{restoreFocus:true}));
$('staffPresenceExpand')?.addEventListener('click',()=>openStaffPanel(true));
// Capture before child handlers: every pixel of the collapsed rail only expands it.
$('staffPresencePanel')?.addEventListener('click',event=>{
 if(!$('staffPresencePanel').classList.contains('open')){event.preventDefault();event.stopImmediatePropagation();openStaffPanel(true);}
},true);
$('staffPresenceClose')?.addEventListener('click',()=>openStaffPanel(false,{restoreFocus:true}));
$('staffPresenceBackdrop')?.addEventListener('click',()=>openStaffPanel(false));
$('staffPresenceList')?.addEventListener('click',event=>{
 const button=event.target.closest('[data-staff-open-id],[data-staff-message-id]');if(!button)return;
 event.preventDefault();void openStaffConversation(button.dataset.staffOpenId||button.dataset.staffMessageId,button.hasAttribute('data-staff-message-id'));
});
const resetStaffScroll=()=>{const scroller=$('staffPresenceList')?.closest('.staff-panel-scroll');if(scroller)scroller.scrollTop=0;};
$('staffDirectorySearch')?.addEventListener('input',event=>{staffDrawerSearch=event.target.value;renderStaffPanel();resetStaffScroll();});
$('staffFilterAll')?.addEventListener('click',()=>{staffDrawerUnreadOnly=false;renderStaffPanel();resetStaffScroll();});
$('staffFilterUnread')?.addEventListener('click',()=>{staffDrawerUnreadOnly=true;renderStaffPanel();resetStaffScroll();});
$('staffDrawerNotifications')?.addEventListener('click',()=>{openStaffPanel(false);showNotifications();});
document.addEventListener('click',event=>{
 const panel=$('staffPresencePanel'),toggle=$('staffPresenceToggle');
 if(!panel?.classList.contains('open')||!(event.target instanceof Node))return;
 if(!panel.contains(event.target)&&!toggle?.contains(event.target))openStaffPanel(false);
},true);
document.addEventListener('keydown',event=>{
 const panel=$('staffPresencePanel');if(!panel)return;
 if(!panel.classList.contains('open')){
  if(event.target===panel&&(event.key==='Enter'||event.key===' ')){event.preventDefault();event.stopImmediatePropagation();openStaffPanel(true);}
  return;
 }
 if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();openStaffPanel(false,{restoreFocus:true});return;}
 if(event.key==='Tab'){
  const nodes=[...$('staffPresenceContent').querySelectorAll('button,input,[tabindex="0"]')].filter(node=>!node.disabled&&!node.hidden&&node.getClientRects().length);
  const first=nodes[0],last=nodes.at(-1);if(!first)return;
  if(event.shiftKey&&(document.activeElement===first||!panel.contains(document.activeElement))){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&(document.activeElement===last||!panel.contains(document.activeElement))){event.preventDefault();first.focus();}
 }
});
openStaffPanel(false);
document.addEventListener('focusin',e=>{
 const el=e.target;if(!(el instanceof HTMLElement)||!el.matches('input,textarea,[contenteditable="true"]'))return;
 const inChat=el.id==='chatInput'||!!el.closest('#chatModal,#chatPanel,.chat-modal,.chat-panel,[data-chat-composer]');
 const inOrder=!!el.closest('#orderModal,#orderForm,#modalBackdrop');
 if(inChat)setWarehouseActivity('В чате',0);
 else if(inOrder)setWarehouseActivity('Создаёт или редактирует заказ');
 else setWarehouseActivity('Заполняет форму');
});
document.addEventListener('focusout',e=>{
 if(e.target instanceof HTMLElement&&e.target.matches('input,textarea,[contenteditable="true"]'))setWarehouseActivity('В приложении',0);
});
document.addEventListener('input',e=>{if(e.target instanceof HTMLElement&&e.target.id==='chatInput')setWarehouseActivity('Печатает сообщение')});

onAuthStateChanged(auth,user=>{
 stopPresence();stopCloud();signedInUser=user;initialCloudLoad=true;
 if(!user){showAuth();return}
 // A locally cached profile is only a fast visual bootstrap. Firestore rules still
 // protect all cloud data; the server profile is immediately revalidated below.
 const profileCacheKey='warehouse_orders_profile_'+user.uid;
 let cachedProfile=null;
 let startedWithCache=false;
 try{const raw=localStorage.getItem(profileCacheKey);if(raw){const parsed=JSON.parse(raw);if(parsed&&parsed.active===true&&roles[parsed.role])cachedProfile=parsed;}}catch{}
 if(cachedProfile){
  restoreOrdersCache(user.uid);
  state.role=cachedProfile.role;canManageUsers=cachedProfile.admin===true||cachedProfile.role==='director';
  profileName=cachedProfile.displayName||user.email||roles[cachedProfile.role];
  profileAvatarUrl=typeof cachedProfile.avatarUrl==='string'?cachedProfile.avatarUrl:'';
  state.notificationSettings=normalizeNotificationSettings(cachedProfile.notificationSettings);
  state.extraPhoneNotifications=cachedProfile.extraPhoneNotifications===true;
  $('userName').textContent=profileName;$('userRole').textContent=canManageUsers?`Администратор · ${roles[cachedProfile.role]}`:roles[cachedProfile.role];
  // Reveal the shell immediately on repeat visits; profile verification continues in parallel.
  hideAuth();
  watchOrders();watchNotifications();watchChatBadge();watchClients();loadProductsCatalog();render();restoreUiState();if(pendingNotificationOrderId)void openPendingNotificationOrder();if(pendingDirectChatThreadId)void openPendingDirectChat();
  startedWithCache=true;
 }
 profileUnsubscribe=onSnapshot(doc(db,'users',user.uid),snap=>{
   if(!snap.exists()){startedWithCache=false;try{localStorage.removeItem(profileCacheKey)}catch{}stopCloud();showAuth('Учётная запись создана, но профиль не найден. Обратитесь к администратору.');$('authError').textContent=`UID: ${user.uid}`;return}
   const profile=snap.data();if(profile.active!==true||!roles[profile.role]){startedWithCache=false;try{localStorage.removeItem(profileCacheKey)}catch{}stopCloud();showAuth('Доступ отключён или роль не назначена. Обратитесь к администратору.');return}
   try{localStorage.setItem(profileCacheKey,JSON.stringify(profile))}catch{}
   state.role=profile.role;canManageUsers=profile.admin===true||profile.role==='director';profileName=profile.displayName||user.email||roles[profile.role];profileAvatarUrl=typeof profile.avatarUrl==='string'?profile.avatarUrl:'';state.notificationSettings=normalizeNotificationSettings(profile.notificationSettings);state.extraPhoneNotifications=profile.extraPhoneNotifications===true;$('userName').textContent=profileName;$('userRole').textContent=canManageUsers?`Администратор · ${roles[profile.role]}`:roles[profile.role];
   if(!startedWithCache){
    hideAuth();watchOrders();watchNotifications();watchChatBadge();watchClients();loadProductsCatalog();render();
   }else{
    // Server profile is now confirmed; refresh role-dependent UI without restarting listeners.
    render();
   }
   inspectionItems.start();startPresence(user);syncPushToken(false);if(pendingNotificationOrderId)void openPendingNotificationOrder();if(pendingDirectChatThreadId)void openPendingDirectChat();if(pendingNotificationChat){
    history.replaceState({},'',location.pathname+location.hash);openPendingGroupChat();
   }
 },err=>{console.error(err);if(!startedWithCache)showAuth('Не удалось проверить профиль сотрудника. Проверьте правила доступа Firestore.');else toast('Не удалось обновить профиль с сервера. Доступ к данным контролируется Firestore.')});
});
 $('loginForm').addEventListener('submit',async e=>{e.preventDefault();$('authError').textContent='';try{await signInWithEmailAndPassword(auth,$('loginEmail').value.trim(),$('loginPassword').value)}catch(err){console.error('Ошибка входа Firebase:',err.code,err.message);$('authError').textContent=err.code==='auth/invalid-credential'?'Firebase отклонил почту или пароль (auth/invalid-credential).':err.code==='auth/too-many-requests'?'Слишком много попыток. Попробуйте позже. (auth/too-many-requests)':`Не удалось войти: ${err.code||'неизвестная ошибка'}. Проверьте почту, пароль и настройки Firebase.`}});
 window.handleNativeNotificationLink=rawUrl=>{
  try{
   const target=new URL(String(rawUrl||''),location.href);if(target.origin!==location.origin)return false;
   const orderId=target.searchParams.get('order')||'',orderEntryId=target.searchParams.get('entry')||'';
   if(orderId&&orderEntryId)pendingOrderEntryFocus={orderId,entryId:orderEntryId};
   const openChatTarget=target.searchParams.get('chat')==='1';
   const directThreadId=target.searchParams.get('directChat')||'',directPeerId=target.searchParams.get('peer')||'',directMessageId=target.searchParams.get('directMessage')||'';
   if(orderId||openChatTarget||directThreadId)skipRestoredModal=true;
   history.replaceState({},'',location.pathname+location.hash);
   if(orderId){pendingNotificationOrderId=orderId;if(signedInUser)void openPendingNotificationOrder();}
   if(directThreadId&&directPeerId){
    pendingDirectChatThreadId=directThreadId;pendingDirectChatPeerId=directPeerId;pendingDirectMessageId=directMessageId;
    if(signedInUser)void openPendingDirectChat();
   }else if(openChatTarget){pendingNotificationChat=true;pendingGroupMessageId=target.searchParams.get('groupMessage')||'';openPendingGroupChat();}
   return true;
  }catch(error){console.warn('Не удалось обработать уведомление',error);return false;}
 };
window.handleNativeGoogleSignIn=async idToken=>{try{await signInWithCredential(auth,GoogleAuthProvider.credential(idToken))}catch(err){console.error('Native Google sign-in Firebase error:',err);$('authError').textContent='Google-вход не завершён: '+(err.code||'ошибка Firebase')}};
window.handleNativeGoogleSignInError=message=>{$('authError').textContent=message||'Не удалось войти через Google.'};
$('googleLoginButton').addEventListener('click',async()=>{ $('authError').textContent='';try{if(window.AndroidWarehouse&&typeof window.AndroidWarehouse.startGoogleSignIn==='function'){window.AndroidWarehouse.startGoogleSignIn();return}if(/WarehouseOrdersAndroid/i.test(navigator.userAgent)){throw new Error('native-google-bridge-unavailable')}await signInWithPopup(auth,new GoogleAuthProvider())}catch(err){console.error(err);$('authError').textContent=err.message==='native-google-bridge-unavailable'?'Не удалось связаться с Android-входом. Полностью закройте приложение и откройте снова.':'Не удалось войти через Google: '+(err.code||err.message||'ошибка')}});
function initials(name){return String(name).split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()}
function notify(){paintNotices()}
function statusClass(s){return({'Создан':'status-neutral status-created','Камянское':'status-neutral','Собран':'status-assembled','Отгружен кладовщиком':'status-shipped','Отгружен менеджером':'status-shipped','Ожидает оплаты':'status-payment','Под вопросом':'status-question','Дефект':'status-defect','На согласовании':'status-approval','Одобрен на отгрузку клиенту':'status-ready','Ожидает самовывоза':'status-pickup-waiting','Клиент забрал самовывозом':'status-pickup-done','Самовывоз':'status-pickup-waiting','Перенесен':'status-transferred','Отменён':'status-cancel'})[s]||'status-neutral'}
function statusPill(s){return `<span class="status-pill ${statusClass(s)}">${esc(s)}</span>`}
function assemblyIndicator(o){if(o?.assemblyInProgress!==true)return '';const startedBy=String(o.assemblyStartedByName||'Кладовщик');const startedAt=o.assemblyStartedAt?fmtDateTime(o.assemblyStartedAt):'';return `<span class="assembly-indicator" title="Сборку начал: ${esc(startedBy)}${startedAt?' · '+esc(startedAt):''}"><span class="assembly-light"></span><span>Идёт сборка</span></span>`}
function entriesCount(o){return(o.entries||[]).length}
const statOrderConfig={
  'order-defects':{title:'Заказы с дефектами',hint:'Заказы с дефектами, ожидающими решения'},
  'Собран':{title:'Собранные заказы',hint:'Заказы со статусом «Собран»'},
  'Создан':{title:'Созданные заказы',hint:'Заказы со статусом «Создан»'},
  'Ожидает самовывоза':{title:'Ожидающие самовывоза',hint:'Клиент должен забрать заказ'},
  'Перенесен':{title:'Перенесённые заказы',hint:'Показываются в начале общего списка'},
  'Под вопросом':{title:'Заказы под вопросом',hint:'По заказу требуется уточнение'},
  'На согласовании':{title:'Заказы на согласовании',hint:'Ожидают решения менеджера'},
  'Ожидает оплаты':{title:'Ожидающие оплаты / ТТН',hint:'Заказы со статусом «Ожидает оплаты»'},
  'Одобрен на отгрузку клиенту':{title:'Одобрены к отгрузке',hint:'Можно отгружать клиенту'},
  'Камянское':{title:'Заказы · Камянское',hint:'Заказы для доставки в Камянское'},
};
function unresolvedOrderDefects(order){return (order.entries||[]).filter(entry=>entry.kind==='defect'&&!entry.decision);}
function statOrderMatches(o,key){
  if(key==='order-defects')return o.status==='Дефект'||hasPendingDefect(o);
  return o.status===key;
}
function openDefectQueue(orders,config){
 const rows=orders.map(order=>{
  const entries=unresolvedOrderDefects(order);
  return (entries.length?entries:[null]).map(entry=>defectQueueRow(order,entry,orderPreviewSource,fmtDateTime(entry?.createdAt||orderDisplayDate(order)))).join('');
 }).join('');
 showModal(config.title,`<section id="damageQueue"><div class="damage-search">
   <input type="search" placeholder="Артикул, заказ, клиент или дефект" aria-label="Поиск по дефектам">
   <span role="status"></span></div>${rows}</section>`,[button('Закрыть','close')],'ОЖИДАЮТ РЕШЕНИЯ');
 const queue=$('damageQueue');
 $('modalBody').scrollTop=0;
 wireDefectQueue(queue,(id,entryId)=>{
  if(!state.orders.some(o=>o.id===id)){openStatOrders('order-defects');return;}
  const query=queue.querySelector('input').value,scroll=$('modalBody').scrollTop;
  openOrder(id);
  if(orderReturnModalSnapshot)orderReturnModalSnapshot.defectList={query,scroll};
  if(entryId&&selectedId===id)openDefectReview(entryId);
 });
}
function openDefectReview(entryId){
 const order=state.orders.find(o=>o.id===selectedId);
 const entry=order?.entries?.find(e=>e.id===entryId&&e.kind==='defect');
 if(!entry){toast('Дефект уже недоступен. Проверьте историю заказа.');return;}
 const pending=unresolvedOrderDefects(order),at=pending.findIndex(e=>e.id===entryId);
 const canDecide=!entry.decision&&!isShipmentLocked(order)&&(isManagerRole()||canManageUsers);
 const canEdit=!entry.decision&&canEditOrder(order)&&(state.role==='warehouse'||canManageUsers);
 const detail=splitDefectDescription(entry.text),photos=entry.photos||[];
 const position=Number.isInteger(entry.articleIndex)&&entry.articleIndex>=0?' · Поз. '+(entry.articleIndex+1):'';
 const move=(delta,label)=>`<button type="button" class="small-button" data-review-id="${esc(pending[at+delta]?.id)}" ${pending[at+delta]?'':'disabled'}>${label}</button>`;
 const actions=[button('К заказу','back-detail')];
 if(canDecide)actions.push(
  `<details class="damage-options"><summary class="small-button" aria-label="Другие решения по дефекту">Ещё ▴</summary><div>
   ${button('Исключить позицию','defect-remove:'+esc(entry.id),'small-button danger')}
   ${button('Отменить весь заказ','defect-cancel:'+esc(entry.id),'small-button danger')}
  </div></details>`,
  button('Одобрить дефект','defect-confirm:'+esc(entry.id),'primary-button')
 );
 showModal('Дефект детали',`<section id="damageReview">
  ${at>=0&&pending.length>1?`<nav>${move(-1,'‹ Назад')}<b>${at+1} из ${pending.length}</b>${move(1,'Далее ›')}</nav>`:''}
  <div class="damage-info">
   <small>${esc(order.client)}${position}</small><h3>${esc(entry.article||'Без артикула')}</h3>
   <div class="damage-labels"><b>${esc(entry.decision||'Ожидает решения')}</b>${detail.type?`<span>${esc(detail.type)}</span>`:''}</div>
   <p>${esc(detail.description||'Нет описания')}</p>
   <small>${esc(entry.author||'Сотрудник')} · ${esc(fmtDateTime(entry.createdAt))}</small>
   ${entry.decisionText?`<p>${esc(entry.decisionText)}</p>`:''}
   ${canEdit?button('Редактировать дефект','edit-defect:'+esc(entry.id),'small-button primary-soft'):''}
  </div>
  ${photos.length?`<div class="damage-gallery">
   <button type="button" class="damage-main-photo" data-photo="${esc(photos[0])}" aria-label="Увеличить фото"><img src="${esc(photos[0])}" alt="Фото дефекта 1"></button>
   ${photos.length>1?`<div class="damage-thumbs">${photos.map((url,i)=>`<button type="button" data-thumb="${i}" aria-label="Показать фото ${i+1}" aria-pressed="${i===0}"><img ${orderPreviewSource(url)} data-library-original="${esc(url)}" alt=""></button>`).join('')}</div>`:''}
   <div class="damage-sharing"><button type="button" class="small-button" data-share-photo="${esc(photos[0])}">Поделиться фото</button>
   ${photos.length>1?`<button type="button" class="small-button" data-share-photo-group="${esc(JSON.stringify(photos))}">Коллаж · ${photos.length} фото</button>`:''}</div>
  </div>`:'<p class="field-hint">Без фотографий</p>'}
 </section>`,actions,'ЗАКАЗ № '+order.number);
 $('modalBody').scrollTop=0;
 // Keep the exact version the manager saw through both confirmation screens.
 modal.defectReview={orderId:order.id,entryId,content:defectReviewContent(entry)};
 const review=$('damageReview');
 review.onclick=event=>{
  const pick=event.target.closest('[data-thumb]');
  if(!pick)return;
  const index=Number(pick.dataset.thumb),main=review.querySelector('[data-photo]');
  main.dataset.photo=photos[index];
  main.querySelector('img').src=photos[index];
  main.querySelector('img').alt='Фото дефекта '+(index+1);
  review.querySelector('[data-share-photo]').dataset.sharePhoto=photos[index];
  for(const thumb of review.querySelectorAll('[data-thumb]'))thumb.setAttribute('aria-pressed',String(thumb===pick));
 };
}
function openStatOrders(key){
  const config=statOrderConfig[key];
  if(!config)return;
  const orders=state.orders.filter(o=>statOrderMatches(o,key)).sort((a,b)=>{
    const aTransferred=a.status==='Перенесен',bTransferred=b.status==='Перенесен';
    if(aTransferred!==bTransferred)return aTransferred?-1:1;
    return new Date(orderDisplayDate(b)||0)-new Date(orderDisplayDate(a)||0);
  });
  if(key==='order-defects'&&orders.length)return openDefectQueue(orders,config);
  const rows=orders.map(o=>{
    const articleCount=Array.isArray(o.articles)?o.articles.length:0;
    return `<button type="button" class="stat-order-item" data-open="${esc(o.id)}">
      <span class="stat-order-main">
        <b>№ ${esc(o.number)}</b>
        <span>${esc(o.client||'Без клиента')}</span>
      </span>
      <span class="stat-order-meta">
        ${statusPill(o.status)}
        <small>${fmtDateTime(orderDisplayDate(o))} · ${articleCount} ${plural(articleCount,'позиция','позиции','позиций')}</small>
      </span>
    </button>`;
  }).join('');
  const body=orders.length
    ? `<p class="stat-modal-hint">${esc(config.hint)} · найдено: <b>${orders.length}</b></p><div class="stat-order-list">${rows}</div>`
    : `<div class="danger-note">${key==='order-defects'?'Нет дефектов, ожидающих решения.':'Сейчас здесь нет заказов.'}</div>`;
  showModal(config.title,body,[button('Закрыть','close')],'СПИСОК ЗАКАЗОВ');
}
function localDateKey(value){const d=asDate(value);if(!d)return '';return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function orderDisplayDate(o){if(['Отгружен кладовщиком','Отгружен менеджером'].includes(o?.status))return o.shippedAt||o.updatedAt||o.resumedAt||o.createdAt;if(o?.status==='Собран')return o.assembledAt||o.createdAt;return o?.status==='Перенесен'?(o.transferredAt||o.updatedAt||o.createdAt):(o?.resumedAt||o?.createdAt)}
function formatDuration(ms){
  if(!Number.isFinite(ms)||ms<0)return '—';
  const mins=Math.round(ms/60000);
  if(mins<60)return mins+' мин';
  const hours=Math.floor(mins/60),rest=mins%60;
  if(hours<24)return hours+' ч'+(rest?' '+rest+' мин':'');
  const days=Math.floor(hours/24),h=hours%24;
  return days+' д'+(h?' '+h+' ч':'');
}
async function showWarehouseAnalytics(){if(!await ensureFullOrderHistory()){toast('Не удалось загрузить полную историю для статистики.');return;}
  const now=Date.now(),todayKey=localDateKey(new Date()),weekStart=new Date();weekStart.setDate(weekStart.getDate()-6);
  const orders=state.orders.filter(Boolean);
  const today=orders.filter(o=>localDateKey(orderDisplayDate(o))===todayKey);
  const week=orders.filter(o=>{const d=asDate(orderDisplayDate(o));return d&&d>=new Date(weekStart.getFullYear(),weekStart.getMonth(),weekStart.getDate());});
  const stuck=orders.filter(o=>['Создан','На согласовании','Ожидает оплаты','Ожидает самовывоза','Перенесен'].includes(o.status));
  const byStatus=new Map();
  orders.forEach(o=>byStatus.set(o.status,(byStatus.get(o.status)||0)+1));
  const statusRows=[...byStatus.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([s,n])=>'<div class="analytics-status-row"><span>'+statusPill(s)+'</span><b>'+n+'</b></div>').join('');
  const assembledToday=orders.filter(o=>o.status==='Собран'&&localDateKey(o.assembledAt||o.updatedAt)===todayKey).length;
  const shippedToday=orders.filter(o=>['Отгружен кладовщиком','Отгружен менеджером'].includes(o.status)&&localDateKey(o.shippedAt||o.updatedAt)===todayKey).length;
  const shippedUniqueArticlesToday=new Set(orders.filter(o=>['Отгружен кладовщиком','Отгружен менеджером'].includes(o.status)&&localDateKey(o.shippedAt||o.updatedAt)===todayKey).flatMap(o=>(o.articles||[]).map(x=>String(x.article||'').trim().toUpperCase()).filter(Boolean))).size;
  const body='<div class="analytics-grid">'+
    '<div class="analytics-kpi"><span>Заказов сегодня</span><b>'+today.length+'</b><small>за текущую дату</small></div>'+
    '<div class="analytics-kpi"><span>Заказов за 7 дней</span><b>'+week.length+'</b><small>по дате обработки</small></div>'+
    '<div class="analytics-kpi"><span>Собрано сегодня</span><b>'+assembledToday+'</b><small>за текущую дату</small></div>'+
    '<div class="analytics-kpi"><span>Отгружено сегодня</span><b>'+shippedToday+'</b><small>за текущую дату</small></div>'+'<div class="analytics-kpi"><span>Уникальных артикулов отгружено</span><b>'+shippedUniqueArticlesToday+'</b><small>сегодня, без повторов</small></div>'+
    '</div>'+
    '<div class="analytics-columns"><section class="analytics-panel"><h3>Статусы сейчас</h3>'+
    (statusRows||'<div class="danger-note">Нет данных.</div>')+
    '</section><section class="analytics-panel"><h3>Где сейчас застряли</h3>'+
    '<div class="analytics-highlight"><b>'+stuck.length+'</b><span>заказов требуют ожидания или дальнейшего действия</span></div>'+
    '<div class="analytics-highlight"><b>'+orders.filter(o=>o.status==='Под вопросом'||o.status==='Дефект').length+'</b><span>заказов с вопросами или дефектами</span></div>'+
    '<div class="analytics-highlight"><b>'+orders.filter(o=>o.status==='Перенесен').length+'</b><span>перенесённых заказов</span></div>'+
    '</section></div>';
  showModal('Статистика работы склада',body,[button('Закрыть','close')],'АНАЛИТИКА');
}
async function showReturns(dateFrom='',dateTo='',searchText=''){if(!await ensureFullOrderHistory()){toast('Не удалось загрузить историю возвратов.');return;}
  const inPeriod=r=>{const day=localDateKey(r.createdAt);return (!dateFrom||day>=dateFrom)&&(!dateTo||day<=dateTo);};
  // Отменённые возвраты остаются в истории заказа, но не входят в реестр действующих.
  const orders=state.orders.filter(o=>Array.isArray(o.returns)&&o.returns.some(r=>r?.status!=='cancelled'&&inPeriod(r))).sort((a,b)=>(asDate(b.updatedAt||b.createdAt)?.getTime()||0)-(asDate(a.updatedAt||a.createdAt)?.getTime()||0));
  const all=orders.flatMap(order=>order.returns.filter(r=>r?.status!=='cancelled'&&inPeriod(r)).map(r=>({order,return:r})));
  const totalItems=all.reduce((sum,x)=>sum+(x.return.items||[]).reduce((n,it)=>n+(Number(it.quantity)||0),0),0);
  const rows=all.length?all.map(({order:o,return:r})=>{
    const searchable=[o.client,o.number,r.reason,...(r.items||[]).map(it=>it.article)].filter(Boolean).join(' ').toLocaleLowerCase('ru');
    const rowQuantity=(r.items||[]).reduce((n,it)=>n+(Number(it.quantity)||0),0);
    const items=(r.items||[]).map(it=>'<div class="returns-product"><b>'+esc(it.article)+'</b><span>× '+(Number(it.quantity)||0)+' шт.</span></div>').join('');
    const cancelButton=canManageUsers?button('Отменить возврат','cancel-return:'+o.id+':'+r.id,'small-button danger returns-cancel'):'';
    return '<article class="returns-row" data-search="'+esc(searchable)+'" data-order-id="'+esc(o.id)+'" data-quantity="'+rowQuantity+'"><div class="returns-row-main"><div class="returns-row-heading"><b class="returns-client-primary">'+esc(o.client||'Клиент не указан')+'</b></div><div class="returns-order-sub">Заказ № '+esc(o.number)+'</div><div class="returns-products">'+items+'</div>'+(r.reason?'<div class="returns-reason"><span>Причина</span><b>'+esc(r.reason)+'</b></div>':'')+'<div class="returns-meta"><span>'+fmtDateTime(r.createdAt)+'</span><span>Оформил: '+esc(r.author||'Сотрудник')+'</span></div></div><div class="returns-row-actions">'+button('Открыть заказ','open-return-order:'+o.id,'small-button primary-soft')+cancelButton+'</div></article>';
  }).join(''):'';
  const body='<div class="returns-panel"><div class="returns-filters"><label class="search-box"><span>С</span><input id="returnsDateFrom" type="date" value="'+esc(dateFrom)+'" aria-label="Дата от"></label><label class="search-box"><span>По</span><input id="returnsDateTo" type="date" value="'+esc(dateTo)+'" aria-label="Дата до"></label><label class="search-box returns-search"><span>⌕</span><input id="returnsSearch" type="search" value="'+esc(searchText)+'" placeholder="Артикул, клиент или № заказа" aria-label="Поиск по возвратам"></label><button type="button" class="small-button primary-soft" data-action="returns-date">Показать</button></div><div class="returns-stats"><div class="returns-stat"><span>Заказы</span><b id="returnsOrdersCount">'+orders.length+'</b></div><div class="returns-stat"><span>Возвраты</span><b id="returnsCount">'+all.length+'</b></div><div class="returns-stat"><span>Товаров к возврату</span><b><span id="returnsItemsCount">'+totalItems+'</span> <small>шт.</small></b></div></div><div class="returns-list-head"><b>Список возвратов</b><span id="returnsListCount">'+all.length+' '+(all.length===1?'запись':'записей')+'</span></div><div class="returns-list">'+rows+'<div class="returns-empty" id="returnsNoMatches" hidden><b>Ничего не найдено</b><span>Попробуй изменить поисковый запрос.</span></div></div></div>';
  showModal('Заказы с возвратами',body,[button('Закрыть','close')],'ВОЗВРАТЫ');
  const searchInput=$('returnsSearch');
  const applyReturnsSearch=()=>{
    const query=String(searchInput.value||'').trim().toLocaleLowerCase('ru');
    const visibleRows=[];
    $('modalBody')?.querySelectorAll('.returns-row').forEach(row=>{
      const match=!query||String(row.dataset.search||'').includes(query);
      row.hidden=!match;
      if(match)visibleRows.push(row);
    });
    const uniqueOrders=new Set(visibleRows.map(row=>row.dataset.orderId));
    const quantity=visibleRows.reduce((sum,row)=>sum+(Number(row.dataset.quantity)||0),0);
    if($('returnsOrdersCount'))$('returnsOrdersCount').textContent=String(uniqueOrders.size);
    if($('returnsCount'))$('returnsCount').textContent=String(visibleRows.length);
    if($('returnsItemsCount'))$('returnsItemsCount').textContent=String(quantity);
    if($('returnsListCount'))$('returnsListCount').textContent=visibleRows.length+' '+(visibleRows.length===1?'запись':'записей');
    const empty=$('returnsNoMatches');
    if(empty)empty.hidden=visibleRows.length>0;
  };
  searchInput?.addEventListener('input',applyReturnsSearch);
  applyReturnsSearch();
}
async function cancelReturnAction(orderId,returnId){
  if(!canManageUsers){toast('Отменить возврат может только администратор или директор.');return;}
  if(returnWritesInFlight.has(orderId))return;
  const o=state.orders.find(x=>x.id===orderId),r=o?.returns?.find(x=>x.id===returnId);
  if(!o||!r||r.status==='cancelled'){toast('Возврат уже отменён или не найден.');return;}
  if(!confirm('Отменить возврат по заказу № '+o.number+'? Все позиции этого возврата снова станут доступными.'))return;
  const cancelledAt=isoNow();
  const actorId=signedInUser.uid,actorName=profileName||'Администратор';
  returnWritesInFlight.add(orderId);
  try{
    const patch=await runTransaction(db,async transaction=>{
      const ref=doc(db,'orders',o.id),snap=await transaction.get(ref);
      if(!snap.exists())throw new Error('Заказ уже удалён или недоступен.');
      const change=cancelOrderReturn(snap.data(),returnId,{cancelledAt,cancelledBy:actorId,cancelledByName:actorName});
      if(!change)return null;
      const update={...change,updatedAt:cancelledAt,updatedBy:actorId,updatedByName:actorName};
      transaction.update(ref,update);return update;
    });
    if(!patch){toast('Возврат уже отменён.');return;}
    applyCommittedOrder(o.id,patch);
    const hasOtherActive=patch.returns.some(item=>item.status!=='cancelled');
    void writeAudit('Возврат отменён','Отменён возврат по заказу № '+o.number,o.id,{previousStatus:'Возврат',newStatus:patch.status});
    toast(hasOtherActive?'Возврат отменён. Остались другие действующие возвраты.':'Возврат отменён. Заказ восстановлен до статуса «'+patch.status+'».');
    if(hasOtherActive)showReturns($('returnsDateFrom')?.value||'',$('returnsDateTo')?.value||'',$('returnsSearch')?.value||'');else{closeModal();render();}
  }catch(err){
    console.error('Не удалось сохранить отмену возврата',err);
    toast('Не удалось отменить возврат: '+(err?.message||String(err?.code||'ошибка').replace(/^.*?\//,'')));
  }
  finally{returnWritesInFlight.delete(orderId);}
}
let transferredInsightsExpanded=false;
function notificationTone(n){
  const cat=n.category||(n.target==='chat'?'chat':'orders');
  if(cat==='chat')return 'blue';
  if(cat==='replies'||cat==='decisions')return 'violet';
  if(cat==='likes')return 'pink';
  if(cat==='defects'||cat==='questions')return 'amber';
  return 'green';
}
let renderScheduled=false;
function scheduleRender(){
  if(renderScheduled)return;
  renderScheduled=true;
  requestAnimationFrame(()=>{
    renderScheduled=false;
    render();
  });
}
let articleMovementQuery='',articleMovementArchive=false,articleMovementOwner='';
function openArticleMovement(initial='',includeArchive=false){
 const uid=signedInUser?.uid;if(!uid)return;
 const replaceSidebar=sidebarHistoryEntry;if(replaceSidebar)closeSidebar(true);
 showModal('Движение товара',`<section id="articleMovementScreen" class="article-movement"><p class="movement-hint">История по полному артикулу за всё время: заказы, сборка, отгрузки, возвраты, дефекты и изменения.</p>
 <form id="movementSearchForm" class="movement-search field"><label for="movementArticle">Артикул</label><div><input type="search" id="movementArticle" placeholder="Например, APBM2802" required maxlength="120" autocomplete="off" value="${esc(initial)}"><button type="submit" class="primary-button">Найти</button></div>
 ${canManageUsers?'<label class="movement-check"><input type="checkbox" id="movementArchive" '+(includeArchive?'checked':'')+'> Включить удалённые заказы (архив, дольше)</label>':''}</form>
 <p id="movementStatus" class="movement-hint" role="status">Введите полный артикул и нажмите «Найти».</p>
 <div id="movementSummary" class="movement-summary" hidden></div>
 <div id="movementFilters" class="movement-filters field" hidden><label>Операция<select id="movementKind"><option value="">Все операции</option><option value="composition">Создание и изменения</option><option value="assembly">Сборка</option><option value="shipment">Отгрузка и выдача</option><option value="return">Возвраты</option><option value="defect">Дефекты</option><option value="status">Статусы и решения</option><option value="communication">Комментарии и просмотры</option></select></label><label>С даты<input type="date" id="movementFrom"></label><label>По дату<input type="date" id="movementTo"></label><label class="movement-check"><input type="checkbox" id="movementOnlyArticle"> Только операции с артикулом</label></div>
 <div id="movementResults" class="movement-results"></div><button type="button" id="movementMore" class="secondary-button" hidden>Показать ещё</button></section>`,[button('Закрыть','close')],'ИСТОРИЯ АРТИКУЛА',{replaceSidebar});
 const root=$('articleMovementScreen'),status=$('movementStatus'),summary=$('movementSummary'),results=$('movementResults'),filters=$('movementFilters'),more=$('movementMore'),form=$('movementSearchForm');
 let request=0,model=null,shown=50;
 const active=token=>root.isConnected&&!modal.hidden&&signedInUser?.uid===uid&&token===request;
 function paint(){
  if(!model)return;
  const kind=$('movementKind').value,from=$('movementFrom').value,to=$('movementTo').value,onlyArticle=$('movementOnlyArticle').checked;
  const events=model.events.filter(e=>{
   const day=e.createdAt?localDateKey(e.createdAt):'';
   return (!kind||movementCategory(e.kind)===kind)&&(!onlyArticle||e.scope==='article')&&(!from||day&&day>=from)&&(!to||day&&day<=to);
  });
  status.textContent=model.message+' · Событий: '+events.length+' из '+model.events.length;
  results.innerHTML=events.slice(0,shown).map(e=>`<article class="movement-event"><header><b>${esc(e.title)}</b><time>${esc(fmtDateTime(e.createdAt))}</time></header><div class="movement-event-meta"><span class="movement-scope ${e.scope==='article'?'movement-article-scope':''}">${e.scope==='article'?'Артикул':'Весь заказ'}</span><span>${esc(e.author)}</span>${e.count!==null?'<strong>'+esc(e.kind==='edited'&&e.count>0?'+'+e.count:e.count)+' шт.</strong>':''}</div><div class="movement-order"><b>№ ${esc(e.number||'—')} · ${esc(e.client||'Без клиента')}</b><span>${e.archived?'Удалённый заказ':statusPill(e.status)} · ${e.compositionKnown?(e.archived?'на момент удаления: ':'сейчас в составе: ')+e.quantity+' шт.':'исторический состав не сохранён'}${e.returned?' · возврат: '+e.returned+' шт.':''}</span></div>${e.text?'<p>'+esc(e.text)+'</p>':''}<button type="button" class="small-button primary-soft" data-movement-order="${esc(e.id)}" data-movement-archived="${e.archived?'1':'0'}">Открыть заказ →</button></article>`).join('')||'<p class="movement-hint">Нет операций по выбранным фильтрам.</p>';
  more.hidden=events.length<=shown;
 }
 for(const id of ['movementKind','movementFrom','movementTo','movementOnlyArticle'])$(id).addEventListener('change',()=>{shown=50;paint();});
 more.addEventListener('click',()=>{shown+=50;paint();});
 results.addEventListener('click',e=>{
  const target=e.target.closest('[data-movement-order]');if(!target||!active(request))return;
  if(target.dataset.movementArchived==='1'){if(canManageUsers)void showDeletedOrder(target.dataset.movementOrder,{movement:true});return;}
  // Seed only the chosen verified order, not the entire archive or its entries.
  const selected=model?.source.find(o=>o.id===target.dataset.movementOrder);
  if(!selected)return;
  const index=state.orders.findIndex(o=>o.id===selected.id);
  if(index<0){const order={...selected,author:selected.createdByName||'Сотрудник',deliveryType:selected.deliveryType||'city',...storedOrderDeliveryDetails(selected),returnCancelled:selected.returnCancelled===true||(selected.returns||[]).some(r=>r.status==='cancelled'),articles:selected.articles||[],entries:selected.entries.map(e=>entryFromCloud(e.id,e))};state.orders.push(order);serverCache.set(order.id,order);}
  openOrder(selected.id,{tab:'orderCardHistory'});
 });
 async function search(){
  const raw=$('movementArticle').value.trim(),key=articleHistoryKey(raw),token=++request;
  model=null;summary.hidden=filters.hidden=more.hidden=true;results.replaceChildren();shown=50;
  if(!key){status.textContent='Введите корректный артикул.';return;}
  const archived=canManageUsers&&$('movementArchive')?.checked===true;
  articleMovementQuery=raw;articleMovementArchive=archived;articleMovementOwner=uid;
  status.textContent='Ищем по индексу всей истории…';
  try{
   const variants=[...new Set([key.toLowerCase(),mapArticleQuery(raw).toLowerCase()].filter(Boolean))];
   let responses;
   while(active(token)){
    responses=await Promise.all(variants.map(query=>searchHistoryCallable({query}).then(r=>r.data)));
    if(!active(token))return;
    if(responses.every(r=>r.ready))break;
    status.textContent='Индекс истории создаётся · '+Math.min(...responses.map(r=>r.indexedOrders||0))+' заказов. Повтор через 5 секунд…';
    await new Promise(resolve=>setTimeout(resolve,5000));
   }
   if(!active(token))return;
   const ids=[...new Set([...responses.flatMap(r=>(r.rows||[]).map(o=>o.id)),...state.orders.filter(o=>movementMatches(o,key)).map(o=>o.id)].filter(Boolean))];
   let checked=0,failed=0;
   status.textContent='Загружаем операции: 0 из '+ids.length+' заказов…';
   const source=(await mapLimited(ids,6,async id=>{
    if(!active(token))return null;
    try{
     const [order,entries]=await Promise.all([getDocFromServer(doc(db,'orders',id)),getDocsFromServer(collection(db,'orders',id,'entries'))]);
     return order.exists()?{...order.data(),id,entries:entries.docs.map(e=>({...e.data(),id:e.id}))}:null;
    }catch(error){failed++;return null;}
    finally{checked++;if(active(token))status.textContent='Загружаем операции: '+checked+' из '+ids.length+' заказов…';}
   })).filter(Boolean);
   if(!active(token))return;
   if(archived){
    status.textContent='Проверяем архив удалённых заказов…';
    try{
    const archive=await getDocsFromServer(collection(db,'deletedOrders'));
    const candidates=archive.docs.filter(d=>d.data().complete===true&&!source.some(o=>o.id===d.id));
    const archivedOrders=await mapLimited(candidates,6,async d=>{
     if(!active(token))return null;
     try{
      const data=d.data();
      const entries=await getDocsFromServer(collection(db,'deletedOrders',d.id,'entries'));
      return {...data,id:d.id,archived:true,entries:entries.docs.map(e=>({...e.data(),id:e.id}))};
     }catch{failed++;return null;}
    });
    source.push(...archivedOrders.filter(Boolean));
    }catch(error){failed++;console.warn('Архив движения товара',error);}
   }
   if(!active(token))return;
   model={...buildArticleMovement(source,raw,{staffDirectory}),source,message:(failed?'Не удалось проверить заказов: '+failed:'История доступных заказов')+(archived?' · старые удалённые заказы могут не содержать состава':' · без удалённых карточек')};
   const qty=model.orders.reduce((n,o)=>n+(o.archived?0:o.quantity),0),returned=model.orders.reduce((n,o)=>n+(o.archived?0:o.returned),0);
   summary.innerHTML=`<div><strong>${model.orders.length}</strong><span>Заказов</span></div><div><strong>${qty}</strong><span>Шт. в составе заказов</span></div><div><strong>${returned}</strong><span>Шт. в действующих возвратах</span></div><div><strong>${model.events.length}</strong><span>Событий</span></div>`;
   summary.hidden=filters.hidden=false;
   paint();
   if(!model.orders.length)results.innerHTML='<p class="movement-hint">'+(failed?'В проверенных заказах совпадений нет.':'Артикул не найден в доступной истории.')+'</p>';
  }catch(error){if(active(token))status.textContent='Не удалось загрузить историю. Проверьте соединение и нажмите «Найти» снова.';console.warn('Движение товара',error);}
 }
 form.addEventListener('submit',e=>{e.preventDefault();void search();});
 if(initial)void search();
}
$('articleMovementNavButton')?.addEventListener('click',()=>openArticleMovement());


let archiveLookupTimer=null,archiveLookupKey='',archiveLookupRows=[],archiveLookupPending=false,archiveLookupStatus='';
const searchHistoryCallable=httpsCallable(warehouseFunctions,'searchOrderHistoryV1',{timeout:120000});
function clearArchiveLookup(){
 if(archiveLookupTimer!==null)clearTimeout(archiveLookupTimer);
 archiveLookupTimer=null;archiveLookupKey='';archiveLookupRows=[];archiveLookupPending=false;archiveLookupStatus='';
}
function scheduleArchiveSearch(raw){
 const text=String(raw||'').trim(),uid=signedInUser?.uid;
 if(!uid||!text){clearArchiveLookup();return;}
 const key=JSON.stringify([uid,normalizeSearch(text)]);
 if(archiveLookupKey===key)return;
 clearArchiveLookup();archiveLookupKey=key;archiveLookupPending=true;
 const current=()=>signedInUser?.uid===uid&&archiveLookupKey===key;
 const lookup=async()=>{
  archiveLookupTimer=null;
  if(!current())return;
  try{
   const {data}=await searchHistoryCallable({query:text});
   if(!current())return;
   if(!data.ready){
    archiveLookupStatus='Индекс архива создаётся · '+(data.indexedOrders||0)+' заказов';
    archiveLookupTimer=setTimeout(lookup,5000);
   }else{
    archiveLookupRows=data.rows||[];archiveLookupPending=false;archiveLookupStatus='Поиск по всей истории';
   }
  }catch(error){
   if(!current())return;
   archiveLookupPending=false;archiveLookupStatus='Поиск по архиву недоступен · показаны загруженные заказы';
  }
  scheduleRender();
 };
 archiveLookupTimer=setTimeout(lookup,350);
}
// Cache only the rendered fields. In-place edits, live comment counts and
// updated dates must all invalidate a row, including pending local writes.
const orderRowCache=new WeakMap();
function orderRowHtml(o,displayDate,transferred){
 const count=orderCommentCounts.count(o);
 const fields=[o.id,o.number,o.author,o.client,o.status,o.deliveryType,o.paymentType,transferred,
  asDate(displayDate)?.getTime(),o.assemblyInProgress,o.assemblyStartedByName,
  asDate(o.assemblyStartedAt)?.getTime(),count];
 const old=orderRowCache.get(o);
 if(old&&fields.every((value,i)=>value===old.fields[i]))return old.html;
 const html=`<tr data-order="${esc(o.id)}" tabindex="0" role="button" aria-label="Открыть заказ № ${esc(o.number)}" class="order-card-row ${transferred?'transferred-order-row':''}"><td><a class="order-number" href="#" data-open="${esc(o.id)}">№ ${esc(o.number)}</a><span class="client-sub">создал ${esc(o.author||'Кладовщик')}</span></td><td><a class="client-name client-open" href="#" data-open="${esc(o.id)}">${esc(o.client)}</a><span class="client-sub">${fmtDateTime(displayDate)}</span></td><td><button type="button" class="row-open-status" data-open="${esc(o.id)}" title="Открыть заказ">${statusPill(o.status)}</button>${assemblyIndicator(o)}</td><td><button type="button" class="delivery-type-pill" data-open="${esc(o.id)}" title="Открыть карточку заказа"><span class="delivery-type-icon" aria-hidden="true">${o.deliveryType==='pickup'?'♧':o.deliveryType==='post'?'✉':o.deliveryType==='kamyanske'?'⌖':'↗'}</span><span>${o.deliveryType==='pickup'?'Самовывоз':o.deliveryType==='post'?'Доставка почтой':o.deliveryType==='kamyanske'?'Доставка в Камянское':'Доставка по городу'}</span></button></td><td class="order-payment-cell">${esc(orderPaymentLabel(o.paymentType))}</td><td><button type="button" class="row-open-comments" data-open="${esc(o.id)}" title="Комментарии к заказу"><span class="comment-icon">💬</span><span class="entry-count">${count}</span></button></td><td class="time-cell">${fmtDate(displayDate)}</td><td><button class="row-menu" title="Открыть карточку" data-open="${esc(o.id)}">···</button></td></tr>`;
 orderRowCache.set(o,{fields,html});
 return html;
}
function renderOrdersUI(){const search=$('searchInput').value.trim().toLocaleLowerCase('ru');const dateFrom=$('dateFromFilter')?.value||'';const dateTo=$('dateToFilter')?.value||'';const delivery=$('deliveryFilter').value,payment=$('paymentFilter').value,dateField=$('orderDateField').value;
 const filtering=Boolean(search||delivery||payment||dateFrom||dateTo);
 if(search)scheduleArchiveSearch($('searchInput').value);else{clearArchiveLookup();if(signedInUser&&!fullOrderHistoryRequested&&(filtering||ARCHIVE_STATUSES.includes(activeFilter)))queueMicrotask(requestFullOrderHistory);}const historyButton=$('loadFullOrderHistory');if(historyButton){historyButton.hidden=fullOrderHistoryReady;historyButton.disabled=fullOrderHistoryWaiters.size>0;historyButton.textContent=historyButton.disabled?'Загрузка истории…':'Загрузить всю историю';}const indexedIds=new Set(archiveLookupRows.map(o=>o.id));const orderSource=search?[...new Map([...archiveLookupRows,...state.orders].map(o=>[o.id,o])).values()]:state.orders;const searchMatches=prepareOrderSearch(search);
 const candidates=orderSource.filter(order=>(activeFilter==='all'||order.status===activeFilter)&&matchesOrderFields(order,{delivery,payment,dateField,dateFrom,dateTo},orderDisplayDate,localDateKey)&&
   (!search||indexedIds.has(order.id)||searchMatches(order)));
 const orders=sortOrderRows(candidates,{activeFilter,search:'',includeKamyanske:filtering,orderDisplayDate,localDateKey,asDate});
 const emptyFiltered=filtering||activeFilter!=='all';
 $('emptyState').querySelector('b').textContent=dateFrom&&dateTo&&dateFrom>dateTo?'Начало периода позже окончания':search&&archiveLookupPending?'Ищем по истории…':search&&archiveLookupStatus.includes('недоступен')?'Архив пока недоступен':emptyFiltered?'Подходящих заказов нет':'Заказов пока нет';
 $('emptyState').querySelector('span').textContent=search&&archiveLookupPending?'Проверяем индекс всех заказов.':search&&archiveLookupStatus.includes('недоступен')?'Не удалось проверить всю историю. Повторите поиск.':emptyFiltered?'Измените условия поиска или сбросьте фильтры.':'Добавьте номер заказа после сборки.';
 $('emptyAddButton').hidden=emptyFiltered;
 const hasDateFilter=!!(dateFrom||dateTo);$('clearDateButton').hidden=!hasDateFilter;const filteredOrderCount=orders.length;const pageCount=Math.max(1,Math.ceil(filteredOrderCount/ordersPageSize));currentOrdersPage=Math.max(1,Math.min(currentOrdersPage,pageCount));const pageOrders=orders.slice((currentOrdersPage-1)*ordersPageSize,currentOrdersPage*ordersPageSize);visibleCommentOrders.clear();
 if(signedInUser)for(const order of pageOrders)visibleCommentOrders.set(order.id,order);
 orderCommentCounts.sync(signedInUser?pageOrders.map(order=>order.id):[]);const rows=[];let previousDate='',previousSection='';for(const o of pageOrders){const transferred=o.status==='Перенесен';const displayDate=transferred?(o.createdAt||o.transferredAt||o.updatedAt||o.createdAt):orderDisplayDate(o);const day=localDateKey(displayDate);const section=transferred?'transferred':'current';if(section!==previousSection){rows.push(`<tr class="date-separator ${transferred?'transferred-date-separator':'current-date-separator'}"><td colspan="8"><span>${transferred?'Перенесённые заказы · дата создания':'Текущие заказы · по дням'}</span></td></tr>`);previousSection=section;previousDate=''}if(day!==previousDate){rows.push(`<tr class="date-separator"><td colspan="8"><span>${esc(fmtDate(displayDate))}</span></td></tr>`);previousDate=day}rows.push(orderRowHtml(o,displayDate,transferred))}patchOrderRows($('ordersBody'),rows);const empty=orders.length===0;$('emptyState').classList.toggle('visible',empty);$('ordersBody').style.display=empty?'none':'';const statusCounts=Object.create(null);for(const order of state.orders)statusCounts[order.status]=(statusCounts[order.status]||0)+1;$('statTotal').textContent=statusCounts['Собран']||0;$('statCreated').textContent=statusCounts['Создан']||0;$('statPickup').textContent=statusCounts['Ожидает самовывоза']||0;
 const packedButton=$('packedButton');
 if(packedButton)packedButton.hidden=!(state.role==='warehouse'||canManageUsers||isManagerRole());
 for(const card of document.querySelectorAll('.secondary-stats > button[data-stat-key]')){
  const count=statusCounts[card.dataset.statKey]||0;
  card.querySelector('strong').textContent=count;
  card.hidden=count===0;
 }
 const defectCounter=$('statOrderDefects');
 if(defectCounter){
  const count=state.orders.filter(order=>statOrderMatches(order,'order-defects')).length;
  if(defectCounter.textContent!==String(count))defectCounter.textContent=String(count);
  defectCounter.toggleAttribute('data-active',count>0);
 }
 $('listSummary').textContent=`${filteredOrderCount} ${plural(filteredOrderCount,'заказ','заказа','заказов')}${search?' · '+(archiveLookupStatus||(archiveLookupPending?'поиск по всей истории…':'загруженные заказы')):fullOrderHistoryReady?'':fullOrderHistoryWaiters.size?' · история загружается':' · активные и за 30 дней'}`;const pagination=$('ordersPagination');if(pagination){const first=filteredOrderCount?(currentOrdersPage-1)*ordersPageSize+1:0;const last=Math.min(currentOrdersPage*ordersPageSize,filteredOrderCount);pagination.innerHTML=`<button type="button" class="secondary-button" data-orders-page="prev" ${currentOrdersPage<=1?'disabled':''}>← Назад</button><span>Страница ${currentOrdersPage} из ${pageCount} · ${first}–${last} из ${filteredOrderCount}</span><button type="button" class="secondary-button" data-orders-page="next" ${currentOrdersPage>=pageCount?'disabled':''}>Вперёд →</button>`;pagination.hidden=filteredOrderCount<=ordersPageSize;}$('userName').textContent=profileName||roles[state.role];$('userRole').textContent=canManageUsers?`Администратор · ${roles[state.role]}`:roles[state.role];foregroundDataSync.repaint();const versionLabel=document.querySelector('.site-version');if(versionLabel&&signedInUser)void checkBackendVersion(versionLabel,document.querySelector('meta[name="app-version"]')?.content||'');$('today').textContent=todayFormatter.format(new Date());document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.filter===activeFilter));paintNotices()}
function render(){renderOrdersUI();generatorScreen.refreshPermissions();const testsNav=$('testsNavButton');if(testsNav)testsNav.hidden=!canManageUsers;const avatar=$('profileAvatar');if(avatar)avatar.innerHTML=profileAvatarUrl?'<img src="'+esc(profileAvatarUrl)+'" alt="">':'СК';}
function plural(n,a,b,c){n=Math.abs(n)%100;const d=n%10;return n>10&&n<20?c:d>1&&d<5?b:d===1?a:c}
function toast(msg,orderId='',options={}){const t=document.createElement('div');t.className='toast'+(orderId?' toast-clickable':'');t.textContent=msg;if(orderId)t.addEventListener('click',()=>{t.remove();openOrder(orderId)});$('toastStack').append(t);if(!options.persistent)setTimeout(()=>t.remove(),3500);return t}
let activeOrderFormDraft=null;
const orderFormStore=createFormDraftStore({
 getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value),removeItem:key=>localStorage.removeItem(key)
});
function readOrderFormDraft(session){
 const fields={};
 for(const id of session.ids){const el=$(id);if(el)fields[id]={value:el.value,clientId:el.dataset.clientId||''};}
 const rows=$('orderArticlesRows');
 const articles=rows?[...rows.querySelectorAll('.order-article-row')].map(row=>({article:row.querySelector('.order-article-input').value,quantity:row.querySelector('.order-article-qty').value,sourceIndex:Number(row.dataset.sourceIndex??-1)})):null;
 return {fields,articles,baseline:modal.dataset.orderBaseline||'',...(session.sourceConflict?{sourceConflict:true}:{})};
}
// The default empty article row and modal baseline do not constitute a new order.
function hasNewOrderDraftData(value){
 const fields=value?.fields||{};
 const field=id=>String(fields[id]?.value??'').trim();
 return ['orderNumber','clientName','deliveryType','orderPaymentType','orderDeliveryAddress','orderMainComment'].some(id=>field(id))||
  Boolean(field('startStatus')&&field('startStatus')!=='Создан')||
  Boolean(value?.articles?.some(item=>String(item.article??'').trim()||Number(item.quantity)>1));
}
function persistOrderFormDraft(){
 const session=activeOrderFormDraft;
 if(!session||session.uid!==signedInUser?.uid||!session.root.isConnected)return;
 const value=readOrderFormDraft(session);
 try{
  if((session.kind==='new'&&!hasNewOrderDraftData(value))||JSON.stringify(value)===session.initial){orderFormStore.remove(session.uid,session.orderId,session.kind);session.note.textContent='Черновик пуст или не изменён.';if(session.kind==='new')session.wrap.hidden=true;}
  else{orderFormStore.save(session.uid,session.orderId,session.kind,value);if(session.kind==='new')session.wrap.hidden=false;if(!session.conflict)session.note.textContent='Черновик сохранён на этом устройстве.';}
 }catch{if(session.kind==='new')session.wrap.hidden=false;session.note.textContent='Не удалось сохранить черновик. Не закрывайте форму.';}
}
function clearOrderFormDraft(session=activeOrderFormDraft){
 if(!session)return;
 if(activeOrderFormDraft&&activeOrderFormDraft!==session&&activeOrderFormDraft.uid===session.uid&&activeOrderFormDraft.kind===session.kind&&activeOrderFormDraft.orderId===session.orderId)return;
 try{orderFormStore.remove(session.uid,session.orderId,session.kind);}catch{toast('Не удалось удалить черновик с устройства.');}
 if(activeOrderFormDraft===session)activeOrderFormDraft=null;
}
function activateOrderFormDraft(){
 if(!signedInUser)return;
 const root=$('newOrderForm')||$('editOrderInfoForm')||($('modalEyebrow')?.textContent==='СОСТАВ ЗАКАЗА'?$('orderArticlesRows'):null);
 if(!root)return;
 const kind=root.id==='newOrderForm'?'new':root.id==='editOrderInfoForm'?'info':'articles';
 const ids=kind==='new'?['orderNumber','clientName','deliveryType','orderPaymentType','orderDeliveryAddress','orderMainComment','startStatus']:kind==='info'?['editOrderNumber','editClientName','editDeliveryType','orderPaymentType','orderDeliveryAddress','orderMainComment']:[];
 const note=document.createElement('p');note.className='field-hint draft-status';note.setAttribute('role','status');note.textContent='Изменения сохраняются как черновик на устройстве.';
 const discard=document.createElement('button');discard.type='button';discard.className='small-button';discard.textContent='Сбросить черновик';
 const wrap=document.createElement('div');wrap.className='order-draft-banner';wrap.hidden=kind==='new';wrap.append(note,discard);$('modalBody').prepend(wrap);
 const session={root,kind,ids,uid:signedInUser.uid,orderId:kind==='new'?'':String(selectedId||''),note,wrap,conflict:false};
 activeOrderFormDraft=session;session.initial=JSON.stringify(readOrderFormDraft(session));
 discard.addEventListener('click',()=>{
  if(activeOrderFormDraft!==session||!confirm('Удалить несохранённые изменения этой формы?'))return;
  clearOrderFormDraft(session);
  if(kind==='new')openNewOrder();else if(kind==='info')editOrderInfo();else editArticles();
 });
 try{
  const saved=orderFormStore.load(session.uid,session.orderId,kind);if(!saved)return;
  if(kind==='new'&&!hasNewOrderDraftData(saved)){orderFormStore.remove(session.uid,session.orderId,kind);return;}
  wrap.hidden=false;
  for(const id of ids){const el=$(id),field=saved.fields?.[id];if(!el||!field)continue;
   if(el.tagName==='SELECT'&&![...el.options].some(option=>option.value===field.value))continue;
   el.value=String(field.value??'');if(field.clientId)el.dataset.clientId=String(field.clientId);else delete el.dataset.clientId;
  }
  if(Array.isArray(saved.articles)&&$('orderArticlesRows')){
   $('orderArticlesRows').innerHTML=saved.articles.map(item=>articleRowHtml(item,item.sourceIndex)).join('');
   [...$('orderArticlesRows').querySelectorAll('.order-article-row')].forEach((row,index)=>{row.querySelector('.order-article-qty').value=String(saved.articles[index].quantity??'');});
  }
  if(kind!=='new'&&saved.baseline&&saved.baseline!==modal.dataset.orderBaseline){
   session.conflict=true;modal.dataset.orderBaseline=saved.baseline;
  }
  if(kind==='articles'&&(saved.sourceConflict||saved.articles?.some(item=>!Number.isInteger(item.sourceIndex)))){session.sourceConflict=true;session.conflict=true;}
  note.textContent=session.conflict?'Черновик восстановлен, но заказ изменился. Скопируйте нужные изменения и сбросьте черновик перед повторным редактированием.':'Восстановлен черновик с этого устройства.';
 }catch{wrap.hidden=false;note.textContent='Хранилище черновиков недоступно.';}
}
for(const event of ['input','change'])document.addEventListener(event,()=>{if(activeOrderFormDraft)queueMicrotask(persistOrderFormDraft);});
document.addEventListener('click',()=>{if(activeOrderFormDraft)queueMicrotask(persistOrderFormDraft);});
window.addEventListener('pagehide',persistOrderFormDraft);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')persistOrderFormDraft();});
let activeEntryDraft=null;
const restoredDraftFiles=new WeakMap();
function filesForInput(input){return input?.files?.length?[...input.files]:restoredDraftFiles.get(input)||[];}
function entryDraftNotice(message,error=false){
 const form=$('entryForm');if(!form)return;
 let note=form.querySelector('[data-draft-status]');
 if(!note){note=document.createElement('p');note.dataset.draftStatus='';note.className='field-hint draft-status';note.setAttribute('role','status');form.prepend(note);}
 note.textContent=message;note.classList.toggle('save-error',error);
}
function captureEntryDraft(session=activeEntryDraft){
 if(!session||!session.form.isConnected)return null;
 if(session.kind==='defect')return {kind:'defect',rows:[...session.form.querySelectorAll('[data-defect-draft]')].map(row=>{
  const value=row.querySelector('[data-defect-position]').value,index=value===''?-1:Number(value),line=session.articles?.[index];
  return {id:row.dataset.entryId,createdAt:row.dataset.createdAt,index,article:line?.article||'',quantity:line?.quantity,text:row.querySelector('[data-defect-text]').value,type:row.querySelector('[data-defect-type]')?.value||'',files:filesForInput(row.querySelector('[data-defect-photos]'))};
 })};
 return {kind:'comment',id:modal.dataset.entryDraftId,createdAt:modal.dataset.entryDraftCreatedAt,text:$('entryText')?.value||'',important:$('entryImportant')?.checked===true,mentions:modal.dataset.entryMentionSelections||'[]',files:filesForInput($('entryPhotos'))};
}
function persistOpenEntryDraft(){
 const session=activeEntryDraft,value=captureEntryDraft(session);if(!session||!value)return;
 const empty=value.kind==='defect'?value.rows.every(row=>!row.text.trim()&&!row.type&&!row.files.length):!value.text.trim()&&!value.files.length;
 const operation=empty?drafts.remove(session.key):drafts.put(session.key,value);
 void operation.then(()=>{if(activeEntryDraft===session)entryDraftNotice(empty?'Черновик пуст.':session.kind==='defect'?'Черновик сохранён на устройстве.':'Черновик сохранён на этом устройстве, включая выбранные фото.');}).catch(()=>{if(activeEntryDraft===session)entryDraftNotice('Не удалось сохранить черновик на устройстве. Не закрывайте форму до отправки.',true);});
}
function restoreDraftFiles(input,files=[]){
 if(!input||!files.length)return;
 warmPhotoFiles(files);
 restoredDraftFiles.set(input,files);
 try{const transfer=new DataTransfer();files.forEach(file=>transfer.items.add(file));input.files=transfer.files;}catch{}
 if(input.hasAttribute?.('data-defect-photos')){defectPhotoTools(input);return;}
 const note=document.createElement('small');note.className='field-hint restored-photos';
 note.append(document.createTextNode('Фото в черновике: '+files.map(file=>file.name||'Фото').join(', ')+' '));
 const remove=document.createElement('button');remove.type='button';remove.className='small-button';remove.textContent='Убрать фото';remove.addEventListener('click',()=>{input.value='';restoredDraftFiles.delete(input);note.remove();if(activeEntryDraft)activeEntryDraft.changed=true;persistOpenEntryDraft();});
 note.append(remove);input.insertAdjacentElement('afterend',note);
}
async function activateEntryDraft(kind,replyId='',preferredIndex=-1){
 const form=$('entryForm');if(!signedInUser||!selectedId||!form)return;
 const session={form,kind,orderId:selectedId,articles:normalizeArticles(state.orders.find(order=>order.id===selectedId)?.articles||[]),key:draftKey(signedInUser.uid,selectedId,kind,replyId),changed:false};
 activeEntryDraft=session;
 entryDraftNotice(kind==='defect'?'Текст и фото сохраняются на устройстве.':'Текст и выбранные фото сохраняются в черновик на этом устройстве.');
 try{
  const saved=await drafts.get(session.key);if(!saved||activeEntryDraft!==session||session.changed||!form.isConnected)return;
  if(kind==='defect'){
   const order=state.orders.find(o=>o.id===session.orderId),list=$('defectDraftList');if(!order||!list)return;
   if(!saved.rows?.length)return;
   list.innerHTML='';
   for(const row of saved.rows){
    list.insertAdjacentHTML('beforeend',defectDraftHtml(order,row.index));const node=list.lastElementChild,select=node.querySelector('[data-defect-position]');
    node.dataset.entryId=row.id||crypto.randomUUID();node.dataset.createdAt=row.createdAt||isoNow();
    if([...select.options].some(opt=>opt.value===String(row.index))&&order.articles?.[row.index]?.article===row.article&&Number(order.articles?.[row.index]?.quantity)===Number(row.quantity))select.value=String(row.index);
    else{const option=new Option('Состав изменился — выберите позицию','',true,true);select.prepend(option);select.value='';}
    node.querySelector('[data-defect-text]').value=row.text||'';node.querySelector('[data-defect-type]').value=row.type||'';restoreDraftFiles(node.querySelector('[data-defect-photos]'),row.files);
   }
   if(preferredIndex>=0&&order.articles?.[preferredIndex]&&!isArticleRemovedByDefect(order,preferredIndex,order.articles[preferredIndex])&&!Array.from(list.querySelectorAll('[data-defect-position]')).some(select=>select.value===String(preferredIndex)))list.insertAdjacentHTML('beforeend',defectDraftHtml(order,preferredIndex));
   const rows=[...list.querySelectorAll('[data-defect-draft]')];
   focusDefectDraft(rows.find(row=>row.querySelector('[data-defect-position]').value===String(preferredIndex))||rows[0]);
  }else{
   $('entryText').value=saved.text||'';if($('entryImportant'))$('entryImportant').checked=saved.important===true;
   modal.dataset.entryDraftId=saved.id||crypto.randomUUID();modal.dataset.entryDraftCreatedAt=saved.createdAt||isoNow();modal.dataset.entryMentionSelections=saved.mentions||'[]';
   restoreDraftFiles($('entryPhotos'),saved.files);renderEntryMentionSelections();
  }
  entryDraftNotice('Восстановлен черновик с этого устройства. Проверьте текст, позиции и фото перед отправкой.');
 }catch{if(activeEntryDraft===session)entryDraftNotice('Хранилище черновиков недоступно. Не закрывайте форму до отправки.',true);}
}
async function clearSubmittedDraft(session){
 if(!session)return;
 if(activeEntryDraft&&activeEntryDraft!==session&&activeEntryDraft.key===session.key)return;
 if(activeEntryDraft===session)activeEntryDraft=null;
 try{await drafts.remove(session.key);}catch{toast('Запись сохранена, но черновик не удалось удалить с устройства.');}
}
function startModalSave(action){
 const alias={'set-status:Собран':'set-assembled','set-status:Создан':'set-created','set-status:Отгружен кладовщиком':'set-shipped','set-status:Отгружен менеджером':'set-manager-shipped','set-status:Ожидает самовывоза':'set-pickup-waiting','set-status:Клиент забрал самовывозом':'set-pickup-done','set-status:Перенесен':'set-transferred','set-status:На согласовании':'set-approval','set-status:Одобрен на отгрузку клиенту':'confirm-approve','set-status:Отменён':'confirm-cancel'}[action];
 const panel=$('modalFoot'),submit=modal.querySelector('[data-action="'+action+'"]')||(alias?modal.querySelector('[data-action="'+alias+'"]'):null);
 if(submit?.disabled)return null;
 const original=submit?.textContent||'Сохранить',baseline=modal.dataset.orderBaseline;
 let note=panel.querySelector('[data-save-status]');if(!note){note=document.createElement('p');note.dataset.saveStatus='';note.setAttribute('role','status');panel.append(note);}
 const set=(status,text)=>{if(!note.isConnected)return;note.className='save-feedback save-'+status;note.textContent=text;};
 if(submit){submit.disabled=true;submit.textContent='Сохраняется…';}
 const controls=[...$('modalBody').querySelectorAll('input,textarea,select')].map(node=>[node,node.disabled]);controls.forEach(([node])=>node.disabled=true);
 set('pending','Сохраняется на сервере…');let failed=false;
 return {isCurrent:()=>note.isConnected&&!modal.hidden,baseline:baseline?JSON.parse(baseline):null,status(message){set('pending',message);},success(){set('success','Сохранено на сервере.');},fail(error){failed=true;set('error',(error?.code==='order-conflict'?error.message:'Не сохранено. '+(error?.message||'Проверьте подключение и повторите отправку.')));},finish(){controls.forEach(([node,disabled])=>node.disabled=disabled);if(submit){submit.disabled=false;submit.textContent=failed?'Повторить сохранение':original;}}};
}
function applyCommittedOrder(orderId,patch={},entry=null){
 const latest=state.orders.find(order=>order.id===orderId);if(!latest)return null;
 Object.assign(latest,patch);
 if(entry){const byId=new Map((latest.entries||[]).map(item=>[item.id,item]));byId.set(entry.id,entry);latest.entries=[...byId.values()];}
 serverCache.set(orderId,{...latest,articles:(latest.articles||[]).map(line=>({...line})),entries:(latest.entries||[]).map(item=>({...item}))});saveOrdersCache();return latest;
}
async function commitOrderEdit(order,expected,patch,entry){
 await runTransaction(db,async transaction=>{
  const ref=doc(db,'orders',order.id),snap=await transaction.get(ref);
  if(!snap.exists())throw new Error('Заказ удалён или недоступен.');
  if(!canEditOrder(snap.data()))throw new Error('Заказ уже отгружен или выдан клиенту.');
  assertOrderUnchanged(expected,snap.data());
  transaction.update(ref,patch);if(entry)transaction.set(doc(db,'orders',order.id,'entries',entry.id),entryToCloud(entry));
 });
 applyCommittedOrder(order.id,patch,entry);
}

async function commitArticleEdit(order,expected,edited,patch,entry){
 // Fetch references before the transaction, then reread each document inside it.
 // New defects also update the parent order, which the baseline check protects.
 const defects=await getDocsFromServer(query(collection(db,'orders',order.id,'entries'),where('kind','==','defect')));
 const changed=await runTransaction(db,async transaction=>{
  const ref=doc(db,'orders',order.id),snap=await transaction.get(ref);
  if(!snap.exists())throw new Error('Заказ удалён или недоступен.');
  if(!canEditOrder(snap.data()))throw new Error('Заказ уже отгружен или выдан клиенту.');
  assertOrderUnchanged(expected,snap.data());
  const snapshots=await Promise.all(defects.docs.map(item=>transaction.get(item.ref)));
  const updates=[];
  for(const item of snapshots){
   if(!item.exists())continue;
   const data=item.data(),articleIndex=remapDefectIndex(data,snap.data().articles||[],edited);
   if(articleIndex!==null)updates.push({ref:item.ref,id:item.id,data,articleIndex});
  }
  transaction.update(ref,patch);
  for(const item of updates)transaction.update(item.ref,{articleIndex:item.articleIndex});
  transaction.set(doc(db,'orders',order.id,'entries',entry.id),entryToCloud(entry));
  return updates;
 });
 applyCommittedOrder(order.id,patch,entry);
 for(const item of changed)applyCommittedOrder(order.id,{},entryFromCloud(item.id,{...item.data,articleIndex:item.articleIndex}));
}

let modalHistoryEntry=false;
let orderReturnModalSnapshot=null;
function showModal(title,body,buttons=[],eyebrow='КАРТОЧКА ЗАКАЗА',{replaceSidebar=false}={}){
  modal.stopLibrary?.();modal.stopPacked?.();
  generatorScreen.close();
  openStaffPanel(false);
  directChatOpenRequest++;
  directChatUnsubscribe?.();directChatUnsubscribe=null;
  if(photoSharing.isOpen())photoSharing.close();
  persistOrderFormDraft();activeOrderFormDraft=null;
  persistOpenEntryDraft();activeEntryDraft=null;
  const editingOrder=state.orders.find(order=>order.id===selectedId);
  if(editingOrder)modal.dataset.orderBaseline=JSON.stringify(orderEditSnapshot(editingOrder));else delete modal.dataset.orderBaseline;
  const wasOpen=!modal.hidden;
  delete modal.dataset.orderDetail;
  modal.querySelectorAll('.modal-head [data-order-card-header]').forEach(node=>node.remove());
  $('modalTitle').textContent=title;
  $('modalEyebrow').textContent=eyebrow;
  $('modalBody').innerHTML=body;
  const management=$('orderCardManagement'),cardStatus=$('modalBody').querySelector('.order-card-status');
  if(management&&cardStatus){
    const head=modal.querySelector('.modal-head');
    management.dataset.orderCardHeader='';
    cardStatus.dataset.orderCardHeader='';
    $('modalTitle').after(cardStatus);
    head.insertBefore(management,head.querySelector('.close-button'));
  }
  const dialog=modal.querySelector('.modal');dialog?.classList.toggle('chat-dialog',!!$('modalBody').querySelector('.chat-composer'));dialog?.classList.toggle('direct-chat-dialog',!!$('directChatForm'));
  decorateDefectPhotoActions($('modalBody'),isAndroidWarehouse());
  decoratePhotoSharing($('modalBody'));
  $('modalFoot').innerHTML=buttons.join('');
  modal.hidden=false;
  activateOrderFormDraft();
  document.body.classList.add('overlay-window-open');
  document.body.style.overflow='hidden';
  // Every modal gets one browser-history entry. Opening another modal while
  // one is already open keeps the same entry, so Back still closes the UI.
  if(!wasOpen&&!modalHistoryEntry){
    if(replaceSidebar)history.replaceState({modal:true},'',location.pathname+location.search);
    else history.pushState({modal:true},'',location.href);
    modalHistoryEntry=true;
  }
}
function closeModal(fromPop=false){
  modal.stopLibrary?.();modal.stopPacked?.();
  delete modal.defectReview;
  clearStaffTemporaryPassword();
  generatorScreen.close();
  directChatOpenRequest++;
  persistOrderFormDraft();activeOrderFormDraft=null;
  persistOpenEntryDraft();activeEntryDraft=null;
  chatUnsubscribe?.();
  chatUnsubscribe=null;
  directChatUnsubscribe?.();directChatUnsubscribe=null;
  if(modal.hidden)return;
  modal.querySelectorAll('.modal-head [data-order-card-header]').forEach(node=>node.remove());
  if(orderReturnModalSnapshot){
    if(selectedId){entryUnsubscribes.get(selectedId)?.();entryUnsubscribes.delete(selectedId);}
    selectedId=null;
    const previous=orderReturnModalSnapshot;
    orderReturnModalSnapshot=null;
    $('modalTitle').textContent=previous.title;
    $('modalEyebrow').textContent=previous.eyebrow;
    $('modalBody').innerHTML=previous.body;
    $('modalFoot').innerHTML=previous.foot;
    modal.hidden=false;
    document.body.classList.add('overlay-window-open');
    document.body.style.overflow='hidden';
    // Status summaries are snapshots of a filtered order list. Rebuild them
    // from the latest state after returning from an order, otherwise the card
    // whose status changed remains visible until the modal is reopened.
    const statListKey=Object.keys(statOrderConfig).find(key=>statOrderConfig[key].title===previous.title);
    if(statListKey)openStatOrders(statListKey);
    if(previous.defectList&&$('damageQueue')){
      const input=$('damageQueue').querySelector('input');
      input.value=previous.defectList.query;input.dispatchEvent(new Event('input'));
      $('modalBody').scrollTop=previous.defectList.scroll;
    }
    if(previous.title==='Уведомления'){showNotifications();if($('notificationSearch'))$('notificationSearch').value=previous.noticeSearch||'';if($('notificationFilter'))$('notificationFilter').value=previous.noticeFilter||'';$('notificationSearch')?.dispatchEvent(new Event('input'));}
    // A hardware/gesture Back consumes the current history entry. Restore an
    // entry for the list so the next Back closes the list, not the whole app.
    if(fromPop){
      history.pushState({modal:true},'',location.href);
      modalHistoryEntry=true;
    }
    if(previous.title==='Движение товара'&&articleMovementOwner===signedInUser?.uid)openArticleMovement(articleMovementQuery,articleMovementArchive);
    if(previous.directChatPeer)void openDirectChat(previous.directChatPeer,previous.directChatThreadId||'');
    return;
  }
  if(selectedId){entryUnsubscribes.get(selectedId)?.();entryUnsubscribes.delete(selectedId);}
  selectedId=null;
  modal.hidden=true;
  document.body.classList.remove('overlay-window-open');
  document.body.style.overflow='';
  if(modalHistoryEntry){
    modalHistoryEntry=false;
    if(!fromPop)history.back();
  }
}
function button(label,action,cls='small-button'){return `<button class="${cls}" data-action="${action}">${label}</button>`}
function articleRowHtml(item={article:'',quantity:1,collected:false},sourceIndex=-1){return `<div class="order-article-row" data-source-index="${Number.isInteger(sourceIndex)?sourceIndex:-1}"><input class="order-article-input" value="${esc(item.article||'')}" placeholder="Артикул" autocomplete="off"><div class="article-suggestions" hidden></div><input class="order-article-qty" type="number" min="1" step="1" value="${Math.max(1,Number(item.quantity)||1)}" aria-label="Количество"><button type="button" class="small-button danger article-remove" data-action="remove-order-article" title="Удалить">×</button></div>`}
function articlesEditorHtml(items=[]){return `<div class="article-editor" id="orderArticlesEditor"><div class="article-editor-head"><span>Артикул</span><span>Количество</span><span></span></div><div id="orderArticlesRows">${items.map((item,index)=>articleRowHtml(item,index)).join('')}</div><button type="button" class="secondary-button article-add" data-action="add-order-article">＋ Добавить артикул</button></div>`}
function readArticles({withSourceIndex=false}={}){return [...document.querySelectorAll('#orderArticlesRows .order-article-row')].map(row=>({article:row.querySelector('.order-article-input')?.value.trim()||'',quantity:Math.max(1,Number(row.querySelector('.order-article-qty')?.value)||1),...(withSourceIndex?{sourceIndex:Number(row.dataset.sourceIndex??-1)}:{})})).filter(x=>x.article)}
function normalizeArticles(items=[]){return items.map(x=>({article:String(x.article||'').trim(),quantity:Math.max(1,Number(x.quantity)||1),collected:x.collected===true,shipmentChecked:x.shipmentChecked===true})).filter(x=>x.article)}
const hasPendingDefect=o=>Array.isArray(o?.entries)&&o.entries.some(e=>e.kind==='defect'&&!e.decision);
function articlesEqual(a=[],b=[]){return JSON.stringify(normalizeArticles(a).map(x=>({article:x.article,quantity:x.quantity})))===JSON.stringify(normalizeArticles(b).map(x=>({article:x.article,quantity:x.quantity})))}
function articlesContentEqual(a=[],b=[]){return JSON.stringify((a||[]).map(x=>({article:String(x.article||'').trim(),quantity:Math.max(1,Number(x.quantity)||1)})).filter(x=>x.article))===JSON.stringify((b||[]).map(x=>({article:String(x.article||'').trim(),quantity:Math.max(1,Number(x.quantity)||1)})).filter(x=>x.article))}
function parseOrderClipboardText(raw,onFailure){return parseTrustedOrderClipboard(raw,onFailure);}
function existingOrderNumber(value){
 const key=String(value??'').trim().toLocaleLowerCase('ru');
 return key?state.orders.find(order=>String(order.number??'').trim().toLocaleLowerCase('ru')===key):null;
}
function showNewOrderDuplicate(value){
 const banner=$('wizardDuplicateWarning'),title=$('wizardDuplicateTitle');
 if(!banner||!title)return;
 if(value){
  const message='Заказ № '+String(value).trim()+' уже существует';
  if(title.textContent!==message)title.textContent=message;
  banner.hidden=false;
 }else{banner.hidden=true;}
}

function showNewOrderIssue(title='',detail='',kind='error',code=''){
 const banner=$('wizardIssue'),heading=$('wizardIssueTitle'),body=$('wizardIssueDetail'),technical=$('wizardIssueCode');
 if(!banner||!heading||!body||!technical)return;
 if(!title){banner.hidden=true;return;}
 if(heading.textContent!==title)heading.textContent=title;
 if(body.textContent!==detail)body.textContent=detail;
 if(technical.textContent!==code)technical.textContent=code;
 technical.hidden=!code;if(banner.dataset.kind!==kind)banner.dataset.kind=kind;if(banner.hidden)banner.hidden=false;
}
function newOrderImportDetail(code){
 return ({
  empty:'Буфер обмена пуст. Скопируйте накладную из 1С и попробуйте ещё раз.',
  size:'Документ слишком большой для импорта.',
  format:'Не удалось прочитать структуру таблицы.',
  heading:'Не найден заголовок накладной с корректным номером заказа.',
  client:'Не найден покупатель (или поставщик для приходной накладной).',
  columns:'Не найдены колонки с артикулом и количеством.',
  quantity:'В одной из строк не удалось определить количество товара.',
  article:'В одной из строк отсутствует или не распознан артикул.',
  'article-limit':'В заказе больше 500 товарных позиций.',
  'no-articles':'В накладной не найдено товарных позиций.',
  'flat-table':'Не удалось распознать строки товаров, количество, цены или итог таблицы.'
 })[code]||'Не удалось распознать структуру накладной.';
}
function newOrderSaveIssue(error){
 const raw=String(error?.code||'');
 const code=/^[a-z0-9_/-]{1,80}$/i.test(raw)?raw.replace(/^.*?\//,''):'';
 const issues={
  'permission-denied':['Сервер отказал в сохранении','Проверьте права своей учётной записи. Если ошибка повторится, сообщите администратору код ниже.'],
  unauthenticated:['Сеанс завершён','Войдите в систему снова и повторите создание заказа.'],
  unavailable:['Сервер недоступен','Проверьте интернет и повторите сохранение в этой же форме.'],
  'deadline-exceeded':['Сервер не подтвердил сохранение вовремя','Проверьте связь и повторите сохранение в этой же форме.'],
  'resource-exhausted':['Сервер не может обработать запрос','Повторите сохранение позже. Если ошибка повторится, сообщите администратору.'],
  'invalid-argument':['Сервер отклонил данные заказа','Проверьте заполненные поля и позиции. Если ошибка повторится, сообщите администратору.'],
  'failed-precondition':['Не выполнено условие сохранения','Обновите приложение и проверьте данные заказа. Если ошибка повторится, сообщите администратору.'],
  'already-exists':['Сервер сообщил о конфликте данных','Проверьте список заказов перед повторным сохранением.'],
  aborted:['Сохранение прервано сервером','Повторите сохранение в этой же форме.'],
 };
 const [title,detail]=issues[code]||['Не удалось подтвердить создание заказа','Проверьте подключение и список заказов. Повторите сохранение в этой же форме; если ошибка повторится, сообщите администратору.'];
 return {title,detail:detail+' Введённые данные остаются в форме.',code:code?'Код: '+code:'Код: order-save-unconfirmed'};
}

function canQuickShipOrder(order){
 return !!order&&(state.role==='warehouse'||canManageUsers||isManagerRole())&&!isShipmentLocked(order)&&!hasPendingDefect(order)
  &&!['Отгружен кладовщиком','Отгружен менеджером','Клиент забрал самовывозом','Отменён','Возврат'].includes(order.status)
  &&canTransitionOrderStatus({role:state.role,isAdmin:canManageUsers,currentStatus:order.status,nextStatus:isManagerRole()?'Отгружен менеджером':'Отгружен кладовщиком'});
}
function orderDeliveryFields(order){
  const {paymentType,deliveryAddress,mainComment}=storedOrderDeliveryDetails(order);
  const selected=order?(paymentType||'unknown'):'';
  const paymentOptions=Object.entries(orderPaymentLabels).map(([value,label])=>`<option value="${value}"${value===selected?' selected':''}>${label}</option>`).join('');
  return `<div class="field"><label for="orderPaymentType">Способ оплаты *</label><select id="orderPaymentType" required><option value="" disabled${selected?'':' selected'}>Выберите способ оплаты</option>${paymentOptions}</select></div>
    <div class="field"><label for="orderDeliveryAddress">Адрес доставки (необязательно)</label><input id="orderDeliveryAddress" autocomplete="off" maxlength="${deliveryAddressLimit}" value="${esc(deliveryAddress)}" placeholder="Например, ул. Центральная, 12, вход со двора"></div>
    <div class="field"><label for="orderMainComment">Основной комментарий к заказу</label><textarea id="orderMainComment" maxlength="${mainCommentLimit}" placeholder="Например, позвонить перед приездом">${esc(mainComment)}</textarea><span class="field-hint">Попадёт в лист водителя.</span></div>`;
}
function readOrderDeliveryFields(){
  const payment=$('orderPaymentType'),paymentType=payment.value;
  if(!isOrderPaymentType(paymentType)){payment.focus();payment.reportValidity();toast('Выберите способ оплаты или «Неизвестно».');return null;}
  const deliveryAddress=$('orderDeliveryAddress').value.trim(),mainComment=$('orderMainComment').value.trim();
  if(deliveryAddress.length>deliveryAddressLimit||mainComment.length>mainCommentLimit){toast('Сократите адрес доставки или основной комментарий.');return null;}
  return {paymentType,deliveryAddress,mainComment};
}
function openNewOrder({autoImport=true}={}){
  loadProductsCatalog();
  if(!signedInUser){showModal('Создание заказа недоступно','<div class="order-create-access-error" role="alert"><strong>Сеанс завершён</strong><p>Войдите в систему, чтобы создать заказ.</p></div>',[button('Закрыть','close')]);return;}
  if(!['warehouse','manager','chief_accountant','accountant'].includes(state.role)&&!canManageUsers){
    showModal('Создание заказа недоступно','<div class="order-create-access-error" role="alert"><strong>Недостаточно прав для создания заказа</strong><p>Создавать карточки могут кладовщик, менеджер, бухгалтер или администратор. Обратитесь к администратору, если у вас должны быть эти права.</p></div>',[button('Закрыть','close')]);return;
  }
  const managerCreate=isManagerRole()&&!canManageUsers;
  const statusOptions=managerCreate?'<option value="Создан">Создан</option><option>Под вопросом</option><option>Камянское</option>':'<option value="Создан">Создан</option><option>Собран</option><option>Под вопросом</option><option>Камянское</option>';
  const statusHint=managerCreate?'Кладовщик позже отметит заказ как «Собран».':'Можно сразу указать «Собран», если заказ уже собран.';
  const choice=(key,label,icon)=>`<button type="button" class="order-wizard-choice" data-wizard-choice="${key}" aria-pressed="false"><span class="order-wizard-choice-icon" aria-hidden="true">${icon}</span><span>${esc(label)}</span><span class="order-wizard-check" aria-hidden="true">✓</span></button>`;
  const lineIcon=paths=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  const deliveryChoices=[
    ['city','По городу',lineIcon('<path d="M3 5h12v13H3zM15 10h4l3 4v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>')],
    ['post','Почтой',lineIcon('<path d="M3 7l9-4 9 4v10l-9 4-9-4V7zM3 7l9 4 9-4M12 11v10M7.5 5l9 4"/>')],
    ['pickup','Самовывоз',lineIcon('<path d="M3 10l9-7 9 7v10H3zM8 20v-7h8v7"/>')],
    ['kamyanske','Камянское',lineIcon('<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>')]
  ].map(x=>choice(...x)).join('');
  const paymentChoices=Object.entries(orderPaymentLabels).map(([id,label])=>choice(id,label,({on_delivery:'↔',bank_transfer:'▤',deferred:'◷',cashless:'▣',unknown:'?'})[id])).join('');
  const body=`<form id="newOrderForm" class="order-wizard" novalidate>
    <div class="order-wizard-progress" aria-label="Этапы создания заказа">${['Заказ','Доставка','Оплата','Проверка'].map((title,i)=>`<div data-wizard-progress="${i+1}"><span></span><b>${i+1}. ${title}</b></div>`).join('')}</div>
    <div id="wizardDuplicateWarning" class="wizard-duplicate-warning" role="alert" hidden><span class="wizard-duplicate-icon" aria-hidden="true">!</span><div><strong id="wizardDuplicateTitle"></strong><p>Создать второй заказ с таким номером нельзя. Скопируйте новую накладную или измените номер.</p></div></div>
    <div id="wizardIssue" class="wizard-duplicate-warning" role="alert" hidden><span class="wizard-duplicate-icon" aria-hidden="true">!</span><div><strong id="wizardIssueTitle"></strong><p id="wizardIssueDetail"></p><p id="wizardIssueCode" hidden></p></div></div>
    <section data-wizard-step="1" aria-label="Данные заказа">
      <div class="order-wizard-import" id="wizardImportBox">
        <div class="wizard-countdown" id="wizardCountdown" aria-hidden="true"><span id="wizardCountdownValue">5</span></div>
        <h3 id="wizardImportTitle">Ожидаем накладную из 1С</h3>
        <p id="wizardImportStatus" role="status">Скопируйте заказ в 1С. Мы автоматически распознаем номер, клиента и позиции.</p>
        <small id="wizardImportTimerText">Проверка буфера обмена…</small>
        <button type="button" id="wizardRetryClipboard" class="small-button primary-soft">Вставить из буфера</button>
        <div id="wizardPasteFallback">
          <label for="wizardPasteText">Или вставьте накладную вручную (Ctrl+V).</label>
          <textarea id="wizardPasteText" rows="2" autocomplete="off" placeholder="Нажмите и вставьте текст из 1С"></textarea>
        </div>
      </div>
      <div class="order-wizard-summary" id="wizardOrderPreview" hidden></div>
      <button type="button" id="wizardRestartImport" class="small-button primary-soft" hidden>↻ Начать новый заказ из 1С</button>
      <details id="wizardManual" class="order-wizard-manual">
        <summary><span aria-hidden="true">✎</span><b id="wizardManualLabel">Ручное заполнение</b></summary>
        <div class="order-wizard-manual-fields">
          <div class="form-grid"><div class="field"><label for="orderNumber">Номер заказа *</label><input id="orderNumber" required placeholder="Например, ЗК-18472" autocomplete="off"></div><div class="field client-suggestion-wrap"><label for="clientName">Имя клиента *</label><input id="clientName" required placeholder="Имя или название компании" autocomplete="off"><div id="clientNameSuggestions" class="chat-mention-suggestions client-suggestions" hidden></div></div></div>
          <div class="field"><label>Артикулы заказа</label>${articlesEditorHtml([{article:'',quantity:1}])}<span class="field-hint">Укажите артикулы и количество.</span></div>
        </div>
      </details>
    </section>
    <section data-wizard-step="2" hidden aria-label="Доставка">
      <h3>Как клиент получит заказ?</h3><p class="wizard-step-hint">Выберите способ доставки.</p>
      <div class="field" id="deliveryTypeField"><select id="deliveryType" required hidden aria-label="Вид доставки"><option value="" selected disabled>Выберите способ доставки</option>${Object.entries(orderDeliveryLabels).map(([id,label])=>`<option value="${id}">${esc(label)}</option>`).join('')}</select><div class="order-wizard-choices" data-wizard-select="deliveryType" aria-label="Вид доставки">${deliveryChoices}</div><div id="deliveryTypeError" class="delivery-required-error" role="alert" hidden>Укажите способ доставки.</div></div>
      <div class="field"><label for="orderDeliveryAddress">Адрес доставки (необязательно)</label><input id="orderDeliveryAddress" autocomplete="off" maxlength="${deliveryAddressLimit}" placeholder="Улица, дом, отделение"></div>
    </section>
    <section data-wizard-step="3" hidden aria-label="Оплата и примечания">
      <h3>Оплата и примечания</h3><p class="wizard-step-hint">Выберите способ оплаты.</p>
      <select id="orderPaymentType" required hidden aria-label="Способ оплаты"><option value="" disabled selected>Выберите способ оплаты</option>${Object.entries(orderPaymentLabels).map(([id,label])=>`<option value="${id}">${esc(label)}</option>`).join('')}</select>
      <div class="order-wizard-choices order-wizard-payments" data-wizard-select="orderPaymentType" aria-label="Способ оплаты">${paymentChoices}</div>
      <div class="field"><label for="orderMainComment">Комментарий к заказу (необязательно)</label><textarea id="orderMainComment" maxlength="${mainCommentLimit}" placeholder="Например, позвонить перед приездом"></textarea><span class="field-hint">Попадёт в лист водителя.</span></div>
      <div class="field"><label for="startStatus">Начальный статус</label><select id="startStatus">${statusOptions}</select><span class="field-hint">${statusHint}</span></div>
    </section>
    <section data-wizard-step="4" hidden aria-label="Проверка">
      <h3>Всё готово к созданию</h3><p class="wizard-step-hint">Проверьте данные перед сохранением.</p>
      <div class="order-wizard-review" id="wizardReview"></div>
    </section>
  </form>`;
  showModal('Новый заказ',body,[button('Отмена','close'),'<button type="button" id="wizardBack" class="small-button" hidden>← Назад</button>','<button type="button" id="wizardNext" class="primary-button">Далее · Доставка →</button>','<button type="button" data-action="create-order" class="primary-button" hidden>✓ Создать заказ</button>'],'СОЗДАНИЕ ЗАКАЗА');
  wireNewOrderWizard({autoImport});
}

async function readNewOrderClipboard(){
  if(typeof window.warehouseDesktop?.readOrderClipboard==='function')return await window.warehouseDesktop.readOrderClipboard();
  // Older Electron builds cannot grant this browser API. Don't ask Chromium
  // for a permission the desktop shell deliberately denies.
  if(window.warehouseDesktop?.isDesktopApp||/Electron\//i.test(navigator.userAgent))throw new Error('desktop clipboard update required');
  const bridge=window.WarehouseOrderClipboard;
  if(bridge?.postMessage){
    return await new Promise((resolve,reject)=>{
      const id=crypto.randomUUID();
      const cleanup=()=>{clearTimeout(timeout);if(bridge.onmessage===onMessage)bridge.onmessage=null;};
      const onMessage=event=>{
        try{
          const data=JSON.parse(event.data);
          if(data.id!==id)return;
          cleanup();
          if(data.ok)resolve(data.text||'');else reject(new Error('clipboard unavailable'));
        }catch{cleanup();reject(new Error('clipboard unavailable'));}
      };
      const timeout=setTimeout(()=>{cleanup();reject(new Error('clipboard unavailable'));},3500);
      bridge.onmessage=onMessage;
      try{bridge.postMessage(JSON.stringify({id,action:'read-order-clipboard'}));}catch(error){cleanup();reject(error);}
    });
  }
  if(!navigator.clipboard?.readText)throw new Error('clipboard unavailable');
  return await navigator.clipboard.readText();
}

function wireNewOrderWizard({autoImport=true}={}){
  const root=$('newOrderForm'),owner=signedInUser?.uid,manual=$('wizardManual');
  const number=$('orderNumber'),client=$('clientName'),preview=$('wizardOrderPreview'),importBox=$('wizardImportBox');
  const next=$('wizardNext'),back=$('wizardBack'),submit=modal.querySelector('[data-action="create-order"]');
  const restart=$('wizardRestartImport'),retry=$('wizardRetryClipboard'),fallback=$('wizardPasteFallback'),pasteText=$('wizardPasteText');
  const importTitle=$('wizardImportTitle'),status=$('wizardImportStatus'),countdown=$('wizardCountdown'),timerText=$('wizardImportTimerText'),timerValue=$('wizardCountdownValue');
  let step=1,accepted=false,manualMode=false,manualReadGeneration=0,pasteEditing=false,duplicateClipboardNumber='',importIssue='';
  const desktopRuntime=window.warehouseDesktop?.isDesktopApp===true||/Electron\//i.test(navigator.userAgent);
  const desktopClipboard=typeof window.warehouseDesktop?.readOrderClipboard==='function';
  const live=()=>root.isConnected&&!modal.hidden&&signedInUser?.uid===owner;
  const hasOrder=()=>!!(number.value.trim()||client.value.trim()||readArticles().length);
  const complete=()=>!!(number.value.trim()&&client.value.trim());
  const hasOtherData=()=>!!($('deliveryType').value||$('orderPaymentType').value||$('orderDeliveryAddress').value.trim()||$('orderMainComment').value.trim()||$('startStatus').value!=='Создан'||[...root.querySelectorAll('.order-article-qty')].some(input=>Number(input.value)>1));
  const hasDraftData=()=>hasOrder()||hasOtherData();
  const active=()=>live()&&step===1&&!manualMode&&!manual.open&&!hasDraftData()&&!accepted&&!pasteEditing;
  // The native main process enforces the real foreground window; Electron's
  // renderer can briefly report hasFocus=false when switching from 1C.
  const focused=()=>document.visibilityState==='visible'&&(desktopClipboard||document.hasFocus());
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  function report(mode,remaining=0,reason=''){
    if(!live()||hasOrder())return;
    // Keep the duplicate alert visible during subsequent reading/countdown ticks.
    // Only a different clipboard value or switching to manual entry clears it.
    if(mode==='waiting'&&['empty','unrecognized'].includes(reason)){
      duplicateClipboardNumber='';showNewOrderDuplicate('');
    }
    if(mode==='unavailable')showNewOrderIssue('Автоматическая вставка недоступна',desktopRuntime&&!desktopClipboard?'Обновите Windows-приложение. Пока вставьте текст вручную (Ctrl+V).':'Разрешите доступ к буферу обмена или вставьте накладную вручную (Ctrl+V).');
    else if(mode==='manual')showNewOrderIssue('Заполните номер заказа и клиента','Для продолжения нужны оба поля.','info');
    else if(mode==='waiting'&&reason==='unrecognized')showNewOrderIssue('Накладная не распознана',newOrderImportDetail(importIssue)+' Скопируйте документ целиком или заполните заказ вручную.','error',importIssue?'Код: import-'+importIssue:'');
    else if(mode==='waiting'&&reason==='read-error')showNewOrderIssue('Не удалось прочитать буфер обмена','Попробуем снова автоматически. Можно вставить текст вручную.');
    else if(mode==='waiting'&&reason==='empty')showNewOrderIssue('Буфер обмена пуст','Скопируйте накладную из 1С.','info');
    else if(mode==='waiting'&&reason==='duplicate')showNewOrderIssue();
    const waiting=mode==='waiting'||mode==='reading';
    countdown.hidden=!waiting;countdown.classList.toggle('is-reading',mode==='reading');
    countdown.style.setProperty('--clipboard-progress',mode==='reading'?'100%':Math.max(0,Math.min(100,remaining/ORDER_CLIPBOARD_INTERVAL*100))+'%');
    text(timerValue,mode==='reading'?'…':String(Math.max(1,Math.ceil(remaining/1000))));
    // Manual paste remains available even during automatic polling or permission prompts.
    retry.hidden=false;fallback.hidden=false;
    if(mode==='unavailable'){
      text(importTitle,'Вставьте накладную из 1С');
      text(status,desktopRuntime&&!desktopClipboard?'Нужно обновить Windows-приложение (версия 1.0.39 или новее).':'Автоматический доступ к буферу обмена недоступен.');
      text(timerText,desktopRuntime&&!desktopClipboard?'Нажмите правой кнопкой на значок приложения в трее → Проверить обновления. Пока можно вставить текст вручную.':'Нажмите «Вставить из буфера» и разрешите доступ, либо вставьте текст вручную.');
    }else if(mode==='manual'){
      text(importTitle,'Ожидание приостановлено');text(status,'Заполните заказ вручную или возобновите проверку буфера.');text(timerText,'');
    }else if(mode==='paused'){
      text(importTitle,'Ожидаем накладную из 1С');text(status,'Скопируйте заказ и вернитесь в приложение.');text(timerText,'Проверим буфер, когда вы вернётесь.');
    }else{
      text(importTitle,'Ожидаем накладную из 1С');text(status,reason==='read-error'?'Буфер обмена временно недоступен. Попробуем снова автоматически.':reason==='duplicate'?'Этот заказ уже создан. Скопируйте новую накладную из 1С.':reason==='unrecognized'?'Текст в буфере не распознан как полный заказ из 1С. Скопируйте накладную целиком.':'Скопируйте накладную. Номер, клиент и артикулы подставятся автоматически.');
      text(timerText,mode==='reading'?'Проверяем буфер обмена…':'Следующая попытка через '+Math.max(1,Math.ceil(remaining/1000))+' сек.');
    }
  }
  function rowsHtml(articles){
    return articles.length?'<div class="wizard-article-list">'+articles.map(item=>`<div><span>${esc(item.article)}</span><b>${esc(item.quantity)} шт.</b></div>`).join('')+'</div>':'<small>Артикулы не добавлены</small>';
  }
  function orderSummary(){
    return `<div class="wizard-summary-head"><div><small>Номер заказа</small><strong>№ ${esc(number.value.trim()||'—')}</strong></div><span class="wizard-summary-badge">${accepted?'✓ Из 1С':'Черновик'}</span></div><b class="wizard-summary-client">${esc(client.value.trim()||'Клиент не указан')}</b><small>Позиции · ${readArticles().length}</small>${rowsHtml(readArticles())}`;
  }
  function paint(){
    if(!live())return;
    const hasData=hasOrder(),duplicate=existingOrderNumber(number.value);
    showNewOrderDuplicate(duplicate?.number||(!hasData&&!manualMode?duplicateClipboardNumber:''));
    number.setAttribute('aria-invalid',String(!!duplicate));
    importBox.hidden=hasDraftData();restart.hidden=!hasDraftData();preview.hidden=!hasData||manual.open;
    if(!preview.hidden)preview.innerHTML=orderSummary();
    text($('wizardManualLabel'),hasData?'Редактировать вручную':'Ручное заполнение');
    if(hasDraftData())watcher.stop();
    for(const group of root.querySelectorAll('[data-wizard-select]')){
      const value=$(group.dataset.wizardSelect).value;
      for(const choice of group.querySelectorAll('[data-wizard-choice]'))choice.setAttribute('aria-pressed',String(choice.dataset.wizardChoice===value));
    }
    next.disabled=step===1?(!complete()||!!duplicate):step===2?!$('deliveryType').value:step===3?!isOrderPaymentType($('orderPaymentType').value):false;
    if(duplicate){showNewOrderIssue();}
    else if(step===1&&(hasData||manualMode||manual.open)){
      const missing=[!number.value.trim()?'номер заказа':'',!client.value.trim()?'имя клиента':''].filter(Boolean);
      if(missing.length)showNewOrderIssue('Не заполнены обязательные данные','Укажите '+missing.join(' и ')+'.'+(hasData?' Автоматическая вставка приостановлена, чтобы не потерять введённые данные. Для импорта другой накладной нажмите «Начать новый заказ из 1С».':''),'info');
      else showNewOrderIssue();
    }else if(step>=2){
      // Choosing an option is a normal wizard step, not an error.
      // Actual save failures are still shown by saveOrder().
      showNewOrderIssue();
    }
    if(step===4){
      $('wizardReview').innerHTML=orderSummary()+`<div class="wizard-review-details"><div><small>Доставка</small><b>${esc(orderDeliveryLabels[$('deliveryType').value]||'—')}</b></div>${$('orderDeliveryAddress').value.trim()?`<div><small>Адрес</small><b>${esc($('orderDeliveryAddress').value.trim())}</b></div>`:''}<div><small>Оплата</small><b>${esc(orderPaymentLabel($('orderPaymentType').value))}</b></div><div><small>Статус</small><b>${esc($('startStatus').value)}</b></div>${$('orderMainComment').value.trim()?`<div><small>Комментарий</small><b>${esc($('orderMainComment').value.trim())}</b></div>`:''}</div>`;
    }
  }
  function accept(parsed){
    if(!live()||step!==1||hasDraftData())return false;
    const duplicate=existingOrderNumber(parsed.number);
    if(duplicate){duplicateClipboardNumber=duplicate.number;showNewOrderDuplicate(duplicateClipboardNumber);return false;}
    duplicateClipboardNumber='';showNewOrderDuplicate('');showNewOrderIssue();
    accepted=true;manualMode=false;manual.open=false;
    number.value=parsed.number;client.value=parsed.client;delete client.dataset.clientId;
    $('orderArticlesRows').innerHTML=parsed.articles.map(item=>articleRowHtml(item)).join('');
    persistOrderFormDraft();paint();return true;
  }
  const watcher=createOrderClipboardWatcher({read:()=>readOrderClipboardWithTimeout(readNewOrderClipboard),active,focused,accept,report,onImportIssue:code=>{importIssue=code;},retryReadErrors:desktopClipboard?Infinity:0});
  function showStep(value){
    if(!live())return;
    watcher.stop();step=value;
    for(const section of root.querySelectorAll('[data-wizard-step]'))section.hidden=Number(section.dataset.wizardStep)!==step;
    for(const bar of root.querySelectorAll('[data-wizard-progress]')){
      const index=Number(bar.dataset.wizardProgress);bar.classList.toggle('is-current',index===step);bar.classList.toggle('is-complete',index<step);
      if(index===step)bar.setAttribute('aria-current','step');else bar.removeAttribute('aria-current');
    }
    back.hidden=step===1;next.hidden=step===4;submit.hidden=step!==4;
    modal.querySelector('[data-action="close"]').hidden=step!==1;
    next.textContent=['','Далее · Доставка →','Далее · Оплата →','Проверить заказ →'][step]||'';
    $('modalBody').scrollTop=0;paint();
  }
  restart.addEventListener('click',()=>{
    if(!live()||step!==1)return;
    if(hasDraftData()&&!confirm('Начать новый заказ из 1С? Несохранённые данные текущего заказа будут удалены.'))return;
    watcher.stop();manualReadGeneration++;
    clearOrderFormDraft();
    openNewOrder();
  });
  retry.addEventListener('click',async()=>{
    if(!live()||hasDraftData()||step!==1)return;
    watcher.stop();manualMode=false;manual.open=false;pasteEditing=false;
    const attempt=++manualReadGeneration;
    retry.disabled=true;report('reading');
    try{
      // Read directly within the button click, not on a delayed timer.
      const raw=await readOrderClipboardWithTimeout(readNewOrderClipboard);
      if(attempt!==manualReadGeneration||!live()||step!==1||hasDraftData()||manual.open)return;
      importIssue='';
      const parsed=parseOrderClipboardText(raw,code=>{importIssue=code;});
      if(parsed&&accept(parsed))return;
      watcher.start({delay:ORDER_CLIPBOARD_INTERVAL,reason:parsed?'duplicate':raw?.trim()?'unrecognized':'empty'});
    }catch{
      if(attempt===manualReadGeneration&&live()&&step===1&&!hasDraftData()&&!manual.open){
        if(desktopClipboard)watcher.start({delay:ORDER_CLIPBOARD_INTERVAL,reason:'read-error'});
        else report('unavailable');
      }
    }finally{if(attempt===manualReadGeneration&&live())retry.disabled=false;}
  });
  function tryPasted(raw){
    if(!live()||hasDraftData()||step!==1)return;
    manualReadGeneration++;retry.disabled=false;watcher.stop();
    pasteEditing=true;
    importIssue='';
    const parsed=parseOrderClipboardText(raw,code=>{importIssue=code;});
    if(parsed&&accept(parsed)){pasteText.value='';return;}
    pasteText.value=raw;
    if(!parsed){duplicateClipboardNumber='';showNewOrderDuplicate('');showNewOrderIssue('Накладная не распознана',newOrderImportDetail(importIssue)+' Скопируйте документ целиком или заполните заказ вручную.','error',importIssue?'Код: import-'+importIssue:'');}else showNewOrderIssue();
    countdown.hidden=true;
    text(status,parsed?'Этот заказ уже создан. Скопируйте новую накладную из 1С.':'Текст не похож на полную накладную из 1С. Скопируйте документ целиком или заполните заказ вручную.');
    text(timerText,'Автопроверка приостановлена. Нажмите «Вставить из буфера», чтобы возобновить.');
  }
  pasteText.addEventListener('paste',event=>{const raw=event.clipboardData?.getData('text/plain');if(raw){event.preventDefault();tryPasted(raw);}});
  pasteText.addEventListener('input',()=>{if(pasteText.value.trim())tryPasted(pasteText.value);});
  manual.addEventListener('toggle',()=>{
    if(manual.open){manualReadGeneration++;retry.disabled=false;manualMode=true;duplicateClipboardNumber='';watcher.stop();if(!hasOrder())report('manual');}
    else if(manualMode&&!hasDraftData()&&!pasteEditing&&autoImport){
      manualMode=false;accepted=false;showNewOrderIssue();watcher.start();
    }
    paint();
  });
  root.addEventListener('input',event=>{
    if(event.target===pasteText)return;
    if(manual.contains(event.target)){manualMode=true;accepted=false;watcher.stop();}
    paint();
  });
  root.addEventListener('change',paint);
  root.addEventListener('click',event=>{
    const option=event.target.closest('[data-wizard-choice]');
    if(option){
      const group=option.closest('[data-wizard-select]'),select=$(group.dataset.wizardSelect);
      select.value=option.dataset.wizardChoice;select.dispatchEvent(new Event('change',{bubbles:true}));
      return;
    }
    if(event.target.closest('[data-action="add-order-article"],[data-action="remove-order-article"],[data-order-client-suggestion],[data-client-suggestion]'))queueMicrotask(paint);
  });
  $('deliveryType').addEventListener('change',()=>{$('deliveryTypeField').classList.remove('delivery-type-invalid');$('deliveryTypeError').hidden=true;});
  root.addEventListener('submit',event=>{event.preventDefault();if(!next.hidden&&!next.disabled)next.click();});
  next.addEventListener('click',()=>{paint();if(!next.disabled&&step<4)showStep(step+1);});
  back.addEventListener('click',()=>{if(!submit.disabled&&step>1)showStep(step-1);});
  // A restored draft is never overwritten by clipboard contents.
  if(hasDraftData()&&!complete())manual.open=true;
  showStep(1);
  if(hasOrder()&&complete()&&!existingOrderNumber(number.value)){
    showNewOrderIssue('Восстановлен незавершённый заказ № '+number.value.trim(),'Автоматическая вставка приостановлена, чтобы не потерять черновик. Продолжите этот заказ или нажмите «Начать новый заказ из 1С».','info');
  }
  if(!hasDraftData()){
    if(autoImport)watcher.start();
    else{manualMode=true;report('manual');}
  }
  // Stop immediately when the modal closes or is replaced; never read in another screen.
  const wakeClipboard=()=>{if(desktopClipboard&&active())watcher.wake();};
  const unsubscribeClipboardFocus=desktopClipboard?window.warehouseDesktop.onOrderClipboardFocus?.(wakeClipboard):null;
  window.addEventListener('focus',wakeClipboard);
  document.addEventListener('visibilitychange',wakeClipboard);
  const observer=new MutationObserver(()=>{if(!live()){
    watcher.stop();observer.disconnect();unsubscribeClipboardFocus?.();
    window.removeEventListener('focus',wakeClipboard);
    document.removeEventListener('visibilitychange',wakeClipboard);
  }});
  observer.observe(modal,{attributes:true,attributeFilter:['hidden']});
  observer.observe($('modalBody'),{childList:true});
}
/* ===== Справочники клиентов и артикулов ===== */
let clients=[], productsCatalog=[], clientsUnsubscribe=null, productsLoaded=false;

function watchClients(){
  clientsUnsubscribe?.();
  if(!signedInUser)return;
  clientsUnsubscribe=onSnapshot(query(collection(db,'clients'),orderBy('name')),snap=>{
    clients=snap.docs.map(d=>({id:d.id,...d.data()}));
  },err=>console.warn('Не удалось загрузить клиентов',err));
}

let productsLoading;
function loadProductsCatalog(){
  return productsLoading??=readProductsCatalog().finally(()=>{productsLoading=null;});
}
async function readProductsCatalog(){
  if(productsLoaded||!signedInUser)return;
  try{
    const cached=sessionStorage.getItem('warehouse_products_cache');
    if(cached){
      const parsed=JSON.parse(cached);
      if(Array.isArray(parsed)&&parsed.length){productsCatalog=parsed;productsLoaded=true;return;}
    }
  }catch{}
  try{
    const snap=await getDocs(productRange('chunk-'));
    const chunks=snap.docs.filter(d=>d.id.startsWith('chunk-')).sort((a,b)=>a.id.localeCompare(b.id));
    productsCatalog=chunks.flatMap(d=>Array.isArray(d.data()?.items)?d.data().items:[]);
    productsLoaded=true;
    try{sessionStorage.setItem('warehouse_products_cache',JSON.stringify(productsCatalog));}catch{}
  }catch(err){console.warn('Не удалось загрузить базу артикулов',err);}
}

function attachPartSearch(input,anchor,{extraSources,onPick}={}){
  const uid=signedInUser?.uid;
  let balances=[];
  const menu=bindPartSuggestions(input,anchor,()=>[productsCatalog,...(extraSources?extraSources():[balances])],onPick);
  loadProductsCatalog().then(()=>{if(signedInUser?.uid===uid)menu.refresh();});
  // The library already streams availability. Other forms also need articles
  // that are in the warehouse but absent from the general Excel catalog.
  if(!extraSources) getDoc(doc(db,'products','photo-availability')).then(snap=>{
    if(!input.isConnected||signedInUser?.uid!==uid)return;
    balances=snap.data()?.items||[];
    menu.refresh();
  }).catch(()=>{}); // The directory and manual entry work without stock data.
  return menu;
}

function productSearch(text){
  return searchProducts(productsCatalog,text);
}

function clientSearch(text){
  return searchClients(clients,text);
}

function showClientSuggestions(inputId,boxId){
  const input=$(inputId),box=$(boxId);if(!input||!box)return;
  const items=clientSearch(input.value);
  if(!items.length){box.hidden=true;box.innerHTML='';return;}
  box.innerHTML=items.map(c=>'<button type="button" class="client-suggestion" data-client-suggestion="'+esc(c.id)+'"><b>'+esc(c.name)+'</b><small>'+esc(c.phone||c.email||'')+'</small></button>').join('');
  box.hidden=false;
}
function chooseClientSuggestion(inputId,boxId,id){
  const c=clients.find(x=>x.id===id);if(!c)return;
  const input=$(inputId);if(input){input.value=c.name||'';input.dataset.clientId=c.id;}
  const box=$(boxId);if(box)box.hidden=true;
}
function showArticleSuggestions(input){
  const row=input?.closest('.order-article-row');if(!row)return;
  let box=row.querySelector('.article-suggestions');
  if(!box){box=document.createElement('div');box.className='article-suggestions';row.appendChild(box);}
  const items=productSearch(input.value);
  if(!items.length){box.hidden=true;box.innerHTML='';return;}
  box.innerHTML=items.map(p=>'<button type="button" class="article-suggestion" data-product-article="'+esc(p.a)+'"><b>'+esc(p.a)+'</b><small>'+esc([p.m,p.b,p.n].filter(Boolean).join(' · ').slice(0,180))+'</small></button>').join('');
  box.hidden=false;
}
function chooseArticleSuggestion(button){
  const row=button.closest('.order-article-row'),input=row?.querySelector('.order-article-input');if(!input)return;
  input.value=button.dataset.productArticle||'';input.focus();
  row.querySelector('.article-suggestions')?.remove();
}

function directoryActions(){
  document.querySelectorAll('.directory-modal').forEach(x=>x.classList.remove('directory-modal'));
}
async function openClientCardByName(name,clientId='',orderId=selectedId,previewId=''){
 const target=String(name||'').trim();if(!target)return;
 try{const snap=await getDocs(query(collection(db,'clients'),orderBy('name')));clients=snap.docs.map(d=>({id:d.id,...d.data()}));}catch(error){console.warn('Не удалось обновить клиентов',error);}
 const order=state.orders.find(item=>item.id===orderId),linked=clientId?clients.find(client=>client.id===clientId):null;
 const current=clients.find(client=>client.id===previewId)||linked;
 const canLink=!!order&&canEditOrder(order),hasContacts=current&&(clientPhone(current)||clientAddress(current));
 const row=(label,value)=>'<div class="client-detail-field"><span>'+label+'</span><b>'+esc(value||'—')+'</b></div>';
 const currentHtml=hasContacts?'<section class="client-detail-card"><div class="client-detail-name">'+esc(current.name||target)+'</div>'+row('Телефон',clientPhone(current))+row('Адрес',clientAddress(current))+(clientComment(current)?row('Комментарий',clientComment(current)):'')+'<span class="client-link-label">'+(previewId?'Просмотр карточки':'Связана с этим заказом')+'</span></section>':'<p class="client-match-note">'+(linked?'В связанной карточке нет телефона и адреса.':'Для этого заказа пока не выбрана карточка из справочника.')+' Выберите подходящего клиента ниже.</p>';
 showModal('Карточка клиента','<div class="client-picker"><p class="client-order-name">В заказе: <b>'+esc(target)+'</b></p>'+currentHtml+'<div class="field"><label for="clientMatchSearch">Найти другую карточку</label><input id="clientMatchSearch" type="search" value="'+esc(target)+'" placeholder="Название, фамилия или телефон" autocomplete="off"><span class="field-hint">Поиск учитывает части названия и сокращения. Сверьте телефон и адрес перед выбором.</span></div><div id="clientMatchResults" class="client-detail-choices"></div><p id="clientLinkStatus" class="field-hint" role="status" hidden></p></div>',[button('Назад к заказу','back-detail')],'ДАННЫЕ КЛИЕНТА');
 const expectedClientId=String(order?.clientId||''),expectedClientName=String(order?.client||'');
 modal.dataset.clientLinkBaseline=JSON.stringify({orderId,clientId:expectedClientId,client:expectedClientName});
 const paint=()=>{
  const matches=findClientCandidates(clients,$('clientMatchSearch').value,{limit:12}).filter(match=>match.client.id!==current?.id).slice(0,8);
  $('clientMatchResults').innerHTML=matches.length?matches.map(({client,reason,hasContacts})=>'<article class="client-detail-choice"><div class="client-choice-heading"><b>'+esc(client.name||'Без названия')+'</b><small>'+esc(reason)+'</small></div>'+row('Телефон',clientPhone(client))+row('Адрес',clientAddress(client))+(clientComment(client)?'<p class="client-choice-comment">'+esc(clientComment(client))+'</p>':'')+(!hasContacts?'<small class="field-hint">Контакты не заполнены</small>':'')+'<button type="button" class="small-button primary-soft" data-action="choose-order-client-record" data-client-record-id="'+esc(client.id)+'" data-order-id="'+esc(orderId||'')+'">'+(canLink?'Выбрать для этого заказа':'Открыть карточку')+'</button></article>').join(''):'<p class="client-match-note">'+(hasContacts?'Других совпадений не найдено.':'Подходящие карточки не найдены.')+' Попробуйте другую часть названия, фамилию или телефон.</p>';
 };
 $('clientMatchSearch').addEventListener('input',paint);paint();
}
const clientLinksInFlight=new Set();
async function chooseOrderClientRecord(clientId,orderId){
 const client=clients.find(item=>item.id===clientId),order=state.orders.find(item=>item.id===orderId);if(!client||clientLinksInFlight.has(orderId))return;
 if(!order||!canEditOrder(order)){await openClientCardByName(order?.client||client.name,order?.clientId||'',orderId,client.id);return;}
 const expected=modal.dataset.clientLinkBaseline?JSON.parse(modal.dataset.clientLinkBaseline):{clientId:String(order.clientId||''),client:String(order.client||'')};
 const note=$('clientLinkStatus'),buttons=[...modal.querySelectorAll('[data-action="choose-order-client-record"]')];
 const feedback=(text,error=false)=>{if(note?.isConnected){note.hidden=false;note.textContent=text;note.classList.toggle('save-error',error);}};
 const patch={clientId:client.id,updatedAt:isoNow(),updatedBy:signedInUser.uid,updatedByName:profileName||roles[state.role]};
 const historyEntry={id:crypto.randomUUID(),kind:'system',text:'Выбрана карточка клиента: '+(client.name||order.client||'Клиент')+'.',authorId:signedInUser.uid,author:patch.updatedByName,createdAt:patch.updatedAt,photos:[]};
 clientLinksInFlight.add(orderId);buttons.forEach(button=>button.disabled=true);feedback('Сохраняю выбранную карточку…');
 try{
  await runTransaction(db,async transaction=>{
   const ref=doc(db,'orders',orderId),snap=await transaction.get(ref),clientSnap=await transaction.get(doc(db,'clients',client.id));
   if(!clientSnap.exists()||clientSnap.data().hiddenFromDirectory)throw new Error('Эта карточка клиента уже удалена из справочника. Выберите другую.');
   if(!snap.exists()||!canEditOrder(snap.data()))throw new Error('Заказ уже выдан или недоступен для изменения.');
   if(String(snap.data().clientId||'')!==expected.clientId||String(snap.data().client||'')!==expected.client)throw new Error('Другой сотрудник уже изменил клиента в этом заказе. Откройте карточку заказа заново.');
   transaction.update(ref,patch);
   transaction.set(doc(db,'orders',orderId,'entries',historyEntry.id),entryToCloud(historyEntry));
  });
  applyCommittedOrder(orderId,patch,historyEntry);void writeAudit('Выбрана карточка клиента',client.name||'',orderId);
  toast('Карточка клиента привязана к заказу.');if(note?.isConnected)await openClientCardByName(order.client,client.id,orderId);
 }catch(error){feedback(error.message||'Не удалось сохранить выбор. Повторите попытку.',true);}
 finally{clientLinksInFlight.delete(orderId);buttons.forEach(button=>button.disabled=false);}
}
async function openClientsDirectory(){
  try{
    const current=await getDocs(query(collection(db,'clients'),orderBy('name')));
    clients=current.docs.map(d=>({id:d.id,...d.data()}));
  }catch(err){console.warn('Не удалось обновить список клиентов перед открытием',err);}
  const known=new Set(clients.map(c=>String(c.name||'').trim().toLocaleLowerCase('ru')).filter(Boolean));
  const historic=new Map();
  (state.orders||[]).forEach(o=>{const name=String(o.client||'').trim(),key=name.toLocaleLowerCase('ru');if(name&&!known.has(key)&&!historic.has(key))historic.set(key,name);});
  if(historic.size&&signedInUser){
    try{
      const entries=[...historic.values()];
      for(let i=0;i<entries.length;i+=400){
        const batch=writeBatch(db);
        entries.slice(i,i+400).forEach(name=>batch.set(doc(db,'clients',crypto.randomUUID()),{name,phone:'',email:'',comment:'',createdAt:isoNow(),createdBy:signedInUser.uid,source:'order-history'}));
        await batch.commit();
      }
    }catch(err){console.warn('Не удалось автоматически добавить клиентов из истории заказов',err);}
  }
  try{const current=await getDocs(query(collection(db,'clients'),orderBy('name')));clients=current.docs.map(d=>({id:d.id,...d.data()}));}catch{}
  const displayed=new Set(clients.map(c=>String(c.name||'').trim().toLocaleLowerCase('ru')));
  historic.forEach((name,key)=>{if(!displayed.has(key))clients.push({id:'history:'+key,name,phone:'',address:'',comment:'Из истории заказов',source:'order-history'});});
  clients=clients.filter(c=>!c.hiddenFromDirectory&&! /подробное описание|тестовый клиент|^тест\\b/i.test(String(c.name||''))).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ru'));
  const rows=clients.map(c=>'<tr><td><b>'+esc(c.name||'')+'</b></td><td>'+esc(c.phone||'—')+'</td><td>'+esc(c.address||'—')+'</td><td>'+esc(c.comment||'—')+'</td><td><button class="small-button primary-soft" data-action="edit-client:'+esc(c.id)+'">Изменить</button> <button class="small-button danger" data-action="delete-client:'+esc(c.id)+'">Удалить</button></td></tr>').join('');
  showModal('Клиенты','<div class="directory-toolbar"><label class="search-box"><span>⌕</span><input id="directoryClientSearch" placeholder="Поиск клиента"></label><button class="primary-button" data-action="new-client">＋ Добавить клиента</button><button class="secondary-button" data-action="import-clients">⇧ Excel</button></div><div class="directory-table-wrap"><table class="directory-table"><thead><tr><th>Клиент</th><th>Телефон</th><th>Адрес</th><th>Комментарий</th><th></th></tr></thead><tbody id="clientsDirectoryBody">'+(rows||'<tr><td colspan="5" class="directory-empty">Клиентов пока нет</td></tr>')+'</tbody></table></div><p class="directory-help">В справочнике могут автоматически появляться клиенты из истории заказов. Excel: «Имя/Клиент», «Телефон», «Почта», «Комментарий».</p><input id="clientsExcelInput" type="file" accept=".xlsx,.xls" hidden>',[button('Закрыть','close')],'СПРАВОЧНИК КЛИЕНТОВ');
  modal.querySelector('.modal')?.classList.add('directory-modal');
  setTimeout(()=>{$('directoryClientSearch')?.addEventListener('input',e=>filterClientDirectory(e.target.value));},0);
}
function filterClientDirectory(text){
  const q=String(text||'').toLocaleLowerCase('ru');
  const body=$('clientsDirectoryBody');if(!body)return;
  const list=clients.filter(c=>!c.hiddenFromDirectory).filter(c=>(String(c.name||'')+' '+String(c.phone||'')+' '+String(c.address||'')).toLocaleLowerCase('ru').includes(q));
  body.innerHTML=list.length?list.map(c=>'<tr><td><b>'+esc(c.name||'')+'</b></td><td>'+esc(c.phone||'—')+'</td><td>'+esc(c.address||'—')+'</td><td>'+esc(c.comment||'—')+'</td><td><button class="small-button primary-soft" data-action="edit-client:'+esc(c.id)+'">Изменить</button> <button class="small-button danger" data-action="delete-client:'+esc(c.id)+'">Удалить</button></td></tr>').join(''):'<tr><td colspan="5" class="directory-empty">Ничего не найдено</td></tr>';
}
function openClientForm(id=''){
  const c=clients.find(x=>x.id===id)||{};
  showModal(id?'Изменить клиента':'Добавить клиента','<form id="clientForm"><div class="form-grid"><div class="field"><label>Имя / название *</label><input id="clientFormName" required value="'+esc(c.name||'')+'"></div><div class="field"><label>Телефон</label><input id="clientFormPhone" value="'+esc(c.phone||'')+'"></div></div><div class="form-grid"><div class="field"><label>Адрес</label><input id="clientFormAddress" value="'+esc(c.address||'')+'"></div><div class="field"><label>Комментарий</label><input id="clientFormComment" value="'+esc(c.comment||'')+'"></div></div></form>',[button('Отмена','close'),button(id?'Сохранить':'Добавить','save-client:'+esc(id),'primary-button')],'КЛИЕНТ');
}
async function saveClient(id){
  const name=$('clientFormName')?.value.trim();if(!name){toast('Укажите имя клиента.');return}
  const data={name,phone:$('clientFormPhone')?.value.trim()||'',address:$('clientFormAddress')?.value.trim()||'',comment:$('clientFormComment')?.value.trim()||'',updatedAt:isoNow(),updatedBy:signedInUser.uid};
  try{
    if(id)await updateDoc(doc(db,'clients',id),data);
    else await setDoc(doc(db,'clients',crypto.randomUUID()),{...data,createdAt:isoNow(),createdBy:signedInUser.uid});
    openClientsDirectory();toast(id?'Клиент изменён.':'Клиент добавлен.');
  }catch(err){console.error(err);toast('Не удалось сохранить клиента: '+(err?.message||'нет доступа'))}
}
async function deleteClient(id){
  const c=clients.find(x=>x.id===id);if(!c)return;
  if(!confirm('Удалить клиента «'+c.name+'»?'))return;
  // Historical-only rows are synthetic and have no Firestore document.
  if(String(id).startsWith('history:')){
    const key=String(c.name||'').trim().toLocaleLowerCase('ru');
    clients=clients.filter(x=>String(x.id)!==String(id));
    const body=$('clientsDirectoryBody');
    if(body){const q=String($('directoryClientSearch')?.value||'').toLocaleLowerCase('ru');const list=clients.filter(x=>(String(x.name||'')+' '+String(x.phone||'')+' '+String(x.address||'')).toLocaleLowerCase('ru').includes(q));body.innerHTML=list.length?list.map(x=>'<tr><td><b>'+esc(x.name||'')+'</b></td><td>'+esc(x.phone||'—')+'</td><td>'+esc(x.address||'—')+'</td><td>'+esc(x.comment||'—')+'</td><td><button class="small-button primary-soft" data-action="edit-client:'+esc(x.id)+'">Изменить</button> <button class="small-button danger" data-action="delete-client:'+esc(x.id)+'">Удалить</button></td></tr>').join(''):'<tr><td colspan="5" class="directory-empty">Ничего не найдено</td></tr>';}
    toast('Клиент скрыт из справочника. Он может снова появиться, если останется в истории заказов.');
    return;
  }
  try{
    // Mark the record as hidden instead of physically deleting it: old orders can
    // otherwise recreate the same client in the directory immediately.
    await updateDoc(doc(db,'clients',id),{hiddenFromDirectory:true,updatedAt:isoNow(),updatedBy:signedInUser.uid});
    clients=clients.filter(x=>String(x.id)!==String(id));
    toast('Клиент удалён из справочника.');
    await openClientsDirectory();
  }catch(err){console.error('Ошибка удаления клиента',err);toast('Не удалось удалить клиента: '+(err?.code||err?.message||'нет доступа'))}
}
let xlsxLoaderPromise=null;
function ensureXlsxLoaded(){
 if(window.XLSX)return Promise.resolve(window.XLSX);
 if(!xlsxLoaderPromise)xlsxLoaderPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='./vendor/xlsx.full.min.js?v=0.18.5';script.async=true;
  script.onload=()=>window.XLSX?resolve(window.XLSX):reject(new Error('Excel-модуль загружен некорректно.'));
  script.onerror=()=>reject(new Error('Не удалось загрузить модуль Excel. Проверьте соединение.'));
  document.head.append(script);
 }).catch(error=>{xlsxLoaderPromise=null;throw error});
 return xlsxLoaderPromise;
}
async function importClientsExcel(file){
  if(!file)return;
  try{await ensureXlsxLoaded()}catch(error){toast(error.message);return}
  const reader=new FileReader();
  reader.onerror=()=>toast('Не удалось прочитать выбранный Excel-файл.');
  reader.onload=async e=>{
    try{
      const wb=window.XLSX.read(new Uint8Array(e.target.result),{type:'array'});
      const sheet=wb.Sheets[wb.SheetNames[0]];
      if(!sheet)throw new Error('В Excel-файле нет листов.');

      const normalize=s=>String(s??'').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru').replace(/ё/g,'е');
      const headerKey=s=>normalize(s).replace(/[\s_\-./:]+/g,'');
      const aliases={
        name:['имя','клиент','клиентфио','фио','имяклиента','названиеклиента','название','name','client','customer','группирование','групування'],
        phone:['телефон','номер телефона','номертелефона','тел','мобильный','мобильныйтелефон','phone','telephone','mobile'],
        address:['адрес','адресклиента','адресдоставки','фактическийадрес','фактичнаадреса','юридическийадрес','юридичнаадреса','почтовыйадрес','address','customeraddress']
      };
      const matchesAlias=(header,field)=>{
        const key=headerKey(header);
        return aliases[field].some(alias=>{
          const a=headerKey(alias);
          return key===a||key.includes(a);
        });
      };

      // Выгрузка 1С может содержать несколько служебных строк перед настоящим заголовком.
      const matrix=window.XLSX.utils.sheet_to_json(sheet,{header:1,defval:'',raw:false});
      let headerRowIndex=-1;
      for(let i=0;i<Math.min(matrix.length,40);i++){
        const row=Array.isArray(matrix[i])?matrix[i]:[];
        const hasName=row.some(v=>matchesAlias(v,'name'));
        const hasPhone=row.some(v=>matchesAlias(v,'phone'));
        const hasAddress=row.some(v=>matchesAlias(v,'address'));
        if(hasName && (hasPhone||hasAddress)){headerRowIndex=i;break;}
      }
      if(headerRowIndex<0)headerRowIndex=0;

      const rows=window.XLSX.utils.sheet_to_json(sheet,{range:headerRowIndex,defval:'',raw:false});
      if(!rows.length)throw new Error('На первом листе нет строк с клиентами.');

      const columns={name:[],phone:[],address:[]};
      const firstRowKeys=Object.keys(rows[0]||{});
      for(const key of firstRowKeys){
        if(matchesAlias(key,'name'))columns.name.push(key);
        if(matchesAlias(key,'phone'))columns.phone.push(key);
        if(matchesAlias(key,'address'))columns.address.push(key);
      }

      const pick=(row,keys)=>{
        for(const key of keys){
          const value=String(row[key]??'').trim();
          if(value)return value;
        }
        return '';
      };
      const prioritizedPhone=columns.phone.sort((a,b)=>{
        const score=k=>{
          const h=headerKey(k);
          if(h.includes('телефонконтрагента'))return 0;
          if(h==='телефон')return 1;
          if(h.includes('другой'))return 2;
          if(h.includes('мобиль'))return 3;
          return 4;
        };
        return score(a)-score(b);
      });
      const prioritizedAddress=columns.address.sort((a,b)=>{
        const score=k=>{
          const h=headerKey(k);
          if(h.includes('фактичнаадреса')||h.includes('фактическийадрес'))return 0;
          if(h.includes('адресадоставки'))return 1;
          if(h.includes('юридичнаадреса')||h.includes('юридическийадрес'))return 2;
          return 3;
        };
        return score(a)-score(b);
      });
      const nameKey=columns.name[0];

      if(!nameKey)throw new Error('Не найдена колонка с именем клиента. Подойдут «Имя клиента», «Клиент», «Название» или выгрузка 1С с колонкой «Групування».');
      if(!prioritizedPhone.length&&!prioritizedAddress.length)throw new Error('Не найдены колонки телефона или адреса.');

      const importedByName=new Map();
      let skipped=0;
      for(const row of rows){
        const rawName=String(row[nameKey]??'').trim();
        if(!rawName){skipped++;continue;}
        const name=rawName.replace(/\s+/g,' ').trim();
        const key=normalize(name);
        const phone=pick(row,prioritizedPhone);
        const address=pick(row,prioritizedAddress);
        if(!importedByName.has(key))importedByName.set(key,{name,phone,address});
        else{
          const current=importedByName.get(key);
          if(phone)current.phone=phone;
          if(address)current.address=address;
        }
      }

      const imported=[...importedByName.entries()];
      if(!imported.length)throw new Error('Не найдено ни одной записи с именем клиента.');

      const existingSnap=await getDocs(collection(db,'clients'));
      const existingByName=new Map();
      existingSnap.docs.forEach(d=>{
        const data=d.data(),key=normalize(data.name);
        if(!key)return;
        if(!existingByName.has(key))existingByName.set(key,[]);
        existingByName.get(key).push(d);
      });

      const stamp=isoNow(),operations=[];
      let added=0,updated=0,hiddenDuplicates=0;
      for(const [key,client] of imported){
        const matches=existingByName.get(key)||[];
        if(!matches.length){
          operations.push({type:'set',ref:doc(db,'clients',crypto.randomUUID()),data:{
            name:client.name,phone:client.phone,address:client.address,comment:'',
            createdAt:stamp,createdBy:signedInUser.uid,updatedAt:stamp,updatedBy:signedInUser.uid
          }});
          added++;
          continue;
        }

        const primary=matches.find(d=>!d.data().hiddenFromDirectory)||matches[0];
        const old=primary.data()||{};
        operations.push({type:'update',ref:primary.ref,data:{
          name:client.name,
          phone:client.phone||old.phone||'',
          address:client.address||old.address||'',
          hiddenFromDirectory:false,updatedAt:stamp,updatedBy:signedInUser.uid
        }});
        updated++;

        for(const duplicate of matches){
          if(duplicate.id===primary.id||duplicate.data().hiddenFromDirectory)continue;
          operations.push({type:'update',ref:duplicate.ref,data:{
            hiddenFromDirectory:true,updatedAt:stamp,updatedBy:signedInUser.uid
          }});
          hiddenDuplicates++;
        }
      }

      for(let i=0;i<operations.length;i+=400){
        const batch=writeBatch(db);
        operations.slice(i,i+400).forEach(op=>{
          if(op.type==='set')batch.set(op.ref,op.data);
          else batch.update(op.ref,op.data);
        });
        await batch.commit();
      }

      const sourceLabel=headerRowIndex>0?'Выгрузка 1С':'Excel';
      toast(sourceLabel+' обработан: добавлено '+added+', обновлено '+updated+
        (hiddenDuplicates?', скрыто повторов: '+hiddenDuplicates:'')+
        (skipped?', пропущено пустых строк: '+skipped:'')+'. Заказы не удалялись.');
      await openClientsDirectory();
    }catch(err){
      console.error('Ошибка импорта клиентов из Excel',err);
      toast('Не удалось импортировать клиентов: '+(err?.message||err?.code||'ошибка Excel'));
    }
  };
  reader.readAsArrayBuffer(file);
}

async function importProductsExcel(file){
  if(!file)return;
  try{await ensureXlsxLoaded()}catch(error){toast(error.message);return}
  const reader=new FileReader();
  reader.onerror=()=>toast('Не удалось прочитать выбранный Excel-файл.');
  reader.onload=async e=>{
    try{
      const wb=window.XLSX.read(new Uint8Array(e.target.result),{type:'array'}),sheet=wb.Sheets[wb.SheetNames[0]];
      if(!sheet)throw new Error('В книге нет листов.');
      const rows=window.XLSX.utils.sheet_to_json(sheet,{defval:''});
      if(!rows.length)throw new Error('Первый лист пустой или не содержит строк данных.');
      const normalize=s=>String(s??'').trim().toLocaleLowerCase('ru').replace(/[\s_-]+/g,'');
      const map=new Map();
      for(const row of rows){
        const keys=Object.keys(row),get=(...names)=>{const wanted=names.map(normalize);const k=keys.find(x=>wanted.includes(normalize(x)));return k===undefined?'':String(row[k]??'').trim();};
        const a=get('catalog_number','catalog number','Артикул','Каталожный номер','Номер детали','article','артикул товара');
        if(!a||map.has(a.toLocaleLowerCase('ru')))continue;
        map.set(a.toLocaleLowerCase('ru'),{a,m:get('manufacturer_parts','manufacturer parts','Производитель','Бренд','Производитель детали'),n:get('name','Наименование','Название','Описание'),o:get('original_number','original number','Оригинальный номер','Кросс-номер','Кросс номера'),b:get('marks','Марки','Марка','Модель автомобиля','Применяемость')});
      }
      const items=[...map.values()];
      if(!items.length)throw new Error('Не найдены артикулы. Проверьте колонку catalog_number или «Артикул» в первой строке.');
      const chunks=[];
      for(let i=0;i<items.length;i+=1000)chunks.push(items.slice(i,i+1000));
      const stamp=isoNow();
      for(let i=0;i<chunks.length;i++)await setDoc(doc(db,'products','chunk-'+(i+1)),{items:chunks[i],count:chunks[i].length,updatedAt:stamp,updatedBy:signedInUser.uid});
      const oldSnap=await getDocs(productRange('chunk-')),keep=new Set(chunks.map((_,i)=>'chunk-'+(i+1))),cleanup=writeBatch(db);
      oldSnap.docs.filter(d=>d.id.startsWith('chunk-')&&!keep.has(d.id)).forEach(d=>cleanup.delete(d.ref));
      cleanup.set(doc(db,'products','meta'),{count:items.length,updatedAt:stamp,updatedBy:signedInUser.uid});
      await cleanup.commit();
      productsCatalog=items;productsLoaded=true;try{sessionStorage.setItem('warehouse_products_cache',JSON.stringify(items));}catch{}
      toast('База артикулов обновлена: '+items.length+' позиций.');openProductsDirectory();
    }catch(err){console.error('Ошибка импорта базы артикулов',err);toast('Не удалось импортировать базу: '+(err?.message||err?.code||'ошибка Excel'))}
  };
  reader.readAsArrayBuffer(file);
}
function productRange(prefix){
 return query(collection(db,'products'),where(documentId(),'>=',prefix),where(documentId(),'<',prefix+'\uf8ff'));
}
async function openPhotoLibrary(){
 showModal('База фотографий',`<section id="photoLibrary">
  <div class="library-toolbar">
   <label class="library-search">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.75"/><path d="m16 16 5 5"/></svg>
    <input type="search" autocomplete="off" placeholder="Артикул или название" aria-label="Поиск по артикулу или названию">
   </label>
   <button type="button" class="library-action" data-catalog>
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 10v10"/></svg>
    Каталог Excel
   </button>
   ${(canManageUsers||state.role==='warehouse')?`<button type="button" class="library-action" data-import-zip>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/></svg>
    Импорт фото ZIP
   </button><input type="file" data-zip multiple accept=".zip" hidden>`:''}
  </div>
  <div id="libraryAddress" class="storage-hint" aria-live="polite" aria-atomic="true" hidden></div>
  <div data-zip-status aria-live="polite"></div>
  <div class="publication-tools" role="group" aria-label="Фильтры фотографий">
   <button type="button" class="library-action" data-all-photos aria-pressed="false">Все фото</button>
   <button type="button" class="library-action" data-in-stock hidden aria-pressed="true">В наличии <span data-count>…</span></button>
   <button type="button" class="library-action" data-empty aria-pressed="false">Без фото <span data-count>…</span></button>
   <button type="button" class="library-action" data-missing aria-pressed="false" disabled>Не загружены на сайт <span data-count>…</span></button>
   <button type="button" class="library-action" data-prototype disabled aria-pressed="false">Фото прототипа</button>
   <button type="button" class="library-action" data-unmatched hidden aria-pressed="false">Без артикула <span data-count>…</span></button>
  </div>
  <div class="library-detail-actions">
   <button type="button" class="library-action" data-back hidden>← К списку</button>
   <div data-current-mark></div>
  </div>
  <div data-stock-panel hidden>
   <p class="field-hint" data-stock-info></p>
   ${canManageUsers?'<button class="library-action" type="button" data-import-stock>Загрузить остатки или адреса из Excel</button><input type="file" accept=".xlsx" data-stock-file hidden>':''}
  </div>
  <p class="field-hint" role="status">Загружаю историю заказов…</p>
  <div data-list></div><button type="button" class="library-action" data-more hidden>Показать ещё</button>
 </section>`,['<button type="button" id="libraryBack" class="primary-button" hidden>← Назад</button>',button('Закрыть','close')],'ФОТО СБОРКИ');
 modal.querySelector('.modal')?.classList.add('directory-modal');
 const root=$('photoLibrary'),uid=signedInUser?.uid;
 root.querySelector('[data-catalog]').onclick=openProductsDirectory;
 const availabilityRef=doc(db,'products','photo-availability');
 const stockRef=doc(db,'products','photo-stock');
 const picker=root.querySelector('[data-stock-file]'),importButton=root.querySelector('[data-import-stock]');
 if(picker){
  importButton.onclick=()=>picker.click();
  picker.onchange=async()=>{
   const file=picker.files[0];picker.value='';
   if(!file)return;
   importButton.disabled=true;
   try{
    const xlsx=await ensureXlsxLoaded();
    const wb=xlsx.read(await file.arrayBuffer(),{type:'array'});
    const sheet=wb.Sheets.TDSheet||wb.Sheets['Склад']||wb.Sheets[wb.SheetNames[0]];
    const rows=xlsx.utils.sheet_to_json(sheet,{header:1,raw:false,defval:''});
    const balances=availabilityRows(rows);
    const items=balances??stockRows(rows);
    if(!balances&&!items.length){toast('Нужен файл Avtopro со столбцами «Артикул» и «Кількість» или выгрузка адресов «Склад».');return;}
    if(!root.isConnected||signedInUser?.uid!==uid||!canManageUsers)return;
    const message=balances?'Обновить остатки для всех сотрудников? В наличии '+items.length+' арт., '+items.reduce((n,i)=>n+i.qty,0)+' шт. Отсутствующие в файле позиции выйдут из наличия. Фото сохранятся.':'Обновить адреса для '+items.length+' арт.? Остатки не изменятся.';
    if(!window.confirm(message))return;
    await setDoc(balances?availabilityRef:stockRef,{items,count:items.length,updatedBy:uid,updatedAt:isoNow()});
    toast((balances?'Остатки обновлены. Артикулов: ':'Адреса обновлены. Артикулов: ')+items.length);
   }catch{toast('Не удалось импортировать склад. Проверьте файл и подключение.');}
   finally{importButton.disabled=false;}
  };
 }
 const library=mountLibrary({
  openGallery:openLibraryGallery,
  attachPartSearch,getStorageAddresses:lookupWarehouseMapAddresses,
  privateCatalog:privatePhotos({
   root,mapLimited,loadZip:ensureXlsxLoaded,
   watch:(next,error)=>onSnapshot(productRange('photo-index-'),snap=>next(snap.docs.flatMap(d=>d.data().items)),error),
   read:async id=>{
    const [bytes,type]=(await getDoc(doc(db,'products','photo-bytes-'+id))).data().items;
    if(!['image/jpeg','image/png'].includes(type))throw Error('Неизвестный формат');
    return new Blob([bytes.toUint8Array()],{type});
   },
   save:({article,id,data,type})=>runTransaction(db,async tx=>{
    if((!canManageUsers&&state.role!=='warehouse')||signedInUser?.uid!==uid)throw Error('Нет доступа');
    const index=doc(db,'products','photo-index-'+id);
    if((await tx.get(index)).exists())return false;
    const meta={count:1,updatedBy:uid,updatedAt:isoNow()};
    tx.set(doc(db,'products','photo-bytes-'+id),{...meta,items:[Bytes.fromUint8Array(data),type]});
    tx.set(index,{...meta,items:[{article,id}]});
    return true;
   })
  }),
  watchAvailability:(next,error)=>onSnapshot(availabilityRef,snap=>next(snap.data()),error),
  watchStock:(next,error)=>onSnapshot(stockRef,snap=>next(snap.data()),error),
  root,footerBack:$('libraryBack'),loadCatalog:loadPrototype,historyReady:fullOrderHistoryReady,orders:()=>state.orders,cache:(modal.photoLibraryCache??=new Map()),esc,source:orderPreviewSource,format:fmtDateTime,mapLimited,
  watchMarks:(next,error)=>onSnapshot(productRange('published-'),{includeMetadataChanges:true},snap=>{
   if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
   next(new Map(snap.docs.map(d=>[d.id.slice('published-'.length),d.data().count===1])));
  },error),
  saveMark:(key,checked)=>setDoc(doc(db,'products','published-'+key),{
   items:checked?[key]:[],count:checked?1:0,updatedBy:uid,updatedAt:isoNow()
  }),toast,
  fetchRows:async o=>{
   const entries=await getDocsFromServer(query(collection(db,'orders',o.id,'entries'),where('kind','in',['system','defect'])));
   return orderPhotoRows(entries.docs.map(d=>entryFromCloud(d.id,d.data())),o.number,o.articles);
  },
  watchInspections:(next,error)=>onSnapshot(query(collection(db,'inspectionItems'),where('status','in',['pending','checked'])),
   snap=>next(snap.docs.map(d=>d.data())),error),
  watchPacked:(state.role==='warehouse'||canManageUsers||isManagerRole())?
   (next,error)=>onSnapshot(collection(db,'packedItems'),snap=>next(snap.docs.flatMap(d=>packedPhotoRows(d.data()))),error):null
 });
 // Load the public catalog and cached photos immediately. The archive is
 // independent and joins the gallery once the server confirms full history.
 watchOrders.refreshLibrary=()=>{if(fullOrderHistoryReady)void library.sync();};
 modal.stopLibrary=()=>{if(viewerGallery)closeImageViewer();library.stop();delete watchOrders.refreshLibrary;delete modal.stopLibrary;};
 if(fullOrderHistoryReady)void library.sync();
 else void ensureFullOrderHistory().then(ready=>{
  if(!root.isConnected||modal.hidden||signedInUser?.uid!==uid)return;
  if(!ready)library.historyUnavailable();
 });
}
function openProductsDirectory(){
  showModal('База артикулов','<div class="directory-toolbar products-directory-toolbar"><label class="search-box"><span>⌕</span><input id="directoryProductSearch" placeholder="Артикул, кросс-номер, марка"></label><button class="primary-button" data-action="import-products">⇧ Загрузить Excel</button></div><div class="directory-table-wrap products-directory-wrap"><table class="directory-table products-directory-table"><thead><tr><th>Артикул</th><th>Производитель</th><th>Марка</th><th>Наименование</th><th>Кросс-номера</th></tr></thead><tbody id="productsDirectoryBody"><tr><td colspan="5" class="directory-empty">Загружаю базу артикулов…</td></tr></tbody></table></div><input id="productsExcelInput" type="file" accept=".xlsx,.xls" hidden><p class="field-hint" id="productsDirectoryHint">Подготавливаем каталог…</p>',[button('Закрыть','close')],'КАТАЛОГ АРТИКУЛОВ');
  modal.querySelector('.modal')?.classList.add('directory-modal','products-directory-modal');
  $('directoryProductSearch')?.addEventListener('input',e=>renderProductDirectory(e.target.value));
  loadProductsCatalog().then(()=>{
    const hint=$('productsDirectoryHint');
    if(hint)hint.textContent='В каталоге '+productsCatalog.length+' уникальных позиций. База используется для подсказок при создании и редактировании заказа.';
    renderProductDirectory($('directoryProductSearch')?.value||'');
  }).catch(err=>{
    console.error('Не удалось открыть базу артикулов',err);
    const body=$('productsDirectoryBody');
    if(body)body.innerHTML='<tr><td colspan="5" class="directory-empty">Не удалось загрузить каталог. Проверь подключение и права доступа, затем закрой и открой вкладку снова.</td></tr>';
    const hint=$('productsDirectoryHint');if(hint)hint.textContent='Ошибка загрузки базы артикулов.';
  });
}
function renderProductDirectory(text){
  const body=$('productsDirectoryBody');if(!body)return;
  const q=String(text||'').toLocaleLowerCase('ru');
  const list=!q?productsCatalog.slice(0,100):productsCatalog.filter(p=>(String(p.a)+' '+String(p.m)+' '+String(p.b)+' '+String(p.n)+' '+String(p.o)).toLocaleLowerCase('ru').includes(q)).slice(0,100);
  body.innerHTML=list.length?list.map(p=>'<tr><td><b>'+esc(p.a)+'</b></td><td>'+esc(p.m||'—')+'</td><td>'+esc(p.b||'—')+'</td><td>'+esc(p.n||'—')+'</td><td>'+esc(p.o||'—')+'</td></tr>').join(''):'<tr><td colspan="5" class="directory-empty">Ничего не найдено</td></tr>';
}

function openReturnForm(){
  const o=state.orders.find(x=>x.id===selectedId);if(!o)return;
  if(o.returnCancelled&&!canManageUsers){toast('После отмены возврата повторно оформить его может только администратор или директор.');return;}
  const items=availableReturnItems(o).filter(x=>x.available>0);
  if(!items.length){toast('Для этого заказа уже нечего возвращать.');return;}
  const rows=items.map(x=>'<div class="return-row" style="display:grid;grid-template-columns:minmax(0,1fr) 90px;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line,#2a2a2a)"><label><b>'+esc(x.article)+'</b><small style="display:block;color:#89919d">В заказе: '+x.ordered+' шт. · уже возвращено: '+x.returned+' · доступно: '+x.available+'</small></label><input class="return-qty" data-article="'+esc(x.article)+'" data-max="'+x.available+'" type="number" min="0" max="'+x.available+'" step="1" value="0" aria-label="Количество к возврату"></div>').join('');
  showModal('Возврат заказа № '+esc(o.number),'<div class="field"><span class="field-hint">Укажите количество только у тех позиций, которые возвращаются. Можно вернуть часть заказа.</span></div><div>'+rows+'</div><div class="field" style="margin-top:14px"><label for="returnReason">Причина возврата (необязательно)</label><textarea id="returnReason" placeholder="Например: клиент отказался от детали"></textarea></div>',[button('Назад','back-detail'),button('Оформить возврат','save-return','primary-button')],'ВОЗВРАТ');
  modal.dataset.returnDraftId=crypto.randomUUID();
  modal.dataset.returnDraftCreatedAt=isoNow();
}
const returnWritesInFlight=new Set();
async function saveReturn(){
  const o=state.orders.find(x=>x.id===selectedId);if(!o)return;
  if(!signedInUser||returnWritesInFlight.has(o.id))return;
  if(o.returnCancelled&&!canManageUsers){toast('После отмены возврата повторно оформить его может только администратор или директор.');return;}
  if(state.role!=='warehouse'&&!canManageUsers){toast('Возврат может оформить только кладовщик, администратор или директор.');return;}
  const items=[...document.querySelectorAll('.return-qty')].map(input=>({article:String(input.dataset.article||'').trim(),quantity:Math.min(Math.max(0,Math.floor(Number(input.value)||0)),Math.max(0,Math.floor(Number(input.dataset.max)||0)))})).filter(x=>x.article&&x.quantity>0);
  if(!items.length){toast('Укажите хотя бы одну позицию для возврата.');return;}
  const reason=$('returnReason')?.value.trim()||'';
  const createdAt=modal.dataset.returnDraftCreatedAt||isoNow();
  const entry={id:modal.dataset.returnDraftId||(modal.dataset.returnDraftId=crypto.randomUUID()),createdAt,authorId:signedInUser.uid,author:profileName||roles[state.role],reason,items};
  const historyEntry={id:'return_'+entry.id,kind:'return',text:'Оформлен возврат: '+items.map(x=>x.article+' × '+x.quantity).join(', ')+(reason?' · '+reason:''),authorId:entry.authorId,author:entry.author,createdAt,photos:[]};
  const feedback=startModalSave('save-return');if(!feedback)return;
  returnWritesInFlight.add(o.id);
  try{
    const result=await runTransaction(db,async transaction=>{
      const ref=doc(db,'orders',o.id),snap=await transaction.get(ref);
      if(!snap.exists())throw new Error('Заказ уже удалён или недоступен.');
      const current=snap.data();
      if(current.returnCancelled&&!canManageUsers)throw new Error('Повторный возврат после отмены доступен только администратору.');
      const returns=appendOrderReturn(current,entry);
      if(!returns)return {patch:{returns:current.returns,status:current.status},duplicate:true};
      const patch={returns,status:'Возврат',updatedAt:isoNow(),updatedBy:entry.authorId,updatedByName:entry.author};
      transaction.update(ref,patch);
      transaction.set(doc(db,'orders',o.id,'entries',historyEntry.id),entryToCloud(historyEntry));
      return {patch,previousStatus:current.status,duplicate:false};
    });
    applyCommittedOrder(o.id,result.patch,result.duplicate?null:historyEntry);
    feedback.success();
    if(!result.duplicate)void writeAudit('Возврат оформлен','Оформлен возврат по заказу № '+o.number,o.id,{previousStatus:result.previousStatus,newStatus:'Возврат'});
    render();toast(result.duplicate?'Возврат уже был сохранён.':'Возврат оформлен.');
    if(!result.duplicate)notify('Возврат по заказу № '+o.number,o.id);
    if(feedback.isCurrent()&&selectedId===o.id){closeModal();openOrder(o.id);}
  }catch(err){
    feedback.fail(err);
    console.error('Не удалось сохранить возврат',err);
    const code=String(err?.code||'').replace(/^.*?\//,'')||'ошибка';
    toast('Не удалось сохранить возврат: '+(err?.message||code));
  }
  finally{returnWritesInFlight.delete(o.id);feedback.finish();}
}
const WAREHOUSE_MAP_LOOKUP_URL='https://europe-west1-sklad-18f38.cloudfunctions.net/lookupWarehouseMapAddress';
function normalizeMapArticleForUi(value){
  const text=String(value||'').trim().toUpperCase();
  const code=text.match(/^A[ \t-]*P[ \t-]*[A-Z][ \t-]*[A-Z][ \t-]*\d(?:[ \t-]*\d)*(?:[A-Z][A-Z0-9]*|-[A-Z][A-Z0-9]*|[ \t-]+[A-Z]\d*(?![A-Z0-9]))?/);
  return (code?code[0]:text).replace(/[^A-Z0-9]/g,'');
}
async function lookupWarehouseMapAddresses(articles, cellResults=null){
  const unique=[...new Set(articles.map(article=>String(article||'').trim()).filter(Boolean))];
  const addresses=new Map();
  const searchable=[];
  for(const article of unique){
    if(article.length<=120&&normalizeMapArticleForUi(article))searchable.push(article);
    else addresses.set(article,'📍 Адрес не найден');
  }
  if(!searchable.length)return addresses;
  try{
    const user=auth.currentUser;
    if(!user)throw new Error('Not signed in');
    const token=await user.getIdToken();
    const chunks=[];
    for(let i=0;i<searchable.length;i+=100)chunks.push(searchable.slice(i,i+100));
    const responses=await Promise.all(chunks.map(async articles=>{
      let chunkToken=token,refreshed=false;
      for(let attempt=0;attempt<3;attempt++){
        try{
          const response=await fetch(WAREHOUSE_MAP_LOOKUP_URL,{
            method:'POST',
            headers:{'Authorization':'Bearer '+chunkToken,'Content-Type':'application/json'},
            cache:'no-store',
            body:JSON.stringify({articles})
          });
          if(response.status===401&&!refreshed){chunkToken=await user.getIdToken(true);refreshed=true;continue}
          if(!response.ok){const error=new Error('Warehouse Map lookup failed: '+response.status);error.status=response.status;if([429,502,503,504].includes(response.status)&&attempt<2){await new Promise(resolve=>setTimeout(resolve,350*(attempt+1)));continue}throw error}
          const data=await response.json();
          if(data?.ok!==true||!Array.isArray(data.results))throw new Error('Invalid Warehouse Map response');
          return data.results;
        }catch(error){
          if(error?.status||attempt>=2)throw error;
          await new Promise(resolve=>setTimeout(resolve,350*(attempt+1)));
        }
      }
      throw new Error('Warehouse Map lookup failed after retries');
    }));
    if(auth.currentUser!==user)throw new Error('Warehouse Map session changed');
    const resultMap=new Map(responses.flat().map(item=>[normalizeMapArticleForUi(item.article),item]));
    for(const article of searchable){
      const item=resultMap.get(normalizeMapArticleForUi(article));
      if(!item){addresses.set(article,'📍 Адрес не найден');continue}
      const locations=(item.locations||[]).map(location=>location.address).filter(Boolean);
      if(cellResults)cellResults.set(article,validMapCells(locations));
      const text=locations.length
        ?'📍 '+locations.join(', ')
        :(item.unaddressed?'📦 Без адреса':'📍 На карте не найдено');
      addresses.set(article,text);
    }
  }catch(error){
    console.warn('Warehouse Map address lookup unavailable:',error);
    const message=error?.status===403?'📍 Нет доступа к адресам хранения':'📍 Адрес временно недоступен';
    for(const article of searchable)addresses.set(article,message);
  }
  return addresses;
}
async function loadWarehouseMapAddresses(orderArticles){
  const elements=[...$('modalBody').querySelectorAll('[data-map-location-article]')];
  if(!elements.length)return;
  const cellResults=new Map();
  const addresses=await lookupWarehouseMapAddresses((orderArticles||[]).map(item=>item?.article),cellResults);
  for(const element of elements){
    const text=addresses.get(element.dataset.mapLocationArticle.trim());
    if(text&&element.isConnected){element.textContent=text.replace(/^(?:📍|📦)\s*/u,'');const button=element.closest('.order-article-view')?.querySelector('[data-map-article]');if(button)button.dataset.mapCells=(cellResults.get(element.dataset.mapLocationArticle.trim())||[]).join(',');}
  }
}
// Load only when explicitly requested; honor the current server snapshot and
// leave unknown/unmapped lines in the order rather than guessing their location.
async function openPickRoute(){
 const order=state.orders.find(o=>o.id===selectedId),uid=signedInUser?.uid;
 if(!order||!uid||!(state.role==='warehouse'||canManageUsers)||isShipmentLocked(order))return;
 if(!serverEntriesLoaded.has(order.id)){toast('Дождитесь загрузки истории и дефектов заказа.');return;}
 const progress=assemblyProgress(order),baseline=order.articles.map(line=>({...line}));
 const lines=progress.lines.filter(line=>line.state==='remaining').map(line=>order.articles[line.index]);
 if(!lines.length){toast('Нет несобранных позиций для маршрута.');return;}
 if(lines.length>60){toast('Для маршрута поддерживается до 60 оставшихся позиций.');return;}
 showModal('Маршрут сборки','<p class="field-hint" id="pickRouteStatus">Ищем адреса оставшихся деталей…</p>',[button('Назад к заказу','back-detail')],'3D-КАРТА');
 const status=$('pickRouteStatus'),locations=new Map();
 await lookupWarehouseMapAddresses(lines.map(line=>line.article),locations);
 if(!status.isConnected||signedInUser?.uid!==uid||selectedId!==order.id)return;
 const current=state.orders.find(o=>o.id===order.id);
 if(!current||isShipmentLocked(current)||!articlesContentEqual(current.articles||[],baseline)){status.textContent='Заказ изменился. Вернитесь в карточку и повторите.';return;}
 const {targets,missing}=buildPickTargets(current,assemblyProgress(current),locations);
 status.innerHTML=`<b>Позиции с адресом: ${targets.length}</b>${missing.length?`<div class="danger-note">Без адреса на 3D-карте: ${missing.map(item=>esc(item.article)+' × '+item.quantity).join(', ')}. Соберите их отдельно.</div>`:''}<p>Карта рассчитает последовательность по проходам от выбранной улицы. Наличие и количество в ячейке нужно проверить на месте.</p>`;
 if(!targets.length)return;
 const url=warehousePickRouteUrl(targets,current.id,location.origin);
 if(url.length>18000){status.append(' Слишком много адресов для ссылки. Используйте отдельные позиции.');return;}
 const start=document.createElement('button');start.type='button';start.className='primary-button';start.textContent='Открыть маршрут 3D →';
 start.onclick=async()=>{if(signedInUser?.uid!==uid)return;start.disabled=true;await toggleAssemblyProgress(current.id);if(start.isConnected&&signedInUser?.uid===uid&&selectedId===current.id)location.assign(url);};status.after(start);
}

async function openArticleDefectHistory(index){
 const order=state.orders.find(o=>o.id===selectedId),uid=signedInUser?.uid;
 const article=order?.articles?.[index]?.article,key=articleHistoryKey(article);
 if(!uid||!key)return;
 showModal('История брака',`<section class="article-defect-history"><h3>${esc(mapArticleQuery(article))}</h3><p id="articleDefectStatus" role="status">Ищем дефекты в индексе…</p><div id="articleDefectResults"></div></section>`,[button('Назад к заказу','back-detail')],'ИСТОРИЯ АРТИКУЛА');
 const status=$('articleDefectStatus'),results=$('articleDefectResults');
 const active=()=>status.isConnected&&signedInUser?.uid===uid;
 try{
  let response;
  while(active()){
   response=(await searchHistoryCallable({mode:'defects',article})).data;
   if(!active())return;
   if(response.ready)break;
   status.textContent='Индекс истории создаётся · '+(response.indexedOrders||0)+' заказов обработано. Повтор через 5 секунд…';
   await new Promise(resolve=>setTimeout(resolve,5000));
  }
  if(!active())return;
  const found=(response.rows||[]).map(({order,entry})=>({order,entry:entryFromCloud(entry.id,entry)})),failed=0;
  found.sort((a,b)=>(asDate(b.entry.createdAt)?.getTime()||0)-(asDate(a.entry.createdAt)?.getTime()||0));
  status.textContent='Дефектов: '+found.length+' · Заказов: '+new Set(found.map(x=>x.order.id)).size+(failed?' · Не проверено заказов: '+failed:' · История доступных заказов');
  results.innerHTML=found.map(({order:o,entry:e})=>{const detail=splitDefectDescription(e.text),decision=e.decision||'Ожидает решения';return `<article class="article-defect-record"><header><b>Заказ № ${esc(o.number)}</b><span>${esc(fmtDateTime(e.createdAt))}</span></header><small>${esc(e.author||'Сотрудник')} · ${esc(decision)}</small>${detail.type?`<span class="smart-defect-type">${esc(detail.type)}</span>`:''}<p>${esc(detail.description||'Без описания')}</p>${e.decisionText?`<p class="field-hint">Решение: ${esc(e.decisionText)}</p>`:''}${e.photos?.length?`<div class="photo-grid">${e.photos.map(p=>`<img ${orderPreviewSource(p)} data-photo="${esc(p)}" alt="Фото дефекта" loading="lazy" decoding="async">`).join('')}</div>`:''}${button('Открыть заказ','open-defect-history-order:'+o.id+':'+e.id,'small-button primary-soft')}</article>`;}).join('')||'<p class="field-hint">'+(failed?'Ничего не найдено в проверенных заказах.':'По этому артикулу дефекты не найдены.')+'</p>';
 }catch(error){if(active())status.textContent=error.message||'Не удалось загрузить историю брака.';}
}

function wireHistoryFilters(history, prior) {
 const input=$('timelineQuery'), select=$('timelineKind'), summary=$('timelineMatches');
 const titles=new Map(history.map(event=>[event.kind,event.title]));
 for(const [kind,title] of titles)select.add(new Option(title,kind));
 input.value=prior?.query||'';select.value=titles.has(prior?.kind)?prior.kind:'';
 const nodes=[...$('modalBody').querySelectorAll('[data-order-history-id]')];
 const texts=history.map(event=>eventSearchText(event,searchDate));
 function apply(){
   let count=0;
   nodes.forEach((node,i)=>{
     node.hidden=Boolean((select.value&&history[i].kind!==select.value)||!matchesSearch(texts[i],input.value));
     if(!node.hidden)count++;
   });
   summary.textContent='Показано событий: '+count+' из '+history.length;
 }
 input.addEventListener('input',apply);select.addEventListener('change',apply);apply();
 if(prior?.focused){input.focus({preventScroll:true});input.setSelectionRange(prior.start,prior.end);}
}
function setOrderCardTab(target,{scroll=true,focus=false}={}){
 const body=$('modalBody'),nav=$('orderCardJump');
 if(!nav)return false;
 const controls=[...nav.querySelectorAll('[data-order-jump]')];
 const picked=controls.find(control=>control.dataset.orderJump===target);
 if(!picked||!$(target))return false;
 for(const control of controls){
  const active=control===picked,panel=$(control.dataset.orderJump);
  control.setAttribute('aria-selected',String(active));
  control.tabIndex=active?0:-1;
  if(panel)panel.hidden=!active;
 }
 modal.dataset.orderCardTab=target;
 if(scroll)body.scrollTop=0;
 if(focus)picked.focus({preventScroll:true});
 return true;
}
function wireOrderCardNavigation(initialTab='orderCardActions'){
 const body=$('modalBody'),nav=$('orderCardJump');
 if(!nav)return;
 const controls=[...nav.querySelectorAll('[data-order-jump]')];
 for(const [i,control] of controls.entries()){
  control.onclick=()=>setOrderCardTab(control.dataset.orderJump);
  control.onkeydown=event=>{
   let destination;
   if(event.key==='ArrowRight')destination=(i+1)%controls.length;
   else if(event.key==='ArrowLeft')destination=(i+controls.length-1)%controls.length;
   else if(event.key==='Home')destination=0;
   else if(event.key==='End')destination=controls.length-1;
   else return;
   event.preventDefault();setOrderCardTab(controls[destination].dataset.orderJump,{focus:true});
  };
 }
 for(const control of body.querySelectorAll('[data-order-open-tab]')){
  control.onclick=()=>{
   if(!setOrderCardTab(control.dataset.orderOpenTab,{focus:true}))return;
  };
 }
 if(!setOrderCardTab(initialTab,{scroll:false}))setOrderCardTab('orderCardActions',{scroll:false});
}
async function copyOrderArticle(index){
 const order=state.orders.find(o=>o.id===selectedId),article=mapArticleQuery(order?.articles?.[index]?.article);
 if(!article)return;
 try{await navigator.clipboard.writeText(article);toast('Артикул скопирован: '+article);}
 catch{toast('Не удалось скопировать артикул.');}
}
function renderOrderHistoryItem(event,o,{isDirector,isManager,isWarehouse,shipmentLocked,overview=false}){
 const eventTime=event.createdAt?`<time datetime="${esc(event.createdAt.toISOString())}">${esc(fmtDateTime(event.createdAt))}</time>`:'<span>Время не указано</span>';
 const returnRecord=event.returnRecord;
 const returnActions=returnRecord&&returnRecord.status!=='cancelled'&&canManageUsers?button('Отменить возврат','cancel-return:'+o.id+':'+returnRecord.id,'small-button danger'):'';
 if(!event.entry)return `<article data-order-history-id="${esc(event.id)}" class="timeline-item order-history-milestone"><div class="order-history-event-title">${esc(event.title)}</div><div class="timeline-top"><span><b>${esc(event.author)}</b> · ${eventTime}</span></div>${event.text&&event.text!==event.title?`<div class="timeline-text">${renderChatText(event.text)}</div>`:''}${returnActions}</article>`;
 const e=event.entry;
 const replyTarget=(o.entries||[]).find(x=>x.id===e.replyToEntryId);const decisionLabel=e.decision==='Подтверждён'?'Одобрено':e.decision==='Отменён'?'Заказ отменён':e.decision==='Удалена из заказа'?'Позиция удалена из заказа':'Ожидает решения';const decidedBy=e.decidedByName||e.decidedBy||'';return `<article ${overview?`data-order-comment-id="${esc(e.id)}"`:`data-order-history-id="${esc(event.id)}" data-order-entry-id="${esc(e.id)}"`} class="timeline-item ${e.important?'timeline-item-important':''}"><div class="order-history-event-title">${esc(event.title)}</div><div class="timeline-top"><span><b>${esc(event.author)}</b> · ${eventTime}${e.important?' <span class="important-message-mark" title="Важное сообщение">❗ ВАЖНО</span>':''}</span><span style="display:flex;align-items:center;gap:7px"><span class="timeline-type">${esc(({defect:'ДЕФЕКТ',question:'ВОПРОС',decision:'РЕШЕНИЕ',comment:'КОММЕНТАРИЙ',viewed:'ПРОСМОТРЕНО',system:'СОБЫТИЕ',return:'ВОЗВРАТ'})[e.kind]||'ЗАПИСЬ')}</span>${isDirector?`<button class="row-menu" title="Удалить запись (директор)" data-action="delete-entry:${e.id}">×</button>`:''}</span></div>${e.replyToEntryId?`<div class="timeline-reply-reference"><b>Ответ для ${esc(e.replyToAuthorName||replyTarget?.author||'Сотрудника')}</b><div>${esc(String(e.replyToText||replyTarget?.text||'').slice(0,220))}${String(e.replyToText||replyTarget?.text||'').length>220?'…':''}</div></div>`:''}${e.article&&e.kind!=='defect'?`<div class="timeline-article">Артикул: ${esc(e.article)}</div>`:''}${e.kind!=='defect'&&e.text&&(overview||e.text!==event.title)?'<div class="timeline-text">'+renderChatText(e.text)+'</div>':''}${e.kind==='comment'?button('↩ Ответить','reply-entry:'+e.id,'small-button primary-soft timeline-reply-button'):''}${e.kind!=='defect'&&e.photos?.length?`<div class="photo-grid">${e.photos.map(p=>`<div class="order-photo-share"><img ${orderPreviewSource(p)} loading="lazy" decoding="async" alt="Фото к записи" data-photo="${esc(p)}"><button type="button" class="small-button primary-soft" data-viber-photo="${esc(p)}" data-viber-context="${esc('Комментарий · заказ № '+o.number)}">Отправить в Viber</button></div>`).join('')}</div>`:''}${e.kind==='defect'?`<section class="defect-comment-box ${e.decision?'defect-comment-resolved':'defect-comment-pending'}"><div class="defect-comment-heading"><b>⚠ Дефект детали</b><span class="defect-comment-status">${esc(decisionLabel)}</span></div><div class="defect-comment-article">Артикул: <b>${esc(e.article||'Не указан')}</b>${Number.isInteger(e.articleIndex)?(e.articleIndex>=0?' · позиция '+(e.articleIndex+1):' · позиция удалена из состава'):''}</div>${splitDefectDescription(e.text).type?`<span class="smart-defect-type">${esc(splitDefectDescription(e.text).type)}</span>`:''}<div class="defect-comment-description">${esc(splitDefectDescription(e.text).description||'Описание дефекта не добавлено.')}</div>${e.photos?.length?`<div class="defect-comment-photos">${e.photos.map((p,n)=>`<div class="order-photo-share"><img ${orderPreviewSource(p)} loading="lazy" decoding="async" alt="Фото дефекта ${n+1}" data-photo="${esc(p)}"><button type="button" class="small-button primary-soft" data-viber-photo="${esc(p)}" data-viber-context="${esc(o.client||'Клиент')}">Отправить в Viber</button></div>`).join('')}</div>`:'<div class="defect-comment-no-photos">Фотографии не приложены</div>'}${e.decision?`<div class="defect-comment-decision">Решение: <b>${esc(decisionLabel)}</b>${decidedBy?` · ${esc(decidedBy)}`:''}${e.decisionText?`<p>${esc(e.decisionText)}</p>`:''}</div>`:''}<button type="button" class="small-button primary-soft damage-open" data-review-id="${esc(e.id)}">${!e.decision&&!shipmentLocked&&(isManager||canManageUsers)?'Рассмотреть дефект':'Открыть дефект'}</button></section>`:''}${returnActions}</article>`
}
// Display-only icons and article formatting; keep the original article value for every action.
function orderCardIcon(name){
 const paths={
  more:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  truck:'<path d="M3 5h12v12H3zM15 9h4l3 4v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  wallet:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18m-5 5h2"/>',
  warning:'<path d="M12 3 2 21h20L12 3Zm0 6v5m0 3v.2"/>',
  check:'<path d="m5 12 4 4L19 6"/>'
 };
 return '<svg class="order-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||'')+'</svg>';
}
function orderArticleDisplay(value){
 const full=String(value||'').normalize('NFKC').trim().replace(/\s+/g,' ');
 const code=mapArticleQuery(full);
 return {code:code||full,description:code&&full.startsWith(code+' ')?full.slice(code.length+1):''};
}
function orderDeliverySummary(order){
 const {paymentType,deliveryAddress,mainComment}=storedOrderDeliveryDetails(order);
 const deliveryLabel=orderDeliveryLabels[order.deliveryType||'city']||'Не указана';
 return `<section class="order-delivery-summary order-card-delivery" aria-label="Доставка и оплата"><div class="order-card-info-grid"><div class="order-card-info">${orderCardIcon('truck')}<small>Доставка</small><b>${esc(deliveryLabel)}</b></div><div class="order-card-info">${orderCardIcon('wallet')}<small>Оплата</small><b>${esc(orderPaymentLabel(paymentType))}</b></div></div>${deliveryAddress||mainComment?`<div class="order-card-details">${deliveryAddress?`<div><small>Адрес доставки</small><b>${esc(deliveryAddress)}</b></div>`:''}${mainComment?`<div><small>Основной комментарий</small><p>${esc(mainComment)}</p></div>`:''}</div>`:''}</section>`;
}
function openOrder(id,{fromForm=false,tab=null}={}){
 const sameCard=!modal.hidden&&modal.dataset.orderDetail===id;
 const priorTab=(!modal.hidden&&modal.dataset.orderCardTabOrder===id&&(sameCard||fromForm||selectedId===id))?(modal.dataset.orderCardTab==='orderCardArticles'?'orderCardActions':modal.dataset.orderCardTab):null;
 const initialTab=pendingOrderEntryFocus?.orderId===id?'orderCardHistory':(tab==='orderCardArticles'?'orderCardActions':tab)||priorTab||'orderCardActions';
 const priorScroll=sameCard&&priorTab===initialTab&&!pendingOrderEntryFocus?$('modalBody').scrollTop:null;
 const priorMenuOpen=sameCard&&!!$('orderCardManagement')?.open;
const o=state.orders.find(x=>x.id===id);if(!o){if(id&&signedInUser&&pendingNotificationLoadId!==id){pendingNotificationOrderId=id;void openPendingNotificationOrder();}return;}if(selectedId&&selectedId!==id){entryUnsubscribes.get(selectedId)?.();entryUnsubscribes.delete(selectedId);}watchOrderEntries(id);if(!fromForm&&!modal.hidden&&!orderReturnModalSnapshot&&!/^Заказ №/.test($('modalTitle').textContent)){orderReturnModalSnapshot={title:$('modalTitle').textContent,eyebrow:$('modalEyebrow').textContent,body:$('modalBody').innerHTML,foot:$('modalFoot').innerHTML,noticeSearch:$('notificationSearch')?.value||'',noticeFilter:$('notificationFilter')?.value||'',directChatPeer:$('modalTitle').textContent==='Личный чат'?directChatTarget:null,directChatThreadId:directChatActiveThreadId};}selectedId=id;const isManager=isManagerRole()||canManageUsers,isWarehouse=state.role==='warehouse'||canManageUsers,isDirector=state.role==='director',hasOpenDefect=hasPendingDefect(o),shipmentLocked=isShipmentLocked(o);const locked=shipmentLocked;const lockedButton=(label,action,cls='small-button',reason='Недоступно для вашей роли')=>'<button type="button" class="'+cls+' role-action-locked" disabled aria-disabled="true" title="'+esc(reason)+'"><span class="role-action-ban" aria-hidden="true">🚫</span>'+label+'</button>';const actionButton=(label,action,cls,allowed,reason)=>allowed?button(label,action,cls):lockedButton(label,action,cls,reason);const actions=[
 actionButton('📋 Менеджер','open-manager-actions','small-button action-category manager-category',isManager&&!locked,'Доступно менеджерам, бухгалтерам и администраторам'),
 actionButton('📦 Кладовщик','open-warehouse-actions','small-button action-category warehouse-category',isWarehouse&&!locked,'Доступно кладовщику и администраторам'),
 actionButton('✎ Редактировать заказ','open-edit-menu','small-button neutral-edit-button',!locked,'Редактирование недоступно после отгрузки'),
 actionButton('↩ Возврат товара','open-return','small-button primary-soft',isWarehouse&&(!o.returnCancelled||canManageUsers)&&!locked,'Возврат доступен кладовщику и администраторам'),
 ...(!hasOpenDefect?[actionButton('🗑 Удалить карточку','delete-order','small-button danger',canManageUsers&&!locked,'Удалять заказы может только администратор или директор')]:[])
 ].join('');
 const attention=shipmentLocked?'<div class="danger-note order-card-attention">🔒 После отгрузки или статуса «Клиент забрал самовывозом» менеджер, бухгалтер и главный бухгалтер больше не могут редактировать, отменять или удалять заказ.</div>':hasOpenDefect?`<div class="damage-alert"><div><b>Ждут решения: ${unresolvedOrderDefects(o).length}</b><small>Можно продолжать сборку. Смена статуса пока недоступна.</small></div><button type="button" class="small-button" data-review-id="${esc(unresolvedOrderDefects(o)[0].id)}">Открыть дефекты</button></div>`:'';
 const progress=assemblyProgress(o);let articlesHtml=progress.remaining&&isWarehouse&&!shipmentLocked?`<button type="button" class="small-button good smart-pick-route" data-action="open-pick-route">${orderCardIcon('map')} 3D-маршрут сборки · ${progress.remaining} поз.</button>`:'';

if((o.articles||[]).length){
  articlesHtml+='<div class="order-articles-list">'+o.articles.map((x,i)=>{
    const collected=x.collected===true;const itemDefects=(o.entries||[]).filter(e=>e.kind==='defect'&&!['Удалена из заказа','Отменён'].includes(e.decision)&&(Number.isInteger(e.articleIndex)?e.articleIndex===i:e.article===x.article));const removedByDefect=(o.entries||[]).some(e=>e.kind==='defect'&&e.decision==='Удалена из заказа'&&(Number.isInteger(e.articleIndex)?e.articleIndex===i:e.article===x.article));
    const collectedControl=removedByDefect
      ?'<span class="field-hint">Не участвует в сборке</span>'
      :(isWarehouse||isManager)&&!shipmentLocked
        ?button(collected?orderCardIcon('check')+' Собрано':'📷 Собрать','toggle-collected:'+i,'small-button '+(collected?'good':'primary-soft')).replace('<button ','<button aria-pressed="'+String(collected)+'" ')
          +(collected?button('＋ Фото','collect-add:'+i,'small-button primary-soft'):button('Без фото','collect-no-photo:'+i,'small-button')+button('Галерея','collect-gallery:'+i,'small-button primary-soft'))
        :'<button type="button" class="small-button role-action-locked" disabled aria-disabled="true" title="Сборка недоступна для этого заказа или вашей роли"><span class="role-action-ban" aria-hidden="true">🚫</span>'+(collected?'✓ Собрано':'☐ Собрано')+'</button>';
    const pendingItemDefect=itemDefects.some(e=>!e.decision),display=orderArticleDisplay(x.article);
    const stateText=removedByDefect?'Не отгружается':pendingItemDefect?'':progress.lines[i].state==='ready'&&!collected?'Готово':'';
    const defectButton=isWarehouse&&!shipmentLocked&&!removedByDefect&&!pendingItemDefect?button(orderCardIcon('warning')+' Дефект','add-defect:'+i,'small-button danger'):'';
    return `<div data-article-value="${esc(x.article)}" data-assembly-state="${progress.lines[i].state}" class="order-article-view ${collected?'article-collected':''}${removedByDefect?' article-removed':''}${pendingItemDefect?' article-defect-pending':''}"${pendingItemDefect?' data-defect-article="'+i+'"':''}>
      <div class="article-main"><div class="order-article-identity"><b>${esc(display.code)}</b><button type="button" class="article-copy-button" data-action="copy-order-article:${i}" aria-label="Копировать артикул" title="Копировать артикул">${orderCardIcon('copy')}</button><span class="order-article-quantity">${Number(x.quantity)||1} шт.</span></div>
      ${display.description?'<div class="order-article-description">'+esc(display.description)+'</div>':''}
      <div class="order-article-location">${orderCardIcon('pin')}<small class="warehouse-map-address" data-map-location-article="${esc(String(x.article||''))}">Адрес: загружается…</small></div>
      ${collectionPhotosHtml(o,x,i)}
      ${itemDefects.length||removedByDefect||stateText?`<div class="order-article-state">${itemDefects.length?`<button type="button" class="small-button damage-open" data-review-id="${esc((itemDefects.find(e=>!e.decision)||itemDefects[0]).id)}">${pendingItemDefect?(isManager||canManageUsers?'Рассмотреть дефект':'Открыть дефект'):'Дефект одобрен'}</button>`:''}${removedByDefect?'<span class="removed-article-badge">УДАЛЕНА ИЗ ЗАКАЗА</span>':''}${stateText?'<small>'+stateText+'</small>':''}</div>`:''}
      </div><div class="order-article-controls">${collectedControl}<button type="button" class="small-button primary-soft" data-action="show-on-map" data-map-index="${i}" data-map-article="${esc(String(x.article||''))}">${orderCardIcon('map')} 3D-карта</button>${defectButton}<details class="order-article-menu"><summary aria-label="Дополнительные действия с артикулом" title="Дополнительные действия">${orderCardIcon('more')}</summary><div class="order-article-menu-content">${button('История брака','article-defect-history:'+i,'small-button primary-soft')}</div></details></div>
    </div>`;
  }).join('')+'</div>';
}else{
  articlesHtml+='<div class="danger-note">Артикулы не указаны.</div>';
}
const oldQuery=$('timelineQuery');
const priorFilters=sameCard&&oldQuery&&!pendingOrderEntryFocus?{query:oldQuery.value,kind:$('timelineKind').value,focused:initialTab==='orderCardHistory'&&document.activeElement===oldQuery,start:oldQuery.selectionStart,end:oldQuery.selectionEnd}:null;
const historyLoaded=serverEntriesLoaded.has(id),history=buildOrderHistory(o,{historyLoaded,staffDirectory}),times=orderWorkflowTimes(history),createdEvent=history.find(event=>event.kind==='created');const entries=history.map(event=>renderOrderHistoryItem(event,o,{isDirector,isManager,isWarehouse,shipmentLocked}).replace('<article ',`<article data-event-kind="${esc(event.kind)}" `)).join('');const timingHtml=historyLoaded?`<div class="workflow-times">${[[ 'Сборка (последний этап)',times.assembly],['От создания до сборки',times.toAssembled],['От создания до отгрузки',times.toShipment]].map(([label,time])=>`<div><small>${label}</small><b>${esc(formatWorkflowDuration(time))}</b></div>`).join('')}</div>`:'';const reviewed=(o.entries||[]).some(e=>e.kind==='viewed');let badge=reviewed?'<span class="status-pill status-neutral">Просмотрен менеджером</span>':'';const progressHeader=`<div class="order-card-progress"><div class="order-card-progress-label"><b>${progress.total&&progress.ready===progress.total?orderCardIcon('check')+' Сборка завершена':'Сборка'}</b><strong>${progress.ready}/${progress.total} <span>поз.</span></strong></div><progress max="100" value="${progress.percent}" aria-label="Прогресс сборки"></progress>${progress.readyUnits!==progress.ready||progress.totalUnits!==progress.total||progress.defects||progress.removed?`<div class="order-card-progress-meta">${progress.readyUnits!==progress.ready||progress.totalUnits!==progress.total?`<span>${progress.readyUnits}/${progress.totalUnits} шт.</span>`:''}${progress.defects?`<span class="smart-warning">⚠ Дефекты: ${progress.defects}</span>`:''}${progress.removed?`<span>Исключено: ${progress.removed}</span>`:''}</div>`:''}</div>`;
 const quickShip=canQuickShipOrder(o);
 const comments=history.filter(event=>event.kind==='comment'&&event.entry);
 const commentsHtml=`<section class="order-card-comments" aria-labelledby="orderCardCommentsTitle"><div class="order-card-comments-heading"><h3 id="orderCardCommentsTitle">Комментарии</h3><span>${comments.length}</span></div>${!historyLoaded?'<p class="order-history-loading" role="status">Загружаем комментарии…</p>':''}${comments.length?`<div class="order-card-comment-list">${comments.map(event=>renderOrderHistoryItem(event,o,{isDirector,isManager,isWarehouse,shipmentLocked,overview:true})).join('')}</div>`:historyLoaded?'<p class="order-card-comments-empty">Пока нет комментариев</p>':''}</section>`;
 showModal(`Заказ № ${o.number}`,`<div class="order-card-workspace">
  <div class="order-detail-head order-card-heading"><div class="order-card-client"><button type="button" class="detail-number detail-client-link" data-open-client-card="${esc(o.client)}" data-open-client-id="${esc(o.clientId||'')}" title="Открыть карточку клиента">${esc(o.client)}</button><div class="detail-meta"><div class="detail-meta-line order-created-by"><b>Создал:</b> ${esc(getOrderCreator(o,{staffDirectory}))} · ${fmtDateTime(createdEvent?.createdAt)}</div></div></div><div class="order-card-status">${statusPill(o.status)}${assemblyIndicator(o)}${badge}</div></div>
  <details class="order-card-management" id="orderCardManagement"${priorMenuOpen?' open':''}><summary aria-label="Управление заказом" title="Управление заказом">${orderCardIcon('more')}</summary><div class="order-card-management-list">${actions}</div></details>
  ${progressHeader}
  <nav id="orderCardJump" class="order-card-jump order-card-tabs" role="tablist" aria-label="Разделы карточки заказа">${[['orderCardActions','Заказ',''],['orderCardHistory','История',history.length]].map(([id,label,count])=>`<button id="tab-${id}" type="button" role="tab" aria-controls="${id}" aria-selected="false" tabindex="-1" data-order-jump="${id}">${label}${count!==''?` <b>${count}</b>`:''}</button>`).join('')}</nav>
  ${attention}
  <section id="orderCardActions" class="order-card-overview order-card-tab" role="tabpanel" aria-labelledby="tab-orderCardActions" hidden>
    ${orderDeliverySummary(o)}
    <section id="orderCardArticles" class="order-card-articles" aria-labelledby="orderCardArticlesTitle"><div class="order-card-articles-heading"><h3 id="orderCardArticlesTitle">Товары</h3><span>${(o.articles||[]).length} ${plural((o.articles||[]).length,'позиция','позиции','позиций')}</span></div>${articlesHtml}</section>
    ${commentsHtml}
  </section>
  <section id="orderCardHistory" class="order-history order-card-tab" role="tabpanel" aria-labelledby="tab-orderCardHistory" hidden><div class="order-history-heading"><h3 class="detail-section-title">История заказа</h3><span>${history.length} ${plural(history.length,'событие','события','событий')}</span></div>${!historyLoaded?'<p class="order-history-loading" role="status">Загружаем события и комментарии…</p>':''}${timingHtml}<div class="order-search-fields"><label>Поиск в истории<input type="search" id="timelineQuery" placeholder="Сотрудник, текст, артикул…"></label><label>Тип события<select id="timelineKind"><option value="">Все события</option></select></label><small id="timelineMatches" role="status"></small></div><div class="timeline">${entries}</div></section>
 </div>`,[button('＋ Комментарий','add-comment',quickShip?'secondary-button':'primary-button'),...(quickShip?[button(orderCardIcon('truck')+' Отгрузить',isManagerRole()?'set-manager-shipped':'set-shipped','primary-button order-card-ship-button')]:[])],'');
 modal.dataset.orderDetail=id;modal.dataset.orderCardTabOrder=id;
 wireOrderCardNavigation(initialTab);wireHistoryFilters(history,priorFilters);
 if(priorScroll!==null)$('modalBody').scrollTop=priorScroll;else $('modalBody').scrollTop=0;
 mountCollectionProgress(id);
 loadWarehouseMapAddresses(o.articles);focusPendingOrderEntry();
}


function openOrderActionCategory(category){const o=state.orders.find(x=>x.id===selectedId);if(o&&hasPendingDefect(o)){toast('Пока дефект не рассмотрен, смена статуса недоступна. Сборку и редактирование можно продолжать.');return;}const isManager=isManagerRole()||canManageUsers;const warehouseActions=[...(state.role==='warehouse'||canManageUsers?[...(o&&canTransitionOrderStatus({role:state.role,isAdmin:canManageUsers,currentStatus:o.status,nextStatus:'Собран'})?[button('Собран','set-assembled','small-button warehouse-status-assembled')]:[]),button('Отгружен кладовщиком','set-status:Отгружен кладовщиком','small-button shipped')]:[]),button('Камянское','set-status:Камянское','small-button warehouse-status-kamenskoye'),button('Под вопросом','set-status:Под вопросом','small-button warehouse-status-question'),button('Ожидает самовывоза','set-status:Ожидает самовывоза','small-button warehouse-status-pickup-waiting'),button('Клиент забрал самовывозом','set-status:Клиент забрал самовывозом','small-button warehouse-status-pickup-done')];const managerActions=[...(isManager&&o&&canTransitionOrderStatus({role:state.role,isAdmin:canManageUsers,currentStatus:o.status,nextStatus:'Отгружен менеджером'})?[button('Отгружен менеджером','set-manager-shipped','small-button shipped')]:[]),button('Создан','set-status:Создан','small-button manager-status-created'),button('На согласовании','set-status:На согласовании','small-button manager-status-approval'),button('Одобрен на отгрузку клиенту','set-status:Одобрен на отгрузку клиенту','small-button manager-status-ready'),button('Перенесен','set-status:Перенесен','small-button manager-status-transferred'),button('Отменён','set-status:Отменён','small-button manager-status-cancel'),button('Ожидает оплаты','set-status:Ожидает оплаты','small-button manager-status-payment')];const title=category==='warehouse'?'Действия кладовщика':'Действия менеджера';const list=category==='warehouse'?warehouseActions:managerActions;showModal(title,`<div class="order-action-menu"><div class="order-action-menu-hint">${category==='warehouse'?'Статусы сборки и выдачи заказа.':'Статусы согласования и работы менеджера.'}</div><div class="order-action-menu-list">${list.join('')}</div></div>`,[button('Назад к заказу','back-detail')],category==='warehouse'?'КЛАДОВЩИК':'МЕНЕДЖЕР')}
function openEditMenu(){showModal('Редактировать заказ','<div class="field-hint">Выберите, что хотите изменить.</div>',[button('Редактировать данные','edit-order-info','small-button neutral-edit-button'),button('Редактировать артикулы','edit-articles','small-button neutral-edit-button'),button('Назад к заказу','back-detail','small-button')],'РЕДАКТИРОВАНИЕ ЗАКАЗА')}
function editOrderInfo(){const o=state.orders.find(x=>x.id===selectedId);if(!o)return;if(!canEditOrder(o)){toast('После отгрузки или получения заказа клиентом редактирование доступно только администратору и директору.');return;}showModal('Редактировать данные заказа',`<form id="editOrderInfoForm"><div class="field"><label for="editOrderNumber">Номер заказа *</label><input id="editOrderNumber" required autocomplete="off" value="${esc(o.number)}"></div><div class="field client-suggestion-wrap"><label for="editClientName">Имя клиента *</label><input id="editClientName" required autocomplete="off" value="${esc(o.client)}" data-client-id="${esc(o.clientId||'')}"><div id="editClientNameSuggestions" class="chat-mention-suggestions client-suggestions" hidden></div></div><div class="field"><label for="editDeliveryType">Вид доставки</label><select id="editDeliveryType"><option value="city"${(o.deliveryType||'city')==='city'?' selected':''}>Доставка по городу</option><option value="kamyanske"${o.deliveryType==='kamyanske'?' selected':''}>Доставка в Камянское</option><option value="pickup"${o.deliveryType==='pickup'?' selected':''}>Самовывоз</option><option value="post"${o.deliveryType==='post'?' selected':''}>Доставка почтой</option></select></div>${orderDeliveryFields(o)}<span class="field-hint">Изменения сохранятся в карточке заказа и будут видны всем сотрудникам.</span></form>`,[button('Назад','back-detail'),button('Сохранить изменения','save-order-info','primary-button')],'ДАННЫЕ ЗАКАЗА')}
const orderEditsInFlight=new Set();
async function saveOrderInfo(){
 const formDraft=activeOrderFormDraft;persistOrderFormDraft();if(formDraft?.conflict){toast('Заказ изменился. Сбросьте устаревший черновик перед сохранением.');return;}
 const o=state.orders.find(order=>order.id===selectedId);if(!o||!signedInUser||orderEditsInFlight.has(o.id))return;
 if(!canEditOrder(o)){toast('После выдачи редактировать заказ может только администратор.');return;}
 const number=$('editOrderNumber').value.trim(),clientInput=$('editClientName'),client=clientInput.value.trim(),clientId=clientInput.dataset.clientId||(client===o.client?o.clientId||'':''),deliveryType=$('editDeliveryType').value;
 if(!number||!client){toast('Укажите номер заказа и имя клиента.');return;}
 const delivery=readOrderDeliveryFields();if(!delivery)return;
 if(state.orders.some(order=>order.id!==o.id&&String(order.number).trim().toLowerCase()===number.toLowerCase())){toast('Карточка с таким номером уже существует.');return;}
 const feedback=startModalSave('save-order-info');if(!feedback)return;
 const expected=feedback.baseline||orderEditSnapshot(o),now=isoNow(),patch={number,client,clientId,deliveryType,...delivery,updatedAt:now,updatedBy:signedInUser.uid,updatedByName:profileName||roles[state.role]};
 const changes=[
  expected.number!==number?`номер: ${expected.number} → ${number}`:'',
  expected.client!==client?`клиент: ${expected.client} → ${client}`:'',
  expected.deliveryType!==deliveryType?`доставка: ${orderDeliveryLabels[expected.deliveryType]||'не указана'} → ${orderDeliveryLabels[deliveryType]}`:'',
  orderPaymentLabel(expected.paymentType)!==orderPaymentLabel(delivery.paymentType)?`оплата: ${orderPaymentLabel(expected.paymentType)} → ${orderPaymentLabel(delivery.paymentType)}`:'',
  (expected.deliveryAddress||'')!==delivery.deliveryAddress?`адрес: ${expected.deliveryAddress||'не указан'} → ${delivery.deliveryAddress||'не указан'}`:'',
  (expected.mainComment||'')!==delivery.mainComment?`основной комментарий: ${expected.mainComment||'пусто'} → ${delivery.mainComment||'пусто'}`:''
 ].filter(Boolean);
 const entry={id:crypto.randomUUID(),kind:'system',text:changes.length?`Данные заказа изменены: ${changes.join(', ')}`:'Данные заказа сохранены',authorId:signedInUser.uid,author:patch.updatedByName,createdAt:now,photos:[]};
 orderEditsInFlight.add(o.id);
 try{await commitOrderEdit(o,expected,patch,entry);feedback.success();clearOrderFormDraft(formDraft);render();toast('Данные заказа сохранены.');void queuePush(client,'Данные заказа изменены',signedInUser.uid,o.id,'site','editing');if(feedback.isCurrent()&&selectedId===o.id){openOrderAtEntry(o.id,'',true);}}
 catch(error){feedback.fail(error);toast(error.message||'Не удалось сохранить данные заказа.');}
 finally{orderEditsInFlight.delete(o.id);feedback.finish();}
}
function editArticles(){const o=state.orders.find(x=>x.id===selectedId);if(!o)return;if(!(state.role==='warehouse'||canManageUsers)||!canEditOrder(o)){toast('Оформлять дефекты может кладовщик или администратор доступного заказа.');return;}showModal(`Артикулы заказа № ${o.number}`,`<div class="field"><label>Состав заказа</label>${articlesEditorHtml(o.articles||[])}<span class="field-hint">Добавляйте новые позиции, меняйте количество или удаляйте ненужные.</span></div>`,[button('Назад','back-detail'),button('Сохранить артикулы','save-articles','primary-button')],'СОСТАВ ЗАКАЗА')}
function isArticleRemovedByDefect(o,index,item){
  return (o?.entries||[]).some(entry=>
    entry.kind==='defect'&&entry.decision==='Удалена из заказа'&&
    (Number.isInteger(entry.articleIndex)?entry.articleIndex===index:entry.article===item?.article)
  );
}
const collectionWritesInFlight=new Set();
function canAutoStartAssembly(order,entries=[],index=null){
 if(!order||order.assemblyInProgress===true||!['Создан','Дефект','Под вопросом','На согласовании','Одобрен на отгрузку клиенту','Ожидает оплаты','Камянское'].includes(order.status))return false;
 if(!order.articles?.length||areOrderArticlesReady(order.articles,entries))return false;
 if(index===null)return true;
 const item=order.articles[index];
 return !!item&&!item.collected&&!entries.some(e=>e.kind==='defect'&&(Number.isInteger(e.articleIndex)?e.articleIndex===index:e.article===item.article)&&['Удалена из заказа','Подтверждён'].includes(e.decision));
}
function autoAssemblyStartPatch(current,now,actorId,actorName){
 return {assemblyInProgress:true,assemblyStartedAt:current.assemblyStartedAt||now,assemblyStartedBy:current.assemblyStartedBy||actorId,assemblyStartedByName:current.assemblyStartedByName||actorName};
}

function collectionPhotosHtml(order,item,index){
  const photos=collectionPhotoUrls(order,item,index);
  if(!photos.length)return '';
  return '<small class="collection-count">Фото сборки · '+photos.length+'</small>'+collectionGrid(photos,item);
}
function collectionPhotoUrls(order,item,index){
  return (order.entries||[]).filter(entry=>entry.kind==='system'&&entry.articleIndex===index&&entry.article===item.article)
    .flatMap(entry=>entry.photos||[]).filter(url=>typeof url==='string'&&url.startsWith('https://'));
}
function collectionGrid(photos,item){
  return '<div class="photo-grid" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">'+photos.map((url,n)=>
    `<button type="button" class="collection-photo-open" style="display:block;padding:0;border:0;background:transparent;cursor:zoom-in" data-photo="${esc(url)}"><img loading="lazy" decoding="async" style="display:block;width:108px;height:108px;object-fit:cover" ${orderPreviewSource(url)} alt="Фото сборки ${esc(item.article)}, ${n+1}"></button>`
  ).join('')+'</div>';
}

// A fragment keeps the full-size URL usable by older clients and is never
// sent to Storage. The preview has its own download token and sibling path.
function orderPreviewUrl(original){
 if(typeof original!=='string'||!original.includes('#preview='))return original;
 try{
  const url=new URL(original);
  const match=/^#preview=([a-zA-Z0-9_-]{8,128})$/.exec(url.hash);
  if(!match||url.origin!=='https://firebasestorage.googleapis.com'||
     !/^\/v0\/b\/[^/]+\/o\/orders%2f.+\.jpg$/i.test(url.pathname))return original;
  url.hash='';
  url.pathname=url.pathname.replace(/\.jpg$/i,'.preview.jpg');
  url.searchParams.set('token',match[1]);
  return url.href;
 }catch{return original;}
}
function orderPreviewSource(original){
 const preview=orderPreviewUrl(original);
 return (preview!==original?'data-order-preview ':'')+'src="'+esc(preview)+'"';
}

const collectionProgress=new Map();
function mountCollectionProgress(orderId){
 const job=collectionProgress.get(orderId);
 if(!job||modal.hidden||modal.dataset.orderDetail!==orderId)return;
 const button=modal.querySelector?.('[data-action="toggle-collected:'+job.index+'"]');
 const row=button?.closest('.order-article-view');
 if(!row||row.dataset.articleValue!==job.article)return;
 const main=row.querySelector('.article-main');
 if(!main)return;
 main.append(job.panel);
 button.disabled=true;
 button.setAttribute('aria-busy','true');
 job.button=button;
 job.gallery=row.querySelector('[data-action="collect-gallery:'+job.index+'"]');
 if(job.gallery)job.gallery.disabled=true;
 job.noPhoto=row.querySelector('[data-action="collect-no-photo:'+job.index+'"]');
 if(job.noPhoto)job.noPhoto.disabled=true;
}
function startCollectionProgress(orderId,index,article){
 if(!modal.querySelector)return null;
 const panel=document.createElement('div');
 panel.className='collection-upload';
 panel.setAttribute('role','status');
 panel.innerHTML='<img hidden alt="Снимок позиции"><div><strong>Подготовка фото…</strong><progress max="100" aria-label="Загрузка фотографии"></progress></div>';
 const label=panel.querySelector('strong'),bar=panel.querySelector('progress'),img=panel.querySelector('img');
 const job={panel,index,article};
 collectionProgress.set(orderId,job);
 mountCollectionProgress(orderId);
 if(panel.isConnected)panel.scrollIntoView({block:'nearest'});
 let url='';
 return {
  preview(blob){
   if(url||collectionProgress.get(orderId)!==job)return;
   url=URL.createObjectURL(blob);
   img.src=url;
   img.hidden=false;
  },
  update({prepared,completed,percent}){
   if(!prepared)return;
   const measurable=percent>0&&percent<99&&!completed;
   label.textContent=completed?'Сохраняю в заказе…':percent>=99?'Проверяю загрузку…':measurable?'Загрузка фото · '+percent+'%':'Загружаю фото…';
   if(measurable)bar.value=percent;
   else bar.removeAttribute('value');
  },
  finish(){
   collectionProgress.delete(orderId);
   panel.remove();
   if(job.gallery)job.gallery.disabled=false;
   if(job.noPhoto)job.noPhoto.disabled=false;
   if(job.button){job.button.disabled=false;job.button.removeAttribute('aria-busy');}
   if(url)URL.revokeObjectURL(url);
  }
 };
}

function reviewCollectionPhoto(file,article,save){
 const dialog=document.createElement('dialog');
 if(typeof dialog.showModal!=='function')return save(file);
 dialog.className='collection-review';
 dialog.setAttribute('aria-label','Фото сборки');
 dialog.innerHTML=`<strong></strong><div class="shot-frame"><img alt="Фото товара"></div>
  <div><button type="button">↶ Влево</button><button type="button">↷ Вправо</button></div>
  <div><button type="button">Отмена</button><button type="button" disabled>Сохранить</button></div>`;
 const title=dialog.querySelector('strong'),img=dialog.querySelector('img');
 const [left,right,cancel,confirm]=dialog.querySelectorAll('button');
 title.textContent=article;
 let turns=0;
 function rotate(step){
  turns=(turns+step+4)%4;
  img.classList.toggle('sideways',turns%2===1);
  img.style.transform='rotate('+turns*90+'deg)';
 }
 img.onclick=()=>inspectPreview(img,turns);
 left.onclick=()=>rotate(-1);
 right.onclick=()=>rotate(1);
 cancel.onclick=()=>dialog.close();
 confirm.onclick=()=>dialog.close('save');
 dialog.onkeydown=event=>event.stopPropagation();
 const url=URL.createObjectURL(file);
 dialog.onclose=()=>{
  img.removeAttribute('src');
  URL.revokeObjectURL(url);
  dialog.remove();
  if(dialog.returnValue==='save')save(file,turns);
 };
 img.onload=()=>{confirm.disabled=false;};
 img.onerror=()=>{title.textContent='Не удалось открыть фото. Попробуйте ещё раз.';};
 document.body.append(dialog);
 dialog.showModal();
 img.src=url;
}

function pickCollectionFiles(camera,accept){
 const picker=document.createElement('input');
 picker.type='file';
 picker.accept='image/*';
 if(camera)picker.setAttribute('capture','environment');
 else picker.multiple=true;
 picker.onchange=()=>{if(picker.files?.length)return accept(Array.from(picker.files));};
 picker.click();
}

function reviewCollectionBatch(files,item,savedCount,save,{limit=Infinity}={}){
 const dialog=document.createElement('dialog');
 const limited=Number.isFinite(limit);
 if(files.length>limit)return toast('Выберите до '+limit+' фото одной детали.');
 if(typeof dialog.showModal!=='function')return files.length?save(files.map(file=>({file,turns:0}))):toast('Обновите браузер для добавления фото.');
 dialog.className='collection-review collection-batch';
 dialog.setAttribute('aria-label','Фото позиции');
 dialog.innerHTML=`<strong></strong><p aria-live="polite"></p>
  <div class="shot-frame"><img alt="Фото позиции"><span>Снимите деталь или выберите фото</span></div>
  <div class="shot-strip" aria-label="Выбранные фотографии"></div>
  <div class="shot-edit"><button type="button">↶ Влево</button><button type="button">↷ Вправо</button><button type="button">Убрать</button></div>
  <div><button type="button">📷 Камера</button><button type="button">＋ Галерея</button></div>
  <small role="status"></small>
  <div><button type="button">Отмена</button><button type="button">Сохранить</button></div>`;
 const get=selector=>dialog.querySelector(selector);
 const [left,right,remove,camera,gallery,cancel,confirm]=dialog.querySelectorAll('button');
 const strip=get('.shot-strip'),image=get('img'),status=get('small');
 const shots=[];
 let active=0,busy=false;
 get('strong').textContent=item.article;
 function render(){
  const shot=shots[active],count=shots.length;
  camera.disabled=gallery.disabled=count>=limit;
  get('p').textContent=limited?'Одна деталь · фото '+count+' из '+limit:'Фото '+(savedCount+count)+' / '+(item.quantity||1)+' шт.'+(savedCount?' · Уже сохранено '+savedCount:'');
  get('span').hidden=!!shot;
  image.hidden=!shot;
  if(shot){
   if(image.src!==shot.url)image.src=shot.url;
   image.style.transform='rotate('+shot.turns*90+'deg)';
   image.classList.toggle('sideways',shot.turns%2===1);
  }else image.removeAttribute('src');
  get('.shot-edit').hidden=strip.hidden=!count;
  confirm.disabled=!count;
  confirm.textContent=count?'Сохранить ('+count+')':'Сохранить';
  shots.forEach((s,i)=>{
   s.button.setAttribute('aria-pressed',String(i===active));
   s.button.setAttribute('aria-label','Фото '+(i+1)+' из '+count);
   s.button.firstChild.style.transform='rotate('+s.turns*90+'deg)';
  });
  if(shot)shot.button.scrollIntoView({inline:'nearest',block:'nearest'});
  status.textContent='';
 }
 function add(list){
  if(!dialog.open||busy)return;
  if(shots.length+list.length>limit){
   status.textContent='Можно добавить ещё '+(limit-shots.length)+' фото. Предыдущие снимки остались в подборке.';
   return;
  }
  active=shots.length;
  for(const file of list){
   const button=document.createElement('button'),thumb=document.createElement('img');
   const shot={file,url:URL.createObjectURL(file),turns:0,button};
   button.type='button';
   thumb.alt='';
   thumb.src=shot.url;
   button.append(thumb);
   button.onclick=()=>{active=shots.indexOf(shot);render();};
   strip.append(button);
   shots.push(shot);
  }
  render();
 }
 function rotate(step){
  const shot=shots[active];
  shot.turns=(shot.turns+step+4)%4;
  // A previously attempted upload may have cached this file at another angle.
  if(shot.attempted){shot.file=shot.file.slice(0,shot.file.size,shot.file.type);shot.attempted=false;}
  render();
 }
 image.onclick=()=>{if(!busy&&shots[active])inspectPreview(image,shots[active].turns);};
 image.onerror=()=>{status.textContent='Не удалось открыть фото. Уберите его и выберите другое.';};
 camera.onclick=()=>pickCollectionFiles(true,add);
 gallery.onclick=()=>pickCollectionFiles(false,add);
 left.onclick=()=>rotate(-1);
 right.onclick=()=>rotate(1);
 remove.onclick=()=>{
  const [shot]=shots.splice(active,1);
  shot.button.remove();
  URL.revokeObjectURL(shot.url);
  active=Math.max(0,Math.min(active,shots.length-1));
  render();
 };
 cancel.onclick=()=>dialog.close();
 dialog.oncancel=event=>{if(busy)event.preventDefault();};
 dialog.onkeydown=event=>event.stopPropagation();
 dialog.onclose=()=>{
  for(const shot of shots)URL.revokeObjectURL(shot.url);
  dialog.remove();
 };
 confirm.onclick=async()=>{
  if(busy||!shots.length)return;
  busy=true;
  dialog.setAttribute('aria-busy','true');
  dialog.querySelectorAll('button').forEach(b=>b.disabled=true);
  shots.forEach(shot=>shot.attempted=true);
  status.textContent='Подготовка фото…';
  let ok=false,failure='';
  try{ok=await save(shots,text=>status.textContent=text);}
  catch(error){failure=error.message;}
  if(ok){dialog.close();return;}
  busy=false;
  dialog.removeAttribute('aria-busy');
  dialog.querySelectorAll('button').forEach(b=>b.disabled=false);
  render();
  status.textContent=failure||'Фото не сохранены. Проверьте подключение и повторите.';
 };
 document.body.append(dialog);
 dialog.showModal();
 add(files);
}

function toggleArticleCollected(index,source='camera'){
  const o=state.orders.find(x=>x.id===selectedId);
  if(!o||!signedInUser||!(state.role==='warehouse'||canManageUsers||isManagerRole())||!Number.isInteger(index))return;
  const item=o.articles?.[index];
  if(!item)return;
  if(collectionWritesInFlight.has(o.id)){toast('Дождитесь сохранения предыдущей позиции.');return;}
  if(isArticleRemovedByDefect(o,index,item)){
    toast('Эта позиция удалена из заказа и не участвует в сборке.');return;
  }
  if(isShipmentLocked(o)){toast('Выданный заказ нельзя вернуть в сборку.');return;}
  const nextCollected=item.collected!==true;
  const actorId=signedInUser.uid,actorName=profileName||roles[state.role]||'Сотрудник';
  const originalArticles=normalizeArticles(o.articles);
  const append=source==='append';
  const ids=[];
  const save=(shots,feedback)=>saveCollection(o.id,index,originalArticles,actorId,actorName,shots,{append,feedback,ids});
  if(append){
    if(item.collected)return reviewCollectionBatch([],item,collectionPhotoUrls(o,item,index).length,save);
    return;
  }
  if(!nextCollected)return source==='camera'?save([]):undefined;
  if(source==='none')return saveCollection(o.id,index,originalArticles,actorId,actorName,[],{withoutPhoto:true});
  return pickCollectionFiles(source==='camera',files=>{
    if(item.quantity>1||files.length>1)return reviewCollectionBatch(files,item,0,save);
    return reviewCollectionPhoto(files[0],item.article,(file,turns=0)=>save([{file,turns}]));
  });
}

async function saveCollection(orderId,index,originalArticles,actorId,actorName,shots,{withoutPhoto=false,append=false,feedback,ids=[]}={}){
  const o=state.orders.find(order=>order.id===orderId),item=o?.articles?.[index];
  const nextCollected=append||!originalArticles[index].collected;
  if(collectionWritesInFlight.has(orderId)){toast('Дождитесь сохранения предыдущей позиции.');return;}
  if(!item||signedInUser?.uid!==actorId||!(state.role==='warehouse'||canManageUsers||isManagerRole())||
     !articlesContentEqual(o.articles,originalArticles)||isShipmentLocked(o)||isArticleRemovedByDefect(o,index,item)||
     (item.collected===true)!==originalArticles[index].collected){toast('Заказ изменился. Проверьте позицию ещё раз.');return;}
  if(nextCollected&&!shots.length&&!withoutPhoto)return;
  const statusEntryId=crypto.randomUUID(),assemblyEntryId=crypto.randomUUID(),assemblyFinishId=crypto.randomUUID();
  collectionWritesInFlight.add(o.id);
  let progress;
  try{
    if(shots.length&&!feedback)progress=startCollectionProgress(orderId,index,item.article);
    // Both Storage's transfer queue and Firestore entries accept up to five
    // photos. Commit all groups and the collection mark in one transaction.
    const groups=[];
    for(let offset=0;offset<shots.length||offset===0;offset+=5){
      const batch=shots.slice(offset,offset+5);
      const id=ids[groups.length]??=crypto.randomUUID();
      const photos=batch.length?await uploadPhotos(orderId,id,batch.map(s=>s.file),{
        turns:batch.length===1?batch[0].turns:batch.map(s=>s.turns),onPreview:progress?.preview||(feedback?()=>{}:undefined),
        onProgress:p=>{
          const completed=offset+p.completed,total=shots.length;
          const percent=Math.floor((offset*100+p.percent*batch.length)/total);
          progress?.update({prepared:offset+p.prepared,completed:completed===total,percent});
          feedback?.(completed===total?'Сохраняю в заказе…':'Загрузка · '+completed+' из '+total+' · '+percent+'%');
        }
      }):[];
      if(photos.length!==batch.length||photos.some(url=>!url))throw new Error('Не все фотографии загружены.');
      groups.push({id,photos});
    }
    assertPhotoSession(actorId);
    const result=await runTransaction(db,async transaction=>{
      const ref=doc(db,'orders',o.id),snap=await transaction.get(ref);
      if(!snap.exists())throw new Error('Заказ уже удалён.');
      const current=snap.data();
      if(isShipmentLocked(current))throw new Error('Заказ уже выдан. Обновите карточку.');
      if(!articlesContentEqual(current.articles||[],originalArticles))throw new Error('Состав заказа изменился. Откройте карточку заново.');
      const articles=normalizeArticles(current.articles||[]);
      const live=state.orders.find(order=>order.id===orderId);
      if(articles[index].collected!==originalArticles[index].collected)return null;
      if(!live||isArticleRemovedByDefect(live,index,articles[index]))
        throw new Error('Позиция уже изменена. Проверьте заказ.');
      articles[index].collected=nextCollected;
      const allCollected=areOrderArticlesReady(articles,live.entries);
      const now=isoNow();
      const patch={articles,updatedAt:now,updatedBy:actorId,updatedByName:actorName};
      const entries=groups.map(({id,photos},n)=>({
        id,kind:'system',article:articles[index].article,articleIndex:index,
        text:append||n?`Артикул ${item.article}: добавлены фото сборки (${photos.length}).`:
          `Артикул ${item.article}: ${nextCollected?(withoutPhoto?'собран без фото':'собран'):'снята отметка сборки'}.`,
        authorId:actorId,author:actorName,createdAt:now,photos
      }));
      if(append){
        delete patch.articles;
        transaction.update(ref,patch);
        for(const entry of entries)transaction.set(doc(db,'orders',o.id,'entries',entry.id),entryToCloud(entry));
        return {patch,entries};
      }
      const started=nextCollected&&canAutoStartAssembly(current,live.entries,index);
      if(started){
        Object.assign(patch,autoAssemblyStartPatch(current,now,actorId,actorName));
        entries.unshift({id:assemblyEntryId,kind:'system',text:'Начата сборка заказа.',authorId:actorId,author:actorName,createdAt:now,photos:[]});
      }
      // Preserve the existing automatic Created -> Assembled workflow.
      // Collection checkboxes must not overwrite a manager's later decision.
      if(allCollected&&current.status==='Создан'&&!hasPendingDefect(live)){
        Object.assign(patch,{status:'Собран',assembledAt:now,assemblyInProgress:false});
        entries.push({id:statusEntryId,kind:'system',text:'Заказ собран. Все позиции отмечены как собранные.',authorId:actorId,author:actorName,createdAt:now,photos:[]});
      }else if(!allCollected&&current.status==='Собран'){
        Object.assign(patch,{status:'Создан',assembledAt:''});
        entries.push({id:statusEntryId,kind:'system',text:'Заказ возвращён в сборку. Снята отметка сборки позиции.',authorId:actorId,author:actorName,createdAt:now,photos:[]});
      }
      if(allCollected&&patch.status!=='Собран'&&(current.assemblyInProgress===true||started)){
        patch.assemblyInProgress=false;
        entries.push({id:assemblyFinishId,kind:'system',text:'Сборка заказа завершена.',authorId:actorId,author:actorName,createdAt:now,photos:[]});
      }
      transaction.update(ref,patch);
      for(const entry of entries)transaction.set(doc(db,'orders',o.id,'entries',entry.id),entryToCloud(entry));
      return {patch,entries,started,becameAssembled:patch.status==='Собран'};
    });
    if(!result){toast('Позиция уже изменена. Проверьте заказ.');return;}
    progress?.finish();
    progress=null;
    if(nextCollected)toast((shots.length?'Сохранено фото: '+shots.length+' · ':'Собрано без фото · ')+item.article);
    const latest=state.orders.find(order=>order.id===o.id);
    if(latest){
      Object.assign(latest,result.patch);
      latest.entries=Array.isArray(latest.entries)?latest.entries:[];
      for(const entry of result.entries)if(!latest.entries.some(existing=>existing.id===entry.id))latest.entries.push(entry);
      serverCache.set(o.id,{...(serverCache.get(o.id)||latest),...latest,articles:latest.articles.map(article=>({...article})),entries:[...latest.entries]});
      saveOrdersCache();
    }
    render();
    if(selectedId===o.id&&!modal.hidden&&modal.dataset.orderDetail===o.id)openOrder(o.id);
    if(append)void writeAudit('Добавлены фото сборки',item.article+' · '+shots.length,o.id);
    else void writeAudit('Отметка сборки изменена',`Артикул ${item.article}: ${nextCollected?(withoutPhoto?'собран без фото':'собран'):'снята отметка сборки'}.`,o.id);
    if(result.started&&!result.becameAssembled&&result.patch.assemblyInProgress)void queuePush(`Начата сборка заказа № ${o.number}`,actorName+' приступил(а) к сборке заказа.',actorId,o.id,'site','assembly');
    if(result.becameAssembled)void queuePush(`Заказ № ${o.number} собран`,`Все позиции заказа № ${o.number} отмечены собранными.`,actorId,o.id,'site','assembly');
    return true;
  }catch(err){
    console.error('Не удалось изменить отметку сборки',err);
    toast('Не удалось сохранить отметку сборки: '+(err?.message||'проверьте подключение'));
  }finally{collectionWritesInFlight.delete(o.id);progress?.finish();}
}
async function toggleAssemblyProgress(autoOrderId=null,articleIndex=null){
  const automatic=autoOrderId!==null;
  const o=state.orders.find(x=>x.id===(automatic?autoOrderId:selectedId));
  if(!o||!signedInUser||collectionWritesInFlight.has(o.id))return;
  if(state.role!=='warehouse'&&!canManageUsers){toast('Начать или завершить сборку может кладовщик.');return;}
  if(isShipmentLocked(o)){toast('Выданный заказ нельзя вернуть в сборку.');return;}
  if(automatic&&!canAutoStartAssembly(o,o.entries,articleIndex))return;
  const next=automatic||o.assemblyInProgress!==true;
  const actorId=signedInUser.uid,actorName=profileName||roles[state.role]||'Сотрудник',entryId=crypto.randomUUID();
  collectionWritesInFlight.add(o.id);
  try{
    const result=await runTransaction(db,async transaction=>{
      const ref=doc(db,'orders',o.id),snap=await transaction.get(ref);
      if(!snap.exists())throw new Error('Заказ больше не существует.');
      const current=snap.data();
      if(isShipmentLocked(current))throw new Error('Выданный заказ нельзя вернуть в сборку.');
      if(automatic&&(!articlesContentEqual(current.articles||[],o.articles||[])||!canAutoStartAssembly(current,o.entries,articleIndex)))return null;
      if((current.assemblyInProgress===true)===next)return null;
      const now=isoNow();
      const patch={assemblyInProgress:next,assemblyStartedAt:current.assemblyStartedAt||(next?now:''),assemblyStartedBy:current.assemblyStartedBy||(next?actorId:''),assemblyStartedByName:current.assemblyStartedByName||(next?actorName:''),updatedAt:now,updatedBy:actorId,updatedByName:actorName};
      const entry={id:entryId,kind:'system',text:next?'Начата сборка заказа.':'Сборка заказа завершена.',authorId:actorId,author:actorName,createdAt:now,photos:[]};
      transaction.update(ref,patch);
      transaction.set(doc(db,'orders',o.id,'entries',entry.id),entryToCloud(entry));
      return {patch,entry};
    });
    if(!result)return;
    const latest=state.orders.find(order=>order.id===o.id);
    if(latest){
      Object.assign(latest,result.patch);
      latest.entries=Array.isArray(latest.entries)?latest.entries:[];
      if(!latest.entries.some(entry=>entry.id===result.entry.id))latest.entries.push(result.entry);
      serverCache.set(o.id,{...(serverCache.get(o.id)||latest),...latest,entries:[...latest.entries]});
      saveOrdersCache();
    }
    pendingOrderData.delete(o.id);
    render();
    if(selectedId===o.id&&!modal.hidden&&modal.dataset.orderDetail===o.id)openOrder(o.id);
    void writeAudit(next?'Начата сборка заказа':'Сборка заказа завершена',next?'Кладовщик начал сборку заказа.':'Кладовщик завершил сборку заказа.',o.id);
    void queuePush(next?`Начата сборка заказа № ${o.number}`:`Сборка заказа № ${o.number} завершена`,next?'Кладовщик начал сборку заказа.':'Кладовщик завершил сборку заказа.',actorId,o.id,'site','assembly');
  }catch(err){
    console.error('Не удалось изменить состояние сборки',err);
    toast('Не удалось изменить сборку: '+(String(err?.code||'').split('/').pop()||'проверьте доступ и соединение'));
  }finally{collectionWritesInFlight.delete(o.id);}
}
async function saveArticles(){
 const formDraft=activeOrderFormDraft;persistOrderFormDraft();if(formDraft?.conflict){toast('Заказ изменился. Сбросьте устаревший черновик перед сохранением.');return;}
 const o=state.orders.find(order=>order.id===selectedId);if(!o||!signedInUser||orderEditsInFlight.has(o.id))return;
 if(!canEditOrder(o)){toast('После выдачи редактировать заказ может только администратор.');return;}
 const raw=readArticles({withSourceIndex:true}),expected=modal.dataset.orderBaseline?JSON.parse(modal.dataset.orderBaseline):orderEditSnapshot(o);
 let edited;
 try{edited=prepareArticleEdit(expected.articles,raw);}catch(error){toast(error.message);return;}
 const next=edited.map(({sourceIndex,...line})=>line);
 const feedback=startModalSave('save-articles');if(!feedback)return;
 const now=isoNow(),patch={articles:next,updatedAt:now,updatedBy:signedInUser.uid,updatedByName:profileName||roles[state.role]};
 const describeLines=lines=>(lines||[]).map(line=>line.article+' × '+line.quantity).join(', ')||'нет позиций';
 const entry={id:crypto.randomUUID(),kind:'system',text:'Состав заказа изменён: '+describeLines(expected.articles)+' → '+describeLines(next),authorId:signedInUser.uid,author:patch.updatedByName,createdAt:now,photos:[]};
 orderEditsInFlight.add(o.id);
 try{await commitArticleEdit(o,expected,edited,patch,entry);feedback.success();clearOrderFormDraft(formDraft);render();toast('Артикулы заказа сохранены.');void queuePush(o.client||'Клиент не указан','Артикулы заказа изменены',signedInUser.uid,o.id,'site','editing');if(feedback.isCurrent()&&selectedId===o.id){openOrderAtEntry(o.id,'',true);}}
 catch(error){feedback.fail(error);toast(error.message||'Не удалось сохранить артикулы.');}
 finally{orderEditsInFlight.delete(o.id);feedback.finish();}
}
function addComment(){loadCurrentChatPeople();showModal('Добавить комментарий',`<form id="entryForm"><div class="field entry-mention-wrap"><label for="entryText">Сообщение *</label><textarea id="entryText" required placeholder="Напишите комментарий; используйте @ для упоминания" autocomplete="off"></textarea><div id="entryMentionSuggestions" class="chat-mention-suggestions entry-mention-suggestions" hidden></div><div id="entryMentionSelected" class="entry-mention-selected" hidden></div><small class="field-hint entry-mention-help">Введите @ и выберите сотрудника из списка, чтобы отправить ему уведомление.</small></div><div class="field"><label class="important-message-option"><input id="entryImportant" type="checkbox"> <span>⚠ Сделать важным сообщением</span></label></div><div class="field"><label for="entryPhotos">Фото (необязательно)</label><div class="upload-box">Прикрепить фотографии<input id="entryPhotos" type="file" accept="image/*" multiple></div><span class="field-hint">Можно отправить обычный текст без артикула и фотографий.</span></div></form>`,[button('Назад','back-detail'),button('Отправить','save-entry','primary-button')],'КОММЕНТАРИЙ');modal.dataset.replyToEntryId='';modal.dataset.entryDraftId=crypto.randomUUID();modal.dataset.entryMentionSelections='[]';$('entryKind')?.remove();modal.dataset.entryDraftCreatedAt=isoNow();void activateEntryDraft('comment');}
function replyToEntry(entryId){loadCurrentChatPeople();const o=state.orders.find(x=>x.id===selectedId),entry=o?.entries.find(x=>x.id===entryId);if(!o||!entry||entry.kind!=='comment'){toast('Не удалось найти комментарий для ответа.');return;}showModal('Ответ на комментарий',`<div class="timeline-reply-reference"><b>${esc(entry.author||'Сотрудник')}</b><div>${esc(String(entry.text||'').slice(0,500))}${String(entry.text||'').length>500?'…':''}</div></div><form id="entryForm"><div class="field entry-mention-wrap"><label for="entryText">Ваш ответ *</label><textarea id="entryText" required placeholder="Напишите ответ…" autocomplete="off"></textarea><div id="entryMentionSuggestions" class="chat-mention-suggestions entry-mention-suggestions" hidden></div><div id="entryMentionSelected" class="entry-mention-selected" hidden></div><small class="field-hint entry-mention-help">Введите @ и выберите сотрудника из списка, чтобы отправить ему уведомление.</small></div><div class="field"><label for="entryPhotos">Фото (необязательно)</label><div class="upload-box">Прикрепить фотографии<input id="entryPhotos" type="file" accept="image/*" multiple></div></div></form>`,[button('Назад','back-detail'),button('Отправить ответ','save-entry','primary-button')],'ОТВЕТ НА КОММЕНТАРИЙ');modal.dataset.replyToEntryId=entry.id;modal.dataset.entryDraftId=crypto.randomUUID();modal.dataset.entryMentionSelections='[]';modal.dataset.entryDraftCreatedAt=isoNow();void activateEntryDraft('comment',entry.id);}
function defectDraftHtml(o,index=0){
 const options=(o.articles||[]).map((line,i)=>({line,i})).filter(({line,i})=>!isArticleRemovedByDefect(o,i,line))
  .map(({line,i})=>`<option value="${i}" data-code="${esc(mapArticleQuery(line.article)||line.article)}"${i===index?' selected':''}>${i+1}. ${esc(line.article)} · ${Number(line.quantity)||1} шт.</option>`).join('');
 return `<details open class="damage-row" data-defect-draft data-entry-id="${crypto.randomUUID()}" data-created-at="${isoNow()}">
  <summary><b data-draft-name></b><span data-draft-summary></span></summary>
  <div class="damage-body">
   <div class="field"><label>Позиция заказа<select data-defect-position required>${options}</select></label></div>
   ${defectFields()}
   ${defectAttachments()}
   <p role="alert" data-row-error hidden></p>
   <button type="button" class="small-button danger" data-action="remove-defect-draft">Убрать позицию из черновика</button>
  </div></details>`;
}
function wireDefectForm(form){
 form.addEventListener('change',event=>{
  if(event.target.matches('[data-defect-photos]'))restoredDraftFiles.delete(event.target);
 });
 installDefectForm(form,{filesForInput,toast,inspectPreview,annotate:annotateDefectPhoto});
}
function focusDefectDraft(row){
 if(!row)return;
 for(const other of row.parentElement.querySelectorAll('[data-defect-draft]'))other.open=other===row;
 row.scrollIntoView({block:'nearest'});
}
function defectDraftError(row,selector,message){
 row.open=true;
 const note=row.querySelector('[data-row-error]');
 note.hidden=false;note.textContent=message;
 const input=row.querySelector(selector);
 input.focus({preventScroll:true});
 input.scrollIntoView({block:'center'});
 toast(message);
}
function addDefect(preferredIndex=-1){
 const o=state.orders.find(x=>x.id===selectedId);if(!o)return;
 if(!canEditOrder(o)){toast('После отгрузки заказ заблокирован для этой роли.');return;}
 const first=o.articles?.[preferredIndex]&&!isArticleRemovedByDefect(o,preferredIndex,o.articles[preferredIndex])?preferredIndex:(o.articles||[]).findIndex((line,index)=>!isArticleRemovedByDefect(o,index,line));
 if(first<0){toast('В заказе нет доступных позиций для дефекта.');return;}
 showModal('Добавить дефект',`<form id="entryForm"><input id="entryKind" type="hidden" value="defect">
  <div id="defectDraftList">${defectDraftHtml(o,first)}</div>
  <button type="button" class="small-button primary-soft" data-action="add-defect-draft">＋ Ещё позиция</button></form>`,
  [button('Назад','back-detail'),button('Сохранить','save-entry','primary-button')],'ЗАКАЗ № '+o.number);
 const form=$('entryForm');
 wireDefectForm(form);
 $('modalBody').scrollTop=0;
 void activateEntryDraft('defect','',preferredIndex);
}
function defectPhotoTools(input){
 renderDefectPhotos(input,filesForInput(input));
}

async function annotateDefectPhoto(input,index){
 const files=filesForInput(input),file=files[index];
 if(!file||input.disabled||entrySending)return;
 const editor=document.createElement('dialog');
 editor.className='defect-annotation';
 editor.setAttribute('aria-label','Отметить повреждение');
 editor.innerHTML=`<div class="defect-annotation-actions">
  <button type="button" data-circle aria-pressed="true">◯ Круг</button>
  <button type="button" data-arrow aria-pressed="false">↗ Стрелка</button>
  <button type="button" data-enlarge>Увеличить</button>
  <button type="button" data-undo disabled>↶ Отменить</button></div>
  <small data-hint>Коснись центра повреждения.</small>
  <canvas aria-label="Фото для разметки"></canvas>
  <div class="defect-circle-size"><label>Размер круга <output data-circle-size-value>15%</output><input type="range" min="3" max="90" value="15" data-circle-size></label></div>
  <div class="defect-annotation-actions">
   <button type="button" data-close>Закрыть</button>
   <button type="button" data-copy disabled>Добавить копию</button>
   <button type="button" data-save disabled>Применить</button></div>`;
 const get=key=>editor.querySelector(key);
 const canvas=get('canvas'),ctx=canvas.getContext('2d'),size=get('[data-circle-size]'),output=get('[data-circle-size-value]');
 const circle=get('[data-circle]'),arrow=get('[data-arrow]'),undo=get('[data-undo]'),save=get('[data-save]'),copy=get('[data-copy]'),hint=get('[data-hint]');
 const existing=input.id==='editDefectPhotos'?JSON.parse(modal.dataset.defectEditBaseline).photos.length:0;
 copy.hidden=existing+files.length>=5;
 const marks=[];
 let tool='circle',image=null,busy=false,drag=null,frame=0;
 function draw(){
  if(!image)return;
  const short=Math.min(canvas.width,canvas.height);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  ctx.lineCap=ctx.lineJoin='round';
  ctx.strokeStyle='#ff1829';ctx.lineWidth=Math.max(1.5,short/300);
  for(const m of marks){
   ctx.beginPath();
   if(m.tool==='circle'){
    ctx.arc(m.x,m.y,short*m.diameter/200,0,Math.PI*2);
   }else{
    const dx=m.end.x-m.x,dy=m.end.y-m.y,angle=Math.atan2(dy,dx);
    const head=Math.min(short*.045,Math.hypot(dx,dy)*.4);
    ctx.moveTo(m.x,m.y);ctx.lineTo(m.end.x,m.end.y);
    for(const a of [angle-.48,angle+.48]){
     ctx.moveTo(m.end.x,m.end.y);
     ctx.lineTo(m.end.x-head*Math.cos(a),m.end.y-head*Math.sin(a));
    }
   }
   ctx.stroke();
  }
  undo.disabled=save.disabled=copy.disabled=busy||!marks.length||!!drag;
 }
 function choose(next){
  if(busy||drag)return;
  tool=next;
  circle.setAttribute('aria-pressed',String(tool==='circle'));
  arrow.setAttribute('aria-pressed',String(tool==='arrow'));
  get('.defect-circle-size').hidden=tool!=='circle';
  hint.textContent=tool==='circle'?'Коснись центра повреждения.':'Проведи линию от начала стрелки к месту брака.';
 }
 circle.onclick=()=>choose('circle');
 arrow.onclick=()=>choose('arrow');
 size.addEventListener('input',()=>{
  if(busy)return;
  output.textContent=size.value+'%';
  if(marks.at(-1)?.tool==='circle')marks.at(-1).diameter=Number(size.value);
  draw();
 });
 function point(event){
  const rect=canvas.getBoundingClientRect();
  const relative=(v,start,length)=>Math.max(0,Math.min(1,(v-start)/length));
  return {x:relative(event.clientX,rect.left,rect.width)*canvas.width,
          y:relative(event.clientY,rect.top,rect.height)*canvas.height};
 }
 canvas.onclick=event=>{
  if(!image||busy||tool!=='circle')return;
  marks.push({tool,...point(event),diameter:Number(size.value)});draw();
 };
 canvas.onpointerdown=event=>{
  if(!image||busy||tool!=='arrow'||drag||event.button!==0)return;
  canvas.setPointerCapture(event.pointerId);
  const p=point(event);
  drag={tool,...p,end:p,id:event.pointerId};
  marks.push(drag);draw();
 };
 canvas.onpointermove=event=>{
  if(!drag||drag.id!==event.pointerId)return;
  drag.end=point(event);
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=event=>{
  if(!drag||drag.id!==event.pointerId)return;
  drag.end=point(event);
  if(event.type!=='pointerup'||Math.hypot(drag.end.x-drag.x,drag.end.y-drag.y)<ctx.lineWidth*4)marks.pop();
  drag=null;draw();
 };
 undo.onclick=()=>{
  if(busy||drag)return;
  marks.pop();
  if(marks.at(-1)?.tool==='circle'){
   size.value=String(marks.at(-1).diameter);output.textContent=size.value+'%';
  }
  draw();
 };
 get('[data-enlarge]').onclick=()=>{if(image)inspectPreview(canvas);};
 get('[data-close]').onclick=()=>editor.close();
 editor.onkeydown=e=>e.stopPropagation();
 editor.onclose=()=>{
  if(frame)cancelAnimationFrame(frame);
  image=null;canvas.width=canvas.height=1;editor.remove();
 };
 async function apply(append){
  if(busy||drag||!marks.length||entrySending||input.disabled||append&&copy.hidden)return;
  busy=true;size.disabled=true;draw();
  try{
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.95));
   if(!editor.open||!input.isConnected)return;
   if(!blob)throw Error('Не удалось сохранить разметку.');
   const current=filesForInput(input);
   if(current[index]!==file||current.length!==files.length)throw Error('Список фото изменился. Открой фото заново.');
   const result=new File([blob],'Дефект-'+Date.now()+'.jpg',{type:'image/jpeg'});
   const transfer=new DataTransfer();
   current.forEach((original,i)=>transfer.items.add(!append&&i===index?result:original));
   if(append)transfer.items.add(result);
   input.files=transfer.files;
   editor.close();
   input.dispatchEvent(new Event('change',{bubbles:true}));
   toast(append?'Копия с отметками добавлена.':'Разметка применена.');
  }catch(error){hint.textContent=error.message||'Не удалось применить отметки.';}
  finally{busy=false;size.disabled=false;if(editor.open)draw();}
 }
 save.onclick=()=>apply(false);
 copy.onclick=()=>apply(true);
 input.closest('.field').append(editor);
 editor.showModal();
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  if(!editor.open||!editor.isConnected)return;
  const scale=Math.min(1,2560/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
  canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  image=img;draw();
 }catch{hint.textContent='Не удалось открыть фото для разметки.';}
 finally{URL.revokeObjectURL(url);}
}
function addDefectDraft(){
 if(entrySending)return;
 const o=state.orders.find(order=>order.id===selectedId),list=$('defectDraftList');if(!o||!list)return;
 const selected=new Set([...list.querySelectorAll('[data-defect-position]')].filter(select=>select.value!=='').map(select=>Number(select.value)));
 const index=(o.articles||[]).findIndex((line,i)=>!selected.has(i)&&!isArticleRemovedByDefect(o,i,line));
 if(index<0){toast('Все доступные позиции уже добавлены.');return;}
 list.insertAdjacentHTML('beforeend',defectDraftHtml(o,index));focusDefectDraft(list.lastElementChild);if(activeEntryDraft)activeEntryDraft.changed=true;persistOpenEntryDraft();
}
async function saveDefectEntries(){
 if(entrySending||!signedInUser)return;
 const o=state.orders.find(order=>order.id===selectedId);if(!o||!canEditOrder(o))return;
 const expectedArticles=modal.dataset.orderBaseline?JSON.parse(modal.dataset.orderBaseline).articles:o.articles;
 if(!articlesContentEqual(expectedArticles,o.articles||[])){toast('Состав заказа изменил другой сотрудник. Черновик сохранён: откройте форму заново и проверьте позиции.');persistOpenEntryDraft();return;}
 const drafts=[...document.querySelectorAll('#defectDraftList [data-defect-draft]')];
 if(!drafts.length){toast('Добавьте хотя бы один дефект.');return;}
 const selected=new Set(),inputs=[];
 for(const draft of drafts){
   const position=draft.querySelector('[data-defect-position]').value,index=position===''?-1:Number(position),text=draft.querySelector('[data-defect-text]').value.trim();
   const files=filesForInput(draft.querySelector('[data-defect-photos]'));
   if(!Number.isInteger(index)||!o.articles[index]||isArticleRemovedByDefect(o,index,o.articles[index])){defectDraftError(draft,'[data-defect-position]','Выберите доступную позицию для каждого дефекта.');return;}
   if(selected.has(index)){defectDraftError(draft,'[data-defect-position]','Позиция '+(index+1)+' выбрана дважды. Объедините её описание и фото в одной карточке.');return;}
   if(!text){defectDraftError(draft,'[data-defect-text]','Опишите дефект позиции '+(index+1)+'.');return;}
   if(files.length>5){toast('Для позиции '+(index+1)+' можно прикрепить до пяти фото.');return;}
   selected.add(index);inputs.push({draft,index,text:formatDefectDescription(draft.querySelector('[data-defect-type]')?.value,text),files});
 }
 const session=activeEntryDraft;persistOpenEntryDraft();const feedback=startModalSave('save-entry');if(!feedback)return;
 entrySending=true;
 const submit=modal.querySelector('[data-action="save-entry"]');
 const controls=[...modal.querySelectorAll('#entryForm input,#entryForm textarea,#entryForm select,#entryForm button')];
 if(submit){submit.disabled=true;submit.textContent='Сохранение…';}
 controls.forEach(control=>control.disabled=true);
 try{
   const entries=await mapLimited(inputs,2,async({draft,index,text,files})=>{
     const photos=await uploadPhotos(o.id,draft.dataset.entryId,files,{onProgress:progress=>feedback.status?.('Позиция '+(index+1)+' · '+photoProgressText(progress))});
     return {id:draft.dataset.entryId,kind:'defect',article:o.articles[index].article,articleIndex:index,text,important:false,authorId:signedInUser.uid,author:profileName||roles[state.role],createdAt:draft.dataset.createdAt,photos};
   });
   feedback.status?.('Фото загружены. Сохраняем дефекты…');
   const updatedAt=isoNow(),updatedBy=signedInUser.uid,updatedByName=profileName||roles[state.role];
   await runTransaction(db,async transaction=>{
     const ref=doc(db,'orders',o.id),snap=await transaction.get(ref);
     if(!snap.exists())throw new Error('Заказ уже удалён.');
     if(!canEditOrder(snap.data()))throw new Error('Заказ уже выдан и недоступен для изменения.');
     if(!articlesContentEqual(snap.data().articles||[],expectedArticles||[]))throw new Error('Состав заказа изменился. Откройте форму заново.');
     transaction.update(ref,{status:'Дефект',updatedAt,updatedBy,updatedByName});
     entries.forEach(entry=>transaction.set(doc(db,'orders',o.id,'entries',entry.id),entryToCloud(entry)));
   });
   const latest=state.orders.find(order=>order.id===o.id);
   if(latest){
     const byId=new Map((latest.entries||[]).map(entry=>[entry.id,entry]));entries.forEach(entry=>byId.set(entry.id,entry));
     Object.assign(latest,{status:'Дефект',updatedAt,updatedBy,updatedByName,entries:[...byId.values()]});
     serverCache.set(o.id,{...latest,articles:latest.articles.map(line=>({...line})),entries:latest.entries.map(entry=>({...entry}))});saveOrdersCache();
   }
   void writeAudit('Добавлены дефекты',entries.map(entry=>entry.article+': '+entry.text).join('; '),o.id,{entryIds:entries.map(entry=>entry.id)});
   void queuePush(o.client||'Клиент не указан',entries.length===1?'Добавлен дефект':'Добавлены дефекты: '+entries.length,signedInUser.uid,o.id,'site','defects');
   feedback.success();await clearSubmittedDraft(session);render();toast('Дефекты сохранены отдельно: '+entries.length+'.');
   if(selectedId===o.id&&$('defectDraftList')){openOrderAtEntry(o.id,'',true);}
 }catch(err){feedback.fail(err);console.error('Не удалось сохранить дефекты',err);toast('Не удалось сохранить дефекты: '+(err?.message||'проверьте подключение'));}
 finally{entrySending=false;controls.forEach(control=>control.disabled=false);feedback.finish();}
}
function editDefect(entryId){const o=state.orders.find(x=>x.id===selectedId),e=o?.entries.find(x=>x.id===entryId);if(!o||!e||e.kind!=='defect'||e.decision||!(state.role==='warehouse'||canManageUsers)||!canEditOrder(o)){toast('Редактировать можно только нерассмотренный дефект в доступном для редактирования заказе.');return;}const options=(o.articles||[]).map((x,i)=>`<option value="${i}"${(Number.isInteger(e.articleIndex)?e.articleIndex===i:x.article===e.article)?' selected':''}>${esc(x.article)} · ${Number(x.quantity)||1} шт. · позиция ${i+1}</option>`).join('');showModal('Редактировать дефект',`<form id="editDefectForm"><div class="field"><label for="editDefectArticleIndex">Позиция заказа *</label><select id="editDefectArticleIndex" required>${options}</select></div>${defectFields(splitDefectDescription(e.text),true)}<div class="field"><label>Текущие фото</label><div class="photo-grid">${(e.photos||[]).map(p=>`<img ${orderPreviewSource(p)} loading="lazy" decoding="async" alt="Фото дефекта" data-photo="${esc(p)}">`).join('')||'<span class="field-hint">Фото не прикреплены.</span>'}</div></div>${defectAttachments(e.photos?.length||0,true)}</form>`,[button('Назад','back-detail'),button('Сохранить дефект','save-defect-edit','primary-button')],'РЕДАКТИРОВАНИЕ ДЕФЕКТА');modal.dataset.editDefectId=entryId;modal.dataset.defectEditBaseline=JSON.stringify({article:e.article,articleIndex:e.articleIndex,text:e.text,photos:e.photos||[],decision:e.decision||''});wireDefectForm($('editDefectForm'));$('modalBody').scrollTop=0;}
async function saveDefectEdit(){
 const o=state.orders.find(order=>order.id===selectedId),id=modal.dataset.editDefectId,e=o?.entries.find(entry=>entry.id===id);
 if(!o||!e||e.kind!=='defect'||e.decision||!(state.role==='warehouse'||canManageUsers)||!canEditOrder(o))return;
 const articleIndex=Number($('editDefectArticleIndex')?.value),article=o.articles?.[articleIndex]?.article,text=$('editDefectText')?.value.trim()||'';
 if(!article||!Number.isInteger(articleIndex)||!text){toast('Выберите позицию и заполните описание.');return;}
 const expectedOrder=JSON.parse(modal.dataset.orderBaseline),expectedEntry=JSON.parse(modal.dataset.defectEditBaseline),files=filesForInput($('editDefectPhotos'));
 if(expectedEntry.photos.length+files.length>5){toast('Можно прикрепить не более пяти фото.');return;}
 const feedback=startModalSave('save-defect-edit');if(!feedback)return;
 try{
  const photos=[...expectedEntry.photos,...await uploadPhotos(o.id,id,files,{onProgress:progress=>feedback.status?.(photoProgressText(progress))})],patch={article,articleIndex,text:formatDefectDescription($('editDefectType')?.value,text),photos};
  feedback.status?.('Фото загружены. Сохраняем дефект…');
  const historyEntry={id:crypto.randomUUID(),kind:'system',text:'Описание дефекта изменено: '+expectedEntry.article+' · '+expectedEntry.text+' → '+article+' (позиция '+(articleIndex+1)+') · '+patch.text+' · фото: '+expectedEntry.photos.length+' → '+photos.length,authorId:signedInUser.uid,author:profileName||roles[state.role],createdAt:isoNow(),photos:[]};
  await runTransaction(db,async transaction=>{
   const ref=doc(db,'orders',o.id,'entries',id),orderSnap=await transaction.get(doc(db,'orders',o.id)),entrySnap=await transaction.get(ref);
   if(!orderSnap.exists()||!entrySnap.exists())throw new Error('Заказ или дефект удалён.');
   assertOrderUnchanged(expectedOrder,orderSnap.data());const current=entrySnap.data();
   if(current.decision||JSON.stringify({article:current.article,articleIndex:current.articleIndex,text:current.text,photos:current.photos||[],decision:current.decision||''})!==JSON.stringify(expectedEntry))throw new Error('Дефект уже изменил другой сотрудник. Ваше описание осталось в форме.');
   transaction.update(ref,patch);
   transaction.set(doc(db,'orders',o.id,'entries',historyEntry.id),entryToCloud(historyEntry));
  });
  applyCommittedOrder(o.id,{}, {...e,...patch});applyCommittedOrder(o.id,{},historyEntry);feedback.success();void writeAudit('Изменён дефект','Артикул: '+article,o.id,{entryId:id});render();toast('Дефект сохранён.');if(feedback.isCurrent()&&selectedId===o.id)openOrderAtEntry(o.id,id,true);
 }catch(error){feedback.fail(error);toast(error.message||'Не удалось сохранить дефект.');}
 finally{feedback.finish();}
}
async function saveOrder(){
 const formDraft=activeOrderFormDraft;persistOrderFormDraft();
 const submit=modal.querySelector('[data-action="create-order"]');
 if(submit?.disabled)return;
 const n=$('orderNumber').value.trim(),client=$('clientName').value.trim(),clientId=$('clientName')?.dataset.clientId||'',deliveryType=$('deliveryType')?.value||'';
 const form=$('newOrderForm');
 const issue=(title,detail,kind='error',code='')=>{
  if(form&&($('newOrderForm')!==form||modal.hidden))return;
  showNewOrderIssue(title,detail,kind,code);
  const body=$('modalBody');if(body)body.scrollTop=0;
 };
 const stop=(title,detail,message=title)=>{issue(title,detail);toast(message);};
 if(!signedInUser){stop('Сеанс завершён','Войдите в систему, чтобы создать заказ.','Войдите в систему, чтобы создать заказ.');return}
 if(!['warehouse','manager','chief_accountant','accountant'].includes(state.role)&&!canManageUsers){stop('Недостаточно прав','Обратитесь к администратору.');return}
 if(!n||!client){stop('Не заполнены обязательные данные','Вернитесь к первому шагу и укажите номер заказа и имя клиента.','Укажите номер заказа и имя клиента.');return}
 if(!['city','pickup','post','kamyanske'].includes(deliveryType)){const field=$('deliveryTypeField'),select=$('deliveryType'),error=$('deliveryTypeError');field?.classList.add('delivery-type-invalid');if(select){select.setAttribute('aria-invalid','true');select.focus();}if(error)error.hidden=false;stop('Не выбран способ доставки','Вернитесь к шагу «Доставка» и выберите вариант.','Укажите способ доставки, чтобы создать заказ.');return}
 if(existingOrderNumber(n)){showNewOrderIssue();showNewOrderDuplicate(n);$('modalBody').scrollTop=0;toast('Карточка с таким номером уже есть.');return}
 const delivery=readOrderDeliveryFields();if(!delivery){
  if(!isOrderPaymentType($('orderPaymentType').value))issue('Не выбран способ оплаты','Вернитесь к шагу «Оплата» и выберите вариант или «Неизвестно».');
  else issue('Слишком длинный адрес или комментарий','Адрес — до '+deliveryAddressLimit+' символов, комментарий — до '+mainCommentLimit+'.');
  return;
 }
 const articles=readArticles(),status=$('startStatus').value,comment=delivery.mainComment;
 if(articles.length>500){stop('Слишком много позиций','В одном заказе разрешено не более 500 позиций.');return}
 if(clientId.length>256){stop('Некорректная ссылка на клиента','Вернитесь к первому шагу и выберите клиента заново.');return}
 if(typeof navigator!=='undefined'&&navigator.onLine===false){stop('Нет подключения к интернету','Введённые данные остаются в форме. Восстановите связь и нажмите «Создать заказ» снова.');return}

 const fingerprint=JSON.stringify([n,client,clientId,deliveryType,delivery,status,articles,signedInUser.uid]);
 if(!pendingOrderCreateDrafts.has(fingerprint)){
  const o={id:crypto.randomUUID(),number:n,client,clientId,deliveryType,...delivery,status,articles,createdAt:isoNow(),author:profileName||roles[state.role],createdBy:signedInUser.uid,entries:[]};
  if(comment)o.entries.push({id:crypto.randomUUID(),kind:'comment',text:comment,authorId:signedInUser.uid,author:o.author,createdAt:isoNow(),photos:[]});
  pendingOrderCreateDrafts.set(fingerprint,o);
 }
 const o=pendingOrderCreateDrafts.get(fingerprint);
 if(submit){submit.disabled=true;submit.dataset.originalText=submit.textContent;submit.textContent='Сохраняю…'}
 issue('Сохраняем заказ № '+n,'Ожидаем подтверждения от сервера.','info');
 const slowTimer=typeof setTimeout==='function'?setTimeout(()=>issue('Сервер долго не отвечает','Проверьте подключение. Сохранение ещё не подтверждено. Не создавайте этот заказ повторно, пока запрос выполняется.','error','Код: order-save-pending'),10000):null;
 try{
  const orderRef=doc(db,'orders',o.id),existing=await getDocFromServer(orderRef);
  if(existing.exists()){
   const data=existing.data();
   if(data.createdBy!==signedInUser.uid||String(data.number)!==n||String(data.client||'')!==client)throw new Error('Не удалось подтвердить результат сохранения. Обновите список заказов перед повтором.');
  }else{
   const batch=writeBatch(db);batch.set(orderRef,orderToCloud(o,true));
   for(const entry of o.entries)batch.set(doc(db,'orders',o.id,'entries',entry.id),entryToCloud(entry));
   await batch.commit();
  }
  if(!state.orders.some(item=>item.id===o.id))state.orders.unshift(o);
  serverCache.set(o.id,{...o,articles:normalizeArticles(o.articles||[]),entries:[...o.entries]});
  pendingOrderData.delete(o.id);pendingOrderCreateDrafts.delete(fingerprint);saveOrdersCache();
  clearOrderFormDraft(formDraft);closeModal();render();toast('Карточка заказа создана.');
  void queuePush(o.client||'Клиент не указан','Новый заказ',signedInUser.uid,o.id,'site','orders');
  if(o.entries.length)void queuePush(o.client||'Клиент не указан',String(o.entries.find(entry=>entry.kind==='comment')?.text||'Новый комментарий').slice(0,500),signedInUser.uid,o.id,'site','comments');
  notify(`Создан заказ № ${n}`,o.id);
 }catch(err){
  console.error('Не удалось создать заказ',err);
  const failure=newOrderSaveIssue(err);
  issue(failure.title,failure.detail,'error',failure.code);
  toast(failure.title);
 }finally{if(slowTimer!==null)clearTimeout(slowTimer);if(submit){submit.disabled=false;submit.textContent=submit.dataset.originalText||'Создать заказ';delete submit.dataset.originalText}}
}
function appendClipboardImages(event,inputId,maxFiles=5,maxBytes=8*1024*1024){
  const input=$(inputId);
  const items=Array.from(event.clipboardData?.items||[]).filter(item=>item.kind==='file'&&item.type.startsWith('image/'));
  if(!input||!items.length)return false;
  const pasted=items.map((item,index)=>item.getAsFile()).filter(Boolean).map((file,index)=>new File([file],file.name&&file.name!=='image.png'?file.name:`clipboard-image-${Date.now()}-${index+1}.${(file.type.split('/')[1]||'png').replace('jpeg','jpg')}`,{type:file.type||'image/png'}));
  const existing=Array.from(input.files||[]);
  const combined=[...existing,...pasted];
  if(combined.length>maxFiles){toast('Можно прикрепить не более '+maxFiles+' изображений.');return true;}
  if(combined.some(file=>file.size>maxBytes)){toast('Изображение из буфера слишком большое. Максимум '+Math.round(maxBytes/1024/1024)+' МБ на файл.');return true;}
  try{
    const transfer=new DataTransfer();
    combined.forEach(file=>transfer.items.add(file));
    input.files=transfer.files;
    input.dispatchEvent(new Event('change',{bubbles:true}));
    toast('Изображение из буфера добавлено.');
  }catch(err){console.error('Не удалось добавить изображение из буфера',err);toast('Браузер не позволил прикрепить изображение из буфера. Используй кнопку «Фото».');}
  return true;
}
// Show selected attachments immediately so it's clear that Android returned the files.
document.addEventListener('change',event=>{
  const input=event.target;
  if(input&&(['entryPhotos','editDefectPhotos','inspectionDefectPhotos'].includes(input.id)||input.hasAttribute?.('data-defect-photos')))warmPhotoFiles(filesForInput(input));
  if(input?.matches?.('input[data-defect-photos],#editDefectPhotos,#inspectionDefectPhotos'))defectPhotoTools(input);
  if(input?.id!=='entryPhotos')return;
  const box=input.closest('.upload-box');
  if(!box)return;
  let preview=box.querySelector('.attachment-selection-preview');
  if(!preview){
    preview=document.createElement('div');
    preview.className='attachment-selection-preview';
    preview.setAttribute('aria-live','polite');
    box.appendChild(preview);
  }
  const files=Array.from(input.files||[]);
  preview.replaceChildren();
  if(!files.length){preview.hidden=true;return;}
  preview.hidden=false;
  const summary=document.createElement('div');
  summary.className='attachment-selection-summary';
  summary.textContent=files.length===1?'Выбрано фото: '+files[0].name:'Выбрано фото: '+files.length;
  preview.appendChild(summary);
  files.forEach(file=>{
    const item=document.createElement('div');
    item.className='attachment-selection-item';
    const name=document.createElement('span');
    name.textContent=file.name||'Изображение';
    item.appendChild(name);
    if(file.type.startsWith('image/')){
      const image=document.createElement('img');
      image.alt='';
      image.src=URL.createObjectURL(file);
      image.onload=()=>URL.revokeObjectURL(image.src);
      item.prepend(image);
    }
    preview.appendChild(item);
  });
});
document.addEventListener('paste',event=>{
  const target=event.target;
  if(target?.id==='chatInput'&&!target.closest('.chat-composer')){
    if(appendClipboardImages(event,'chatPhotoInput',5,8*1024*1024))event.preventDefault();
  }else if(target?.id==='entryText'||target?.id==='article'){
    if(appendClipboardImages(event,'entryPhotos',5,8*1024*1024))event.preventDefault();
  }
});
// Storage failures for a preview must never hide a saved original.
document.addEventListener('error',event=>{
 const img=event.target;
 if(!img?.matches?.('img[data-order-preview]'))return;
 img.removeAttribute('data-order-preview');
 const original=img.closest('[data-photo]')?.dataset.photo||img.dataset.libraryOriginal;
 if(original)img.src=original;
},true);
async function compressOrderPhoto(file){
 if(!file.type.startsWith('image/'))throw new Error('Можно прикреплять только изображения.');
 const {onPreview,turns=0}=cameraPreviewHandlers.get(file)||{};
 if(typeof Worker==='function'&&onPreview){
  const photo=await prepareCameraPhoto(file,onPreview,turns);
  if(photo){
   if(photo.size>8*1024*1024)throw new Error('Фото больше 8 МБ после сжатия.');
   return photo;
  }
 }
 // Older WebViews use the same quality settings on the main thread.
 const url=URL.createObjectURL(file);
 let image;
 try{image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Не удалось открыть фото'));img.src=url;});}
 finally{URL.revokeObjectURL(url);}
 const scale=Math.min(1,(onPreview?3200:2560)/Math.max(image.width,image.height)),canvas=document.createElement('canvas');
 const width=Math.max(1,Math.round(image.width*scale)),height=Math.max(1,Math.round(image.height*scale));
 canvas.width=turns%2?height:width;
 canvas.height=turns%2?width:height;
 try{
  const context=canvas.getContext('2d');if(!context)throw new Error('Не удалось подготовить фото.');
  context.imageSmoothingQuality='high';
  context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
  if(turns){
   context.translate(canvas.width/2,canvas.height/2);
   context.rotate(turns*Math.PI/2);
   context.translate(-width/2,-height/2);
  }
  context.drawImage(image,0,0,width,height);
  // Keep labels readable. Only unusually large frames need a second pass.
  const encode=quality=>new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
  let blob=await encode(onPreview ? .95 : .94);
  if(blob?.size>4*1024*1024)blob=await encode(onPreview ? .92 : .90)||blob;
  if(blob?.size>8*1024*1024)throw new Error('Фото больше 8 МБ после сжатия.');
  if(!blob)throw new Error('Не удалось подготовить фото.');
  return blob;
 }finally{canvas.width=canvas.height=1;}
}
const photoTransfer=createPhotoTransfer({prepare:compressOrderPhoto,preparationConcurrency:1,uploadConcurrency:2});
function warmPhotoFiles(files){const list=Array.from(files||[]);if(list.length<=5)void photoTransfer.warm(list).catch(()=>{});}
async function readPhotos(files){
 if(files.length>5)throw new Error('К одной записи можно прикреплять не более пяти фото.');
 return Promise.all([...files].map(file=>photoTransfer.prepare(file)));
}
function photoProgressText(progress){
 if(!progress.total)return 'Сохраняем запись…';
 if(progress.completed===progress.total)return 'Фото загружены. Сохраняем запись…';
 if(progress.prepared<progress.total)return `Подготовка фото ${progress.prepared}/${progress.total} · загружено ${progress.completed}/${progress.total}`;
 return 'Загрузка фото… '+Math.round(progress.percent??(progress.totalBytes?progress.bytesTransferred/progress.totalBytes*100:0))+'%';
}
const cameraPreviewHandlers=new WeakMap(),preparedOrderPreviews=new WeakMap();
function prepareCameraPhoto(file,onPreview,turns=0){
 return new Promise(resolve=>{
  let worker,timer,mini;
  function finish(result){
   clearTimeout(timer);
   worker?.terminate();
   resolve(result);
  }
  try{
   worker=new Worker('./collection-photo-worker.js?v=3');
   timer=setTimeout(()=>finish(null),15000);
   worker.onerror=worker.onmessageerror=()=>finish(null);
   worker.onmessage=({data})=>{
    if(data.preview){
     mini=data.preview;
     try{onPreview(mini);}catch{/* The live thumbnail is optional. */}
    }else{
     if(data.photo&&mini)preparedOrderPreviews.set(data.photo,mini);
     finish(data.photo||null);
    }
   };
   worker.postMessage({file,turns});
  }catch{finish(null);}
 });
}
async function uploadPhotoBlob(fileRef,blob,report,singleRequestLimit=512*1024){
 // Small JPEGs fit in one multipart request. Resumable sessions are useful for
 // larger photos, where byte progress and transport recovery offset the setup.
 if(blob.size<=singleRequestLimit){await uploadBytes(fileRef,blob,{contentType:'image/jpeg'});report?.(blob.size,blob.size);return;}
 return new Promise((resolve,reject)=>{
  const task=uploadBytesResumable(fileRef,blob,{contentType:'image/jpeg'});
  task.on('state_changed',snapshot=>report?.(snapshot.bytesTransferred,snapshot.totalBytes),reject,resolve);
 });
}
async function uploadPreparedPhoto(blob,path,item,report,{pathOnly=false}={}){
 if(item.url)return pathOnly?path:item.url;
 if(item.uploaded&&pathOnly)return path;
 const fileRef=storageRef(storage,path);
 if(item.uploaded){item.url=await getDownloadURL(fileRef);return item.url;}
 // A new selection uploads directly. Only an ambiguous/retried upload probes
 // for a file already accepted by Storage before attempting another write.
 if(item.attempted){try{item.url=await getDownloadURL(fileRef);item.uploaded=true;return pathOnly?path:item.url;}catch(error){if(error.code!=='storage/object-not-found')throw error;}}
 // Most camera JPEGs need just one request. Keep resumable transfers for larger files.
 item.attempted=true;await uploadPhotoBlob(fileRef,blob,report,item.camera?3*1024*1024:undefined);item.uploaded=true;
 if(pathOnly)return path;
 item.url=await getDownloadURL(fileRef);return item.url;
}
function assertPhotoSession(uid){if(!uid||signedInUser?.uid!==uid)throw new Error('Учётная запись изменилась. Войдите заново.');}
// Retain the exact uploaded bytes for sharing without a Storage round trip.
const recentOrderPhotos=new Map();
function rememberOrderPhoto(url,blob){
 if(!blob.size||blob.size>8*1024*1024)return;
 recentOrderPhotos.delete(url);
 recentOrderPhotos.set(url,blob);
 let bytes=0;
 for(const value of recentOrderPhotos.values())bytes+=value.size;
 while(bytes>20*1024*1024||recentOrderPhotos.size>24){
  const oldest=recentOrderPhotos.keys().next().value;
  bytes-=recentOrderPhotos.get(oldest).size;
  recentOrderPhotos.delete(oldest);
 }
}
async function uploadOrderPreview(blob,path,uid,onPreview){
 if(blob.size<48*1024)return '';
 const ready=preparedOrderPreviews.get(blob);
 if(ready)return savePreviewBlob(ready,blob,path,uid);
 if(typeof createImageBitmap!=='function')return '';
 const bitmap=await createImageBitmap(blob);
 const canvas=document.createElement('canvas');
 let preview;
 try{
  const ratio=Math.min(1,(onPreview?640:384)/Math.max(bitmap.width,bitmap.height));
  if(ratio===1)return '';
  canvas.width=Math.max(1,Math.round(bitmap.width*ratio));
  canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  preview=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',onPreview ? .90 : .82));
 }finally{bitmap.close();canvas.width=canvas.height=1;}
 if(preview&&onPreview){
  try{onPreview(preview);}catch{/* Continue uploading if the card was closed. */}
 }
 return savePreviewBlob(preview,blob,path,uid);
}
async function savePreviewBlob(preview,blob,path,uid){
 if(!preview||preview.size>=blob.size/2)return '';
 assertPhotoSession(uid);
 const ref=storageRef(storage,path.replace(/\.jpg$/,'.preview.jpg'));
 await uploadBytes(ref,preview,{contentType:'image/jpeg',cacheControl:'private,max-age=86400'});
 assertPhotoSession(uid);
 return getDownloadURL(ref);
}
async function attachOrderPreview(original,pending,timeout=2500){
 let timer;
 try{
  const preview=await Promise.race([pending,new Promise(resolve=>{timer=setTimeout(()=>resolve(''),timeout);})]);
  if(!preview)return original;
  const token=new URL(preview).searchParams.get('token');
  const combined=original+'#preview='+token;
  return token&&orderPreviewUrl(combined)===preview?combined:original;
 }catch{return original;}
 finally{clearTimeout(timer);}
}
const uploadedOrderPhotos=new WeakMap();
async function uploadPhotos(orderId,entryId,files,{onProgress,onPreview,turns=0}={}){
 if(onPreview||turns)Array.from(files).forEach((file,i)=>{
  cameraPreviewHandlers.set(file,{onPreview,turns:Array.isArray(turns)?turns[i]:turns});
 });
 const uid=signedInUser?.uid;if(!uid)throw new Error('Войдите в приложение.');
 const result=await photoTransfer.transfer(files,async(blob,i,report)=>{
  let cache=uploadedOrderPhotos.get(blob);if(!cache){cache=new Map();uploadedOrderPhotos.set(blob,cache);}
  const key=JSON.stringify([uid,orderId,entryId,i]);
  let item=cache.get(key);
  if(!item){item={path:'orders/'+orderId+'/'+entryId+'/photo-'+(i+1)+'-'+crypto.randomUUID()+'.jpg',url:''};cache.set(key,item);}
  assertPhotoSession(uid);
  // Reuse both uploads across retries. Never wait indefinitely for the optional preview.
  item.camera=!!onPreview;
  item.preview??=uploadOrderPreview(blob,item.path,uid,onPreview).catch(()=>'');
  const original=await uploadPreparedPhoto(blob,item.path,item,report);
  item.link??=await attachOrderPreview(original,item.preview,item.camera?450:2500);
  const url=item.link;
  assertPhotoSession(uid);
  rememberOrderPhoto(url,blob);
  return url;
 },{onProgress});
 assertPhotoSession(uid);return result;
}
const uploadedInspectionPhotos=new WeakMap();
async function uploadInspectionPhotos(id,defectId,files,{onProgress}={}){
 const uid=signedInUser?.uid;if(!uid)throw new Error('Войдите в приложение.');
 const feedback=$('inspectionDefectFeedback');
 const observe=onProgress||(progress=>{if(feedback?.isConnected)feedback.textContent=photoProgressText(progress);});
 const result=await photoTransfer.transfer(files,async(blob,index,report)=>{
  assertPhotoSession(uid);
  const path=`inspectionItems/${id}/${uid}/${defectId}/${index}.jpg`;
  let cache=uploadedInspectionPhotos.get(blob);if(!cache){cache=new Map();uploadedInspectionPhotos.set(blob,cache);}
  let item=cache.get(path);if(!item){item={};cache.set(path,item);}
  return uploadPreparedPhoto(blob,path,item,report);
 },{onProgress:observe});
 assertPhotoSession(uid);return result;
}
async function uploadGroupChatPhotos(uid,draft,files,{onProgress}={}){
 draft.photoUploads??=new Map();
 const result=await photoTransfer.transfer(files,async(blob,index,report)=>{
  assertPhotoSession(uid);
  let item=draft.photoUploads.get(index);if(!item){item={};draft.photoUploads.set(index,item);}
  return uploadPreparedPhoto(blob,`chat/${uid}/${draft.id}-photo-${index+1}.jpg`,item,report);
 },{onProgress});
 assertPhotoSession(uid);return result;
}
async function uploadDirectChatPhotos(threadId,uid,draft,files,{onProgress}={}){
 draft.photoUploads??=new Map();
 const result=await photoTransfer.transfer(files,async(blob,index,report)=>{
  assertPhotoSession(uid);
  let item=draft.photoUploads.get(index);if(!item){item={};draft.photoUploads.set(index,item);}
  return uploadPreparedPhoto(blob,`directChats/${threadId}/${uid}/${draft.id}/${index}.jpg`,item,report,{pathOnly:true});
 },{onProgress});
 assertPhotoSession(uid);return result;
}
async function commitGroupChatMessage(messageId,message){
 const ref=doc(db,'chatMessages',messageId);
 try{await setDoc(ref,message);return {duplicate:false};}
 catch(error){
  let snapshot;
  try{snapshot=await getDocFromServer(ref);}catch{throw error;}
  if(!snapshot.exists())throw error;
  const saved=snapshot.data();
  const identity=value=>JSON.stringify({authorId:value.authorId,text:value.text,photos:value.photos||[],isUrgent:value.isUrgent===true,mentionUserIds:value.mentionUserIds||[],notificationRecipientIds:value.notificationRecipientIds||[],replyToId:value.replyToId||'',replyToAuthorId:value.replyToAuthorId||'',replyToText:value.replyToText||''});
  if(identity(saved)!==identity(message))throw new Error('Сообщение уже сохранено с другим содержимым. Откройте актуальную переписку.');
  return {duplicate:true};
 }
}
let entrySending=false;
const pendingEntryMentionIds=new Map();
async function saveEntry(){
 if(entrySending)return;
 if($('entryKind')?.value==='defect'){await saveDefectEntries();return;}
 const o=state.orders.find(order=>order.id===selectedId),text=$('entryText')?.value.trim()||'';
 if(!o||!signedInUser)return;if(!text){toast('Напишите сообщение.');return;}
 const session=activeEntryDraft,replyToEntryId=String(modal.dataset.replyToEntryId||''),replyTarget=(o.entries||[]).find(entry=>entry.id===replyToEntryId);
 if(replyToEntryId&&!replyTarget){toast('Исходный комментарий недоступен. Откройте заказ заново.');return;}
 const entryId=String(modal.dataset.entryDraftId||crypto.randomUUID());modal.dataset.entryDraftId=entryId;
 const important=$('entryImportant')?.checked===true,files=filesForInput($('entryPhotos')),createdAt=modal.dataset.entryDraftCreatedAt||isoNow();
 persistOpenEntryDraft();const feedback=startModalSave('save-entry');if(!feedback)return;
 entrySending=true;
 try{
  await loadCurrentChatPeople();const resolution=resolveOrderCommentMentions(text);
  if(resolution.ambiguous.length)throw new Error('Выберите сотрудника из списка для @'+resolution.ambiguous.join(', @')+'.');
  const mentions=resolution.recipients.filter(person=>person.id!==replyTarget?.authorId);
  if(mentions.length>20)throw new Error('В одном комментарии можно упомянуть не более 20 сотрудников.');
  const photos=await uploadPhotos(o.id,entryId,files,{onProgress:progress=>feedback.status?.(photoProgressText(progress))});
  feedback.status?.('Фото загружены. Сохраняем комментарий…');
  const entry={id:entryId,kind:'comment',article:'',...(replyTarget?{replyToEntryId:replyTarget.id,replyToAuthorId:replyTarget.authorId||'',replyToAuthorName:replyTarget.author||'Сотрудника',replyToText:String(replyTarget.text||'').slice(0,500)}:{}),text,important,...(mentions.length?{mentionUserIds:mentions.map(person=>person.id)}:{}),authorId:signedInUser.uid,author:profileName||roles[state.role],createdAt,photos};
  const result=await runTransaction(db,async transaction=>{
   const orderSnap=await transaction.get(doc(db,'orders',o.id)),entryRef=doc(db,'orders',o.id,'entries',entryId),existing=await transaction.get(entryRef);
   if(!orderSnap.exists())throw new Error('Заказ уже удалён. Черновик сохранён на устройстве.');
   if(existing.exists()){
    if(existing.data().authorId!==signedInUser.uid||existing.data().text!==text)throw new Error('Этот черновик уже отправлен с другим текстом. Откройте запись в истории.');
    return {entry:entryFromCloud(entryId,existing.data()),duplicate:true};
   }
   transaction.set(entryRef,entryToCloud(entry));return {entry,duplicate:false};
  });
  applyCommittedOrder(o.id,{},result.entry);feedback.success();await clearSubmittedDraft(session);
  if(!result.duplicate){
   void writeAudit('Добавлен комментарий',text,o.id,{entryId});
   // Personal mention/reply cards and their push are generated from the saved entry on the server.
   if(!replyTarget)void queuePush(o.client||'Клиент не указан',text.slice(0,500),signedInUser.uid,o.id,'site','comments','',{entryId});
  }
  render();toast(result.duplicate?'Запись уже была сохранена.':'Комментарий сохранён.');
  if(feedback.isCurrent()&&selectedId===o.id){
   // Notification links target history. A submitted comment belongs in the order overview.
   pendingOrderEntryFocus=null;
   openOrder(o.id,{fromForm:true,tab:'orderCardActions'});
   const comment=[...$('modalBody').querySelectorAll('[data-order-comment-id]')].find(node=>node.dataset.orderCommentId===entryId);
   if(comment)requestAnimationFrame(()=>{
    if(comment.isConnected&&modal.dataset.orderCardTab==='orderCardActions')comment.scrollIntoView({block:'nearest'});
   });
  }
 }catch(error){feedback.fail(error);toast(error.message||'Не удалось сохранить комментарий.');}
 finally{entrySending=false;feedback.finish();}
}

async function setStatus(status,text,kind='system'){
 const o=state.orders.find(order=>order.id===selectedId);if(!o||!signedInUser||orderEditsInFlight.has(o.id))return;
 if(!canTransitionOrderStatus({role:state.role,isAdmin:canManageUsers,currentStatus:o.status,nextStatus:status})||!canEditOrder(o)){toast('Эта смена статуса недоступна.');return;}
 if(hasPendingDefect(o)){toast('Сборку можно продолжать, но смена статуса доступна после решения по всем дефектам.');return;}
 const feedback=startModalSave('set-status:'+status);if(!feedback)return;
 const expected=feedback.baseline||orderEditSnapshot(o),now=isoNow(),patch={status,updatedAt:now,updatedBy:signedInUser.uid,updatedByName:profileName||roles[state.role]};
 if(status==='Собран')patch.assembledAt=now;
 if(['Отгружен кладовщиком','Отгружен менеджером'].includes(status)||status==='Клиент забрал самовывозом')patch.shippedAt=now;
 if(status==='Собран'||['Отгружен кладовщиком','Отгружен менеджером'].includes(status)||status==='Клиент забрал самовывозом')patch.assemblyInProgress=false;
 if(status==='Перенесен')patch.transferredAt=now;
 if(expected.status==='Перенесен'&&status!=='Перенесен')patch.resumedAt=now;
 const entry={id:crypto.randomUUID(),kind,text,authorId:signedInUser.uid,author:patch.updatedByName,createdAt:now,photos:[]};
 orderEditsInFlight.add(o.id);
 try{
  await commitOrderEdit(o,expected,patch,entry);feedback.success();render();toast('Статус сохранён: '+status+'.');
  void writeAudit('Изменён статус заказа',text,o.id,{previousStatus:expected.status,newStatus:status});
  void queuePush((o.client||'Клиент не указан')+' · '+status,text,signedInUser.uid,o.id,'site',status==='Собран'?'assembly':'status');
  if(feedback.isCurrent()&&selectedId===o.id){orderReturnModalSnapshot=null;closeModal();}
 }catch(error){
  const reason=error?.code==='permission-denied'&&status==='Отгружен менеджером'
    ?new Error('Firestore отклонил отгрузку. Проверьте роль сотрудника и опубликованные правила доступа.')
    :error;
  feedback.fail(reason);toast(reason.message||'Не удалось изменить статус.');
 }
 finally{orderEditsInFlight.delete(o.id);feedback.finish();}
}
function cancelOrder(){const o=state.orders.find(x=>x.id===selectedId);if(o&&!canEditOrder(o)){toast('После отгрузки или получения заказа клиентом отменять заказ могут только администратор и директор.');return;}showModal('Отменить заказ',`<p style="font-size:12px;color:#697382;margin:0 0 14px">Укажите причину отмены заказа № ${esc(o.number)}. Причина сохранится в истории.</p><div class="field"><label for="cancelReason">Причина отмены *</label><textarea id="cancelReason" required placeholder="Почему заказ отменён?"></textarea></div>`,[button('Назад','back-detail'),button('Отменить заказ','confirm-cancel','small-button danger')],'РЕШЕНИЕ МЕНЕДЖЕРА')}
function approveOrder(){showModal('Одобрить на отгрузку',`<p style="font-size:12px;color:#697382;margin:0 0 12px">Заказ № ${esc(state.orders.find(x=>x.id===selectedId)?.number||'')} будет отмечен как одобренный к отгрузке клиенту.</p><div class="field"><label for="approvalComment">Комментарий менеджера (необязательно)</label><textarea id="approvalComment" placeholder="Добавьте пояснение для кладовщика"></textarea></div>`,[button('Назад','back-detail'),button('Одобрить','confirm-approve','small-button good')],'РЕШЕНИЕ МЕНЕДЖЕРА')}
function confirmApprove(){const note=$('approvalComment').value.trim()||'Согласовано к отгрузке клиенту.';setStatus('Одобрен на отгрузку клиенту',note,'decision')}
function confirmCancel(){const reason=$('cancelReason').value.trim();if(!reason){toast('Напишите причину отмены.');return}setStatus('Отменён',reason,'decision')}
const viewedWritesInFlight=new Set();
async function markViewed(){
 const o=state.orders.find(x=>x.id===selectedId);
 if(!o||!signedInUser||viewedWritesInFlight.has(o.id))return;
 if(o.entries.some(e=>e.kind==='viewed'&&e.authorId===signedInUser.uid)){toast('Вы уже отмечали этот заказ просмотренным.');return;}
 const entry={id:crypto.randomUUID(),kind:'viewed',text:`${profileName||roles[state.role]} отметил(а), что увидел(а) собранный заказ.`,authorId:signedInUser.uid,author:profileName||roles[state.role],createdAt:isoNow(),photos:[]};
 viewedWritesInFlight.add(o.id);
 try{
   await setDoc(doc(db,'orders',o.id,'entries',entry.id),entryToCloud(entry));
   const latest=state.orders.find(order=>order.id===o.id);
   if(latest&&!latest.entries.some(item=>item.id===entry.id))latest.entries.push(entry);
   const cached=serverCache.get(o.id);
   if(cached&&!cached.entries.some(item=>item.id===entry.id))cached.entries.push({...entry});
   render();notify(`Менеджер ${profileName||''} просмотрел заказ № ${o.number}`,o.id);
   if(selectedId===o.id&&!modal.hidden)openOrder(o.id);
 }catch(err){console.error('Не удалось сохранить отметку просмотра',err);toast('Не удалось сохранить отметку просмотра. Повторите попытку.');}
 finally{viewedWritesInFlight.delete(o.id);}
}
const defectDecisionFields=['decision','decisionText','decidedBy','decidedByName','decidedAt'];
function defectReviewContent(entry){
 return JSON.stringify([entry.article||'',entry.articleIndex??null,entry.text||'',entry.photos||[]]);
}
function snapshotDefectDecision(o,e){
 const review=modal.defectReview;
 return {orderBaseline:orderEditSnapshot(o),status:o.status,fields:Object.fromEntries(defectDecisionFields.map(key=>[key,e[key]])),
  reviewed:review?.orderId===o.id&&review.entryId===e.id?review.content:null};
}
function restoreDefectDecision(o,e,snapshot){o.status=snapshot.status;for(const key of defectDecisionFields){if(snapshot.fields[key]===undefined)delete e[key];else e[key]=snapshot.fields[key];}}
async function persistDefectDecision(o,e,snapshot){
 if(!signedInUser||!o?.id||!e?.id){restoreDefectDecision(o,e,snapshot);toast('Не удалось сохранить решение: заказ или сотрудник не определён.');return false;}
 const action=e.decision==='Подтверждён'?'defect-confirm:'+e.id:e.decision==='Удалена из заказа'?'confirm-defect-remove':'confirm-defect-cancel';
 const feedback=startModalSave(action);if(!feedback){restoreDefectDecision(o,e,snapshot);return false;}
 const updatedAt=e.decidedAt,updatedByName=profileName||roles[state.role]||'Сотрудник';
 pendingWrites.add(o.id);
 pendingOrderData.set(o.id,{...o});
 try{
  const patch={status:o.status,updatedAt,updatedBy:signedInUser.uid,updatedByName};
  if(o.status==='Собран')Object.assign(patch,{assembledAt:updatedAt,assemblyInProgress:false,defectResolutionEntryId:e.id});
  await runTransaction(db,async transaction=>{
   const ref=doc(db,'orders',o.id),entryRef=doc(db,'orders',o.id,'entries',e.id);
   const current=await transaction.get(ref),currentEntry=await transaction.get(entryRef);
   if(!current.exists()||!currentEntry.exists())throw new Error('Заказ или дефект уже удалён.');
   assertOrderUnchanged(snapshot.orderBaseline,current.data());
   if(currentEntry.data().decision)throw new Error('Другой сотрудник уже вынес решение по этому дефекту.');
   if(snapshot.reviewed&&snapshot.reviewed!==defectReviewContent(currentEntry.data())){
    throw Object.assign(new Error('Дефект изменился. Вернитесь в заказ и проверьте актуальные фото и описание.'),{code:'order-conflict'});
   }
   transaction.update(ref,patch);
   transaction.update(entryRef,{decision:e.decision,decisionText:e.decisionText,decidedBy:e.decidedBy,decidedByName:e.decidedByName,decidedAt:e.decidedAt});
  });
  applyCommittedOrder(o.id,patch,e);
  feedback.success();return true;
 }catch(err){
  restoreDefectDecision(o,e,snapshot);
  feedback.fail(err);render();
  const code=String(err?.code||'').replace(/^.*?\//,'');
  console.error('Не удалось сохранить решение по дефекту',o.id,e.id,err);
  toast(err.code==='order-conflict'?err.message:'Не удалось сохранить решение'+(code?' ('+code+')':'')+'. Проверьте права и статус отгрузки заказа.');
  return false;
 }finally{pendingWrites.delete(o.id);pendingOrderData.delete(o.id);feedback.finish();}
}
async function decideDefect(entryId,decision){const o=state.orders.find(x=>x.id===selectedId),e=o?.entries.find(x=>x.id===entryId);if(!o||!e||e.kind!=='defect'||e.decision||!(isManagerRole()||canManageUsers)){toast('Этот дефект уже рассмотрен или у вас нет прав на решение.');return}if(isShipmentLocked(o)){toast('Заказ уже отгружен или выдан клиенту. Решение по дефекту после выдачи может изменить только администратор.');return;}if(decision==='Удалена из заказа'){pendingDefectId=entryId;showModal('Удалить позицию из заказа?',`<div class="danger-note">Артикул ${esc(e.article)} будет помечен как удалённый, сохранится в истории и не попадёт в отгрузку. Остальные позиции заказа останутся без изменений.</div><div class="field"><label for="defectReason">Причина решения (необязательно)</label><textarea id="defectReason" placeholder="Укажите причину удаления позиции"></textarea></div>`,[button('Назад','back-detail'),button('Удалить позицию','confirm-defect-remove','small-button danger')],'РЕШЕНИЕ ПО ДЕФЕКТУ');return}if(decision==='Отменён'){showModal('Отменить заказ',`<p style="font-size:12px;color:#697382;margin:0 0 12px">Напишите причину отмены заказа № ${esc(o.number)} по дефекту артикула ${esc(e.article)}.</p><div class="field"><label for="defectReason">Причина отмены *</label><textarea id="defectReason" required placeholder="Почему заказ отменён?"></textarea></div>`,[button('Назад','back-detail'),button('Отменить заказ','confirm-defect-cancel','small-button danger')],'ОТМЕНА ЗАКАЗА');return}const previous=snapshotDefectDecision(o,e);e.decision='Подтверждён';e.decisionText=`Дефект подтверждён сотрудником ${profileName||roles[state.role]}.`;e.decidedBy=profileName||roles[state.role];e.decidedByName=profileName||roles[state.role];e.decidedAt=isoNow();o.status=statusAfterDefectDecision(o);if(!await persistDefectDecision(o,e,previous))return;render();await writeAudit('Дефект подтверждён',`Артикул: ${e.article}; статус заказа: «${o.status}».`,o.id,{entryId:e.id});notify(`Дефект артикула ${e.article} по заказу № ${o.number} подтверждён — статус: «${o.status}»`,o.id);openOrder(o.id,{fromForm:true})}
async function confirmDefectRemove(){const reason=$('defectReason')?.value.trim()||'';const o=state.orders.find(x=>x.id===selectedId),e=o?.entries.find(x=>x.id===pendingDefectId);if(!o||!e||e.kind!=='defect'||e.decision||!(isManagerRole()||canManageUsers)){toast('Не удалось удалить позицию: проверьте права и состояние дефекта.');return}if(isShipmentLocked(o)){toast('Заказ уже отгружен или выдан клиенту. Удалить позицию после выдачи может только администратор.');return;}const previous=snapshotDefectDecision(o,e);e.decision='Удалена из заказа';e.decisionText=reason||'Позиция удалена из заказа по решению менеджера.';e.decidedBy=profileName||roles[state.role];e.decidedByName=profileName||roles[state.role];e.decidedAt=isoNow();o.status=statusAfterDefectDecision(o);if(!await persistDefectDecision(o,e,previous))return;pendingDefectId=null;render();await writeAudit('Позиция удалена из заказа по дефекту',`Артикул: ${e.article}; ${e.decisionText}; статус заказа: «${o.status}», позиция исключена из отгрузки.`,o.id,{entryId:e.id});notify(`Позиция ${e.article} удалена из заказа № ${o.number}; статус: «${o.status}»`,o.id);openOrder(o.id,{fromForm:true})}
async function confirmDefectCancel(){const reason=$('defectReason')?.value.trim()||'';if(!reason){toast('Укажите причину решения.');return}const o=state.orders.find(x=>x.id===selectedId),e=o?.entries.find(x=>x.id===pendingDefectId);if(!o||!e||e.kind!=='defect'||e.decision||!(isManagerRole()||canManageUsers)){toast('Не удалось отменить заказ: проверьте права и состояние дефекта.');return}if(isShipmentLocked(o)){toast('Нельзя отменить заказ после его отгрузки или получения клиентом.');return}const previous=snapshotDefectDecision(o,e);e.decision='Отменён';e.decisionText=reason;e.decidedBy=profileName||roles[state.role];e.decidedByName=profileName||roles[state.role];e.decidedAt=isoNow();o.status='Отменён';if(!await persistDefectDecision(o,e,previous))return;pendingDefectId=null;render();notify(`Заказ № ${o.number} отменён по дефекту артикула ${e.article}: ${reason}`,o.id);toast('Кладовщик получит уведомление об отмене заказа.');openOrder(o.id,{fromForm:true})}
function deleteOrder(){if(!canManageUsers)return;const current=state.orders.find(x=>x.id===selectedId);if(current&&hasPendingDefect(current)){toast('Нельзя удалить заказ, пока не рассмотрен дефект.');return;}const o=state.orders.find(x=>x.id===selectedId);if(!o)return;showModal('Удалить карточку?',`<div class="danger-note">Заказ № ${esc(o.number)} и его записи сначала сохранятся в отдельной истории удалённых заказов, а затем исчезнут из общего списка.</div>`,[button('Назад','back-detail'),button('Удалить карточку','confirm-delete','small-button danger')],'УДАЛЕНИЕ ЗАКАЗА')}
function deleteEntry(entryId){const o=state.orders.find(x=>x.id===selectedId),entry=o.entries.find(x=>x.id===entryId);if(!entry||state.role!=='director')return;showModal('Удалить запись?',`<div class="danger-note">Комментарий и прикреплённые к нему фото будут удалены. Действие попадёт в журнал директора.</div>`,[button('Назад','back-detail'),button('Удалить запись','confirm-delete-entry:'+entryId,'small-button danger')],'ДЕЙСТВИЕ ДИРЕКТОРА')}
async function confirmDeleteEntry(entryId){
 const o=state.orders.find(x=>x.id===selectedId),entry=o?.entries.find(x=>x.id===entryId);
 if(!entry||state.role!=='director')return;
 const label=entry.kind==='defect'&&entry.article?`дефект артикула ${entry.article}`:({comment:'комментарий',question:'вопрос',decision:'решение',viewed:'отметку о просмотре'})[entry.kind]||'запись';
 try{
   const historyEntry={id:crypto.randomUUID(),kind:'system',text:'Удалена запись заказа: '+label+'.',authorId:signedInUser.uid,author:profileName||roles[state.role],createdAt:isoNow(),photos:[]};
   const batch=writeBatch(db);
   batch.delete(doc(db,'orders',o.id,'entries',entryId));
   batch.set(doc(db,'orders',o.id,'entries',historyEntry.id),entryToCloud(historyEntry));
   await batch.commit();
   const latest=state.orders.find(order=>order.id===o.id);
   if(latest)latest.entries=latest.entries.filter(item=>item.id!==entryId);
   const cached=serverCache.get(o.id);
   if(cached)cached.entries=(cached.entries||[]).filter(item=>item.id!==entryId);
   applyCommittedOrder(o.id,{},historyEntry);
   void writeAudit('Удалена запись заказа',`Удалён ${label} из заказа № ${o.number}`,o.id,{entryId});
   render();toast('Запись удалена.');if(selectedId===o.id)openOrder(o.id);
 }catch(err){console.error('Не удалось удалить запись заказа',err);toast('Не удалось удалить запись. Повторите попытку.');}
}
async function confirmDelete(){if(!canManageUsers)return;const o=state.orders.find(x=>x.id===selectedId);if(!o)return;let archived=false;try{const sourceRef=doc(db,'orders',o.id),sourceSnap=await getDoc(sourceRef);if(!sourceSnap.exists()){toast('Заказ уже удалён или недоступен.');return}const sourceEntries=await getDocs(collection(db,'orders',o.id,'entries')),archiveRef=doc(db,'deletedOrders',o.id),archiveSnap=await getDoc(archiveRef);if(!archiveSnap.exists()||archiveSnap.data().complete!==true){if(!archiveSnap.exists()){const data=sourceSnap.data();await setDoc(archiveRef,{sourceOrderId:o.id,number:data.number||o.number,client:data.client||o.client||'',status:data.status||o.status,createdAt:data.createdAt||o.createdAt,createdBy:data.createdBy||'',createdByName:data.createdByName||o.author||'',articles:data.articles||[],returns:data.returns||[],...Object.fromEntries(['assembledAt','shippedAt','transferredAt','resumedAt','assemblyStartedAt','assemblyStartedBy','assemblyStartedByName','updatedAt','updatedBy','updatedByName'].filter(k=>data[k]!=null).map(k=>[k,data[k]])),entriesCount:sourceEntries.size,deletedAt:isoNow(),deletedBy:signedInUser.uid,deletedByName:profileName,deletedByEmail:signedInUser.email||'',complete:false})}for(let i=0;i<sourceEntries.docs.length;i+=450){const batch=writeBatch(db);for(const entrySnap of sourceEntries.docs.slice(i,i+450)){const entry=entryFromCloud(entrySnap.id,entrySnap.data());batch.set(doc(db,'deletedOrders',o.id,'entries',entrySnap.id),entryToCloud(entry))}await batch.commit()}await updateDoc(archiveRef,{complete:true})}archived=true;for(let i=0;i<sourceEntries.docs.length;i+=450){const batch=writeBatch(db);for(const entrySnap of sourceEntries.docs.slice(i,i+450))batch.delete(entrySnap.ref);await batch.commit()}await writeAudit('Удалён заказ',`Заказ № ${o.number}; статус: ${o.status}`,o.id);await queuePush(`Заказ № ${o.number} удалён`,`Заказ удалён администратором ${profileName || 'сотрудником'}.`,signedInUser.uid,o.id,'site','editing','',{isDeleted:true});await deleteDoc(sourceRef);entryUnsubscribes.get(o.id)?.();entryUnsubscribes.delete(o.id);serverCache.delete(o.id);state.orders=state.orders.filter(x=>x.id!==o.id);closeModal();render();toast('Заказ удалён и сохранён в истории.')}catch(err){console.error('Не удалось удалить заказ с архивированием',err);toast(archived?'Заказ сохранён в истории, но оригинал удалить не удалось. Повторите операцию позже.':'Не удалось заархивировать заказ. Оригинал сохранён. Проверьте правила Firestore и повторите попытку.')}}
async function showDeletedOrders(){
 if(!canManageUsers)return;
 let archives=[],cursor=null,hasMore=true,loading=false;
 const paint=()=>{
  const list=$('deletedArchiveList');if(!list)return;
  const rows=archives.filter(a=>a.complete===true).map(a=>`<div class="notice-item"><b>Заказ № ${esc(a.number||'—')} · ${esc(a.client||'без клиента')}</b><small>${esc(a.status||'')} · удалил ${esc(a.deletedByName||a.deletedByEmail||'администратор')} · ${fmtDateTime(a.deletedAt)} · записей: ${Number(a.entriesCount)||0}</small>${button('Открыть историю','view-deleted-order:'+esc(a.id),'small-button primary-soft')}</div>`).join('');
  list.innerHTML=rows||'<div class="danger-note">Удалённых заказов пока нет.</div>';
  const more=$('deletedArchiveLoadMore');if(more){more.hidden=!hasMore;more.disabled=loading;more.textContent=loading?'Загрузка…':'Загрузить ещё';}
 };
 showModal('История удалённых заказов','<div class="notice-list" id="deletedArchiveList"><div class="danger-note">Загрузка…</div></div><div class="history-load-more-wrap"><button type="button" id="deletedArchiveLoadMore" class="small-button primary-soft">Загрузить ещё</button></div>',[button('Назад','back-profile'),button('Закрыть','close')],'АРХИВ');
 const loadNextPage=async()=>{
  if(loading||!hasMore)return;loading=true;paint();
  try{
   const pageQuery=query(collection(db,'deletedOrders'),orderBy('deletedAt','desc'),...(cursor?[startAfter(cursor)]:[]),limit(50));
   const snap=await getDocs(pageQuery);cursor=snap.docs.at(-1)||cursor;hasMore=snap.docs.length===50;
   archives.push(...snap.docs.map(d=>({id:d.id,...d.data()})));
  }catch(err){console.error('Не удалось загрузить страницу архива заказов',err);toast('Не удалось загрузить историю. Проверьте опубликованные правила Firestore.');}
  finally{loading=false;paint();}
 };
 $('deletedArchiveLoadMore')?.addEventListener('click',loadNextPage);paint();await loadNextPage();
}
async function showDeletedOrder(id,{movement=false}={}){
 if(!canManageUsers)return;
 try{
  const archiveSnap=await getDoc(doc(db,'deletedOrders',id));
  if(!archiveSnap.exists()||archiveSnap.data().complete!==true){toast('Запись истории не найдена.');showDeletedOrders();return;}
  const a=archiveSnap.data(),entriesSnap=await getDocs(collection(db,'deletedOrders',id,'entries'));
  const entries=entriesSnap.docs.map(d=>({id:d.id,...entryFromCloud(d.id,d.data())})).sort((x,y)=>new Date(x.createdAt)-new Date(y.createdAt));
  const timeline=entries.map(e=>{
   const replyTarget=entries.find(x=>x.id===e.replyToEntryId);
   return `<article class="timeline-item"><div class="timeline-top"><span><b>${esc(e.author||'Сотрудник')}</b> · ${fmtDateTime(e.createdAt)}</span><span class="timeline-type">${esc(({defect:'ДЕФЕКТ',question:'ВОПРОС',decision:'РЕШЕНИЕ',comment:'КОММЕНТАРИЙ',viewed:'ПРОСМОТРЕНО',system:'СИСТЕМА'})[e.kind]||'ЗАПИСЬ')}</span></div>${replyTarget?`<div class="timeline-reply-reference"><b>Ответ на комментарий · ${esc(e.replyToAuthorName||replyTarget.author||'Сотрудник')}</b><div>${esc(String(e.replyToText||replyTarget.text||'').slice(0,220))}${String(e.replyToText||replyTarget.text||'').length>220?'…':''}</div></div>`:''}${e.article?`<div class="timeline-article">Артикул: ${esc(e.article)}</div>`:''}<div class="timeline-text">${esc(e.text||'')}</div>${e.photos?.length?`<div class="photo-grid">${e.photos.map(p=>`<img ${orderPreviewSource(p)} loading="lazy" decoding="async" alt="Фото из удалённого заказа" data-photo="${esc(p)}">`).join('')}</div>`:''}</article>`;
  }).join('');
  showModal(`Архив · заказ № ${a.number||'—'}`,`<div class="order-detail-head"><div><div class="detail-number">${esc(a.client||'')}</div><div class="detail-meta">Создан ${fmtDateTime(a.createdAt)} · удалил ${esc(a.deletedByName||a.deletedByEmail||'администратор')} · ${fmtDateTime(a.deletedAt)}</div></div><div>${statusPill(a.status||'Удалён')}</div></div><div class="timeline">${timeline||'<div class="danger-note">У заказа не было записей.</div>'}</div>`,[movement?'<button type="button" class="small-button" id="backToMovement">Назад к движению товара</button>':button('Назад к архиву','deleted-orders'),button('Закрыть','close')],'ИСТОРИЯ УДАЛЁННЫХ ЗАКАЗОВ');
  $('backToMovement')?.addEventListener('click',()=>{if(articleMovementOwner===signedInUser?.uid)openArticleMovement(articleMovementQuery,articleMovementArchive);});
 }catch(err){console.error('Не удалось открыть архивный заказ',err);toast('Не удалось открыть заказ из истории.');}
}
function paintNotices(){const unread=state.notices.some(n=>!n.read&&state.notificationSettings[n.category||(n.target==='chat'?'chat':'orders')]!==false);$('notificationButton').classList.toggle('has-notice',unread);paintChatBadge()}
async function disablePush(){try{if(!signedInUser)throw new Error('User is not signed in');const installationId=localStorage.getItem('ampPushInstallationId');const tokensRef=collection(db,'users',signedInUser.uid,'pushTokens');const snap=await getDocs(tokensRef);const batch=writeBatch(db);for(const tokenDoc of snap.docs){const data=tokenDoc.data()||{};if(installationId&&data.installationId===installationId)batch.delete(tokenDoc.ref)}await batch.commit();if(isAndroidWarehouse()||window.AndroidWarehouse)localStorage.setItem('warehouse_native_push_disabled_'+signedInUser.uid,'1');else await deleteToken(messaging).catch(()=>{});await refreshPushRegistrationStatus();toast('Push-уведомления выключены на этом устройстве.')}catch(err){console.error('Не удалось выключить push',err);toast('Не удалось выключить уведомления. Попробуйте ещё раз.')}}
async function toggleNotificationSetting(category){
 if(!signedInUser||!NOTIFICATION_CATEGORY_KEYS.includes(category))return;
 const previous={...state.notificationSettings},next=state.notificationSettings[category]===false;
 const updated={...state.notificationSettings,[category]:next};
 try{await updateDoc(doc(db,'users',signedInUser.uid),{notificationSettings:updated});state.notificationSettings=updated;toast(next?'Уведомления включены.':'Уведомления выключены.');showNotifications();}
 catch(err){console.error('Не удалось изменить настройку уведомлений',err);state.notificationSettings=previous;toast('Не удалось сохранить настройку уведомлений. Проверьте подключение и правила Firestore.');showNotifications();}
}
async function toggleExtraPhoneNotifications(){if(!signedInUser)return;const previous=state.extraPhoneNotifications;const next=!previous;try{await updateDoc(doc(db,'users',signedInUser.uid),{extraPhoneNotifications:next});state.extraPhoneNotifications=next;toast(next?'Дополнительные уведомления на все устройства включены.':'Дополнительные уведомления на все устройства выключены.');showNotifications()}catch(err){console.error('Не удалось сохранить настройку дополнительных уведомлений на все устройства',err);state.extraPhoneNotifications=previous;toast('Не удалось сохранить настройку. Проверьте подключение и права доступа.');showNotifications()}}

let chatMessages=[],olderChatMessages=[],chatOldestCursor=null,hasOlderChatMessages=false,loadingOlderChatMessages=false,chatPendingScrollRestore=null;
let knownChatPeople=[];
let chatMentionPeopleLoading=false;
let chatPeopleLoadPromise=null;
async function loadCurrentChatPeople(){
  if(!signedInUser)return;
  if(chatPeopleLoadPromise)return chatPeopleLoadPromise;
  chatMentionPeopleLoading=true;
  chatPeopleLoadPromise=(async()=>{
    try{
      // The staff directory is the safe, role-available source. Regular employees
      // cannot list private user profiles, so do not query /users from the client.
      await loadStaffDirectory();
      knownChatPeople=[...staffDirectory.values()]
        .map(person=>({id:String(person.uid||person.id||''),name:chatDisplayName(person.displayName||person.name||''),roleLabel:String(person.roleLabel||roles[person.role]||''),active:person.active===true}))
        .filter(person=>person.id&&person.name&&person.active&&person.id!==signedInUser?.uid)
        .sort((a,b)=>a.name.localeCompare(b.name,'ru')||a.id.localeCompare(b.id));
      chatMentionSuggestions();
      entryMentionSuggestions();
    }catch(err){
      console.warn('Не удалось обновить список сотрудников для упоминаний',err);
    }finally{chatMentionPeopleLoading=false;chatPeopleLoadPromise=null;}
  })();
  return chatPeopleLoadPromise;
}

function startChatReply(messageId){
  const message=findChatMessage(messageId);
  if(!message)return;
  chatReplyTo=message;
  const preview=$('chatReplyPreview');
  if(preview){
    preview.innerHTML='<div><b>Ответ для '+esc(message.authorName||'Сотрудника')+'</b><span>'+esc(message.text||'📷 Фото')+'</span></div><button type="button" class="chat-reply-cancel" data-action="cancel-chat-reply">×</button>';
    preview.hidden=false;
  }
  $('chatInput')?.focus();
}

function cancelChatReply(){
  chatReplyTo=null;
  const preview=$('chatReplyPreview');
  if(preview){preview.hidden=true;preview.innerHTML='';}
}

function chatDisplayName(value){
  const name=String(value||'Сотрудник').trim();
  const normalized=name.toLocaleLowerCase('ru').replace(/\s+/g,' ');
  if(normalized==='глеб тест'||normalized==='gleb test')return 'Test';
  if(normalized==='глеб бурячок'||normalized==='gleb боричок'||normalized==='gleb boryachok')return 'Глеб';
  return name;
}
function chatMentionToken(name){
  return String(name||'').trim().split(/\s+/)[0].replace(/[^\p{L}\p{N}_-]/gu,'');
}
function renderChatText(text){
  let out=esc(text||'');
  out=out.replace(/(^|[\s])(@[\p{L}\p{N}_-]{2,})/gu,'$1<span class="chat-mention">$2</span>');
  return out;
}
function chatMentionSuggestions(){
  const input=$('chatInput'), list=$('chatMentionSuggestions');
  if(!input||!list)return;
  const value=input.value.slice(0,input.selectionStart??input.value.length);
  const match=value.match(/(?:^|[\s])@([\p{L}\p{N}_-]*)$/u);
  if(!match){list.hidden=true;list.innerHTML='';return;}
  const needle=match[1].toLocaleLowerCase('ru');
  const people=[...new Map(knownChatPeople.filter(p=>p.id&&p.name&&p.active!==false).map(p=>[p.id,p])).values()]
    .filter(p=>p.id!==signedInUser?.uid)
    .filter(p=>chatMentionToken(p.name).toLocaleLowerCase('ru').startsWith(needle))
    .slice(0,6);
  if(!people.length){list.hidden=true;list.innerHTML='';return;}
  list.innerHTML=people.map(p=>'<button type="button" data-chat-mention="'+esc(chatMentionToken(p.name))+'">@'+esc(chatMentionToken(p.name))+' <small>'+esc(p.name)+'</small></button>').join('');
  list.hidden=false;
}
function clientNameSuggestions(inputId,listId){
  const input=$(inputId),list=$(listId);
  if(!input||!list)return;
  const needle=input.value.trim().toLocaleLowerCase('ru');
  if(!needle){list.hidden=true;list.innerHTML='';return;}
  // The client directory is the single source of truth for autocomplete.
  // Never infer suggestions from historical orders.
  const matches=(clients||[])
    .filter(c=>!c.hiddenFromDirectory)
    .map(c=>({name:String(c.name||'').trim(),client:c}))
    .filter(c=>c.name&&!/подробное описание|тестовый клиент|^тест\\b/i.test(c.name))
    .filter(c=>c.name.toLocaleLowerCase('ru').includes(needle))
    .sort((a,b)=>{
      const x=a.name.toLocaleLowerCase('ru'),y=b.name.toLocaleLowerCase('ru');
      const xs=x.startsWith(needle)?1:0,ys=y.startsWith(needle)?1:0;
      return ys-xs||x.localeCompare(y,'ru');
    })
    .slice(0,8);
  if(!matches.length){list.hidden=true;list.innerHTML='';return;}
  list.innerHTML=matches.map(c=>'<button type="button" class="client-suggestion" data-order-client-suggestion="'+esc(c.client.id)+'" data-client-name="'+esc(c.name)+'"><b>'+esc(c.name)+'</b><small>'+esc([c.client.phone,c.client.address].filter(Boolean).join(' · ')||'Клиент из справочника')+'</small></button>').join('');
  list.hidden=false;
}
function chooseOrderClientSuggestion(inputId,listId,clientId){
  const input=$(inputId),list=$(listId);
  if(!input)return;
  const client=clients.find(c=>c.id===clientId);
  if(!client)return;
  input.value=String(client.name||'').trim();
  input.dataset.clientId=client.id;
  persistOrderFormDraft();
  if(list){list.hidden=true;list.innerHTML='';}
  input.focus();
}
function entryMentionSuggestions(){
  const input=$('entryText'),list=$('entryMentionSuggestions');
  if(!input||!list)return;
  const value=input.value.slice(0,input.selectionStart??input.value.length);
  const match=value.match(/(?:^|[\s])@([\p{L}\p{N}_-]*)$/u);
  if(!match){list.hidden=true;list.innerHTML='';return;}
  const needle=match[1].toLocaleLowerCase('ru');
  const people=[...new Map(knownChatPeople.filter(p=>p.id&&p.name&&p.active!==false).map(p=>[p.id,p])).values()]
    .filter(p=>p.id!==signedInUser?.uid)
    .filter(p=>chatMentionToken(p.name).toLocaleLowerCase('ru').startsWith(needle))
    .slice(0,6);
  if(!people.length){list.hidden=true;list.innerHTML='';return;}
  list.innerHTML=people.map(p=>'<button type="button" data-entry-mention="'+esc(chatMentionToken(p.name))+'" data-entry-mention-id="'+esc(p.id)+'">@'+esc(chatMentionToken(p.name))+' <small>'+esc(p.name)+(p.roleLabel?' · '+esc(p.roleLabel):'')+'</small></button>').join('');
  list.hidden=false;
}
function readEntryMentionSelections(){
  try{const value=JSON.parse(modal?.dataset.entryMentionSelections||'[]');return Array.isArray(value)?value.filter(item=>item&&typeof item.id==='string'&&typeof item.token==='string'):[];}catch{return [];}
}
function renderEntryMentionSelections(){
  const box=$('entryMentionSelected'),input=$('entryText');
  if(!box||!input)return;
  const textTokens=new Set([...input.value.matchAll(/(?:^|[\s])@([\p{L}\p{N}_-]{2,})/gu)].map(match=>match[1].toLocaleLowerCase('ru')));
  const selections=readEntryMentionSelections().filter(item=>textTokens.has(item.token.toLocaleLowerCase('ru'))&&knownChatPeople.some(person=>person.id===item.id&&person.active));
  if(modal)modal.dataset.entryMentionSelections=JSON.stringify(selections);
  box.innerHTML=selections.map(item=>{const person=knownChatPeople.find(candidate=>candidate.id===item.id);return person?'<button type="button" class="entry-mention-chip" data-remove-entry-mention="'+esc(person.id)+'" title="Убрать упоминание">@'+esc(item.token)+' <span>'+esc(person.name)+'</span> ×</button>':'';}).join('');
  box.hidden=!selections.length;
}
function insertEntryMention(token,userId=''){
  const input=$('entryText'),list=$('entryMentionSuggestions');
  if(!input)return;
  const start=input.selectionStart??input.value.length;
  const before=input.value.slice(0,start).replace(/@[\p{L}\p{N}_-]*$/u,'@'+token);
  const after=input.value.slice(start).replace(/^\s/u,'');
  const separator=' ';
  input.value=before+separator+after;
  const pos=before.length+separator.length;
  input.setSelectionRange(pos,pos);
  if(userId){
    const selections=readEntryMentionSelections().filter(item=>item.id!==userId);
    selections.push({id:String(userId),token:String(token)});
    if(modal)modal.dataset.entryMentionSelections=JSON.stringify(selections);
    renderEntryMentionSelections();
  }
  if(list){list.hidden=true;list.innerHTML='';}
  input.focus();
}
function resolveOrderCommentMentions(text){
  const tokens=[...new Set([...String(text||'').matchAll(/(?:^|[\s])@([\p{L}\p{N}_-]{2,})/gu)].map(match=>match[1].toLocaleLowerCase('ru')))];
  const selected=readEntryMentionSelections().filter(item=>tokens.includes(item.token.toLocaleLowerCase('ru')));
  const recipients=new Map(),ambiguous=[];
  for(const token of tokens){
    const selectedForToken=selected.filter(item=>item.token.toLocaleLowerCase('ru')===token);
    if(selectedForToken.length){
      selectedForToken.forEach(item=>{const person=knownChatPeople.find(candidate=>candidate.id===item.id&&candidate.active);if(person&&person.id!==signedInUser?.uid)recipients.set(person.id,person);});
      continue;
    }
    const matches=knownChatPeople.filter(person=>person.active&&person.id!==signedInUser?.uid&&chatMentionToken(person.name).toLocaleLowerCase('ru')===token);
    if(matches.length===1)recipients.set(matches[0].id,matches[0]);
    else if(matches.length>1)ambiguous.push(token);
  }
  return {recipients:[...recipients.values()],ambiguous};
}
function insertChatMention(token){
  const input=$('chatInput'),list=$('chatMentionSuggestions');
  if(!input)return;
  const start=input.selectionStart??input.value.length;
  const before=input.value.slice(0,start).replace(/@[\p{L}\p{N}_-]*$/u,'@'+token);
  const after=input.value.slice(start).replace(/^\s/u,'');
  const separator=' ';
  input.value=before+separator+after;
  const pos=before.length+separator.length;
  input.setSelectionRange(pos,pos);
  if(list){list.hidden=true;list.innerHTML='';}
  input.focus();
}
async function toggleChatLike(messageId){
  if(!signedInUser||!messageId)return;
  const message=findChatMessage(messageId),viewerId=signedInUser.uid;
  if(!message)return;
  let added=false,updatedLikes;
  try{
    await runTransaction(db,async tx=>{
      const ref=doc(db,'chatMessages',messageId),snap=await tx.get(ref);
      if(!snap.exists())throw new Error('Сообщение уже удалено');
      const likes=Array.isArray(snap.data().likes)?snap.data().likes:[];
      added=!likes.includes(viewerId);
      updatedLikes=added?[...likes,viewerId]:likes.filter(id=>id!==viewerId);
      tx.update(ref,{likes:added?arrayUnion(viewerId):arrayRemove(viewerId)});
    });
    if(signedInUser?.uid!==viewerId)return;
    updateOlderChatMessage(message,{likes:updatedLikes});
    if(added&&message.authorId&&message.authorId!==viewerId)await queuePush('Вам поставили лайк',profileName+' понравилось ваше сообщение: '+((message.text||'📷 Фото').slice(0,160)),signedInUser.uid,'','chat','likes',message.authorId);
  }catch(err){console.error('Не удалось изменить реакцию',err);toast('Не удалось сохранить реакцию. Проверьте доступ к Firestore.');}
}
// Paged history isn't subscribed. Reflect confirmed changes in this session only.
function updateOlderChatMessage(message,patch){
  if(!message||!olderChatMessages.includes(message))return;
  Object.assign(message,patch);
  renderChatMessages({preserveScroll:true});
}
async function editChatMessage(id){
  const message=findChatMessage(id);
  if(!message||message.authorId!==signedInUser?.uid){toast('Изменять можно только свои сообщения.');return;}
  const next=prompt('Изменить сообщение:',String(message.text||''));
  if(next===null)return;
  const text=next.trim();
  if(!text&&!message.photos?.length){toast('Нельзя оставить пустое сообщение без фото.');return;}
  if(text.length>1000){toast('Максимум 1000 символов.');return;}
  const patch={text,editedAt:isoNow()};
  try{await updateDoc(doc(db,'chatMessages',id),patch);updateOlderChatMessage(message,patch);toast('Сообщение изменено.');}
  catch(err){console.error('Не удалось изменить сообщение',err);toast('Не удалось изменить сообщение. Проверьте правила Firestore.');}
}
async function acknowledgeUrgentChatMessage(messageId){
  if(!signedInUser||!messageId)return;
  const message=findChatMessage(messageId),viewerId=signedInUser.uid;
  try{
    await updateDoc(doc(db,'chatMessages',messageId),{urgentAckBy:arrayUnion(viewerId)});
    if(signedInUser?.uid!==viewerId)return;
    const confirmed=Array.isArray(message?.urgentAckBy)?message.urgentAckBy:[];
    updateOlderChatMessage(message,{urgentAckBy:[...new Set([...confirmed,viewerId])]});
    await deleteDoc(doc(db,'chatUnread',viewerId+'_'+messageId)).catch(()=>{});
    toast('Получение срочного обращения подтверждено.');
  }
  catch(err){console.error('Не удалось подтвердить срочное обращение',err);toast('Не удалось подтвердить получение. Проверьте соединение.');}
}
function findChatMessage(id){return [...chatMessages,...olderChatMessages].find(m=>m.id===id);}
async function copyChatMessage(id){
  const m=findChatMessage(id);if(!m)return;
  const value=[m.authorName||'Сотрудник',m.text||'',...(Array.isArray(m.photos)?m.photos:[])].filter(Boolean).join('\n');
  try{await navigator.clipboard.writeText(value);toast('Сообщение скопировано.');}
  catch{const ta=document.createElement('textarea');ta.value=value;document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();toast(ok?'Сообщение скопировано.':'Не удалось скопировать сообщение.');}
}
async function shareChatMessage(id){
  const m=findChatMessage(id);if(!m)return;
  const text=[m.authorName||'Сотрудник',m.text||'📷 Фото'].filter(Boolean).join(': ');
  const urls=Array.isArray(m.photos)?m.photos:[];
  if(urls.length){photoSharing.open(urls.length===1?urls[0]:urls);return;}
  try{if(navigator.share){await navigator.share({title:'Сообщение из Warehouse Orders',text,...(urls.length===1?{url:urls[0]}:{})});return;}}
  catch(err){if(err?.name==='AbortError')return;console.warn('Системная отправка недоступна',err);}
  const value=[text,...urls].join('\n');
  try{await navigator.clipboard.writeText(value);toast(urls.length?'Текст и ссылки на фото скопированы.':'Текст сообщения скопирован.');}
  catch{toast('Поделиться не удалось. Используй «Копировать» в меню сообщения.');}
}
async function fetchPhotoBlob(url){
  const cached=recentOrderPhotos.get(url);
  if(cached)return cached;
  const uid=signedInUser?.uid;
  const orderPhoto=typeof url==='string'&&/^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/[^/]+\/o\/orders%2f/i.test(url);
  const response=await fetch(url,{mode:'cors',cache:orderPhoto?'force-cache':'default'});
  if(!response.ok)throw new Error(`Не удалось загрузить фото (HTTP ${response.status}).`);
  const source=await response.blob();
  if(!source.type.startsWith('image/'))throw new Error('Ссылка не вернула изображение.');
  if(orderPhoto&&uid&&uid===signedInUser?.uid)rememberOrderPhoto(url,source);
  return source;
}
async function fetchPhotoAsPng(url){
  return photoBlobAsPng(await fetchPhotoBlob(url));
}
async function photoBlobAsPng(source){
  if(source.type==='image/png')return source;
  if(typeof createImageBitmap!=='function')throw new Error('Браузер не умеет преобразовать фото для буфера обмена.');
  const bitmap=await createImageBitmap(source),canvas=document.createElement('canvas');
  canvas.width=bitmap.width;canvas.height=bitmap.height;
  canvas.getContext('2d').drawImage(bitmap,0,0);bitmap.close();
  const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!png)throw new Error('Не удалось подготовить PNG для буфера обмена.');
  return png;
}
async function createDefectPhotoCollage(photos,context='',isCurrent=()=>true){
  const label=String(context||'').trim().slice(0,100);
  const images=[],canvas=document.createElement('canvas');
  const checkCurrent=()=>{if(!isCurrent())throw new DOMException('Сборка отменена','AbortError');};
  try{
    // Read dimensions before choosing rows. Use the original files, including
    // on WebViews without createImageBitmap, and never crop to thumbnail bounds.
    for(const [index,source] of photos.entries()){
      checkCurrent();
      const blob=typeof source==='string'?await fetchPhotoBlob(source):source;
      const image=new Image(),url=URL.createObjectURL(blob);
      try{
        await new Promise((resolve,reject)=>{
          image.onload=resolve;
          image.onerror=()=>reject(new Error(`Не удалось открыть фото ${index+1}. Выберите JPG, PNG или WebP.`));
          image.src=url;
        });
        if(!image.naturalWidth||!image.naturalHeight)throw new Error(`Не удалось определить размер фото ${index+1}.`);
        images.push(image);
      }finally{URL.revokeObjectURL(url);}
    }
    // Keep PNG for clipboard, downloads and both native bridges. If a dense
    // photo exceeds the bridge limit, resize directly from the originals.
    const maxBytes=20*1024*1024;
    let pixels=12000000;
    for(let attempt=0;attempt<4;attempt++){
      checkCurrent();
      const {width,height,header,tiles}=planPhotoCollage(images,!!label,pixels);
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw new Error('Не удалось подготовить изображение. Попробуйте меньше фото.');
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      ctx.fillStyle='#111820';ctx.fillRect(0,0,width,height);
      if(label){
        ctx.fillStyle='#f4f7fb';ctx.font='600 '+Math.max(1,Math.round(header*.55))+'px system-ui, sans-serif';
        ctx.textBaseline='middle';
        ctx.fillText(label,Math.round(width*.018),header/2,Math.floor(width*.964));
      }
      for(const [index,{x,y,w,h}] of tiles.entries()){
        checkCurrent();
        const image=images[index];
        if(image.decode)await image.decode();
        ctx.drawImage(image,x,y,w,h);
      }
      const result=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(result?.size&&result.size<=maxBytes)return result;
      pixels=Math.floor(width*height*(result?.size ? .94*maxBytes/result.size : .6));
    }
    throw new Error('Не удалось собрать коллаж до 20 МБ. Уменьшите количество фото.');
  }finally{
    canvas.width=canvas.height=1;
    for(const image of images)image.removeAttribute?.('src');
  }
}
function openPhotoCollageTool(){
  const replaceSidebar=sidebarHistoryEntry;
  if(replaceSidebar)closeSidebar(true);
  const native=window.AndroidWarehouse,android=typeof native?.sharePhoto==='function';
  const actions=android
    ? [button('Поделиться коллажем','share-photo-collage','primary-button')]
    : ['<a id="collageDownload" class="small-button collage-download" aria-disabled="true" download>Скачать коллаж</a>',button('Скопировать коллаж','copy-photo-collage','primary-button')];
  showModal('Создать коллаж',`<div id="collageWorkspace"><div id="collageInputs">
    <div class="field"><label for="collageClientName">Имя клиента (необязательно)</label><input id="collageClientName" type="text" maxlength="100" placeholder="Например, Иван Петров"></div>
    <label class="upload-box" for="collageFiles">＋ Добавить фото<input id="collageFiles" type="file" accept="image/*" multiple></label>
    <p class="field-hint">От 2 до 12 фото без обрезки · JPG, PNG, WebP</p></div>
    <button id="collageResult" type="button" hidden disabled>
      <img alt="Готовый коллаж"><span>Увеличить коллаж</span>
    </button>
    <div id="collagePreview" class="collage-tool-preview"><div class="field-hint">Перетащите сюда фотографии или выберите их выше.</div></div></div>`,[
    '<p id="collageStatus" class="field-hint collage-export-status" role="status">Выберите хотя бы две фотографии.</p>',button('Закрыть','close'),...actions
  ],'ИНСТРУМЕНТЫ ФОТО',{replaceSidebar});

  const picker=$('collageFiles'),name=$('collageClientName'),preview=$('collagePreview'),status=$('collageStatus'),download=$('collageDownload');
  const send=$('modalFoot').querySelector('[data-action="copy-photo-collage"],[data-action="share-photo-collage"]');
  const result=$('collageResult'),image=result.querySelector('img');
  result.addEventListener('click',()=>inspectPreview(image));
  image.draggable=false;
  const photos=[];
  let prepared=null,revision=0,timer,queue=Promise.resolve();
  send.disabled=true;

  const clearPrepared=()=>{
    prepared=null;
    result.hidden=result.disabled=true;
    if(image.hasAttribute('src')){
      URL.revokeObjectURL(image.src);
      image.removeAttribute('src');
    }
    if(download){
      download.removeAttribute('href');
      download.setAttribute('aria-disabled','true');
    }
  };
  const prepare=()=>{
    clearTimeout(timer);
    const current=++revision;
    clearPrepared();
    send.disabled=true;
    if(photos.length<2){status.textContent=photos.length?'Добавьте ещё одно фото.':'Выберите хотя бы две фотографии.';return;}
    status.textContent='Собираю коллаж…';
    const files=photos.map(photo=>photo.file),label=name.value.trim();
    timer=setTimeout(()=>{
      queue=queue.then(async()=>{
        if(current!==revision)return;
        try{
          const blob=await createDefectPhotoCollage(files,label,()=>current===revision);
          if(current!==revision)return;
          image.src=URL.createObjectURL(blob);
          await image.decode();
          if(current!==revision)return;
          prepared=blob;
          result.hidden=result.disabled=false;
          if(download){
            download.href=image.src;
            download.download='collage-'+Date.now()+'.png';
            download.removeAttribute('aria-disabled');
          }
          send.disabled=false;
          status.textContent=`PNG · ${image.naturalWidth} × ${image.naturalHeight} пикс. · ${(blob.size/1048576).toLocaleString('ru-RU',{maximumFractionDigits:1})} МБ`;
        }catch(error){
          if(current!==revision)return;
          clearPrepared();
          status.textContent=error.message||'Не удалось собрать коллаж.';
        }
      });
    },150);
  };
  const renderPreview=()=>{
    preview.innerHTML=photos.length?'<div class="collage-preview-grid">'+photos.map(({url},index)=>
      '<div class="collage-preview-item"><img src="'+esc(url)+'" alt="Фото '+(index+1)+'"><span>'+(index+1)+'</span><button type="button" aria-label="Убрать фото" data-remove-collage-photo="'+index+'">×</button></div>'
    ).join('')+'</div><small class="field-hint">'+photos.length+' из 12 фото · нажмите на снимок, чтобы увеличить</small>':'<div class="field-hint">Перетащите сюда фотографии или выберите их выше.</div>';
    prepare();
  };
  const addPhotos=files=>{
    const images=[...files].filter(file=>file.type.startsWith('image/')||/\.(?:jpe?g|png|webp)$/i.test(file.name));
    if(!images.length){status.textContent='Выберите фотографии JPG, PNG или WebP.';return;}
    if(photos.length+images.length>12){status.textContent='В один коллаж можно добавить не более 12 фото.';return;}
    photos.push(...images.map(file=>({file,url:URL.createObjectURL(file)})));
    renderPreview();
  };
  picker.addEventListener('change',()=>{if(picker.files.length)addPhotos(picker.files);picker.value='';});
  name.addEventListener('input',prepare);
  preview.addEventListener('click',event=>{
    const remove=event.target.closest('[data-remove-collage-photo]');
    if(!remove)return;
    const [photo]=photos.splice(Number(remove.dataset.removeCollagePhoto),1);
    URL.revokeObjectURL(photo.url);
    renderPreview();
  });
  $('collageWorkspace').addEventListener('dragover',event=>event.preventDefault());
  $('collageWorkspace').addEventListener('drop',event=>{event.preventDefault();if(event.dataTransfer?.files.length)addPhotos(event.dataTransfer.files);});
  download?.addEventListener('click',()=>{if(prepared)status.textContent='Скачивание PNG началось.';});
  send.addEventListener('click',async()=>{
    if(!prepared)return;
    const current=revision;
    send.disabled=true;
    status.textContent=android?'Открываю меню отправки…':'Копирую коллаж…';
    try{
      await deliverSharedPhoto(prepared,android?'apps':'copy',{native,desktop:window.warehouseDesktop,nav:navigator});
      if(current===revision)status.textContent=android?'Коллаж готов к отправке.':'Коллаж скопирован.';
    }catch(error){
      if(current===revision)status.textContent=!android&&error.name==='NotAllowedError'
        ? 'Браузер не разрешил копирование. Скачайте PNG.'
        : error.message||'Не удалось обработать коллаж.';
    }
    finally{if(current===revision)send.disabled=false;}
  });
  const observer=new MutationObserver(()=>{
    if(!modal.hidden&&preview.isConnected)return;
    observer.disconnect();
    revision++;clearTimeout(timer);clearPrepared();
    photos.forEach(photo=>URL.revokeObjectURL(photo.url));
  });
  observer.observe(modal,{attributes:true,attributeFilter:['hidden']});
  observer.observe($('modalBody'),{childList:true});
}
function startBrowserPhotoCopy(url){
  if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw new Error('Этот браузер не поддерживает копирование изображений.');
  const pngPromise=fetchPhotoAsPng(url);
  const writePromise=navigator.clipboard.write([new ClipboardItem({'image/png':pngPromise})]);
  return {pngPromise,writePromise};
}
function sharePhotoViaViber(url){if(url)photoSharing.open(url);}
async function copyPhotoGroup(urls,context='Фото дефекта'){
  if(!Array.isArray(urls)||urls.length<2)return;
  if(window.AndroidWarehouse?.sharePhotosToViber){
    try{window.AndroidWarehouse.sharePhotosToViber(JSON.stringify(urls),'');toast(`Готовлю ${urls.length} фото для Viber…`);return;}
    catch(err){console.warn('Не удалось отправить группу фото в Android Viber',err);}
  }
  const isDesktopRuntime=window.warehouseDesktop?.isDesktopApp===true||/Electron/i.test(navigator.userAgent);
  if(isDesktopRuntime&&!window.warehouseDesktop?.sharePhotoToViber){
    toast('Обнови Windows-приложение через меню значка в системном трее и повтори копирование.');
    return;
  }
  try{
    if(window.warehouseDesktop?.sharePhotoToViber){
      const collage=await createDefectPhotoCollage(urls);
      const reader=new FileReader();
      const dataUrl=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('Не удалось прочитать коллаж.'));reader.readAsDataURL(collage);});
      const result=await window.warehouseDesktop.sharePhotoToViber(dataUrl,'',false);
      if(!result?.copied)throw new Error('Windows-приложение не подтвердило копирование коллажа.');
    }else{
      if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw new Error('Браузер не поддерживает копирование изображений.');
      const collagePromise=createDefectPhotoCollage(urls);
      await navigator.clipboard.write([new ClipboardItem({'image/png':collagePromise})]);
    }
    toast(`${urls.length} фото объединены в одно изображение и скопированы. Вставь в Viber через Ctrl+V.`);
  }catch(err){console.error('Не удалось скопировать фотографии дефекта',err);toast('Не удалось скопировать фото: '+(err?.message||'проверь интернет и попробуй ещё раз'));}
}
async function copyPhotoToClipboard(url,context='Фото из заказа'){
  if(!url)return;
  let desktopError=null;
  try{
    if(window.warehouseDesktop?.sharePhotoToViber){
      const result=await window.warehouseDesktop.sharePhotoToViber(url,context,false);
      if(result?.copied){toast('Фото скопировано в буфер. Открой Viber, выбери чат и нажми Ctrl+V.');return;}
      throw new Error('Приложение не подтвердило копирование фото.');
    }
  }catch(err){desktopError=err;console.warn('Не удалось скопировать фото через Windows',err);}
  try{
    const copy=startBrowserPhotoCopy(url);
    await copy.writePromise;
    toast('Фото скопировано в буфер обмена. Открой Viber, выбери чат и нажми Ctrl+V.');
  }catch(err){
    console.error('Не удалось скопировать фото',err);
    const reason=desktopError?.message||err?.message||'Неизвестная ошибка';
    toast(`Не удалось скопировать фото: ${reason}`);
  }
}
async function shareChatMessageViaViber(id){
  const m=findChatMessage(id);if(!m)return;
  const urls=Array.isArray(m.photos)?m.photos:[];
  if(urls.length){photoSharing.open(urls.length===1?urls[0]:urls);return;}
  const message=[m.authorName||'Сотрудник',m.text||'📷 Фото',...urls].filter(Boolean).join('\n');
  const shareUrl='viber://forward?text='+encodeURIComponent(message.slice(0,200));
  // Launch the Viber protocol from the direct click gesture. If Windows has no handler,
  // the message is still copied so it can be pasted into Viber Desktop manually.
  try{await navigator.clipboard.writeText(message);toast('Текст сообщения скопирован — если Viber не открылся, вставь его в нужный чат.');}
  catch{}
  window.location.href=shareUrl;
}
function showChatReaders(id){
  const m=findChatMessage(id);if(!m)return;
  const readIds=new Set(Array.isArray(m.readBy)?m.readBy:[]);
  const people=[...new Map([
    ...knownChatPeople.filter(p=>p.active!==false),
    {id:signedInUser?.uid,name:profileName}
  ].filter(p=>p.id&&p.name).map(p=>[p.id,{id:p.id,name:chatDisplayName(p.name)}])).values()];
  const read=people.filter(p=>readIds.has(p.id));
  const body=$('modalBody');if(!body)return;
  body.querySelector('.chat-readers-overlay')?.remove();
  const overlay=document.createElement('div');
  overlay.className='chat-readers-overlay';
  overlay.innerHTML='<section class="chat-readers-dialog" role="dialog" aria-modal="true" aria-label="Статистика прочтения"><header><b>Прочтение сообщения</b><button type="button" class="chat-readers-close" aria-label="Закрыть">×</button></header><div class="chat-readers-list"><b>Прочитали ('+read.length+')</b>'+(read.length?read.map(p=>'<div class="chat-reader-name">✓ '+esc(p.name)+'</div>').join(''):'<div class="chat-empty">Пока никто не прочитал.</div>')+'</div></section>';
  body.appendChild(overlay);
  const close=()=>overlay.remove();
  overlay.querySelector('.chat-readers-close')?.addEventListener('click',close);
  overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  const onKey=e=>{if(e.key==='Escape'){close();document.removeEventListener('keydown',onKey);}};
  document.addEventListener('keydown',onKey);
}
function normalizeChatMessageDoc(d){
  const data=d.data()||{},hasPendingWrites=d.metadata?.hasPendingWrites===true;
  // Receipts, edits and likes also set hasPendingWrites. Only a newly
  // created message has an unresolved server timestamp on createdAt.
  const estimated=hasPendingWrites&&data.createdAt==null?d.data({serverTimestamps:'estimate'})?.createdAt:null;
  return {id:d.id,...data,hasPendingWrites,sending:estimated!=null,source:'chat-message',text:String(data.text??data.message??data.content??''),authorName:data.authorName??data.author??data.userName??'Сотрудник',createdAt:data.createdAt??estimated??data.timestamp??data.sentAt??data.date,photos:Array.isArray(data.photos)?data.photos:(Array.isArray(data.images)?data.images:[])};
}
async function loadOlderChatMessages(){
  if(loadingOlderChatMessages||!hasOlderChatMessages||!$('chatMessages'))return;
  loadingOlderChatMessages=true;
  const box=$('chatMessages');
  try{
    if(chatOldestCursor){
      const olderQuery=query(collection(db,'chatMessages'),where('createdAt','>=',new Date(0)),where('createdAt','<=',new Date('9999-12-31T23:59:59.999Z')),orderBy('createdAt','desc'),startAfter(chatOldestCursor),limit(50));
      const snap=await getDocs(olderQuery);
      if($('chatMessages')!==box)return;
      if(!snap.empty){
        chatPendingScrollRestore={top:box.scrollTop,height:box.scrollHeight};
        const known=new Set([...chatMessages,...olderChatMessages].map(m=>m.id));
        const loaded=snap.docs.map(normalizeChatMessageDoc).filter(m=>(m.text||m.photos.length)&&!known.has(m.id));
        olderChatMessages=[...olderChatMessages,...loaded];
        markChatMessagesRead(loaded);
        chatOldestCursor=snap.docs.length===50?snap.docs.at(-1):null;
        hasOlderChatMessages=snap.docs.length===50||!chatLegacyHistoryLoaded;
        renderChatMessages();
        if(chatOldestCursor)return;
      }else chatOldestCursor=null;
    }
    // Legacy records may use string dates or timestamp/sentAt/date instead of
    // createdAt. Load them only when the user reaches the end of modern history.
    if(!chatLegacyHistoryLoaded&&!chatLegacyHistoryLoading){
      chatLegacyHistoryLoading=true;
      const legacyQuery=query(collection(db,'chatMessages'),orderBy(documentId()),...(chatLegacyHistoryCursor?[startAfter(chatLegacyHistoryCursor)]:[]),limit(50));
      const legacySnap=await getDocs(legacyQuery);
      if($('chatMessages')!==box)return;
      const known=new Set([...chatMessages,...olderChatMessages].map(m=>m.id));
      const legacy=legacySnap.docs.filter(d=>{
        const canonical=d.data()?.createdAt;
        return !(canonical&&typeof canonical.toMillis==='function');
      }).map(normalizeChatMessageDoc).filter(m=>(m.text||m.photos.length)&&!known.has(m.id));
      chatLegacyHistoryCursor=legacySnap.docs.at(-1)||chatLegacyHistoryCursor;
      chatPendingScrollRestore={top:box.scrollTop,height:box.scrollHeight};
      olderChatMessages=[...olderChatMessages,...legacy];
      markChatMessagesRead(legacy);
      chatLegacyHistoryLoaded=legacySnap.docs.length<50;
      hasOlderChatMessages=!chatLegacyHistoryLoaded;
      renderChatMessages();
    }
  }catch(err){console.error('Не удалось загрузить старые сообщения чата',err);toast('Не удалось загрузить старые сообщения. Проверьте соединение.');}
  finally{if($('chatMessages')===box){chatLegacyHistoryLoading=false;loadingOlderChatMessages=false;}}
}
// Register chat-menu dismissal handlers once, not once for every rendered message.
document.addEventListener('click',event=>{
  document.querySelectorAll('.chat-message-menu[open]').forEach(menu=>{
    if(!menu.contains(event.target))menu.removeAttribute('open');
  });
});
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  document.querySelectorAll('.chat-message-menu[open]').forEach(menu=>menu.removeAttribute('open'));
});
function renderChatMessages(options={}){
  const box=$('chatMessages');
  if(!box)return;
  const wasAtBottom=typeof options.wasAtBottom==='boolean'?options.wasAtBottom:box.scrollHeight-box.clientHeight-box.scrollTop<80;
  const previousScrollTop=Number.isFinite(options.oldTop)?options.oldTop:box.scrollTop;
  const menuId=box.querySelector?.('.chat-message-menu[open]')?.closest('[data-group-message-id]')?.dataset.groupMessageId;
  const queryText=chatFilterText.toLocaleLowerCase('ru');
  const activeChatFilter=$('chatFilter')?.value||chatFilterMode||'all';
  const orderCommentMessages=(activeChatFilter==='all'||activeChatFilter==='orders'?state.orders:[]).flatMap(o=>(o.entries||[]).filter(e=>e.kind==='comment'&&String(e.text||'').trim()).map(e=>({id:'order-comment-'+o.id+'-'+e.id,source:'order-comment',orderId:o.id,orderNumber:o.number,client:o.client||'',authorName:e.author||'Сотрудник',text:e.text||'',createdAt:e.createdAt||o.createdAt,photos:Array.isArray(e.photos)?e.photos:[]}))).sort((x,y)=>{const time=v=>v?.toMillis?v.toMillis():new Date(v||0).getTime();return time(y.createdAt)-time(x.createdAt)}).slice(0,30);
  // Always combine the latest snapshot with order comments; do not reuse a stale timeline cache.
  const combinedMessages=[...olderChatMessages,...chatMessages,...orderCommentMessages].sort((x,y)=>{const time=v=>v?.toMillis?v.toMillis():new Date(v||0).getTime();return time(x.createdAt)-time(y.createdAt)||String(x.id).localeCompare(String(y.id))});
  // Keep ordinary staff chat messages at the end of the default All timeline so order comments cannot push them out of the visible bottom area.
  if(activeChatFilter==='all'&&!queryText){combinedMessages.sort((x,y)=>{const ax=x.source==='order-comment'?0:1,ay=y.source==='order-comment'?0:1;return ax-ay||(x.createdAt?.toMillis?x.createdAt.toMillis():new Date(x.createdAt||0).getTime())-(y.createdAt?.toMillis?y.createdAt.toMillis():new Date(y.createdAt||0).getTime())});}
  const visibleMessages=combinedMessages.filter(m=>{
    const hay=(String(m.authorName||'')+' '+String(m.text||'')+' '+String(m.replyToText||'')).toLocaleLowerCase('ru');
    if(queryText&&!hay.includes(queryText))return false;
    if(activeChatFilter==='chat'&&m.source==='order-comment')return false;
    if(activeChatFilter==='orders'&&m.source!=='order-comment')return false;
    if(activeChatFilter==='mine'&&m.source==='order-comment')return false;
    if(activeChatFilter==='mine'&&m.authorId!==signedInUser?.uid)return false;
    if(activeChatFilter==='photos'&&!(Array.isArray(m.photos)&&m.photos.length))return false;
    if(activeChatFilter==='replies'&&!m.replyToId)return false;
    return true;
  });
  if(!visibleMessages.length){
    box.innerHTML='<div class="chat-empty">'+(queryText?'Сообщения не найдены. Попробуйте изменить поиск.':activeChatFilter!=='chat'?'В этой категории пока нет сообщений.':'Здесь можно обсудить рабочие вопросы.<br>Напишите сообщение или прикрепите фото.')+'</div>';
  }else{
    let previousChatDay='';
    box.innerHTML=visibleMessages.map(m=>{
      const chatDateLabel=chatDay(m.createdAt);
      const chatDayDivider=chatDateLabel!==previousChatDay?'<div class="chat-day-divider"><span>'+esc(chatDateLabel)+'</span></div>':'';
      previousChatDay=chatDateLabel;
      const mine=m.authorId===signedInUser?.uid;
      const photos=Array.isArray(m.photos)?m.photos:[];
      if(m.source==='order-comment'){
        return chatDayDivider+'<button type="button" class="chat-order-comment" data-open-order-comment="'+esc(m.orderId)+'"><span class="chat-order-comment-label">Комментарий к заказу № '+esc(m.orderNumber)+'</span><span class="chat-order-comment-author">'+esc(m.authorName)+' · '+esc(m.client||'Заказ')+'</span><span class="chat-order-comment-text">'+esc(m.text)+'</span><span class="chat-order-comment-link">Открыть заказ ↗</span></button>';
      }
      const likes=Array.isArray(m.likes)?m.likes:[];
      const liked=likes.includes(signedInUser?.uid);
      const photoHtml=photos.length?'<div class="chat-photo-grid">'+photos.map(p=>'<button type="button" class="chat-photo-open" data-photo="'+esc(p)+'" aria-label="Открыть фотографию"><img src="'+esc(p)+'" alt="Фото из общего чата" loading="lazy"></button>').join('')+'</div>':'';
      const replyHtml=m.replyToId?'<div class="chat-reply-quote"><b>Ответ на '+esc(m.replyToAuthorName||'сообщение')+'</b><span>'+esc(m.replyToText||'📷 Фото')+'</span></div>':'';
      const likeHtml='<button type="button" class="chat-like-button '+(liked?'active':'')+'" data-action="toggle-chat-like:'+esc(m.id)+'" aria-label="Нравится">👍 <span>'+likes.length+'</span></button>'; const readBy=Array.isArray(m.readBy)?m.readBy:[]; const receipt='<button type="button" class="chat-read-receipt" data-action="chat-readers:'+esc(m.id)+'" title="Кто прочитал">'+(readBy.length>1?'✓✓':'✓')+'</button>'; const urgentPending=m.isUrgent===true&&m.authorId!==signedInUser?.uid&&!(Array.isArray(m.urgentAckBy)&&m.urgentAckBy.includes(signedInUser?.uid)); const urgentAckButton=urgentPending?'<button type="button" class="chat-urgent-ack" data-action="ack-urgent-chat:'+esc(m.id)+'">✓ Подтвердить получение</button>':''; const menuHtml='<details class="chat-message-menu"><summary aria-label="Меню сообщения">⋯</summary><div class="chat-message-menu-items"><button type="button" data-action="reply-chat:'+esc(m.id)+'">↩ Ответить</button>'+(mine?'<button type="button" data-action="edit-chat:'+esc(m.id)+'">✎ Изменить</button>':'')+'<button type="button" data-action="copy-chat:'+esc(m.id)+'">Копировать</button><button type="button" data-action="share-chat:'+esc(m.id)+'">Поделиться…</button><button type="button" data-action="viber-chat:'+esc(m.id)+'">Отправить через Viber</button></div></details>';

      const roleMeta=({admin:{label:'Администратор',icon:'⚙',tone:'admin'},administrator:{label:'Администратор',icon:'⚙',tone:'admin'},warehouse:{label:'Кладовщик',icon:'▦',tone:'warehouse'},manager:{label:'Менеджер',icon:'↗',tone:'manager'},chief_accountant:{label:'Главный бухгалтер',icon:'₴',tone:'chief-accountant'},accountant:{label:'Бухгалтер',icon:'▤',tone:'accountant'},director:{label:'Директор',icon:'♛',tone:'director'}})[m.authorRole]||{label:'Сотрудник',icon:'•',tone:'unknown'};
      const roleBadge='<span class="chat-role-badge chat-role-'+roleMeta.tone+'" title="'+esc(roleMeta.label)+'"><span aria-hidden="true">'+roleMeta.icon+'</span>'+esc(roleMeta.label)+'</span>';
      return chatDayDivider+'<article class="chat-message chat-author-role-'+roleMeta.tone+' '+(mine?'mine':'')+'" data-group-message-id="'+esc(m.id)+'"><div class="chat-bubble-head"><div class="chat-bubble-author"><b>'+esc(chatDisplayName(m.authorName))+'</b><span class="chat-bubble-role">'+esc(roleMeta.label)+'</span></div><time title="'+esc(fmtDateTime(m.createdAt))+'">'+esc(chatTime(m.createdAt))+'</time></div>'+replyHtml+'<div class="chat-message-text">'+renderChatText(m.text)+'</div>'+(m.editedAt?'<small class="chat-edited-label">изменено</small>':'')+photoHtml+(m.isUrgent?'<div class="chat-urgent-banner">🚨 СРОЧНОЕ ОБРАЩЕНИЕ</div>':'')+(mine&&m.sending?'<div class="chat-message-actions"><small class="chat-edited-label" role="status">Отправляется…</small></div>':'<div class="chat-message-actions">'+likeHtml+menuHtml+receipt+urgentAckButton+'</div>')+'</article>';
    }).join('');
    if(menuId){
      const card=[...box.querySelectorAll('[data-group-message-id]')].find(node=>node.dataset.groupMessageId===menuId);
      const menu=card?.querySelector('.chat-message-menu');
      if(menu)menu.open=true;
    }
    decoratePhotoSharing(box);
    if(chatPendingScrollRestore){box.scrollTop=chatPendingScrollRestore.top+(box.scrollHeight-chatPendingScrollRestore.height);chatPendingScrollRestore=null;}
    else if(options.preserveScroll){
      if(options.scrollToNew){box.scrollTop=box.scrollHeight;requestAnimationFrame(()=>{box.scrollTop=box.scrollHeight;});}
      else box.scrollTop=wasAtBottom?box.scrollHeight:previousScrollTop;
    }else if(wasAtBottom){
      const scrollChatToBottom=()=>{box.scrollTop=box.scrollHeight;};
      scrollChatToBottom();
      requestAnimationFrame(scrollChatToBottom);
      box.querySelectorAll('img').forEach(img=>{
        if(!img.complete)img.addEventListener('load',()=>{if(box.scrollHeight-box.clientHeight-box.scrollTop<100)scrollChatToBottom();},{once:true});
      });
    }else box.scrollTop=previousScrollTop;
  }
  box.mentionVisibility?.update(visibleMessages.filter(m=>m.source==='chat-message'&&isAddressedGroupMessage(m,signedInUser?.uid)));
}

function sendChatMessage(){ $('chatForm')?.requestSubmit(); }

let directChatTarget=null,directChatOpenRequest=0;
function isAddressedGroupMessage(message,viewerId){
 return !!viewerId&&message.authorId!==viewerId&&(message.replyToAuthorId===viewerId
  ||(Array.isArray(message.mentionUserIds)&&message.mentionUserIds.includes(viewerId)));
}
function confirmGroupMessageRead(message,viewerId){
 if(signedInUser?.uid!==viewerId)return;
 directChatNoticeSync?.confirmGroupRead(message.id,message.authorId);
 void deleteDoc(doc(db,'chatUnread',viewerId+'_'+message.id)).catch(error=>{
  if(error?.code!=='permission-denied')console.warn('Не удалось удалить квитанцию общего чата',error);
 });
}
async function readForwardedGroupSource(message,viewerId){
 const id=message.forwardedContext.messageId;
 if(typeof id!=='string'||!id||id.includes('/'))return;
 const ref=doc(db,'chatMessages',id),snapshot=await getDoc(ref);
 if(!snapshot.exists()||signedInUser?.uid!==viewerId)return;
 const source=snapshot.data();
 if(source.authorId!==message.authorId||!isAddressedGroupMessage(source,viewerId))return;
 if(snapshot.metadata?.hasPendingWrites||!Array.isArray(source.readBy)||!source.readBy.includes(viewerId)){
  await updateDoc(ref,{readBy:arrayUnion(viewerId)});
 }
 confirmGroupMessageRead({id,authorId:source.authorId},viewerId);
}
const shownDirectUrgentAlerts=new Set();
function directChatThreadId(uidA,uidB){return [String(uidA),String(uidB)].sort().join('__');}
const directPhotoCache=new Map(),directPhotoRequests=new Map();
let directChatActiveThreadId='';
async function loadDirectPhoto(path,button){
 if(!path.startsWith('directChats/'+directChatActiveThreadId+'/'))return;
 const owner=signedInUser?.uid;
 try{
  let url=directPhotoCache.get(path);
  if(!url){if(!directPhotoRequests.has(path))directPhotoRequests.set(path,getDownloadURL(storageRef(storage,path)).then(url=>{if(signedInUser?.uid===owner)directPhotoCache.set(path,url);return url;}).finally(()=>directPhotoRequests.delete(path)));url=await directPhotoRequests.get(path);}
  if(!button.isConnected||signedInUser?.uid!==owner)return;
  button.dataset.photo=url;button.disabled=false;button.onclick=null;button.replaceChildren();
  const image=document.createElement('img'),box=button.closest('.direct-chat-messages'),nearBottom=box&&box.scrollHeight-box.clientHeight-box.scrollTop<90;image.src=url;image.alt='Фото из личного чата';image.loading='lazy';image.addEventListener('load',()=>{if(nearBottom&&box.scrollHeight-box.clientHeight-box.scrollTop<300)box.scrollTop=box.scrollHeight;},{once:true});button.append(image);decoratePhotoSharing(button.parentElement);
 }catch(error){if(button.isConnected){button.disabled=false;button.textContent='Повторить загрузку фото';button.onclick=()=>{button.disabled=true;void loadDirectPhoto(path,button);};}}
}
function directReplyPreview(message,viewerId){
 const text=String(message.text||'').trim().replace(/\s+/g,' ');
 return {id:message.id,author:message.authorId===viewerId?'Вы':message.authorName||'Сотрудник',excerpt:text.length>160?text.slice(0,160)+'…':text||'📷 Фото'};
}
function directQuoteHtml(message,findPreview){
 if(typeof message.replyToId!=='string'||!message.replyToId||message.replyToId.includes('/'))return '';
 const id=message.replyToId,preview=findPreview(id);
 return '<button type="button" class="direct-message-quote" data-direct-quote="'+esc(id)+'" title="Перейти к исходному сообщению"'+(preview?'':' data-load-quote')+'><b>'+esc(preview?.author||'Ответ на сообщение')+'</b><span>'+esc(preview?.excerpt||'Загрузка цитаты…')+'</span></button>';
}
function renderDirectChatMessages(messages,options={}){
 const box=$('directChatMessages');if(!box)return;
 const hadRenderedMessages=box.dataset.messagesRendered==='true',wasAtBottom=box.scrollHeight-box.clientHeight-box.scrollTop<80,previousScrollTop=box.scrollTop,previousHeight=box.scrollHeight;
 const restoreReactionFocus=box.directReactions?.beforeRender();
 box.directPhotoObserver?.disconnect();
 if(!messages.length){box.innerHTML=options.search?'<div class="chat-empty">'+(options.searching?'Совпадений пока нет. Поиск продолжается…':'Сообщений с таким текстом не найдено.')+'</div>':'<div class="chat-empty">Начало вашей переписки.<br>Напишите сообщение или отправьте фото.</div>';box.dataset.messagesRendered='true';return;}
 let previousDay='';
 box.innerHTML=messages.map(message=>{
  const day=chatDay(message.createdAt),divider=day!==previousDay?'<div class="chat-day-divider"><span>'+esc(day)+'</span></div>':'';previousDay=day;
  const mine=message.authorId===signedInUser?.uid,peerId=directChatTarget?.uid;
  const source=message.forwardedContext,forwarded=source&&(source.kind==='order'||source.kind==='chat');
  const sourceHtml=forwarded?'<div class="direct-forwarded-label">'+(source.isReply?'Ответ':'Упоминание')+' · '+(source.kind==='order'?'Заказ № '+esc(source.orderNumber||'—'):'Общий чат')+(source.isUrgent?' · Срочно':'')+'</div>':'';
  const sourceLink=forwarded?'<button type="button" class="direct-forwarded-link" data-forwarded-kind="'+esc(source.kind)+'" data-forwarded-id="'+esc(source.messageId||'')+'" data-forwarded-order="'+esc(source.orderId||'')+'">Открыть оригинал ↗</button>':'';
  const peerRead=mine&&!!peerId&&((Array.isArray(message.readBy)&&message.readBy.includes(peerId))||(message.isUrgent===true&&Array.isArray(message.urgentAckBy)&&message.urgentAckBy.includes(peerId)));
  const urgentPending=message.isUrgent===true&&!mine&&!(Array.isArray(message.urgentAckBy)&&message.urgentAckBy.includes(signedInUser?.uid));
  const photos=Array.isArray(message.photos)?message.photos:[];
  const photoHtml=photos.length?'<div class="chat-photo-grid">'+photos.map(path=>'<button type="button" class="chat-photo-open" data-direct-photo="'+esc(path)+'" aria-label="Открыть фотографию" disabled>Загрузка фото…</button>').join('')+'</div>':'';
  const status=mine?'<small class="direct-chat-read-status '+(peerRead?'is-read':'')+'" title="'+(peerRead?'Собеседник прочитал сообщение':'Сообщение отправлено')+'">'+(message.hasPendingWrites?'Отправляется…':peerRead?'✓✓ Прочитано':'✓ Отправлено')+'</small>':'';
  const replyButton='<button type="button" class="direct-reply-button" data-direct-reply="'+esc(message.id)+'"'+(message.hasPendingWrites?' disabled':'')+'>Ответить</button>';
  const meta='<div class="direct-message-meta">'+directReactionControls(message.reactions,signedInUser?.uid)+replyButton
   +'<time title="'+esc(fmtDateTime(message.createdAt))+'">'+esc(chatTime(message.createdAt))+'</time>'+status+'</div>';
  const acknowledgement=urgentPending?'<button type="button" class="chat-urgent-ack" data-direct-urgent-ack="'+esc(message.id)+'">✓ Подтвердить получение</button>'
   :message.isUrgent&&!mine?'<small class="direct-urgent-acknowledged">✓ Получение подтверждено</small>':'';
  return divider+'<article class="chat-message '+(mine?'mine':'')+(message.isUrgent?' direct-chat-urgent':'')+(forwarded?' direct-chat-forwarded':'')+'" data-direct-message-id="'+esc(message.id)+'">'
   +sourceHtml+directQuoteHtml(message,options.findPreview)
   +(message.isUrgent?'<div class="chat-urgent-banner">СРОЧНОЕ ОБРАЩЕНИЕ</div>':'')
   +(message.text?'<div class="chat-message-text">'+renderChatText(message.text)+'</div>':'')
   +photoHtml+sourceLink+meta+acknowledgement+'</article>';
 }).join('');
 restoreReactionFocus?.();
 const photoButtons=box.querySelectorAll('[data-direct-photo]');
 if(typeof IntersectionObserver==='function'){
  box.directPhotoObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){box.directPhotoObserver.unobserve(entry.target);void loadDirectPhoto(entry.target.dataset.directPhoto,entry.target);}});},{root:box,rootMargin:'200px'});
  photoButtons.forEach(button=>box.directPhotoObserver.observe(button));
 }else photoButtons.forEach(button=>{void loadDirectPhoto(button.dataset.directPhoto,button);});
 const pendingUrgent=messages.find(message=>message.isUrgent===true&&message.authorId!==signedInUser?.uid&&!(Array.isArray(message.urgentAckBy)&&message.urgentAckBy.includes(signedInUser?.uid))&&!shownDirectUrgentAlerts.has(message.id));
 if(pendingUrgent&&directChatTarget){shownDirectUrgentAlerts.add(pendingUrgent.id);showDirectUrgentAlert(pendingUrgent.text||'Срочное обращение с фотографией',directChatTarget,pendingUrgent.id);}
 box.dataset.messagesRendered='true';
 if(options.searchChanged)box.scrollTop=0;
 else if(options.prepend)box.scrollTop=previousScrollTop+(box.scrollHeight-previousHeight);
 else if(!hadRenderedMessages||wasAtBottom)box.scrollTop=box.scrollHeight;
 else box.scrollTop=previousScrollTop;
 box.querySelectorAll('img').forEach(image=>image.addEventListener('load',()=>{if(wasAtBottom&&!options.prepend&&!options.search)box.scrollTop=box.scrollHeight;},{once:true}));
}
async function commitDirectChatMessage(threadId,messageId,message){
 const threadRef=doc(db,'directChats',threadId),messageRef=doc(db,'directChats',threadId,'messages',messageId);
 // One atomic write, no preliminary network reads. Firestore rules allow only
 // creation by the author; an existing message cannot be overwritten on retry.
 const batch=writeBatch(db);
 batch.set(messageRef,message);
 batch.update(threadRef,{updatedAt:serverTimestamp(),lastMessage:(message.text||'📷 Фото: '+message.photos.length).slice(0,180),lastMessageAt:serverTimestamp(),lastSenderId:message.authorId});
 try{await batch.commit();return {duplicate:false};}
 catch(error){
  // If the server accepted a previous attempt, keep its immutable message and read receipts.
  let existing;try{existing=await getDocFromServer(messageRef);}catch{throw error;}
  if(!existing.exists())throw error;
  const saved=existing.data();
  if(saved.authorId!==message.authorId||saved.text!==message.text||JSON.stringify(saved.photos||[])!==JSON.stringify(message.photos||[])||saved.isUrgent!==message.isUrgent||(saved.replyToId||'')!==(message.replyToId||''))throw new Error('Сообщение уже было отправлено с другим содержимым.');
  return {duplicate:true};
 }
}
async function acknowledgeDirectUrgentMessage(messageId,threadId='',noticeId=''){
 if(!signedInUser||!messageId)return;
 const resolvedThreadId=threadId||directChatActiveThreadId||(directChatTarget?.uid?directChatThreadId(signedInUser.uid,directChatTarget.uid):'');
 if(!resolvedThreadId)return;
 const closeDirectChat=!!activeUrgentDirectOverlay;
 const readerId=signedInUser.uid;
 try{
  await updateDoc(doc(db,'directChats',resolvedThreadId,'messages',messageId),{urgentAckBy:arrayUnion(readerId)});
  if(signedInUser?.uid===readerId)directChatNoticeSync?.confirmUrgentRead(resolvedThreadId,messageId);
  const relatedNotices=(Array.isArray(state.notices)?state.notices:[]).filter(n=>!n.read&&(noticeId?n.id===noticeId:n.directMessageId===messageId));
  if(relatedNotices.length)await markNotificationItemsRead(relatedNotices);
  const alertKey=noticeId||`${resolvedThreadId}:${messageId}`;
  urgentDirectAlertCache.delete(alertKey);openedUrgentNoticeIds.delete(alertKey);hiddenUrgentNoticeIds.delete(alertKey);
  try{sessionStorage.removeItem('hiddenUrgentDirect:'+alertKey)}catch{}
  document.querySelectorAll('[data-urgent-direct-tray]').forEach(item=>{if(item.dataset.urgentDirectTray===alertKey)item.remove()});
  activeUrgentDirectOverlay?.remove();activeUrgentDirectOverlay=null;
  renderStaffPanel();
  if(closeDirectChat&&directChatTarget?.uid&&directChatThreadId(signedInUser.uid,directChatTarget.uid)===resolvedThreadId&&!modal.hidden&&$('modalTitle')?.textContent==='Личный чат')closeModal();
  toast('Получение срочного обращения подтверждено.');
 }catch(err){console.error('Не удалось подтвердить срочное личное сообщение',err);toast('Не удалось подтвердить получение. Проверьте соединение.');}
}
async function openDirectChat(person,requestedThreadId='',focusMessageId=''){
 if(!signedInUser||!person?.uid||person.uid===signedInUser.uid)return;
 const requestId=++directChatOpenRequest,openingUserId=signedInUser.uid;
 directChatUnsubscribe?.();directChatUnsubscribe=null;
 chatUnsubscribe?.();chatUnsubscribe=null;
 openStaffPanel(false);
 directChatTarget=person;
 const canonicalThreadId=directChatThreadId(signedInUser.uid,person.uid),threadId=String(requestedThreadId||canonicalThreadId);
  void markNotificationItemsRead((Array.isArray(state.notices)?state.notices:[]).filter(n=>!n.read&&n.directChatThreadId===threadId&&n.forwardedContext?.kind!=='chat'&&!n.groupMessageId&&!flagOn(n,'isUrgent')));
 const threadRef=doc(db,'directChats',threadId);
 const participants=[signedInUser.uid,person.uid].sort();
 try{
  await runTransaction(db,async transaction=>{
   const threadSnapshot=await transaction.get(threadRef);
   if(!threadSnapshot.exists()){
    if(threadId!==canonicalThreadId)throw new Error('Личный чат из уведомления больше недоступен.');
    transaction.set(threadRef,{participants,createdAt:serverTimestamp(),updatedAt:serverTimestamp(),lastMessage:'',lastMessageAt:serverTimestamp(),lastSenderId:signedInUser.uid});
   }
   else{
    const existingParticipants=Array.isArray(threadSnapshot.data()?.participants)?threadSnapshot.data().participants.map(String):[];
    if(participants.some(uid=>!existingParticipants.includes(uid)))throw new Error('Уведомление ссылается на другой личный чат.');
   }
  });
  if(requestId!==directChatOpenRequest||signedInUser?.uid!==openingUserId)return;
  const directInitials=String(person.displayName||'С').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toLocaleUpperCase('ru')||'?';
  const directAvatar=person.avatarUrl?'<img src="'+esc(person.avatarUrl)+'" alt="">':'<span>'+esc(directInitials)+'</span>';
  directChatActiveThreadId=threadId;
  showModal('Личный чат','<div class="direct-chat-shell"><div class="direct-chat-person"><span class="staff-avatar">'+directAvatar+'<i id="directChatPresenceDot" aria-hidden="true"></i></span><div class="direct-chat-person-copy"><b>'+esc(person.displayName||'Сотрудник')+'</b><small>'+esc(person.roleLabel||'Сотрудник')+'</small><small id="directChatPresence" class="direct-chat-presence" role="status" aria-live="polite"></small></div><span class="direct-chat-private">Личная переписка</span></div><div class="direct-chat-history-tools"><label class="direct-chat-search"><span aria-hidden="true">⌕</span><input id="directChatSearch" type="search" placeholder="Поиск по всей переписке" aria-label="Поиск по всей переписке"><button type="button" id="directChatSearchClear" aria-label="Очистить поиск" hidden>×</button></label><div class="direct-chat-history-row"><button type="button" id="directChatLoadOlder" class="small-button" hidden>Ранние сообщения</button><span id="directChatHistoryStatus" role="status" aria-live="polite">Загрузка переписки…</span></div></div><div class="direct-chat-messages" id="directChatMessages"><div class="chat-empty">Загрузка переписки…</div></div><button type="button" id="directChatReceiptRetry" class="small-button" hidden>Не удалось передать отметку о прочтении. Повторить</button>'+composerHtml(true)+'</div>',[],'СООБЩЕНИЯ');
  renderDirectChatPresence();
  const composer=bindChatComposer($('directChatForm'),true);
  composer.onChange(()=>warmPhotoFiles(composer.getFiles()));
  const draftSession=bindDirectChatDraft({form:$('directChatForm'),composer,userId:openingUserId,threadId});

  const viewerId=signedInUser.uid,messagesBox=$('directChatMessages'),receiptRetry=$('directChatReceiptRetry');
  const isCurrent=()=>signedInUser?.uid===viewerId&&$('directChatMessages')===messagesBox&&!modal.hidden;
  const receipts=createDirectChatReceipts({viewerId,
   isActive:()=>isCurrent()&&document.visibilityState==='visible',
   markRead:message=>updateDoc(doc(db,'directChats',threadId,'messages',message.id),{readBy:arrayUnion(message.authorId,viewerId)}),
   onRead:message=>{if(signedInUser?.uid===viewerId)directChatNoticeSync?.confirmRead(threadId,message);},
   onError:error=>{console.warn('Не удалось отметить личное сообщение прочитанным',error);receiptRetry.hidden=false;}
  });
  // Older versions marked the private card alone; viewing it again repairs the source receipt.
  const forwardedReceipts=createDirectChatReceipts({viewerId,isActive:()=>isCurrent()&&document.visibilityState==='visible',
   needsRead:message=>!message.hasPendingWrites,
   markRead:async message=>{
    await readForwardedGroupSource(message,viewerId);
    if(signedInUser?.uid===viewerId&&!(Array.isArray(message.readBy)&&message.readBy.includes(viewerId))){
     await updateDoc(doc(db,'directChats',threadId,'messages',message.id),{readBy:arrayUnion(message.authorId,viewerId)});
    }
   },
   onRead:message=>{if(signedInUser?.uid===viewerId)directChatNoticeSync?.confirmRead(threadId,message);},
   onError:error=>{console.warn('Не удалось отметить упоминание из общего чата прочитанным',error);receiptRetry.hidden=false;}
  });
  const archiveReactionWatches=new Map();
  const needsForwardedReceipt=message=>message.authorId!==viewerId&&message.forwardedContext?.kind==='chat';
  function watchArchivedReactions(ids){
   for(const [id,stop] of archiveReactionWatches){
    if(!ids.has(id)){stop();archiveReactionWatches.delete(id);}
   }
   for(const id of ids){
    if(archiveReactionWatches.has(id))continue;
    const ref=doc(db,'directChats',threadId,'messages',id);
    const stop=onSnapshot(ref,{includeMetadataChanges:true},snapshot=>{
     if(!isCurrent()||archiveReactionWatches.get(id)!==stop||!snapshot.exists()
       ||snapshot.metadata.hasPendingWrites||snapshot.metadata.fromCache)return;
     historyController.updateArchivedReactions(id,snapshot.data().reactions);
    },error=>console.warn('Не удалось обновить реакции архивного сообщения',error));
    archiveReactionWatches.set(id,stop);
   }
  }
  const messageVisibility=observeVisibleChatMessages(messagesBox,'directMessageId',messages=>{
   forwardedReceipts.update(messages.filter(needsForwardedReceipt));
   watchArchivedReactions(new Set(messages.filter(message=>!historyController.isRecent(message.id)).map(message=>message.id)));
  });
  const searchInput=$('directChatSearch'),clearSearch=$('directChatSearchClear'),loadOlder=$('directChatLoadOlder'),historyStatus=$('directChatHistoryStatus');
  let searchTimer=null,renderedMessages=[],lastSearch='',lastSearching=false,firstHistory=true,focusStarted=false,focusLoading=false,focusPending=String(focusMessageId||''),focusNote='',highlightedMessageId='',highlightUntil=0;
  const highlightedMessage=()=>[...messagesBox.querySelectorAll('[data-direct-message-id]')].find(node=>node.dataset.directMessageId===highlightedMessageId);
  const mapMessage=d=>({id:d.id,...d.data({serverTimestamps:'estimate'}),hasPendingWrites:d.metadata?.hasPendingWrites===true});
  const quotedMessages=new Map(),quoteReads=new Map();
  function findPreview(id){
   const message=historyController.getMessage(id);
   return message?directReplyPreview(message,viewerId):quotedMessages.get(id);
  }
  async function loadQuote(button){
   const id=button.dataset.directQuote;
   if(!quoteReads.has(id)){
    const read=getDoc(doc(db,'directChats',threadId,'messages',id)).then(snapshot=>{
     const preview=snapshot.exists()?directReplyPreview(mapMessage(snapshot),viewerId):{author:'Ответ на сообщение',excerpt:'Исходное сообщение недоступно'};
     quotedMessages.set(id,preview);
     return preview;
    }).finally(()=>quoteReads.delete(id));
    quoteReads.set(id,read);
   }
   try{
    const preview=await quoteReads.get(id);
    if(button.isConnected){button.querySelector('b').textContent=preview.author;button.querySelector('span').textContent=preview.excerpt;}
   }catch{if(button.isConnected)button.querySelector('span').textContent='Открыть исходное сообщение';}
  }
  let focusSource='notification',focusRequest=0;
  const historyController=createDirectChatHistory({
   loadPage:async cursor=>{
    const constraints=[orderBy('createdAt','desc')];if(cursor)constraints.push(startAfter(cursor));constraints.push(limit(100));
    const page=await getDocsFromServer(query(collection(db,'directChats',threadId,'messages'),...constraints));
    return {messages:page.docs.map(mapMessage),cursor:page.docs.at(-1)||cursor,hasMore:page.size===100};
   },
   onChange:view=>{
    if(!isCurrent())return;
    const searchChanged=view.search!==lastSearch;
    if(firstHistory||searchChanged||(!view.messages.length&&view.searching!==lastSearching)||view.messages.length!==renderedMessages.length||view.messages.some((message,index)=>message!==renderedMessages[index])){
     const prepend=!view.search&&!!renderedMessages[0]&&view.messages.findIndex(message=>message.id===renderedMessages[0].id)>0;
     renderDirectChatMessages(view.messages,{search:view.search,searching:view.searching,searchChanged,prepend,findPreview});
     messagesBox.querySelectorAll('[data-load-quote]').forEach(button=>{void loadQuote(button);});
     if(highlightedMessageId&&Date.now()<highlightUntil)highlightedMessage()?.classList.add('direct-message-focus');
     messageVisibility.update(view.messages.filter(message=>needsForwardedReceipt(message)||!historyController.isRecent(message.id)));
     renderedMessages=view.messages;firstHistory=false;
    }
    lastSearch=view.search;lastSearching=view.searching;
    receipts.update(view.messages.filter(m=>m.forwardedContext?.kind!=='chat'));
    directChatNoticeSync?.observeMessages(threadId,view.allMessages);
    clearSearch.hidden=!searchInput.value;
    loadOlder.hidden=!view.hasMore&&!view.error;
    loadOlder.disabled=view.loading;
    loadOlder.textContent=view.error?'Повторить загрузку':view.loading?'Загрузка…':'Ранние сообщения';
    historyStatus.textContent=view.error?'История не загрузилась. Повторите попытку.':focusLoading?(focusSource==='quote'?'Ищем исходное сообщение…':'Ищем сообщение из уведомления…'):view.searching?'Поиск по всей переписке… Найдено: '+view.messages.length+' · просмотрено: '+view.allMessages.length:view.search?'Найдено сообщений: '+view.messages.length:focusNote||(!view.hasMore?'Вся переписка загружена':'Загружено сообщений: '+view.allMessages.length);
   }
  });
  messagesBox.directReactions=bindDirectChatReactions(messagesBox,{
   async save(messageId,emoji){
    if(!isCurrent())return;
    const messageRef=doc(db,'directChats',threadId,'messages',messageId);
    await runTransaction(db,async transaction=>{
     const snapshot=await transaction.get(messageRef);
     if(!snapshot.exists())throw new Error('Сообщение недоступно.');
     const next=nextDirectReactions(snapshot.data().reactions,viewerId,emoji);
     transaction.update(messageRef,{reactions:next});
    });
   },
   onError(error){
    console.warn('Не удалось сохранить реакцию в личном чате',error);
    if(isCurrent())toast('Не удалось сохранить реакцию. Попробуйте ещё раз.');
   }
  });
  async function focusRequestedMessage(){
   if(!focusPending||focusLoading||!isCurrent())return;
   const request=++focusRequest;
   focusLoading=true;historyStatus.textContent=focusSource==='quote'?'Ищем исходное сообщение…':'Ищем сообщение из уведомления…';
   const id=focusPending,message=await historyController.ensureMessage(id);
   if(request!==focusRequest||!isCurrent())return;
   focusLoading=false;if(focusPending!==id)return;
   if(!message){
    focusNote=historyController.getState().error?'Не удалось найти сообщение. Повторите загрузку.':'Сообщение удалено или недоступно.';
    if(!historyController.getState().error)focusPending='';
    historyStatus.textContent=focusNote;return;
   }
   focusPending='';focusNote=focusSource==='quote'?'Исходное сообщение':'Сообщение из уведомления';
   highlightedMessageId=id;highlightUntil=Date.now()+6000;
   const target=highlightedMessage();
   if(target){target.classList.add('direct-message-focus');target.tabIndex=-1;target.scrollIntoView({block:'center'});target.focus({preventScroll:true});setTimeout(()=>{if(isCurrent())highlightedMessage()?.classList.remove('direct-message-focus');},6000);}
   historyStatus.textContent=focusNote;
  }
  searchInput.addEventListener('input',()=>{
   clearTimeout(searchTimer);clearSearch.hidden=!searchInput.value;focusNote='';focusPending='';
   searchTimer=setTimeout(()=>{if(isCurrent())void historyController.setSearch(searchInput.value);},250);
  });
  clearSearch.addEventListener('click',()=>{clearTimeout(searchTimer);searchInput.value='';clearSearch.hidden=true;void historyController.setSearch('');searchInput.focus();});
  loadOlder.addEventListener('click',()=>{
   if(focusPending){void focusRequestedMessage();return;}
   if(searchInput.value.trim())void historyController.setSearch(searchInput.value);
   else void historyController.loadOlder();
  });
  const flushChatDraft=()=>{void draftSession.flush();};
  const retryReceipts=()=>{receiptRetry.hidden=true;receipts.retry();forwardedReceipts.update([]);forwardedReceipts.retry();messageVisibility.refresh();directChatNoticeSync?.retry();};
  const resumeReceipts=()=>{if(document.visibilityState==='visible')retryReceipts();};
  document.addEventListener('visibilitychange',resumeReceipts);
  window.addEventListener('online',retryReceipts);
  window.addEventListener('warehouse-app-resumed',resumeReceipts);
  window.addEventListener('pagehide',flushChatDraft);
  document.addEventListener('visibilitychange',flushChatDraft);
  receiptRetry.addEventListener('click',retryReceipts);
  const messagesQuery=query(collection(db,'directChats',threadId,'messages'),orderBy('createdAt','desc'),limit(100));
  const unsubscribeMessages=onSnapshot(messagesQuery,{includeMetadataChanges:true},snap=>{
   historyController.updateRecent(snap.docs.map(mapMessage),snap.metadata.fromCache?undefined:{cursor:snap.docs.at(-1)||null,hasMore:snap.size===100});
   if(!focusStarted&&focusPending){focusStarted=true;void focusRequestedMessage();}
  },err=>{
   console.error('Не удалось загрузить личную переписку',err);
   const box=$('directChatMessages');if(box)box.innerHTML='<div class="danger-note">Не удалось загрузить переписку. Проверьте правила Firestore.</div>';
  });
  directChatUnsubscribe=()=>{
   clearTimeout(searchTimer);messagesBox.directReactions.dispose();historyController.dispose();receipts.dispose();messageVisibility.dispose();watchArchivedReactions(new Set());forwardedReceipts.dispose();unsubscribeMessages();draftSession.dispose();messagesBox.directPhotoObserver?.disconnect();
   document.removeEventListener('visibilitychange',resumeReceipts);
   window.removeEventListener('online',retryReceipts);
   window.removeEventListener('warehouse-app-resumed',resumeReceipts);
   window.removeEventListener('pagehide',flushChatDraft);
   document.removeEventListener('visibilitychange',flushChatDraft);
  };
  messagesBox?.addEventListener('click',event=>{
   const reply=event.target.closest('[data-direct-reply]');
   if(reply){
    const message=historyController.getMessage(reply.dataset.directReply);
    if(message&&!composer.isBusy()){composer.setReply(directReplyPreview(message,viewerId));$('directChatInput').focus();}
    return;
   }
   const quote=event.target.closest('[data-direct-quote]');
   if(quote){
    clearTimeout(searchTimer);
    if(searchInput.value||historyController.getState().search){searchInput.value='';void historyController.setSearch('');}
    focusPending=quote.dataset.directQuote;focusLoading=false;focusSource='quote';
    void focusRequestedMessage();return;
   }
   const origin=event.target.closest('[data-forwarded-kind]');
   if(origin){event.preventDefault();if(origin.dataset.forwardedKind==='order')openOrderAtEntry(origin.dataset.forwardedOrder,origin.dataset.forwardedId);else openChat(origin.dataset.forwardedId);return;}
   const ack=event.target.closest('[data-direct-urgent-ack]');
   if(ack){event.preventDefault();void acknowledgeDirectUrgentMessage(ack.dataset.directUrgentAck);}
  });
  const form=$('directChatForm'),input=$('directChatInput');
  input?.addEventListener('keydown',event=>{
   if(!isPhoneDevice()&&event.key==='Enter'&&!event.shiftKey&&!event.isComposing){
    event.preventDefault();
    form?.requestSubmit();
   }
  });
  let pendingDraft=null;
  form?.addEventListener('submit',async event=>{
   event.preventDefault();if(composer.isBusy()||!signedInUser)return;
   const textValue=input.value.trim(),files=composer.getFiles(),urgent=$('directChatUrgent')?.checked===true;
   if(!textValue&&!files.length){input.focus();return;}
   const sender={uid:signedInUser.uid,name:profileName};
   const replyToId=composer.getReply()?.id||'';
   if(!pendingDraft||pendingDraft.text!==textValue||pendingDraft.urgent!==urgent||pendingDraft.replyToId!==replyToId||pendingDraft.files.length!==files.length||pendingDraft.files.some((file,index)=>file!==files[index]))pendingDraft={id:crypto.randomUUID(),text:textValue,urgent,files,replyToId,createdAt:serverTimestamp()};
   const draft=pendingDraft;composer.setBusy(true);composer.setStatus(files.length?'Подготовка фото…':'Отправка сообщения…');
   const draftToken=draftSession.capture();
   try{
    const photos=files.length?await uploadDirectChatPhotos(threadId,sender.uid,draft,files,{onProgress:progress=>composer.setStatus(progress.completed===progress.total?'Фото загружены. Отправка сообщения…':photoProgressText(progress))}):[];
    if(signedInUser?.uid!==sender.uid)throw new Error('Учётная запись изменилась. Войдите заново.');
    composer.setStatus('Отправка сообщения…');
    await commitDirectChatMessage(threadId,draft.id,{text:textValue,photos,...(replyToId?{replyToId}:{}),authorId:sender.uid,authorName:sender.name,createdAt:draft.createdAt,mentionUserIds:[person.uid],notificationRecipientIds:[person.uid],isUrgent:urgent,urgentAckBy:[],readBy:[sender.uid]});
    // Push is queued by the server's message-create trigger; no callable round trip.
    if(await draftSession.clearAfterSend(draftToken))composer.setStatus('Сообщение отправлено.');pendingDraft=null;
    if(input.isConnected&&!isPhoneDevice())input.focus();
   }catch(error){console.error('Не удалось отправить личное сообщение',error);composer.setStatus((error.message||'Не удалось отправить сообщение.')+' Текст и фото оставлены. Повторите отправку.',true);}
   finally{composer.setBusy(false);}
  });
 }catch(err){
  console.error('Не удалось открыть личную переписку',err);
  toast(err?.code==='permission-denied'?'Нет доступа к личным чатам. Сначала опубликуйте firestore.rules.':'Не удалось открыть личную переписку.');
 }
}

const ADMIN_TEST_CASES=[
 {id:'general-chat',title:'Отправка в общий чат',description:'Проверяет доставку тестового уведомления на ваши устройства.',kind:'push'},
 {id:'direct-chat',title:'Отправка личного сообщения',description:'Проверяет адресное уведомление только для вашего аккаунта.',kind:'push'},
 {id:'urgent-chat',title:'Срочное сообщение',description:'Проверяет срочный сигнал и адресную доставку только вам.',kind:'push'},
 {id:'create-order',title:'Создание нового заказа',description:'Проверяет структуру и обязательные поля заказа без сохранения в рабочую базу.',kind:'local'},
 {id:'change-status',title:'Смена статуса заказа',description:'Проверяет доступность перехода статуса для вашей административной роли без изменения заказа.',kind:'local'}
];
function openAdminTests(){
 if(!signedInUser||!canManageUsers){toast('Раздел тестов доступен только администратору.');return;}
 const cards=ADMIN_TEST_CASES.map(test=>'<article class="admin-test-card" data-test-card="'+test.id+'"><div class="admin-test-copy"><b>'+esc(test.title)+'</b><span>'+esc(test.description)+'</span><small class="admin-test-result" data-test-result="'+test.id+'">Ещё не запускался</small></div><button type="button" class="small-button primary-soft" data-action="run-admin-test:'+test.id+'">Запустить</button></article>').join('');
 showModal('Тесты','<div class="admin-tests"><div class="admin-tests-intro"><b>Проверка системы</b><span>Все тестовые уведомления отправляются только на ваши устройства. Проверки заказов и статусов выполняются без создания или изменения рабочих записей.</span></div><div class="admin-test-list">'+cards+'</div></div>',[button('Закрыть','close')],'АДМИНИСТРАТОР');
 modal.querySelector('.modal')?.classList.add('admin-tests-modal');
}
const getWarehousePushDiagnostic=httpsCallable(warehouseFunctions,'getWarehousePushDiagnostic',{timeout:10000});
async function inspectOwnTestPush(testId,result){
 const userId=signedInUser?.uid;if(!userId)throw new Error('Войдите в приложение.');
 const direct=testId!=='general-chat',urgent=testId==='urgent-chat';
 const title=urgent?'Тест срочного сообщения':direct?'Тест личного сообщения':'Тест общего чата';
 const response=await enqueueWarehousePush({title,body:'Проверка доставки только на ваши устройства.',target:'chat',category:direct?'replies':'chat',recipientUserId:userId,forceAll:true,isMention:direct,isUrgent:urgent});
 const eventId=response.data?.eventId;if(!eventId)throw new Error('Сервер не вернул идентификатор теста.');
 for(let i=0;i<12;i++){
  if(signedInUser?.uid!==userId||!result?.isConnected)return null;
  try{
   const {data}=await getWarehousePushDiagnostic({eventId});
   if(signedInUser?.uid!==userId||!result.isConnected)return null;
   result.textContent=pushDiagnosticText(data)+' · '+eventId;
   result.dataset.state=data.done?(data.acceptedCount>0&&!data.failedCount?'success':'error'):'pending';
   if(data.done)return data;
  }catch(error){if(result?.isConnected)result.textContent='Тест принят в очередь, но диагностика недоступна. ID: '+eventId;return null;}
  await new Promise(resolve=>setTimeout(resolve,1500));
 }
 if(result?.isConnected)result.textContent+=' · Отправка ещё обрабатывается.';
 return null;
}
async function runAdminTest(testId,trigger){
 if(!signedInUser||!canManageUsers){toast('Тесты доступны только администратору.');return;}
 const test=ADMIN_TEST_CASES.find(item=>item.id===testId);if(!test)return;
 const result=$('modalBody')?.querySelector('[data-test-result="'+testId+'"]');
 if(trigger){trigger.disabled=true;trigger.textContent='Проверяю…';}
 if(result){result.textContent='Выполняется…';result.dataset.state='pending';}
 try{
  if(test.kind==='push'){
   const data=await inspectOwnTestPush(testId,result);
   if(data&&result?.isConnected)toast(data.acceptedCount>0?'Firebase принял push на '+data.acceptedCount+' устройств. Проверьте фактическое получение.':'Устройства не приняли push. Смотрите результат теста.');
   return;
  }else if(testId==='create-order'){
   const sample={number:'TEST-'+Date.now(),client:'Тестовая проверка',deliveryType:'city',status:'Создан',articles:[],createdBy:signedInUser.uid};
   if(!sample.number||!sample.client||!['city','pickup','post','kamyanske'].includes(sample.deliveryType)||!['Создан','Собран','Под вопросом','Камянское'].includes(sample.status)||!Array.isArray(sample.articles))throw new Error('Проверка структуры заказа не пройдена.');
  }else if(testId==='change-status'){
   const allowed=canTransitionOrderStatus({role:state.role,isAdmin:canManageUsers,currentStatus:'Создан',nextStatus:'Собран'});
   if(!allowed)throw new Error('Переход «Создан → Собран» недоступен для текущей роли.');
  }
  if(result){result.textContent=test.kind==='push'?'Уведомление передано в систему отправки — только вам.':'Проверка пройдена. Рабочие данные не изменялись.';result.dataset.state='success';}
  toast(test.kind==='push'?'Тестовое уведомление отправлено только вам.':'Проверка пройдена без изменения рабочих данных.');
 }catch(err){
  console.error('Ошибка административного теста '+testId,err);
  if(result){result.textContent='Ошибка: '+String(err?.message||err?.code||'не удалось выполнить проверку').replace(/^.*?\//,'');result.dataset.state='error';}
  toast('Тест не пройден: '+String(err?.message||err?.code||'ошибка').replace(/^.*?\//,''));
 }finally{
  if(trigger){trigger.disabled=false;trigger.textContent='Повторить';}
 }
}
function openChat(sourceMessageId=''){
  if(!signedInUser)return;
  let sourceToFocus=typeof sourceMessageId==='string'?sourceMessageId:'';
  const pendingGroupMessages=new Map();
  directChatUnsubscribe?.();directChatUnsubscribe=null;
  chatUnsubscribe?.();
  chatMessages=[];olderChatMessages=[];chatOldestCursor=null;hasOlderChatMessages=true;loadingOlderChatMessages=false;chatLegacyHistoryLoaded=false;chatLegacyHistoryLoading=false;chatLegacyHistoryCursor=null;chatPendingScrollRestore=null;chatReplyTo=null;chatFilterText='';chatFilterMode='all';
  knownChatPeople=[];loadCurrentChatPeople();
  showModal('Общий чат','<div class="chat-shell"><div class="chat-toolbar"><label class="search-box"><span>⌕</span><input id="chatSearch" type="search" placeholder="Поиск в переписке" aria-label="Поиск сообщений"></label><select id="chatFilter" aria-label="Показать сообщения"><option value="chat">Переписка</option><option value="all">Все события</option><option value="orders">Комментарии заказов</option><option value="mine">Мои сообщения</option><option value="replies">Ответы</option><option value="photos">С фотографиями</option></select></div><div class="chat-messages" id="chatMessages"><div class="chat-empty">Загрузка сообщений…</div></div>'+composerHtml()+'</div>',[],'КОМАНДА · ПЕРЕПИСКА');
  const chatComposer=bindChatComposer($('chatForm'));
  chatComposer.onChange(()=>warmPhotoFiles(chatComposer.getFiles()));
  // Subscribe only to recent canonical Timestamp records. Legacy messages are
  // fetched on demand when the user scrolls back through the modern history.
  const recentChatQuery=query(collection(db,'chatMessages'),where('createdAt','>=',new Date(0)),where('createdAt','<=',new Date('9999-12-31T23:59:59.999Z')),orderBy('createdAt','desc'),limit(50));
  const groupBox=$('chatMessages'),viewerId=signedInUser.uid;
  const groupReceipts=createDirectChatReceipts({viewerId,
    isActive:()=>signedInUser?.uid===viewerId&&$('chatMessages')===groupBox&&!modal.hidden&&document.visibilityState==='visible',
    markRead:message=>updateDoc(doc(db,'chatMessages',message.id),{readBy:arrayUnion(viewerId)}),
    onRead:message=>confirmGroupMessageRead(message,viewerId),
    onError:error=>console.warn('Не удалось отметить упоминание прочитанным',error)
  });
  const mentionVisibility=observeVisibleChatMessages(groupBox,'groupMessageId',messages=>{
    groupReceipts.update(messages);
    if(signedInUser?.uid!==viewerId)return;
    for(const message of messages){
      if(!message.hasPendingWrites&&Array.isArray(message.readBy)&&message.readBy.includes(viewerId))directChatNoticeSync?.confirmGroupRead(message.id,message.authorId);
    }
  });
  groupBox.mentionVisibility=mentionVisibility;
  const retryMentions=()=>{
    if(document.visibilityState!=='visible')return;
    groupReceipts.update([]);groupReceipts.retry();mentionVisibility.refresh();
  };
  window.addEventListener('online',retryMentions);
  window.addEventListener('warehouse-app-resumed',retryMentions);
  document.addEventListener('visibilitychange',retryMentions);
  let receivedSnapshot=false;
  const unsubscribeMessages=onSnapshot(recentChatQuery,{includeMetadataChanges:true},snap=>{
    if($('chatMessages')!==groupBox||signedInUser?.uid!==viewerId)return;
    // A write acknowledgement often only changes metadata. Keep the existing
    // cards (including open menus) and refresh the visibility observer's data.
    if(receivedSnapshot&&!snap.docChanges().length){
      const live=new Map(chatMessages.map(m=>[m.id,m]));
      for(const d of snap.docs){
        const message=live.get(d.id);
        if(message)message.hasPendingWrites=d.metadata.hasPendingWrites;
      }
      mentionVisibility.refresh();
      return;
    }
    receivedSnapshot=true;
    const next=snap.docs.map(normalizeChatMessageDoc).filter(m=>String(m.text||'').trim()||m.photos.length).sort((x,y)=>{const date=v=>{if(v?.toMillis)return v.toMillis();if(v instanceof Date)return v.getTime();if(typeof v==='number')return v;const parsed=Date.parse(v||'');return Number.isFinite(parsed)?parsed:0;};return date(x.createdAt)-date(y.createdAt)||String(x.id).localeCompare(String(y.id));});
    const box=$('chatMessages');
    const oldTop=box?.scrollTop||0;
    const wasAtBottom=!!box&&(box.scrollHeight-box.clientHeight-box.scrollTop<80);
    const previousIds=new Set([...chatMessages,...olderChatMessages].map(m=>m.id));
    const hasNewIncoming=next.some(m=>!previousIds.has(m.id)&&m.authorId!==signedInUser?.uid);
    const nextIds=new Set(next.map(m=>m.id));
    for(const m of next)if(!m.sending)pendingGroupMessages.delete(m.id);
    // Keep messages that roll out of the 50-row subscription, and prefer
    // live data when a previously paged or linked message enters it.
    olderChatMessages=olderChatMessages.filter(m=>!nextIds.has(m.id));
    if(snap.docs.length===50){
      const cutoff=next[0]?.createdAt;
      const millis=t=>t?.toMillis?.()??new Date(t).getTime();
      for(const m of chatMessages){
        if(!nextIds.has(m.id)&&!pendingGroupMessages.has(m.id)&&!m.sending&&millis(m.createdAt)<=millis(cutoff))
          olderChatMessages.push(m);
      }
    }
    chatMessages=[...next,...[...pendingGroupMessages.values()].filter(m=>!nextIds.has(m.id))];
    if(!chatOldestCursor&&snap.docs.length===50)chatOldestCursor=snap.docs.at(-1);
    hasOlderChatMessages=snap.docs.length===50||!chatLegacyHistoryLoaded;
    renderChatMessages({preserveScroll:true,oldTop,wasAtBottom,scrollToNew:hasNewIncoming&&wasAtBottom});
    markChatMessagesRead(chatMessages);
    if(sourceToFocus){
      const id=sourceToFocus;sourceToFocus='';
      void (async()=>{
        const focusBox=$('chatMessages'),viewer=signedInUser?.uid;
        try{
          if(![...chatMessages,...olderChatMessages].some(m=>m.id===id)){
            const snap=await getDoc(doc(db,'chatMessages',id));
            if($('chatMessages')!==focusBox||signedInUser?.uid!==viewer)return;
            if(!snap.exists()){toast('Исходное сообщение удалено или недоступно.');return;}
            if(![...chatMessages,...olderChatMessages].some(m=>m.id===id))olderChatMessages.push(normalizeChatMessageDoc(snap));
            renderChatMessages();
          }
          const target=[...focusBox.querySelectorAll('[data-group-message-id]')].find(node=>node.dataset.groupMessageId===id);
          if(target){target.classList.add('direct-message-focus');target.scrollIntoView({block:'center'});setTimeout(()=>target.classList.remove('direct-message-focus'),6000);}
        }catch(error){console.warn('Не удалось открыть исходное сообщение',error);toast('Не удалось открыть исходное сообщение.');}
      })();
    }
    // If fewer than 50 canonical messages exist, load legacy history immediately
    // so an otherwise non-scrollable empty/short chat still shows its old messages.
    if(snap.docs.length<50&&!chatLegacyHistoryLoaded)requestAnimationFrame(()=>{if($('chatMessages')===groupBox)loadOlderChatMessages();});
  },err=>{
    console.error('Не удалось загрузить общий чат',err);
    const box=$('chatMessages');
    if(box)box.innerHTML='<div class="danger-note">Не удалось загрузить сообщения.<br><small>Не удалось прочитать историю чата.</small></div>';
    toast('Чат не имеет доступа к Firestore. Проверьте правила доступа.');
  });
  chatUnsubscribe=()=>{
    unsubscribeMessages();mentionVisibility.dispose();groupReceipts.dispose();
    window.removeEventListener('online',retryMentions);
    window.removeEventListener('warehouse-app-resumed',retryMentions);
    document.removeEventListener('visibilitychange',retryMentions);
  };
  const chatScrollBox=$('chatMessages');
  chatScrollBox?.addEventListener('scroll',()=>{if(chatScrollBox.scrollTop<60)loadOlderChatMessages();},{passive:true});
  $('chatInput').addEventListener('input',chatMentionSuggestions);$('chatSearch')?.addEventListener('input',e=>{chatFilterText=e.target.value||'';renderChatMessages();});const chatFilterSelect=$('chatFilter');if(chatFilterSelect){chatFilterSelect.value='chat';chatFilterMode='chat';chatFilterSelect.addEventListener('change',e=>{chatFilterMode=e.target.value||'all';renderChatMessages();});}
  $('chatInput').addEventListener('keyup',chatMentionSuggestions);
  // Enter sends a chat message; Shift+Enter keeps a line break.
  $('chatInput').addEventListener('keydown',event=>{
    if(!isPhoneDevice()&&event.key==='Enter'&&!event.shiftKey&&!event.isComposing){
      event.preventDefault();
      $('chatForm')?.requestSubmit();
    }
  });
  // Keep the visible footer button wired directly to this form as a fallback.
  document.querySelector('[data-action="send-chat"]')?.addEventListener('click',event=>{
    event.preventDefault();
    $('chatForm')?.requestSubmit();
  });
  let chatSending=false,pendingGroupDraft=null;
  const groupForm=$('chatForm');
  groupForm.addEventListener('submit',async e=>{
    e.preventDefault();
    if(chatSending)return;
    const input=$('chatInput');
    const text=input.value.trim();
    const photoInput=$('chatPhotoInput');
    const files=chatComposer.getFiles();
    if(!text&&!files.length||!signedInUser)return;
    if(files.some(file=>!file.type.startsWith('image/')||file.size>8*1024*1024)){toast('Фото должны быть изображениями до 8 МБ каждое.');return}
    const sender={uid:signedInUser.uid,name:profileName,role:state.role};
    const groupIsCurrent=()=>signedInUser?.uid===sender.uid&&$('chatForm')===groupForm;
    const replyTarget=chatReplyTo?{...chatReplyTo}:null;
      const mentionedTokens=[...text.matchAll(/(^|[\s])@([\p{L}\p{N}_-]{2,})/gu)].map(x=>x[2].toLocaleLowerCase('ru'));
      const mentionedUsers=[...new Map(knownChatPeople.filter(p=>p.id&&p.name&&p.active!==false).map(p=>[p.id,p])).values()]
        .filter(p=>p.id&&p.id!==signedInUser.uid&&p.id!==replyTarget?.authorId&&mentionedTokens.includes(chatMentionToken(p.name).toLocaleLowerCase('ru')));
      const isUrgent=$('chatUrgent')?.checked===true;
      if(isUrgent&&!mentionedUsers.length){chatComposer.setStatus('Для срочного сообщения выберите сотрудника через @.',true);toast('Для срочного обращения обязательно отметьте сотрудника через @.');return;}
      const notificationRecipientIds=[...new Set([
        ...mentionedUsers.map(person=>person.id),
        ...(!isUrgent&&replyTarget?.authorId&&replyTarget.authorId!==signedInUser.uid?[replyTarget.authorId]:[])
      ])];
    const signature=JSON.stringify([sender.uid,text,isUrgent,replyTarget?.id||'',replyTarget?.authorId||'',replyTarget?.text||'',mentionedUsers.map(person=>person.id),notificationRecipientIds]);
    if(!pendingGroupDraft||pendingGroupDraft.signature!==signature||pendingGroupDraft.files.length!==files.length||pendingGroupDraft.files.some((file,index)=>file!==files[index]))pendingGroupDraft={id:crypto.randomUUID(),signature,files,createdAt:serverTimestamp()};
    const draft=pendingGroupDraft,messageId=draft.id;
    chatSending=true;chatComposer.setBusy(true);chatComposer.setStatus(files.length?'Подготовка фото…':'Отправка сообщения…');
    input.disabled=true;
    if(photoInput)photoInput.disabled=true;
    const sendButton=$('chatSendButton');
    const attachButton=document.querySelector('.chat-attach-button');
    const progressWrap=$('chatUploadProgress');
    const progressBar=$('chatUploadProgressBar');
    const progressText=$('chatUploadProgressText');
    if(sendButton)sendButton.disabled=true;
    if(attachButton)attachButton.classList.add('disabled');
    if(progressWrap)progressWrap.hidden=false;
    if(progressBar)progressBar.style.width='0%';
    if(progressText)progressText.textContent=files.length?'Подготовка загрузки…':'Отправка…';
    try{
      const createdAt=draft.createdAt;
      const photos=files.length?await uploadGroupChatPhotos(sender.uid,draft,files,{onProgress:progress=>{
        const percent=progress.percent??0;
        const text=progress.completed===progress.total?'Фото загружены. Отправка сообщения…':photoProgressText(progress);
        if(progressBar)progressBar.style.width=percent.toFixed(1)+'%';
        if(progressText)progressText.textContent=text;
        chatComposer.setStatus(text);
      }}):[];
      if(progressBar)progressBar.style.width='100%';
      if(progressText)progressText.textContent='Отправка сообщения…';
      if(signedInUser?.uid!==sender.uid)throw new Error('Учётная запись изменилась. Войдите заново.');
      const message={
        text:text.slice(0,1000),
        authorId:sender.uid,
        authorName:sender.name,
        authorRole:sender.role,
        createdAt,
        photos,
        likes:[],
        readBy:[sender.uid],
        mentionUserIds:mentionedUsers.map(person=>person.id),
        notificationRecipientIds,
        ...(isUrgent?{isUrgent:true,urgentAckBy:[]}:{isUrgent:false}),
        ...(!isUrgent&&replyTarget?{replyToId:replyTarget.id,replyToAuthorId:replyTarget.authorId,replyToAuthorName:replyTarget.authorName||'Сотрудник',replyToText:(replyTarget.text||'📷 Фото').slice(0,300)}:{})
      };
      if(groupIsCurrent()&&!chatMessages.some(item=>item.id===messageId)){
        const pending={...message,id:messageId,createdAt:new Date(),source:'chat-message',hasPendingWrites:true,sending:true};
        pendingGroupMessages.set(messageId,pending);chatMessages.push(pending);
        renderChatMessages({preserveScroll:true,scrollToNew:true});
      }
      await commitGroupChatMessage(messageId,message);
      if(pendingGroupDraft===draft)pendingGroupDraft=null;
      // The server sends both broadcast and addressed notifications independently.
      if(!groupIsCurrent())return;
      const pending=pendingGroupMessages.get(messageId);
      if(pending){
        pending.hasPendingWrites=false;
        pending.sending=false;
        const displayed=chatMessages.find(m=>m.id===messageId);
        if(displayed)displayed.sending=false;
        renderChatMessages({preserveScroll:true});
      }
      const urgentToggle=$('chatUrgent');if(urgentToggle)urgentToggle.checked=false;
      chatComposer.clear();chatComposer.setStatus('Сообщение отправлено.');
      cancelChatReply();
      if(photoInput){photoInput.value='';photoInput.disabled=false;}
      const preview=$('chatPhotoPreview');if(preview)preview.innerHTML='';
      input.focus();
    }catch(err){
      if(groupIsCurrent()&&pendingGroupMessages.delete(messageId)){chatMessages=chatMessages.filter(m=>m.id!==messageId);renderChatMessages();}
      chatComposer.setStatus('Не удалось отправить. Текст и фото оставлены — повторите отправку.',true);
      console.error('Не удалось отправить сообщение в чат',err);
      toast(err?.code==='permission-denied'?'Нет доступа к chatMessages. Сначала опубликуйте firestore.rules.':'Не удалось отправить сообщение.');
    }finally{
      chatSending=false;chatComposer.setBusy(false);
      input.disabled=false;
      if(photoInput)photoInput.disabled=false;
      if(sendButton)sendButton.disabled=false;
      if(attachButton)attachButton.classList.remove('disabled');
      if(progressWrap){progressWrap.hidden=true;progressBar.style.width='0%';}
    }
  });

}

async function loadShipmentCategoryMap(){
  // Категории определяются функцией shipmentPartType ниже.
  // Старая встроенная карта была повреждена и больше нигде не использовалась.
  return {};
}
function shipmentArticleKey(article){
  return String(article||'').trim().split(/\s+/)[0].toUpperCase();
}
function shipmentTextCategory(article){
  const s=String(article||'').toLocaleLowerCase('ru').replace(/[()_,;:/\\-]+/g,' ').replace(/\s+/g,' ').trim();
  const has=(...p)=>p.some(x=>x.test(s));
  if(has(/кри\w*\s+(лів|ліва|ліве|лев|левая|левое)\w*/,/\b(лів|ліва|ліве|лев|левая|левое)\w*\s+кри\w*/))return 'Левое крыло';
  if(has(/кри\w*\s+(прав|права|праве|правая|правое|пра)\w*/,/\b(прав|права|праве|правая|правое|пра)\w*\s+кри\w*/))return 'Правое крыло';
  if(/\bкапот\b/.test(s))return 'Капот';
  if(/реш[іи]тк\w*.*бампер|реш[её]тк\w*.*бампер/.test(s))return 'Решётка бампера';
  if(/реш[іи]тк\w*.*радіатор|реш[её]тк\w*.*радиатор/.test(s))return 'Решётка радиатора';
  if(/\bмолдинг\b|\bмолд[іi]нг\b/.test(s))return 'Молдинг';
  if(/підкрил|подкрыл/.test(s))return 'Подкрылок';
  if(/дзеркал|зеркал/.test(s))return 'Зеркало';
  if(/\bфара\b|противотуманн.*фара|протитуманн.*фара/.test(s))return 'Фара';
  if(/ліхтар|фонар/.test(s))return 'Фонарь';
  if(/скло.*фар|стекл.*фар/.test(s))return 'Стекло фары';
  if(has(/бампер.*перед/,/перед.*бампер/))return 'Передний бампер';
  if(has(/бампер.*зад/,/зад.*бампер/))return 'Задний бампер';
  if(/\bбампер\b/.test(s))return 'Бампер';
  if(/абсорбер.*бампер|поглинач.*бампер/.test(s))return 'Абсорбер бампера';
  if(/підсил.*бампер|усилит.*бампер/.test(s))return 'Усилитель бампера';
  if(/панел\w*/.test(s))return 'Панель';
  if(/накладк\w*.*бампер|спойлер.*бампер/.test(s))return 'Накладка/спойлер бампера';
  if(/\bспойлер\b/.test(s))return 'Спойлер';
  if(/кронштейн.*бампер|креплен.*бампер|кронштейн/.test(s))return 'Крепление/кронштейн';
  if(/заглушк.*бампер|заглушк.*буксир/.test(s))return 'Заглушка';
  if(/двер[ьи]|дверн\w*/.test(s))return 'Дверь';
  if(/багажник|кришк.*багаж|крышк.*багаж/.test(s))return 'Крышка багажника';
  if(/порог/.test(s))return 'Порог';
  if(/\bарка\b/.test(s))return 'Арка';
  if(/стекл\w*.*(лобов|боков|задн)|скло.*(лобов|боков|задн)/.test(s))return 'Стекло';
  if(/світлоповертач|светоотражател|відбивач|отражател|указател.*поворот|вказівник.*поворот/.test(s))return 'Свет/сигнализация';
  if(/провод|датчик|сенсор|ламп|блок\s+керув|блок\s+управ|моторчик|электр|електр/.test(s))return 'Электрика';
  if(/фільтр|филтр|фильтр/.test(s))return 'Фильтр';
  if(/радіатор\s+охолод|радиатор\s+охлаж|конденсатор\s+кондиц|інтеркулер|интеркулер|вентилятор\s+радіатора|вентилятор\s+радиатора/.test(s))return 'Охлаждение/кондиционер';
  if(/термостат|помпа|водян\w*\s+насос|водяной\s+насос/.test(s))return 'Охлаждение/кондиционер';
  if(/гальм|тормоз|суппорт|колодк|диск.*торм|диск.*гальм|гальмівн.*шланг|тормозн.*шланг/.test(s))return 'Тормоза';
  if(/рульов|рулев|наконечник.*тяги|тяга.*руль|рейка\s+руль|кермов/.test(s))return 'Рулевое';
  if(/амортизатор|стійк.*стабіліз|стойк.*стабилиз|стабілізатор|стабилизатор|пружин|важіл|важіль|рычаг|кульов|шаров.*опор|шарова\s+опора|втулк.*важел|опора\s+амортиз|підшипник\s+опори|підшипник.*ступиц|ступиц|сайлент|сайлентблок|відбійник\s+амортиз|отбойник\s+амортиз|пильовик\s+амортиз|пыльник\s+амортиз/.test(s))return 'Подвеска';
  if(/поршень|поршн|кільц\w*\s+порш|кольц\w*\s+порш|прокладк.*двиг|прокладк.*голов|головк.*блок|клапан|масл\w*\s+насос|цепь\s+грм|ремень\s+грм|ремінь\s+грм|натяжител.*грм|сальник/.test(s))return 'Двигатель';
  if(/сцеплен|зчеплен|коробк.*передач|трансмис|привод.*колес|шрус|гранат|полуось|кардан/.test(s))return 'Трансмиссия';
  if(/палив|топлив|бензонасос|форсунк|інжектор|инжектор/.test(s))return 'Топливная система';
  if(/глушител|выхлоп|вихлоп|катализатор|сажев|dpf/.test(s))return 'Выхлоп';
  if(/склоочищ|стеклоочист|двірник|дворник|поводок.*двор|поводок.*склооч/.test(s))return 'Стеклоочистители';
  if(/салон|сидень|сидін|панель.*прибор|приборн.*панел|ручка.*двер/.test(s))return 'Салон';
  return '';
}
function shipmentPartType(article){
  const textCategory=shipmentTextCategory(article);
  if(textCategory)return textCategory;
  const key=shipmentArticleKey(article);
  const ap=key.match(/^AP[A-Z]{2}(\d{4})[A-Z]*$/);
  if(ap){
    const code=ap[1].slice(-1);
    if(code==='1')return 'Левое крыло';
    if(code==='2')return 'Правое крыло';
    if(code==='3')return 'Капот';
    if(code==='4')return 'Панель';
    if(code==='6')return 'Передний бампер';
    if(code==='7')return 'Задний бампер';
  }
  if(/^SMBT|^WA-|^HY-|^AU-|^TB-|^TS-|^SBM/i.test(key))return 'Подвеска';
  return 'Прочее';
}
const shipmentCategoryOrder=['Левое крыло','Правое крыло','Капот','Передний бампер','Задний бампер','Решётка бампера','Решётка радиатора','Бампер','Абсорбер бампера','Усилитель бампера','Панель','Молдинг','Накладка/спойлер бампера','Спойлер','Подкрылок','Крепление/кронштейн','Заглушка','Зеркало','Фара','Фонарь','Стекло фары','Стекло','Дверь','Крышка багажника','Порог','Арка','Фильтр','Подвеска','Тормоза','Рулевое','Охлаждение/кондиционер','Двигатель','Трансмиссия','Топливная система','Выхлоп','Электрика','Свет/сигнализация','Стеклоочистители','Салон','Прочее'];

async function openDailyReport(){if(!await ensureFullOrderHistory()){toast('Не удалось загрузить полную историю для отчёта.');return;}
  const today=localDateKey(new Date()),month=today.slice(0,7);
  showModal('Печатный отчёт склада',
    '<p class="stat-modal-hint">Можно сформировать отчёт за отдельный день или за весь месяц — с первого по последнее число.</p><div class="field"><label for="reportPeriodMode">Период отчёта</label><select id="reportPeriodMode"><option value="day">За день</option><option value="month">За месяц</option></select></div><div class="field" id="dailyReportDateField"><label for="dailyReportDate">Дата отчёта</label><input id="dailyReportDate" type="date" value="'+esc(today)+'"></div><div class="field" id="monthlyReportDateField" hidden><label for="monthlyReportMonth">Месяц отчёта</label><input id="monthlyReportMonth" type="month" value="'+esc(month)+'"></div><div class="field-hint">Печатная форма включает сводку, отгрузки, самовывоз, остатки, переносы, отмены, дефекты/возвраты, перекупной товар и отметки проверки деталей.</div>',
    [button('Закрыть','close'),button('Сформировать и печатать','print-daily-report','small-button primary-button')],
    'ПЕЧАТНЫЙ ОТЧЁТ');
  const mode=$('reportPeriodMode'),dayField=$('dailyReportDateField'),monthField=$('monthlyReportDateField');
  mode?.addEventListener('change',()=>{const monthly=mode.value==='month';if(dayField)dayField.hidden=monthly;if(monthField)monthField.hidden=!monthly;});
}
function reportDateMatches(value,dateKey,endDateKey=dateKey){const key=localDateKey(value);return !!key&&key>=dateKey&&key<=endDateKey;}
function reportEntryText(order,entry){return String(entry?.text||entry?.decisionText||'').trim();}
function reportTable(headers,rows){
  if(!rows.length)return '<p class="empty">Нет записей за выбранный период.</p>';
  return '<div class="table-wrap"><table><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+String(x??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
async function generateDailyReport(dateKey,endDateKey=dateKey){
  if(!dateKey||!endDateKey||endDateKey<dateKey){toast('Выберите корректный период отчёта.');return;}
  const periodIsMonth=dateKey!==endDateKey;
  const periodTitle=periodIsMonth?'за период':'за день';
  const win=window.open('','_blank');
  if(!win){toast('Браузер заблокировал окно печати. Разрешите всплывающие окна для сайта и повторите.');return;}
  win.document.open();
  win.document.write('<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Отчёт склада '+esc(dateKey)+'</title><style>html,body{background:#fff!important;color:#182230!important}body{font:12px Arial,sans-serif;margin:24px}body *{color:#182230}h1{font-size:23px;margin:0 0 5px}h2{font-size:16px;margin:24px 0 8px;border-bottom:1px solid #bbb;padding-bottom:5px}.report-hero{border-bottom:2px solid #23344d;padding-bottom:8px;margin-bottom:20px}.eyebrow{font-size:10px;letter-spacing:2px;color:#64748b;font-weight:bold;margin-bottom:8px}.chart-legend{display:flex;flex-wrap:wrap;gap:14px;margin:12px 0;font-size:10px}.chart-legend span{display:inline-flex;align-items:center;gap:5px}.chart-legend i{display:inline-block;width:10px;height:10px;border-radius:2px}.legend-created,.bar-created{background:#4776a8}.legend-shipped,.bar-shipped{background:#25856b}.legend-pickup,.bar-pickup{background:#d49b36}.legend-cancelled,.bar-cancelled{background:#b85a5a}.week-row{display:grid;grid-template-columns:130px 1fr;gap:12px;border-bottom:1px solid #e1e6ec;padding:10px 0;break-inside:avoid}.week-label small{display:block;color:#687386;margin-top:4px}.week-bars{display:grid;gap:6px}.bar-line,.status-row{display:grid;grid-template-columns:78px 1fr 28px;align-items:center;gap:8px;font-size:10px}.bar-track{height:9px;background:#edf0f4;border-radius:5px;overflow:hidden}.bar-track i{display:block;height:100%;border-radius:5px}.bar-status{background:#64748b}.status-breakdown{display:grid;gap:9px}.status-row{grid-template-columns:minmax(130px,220px) 1fr 28px;padding:3px 0}@media(max-width:600px){.summary{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi{min-width:0;overflow-wrap:anywhere}.week-row{grid-template-columns:1fr}.status-row{grid-template-columns:110px 1fr 24px}}.muted,.empty{color:#5e6876}.summary{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:16px 0}.kpi{border:1px solid #cbd1d8;padding:9px}.kpi b{display:block;font-size:20px;margin-bottom:4px}.table-wrap{width:100%;overflow:visible}table{width:100%;border-collapse:collapse;margin:8px 0 16px;font-size:10px}th,td{border:1px solid #cbd1d8;padding:5px 6px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#f0f2f5}.signatures{display:grid;grid-template-columns:1fr 1fr;gap:50px;margin-top:40px}.sign{border-top:1px solid #333;padding-top:7px}.section-note{font-size:10px;color:#555}.empty{padding:10px 0}@page{size:auto;margin:12mm}@media print{body{margin:0}.no-print{display:none}tr{break-inside:avoid;page-break-inside:avoid}h2{break-after:avoid;page-break-after:avoid}.report-subsection{break-inside:avoid;page-break-inside:avoid}h3{break-after:avoid;page-break-after:avoid}}@media screen{body{max-width:1100px;margin:28px auto}.no-print{position:sticky;top:0;background:#fff;padding:10px 0;border-bottom:1px solid #ddd;margin-bottom:14px}.no-print button{padding:9px 15px;cursor:pointer}}</style></head><body><div class="no-print"><button onclick="window.print()">Печать</button> <button onclick="window.close()">Закрыть</button></div><p>Формирую отчёт…</p></body></html>');
  win.document.close();
  try{
    const created=state.orders.filter(o=>reportDateMatches(o.createdAt,dateKey,endDateKey));
    let buybackItems=[];
    const canViewBuybackReport=canManageUsers||['accountant','chief_accountant'].includes(state.role);
    try{
      if(!canViewBuybackReport)throw new Error('Перекупной товар не включён: нет доступа по роли.');
      const buybackSnap=await getDocs(collection(db,'buybackItems'));
      buybackItems=buybackSnap.docs.map(d=>({id:d.id,...(d.data()||{})}));
    }catch(error){
      if(canViewBuybackReport)console.warn('Не удалось загрузить перекупной товар для отчёта',error);
    }
    const buybackStatusLabel=item=>{const status=String(item.status||'').trim();if(status.toLowerCase()==='stocked')return 'Принят на склад';if(!status||status.toLowerCase()==='active')return 'На складе';if(/sold|продан|отгружен|забрал/i.test(status))return 'Продан / отгружен';if(/cancel|отмен/i.test(status))return 'Отменён';if(/return|возврат|вернул|returned/i.test(status))return 'Возвращён';return status;};
    const buybackStatus=item=>String(item.status||'active').trim().toLowerCase();
    const buybackOnStock=buybackItems.filter(item=>['','active','stocked'].includes(buybackStatus(item)));
    const buybackDate=(...values)=>values.some(value=>value&&reportDateMatches(value,dateKey,endDateKey));
    const buybackRelevant=buybackItems.filter(item=>{
      const status=buybackStatus(item);
      const createdToday=buybackDate(item.createdOn,item.createdAt,item.receivedAt);
      const sold=/sold|продан|отгружен|забрал/i.test(status);
      const cancelled=/cancel|отмен/i.test(status);
      const returned=/return|возврат|вернул/i.test(status);
      // Для новых записей используем только отдельные даты событий.
      // Старые записи могли быть закрыты до появления этих полей — для них updatedAt служит временным резервом.
      const soldToday=item.soldAt?buybackDate(item.soldAt):(!item.soldAt&&sold&&buybackDate(item.updatedAt));
      const cancelledToday=item.cancelledAt?buybackDate(item.cancelledAt):(!item.cancelledAt&&cancelled&&buybackDate(item.updatedAt));
      const returnedToday=item.returnedAt?buybackDate(item.returnedAt):(!item.returnedAt&&returned&&buybackDate(item.updatedAt));
      const onStock=['','active','stocked'].includes(status);
      return onStock||createdToday||soldToday||cancelledToday||returnedToday;
    });
    const buybackDaysOnStock=(item,status)=>{const received=String(item.receivedAt||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(received))return '—';const sold=/sold|продан|отгружен|забрал/i.test(status);const cancelled=/cancel|отмен/i.test(status);const returned=/return|возврат|вернул/i.test(status);const closed=sold||cancelled||returned;const endValue=closed?(sold?(item.soldAt||item.updatedAt):cancelled?(item.cancelledAt||item.updatedAt):(item.returnedAt||item.updatedAt)):localDateKey(new Date());const end=String(endValue||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(end))return '—';const elapsed=Math.floor((Date.parse(end+'T00:00:00Z')-Date.parse(received+'T00:00:00Z'))/86400000);return Number.isFinite(elapsed)?Math.max(0,elapsed):'—';};
    const buybackRows=buybackRelevant.slice().sort((a,b)=>String(a.status||'active').localeCompare(String(b.status||'active'))||String(a.article||'').localeCompare(String(b.article||''))).map(item=>{const status=buybackStatus(item);const eventDate=status==='stocked'?item.stockedAt:/sold|продан|отгружен/i.test(status)?(item.soldAt||item.updatedAt):/cancel|отмен/i.test(status)?(item.cancelledAt||item.updatedAt):/return|возврат|вернул/i.test(status)?(item.returnedAt||item.updatedAt):(item.createdOn||item.createdAt||item.receivedAt);return [esc(item.article||'—'),esc(item.quantity??'—'),esc(item.supplier||'—'),esc(buybackStatusLabel(item)),esc(item.receivedAt||'—'),esc(buybackDaysOnStock(item,status)),esc(eventDate?fmtDateTime(eventDate):'—'),esc(item.createdByName||'—')];});
    const buybackMonthlyEvents=buybackItems.map(item=>{
      const status=buybackStatus(item);
      const receivedDate=item.receivedAt||item.createdOn||item.createdAt;
      const sold=/sold|продан|отгружен|забрал/i.test(status);
      const cancelled=/cancel|отмен/i.test(status);
      const returned=/return|возврат|вернул|returned/i.test(status);
      const createdInPeriod=buybackDate(item.createdOn,item.createdAt);
      const receivedInPeriod=!!receivedDate&&buybackDate(receivedDate);
      const stockedInPeriod=!!item.stockedAt&&buybackDate(item.stockedAt);
      const soldInPeriod=item.soldAt?buybackDate(item.soldAt):(!item.soldAt&&sold&&buybackDate(item.updatedAt));
      const cancelledInPeriod=item.cancelledAt?buybackDate(item.cancelledAt):(!item.cancelledAt&&cancelled&&buybackDate(item.updatedAt));
      const returnedInPeriod=item.returnedAt?buybackDate(item.returnedAt):(!item.returnedAt&&returned&&buybackDate(item.updatedAt));
      return {item,status,createdInPeriod,receivedInPeriod,stockedInPeriod,soldInPeriod,cancelledInPeriod,returnedInPeriod};
    });
    const buybackMonthlyCount=key=>buybackMonthlyEvents.filter(x=>x[key]).length;
    const buybackMonthlyUnits=key=>buybackMonthlyEvents.filter(x=>x[key]).reduce((sum,x)=>sum+(Number(x.item.quantity)||0),0);
    const buybackMonthlyRows=buybackMonthlyEvents.filter(x=>x.createdInPeriod||x.receivedInPeriod||x.stockedInPeriod||x.soldInPeriod||x.cancelledInPeriod||x.returnedInPeriod).map(x=>{
      const events=[];
      if(x.createdInPeriod)events.push('Добавлен');
      if(x.receivedInPeriod)events.push('Поступил');
      if(x.stockedInPeriod)events.push('Принят на склад');
      if(x.soldInPeriod)events.push('Продан / отгружен');
      if(x.cancelledInPeriod)events.push('Отменён');
      if(x.returnedInPeriod)events.push('Возвращён');
      const date=x.item.soldAt&&x.soldInPeriod?x.item.soldAt:x.item.cancelledAt&&x.cancelledInPeriod?x.item.cancelledAt:x.item.returnedAt&&x.returnedInPeriod?x.item.returnedAt:x.stockedInPeriod?x.item.stockedAt:x.item.receivedAt||x.item.createdOn||x.item.createdAt||x.item.updatedAt;
      return [esc(x.item.article||'—'),esc(x.item.quantity??'—'),esc(x.item.supplier||'—'),esc(events.join(', ')),esc(date?fmtDateTime(date):'—')];
    });
    const eventEntries=state.orders.flatMap(o=>(Array.isArray(o.entries)?o.entries:[]).filter(e=>reportDateMatches(e.createdAt,dateKey,endDateKey)).map(e=>({order:o,entry:e})));
    const eventByOrder=re=>eventEntries.filter(x=>re.test(reportEntryText(x.order,x.entry)));
    const shippedEvents=eventByOrder(/отгруженн|отгрузил/i);
    const pickupEvents=eventByOrder(/клиент забрал заказ самовывозом|забрал.*самовывоз/i);
    const transferredEvents=eventByOrder(/заказ перенесен|перенесён заказ|перенесен/i);
    const shippedOrders=[...new Map(shippedEvents.map(x=>[x.order.id,x.order])).values()];
    for(const o of state.orders)if(['Отгружен кладовщиком','Отгружен менеджером'].includes(o.status)&&reportDateMatches(o.shippedAt||o.updatedAt,dateKey,endDateKey)&&!shippedOrders.some(x=>x.id===o.id))shippedOrders.push(o);
    const pickupOrders=[...new Map(pickupEvents.map(x=>[x.order.id,x.order])).values()];
    for(const o of state.orders)if(o.status==='Клиент забрал самовывозом'&&reportDateMatches(o.updatedAt,dateKey,endDateKey)&&!pickupOrders.some(x=>x.id===o.id))pickupOrders.push(o);
    const transferredOrders=[...new Map(transferredEvents.map(x=>[x.order.id,x.order])).values()];
    for(const o of state.orders)if(o.status==='Перенесен'&&reportDateMatches(o.transferredAt||o.updatedAt,dateKey,endDateKey)&&!transferredOrders.some(x=>x.id===o.id))transferredOrders.push(o);
    const cancelledOrders=state.orders.filter(o=>o.status==='Отменён'&&reportDateMatches(o.updatedAt,dateKey,endDateKey));
    const terminal=new Set(['Отгружен кладовщиком','Отгружен менеджером','Клиент забрал самовывозом','Отменён','Возврат']);
    const remaining=state.orders.filter(o=>!terminal.has(o.status)&&!(Array.isArray(o.returns)&&o.returns.some(r=>r?.status!=='cancelled')));
    const defects=eventEntries.filter(x=>x.entry.kind==='defect');
    const returns=state.orders.flatMap(o=>(Array.isArray(o.returns)?o.returns:[]).filter(r=>r?.status!=='cancelled'&&reportDateMatches(r.createdAt,dateKey,endDateKey)).map(r=>({order:o,record:r})));
    const totalQty=orders=>orders.reduce((sum,o)=>{const removed=new Set((o.entries||[]).filter(e=>e.kind==='defect'&&e.decision==='Удалена из заказа').map(e=>Number.isInteger(e.articleIndex)?e.articleIndex:-1));const items=normalizeArticles(o.articles||[]).filter((item,i)=>!removed.has(i)&&!(removed.has(-1)&&(o.entries||[]).some(e=>e.kind==='defect'&&e.decision==='Удалена из заказа'&&e.article===item.article)));return sum+items.reduce((n,item)=>n+(Number(item.quantity)||1),0);},0);
    let shipmentDay={checkedOrderArticles:[],checkedArticles:[]};
    try{
      const cursor=new Date(dateKey+'T12:00:00');
      const endCursor=new Date(endDateKey+'T12:00:00');
      const checkedOrderArticles=new Set(),checkedArticles=new Set();let hasCheckedOrderArticles=false;
      for(const day=new Date(cursor);day<=endCursor;day.setDate(day.getDate()+1)){
        const key=localDateKey(day),snap=await getDoc(doc(db,'shipmentDays',key));
        if(!snap.exists())continue;
        const data=snap.data()||{};
        if(Array.isArray(data.checkedOrderArticles)){hasCheckedOrderArticles=true;data.checkedOrderArticles.forEach(x=>checkedOrderArticles.add(String(x)));}
        (Array.isArray(data.checkedArticles)?data.checkedArticles:[]).forEach(x=>checkedArticles.add(String(x)));
      }
      shipmentDay={checkedOrderArticles:hasCheckedOrderArticles?[...checkedOrderArticles]:undefined,checkedArticles:[...checkedArticles]};
    }catch(err){console.warn('Не удалось загрузить отметки проверки отгрузки за период',err);}
    const shippedForManifest=state.orders.filter(o=>['Отгружен кладовщиком','Отгружен менеджером'].includes(o.status)&&shipmentOrderDateKey(o)>=dateKey&&shipmentOrderDateKey(o)<=endDateKey).flatMap(o=>{
      const removed=new Set((o.entries||[]).filter(e=>e.kind==='defect'&&e.decision==='Удалена из заказа').map(e=>Number.isInteger(e.articleIndex)?e.articleIndex:-1));
      return normalizeArticles(o.articles||[]).filter((item,i)=>!removed.has(i)&&!(removed.has(-1)&&(o.entries||[]).some(e=>e.kind==='defect'&&e.decision==='Удалена из заказа'&&e.article===item.article))).map(item=>({order:o,item,key:String(o.id)+'::'+String(item.article||'').trim().toUpperCase()}));
    });
    const checked=new Set(Array.isArray(shipmentDay.checkedOrderArticles)?shipmentDay.checkedOrderArticles.map(String):[]);
    if(!Array.isArray(shipmentDay.checkedOrderArticles)&&Array.isArray(shipmentDay.checkedArticles)){
      for(const x of shippedForManifest)if(shipmentDay.checkedArticles.some(a=>String(a).trim().toUpperCase()===String(x.item.article||'').trim().toUpperCase()))checked.add(x.key);
    }
    const checkedCount=shippedForManifest.filter(x=>checked.has(x.key)).length;
    const uniqueClients=orders=>new Set(orders.map(o=>String(o.client||'').trim().toLocaleLowerCase('ru')).filter(Boolean)).size;
    const shipmentRows=shippedOrders.map(o=>{
      const event=shippedEvents.find(x=>x.order.id===o.id);
      return [esc(o.number||'—'),esc(o.client||'—'),esc(event?.entry?.author||o.updatedByName||o.shippedByName||'—'),esc(fmtDateTime(o.shippedAt||event?.entry?.createdAt||o.updatedAt)),esc(totalQty([o]))];
    });
    const shippedByClient=new Map();
    for(const order of shippedOrders){
      const clientName=String(order.client||'Без названия клиента').trim()||'Без названия клиента';
      const key=clientName.toLocaleLowerCase('ru');
      if(!shippedByClient.has(key))shippedByClient.set(key,{client:clientName,orders:[],details:0});
      const group=shippedByClient.get(key);
      if(!group.orders.some(item=>item.id===order.id))group.orders.push(order);
      group.details+=totalQty([order]);
    }
    const shippedByClientRows=[...shippedByClient.values()]
      .sort((a,b)=>a.client.localeCompare(b.client,'ru'))
      .map(group=>[esc(group.client),String(group.orders.length),String(group.details)]);
    const pickupRows=pickupOrders.map(o=>{const event=pickupEvents.find(x=>x.order.id===o.id);return [esc(o.number||'—'),esc(o.client||'—'),esc(o.deliveryType==='pickup'?'Самовывоз':'—'),esc(fmtDateTime(event?.entry?.createdAt||o.updatedAt))];});
    const transferredRows=transferredOrders.map(o=>{const event=transferredEvents.find(x=>x.order.id===o.id);return [esc(o.number||'—'),esc(o.client||'—'),esc(fmtDateTime(event?.entry?.createdAt||o.transferredAt||o.updatedAt)),esc(event?reportEntryText(o,event.entry):'Причина в истории заказа не найдена')];});
    const cancelledRows=cancelledOrders.map(o=>{
      const reason=(o.entries||[]).filter(e=>e.kind==='decision'&&reportDateMatches(e.createdAt,dateKey,endDateKey)).sort((a,b)=>(asDate(b.createdAt)?.getTime()||0)-(asDate(a.createdAt)?.getTime()||0))[0];
      return [esc(o.number||'—'),esc(o.client||'—'),esc(fmtDateTime(o.updatedAt)),esc(reason?reportEntryText(o,reason):'Причина в истории заказа не найдена')];
    });
    const remainingRows=remaining.map(o=>[esc(o.number||'—'),esc(o.client||'—'),esc(o.status||'—'),esc(o.deliveryType==='pickup'?'Самовывоз':o.deliveryType==='post'?'Почта':o.deliveryType==='kamyanske'?'Камянское':'По городу'),esc(totalQty([o]))]);
    const createdRows=created.map(o=>[esc(o.number||'—'),esc(o.client||'—'),esc(o.status||'—'),esc(fmtDateTime(o.createdAt)),esc(totalQty([o]))]);
    const defectRows=defects.map(({order,entry})=>[esc(order.number||'—'),esc(order.client||'—'),esc(entry.article||'—'),esc(reportEntryText(order,entry)),esc(entry.author||'—'),esc(fmtDateTime(entry.createdAt))]);
    const returnRows=returns.map(({order,record})=>[esc(order.number||'—'),esc(order.client||'—'),esc((record.items||[]).map(i=>String(i.article||'')+' × '+(Number(i.quantity)||0)).join(', ')||'—'),esc(record.reason||'—'),esc(record.author||'—')]);
    const dateFormatter=new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'long',year:'numeric'});
    const dateLabel=esc(dateKey===endDateKey?dateFormatter.format(new Date(dateKey+'T12:00:00')):dateFormatter.format(new Date(dateKey+'T12:00:00'))+' — '+dateFormatter.format(new Date(endDateKey+'T12:00:00')));
    const sections=[];
    if(periodIsMonth){
      const periodMetrics=(fromKey,toKey)=>{
        const periodCreated=state.orders.filter(o=>reportDateMatches(o.createdAt,fromKey,toKey));
        const periodEntries=state.orders.flatMap(o=>(Array.isArray(o.entries)?o.entries:[]).filter(e=>reportDateMatches(e.createdAt,fromKey,toKey)).map(e=>({order:o,entry:e})));
        const periodEvents=regex=>periodEntries.filter(x=>regex.test(reportEntryText(x.order,x.entry)));
        const periodShippedEvents=periodEvents(/отгруженн|отгрузил/i);
        const periodPickupEvents=periodEvents(/клиент забрал заказ самовывозом|забрал.*самовывоз/i);
        const periodTransferredEvents=periodEvents(/заказ перенесен|перенесён заказ|перенесен/i);
        const uniqueEventOrders=events=>[...new Map(events.map(x=>[x.order.id,x.order])).values()];
        const periodShipped=uniqueEventOrders(periodShippedEvents);
        for(const o of state.orders)if(['Отгружен кладовщиком','Отгружен менеджером'].includes(o.status)&&reportDateMatches(o.shippedAt||o.updatedAt,fromKey,toKey)&&!periodShipped.some(x=>x.id===o.id))periodShipped.push(o);
        const periodPickup=uniqueEventOrders(periodPickupEvents);
        for(const o of state.orders)if(o.status==='Клиент забрал самовывозом'&&reportDateMatches(o.updatedAt,fromKey,toKey)&&!periodPickup.some(x=>x.id===o.id))periodPickup.push(o);
        const periodTransferred=uniqueEventOrders(periodTransferredEvents);
        for(const o of state.orders)if(o.status==='Перенесен'&&reportDateMatches(o.transferredAt||o.updatedAt,fromKey,toKey)&&!periodTransferred.some(x=>x.id===o.id))periodTransferred.push(o);
        const periodCancelled=state.orders.filter(o=>o.status==='Отменён'&&reportDateMatches(o.updatedAt,fromKey,toKey));
        const periodDefects=periodEntries.filter(x=>x.entry.kind==='defect');
        const periodReturns=state.orders.flatMap(o=>(Array.isArray(o.returns)?o.returns:[]).filter(r=>r?.status!=='cancelled'&&reportDateMatches(r.createdAt,fromKey,toKey)).map(record=>({order:o,record})));
        const involvedIds=new Set([...periodCreated,...periodShipped,...periodPickup,...periodTransferred,...periodCancelled,...periodDefects.map(x=>x.order),...periodReturns.map(x=>x.order)].map(o=>o.id));
        const problematicIds=new Set([...periodDefects.map(x=>x.order.id),...periodReturns.map(x=>x.order.id)]);
        return {created:periodCreated.length,shipped:periodShipped.length,pickup:periodPickup.length,cancelled:periodCancelled.length,problematic:problematicIds.size,involved:involvedIds.size,problemShare:involvedIds.size?problematicIds.size/involvedIds.size*100:0};
      };
      const selectedStart=new Date(dateKey+'T12:00:00');
      const selectedEnd=new Date(endDateKey+'T12:00:00');
      const selectedDays=Math.max(1,Math.round((selectedEnd-selectedStart)/86400000)+1);
      const isFullCalendarMonth=selectedStart.getDate()===1&&selectedEnd.getDate()===new Date(selectedEnd.getFullYear(),selectedEnd.getMonth()+1,0).getDate();
      let previousStart,previousEnd;
      if(isFullCalendarMonth){previousStart=new Date(selectedStart.getFullYear(),selectedStart.getMonth()-1,1,12);previousEnd=new Date(selectedStart.getFullYear(),selectedStart.getMonth(),0,12);}
      else{previousEnd=new Date(selectedStart);previousEnd.setDate(previousEnd.getDate()-1);previousStart=new Date(previousEnd);previousStart.setDate(previousStart.getDate()-selectedDays+1);}
      const previousStartKey=localDateKey(previousStart),previousEndKey=localDateKey(previousEnd);
      const currentMetrics=periodMetrics(dateKey,endDateKey),previousMetrics=periodMetrics(previousStartKey,previousEndKey);
      const comparisonLabel=isFullCalendarMonth?'к предыдущему календарному месяцу':'к предыдущему периоду такой же длины';
      const countComparison=(current,previous)=>{const diff=current-previous;const pct=previous?Math.round(diff/previous*100):current===0?'0':'—';return '<span class="comparison-delta '+(diff>0?'up':diff<0?'down':'flat')+'">'+(diff>0?'+':'')+diff+(pct==='—'?' ('+(current>0?'новые значения':'нет базы')+')':' ('+(pct>0?'+':'')+pct+'%)')+'</span>';};
      const percentagePointComparison=(current,previous)=>{const diff=Math.round((current-previous)*10)/10;return '<span class="comparison-delta '+(diff>0?'up':diff<0?'down':'flat')+'">'+(diff>0?'+':'')+diff+' п. п.</span>';};
      const weekBuckets=[];
      const startDate=new Date(dateKey+'T12:00:00');
      const finishDate=new Date(endDateKey+'T12:00:00');
      const calendarDays=Math.max(1,Math.round((finishDate-startDate)/86400000)+1);
      for(let cursor=new Date(startDate),week=1;cursor<=finishDate;week++){
        const from=new Date(cursor),to=new Date(cursor);
        to.setDate(to.getDate()+6);
        if(to>finishDate)to.setTime(finishDate.getTime());
        const fromKey=localDateKey(from),toKey=localDateKey(to);
        const inWeek=value=>reportDateMatches(value,fromKey,toKey);
        const createdCount=created.filter(o=>inWeek(o.createdAt)).length;
        const shippedCount=shippedOrders.filter(o=>inWeek(o.shippedAt||shippedEvents.find(x=>x.order.id===o.id)?.entry?.createdAt||o.updatedAt)).length;
        const pickupCount=pickupOrders.filter(o=>inWeek(pickupEvents.find(x=>x.order.id===o.id)?.entry?.createdAt||o.updatedAt)).length;
        const cancelledCount=cancelledOrders.filter(o=>inWeek(o.updatedAt)).length;
        weekBuckets.push({label:'Неделя '+week,range:fmtDate(from)+' — '+fmtDate(to),created:createdCount,shipped:shippedCount,pickup:pickupCount,cancelled:cancelledCount});
        cursor.setDate(cursor.getDate()+7);
      }
      const chartMax=Math.max(1,...weekBuckets.flatMap(w=>[w.created,w.shipped,w.pickup,w.cancelled]));
      const chartRows=weekBuckets.map(w=>'<div class="week-row"><div class="week-label"><b>'+esc(w.label)+'</b><small>'+esc(w.range)+'</small></div><div class="week-bars">'+[['Создано',w.created,'created'],['Отгружено',w.shipped,'shipped'],['Самовывоз',w.pickup,'pickup'],['Отменено',w.cancelled,'cancelled']].map(([label,value,kind])=>'<div class="bar-line"><span>'+esc(label)+'</span><div class="bar-track"><i class="bar-'+kind+'" style="width:'+Math.round(value/chartMax*100)+'%"></i></div><b>'+value+'</b></div>').join('')+'</div></div>').join('');
      const shippedQty=totalQty(shippedOrders);
      const pickupQty=totalQty(pickupOrders);
      const fulfilledOrders=shippedOrders.length+pickupOrders.length;
      const fulfilledQty=shippedQty+pickupQty;
      const buybackUnits=buybackOnStock.reduce((sum,item)=>sum+(Number(item.quantity)||0),0);
      const defectOrders=new Set(defects.map(x=>x.order.id)).size;
      const returnUnits=returns.reduce((sum,x)=>sum+(Array.isArray(x.record.items)?x.record.items.reduce((n,item)=>n+(Number(item.quantity)||0),0):0),0);
      const avg=(value,total=calendarDays)=>total?Math.round(value/total*10)/10:0;
      const pickupShare=fulfilledOrders?Math.round(pickupOrders.length/fulfilledOrders*100):0;
      const defectsPer100=shippedOrders.length?Math.round(defects.length/shippedOrders.length*1000)/10:0;
      const returnsPer100=fulfilledOrders?Math.round(returns.length/fulfilledOrders*1000)/10:0;
      const peakWeek=weekBuckets.reduce((best,w)=>!best||(w.shipped+w.pickup)>(best.shipped+best.pickup)?w:best,null);
      const peakCreatedWeek=weekBuckets.reduce((best,w)=>!best||w.created>best.created?w:best,null);
      const avgFulfilledPerWeek=weekBuckets.length?Math.round(fulfilledOrders/weekBuckets.length*10)/10:0;
      const problemShare=currentMetrics.involved?Math.round(currentMetrics.problemShare*10)/10:0;
      const previousProblemShare=previousMetrics.involved?Math.round(previousMetrics.problemShare*10)/10:0;
      sections.push('<section class="report-hero"><div class="eyebrow">WAREHOUSE · MONTHLY PERFORMANCE</div><h2>Итоги месяца</h2><p class="muted">Период: '+dateLabel+' · Сформирован: '+esc(fmtDateTime(new Date()))+'</p><div class="summary"><div class="kpi"><b>'+created.length+'</b>создано заказов</div><div class="kpi"><b>'+fulfilledOrders+'</b>выполнено заказов</div><div class="kpi"><b>'+shippedQty+'</b>деталей отгружено</div><div class="kpi"><b>'+pickupOrders.length+'</b>самовывозов</div><div class="kpi"><b>'+cancelledOrders.length+'</b>отменено</div><div class="kpi"><b>'+uniqueClients(shippedOrders)+'</b>клиентов с отгрузками</div></div></section>');
      sections.push('<h2>Отгрузки по клиентам</h2><p class="section-note">Количество уникальных заказов, отгруженных каждому клиенту за выбранный месяц.</p>'+reportTable(['Клиент','Отгружено заказов','Деталей отгружено'],shippedByClientRows));

      sections.push('<h2>Динамика по неделям</h2><p class="section-note">Количество событий по неделям месяца. Данные показаны в сравнительном виде; шкала общая для всех серий.</p><div class="chart-legend"><span><i class="legend-created"></i>Создано</span><span><i class="legend-shipped"></i>Отгружено</span><span><i class="legend-pickup"></i>Самовывоз</span><span><i class="legend-cancelled"></i>Отменено</span></div>'+chartRows);
      if(canViewBuybackReport)sections.push('<h2>Перекупной товар — статистика за период</h2><div class="summary"><div class="kpi"><b>'+buybackMonthlyCount('receivedInPeriod')+'</b>позиций поступило</div><div class="kpi"><b>'+buybackMonthlyUnits('receivedInPeriod')+'</b>единиц поступило</div><div class="kpi"><b>'+buybackMonthlyCount('soldInPeriod')+'</b>позиций продано / отгружено</div><div class="kpi"><b>'+buybackMonthlyUnits('soldInPeriod')+'</b>единиц продано / отгружено</div><div class="kpi"><b>'+buybackMonthlyUnits('stockedInPeriod')+'</b>единиц принято на склад</div><div class="kpi"><b>'+buybackMonthlyCount('cancelledInPeriod')+'</b>позиций отменено</div><div class="kpi"><b>'+buybackMonthlyCount('returnedInPeriod')+'</b>позиций возвращено</div><div class="kpi"><b>'+buybackOnStock.length+'</b>позиций на складе сейчас</div><div class="kpi"><b>'+buybackUnits+'</b>единиц на складе сейчас</div></div><p class="section-note">Статистика за выбранный период рассчитывается по датам поступления и закрытия, если они сохранены в записи. Остаток на складе — текущее состояние на момент формирования отчёта.</p>'+reportTable(['Артикул','Количество','Поставщик','События за период','Дата события'],buybackMonthlyRows));
      sections.push('<h2>Сравнение с предыдущим периодом</h2><p class="section-note">Сравнение '+esc(fmtDate(previousStart)+' — '+fmtDate(previousEnd))+' '+esc(comparisonLabel)+'.</p><div class="summary"><div class="kpi"><b>'+currentMetrics.created+'</b>создано заказов<br>'+countComparison(currentMetrics.created,previousMetrics.created)+'</div><div class="kpi"><b>'+currentMetrics.shipped+'</b>отгружено заказов<br>'+countComparison(currentMetrics.shipped,previousMetrics.shipped)+'</div><div class="kpi"><b>'+currentMetrics.pickup+'</b>самовывозов<br>'+countComparison(currentMetrics.pickup,previousMetrics.pickup)+'</div><div class="kpi"><b>'+currentMetrics.cancelled+'</b>отменено заказов<br>'+countComparison(currentMetrics.cancelled,previousMetrics.cancelled)+'</div></div>');


      sections.push('<div class="signatures"><div class="sign">Кладовщик: __________________________</div><div class="sign">Проверил: __________________________</div></div>');
    }else{
      sections.push('<h2>1. Сводка '+periodTitle+'</h2><div class="summary"><div class="kpi"><b>'+shippedOrders.length+'</b>отгруженных заказов</div><div class="kpi"><b>'+totalQty(shippedOrders)+'</b>деталей в отгруженных заказах</div><div class="kpi"><b>'+pickupOrders.length+'</b>самовывозов</div><div class="kpi"><b>'+created.length+'</b>заказов создано</div><div class="kpi"><b>'+uniqueClients(shippedOrders)+'</b>клиентов в отгрузках</div><div class="kpi"><b>'+transferredOrders.length+'</b>переносов за выбранный период</div><div class="kpi"><b>'+cancelledOrders.length+'</b>отмен за выбранный период</div><div class="kpi"><b>'+remaining.length+'</b>незакрытых заказов сейчас</div></div><p class="section-note">События определяются по записям истории заказа и сохранённым датам статусов. Если событие не записывалось отдельно, оно может не попасть в исторический счётчик.</p>');
      sections.push('<h2>2. Заказы, созданные '+dateLabel+'</h2>'+reportTable(['Номер заказа','Клиент','Текущий статус','Создан','Кол-во деталей'],createdRows));
      sections.push('<h2>3. Отгрузка заказов</h2><p><b>Заказов:</b> '+shippedOrders.length+' · <b>клиентов:</b> '+uniqueClients(shippedOrders)+' · <b>деталей:</b> '+totalQty(shippedOrders)+'</p>'+reportTable(['Номер заказа','Клиент','Кто отгрузил*','Время','Кол-во деталей'],shipmentRows)+'<p class="section-note">*Сотрудник указан по записи события, если она сохранилась; иначе используется последнее сохранённое имя обновившего заказ.</p>');
      sections.push('<h2>3а. Количество отгруженных заказов по клиентам</h2>'+reportTable(['Клиент','Отгружено заказов','Деталей отгружено'],shippedByClientRows));
      sections.push('<h2>4. Самовывоз — клиент забрал заказ</h2><p><b>Заказов:</b> '+pickupOrders.length+' · <b>клиентов:</b> '+uniqueClients(pickupOrders)+' · <b>деталей:</b> '+totalQty(pickupOrders)+'</p>'+reportTable(['Номер заказа','Клиент','Вид доставки','Время события'],pickupRows));
      sections.push('<h2>5. Заказы, перенесённые за выбранный период</h2>'+reportTable(['Номер заказа','Клиент','Время события','Запись / причина'],transferredRows));
      sections.push('<h2>6. Отменённые заказы</h2>'+reportTable(['Номер заказа','Клиент','Дата изменения','Причина отмены'],cancelledRows));
      sections.push('<h2>7. Незакрытые заказы на момент формирования отчёта</h2><p class="section-note">Это текущий остаток по базе на момент печати, а не исторический снимок на конец выбранного периода.</p>'+reportTable(['Номер заказа','Клиент','Текущий статус','Доставка','Кол-во деталей'],remainingRows));
      sections.push('<h2>8. Дефекты и возвраты за выбранный период</h2><div class="report-subsection"><h3>Дефекты</h3>'+reportTable(['Номер заказа','Клиент','Артикул','Описание / решение','Автор','Дата'],defectRows)+'</div><div class="report-subsection"><h3>Возвраты</h3>'+reportTable(['Номер заказа','Клиент','Детали','Причина','Автор'],returnRows)+'</div>');
      if(canViewBuybackReport)sections.push('<h2>9. Перекупной товар</h2><p><b>Всего позиций:</b> '+buybackRelevant.length+' · <b>на складе сейчас:</b> '+buybackOnStock.length+' · <b>единиц на складе:</b> '+buybackOnStock.reduce((sum,item)=>sum+(Number(item.quantity)||0),0)+'</p><p class="section-note">Показаны товары, оставшиеся на складе на момент печати, добавленные в выбранный день, а также проданные или отменённые за выбранный период. Старые отменённые и проданные записи не включаются.</p>'+reportTable(['Артикул','Количество','Поставщик','Статус','Дата поступления','Дней на складе','Дата события / добавления','Кто добавил'],buybackRows));
      sections.push('<h2>10. Проверка списка отгрузки</h2><p><b>Заказов в списке:</b> '+new Set(shippedForManifest.map(x=>x.order.id)).size+' · <b>позиций:</b> '+shippedForManifest.length+' · <b>проверено позиций:</b> '+checkedCount+' · <b>не проверено:</b> '+Math.max(0,shippedForManifest.length-checkedCount)+'</p><p class="section-note">Позиция считается проверенной по отметкам вкладки «Отгрузка» за выбранный период.</p>'+reportTable(['Номер заказа','Клиент','Артикул','Количество','Проверка'],shippedForManifest.map(x=>[esc(x.order.number||'—'),esc(x.order.client||'—'),esc(x.item.article||'—'),esc(x.item.quantity||1),esc(checked.has(x.key)?'Проверено':'Не проверено')])));
      sections.push('<div class="signatures"><div class="sign">Кладовщик: __________________________</div><div class="sign">Проверил: __________________________</div></div>');
  
    }
    const reportHtml='<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Отчёт склада '+dateLabel+'</title><style>html,body{background:#fff!important;color:#182230!important}body{font:12px Arial,sans-serif;margin:24px}body *{color:#182230}h1{font-size:23px;margin:0 0 5px}h2{font-size:16px;margin:24px 0 8px;border-bottom:1px solid #bbb;padding-bottom:5px}.report-hero{border-bottom:2px solid #23344d;padding-bottom:8px;margin-bottom:20px}.eyebrow{font-size:10px;letter-spacing:2px;color:#64748b;font-weight:bold;margin-bottom:8px}.chart-legend{display:flex;flex-wrap:wrap;gap:14px;margin:12px 0;font-size:10px}.chart-legend span{display:inline-flex;align-items:center;gap:5px}.chart-legend i{display:inline-block;width:10px;height:10px;border-radius:2px}.legend-created,.bar-created{background:#4776a8}.legend-shipped,.bar-shipped{background:#25856b}.legend-pickup,.bar-pickup{background:#d49b36}.legend-cancelled,.bar-cancelled{background:#b85a5a}.week-row{display:grid;grid-template-columns:130px 1fr;gap:12px;border-bottom:1px solid #e1e6ec;padding:10px 0;break-inside:avoid}.week-label small{display:block;color:#687386;margin-top:4px}.week-bars{display:grid;gap:6px}.bar-line,.status-row{display:grid;grid-template-columns:78px 1fr 28px;align-items:center;gap:8px;font-size:10px}.bar-track{height:9px;background:#edf0f4;border-radius:5px;overflow:hidden}.bar-track i{display:block;height:100%;border-radius:5px}.bar-status{background:#64748b}.status-breakdown{display:grid;gap:9px}.status-row{grid-template-columns:minmax(130px,220px) 1fr 28px;padding:3px 0}@media(max-width:600px){.summary{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi{min-width:0;overflow-wrap:anywhere}.week-row{grid-template-columns:1fr}.status-row{grid-template-columns:110px 1fr 24px}}h3{font-size:13px;margin:14px 0 6px;break-after:avoid;page-break-after:avoid}.report-subsection{break-inside:avoid;page-break-inside:avoid}.muted,.empty{color:#5e6876}.summary{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:16px 0}.kpi{border:1px solid #cbd1d8;padding:9px}.kpi b{display:block;font-size:20px;margin-bottom:4px}.table-wrap{width:100%;overflow:visible}table{width:100%;border-collapse:collapse;margin:8px 0 16px;font-size:10px}th,td{border:1px solid #cbd1d8;padding:5px 6px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#f0f2f5}.signatures{display:grid;grid-template-columns:1fr 1fr;gap:50px;margin-top:40px}.sign{border-top:1px solid #333;padding-top:7px}.section-note{font-size:10px;color:#555}.empty{padding:10px 0}@page{size:auto;margin:12mm}@media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important}html,body{width:auto!important;max-width:none!important;margin:0!important;padding:0!important;background:#fff!important;color:#182230!important;font-size:10pt}.no-print{display:none!important}.summary{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:6px!important}.kpi{break-inside:avoid;page-break-inside:avoid;background:#fff!important;border:1px solid #9ca3af!important}.week-row{display:grid!important;grid-template-columns:130px minmax(0,1fr)!important;gap:10px!important;break-inside:avoid;page-break-inside:avoid}.week-bars{display:grid!important;grid-template-columns:minmax(0,1fr)!important}.bar-line,.status-row{display:grid!important;grid-template-columns:78px minmax(0,1fr) 28px!important;break-inside:avoid;page-break-inside:avoid}.status-row{grid-template-columns:minmax(130px,220px) minmax(0,1fr) 28px!important}.bar-track{background:#edf0f4!important;border:1px solid #d6dbe1!important}.bar-created,.legend-created{background:#4776a8!important}.bar-shipped,.legend-shipped{background:#25856b!important}.bar-pickup,.legend-pickup{background:#d49b36!important}.bar-cancelled,.legend-cancelled{background:#b85a5a!important}.bar-status{background:#64748b!important}.report-subsection,.status-breakdown,.chart-legend,.signatures{break-inside:avoid;page-break-inside:avoid}tr{break-inside:avoid;page-break-inside:avoid}h2,h3{break-after:avoid;page-break-after:avoid}h2{margin-top:16px}table{width:100%!important;table-layout:auto} .table-wrap{overflow:visible!important} .muted,.empty,.section-note,.week-label small{color:#4b5563!important}}@media screen{body{max-width:1100px;margin:28px auto}.no-print{position:sticky;top:0;background:#fff;padding:10px 0;border-bottom:1px solid #ddd;margin-bottom:14px}.no-print button{padding:9px 15px;cursor:pointer}}</style></head><body><div class="no-print"><button onclick="window.print()">Печать</button> <button onclick="window.close()">Закрыть</button></div><h1>'+(periodIsMonth?'Месячный отчёт склада':'Дневной отчёт склада')+'</h1><p><b>Дата:</b> '+dateLabel+'</p><p class="muted">Сформирован: '+esc(fmtDateTime(new Date()))+' · Warehouse Orders</p>'+sections.join('')+'</body></html>';
    win.document.open();win.document.write(reportHtml);win.document.close();
    setTimeout(()=>{try{win.focus();win.print();}catch(err){console.warn('Не удалось открыть печать автоматически',err);}},450);
  }catch(err){
    console.error('Не удалось сформировать дневной отчёт',err);
    win.document.open();win.document.write('<!doctype html><meta charset="utf-8"><p>Не удалось сформировать отчёт. Закройте окно и повторите попытку.</p>');win.document.close();
    toast('Не удалось сформировать отчёт.');
  }
}

function shipmentOrderDateKey(o){return getShipmentOrderDateKey(o,localDateKey);}
function printDriverSheet(orders,dateLabel){
  const android=isAndroidWarehouse(),html=driverSheetHtml(orders,dateLabel,esc,!android);
  if(android){
    if(typeof window.AndroidWarehouse?.printDriverSheet==='function')window.AndroidWarehouse.printDriverSheet(html);
    else toast('Для печати обновите приложение Android или откройте склад в браузере.');
    return;
  }
  const printWindow=window.open('','_blank');
  if(!printWindow){toast('Разрешите всплывающие окна для печати.');return;}
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}
function printDriverDay(dateKey){
  if(!dateKey){toast('Выберите день для печати.');return;}
  const orders=driverOrdersForDate(state.orders,dateKey,localDateKey(new Date()),localDateKey);
  if(!orders.length){toast('На выбранный день нет заказов для листа водителя.');return;}
  printDriverSheet(orders,fmtDate(new Date(dateKey+'T12:00:00')));
}
function shipmentItemsForDate(dateKey,categoryFilter=''){
  return buildShipmentItemsForDate(state.orders,dateKey,categoryFilter,normalizeArticles,shipmentPartType,localDateKey);
}
async function showAuditLog(){
  try{
    let auditRows=[],cursor=null,hasMore=true,loading=false;
    const deletedNumberById=new Map();
    const controls='<div class="history-controls"><label class="search-box"><span>⌕</span><input id="auditSearch" type="search" placeholder="Сотрудник, заказ или действие"></label><select id="auditActionFilter"><option value="">Все действия</option></select><select id="auditRoleFilter"><option value="">Все роли</option></select><input id="auditDateFilter" type="date" aria-label="С даты" title="С даты"><input type="date" id="auditDateTo" aria-label="По дату" title="По дату"></div><small id="auditCount" role="status"></small><div id="auditList" class="timeline"></div><div class="history-load-more-wrap"><button type="button" id="auditLoadMore" class="small-button primary-soft">Загрузить ещё</button> <button type="button" class="small-button" id="auditLoadAll">Загрузить всю историю</button></div>';
    showModal('История действий по сайту',controls,[button('Закрыть','close')],'АУДИТ СИСТЕМЫ');
    const root=$('auditList');
    const paint=()=>{
      if($('auditList')!==root)return;
      const ordersById=new Map(state.orders.map(order=>[order.id,order]));
      const actionSelect=$('auditActionFilter'),roleSelect=$('auditRoleFilter');
      const selectedAction=actionSelect?.value||'',selectedRole=roleSelect?.value||'';
      if(actionSelect){const values=[...new Set(auditRows.map(a=>String(a.action||'Действие')))].sort((a,b)=>a.localeCompare(b,'ru'));actionSelect.innerHTML='<option value="">Все действия</option>'+values.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');actionSelect.value=selectedAction;}
      if(roleSelect){const values=[...new Set(auditRows.map(a=>String(roles[a.actorRole]||a.actorRole||'Сотрудник')))].sort((a,b)=>a.localeCompare(b,'ru'));roleSelect.innerHTML='<option value="">Все роли</option>'+values.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');roleSelect.value=selectedRole;}
      const q=String($('auditSearch')?.value||'').toLocaleLowerCase('ru'),action=$('auditActionFilter')?.value||'',role=$('auditRoleFilter')?.value||'',date=$('auditDateFilter')?.value||'';
      const filtered=auditRows.filter(a=>{
        const order=ordersById.get(a.orderId);
        const hay=normalizeSearch([orderDataText(a,searchDate),roles[a.actorRole],order?.number,order?.client,
          orderDeliveryLabels[order?.deliveryType],deletedNumberById.get(a.orderId)].filter(Boolean).join(' '));
        if(q&&!matchesSearch(hay,q))return false;
        if(action&&String(a.action||'Действие')!==action)return false;
        if(role&&(roles[a.actorRole]||a.actorRole||'Сотрудник')!==role)return false;
        const day=localDateKey(a.createdAt),to=$('auditDateTo').value;
        if((date&&day<date)||(to&&day>to))return false;
        return true;
      });
      $('auditCount').textContent='Найдено: '+filtered.length+' · загружено записей: '+auditRows.length+(hasMore?' · есть более ранние записи':'');
      $('auditLoadAll').hidden=!hasMore;$('auditLoadAll').disabled=loading;
      const list=$('auditList');if(!list)return;
      list.innerHTML=filtered.length?filtered.map(a=>{
        const raw=String(a.action||'Действие'),lower=raw.toLocaleLowerCase('ru');
        const tone=lower.includes('удал')||lower.includes('отмен')||lower.includes('дефект')?'red':lower.includes('статус')||lower.includes('одобр')?'blue':lower.includes('добав')||lower.includes('созда')?'green':lower.includes('отгруз')||lower.includes('провер')?'violet':'neutral';
        const linkedOrder=ordersById.get(a.orderId);
        const fromDetails=String(a.details||'').match(/заказ(?:а)?\s*№\s*([^·,;\n]+)/i);
        const visibleOrderNumber=a.orderNumber||linkedOrder?.number||deletedNumberById.get(String(a.orderId||''))||fromDetails?.[1]?.trim()||'';
        return '<article class="history-entry history-'+tone+'"><div class="history-entry-bar"></div><div class="timeline-top"><span><b>'+esc(a.actorName||'Сотрудник')+'</b> · '+fmtDateTime(a.createdAt)+'</span><span class="timeline-type">'+esc(roles[a.actorRole]||a.actorRole||'Действие')+'</span></div>'+(a.orderId?'<div class="timeline-article">Заказ №: '+esc(visibleOrderNumber||a.orderId)+'</div>':'')+'<div class="timeline-text"><b>'+esc(raw)+'</b>'+(a.details?'<br>'+esc(a.details):'')+'</div></article>';
      }).join(''):'<div class="danger-note">По выбранным фильтрам записей нет.</div>';
      const more=$('auditLoadMore');if(more){more.hidden=!hasMore;more.disabled=loading;more.textContent=loading?'Загрузка…':'Загрузить ещё';}
    };
    ['auditSearch','auditActionFilter','auditRoleFilter','auditDateFilter','auditDateTo'].forEach(id=>$(id)?.addEventListener('input',paint));
    ['auditActionFilter','auditRoleFilter','auditDateFilter','auditDateTo'].forEach(id=>$(id)?.addEventListener('change',paint));
    const loadNextPage=async()=>{
      if(loading||!hasMore)return;loading=true;paint();
      try{
        const pageQuery=query(collection(db,'auditLog'),orderBy('createdAt','desc'),...(cursor?[startAfter(cursor)]:[]),limit(100));
        const snap=await getDocs(pageQuery);cursor=snap.docs.at(-1)||cursor;hasMore=snap.docs.length===100;
        const page=snap.docs.map(d=>({id:d.id,...d.data()}));auditRows.push(...page);
        const deletedIds=[...new Set(page.map(a=>a.orderId).filter(id=>id&&!state.orders.some(o=>o.id===id)&&!deletedNumberById.has(id)))];
        const archiveSnaps=await Promise.all(deletedIds.map(id=>getDoc(doc(db,'deletedOrders',id)).catch(()=>null)));
        archiveSnaps.forEach(s=>{if(s?.exists()&&s.data().number!=null)deletedNumberById.set(s.id,String(s.data().number));});
        return true;
      }catch(err){console.error('Не удалось загрузить страницу истории',err);toast('Не удалось загрузить следующую страницу истории.');}
      finally{loading=false;paint();}
    };
    $('auditLoadMore')?.addEventListener('click',loadNextPage);
    $('auditLoadAll').addEventListener('click',async()=>{
      while($('auditList')===root&&hasMore&&await loadNextPage()){}
    });
    paint();
    await loadNextPage();
  }catch(err){console.error(err);toast('Не удалось загрузить общую историю действий.');}
}
function shiftShipmentDate(dateKey,days){
  const date=new Date(String(dateKey||localDateKey(new Date()))+'T12:00:00');
  date.setDate(date.getDate()+Number(days||0));
  return localDateKey(date);
}
async function openShipmentDayOffset(days){
  const current=$('shipmentDate')?.value||localDateKey(new Date());
  await openShipmentManifest(shiftShipmentDate(current,days));
}
async function toggleShipmentItemChecked(dateKey,orderId,article){
  if(!(canManageUsers||state.role==='warehouse'||isManagerRole())){toast('Нет доступа к проверке деталей.');return;}
  const articleKey=String(article||'').trim().toUpperCase();
  const orderKey=String(orderId||'').trim();
  if(!articleKey||!orderKey)return;
  try{
    const ref=doc(db,'shipmentDays',dateKey);
    const nextChecked=await runTransaction(db,async transaction=>{
    const snap=await transaction.get(ref);
    const data=snap.exists()?snap.data():{};
    let checked=new Set(Array.isArray(data.checkedOrderArticles)?data.checkedOrderArticles.map(String):[]);
    if(!Array.isArray(data.checkedOrderArticles)){
      const legacy=new Set(Array.isArray(data.checkedArticles)?data.checkedArticles.map(x=>String(x).trim().toUpperCase()):[]);
      for(const order of state.orders.filter(o=>['Отгружен кладовщиком','Отгружен менеджером'].includes(o.status)&&shipmentOrderDateKey(o)===dateKey)){
        for(const item of normalizeArticles(order.articles||[])){
          if(legacy.has(String(item.article||'').trim().toUpperCase()))checked.add(String(order.id)+'::'+String(item.article||'').trim().toUpperCase());
        }
      }
    }
    const key=orderKey+'::'+articleKey;
    const nextChecked=!checked.has(key);
    if(nextChecked)checked.add(key);else checked.delete(key);
    transaction.set(ref,{date:dateKey,checkedOrderArticles:[...checked]},{merge:true});
    return nextChecked;
    });
    await writeAudit(nextChecked?'Проверена позиция на отгрузке':'Снята проверка позиции на отгрузке','Дата: '+dateKey+'; заказ: '+orderKey+'; артикул: '+articleKey);
    openShipmentManifest(dateKey,'',$('shipmentSearch')?.value||'',nextChecked?orderKey:'');
  }catch(err){
    console.error('Не удалось сохранить отметку проверки отгрузки',err);
    toast('Не удалось сохранить отметку проверки.');
  }
}
let shipmentSearchDebounce=null;
const shipmentUncheckedViews=new Map();
async function openShipmentManifest(dateKey=localDateKey(new Date()),categoryFilter='',searchQuery='',autoCollapsedOrderId=''){if(!await ensureFullOrderHistory()){toast('Не удалось загрузить историю отгрузок.');return;}
  const expandedOrderIds=new Set([...document.querySelectorAll('.shipment-order-card[open]')].map(el=>el.dataset.orderId).filter(Boolean));
  if($('shipmentUncheckedOnly')&&$('shipmentDate')?.value===dateKey)shipmentUncheckedViews.set(dateKey,$('shipmentUncheckedOnly').checked);
  const uncheckedOnly=shipmentUncheckedViews.get(dateKey)===true;
  await loadShipmentCategoryMap();
  let confirmation=null;
  try{const snap=await getDoc(doc(db,'shipmentDays',dateKey));if(snap.exists())confirmation=snap.data();}catch(err){console.warn(err);toast('Не удалось загрузить отметки проверки. Повторите открытие вкладки после восстановления связи.');return;}
  // The same document also contains the checked-article state; reuse this read.
  const dayData=confirmation||{};
  const checkedOrderArticles=new Set(Array.isArray(dayData.checkedOrderArticles)?dayData.checkedOrderArticles.map(String):[]);
  const legacyCheckedArticles=new Set(Array.isArray(dayData.checkedArticles)?dayData.checkedArticles.map(x=>String(x).trim().toUpperCase()):[]);
  const query=String(searchQuery||'').trim().toLocaleLowerCase('ru');
  const shippedOrders=state.orders.filter(o=>['Отгружен кладовщиком','Отгружен менеджером'].includes(o.status)&&shipmentOrderDateKey(o)===dateKey).map(o=>{
    const removedIndexes=new Set((o.entries||[]).filter(e=>e.kind==='defect'&&e.decision==='Удалена из заказа').map(e=>Number.isInteger(e.articleIndex)?e.articleIndex:-1));
    const articles=normalizeArticles(o.articles||[]).filter((item,index)=>{
      if(removedIndexes.has(index))return false;
      if(removedIndexes.has(-1)&&(o.entries||[]).some(e=>e.kind==='defect'&&e.decision==='Удалена из заказа'&&e.article===item.article))return false;
      return true;
    }).map(item=>{
      const article=String(item.article||'').trim().toUpperCase();
      const key=String(o.id)+'::'+article;
      return {...item,articleKey:article,checked:checkedOrderArticles.has(key)||( !Array.isArray(dayData.checkedOrderArticles)&&legacyCheckedArticles.has(article))};
    });
    const isChecked=articles.length>0&&articles.every(item=>item.checked);
    const clientMatch=(String(o.client||'')+' '+String(o.number||'')).toLocaleLowerCase('ru').includes(query);
    const matchingArticles=query?articles.filter(item=>(String(item.article||'')+' '+shipmentPartType(item.article)).toLocaleLowerCase('ru').includes(query)):articles;
    return {...o,shipmentArticles:articles,visibleArticles:(!query||clientMatch)?articles:matchingArticles,isShipmentChecked:isChecked,clientMatch};
  }).filter(o=>o.shipmentArticles.length);
  shippedOrders.sort((a,b)=>(a.isShipmentChecked===b.isShipmentChecked?0:a.isShipmentChecked?1:-1)||String(a.number||'').localeCompare(String(b.number||''),'ru',{numeric:true,sensitivity:'base'})||String(a.client||'').localeCompare(String(b.client||''),'ru',{sensitivity:'base'}));
  const visibleOrders=shippedOrders.filter(order=>(!query||order.clientMatch||order.visibleArticles.length)&&(!uncheckedOnly||!order.isShipmentChecked));
  const totalPositions=shippedOrders.reduce((n,order)=>n+order.shipmentArticles.length,0),checkedPositions=shippedOrders.reduce((n,order)=>n+order.shipmentArticles.filter(item=>item.checked).length,0);
  const visibleItems=visibleOrders.reduce((sum,o)=>sum+o.visibleArticles.length,0);
  const checkedCount=shippedOrders.filter(o=>o.isShipmentChecked).length;
  let html='<div class="shipment-day-picker"><button type="button" class="shipment-day-nav" data-action="shipment-day-prev" aria-label="Предыдущий день">‹</button><div class="shipment-day-current"><label for="shipmentDate">День отгрузки</label><input id="shipmentDate" type="date" value="'+esc(dateKey)+'"></div><button type="button" class="shipment-day-nav" data-action="shipment-day-next" aria-label="Следующий день">›</button></div><div class="shipment-day-quick"><button type="button" class="small-button primary-soft" data-action="shipment-day-today">Сегодня</button><button type="button" class="small-button" data-action="shipment-day-prev">← Предыдущий</button><button type="button" class="small-button" data-action="shipment-day-next">Следующий →</button></div>';
  html+=button('Лист водителя за день · А4','print-driver-day','primary-button shipment-driver-print');
  html+='<div class="shipment-search-wrap"><label for="shipmentSearch">Поиск по отгрузке</label><input id="shipmentSearch" type="search" value="'+esc(searchQuery||'')+'" placeholder="Клиент, номер заказа, артикул или название детали" autocomplete="off"></div>';
  const orderCount=new Set(visibleOrders.map(o=>o.id)).size,itemCount=visibleOrders.reduce((sum,o)=>sum+o.visibleArticles.reduce((s,item)=>s+(Number(item.quantity)||1),0),0);
  html+='<div class="shipment-check-progress" role="status"><b>Проверено '+checkedPositions+' из '+totalPositions+' позиций</b><progress max="'+Math.max(1,totalPositions)+'" value="'+checkedPositions+'" aria-label="Прогресс проверки позиций"></progress><span>Осталось '+(totalPositions-checkedPositions)+' · полностью проверено заказов '+checkedCount+' из '+shippedOrders.length+'</span></div><label class="shipment-unchecked-filter"><input id="shipmentUncheckedOnly" type="checkbox" '+(uncheckedOnly?'checked':'')+'> Только непроверенные заказы</label>';
  html+='<p class="stat-modal-hint">Заказов: <b>'+orderCount+'</b> · позиций: <b>'+visibleItems+'</b> · проверено заказов: <b>'+checkedCount+'</b></p>';
  if(visibleOrders.length){
    html+='<div class="shipment-order-list">';
    for(const order of visibleOrders){
      const orderQuantity=order.shipmentArticles.reduce((sum,item)=>sum+(Number(item.quantity)||1),0);
      const orderClass=order.isShipmentChecked?' shipment-order-complete':' shipment-order-pending';
      const keepExpanded=expandedOrderIds.has(String(order.id))&&!(order.isShipmentChecked&&String(order.id)===String(autoCollapsedOrderId));
      html+='<details data-order-id="'+esc(order.id)+'" class="shipment-order-card'+orderClass+'"'+(keepExpanded?' open':'')+'><summary class="shipment-order-header"><div><strong class="shipment-client-name">'+esc(order.client||'Клиент не указан')+'</strong><span>Заказ № '+esc(order.number||'—')+' · '+esc(order.status)+'</span></div><span class="shipment-order-count">'+orderQuantity+' шт.</span></summary><div class="shipment-order-articles"><p class="field-hint">Проверено '+order.shipmentArticles.filter(item=>item.checked).length+' из '+order.shipmentArticles.length+' позиций'+((order.articles||[]).length>order.shipmentArticles.length?' · исключено из отгрузки '+((order.articles||[]).length-order.shipmentArticles.length):'')+'</p>';
      for(const item of order.visibleArticles){
        const checkControl=(canManageUsers||state.role==='warehouse'||isManagerRole())
          ? '<button type="button" class="small-button '+(item.checked?'good':'primary-soft')+'" data-action="toggle-shipment-checked:'+dateKey+'|'+encodeURIComponent(order.id)+'|'+encodeURIComponent(item.article)+'">'+(item.checked?'✓ Проверено':'Проверить')+'</button>'
          : '<span class="article-collected-state">'+(item.checked?'✓ Проверено':'Не проверено')+'</span>';
        html+='<div class="manifest-row"><span><b>'+esc(item.article)+'</b><small>'+esc(shipmentPartType(item.article))+'</small></span><span class="shipment-order-article-actions"><strong>'+(Number(item.quantity)||1)+' шт.</strong>'+checkControl+'</span></div>';
      }
      html+='</div></details>';
    }
    html+='</div>';
  }
  if(!visibleOrders.length)html+='<div class="danger-note">'+(uncheckedOnly&&shippedOrders.length?'Все подходящие заказы проверены. Снимите фильтр, чтобы увидеть их.':query?'По вашему поиску ничего не найдено.':'На этот день нет отгруженных заказов.')+'</div>';
  if(confirmation?.confirmed){
    html+='<div class="danger-note">✓ Список подтверждён: '+esc(confirmation.confirmedByName||'Сотрудник')+' · '+fmtDateTime(confirmation.confirmedAt)+'</div>';
    if(canManageUsers||state.role==='warehouse')html+=button('↶ Снять подтверждение','revoke-shipment:'+dateKey,'small-button danger');
  }else if(confirmation?.revokedAt){
    html+='<div class="danger-note shipment-revoked">↶ Подтверждение снято: '+esc(confirmation.revokedByName||'Сотрудник')+' · '+fmtDateTime(confirmation.revokedAt)+'</div>';
    if(canManageUsers||state.role==='warehouse'||isManagerRole())html+=button('✓ Подтвердить список снова','confirm-shipment:'+dateKey,'small-button good');
  }else if(canManageUsers||state.role==='warehouse'||isManagerRole())html+=button('✓ Подтвердить список на отгрузку','confirm-shipment:'+dateKey,'small-button good');
  else html+='<div class="field-hint">Нет доступа к подтверждению списка.</div>';
  showModal('Список деталей на отгрузку',html,[button('Показать день','shipment-date','small-button primary-soft'),button('Закрыть','close')],'ОТГРУЗКА ПО ДНЯМ');
  modal.dataset.shipmentVersion=JSON.stringify(shipmentConfirmationVersion(dayData));
  $('shipmentUncheckedOnly')?.addEventListener('change',event=>{shipmentUncheckedViews.set(dateKey,event.target.checked);void openShipmentManifest(dateKey,'',$('shipmentSearch')?.value||'');});
  $('shipmentSearch')?.addEventListener('input',e=>{
    const value=e.target.value;
    const pos=e.target.selectionStart;
    clearTimeout(shipmentSearchDebounce);
    shipmentSearchDebounce=setTimeout(()=>{
      openShipmentManifest(dateKey,'',value).then(()=>{
        const input=$('shipmentSearch');
        if(input){input.focus();input.setSelectionRange(pos,pos);}
      });
    },180);
  });
}
function shipmentConfirmationVersion(data={}){return {confirmed:data.confirmed===true,confirmedAt:data.confirmedAt||'',revokedAt:data.revokedAt||''};}
async function saveShipmentConfirmation(dateKey,confirmed){
 const allowed=confirmed?(canManageUsers||state.role==='warehouse'||isManagerRole()):(canManageUsers||state.role==='warehouse');
 if(!allowed||!signedInUser){toast('Недостаточно прав для изменения подтверждения.');return;}
 const items=shipmentItemsForDate(dateKey);if(confirmed&&!items.length){toast('На выбранный день нет деталей на отгрузку.');return;}
 const feedback=startModalSave((confirmed?'confirm-shipment:':'revoke-shipment:')+dateKey);if(!feedback)return;
 const expected=modal.dataset.shipmentVersion,now=isoNow();
 try{
  await runTransaction(db,async transaction=>{
   const ref=doc(db,'shipmentDays',dateKey),snap=await transaction.get(ref),current=snap.exists()?snap.data():{};
   if(expected&&JSON.stringify(shipmentConfirmationVersion(current))!==expected)throw new Error('Подтверждение уже изменил другой сотрудник. Откройте день заново.');
   transaction.set(ref,confirmed?{date:dateKey,confirmed:true,confirmedBy:signedInUser.uid,confirmedByName:profileName||roles[state.role],confirmedAt:now,orderCount:new Set(items.flatMap(item=>item.orders)).size,itemCount:items.reduce((n,item)=>n+item.quantity,0),revokedBy:'',revokedByName:'',revokedAt:''}:{confirmed:false,revokedBy:signedInUser.uid,revokedByName:profileName||roles[state.role],revokedAt:now},{merge:true});
  });
  feedback.success();void writeAudit(confirmed?'Подтверждён список на отгрузку':'Снято подтверждение списка на отгрузку','Дата: '+dateKey);toast(confirmed?'Список подтверждён.':'Подтверждение снято.');
  if(feedback.isCurrent())void openShipmentManifest(dateKey,'',$('shipmentSearch')?.value||'');
 }catch(error){feedback.fail(error);toast(error.message||'Не удалось сохранить подтверждение.');}
 finally{feedback.finish();}
}
async function confirmShipmentManifest(dateKey){await saveShipmentConfirmation(dateKey,true);}
async function revokeShipmentManifest(dateKey){await saveShipmentConfirmation(dateKey,false);}
async function refreshPushRegistrationStatus(){
  const status=$('pushRegistrationStatus');
  if(!status||!signedInUser)return;
  const uid=signedInUser.uid;
  const nativeAndroid=isAndroidWarehouse()||!!window.AndroidWarehouse;
  const permission=typeof Notification==='undefined'?'unsupported':Notification.permission;
  if(window.warehouseDesktop?.isDesktopApp){
    status.textContent='Уведомления Windows обрабатываются приложением автоматически.';
    status.dataset.state='ready';
    return;
  }
  try{
    const installationId=localStorage.getItem('ampPushInstallationId')||'';
    const snapshot=await getDocs(collection(db,'users',uid,'pushTokens'));
    if(!status.isConnected||signedInUser?.uid!==uid)return;
    const current=snapshot.docs.map(docSnap=>({id:docSnap.id,...docSnap.data()}))
      .filter(item=>installationId&&item.installationId===installationId&&(nativeAndroid?item.appId==='warehouse_orders_android':item.appId==='warehouse_orders'))
      .sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')))[0];
    if(current){
      const platform=current.platform==='android'?'Android':'браузере';
      const registrations=snapshot.docs.length;
      status.textContent='Push-токен зарегистрирован · '+platform+' · обновлён '+fmtDateTime(current.updatedAt)+' · всего регистраций аккаунта: '+registrations+(navigator.onLine===false?' · нет сети':'');
      status.dataset.state='ready';
    }else if(nativeAndroid){
      const disabled=localStorage.getItem('warehouse_native_push_disabled_'+signedInUser.uid)==='1';
      status.textContent=disabled?'Уведомления отключены на этом устройстве.':'Нативный Android-токен не зарегистрирован. Нажмите «Включить уведомления» и проверьте разрешения приложения в Android.';
      status.dataset.state=disabled?'blocked':'pending';
    }else if(permission==='denied'){
      status.textContent='Push отключён в настройках разрешений браузера. Разрешите уведомления для этого сайта.';
      status.dataset.state='blocked';
    }else if(permission==='unsupported'){
      status.textContent='Этот браузер не поддерживает push-уведомления.';
      status.dataset.state='blocked';
    }else if(permission==='granted'){
      status.textContent='Разрешение есть, но токен этого устройства не найден. Нажмите «Включить уведомления», чтобы зарегистрировать его.';
      status.dataset.state='pending';
    }else{
      status.textContent='Push-токен пока не зарегистрирован на этом устройстве.';
      status.dataset.state='pending';
    }
  }catch(err){
    console.warn('Не удалось проверить регистрацию push-устройства',err);
    status.textContent='Не удалось проверить регистрацию. Проверьте соединение и откройте центр уведомлений снова.';
    status.dataset.state='error';
  }
}
let refreshNotificationCenter=null;
function chatNoticeButton(notice,className='small-button'){
 if(notice.groupMessageId)return '<button type="button" class="'+esc(className)+'" data-open-chat="1" data-group-message="'+esc(notice.groupMessageId)+'">К сообщению в общем чате</button>';
 if(!notice?.directChatThreadId||!notice?.authorId)return '';
 return '<button type="button" class="'+esc(className)+'" data-open-direct-chat-thread="'+esc(notice.directChatThreadId)+'" data-open-direct-chat-peer="'+esc(notice.authorId)+'" data-open-direct-chat-message="'+esc(notice.directMessageId||'')+'">'+(notice.directMessageId?'К сообщению':'Открыть личный чат')+'</button>';
}
function orderBatchDetails(notice){
 const actions=Array.isArray(notice?.batchEvents)?notice.batchEvents:[];
 if(actions.length<2)return '';
 return '<details class="notification-history"><summary>Все действия ('+actions.length+')</summary>'+actions.map(item=>'<div><p>'+esc(item.body||'Изменение')+'</p>'+(item.entryId&&notice.orderId?'<button type="button" class="small-button" data-open="'+esc(notice.orderId)+'" data-entry-id="'+esc(item.entryId)+'">К записи</button>':'')+'</div>').join('')+'</details>';
}
function showNotifications(){
  const render=()=>{
    const q=String($('notificationSearch')?.value||'').toLocaleLowerCase('ru');
    const cat=$('notificationFilter')?.value||'';
    const groups=groupNotifications(state.notices,{search:q,category:cat==='unread'?'':cat,unreadOnly:cat==='unread',toDateKey:localDateKey});
    const rows=Object.entries(NOTIFICATION_SECTIONS).map(([section,label])=>{
      const sectionGroups=groups.filter(group=>group.section===section);
      if(!sectionGroups.length)return '';
      const count=sectionGroups.reduce((sum,group)=>sum+group.unreadCount,0);
      return '<section class="notification-section" data-section="'+section+'"><h3>'+esc(label)+(count?' · '+count+' новых':'')+'</h3>'+sectionGroups.map(group=>{
      const entries=group.entries,n=group.latest,ids=entries.map(item=>item.id),unreadCount=group.unreadCount;
      const tone=group.section==='direct'?'violet':notificationTone(n);
      const badge='<span class="notification-kind">'+esc(n.directChatThreadId?'Личное сообщение':NOTIFICATION_CATEGORIES[group.category]||'Уведомление')+'</span>';
      const history=entries.length>1?'<details class="notification-history"><summary>Показать все события ('+entries.length+')</summary>'+entries.map(item=>'<div><b>'+esc(item.title||'Уведомление')+'</b>'+(item.entryId&&item.orderId?'<button type="button" class="small-button" data-open="'+esc(item.orderId)+'" data-entry-id="'+esc(item.entryId)+'">К записи</button>':'')+chatNoticeButton(item)+'<p>'+esc(item.message||item.body||'Новое событие')+'</p>'+orderBatchDetails(item)+'<small>'+fmtDateTime(item.createdAt||item.at)+'</small></div>').join('')+'</details>':'';
      const openButton=n.groupMessageId||n.directChatThreadId&&n.authorId?chatNoticeButton(n,'small-button primary-soft'):n.orderId?'<button type="button" class="small-button primary-soft" data-open="'+esc(n.orderId)+'" data-entry-id="'+esc(n.entryId||'')+'">'+(n.entryId?'К записи в заказе':'Открыть заказ')+'</button>':n.target==='chat'?'<button type="button" class="small-button primary-soft" data-open-chat="1">Открыть чат</button>':'';
      return '<article class="notification-entry notification-'+tone+' '+(unreadCount?'unread':'')+'" data-notice-id="'+esc(n.id)+'" data-notice-ids="'+esc(ids.join(','))+'"><span class="notification-dot"></span><div>'+badge+'<b>'+esc(n.title||'Уведомление')+'</b><p>'+esc(n.message||n.body||'Новое событие')+'</p>'+orderBatchDetails(n)+'<small>'+fmtDateTime(n.createdAt||n.at)+'</small>'+(entries.length>1?'<span class="notification-group-count">'+entries.length+' событий · '+(unreadCount?unreadCount+' новых':'прочитано')+'</span>':'')+history+'</div><div class="notification-group-actions">'+openButton+(unreadCount?'<button type="button" class="small-button" data-read-notices>Прочитано</button>':'')+'</div></article>';
      }).join('')+'</section>';
    }).join('');
    const listEl=$('notificationList');if(listEl)listEl.innerHTML=rows||'<div class="danger-note">Уведомлений по фильтрам нет.</div>';
    const unreadSummary=$('notificationUnreadCount');if(unreadSummary)unreadSummary.textContent=String(state.notices.filter(n=>!n.read).length);
    const groupSummary=$('notificationGroupCount');if(groupSummary)groupSummary.textContent=String(groups.length);
  };
  const unread=state.notices.filter(n=>!n.read).length;
  const pushGranted=typeof Notification!=='undefined'&&Notification.permission==='granted';
  const pushControls='<div class="push-device-controls"><div><b>Системные push-уведомления</b><small>'+((isAndroidWarehouse()||window.AndroidWarehouse)?'Нативные уведомления Android':(pushGranted?'Разрешены в браузере':'Можно включить на этом устройстве'))+'</small></div><div class="push-device-buttons"><button type="button" class="small-button good" data-action="enable-notifications">🔔 Включить уведомления</button><button type="button" class="small-button danger" data-action="disable-notifications">🔕 Отключить уведомления</button></div></div><div class="push-registration-status" id="pushRegistrationStatus" role="status">Проверяем регистрацию на этом устройстве…</div>'+'<button type="button" class="notification-setting '+(state.extraPhoneNotifications?'enabled':'disabled')+'" style="width:100%;margin:0 0 12px;text-align:left" data-action="toggle-extra-phone-notifications"><b>📱 Дополнительные уведомления на все устройства</b><small>'+(state.extraPhoneNotifications?'Включены — уведомления от других сотрудников приходят на все зарегистрированные устройства. Ваши действия не уведомляют вас.':'Выключены — уведомления заказов приходят на последнее активное устройство. Сообщения чатов приходят на все зарегистрированные устройства независимо от этой настройки.')+'</small></button><p class="field-hint">Доставка на устройства независимая: открытый браузер на ПК не должен мешать уведомлениям на телефоне. На телефоне должны быть разрешены уведомления и зарегистрирован push-токен.</p>';
  const body='<details class="notification-preferences"><summary>Настройки уведомлений и устройств</summary>'+pushControls+'<h3 class="notification-settings-title">Персональные настройки · каждое действие отдельно</h3><div class="notification-settings-grid">'+NOTIFICATION_CATEGORY_KEYS.map(k=>'<button type="button" class="notification-setting '+(state.notificationSettings[k]?'enabled':'disabled')+'" data-action="toggle-notification:'+k+'"><b>'+esc(NOTIFICATION_CATEGORIES[k])+'</b><small>'+(state.notificationSettings[k]?'Включены':'Выключены')+'</small></button>').join('')+'</div></details><div class="notification-toolbar"><label class="search-box"><span>⌕</span><input id="notificationSearch" type="search" placeholder="Поиск уведомлений"></label><select id="notificationFilter"><option value="">Все категории</option><option value="unread">Непрочитанные</option><option value="direct">Личные сообщения</option>'+NOTIFICATION_CATEGORY_KEYS.map(k=>'<option value="'+k+'">'+esc(NOTIFICATION_CATEGORIES[k])+'</option>').join('')+'</select></div><div class="notification-summary"><span><b id="notificationUnreadCount">'+unread+'</b> непрочитанных</span><span><b id="notificationGroupCount">0</b> групп</span></div><div id="notificationList" class="notification-list"></div>';
  showModal('Уведомления',body,[button('Прочитать всё','mark-notifications-read','small-button good'),button('Закрыть','close')],'ЦЕНТР УВЕДОМЛЕНИЙ');
  $('notificationSearch')?.addEventListener('input',render);$('notificationFilter')?.addEventListener('change',render);render();
  void refreshPushRegistrationStatus();
  refreshNotificationCenter=()=>{if($('notificationList')&&$('modalTitle')?.textContent==='Уведомления')render();};
}
function profileMenu(){
  const themeAction=button(document.body.classList.contains('dark-theme')?'☀️ Светлая тема':'🌙 Тёмная тема','toggle-theme','small-button primary-soft');
  const indicatorAction=button(chatUnreadIndicatorMode()==='bell'?'🔔 Индикатор чата: колокольчик':'🟡 Индикатор чата: жёлтая точка','toggle-chat-indicator','small-button primary-soft');
  const adminAction=canManageUsers?button('Учётные записи сотрудников','open-staff','small-button primary-soft'):'';
  const historyAction=canManageUsers?button('История удалённых заказов','deleted-orders','small-button'):'';
  const appUpdateAction=isAndroidWarehouse()?button('↻ Проверить обновление приложения','check-app-update','small-button primary-soft'):'';
  const hasPassword=signedInUser?.providerData.some(p=>p.providerId==='password');
  showModal('Учётная запись','<p style="font-size:13px;color:#52635a;margin:0 0 6px"><b>'+esc(profileName)+'</b><br>'+esc(signedInUser?.email||'')+' · '+esc(roles[state.role])+(canManageUsers?' · администратор':'')+'</p><p class="field-hint">Индикатор непрочитанных сообщений общего чата</p>',[button('Фото профиля','edit-avatar','small-button primary-soft'),themeAction,indicatorAction,appUpdateAction,adminAction,historyAction,...(!hasPassword?[button('Задать пароль для входа','set-login-password','small-button')]:[button('Сменить пароль','change-password','small-button')]),button('Выйти','sign-out','small-button danger'),button('Закрыть','close')],'ПРОФИЛЬ СОТРУДНИКА');
}
function avatarFallback(){return String(profileName||'Сотрудник').trim().split(/\s+/).slice(0,2).map(part=>part[0]||'').join('').toLocaleUpperCase('ru')||'?'}
function showAvatarEditor(){
 selectedAvatarFile=null;
 if(avatarPreviewUrl){URL.revokeObjectURL(avatarPreviewUrl);avatarPreviewUrl=''}
 const preview=profileAvatarUrl?'<img src="'+esc(profileAvatarUrl)+'" alt="Текущий аватар">':'<span>'+esc(avatarFallback())+'</span>';
 showModal('Фото профиля','<div class="profile-avatar-editor"><div class="profile-avatar-preview" id="avatarPreview">'+preview+'</div><label class="secondary-button profile-avatar-picker">Выбрать фото<input id="avatarFile" type="file" accept="image/*" hidden></label><span class="field-hint">Фото будет обрезано по центру и уменьшено до размера аватара.</span></div>',[button('Назад','back-profile'),...(profileAvatarUrl?[button('Убрать фото','remove-avatar','small-button danger')]:[]),button('Сохранить фото','save-avatar','primary-button')],'НАСТРОЙКИ ПРОФИЛЯ');
 $('avatarFile')?.addEventListener('change',event=>{const file=event.target.files?.[0];if(!file)return;selectedAvatarFile=file;if(avatarPreviewUrl)URL.revokeObjectURL(avatarPreviewUrl);avatarPreviewUrl=URL.createObjectURL(file);$('avatarPreview').innerHTML='<img src="'+esc(avatarPreviewUrl)+'" alt="Предпросмотр аватара">';});
}
async function prepareAvatarImage(file){
 if(!file||!String(file.type||'').startsWith('image/'))throw new Error('Выберите файл изображения.');
 if(file.size>15*1024*1024)throw new Error('Исходное фото больше 15 МБ. Выберите файл поменьше.');
 let bitmap;
 try{bitmap=await createImageBitmap(file)}catch{throw new Error('Не удалось открыть это фото. Выберите JPG, PNG или WebP.');}
 try{
  const scale=Math.min(1,512/Math.max(bitmap.width,bitmap.height)),width=Math.max(1,Math.round(bitmap.width*scale)),height=Math.max(1,Math.round(bitmap.height*scale));
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d',{alpha:false});if(!context)throw new Error('Не удалось обработать фото.');
  context.fillStyle='#ffffff';context.fillRect(0,0,width,height);context.drawImage(bitmap,0,0,width,height);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('Не удалось подготовить фото.')),'image/jpeg',.86));
  if(blob.size>3*1024*1024)throw new Error('Не удалось уменьшить фото до допустимого размера.');
  return blob;
 }finally{bitmap.close?.()}
}
async function persistAvatarUrl(url){
 if(!signedInUser)throw new Error('Сначала войдите в приложение.');
 const displayName=String(profileName||roles[state.role]||'Сотрудник').slice(0,100),roleLabel=String(roles[state.role]||'Сотрудник').slice(0,60);
 const batch=writeBatch(db);batch.update(doc(db,'users',signedInUser.uid),{avatarUrl:url});batch.set(doc(db,'staffDirectory',signedInUser.uid),{displayName,role:state.role,roleLabel,active:true,avatarUrl:url});await batch.commit();
 profileAvatarUrl=url;
 try{const key='warehouse_orders_profile_'+signedInUser.uid,profile=JSON.parse(localStorage.getItem(key)||'{}');localStorage.setItem(key,JSON.stringify({...profile,avatarUrl:url}));}catch{}
 const person={...(staffDirectory.get(signedInUser.uid)||{}),uid:signedInUser.uid,displayName,role:state.role,roleLabel,active:true,avatarUrl:url};staffDirectory.set(signedInUser.uid,person);renderStaffPanel();render();
}
async function saveAvatar(){
 if(!signedInUser)return;
 const file=selectedAvatarFile;if(!file){toast('Сначала выберите фото.');return;}
 const saveButton=document.querySelector('[data-action="save-avatar"]');if(saveButton){saveButton.disabled=true;saveButton.textContent='Сохраняем…';}
 try{const blob=await prepareAvatarImage(file),path=storageRef(storage,'avatars/'+signedInUser.uid+'/profile.jpg');await uploadBytes(path,blob,{contentType:'image/jpeg'});const url=await getDownloadURL(path);await persistAvatarUrl(url);if(avatarPreviewUrl){URL.revokeObjectURL(avatarPreviewUrl);avatarPreviewUrl='';}closeModal();toast('Фото профиля обновлено.');}
 catch(error){console.error('Не удалось сохранить фото профиля',error);toast(error?.code==='storage/unauthorized'||error?.code==='permission-denied'?'Нет доступа для сохранения фото профиля.':'Не удалось сохранить фото: '+(error?.message||'проверьте подключение.'));}
 finally{if(saveButton){saveButton.disabled=false;saveButton.textContent='Сохранить фото';}}
}
async function removeAvatar(){
 if(!signedInUser)return;
 try{await persistAvatarUrl('');await deleteObject(storageRef(storage,'avatars/'+signedInUser.uid+'/profile.jpg')).catch(()=>{});closeModal();toast('Фото профиля удалено.');}
 catch(error){console.error('Не удалось удалить фото профиля',error);toast('Не удалось убрать фото. Проверьте подключение и права доступа.');}
}
function setLoginPassword(){showModal('Задать пароль для входа',`<p class="field-hint">Это подключит вход по почте и паролю к этой учётной записи. Текущий вход Google продолжит работать.</p><div class="field"><label for="linkPassword">Новый пароль *</label><input id="linkPassword" type="password" minlength="6" autocomplete="new-password" required></div>`,[button('Назад','back-profile'),button('Задать пароль','save-login-password','primary-button')],'БЕЗОПАСНОСТЬ')}
async function saveLoginPassword(){const password=$('linkPassword').value;if(password.length<6){toast('Пароль должен содержать минимум 6 символов.');return}try{await linkWithCredential(signedInUser,EmailAuthProvider.credential(signedInUser.email,password));toast('Вход по почте и паролю подключён.');profileMenu()}catch(err){console.error('Не удалось подключить пароль',err);toast(err.code==='auth/credential-already-in-use'?'Эта почта уже связана с другой учётной записью.':'Не удалось задать пароль. Выйдите и войдите через Google заново.') }}
function changePassword(){showModal('Сменить пароль',`<form id="changePasswordForm"><div class="field"><label for="currentPassword">Текущий пароль *</label><input id="currentPassword" type="password" autocomplete="current-password" required></div><div class="field"><label for="newPassword">Новый пароль *</label><input id="newPassword" type="password" minlength="6" autocomplete="new-password" required><span class="field-hint">Не менее 6 символов.</span></div><div class="field"><label for="confirmPassword">Повторите новый пароль *</label><input id="confirmPassword" type="password" minlength="6" autocomplete="new-password" required></div></form>`,[button('Назад','back-profile'),button('Сохранить пароль','save-password','primary-button')],'БЕЗОПАСНОСТЬ')}
async function savePassword(){const current=$('currentPassword').value,next=$('newPassword').value,confirm=$('confirmPassword').value;if(!signedInUser.providerData.some(p=>p.providerId==='password')){toast('Сначала задайте пароль для входа в меню профиля.');return}if(next.length<6){toast('Новый пароль должен содержать минимум 6 символов.');return}if(next!==confirm){toast('Новые пароли не совпадают.');return}try{await reauthenticateWithCredential(signedInUser,EmailAuthProvider.credential(signedInUser.email,current));await updatePassword(signedInUser,next);closeModal();toast('Пароль успешно изменён.')}catch(err){console.error('Не удалось сменить пароль',err);toast(err.code==='auth/invalid-credential'||err.code==='auth/wrong-password'?'Текущий пароль указан неверно.':err.code==='auth/weak-password'?'Пароль слишком простой.':err.code==='auth/requires-recent-login'?'Войдите заново и повторите смену пароля.':'Не удалось сменить пароль. Проверьте текущий пароль и соединение.')}}
async function showStaff(){if(!canManageUsers)return;try{const snap=await getDocs(collection(db,'users'));const people=snap.docs.map(d=>({uid:d.id,...d.data()})).sort((a,b)=>String(a.displayName||'').localeCompare(String(b.displayName||''),'ru'));const rows=people.map(p=>`<div class="notice-item"><b>${esc(p.displayName||'Без имени')}</b><small>${esc(p.email||'')} · ${esc(roles[p.role]||'роль не задана')} · ${p.active?'Активен':'Отключён'}${p.admin?' · Администратор':''}</small>${p.uid!==signedInUser.uid?`<div class="staff-actions"><select id="staff-role-${esc(p.uid)}" aria-label="Роль сотрудника ${esc(p.displayName||p.email||'')}"><option value="warehouse" ${p.role==='warehouse'?'selected':''}>Кладовщик</option><option value="manager" ${p.role==='manager'?'selected':''}>Менеджер</option><option value="chief_accountant" ${p.role==='chief_accountant'?'selected':''}>Главный бухгалтер</option><option value="accountant" ${p.role==='accountant'?'selected':''}>Бухгалтер</option><option value="director" ${p.role==='director'?'selected':''}>Директор</option></select><button class="small-button primary-soft" data-action="save-role:${esc(p.uid)}">Сохранить роль</button><button class="small-button" data-action="reset-staff-password:${esc(p.uid)}">Сбросить пароль</button><button class="small-button ${p.active?'danger':'good'}" data-action="toggle-user:${esc(p.uid)}:${p.active?'off':'on'}">${p.active?'Отключить':'Включить'}</button></div>`:''}</div>`).join('');showModal('Учётные записи сотрудников',`<div class="notice-list">${rows||'<div class="danger-note">Пока нет сотрудников.</div>'}</div>`,[button('Назад','back-profile'),button('＋ Добавить сотрудника','new-staff','primary-button')],'АДМИНИСТРИРОВАНИЕ') }catch(err){console.error(err);toast('Не удалось загрузить список сотрудников.')}}
function newStaff(){if(!canManageUsers)return;const rolesOptions=`<option value="warehouse">Кладовщик</option><option value="manager">Менеджер</option><option value="chief_accountant">Главный бухгалтер</option><option value="accountant">Бухгалтер</option><option value="director">Директор</option>`;showModal('Добавить сотрудника',`<form id="staffForm"><div class="field"><label for="staffName">Имя сотрудника *</label><input id="staffName" required autocomplete="off"></div><div class="field"><label for="staffEmail">Почта *</label><input id="staffEmail" type="email" required autocomplete="email"></div><div class="field"><label for="staffPassword">Пароль *</label><input id="staffPassword" type="password" minlength="6" autocomplete="new-password" required><span class="field-hint">Минимум 6 символов. Сотрудник сможет сменить пароль после входа.</span></div><div class="field"><label for="staffRole">Роль</label><select id="staffRole">${rolesOptions}</select></div></form>`,[button('Назад','open-staff'),button('Добавить сотрудника','create-staff','primary-button')],'НОВЫЙ СОТРУДНИК')}
async function createStaff(){const displayName=$('staffName').value.trim(),email=$('staffEmail').value.trim().toLowerCase(),password=$('staffPassword').value,role=$('staffRole').value;if(!displayName||!email||!password){toast('Заполните имя, почту и пароль.');return}if(password.length<6){toast('Пароль должен содержать минимум 6 символов.');return}if(!canManageUsers){toast('У вас нет прав назначить эту роль.');return}let createdUser=null;try{const result=await createUserWithEmailAndPassword(staffAuth,email,password);createdUser=result.user;await setDoc(doc(db,'users',createdUser.uid),{displayName,email,role,active:true,admin:role==='director'});toast('Сотрудник добавлен. Можно войти с указанными почтой и паролем.');showStaff()}catch(err){console.error('Не удалось добавить сотрудника',err);toast(createdUser?'Аккаунт создан, но профиль не сохранился. Проверьте правила Firestore и удалите аккаунт в Firebase Console.':err.code==='auth/email-already-in-use'?'Эта почта уже зарегистрирована. Удалите старый аккаунт в Firebase Console → Authentication → Users.':err.code==='auth/weak-password'?'Пароль слишком простой. Используйте не менее 6 символов.':`Не удалось добавить сотрудника: ${err.code||err.message||'ошибка'}`)}finally{if(staffAuth.currentUser)await signOut(staffAuth).catch(()=>{})}}
function backProfile(){closeModal();profileMenu()}
const staffPasswordResetsInFlight=new Set();
function clearStaffTemporaryPassword(closeDialog=false){
 const field=$('staffTemporaryPassword');if(!field)return;
 field.value='';
 if(closeDialog&&!modal.hidden){
  orderReturnModalSnapshot=null;
  closeModal(true);
 }
}
async function resetStaffPassword(uid){
 if(!canManageUsers||!signedInUser||uid===signedInUser.uid||staffPasswordResetsInFlight.has(uid))return;
 if(!confirm('Сгенерировать сотруднику новый случайный пароль? Прежний пароль перестанет работать.'))return;
 const actor=signedInUser;
 const control=[...document.querySelectorAll('[data-action]')].find(node=>node.dataset.action==='reset-staff-password:'+uid);
 staffPasswordResetsInFlight.add(uid);if(control)control.disabled=true;
 try{
  const token=await actor.getIdToken(true);
  const request=async body=>{
   const response=await fetch('https://europe-west1-sklad-18f38.cloudfunctions.net/setStaffTemporaryPassword',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(body),cache:'no-store'});
   const result=await response.json().catch(()=>({}));
   return {response,result};
  };
  // An old deployment rejects this harmless probe because it has no uid.
  // Never trigger its former shared-password reset as a fallback.
  const capability=await request({action:'capabilities'});
  if(!capability.response.ok||capability.result.passwordMode!=='random-v1')throw new Error('Сначала обновите серверную функцию сброса пароля. Пароль сотрудника не изменён.');
  if(signedInUser?.uid!==actor.uid||!canManageUsers)return;
  const {response,result}=await request({uid,passwordMode:'random-v1'});
  if(signedInUser?.uid!==actor.uid||!canManageUsers)return;
  if(!response.ok)throw new Error(result.error||'HTTP '+response.status);
  if(typeof result.temporaryPassword!=='string'||result.temporaryPassword.length<20)throw new Error('Сервер не вернул новый пароль. Обновите серверную функцию перед повторным сбросом.');
  showModal('Новый пароль сотрудника','<p>Передайте пароль сотруднику лично. После входа попросите его открыть профиль и сменить пароль.</p><div class="field"><label for="staffTemporaryPassword">Случайный пароль</label><input id="staffTemporaryPassword" type="text" readonly autocomplete="off" spellcheck="false"></div><p class="field-hint">Пароль показан только в этом окне. Срок действия и обязательная смена автоматически не устанавливаются.</p><button type="button" id="copyStaffTemporaryPassword" class="small-button primary-soft">Скопировать пароль</button><p id="staffPasswordCopyStatus" class="field-hint" role="status"></p>',[button('К сотрудникам','open-staff'),button('Закрыть','close')],'ДОСТУП СОТРУДНИКА');
  const passwordInput=$('staffTemporaryPassword');passwordInput.value=result.temporaryPassword;
  $('copyStaffTemporaryPassword').addEventListener('click',async()=>{
   const status=$('staffPasswordCopyStatus');
   try{await navigator.clipboard.writeText(passwordInput.value);if(status?.isConnected)status.textContent='Пароль скопирован.';}
   catch{if(passwordInput.isConnected){passwordInput.focus();passwordInput.select();}if(status?.isConnected)status.textContent='Скопируйте выделенный пароль вручную.';}
  });
 }catch(error){toast('Не удалось установить пароль: '+(error.message||'ошибка функции Firebase'));}
 finally{staffPasswordResetsInFlight.delete(uid);if(control?.isConnected)control.disabled=false;}
}

async function toggleStaff(uid,active){if(!canManageUsers||uid===signedInUser.uid)return;try{await updateDoc(doc(db,'users',uid),{active});toast(active?'Доступ сотрудника включён.':'Доступ сотрудника отключён.');showStaff()}catch(err){console.error(err);toast('Не удалось изменить доступ сотрудника.')}}
async function changeStaffRole(uid){if(!canManageUsers||uid===signedInUser.uid)return;const role=$(`staff-role-${uid}`)?.value;if(!roles[role])return;try{await updateDoc(doc(db,'users',uid),{role});toast(`Роль изменена: ${roles[role]}.`);showStaff()}catch(err){console.error(err);toast('Не удалось изменить роль. Проверьте права администратора и правила Firestore.')}}
function backDetail(){if(selectedId)openOrder(selectedId,{fromForm:true});}
document.addEventListener('change',e=>{
  if(e.target?.id==='clientsExcelInput'){
    const file=e.target.files?.[0];if(file)importClientsExcel(file);
    e.target.value='';
  }
  if(e.target?.id==='productsExcelInput'){
    const file=e.target.files?.[0];if(file)importProductsExcel(file);
    e.target.value='';
  }
});
document.addEventListener('input',e=>{
  if(e.target?.id==='entryText'){entryMentionSuggestions();renderEntryMentionSelections();}
  if(['clientName','editClientName'].includes(e.target?.id)){
    const selected=clients.find(c=>c.id===e.target.dataset.clientId);
    if(selected&&String(selected.name||'').trim()!==e.target.value.trim())delete e.target.dataset.clientId;
    if(!selected)delete e.target.dataset.clientId;
  }
  if(e.target?.id==='clientName')clientNameSuggestions('clientName','clientNameSuggestions');
  if(e.target?.id==='editClientName')clientNameSuggestions('editClientName','editClientNameSuggestions');
  if(e.target?.classList?.contains('order-article-input'))showArticleSuggestions(e.target);
});
document.addEventListener('focusin',e=>{
  if(e.target?.id==='clientName')clientNameSuggestions('clientName','clientNameSuggestions');
  if(e.target?.id==='editClientName')clientNameSuggestions('editClientName','editClientNameSuggestions');
  if(e.target?.classList?.contains('order-article-input'))showArticleSuggestions(e.target);
});

document.addEventListener('keyup',e=>{
  if(e.target?.id==='entryText'){entryMentionSuggestions();renderEntryMentionSelections();}
  if(e.target?.id==='clientName')clientNameSuggestions('clientName','clientNameSuggestions');
  if(e.target?.id==='editClientName')clientNameSuggestions('editClientName','editClientNameSuggestions');
  if(e.target?.classList?.contains('order-article-input'))showArticleSuggestions(e.target);
});
document.addEventListener('focusout',e=>{
  if(['clientName','editClientName'].includes(e.target?.id)){
    const id=e.target.id==='clientName'?'clientNameSuggestions':'editClientNameSuggestions';
    setTimeout(()=>{const list=$(id);if(list&&!list.contains(document.activeElement))list.hidden=true;},120);
  }
});

document.addEventListener('click',e=>{
  const reviewButton=e.target.closest('[data-review-id]');
  if(reviewButton){
   if(!reviewButton.disabled&&reviewButton.dataset.reviewId)openDefectReview(reviewButton.dataset.reviewId);
   return;
  }
  const decisions=modal.querySelector('.damage-options[open]');
  if(decisions&&!decisions.contains(e.target))decisions.open=false;
  const openMenu=$('orderCardManagement');
  if(openMenu?.open&&!openMenu.contains(e.target))openMenu.open=false;
  for(const menu of $('modalBody').querySelectorAll('.order-article-menu[open]'))if(!menu.contains(e.target))menu.open=false;
  const directSend=e.target.closest('[data-action="send-direct-chat"]');
  if(directSend){e.preventDefault();$('directChatForm')?.requestSubmit();return;}
  const productSuggestion=e.target.closest('[data-product-article]');
  if(productSuggestion){e.preventDefault();chooseArticleSuggestion(productSuggestion);return;}
  const noticeCard=e.target.closest('[data-notice-id]');
  if(noticeCard){
    if(!e.target.closest('[data-read-notices], [data-open], [data-open-chat], [data-open-direct-chat-thread]'))return;
    const noticeIds=(noticeCard.dataset.noticeIds||noticeCard.dataset.noticeId||'').split(',').filter(Boolean);
    const sourceId=e.target.closest('[data-group-message]')?.dataset.groupMessage;
    const notices=state.notices.filter(n=>noticeIds.includes(n.id)&&(!sourceId||n.groupMessageId===sourceId));
    const openButton=e.target.closest('[data-open]');
    const openChatButton=e.target.closest('[data-open-chat]');
    const openDirectChatButton=e.target.closest('[data-open-direct-chat-thread]');
    if(notices.some(n=>!n.read))markNotificationItemsRead(notices).then(result=>{
      const summary=$('notificationUnreadCount');
      if(summary)summary.textContent=String(state.notices.filter(n=>!n.read).length);
      if(noticeCard.isConnected){const grouped=state.notices.filter(n=>noticeIds.includes(n.id));const remaining=grouped.filter(n=>!n.read).length;noticeCard.classList.toggle('unread',remaining>0);noticeCard.setAttribute('aria-label',remaining?'Отметить уведомления прочитанными':'Прочитанные уведомления');const badge=noticeCard.querySelector('.notification-group-count');if(badge)badge.textContent=grouped.length+' событий · '+(remaining?remaining+' новых':'прочитано');}
    });
    if(openDirectChatButton){e.preventDefault();closeModal();void openDirectChatByIds(openDirectChatButton.dataset.openDirectChatThread,openDirectChatButton.dataset.openDirectChatPeer,openDirectChatButton.dataset.openDirectChatMessage||'');}
    else if(openButton){e.preventDefault();openOrderAtEntry(openButton.dataset.open,openButton.dataset.entryId||'');}
    else if(openChatButton){e.preventDefault();openChat(openChatButton.dataset.groupMessage||'');}
    return;
  }
  const statCard=e.target.closest('[data-stat-key]');
  if(statCard){e.preventDefault();openStatOrders(statCard.dataset.statKey||'');return;}
  const clientSuggestion=e.target.closest('.client-suggestion[data-client-suggestion]');
  if(clientSuggestion){
    e.preventDefault();
    const id=clientSuggestion.dataset.clientSuggestion||'';
    const isEdit=!!clientSuggestion.closest('#editOrderInfoForm');
    chooseClientSuggestion(isEdit?'editClientName':'clientName',isEdit?'editClientNameSuggestions':'clientNameSuggestions',id);
    return;
  }
  const orderClientSuggestion=e.target.closest('[data-order-client-suggestion]');
  if(orderClientSuggestion){
    e.preventDefault();
    const clientId=orderClientSuggestion.dataset.orderClientSuggestion||'';
    const isEdit=!!orderClientSuggestion.closest('#editOrderInfoForm');
    chooseOrderClientSuggestion(isEdit?'editClientName':'clientName',isEdit?'editClientNameSuggestions':'clientNameSuggestions',clientId);
    return;
  }
  const entryMention=e.target.closest('[data-entry-mention]');
  if(entryMention){e.preventDefault();insertEntryMention(entryMention.dataset.entryMention||'',entryMention.dataset.entryMentionId||'');return;}
  const removeEntryMention=e.target.closest('[data-remove-entry-mention]');if(removeEntryMention){e.preventDefault();const id=removeEntryMention.dataset.removeEntryMention;if(modal)modal.dataset.entryMentionSelections=JSON.stringify(readEntryMentionSelections().filter(item=>item.id!==id));renderEntryMentionSelections();$('entryText')?.focus();return;}
  const mention=e.target.closest('[data-chat-mention]');
  if(mention){e.preventDefault();insertChatMention(mention.dataset.chatMention||'');return;}
  const like=e.target.closest('[data-action^="toggle-chat-like:"]');
  if(like){e.preventDefault();toggleChatLike(like.dataset.action.split(':').slice(1).join(':'));return;}
  const readers=e.target.closest('[data-action^="chat-readers:"]');
  if(readers){e.preventDefault();showChatReaders(readers.dataset.action.split(':').slice(1).join(':'));return;}
  const urgentAck=e.target.closest('[data-action^="ack-urgent-chat:"]');
  if(urgentAck){e.preventDefault();acknowledgeUrgentChatMessage(urgentAck.dataset.action.split(':').slice(1).join(':'));return;}
  const edit=e.target.closest('[data-action^="edit-chat:"]');
  if(edit){e.preventDefault();editChatMessage(edit.dataset.action.split(':').slice(1).join(':'));return;}
  const copy=e.target.closest('[data-action^="copy-chat:"]');
  if(copy){e.preventDefault();copyChatMessage(copy.dataset.action.split(':').slice(1).join(':'));return;}
  const share=e.target.closest('[data-action^="share-chat:"]');
  if(share){e.preventDefault();shareChatMessage(share.dataset.action.split(':').slice(1).join(':'));return;}
  const copyPhoto=e.target.closest('[data-copy-photo]');
  if(copyPhoto){e.preventDefault();e.stopPropagation();copyPhotoToClipboard(copyPhoto.dataset.copyPhoto,copyPhoto.dataset.copyContext||'Фото из заказа');return;}
  const sharePhoto=e.target.closest('[data-share-photo]'),shareGroup=e.target.closest('[data-share-photo-group]');
  if(sharePhoto||shareGroup){e.preventDefault();e.stopPropagation();try{photoSharing.open(shareGroup?JSON.parse(shareGroup.dataset.sharePhotoGroup):sharePhoto.dataset.sharePhoto);}catch(error){toast('Не удалось подготовить фотографии.');}return;}
  const photoGroup=e.target.closest('[data-photo-group]');
  if(photoGroup){e.preventDefault();e.stopPropagation();try{copyPhotoGroup(JSON.parse(photoGroup.dataset.photoGroup||'[]'),photoGroup.dataset.photoGroupContext||'Фото дефекта')}catch(err){console.error('Некорректный список фотографий дефекта',err);toast('Не удалось прочитать список фотографий.')}return;}
  const viberPhoto=e.target.closest('[data-viber-photo]');
  if(viberPhoto){e.preventDefault();e.stopPropagation();sharePhotoViaViber(viberPhoto.dataset.viberPhoto,viberPhoto.dataset.viberContext||'Фото из заказа');return;}
  const viber=e.target.closest('[data-action^="viber-chat:"]');
  if(viber){e.preventDefault();shareChatMessageViaViber(viber.dataset.action.split(':').slice(1).join(':'));return;}
const notice=e.target.closest('[data-open-notification]');if(notice){const id=notice.dataset.openNotification,target=notice.dataset.notificationTarget;if(target==='chat'){closeModal();openChat();}else if(id)openOrder(id);return}const open=e.target.closest('[data-open]');if(open){e.preventDefault();openOrder(open.dataset.open,{tab:open.classList.contains('row-open-comments')?'orderCardActions':null});return}const nav=e.target.closest('.nav-item');if(nav){if(nav.dataset.action==='returns'){closeSidebar(true);history.replaceState({},'',location.pathname+location.search);showReturns();return;}if(nav.dataset.action==='clients'){closeSidebar(true);openClientsDirectory();return;}if(nav.dataset.action==='products'){closeSidebar(true);openPhotoLibrary();return;}if(nav.dataset.filter){activeFilter=nav.dataset.filter;render();closeSidebar();return;}}if(e.target===$('sidebarBackdrop')){closeSidebar();return}if(e.target===$('imageViewer')||e.target===$('closeImageViewer')){closeImageViewer();return}const defectArticle=e.target.closest('[data-defect-article]');if(defectArticle&&!e.target.closest('[data-action],[data-photo],.order-article-menu')){const o=state.orders.find(x=>x.id===selectedId);const idx=Number(defectArticle.dataset.defectArticle);const pending=(o?.entries||[]).find(x=>x.kind==='defect'&&!x.decision&&(Number.isInteger(x.articleIndex)?x.articleIndex===idx:x.article===o?.articles?.[idx]?.article));if(pending){openDefectReview(pending.id);return;}}
const defectPhotos=e.target.closest('[data-defect-photos]');
if(defectPhotos){const o=state.orders.find(x=>x.id===selectedId),entry=o?.entries.find(x=>x.id===defectPhotos.dataset.defectPhotos);if(entry?.photos?.length){showModal('Фотографии дефекта','<div class="defect-work-photo-grid">'+entry.photos.map((p,n)=>'<img '+orderPreviewSource(p)+' loading="lazy" decoding="async" alt="Фото дефекта '+(n+1)+'" data-photo="'+esc(p)+'">').join('')+'</div>',[button('Назад к заказу','back-detail')],'ФОТО ДЕФЕКТА');}return;}
const clientCardLink=e.target.closest('[data-open-client-card]');if(clientCardLink){e.preventDefault();openClientCardByName(clientCardLink.dataset.openClientCard||'',clientCardLink.dataset.openClientId||'',selectedId);return;}const act=e.target.closest('[data-action]')?.dataset.action;if(act){if(act==='close')closeModal();else if(act==='choose-order-client-record'){const option=e.target.closest('[data-client-record-id]');chooseOrderClientRecord(option?.dataset.clientRecordId||'',option?.dataset.orderId||'');}else if(act==='send-chat')sendChatMessage();else if(act==='test-push-notification')sendTestPushNotification();else if(act==='tests')openAdminTests();else if(act.startsWith('run-admin-test:'))runAdminTest(act.slice('run-admin-test:'.length),e.target.closest('[data-action]'));else if(act==='create-order')saveOrder();else if(act==='add-order-article'){const rows=$('orderArticlesRows');if(rows)rows.insertAdjacentHTML('beforeend',articleRowHtml());}else if(act==='remove-order-article'){e.target.closest('.order-article-row')?.remove();}else if(act==='new-client'){openClientForm();}else if(act.startsWith('edit-client:')){openClientForm(act.slice(12));}else if(act.startsWith('delete-client:')){deleteClient(act.slice(14));}else if(act.startsWith('save-client:')){saveClient(act.slice(12));}else if(act==='import-clients'){$('clientsExcelInput')?.click();}else if(act==='import-products'){$('productsExcelInput')?.click();}else if(act==='clients'){openClientsDirectory();}else if(act==='products'){openPhotoLibrary();}else if(act==='photo-collage'){openPhotoCollageTool();}else if(act.startsWith('collect-no-photo:')){toggleArticleCollected(Number(act.slice('collect-no-photo:'.length)),'none');}else if(act.startsWith('collect-add:')){toggleArticleCollected(Number(act.slice('collect-add:'.length)),'append');}else if(act.startsWith('collect-gallery:')){toggleArticleCollected(Number(act.slice('collect-gallery:'.length)),'gallery');}else if(act.startsWith('toggle-collected:')){toggleArticleCollected(Number(act.slice(17)));}else if(act==='open-edit-menu')openEditMenu();else if(act==='edit-articles')editArticles();else if(act==='edit-order-info')editOrderInfo();else if(act==='open-warehouse-actions')openOrderActionCategory('warehouse');else if(act==='open-manager-actions')openOrderActionCategory('manager');else if(act==='save-order-info')saveOrderInfo();else if(act==='save-articles')saveArticles();else if(act==='add-comment')addComment();else if(act.startsWith('reply-entry:'))replyToEntry(act.slice('reply-entry:'.length));else if(act==='add-defect')addDefect();else if(act.startsWith('add-defect:'))addDefect(Number(act.slice('add-defect:'.length)));else if(act==='add-defect-draft')addDefectDraft();else if(act==='remove-defect-draft'){if(!entrySending){const row=e.target.closest('[data-defect-draft]');if(!row||row.parentElement.childElementCount===1)return;const next=row.nextElementSibling||row.previousElementSibling;row.remove();focusDefectDraft(next);if(activeEntryDraft)activeEntryDraft.changed=true;persistOpenEntryDraft();}}else if(act==='open-return')openReturnForm();else if(act==='save-return')saveReturn();else if(act.startsWith('cancel-return:')){const parts=act.split(':');cancelReturnAction(parts[1],parts.slice(2).join(':'));}else if(act.startsWith('open-return-order:')){openOrder(act.slice('open-return-order:'.length));}else if(act==='back-detail')backDetail();else if(act==='save-entry')saveEntry();else if(act==='toggle-assembly'){toggleAssemblyProgress();}else if(act==='set-assembled'){setStatus('Собран','Кладовщик отметил заказ как собран.');}else if(act==='set-manager-shipped'){setStatus('Отгружен менеджером','Заказ отгружен менеджером.');}else if(act==='set-shipped'){setStatus('Отгружен кладовщиком','Кладовщик отметил заказ как отгруженный.');}else if(act.startsWith('toggle-shipment-checked:')){const raw=act.slice(24),parts=raw.split('|');if(parts.length>=3){const dateKey=parts[0],orderId=decodeURIComponent(parts[1]),article=decodeURIComponent(parts.slice(2).join('|'));toggleShipmentItemChecked(dateKey,orderId,article);}}else if(act.startsWith('set-status:')){const status=act.slice(11);setStatus(status,`Статус заказа изменён на «${status}».`)}else if(act.startsWith('copy-order-article:')){void copyOrderArticle(Number(act.slice('copy-order-article:'.length)));}else if(act==='open-pick-route'){void openPickRoute();}else if(act.startsWith('article-defect-history:')){void openArticleDefectHistory(Number(act.slice('article-defect-history:'.length)));}else if(act.startsWith('open-defect-history-order:')){const parts=act.split(':');openOrderAtEntry(parts[1],parts[2],true);}else if(act==='show-on-map'){const mapButton=e.target.closest('[data-map-article]');void showArticleOnMap(mapButton?.dataset.mapArticle||'',(mapButton?.dataset.mapCells||'').split(','),mapButton?.dataset.mapIndex===undefined?null:Number(mapButton.dataset.mapIndex));}else if(act==='set-created'){setStatus('Создан','Кладовщик вернул заказ в статус «Создан».');}else if(act==='set-pickup-waiting'){if(isManagerRole()||canManageUsers){setStatus('Ожидает самовывоза','Менеджер отметил заказ как ожидающий самовывоза.');}}else if(act==='set-pickup-done'){if(isManagerRole()||canManageUsers){setStatus('Клиент забрал самовывозом','Клиент забрал заказ самовывозом.');}}else if(act==='set-transferred'){if(isManagerRole()||canManageUsers){setStatus('Перенесен','Заказ перенесен.');}}else if(act==='set-approval')setStatus('На согласовании','Начал согласование заказа с клиентом.');else if(act==='approve-order')approveOrder();else if(act==='confirm-approve')confirmApprove();else if(act==='cancel-order')cancelOrder();else if(act==='confirm-cancel')confirmCancel();else if(act==='mark-seen')markViewed();else if(act==='delete-order')deleteOrder();else if(act==='confirm-delete')confirmDelete();else if(act.startsWith('delete-entry:'))deleteEntry(act.split(':')[1]);else if(act.startsWith('confirm-delete-entry:'))confirmDeleteEntry(act.split(':')[1]);else if(act==='confirm-defect-cancel')confirmDefectCancel();else if(act==='sign-out'){closeModal();signOut(auth)}else if(act==='open-staff')showStaff();else if(act==='new-staff')newStaff();else if(act==='create-staff')createStaff();else if(act==='edit-avatar')showAvatarEditor();else if(act==='save-avatar')saveAvatar();else if(act==='remove-avatar')removeAvatar();else if(act==='back-profile')backProfile();else if(act==='change-password')changePassword();else if(act==='save-password')savePassword();else if(act==='set-login-password')setLoginPassword();else if(act==='save-login-password')saveLoginPassword();else if(act==='deleted-orders')showDeletedOrders();else if(act==='site-history')showAuditLog();else if(act==='analytics')showWarehouseAnalytics();else if(act==='returns')showReturns();else if(act==='returns-date'){showReturns($('returnsDateFrom')?.value||'', $('returnsDateTo')?.value||'',$('returnsSearch')?.value||'');}else if(act==='shipment-manifest')openShipmentManifest();else if(act==='daily-report')openDailyReport();else if(act==='print-daily-report'){const mode=$('reportPeriodMode')?.value||'day';if(mode==='month'){const month=$('monthlyReportMonth')?.value||'';if(!/^\d{4}-\d{2}$/.test(month)){toast('Выберите месяц отчёта.');return;}const [year,monthNumber]=month.split('-').map(Number);const start=month+'-01',end=localDateKey(new Date(year,monthNumber,0));generateDailyReport(start,end);}else{const day=$('dailyReportDate')?.value||localDateKey(new Date());generateDailyReport(day,day);}}else if(act==='print-driver-day'){printDriverDay($('shipmentDate')?.value);}else if(act==='shipment-date'){openShipmentManifest($('shipmentDate')?.value||localDateKey(new Date()));}else if(act==='shipment-day-prev'){openShipmentDayOffset(-1);}else if(act==='shipment-day-next'){openShipmentDayOffset(1);}else if(act==='shipment-day-today'){openShipmentManifest(localDateKey(new Date()));}else if(act.startsWith('confirm-shipment:'))confirmShipmentManifest(act.slice(17));else if(act.startsWith('revoke-shipment:'))revokeShipmentManifest(act.slice(16));else if(act==='check-app-update'){if(isAndroidWarehouse()&&window.AndroidWarehouse?.checkForAppUpdate){window.AndroidWarehouse.checkForAppUpdate();closeModal();}else{toast('Проверка обновлений доступна в Android-приложении.');}}else if(act==='toggle-theme'){applyTheme(document.body.classList.contains('dark-theme')?'light':'dark');profileMenu();}else if(act==='toggle-chat-indicator'){if(signedInUser){const key='warehouse_chat_indicator_'+signedInUser.uid;localStorage.setItem(key,chatUnreadIndicatorMode()==='bell'?'dot':'bell');paintChatBadge();profileMenu();toast(chatUnreadIndicatorMode()==='bell'?'Индикатор чата изменён на колокольчик.':'Индикатор чата изменён на жёлтую точку.');}}else if(act.startsWith('view-deleted-order:'))showDeletedOrder(act.slice('view-deleted-order:'.length));else if(act.startsWith('save-role:'))changeStaffRole(act.slice('save-role:'.length));else if(act.startsWith('toggle-user:')){const[,uid,mode]=act.split(':');toggleStaff(uid,mode==='on')}else if(act==='enable-notifications'){enablePush()}else if(act==='disable-notifications'){disablePush()}else if(act==='toggle-extra-phone-notifications'){toggleExtraPhoneNotifications()}else if(act==='mark-notifications-read'){markNotificationsRead()}else if(act.startsWith('toggle-notification:')){toggleNotificationSetting(act.slice('toggle-notification:'.length))}else if(act.startsWith('reply-chat:')){startChatReply(act.slice('reply-chat:'.length))}else if(act==='cancel-chat-reply'){cancelChatReply()}else if(act.startsWith('defect-confirm:'))decideDefect(act.split(':')[1],'Подтверждён');else if(act.startsWith('defect-remove:'))decideDefect(act.split(':')[1],'Удалена из заказа');else if(act.startsWith('edit-defect:'))editDefect(act.split(':')[1]);else if(act==='confirm-defect-remove')confirmDefectRemove();else if(act==='save-defect-edit')saveDefectEdit();else if(act.startsWith('defect-cancel:')){pendingDefectId=act.split(':')[1];decideDefect(pendingDefectId,'Отменён')}return}const photo=e.target.closest('[data-photo]');if(photo)openImageViewer(photo)});
const photoZoom=installPhotoZoom($('imageViewer'),$('imageViewerImage'),stepViewerPhoto);
$('prevViewerPhoto').onclick=()=>stepViewerPhoto(-1);
$('nextViewerPhoto').onclick=()=>stepViewerPhoto(1);
document.addEventListener('keydown',event=>{
 if(event.defaultPrevented||event.altKey||event.metaKey||event.ctrlKey||event.shiftKey)return;
 if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
 if(stepViewerPhoto(event.key==='ArrowRight'?1:-1))event.preventDefault();
});
new MutationObserver(()=>photoZoom.reset()).observe($('imageViewer'),{attributes:true,attributeFilter:['hidden']});
document.addEventListener('click',event=>{
 const preview=event.target.closest('.attachment-selection-item img,.collage-preview-item img,#chatPhotoPreview img,#directChatPhotoPreview img,#photoReference,.invoice-strip img,.collection-upload img');
 if(!preview||preview.closest('[data-photo]'))return;
 event.preventDefault();
 inspectPreview(preview);
});
let imageViewerHistoryEntry=false,imageViewerBackPending=false;
let viewerRequest=null,viewerGallery=null;
function openLibraryGallery(gallery){
 viewerGallery=gallery;
 $('viewerNavigation').hidden=gallery.count<2;
 displayGalleryPhoto();
 $('closeImageViewer').focus({preventScroll:true});
}
function stepViewerPhoto(delta){
 if(!viewerGallery||viewerGallery.count<2||photoSharing.isOpen())return false;
 const {index,count}=viewerGallery;
 viewerGallery.index=(index+delta+count)%count;
 displayGalleryPhoto();
 return true;
}
function displayGalleryPhoto(){
 const {index,count,at}=viewerGallery;
 $('viewerPosition').textContent=(index+1)+' / '+count;
 photoZoom.reset();
 showViewerImage(at(index));
}
function clearViewerRequest(){
 if(!viewerRequest)return;
 const {image,local}=viewerRequest;
 viewerRequest=null;
 image.onload=image.onerror=null;
 image.removeAttribute('src');
 if(local)URL.revokeObjectURL(local);
}
function openImageViewer(photo){
  const thumb=photo.matches('img')?photo:photo.querySelector('img');
  showViewerImage({url:photo.dataset.photo,thumb});
}
async function showViewerImage({url,thumb,alt}){
  clearViewerRequest();
  const viewer=$('imageViewer'),current=$('imageViewerImage'),share=$('shareImageViewer');
  const image=new Image();
  const request=viewerRequest={image,local:''};
  current.removeAttribute('src');
  current.alt='';
  if(viewer.hidden)viewer.hidden=false;
  viewer.dataset.status='Открываю фото…';
  delete share.dataset.sharePhoto;
  share.disabled=true;
  if(!imageViewerHistoryEntry){
    try{history.pushState({imageViewer:true},'',location.href);imageViewerHistoryEntry=true}catch{imageViewerHistoryEntry=false}
  }
  // Archived images may still be loading when the user moves on or closes the viewer.
  if(typeof url!=='string'){
    try{url=await url;}
    catch{
      if(viewerRequest===request)viewer.dataset.status='Не удалось открыть фото';
      return;
    }
    if(viewerRequest!==request)return;
  }
  const preview=thumb?.naturalWidth&&thumb.currentSrc!==url?thumb.currentSrc:'';
  if(preview)current.src=preview;
  const cached=recentOrderPhotos.get(url);
  if(cached)request.local=URL.createObjectURL(cached);
  share.dataset.sharePhoto=url;
  share.disabled=false;
  image.id='imageViewerImage';
  image.alt=thumb?.alt||alt||'Фотография';
  image.fetchPriority='high';
  image.decoding='async';
  image.onload=()=>{
   if(viewerRequest!==request)return;
   current.replaceWith(image);
   delete viewer.dataset.status;
  };
  image.onerror=()=>{
   if(viewerRequest!==request)return;
   viewer.dataset.status=preview?'Не удалось загрузить полное фото':'Не удалось открыть фото';
  };
  image.src=request.local||url;
}
function closeImageViewer(fromPop=false){
  if($('imageViewer').hidden)return;
  $('imageViewer').hidden=true;
  if(viewerGallery){
    $('viewerNavigation').hidden=true;
    viewerGallery.opener.focus({preventScroll:true});
    viewerGallery=null;
  }
  clearViewerRequest();
  delete $('imageViewer').dataset.status;
  $('imageViewerImage').removeAttribute('src');
  delete $('shareImageViewer').dataset.sharePhoto;
  if(imageViewerHistoryEntry){
    imageViewerHistoryEntry=false;
    if(!fromPop){imageViewerBackPending=true;history.back();}
  }
}
let sidebarHistoryEntry=false,handlingSidebarPop=false;function closeSidebar(fromPop=false){$('sidebar').classList.remove('open');document.body.classList.remove('overlay-window-open');$('sidebarBackdrop').hidden=true;if(sidebarHistoryEntry&&!fromPop){handlingSidebarPop=true;history.back()}sidebarHistoryEntry=false}
function openSidebar(){if($('sidebar').classList.contains('open')){closeSidebar();return}$('sidebar').classList.add('open');document.body.classList.add('overlay-window-open');$('sidebarBackdrop').hidden=false;history.pushState({mobileSidebar:true},'','#menu');sidebarHistoryEntry=true}
/* Native-like edge swipe for the mobile navigation drawer. Ignore horizontal gestures that start in forms, modals, or the drawer itself. */
(()=>{let startX=0,startY=0,tracking=false;const edge=48,threshold=64;
document.addEventListener('touchstart',e=>{if(!e.touches||e.touches.length!==1)return;const t=e.touches[0];startX=t.clientX;startY=t.clientY;tracking=startX<=edge&&!$('sidebar').classList.contains('open')&&!e.target.closest('input,textarea,select,button,.modal,.sidebar');},{passive:true});
document.addEventListener('touchend',e=>{if(!tracking||!e.changedTouches||e.changedTouches.length!==1)return;const t=e.changedTouches[0];const dx=t.clientX-startX,dy=t.clientY-startY;tracking=false;if(dx>=threshold&&Math.abs(dy)<80)openSidebar();},{passive:true});
})();
window.handleNativeBack=function(){
  const annotation=document.querySelector('dialog.defect-annotation[open]');
  if(annotation){annotation.close();return true;}
  if(photoSharing.close())return true;
  if(imageViewerBackPending)return true;
  if(warehouseMapPanel.close())return true;
  if(!$('imageViewer').hidden){if(imageViewerHistoryEntry){history.back();return true;}closeImageViewer(true);return true;}
  if(window.handleBuybackBack?.())return true;
  if(!modal.hidden){
    if(modalHistoryEntry){history.back();return true;}
    closeModal(true);return true;
  }
  if($('staffPresencePanel').classList.contains('open')){openStaffPanel(false);return true;}
  if($('sidebar').classList.contains('open')){closeSidebar();return true;}
  return true;
};
window.addEventListener('popstate',()=>{
  if(photoSharing.handlePopState())return;
  if(imageViewerBackPending){imageViewerBackPending=false;return;}
  if(warehouseMapPanel.handlePopState())return;
  if(imageViewerHistoryEntry){
    closeImageViewer(true);
    return;
  }
  if(modalHistoryEntry){
    closeModal(true);
    return;
  }
  if($('staffPresencePanel').classList.contains('open')){openStaffPanel(false);return;}
  if($('sidebar').classList.contains('open')){
    closeSidebar(true);
    return;
  }
  if(handlingSidebarPop)handlingSidebarPop=false;
});document.addEventListener('keydown',e=>{if(e.key==='Escape'){const openMenu=modal.querySelector('#orderCardManagement[open],.order-article-menu[open]');if(!modal.hidden&&openMenu){e.preventDefault();openMenu.open=false;openMenu.querySelector('summary')?.focus();return;}if(photoSharing.close()){e.preventDefault();return;}if(warehouseMapPanel.close()){e.preventDefault();return;}if(!$('imageViewer').hidden){e.preventDefault();closeImageViewer();return}if(!modal.hidden){e.preventDefault();closeModal();return}if($('staffPresencePanel').classList.contains('open')){e.preventDefault();openStaffPanel(false);return}if($('sidebar').classList.contains('open')){e.preventDefault();closeSidebar();return}closeSidebar()}});$('closeImageViewer').addEventListener('click',()=>closeImageViewer());
for(const [value,label] of Object.entries(orderPaymentLabels))$('paymentFilter').add(new Option(label,value));
for(const id of ['deliveryFilter','paymentFilter','orderDateField'])$(id).addEventListener('change',()=>{currentOrdersPage=1;render();});
$('indexEntryHistory').addEventListener('click',indexEntryHistory);
$('resetOrderFilters').addEventListener('click',()=>{
 for(const id of ['deliveryFilter','paymentFilter','orderDateField','dateFromFilter','dateToFilter','searchInput'])$(id).value='';
 activeFilter='all';currentOrdersPage=1;render();updateFilterMenu();
});
$('loadFullOrderHistory')?.addEventListener('click',requestFullOrderHistory);$('newOrderButton').addEventListener('click',openNewOrder);$('emptyAddButton').addEventListener('click',openNewOrder);$('closeModal').addEventListener('click',()=>closeModal());$('searchInput').addEventListener('input',()=>{currentOrdersPage=1;scheduleRender()});$('dateFromFilter').addEventListener('change',()=>{currentOrdersPage=1;render()});$('dateToFilter').addEventListener('change',()=>{currentOrdersPage=1;render()});$('clearDateButton').addEventListener('click',()=>{$('dateFromFilter').value='';$('dateToFilter').value='';currentOrdersPage=1;render()});$('ordersPagination').addEventListener('click',e=>{const button=e.target.closest('[data-orders-page]');if(!button||button.disabled)return;currentOrdersPage=Math.max(1,currentOrdersPage+(button.dataset.ordersPage==='next'?1:-1));render();});$('notificationButton').addEventListener('click',showNotifications);$('profileButton').addEventListener('click',profileMenu);$('chatSidebarButton').addEventListener('click',openChat);$('mobileMenu').addEventListener('click',openSidebar);function positionFilterMenu(){const button=$('filterButton'),menu=$('filterMenu');if(!button||!menu||menu.hidden)return;const r=button.getBoundingClientRect();const gap=6;const menuWidth=Math.max(205,r.width);let left=Math.min(r.right-menuWidth,window.innerWidth-8);left=Math.max(8,left);let top=r.bottom+gap;const menuHeight=menu.offsetHeight;if(top+menuHeight>window.innerHeight-8&&r.top-menuHeight-gap>=8)top=r.top-menuHeight-gap;menu.style.left=Math.round(left)+'px';menu.style.top=Math.round(top)+'px';menu.style.minWidth=Math.round(menuWidth)+'px'}$('filterButton').addEventListener('click',e=>{e.stopPropagation();const menu=$('filterMenu');const isOpen=!menu.hidden;menu.hidden=isOpen;$('filterButton').setAttribute('aria-expanded',String(!isOpen));if(!isOpen){updateFilterMenu();requestAnimationFrame(positionFilterMenu)}});document.querySelectorAll('[data-menu-filter]').forEach(btn=>btn.addEventListener('click',()=>{activeFilter=btn.dataset.menuFilter;currentOrdersPage=1;render();updateFilterMenu();$('filterMenu').hidden=true;$('filterButton').setAttribute('aria-expanded','false')}));document.addEventListener('click',e=>{if(!e.target.closest('.filter-menu-wrap')){$('filterMenu').hidden=true;$('filterButton').setAttribute('aria-expanded','false')}});window.addEventListener('resize',positionFilterMenu);window.addEventListener('scroll',positionFilterMenu,true);function updateFilterMenu(){document.querySelectorAll('[data-menu-filter]').forEach(btn=>btn.classList.toggle('active',btn.dataset.menuFilter===activeFilter));}document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.closest('.stat-card-clickable')?.dataset.statKey){
    e.preventDefault();
    openStatOrders(e.target.closest('.stat-card-clickable').dataset.statKey||'');
  }
});
document.addEventListener('change',e=>{
  if(e.target?.id==='shipmentCategoryFilter'){
    openShipmentManifest($('shipmentDate')?.value||localDateKey(new Date()),e.target.value||'');
  }
});
document.addEventListener('click',e=>{
  const oc=e.target.closest('[data-open-order-comment]');if(oc){e.preventDefault();openOrder(oc.dataset.openOrderComment,{tab:'orderCardActions'});return;}
  const mi=e.target.closest('[data-mention-notice]');if(mi){const n=state.notices.find(x=>x.id===mi.dataset.mentionNotice);if(n){markNotificationItemsRead([n]);openMentionNotice(n)}return;}
  if(e.target.closest('[data-action="show-notifications"]')){showNotifications();return;}
});

// Открытие заказа нажатием на свободное место всей строки-карточки.
// Внутренние кнопки и ссылки сохраняют свои отдельные действия.
document.addEventListener('click',e=>{
 const row=e.target.closest('#ordersBody tr[data-order]');
 if(!row||e.target.closest('a,button,input,select,textarea,label,[contenteditable="true"]'))return;
 openOrder(row.dataset.order);
});
document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('#ordersBody tr[data-order]')){
  e.preventDefault();
  openOrder(e.target.dataset.order);
 }
});
document.addEventListener('submit',e=>e.preventDefault());
let lastSiteVersionCheck=0,siteVersionCheckPromise=null,siteUpdateNotice=null;
function isNewerSiteVersion(candidate,current){
 const next=String(candidate||'').split('.'),loaded=String(current||'').split('.');
 if(!next.length||next.length!==loaded.length||![...next,...loaded].every(part=>/^\d+$/.test(part)))return false;
 for(let i=0;i<next.length;i++){const a=Number(next[i]),b=Number(loaded[i]);if(a!==b)return a>b}
 return false;
}
function showSiteUpdateNotice(){
 if(siteUpdateNotice?.isConnected)return;
 siteUpdateNotice=toast('Новая версия сайта готова. Обновите страницу, когда закончите текущую работу.','',{persistent:true});
 siteUpdateNotice.classList.add('site-update-notice');
 const button=document.createElement('button');
 button.type='button';button.className='small-button primary-soft';button.textContent='Обновить';
 button.addEventListener('click',reloadToLatestSite);
 siteUpdateNotice.append(button);
}
function reloadToLatestSite(){
 if(entrySending||orderEditsInFlight.size||modal.querySelector('[data-action="create-order"]:disabled')||$('modalBody')?.querySelector('[data-save-status].save-pending')||$('modalFoot')?.querySelector('[data-save-status].save-pending')){toast('Дождитесь завершения сохранения перед обновлением.');return;}
 persistOrderFormDraft();persistOpenEntryDraft();saveUiState();
 const url=new URL('./index.html',location.href);
 url.searchParams.set('_app_refresh',String(Date.now()));
 location.replace(url.href);
}
window.checkWarehouseSiteUpdate=async function(){
 if(window.warehouseDesktop?.isDesktopApp||siteVersionCheckPromise)return;
 const now=Date.now();if(now-lastSiteVersionCheck<60000)return;
 lastSiteVersionCheck=now;
 siteVersionCheckPromise=(async()=>{
  try{
   const current=document.querySelector('meta[name="app-version"]')?.content||'';
   const checkUrl=new URL('./index.html',location.href);checkUrl.searchParams.set('_app_check',String(now));
   const response=await fetch(checkUrl,{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)return;
   const html=await response.text();
   const latest=new DOMParser().parseFromString(html,'text/html').querySelector('meta[name="app-version"]')?.content||'';
   if(!isNewerSiteVersion(latest,current))return;
   const editing=document.activeElement?.matches?.('input:not([type="button"]):not([type="submit"]),textarea,select');
   const buybackOpen=!!document.querySelector('.buyback-overlay:not([hidden])');
   if(!isAndroidClient()&&modal.hidden&&!editing&&!buybackOpen){reloadToLatestSite();return}
   showSiteUpdateNotice();
  }catch(error){console.debug('Не удалось проверить обновление сайта',error)}
 })();
 try{await siteVersionCheckPromise}finally{siteVersionCheckPromise=null}
};
window.addEventListener('load',()=>{
 void window.checkWarehouseSiteUpdate();
 window.setInterval(()=>{if(document.visibilityState==='visible')void window.checkWarehouseSiteUpdate()},2*60*1000);
},{once:true});
// Restore the connection in the existing page while keeping its UI and drafts.
window.addEventListener('warehouse-app-resumed',event=>{
 if(isAndroidClient()){foregroundDataSync.resume({backgroundMs:event.detail?.backgroundMs});resumeOrdersListener();refreshPushTokenOnResume();}
 const shell=document.querySelector('.app-shell');
 const gate=$('authGate');
 if((signedInUser&&shell&&!shell.hidden)||(gate&&!gate.hidden))finishInitialLoading();
 void window.checkWarehouseSiteUpdate?.();
});
let lastBackendVersionCheck=0;
async function checkBackendVersion(label,siteVersion){
 const uid=signedInUser?.uid;if(!uid||Date.now()-lastBackendVersionCheck<120000)return;
 lastBackendVersionCheck=Date.now();
 try{
  const {data}=await getWarehousePushDiagnostic({});
  if(signedInUser?.uid!==uid||!label.isConnected)return;
  label.title='Сайт '+siteVersion+' · сервер '+String(data.version||'неизвестно')+' · протокол '+String(data.protocol||'неизвестно');
  label.dataset.serverVersion=String(data.version||'неизвестно');
  const versionLine=$('serverVersionLabel');if(versionLine)versionLine.textContent='Сервер '+label.dataset.serverVersion;
  if(Number(data.protocol)<2)toast('Серверная часть требует обновления. Сообщите администратору.');
 }catch(error){label.title='Не удалось подтвердить версию серверных функций.';const versionLine=$('serverVersionLabel');if(versionLine)versionLine.textContent='Сервер: версия не подтверждена';}
}
function updateVersionLabel(){
 const label=document.querySelector('.site-version');
 if(!label)return;
 const siteVersion=document.querySelector('meta[name="app-version"]')?.content||'неизвестно';
 const androidVersion=typeof window.AndroidWarehouse?.getAppVersion==='function'?window.AndroidWarehouse.getAppVersion():'';
 label.textContent=(androidVersion?'Android '+androidVersion+' · ':'')+'Версия сайта '+siteVersion;
 if(signedInUser)void checkBackendVersion(label,siteVersion);
 if(typeof window.warehouseDesktop?.getAppVersion==='function'){
  window.warehouseDesktop.getAppVersion().then(version=>{
   if(version)label.textContent='Windows-приложение '+version+' · сайт '+siteVersion;
  }).catch(error=>console.debug('Не удалось прочитать версию Windows-приложения',error));
 }
}
updateVersionLabel();
window.warehouseDesktop?.onUpdateStatus?.(message=>toast(message));
if('serviceWorker'in navigator){
  navigator.serviceWorker.addEventListener('message',event=>{
    if(event.data?.type==='APP_UPDATED'){
      // Do not force-reload an active session: on mobile this interrupts startup
      // and makes the loader appear after the app shell has already been shown.
      const key='warehouse_orders_app_version';
      const version=document.querySelector('meta[name="app-version"]')?.content||'';
      if(version){try{localStorage.setItem(key,version)}catch{}}
    }
  });
  window.addEventListener('load',async()=>{try{const registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});await registration.update();}catch(err){console.warn('Не удалось проверить обновление приложения',err);}});
}
showAuth();


function showPackedItems(){
 if(!signedInUser||!(state.role==='warehouse'||canManageUsers||isManagerRole()))return;
 const uid=signedInUser.uid,name=profileName||'Склад';
 showModal('Проверено',`<section id="packedPanel">
  <div class="field"><label for="packedArticle">Артикул</label>
   <input id="packedArticle" maxlength="120" placeholder="Часть артикула или название" autocomplete="off" autocapitalize="characters"></div>
  <div id="packedAddress" class="storage-hint" aria-live="polite" aria-atomic="true" hidden></div>
  <div class="packed-actions"><button type="button" class="primary-button" id="packedCamera">📷 Сфотографировать</button>
   <button type="button" class="secondary-button" id="packedGallery">Из галереи</button></div>
  <p class="field-hint">Сделайте до ${PACKED_PHOTO_LIMIT} фото одной детали или выберите их из галереи. Все снимки попадут в заказ вместе.</p>
  <p role="status" id="packedStatus"></p>
  <h3>Отложено <span id="packedCount"></span></h3><div id="packedList">Загружаю…</div>
 </section>`,[button('Закрыть','close')],'СКЛАД');
 const field=$('packedArticle'),camera=$('packedCamera'),gallery=$('packedGallery');
 const list=$('packedList'),count=$('packedCount'),status=$('packedStatus');
 const showAddress=createStorageHint($('packedAddress'),lookupWarehouseMapAddresses);
 const suggestions=attachPartSearch(field,$('packedAddress'));
 field.oninput=()=>showAddress(field.value);
 const pending=collection(db,'packedItems');
 const stop=onSnapshot(query(pending,orderBy('createdAt','desc')),snap=>{
  count.textContent='· '+snap.size;
  list.innerHTML=snap.docs.map(item=>{
   const row=item.data(),photos=packedPhotos(row.photo);
   return `<div class="packed-row">
    <div class="packed-photos">${photos.map((url,i)=>`<button type="button" data-photo="${esc(url)}"><img ${orderPreviewSource(url)} loading="lazy" decoding="async" alt="Фото ${esc(row.article)}, ${i+1} из ${photos.length}"></button>`).join('')}</div>
    <div><b>${esc(row.article)}</b><small>${esc(row.name)} · ${row.createdAt?esc(fmtDateTime(row.createdAt)):'Сохраняю…'}</small></div>
    ${state.role==='warehouse'||canManageUsers||row.uid===uid?`<button type="button" class="small-button danger" data-unpack="${esc(item.id)}">Убрать</button>`:''}</div>`;
  }).join('')||'<p class="field-hint">Нет отложенных деталей</p>';
 },()=>{list.textContent='Не удалось загрузить список. Проверьте доступ и подключение.';});
 modal.stopPacked=()=>{suggestions.close();showAddress('');stop();delete modal.stopPacked;};
 list.onclick=async event=>{
  const remove=event.target.closest('[data-unpack]');
  if(!remove||!confirm('Убрать эту деталь из отложенных?'))return;
  try{assertPhotoSession(uid);await deleteDoc(doc(pending,remove.dataset.unpack));}
  catch{toast('Не удалось убрать деталь.');}
 };
 function pick(capture){
  const article=field.value.trim();
  if(!article){status.textContent='Сначала укажи артикул.';field.focus();return;}
  pickCollectionFiles(capture,files=>{
   if(!field.isConnected||modal.hidden||signedInUser?.uid!==uid)return;
   const id=crypto.randomUUID();
   return reviewCollectionBatch(files,{article},0,async(shots,feedback)=>{
    camera.disabled=gallery.disabled=field.disabled=true;
    try{
     assertPhotoSession(uid);
     const turns=shots.length===1?shots[0].turns:shots.map(shot=>shot.turns);
     const urls=await uploadPhotos('packed',id,shots.map(shot=>shot.file),{
      turns,onPreview:()=>{},onProgress:p=>feedback?.(photoProgressText(p))
     });
     assertPhotoSession(uid);
     if(urls.length!==shots.length||urls.some(url=>!url))throw Error('Не все фотографии загружены.');
     const photo=packedPhotoLink(urls);
     feedback?.('Сохраняю деталь…');
     await setDoc(doc(pending,id),{article,photo,uid,name,createdAt:serverTimestamp()});
     field.value='';suggestions.close();showAddress('');
     status.textContent=article+' · отложено · фото: '+urls.length;
     if(!field.isConnected||modal.hidden)toast(status.textContent);
     return true;
    }catch(error){
     status.textContent='Не удалось отложить '+article+'. '+(error.message||'Попробуй ещё раз.');
     if(!field.isConnected||modal.hidden)toast(status.textContent);
     if(feedback)throw new Error(status.textContent);
     return false;
    }finally{camera.disabled=gallery.disabled=field.disabled=false;}
   },{limit:PACKED_PHOTO_LIMIT});
  });
 }
 camera.onclick=()=>pick(true);
 gallery.onclick=()=>pick(false);
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.defaultPrevented&&!e.isComposing){e.preventDefault();camera.click();}};
}
$('packedButton')?.addEventListener('click',showPackedItems);

// A click covers both mouse and touch. Keep the backdrop in place until
// release, and ignore drags that started inside the window.
(() => {
  let startedInside=false;
  function outside(event){
    const target=event.target;
    if(target===modal)return true;
    if(!target.matches?.('dialog.collection-review,dialog.defect-annotation'))return false;
    // Native dialogs retarget backdrop clicks to the dialog itself.
    const box=target.getBoundingClientRect();
    return event.clientX<box.left||event.clientX>=box.right||
      event.clientY<box.top||event.clientY>=box.bottom;
  }
  document.addEventListener('pointerdown',event=>{
    startedInside=!outside(event);
  },true);
  document.addEventListener('click',event=>{
    const dragged=startedInside;
    startedInside=false;
    if(!outside(event))return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(dragged)return;
    if(event.target!==modal){if(event.target.getAttribute?.('aria-busy')!=='true')event.target.close();return;}
    if(modal.hidden||modal.querySelector('#newOrderForm, #editOrderInfoForm, #orderArticlesEditor'))return;
    closeModal();
  },true);

  // Menus and popovers are not modal overlays; close them when tapping elsewhere.
  document.addEventListener('pointerdown', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    document.querySelectorAll('.filter-menu:not([hidden]), [role="menu"]:not([hidden]), [data-popover]:not([hidden])')
      .forEach((menu) => {
        const trigger = menu.parentElement?.querySelector('.filter-button, [aria-haspopup="menu"], [data-popover-trigger]');
        if (!menu.contains(target) && !trigger?.contains(target)) {
          menu.hidden = true;
          trigger?.setAttribute('aria-expanded', 'false');
        }
      });
  }, true);
})();

// Capture before the modal DOM is replaced; files are stored as IndexedDB blobs.
for(const eventName of ['input','change'])document.addEventListener(eventName,event=>{
 if(!activeEntryDraft||!activeEntryDraft.form.contains(event.target))return;
 activeEntryDraft.changed=true;
 if(event.target.type==='file'){restoredDraftFiles.delete(event.target);event.target.parentElement?.querySelector('.restored-photos')?.remove();}
 persistOpenEntryDraft();
});
window.addEventListener('pagehide',persistOpenEntryDraft);

window.addEventListener('warehouse-open-order',event=>{const id=String(event.detail?.orderId||'');if(id&&signedInUser)openOrderAtEntry(id);});
