// Generated, deterministic matches. No files or saved career needed.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict'), {performance} = require('node:perf_hooks');
function fixtures() {
  const club = '해솔 유나이티드', division = '한빛 리그', season = '2032/33';
  const list = [], log = [], signings = [], gone = [], chg = [];
  const d = {club,division,career:'simulation',gameDate:'2033-06-27',season,table:[],market:{departures:[]},gone};
  const data = {tactic:{chg},signings:{list:signings},tblsnap:{season,div:division,m:{}}};
  const player = i => ['최준호','오재민','이하늘','박유찬','전재성','장현수','유승호','박지훈','김진성','임민규','송훈','서도윤','루카 마린','최현우','사샤 벨'][i];
  const at = (y,i,offset=0) => new Date(Date.UTC(y,6,19+6*i+offset)).toISOString().slice(0,10);
  const table = {};
  for (let i=0;i<20;i++) {
    const team = '상대 '+i, pos = 1+i;
    table[team] = [10,8,1,1,31,10,50-i];
    d.table.push({team,pos});
  }
  data.tblsnap.m['2032-08'] = {d:'2032-08-01',t:table};
  for (let s=0;s<7;s++) {
    const y = 2026+s, sea = y+'/'+(y-1999), shift = s%3;
    const arrival = (i,p,loan=false) => signings.push({n:player(p),pid:p+1,club,from:'바람시티',loan,date:at(y,i,-2),sea});
    arrival(3,11,true);
    arrival(12+shift,12);
    if (s%2) arrival(43,14);
    gone.push({name:player(4),id:5,date:at(y,34,-1),to:'새봄'});
    if (s%3 !== 1) chg.push({d:at(y,25,-2),w:'압박',to:'라인 올리기'});
    for (let i=0;i<52;i++) {
      const home = i%2===0, lg=i%4!==1 && i!==51, date=at(y,i);
      const next = i>=19+shift, shape = next ? '4-3-3':'4-4-2', comp = lg ? division : '나래 컵';
      const pos = [1,4,8,16,16,1024,1024,...(next?[1024,2048,4096,16384]:[256,512,16384,16384])];
      const xi = Array.from({length:11},(_,i)=>i);
      if (i>=12+shift) xi[6]=12;
      if (i>=31) xi[8]=13;
      if (i>=34) xi[4]=11;
      if (i>=43 && s%2) xi[9]=14;
      const men=xi.map((p,j)=>({id:p+1,name:player(p),x:{Position:pos[j]},rating:7.1}));
      if (i>=3 && i<34) men.push({id:12,name:player(11),on:66,rating:6.8});
      const k=(i*13+s*3)%17, good=i>=19+shift && i<30;
      const gf=good?1+(k%3):k%4, ga=good?(k%4===1?3:1):Math.floor(k/5);
      const opp='상대 '+(good? 9+k%11:k%10), mine={ExpectedGoals:good?1.15+(k%6)/4:.6+(k%8)/4}, theirs={ExpectedGoals:good ? .55+(k%5)/4 : 1.67-(k%9)/10};
      const report={date,season:sea,comp,mineHome:home,home:home?club:opp,away:home?opp:club,hs:home?gf:ga,as:home?ga:gf,
        form:i%11?'4-4-2':'',shape:i%13?shape:'',hMen:home?men:[],aMen:home?[]:men,hStats:home?mine:theirs,aStats:home?theirs:mine,ev:[]};
      report.id=[report.date,report.home,report.away].join('|');
      list.push(report);
      log.push({season:sea,date,club,comp,lg,gf,ga,home,opp});
    }
  }
  return {list:list.reverse(),log,d,data};
}
function shapeCode(app) {
  const part = (a,b) => app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
  return part('  var MC_BITS = ','  var MC_POS_ORDER = ') + '\n' +
     part('  function shapeOfPos(P)','  function menShape(') + '\n' +
     part('  window.YG.startShape =','  window.YG.collect =');
}
function bench(live) {
  const read = f => fs.readFileSync(path.join(live,f),'utf8');
  const code = [shapeCode(read('app.js')),read('mod-recq.js'),read('mod-decide.js')].map(t => new vm.Script(t));
  const ctx=vm.createContext(vm.constants?.DONT_CONTEXTIFY);
  const {list,log,d,data}=vm.runInContext("("+fixtures.toString()+")()",ctx);
  let loads=0;
  const Y = {mods:{},state:{mcS:{list}},records:{},mcStore:()=>({list}),recordMatches:()=>log,
    isFriendlyComp:()=>false,careerKey:(d,k)=>k,loadJson:k=>{loads++;return data[k]}};
  ctx.window={YG:Y}; ctx.document={addEventListener(){}};
  code.forEach(c=>c.runInContext(ctx));
  const M=Y.mods.decide;
  const run = () => M.seasons(d).map(season=>M.read(d,season));
  const t=performance.now(), current=M.read(d), open=performance.now()-t, result=run(), cold=performance.now()-t;
  assert.equal(current,result[0]);
  const reads=loads, same=M.read(d);
  const samples=n=>Array.from({length:n},()=>{const a=performance.now();run();return performance.now()-a}).sort((a,b)=>a-b);
  const warm=samples(200);
  assert.equal(reads,loads);
  assert.equal(M.read(d),same);
  assert.equal(result.length,7);
  assert.equal(result.reduce((n,v)=>n+v.all.length,0),364);
  for(const v of result){
    assert.equal(v.games.length,38);
    assert(v.events.length>=3 && v.events.length<=10);
    assert.equal(v.events.filter(e=>e.kind==='form').length,1);
    assert.equal(v.shapes,52);
    assert(v.events.some(e=>e.kind==='out'));
    for(const e of v.events){
      assert(e.a.n===e.b.n && e.a.n<=8);
      if(e.ready)assert.equal(e.line.at(-1),e.b.points-e.a.points);
    }
  }
  const fresh=[];
  for(let i=0;i<24;i++){M.changed('yagobi.matches.simulation');fresh.push(samples(1)[0])}
  fresh.sort((a,b)=>a-b);
  const summary = a=>[.5,.95].map(p=>a[Math.ceil(a.length*p)-1].toFixed(4)).join(' / ');
  console.log(live.includes('RecapAI')?'AI':'Basic', '364 games · 7 seasons · 38 league games each');
  console.log(result.map(v=>v.season+' '+v.events.length).join(', '));
  console.log('form missing',list.filter(r=>!r.form).length,'shape missing',list.filter(r=>!r.shape).length,'starting shapes',result.reduce((n,v)=>n+v.shapes,0));
  console.log('first season ms',open.toFixed(4),'all 7 ms',cold.toFixed(4),'rebuild p50 / p95',summary(fresh),'cached p50 / p95',summary(warm));
  assert(fresh[11]<20 && warm[189]<1);
  const first=M.read(d);
  assert.equal(M.read({...d,gameDate:'2033-06-28'}),first);
  const rewind=M.read({...d,gameDate:'2032-08-01'});
  assert(!rewind.events.length);
  assert.equal(M.read(d).events.length,first.events.length);
}
if (require.main===module) {
  for(const p of ['ai/SeasonRecapAI/live','basic/SeasonRecap/live']) bench(path.resolve(process.argv[2]||'.',p));
}
module.exports={fixtures,shapeCode};
