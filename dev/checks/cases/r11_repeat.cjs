'use strict';
// node dev/checks/cases/r11_repeat.cjs <edition/live> [games=5] [before]
// Same page, same career. Count listeners on long-lived targets separately
// from transient popup nodes. Observe the closed map without retaining it.
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase,fixture,club,opp,comp}=require('./r2_mock.cjs');
const live=path.resolve(process.argv[2]),games=+(process.argv[3]||5),before=process.argv[4]==='before';
withCase(live,async({url,context,ctl})=>{
 const ctx=await context(),p=await ctx.newPage(),cdp=await ctx.newCDPSession(p),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
 await p.addInitScript(()=>{
  window.chrome=window.chrome||{};chrome.webview={postMessage(){},addEventListener(){}};
  localStorage.setItem('yagobi.welcome','done');
  for(const k of ['bigmatch','whatsnew','program','ftpop','htpop'])localStorage.setItem('yagobi.pop.'+k,'off');
  for(const k of ['space','gclip'])localStorage.setItem('yagobi.pop.'+k,'on');
  localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true,play:true,live:true}));
 });
 const gc=async()=>{await p.waitForTimeout(100);await cdp.send('HeapProfiler.collectGarbage');};
 async function count(expression){
  const {result}=await cdp.send('Runtime.evaluate',{expression,objectGroup:'count11'});
  const {listeners}=await cdp.send('DOMDebugger.getEventListeners',{objectId:result.objectId,depth:1});
  const loc=listeners.map(e=>e.type+':'+e.scriptId+':'+e.lineNumber);
  await cdp.send('Runtime.releaseObjectGroup',{objectGroup:'count11'});
  return loc;
 }
 try{
  let bump=0,last=[],stats=[];
  for(let g=0;g<games;g++){
   const date=new Date(Date.UTC(2027,9,20+g*5)).toISOString().slice(0,10),id=[date,club,opp].join('|');
   const play=n=>ctl({date,comp,opp,mode:'live',bump:++bump,t0:Date.now()/1000,speed:1e8,
    start:n+(n>45?12:0),period:n===93?'FullTime':n>45?'SecondHalf':'FirstHalf',whistle:n===93});
   play(0);
   if(!g)await p.goto(url+'/');
   await p.waitForFunction(id=>window.YG?.ybx_?.C()?.id===id&&YG.ybx_.lead()&&YG.ybx_.C().prev&&!YG.ybx_.C().syncAt,id);
   await p.waitForTimeout(2100);
   for(const n of [12,71,93]){
    play(n);await p.waitForFunction(n=>n===93?YG.ybx_.C().over:YG.ybx_.C().snap?.min===n+1,n);
   }
   ctl({date,opp,comp,mode:'idle',res:[2,1],bump:++bump});
   await p.waitForFunction(date=>YG.data()?.lastMatch?.date===date&&YG.data()?.lastMatch?.done,date);
   await p.waitForTimeout(2700);
   await p.evaluate(async()=>{
    const y=YG,d=y.data(),el=document.createElement('section');
    if(!y.mods.space)await new Promise(ok=>y.loadMod('space',ok));
    if(!y.popOn('space')||!y.popOn('gclip'))throw Error('map disabled');
    const r=d.lastMatch;
    document.body.appendChild(el);await y.mods.space.mount(d,r,el,'match');
    window.panel11=new WeakRef(el);el.remove();
   });
   await p.waitForTimeout(900);await gc();await gc();
   const w=await count('window'),d=await count('document'),ls=w.concat(d);
   const kept=await p.evaluate(()=>!!panel11.deref());
   const {nodes,jsEventListeners}=await cdp.send('Memory.getDOMCounters');
   const {usedSize}=await cdp.send('Runtime.getHeapUsage');
   const extra=g?ls.filter(x=>!last.includes(x)):[];
   console.log('REPEAT',JSON.stringify({g:g+1,w:w.length,d:d.length,nodes,jsEventListeners,usedSize,kept,extra}));
   stats.push({kept,total:ls.length});last=ls;
  }
  assert.deepEqual(errors,[]);
  if(!before)assert(!stats.at(-1).kept);
 }finally{await ctx.close();}
},{data:fixture(),timeout:45000*games+30000}).catch(e=>{console.error(e);process.exitCode=1;});
