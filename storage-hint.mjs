// One active article per form. A late reply must not replace a newer address,
// even when the same code has been cleared and entered again.
export function createStorageHint(node, lookup) {
  let current = '', timer, revision = 0;
  return function showAddress(value) {
    const article = String(value || '').trim();
    if (current === article) return;
    current = article;
    const request = ++revision;
    clearTimeout(timer);
    node.hidden = !article;
    node.textContent = article ? 'Ищу адрес хранения…' : '';
    if (!article) return;

    const active = () => request === revision && node.isConnected && !node.closest('[hidden]');
    timer = setTimeout(async () => {
      if (!active()) return;
      let message;
      try {
        const addresses = await lookup([article]);
        message = addresses.get(article);
      } catch {
        // The camera and photo search remain available when the map is offline.
      }
      if (active()) node.textContent = message || '📍 Адрес временно недоступен';
    }, 300);
  };
}
