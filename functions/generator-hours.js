'use strict';

function emptyState(){return {revision:0,period:1,startedAtMs:null,startedBy:null,periodMs:0,totalMs:0,lastResetAtMs:null,updatedAtMs:0};}

function canOperate(profile){return profile?.active===true&&(profile.admin===true||['warehouse','director'].includes(profile.role));}

// Resolve the first Kyiv 17:00 strictly after start, even across a DST change.
// Probe each candidate afternoon separately, when Kyiv is already on the new offset.
const kyivHour=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',hour:'2-digit',hourCycle:'h23'});
function nextStop(start){
 const d=new Date(start);
 const probe=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),12);
 const cutoff=noon=>noon+(17-Number(kyivHour.format(noon)))*3600000;
 const today=cutoff(probe);
 return start<today?today:cutoff(probe+86400000);
}

async function stopDueGenerators(db,now){
 await Promise.all(GENERATOR_IDS.map(id=>db.runTransaction(async tx=>{
  const ref=db.collection('generators').doc(id);
  const state=(await tx.get(ref)).data();
  if(state?.startedAtMs==null||nextStop(state.startedAtMs)>now)return;
  const result=liveTransition(state,'stop',state.revision,now,null);
  tx.set(ref,result.state);
  tx.create(ref.collection('journal').doc(String(result.event.revision)),result.event);
 })));
}

// Apply the cutoff to live requests only. Historical journals retain their original times.
function liveTransition(state,action,revision,now,uid){
 if(action==='stop' && state?.startedAtMs!=null && Number.isSafeInteger(now)){
  const cutoff=nextStop(state.startedAtMs);
  if(now>=cutoff){
   const result=transition(state,action,revision,cutoff,uid);
   result.event.autoStop=true;
   return result;
  }
 }
 return transition(state,action,revision,now,uid);
}

function transition(previous,action,expectedRevision,now,uid){
 const fail=(code,message)=>{throw Object.assign(new Error(message),{code});};
 const state=previous??emptyState();
 if(!['start','stop','reset'].includes(action)||!Number.isSafeInteger(expectedRevision)||expectedRevision<0)fail('invalid-argument','Некорректное действие.');
 if(state.revision!==expectedRevision)fail('failed-precondition','Данные уже изменены на другом устройстве. Проверьте состояние.');
 if(!Number.isSafeInteger(now)||now<0)fail('internal','Некорректное время сервера.');
 const at=Math.max(now,state.updatedAtMs||0,state.startedAtMs??0);
 const next={...state,revision:state.revision+1,updatedAtMs:at};
 let event=null;
 if(action==='start'){
  if(state.startedAtMs!==null)fail('failed-precondition','Генератор уже работает.');
  next.startedAtMs=at;next.startedBy=uid;
 }else if(action==='stop'){
  if(state.startedAtMs===null)fail('failed-precondition','Генератор уже остановлен.');
  const durationMs=at-state.startedAtMs;
  next.periodMs+=durationMs;next.totalMs+=durationMs;next.startedAtMs=null;next.startedBy=null;
  event={type:'run',revision:next.revision,period:state.period,startedAtMs:state.startedAtMs,stoppedAtMs:at,durationMs,startedBy:state.startedBy,stoppedBy:uid,atMs:at};
 }else{
  if(state.startedAtMs!==null)fail('failed-precondition','Сначала остановите генератор.');
  event={type:'reset',revision:next.revision,period:state.period,atMs:at,durationMs:state.periodMs,totalMs:state.totalMs,resetBy:uid};
  next.period+=1;next.periodMs=0;next.lastResetAtMs=at;
 }
 return {state:next,event};
}

const GENERATOR_IDS=Object.freeze(['red-small','yellow','red-large','warehouse']);
function validateGeneratorAction(id,action){
 if(!GENERATOR_IDS.includes(id))throw Object.assign(new Error('Выберите генератор. Обновите приложение, если выбор недоступен.'),{code:'invalid-argument'});
 if(id==='warehouse'&&action!=='stop')throw Object.assign(new Error('Старый учёт доступен для просмотра и завершения текущего запуска.'),{code:'failed-precondition'});
 return id;
}
module.exports={liveTransition,stopDueGenerators,emptyState,canOperate,transition,validateGeneratorAction,GENERATOR_IDS};
