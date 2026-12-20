'use strict';
// node tests/fj4_test.js <root>   (<root>/ai/SeasonRecapAI/live/mod-fjcard.js)
// Exercise the real lazy builder, v2 envelope and rendered GPT-A card without FM or a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = process.argv[2] || path.resolve(__dirname, '../../..');
const file = path.resolve(root, 'ai/SeasonRecapAI/live/mod-fjcard.js');
const styles = {}, YG = { fjH: { perfAll: d => ({games:d.perf}), mcStore: d => ({list:d.archive}) } };
let rankEnabled = true, count = 0;
const window={YG}, document={
  getElementById:k=>styles[k], createElement:()=>({}), head:{appendChild:s=>{styles[s.id]=s;}}
};
vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
  window, document, localStorage:{getItem:key=>key==='yagobi.fjrank' && !rankEnabled ? '0' : null}
}, {filename:file});
const fj=YG.mods.fjcard;
const who='Max Bird', club='Birmingham', opp='QPR', date='2027-09-28';
const plain=x=>JSON.parse(JSON.stringify(x));
function fixture(values, edit=()=>{}) {
  const n=values.length-1;
  const live={name:who,id:1,goals:1,rating:values[n],shots:4,onTarget:2,touches:37,xg:.56};
  const m={date,home:opp,away:club,hs:0,as:1,aMen:[live,{name:'Jay White',id:2,goals:0}],hMen:[],
    comp:'Championship',league:true};
  const d={club,season:'2027/28',division:'Championship',liveMatch:{match:m},perf:[],archive:[],
    squad:[{name:who,id:1,apps:n,goals:0},{name:'Jay White',id:2,apps:n,goals:n}]};
  for(let i=0;i<n;i++) {
    const day='2027-08-'+String(i+1).padStart(2,'0'), o='FC'+i, home=i%2===0;
    const men=[{name:who,id:1,rating:values[i],goals:0,xg:.1*i},{name:'Jay White',id:2,goals:1}];
    d.archive.push({date:day,home:home?club:o,away:home?o:club,mineHome:home,[home?'hMen':'aMen']:men});
    d.perf.unshift({date:day,opp:o,gf:1,ps:[{n:who,id:1,g:0,r:9.9,xg:.1*i},{n:'Jay White',id:2,g:1}]});
  }
  const sh={...m,mid:[date,opp,club].join('|'),side:'a',min:72,mean:'선제골',at:1700000000000+count,
    fjIn:{who,tdy:1,opp,xg:live.xg,sh:live.shots,r:live.rating}};
  edit(d,sh,live);
  return {d,sh};
}
function sample(values,edit,expected='early') {
  const {d,sh}=fixture(values,edit);
  const model=plain(fj.goalModel(d,sh)), {w,h,html,hot}=fj.goal(d,sh);
  const g=model.graphs, fact=model.polish.fact;
  assert.equal(w,700);
  assert.deepEqual(plain(hot),[491,2,208,32]);
  assert.equal(model.v,2);
  assert.notEqual(!!g,!!fact);
  assert.equal(model.h,216+(model.ast?32:0)+(fact?56:100),'v2 FjData.Valid height');
  assert.equal(h,expected==='race'?208:184,'visible height is separate from wire height');
  assert.equal(html.match(/data-state="(\w+)"/)?.[1],expected);
  assert.doesNotMatch(html,/NaN|undefined|Infinity|\bnull\b/);
  const classes=[...html.matchAll(/class="([^"]+)"/g)].flatMap(m=>m[1].split(/\s+/));
  function has(key,yes=true) { assert.equal(classes.includes('f7'+key),yes,expected+' / '+key); }
  for(const key of ['head','name','summary','charts']) has(key);
  has('ast',!!model.ast);
  has('rank',expected==='race');
  const text=html.replace(/<[^>]+>/g,'').replace(/\s+/g,'');
  assert.match(text,/BIRD/i);
  count++;
  return {model,g,html,text,has};
}

// Keep the old history regressions. perf[].ps[].r is an estimate, never a rating sample.
const five=sample([5.9,6,7,8,8.3]);
assert.deepEqual(five.g.ratings,[5.9,6,7,8,8.3]);
assert.deepEqual(five.g.season,[0,0,0,0,1]);
assert.deepEqual(five.g.leader,[1,2,3,4,4]);
assert.equal(five.g.leaderName,'Jay White');
five.has('pair'); five.has('ratings'); five.has('season'); assert.match(five.html,/f7charts four/);   // four-graphs-v1: the season flow joins the early card too
assert.match(five.text,/0\.60/); assert.match(five.text,/0\.56/);
assert.match(five.text,/7\.0/); assert.match(five.text,/8\.3/);
assert.match(five.text,/MB/);
assert.match(five.html,/data-before="0"/);
assert.ok(five.html.indexOf('f7head')<five.html.indexOf('f7name'));
assert.ok(five.html.indexOf('f7name')<five.html.indexOf('f7summary'));
assert.ok(five.html.indexOf('f7summary')<five.html.indexOf('f7charts'));
for (const key of ['data-fjhot="1"','data-fjop="1"','data-fjsz="calm"','data-fjx="1"']) assert.ok(five.html.includes(key));
const home=sample([6.5,6.8,7],(d,s)=>{
  const m=d.liveMatch.match;
  Object.assign(m,{home:club,away:opp,hs:1,as:0,hMen:m.aMen,aMen:[]});
  Object.assign(s,m,{mid:[date,club,opp].join('|'),side:'h',min:'90+2′'});
});
assert.equal(home.model.score.min,'90+2');
assert.match(home.text,/90\+2′Birmingham1–0QPR/);
assert.match(home.html,/class="gold">1<\/span><em>–/);
const missing=sample([null],(d,s,p)=>{p.onTarget=null; d.squad[1].goals=null;});
assert.doesNotMatch(missing.text,/유효슈팅|팀득점순위|—|확인 중|확인되면/);
assert.match(missing.text,/모든대회1골시즌출전1경기오늘슈팅4회터치37회/);
assert.doesNotMatch(missing.text,/유효슈팅0회/);
const two=sample([6.1,7]);
two.has('ratings',false); two.has('pair',false);
assert.equal(two.g.ratings,undefined);
assert.equal(two.g.onTarget,2); assert.equal(two.g.touches,37);
assert.equal(sample([null,0,6,'',7]).g.ratings,undefined);
assert.deepEqual(sample([9,0,'6.5',-1,7,8]).g.ratings,[6.5,7,8]); // no sixth appearance
const noToday=sample([8,7,6,5],(d,s,p)=>{p.rating=s.fjIn.r=null;});
assert.deepEqual(noToday.g.ratings,[8,7,6]); assert.equal(noToday.g.rate,undefined);
assert.equal(sample([8,7,6],d=>{d.archive[0].fromLive=true;}).g.ratings,undefined);
assert.equal(sample([8,7,6],d=>{d.archive.push(d.archive[0]);}).g.ratings,undefined);
function strip(d,s,p) {
  d.perf=[]; s.fjIn.sh=p.shots=p.onTarget=p.touches=s.fjIn.xg=p.xg=null;
}
const only=sample([6.5,7,8],strip);
only.has('ratings'); assert.deepEqual(only.g.ratings,[6.5,7,8]);
assert.equal(only.g.games,undefined);
const three=sample([null,7,8],(d,s,p)=>{p.shots=s.fjIn.sh=null; p.onTarget=p.touches=0;});
assert.equal(three.g.shots,undefined); assert.equal(three.g.onTarget,0); assert.equal(three.g.touches,0);
const zero=sample([null],(d,s,p)=>{strip(d,s,p); s.fjIn.xg=0;});
assert.equal(zero.g.xg,0); assert.match(zero.text,/0\.00/);
const rate=sample([7.2],strip);
assert.equal(rate.g.rate,7.2); assert.match(rate.text,/오늘평점/); assert.match(rate.text,/7\.2/);
const pass=sample([null],(d,s,p)=>{strip(d,s,p); p.passes=21; p.passesOk=18;});
assert.equal(pass.g.passesOk,18); assert.match(pass.text,/18\/21|86%/);
const none=sample([null],(d,s)=>{s.fjIn.xg=s.fjIn.sh=null; d.liveMatch.match.as=2;});
none.has('fact'); assert.equal(none.model.h,272);
assert.equal(none.g,undefined);
assert.doesNotMatch(none.text,/0\.00|0\.0평점|0슈팅/);
const photo=sample([null],(d,s)=>{s.photo={}; d.squad[0].apps=null;});
assert.match(photo.html,/data-fjface/); assert.doesNotMatch(photo.text,/\d+경기출전/);
const gap=sample([6,6.5,7,7.5,8],d=>{
  d.perf[0].ps[0].xg=null; d.archive[3].aMen[0].xg=null;
});
assert.ok(Array.isArray(gap.g.games) && gap.g.games.length>=3 && gap.g.games.every(x=>x.xg!=null)); gap.has('ratings');   // gap-skip-v1: unmeasured xG games are stepped over, never zero
const allZero=sample([6,6.5,7],(d,s,p)=>{
  d.perf.forEach(game=>{game.ps[0].xg=0;}); p.xg=s.fjIn.xg=0;
});
assert.deepEqual(allZero.g.games.map(g=>g.xg),[0,0,0]); allZero.has('pair',false);
const rounded=sample([6.2,6.3,6.6,6.5],(d,s,p)=>{
  d.perf.forEach(game=>{game.ps[0].xg=.048;}); p.xg=s.fjIn.xg=.59;
});
assert.match(rounded.text,/0\.14/); // sum .144 before rounding, not .05 × 3
assert.match(rounded.text,/6\.4/);

// The league table is a separate snapshot from season goals and the team leader.
function league(d) {
  d.stats={league:[{key:'goals',title:'득점',rows:[
    {name:'Alex King',team:opp,value:19},
    {name:who,team:club,value:16,mine:true},
    {name:'Ian Fox',team:'WBA',value:16}
  ]}]};
}
function race(d,s,p) {
  league(d);
  d.squad[0].goals=16;
  d.squad[0].apps=25; // partial history with a verified tail
  p.goals=s.fjIn.tdy=s.as=d.liveMatch.match.as=2;
  p.xg=s.fjIn.xg=1.32;
  d.squad[1].assists=5; s.fjIn.ast='Jay White'; s.fjIn.tdyA=1;
}
const marks=[7.3,7.8,6.4,7.2,8.2];
const top=sample(marks,race,'race');
assert.doesNotMatch(top.html,/data-before=/); // a pre-brace total is not a pre-goal counter
assert.equal(top.model.wm,18); assert.equal(top.model.h,348);
assert.equal(top.model.rank.g.find(r=>r.me).rk,'=2');
assert.equal(top.model.rank.g.find(r=>r.me).v,16);
assert.equal(top.g.games.at(-1).g,2); assert.equal(top.g.partial,true);
assert.deepEqual(top.g.season,[16,16,16,16,18]);
for(const key of ['season','games','ratings']) top.has(key);
for(const re of [/공동2위/,/3골차/,/18/,/1\.32/,/2골/,/최근누적/,/7\.4/,/White/i]) assert.match(top.text,re);
const far=sample(marks,(d,s,p)=>{
  race(d,s,p);
  d.stats.league[0].rows.push({name:'Jay West',team:'EVE',value:18},{name:'Ryan Cole',team:'ARS',value:17});
},'race');
assert.match(far.text,/4위/); assert.match(far.text,/King/i);
assert.equal(far.model.rank.g.length,4);
const full=sample(marks,(d,s,p)=>{
  race(d,s,p);
  d.squad[0].apps=4; d.squad[0].goals=2;
  const rows=d.stats.league[0].rows;
  rows[0].value=6; rows[1].value=3; rows[2].value=3;
  d.perf[1].ps[0].g=d.archive[2].hMen[0].goals=2;
  d.perf[1].gf=3;
},'race');
assert.deepEqual(full.g.season,[0,0,2,2,4]);
assert.equal(full.g.partial,undefined); full.has('season');
assert.doesNotMatch(full.text,/최근누적/);
const warm=sample(marks,(d,s,p)=>{
  race(d,s,p);
  d.stats.date='2027-09-23';
  d.stats.league[0].rows[1].value=2;
});
assert.equal(warm.model.wm,18); assert.doesNotMatch(warm.text,/King|Fox/);
const low=sample([7.2],d=>{league(d); d.squad[0].goals=1; d.stats.league[0].rows[1].value=2;});
assert.doesNotMatch(low.text,/King|Fox/i);
for(const invalidate of [
  d=>d.stats.league[0].rows.splice(1,1), // unranked supplemental row
  d=>d.stats.league[0].rows.push({...d.stats.league[0].rows[1]}), // duplicate me
  d=>{d.stats.league[0].rows[1].value=null;},
  d=>{d.stats.league[0].rows[1].id=99;}, // same name, wrong player
  d=>{d.stats.league[0].rows[1].rk='–';},
  d=>{d.stats.league[0].rows[1].rk='0';},
  d=>{d.stats.league[0].rows[1].rk='=3';}, // contradicts table
  d=>{d.stats.league[0].rows[0].value=null;}, // a missing leader must not promote me
  d=>{d.stats.league[0].division='League One';},
  d=>{d.stats.league[0].rows[1].team='WBA'; d.stats.league[0].rows[1].mine=false;},
  d=>{d.stats.league[0].season='2026/27';},
  d=>{d.stats.date='2027-05-30';}, // pre-season snapshot
  d=>{d.stats.date='2027-10-01';}, // newer save than the goal
  d=>{d.stats.league[0].title='기대 득점';},
  d=>{d.stats.league=[];},
  (d,s)=>{delete d.division; delete s.comp; delete s.league;
    delete d.liveMatch.match.comp; delete d.liveMatch.match.league;}
]) {
  let unranked;
  try { unranked=sample(marks,(d,s,p)=>{race(d,s,p); invalidate(d,s);}); }
  catch(err) { throw new Error('Invalid board admitted: '+invalidate,{cause:err}); }
  assert.doesNotMatch(unranked.text,/King|Fox|리그득점순위/i);
}
rankEnabled=false;
assert.equal(sample(marks,race).model.rank,undefined);
rankEnabled=true;

// A cup match never borrows the division board. Released score is included exactly once.
function cup(d,s,p) {
  league(d);
  d.squad[0].goals=5;
  s.comp=d.liveMatch.match.comp='FA컵'; s.league=d.liveMatch.match.league=false;
  s.as=d.liveMatch.match.as=2; s.hs=d.liveMatch.match.hs=1;
  p.shots=s.fjIn.sh=3; p.onTarget=2; p.xg=s.fjIn.xg=.82;
  s.fjIn.ast='Jay White'; s.fjIn.tdyA=1;
  d.cupRuns=[{name:'FA Cup',season:d.season,games:[
    {date:'2027-08-08',gf:2},{date:'2027-09-01',gf:3},{date,gf:2}
  ]}];
}
function cupSample(edit=()=>{}) {
  const result=sample([7],(d,s,p)=>{cup(d,s,p);edit(d,s,p);},'cup');
  assert.doesNotMatch(result.text,/King|Fox|리그|챔피언십/i);
  assert.match(result.text,/FA컵/i);
  return result;
}
const fa=cupSample();
fa.has('cup'); fa.has('shots');
assert.equal(fa.model.rank.cup,true);
assert.equal(fa.model.rank.competition,'FA컵');
assert.deepEqual(fa.model.rank.facts.map(f=>f.value),['3경기 7골','1골','2골']);
assert.match(fa.text,/7골/); assert.match(fa.text,/5골/);
assert.equal(fa.model.wm,6);
assert.deepEqual([fa.g.shots,fa.g.onTarget,fa.g.goals],[3,2,1]);
for(const invalidate of [
  d=>{d.cupRuns[0].name='EFL Cup';},
  d=>{d.cupRuns[0].games[0].comp='EFL Cup';},
  d=>{d.cupRuns[0].season='2026/27';},
  d=>{d.cupRuns[0].games[0].gf=null;},
  d=>{d.cupRuns[0].games.push(d.cupRuns[0].games[0]);},
  d=>{d.cupRuns.push(d.cupRuns[0]);}
]) {
  const stale=cupSample(invalidate);
  assert.equal(stale.model.rank.facts.some(f=>f.label==='팀 누적 득점'),false);
  assert.doesNotMatch(stale.text,/7골|5골/);
}
// The in-FM sender populates the model's optional cache from the fj envelope.
for (const prepare of [race,cup]) {
  const {d,sh}=fixture(marks,prepare), cache={};
  sh.t=1234; sh.fjIn.lg=prepare===race;
  assert.equal(fj.data(d,sh,cache).who,who);
  assert.deepEqual(plain(fj.goalModel(d,sh,cache)), plain(fj.goalModel(d,sh)));
}
const scoped=cupSample(d=>{
  d.stats.boards=[
    {comp:'EFL Cup',title:'득점',rows:[{name:'WrongCup',team:opp,value:12}]},
    {comp:'FA Cup',title:'득점',rows:[{name:who,team:club,value:1}]}
  ];
});
assert.deepEqual(scoped.model.rank.g.map(r=>r.n),[who]);
assert.equal(scoped.model.rank.facts[0].value,'3경기 7골');
assert.doesNotMatch(scoped.text,/WrongCup/);
const noAssist=cupSample((d,s)=>{delete s.fjIn.ast; delete s.fjIn.tdyA;});
assert.doesNotMatch(noAssist.text,/White|→/i);
rankEnabled=false;
assert.equal(cupSample().model.rank,undefined);
rankEnabled=true;

// Bad identity/side/score never creates an optimistic full card.
for(const invalid of [
  (d,s)=>{s.fjIn.ambiguous=true;}, (d,s)=>{s.side='?';},
  (d,s)=>{s.hs=null;}, d=>{d.squad.push({...d.squad[0]});}
]) {
  const {d,sh}=fixture([7],invalid);
  assert.equal(fj.goalModel(d,sh),null); assert.equal(fj.goal(d,sh),null);
}
// Simulate mount, late refresh and disposal before the frame. No wall-clock sleeps.
const queued=[], played=[];
window.queueMicrotask=fn=>queued.push(fn);
const {d,sh}=fixture([6.5,7]);
function mount(mounted=true) {
  document.querySelector=()=>mounted?{classList:{add:key=>played.push(key)}}:null;
  const result=fj.goal(d,sh);
  while(queued.length) queued.shift()();
  return result;
}
const start=mount();
sh.fjIn.ast='Jay White';
const late=mount();
assert.equal(start.h,late.h);
assert.deepEqual(played,['f7play']);
sh.at++; sh.as++; sh.fjIn.tdy++;
mount(false);
assert.equal(played.length,1,'unmounted card must not animate');
sh.at++; sh.as++; sh.fjIn.tdy++;
mount();
assert.equal(played.length,2,'new goal permits one fresh animation');
const css=styles['fj7-css'].textContent;
assert.match(css,/prefers-reduced-motion/);
assert.match(css,/width:\s*700px/);
assert.doesNotMatch(css,/gradient\(|box-shadow:|text-shadow:|blur\(/);
console.log('PASS fj4: '+count+' cards + invalid inputs, 700px GPT-A, v2 heights, measured history, league gates, cup scope');

