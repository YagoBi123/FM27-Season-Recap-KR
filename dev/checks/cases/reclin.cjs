// node dev/checks/cases/reclin.cjs · in-memory fictional club, no game or browser required
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {performance} = require('node:perf_hooks');
const club = '바람 FC', season = n => (2026+n) + '/' + (27+n);
const day = (i,j) => new Date(Date.UTC(2026+i,7,j*6+1)).toISOString().slice(0,10);
function game(i,j,gf,ga,player=0,more={}) {
  const men = Array.from({length:14},(_,a) => ({
    n:a < 2 ? '김하람' : '선수'+a, sub:a>10, min:a>10?15:90,
    m:{id:a+1, goals:a===player?gf:0, assists:a===4?Math.min(gf,1):0}
  }));
  return {club,id:i+'-'+j, date:day(i,j), season:season(i), opp:'단풍 '+j, home:true, gf,ga,league:true, men, ev:null,...more};
}
const info = (i,counts) => ({club,career:'바람',season:season(i),gameDate:day(i,54),division:'가상 리그',
  seasonLines:counts.map((played,j)=>({club,season:season(j),played}))});
const get = (z,key) => z.records.find(r=>r.key===key);
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
for (const ed of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  const live = path.resolve(__dirname,'../../..',ed,'live');
  const Y = {mods:{},esc,careerKey:(d,k)=>k, isFriendlyComp:()=>false, modPiece:(n,f,a)=>Y.mods[n][f](...a)};
  const doc = {addEventListener(){},getElementById:()=>({})};
  for (const mod of ['recq','empty','reclin']) new Function('window','document',fs.readFileSync(path.join(live,'mod-'+mod+'.js'),'utf8'))({YG:Y},doc);
  const {build,render,html} = Y.mods.reclin;
  const d1=info(0,[1]);
  const zero = build(d1,[]);
  assert.equal(zero.records.length,0);
  assert.match(render(zero),/첫 공식 경기부터/);
  const one = build(d1,[game(0,0,2,0)]);
  assert.match(render(one),/첫 기록이 세워지고 있어요/);
  assert.match(render(one),/지금 1위/);
  assert.match(render(one),/야고비가 본 2026\/27부터/);
  assert.match(render(one),/진행 중/);
  assert.doesNotMatch(render(one),/class="rln-plot"/);
  assert.equal(get(one,'goals').best.v,2);
  assert.equal(get(one,'crowd'),undefined);

  // Same name, two IDs. Three wins and four unbeaten games across the year boundary.
  const rows=[game(0,0,1,0,0,{att:500}),game(0,1,1,0,0,{att:450}),
    game(1,0,2,1,1,{att:500}),game(1,1,0,0,0,{att:570}),game(2,0,0,1),game(2,1,3,0,1),
    game(2,2,6,0,1,{league:false}),game(2,3,9,0,1,{club:'다른 구단'}),game(3,0,12,0)];
  const d=info(2,[2,2,2]);
  const z=build(d,rows);
  assert.equal(z.n,7);
  assert.equal(get(z,'wins').best.v,3);
  assert.equal(get(z,'wins').columns[0].best.v,2);
  assert.equal(get(z,'wins').changes,0);
  assert.equal(get(z,'unbeaten').best.v,4);
  assert.equal(get(z,'margin').best.v,6);
  assert.equal(get(z,'crowd').changes,1);
  assert.equal(get(z,'crowd').best.v,570);
  assert.equal(get(z,'crowd').owners[0].days,371);
  const goals=get(z,'goals');
  assert.deepEqual(goals.events.map(e=>e.tie),[false,true,false]);
  assert.equal(goals.columns[1].best.id,1);
  assert.equal(goals.best.v,3);
  assert.equal(goals.best.id,2);
  assert.equal(goals.changes,1);
  assert.equal(goals.owners[0].count,2);
  assert.equal(get(z,'assists').best.v,2);
  assert.equal(get(z,'assists').changes,0);
  assert.match(render(z),/나란히/);
  assert.equal(z.noAtt,3);

  // Missing men / partial roster / missing number / unmapped goal / dropped game.
  const incomplete=game(0,0,1,0);
  incomplete.men[1].m.goals=null;
  const lostGoal=game(0,0,2,1);lostGoal.men[0].m.goals=1;
  for (const g of [game(0,0,1,0,0,{men:[]}),game(0,0,1,0,0,{men:game(0,0,1,0).men.slice(0,4)}),incomplete,lostGoal]) {
    assert.equal(get(build(d1,[g]),'goals'),undefined);
  }
  const old=[game(0,0,1,0), game(0,1,2,1,0,{men:[]}),game(1,0,1,0,1),game(2,0,4,0,0)];
  const mixed=build(d,old);
  assert.deepEqual([...mixed.gaps.goals],[season(0),season(1),season(2)]);
  assert.equal(get(mixed,'wins').best.v,2);
  const book={S:[{club,s:season(0),T:[[club,1,2,2,0,0,3]],top:[['여울',3,club,1]]}]};
  const saved = get(build(d,old,book),'goals');
  assert.equal(saved.best.n,'여울');
  assert.equal(saved.best.source,'보관한 리그 득점표');
  book.S[0].club='다른 팀';
  assert.equal(get(build(d,old,book),'goals'),undefined);
  const current={...d1,stats:{club,date:day(0,1),league:[{title:'득점',rows:[{name:'<b>선수',id:4,team:club,text:'4'}]}]}};
  const stub=game(0,0,5,0,0,{men:[],opp:'<img onerror="x">'});
  const fallback=build(current,[stub]);
  assert.equal(get(fallback,'goals').best.v,4);
  assert.doesNotMatch(render(fallback),/<b>선수|<img onerror=/);
  current.stats.date=day(1,0);
  assert.equal(get(build(current,[stub]),'goals'),undefined);
  assert.equal(get(build(d1,[stub],{},[{id:stub.id,date:stub.date,home:'전 구단',away:'가상'}]),'margin'),undefined);
  assert.equal(get(build({...d1,crowd:{best:200,bestDate:stub.date,bestOpp:stub.opp}},[stub]),'crowd')?.best.v,200);
  assert.equal(build({...d1,gameDate:'2026-07-20'},[stub]).n,0);
  assert.equal(get(build(info(0,[2]),[game(0,0,1,0),game(0,1,1,0,1)]),'goals').best.id,1);

  // Real rows() conversion with 364 fixtures, the first call includes recq, the model and HTML.
  const n=364, games=Array.from({length:n},(_,i)=>game(Math.floor(i/52),i%52,i%4,(i+2)%3,i%4));
  const log=games.map(g=>({...g,lg:true}));
  const list=games.map(g=>({id:g.id,date:g.date,season:g.season,home:club,away:g.opp,hs:g.gf,as:g.ga,
    hMen:g.men.map(p=>({...p.m,name:p.n})),att:10000+g.gf*100,comp:'가상 리그'}));
  const data=info(6,Array(7).fill(52));
  let reads=0,books=0;
  Y.mcStore=()=>({list});
  Y.recordMatches=()=>{reads++;return log;};
  Y.loadJson=()=>{books++;return null;};
  const t=performance.now(), page=html(data), ms=performance.now()-t;
  assert.match(page,/364경기/);
  assert.match(page,/class="rln-plot"/);
  assert.match(page,/가장 오래 지킨 기록/);
  assert.equal(html({...data}),page);
  assert.equal(reads,1);
  assert.equal(books,1);
  const restored=html({...data,gameDate:day(0,0)});
  assert.match(restored,/첫 기록이 세워지고 있어요/);
  assert.doesNotMatch(restored,/2032\/33/);
  console.log(ed,'reclin OK · 364 matches (rows + first view)',ms.toFixed(2),'ms');
}
