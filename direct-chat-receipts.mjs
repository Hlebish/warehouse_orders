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
 const cards=new Map(),intersecting=new Set();
 let observer=null,frame=0,disposed=false,awaitingIntersections=false;
 function measure(){
  frame=0;
  if(disposed||awaitingIntersections)return;
  if(document.visibilityState!=='visible'||!box.isConnected){onVisible([]);return;}
  const bounds=box.getBoundingClientRect();
  const top=Math.max(0,bounds.top),bottom=Math.min(window.innerHeight,bounds.bottom);
  const left=Math.max(0,bounds.left),right=Math.min(window.innerWidth,bounds.right);
  const visible=[];
  if(bottom>top&&right>left){
   // Histories can contain thousands of rows. Measure only candidates reported by
   // the observer; fall back to measuring all watched cards on older browsers.
   for(const node of observer?intersecting:cards.keys()){
    const rect=node.getBoundingClientRect();
    if(rect.width>0&&rect.height>0&&rect.top<bottom&&rect.bottom>top&&rect.left<right&&rect.right>left)visible.push(cards.get(node));
   }
  }
  onVisible(visible);
 }
 function schedule(){
  if(!frame&&!disposed&&cards.size)frame=requestAnimationFrame(measure);
 }
 function update(next){
  const messages=new Map(next.map(message=>[message.id,message]));
  observer?.disconnect();observer?.takeRecords();cards.clear();intersecting.clear();awaitingIntersections=false;
  if(messages.size){
   for(const node of box.querySelectorAll(selector)){
    const message=messages.get(node.dataset[datasetKey]);
    if(message)cards.set(node,message);
   }
  }
  if(!cards.size){onVisible([]);return;}
  if(typeof IntersectionObserver==='function'){
   awaitingIntersections=true;
   observer??=new IntersectionObserver(entries=>{
    if(disposed)return;
    for(const entry of entries){
     if(!cards.has(entry.target))continue;
     awaitingIntersections=false;
     if(entry.isIntersecting)intersecting.add(entry.target);else intersecting.delete(entry.target);
    }
    schedule();
   },{root:box,threshold:[0,0.001]});
   for(const node of cards.keys())observer.observe(node);
  }else schedule();
 }
 function visibilityChanged(){
  if(document.visibilityState==='visible')schedule();else onVisible([]);
 }
 document.addEventListener('visibilitychange',visibilityChanged);
 box.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule);
 return {update,refresh:schedule,dispose(){
  disposed=true;observer?.disconnect();cancelAnimationFrame(frame);cards.clear();intersecting.clear();
  document.removeEventListener('visibilitychange',visibilityChanged);
  box.removeEventListener('scroll',schedule);
  window.removeEventListener('resize',schedule);
 }};
}
