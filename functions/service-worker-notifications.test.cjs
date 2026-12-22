const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function worker(showNotification) {
  let onBackgroundMessage;
  const messaging = { onBackgroundMessage(handler) { onBackgroundMessage = handler; } };
  vm.runInNewContext(source, {
    importScripts() {},
    firebase: { initializeApp() {}, messaging: () => messaging },
    self: { addEventListener() {}, registration: { showNotification } },
    URL,
  });
  return {
    // Model Firebase's push listener: waitUntil(onPush(...)) keeps the event
    // alive while onPush awaits the registered background-message handler.
    push(data) {
      let lifetime;
      const event = { waitUntil(promise) { lifetime = promise; } };
      event.waitUntil((async () => { await onBackgroundMessage({ data }); })());
      return lifetime;
    },
  };
}

const nextTurn = () => new Promise(resolve => setImmediate(resolve));

test('background push stays alive until the browser finishes showing its notification', async () => {
  const display = deferred(), shown = [];
  const sw = worker((title, options) => { shown.push({ title, options }); return display.promise; });
  let settled = false;
  const lifetime = sw.push({
    title: 'Заказ № 3188', body: 'Готов к отгрузке', eventId: 'order-3188',
    link: 'https://hlebish.github.io/warehouse_orders/?order=3188', expiresAt: Date.now() + 60000,
  });
  lifetime.then(() => { settled = true; });
  try {
    await nextTurn();
    assert.equal(shown.length, 1);
    assert.equal(shown[0].title, 'Заказ № 3188');
    assert.equal(shown[0].options.body, 'Готов к отгрузке');
    assert.equal(shown[0].options.data.eventId, 'order-3188');
    assert.equal(settled, false, 'the push event must not finish while showNotification is pending');
  } finally {
    display.resolve();
    await lifetime;
  }
  assert.equal(settled, true);
});

test('background push reports a browser notification failure to its event lifetime', async () => {
  const display = deferred();
  // A broken handler must fail this assertion without an unhandled rejection.
  display.promise.catch(() => {});
  const sw = worker(() => display.promise);
  const lifetime = sw.push({ eventId: 'failed-display', expiresAt: Date.now() + 60000 });
  const rejected = assert.rejects(lifetime, /notification display failed/);
  display.reject(new Error('notification display failed'));
  await rejected;
});

test('expired background pushes finish without showing a stale notification', async () => {
  let shown = 0;
  const sw = worker(async () => { shown++; });
  await sw.push({ eventId: 'expired', expiresAt: Date.now() - 10000 });
  assert.equal(shown, 0);
});

test('only audible system notifications request vibration and alert on tag replacement', async () => {
  const shown=[];
  const sw=worker(async (_,options)=>shown.push(options));
  for(const silent of [true,false]){
    await sw.push({silent,eventId:String(silent),notificationTag:'orders',expiresAt:Date.now()+60000});
  }
  assert.equal(shown[0].silent,true);
  assert.equal(shown[0].renotify,false);
  assert.equal('vibrate' in shown[0],false);
  assert.equal(shown[1].silent,false);
  assert.equal(shown[1].renotify,true);
  assert.ok(shown[1].vibrate.length);
});

test('foreground audio becomes available after interaction and a successful decode', async () => {
  const app=readFileSync(path.join(__dirname,'..','app.js'),'utf8');
  const audio=app.slice(app.indexOf('const notificationSoundUrl='),app.indexOf('const activeInAppPopups'));
  const listeners={};
  let played=0;
  class AudioContext {
    state='suspended';
    resume(){this.state='running';return Promise.resolve();}
    async decodeAudioData(){return {};}
    createBufferSource(){return {connect(){},start(){played++;}};}
  }
  const page=vm.createContext({window:{AudioContext},document:{addEventListener:(name,fn)=>{listeners[name]=fn;}},
    fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}),console});
  vm.runInContext(audio,page);
  assert.equal(page.playNotificationSound(),false);
  listeners.click();
  assert.equal(page.playNotificationSound(),false);
  await nextTurn();
  assert.equal(played,0);
  assert.equal(page.playNotificationSound(),true);
  assert.equal(played,1);
});

test('replays and old scheduled chat reminders do not produce another notification', async () => {
  const shown=[];
  const sw=worker(async (_,options)=>{shown.push(options.data.eventId);});
  const data={eventId:'group-mention-1',expiresAt:Date.now()+60000};
  await Promise.all([sw.push(data),sw.push(data)]);
  await sw.push({...data,eventId:'chat-reminder-user_mention-1'});
  await sw.push({...data,eventId:'group-mention-2'});
  assert.deepEqual(shown,['group-mention-1','group-mention-2']);
});

test('Public prototype photos and the versioned index use normal HTTP caching only',async()=>{
  const origin='https://hlebish.github.io',scope=origin+'/warehouse_orders/';
  const listeners={},requests=[];
  vm.runInNewContext(source,{
    importScripts(){},firebase:{initializeApp(){},messaging:()=>({onBackgroundMessage(){}})},
    self:{registration:{scope},addEventListener(name,fn){listeners[name]=fn}},
    location:{origin},URL,fetch:async(request,options)=>{requests.push({request,options});return {}}
  });
  async function visit(url,destination){
    let pending;
    listeners.fetch({request:{method:'GET',url,destination},respondWith(p){pending=p;}});
    await pending;
  }
  await visit(scope+'assets/prototype/0006439859a1dab261309956-1.webp','image');
  await visit(scope+'prototype-photos.json?v=1','');
  await visit(scope+'assets/prototype/snapshot.json','');
  await visit(scope+'index.html','document');
  await visit('https://firebasestorage.googleapis.com/v0/b/private/o/photo','image');
  assert.equal(requests.length,4);
  assert.equal(requests[0].options,undefined);
  assert.equal(requests[1].options,undefined);
  assert.equal(requests[2].options.cache,'no-store');
  assert.equal(requests[3].options.cache,'no-store');
});
