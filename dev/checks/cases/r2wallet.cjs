'use strict';
const setup=require('./round2_test.js'), puzzle=require('./r2puzzle.cjs'), judge=require('./r2judge.cjs');
module.exports=async function wallet(p,a){
  const open=async page=>{
    await puzzle.seed(page,'youth');
    a.ok(await page.evaluate(()=>YG.mods.round2.open('youth')));
  };
  const value=page=>page.evaluate(()=>{
    const Y=YG,x=Y.shop.__x,b=Y.loadJson(x.bridge.key()),s=x.bridge.shared()?b:b.shop;
    return [(s.earned-s.spent)/x.CUR.per,!!s.x3?.r2?.youth,s.x3?.log?.filter(r=>r.k==='r2.youth').length||0];
  });
  const click=async page=>{
    await page.click('[data-r2buy=youth]');
    await page.waitForFunction(()=>!document.querySelector('#r2-stage') || !!document.querySelector('.r2-status')?.textContent);
  };
  await open(p);
  const start=await value(p);
  for (const mode of ['preview','archive','match','stale','short','write']) {
    await open(p);
    await p.evaluate(mode=>{
      const d=YG.state.data;
      if (mode==='match') d.liveMatch={match:{live:true,done:false}};
      if (mode==='stale') d.youth.players[3].foot=null;
      if (mode==='preview' || mode==='archive') d[mode]=true;
      if (mode==='write') {window.r2save=YG.saveJson; YG.saveJson=()=>false;}
      if (mode==='short') {d.youth.players.pop();}
    },mode);
    await click(p);
    a.deepEqual(await value(p),start,mode);
    await p.evaluate(()=>{
      const d=YG.state.data;delete d.preview;delete d.archive;d.liveMatch={scores:[]};
      if(window.r2save) YG.saveJson=window.r2save;
      YG.mods.round2.close();
    });
  }
  const other=await p.context().newPage();
  const errors=[]; other.on('pageerror',e=>errors.push(e.message));
  try {
    other.setDefaultTimeout(12000);
    await other.goto(p.url());
    await other.waitForFunction(()=>window.YG?.state.data?.club && YG.mods.yg5);
    await setup(other);
    await open(other);
    await open(p);
    await Promise.all([click(p),click(other)]);
    const paid=[start[0]-800,true,1];
    a.deepEqual(await value(p),paid);
    a.deepEqual(await value(other),paid);
    a.deepEqual(errors,[]);
    await other.reload();
    await other.waitForFunction(()=>window.YG?.state.data?.club && YG.mods.yg5);
    await setup(other);
    await open(other);
    a.equal(await other.locator('[data-r2buy]').count(),0);
    a.deepEqual(await value(other),paid);
  } finally {await other.close();}
  // Spending down another rule's balance must disable checkout without a debit.
  await judge.seed(p);
  a.ok(await p.evaluate(()=>YG.shop.__x.bridge.store(s=>{s.spent=s.earned-100000;})));
  await p.evaluate(()=>YG.mods.round2.open('vote'));
  await p.waitForSelector('[data-r2buy=vote]');
  a.equal(await p.locator('[data-r2buy=vote]').isDisabled(),true);
  a.match(await p.locator('.r2-check').innerText(),/700Y 부족/);
  a.deepEqual(await value(p),[100,true,1]);
};
