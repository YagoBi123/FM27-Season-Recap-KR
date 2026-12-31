'use strict';
// node dev/checks/cases/r10_save.cjs <edition/live> [save|all]
// One in-memory browser profile. Drop the final window without an explicit
// records flush at both 31' and full time. No actual game or host is attached.
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase,fixture,club,opp,comp}=require('./r2_mock.cjs');
const live=path.resolve(process.argv[2]),data=fixture(),date=data.gameDate,id=[date,club,opp].join('|');
const all=process.argv[3]==='all',first='푸른달|2027-07-01';
data.career=first;data.squad[9].goals=15;
withCase(live,async({url,context,ctl})=>{
 const ctx=await context(),files=new Map(),errors=[];
 require('./r6_lean.cjs')(live,files);
 for(const f of ['mod-minilean.js','mod-ovlean.js'])await ctx.route(url+'/'+f+'*',r=>r.fulfill({contentType:'text/javascript',body:files.get(f)}));
 await ctx.route('**/favicon.ico',r=>r.fulfill({status:204}));
 await ctx.addInitScript(all=>{
  window.chrome=window.chrome||{};chrome.webview={postMessage(){},addEventListener(){}};window.__ovHot=2;
  if(localStorage.getItem('yagobi.overlay'))return;
  localStorage.setItem('yagobi.pop.whatsnew','off');
  localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,chat:true}));
  localStorage.setItem('yagobi.shopmode',all?'all':'save');
  localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true,play:true,pred:true,mission:true,don:true,coin:true}));
 },all);
 let career=first,bump=0;
 const step=n=>ctl({mode:'live',date,opp,comp,career,bump:++bump,speed:1e8,t0:Date.now()/1000,start:n+(n>45?12:0),whistle:n===93,
  period:n===93?'FullTime':n===45?'HalfTime':n>45?'SecondHalf':'FirstHalf'});
 const idle=result=>ctl({mode:'idle',career,date,opp,comp,bump:++bump,res:result?[2,1]:undefined});
 async function open(kind='main'){
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(18000);
  await p.setViewportSize({width:{main:1360,side:372,ov:450}[kind],height:820});
  await p.goto(url+'/'+({main:'',side:'?mini=1&side=1',ov:'?overlay=1'}[kind]));
  await p.waitForFunction(()=>window.YG?.state?.data?.career);
  return p;
 }
 async function close(p){await p.goto(url+'/api/version');await p.close();}
 const leader=p=>p.waitForFunction(id=>{const c=YG.ybx_?.C();return c?.id===id&&YG.ybx_.lead()&&!c.syncAt&&c.prev;},id);
 const match=(p,n)=>p.waitForFunction(({id,n})=>{const c=YG.ybx_?.C();return c?.id===id&&c.prev&&c.snap?.min===n+1;},{id,n});
 const advance=async(p,n)=>{step(n);await match(p,n);};
 const read=p=>p.evaluate(async({id,all})=>{
  const y=YG,d=y.data();await y.records.flush();
  const get=async k=>JSON.parse(await y.records.read(k,true)||'{}');
  const f=await get('yagobi.fanclub.'+d.career),s=all?await get('yagobi.shopall'):f.shop;
  const g=y.loadJson(y.careerKey(d,'donmission')+'.'+encodeURIComponent(d.club),{})?.games||[];
  return {career:d.career,paid:Object.keys(f?.paid||{}),count:s?.log?.length,amount:s?.sea?.[d.season],
   last:s?.last?.id,slips:s?.betLog?.length,won:s?.ybE,earned:s?.earned,spent:s?.spent,
   mission:g.filter(x=>x.id===id).map(x=>x.r),best:y.loadJson(y.careerKey(d,'fcjoin'),{})?.best};
 },{id,all});
 async function settled(){
  idle(true);const p=await open();
  await p.waitForFunction(()=>YG.data()?.lastMatch?.done);
  await p.waitForFunction(id=>{const d=YG.data();return YG.loadJson(YG.careerKey(d,'donmission')+'.'+encodeURIComponent(d.club),{})?.games?.some(g=>g.id===id);},id)
   .catch(async e=>{console.error('missing mission',await read(p));throw e;});
  return p;
 }
 const room=p=>p.evaluate(()=>{const y=YG,c=y.ybx_.C();return {bet:y.ybx_.shop().bet?.id,goal:c.prev.fanGoals?.us1?.row,
  best:y.fcJoin?._store(c)?.best,asks:c.prev.askN||0,missions:c.prev.missions?.map(x=>x.k),restored:!!c.restored};});
 try{
  idle();let main=await open();await advance(main,0);await leader(main);
  await main.waitForFunction(()=>YG.ybx_.C().prev.missions?.some(m=>m.k==='first'));
  const odds=await main.evaluate(()=>{
   const y=YG,c=y.ybx_.C();c.pp={pick:'w',amt:10000};
   const b=document.createElement('button');b.dataset.fcbet='1';document.body.appendChild(b);b.click();b.remove();
   return y.ybx_.shop().bet?.odds;
  });
  assert(odds>1);
  let side=await open('side'),ov=await open('ov');
  await match(side,0);await ov.waitForSelector('.ovf-say [data-ovsay]');
  await advance(main,12);
  await ov.waitForSelector('.ovf-say [data-ovsay="mash"]');
  await ov.evaluate(()=>{const b=document.querySelector('[data-ovsay="mash"]');for(let n=0;n<17;n++)b.click();});
  await close(ov);await main.waitForFunction(()=>YG.fcJoin._store(YG.ybx_.C()).best===17);
  const a=await room(main);console.log('main',a);assert.equal(a.bet,id);assert(a.goal);assert.equal(a.best,17);
  await close(main);await leader(side);await advance(side,24);
  const b=await room(side);console.log('side',b);
  assert.equal(b.bet,id);assert(b.goal);assert.equal(b.best,17);assert(b.asks>=a.asks);
  await advance(side,31);
  await side.waitForFunction(()=>YG.ybx_.C().prev.fanGoals?.them1);
  console.log('pending on close',await side.evaluate(()=>YG.ybx_.C().q.filter(j=>j.sys==='conc').length));
  await close(side);assert.equal(ctx.pages().length,0);
  step(36);main=await open();await leader(main);await match(main,36);
  await main.waitForFunction(()=>YG.fcJoin);
  await main.waitForFunction(()=>YG.ybx_.C().prev.fanGoals?.them1?.row).catch(async e=>{
   console.error('missing equaliser',await main.evaluate(()=>{const c=YG.ybx_.C(),g=c.prev.fanGoals?.them1;
    return [c.snap.us,c.snap.ts,Date.now()-g?.meta.at,g?.cut,g?.row,c.q.map(j=>j.sys)];}));
   throw e;
  });
  assert.equal(await main.evaluate(()=>YG.ybx_.C().msgs.filter(m=>m.sys==='conc').length),1);
  const c=await room(main);console.log('reopened',c);assert.equal(c.bet,id);assert(c.goal);assert.equal(c.best,17);
  assert(c.restored);assert(c.asks>=b.asks);assert.equal(c.missions[0],'first');
  side=await open('side');ov=await open('ov');await match(side,36);await match(ov,36);
  await close(side);await close(main);await leader(ov);
  await advance(ov,44);await advance(ov,45);
  await ov.waitForFunction(()=>YG.fcJoin?._day(YG.ybx_.C()).cur?.m==='quiz',null,{timeout:55000});
  const ht=await room(ov);console.log('half',ht);assert(ht.asks>0&&ht.asks<=4);
  await advance(ov,46);await ov.waitForSelector('.ovf-say [data-ovsay^="j:z:"]');
  main=await open();await leader(main);await main.waitForFunction(()=>YG.fcJoin?._day(YG.ybx_.C()).cur?.v);
  const next=await room(main);console.log('after HT handoff',next);
  assert.equal(next.asks,ht.asks);assert.equal(next.best,17);
  await ov.locator('.ovf-say [data-ovsay^="j:z:0:"]').evaluate(b=>b.click());
  await main.waitForFunction(()=>YG.fcJoin._day(YG.ybx_.C()).cur?.m==='res');
  await close(ov);for(const n of [56,71,80,89])await advance(main,n);
  side=await open('side');await match(side,89);await close(main);await leader(side);
  await advance(side,93);await side.waitForFunction(()=>YG.ybx_.C().over);await close(side);
  main=await settled();
  const pay=await read(main);console.log('paid',pay);
  assert.deepEqual(pay.paid,[id]);assert.equal(pay.count,1);assert.equal(pay.last,id);
  assert(pay.amount>0);assert.equal(pay.slips,1);assert.equal(pay.won,Math.round(10*(odds-1))*1000);
  assert.equal(pay.mission.length,1);assert.equal(pay.best,17);
  // Same start date and either a standard suffix chain or a genuine rename
  // linked explicitly by the manager. Never silently merge unrelated saves.
  career=all?'햇살|2027-07-01':'푸른달 (v02) (v03)|2027-07-01';idle();
  await main.waitForFunction(c=>YG.data()?.careerRaw===c,career);
  if(all){
   await main.evaluate(()=>new Promise(ok=>YG.loadMod('cidpick',ok)));
   assert(await main.evaluate(()=>YG.mods.cidpick.open(YG.data())));
   await main.locator('#cpk .cpk-r:not(.on)').filter({hasText:'푸른달'}).first().click();
   await main.locator('#cpk [data-cpk="go"]').click();
   await main.waitForEvent('domcontentloaded');
  }
  await main.waitForFunction(c=>window.YG?.data()?.career===c,first);
  await advance(main,0);await leader(main);assert(await main.evaluate(()=>!!YG.ybx_.C().rep));
  for(const n of [12,31,45,46,71,89,93])await advance(main,n);
  await main.waitForFunction(()=>YG.ybx_.C().over);await close(main);
  main=await settled();const replay=await read(main);console.log('replay',replay);
  assert.deepEqual(replay,pay);assert.deepEqual(errors,[]);
  await close(main);console.log('PASS restart, three windows + linked replay',all?'all':'save');
 }finally{await ctx.close();}
},{data,timeout:200000}).catch(e=>{console.error(e);process.exitCode=1;});
