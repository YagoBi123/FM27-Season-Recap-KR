// done-gate-v1 (jacob 12-08 노츠 카운티 9/12): FM's first live read after kick-off already carried HasResult (done) → the match was taken as over
// at 0' (quick 0-0 card, fan chat settled, the 경기 종료 card stayed all match). A live match under 80' is not over; the real whistle still fires once.
// usage: node fd_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27267);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'fd-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const D = '2027-10-20', NX = [{ date: D, comp: '프리미어 리그', opp: '밀월', home: true, league: true }, { date: '2027-10-27', comp: '프리미어 리그', opp: '번리', home: false, league: true }];
const OLD = [{ date: '2027-10-13', comp: '프리미어 리그', opp: '번리', home: false, league: true, res: 'W', gf: 1, ga: 0, logo: 5 }];
const ctl = o => { o = Object.assign({ mode: 'idle', date: D, patch: { next: NX } }, o); o.patch = Object.assign({ recent: OLD }, o.mode === 'idle' ? { liveMatch: { scores: [] } } : {}, o.patch); fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); };
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  ctl({});
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('request', q => { if (/\/api\/log/.test(q.url())) { const t = q.postData() || ''; if (/^\[ft\]/.test(t)) logs.push(t); } });
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(5000);
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.3, start: 0, fakedone: true });
  await pg.evaluate(() => { try { YG.navGo('game'); } catch (e) { } });
  await sleep(9000);
  const mid = await pg.evaluate(() => { const m = YG.state.data.liveMatch && YG.state.data.liveMatch.match; return { done: !!(m && m.done), raw: !!(m && m._doneRaw), min: m && YG.mcMinute ? YG.mcMinute(m) : null, ft: !!(YG.mcIsFT && m && YG.mcIsFT(m)) }; });
  const early = logs.filter(t => /final whistle/.test(t));
  ok('gate', !mid.done && mid.raw && !mid.ft, 'live ' + mid.min + "' with FM's done flag → not over: " + JSON.stringify(mid));
  ok('nowhistle', !early.length, 'no final whistle before 80\': ' + early.join(' | '));
  ok('log', logs.some(t => /done flag ignored/.test(t)), 'ft log says the flag was ignored');
  for (let i = 0; i < 40; i++) { await sleep(1000); if (logs.some(t => /final whistle/.test(t))) break; }
  const fw = logs.filter(t => /final whistle/.test(t));
  ok('whistle', fw.length === 1, 'the real whistle fires once: ' + fw.join(' | '));
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
