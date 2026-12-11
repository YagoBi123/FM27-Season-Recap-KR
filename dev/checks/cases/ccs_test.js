// 세이브 바꾸기 → 비서 알림 (PC 12-11: Venezia → another save, the 홈 비서 '새 이야기 N개' kept Šverko 계약 · Bašić 불만 for 60 s+).
// cc-save-v1: another career in the data = the old save's 비서 notice (and its count) go at once. usage: node ccs_test.js <live dir> [port] → exit 0 = all pass.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27272);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ccs-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const A = '"ccs 베네치아"|이탈리아 - 2026년/7월/1일', B = '"ccs 다른 세이브"|잉글랜드 - 2026년/7월/1일';
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', season: '2026/27', gdate: '2027-03-02' }, o)));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  ctl({ career: A });
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  const on = async c => { for (let i = 0; i < 40; i++) { await sleep(500); if (await pg.evaluate(c => !!(window.YG && YG.state && YG.state.data && YG.state.data.career === c), c).catch(() => false)) return true; } return false; };
  ok('setup', await on(A), 'save A loaded');
  await sleep(1500);
  const E = (fn, arg) => pg.evaluate(fn, arg);
  // the old save's 비서 notice as ccToast leaves it: '새 이야기 3개' with a story about one of its players
  const plant = () => E(() => { const box = document.getElementById('toasts') || document.body; const t = document.createElement('div'); t.className = 'toast go cc-t'; t.innerHTML = '<span class="ti"></span><div><b>비서 · 새 이야기 3개</b><p>감독님, Šverko 계약이 4개월 남았어요.</p></div>'; box.appendChild(t); YG.state.ccNew = 3; document.body.classList.add('cc-has-new'); return !!document.querySelector('.toast.cc-t'); });
  ok('plant', await plant(), 'old notice on screen');
  // the same save read again: the notice stays
  ctl({ career: A, bump: 1 });
  await sleep(4000);
  ok('S1', await E(() => !!document.querySelector('.toast.cc-t') && YG.state.ccNew === 3), 'same save: the notice stays');
  // another save
  ctl({ career: B, bump: 2 });
  const t0 = Date.now(); ok('setup2', await on(B), 'save B loaded');
  await sleep(500);
  const r = await E(() => ({ t: document.querySelectorAll('.toast.cc-t').length, n: YG.state.ccNew || 0, cls: document.body.classList.contains('cc-has-new'), txt: /Šverko/.test(document.body.innerText) }));
  ok('S2', !r.txt && r.t <= 1, 'old save notice gone (a new one may be save B\'s own talk) ' + Math.round((Date.now() - t0) / 1000) + ' s after the switch: ' + JSON.stringify(r));
  ok('S3', r.n <= 1, 'old count not carried over (3 → only save B\'s own): ' + JSON.stringify(r));
  try { const L = fs.readFileSync(path.join(RUN, 'applog.txt'), 'utf8').split('\n').filter(l => /error|Error|TypeError/.test(l)); ok('errors', !L.length, 'app errors: ' + L.slice(0, 3).join(' | ').slice(0, 300)); } catch (e) { ok('errors', true, 'no app log'); }
  await b.close(); srv.kill();
  rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' · ' + r[2]));
  process.exit(rows.every(r => r[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
