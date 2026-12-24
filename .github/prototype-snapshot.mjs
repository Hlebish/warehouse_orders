import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {articleHistoryKey} from '../warehouse-map-panel.mjs';

const root=new URL('../assets/prototype/',import.meta.url);
const hash=data=>createHash('sha256').update(data).digest('hex');
// These pairs show the same shot with different watermarks. Key them by
// content, so replacing either file (even under the same ID) cancels the match.
const variants=new Set(JSON.parse(readFileSync(new URL('./prototype-watermarks.json',import.meta.url))));
const sameShot=(a,b)=>a===b||variants.has(hash([a,b].sort().join(':')));

export function buildSnapshot(index,read=id=>readFileSync(new URL(id+'.webp',root))){
 const articles=new Map(),duplicates=[];
 for(const [article,id] of index){
  const key=articleHistoryKey(article);
  if(!key)continue;
  if(!articles.has(key))articles.set(key,[]);
  articles.get(key).push(id);
 }
 for(const ids of articles.values()){
  if(ids.length<2)continue;
  const shots=[];
  for(const id of ids){
   const digest=hash(read(id));
   const shot=shots.find(s=>sameShot(s.digest,digest));
   if(shot)shot.ids.push(id);
   else shots.push({digest,ids:[id]});
  }
  for(const shot of shots)if(shot.ids.length>1)duplicates.push(shot.ids);
 }
 return {count:index.length,duplicates};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const index=JSON.parse(readFileSync(new URL('../prototype-photos.json',import.meta.url)));
 writeFileSync(new URL('snapshot.json',root),JSON.stringify(buildSnapshot(index))+'\n');
}
