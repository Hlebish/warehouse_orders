import test from 'node:test';
import assert from 'node:assert/strict';
import { buildArticleMovement, movementMatches, movementCategory } from '../article-movement.mjs';
const time = n => '2026-12-0'+n+'T10:00:00Z';
const a = 'APBM2802', b = 'APBM2802A';
const order = extra => ({id:'order-1',number:'123',client:'Тест',status:'Собран',createdAt:time(1),articles:[{article:a+' Крыло',quantity:2},{article:b,quantity:3}],entries:[],...extra});
test('article matching preserves suffix, ignores descriptions and aggregates duplicate positions',()=>{
 const orders=[order({}),order({id:'other',articles:[{article:b,quantity:7}]}),order({id:'duplicate',articles:[{article:a,quantity:1},{article:a,quantity:2}]})];
 assert.deepEqual(buildArticleMovement(orders,a).orders.map(o=>[o.id,o.quantity]),[['order-1',2],['duplicate',3]]);
 assert.equal(movementMatches(orders[1],a),false);
});
test('removed articles remain searchable from order composition history and quantities are historical',()=>{
 const o=order({articles:[{article:b,quantity:1}],entries:[{id:'edit',kind:'system',text:'Состав заказа изменён: '+a+' Крыло × 2, '+b+' × 1 → '+b+' × 1',createdAt:time(2),authorName:'Глеб'}]});
 const m=buildArticleMovement([o],a);
 assert.equal(m.orders[0].quantity,0);
 assert.equal(m.events[0].title,'Артикул удалён из заказа');
 assert.equal(m.events[0].count,-2);
 assert.equal(m.events[0].scope,'article');
 assert.equal(m.events[0].author,'Глеб');
});
test('return and cancellation only include exact items and are not duplicated',()=>{
 const r={id:'r',createdAt:time(3),cancelledAt:time(4),status:'cancelled',items:[{article:a,quantity:1},{article:b,quantity:8}],reason:'Повреждение'};
 const e={id:'return_r',kind:'return',createdAt:time(3),text:'Оформлен возврат: '+a+' × 1, '+b+' × 8'};
 const m=buildArticleMovement([order({returns:[r,{id:'other',createdAt:time(5),items:[{article:b,quantity:2}]}],entries:[e]})],a);
 assert.equal(m.orders[0].returned,0);
 assert.deepEqual(m.events.filter(e=>movementCategory(e.kind)==='return').map(e=>[e.kind,e.count]),[['return-cancelled',1],['return',1]]);
});
test('article operations exclude other articles; order-level milestones remain labelled',()=>{
 const e=[{id:'c',kind:'system',article:a,text:'Артикул '+a+': собран.',createdAt:time(2)},{id:'other',kind:'defect',article:b,createdAt:time(3)},{id:'d',kind:'defect',article:a,createdAt:time(4),decision:'Подтверждён',decidedAt:time(5)},{id:'comment',kind:'comment',text:'Комментарий',createdAt:time(5)}];
 const m=buildArticleMovement([order({entries:e,shippedAt:time(6),status:'Отгружен кладовщиком'})],a);
 assert.equal(m.events.some(e=>e.eventId==='other'),false);
 assert.ok(m.events.some(e=>e.title==='Позиция собрана'&&e.scope==='article'));
 assert.ok(m.events.some(e=>e.kind==='defect-decision'&&e.scope==='article'));
 assert.ok(m.events.some(e=>e.kind==='shipped'&&e.scope==='order'));
 assert.ok(m.events.some(e=>e.kind==='comment'&&e.scope==='order'));
});
test('archived order is marked deleted and old missing composition is not treated as zero recorded stock',()=>{
 const m=buildArticleMovement([order({archived:true,articles:undefined,deletedAt:time(6),entries:[{kind:'defect',article:a,createdAt:time(2)}]})],a);
 assert.equal(m.events[0].kind,'deleted');
 assert.equal(m.orders[0].compositionKnown,false);
 assert.equal(m.orders[0].archived,true);
});
