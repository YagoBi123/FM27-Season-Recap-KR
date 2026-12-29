'use strict';
// Deterministic synthetic league. No live data, file writes or external packages.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const vm = require('node:vm'), {performance} = require('node:perf_hooks');
const read = (dir,file) => fs.readFileSync(path.join(dir,file),'utf8');
const bytes = s => Buffer.byteLength(s,'utf8');
const mean = xs => xs.reduce((a,b) => a + b,0) / xs.length;
const ms = xs => {
  const sorted = xs.slice().sort((a,b) => a-b);
  return [mean(xs), ...[.5,.95,1].map(p => sorted[Math.ceil(p*xs.length)-1])].map(v => +v.toFixed(4));
};

function run(live) {
  const list = [], log = [], games = [], moves = [];
  const d = {club:'여울 시티',career:'sim',division:'누리 리그',table:[]};
  let storage = '', writes = 0, written = 0, maxQuestion = 0, ptsReads = 0;
  const Y = {mods:{},state:{data:d,mcS:{list}},records:{},mcStore:()=>({list}),recordMatches:()=>log,
    perfAll:()=>({games}),isFriendlyComp:()=>false,careerKey:(d,k)=>k,cleanName:x=>x,lastName:x=>String(x||'').split(' ').pop(),
    esc:x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),
    loadJson:(k,v)=>k==='oneq' && storage ? JSON.parse(storage) : k==='signings' ? {list:moves} : v,
    saveJson(k,v) {
      assert.equal(k,'oneq');
      storage=JSON.stringify(v); writes++; written+=bytes(storage);
      return true;
    }};
  const ctx=vm.createContext(vm.constants?.DONT_CONTEXTIFY);
  ctx.window={YG:Y}; ctx.document={addEventListener(){}}; ctx.TextEncoder=TextEncoder;
  for(const file of ['mod-recq.js','mod-decide.js','mod-tale.js','mod-oneq.js'])
    new vm.Script(read(live,file),{filename:file}).runInContext(ctx);
  const Q=Y.mods.oneq, M=Y.mods.decide;
  const invalidate=()=>{ for (const mod of [Q,M]) mod.changed('yagobi.matches.sim'); };
  let seed=508838;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const int=n=>Math.floor(random()*n);
  const club=i=>'도시 '+i;
  const names=['하람','윤호','태민','유찬','하진','규민','시온','지호','정우','이든','유준','준서','우진','민재'];
  const players = (id,s,joined) => names.map((name,i) => {
    const newcomer = !id && i===10 ? s+(joined?1:0) : 0;
    return {id:id*1000+i+1+100*newcomer,name:id ? '서'+id+name : newcomer ? '시우 '+newcomer+'호' : '강'+name,goals:0};
  });
  const stats={}, kinds={}, before=[], repeat=[], after=[], original=[];
  const last=[];
  let total=0,league=0;
  function side(team,home,attack) {
    const men=team.map(({id,name},i)=>({id,name,rating:6+int(19)/10,goals:0,assists:0}));
    [6,7,9].forEach((idx,i)=>{men[idx].off=men[i+11].on=58+i*9+int(6)});
    const shots=6+int(12)+(home?2:0)+(attack?2:0), ev=[];
    const weights=[0,2,3,3,2,5,7,10,13,17,38,7,10,17];
    for(let j=0;j<shots;j++) if(random()<.105) {
      const t=1+int(94), on=i=>(men[i].on||0)<t && (men[i].off||99)>=t;
      let r=int(100);
      const i=men.findIndex((_,i)=>on(i) && (r-=weights[i])<0);
      assert(i>0); men[i].goals++; men[i].rating=Math.min(10,men[i].rating+.5);
      const assist=men.filter((_,k)=>on(k)&&k!==i&&k>0);
      if (random()<.72) assist[int(assist.length)].assists++;
      ev.push({home,t,k:'goal',who:men[i].name});
    }
    return {men,ev,st:{TotalShots:shots,ExpectedGoals:+(shots*.105).toFixed(2)}};
  }
  for(let s=0;s<7;s++) {
    const y=2026+s, season=y+'/'+String(y+1).slice(2);
    const at=(i,offset=0)=>new Date(Date.UTC(y,6,18+6*i+offset)).toISOString().slice(0,10);
    Object.assign(d,{season,squad:players(0,s,false)});
    const info=stats[season]={asked:0,answers:0};
    // 23 opponents, home and away. Six cup fixtures. One winter forward signing.
    let lg=0;
    for(let i=0;i<52;i++) {
      const cup=[5,13,20,28,37,45].includes(i), j=cup?24+int(15):1+(lg+3*s)%23;
      const home=cup?random()<.5:lg%2===0, date=at(i),opp=club(j),comp=cup?'별빛 컵':d.division;
      if(!cup){ lg++; league++; }
      if(i===29) {
        const p=players(0,s,true)[10]; d.squad[10]=p;
        moves.push({n:p.name,pid:p.id,club:d.club,date:at(i,-2),from:'한강',sea:season});
      }
      const nx={date,opp,comp,home,league:!cup};
      d.gameDate=at(i,-1);d.next=[nx];
      let start=performance.now(); const html=Q.card(d); before.push(performance.now()-start);
      start=performance.now(); const cached=Q.card(d); repeat.push(performance.now()-start);
      assert.equal(html,cached);
      const q=Q.current(d);
      if(q) {
        assert(Q.matches(q,nx)); assert(html.includes('data-oq="q"'));
        assert(last.length<2 || !last.slice(-2).every(x => x?.kind===q.kind));
        if(q.pid) assert(last.filter(x=>x?.pid===q.pid).length<2);
        info.asked++; total++; kinds[q.kind]=(kinds[q.kind]||0)+1;
        maxQuestion=Math.max(maxQuestion,bytes(JSON.stringify(JSON.parse(storage).q)));
      }
      last.push(q); if(last.length>4) last.shift();
      const attack=i>=15+s%4 && i<40, shape=attack?'4-3-3':'4-4-2';
      const a=side(d.squad,home,attack), b=side(players(j,s,false),!home,false);
      const h=home?a:b, v=home?b:a, gf=a.ev.length, ga=b.ev.length;
      const report={date,season,comp,id:[date,opp].join('|'),home:home?d.club:opp,away:home?opp:d.club,
        mineHome:home,hs:h.ev.length,as:v.ev.length,hStats:h.st,aStats:v.st,hMen:h.men,aMen:v.men,
        ev:[...a.ev,...b.ev].sort((x,y)=>x.t-y.t),shape};
      Object.defineProperty(report,'pts',{get(){ptsReads++;throw Error('chart touched')}});
      list.unshift(report); original.unshift(JSON.stringify(report));
      log.push({...nx,gf,ga,season,club:d.club,lg:!cup});
      const ps=a.men.map((m,k)=>{
        d.squad[k].goals+=m.goals;
        return {id:m.id,n:m.name,g:m.goals,a:m.assists,min:(m.off||90)-(m.on||0)};
      });
      games.push({date,opp,season,home,comp,gf,ga,ps});
      Object.assign(d,{next:[],gameDate:date,lastMatch:{date,hs:report.hs,as:report.as,done:true}});
      invalidate();
      start=performance.now(); Q.card(d); after.push(performance.now()-start);
    }
    info.pct=+(100*info.asked/52).toFixed(1);
    info.answers=Q.history(d).length;
    assert(info.pct>=40 && info.pct<=85);
    assert.equal(info.answers,info.asked);
  }
  const data=JSON.parse(storage);
  const sizes=data.log.map(q=>bytes(JSON.stringify(q)));
  const saved={valueBytes:bytes(storage),utf16Bytes:storage.length*2,writes,totalWriteBytes:written,
    meanItemBytes:+mean(sizes).toFixed(1),maxItemBytes:Math.max(maxQuestion,...sizes)};
  const snapshot=storage;
  d.gameDate='2033-05-24';d.next=[{date:'2033-05-27',opp:club(7),home:false,comp:d.division,league:true}];
  const cold=[], warm=[];
  for(let i=0;i<24;i++) {
    storage=snapshot;
    invalidate();
    let start=performance.now(); const once=Q.card(d);cold.push(performance.now()-start);
    start=performance.now(); const again=Q.card(d);warm.push(performance.now()-start);
    assert.equal(once,again);
  }
  assert.equal(Y.mods.recq.rows(d).length,364);assert.equal(league,322);
  assert.equal(JSON.stringify(list),'['+original.join(',')+']');assert.equal(ptsReads,0);
  console.log(path.basename(path.dirname(live)),stats,{total,pct:+(100*total/364).toFixed(1),kinds});
  console.log({saved,mcStoreAddedBytes:0,ptsReads,unit:'ms, mean / p50 / p95 / max',
    pre:ms(before),post:ms(after),reuse:ms(repeat),cold364:ms(cold),reuse364:ms(warm)});
  assert(total/364>=.60 && total/364<=.85);
  assert(saved.maxItemBytes<1024);
  assert(mean(cold)<20 && mean(warm)<1);
}
const root=path.resolve(__dirname,'../../..');
for(const live of process.argv.length>2 ? process.argv.slice(2) : ['ai/SeasonRecapAI/live','basic/SeasonRecap/live'])
  run(path.resolve(root,live));
