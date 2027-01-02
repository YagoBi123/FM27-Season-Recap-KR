'use strict';
// node dev/checks/cases/fj4_test.js . (append --model-only for a source bundle without mod-infm.js)
// Real model and in-FM JSON sender in isolated VMs, with no browser, FM or network.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = process.argv[2] || path.resolve(__dirname, '../../..');
for (const edition of ['ai/SeasonRecapAI','basic/SeasonRecap']) run(edition);

function run(edition) {
const liveDir=path.resolve(root,edition,'live');
const file=path.join(liveDir,'mod-fjcard.js');
const YG = { fjH: { perfAll: d => ({games:d.perf}), mcStore: d => ({list:d.archive}) } };
let rankEnabled = true, count = 0;
const window={YG,addEventListener(){}};
vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
  window, localStorage:{getItem:key=>key==='yagobi.fjrank' && !rankEnabled ? '0' : null}
}, {filename:file});
const fj=YG.mods.fjcard;
assert.equal(typeof fj.goal,'function','SCE1 web renderer');
assert.equal(typeof fj.easyCard,'function');
assert.equal(typeof fj.mom,'function','Match Centre player card retained');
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
function sample(values,edit) {
  const {d,sh}=fixture(values,edit);
  const raw=fj.goalModel(d,sh);
  assert.ok(raw,'expected a v2 scoring model');
  const wire=JSON.stringify(raw, (k,v)=>{
    if(typeof v==='number') assert(Number.isFinite(v), k+' must survive JSON');
    return v;
  });
  assert(Buffer.byteLength(wire)<=16384,'FjData.ReadCard size limit');
  const model=JSON.parse(wire);
  const g=model.graphs, fact=model.polish.fact;
  assert.equal(model.v,2);
  assert.notEqual(!!g,!!fact);
  assert.equal(model.h,216+(model.ast?32:0)+(fact?56:100),'v2 FjData.Valid height');
  assert.deepEqual([model.score.home,model.score.away,model.score.hs,model.score.as,model.score.side],
    [sh.home,sh.away,sh.hs,sh.as,sh.side]);
  assert.equal(model.who.last,'BIRD');
  assert.equal(model.who.faceKey,who);
  assert.equal(model.wm,d.squad[0].goals+sh.fjIn.tdy);
  assert.equal(model.tiles[0].value,String(model.wm));
  assert(model.tiles.length<=3 && model.tiles.every(t=>t.label && t.value!=null));
  assert.equal(model.form.at(-1),sh.fjIn.tdy);
  assert(model.form.length<=5 && model.form.every(n=>Number.isInteger(n) && n>=0));
  if(model.rank) {
    assert.equal(model.rank.n,4);
    assert(model.rank.g.length<=4 && model.rank.a.length<=2);
    for(const r of [...model.rank.g,...model.rank.a]) assert(r.v>=0 && r.n);
  }
  if (model.ast) assert.equal(model.ast.name,sh.fjIn.ast);
  count++;
  return {model,g};
}

// Keep the old history regressions. perf[].ps[].r is an estimate, never a rating sample.
const five=sample([5.9,6,7,8,8.3]);
assert.deepEqual(five.g.ratings,[5.9,6,7,8,8.3]);
assert.deepEqual(five.g.season,[0,0,0,0,1]);
assert.deepEqual(five.g.leader,[1,2,3,4,4]);
assert.equal(five.g.leaderName,'Jay White');
assert.deepEqual(five.g.games.map(g=>g.opp),['FC0','FC1','FC2','FC3',opp]);
assert.equal(five.g.games.slice(0,-1).reduce((sum,row)=>sum+row.xg,0).toFixed(2),'0.60');
assert.equal(five.g.xg,.56);
assert.equal(five.g.rate,8.3);
assert.equal(five.model.tiles.find(t=>t.unit==='xG').value,'0.56');
assert.equal(five.model.tiles.find(t=>t.top).top[0].n,'Jay White');
assert.equal(five.model.tags.some(t=>t.t==='시즌 첫 골'),true);
const home=sample([6.5,6.8,7],(d,s)=>{
  const m=d.liveMatch.match;
  Object.assign(m,{home:club,away:opp,hs:1,as:0,hMen:m.aMen,aMen:[]});
  Object.assign(s,m,{mid:[date,club,opp].join('|'),side:'h',min:'90+2′'});
});
assert.equal(home.model.score.min,'90+2');
assert.deepEqual([home.model.score.home,home.model.score.hs,home.model.score.as,home.model.score.side],[club,1,0,'h']);
const missing=sample([null],(d,s,p)=>{p.onTarget=null; d.squad[1].goals=null;});
assert.equal(missing.g.onTarget,undefined);
assert.equal(missing.model.tiles.some(t=>t.top),false);
const two=sample([6.1,7]);
assert.equal(two.g.games,undefined);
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
assert.deepEqual(only.g.ratings,[6.5,7,8]);
assert.equal(only.g.games,undefined);
const three=sample([null,7,8],(d,s,p)=>{p.shots=s.fjIn.sh=null; p.onTarget=p.touches=0;});
assert.equal(three.g.shots,undefined); assert.equal(three.g.onTarget,0); assert.equal(three.g.touches,0);
const zero=sample([null],(d,s,p)=>{strip(d,s,p); s.fjIn.xg=0;});
assert.equal(zero.g.xg,0); assert.equal(zero.model.tiles.find(t=>t.unit==='xG'),undefined);  // late-figures-v1: a scorer never has 0.00 xG, FM just has not filled it yet
const rate=sample([7.2],strip);
assert.equal(rate.g.rate,7.2);
const pass=sample([null],(d,s,p)=>{strip(d,s,p); p.passes=21; p.passesOk=18;});
assert.equal(pass.g.passesOk,18); assert.equal(pass.g.passes,21);
const none=sample([null],(d,s)=>{s.fjIn.xg=s.fjIn.sh=null; d.liveMatch.match.as=2;});
assert.ok(none.model.polish.fact); assert.equal(none.model.h,272);
assert.equal(none.g,undefined);
assert.equal(none.model.tiles.some(t=>t.unit==='xG'),false);
const photo=sample([null],(d,s)=>{s.photo={}; d.squad[0].apps=null;});
assert.equal(photo.model.who.faceKey,who); assert.equal(photo.model.tiles[0].sub,'오늘 1골');
const gap=sample([6,6.5,7,7.5,8],d=>{
  d.perf[0].ps[0].xg=null; d.archive[3].aMen[0].xg=null;
});
assert.ok(Array.isArray(gap.g.games) && gap.g.games.length>=3 && gap.g.games.every(x=>x.xg!=null)); assert.equal(gap.g.ratings.length,5);   // gap-skip-v1: unmeasured xG games are stepped over, never zero
const allZero=sample([6,6.5,7],(d,s,p)=>{
  d.perf.forEach(game=>{game.ps[0].xg=0;}); p.xg=s.fjIn.xg=0;
});
assert.deepEqual(allZero.g.games.map(g=>g.xg),[0,0,0]);
const rounded=sample([6.2,6.3,6.6,6.5],(d,s,p)=>{
  d.perf.forEach(game=>{game.ps[0].xg=.048;}); p.xg=s.fjIn.xg=.59;
});
assert.equal(rounded.g.games.slice(0,-1).reduce((sum,row)=>sum+row.xg,0).toFixed(2),'0.14');
assert.deepEqual(rounded.g.ratings,[6.2,6.3,6.6,6.5]);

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
const top=sample(marks,race);
assert.equal(top.model.score.as,2);
assert.equal(top.model.wm,18); assert.equal(top.model.h,348);
assert.equal(top.model.rank.g.find(r=>r.me).rk,'=2');
assert.equal(top.model.rank.g.find(r=>r.me).v,16);
assert.equal(top.g.games.at(-1).g,2); assert.equal(top.g.partial,true);
assert.deepEqual(top.g.season,[16,16,16,16,18]);
assert.deepEqual(top.g.ratings,marks);
assert.equal(top.g.xg,1.32);
assert.equal(top.model.rank.g[0].v-top.model.rank.g.find(r=>r.me).v,3);
assert.equal(top.model.ast.name,'Jay White');
assert.equal(top.model.ast.line[0].t,'시즌 6도움');
const far=sample(marks,(d,s,p)=>{
  race(d,s,p);
  d.stats.league[0].rows.push({name:'Jay West',team:'EVE',value:18},{name:'Ryan Cole',team:'ARS',value:17});
});
assert.equal(far.model.rank.g.find(r=>r.me).rk,'=4'); assert.equal(far.model.rank.g[0].n,'Alex King');
assert.equal(far.model.rank.g.length,4);
const full=sample(marks,(d,s,p)=>{
  race(d,s,p);
  d.squad[0].apps=4; d.squad[0].goals=2;
  const rows=d.stats.league[0].rows;
  rows[0].value=6; rows[1].value=3; rows[2].value=3;
  d.perf[1].ps[0].g=d.archive[2].hMen[0].goals=2;
  d.perf[1].gf=3;
});
assert.deepEqual(full.g.season,[0,0,2,2,4]);
assert.equal(full.g.partial,undefined);
const warm=sample(marks,(d,s,p)=>{
  race(d,s,p);
  d.stats.date='2027-09-23';
  d.stats.league[0].rows[1].value=2;
});
assert.equal(warm.model.wm,18); assert.equal(warm.model.rank.g.find(r=>r.me).v,2);
const low=sample([7.2],d=>{league(d); d.squad[0].goals=1; d.stats.league[0].rows[1].value=2;});
assert.equal(low.model.rank.g.find(r=>r.me).v,2);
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
  assert(!unranked.model.rank?.g.some(row=>row.me),'invalid scorer rank: '+invalidate);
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
  const result=sample([7],(d,s,p)=>{cup(d,s,p);edit(d,s,p);});
  assert.doesNotMatch(JSON.stringify(result.model.rank||{}),/King|Fox|리그|챔피언십/i);
  assert.equal(result.model.score.comp,'FA컵');
  return result;
}
const fa=cupSample();
assert.equal(fa.model.rank.cup,true);
assert.equal(fa.model.rank.competition,'FA컵');
assert.deepEqual(fa.model.rank.facts.map(f=>f.value),['3경기 7골','1골','2골']);
assert.equal(fa.model.rank.g.length,0);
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
  assert.deepEqual(stale.model.rank.facts.map(f=>f.value),['1골','2골']);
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
assert.doesNotMatch(JSON.stringify(scoped.model.rank),/WrongCup/);
const noAssist=cupSample((d,s)=>{delete s.fjIn.ast; delete s.fjIn.tdyA;});
assert.equal(noAssist.model.ast,undefined);
rankEnabled=false;
assert.equal(cupSample().model.rank,undefined);
rankEnabled=true;

// Bad identity/side/score never creates an optimistic full card.
for(const invalid of [
  (d,s)=>{s.fjIn.ambiguous=true;}, (d,s)=>{s.side='?';},
  (d,s)=>{s.hs=null;}, d=>{d.squad.push({...d.squad[0]});}
]) {
  const {d,sh}=fixture([7],invalid);
  assert.equal(fj.goalModel(d,sh),null);
}
// Folded projection only. Repeated digits in e.g. a shirt number, the clock
// and a score represent different facts. Each statistic gets just one owner.
assert.equal(five.model.easy.ribbon,'');
assert.equal(five.model.easy.tags[0],'선제골');
assert.equal(five.model.easy.record,'시즌 첫 골');
assert.equal(five.model.easy.how,'72′');
assert.equal(five.model.easy.tiles.length,3);
assert.deepEqual(five.model.easy.matches.map(m=>m.r),[5.9,6,7,8,8.3]);
assert.deepEqual(five.model.easy.matches.map(m=>m.sh),[null,null,null,null,4]);
assert.deepEqual(gap.model.easy.matches.map(m=>m.r),[6,6.5,7,7.5,8]);
assert.equal(gap.model.easy.matches[3].xg,null);
assert.equal(zero.model.easy.matches.at(-1).xg,0);
assert.equal(noToday.model.easy.matches.at(-1).r,null);
assert.equal(only.model.easy.matches.length,3);
assert.equal(home.model.easy.how,'90+2′');
assert.equal(top.model.easy.how,'72′ · 도움 White');
assert.equal(top.model.easy.tiles[2].value,'2골');
assert.equal(top.model.easy.race.pct,18/19,'league goals with today against the league leader');
assert.deepEqual([top.model.easy.race.left,top.model.easy.race.right],['시즌 18골','득점왕 1위 King 19골']);
{ // race-now-v1 (PC 12-23): 14 league goals before the match, the leader on 15: one goal later both stand on 15, on every part of the card
  const one=(own,extra)=>sample(marks,(d,s,p)=>{ race(d,s,p); s.fjIn.tdy=p.goals=s.as=d.liveMatch.match.as=1; d.squad[0].goals=15;
    const r=d.stats.league[0].rows; r[0].value=15; r[1].value=own; r[2].value=9; if (extra) extra(d,s,p); }).model;
  const m=one(14), e=m.easy;
  assert.deepEqual([e.race.left,e.race.right,e.race.pct],['리그 15골','득점왕 공동 1위 King 15골',1]);
  assert.equal(JSON.stringify(m.rank).includes('"now"'),false,'the packet stays as it was');
  const lead=one(15).easy; assert.deepEqual([lead.race.left,lead.race.right,lead.race.pct,lead.tiles[2].value,lead.tiles[2].sub],['시즌 16골','2위 King 15골',1,'1위','2위와 1골 차']);
  assert.equal(one(16).easy.race.left,'시즌 16골','a board that already holds the goal is not counted twice');
}
assert.equal(fa.model.easy.race,null,'no league race on a cup board');
assert.equal(fa.model.easy.tiles[2].value,'1골'); assert.equal(fa.model.easy.tiles[2].label,'오늘','sce-third-v1: no league rank → today, never —');
const isolated=sample(marks,(d,s,p)=>{
  race(d,s,p);
  Object.assign(s.fjIn,{tdy:1,goalType:'RightFooted'});
  p.goals=s.as=d.liveMatch.match.as=1;
  d.archive[0].hMen[0].shots=0;
  d.archive[2].hMen[0].shots=6;
  d.archive[2].hMen[0].rating=null;
  d.squad[0].number=12;
});
const easy=isolated.model.easy;
assert.equal(easy.number,'12');
assert.equal(easy.how,'72′ 오른발 · 도움 White');
assert.deepEqual(easy.matches.map(m=>m.sh),[0,null,6,null,4]);
assert.deepEqual(easy.matches.map(m=>m.r),[7.3,7.8,null,7.2,8.2]);
assert.deepEqual(easy.tiles[2],{label:'리그 득점',value:'2위',sub:'1위와 2골 차'});
const folded=[easy.record,...easy.tags,easy.how,easy.ribbon,...easy.tiles.flatMap(t=>[t.label,t.value,t.sub])].join(' ');
for (const fact of ['17','1위와 2골 차','도움 White','26경기'])
  assert.equal(folded.split(fact).length-1,1,fact+' must be shown once');
assert.doesNotMatch(folded,/Roque|King|골 전환율|최근 평점|기대득점|오늘 1골|[?？]/);
const sparse=fixture([7]);
delete sparse.d.squad[0].goals;
assert.match(fj.goal(sparse.d,sparse.sh).html,/선제골/);

// SCE2 folds the same v2 data into a ring and one stats line.
const rankedHtml=fj.easyCard(isolated.model);
assert.match(rankedHtml,/class="fje-ring[^"]*"[^>]*--pct:89%/);
assert.match(rankedHtml,/링 = 득점왕 1위까지 89%/); // race-now-v1: 16 league goals before the match and today's one
assert.match(rankedHtml,/class="fje-photo"[^>]*>12<\//);
assert.doesNotMatch(rankedHtml,/initials|>MB<|fje-tile/);
assert.match(rankedHtml,/class="fje-how"[^>]*><span>72′ · 오른발 · 도움 White<\/span><small>선제골<\/small>/);
const statsText=html=>(html.match(/class="fje-stats"[^>]*>(.*?)<\/div>/s)?.[1] || '')
  .replace(/<[^>]+>/g,'').replace(/&nbsp;|\s+/g,' ').trim();
assert.equal(statsText(rankedHtml),'시즌 17골 · 팀 득점 1위 · 리그 득점 2위');
assert.match(statsText(fj.easyCard(top.model)),/오늘 슈팅 4 · xG 1\.32 · 평점 8\.2$/);
const capped=fj.easyCard({...isolated.model,easy:{...easy,race:{...easy.race,pct:1.2}}});
assert.match(capped,/--pct:100%/);
assert.match(capped,/링 = 득점왕 1위까지 100%/);
YG.fjH.faceHtml=()=>'<span class="initials fje-img">MB</span>';
const fallback=fj.easyCard({...isolated.model,col:'#112244'});
delete YG.fjH.faceHtml;
assert.match(fallback,/class="fje-photo"[^>]*#112244[^>]*>12<\//);
assert.doesNotMatch(fallback,/initials|>MB</);
const seasonHtml=fj.easyCard(fa.model);
assert.match(seasonHtml,/class="fje-ring[^"]*"[^>]*--pct:60%/);
assert.match(seasonHtml,/시즌 10골까지 60%/);
const bare=fj.goal(sparse.d,sparse.sh).html;
assert.match(bare,/class="fje-ring/);
assert.match(bare,/class="fje-how"[^>]*><span>72′<\/span><small>선제골<\/small>/);
assert.doesNotMatch(bare,/--pct:|fje-cap|initials|>MB</);

// season-turn-v1: squad totals read in last season never count on into a match of the next one
{ const turn=fixture([7]); turn.d.season='2026/27'; turn.d.squad[0].goals=23;
  assert.equal(fj.goalModel(turn.d,turn.sh),null,'2026/27 totals in a match of 2027-09');
  turn.d.season='2027/28'; assert.equal(fj.goalModel(turn.d,turn.sh).wm,24,'same season counts as before');
  turn.d.season='2027'; assert.equal(fj.goalModel(turn.d,turn.sh).wm,24,'a calendar-year season holds until 1 January');
  turn.d.season='2026'; assert.equal(fj.goalModel(turn.d,turn.sh),null,'calendar-year season of the year before');
  delete turn.d.season; assert.equal(fj.goalModel(turn.d,turn.sh).wm,24,'no season name: as before'); }
const opponent=fixture([7]);
opponent.d.liveMatch.match.mineHome=true;
assert.equal(fj.goalModel(opponent.d,opponent.sh),null);
const conceded=fj.goal(opponent.d,opponent.sh).html;
assert.match(conceded,/GOAL/);
assert.doesNotMatch(conceded,/Max|Bird|이 골의 기록|자세히/);
if (process.argv.includes('--model-only')) {
  console.log('PASS fj4 '+edition+' · '+count+' cards, history, league/cup, SCE1 folded and detail data (sender tests not run)');
  return;
}

// Capture actual POST bodies. Expose the production sender in this VM only.
const sender=path.join(liveDir,'mod-infm.js'), posts=[];
const source=fs.readFileSync(sender,'utf8');
const hook=source.lastIndexOf('Y.mods.infm =');
assert(hook>0,'locate the in-FM sender in '+sender);
const api="Y.testSend = function(d,g,c,words) { FJ=g; S.on=true; S.words=words; fjSend(d,d.liveMatch.match,false,g,c,[],72); };";
vm.runInNewContext(source.slice(0,hook)+api+source.slice(hook),{
  window, TextEncoder, localStorage:{getItem:()=>null},
  fetch:(url,req)=>{posts.push({url,method:req.method,body:JSON.parse(req.body)});return Promise.resolve({ok:true});}
},{filename:sender});
for (const prepare of [race,cup]) {
  const {d,sh}=fixture(marks,prepare), m=d.liveMatch.match;
  YG.mcLeagueMatch=()=>m.league;
  const g={id:sh.mid,u:m.as,t:m.hs,sent:{}};
  const event={who,score:m.as,mean:sh.mean,ast:sh.fjIn.ast};
  posts.length=0;
  YG.testSend(d,g,event,['scorer']);
  YG.testSend(d,g,event,['scorer']);
  assert.equal(posts.length,1,'a goal at the same score may be sent just once');
  const {url,method,body}=posts[0];
  assert.deepEqual([url,method],['/api/infm/push','POST']);
  assert.deepEqual([body.kind,body.mid,body.who,body.t,body.goalNo],['fj',sh.mid,who,72,m.as]);
  assert.equal(body.card?.v,2);
  assert.equal(body.card.score.as,m.as);
  assert.equal(body.card.rank.cup,prepare===cup);
  assert.equal(body.card.ast.name,sh.fjIn.ast);
  assert.equal(body.card.wm,body.sea.g);
  assert.equal(body.card.graphs.xg,body.tdy.xg);
  assert.equal(body.card.graphs.goals,body.tdy.g);
  assert(Buffer.byteLength(JSON.stringify(body.card))<=16384);
}
// Replay defers a pending goal. A stale score or disabled feed must suppress it.
for(const mode of ['resume','stale','off']) {
  const {d,sh}=fixture(marks);
  const g={id:sh.mid,u:1,t:0,sent:{},replay:true};
  const event={who,score:1,mean:sh.mean};
  posts.length=0;
  YG.testSend(d,g,event,mode==='off'?['info']:['scorer']);
  assert.equal(posts.length,0,mode);
  const pending=Object.values(g.sent)[0];
  if (mode==='off') { assert.equal(pending?.resume,undefined); continue; }
  g.replay=false;
  if(mode==='stale')g.u=2;
  pending.resume();pending.resume();
  assert.equal(posts.length,mode==='resume'?1:0,mode);
}
// A delayed shot row enriches the same goal, without double counting or a second refill.
const {d,sh}=fixture(marks), m=d.liveMatch.match, row=m.aMen[0];
const g={id:sh.mid,u:1,t:0,sent:{}}, event={who,score:1,mean:sh.mean};
m.live=true; row.shots=row.xg=null;
posts.length=0;
YG.testSend(d,g,event,['scorer']);
assert.equal(posts[0].body.card.graphs.xg,undefined);
assert.ok(g.fill);
const refill=g.fill.again;
refill(d);
assert.equal(posts.length,1);
row.shots=4;row.xg=.56;
refill(d);refill(d);
assert.equal(posts.length,2);
const after=posts[1].body;
assert.equal(after.goalNo,1); assert.equal(after.card.wm,1);
assert.equal(after.card.graphs.xg,.56);assert.equal(after.card.graphs.shots,4);
// late-help-v1: figures are in, only the man who set it up is still awaited; the incident's late second name redraws the card once.
assert.equal(g.fill.full,true);
YG.mcIncMin=i=>i.min; m.aInc=[{type:'goal',p:who,p2:'Jay White',min:72}];
refill(d);refill(d);
assert.equal(posts.length,3);
assert.equal(posts[2].body.card.ast.name,'Jay White'); assert.equal(posts[2].body.card.wm,1); assert.equal(posts[2].body.goalNo,1);
// rate-refill-v1: FM's rating for the goal comes last. A small move is not it; the real one redraws the card once and ends the watch.
const rated=row.rating; row.rating=+(rated+.1).toFixed(1); refill(d); assert.equal(posts.length,3);
row.rating=+(rated+.7).toFixed(1); refill(d);refill(d); assert.equal(posts.length,4);
assert.equal(posts[3].body.card.easy.matches.at(-1).r,row.rating);
assert.equal(g.fill,null);
console.log('PASS fj4 '+edition+' · '+count+' v2 cards, history, league/cup, invalid inputs, POST replay and refill');
}

