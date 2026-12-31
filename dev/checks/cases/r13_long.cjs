'use strict';
// node dev/checks/cases/r13_long.cjs <live> after 5 cpu
// YG_RUN must be a dedicated temp folder. For 7101, point YG_REF_LIVE
// at the reconstructed live directory. No generated files are overwritten.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),z=require('node:zlib');
const mod=n=>require(path.resolve('dev/'+n+'.cjs'));
const {withCase}=mod('checks/cases/r2_mock'),fx=mod('checks/cases/r5_fixture');
const live=path.resolve(process.argv[2]),label=process.argv[3],runs=Number(process.argv[4]||1),profile=process.argv[5]||'';
const out=path.resolve(process.env.YG_RUN||fs.mkdtempSync(path.join(require('os').tmpdir(),'yg-perf-'))),old=label==='7101';
assert(['7101','before','after'].includes(label)&&[1,5].includes(runs));
console.log('output',out);
process.env.GOMAXPROCS='1';
const map=new Map(),absent=new Set(),ext=/\.(js|css|html)$/,sty=k=>k.endsWith('.js')?'text/javascript':k.endsWith('.css')?'text/css':'text/html';
function overlay(dir){
 for(const k of fs.readdirSync(dir))if(ext.test(k))map.set(k,fs.readFileSync(path.join(dir,k),'utf8'));
}
if(old){
 overlay(path.resolve(process.env.YG_REF_LIVE));
 for(const k of fs.readdirSync(live))if(ext.test(k)&&!map.has(k))absent.add(k);
}else {
 overlay(live);
}
const list=fs.readdirSync;
try{
 fs.readdirSync=function(d,...args){
   const files=list.call(this,d,...args);
   return d===live?files.filter(x=>!absent.has(x)):files;
 };
 mod('checks/cases/r6_lean')(live,map);
}finally{fs.readdirSync=list;}
for(const k of ['app.js','app.css','index.html','mod-ovlean.js','mod-minilean.js','v6-ovlean.css'])assert(map.has(k),k);
// Only the loopback case, never a running desktop browser or app.
function init(audit) {
 if(window!==top||location.protocol!=='http:')return;

 const dots=[],tasks=[],loafs=[],writes={},self=performance;
 const onTask=entries=>{for(const t of entries)if(t.duration>50)tasks.push({start:t.startTime,ms:t.duration})};
 const onFrame=entries=>{for(const t of entries)loafs.push({start:t.startTime,end:t.startTime+t.duration,ms:t.duration,paint:t.renderStart,style:t.styleAndLayoutStart,
  scripts:t.scripts.map(e=>[e.startTime,e.duration,e.forcedStyleAndLayoutDuration,e.sourceURL.split('/').pop().split('?')[0],e.sourceFunctionName,e.invoker,e.sourceCharPosition])})};
 const observer=(type,fn)=>{const o=new PerformanceObserver(l=>fn(l.getEntries())); o.observe({type,buffered:true});return ()=>fn(o.takeRecords())};
 const flush=[observer('longtask',onTask),observer('long-animation-frame',onFrame)];
 window.mark13=k=>dots.push([k,self.now()]);
 window.data13=()=>{flush.forEach(f=>f());return {dots,tasks,loafs,writes,end:self.now()};};
 if(!audit)return;
 // Separate diagnostic run only. Don't serialize the tree in timed trials.
 const prop=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
 Object.defineProperty(Element.prototype,'innerHTML',{...prop,set(str){
   if(this.id==='view-mini'&&this.firstElementChild&&dots.length){
     const prev=[...this.firstElementChild.children].map(x=>x.outerHTML);
     const val=prop.set.call(this,str);
     const kids=Array.from(this.firstElementChild?.children||[]);
     for(const [i,el]of kids.entries()){
       const key='mini:'+el.nodeName+'.'+el.className+':'+i;
       const rec=writes[key]??={same:0,any:0,len:el.outerHTML.length,when:[],different:[]};
       const eq=prev[i]===el.outerHTML;
       rec.any++;if(eq)rec.same++;
       (eq?rec.when:rec.different).push(dots.at(-1)[0]);
     }
     return val;
   }
   if(str && typeof str==='string' && str.length>75 && this.isConnected && dots.length){
    let key=this.id?'#'+this.id:String(this.className||'').split(' ').slice(0,3).join('.');
    if(!key)key=this.parentElement?.id?'#'+this.parentElement.id+'>'+this.tagName:this.tagName;
    const call=(new Error).stack.split('\n').slice(2,5).map(l=>l.replace(/https?:\/\/127\.0\.0\.1:\d+\//,'').trim()).join(' / ');
    const idx=key+'|'+call, rec=writes[idx]??={same:0,any:0,len:str.length,when:[],different:[]};
    rec.any++;
    const eq=this.__html13===str;this.__html13=str;
    if(eq)rec.same++;
    const items=eq?rec.when:rec.different;
    if(items.length<100 && items.at(-1)!==dots.at(-1)[0])items.push(dots.at(-1)[0]);
   }
   return prop.set.call(this,str);
 }});
}
function tally(samples,t) {
 const a=new Map();
 for(const [ms,fn] of samples)if(ms>=t.start && ms<t.start+t.ms)a.set(fn,(a.get(fn)||0)+1);
 return Array.from(a).sort((x,y)=>y[1]-x[1]).slice(0,6);
}
async function trial(i){
 return withCase(live,async({context,url,ctl})=>{
  const ctx=await context({viewport:{width:1456,height:920}}),errors=[],chain=[],missing=new Set();
  await ctx.route(u=>u.origin===url&&(map.has(u.pathname.slice(1)||'index.html')||absent.has(u.pathname.slice(1))),r=>{
    const k=new URL(r.request().url()).pathname.slice(1)||'index.html';
    if(absent.has(k)){missing.add(k);return r.fulfill({status:404});}
    return r.fulfill({body:map.get(k),contentType:sty(k)+'; charset=utf-8'});
  });
  await ctx.addInitScript(init,profile==='boxes');
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(String(e).slice(0,185))));
  let tabs=[];
  async function ready(win){
    for(const [name,p]of Object.entries(win)){
      const cdp=await ctx.newCDPSession(p);
      await cdp.send('Performance.enable');
      const nav=(await cdp.send('Performance.getMetrics')).metrics.find(x=>x.name==='NavigationStart').value;
      tabs.push({name,p,cdp,nav});
      if(profile==='cpu'){
        await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1800});await cdp.send('Profiler.start');
      }
    }
    await phase('ready');
  }
  async function phase(k){
    chain.push(k);
    if(i===1&&runs===1)console.log(k);
    await Promise.all(tabs.map(t=>t.p.evaluate(x=>mark13(x),k)));
  }
  try {
   const proof=await require('./r13_match.cjs')({ctx,url,ctl,fx,phase,ready});
   await new Promise(ok=>setTimeout(ok,650));
   await phase('done');
   const result={label,i,chain,missing:[...missing],errors,proof,pages:{}};
   for(const {p,name,cdp,nav} of tabs){
     const o=await p.evaluate(()=>data13()),samples=[];
     if(profile==='cpu'){
       const {profile:v}=await cdp.send('Profiler.stop'), by=new Map(v.nodes.map(n=>[n.id,n])), parent=new Map();
       for(const n of v.nodes)for(const ch of n.children||[])parent.set(ch,n.id);
       let time=v.startTime;
       for(let j=0;j<v.samples.length;j++){
         time+=v.timeDeltas[j];
         const fn=[];
         for(let id=v.samples[j];id&&fn.length<5;id=parent.get(id)){
           const f=by.get(id).callFrame;
           if(f.functionName==='(root)')continue;
           fn.push((f.functionName||'?')+'@'+f.url.split('/').pop().split('?')[0]+':'+(1+f.lineNumber));
         }
         samples.push([time/1000-nav*1000,fn.join('>')]);
       }
     }
     const first=o.dots.find(x=>x[0]==='ready')[1],end=o.dots.find(x=>x[0]==='done')[1];
     const jobs=o.tasks.filter(t=>t.start>=first&&t.start<end);
     for(const t of jobs){
       t.phase=o.dots.filter(x=>x[1]<=t.start).at(-1)[0];
       t.causes=tally(samples,t);
       t.frames=o.loafs.filter(f=>f.start<t.start+t.ms&&f.end>=t.start).map(f=>[f.ms,f.style?f.end-f.style:0,...f.scripts.sort((x,y)=>y[1]-x[1]).slice(0,5)]);
     }
     result.pages[name]={jobs,writes:o.writes,marks:o.dots,ms:end-first};
     console.log(i,name,jobs.length,Math.max(0,...jobs.map(t=>t.ms)),Math.round(end-first));
   }
   fs.writeFileSync(path.join(out,'run-'+i+'.json'),JSON.stringify(result),{flag:'wx'});
   assert.equal(tabs.length,3);assert.deepEqual(errors,[]);
  } catch(e) {
    for(const p of ctx.pages())console.log('STATE',await p.evaluate(()=>[location.search,window.YG?.state?.view,window.YG?.data?.()?.liveMatch?.match?.time,document.body.innerText.slice(0,105)]).catch(()=>null));
    console.log('page errors',errors,'missing',[...missing]);throw e;
  } finally{await ctx.close();}
 },{data:fx.data('mid'),timeout:176000});
}
(async()=>{for(let i=1;i<=runs;i++)await trial(i);})().catch(e=>{console.error(e);process.exitCode=1});
