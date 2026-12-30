import {createStorageHint} from './storage-hint.mjs?v=2026.12.28.1';
import {articleHistoryKey,mapArticleQuery} from './warehouse-map-panel.mjs?v=2026.12.05.pick-route';

export function orderPhotoRows(entries,number,articles=[]){
 const rows=[];
 for(const e of entries){
  const defect=e.kind==='defect';
  if((!defect&&e.kind!=='system')||!Array.isArray(e.photos))continue;
  const article=e.article||(defect&&Number.isInteger(e.articleIndex)?articles[e.articleIndex]?.article:'');
  if(!article||(!defect&&!Number.isInteger(e.articleIndex)&&!/собран|проверено/iu.test(e.text||'')))continue;
  for(const url of e.photos){
   if(typeof url==='string'&&url.startsWith('https://'))
    rows.push({article,url,number,defect,inspection:e.inspection,date:e.createdAt,author:e.authorName||e.author});
  }
 }
 return rows;
}

export function inspectionPhotoRows(items){
 return items.flatMap(item=>orderPhotoRows((item.defects||[]).map(d=>({
  ...d,kind:'defect',article:item.article,inspection:true
 }))));
}

const time=value=>value?.toMillis?.()||Date.parse(value)||0;
export function photoGroups(rows){
 const groups=new Map(),seen=new Set();
 // Orders precede the pending queue during the handoff from "Проверено".
 for(const row of rows){
  const key=articleHistoryKey(row.article);
  if(!key||typeof row.url!=='string'||!(row.url.startsWith('https://')||row.privateId&&row.url==='private:'+row.privateId))continue;
  const id=key+'|'+row.url.split('#')[0];
  if(seen.has(id))continue;
  seen.add(id);
  if(!groups.has(key))groups.set(key,{key,code:mapArticleQuery(row.article),photos:[]});
  groups.get(key).photos.push(row);
 }
 for(const group of groups.values())group.photos.sort((a,b)=>Number(!!a.defect)-Number(!!b.defect)||time(b.date)-time(a.date));
 return [...groups.values()].sort((a,b)=>time(b.photos[0].date)-time(a.photos[0].date));
}

const prototypeBase='https://firebasestorage.googleapis.com/v0/b/prototype-website-eee63.firebasestorage.app/o/media%2Fphotos%2F';
export function prototypeRows(index,mirror='',duplicates=[]){
 const ids=new Set(),rows=[],unmatched=[],shotById=new Map(),seen=new Set();
 // Compare only verified copies within the same article. Keep the first
 // available photo even if the index is reordered or a copy is missing.
 for(const copies of duplicates)for(const id of copies)shotById.set(id,copies[0]);
 for(const [article,id] of index){
  if(!/^[0-9a-f]{24}-[12]$/.test(id)||ids.has(id)||typeof article!=='string')throw Error('Invalid photo index');
  ids.add(id);
  if(article&&shotById.has(id)){
   const shot=articleHistoryKey(article)+'|'+shotById.get(id);
   if(seen.has(shot))continue;
   seen.add(shot);
  }
  const url=mirror?mirror+id+'.webp':prototypeBase+id+'.webp?alt=media';
  const row={article,id,url,prototype:true};
  (article?rows:unmatched).push(row);
 }
 return {rows,unmatched};
}
let prototypeRequest;
export function loadPrototype(){
 if(!prototypeRequest)prototypeRequest=(async()=>{
  const root=new URL('./assets/prototype/',import.meta.url);
  const [index,mirror]=await Promise.all([
   fetch(new URL('./prototype-photos.json?v=2026.12.18.4',import.meta.url)).then(r=>{if(!r.ok)throw Error('Photo index unavailable');return r.json();}),
   fetch(new URL('snapshot.json',root),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)
  ]);
  if(index.length!==5266)throw Error('Incomplete photo index');
  const snapshot=mirror?.count===index.length?mirror:null;
  return prototypeRows(index,snapshot&&root.protocol==='https:'?root.href:'',snapshot?.duplicates);
 })().catch(error=>{prototypeRequest=null;throw error;});
 return prototypeRequest;
}

// A stored false means someone deliberately cleared the prototype default.
export function isPublished(group,marks){
 return marks.get(group.key)??group.photos.some(photo=>photo.prototype===true);
}

export function availabilityRows([headers=[],...rows]){
 const cols=headers.map(v=>String(v).trim().toLowerCase());
 const index=(...names)=>cols.findIndex(v=>names.includes(v));
 const a=index('артикул'),q=index('кількість','количество','остаток'),d=index('номенклатура','описание'),b=index('бренд');
 if(a<0||q<0)return null;
 const byKey=new Map();
 for(const row of rows){
  const code=String(row[a]??'').trim(),key=articleHistoryKey(code);
  if(!key)continue;
  const qty=Number(String(row[q]??'').replace(/\s/g,'').replace(',','.'));
  if(!Number.isFinite(qty))return null;
  if(!byKey.has(key))byKey.set(key,{key,code,name:String(row[d]||'').trim(),brand:String(row[b]||'').trim(),qty:0});
  byKey.get(key).qty+=qty;
 }
 return byKey.size?[...byKey.values()].filter(i=>i.qty>0):null;
}

export function stockRows([headers=[],...rows]){
 const columns=headers.map(v=>String(v).trim().toLowerCase());
 const [a,d,l]=['артикул','описание','место хранения'].map(v=>columns.indexOf(v));
 if(Math.min(a,d,l)<0)return [];
 const stock=new Map();
 for(const row of rows){
  const key=articleHistoryKey(row[a]),location=String(row[l]||'').trim();
  if(!key)continue;
  if(!stock.has(key))stock.set(key,{key,code:mapArticleQuery(row[a]),name:String(row[d]||'').trim(),locations:[]});
  const item=stock.get(key);
  if(location&&!item.locations.includes(location))item.locations.push(location);
 }
 return [...stock.values()];
}

export function withoutPhotos(stock,groups){
 const covered=new Set(groups.filter(g=>g.photos.some(p=>!p.defect)).map(g=>g.key));
 return stock.filter(item=>!covered.has(item.key));
}

export function mountLibrary({openGallery,attachPartSearch,getStorageAddresses,privateCatalog,watchAvailability,watchStock,root,footerBack,loadCatalog,watchMarks,saveMark,toast,orders,fetchRows,cache,watchPacked,watchInspections,esc,source,format,mapLimited,historyReady=true}){
 const input=root.querySelector('input'),list=root.querySelector('[data-list]'),status=root.querySelector('[role=status]');
 const more=root.querySelector('[data-more]');
 const showAddress=getStorageAddresses&&createStorageHint(root.querySelector('#libraryAddress'),getStorageAddresses);
 const scroller=root.parentElement;
 const pageSize=36;
 let lastList=null,appendPage=null,renderedCards=new Map(),renderedEmpty='';
 let historyWarning='';
 function showMore(){
  if(!alive||more.hidden||!appendPage)return;
  const start=shown;
  shown+=pageSize;
  appendPage(start);
 }
 function onScroll(){
  if(scroller.clientHeight&&scroller.scrollHeight-scroller.scrollTop-scroller.clientHeight<=500)showMore();
 }
 scroller?.classList.add('library-scroll');
 scroller?.addEventListener('scroll',onScroll,{passive:true});
 function resetPage(){
  lastList=null;
  shown=pageSize;
  if(scroller)scroller.scrollTop=0;
  render();
 }
 let alive=true,busy=false,again=false,packed=[],inspections=[],groups=[],selected='',shown=pageSize,warning='',progress='',timer;
 const filter=root.querySelector('[data-missing]'),header=root.querySelector('[data-current-mark]');
 const saving=new Set();
 const catalogButton=root.querySelector('[data-prototype]'),orphans=root.querySelector('[data-unmatched]');
 let catalog=[],unmatched=[],catalogOnly=false,orphanView=false,catalogWarning='';
 const empty=root.querySelector('[data-empty]'),panel=root.querySelector('[data-stock-panel]');
 const inStock=root.querySelector('[data-in-stock]');
 const allPhotos=root.querySelector('[data-all-photos]');
 const filters=root.querySelector('.publication-tools');
 function countFor(button,value){
  const badge=button?.querySelector?.('[data-count]');
  if(badge)badge.textContent=String(value);
 }
 let availability=null,addresses=[],stockIndex=new Map(),inStockOnly=true,availabilityDate='',addressDate='';
 if(inStock)inStock.onclick=()=>{inStockOnly=!inStockOnly;selected='';resetPage();};
 let privateRows=[],privateReady=!privateCatalog;
 let stock=[],stockInfo='Загружаю список склада…',emptyOnly=false,catalogReady=!loadCatalog,packedReady=!watchPacked;
 const suggestions=attachPartSearch?.(input,root.querySelector('#libraryAddress'),{
  extraSources:()=>[stock,addresses,groups]
 });
 if(allPhotos)allPhotos.onclick=()=>{
  emptyOnly=catalogOnly=orphanView=onlyMissing=inStockOnly=false;
  selected='';resetPage();
 };
 if(empty)empty.onclick=()=>{emptyOnly=!emptyOnly;catalogOnly=orphanView=onlyMissing=false;selected='';resetPage();};
 if(loadCatalog){
  catalogButton.onclick=()=>{emptyOnly=false;catalogOnly=!catalogOnly;orphanView=false;selected='';resetPage();};
  orphans.onclick=()=>{emptyOnly=false;orphanView=!orphanView;selected='';resetPage();};
  loadCatalog().then(data=>{
   if(!alive)return;
   catalogReady=true;catalog=data.rows;unmatched=data.unmatched;
   catalogButton.disabled=false;
   orphans.hidden=!unmatched.length;
   countFor(orphans,unmatched.length);
   refresh();
  }).catch(()=>{catalogWarning='Не удалось загрузить фото прототипа';render();});
 }
 let marks=new Map(),ready=false,onlyMissing=false,markError=false;
 function checkbox(group){
  const checked=isPublished(group,marks);
  return `<label class="publication-check"><input type="checkbox" data-publish="${esc(group.key)}" ${checked?'checked':''} ${!ready||saving.has(group.key)?'disabled':''}>
   <span>${saving.has(group.key)?'Сохраняю…':'Загружено на сайт'}</span></label>`;
 }
 function render(){
  if(!alive)return;
  const key=articleHistoryKey(input.value);
  const limited=availability!==null&&inStockOnly;
  const matching=groups.filter(g=>(!limited||stockIndex.has(g.key))&&g.key.includes(key)&&(!catalogOnly||g.photos.some(p=>p.prototype)));
  if(inStock){
   inStock.hidden=availability===null||emptyOnly||orphanView;
   countFor(inStock,stockIndex.size);
   inStock.setAttribute('aria-pressed',String(limited&&!emptyOnly&&!orphanView));
  }
  catalogButton?.setAttribute('aria-pressed',String(catalogOnly&&!orphanView));
  orphans?.setAttribute('aria-pressed',String(orphanView));
  const missing=matching.filter(g=>g.photos.some(photo=>!photo.defect)&&!isPublished(g,marks));
  filter.disabled=!ready||orphanView;
  countFor(filter,ready?missing.length:'…');
  filter.setAttribute('aria-pressed',String(onlyMissing&&!orphanView));
  allPhotos?.setAttribute('aria-pressed',String(!limited&&!catalogOnly&&!orphanView&&!emptyOnly&&!onlyMissing));
  const matches=onlyMissing?missing:matching;
  const current=groups.find(g=>g.key===selected);
  showAddress?.(orphanView?'':current?.code||input.value);
  const complete=privateReady&&historyReady&&catalogReady&&packedReady&&!progress;
  const absent=empty&&complete?withoutPhotos(stock,groups).filter(item=>item.key.includes(key)):[];
  if(empty){
   countFor(empty,complete&&(availability!==null||stock.length)?absent.length:'…');
   empty.setAttribute('aria-pressed',String(emptyOnly));
   panel.hidden=!emptyOnly;
   root.querySelector('[data-stock-info]').textContent=stockInfo;
  }
  const items=emptyOnly?absent:orphanView?unmatched:current?current.photos:matches;
  if(filters)filters.hidden=!!current;
  header.innerHTML=current?checkbox(current):'';
  status.textContent=[orphanView?'Прототип · артикул не найден':current?current.code+' · '+items.length+' фото':matches.length+' арт. · '+matches.reduce((n,g)=>n+g.photos.length,0)+' фото',!historyReady&&!historyWarning?'Загружаю историю заказов…':'',historyWarning,progress,!catalogReady&&!catalogWarning?'Загружаю каталог фото…':'',warning,catalogWarning,markError?'Не удалось получить отметки':!ready?'Загружаю отметки…':''].filter(Boolean).join(' · ');
  root.querySelector('[data-back]').hidden=!current&&!orphanView;
  if(footerBack)footerBack.hidden=!current&&!orphanView;
  if(emptyOnly)status.textContent=[availability===null&&!stock.length?'':complete?'Без обычных фото · '+absent.length:'Сверяю фотографии…',historyWarning,progress,warning,catalogWarning].filter(Boolean).join(' · ');
  const cardHtml=(item,index)=>{
   if(emptyOnly)return `<article class="publication-card library-stock-item"><b>${esc(item.code)}</b><div>${esc(item.name)}</div>${item.qty!=null?'<strong>'+esc([item.brand,item.qty+' шт.'].filter(Boolean).join(' · '))+'</strong>':''}<small>${esc(item.locations.join(' · '))}</small></article>`;
   const detailView=current||orphanView;
   const p=detailView?item:catalogOnly?item.photos.find(photo=>photo.prototype):item.photos[0];
   const title=detailView&&p.prototype?'Прототип':current?(p.privateId?'Фото из архива':p.inspection?'Проверка':p.pending?'Проверено':'Заказ № '+(p.number||'—')):item.code;
   const detail=detailView&&p.prototype?(orphanView?p.id:current.code):current?p.privateId?current.code:[format(p.date),p.author].filter(Boolean).join(' · '):item.photos.length+' фото'+(stockIndex.has(item.key)?' · '+stockIndex.get(item.key).qty+' шт.':'');
   const defects=detailView?0:item.photos.filter(photo=>photo.defect).length;
   const badge=p.defect?'Дефект':defects?'Фото дефектов · '+defects:'';
   const button=`<button type="button" ${detailView?p.privateId?'data-private-open':'data-photo="'+esc(p.url)+'"':'data-group="'+esc(item.key)+'"'}><img loading="${index<6?'eager':'lazy'}" fetchpriority="${index<2?'high':'auto'}" decoding="async" data-library-original="${esc(p.url)}" ${p.privateId?'data-private-id="'+esc(p.privateId)+'"':source(p.url)} alt="${esc(p.article)}"><b>${esc(title)}</b>${badge?'<span class="library-defect">'+badge+'</span>':''}<small>${esc(detail)}</small></button>`;
   return detailView?button:'<div class="publication-card">'+button+checkbox(item)+'</div>';
  };
  const emptyHtml=emptyOnly?(stock.length&&complete?'<p>'+(key?'По запросу ничего не найдено':'У всех позиций есть обычные фото')+'</p>':''):
   historyReady&&catalogReady&&!progress?'<p>'+(onlyMissing&&!warning?'Нет позиций для загрузки':'Фотографий нет')+'</p>':'';
  function paintPage(){
   const cards=items.slice(0,shown).map((item,i)=>({
    key:emptyOnly?'stock:'+item.key:current||orphanView?'photo:'+item.url:'group:'+item.key,
    html:cardHtml(item,i)
   }));
   updateCards(cards,emptyHtml);
   privateCatalog?.scan(list);
   more.hidden=shown>=items.length;
  }
  appendPage=paintPage;
  paintPage();
 }
 // Keep existing cards and decoded images while history, stock and publication
 // data arrive. Only new or changed cards need to enter the DOM.
 function updateCards(cards,emptyHtml){
  if(!list.ownerDocument){
   const html=cards.map(c=>c.html).join('')||emptyHtml;
   if(list.innerHTML!==html)list.innerHTML=html;
   return;
  }
  if(!cards.length){
   if(renderedCards.size||renderedEmpty!==emptyHtml)list.innerHTML=emptyHtml;
   renderedCards.clear();renderedEmpty=emptyHtml;return;
  }
  if(renderedEmpty){list.textContent='';renderedEmpty='';}
  const next=new Map();
  for(const {key,html} of cards){
   const old=renderedCards.get(key);
   let node=old?.node;
   if(old?.html!==html){
    const template=list.ownerDocument.createElement('template');
    template.innerHTML=html;
    const replacement=template.content.firstElementChild;
    const oldImg=node?.querySelector('img'),newImg=replacement.querySelector('img');
    if(oldImg&&newImg&&oldImg.dataset.libraryOriginal===newImg.dataset.libraryOriginal){
     oldImg.loading=newImg.loading;oldImg.fetchPriority=newImg.fetchPriority;
     newImg.replaceWith(oldImg);
    }
    node?.replaceWith(replacement);
    node=replacement;
   }
   next.set(key,{node,html});
  }
  for(const [key,{node}] of renderedCards)if(!next.has(key))node.remove();
  let cursor=list.firstElementChild;
  for(const {node} of next.values()){
   if(node!==cursor)list.insertBefore(node,cursor);
   cursor=node.nextElementSibling;
  }
  renderedCards=next;
 }
 filter.onclick=()=>{emptyOnly=false;onlyMissing=!onlyMissing;selected='';resetPage();};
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
 function rebuildStock(){
  const locations=new Map(addresses.map(i=>[i.key,i.locations]));
  stock=availability===null?(watchAvailability?[]:addresses):availability.map(i=>({...i,locations:locations.get(i.key)||[]}));
  stockIndex=new Map(stock.map(i=>[i.key,i]));
  suggestions?.refresh();
  stockInfo=availability!==null?'В наличии · '+stock.length+' арт. · импорт '+availabilityDate+(addressDate?' · адреса от '+addressDate:''):
   watchAvailability?'Загрузите остатки Avtopro. Файл «Склад» добавляет только адреса.':'Склад · '+stock.length+' арт.';
  render();
 }
 const stopStock=watchStock?.(data=>{
  addresses=Array.isArray(data?.items)?data.items:[];
  addressDate=data?format(data.updatedAt):'';
  rebuildStock();
 },()=>{warning='Не удалось загрузить адреса';render();});
 const stopAvailability=watchAvailability?.(data=>{
  availability=Array.isArray(data?.items)?data.items.filter(i=>i.qty>0):null;
  availabilityDate=data?format(data.updatedAt):'';
  rebuildStock();
 },()=>{warning='Не удалось загрузить остатки';render();});
 const stopPrivate=privateCatalog?.watch(rows=>{privateReady=true;privateRows=rows;refresh();},()=>{warning='Не удалось загрузить закрытые фото';render();});
 const stopMarks=watchMarks(value=>{ready=true;marks=value;render();},()=>{ready=false;markError=true;render();});
 function refresh(){
  clearTimeout(timer);timer=null;
  if(!alive)return;
  groups=photoGroups([...orders().flatMap(o=>cache.get(o.id)?.rows||[]),...inspections,...packed,...privateRows,...catalog]);
  suggestions?.refresh();
  render();
 }
 input.oninput=()=>{orphanView=false;selected='';resetPage();};
 list.onclick=e=>{
  const card=e.target.closest('[data-group]');
  if(card){
   lastList={shown,top:scroller?.scrollTop||0};
   selected=card.dataset.group;shown=pageSize;render();
   if(scroller)scroller.scrollTop=0;
   return;
  }
  if(!selected||!openGallery)return;
  const opener=e.target.closest('[data-photo],[data-private-open]');
  const original=opener?.querySelector('img')?.dataset.libraryOriginal;
  if(!original)return;
  // Pin this article's order, including pages that have no thumbnails yet.
  const photos=groups.find(g=>g.key===selected)?.photos;
  const index=photos?.findIndex(p=>p.url===original)??-1;
  if(index<0)return;
  e.stopPropagation(); // Skip the document's single-photo handler.
  openGallery({opener,index,count:photos.length,at(i){
   const p=photos[i];
   const thumb=renderedCards.get('photo:'+p.url)?.node.querySelector('img');
   return {thumb,alt:p.article,url:p.privateId?privateCatalog.resolve(p.privateId):p.url};
  }});
 };
 root.querySelector('[data-back]').onclick=()=>{
  orphanView=false;selected='';
  shown=lastList?.shown||pageSize;
  render();
  if(scroller)scroller.scrollTop=lastList?.top||0;
  lastList=null;
 };
 if(footerBack)footerBack.onclick=root.querySelector('[data-back]').onclick;
 more.onclick=showMore;
 const stopInspections=watchInspections?.(items=>{inspections=inspectionPhotoRows(items);refresh();},()=>{
  warning='Не удалось загрузить фото проверок';render();
 });
 const unsubscribe=watchPacked?.(items=>{packedReady=true;packed=items;refresh();},()=>{warning='Не удалось загрузить «Проверено»';render();});
 async function sync(){
  if(!alive)return;
  if(busy){again=true;return;}
  busy=true;
  historyReady=true;historyWarning='';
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
 refresh();
 return {sync,historyUnavailable(){if(!alive||historyReady)return;historyWarning='История заказов недоступна. Фото прототипа остаются доступны.';render();},stop(){alive=false;
  suggestions?.close();
  showAddress?.('');
  scroller?.removeEventListener('scroll',onScroll);
  scroller?.classList.remove('library-scroll');
  if(footerBack)footerBack.onclick=null;
  more.onclick=null;appendPage=null;
  clearTimeout(timer);stopAvailability?.();stopStock?.();stopPrivate?.();privateCatalog?.close();stopMarks();stopInspections?.();unsubscribe?.();}};
}
