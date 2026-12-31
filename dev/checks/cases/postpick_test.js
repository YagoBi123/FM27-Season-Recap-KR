// 커뮤니티 글 항목 고르기 (post-pick-v1). usage: node postpick_test.js <live dir> [port] → exit 0 = all pass. SHOT=<prefix> saves pictures.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27311), U = 'http://127.0.0.1:' + PORT, RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'postpick-'));
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8')), CAR = '"글 시험"|잉글랜드 - 2026년/7월/1일';
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, speed: 5, start: 5, career: CAR, club: BASE.club, season: BASE.season, date: BASE.gameDate, gdate: BASE.gameDate, bump: 2, patch: { liveMatch: { scores: [] } } }));
const rows = [], ok = (id, c, m) => rows.push([id, !!c, m || '']);
(async () => {
  const srv = cp.spawn('python3', [path.resolve(__dirname, '../../perf/mock/srv.py'), String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await new Promise(r => setTimeout(r, 250)); }
  const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: 1600, height: 900 } }), pg = await c.newPage(); pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto(U + '/'); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.gameDate, null, { timeout: 20000 });
  const open = () => pg.evaluate(() => new Promise(r => YG.loadMod('recappost', () => { YG.mods.recappost.open(YG.state.data); r(); }))), body = () => pg.evaluate(() => YG.mods.recappost._body(YG.state.data));
  await open(); const all = await body(); ok('all-on', /올해의 선수/.test(all) && /선수 \(선발/.test(all) && /다음 시즌/.test(all), 'every part is in by default');
  require('node:assert/strict').equal(await pg.locator('[data-rppart=note]').count(),1,'post part selector missing');
  ok('note-off', await pg.evaluate(() => document.querySelector('[data-rppart=note]').disabled), 'no 한마디 yet: cannot be picked');
  await pg.click('[data-rppart=squad]'); await pg.click('[data-rppart=next]'); let t = await body(); ok('left-out', !/선수 \(선발/.test(t) && !/다음 시즌 목표/.test(t) && /\[사진 4\]/.test(t), '');
  await pg.evaluate(() => { YG.mods.recappost.close(); localStorage.setItem('yagobi.wknote.' + YG.state.data.career, JSON.stringify({ [YG.state.data.season + '|' + YG.state.data.club]: { t: '버틴 시즌' } })); }); await open();
  ok('kept', await pg.evaluate(() => !document.querySelector('[data-rppart=squad]').checked && document.querySelector('[data-rppart=cups]').checked && document.querySelector('[data-rppart=note]').checked), 'the choice is remembered'); ok('note-in', /감독 한마디: 버틴 시즌/.test(await body()), '');
  await pg.click('[data-rppart=squad]'); await pg.click('[data-rppart=next]'); t = await body(); ok('back', t.replace('감독 한마디: 버틴 시즌\n', '') === all, 'all on again = the same post as before');
  if (process.env.SHOT) for (const [w, h] of [[1280, 720], [2203, 1390]]) { await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(500); await pg.screenshot({ path: process.env.SHOT + '-' + w + '.png' }); }
  ok('no-errors', !errs.length, errs.join(' / ')); await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' — ' + x[2])); const bad = rows.filter(x => !x[1]).length; console.log(bad ? '❌ ' + bad + ' failed' : '✅ all ' + rows.length + ' pass'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
