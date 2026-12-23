// node dev/checks/ef7a_test.js [live-directory] · synthetic 250 ms samples only
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('node:assert/strict');
const dir = process.argv[2] || path.resolve(__dirname, '../../ai/SeasonRecapAI/live');
const js = n => fs.readFileSync(path.join(dir, n + '.js'), 'utf8');
const data = { club: 'A', liveMatch: { match: { live: false } } }, report = {
  home: 'A', away: 'B', date: '2029-01-12', hs: 1, as: 0, hMen: [{ no: 8, name: '김', roleShort: 'AM' }, { no: 9, name: '강', roleShort: 'W' }],
  ev: [{ k: 'goal', t: 30, home: true, who: '강', ast: '김' }]
};
function clip() {
  const q = v => (100 + Math.round(1000*v)).toString(36).padStart(2, '0');
  const pack = (k, n, x, y) => k + n.toString(36).padStart(2,'0') + q(x) + q(y);
  const f = [[.35,.42],[.47,.51],[.60,.60],[.60,.60],[.65,.56],[.70,.52],[.75,.48],[.80,.44],[.86,.46],[.92,.48],[1,.50],[1,.5]].map(([x,y],i) => {
    let s = q(x)+q(y) + pack('0',6,.35,.42) + pack('0',8,.60,.60) + pack('0',9,Math.min(.8,.66+.02*i),.37+.01*i);
    for (let j=0;j<4;j++) s += pack('1',2+j,.78+.01*j,.16+j*.19);
    return [i*250,s];
  });
  return { f };
}
const events = [], g = new Proxy({}, { get(o,k) {
  if (k === 'measureText') return s => ({ width: s.length * 10 });
  if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({addColorStop(){}});
  return (...a) => events.push([k,...a]);
}});
const cv = {getContext: () => g}, share = {}, control = {};
const el = {setAttribute(){},querySelector(k){return k==='canvas' ? cv : k==='[data-gcpass]' ? share : control;},remove(){}};
let enabled=true, loads=0, raf;
const Y = {mods:{}, data:()=>data, popOn:k=>enabled && k==='gcpass', loadMod(k,cb){loads++;cb();},mcStore:()=>({list:[]}),ymd:x=>x,cleanName:x=>x};
const ctx = vm.createContext({window:{YG:Y}, document:{addEventListener(){},createElement:()=>el,body:{appendChild(){}},head:{appendChild(){}}},
  requestAnimationFrame:f=>{raf=f;return 1;}, cancelAnimationFrame(){}});
// Stand in for the IndexedDB strip's report assignment. Keep the original production player and click path.
ctx.window.report=report;
for (const n of ['mod-gcpass','mod-goalclip','mod-share'])
  vm.runInContext(js(n).replace('var S = { r: null,','var S = { r: window.report,'),ctx);
assert.equal(loads,0);
const G=Y.mods.goalclip._, x={...report, mk:G.mkey('A','B',report.date), min:'30', side:'h', mine:true, clip:clip()};
const C=G.decode(x.clip), T=G.teams(C), prepare=(c=C,r=report)=>Y.mods.gcpass.prepare(c,T,x,r);
const f=prepare(); assert.equal(f.t,750,'last pass, not the first');
assert.equal(prepare(C,{...report,ev:[{...report.ev[0],k:'og'}]}),null);
assert.equal(prepare({...C,fr:C.fr.slice(0,9)}),null,'no goal mouth');
assert.equal(prepare({...C,fr:C.fr.map((a,i)=>i===5 ? {...a,t:a.t+2000}:a)}),null,'clip gap');
assert.equal(prepare({...C,fr:C.fr.map(a=>({...a,p:a.p.filter(p=>p.n!==9)}))}),null,'missing receiver');
f.paint(g,3400);
assert.deepEqual(events.filter(e=>e[0]==='fillText').map(e=>e[1]),['김 · AM','강 · W']);
assert.ok(events.some(e=>e[0]==='setLineDash'&&e[1].length));
assert.ok(events.some(e=>e[0]==='scale'&&e[1]>e[2]));
assert.ok(events.some(e=>e[0]==='rotate'));
Y.mods.share.draw(cv,data,report,{size:'sq'},{image:cv,minute:'30'});
assert.ok(events.some(e=>e[0]==='drawImage')); assert.equal(cv.height,1080);
events.length=0; Y.mods.share.draw(cv,data,report,{size:'tall'});
assert.ok(!events.some(e=>e[0]==='drawImage')); assert.equal(cv.height,1350);
const show=()=>Y.mods.goalclip._.show(x);
data.liveMatch.match.live=true; show(); assert.equal(loads,0,'never live');
data.liveMatch.match.live=false; enabled=false; show(); assert.equal(loads,0,'setting off');
enabled=true; show(); assert.equal(loads,1);
const stamp=t=>{events.length=0; raf(t);return events.some(e=>e[0]==='scale');};
assert.equal(stamp(100),false); assert.equal(stamp(849),false); assert.equal(stamp(850),true);
assert.equal(stamp(4849),true); assert.equal(stamp(4850),false,'normal replay after 4s');
show(); stamp(100); assert.equal(stamp(2000),true);
data.liveMatch.match.live=true; assert.equal(stamp(2100),false,'new match cancels the effect'); assert.equal(share.hidden,true);
// Settings moved to mod-stprefs. Keep both lookup sites and the toggle under test.
const prefs = js('mod-stprefs');
assert.equal(((js('app')+'\n'+prefs).match(/data-nskey="gcpass"/g)||[]).length,3);
assert.ok(prefs.includes('tog(\'data-nskey="gcpass"\', popOn(\'gcpass\')'));
assert.ok(js('mod-setv2').includes("popup('gcpass',"));
console.log('EF-7a PASS · last pass, missing data, live guards, setting, 4 s, PNG and normal canvas');
