// UI-side mirror of the order status rules in firestore.rules.
// Firestore rules remain authoritative; this prevents invalid actions from
// producing confusing permission errors in the interface.
export const ORDER_STATUSES = Object.freeze([
  'Создан', 'Камянское', 'Собран', 'Отгружен кладовщиком','Отгружен менеджером', 'Под вопросом', 'Дефект',
  'Ожидает оплаты', 'На согласовании', 'Одобрен на отгрузку клиенту',
  'Ожидает самовывоза', 'Клиент забрал самовывозом', 'Самовывоз', 'Перенесен', 'Отменён', 'Возврат'
]);

const SHIPMENT_LOCKED_STATUSES = new Set(['Отгружен кладовщиком','Отгружен менеджером', 'Клиент забрал самовывозом']);
const MANAGER_STATUSES = new Set([
  'Отгружен менеджером',
  'Создан', 'Под вопросом', 'Дефект', 'Ожидает оплаты', 'На согласовании',
  'Одобрен на отгрузку клиенту', 'Ожидает самовывоза', 'Перенесен', 'Отменён'
]);
const WAREHOUSE_STATUSES = new Set([
  'Создан', 'Камянское', 'Собран', 'Отгружен кладовщиком', 'Под вопросом', 'Дефект',
  'Ожидает самовывоза', 'Клиент забрал самовывозом'
]);

export function canTransitionOrderStatus({ role, isAdmin = false, currentStatus, nextStatus }) {
  if (!ORDER_STATUSES.includes(nextStatus)) return false;
  if (currentStatus === nextStatus) return false;
  if (SHIPMENT_LOCKED_STATUSES.has(currentStatus) && !isAdmin) return false;
  if (nextStatus === 'Отгружен менеджером' && ['Отменён','Возврат','Отгружен кладовщиком','Отгружен менеджером','Клиент забрал самовывозом'].includes(currentStatus)) return false;
  if (isAdmin) return true;
  if (['manager', 'chief_accountant', 'accountant'].includes(role)) return MANAGER_STATUSES.has(nextStatus);
  if (role === 'warehouse') return WAREHOUSE_STATUSES.has(nextStatus);
  return false;
}

// A confirmed defect satisfies the assembly check for that position.
export function areOrderArticlesReady(articles, entries = []) {
  const defects = entries.filter(entry => entry.kind === 'defect');
  const matching = (entry, line, index) => Number.isInteger(entry.articleIndex)
    ? entry.articleIndex === index : entry.article === line.article;
  const active = articles.map((line, index) => ({ line, index }))
    .filter(({ line, index }) => !defects.some(entry => entry.decision === 'Удалена из заказа' && matching(entry, line, index)));
  return active.length > 0 && active.every(({ line, index }) => line.collected === true
    || defects.some(entry => entry.decision === 'Подтверждён' && matching(entry, line, index)));
}

export function statusAfterDefectDecision(order) {
  const defects = (order.entries || []).filter(entry => entry.kind === 'defect');
  if (defects.some(entry => !entry.decision)) return 'Дефект';
  if (!areOrderArticlesReady(order.articles || [], defects)) return 'Создан';
  return defects.some(entry => entry.decision === 'Подтверждён')
    ? 'Собран' : 'Одобрен на отгрузку клиенту';
}
