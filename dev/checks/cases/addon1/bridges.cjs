// Extract the two actual glue sections only. No dashboard, live HTTP or native execution.
'use strict';
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path'), assert=require('node:assert/strict');
let root=process.argv[2]||'.';
if(!fs.existsSync(path.join(root,'ai')))root=path.join(root,'src');
const read=n=>fs.readFileSync(path.join(root,'ai/SeasonRecapAI/live',n),'utf8');
const app=read('app.js'), prefs=read('mod-stprefs.js');
function fragment(a,b) {
 const i=app.indexOf(a),j=app.indexOf(b,i);
 assert.ok(i>=0 && j>i, a+' must be in the entry');
 return app.slice(i,j);
}
const d={career:'A',club:'Leyton Orient',liveMatch:{match:{home:'Leyton Orient',away:'City',mineHome:true,live:true,done:false,date:'2026-12-18',time:'66',period:'SecondHalf',playing:'True',replay:'False',hMen:[{name:'Kim',no:8,cond:60}],hStats:{YellowCards:3},aStats:{ExpectedGoals:.36}}}};
const map=new Map(), msgs=[],loads=[],timers=[],toasts=[], events=[], callbacks=[];
const ctx={state:new Proxy({data:d},{set(o,k,v){if(k==='addonEv'&&v)events.push(['queue',v]);o[k]=v;return true;}}),YG:{mods:{}},loadJson:(k,v)=>map.get(k)||v, saveJson:(k,v)=>{events.push([k,v]);map.set(k,v)},
 isMini:false,isOverlay:false,hostMessage:m=>{msgs.push(m);return true},__addonHost:1,
 setTimeout:f=>timers.push(f),paneFail:()=>assert.fail('missing module'),toast:(...a)=>toasts.push(a),
 loadMod:(id,cb)=>{loads.push(id);callbacks.push(cb)},mcId:m=>m.date,coBigEvent:e=>e?.k==='goal',
 coachCfg:()=>({}),ovCfg:()=>({on:true}),localStorage:{getItem:k=>k==='yagobi.infm.pcs'?',cap,':null},ovAllows:()=>true,coLevel:()=>'brief',esc:s=>s.replaceAll('<','&lt;'),
 COACH_SRC:'fixture',mnMineHome:(_,m)=>m.mineHome,mcMinute:m=>+m.time,mcMarkCopy:l=>structuredClone(l),spoilSc:()=>({wait:false}),mcIncRaw:t=>/inj/i.test(String(t))?'inj':''};
ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fragment('  function careerKey(d, what)','  function lastName(')+fragment('  var layoutKey =','  function ovMvBtns()')+fragment('  function ovCaptionOn()','  function capWorthy(')+fragment('  var rulesKey,','  function coachMatchTick('),ctx);
map.set('yagobi.addon.alerts.A',{}); // saved, all off (a save with nothing saved starts with defaults on: addon-def-v1)
for(let i=0;i<3;i++){ctx.layoutSync(d);ctx.addonTick(d,null)}
assert.deepEqual(loads,[]); assert.equal(msgs.filter(m=>m.includes('probe')).length,0);
const L='yagobi.addon.layout.A', A='yagobi.addon.alerts.A', F='yagobi.cofeed';
const s=(w,h,p)=>({key:w+'x'+h+'@'+p,w,h,scale:p/100,windows:{}});
const fhd=s(1920,1080,100),qhd=s(2560,1440,125);
map.set(L,{[fhd.key]:{chat:{x:.2,y:.6,zoom:1.2}},[qhd.key]:{chat:{x:.05,y:.8,zoom:.85}}});
ctx.layoutSync(d,true);
assert.equal(msgs.filter(m=>m.startsWith('addon:cache:')).length,2);
assert.deepEqual(loads,[],'no editor on restore');
ctx.__addonScreen(fhd); const m0=msgs.at(-1);
ctx.__addonScreen(qhd);assert.ok(msgs.at(-1).endsWith('|chat,0.050000,0.800000,0.8500'));
ctx.__addonScreen(fhd);assert.equal(m0,msgs.at(-1));
let api, opens=0, invalidated=0;
ctx.__addonEdit();assert.equal(loads.at(-1),'addonlayout');
ctx.YG.mods.addonlayout={open:o=>{api=o;opens++},invalidate:()=>invalidated++};
callbacks.shift()();ctx.__addonScreen(fhd);timers.shift()();
assert.equal(opens,1);assert.ok(api.current());assert.equal(api.key,L);
ctx.__addonScreen({...fhd,w:1580});assert.equal(invalidated,1);
ctx.layoutSync({...d,career:'B'});assert.equal(msgs.at(-1),'addon:clear');assert.equal(api.current(),false);
ctx.__addonScreen(qhd);assert.equal(msgs.at(-1),'addon:layout:'+qhd.key);
assert.ok(msgs.every(m=>/^addon:/.test(m)));
map.set(A,{cond:{on:false,n:60,where:'toast'}});ctx.__addonRules();
assert.equal(loads.length,1);
map.set(A,{cond:{on:true,n:60,where:'toast'},yellow:{on:true,n:4,where:'caption'}});
ctx.__addonRules();ctx.addonTick(d,null);
assert.deepEqual(loads,['addonlayout','addonalerts']);
vm.runInContext(read('mod-addonalerts.js'),ctx);
callbacks.shift()();
const m=d.liveMatch.match;
m.time='67';m.hMen[0].cond=58;m.hStats.YellowCards=4;ctx.addonTick(d,null);
m.time='68';m.hMen[0].cond=57;ctx.addonTick(d,null);
// One physical delivery even though two thresholds cross on different channels.
assert.equal(toasts.length,0);assert.match(events[0][1].ev.text,/58%/);
assert.equal(events.length,1);assert.equal(events[0][0],'queue');assert.match(events[0][1].ev.text,/경고 누적 4장/);
map.set(A,{cond:{on:true,n:60,where:'caption'}});m.hMen[0].cond=60;ctx.__addonRules();
m.hMen[0].cond=55;ctx.addonTick(d,{k:'goal'});assert.equal(events.length,1);
ctx.coLevel=()=> 'off';m.hMen[0].cond=61;ctx.addonTick(d,null);
m.hMen[0].cond=57;ctx.addonTick(d,null);assert.equal(events.length,1);
ctx.coLevel=()=> 'full';ctx.addonTick(null,null);ctx.addonTick(d,null);
assert.equal(events.length,1,'no fabricated crossing after missing data');
map.set(A,{});ctx.__addonRules();ctx.addonTick(d,null);
assert.equal(events.length,1);

// A standalone toast still works and does not post a second caption.
map.set(A,{cond:{on:true,n:60,where:'toast'}});m.hMen[0].cond=60;ctx.__addonRules();
m.hMen[0].cond=58;ctx.addonTick(d,null);
assert.equal(toasts.length,1);assert.match(toasts[0][2],/58%/);assert.equal(events.length,1);
// A single new rule is enough to load the evaluator, including on an old five-rule save.
for (const k of ['foul','loss','air','dry','chance','blank','keypass','multi','impact','lead','adv','level']) {
  delete ctx.YG.mods.addonalerts;
  const n=loads.length;
  map.set(A,{[k]:{on:false,n:1,where:'toast'}});ctx.__addonRules();
  assert.equal(loads.length,n);
  map.set(A,{[k]:{on:true,n:1,where:'toast'}});ctx.__addonRules();ctx.addonTick(d,null);
  assert.equal(loads.length,n+1,k);
  assert.equal(loads.at(-1),'addonalerts');
  map.set(A,{});ctx.__addonRules();callbacks.shift()();
}
assert.ok(prefs.includes('data-addon-alerts')&&prefs.includes('data-addon-layout')&&prefs.includes('window.YG.careerKey'));
assert.ok(app.includes('addonTick(H || state.offline ? null : d,coEv)'));
assert.ok(!read('mod-addonbuilder.js').includes('loadMod('));
console.log('PASS · lazy loaders, resolution cache, stale-editor rejection, save change, feed, priority, mute, off and settings links');
