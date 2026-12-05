// unpark switch: node unpark_test.js <port> <run dir> <live dir>   (writes and removes <live>/mod-unpark.js)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [PORT, RUN, LIVE] = [process.argv[2], process.argv[3], process.argv[4]]; const U = 'http://127.0.0.1:' + PORT + '/';
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); const sleep = ms => new Promise(r => setTimeout(r, ms));
const A = 'Test|2026-07-01', B = '"BRADFORD CITY"|잉글랜드 - 2026년/7월/1일', F = path.join(LIVE, 'mod-unpark.js');
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const dir = fs.mkdtempSync('/tmp/pku-'); ctl({ mode: 'idle', career: A });
  const cx = await chromium.launchPersistentContext(dir); let pg = cx.pages()[0]; pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.goto(U); await sleep(3000);
  const SB = { ['yagobi.cards.' + B]: JSON.stringify({ pad: 'b'.repeat(300000) }), ['yagobi.matches.' + B]: JSON.stringify({ list: [{ id: 'x', pad: 'm'.repeat(200000) }] }) };
  await pg.evaluate(o => { for (const k in o) localStorage.setItem(k, o[k]); }, SB);
  await pg.evaluate(() => new Promise(r => YG.loadMod('park', () => YG.mods.park.park(YG.data(), r))));
  ok(!(await pg.evaluate(k => localStorage.getItem(k) != null, 'yagobi.cards.' + B)), 'B parked');
  try {
    fs.writeFileSync(F, '// unpark\n'); await pg.reload(); await sleep(5500);
    const v = await pg.evaluate(ks => ks.map(k => localStorage.getItem(k)), Object.keys(SB));
    ok(v.every((x, i) => x === SB[Object.keys(SB)[i]]), 'unpark: B back without loading it');
    ok(await pg.evaluate(() => localStorage.getItem('yagobi.park.idx') == null), 'index empty');
    await pg.evaluate(() => new Promise(r => YG.loadMod('park', () => YG.mods.park.park(YG.data(), r))));
    ok(await pg.evaluate(k => localStorage.getItem(k) != null, 'yagobi.cards.' + B), 'parking off while the file is there');
  } finally { try { fs.unlinkSync(F); } catch (e) { } }
  await cx.close();
})();
