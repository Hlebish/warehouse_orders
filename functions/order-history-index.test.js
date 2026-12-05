const test=require('node:test');
const assert=require('node:assert/strict');
const {articleKey,normalize,matches,searchableText,gramsFor,makeIndex}=require('./order-history-index');

test('article defect keys match browser normalization and preserve suffixes',async()=>{
  const {articleHistoryKey}=await import('../warehouse-map-panel.mjs');
  for(const value of ['APBM2802 Крыло','APBM2802A Крыло заднее','AP BM 2802','KH8118 900 Бампер передній','AP-HO-1234-A','АВ 123',''])assert.equal(articleKey(value),articleHistoryKey(value));
  assert.notEqual(articleKey('APBM2802'),articleKey('APBM2802A'));
});

test('one order covers all fields, articles, historical comments, decisions and exact defect keys',()=>{
  const order={number:'ЗК-123',client:'Тестовий клієнт',deliveryType:'post',paymentType:'on_delivery',articles:[{article:'APBM2802 Крыло'}]};
  const entries=[{kind:'comment',text:'Позвонить Сергею',authorName:'Глеб'},{kind:'defect',article:'APBM2802A Крыло',decisionText:'Заменить деталь',photos:['secret-url']}];
  const data=makeIndex(order,entries);
  assert.equal(data.overflow,false);
  for(const query of ['2802 тестовий','позвонить глеб','заменить деталь','доставка почтой','по факту','дефект','фото','зк-123']){
    assert.ok(matches(data.text,query),query);
    for(const word of normalize(query).split(/\s+/))assert.ok(data.grams.includes(Array.from(word).slice(0,3).join('')),query);
  }
  assert.deepEqual(data.defectKeys,['APBM2802A']);
  assert.ok(!data.text.includes('secret-url'));
});

test('large records are marked for exceptional verification rather than silently truncated',()=>{
  const order={mainComment:'x'.repeat(180001)};
  assert.equal(makeIndex(order,[]).overflow,true);
  assert.ok(matches(searchableText(order,[]),'xxxxx'));
  assert.equal(gramsFor('alphabet',2),null);
});

test('substring grams represent Unicode code points and case/yo normalization',()=>{
  const text=normalize('Ёлка ABC-123 🧊');
  const grams=gramsFor(text);
  for(const query of ['ел','bc-','123','🧊'])assert.ok(grams.includes(query));
});

test('negative defect lookup only queries index and does not read any orders or entries',async()=>{
  const calls=[];
  const query={select(){return this;},async get(){return {docs:[]};}};
  const db={
    doc:()=>({get:async()=>({data:()=>({ready:true})})}),
    collection(name){
      if(name==='orders')return {doc(){assert.fail('must not read order');}};
      return {where(...args){calls.push(args);return query;}};
    },
    getAll(){assert.fail('must not load orders when no hit');}
  };
  const result=await require('./order-history-index').createHistoryIndex(db,{}).search({mode:'defects',article:'APBM2802'});
  assert.deepEqual(result,{ready:true,rows:[]});
  assert.deepEqual(calls,[['defectKeys','array-contains','APBM2802'],['overflow','==',true]]);
});

test('incomplete backfill never returns a misleading successful empty result',async()=>{
  const db={doc:()=>({get:async()=>({data:()=>({ready:false,indexedOrders:60})})}),collection:()=>({where(){assert.fail('not ready');}})};
  const result=await require('./order-history-index').createHistoryIndex(db,{}).search({query:'крыло'});
  assert.deepEqual(result,{ready:false,indexedOrders:60,rows:[]});
});
