// ys-first-v1 (jacob's PC 12-27): back on FM's own rating formula, the first match after the change was explained as 'Yagobi Stat 1.6'.
// The formula is written down when the career is first read, not when the first card is opened. usage: node ystat_hist_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const LIVE = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live')), PORT = +process.argv[3] || 27473, RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)), rows = [], ok = (n, c, m) => rows.push([n, !!c, m == null ? '' : JSON.stringify(m)]), D = '2027-10-20';
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', date: D })); fs.writeFileSync(path.join(RUN, 'applog.txt'), '');
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); process.on('exit', () => { try { srv.kill(); } catch (e) { } });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch();
  async function run(name, hist, cur, over) {
    const x = await b.newContext({ viewport: { width: 1280, height: 800 } }), pg = await x.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(([hist, cur]) => {
      window.__asked = 0; localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1');
      const g = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { const v = g.call(this, k); return v == null && /^yagobi\.ystathist\./.test(k) && hist ? JSON.stringify(hist) : v; };
      const L = []; window.chrome = window.chrome || {}; window.chrome.webview = { postMessage(m) { if (m === 'ystat:get') { window.__asked++; setTimeout(() => window.yYStat(cur), 300); } }, addEventListener(t, f) { L.push(f); }, removeEventListener() { } };
    }, [hist, cur]);
    await pg.goto('http://127.0.0.1:' + PORT + '/'); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 20000 }); await sleep(over ? 500 : 3000);
    const got = await pg.evaluate(() => { const d = YG.state.data; return { asked: window.__asked, day: String(d.gameDate).slice(0, 10), H: JSON.parse(localStorage.getItem('yagobi.ystathist.' + (d.career || d.club)) || 'null') }; });
    ok(name + ': no page error', !errs.length, errs); await x.close(); return got;
  }
  const old = [{ p: 'generous16', from: '2027-08-01' }], stock = { cur: 'stock', tab: 'stock272', ver: '1.6.0' };
  let r = await run('back to FM', old, stock), z = (r.H || []).slice(-1)[0] || {};
  ok('the change is noted without opening a card', z.p === 'stock272' && r.H.length === 2, r); ok('a match on the day of the first read counts for the new formula', z.from && z.from < r.day, z); ok('asked once', r.asked === 1, r.asked);
  r = await run('nothing changed', old, { cur: 'generous', tab: 'generous16', ver: '1.6.0' }); ok('same formula: no new entry', !r.H || r.H.length === 1, r.H);
  r = await run('never another formula', null, stock); ok('nobody is asked, nothing is written', !r.asked && !r.H, r);
  await b.close(); rows.forEach(([n, c, m]) => console.log((c ? '✅ ' : '❌ ') + n + (c ? '' : ' ' + m))); process.exit(rows.every(q => q[1]) ? 0 : 1);
})().catch(e => { console.log('❌ ' + e.stack); process.exit(1); });
