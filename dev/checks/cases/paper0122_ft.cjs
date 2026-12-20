// node dev/checks/cases/paper0122_ft.cjs · No browser, server or wall-clock sleeps.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const clone = x => JSON.parse(JSON.stringify(x));
const roots = { ai: 'ai/SeasonRecapAI', basic: 'basic/SeasonRecap' };
const read = file => fs.readFileSync(path.resolve(__dirname, '../../..', file), 'utf8');

// Use the actual rollback, archive, clock, incident and storage functions. Only external
// effects (clock, Web Storage, rewards, diagnostics, UI) are simulated.
function harness(edition, home = false) {
  const src = read(roots[edition] + '/live/app.js');
  function block(a, b) {
    const start = src.indexOf('  ' + a), end = src.indexOf('  ' + b, start + 1);
    assert(start > 0 && end > start, a);
    return src.slice(start, end);
  }
  const names = ['mcSameFx', 'careerKey', 'saveKey', 'saveJson', 'loadJson', 'mcStoreFresh',
    'mcStore', 'mcGd', 'mcIsFT', 'mcId', 'mcMinute', 'mcSt', 'isFriendlyComp', 'cleanName'];
  const lines = src.split('\n');
  const functions = names.map(name => {
    const code = lines.find(x => x.startsWith('  function ' + name + '('));
    assert(code, name);
    return code;
  });
  const d = JSON.parse(read('dev/livetest/live_desk8_bfd.json'));
  const g = d.recent.shift(), prev = d.recent[0], storage = new Map(), log = [], queue = [];
  const fx = {date: g.date, comp: g.comp, home: home ? d.club : g.opp, away: home ? g.opp : d.club, mineHome: home};
  const id = [fx.date, fx.home, fx.away].join('|');
  Object.assign(g, {home, gf:4, ga:1});
  Object.assign(d, {version: 610, gameDate: fx.date, next: [{date: fx.date, opp:g.opp, home}, ...d.next],
    lastMatch: {date:prev.date, done:true, home:d.club, away:prev.opp, hs:prev.gf, as:prev.ga},
    liveMatch: {scores:[]}});
  let now = Date.parse('2028-01-22T19:47:01+09:00'), rewards = 0;
  const state = {data:d};
  const env = {
    state, logMemo13:null, MD:null, MCC:{}, CN_MEMO:new Map(), fixAccents:s=>s,
    localStorage: {getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v)},
    Date: { now:()=>now },
    setTimeout(fn,delay) { queue.push({at:now+delay,fn}); return queue.length; },
    isOverlay:true, diagNote:x=>log.push(x), ftLog:x=>log.push(x), perfAll:()=>({games:[]}),
    mrGive:()=>{ rewards++; return false; }, menShape:()=>null
  };
  vm.runInNewContext(functions.join('\n') + '\n' +
    block('var MC_INC_FIXED =', 'function spoilLog(') +
    block('function mcIncMin(', 'function rbBack(') +
    block('function rbTick(', 'function mcLogo('), env, {filename: edition + '/app.js'});
  const key = env.careerKey(d,'matches');
  function readStore() { return JSON.parse(storage.get(key) || '{"list":[]}'); }
  function writeStore(s) { env.saveJson(key,s); }
  writeStore({list:[{...d.lastMatch, id:env.mcId(d.lastMatch), mineHome:true}]});
  function tick(clock, version) {
    const until = Date.parse('2028-01-22T' + clock + '+09:00');
    assert(until >= now, 'mock clock');
    for (const timer of queue.splice(0)) {
      if (timer.at > until) queue.push(timer);
      else { now = timer.at; timer.fn(); }
    }
    now = until;
    d.version = version || d.version+1;
    env.rbTick(d);
    state.mcS = env.mcTick(d);
    assert.doesNotMatch(log.join('\n'), /(?:Reference|Type|Range)Error/);
    return readStore();
  }
  const ours = d.squad.slice(0,20).map(p=>({name:p.name, goals:0, pos:p.pos, rating:p.rating}));
  const theirs = Array.from({length:20}, (_,i)=>({name:'상대 ' + (i+1) + '번', goals:0}));
  const scorers = [11, 8, 9, 11].map(i=>ours[i].name);
  function match(us, them, extra) {
    const players = clone(ours), opponents = clone(theirs);
    for (let j=0; j<us; j++) players.find(x=>x.name===scorers[j]).goals++;
    for (let j=0; j<them; j++) opponents[j].goals++;
    const ourStats = {TotalShots:us*3+1, TotalPossession:55, ExpectedGoals:us*0.74};
    const oppStats = {TotalShots:them*3+1, TotalPossession:45, ExpectedGoals:them*0.62};
    return {...fx, live:true, hs:String(home?us:them), as:String(home?them:us), scorers:'',
      hInc:[], aInc:[], hMen:home?players:opponents, aMen:home?opponents:players,
      hStats:home?ourStats:oppStats, aStats:home?oppStats:ourStats, ...extra};
  }
  function play(clock,t,us,them,extra={},version) {
    d.liveMatch.match = match(us,them,{time:String(t),...extra});
    return tick(clock,version);
  }
  function start() {
    play('19:47:02', 1, 0, 0);
    play('19:47:42', 47, 1, 0);
    play('19:48:12', 61, 2, 0);
    play('19:48:24', 67, 2, 1);
    play('19:48:28', '68:40', 2, 1);
  }
  function clear() {
    d.liveMatch.match = null;
    tick('19:49:21', 623);
    tick('19:49:23', 343);
    assert(log.some(x=>x.includes('623→343') && x.includes('re-bind')), 'rebind expected');
    tick('19:50:54'); // 91 s fallback timer, before the recent/lastMatch reports
  }
  function result() {
    d.recent.unshift(g);
    d.next.shift();
    return tick('19:51:22');
  }
  function report(extra={}) {
    d.lastMatch = match(4,1,{live:false,done:true,...extra});
    return tick('19:51:26');
  }
  return {id,d,fx,env,state,log,play,start,clear,result,report,readStore,writeStore,tick,match,scorers,
    rewards:()=>rewards, mem:()=>state.mcLiveMem.L};
}
function check(r, home, names) {
  assert.equal(r.mineHome, home);
  assert.equal(+r.hs, home?4:1);
  assert.equal(+r.as, home?1:4);
  const events = (r.ev||[]).filter(e=>e.k==='goal');
  assert.deepEqual(events.filter(e=>e.home===home).map(e=>e.who), names, 'named goals on managed side');
  assert.deepEqual(events.filter(e=>e.home!==home).map(e=>e.who), ['상대 1번']);
  assert.deepEqual(events.map(e=>e.t), [47,61,67,82,90].slice(0,names.length+1));
  assert(r.pts?.length>=5);
}
function late(edition,home=false) {
  const h = harness(edition,home);
  h.start();
  h.play('19:49:16','15:00',0,0,{period:'FullTime', hMen:[], aMen:[], hStats:null, aStats:null});
  h.clear();
  assert.equal(h.mem().ev.length,3,'blank terminal clock must not void three recorded goals');
  // Another reader wrote an archive missing the live block. Only the in-memory copy remains.
  h.writeStore({list:h.readStore().list});
  const restored = h.result().list[0];
  check(restored,home,h.scorers.slice(0,2));
  const blankMen = h.match(0,0);
  const store = h.report({hMen:blankMen.hMen,aMen:blankMen.aMen});
  assert.equal(store.live,null);
  assert.equal(store.list.filter(x=>x.id===h.id).length,1);
  check(store.list[0],home,h.scorers.slice(0,2));
  const rewards=h.rewards(); assert(rewards<=1);
  const retry = h.tick('19:52:12');
  check(retry.list[0],home,h.scorers.slice(0,2));
  assert.equal(h.rewards(),rewards);
  return {d:h.d,store:retry};
}
function complete(ed) {
  const h = harness(ed);
  h.start();
  h.play('19:48:59',82,3,1);
  h.play('19:49:16',90,4,1,{period:'FullTime'});
  h.clear();
  assert.equal(h.readStore().list[0].fromLive,1);
  check(h.result().list[0],false,h.scorers);
  check(h.report().list[0],false,h.scorers);
  h.d.lastMatch.scorers = '상대 1번 67; Calum Kavanagh 47, 90, Bobby Pointon 61, Josh Neufville 82';
  const r = h.tick('19:52:12').list[0];
  assert.equal(r.scorers,h.d.lastMatch.scorers);
  check(r,false,h.scorers);
  assert.equal(h.rewards(),1);
}
function conflicting(ed) {
  // Additional raw-log evidence: a 71′ 2–2 then four voids when leaving the match.
  // A later 1–4 could be a different play. Do not credit an incompatible timeline.
  const h = harness(ed);
  h.start();
  h.play('19:48:58',71,2,2);
  h.play('19:49:16','15:00',0,0,{period:'FullTime',hMen:[],aMen:[],hStats:null,aStats:null});
  h.clear();
  assert.equal(h.mem().ev.length,4);
  assert(!h.log.some(x=>x.includes('void ')));
  const s = h.readStore();
  s.later = [{...h.fx,id:h.id,hs:2,as:2,scorers:'old play',ev:s.live.ev}];
  h.writeStore(s);
  const restored = h.result().list[0];
  assert.equal(+restored.hs,1);
  assert.equal(+restored.as,4);
  assert(!restored.scorers && !restored.ev?.length);
  const r = h.report().list[0];
  assert(!r.ev?.length);
  assert.equal(r.aMen.reduce((n,p)=>n+p.goals,0),4);
  assert.equal(r.hMen.reduce((n,p)=>n+p.goals,0),1);
}
function thin(ed) {
  const h = harness(ed);
  h.start();
  const line = '상대 1번 67; Calum Kavanagh 47, Bobby Pointon 61';
  h.play('19:49:16',70,2,1,{period:'FullTime',scorers:line});
  h.clear();
  const s = h.readStore();
  s.live.ev = [];
  s.live.scorers = '';
  s.list = [];
  h.writeStore(s);
  check(h.result().list[0],false,h.scorers.slice(0,2));
  const r = h.report().list[0];
  check(r,false,h.scorers.slice(0,2));
  assert.equal(r.scorers,line);
}
function setAside(ed) {
  const h = harness(ed);
  h.start();
  h.play('19:49:16',70,2,1,{period:'FullTime'});
  h.clear();
  const s = h.readStore();
  s.later = [{...h.fx,id:h.id,hs:1,as:4,ev:s.live.ev,pts:s.live.pts,scorers:'상대 1번 67; Calum Kavanagh 47, Bobby Pointon 61'}];
  delete s.live;
  h.state.mcLiveMem = null;
  h.writeStore(s);
  const restored = h.result();
  assert.equal(restored.later.length,0);
  check(restored.list[0],false,h.scorers.slice(0,2));
  const r = h.report().list[0];
  assert.equal(r.scorers,s.later[0].scorers);
  check(r,false,h.scorers.slice(0,2));
}
function reversals(ed) {
  const h = harness(ed);
  h.start();
  const v = h.play('19:48:31',69,2,0);
  assert.equal(v.live.ev.length,2);
  assert.equal(v.live.vd.length,1);
  const restart = h.play('19:48:41',1,0,0);
  assert.equal(restart.live.ev.length,0);
  assert.equal(restart.live.pts.length,1);
  const cold = harness(ed);
  cold.start();
  cold.d.liveMatch.match = null;
  cold.tick('19:49:22',623);
  cold.tick('19:49:23',343);
  assert.equal(cold.state.mcSeenLive,null);
  assert.equal(cold.state.mcProt,null);
}
module.exports = late;
if (require.main===module) for (const ed of Object.keys(roots)) {
  late(ed); late(ed,true);
  complete(ed); thin(ed); setAside(ed); conflicting(ed); reversals(ed);
  console.log(ed,'PASS delayed scorer line, thin storage, set-aside, 2–2 conflict, replay/VAR/restart');
  console.log(ed,'PASS 68′ → sparse FT → live cleared 19:49:21 → 623→343 → recent +121s → blank incidents +125s → retry (home/away)');
}
