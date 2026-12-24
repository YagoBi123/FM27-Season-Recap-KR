// node dev/checks/cases/ov_one_test.js [live dir]
// Actual app storage bridge + checklist events, mocked tagged /api/infm/config, no FM.
'use strict';
const assert = require('node:assert/strict');
const { fixture, fmKeys, source } = require('./ovm_test.js');
const marker = 'yagobi.ovOne.v1';

(async function() {
  const host = source('../src/Yagobi/Program.cs');
  const urls = [...host.matchAll(/\bOvNew\(\s*_home\s*\+\s*"([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(urls, ['?overlay=1','?overlay=1&ck=1','?overlay=1&st=1']);   // ov-stage-v1 (jacob 12-22): + the stage window for the web 정보판 · 비서 · 득점 카드
  assert.match(source('../src/Yagobi/Overlay.cs'), /\bKind\s*=>\s*_stWin\s*\?\s*"stage"\s*:\s*_ckWin\s*\?\s*"ck"\s*:\s*"chat"\s*;/);
  for (const file of ['mod-ovck.js','mod-stprefs.js','mod-fanchat.js']) {
    assert.doesNotMatch(source(file), /경기 숫자 줄|data-ovkside|data-stov="capStyle"/);
  }
  for (const file of ['mod-fanchat.js','mod-ybx.js']) {
    assert.doesNotMatch(source(file), /infmcoin|coinEvent|goalseq/);
  }
  const vm = require('node:vm');
  const YG = { mods:{}, esc:String, cleanName:String, loadJson:()=>({fold:{opp:true}}) };
  const document = { addEventListener(){}, createElement:()=>({}), head:{appendChild(){}} };
  const context = {window:{YG},document};
  vm.runInNewContext(source('mod-pptab.js'),context);
  vm.runInNewContext(source('mod-ppview.js'),context);
  const m = {live:true, hMen:[{name:'Alpha',rating:8.2},{name:'Bravo',_gone:true}],aMen:[{name:'Charlie'}]};
  const classic = YG.mods.pptab.deskHtml({},m,true);
  assert.match(classic,/Alpha[\s\S]*8\.2[\s\S]*Bravo[\s\S]*Charlie/);
  assert.equal(YG.mods.pptab.ovTick,undefined);
  assert.match(YG.mods.ppview.deskFour({},m,true),/<yg-pp-four>/);
  assert.doesNotMatch(source('mod-ppview.js'),/ov:grab|pp=1/);

  const events = {};
  const ui = {isConnected:true, addEventListener(k,fn){events[k]=fn;}, contains:()=>false,
    querySelector:()=>null, closest:()=>null};
  const reply = {cfg:{on:true,pieces:{coin:{on:true},bar:{on:true},cap:{on:true,mode:'pin'}}},txt:''};
  const ctx = {window:{YG,addEventListener(){}}, document:{...document,getElementById:()=>null},
    localStorage:{getItem:()=>null}, fetch:async()=>({ok:true,json:async()=>reply})};
  vm.runInNewContext(source('mod-infmset.js'),ctx);
  YG.mods.infmset.mount(ui);
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(Array.from(ui.innerHTML.matchAll(/data-ifs-pon="(\w+)"/g),m=>m[1]),fmKeys);
  assert.match(ui.innerHTML,/data-ifs-pon="info"[^>]* checked/);
  assert.match(ui.innerHTML,/data-ifs-pon="board"[^>]* checked/);
  for (const id of fmKeys) {
    const btn={closest:()=>btn,getAttribute:k=>({'data-ifs':'open','data-k':id})[k]};
    events.click({target:btn});
  }
  for (const key of ['board.gsq','board.gstrip','board.table','board.rot','cap.where']) {
    assert(ui.innerHTML.includes('data-k="'+key+'"'),key);
  }
  assert.doesNotMatch(ui.innerHTML,/cap\.(mode|urgent)|실험실|경기 숫자 줄|data-ifs-pon="(coin|bar|ft|ht|subq|lineup)"/);

  reply.cfg = {pieces:{info:{on:false,gsq:true,gstrip:false},scorer:{on:true}}};
  YG.mods.infmset.mount(ui);
  await new Promise(resolve=>setImmediate(resolve));
  assert.doesNotMatch(ui.innerHTML,/data-ifs-pon="info"[^>]* checked/);
  assert.match(ui.innerHTML,/data-ifs-pon="scorer"[^>]* checked/);
  assert.match(ui.innerHTML,/data-k="board.gsq"[^>]*data-v="1"[^>]*class="[^"]*\bon\b/);
  assert.match(ui.innerHTML,/data-k="board.gstrip"[^>]*data-v="0"[^>]*class="[^"]*\bon\b/);

  const legacy = {on:true, pp:true, goal:true, cap:true, gstrip:false, gsq:true};
  const x = await fixture({legacy, fj:true, master:false, fm:['mcard'], conflicts:1});
  assert.deepEqual(Array.from(x.YG.ovck.rows), ['on']);
  for (const key of ['cap','goal','pp','fj','strip','gslive']) assert.equal(x.YG.ovck.is(key), false, key);
  assert.equal(x.posts.length,3);   // ov-info2-v1: + one write turning the FM 안 정보판 on (6.x saves held a lab default false)
  assert.equal(x.cfg().ui.thin,false);
  assert.equal(x.cfg().extra,'keep');
  assert.equal(x.cfg().on,true);
  assert.deepEqual(fmKeys.filter(id => x.cfg().pieces[id].on).filter(id => id !== 'info' && id !== 'board'), ['cap','pp','goal','scorer','mcard']);
  assert.notEqual(x.cfg().pieces.info.on,true);   // info-rest-v1: an upgrade no longer switches the records box on
  assert.equal(x.cfg().pieces.board.on,true);
  assert.equal(x.cfg().pieces.board.gsq,true);
  assert.equal(x.cfg().pieces.board.gstrip,false);
  assert.equal(x.storage.get(marker),'1');

  x.click('k','cap');
  await x.advance();
  const before = structuredClone(x.cfg());
  assert(!before.pieces.cap.on);
  await x.YG.mods.ovck.migrate();
  assert.deepEqual(x.cfg(),before,'migration cannot restore a later manual opt-out');
  const reopened = await fixture({legacy, fj:true, storage:x.storage, cfg:before});
  assert.equal(reopened.posts.length,0);
  assert.equal(reopened.cfg().pieces.cap.on,false);
  reopened.click('all','off');
  await reopened.advance();
  assert.equal(reopened.web().on,false);
  assert(fmKeys.every(id => !reopened.cfg().pieces[id].on));
  reopened.click('all','on');
  await reopened.advance();
  assert(reopened.web().on);
  assert.deepEqual(reopened.cfg(),before);

  const off = await fixture({legacy:{pp:false,goal:false,cap:false},fm:['subcard']});
  assert.equal(off.posts.length,1);   // ov-info2-v1: web 위쪽 정보창 was still on → FM 안 정보판 on
  assert.deepEqual(fmKeys.filter(id=>off.cfg().pieces[id].on).filter(id => id !== 'info' && id !== 'board'), ['subcard']);
  assert.notEqual(off.cfg().pieces.info.on,true);
  assert.equal(off.cfg().pieces.board.on,true);
  const offInfo = await fixture({legacy:{pp:false,goal:false,cap:false,gslive:false},fm:['subcard']});
  assert.equal(offInfo.posts.length,0);
  assert.deepEqual(fmKeys.filter(id=>offInfo.cfg().pieces[id].on), ['subcard']);
  const allOff = await fixture({legacy:{on:false,pp:false,goal:false,cap:false}, fj:true, master:false,
    prev:{version:2,web:{on:true,goal:true},fm:{info:true}}});
  assert.equal(allOff.posts.length,0);
  assert.equal(allOff.cfg().on,false);
  assert.equal(allOff.storage.get(marker),'1');
  const fresh = await fixture({legacy:'empty',cfg:{}});
  assert.equal(fresh.posts.length,0);
  fresh.click('fold','1');
  assert.match(fresh.html(),/data-ovkrec="info" data-v="chat" class="on"/);   // rec-3way-v1: a clean profile has the 경기 기록 on top of the chat
  assert.match(fresh.html(),/data-ovkk="board"[^>]*aria-checked="true"/);
  const txt = await fixture({legacy,cfg:{},txt:'1 pktrack ppbody -subtheirs'});
  assert(txt.cfg().pieces.pktrack.on && !(txt.cfg().pieces.info||{}).on && txt.cfg().pieces.board.on);
  assert.equal(txt.cfg().pieces.subcard.theirs,false);
  assert(txt.cfg().pieces.pp.cols.includes('body'));

  for (const options of [{offline:true},{txt:'off'},{large:true},{conflicts:2}]) {
    const page = await fixture({legacy,...options});
    assert.equal(page.storage.has(marker),false,'do not consume migration on failure or hard-off');
    const retry = await fixture({legacy,storage:page.storage});
    assert(retry.posts.length >= 1 && retry.posts.length <= 2, 'import (+ ov-info2-v1 정보판 on once)');
    assert.equal(retry.storage.get(marker),'1');
    assert.equal(retry.storage.get('yagobi.ovOne.info2'),'1');
    assert.equal(retry.storage.get('yagobi.ovOne.board3'),'1');
  }
  console.log('PASS ov_one · chat + ck only · one-time import · conflicts & retry · all off / restore');
})().catch(err => { console.error(err); process.exitCode = 1; });
