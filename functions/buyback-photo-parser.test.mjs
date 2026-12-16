import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePhotoInvoice,novaCells,withNovaCells,novaRow} from '../buyback-photo-parser.mjs';

test('Forma Parts: article, quantity, document date and supplier', () => {
  const result = parsePhotoInvoice({fullText: [
    'Форма Партс',
    'Накладна № S19-01885688 від 04.11.2026',
    '1 FP 1704 F2-P 8512200090 Ліхтар задній шт 1 847,50 847,50',
    '2 FP 4819 R1-E 8512200090 Фара передня шт 2 1175,00'
  ].join('\n')});
  assert.equal(result.supplier, 'Форма Партс');
  assert.equal(result.invoiceNumber, 'S19-01885688');
  assert.equal(result.sourceDate, '2026-11-04');
  assert.deepEqual(result.rows.map(r => [r.article,r.quantity]),[['FP 1704 F2-P',1],['FP 4819 R1-E',2]]);
});

test('АвтоНова: numeric identifiers and quantity BEFORE unit', () => {
  const result = parsePhotoInvoice({fullText: [
    'ТОВ АвтоНова-Д Плюс',
    'Видаткова накладна № АПА0688951 від 09.11.2026',
    '1 a102 148351 Прокладка фільтра оливи ELRING 7326909890 1 шт 314,55',
    '2 a102 30103332 Кришка AND 8302300090 6 шт 205,95',
    '3 a102 TH699487J Термостат CALORSTAT 9032108000 1 шт 803,25',
    '4 a82 263600 Сальник колінчастого вала 4016995290 1 шт 497,30',
    '5 G5/10 057198405B Ущільнювачі VAG 4016930090 1 шт 1628,15'
  ].join('\n')});
  assert.equal(result.rows.length,5);
  assert.equal(result.rows[1].quantity,6);
  assert.equal(result.rows[4].article,'057198405B');
});

test('ЕЛІТ: preserves duplicate article rows, spaces, leading zero, and named month date', () => {
  const result = parsePhotoInvoice({fullText: [
    'ТОВ ЕЛІТ-Україна',
    'ВИДАТКОВА НАКЛАДНА № DP26F097916 від 09 листопада 2026 р.',
    'S SF VF7804 Повітряний фільтр STARLINE 8421310000 X шт 211,05 1 211,05',
    'MOB 157411 Моторна олива 10W40 4л Mobil 2710198700 X шт 857,85 1 857,85',
    'MOB 157411 Моторна олива 10W40 4л Mobil 2710198700 X шт 857,85 1 857,85',
    '0 451 103 310 Масляний фільтр BOSCH 8421230000 X шт 155,45 1 155,45',
    'S SF VF7845 Повітряний фільтр STARLINE 8421310000 X шт 165,20 1 165,20'
  ].join('\n')});
  assert.equal(result.sourceDate, '2026-11-09');
  assert.deepEqual(result.rows.map(r => r.article),[
    'S SF VF7804','MOB 157411','MOB 157411','0 451 103 310','S SF VF7845'
  ]);
  assert.equal(result.rows[3].quantity,1);
});

test('Choose better OCR pass without doubling rows', () => {
  const fullText = 'Форма Партс\n1 FP 1704 F2-P 8512200090 Ліхтар задній шт 1 847,50';
  const tableText = '1 FP 1704 F2-P 8512200090 Ліхтар задній шт 1 847,50';
  assert.equal(parsePhotoInvoice({fullText,tableText}).rows.length,1);
});

test('Do not treat invoice headers and prices as item codes', () => {
  const result = parsePhotoInvoice({fullText:
    'ТОВ Форма Партс\nНакладна № S19-01885688 від 04.11.2026\nКод ЄДРПОУ 35494503\nРазом з ПДВ 14715,00'});
  assert.equal(result.rows.length,0);
});


test('Forma Parts: rescue FP code from targeted column OCR when full page has no rows', () => {
  const result = parsePhotoInvoice({
    fullText:'Форма Партс\nНакладна № S19-01885688 від 04.11.2026',
    tableText:'Рахунок № S19-03607756 від 03.11.2026\nЗагальна кількість: Одна штука',
    codeText:'FP 1704 F2-P'
  });
  assert.equal(result.supplier,'Форма Партс');
  assert.equal(result.rows.length,1);
  assert.equal(result.rows[0].article,'FP 1704 F2-P');
  assert.equal(result.rows[0].needsReview,true);
});

test('Forma Parts: parse code when there is no space after FP', () => {
  const result = parsePhotoInvoice({
    fullText:'Форма Партс\nFP1704 F2-P 8512200090 Ліхтар задній шт 1 847,50'
  });
  assert.equal(result.rows[0]?.article,'FP1704 F2-P');
});

test('Do not duplicate fully recognized FP line from the secondary OCR pass', () => {
  const row = 'FP 1704 F2-P 8512200090 Ліхтар задній шт 1 847,50';
  const result = parsePhotoInvoice({
    fullText:'Форма Партс\n' + row,
    tableText:row,
    codeText:'FP 1704 F2-P'
  });
  assert.equal(result.rows.length,1);
});

test('АвтоНова: separated shelf and catalog columns, circled quantities and mixed decimal marks',()=>{
 const parsed=parsePhotoInvoice({fullText:'Видаткова накладна № АПА0688951 від 09.11.2026',tableText:'a102\n148351'});
 assert.equal(parsed.invoiceNumber,'АПА0688951');
 assert.equal(parsed.rows.length,0);
 const items=[
  ['148351','314,55','314.55'],['30103332','205,95','1 235,70'],
  ['TH699487J','803.25','803,25'],['263600','497,30','497,30'],['057198405B','1628.15','1628.15']
 ].map((text,i)=>({text,strip:String(i)}));
 const result=withNovaCells(parsed,items);
 assert.deepEqual(result.rows.map(r=>[r.article,r.quantity]),[
  ['148351',1],['30103332',6],['TH699487J',1],['263600',1],['057198405B',1]
 ]);
 assert.equal(result.rows[4].strip,'4');
 assert.equal(novaRow(['148351','314,55','344.55']).quantity,'');
 assert.equal(novaRow(['148351','','']).quantity,'');
 assert.equal(withNovaCells(result,items.slice(1)),result);
 assert.equal(withNovaCells(result,items).rows.length,5);
});

test('АвтоНова: locate tilted table, skip header, separate article and both prices',()=>{
 const w=1000,h=510,pixels=new Uint8Array(w*h).fill(202);
 for(let x=65;x<=965;x++)for(const y of [120,155,192,218,273,327,375]){
  const i=(y+Math.round((x-500)*.014))*w+x;
  pixels[i]=pixels[i+w]=80;
 }
 for(const x of [205,415,795,887,962])for(let y=130;y<365;y++)pixels[y*w+x]=80;
 const rows=novaCells(pixels,w,h);
 assert.equal(rows.length,5);
 assert.equal(rows[0].cells.length,3);
 assert.equal(rows[0].cells[0].width,202);
 assert.equal(novaCells(pixels.fill(230),w,h).length,0);
});

test('Forma Parts finds seven slanted rows without relying on a readable header',async()=>{
 const {formaCells}=await import('../buyback-photo-parser.mjs');
 const w=1000,h=560,pixels=new Uint8Array(w*h).fill(214);
 for(let x=66;x<=910;x++)for(const y of [142,184,208,232,256,280,304,328,352]){
  const i=(y+Math.round((x-500)*.092))*w+x;
  pixels[i]=pixels[i+w]=72;
 }
 for(const x of [104,218,750,830,908])for(let y=100;y<390;y++)pixels[y*w+x]=68;
 const grid=formaCells(pixels,w,h);
 assert.equal(grid.length,7);
 assert.ok(grid.every(row=>row.cells.length===3&&row.preview.width===w));
 assert.deepEqual(formaCells(pixels.fill(230),w,h),[]);
});

test('FP grid needs independent evidence, handles compact codes and checks prices',async()=>{
 const {withFormaCells}=await import('../buyback-photo-parser.mjs');
 const blank=parsePhotoInvoice();
 const cells=[['FP1234200','203500','2035.00'],['FP 71 W233','42,00','84,00'],
  ['FP 1234 R1-E','234,00','241,00'],['FP 1234 900-P','','']].map((text,i)=>({text,strip:String(i)}));
 assert.equal(withFormaCells(blank,cells.slice(0,1)),blank);
 const result=withFormaCells(blank,cells);
 assert.equal(result.supplier,'Форма Партс');
 assert.deepEqual(result.rows.map(r=>[r.article,r.quantity]),[['FP 1234 200',1],['FP 71 W233',2],['FP 1234 R1-E',''],['FP 1234 900-P','']]);
 assert.equal(result.rows[1].strip,'1');
 assert.equal(parsePhotoInvoice({fullText:'SI19-12345678'}).supplier,'Форма Партс');
 assert.equal(parsePhotoInvoice({codeText:'FP 1234 200\nFP 1234 201'}).rows.length,2);
});
