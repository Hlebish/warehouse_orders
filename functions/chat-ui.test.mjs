import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {validChatPhotos,chatDay,chatTime} from '../chat-ui.mjs';
const require=createRequire(import.meta.url),{directPushEventId}=require('./direct-push-id');
test('chat selection accepts camera images and rejects an oversized batch without silently dropping photos',()=>{
 const image={type:'image/jpeg',size:1000};
 assert.equal(validChatPhotos(Array(5).fill(image)),'');
 assert.match(validChatPhotos(Array(6).fill(image)),/пяти/);
 assert.match(validChatPhotos([{type:'application/pdf',size:10}]),/изображения/);
 assert.match(validChatPhotos([{type:'image/png',size:8*1024*1024+1}]),/8 МБ/);
});
test('chat dates accept both legacy string dates and Firestore timestamps',()=>{
 const value='2026-11-12T10:05:00Z',timestamp={toDate:()=>new Date(value)};
 assert.equal(chatDay(timestamp),chatDay(value));assert.equal(chatTime(timestamp),chatTime(value));assert.equal(chatTime(null),'…');
});
test('retries of a private-message notification retain the event identity and keep other messages distinct',()=>{
 const id=directPushEventId('a__b','message','a','b');
 assert.equal(directPushEventId('a__b','message','a','b'),id);
 for(const args of [['a__b','other','a','b'],['a__c','message','a','c'],['a__b','message','b','a']])assert.notEqual(directPushEventId(...args),id);
});

import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function groupChat(){
 const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const section=(start,end)=>{const i=source.indexOf(start),j=source.indexOf(end,i);assert.ok(i>=0&&j>i,start);return source.slice(i,j);};
 const box={scrollTop:0,scrollHeight:600,clientHeight:600,querySelector:()=>null,querySelectorAll:()=>[],mentionVisibility:{update(){},refresh(){}}};
 const nodes={chatMessages:box,chatFilter:{value:'chat'},chatReplyPreview:{hidden:true}};
 const noop=()=>{};
 let emit,options;
 const ctx=vm.createContext({
  signedInUser:{uid:'me'},viewerId:'me',groupBox:box,sourceToFocus:'',recentChatQuery:{},
  onSnapshot:(q,opts,listener)=>{options=opts;emit=typeof opts==='function'?opts:listener;},
  state:{orders:[]},chatFilterText:'',chatFilterMode:'chat',chatPendingScrollRestore:null,
  chatMessages:[],olderChatMessages:[],pendingGroupMessages:new Map(),chatReplyTo:null,
  chatOldestCursor:null,chatLegacyHistoryLoaded:true,hasOlderChatMessages:false,
  $:id=>nodes[id],esc:String,fmtDateTime:String,chatTime,chatDay,decoratePhotoSharing:noop,
  markChatMessagesRead:noop,requestAnimationFrame:noop,mentionVisibility:box.mentionVisibility
 });
 vm.runInContext([
  section('function normalizeChatMessageDoc(', 'async function loadOlderChatMessages('),
  section('function startChatReply(', 'function chatMentionSuggestions('),
  section('async function toggleChatLike(', 'async function copyChatMessage('),
  section('function renderChatMessages(', 'function sendChatMessage('),
  section('function isAddressedGroupMessage(', 'function confirmGroupMessageRead('),
  section('let receivedSnapshot=false;', '  chatUnsubscribe=()=>')
 ].join('\n'),ctx);
 const doc=(id,authorId,pending=false,extra={})=>({
  id,metadata:{hasPendingWrites:pending},
  data:opts=>({authorId,text:id,createdAt:new Date(123),readBy:[authorId],...extra,
   ...(extra.createdAt===null&&opts?.serverTimestamps==='estimate'?{createdAt:new Date(456)}:{})})
 });
 return {ctx,box,options,doc,nodes,show:(docs,changes=docs)=>emit({docs,docChanges:()=>changes,metadata:{fromCache:false}})};
}

test('an incoming read receipt, reaction or edit never replaces the group actions with a sending label',()=>{
 const {doc,box,show,options,ctx}=groupChat();
 const own=doc('first','me');
 show([own]);
 show([doc('second','peer'),own]);
 show([doc('second','peer',true,{readBy:['peer','me']}),doc('first','me',true,{editedAt:'now'})]);
 assert.doesNotMatch(box.innerHTML,/Отправляется/);
 assert.match(box.innerHTML,/toggle-chat-like:second/);
 assert.match(box.innerHTML,/reply-chat:second/);
 assert.match(box.innerHTML,/edit-chat:first/);
 assert.equal(options.includeMetadataChanges,true);
 show([doc('second','peer',false,{readBy:['peer','me']}),own],[]);
 assert.equal(ctx.findChatMessage('second').hasPendingWrites,false);
 show([doc('urgent','peer',true,{isUrgent:true,likes:['me']})]);
 assert.match(box.innerHTML,/ack-urgent-chat:urgent/);
 assert.match(box.innerHTML,/chat-like-button active/);
});
test('the unconfirmed outgoing bubble stays unique and gets its controls when the timestamp settles',()=>{
 const {doc,box,show,ctx}=groupChat();
 ctx.pendingGroupMessages.set('new',{id:'new',authorId:'me',text:'new',source:'chat-message',sending:true,hasPendingWrites:true});
 show([doc('new','me',true,{createdAt:null}),doc('other','peer',true)]);
 assert.equal(box.innerHTML.match(/Отправляется/g)?.length,1);
 assert.equal(box.innerHTML.match(/data-group-message-id="new"/g)?.length,1);
 assert.doesNotMatch(box.innerHTML,/toggle-chat-like:new/);
 assert.match(box.innerHTML,/toggle-chat-like:other/);
 show([doc('new','me'),doc('other','peer')]);
 assert.doesNotMatch(box.innerHTML,/Отправляется/);
 assert.match(box.innerHTML,/toggle-chat-like:new/);
 assert.equal(ctx.pendingGroupMessages.size,0);
});
test('an older group message accepts a reply and does not duplicate when included in the live window',()=>{
 const {ctx,doc,box,show,nodes}=groupChat();
 ctx.olderChatMessages.push(ctx.normalizeChatMessageDoc(doc('old','peer')));
 ctx.startChatReply('old');
 assert.equal(ctx.chatReplyTo?.id,'old');
 assert.equal(nodes.chatReplyPreview.hidden,false);
 show([doc('old','peer')]);
 assert.equal(box.innerHTML.match(/data-group-message-id="old"/g)?.length,1);
});
test('new live arrivals keep the previous 50th message available for likes and replies',async()=>{
 const {ctx,doc,box,show}=groupChat();
 const rows=Array.from({length:51},(_,i)=>doc('item'+i,'peer',false,{createdAt:new Date(1000+i)}));
 show(rows.slice(0,50).reverse());
 box.scrollTop=130;box.scrollHeight=2000;
 show(rows.slice(1).reverse());
 assert.equal(box.scrollTop,130);
 assert.equal(ctx.olderChatMessages.length,1);
 assert.equal(ctx.findChatMessage('item0').id,'item0');
 assert.equal(box.innerHTML.match(/data-group-message-id=/g)?.length,51);
 Object.assign(ctx,{db:{},doc:()=>0,arrayUnion:id=>[id],profileName:'worker',queuePush:async()=>{},
   runTransaction:async(_,fn)=>fn({get:async()=>rows[0],update(){}})});
 rows[0].exists=()=>true;
 await ctx.toggleChatLike('item0');
 assert.match(box.innerHTML,/chat-like-button active" data-action="toggle-chat-like:item0"/);
});
