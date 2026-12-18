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

export function mountLibrary({root,watchMarks,saveMark,toast,orders,fetchRows,cache,watchPacked,esc,source,format,mapLimited}){
 const input=root.querySelector('input'),list=root.querySelector('[data-list]'),status=root.querySelector('[role=status]');
 const more=root.querySelector('[data-more]');
 let alive=true,busy=false,again=false,packed=[],groups=[],selected='',shown=36,warning='',progress='',timer;
 const filter=root.querySelector('[data-missing]'),header=root.querySelector('[data-current-mark]');
 const saving=new Set();
 let marks=new Set(),ready=false,onlyMissing=false,markError=false;
 function checkbox(group){
  const checked=marks.has(group.key);
  return `<label class="publication-check"><input type="checkbox" data-publish="${esc(group.key)}" ${checked?'checked':''} ${!ready||saving.has(group.key)?'disabled':''}>
   <span>${saving.has(group.key)?'Сохраняю…':'Загружено на сайт'}</span></label>`;
 }
 function render(){
  if(!alive)return;
  const key=articleHistoryKey(input.value);
  const matching=groups.filter(g=>g.key.includes(key));
  const missing=matching.filter(g=>!marks.has(g.key));
  filter.disabled=!ready;
  filter.textContent=(onlyMissing?'✓ ':'')+'Не загружены на сайт · '+(ready?missing.length:'…');
  filter.setAttribute('aria-pressed',String(onlyMissing));
  const matches=onlyMissing?missing:matching;
  const current=groups.find(g=>g.key===selected);
  const items=current?current.photos:matches;
  header.innerHTML=current?checkbox(current):'';
  status.textContent=[current?current.code+' · '+items.length+' фото':matches.length+' арт. · '+matches.reduce((n,g)=>n+g.photos.length,0)+' фото',progress,warning,markError?'Не удалось получить отметки':!ready?'Загружаю отметки…':''].filter(Boolean).join(' · ');
  root.querySelector('[data-back]').hidden=!current;
  more.hidden=shown>=items.length;
  list.innerHTML=items.slice(0,shown).map(item=>{
   const p=current?item:item.photos[0];
   const title=current?(p.pending?'Проверено':'Заказ № '+(p.number||'—')):item.code;
   const detail=current?[format(p.date),p.author].filter(Boolean).join(' · '):item.photos.length+' фото';
   const button=`<button type="button" ${current?'data-photo="'+esc(p.url)+'"':'data-group="'+esc(item.key)+'"'}><img loading="lazy" decoding="async" ${source(p.url)} alt="${esc(p.article)}"><b>${esc(title)}</b><small>${esc(detail)}</small></button>`;
   return current?button:'<div class="publication-card">'+button+checkbox(item)+'</div>';
  }).join('')||(!progress?'<p>'+(onlyMissing&&matching.length&&!warning?'Все позиции отмечены':'Фотографий нет')+'</p>':'');
 }
 filter.onclick=()=>{onlyMissing=!onlyMissing;selected='';shown=36;render();};
 root.onchange=async e=>{
  const key=e.target.dataset.publish;
  if(!key||!ready||saving.has(key))return;
  const group=groups.find(g=>g.key===key);
  if(!group)return;
  const checked=e.target.checked;
  saving.add(key);render();
  try{await saveMark(key,checked);}
  catch{toast('Не удалось сохранить отметку для '+group.code);}
  finally{saving.delete(key);render();}
 };
 const stopMarks=watchMarks(value=>{ready=true;marks=value;render();},()=>{ready=false;markError=true;render();});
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
 return {sync,stop(){alive=false;clearTimeout(timer);stopMarks();unsubscribe?.();}};
}
