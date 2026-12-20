'use strict';
const judge=require('./r2judge.cjs'), puzzle=require('./r2puzzle.cjs'), watch=require('./r2watch.cjs');
module.exports=async function core(p,a) {
  const go=view=>p.evaluate(view=>YG.showView(view),view);
  const api=id=>p.evaluate(id=>YG.mods.round2.open(id),id);
  const click=id=>p.locator('[data-r2open='+id+']').first().click();
  const close=()=>p.keyboard.press('Escape');
  const balance=()=>p.evaluate(()=>YG.ybx_.wallet());
  const start=await balance();
  for (const id of ['eye','vote','duel','cup','relay','half','youth','fax']) a.equal(await api(id),false,id);
  await judge.seed(p);
  await puzzle.seed(p);
  await go('cards');
  await p.waitForSelector('[data-r2-door=cards] button');
  a.equal(await p.locator('[data-r2-door=cards] button').count(),5);
  await click('eye');
  await p.locator('#r2-stage[data-page=eye]').waitFor();
  await p.click('[data-r2tab=vote]');
  await p.waitForSelector('[data-r2buy=vote]');
  await close();
  await p.locator('#r2-stage').waitFor({state:'detached'});
  for (const [view,feature] of [['matches','duel'],['youth','youth'],['market','fax']]) {
    await go(view);
    if (view==='matches') {
      await p.click('#y5Match [data-r2summary]');
      await p.click('[data-r2tab=duel]');
    } else await p.click('[data-r2-door='+view+'] [data-r2open='+feature+']');
    await p.locator('#r2-stage[data-page='+feature+']').waitFor();
    await close();
  }
  await watch.seed(p,'half');
  await go('cards');
  await p.click('[data-r2-door=cards] [data-r2open=half]');
  await p.click('[data-r2w-action=half]');
  await p.click('[data-r2tab=youth]');
  a.equal(await p.locator('[data-r2buy]').count(),0);
  a.equal(await p.locator('[data-r2tab=vote]').count(),0);
  a.equal(await p.locator('[data-r2tab=duel]').count(),0);
  await close();
  a.equal(await balance(),start);
  await p.evaluate(()=>{ YG.state.data.liveMatch={scores:[]};localStorage.removeItem('yagobi.r2watch'); });
  const buy=async id=>{
    a.ok(await api(id));
    if(id==='fax') await p.click('[data-pz-mode=extra]');
    const b=p.locator('[data-r2buy='+id+']');
    await b.click();
    await p.waitForFunction(id=>YG.ybx_.shop()?.x3?.r2?.[id]===1,id);
    a.equal(await b.count(),0);
    await close();
  };
  await buy('fax');
  a.equal(await balance(),start-300000);
  for (const id of ['youth','vote','duel']) await buy(id);
  a.equal(await balance(),start-2700000);
  const saved=await p.evaluate(()=>{
    const Y=YG,d=Y.state.data,x=Y.shop.__x,book=Y.loadJson(x.bridge.key());
    const rights=(x.bridge.shared()?book:book.shop).x3.r2;
    d.season='2029/30';
    x.ensure();
    return [rights,Y.ybx_.shop().x3.r2];
  });
  for(const rights of saved) a.deepEqual(rights,{fax:1,youth:1,vote:1,duel:1});
};
module.exports.beforeModules=async(p,a)=>{
  a.deepEqual(await p.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname)
    .filter(n=>/^\/(mod|v6)-(round2|r2(?:judge|puzzle|watch|cup|signal))\./.test(n))),[]);
  a.equal(await p.evaluate(()=>!!YG.mods.round2),false);
};
