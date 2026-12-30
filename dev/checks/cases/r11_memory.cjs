'use strict';
// node r11_memory.cjs <AI live> <7101 live or -> [repetitions=3] [label] [smoke]
// AI code plus just the differing files of the release supplied for comparison.
// Wall-clock storage windows. Smoke mode only checks the harness and is never used in the tables.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {withCase,fixture,opp,comp}=require('./r2_mock.cjs');
const live=path.resolve(process.argv[2]),old=process.argv[3]!=='-'&&process.argv[3],runs=+(process.argv[4]||3);
const label=process.argv[5]||(old?'7101':'current'),smoke=process.argv[6]==='smoke',data=fixture(),date=data.gameDate;
const map=new Map(),absent=new Set(),artifacts=['mod-ovlean.js','mod-minilean.js','v6-ovlean.css'];
if(old){
 const dir=path.resolve(old);
 for(const file of fs.readdirSync(dir))if(/\.(?:html|js|css)$/.test(file))map.set(file,fs.readFileSync(path.join(dir,file),'utf8'));
 for(const k of ['chatfx','decide','fcemo','fcmission','help','seasonask','seasondecide','seasonreel','space','spacemap'])
  if(!map.has('mod-'+k+'.js'))absent.add('mod-'+k+'.js');
 assert(map.has('app.js')&&map.has('mod-fanchat.js'));
}
// Exclude absent modules also from the generator's reference scan.
const list=fs.readdirSync;
try{
 fs.readdirSync=function(d,...args){
  const files=list.call(this,d,...args);
  return d===live?files.filter(x=>!absent.has(x)):files;
 };
 require('./r6_lean.cjs')(live,map);
}finally{fs.readdirSync=list;}
for(const k of artifacts)assert(map.has(k));
function meter(seed){
 Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 window.chrome=window.chrome||{};chrome.webview={postMessage(){},addEventListener(){}};window.__ovHot=3;
 if(!localStorage.getItem('yagobi.overlay')){
  localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,chat:true}));
  localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true,play:true,cast:true,live:true,don:true,mission:true,emo:true}));
  for(const k of ['whatsnew','bigmatch','program'])localStorage.setItem('yagobi.pop.'+k,'off');
  localStorage.setItem('yagobi.welcome','done');
 }
 // Small fixed rings, keyed by integer seconds. Count returned/stored UTF-16 code units, not keys.
 const P=Storage.prototype,g=P.getItem,s=P.setItem,ls=localStorage,keys=['yagobi.fanchat','yagobi.overlay','yagobi.fcfeed','yagobi.fcstate','other'];
 const ring=new Float64Array(62*20),stamp=new Float64Array(62).fill(-1),now=()=>Math.floor(performance.now()/1000);
 function record(k,v,i){
  const t=now(),slot=t%62,base=slot*20;
  if(stamp[slot]!==t){stamp[slot]=t;ring.fill(0,base,base+20);}
  const j=keys.indexOf(k),a=base+(j<0?4:j)*4+i;
  ring[a]++;ring[a+1]+=v==null?0:String(v).length;
 }
 P.getItem=function(k){const v=g.apply(this,arguments);if(this===ls)record(k,v,0);return v;};
 P.setItem=function(k,v){const r=s.apply(this,arguments);if(this===ls)record(k,v,2);return r;};
 let paints=0;
 window.meter11={
  watch(){const el=document.querySelector('#view-game');if(el)new MutationObserver(a=>paints+=a.length).observe(el,{subtree:true,childList:true});},
  hide(on){
   Object.defineProperties(document,{hidden:{configurable:true,get:()=>on},visibilityState:{configurable:true,get:()=>on?'hidden':'visible'}});
   document.dispatchEvent(new Event('visibilitychange'));
  },
  read(){
   const t=now(),total=[0,0,0,0],per=keys.map(()=>[0,0,0,0]);
   stamp.forEach((v,b)=>{if(v<0||t-v<1||t-v>60)return;
    for(let j=0;j<20;j++){const n=ring[b*20+j];total[j%4]+=n;per[j>>2][j%4]+=n;}
   });
   const C=window.YG?.ybx_?.C?.(),m=YG.state?.data?.liveMatch?.match;
   const result={t,total,per,paints,chat:C?.msgs?.length||0,lead:!!YG.ybx_?.lead?.(),score:C?.snap?[C.snap.us,C.snap.ts]:null,
    over:!!C?.over,done:!!m?.done,view:YG.state.view,hidden:document.hidden,n:document.getElementsByTagName('*').length,ov:!!document.querySelector('#ovFan .ov-fan')};
   paints=0;return result;
  }
 };
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function snapshot(p,cdp){
 const r=await p.evaluate(()=>meter11.read());
 await cdp.send('HeapProfiler.collectGarbage');
 const {usedSize}=await cdp.send('Runtime.getHeapUsage');
 const {nodes,jsEventListeners,documents}=await cdp.send('Memory.getDOMCounters');
 if(!smoke)assert(r.t>=60);
 return {...r,usedSize,nodes,jsEventListeners,documents};
}
const results=[];
withCase(live,async({context,url,ctl})=>{
 for(let trial=1;trial<=runs;trial++){
  const ctx=await context(),errors=[];
  await ctx.route(u=>u.origin===url&&(map.has(u.pathname.slice(1)||'index.html')||absent.has(u.pathname.slice(1))),r=>{
   const k=new URL(r.request().url()).pathname.slice(1)||'index.html';
   return absent.has(k)?r.fulfill({status:404}):r.fulfill({body:map.get(k),contentType:k.endsWith('.js')?'text/javascript':k.endsWith('.css')?'text/css':'text/html'});
  });
  await ctx.addInitScript(meter,1024+trial);
  const pages=[],sessions=[];
  const step=n=>ctl({mode:'live',comp,opp,date,more:true,start:n+(n>45?12:0),speed:1e8,t0:Date.now()/1000,bump:n+1,
   whistle:n===93,period:n===93?'FullTime':n===45?'HalfTime':n>45?'SecondHalf':'FirstHalf'});
  const open=async ov=>{
   const p=await ctx.newPage();p.setDefaultTimeout(20000);
   p.on('pageerror',e=>errors.push(e.message));await p.setViewportSize(ov?{width:460,height:840}:{width:1600,height:1000});
   const cdp=await ctx.newCDPSession(p);pages.push(p);sessions.push(cdp);
   await p.goto(url+(ov?'/?overlay=1':'/'));
   await p.waitForFunction(()=>window.YG?.state?.data?.club);
   return p;
  };
  const take=async at=>{
   for(const [i,p] of pages.entries()){
    const row={trial,at,page:i?'overlay':'main',...await snapshot(p,sessions[i])};
    results.push(row);console.log('SNAP',JSON.stringify(row));
   }
  };
  try{
   step(0);const main=await open(false);
   await main.waitForFunction(()=>YG.ybx_?.C()?.prev&&YG.ybx_.lead()&&!YG.ybx_.C().syncAt);
   await main.waitForFunction(()=>YG.mods.rooms?.ROOMS?.length);
   await main.evaluate(()=>{if(YG.state.view!=='game')document.querySelector('#v6rooms [data-v6room=match]')?.click();});
   await main.waitForFunction(()=>{
    const q=s=>document.querySelector(s);
    if(q('#view-game [data-fc]')?.offsetHeight)return true;
    const b=q('#view-game [data-lcol2=chat]');if(b?.offsetHeight&&!b.classList.contains('on'))b.click();
    return false;
   });
   const panel=await open(true);
   await panel.waitForFunction(()=>!!document.querySelector('#ovFan .ov-fan'));
   assert.notEqual((await sessions[0].send('Runtime.getIsolateId')).id,(await sessions[1].send('Runtime.getIsolateId')).id,'shared renderer');
   await main.evaluate(()=>{meter11.watch();meter11.hide(true);});
   await sleep(smoke?900:61000);
   await take(0);
   const start=Date.now();
   for(let n=1;n<=93;n++){
    if(smoke&&![12,15,31,45,60,71,90,93].includes(n))continue;
    if(!smoke)await sleep(Math.max(0,start+n*1050-Date.now()));
    step(n);
    if([12,15,31,45,60,71,90,93].includes(n)){
     await main.waitForFunction(n=>YG.ybx_.C()?.snap?.min>=n+1||n===93&&YG.ybx_.C()?.over,n);
     await panel.waitForFunction(n=>parseInt(YG.state.data?.liveMatch?.match?.time,10)>=n,n);
    }
    if([15,45,60,90].includes(n))await take(n);
   }
   await main.waitForFunction(()=>YG.ybx_.C()?.over);
   assert.deepEqual(await main.evaluate(()=>{const c=YG.ybx_.C();return [c.snap.us,c.snap.ts];}),[2,1]);
   const end=Date.now();
   ctl({mode:'idle',date,opp,comp,bump:200,res:[2,1]});
   await sleep(smoke?2400:Math.max(0,end+120000-Date.now()));
   await take('FT+2');
   await main.evaluate(()=>meter11.hide(false));
   await main.waitForFunction(()=>!document.hidden&&!YG.state.data.liveMatch.match.live);
   assert.deepEqual(errors,[]);
  }catch(e){
   for(const p of pages)console.error('STATE',await p.evaluate(()=>[YG.state.view,YG.data()?.liveMatch?.match?.time,YG.ybx_?.C()?.snap?.min,
    !!document.querySelector('#view-game [data-fc]'),document.querySelector('#ovFan')?.innerText?.slice(0,45),document.querySelector('.view.on')?.innerText?.slice(0,80)]).catch(()=>null));
   throw e;
  }finally{await ctx.close();}
 }
 for(const at of [0,15,45,60,90,'FT+2'])for(const page of ['main','overlay']){
  const set=results.filter(x=>x.at===at&&x.page===page);
  const cells=['usedSize','nodes','jsEventListeners',0,1,2,3].map(k=>{
   const a=set.map(x=>typeof k==='number'?x.total[k]:x[k]).sort((a,b)=>a-b);
   return [a[Math.floor(a.length/2)],a[0],a.at(-1)];
  });
  console.log('SUMMARY',JSON.stringify({label,page,at,cells}));
 }
 console.log('OK',label,results.length,smoke?'smoke':'measured');
},{data,timeout:Math.max(180000,430000*runs)}).catch(e=>{console.error(e);process.exitCode=1;});
