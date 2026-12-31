'use strict';
// node dev/checks/cases/r12_season.cjs ai/SeasonRecapAI/live
// One temporary browser profile. The app polls a loopback mock, never an attached game.
// No skipped result is silently treated as a played game. No production clock overrides.
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs');
const cases=fs.existsSync(path.join(__dirname,'r2_mock.cjs'))?__dirname:path.resolve('dev/checks/cases');
const {withCase,fixture,club,opp,comp}=require(path.join(cases,'r2_mock.cjs'));
const rooms=require(path.join(cases,'r5_rooms_test.cjs'));
const {scan}=require(path.join(cases,'r5_audit.cjs'));
const live=path.resolve(process.argv[2]);
const career='은하수|2027-07-01',alias='은하수 (v02) (v02)|2027-07-01',first='2027/28',second='2028/29';
// Reproduce two reports arriving on the same day after a gap. Only the
// report with players can legitimately announce individual reviews.
function checkGap(){
 const source=fs.readFileSync(path.join(live,'app.js'),'utf8');
 const rated=source.match(/^  function caRated\(p\) .+$/m);
 assert(rated);
 const snippet=source.match(/^  function caTick\(d\) \{[\s\S]*?^  \}/m);
 assert(snippet);
 const d={club,gameDate:'2027-08-24'},L=[],state={mcS:{list:L}},sent=[];
 let seen='earlier';
 const tick=require('node:vm').runInNewContext(rated[0]+'\n'+snippet[0]+'\ncaTick',{
  state,lfLog:()=>1,loadJson:()=>seen,saveJson:(_,x)=>seen=x,
  lfDays:(from,to)=>(Date.parse(to)-Date.parse(from))/86400000,
  coachOn:()=>true,coachName:()=>'비서',toast:(icon,title)=>sent.push([title,L[0].id])
 });
 L.push({id:'league',date:'2027-08-21',restored:1,home:club});tick(d);
 assert.deepEqual(sent,[],'점수만 복원한 경기에는 선수 평가가 없다');
 const r={id:'cup',date:d.gameDate,fromLive:1,mineHome:false,away:club,home:opp};
 L.unshift(r);tick(d);
 r.hMen=[{name:'가람',rating:7}];tick(d);
 r.aMen=[{name:'다온'}];tick(d);
 assert.deepEqual(sent,[],'우리 평점이나 패스 기록 전에는 기다려야 함');
 r.aMen[0].rating=7;tick(d);tick(d);
 assert.deepEqual(sent,[['비서 · 경기 분석','cup']]);
}
checkGap();

// Previous club names may contain the new club's whole name. Keep real
// conflicts on our side, including a change of employer during the same day.
async function checkMove(){
 const source=fs.readFileSync(path.join(live,'app.js'),'utf8');
 const functions=['mdRecs','sameTeam','crFit','careerRestart'].map(name=>{
  const start=source.search(new RegExp('^  (?:async )?function '+name+'\\(', 'm'));
  assert(start>=0,name);
  const part=source.slice(start);
  return part.slice(0,part.search(/\n  (?:async )?function |\n  (?:const|var|let) /));
 });
 const day='2028-02-22',from=club+' 북부',noop=()=>{},row={date:day,home:from,away:opp,mineHome:true,hs:1,as:1};
 const key='yagobi.matches.'+career,db={[key]:{list:[row]}};
 const ctx={state:{},crGenSend:noop,crLog:noop,records:{need:noop},crArch:noop,diagNote:noop,
  careerStartYmd:()=>'',loadJson:k=>db[k],saveJson:(k,v)=>{db[k]=v;return true;}};
 require('node:vm').runInNewContext(functions.join('\n'),ctx);
 const data={career,gameDate:day,club,recent:[{date:day,opp:'가을 FC',gf:0,ga:1}]};
 await ctx.careerRestart(data);
 assert.equal(data.career,career,'구단 이름 일부만 일치');
 data.club=from;
 await ctx.careerRestart(data);
 assert.equal(data.career,career+'#r'+day,'같은 구단의 실제 충돌');
}
const teams=fixture().table.map(t=>t.team).concat('발해 하나로 바다 다온 참빛 메아리 산새 해맞이 파도 달빛 노을길 달맞이'.split(' ').map(n=>n+' FC'));
const cup='별숲 컵',winter='2028-01-05',newPlayer='서 새결';
const iso=(year,day)=>new Date(Date.UTC(year,7,day)).toISOString().slice(0,10);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const won=(a,b)=>a>b?'W':a===b?'D':'L';

// Home and away returns. Every club plays one league match on each round date.
// Use the new club's own results in the table even before the manager arrived.
function schedule(year){
 const ring=teams.slice(),all=[];
 for(let r=1;r<=38;r++){
  const date=iso(year,7+(r-1)*7+(r>=22?14:0));
  for(let i=0;i<10;i++){
   let h=ring[i],a=ring[19-i];
   if(((r-1)%19+i+(r>19?1:0))%2)[h,a]=[a,h];
   const hs=(3*r+i*7+year)%4,as=(Math.floor(r/2)+i*3+year)%3;
   all.push({r,date,h,a,hs,as,league:true,comp});
  }
  ring.splice(1,0,ring.pop());
  const j=[3,9,17,24].indexOf(r);
  if(j!==-1&&year===2027){
   const o=['들꽃','바람','물결','별무리'][j]+' SC',home=j%2===0;
   all.push({r,date:iso(year,10+(r-1)*7+(r>=22?14:0)),h:home?club:o,a:home?o:club,
    hs:[2,0,3,2][j],as:[1,1,2,0][j],league:false,comp:cup});
  }
 }
 assert.equal(new Set(all.filter(g=>g.league).map(g=>g.h+'|'+g.a)).size,380);
 return all;
}
const seasons={[first]:schedule(2027),[second]:schedule(2028)};
const joined=iso(2027,7+26*7+14+3);
const watched=seasons[first].filter(g=>[g.h,g.a].includes(g.date<joined?club:opp));
assert.equal(watched.filter(g=>g.league).length,38);
assert.equal(watched.filter(g=>!g.league).length,4);
const nextOpener=seasons[second].find(g=>[g.h,g.a].includes(opp));
const id=g=>[g.date,g.h,g.a].join('|');
function view(g,team,done){
 const home=g.h===team;
 const x={date:g.date,opp:home?g.a:g.h,home,league:g.league,comp:g.comp,time:'15:00'};
 if(done){x.gf=home?g.hs:g.as;x.ga=home?g.as:g.hs;x.res=won(x.gf,x.ga);}
 return x;
}
function roster(team,day){
 const j=teams.concat(['들꽃 SC','바람 SC','물결 SC','별무리 SC']).indexOf(team);
  const stem='한윤구김이박정최신노오조임권차하백유양문남배류홍'[j];
  assert(stem);
 return fixture().squad.map((p,i)=>{
  const transfer=team===club&&day>=winter&&i===8;
  const name=transfer?newPlayer:p.name.replace(/^한/,stem);
  return {...p,name,id:transfer?9961:p.id+j*100,apps:0,starts:0,minutes:0,goals:0,assists:0,
   rating:null,contract:'2030-06-30',nation:'한국',sharp:88,morale:'Good'};
 });
}
const fin=[8,10,9],ast=[6,7,8];
function makeData(team,date,season,post=false,end=false){
 const d=fixture(),all=seasons[season],done=g=>g.date<date||post&&g.date===date;
 const table=teams.map(t=>{
  const played=all.filter(g=>g.league&&done(g)&&(g.h===t||g.a===t)).map(g=>view(g,t,true));
  const n=r=>played.filter(g=>g.res===r).length,won=n('W'),drawn=n('D');
  const gf=sum(played.map(g=>g.gf)),ga=sum(played.map(g=>g.ga));
  return {team:t,mine:t===team,played:played.length,won,drawn,lost:n('L'),points:won*3+drawn,gf,ga,gd:gf-ga};
 }).sort((a,b)=>b.points-a.points||b.gd-a.gd||b.gf-a.gf);
 table.forEach((t,i)=>t.pos=i+1);
 const t=table.find(x=>x.mine),status={played:t.played,remaining:38-t.played,size:20,position:t.pos,points:t.points,
  won:t.won,drawn:t.drawn,lost:t.lost,goalsFor:t.gf,goalsAgainst:t.ga};
 const own=all.filter(g=>g.h===team||g.a===team),matches=own.filter(done).map(g=>view(g,team,true));
 const next=own.filter(g=>!done(g)).slice(0,8).map(g=>view(g,team,false));
 const fixtures=own.map(g=>{
  const x=view(g,team,done(g));
  return {d:x.date,o:x.opp,h:x.home,l:x.league,c:x.comp,r:x.res,gf:x.gf,ga:x.ga};
 });
 const squad=roster(team,date);
 squad.slice(0,11).forEach((p,i)=>{
  const played=matches.filter(g=>p.name!==newPlayer||g.date>=winter);
  p.apps=p.starts=played.length;p.minutes=p.apps*90;p.rating=p.apps?6.6+i%8/10:null;
  p.goals=sum(played.map(g=>+fin.slice(0,g.gf).includes(i)));
  p.assists=sum(played.map(g=>+ast.slice(0,g.gf).includes(i)));
 });
 if(team===club&&date>=winter){
  const row=(name,fee)=>({name,player:name,date:winter,fee,pos:'ST (C)',club:teams[7]});
  d.market.arrivals.push(row(newPlayer,'2억'));d.market.departures.push(row(fixture().squad[8].name,'1억'));
 }
 return Object.assign(d,{gameDate:date,career:date<'2027-12-01'?career:alias,season,club:team,
  status,table,next,fixtures,matches,recent:matches.slice(-8).reverse(),squad,lineup:squad.slice(0,11),
  formation:'4-2-3-1',media:8,phase:end?'review':'season',readyForFinalReview:end,seasonComplete:end,
  careerSeasons:[{season,current:true,club:team,position:t.pos,points:t.points,competition:comp}]});
}
function match(g,team,n){
 const side=(t,goals,times,possession)=>{
  const men=roster(t,g.date).slice(0,11).map((p,i)=>({...p,rating:6.5+i%7/10,cond:98-Math.floor(n/4)}));
  const inc=times.slice(0,goals).filter(t=>t<=n).map((t,i)=>{
   const a=men[fin[i]],b=men[ast[i]];a.goals++;b.assists++;a.rating+=.6;
   return {type:'1',time:String(t),p:a.name,p2:b.name};
  });
  const stats={ExpectedGoals:+(.012*n+.25*inc.length).toFixed(2),TotalShots:Math.floor(n/8)+inc.length,
   TotalPossession:possession,PassCompletionPercentage:80,ChancesCreated:Math.floor(n/12),Corners:Math.floor(n/20)};
  return {inc,men,stats};
 };
 const h=side(g.h,g.hs,[12,48,81],56),a=side(g.a,g.as,[31,71,88],44);
 return {date:g.date,comp:g.comp,home:g.h,away:g.a,mineHome:team===g.h,hs:String(h.inc.length),as:String(a.inc.length),
  hStats:h.stats,aStats:a.stats,hMen:h.men,aMen:a.men,hInc:h.inc,aInc:a.inc,live:true,done:n===93,time:n+':00',
  playing:n===45||n===93?'False':'True',highlight:'True',overview:n===45?'True':'False',
  period:n===93?'FullTime':n===45?'HalfTime':n>=46?'SecondHalf':'FirstHalf'};
}

function profile(){
 HTMLMediaElement.prototype.play=async()=>{};
 window.AudioContext=window.webkitAudioContext=undefined;
 window.chrome=window.chrome||{};chrome.webview={postMessage(){},addEventListener(){}};window.__ovHot=3;
 if(!localStorage.getItem('yagobi.overlay')){
  const opts={v6:'1','v6.tour':'1','rc.look':'now',welcome:'done',shopmode:'save',whatsnew:'9.9.9',uiskin:'claude-classic',
   overlay:JSON.stringify({on:true,chat:true}),fanchat:JSON.stringify({on:true,ov:true,play:true,live:true,pred:true,mission:true,don:true,coin:true,emo:true})};
  for(const [k,v] of Object.entries(opts))localStorage.setItem('yagobi.'+k,v);
  localStorage.setItem('yagobi.pop.whatsnew','off');
 }
 window.r12Notices=[];
 new MutationObserver(records=>{
  for(const r of records)if(r.target.id==='toasts')for(const t of r.addedNodes){
   if(!t.matches?.('.toast,.co-toast'))continue;
   const d=window.YG?.state?.data;
   r12Notices.push([d?.gameDate,d?.club,t.querySelector('b')?.textContent,t.querySelector('p')?.textContent]);
  }
 }).observe(document,{childList:true,subtree:true});
}
async function wallet(){
 const y=YG,d=y.state.data,r=y.records;
 await r.flush();
 const f=JSON.parse(await r.read('yagobi.fanclub.'+(y.careerCanon?.(d.career)??d.career),true)||'{}');
 const s=f.shop||{},k=y.careerKey(d,'donmission')+'.'+encodeURIComponent(d.club),book=y.loadJson(k,{});
 const album=JSON.parse(await r.read(y.careerKey(d,'cards'),true)||'{}');
 return {cardPay:album.clvPaid||0,paid:Object.keys(f.paid||{}).sort(),last:s.last,log:s.log||[],pending:s.bet?.id,slips:s.betLog||[],
  sea:s.sea||{},earned:s.earned||0,spent:s.spent||0,gift:s.gift||0,ach:s.ach?.paid||0,
  yb:s.ybE||0,extra:Object.values(s.xtra||{}).reduce((a,b)=>a+b,0),pot:s.pot||{},potPaid:s.potPaid||{},
  games:book?.season===d.season?book.games.map(g=>[g.id,g.r.reduce((n,x)=>n+x[1],0)]):[],
  cards:y.mcStore(d).list.map(x=>x.id),notices:r12Notices.splice(0),
  inbox:JSON.parse(localStorage.getItem(y.careerKey(d,'alarm'))||'[]')};
}
function checkWallet(w,seen,bets){
 const same=(a,b,label)=>assert.deepEqual(a,b,label);
 same(w.paid,seen.map(g=>g.id).sort(),'정산 고유 번호');
 same(w.pending,undefined,'정산 뒤 남은 예측');
 // New private mock save: the initial shop and its two migrations are applied only once.
 same(w.gift,50000+1000000+2000000,'저장 이름·소속·시즌이 바뀌어도 선물 한 번');
 const regular=w.log.filter(x=>!x.pot),bonus=w.log.filter(x=>x.pot);
 same(regular.length,seen.length,'경기 정산 횟수');
 same(w.slips.length,bets.length,'예측 정산 횟수');
 const sea={};
 for(const x of seen){
  const rows=regular.filter(r=>r.day===x.date);
  same(rows.length,1,x.id+' 같은 경기의 정산 횟수');
  same(rows[0].sc,x.gf+'-'+x.ga,'정산 점수');
  same([rows[0].settle,rows[0].mission],[x.pay,x.mission],'정산 당시 기록 유지');
  same(rows[0].total,x.pay,'한번 쓴 경기 금액');
  same(rows[0].normal+rows[0].mission,x.pay,'일반과 미션 몫');
  same(w.cards.filter(k=>k===x.id).length,1,'경기 기록 '+x.id);
  sea[x.season]=(sea[x.season]||0)+x.pay;
 }
 same(w.sea,sea,'경기별 합과 시즌 수입');
 const current=seen.at(-1),earned=sum(Object.values(sea));
 // Reconstruct pay from the result components, independently of the credited
 // receipt, season sum or wallet. The in-chat amount is a floor, not an extra credit.
 const raw=w.last.base+w.last.rb+w.last.gk;
 const payable=Math.max(Math.round(raw*1.35/1000)*1000,w.last.dqs||0);
 assert(Number.isFinite(payable)&&payable>0,'정산 근거 누락');
 same(w.last.pa,payable,'기본·결과·대어 보너스에서 지급액 검산');
 same(w.last.pa,current.pay,'같은 영수증의 지급액 변경');
 same(w.last.id,current.id,'마지막 경기');
 same(w.last.club,current.team,'정산 구단');
 assert(w.last.pa>0&&!w.last.pendingMission,'미션 정산 누락');
 same(w.last.normal+w.last.mission,w.last.pa,'미션 이중 지급');
 const currentGames=seen.filter(g=>g.season===current.season&&g.team===current.team);
 same(w.games.map(g=>g[0]).sort(),currentGames.map(g=>g.id).sort(),'현 소속과 시즌의 미션');
 for(const g of currentGames)same(w.games.find(v=>v[0]===g.id)?.[1],g.mission,'지난 미션 금액 변경 '+g.id);
 same(w.games.find(g=>g[0]===current.id)[1],w.last.mission,'미션 장부');
 for(const b of bets){
  const slip=w.slips.filter(r=>r.day===b.date);
  same(slip.length,1,'한 예측의 승부 처리');
  const result=seen.find(x=>x.id===b.id);
  same([slip[0].odds,slip[0].fs],[b.odds,[result.gf,result.ga]],'예측 때 배당과 정산 점수');
  same([slip[0].amt,slip[0].pick,slip[0].res],[b.amt,b.pick,b.res],'예측 선택과 결과');
 }
 const loss=sum(bets.map(b=>b.res===b.pick?0:b.amt));
 const prize=sum(bets.map(b=>b.res===b.pick?Math.round(b.amt*(b.odds-1)/1000)*1000:0));
 same(w.spent,loss,'실제 지출');same(w.yb,prize,'예측 당첨금');
 same(sum(Object.values(w.pot)),earned*.5+w.cardPay*2000,'정산 및 카드 보너스 적립 합계');
 same(bonus.length,Object.keys(w.potPaid).length,'시즌 끝 상금 횟수');
 for(const [season,paid] of Object.entries(w.potPaid)){
  same(paid,w.pot[season],'끝난 시즌 누적 보너스');
  same(bonus.find(x=>x.comp.includes(season))?.total,Math.round(paid*.5/1000)*1000,'시즌 끝 상금');
 }
 same(w.earned,w.gift+w.ach+w.extra+earned+prize+sum(bonus.map(x=>x.total)),'지갑 수입 전액');
}
function mutations(w,seen,bets){
 // Corrupt detached snapshots, never application storage. Every injected fault must trip the check.
 for(const mutate of [a=>a.earned+=a.last.pa,a=>a.spent+=10000,a=>a.log.push(a.log[0]),a=>a.games.push(a.games[0]),
  a=>{a.gift+=50000;a.earned+=50000;},
  a=>{a.last.pa+=1000;a.last.normal+=1000;},
  a=>{a.slips[0].odds+=1;},
  a=>{a.pot[first]+=1000;}
 ]){

  const a=structuredClone(w);mutate(a);assert.throws(()=>checkWallet(a,seen,bets),assert.AssertionError);
 }
}
async function storage(){
 const r=YG.records;
 await r.flush();
 const encoder=new TextEncoder(),bytes=x=>encoder.encode(x||'').length;
 let local=0,records=0;
 for(const k of Object.keys(localStorage))local+=bytes(k)+bytes(localStorage.getItem(k));
 const keys=r.names();
 for(const k of keys)records+=bytes(k)+bytes(await r.read(k,true));
 return {local,records,total:local+records,keys:keys.length,ls:localStorage.length};
}
async function scope(){
 const y=YG,d=y.state.data;
 for(const m of ['recq','decide','oneq'])if(!y.mods[m])await new Promise((ok,bad)=>y.loadMod(m,ok,bad));
 const data=y.mods.decide.read(d),q=y.mods.oneq;
 const archived=y.loadJson(y.careerKey(d,'rvsnaps'),[]);
 return {club:d.club,season:d.season,rows:data.all.map(g=>[g.date,g.opp,g.home,g.gf,g.ga]),
  events:[...data.events,...data.folded].map(e=>e.title),questions:q.history(d).map(a=>[a.club,a.season]),question:q.current(d),
  saved:archived.map(x=>[x.club,x.season,x.d?.status?.played]),squad:d.squad.map(x=>x.name)};
}
function collisions(selector){
 const box=document.querySelector(selector),hits=[];
 const cards=[...box.querySelectorAll('section,.card,.rvx-card,.rvx-mo,.rvx-col,.rvx-grid > *,[role=dialog]')]
  .filter(e=>e.offsetWidth&&e.offsetHeight&&getComputedStyle(e).visibility==='visible');
 const rectangles=cards.map(e=>e.getBoundingClientRect());
 for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++){
  const l=cards[i],r=cards[j];
  if(l.contains(r)||r.contains(l))continue;
  const a=rectangles[i],b=rectangles[j],w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
  if(w>1&&h>1)hits.push([l.className,l.innerText.slice(0,32),r.className,r.innerText.slice(0,32),Math.round(w),Math.round(h)]);
 }
 return {n:cards.length,hits};
}

async function run({url,context,ctl}){
 const ctx=await context({acceptDownloads:false,reducedMotion:'reduce'}),files=new Map(),errors=[];
 require(path.join(cases,'r6_lean.cjs'))(live,files);
 await ctx.route(u=>u.origin===url&&files.has(u.pathname.slice(1)),r=>{
  const f=new URL(r.request().url()).pathname.slice(1);
  return r.fulfill({contentType:f.endsWith('.css')?'text/css':'text/javascript',body:files.get(f)});
 });
 await ctx.addInitScript(profile);
 const seen=[],bets=[],alerts=new Set(),samples=[],inbox=new Map(),opened=[];
 let serial=0,p,stage='시작',ovGames=0,boxes=0,chapters=0;
 async function open(overlay){
  const q=await ctx.newPage();
  q.on('pageerror',e=>errors.push([stage,overlay?'overlay':'main',e.message]));
  q.setDefaultTimeout(18000);
  await q.setViewportSize(overlay?{width:460,height:840}:{width:1280,height:800});
  await q.goto(url+(overlay?'/?overlay=1':'/'));
  await q.waitForFunction(()=>window.YG?.state?.data?.club);
  return q;
 }
 async function send(d,m){
  stage=d.gameDate+' '+d.club+' '+(m?.time||d.phase)+' #'+(++serial);
  // matches is only the test oracle. Let the app infer the manager's move.
  const {matches,...snapshot}=d;
  ctl({mode:m?'live':'idle',date:d.gameDate,club:d.club,career:d.career,season:d.season,
   bump:serial,match:m,patch:{...snapshot,round12:serial}});
  if(!p)p=await open(false);
  await p.waitForFunction(n=>YG.state.data?.round12===n,serial);
  assert.deepEqual(await p.evaluate(()=>{const d=YG.state.data;return [d.career,d.careerRaw,d.season,d.club];}),
   [career,d.career,d.season,d.club],'저장 이름과 소속');
  assert.deepEqual(errors,[]);
 }
 async function enter(k){
  const x=typeof k==='string'?(await p.evaluate(rooms.list)).find(x=>x.k===k):k;
  assert(x,'방 목록 '+k);
  const info=await p.evaluate(rooms.enter,x);
  assert(info.ok,'방 이동 '+(x.ch||x.k)+' '+JSON.stringify(info));
  opened.push(x.ch||x.k);
  return info.selector;
 }
 async function checkScope(d){
  const s=await p.evaluate(scope);
  if(d.club===opp)assert.deepEqual(await p.evaluate(()=>[YG.data().clubJoined,!!YG.data().clubJoinSea]),
    [joined,d.season===first],'이직일과 첫 시즌');
  assert.deepEqual([s.club,s.season],[d.club,d.season]);
  // Old matches remain accessible in the archive. Only this club's own score,
  // opponent and venue are valid in the active model, even on a derby date.
  const correct=d.matches.map(g=>[g.date,g.opp,g.home,g.gf,g.ga]);
  for(const row of s.rows)assert(correct.some(x=>JSON.stringify(x)===JSON.stringify(row)),'다른 구단 경기 '+JSON.stringify(row));
  for(const g of seen.filter(x=>x.team===d.club&&x.season===d.season))
   assert(s.rows.some(row=>row[0]===g.date),'내 경기 누락 '+g.id);
  assert.equal(new Set(s.rows.map(row=>JSON.stringify(row))).size,s.rows.length,'같은 날짜·상대·홈·점수의 중복 기록');
  if(d.club===club&&d.gameDate===winter){
   assert(s.events.some(t=>t.includes(newPlayer)&&t.includes('영입')),'아직 뛰지 않은 겨울 영입 내역');
   assert(s.events.some(t=>t.includes(fixture().squad[8].name)&&t.includes('방출')),'겨울 방출 내역');
  }
  // Also ask the application's mission reader. The wallet snapshot alone
  // filters last year's raw record and would miss a stale in-memory book.
  const book=await p.evaluate(()=>{
   const y=YG,d=y.state.data,key=y.careerKey(d,'donmission')+'.'+encodeURIComponent(d.club);
   const fc=y.mods.fanchat._fc(),reader=y.mods.fcmission;
   const active=reader.book(d,{missionYear:fc?.missionYear},key);
   return {right:active.k===key&&active.season===d.season,ids:active.games.map(g=>g.id).sort()};
  });
  assert(book.right,'현재 구단과 시즌의 미션 키');
  assert.deepEqual(book.ids,seen.filter(x=>x.team===d.club&&x.season===d.season).map(x=>x.id).sort(),'표시할 미션 장부의 소속·시즌');
  for(const q of s.questions)assert.deepEqual(q,[d.club,d.season]);
  if(s.question)assert.deepEqual([s.question.club,s.question.season],[d.club,d.season]);
  assert.deepEqual(s.squad,d.squad.map(x=>x.name));
  if(d.club===opp){
   assert(!s.events.join('|').includes(newPlayer),'이전 구단 영입');
   const selector=await enter('squad@list');
   const text=(await p.locator(selector).innerText()).replace(/\s/g,'');
   assert(!text.includes(newPlayer.replace(/\s/g,'')),'선수단에 옛 영입');
   assert(text.includes(d.squad[0].name.replace(/\s/g,'')),'새 구단 선수 누락');
  }
  if(d.season===second)assert.deepEqual(s.saved,[[opp,first,38]],'결산 보관');
  console.log('SCOPE',d.club,d.season,d.gameDate,s.rows.length,s.questions.length,s.saved);
 }
 async function read(){
  const w=await p.evaluate(wallet);
  for(const n of w.notices){
   const k=JSON.stringify(n);
   assert(!alerts.has(k),'같은 날 알림 중복 '+k);alerts.add(k);
  }
  assert(w.inbox.length<=50);
  // The same timestamp is normal when reading one item again, but two
  // identical items in this snapshot are duplicates even within 1 ms.
  const batch=new Set();
  for(const x of w.inbox){
   const k=JSON.stringify([x.gd,x.h,x.s]);
   assert(!batch.has(k),'한 알림함 안에 같은 항목 두 개 '+k);batch.add(k);
   assert(!inbox.has(k)||inbox.get(k)===x.t,'알림함 중복 '+k);
   inbox.set(k,x.t);
  }
  return w;
 }
 async function sample(label){
  const s=await p.evaluate(storage);
  assert(s.records>0&&s.local>0,'저장 측정 누락');
  samples.push({label,n:seen.length,...s});console.log('SIZE',label,seen.length,JSON.stringify(s));return s;
 }
 async function bet(g,v,hit){
  const res=v.res.toLowerCase(),pick=hit?res:res==='w'?'d':'w';
  const b=await p.evaluate(pick=>{
   const y=YG,c=y.ybx_.C(),s=y.ybx_.shop(),start=s.spent||0;
   c.pp={pick,amt:10000};
   const btn=document.createElement('button');btn.dataset.fcbet='1';document.body.append(btn);
   btn.click();btn.click();btn.remove();
   return {...s.bet,delta:s.spent-start};
  },pick);
  assert.deepEqual([b.id,b.pick,b.amt,b.delta],[id(g),pick,10000,10000],'더블 클릭은 한 번만 차감');
  assert(b.odds>1);bets.push({...b,res,date:g.date});
 }
 async function duplicate(d,n=1){
  const before=await read();checkWallet(before,seen,bets);
  const measured=n>1&&await sample('반복 전 '+d.gameDate);
  for(let i=0;i<n;i++)await send(d);
  const after=await read();checkWallet(after,seen,bets);
  for(const k of ['sea','log','slips','spent','yb','paid','games','potPaid','pot'])
   assert.deepEqual(after[k],before[k],'같은 결과 재수신 '+k);
  if(measured){
   const later=await sample('반복 뒤 '+d.gameDate);
   // A complete additional record or an ever-growing replay list is a failure.
   // Allow small runtime metadata (chat feed and heartbeat timestamps).
   assert(later.total-measured.total<32768,'반복 입력 때 저장 32 KiB 이상 증가');
   // A reduction in chat state must not hide growth of the record store, or vice versa.
   for(const key of ['local','records'])assert(later[key]-measured[key]<32768,'반복 입력 때 한 저장소만 32 KiB 이상 증가 '+key);
   assert(later.ls<=measured.ls+1,'반복 입력 때 브라우저 저장 키 증가');
   assert(later.keys<=measured.keys+1,'반복 입력 때 새 기록 묶음');
  }
 }
 // First season, league week 9. In the last six actual matches (including
 // a cup game), the team conceded in the 81st minute twice. No injected
 // question, forced answer, replacement season, new context or clock change.
 let eplVisits=0;
 async function eplBefore(d){
  await enter('now');
  await p.waitForFunction(date=>{
   const y=YG,q=y.mods.oneq?.current(y.state.data);
   return q?.date===date&&document.querySelector('#view-now .oq[data-oq="q"] .oq-graph')?.offsetHeight;
  },d.gameDate,{timeout:6500});
  const prior=await p.evaluate(()=>{
   const y=YG,d=y.state.data,q=y.mods.oneq.current(d);
   return {skin:document.documentElement.dataset.uiskin,kind:q.kind,date:q.date,opp:q.opp,
    title:document.querySelector('#view-now .oq[data-oq="q"] .oq-copy h3').textContent.trim(),
    ev:q.ev.map(x=>[x.date,x.opp,x.home,x.gf,x.ga,x.mins])};
  });
  const times=[[],[81],[],[],[],[81]];
  const expected=d.matches.slice(-6).map((x,i)=>[x.date,x.opp,x.home,x.gf,x.ga,times[i]]);
  assert.deepEqual([prior.kind,prior.date,prior.opp],['late',d.gameDate,d.next[0].opp],'경기 전 막판 실점 질문');
  assert.deepEqual(prior.ev,expected,'이전 여섯 경기의 실제 득실과 두 번의 81분 실점');
  assert.match(prior.title,/75분/);
  assert(prior.skin&&prior.skin!=='claude-epl','비교할 바탕 테마');
  await enter('matches');
  return prior;
 }
 async function eplHome(prior,result){
  const m=result.recent[0],home='#view-now .oq[data-oq="a"]';
  assert.deepEqual([m.date,m.opp,m.gf,m.ga],[prior.date,prior.opp,2,0],'9라운드 경기 결과');
  const change=async skin=>{
   await p.evaluate(key=>YG.uiSkin(key),skin);
   await p.waitForFunction(key=>document.documentElement.dataset.uiskin===key,skin);
  };
  await enter('analysis');
  try{
   await change('claude-epl');
   for(let pass=0;pass<2;pass++){
    if(pass){await enter('matches');await duplicate(result);}
    await enter('now');
    await p.locator('#view-now .cph').first().waitFor({state:'visible',timeout:5000});
    try{await p.locator(home+' .oq-graph').first().waitFor({state:'visible',timeout:3500});}
    catch(error){
     const state=await p.evaluate(()=>{
      const d=YG.state.data,a=YG.mods.oneq.history(d).at(-1);
      return [document.documentElement.dataset.uiskin,YG.state.view,a?.kind,a?.st,a?.ev.length,
       a?.date===d.recent[0]?.date,document.querySelectorAll('#view-now .oq').length];
     });
     throw Error('EPL 홈 지난 질문 답·근거 미표시 '+JSON.stringify(state)+' '+error.message.split('\n')[0]);
    }
    assert.equal(await p.locator('#view-now .oq').count(),1,'홈 질문 카드 수');
    const box=p.locator(home);
    assert.equal(await box.locator('.oq-graph').count(),1);
    assert.equal((await box.locator('.oq-copy p').innerText()).trim(),prior.title,'경기 전에 본 질문');
    assert.match(await box.locator('.oq-copy h3').innerText(),/75분.*한 골도 내주지 않았/);
    const value=await p.evaluate(()=>{
     const y=YG,d=y.state.data,log=y.mods.oneq.history(d).filter(x=>x.date===d.gameDate),a=log[0];
     return [document.documentElement.dataset.uiskin,y.ownUi(),log.length,a?.club,a?.season,a?.shown,
      a?.opp,a?.kind,a?.st,a?.today?.gf,a?.today?.ga,a?.today?.mins,
      a?.ev.map(x=>[x.date,x.opp,x.home,x.gf,x.ga,x.mins])];
    });
    assert.deepEqual(value,['claude-epl',true,1,result.club,result.season,m.date,m.opp,'late','safe',2,0,[],prior.ev],
     'EPL 홈의 지난 경기와 저장된 답 한 건');
    const cells=await box.locator('.oq-graph .oq-cells > span').evaluateAll(xs=>xs.map(x=>[
     x.getAttribute('aria-label').split(' ')[0],x.querySelectorAll('i').length,x.querySelectorAll('.oq-gold').length]));
    assert.deepEqual(cells,prior.ev.map(x=>[x[0],x[4],x[5].length]),'그래프의 실점과 75분 이후 실점');
    await box.locator('details[data-oqopen] > summary').evaluate(el=>{if(!el.parentElement.open)el.click();});
    const rows=box.locator('details[open] .oq-row');
    await rows.last().waitFor({state:'visible',timeout:2500});
    const shown=await rows.evaluateAll(xs=>xs.map(x=>Array.from(x.children).slice(0,3).map(n=>n.textContent.trim())));
    const reference=[...prior.ev,[m.date,m.opp,m.home,m.gf,m.ga]];
    assert.deepEqual(shown,reference.map(([date,opp,home,gf,ga])=>[date.replaceAll('-','.'),(home?'홈 ':'원정 ')+opp,gf+' 대 '+ga]),'답의 근거 6경기와 이번 경기');
    eplVisits++;
   }
   console.log('EPL HOME','late/safe',prior.ev.length,m.date,eplVisits);
  }finally{
   await change(prior.skin);
  }
  await enter('matches');
 }
 async function play(g,season){
  const team=g.date<joined?club:opp,v=view(g,team,true),d=makeData(team,g.date,season),key=id(g);
  const big=season===second||g.league&&[1,12,22,28,38].includes(g.r);
  await send(d);
  const epl=season===first&&g.league&&g.r===9?await eplBefore(d):null;
  if(big){await enter('now');await enter('matches');}
  await send(d,match(g,team,0));
  await p.waitForFunction(k=>{
   const y=YG,c=y.ybx_?.C();
   return c?.id===k&&y.ybx_.lead()&&!c.syncAt&&c.prev?.missions?.length;
  },key);
  const start=await p.evaluate(()=>{const c=YG.ybx_.C();return [c.ctx.club,c.snap.us,c.snap.ts,!!c.rep];});
  assert.deepEqual(start,[team,0,0,false],'경기 시작');
  if(g.league&&season===first&&[1,22,28,38].includes(g.r))await bet(g,v,[1,28].includes(g.r));
  let ov;
  if(big){
   await enter('game');
   ov=await open(true);
   await ov.waitForFunction(k=>{
    const d=YG.state.data,m=d.liveMatch?.match;
    return YG.isHelper&&[m?.date,m?.home,m?.away].join('|')===k&&document.querySelector('#ovFan .ov-fan')?.offsetHeight;
   },key);
   ovGames++;
  }
  const milestones=big?[12,31,45,48,71,88,93]:[31,45,71,93];
  for(const minute of milestones){
   const m=match(g,team,minute);
   await send(d,m);
   await p.waitForFunction(n=>{const c=YG.ybx_.C();return n===93?c.over:c.snap?.min===n+1;},minute);
   if(ov&&minute===71)await ov.waitForFunction(t=>YG.state.data?.liveMatch?.match?.time===t,m.time);
  }
  assert.deepEqual(await p.evaluate(()=>{const c=YG.ybx_.C();return [c.id,c.snap.us,c.snap.ts];}),[key,v.gf,v.ga]);
  if(big)await send(d,match(g,team,93));
  const result=makeData(team,g.date,season,true);
  result.lastMatch={...match(g,team,93),live:false,att:21754};
  await send(result);
  if(ov){
   await ov.waitForFunction(date=>YG.state.data?.lastMatch?.date===date&&!YG.state.data.liveMatch?.match?.live,g.date);
   await ov.goto(url+'/api/version');await ov.close();
  }
  await p.waitForFunction(key=>{
   const y=YG,d=y.state.data,k=y.careerKey(d,'donmission')+'.'+encodeURIComponent(d.club);
   return y.mcStore(d).list.some(g=>g.id===key)&&y.loadJson(k,null)?.games?.some(g=>g.id===key);
  },key);
  const w=await read();
  seen.push({...v,team,id:key,season,pay:w.last?.pa,mission:w.last?.mission});
  checkWallet(w,seen,bets);
  if(season===first)assert.deepEqual(w.potPaid,{},'시즌 결산 전에 보너스 선지급');
  else assert.deepEqual(Object.keys(w.potPaid),[first],'새 시즌 시작 뒤 전 시즌 정산 유지');
  if(seen.length===1)mutations(w,seen,bets);
  if(big){
   await enter('analysis');await enter('now');await checkScope(result);
   await duplicate(result,g.r===22?4:1);
  }
  if(epl)await eplHome(epl,result);
  if(seen.length===1||g.league&&[5,10,20,30,38].includes(g.r))await sample(g.date);
  console.log('GAME',seen.length,season,g.r,g.comp,key,v.gf,v.ga,w.earned,w.spent);
 }

 async function review(d){
  await enter('now');await send(d);
  await p.waitForFunction(first=>{
   const y=YG,d=y.state.data,s=y.ybx_?.shop();
   return y.reviewFinal(d)&&s?.potPaid?.[first]>0&&s.potPaid[first]===s.pot[first]&&y.loadJson(y.careerKey(d,'rvsnaps'),[]).length;
  },first);
  await p.waitForTimeout(2000);
  const dialog='.pm-dialog[open],.celebrate:not(.out),.packpop,.tw-ov,.wn-ov,.pn-ov,.sty-ov,.modal.on,.diag-ov,#ysk-settle,#md-prog,#pl-ov,.intake-ov,#htOv,#updateBox:not([hidden]),[role=dialog]';
  for(let i=0;i<6;i++){
   const visible=await p.evaluate(s=>{
    const boxes=[...document.querySelectorAll(s)].filter(e=>e.offsetWidth&&e.offsetHeight&&getComputedStyle(e).visibility==='visible');
    return boxes.filter(b=>!boxes.some(a=>a!==b&&a.contains(b))).map(b=>b.id||b.className);
   },dialog);
   assert(visible.length<=1,'시즌 끝 팝업 겹침 '+JSON.stringify(visible));
   if(!visible.length)break;
   await p.keyboard.press('Escape');await p.waitForTimeout(360);
  }
  const rs=(await p.evaluate(rooms.list)).filter(x=>x.ch);
  assert(rs.length>=7,'결산 목록이 비었음');
  const intersections=[];
  for(const row of rs){
   const selector=await enter(row);
   await p.waitForFunction(ch=>YG.state.rvPage===ch&&document.querySelector('#view-review')?.innerText.trim().length>15&&
    !document.querySelector('#view-review .mod-wait,#view-review .rv-wait'),row.ch);
   await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
   if(row.ch==='home'){
    const menus=p.locator('#view-review .da-tools details');
    assert.equal(await menus.count(),2);
    for(const menu of await menus.all()){
     const toggle=menu.locator('summary'),list=menu.locator('div').first();
     assert(!await list.isVisible());await toggle.click();
     assert(await list.isVisible());await list.locator('button').first().click({trial:true});
     await toggle.click();assert(!await list.isVisible());
    }
   }
   const geo=await p.evaluate(collisions,selector),audit=await p.evaluate(scan,{selector});
   if(geo.hits.length||audit.issues.overlap!==0){
    const error={chapter:row.ch,boxes:geo.hits,count:audit.issues.overlap,text:audit.samples.overlap};
    intersections.push(error);console.error('INTERSECTION',JSON.stringify(error));
   }
   boxes+=geo.n;chapters++;
   console.log('REVIEW',row.ch,geo.n);
  }
  assert.deepEqual(intersections,[],'시즌 결산 교차 '+JSON.stringify(intersections));
  assert(boxes>0);await enter('now');
  await duplicate(d,4);
  const w=await read();
  assert.equal(w.log.filter(x=>x.pot).length,1);
  console.log('POT',w.potPaid,w.log.find(x=>x.pot).total);
 }
 try{
  await send(makeData(club,'2027-08-03',first));
  await p.waitForFunction(()=>YG.mods.rooms?.ROOMS?.length);
  await enter('now');await enter('squad@list');await enter('matches');
  let renamed=false,transferred=false,moved=false;
  for(const g of watched){
   if(!renamed&&g.date>='2027-12-01'){
    const snapshot=await read();
    await send(makeData(club,'2027-12-01',first));
    const current=await read();
    checkWallet(current,seen,bets);
    for(const k of ['paid','sea','spent','slips','games'])assert.deepEqual(current[k],snapshot[k],'저장 이름 변경 '+k);
    console.log('SAVE AS',alias,'→',career,current.paid.length);renamed=true;
   }
   if(!transferred&&g.date>=winter){
    const d=makeData(club,winter,first);
    await send(d);await enter('market');await enter('desk@ledger');await checkScope(d);
    const selector=await enter('squad@list'),text=(await p.locator(selector).innerText()).replace(/\s/g,'');
    assert(text.includes(newPlayer.replace(/\s/g,'')),'겨울 영입');
    assert(!text.includes(fixture().squad[8].name.replace(/\s/g,'')),'방출한 선수');
    transferred=true;
   }
   if(!moved&&g.date>=joined){
    const d=makeData(opp,joined,first);
    await send(d);await enter('now');await checkScope(d);await enter('matches');
    assert.deepEqual((await read()).games,[],'이직 전 미션이 남음');
    moved=true;
   }
   await play(g,first);
  }
  assert(renamed&&transferred&&moved);
  assert.equal(seen.filter(g=>g.league).length,38);
  assert.equal(seen.filter(g=>!g.league).length,4);
  await review(makeData(opp,'2028-05-12',first,true,true));
  const summer=makeData(opp,'2028-07-10',second);
  await send(summer);await enter('now');await checkScope(summer);
  assert.deepEqual((await read()).games,[],'이전 시즌 미션이 남음');
  await play(nextOpener,second);
  await p.waitForTimeout(1850);
  const w=await read();checkWallet(w,seen,bets);
  const size=await sample('새 시즌');
  // Logical UTF-8 bytes, not host/browser file sizes. Fixture-size budget plus
  // individual caps and the no-op replay checks distinguish records from churn.
  assert(size.total<samples[0].total+seen.length*256*1024,'경기당 순증 256 KiB 초과');
  for(const x of samples.slice(1))assert(x.total<samples[0].total+x.n*256*1024,'중간 저장 크기 '+x.label);
  assert(w.paid.length<=500&&w.log.length<=60&&w.slips.length<=20);
  assert(inbox.size+alerts.size>0,'알림 관찰 누락');
  assert.equal(bets.filter(b=>b.pick===b.res).length,2);
  assert.equal(bets.filter(b=>b.pick!==b.res).length,2);
  assert.equal(eplVisits,2,'첫 방문과 같은 결과 재수신 뒤 EPL 홈 확인');
  assert.equal(ovGames,6);assert.deepEqual(errors,[]);
  console.log('PASS SEASON',JSON.stringify({matches:seen.length,overlay:ovGames,earned:w.earned,
   spent:w.spent,sea:w.sea,slips:w.slips.length,alerts:alerts.size,inbox:inbox.size,visits:opened.length,
   chapters,boxes,errors,eplVisits,bytes:size.total,mutations:8}));
 }catch(e){
  console.error('FAIL',stage,errors);
  if(p&&!p.isClosed())console.error(await p.evaluate(()=>{
   const y=window.YG,c=y?.ybx_?.C(),d=y?.state?.data;
   return [d?.round12,d?.gameDate,d?.liveMatch?.match?.time,y?.state?.view,c?.id,c?.snap?.min,c?.over,c?.prev?.missions?.length];
  }).catch(()=>null));
  throw e;
 }finally{await ctx.close();}
}
checkMove().then(()=>withCase(live,run,{data:fixture(),timeout:900000})).catch(e=>{console.error(e);process.exitCode=1;});
