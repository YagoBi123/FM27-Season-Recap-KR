// 같은 세이브를 저장 없이 다시 불러와 같은 경기를 다시 함 (PC 12-11 베네치아: 5/30 볼로냐 0-5 뒤 다시 1-2 → '새 커리어' 막대가 잘못 뜸).
// usage: node crs_test.js <live dir> [port]. The earlier result sits on the 'later' shelf (FM's date went back before it); only one
// earlier day can agree. The save must stay the same career: no '#r' generation, no bar, the new result filed under the same id.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27267);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'crs-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CAREER = '"crs 테스트"|잉글랜드 - 2026년/7월/13일', CLUB = BASE.club;
const g = (date, opp, home, gf, ga) => ({ date, comp: '세리에 A', opp, home, league: true, res: gf > ga ? 'W' : gf < ga ? 'L' : 'D', gf, ga });
const row = (date, opp, home, gf, ga, x) => Object.assign({ id: date + '|' + (home ? CLUB : opp) + '|' + (home ? opp : CLUB), date, home: home ? CLUB : opp, away: home ? opp : CLUB, hs: home ? gf : ga, as: home ? ga : gf, comp: '세리에 A', mineHome: home }, x || {});
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', career: CAREER, club: CLUB, season: '2026/27' }, o)));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  ctl({ gdate: '2027-05-31', patch: { recent: [g('2027-05-30', '볼로냐', true, 1, 2), g('2027-05-23', '제노아', false, 1, 0)], lastMatch: null, liveMatch: { scores: [] } } });
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.route('**/api/career-link', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(a => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1');
    localStorage.setItem('yagobi.matches.' + a.c, JSON.stringify({ list: [a.r23], later: [a.r30] })); },
    { c: CAREER, r23: row('2027-05-23', '제노아', false, 1, 0), r30: row('2027-05-30', '볼로냐', true, 0, 5, { restored: 1 }) });
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  let ready = false; for (let i = 0; i < 40 && !ready; i++) { await sleep(500); ready = await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.gameDate === '2027-05-31')).catch(() => false); }
  ok('setup', ready, 'save loaded on 2027-05-31');
  await sleep(6000);
  const r = await pg.evaluate(c => { const R = (JSON.parse(localStorage.getItem('yagobi.crestart') || '{}') || {})[c] || null; return { id: YG.state.data.career, bar: !!document.getElementById('yg-crnew'), gens: R ? R.gens.length : 0, cur: R ? R.cur : null }; }, CAREER);
  ok('same', r.id === CAREER, 'the replayed save keeps its career id: ' + JSON.stringify(r));
  ok('nobar', !r.bar, "no '새 커리어로 보고 기록을 따로' bar");
  ok('nogen', r.gens <= 1, 'no new generation made');
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
