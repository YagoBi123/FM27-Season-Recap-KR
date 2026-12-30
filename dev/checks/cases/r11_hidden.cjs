'use strict';
// node dev/checks/cases/r11_hidden.cjs <edition/live>
// Send the same cover notification as the host, then independently exercise
// the visibility path. The overlay and main page share one synthetic career.
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase,fixture,club,opp,comp}=require('./r2_mock.cjs');
const live=path.resolve(process.argv[2]),data=fixture(),date=data.gameDate,id=[date,club,opp].join('|');
// A transient missing date must not erase a pending report.
{
 let run,N=0,off=false;
 const m={date,home:club,away:opp,live:true,period:'SecondHalf'};
 const YG={state:{data:{liveMatch:{match:m}}},mods:{halftime:{ftOpen(){N++;}}}};
 require('node:vm').runInNewContext(require('fs').readFileSync(path.join(live,'mod-steady.js'),'utf8'),
  {window:{YG},setInterval:f=>{run=f;return 1;},document:{addEventListener(){}},localStorage:{getItem:()=>off?'off':null}});
 run();m.date='';run();Object.assign(m,{date,done:true,period:'FullTime'});run();run();assert.equal(N,1);
 m.done=false;m.period='SecondHalf';run();m.period='FullTime';off=true;run();off=false;run();assert.equal(N,1);
 m.period='SecondHalf';run();m.period='FullTime';run();assert.equal(N,2);
}
withCase(live,async({context,url,ctl})=>{
 const ctx=await context(),errors=[];
 await ctx.addInitScript(()=>{
  window.chrome=window.chrome||{};chrome.webview={postMessage(){},addEventListener(){}};window.__ovHot=3;
  if(!localStorage.getItem('yagobi.overlay')){
   localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,chat:true}));
   localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true,mission:true,play:true,coin:true,don:true}));
   localStorage.setItem('yagobi.pop.whatsnew','off');
   localStorage.setItem('yagobi.welcome','done');
   localStorage.setItem('yagobi.shopmode','save');
  }
 });
 const open=async ov=>{
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
  await p.setViewportSize({width:ov?460:1600,height:900});await p.goto(url+(ov?'/?overlay=1':'/'));
  await p.waitForFunction(()=>window.YG?.state?.data?.club);return p;
 };
 const step=n=>ctl({mode:'live',opp,comp,date,start:n+(n>45?12:0),t0:Date.now()/1000,speed:1e8,
  whistle:n===93,more:true,bump:n+1,period:n===93?'FullTime':n===45?'HalfTime':n>45?'SecondHalf':'FirstHalf'});
 try{
  step(0);const p=await open(false);
  const advance=async n=>{step(n);await p.waitForFunction(n=>n===93?YG.ybx_.C().over:YG.ybx_.C().snap?.min===n+1,n);};
  await p.waitForFunction(()=>YG.ybx_?.C()?.prev&&YG.ybx_.lead()&&!YG.ybx_.C().syncAt&&YG.mods.rooms?.ROOMS?.length);
  await p.evaluate(()=>{if(YG.state.view!=='game')document.querySelector('#v6rooms [data-v6room=match]')?.click();});
  await p.waitForFunction(()=>{
   if(document.querySelector('#view-game [data-fc]')?.offsetHeight)return true;
   const b=document.querySelector('#view-game [data-lcol2=chat]');if(b?.offsetHeight&&!b.classList.contains('on'))b.click();
   return false;
  });
  const ov=await open(true);await ov.waitForSelector('#ovFan .ov-fan');
  await p.evaluate(()=>{
   window.visibility11=on=>{
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>on});
    document.dispatchEvent(new Event('visibilitychange'));
   };
   window.foot11=()=>document.querySelector('#view-game [data-fc] .fc-ft span:nth-child(2)')?.textContent;
  });
  for(const [n,kind] of [[12,'cover'],[31,'minimize'],[71,'both']]){
   if(n===71){
    // Let the cover transition and the normal 700ms shift guard settle before choosing.
    await p.waitForTimeout(1200);
    await p.locator('#view-game [data-efseg="last"]').first().click();
    await p.waitForSelector('#view-game [data-efseg="last"][aria-pressed="true"]');
    await p.evaluate(()=>{
     const seg=YG.mods.efseg,desk=seg.segmentDesk;
     seg.segmentDesk=function(...args){
      const result=desk.apply(this,args);
      if(result?.hi===72&&result.lo===62&&result.chips)window.segSample11=true;
      return result;
     };
    });
   }
   const start=await p.evaluate(k=>{
    if(k!=='minimize')yCovered(true);if(k!=='cover')visibility11(true);
    return {footer:foot11(),at:Date.now(),total:YG.ybx_.C().total};
   },kind);
   assert(start.footer);
   if(n===71)await advance(61);
   await advance(n);
   await p.waitForFunction(n=>{
    const m=YG.data().liveMatch.match,k=YG.state.mcMenKeep;
    return parseInt(k?.t)===n&&k.h?.[4]?.rating===m.hMen[4].rating&&k.h?.[10]?.goals===m.hMen[10].goals;
   },n);
   await p.waitForFunction(v=>{
    const c=YG.ybx_.C(),s=YG.loadJson('yagobi.fcstate'),f=YG.loadJson('yagobi.fcfeed');
    return YG.ybx_.lead()&&c.total>v.total&&s?.at>v.at&&s.msgs?.length&&s.msgs.length<=60&&f?.at>v.at&&YG.state.dirty.game;
   },start);
   await ov.waitForFunction(t=>YG.state.fcF?.at>t,start.at);
   const r=await p.evaluate(k=>{
    if(k!=='minimize')yCovered(false);
    const held=k==='both'?foot11():null;
    if(k!=='cover')visibility11(false);
    const c=YG.ybx_.C();
    return {held,now:foot11(),expected:'💬 '+c.total,dirty:YG.state.dirty?.game,lead:YG.ybx_.lead(),count:c.msgs.length};
   },kind);
   if(n===71){
    const span=await p.locator('#view-game [data-efseg="last"][aria-pressed="true"]').first()
      .evaluate(el=>el.closest('.ef-seg').parentElement.textContent);
    assert(await p.evaluate(()=>YG.state.mcMenKeep.h.some(v=>v.on===62)),'substitution retained');
    assert(await p.evaluate(()=>window.segSample11),'player readings from ten minutes ago');
    assert(span.includes('62–72분'),span);
   }
   console.log(kind,r);if(kind==='both')assert.equal(r.held,start.footer);
   assert(r.lead&&!r.dirty&&r.count<=120);assert.equal(r.now,r.expected);assert.notEqual(r.now,start.footer);
  }
  await p.evaluate(()=>yCovered(true));await advance(89);await advance(93);
  ctl({mode:'idle',date,opp,comp,bump:200,res:[2,1]});
  await p.waitForFunction(id=>YG.ybx_.shop()?.last?.id===id,id);
  const verify=()=>p.evaluate(async id=>{
   const y=YG;await y.records.flush();
   const fc=JSON.parse(await y.records.read('yagobi.fanclub.'+y.data().career,true)||'{}');
   return [!!fc.paid?.[id],fc.shop?.log?.length,fc.shop?.earned];
  },id);
  const first=await verify();assert(first[0]&&first[1]===1&&first[2]>0,JSON.stringify(first));
  await p.evaluate(()=>{yCovered(false);yCovered(false);});
  await p.waitForTimeout(1100);assert.deepEqual(await verify(),first);assert.deepEqual(errors,[]);
  console.log('OK payout while covered, unchanged on return',first);
 }finally{await ctx.close();}
},{data,timeout:140000}).catch(e=>{console.error(e);process.exitCode=1;});
