// One packedItems document represents one physical unit. The order trigger
// copies its photo URL verbatim. Keep the first JPEG usable on older clients
// and carry only sibling filenames and their download/preview tokens in the
// fragment, which browsers never send to Storage.
export const PACKED_PHOTO_LIMIT=5;
const folder=/^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/sklad-18f38\.firebasestorage\.app\/o\/orders%2Fpacked%2F[a-f0-9-]{36}%2F/i;
const sibling=/^photo-([1-5])-[a-f0-9-]{36}\.jpg\?alt=media&token=[\w-]+(?:#preview=[\w-]+)?$/;

export function packedPhotos(photo){
 if(typeof photo!=='string'||!photo)return [];
 const prefix=photo.includes('views=')&&photo.match(folder)?.[0];
 if(!prefix||photo.length>=2048)return [photo];
 const [cover,...parts]=photo.split(/[&#]views=/);
 if(!parts.length||parts.length>=PACKED_PHOTO_LIMIT||cover.slice(prefix.length).match(sibling)?.[1]!=='1')return [photo];
 const photos=[cover];
 for(const part of parts){
  let tail;
  try{tail=decodeURIComponent(part);}catch{return [cover];}
  if(tail.match(sibling)?.[1]!==String(photos.length+1))return [cover];
  photos.push(prefix+tail);
 }
 return photos;
}

export function packedPhotoLink(photos){
 const [cover]=photos;
 if(photos.length===1&&cover)return cover;
 const prefix=cover?.match(folder)?.[0];
 if(!prefix||photos.length>PACKED_PHOTO_LIMIT||!photos.every(url=>url?.startsWith(prefix)))
  throw Error('Не удалось объединить фото одной детали.');
 const parts=photos.slice(1).map(url=>'views='+encodeURIComponent(url.slice(prefix.length)));
 const link=cover+(cover.includes('#')?'&':'#')+parts.join('&');
 const decoded=packedPhotos(link);
 if(decoded.length!==photos.length||photos.some((url,i)=>url!==decoded[i]))
  throw Error('Не удалось сохранить все фото. Проверьте снимки и повторите.');
 return link;
}

export function packedPhotoRows(item){
 return packedPhotos(item.photo).map(url=>({article:item.article,url,date:item.createdAt,author:item.name,pending:true}));
}
