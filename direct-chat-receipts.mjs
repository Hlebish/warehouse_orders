// Each message has its own write: a rejected legacy receipt must not block
// the rest of the conversation. Do not trust optimistic snapshots as a
// successful write, and do not loop on their rollback after a rejection.
export function createDirectChatReceipts({viewerId,isActive,markRead,needsRead=message=>!(Array.isArray(message.readBy)&&message.readBy.includes(viewerId)),onRead=()=>{},onError=()=>{}}){
 let messages=[],disposed=false;
 const pending=new Set(),confirmed=new Set(),failed=new Set();
 function flush(){
  if(disposed||!isActive())return;
  for(const message of messages){
   if(!message.id||!message.authorId||message.authorId===viewerId
     ||!needsRead(message)
     ||pending.has(message.id)||confirmed.has(message.id)||failed.has(message.id))continue;
   pending.add(message.id);
   void Promise.resolve().then(()=>{
    if(disposed||!isActive())return false;
    return Promise.resolve(markRead(message)).then(()=>true);
   }).then(saved=>{
    if(saved){confirmed.add(message.id);onRead(message);}
   }).catch(error=>{
    failed.add(message.id);
    if(!disposed)onError(error);
   }).finally(()=>pending.delete(message.id));
  }
 }
 return {
  update(nextMessages){messages=nextMessages;flush();},
  retry(){failed.clear();flush();},
  dispose(){disposed=true;messages=[];}
 };
}

// A forwarded card can be loaded by pagination or search without ever appearing on screen.
export function observeVisibleChatMessages(box,datasetKey,onVisible){
 const selector=datasetKey==='groupMessageId'?'[data-group-message-id]':'[data-direct-message-id]';
 let cards=[],observer=null,frame=0,disposed=false;
 function measure(){
  frame=0;
  if(disposed||document.visibilityState!=='visible'||!box.isConnected||!cards.length)return;
  const bounds=box.getBoundingClientRect();
  const top=Math.max(0,bounds.top),bottom=Math.min(window.innerHeight,bounds.bottom);
  const left=Math.max(0,bounds.left),right=Math.min(window.innerWidth,bounds.right);
  if(bottom<=top||right<=left)return;
  const visible=[];
  for(const {node,message} of cards){
   const rect=node.getBoundingClientRect();
   if(rect.width>0&&rect.height>0&&rect.top<bottom&&rect.bottom>top&&rect.left<right&&rect.right>left)visible.push(message);
  }
  onVisible(visible);
 }
 function schedule(){
  if(!frame&&!disposed&&cards.length)frame=requestAnimationFrame(measure);
 }
 function update(next){
  const messages=new Map(next.map(message=>[message.id,message]));
  observer?.disconnect();cards=[];
  if(!messages.size)return;
  for(const node of box.querySelectorAll(selector)){
   const message=messages.get(node.dataset[datasetKey]);
   if(message)cards.push({node,message});
  }
  if(cards.length&&typeof IntersectionObserver==='function'){
   observer??=new IntersectionObserver(schedule);
   for(const {node} of cards)observer.observe(node);
  }
  schedule();
 }
 document.addEventListener('visibilitychange',schedule);
 box.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule);
 return {update,refresh:schedule,dispose(){
  disposed=true;observer?.disconnect();cancelAnimationFrame(frame);cards=[];
  document.removeEventListener('visibilitychange',schedule);
  box.removeEventListener('scroll',schedule);
  window.removeEventListener('resize',schedule);
 }};
}
