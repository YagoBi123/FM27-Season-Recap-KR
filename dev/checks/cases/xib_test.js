// 신문 칼럼 '숫자로 보는' 아래 지난 경기 포메이션 + 평점 (jacob 12-11 '여기 오른쪽 밑 포메넣을까 평점나오게해서'). usage: node xib_test.js <live dir> [port]
// Bradford's 4-1-1-3-1 with ratings: 11 men drawn, every rating on one line, no two men overlapping, no page errors.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27281);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'xib-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 1100 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(5000);
  await pg.evaluate(() => { const d = YG.data(); const P = [['GK','Aznar',7.9],['DR','Neufville',6.8],['DCR','Baldwin',7.0],['DCL','Sanderson',7.2],['DL','Touray',6.6],['DMCL','Devlin',7.1],['MCR','Cartwright',6.9],['AMR','Pointon',7.3],['AMC','Detourbet',8.1],['AML','Wright',7.8],['STC','Swan',7.4]]; d.lineup = P.map((x, i) => ({ name: x[1], pos: x[0], raw: x[0], index: i })); d.formation = '4-1-1-3-1'; const g = d.recent[0]; const men = P.map(x => ({ name: x[1], rating: x[2], goals: x[1]==='Wright'?1:0, assists: x[1]==='Detourbet'?1:0 })); men.push({ name: 'Kemp', rating: 6.5, _for: { name: 'Cartwright' }, on: 70 }); const rec = { id: 'x', date: g.date, home: g.home ? d.club : g.opp, away: g.home ? g.opp : d.club, mineHome: !!g.home, hs: g.home ? g.gf : g.ga, as: g.home ? g.ga : g.gf, hMen: g.home ? men : [], aMen: g.home ? [] : men }; const o = YG.mcStore; YG.mcStore = function (dd) { const S = o(dd); return Object.assign({}, S, { list: [rec].concat(S.list || []) }); }; YG.openPaper(d); }); await sleep(4000);
  const r = await pg.evaluate(() => { const x = document.querySelector('.ol-xi, aside.pp-box .np2-xi'); if (!x) return null; const P = [...x.querySelectorAll('.mx-p')].map(e => e.getBoundingClientRect()); let ov = 0; P.forEach((a, i) => P.forEach((c, j) => { if (j > i && a.left < c.right - 3 && c.left < a.right - 3 && a.top < c.bottom - 3 && c.top < a.bottom - 3) ov++; })); const R = [...x.querySelectorAll('.mx-r')]; const two = R.filter(e => e.getBoundingClientRect().height > 24).length; return { n: P.length, ov, two, head: x.querySelector('.mxg-h b').textContent }; });
  ok('drawn', r && r.n === 11, '11 men on the paper pitch: ' + JSON.stringify(r));
  ok('apart', r && r.ov === 0, 'no two men overlap');
  ok('rate1', r && r.two === 0, 'every rating chip on one line');
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
