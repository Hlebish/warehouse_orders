// Automatic import accepts only a recognizable, complete 1C order document.
// Unrelated clipboard content and ambiguous quantities must not populate a form.
export const ORDER_CLIPBOARD_LIMIT = 500_000;
export const ORDER_CLIPBOARD_INTERVAL = 5000;
const clean = value => String(value ?? '').replace(/\*/g, '').trim();

// 1C exports spreadsheet cells as TSV, including quoted cells containing
// newlines and escaped double quotes. Keep the original column offsets.
function logicalOrderLines(text) {
  const lines=[];
  let line='',quoted=false,fieldStart=true;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(quoted){
      if(ch==='"'&&text[i+1]==='"'){line+='"';i++;continue;}
      if(ch==='"'&&(/[\t\n]/.test(text[i+1]||'')||i===text.length-1)){quoted=false;continue;}
      line+=ch;continue;
    }
    if(ch==='"'&&fieldStart){quoted=true;fieldStart=false;continue;}
    if(ch==='\n'){lines.push(line);line='';fieldStart=true;continue;}
    line+=ch;fieldStart=ch==='\t';
  }
  if(quoted)return null;
  lines.push(line);
  return lines;
}

const serviceUnit = /^(?:послуга|услуга|посл\.?|усл\.?)$/iu;
const orderUnit = /^(?:шт\.?|од\.?|pcs|компл(?:ект)?\.?|к-т|к-кт|набір|набор|пара|пар\.?|упак\.?|уп\.?)$/iu;
function parseQuantityCell(cell) {
  const match=cell.match(/^(\d+)(?:[.,]0+)?\s*(.*)$/u);
  if(!match||(match[2]&&!orderUnit.test(match[2])&&!serviceUnit.test(match[2])))return 0;
  const quantity=Number(match[1]);
  return Number.isSafeInteger(quantity)&&quantity>0&&quantity<=1000000?quantity:0;
}

const articleHeader = /^(?:артикул(?:\s+(?:товару|товара))?|код(?:\s+(?:товару|товара|запчасти|номенклатури|номенклатуры))?|article)$/i;
const quantityHeader = /^(?:кількість|кол-?\s*во|количество|quantity|к-сть|к-ть|кіл-ть)(?:\s*[,()]?\s*(?:шт\.?|од\.?|pcs)\)?)?$/i;
const descriptionHeader = /^(?:товар|номенклатура|наименование|назва|опис|описание|деталь|product|description)$/i;
const validCode = code => code.length>=2&&code.length<=100&&/^[\p{L}\p{N}](?:[\p{L}\p{N}._/-]|\([\p{L}\p{N}]+\))*(?: +[A-ZА-ЯІЇЄҐ0-9._/-]+)*$/u.test(code)&&/\d/.test(code);
const totalLine = /^(?:Разом|Итого|Всего|Всього)(?:\s*:|\s*$|\s+(?:найменувань|наименований|по|до сплати))/iu;
const moneyCell = /^(?:\d+|\d{1,3}(?: \d{3})+)[,.]\d{2}$/u;
const priceHeader = /^(?:ціна|цена|сума|сумма|знижка|скидка|без знижки|без скидки)(?:\s+(?:з|с|без)\s+(?:ПДВ|НДС|знижки|скидки))?$/iu;
const rowNumber = /^(?:№|№\s*(?:п\/п|з\/п)|п\/п|з\/п)$/iu;
const metadataLabel = /^(?:Покупець|Покупатель|Постачальник|Поставщик|Тел\.?|Телефон|ІПН|ЄДРПОУ|Адреса|Адрес|Договір|Договор|п\/р)\s*:/iu;
function makeArticle(code,description,quantity){
  if(!validCode(code)||!quantity)return null;
  const article=description&&description.toLocaleLowerCase('ru')!==code.toLocaleLowerCase('ru')?code+' '+description:code;
  return article.length<=1000?{article,quantity}:null;
}

// Some 1C/Windows clipboard formats flatten the table into one field per line.
// Require ordered headers, sequential row numbers, explicit quantity + unit,
// monetary columns and a totals boundary. Never guess quantity from a price.
function parseFlatOrderRows(lines){
  const start=lines.findIndex((cell,i)=>rowNumber.test(cell)&&articleHeader.test(lines[i+1]||'')&&descriptionHeader.test(lines[i+2]||''));
  if(start<0)return null;
  let i=start+3;
  if(/^(?:Місце зберігання|Место хранения|Склад)$/iu.test(lines[i]||''))i++;
  if(!quantityHeader.test(lines[i++]||''))return null;
  let prices=0;
  while(priceHeader.test(lines[i]||'')){if(!/^(?:без знижки|без скидки)$/iu.test(lines[i]))prices++;i++;}
  if(prices<2||prices>8||lines[i]!=='1')return null;
  const articles=[];
  let expected=1;
  while(i<lines.length&&!totalLine.test(lines[i])){
    if(expected>500||lines[i++]!==String(expected++))return null;
    const fields=[];
    // Find the quantity and unit, before the first monetary amount. The
    // first field of a real item is its explicit article code.
    let quantity=0,service=false;
    while(i<lines.length&&!totalLine.test(lines[i])){
      const current=lines[i],next=lines[i+1]||'';
      if(fields.length&&parseQuantityCell(current)&&(orderUnit.test(next)||serviceUnit.test(next))){
        quantity=parseQuantityCell(current);service=serviceUnit.test(next);i+=2;break;
      }
      const combined=current.match(/^(\d+(?:[.,]0+)?)\s+(.+)$/u);
      if(fields.length&&combined&&(orderUnit.test(combined[2])||serviceUnit.test(combined[2]))){
        quantity=parseQuantityCell(current);service=serviceUnit.test(combined[2]);i++;break;
      }
      if(moneyCell.test(current)||fields.length>=20)return null;
      fields.push(current);i++;
    }
    if(!quantity||!fields.length)return null;
    let monetary=0;
    while(moneyCell.test(lines[i]||'')){monetary++;i++;}
    // Empty discount/optional amount cells are omitted in flattened output.
    if(monetary<2||monetary>prices)return null;
    if(service){if(!fields.some(field=>/\p{L}/u.test(field)))return null;continue;}
    if(fields.length<2)return null;
    const item=makeArticle(fields[0],fields.slice(1).join(' '),quantity);
    if(!item)return null;
    articles.push(item);
  }
  if(!totalLine.test(lines[i]||''))return null;
  const declaredCount=lines.slice(i).map(line=>line.match(/^(?:Всього найменувань|Всего наименований)\s*:?\s*(\d+)/iu)).find(Boolean);
  if(declaredCount&&Number(declaredCount[1])!==expected-1)return null;
  return articles.length?articles:null;
}

export function parseTrustedOrderClipboard(raw, onFailure) {
  const fail=code=>{onFailure?.(code);return null;};
  if (typeof raw !== 'string' || !raw.trim()) return fail('empty');
  if (raw.length > ORDER_CLIPBOARD_LIMIT) return fail('size');
  const text = raw.replace(/^[\uFEFF]/, '').replace(/\u0000+$/, '').replace(/[\u00a0\u202f]/g, ' ').replace(/\r/g, '');
  const flat = text.split('\n').every(line=>!/[|\t]/.test(line.trim()));
  const lines = flat ? text.split('\n').map(clean).filter(Boolean) : logicalOrderLines(text);
  if (!lines) return fail('format');
  const heading = text.match(/(?:^|[\n|\t])\s*\**\s*(Замовлення\s+покупця|Заказ\s*(?:покупателя)?|Прибуткова\s+накладна|Приходная\s+накладная)\s*№\s*([\p{L}\p{N}_/-]+)(?=[\s*|]|$)/iu);
  if (!heading || !/\d/.test(heading[2]) || heading[2].length > 100) return fail('heading');
  const number = heading[2];
  // For incoming invoices the counterparty is the supplier, not our warehouse.
  const counterparty = /^При(?:буткова|ходная)/i.test(heading[1])
    ? /^(?:Постачальник|Поставщик)\s*:?\s*(.*)$/i
    : /^(?:Покупець|Покупатель)\s*:?\s*(.*)$/i;
  let client = '';
  for (const [lineIndex,line] of lines.entries()) {
    const cells = line.split(/[|\t]/).map(clean).filter(Boolean);
    for (let i = 0; i < cells.length; i++) {
      const match = cells[i].match(counterparty);
      if (!match) continue;
      const candidate = clean(match[1] || cells[i + 1] || (flat ? lines[lineIndex+1] : '') || '');
      if (candidate && !metadataLabel.test(candidate)&&!rowNumber.test(candidate)&&!articleHeader.test(candidate)&&!descriptionHeader.test(candidate)&&!quantityHeader.test(candidate)) client = candidate;
      break;
    }
    if (client) break;
  }
  if (!client || client.length > 500 || !/\p{L}/u.test(client)) return fail('client');
  if(flat){const articles=parseFlatOrderRows(lines);return articles?{number,client,articles}:fail('flat-table');}
  const rows = lines.filter(line => /[|\t]/.test(line)).map(line => ({
    line, cells: line.split(line.includes('\t') ? '\t' : '|').map(clean)
  }));
  const headerIndex = rows.findIndex(({cells}) => cells.some(c => articleHeader.test(c)) && cells.some(c => quantityHeader.test(c)));
  if (headerIndex < 0) return fail('columns');
  const header = rows[headerIndex].cells;
  const explicitArticleIndex = header.findIndex(c => /^(?:артикул(?:\s+(?:товару|товара))?|article)$/i.test(c));
  const articleIndex = explicitArticleIndex >= 0 ? explicitArticleIndex : header.findIndex(c => articleHeader.test(c));
  const quantityIndex = header.findIndex(c => quantityHeader.test(c));
  // Quantity can occupy several physical cells (number + unit), with
  // the numeric value aligned anywhere inside the merged header range.
  const nextHeaderIndex = header.findIndex((c,i)=>i>quantityIndex&&c);
  const quantityEnd = nextHeaderIndex<0?quantityIndex+1:nextHeaderIndex;
  const descriptionIndex = header.findIndex(c => descriptionHeader.test(c));
  const articles = [];
  for (const {line,cells} of rows.slice(headerIndex + 1)) {
    if (/Разом\s*:|Всього найменувань|У тому числі|Всього до сплати|Итого\s*:|Разом по|^\s*\|?\s*(?:Разом|Итого|Всего|Всього)[ ]*(?:\||\t|$)/i.test(line)) break;
    if (cells.every(c => !c || /^:?-{2,}:?$/.test(c))) continue;
    const code = cells[articleIndex] || '';
    const quantityCells = cells.slice(quantityIndex,quantityEnd).filter(Boolean);
    const quantityValues = quantityCells.filter(c=>!orderUnit.test(c)&&!serviceUnit.test(c));
    if (quantityValues.length!==1) return fail('quantity');
    const quantity = parseQuantityCell(quantityValues[0]);
    if (!quantity) return fail('quantity');
    const description = descriptionIndex >= 0 ? cells[descriptionIndex] || '' : '';
    // Explicitly identified non-stock services must not become pick items.
    const service = quantityCells.some(c=>serviceUnit.test(c))||serviceUnit.test(quantityValues[0].replace(/^\d+(?:[.,]0+)?\s*/, ''));
    if(service){if(!/\p{L}/u.test(code+' '+description))return fail('article');continue;}
    const item=makeArticle(code,description,quantity);
    if(!item)return fail('article');
    if(articles.length>=500)return fail('article-limit');
    articles.push(item);
  }
  return articles.length ? {number,client,articles} : fail('no-articles');
}

export function readOrderClipboardWithTimeout(read,{timeoutMs=10000,setTimer=setTimeout,clearTimer=clearTimeout}={}){
  return new Promise((resolve,reject)=>{
    const timer=setTimer(()=>reject(new Error('clipboard read timeout')),timeoutMs);
    // Invoke immediately: browser clipboard permission can require the
    // transient user activation of the click that called us.
    try{Promise.resolve(read()).then(resolve,reject).finally(()=>clearTimer(timer));}
    catch(error){clearTimer(timer);reject(error);}
  });
}

export function createOrderClipboardWatcher({read,active,focused,accept,report,onImportIssue,retryReadErrors=0,interval=ORDER_CLIPBOARD_INTERVAL,now=Date.now,tickMs=100,setTimer=setTimeout,clearTimer=clearTimeout}) {
  let running=false, busy=false, timer=null, due=0, generation=0, lastReason='', readErrors=0;
  function stop() { running=false; generation++; if(timer!==null)clearTimer(timer);timer=null; }
  function schedule(delay=tickMs){if(running&&timer===null)timer=setTimer(tick,delay);}
  async function tick() {
    timer=null;
    if(!running||!active()){stop();return;}
    if(!focused()){report('paused',0);due=now();schedule();return;}
    const remaining=Math.max(0,due-now());
    if(busy||remaining>0){if(!busy)report('waiting',remaining,lastReason);schedule();return;}
    busy=true;
    const token=generation;
    report('reading',0);
    try{
      const raw=await read();
      if(!running||token!==generation||!active())return;
      if(!focused()){due=now();return;}
      readErrors=0;
      let issue='';
      const parsed=parseTrustedOrderClipboard(raw,code=>{issue=code;});
      onImportIssue?.(issue);
      if(parsed&&accept(parsed)!==false){stop();return;}
      lastReason=parsed?'duplicate':typeof raw==='string'&&raw.trim()?'unrecognized':'empty';
      due=now()+interval;
      report('waiting',interval,lastReason);
    }catch{
      if(running&&token===generation&&active()){
        if(!focused()){due=now();}
        else if(++readErrors<=retryReadErrors){
          lastReason='read-error';due=now()+interval;report('waiting',interval,lastReason);
        }else{stop();report('unavailable',0);}
      }
    }finally{
      busy=false;
      if(running&&active())schedule();
    }
  }
  return {
    start({delay=0,reason=''}={}){if(running)return;running=true;due=now()+delay;lastReason=reason;readErrors=0;if(busy){schedule();return;}void tick();},
    wake(){if(!running||!active()||!focused())return;due=now();if(busy)return;if(timer!==null)clearTimer(timer);timer=null;void tick();},
    stop
  };
}
