// node dev/checks/cases/yb_records_test.js <live dir> 28701
// A fresh mock wallet. The live entry and settlement routes are covered in yb/ybx/coin_test.js.
require('./yb_cup.cjs')(async function history(page, assert) {
  const summary = await page.evaluate(() => {
    const {H, shop, d, check} = cup;
    const s = shop(), date = '2028-10-23', old = '2026/27', season = d.season, wallet = H.wallet();
    const add = (i, res, patch) => H.record(s, Object.assign({
      kind: 'b', day: date, sea: season, id: date + '|' + i, at: i, comp: 'FA컵', cup: true,
      match: d.club + ' vs <테스트>', pick: '무승부', odds: 3.5, amt: 10000, win: res === 'w' ? 25000 : 0, res
    }, patch));
    delete s.ybBook;
    s.ttLog = [{id: 'pre|2026-10-02', at: 3, sea: old, legs: [{h: '홈', a: '원정', k: 1}], odds: 2.5, amt: 10000, co: 4000, res: 'c'}];
    s.betLog = [{day: '2026-10-04', sea: old, opp: '원정', pick: 'w', res: 'w', q: 1, amt: 10000, odds: 2}];
    s.ybX = {old: {[old]: {n: [2, 0, 20000, 0]}}};
    const original = JSON.stringify([s.ttLog, s.betLog, s.ybX]);
    const initial = H.records();
    check(initial.all.legacy && initial.all.slips === 4 && initial.all.net === -16 && initial.all.won === 24 && initial.all.staked === 40, 'old totals and cash-out');
    check(H.records().all.slips === 4 && initial.log.length === 2 && initial.log[1].net === -6, 'migration runs once');
    add(4, 'v', {exact: true, upset: true, win: 5000000});
    add(5, 'x');
    check(!H.records().achievements.some(a => a.got), 'no stamps from refunds or migration');
    add(6, 'l');
    for (let i = 7; i <= 11; i++) {
      if (i === 9) add(42, 'v');
      add(i, 'w', {odds: 5, win: 40000, exact: i === 7, upset: i === 8});
    }
    const j = H.records();
    check(j.current.run === 5 && j.current.hits === 5 && j.current.slips === 6 && j.current.net === 190 && j.current.best === 40, 'returns, stake and run');
    check(j.current.won - j.current.staked === j.current.net && j.current.refunds === 3, 'net identity');
    check(['ybFirst','ybCup','ybFive','ybLong','ybBack','ybPlus','ybExact','ybUpset'].every(k => s.ach.hcnt[k] === 1), 'achievement integration');
    check(YG.shop.achPage().includes('컵의 이변'), 'existing achievement list');
    add(11, 'w');
    check(H.records().current.slips === 6, 'same receipt counted once');
    for (let i = 100; i < 240; i++) add(i, 'l');
    check(H.records().log.length === 120 && H.records().all.slips === 150 && s.ach.hcnt.ybCentury === 1 && s.ach.hcnt.ybFive === 1, 'bounded receipts and all-time progress');
    check(JSON.stringify([s.ttLog, s.betLog, s.ybX]) === original && H.wallet() === wallet, 'legacy data intact, stamps award no coins');
    d.season = '2029/30';
    const next = H.records();
    check(next.current.tier.level === 1 && next.current.slips === 0 && next.all.tier.level > 1 && next.seasons.length === 3, 'new season');
    d.season = season;
    s.rev = Date.now(); H.save();
    return [next.all.slips, next.all.net, next.all.run, next.all.tier.level];
  });
  await page.reload();
  await page.waitForFunction(() => !!window.YG?.ybx_?.records && YG.state.data?.club && !!YG.mods.yg5?.go);
  assert.deepEqual(await page.evaluate(() => {
    const a = YG.ybx_.records().all;
    return [a.slips, a.net, a.run, a.tier.level];
  }), summary, 'reload');
  await page.evaluate(() => YG.mods.yg5.go('story'));
  await page.click('[data-y5-record]');
  await page.waitForSelector('#ybrDialog');
  assert.equal(await page.locator('#ybrSlips td b').filter({hasText: '<테스트>'}).count() > 0, true);
  await page.click('[data-ybr-page="1"]');
  assert.match(await page.locator('.ybr-pager span').innerText(), /7–12/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#ybrDialog', {state: 'detached'});
  await page.keyboard.press('Control+k');
  await page.waitForSelector('.yf-ov input');
  await page.keyboard.insertText('야고벳 기록');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#ybrDialog');
});
