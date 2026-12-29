'use strict';
// node dev/checks/cases/ov_one_r2_test.js <live dir>
// Browser test against the repository's loopback mock. Uses only a temporary profile.
const assert = require('node:assert/strict'), { withCase, fixture } = require('./r2_mock.cjs');
const live = process.argv[2];
// mock/srv.py needs twelve teams besides ours for the three live fixtures.
const data = fixture();
for (const team of ['은하','동백','연꽃','물결','한울','미리내']) {
  const pos=data.table.length+1, drawn=14-pos;
  data.table.push({team,pos,mine:false,played:8,won:0,drawn,lost:8-drawn,points:drawn,gf:6,ga:pos,gd:6-pos});
}
data.status.size=data.table.length;
withCase(live, async ({ browser: b, url, ctl }) => {
    ctl({mode:'idle'});
    const p=await b.newPage({viewport:{width:1920,height:1080}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    // Since big-pitch-v1 the default cast desk has no players clock. Select the desk this test covers.
    await p.addInitScript(()=>{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.mclay2','grid');});
    await p.goto(url);
    await p.waitForFunction(()=>window.YG?.state?.data && document.querySelector('#view-now .card'),null,{timeout:15000});
    await p.waitForFunction(()=>document.querySelector('#view-now .cols.now3') && window.YG.state.sim && localStorage.getItem('yagobi.ovOne.v1')==='1',null,{timeout:12000});
    assert(await p.evaluate(()=>!YG.mods.infmset && !YG.mods.infmprev && !YG.mods.ovck),'settings or legacy checklist loaded on clean dashboard');
    ctl({mode:'live',start:20,t0:Date.now()/1000,speed:2,others:1});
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
    assert.equal(result.mutations,0,'clock-only updates must not replace table children');
    const tabs = p.locator('#view-game .dk-ltab');
    const other = tabs.locator('[data-lcol2="other"]');
    assert.equal(await other.count(),1);
    await other.first().click({timeout:3000});
    await p.waitForSelector('#view-game .dk-oth', {state:'attached', timeout:4000});
    await tabs.locator('[data-lcol2="table"]').first().click({timeout:3000});
    await p.waitForSelector(selector+' .gm-race .gm-rr', {state:'attached', timeout:4000});
    assert.equal(await p.locator(selector+' .gm-race').count(),1);
    result.returnToTable = true;
    assert.deepEqual(errors,[]);
    console.log('PASS',live,'dashboard and full forecast, lazy settings, advancing clock and table',JSON.stringify(result));
}, {data}).catch(e=>{console.error(e);process.exitCode=1;});
