'use strict';
// node dev/checks/cases/r8_speed.cjs <edition/live> [pairs=7] [home,chat,side,overlay]
// YG_R8_ZIP and YG_R7_LIVE can override the input archive and earlier baseline.
// No extra worktree. Build the two response maps in memory before collecting samples.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {withCase,fixture}=require('./r2_mock.cjs'),{setup}=require('./r5_fixture.cjs');
const {strip}=require('../../ov/build.cjs'),{slimCss}=require('../../ov/slim.cjs'),min=require('../../ov/min.cjs');
const live=path.resolve(process.argv[2]),folder=path.resolve(live,'../../../..'),rel=path.relative(path.resolve(live,'../../..'),live);
const pairs=Number(process.argv[3]??7),modes=(process.argv[4]||'home,chat,side,overlay').split(',');
const old=process.env.YG_R7_LIVE||path.resolve(folder,'../talk-7/work',rel);
const zip=process.env.YG_R8_ZIP||path.join(folder,'talk-8-a29169aa.zip');
const read=(dir,k)=>fs.readFileSync(path.join(dir,k),'utf8');
const before=new Map(Object.entries(JSON.parse(execFileSync(process.env.YG_PYTHON||'python',[
  '-B','-c',String.raw`import json,sys,zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
 p='/'+sys.argv[2]+'/'
 out={n.split('/')[-1]:z.read(n).decode('utf8') for n in z.namelist() if p in n and n.endswith(('.js','.css','.html'))}
 sys.stdout.buffer.write(json.dumps(out,ensure_ascii=False).encode('utf8'))`,zip,rel.split(path.sep).join('/')
],{windowsHide:true,encoding:'utf8',maxBuffer:60*1024*1024,timeout:30000}))));
const after=new Map(),shared=new Map(),cache=[new Map(),new Map()];
const entries=['app.js','mod-minilean.js','mod-ovlean.js','mod-fanchat.js'];
assert(entries.every(k=>before.has(k)));
assert(fs.existsSync(path.join(old,'mod-park.js')),'supply YG_R7_LIVE for files absent from the update');
// Optional local patch checkpoint. Read its blobs without changing the worktree.
const stage=process.env.YG_SPEED_STAGE;
if(stage){
  const base=path.dirname(stage),manifest=JSON.parse(fs.readFileSync(stage,'utf8')),prefix=rel.split(path.sep).join('/')+'/';
  for(const [file,blob] of Object.entries(manifest))if(file.startsWith(prefix)){
    assert(/^[a-f0-9]{40}$/.test(blob));
    after.set(file.slice(prefix.length),execFileSync('git',['--git-dir='+path.join(base,'stage.git'),'cat-file','blob',blob],
      {encoding:'utf8',windowsHide:true,timeout:12000,maxBuffer:10000000}));
  }
  if(!after.has('app.css'))after.set('app.css',before.get('app.css'));
}
// Rebuild the incoming side too when comparing an overlaid update.
if(process.env.YG_REBUILD_PAIR==='1')require('./r6_lean.cjs')(live,before);
require('./r6_lean.cjs')(live,after);
const feed=fs.existsSync(path.join(live,'mod-feedpart.js'));
function openResult(){
  // Same real entry as r7_round. Skip only the waiting queue, no module preload.
  const d=state.data,g=d.recent[0],box=matchCard(d,d,g);
  const i=celebrateQueue.findIndex(x=>x.custom===box);
  if(i>=0)celebrateQueue.splice(i,1);
  if(box&&!box.isConnected)showCelebration({custom:box});
}
function prepare(i,k){
  const out=cache[i];
  if(out.has(k))return out.get(k);
  const dir=i&&!stage?live:old;
  let raw=(i?after:before).get(k);
  if(raw==null&&i&&stage)raw=before.get(k);
  if(raw==null){if(!fs.existsSync(path.join(dir,k)))return;raw=read(dir,k);}
  if(shared.get(k)?.raw===raw){const body=shared.get(k).body;out.set(k,body);return body;}
  let src=raw.replace(/\r\n/g,'\n');
  if(k==='app.js'){
    const marker='window.YG.ftLook = feLook;';
    assert.equal(src.split(marker).length,2);
    src=src.replace(marker,()=>marker+'window.__result8='+openResult+';');
  }
  const html=k.endsWith('.html'),js=k.endsWith('.js');
  let code=html?min.page(src):js?strip(src,true):slimCss(src);
  if(!code.trim())code=src;
  if(!html&&!(feed&&min.FEED.has(k))){
    const small=min.one(k,code).code;
    if(small.trim()&&Buffer.byteLength(small)<=Buffer.byteLength(code))code=small;
  }
  // Never charge the in-page result test hook to the release payload.
  let deployed=Buffer.byteLength(code);
  if(k==='app.js'&&process.env.YG_REQUESTS==='1'){
    const plain=strip(raw.replace(/\r\n/g,'\n'),true),small=min.one(k,plain).code;
    deployed=Math.min(Buffer.byteLength(plain),Buffer.byteLength(small.trim()?small:plain));
  }
  const body={contentType:(html?'text/html':js?'text/javascript':'text/css')+'; charset=utf-8',body:Buffer.from(code)};
  Object.defineProperty(body,'deployed',{value:deployed});
  shared.set(k,{raw,body});out.set(k,body);return body;
}
for(const k of entries.concat(['index.html','app.css','v6-ovlean.css','v6-uiskin-claude-white.css']))
  for(const i of [0,1])prepare(i,k);
const data=fixture();
data.recent.unshift({...data.next.shift(),gf:2,ga:1,res:'W'});
data.formAllComps=true;
data.roundFx=[[2,1],[1,1],[0,0],[0,1]].map(([hs,as],i)=>({h:data.table[i*2].team,a:data.table[i*2+1].team,d:data.gameDate,hs,as,r:true}));
function instrument(mode){
  localStorage.setItem('yagobi.welcome','done');
  if(mode==='side'||mode==='overlay'){
    window.chrome=window.chrome||{};
    window.chrome.webview={postMessage(){},addEventListener(){}};
    if(mode==='overlay'){
      localStorage.setItem('yagobi.install7','new');
      localStorage.setItem('yagobi.ovpre.ask','1');
    }
  }
  const find=s=>document.querySelector(s),visible=s=>find(s)?.offsetHeight>0;
  let opened=false,tab=false;
  window.__timing8={};
  const check=()=>{
    if(mode==='side')return visible('.sd [data-sd=paper]');
    if(mode==='overlay')return visible('.ovk-ask [data-ovkask]');
    const y=window.YG;
    if(!y?.state?.data?.club||!y.mods?.rooms?.ROOMS?.length)return false;
    if(mode==='home')return y.state.view==='now' && find('#view-now')?.textContent?.length>150 && visible('#view-now');
    if(y.mods?.fanchat?._debug()?.snap?.min>=7){
      window.__timing8.live??=performance.now();
      if(!opened&&y.state.view!=='game'){
        const room=find('#v6rooms [data-v6room=match]');
        if(room){room.click();opened=true;}
      }
      if(!tab&&!visible('#view-game [data-fc]')&&visible('#view-game [data-lcol2=chat]')){
        find('#view-game [data-lcol2=chat]').click();tab=true;
      }
      return visible('#view-game [data-fc]')&&!!find('#view-game [data-fcgear]');
    }
  };
  function frame(){
    if(check())requestAnimationFrame(()=>{window.__timing8[mode]=performance.now();});
    else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
async function result(){
  await document.fonts.ready;
  await new Promise(requestAnimationFrame);
  const start=performance.now();
  window.__result8();
  function ready(){
    if(document.querySelector('.matchres .ffl nav [data-ffl=round]')?.offsetHeight>0&&
        document.querySelector('.matchres .fe')?.offsetHeight>0)
      requestAnimationFrame(()=>{window.__timing8.result=performance.now()-start;});
    else requestAnimationFrame(ready);
  }
  requestAnimationFrame(ready);
}
function summary(a){
  const sorted=a.slice().sort((a,b)=>a-b),n=a.length,mid=(sorted[(n-1)>>1]+sorted[n>>1])/2;
  return [mid,sorted[0],sorted.at(-1)].map(n=>+n.toFixed(1));
}
withCase(live,async({context,url,ctl})=>{
  const samples={},seen=new Set(),errors=[];
  async function take(mode,i,n){
    const play=mode==='chat'||mode==='overlay';
    ctl(play?{mode:'live',date:'2027-10-20',start:7,speed:1e8,t0:Date.now()/1000,period:'FirstHalf'}:{mode:'idle'});
    const ctx=await context({viewport:mode==='side'?{width:372,height:860}:{width:1600,height:1000}});
    const p=await ctx.newPage(),used=[];
    await setup(p,'claude-white');await p.addInitScript(instrument,mode);
    if(mode==='overlay')await p.route(url+'/api/infm/config',route=>route.fulfill({
      json:{startFm:['board','cap','scorer'],cfg:{},cfgTag:'0'.repeat(64),txt:''}
    }));
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(7000);
    await p.route(u=>u.origin===url&&(u.pathname==='/'||/^\/[\w.-]+\.(js|css|html)$/.test(u.pathname)),route=>{
      const k=new URL(route.request().url()).pathname.slice(1)||'index.html';
      const body=prepare(i,k);
      if(!body){errors.push('missing '+k);return route.abort();}
      used.push(k);
      return route.fulfill(body);
    });
    try{
      await p.goto(url+(mode==='side'?'/?mini=1&side=1':mode==='overlay'?'/?overlay=1&ck=1':'/'));
      await p.waitForFunction(mode=>window.__timing8?.[mode],mode);
      if(process.env.YG_REQUESTS==='1'){
        await p.waitForFunction(()=>performance.now()>=3100);
        const requests=await p.evaluate(()=>performance.getEntriesByType('resource')
          .filter(r=>r.startTime<=3000&&/\.js$/.test(new URL(r.name).pathname))
          .map(r=>new URL(r.name).pathname.slice(1)));
        const styles=await p.evaluate(()=>performance.getEntriesByType('resource')
          .filter(r=>r.startTime<=3000&&/\.css$/.test(new URL(r.name).pathname))
          .map(r=>new URL(r.name).pathname.slice(1)));
        const total=keys=>keys.reduce((n,k)=>n+prepare(i,k).deployed,0);
        const bytes=total(requests);
        console.log('CSS',n,mode,i?'after':'before',styles.length,total(styles),styles.join(','));
        const watch=requests.filter(k=>/^(app|mod-(?:recq|decide|oneq|tale|fcmission|fcwords|fcyear|fcyearlife|fanchat|ovlean|minilean))\.js$/.test(k));
        console.log('REQUESTS',n,mode,i?'after':'before',requests.length,bytes,
          JSON.stringify(watch.map(k=>[k,prepare(i,k).deployed])));
        console.log('FILES',n,mode,i,requests.sort().join(','));
      }
      if(mode==='home'){
        await p.waitForFunction(()=>window.YG?.mods?.roundrev?.rounds(YG.data()).length);
        await p.evaluate(result);await p.waitForFunction(()=>window.__timing8.result);
      }
      if(!n)for(const k of used)seen.add(k);
      const times=await p.evaluate(()=>window.__timing8);
      console.log(n,mode,i?'after':'before',JSON.stringify(times),'js',used.filter(k=>k.endsWith('.js')).length);
      if(n)for(const [k,v] of Object.entries(times))(samples[k]??=[[],[]])[i].push(v);
      assert.deepEqual(errors,[]);
    }catch(e){
      console.error(mode,i,JSON.stringify(await p.evaluate(()=>[window.__timing8,window.YG?.state?.view,window.YG?.data?.()?.club,window.YG?.mods?.ovck?'ck loaded':'',localStorage.getItem('yagobi.ovpre.ask'),document.querySelector('.matchres .fe')?.offsetHeight,document.querySelector('.matchres .ffl nav')?.innerText?.slice(0,60),document.body.innerText.slice(0,124)])),errors);
      throw e;
    }finally{await ctx.close();}
  }
  for(let n=0;n<=pairs;n++){
    if(n===1)for(const k of seen)for(const i of [0,1])prepare(i,k);
    for(const mode of modes)for(const i of (n%2?[1,0]:[0,1]))await take(mode,i,n);
  }
  for(const [k,[b,a]] of Object.entries(samples)){
    assert.equal(b.length,pairs);assert.equal(a.length,pairs);
    console.log('SUMMARY',k,'median/min/max ms',summary(b),summary(a),'paired after-before',summary(a.map((v,i)=>v-b[i])));
  }
},{data,timeout:240000}).catch(e=>{console.error(e);process.exitCode=1;});
