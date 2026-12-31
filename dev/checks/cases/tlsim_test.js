'use strict';
// node dev/checks/cases/tlsim_test.js [live-dir | mod-tlsim.js | repo-root]
// Runs the actual browser worker source in an isolated Node worker thread.
const assert = require('node:assert/strict');
const { Worker } = require('node:worker_threads');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
// The suite supplies a directory. Keep the direct module path for isolated Worker runs.
const entry=path.resolve(process.argv[2] || path.join(__dirname,'../../..'));
const file=!fs.statSync(entry).isDirectory() ? entry :
  fs.existsSync(path.join(entry,'mod-tlsim.js')) ? path.join(entry,'mod-tlsim.js') :
  path.join(entry,'ai/SeasonRecapAI/live/mod-tlsim.js');
const script=fs.readFileSync(file,'utf8');
assert(Buffer.byteLength(script,'utf8') <= 200000);
const blobs = new Map();
let starts=0, active=0, peak=0, workerError;
const urls={
 createObjectURL(blob) { const url='blob:test'+starts; blobs.set(url,blob); return url; },
 revokeObjectURL(url) { assert(blobs.delete(url)); }
};
class WebWorker {
 constructor(url) {
  this.blob=blobs.get(url);
  assert(this.blob);
  starts++; active++; peak=Math.max(peak,active);
 }
 async postMessage(data) {
  const source=await this.blob.text();
  this.worker=new Worker(
   'const {parentPort}=require("node:worker_threads");'+
   'global.self={postMessage:v=>parentPort.postMessage(v)};\n'+source+
   '\nparentPort.once("message", data=>self.onmessage({data}));', {eval:true});
  this.worker.once('message',data=>this.onmessage({data}));
  this.worker.once('error',err=>{workerError=err;this.onerror(err);});
  this.worker.postMessage(data);
 }
 terminate(){active--; if(this.worker)this.worker.terminate();}
}
// Minimal G1 roleEnglish and tiOptions fixtures. No WebView, network, game or storage.
const roleNames={
 n_bpgk:'Ball-Playing Goalkeeper',n_skp:'Sweeper Keeper',n_wbip:'Wing-Back',n_fb:'Full-Back',
 n_bpcb:'Ball-Playing Centre-Back',n_cb:'Centre-Back',n_fbip:'Full-Back',n_pfb:'Pressing Full-Back',
 n_dmip:'Defensive Midfielder',n_dm:'Defensive Midfielder',n_dlp:'Deep-Lying Playmaker',n_ddm:'Dropping Defensive Midfielder',
 n_if:'Inside Forward',n_wm:'Wide Midfielder',n_fr:'Free Role',n_am:'Attacking Midfielder',n_wgip:'Winger',
 n_chf:'Channel Forward',n_cf:'Centre Forward',n_wf:'Wide Forward'
};
const options={
 PassingDirectness:['아주 짧게','짧게','보통','더 다이렉트하게','훨씬 더 다이렉트하게'],
 Tempo:['더욱 낮게','낮게','보통','높게','더욱 높게'], TacticWidth:['매우 좁게','좁게','보통','넓게','매우 넓게'],
 DefensiveLine:['더욱 낮게','낮게','보통','높게','더욱 높게'], AttackingTransition:['진형 유지','보통','역습'],
 SupportingRuns:['균형','왼쪽 오버랩','오른쪽 오버랩','양쪽 측면 오버랩'], DefensiveTransition:['재정비','보통','역압박'],
 PassReception:['발밑으로 패스','균형','공간 침투 패스'], Patience:['얼리 크로스','보통','침착하게 골 찬스 창출'],
 Dribbling:['자제','균형','장려'],ShotsFromDistance:['자제','균형','장려']
};
const tlx={ mentalityOptions:()=>['극단적 수비형','수비형','신중형','균형','지배형','공격형','극단적 공격형'].map(key=>({key})), roleEnglish:k=>roleNames[k]||'', tiOptions:k=>(options[k]||[]).map(key=>({key})) };
const YG={mods:{tlx}}, win={YG, Worker:WebWorker, Blob, URL:urls};
const noTimer=()=>{throw Error('no timer permitted')};
vm.runInNewContext(script,{window:win,setTimeout:noTimer,setInterval:noTimer},{filename:file});
assert.deepEqual(Object.keys(YG.mods.tlsim),['score']);
assert.equal(starts,0);
const {score}=YG.mods.tlsim;
const bradford={
 mentality:'공격형',ti:{PassingDirectness:'더 다이렉트하게', Tempo:'높게', TacticWidth:'매우 넓게'},
 slots:[
 ['GK','n_bpgk','GK','n_skp'],['DR','n_wbip','DR','n_fb'],['DCR','n_bpcb','DCR','n_cb'],
 ['DCL','n_cb','DCL','n_cb'],['DL','n_fbip','DL','n_pfb'],['DMCR','n_dmip','DMCR','n_dm'],
 ['DMCL','n_dlp','DMCL','n_ddm'],['AMR','n_if','MR','n_wm'],['AMC','n_fr','AMC','n_am'],
 ['AML','n_wgip','ML','n_wm'],['STC','n_chf','STC','n_cf']
 ].map(([ipPos,ipRole,oopPos,oopRole])=>({ipPos,ipRole,oopPos,oopRole,oopGuess:true,pi:[]}))
};
const changed=structuredClone(bradford);
changed.mentality='균형';
changed.slots[7].ipRole='n_wf'; changed.slots[7].pi=['슈팅 자주'];
changed.ti={PassingDirectness:'짧게',Tempo:'더욱 낮게',TacticWidth:'넓게',AttackingTransition:'역습',
 SupportingRuns:'양쪽 측면 오버랩',DefensiveTransition:'역압박',PassReception:'공간 침투 패스',Patience:'침착하게 골 찬스 창출',
 DefensiveLine:'더욱 높게',Dribbling:'장려',ShotsFromDistance:'장려'};
(async()=>{
 const before=JSON.stringify(bradford);
 assert.equal((await score(null)).v,null);
 assert.equal((await score({...bradford,slots:bradford.slots.slice(1)})).v,null);
 const bad=structuredClone(bradford);
 bad.slots[1].ipRole='n_???'; assert.equal((await score(bad)).v,null);
 bad.slots[1]={...bad.slots[2]}; assert.equal((await score(bad)).v,null);
 assert.equal(starts,0);
 console.log('PASS G4 idle on load, no timers, incomplete/unknown/duplicate slots rejected');
 const a=score(bradford), b=score(structuredClone(bradford)), c=score(changed);
 await new Promise(r=>setImmediate(r));
 assert.equal(active,1);
 const [first,duplicate,second]=await Promise.all([a,b,c]);
 if (workerError) throw workerError;
 // Desktop 10.11 confirmation counts [30,34,130,6,6] and [66,72,114,1,6].
 assert.equal(first.v,56);assert.equal(second.v,48.9);
 assert.equal(first.v,duplicate.v);assert.equal(before,JSON.stringify(bradford));
 assert.match(first.note,/참고 · 2D 모의/);assert.match(first.note,/FM 경기 결과 아님/);assert.match(first.note,/추정/);
 assert.equal(starts,2);assert.equal(peak,1);assert.equal(active,0);assert.equal(blobs.size,0);
 console.log('PASS G4 real Worker threads, live main loop, serial jobs, duplicate coalescing, cleanup, input unchanged');
 console.log('PASS G4 10.11 confirmation 174 scenes each, Bradford fixture '+first.v.toFixed(1)+' / variant '+second.v.toFixed(1));
 win.Worker=undefined;
 assert.equal((await score(bradford)).v,null);
 win.Worker=class {constructor(){throw new Error('blob worker not permitted')}};
 assert.equal((await score(bradford)).v,null);
 assert.equal(blobs.size,0);assert.equal(starts,2);
 console.log('PASS G4 absent/blocked Worker returns null, no blocking fallback');
})().catch(err=>{console.error(err);process.exitCode=1;});
