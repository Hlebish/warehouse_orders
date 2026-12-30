// Keep the gesture surface stable when a thumbnail is replaced by its original.
export function installPhotoZoom(viewer, photo, onSwipe) {
  const stage = document.createElement('div');
  stage.className = 'photo-stage';
  photo.replaceWith(stage);
  stage.append(photo);
  const bar = document.createElement('div');
  bar.className = 'photo-scale';
  bar.innerHTML = '<button type="button" aria-label="Уменьшить">−</button><button type="button" aria-label="Сбросить масштаб">100%</button><button type="button" aria-label="Увеличить">+</button>';
  viewer.append(bar);
  const [minus, percent, plus] = bar.children;
  const pointers = new Map();
  let scale = 1, x = 0, y = 0, tap, start, swipe;
  const clamp = (v, limit) => Math.max(-limit, Math.min(limit, v));
  function paint() {
    const image = stage.firstElementChild;
    x = clamp(x, Math.max(0, (image.offsetWidth * scale - stage.clientWidth) / 2));
    y = clamp(y, Math.max(0, (image.offsetHeight * scale - stage.clientHeight) / 2));
    stage.style.setProperty('--magnification', scale);
    stage.style.setProperty('--pan', x + 'px ' + y + 'px');
    stage.classList.toggle('magnified', scale > 1);
    percent.textContent = Math.round(scale * 100) + '%';
    minus.disabled = scale === 1;
    plus.disabled = scale === 8;
  }
  // Keep the point under the fingers (or cursor) fixed while scaling.
  function zoom(value, from, to = from) {
    swipe = null;
    const next = Math.max(1, Math.min(8, value));
    const rect = stage.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    x = to.x - cx - ((from.x - cx) - x) * next / scale;
    y = to.y - cy - ((from.y - cy) - y) * next / scale;
    scale = next;
    paint();
  }
  function reset() {
    pointers.clear();
    swipe = start = tap = null;
    x = y = 0;
    scale = 1;
    paint();
  }
  function step(factor) {
    const r = stage.getBoundingClientRect();
    zoom(scale * factor, {x:r.left + r.width / 2, y:r.top + r.height / 2});
  }
  minus.onclick = () => step(1 / 1.5);
  plus.onclick = () => step(1.5);
  percent.onclick = reset;
  stage.onwheel = e => {
    e.preventDefault();
    zoom(scale * Math.exp(clamp(-e.deltaY * (e.deltaMode ? .08 : .002), .5)), e);
  };
  function gesture() {
    const [a, b] = pointers.values();
    if (!b) return {x:a.x, y:a.y, span:1};
    return {x:(a.x+b.x)/2, y:(a.y+b.y)/2, span:Math.max(1, Math.hypot(a.x-b.x,a.y-b.y))};
  }
  stage.onpointerdown = e => {
    if (e.button !== 0 || pointers.size >= 2) return;
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    start = pointers.size === 1 ? e : null;
    swipe = onSwipe && scale === 1 ? start : null;
    if (!start) tap = null;
  };
  stage.onpointermove = e => {
    if (!pointers.has(e.pointerId)) return;
    if (start && Math.hypot(start.x-e.x,start.y-e.y) > 6) start = tap = null;
    const before = gesture();
    pointers.set(e.pointerId, e);
    const after = gesture();
    if (pointers.size > 1 || scale > 1) zoom(scale * after.span / before.span, before, after);
  };
  stage.onpointerup = e => {
    if (!pointers.delete(e.pointerId)) return;
    if (swipe) {
      const dx = e.x - swipe.x, dy = e.y - swipe.y;
      swipe = null;
      if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        start = tap = null;
        onSwipe(dx < 0 ? 1 : -1);
        return;
      }
    }
    if (!start) return;
    const short = e.timeStamp-start.timeStamp < 350;
    start = null;
    if (short && tap && e.timeStamp-tap.timeStamp < 350 && Math.hypot(tap.x-e.x,tap.y-e.y) < 35) {
      zoom(scale > 1 ? 1 : 2.5, e);
      tap = null;
    } else tap = short ? e : null;
  };
  stage.onlostpointercapture = stage.onpointercancel = e => {
    if (pointers.delete(e.pointerId)) swipe = start = tap = null;
  };
  stage.ondragstart = () => false;
  stage.ontouchstart = e => e.stopPropagation();
  const resize = new ResizeObserver(paint);
  resize.observe(stage);
  const changes = new MutationObserver(paint);
  changes.observe(stage, {childList:true});
  reset();
  return {reset, dispose(){resize.disconnect(); changes.disconnect();}};
}

// Local previews may have revoked blob URLs. Copy the decoded pixels without
// uploading or re-encoding them, including any rotation or defect markings.
export function inspectPreview(source, turns = 0) {
  const w = source.naturalWidth ?? source.width, h = source.naturalHeight ?? source.height;
  if (!w || !h) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'local-photo-view';
  dialog.setAttribute('aria-label','Просмотр фотографии');
  dialog.innerHTML = '<button type="button" class="image-viewer-close" aria-label="Закрыть">×</button><canvas></canvas>';
  const canvas = dialog.querySelector('canvas');
  canvas.width = turns % 2 ? h : w;
  canvas.height = turns % 2 ? w : h;
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width/2, canvas.height/2);
  ctx.rotate(turns * Math.PI / 2);
  ctx.drawImage(source, -w/2, -h/2);
  document.body.append(dialog);
  const controls = installPhotoZoom(dialog, canvas);
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onkeydown = e => e.stopPropagation();
  dialog.onclose = () => {
    controls.dispose();
    canvas.width = canvas.height = 1;
    dialog.remove();
  };
  dialog.showModal();
}
