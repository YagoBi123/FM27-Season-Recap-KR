// 경기 끝 → 신문 (jacob 12-11 '이 신문도 그 전경기 나오는데' → '다 리프레시하면 나오게'). usage: node npw_test.js <live dir> [port]
// After full time FM's results list still lacks the match: opening the paper shows '만드는 중' (no old paper), asks for a fresh read,
// and opens the new paper by itself once the result comes in.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27271);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'npw-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const D = '2027-10-20', NX = [{ date: D, comp: '프리미어 리그', opp: '밀월', home: true, league: true }, { date: '2027-10-27', comp: '프리미어 리그', opp: '번리', home: false, league: true }];
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', date: D, patch: { next: NX } }, o)));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  ctl({});
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  let refreshes = 0; pg.on('request', r => { if (/\/api\/refresh/.test(r.url()) && r.method() === 'POST') refreshes++; });
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(5000);
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.08, start: 0 }); await sleep(4000);
  for (let i = 0; i < 30; i++) { await sleep(1000); if (await pg.evaluate(() => { const m = YG.state.data.liveMatch && YG.state.data.liveMatch.match; return !!(m && m.done); })) break; }
  await sleep(3000);
  // FM leaves the match: live block gone, the result not yet in FM's list
  ctl({ mode: 'idle', bump: 1, patch: { next: NX.slice(1) } }); await sleep(5000);
  const ft = await pg.evaluate(() => YG.state.lastFt || null);
  ok('lastft', ft && ft.opp === '밀월', 'the FT card remembered the finished match: ' + JSON.stringify(ft));
  if (!ft) await pg.evaluate(D => { YG.state.lastFt = { day: D, opp: '밀월', gf: 2, ga: 1 }; }, D);
  await pg.evaluate(() => { document.querySelectorAll('.celebrate, .pp-ov').forEach(x => x.remove()); YG.openPaper(YG.state.data); });
  await sleep(1500);
  const w = await pg.evaluate(() => ({ wait: !!document.querySelector('.pp-ov.pp-wait'), paper: !!document.querySelector('.pp-box-ov'), t: (document.querySelector('.pp-wait h3') || {}).textContent || '' }));
  ok('wait', w.wait && !w.paper, 'stale results → 만드는 중 card, no old paper: ' + JSON.stringify(w));
  ok('ask', refreshes > 0, 'a fresh read was asked: ' + refreshes);
  // the result arrives
  ctl({ mode: 'idle', bump: 2, res: [2, 1], patch: { next: NX.slice(1) } });
  let a = null; for (let i = 0; i < 25; i++) { await sleep(1000); a = await pg.evaluate(() => ({ wait: !!document.querySelector('.pp-ov.pp-wait'), paper: !!document.querySelector('.pp-box-ov'), r0: ((YG.state.data.recent || [])[0] || {}).opp, txt: ((document.querySelector('.pp-box-ov') || {}).textContent || '').indexOf('밀월') >= 0 })); if (a.paper) break; }
  ok('opens', a && a.paper && !a.wait, 'new paper opened by itself once the result came in: ' + JSON.stringify(a));
  ok('newmatch', a && a.txt, 'the paper names the match just played (밀월)');
  await pg.evaluate(() => { document.querySelectorAll('.pp-ov').forEach(x => x.remove()); YG.openPaper(YG.state.data); }); await sleep(800);
  const again = await pg.evaluate(() => ({ wait: !!document.querySelector('.pp-ov.pp-wait'), paper: !!document.querySelector('.pp-box-ov') }));
  ok('again', again.paper && !again.wait, 'opening again goes straight to the paper: ' + JSON.stringify(again));
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
