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
   localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true,play:false,emo:false,cast:true,live:true}));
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
 step(2);
 const main=await open(false),ov=await open(true);
 await main.waitForFunction(()=>YG.fcLive&&YG.fcLines&&YG.fcPhase&&YG.talk2&&YG.mods.talk3);
 for(const p of [main,ov])assert.deepEqual(await p.evaluate(()=>Object.keys(YG).filter(k=>/^fc(?:Play|Join|Emo)$/.test(k))),[]);
 assert.equal(await ov.evaluate(()=>!!YG.mods.chatsay),false);
 async function toggle(p,yes){
  await p.evaluate(yes=>{
   const b=document.createElement('button');b.dataset.fcset='play';b.dataset.fcval=String(yes);
   document.body.append(b);b.click();b.remove();
  },yes);
  await ov.waitForSelector('.ovf-say [data-ovsay]',{state:yes?'visible':'hidden'});
 }
 await toggle(main,true);
 await main.waitForFunction(()=>YG.fcJoin&&YG.fcPlay);
 await toggle(main,false);
 await toggle(main,true);
 await ctx.close();assert.deepEqual(errors,[]);
 console.log('PASS off, opt in after other books, hide and re-enable in overlay');
},{data:d,timeout:68000}).catch(e=>{console.error(e);process.exitCode=1;});
