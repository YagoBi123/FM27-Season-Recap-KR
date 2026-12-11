// same-out-v1 (jacob 12-11 '이기면 1위 유지 / 지면 1위까지' → 다 바꿔야해): one helper says '결과와 상관없이 …' when win · draw · loss agree.
// usage: node so_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27283);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'so-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle' }));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(5000);
  const r = await pg.evaluate(() => {
    const d = YG.state.data, so = YG.sameOut;
    // a table where we lead by 14 with 2 games left: the title is settled
    const T = JSON.parse(JSON.stringify(d.table || [])); T.forEach((x, i) => { x.points = 60 - i; x.played = 44; x.left = 2; }); const m = T.find(x => x.mine) || T[0]; m.points = 100;
    const d2 = Object.assign({}, d, { table: T, status: Object.assign({}, d.status, { remaining: 2 }) });
    return { a: so(d, ['1위', '1위', '1위']), b: so(d, ['1위', '2위', '3위']), c: so(d, ['99%+', null, '99%+']), one: so(d, ['1위']) };
  });
  ok('same', r.a && /^결과와 상관없이 1위/.test(r.a.txt), JSON.stringify(r.a));
  ok('diff', r.b === null, 'different results keep 이기면 · 비기면 · 지면');
  ok('skipnull', r.c && r.c.v === '99%+', 'missing draw value is skipped');
  ok('single', r.one === null, 'one value alone is not a match');
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
