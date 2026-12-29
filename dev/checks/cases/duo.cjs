/* node dev/checks/cases/duo.cjs
   No app, browser, game files or external services. Only the two query/render modules run. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { Script } = require('node:vm');
const src = path.resolve(__dirname,'../../..');
const data = {career:'fiction',club:'해솔',season:'2026/27',gameDate:'2027-06-30'};
const man = (id,on,off,more) => ({name:'선수'+id,id,on,off,...more});
const goal = (t,home=true,more) => ({t,home,k:'goal',...more});
const report = (men,ev=[],extra={}) => ({
  id:'report',date:'2027-06-10',home:'해솔',away:'가람',mineHome:true,hMen:men,ev,
  hs:ev.filter(e=>e.k==='goal'&&e.home).length,as:ev.filter(e=>e.k==='goal'&&!e.home).length,...extra
});
function setup(edition) {
  const live = path.join(src,edition,'live');
  const read = file => fs.readFileSync(path.join(live,file),'utf8');
  const doc = {addEventListener(){},getElementById(){return {};}};
  let reads = 0;
  const Y = {
    mods:{},state:{mcS:{list:[]}},esc:x=>String(x).replaceAll('<','&lt;').replaceAll('"','&quot;'),
    mcStore(){reads++; return Y.state.mcS;}, recordMatches(){return Y.log || [];}, isFriendlyComp(){return false;}
  };
  for(const file of ['mod-recq.js','mod-duo.js']) new Function('window','document',read(file))({YG:Y},doc);
  const ui = Y.mods.duo;
  function build(list,log=[],d=data) {
    Y.state.mcS={list}; Y.log=log;
    const rows = Y.mods.recq.timed(d);
    const out = ui.prepare(rows,d,true);
    return {rows,out, find:(...ids)=>ids.map(i=>out.people.find(p=>p.key==='i:'+i))};
  }
  return {Y,ui,build,read,reads:()=>reads};
}
function verify(edition) {
  const {Y,ui,build,read,reads}=setup(edition);
  for(const file of ['app.js','mod-rooms.js','mod-fill3.js']) new Script(read(file), {filename:file});
  assert.match(read('mod-rooms.js'),/\['duo', '함께 뛰면'\]/);
  assert.match(read('mod-fill3.js'),/data-nav="duo"/);
  assert.match(read('app.js'),/\['duo',renderDuo/);
  assert.doesNotMatch(read('mod-duo.js'),/setTimeout|setInterval|requestAnimationFrame|fetch\(|localStorage/);
  assert.equal(ui.rank(build([]).out,false).table.size,0);
  const pair = [man(1),man(2,null,60)];
  const events = [goal(1),goal(60),goal(60,false),goal(61,false),goal(90)];
  const small = build([report(pair,events)]);
  const s = small.find(1,2), result = ui.compare(small.out,s);
  assert.deepEqual(result.both,{min:59,gf:1,ga:0});
  assert.deepEqual(result.one,{min:30,gf:1,ga:1});
  const sr = ui.rank(small.out,false);
  assert.equal(sr.find(s).min,59);
  assert.equal(sr.enough.length,0);
  const sparse = ui.html(data,small.out,sr,{limit:8});
  assert.match(sparse,/241분 더/); assert.match(sparse,/시간 적음/);
  assert.doesNotMatch(sparse,/duo-cell|data-duo="pick-/);
  const incoming = build([report([man(1),man(2,60)],events)]);
  const cut = ui.compare(incoming.out,incoming.find(1,2));
  assert.deepEqual(cut.both,{min:30,gf:1,ga:1});
  assert.deepEqual(cut.one,{min:59,gf:1,ga:0});
  const missing = build([report([man(1,20,70),man(2,40,80),man(3,55,75)], [goal(3),goal(21),goal(43),goal(60),goal(77),goal(82)])]);
  const tri = ui.compare(missing.out, missing.find(1,2,3));
  assert.deepEqual(tri.both,{min:15,gf:1,ga:0});
  assert.deepEqual(tri.one,{min:25,gf:2,ga:0});
  assert.equal(ui.rank(missing.out,true).find(missing.find(1,2,3)).min,15);
  const red = {k:'red',home:true,t:68,who:'선수2'};
  const reds = build([report([man(1),man(2),man(3)], [red,goal(12),goal(68),goal(78,false)])]);
  const outRed = ui.compare(reds.out,reds.find(1,2));
  assert.deepEqual(outRed.both,{min:67,gf:1,ga:0});
  assert.deepEqual(outRed.one,{min:22,gf:0,ga:1});
  assert.equal(ui.compare(reds.out,reds.find(1,3)).both.min,90);
  const redUnknown = build([report([man(1),man(2),man(3)], [{...red,t:null}])]);
  assert.equal(ui.compare(redUnknown.out,redUnknown.find(1,2)).matches.length,0);
  assert.equal(ui.compare(redUnknown.out,redUnknown.find(1,3)).both.min,90);
  const extra = build([report([man(1),man(2,60,105)],[goal(103),goal(105),goal(118,false)],{pts:[{t:122}]})]);
  assert.deepEqual(ui.compare(extra.out,extra.find(1,2)).both,{min:44,gf:1,ga:0});
  assert.deepEqual(ui.compare(extra.out,extra.find(1,2)).one,{min:75,gf:0,ga:1});
  const added = build([report([man(1),man(2)],[goal(97,true,{tx:'90+7'})],{pts:[{t:98}]})]);
  assert.deepEqual(ui.compare(added.out,added.find(1,2)).both,{min:90,gf:1,ga:0});
  const mixed = build([
    report(Array.from({length:12},(_,i)=>man(i+1))),
    report([man(1),man(12)],[],{date:'2027-05-22',hs:4}), // missing goals
    report([man(1),man(12)],[],{date:'2027-02-21'}),
    report([man(1),man(12)],[],{date:'2027-07-03'}),
    report([man(1),man(12)],[],{date:'2027-02-11',home:'남의 구단'}),
    report([man(1),man(2)],[],{date:'2025-03-06'})
  ],[{date:'2024-12-22',gf:0,ga:0,opp:'기록 없음'}, {date:'2024-12-23',gf:2,ga:null,opp:'미확정'}],
  {...data,lastMatch:{date:'2027-07-03',done:true}});
  assert.equal(mixed.rows.length,5);
  assert.equal(mixed.out.games.length,3);
  assert.equal(ui.prepare(mixed.rows,data,false).games.length,2);
  const noMinute = ui.compare(mixed.out,mixed.find(1,12));
  assert.equal(noMinute.skipped,3);
  assert.equal(noMinute.both.min,90);
  assert.equal(noMinute.one.min,90);
  const names = build([report([{...man(1),name:'<가>'},{...man(2),name:'<가>'},man(3)])]);
  assert.equal(names.out.people.length,3);
  assert.notEqual(names.find(1)[0].label,names.find(2)[0].label);
  const escaped = ui.html(data,names.out,ui.rank(names.out,false),{limit:8});
  assert(!escaped.includes('<가>'));
  assert(escaped.includes('&lt;가>'));
  // Replay with the same score, same lengths and different change minute.
  const replay = build([report([man(1),man(2,null,70)],events)]);
  assert.deepEqual(ui.compare(replay.out,replay.find(1,2)).both,{min:70,gf:2,ga:2});
  const replay2 = build([report([man(1),man(2,null,74)],events)]);
  assert.deepEqual(ui.compare(replay2.out,replay2.find(1,2)).both,{min:74,gf:2,ga:2});
  const list=Array.from({length:364},(_,j)=>{
    const men=Array.from({length:16},(_,i)=>man(1+(j*7+i*3)%23));
    [45,61,68,75,86].forEach((t,k)=>{men[k+3].off=t;men[k+11].on=t;});
    const ev=[goal(2+(j*17)%89),goal(3+(j*13)%87),goal(j%3?61:72,false)];
    return report(men,ev,{id:'g'+j,date:new Date(Date.UTC(2027,5,28-j)).toISOString().slice(0,10)});
  });
  Y.state.mcS={list};Y.log=[];
  const start = performance.now();
  const rows=Y.mods.recq.rows(data), afterRows = performance.now();
  const model=ui.prepare(rows,data,true);
  const pairs=ui.rank(model,false);
  const h=ui.html(data,model,pairs,{limit:8,picked:pairs.best[0]?.k});
  const first = performance.now();
  const triples=ui.rank(model,true);
  const h3=ui.html(data,model,triples,{limit:8,three:true,anchor:triples.best[0].men[0].i,picked:triples.best[0].k});
  const end = performance.now();
  assert.equal(rows.length,364);assert.equal(pairs.best.length,3);assert.equal(pairs.low.length,3);
  assert.match(h,/기록이 온전한/);assert.match(h3,/data-duo-anchor/);
  assert(pairs.low.some(r=>r.net>0&&r.delta<0)); // strong team: positive net can still be below average
  for(const r of [...pairs.best,...pairs.low,...triples.best,...triples.low]) {
    const actual=ui.compare(model,r.men);
    assert.deepEqual(actual.both,{min:r.min,gf:r.gf,ga:r.ga});
  }
  const fake = {querySelector(sel){return sel==='.duo-app' && this.innerHTML?{}:null;}};
  ui.render(data,fake);
  const prev=reads(); ui.render({...data},fake);
  assert.equal(reads(),prev);
  // A saved chart loads on its first read and stays: neither the shared rows nor this page may ask for one per match.
  let charts=0; const lazy=x=>Object.defineProperty(x,'pts',{get(){charts++;return [{t:120}];}});
  build([lazy(report([man(1),man(2)],[goal(10)])),lazy(report([man(1),man(2)],[goal(12)],{id:'b',date:'2027-06-03'}))]); assert.equal(charts,0,'charts read for every match');
  console.log(edition,'OK | 364경기 (ms) | recq', (afterRows-start).toFixed(2),'| duo 최초 계산+HTML',(first-afterRows).toFixed(2),'| 둘 합계',(first-start).toFixed(2),'| 셋씩 전환',(end-first).toFixed(2));
}
for(const edition of ['ai/SeasonRecapAI','basic/SeasonRecap'])verify(edition);
