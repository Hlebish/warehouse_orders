import { buildOrderHistory, assemblyProgress, orderHistoryMillis } from './order-history.mjs?v=2026.12.05.comment-counts';
import { articleHistoryKey } from './warehouse-map-panel.mjs?v=2026.12.05.pick-route';

const list = value => Array.isArray(value) ? value : [];
const same = (article, key) => !!key && articleHistoryKey(article) === key;
const units = (items, key) => list(items).reduce((sum, item) => sum + (same(item?.article, key) ? Math.max(0, Number(item.quantity) || 0) : 0), 0);

// Edits already record both compositions, including positions no longer in the order.
function parseLines(text) {
  return String(text || '').split(', ').flatMap(part => {
    const match = /^(.+?)\s+×\s+(\d+(?:\.\d+)?)$/.exec(part.trim());
    return match ? [{article: match[1], quantity: Number(match[2])}] : [];
  });
}
function composition(entry) {
  const match = /^Состав заказа измен[её]н:\s*(.*?)\s*→\s*(.*)$/iu.exec(entry?.text || '');
  return match ? {before: parseLines(match[1]), after: parseLines(match[2])} : null;
}
function legacyReturn(entry) {
  const match = /^Оформлен возврат:\s*(.*)$/iu.exec(entry?.text || '');
  return match ? parseLines(match[1].split(' · ')[0]) : [];
}
export function movementMatches(order, key) {
  return !!key && (list(order.articles).some(x => same(x.article, key))
    || list(order.returns).some(r => list(r.items).some(x => same(x.article, key)))
    || list(order.entries).some(e => {
      const edit = composition(e);
      return same(e.article, key) || (edit && [...edit.before, ...edit.after].some(x => same(x.article, key)))
        || legacyReturn(e).some(x => same(x.article, key));
    }));
}

export function buildArticleMovement(orders, article, {staffDirectory} = {}) {
  const key = articleHistoryKey(article);
  const matches = [], events = [];
  for (const order of orders) {
    if (!movementMatches(order, key)) continue;
    const lines = list(order.articles), progress = assemblyProgress(order);
    const quantity = progress.lines.reduce((sum, line) => sum + (line.state !== 'removed' && same(lines[line.index]?.article, key) ? line.quantity : 0), 0);
    const returned = list(order.returns).reduce((sum, r) => sum + (r.status !== 'cancelled' && !r.cancelledAt ? units(r.items, key) : 0), 0);
    const summary = {id: order.id, number: order.number, client: order.client, status: order.status || 'Не указан', quantity, returned, compositionKnown: Array.isArray(order.articles), archived: order.archived === true};
    matches.push(summary);
    const history = buildOrderHistory(order, {staffDirectory});
    for (const event of history) {
      const entry = event.entry, edit = composition(entry), explicitArticle = event.article || entry?.article;
      let title = event.title, text = event.text, scope = 'order', count = null, kind = event.kind;
      if (event.returnRecord || ['return','return-cancelled'].includes(kind)) {
        const items = event.returnRecord?.items || legacyReturn(entry);
        count = units(items, key);
        if (!count) continue;
        scope = 'article';
        text = event.returnRecord?.reason || '';
      } else if (edit) {
        const before = units(edit.before, key), after = units(edit.after, key);
        if (!before && !after) continue;
        count = after - before;
        title = count > 0 ? (before ? 'Количество увеличено' : 'Артикул добавлен в заказ') : count < 0 ? (after ? 'Количество уменьшено' : 'Артикул удалён из заказа') : 'Состав заказа изменён';
        text = before + ' → ' + after + ' шт.';
        kind = 'edited';
        scope = 'article';
      } else if (explicitArticle) {
        if (!same(explicitArticle, key)) continue;
        scope = 'article';
        if (entry?.kind === 'system' && /снята отметка сборки/i.test(text)) { kind = 'assembly-started'; title = 'Снята отметка сборки позиции'; }
        else if (entry?.kind === 'system' && /:\s*собран\.?$/i.test(text)) { kind = 'assembled'; title = 'Позиция собрана'; }
        if (kind === 'defect' && entry?.decision) text = [text, 'Решение: ' + entry.decision].filter(Boolean).join(' · ');
      } else if (kind === 'defect' || kind === 'defect-decision') {
        // Unattributed defects cannot be asserted to belong to this article.
        continue;
      }
      events.push({...summary, eventId: event.id, kind, title, text, scope, count, author: event.author, createdAt: event.createdAt});
    }
    if (order.archived) events.push({...summary, eventId:'deleted', kind:'deleted', title:'Заказ удалён', text:'', scope:'order', count:null, author:order.deletedByName || 'Автор не указан', createdAt:order.deletedAt});
  }
  events.sort((a,b) => orderHistoryMillis(b.createdAt) - orderHistoryMillis(a.createdAt) || String(b.number).localeCompare(String(a.number),'ru',{numeric:true}));
  return {orders: matches, events};
}

export function movementCategory(kind) {
  if (['created','edited','updated','deleted'].includes(kind)) return 'composition';
  if (['assembly-started','assembly-finished','assembled'].includes(kind)) return 'assembly';
  if (['shipped','pickup','shipment-recorded'].includes(kind)) return 'shipment';
  if (['return','return-cancelled'].includes(kind)) return 'return';
  if (['defect','defect-decision'].includes(kind)) return 'defect';
  if (['comment','question','viewed','photos'].includes(kind)) return 'communication';
  return 'status';
}
