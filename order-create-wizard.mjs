// Automatic import accepts only a recognizable, complete 1C order document.
// Unrelated clipboard content and ambiguous quantities must not populate a form.
export const ORDER_CLIPBOARD_LIMIT = 500_000;
export const ORDER_CLIPBOARD_INTERVAL = 5000;
const clean = value => String(value ?? '').replace(/\*/g, '').trim();

export function parseTrustedOrderClipboard(raw) {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > ORDER_CLIPBOARD_LIMIT) return null;
  const text = raw.replace(/\u00a0/g, ' ').replace(/\r/g, '');
  const lines = text.split('\n');
  const heading = text.match(/(?:^|[\n|\t])\s*\**\s*(?:Замовлення\s+покупця|Заказ\s*(?:покупателя)?)\s*№\s*([\p{L}\p{N}_/-]+)(?=[\s*|]|$)/iu);
  if (!heading || !/\d/.test(heading[1]) || heading[1].length > 100) return null;
  const number = heading[1];
  let client = '';
  for (const line of lines) {
    const cells = line.split(/[|\t]/).map(clean).filter(Boolean);
    for (let i = 0; i < cells.length; i++) {
      const match = cells[i].match(/^(?:Покупець|Покупатель)\s*:?\s*(.*)$/i);
      if (!match) continue;
      const candidate = clean(match[1] || cells[i + 1] || '');
      if (candidate && !/^(?:Тел\.?|Телефон|ІПН|ЄДРПОУ|Адреса|Адрес)\s*:/i.test(candidate)) client = candidate;
      break;
    }
    if (client) break;
  }
  if (!client || client.length > 500 || !/\p{L}/u.test(client)) return null;
  const rows = lines.filter(line => /[|\t]/.test(line)).map(line => ({
    line, cells: line.split(line.includes('\t') ? '\t' : '|').map(clean)
  }));
  const articleHeader = /^(?:артикул(?:\s+(?:товару|товара))?|код(?:\s+(?:товару|товара|запчасти|номенклатури|номенклатуры))?|article)$/i;
  const quantityHeader = /^(?:кількість|кол-?\s*во|количество|quantity|к-сть|к-ть|кіл-ть)(?:\s*[,()]?\s*(?:шт\.?|од\.?|pcs)\)?)?$/i;
  const descriptionHeader = /^(?:товар|номенклатура|наименование|назва|опис|описание|деталь|product|description)$/i;
  const headerIndex = rows.findIndex(({cells}) => cells.some(c => articleHeader.test(c)) && cells.some(c => quantityHeader.test(c)));
  if (headerIndex < 0) return null;
  const header = rows[headerIndex].cells;
  const explicitArticleIndex = header.findIndex(c => /^(?:артикул(?:\s+(?:товару|товара))?|article)$/i.test(c));
  const articleIndex = explicitArticleIndex >= 0 ? explicitArticleIndex : header.findIndex(c => articleHeader.test(c));
  const quantityIndex = header.findIndex(c => quantityHeader.test(c));
  const descriptionIndex = header.findIndex(c => descriptionHeader.test(c));
  const articles = [];
  for (const {line,cells} of rows.slice(headerIndex + 1)) {
    if (/Разом\s*:|Всього найменувань|У тому числі|Всього до сплати|Итого\s*:|Разом по|^\s*\|?\s*(?:Разом|Итого|Всего|Всього)[ ]*(?:\||\t|$)/i.test(line)) break;
    if (cells.every(c => !c || /^:?-{2,}:?$/.test(c))) continue;
    const code = cells[articleIndex] || '';
    const quantityCell = cells[quantityIndex] || '';
    // A row must have a real code and explicit positive whole-piece quantity.
    if (code.length < 2 || code.length > 100 || !/^[\p{L}\p{N}][\p{L}\p{N}._/-]*(?: +[A-ZА-ЯІЇЄҐ0-9._/-]+)*$/u.test(code) || !/\d/.test(code)) return null;
    const q = quantityCell.match(/^(\d+)(?:[.,]0+)?\s*(?:шт\.?|од\.?|pcs)?$/i);
    const quantity = q ? Number(q[1]) : 0;
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000000) return null;
    const description = descriptionIndex >= 0 ? cells[descriptionIndex] || '' : '';
    const article = description && description.toLocaleLowerCase('ru') !== code.toLocaleLowerCase('ru') ? code + ' ' + description : code;
    if (article.length > 1000 || articles.length >= 500) return null;
    articles.push({article,quantity});
  }
  return articles.length ? {number,client,articles} : null;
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

export function createOrderClipboardWatcher({read,active,focused,accept,report,retryReadErrors=0,interval=ORDER_CLIPBOARD_INTERVAL,now=Date.now,tickMs=100,setTimer=setTimeout,clearTimer=clearTimeout}) {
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
      const parsed=parseTrustedOrderClipboard(raw);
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
  return {start({delay=0,reason=''}={}){if(running)return;running=true;due=now()+delay;lastReason=reason;readErrors=0;if(busy){schedule();return;}void tick();},stop};
}
