// Each row fills the same width. Split at the nearest cumulative aspect ratio
// so vertical and horizontal originals keep their order and their full frame.
function balancedRows(ratios, count) {
  const rows=[];
  let remaining=ratios.reduce((a,b)=>a+b,0),start=0;
  for(let left=count;left>0;left--){
    const target=remaining/left;
    let end=start+1, sum=ratios[start];
    while(end<=ratios.length-left && (left===1 || sum+ratios[end]/2<target)){
      sum+=ratios[end++];
    }
    rows.push({start,end,sum});
    remaining-=sum;
    start=end;
  }
  return rows;
}

function chooseRows(ratios) {
  let best, bestScore=Infinity;
  for(let count=1;count<=ratios.length;count++){
    const rows=balancedRows(ratios,count);
    const height=rows.reduce((h,row)=>h+1/row.sum,0);
    // Favor a nearly square or slightly tall result for viewing on a phone.
    // Penalize very small tiles relative to the average area per photo.
    let score=Math.abs(Math.log(height/1.1));
    for(const {start,end,sum} of rows){
      for(let i=start;i<end;i++){
        const relative=ratios.length*ratios[i]/(sum*sum*height);
        score+=.7*Math.abs(Math.log(relative))/ratios.length;
      }
    }
    if(score<bestScore){best=rows;bestScore=score;}
  }
  return best;
}

export function planPhotoCollage(images,hasLabel,pixelBudget=12000000){
  const ratios=images.map(image=>image.naturalWidth/image.naturalHeight);
  const rows=chooseRows(ratios);
  // Use source pixels when available. Limit both dimensions and total canvas
  // memory, including the optional name, on phones and desktop alike.
  const titleRatio=hasLabel ? .065 : 0;
  const heightRatio=rows.reduce((h,row)=>h+1/row.sum,0)+titleRatio+.003*(rows.length-1);
  let sourceWidth=0;
  for(const {start,end,sum} of rows){
    for(let i=start;i<end;i++)sourceWidth=Math.max(sourceWidth,images[i].naturalHeight*sum);
  }
  const width=Math.floor(Math.min(sourceWidth,4096,4096/heightRatio,Math.sqrt(pixelBudget/heightRatio)));
  const header=Math.floor(titleRatio*width),gap=Math.floor(width*.003);
  const tiles=[];
  let y=header;
  for(const {start,end,sum} of rows){
    const available=width-gap*(end-start-1);
    const rowHeight=Math.floor(available/sum);
    let x=0,used=0;
    for(let i=start;i<end;i++){
      used+=ratios[i];
      const right=Math.round(available*used/sum)+gap*(i-start);
      if(right<=x || rowHeight<1)throw new Error('Не удалось разместить фото. Проверьте пропорции снимков.');
      tiles.push({x,y,w:right-x,h:rowHeight});
      x=right+gap;
    }
    y+=rowHeight+gap;
  }
  return {width,height:y-gap,header,tiles};
}
