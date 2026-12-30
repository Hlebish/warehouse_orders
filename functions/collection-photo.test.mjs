import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {randomUUID} from 'node:crypto';
import {areOrderArticlesReady} from '../order-workflow.mjs';
import {buildOrderHistory} from '../order-history.mjs';

const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
function setup(){
  const order={id:'a',status:'Создан',articles:[{article:'FP1',quantity:1,collected:false}],entries:[]};
  const inputs=[],writes=[],uploads=[],noop=()=>{};
  const ctx=vm.createContext({
    order,selectedId:'a',state:{orders:[order],role:'warehouse'},signedInUser:{uid:'worker'},profileName:'Склад',
    document:{createElement:()=>({setAttribute(k,v){this[k]=v},click(){inputs.push(this)}})},
    crypto:{randomUUID},isShipmentLocked:()=>false,hasPendingDefect:()=>false,areOrderArticlesReady,
    uploadPhotos:async(id,entry,files,{turns})=>{uploads.push({id,entry,files,turns});return ['https://photo/'+entry]},
    assertPhotoSession:noop,isoNow:()=>new Date().toISOString(),db:{},doc:(_, ...args)=>args.join('/'),
    runTransaction:(_,fn)=>fn({get:async()=>({exists:()=>true,data:()=>order}),update:noop,set:(path,e)=>writes.push({path,e})}),
    entryToCloud:e=>e,serverCache:new Map(),saveOrdersCache:noop,render:noop,modal:{hidden:true},
    writeAudit:noop,queuePush:noop,toast:noop,esc:s=>s
  });
  const helpers=['normalizeArticles','articlesContentEqual'].map(name=>source.split('\n').find(s=>s.startsWith('function '+name+'(')));
  vm.runInContext([...helpers,source.slice(source.indexOf('function isArticleRemovedByDefect('),source.indexOf('async function toggleAssemblyProgress('))].join('\n'),ctx);
  return {ctx,order,inputs,writes,uploads};
}
test('opening camera and cancelling leave order untouched',()=>{
  const {ctx,inputs,writes,uploads}=setup();
  ctx.toggleArticleCollected(0);
  assert.equal(inputs[0].capture,'environment');
  assert.equal(inputs[0].accept,'image/*');
  inputs[0].onchange();
  assert.equal(writes.length+uploads.length,0);
});
test('each collection retains a distinct image after undo and re-collection',async()=>{
  const {ctx,order,inputs,writes,uploads}=setup();
  for(let i=0;i<2;i++){
    ctx.toggleArticleCollected(0);
    inputs[i].files=[{name:'pic.jpg'}];
    await inputs[i].onchange();
    assert.equal(order.status,'Собран');
    const {entry}=uploads[i];
    const record=writes.find(w=>w.path==='orders/a/entries/'+entry).e;
    assert.equal(record.articleIndex,0);
    assert.equal(record.photos[0],'https://photo/'+entry);
    assert.ok(ctx.collectionPhotosHtml(order,order.articles[0],0).includes(record.photos[0]));
    assert.equal(ctx.collectionPhotosHtml(order,order.articles[0],1),'');
    await ctx.toggleArticleCollected(0);
    assert.equal(order.status,'Создан');
    assert.equal(inputs.length,i+1);
  }
  assert.equal(buildOrderHistory(order).filter(event=>event.entry?.photos?.length).length,2);
});
test('failed upload or changed article cannot mark the position',async()=>{
  const {ctx,order,inputs,writes}=setup();
  ctx.uploadPhotos=async()=>{throw Error('offline')};
  ctx.toggleArticleCollected(0);
  inputs[0].files=[{}];
  await inputs[0].onchange();
  ctx.uploadPhotos=async()=>['https://photo/changed'];
  ctx.toggleArticleCollected(0);
  order.articles[0].article='FP2';
  inputs[1].files=[{}];
  await inputs[1].onchange();
  assert.equal(writes.length,0);
  assert.equal(order.articles[0].collected,false);
});

test('fresh order photos share from bounded session memory without fetching again',async()=>{
 const ctx=vm.createContext({fetch:()=>assert.fail('unexpected download')});
 vm.runInContext(source.slice(source.indexOf('const recentOrderPhotos='),source.indexOf('const uploadedOrderPhotos='))+
  source.slice(source.indexOf('async function fetchPhotoBlob('),source.indexOf('async function fetchPhotoAsPng(')),ctx);
 const blob={size:7*1024*1024,type:'image/jpeg'};
 for(const url of ['old','second','new'])ctx.rememberOrderPhoto(url,blob);
 assert.equal(await ctx.fetchPhotoBlob('new'),blob);
 assert.equal(vm.runInContext('recentOrderPhotos.has("old")',ctx),false);
});

test('JPEG compression prioritises detail and never upscales small inputs',async()=>{
 for(const [width,height,w,h] of [[4000,3000,2560,1920],[600,800,600,800]]){
  const canvas={getContext:()=>({fillRect(){},drawImage(){}}),toBlob(callback,type,quality){
    callback({width:this.width,height:this.height,type,quality,size:700000});
  }};
  const ctx=vm.createContext({cameraPreviewHandlers:new WeakMap(),URL:{createObjectURL:()=>'',revokeObjectURL(){}},document:{createElement:()=>canvas},
    Image:class{set src(value){this.width=width;this.height=height;this.onload()}}});
  vm.runInContext(source.slice(source.indexOf('async function compressOrderPhoto('),source.indexOf('const photoTransfer=')),ctx);
  assert.deepEqual(await ctx.compressOrderPhoto({type:'image/jpeg'}),{width:w,height:h,type:'image/jpeg',quality:.94,size:700000});
 }
});

test('thumbnail renders in the card while tapping it and a preview error use the original',()=>{
 const {ctx}=setup();
 let onError;
 ctx.URL=URL;
 ctx.document.addEventListener=(type,fn)=>{if(type==='error')onError=fn};
 vm.runInContext(source.slice(source.indexOf('// Storage failures for a preview'),source.indexOf('async function compressOrderPhoto(')),ctx);
 const original='https://firebasestorage.googleapis.com/v0/b/example/o/orders%2Fone%2Ftwo%2Fphoto.jpg?alt=media&token=full-token#preview=mini-token';
 const html=ctx.collectionPhotosHtml({entries:[{kind:'system',articleIndex:0,article:'A',photos:[original]}]},{article:'A'},0);
 assert.ok(html.includes('data-photo="'+original+'"'));
 assert.ok(html.includes('src="'+ctx.orderPreviewUrl(original)+'"'));
 assert.ok(!html.includes('src="'+original+'"'));
 const img={matches(){return this.marked},marked:true,removeAttribute(){this.marked=false},closest:()=>({dataset:{photo:original}})};
 onError({target:img});
 assert.equal(img.src,original);
 assert.equal(img.marked,false);
});

test('camera worker decodes once and posts the small preview before the full quality image',async()=>{
 const outputs=[],angles=[];
 let decodes=0,closes=0;
 const ctx=vm.createContext({
  self:{postMessage:data=>outputs.push(data)},
  createImageBitmap:async()=>{decodes++;return {width:3000,height:4000,close(){closes++}}},
  OffscreenCanvas:class{
   constructor(width,height){this.width=width;this.height=height;}
   getContext(){return {fillRect(){},drawImage(){},translate(){},rotate(angle){angles.push(angle)}}}
   async convertToBlob({quality,type}){return {width:this.width,height:this.height,type,quality,size:1000000}}
  }
 });
 vm.runInContext(readFileSync(new URL('../collection-photo-worker.js',import.meta.url),'utf8'),ctx);
 await ctx.self.onmessage({data:{}});
 assert.equal(decodes,1);
 assert.equal(closes,1);
 assert.equal(outputs[0].preview.height,640);
 assert.equal(outputs[1].photo.height,3200);
 assert.equal(outputs[1].photo.width,2400);
 assert.equal(outputs[1].photo.quality,.95);
 await ctx.self.onmessage({data:{file:{},turns:3}});
 assert.deepEqual(angles,[1.5*Math.PI,1.5*Math.PI]);
 assert.equal(outputs[2].preview.width,640);
 assert.equal(outputs[2].preview.height,480);
 assert.equal(outputs[3].photo.width,3200);
 assert.equal(outputs[3].photo.height,2400);
 ctx.createImageBitmap=async()=>{throw Error('unsupported')};
 await ctx.self.onmessage({data:{}});
 assert.equal(outputs[4].fallback,true);
});

test('camera panel shows the local shot before confirmation and releases UI on upload failure',async()=>{
 const {ctx,order,inputs}=setup();
 const img={},bar={removeAttribute(){delete this.value}},label={},removed=[];
 const panel={setAttribute(){},querySelector:s=>({img,progress:bar,strong:label})[s],remove(){removed.push('panel')}};
 const button={closest:()=>({dataset:{articleValue:'FP1'},querySelector:()=>({append:node=>assert.equal(node,panel)})}),setAttribute(){},removeAttribute(){}};
 ctx.modal={hidden:false,dataset:{orderDetail:'a'},querySelector:()=>button};
 ctx.URL={createObjectURL:()=> 'blob:camera',revokeObjectURL:url=>removed.push(url)};
 ctx.document.createElement=tag=>tag==='div'?panel:{setAttribute(){},click(){inputs.push(this)}};
 let fail;
 ctx.uploadPhotos=async(id,entry,files,{onPreview,onProgress})=>{
  onPreview(files[0]);
  onProgress({prepared:1,completed:0,percent:35});
  await new Promise((_,reject)=>{fail=reject});
 };
 ctx.toggleArticleCollected(0);
 inputs[0].files=[{}];
 const saving=inputs[0].onchange();
 assert.equal(img.src,'blob:camera');
 assert.equal(bar.value,35);
 assert.equal(button.disabled,true);
 assert.equal(order.articles[0].collected,false);
 fail(Error('offline'));
 await saving;
 assert.equal(button.disabled,false);
 assert.deepEqual(removed,['panel','blob:camera']);
 assert.equal(order.articles[0].collected,false);
});

test('collection review waits for confirmation, cancels and saves the selected angle once',async()=>{
 const {ctx,inputs,order,writes,uploads}=setup();
 const create=ctx.document.createElement;
 const released=[];
 ctx.URL={createObjectURL:()=> 'blob:shot',revokeObjectURL:url=>released.push(url)};
 ctx.document.body={append(){}};
 let dialog,buttons,img;
 ctx.document.createElement=tag=>{
  if(tag!=='dialog')return create(tag);
  buttons=[{},{},{},{}];
  img={style:{},classList:{toggle(){}},removeAttribute(){}};
  dialog={setAttribute(){},showModal(){},remove(){},querySelector:s=>s==='img'?img:{},
   querySelectorAll:()=>buttons,close(value){this.returnValue=value;this.onclose()}};
  return dialog;
 };
 let saved;
 const save=ctx.saveCollection;
 ctx.saveCollection=(...args)=>{saved=save(...args)};
 for(const cancel of [true,false]){
  ctx.toggleArticleCollected(0);
  const picker=inputs.at(-1);
  picker.files=[{name:'FP1.jpg'}];
  picker.onchange();
  img.onload();
  buttons[0].onclick();
  assert.equal(img.style.transform,'rotate(270deg)');
  buttons[1].onclick();
  buttons[1].onclick();
  assert.equal(img.style.transform,'rotate(90deg)');
  assert.equal(writes.length+uploads.length,0);
  assert.equal(order.articles[0].collected,false);
  buttons[cancel?2:3].onclick();
 }
 await saved;
 assert.equal(uploads.length,1);
 assert.equal(uploads[0].turns,1);
 assert.equal(order.articles[0].collected,true);
 assert.equal(released.length,2);
});

test('viewer shows the thumbnail while loading, shares the full URL and reuses local camera files',()=>{
 const nodes={imageViewer:{dataset:{},hidden:true},shareImageViewer:{dataset:{}}};
 const images=[],released=[];
 class Image{
  constructor(){images.push(this)}
  removeAttribute(){delete this.src}
  replaceWith(next){nodes.imageViewerImage=next}
 }
 nodes.imageViewerImage=new Image();
 const ctx=vm.createContext({$:id=>nodes[id],Image,history:{pushState(){},back(){}},location:{href:'/'},
  URL:{createObjectURL:()=> 'blob:camera',revokeObjectURL:url=>released.push(url)},
  recentOrderPhotos:new Map([['local.jpg',{}]])});
 vm.runInContext(source.slice(source.indexOf('let imageViewerHistoryEntry='),source.indexOf('let sidebarHistoryEntry=')),ctx);
 const photo={matches:()=>true,naturalWidth:640,currentSrc:'small.jpg',dataset:{photo:'remote.jpg'}};
 ctx.openImageViewer(photo);
 assert.equal(nodes.imageViewerImage.src,'small.jpg');
 assert.equal(images.at(-1).src,'remote.jpg');
 const late=images.at(-1).onload;
 ctx.closeImageViewer(true);
 photo.dataset.photo='local.jpg';
 ctx.openImageViewer(photo);
 late();
 assert.equal(nodes.imageViewerImage.src,'small.jpg');
 images.at(-1).onload();
 assert.equal(nodes.imageViewerImage.src,'blob:camera');
 assert.equal(nodes.shareImageViewer.dataset.sharePhoto,'local.jpg');
 assert.equal(nodes.imageViewer.dataset.status,undefined);
 ctx.closeImageViewer(true);
 assert.deepEqual(released,['blob:camera']);
});

test('Photo library groups historical assembly photos, excludes comments and avoids packed duplicates',async()=>{
 const {orderPhotoRows,photoGroups}=await import('../photo-library.mjs');
 const row={kind:'system',article:'APBM2802A Крыло',articleIndex:0,createdAt:'2026-12-01',photos:['https://storage/one#preview=12345678','https://storage/two']};
 const rows=orderPhotoRows([row,{...row,kind:'comment'},{...row,photos:[]},{...row,article:''}],75);
 assert.equal(rows.length,2);
 const groups=photoGroups([...rows,{article:'apbm2802a',url:'https://storage/one',pending:true},{article:'APBM2802A',date:'2026-12-02',url:'https://storage/three'},{article:'APBM2802B',url:'https://storage/four'}]);
 assert.equal(groups.length,2);
 assert.equal(groups[0].photos.length,3);
 assert.equal(groups[0].photos[0].url,'https://storage/three');
 assert.equal(groups[0].photos[1].number,75);
});

// Filter labels stay in the template. Only their count badge changes.
function libraryControl(){
 const count={textContent:''};
 return {
  value:'',innerHTML:'',
  querySelector(selector){return selector==='[data-count]'?count:null;},
  setAttribute(name,value){this[name]=value;}
 };
}

test('Publication belongs to the article, survives additional photos and can be reversed',async()=>{
 const {mountLibrary}=await import('../photo-library.mjs');
 const nodes=new Map();
 const root={querySelector(selector){
  if(!nodes.has(selector))nodes.set(selector,libraryControl());
  return nodes.get(selector);
 }};
 const marks=new Map(),filter=root.querySelector('[data-missing]'),list=root.querySelector('[data-list]');
 let notify,revision=1;
 const gallery=mountLibrary({root,cache:new Map(),orders:()=>[{id:'order',updatedAt:new Date(revision*1000).toISOString()}],
  fetchRows:async()=>[{article:'AX01',url:'https://storage/'+revision},{article:'AX02',url:'https://storage/other'}],
  watchMarks:next=>{notify=next;next(marks);return ()=>{};},
  saveMark:async(key,checked)=>{marks.set(key,checked);notify(marks);},
  esc:x=>x,source:()=>'',mapLimited:(rows,n,fn)=>Promise.all(rows.map(fn))});
 await gallery.sync();
 assert.equal(filter.querySelector('[data-count]').textContent,'2');
 const mark=checked=>root.onchange({target:{dataset:{publish:'AX01'},checked}});
 await mark(true);
 revision++;
 await gallery.sync();
 assert.match(list.innerHTML,/data-publish="AX01" checked/);
 assert.equal(filter.querySelector('[data-count]').textContent,'1');
 filter.onclick();
 assert.doesNotMatch(list.innerHTML,/AX01/);
 assert.match(list.innerHTML,/AX02/);
 filter.onclick();
 await mark(false);
 assert.equal(filter.querySelector('[data-count]').textContent,'2');
 gallery.stop();
});

test('Prototype snapshot joins by article without false orders or invented codes',async()=>{
 const {prototypeRows,photoGroups}=await import('../photo-library.mjs');
 const index=JSON.parse(readFileSync(new URL('../prototype-photos.json',import.meta.url)));
 const {rows,unmatched}=prototypeRows(index);
 assert.equal(rows.length,5203);
 assert.equal(unmatched.length,63);
 assert.equal(photoGroups(rows).length,4522);
 assert.ok(rows.every(p=>p.prototype&&!p.number&&p.url.endsWith('.webp?alt=media')));
 const own={article:rows[0].article,url:'https://storage/own',date:'2026-12-18'};
 assert.equal(photoGroups([...rows,own])[0].photos[0],own);
 assert.equal(photoGroups([...rows,own]).length,4522);
 assert.throws(()=>prototypeRows([index[0],index[0]]));
});

test('The prototype library counts each verified shot once and keeps distinct angles',async()=>{
 const {buildSnapshot}=await import('../.github/prototype-snapshot.mjs');
 const {prototypeRows,photoGroups,loadPrototype}=await import('../photo-library.mjs');
 const index=JSON.parse(readFileSync(new URL('../prototype-photos.json',import.meta.url)));
 const snapshot=JSON.parse(readFileSync(new URL('../assets/prototype/snapshot.json',import.meta.url)));
 assert.deepEqual(buildSnapshot(index),snapshot);
 const originalFetch=globalThis.fetch;
 const requests=[];
 try{
  globalThis.fetch=async url=>{
   requests.push(url.pathname.split('/').pop());
   return {ok:true,json:async()=>JSON.parse(readFileSync(url))};
  };
  const {rows,unmatched}=await loadPrototype();
  assert.deepEqual(requests,['prototype-photos.json','snapshot.json']);
  assert.equal(rows.length,4523);
  assert.equal(unmatched.length,63);
  const groups=photoGroups(rows);
  assert.equal(groups.length,4522);
  assert.deepEqual(groups.filter(g=>g.photos.length>1).map(g=>g.code),['APNS0501']);
  assert.equal(groups.find(g=>g.code==='APNS0501').photos.length,2);
  const mirror=prototypeRows(index,'https://example.org/prototype/',snapshot.duplicates);
  assert.deepEqual(mirror.rows.map(p=>p.id),rows.map(p=>p.id));
  assert.ok(mirror.rows.every(p=>p.url==='https://example.org/prototype/'+p.id+'.webp'));
 }finally{globalThis.fetch=originalFetch;}
});

test('Prototype copies are scoped to the article and never hide an unverified replacement',async()=>{
 const {buildSnapshot}=await import('../.github/prototype-snapshot.mjs');
 const {prototypeRows,photoGroups,isPublished}=await import('../photo-library.mjs');
 const [a,b,c,d]=['a','b','c','d'].map(s=>s.repeat(24)+'-1');
 const index=[['AX-01',a],['ax01',b],['AX02',c],['',d]];
 const {duplicates}=buildSnapshot(index,()=>Buffer.from('same bytes'));
 assert.deepEqual(duplicates,[[a,b]]);
 assert.deepEqual(buildSnapshot(index,id=>Buffer.from(id)).duplicates,[]);
 const {rows,unmatched}=prototypeRows(index,'',[[b,a,c,d]]);
 assert.deepEqual(rows.map(p=>p.id),[a,c]);
 assert.equal(unmatched[0].id,d);
 assert.equal(prototypeRows(index.slice(1),'',duplicates).rows[0].id,b);
 assert.throws(()=>prototypeRows([...index,index[1]],'',duplicates),/Invalid photo index/);
 const group=photoGroups([...rows,{article:'AX01',url:'https://storage/order'},
  {article:'AX01',privateId:'zip',url:'private:zip'},{article:'AX01',defect:true,url:'https://storage/defect'}])
  .find(g=>g.key==='AX01');
 assert.equal(group.photos.length,4);
 assert.equal(group.photos.at(-1).defect,true);
 assert.equal(isPublished(group,new Map()),true);
 assert.equal(isPublished(group,new Map([['AX01',false]])),false);
});

test('Photo library appends 36 at a time and footer Back restores scroll and loaded cards',async()=>{
 const {mountLibrary}=await import('../photo-library.mjs');
 const nodes=new Map(),scroller={scrollTop:0,clientHeight:600,scrollHeight:3000,
  classList:{add(){},remove(){}},addEventListener(name,fn){this[name]=fn;},removeEventListener(name){delete this[name];}};
 const root={parentElement:scroller,querySelector(k){
  if(!nodes.has(k))nodes.set(k,{value:'',setAttribute(){},insertAdjacentHTML(where,html){assert.equal(where,'beforeend');this.innerHTML+=html;}});
  return nodes.get(k);
 }};
 const list=root.querySelector('[data-list]'),footerBack={};
 const rows=Array.from({length:81},(_,i)=>({article:'SKU'+i,url:'https://test/'+i}));
 const gallery=mountLibrary({root,footerBack,cache:new Map(),orders:()=>[{id:'order'}],fetchRows:async()=>rows,
  watchMarks:next=>{next(new Map());return ()=>{};},esc:x=>x,source:()=>'',format:()=>'',mapLimited:(a,n,f)=>Promise.all(a.map(f))});
 await gallery.sync();
 const count=()=>list.innerHTML.match(/data-group=/g)?.length||0;
 assert.equal(count(),36);
 assert.equal(footerBack.hidden,true);
 scroller.scroll();assert.equal(count(),36);
 scroller.scrollTop=2200;scroller.scroll();assert.equal(count(),72);
 list.onclick({target:{closest:()=>({dataset:{group:'SKU54'}})}});
 assert.equal(footerBack.hidden,false);
 assert.equal(scroller.scrollTop,0);
 assert.equal(root.querySelector('.publication-tools').hidden,true);
 footerBack.onclick();
 assert.equal(root.querySelector('.publication-tools').hidden,false);
 assert.equal(scroller.scrollTop,2200);assert.equal(count(),72);
 assert.equal(footerBack.hidden,true);
 scroller.scroll();scroller.scroll();assert.equal(count(),81);
 assert.equal(root.querySelector('[data-more]').hidden,true);
 root.querySelector('input').oninput();
 assert.equal(count(),36);assert.equal(scroller.scrollTop,0);
 gallery.stop();assert.equal(scroller.scroll,undefined);assert.equal(footerBack.onclick,null);
});

test('Detail viewer stays within one article across page boundaries and resolves private photos on demand',async()=>{
 const {mountLibrary}=await import('../photo-library.mjs');
 const nodes=new Map();
 const get=k=>{if(!nodes.has(k))nodes.set(k,libraryControl());return nodes.get(k);};
 const rows=Array.from({length:37},(_,i)=>({article:'AX01',url:'https://storage/'+i}));
 rows.push({article:'BX02',url:'https://storage/other'});
 let opened,reads=0,stopped=false;
 const gallery=mountLibrary({
  root:{querySelector:get},orders:()=>[],cache:new Map(),esc:String,source:()=>'',format:()=>'',
  watchMarks:next=>{next(new Map());return ()=>{};},
  watchPacked:next=>{next(rows);return ()=>{};},
  privateCatalog:{
   watch(next){next([{article:'AX01',privateId:'zip',url:'private:zip'}]);},
   resolve:async id=>{reads++;return 'blob:'+id;},scan(){},close(){}
  },
  openGallery:view=>{opened=view;}
 });
 try{
  const list=get('[data-list]');
  list.onclick({target:{closest:()=>({dataset:{group:'AX01'}})}});
  assert.equal(list.innerHTML.match(/data-photo=/g).length,36);
  const opener={querySelector:()=>({dataset:{libraryOriginal:rows[35].url}})};
  list.onclick({target:{closest:s=>s==='[data-group]'?null:opener},stopPropagation(){stopped=true;}});
  assert.ok(stopped);
  assert.equal(opened.count,38);
  assert.equal(opened.index,35);
  assert.equal(opened.at(36).url,rows[36].url);
  assert.equal(reads,0);
  assert.equal(await opened.at(37).url,'blob:zip');
  assert.equal(reads,1);
 }finally{gallery.stop();}
});

test('Photo navigation wraps, ignores stale archive reads and keeps one history entry',async()=>{
 const images=[],nodes={imageViewer:{hidden:true,dataset:{}},shareImageViewer:{dataset:{}},
  viewerNavigation:{hidden:true},viewerPosition:{},closeImageViewer:{focus(){}}};
 let pushes=0,resolve,restored=false,sharing=false;
 class Image{
  constructor(){images.push(this);}
  removeAttribute(){delete this.src;}
  replaceWith(next){nodes.imageViewerImage=next;}
 }
 nodes.imageViewerImage=new Image();
 const ctx=vm.createContext({$:id=>nodes[id],Image,history:{pushState(){pushes++;}},location:{href:'/'},
  photoZoom:{reset(){}},photoSharing:{isOpen:()=>sharing},recentOrderPhotos:new Map()});
 vm.runInContext(source.slice(source.indexOf('let imageViewerHistoryEntry='),source.indexOf('let sidebarHistoryEntry=')),ctx);
 const urls=['first',new Promise(done=>{resolve=done;}),'last'];
 const opener={focus(){restored=true;}};
 ctx.openLibraryGallery({index:2,count:3,opener,at:i=>({url:urls[i]})});
 assert.equal(nodes.viewerPosition.textContent,'3 / 3');
 assert.equal(nodes.viewerNavigation.hidden,false);
 ctx.stepViewerPhoto(1);
 assert.equal(nodes.shareImageViewer.dataset.sharePhoto,'first');
 ctx.stepViewerPhoto(-1);
 assert.equal(nodes.shareImageViewer.dataset.sharePhoto,'last');
 ctx.stepViewerPhoto(-1);
 assert.equal(nodes.shareImageViewer.disabled,true);
 assert.equal(nodes.shareImageViewer.dataset.sharePhoto,undefined);
 ctx.stepViewerPhoto(1);
 images.at(-1).onload();
 resolve('blob:late');
 await new Promise(done=>setImmediate(done));
 assert.equal(nodes.imageViewerImage.src,'last');
 assert.equal(nodes.shareImageViewer.dataset.sharePhoto,'last');
 assert.equal(pushes,1);
 sharing=true;
 assert.equal(ctx.stepViewerPhoto(1),false);
 sharing=false;
 ctx.closeImageViewer(true);
 assert.ok(restored);
 assert.equal(nodes.viewerNavigation.hidden,true);
 assert.equal(ctx.stepViewerPhoto(1),false);
 ctx.openLibraryGallery({index:0,count:1,opener,at:()=>({url:'only'})});
 assert.equal(nodes.viewerNavigation.hidden,true);
 assert.equal(ctx.stepViewerPhoto(1),false);
 ctx.closeImageViewer(true);
});

test('Prototype articles default to published even with newer warehouse photos, explicit marks win',async()=>{
 const {prototypeRows,photoGroups,isPublished}=await import('../photo-library.mjs');
 const {rows}=prototypeRows(JSON.parse(readFileSync(new URL('../prototype-photos.json',import.meta.url))));
 const mixed={article:rows[0].article,url:'https://storage/own',date:'2026-12-18'};
 const own={article:'ONLYWAREHOUSE001',url:'https://storage/other'};
 const groups=photoGroups([mixed,own,...rows]);
 const marks=new Map();
 const missing=()=>groups.filter(g=>!isPublished(g,marks));
 assert.equal(groups.length,4523);
 assert.deepEqual(missing().map(g=>g.code),[own.article]);
 const key=groups[0].key;
 marks.set(key,false);
 assert.equal(missing().length,2);
 assert.equal(isPublished(photoGroups([...rows,mixed])[0],new Map(marks)),false);
 marks.set(key,true);
 marks.set(own.article,true);
 assert.equal(missing().length,0);
});

test('Defects join their article, stay behind normal photos and keep publication state',async()=>{
 const {orderPhotoRows,inspectionPhotoRows,photoGroups,isPublished}=await import('../photo-library.mjs');
 const defect={kind:'defect',article:'AX01',photos:['https://storage/defect'],createdAt:'2026-12-18'};
 const order=orderPhotoRows([defect,{...defect,article:'',articleIndex:1,photos:['https://storage/other']},
  {...defect,kind:'comment',photos:['https://storage/chat']}],23,[{article:'AX01'},{article:'AX02'}]);
 const pending=inspectionPhotoRows([{article:'AX01',defects:[defect,{...defect,photos:['https://storage/pending']}]}]);
 const groups=photoGroups([...order,...pending,{article:'AX01',prototype:true,url:'https://storage/normal'}]);
 const mixed=groups.find(g=>g.key==='AX01'),only=groups.find(g=>g.key==='AX02');
 assert.equal(groups.length,2);
 assert.equal(mixed.photos.length,3);
 assert.equal(mixed.photos[0].prototype,true);
 assert.equal(mixed.photos[1].number,23);
 assert.ok(mixed.photos.slice(1).every(p=>p.defect));
 assert.equal(mixed.photos[2].inspection,true);
 assert.equal(only.photos[0].defect,true);
 assert.equal(isPublished(mixed,new Map()),true);
 assert.equal(isPublished(only,new Map()),false);
});
test('Upload queue excludes defect-only articles without hiding their evidence',async()=>{
 const {mountLibrary}=await import('../photo-library.mjs');
 const nodes=new Map();
 const get=selector=>{
  if(!nodes.has(selector))nodes.set(selector,libraryControl());
  return nodes.get(selector);
 };
 const photos=[
  ['AX01'],['AX02'],['AX02',true],['AX03',true],
  ['AX04',false,true],['AX05',false,true],['AX06']
 ].map(([article,defect,prototype],i)=>({article,defect,prototype,url:'https://storage/photo'+i}));
 const gallery=mountLibrary({
  root:{querySelector:get},orders:()=>[],cache:new Map(),
  watchMarks:next=>{next(new Map([['AX05',false],['AX06',true]]));return ()=>{};},
  watchPacked:next=>{next(photos);return ()=>{};},esc:String,source:()=>'',format:()=>''
 });
 const list=get('[data-list]'),filter=get('[data-missing]');
 try{
  assert.match(list.innerHTML,/data-group="AX03"/);
  list.onclick({target:{closest:()=>({dataset:{group:'AX03'}})}});
  assert.match(list.innerHTML,/data-photo="https:\/\/storage\/photo3"/);
  assert.match(list.innerHTML,/class="library-defect">Дефект/);
  filter.onclick();
  assert.equal(filter.querySelector('[data-count]').textContent,'3');
  for(const id of ['AX01','AX02','AX05'])assert.ok(list.innerHTML.includes('data-group="'+id+'"'));
  for(const id of ['AX03','AX04','AX06'])assert.ok(!list.innerHTML.includes('data-group="'+id+'"'));
  const input=get('input');
  input.value='AX03';input.oninput();
  assert.equal(filter.querySelector('[data-count]').textContent,'0');
  assert.match(list.innerHTML,/Нет позиций для загрузки/);
 }finally{gallery.stop();}
});

test('Stock without photos merges addresses and ignores defects and publication marks',async()=>{
 const {mountLibrary,stockRows}=await import('../photo-library.mjs');
 const items=stockRows([['Описание','Артикул','Место хранения'],['A','AX01','S1'],['A','ax01','S2'],['B','AX02','S3'],['C','AX03','S4']]);
 assert.equal(items.length,3);
 const nodes=new Map(),get=k=>{if(!nodes.has(k))nodes.set(k,libraryControl());return nodes.get(k);};
 let update;
 const gallery=mountLibrary({
  root:{querySelector:get},orders:()=>[],cache:new Map(),esc:String,format:()=>'',source:()=>'',
  watchStock:next=>next({items}),watchMarks:next=>{next(new Map([['AX01',true]]));return ()=>{};},
  watchPacked:next=>{update=next;}
 });
 try{
  const rows=[{article:'AX01',defect:true,url:'https://storage/d'},{article:'AX02',url:'https://storage/a'}];
  update(rows);
  get('[data-empty]').onclick();
  assert.equal(get('[data-empty]').querySelector('[data-count]').textContent,'2');
  assert.match(get('[data-list]').innerHTML,/AX01.*S1 · S2.*AX03/);
  assert.doesNotMatch(get('[data-list]').innerHTML,/AX02|<img|data-publish/);
  get('input').value='AX01';get('input').oninput();
  assert.equal(get('[data-empty]').querySelector('[data-count]').textContent,'1');
  update([...rows,{article:'AX01',url:'https://storage/b'}]);
  assert.equal(get('[data-empty]').querySelector('[data-count]').textContent,'0');
 }finally{gallery.stop();}
});

test('Availability replaces the balance list independently of addresses and keeps archived photos',async()=>{
 const {availabilityRows,mountLibrary}=await import('../photo-library.mjs');
 const header=['Бренд','Артикул','Номенклатура','Кількість','Цена'];
 const items=availabilityRows([header,['X','001','A',2,99],['X','001','A','3'],['Y','002','B',0],['Z','003','C',-1],['Z','004','D',1]]);
 assert.deepEqual(items.map(x=>[x.code,x.qty]),[['001',5],['004',1]]);
 assert.equal(availabilityRows([header,['X','001','A','?']]),null);
 assert.deepEqual(availabilityRows([header,['X','001','A',0]]),[]);
 const nodes=new Map(),get=k=>{if(!nodes.has(k))nodes.set(k,libraryControl());return nodes.get(k);};
 let update;
 const gallery=mountLibrary({
  root:{querySelector:get},orders:()=>[],cache:new Map(),esc:String,format:()=>'',source:()=>'',
  watchStock:next=>next({items:[{key:'001',locations:['S1']},{key:'008',locations:['S3']}]}),
  watchAvailability:next=>{update=next;next({items});},
  watchMarks:next=>{next(new Map());return ()=>{};},
  watchPacked:next=>next(['001','002','004'].map(article=>({article,url:'https://storage/'+article,defect:article==='001'})))
 });
 try{
  const html=()=>get('[data-list]').innerHTML;
  assert.doesNotMatch(html(),/002/);
  const all=get('[data-all-photos]'),inStock=get('[data-in-stock]');
  assert.equal(inStock['aria-pressed'],'true');
  assert.equal(inStock.querySelector('[data-count]').textContent,'2');
  assert.equal(all['aria-pressed'],'false');
  inStock.onclick();
  assert.match(html(),/002/);
  assert.equal(all['aria-pressed'],'true');
  inStock.onclick();
  get('[data-missing]').onclick();
  assert.equal(get('[data-missing]')['aria-pressed'],'true');
  get('input').value='002';
  get('input').oninput();
  all.onclick();
  assert.equal(get('input').value,'002');
  assert.equal(inStock['aria-pressed'],'false');
  assert.equal(get('[data-missing]')['aria-pressed'],'false');
  assert.match(html(),/002/);
  assert.doesNotMatch(html(),/004/);
  get('input').value='';
  get('input').oninput();
  get('[data-empty]').onclick();
  assert.match(html(),/001.*5 шт.*S1/);
  assert.doesNotMatch(html(),/004|008/);
  update({items:[]});
  assert.equal(get('[data-empty]').querySelector('[data-count]').textContent,'0');
 }finally{gallery.stop();}
});

test('Photo library shows the catalog before the order archive and does not redraw unchanged cards',async()=>{
 const {mountLibrary}=await import('../photo-library.mjs');
 const nodes=new Map();let writes=0,html='',notifyMarks,resolveCatalog;
 const list={get innerHTML(){return html},set innerHTML(v){writes++;html=v}};
 const get=k=>{if(k==='[data-list]')return list;if(!nodes.has(k))nodes.set(k,libraryControl());return nodes.get(k)};
 const gallery=mountLibrary({
  root:{querySelector:get},orders:()=>[],cache:new Map(),historyReady:false,
  loadCatalog:()=>new Promise(resolve=>{resolveCatalog=resolve}),
  watchMarks:next=>{notifyMarks=next;next(new Map());return ()=>{};},
  esc:String,source:url=>'src="'+url+'"',format:()=>'',mapLimited:(a,n,f)=>Promise.all(a.map(f))
 });
 try{
  resolveCatalog({rows:[{article:'AX01',url:'https://storage/one',prototype:true}],unmatched:[]});
  await Promise.resolve();
  assert.match(html,/AX01/);
  assert.match(html,/loading="eager"/);
  assert.match(get('[role=status]').textContent,/Загружаю историю заказов/);
  const before=writes;
  notifyMarks(new Map());
  assert.equal(writes,before,'unchanged metadata should not redraw the photo list');
  gallery.historyUnavailable();
  assert.match(html,/AX01/);
  await gallery.sync();
  assert.doesNotMatch(get('[role=status]').textContent,/История заказов недоступна/);
  assert.match(html,/AX01/);
 }finally{gallery.stop();}
});

test('Photo search shows exact addresses independently of photos, discarding late replies',async t=>{
 const {mountLibrary}=await import('../photo-library.mjs');
 t.mock.timers.enable({apis:['setTimeout']});
 const nodes=new Map(),get=k=>{
  if(!nodes.has(k))nodes.set(k,{value:'',isConnected:true,closest:()=>null,setAttribute(){}});
  return nodes.get(k);
 };
 const input=get('input'),hint=get('#libraryAddress'),calls=[];
 let finishFirst;
 const gallery=mountLibrary({
  root:{querySelector:get},orders:()=>[],cache:new Map(),historyReady:false,
  watchMarks:next=>{next(new Map());return ()=>{};},
  getStorageAddresses:([article])=>{
   calls.push(article);
   if(article==='AX01')return new Promise(resolve=>{finishFirst=()=>resolve(new Map([[article,'📍 S1-A-1']]));});
   if(article==='ERR')throw Error('Offline');
   return new Map([[article,'📍 S3-B-2, S4-K-9']]);
  }
 });
 const type=code=>{input.value=code;input.oninput();};
 const settle=async()=>{t.mock.timers.tick(350);await Promise.resolve();};
 try{
  type('AX');type(' AX01 ');await settle();
  type('AX02');await settle();
  finishFirst();await Promise.resolve();
  assert.equal(hint.textContent,'📍 S3-B-2, S4-K-9');
  type('ERR');assert.doesNotMatch(hint.textContent,/S3/);await settle();
  assert.match(hint.textContent,/временно недоступен/);
  type('AX03');type('');await settle();
  assert.equal(hint.hidden,true);
  assert.deepEqual(calls,['AX01','AX02','ERR']);
 }finally{gallery.stop();}
});

test('four units accept four gallery images together and retain them on later additions',async()=>{
 const {ctx,order,inputs,writes}=setup();
 order.articles[0].quantity=4;
 ctx.uploadPhotos=async(id,entry,files)=>files.map(f=>'https://photo/'+f.name);
 ctx.toggleArticleCollected(0,'gallery');
 assert.equal(inputs[0].multiple,true);
 inputs[0].files=['one','two','three','four'].map(name=>({name}));
 await inputs[0].onchange();
 assert.equal(order.status,'Собран');
 assert.equal(writes.filter(w=>w.e.articleIndex===0).length,1);
 const urls=()=>Array.from(ctx.collectionPhotoUrls(order,order.articles[0],0));
 assert.deepEqual(urls(),inputs[0].files.map(f=>'https://photo/'+f.name));
 const snapshot=ctx.normalizeArticles(order.articles);
 await ctx.saveCollection('a',0,snapshot,'worker','Склад',[{file:{name:'extra'},turns:0}],{append:true});
 assert.equal(order.status,'Собран');
 assert.equal(order.articles[0].collected,true);
 assert.equal(urls().length,5);
 assert.equal(writes.filter(w=>w.e.text.startsWith('Заказ собран')).length,1);
 assert.equal(buildOrderHistory(order).filter(event=>event.entry?.photos?.length).length,2);
});
test('collection batches respect five photos per entry and a failed group never marks the line',async()=>{
 const {ctx,order,writes}=setup();
 order.articles[0].quantity=7;
 const shots=Array.from({length:7},(_,i)=>({file:{i},turns:i%4}));
 const snapshot=ctx.normalizeArticles(order.articles);
 const ids=[];
 let fail=true;
 ctx.uploadPhotos=async(id,entry,files,{turns})=>{
  assert.ok(files.length<=5);
  assert.deepEqual(Array.from(turns),files.map(f=>f.i%4));
  if(fail&&files[0].i===5)throw Error('offline');
  return files.map(f=>'https://photo/'+f.i);
 };
 const save=()=>ctx.saveCollection('a',0,snapshot,'worker','Склад',shots,{ids});
 await save();
 assert.equal(writes.length,0);
 assert.equal(order.articles[0].collected,false);
 const previous=ids.slice();
 fail=false;
 await save();
 assert.deepEqual(ids,previous);
 assert.deepEqual(writes.filter(w=>w.e.articleIndex===0).map(w=>w.e.photos.length),[5,2]);
 assert.equal(order.status,'Собран');
 assert.equal(ctx.collectionPhotoUrls(order,order.articles[0],0).length,7);
});
test('a quantity change or an incomplete upload prevents batch confirmation',async()=>{
 const {ctx,order,writes,inputs}=setup();
 order.articles[0].quantity=4;
 ctx.toggleArticleCollected(0,'gallery');
 inputs[0].files=[{},{},{},{}];
 await inputs[0].onchange();
 assert.equal(writes.length,0);
 ctx.toggleArticleCollected(0,'gallery');
 inputs[1].files=inputs[0].files;
 ctx.uploadPhotos=async()=>{order.articles[0].quantity=2;return ['a','b','c','d'];};
 await inputs[1].onchange();
 assert.equal(writes.length,0);
 assert.equal(order.articles[0].collected,false);
});
