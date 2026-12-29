'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs');
const {data,control,setup,ready,skins,widths,phases,height}=require('./r5_fixture.cjs');
const {scan,probe}=require('./r5_audit.cjs');
const [live,phaseArg,skinArg,widthArg]=process.argv.slice(2);
const dir=process.env.YG_RUN||fs.mkdtempSync(path.join(os.tmpdir(),'r5-rooms-'));
function list(){
  const R=YG.mods.rooms,planned=[];
  for(const r of R.ROOMS){
    for(const t of R.flat(r)){
      if(t[0]==='@report'){
        for(const x of document.querySelectorAll('#rsubs [data-chapter]'))
          planned.push({room:r.k,rn:r.n,k:t[0],name:t[1]+' · '+x.dataset.chapter,ch:x.dataset.rv});
      }else planned.push({room:r.k,rn:r.n,k:t[0],name:t[1]});
    }
  }
  return planned;
}
async function enter({k,ch,room}){
  const Y=window.YG,R=Y.mods.rooms,S=Y.state;
  const visible=e=>e&&e.offsetHeight>0&&e.offsetWidth>0&&getComputedStyle(e).visibility==='visible';
  const frame=()=>new Promise(requestAnimationFrame);
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const tick=async()=>{await frame();await frame();};
  if(k==='shop'){Y.navGo('ach');await tick();Y.shop.open('');}
  else if(ch){
    if(S.mode!=='report'){Y.reviewOpen('home','live');await tick();}
    const b=document.querySelector('#rsubs [data-rv="'+ch+'"]');
    if(!b)throw Error('Missing chapter '+ch);
    b.click();
  }else {
    S.v6rm=room;
    Y.navGo(k);
  }
  R.draw();window.scrollTo(0,0);
  await tick();
  const find=()=>{
    if(k==='shop')return '#ys2';
    if(k==='now'&&document.body.dataset.pt==='map')return '#pt';
    if(!visible(document.getElementById('view-'+(ch?'review':S.view)))&&visible(document.getElementById('pxStage'))&&document.body.dataset.pxPage)return '#pxStage';
    return '#view-'+(ch?'review':S.view);
  };
  const current=()=>k==='shop'?visible(document.getElementById('ys2')):ch?S.mode==='report'&&S.rvPage===ch:R.curKey()===k;
  const markers={scout:'[data-sctab]',matches:'[data-yssw]','squad@grow':'[data-sgrf]',nsp:'[data-nstab]',training:'[data-trntab]',rival:'[data-rvtab]',office:'[data-o=tab]','trophy@wiki':'[data-wkt]','desk@ledger':'[data-lgxf]',tactic:'[data-tl3way]'};
  const loaded=e=>!markers[k]||!!e?.querySelector(markers[k]);
  const start=performance.now();let scheduleTick=false;
  for(;;){
    const e=document.querySelector(find());
    if(current()&&visible(e)&&loaded(e)&&(!/^scout/.test(k)||e.querySelector('[data-sctab]')||k==='scout@cmp'&&Y.mods.scoutEasy)&&e.innerText.trim()&&!e.querySelector('.mod-wait,.ol-wait')&&!/^(?:불러오는 중|신문을 펼치는 중|결산을 펼치는 중|스카우팅을 (?:불러오는|열고))/.test(e.innerText.trim()))break;
    if(k==='matches'&&!loaded(e)&&!scheduleTick&&performance.now()-start>1500&&Y.mods.sched){
      // Some fixture runs do not deliver another data event. Exercise the scheduling module with the identical payload.
      scheduleTick=true;Y.mods.sched.tick(S.data);
    }
    if(performance.now()-start>5200)break;
    await sleep(55);
  }
  await tick();
  const selector=find(),e=document.querySelector(selector);
  const tabs=e?[...e.querySelectorAll('[role="tab"],.seg button,.ytabs button,.tabs button,[data-achtab],[data-cdtab],[data-tab],[data-trtab],.ch6-bar button,[data-mdtab]')].filter(visible).map(b=>[b.innerText.trim().slice(0,23),[...b.attributes].filter(x=>x.name.startsWith('data-')).map(x=>x.name+'='+x.value).join(' ')]):[];
  const title=e?.innerText.trim().slice(0,100)||'';
  const extra=['#pxStage','#v6rooms','#v6bar','#v6sub','#rsubs'].filter(q=>q!==selector&&visible(document.querySelector(q))&&!e?.contains(document.querySelector(q)));
  const controls=e?[...new Set([...e.querySelectorAll('button,[role=tab],summary')].filter(visible).map(b=>b.getAttributeNames().filter(n=>n.startsWith('data-')).join('/')||b.tagName+'.'+b.className.split(' ')[0]))]:[];
  return {selector,scheduleTick,extra,controls,actual:ch?S.rvPage:R.curKey(),ok:!!(current()&&visible(e)&&loaded(e)&&title&&!/^(?:불러오는 중|신문을 펼치는 중|결산을 펼치는 중|스카우팅을 (?:불러오는|열고))|결산을 어떤 모습/.test(title)),title,tabs,at:Math.round(performance.now()-start)};
}
const accept=(xs,q)=>q&&q!=='all'?xs.filter(x=>String(x)===q):xs;
async function walk(phase,skin,w,context,url) {
  const ctx=await context({viewport:{width:w,height:height(w)},acceptDownloads:false}),p=await ctx.newPage();
  const out=[],errors=[];let key='init';
  p.on('pageerror',e=>errors.push([key,e.message.slice(0,170)]));
  p.on('dialog',d=>d.dismiss());
  await require('./r5_assets.cjs').white(p,url,live,skin);
  await setup(p,skin);
  await p.addInitScript(()=>localStorage.setItem('yagobi.rc.look','now'));
  await p.goto(url+'/');await ready(p,skin);
  const played=await p.evaluate(()=>YG.state.data.status.played);
  assert.equal(played,data(phase).status.played);
  const all=await p.evaluate(list);
  assert.equal(new Set(all.map(t=>t.room)).size,7);
  assert.equal(all.length,57);
  const tag=[phase,skin,w].join('_');
  console.log('start',tag,all.length);
  for(const route of all) {
    key=route.k+(route.ch?'@'+route.ch:'');
    const info={...route,key,phase,skin,w};
    try{
      Object.assign(info,await p.evaluate(enter,route));
      if(info.ok){
        info.metrics=await p.evaluate(scan,{selector:info.selector,limit:6});
        info.others={};
        for(const selector of info.extra)info.others[selector]=await p.evaluate(scan,{selector,limit:2});
        info.clicks=await probe(p,info.selector,1);
      }
    }catch(e){info.ok=false;info.err=e.message.slice(0,190);}
    out.push(info);
    if(!info.ok)console.log('problem',tag,key,info.actual,info.selector,info.title?.slice(0,22),info.err);
  }
  const file=path.join(dir,tag+'.json');
  fs.writeFileSync(file,JSON.stringify({out,errors}));
  await ctx.close();
  console.log('done',tag,out.filter(x=>x.ok).length,'/',all.length,'errors',errors.length);
  return {out,errors};
}
async function main(){
  console.log('results',dir);
  const bad=[];
  for(const phase of accept(phases,phaseArg))await withCase(live,async({context,url,ctl})=>{
    ctl(control(phase));
    for(const skin of accept(skins,skinArg))for(const w of accept(widths,widthArg)){
      const r=await walk(phase,skin,w,context,url);
      bad.push(...r.out.filter(x=>!x.ok).map(x=>x.key),...r.errors);
    }
  },{data:data(phase),timeout:1200000});
  assert.deepEqual(bad,[]);
}
module.exports={list,enter};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
