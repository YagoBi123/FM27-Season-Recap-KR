// rc-nosale-v1 (PC 베네치아 12-09: 비서 추천 1위가 '매각 불가'): the keyword search / 비서 추천 rank puts men we cannot buy (매각 불가)
// or use soon (부상 30일+) after the rest, like scouting's 추천 tab, and the TOP card says why. usage: node rn_test.js <live dir> [port]. Mock only.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27291);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
const AK = ['Pace', 'Acceleration', 'Stamina', 'WorkRate', 'Finishing', 'Composure', 'OffTheBall', 'Movement', 'FirstTouch', 'Technique', 'Dribbling', 'Heading', 'JumpingReach', 'Strength', 'Anticipation', 'Decisions', 'Passing', 'Vision', 'Teamwork', 'Bravery', 'Balance', 'Agility', 'Concentration', 'Determination', 'Flair', 'LongShots'];
const AT = b => { const o = {}; AK.forEach((k, j) => { o[k] = Math.max(3, Math.min(20, b + (j % 3) - 1)); }); return o; };
const SQ = BASE.squad.map(p => Object.assign({}, p, { attrs: AT(10) }));
const C = (id, name, b, extra) => Object.assign({ id, name, club: 'Test FC', nation: '이탈리아', division: '세리에 A', pos: 'ST (C)', group: 'ST', age: 25, apps: 20, starts: 18, goals: 8, assists: 2, minutes: 1600, rating: 7.0, valueMin: '£5M', valueMax: '£8M', contract: '2029-06-30', wage: 20000, attrs: AT(b) }, extra || {});
const SCO = [C(1, 'Top NoSale', 18, { valueMin: '매각 불가', valueMax: '매각 불가' }), C(2, 'Hurt Long', 17, { injDays: 60 }), C(3, 'Good One', 15), C(4, 'Fine Two', 14), C(5, 'Ok Three', 13), C(6, 'Plain Four', 12), C(7, 'Last Five', 11)];
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', patch: { squad: SQ, scouting: SCO } }));
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(`localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1')`);
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  for (let i = 0; i < 40; i++) { await sleep(400); if (await pg.evaluate(() => !!(window.YG && YG.data && YG.data())).catch(() => false)) break; }
  await pg.evaluate(() => { YG.loadMod('search'); YG.loadMod('recruit'); });
  for (let i = 0; i < 40; i++) { await sleep(300); if (await pg.evaluate(() => !!(YG.mods.search && YG.mods.recruit))) break; }
  const R = await pg.evaluate(() => { const d = YG.data(), M = YG.scModel(d); const L = YG.mods.search.run(d, M, { pos: 'ST', t: {}, c: {}, vmax: 0, wmax: 0, nat: '' }); const h = YG.mods.recruit.tab(d, M) || '';
    return { order: L.map(r => r.pl.name), chip: /ra-blk[^>]*>🚫 매각 불가/.test(h) || null, html: h.length }; });
  const o = R.order, iN = o.indexOf('Top NoSale'), iH = o.indexOf('Hurt Long'), iG = o.indexOf('Good One');
  ok('rank: 매각 불가 after the rest', iN > iG && iN >= o.length - 2, JSON.stringify(o));
  ok('rank: 부상 30일+ after the rest', iH > iG && iH >= o.length - 2, JSON.stringify(o));
  ok('rank: buyable first', o[0] === 'Good One', o[0]);
  ok('exports', await pg.evaluate(() => typeof YG.scBlocked === 'function' && typeof YG.scNoSale === 'function'), '');
  ok('errors', !errs.length, errs.slice(0, 2).join(' | '));
  rows.forEach(r => console.log((r[1] ? 'ok   ' : 'FAIL ') + r[0] + ' · ' + r[2]));
  console.log('rn: ' + rows.filter(r => r[1]).length + '/' + rows.length + ' pass');
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
