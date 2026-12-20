'use strict';
// Bradford mock. No FM process or HTTP action is needed by either watch feature.
async function seed(page,id) {
  return page.evaluate(id=>{
    const d = YG.state.data, half = id==='half';
    localStorage.removeItem('yagobi.r2watch');
    const cards = YG.cardsAll(d);
    const hMen = d.squad.slice(0,11).map(p=>{
      const key = 'r2mock-'+p.id;
      if (!cards.list.some(c=>c?.k===key)) cards.list.push({id:p.id,k:key,n:p.name,sea:d.season,club:d.club,t:'base',ovr:72,pos:p.pos,st:p.stats});
      return {id:p.id,name:p.name,no:p.number,cross:p.id===1004?2:p.id===1001?4:0,shots:1,keyPasses:0};
    });
    YG.saveJson(YG.careerKey(d,'cards'),cards);
    d.color = '#762038';
    d.liveMatch = {match:{live:true,done:false,home:d.club,away:'위건',date:d.gameDate,comp:d.division,mineHome:true,
      time:half?'45:00':'00:00',period:half?'HalfTime':'PreMatch',menPeriod:half?'HalfTime':'PreMatch',
      hs:half?'1':'0',as:half?'1':'0',playing:'False',hMen,hInc:[]}};
    return half ? {a:'1004',b:'1001',metric:'cross'} : {player:'1008'};
  },id);
}

module.exports = async function test(page,assert) {
  const open = async id=>{
    const v = await seed(page,id);
    assert.equal(await page.evaluate(([id,v])=>YG.mods.round2.open(id,v),[id,v]),true);
    await page.waitForSelector('#r2-stage[data-page='+id+']');
  };
  const click = id=>page.locator('[data-r2w-action='+id+']').click();
  await open('relay');
  assert.equal(await page.locator('[data-r2wp]').count(),11);
  await page.locator('[data-r2wp="1001"]').click();
  assert.match(await page.locator('.r2w-card b').textContent(),/Halliday/);
  await page.locator('[data-r2wp="1008"]').click();
  await click('relay');
  assert.match(await page.evaluate(()=>YG.mods.r2watch.tick(YG.state.data)),/Pointon/);
  await click('stop');
  assert.equal(await page.evaluate(()=>localStorage.getItem('yagobi.r2watch')),null);
  await click('relay');
  const relay = await page.evaluate(()=>{
    YG.mods.round2.close();
    const d = YG.state.data, m = d.liveMatch.match, W = YG.mods.r2watch;
    const t = ()=>W.tick(d), p = m.hMen.find(x=>x.id===1008);
    const inPlayer = id=>{
      const q = d.squad.find(x=>x.id===id), x = {name:q.name,id,no:q.number};
      m.hMen.push(x); return x;
    };
    Object.assign(m,{period:'SecondHalf',time:'62:14',playing:'True'});
    p.gone = true;
    const b = inPlayer(1021), c = inPlayer(1011);
    m.hMen[1].gone = true;
    const result = [t()];
    m.hInc = [{p:p.name,p2:b.name,type:'Substitution',time:'62'}, {p:p.name,p2:c.name,type:'Substitution',time:'62'}];
    result.push(t());
    m.hInc[1].p = m.hMen[1].name;
    m.hInc[0].type='999'; result.push(t());
    m.hInc[0].type='Substitution';
    b.id=null; result.push(t()); b.id=1021;
    m.hInc[0].slice='290'; m.cs=285; result.push(t()); m.cs=290;
    m.replay='True'; result.push(t());
    m.replay='False'; result.push(t());
    const e = inPlayer(1014);
    b.gone = true;
    m.hInc.push({p:e.name,p2:b.name,type:'교체',time:'78'});
    m.time='78:14'; result.push(t());
    e.red = true; result.push(t());
    m.done = true; result.push(t(),localStorage.getItem('yagobi.r2watch'));
    return result;
  });
  assert.deepEqual(relay,['','','','','','','관전 카드 · Pointon → Walker','관전 카드 · Walker → Cartwright','','',null]);
  await open('half');
  assert.deepEqual(await page.locator('.r2w-card span').allTextContents(),['전반 크로스 2회','전반 크로스 4회']);
  await page.locator('[data-r2wm=shots]').click();
  assert.match(await page.locator('.r2w-card span').first().textContent(),/슈팅 1회/);
  await page.locator('[data-r2wm=cross]').click();
  await click('half');
  const results = await page.evaluate(()=>{
    YG.mods.round2.close();
    const d = YG.state.data, m = d.liveMatch.match, a=m.hMen[4], b=m.hMen[1], W=YG.mods.r2watch;
    const t=()=>W.tick(d), res=[t()];
    Object.assign(m,{period:'SecondHalf',time:'58:09',playing:'True'});
    a.cross=3; b.cross=7;
    res.push(W.tick({...d,career:'other'}),t());
    a.gone=true; res.push(t());
    a.cross=7; b.cross=9; res.push(t());
    b.cross=8; res.push(t());
    b.cross=10; res.push(t());
    const ids=()=>W.items({d,cards:YG.cardsAll(d)}).map(x=>x.id);
    res.push(ids());
    m.period='HalfTime';
    m.menPeriod='FirstHalf'; res.push(ids()); m.menPeriod='HalfTime';
    for (const p of m.hMen) {delete p.cross; delete p.shots; delete p.keyPasses;}
    res.push(ids());
    b.cross=0; m.hMen[3].cross=0;
    res.push(ids());
    Object.assign(m,{mineHome:false,home:'위건',away:d.club,aMen:m.hMen,hMen:[]});
    res.push(ids());
    m.aMen[1].id=null;
    res.push(ids());
    return res;
  });
  assert.deepEqual(results,['후반 크로스 · Byrne 0 / Halliday 0','','후반 크로스 · Byrne 1 / Halliday 3',
    '후반 크로스 · Byrne 1 (종료) / Halliday 3','후반 크로스 · Byrne 1 (종료) / Halliday 5','','',[],[],[],['half'],['half'],[]]);
};
module.exports.seed=seed;
