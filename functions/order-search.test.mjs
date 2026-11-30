import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesOrderFields, matchesSearch, orderDataText, eventSearchText} from '../order-search.mjs';
import {sortOrderRows} from '../orders-window.mjs';

test('delivery, payment and inclusive dates intersect, including legacy and transferred orders', () => {
  const date = '2026-11-30', order = {status:'Перенесен', createdAt:date, deliveryType:'post', paymentType:'cashless'};
  const filters = {delivery:'post',payment:'cashless',dateFrom:date,dateTo:date};
  const matches = (o,f) => matchesOrderFields(o,f,x=>x.updatedAt,x=>x);
  assert.ok(matches(order,filters));
  for(const change of [{delivery:'pickup'},{payment:'unknown'},{dateField:'shippedAt'},{dateTo:'2026-11-29'}])
    assert.equal(matches(order,{...filters,...change}),false);
  assert.ok(matches({}, {delivery:'city',payment:'unknown'}));
});

test('nested return records, articles, decisions, replies and staff names are searchable across words', () => {
  const order = {number:'105',returns:[{items:[{article:'AMP-018'}],reason:'Скол'}]};
  const event = {title:'Добавлен дефект',author:'Артём',entry:{decisionText:'Клиент согласовал',replyToText:'Позвонили',photos:['hidden-token']}};
  const text = orderDataText(order,String)+' '+eventSearchText(event,()=> '');
  assert.ok(matchesSearch(text,'согласовал 105 Артем AMP-01 позвонили фото'));
  assert.equal(matchesSearch(text,'hidden-token'),false);
});

test('a search can include Kamyanske orders while keeping the default list unchanged', () => {
  const o={status:'Камянское',createdAt:'2026-11-30'};
  const opts={activeFilter:'all',orderDisplayDate:x=>x.createdAt,localDateKey:x=>x,asDate:x=>new Date(x)};
  assert.deepEqual(sortOrderRows([o],opts),[]);
  assert.deepEqual(sortOrderRows([o],{...opts,includeKamyanske:true}),[o]);
});
