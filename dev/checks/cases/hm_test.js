// hold-menu-v1 + cb-x-v1 (jacob 12-11): during a 안전 멈춤 (date hold) the 6 menu still loads, the strip sits under the top bar (covers no
// top-bar button) and ✕ hides it. usage: node hm_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27268); const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'hm-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1920, height: 1040 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.route('**/api/version*', async r => { const res = await r.fetch(); let j = {}; try { j = await res.json(); } catch (e) { } j.compat = 's1'; r.fulfill({ response: res, contentType: 'application/json', body: JSON.stringify(j) }); });
  await pg.route('**/api/compat*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ hold: 'date', holdWhy: '화면 2027-07-13 · 읽은 날짜 2027-05-30' }) }));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(7000);
  ok('menu', await pg.evaluate(() => !!(window.YG && YG.mods && YG.mods.rooms) && document.body.classList.contains('v6')), '6 menu loads during the hold');
  const r = await pg.evaluate(() => { const b = document.getElementById('compatBar'); if (!b) return null; const br = b.getBoundingClientRect(); return { x: !!b.querySelector('[data-compatx]'), cover: [...document.querySelectorAll('header.top button')].filter(x => { const q = x.getBoundingClientRect(); return q.width && !(q.bottom <= br.top || q.top >= br.bottom || q.right <= br.left || q.left >= br.right); }).length }; });
  ok('strip', r && r.x && r.cover === 0, 'strip shown with ✕, covers no top-bar button: ' + JSON.stringify(r));
  if (r && r.x) { await pg.click('[data-compatx]'); await sleep(12000); ok('close', !(await pg.evaluate(() => !!document.getElementById('compatBar'))), '✕ keeps it hidden while the text is the same'); }
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill(); rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2])); process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
