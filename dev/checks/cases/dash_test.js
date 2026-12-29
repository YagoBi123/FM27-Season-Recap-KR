// node dev/checks/cases/dash_test.js [ai/SeasonRecapAI/live | basic/SeasonRecap/live]
// Real lazy modules with an in-memory store. No server, FM process, save or user data.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const dir = process.argv[2] || path.resolve(__dirname, '../../../ai/SeasonRecapAI/live');
const read = name => fs.readFileSync(path.join(dir, name), 'utf8');
const app = read('app.js'), storage = new Map();
let count = 0, live = false, perf = [], log = [], ledger = [], first = null, flowCalls = 0;
function test(label, run) { run(); console.log('OK', ++count, label); }
function hits(html, re) { return (html.match(re) || []).length; }
const Y = {
  mods: {}, state: {}, matchOn: () => live,
  loadJson: (k, def) => storage.has(k) ? structuredClone(storage.get(k)) : def,
  saveJson: (k,v) => storage.set(k, structuredClone(v)),
  cleanName: s => String(s || '').trim(), lastName: s => String(s || '').split(' ').pop(),
  perfAll: () => ({games:perf}), recordMatches: () => log, lgAll: () => ledger,
  seasonGrowth: () => first && {first, full:true, since:'2027-07-01'}, faceHtml: () => '<img alt="">',
  mcFlow: (r,pts) => { assert.equal(pts, r.pts); flowCalls++; return '<svg id="original-flow"></svg>'; }
};
const document = {documentElement:{dataset:{uiskin:'skin'}},addEventListener(){}, getElementById(){return null;}, createElement(){return {};}, head:{appendChild(){}}};
const ctx = vm.createContext({YG:Y,document,console, YG_COH:()=>Y, YG_CT:()=>({lgTier:e=>e.score>=300? [300,'legend']:null})});
ctx.window = ctx;
const names = ['esc','num','rtChip','rtClass','careerKey','parseMoney','monthMvp','radarSvg','pdRankLabel'];
const helpers = names.map(k => {
  const start = app.indexOf('  function ' + k + '('); assert.ok(start >= 0, k);
  const lineEnd = app.indexOf('\n',start), line = app.slice(start,lineEnd);
  const end = hits(line,/\{/g) === hits(line,/\}/g) ? lineEnd : app.indexOf('\n  }',start)+4;
  return app.slice(start,end);
});
vm.runInContext('var NUMF={};\n' + app.match(/  var statNames = [^\n]+/)[0] + '\n' +
  helpers.join('\n') + '\nObject.assign(YG, {statNames,' + names.join(',') + '});', ctx);
for (const f of ['mod-cohist.js','mod-tale.js','mod-viz.js','mod-chron.js','mod-dash.js'])
  vm.runInContext(read(f),ctx,{filename:f});
const A = Y.dash;
const club='Bluebell', season='2027/28', prev='2026/27', date='2027-09-01';
const p={id:9, name:'Swan', number:9, pos:'ST', apps:10, starts:8, rating:7.25, goals:6, assists:2,
  contract:'2029-06-30', joined:'2026-07-01', stats:[60,71,54,62,43,58], value:'£1.2M – £2.4M'};
const d={club,career:'Test|club',season,gameDate:date,squad:[p],status:{played:3,remaining:35,position:2},recent:[],next:[]};
const key=Y.careerKey(d,'pval');
test('empty data, no empty cards',()=>{
  for (const html of [A.profile({},{}), A.lastYear({}), A.chase({},{}), A.board({},{}), A.board(null,null)]) assert.equal(html,'');
  assert.equal(A,Y.mods.dash); assert.equal(storage.size,0);
});
test('first season, first observation and no writes on opening',()=>{
  const h=A.profile(d,p); assert.match(h,/주마다 쌓여요/);
  assert.equal(hits(h,/class="dp-ring"/g),3); assert.match(h,/data-k="start" data-pct="80"/);
  assert.doesNotMatch(h,/dp-bars|dp-chase/); assert.equal(A.lastYear(d),''); assert.equal(storage.size,0);
});
test('7 days, display range, first team, 60 samples and career separation',()=>{
  const roster=[p,{...p,id:2,loanedOut:true},{...p,id:3,firstTeam:false},{...p,id:4,valueMax:'1억 5천만 원'},{...p,id:5,value:null}];
  const snap=t=>({...d,squad:roster,gameDate:new Date(Date.parse(date)+864e5*t).toISOString().slice(0,10)});
  [0,0,6].forEach(t=>A.valueTick(snap(t)));
  assert.deepEqual(Object.keys(storage.get(key)),['4','9']);
  assert.equal(storage.get(key)[9][0][1],2400000); assert.equal(storage.get(key)[4][0][1],150000000);
  A.valueTick(snap(7)); assert.equal(storage.get(key)[9].length,2);
  for(let i=2;i<75;i++) A.valueTick(snap(i*7));
  assert.equal(storage.get(key)[9].length,60); assert.equal(storage.get(key)[9][0][0],snap(105).gameDate);
  assert.match(A.profile({...snap(520),career:'different'},p),/주마다 쌓여요/);
  assert.deepEqual([...storage.keys()],[key]);
});
test('keeper radar, first seen vs team, loaned contract and escaping',()=>{
  const keeper={...p,id:1,name:'<keeper>',keeper:true,loanedIn:true};
  const team={...d,squad:[keeper,{...keeper,id:7},{...keeper,id:8}]};
  const h=A.profile(team,keeper);
  assert.match(h,/다이빙/); assert.match(h,/data-base="team"/); assert.match(h,/&lt;keeper&gt;/);
  assert.doesNotMatch(h,/<keeper>|data-k="ctr"/);
  first=Object.fromEntries('Reflexes Agility OneOnOnes Handling AerialReach Kicking Throwing Acceleration Pace Positioning CommandOfArea Decisions Vision Balance Passing Dribbling'.split(' ').map(k=>[k,14]));
  const before=A.profile(team,keeper); assert.match(before,/data-base="first"/); assert.match(before,/polygon class="avg"/); first=null;
});
test('12 recent appearances and one annotation per sampled week',()=>{
  storage.set(key,{9:[['2027-08-24',1e6],['2027-08-31',2e6]]});
  perf=Array.from({length:16},(_,i)=>({date:'2027-08-'+(31-i),opp:'Winterwood',res:'WDL'[i%3],ps:[{id:9,n:p.name,r:7.1,g:i<2?3:0}]}));
  const h=A.profile(d,p); assert.equal(hits(h,/data-res=/g),12); assert.equal(hits(h,/data-event=/g),1);
  assert.match(h,/WIN/); assert.match(h,/해트트릭/);
});
const record=(y,i,win)=>({date:y+'-08-'+(10+i),club,season:y===2027?season:prev,comp:'League One',lg:true,opp:'Club'+i,
  gf:win?2:0,ga:win?0:1,res:win?'W':'L'});
test('cup exclusions, same round comparison, rank and fewer goals conceded',()=>{
  log=[record(2027,1,true),record(2027,2,true),record(2026,1,false),record(2026,2,false),record(2026,3,true),
    {...record(2027,3,true),comp:'FA Cup',lg:false}];
  assert.equal(A.lastYear({...d,status:{played:2}}),'');
  log.push(record(2027,4,true),{...record(2026,4,true),club:'Elsewhere'});
  storage.set(Y.careerKey(d,'rvsnaps'),[{club,season:prev,d:{chart:{rounds:[{round:3,pos:7}]}}}]);
  const h=A.lastYear({...d}); assert.match(h,/리그 3경기/); assert.match(h,/▲6/);
  assert.match(h,/data-k="ga" data-good="1"[^>]*>실점 <b>0<\/b> <em>▼2/); assert.match(h,/▲5/);
  assert.equal(Y.coHist.lastYear(d,log).before.points,3);
  assert.equal(A.lastYear({...d,season:'2030/31'}),'');
  assert.equal(A.lastYear({...d,status:{played:4}}),'');
});
test('shared chases: next higher rank, milestone, estimated date, recap-only fallback',()=>{
  ledger=[{n:p.name,id:9,apps:99,goals:15,assists:8,rows:{[prev]:[89,9,6],[season]:[10,6,2]},first:prev,cur:true,score:350},
    {n:'Older',id:8,apps:142,goals:17,assists:9,rows:{[prev]:[142,17,9]},first:prev,score:320, gone:{date:'2027-08-23',s:season}},
    {n:'Star',id:7,apps:200,goals:30,assists:14,rows:{[prev]:[200,30,14]}}];
  const old=Y.mods.tale.chases(d); assert.ok(!old.some(x=>x.id==='mapps'));
  const row=Y.mods.tale.chases(d,p).find(x=>x.id==='cgoals'); assert.equal(row.rank,3); assert.equal(row.rec,17);
  const h=A.chase({...d,next:[{date:'2027-09-07'}]},p); assert.match(h,/100경기/); assert.match(h,/2위까지 2골/); assert.match(h,/2027-09-07/);
  assert.match(h,/한 시즌 최다골/); assert.match(h,/통산 도움/);
  const text=A.review({...d,clubAwards:[{name:'시즌 MVP',winner:p.name}]}); assert.match(text,/작년보다 승점 \+6/);assert.match(text,/시즌 MVP Swan/);
  const save=log; log=[];
  assert.match(A.review({...d,status:{played:38,points:82},seasonLines:[{club,season:prev,played:38,points:69}]},p),/작년보다 승점 \+13/);
  log=save;
});
const xy=[[0,-40],[-18,-26],[0,-26],[18,-26],[-23,-8],[-8,-8],[8,-8],[23,-8],[-15,20],[0,21],[15,20]];
function side(name,thirds) {
  const all=xy.map(([x,y],i)=>[i+1,name+i,x,y]);
  const pass=all.map((a,i)=>a.concat([35,84,[[name+((i+1)%11),.8,.33]]]));
  return {all,att:all,def:all,pass,thirds};
}
const player=(name,passes)=>({name,no:1,passes,tackles:2,interceptions:1,fouls:1,keyPasses:2,x:{OpenPlayFinalThirdPasses:6}});
const r={id:'cup',mineHome:false,away:club,home:'City',comp:'League Cup',date,hs:0,as:2,form:'3-4-3',
  aStats:{TotalPossession:60,ShotsOnTarget:6,ExpectedGoals:1.75,ClearCutChances:3},
  hStats:{TotalPossession:40,ShotsOnTarget:1,ExpectedGoals:.5,ClearCutChances:0},
  aMen:[player('A0',40)],hMen:[player('B0',32)],pts:[1,2,3],ev:[]};
test('3-back away cup, networks, PPDA, field tilt, top 10 and original flow',()=>{
  const raw={us:side('A',[40,60,90]),op:side('B',[40,70,60]),shots:{us:Array.from({length:13},(_,i)=>[i+1,i===3?1:0,i===3 ? .5 : null]),op:[]}};
  assert.ok(Y.mods.viz.putFm(d,raw,{id:r.id,date}));
  const h=A.board(d,r); assert.equal(hits(h,/class="da-net"/g),2); assert.equal(hits(h,/class="da-node"/g),44);
  assert.equal(hits(h,/class="da-zone"/g),13);assert.match(h,/data-size="0.33"/);assert.match(h,/data-passes="40"/);
  assert.match(h,/data-k="tilt"><td>60%/);assert.match(h,/data-k="ppda"><td>8\.0/);assert.match(h,/키 패스 \+ 공격 3분의 1 패스/);
  assert.match(h,/original-flow/);assert.equal(flowCalls,1);assert.match(h,/data-da="png"/);assert.match(h,/da-say/);
  assert.match(A.board(d,{...r,aMen:[{...r.aMen[0],x:{ProgressivePasses:5}}]}),/전진 패스 \+ 키 패스/);
});
test('absent opposition, unreadable shots, no made-up zeros and blank 0 denominator',()=>{
  assert.ok(Y.mods.viz.putFm(d,{us:side('A',[12,13,15])},{id:'one',date}));
  const h=A.board(d,{...r,id:'one',hMen:[],hStats:null,pts:[]});
  assert.match(h,/data-side="us"/); assert.doesNotMatch(h,/data-side="op"|da-shot|da-team|da-flow|NaN|undefined|Infinity/);
  assert.doesNotMatch(A.board(d,{...r,hMen:[{...r.hMen[0],tackles:0,fouls:0,interceptions:0}]}),/data-k="ppda"/);
  assert.ok(Y.mods.viz.putFm(d,{shots:{us:[[4,1,null]],op:[]}},{id:'shots',date}));
  assert.match(A.board(d,{id:'shots'}),/da-shot/);assert.doesNotMatch(A.board(d,{id:'shots'}),/da-net|data-xg/);
});
test('chapter marks use the recorded club and season',()=>{
  const order=[prev,season].map(s=>s+'|'+club);
  Y.chronSeasons=()=>({order,seasons:{[order[0]]:{season:prev,club,ln:{pos:5}},[order[1]]:{season,club,ln:{pos:2}}}});
  const h=Y.mods.chron.top({...d,seasonComplete:true,market:{arrivals:[{name:'New',amount:1234}],departures:[{name:'Old',amount:12345}]}});
  for(const mark of ['chr-rank','chr-lg','chr-xf','data-chrgo','떠남','첫 경기','영입','판매']) assert.ok(h.includes(mark),mark);
});
test('live gate blocks rendering, storage and PNG for both synchronous and late reads',()=>{
  const size=storage.size, n=flowCalls, old=JSON.stringify([...storage]);
  for(const v of [false,true]) {
    live=v; const match=v?d:{...d,liveMatch:{match:{live:true,done:false}}};
    for(const h of [A.lastYear(match),A.board(match,r),A.profile(match,p),A.chase(match,p),A.review(match,p),Y.mods.chron.top(match)]) assert.equal(h,'');
    assert.equal(Y.mods.viz.putFm(match,{shots:{us:[[1,2,1]],op:[]}},{id:'late',date}),false);
    A.valueTick({...match,gameDate:'2027-12-01'});assert.equal(A.savePng(match,r),false);
  }
  live=false; assert.equal(flowCalls,n);assert.equal(storage.size,size);assert.equal(JSON.stringify([...storage]),old);
});
test('no new polling, no eager script tag, park family and archive entry points',()=>{
  assert.doesNotMatch(read('mod-dash.js'),/\b(?:setInterval|setTimeout|requestAnimationFrame|MutationObserver|ResizeObserver|fetch)\s*\(/);
  assert.match(read('mod-park.js'),/var FAM = .*'pval'/);assert.match(app,/state\.mcAn/);
  assert.match(app,/x\.first = e\.f/);assert.match(read('mod-seasonpages.js'),/modPiece\('dash','review',\[safe,pk\.mvp\]\)/);
  assert.match(read('app.css'),/#drawer\.dp-wide #drawerCard.*92vw.*1180px/);
  assert.doesNotMatch(read('index.html'),/src=["'][^"']*mod-dash\.js/);
});
console.log('OK dash',count);
