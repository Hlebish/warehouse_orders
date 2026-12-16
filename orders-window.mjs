// Live working set: all non-terminal orders plus the last 30 days.
// Historical dates exist in both ISO string and Firestore Timestamp formats.
export const ARCHIVE_STATUSES=['Отгружен кладовщиком','Клиент забрал самовывозом','Отменён'];
export const ACTIVE_STATUSES=['Создан','Камянское','Собран','Под вопросом','Дефект','Ожидает оплаты','На согласовании','Одобрен на отгрузку клиенту','Ожидает самовывоза','Самовывоз','Перенесен','Возврат'];
export function watchOrderWindow({db,collection,query,where,onSnapshot},next,error,{days=30,now=Date.now()}={}){
 const ref=collection(db,'orders'),cutoff=new Date(now-days*86400000);
 const queries=[query(ref,where('status','in',ACTIVE_STATUSES))];
 for(const field of ['createdAt','updatedAt']){
  queries.push(query(ref,where(field,'>=',cutoff.toISOString())),query(ref,where(field,'>=',cutoff)));
 }
 const parts=new Array(queries.length).fill(null);
 let previous=new Map(),closed=false,stops=[],sequence=0;
 const revision=data=>{const value=data.updatedAt||data.createdAt;const ms=typeof value?.toMillis==='function'?value.toMillis():Date.parse(value);return Number.isFinite(ms)?ms:0;};
 const prefer=(a,b)=>{
  if(!a)return b;
  if(a.doc.metadata?.hasPendingWrites!==b.doc.metadata?.hasPendingWrites)return b.doc.metadata?.hasPendingWrites?b:a;
  const delta=b.time-a.time;
  return delta>0||(delta===0&&b.sequence>a.sequence)?b:a;
 };
 const metadata=()=>({fromCache:parts.some(x=>!x||x.snapshot.metadata.fromCache),hasPendingWrites:parts.some(x=>x?.snapshot.metadata.hasPendingWrites)});
 const emit=()=>{
  if(closed||parts.every(x=>!x))return;
  const candidates=new Map();
  for(const part of parts.filter(Boolean))for(const [id,record] of part.records)candidates.set(id,prefer(candidates.get(id),record));
  const changes=[],docs=[];
  for(const [id,record] of candidates){
   docs.push(record.doc);
   const old=previous.get(id);
   if(!old||old.signature!==record.signature)changes.push({type:old?'modified':'added',doc:record.doc});
  }
  for(const [id,record] of previous)if(!candidates.has(id))changes.push({type:'removed',doc:record.doc});
  previous=candidates;
  next({docs,metadata:metadata(),docChanges:()=>changes});
 };
 const stop=()=>{if(closed)return;closed=true;stops.forEach(fn=>fn());};
 for(const [i,q] of queries.entries()){
  if(closed)break;
  const unsubscribe=onSnapshot(q,{includeMetadataChanges:true},snapshot=>{
   if(closed)return;
   const old=parts[i],records=new Map();
   // Include metadata transitions because pending local writes take priority
   // over overlapping query results. Preserve snapshot order for equal dates.
   const changed=old&&typeof snapshot.docChanges==='function'
    ?new Set(snapshot.docChanges({includeMetadataChanges:true}).map(change=>change.doc.id)):null;
   if(changed?.size===0){
    // A cache-to-server transition still completes the initial sync. Only
    // materialize the merged documents if the consumer needs reconciliation.
    parts[i]={snapshot,records:old.records};
    const current=previous;
    next({get docs(){return Array.from(current.values(),record=>record.doc);},metadata:metadata(),docChanges:()=>[]});
    return;
   }
   for(const doc of snapshot.docs){
    const record=old?.records.get(doc.id);
    if(record&&changed&&!changed.has(doc.id)){
     records.set(doc.id,record);
     continue;
    }
    const data=doc.data(),signature=JSON.stringify(data);
    const unchanged=record&&record.signature===signature;
    records.set(doc.id,{doc,signature,time:revision(data),sequence:unchanged?record.sequence:++sequence});
   }
   parts[i]={snapshot,records};emit();
  },err=>{if(closed)return;stop();error(err);});
  if(closed)unsubscribe();else stops.push(unsubscribe);
 }
 return stop;
}
// Each fragment is one complete, escaped <tr>. Match the original markup
// directly so a one-order edit doesn't require parsing all 50 rows.
export function patchOrderRows(body,fragments){
 const available=new Map();
 for(const row of body.children){
  const key=row.__orderMarkup;
  if(!available.has(key))available.set(key,[]);
  available.get(key).push(row);
 }
 const missing=[];
 const desired=fragments.map(html=>{
  const row=available.get(html)?.pop();
  if(!row)missing.push(html);
  return row;
 });
 // Parse new rows together, in table context. Keep duplicate date headers.
 if(missing.length){
  const batch=body.ownerDocument.createElement('tbody');
  batch.innerHTML=missing.join('');
  let index=0;
  for(let i=0;i<desired.length;i++){
   if(desired[i])continue;
   const row=batch.children[index++];
   row.__orderMarkup=fragments[i];
   desired[i]=row;
  }
 }
 // Preserve the row and unaffected controls when only a few cells change.
 // Replacing a whole row can trigger layout for every subsequent sibling.
 const fresh=new Map(desired.filter(row=>row.parentNode!==body&&row.dataset.order)
  .map(row=>[row.dataset.order,row]));
 const reused=new Map();
 for(const group of available.values())for(const row of group){
  const next=fresh.get(row.dataset.order);
  if(!next||row.cells.length!==next.cells.length||!row.cloneNode(false).isEqualNode(next.cloneNode(false))){
   row.remove();
   continue;
  }
  for(const [i,cell] of Array.from(next.cells).entries()){
   const current=row.cells[i];
   if(current.isEqualNode(cell))continue;
   const pill=current.querySelector('.status-pill'),replacement=cell.querySelector('.status-pill');
   if(pill&&replacement){
    pill.className=replacement.className;
    pill.textContent=replacement.textContent;
    if(current.isEqualNode(cell))continue;
   }
   row.replaceChild(cell,current);
  }
  row.__orderMarkup=next.__orderMarkup;
  reused.set(next,row);
  fresh.delete(row.dataset.order);
 }
 let cursor=body.firstElementChild;
 for(const candidate of desired){
  const row=reused.get(candidate)||candidate;
  if(row!==cursor)body.insertBefore(row,cursor);
  cursor=row.nextElementSibling;
 }
}

// Filter before sorting and compute each date key only once per visible order.
const statusPriority={'Создан':0,'Собран':1,'На согласовании':2,'Под вопросом':3,'Дефект':4,'Ожидает оплаты':5,'Одобрен на отгрузку клиенту':6,'Ожидает самовывоза':7,'Самовывоз':7,'Перенесен':8,'Отгружен кладовщиком':9,'Клиент забрал самовывозом':10,'Отменён':11};
export function sortOrderRows(orders,{activeFilter,search,includeKamyanske=false,dateFrom,dateTo,orderDisplayDate,localDateKey,orderSearchText,isDateInRange,asDate}){
 return orders.filter(o=>(includeKamyanske||activeFilter==='Камянское'||o.status!=='Камянское')&&
  (activeFilter==='all'||o.status===activeFilter)&&(!search||orderSearchText(o).includes(search))&&
  (!(dateFrom||dateTo)||isDateInRange(o,dateFrom,dateTo))).map(order=>{
   const transferred=order.status==='Перенесен';
   const date=transferred?(order.createdAt||order.transferredAt||order.updatedAt):orderDisplayDate(order);
   return {order,transferred,day:localDateKey(date),ms:asDate(transferred?(order.createdAt||order.transferredAt):date)?.getTime()||0,priority:statusPriority[order.status]??8};
  }).sort((a,b)=>{
   if(a.transferred!==b.transferred)return a.transferred?-1:1;
   if(a.transferred)return a.day.localeCompare(b.day)||a.ms-b.ms;
   return b.day.localeCompare(a.day)||a.priority-b.priority||b.ms-a.ms;
  }).map(row=>row.order);
}
