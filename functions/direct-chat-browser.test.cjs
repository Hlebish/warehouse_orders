// Scripted integration QA: real application handlers and modules, isolated
// Firestore/Storage adapter and a fresh browser profile. No production access.
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
function between(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);}
const application=[
 between('function presenceLastSeenLabel(', 'function renderStaffPanel('),
 between('function showModal(', 'function button('),
 between('function clearStaffTemporaryPassword(', 'async function resetStaffPassword('),
 between('function photoProgressText(', 'let entrySending='),
 between('let directChatTarget=', 'const ADMIN_TEST_CASES=')
].join('\n');
// Use the same chat module versions and exports as the application.
const chatImports=source.split('\n').filter(line=>/^import .* from ['"]\.\/(?:direct-chat-[\w-]+|chat-ui)\.mjs/.test(line)).join('\n');
const fixture=`
${chatImports}
import {drafts,draftKey} from '/draft-store.mjs?v=2026.11.16.04';
import {createPhotoTransfer} from '/photo-transfer.mjs?v=2026.11.27.01';
const $=id=>document.getElementById(id),modal=$('modalBackdrop');
const signedInUser={uid:'me'},profileName='Кладовщик';
const db={},storage={},state={orders:[],notices:[],role:'warehouse'};
let selectedId=null,activeEntryDraft=null,activeOrderFormDraft=null,directChatUnsubscribe=null,chatUnsubscribe=null;
let modalHistoryEntry=false,orderReturnModalSnapshot=null;
const entryUnsubscribes=new Map(),statOrderConfig={},staffPresence=new Map();
const photoSharing={isOpen:()=>false,close(){}},persistOpenEntryDraft=()=>{},decoratePhotoSharing=()=>{};
const generatorScreen={close(){}},persistOrderFormDraft=()=>{},activateOrderFormDraft=()=>{},decorateDefectPhotoActions=()=>{};
const photoTransfer=createPhotoTransfer({prepare:async file=>file,preparationConcurrency:1,uploadConcurrency:2});
const warmPhotoFiles=files=>{void photoTransfer.warm(files);};
const orderEditSnapshot=x=>x,openStatOrders=()=>{},showNotifications=()=>{},openStaffPanel=()=>{};
const isAndroidWarehouse=()=>false,isPhoneDevice=()=>innerWidth<700;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const renderChatText=esc,fmtDateTime=value=>new Date(value).toLocaleString('ru-RU');
const toast=message=>{window.qa.toasts.push(message);};
const flagOn=(n,key)=>n?.[key]===true||n?.[key]==='true'||n?.[key]===1;
const showDirectUrgentAlert=()=>{},renderStaffPanel=()=>renderDirectChatPresence();
const markNotificationItemsRead=async notices=>{notices.forEach(n=>n.read=true);return {failed:0};};
const directChatNoticeSync=createDirectChatNoticeSync({viewerId:'me',isCurrentAccount:()=>true,markRead:n=>markNotificationItemsRead([n])});
const threads=new Map(),listeners=new Set(),photos=new Map(),groupMessages=new Map(),unread=new Set();
const mainThread='me__peer';
const seed=Array.from({length:240},(_,i)=>({id:'m'+String(i).padStart(3,'0'),authorId:i%2?'me':'peer',authorName:'Сотрудник',text:i===5?'Артикул ARTICLE-OLD-42 найден в начале':'Сообщение '+i,photos:[],createdAt:new Date(Date.UTC(2026,10,16,0,i)).toISOString(),readBy:['me','peer'],urgentAckBy:[],isUrgent:false}));
seed[5].reactions={peer:'👍'};
threads.set(mainThread,seed);threads.set('me__other',[]);
const doc=(_db,...segments)=>segments.join('/'),collection=doc;
const orderBy=(field,direction)=>({kind:'order',field,direction}),limit=count=>({kind:'limit',count}),startAfter=cursor=>({kind:'cursor',id:cursor.id});
const query=(ref,...constraints)=>({ref,constraints});
const serverTimestamp=()=>new Date().toISOString(),arrayUnion=(...values)=>({union:values});
function record(ref){const parts=ref.split('/');if(parts[0]==='chatMessages')return groupMessages.get(parts[1]);if(parts.length===2)return {participants:parts[1].split('__')};return threads.get(parts[1])?.find(m=>m.id===parts[3]);}
function snapDoc(ref,value){return {id:ref.split('/').at(-1),metadata:{hasPendingWrites:false},exists:()=>!!value,data:()=>structuredClone(value)};}
function snapshot(q){const thread=q.ref.split('/')[1],list=[...(threads.get(thread)||[])].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))||String(b.id).localeCompare(String(a.id)));const cursor=q.constraints.find(x=>x.kind==='cursor'),count=q.constraints.find(x=>x.kind==='limit')?.count||list.length;const from=cursor?list.findIndex(m=>m.id===cursor.id)+1:0;const rows=list.slice(from,from+count);return {docs:rows.map(m=>snapDoc(q.ref+'/'+m.id,m)),size:rows.length,metadata:{fromCache:false,hasPendingWrites:false}};}
function notifyListener(listener){
 queueMicrotask(()=>{
  if(!listeners.has(listener))return;
  const ref=listener.ref;
  listener.callback(typeof ref==='string'?snapDoc(ref,record(ref)):snapshot(ref));
 });
}
function emit(onlyDocument){for(const listener of listeners)if(!onlyDocument||onlyDocument===listener.ref)notifyListener(listener);}
function onSnapshot(ref,optionsOrCallback,callback){
 const listener={ref,callback:typeof optionsOrCallback==='function'?optionsOrCallback:callback};
 listeners.add(listener);notifyListener(listener);
 return ()=>listeners.delete(listener);
}
async function getDocsFromServer(q){window.qa.pageReads++;if(window.qa.delayNextPage){window.qa.delayNextPage=false;await new Promise(resolve=>{window.qa.releasePage=resolve;});window.qa.releasePage=null;}return snapshot(q);}
async function runTransaction(_db,callback){
 const sets=[],updates=[];
 const result=await callback({
  get:async ref=>snapDoc(ref,record(ref)),
  set:(ref,value)=>sets.push([ref,value]),
  update:(ref,patch)=>updates.push([ref,patch])
 });
 if(window.qa.failReaction&&updates.length)throw Error('Тест: нет связи');
 if(window.qa.failSend&&sets.some(([ref])=>ref.split('/').length===4))throw Error('Тест: нет связи');
 for(const [ref,value] of sets){
  const parts=ref.split('/');
  if(parts.length===4){const list=threads.get(parts[1])||[];list.push({...value,id:parts[3]});threads.set(parts[1],list);}
 }
 for(const [ref,patch] of updates)await updateDoc(ref,patch);
 if(sets.length)emit();
 return result;
}
async function updateDoc(ref,patch){const value=record(ref);if(!value)throw Error('missing message');for(const[key,next]of Object.entries(patch))value[key]=next?.union?[...new Set([...(value[key]||[]),...next.union])]:next;emit();}
const getDocFromServer=async ref=>snapDoc(ref,record(ref));
const getDoc=getDocFromServer,deleteDoc=async ref=>unread.delete(ref);
function writeBatch(){const changes=[];return {set:(ref,value)=>changes.push([ref,value]),update:()=>{},commit:async()=>{
 if(window.qa.failSend)throw Error('Тест: нет связи');
 for(const [ref,value] of changes)if(record(ref))throw Error('already exists');
 for(const [ref,value] of changes){const p=ref.split('/'),list=threads.get(p[1])||[];list.push({...value,id:p[3]});threads.set(p[1],list);}emit();
 }};}
const storageRef=(_storage,ref)=>ref,uploadBytes=async(ref,blob)=>photos.set(ref,blob);
async function getDownloadURL(ref){if(!photos.has(ref))throw Object.assign(Error('not found'),{code:'storage/object-not-found'});return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK9sAAAAASUVORK5CYII=';}
const readPhotos=async files=>files,queuePush=async()=>true;
window.qa={toasts:[],pageReads:0};
${application}
Object.assign(window.qa,{
 ready:true,open:(peer='peer',message='')=>openDirectChat({uid:peer,displayName:peer==='peer'?'Галина':'Другой сотрудник',roleLabel:'Бухгалтер'},'',message),
 close:()=>closeModal(true),emit,listenerCount:()=>listeners.size,
 subscribedMessageIds:()=>[...listeners].filter(listener=>typeof listener.ref==='string').map(listener=>listener.ref.split('/').at(-1)),
 peerReaction(id,emoji){
  const ref=doc(db,'directChats',mainThread,'messages',id),message=record(ref);
  if(emoji)message.reactions.peer=emoji;
  else delete message.reactions.peer;
  emit(ref);
 },
 sendCount:()=>[...threads.values()].reduce((sum,list)=>sum+list.filter(m=>!m.id.startsWith('m')).length,0),
 message:(id)=>threads.get(mainThread).find(m=>m.id===id),
 seedGroupMention(id){
  const card=threads.get(mainThread).find(m=>m.id===id),sourceId='group-'+id;
  Object.assign(card,{authorId:'peer',text:'@Кладовщик '+id,readBy:['peer'],forwardedContext:{kind:'chat',messageId:sourceId,isMention:true}});
  groupMessages.set(sourceId,{id:sourceId,authorId:'peer',text:card.text,readBy:['peer'],mentionUserIds:['me'],notificationRecipientIds:['me']});
  unread.add('chatUnread/me_'+sourceId);
  state.notices.push({id:'notice-'+id,authorId:'peer',groupMessageId:sourceId,target:'chat',isMention:true,read:false});
  directChatNoticeSync.updateNotices(state.notices);
 },
 mentionState(id){
  const sourceId='group-'+id;
  return {card:threads.get(mainThread).find(m=>m.id===id).readBy.includes('me'),source:groupMessages.get(sourceId).readBy.includes('me'),notice:state.notices.find(n=>n.id==='notice-'+id).read};
 },
 metadataRefresh:()=>emit()
 ,storedDraft:peer=>drafts.get(draftKey('me',['me',peer].sort().join('__'),'direct-chat'))
});
`;

async function run(){
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/qa.js'){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(fixture);return;}
  if(pathname==='/'){
   res.setHeader('Content-Type','text/html; charset=utf-8');
   res.end('<!doctype html><html class="app-booted"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles.css"><style>*{animation:none!important;transition:none!important;scroll-behavior:auto!important}</style></head><body class="dark-theme"><div class="modal-backdrop" id="modalBackdrop" hidden><section class="modal"><header class="modal-head"><div><span id="modalEyebrow" class="eyebrow"></span><h2 id="modalTitle"></h2></div></header><div id="modalBody" class="modal-body"></div><footer id="modalFoot" class="modal-foot"></footer></section></div><script type="module" src="/qa.js"></script></body></html>');return;
  }
  const file=path.join(root,path.basename(pathname));
  if(!file.startsWith(root)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',pathname.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8');
  const content=fs.readFileSync(file,'utf8');res.end(pathname.endsWith('.css')?content.replace(/@import[^;]*;/g,''):content);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:process.platform==='win32'?{channel:'chrome'}:{executablePath:'/usr/bin/chromium'}),args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
  await page.goto(url);await page.waitForFunction(()=>window.qa?.ready);
  await page.evaluate(()=>window.qa.open());
  await page.waitForFunction(()=>document.querySelectorAll('[data-direct-message-id]').length===100);
  const anchor=await page.locator('#directChatMessages').evaluate(box=>{box.scrollTop=400;const bounds=box.getBoundingClientRect();const node=[...box.querySelectorAll('[data-direct-message-id]')].find(el=>el.getBoundingClientRect().top>=bounds.top);return {id:node.dataset.directMessageId,offset:node.getBoundingClientRect().top-bounds.top};});
  await page.evaluate(()=>{window.qa.delayNextPage=true;});
  await page.locator('#directChatLoadOlder').click();
  await page.waitForFunction(()=>typeof window.qa.releasePage==='function');await page.evaluate(()=>window.qa.metadataRefresh());
  await page.evaluate(()=>window.qa.releasePage());
  await page.waitForFunction(()=>document.querySelectorAll('[data-direct-message-id]').length===200);
  const anchorAfter=await page.locator('[data-direct-message-id="'+anchor.id+'"]').evaluate(el=>el.getBoundingClientRect().top-document.getElementById('directChatMessages').getBoundingClientRect().top);
  assert.ok(Math.abs(anchorAfter-anchor.offset)<3,'live metadata during pagination moved visible message');
  await page.locator('#directChatSearch').fill('NO-SUCH-ARTICLE-999');
  await page.waitForFunction(()=>document.querySelector('#directChatHistoryStatus').textContent==='Найдено сообщений: 0'&&document.querySelector('#directChatMessages').textContent.includes('Сообщений с таким текстом не найдено.'));
  await page.locator('#directChatSearch').fill('article-old-42');
  await page.waitForFunction(()=>document.querySelectorAll('[data-direct-message-id]').length===1&&document.querySelector('#directChatHistoryStatus').textContent==='Найдено сообщений: 1');
  assert.match(await page.locator('#directChatMessages').textContent(),/ARTICLE-OLD-42/);
  await page.locator('#directChatSearchClear').click();
  await page.waitForFunction(()=>document.querySelectorAll('[data-direct-message-id]').length===240);
  assert.equal(await page.locator('#directChatLoadOlder').isHidden(),true);
  console.log('PASS history pagination and search across every page');

  await page.evaluate(()=>window.qa.close());await page.evaluate(()=>window.qa.open('peer','m010'));
  await page.waitForFunction(()=>document.querySelector('[data-direct-message-id="m010"]')?.classList.contains('direct-message-focus'));
  await page.evaluate(()=>window.qa.metadataRefresh());
  await page.waitForFunction(()=>document.querySelector('[data-direct-message-id="m010"]')?.classList.contains('direct-message-focus'));
  const target=await page.locator('[data-direct-message-id="m010"]').boundingBox(),messages=await page.locator('#directChatMessages').boundingBox();
  assert.ok(target.y>=messages.y&&target.y+target.height<=messages.y+messages.height);
  console.log('PASS old notification target loads, scrolls and retains highlight');

  await page.locator('#directChatInput').fill('Текст личного черновика');
  await page.locator('#directChatPhotoInput').setInputFiles({name:'part.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK9sAAAAASUVORK5CYII=','base64')});
  await page.locator('#directChatUrgent').check();
  await page.evaluate(()=>window.qa.close());await page.evaluate(()=>window.qa.open('other'));
  assert.equal(await page.locator('#directChatInput').inputValue(),'');
  await page.locator('#directChatInput').fill('Другой черновик');
  await page.evaluate(()=>window.qa.close());await page.evaluate(()=>window.qa.open());
  await page.waitForFunction(()=>document.querySelector('#directChatInput').value==='Текст личного черновика');
  assert.equal(await page.locator('#directChatPhotoPreview img').count(),1);
  assert.equal(await page.locator('#directChatUrgent').isChecked(),true);
  console.log('PASS real IndexedDB restores text, raw photo and urgent flag per conversation');

  await page.locator('#directChatSend').click();
  await page.waitForFunction(()=>window.qa.sendCount()===1&&document.querySelector('#directChatInput').value==='');
  assert.equal(await page.locator('#directChatPhotoPreview').isHidden(),true);
  assert.equal(await page.locator('#directChatUrgent').isChecked(),false);
  await page.evaluate(()=>window.qa.close());await page.evaluate(()=>window.qa.open());
  await page.waitForFunction(()=>document.querySelector('#directChatStatus')?.textContent!=='Черновик восстановлен.');
  assert.equal(await page.locator('#directChatInput').inputValue(),'');
  await page.evaluate(()=>window.qa.close());await page.evaluate(()=>window.qa.open('other'));
  await page.waitForFunction(()=>document.querySelector('#directChatInput').value==='Другой черновик');
  console.log('PASS successful send clears only the sent conversation draft');

  await page.locator('#directChatPhotoInput').setInputFiles({name:'other-part.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK9sAAAAASUVORK5CYII=','base64')});
  await page.locator('#directChatUrgent').check();
  await page.evaluate(()=>{window.qa.failSend=true;});await page.locator('#directChatSend').click();
  await page.waitForFunction(()=>document.querySelector('#directChatStatus').classList.contains('is-error')&&!document.querySelector('#directChatInput').disabled);
  assert.equal(await page.locator('#directChatInput').inputValue(),'Другой черновик');
  assert.equal(await page.locator('#directChatPhotoPreview img').count(),1);assert.equal(await page.locator('#directChatUrgent').isChecked(),true);
  const saved=await page.evaluate(()=>window.qa.storedDraft('other'));assert.equal(saved.text,'Другой черновик');assert.equal(saved.files.length,1);
  await page.reload();await page.waitForFunction(()=>window.qa?.ready);await page.evaluate(()=>window.qa.open('other'));
  await page.waitForFunction(()=>document.querySelector('#directChatInput').value==='Другой черновик');
  assert.equal(await page.locator('#directChatPhotoPreview img').count(),1);assert.equal(await page.locator('#directChatUrgent').isChecked(),true);
  console.log('PASS failed send retains all draft data across browser reload');

  for(const width of [1280,390,320]){
   await page.setViewportSize({width,height:844});
   const layout=await page.locator('.direct-chat-shell').evaluate(el=>({overflow:el.scrollWidth>el.clientWidth,composerVisible:document.querySelector('#directChatSend').getBoundingClientRect().bottom<=innerHeight}));
   assert.equal(layout.overflow,false,'horizontal overflow at '+width);assert.equal(layout.composerVisible,true,'composer outside screen at '+width);
  }
  await page.screenshot({path:'/tmp/direct-chat-expanded-mobile.png'});
  await page.evaluate(()=>{window.qa.close();window.qa.seedGroupMention('m188');window.qa.seedGroupMention('m239');return window.qa.open();});
  await page.waitForFunction(()=>window.qa.mentionState('m239').notice&&window.qa.mentionState('m239').source);
  const seen={card:true,source:true,notice:true},unseen={card:false,source:false,notice:false};
  assert.deepEqual(await page.evaluate(()=>window.qa.mentionState('m239')),seen);
  assert.deepEqual(await page.evaluate(()=>window.qa.mentionState('m188')),unseen);
  const olderMention=page.locator('[data-direct-message-id="m188"]');
  assert.match(await olderMention.textContent(),/Общий чат/);
  await olderMention.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>window.qa.mentionState('m188').notice&&window.qa.mentionState('m188').source);
  assert.deepEqual(await page.evaluate(()=>window.qa.mentionState('m188')),seen);
  console.log('PASS viewing a group mention in the private chat reads exactly that source and its notification');
  await page.setViewportSize({width:390,height:844});
  const recent=page.locator('[data-direct-message-id="m236"]');
  const recentToggle=recent.locator('[data-direct-reaction-toggle]');
  await recentToggle.click();
  const focusedChoice=recent.locator('[data-direct-reaction-picker] [data-direct-reaction="🎉"]');
  await focusedChoice.focus();
  await page.evaluate(()=>{window.qa.message('m236').reactions={peer:'🎉'};window.qa.emit();});
  await recent.locator('[data-direct-reaction-chip][data-direct-reaction="🎉"]').waitFor();
  assert.equal(await focusedChoice.evaluate(button=>button===document.activeElement),true,'a live update replaced the focused reaction picker');
  await page.keyboard.press('Enter');
  await recent.locator('[data-direct-reaction-chip][aria-pressed="true"]').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.qa.message('m236').reactions),{peer:'🎉',me:'🎉'});
  console.log('PASS live peer reactions preserve the open picker and keyboard focus');

  await page.locator('#directChatSearch').fill('article-old-42');
  const original=page.locator('[data-direct-message-id="m005"]');
  await original.waitFor();
  const reactionChip=emoji=>original.locator('[data-direct-reaction-chip][data-direct-reaction="'+emoji+'"]');
  const reactionToggle=original.locator('[data-direct-reaction-toggle]');
  const picker=original.locator('[data-direct-reaction-picker]');
  const choose=async emoji=>{
   await reactionToggle.click();
   await picker.locator('[data-direct-reaction="'+emoji+'"]').click();
  };
  assert.equal(await reactionChip('👍').getAttribute('aria-pressed'),'false');
  await reactionChip('👍').click();
  await page.waitForFunction(()=>window.qa.message('m005').reactions.me==='👍');
  await original.locator('[data-direct-reaction-chip][aria-pressed="true"]').waitFor();
  assert.match(await reactionChip('👍').textContent(),/2/);
  await choose('✅');
  await original.locator('[data-direct-reaction="✅"][data-direct-reaction-chip][aria-pressed="true"]').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.qa.message('m005').reactions),{peer:'👍',me:'✅'});
  assert.match(await reactionChip('👍').textContent(),/1/);
  await reactionChip('✅').click();
  await reactionChip('✅').waitFor({state:'detached'});
  assert.deepEqual(await page.evaluate(()=>window.qa.message('m005').reactions),{peer:'👍'});
  await page.evaluate(()=>{window.qa.failReaction=true;});
  await choose('❤️');
  await page.waitForFunction(()=>window.qa.toasts.some(text=>/реакци/i.test(text)));
  assert.deepEqual(await page.evaluate(()=>window.qa.message('m005').reactions),{peer:'👍'});
  await page.evaluate(()=>{window.qa.failReaction=false;});
  await reactionToggle.focus();
  await page.keyboard.press('Enter');
  await picker.waitFor();
  await page.keyboard.press('Escape');
  await picker.waitFor({state:'detached'});
  assert.equal(await reactionToggle.evaluate(button=>button===document.activeElement),true);
  await page.waitForFunction(()=>window.qa.subscribedMessageIds().includes('m005'));
  assert.deepEqual(await page.evaluate(()=>window.qa.subscribedMessageIds()),['m005'],'only the visible archive search result needs a document listener');
  await page.evaluate(()=>window.qa.peerReaction('m005','👀'));
  await reactionChip('👀').waitFor();
  assert.equal(await reactionChip('👀').getAttribute('aria-pressed'),'false');
  assert.equal(await reactionChip('👍').count(),0);
  await page.evaluate(()=>window.qa.peerReaction('m005',null));
  await reactionChip('👀').waitFor({state:'detached'});
  console.log('PASS a visible archived search result updates when the peer changes and removes a reaction');
  console.log('PASS mobile reaction controls add, replace and remove only the viewer’s reaction on an older message');

  const reply=original.locator('[data-direct-reply]');
  const replyPreview=page.locator('#directChatReplyPreview');
  await reply.click();
  assert.match(await replyPreview.textContent(),/ARTICLE-OLD-42/);
  await page.locator('[data-cancel-direct-reply]').click();
  await replyPreview.waitFor({state:'hidden'});
  await reply.click();
  await page.locator('#directChatInput').fill('Ответ по старому артикулу');
  await page.evaluate(()=>window.qa.close());
  assert.equal(await page.evaluate(()=>window.qa.listenerCount()),0,'close must release all archive and recent listeners');
  await page.evaluate(()=>window.qa.open('other'));
  await replyPreview.waitFor({state:'hidden'});
  await page.evaluate(()=>window.qa.close());await page.evaluate(()=>window.qa.open());
  await replyPreview.waitFor();
  assert.match(await replyPreview.textContent(),/ARTICLE-OLD-42/);
  assert.equal(await page.locator('#directChatInput').inputValue(),'Ответ по старому артикулу');
  await page.evaluate(()=>{window.qa.failSend=true;});
  await page.locator('#directChatSend').click();
  await page.waitForFunction(()=>document.querySelector('#directChatStatus').classList.contains('is-error')&&!document.querySelector('#directChatInput').disabled);
  assert.match(await replyPreview.textContent(),/ARTICLE-OLD-42/);
  await page.evaluate(()=>{window.qa.failSend=false;});
  await page.locator('#directChatSend').click();
  const quote=page.locator('[data-direct-quote="m005"]');
  await quote.waitFor();
  await replyPreview.waitFor({state:'hidden'});
  const sent=page.locator('[data-direct-message-id]').filter({has:quote});
  assert.match(await sent.locator('.chat-message-text').textContent(),/Ответ по старому артикулу/);
  const sentId=await sent.getAttribute('data-direct-message-id');
  assert.equal(await page.evaluate(id=>window.qa.message(id).replyToId,sentId),'m005');
  await page.evaluate(()=>window.qa.close());await page.evaluate(()=>window.qa.open());
  await quote.waitFor();
  assert.match(await quote.textContent(),/ARTICLE-OLD-42/);
  assert.equal(await original.count(),0,'a quote should not require loading the entire thread');
  await sent.locator('[data-direct-reaction-toggle]').click();
  const lastPicker=sent.locator('[data-direct-reaction-picker]');
  const pickerInside=await lastPicker.evaluate(el=>{
   const picker=el.getBoundingClientRect(),list=document.getElementById('directChatMessages').getBoundingClientRect();
   return picker.bottom<=list.bottom+1&&picker.top>=list.top-1;
  });
  assert.ok(pickerInside,'picker at the bottom of the thread must be fully visible');
  await quote.click();
  await page.locator('[data-direct-message-id="m005"].direct-message-focus').waitFor();
  await page.waitForFunction(()=>window.qa.subscribedMessageIds().includes('m005'));
  assert.equal(await page.evaluate(()=>window.qa.subscribedMessageIds().includes('m099')),false,'an offscreen history message needs no listener');
  await page.locator('#directChatMessages').evaluate(list=>list.scrollTop=list.scrollHeight);
  await page.waitForFunction(()=>window.qa.subscribedMessageIds().length===0);
  assert.equal(await page.evaluate(()=>window.qa.listenerCount()),1,'only the recent messages query remains when viewing the end of the thread');
  console.log('PASS reply cancellation, conversation-specific draft, retry, and navigation to an old quoted message');
  assert.deepEqual(errors,[],'browser exceptions');
  console.log('PASS desktop/mobile layout and no browser exceptions');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
}
run().catch(error=>{console.error(error.stack||error);process.exitCode=1;});
