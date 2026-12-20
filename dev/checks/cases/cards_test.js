// node tests/cards_test.js src/ai/live
// Isolated top board only. The match, visible score and user settings are fixtures.
// No DOM boot, network, browser, module downloads or writes.
'use strict';
const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync(f,"utf8")
const f=(process.argv[2]||'src/ai/live')+'/';
const moduleText = read(f+'mod-talk3.js');
const YG={mods:{},state:{},mcLeagueMatch:()=>true};
let now=1e12, held=false, requested=0, flags={}, storage={};
const box={window:null,YG,document:{addEventListener(){}},Date:class extends Date {static now(){return now}},state:YG.state,
 localStorage:{getItem:()=>null},location:{search:"?overlay=1"},console,
 mcId:m=>m.date,mcMinute:m=>m.time==='90+2'?92:parseInt(m.time)+1,mnMineHome:(d,m)=>m.mineHome,spoilSc:m=>({hs:+m.hs,as:+m.as,wait:held}),spoilFt:()=>false,mcSt:(m,h,k)=>(h?m.hStats:m.aStats)[k],
 gmBreak:()=>false,gsLiveOn:()=>true,fmAway:()=>false,gsQuiet:()=>false,isNoteW:false,ovCfg:()=>({strip:false}),mcLeagueMatch:()=>false,mcOnPitch:m=>m.filter(p=>!p._mtOff),num:(v,d)=>v.toFixed(d),cleanName:s=>s,lastName:s=>s,esc:s=>s,ovLook:()=>'c',GSL_ROT:6000,
 gsNoteMod:d=>{YG.mods.pnote.board(d,'feed'); return YG.mods.pnote},goalNotePick:(M,d,k)=>M.board(d,k)};
box.window=box;
const ctx=vm.createContext(box);
const run=code=>vm.runInContext(code,ctx);
const app=read(f+'app.js');
for(const k of ['gsLive','coTalkX','expiredGoalNote','dropExpiredGoalNotes','gsGoalMins','gsMomo']){
 let x=app.indexOf('\n  function '+k+'(');
 if(x<0)throw Error(k)
 for(let j=x+1; (j=app.indexOf('\n',j+1))>0;) {
  try{new vm.Script(app.slice(x,j))}catch{continue}
  run(app.slice(x,j));break;
 }
}
YG.pnoteH={mineHome:box.mnMineHome,mcMinute:box.mcMinute,mcId:box.mcId,spoilSc:box.spoilSc,loadJson:(k,v)=>k==='yagobi.pnote'?{off:flags}:storage[k]??v,saveJson:(k,v)=>storage[k]=v,esc:s=>s.replaceAll('<','&lt;'),cleanName:s=>s,posName:()=>'',perfAll:()=>({}),fj:()=>false};
YG.loadMod=k=>{if(k==='talk3'){requested++;run(moduleText)}};
run(read(f+'mod-pnote.js'));
const M=YG.mods.pnote;
let p={name:'김<준',pos:'FW',goals:0,cond:96},
m={mineHome:true,date:'2028-01-01',time:'00:00',period:'FirstHalf',live:true,home:'레이턴',away:'찰턴',hs:'0',as:'0',hMen:[p],aMen:[],hStats:{ExpectedGoals:0,TotalShots:0,TotalPossession:50},aStats:{ExpectedGoals:0,TotalShots:0,TotalPossession:50},comp:'리그 원'},
d={club:m.home,squad:[{...p}],rivalsFierce:['찰턴'],liveMatch:{match:m}};
function tick(at,kind='any',ms=16000){now+=ms;m.time=at===92?'90+2':at-1+':00';m.period=at>45?'SecondHalf':'FirstHalf';M.board(d,'feed');return M.board(d,kind)}
assert.equal(requested,0); M.board(d,'feed'); assert.equal(requested,0);
let a=tick(2);assert.equal(a.id,'t3rival');assert.equal(requested,1);
assert.equal(tick(3).id,'t3open');
m.hs='1';p.goals=1;a=tick(7,'sit');assert.equal(a.id,'t3first');assert.ok(a.t.includes('&lt;'));
assert.equal(M.opta4.live({t:'note',nk:a},{},d,{min:7,match:m}).big,a.op4.big)
m.hs='2';p.goals=2;a=tick(9,'sit');assert.equal(a.id,'t3multi');assert.equal(a.goal.n,2);assert.equal(a.pic.v,'2–0');
m.hStats.TotalPossession=69;m.aStats.TotalPossession=31;
tick(15,'feed');a=tick(16);assert.equal(a.id,'t3pos');
m.hStats.TotalShots=3;m.aStats.TotalShots=6;
tick(22,'feed'); assert.equal(tick(23).id,'t3sterile')
p.yellow=true;assert.equal(tick(24,'sit'),null);p.off=24;assert.equal(tick(25,'sit'),null);
p.off=null;p.red=true;assert.equal(tick(26,'sit'),null);assert.equal(tick(27,'sit').id,'t3red');
m.hStats.TotalPossession=m.aStats.TotalPossession=50;m.aStats.ExpectedGoals=1.5;tick(30,'feed');a=tick(31);assert.equal(a.id,'t3xg');assert.equal(a.pic.v,'0.00–1.50');
held=true;assert.ok(!(tick(40)?.id||'').startsWith('t3'));held=false;
a=tick(42);assert.equal(a.id,'t3lead');assert.ok(a.t.includes('전반 막판'))
m.as='1';a=tick(43,'sit');assert.ok(a.id.startsWith('t3'));assert.equal(a.goal.ours,false);
m.as='2';a=tick(44,'sit');assert.equal(a.id,'t3caught');
flags={live:1};assert.ok(!(tick(46)?.id||'').startsWith('t3'));flags={};
assert.equal(tick(47).id,'t3draw');
m.replay='True';assert.ok(!(tick(80)?.id||'').startsWith('t3'));m.replay='False'; assert.equal(tick(81).id,'t3draw');
a=tick(92);assert.equal(a.id,'t3addD');assert.ok(a.t.includes('추가시간'));
m.date='2028-02-02';m.hs='0';m.as='0';m.time='01:00';m.period='FirstHalf';m.hMen=[{...p,name:'강',goals:0,red:false}];
let sh=box.gsLive(d,now);assert.equal(sh.pages[sh.i].nk.id,'t3rival');
m.time='05:00';now+=5000;sh=box.gsLive(d,now);
assert.equal(sh.pages[sh.i].nk.id,'t3open');
assert.ok(sh.pages.find(x=>x.t==='card').talk3);
assert.ok(!sh.pages.some(x=>x.t==='flow'),'four minutes and no new shots');
m.time='06:00';m.hStats.TotalShots+=3;m.aStats.TotalShots+=1;now+=5000;sh=box.gsLive(d,now);
assert.ok(sh.pages.find(x=>x.t==='flow').talk3,'five minutes and four shots from both sides');
m.time='09:00';m.hStats.ExpectedGoals=' ';now+=5000;sh=box.gsLive(d,now);assert.ok(!sh.pages.some(x=>x.mid||x.t==='flow'))
m.time='10:00';m.hs='';m.as='';m.hMen=[];now+=16000;
let old=M._S.vis0,cell=M.board(d,'any');
assert.equal(cell.id,'t3clock');assert.doesNotMatch(cell.t+cell.l1+cell.pic.v,/\d|동점|점유|xG/);assert.equal(M._S.vis0,old)
m.hs='0';m.as='0';m.time='11:00';now+=16000;assert.equal(M.board(d,'sit'),null);
m.hs='2';now+=16000;assert.equal(M.board(d,'sit'),null); // skipped 2 goals in one feed
m.hs='3';now+=16000;M.board(d,'feed');m.hs='2';now+=16000;assert.equal(M.board(d,'sit'),null); // VAR
m.hs='3';now+=16000;M.board(d,'feed');m.as='1';now+=16000;assert.equal(M.board(d,'sit').id,'t3narrow');
assert.equal(M.board(d,'sit'),null); // previous score already stale
m.as='2';now+=16000;m.replay='True';assert.equal(M.board(d,'sit'),null);m.replay='False';
assert.equal(M._cards.find(k=>k.id==='tally').make({ev:{name:'강',today:1},d:{squad:[{name:'강'}]},sc:{us:1}}),null);

const pool=moduleText.slice(moduleText.search(/var lines\s*=\s*\{/),moduleText.search(/T\.cardWord\s*=/));
const groups=[...pool.matchAll(/^\s*(\w+):'([^']+)'/gm)];
assert.ok(groups.length>=32);
for(const [_,name,text] of groups) {
  const choices=text.split('|');
  assert.equal(choices.length,9,name);
  const all=new Set(Array.from(choices,(_,j)=>YG.mods.talk3.cardWord(name,j)));
  assert.equal(all.size,choices.length,name);
  assert.ok(!all.has(undefined));
}
console.log('PASS · gsLive, pnote.board, opta4.live ·',groups.length,'groups · lazy requests',requested);
