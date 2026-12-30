'use strict';
// node dev/checks/cases/r11_four.cjs <live> [label] [smoke|profile|natural]
// Four games without reloading either window. Optional YG_BASE11 is a JSON
// map of relative script names to earlier files, served in memory only.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {withCase,club,opp,comp}=require('./r2_mock.cjs'),{data}=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]),label=process.argv[3]||'current',mode=process.argv[4];
const quick=mode==='smoke'||mode==='profile',probe=mode==='profile',sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
const d=data('mid'),map=new Map();
for(const [key,f] of Object.entries(JSON.parse(process.env.YG_BASE11||'{}')))map.set(key,fs.readFileSync(f,'utf8'));
require('./r6_lean.cjs')(live,map);
const mem=String.raw`
import ctypes as c,sys,json
from ctypes import wintypes as w
k=c.WinDLL('kernel32',use_last_error=True)
k.SetErrorMode(0x8003)
k.OpenProcess.restype=w.HANDLE
k.OpenProcess.argtypes=[w.DWORD,w.BOOL,w.DWORD]
k.CloseHandle.argtypes=[w.HANDLE]
class Counters(c.Structure):
 _fields_=[('cb',w.DWORD),('faults',w.DWORD)]+[(n,c.c_size_t)for n in 'peak ws qp q qnp qn page pp private'.split()]
pm=c.WinDLL('psapi').GetProcessMemoryInfo
pm.argtypes=[w.HANDLE,c.POINTER(Counters),w.DWORD]
h=k.OpenProcess(0x410,False,int(sys.argv[1]))
if not h:raise c.WinError(c.get_last_error())
try:
 a=Counters();a.cb=c.sizeof(a)
 if not pm(h,c.byref(a),a.cb):raise c.WinError(c.get_last_error())
 print(json.dumps([a.private,a.ws]))
finally:k.CloseHandle(h)
`;
const sample=pid=>JSON.parse(cp.execFileSync(process.env.YG_PYTHON||'python',['-B','-c',mem,String(pid)],{windowsHide:true,timeout:5000,encoding:'utf8'}));
async function renderer(ctx,p){
 const session=await ctx.browser().newBrowserCDPSession();
 try{
  const key='sample-main-window-11';
  let pid=0;
  session.on('Tracing.dataCollected',({value})=>{for(const e of value)if(e.name===key)pid=e.pid;});
  await session.send('Tracing.start',{categories:'blink.user_timing',transferMode:'ReportEvents'});
  await p.evaluate(k=>performance.mark(k),key);
  const done=new Promise(ok=>session.once('Tracing.tracingComplete',ok));
  await session.send('Tracing.end');await done;
  const {processInfo}=await session.send('SystemInfo.getProcessInfo');
  assert(pid&&processInfo.some(x=>x.type==='renderer'&&x.id===pid),'no renderer for main');
  return pid;
 }finally{await session.detach();}
}
function init(){
 let seed=8712;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 window.chrome=window.chrome||{};chrome.webview={postMessage(){},addEventListener(){}};window.__ovHot=3;
 if(localStorage.getItem('yagobi.overlay'))return;
 localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,chat:true}));
 localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true,mission:true,coin:true,live:true,emo:true,play:true}));
 for(const k of ['whatsnew','program','bigmatch','ftpop'])localStorage.setItem('yagobi.pop.'+k,'off');
 localStorage.setItem('yagobi.welcome','done');
}
function meter(){
 const stat={};
 const inc=(k,n)=>{if(!(n>=800))return;const v=stat[k]||=[0,0,0];v[0]++;v[1]+=n;v[2]=Math.max(v[2],n);};
 const parse=JSON.parse,stringify=JSON.stringify;
 JSON.parse=function(s,...a){inc('parse',s?.length);return parse(s,...a);};
 JSON.stringify=function(...a){const s=stringify(...a);inc('stringify',s?.length);return s;};
 const at=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
 Object.defineProperty(Element.prototype,'innerHTML',{...at,set(v){
  inc('html:'+this.tagName+'.'+(this.id||String(this.className).split(' ')[0]).slice(0,20),v?.length);return at.set.call(this,v);
 }});
 const st=Storage.prototype,g=st.getItem,w=st.setItem;
 st.getItem=function(k){const v=g.call(this,k);inc('get:'+k.split('.').slice(0,2).join('.'),v?.length);return v;};
 st.setItem=function(k,v){inc('set:'+k.split('.').slice(0,2).join('.'),v?.length);return w.call(this,k,v);};
 window.vol11=()=>Object.entries(stat).sort((a,b)=>b[1][1]-a[1][1]).slice(0,14);
}
function top(profile){
 const m={};function walk(v,anc){
  const f=v.callFrame,desc=(f.functionName||'<fn>')+'@'+(f.url?.split('/').at(-1)||'')+':'+(f.lineNumber+1);
  if(v.selfSize){const k=desc+'←'+anc[0]+'←'+anc[1];m[k]=(m[k]||0)+v.selfSize;}
  for(const c of v.children||[])walk(c,[desc,...anc.slice(0,1)]);
 }
 walk(profile.head,[]);return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,18);
}
withCase(live,async({context,ctl,url})=>{
 const ctx=await context(),errors=[];
 await ctx.route(u=>u.origin===url&&map.has(u.pathname.slice(1)),r=>{
  const f=new URL(r.request().url()).pathname.slice(1);
  return r.fulfill({contentType:f.endsWith('css')?'text/css':'text/javascript',body:map.get(f)});
 });
 await ctx.addInitScript(init);
 const open=async ov=>{
  const p=await ctx.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  await p.setViewportSize(ov?{width:460,height:840}:{width:1600,height:1000});
  await p.goto(url+(ov?'/?overlay=1':'/'));await p.waitForFunction(()=>window.YG?.state?.data?.club);return p;
 };
 let p,o,cdp,pid;
 async function values(){
  const [privateB,workingB]=sample(pid);
  const {usedSize}=await cdp.send('Runtime.getHeapUsage');
  const {nodes,jsEventListeners}=await cdp.send('Memory.getDOMCounters');
  return {privateB,workingB,usedSize,nodes,jsEventListeners};
 }
 try{
  for(let game=1;game<=(quick?1:4);game++){
   const date=new Date(Date.UTC(2027,10,game*6)).toISOString().slice(0,10),id=[date,club,opp].join('|');
   // Keep the server's non-match version stable until the half or fixture changes.
   const stage=n=>ctl({mode:'live',start:n+(n>45?12:0),speed:1e8,t0:Date.now()/1000,date,opp,comp,more:true,
    period:n===93?'FullTime':n===45?'HalfTime':n>45?'SecondHalf':'FirstHalf',whistle:n===93});
   stage(0);
   if(!p){p=await open(false);cdp=await ctx.newCDPSession(p);}
   await p.waitForFunction(id=>YG.ybx_?.C()?.id===id&&YG.ybx_.lead()&&!YG.ybx_.C().syncAt&&YG.ybx_.C().prev,id);
   if(!o){
    await p.waitForFunction(()=>YG.mods.rooms?.ROOMS?.length);
    await p.evaluate(()=>{if(YG.state.view!=='game')document.querySelector('#v6rooms [data-v6room=match]')?.click();});
    await p.waitForFunction(()=>{
     if(document.querySelector('#view-game [data-fc]')?.offsetHeight)return true;
     const b=document.querySelector('#view-game [data-lcol2=chat]');if(b?.offsetHeight&&!b.classList.contains('on'))b.click();return false;
    });
    o=await open(true);await o.waitForSelector('#ovFan .ov-fan');
    const other=await ctx.newCDPSession(o);
    assert.notEqual((await cdp.send('Runtime.getIsolateId')).id,(await other.send('Runtime.getIsolateId')).id);
    pid=await renderer(ctx,p);
    await p.evaluate(()=>{
     Object.defineProperties(document,{hidden:{get:()=>true},visibilityState:{get:()=>'hidden'}});
     document.dispatchEvent(new Event('visibilitychange'));
    });
    if(probe){
     await p.evaluate(meter);await cdp.send('HeapProfiler.startSampling',{samplingInterval:2048,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
    }
   }
   const t=Date.now(),during=[];
   for(let n=1;n<=93;n++){
    if(quick&&(probe?n<25||n>46:!([12,31,45,71,90].includes(n)))&&n!==93)continue;
    if(!quick)await sleep(Math.max(0,t+n*1050-Date.now()));else if(probe)await sleep(900);
    stage(n);
    if([12,31,45,60,71,90,93].includes(n))await p.waitForFunction(n=>n===93?YG.ybx_.C().over:YG.ybx_.C().snap.min>=n+1,n);
    if([15,30,45,60,75,90].includes(n))during.push(await values());
    if(probe&&n===46){
     console.log('VOLUME',JSON.stringify(await p.evaluate(()=>vol11())));
     console.log('ALLOC',JSON.stringify(top((await cdp.send('HeapProfiler.stopSampling')).profile)));
    }
   }
   assert.deepEqual(await p.evaluate(()=>{const c=YG.ybx_.C();return [c.snap.us,c.snap.ts];}),[2,1]);
   ctl({mode:'idle',date,opp,comp,bump:100*game,res:[2,1]});
   await p.waitForFunction(date=>YG.data().lastMatch?.date===date&&YG.data().lastMatch?.done&&!YG.data().liveMatch?.match?.live,date);
   await sleep(quick?2000:120000);
   const pre=await values();
   if(mode==='natural'){console.log('FOUR',JSON.stringify({label,game,during,pre}));continue;}
   // Only after confirmed FT, after the waiting period, with kickoff under test control.
   await p.evaluate(()=>{
    if(!document.hidden||YG.data().liveMatch?.match?.live||!YG.data().lastMatch?.done)throw Error('not idle');
    const t=performance.now();let last=t,max=0;
    function step(){const v=performance.now();max=Math.max(max,v-last);last=v;if(v-t<1500)setTimeout(step,5);}
    window.pause11=()=>max;step();
   });
   await sleep(60);const start=performance.now();
   await cdp.send('HeapProfiler.collectGarbage');const callMs=performance.now()-start;
   await sleep(760);
   const post=await values(),gapMs=await p.evaluate(()=>pause11());
   console.log('FOUR',JSON.stringify({label,game,during,pre,post,callMs,gapMs}));
  }
  assert.deepEqual(errors,[]);
 }catch(e){if(p)console.error('state',await p.evaluate(()=>[YG.state.view,YG.ybx_?.C()?.id,YG.ybx_?.C()?.snap?.min,YG.ybx_?.C()?.over,YG.ybx_?.lead?.()]).catch(()=>null),errors);throw e;}
 finally{await ctx.close();}
},{data:d,timeout:quick?155000:1280000}).catch(e=>{console.error(e);process.exitCode=1;});
