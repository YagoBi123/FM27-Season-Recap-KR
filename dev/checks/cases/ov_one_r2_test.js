'use strict';
// node dev/checks/cases/ov_one_r2_test.js <live dir> [unused port]
// Browser test against the repository's loopback mock. Uses only a temporary profile.
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const assert = require('node:assert/strict'), cp = require('node:child_process');
const {chromium} = require('playwright');
const run = fs.mkdtempSync(path.join(os.tmpdir(), 'ov1-r2-'));
const live = process.argv[2], port = process.argv[3] || '29474', url = 'http://127.0.0.1:' + port + '/';
const ctl = o => fs.writeFileSync(path.join(run, 'ctl.json'), JSON.stringify(o));
const srv = cp.spawn(process.env.OV_PY || 'python3', [path.join(__dirname, '../../perf/mock/srv.py'),port,live,run],{stdio:'ignore'});
(async()=>{
  let b;
  try {
    ctl({mode:'idle'});
    for (let i=0;i<40;i++) {
      try { if((await fetch(url+'api/version')).ok) break; } catch {}
      await new Promise(resolve=>setTimeout(resolve,200));
    }
    b=await chromium.launch();
    const p=await b.newPage({viewport:{width:1920,height:1080}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>localStorage.setItem('yagobi.whatsnew','9.9.9'));
    await p.goto(url);
    await p.waitForFunction(()=>window.YG?.state?.data && document.querySelector('#view-now .card'),null,{timeout:15000});
    await p.waitForFunction(()=>document.querySelector('#view-now .cols.now3') && window.YG.state.sim && localStorage.getItem('yagobi.ovOne.v1')==='1',null,{timeout:12000});
    assert(await p.evaluate(()=>!YG.mods.infmset && !YG.mods.infmprev && !YG.mods.ovck),'settings or legacy checklist loaded on clean dashboard');
    ctl({mode:'live',start:20,t0:Date.now()/1000,speed:2});
    await p.waitForFunction(()=>window.YG.state.data?.liveMatch?.match?.live,null,{timeout:20000});
    await p.evaluate(()=>document.querySelector('[data-view="game"]').click());
    const selector='#view-game [data-mc-block="table"]';
    await p.waitForSelector(selector+' .gm-rr',{state:'attached',timeout:12000});
    await p.waitForTimeout(1100);
    assert(await p.evaluate(()=>YG.state.view==='game'));
    const result=await p.evaluate(async sel=>{
      const el=document.querySelector(sel), view=document.getElementById('view-game');
      const first=el.firstChild, initial=el.__mcBody, clock=YG.state.data.liveMatch.match.time;
      const getClock=()=>view.querySelector('[data-mc-block="players"] h4 i.mtc-lv')?.textContent;
      const startClock=getClock();
      const changed=new Set();
      const watch=new MutationObserver(list=>list.forEach(m=>changed.add(m.type)));
      watch.observe(el,{childList:true,subtree:true});
      await new Promise(r=>setTimeout(r,1800));
      watch.disconnect();
      return {same:el===view.querySelector('[data-mc-block="table"]') && first===el.firstChild,
        startClock, actual:getClock(), expected:YG.state.data.liveMatch.match.time,
        playerClock:!!startClock && startClock!==getClock() && getClock()==='LIVE '+YG.state.data.liveMatch.match.time,
        timeMoved:clock!==YG.state.data.liveMatch.match.time, tableFilled:!!el.textContent.trim(),
        unchanged:initial===el.__mcBody, mutations:changed.size, blocks:view.querySelectorAll('[data-mc-block]').length};
    },selector);
    assert(result.timeMoved && result.playerClock && result.tableFilled && result.blocks>=2,JSON.stringify(result));
    assert(result.same, 'clock ticks must preserve the table root');
    if (result.unchanged) assert.equal(result.mutations,0);
    const tabs = p.locator('#view-game .dk-ltab');
    const other = tabs.locator('[data-lcol2="other"]');
    if (await other.count()) {
      await other.first().click({timeout:3000});
      await p.waitForSelector('#view-game .dk-oth', {state:'attached', timeout:4000});
      await tabs.locator('[data-lcol2="table"]').first().click({timeout:3000});
      await p.waitForSelector(selector+' .gm-race .gm-rr', {state:'attached', timeout:4000});
      assert.equal(await p.locator(selector+' .gm-race').count(),1);
      result.returnToTable = true;
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',live,'dashboard and full forecast, lazy settings, advancing clock and table',JSON.stringify(result));
  } finally {
    if(b)await b.close();
    srv.kill();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
