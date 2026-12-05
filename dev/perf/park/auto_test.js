const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [PORT, RUN, MODE] = [process.argv[2], process.argv[3], process.argv[4]]; const U = 'http://127.0.0.1:' + PORT + '/';
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); const sleep = ms => new Promise(r => setTimeout(r, ms));
const B = '"BIRMINGHAM CITY"|잉글랜드 - 2026년/7월/1일';
(async () => { const dir = fs.mkdtempSync('/tmp/pka-'); ctl(MODE === 'live' ? { mode: 'live', t0: Date.now() / 1000, speed: 2, start: 0, career: 'Test|2026-07-01' } : { mode: 'idle', career: 'Test|2026-07-01' });
  const cx = await chromium.launchPersistentContext(dir); const pg = cx.pages()[0]; const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(U); await sleep(2000); await pg.evaluate(b => { localStorage.setItem('yagobi.cards.' + b, JSON.stringify({ list: [1, 2, 3] })); localStorage.setItem('yagobi.matches.' + b, JSON.stringify({ list: [] })); }, B);
  await sleep(100000); const left = await pg.evaluate(b => localStorage.getItem('yagobi.cards.' + b) != null, B);
  console.log(MODE, 'B still on desk after 100s:', left, 'errors:', errs.length); await cx.close(); })();
