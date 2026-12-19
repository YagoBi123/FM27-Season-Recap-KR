module.exports=async(p,a)=>{
  const open=async()=>{
    await p.evaluate(()=>YG.mods.yg5.go('story'));
    await p.waitForSelector('#view-story > #y5Lounge:last-child [data-y5l-fold]');
    a.ok(await p.$eval('#y5Lounge',el=>[...el.parentElement.children].some(n=>
      n!==el && n.offsetHeight && n.textContent.trim() && n.getBoundingClientRect().bottom<=el.getBoundingClientRect().top+1)));
  };
  await open();
  await p.click('[data-y5l-fold]');
  await p.evaluate(()=>YG.mods.yg5.go('now'));
  await p.waitForSelector('#y5Desk');
  await open();
  a.equal(await p.getAttribute('[data-y5l-fold]','aria-expanded'),'false');
  await p.reload();
  await p.waitForSelector('#y5Rail');
  await open();
  a.ok(await p.$eval('#y5Digest',el=>el.hidden));
  await p.click('[data-y5l-fold]');
  await p.waitForSelector('#y5Digest:not([hidden])');
};
