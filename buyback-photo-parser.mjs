// Pure invoice OCR parser. Keep identifiers as strings: leading zeroes and spaces are meaningful.
const clean = value => String(value || '').normalize('NFKC').replace(/\u00a0/g, ' ').replace(/[|│]/g, ' ').replace(/[‐‑–—]/g, '-').trim();
const spaced = value => clean(value).replace(/\s+/g, ' ');
const vendorPatterns = [
  {supplier:'Форма Партс', pattern:/ФОРМА\s*ПАРТС|FORMA\s*PARTS|\bS[IІ]?19[-\s]\d{7,}/i},
  {supplier:'АвтоНова-Д Плюс', pattern:/АВТО\s*НОВА|AUTONOVA|АВТОНОВА|АПА\s*\d{5,}/i},
  {supplier:'ЕЛІТ-Україна', pattern:/ЕЛІТ[-\s]*УКРАЇНА|ELIT[-\s]*UKRAINE|ЕЛІТ[-\s]*УКРАИНА|\bDP26F\d{6,}/i}
];
function classify(full) {
  const header = full.slice(0, 4500).toUpperCase();
  const known = vendorPatterns.find(entry => entry.pattern.test(header))?.supplier;
  if (known) return known;
  // A cropped photograph may lose the supplier header; use recognizable article prefixes.
  if (/\bFP\s*\d{2,5}\s+[A-Z0-9-]{2,8}\b/i.test(full)) return 'Форма Партс';
  if (/\b(?:S\s+(?:SF|PC)\s+[A-Z0-9]{3,}|MOB\s+\d{4,}|0\s*451\s*\d{3}\s*\d{3})\b/i.test(full)) return 'ЕЛІТ-Україна';
  if (/(?:^|\s)(?:[aа]\d{1,4}|G\d+\/\d+)\s+[A-Z0-9][A-Z0-9./-]{4,}\b/im.test(full)) return 'АвтоНова-Д Плюс';
  return '';
}
function dateFromText(text) {
  const m = text.match(/(?:ВИДАТКОВА\s+)?НАКЛАДНА[\s\S]{0,100}?(?:від|от)\s*(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/i);
  if (!m) {
    const named = text.match(/(?:ВИДАТКОВА\s+)?НАКЛАДНА[^\n]{0,100}?(?:від|от)\s*(\d{1,2})\s+([\p{L}]+)\s+(\d{4})/iu);
    const months = {січня:1,лютого:2,березня:3,квітня:4,травня:5,червня:6,липня:7,серпня:8,вересня:9,жовтня:10,листопада:11,грудня:12,января:1,февраля:2,марта:3,апреля:4,мая:5,июня:6,июля:7,августа:8,сентября:9,октября:10,ноября:11,декабря:12};
    if (!named) return '';
    const month = months[named[2].toLowerCase()];
    if (!month) return '';
    const day = Number(named[1]), year = Number(named[3]);
    const candidate = new Date(Date.UTC(year, month - 1, day));
    return candidate.getUTCFullYear() === year && candidate.getUTCMonth() === month - 1 && candidate.getUTCDate() === day
      ? year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0') : '';
  }
  const day = Number(m[1]), month = Number(m[2]), year = Number(m[3]) + (m[3].length === 2 ? 2000 : 0);
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day
    ? year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0') : '';
}
function getInvoiceNumber(text) {
  const nova=text.match(/АПА\s*(\d{6,10})\b/i);
  if(nova)return 'АПА'+nova[1];
  return (text.match(/\b(?:S[IІ]?19[-\s]\d{7,9}|DP\d{2}[A-Z]\d{6,10})\b/i) || [])[0]?.replace(/\s+/g, '-') || '';
}
function quantityFromTail(tail, supplier) {
  // Suppliers place quantity before OR after unit/price. Only accept unambiguous matches.
  let m = null;
  if (supplier === 'ЕЛІТ-Україна') {
    m = tail.match(/(?:^|\s)шт\.?\s+\d{1,6}[,.]\d{2}\s+(\d{1,4})(?=\s|$)/i)
      || tail.match(/(?:^|\s)(\d{1,4})\s*шт\.?(?=\s|$)/i);
  } else if (supplier === 'АвтоНова-Д Плюс') {
    m = tail.match(/(?:^|\s)(\d{1,4})\s*шт\.?(?=\s|$)/i) || tail.match(/(?:^|\s)шт\.?\s*(\d{1,4})(?=\s|$)/i);
  } else {
    m = tail.match(/(?:^|\s)шт\.?\s*(\d{1,4})(?=\s|$)/i) || tail.match(/(?:^|\s)(\d{1,4})\s*шт\.?(?=\s|$)/i);
  }
  const q = m ? Number(m[1]) : NaN;
  return {quantity: Number.isInteger(q) && q > 0 && q <= 100000 ? q : 1, guessed: !Number.isInteger(q) || q < 1 || q > 100000};
}
function nameFromTail(tail, supplier) {
  let value = spaced(tail);
  if (supplier === 'Форма Партс') value = value.replace(/^\d{9,12}\s+/, '');
  value = value.split(/\s+\d{9,12}\b|\s+(?:шт|штук|од\.?)(?=\s|$)|\s+\d{1,6}[,.]\d{2}\b/i)[0];
  value = value.replace(/^[,:;.-]+|[,:;.-]+$/g, '').trim();
  if (!/[\p{L}]/u.test(value)) return '';
  return value.slice(0, 180);
}
function parseLine(line, supplier) {
  const text = spaced(line);
  if (!text || /(?:ВСЬОГО|РАЗОМ|ЗАГАЛЬНА|КОМПЛЕКТАЦІЯ|ПІДСУМОК|КІЛЬКІСТЬ|НАКЛАДНА|ДОГОВІР|ЄДРПОУ|КОД\s+УКТ)/i.test(text.slice(0, 45))) return null;
  let match;
  if (supplier === 'Форма Партс') {
    match = /\b(F\s*P\s*\d{2,5}\s*[A-Z0-9][A-Z0-9-]{1,9})\b/i.exec(text);
  } else if (supplier === 'АвтоНова-Д Плюс') {
    match = /(?:^|\s)(?:\d{1,3}\s+)?(?:[aа]\d{1,4}|G\d{1,2}\/\d{1,2})\s+([A-Z0-9][A-Z0-9./-]{4,})\b/i.exec(text);
  } else if (supplier === 'ЕЛІТ-Україна') {
    match = /\b(S\s+(?:SF|PC)\s+[A-Z0-9]{3,12}|MOB\s+\d{4,10}|0\s*451\s*\d{3}\s*\d{3})\b/i.exec(text);
  }
  if (!match && !supplier) {
    // Strict generic fallback: row index + article followed by a description and a unit.
    match = /^\s*\d{1,3}\s+([A-Z0-9][A-Z0-9/.-]{4,})\s+(?=[\p{L}].*\sшт(?:\s|$))/iu.exec(text);
  }
  if (!match) return null;
  const article = spaced(match[1]).toUpperCase();
  if (!/[0-9]/.test(article) || (supplier !== 'АвтоНова-Д Плюс' && supplier !== 'ЕЛІТ-Україна' && !/[A-Z]/i.test(article)) || article.length > 70) return null;
  const tail = text.slice(match.index + match[0].length);
  const {quantity, guessed} = quantityFromTail(tail, supplier);
  const name = nameFromTail(tail, supplier);
  return {article, name, quantity, needsReview: guessed || !name};
}
// A tightly cropped article column can be readable even when table rulings
// make Tesseract omit the entire row from full-page recognition.
function formaCodesFromColumn(codeText) {
  const lines = String(codeText || '').split(/\r?\n/);
  const extracted = [];
  const candidate = /\bF\s*P[\s:.]*(\d{2,5})\s*([A-Z0-9][A-Z0-9-]{1,10})\b/ig;
  for (const line of lines) {
    const text = spaced(line).toUpperCase();
    for (const m of text.matchAll(candidate)) {
      const article = 'FP ' + m[1] + ' ' + m[2];
      const rest = text.slice(m.index + m[0].length);
      const q = quantityFromTail(rest,'Форма Партс');
      extracted.push({
        article,
        name:nameFromTail(rest,'Форма Партс'),
        quantity:q.quantity,
        needsReview:true
      });
    }
  }
  // A partial fragment should not be silently accepted as a valid SKU.
  // A user can re-shoot the table or correct the raw OCR text instead.
  return extracted;
}
export function parsePhotoInvoice({fullText = '', tableText = '', codeText = ''} = {}) {
  const source = clean(fullText);
  const supplier = classify(source) || classify(clean(tableText)) ||
    (formaCodesFromColumn(codeText).length>=2?'Форма Партс':'');
  const sourceDate = dateFromText(source);
  const invoiceNumber = getInvoiceNumber(source);
  const fullRows = source.split(/\r?\n/).map(line => parseLine(line, supplier)).filter(Boolean);
  const focusedRows = clean(tableText).split(/\r?\n/).map(line => parseLine(line, supplier)).filter(Boolean);
  // Do not concatenate two OCR passes: that would double every item in the invoice.
  // Identical article rows in a *single* pass must stay separate (actual duplicate lines).
  let rows = focusedRows.length >= fullRows.length ? focusedRows : fullRows;
  if (supplier === 'Форма Партс') {
    const columnRows = formaCodesFromColumn(codeText);
    if (columnRows.length > rows.length) rows = columnRows;
  }
  return {supplier, invoiceNumber, sourceDate, rows, recognizedText: source, focusedText:clean(tableText)};
}
// Search for long ruled lines, allowing a slight camera tilt. Coordinates
// are normalized to the detected table, not to the edges of the page.
export function novaGrid(gray,w,h,range=40,increment=2){
 const step=Math.max(1,Math.round(w/230)), offset=Math.max(3,Math.round(w*.005));
 const lines=[];
 for(let tilt=-range;tilt<=range;tilt+=increment){
  const slope=tilt/1000;
  const margin=Math.ceil(w*Math.abs(slope)/2)+offset;
  for(let y=margin;y<h-margin;y++){
   let count=0,first=-1,last=0;
   for(let x=0;x<w;x+=step){
    const i=Math.round(y+slope*(x-w/2))*w+x;
    if(gray[i]+28<Math.min(gray[i-offset*w],gray[i+offset*w])){
     if(first<0)first=x;
     last=x;count++;
    }
   }
   if(count*step>w*.39)lines.push({y,slope,first,last,count});
  }
 }
 const best=[];
 for(const l of lines.sort((a,b)=>b.count-a.count)){
  if(best.every(b=>Math.abs(b.y-l.y)>w*.012))best.push(l);
 }
 best.sort((a,b)=>a.y-b.y);
 let group=[],longest=[];
 for(const line of best){
  const prev=group.at(-1);
  if(prev&&(line.y-prev.y>w*.12||Math.abs(line.slope-prev.slope)>.015))group=[];
  group.push(line);
  if(group.length>longest.length)longest=group;
 }
 return longest.length>=3?longest:[];
}

export function novaCells(gray,w,h){
 const lines=novaGrid(gray,w,h);
 if(!lines.length)return [];
 const median=key=>lines.map(l=>l[key]).sort((a,b)=>a-b)[Math.floor(lines.length/2)];
 const left=median('first'),span=median('last')-left;
 const at=(line,x)=>Math.round(line.y+line.slope*(x-w/2));
 // Refine approximate column boundaries using the vertical rules.
 function border(fraction){
  const center=Math.round(left+span*fraction);
  let score=0,edge=center;
  for(let x=center-Math.round(span*.022);x<=center+span*.022;x++){
   if(x<0||x>=w)continue;
   let n=0;
   for(let y=at(lines[0],x);y<at(lines.at(-1),x);y++)if(gray[y*w+x]<150)n++;
   if(n>score){score=n;edge=x;}
  }
  return edge;
 }
 const [start,end,price,total,right]=[.157,.39,.813,.914,1].map(border);
 const pad=Math.max(2,Math.round(span*.004));
 if(start<0||right>=w||[end-start,total-price,right-total].some(n=>n<=2*pad))return [];
 return lines.slice(1,-1).map((top,index)=>{
  const bottom=lines[index+2];
  function cell(x0,x1,code=false){
   const height=bottom.y-top.y-2*pad,width=x1-x0-2*pad;
   const pixels=new Uint8Array(width*height);
   let last=-1;
   for(let x=0;x<width;x++){
    const col=x0+pad+x;
    let ink=0;
    for(let y=0;y<height;y++){
     const value=gray[(at(top,col)+pad+y)*w+col];
     pixels[y*width+x]=Math.min(255,Math.max(0,(value-90)*2.6));
     if(value<150)ink++;
    }
    if(code&&last>span*.05&&x-last>span*.011){
     for(let y=0;y<height;y++)pixels.fill(255,y*width+x,(y+1)*width);
     break;
    }
    if(ink>=2)last=x;
   }
   return {pixels,width,height};
  }
  return {cells:[cell(start,end,true),cell(price,total),cell(total,right)],y:top.y-10,height:bottom.y-top.y+20};
 });
}

export function novaRow([code,unit,amount]){
 const article=spaced(code).replace(/\s/g,'').toUpperCase();
 const cents=value=>{
  const match=spaced(value).replace(/\s/g,'').match(/^(\d{1,7})[.,](\d{2})$/);
  return match?Number(match[1]+match[2]):0;
 };
 const price=cents(unit),sum=cents(amount);
 // Handwritten circles can obscure the quantity. Never default an unknown count to one.
 const quantity=price&&sum&&sum%price===0&&sum/price<=100000?sum/price:'';
 return {article:/^[A-Z0-9][A-Z0-9./-]{4,29}$/.test(article)&&/\d/.test(article)?article:'',
  quantity,name:'',needsReview:true};
}

export function withNovaCells(parsed,items){
 const rows=items.map(({text,strip})=>{
  const row=novaRow(text);
  const found=parsed.rows.filter(r=>r.article===row.article);
  if(found.length===1){
   row.name=found[0].name;
   if(!found[0].needsReview){
    if(!row.quantity)row.quantity=found[0].quantity;
    else if(row.quantity!==found[0].quantity)row.quantity='';
   }
  }
  return {...row,strip};
 });
 const valid=rows.filter(r=>r.article).length;
 if(!valid||valid<parsed.rows.length||rows.filter(r=>!r.article).length>valid)return parsed;
 return {...parsed,rows};
}

// Forma Parts has the SKU immediately after the row number. Track the
// slant of both edges of each row instead of cropping a fixed page region.
export function formaCells(gray,w,h){
 const lines=novaGrid(gray,w,h,140,4);
 if(lines.length<3||lines.length>52)return [];
 const median=key=>lines.map(l=>l[key]).sort((a,b)=>a-b)[Math.floor(lines.length/2)];
 const left=median('first'),span=median('last')-left;
 const at=(l,x)=>Math.round(l.y+l.slope*(x-w/2));
 const rows=[];
 const middle=lines[Math.floor(lines.length/2)];
 const drift=l=>Math.round((middle.y-l.y)*middle.slope);
 const edges=[.045,.18,.81,.903,1].map(f=>{
  const center=Math.round(left+f*span);
  let best=0,edge=center;
  for(let x=center-26;x<=center+26;x++){
   let score=0;
   for(let y=lines[0].y;y<lines.at(-1).y;y++){
    const col=x+Math.round((middle.y-y)*middle.slope);
    if(col<1||col>=w-1)continue;
    const pos=Math.round(y+middle.slope*(col-w/2))*w+col;
    score+=Math.min(50,Math.max(0,175-Math.min(gray[pos],gray[pos-1],gray[pos+1])));
   }
   if(score>best){best=score;edge=x;}
  }
  return edge;
 });
 for(let i=1;i<lines.length-1;i++){
  const top=lines[i],bottom=lines[i+1],height=bottom.y-top.y;
  if(height<12||height>span*.075)continue;
  function crop(start,end,pad){
   const width=end-start-2*pad,rows=height-2*pad;
   const pixels=new Uint8Array(width*rows);
   for(let x=0;x<width;x++){
    const col=start+x+pad,first=at(top,col)+pad,last=at(bottom,col)-pad;
    for(let y=0;y<rows;y++){
     const value=gray[Math.round(first+y*(last-first)/rows)*w+col];
     pixels[y*width+x]=Math.min(255,Math.max(0,(value-95)*2.6));
    }
   }
   return {pixels,width,height:rows};
  }
  const [a,b,c,d,e]=edges.map(x=>x+drift(top)-1);
  if(a<0||e>w)continue;
  if(b-a<60||d-c<30||e-d<30)continue;
  rows.push({cells:[crop(a,b,3),crop(c,d,3),crop(d,e,3)],preview:crop(0,w,0)});
 }
 return rows;
}

export function formaCellArticle(value){
 const code=spaced(value).toUpperCase().replace(/^F\s*[PР]\s*/,'FP');
 const parts=code.match(/^FP(\d{2,5})\s+([A-Z0-9][A-Z0-9-]{1,7})$/)
  ||code.match(/^FP(\d{4})(\d{3}|[A-Z]\d-?[A-Z0-9]|\d{3}-[A-Z])$/)
  ||code.match(/^FP(\d{2})([A-Z]\d{3})$/);
 return parts?'FP '+parts[1]+' '+parts[2]:'';
}

export function withFormaCells(parsed,items){
 if(parsed.supplier&&parsed.supplier!=='Форма Партс')return parsed;
 const rows=items.map(({text:[code,unit,amount],strip})=>{
  const article=formaCellArticle(code);
  const price=spaced(unit).replace(/\s/g,''),total=spaced(amount).replace(/\s/g,'');
  let quantity=novaRow(['',price,total]).quantity;
  // Accept a missing decimal separator only if the other column has
  // two decimal places and both digit sequences match exactly.
  if((/^\d+[.,]\d{2}$/.test(price)&&price.replace(/[.,]/,'')===total)||
     (/^\d+[.,]\d{2}$/.test(total)&&total.replace(/[.,]/,'')===price))quantity=1;
  const matches=article?parsed.rows.filter(r=>formaCellArticle(r.article)===article):[];
  const prev=matches.length===1?matches[0]:null;
  if(prev&&!prev.needsReview){
   if(quantity&&quantity!==prev.quantity)quantity='';
   else quantity=prev.quantity;
  }
  return {article,quantity,name:prev?.name||'',strip,needsReview:true};
 });
 const valid=rows.filter(row=>row.article).length;
 if(valid<(parsed.supplier?1:2)||valid<parsed.rows.length||valid*2<rows.length)return parsed;
 return {...parsed,supplier:'Форма Партс',rows};
}
