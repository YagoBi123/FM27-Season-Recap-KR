'use strict';
// Exercise the real lean overlay in a sibling tab with all game input served by the mock.
module.exports=async function overlay(p,a){
  const v=await require('./r2watch.cjs').seed(p,'relay');
  await p.evaluate(v=>YG.mods.round2.open('relay',v),v);
  await p.click('[data-r2w-action=relay]');
  const data=await p.evaluate(()=>{
    const Y=YG,d=Y.state.data,m=d.liveMatch.match;
    Y.mods.round2.close();
    localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,cap:false,strip:false,when:'match'}));
    localStorage.setItem('yagobi.fanchat',JSON.stringify({ov:false,on:false}));
    Object.assign(m,{period:'SecondHalf',menPeriod:'SecondHalf',time:'62:14',playing:'True',overview:'False',highlight:'True',replay:'False'});
    m.hMen[8].gone=true;
    const q=d.squad.find(x=>x.id===1021);
    m.hMen.push({id:q.id,name:q.name,no:q.number,on:62});
    m.hInc=[{p:m.hMen[8].name,p2:q.name,time:'62',type:'Substitution'}];
    return {match:m,edition:d.ai?.edition};
  });
  const tab=await p.context().newPage(),errors=[];
  tab.on('pageerror',e=>errors.push(e.message));
  tab.setDefaultTimeout(15000);
  let version=700;
  const base={...require('../../livetest/live_bradford_scout.json'),ai:{edition:data.edition},liveMatch:{match:data.match,scores:[]}};
  try {
    await tab.route('**/api/version*',r=>r.fulfill({json:{version:++version,flags:{n:version,h:1,p:1,o:0,r:0}}}));
    await tab.route('**/api/live*',r=>r.fulfill({json:{...base,version}}));
    await tab.goto(p.url()+'?overlay=1');
    const line=tab.locator('#ovHead [data-r2chip]');
    await line.waitFor();
    a.equal(await tab.evaluate(()=>window.__ygEntry),'/mod-ovlean.js');
    a.match(await line.innerText(),/Pointon → Walker/);
    a.equal(await line.locator('button').count(),0);
    a.equal(await tab.locator('#r2-stage,[data-r2buy]').count(),0);
    a.equal(await line.count(),1);
    data.match.replay='True';
    await line.waitFor({state:'detached'});
    a.deepEqual(errors,[]);
  } catch(e) {
    console.error(await tab.evaluate(()=>[window.__ygEntry,window.YG?.state?.data?.liveMatch?.match?.period,
      document.querySelector('#ovHead')?.innerHTML,Object.keys(window.YG?.mods||{}),!!localStorage.getItem('yagobi.r2watch')]),errors);
    throw e;
  } finally { await tab.close(); }
};
