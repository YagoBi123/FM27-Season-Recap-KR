'use strict';
{ const p=require('node:path').resolve(__dirname,'../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-fmfc.js'); if(!require('node:fs').existsSync(p)){ console.log('SKIP tlx_save: private mod-fmfc.js not present (jacob PC only)'); process.exit(0); } }
const assert=require('node:assert/strict'), fs=require('node:fs');
global.window=globalThis;
const source=fs.readFileSync(require.resolve('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/app.js'),'utf8');
const SC_ROLES=JSON.parse(source.match(/var SC_ROLES = (.*?);[\r\n]/)[1]);
const YG=window.YG={mods:{},SC_ROLES};
const data=new Map();
Object.defineProperty(global,'localStorage',{configurable:true,value:{
  getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
}});
// mod-tactic.js registers existing UI listeners. TLX itself runs without a DOM.
global.document={addEventListener(){},getElementById(){return {}},createElement(){return{}},head:{appendChild(){}}};
require('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-tactic.js');
delete global.document;
require('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-taclib.js');
require('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-tlx.js');
const {tlx:T,taclib:L}=YG.mods, B=YG.mods.tactic.tlx;
const mine=require('./tac_mine_bradford.json');
// Optional cross-patch test. Run with G1, G2 (private) and G3 in the same scratch tree.
require('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-fmfc.js');
const C=YG.mods.fmfc;
async function run(){
  const sent=[];
  window.chrome={webview:{postMessage(msg){
    assert(msg.startsWith('tac:fmf:야고비 '));
    const [name,b64]=msg.slice(8).split('\n');
    sent.push({name,bytes:Buffer.from(b64,'base64')});
    queueMicrotask(()=>window.yTacFmf(true,name,'test'));
  }}};
  const fm=T.fromFM(mine,L);
  for(const t of [fm,...Object.keys(L.files).map(k=>T.fromLib(k,L))]){
    const result=await T.saveFmf(t,'회귀 '+(t.libKey||'전술'));
    assert(result.ok,JSON.stringify(result));
    const v=sent.at(-1);
    assert((await C.check(v.bytes,t)).ok);
    assert.equal((await C.read(v.bytes)).name,v.name);
  }
  assert.equal(sent.length,32);
  T.setMentality(fm,'신중형');
  assert((await T.saveFmf(fm,'직접 선택',{baseBytes:sent[0].bytes})).ok);
  assert.equal((await C.read(sent.at(-1).bytes)).mentality,'신중형');
  const bad=structuredClone(fm);bad.ti.Tempo='99999999';
  assert.equal((await T.saveFmf(bad,'실패')).why,'write');
  const badPI=structuredClone(fm);T.setPI(badPI,'AM_L',['인식 불가']);
  assert.equal((await T.saveFmf(badPI,'실패')).why,'write');
  // Return an intact archive for a different mentality. G3 must check the exact bytes it posts.
  YG.mods.fmfc={...C,write:()=>new Uint8Array(sent[0].bytes)};
  const rejected=await T.saveFmf(fm,'잘못된 결과');
  assert.equal(rejected.why,'check');assert(rejected.diffs.length);
  assert.equal(sent.length,33);
  assert(!window.yTacFmf);
  console.log('PASS G1+G2+G3 real codec, mock WebView: Bradford + 31 plans + selected base, zero posts on 3 failures');
}
run().catch(e=>{console.error(e);process.exitCode=1});
