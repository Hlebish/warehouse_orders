import {formatDefectDescription,assemblyProgress,buildOrderHistory,getOrderCreator,getLatestOrderEvent,orderWorkflowTimes,formatWorkflowDuration} from '../order-history.mjs';
import {orderDeliveryLabels,orderPaymentLabel,storedOrderDeliveryDetails} from '../order-delivery.mjs';
import {mapArticleQuery} from '../warehouse-map-panel.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {orderEditSnapshot,assertOrderUnchanged} from '../editing-state.mjs';
import {areOrderArticlesReady,canTransitionOrderStatus} from '../order-workflow.mjs';

const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const between=(start,end)=>{
  const a=source.indexOf(start),b=source.indexOf(end,a);
  assert.ok(a>=0&&b>a,'Missing source boundary: '+start);
  return source.slice(a,b);
};
const clone=value=>JSON.parse(JSON.stringify(value));
const base=()=>({id:'order-1',number:'101',status:'Создан',entries:[],articles:[
  {article:'A',quantity:1,collected:true},{article:'B',quantity:2,collected:false}
]});

// Execute the actual browser handlers against an atomic document store. A retry
// discards all writes from its previous attempt, just as a Firestore transaction.
function harness(order=base(),options={}){
  const parent=clone(order);delete parent.entries;
  const store=new Map([['orders/'+order.id,parent]]),attempts=[],effects=[];
  let sequence=0,tick=0;
  for(const entry of order.entries||[])store.set(`orders/${order.id}/entries/${entry.id}`,clone(entry));
  const context={formatDefectDescription,
    areOrderArticlesReady,
    state:{role:'warehouse',orders:[clone(order)]},selectedId:order.id,
    signedInUser:{uid:'warehouse-worker'},canManageUsers:false,profileName:'Анна',roles:{warehouse:'Кладовщик'},
    db:{},auth:{currentUser:{uid:'warehouse-worker'}},serverCache:new Map(),pendingOrderData:new Map(),
    modal:{hidden:false,dataset:{orderDetail:order.id}},console:{error(){},warn(){}},
    crypto:{randomUUID:()=>`event-${++sequence}`},doc:(_db,...parts)=>parts.join('/'),
    isoNow:()=>new Date(Date.UTC(2026,10,17,12,0,tick++)).toISOString(),
    isShipmentLocked:value=>['Отгружен кладовщиком','Клиент забрал самовывозом'].includes(value.status),
    render:()=>effects.push(['render']),openOrder:()=>effects.push(['open']),saveOrdersCache:()=>effects.push(['cache']),
    toast:message=>effects.push(['toast',message]),writeAudit:async(...args)=>effects.push(['audit',...args]),
    queuePush:async(...args)=>effects.push(['push',...args])
  };
  context.runTransaction=async(_db,callback)=>{
    for(let attempt=0;;attempt++){
      const operations=[];
      const result=await callback({
        get:async ref=>{
          assert.equal(operations.length,0,'Transaction must read before writing');
          const data=store.get(ref);
          return {exists:()=>!!data,data:()=>clone(data)};
        },
        update:(ref,value)=>operations.push({method:'update',ref,value:clone(value)}),
        set:(ref,value)=>operations.push({method:'set',ref,value:clone(value)})
      });
      attempts.push(operations);
      if(options.retryOnce&&attempt===0){
        Object.assign(store.get('orders/'+order.id),clone(options.retryOnce));
        continue;
      }
      if(options.rejectEntryWrite&&operations.some(op=>op.ref.includes('/entries/'))){
        throw Object.assign(new Error('Entry permission denied'),{code:'permission-denied'});
      }
      for(const operation of operations){
        store.set(operation.ref,operation.method==='update'?{...store.get(operation.ref),...operation.value}:operation.value);
      }
      return result;
    }
  };
  vm.createContext(context);
  vm.runInContext(between('function entryToCloud(', 'function entryFromCloud('),context);
  vm.runInContext(between('function normalizeArticles(', 'function parseOrderClipboardText('),context);
  vm.runInContext(between('function isArticleRemovedByDefect(', 'async function saveArticles('),context);
  // Simulate accepting a camera shot and wait for its asynchronous change handler.
  let picker;
  context.document={createElement:()=>picker={setAttribute(){},click(){},files:[{name:'camera.jpg'}]}};
  context.uploadPhotos=async(id,entry)=>['https://photos.test/'+id+'/'+entry];
  context.assertPhotoSession=uid=>assert.equal(uid,context.signedInUser.uid);
  const toggle=context.toggleArticleCollected;
  context.toggleArticleCollected=async index=>{
    picker=null;
    await toggle(index);
    if(picker)await picker.onchange();
  };

  return {
    context,store,attempts,effects,
    remote:()=>store.get('orders/'+order.id),
    entries:()=>[...store.entries()].filter(([key])=>key.startsWith(`orders/${order.id}/entries/`)).map(([,entry])=>entry)
  };
}

test('last collected position commits its action and assembled milestone with the order',async()=>{
  const h=harness();await h.context.toggleArticleCollected(1);
  assert.equal(h.remote().status,'Собран');
  assert.equal(h.remote().articles[1].collected,true);
  assert.equal(h.attempts.length,1);
  assert.deepEqual(h.attempts[0].map(op=>op.method),['update','set','set','set']);
  const events=h.entries();assert.equal(events.length,3);
  assert.equal(events[0].text,'Начата сборка заказа.');
  assert.equal(h.remote().assemblyInProgress,false);assert.equal(h.remote().assemblyStartedAt,h.remote().assembledAt);
  assert.equal(events[1].article,'B');assert.equal(events[1].articleIndex,1);
  assert.match(events[1].text,/Артикул B: собран/);
  assert.match(events[2].text,/^Заказ собран\./);
  for(const event of events){
    assert.equal(event.kind,'system');assert.equal(event.authorId,'warehouse-worker');
    assert.equal(event.authorName,'Анна');assert.equal(event.createdAt,h.remote().assembledAt);
  }
  assert.equal(h.context.state.orders[0].entries.length,3);
  assert.equal(h.context.serverCache.get('order-1').entries.length,3);
});

test('transaction retry preserves another worker collection and uses stable event ids',async()=>{
  const order=base();order.articles[0].collected=false;
  const h=harness(order,{retryOnce:{articles:[{article:'A',quantity:1,collected:true},{article:'B',quantity:2,collected:false}]}});
  await h.context.toggleArticleCollected(1);
  assert.equal(h.attempts.length,2);
  assert.equal(h.remote().status,'Собран');assert.equal(h.remote().articles[0].collected,true);
  const firstId=h.attempts[0].find(op=>op.method==='set').ref;
  assert.equal(h.attempts[1].find(op=>op.method==='set').ref,firstId);
  assert.equal(h.entries().length,3);assert.equal(h.context.state.orders[0].entries.length,3);
  assert.equal(h.effects.filter(effect=>effect[0]==='push').length,1);
});

test('uncollecting and assembling again retain both milestone cycles',async()=>{
  const order=base();order.status='Собран';order.assembledAt='2026-11-16T10:00:00Z';
  order.articles[1].collected=true;
  order.entries=[{id:'old-assembly',kind:'system',text:'Заказ собран.',createdAt:order.assembledAt,authorId:'previous-worker',author:'Олег'}];
  const h=harness(order);await h.context.toggleArticleCollected(1);
  assert.equal(h.remote().status,'Создан');assert.equal(h.remote().assembledAt,'');
  await h.context.toggleArticleCollected(1);
  assert.equal(h.remote().status,'Собран');assert.equal(h.entries().length,6);
  assert.equal(h.entries().filter(event=>/^Заказ собран\./.test(event.text)).length,2);
  assert.equal(h.entries().filter(event=>/^Заказ возвращён в сборку\./.test(event.text)).length,1);
  assert.equal(h.entries()[0].authorId,'previous-worker');
});

test('the remaining position completes assembly after a defect was approved',async()=>{
  const order=base();
  order.articles[0].collected=false;
  order.entries=[{id:'defect',kind:'defect',articleIndex:0,decision:'Подтверждён'}];
  const h=harness(order);
  await h.context.toggleArticleCollected(1);
  assert.equal(h.remote().status,'Собран');
  assert.equal(h.remote().articles[0].collected,false);
});

test('denied history write rolls back collection and leaves local state untouched',async()=>{
  const order=base(),h=harness(order,{rejectEntryWrite:true});
  await h.context.toggleArticleCollected(1);
  assert.equal(h.remote().status,'Создан');assert.equal(h.remote().articles[1].collected,false);
  assert.deepEqual(clone(h.context.state.orders[0]),order);assert.equal(h.entries().length,0);
  assert.equal(h.effects.some(effect=>['audit','push','cache'].includes(effect[0])),false);
});

test('a transaction retry finding the desired collection already saved adds no duplicate event',async()=>{
  const h=harness(base(),{retryOnce:{status:'Собран',articles:[{article:'A',quantity:1,collected:true},{article:'B',quantity:2,collected:true}]}});
  await h.context.toggleArticleCollected(1);
  assert.equal(h.attempts.length,2);assert.equal(h.attempts[1].length,0);
  assert.equal(h.entries().length,0);assert.equal(h.effects.some(effect=>effect[0]==='audit'),false);
});

test('each start, finish and restart gets an actor and time without claiming assembled status',async()=>{
  const h=harness();
  await h.context.toggleAssemblyProgress();await h.context.toggleAssemblyProgress();await h.context.toggleAssemblyProgress();
  const events=h.entries();assert.equal(events.length,3);
  assert.deepEqual(events.map(event=>event.text),['Начата сборка заказа.','Сборка заказа завершена.','Начата сборка заказа.']);
  assert.equal(new Set(events.map(event=>event.createdAt)).size,3);
  assert.equal(h.remote().status,'Создан');assert.equal(h.remote().assemblyInProgress,true);
  assert.equal(h.remote().assemblyStartedAt,events[0].createdAt);
  assert.equal(h.context.state.orders[0].entries.length,3);
  for(const event of events){assert.equal(event.authorId,'warehouse-worker');assert.equal(event.authorName,'Анна');}
});

test('assembly progress retries commit only one event with one stable id',async()=>{
  const h=harness(base(),{retryOnce:{client:'Updated by another worker'}});
  await h.context.toggleAssemblyProgress();
  assert.equal(h.attempts.length,2);assert.equal(h.entries().length,1);
  assert.equal(h.attempts[0][1].ref,h.attempts[1][1].ref);
  assert.equal(h.remote().client,'Updated by another worker');
  assert.equal(h.remote().assemblyStartedAt,h.entries()[0].createdAt);
});

test('denied assembly event leaves both remote and local progress unchanged',async()=>{
  const order=base(),h=harness(order,{rejectEntryWrite:true});
  await h.context.toggleAssemblyProgress();
  assert.equal(h.remote().assemblyInProgress,undefined);assert.equal(h.entries().length,0);
  assert.deepEqual(clone(h.context.state.orders[0]),order);
  assert.equal(h.effects.some(effect=>['audit','push','cache','open'].includes(effect[0])),false);
});

test('assembly progress rechecks shipment on the server before writing',async()=>{
  const h=harness();h.remote().status='Клиент забрал самовывозом';
  await h.context.toggleAssemblyProgress();
  assert.equal(h.remote().assemblyInProgress,undefined);assert.equal(h.entries().length,0);
  assert.equal(h.effects.some(effect=>effect[0]==='audit'),false);
});

test('concurrent local toggles share a guard until the transaction commits',async()=>{
  const h=harness();let release;
  const original=h.context.runTransaction;
  h.context.runTransaction=async(...args)=>{await new Promise(resolve=>{release=resolve;});return original(...args);};
  const first=h.context.toggleAssemblyProgress();
  await h.context.toggleAssemblyProgress();await h.context.toggleArticleCollected(1);
  assert.equal(h.entries().length,0);assert.equal(h.context.state.orders[0].assemblyInProgress,undefined);
  release();await first;
  assert.equal(h.entries().length,1);assert.equal(h.attempts.length,1);
});

function prepareClientLink(h){
  const c=h.context;
  c.clients=[{id:'client-1',name:'Клиент'}];c.clientLinksInFlight=new Set();
  c.$=()=>null;c.modal.querySelectorAll=()=>[];
  c.canEditOrder=value=>!c.isShipmentLocked(value);c.openClientCardByName=async()=>{};
  h.store.set('clients/client-1',{name:'Клиент'});
  vm.runInContext(between('function applyCommittedOrder(', 'async function commitOrderEdit('),c);
  vm.runInContext(between('async function chooseOrderClientRecord(', 'async function openClientsDirectory('),c);
}

test('client link selection commits the factual actor entry with its chosen client',async()=>{
  const h=harness(base(),{retryOnce:{updatedAt:'other-worker-update'}});prepareClientLink(h);
  await h.context.chooseOrderClientRecord('client-1','order-1');
  assert.equal(h.remote().clientId,'client-1');assert.equal(h.entries().length,1);
  assert.match(h.entries()[0].text,/Выбрана карточка клиента: Клиент/);
  assert.equal(h.entries()[0].authorId,'warehouse-worker');
  assert.equal(h.entries()[0].createdAt,h.remote().updatedAt);
  assert.equal(h.attempts[0][1].ref,h.attempts[1][1].ref);
  assert.equal(h.context.state.orders[0].clientId,'client-1');
  assert.equal(h.context.state.orders[0].entries.length,1);
  assert.deepEqual(h.effects.find(effect=>effect[0]==='audit').slice(1),['Выбрана карточка клиента','Клиент','order-1']);
});

test('client selection cannot commit when its history entry is denied',async()=>{
  const order=base(),h=harness(order,{rejectEntryWrite:true});prepareClientLink(h);
  await h.context.chooseOrderClientRecord('client-1','order-1');
  assert.equal(h.remote().clientId,undefined);assert.equal(h.entries().length,0);
  assert.deepEqual(clone(h.context.state.orders[0]),order);
  assert.equal(h.effects.some(effect=>effect[0]==='audit'),false);
});

function prepareDefectEdit(h){
  const c=h.context,order=c.state.orders[0],entry=order.entries[0];
  c.canEditOrder=value=>!c.isShipmentLocked(value);c.assertOrderUnchanged=assertOrderUnchanged;
  c.modal.dataset.editDefectId=entry.id;c.modal.dataset.orderBaseline=JSON.stringify(orderEditSnapshot(order));
  c.modal.dataset.defectEditBaseline=JSON.stringify({article:entry.article,articleIndex:entry.articleIndex,text:entry.text,photos:entry.photos||[],decision:entry.decision||''});
  c.$=id=>({editDefectArticleIndex:{value:'1'},editDefectText:{value:'Уточнённое описание'},editDefectPhotos:{files:[]}})[id];
  c.filesForInput=()=>[];c.uploadPhotos=async()=>[];c.readPhotos=async()=>[];
  c.startModalSave=()=>({success:()=>h.effects.push(['success']),fail:()=>h.effects.push(['fail']),finish(){},isCurrent:()=>false});
  vm.runInContext(between('function applyCommittedOrder(', 'async function commitOrderEdit('),c);
  vm.runInContext(between('async function saveDefectEdit(', 'async function saveOrder('),c);
}
const orderWithDefect=()=>({...base(),entries:[{id:'defect-1',kind:'defect',article:'A',articleIndex:0,text:'Первое описание',photos:[],authorId:'original-worker',author:'Олег',createdAt:'2026-11-16T10:00:00Z'}]});

test('defect edit preserves its original author and adds a separate editing event atomically',async()=>{
  const h=harness(orderWithDefect());prepareDefectEdit(h);await h.context.saveDefectEdit();
  const defect=h.store.get('orders/order-1/entries/defect-1');
  assert.equal(defect.text,'Уточнённое описание');assert.equal(defect.article,'B');
  assert.equal(defect.authorId,'original-worker');assert.equal(h.entries().length,2);
  const event=h.entries().find(entry=>entry.kind==='system');
  assert.match(event.text,/Описание дефекта изменено.*B.*Уточнённое описание/);
  assert.equal(event.authorId,'warehouse-worker');assert.equal(event.authorName,'Анна');
  assert.deepEqual(h.attempts[0].map(op=>op.method),['update','set']);
  assert.equal(h.context.state.orders[0].entries.length,2);
  assert.equal(h.context.state.orders[0].entries[0].text,'Уточнённое описание');
});

test('failed editing event rolls back the defect update and retains the original local history',async()=>{
  const order=orderWithDefect(),h=harness(order,{rejectEntryWrite:true});prepareDefectEdit(h);
  await h.context.saveDefectEdit();
  assert.equal(h.store.get('orders/order-1/entries/defect-1').text,'Первое описание');
  assert.equal(h.entries().length,1);assert.deepEqual(clone(h.context.state.orders[0]),order);
  assert.equal(h.effects.some(effect=>['audit','success'].includes(effect[0])),false);
});

function prepareHistoryDeletion(h,failCommit=false){
  const c=h.context;c.state.role='director';
  c.serverCache.set('order-1',clone(c.state.orders[0]));
  c.writeBatch=()=>{
    const operations=[];
    return {
      delete:ref=>operations.push({method:'delete',ref}),
      set:(ref,value)=>operations.push({method:'set',ref,value:clone(value)}),
      commit:async()=>{
        h.attempts.push(operations);
        if(failCommit)throw new Error('offline');
        for(const operation of operations){
          if(operation.method==='delete')h.store.delete(operation.ref);
          else h.store.set(operation.ref,operation.value);
        }
      }
    };
  };
  vm.runInContext(between('function applyCommittedOrder(', 'async function commitOrderEdit('),c);
  vm.runInContext(between('async function confirmDeleteEntry(', 'async function confirmDelete(){'),c);
}
const orderWithComment=()=>({...base(),entries:[{id:'comment-1',kind:'comment',text:'Удаляемое содержимое',authorId:'original-worker',author:'Олег',createdAt:'2026-11-16T10:00:00Z'}]});

test('history deletion atomically removes content and leaves a factual actor event',async()=>{
  const h=harness(orderWithComment());prepareHistoryDeletion(h);await h.context.confirmDeleteEntry('comment-1');
  assert.equal(h.store.has('orders/order-1/entries/comment-1'),false);
  assert.equal(h.entries().length,1);assert.deepEqual(h.attempts[0].map(op=>op.method),['delete','set']);
  const event=h.entries()[0];assert.equal(event.kind,'system');assert.match(event.text,/Удалена запись заказа: комментарий/);
  assert.doesNotMatch(event.text,/Удаляемое содержимое/);assert.equal(event.authorId,'warehouse-worker');
  assert.equal(h.context.state.orders[0].entries.length,1);
  assert.equal(h.context.state.orders[0].entries[0].id,'event-1');
  assert.equal(h.context.serverCache.get('order-1').entries[0].id,'event-1');
});

test('failed deletion batch preserves the original content and adds no removal event',async()=>{
  const order=orderWithComment(),h=harness(order);prepareHistoryDeletion(h,true);
  await h.context.confirmDeleteEntry('comment-1');
  assert.equal(h.entries().length,1);assert.equal(h.entries()[0].text,'Удаляемое содержимое');
  assert.deepEqual(clone(h.context.state.orders[0]),order);
  assert.deepEqual(clone(h.context.serverCache.get('order-1')),order);
  assert.equal(h.effects.some(effect=>effect[0]==='audit'),false);
});

async function markEditor(count=2){
 const element=()=>({listeners:{},addEventListener(name,fn){this.listeners[name]=fn},setAttribute(k,v){this[k]=v}});
 const arcs=[],lines=[],events=[];
 const ctx={fillRect(){},drawImage(){arcs.length=lines.length=0;},beginPath(){},arc(x,y,radius){arcs.push({x,y,radius})},
  moveTo(x,y){lines.push(['M',x,y])},lineTo(x,y){lines.push(['L',x,y])},stroke(){}};
 const canvas={...element(),getContext:()=>ctx,getBoundingClientRect:()=>({left:10,top:10,width:600,height:500}),
  setPointerCapture(id){this.captured=id},toBlob(fn){fn({size:123})}};
 const size={...element(),value:'15'},output={},undo=element(),save=element(),copy=element(),arrow=element();
 const controls={'canvas':canvas,'[data-circle-size]':size,'[data-circle-size-value]':output,
  '[data-undo]':undo,'[data-save]':save,'[data-copy]':copy,'[data-arrow]':arrow};
 const editor={...element(),isConnected:true,querySelector:key=>controls[key]??=element(),showModal(){this.open=true},close(){this.open=false}};
 const files=Array.from({length:count},(_,i)=>({name:i+'.jpg'}));
 const input={files,isConnected:true,closest:()=>({append(){}}),dispatchEvent:e=>events.push(e.type)};
 const context={entrySending:false,filesForInput:input=>input.files,toast(){},Event,
  File:class{constructor(blobs,name){this.name=name}},DataTransfer:class{files=[];items={add:f=>this.files.push(f)}},
  document:{createElement:()=>editor},Image:class{naturalWidth=1200;naturalHeight=1000;async decode(){}},
  URL:{createObjectURL:()=> 'blob:photo',revokeObjectURL(){}}};
 vm.createContext(context);vm.runInContext(between('async function annotateDefectPhoto(', 'function addDefectDraft('),context);
 await context.annotateDefectPhoto(input,1);
 return {canvas,size,output,arcs,lines,undo,save,copy,arrow,files,input,events,ctx};
}

test('defect slider resizes the last circle only and sets the next diameter',async()=>{
 const {canvas,size,output,arcs,undo,copy,input,files}=await markEditor();
 canvas.onclick({clientX:110,clientY:110});
 assert.deepEqual(arcs,[{x:200,y:200,radius:75}]);
 size.value='50';size.listeners.input();
 assert.equal(output.textContent,'50%');assert.equal(arcs[0].radius,250);
 canvas.onclick({clientX:410,clientY:310});
 assert.deepEqual(arcs.map(mark=>mark.radius),[250,250]);
 size.value='80';size.listeners.input();
 assert.deepEqual(arcs.map(mark=>mark.radius),[250,400]);
 undo.onclick();
 assert.deepEqual(arcs.map(mark=>mark.radius),[250]);assert.equal(size.value,'50');
 await copy.onclick();
 assert.equal(input.files.length,3);
 assert.equal(input.files[1],files[1]);
});

test('touch arrow points to the release, supports cancellation, and applies only to the chosen attachment at the limit',async()=>{
 const {canvas,arcs,lines,arrow,undo,copy,save,files,input,events,ctx}=await markEditor(5);
 assert.equal(copy.hidden,true);
 canvas.onclick({clientX:310,clientY:210});
 arrow.onclick();
 const start={button:0,pointerId:9,clientX:60,clientY:60};
 const end={pointerId:9,clientX:410,clientY:310,type:'pointerup'};
 canvas.onpointerdown(start);
 canvas.onpointercancel({...end,type:'pointercancel'});
 assert.equal(lines.length,0);
 canvas.onpointerdown(start);canvas.onpointerup(end);
 assert.deepEqual(lines.slice(0,2),[['M',100,100],['L',800,600]]);
 assert.equal(lines.length,6);assert.equal(arcs.length,1);
 assert.equal(ctx.strokeStyle,'#ff1829');assert.ok(ctx.lineWidth<=4);
 undo.onclick();assert.equal(lines.length,0);assert.equal(arcs.length,1);
 canvas.onpointerdown(start);canvas.onpointerup(end);
 await save.onclick();
 assert.equal(input.files.length,5);
 assert.match(input.files[1].name,/^Дефект-/);
 for(const i of [0,2,3,4])assert.equal(input.files[i],files[i]);
 assert.deepEqual(events,['change']);
});

test('two order card tabs support keyboard and shortcut navigation',()=>{
 const controls=['orderCardActions','orderCardHistory'].map(orderJump=>({dataset:{orderJump},setAttribute(key,val){this[key]=val;},focus(){this.focused=true;}}));
 const shortcut={dataset:{orderOpenTab:'orderCardHistory'},hasAttribute:()=>false};
 const nav={querySelectorAll:()=>controls},body={scrollTop:100,querySelectorAll:()=>[shortcut]};
 const targets=Object.fromEntries(controls.map(control=>[control.dataset.orderJump,{hidden:true}]));
 const modal={dataset:{}};
 const context={$:key=>({modalBody:body,orderCardJump:nav,...targets})[key],modal};
 vm.createContext(context);vm.runInContext(between('function setOrderCardTab(', 'function renderOrderHistoryItem('),context);
 context.wireOrderCardNavigation('orderCardActions');
 assert.equal(modal.dataset.orderCardTab,'orderCardActions');
 assert.deepEqual(Object.values(targets).map(x=>x.hidden),[false,true]);
 assert.deepEqual(controls.map(x=>x['aria-selected']),['true','false']);
 assert.deepEqual(controls.map(x=>x.tabIndex),[0,-1]);
 assert.equal(body.scrollTop,100,'restoring a selected tab must not reset the scroll');
 shortcut.onclick();
 assert.deepEqual(Object.values(targets).map(x=>x.hidden),[true,false]);
 assert.equal(controls[1].focused,true);
 assert.equal(body.scrollTop,0);
 let prevented=false;controls[1].onkeydown({key:'ArrowRight',preventDefault(){prevented=true;}});
 assert.equal(prevented,true);assert.equal(modal.dataset.orderCardTab,'orderCardActions');
 controls[1].onclick();assert.deepEqual(Object.values(targets).map(x=>x.hidden),[true,false]);
 assert.equal(context.setOrderCardTab('unknown'),false);
});

test('real order-card rendering retains all actions and keeps the active tab across data refreshes',()=>{
 const order={...base(),client:'Клиент <пример>',deliveryType:'city',paymentType:'bank_transfer',deliveryAddress:'Адрес',mainComment:'Комментарий',author:'Анна',createdAt:'2026-12-05T12:00:00Z',entries:[{id:'comment-1',kind:'comment',text:'Проверить упаковку',author:'Анна',createdAt:'2026-12-05T12:02:00Z'},{id:'comment-2',kind:'comment',text:'Позвонить клиенту',author:'Иван',createdAt:'2026-12-05T12:03:00Z'},{id:'system-1',kind:'system',text:'Служебное событие',createdAt:'2026-12-05T12:04:00Z'}]};
 order.entries.reverse(); // Simulate newest-first input from the server.
 const modal={hidden:true,dataset:{}},body={scrollTop:0},title={textContent:''},management={open:false},rendered=[];
 const esc=s=>String(s??'').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const context={
  $,modal,state:{orders:[order],role:'warehouse'},selectedId:null,pendingOrderEntryFocus:null,signedInUser:{uid:'worker'},entryUnsubscribes:new Map(),
  orderReturnModalSnapshot:null,canManageUsers:false,staffDirectory:new Map(),serverEntriesLoaded:new Set([order.id]),document:{activeElement:null},
  watchOrderEntries(){},isManagerRole:()=>context.state.role==='manager',hasPendingDefect:o=>o.entries.some(e=>e.kind==='defect'&&!e.decision),
  isShipmentLocked:o=>o.status==='Отгружен кладовщиком',canTransitionOrderStatus,esc,button:(label,action,cls='small-button')=>'<button data-action="'+action+'" class="'+cls+'">'+label+'</button>',
  assemblyProgress,buildOrderHistory,getOrderCreator,getLatestOrderEvent,orderWorkflowTimes,formatWorkflowDuration,mapArticleQuery,orderDeliveryLabels,orderPaymentLabel,storedOrderDeliveryDetails,
  statusPill:s=>'<span>'+s+'</span>',assemblyIndicator:()=>'',fmtDateTime:()=> '05.12.2026',plural:(n,a,b,c)=>c,
  renderOrderHistoryItem:(e,o,opts)=>'<article '+(opts.overview?'data-order-comment-id':'data-order-history-id')+'="'+e.id+'">'+esc(e.text||e.title)+'</article>',loadWarehouseMapAddresses(){},focusPendingOrderEntry(){},
  showModal(t,html,foot){title.textContent=t;modal.hidden=false;rendered.push({html,foot});},
  wireOrderCardNavigation(tab){modal.dataset.orderCardTab=tab;},wireHistoryFilters(){}
 };
 function $(id){return {modalBody:body,modalTitle:title,orderCardManagement:management}[id]||null;}
 vm.createContext(context);vm.runInContext(between('function canQuickShipOrder(', 'function orderDeliveryFields('),context);vm.runInContext(between('function orderCardIcon(', 'function openOrderActionCategory('),context);
 vm.runInContext(between('function unresolvedOrderDefects(', 'function statOrderMatches('),context);
 vm.runInContext(between('function collectionPhotosHtml(', 'function toggleArticleCollected('),context);
 context.openOrder(order.id);
 assert.equal(modal.dataset.orderCardTab,'orderCardActions');
 const first=rendered.at(-1);
 for(const panel of ['orderCardActions','orderCardArticles','orderCardHistory'])assert.match(first.html,new RegExp('id="'+panel+'"'));
 for(const action of ['toggle-collected:0','show-on-map','article-defect-history:0','open-pick-route','open-warehouse-actions','open-edit-menu','open-return','add-defect:0','add-defect:1'])assert.match(first.html,new RegExp('data-action="'+action+'"'));
 assert.match(first.html,/detail-client-link[^>]*>Клиент &lt;пример&gt;/);
 assert.doesNotMatch(first.html,/order-card-start|order-latest-event|assemblyArticleSearch|data-action="(?:toggle-assembly|add-defect)"/);
 assert.match(first.html,/order-card-heading[\s\S]*id="orderCardManagement"[\s\S]*order-card-progress[\s\S]*id="orderCardJump"/);
 assert.equal((first.html.match(/id="orderCardManagement"/g)||[]).length,1);
 const overview=first.html.split('id="orderCardActions" class=')[1].split('id="orderCardHistory" class=')[0];
 assert.match(overview,/order-delivery-summary[\s\S]*id="orderCardArticles"[\s\S]*data-assembly-state="remaining"[\s\S]*order-card-comments[\s\S]*data-order-comment-id="comment-1"[\s\S]*data-order-comment-id="comment-2"/);
 assert.doesNotMatch(overview,/data-order-history-id|Служебное событие|Состав заказа|assemblyFilter|assemblyMatches|data-assembly-filter/);
 assert.match(overview,/id="orderCardArticles"[\s\S]*data-action="open-pick-route"[\s\S]*data-assembly-state="ready"[\s\S]*data-assembly-state="remaining"/);
 assert.equal((first.html.match(/role="tab"/g)||[]).length,2);
 assert.equal((first.html.match(/role="tabpanel"/g)||[]).length,2);
 const history=first.html.split('id="orderCardHistory" class=')[1];
 for(const id of ['comment-1','comment-2','system-1'])assert.match(history,new RegExp('data-order-history-id="'+id+'"'));
 assert.doesNotMatch(history,/data-order-comment-id/);
 assert.match(first.foot.join(''),/data-action="add-comment"/);
 assert.match(first.foot.join(''),/data-action="set-shipped"[^>]*order-card-ship-button/);
 assert.doesNotMatch(first.foot.join(''),/data-action="close"/);
 assert.match(overview,/<details class="order-article-menu">[\s\S]*data-action="article-defect-history:0"/);
 assert.match(overview,/id="orderCardArticlesTitle">Товары/);
 assert.equal(context.orderArticleDisplay('KH8118 900 Бампер передній').code,'KH8118 900');
 assert.equal(context.orderArticleDisplay('KH8118 900 Бампер передній').description,'Бампер передній');
 assert.equal(context.orderArticleDisplay('APBM2802A').code,'APBM2802A');
 assert.equal(context.orderArticleDisplay('APBM2802A').description,'');

 assert.doesNotMatch(first.html,/data-action="open-manager-actions"/);
 modal.dataset.orderCardTab='orderCardArticles';body.scrollTop=250;context.openOrder(order.id);
 assert.equal(modal.dataset.orderCardTab,'orderCardActions');assert.equal(body.scrollTop,250);
 context.pendingOrderEntryFocus={orderId:order.id,entryId:'entry-1'};context.openOrder(order.id);
 assert.equal(modal.dataset.orderCardTab,'orderCardHistory');assert.equal(body.scrollTop,0);
 context.pendingOrderEntryFocus=null;order.articles[0].collected=false;context.state.role='manager';order.entries=[{id:'defect',kind:'defect',articleIndex:1,article:'B',text:'Скол',createdAt:'2026-12-05T12:05:00Z'}];
 context.openOrder(order.id);
 const manager=rendered.at(-1).html;
 assert.match(manager,/class="damage-alert"[\s\S]*?data-review-id="defect">Открыть дефекты<\/button>/);
 assert.match(manager,/data-review-id="defect">Рассмотреть дефект<\/button>/);
 assert.match(manager,/data-action="open-manager-actions"/);
 assert.match(manager,/data-action="toggle-collected:0"/);
 assert.match(manager,/data-action="collect-gallery:0"/);
 assert.doesNotMatch(manager,/data-action="delete-order"/);
});


test('automatic map start is idempotent, and the first and last checks keep one start event',async()=>{
 const order=base();order.articles[0].collected=false;
 const h=harness(order);
 await h.context.toggleAssemblyProgress(order.id,0);
 await h.context.toggleAssemblyProgress(order.id,1);
 assert.equal(h.remote().assemblyInProgress,true);
 assert.equal(h.entries().filter(e=>e.text==='Начата сборка заказа.').length,1);
 await h.context.toggleArticleCollected(0);
 assert.equal(h.remote().assemblyInProgress,true);
 await h.context.toggleArticleCollected(1);
 assert.equal(h.remote().assemblyInProgress,false);
 assert.equal(h.remote().status,'Собран');
 assert.equal(h.entries().filter(e=>e.text==='Начата сборка заказа.').length,1);
});
test('map start ignores completed positions, old orders even for admins, and unauthorized roles',async()=>{
 for(const status of ['Собран','Отгружен кладовщиком','Клиент забрал самовывозом','Отменён','Отменен','Перенесен','Возврат']){
  const order=base();order.status=status;const h=harness(order);h.context.canManageUsers=true;
  await h.context.toggleAssemblyProgress(order.id,1);assert.equal(h.entries().length,0,status);
 }
 const h=harness();await h.context.toggleAssemblyProgress('order-1',0);assert.equal(h.entries().length,0);
 h.context.state.role='manager';await h.context.toggleAssemblyProgress('order-1',1);assert.equal(h.entries().length,0);
});
test('server retry noticing a different worker already started assembly does not duplicate the event',async()=>{
 const h=harness(base(),{retryOnce:{assemblyInProgress:true,assemblyStartedBy:'another-worker'}});
 await h.context.toggleAssemblyProgress('order-1',1);
 assert.equal(h.entries().length,0);assert.equal(h.attempts[1].length,0);
});
test('first check starts assembly without a map and all ready positions finish without overriding manager status',async()=>{
 const order=base();order.status='Одобрен на отгрузку клиенту';order.articles[0].collected=false;
 const h=harness(order);
 await h.context.toggleArticleCollected(0);
 assert.equal(h.remote().assemblyInProgress,true);
 await h.context.toggleArticleCollected(1);
 assert.equal(h.remote().assemblyInProgress,false);assert.equal(h.remote().status,order.status);
 assert.deepEqual(h.entries().filter(e=>/сборка заказа/i.test(e.text)).map(e=>e.text),['Начата сборка заказа.','Сборка заказа завершена.']);
});

test('simultaneous first and last check history puts the start before the completion even after reload',async()=>{
 const h=harness();await h.context.toggleArticleCollected(1);
 const events=buildOrderHistory({...h.remote(),entries:h.entries().reverse()});
 const kinds=events.map(e=>e.kind);
 assert.ok(kinds.indexOf('assembly-started')<kinds.indexOf('assembled'));
 assert.equal(orderWorkflowTimes(events).assembly,0);
});

test('opening the 3D map waits for the auto-start write on mobile and keeps desktop popup synchronous',async()=>{
 const actions=[];let phone=true,release;
 const context={mapArticleQuery:s=>s,toast(){},isPhoneDevice:()=>phone,window:{open:(...args)=>actions.push(['open',...args])},state:{role:'warehouse'},canManageUsers:false,selectedId:'order-1',signedInUser:{uid:'worker'},location:{origin:'https://example.com',assign:url=>actions.push(['navigate',url])},warehouseMapPageUrl:()=>'/mobile-map',warehouseMapUrl:()=>'/desktop-map',toggleAssemblyProgress:async(id,index)=>{actions.push(['start',id,index]);await new Promise(r=>{release=r;});}};
 vm.createContext(context);vm.runInContext(between('async function showArticleOnMap(', 'const ordersCacheKey='),context);
 const pending=context.showArticleOnMap('A',[],0);
 assert.deepEqual(actions,[['start','order-1',0]]);
 release();await pending;assert.deepEqual(actions.at(-1),['navigate','/mobile-map']);
 phone=false;actions.length=0;await context.showArticleOnMap('A',[],0);
 assert.equal(actions[0][0],'open');assert.deepEqual(actions[1],['start','order-1',0]);release();
});
