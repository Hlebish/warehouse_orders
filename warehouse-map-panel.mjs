export function mapArticleQuery(value) {
  const parts = String(value || '').normalize('NFKC').trim().split(/\s+/).filter(Boolean);
  const code = [];
  for (const part of parts) {
    if (code.length && !/\d/.test(part) && !/^[A-ZА-ЯІЇЄҐ]{1,4}$/u.test(part)) break;
    code.push(part);
  }
  return code.join(' ');
}
export function validMapCells(addresses = []) {
  return [...new Set((Array.isArray(addresses)?addresses:[]).map(v=>String(v||'').trim().toUpperCase()).filter(v=>/^S[1-5]-[A-HJK]-(?:[1-9]|10)$/.test(v)&&!/^S1-[FGHJK]-/.test(v)))];
}
export function warehouseMapUrl(article, addresses = []) {
  return 'https://hlebish.github.io/warehouse_orders_3d/?article=' + encodeURIComponent(mapArticleQuery(article)) + validMapCells(addresses).map(cell=>'&cell='+encodeURIComponent(cell)).join('');
}
export function warehouseMapPageUrl(article, addresses, orderId, sourceOrigin) {
  const url=warehouseMapUrl(article,addresses);
  const sites=Object.freeze({'https://hlebish.github.io':'github','https://sklad-18f38.web.app':'firebase','https://sklad-18f38.firebaseapp.com':'firebaseapp'});
  const site=Object.prototype.hasOwnProperty.call(sites,sourceOrigin)?sites[sourceOrigin]:'github';
  return url+'&returnSite='+site+'&returnOrder='+encodeURIComponent(String(orderId||'').slice(0,200));
}
export function createWarehouseMapPanel() {
  let panel = null, previousFocus = null, previousOverflow = '', pendingBack = false;
  function remove() {
    if (!panel) return false;
    panel.querySelector('iframe').src = 'about:blank';
    panel.remove(); panel = null;
    document.body.style.overflow = previousOverflow;
    if (previousFocus?.isConnected) previousFocus.focus({preventScroll: true});
    return true;
  }
  function close() {
    if (!panel) return pendingBack;
    // Destroy the frame before traversing history: the map installs its own
    // popup guards, which must not intercept a return to the order.
    remove(); pendingBack = true; history.back();
    return true;
  }
  return {
    isOpen: () => panel !== null,
    close,
    handlePopState() { if (pendingBack) { pendingBack = false; return true; } return remove(); },
    open(article, orderNumber = '', addresses = []) {
      if (!mapArticleQuery(article)) return;
      if (panel) { panel.querySelector('iframe').src = warehouseMapUrl(article, addresses); return; }
      previousFocus = document.activeElement;
      previousOverflow = document.body.style.overflow;
      panel = document.createElement('section');
      panel.className = 'warehouse-map-panel';
      panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
      panel.setAttribute('aria-label', 'Карта склада 3D');
      const header = document.createElement('header');
      const back = document.createElement('button'); back.type = 'button';
      back.textContent = '← К заказу' + (orderNumber ? ' № ' + orderNumber : '');
      back.addEventListener('click', close);
      const title = document.createElement('span'); title.textContent = 'Карта склада 3D';
      header.append(back, title);
      const frame = document.createElement('iframe');
      frame.title = 'Карта склада 3D: ' + mapArticleQuery(article); frame.src = warehouseMapUrl(article, addresses);
      frame.addEventListener('load', () => {
        try {
          frame.contentWindow.addEventListener('popstate', () => { if (panel?.contains(frame)) close(); });
        } catch { /* Native Back and the visible button also work across origins. */ }
      });
      panel.append(header, frame); document.body.append(panel);
      document.body.style.overflow = 'hidden';
      history.pushState({...history.state, warehouseMapPanel: true}, '', location.href);
      back.focus({preventScroll: true});
    }
  };
}

// Preserve complete article identity, including suffixes. Do not use substring matching.
export function articleHistoryKey(value) {
  const raw=String(value||'').normalize('NFKC').trim(),text=raw.toUpperCase();
  const ap=text.match(/^A[ \t-]*P[ \t-]*[A-Z][ \t-]*[A-Z][ \t-]*\d(?:[ \t-]*\d)*(?:[A-Z][A-Z0-9]*|-[A-Z][A-Z0-9]*|[ \t-]+[A-Z]\d*(?![A-Z0-9]))?/);
  return (ap?.[0]||mapArticleQuery(raw).toUpperCase()).replace(/[^\p{L}\p{N}]/gu,'');
}

export function buildPickTargets(order, progress, locations) {
  const targets=[], missing=[];
  for(const line of progress.lines.filter(line=>line.state==='remaining')){
    const item=order.articles[line.index],article=String(item.article||'').trim();
    const cells=validMapCells(locations.get(article)||[]);
    const target={article:mapArticleQuery(article),quantity:line.quantity,cells};
    (cells.length&&target.article?targets:missing).push(target);
  }
  return {targets,missing};
}

export function warehousePickRouteUrl(targets,orderId,sourceOrigin) {
  const url=new URL(warehouseMapPageUrl('',[],orderId,sourceOrigin));
  url.searchParams.delete('article');
  for(const target of targets){
    const cells=validMapCells(target.cells);
    if(!cells.length||!target.article)continue;
    url.searchParams.append('pick',JSON.stringify([String(target.article).slice(0,120),Math.max(1,Number(target.quantity)||1),cells]));
  }
  return url.toString();
}
