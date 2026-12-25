import {DEFECT_TYPES,splitDefectDescription} from './order-history.mjs?v=2026.12.17.1';

const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fileSelector='input[data-defect-photos],#editDefectPhotos,#inspectionDefectPhotos';
const typeSelector='[data-defect-type],#editDefectType';

export function defectFields(detail={},edit=false){
 const type=detail.type||'';
 return `<div class="damage-types">
   <span>Тип дефекта</span>
   <input type="hidden" ${edit?'id="editDefectType"':'data-defect-type'} value="${escape(type)}">
   <div class="damage-choices">${DEFECT_TYPES.map((t,i)=>`<button type="button" data-quick-type="${escape(t)}" aria-pressed="${t===type}" ${i>=5?'data-extra-type hidden':''}>${escape(t)}</button>`).join('')}
    <button type="button" data-more-types aria-expanded="false">Ещё ▾</button>
   </div>
  </div>
  <div class="field"><label>Описание *<textarea ${edit?'id="editDefectText"':'data-defect-text'} rows="2" required placeholder="Например, справа у крепления трещина 2 см">${escape(detail.description)}</textarea></label></div>`;
}

export function defectAttachments(existing=0,edit=false){
 return `<div class="field damage-files" data-existing="${existing}">
  <input ${edit?'id="editDefectPhotos"':'data-defect-photos'} type="file" accept="image/*" multiple aria-label="Фото дефекта">
 </div>`;
}

function refreshType(select){
 const root=select.closest('.damage-types'),more=root.querySelector('[data-more-types]');
 const expanded=more.getAttribute('aria-expanded')==='true';
 more.textContent=expanded?'Свернуть ▴':'Ещё ▾';
 for(const button of root.querySelectorAll('[data-quick-type]')){
  const selected=select.value===button.dataset.quickType;
  button.setAttribute('aria-pressed',String(selected));
  button.hidden=button.hasAttribute('data-extra-type')&&!expanded&&!selected;
 }
}
export function refreshDefects(form,filesForInput){
 if(!form)return;
 const rows=[...form.querySelectorAll('[data-defect-draft]')];
 const positions=rows.map(row=>row.querySelector('[data-defect-position]'));
 for(const [i,row] of rows.entries()){
  const select=positions[i],chosen=select.selectedOptions[0];
  const type=row.querySelector(typeSelector).value;
  const count=filesForInput(row.querySelector(fileSelector)).length;
  row.querySelector('[data-draft-name]').textContent=chosen?.dataset.code||'Выберите позицию';
  row.querySelector('[data-draft-summary]').textContent=[select.value!==''?'Поз. '+(Number(select.value)+1):'',type,count+' фото'].filter(Boolean).join(' · ');
  row.querySelector('[data-action="remove-defect-draft"]').hidden=rows.length===1;
  for(const option of select.options)option.disabled=option.value===''||positions.some(other=>other!==select&&other.value===option.value);
 }
 const add=form.querySelector('[data-action="add-defect-draft"]');
 if(add)add.hidden=!positions[0]||![...positions[0].options].some(opt=>opt.value!==''&&!positions.some(s=>s.value===opt.value));
 for(const select of form.querySelectorAll(typeSelector))refreshType(select);
 for(const input of form.querySelectorAll(fileSelector)){
  const field=input.closest('.field');
  const count=Number(field.dataset.existing||0)+filesForInput(input).length;
  const counter=field.querySelector('[data-photo-count]');
  if(counter)counter.textContent=count+' из 5';
  const pickers=field.querySelector('.damage-pickers');
  if(pickers)pickers.hidden=count>=5;
 }
}

function replaceFiles(input,files,toast){
 try{
  const data=new DataTransfer();
  for(const file of files)data.items.add(file);
  input.files=data.files;
 }catch{toast('Браузер не позволяет изменить набор фотографий.');return;}
 input.dispatchEvent(new Event('change',{bubbles:true}));
}
export function installDefectForm(form,{filesForInput,toast,inspectPreview,annotate}){
 form.classList.add('damage-form');
 const refresh=()=>refreshDefects(form,filesForInput);
 function attach(input){
  const field=input.closest('.field');
  if(field.querySelector('[data-photo-count]'))return;
  field.classList.add('damage-files');
  field.insertAdjacentHTML('afterbegin','<div class="damage-photo-title">Фотографии <span data-photo-count aria-live="polite"></span></div>');
  if(typeof DataTransfer!=='function')return;
  input.hidden=true;
  input.insertAdjacentHTML('afterend',`<div class="damage-pickers">
   <label>＋ Добавить фото<input type="file" data-add-photo accept="image/*" multiple></label>
   <label>Камера<input type="file" data-add-photo accept="image/*" capture="environment"></label>
  </div>`);
 }
 function sync(){
  for(const input of form.querySelectorAll(fileSelector))attach(input);
  refresh();
 }
 sync();
 // Rows are created on demand, including when an IndexedDB draft is restored.
 const list=form.querySelector('#defectDraftList');
 if(list)new MutationObserver(sync).observe(list,{childList:true});
 form.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||button.disabled)return;
  if(button.hasAttribute('data-more-types')){
   button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));
   refreshType(button.closest('.damage-types').querySelector(typeSelector));
  }
  if(button.hasAttribute('data-quick-type')){
   const select=button.closest('.damage-types').querySelector(typeSelector);
   if(select.disabled)return;
   select.value=select.value===button.dataset.quickType?'':button.dataset.quickType;
   button.closest('.damage-types').querySelector('[data-more-types]').setAttribute('aria-expanded','false');
   select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  if(button.hasAttribute('data-photo-index')){
   const input=button.closest('.field').querySelector(fileSelector);
   if(input.disabled)return;
   const index=Number(button.dataset.photoIndex);
   if(button.hasAttribute('data-erase-photo'))replaceFiles(input,filesForInput(input).filter((_,i)=>i!==index),toast);
   else if(button.hasAttribute('data-mark-photo'))annotate(input,index);
   else inspectPreview(button.querySelector('img'));
  }
 });
 function append(field,files){
  const input=field.querySelector(fileSelector);
  if(input.disabled||!files.length)return;
  const all=[...filesForInput(input),...files];
  if(all.some(file=>!file.type.startsWith('image/'))){toast('Выберите только изображения.');return;}
  if(all.length+Number(field.dataset.existing||0)>5){toast('Можно добавить до пяти фото. Выбранные ранее сохранены.');return;}
  replaceFiles(input,all,toast);
 }
 form.addEventListener('input',event=>{
  if(event.target.matches('[data-add-photo]'))event.stopPropagation();
  const row=event.target.closest('[data-defect-draft]');
  if(row)row.querySelector('[data-row-error]').hidden=true;
 });
 form.addEventListener('change',event=>{
  const input=event.target;
  if(input.matches('[data-add-photo]')){
   event.stopPropagation();
   append(input.closest('.field'),[...input.files]);input.value='';
   return;
  }
  if(input.matches(fileSelector+','+typeSelector+',[data-defect-position]'))refresh();
 });
 form.addEventListener('paste',event=>{
  const files=Array.from(event.clipboardData?.files||[]).filter(file=>file.type.startsWith('image/'));
  const owner=event.target.closest('[data-defect-draft]')||(!list?form:null);
  if(files.length&&owner){event.preventDefault();append(owner.querySelector('.damage-files'),files);}
 });
}

export function renderDefectPhotos(input,files){
 const field=input.closest('.field');
 field.querySelector('.mark-photos')?.remove();
 if(!files.length)return;
 const strip=document.createElement('div');
 strip.className='mark-photos damage-strip';
 files.forEach((file,index)=>{
  const tile=document.createElement('div');
  const attr='type="button" data-photo-index="'+index+'"';
  tile.innerHTML=`<button ${attr} aria-label="Увеличить фото ${index+1}"><img alt="Фото ${index+1}"></button>
   <button ${attr} data-mark-photo>Разметить</button>
   <button ${attr} data-erase-photo aria-label="Убрать фото ${index+1}">×</button>`;
  const img=tile.querySelector('img'),url=URL.createObjectURL(file);
  img.onload=img.onerror=()=>URL.revokeObjectURL(url);
  img.src=url;strip.append(tile);
 });
 field.append(strip);
}

export function defectQueueRow(order,entry,preview,date){
 const detail=splitDefectDescription(entry?.text||entry?.description||entry?.comment||entry?.note||'');
 const photo=entry?.photos?.[0];
 return `<button type="button" class="damage-queue-row" data-queue-order="${escape(order.id)}" data-queue-entry="${escape(entry?.id)}">
  <span class="damage-thumb">${photo?`<img ${preview(photo)} data-library-original="${escape(photo)}" loading="lazy" alt=""><small>${entry.photos.length} фото</small>`:'Без фото'}</span>
  <span class="damage-queue-main"><small>№ ${escape(order.number)} · ${escape(order.client||'Без клиента')}</small>
   <b>${escape(entry?.article||'Открыть заказ')}</b>
   <span>${escape([detail.type,detail.description].filter(Boolean).join(' · ')||'Описание пока недоступно')}</span>
   <small>${escape([entry?.author,date].filter(Boolean).join(' · '))}</small>
  </span><span aria-hidden="true">›</span></button>`;
}

export function wireDefectQueue(root,open){
 const input=root.querySelector('input');
 const rows=[...root.querySelectorAll('[data-queue-order]')];
 const normal=value=>value.toLocaleLowerCase('ru').replace(/\s+/g,'');
 const labels=rows.map(row=>normal(row.textContent));
 input.oninput=()=>{
  const query=normal(input.value);
  let visible=0;
  rows.forEach((row,i)=>{row.hidden=!labels[i].includes(query);if(!row.hidden)visible++;});
  root.querySelector('[role="status"]').textContent=visible?'Показано: '+visible+' из '+rows.length:'Ничего не найдено';
 };
 input.oninput();
 root.onclick=event=>{
  const target=event.target.closest('[data-queue-order]');
  if(target)open(target.dataset.queueOrder,target.dataset.queueEntry);
 };
}
