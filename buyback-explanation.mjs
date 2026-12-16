const sku = value => String(value || '').normalize('NFKC').toLocaleUpperCase('ru').replace(/[^\p{L}\p{N}]/gu, '');
// Build once per inventory snapshot, including lots hidden by the current filter.
export function indexBuybackQuantities(inventory) {
  const totals = new Map();
  for (const row of inventory) {
    const key = sku(row.article);
    let counts = totals.get(key);
    if (!counts) {
      counts = {sold: 0, available: 0, stocked: 0};
      totals.set(key, counts);
    }
    const qty = Math.max(0, Number(row.quantity) || 0);
    if (row.status === 'sold') counts.sold += qty;
    else if (row.status === 'active' || row.status === 'expired') counts.available += qty;
    else if (row.status === 'stocked') counts.stocked += qty;
  }
  return totals;
}
export function explainBuybackItem(item, inventory = [], order) {
  const totals = Array.isArray(inventory) ? indexBuybackQuantities(inventory) : inventory;
  const counts = totals.get(sku(item.article)) || {sold: 0, available: 0, stocked: 0};
  const orderId = item.orderId || item.soldByOrderId || item.returnedFromOrderId || '';
  const orderNumber = order?.number || item.orderNumber || item.soldByOrderNumber || item.returnedFromOrderNumber || '';
  const active = ['active', 'expired'].includes(item.status);
  let title, detail, warning = false;
  if (item.status === 'sold') {
    title = 'Продажа записана';
    detail = item.soldByOrderId ? 'Продано по заказу № ' + (orderNumber || '—') + (item.soldAt ? ' · ' + item.soldAt : '') : 'Отмечено проданным вручную' + (item.soldAt ? ' · ' + item.soldAt : '');
  } else if ((active || item.status === 'stocked') && order && ['Отгружен кладовщиком', 'Клиент забрал самовывозом'].includes(order.status)) {
    title = 'Ожидает синхронизации продажи'; warning = true;
    detail = 'Заказ № ' + orderNumber + ' уже выдан. В этой карточке пока остаётся ' + item.quantity + ' шт. в работе.';
  } else if (item.status === 'stocked') {
    title = 'Принят на собственный склад';
    detail = 'Срок возврата закрыт'+(item.stockedAt?' '+item.stockedAt:'')+'. '+item.quantity+' шт. остаётся на складе и будет списано при продаже.';
  } else if (active) {
    title = item.returnedFromOrderId ? 'Возвращено в работу' : 'Продажа не записана — товар в сроках';
    detail = orderId ? (order ? 'Заказ № ' + orderNumber + ': ' + order.status : order === null ? 'Связанный заказ удалён или недоступен.' : 'Загружаем состояние связанного заказа…') : 'К заказу не привязан. Таймер учитывает только количество этой карточки: ' + item.quantity + ' шт.';
  } else {
    title = ({returned: 'Возвращено поставщику', cancelled: 'Карточка отменена', shipped: 'Отгружено просроченным'})[item.status] || 'Срок остановлен';
    detail = 'Эта карточка не входит в количество товара в работе.';
  }
  return {title, detail, warning, orderId, orderNumber, ...counts};
}
