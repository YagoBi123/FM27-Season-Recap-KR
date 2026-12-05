// 💾 backup file includes the warehouse: node backup_test.js <port> <run dir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [PORT, RUN] = [process.argv[2], process.argv[3]]; const U = 'http://127.0.0.1:' + PORT + '/';
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); const sleep = ms => new Promise(r => setTimeout(r, ms));
const A = 'Test|2026-07-01', B = '"BIRMINGHAM CITY"|잉글랜드 - 2026년/7월/1일';
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const dir = fs.mkdtempSync('/tmp/pkb-'); ctl({ mode: 'idle', career: A });
  const cx = await chromium.launchPersistentContext(dir, { acceptDownloads: true, viewport: { width: 1500, height: 950 } }); const pg = cx.pages()[0]; pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.addInitScript("try{localStorage.setItem('yagobi.whatsnew','9.9.9')}catch(e){}");
  await pg.goto(U); await sleep(3000);
  const SB = { ['yagobi.cards.' + B]: JSON.stringify({ pad: 'b'.repeat(400000) }), ['yagobi.matches.' + B]: JSON.stringify({ list: [{ id: 'x', pad: 'm'.repeat(300000) }] }) };
  await pg.evaluate(o => { for (const k in o) localStorage.setItem(k, o[k]); }, SB);
  await pg.evaluate(() => new Promise(r => YG.loadMod('park', () => YG.mods.park.park(YG.data(), r))));
  await pg.evaluate(() => { document.querySelectorAll('.diag-ov,.celeb-ov').forEach(e => e.remove()); document.getElementById('backupBtn').click(); }); await sleep(800);
  const txt = await pg.evaluate(() => document.querySelector('.diag-steps li span').textContent); console.log('text:', txt);
  ok(/창고 세이브 1개/.test(txt), 'dialog shows the warehouse');
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 15000 }), pg.click('#bkSave')]);
  const f = path.join(dir, 'bk.json'); await dl.saveAs(f); const data = JSON.parse(fs.readFileSync(f, 'utf8'));
  ok(data.park && data.park[B] && data.park[B].items['yagobi.cards.' + B] === SB['yagobi.cards.' + B], 'file has the parked save, identical');
  ok(!data.items['yagobi.cards.' + B], 'and not twice');
  console.log('file KB', Math.round(fs.statSync(f).size / 1024));
  await cx.close();
})();
