// node dev/checks/cases/ov_board_web_test.js [live dir]
// Actual editor, checklist, preview and caption relay. No network, real timers or game.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { fixture, source } = require('./ovm_test.js');
const once = 'yagobi.ovOne.board3', key = 'yagobi.capchat.v1';
const imported = new Map([['yagobi.ovOne.v1','1'], ['yagobi.ovOne.info2','1']]);

async function checklist() {
  const cfg = { on:true, ui:{ thin:true }, pieces:{
    board:{ on:false }, info:{ on:false, gstrip:false, gsq:true, rot:12, table:false },
    cap:{ on:true, urgent:'off', extra:11 }
  }};
  const x = await fixture({ legacy:{gslive:true}, storage:imported, cfg, conflicts:1 });
  const pcs = () => x.cfg().pieces;
  assert.equal(x.posts.length, 2);
  assert.equal(x.storage.get(once),'1');
  assert.equal(x.cfg().ui.thin,false);
  assert.equal(pcs().board.on,true);
  assert.deepEqual(pcs().info,cfg.pieces.info);
  assert.match(x.html(),/정보판 \(가운데 위\)/);
  assert.match(x.html(),/경기 기록 \(오른쪽 위\)/);
  x.click('d','info');
  assert.doesNotMatch(x.html(),/data-ovkboard/);
  x.click('d','board');
  assert.match(x.html(),/data-ovkboard="gsq" data-v="1" class="on"/);
  x.click('board','gstrip','1');
  x.click('board','gsq','0');
  x.click('k','board');
  await x.advance();
  assert.deepEqual(pcs().board,{on:false,gstrip:true,gsq:false});
  assert.deepEqual(pcs().info,cfg.pieces.info);
  x.click('d','cap');
  assert.match(x.html(),/data-ovkwhere="board" class="on"/);
  for (const where of ['chat','solo','board','chat']) {
    x.click('where',where);
    await x.advance();
    assert.deepEqual(pcs().cap,{ ...cfg.pieces.cap, where });
    assert.equal(pcs().board.on,false);
    assert.equal(Array.from(x.html().matchAll(/data-ovkwhere="\w+" class="on"/g)).length,1);
    assert(x.html().includes('data-ovkwhere="'+where+'" class="on"'));
  }
  const saved = await fixture({legacy:{gslive:true}, storage:x.storage, cfg:x.cfg()});
  assert.equal(saved.posts.length,0);
  assert.equal(saved.cfg().pieces.board.on,false);
  const old = {on:true,pieces:{info:{on:true}}};
  const off = await fixture({legacy:{gslive:false},storage:imported,cfg:old});
  assert.equal(off.cfg().pieces.board.on,false);
  assert.deepEqual(off.cfg().pieces.info,old.pieces.info);
  const txt = await fixture({legacy:{on:true,gslive:false},cfg:{}});
  assert.equal(txt.cfg().pieces.board.on,false,'TXT-only import respects old strip opt-out');
  const restored = await fixture({legacy:{on:false},storage:imported,
    cfg:{on:true,pieces:{info:{on:false},cap:{on:false}}},
    prev:{version:3,on:true,fm:{on:true,pieces:{info:true}}}});
  assert.equal(restored.cfg().pieces.board.on,false,'saved R2 all-off');
  restored.click('all','on'); await restored.advance();
  assert.equal(restored.cfg().pieces.info.on,true);
  const disabled = await fixture({legacy:{gslive:true},storage:imported,cfg:{...old,on:false}});
  assert.equal(disabled.posts.length,0);
  const retry = await fixture({legacy:{gslive:true},storage:imported,offline:true});
  assert(!retry.storage.has(once));
  const back = await fixture({prev:{on:false,gslive:true}});
  back.click('all','on'); await back.advance();
  assert(back.cfg().pieces.board.on && !back.cfg().pieces.info.on);
}

function addonDestination() {
  const code = source('app.js');
  const start = code.indexOf('function ovCaptionOn()'), end = code.indexOf('function capWorthy(',start);
  assert(start>=0 && end>start);
  let pieces, enabled;
  const ctx = {localStorage:{getItem:()=>pieces}, ovCfg:()=>({on:enabled})};
  vm.runInNewContext(code.slice(start,end),ctx);
  for (const [pcs,on,wanted] of [[',cap,',false,true],[',capchat,',true,true],
    [',capchat,',false,false],[',capother,',true,false],[null,true,false]]) {
    pieces=pcs; enabled=on;
    assert.equal(ctx.ovCaptionOn(),wanted);
  }
}

function preview() {
  const frame = { clientWidth:640, style:{setProperty(){},getPropertyValue:()=>''} };
  const nodes = { '.ifp-frame':frame, '.ifp-play':{setAttribute(){}}, '.ifp-title':{setAttribute(){}},
    '.ifp-layer':{}, '.ifp-foot':{} };
  const cls = {add(){},toggle(){}}, querySelector = k=>nodes[k];
  frame.querySelector = querySelector;
  const host = {closest:()=>null,classList:cls,appendChild(el){el.parentNode=this;}};
  const window = {}, document = {getElementById:()=>null,head:{appendChild(){}},
    createElement:()=>({querySelector,classList:cls})};
  vm.runInNewContext(source('mod-infmprev.js'),{window,document,ResizeObserver:class{observe(){}},setTimeout(){},clearTimeout(){}});
  const pieces = {board:{on:true},info:{on:true},cap:{on:true},goal:{on:true}};
  const layer = () => nodes['.ifp-layer'].innerHTML;
  function draw(where) {
    pieces.cap.where = where;
    window.YgInfmPrev.draw(host,{on:true,pieces},{},undefined,'cap');
    const h = layer();
    assert(h.includes('data-ifp="info"') && h.includes('경기 기록'));
    assert.equal(h.includes('data-ifp="board"'),pieces.board.on);
    assert.equal((h.match(/class="ifp-caption"/g)||[]).length,where === 'chat' ? 0 : 1);
    return h;
  }
  assert.doesNotMatch(draw('board'),/data-ifp="cap"/);
  assert.match(draw('solo'),/data-ifp="cap" data-place="bc"/);
  assert.doesNotMatch(draw('chat'),/data-ifp="cap"/);
  pieces.board.on = false;
  assert.match(draw('board'),/data-ifp="cap" data-place="tc"/);
  pieces.board.on = true;
  draw('board');
  nodes['.ifp-play'].onclick();
  assert.doesNotMatch(layer(),/data-ifp="board"|ifp-caption/);
  assert.match(layer(),/data-ifp="info"/);
}

function relay() {
  let now = 1000000, serial = 0, feed, where = 'board', card, words = ['cap'];
  const handlers = {}, timers = new Map(), store = new Map();
  const m = { date:'2026-09-01', home:'Home', away:'Away', live:true }, mid = [m.date,m.home,m.away].join('|');
  const localStorage = { getItem:k=>store.get(k) || null, setItem(k,v){store.set(k,v);}, removeItem(k){store.delete(k);} };
  const list = { appendChild(el) { assert(!card); card=el; el.parentNode=list; } };
  const host = {querySelector:k=>k==='.ovf-list'?list:null};
  const listen = (k,fn) => {handlers[k]=fn;};
  const line = {style:{},clientHeight:18};
  const document = {hidden:false,addEventListener:listen,head:{appendChild(){}},
    createElement:()=>({lastElementChild:{lastElementChild:{firstElementChild:line}},
      remove(){if(card===this)card=null;},animate(){return {cancel(){}};}})};
  const Y = {mods:{},loadJson:()=>feed,coachAv:()=>'<span class="co-av co-def"></span>'};
  const ctx = {window:{YG:Y,addEventListener:listen},Y,document,localStorage,S:{on:true},
    matchKey:()=>mid,hasWord:w=>words.includes(w),liveMatchOf:()=>m,ntSpoilHolding:()=>false,minuteLabel:()=>'61′',
    Date:class extends Date{static now(){return now;}},
    setTimeout(fn,delay){timers.set(++serial,{at:now+delay,fn});return serial;},clearTimeout:id=>timers.delete(id)};
  vm.createContext(ctx);
  const push = source('mod-infm.js');
  assert.match(push,/if \(!hasWord\('capchat'\)\) collectCaption/);
  const start = push.indexOf('var CAP ='), end = push.indexOf('function cancelGoal(',start);
  assert(start >= 0 && end > start);
  vm.runInContext(push.slice(start,end),ctx);
  const chat = source('mod-chatcaption.js');
  vm.runInContext(chat,ctx);
  Y.mods.chatcaption.sync(host,mid);
  function beat(value=where) {
    where = value;
    words = value === 'chat' ? ['capchat'] : ['cap'];
    ctx.relayChatCaption({},now+2200);
    handlers.storage({key});
    const out = [];
    if (!words.includes('capchat')) ctx.collectCaption({},now,out);
    assert.equal(out.length + Number(!!card),1,'one active destination for '+where);
    if (where === 'chat') { assert(card);return line.textContent; }
    assert(!store.has(key));
    return out[0].sub;
  }
  function advance(ms) {
    now += ms;
    for (const [id,t] of timers) if (t.at <= now) {timers.delete(id);t.fn();}
  }
  feed = {id:mid,at:now,ev:{text:'<plain text>'}};
  for (const place of ['board','chat','solo','chat']) assert.equal(beat(place),feed.ev.text);
  assert(!card.innerHTML.includes('<plain text>'));
  assert(card.innerHTML.includes('비</span>'));
  advance(100);
  feed = {id:mid,at:now,ev:{text:'주의',k:'injury',player:'A',tone:'r'}};
  assert.equal(beat(),'주의');
  assert(card.className.includes('urgent'));
  advance(100);
  feed = {id:mid,at:now,ev:{text:'새 소식'}};
  for(const place of ['board','solo','chat']) assert.equal(beat(place),'주의');
  document.hidden = true; handlers.visibilitychange(); assert(!card);
  document.hidden = false; handlers.visibilitychange(); assert(card);
  Y.mods.chatcaption.sync(host,'other'); assert(!card);
  Y.mods.chatcaption.sync(host,mid); assert(card);
  advance(2201); assert(!card,'suspended publisher cannot leave a stale chat caption');
  handlers.visibilitychange(); assert(!card);
  advance(3900); assert.equal(beat(),'새 소식');
  assert(!card.className.includes('urgent'));
  ctx.S.on=false; ctx.relayChatCaption({},now+2200); handlers.storage({key});
  assert(!card && !store.has(key));
}

(async()=>{
  await checklist(); preview(); relay(); addonDestination();
  console.log('PASS ov_board_web · independent migration · board/chat/solo · GOAL · urgent · lease expiry');
})().catch(e=>{console.error(e);process.exitCode=1;});
