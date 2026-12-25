import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {planPhotoCollage} from '../photo-collage.mjs';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
test('collages draw stored photos and local files without requiring createImageBitmap',async()=>{
 const sizes=[],text=[],draws=[];const canvas={width:0,height:0,getContext:()=>({fillRect(){},fillText:value=>text.push(value),drawImage:(...args)=>draws.push(args)}),toBlob(callback){sizes.push([this.width,this.height]);callback(new Blob(['png'],{type:'image/png'}));}};
 const fetched=[],created=[],revoked=[],stored=new Blob(['jpeg'],{type:'image/jpeg'});
 const context={
  planPhotoCollage,document:{createElement:()=>canvas},
  fetchPhotoBlob:async url=>{fetched.push(url);return stored;},
  URL:{createObjectURL:blob=>{created.push(blob);return 'blob:'+created.length;},revokeObjectURL:url=>revoked.push(url)},
  Image:class{
   naturalWidth=900;
   naturalHeight=630;
   set src(url){this.onload();}
  }
 };
 vm.createContext(context);
 vm.runInContext(source.slice(source.indexOf('async function createDefectPhotoCollage('),source.indexOf('function openPhotoCollageTool(')),context);
 await context.createDefectPhotoCollage(['one','two']);assert.equal(text.length,0);assert.equal(draws.length,2);assert.deepEqual(sizes[0],[900,1262]);
 assert.deepEqual(draws.map(args=>args.slice(1)),[[0,0,900,630],[0,632,900,630]]);
 const files=[new Blob(['first'],{type:'image/png'}),new Blob(['second'],{type:'image/jpeg'})];
 await context.createDefectPhotoCollage(files,'Клиент, выбранный вручную');
 assert.deepEqual(text,['Клиент, выбранный вручную']);
 assert.deepEqual(fetched,['one','two']);
 assert.deepEqual(created,[stored,stored,...files]);
 assert.deepEqual(revoked,['blob:1','blob:2','blob:3','blob:4']);
});
test('copying a defect photo group never forwards a private comment into the collage or Android caption',async()=>{
 const argumentsList=[],captions=[];
 const context={window:{},navigator:{userAgent:'Browser',clipboard:{write:async()=>{}}},ClipboardItem:class{constructor(data){this.data=data;}},createDefectPhotoCollage:async(...args)=>{argumentsList.push(args);return new Blob();},toast(){},console};
 vm.createContext(context);vm.runInContext(source.slice(source.indexOf('async function copyPhotoGroup('),source.indexOf('async function copyPhotoToClipboard(')),context);
 await context.copyPhotoGroup(['a','b'],'Личный комментарий о дефекте');assert.equal(argumentsList[0].length,1);
 context.window.AndroidWarehouse={sharePhotosToViber:(_urls,caption)=>captions.push(caption)};await context.copyPhotoGroup(['a','b'],'Личный комментарий');assert.deepEqual(captions,['']);
});

const landscape={naturalWidth:4000,naturalHeight:3000};
const portrait={naturalWidth:3000,naturalHeight:4000};
test('two horizontal photos stack and portrait photos sit side by side at high resolution',()=>{
 const wide=planPhotoCollage([landscape,landscape],false);
 const tall=planPhotoCollage([portrait,portrait],false);
 assert.ok(wide.tiles.every(t=>t.x===0 && t.w>2400 && t.h>1800));
 assert.ok(tall.tiles.every(t=>t.y===0 && t.h>2400 && t.w>1800));
 assert.equal(tall.tiles[1].x+tall.tiles[1].w,tall.width);
});
test('mixed layouts keep every photo in order, fit within the canvas, and fill the last row',()=>{
 for(let count=2;count<=12;count++){
  const images=Array.from({length:count},(_,i)=>i%3?portrait:landscape);
  for(const label of [true,false]){
   const {width,height,header,tiles}=planPhotoCollage(images,label);
   assert.ok(width<=4096 && height<=4096 && width*height<=12000000);
   assert.equal(header>0,label);
   assert.equal(tiles.length,count);
   for(const [i,t] of tiles.entries()){
    assert.ok(t.x>=0 && t.y>=header && t.x+t.w<=width && t.y+t.h<=height);
    assert.ok(Math.abs(t.w/t.h-images[i].naturalWidth/images[i].naturalHeight)<.005);
    const prev=tiles[i-1];
    if(prev)assert.ok(t.y>=prev.y+prev.h || (t.y===prev.y && t.x>=prev.x+prev.w));
   }
   assert.equal(tiles.at(-1).x+tiles.at(-1).w,width);
   assert.equal(tiles.at(-1).y+tiles.at(-1).h,height);
  }
 }
});
test('large PNGs are rendered again from the originals under the sharing limit',async()=>{
 const sizes=[],draws=[];
 const canvas={getContext:()=>({fillRect(){},drawImage(img){draws.push(img);}}),
  toBlob(callback,type){
   assert.equal(type,'image/png');
   sizes.push(this.width*this.height);
   callback({size:(sizes.length===1?30:19)*1024*1024});
  }};
 const context={planPhotoCollage,document:{createElement:()=>canvas},URL,
  Image:class{naturalWidth=4000;naturalHeight=3000;set src(value){this.onload();}}};
 vm.createContext(context);
 vm.runInContext(source.slice(source.indexOf('async function createDefectPhotoCollage('),source.indexOf('function openPhotoCollageTool(')),context);
 const result=await context.createDefectPhotoCollage([new Blob(),new Blob()]);
 assert.equal(result.size,19*1024*1024);
 assert.equal(sizes.length,2);
 assert.ok(sizes[1]<sizes[0]);
 assert.equal(draws[0],draws[2]);
 assert.equal(draws[1],draws[3]);
 assert.equal(canvas.width,1);
});
