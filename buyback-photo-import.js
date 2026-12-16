import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import { getFirestore, collection, doc, writeBatch, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
import { localDateKey, validReceivedDate } from './buyback-dates.mjs?v=2026.11.12.05';
import { parsePhotoInvoice, novaCells, withNovaCells, formaCells, formaCellArticle, withFormaCells } from './buyback-photo-parser.mjs?v=2026.12.16.4';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const esc = x => String(x ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
let loader = null;
function loadOcr() {
  if (window.Tesseract?.createWorker) return Promise.resolve(window.Tesseract);
  if (!loader) loader = new Promise((resolve,reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    script.onload = () => window.Tesseract?.createWorker ? resolve(window.Tesseract) : reject(Error('Не загрузился модуль распознавания'));
    script.onerror = () => reject(Error('Не удалось скачать распознавание. Проверь интернет.'));
    document.head.appendChild(script);
  }).catch(e => { loader = null; throw e; });
  return loader;
}
async function canvases(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1.5, 2600 / Math.max(image.naturalWidth,image.naturalHeight));
    const w = Math.round(image.naturalWidth * scale), h = Math.round(image.naturalHeight * scale);
    const full = document.createElement('canvas');
    full.width = w; full.height = h;
    full.getContext('2d').drawImage(image,0,0,w,h);
    const top = Math.round(h*.33), cropH = Math.round(h*.49);
    const table = document.createElement('canvas');
    table.width = w; table.height = cropH;
    const ctx = table.getContext('2d');
    ctx.filter = 'grayscale(100%) contrast(135%)';
    ctx.drawImage(full,0,top,w,cropH,0,0,w,cropH);
    // Narrow, enlarged OCR pass for supplier codes such as FP 1704 F2-P.
    // The full-page OCR often loses short rows inside dark table borders.
    const codeTop = Math.round(h * .36), codeBottom = Math.round(h * .70);
    const codeLeft = Math.round(w * .055), codeRight = Math.round(w * .35);
    const codes = document.createElement('canvas');
    codes.width = (codeRight - codeLeft) * 2;
    codes.height = (codeBottom - codeTop) * 2;
    const codeCtx = codes.getContext('2d');
    codeCtx.filter = 'grayscale(100%) contrast(155%)';
    codeCtx.drawImage(full,codeLeft,codeTop,codeRight-codeLeft,codeBottom-codeTop,
      0,0,codes.width,codes.height);
    const page=document.createElement('canvas');
    page.width=1000;page.height=Math.min(3000,Math.round(1000*h/w));
    page.getContext('2d').drawImage(image,0,0,page.width,page.height);
    return {full,table,codes,page};
  } finally { URL.revokeObjectURL(url); }
}
async function readInvoiceGrid(worker,page,status,forma=false){
  const {width,height}=page;
  const data=page.getContext('2d').getImageData(0,0,width,height).data;
  const gray=new Uint8Array(width*height);
  for(let i=0;i<gray.length;i++)gray[i]=Math.round(.299*data[i*4]+.587*data[i*4+1]+.114*data[i*4+2]);
  const grid=(forma?formaCells:novaCells)(gray,width,height);
  if(!grid.length)return [];
  const items=grid.map(({y,height,preview})=>{
    const strip=document.createElement('canvas');
    strip.width=width;strip.height=preview?.height??height;
    const ctx=strip.getContext('2d');
    if(preview){
      const img=ctx.createImageData(width,strip.height);
      preview.pixels.forEach((v,i)=>{img.data.fill(v,i*4,i*4+3);img.data[i*4+3]=255;});
      ctx.putImageData(img,0,0);
    }else ctx.drawImage(page,0,-y);
    return {text:[],strip:strip.toDataURL('image/jpeg',.90)};
  });
  const cell=document.createElement('canvas'),zoom=document.createElement('canvas');
  for(const codes of [true,false]){
    if(forma&&!codes&&!items.some(item=>formaCellArticle(item.text[0])))return [];
    const alphabet=forma?'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789- ':'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./-';
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:codes?alphabet:'0123456789,.'});
    for(const [i,{cells}] of grid.entries()){
      status.textContent=(codes?'Читаю артикулы':'Сверяю цену и сумму')+' · '+(i+1)+' из '+grid.length;
      for(const {pixels,width:w,height:h} of codes?cells.slice(0,1):cells.slice(1)){
        cell.width=w;cell.height=h;
        const ctx=cell.getContext('2d'),img=ctx.createImageData(w,h);
        for(let j=0;j<pixels.length;j++){
          img.data.fill(pixels[j],4*j,4*j+3);
          img.data[4*j+3]=255;
        }
        ctx.putImageData(img,0,0);
        zoom.width=Math.round(w*3.5)+24;zoom.height=Math.round(h*3.5)+24;
        const out=zoom.getContext('2d');
        out.fillStyle='white';out.fillRect(0,0,zoom.width,zoom.height);
        out.imageSmoothingQuality='high';
        out.drawImage(cell,12,12,zoom.width-24,zoom.height-24);
        items[i].text.push((await worker.recognize(zoom)).data.text||'');
      }
    }
  }
  return items;
}

const css = document.createElement('style');
css.textContent = [
  '#buybackPhotoImport{margin:12px 0;border:1px solid #394a59;border-radius:12px;background:#1d252e;padding:14px;color:#ecf1f7}',
  '#buybackPhotoImport summary{cursor:pointer;font-weight:700}',
  '#buybackPhotoImport summary small{display:block;font-weight:400;color:#a9baca;margin:4px 0 0}',
  '#buybackPhotoImport .photo-body{padding-top:14px}',
  '#buybackPhotoImport .photo-actions,#buybackPhotoImport .photo-tools{display:flex;gap:9px;flex-wrap:wrap;margin:10px 0}',
  '#buybackPhotoImport .photo-action{cursor:pointer;padding:10px 12px;border-radius:9px;background:#365776;color:#fff;font-weight:700}',
  '#buybackPhotoImport .photo-action input{display:none}',
  '#buybackPhotoImport .photo-field{display:flex;flex-direction:column;gap:5px;font-size:12px;color:#bfcbda;min-width:180px;flex:1}',
  '#buybackPhotoImport .photo-field input{min-height:38px;border:1px solid #586777;background:#151c24;color:#fff;border-radius:7px;padding:8px}',
  '#buybackPhotoImport .photo-meta{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0}',
  '#buybackPhotoImport .photo-preview{overflow:auto;border:1px solid #3e4b59;border-radius:8px}',
  '#buybackPhotoImport .invoice-strip img{display:block;width:100%;height:auto}',
  '@media(max-width:650px){#buybackPhotoImport .photo-preview table{display:block;min-width:0}#buybackPhotoImport tbody{display:block}#buybackPhotoImport thead{display:none}#buybackPhotoImport tr{display:grid;grid-template-columns:minmax(0,1fr) 80px 50px}#buybackPhotoImport td{min-width:0;padding:5px}#buybackPhotoImport .invoice-strip td,#buybackPhotoImport tr[data-row] td:nth-child(2){grid-column:1/-1}#buybackPhotoImport tr[data-row] td:nth-child(2){grid-row:2}#buybackPhotoImport td input[data-field=article]{min-width:0}}',
  '#buybackPhotoImport table{border-collapse:collapse;width:100%;min-width:560px;font-size:13px}',
  '#buybackPhotoImport th,#buybackPhotoImport td{padding:7px;border-bottom:1px solid #364553}',
  '#buybackPhotoImport th{text-align:left;color:#bccfe2}',
  '#buybackPhotoImport td input{box-sizing:border-box;width:100%;border:1px solid #576573;background:#141d27;color:#fff;border-radius:6px;padding:8px}',
  '#buybackPhotoImport td input[data-field=article]{min-width:140px;font-weight:700}',
  '#buybackPhotoImport td input[data-field=quantity]{min-width:70px;width:70px}',
  '#buybackPhotoImport button{cursor:pointer;border-radius:8px;border:1px solid #526479;background:#263746;color:white;padding:9px 11px}',
  '#buybackPhotoImport button:disabled{opacity:.45;cursor:not-allowed}',
  '#buybackPhotoImport .photo-save{background:#226a5f;border-color:#278d7b;font-weight:700}',
  '#buybackPhotoImport .photo-warning{color:#eac58b;font-size:12px}',
  '#buybackPhotoImport .photo-status{margin:10px 0;white-space:pre-wrap;font-size:13px}',
  '#buybackPhotoImport .photo-confirm{display:flex;gap:8px;align-items:flex-start;margin:14px 0;font-size:13px}',
  '#buybackPhotoImport textarea{box-sizing:border-box;width:100%;resize:vertical;min-height:110px;background:#151c24;color:#d6e0ec;border:1px solid #445668;border-radius:7px;padding:10px}',
  '#buybackPhotoImport .photo-source{margin:12px 0}',
  '#buybackPhotoImport .photo-source summary{font-size:12px}'
].join('\n');
document.head.appendChild(css);

function install() {
  const original = document.getElementById('buybackInvoiceImport');
  const previous = document.getElementById('buybackPhotoImport');
  if (previous) {
    const shouldHide = !original || original.hidden;
    if (previous.hidden !== shouldHide) previous.hidden = shouldHide;
    return;
  }
  if (!original || original.hidden) return;
  const panel = document.createElement('details');
  panel.id = 'buybackPhotoImport';
  panel.innerHTML = [
    '<summary>📸 Импорт накладной по фото <small>Снимок с камеры или из галереи → проверка строк → перекупной товар.</small></summary>',
    '<div class="photo-body">',
    '<div class="photo-actions"><label class="photo-action">📷 Сфотографировать<input id="photoCapture" type="file" accept="image/*" capture="environment"></label>',
    '<label class="photo-action">🖼️ Выбрать фото<input id="photoUpload" type="file" accept="image/*"></label></div>',
    '<div id="photoOcrStatus" class="photo-status" role="status">Фото обрабатывается на устройстве и не сохраняется на сервере.</div>',
    '<div id="photoOcrResult" hidden>',
    '<details class="photo-source"><summary>🖼️ Посмотреть исходную фотографию</summary><img id="photoReference" alt="Исходная накладная" style="display:block;max-width:100%;max-height:560px;object-fit:contain;margin:10px 0;border-radius:8px"></details>',
    '<div class="photo-meta"><label class="photo-field">Поставщик<input id="photoSupplier" maxlength="160" placeholder="Указать поставщика"></label>',
    '<label class="photo-field">Дата фактического прихода<input id="photoReceivedDate" type="date" required></label></div>',
    '<div id="photoInvoiceInfo" style="font-size:12px;color:#b4c4d4;margin:8px 0"></div>',
    '<div class="photo-warning">⚠️ Сверь коды с фото: OCR может путать 0/O, 1/I и похожие буквы. Дата прихода может отличаться от даты накладной.</div>',
    '<div id="photoRows" class="photo-preview"></div>',
    '<div class="photo-tools"><button id="photoAddRow" type="button">＋ Добавить строку</button></div>',
    '<details class="photo-source"><summary>Распознанный текст (можно исправить)</summary><textarea id="photoOcrText"></textarea>',
    '<div class="photo-tools"><button id="photoReparse" type="button">Разобрать исправленный текст</button></div></details>',
    '<label class="photo-confirm"><input id="photoVerified" type="checkbox">Я проверил артикулы и количество по накладной и убедился, что её не импортировали раньше.</label>',
    '<button id="photoSave" class="photo-save" type="button" disabled>Добавить в перекупной товар</button>',
    '</div></div>'
  ].join('');
  original.insertAdjacentElement('afterend', panel);
  const $ = id => panel.querySelector('#' + id);
  const status = $('photoOcrStatus'), result = $('photoOcrResult'), rowsNode = $('photoRows');
  const supplierNode = $('photoSupplier'), received = $('photoReceivedDate');
  const info = $('photoInvoiceInfo'), rawText = $('photoOcrText');
  const verified = $('photoVerified'), save = $('photoSave');
  const capture = $('photoCapture'), upload = $('photoUpload'), reference = $('photoReference');
  received.value = localDateKey();
  let rows = [], invoiceNumber = '', busy = false, partialFailure = false, referenceUrl = null;
  const rowValid = r => String(r.article).trim().length >= 2 && String(r.article).trim().length <= 100
    && Number.isInteger(Number(r.quantity)) && Number(r.quantity) >= 1 && Number(r.quantity) <= 100000
    && String(r.name || '').length <= 300;
  function updateSave() {
    save.disabled = busy || partialFailure || !verified.checked || !rows.length || !rows.every(rowValid)
      || !validReceivedDate(received.value) || !supplierNode.value.trim();
    save.textContent = 'Добавить в перекупной товар (' + rows.length + ')';
  }
  function renderRows() {
    if (!rows.length) rowsNode.innerHTML = '<p style="padding:12px">Позиции не найдены. Можно исправить текст либо добавить строки вручную.</p>';
    else rowsNode.innerHTML = '<table><thead><tr><th>Артикул</th><th>Наименование</th><th>Кол-во</th><th></th></tr></thead><tbody>'
      + rows.map((r,i) => (r.strip?'<tr class="invoice-strip"><td colspan="4"><img alt="Строка накладной" src="'+esc(r.strip)+'"></td></tr>':'') + '<tr data-row="' + i + '"><td><input data-field="article" aria-label="Артикул" maxlength="100" value="' + esc(r.article) + '"></td>'
      + '<td><input data-field="name" placeholder="Наименование" aria-label="Наименование" maxlength="300" value="' + esc(r.name) + '"></td>'
      + '<td><input data-field="quantity" placeholder="Шт." aria-label="Количество" type="number" min="1" max="100000" step="1" value="' + esc(r.quantity) + '"></td>'
      + '<td><button type="button" data-remove="' + i + '" aria-label="Удалить">×</button></td></tr>').join('')
      + '</tbody></table>';
    updateSave();
  }
  rowsNode.addEventListener('input', event => {
    const field = event.target.dataset.field;
    const i = Number(event.target.closest('[data-row]')?.dataset.row);
    if (field && rows[i]) { rows[i][field] = event.target.value; verified.checked=false; updateSave(); }
  });
  rowsNode.addEventListener('click', event => {
    const target = event.target.closest('[data-remove]');
    if (!target || busy) return;
    rows.splice(Number(target.dataset.remove),1);
    verified.checked = false; renderRows();
  });
  $('photoAddRow').addEventListener('click', () => {
    if (busy) return;
    rows.push({article:'',name:'',quantity:1}); verified.checked = false; renderRows();
    rowsNode.querySelector('tr:last-child input[data-field=article]')?.focus();
  });
  for (const input of [supplierNode,received,verified]) input.addEventListener('input', updateSave);
  function displayParsed(parsed) {
    rows = parsed.rows.map(r => ({strip:r.strip,article:r.article,name:r.name,quantity:r.quantity,needsReview:!!r.needsReview}));
    invoiceNumber = parsed.invoiceNumber || '';
    supplierNode.value = parsed.supplier || '';
    info.textContent = [invoiceNumber && 'Накладная № ' + invoiceNumber,
      parsed.sourceDate && 'Дата документа: ' + parsed.sourceDate,
      'Найдено строк: ' + rows.length].filter(Boolean).join(' · ');
    result.hidden = false; verified.checked = false; partialFailure = false;
    renderRows();
    status.textContent = rows.length
      ? 'Распознано строк: ' + rows.length + '. Проверь каждую позицию перед сохранением.'
      : 'Не нашла надёжных строк. Сфотографируй таблицу крупнее или исправь распознанный текст.';
  }
  $('photoReparse').addEventListener('click', () => {
    if (busy) return;
    const [page,codeText]=rawText.value.split('--- FP АРТИКУЛЫ ---');
    const [fullText,tableText]=page.split('--- ТАБЛИЦА ---');
    const parsed=parsePhotoInvoice({fullText,tableText,codeText});
    if(!parsed.rows.length&&rows.length){
      status.textContent='В тексте нет подходящих строк. Оставила текущие позиции для проверки.';
      return;
    }
    displayParsed(parsed);
  });
  async function recognize(file) {
    if (!file || busy) return;
    if (!file.type.startsWith('image/')) { status.textContent = 'Нужно выбрать изображение.'; return; }
    if (file.size > 25 * 1024 * 1024) { status.textContent = 'Максимальный размер фотографии — 25 МБ.'; return; }
    busy = true; save.disabled = true; result.hidden = true;
    if (referenceUrl) URL.revokeObjectURL(referenceUrl);
    referenceUrl = URL.createObjectURL(file);
    reference.src = referenceUrl;
    status.textContent = 'Подготавливаю фотографию…';
    let worker = null;
    try {
      const {full,table,codes,page} = await canvases(file);
      status.textContent = 'Загружаю распознавание украинского и английского…';
      const Tesseract = await loadOcr();
      worker = await Tesseract.createWorker(['ukr','eng'],1,{logger:m => {
        if (m.status === 'recognizing text' && Number.isFinite(m.progress)) status.textContent = 'Распознаю текст: ' + Math.round(m.progress*100) + '%';
      }});
      await worker.setParameters({preserve_interword_spaces:'1'});
      const entire = (await worker.recognize(full)).data.text || '';
      status.textContent = 'Читаю таблицу с артикулами…';
      await worker.setParameters({tessedit_pageseg_mode:'6'});
      const cropped = (await worker.recognize(table)).data.text || '';
      let parsed = parsePhotoInvoice({fullText:entire,tableText:cropped});
      let codeText = '';
      if(!parsed.supplier||parsed.supplier==='Форма Партс'){
        status.textContent='Ищу строки таблицы и выравниваю наклон…';
        try{
          const cells=await readInvoiceGrid(worker,page,status,true);
          const result=withFormaCells(parsed,cells);
          if(result!==parsed)codeText=cells.map(row=>row.text[0].trim()).join('\n');
          parsed=result;
        }catch(error){console.warn('Не удалось прочитать ячейки FP',error);}
      }
      if ((!parsed.supplier||parsed.supplier === 'Форма Партс') && !parsed.rows.length) {
        status.textContent = 'Уточняю FP-артикулы отдельно от таблицы…';
        await worker.setParameters({
          tessedit_pageseg_mode:'11',
          tessedit_char_whitelist:'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -./',
          preserve_interword_spaces:'1'
        });
        codeText = (await worker.recognize(codes)).data.text || '';
        parsed = parsePhotoInvoice({fullText:entire,tableText:cropped,codeText});
      }
      if(parsed.supplier==='АвтоНова-Д Плюс'){
        try{
          parsed=withNovaCells(parsed,await readInvoiceGrid(worker,page,status));
        }catch(error){console.warn('Не удалось прочитать ячейки накладной',error);}
      }
      rawText.value = entire + (cropped ? '\n\n--- ТАБЛИЦА ---\n' + cropped : '')
        + (codeText ? '\n\n--- FP АРТИКУЛЫ ---\n' + codeText : '');
      received.value = localDateKey();
      displayParsed(parsed);
      if(rows.some(r=>r.strip))status.textContent='Проверь артикулы и пометки на снимках строк. Количество рассчитано по цене и сумме. Заполни недостающие артикулы и количества и удали неполученные позиции крестиком.';
    } catch (error) {
      status.textContent = 'Ошибка OCR: ' + (error?.message || error) + '. Попробуй другой снимок или обычный импорт.';
    } finally {
      try { await worker?.terminate(); } catch (_) {}
      busy = false; capture.value = ''; upload.value = ''; updateSave();
    }
  }
  capture.addEventListener('change', () => recognize(capture.files?.[0]));
  upload.addEventListener('change', () => recognize(upload.files?.[0]));
  save.addEventListener('click', async () => {
    if (busy || save.disabled) return;
    const user = auth.currentUser, host = document.getElementById('buybackInvoiceImport');
    if (!user || !host || host.hidden) { status.textContent = 'Нет доступа к перекупному товару.'; return; }
    const items = rows.map(r => ({article:String(r.article).trim(),name:String(r.name || '').trim(),quantity:Number(r.quantity)}));
    const supplier = supplierNode.value.trim(), date = received.value;
    const comment = invoiceNumber ? 'Импорт по фото накладной № ' + invoiceNumber : 'Импорт по фото накладной';
    busy = true; save.disabled = true;
    let added = 0;
    try {
      for (let i = 0; i < items.length; i += 400) {
        const batch = writeBatch(db);
        for (const row of items.slice(i,i+400)) {
          batch.set(doc(collection(db,'buybackItems')), {
            article:row.article, name:row.name, quantity:row.quantity,
            receivedAt:date, supplier, comment, createdAt:serverTimestamp(),
            createdBy:user.uid, createdByName:user.displayName || user.email || 'Сотрудник',
            status:'active', soldAt:null, cancelledAt:null, returnedAt:null,
            createdOn:localDateKey(), sentMilestones:[], updatedAt:serverTimestamp()
          });
        }
        await batch.commit();
        added += Math.min(400, items.length-i);
      }
      rows = []; result.hidden = true; rawText.value = ''; verified.checked = false;
      status.textContent = '✅ Добавлено ' + added + ' позиций. Срок хранения отсчитывается от ' + date + '.';
    } catch (error) {
      partialFailure = added > 0; verified.checked = false;
      status.textContent = 'Ошибка импорта: добавлено ' + added + ' из ' + items.length + '. ' + (error?.message || error)
        + (partialFailure ? '\nСначала проверь список: часть строк уже сохранена.' : '');
    } finally { busy = false; updateSave(); }
  });
}
const observer = new MutationObserver(install);
observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
install();
