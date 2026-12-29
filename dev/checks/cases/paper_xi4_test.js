// yn-xi-v4 — node dev/checks/cases/paper_xi4_test.js <live dir> [port]. The page's own functions on a record as FM leaves it (no on/off minutes,
// only MatchTime): page 2's "선발" shows the eleven starters in the places the pitch gave the men who replaced them. Made-up names.
'use strict';
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), os = require('os'), { spawn } = require('child_process');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 29400), perf = path.resolve(__dirname, '../../perf');
(async () => {
  const run = fs.mkdtempSync(path.join(os.tmpdir(), 'xi4')); fs.writeFileSync(run + '/applog.txt', ''); fs.writeFileSync(run + '/ctl.json', '{"mode":"idle"}');
  const srv = spawn('python3', [perf + '/mock/srv.py', PORT, LIVE, run], { stdio: 'ignore' }), b = await chromium.launch(); let bad = 0, base;
  try {
    await new Promise(r => setTimeout(r, 1500));
    const c = await b.newContext(); await c.addInitScript(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
    await c.route(/mod-outlets\.js/, async r => { const s = fs.readFileSync(LIVE + '/mod-outlets.js', 'utf8'), k = '  D.y2 = function (f)'; if (!s.includes(k)) throw Error('no y2'); await r.fulfill({ contentType: 'application/javascript;charset=utf-8', body: s.replace(k, '  window.__xi = ynPitch;\n' + k) }); });
    const p = await c.newPage(); await p.goto('http://127.0.0.1:' + PORT + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 60000 });
    await p.evaluate(() => YG.loadMod('outlets', () => { })); await p.waitForFunction(() => window.__xi, null, { timeout: 30000 });
    for (const kind of ['none', 'matchtime', 'onoff', 'chain']) {
      const out = await p.evaluate(kind => {
        const P = ['GK', 'DR', 'DC', 'DC', 'DL', 'DM', 'MC', 'AMR', 'AMC', 'AML', 'ST'], B = [1, 2, 8, 8, 4, 64, 512, 4096, 16384, 8192, 1048576];
        const st = P.map((q, i) => ({ name: 'Start ' + 'ABCDEFGHIJK'[i] + 'man', pos: q, rating: 6 + i / 10, minutes: 90, x: { } }));
        const came = (n, q, t) => ({ name: n, pos: q, rating: 7, minutes: 90 - t, x: { MatchTime: t } });
        let subs = [];
        if (kind !== 'none') { subs = [came('Sub Wing', 'AMR', 46), came('Sub Back', 'DR', 46)]; [1, 7].forEach(i => { st[i].x.MatchTime = 46; st[i].minutes = 45; }); }
        if (kind === 'onoff') { [1, 7].forEach(i => { st[i].off = 45; }); subs.forEach(s => { s.on = 46; }); }
        if (kind === 'chain') { subs[0].off = 80; subs[0].on = 46; subs[1].on = 46; st[1].off = 46; st[7].off = 46; subs.push(Object.assign(came('Sub Third', 'AMR', 80), { on: 80 })); }
        const men = st.concat(subs), rec = { home: 'A', away: 'B', mineHome: true, hs: 1, as: 0, hMen: men, aMen: [], date: '2027-10-20', done: true };
        const f = { d: YG.state.data, rec, men, omen: [], rows: men.map(m => ({ n: m.name, pos: m.pos, m: m.minutes, r: m.rating })), home: true, date: rec.date, sc: [], osc: [], og: [], oog: [] };
        const raw = YG.mcShapeHtml(f.d, rec, true), at = h => [...h.matchAll(/style="([^"]*)"[^>]*data-pid="([^"]+)"/g)].map(m => m[2]);
        return { shown: at(raw), paper: at(window.__xi(f)) };
      }, kind);
      if (kind === 'none') base = out.paper;
      const good = out.paper.length === 11 && new Set(out.paper).size === 11 && JSON.stringify(out.paper) === JSON.stringify(base) && (kind === 'none' || out.shown.some(n => /^Sub/.test(n)));   // every starter in his own place
      if (!good) bad++; console.log((good ? 'ok   ' : 'FAIL ') + kind + (good ? '' : ' ' + JSON.stringify(out)));
    }
  } finally { await b.close(); srv.kill(); }
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 2; });
