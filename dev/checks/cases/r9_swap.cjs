'use strict';
// Two browser pages inside one throwaway profile. The bridge has
// the six existing hot spots. No command is relayed to the operating system.
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase,fixture,comp,opp}=require('./r2_mock.cjs');
const live=path.resolve(process.argv[2]),d=fixture(),date=d.gameDate;
d.squad[9].goals=15;
withCase(live,async({context,ctl,url})=>{
 const ctx=await context(),files=new Map(),errors=[];
 require('./r6_lean.cjs')(live,files);
 for(const f of ['mod-minilean.js','mod-ovlean.js'])await ctx.route(url+'/'+f+'*',r=>r.fulfill({contentType:'text/javascript',body:files.get(f)}));
 await ctx.addInitScript(()=>{
  window.chrome=window.chrome||{};chrome.webview={postMessage(){},addEventListener(){}};
  window.__ovHot=2;
  if(!localStorage.getItem('yagobi.overlay')){
   localStorage.setItem('yagobi.pop.whatsnew','off');
   localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,chat:true}));
   localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true,play:true,cast:true,live:true}));
  }
 });
 const step=n=>ctl({mode:'live',opp,comp,date,start:n+(n>45?12:0),speed:1e8,t0:Date.now()/1000,bump:n,period:n===45?'HalfTime':n>45?'SecondHalf':'FirstHalf'});
 async function open(ov){
  const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(16000);
  await p.setViewportSize({width:ov?460:1400,height:830});
  await p.goto(url+(ov?'/?overlay=1':'/'));
  await p.waitForFunction(()=>window.YG?.ybx_?.C()?.snap?.min>0);
  return p;
 }
 const leader=p=>p.waitForFunction(()=>YG.ybx_.lead()&&!YG.ybx_.C().syncAt&&YG.fcJoin);
 async function close(p){await p.goto(url+'/api/version');await p.close();}
 step(1);
 const main=await open(false);await leader(main);
 const ov=await open(true);
 await ov.waitForSelector('.ovf-say [data-ovsay]');
 step(12);
 await ov.waitForSelector('.ovf-say [data-ovsay="mash"]');
 // Deliberately leave before the 360ms batch, using the real DOM handler.
 await ov.evaluate(()=>{
  const b=document.querySelector('.ovf-say [data-ovsay="mash"]');
  for(let i=0;i<21;i++)b.click();
 });
 await close(ov);
 await main.waitForFunction(()=>YG.fcJoin._store(YG.ybx_.C()).best===21);
 console.log('21 presses before overlay pagehide');
 const other=await open(true);
 await other.waitForFunction(()=>!!YG.fcJoin);
 await main.evaluate(()=>YG.mods.fanchat._stop());
 await leader(other);
 assert.equal(await other.evaluate(()=>YG.fcJoin._store(YG.ybx_.C()).best),21);
 // The chat shows 32' when the match clock reads 31:00.
 const minute=n=>other.waitForFunction(n=>YG.ybx_.C().snap?.min===n+1,n).catch(async e=>{
  console.error(n,await other.evaluate(()=>{const c=YG.ybx_.C();return [c.snap?.min,c.snap?.per,c.seen?.half,c.over,c.syncAt,YG.ybx_.lead(),YG.state.fails];}));
  throw e;
 });
 step(31);
 await minute(31);
 step(44);
 await minute(44);
 step(45);
 await minute(45);
 // The overlay steps aside during team talk. Let the real row confirm
 // visibility when play returns, without injecting a synthetic seen event.
 await other.waitForFunction(()=>YG.fcJoin._day(YG.ybx_.C()).cur?.m==='quiz',null,{timeout:55000});
 const reserved=await other.evaluate(()=>{const c=YG.ybx_.C(),q=YG.fcJoin._day(c).cur;return [q.d.key,q.d.wait,c.prev.askN];});
 console.log('half-time',reserved);
 step(46);await minute(46);
 await other.waitForSelector('.ovf-say [data-ovsay^="j:z:"]');
 await other.waitForFunction(()=>!!YG.fcJoin._day(YG.ybx_.C()).cur?.v,null,{timeout:55000}).catch(async e=>{
  console.error(await other.evaluate(()=>{
   const c=YG.ybx_.C(),d=YG.fcJoin._day(c);
   return [c.snap?.min,c.snap?.per,c.seen?.half,c.syncAt,c.bigTo-Date.now(),c.hush-Date.now(),YG.ybx_.lead(),c.prev.askN,c.prev.askAt-Date.now(),d.cur?.m,d.quiz,YG.fcJoin._quiz(c).length,c.rep,c.spW,c.so,c.over,document.hidden,document.querySelector('.ovf-say')?.innerText,c.msgs.filter(m=>m.px?.open).map(m=>m.px?.c),localStorage.getItem('yagobi.ovplay')];
  }));throw e;
 });
 const saved=async p=>p.evaluate(()=>{
  const c=YG.ybx_.C(),o=YG.fcJoin._store(c),q=o.room.cur;
  return [o.best,q?.d?.key,q?.until,q?.v,q?.right,o.qw+o.ql,c.prev.askN];
 });
 const pending=await saved(other);assert.equal(pending[1],reserved[0]);assert.equal(pending[6],reserved[2]);assert(pending[3]);assert.equal(pending[5],0);
 await main.evaluate(()=>YG.mods.fanchat._start());await main.waitForFunction(()=>!YG.ybx_.lead()||YG.ybx_.C().prev.askN>0);await leader(main);
 await main.waitForFunction(()=>YG.fcJoin._day(YG.ybx_.C()).cur?.v);
 assert.deepEqual(await saved(main),pending);
 const answer=pending[3].indexOf(Math.max(...pending[3]))===pending[4]?(pending[4]+1)%3:pending[4];
 const choice=other.locator('.ovf-say [data-ovsay^="j:z:'+answer+':"]');
 await choice.evaluate(b=>{b.click();b.click();});
 await main.waitForFunction(()=>{const o=YG.fcJoin._store(YG.ybx_.C());return o.qw+o.ql===1;});
 await close(main);
 await leader(other);
 const stored=await saved(other);
 assert.equal(stored[0],21);assert.equal(stored[5],1);assert.equal(stored[6],pending[6]);
 await close(other);
 const reopened=await open(false);await leader(reopened);
 const end=await saved(reopened);assert.equal(end[0],21);assert.equal(end[5],1);
 await close(reopened);await ctx.close();assert.deepEqual(errors,[]);
 console.log('PASS handoff during quiz, duplicate answer, close and reopen',end);
},{data:d,timeout:140000}).catch(e=>{console.error(e);process.exitCode=1;});
