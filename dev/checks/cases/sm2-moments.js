/* Run with node dev/checks/cases/sm2-moments.js. Uses the real card module, no server or FM. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const files = ['ai/SeasonRecapAI/live','basic/SeasonRecap/live','src']
  .map(base=>path.resolve(__dirname,'../..','..',base,'mod-fjcard.js')).filter(file=>fs.existsSync(file));
assert(files.length, 'mod-fjcard.js was not found');
const date='2026-12-19', season='2026/27', club='Leyton Orient', home='Blackburn', division='Championship';
const G='Mamadou Doumbia', A='H. Koné', B='B. Smith', C='C. Cook';
const hit=(time,p=G,p2='',goalType='')=>({time:String(time),p,p2,type:'1',goalType});
const past=(g,i,a=0,opp='Other')=>({date:'2026-11-'+String(i+1).padStart(2,'0'),g,a,opp});
const row=(name,value)=>({name,value,mine:name===G || name===A});
function check(file) {
  let pre, count=0;
  const document={getElementById:()=>null,createElement:()=>({}),head:{appendChild(){}}};
  const window={YG:{fjH:{loadJson:key=>key==='yagobi.fj.pre'?pre:null}}};
  vm.runInNewContext(fs.readFileSync(file,'utf8'),{window,document},{filename:file});
  const M=window.YG.mods.fjcard;
  function scene(events=[hit(56)], opts={}) {
    const {goals=4,assists=2,against=[],period='SecondHalf',sm2={},boards=[]}=opts;
    pre={club,season,at:date,sm2};
    const m={period,home,away:club,hs:against.length,as:events.length,date,live:true,comp:division,
      hInc:against,aInc:events,...opts.match};
    const squad=[{name:G,goals,apps:opts.apps??8,assists:opts.gAssists??0,number:11},
      {name:A,goals:opts.aGoals??1,apps:opts.aApps??8,assists,number:7},{name:B,goals:1},{name:C,goals:0}];
    const d={club,season,squad,division,gameDate:date,stats:{date,league:boards,division},liveMatch:{match:m}};
    const last=events[events.length-1], sh={mid:[date,home,club].join('|'),side:'a',home,away:club,hs:m.hs,as:m.as,
      min:last.time,who:last.p,fjIn:{who:last.p,ast:last.p2,tdy:1,tdyA:1,lg:true},...opts.show};
    return {d,sh,m};
  }
  const read=({d,sh})=>M.moment(d,sh);
  function expect(scene,word,label,side) {
    const r=read(scene);
    assert.equal(r?.word??null,word,'case '+(count+1)+': '+JSON.stringify(r));
    if (label!=null) assert.equal(r.label,label);
    if (side!=null) assert.equal(r.side,side);
    ++count;
    return r;
  }
  const two=[hit(12),hit(34)], three=[...two,hit(56)];
  expect(scene(two),'멀티골');
  const hat=scene(three);
  assert.equal(expect(hat,'HAT-TRICK','해트트릭').detail,'오늘 3골 | 12′ 34′ 56′');
  expect(scene([...three,hit(67)]),'포트트릭');
  expect(scene([...three,hit(67),hit(76)]),'오늘 5골');
  const delta=scene(three,{show:{smDelta:true},match:{aInc:[],aMen:[{name:G,goals:3}]}});
  delta.sh.fjIn.tdy=3;
  assert.equal(expect(delta,'HAT-TRICK').detail,'오늘 3골');
  delta.sh.review=1;
  expect(delta,null);
  expect(scene(three.map(e=>({...e,goalType:'Header'}))),'HAT-TRICK','헤더 해트트릭');
  expect(scene([hit(12,G,'','PK'),...three.slice(1)]),'HAT-TRICK','해트트릭');
  const oneDown={against:[hit(26,'X')]};
  expect(scene([hit(84)],oneDown),null);
  assert.match(expect(scene([hit(85)],oneDown),'극장골').detail,/동점/);
  expect(scene([hit('90+3')],oneDown),'극장골');
  for (const period of ['FirstHalf','ExtraTimeSecondHalf','']) expect(scene([hit(89)],{...oneDown,period}),null);
  expect(scene([hit(10,B),hit(70)],oneDown),null); // the opponent tied 1–1
  expect(scene([hit(30,B),hit(70)],oneDown),'역전골');
  expect(scene([...two,hit(89)],{against:[hit(19,'X'),hit(29,'Z')]}),'HAT-TRICK','해트트릭','극장골 · 89′ 역전 2–3');
  expect(scene(undefined,{goals:9}),'시즌 10호 골');
  expect(scene(undefined,{goals:10}),null);
  function race(me,rival,assist=false,base=me-1,changes={}) {
    const name=assist?A:G;
    return scene([hit(60,G,assist?A:'')],{goals:7,assists:7,
      sm2:{league:{[assist?'a':'g']:{[name]:base}}},
      boards:[{title:assist?'도움':'득점',rows:[row(name,me),row('Wright',rival)],...changes}]});
  }
  expect(race(5,4),'득점 단독 1위');
  expect(race(6,4),null);
  expect(race(5,4,false,5),null); // existing leader, delayed 5 instead of 6
  expect(race(5,4,false,4,{kept:date}),null);
  expect(race(4,4),'득점 공동 1위');
  expect(race(5,4,true),'도움 단독 1위');
  expect(race(4,4,true),'도움 공동 1위');
  expect(scene(undefined,{goals:7,sm2:{league:{g:{[G]:4}}},boards:[{title:'득점',
    rows:[row('Wright',7),row('Jones',5),row('Smith',5),row('King',5),row(G,5)]}]}),'','리그 득점 2위 ▲3');
  const late=race(5,4,false,4,{date:'2026-12-18'});
  expect(late,null);
  late.d.stats={...late.d.stats,league:[{...late.d.stats.league[0],date}]};
  expect(late,'득점 단독 1위');
  late.m.comp='FA Cup';
  late.sh.fjIn.lg=false;
  expect(late,null);
  const setup=[hit(8,B,A),hit(23,C,A),hit(46,G,A)];
  const helper=scene(setup);
  assert.equal(expect(helper,'ASSIST HAT-TRICK','도움 해트트릭').a,3);
  expect(scene(three.map(e=>({...e,p2:A}))),'HAT-TRICK','해트트릭','도움 해트트릭');
  expect(scene([...setup,hit(71,G,A)]),'오늘 4도움');
  expect(scene([hit(46,G,A)],{assists:9}),'시즌 10호 도움');
  expect(scene([hit(46,G,A)],{assists:10}),null);
  expect(scene([hit(46,G,A)],{assists:14}),'시즌 15호 도움');
  expect(scene([hit(46,G,A)],{assists:19}),'시즌 20호 도움');
  expect(scene([hit(12,G,A),hit(34,G,A)]),'멀티골','멀티골','멀티 도움 · Doumbia ← Koné 오늘 두 번째');
  expect(scene([hit(12,B,G),hit(34)]),'','오늘 1골 1도움');
  expect(scene([hit(12,A),hit(34,G,A)]),'','오늘 1골 1도움');
  expect(scene([hit(12,B,G),hit(17,C,G),hit(34),hit(38)]),'멀티골','멀티골','Doumbia · 오늘 2골 2도움');
  expect(scene([hit(7,B,G),...three]),'HAT-TRICK','해트트릭','Doumbia · 오늘 3골 1도움');
  expect(scene([hit(12,B),hit(17,A),hit(20,B),hit(28,C),hit(34)]),'','우리 팀 5골째');
  function high(gf,played=1,against=[]) {
    const sample=scene([hit(12,B),hit(27,C),hit(56,G)],{against,apps:1,aApps:1});
    sample.d.status={played};
    sample.d.fixtures=[{d:'2026-12-10',o:'Rovers',c:division,gf,ga:1,h:1,r:'W',l:1},
      {d:date,o:home,c:division,h:0,l:1}];
    return sample;
  }
  expect(high(2),'','시즌 최다 3골 차 리드');
  expect(high(3),null); // 3–1 can already have included a three-goal lead
  expect(high(2,2),null); // missing fixture
  expect(high(1,1,[hit(38,'X')]),null); // already led by two today
  expect(high(1,1,[hit(15,'X')]),'','시즌 최다 2골 차 리드');
  const unknown=high(2); unknown.d.fixtures[0].gf=null;
  expect(unknown,null);
  expect(scene([...setup.slice(0,2),hit(46,G,'?')]),null);
  expect(scene([...setup.slice(0,2),{...hit(46,G,A),type:'Own Goal'}]),null);
  for (const show of [{var:1},{og:1},{smSkip:true}]) expect(scene(three,{show}),null);
  for (const match of [{period:'Penalties'},{replay:'True'},{mscore:'1-1 (4-5)'},{hInc:[{type:7}]}])
    expect(scene(three,{match}),null);
  hat.sh.var=1; expect(hat,null);
  helper.m.as=2; helper.m.aInc=setup.slice(0,2);
  expect(helper,null);
  helper.sh.review=1; helper.m.as=3; helper.m.aInc=[...helper.m.aInc,hit(46,G,'')];
  expect(helper,null); // same scorer, score and time, cancelled assist no longer counted
  const revise=scene([hit(3,B,A),hit(33,C,A),hit(56,G,A)]);
  const original=M.goalModel(revise.d,revise.sh);
  revise.m.aInc[2].p2='';
  const corrected=M.goalModel(revise.d,revise.sh);
  assert.equal(corrected.moment,null); assert.equal(corrected.ast,undefined);
  assert(corrected.momentAt>original.momentAt);
  const history=(gs,apps=gs.length)=>scene(undefined,{goals:gs.reduce((s,n)=>s+n,0),apps,
    sm2:{rows:{[G]:gs.map((n,i)=>past(n,i))}}});
  expect(history([0,1]),null);
  expect(history([0,1,1]),'','3경기 연속 골');
  expect(history([0,1,1,1,1]),'5경기 연속 골');
  expect(history([0,1,1,1,1],6),null);
  expect(history([1,0,0,0,0,0,0]),'','7경기 만의 골');
  expect(history([1,0,0,0,0,0,0],8),null);
  expect(scene(undefined,{goals:2,apps:3,sm2:{rows:{[G]:[past(1,0,0,home),past(1,1,0,home),past(0,2)]}}}),'','이 팀 상대 3경기 연속 골');
  expect(scene(undefined,{goals:1,gAssists:1,apps:2,sm2:{rows:{[G]:[past(1,0),past(0,1,1)]}}}),'','3경기 연속 공격 포인트');
  expect(scene([hit(56,G,A)],{aApps:2,sm2:{rows:{[A]:[past(0,0,1),past(1,1,1)]}}}),'','3경기 연속 도움');
  expect(scene([hit(56,G,A)],{aApps:2,sm2:{rows:{[A]:[past(0,0,null),past(1,1,1)]}}}),null);
  const record=goals=>scene(undefined,{goals,sm2:{club:23,clubPast:23}});
  assert.match(expect(record(22),'구단 기록').detail,/타이/);
  assert.match(expect(record(23),'구단 기록').detail,/경신/);
  expect(scene(undefined,{sm2:{best:{[G]:4}}}),'개인 최다골');
  const all=scene(undefined,{goals:9});
  pre.car={[G]:[22,24]};
  expect(all,'구단 통산 25골','구단 통산 25골','시즌 10호 골');
  const first=scene(undefined,{goals:0});
  pre.car={[G]:[8,0]};
  expect(first,'구단 첫 골');
  // fjSmPre can have authoritative rows even if the legacy pre.car is empty.
  const ranked=(line,goals=4,events)=>scene(events,{goals,sm2:{rank:{[G]:line}}});
  expect(ranked([40,24,4]),'구단 통산 25골');
  expect(ranked([70,48,4],4,two),'구단 통산 50골','구단 통산 50골','멀티골');
  expect(ranked([40,24,4],4,two),'멀티골','멀티골','');
  expect(ranked([8,0,0],0),'구단 첫 골');
  expect(ranked([40,24,3]),null);
  expect(ranked([40,null,0],0),null);
  expect(ranked([2,24,4]),null);
  const stale=ranked([40,24,4]); pre.season='2025/26';
  expect(stale,null);
  const conflict=ranked([40,24,4]); pre.car={[G]:[40,23]};
  expect(conflict,null);
  expect(scene(undefined,{sm2:{rank:{[G]:[40,15,4],[B]:[40,17,3]}}}),null);
  expect(scene(undefined,{sm2:{rank:{[G]:[40,15,4],[B]:[40,15,3]}}}),'','구단 통산 1위로 ▲');
  expect(scene([hit(34,G,'','FreeKick')]),'','프리킥 골');
  const normal=scene(), special=scene(three,{show:{smFrozen:true}});
  expect(special,'HAT-TRICK');
  const full=M.goal(special.d,special.sh), small=M.calm(special.d,special.sh);
  assert.equal(full.h,220); assert.equal(full.hot[1],38); assert.match(full.html,/f7ribbon/);
  assert.equal(small.h,128); assert.doesNotMatch(small.html,/f7ribbon/); assert.match(small.html,/해트트릭/);
  assert.equal(M.goal(normal.d,normal.sh).h,184);
  const withBoard=race(5,4), big=M.goal(withBoard.d,withBoard.sh);
  assert.equal(big.h,244); assert.equal(big.hot[1],38);
  const assistCard=scene(setup);
  assert.match(M.goal(assistCard.d,assistCard.sh).html,/f7astMoment">도움 해트트릭/);
  console.log(path.relative(process.cwd(),file)+': '+count+' moment cases + card layout OK');
}
files.forEach(check);
