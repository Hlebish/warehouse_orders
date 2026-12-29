// Visual contract for the real app shell and common dialog surfaces, including
// buyback's late-injected stylesheet. Runs locally without Firebase sessions.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/<script\b[\s\S]*?<\/script>/g,'');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const orderWindowModule=fs.readFileSync(path.join(root,'orders-window.mjs'),'utf8').replace(/^export /gm,'');
const orderSearchModule=fs.readFileSync(path.join(root,'order-search.mjs'),'utf8').replace(/^export /gm,'');
const statusMarkup=app.split('\n').filter(line=>/^function (statusClass|statusPill|assemblyIndicator)\(/.test(line)).join('\n');
const renderOrders=app.slice(app.indexOf('const orderRowCache='),app.indexOf('\nfunction render(){'));
const hasPendingDefect=app.match(/^const hasPendingDefect=.*$/m)[0];
const statOrderMatches=app.slice(app.indexOf('function statOrderMatches('),app.indexOf('function openStatOrders('));
const buyback=fs.readFileSync(path.join(root,'buyback.js'),'utf8');
const injectedStyles=[...buyback.matchAll(/style\.textContent\s*(?:=|\+=)\s*`([\s\S]*?)`/g)].map(match=>match[1]).join('\n');
const buybackMarkup=buyback.match(/overlay\.innerHTML=`([\s\S]*?)`;/)?.[1];assert.ok(buybackMarkup);
const form='<form id="orderForm"><div class="form-grid"><div class="field"><label>Номер заказа</label><input value="3188"></div><div class="field"><label>Клиент</label><input value="Андрей Петренко"></div><div class="field"><label>Доставка</label><select><option>Самовывоз</option></select></div><div class="field"><label>Дата</label><input type="date" value="2026-11-18"></div></div><div class="order-article-view"><b>APMA2506 · Бампер передний</b><span>2 шт.</span></div><div class="field"><label>Комментарий</label><textarea>Проверьте упаковку перед отправкой</textarea></div><div class="upload-box">Прикрепить фотографии<input type="file"></div><div class="draft-status">Черновик сохранён на этом устройстве</div></form>';
const order='<div class="order-detail-head"><div><div class="detail-number">Андрей Петренко</div><div class="detail-client">Заказ № 3188</div><div class="detail-meta">Создан сегодня · Доставка по городу</div></div><span class="status-pill status-defect">Дефект</span></div><div class="detail-actions"><button class="small-button primary-soft">Добавить комментарий</button><button class="small-button">Редактировать</button></div><div class="order-article-view article-defect-pending"><b>APMA2506 · Бампер передний</b><span>Требует решения по дефекту</span></div><div class="defect-order-lock-note">Смена статуса доступна после решения по дефекту</div><div class="detail-section-title">История заказа</div><article class="timeline-item"><div class="timeline-top"><b>Евген</b> · Сегодня, 12:45</div><div class="defect-comment-box defect-comment-pending"><b>Дефект детали</b><p>Небольшая вмятина в углу детали.</p><button class="small-button good">Одобрить дефект</button> <button class="small-button danger">Удалить позицию</button></div></article><article class="timeline-item"><div class="timeline-top">Глеб · Сегодня, 12:40</div><div class="timeline-text">Заказ собран. Ожидаем решения менеджера.</div></article>';
const directory='<div class="directory-toolbar"><label class="search-box"><input placeholder="Поиск клиента"></label><button class="primary-button">Добавить клиента</button></div><div class="directory-table-wrap"><table class="directory-table"><thead><tr><th>Клиент</th><th>Телефон</th><th>Адрес</th></tr></thead><tbody><tr><td>Андрей Петренко</td><td>+380 67 123 45 67</td><td>Днепр, ул. Центральная, 12</td></tr></tbody></table></div><p class="directory-help">Клиенты из истории заказов</p>';
const chat='<div class="direct-chat-person"><span class="staff-avatar">Е</span><div><b>Евген</b><small>В сети · Менеджер</small></div></div><div id="directChatMessages" class="chat-messages"><article class="chat-message"><b>Евген</b><p>Привет! Клиент подтвердил заказ.</p><small>12:40</small></article><article class="chat-message mine"><b>Вы</b><p>Спасибо, подготовлю к отгрузке.</p><small>✓✓ Прочитано</small></article></div><form class="chat-composer"><div class="chat-input-wrap"><textarea placeholder="Напишите сообщение…"></textarea></div><button class="primary-button">Отправить</button></form>';
async function run(){
 const {composerHtml}=await import('../chat-ui.mjs');
 const chatBody=chat.replace(/<form class="chat-composer">[\s\S]*$/,'')+composerHtml(true);
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(index.replace('</head>','<style>'+injectedStyles+'</style></head>'));return;}
  const file=path.join(root,path.basename(pathname));if(!fs.existsSync(file)){res.writeHead(204);res.end();return;}
  res.setHeader('Content-Type',pathname.endsWith('.css')?'text/css':'text/plain');const content=fs.readFileSync(file,'utf8');res.end(pathname.endsWith('.css')?content.replace(/@import[^;]*;/g,''):content);
 });await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 let browser;try{
  browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'chrome'}:{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})});
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());await page.goto(origin);
  await page.evaluate(()=>{document.documentElement.classList.add('app-booted');document.querySelector('.app-shell').hidden=false;document.getElementById('siteLoader').hidden=true;document.getElementById('userName').textContent='Глеб';document.getElementById('userRole').textContent='Администратор';document.getElementById('today').textContent='ср, 18 ноября';document.querySelectorAll('.stat-card:not([hidden]) strong').forEach((node,i)=>node.textContent=[12,8,0,5][i]);document.getElementById('ordersBody').innerHTML=['Создан','Собран','Ожидает оплаты','Одобрен на отгрузку клиенту'].map((label,i)=>'<tr><td><a class="order-number">№ '+(3188-i)+'</a><span class="client-sub">создал Евген</span></td><td><b class="client-name">'+['Андрей Петренко','ТОВ Автосервис Плюс','Виктор Коваленко','Денис Мельник'][i]+'</b><span class="client-sub">Сегодня, 12:40</span></td><td><span class="status-pill '+['status-neutral','status-assembled','status-payment','status-ready'][i]+'">'+label+'</span></td><td><span class="delivery-type-pill">Самовывоз</span></td><td>2</td><td>18 ноября</td><td>···</td></tr>').join('');});
  const inspect=()=>page.evaluate(()=>{
   const bad=[];for(const node of document.querySelectorAll('body *')){
    const box=node.getBoundingClientRect();if(!box.width||!box.height||!node.checkVisibility({contentVisibilityAuto:true,visibilityProperty:true})||node.closest('.stat-card')||node.closest('#siteLoader,#imageViewer,.staff-presence-backdrop,.modal-backdrop')===node)continue;
    const style=getComputedStyle(node),c=style.backgroundColor.match(/[\d.]+/g)?.map(Number);if(!c||c.length>3&&c[3]<.8)continue;
    if(Math.max(...c.slice(0,3))<85&&box.width*box.height>600)bad.push({tag:node.tagName,class:node.className,color:style.backgroundColor});
   }return bad;
  });
  const readable=selector=>page.evaluate(selector=>{
   const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number),luma=c=>{const a=c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;},failures=[];
   for(const node of document.querySelectorAll(selector)){
    if(!node.getClientRects().length||getComputedStyle(node).visibility==='hidden')continue;
    let surface=node,bg;while(surface){bg=rgb(getComputedStyle(surface).backgroundColor);if(bg.length===3||bg[3]>.95)break;surface=surface.parentElement;}
    if(!surface)continue;const a=luma(rgb(getComputedStyle(node).color)),b=luma(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    if(ratio<4.5)failures.push({class:node.className,text:node.textContent.trim().slice(0,60),ratio:ratio.toFixed(2),foreground:getComputedStyle(node).color,background:getComputedStyle(surface).backgroundColor,surface:surface.className});
   }return failures;
  },selector);
  const dashboardText='.topbar button,.stat-card .stat-label,.stat-card strong,.stat-card small';
  const lightThemeText='.page-heading p,.panel-heading p,.field label,.buyback-supplier-filter label,.buyback-head p,.buyback-meta,.timeline-text,.chat-composer-hint';
  for(const width of [1920,1440,1181,1024,390,320])for(const dark of [false,true]){
   await page.setViewportSize({width,height:1000});
   await page.evaluate(async dark=>{
    document.body.classList.toggle('dark-theme',dark);
    const controls=[...document.querySelectorAll('.orders-panel,.stat-card,.topbar button')];
    const transitions=controls.flatMap(node=>node.getAnimations().filter(animation=>animation instanceof CSSTransition));
    await Promise.allSettled(transitions.map(transition=>transition.finished));
   },dark);
   const create=await page.locator('#newOrderButton').evaluate(button=>{
    const box=button.getBoundingClientRect(),heading=button.closest('.panel-heading').getBoundingClientRect();
    return {position:getComputedStyle(button).position,top:box.top,bottom:box.bottom,left:box.left,right:box.right,height:box.height,headingTop:heading.top,headingBottom:heading.bottom,headingRight:heading.right,searchRight:button.closest('.panel-heading').querySelector('.list-controls').getBoundingClientRect().right};
   });
   assert.equal(await page.locator('.create-order-row').count(),0);
   assert.ok(create.left>=0&&create.right<=width+1,'create action stays inside viewport');
   assert.notEqual(create.position,'fixed');
   assert.notEqual(create.position,'sticky');
   assert.ok(create.top>=create.headingTop&&create.bottom<=create.headingBottom&&create.right<=create.headingRight,'create action stays inside the heading on every screen');
   if(width<=720){assert.ok(create.height>=44,'mobile action has a comfortable tap target');assert.ok(Math.abs(create.searchRight-create.right)<=2,'create action aligns with right edge of search controls');}
   const metrics=await page.locator('.stat-card:visible').evaluateAll(nodes=>nodes.map(node=>{
    const badge=node.querySelector('.stat-icon'),icon=badge.querySelector('svg'),count=node.querySelector('strong'),label=node.querySelector('.stat-label');
    const box=node.getBoundingClientRect(),badgeBox=badge.getBoundingClientRect(),numberBox=count.getBoundingClientRect(),labelBox=label.getBoundingClientRect();
    return {width:box.width,height:box.height,top:box.top,left:box.left,right:box.right,badgeWidth:badgeBox.width,badgeHeight:badgeBox.height,
     badgeLeft:badgeBox.left,badgeRight:badgeBox.right,badgeBottom:badgeBox.bottom,counterLeft:numberBox.left,counterBottom:numberBox.bottom,labelLeft:labelBox.left,labelRight:labelBox.right,labelTop:labelBox.top,
     backgroundImage:getComputedStyle(node).backgroundImage,overflow:node.scrollWidth>node.clientWidth+1,
     fill:getComputedStyle(icon.querySelector('path')).fill,stroke:getComputedStyle(icon).stroke,font:parseFloat(getComputedStyle(count).fontSize)};
   }));
   assert.equal(metrics.length,4);
   for(const m of metrics){
    assert.equal(m.backgroundImage,'none');assert.equal(m.fill,'none');assert.notEqual(m.stroke,'rgb(0, 0, 0)');
    assert.equal(m.overflow,false);assert.ok(m.left>=0&&m.right<=width+1);
    assert.equal(m.badgeWidth,m.badgeHeight);
    if(width>720){
     assert.ok(m.labelLeft-m.badgeRight>=9&&m.counterLeft-m.labelRight>=9,'desktop order is icon, label, count');
     assert.equal(m.height,metrics[0].height);
     assert.ok(Math.abs(m.width-metrics[0].width)<1);
    }else{
     assert.ok(m.counterLeft-m.badgeRight>=7,'mobile icons and counts occupy the first row');
     assert.ok(m.labelTop>=Math.max(m.badgeBottom,m.counterBottom)&&Math.abs(m.labelLeft-m.badgeLeft)<1,'mobile labels start below the icon and count');
    }
   }
   assert.ok(metrics[0].font>metrics[2].font&&metrics[1].font>metrics[3].font);
   assert.ok(Math.abs(metrics[0].top-metrics[1].top)<1,'assembly cards align at '+width+'px');
   if(width<=1180){
    assert.ok(metrics[2].top>=metrics[0].top+metrics[0].height);
    assert.equal(metrics[0].left,metrics[2].left);
    assert.equal(metrics[1].left,metrics[3].left);
    if(width<=720)assert.ok(metrics[0].height>metrics[2].height);
   }else{
    assert.ok(metrics.every(metric=>Math.abs(metric.top-metrics[0].top)<1));
    assert.ok(metrics[2].left>=metrics[1].right);
   }
   assert.equal(new Set(metrics.map(metric=>metric.stroke)).size,4,'counter icons retain status colors');
   assert.deepEqual(await readable(dashboardText),[],'dashboard text contrast');
   assert.deepEqual(await page.locator('.app-shell button').evaluateAll(nodes=>nodes.filter(node=>getComputedStyle(node).backgroundImage.includes('gradient')).map(node=>node.id||node.className)),[],'buttons must have flat fills in both themes');
   if(dark){
    const paint=selector=>page.locator(selector).first().evaluate(node=>getComputedStyle(node).backgroundColor);
    assert.equal(await paint('body'),'rgb(11, 16, 22)','dark canvas');
    assert.equal(await paint('.orders-panel'),'rgb(13, 17, 23)','dark panel');
    assert.equal(await paint('#newOrderButton'),'rgb(35, 134, 54)','primary action');
    assert.equal(await paint('.filter-button'),'rgb(22, 27, 34)','neutral control');
    assert.equal(await paint('.list-controls'),'rgb(13, 17, 23)','no separate light toolbar');
    assert.equal(await paint('.list-controls .search-box'),'rgb(18, 24, 32)','graphite search fill');
    assert.equal(await paint('#searchInput'),'rgba(0, 0, 0, 0)','search input shares wrapper fill');
    assert.equal(await paint('#dateFromFilter'),'rgba(0, 0, 0, 0)','date shares wrapper fill');
   }
   if(!dark){const bad=await inspect();assert.deepEqual(bad,[],'dark surfaces on light dashboard');assert.deepEqual(await readable(lightThemeText),[],'light dashboard text contrast');const bg=await page.locator('body').evaluate(node=>getComputedStyle(node).backgroundColor);assert.notEqual(bg,'rgb(255, 255, 255)');}
   if([1920,1440,390].includes(width))await page.screenshot({path:path.join(os.tmpdir(),'warehouse-theme-'+(dark?'dark':'light')+'-'+width+'.png'),fullPage:true});
  }
  await page.setViewportSize({width:390,height:1000});
  await page.locator('#ordersBody').evaluate(body=>{
   body.insertAdjacentHTML('afterbegin','<tr class="date-separator"><td colspan="7"><span>19 ноября</span></td></tr>');
  });
  const divider=page.locator('#ordersBody .date-separator td');
  assert.match(await divider.evaluate(cell=>getComputedStyle(cell,'::after').content),/A M P/);
  // Include the decorative label in hit testing to verify its paint order.
  await page.addStyleTag({content:'html body.dark-theme #ordersBody tr.date-separator td::after{pointer-events:auto!important}'});
  const dividerCenter=await divider.evaluate(cell=>{
   cell.scrollIntoView({block:'center',behavior:'instant'});
   const {left,top,width,height}=cell.getBoundingClientRect();
   return {x:left+width/2,y:top+height/2};
  });
  const hitAtDivider=selector=>page.evaluate(({point,selector})=>{
   return Boolean(document.elementFromPoint(point.x,point.y)?.closest(selector));
  },{point:dividerCenter,selector});
  assert.equal(await hitAtDivider('.date-separator'),true);
  const setSidebarOpen=open=>page.evaluate(open=>{
   document.getElementById('sidebar').classList.toggle('open',open);
   document.getElementById('sidebarBackdrop').hidden=!open;
   document.body.classList.toggle('overlay-window-open',open);
  },open);
  await setSidebarOpen(true);
  await page.waitForFunction(()=>document.getElementById('sidebar').getBoundingClientRect().left>=-1);
  assert.equal(await hitAtDivider('#sidebar'),true,'mobile navigation is in front of the AMP divider');
  await setSidebarOpen(false);
  await page.waitForFunction(()=>document.getElementById('sidebar').getBoundingClientRect().right<=1);
  assert.equal(await hitAtDivider('.date-separator'),true,'AMP divider remains visible when navigation closes');
  const mainStatusCards=page.locator('.stats-grid > [data-stat-key]');
  const mainStatusKeys=['Создан','Собран','order-defects','Ожидает самовывоза'];
  const secondaryStatuses=['Перенесен','Под вопросом','Ожидает оплаты','На согласовании','Одобрен на отгрузку клиенту','Камянское'];
  const secondarySection=page.locator('.secondary-stats');
  const visibleSecondary=secondarySection.locator('button[data-stat-key]:visible');
  const visibleCounts=()=>visibleSecondary.evaluateAll(cards=>Object.fromEntries(cards.map(card=>[
   card.dataset.statKey,Number(card.querySelector('strong').textContent)
  ])));
  for(const status of secondaryStatuses){
   assert.equal(await page.locator(`[data-menu-filter="${status}"]`).count(),1);
  }
  await page.addScriptTag({content:`
   (()=>{
    const $=id=>document.getElementById(id),state={orders:[],role:'warehouse'};
    const ordersPageSize=20,profileName='Глеб',roles={warehouse:'Кладовщик'},canManageUsers=false;
    let currentOrdersPage=1,activeFilter='all';
    const plural=(_n,_one,_few,many)=>many,paintNotices=()=>{};
    const foregroundDataSync={repaint(){}},todayFormatter=new Intl.DateTimeFormat('ru');
    const signedInUser=null,fullOrderHistoryRequested=true,fullOrderHistoryReady=true;
    const fullOrderHistoryWaiters=new Set(),archiveLookupRows=[],archiveLookupPending=false;
    const clearArchiveLookup=()=>{},scheduleArchiveSearch=()=>{},archiveLookupStatus='';
    const orderDisplayDate=o=>o.createdAt,localDateKey=()=>'',prepareOrderSearch=()=>()=>true,asDate=value=>new Date(value);
    ${orderWindowModule}
    ${orderSearchModule}
    ${hasPendingDefect}
    ${statOrderMatches}
    ${statusMarkup}
    ${renderOrders}
    const visibleCommentOrders=new Map(),orderPaymentLabel=()=> 'На рахунок';
    const esc=String,fmtDate=String,fmtDateTime=String,orderCommentCounts={sync(){},count(order){return (order.entries||[]).filter(entry=>entry.kind==='comment').length;}};
    window.setStatusOrders=(statuses,filter='all',page=1)=>{
     activeFilter=filter;
     currentOrdersPage=page;
     state.orders=statuses.map((status,id)=>({id:String(id),number:3500+id,client:'Автосервис',status,createdAt:'2026-12-02'}));
     renderOrdersUI();
    };
    window.setOrderDefects=(entries,status='Камянское')=>{state.orders=[{id:'1',status,entries}];renderOrdersUI();};
   })();`});
  // Use the production eight-cell rows to catch pale pills and off-screen actions.
  await page.evaluate(()=>{
   document.body.classList.remove('dark-theme');
   window.setStatusOrders(['Создан','Собран','Дефект','Ожидает самовывоза','Отгружен кладовщиком','Ожидает оплаты','На согласовании','Одобрен на отгрузку клиенту','Перенесен','Отменён']);
  });
  const surfaces='.sidebar,.nav-item,.topbar,.topbar button,.stats-grid .stat-card,.stat-icon,.panel-heading,.search-box,#filterButton,#newOrderButton,.orders-panel th,#ordersBody td,#ordersBody .status-pill';
  for(const width of [1600,1181,800,390,320]){
   await page.setViewportSize({width,height:1000});
   await page.evaluate(async()=>{await Promise.allSettled(document.getAnimations().filter(a=>a instanceof CSSTransition).map(a=>a.finished));});
   const transparent=await page.locator(surfaces).evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length &&
    (getComputedStyle(n).opacity!=='1'||getComputedStyle(n).backgroundColor.startsWith('rgba'))).map(n=>n.id||n.className));
   assert.deepEqual(transparent,[],'light surfaces have opaque fills');
   assert.deepEqual(await readable('.nav-item,.orders-panel th,.order-number,.client-name,.client-sub,.date-separator span,.status-pill,.delivery-type-pill,.order-payment-cell,.time-cell,.entry-count,'+dashboardText),[],'light order contrast');
   assert.ok(await page.locator('.table-wrap').first().evaluate(n=>n.scrollWidth<=n.clientWidth+1),'all order cells fit at '+width);
   const colors=await page.evaluate(()=>{
    const fill=selector=>getComputedStyle(document.querySelector(selector)).backgroundColor;
    return ['created','assembled','pickup'].map(key=>[fill('.stats-grid .stat-'+key),fill('#ordersBody .status-'+(key==='pickup'?'pickup-waiting':key))]);
   });
   assert.equal(new Set(colors.map(([tile])=>tile)).size,3);
   for(const [tile,pill] of colors)assert.equal(tile,pill,'dashboard and rows use the same status colour');
  }
  await page.evaluate(()=>document.body.classList.add('dark-theme'));
  for(const width of [320,1440]){
   await page.setViewportSize({width,height:1000});
   for(const status of secondaryStatuses){
    await page.evaluate(status=>window.setStatusOrders([status,status]),status);
    assert.deepEqual(await mainStatusCards.evaluateAll(cards=>cards.map(card=>card.dataset.statKey)),mainStatusKeys);
    assert.equal(await page.locator('.stats-grid > .stat-card:visible').count(),4);
    assert.deepEqual(await visibleCounts(),{[status]:2});
    assert.equal(await page.locator('#ordersBody tr[data-order]').count(),status==='Камянское'?0:2);
    await page.evaluate(status=>window.setStatusOrders([status,status],status),status);
    assert.equal(await page.locator('#ordersBody tr[data-order]').count(),2);
   }
   await page.evaluate(statuses=>window.setStatusOrders(statuses),secondaryStatuses);
   assert.deepEqual(await visibleCounts(),Object.fromEntries(secondaryStatuses.map(status=>[status,1])));
   const mainBounds=await page.locator('.stats-grid').boundingBox();
   const cardBounds=await visibleSecondary.evaluateAll(cards=>cards.map(card=>{
    const {left,right,top,height}=card.getBoundingClientRect();
    return {left,right,top,height,overflow:card.scrollWidth>card.clientWidth+1};
   }));
   for(const card of cardBounds){
    assert.ok(card.top>=mainBounds.y+mainBounds.height-1,'additional cards sit below primary cards');
    assert.ok(card.left>=0&&card.right<=width+1&&!card.overflow,'additional card fits the viewport');
   }
   if(width===320)assert.ok(cardBounds.some(card=>card.top>=cardBounds[0].top+cardBounds[0].height-1),'additional cards wrap on mobile');

   await page.evaluate(()=>window.setStatusOrders(['Создан','Отгружен кладовщиком','Отменён']));
   assert.equal(await visibleSecondary.count(),0);
   assert.equal(await secondarySection.locator('#packedButton').isVisible(),true);
   await page.evaluate(()=>window.setOrderDefects([{kind:'system'},{kind:'viewed'},{kind:'comment'},{kind:'comment'},{kind:'defect'}],'Создан'));
  assert.equal(await page.locator('#ordersBody .entry-count').textContent(),'2','message badge only counts comments');
  await page.evaluate(()=>{document.body.classList.add('dark-theme');window.setStatusOrders(['Перенесен','Создан']);});
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:1000});
   const paint=selector=>page.locator(selector).first().evaluate(node=>getComputedStyle(node).backgroundColor);
   assert.equal(await paint('.secondary-stats button[data-stat-key="Перенесен"]'),'rgb(16, 21, 28)');
   assert.equal(await paint('#ordersBody tr.date-separator td'),'rgb(13, 17, 23)');
   assert.equal(await paint('#ordersBody tr.order-card-row'),'rgb(16, 21, 28)');
   if(width<=720)assert.equal(await paint('#ordersBody tr.order-card-row td'),'rgba(0, 0, 0, 0)');
  }
  await page.evaluate(()=>window.setStatusOrders([]));
   assert.equal(await visibleSecondary.count(),0);
   assert.equal(await secondarySection.locator('#packedButton').isVisible(),true);
   assert.equal(await page.locator('.inspection-stat-section').isHidden(),true);
   for(const id of ['inspectionPendingCard','inspectionCheckedCard','inspectionDefectsCard'])assert.equal(await page.locator('#'+id).isHidden(),true);
  }
  const paginatedStatuses=[...Array(23).fill('Перенесен'),'Ожидает оплаты','Создан'];
  await page.evaluate(statuses=>window.setStatusOrders(statuses,'all',2),paginatedStatuses);
  assert.equal(await page.locator('#ordersBody tr[data-order]').count(),5);
  assert.deepEqual(await visibleCounts(),{'Перенесен':23,'Ожидает оплаты':1});
  await page.evaluate(statuses=>window.setStatusOrders(statuses,'Создан'),paginatedStatuses);
  assert.equal(await page.locator('#ordersBody tr[data-order]').count(),1);
  assert.deepEqual(await visibleCounts(),{'Перенесен':23,'Ожидает оплаты':1});
  const defectsCard=page.locator('.stats-grid > [data-stat-key="order-defects"]');
  assert.equal(await page.locator('[data-stat-key="order-defects"]').count(),1);
  assert.equal(await page.locator('[data-stat-key="attention"]').count(),0);
  const readDefectStyle=()=>defectsCard.evaluate(async node=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const transitions=node.getAnimations({subtree:true}).filter(animation=>animation instanceof CSSTransition);
   await Promise.allSettled(transitions.map(transition=>transition.finished));
   const style=getComputedStyle(node);
   return {border:style.borderTopColor,background:style.backgroundColor,shadow:style.boxShadow};
  });
  for(const width of [390,1440])for(const dark of [false,true]){
   await page.setViewportSize({width,height:1000});
   await page.evaluate(dark=>document.body.classList.toggle('dark-theme',dark),dark);
   const inactiveStyle=await readDefectStyle();
   await page.evaluate(()=>window.setOrderDefects([], 'Дефект'));
   assert.equal(await page.locator('#statOrderDefects').textContent(),'1','the defect status is counted before history loads');
   await page.evaluate(()=>window.setOrderDefects([{kind:'defect'},{kind:'defect',decision:'Подтверждён'},{kind:'defect'}]));
   assert.equal(await page.locator('#statOrderDefects').textContent(),'1','multiple pending defects count as one order');
   assert.equal(await page.locator('#statOrderDefects').getAttribute('data-active'),'');
   const activeStyle=await readDefectStyle();
   assert.equal(activeStyle.border,dark?'rgb(201, 83, 96)':'rgb(150, 23, 44)');
   assert.equal(activeStyle.background,dark?'rgb(58, 35, 40)':'rgb(186, 36, 59)');
   assert.notEqual(activeStyle.shadow,inactiveStyle.shadow);
   assert.deepEqual(await readable('.stat-order-defects :is(.stat-label,strong,small)'),[],'active defect card text contrast');
   await page.evaluate(()=>window.setOrderDefects([{kind:'defect',decision:'Подтверждён'}]));
   assert.equal(await page.locator('#statOrderDefects').textContent(),'0');
   assert.equal(await page.locator('#statOrderDefects').getAttribute('data-active'),null);
   assert.deepEqual(await readDefectStyle(),inactiveStyle);
  }
  await page.evaluate(()=>window.setStatusOrders([]));
  await page.setViewportSize({width:1280,height:1000});await page.evaluate(()=>document.body.classList.remove('dark-theme'));await page.waitForTimeout(320);
  for(const [title,content,kind] of [['Новый заказ',form,''],['Заказ № 3188',order,''],['Клиенты',directory,'directory-modal'],['Личный чат','<div class="direct-chat-shell">'+chatBody+'</div>','chat-dialog direct-chat-dialog']]){
   await page.evaluate(({title,content,kind})=>{document.getElementById('modalTitle').textContent=title;document.getElementById('modalBody').innerHTML=content;document.querySelector('#modalBackdrop>.modal').className='modal '+kind;document.getElementById('modalFoot').innerHTML='<button class="secondary-button">Закрыть</button><button class="primary-button">Сохранить</button>';document.getElementById('modalBackdrop').hidden=false;},{title,content,kind});
   await page.waitForTimeout(350);assert.deepEqual(await inspect(),[],'dark surfaces in '+title);assert.deepEqual(await readable(lightThemeText),[],'dialog text contrast');
   await page.screenshot({path:path.join(os.tmpdir(),'warehouse-theme-dialog-'+(kind?'chat':title.startsWith('Заказ')?'order':'form')+'.png')});
  }
  await page.evaluate(markup=>{document.getElementById('modalBackdrop').hidden=true;const overlay=document.createElement('div');overlay.className='buyback-overlay';overlay.innerHTML=markup;document.body.append(overlay);document.getElementById('buybackSummary').innerHTML='<button class="buyback-chip"><span>В работе</span><b>8</b></button>';document.getElementById('buybackList').innerHTML='<div class="buyback-supplier-groups"><section class="buyback-supplier-group"><button class="buyback-supplier-toggle">Автодетали Плюс <small>2 товара</small></button><div class="buyback-supplier-items"><div class="buyback-card"><div><b class="buyback-article">APMA2506 × 2</b><p class="buyback-meta">Бампер передний · Принят 16.11.2026</p><div class="buyback-progress"><span style="width:25%"></span></div><span class="buyback-status">В работе</span></div><div class="buyback-actions"><button>Продан</button><button class="danger">Отменить</button></div></div></div></section></div>';},buybackMarkup);
  await page.waitForTimeout(350);for(const width of [1280,390]){await page.setViewportSize({width,height:1000});assert.deepEqual(await inspect(),[],'dark surfaces in buyback '+width);await page.screenshot({path:path.join(os.tmpdir(),'warehouse-theme-buyback-'+width+'.png')});}
  assert.deepEqual(errors,[]);console.log('PASS dashboard in both themes from 320px to 1920px, AMP divider behind mobile navigation, four status cards, red defect highlight, and light dialogs');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
}run().catch(error=>{console.error(error);process.exitCode=1;});
