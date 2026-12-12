// Pure invoice OCR parser. Keep identifiers as strings: leading zeroes and spaces are meaningful.
const clean = value => String(value || '').normalize('NFKC').replace(/\u00a0/g, ' ').replace(/[|│]/g, ' ').replace(/[‐‑–—]/g, '-').trim();
const spaced = value => clean(value).replace(/\s+/g, ' ');
const vendorPatterns = [
  {supplier:'Форма Партс', pattern:/ФОРМА\s*ПАРТС|FORMA\s*PARTS|\bS19[-\s]\d{7,}/i},
  {supplier:'АвтоНова-Д Плюс', pattern:/АВТО\s*НОВА|AUTONOVA|АВТОНОВА|\bАПА\d{5,}/i},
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
  return (text.match(/\b(?:S19[-\s]\d{7,9}|АПА\d{6,10}|DP\d{2}[A-Z]\d{6,10})\b/i) || [])[0]?.replace(/\s+/g, '-') || '';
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
  const supplier = classify(source) || classify(clean(tableText));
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
