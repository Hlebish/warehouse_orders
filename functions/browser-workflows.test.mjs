import {formatDefectDescription,splitDefectDescription} from '../order-history.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {orderEditSnapshot,assertOrderUnchanged} from '../editing-state.mjs';
import { areOrderArticlesReady, canTransitionOrderStatus, statusAfterDefectDecision } from '../order-workflow.mjs';
import { deliveryAddressLimit, isOrderPaymentType, mainCommentLimit, orderPaymentLabel, storedOrderDeliveryDetails } from '../order-delivery.mjs';
import {mapLimited} from '../client-reliability.mjs';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const between=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,'Missing source boundary: '+start);return source.slice(a,b);};
const clone=value=>JSON.parse(JSON.stringify(value));
function harness(order,overrides={}){
 const data=clone(order),events=[];
 const context={formatDefectDescription,
   state:{role:'warehouse',orders:[clone(order)]},selectedId:order.id,signedInUser:{uid:'worker'},canManageUsers:false,
   profileName:'Сотрудник',roles:{warehouse:'Кладовщик'},db:{},serverCache:new Map(),pendingWrites:new Set(),pendingOrderData:new Map(),
   console:{error(){},warn(){}},crypto:{randomUUID:()=> 'entry-id'},modal:{hidden:false,dataset:{orderDetail:order.id}},
   isoNow:()=> '2026-11-12T12:00:00Z',doc:(_db,...parts)=>parts.join('/'),
   isShipmentLocked:o=>['Отгружен кладовщиком','Отгружен менеджером','Клиент забрал самовывозом'].includes(o.status),canEditOrder:o=>!['Отгружен кладовщиком','Отгружен менеджером','Клиент забрал самовывозом'].includes(o.status),
   render(){},saveOrdersCache(){},openOrder(){},notify:(...args)=>events.push(['notify',...args]),
   toast:message=>events.push(['toast',message]),queuePush:async(...args)=>events.push(['push',...args]),
   writeAudit:async(...args)=>events.push(['audit',...args]),$:()=>null,
   entryToCloud:entry=>({...entry}),areOrderArticlesReady,canTransitionOrderStatus,statusAfterDefectDecision,orderEditSnapshot,assertOrderUnchanged,mapLimited,
   filesForInput:input=>[...(input?.files||[])],activeOrderFormDraft:null,persistOrderFormDraft(){},clearOrderFormDraft(){},activeEntryDraft:null,persistOpenEntryDraft(){},clearSubmittedDraft:async()=>{},startModalSave:()=>({success(){},fail(){},finish(){},isCurrent:()=>false}),
   ...overrides
 };
 context.runTransaction=async(_db,callback)=>{
   const operations=[];
   const result=await callback({get:async()=>({exists:()=>true,data:()=>clone(data)}),
     update:(_ref,patch)=>operations.push(patch),set:(_ref,patch)=>operations.push(patch)});
   if(context.retryWith){Object.assign(data,context.retryWith);context.retryWith=null;return context.runTransaction(_db,callback);}
   for(const patch of operations)Object.assign(data,clone(patch));
   return result;
 };
 if(overrides.runTransaction)context.runTransaction=overrides.runTransaction;
 vm.createContext(context);
 vm.runInContext(between('function normalizeArticles(', 'function parseOrderClipboardText('),context);
 vm.runInContext(between('function existingOrderNumber(', 'function orderDeliveryFields('),context);
 vm.runInContext(between('function isArticleRemovedByDefect(', 'async function toggleAssemblyProgress('),context);
  // Simulate accepting a camera shot and wait for its asynchronous change handler.
  context.isManagerRole=()=>['manager','chief_accountant','accountant'].includes(context.state.role);
  let picker;
  context.document={createElement:()=>picker={setAttribute(key,value){this[key]=value;},click(){context.lastPicker=this;},files:context.pickerFiles||[{name:'camera.jpg'}]}};
  context.uploadPhotos=async(id,entry)=>['https://photos.test/'+id+'/'+entry];
  context.assertPhotoSession=uid=>assert.equal(uid,context.signedInUser.uid);
  const toggle=context.toggleArticleCollected;
  context.toggleArticleCollected=async (index,source)=>{
    picker=null;
    await toggle(index,source);
    if(picker)await picker.onchange();
  };

 return {context,data,events};
}
const base=()=>({id:'o',number:'1',status:'Создан',entries:[],articles:[{article:'A',quantity:1,collected:true},{article:'B',quantity:1,collected:false}]});

test('order creation requires payment and accepts an optional address for all delivery methods',async()=>{
 const fields={orderNumber:{value:'42'},clientName:{value:'Клиент',dataset:{}},deliveryType:{value:'city'},startStatus:{value:'Создан'},
  orderPaymentType:{value:'',focus(){},reportValidity(){}},orderDeliveryAddress:{value:'   '},orderMainComment:{value:''}};
 const writes=[];
 let nextId=0;
 const {context,events}=harness(base(),{
  $:id=>fields[id],modal:{querySelector:()=>null},readArticles:()=>[],pendingOrderCreateDrafts:new Map(),
  crypto:{randomUUID:()=>String(++nextId)},
  getDocFromServer:async()=>({exists:()=>false}),writeBatch:()=>({set:(ref,data)=>writes.push({ref,data}),async commit(){}}),
  closeModal(){},isOrderPaymentType,deliveryAddressLimit,mainCommentLimit,storedOrderDeliveryDetails
 });
 vm.runInContext(between('function readOrderDeliveryFields(', 'function openNewOrder('),context);
 vm.runInContext(between('function orderToCloud(', 'function equal('),context);
 vm.runInContext(between('async function saveOrder(){', 'function appendClipboardImages('),context);
 await context.saveOrder();
 assert.equal(writes.length,0);
 assert.deepEqual(events.at(-1),['toast','Выберите способ оплаты или «Неизвестно».']);
 fields.orderPaymentType.value='unknown';
 for(const [index,type] of ['city','kamyanske','post','pickup'].entries()){
  fields.orderNumber.value=String(42+index);
  fields.deliveryType.value=type;
  await context.saveOrder();
  assert.equal(writes.length,index+1);
  assert.equal(writes[index].data.deliveryType,type);
  assert.deepEqual(storedOrderDeliveryDetails(writes[index].data),{paymentType:'unknown',deliveryAddress:'',mainComment:''});
 }
 fields.orderNumber.value='46';
 fields.deliveryType.value='city';
 fields.orderDeliveryAddress.value=' Улица 12 ';
 fields.orderMainComment.value=' Позвонить ';
 await context.saveOrder();
 assert.deepEqual(storedOrderDeliveryDetails(writes[4].data),{paymentType:'unknown',deliveryAddress:'Улица 12',mainComment:'Позвонить'});
});

test('order data editing can replace unknown payment and edit or clear the optional fields',async()=>{
 const order={...base(),client:'Клиент',deliveryType:'city',paymentType:'unknown',mainComment:'Старая заметка'};
 const fields={editOrderNumber:{value:'1'},editClientName:{value:'Клиент',dataset:{}},editDeliveryType:{value:'city'},
  orderPaymentType:{value:'bank_transfer'},orderDeliveryAddress:{value:'Улица 12'},orderMainComment:{value:''}};
 const {context,data}=harness(order,{$:id=>fields[id],isOrderPaymentType,deliveryAddressLimit,mainCommentLimit,orderPaymentLabel});
 vm.runInContext(between('function readOrderDeliveryFields(', 'function openNewOrder('),context);
 vm.runInContext(between('function applyCommittedOrder(', 'let modalHistoryEntry='),context);
 vm.runInContext(between('const orderEditsInFlight=', 'function editArticles('),context);
 await context.saveOrderInfo();
 assert.deepEqual(storedOrderDeliveryDetails(data),{paymentType:'bank_transfer',deliveryAddress:'Улица 12',mainComment:''});
 assert.match(data.text,/оплата: Неизвестно → На рахунок/);
});

test('checking the last position still automatically changes Created to Assembled',async()=>{
 const {context,data,events}=harness(base());await context.toggleArticleCollected(1);
 assert.equal(data.status,'Собран');assert.equal(data.assemblyInProgress,false);
 assert.equal(events.filter(event=>event[0]==='push').length,1);
});
test('camera and gallery assemble orders for warehouse and manager staff, cancellation does nothing',async()=>{
 for(const role of ['warehouse','manager','chief_accountant','accountant']){
  for(const source of ['camera','gallery']){
   const {context,data}=harness(base());
   context.state.role=role;
   context.pickerFiles=[];
   await context.toggleArticleCollected(1,source);
   assert.equal(data.articles[1].collected,false);
   assert.equal(context.lastPicker.capture,source==='camera'?'environment':undefined);
   context.pickerFiles=[{name:'part.jpg'}];
   await context.toggleArticleCollected(1,source);
   assert.equal(data.status,'Собран');
   assert.equal(data.articles[1].collected,true);
  }
 }
});
test('explicit collection without a photo never opens a picker or uploads a file',async()=>{
 for(const role of ['warehouse','manager','chief_accountant','accountant']){
  const {context,data}=harness(base());
  context.state.role=role;
  let uploads=0,serial=0;
  context.crypto.randomUUID=()=>String(++serial);
  context.uploadPhotos=async()=>{uploads++;return [];};
  await context.toggleArticleCollected(1,'none');
  assert.equal(uploads,0);assert.equal(context.lastPicker,undefined);
  assert.equal(data.articles[1].collected,true);assert.equal(data.status,'Собран');
  assert.ok(context.state.orders[0].entries.some(e=>e.text.includes('собран без фото')&&e.photos.length===0));
  await context.toggleArticleCollected(1,'none');
  assert.equal(data.articles[1].collected,true);
 }
});
test('partial collection does not mark the order assembled',async()=>{
 const order=base();order.articles[0].collected=false;
 const {context,data}=harness(order);await context.toggleArticleCollected(1);assert.equal(data.status,'Создан');
});
test('warehouse can keep collecting while a defect awaits a manager decision',async()=>{
 const order=base();order.status='Дефект';order.entries=[{kind:'defect',articleIndex:0}];
 const {context,data}=harness(order);await context.toggleArticleCollected(1);
 assert.equal(data.articles[1].collected,true);assert.equal(data.status,'Дефект');
});
test('collection never overwrites approvals, cancellations or other business statuses',async()=>{
 for(const status of ['Одобрен на отгрузку клиенту','Ожидает оплаты','Отменён']){
   const order=base();order.status=status;
   const {context,data}=harness(order);await context.toggleArticleCollected(1);assert.equal(data.status,status);
 }
});
test('a retry preserves a second worker collection mark',async()=>{
 const order=base();order.articles[0].collected=false;
 const {context,data}=harness(order);context.retryWith={articles:[{article:'A',quantity:1,collected:true},{article:'B',quantity:1,collected:false}]};
 await context.toggleArticleCollected(1);
 assert.equal(data.status,'Собран');assert.equal(data.articles[0].collected,true);assert.equal(data.articles[1].collected,true);
});
test('failed collection writes leave local data unchanged',async()=>{
 const order=base();const {context,events}=harness(order,{runTransaction:async()=>{throw Error('offline');}});
 await context.toggleArticleCollected(1);assert.deepEqual(clone(context.state.orders[0]),order);
 assert.equal(events.some(event=>event[0]==='push'),false);
});
test('shipment checklist retries preserve other workers marks and confirmation fields',async()=>{
 const order=base(),{context,data}=harness(order);Object.assign(data,{checkedOrderArticles:[],confirmed:true});
 vm.runInContext(between('async function toggleShipmentItemChecked(', 'let shipmentSearchDebounce='),context);
 context.openShipmentManifest=()=>{};context.retryWith={checkedOrderArticles:['other::A']};
 await context.toggleShipmentItemChecked('2026-11-12','o','B');
 assert.deepEqual(data.checkedOrderArticles,['other::A','o::B']);assert.equal(data.confirmed,true);
});
test('a failed view receipt does not claim success or alter local history',async()=>{
 const {context,events}=harness(base(),{setDoc:async()=>{throw Error('permission-denied');}});
 vm.runInContext(between('const viewedWritesInFlight=', 'const defectDecisionFields='),context);
 await context.markViewed();assert.equal(context.state.orders[0].entries.length,0);
 assert.equal(events.some(event=>event[0]==='notify'),false);
});
test('a failed history deletion preserves the entry and does not write audit success',async()=>{
 const order=base();order.entries=[{id:'c',kind:'comment',text:'Keep me'}];
 const {context,events}=harness(order,{deleteDoc:async()=>{throw Error('offline');}});context.state.role='director';
 vm.runInContext(between('async function confirmDeleteEntry(', 'async function confirmDelete(){'),context);
 await context.confirmDeleteEntry('c');assert.equal(context.state.orders[0].entries.length,1);
 assert.equal(events.some(event=>event[0]==='audit'),false);
});

test('a ready order becomes assembled after confirmation or removal of the defective position',async()=>{
 for(const decision of ['Подтверждён','Удалена из заказа']){
   const order=base();order.status='Дефект';order.entries=[{id:'defect',kind:'defect',article:'B',articleIndex:1}];
   const {context,data}=harness(order);context.state.role='manager';context.isManagerRole=()=>true;
   context.$=()=>({value:''});context.pendingDefectId='defect';
   vm.runInContext(between('function applyCommittedOrder(', 'let modalHistoryEntry='),context);
   vm.runInContext(between('const defectDecisionFields=', 'function deleteOrder(){'),context);
   if(decision==='Подтверждён')await context.decideDefect('defect',decision);
   else await context.confirmDefectRemove();
   assert.equal(data.status,'Собран');
   assert.equal(data.decision,decision);
   assert.equal(context.state.orders[0].status,data.status);
   assert.equal(data.assembledAt,data.decidedAt);
   assert.equal(data.assemblyInProgress,false);
   assert.equal(data.defectResolutionEntryId,'defect');
 }
});

test('failed defect decisions restore the old status and remain undecided',async()=>{
 const order=base();order.status='Дефект';order.entries=[{id:'defect',kind:'defect',article:'B',articleIndex:1}];
 const {context}=harness(order);context.state.role='manager';context.isManagerRole=()=>true;
 context.runTransaction=async()=>{throw Error('offline');};
 vm.runInContext(between('const defectDecisionFields=', 'function deleteOrder(){'),context);
 await context.decideDefect('defect','Подтверждён');
 assert.equal(context.state.orders[0].status,'Дефект');
 assert.equal(context.state.orders[0].entries[0].decision,undefined);
});

test('multiple defects persist independent position IDs, descriptions and photos',async()=>{
 const order=base();order.entries=[{id:'older',kind:'comment',text:'Keep history'}];
 const {context}=harness(order);let saved=[];
 const drafts=[0,1].map(index=>({dataset:{entryId:'defect-'+index,createdAt:'2026-11-12T12:00:00Z'},querySelector:selector=>({
   '[data-defect-position]':{value:String(index)},'[data-defect-text]':{value:'Damage '+index},'[data-defect-photos]':{files:['photo-'+index]}
 })[selector]}));
 context.document={querySelectorAll:()=>drafts};
 context.modal.querySelector=()=>({});context.modal.querySelectorAll=()=>[];
 context.canEditOrder=()=>true;context.readPhotos=async files=>files;
 context.uploadPhotos=async(_order,id,files)=>files.map(file=>id+'/'+file);
 context.runTransaction=async(_db,callback)=>callback({get:async()=>({exists:()=>true,data:()=>order}),update(){},set:(_ref,value)=>saved.push(value)});
 vm.runInContext('let entrySending=false;'+between('function defectDraftHtml(', 'function editDefect('),context);
 await context.saveDefectEntries();
 assert.equal(saved.length,2);assert.notEqual(saved[0].id,saved[1].id);
 assert.equal(saved[0].text,'Damage 0');assert.equal(saved[1].text,'Damage 1');
 assert.deepEqual(clone(saved.map(entry=>entry.photos)),[['defect-0/photo-0'],['defect-1/photo-1']]);
 assert.deepEqual(clone(saved.map(entry=>entry.articleIndex)),[0,1]);
 assert.equal(context.state.orders[0].entries.length,3);
});

test('manager gets a clear explanation instead of attempting to decide a shipped defect',async()=>{
 const order=base();order.status='Отгружен кладовщиком';order.entries=[{id:'defect',kind:'defect',article:'B',articleIndex:1}];
 const {context,events}=harness(order);context.state.role='manager';context.isManagerRole=()=>true;
 vm.runInContext(between('const defectDecisionFields=', 'function deleteOrder(){'),context);
 let attempted=false;context.persistDefectDecision=async()=>{attempted=true;return true;};
 await context.decideDefect('defect','Подтверждён');
 assert.equal(attempted,false);assert.equal(context.state.orders[0].entries[0].decision,undefined);
 assert.ok(events.some(event=>event[0]==='toast'&&event[1].includes('уже отгружен')));
});

test('atomic order edits reject a changed server version and keep local input untouched',async()=>{
 const order=base(),{context,data}=harness(order);
 vm.runInContext(between('function applyCommittedOrder(', 'let modalHistoryEntry='),context);
 const expected=orderEditSnapshot(order);data.number='other-worker';
 await assert.rejects(context.commitOrderEdit(order,expected,{number:'mine'},null),{code:'order-conflict'});
 assert.equal(data.number,'other-worker');assert.equal(context.state.orders[0].number,order.number);
});
test('a transaction retry cannot overwrite a status changed by another employee',async()=>{
 const order=base(),{context,data}=harness(order);
 vm.runInContext(between('function applyCommittedOrder(', 'let modalHistoryEntry='),context);
 context.retryWith={status:'Отгружен кладовщиком'};
 await assert.rejects(context.commitOrderEdit(order,orderEditSnapshot(order),{status:'Собран'},null));
 assert.equal(data.status,'Отгружен кладовщиком');
});

test('duplicate number alert includes the number, is persistent and case-insensitive',()=>{
 const fields={wizardDuplicateWarning:{hidden:true},wizardDuplicateTitle:{textContent:''}};
 const {context}=harness({...base(),number:'АМП-3289'},{$:id=>fields[id]});
 assert.equal(context.existingOrderNumber(' амп-3289 ').number,'АМП-3289');
 assert.equal(context.existingOrderNumber('3289'),undefined);
 context.showNewOrderDuplicate('АМП-3289');
 assert.equal(fields.wizardDuplicateWarning.hidden,false);
 assert.equal(fields.wizardDuplicateTitle.textContent,'Заказ № АМП-3289 уже существует');
 context.showNewOrderDuplicate('');
 assert.equal(fields.wizardDuplicateWarning.hidden,true);
 const wizard=between('function openNewOrder(', 'function wireNewOrderWizard(');
 assert.match(wizard,/id="wizardDuplicateWarning"[^>]*role="alert" hidden/);
 const wire=between('function wireNewOrderWizard(', '/* ===== Справочники клиентов');
 assert.match(wire,/if\(duplicate\)\{duplicateClipboardNumber=duplicate.number;showNewOrderDuplicate\(duplicateClipboardNumber\);return false;/);
 assert.match(wire,/next.disabled=step===1\?\(!complete\(\)\|\|!!duplicate\)/);
});
test('quick shipment action is shown for warehouse and manager staff except completed shipments or unresolved defects',()=>{
 const {context}=harness({...base(),status:'Собран'});
 const order=context.state.orders[0];
 assert.equal(context.canQuickShipOrder(order),true);
 for(const role of ['manager','chief_accountant','accountant','director']){
  context.state.role=role;assert.equal(context.canQuickShipOrder(order),role!=='director');
 }
 context.canManageUsers=true;assert.equal(context.canQuickShipOrder(order),true);
 for(const status of ['Отгружен кладовщиком','Отгружен менеджером','Клиент забрал самовывозом','Отменён','Возврат']){
  order.status=status;assert.equal(context.canQuickShipOrder(order),false);
 }
 order.status='Собран';order.entries=[{kind:'defect'}];assert.equal(context.canQuickShipOrder(order),false);
 order.entries[0].decision='Подтверждён';assert.equal(context.canQuickShipOrder(order),true);
 const card=between('function openOrder(id,','function openOrderActionCategory(');
 assert.match(card,/isManagerRole\(\)\?'set-manager-shipped':'set-shipped','primary-button order-card-ship-button'/);
 assert.match(source,/act==='set-manager-shipped'\)\{setStatus\('Отгружен менеджером'/);
 assert.match(source,/act==='set-shipped'\)\{setStatus\('Отгружен кладовщиком'/);
});
test('the existing direct shipment action commits status and shipment date through the protected transaction',async()=>{
 const order={...base(),status:'Собран',articles:[{article:'A',quantity:1,collected:true}]};
 const {context,data,events}=harness(order);
 vm.runInContext(between('function applyCommittedOrder(', 'let modalHistoryEntry='),context);
 vm.runInContext(between('const orderEditsInFlight=', 'function editArticles('),context);
 vm.runInContext(between('async function setStatus(', 'function cancelOrder('),context);
 await context.setStatus('Отгружен кладовщиком','Кладовщик отметил заказ как отгруженный.');
 assert.equal(data.status,'Отгружен кладовщиком');
 assert.equal(data.shippedAt,'2026-11-12T12:00:00Z');
 assert.equal(data.assemblyInProgress,false);
 assert.ok(events.some(event=>event[0]==='audit'));
});

test('manager shipment commits status, timestamp and audit for manager staff',async()=>{
 for(const role of ['manager','chief_accountant','accountant']){
  const {context,data,events}=harness({...base(),status:'Собран'});
  context.state.role=role;
  vm.runInContext(between('function applyCommittedOrder(', 'let modalHistoryEntry='),context);
  vm.runInContext(between('const orderEditsInFlight=', 'function editArticles('),context);
  vm.runInContext(between('async function setStatus(', 'function cancelOrder('),context);
  await context.setStatus('Отгружен менеджером','Заказ отгружен менеджером.');
  assert.equal(data.status,'Отгружен менеджером');
  assert.equal(data.shippedAt,'2026-11-12T12:00:00Z');
  assert.equal(data.assemblyInProgress,false);
  assert.ok(events.some(event=>event[0]==='audit'));
  assert.equal(context.canQuickShipOrder(context.state.orders[0]),false);
 }
});
test('duplicate discovered during final save blocks the write and scrolls to the large alert',async()=>{
 const fields={orderNumber:{value:'1'},clientName:{value:'Клиент',dataset:{}},deliveryType:{value:'city'},
  wizardDuplicateWarning:{hidden:true},wizardDuplicateTitle:{textContent:''},modalBody:{scrollTop:500}};
 let writes=0;
 const {context}=harness(base(),{$:id=>fields[id],modal:{querySelector:()=>null},writeBatch:()=>{writes++;throw Error('unexpected write');}});
 vm.runInContext(between('async function saveOrder(){', 'function appendClipboardImages('),context);
 await context.saveOrder();
 assert.equal(writes,0);
 assert.equal(fields.wizardDuplicateWarning.hidden,false);
 assert.equal(fields.wizardDuplicateTitle.textContent,'Заказ № 1 уже существует');
 assert.equal(fields.modalBody.scrollTop,0);
});

test('manager can create a second order for the same customer; server errors remain visible with actionable code',async()=>{
 const fields={newOrderForm:{},orderNumber:{value:'42'},clientName:{value:'Клиент',dataset:{}},deliveryType:{value:'city'},startStatus:{value:'Создан'},
  orderPaymentType:{value:'unknown'},orderDeliveryAddress:{value:''},orderMainComment:{value:''},
  wizardIssue:{hidden:true,dataset:{}},wizardIssueTitle:{textContent:''},wizardIssueDetail:{textContent:''},wizardIssueCode:{textContent:''},modalBody:{scrollTop:400}};
 let fail=true,writes=0,nextId=0;
 const order={...base(),number:'41',client:'Клиент'};
 const {context}=harness(order,{$:id=>fields[id],modal:{querySelector:()=>null,hidden:false},readArticles:()=>[],pendingOrderCreateDrafts:new Map(),
  crypto:{randomUUID:()=>String(++nextId)},getDocFromServer:async()=>{if(fail)throw Object.assign(Error('denied'),{code:'firestore/permission-denied'});return {exists:()=>false};},
  writeBatch:()=>({set(){writes++;},async commit(){}}),closeModal(){},isOrderPaymentType,deliveryAddressLimit,mainCommentLimit,storedOrderDeliveryDetails});
 context.state.role='manager';
 vm.runInContext(between('function readOrderDeliveryFields(', 'function openNewOrder('),context);
 vm.runInContext(between('function orderToCloud(', 'function equal('),context);
 vm.runInContext(between('async function saveOrder(){', 'function appendClipboardImages('),context);
 await context.saveOrder();
 assert.equal(writes,0);
 assert.equal(fields.wizardIssue.hidden,false);
 assert.equal(fields.wizardIssueTitle.textContent,'Сервер отказал в сохранении');
 assert.equal(fields.wizardIssueCode.textContent,'Код: permission-denied');
 assert.equal(fields.modalBody.scrollTop,0);
 assert.equal(fields.orderNumber.value,'42');
 fail=false;await context.saveOrder();
 assert.equal(writes,1);
 assert.equal(context.state.orders.filter(o=>o.client==='Клиент').length,2);
 assert.equal(nextId,1);
});
test('offline creation displays a persistent explanation without sending a request',async()=>{
 const fields={orderNumber:{value:'42'},clientName:{value:'Клиент',dataset:{}},deliveryType:{value:'city'},startStatus:{value:'Создан'},
  orderPaymentType:{value:'unknown'},orderDeliveryAddress:{value:''},orderMainComment:{value:''},
  wizardIssue:{hidden:true,dataset:{}},wizardIssueTitle:{textContent:''},wizardIssueDetail:{textContent:''},wizardIssueCode:{textContent:''}};
 let calls=0;
 const {context}=harness(base(),{$:id=>fields[id],modal:{querySelector:()=>null},readArticles:()=>[],navigator:{onLine:false},
  getDocFromServer:async()=>{calls++;},isOrderPaymentType,deliveryAddressLimit,mainCommentLimit});
 vm.runInContext(between('function readOrderDeliveryFields(', 'function openNewOrder('),context);
 vm.runInContext(between('async function saveOrder(){', 'function appendClipboardImages('),context);
 await context.saveOrder();assert.equal(calls,0);assert.equal(fields.wizardIssue.hidden,false);
 assert.equal(fields.wizardIssueTitle.textContent,'Нет подключения к интернету');
});

test('saved comments and replies return to the order overview, without redirecting a different card',async()=>{
 for(const mode of ['comment','reply','left']){
  const order=base(),opened=[],scrolled=[];
  order.entries=[{id:'parent',kind:'comment',authorId:'other',text:'Вопрос'}];
  const modal={dataset:{entryDraftId:'new',replyToEntryId:mode==='reply'?'parent':'',orderCardTab:'orderCardHistory'}};
  const comment={dataset:{orderCommentId:'new'},isConnected:true,scrollIntoView(){scrolled.push('new')}};
  const fields={entryText:{value:'Ответ'},modalBody:{querySelectorAll:selector=>selector==='[data-order-comment-id]'?[comment]:[]}};
  const {context}=harness(order,{
   modal,$:id=>fields[id],pendingOrderEntryFocus:{orderId:order.id,entryId:'parent'},
   startModalSave:()=>({success(){},fail(err){throw err},finish(){},isCurrent:()=>true}),
   loadCurrentChatPeople:async()=>{},resolveOrderCommentMentions:()=>({ambiguous:[],recipients:[]}),
   uploadPhotos:async()=>[],applyCommittedOrder(){},requestAnimationFrame:fn=>fn(),
   openOrder(id,options){opened.push([id,options.tab,options.fromForm]);modal.dataset.orderCardTab=options.tab},
   runTransaction:async(db,fn)=>{
    const result=await fn({get:async path=>({exists:()=>path==='orders/'+order.id}),set(){}});
    if(mode==='left')context.selectedId='another';
    return result;
   }
  });
  vm.runInContext(between('let entrySending=false;', 'async function setStatus('),context);
  await context.saveEntry();
  assert.deepEqual(opened,mode==='left'?[]:[[order.id,'orderCardActions',true]]);
  assert.deepEqual(scrolled,mode==='left'?[]:['new']);
  if(mode!=='left')assert.equal(context.pendingOrderEntryFocus,null);
 }
});

test('mouse and touch dismiss only the outer background, protecting all order input screens',()=>{
 const listeners={};
 let form='',closes=0,cancels=0;
 const modal={hidden:false,querySelector:s=>s.split(', ').includes(form)};
 const document={addEventListener:(key,fn)=>(listeners[key]??=[]).push(fn)};
 const code=source.slice(source.indexOf('// A click covers both mouse and touch.'),source.indexOf('// Menus and popovers'));
 vm.runInNewContext(code+'})();',{document,modal,closeModal:()=>closes++});
 const click=(target,origin=target,clientX=5,pointerType='mouse')=>{
  const event={target,clientX,clientY:50,pointerType,preventDefault(){},stopImmediatePropagation(){}};
  listeners.pointerdown[0]({...event,target:origin});
  listeners.click[0](event);
 };
 click(modal);
 click(modal,modal,5,'touch');
 click({});
 click(modal,{});
 assert.equal(closes,2);
 for(form of ['#newOrderForm','#editOrderInfoForm','#orderArticlesEditor']){
  click(modal);click(modal,modal,5,'touch');
 }
 assert.equal(closes,2);
 const dialog={matches:()=>true,getBoundingClientRect:()=>({left:10,right:90,top:10,bottom:90}),close:()=>cancels++};
 click(dialog,dialog,50);
 click(dialog);
 assert.equal(cancels,1);
 assert.equal(closes,2);
 form='#entryForm';
 click(modal);
 assert.equal(closes,3);
});

test('review opens the exact defect and shows only role-appropriate actions',()=>{
 const order=base();
 order.entries=['one','two'].map(id=>({kind:'defect',id,article:'B',articleIndex:1,text:id,photos:['photo-a','photo-b']}));
 const {context}=harness(order);
 let html;
 Object.assign(context,{splitDefectDescription,esc:value=>String(value??''),fmtDateTime:()=>'today',orderPreviewSource:()=>'',button:(_,action)=>action,
  $:()=>({}),showModal(_title,body,buttons){html=body+buttons.join('');}});
 vm.runInContext(between('function unresolvedOrderDefects(', 'function openStatOrders(')+between('function defectReviewContent(', 'function snapshotDefectDecision('),context);
 context.openDefectReview('two');
 assert.match(html,/edit-defect:two/);
 assert.doesNotMatch(html,/defect-confirm|defect-cancel|defect-remove/);
 assert.match(html,/data-review-id="one"/);
 assert.match(html,/data-share-photo-group/);
 context.state.role='manager';
 context.openDefectReview('two');
 assert.match(html,/defect-confirm:two/);
 assert.match(html,/defect-remove:two/);
 assert.doesNotMatch(html,/edit-defect:|defect-confirm:one/);
 context.state.orders[0].status='Отгружен кладовщиком';
 context.openDefectReview('two');
 assert.doesNotMatch(html,/defect-confirm|defect-cancel|defect-remove/);
});

test('changed photos cannot be approved using an older review screen',async()=>{
 const order=base();
 order.status='Дефект';
 const entry={id:'entry',kind:'defect',article:'B',articleIndex:1,text:'Скол',photos:['a']};
 order.entries=[entry];
 const {context,events}=harness(order);
 context.state.role='manager';
 vm.runInContext(between('const defectDecisionFields=', 'function deleteOrder(){'),context);
 context.modal.defectReview={orderId:order.id,entryId:entry.id,content:context.defectReviewContent(entry)};
 let writes=0;
 context.runTransaction=async(_,callback)=>callback({
  get:async path=>({exists:()=>true,data:()=>path.includes('/entries/')?{...entry,photos:['b']}:order}),
  update(){writes++;}
 });
 await context.decideDefect('entry','Подтверждён');
 assert.equal(writes,0);
 assert.equal(context.state.orders[0].entries[0].decision,undefined);
 assert.ok(events.some(([type,text])=>type==='toast'&&text.includes('Дефект изменился')));
});
