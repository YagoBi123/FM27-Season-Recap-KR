// Node 18+; no actual codec, desktop app, game, DOM, network or file save.
'use strict';
const assert = require('node:assert/strict');
global.window = globalThis;
const app = require('node:fs').readFileSync(require.resolve('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/app.js'),'utf8');
const y = window.YG = {mods:{}, SC_ROLES:JSON.parse(app.match(/var SC_ROLES = (.*?);[\r\n]/)[1])};
// Existing lab registers UI listeners when loaded. The module under test has no document.
Object.defineProperty(global,'localStorage',{configurable:true,value:{getItem(){return null;}}});
global.document = {addEventListener(){},createElement(){return{}},head:{appendChild(){}},getElementById(){return {}}};
require('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-tactic.js');
delete global.document;
require('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-taclib.js');
require('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-tlx.js');
const lib = y.mods.taclib, api = y.mods.tlx, save = api.saveFmf;
const t = api.fromLib('4231p', lib);
const bytes = k => Uint8Array.from(Buffer.from(lib.files[k].b64,'base64'));
const step = () => new Promise(resolve => setImmediate(resolve));
const sent = [], legacy = [];
function host(text) {
  const [head,data,...rest] = text.split('\n');
  assert.equal(rest.length,0);
  assert.match(head,/^tac:fmf:야고비 /);
  sent.push({name:head.slice(8), data});
}
const ok = () => ({ok:true,diffs:[]});
const codec = {read(){ throw Error('unused'); }, write:(_t,b) => b, check:ok};
async function run() {
  assert.deepEqual(await save(t,'T'),{ok:false,why:'nocodec'});
  window.chrome = {webview:{postMessage:host}};
  y.mods.fmfc = codec;
  const problem = ['공 미소유 시 · 오른쪽 풀백'];
  assert.equal((await save({...t,slots:t.slots.slice(1)},'T')).why,'model');
  const odd = JSON.parse(JSON.stringify(t));
  odd.slots[0].oopRole = 'n_missing';
  assert.equal((await save(odd,'T')).why,'model');
  odd.slots[0].oopRole = odd.slots[0].ipRole;
  assert.equal((await save(odd,'T')).why,'model');
  assert.equal((await save({...t,form:'9-1'},'T')).why,'nobase');
  assert.equal((await save(t,'T',{key:'433m'})).why,'nobase');
  assert.equal((await save(t,'T',{baseBytes:null})).why,'nobase');
  assert.equal((await save(t,'T',new Uint8Array(500))).why,'nobase');
  for (const x of [new Uint8Array(199), new Uint8Array(16385), new Uint8Array(500), null]) {
    y.mods.fmfc = {...codec, write:()=>x};
    assert.equal((await save(t,'T')).why,'bytes');
  }
  y.mods.fmfc = {...codec, async write(){ throw Object.assign(Error('검증 실패'),{diffs:problem}); }};
  const fail = await save(t,'T');
  assert.equal(fail.why,'write');
  assert.deepEqual(fail.diffs,problem);
  for (const x of [{ok:false,diffs:problem},{ok:true,diffs:problem},{ok:true},undefined]) {
    y.mods.fmfc = {...codec, check:async()=>x};
    assert.equal((await save(t,'T')).why,'check');
  }
  assert.equal(sent.length,0);
  console.log('PASS G3 rejection: absent codec, model, shape, explicit base, sizes, header, write error, check failure');

  const first = window.yTacFmf = (...a) => legacy.push(['first',...a]);
  let captured;
  const oldMind = t.mentality;
  y.mods.fmfc = {...codec,
    async write(m,b,n) { captured = n; m.mentality = '바뀜'; return b; },
    async check(b,m) { assert.equal(m.mentality,oldMind); b[0]=0; return ok(); }};
  const p = save(t,'야고비 두\n번째:전술.fmf');
  await step();
  assert.equal(sent.length,1);
  assert.equal(sent[0].name,'야고비 두 번째 전술');
  assert.equal(captured,sent[0].name);
  assert.equal(sent[0].data,lib.files['4231p'].b64);
  assert.equal(t.mentality,oldMind);
  assert.equal((await save(t,'중복')).why,'busy');
  window.yTacFmf(true,'원터치1','OK');
  const last = window.yTacFmf = (...a) => legacy.push(['last',...a]);
  window.yTacFmf(false,'원터치2','x');
  window.yTacFmf(true,captured,'경로');
  assert.deepEqual(await p,{ok:true,name:captured,msg:'경로'});
  assert.notEqual(window.yTacFmf,first);
  assert.equal(window.yTacFmf,last);
  assert.deepEqual(legacy,[['first',true,'원터치1','OK'],['last',false,'원터치2','x']]);
  console.log('PASS G3 bridge: immutable snapshot, checked bytes, raw name, WebView2, concurrent save, both legacy orders');

  y.mods.fmfc = codec;
  delete window.yTacFmf;
  y.hostMessage = msg => { host(msg); window.yTacFmf(false,sent.at(-1).name,'저장 실패'); return true; };
  const r = await save(t,'가'.repeat(55)+'🐝끝',{key:'4231m'});
  assert.equal(r.why,'host');
  assert.equal(r.msg,'저장 실패');
  assert.equal(r.name,'야고비 '+'가'.repeat(55));
  assert.equal(sent.at(-1).data,lib.files['4231m'].b64);
  assert.equal('yTacFmf' in window,false);
  const own = bytes('4231c'), reference = own.slice();
  y.mods.fmfc = {...codec,write:(_t,b)=>{b[10]^=1; return b;}};
  await save(t,lib.files['4231c'].name,own.buffer);
  assert.deepEqual(own,reference);
  assert.equal(sent.at(-1).name,lib.files['4231c'].name+' 편집');
  reference[10]^=1;
  assert.deepEqual(Buffer.from(sent.at(-1).data,'base64'),Buffer.from(reference));
  y.mods.fmfc = codec;
  y.hostMessage = () => false;
  assert.equal((await save(t,'S')).why,'nohost');
  assert.equal(sent.length,3);
  y.hostMessage = () => { throw Error('fail'); };
  assert.equal((await save(t,'S')).why,'send');
  assert.equal('yTacFmf' in window,false);
  console.log('PASS G3 host: error result, title limits, explicit key, user bytes, no double post, cleanup');

  delete y.hostMessage;
  delete y.mods.taclib;
  let loads = 0;
  y.loadMod = (name,done) => { assert.equal(name,'taclib'); loads++; y.mods.taclib=lib; done(); };
  const load = save(JSON.parse(JSON.stringify(t)),'불러오기');
  await step();
  assert.equal(loads,1);
  window.yTacFmf(true,'야고비 불러오기','');
  assert.equal((await load).ok,true);
  // Only the selected input can be a large v8 'fmf.' archive. The bridge still requires 'afe.'.
  const imported = new Uint8Array(524288);
  imported.set([2,1,102,109,102,46,8]);
  const originalOutput = bytes('4231m');
  y.mods.fmfc = {...codec, write:(_,b)=>{assert.deepEqual(b,imported); return originalOutput;}};
  y.hostMessage = msg => { host(msg); window.yTacFmf(true,sent.at(-1).name,''); return true; };
  assert.equal((await save(t,'개인',{baseBytes:imported})).ok,true);
  assert.equal(sent.at(-1).data,lib.files['4231m'].b64);
  const count = sent.length;
  assert.equal((await save(t,'초과',new Uint8Array(524289))).why,'nobase');
  const bad = imported.slice(0,512); bad[6] = 7;
  assert.equal((await save(t,'버전',bad)).why,'nobase');
  y.mods.fmfc = codec;
  assert.equal((await save(t,'형식',imported.slice(0,512))).why,'bytes');
  assert.equal(sent.length,count);
  for (const k of Object.keys(lib.files)) {
    const model = api.fromLib(k,lib);
    assert.equal((await save(model,k)).ok,true,k);
    assert.equal(sent.at(-1).data, lib.files[k].b64,k);
  }
  delete y.hostMessage;
  console.log('PASS G3 input: selected v8 fmf. up to 512 KiB, strict afe. output, '+Object.keys(lib.files).length+' presets');
  const before = global.setTimeout;
  let calls = 0;
  global.setTimeout = cb => { calls++; queueMicrotask(cb); };
  try {
    const late = await save(t,'늦음');
    assert.equal(late.why,'timeout');
    assert.equal('yTacFmf' in window,false);
    const n = sent.length;
    assert.equal((await save(t,'늦음')).why,'stale');
    assert.equal(sent.length,n);
    y.state = {data:{liveMatch:{match:{done:false}}}};
    const match = save(t,'이번');
    await step();
    window.yTacFmf(true,'야고비 늦음','late');
    window.yTacFmf(true,'야고비 이번','now');
    assert.equal((await match).msg,'now');
    assert.equal(calls,1);
  } finally { global.setTimeout=before; }
  console.log('PASS G3 lifecycle: lazy library, timeout, late reply isolation, zero match timers');
}
process.exitCode=1;
run().then(() => { process.exitCode=0; }).catch(e => { console.error(e); });
