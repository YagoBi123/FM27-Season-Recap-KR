'use strict';
// One empty week and one long history. Each profile has its own disposable stores.
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase}=require('./r2_mock.cjs'),{data,setup,ready}=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]),base=data('start');
function history(d){
 const list=[],seasons=[];
 for(let i=0;i<20;i++){
  const y=2008+i,season=y+'/'+String(y+1).slice(-2);
  seasons.unshift({club:d.club,season,position:1,competition:d.division,points:78,current:i===19});
  for(let j=0;j<40;j++){
   const date=new Date(Date.UTC(y,7,1+j*7)).toISOString().slice(0,10);
   const home=d.club,away=d.table[1+j%7].team,hs=j%4,as=j%3;
   const men=d.squad.slice(0,11).map((p,n)=>({name:p.name,id:p.id,pos:p.pos,minutes:90,goals:n===9?hs:0,rating:6+n/10,starter:true}));
   list.unshift({id:[date,home,away].join('|'),date,home,away,hs,as,comp:d.division,season,mineHome:true,league:true,
    done:true,hMen:men,aMen:[],shape:j%20<10?'4-3-3':'4-4-2',hStats:{TotalShots:j%20<10?12:5},ev:[]});
  }
 }
 return {list,seasons};
}
withCase(live,async({context,url,ctl})=>{
 for(const full of [false,true]){
  const d=data(full?'end':'start'),errors=[];
  let hist;
  if(full){
   hist=history(d); d.careerSeasons=hist.seasons;
   d.recent=hist.list.slice(0,40).map(r=>({date:r.date,opp:r.away,league:true,home:true,gf:r.hs,ga:r.as,comp:r.comp,res:r.hs>r.as?'W':r.hs<r.as?'L':'D'}));
   d.matches=d.recent.slice().reverse();d.gameDate='2028-05-09';const count=k=>d.recent.filter(g=>g.res===k).length;
   const won=count('W'),drawn=count('D'),lost=count('L'),points=3*won+drawn;
   Object.assign(d.status,{played:40,won,drawn,lost,points,goalsFor:d.recent.reduce((a,g)=>a+g.gf,0),goalsAgainst:d.recent.reduce((a,g)=>a+g.ga,0)});
   Object.assign(d.table[0],{played:40,won,drawn,lost,points,gf:d.status.goalsFor,ga:d.status.goalsAgainst,gd:d.status.goalsFor-d.status.goalsAgainst});
   d.career='별빛|2008-07-01';
  } else {d.careerSeasons=[];d.recent=[];d.next=[];d.matches=[];d.fixtures=[];d.table=[];d.status={played:0};}
  const ctx=await context({viewport:{width:1512,height:980}}),p=await ctx.newPage();
  p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  await setup(p,'claude-white');
  await p.addInitScript(()=>{
   localStorage.setItem('yagobi.welcome','done');
   for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');
   window.slow=[];new PerformanceObserver(x=>slow.push(...x.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask',buffered:true});
  });
  const date=d.gameDate;
  ctl({mode:'idle',date,patch:d,bump:1});
  await p.goto(url);await ready(p,'claude-white');
  if(full){
   await p.evaluate(async list=>{
    const y=YG,d=y.data(),s=y.mcStore(d);
    s.list=list;
    y.saveJson(y.careerKey(d,'matches'),s);
    // Archived league identity is recorded separately from the score.
    y.saveJson(y.careerKey(d,'lgbook'),{S:d.careerSeasons.map(r=>({s:r.season,club:r.club,div:r.competition}))});
    await y.records.flush();
   },hist.list);
   await p.reload();await ready(p,'claude-white');
  }
  for(let step=0;step<(full?1:7);step++){
   const gameDate=full?date:'2027-08-'+String(3+step).padStart(2,'0');
   if(step){
    if(step===4){d.next=base.next;d.fixtures=base.fixtures;d.table=base.table;d.status=base.status;}
    d.gameDate=gameDate;ctl({mode:'idle',date:gameDate,patch:d,bump:step+1});
    await p.waitForFunction(t=>YG.data()?.gameDate===t,gameDate);
   }
   await p.waitForTimeout(300);
   const home=await p.evaluate(()=>{
    const n=document.querySelector('#view-now'),visible=s=>[...n.querySelectorAll(s)].filter(x=>x.offsetHeight&&x.offsetWidth);
    return {text:n.innerText,links:visible('[data-way9]').length,blank:visible('.card,.oq').filter(x=>!x.innerText.trim()&&!x.querySelector('svg,canvas,img')).map(x=>x.className)};
   });
   console.log('home',gameDate,home.links,home.blank,step===0||step===4?home.text.slice(0,1200):home.text.length);
   assert(home.text.length>25);assert(!/NaN|undefined|\bnull\b|Infinity/.test(home.text));
   assert.deepEqual(home.blank,[]);if(!full)assert.equal(home.links,0);
  }
  const stats=await p.evaluate(async full=>{
   const y=YG,d=y.data(),m=await new Promise((ok,no)=>y.loadDecide(ok,no));
   const t=performance.now(),a=m.read(d),first=performance.now();
   const seasons=m.seasons(d),counts=seasons.map(se=>m.read(d,se).games.length);
   const last=performance.now();
   for(let i=0;i<100;i++)if(m.read(d)!==a)throw Error('cache miss');
   const warm=performance.now();
   m.open(d.season,a.events[0]?.id);
   return {n:y.mcStore(d).list.length,counts,events:a.events.length,ms:[first-t,last-first,warm-last].map(Math.round)};
  },full);
  await p.waitForSelector('.dc:visible');
  await p.waitForTimeout(380);
  const panel=await p.locator('.dc:visible').first().innerText();
  console.log('lab',stats,panel.slice(0,260),'slow',await p.evaluate(()=>slow));
  assert.equal(stats.n,full?800:0);
  if(full){assert.deepEqual(stats.counts,Array(20).fill(40));assert(stats.events>0);}
  else assert.equal(stats.events,0);
  assert(panel.trim().length>15);assert(!/NaN|undefined|\bnull\b|Infinity/.test(panel));
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS 7 days and 20 seasons');
},{data:base,timeout:170000}).catch(e=>{console.error(e);process.exitCode=1;});
