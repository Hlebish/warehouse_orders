const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { EventEmitter } = require('node:events');
const source = fs.readFileSync(require.resolve('../desktop/main.cjs'), 'utf8');
const start = source.indexOf('function createWindow()');
const end = source.indexOf('function showTestNotification()', start);
assert.ok(start > 0 && end > start);
const code = source.slice(start, end);
const APP_URL = 'https://hlebish.github.io/warehouse_orders/';
const tick = () => new Promise(resolve => setImmediate(resolve));
function harness() {
  const timers = new Map();
  let timerId = 0;
  let navigation = 'fail';
  let online = false;
  let fetchOverride;
  let calls = 0;
  class FakeWindow extends EventEmitter {
    constructor() {
      super(); this.url = ''; this.webContents = new EventEmitter();
      this.webContents.getURL = () => this.url;
      this.webContents.setWindowOpenHandler = () => {};
      this.webContents.send = () => {};
    }
    maximize() {} isDestroyed() { return false; }
    async loadFile() {
      this.url = 'file:///app/offline.html';
      this.webContents.emit('did-start-loading'); this.webContents.emit('did-finish-load');
    }
    loadURL(url) {
      calls++; this.url = url; this.webContents.emit('did-start-loading');
      if (navigation === 'hang') return new Promise(() => {});
      if (navigation === 'fail') {
        this.webContents.emit('did-fail-load', {}, -105, 'ERR_NAME_NOT_RESOLVED', url, true);
        return Promise.reject(new Error('offline'));
      }
      this.webContents.emit('did-finish-load'); return Promise.resolve();
    }
  }
  const context = { APP_URL, BrowserWindow: FakeWindow, path: require('node:path'), __dirname: '/app', process: { argv: [] }, console: { info() {}, error() {} },
    net: { fetch: async () => { if (fetchOverride) return fetchOverride(); if (!online) throw Error('no connection'); return { ok: true }; } },
    AbortSignal: { timeout: () => undefined },
    setInterval: (fn, ms) => { timers.set(++timerId, { fn, ms, interval: true }); return timerId; },
    clearInterval: id => timers.delete(id),
    setTimeout: (fn, ms) => { timers.set(++timerId, { fn, ms }); return timerId; }, clearTimeout: id => timers.delete(id)
  };
  vm.createContext(context);
  vm.runInContext('let mainWindow=null, quitting=false, showingOfflinePage=false, offlineRetryTimer=null, offlineRetryInProgress=false, offlinePageLoading=false, mainPageLoadFailed=false;\n' + code + '\ncreateWindow();', context);
  return { context, timers, setOnline: value => online = value, setNavigation: value => navigation = value, setFetch: value => fetchOverride = value,
    calls: () => calls, offline: () => vm.runInContext('showingOfflinePage', context), window: () => vm.runInContext('mainWindow', context) };
}
test('desktop recovers in the same window after offline start and a failed navigation', async () => {
  const h = harness(); await tick();
  const original = h.window();
  assert.ok(h.offline()); assert.ok([...h.timers.values()].some(t => t.interval && t.ms === 5000));
  await h.context.retryAppConnection(); assert.equal(h.calls(), 1);
  h.setOnline(true); await h.context.retryAppConnection();
  assert.ok(h.offline(), 'a successful probe followed by failed navigation must keep retries armed');
  assert.match(original.url, /offline.html$/);
  h.setNavigation('success');
  await [...h.timers.values()].find(t => t.interval).fn();
  assert.equal(h.offline(), false); assert.equal(original.url, APP_URL); assert.equal(h.window(), original);
  assert.equal([...h.timers.values()].some(t => t.interval), false);
});
test('hung desktop navigation times out and permits the next retry', async () => {
  const h = harness(); await tick(); h.setOnline(true); h.setNavigation('hang');
  const retry = h.context.retryAppConnection(); await tick();
  const timeout = [...h.timers.values()].find(t => !t.interval && t.ms === 20000);
  assert.ok(timeout); timeout.fn(); await retry;
  assert.ok(h.offline()); assert.match(h.window().url, /offline.html$/);
  h.setNavigation('success'); await h.context.retryAppConnection(); assert.equal(h.offline(), false);
});
test('manual and timer retries share one in-flight connectivity check', async () => {
  const h = harness(); await tick(); let resolve;
  h.setFetch(() => new Promise(done => { resolve = done; }));
  const first = h.context.retryAppConnection(); await tick();
  await h.context.retryAppConnection(); assert.equal(h.calls(), 1);
  h.setNavigation('success'); resolve({ ok: true }); await first;
  assert.equal(h.calls(), 2); assert.equal(h.offline(), false);
});

test('native order clipboard reads only in the focused main app frame', () => {
  const start=source.indexOf('function readOrderClipboard('),end=source.indexOf('app.whenReady()',start);
  assert.ok(start>0&&end>start);
  let focused=true,value='test 1C invoice',reads=0;
  const frame={url:APP_URL},contents={mainFrame:frame};
  const mainWindow={isDestroyed:()=>false,isFocused:()=>focused,webContents:contents};
  const ctx={APP_URL,mainWindow,clipboard:{readText:()=>{reads++;return value;}}};
  vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
  const event={sender:contents,senderFrame:frame};
  assert.equal(ctx.readOrderClipboard(event),value);assert.equal(reads,1);
  focused=false;assert.equal(ctx.readOrderClipboard(event),'');
  focused=true;assert.equal(ctx.readOrderClipboard({...event,senderFrame:null}),'');
  assert.equal(ctx.readOrderClipboard({...event,senderFrame:{url:APP_URL}}),'');
  assert.equal(ctx.readOrderClipboard({...event,sender:{mainFrame:frame}}),'');
  frame.url='https://untrusted.example/';assert.equal(ctx.readOrderClipboard(event),'');
  assert.equal(reads,1);
  frame.url=APP_URL;value='x'.repeat(500001);assert.equal(ctx.readOrderClipboard(event),'');
  assert.match(source,/ipcMain\.handle\('warehouse:read-order-clipboard', readOrderClipboard\)/);
  assert.match(fs.readFileSync(require.resolve('../desktop/preload.cjs'),'utf8'),/ipcRenderer\.invoke\('warehouse:read-order-clipboard'\)/);
});

test('web importer uses native Electron clipboard and never asks old desktop for browser permissions',async()=>{
  const appSource=fs.readFileSync(require.resolve('../app.js'),'utf8');
  const start=appSource.indexOf('async function readNewOrderClipboard('),end=appSource.indexOf('function wireNewOrderWizard(',start);
  const window={warehouseDesktop:{isDesktopApp:true}};
  let nativeReads=0,browserReads=0;
  const navigator={userAgent:'Electron/39.0.0',clipboard:{readText:async()=>{browserReads++;return 'wrong';}}};
  const ctx={window,navigator};vm.createContext(ctx);vm.runInContext(appSource.slice(start,end),ctx);
  await assert.rejects(ctx.readNewOrderClipboard(),/desktop clipboard update required/);
  assert.equal(browserReads,0);
  window.warehouseDesktop.readOrderClipboard=async()=>{nativeReads++;return '1C invoice';};
  assert.equal(await ctx.readNewOrderClipboard(),'1C invoice');assert.equal(nativeReads,1);assert.equal(browserReads,0);
  delete window.warehouseDesktop;navigator.userAgent='Chrome';
  assert.equal(await ctx.readNewOrderClipboard(),'wrong');assert.equal(browserReads,1);
});

test('desktop web update compares loaded assets rather than the server version at startup',async()=>{
 const start=source.indexOf('let loadedAssetVersion'),end=source.indexOf('function createWindow()',start);
 let current='old|style1',canReload=false,reloads=0;
 const mainWindow={isDestroyed:()=>false,webContents:{isLoading:()=>false,
   executeJavaScript:async code=>code.includes('document.scripts')?current:canReload,
   reloadIgnoringCache:()=>{reloads++;current='new|style1';}}};
 const ctx={mainWindow,showingOfflinePage:false,APP_URL,console:{warn:()=>{}},fetch:async()=>({ok:true,text:async()=>'<script src="app.js?v=new"></script><link href="styles.css?v=style1">'})};
 vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
 await ctx.checkForSiteUpdates();assert.equal(reloads,0,'preserves editing');
 canReload=true;await ctx.checkForSiteUpdates();assert.equal(reloads,1,'reloads stale startup assets');
 await ctx.checkForSiteUpdates();assert.equal(reloads,1,'does not reload current assets');
});
test('Windows focus signal is scoped to the main app window and bridged via preload',()=>{
 assert.match(source,/mainWindow\.on\('focus',[\s\S]*?webContents\.getURL\(\)\.startsWith\(APP_URL\)[\s\S]*?send\('warehouse:order-clipboard-focus'\)/);
 const preload=fs.readFileSync(require.resolve('../desktop/preload.cjs'),'utf8');
 assert.match(preload,/onOrderClipboardFocus\(callback\)[\s\S]*?ipcRenderer\.on\('warehouse:order-clipboard-focus', listener\)[\s\S]*?ipcRenderer\.removeListener\('warehouse:order-clipboard-focus', listener\)/);
 const web=fs.readFileSync(require.resolve('../app.js'),'utf8');
 assert.match(web,/retryReadErrors:desktopClipboard\?Infinity:0/);
 assert.match(web,/onOrderClipboardFocus\?\.\(wakeClipboard\)/);
});
