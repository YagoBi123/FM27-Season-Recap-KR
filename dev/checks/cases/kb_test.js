// kbd-own-v1 (GPT 2차 ③-1): while the user types in FM, a 야고비 redraw that puts the caret back into a text box must not ask for the keyboard
// ('kbd:on' → Yagobi.exe SetForegroundWindow). A click in 야고비 still does. usage: node kb_test.js <live dir> [port] → exit 0 = all pass. Mock only.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27270);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle' }));
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  // a stand-in for WebView2's host channel, and a window that is NOT the active one (the user is in FM)
  await pg.addInitScript(() => { window.__msgs = []; window.chrome = window.chrome || {}; window.chrome.webview = { postMessage: m => window.__msgs.push(String(m)), addEventListener: () => { }, removeEventListener: () => { } }; window.__fg = false; document.hasFocus = () => window.__fg; });
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  for (let i = 0; i < 40; i++) { await sleep(500); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
  await sleep(4000);   // let start-up settle (no user input yet)
  const kb = () => pg.evaluate(() => window.__msgs.filter(m => /kbd:on/.test(m)).length);
  // 1) a redraw restores the caret (as 받은 편지함 / 전술 채팅 / 상점 검색 do) with no user input in 야고비
  const n0 = await kb();
  await pg.evaluate(() => { const i = document.createElement('input'); i.type = 'text'; i.id = 'kbT'; document.body.appendChild(i); i.focus(); i.blur(); i.focus(); });
  ok('redraw-no-steal', (await kb()) === n0, 'kbd:on sent ' + ((await kb()) - n0) + '×');
  // 2) the user clicks a text box in 야고비 → it may ask
  await pg.evaluate(() => document.getElementById('kbT').blur()); await sleep(1600);
  const n1 = await kb(); await pg.click('#kbT'); await sleep(100);
  ok('click-asks', (await kb()) === n1 + 1, 'kbd:on after click ' + ((await kb()) - n1) + '×');
  // 3) 야고비 already the active window → focusing asks (harmless, keeps typing working)
  await pg.evaluate(() => document.getElementById('kbT').blur()); await sleep(1600);
  const n2 = await kb(); await pg.evaluate(() => { window.__fg = true; document.getElementById('kbT').focus(); });
  ok('active-asks', (await kb()) === n2 + 1, 'kbd:on when active ' + ((await kb()) - n2) + '×');
  ok('errors', !errs.length, errs.slice(0, 2).join(' | '));
  rows.forEach(r => console.log((r[1] ? 'ok   ' : 'FAIL ') + r[0] + ' · ' + r[2]));
  console.log('kb: ' + rows.filter(r => r[1]).length + '/' + rows.length + ' pass');
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
