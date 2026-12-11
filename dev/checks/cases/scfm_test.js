// sc-fm-first-v1 (jacob 12-11): the 영입 target board starts from FM's own eleven even when a 전술 연구실 plan exists; the plan only when picked.
// usage: node scfm_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27284);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'scfm-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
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
  const r = await pg.evaluate(async () => {
    const d = YG.state.data, k = YG.careerKey(d, 'tactic');
    localStorage.setItem(k, JSON.stringify({ cur: { name: '연구실 계획', form: '4-4-2', roles: { GK_C: 'GK', D_L: 'FB', D_LC: 'BPCB', D_RC: 'BPCB', D_R: 'WB', M_L: 'W', M_LC: 'B2B', M_RC: 'DM', M_R: 'W', ST_LC: 'CF', ST_RC: 'SS' } } }));
    const v = YG.scFormOf(d);
    try { YG.navGo('scout'); } catch (e) { }
    await new Promise(r => setTimeout(r, 2500));
    const sel = document.querySelector('[data-scform]');
    return { v: v, has: !!sel, opts: sel ? [...sel.options].map(o => o.textContent) : [] };
  });
    ok('fmfirst', r.v === 'auto', 'starts from FM 지금 전술, not the lab plan: ' + r.v);
  ok('labopt', !r.has || r.opts.some(o => /전술 연구실 계획/.test(o)), 'when the board is drawn, the lab plan is still offered by name: ' + JSON.stringify(r.opts.slice(0, 2)));
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
