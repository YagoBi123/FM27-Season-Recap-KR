'use strict';
// Run once on the incoming sources (before) and again after applying the patches.
// Real match room and the same chat panel at side width. No new side navigation.
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase}=require('./r2_mock.cjs'),{setup,ready}=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]),out=process.env.YG_RUN,before=process.argv[3]==='before';
withCase(live,async({context,url,ctl})=>{
 const errors=[],map=new Map();require('./r6_lean.cjs')(live,map);
 ctl({mode:'live',date:'2027-10-20',start:7,speed:1e8,t0:Date.now()/1000,bump:1,period:'FirstHalf'});
 for(const [skin,theme] of [['claude-white','light'],['claude-classic','dark']]){
  const ctx=await context();
  for(const f of ['mod-minilean.js','mod-ovlean.js'])await ctx.route(url+'/'+f+'*',r=>r.fulfill({contentType:'text/javascript',body:map.get(f)}));
  for(const small of [false,true]){
   const p=await ctx.newPage(),w=small?372:1920;
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(14000);
   await p.setViewportSize({width:w,height:small?800:1280});
   await setup(p,skin);
   await p.addInitScript(()=>{
    window.chrome=window.chrome||{};chrome.webview={postMessage(){},addEventListener(){}};
    localStorage.removeItem('yagobi.fanchat');
    for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');
   });
   await p.goto(url+(small?'/?mini=1&side=1':'/'));
   if(!small)await ready(p,skin);
   await p.waitForFunction(()=>window.YG?.mods?.fanchat?._debug()?.snap?.min>=7);
   const real='[data-fcgear]:visible';
   if(!small){
    if(await p.evaluate(()=>YG.state.view!=='game'))await p.locator('#v6rooms [data-v6room="match"]').click();
    await p.waitForFunction(()=>document.querySelector('#view-game [data-lcol2="chat"],#view-game [data-fc]')?.offsetHeight>0);
    if(!await p.locator('#view-game [data-fc]').isVisible())await p.locator('#view-game [data-lcol2="chat"]').evaluate(b=>b.click());
   }else if(!await p.locator(real).count()){
    // The 372px side summary does not normally host a settings menu.
    // Mount the product panel with its own styles/events, only in this test.
    console.log('side panel fit test',await p.evaluate(()=>{
     const box=document.createElement('div');
     box.style.cssText='position:fixed;inset:0;padding:6px;z-index:2147483646;background:var(--panel);overflow:auto';
     box.innerHTML=YG.mods.fanchat.panel(YG.state.data);document.body.append(box);
     return [box.clientWidth,document.documentElement.dataset.uiskin];
    }));
   }
   await p.evaluate(()=>document.querySelectorAll('#toasts .toast>button,.np-toast .np-tx').forEach(b=>b.click()));
   console.log(w,await p.evaluate(()=>[YG.state.view,document.querySelectorAll('[data-fcgear]').length,document.querySelector('[data-lcol2="chat"]')?.outerHTML.slice(0,140)]));
   const gear=p.locator(real).first();
   await p.waitForFunction(()=>document.querySelector('[data-fc] .fc-rows .fc-m')?.offsetHeight>0);
   await gear.scrollIntoViewIfNeeded();
   await gear.evaluate(b=>b.click());
   console.log(await p.evaluate(()=>[!!YG.ybx_.C().setOpen,document.querySelector('.fc-set')?.getBoundingClientRect().toJSON()]));
   const panel=p.locator('[data-fc] .fc-set:visible').first();
   await panel.waitFor();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(380);
   assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme||'dark'),theme);
   const shot=async name=>{
    if(out)await panel.screenshot({path:path.join(out,theme+'-'+w+'-'+name+'.png'),animations:'disabled'});
   };
   console.log(theme,w,await panel.evaluate(b=>[b.offsetWidth,b.clientHeight,b.scrollHeight,b.scrollWidth-b.clientWidth,b.querySelectorAll('button').length]));
   await shot(before?'before':'after');
   if(!before){
    const flags=()=>panel.evaluate(el=>[...el.querySelectorAll('details')].map(x=>x.open));
    assert.deepEqual(await flags(),[true,false,false,false,false]);
    const keys=await panel.evaluate(el=>new Set(Array.from(el.querySelectorAll('[data-fcset]'),x=>x.dataset.fcset)).size);
    console.log('keys',keys);   // 31, the emoticon switch and the player emoticon switch (chat-man-v1)
    assert.equal(keys,33);
    const heads=panel.locator('summary');
    for(let i=1;i<=4;i++)await heads.nth(i).click();
    await p.waitForTimeout(160);
    const measures=()=>panel.evaluate(el=>({
     top:el.scrollTop,overflow:el.scrollWidth-el.clientWidth,
     bad:[...el.querySelectorAll('.fc-pref b,.fc-pref button')].filter(b=>b.clientWidth<b.scrollWidth-1||b.offsetHeight>42).map(b=>b.textContent)
    }));
    const pos=await measures();console.log(pos);
    assert.deepEqual(pos.bad,[]);assert.equal(pos.overflow,0);
    for(const [key,val] of [['year','false'],['play','false'],['donlook','row'],['me','true'],['heat','hot'],['fs','xl'],['speed','slow'],['ovn','18'],['top','any']]){
     const b=panel.locator(key==='top'?'[data-fctop="any"]':'[data-fcset="'+key+'"][data-fcval="'+val+'"]');
     await b.evaluate(b=>b.scrollIntoView({block:'center'}));await p.waitForTimeout(90);
     const start=await measures();
     await b.click();
     await p.waitForTimeout(340);
     assert.deepEqual(await flags(),[true,true,true,true,true]);
     const current=await measures();
     assert(Math.abs(current.top-start.top)<=2,JSON.stringify({key,current,start}));
     assert.equal(await b.getAttribute('aria-pressed'),'true',key);
     if(key==='play'){
      // Move the list, not the whole room under the fixed top bar.
      await panel.evaluate(el=>{
       el.scrollIntoView({block:'center'});
       const group=el.querySelectorAll('summary')[3];
       el.scrollTop+=group.getBoundingClientRect().top-el.getBoundingClientRect().top-1;
      });
      await p.waitForTimeout(130);
      assert(await heads.nth(3).evaluate(b=>{
       const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.left+20,r.top+r.height/2));
      }));
      await shot('more');
     }
    }
    assert.deepEqual(await p.evaluate(()=>{const c=YG.mods.fanchat.cfg();return [c.speed,c.fs,c.heat,c.play,c.year,c.ovn,c.me];}),['slow','xl','hot',false,false,18,true]);
    await heads.nth(3).click();
    await panel.locator('[data-fcset="year"]').first().click();
    assert.deepEqual(await flags(),[true,true,true,false,true]);
   }
   await p.close();
  }
  await ctx.close();
 }
 assert.deepEqual(errors,[]);
},{timeout:140000}).catch(e=>{console.error(e);process.exitCode=1;});
