const test=require('node:test');
const assert=require('node:assert/strict');
const {planPacked,attachPacked}=require('./packed-items');
const unit=(article,id)=>({article,photo:'https://photo/'+id,uid:'worker',name:'Склад',ref:{id}});
const line=(article,quantity=1)=>({article,quantity,collected:false,shipmentChecked:false});

test('packed units match complete codes and 1C descriptions, never another suffix',()=>{
 const articles=['FP 1704 F2-PA','FP 1704 F2-P 2','01704','FP 1704 F2-P Фара правая','1704'].map(a=>line(a));
 const plan=planPacked({articles},[unit('fp1704f2-p','a'),unit('1704','b')]);
 assert.deepEqual(plan.matches.map(m=>m.index),[3,4]);
 assert.equal(plan.articles[3].shipmentChecked,false);
 assert.equal(articles[3].collected,false);
});
test('one package per unit, no partial consumption or reuse across identical lines',()=>{
 const articles=[line('A1',2),line('A1'),line('A1')];
 const items=[unit('A1','a'),unit('A1','b')];
 assert.deepEqual(planPacked({articles},items).articles.map(a=>a.collected),[true,false,false]);
 assert.equal(planPacked({articles:[articles[0]]},items.slice(1)).matches.length,0);
 assert.deepEqual(planPacked({articles},items,new Set([0])).matches.map(m=>m.units[0].ref.id),['a','b']);
});

function fixture(articles,items,status='Создан',defects=[]){
 const order={articles,status};
 const written=new Map(),removed=[];
 const ref={collection:name=>({doc:id=>name+'/'+id,where:()=>name})};
 const createTime={isEqual:t=>t===createTime};
 const snapshot={ref,exists:true,createTime,data:()=>order};
 const db={
  collection:name=>({where:(field,op,cutoff)=>{
   assert.equal(name,'packedItems');assert.equal(field,'createdAt');assert.equal(op,'<=');assert.equal(cutoff,createTime);
   return {orderBy:()=>name};
  }}),
  runTransaction:fn=>fn({
   get:async key=>{
    if(key===ref)return snapshot;
    if(key==='packedItems')return {empty:!items.length,docs:items.map(item=>({ref:item.ref,data:()=>item}))};
    if(key==='entries')return {docs:defects.map(d=>({data:()=>d}))};
    return {exists:written.has(key)};
   },
   update:(target,patch)=>{assert.equal(target,ref);Object.assign(order,patch)},
   create:(path,data)=>{assert.ok(!written.has(path));written.set(path,data)},
   delete:doc=>removed.push(doc.id)
  })
 };
 return {order,written,removed,run:()=>attachPacked(db,snapshot)};
}

test('order gets the right photo per position, full assembly and one-time consumption',async()=>{
 const f=fixture([line('A1'),line('B2')],[unit('B2','b'),unit('A1','a')]);
 await f.run();
 assert.equal(f.order.status,'Собран');
 assert.equal(f.order.assemblyInProgress,false);
 assert.ok(f.order.articles.every(row=>row.collected));
 const entry=f.written.get('entries/packed_b');
 assert.equal(entry.kind,'system');
 assert.equal(entry.articleIndex,1);
 assert.equal(entry.article,'B2');
 assert.deepEqual(entry.photos,['https://photo/b']);
 f.order.articles[1].collected=false;
 await f.run();
 assert.deepEqual(f.removed,['a','b']);
});
test('partial order stays open, defects and closed orders do not consume stock',async()=>{
 const f=fixture([line('A1'),line('B2')],[unit('A1','a'),unit('B2','b')],'Создан',[{articleIndex:1}]);
 await f.run();
 assert.equal(f.order.assemblyInProgress,true);
 assert.equal(f.order.status,'Создан');
 assert.deepEqual(f.removed,['a']);
 for(const status of ['Отменён','Отгружен кладовщиком','Возврат']){
  const closed=fixture([line('A1')],[unit('A1','a')],status);
  await closed.run();
  assert.deepEqual(closed.removed,[]);
 }
});

test('warehouse capture saves a rotated photo and article, without requiring an order',async()=>{
 const source=require('node:fs').readFileSync('../app.js','utf8');
 const {createStorageHint}=await import('../storage-hint.mjs');
 const controls={packedAddress:{isConnected:true,closest:()=>null},packedArticle:{value:'  FP 1704 F2-P  ',isConnected:true},packedButton:{addEventListener(){}}};
 let picker,saved,opened=0,stopped=0;
 const context={
  ...await import('../packed-photos.mjs'),
  attachPartSearch:()=>({close(){}}),createStorageHint,lookupWarehouseMapAddresses:async ([article])=>new Map([[article,'📍 S2-C-4, S4-J-9']]),
  $:id=>controls[id]??={},state:{role:'warehouse'},signedInUser:{uid:'worker'},profileName:'Склад',
  showModal:()=>opened++,button(){},modal:{hidden:false},db:{},collection:(_,name)=>name,
  onSnapshot:()=>()=>stopped++,query(){},orderBy(){},doc:(name,id)=>name+'/'+id,
  document:{createElement:()=>picker={setAttribute(k,v){this[k]=v},click(){}}},
  reviewCollectionBatch:(files,item,count,save)=>{picker.result=save(files.map(file=>({file,turns:1})))},
  uploadPhotos:async (order,id,photos,options)=>{
   assert.equal(order,'packed');assert.equal(id,'abc');assert.equal(options.turns,1);
   assert.deepEqual([...photos],['file']);return ['https://photo/abc'];
  },
  assertPhotoSession(){},crypto:{randomUUID:()=> 'abc'},serverTimestamp:()=>123,
  setDoc:async (path,data)=>{saved={path,...data}}
 };
 const pick=source.slice(source.indexOf('function pickCollectionFiles('),source.indexOf('function reviewCollectionBatch('));
 require('node:vm').runInNewContext(pick+source.slice(source.indexOf('function showPackedItems()'),source.indexOf('// A click covers both mouse')),context);
 context.showPackedItems();
 assert.equal(opened,1);
 controls.packedArticle.oninput();
 await new Promise(resolve=>setTimeout(resolve,350));
 assert.equal(controls.packedAddress.textContent,'📍 S2-C-4, S4-J-9');
 controls.packedCamera.onclick();
 assert.equal(picker.capture,'environment');
 picker.files=['file'];picker.onchange();await picker.result;
 assert.deepEqual(saved,{path:'packedItems/abc',article:'FP 1704 F2-P',name:'Склад',uid:'worker',photo:'https://photo/abc',createdAt:123});
 assert.equal(controls.packedArticle.value,'');
 assert.equal(controls.packedAddress.hidden,true);
 context.modal.stopPacked();assert.equal(stopped,1);
});

const {randomUUID}=require('node:crypto');
const photosFor=(id,count)=>Array.from({length:count},(_,i)=>
 'https://firebasestorage.googleapis.com/v0/b/sklad-18f38.firebasestorage.app/o/orders%2Fpacked%2F'+id+
 '%2Fphoto-'+(i+1)+'-'+randomUUID()+'.jpg?alt=media&token='+randomUUID()+(i%2?'':'#preview='+randomUUID()));

test('multiple views stay with one unit in the queue, photo library and linked order',async()=>{
 const {packedPhotoLink,packedPhotos,packedPhotoRows}=await import('../packed-photos.mjs');
 const {orderPhotoRows,photoGroups}=await import('../photo-library.mjs');
 const id=randomUUID(),urls=photosFor(id,5),item={...unit('A1',id),photo:packedPhotoLink(urls)};
 assert.ok(item.photo.length<2048);
 assert.equal(item.photo.split('#')[0],urls[0].split('#')[0]);
 assert.deepEqual(packedPhotos(item.photo),urls);
 assert.deepEqual(packedPhotoRows(item).map(row=>row.url),urls);
 assert.equal(planPacked({articles:[line('A1',2)]},[item]).matches.length,0);
 const f=fixture([line('A1')],[item]);
 await f.run();
 assert.deepEqual(f.removed,[id]);
 const key='packed_'+id,raw=f.written.get('entries/'+key);
 const source=require('node:fs').readFileSync('../app.js','utf8');
 const context={packedPhotos};
 require('node:vm').runInNewContext(source.slice(source.indexOf('function entryFromCloud('),source.indexOf('function orderToCloud(')),context);
 const entry=context.entryFromCloud(key,raw);
 assert.deepEqual(entry.photos,urls);
 const rows=orderPhotoRows([entry],111);
 assert.deepEqual(rows.map(row=>row.url),urls);
 assert.equal(photoGroups([...rows,...packedPhotoRows(item)])[0].photos.length,5);
 assert.deepEqual(context.entryFromCloud('other',{photos:['old']}).photos,['old']);
});

test('legacy images remain unchanged and only valid siblings of this unit can join it',async()=>{
 const {packedPhotoLink,packedPhotos}=await import('../packed-photos.mjs');
 const urls=photosFor(randomUUID(),6);
 assert.equal(packedPhotoLink([urls[0]]),urls[0]);
 assert.deepEqual(packedPhotos(urls[0]),[urls[0]]);
 assert.deepEqual(packedPhotos(urls[0]+'&views=https://other.example/photo'),[urls[0]]);
 assert.throws(()=>packedPhotoLink([urls[0],photosFor(randomUUID(),2)[1]]));
 assert.throws(()=>packedPhotoLink([urls[0],urls[2]]));
 assert.throws(()=>packedPhotoLink(urls));
 const pair=[urls[0].split('#')[0],urls[1]];
 assert.deepEqual(packedPhotos(packedPhotoLink(pair)),pair);
});
