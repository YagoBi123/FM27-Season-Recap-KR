// form-one-v3: the saved season pages (art and data, land and port, and the old pages) against dev/checks/form_one.json: the name on every
// pitch and every man on THE standard's place (YG.xiLayout), rows in order. Needs the mock server (dev/perf/mock/srv.py).
//   node dev/checks/form_recap.cjs [http://localhost:27027] [folder for pictures]      exit 1 on a difference
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const url = process.argv[2] || 'http://localhost:27027', out = process.argv[3], table = JSON.parse(fs.readFileSync(path.join(__dirname, 'form_one.json'), 'utf8'));
if (out) fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 956 } }); let bad = 0, n = 0;
  await p.route('**/mod-seasonpages.js*', async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('return { rvForFm,', 'return window.__sp = { rvForFm,') }); });
  await p.goto(url + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.squad, null, { timeout: 60000 });
  await p.evaluate(() => YG.reviewOpen('home', 'live')); await p.waitForFunction(() => window.__sp, null, { timeout: 30000 });
  await p.evaluate(() => { __sp.renderRecap(YG.state.data); });
  for (const c of table) for (const shape of ['land', 'port']) for (const style of ['gfx', 'data']) {
    const r = await p.evaluate(async ({ c, shape, style }) => {
      const S = { L: -2, R: 2, CL: -1, CR: 1 }, keep = YG.state.data, d = JSON.parse(JSON.stringify(keep)), P = { D: ['CB', 'LB', 'RB'], WB: ['', 'LWB', 'RWB'], DM: ['CDM'], M: ['CM', 'LM', 'RM'], AM: ['CAM', 'LW', 'RW'], ST: ['ST'] }, N = { D: 1, WB: 2, DM: 2, M: 3, AM: 4, ST: 5 };
      const sl = c.men.split(' ').map(m => { if (m === 'GK') return { pos: 'GK', line: 0, side: 0 }; const q = /^(WB|DM|AM|ST|D|M)(CL|CR|C|L|R)?$/.exec(m), k = q[2] || ''; return { pos: P[q[1]][k === 'L' ? 1 : k === 'R' ? 2 : 0], line: N[q[1]], side: S[k] || 0 }; });
      const sq = d.squad, gk = sq.find(x => x.keeper) || sq[0], men = [gk, ...sq.filter(x => x !== gk)].slice(0, 11); d.squad = men; men.forEach((m, i) => Object.assign(m, { name: '가' + String.fromCharCode(65 + i) + ' Z' + String.fromCharCode(65 + i) + 'q', pos: sl[i].pos, apps: 30, starts: 30, minutes: 2700, rating: 7 + i / 50, keeper: !i, goals: i, assists: 11 - i, loanedOut: false }));
      d.formation = c.shown || '임의'; d.lineup = men.map((m, i) => ({ name: m.name, id: m.id, pos: sl[i].pos, line: sl[i].line, index: c.say.startsWith('옆') ? null : sl[i].side }));
      const key = Object.keys(localStorage).filter(k => k.startsWith('yagobi.formations.')); key.forEach(k => localStorage.removeItem(k));
      const o = __sp.rcOpts(); o.shape = shape; o.style = style; o.kind = 'season'; d.updated = Math.random();
      YG.state.data = d; __sp.renderRecap(d); const pages = YG.state.rcPages.filter(h => typeof h === 'string'), want = YG.xiLayout(d.lineup, x => x), res = [];
      pages.forEach((h, pi) => {
        const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;z-index:99999'; box.innerHTML = h; document.body.appendChild(box);
        const T = [...box.querySelectorAll('svg text')], at = {}; men.forEach((m, i) => { const ln = 'Z' + String.fromCharCode(65 + i) + 'q', t = T.filter(t => t.textContent.trim() === ln); if (t.length) { const g = t[0].getBoundingClientRect(); at[m.name] = [g.left + g.width / 2, g.top, g.width]; } });
        if (Object.keys(at).length === 11 && /전체|베스트 XI|기본 선발/.test(box.textContent)) {
          const e = [], ys = want.map(r => r.map(q => at[q.it.name][1])), X = want.flat().map(q => [q.x, at[q.it.name][0], q.it.name]), lo = X.reduce((a, q) => q[0] < a[0] ? q : a), hi = X.reduce((a, q) => q[0] > a[0] ? q : a), f = x => lo[1] + (x - lo[0]) * (hi[1] - lo[1]) / (hi[0] - lo[0]);
          X.forEach(q => { const off = Math.abs(f(q[0]) - q[1]); if (off > 26) e.push(q[2] + ' ' + Math.round(off) + 'px'); });
          for (let i = 1; i < ys.length; i++) if (Math.min(...ys[i]) <= Math.max(...ys[i - 1])) e.push('줄 ' + i);
          const L = Object.values(at); for (let i = 0; i < 11; i++) for (let j = 0; j < i; j++) if (Math.abs(L[i][1] - L[j][1]) < 10 && Math.abs(L[i][0] - L[j][0]) < (L[i][2] + L[j][2]) / 2) e.push('겹침');
          const names = [...new Set((box.textContent.match(/(?<![\d-])\d(?:-\d){2,4}(?![\d-])/g) || []))]; if (!names.includes(c.name)) e.push('이름 ' + names.join()); if (/임의/.test(box.textContent)) e.push('임의');
          res.push({ pi, e, h });
        }
        box.remove();
      });
      YG.state.data = keep; return res;
    }, { c, shape, style });
    if (!r.length) { bad++; console.log(c.say, shape, style, 'no pitch'); }
    for (const x of r) { n++; if (x.e.length) { bad++; console.log(c.say, shape, style, x.pi, x.e.join(', ')); } }
    if (out && r[0]) { await p.evaluate(h => { const v = document.createElement('div'); v.id = 'shot'; v.style.cssText = 'position:absolute;left:0;top:0;z-index:999999;background:#000'; v.innerHTML = h; document.body.appendChild(v); }, r[0].h); await p.locator('#shot > *').first().screenshot({ path: path.join(out, c.name + '-' + table.indexOf(c) + '-' + shape + '-' + style + '.png') }).catch(e => console.log(String(e).slice(0, 120))); await p.evaluate(() => document.getElementById('shot').remove()); }
  }
  console.log('form_recap: ' + n + ' pitches, ' + bad + ' bad'); await b.close(); process.exit(bad || !n ? 1 : 0);
})().catch(e => { console.log(String(e).slice(0, 600)); process.exit(1); });
