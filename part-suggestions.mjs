// Catalog chunks, availability snapshots and photo groups are replaced as arrays.
// Reuse their search keys while typing without persisting warehouse data.
const indexes = new WeakMap();
const words = value => String(value ?? '').normalize('NFKC').toUpperCase()
  .replace(/Ё/g, 'Е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const compact = value => words(value).replaceAll(' ', '');
const lookalikes = {А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',У:'Y',Х:'X',І:'I'};
const keyboard = Object.fromEntries([...('ЙЦУКЕНГШЩЗФЫВАПРОЛДЯЧСМИТЬ')].map((c,i)=>[c,'QWERTYUIOPASDFGHJKLZXCVBNM'[i]]));
keyboard.І='S';
const translate = (code,table) => code.replace(/[А-ЯІ]/g, ch => table[ch] || ch);

function indexParts(rows) {
  if (indexes.has(rows)) return indexes.get(rows);
  const entries = [];
  for (const row of rows) {
    const article = String(row?.a || row?.article || row?.code || '').trim();
    const code = compact(article);
    if (!code) continue;
    const name = String(row.n || row.name || '').trim();
    const detail = [name, row.m || row.brand, row.b].filter(Boolean).join(' · ');
    entries.push({article, code, name, detail, text:words(detail),
      aliases:String(row.o || '').split(/[,;|\n]/).map(compact).filter(Boolean)});
  }
  indexes.set(rows, entries);
  return entries;
}

// One substitution, missing/extra character or adjacent transposition.
function near(a,b) {
  if (Math.abs(a.length-b.length)>1) return false;
  if (a.length>b.length) return near(b,a);
  let i=0;
  while (i<a.length && a[i]===b[i]) i++;
  if (a.length!==b.length) return a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
}

export function suggestParts(sources, value, limit=8) {
  const query=words(value), key=query.replaceAll(' ', '');
  if (key.length<2) return [];
  const variants=[...new Set([key,translate(key,lookalikes),translate(key,keyboard)])];
  const tokens=query.split(' ');
  const buckets=Array.from({length:8},()=>[]);
  for (const rows of sources) {
    if (!Array.isArray(rows)) continue;
    for (const item of indexParts(rows)) {
      const {code,aliases,text}=item;
      let rank;
      if (code===key) rank=0;
      else if (variants.includes(code)) rank=1;
      else if (aliases.some(alias=>variants.includes(alias))) rank=2;
      else if (variants.some(q=>code.startsWith(q))) rank=3;
      else if (variants.some(q=>code.endsWith(q))) rank=4;
      else if (variants.some(q=>code.includes(q) || aliases.some(alias=>alias.includes(q)))) rank=5;
      else if (tokens.every(t=>text.includes(t) || code.includes(t))) rank=6;
      else if (key.length>=5 && /\d/.test(key) && variants.some(q=>near(q,code))) rank=7;
      else continue;
      buckets[rank].push(item);
    }
  }
  // For a partial code, put the shortest completions first.
  for (const rank of [3,4,5]) buckets[rank].sort((a,b)=>a.code.length-b.code.length);
  const seen=new Set(), results=[];
  for (const bucket of buckets) {
    for (const item of bucket) {
      if (seen.has(item.code)) continue;
      seen.add(item.code);
      results.push(item);
      if (results.length>=limit) return results;
    }
  }
  return results;
}

export function bindPartSuggestions(input, anchor, sources, onPick) {
  const list=document.createElement('div');
  list.id=anchor.id+'Options';
  list.className='part-options';
  list.hidden=true;
  list.setAttribute('role','listbox');
  list.setAttribute('aria-label','Подходящие детали');
  anchor.before(list);
  input.setAttribute('role','combobox');
  input.setAttribute('aria-autocomplete','list');
  input.setAttribute('aria-controls',list.id);
  input.setAttribute('aria-expanded','false');
  input.autocomplete='off';
  let items=[], active=-1, picked='', timer;
  function close() {
    clearTimeout(timer);
    timer=null;
    list.hidden=true;
    active=-1;
    input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');
  }
  function refresh() {
    if (!input.isConnected || document.activeElement!==input || picked===input.value || input.closest('[hidden]')) return;
    clearTimeout(timer);
    timer=setTimeout(render,75);
  }
  function render() {
    timer=null;
    if (!input.isConnected || document.activeElement!==input || input.closest('[hidden]')) return;
    const matches=suggestParts(sources(),input.value);
    if (!list.hidden && matches.length===items.length && matches.every((item,i)=>item===items[i])) return;
    items=matches;
    close();
    if (!items.length) return;
    list.replaceChildren(...items.map((item,i)=>{
      const option=document.createElement('button');
      option.type='button';
      option.tabIndex=-1;
      option.id=list.id+'-'+i;
      option.setAttribute('role','option');
      const title=document.createElement('b');
      title.textContent=item.article;
      option.append(title);
      if (item.detail) {
        const detail=document.createElement('small');
        detail.textContent=item.detail;
        option.append(detail);
      }
      option.onclick=()=>choose(item);
      return option;
    }));
    list.toggleAttribute('data-exact',items[0].code===compact(input.value));
    list.scrollTop=0;
    list.hidden=false;
    input.setAttribute('aria-expanded','true');
  }
  function choose(item) {
    close();
    input.value=item.article;
    picked=item.article;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.blur();
    onPick?.(item);
  }
  list.addEventListener('mousedown',e=>e.preventDefault());
  input.addEventListener('input',()=>{
    close();
    if (input.value!==picked) picked='';
    refresh();
  });
  input.addEventListener('focus',()=>{close();refresh();});
  // Keep the tapped button in place until the click on camera/filters completes.
  input.addEventListener('blur',()=>{
    clearTimeout(timer);
    timer=list.hidden?null:setTimeout(close,150);
  });
  input.form?.addEventListener('reset',()=>{picked='';close();});
  input.addEventListener('keydown',e=>{
    if (e.isComposing) return;
    if (timer && ['Enter','ArrowUp','ArrowDown'].includes(e.key)) {
      clearTimeout(timer);
      render();
    }
    if (list.hidden) return;
    if (e.key==='Escape') {
      e.preventDefault();e.stopPropagation();close();
    } else if (e.key==='ArrowDown' || e.key==='ArrowUp') {
      e.preventDefault();
      if (active>=0) list.children[active].setAttribute('aria-selected','false');
      active=e.key==='ArrowDown'?(active+1)%items.length:active<=0?items.length-1:active-1;
      const option=list.children[active];
      option.setAttribute('aria-selected','true');
      input.setAttribute('aria-activedescendant',option.id);
      option.scrollIntoView({block:'nearest'});
    } else if (e.key==='Enter') {
      if (active<0 && input.value.trim()===items[0].article) {close();return;}
      e.preventDefault();e.stopImmediatePropagation();
      choose(items[active<0?0:active]);
    }
  });
  return {refresh,close};
}
