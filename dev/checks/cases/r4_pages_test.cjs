'use strict';
const assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs');
const {base,summary}=require('./r4_perf.cjs');
const {before}=require('./r4_base.cjs');
const live=process.argv[2], quick=process.argv[3]==='quick', bench=process.argv[3]==='bench';
const sizes=quick||bench?[[1920,1080,'']]:[[1920,1080,''],[1280,800,'claude-classic'],[420,900,'claude-classic'],[420,900,'pixel-town'],[1280,800,'claude-white']];
function same(a,b,label) {
  if(a===b)return;
  let i=0;while(a[i]===b[i]&&i<a.length)i++;
  throw Error(label+' DOM mismatch @'+i+' '+JSON.stringify([a,b].map(x=>x.slice(Math.max(0,i-64),i+124))));
}
// Include the standby navigation and all supplementary content in the comparison.
async function run(ctx,url,old,width,height,skin) {
  const page=await ctx.newPage(),errors=[];
  if(old)await before(page,live);
  page.on('pageerror',err=>errors.push(err.message));

  await page.addInitScript(s=>{
    let seed=141;
    Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
    const put=(k,v)=>localStorage.setItem('yagobi.'+k,v);
    put('v6','1');put('v6.tour','1');put('whatsnew','9.9.9');put('own.more','1');
    put('outlets',JSON.stringify({mode:'one',cur:'daily'})); put('olpair','0');
    if(s)put('uiskin',s);
  },skin);
  page.setDefaultTimeout(14000);
  await page.goto(url+'/');
  await page.waitForFunction(()=>window.YG?.state?.data?.recent?.length===8);
  await page.waitForTimeout(1450);
  const result={};
  if(skin)await page.waitForFunction(id=>document.documentElement.dataset.uiskin===id,skin);
  if(skin==='pixel-town'){
    await page.waitForFunction(()=>window.YgTown && YG.mods.rooms?.open);
    await page.waitForSelector('#pt');
    assert.equal(await page.locator('#view-now').isVisible(),false);
    result.town='visible';
  }else{
    const home=await page.evaluate(async loops=>{
      const Y=window.YG, s=Y.state, host=document.getElementById('view-now');
      const frames=()=>new Promise(requestAnimationFrame);
      const settle=async()=>{
        // Let the normal glossary, column and label passes finish in both contexts.
        if(!Y.mods.gloss)await new Promise((ok,bad)=>Y.loadMod('gloss',ok,()=>bad(Error('No glossary'))));
        Y.mods.gloss.tick(s.data);
        await new Promise(r=>setTimeout(r,760));
        Y.mods.rooms.draw();
        await frames();await frames();await frames();
        for(let retry=0;retry<3&&host.querySelector('.mday h3:not([data-yg])');retry++){
          Y.mods.gloss.tick(s.data);
          await new Promise(r=>setTimeout(r,500));
        }
        if(host.querySelector('.mday h3:not([data-yg])'))throw Error('Glossary still pending');
      };
      const html=()=>host.querySelector('.mday')?.outerHTML;
      const dom={},ms={first:[],second:[],back:[]},nodes={};
      const snap=k=>{dom[k]=html(); if(!dom[k])throw Error('No card '+k+' '+host.textContent.slice(0,95));};
      host._yagobiHtml='';s.balMemo={};s.dirty.now=true;
      Y.showView('now');await settle();snap('initial');dom.initialFull=host.outerHTML;
      const tabs=[...host.querySelectorAll('[data-mdtab]')].map(e=>e.dataset.mdtab);
      if(!tabs.includes('pv')||!tabs.includes('scout'))throw Error('Tabs '+tabs);
      for(const tab of tabs){
        host.querySelector('[data-mdtab="'+tab+'"]').click();
        if(!host.querySelector('[data-mdtab="'+tab+'"].on'))throw Error('Missing '+tab);
        await settle();snap(tab);dom['full'+tab]=host.outerHTML;
      }
      for(let i=0;i<loops;i++){
        for(const [label,k] of [['first','scout'],['second','pv'],['back','scout']]){
          await frames();
          let t;
          if(label==='first'){
            s.mdTab='scout';s.dirty.now=true;t=performance.now();Y.showView('now');
          }else{
            const b=host.querySelector('[data-mdtab="'+k+'"]');t=performance.now();b.click();
          }
          const h=host.offsetHeight;
          ms[label].push(performance.now()-t);
          if(!h||!host.querySelector('[data-mdtab="'+k+'"].on'))throw Error('Wrong tab '+label);
          if(!i)nodes[label]=host.querySelectorAll('*').length;
        }
      }
      await settle();snap('return');dom.returnFull=host.outerHTML;
      const d=s.data;
      async function draw(key) {
        s.dirty.now=true;Y.showView('now');
        await settle();
        if(host.__balQueued)throw Error('Home layout pending '+key);
        snap(key);
      }
      await frames();await frames();
      const orig=d.next[0]; d.next[0]={...orig,date:'2027-10-26',opp:'다른 가상 팀'};await draw('otherClub');
      d.next[0]=orig;d.squad[1].injured=true;await draw('injured');
      d.next[0]={...orig,date:d.gameDate};d.liveMatch=null;document.body.classList.remove('v6');localStorage.setItem('yagobi.v6','0');
      localStorage.setItem('yagobi.mday.fold','1');await draw('folded');
      localStorage.setItem('yagobi.mday.fold','0');await draw('today');
      return {dom,ms,nodes,tabs,skin:document.documentElement.dataset.uiskin};
    },quick||skin?3:12);
    if(bench)console.log('raw',old?'before':'after','home',JSON.stringify(home.ms));
    Object.assign(result,home.dom);
    for(const [key,ms] of Object.entries(home.ms))console.log('home',width,old?'before':'after',key,summary(ms),home.nodes[key]);
    console.log('home',width,old?'before':'after','total',summary(home.ms.first.map((n,i)=>n+home.ms.second[i]+home.ms.back[i])));
  }
  await page.evaluate(()=>localStorage.setItem('yagobi.v6','1'));
  await page.reload();
  await page.waitForFunction(()=>window.YG?.state?.data?.recent?.length===8);
  if(skin==='pixel-town'){
    await page.waitForFunction(()=>window.YgTown && YG.mods.rooms?.open);
    await page.waitForSelector('#pt');
    await page.evaluate(()=>YG.showView('story'));
  } else await page.evaluate(()=>YG.showView('story'));
  await page.waitForSelector('#view-stand .jg-tabs');
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(450);
  const paper=await page.evaluate(async ({loops,expectReuse})=>{
    const v=document.querySelector('#view-stand'), dom={}, ms={}, change={};
    const settle=async()=>{
      for(const img of v.querySelectorAll('img[loading="lazy"]'))if(!img.complete)img.scrollIntoView({block:'nearest'});
      await new Promise(requestAnimationFrame);
      await Promise.all([...v.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));
      await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
    };
    const save=k=>dom[k]=v.outerHTML;
    const press=async(sel,key,kind,keep=true)=>{
      await new Promise(requestAnimationFrame);
      const tabs=v.querySelector('.jg-tabs'),row=v.querySelector('.ol-row'),head=v.querySelector('.ol-vhead');
      const b=v.querySelector(sel);
      if(!b)throw Error('Missing selector '+sel);
      const nodes=[...v.querySelectorAll('*')];
      const done=new Promise(resolve=>{
        const ob=new MutationObserver(()=>{if(!tabs.isConnected){ob.disconnect();resolve();}});
        ob.observe(v,{childList:true,subtree:true});
      });
      const t=performance.now();b.click();await done;
      const h=v.offsetHeight;
      const elapsed=performance.now()-t;
      if(!h||!v.querySelector('.jg-tabs'))throw Error('Reader '+sel);
      if(kind)(ms[kind]??=[]).push(elapsed);
      if(keep&&expectReuse&&(!row.isConnected||!head.isConnected))throw Error('Header replaced '+sel);
      if(key){await settle();change[key]=nodes.filter(e=>!e.isConnected).length;save(key);}
    };
    const turn=(n,k='',kind='')=>press('[data-olpage="'+n+'"]',k,kind);
    await settle();save('paper');
    const n=v.querySelectorAll('[data-olpage]').length;
    if(n<3)throw Error('Only '+n+' pages');
    for(let i=1;i<n;i++)await turn(i,'leaf'+i);
    await turn(0,'back0');
    for(let i=0;i<loops;i++)await turn((i+1)%n,'','page');
    await press('[data-olpair]','pair');
    await turn(2,'spread');await turn(0,'front');
    for(const k of ['whistle','pitch','daily']){
      await press('[data-olpick="'+k+'"]','outlet'+k,'outlet',false);
      await turn(1,'leaf1'+k);
      await turn(0,'leaf0'+k);
    }
    for(const i of [1,2,0])await press('[data-oldate="'+i+'"]','date'+i,'date',false);
    const p=JSON.parse(localStorage.getItem('yagobi.outlets'));
    p.star='pitch';p.en=!p.en;p.sub.terrace=false;
    localStorage.setItem('yagobi.outlets',JSON.stringify(p));
    await press('[data-olpage="1"]','prefs','',false);
    YG.state.data.recent[0].gf=4;YG.state.data.recent[0].gcRun='new-fake-run';
    await press('[data-olpage="0"]','correction','',false);
    if(!v.querySelector('[data-oldate="0"]').title.includes('4-'))throw Error('Score stale');
    return {dom,ms,change};
  },{loops:quick||skin?6:36,expectReuse:!old});
  for(const [key,ms] of Object.entries(paper.ms))console.log('press',width,old?'before':'after',key,summary(ms));
  console.log('nodes',paper.change.leaf1,paper.change.leaf2,paper.change.spread,paper.change.outletpitch,paper.change.date1);
  if(bench)console.log('raw',old?'before':'after','paper',JSON.stringify(paper.ms));
  Object.assign(result,paper.dom);
  assert.deepEqual(errors,[]);
  await ctx.close();return result;
}
withCase(live,async({context,url})=>{
  for(const [w,h,s] of sizes.filter(([,,s])=>bench||!process.argv[4]||s===process.argv[4])) {
    const task=async old=>run(await context({viewport:{width:w,height:h}}),url,old,w,h,s);
    const reverse=bench&&process.argv[4]==='reverse';
    const a=await task(!reverse),b=await task(reverse);
    const [first,last]=reverse?[b,a]:[a,b];
    assert.deepEqual(Object.keys(first),Object.keys(last));
    for(const key of Object.keys(first))same(first[key],last[key],key);
    console.log('PASS',w,s||'default',Object.keys(first).length,'identical DOM');
  }
},{data:base,timeout:240000}).catch(e=>{console.error(e);process.exitCode=1;});
