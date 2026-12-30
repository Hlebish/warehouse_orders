// Keep the small index separate from image bytes. Both use authenticated product reads.
export async function unpack(files,CFB){
 const photos=new Map();
 let total=0;
 for(const file of files){
  if(file.size>32000000)throw Error('Архив больше 32 МБ');
  const zip=CFB.read(new Uint8Array(await file.arrayBuffer()),{type:'array'});
  for(const entry of zip.FileIndex){
   const match=/^(.+)\.(png|jpe?g)$/i.exec(entry.name);
   if(!match||entry.name.startsWith('.'))continue;
   const data=new Uint8Array(entry.content),article=match[1].trim();
   total+=data.length;
   if(!article||article.length>120||!data.length||data.length>950000||total>64000000)
    throw Error('Проверьте имя и размер файла '+entry.name+' (до 950 КБ на фото и 64 МБ всего)');
   const type=match[2].toLowerCase()==='png'?'image/png':'image/jpeg';
   const bytes=await crypto.subtle.digest('SHA-256',await new Blob([article.toUpperCase(),'\0',data]).arrayBuffer());
   const id=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
   photos.set(id,{article,id,data,type});
  }
 }
 if(!photos.size)throw Error('В ZIP нет фото JPG или PNG');
 return [...photos.values()];
}

export function privatePhotos({root,watch,read,save,loadZip,mapLimited}){
 const urls=new Map(),pending=new Map();
 let closed=false;
 // Thumbnails and the full-screen viewer share one authenticated read per photo.
 async function resolve(id){
  if(closed)throw Error('База фотографий закрыта');
  if(!pending.has(id))pending.set(id,read(id).then(blob=>{
   if(!closed)urls.set(id,URL.createObjectURL(blob));
  }).catch(e=>{pending.delete(id);throw e;}));
  await pending.get(id);
  if(closed)throw Error('База фотографий закрыта');
  return urls.get(id);
 }
 async function show(img){
  observer.unobserve(img);
  try{
   img.src=await resolve(img.dataset.privateId);
   const button=img.closest('[data-private-open]');
   if(button)button.dataset.photo=img.src;
  }catch{img.alt='Не удалось загрузить фото';}
 }
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting)void show(e.target);
 },{rootMargin:'300px'});
 const button=root.querySelector('[data-import-zip]'),picker=root.querySelector('[data-zip]');
 if(button){
  button.onclick=()=>picker.click();
  picker.onchange=async()=>{
   const files=[...picker.files];picker.value='';
   if(!files.length)return;
   button.disabled=true;
   const status=root.querySelector('[data-zip-status]');
   let added=0,done=0;
   try{
    status.textContent='Проверяю архивы…';
    const items=await unpack(files,(await loadZip()).CFB);
    await mapLimited(items,3,async item=>{
     const image=await createImageBitmap(new Blob([item.data],{type:item.type}));
     image.close();
    });
    await mapLimited(items,4,async item=>{
     if(await save(item))added++;
     status.textContent='Проверено '+(++done)+' из '+items.length;
    });
    status.textContent='Добавлено '+added+' · уже в базе '+(done-added)+' · всего '+done;
   }catch(e){status.textContent='Добавлено '+added+'. Импорт прерван. '+e.message;}
   finally{button.disabled=false;}
  };
 }
 return {
  resolve,
  watch(next,error){return watch(items=>next(items.filter(p=>/^[a-f0-9]{64}$/.test(p?.id)&&typeof p.article==='string').map(({article,id})=>({article,privateId:id,url:'private:'+id}))),error);},
  scan(list){
   observer.disconnect();
   for(const img of list.querySelectorAll('img[data-private-id]')){
    if(urls.has(img.dataset.privateId))void show(img);
    else observer.observe(img);
   }
  },
  close(){closed=true;observer.disconnect();for(const url of urls.values())URL.revokeObjectURL(url);}
 };
}
