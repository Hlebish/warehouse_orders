'use strict';

// One searchable document per order. All reads during a search are indexed
// equality/array-contains queries, never a scan of the orders collection.
const COLLECTION = 'orderHistorySearchV1';
const STATE = 'orderHistoryIndexState/v1';
const normalize = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
const words = value => normalize(value).split(/\s+/).filter(Boolean);
const matches = (text, query) => words(query).every(word => text.includes(word));

function articleKey(value) {
  const raw=String(value||'').normalize('NFKC').trim(),text=raw.toUpperCase();
  const ap=text.match(/^A[ \t-]*P[ \t-]*[A-Z][ \t-]*[A-Z][ \t-]*\d(?:[ \t-]*\d)*(?:[A-Z][A-Z0-9]*|-[A-Z][A-Z0-9]*|[ \t-]+[A-Z]\d*(?![A-Z0-9]))?/);
  const code=[];
  for(const part of raw.split(/\s+/).filter(Boolean)){
    if(code.length&&!/\d/.test(part)&&!/^[A-ZА-ЯІЇЄҐ]{1,4}$/u.test(part))break;
    code.push(part);
  }
  return (ap?.[0]||code.join(' ').toUpperCase()).replace(/[^\p{L}\p{N}]/gu,'');
}

const delivery={city:'Доставка по городу',post:'Доставка почтой',pickup:'Самовывоз',kamyanske:'Доставка в Камянское'};
const payment={on_delivery:'По факту',bank_transfer:'На рахунок',deferred:'Отсрочка платежа',cashless:'Безналичные',unknown:'Неизвестно'};
const titles={created:'Заказ создан',comment:'Комментарий',defect:'Добавлен дефект',question:'Вопрос по заказу',decision:'Решение по заказу',viewed:'Заказ просмотрен',edited:'Данные заказа изменены',status:'Статус заказа изменён',system:'Событие заказа',return:'Оформлен возврат','defect-decision':'Решение по дефекту','assembly-started':'Начата сборка заказа','assembly-finished':'Сборка заказа завершена',assembled:'Заказ собран',shipped:'Заказ отгружен',pickup:'Заказ выдан самовывозом',transferred:'Заказ перенесён',resumed:'Заказ возвращён в работу',cancelled:'Заказ отменён','return-cancelled':'Возврат отменён',photos:'Добавлены фотографии'};

function dateText(value){
  const date=typeof value?.toDate==='function'?value.toDate():new Date(value);
  if(!Number.isFinite(date.getTime()))return '';
  const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
  const ru=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Kyiv',dateStyle:'medium',timeStyle:'short'}).format(date);
  return local+' '+ru+' '+date.toISOString();
}
function searchableText(order,entries){
  const values=[delivery[order.deliveryType||'city'],payment[order.paymentType]||payment.unknown,order.assemblyInProgress?'сборка начата':'', 'Заказ создан'];
  function visit(value,key){
    if(value==null||['entries','photos','photoUrls','avatarUrl'].includes(key))return;
    if(/At$/.test(key))values.push(dateText(value));
    else if(typeof value==='object'){for(const [name,item] of Object.entries(value))visit(item,name);}
    else if(typeof value!=='boolean')values.push(value);
  }
  visit(order,'');
  for(const article of order.articles||[])values.push(article.collected?'собрано':'не собрано',article.shipmentChecked?'проверено к отгрузке':'',articleKey(article.article));
  for(const e of entries){
    visit(e,'');values.push(titles[e.eventType]||titles[e.kind],e.important?'важно':'',e.photos?.length?'фото':'',articleKey(e.article));
  }
  return normalize(values.filter(Boolean).join(' '));
}
function gramsFor(text,limit=12000){
  const grams=new Set();
  for(const word of words(text)){
    const chars=Array.from(word);
    for(let i=0;i<chars.length;i++)for(let size=1;size<=3&&i+size<=chars.length;size++){
      grams.add(chars.slice(i,i+size).join(''));
      if(grams.size>limit)return null;
    }
  }
  return [...grams];
}
function makeIndex(order,entries){
  const text=searchableText(order,entries);
  const defectKeys=[...new Set(entries.filter(e=>e.kind==='defect').map(e=>articleKey(e.article)).filter(Boolean))];
  const grams=Buffer.byteLength(text)<=180000?gramsFor(text):null;
  const overflow=!grams||defectKeys.length>1000;
  return {text:overflow?'':text,grams:overflow?[]:grams,defectKeys:overflow?[]:defectKeys,overflow};
}
function wire(value){
  if(value==null)return value;
  if(typeof value.toDate==='function')return value.toDate().toISOString();
  if(value instanceof Date)return value.toISOString();
  if(Array.isArray(value))return value.map(wire);
  if(typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,wire(v)]));
  return value;
}
function createHistoryIndex(db,FieldPath){
  const index=db.collection(COLLECTION),orders=db.collection('orders'),checkpoint=db.doc(STATE);
  const entryRows=snap=>snap.docs.map(d=>({...d.data(),id:d.id}));
  async function sync(id){
    const ref=orders.doc(id);
    await db.runTransaction(async tx=>{
      const order=await tx.get(ref);
      if(!order.exists){tx.delete(index.doc(id));return;}
      const entries=entryRows(await tx.get(ref.collection('entries')));
      tx.set(index.doc(id),makeIndex({...order.data(),id},entries));
    });
  }
  async function backfill(){
    const state=(await checkpoint.get()).data()||{};
    if(state.ready)return state;
    let q=orders.orderBy(FieldPath.documentId()).limit(60);
    if(state.cursor)q=q.startAfter(state.cursor);
    const page=await q.get();
    for(let i=0;i<page.docs.length;i+=6)await Promise.all(page.docs.slice(i,i+6).map(d=>sync(d.id)));
    const result={ready:page.docs.length<60,cursor:page.docs.at(-1)?.id||state.cursor||'',indexedOrders:(state.indexedOrders||0)+page.docs.length};
    // Concurrent backfill calls must not move the cursor backwards.
    await db.runTransaction(async tx=>{
      const previous=(await tx.get(checkpoint)).data()||{};
      if(!previous.ready&&(previous.cursor||'')===(state.cursor||''))tx.set(checkpoint,result);
    });
    return (await checkpoint.get()).data()||result;
  }
  async function search({query,article,mode}){
    const state=(await checkpoint.get()).data()||{};
    if(!state.ready)return {ready:false,indexedOrders:state.indexedOrders||0,rows:[]};
    const defects=mode==='defects',key=articleKey(article),tokens=words(query);
    if(defects?!key:!tokens.length)return {ready:true,rows:[]};
    const token=tokens.sort((a,b)=>b.length-a.length)[0]||'';
    const gram=Array.from(token).slice(0,3).join('');
    const [hits,oversized]=await Promise.all([
      index.where(defects?'defectKeys':'grams','array-contains',defects?key:gram).select(...(defects?['overflow']:['text','overflow'])).get(),
      index.where('overflow','==',true).select('overflow').get()
    ]);
    const candidates=new Map([...hits.docs,...oversized.docs].map(d=>[d.id,d.data()]));
    const ids=[...candidates].filter(([,data])=>defects||data.overflow||matches(data.text,query)).map(([id])=>id);
    const rows=[];
    for(let i=0;i<ids.length;i+=100){
      const batch=await db.getAll(...ids.slice(i,i+100).map(id=>orders.doc(id)));
      for(let j=0;j<batch.length;j+=8)await Promise.all(batch.slice(j,j+8).map(async snap=>{
        if(!snap.exists)return;
        const data=snap.data(),order={...data,id:snap.id,author:data.createdByName||'Сотрудник',entries:[]};
        const overflow=candidates.get(snap.id).overflow;
        if(defects||overflow){
          const entries=entryRows(await (defects?snap.ref.collection('entries').where('kind','==','defect'):snap.ref.collection('entries')).get());
          if(defects){for(const entry of entries)if(articleKey(entry.article)===key)rows.push({order:{id:order.id,number:order.number},entry:wire(entry)});return;}
          if(!matches(searchableText(order,entries),query))return;
        }
        rows.push(wire(order));
      }));
    }
    return {ready:true,rows};
  }
  return {sync,backfill,search};
}
module.exports={articleKey,normalize,matches,searchableText,gramsFor,makeIndex,createHistoryIndex};
