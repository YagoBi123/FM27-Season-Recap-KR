'use strict';
// One disposable test renderer. node r12_switch.cjs <live> before|after [quick|full|smoke]
// Use the same fixture shape and sampling as r11_four. Never address an existing browser or an app profile.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const cases=fs.existsSync(path.join(__dirname,'r2_mock.cjs'))?__dirname:path.resolve('dev/checks/cases');
const {withCase,club,opp,comp}=require(path.join(cases,'r2_mock.cjs')),{data}=require(path.join(cases,'r5_fixture.cjs'));
const live=path.resolve(process.argv[2]),label=process.argv[3]||'before',mode=process.argv[4]||'quick';
assert(['before','after'].includes(label));assert(['quick','full','smoke'].includes(mode));
// Keep A's 96 synthetic prior matches inside its career and the 2026/27 season.
const d=data('mid'),A='Case-A|2026-07-01',B='Case-B|2025-07-02';
const control=process.env.YG_SAME12==='1',same=control?A:B;
// YG_SAME12=1 measures the same career with four different matches.
 // YG_REPEAT12=1, or the short smoke test, reuses A3's date, teams and score in career B.
const repeat=!control&&(mode==='smoke'||process.env.YG_REPEAT12==='1');
d.career=A;
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms)),map=new Map(),results=[];
require(path.join(cases,'r6_lean.cjs'))(live,map);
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
// Only the OS process counters depend on Win32. Keep the CDP heap,
// save isolation and retention checks on all platforms.
const winMem = process.platform === 'win32' && !process.argv.includes('--portable');
const sample=pid=>!winMem ? [null,null] : JSON.parse(cp.execFileSync(process.env.YG_PYTHON||'python',['-B','-c',mem,String(pid)],{windowsHide:true,timeout:5000,encoding:'utf8'}));
async function renderer(ctx,p){
 const session=await ctx.browser().newBrowserCDPSession();
 try{
  const key='sample-switch-window-12';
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

function setup(){
 let seed=8712;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 window.chrome=window.chrome||{};chrome.webview={postMessage(){},addEventListener(){}};
 localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,mission:true,coin:true,live:true,emo:true,play:true}));
 for(const k of ['whatsnew','program','bigmatch','ftpop','round'])localStorage.setItem('yagobi.pop.'+k,'off');
 localStorage.setItem('yagobi.welcome','done');
 localStorage.setItem('yagobi.v6.tour','1');
 const refs=new Map();
 window.track12=(k,x)=>{
   if(!x||typeof x!=='object')return;
   if(!refs.has(k))refs.set(k,[]);
   refs.get(k).push(new WeakRef(x));
 };
 // Count live entries separately from the old object identities. Cache.get promotes
 // an existing entry, but never opens, reparses or warms an absent row.
 window.album12=d=>{
   const S=YG.loadJson(YG.careerKey(d,'cards'),{});
   return {keys:(S.list||[]).map(x=>x.k).sort(),xp:Object.fromEntries(Object.entries(S.xp||{}).map(([k,v])=>[k,v.x]))};
 };
 window.resident12=function resident12(){
   const R=YG.records,o=window.auditA12;
   if(!o)return null;
   const bytes=ks=>ks.reduce((n,k)=>n+(R.legacy.get(k)?.size||0),0);
   const byKind=Object.fromEntries(o.keys.map(k=>[k.split('.')[1],bytes([k])]));
   const charts=o.details.filter(k=>R.legacy.get(k));
   return {byKind,rows:Object.values(byKind).filter(Boolean).length,
     charts:charts.length,chartBytes:bytes(charts),kept:bytes(o.keys)+bytes(charts),
     extraRows:o.other.filter(k=>R.legacy.get(k)).length,otherBytes:bytes(o.other)};
 };
 window.kept12=()=>Object.fromEntries([...refs].map(([k,refs])=>[k,[refs.filter(r=>r.deref()).length,refs.length]]));
}
// Normal app writes into the temporary IndexedDB. Each report contains synthetic players, events and a lazy points array.
async function seedArchive(count){
 const d=YG.data(),R=YG.records,k=YG.careerKey(d,'matches');
 await R.flush();await R.need(k);
 const cur=JSON.parse(await R.read(k,true)||'{}');
 if(cur.list?.length)throw Error('Expected an empty synthetic shelf');
 const list=[];
 for(let j=0;j<count;j++){
   const date=new Date(Date.UTC(2026,6,4+j*3)).toISOString().slice(0,10),home=d.club,away=d.table[1+j%7].team;
   const players=(side,start)=>d.squad.slice(start,start+11).map((p,i)=>({...p,no:i+1,goals:i===10?1:0,
     assists:i===7?1:0,cond:65+i,passes:17+i+j%11,rating:6.4+(i%8)/10,shots:i%4,minutes:90}));
   const hMen=players('h',0),aMen=players('a',11);
   list.unshift({id:[date,home,away].join('|'),date,home,away,comp:d.division,season:'2026/27',mineHome:true,hs:1,as:1,hMen,aMen,
     hStats:{TotalShots:13,ExpectedGoals:1.2},aStats:{TotalShots:8,ExpectedGoals:.7},
     ev:Array.from({length:24},(_,n)=>({k:n===3||n===9?'goal':'shot',home:n!==9,tx:String(n*3+1),who:hMen[n%11].name,ast:hMen[(n+2)%11].name})),
     pts:Array.from({length:91},(_,n)=>({t:n,h:Math.round(n*1.2)/100,a:Math.round(n*.7)/100,hs:+(n>10),as:+(n>28)}))});
 }
 if(!YG.saveJson(k,{list,live:null}))throw Error('synthetic record rejected');
 await R.flush();
 const report=JSON.parse(await R.read(k,true));
 if(report.list.length!==count||report.list[0].pts.length!==91)throw Error('record did not round trip');
 return [report.list.length,R.cacheBytes()];
}
async function media(){
 const d=YG.data(),club=d.club,opp=d.table[1].team;
 const shot={d:'2027-10-15',h:club,a:opp,side:'h',hs:1,as:0,n:'synthetic-12.svg',t:'31',w:'가람',m:''};
 YG.saveJson(YG.careerKey(d,'gshot'),[shot]);
 YG.mods.goalbook.open(d,shot.n);
 const img=document.querySelector('.gb-ov .gb-st img');
 if(!img)throw Error('goal photo missing');
 await img.decode();if(img.naturalWidth!==1280)throw Error('synthetic image not decoded');
 track12('photo',img);track12('photoSheet',img.closest('.gb-ov'));
 document.querySelector('.gb-ov [data-gbx]').click();
 const enc=n=>n.toString(36).padStart(2,'0'),xy=(x,y)=>enc(100+x)+enc(100+y);
 const row=n=>{
   let f=xy(650,500);
   for(let k=0;k<2;k++)for(let j=1;j<=11;j++){
     const x=j===1?k?961:34:k?800+n:560+7*j;
     f+=(j===1?k+2:k)+enc(j)+xy(x,70+j*72);
   }
   return {id:n+1,f,min:n+1,no:10,side:'h',right:true,kit:0,def:1,gk:2,dg:3,lanes:[1,2,3,4,5],name:'가람'};
 };
 const rows=Array.from({length:26},(_,i)=>row(i)),M=YG.mods.spacemap;
 const target=document.createElement('section');document.body.appendChild(target);
 const scenes=rows.map(s=>M._.scene(s));for(const s of scenes)track12('space',s);
 if(scenes.some(s=>!s))throw Error('invalid dummy scene');
 track12('spaceHost',target);for(const x of rows)track12('spaceInput',x);
 M.match(rows,target);
 const buttons=[...target.querySelectorAll('[data-sp-scene]')];
 if(buttons.length!==20)throw Error('space draw');
 buttons.forEach(b=>b.click());target.remove();
 const clip={home:club,away:opp,mine:true,date:shot.d,mk:[shot.d,club,opp].join('|'),min:31,hs:1,as:0,side:'h',
   clip:{f:rows.map((v,i)=>[i*250,v.f]),pal:['245577ffffff','cc4466ffffff','238777ffffff','d76521ffffff']}};
 track12('goalClip',clip);YG.mods.goalclip.fromReport(clip,null,null);
 if(document.querySelector('.gc-cv')?.width!==1050)throw Error('clip draw');
 await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
 track12('clipCanvas',document.querySelector('.gc-cv'));
 document.querySelector('[data-gcclose]').click();
 if(document.querySelector('.gc-ov,.gb-ov'))throw Error('media dialog did not close');
}
async function primeCharts(){
 // Exercise the lazy chart path for three old matches. read(k,true) alone
 // would materialize their points in a temporary result, not in this cache.
 const k=YG.careerKey(YG.data(),'matches');
 await YG.records.flush();
 const tail=YG.loadJson(k,{}).list.slice(-3);
 if(tail.length!==3)throw Error('short synthetic shelf');
 const stop=performance.now()+12000;
 while(performance.now()<stop){
   if(tail.map(x=>x.pts?.length).every(n=>n===91))return;
   await new Promise(ok=>setTimeout(ok,60));
 }
 throw Error('lazy chart never available');
}
async function captureA(){
 const R=YG.records,d=YG.data(),C=YG.mods.fanchat._debug();
 await R.flush();
 const key=YG.careerKey(d,'matches'),s=YG.state.mcS;
 track12('dataset',d);track12('reports',s);track12('list',s?.list);track12('lastReport',s?.list?.[0]);
 track12('lastMatch',d.lastMatch);track12('chat',C);track12('fanclub',YG.mods.fanchat._fc());
 track12('messages',C?.msgs);track12('liveMemo',YG.state.mcLiveMem);track12('scoreMemo',YG.state.mcFinal);
 track12('squad',d.squad);
 for(const k of ['mcMenKeep','mcSeenLive','mcSlotMem','mcFirst','vizHt','scM','scBestC','scWorld','fcF'])track12(k,YG.state[k]);
 track12('chatCtx',C?.ctx);track12('chatPrev',C?.prev);
 track12('chatFirst',C?.msgs?.[0]);track12('reportTail',s?.list?.at(-1));
 const raw=R.legacy?.get(key);
 if(!raw||!s?.list?.length||!C?.msgs)throw Error('missing capture target');
 track12('shelf',raw);
 // Direct keys include the active seasonal perf row. A simple suffix test misses it.
 const count=['matches','cards','ygrow','fanvote','training'].map(k=>YG.careerKey(d,k));
 count.push('yagobi.fanclub.'+d.career,YG.saveKey(d,'perf'));
 const other=R.names().filter(k=>!count.includes(k)&&(k.endsWith('.'+d.career)||k.includes('.'+d.career+'|')));
 for(const k of count)track12('copies',R.legacy.get(k));
 const details=Object.values(raw.links||{}).map(a=>'\u0000'+a[1]);
 for(const k of details)track12('chartCopies',R.legacy.get(k));
 const a3=s.list.find(x=>x.date==='2027-12-18');
 if(!a3||C.id!==a3.id||C.ctx?.fk!=='yagobi.fanclub.'+d.career||!C.msgs.length)throw Error('A3 report or room missing');
 window.auditA12={album:album12(d),keys:count,details,other,first:s.list.at(-1).id,length:s.list.length,
   ids:s.list.map(x=>x.id),a3:a3.id,run:a3.gcRun};
 const resident=resident12();
 if(resident.charts<3)throw Error('lazy chart samples absent at A3');
 return {rows:s.list.length,rawBytes:raw.size,messages:C.msgs.length,links:details.length,resident};
}
withCase(live,async({context,ctl,url})=>{
 const ctx=await context({viewport:{width:1600,height:1000}}),errors=[];
 await ctx.route(u=>u.origin===url&&map.has(u.pathname.slice(1)),r=>{
   const k=new URL(r.request().url()).pathname.slice(1);
   return r.fulfill({body:map.get(k),contentType:k.endsWith('.css')?'text/css':'text/javascript'});
 });
 await ctx.route(url+'/img/goal/synthetic-12.svg',r=>r.fulfill({contentType:'image/svg+xml',
   body:'<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#284"/><circle cx="640" cy="360" r="120" fill="none" stroke="white"/></svg>'}));
 await ctx.addInitScript(setup);
 const p=await ctx.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.name));
 const cdp=await ctx.newCDPSession(p);
 let pid,isolate,marked;
 const values=async()=>{
   assert.equal((await cdp.send('Runtime.getIsolateId')).id,isolate);
   const [privateB,workingB]=sample(pid);
   const {usedSize,totalSize}=await cdp.send('Runtime.getHeapUsage');
   const {nodes,jsEventListeners}=await cdp.send('Memory.getDOMCounters');
   const app=await p.evaluate(A=>{
     const C=YG.mods.fanchat?._debug(),R=YG.records;
     return {cache:R.cacheBytes(),career:YG.data().career===A?'A':'B',rows:YG.state.mcS?.list?.length||0,chatA:!!C&&C.ctx?.fk==='yagobi.fanclub.'+A,
       chatRows:C?.msgs?.length||0,weak:kept12(),unsaved:!!YG.state.mcUnsaved,
       inA:resident12(),joinedA:(YG.state.mcS?.list||[]).some(x=>x.id===auditA12.first),
       foreignModel:!!YG.state.scM?.d&&YG.state.scM.d.career!==YG.data().career};
   },A);
   return {privateB,workingB,usedSize,totalSize,nodes,jsEventListeners,...app};
 };
 async function take(at,during){
   // No collection at kickoff, in a live game or in a running production process.
   await p.evaluate(async()=>{if(YG.data().liveMatch.match.live)throw Error('not idle');await YG.records.flush();});
   await sleep(350);
   const pre=await values();
   assert(!pre.unsaved,'an unsaved edit cannot be classified as a leak');
   assert(await p.evaluate(()=>!YG.data().liveMatch.match.live),'test collection is idle only');
   const start=performance.now();
   await cdp.send('HeapProfiler.collectGarbage');
   const gcMs=+(performance.now()-start).toFixed(1);await sleep(720);
   const post=await values();
   assert.equal(post.career,pre.career);
   assert(!post.unsaved,'pending match after flush');
   const row={at,pre,gcMs,post,during};results.push(row);
   console.log('SWITCH',JSON.stringify(row));
 }
 const watch=async(career,date)=>p.waitForFunction(([career,date])=>window.YG?.data?.()?.career===career&&YG.data().gameDate===date&&!YG.data().liveMatch.match.live,[career,date]);
 try{
   ctl({mode:'idle',career:A,date:'2027-12-01',bump:100});
   await p.goto(url+'/');await watch(A,'2027-12-01');
   await p.waitForFunction(()=>YG.mods.rooms?.ROOMS?.length&&YG.records?.legacy);
   if(winMem)pid=await renderer(ctx,p);
   else console.log('SKIP Win32 private bytes / working set (unavailable)');
   isolate=(await cdp.send('Runtime.getIsolateId')).id;
   console.log('archive',await p.evaluate(seedArchive,mode==='smoke'?15:96));
   await p.evaluate(()=>YG.navGo('game'));
   for(let game=mode==='smoke'?3:1;game<=4;game++){
     const career=game===4?same:A,date='2027-12-'+String(repeat&&game===4?18:game*6).padStart(2,'0'),id=[date,club,opp].join('|');
     const run=repeat?'trial-'+game:undefined;
     if(game===4){
       const day=repeat?'2027-12-17':'2027-12-21';
       ctl({mode:'idle',career,date:day,bump:911});
       await watch(career,day);await sleep(1800);
       await take('switch');
       const ready=results.at(-1).post;
       assert.equal(ready.career,control?'A':'B');
       if(!control&&label==='after') {
         for(const k of ['shelf','copies','chartCopies','chat','messages','reports','mcSeenLive','mcSlotMem','mcMenKeep'])
           assert.equal(ready.weak[k]?.[0]||0,0,'after switch '+k);
         assert(await p.evaluate(A=>![...document.querySelectorAll('.celebrate.matchres')].some(el=>el._fe?.d?.career===A),A));
       }
       if(!control)assert(!ready.joinedA,'new career published A reports');
     }
     const step=n=>ctl({mode:'live',date,career,opp,comp,run,start:n+(n>45?12:0),speed:1e8,t0:Date.now()/1000,more:true,whistle:n===93,
       period:n===93?'FullTime':n===45?'HalfTime':n>45?'SecondHalf':'FirstHalf'});
     step(0);
     if(game===(mode==='smoke'?3:1)){
       await p.waitForFunction(()=>{
         if(document.querySelector('#view-game [data-fc]')?.offsetHeight)return true;
         const b=document.querySelector('#view-game [data-lcol2=chat]');
         if(b?.offsetHeight&&!b.classList.contains('on'))b.click();
         return false;
       });
     }
     await p.waitForFunction(([id,career])=>{
       const c=YG.mods.fanchat?._debug();
       return YG.data().career===career&&c?.id===id&&!c.syncAt&&c.prev&&!c.over;
     },[id,career]);
     const opening=await p.evaluate(([id,run,career])=>{
       const C=YG.mods.fanchat._debug(),m=YG.data().liveMatch.match,L=YG.state.mcS?.live;
       return {owned:C.ctx?.fk==='yagobi.fanclub.'+career,sameAsA3:window.auditA12?.a3===id,
         fresh:C.id===id&&!C.over&&!C.rep&&+m.hs===0&&+m.as===0,
         fixture:L?.id===id&&(!run||L.gcRun===run)};
     },[id,run,career]);
     console.log('OPEN',game,JSON.stringify(opening));
     if(game===4){
       assert.equal(opening.sameAsA3,repeat);
       if(label==='after')assert(opening.owned&&opening.fresh&&opening.fixture,'wrong room or old run on B kickoff');
     }
     const during=[],start=Date.now();
     for(let n=1;n<=93;n++){
       if(mode!=='full'&&![12,31,45,60,71,90,93].includes(n))continue;
       if(mode==='full')await sleep(Math.max(0,start+n*1050-Date.now()));
       step(n);
       if([12,31,45,60,71,90,93].includes(n))await p.waitForFunction(n=>{const c=YG.mods.fanchat?._debug();return n===93?c?.over:c?.snap?.min>=n+1;},n);
       if(winMem&&[31,60,90].includes(n)){
         const [privateB,workingB]=sample(pid);during.push({n,privateB,workingB});
       }
     }
     assert.deepEqual(await p.evaluate(()=>{const c=YG.mods.fanchat._debug();return [c.snap.us,c.snap.ts];}),[2,1]);
     ctl({mode:'idle',career,date,opp,comp,run,bump:100*game,res:[2,1]});
     await watch(career,date);
     await p.waitForFunction(date=>YG.data().lastMatch?.date===date&&YG.data().lastMatch?.done,date);
     await sleep(mode==='full'?10000:2200);
     if(game===3){
       for(const name of ['goalbook','goalclip','spacemap'])await p.evaluate(name=>new Promise((ok,no)=>YG.loadMod(name,ok,no)),name);
       await p.evaluate(media);
       await sleep(1200);
       await p.evaluate(primeCharts);
       await sleep(400);
       marked=await p.evaluate(captureA);console.log('A refs',JSON.stringify(marked));
     }
     if(game>=3)await take(game===3?'A3':'B4',during);
     else console.log('fixture',game,JSON.stringify(during));
   }
   // Audit B in memory before any fresh read of A. Returning via the normal
   // poll proves A warms correctly after the hot text was discarded.
   const away=await p.evaluate(({control,repeat,same})=>{
     const R=YG.records,{ids,a3,run}=window.auditA12,o=resident12(),C=YG.mods.fanchat._debug(),d=YG.data();
     const L=YG.state.mcS?.list||[];
     // The two dummy seasons share the stock August-November fixture list.
     const overlaps=L.filter(r=>ids.includes(r.id)&&(r.date<'2027-07-01'||r.date>='2027-12-01'));
     const both=overlaps.filter(r=>r.id===a3);
     const clean=control||(!repeat?!overlaps.length:
       overlaps.length===1&&both.length===1&&run==='trial-3'&&both[0].gcRun==='trial-4');
     const owned=d.career===same&&C?.ctx?.fk==='yagobi.fanclub.'+same;
     const pictures=YG.loadJson(YG.careerKey(d,'gshot'),[]).some(x=>x.n==='synthetic-12.svg');
     return {cached:o.rows,charts:o.charts,kept:o.kept,other:o.otherBytes,overlaps:overlaps.length,clean,owned,
       photoSeparated:control||!pictures};
   },{control,repeat,same});
   if(!control){
     ctl({mode:'idle',career:A,date:'2027-12-22',bump:721});
     await watch(A,'2027-12-22');
     await p.waitForFunction(()=>YG.state.mcS?.list?.some(x=>x.id===auditA12.first));
   }
   const home=await p.evaluate(async({A,repeat})=>{
     const {first,length,ids,a3}=auditA12,d=YG.data(),R=YG.records;
     await R.flush();
     const active=YG.state.mcS?.list||[],reopened=active.some(r=>r.id===first)&&d.career===A;
     const L=JSON.parse(await R.read('yagobi.matches.'+A,true)).list;
     const ids2=new Set(L.map(r=>r.id));
     const intact=ids.every(id=>ids2.has(id))&&L.some(r=>r.id===first&&r.pts?.length===91)&&L.length>=length;
     const owner=!repeat||L.some(r=>r.id===a3&&r.gcRun==='trial-3');
     const photo=YG.loadJson(YG.careerKey(d,'gshot'),[]).some(x=>x.n==='synthetic-12.svg');
     const album=album12(d),a=auditA12.album;
     const cards=a.keys.length>0&&a.keys.every(k=>album.keys.includes(k));
     const xp=Object.keys(a.xp).every(k=>a.xp[k]===album.xp[k]);
     return {rows:L.length,reopened,intact,owner,photo,cards,xp};
   },{A,repeat});
   const audit={repeat,...away,...home};
   console.log('RETURN',JSON.stringify(audit));
   assert(audit.intact&&audit.clean&&audit.owner&&audit.reopened&&audit.photo&&audit.photoSeparated);
   if(label==='after'&&!control){
     assert(audit.cards&&audit.xp,'A album or experience changed');
     assert(audit.owned,'career B chat owner');
     assert.equal(results.find(r=>r.at==='switch').post.chatA,false,'stale A chat before B kickoff');
     assert.equal(results.at(-1).post.chatA,false);
     assert.equal(results.at(-1).post.inA.byKind.matches,0,'resident A reports');
     assert.equal(results.at(-1).post.inA.charts,0,'resident A chart copies');
     assert.equal(results.at(-1).post.weak.chat[0],0,'A chat still retained');
     assert.equal(results.at(-1).post.weak.shelf[0],0,'A record text still retained');
   }
   assert.deepEqual(errors,[]);
   if(process.env.YG_RUN&&path.resolve(process.env.YG_RUN)===path.resolve(process.env.TEMP))
     fs.writeFileSync(path.join(process.env.YG_RUN,'switch.json'),JSON.stringify({mode,label,control,marked,results,audit},null,1));
 }catch(e){console.error(await p.evaluate(()=>[window.YG?.state?.view,window.YG?.mods?.fanchat?._debug()?.snap?.min,window.YG?.data?.()?.gameDate]).catch(()=>null),errors);throw e;}
 finally{await ctx.close();}
},{data:d,timeout:mode==='full'?780000:250000}).catch(e=>{console.error(e);process.exitCode=1;});
