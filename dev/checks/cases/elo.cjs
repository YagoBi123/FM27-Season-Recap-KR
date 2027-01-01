/* node dev/checks/cases/elo.cjs · synthetic teams, detached fixture arrays, memory-only archive */
'use strict';
const path = require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {Script}=require('node:vm');
const src=path.resolve(__dirname,'../../..');
function league(n,rounds,year=2026) {
  const teams=Array.from({length:n},(_,i)=>[i===0?'해솔':i===1?'<가람>':'구단'+i,300+i,i===0?1:0,[]]);
  const ring=teams.slice(1).map((_,i)=>i+1);
  for(let r=0;r<rounds;r++){
    const arr=[0,...ring];
    const date=+new Date(Date.UTC(year,7,8+7*r)).toISOString().slice(0,10).replace(/-/g,'');
    for(let i=0;i<n/2;i++){
      let h=arr[i],a=arr[n-1-i]; if((i+r)%2)[h,a]=[a,h];
      const gf=(h*17+r*11)%4,ga=(a*5+r*13)%3;
      teams[h][3].push([date,1,gf,ga,a]);teams[a][3].push([date,0,ga,gf,h]);
    }
    ring.unshift(ring.pop());
  }
  const d={career:'memory',club:'해솔',division:'남부',season:year+'/'+String(year+1).slice(-2),
    gameDate:(year+1)+'-05-03',table:teams.map(([team,logo,mine,list],i)=>({team,logo,mine,played:list.length,pos:i+1}))};
  return {teams,d};
}
for(const product of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  const read = p=>fs.readFileSync(path.join(src,product,p),'utf8');
  const code=read('live/mod-elo.js'),app=read('live/app.js');
  new Script(app);
  assert.doesNotMatch(code,/fetch\(|setInterval|setTimeout|requestAnimationFrame|앞으로|승률/);
  // The JS-only patch must also work without the optional fifth-column plugin.
  if(app.includes('data-labelo')) {
    assert.match(app,/modPiece\('elo','panel'/);
    assert.match(app,/labMemo\?\.key === eloKey/);
    assert.equal(app.split("api('/api/lab/teams?c=").length,3);   // rank-line-v1 added the second reader on purpose: the half-time graph, once a match
  }
  const storage = new Map(); let reads=0,writes=0;
  const Y={mods:{},esc:x=>String(x).replaceAll('<','&lt;').replaceAll('>','&gt;'),
    careerKey:(d,k)=>k+'.'+d.career,
    loadJson(k,v){reads++;return storage.get(k)||v;},
    saveJson(k,v){writes++;storage.set(k,v);return true;}
  };
  const doc={addEventListener(){},getElementById(){return true;}};
  new Function('window','document',code)({YG:Y},doc);
  const m=Y.mods.elo;
  // Home +60, K=24, equal initial ratings. One-goal win, draw and away win.
  const near=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' vs '+y);
  near(m.swing(1500,1500,1,0),9.94803171);
  near(m.swing(1500,1500,0,0),-2.05196829);
  near(m.swing(1500,1500,0,1),-14.05196829);
  near(m.swing(1500,1500,7,0),9.94803171*1.24);
  near(m.swing(1500,1500,2,0),9.94803171*1.08);
  const few=league(6,4);
  assert.match(m.panel(few.d,few.teams),/아직 일러요/);
  assert.match(m.panel(few.d,[]),/아직 일러요/);
  const {teams,d}=league(6,6);
  assert.match(m.panel(d,null),/리그 전체/);
  const old=teams.map(([a,b,c,list])=>[a,b,c,list.map(g=>g.slice(0,4))]);
  assert.equal(m.panel(d,old).replace(/<[^>]+>/g,''),'새 버전의 플러그인이 필요해요');
  assert.equal(reads,0);
  const start=m.model(d,teams);
  assert.equal(start.count,18); assert.equal(start.rounds,6);
  near(start.sides.reduce((a,t)=>a+t.score,0),9000);
  assert(start.complete);
  for(const t of start.sides) assert.deepEqual(m.unpack(m.pack(t.trail)),t.trail.map(Math.round));
  const mixed=structuredClone(teams);
  mixed[0][3].push(null,[20260812,1,1,0],[20260813,1,3,1,-1],[20260814,1,null,0,3],[20260815,1,0,0,0],
    [20260816,0,1,0,99],[20280612,0,2,2,2],mixed[0][3][0]);
  const valid=m.model(d,mixed);
  assert.equal(valid.count,18);assert.equal(valid.complete,false);
  near(valid.ours.score,start.ours.score);
  assert.equal(m.model({...d,gameDate:'2026-08-20'},teams).status,'unknown');
  assert.equal(m.model({...d,club:'다른 팀',table:[]},teams).status,'empty');
  const partial=structuredClone(teams);
  partial[0][3][0][4]=-1;
  assert.equal(m.model(d,partial).count,18); // the away copy has a known opponent
  const conflict=structuredClone(teams);
  conflict[0][3][0][2]+=1;
  assert.equal(m.model(d,conflict).count,17);
  const first=m.panel(d,teams,true);
  assert(!first.includes('<가람>') && first.includes('&lt;가람&gt;'));
  assert(!first.includes('커리어 전체'));
  assert.equal(reads,1);assert.equal(writes,1);
  m.panel(d,teams,true);m.panel(d,structuredClone(teams),true);
  assert.equal(reads,1);assert.equal(writes,1);
  const next=league(6,8,2027);
  assert(m.panel(next.d,next.teams,false).includes('커리어 전체'));
  assert(!m.panel({...next.d,career:'다른 저장'},next.teams,false).includes('커리어 전체'));
  assert(!m.panel({...next.d,division:'다른 리그'},next.teams,false).includes('커리어 전체'));
  const past=league(6,8,2024);
  assert(!m.panel(past.d,past.teams,false).includes('커리어 전체'));
  const big=league(28,26);
  big.d.career='bench';
  const at=performance.now();
  const html=m.panel(big.d,big.teams,false);
  const ms=performance.now()-at;
  assert(html.includes('364경기'));
  assert.equal((html.match(/<polyline/g)||[]).length,28);
  assert(!html.includes('NaN'));assert(!html.includes('undefined'));
  const hub=read('src/SeasonReview.Core/LiveHub.cs');
  if(hub.includes('labOpponents')){
    const contracts=product.startsWith('ai')?read('src/SeasonReview.Core/LivePublished.cs'):hub;
    assert.match(contracts,/int Day, int Home, int Gf, int Ga, int Opp/);
    assert.match(contracts,/g.Day, g.Home, g.Gf, g.Ga, g.Opp/);
    assert.match(hub,/fixtures\[j\]\.Opp = other/);
    assert(!hub.slice(hub.indexOf('var index = new Dictionary<string, int>',hub.indexOf('var labOpponents')),hub.indexOf('lock (Gate) { if (round.Count')).includes('.Get('));
  }
  console.log(product,'OK | 364경기 28팀 | 첫 계산과 HTML',ms.toFixed(2)+'ms');
}
