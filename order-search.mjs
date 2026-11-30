export function normalizeSearch(value) {
  return String(value ?? '').normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g, 'е').trim();
}

export function matchesSearch(text, query) {
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  return words.every(word => text.includes(word));
}

export function eventSearchText(event, formatDate) {
  const e = event.entry || {};
  return normalizeSearch([event.title, event.author, event.text, event.article, e.article, e.decision,
    e.decisionText, e.decidedByName, e.replyToAuthorName, e.replyToText, e.important && 'важно',
    e.photos?.length && 'фото', formatDate(event.createdAt), e.id, event.id
  ].filter(Boolean).join(' '));
}

// Search printable order data, including older nested return and article records.
// Media URLs can contain access tokens and add no searchable order information.
export function orderDataText(order, formatDate) {
  const values = [];
  function visit(value, key) {
    if (value == null || ['entries','photos','photoUrls'].includes(key)) return;
    if (/At$/.test(key)) {
      values.push(formatDate(value));
    } else if (typeof value === 'object') {
      for (const [name, item] of Object.entries(value)) visit(item, name);
    } else if (typeof value !== 'boolean') values.push(value);
  }
  visit(order, '');
  return normalizeSearch(values.join(' '));
}

export function matchesOrderFields(order, filters, displayDate, dateKey) {
  const {delivery, payment, dateFrom, dateTo, dateField} = filters;
  if (delivery && (order.deliveryType || 'city') !== delivery) return false;
  if (payment && (order.paymentType || 'unknown') !== payment) return false;
  if (!dateFrom && !dateTo) return true;
  const value = dateField ? order[dateField] : order.status === 'Перенесен' ? order.createdAt : displayDate(order);
  const day = dateKey(value);
  return Boolean(day) && (!dateFrom || day >= dateFrom) && (!dateTo || day <= dateTo);
}
