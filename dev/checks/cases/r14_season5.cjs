'use strict';
// Invoke with ai/SeasonRecapAI/live or basic/SeasonRecap/live. Only a disposable loopback browser is used.
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase}=require('./r2_mock.cjs'),fx=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]||'ai/SeasonRecapAI/live');
const looks=['now','clean','graph','wave','card','rise','air','night','studio','zoom','tile','half','guess','note','wiki','series'];
const order=[6,13,8,4,11,1,9,18,15,3,16,17,0,2,5,7],day=(d,k)=>new Date(Date.parse(d)+k*86400000).toISOString().slice(0,10);
function sample(phase,n){
 const d=fx.data(phase);
 d.squad.forEach(p=>p.contract=n<0?'':day(d.gameDate,620));
 order.slice(0,Math.max(0,n)).forEach((j,i)=>d.squad[j].contract=day(d.gameDate,[82,145,213,247,271,300,342,376,387][i]??379+i));
 if(n===16)d.squad[6].name='한솔시티에서이름이가장긴선수입니다';
 if(n>=0){
  d.squad[20].contract=day(d.gameDate,-1);
  d.squad[21].contract='미정';
 }
 d.readyForFinalReview=phase==='end';
 return d;
}
const errors=[];
withCase(live,async({context,ctl,url})=>{
 async function run(phase,n,skin,visit){
  const ctx=await context({viewport:{width:1456,height:940},deviceScaleFactor:1,reducedMotion:'reduce'});
  const p=await ctx.newPage(),d=sample(phase,n);
  try{
   p.setDefaultTimeout(14000);
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
   ctl({mode:'idle',date:d.gameDate,patch:d});
   await fx.setup(p,skin);
   await p.addInitScript(()=>{
    for(const [k,v]of Object.entries({'rc.look':'now',welcome:'done',art:'off'}))localStorage.setItem('yagobi.'+k,v);
   });
   await p.goto(url+'/');await fx.ready(p,skin);
   await p.addStyleTag({content:'img, #toasts, .co-toast, .toast {visibility:hidden!important} *{caret-color:transparent!important}'});
   await p.evaluate(()=>YG.reviewOpen('next','live'));
   await p.locator('#view-review[data-rvp=next] .dh-next').waitFor();
   const settle=()=>p.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   });
   const shot=async name=>{
    if(!process.env.YG_RUN)return;
    await p.evaluate(()=>window.scrollTo(0,0));await settle();
    await p.screenshot({path:path.join(process.env.YG_RUN,'season-'+name+'.png'),animations:'disabled',fullPage:false});
   };
   async function check(data,count,key,archived=false){
    const view=p.locator('#view-review'),list=view.locator('.rv-expiry'),button=view.locator('[data-rvmore]');
    const target=view.locator('.dh-next .dh-t h2,.rv-due>strong').last();
    await target.waitFor();await settle();
    const title=count<0?'계약 만료일을 확인할 수 없어요.':'13개월 내 계약 만료 '+count+'명';
    assert.equal((await target.innerText()).trim(),title,key);
    const labels=await view.innerText();
    assert.equal(labels.split(title).length-1,1,'single heading '+key);
    assert(!/13개월 내 만료/.test(labels),'duplicate KPI '+key);
    if(count<=0){
     assert.equal(await list.count(),0);assert.equal(await button.count(),0);
     console.log('PASS',key);return;
    }
    assert.equal(await list.count(),1,key);
    async function rows(n){
     const players=await list.locator('time:visible').evaluateAll(times=>times.map(t=>{
      const span=t.parentElement,b=span.firstElementChild;
      const rect=span.getBoundingClientRect(),outer=span.closest('.dh-next,.rv-due').getBoundingClientRect();
      const ok=rect.left>=outer.left-1&&rect.right<=outer.right+1&&rect.top>=outer.top-1&&rect.bottom<=outer.bottom+1&&
       [t,b].every(x=>x.scrollWidth<=x.clientWidth+1&&x.scrollHeight<=x.clientHeight+1&&parseFloat(getComputedStyle(x).fontSize)>=13);
      if(!ok)throw Error(JSON.stringify({name:b.textContent,rect,outer,sizes:[t,b].map(x=>[x.scrollWidth,x.clientWidth,x.scrollHeight,x.clientHeight,getComputedStyle(x).fontSize,getComputedStyle(x).whiteSpace,getComputedStyle(x).wordBreak])}));
      return [b.textContent,t.innerText,t.dateTime,span.dataset.pid||'',ok];
     }));
     assert.deepEqual(players,order.slice(0,n).map(j=>{
      const x=data.squad[j];return [x.name,x.contract.replaceAll('-','.'),x.contract,archived?'':x.name,true];
     }),key+' visible names, dates, links and bounds');
    }
    if(key)await shot(key);
    await rows(Math.min(count,4));
    if(count<=4)assert.equal(await button.count(),0);
    else{
     assert.equal(await button.innerText(),'외 '+(count-4)+'명');
     await button.click();await settle();assert.equal(await button.getAttribute('aria-expanded'),'true');
     await rows(count);
     if(key==='now')await shot('expanded');
     await button.press('Enter');await settle();assert.equal(await button.getAttribute('aria-expanded'),'false');
     await rows(4);
    }
    console.log('PASS',key,count);
   }
   await visit({p,d,check,shot});
   assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
 }
 await run('end',7,'claude-classic',async({p,d,check})=>{
  for(const id of looks){
   if(id!=='now'){
    await p.locator('#view-review [data-yb-look]').click();
    const choice=p.locator('#view-review .rv-looks button[data-look]');
    await choice.first().waitFor();
    assert.deepEqual((await choice.evaluateAll(v=>[...new Set(v.map(b=>b.dataset.look))])).sort(),[...looks].sort());
    await p.locator('#view-review .rv-looks [data-look='+id+']').first().click();
    await p.waitForFunction(k=>YG.state.rvLook===k&&!document.querySelector('#view-review .dh-next'),id);
    // The other looks already list the contracts that end, so the strip stays in the basic look only.
    assert.equal(await p.locator('#view-review .rv-due,#view-review .rv-expiry').count(),0,id);
    console.log('PASS',id,'no second list');continue;
   }
   await check(d,7,id);
  }
 });
 await run('end',3,'claude-white',async({d,check})=>check(d,3,'white'));
 await run('end',3,'claude-classic',async({d,check})=>check(d,3,'three'));
 await run('mid',4,'claude-classic',async({p,d,check})=>{
  await check(d,4,'mid');
  assert.match(await p.locator('.dh-next .dh-t').innerText(),/다음 공식전/);
  const old=sample('end',5),id=old.club+'|2026/27';
  old.season='2026/27';old.gameDate='2027-05-10';
  old.squad.forEach(x=>{x.contract=x.contract.replace(/^202([89])/,(_,v)=>'202'+(+v-1));x.name='전 '+x.name;});
  await p.evaluate(({id,old})=>{
   YG.saveJson(YG.careerKey(YG.state.data,'rvsnaps'),[{id,season:old.season,club:old.club,at:old.gameDate,d:old}]);
   YG.reviewOpen('next',id);
  },{id,old});
  await p.waitForFunction(id=>YG.state.rvSeason===id&&document.querySelector('.dh-next [data-rvmore]'),id);
  await check(old,5,'archive',true);
  await p.locator('#view-review [data-yb-season]').selectOption('live');
  await check(d,4,'back');
 });
 await run('end',16,'claude-classic',async({p,d,check})=>{
  await p.setViewportSize({width:1280,height:800});
  await check(d,16,'many');
 });
 for(const n of [0,-1])await run('end',n,'claude-classic',async({d,check})=>check(d,n,n?'unknown':'none'));
 console.log('PASS next season, all registered looks and the light variant');
},{timeout:200000}).catch(e=>{console.error(e);process.exitCode=1;});
