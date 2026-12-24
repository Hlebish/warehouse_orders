import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {parseTrustedOrderClipboard,createOrderClipboardWatcher,readOrderClipboardWithTimeout} from '../order-create-wizard.mjs';

const invoice = (rows='| APBM2802 | Крыло переднее | 1,000 |\n| APBM2802A | Крыло заднее | 2 шт. |') => `**Замовлення покупця № АМП-3285 від 05.12.2026**
| Покупець: | Андрій Петренко |
| Артикул | Номенклатура | Кількість |
| --- | --- | --- |
${rows}
| Разом: | | 3 |`;
const expected={number:'АМП-3285',client:'Андрій Петренко',articles:[{article:'APBM2802 Крыло переднее',quantity:1},{article:'APBM2802A Крыло заднее',quantity:2}]};
test('recognizes only a complete 1C order with actual codes and explicit quantities',()=>{
 assert.deepEqual(parseTrustedOrderClipboard(invoice()),expected);
 assert.deepEqual(parseTrustedOrderClipboard('Заказ покупателя № 3285\nПокупатель:\tООО Авто\nАртикул\tТовар\tКоличество\nAPBM2802\tКрыло\t2'),{number:'3285',client:'ООО Авто',articles:[{article:'APBM2802 Крыло',quantity:2}]});
});
test('rejects unrelated text, partial orders, vague quantity, malformed rows and missing header',()=>{
 for(const raw of ['случайный текст APBM2802', 'Заказ № 3285\nПокупатель: Андрей', 'Артикул\tКоличество\nAPBM2802\t2',invoice('| APBM2802 | Крыло | ? |'),invoice('| APBM2802 | Крыло | 1.5 |'),invoice('| APBM2802 | Крыло | 0 |'),invoice('| APBM2802 | Крыло | 1 |\n| произвольный текст | | 2 |'),invoice().replace('Покупець','Менеджер'),invoice().replace('Артикул','Название')]){
  assert.equal(parseTrustedOrderClipboard(raw),null,raw);
 }
});
test('retains duplicate lines and up to 500 positions, rejects truncation',()=>{
 const line='| APBM2802 | Крыло | 2 |';
 assert.equal(parseTrustedOrderClipboard(invoice(Array(500).fill(line).join('\n'))).articles.length,500);
 assert.equal(parseTrustedOrderClipboard(invoice(Array(501).fill(line).join('\n'))),null);
});
function clock(){
 let time=0,id=0;
 const tasks=new Map();
 const settle=()=>Promise.resolve().then(()=>Promise.resolve());
 return {now:()=>time,setTimer:(fn,delay)=>{tasks.set(++id,{fn,time:time+delay});return id;},clearTimer:id=>tasks.delete(id),async advance(ms){const end=time+ms;while(true){const next=[...tasks.entries()].filter(([,t])=>t.time<=end).sort((a,b)=>a[1].time-b[1].time)[0];if(!next)break;const [key,task]=next;tasks.delete(key);time=task.time;task.fn();await settle();}time=end;await settle();}};
}
function harness(){
 const c=clock();let clipboard='',readCount=0,active=true,focused=true,fail=false;
 const accepted=[],states=[];
 const watcher=createOrderClipboardWatcher({read:async()=>{readCount++;if(fail)throw Error('denied');return clipboard;},active:()=>active,focused:()=>focused,accept:order=>accepted.push(order),report:(status,remaining)=>states.push([status,remaining]),...c});
 return {watcher,c,accepted,states,readCount:()=>readCount,setClipboard:value=>{clipboard=value;},setActive:value=>{active=value;},setFocused:value=>{focused=value;},fail:()=>{fail=true;}};
}
test('checks on opening, retries every five seconds, stops after a valid order',async()=>{
 const h=harness();h.setClipboard('random');h.watcher.start();await h.c.advance(0);
 assert.equal(h.readCount(),1);assert.deepEqual(h.states.at(-1),['waiting',5000]);assert.deepEqual(h.accepted,[]);
 h.setClipboard(invoice());await h.c.advance(4999);assert.equal(h.readCount(),1);
 await h.c.advance(1);assert.equal(h.readCount(),2);assert.deepEqual(h.accepted,[expected]);await h.c.advance(15000);assert.equal(h.readCount(),2);
});
test('stops after closing or editing and never reads while unfocused',async()=>{
 const h=harness();h.watcher.start();await h.c.advance(0);h.setFocused(false);await h.c.advance(10000);assert.equal(h.readCount(),1);
 h.setClipboard(invoice());h.setFocused(true);await h.c.advance(100);assert.deepEqual(h.accepted,[expected]);
 const h2=harness();h2.watcher.start();await h2.c.advance(0);h2.setActive(false);h2.setClipboard(invoice());await h2.c.advance(10000);assert.equal(h2.readCount(),1);assert.deepEqual(h2.accepted,[]);
});
test('blocked clipboard falls back and does not repeatedly prompt',async()=>{
 const h=harness();h.fail();h.watcher.start();await h.c.advance(15000);
 assert.equal(h.readCount(),1);assert.deepEqual(h.states.at(-1),['unavailable',0]);
});
test('an in-flight read cannot fill a closed or manually edited form',async()=>{
 let resolve,active=true,accepted=[];
 const watcher=createOrderClipboardWatcher({read:()=>new Promise(r=>resolve=r),active:()=>active,focused:()=>true,accept:order=>accepted.push(order),report:()=>{}});
 watcher.start();active=false;watcher.stop();resolve(invoice());await Promise.resolve();await Promise.resolve();
 assert.deepEqual(accepted,[]);
});
test('wizard preserves existing field IDs and has only one final authorized save action',()=>{
 const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const part=source.slice(source.indexOf('function openNewOrder('),source.indexOf('async function readNewOrderClipboard('));
 for(const id of ['orderNumber','clientName','deliveryType','orderPaymentType','orderDeliveryAddress','orderMainComment','startStatus'])assert.match(part,new RegExp('id="'+id+'"'));
 assert.equal((part.match(/data-wizard-step="/g)||[]).length,4);
 assert.match(part,/<details id="wizardManual"/);
 assert.match(part,/data-action="create-order" class="primary-button" hidden/);
 assert.doesNotMatch(part,/id="orderClipboardText"/);
});
test('prefers the explicit article column over an internal item code',()=>{
 assert.equal(parseTrustedOrderClipboard('Заказ № 3285\nПокупатель: ООО Авто\nКод\tАртикул\tКол-во, шт.\n3001\tAPBM2802A\t1').articles[0].article,'APBM2802A');
});
test('a previously created order is skipped until a new invoice appears',async()=>{
 const c=clock();let clipboard=invoice(),readCount=0;const accepted=[],states=[];
 const watcher=createOrderClipboardWatcher({read:async()=>{readCount++;return clipboard;},active:()=>true,focused:()=>true,
  accept:parsed=>{if(parsed.number==='АМП-3285')return false;accepted.push(parsed);return true;},report:(...args)=>states.push(args),...c});
 watcher.start();await c.advance(0);assert.equal(readCount,1);assert.deepEqual(accepted,[]);assert.equal(states.at(-1)[2],'duplicate');
 clipboard=invoice().replace('АМП-3285','АМП-3286');await c.advance(5000);assert.equal(accepted[0].number,'АМП-3286');await c.advance(15000);assert.equal(readCount,2);
});

test('desktop transient clipboard errors retry every five seconds and do not overwrite or prompt',async()=>{
 const c=clock();let reads=0,focused=true;const accepted=[],reports=[];
 const watcher=createOrderClipboardWatcher({read:async()=>{reads++;if(reads<=2)throw Error('clipboard busy');return invoice();},
  active:()=>true,focused:()=>focused,accept:x=>accepted.push(x),report:(...args)=>reports.push(args),retryReadErrors:3,...c});
 watcher.start();await c.advance(0);
 assert.deepEqual(reports.at(-1),['waiting',5000,'read-error']);
 await c.advance(5000);assert.equal(reads,2);
 focused=false;await c.advance(10000);assert.equal(reads,2);
 focused=true;await c.advance(100);assert.equal(reads,3);assert.deepEqual(accepted,[expected]);
 await c.advance(10000);assert.equal(reads,3);
});

test('desktop persistent clipboard failures stop after the bounded retries',async()=>{
 const c=clock();let reads=0;const reports=[];
 const watcher=createOrderClipboardWatcher({read:async()=>{reads++;throw Error('unavailable');},active:()=>true,focused:()=>true,
  accept:()=>assert.fail('must not accept'),report:(...args)=>reports.push(args),retryReadErrors:3,...c});
 watcher.start();await c.advance(0);for(let i=0;i<3;i++)await c.advance(5000);assert.equal(reads,4);
 assert.deepEqual(reports.at(-1),['unavailable',0]);
});

test('browser receives clipboard timeout rather than waiting forever and ignores a late response',async()=>{
 const c=clock();let done,reads=0;
 const promise=readOrderClipboardWithTimeout(()=>{reads++;return new Promise(r=>done=r);},{timeoutMs:1000,...c});
 assert.equal(reads,1,'read starts synchronously during user activation');
 const rejected=assert.rejects(promise,/clipboard read timeout/);
 await c.advance(1000);await rejected;done(invoice());await c.advance(0);
 const result=await readOrderClipboardWithTimeout(()=>Promise.resolve(invoice()),c);
 assert.equal(result,invoice());
});
test('clipboard parser reads real spaced part codes and tab-separated totals',()=>{
 const raw='Замовлення покупця № АМП-3285\nПокупець:\tАндрій Петренко\nАртикул\tНоменклатура\tКіл-ть\nKH8118 900\tБампер передній\t1\nРазом\t\t1';
 assert.deepEqual(parseTrustedOrderClipboard(raw),{number:'АМП-3285',client:'Андрій Петренко',articles:[{article:'KH8118 900 Бампер передній',quantity:1}]});
 assert.equal(parseTrustedOrderClipboard(raw.replace('KH8118 900','not a code 900')),null);
});
test('polling distinguishes unrecognized clipboard from an empty one and resumes on replacement',async()=>{
 const c=clock();let raw='';const reports=[],accepted=[];
 const watcher=createOrderClipboardWatcher({read:async()=>raw,active:()=>true,focused:()=>true,accept:x=>accepted.push(x),report:(...a)=>reports.push(a),...c});
 watcher.start();await c.advance(0);assert.deepEqual(reports.at(-1),['waiting',5000,'empty']);
 raw='not an invoice';await c.advance(5000);assert.deepEqual(reports.at(-1),['waiting',5000,'unrecognized']);
 raw=invoice();await c.advance(5000);assert.deepEqual(accepted,[expected]);
});
test('manual import is always visible and takes clipboard permission directly in its click handler',()=>{
 const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(source,/<button[^>]*id="wizardRetryClipboard"[^>]*>Вставить из буфера<\/button>/);
 assert.match(source,/<div id="wizardPasteFallback">/);
 assert.doesNotMatch(source,/fallback\.hidden=(?:true|mode)/);
 assert.match(source,/retry\.addEventListener\('click',async\(\)=>\{[\s\S]*?await readOrderClipboardWithTimeout\(readNewOrderClipboard\)/);
});

// Regression fixture: 1C uses merged columns, quoted line breaks and separate units.
// Customer and supplier data are synthetic.
function printedInvoice({quantity='1',secondQuantity='',unit='компл',secondRow=false}={}){
 const grid=(cells)=>{const row=Array(45).fill('');for(const [i,value] of Object.entries(cells))row[i]=value;return row.join('\t');};
 const item=grid({1:'1',3:'58118AG-050',6:'Поршень із пальцем +0.50мм (к-кт на двигун) Antara, Cruze, Captiva 2.0 CDTI',26:quantity,27:secondQuantity,29:unit,31:'11 000,00',34:'11 000,00',38:'2 200,00',42:'8 800,00'});
 return [
  grid({0:'Замовлення покупця № 3286 від 04 грудня 2026 р.'}),
  grid({1:'Постачальник:',6:'Тестовий постачальник'}),
  grid({6:'"п/р у банку ""ТЕСТ"",\nтестова адреса,\nкод тест"'}),
  grid({1:'Покупець:',6:'Тестовий клієнт'}),
  grid({6:'Тел.: 000 000 00 00'}),
  grid({1:'№',3:'Артикул',6:'Товар',18:'Місце зберігання',26:'Кількість',31:'Ціна з ПДВ',34:'"Сума\nбез знижки"',38:'Знижка',42:'Сума з ПДВ'}),
  grid({}),item,
  ...(secondRow?[grid({1:'2',3:'APBM2802',6:'Крыло',28:'3',29:'шт.',31:'2 000,00'})]:[]),
  grid({}),
  grid({22:'Разом:',34:'11 000,00',38:'2 200,00',42:'8 800,00'}),
  grid({24:'У тому числі ПДВ:',42:'0,00'}),
  grid({1:'Всього найменувань 1, на суму 8 800,00 грн.'}),
  grid({1:'"Вісім тисяч вісімсот гривень 00 копійок\nУ т.ч. ПДВ: Нуль гривень 00 копійок"'}),
  grid({1:'Виконавець',21:'Замовник'})
 ].join('\r\n');
}
test('recognizes printed 1C TSV invoice with multi-line quoted headings and merged quantity cells',()=>{
 const parsed=parseTrustedOrderClipboard(printedInvoice());
 assert.deepEqual(parsed,{number:'3286',client:'Тестовий клієнт',articles:[{article:'58118AG-050 Поршень із пальцем +0.50мм (к-кт на двигун) Antara, Cruze, Captiva 2.0 CDTI',quantity:1}]});
 const multiple=parseTrustedOrderClipboard(printedInvoice({quantity:'2',secondRow:true}));
 assert.deepEqual(multiple.articles.map(x=>x.quantity),[2,3]);
 assert.equal(parseTrustedOrderClipboard(printedInvoice({quantity:'',unit:'компл'})),null,'must not use the price instead of quantity');
 assert.equal(parseTrustedOrderClipboard(printedInvoice({quantity:'1',secondQuantity:'2'})),null,'ambiguous quantity must be rejected');
 assert.equal(parseTrustedOrderClipboard(printedInvoice({quantity:'2,5'})),null);
 assert.equal(parseTrustedOrderClipboard(printedInvoice({quantity:'2 компл',unit:''})).articles[0].quantity,2);
});
test('automatic polling accepts printed invoice with merged cells without another user action',async()=>{
 const h=harness();h.watcher.start();await h.c.advance(0);
 h.setClipboard(printedInvoice());await h.c.advance(5000);
 assert.equal(h.accepted[0].number,'3286');
 assert.equal(h.accepted[0].articles[0].quantity,1);
});

test('incoming 1C invoice uses the supplier, never our own buyer company',()=>{
 const raw=printedInvoice().replace('Замовлення покупця № 3286','Прибуткова накладна № 910').replace('Тестовий постачальник','ТОВ АвтоНова-Д Плюс').replace('58118AG-050','712121610').replace('Поршень із пальцем +0.50мм (к-кт на двигун) Antara, Cruze, Captiva 2.0 CDTI','Підшипник КПП');
 const parsed=parseTrustedOrderClipboard('\uFEFF'+raw+'\u0000');
 assert.deepEqual(parsed,{number:'910',client:'ТОВ АвтоНова-Д Плюс',articles:[{article:'712121610 Підшипник КПП',quantity:1}]});
 assert.deepEqual(parseTrustedOrderClipboard(raw.replace('Прибуткова накладна','Приходная накладная').replace('Постачальник','Поставщик')),parsed);
 assert.equal(parseTrustedOrderClipboard(raw.replace('Постачальник','Менеджер')),null);
});
test('native importer keeps attempting after temporary clipboard lock and wakes immediately on focus',async()=>{
 const c=clock();let reads=0,raw='',focused=true,active=true;const reports=[],accepted=[];
 const watcher=createOrderClipboardWatcher({read:async()=>{if(++reads<=6)throw Error('clipboard locked');return raw;},active:()=>active,focused:()=>focused,accept:order=>accepted.push(order),report:(...args)=>reports.push(args),retryReadErrors:Infinity,...c});
 watcher.start();await c.advance(0);
 for(let i=0;i<5;i++)await c.advance(5000);
 assert.equal(reads,6);assert.deepEqual(reports.at(-1),['waiting',5000,'read-error']);
 focused=false;await c.advance(1000);assert.equal(reads,6);
 raw=printedInvoice().replace('Замовлення покупця № 3286','Прибуткова накладна № 910');focused=true;watcher.wake();await c.advance(0);
 assert.equal(reads,7);assert.equal(accepted[0].number,'910');assert.equal(accepted[0].client,'Тестовий постачальник');
 watcher.wake();await c.advance(5000);assert.equal(reads,7,'does not read again after successful import');
});
test('native focus wake respects manual edits and never overlaps reads',async()=>{
 const c=clock();let reads=0,resolve,active=true;
 const watcher=createOrderClipboardWatcher({read:()=>{reads++;return new Promise(r=>resolve=r);},active:()=>active,focused:()=>true,accept:()=>assert.fail('must not accept'),report:()=>{},retryReadErrors:Infinity,...c});
 watcher.start();watcher.wake();watcher.wake();assert.equal(reads,1);
 active=false;watcher.stop();resolve(invoice());await c.advance(0);watcher.wake();assert.equal(reads,1);
});

// Another real 1C clipboard layout: rows are flattened rather than tab-separated.
// Supplier/client details are replaced with synthetic test data.
function flatInvoice(){
 return [
  'Замовлення\u00a0покупця\u00a0№\u00a03289\u00a0від\u00a007\u00a0грудня\u00a02026\u00a0р.',
  'Постачальник:', 'Тестова фірма','п/р у банку "ТЕСТ",','Тестова адреса',
  'Покупець:', 'Тестовий клієнт ФОП ("ТехноМир" м.Одеса)', 'Тел.: 000 000 00 00',
  '№','Артикул','Товар','Місце\u00a0зберігання','Кількість','Ціна','Сума','без\u00a0знижки','Знижка','Сума',
  '1','35987-050','Кільця поршневі +0.50mm (к-кт на мотор) Toyota Fortuner, Hilux, Land Cruiser 1KD','1','компл','2\u00a0080,00','2\u00a0080,00','416,00','1\u00a0664,00',
  '2','Доставка товара','1','Послуга','100,00','100,00','100,00',
  'Разом:','2\u00a0180,00','416,00','1\u00a0764,00',
  'Всього найменувань 2, на суму 1 764,00 грн.','Виконавець','Замовник'
 ].join('\n');
}
test('flat 1C order with standalone client and delivery service imports only the actual stock item',()=>{
 const raw=flatInvoice();
 const parsed={number:'3289',client:'Тестовий клієнт ФОП ("ТехноМир" м.Одеса)',articles:[{article:'35987-050 Кільця поршневі +0.50mm (к-кт на мотор) Toyota Fortuner, Hilux, Land Cruiser 1KD',quantity:1}]};
 assert.deepEqual(parseTrustedOrderClipboard(raw),parsed);
 assert.deepEqual(parseTrustedOrderClipboard(raw.replace('\n1\nкомпл','\n1,00\nкомпл')),parsed);
 assert.deepEqual(parseTrustedOrderClipboard(raw.replace('\n1\nкомпл','\n1 компл')),parsed);
 assert.deepEqual(parseTrustedOrderClipboard(raw.replace(/\n/g,'\r\n')),parsed);
 assert.deepEqual(parseTrustedOrderClipboard(raw.split('\n').map(x=>'\t'+x+'\t').join('\n')),parsed);
 for(const malformed of [
  raw.replace('\n35987-050\n','\nнет артикула\n'),
  raw.replace('\n1\nкомпл','\n0\nкомпл'),
  raw.replace('\n1\nкомпл','\n1.5\nкомпл'),
  raw.replace('\n1\nкомпл','\nкомпл'),
  raw.replace('\n1\nкомпл','\n1'),
  raw.replace('\n2\nДоставка товара','\n3\nДоставка товара'),
  raw.replace('Всього найменувань 2','Всього найменувань 3'),
  raw.split('\nРазом:')[0]
 ])assert.equal(parseTrustedOrderClipboard(malformed),null);
});
test('tab-separated invoice with explicit service units skips services without dropping other goods',()=>{
 const raw='Замовлення покупця № 3289\nПокупець:\tТестовий клієнт\n№\tАртикул\tТовар\tКількість\t\tЦіна\tСума\n1\t35987-050\tКільця\t1\tкомпл\t2080,00\t2080,00\n2\t\tДоставка товара\t1\tПослуга\t100,00\t100,00\n3\t712121610\tПідшипник\t2\tшт\t165,30\t330,60\nРазом:\t\t\t\t\t\t2510,60';
 const parsed={number:'3289',client:'Тестовий клієнт',articles:[{article:'35987-050 Кільця',quantity:1},{article:'712121610 Підшипник',quantity:2}]};
 assert.deepEqual(parseTrustedOrderClipboard(raw),parsed);
 assert.deepEqual(parseTrustedOrderClipboard(raw.replace('1\tПослуга','1 Послуга\t')),parsed);
 assert.equal(parseTrustedOrderClipboard(raw.replace('1\tПослуга','1\tшт')),null,'an unknown row without an article cannot be silently dropped');
});
test('polling recognizes flattened clipboard with paid delivery as soon as it is copied',async()=>{
 const h=harness();h.watcher.start();await h.c.advance(0);h.setClipboard(flatInvoice());await h.c.advance(5000);
 assert.equal(h.accepted[0].number,'3289');assert.equal(h.accepted[0].articles.length,1);
});

test('import diagnostics identify missing heading, client, columns and invalid quantity without accepting incomplete documents',()=>{
 const cases=[
  ['random','heading'],['','empty'],[invoice().replace('Покупець','Менеджер'),'client'],
  [invoice().replace('Артикул','Название'),'columns'],[invoice('| APBM2802 | Крыло | ? |'),'quantity'],
  [invoice('| описание | Крыло | 1 |'),'article']
 ];
 for(const [raw,expectedCode] of cases){
  let code;assert.equal(parseTrustedOrderClipboard(raw,value=>{code=value;}),null);
  assert.equal(code,expectedCode);
 }
 let code;assert.deepEqual(parseTrustedOrderClipboard(invoice(),value=>{code=value;}),expected);assert.equal(code,undefined);
});
test('clipboard watcher reports diagnostic code and clears it on valid input',async()=>{
 const c=clock(),issues=[];let raw='unrelated';
 const watcher=createOrderClipboardWatcher({read:async()=>raw,active:()=>true,focused:()=>true,accept:()=>true,report:()=>{},onImportIssue:code=>issues.push(code),...c});
 watcher.start();await c.advance(0);assert.deepEqual(issues,['heading']);
 raw=invoice();await c.advance(5000);assert.deepEqual(issues,['heading','']);
});


test('only meaningful new order data should be retained as a local draft',()=>{
 const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const context=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function hasNewOrderDraftData('),source.indexOf('function persistOrderFormDraft(')),context);
 const hasData=context.hasNewOrderDraftData;
 const empty={fields:{orderNumber:{value:' '},clientName:{value:''},startStatus:{value:'Создан'}},articles:[{article:'',quantity:'1'},{article:' ',quantity:'1'}],baseline:'old order'};
 assert.equal(hasData(empty),false);
 assert.equal(hasData({...empty,articles:[]}),false);
 for(const [id,value] of [['orderNumber','123'],['clientName','Клиент'],['deliveryType','city'],['orderPaymentType','unknown'],['orderDeliveryAddress','Адрес'],['orderMainComment','Комментарий'],['startStatus','Собран']]){
  assert.equal(hasData({...empty,fields:{...empty.fields,[id]:{value}}}),true,id);
 }
 assert.equal(hasData({...empty,articles:[{article:'APBM2802',quantity:'1'}]}),true);
 assert.equal(hasData({...empty,articles:[{article:'',quantity:'2'}]}),true);
});

test('normal delivery and payment choices do not show a warning, but final validation still does',()=>{
 const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const wizard=source.slice(source.indexOf('function wireNewOrderWizard('),source.indexOf('/* ===== Справочники клиентов'));
 assert.doesNotMatch(wizard,/showNewOrderIssue\('Не выбран способ (?:доставки|оплаты)'/);
 assert.match(wizard,/else if\(step>=2\)\{[\s\S]*?showNewOrderIssue\(\);/);
 assert.match(wizard,/step===2\?!\$\('deliveryType'\)\.value:step===3\?!isOrderPaymentType/);
 const save=source.slice(source.indexOf('async function saveOrder(){'),source.indexOf('function appendClipboardImages('));
 assert.match(save,/stop\('Не выбран способ доставки'/);
 assert.match(save,/issue\('Не выбран способ оплаты'/);
});

test('1C keeps parenthesized variants inside part codes',()=>{
 for(const code of ['PART07227(K)GA','PART04383(K)BA']){
   const row=invoice(`| ${code} | Деталь | 1 |`);
   assert.deepEqual(parseTrustedOrderClipboard(row).articles,[{article:code+' Деталь',quantity:1}]);
 }
 for(const code of ['PART1()GA','PART1(KGA','PART1K)GA','PART1((K))GA','PART1( )GA']){
   assert.equal(parseTrustedOrderClipboard(invoice(`| ${code} | Деталь | 1 |`)),null);
 }
});

test('desktop and Android entry page launches the same app module it preloads',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const preload=html.match(/<link\b[^>]*rel="modulepreload"[^>]*href="(?:\.\/)?(app\.js\?v=[^"]+)"/)?.[1];
 const entry=html.match(/<script\b[^>]*src="(?:\.\/)?(app\.js\?v=[^"]+)"/)?.[1];
 assert.ok(entry);
 assert.equal(entry,preload);
});
