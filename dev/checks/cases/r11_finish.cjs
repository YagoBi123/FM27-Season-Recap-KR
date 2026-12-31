'use strict';
// node dev/checks/cases/r11_finish.cjs <edition/live> [1|20]
// The final fixture in two isolated careers. Use the actual match watcher,
// stored match reports, season-complete update and close button, not a test
// call to matchCard. No clock overrides or production code hooks.
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase,fixture,opp,comp}=require('./r2_mock.cjs');
const {setup,ready}=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]),date='2028-05-08';
const years=process.argv[3]?[+process.argv[3]]:[1,20];
const skin='claude-white',watchMs=12000;
function makeCareer(years){
  const d=fixture(),list=[],seasons=[];
  const stats={ExpectedGoals:1.7,TotalShots:14,TotalPossession:58};
  const rivals='현수 영재 휘준 민환 우석 지민 도윤 재환 다훈 은찬 성원'.split(' ').map(n=>'오 '+n);
  const home=d.club,xi=d.squad.slice(0,11),names=xi.map(p=>p.name);
  function lineup(names,goals,ours){
    return names.map((name,i)=>({
      name,...(ours?{id:xi[i].id,pos:xi[i].pos}:{}),minutes:90,starter:true,
      goals:goals.filter(g=>g.p===name).length,assists:goals.filter(g=>g.p2===name).length,
      rating:i===9?8.1:6.3+i/10,cond:64+i
    }));
  }
  function inc(team,times){
    return times.map((time,i)=>({time:String(time),type:'1',p:team[9-i%3],p2:team[6-i%2]}));
  }
  for(let y=2028-years;y<=2027;y++){
    const season=y+'/'+String(y+1).slice(-2);
    seasons.unshift({season,current:y===2027,club:home,position:1,competition:comp});
    for(let j=0;j<(y===2027?39:40);j++){
      const day=new Date(Date.UTC(y,7,1+j*7)).toISOString().slice(0,10);
      const away=d.table[1+j%7].team,hs=j%4,as=j%3;
      list.unshift({id:[day,home,away].join('|'),home,away,season,date:day,comp,mineHome:true,league:true,
        done:true,hs,as,hMen:lineup(names,inc(names,[15,54,81].slice(0,hs)),true),aMen:lineup(rivals,inc(rivals,[20,73].slice(0,as)),false),
        shape:j%20<10?'4-3-3':'4-4-2',hStats:stats,ev:[]});
    }
  }
  const nx={date,comp,opp,home:true,league:true};
  const recent=list.slice(0,39).map(g=>({date:g.date,comp,opp:g.away,home:true,league:true,gf:g.hs,ga:g.as,res:g.hs>g.as?'W':g.hs<g.as?'L':'D'}));
  Object.assign(d,{career:'별빛|'+(2028-years)+'-07-01',careerSeasons:seasons,gameDate:date,next:[nx],fixtures:[nx],formation:'4-2-3-1'});
  function phase(done){
    const results=done?[{...nx,gf:5,ga:2,res:'W'},...recent]:recent;
    const sum=k=>results.reduce((s,g)=>s+g[k],0),count=k=>results.filter(g=>g.res===k).length;
    const status={played:results.length,size:8,remaining:done?0:1,position:1,
      points:3*count('W')+count('D'),won:count('W'),drawn:count('D'),lost:count('L'),goalsFor:sum('gf'),goalsAgainst:sum('ga')};
    const table=d.table.map((r,i)=>{
      const won=status.won-i,drawn=status.drawn,lost=status.played-won-drawn;
      const gf=status.goalsFor-i,ga=status.goalsAgainst+i;
      return {...r,played:status.played,points:3*won+drawn,won,drawn,lost,gf,ga,gd:gf-ga};
    });
    return {...d,seasonComplete:done,phase:done?'review':'season',recent:results,matches:results.slice().reverse(),
      status,table,next:done?[]:[nx],fixtures:done?[]:[nx]};
  }
  const hInc=inc(names,[12,39,57,73,85]),aInc=inc(rivals,[22,63]);
  const running={home,away:opp,comp,date,hs:'5',as:'2',mineHome:true,league:true,time:'89:00',live:true,done:false,
    period:'SecondHalf',playing:'True',overview:'False',highlight:'True',hInc,aInc,
    hMen:lineup(names,hInc,true),aMen:lineup(rivals,aInc,false),hStats:{...stats,ExpectedGoals:3.4,TotalShots:21},
    aStats:{ExpectedGoals:1.3,TotalShots:9,TotalPossession:42}};
  const end={...running,done:true,period:'FullTime',time:'93:00',playing:'False'};
  const report={...end,live:false,potm:names[9],potmRating:8.1,att:21543};
  return {list,before:phase(false),after:{...phase(true),lastMatch:report},running,end};
}
function monitor(){
  if(!PerformanceObserver.supportedEntryTypes.includes('longtask'))throw Error('longtask observer unavailable');
  const t0=performance.now(),r=window.finish11={t0,tasks:[],frames:[]};
  const ms=t=>Math.round(t-t0);
  new PerformanceObserver(list=>{
    for(const e of list.getEntries())r.tasks.push([ms(e.startTime),Math.round(e.duration)]);
  }).observe({type:'longtask'});
  if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
    new PerformanceObserver(list=>{
      for(const e of list.getEntries()){
        const scripts=e.scripts.map(x=>[x.sourceURL?.split('/').pop()?.split('?')[0]||'',x.sourceFunctionName||x.invoker,x.sourceCharPosition,Math.round(x.duration)])
          .sort((a,b)=>b[3]-a[3]).slice(0,4);
        r.frames.push([ms(e.startTime),Math.round(e.duration),scripts]);
      }
    }).observe({type:'long-animation-frame'});
  }
  // Measure input handling apart from the deliberate 350 ms exit transition.
  document.addEventListener('click',e=>{
    if(!e.target.closest('.matchres .cb-x'))return;
    r.input=ms(e.timeStamp);
    r.click=ms(performance.now());
    const box=e.target.closest('.matchres');
    const observer=new MutationObserver(()=>{
      if(box.classList.contains('out')){
        r.out=ms(performance.now());observer.disconnect();
        requestAnimationFrame(()=>{r.frame=ms(performance.now());});
      }
    });
    observer.observe(box,{attributes:true,attributeFilter:['class']});
    const gone=new MutationObserver(()=>{
      if(!box.isConnected){r.removed=ms(performance.now());gone.disconnect();}
    });
    gone.observe(box.parentNode,{childList:true});
  },true);
}
async function run({context,url,ctl},n){
  const {list,before,after,running,end}=makeCareer(n);
  const ctx=await context({viewport:{width:1920,height:1080}});
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(22000);
  try{
    await setup(p,skin);
    await p.addInitScript(()=>{
      localStorage.setItem('yagobi.welcome','done');
      for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');
    });
    ctl({mode:'idle',date,patch:before});
    await p.goto(url);await ready(p,skin);
    await p.evaluate(async list=>{
      const y=YG,d=y.data(),s=y.mcStore(d);
      s.list=list;
      y.saveJson(y.careerKey(d,'matches'),s);
      y.saveJson(y.careerKey(d,'lgbook'),{S:d.careerSeasons.map(x=>({s:x.season,club:x.club,div:x.competition}))});
      await y.records.flush();
    },list);
    await p.reload();await ready(p,skin);
    assert.equal(await p.evaluate(()=>YG.mcStore(YG.data()).list.length),n*40-1);
    ctl({mode:'live',date,patch:before,match:running});
    await p.waitForFunction(()=>YG.data()?.liveMatch?.match?.time==='89:00');
    await p.evaluate(()=>YG.navGo('game'));
    await p.waitForFunction(()=>YG.state.view==='game'&&YG.ybx_?.C()?.snap?.us===5);
    await p.waitForTimeout(1200);
    await p.evaluate(monitor);
    ctl({mode:'live',date,bump:1,patch:before,match:end});
    await p.waitForFunction(()=>YG.data()?.liveMatch?.match?.done);
    await p.evaluate(()=>{finish11.whistle=Math.round(performance.now()-finish11.t0);});
    // Publish the report and season change together while the app saves.
    // The idle version must exceed the mock's last live version.
    ctl({mode:'idle',date,bump:2100000000,patch:after,match:{live:false}});
    await p.waitForFunction(()=>YG.data()?.recent?.[0]?.gf===5&&YG.data()?.seasonComplete);
    const box=p.locator('.matchres:not(.out)').first();
    await box.waitFor({state:'visible'});
    assert.match(await box.getAttribute('data-lab'),/5-2$/);
    await p.evaluate(()=>{finish11.request=Math.round(performance.now()-finish11.t0);});
    await box.locator('.fe > .cb-x').first().click();
    await p.waitForFunction(()=>finish11.removed!=null&&finish11.frame!=null);
    await p.waitForFunction(ms=>performance.now()-finish11.t0>=ms&&performance.now()-finish11.t0>=finish11.removed+1000,watchMs);
    const record=await p.evaluate(async date=>{
      const y=YG,d=y.data();await y.records.flush();
      const s=JSON.parse(await y.records.read(y.careerKey(d,'matches'),true)||'{}');
      return (s.list||[]).filter(x=>x.date===date).map(x=>[+x.hs,+x.as]);
    },date);
    await p.waitForTimeout(250);
    const r=await p.evaluate(()=>({...finish11,elapsed:Math.round(performance.now()-finish11.t0)}));
    const result={years:n,stored:record,measuredMs:r.elapsed,whistleSeenMs:r.whistle,shownMs:r.request,clickToOutMs:r.out-r.click,eventToOutMs:r.out-r.input,
      requestToOutMs:r.out-r.request,clickToFrameMs:r.frame-r.click,clickToRemovalMs:r.removed-r.click,
      tasks:r.tasks,over200:r.tasks.filter(t=>t[1]>200),frames:r.frames};
    console.log('FINISH',JSON.stringify(result));
    assert.deepEqual(record,[[5,2]]);
    assert(Number.isFinite(r.out)&&r.click<=r.out&&r.out<=r.removed);
    assert.deepEqual(errors,[]);
  }catch(e){
    console.error('finish failed',n,errors,await p.evaluate(()=>({
      d:window.YG?.data?.()?.gameDate,view:window.YG?.state?.view,
      popups:[...document.querySelectorAll('.celebrate,.pmsum,#pm-pill')].map(x=>x.className),
      detail:window.finish11
    })).catch(()=>null));
    throw e;
  }finally{await ctx.close();}
}
withCase(live,async session=>{
  for(const n of years)await run(session,n);
},{timeout:160000}).catch(e=>{console.error(e);process.exitCode=1;});
