'use strict';
// One mock server, one tab, one page load. All in-game changes come from the mock's polling interface.
const assert=require('node:assert/strict');
const {withCase,fixture,comp}=require('./r2_mock.cjs');
const live=process.argv[2], laps=50, games=3;
const data=fixture();
const schedule=['2027-10-23','2027-10-30','2027-11-06','2027-11-13'].map((date,i)=>({
  date,opp:data.table[i+1].team,comp,home:true,league:true
}));
data.next=schedule;
data.squad.push(...data.squad.map((p,i)=>({...p,id:336+i,number:23+i,name:'박'+p.name.slice(1)})));
data.recent=['2027-10-19','2027-10-13','2027-10-09','2027-10-02','2027-09-25','2027-09-18','2027-09-11','2027-09-04'].map((date,i)=>({
  date,opp:data.table[1+i%7].team,comp,home:i%2===0,league:true,res:i===2?'D':'W',gf:2,ga:i===2?2:i%2
}));
withCase(live, async({context,url,ctl})=>{
  const ctx=await context({viewport:{width:1920,height:1080}}), page=await ctx.newPage();
  const cdp=await ctx.newCDPSession(page), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    for(const [k,v] of Object.entries({v6:'1','v6.tour':'1',whatsnew:'9.9.9',uiskin:'claude-classic'}))localStorage.setItem('yagobi.'+k,v);
  });
  await page.goto(url+'/');
  const wait=async(fn,arg)=>{const handle=await page.waitForFunction(fn,arg,{timeout:17000,polling:100});await handle.dispose();};
  await wait(()=>window.YG?.mods?.rooms?.currentRoom() && YG.state.data?.squad?.length===44 && document.documentElement.dataset.uiskin==='claude-classic');
  await page.waitForTimeout(1800);
  const rooms=await page.evaluate(()=>YG.mods.rooms.ROOMS.map(r=>r.k));
  assert.deepEqual(rooms,['today','match','squad','data','buy','rec','play']);
  const samples=[];
  async function globals(){
    let count=0;
    for(const expression of ['window','document','document.body']){
      const group='r5-inspection';
      try{
        const {result:{objectId}}=await cdp.send('Runtime.evaluate',{expression,objectGroup:group});
        const {listeners}=await cdp.send('DOMDebugger.getEventListeners',{objectId,depth:1});
        count+=listeners.length;
      }finally{
        await cdp.send('Runtime.releaseObjectGroup',{objectGroup:group});
      }
    }
    return count;
  }
  async function sample(label){
    await page.waitForTimeout(900);
    const dom=await page.evaluate(()=>{
      const views=Object.fromEntries([...document.querySelectorAll('section.view')].map(v=>[v.id,v.querySelectorAll('*').length]));
      return {view:YG.state.view,attached:document.querySelectorAll('*').length,
        body:document.body.children.length,scripts:document.scripts.length,styles:document.styleSheets.length,
        main:Object.values(views).reduce((a,b)=>a+b,0),notes:[...document.querySelectorAll('.pm-bar,.matchres,.pms-ov,.ht-ov,.celebrate,#pm-pill')].map(x=>x.className||x.id)};
    });
    const before=await cdp.send('Runtime.getHeapUsage');
    for(let i=0;i<2;i++)await cdp.send('HeapProfiler.collectGarbage');
    const h=await cdp.send('Runtime.getHeapUsage'), counters=await cdp.send('Memory.getDOMCounters');
    const mib=n=>Math.round(n/10485.76)/100;
    const line={label,...dom,pre:mib(before.usedSize),heap:mib(h.usedSize),...counters,globals:await globals()};
    samples.push(line);console.log('sample',JSON.stringify(line));
  }
  await sample('initial');
  console.log('modules before',await page.evaluate(()=>['shot642','ftflow'].map(k=>[k,!!YG.mods[k]])));
  async function enter(k){
    return page.evaluate(async k=>{
      const b=document.querySelector('#v6rooms button[data-v6room="'+k+'"]');
      const tick=()=>new Promise(requestAnimationFrame);
      const target={today:'.h642',match:'.gm-top',squad:'.sqw',data:'.d642',buy:'.yk-card',rec:'.d642',play:'#view-stand .jg-tabs'}[k];
      if(!b||!b.offsetHeight||b.disabled)throw Error('Missing room button '+k);
      b.click();
      const end=performance.now()+10000;
      for(;;){
        await tick();
        const v=document.getElementById('view-'+YG.state.view);
        if(YG.mods.rooms.currentRoom()===k && !document.getElementById('roomWait') && v?.offsetHeight>0 && v.innerText.trim() && v.querySelector(target)?.offsetHeight>0 && !v.querySelector('.mod-wait')){
          await tick();await tick();
          if(YG.mods.rooms.currentRoom()===k&&v.offsetHeight>0&&v.querySelector(target)?.offsetHeight>0)return YG.mods.rooms.curKey();
        }
        if(performance.now()>end)throw Error('Did not enter '+k+' / '+YG.state.view+' / '+v?.innerText.slice(0,82));
      }
    },k);
  }
  const lapOrder=[...rooms.slice(1),rooms[0]];
  let visitOrder;
  assert.equal(await page.evaluate(()=>YG.mods.rooms.currentRoom()),'today');
  for(let lap=1;lap<=laps;lap++){
    const visits=[];
    for(const k of lapOrder)visits.push(await enter(k));
    if(!visitOrder){visitOrder=visits;console.log('visits',visits.join(' '));}
    else assert.deepEqual(visits,visitOrder);
    if(lap===1||lap===2||lap%5===0||lap===laps)await sample('lap'+lap);
  }
  assert.deepEqual(visitOrder,['game','squad@now','insights','market','lobby','story','now']);
  const results=[...data.recent];
  for(let i=0;i<games;i++){
    const g=schedule[i], day={date:g.date,opp:g.opp,comp};
    // Each held game clock is served to the real poller until seen, including half-time and the whistle.
    await enter('match');
    for(const start of [1,16,33,48,64,87,102,106]){
      ctl({...day,mode:'live',whistle:true,t0:Date.now()/1000,speed:1e6,start,subs:true,
        patch:{next:schedule.slice(i),recent:results}});
      const minute=start<45?start:start<57?45:Math.min(start-12,93);
      await wait(({date,minute})=>{
        const m=YG.state.data?.liveMatch?.match;
        return m?.live&&m.date===date&&parseInt(m.time,10)===minute;
      },{date:g.date,minute});
      const match=await page.evaluate(()=>{const m=YG.state.data.liveMatch.match;return [+m.hs,+m.as,!!m.done];});
      assert.deepEqual(match,[+(minute>=12)+ +(minute>=71),+(minute>=31),minute===93]);
    }
    const next=schedule.slice(i+1), bump=2100000001+i;
    ctl({...day,mode:'idle',bump,res:[2,1],patch:{next,recent:results}});
    await wait(date=>!YG.state.data.liveMatch.match.live&&YG.state.data.recent[0]?.date===date,g.date);
    results.unshift({...g,res:'W',gf:2,ga:1});
    await wait(async date=>{
      await YG.records.flush();
      const rec=JSON.parse(await YG.records.read(YG.careerKey(YG.state.data,'matches'),true)||'{}');
      return rec.list?.some(x=>String(x.date).startsWith(date)&&x.home===YG.state.data.club&&+x.hs===2&&+x.as===1);
    },g.date);
    console.log('game',i+1,g.date);
    await enter('today');
    await page.waitForTimeout(2100);
    await sample('open'+(i+1));
    // Active refs include the latest result while its delayed information is still expected.
    // Remember only weak references so this check cannot itself keep a report alive.
    await page.evaluate(date=>{
      const box=document.querySelector('.matchres[data-gd="'+date+'"]:not(.out)');
      const map=[...document.querySelectorAll('.s642')].find(el=>el._s642?.r?.date?.startsWith(date));
      if(!box?._ffl||!map)throw Error('Missing post-match card or shot map for '+date);
      (window.__r5Old??=[]).push({date,box:new WeakRef(box),map:new WeakRef(map)});
    },g.date);
    for(let t=0;t<8;t++){
      const clicked=await page.evaluate(()=>{
        for(const css of ['.pm-all','.pms-all','.pms-ok','.celebrate:not(.out) .cb-x','.celebrate:not(.out) .tw-x','.pm-next','#ysk-settle .cb-x','#pm-pill']){
          const b=document.querySelector(css);
          if(b?.offsetHeight){b.click();return css;}
        }
        return '';
      });
      if(!clicked)break;
      console.log('closed',clicked);
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(800);
    await sample('game'+(i+1));
  }
  await page.waitForTimeout(8000);
  await sample('rest');
  console.log('modules after',await page.evaluate(()=>['shot642','ftflow'].map(k=>[k,!!YG.mods[k]])));

  const stale=await page.evaluate(()=>window.__r5Old.slice(0,-1).flatMap(x=>
    ['box','map'].filter(k=>x[k].deref()).map(k=>[x.date,k])));
  assert.deepEqual(stale,[],'previous match DOM survived forced GC');

  // No clock interception until all end-to-end measurements are complete.
  await page.evaluate(()=>{
    const check=(ok,why)=>{if(!ok)throw Error(why);};
    const timer=window.setTimeout, wr=window.WeakRef;
    const cards=[],maps=[];
    const q=(make,ms,...args)=>{
      if(ms===4000)return -cards.push(()=>make(...args));
      if(ms>170000&&ms<=180000)return -maps.push(()=>make(...args));
      return timer(make,ms,...args);
    };
    const root=document.createElement('div');
    document.body.append(root);
    const d=YG.state.data, g=d.recent[0];
    const make=()=>{
      const b=document.createElement('div');
      b.innerHTML='<div class="fe"></div>';
      b._fe={d,g};
      YG.mods.ftflow.dock(b);
      check(b.querySelector('.ffl') && cards.length===1,'one result clock');
      return b;
    };
    try{
      window.setTimeout=q;
      for(const support of [wr,undefined]){
        window.WeakRef=support;
        const early=make();
        root.append(early);early.classList.add('out');early.remove();
        cards.shift()();
        check(!cards.length,'closed before first tick');
        const queued=make();
        cards.shift()();
        check(cards.length===1&&!queued._ffl.shown,'waiting behind another card');
        root.append(queued);
        YG.mods.ftflow.dock(queued);
        cards.shift()();
        check(cards.length===1&&queued._ffl.shown,'attached card stays live');
        queued.remove();cards.shift()();
        check(!cards.length,'removed after being shown');
      }
      const r={date:'2027-11-21',home:d.club,away:g.opp,hs:0,as:0,done:true};
      const data={...d,lastMatch:r,gameDate:r.date};
      const slot=document.createElement('div');
      slot.className='s642';root.append(slot);
      const mount=()=>{
        YG.mods.shot642.mount(slot,data,r);
        check(slot._s642?.until>Date.now() && !slot.querySelector('.s642-map').hidden,'shot data pending');
      };
      mount();slot.remove();maps.shift()();
      check(slot._s642.until>0,'detached map ignored');
      root.append(slot);mount();mount();
      maps.shift()();
      check(slot._s642.until>0,'stale expiry after remount');
      maps.shift()();
      check(slot._s642.until===0&&slot.querySelector('.s642-map').hidden,'current map expires');
    }finally{window.setTimeout=timer;window.WeakRef=wr;root.remove();}
  });
  assert.deepEqual(errors,[]);
  assert.equal(results.length,data.recent.length+games);
  assert.deepEqual(samples.at(-1).notes,[]);
  assert.equal(samples.at(-1).view,'now');
  console.log('PASS',laps,'laps',games,'games');
  await ctx.close();
},{data,timeout:390000}).catch(e=>{console.error(e);process.exitCode=1;});
