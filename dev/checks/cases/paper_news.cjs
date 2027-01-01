'use strict';
// node dev/checks/cases/paper_news.cjs <edition/live>  (paper-news-v1: 밖에서 온 소식, 주인공 바꿔 읽기, 주간 신문). Made-up names, loopback only.
const assert=require('node:assert/strict'),{withCase}=require('./r2_mock.cjs'),{data,setup,ready}=require('./r5_fixture.cjs');
const live=process.argv[2],base=data();
base.gone=[{id:9001,name:'서 가람',to:'가온 원더스',nowClub:'가온 원더스',nowClubId:77,fee:'2억',nowVmax:'4억',nowApps:10,nowGoals:6,nowAssists:1,nowRating:7.2},{id:9002,name:'문 해솔',loan:true,nowClub:'노을 로버스',nowClubId:78,nowApps:4,nowGoals:0,nowAssists:0}];
// the match centre's record of the last match: 한 지호 keeps goal, a sub scores the winner
const g=base.recent[0];Object.assign(g,{gf:2,ga:1,res:'W'});
const P=['GK','DR','DC','DC','DL','DMC','MC','AMR','AMC','AML','ST','ST'],men=side=>P.map((pos,i)=>({name:side?'객원 '+'가나다라마바사아자차카타'[i]:base.squad[i].name,pos,rating:7-i/20,goals:0,assists:0,passes:30,passesOk:25,shots:1,distance:10}));
const H=men(0),A=men(1),S=H[11],F=H[8];Object.assign(H[0],{saves:4});Object.assign(S,{on:70,goals:1,rating:7.9});Object.assign(F,{goals:1,rating:7.5});H[9].off=70;
const rec={date:g.date,home:g.home?base.club:g.opp,away:g.home?g.opp:base.club,mineHome:g.home,hMen:g.home?H:A,aMen:g.home?A:H,hStats:{ShotsOnTarget:5,TotalShots:9},aStats:{ShotsOnTarget:5,TotalShots:9},scorers:g.home?`${F.name} 20, ${S.name} 82; ${A[10].name} 55`:`${A[10].name} 55; ${F.name} 20, ${S.name} 82`,ev:[[20,F.name,g.home],[55,A[10].name,!g.home],[82,S.name,g.home]].map(([t,who,home])=>({k:'goal',t,who,home}))};
withCase(live,async({url,ctl,context})=>{
  const ctx=await context({viewport:{width:1720,height:980}}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(r=>{window.__rec=r;},rec);await p.route('**/app.js*',r=>r.fulfill({body:require('node:fs').readFileSync(live+'/app.js','utf8').replace('function mcStoreFresh(d) {','function mcStoreFresh(d) { if(window.__rec)return {list:[window.__rec]};').replace('if (MCC.active === k && state.mcS) return state.mcS;',''),contentType:'text/javascript; charset=utf-8'}));
  await setup(p,'claude-classic');ctl({mode:'idle',date:base.gameDate});await p.goto(url+'/');await ready(p,'claude-classic');
  assert(await p.evaluate(()=>!YG.mods.olnews&&!!YG.state.olnT),'the start carries nothing of it');await p.evaluate(()=>new Promise(r=>YG.loadMod('olnews',r)));
  const r=await p.evaluate(()=>{
    const N=YG.mods.olnews,D=JSON.parse(JSON.stringify(YG.data())),J=o=>JSON.parse(JSON.stringify(o)),K=YG.careerKey(D,'olnews'),get=()=>YG.loadJson(K,null),out={};
    const day=(d,t)=>{d.gameDate=t;return d;},game=(d,t,opp)=>{d.recent.unshift({date:t,opp,home:true,league:true,comp:d.division,gf:1,ga:0,res:'W'});return d;};
    let a=day(J(D),'2027-12-01');N.tick(a);out.first=get();
    game(day(a,'2027-12-05'),'2027-12-04','A');N.tick(a);out.none=get().i.some(x=>x.id==='2027-12-04|A'&&x.g.some(r=>r.da>0));   // nothing changed but the loan man sat out
    a.gone[0].nowApps+=2;a.gone[0].nowGoals+=3;game(day(a,'2027-12-12'),'2027-12-11','B');N.tick(a);out.b=get().i.slice(-1)[0];
    const s=JSON.stringify(get());N.tick(a);out.same=JSON.stringify(get())===s;
    a.gone[0].nowApps=1;a.gone[0].nowGoals=0;game(day(a,'2027-12-19'),'2027-12-18','C');N.tick(a);out.again=(get().i.filter(x=>x.id==='2027-12-18|C')[0]||{g:[]}).g.filter(x=>x.k==='i9001').length;   // his season began again: no minus
    day(a,'2027-12-20');N.tick(a);a.table.forEach((t,i)=>{if(!t.mine){t.played++;t.points+=i%2?3:0;}});a.table.sort((x,y)=>y.points-x.points).forEach((t,i)=>t.pos=i+1);day(a,'2027-12-27');N.tick(a);out.wk=get().wk;
    let q=J(a);q.gone[0].nowApps+=2;q.gone[0].nowGoals+=2;day(q,'2028-01-03');N.tick(q);out.quiet=get().wk;   // the league stood still, a man who left scored
    game(day(q,'2028-01-09'),'2028-01-08','D');q.table.forEach(t=>t.played++);day(q,'2028-01-10');N.tick(q);out.played=get().wk.b;   // we played: no weekly
    N.tick(day(J(q),'2027-11-29'));out.older=[get().i.length,get().wk];   // an older save
    N.tick(Object.assign(day(J(q),'2028-01-11'),{club:'다른 팀'}));out.club=get().c;
    return out;
  });
  assert.equal(r.first.i.length,1);assert(r.first.i[0].a&&r.first.i[0].g[0].da==null,'the first paper tells season totals only');
  assert.equal(r.none,false);assert.deepEqual([r.b.g[0].k,r.b.g[0].da,r.b.g[0].dg],['i9001',2,3]);assert(r.same,'one tick a day');assert.equal(r.again,0);
  assert(r.wk&&r.wk.t.length>=7&&r.wk.a==='2027-12-20'&&r.wk.b==='2027-12-27'&&!r.wk.q);assert(r.quiet.q===1&&r.quiet.g[0].dg===2);assert.equal(r.played,'2028-01-03');assert(r.older[0]<=1&&!r.older[1]);assert.equal(r.club,'다른 팀');
  // the paper itself
  await p.evaluate(()=>{const d=YG.data(),N=YG.mods.olnews,o=JSON.parse(JSON.stringify(d));localStorage.removeItem(YG.careerKey(d,'olnews'));o.club='-';N.tick(o);o.club=d.club;o.recent=o.recent.slice(1);o.gameDate='2027-11-20';o.gone[0].nowApps-=2;o.gone[0].nowGoals-=2;N.tick(o);N.tick(d);YG.go('story');});
  await p.waitForSelector('.jg-daily');const tab=p.locator('.jg-tabs button',{hasText:'밖에서 온 소식'});await tab.click();
  const txt=await p.locator('.jg-daily',{hasText:'우리를 떠난 선수'}).innerText();assert(/떠난 가람, 두 경기에서 두 골/.test(txt),txt.slice(0,200));assert(!/undefined|NaN|null/.test(txt));
  await p.locator('[data-olpage="0"]').click();await p.waitForSelector('.jn-t');const V=await p.$$eval('.jn-t [data-olhero]',L=>L.map(b=>b.dataset.olhero).filter(Boolean));
  for(const n of V){await p.locator(`.jn-t [data-olhero="${n}"]`).click();await p.waitForFunction(x=>document.querySelector('.jn-t .on')?.innerText===x&&document.querySelector('.jg-daily .jn-h')?.innerText.startsWith(x+','),n);const t=await p.locator('.jg-daily').first().innerText();assert(!/undefined|NaN|null/.test(t),t);}
  assert.equal(V.length,3);assert.equal(V[0],S.name.split(' ')[1]);
  {await p.locator('.jn-t [data-olhero=""]').click();await p.waitForFunction(()=>document.querySelector('.jn-t .on')?.innerText==='팀 기사');}
  const two=await p.$$eval('[data-oldate]',L=>L.length);if(two>1){await p.locator('[data-oldate="1"]').first().click();await p.waitForTimeout(300);assert.equal(await p.locator('[data-olwk]').count(),0);}
  assert.deepEqual(errors,[]);console.log('PASS paper_news',V.length+' views');
},{data:base}).catch(e=>{console.error(e);process.exitCode=1;});
