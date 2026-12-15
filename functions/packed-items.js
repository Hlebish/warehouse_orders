'use strict';

// Preserve suffixes, punctuation and leading zeroes. 1C may append a description.
function packedKey(value){
 return String(value||'').normalize('NFKC').trim().toUpperCase().replace(/\s+/g,'');
}
function matchingKey(article,stock){
 const full=packedKey(article);
 if(stock.has(full))return full;
 const parts=String(article||'').trim().split(/\s+/);
 // Stop at a description, never at a short code suffix or another number.
 for(let i=1;i<parts.length;i++){
  if(/\d/.test(parts[i])||/^[A-ZА-ЯІЇЄҐ]{1,4}$/u.test(parts[i]))continue;
  const key=packedKey(parts.slice(0,i).join(' '));
  return stock.has(key)?key:null;
 }
 return null;
}
function planPacked(order,items,blocked=new Set()){
 const stock=new Map(),matches=[];
 for(const item of items){
  const key=packedKey(item.article);
  if(!key||!item.photo)continue;
  if(!stock.has(key))stock.set(key,[]);
  stock.get(key).push(item);
 }
 const articles=order.articles.map((line,index)=>{
  if(!line?.article||line.collected||blocked.has(index))return line;
  const units=stock.get(matchingKey(line.article,stock));
  const quantity=Number(line.quantity??1);
  if(!units||!Number.isSafeInteger(quantity)||quantity<1||units.length<quantity)return line;
  matches.push({index,article:line.article,units:units.splice(0,quantity)});
  return {...line,collected:true};
 });
 return {matches,articles};
}

async function attachPacked(db,snapshot){
 if(!snapshot?.exists||!snapshot.data().articles?.length)return;
 const ref=snapshot.ref,done=ref.collection('packedSync').doc('created');
 await db.runTransaction(async tx=>{
  const current=await tx.get(ref);
  if(!current.exists||!current.createTime.isEqual(snapshot.createTime))return;
  const order=current.data();
  if(!['Создан','Собран','Под вопросом','Дефект','Камянское'].includes(order.status)||!Array.isArray(order.articles))return;
  if((await tx.get(done)).exists)return;
  // Use Firestore creation time even when 1C sends a backdated document.
  const queue=await tx.get(db.collection('packedItems').where('createdAt','<=',snapshot.createTime).orderBy('createdAt'));
  if(queue.empty)return;
  const items=queue.docs.map(doc=>({...doc.data(),ref:doc.ref}));
  const blocked=new Set();
  const original=snapshot.data().articles;
  order.articles.forEach((line,i)=>{
   if(original[i]?.article!==line?.article||original[i]?.quantity!==line?.quantity||original[i]?.collected)blocked.add(i);
  });
  const entries=await tx.get(ref.collection('entries').where('kind','==','defect'));
  for(const doc of entries.docs){
   const defect=doc.data();
   if(defect.decision==='Отменён')continue;
   order.articles.forEach((line,i)=>{
    if(Number.isInteger(defect.articleIndex)?defect.articleIndex===i:line?.article===defect.article)blocked.add(i);
   });
  }
  const {matches,articles}=planPacked(order,items,blocked);
  if(!matches.length)return;
  const actor=matches[0].units[0],now=new Date().toISOString();
  const patch={articles,updatedAt:now,updatedBy:actor.uid,updatedByName:actor.name};
  const add=(id,text,user,extra={})=>tx.create(ref.collection('entries').doc('packed_'+id),{
   kind:'system',createdAt:now,authorId:user.uid,authorName:user.name,text,article:'',photos:[],important:false,...extra
  });
  for(const {index,article,units} of matches){
   for(const unit of units){
    tx.delete(unit.ref);
    add(unit.ref.id,'Артикул '+article+': собран заранее · Проверено.',unit,
     {article,articleIndex:index,photos:[unit.photo]});
   }
  }
  const complete=articles.every(a=>a?.collected===true)&&!blocked.size;
  if(complete&&order.status==='Создан'){
   Object.assign(patch,{status:'Собран',assembledAt:now,assemblyInProgress:false});
   add('assembled','Заказ собран. Все позиции отмечены как собранные.',actor);
  }else if(!complete&&order.status!=='Собран'&&!order.assemblyInProgress){
   Object.assign(patch,{assemblyInProgress:true,assemblyStartedAt:order.assemblyStartedAt||now,
    assemblyStartedBy:order.assemblyStartedBy||actor.uid,assemblyStartedByName:order.assemblyStartedByName||actor.name});
  }
  tx.update(ref,patch);
  tx.create(done,{createdAt:now});
 });
}
module.exports={planPacked,attachPacked};
