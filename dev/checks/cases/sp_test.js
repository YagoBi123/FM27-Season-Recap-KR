// spoil-ft-v1 (GPT 2차 ③-2): '골 알림 늦추기 · 경기 끝나고' holds every goal reaction (fx) until full time; the plain rule (10 s / one game minute)
// still runs the score and the analysis; the scoreboard banner + goal sound now follow the same gate. usage: node sp_test.js <live dir> [port]. Mock only.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27271);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle' }));
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  for (let i = 0; i < 40; i++) { await sleep(500); if (await pg.evaluate(() => !!(window.YG && YG.spoilSc)).catch(() => false)) break; }
  const R = await pg.evaluate(() => {
    const M = (o, k) => Object.assign({ home: 'A', away: 'B', date: '2027-10-20 ' + k, hs: '0', as: '0', live: true, time: '10:00', period: 'FirstHalf' }, o), out = {};
    localStorage.setItem('yagobi.spoil', 'ft');
    YG.spoilSc(M({}, 1), 1); YG.spoilSc(M({}, 1));
    out.goalFx = YG.spoilSc(M({ hs: '1', time: '11:00' }, 1), 1).hs; out.goalPlain = YG.spoilSc(M({ hs: '1', time: '11:00' }, 1)).hs;
    out.lateFx = YG.spoilSc(M({ hs: '1', time: '25:00' }, 1), 1).hs; out.latePlain = YG.spoilSc(M({ hs: '1', time: '25:00' }, 1)).hs;   // one game minute on: plain shows it
    out.htFx = YG.spoilSc(M({ hs: '1', time: '45:00', period: 'HalfTime' }, 1), 1).hs;
    out.ftFx = YG.spoilSc(M({ hs: '1', time: '90:00', period: 'FullTime', live: false, done: true }, 1), 1).hs;
    localStorage.setItem('yagobi.spoil', '0'); YG.spoilSc(M({}, 2), 1); out.offFx = YG.spoilSc(M({ hs: '1', time: '11:00' }, 2), 1).hs;
    // Fable 3rd ①: extra time after FM's FullTime holds again from the full-time score; a shoot-out holds till the very end
    localStorage.setItem('yagobi.spoil', 'ft'); YG.spoilSc(M({}, 3), 1);
    out.et90 = YG.spoilSc(M({ hs: '1', time: '90:00', period: 'FullTime' }, 3), 1).hs;
    out.etGoal = YG.spoilSc(M({ hs: '2', time: '100:00', period: 'ExtraTimeFirstHalf' }, 3), 1).hs;
    out.etPen = YG.spoilSc(M({ hs: '2', as: '1', time: '120:00', period: 'Penalties' }, 3), 1).hs;
    out.etEnd = YG.spoilSc(M({ hs: '2', as: '1', time: '120:00', period: 'FullTime', live: false, done: true }, 3), 1).hs;
    // option switched mid-match: ft (held 0) → 10 s (shows 1 after a game minute) → ft again: holds at 1, never back to 0
    YG.spoilSc(M({}, 4), 1); out.swA = YG.spoilSc(M({ hs: '1', time: '11:00' }, 4), 1).hs;
    localStorage.setItem('yagobi.spoil', '10'); out.swB = YG.spoilSc(M({ hs: '1', time: '13:00' }, 4), 1).hs;
    localStorage.setItem('yagobi.spoil', 'ft'); out.swC = YG.spoilSc(M({ hs: '1', time: '14:00' }, 4), 1).hs; out.swD = YG.spoilSc(M({ hs: '2', time: '20:00' }, 4), 1).hs;
    return out; });
  ok('ft holds reaction', R.goalFx === 0 && R.lateFx === 0 && R.htFx === 0, JSON.stringify(R));
  ok('ft shows at full time', R.ftFx === 1, 'ftFx ' + R.ftFx);
  ok('plain rule unchanged', R.goalPlain === 0 && R.latePlain === 1, 'plain ' + R.goalPlain + '→' + R.latePlain);
  ok('off = at once', R.offFx === 1, 'offFx ' + R.offFx);
  ok('extra time + shoot-out', R.et90 === 1 && R.etGoal === 1 && R.etPen === 1 && R.etEnd === 2, JSON.stringify([R.et90, R.etGoal, R.etPen, R.etEnd]));
  ok('option switched mid-match', R.swA === 0 && R.swB === 1 && R.swC === 1 && R.swD === 1, JSON.stringify([R.swA, R.swB, R.swC, R.swD]));
  const src = fs.readFileSync(path.join(LIVE, 'app.js'), 'utf8');
  ok('banner+sound gated', /function sbxGoal\(m\) \{\s*var z = [^\n]*spoilSc\(m, 1\)/.test(src), 'sbxGoal reads spoilSc(m, 1)');
  ok('errors', !errs.length, errs.slice(0, 2).join(' | '));
  rows.forEach(r => console.log((r[1] ? 'ok   ' : 'FAIL ') + r[0] + ' · ' + r[2]));
  console.log('sp: ' + rows.filter(r => r[1]).length + '/' + rows.length + ' pass');
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
