// One camera decode, two JPEGs. No DOM access or uploads in this worker.
self.onmessage=async ({data:{file,turns=0}})=>{
 let bitmap;
 try{
  bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
  const draw=limit=>{
   const ratio=Math.min(1,limit/Math.max(bitmap.width,bitmap.height));
   const width=Math.max(1,Math.round(bitmap.width*ratio));
   const height=Math.max(1,Math.round(bitmap.height*ratio));
   const canvas=new OffscreenCanvas(turns%2?height:width,turns%2?width:height);
   const ctx=canvas.getContext('2d',{alpha:false});
   ctx.fillStyle='#fff';
   ctx.fillRect(0,0,canvas.width,canvas.height);
   if(turns){
    ctx.translate(canvas.width/2,canvas.height/2);
    ctx.rotate(turns*Math.PI/2);
    ctx.translate(-width/2,-height/2);
   }
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(bitmap,0,0,width,height);
   return canvas;
  };
  const encode=(canvas,quality)=>canvas.convertToBlob({type:'image/jpeg',quality});
  const preview=await encode(draw(384),.82);
  if(preview.type!=='image/jpeg')throw Error('JPEG unavailable');
  self.postMessage({preview});
  const main=draw(2560);
  bitmap.close();
  bitmap=null;
  let photo=await encode(main,.94);
  if(photo.size>4*1024*1024)photo=await encode(main,.90);
  if(photo.type!=='image/jpeg'||!photo.size)throw Error('JPEG unavailable');
  self.postMessage({photo});
 }catch{
  self.postMessage({fallback:true});
 }finally{bitmap?.close();}
};
