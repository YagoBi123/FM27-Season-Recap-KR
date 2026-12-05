// park-v2 test (old seasons of the save being played): node season_test.js <port> <run dir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [PORT, RUN] = [process.argv[2], process.argv[3]]; const U = 'http://127.0.0.1:' + PORT + '/';
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); const sleep = ms => new Promise(r => setTimeout(r, ms));
const A = 'Test|2026-07-01', CL = '레이턴 오리엔트', SEAS = ['2025/26', '2026/27', '2027/28', '2028/29'];
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const dir = fs.mkdtempSync('/tmp/pks-'); ctl({ mode: 'idle', career: A });
  const cx = await chromium.launchPersistentContext(dir); const pg = cx.pages()[0]; pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.addInitScript("try{localStorage.setItem('yagobi.whatsnew','9.9.9')}catch(e){}");
  await pg.goto(U); await sleep(3000);
  console.log('mock season', await pg.evaluate(() => YG.data().season));
  const S = {}; SEAS.slice(0, 3).forEach((s, i) => { ['perf', 'diary', 'snsfeed', 'odds'].forEach(f => { S['yagobi.' + f + '.' + A + '|' + CL + '|' + s] = JSON.stringify({ s, f, pad: 'x'.repeat(200000) }); }); S['yagobi.yinj.' + A + '|' + s] = JSON.stringify({ a: i }); });
  await pg.evaluate(o => { for (const k in o) localStorage.setItem(k, o[k]); }, S);
  await pg.evaluate(() => new Promise(r => YG.loadMod('park', () => YG.mods.park.park(YG.data(), r))));
  const has = k => pg.evaluate(k => localStorage.getItem(k) != null, k);
  ok(!(await has('yagobi.perf.' + A + '|' + CL + '|2025/26')) && !(await has('yagobi.yinj.' + A + '|2026/27')), '2025/26 and 2026/27 archived');
  ok(await has('yagobi.perf.' + A + '|' + CL + '|2027/28'), 'last season 2027/28 kept on the desk');
  const I = await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('yagobi.park.idx') || '{}')).map(k => k.replace('\u0002', ' # ')));
  console.log('idx', I);
  // FM loads an older save of the same career, in 2026/27
  ctl({ mode: 'idle', career: A, season: '2026/27' }); await sleep(4000);
  ok((await pg.evaluate(() => YG.data().season)) === '2026/27', 'app on 2026/27');
  const v = await pg.evaluate(k => localStorage.getItem(k), 'yagobi.diary.' + A + '|' + CL + '|2026/27'); ok(v === S['yagobi.diary.' + A + '|' + CL + '|2026/27'], '2026/27 diary back, identical');
  ok(!(await has('yagobi.perf.' + A + '|' + CL + '|2025/26')), '2025/26 still archived');
  // per-save snapshot includes archived seasons
  const n = await pg.evaluate(() => new Promise(r => YG.loadMod('backup', () => YG.mods.backup.snap(YG.data(), 'manual', 't', m => r(m && m.n)))));
  console.log('snapshot keys', n); ok(n >= 14, 'snapshot has the archived season keys too');
  ctl({ mode: 'idle', career: A }); await cx.close();
})();
