module.exports=async(p,a)=>{
  await p.evaluate(()=>YG.mods.yg5.go('lobby'));
  await p.waitForSelector('#y5Rail [data-y5tab="@report"] + [data-y5tab="recap"]');
  const tabs=await p.$$eval('#y5Rail [data-y5tab]',els=>els.map(e=>e.dataset.y5tab));
  a.equal(tabs.filter(k=>k==='recap').length,1);
  a.deepEqual(await p.evaluate(()=>YG.mods.rooms.bridge.strip(['recap','other'])),['recap','other']);
  await p.click('#y5Rail [data-y5tab="recap"]');
  await p.waitForFunction(()=>YG.state.view==='recap'||YG.state.mode==='report');
};
