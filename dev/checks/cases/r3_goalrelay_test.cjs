// Additional coverage for gs / gq. The old note and goal WebViews are gone.
// This test checks what the current main page shows and sends, up to the DLL boundary.
'use strict';
const assert = require('node:assert/strict');
const { withCase } = require('./r2_mock.cjs');
withCase(process.argv[2], async ({url, ctl, context, base}) => {
  const ctx = await context({ viewport: { width: 1600, height: 900 } });
  const errors = [], posts = [];
  ctx.on('weberror', e => errors.push(String(e.error())));
  const page = await ctx.newPage();
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const live = start => ctl({ mode: 'live', infmWord: 'board', start, speed: 1e6, t0: Date.now() / 1000 });
  const settings = { on: true, words: ['board', 'scorer', 'goal'] };
  await ctx.route(url + '/api/infm', route => route.fulfill({ json: settings }));
  await ctx.route(url + '/api/infm/push', route => {
    posts.push(route.request().postDataJSON());
    return route.fulfill({ json: { ok: true } });
  });
  const strips = () => posts.flatMap(p => p.items || []).filter(p => p.id === 'strip');
  const cards = () => posts.filter(p => p.kind === 'fj' && p.card);
  const waitFor = async (fn, name) => {
    for (let i = 0; i < 100 && !fn(); ++i) await wait(100);
    assert(fn(), name);
  };
  await page.goto(url + '/api/version');
  await page.evaluate(() => {
    localStorage.setItem('yagobi.whatsnew', '9.9.9');
    localStorage.setItem('yagobi.v6.tour', '1');
  });
  await page.goto(url + '/');
  await page.waitForFunction(() => window.YG && YG.state?.data?.club);
  await page.evaluate(() => YG.navGo('squad@xi'));
  await page.waitForFunction(() => YG.state.view === 'squad');
  live(5);
  await page.waitForFunction(() => YG.state.view === 'game' && YG.state.mode === 'live' && YG.mods.infm);
  await waitFor(() => posts.some(p => p.items?.some(i => i.id === 'board')), 'board before first goal');
  assert.equal(cards().length + strips().length, 0);

  // sbhero puts the visible line on the scoreboard. The copy under #view-game is hidden.
  const goal = page.locator('#sbSlim .sbh-gs .gs');
  live(12);
  await goal.waitFor({ state: 'visible' });
  const first = await goal.textContent();
  assert.match(first, /1–0.*선제골.*하준 시즌 2호골.*도움 서준.*남은 \d+분/);
  assert.doesNotMatch(first, /승리 확률|% →/);
  await waitFor(() => strips().length && cards().length, 'first goal strip and card');
  const a = strips()[0], c = cards()[0], score = c.card.score;
  assert(a.goalPin && a.ttl > 0 && a.ttl <= 6);
  assert.match(a.sub, /12′.*선제골.*1 – 0/);
  assert.deepEqual([a.line.tab, a.line.name, a.line.score], ['골', '하준', '1:0']);
  assert.deepEqual([score.home, score.away, score.hs, score.as, score.min],
    [base.club, base.next[0].opp, 1, 0, '12']);
  assert.deepEqual([c.who, c.ast, c.goalNo, c.lg.n, c.card.who.last],
    [base.squad[9].name, base.squad[7].name, 1, 2, '하준']);
  await wait(8500);
  assert(await goal.isVisible());
  assert.equal(await goal.textContent(), first);
  assert(!posts.filter(p => p.items).at(-1).items.some(i => i.id === 'strip'), 'expired after six seconds');

  live(31);
  await page.locator('#sbSlim .sbh-gs .gs.bad').waitFor({ state: 'visible' });
  const second = await goal.textContent();
  assert.match(second, /실점.*1–1.*동점골 허용/);
  assert.doesNotMatch(second, /승리 확률|% →/);
  await waitFor(() => strips().some(p => p.line.score === '1:1'), 'equaliser');
  assert.match(strips().at(-1).sub, /31′.*동점골 허용.*1 – 1/);
  assert.equal(strips().at(-1).line.tab, '실점');
  assert(cards().every(p => p.who === base.squad[9].name && p.goalNo === 1));

  // gq/V1: after a VAR reversal the same score with a new incident should fire again.
  const again = await page.evaluate(() => {
    const check = YG.ov3.gwAgain, now = Date.now();
    const test = (state, minute, time) => !!check(state, {
      hInc: minute ? [{ type: '1', time: minute + "'", p: '한 하준' }] : []
    }, true, time);
    const g = {}, h = { chAt: now - 5000, lastMn: 30 }, f = { chAt: now - 3000, lastMn: 62 };
    const first = test(g, 62, now);
    g.chAt = now - 120000; g.lastMn = 62;
    test(h, 0, now); test(f, 0, now);
    return [first, test(g, 62, now), test(g, 75, now), test(h, 30, now),
      test(h, 30, now + 20000), test(f, 75, now), test(f, 75, now + 16000)];
  });
  assert.deepEqual(again, [false, false, true, false, false, false, true]);

  await page.evaluate(() => YG.navGo('squad@xi'));
  await page.waitForFunction(() => YG.state.view === 'squad');
  await page.reload();
  await page.waitForFunction(() => window.YG && YG.state?.data?.liveMatch?.match?.live);
  await wait(2500);
  assert.notEqual(await page.evaluate(() => YG.state.view), 'game');
  const fresh = await ctx.newPage();
  const count = strips().length + cards().length;
  await fresh.goto(url + '/');
  await fresh.waitForFunction(() => window.YG && YG.state?.view === 'game' && YG.mods.infm);
  await wait(2500);
  assert.equal(strips().length + cards().length, count, 'no replay on joining a live match');
  assert.deepEqual(errors, []);
  console.log('PASS live auto-open, visible lines, scorer and assist, strip expiry, VAR, reload and fresh tab');
}).catch(e => { console.error(e); process.exitCode = 1; });
