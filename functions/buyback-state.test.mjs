import test from 'node:test';
import assert from 'node:assert/strict';
import {buybackPhase,buybackIsCritical,buybackStockPatch} from '../buyback-state.mjs';
import {explainBuybackItem} from '../buyback-explanation.mjs';
const now=new Date(2026,10,12,12);
test('only an active lot between days 10 and 13 lights the critical indicator',()=>{
 for(const [date,phase]of [['2026-11-12','active'],['2026-11-06','approaching'],['2026-11-02','critical'],['2026-10-30','critical'],['2026-10-29','expired'],['2026-10-01','expired']]){
  const row={status:'active',receivedAt:date};assert.equal(buybackPhase(row,now),phase);assert.equal(buybackIsCritical(row,now),phase==='critical');
 }
 for(const status of ['expired','stocked','sold','returned','cancelled','shipped'])assert.equal(buybackIsCritical({status,receivedAt:'2026-11-02'},now),false,status);
 assert.equal(buybackIsCritical({status:'active',receivedAt:'invalid'},now),false);
});
test('midnight expires an active critical lot even before the server status refresh',()=>{
 const row={status:'active',receivedAt:'2026-10-30'};assert.equal(buybackIsCritical(row,new Date(2026,10,12,23,59)),true);assert.equal(buybackIsCritical(row,new Date(2026,10,13,0,1)),false);
});
test('stock acceptance records its actor and does not reset the receipt date or count toward timed stock',()=>{
 const row={article:'A',quantity:2,receivedAt:'2026-10-01',status:'expired'},stocked={...row,...buybackStockPatch({uid:'accountant',name:'Анна'},'2026-11-12')};
 assert.equal(stocked.receivedAt,row.receivedAt);assert.equal(stocked.stockedBy,'accountant');assert.equal(buybackPhase(stocked,now),'stocked');
 const info=explainBuybackItem(stocked,[stocked]);assert.equal(info.available,0);assert.equal(info.stocked,2);assert.match(info.detail,/Срок возврата закрыт/);
});

test('inventory index combines normalized SKUs across all filters and refreshes after sales',async()=>{
 const {indexBuybackQuantities}=await import('../buyback-explanation.mjs');
 const rows=['active','sold','expired','stocked','returned','cancelled','active'].map((status,i)=>({status,quantity:i+1,article:i===6?'FP2':i%2?'ＦＰ 1':'fp-1'}));
 const totals=indexBuybackQuantities(rows);
 assert.deepEqual(totals.get('FP1'),{available:4,sold:2,stocked:4});
 assert.equal(explainBuybackItem(rows[6],totals).available,7);
 rows[0].status='sold';
 assert.equal(explainBuybackItem(rows[0],indexBuybackQuantities(rows)).sold,3);
 assert.equal(totals.get('FP1').sold,2);
});

test('hidden inventory skips cards, only linked explanations repaint and empty search unsubscribes',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const source=readFileSync(new URL('../buyback.js',import.meta.url),'utf8');
 const items=['a','b','a'].map((orderId,i)=>({id:String(i),article:'FP'+i,quantity:1,status:'active',receivedAt:'2026-01-01',orderId}));
 const listeners=new Map(),nodes={},elements={};
 const $=id=>elements[id]??={dataset:{},querySelectorAll:()=>[]};
 const overlay={hidden:true,querySelectorAll:selector=>selector==='[data-buyback-explanation]'?
  Array.from($('buybackList').innerHTML.matchAll(/data-buyback-explanation="(\d+)"/g),([,id])=>nodes[id]={dataset:{buybackExplanation:id}}):[]};
 const context={...await import('../buyback-state.mjs'),...await import('../buyback-explanation.mjs'),
  $,overlay,items,sortedBuybackItems:items,hasBuybackAccess:true,selectedStatus:'expired',selectedSupplier:'',selectedSearch:'',
  buybackSupplierNames:[],buybackSearchCache:new WeakMap(),visibleBuybackCount:100,db:{},doc:(_,type,id)=>id,
  onSnapshot(id,cb){listeners.set(id,cb);return()=>listeners.delete(id)}};
 runInNewContext(source.slice(source.indexOf('function elapsedDays('),source.indexOf('let buybackHistoryEntry=')),context);
 context.render();
 assert.equal(elements.buybackList,undefined);
 overlay.hidden=false;context.render();
 assert.equal(listeners.size,2);
 listeners.get('a')({exists:()=>true,data:()=>({number:'42',status:'Собран'})});
 assert.match(nodes[0].innerHTML,/42/);
 assert.match(nodes[2].innerHTML,/42/);
 assert.equal(nodes[1].innerHTML,undefined);
 context.selectedSearch='missing';context.render();
 assert.equal(listeners.size,0);
});
