import {articleHistoryKey,mapArticleQuery} from './warehouse-map-panel.mjs?v=2026.12.05.pick-route';

export function assemblyRows(entries, number){
 const rows=[];
 for(const e of entries){
  if(e.kind!=='system'||!e.article||!Array.isArray(e.photos))continue;
  if(!Number.isInteger(e.articleIndex)&&!/собран|проверено/iu.test(e.text||''))continue;
  for(const url of e.photos){
   if(typeof url==='string'&&url.startsWith('https://'))
    rows.push({article:e.article,url,number,date:e.createdAt,author:e.authorName||e.author});
  }
 }
 return rows;
}

const time=value=>value?.toMillis?.()||Date.parse(value)||0;
export function photoGroups(rows){
 const groups=new Map(),seen=new Set();
 // Orders precede the pending queue during the handoff from "Проверено".
 for(const row of rows){
  const key=articleHistoryKey(row.article);
  if(!key||typeof row.url!=='string'||!row.url.startsWith('https://'))continue;
  const id=key+'|'+row.url.split('#')[0];
  if(seen.has(id))continue;
  seen.add(id);
  if(!groups.has(key))groups.set(key,{key,code:mapArticleQuery(row.article),photos:[]});
  groups.get(key).photos.push(row);
 }
 for(const group of groups.values())group.photos.sort((a,b)=>time(b.date)-time(a.date));
 return [...groups.values()].sort((a,b)=>time(b.photos[0].date)-time(a.photos[0].date));
}

export function mountLibrary({root,orders,fetchRows,cache,watchPacked,esc,source,format,mapLimited}){
 const input=root.querySelector('input'),list=root.querySelector('[data-list]'),status=root.querySelector('[role=status]');
 const more=root.querySelector('[data-more]');
 let alive=true,busy=false,again=false,packed=[],groups=[],selected='',shown=36,warning='',progress='',timer;
 function render(){
  const key=articleHistoryKey(input.value);
  const matches=groups.filter(g=>g.key.includes(key));
  const current=groups.find(g=>g.key===selected);
  const items=current?current.photos:matches;
  status.textContent=[current?current.code+' · '+items.length+' фото':matches.length+' арт. · '+matches.reduce((n,g)=>n+g.photos.length,0)+' фото',progress,warning].filter(Boolean).join(' · ');
  root.querySelector('[data-back]').hidden=!current;
  more.hidden=shown>=items.length;
  list.innerHTML=items.slice(0,shown).map(item=>{
   const p=current?item:item.photos[0];
   const title=current?(p.pending?'Проверено':'Заказ № '+(p.number||'—')):item.code;
   const detail=current?[format(p.date),p.author].filter(Boolean).join(' · '):item.photos.length+' фото';
   return `<button type="button" ${current?'data-photo="'+esc(p.url)+'"':'data-group="'+esc(item.key)+'"'}><img loading="lazy" decoding="async" ${source(p.url)} alt="${esc(p.article)}"><b>${esc(title)}</b><small>${esc(detail)}</small></button>`;
  }).join('')||(!progress?'<p>Фотографий нет</p>':'');
 }
 function refresh(){
  clearTimeout(timer);timer=null;
  if(!alive)return;
  groups=photoGroups([...orders().flatMap(o=>cache.get(o.id)?.rows||[]),...packed]);
  render();
 }
 input.oninput=()=>{selected='';shown=36;render();};
 list.onclick=e=>{
  const card=e.target.closest('[data-group]');
  if(card){selected=card.dataset.group;shown=36;render();input.scrollIntoView({block:'nearest'});}
 };
 root.querySelector('[data-back]').onclick=()=>{selected='';shown=36;render();};
 more.onclick=()=>{shown+=36;render();};
 const unsubscribe=watchPacked?.(items=>{packed=items;refresh();},()=>{warning='Не удалось загрузить «Проверено»';render();});
 async function sync(){
  if(!alive)return;
  if(busy){again=true;return;}
  busy=true;
  const all=orders(),ids=new Set(all.map(o=>o.id));
  for(const id of cache.keys())if(!ids.has(id))cache.delete(id);
  const queue=all.filter(o=>!cache.has(o.id)||cache.get(o.id).revision!==time(o.updatedAt))
   .sort((a,b)=>time(b.updatedAt)-time(a.updatedAt));
  let done=0,failed=0;
  progress=queue.length?'Проверяю заказы…':'';
  refresh();
  await mapLimited(queue,6,async o=>{
   if(!alive)return;
   const revision=time(o.updatedAt);
   try{
    const rows=await fetchRows(o);
    if(!alive)return;
    cache.set(o.id,{revision,rows});
   }catch{failed++;}
   progress='Заказы '+(++done)+' из '+queue.length;
   if(!timer)timer=setTimeout(()=>{timer=null;refresh();},500);
  });
  busy=false;
  progress=failed?'Не загружено заказов: '+failed:'';
  refresh();
  if(again){again=false;void sync();}
 }
 return {sync,stop(){alive=false;clearTimeout(timer);unsubscribe?.();}};
}
