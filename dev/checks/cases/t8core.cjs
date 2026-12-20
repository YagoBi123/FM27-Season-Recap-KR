// Checks the actual navigation surfaces and the score-leg evidence kept after settlement.
'use strict';
const deck = require('./t8deck.cjs');
const shop = require('./t8shop.cjs');
const goals = require('./t8goals.cjs');

async function beforeModules(page, assert) {
  assert.deepEqual(await page.evaluate(() => performance.getEntriesByType('resource')
    .map(e => new URL(e.name).pathname).filter(s => /^\/(?:v6|mod)-(?:top8|t8)/.test(s))), []);
  assert.equal(await page.evaluate(() => !!YG.mods.top8),false);
}

async function core(page, assert) {
  const current = id => page.locator('#t8-stage[data-page="'+id+'"]');
  const go = id => page.evaluate(id => YG.showView(id),id);
  const first = await page.evaluate(async () => {
    const api = YG.mods.top8, results = [];
    for (const id of ['duo','ten','quiz','pick','pair','stitch']) results.push(await api.open(id));
    return results;
  });
  assert.deepEqual(first,[false,false,false,false,false,false]);
  await go('cards');
  const album = page.locator('[data-t8-door="cards"]');
  await album.locator('[data-t8-open="swap"]').waitFor();
  assert.equal(await album.locator('button').count(),1);
  await deck.seed(page);
  await shop.seed(page);
  await goals.seed(page);
  const balance = await page.evaluate(() => YG.ybx_.wallet());
  await go('deck');
  await page.click('[data-t8-door=deck] [data-t8-open=quiz]');
  await current('quiz').waitFor();
  assert.equal(await page.locator('#t8-stage [data-t8-tab]').count(),7);
  await page.click('[data-t8-tab=swap]');
  await current('swap').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#t8-stage').waitFor({state:'detached'});
  await go('cards');
  for (const id of ['swap','duo','ten','quiz','pick']) await album.locator('[data-t8-open="'+id+'"]').waitFor();
  await go('ach');
  const link = page.locator('[data-t8-ten="Bobby Pointon"] .t8-link');
  await link.click();
  await current('ten').waitFor();
  assert.match(await page.locator('#t8-content').innerText(), /Pointon/);
  await page.locator('.t8g-game [data-ycard]').first().click();
  await page.click('[data-t8-from-card]');
  await current('duo').waitFor();
  await page.click('.t8-x');
  await page.click('.yc-ov .tw-x');
  await page.click('[data-t8-door=ach] [data-t8-open=ten]');
  await current('ten').waitFor();
  await page.click('.t8-x');
  await page.evaluate(() => YG.ybRecords());
  await page.click('[data-t8-pick] .t8-link');
  await current('pick').waitFor();
  await page.locator('#t8-content [data-mcsel]').first().click();
  await page.waitForFunction(() => YG.state.mcSel === goalSeed.line.fixture);
  assert.equal(await page.locator('#ybrDialog, #t8-stage').count(),0);
  await page.evaluate(() => YG.shop.open());
  for (const id of ['pair','stitch','duo']) {
    await page.click('[data-t8-shop] [data-t8-open="'+id+'"]');
    await current(id).waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#t8-stage').waitFor({state:'detached'});
    await page.locator('#ys2').waitFor();
  }
  await page.click('#ys2 [data-do=close]');
  assert.equal(await page.evaluate(() => YG.ybx_.wallet()),balance);

  const result = await page.evaluate(() => {
    const {start,place,live,slip,X,H,d,check} = cup;
    const rows = [];
    for (const [date,outcome] of [['2029-04-26','w'],['2029-05-03','l'],['2029-05-10','v']]) {
      const g = start(date), name = X._m().top, stake = place('S#1');
      const hMen = outcome === 'v' ? [] : [{name,goals:outcome === 'w' ? 1 : 0,minutes:90,rating:7}];
      live(g,{done:true,period:'FullTime',time:'90:00',hs:1,as:0,hMen});
      X.tick(d);
      const log = H.records().log, q = log[0];
      check(slip().done && q.res === outcome && q.day === date, 'Unexpected scorer settlement ' + JSON.stringify(q));
      check(outcome === 'v' ? !q.scorer && !q.fixture : q.scorer === name && q.fixture === stake.fid,'Scorer evidence');
      X.tick(d);
      check(H.records().log.length === log.length,'Duplicate scorer after replay');
      rows.push(q);
    }
    return rows.map(q=>q.scorer || null);
  });
  assert.deepEqual(result,['Bobby Pointon','Bobby Pointon',null]);
}
module.exports = core;
module.exports.beforeModules = beforeModules;
