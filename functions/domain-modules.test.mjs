import test from 'node:test';
import {suggestParts} from '../part-suggestions.mjs';
import assert from 'node:assert/strict';
import { canTransitionOrderStatus, statusAfterDefectDecision } from '../order-workflow.mjs';
import { normalizeNotificationSettings, groupNotifications } from '../notification-settings.mjs';
import { searchClients, searchProducts } from '../client-directory.mjs';
import { shipmentItemsForDate, shipmentOrderDateKey } from '../warehouse-operations.mjs';
import { driverOrdersForDate, driverSheetHtml, isOrderPaymentType, orderPaymentLabel } from '../order-delivery.mjs';

test('manager group can use manager transitions and cannot claim warehouse shipment or edit shipped orders', () => {
  const actor = { role: 'chief_accountant', currentStatus: 'Создан' };
  assert.equal(canTransitionOrderStatus({ ...actor, nextStatus: 'На согласовании' }), true);
  assert.equal(canTransitionOrderStatus({ ...actor, nextStatus: 'Отгружен кладовщиком' }), false);
  assert.equal(canTransitionOrderStatus({ ...actor, nextStatus: 'Клиент забрал самовывозом' }), false);
  assert.equal(canTransitionOrderStatus({ ...actor, currentStatus: 'Отгружен кладовщиком', nextStatus: 'Создан' }), false);
});

test('manager shipment is final for staff and included in the daily list', () => {
  const status = 'Отгружен менеджером';
  for (const role of ['manager','accountant','chief_accountant','warehouse']) {
    assert.equal(canTransitionOrderStatus({ role, currentStatus: 'Собран', nextStatus: status }), role !== 'warehouse');
    assert.equal(canTransitionOrderStatus({ role, currentStatus: status, nextStatus: 'Создан' }), false);
  }
  const order = { status, shippedAt: '2026-12-17', articles: [{article:'A1',quantity:2}] };
  assert.equal(shipmentItemsForDate([order],order.shippedAt,'',x=>x,()=>'',x=>x).length,1);
});

test('warehouse can use warehouse transitions but cannot set manager-only states', () => {
  const actor = { role: 'warehouse', currentStatus: 'Создан' };
  assert.equal(canTransitionOrderStatus({ ...actor, nextStatus: 'Собран' }), true);
  assert.equal(canTransitionOrderStatus({ ...actor, nextStatus: 'Дефект' }), true);
  assert.equal(canTransitionOrderStatus({ ...actor, nextStatus: 'Камянское' }), true);
  assert.equal(canTransitionOrderStatus({ ...actor, nextStatus: 'Отгружен кладовщиком' }), true);
  assert.equal(canTransitionOrderStatus({ ...actor, nextStatus: 'На согласовании' }), false);
  assert.equal(canTransitionOrderStatus({ ...actor, nextStatus: 'Клиент забрал самовывозом' }), true);
  assert.equal(canTransitionOrderStatus({ ...actor, nextStatus: 'not-a-status' }), false);
});

test('directors and administrators can repair locked orders', () => {
  assert.equal(canTransitionOrderStatus({
    role: 'director', isAdmin: true, currentStatus: 'Отгружен кладовщиком', nextStatus: 'Создан'
  }), true);
});

test('unsupported roles cannot change status', () => {
  assert.equal(canTransitionOrderStatus({
    role: 'viewer', currentStatus: 'Создан', nextStatus: 'Под вопросом'
  }), false);
});

test('same-status requests are treated as no-op', () => {
  assert.equal(canTransitionOrderStatus({
    role: 'warehouse', currentStatus: 'Создан', nextStatus: 'Создан'
  }), false);
});

test('notification preferences preserve legacy order-wide settings', () => {
  const settings = normalizeNotificationSettings({ orders: false, chat: true, comments: true });
  assert.equal(settings.assembly, false);
  assert.equal(settings.defects, false);
  assert.equal(settings.comments, true);
  assert.equal(settings.chat, true);
  assert.equal(settings.likes, true);
});

test('notifications group by order, category, target, and local day', () => {
  const toDateKey = value => String(value || '').slice(0, 10);
  const notices = [
    { id: 'new', orderId: 'o1', target: 'site', category: 'status', title: 'Статус изменён', createdAt: '2026-11-02T12:00:00Z', read: false },
    { id: 'old', orderId: 'o1', target: 'site', category: 'status', title: 'Статус обновлён', createdAt: '2026-11-02T10:00:00Z', read: true },
    { id: 'other-order', orderId: 'o2', target: 'site', category: 'status', title: 'Статус изменён', createdAt: '2026-11-02T11:00:00Z', read: false },
    { id: 'chat', target: 'chat', category: 'chat', title: 'Новое сообщение', createdAt: '2026-11-02T11:00:00Z', read: false },
    { id: 'next-day', orderId: 'o1', target: 'site', category: 'status', title: 'Статус обновлён', createdAt: '2026-11-03T09:00:00Z', read: false }
  ];
  const groups = groupNotifications(notices, { toDateKey });
  assert.equal(groups.length, 4);
  const groupedOrder = groups.find(group => group.entries.some(notice => notice.id === 'old'));
  assert.equal(groupedOrder.entries.length, 2);
  assert.equal(groupedOrder.latest.id, 'new');
  assert.equal(groupedOrder.unreadCount, 1);
  assert.equal(groupNotifications(notices, { category: 'status', unreadOnly: true, toDateKey }).length, 3);
});

test('client and product search modules normalize and rank matches', () => {
  const clients = [{ name: 'АМП Киев', phone: '+380 67 100' }, { name: 'Другой', phone: '123' }];
  assert.deepEqual(searchClients(clients, 'КИЕВ').map(client => client.name), ['АМП Киев']);
  assert.deepEqual(searchClients(clients, '').length, 0);

  const products = [
    { a: 'APHD43070', o: '', n: 'Long part' },
    { a: 'APHD4307', o: '4307,HONDA4307', n: 'Hood' },
    { a: 'OTHER', o: '', n: 'APHD4307 compatible' }
  ];
  assert.deepEqual(searchProducts(products, 'APHD4307').map(product => product.a), ['APHD4307', 'APHD43070', 'OTHER']);
});

test('shipment list aggregation excludes removed defect lines and uses shipment dates', () => {
  const toDateKey = value => String(value || '').slice(0, 10);
  const orders = [{
    number: 'A-1', status: 'Отгружен кладовщиком', shippedAt: '2026-11-02T09:00:00Z',
    articles: [{ article: 'APHD4307', quantity: 2 }, { article: 'APBM1203', quantity: 1 }],
    entries: [{ kind: 'defect', decision: 'Удалена из заказа', articleIndex: 1, article: 'APBM1203' }]
  }];
  const normalize = lines => lines;
  const category = article => article.startsWith('APHD') ? 'body' : 'other';
  assert.equal(shipmentOrderDateKey(orders[0], toDateKey), '2026-11-02');
  assert.deepEqual(shipmentItemsForDate(orders, '2026-11-02', '', normalize, category, toDateKey), [
    { article: 'APHD4307', quantity: 2, type: 'body', orders: ['A-1'] }
  ]);
});

test('driver sheet includes the selected day’s orders excluding cancellations and pickup', () => {
  const today = '2026-11-19', yesterday = '2026-11-18';
  const date = value => String(value || '').slice(0, 10);
  const ready = { number: '10', status: 'Одобрен на отгрузку клиенту', deliveryType: 'kamyanske', createdAt: today };
  const shipped = { number: '2', status: 'Отгружен кладовщиком', deliveryType: 'city', createdAt: yesterday, shippedAt: today };
  const legacy = { number: '3', status: 'Отгружен кладовщиком', deliveryType: 'post', assembledAt: yesterday };
  const assembled = { number: '4', status: 'Собран', deliveryType: 'post', createdAt: today };
  const previous = { ...ready, number: '5', createdAt: yesterday, updatedAt: today };
  const pickup = { ...assembled, number: '6', deliveryType: 'pickup' };
  const pickedUp = { ...pickup, number: '7', status: 'Клиент забрал самовывозом', createdAt: yesterday, shippedAt: today };
  const cancelled = { ...assembled, number: '8', status: 'Отменён' };
  const cancelledAfterShipment = { ...shipped, number: '9', status: 'Отменен' };
  const legacyPickup = ['Самовывоз', 'Ожидает самовывоза', 'Клиент забрал самовывозом'].map(status => ({ status, createdAt: today }));
  const orders = [ready, shipped, legacy, assembled, previous, pickup, pickedUp, cancelled, cancelledAfterShipment, ...legacyPickup];
  assert.deepEqual(driverOrdersForDate(orders, today, today, date), [shipped, assembled, previous, ready]);
  assert.deepEqual(driverOrdersForDate(orders, yesterday, today, date), [legacy, previous]);
});

test('driver sheet carries older open deliveries into current and future days only', () => {
  const yesterday = '2026-11-19', today = '2026-11-20', tomorrow = '2026-11-21';
  const date = value => String(value || '').slice(0, 10);
  const open = { deliveryType: 'city', createdAt: '2026-11-18T22:30:00' };
  const carryovers = ['Создан', 'Собран', 'Ожидает оплаты', 'Одобрен на отгрузку клиенту', 'Камянское']
    .map((status, index) => ({ ...open, number: String(index + 1), status }));
  const shippedYesterday = { ...open, number: '6', status: 'Отгружен кладовщиком', shippedAt: yesterday };
  const shippedToday = { ...open, number: '7', status: 'Отгружен кладовщиком', shippedAt: today };
  const createdTomorrow = { ...carryovers[0], number: '8', createdAt: tomorrow };
  const excluded = [
    { ...carryovers[0], deliveryType: 'pickup' },
    { ...carryovers[0], createdAt: '' },
    ...['Ожидает самовывоза', 'Отменён', 'Возврат', 'Перенесен', 'Дефект'].map(status => ({ ...open, status }))
  ];
  const orders = [...carryovers, shippedYesterday, shippedToday, createdTomorrow, ...excluded];
  assert.deepEqual(driverOrdersForDate(orders, today, today, date), [...carryovers, shippedToday]);
  assert.deepEqual(driverOrdersForDate(orders, tomorrow, today, date), [...carryovers, createdTomorrow]);
  assert.deepEqual(driverOrdersForDate(orders, yesterday, today, date), [shippedYesterday]);
});

test('driver sheet prints the operational fields and uses explicit defaults for old orders', () => {
  const escape = value => String(value).replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const order = { number: '10', client: '<Компания>', deliveryType: 'city', deliveryAddress: 'Улица 12', paymentType: 'deferred', mainComment: 'Уточнить\nвход', entries: [{ text: 'Обычный комментарий' }] };
  const output = driverSheetHtml([order, { number: '20', client: 'Второй клиент' }, { number: '30', paymentType: 'cashless' }, { number: '40', paymentType: 'bank_transfer' }], '19 ноября', escape, false);
  for (const text of ['size:A4 portrait', '&lt;Компания&gt;', 'Улица 12', 'Отсрочка платежа', 'Уточнить\nвход', 'Неизвестно', 'Адрес не указан', 'Безналичные', 'На рахунок']) assert.ok(output.includes(text), text);
  assert.doesNotMatch(output, /Обычный комментарий|window\.print/);
  assert.equal(orderPaymentLabel(undefined), 'Неизвестно');
  assert.equal(isOrderPaymentType(''), false);
  assert.equal(isOrderPaymentType('unknown'), true);
});

test('direct conversations never merge with each other or public replies', () => {
  const notices = [
    { id: 'a', target: 'chat', category: 'replies', directChatThreadId: 'alice' },
    { id: 'b', target: 'chat', category: 'replies', directChatThreadId: 'bob' },
    { id: 'c', target: 'chat', category: 'replies', isMention: true },
    { id: 'd', target: 'chat', category: 'replies', directChatThreadId: 'alice' }
  ];
  const groups = groupNotifications(notices);
  assert.equal(groups.length, 3);
  assert.equal(groups.find(g => g.latest.id === 'a').entries.length, 2);
  assert.equal(groupNotifications(notices, { category: 'direct' }).length, 2);
  assert.equal(groupNotifications(notices, { search: 'личные' }).length, 2);
});

test('newest event is selected even when input arrives out of order', () => {
  const groups = groupNotifications([
    { id: 'old', orderId: 'o', createdAt: { seconds: 100 } },
    { id: 'new', orderId: 'o', createdAt: '2026-11-12T12:00:00Z' }
  ]);
  assert.equal(groups[0].latest.id, 'new');
});

test('urgent requests and mentions stay separate from ordinary messages', () => {
  const base = { target: 'chat', category: 'chat' };
  const groups = groupNotifications([
    { ...base, id: 'normal' },
    { ...base, id: 'mention', isMention: 'true' },
    { ...base, id: 'urgent-a', isUrgent: true },
    { ...base, id: 'urgent-b', isUrgent: true }
  ]);
  assert.equal(groups.length, 4);
  assert.equal(groups.find(g => g.latest.id === 'mention').section, 'attention');
});

test('resolving a defect completes assembly when remaining positions are collected', () => {
  const order={articles:[{article:'A',collected:true},{article:'B',collected:false}],entries:[{kind:'defect',articleIndex:1,decision:'Подтверждён'}]};
  assert.equal(statusAfterDefectDecision(order),'Собран');
  order.entries[0].decision='Удалена из заказа';
  assert.equal(statusAfterDefectDecision(order),'Собран');
  order.articles[0].collected=false;
  assert.equal(statusAfterDefectDecision(order),'Создан');
});

test('assembly requires a decision on every defect', () => {
  const order={articles:[{article:'A',collected:false},{article:'B',collected:false}],entries:[
    {kind:'defect',articleIndex:0,decision:'Подтверждён'},
    {kind:'defect',articleIndex:1}
  ]};
  assert.equal(statusAfterDefectDecision(order),'Дефект');
  order.entries[1].decision='Подтверждён';
  assert.equal(statusAfterDefectDecision(order),'Собран');
  order.entries[1].decision='Удалена из заказа';
  assert.equal(statusAfterDefectDecision(order),'Собран');
  order.entries.forEach(entry=>entry.decision='Удалена из заказа');
  assert.equal(statusAfterDefectDecision(order),'Создан');
});

test('defect decisions apply to one position even if article codes repeat', () => {
  const order={articles:[{article:'A',collected:false},{article:'A',collected:false}],entries:[{kind:'defect',articleIndex:0,decision:'Подтверждён'}]};
  assert.equal(statusAfterDefectDecision(order),'Создан');
  order.articles[1].collected=true;
  assert.equal(statusAfterDefectDecision(order),'Собран');
});

test('hidden clients do not reappear in autocomplete', () => {
  assert.deepEqual(searchClients([{name:'АМП',hiddenFromDirectory:true},{name:'АМП Киев'}],'АМП'),[{name:'АМП Киев'}]);
});


test('photo suggestions search all catalog rows and return the original article for a partial or mistyped code',()=>{
  const catalog=[...Array.from({length:520},(_,i)=>({a:'TEST-'+i})),
    {a:'APHD43070',n:'Капот правый'},
    {a:'AP HD-4307',n:'Капот левый',b:'Honda',m:'AMP',o:'OEM-123; 8P 444-00'}];
  const find=value=>suggestParts([catalog],value).map(item=>item.article);
  for(const value of ['aphd4307','  ap.hd-43 07 ','4307','hd43','АРНD4307','фзрв4307',
    '8p44400','OEM123','honda капот лев','лев amp']){
    assert.equal(find(value)[0],'AP HD-4307',value);
  }
  for(const value of ['APHD4037','APHD4308','APHD407','APHHD4307']){
    assert.ok(find(value).includes('AP HD-4307'),value);
  }
  assert.equal(find('APHD43070')[0],'APHD43070');
  assert.equal(find('TEST').length,8);
  for(const value of ['','- .','a','unknown'])assert.deepEqual(find(value),[]);
});

test('photo suggestions combine catalog, availability and photo-only articles without duplicate formatting',()=>{
  const sources=[[{a:'FP 12-34',n:'Бампер'}],[{code:'FP1234',name:'Бампер'},{code:'FP56',name:'Фара'}],[{code:'FP 78'}]];
  assert.deepEqual(suggestParts(sources,'fp').map(x=>x.article),['FP56','FP 78','FP 12-34']);
  assert.equal(suggestParts(sources,'фара')[0].article,'FP56');
  assert.equal(suggestParts([[{article:'OK-42',name:'Крыло'}]],'кр')[0].article,'OK-42');
  assert.equal(suggestParts([[{a:'AA-42',o:'BB42'},{a:'BB-42'}]],'bb42')[0].article,'BB-42');
});
