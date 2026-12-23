import {readFile,readdir} from 'node:fs/promises';
import {stdin} from 'node:process';
import {setTimeout as wait} from 'node:timers/promises';

export function parseIndex(json){
 const entries=JSON.parse(json);
 if(entries.length!==5266 || new Set(entries.map(e=>e[1])).size!==5266 ||
    entries.some(([article,id])=>typeof article!=='string'|| !/^[a-f0-9]{24}-[12]$/.test(id)))throw Error('Invalid catalog');
 return entries;
}

export async function ensure(request,id,key,type,value){
 const read=()=>request(id,'GET');
 let doc=await read();
 if(!doc){
  await request(id+'?currentDocument.exists=false','PATCH',{fields:{[key]:{[type]:value}}});
  doc=await read();
 }
 if(doc?.fields?.[key]?.[type]!==value)throw Error('Cloud verification failed: '+id);
}

async function main(){
 const dir='assets/prototype/';
 const json=await readFile('prototype-photos.json','utf8');
 const entries=parseIndex(json);
 const files=new Set(await readdir(dir));
 if(JSON.parse(await readFile(dir+'snapshot.json','utf8')).count!==entries.length ||
    files.size!==entries.length+1 || entries.some(([,id])=>!files.has(id+'.webp')))throw Error('Unexpected catalog files');
 let token='';
 for await(const data of stdin)token+=data;
 token=token.trim();
 if(!token||/\s/.test(token))throw Error('Run gcloud auth login');
 const base='https://firestore.googleapis.com/v1/projects/sklad-18f38/databases/(default)/documents/staffCatalog/';
 async function request(path,method,body){
  for(let i=0;i<6;i++){
   const r=await fetch(base+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(45000)});
   if(method==='GET'&&r.status===404)return null;
   if(r.ok)return r.json();
   if(r.status===409&&method==='PATCH')return null;
   if(r.status!==429&&r.status<500)throw Error('Firestore HTTP '+r.status);
   await wait(1000*2**i);
  }
  throw Error('Retry limit reached');
 }
 let next=0,done=0;
 await Promise.all(Array.from({length:6},async()=>{
  while(next<entries.length){
   const [,id]=entries[next++];
   const file=await readFile(dir+id+'.webp');
   if(file.length>1000000||file.toString('ascii',0,4)!=='RIFF'||file.toString('ascii',8,12)!=='WEBP'||
      file.readUInt32LE(4)+8!==file.length)throw Error('Invalid WebP: '+id);
   await ensure(request,'catalog-'+id,'image','bytesValue',file.toString('base64'));
   if(++done%100===0)console.log('Verified',done,'/',entries.length);
  }
 }));
 await ensure(request,'index','json','stringValue',json);
 console.log('Verified',done,'images and index.');
}

if(process.argv[2]==='--upload')await main();
