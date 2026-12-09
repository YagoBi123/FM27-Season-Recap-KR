// 같은 클럽 새 커리어 경우의 수 (cid-restart-v1: jacob 12-08, 새 브래드퍼드 커리어에 예전 브래드퍼드 기록이 보임). usage: node cr_test.js <live dir> [port] → exit 0 = all pass.
// FM gives a new game of the same club and manager the same d.career; each generation keeps its own records, told apart by FM's results.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27266);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'cr-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASE = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../livetest/live_v52.json'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CAREER = '"cr 테스트"|잉글랜드 - 2026년/7월/1일', CLUB = BASE.club;
const OLD = [['2026-08-08', '노츠 카운티', true, 2, 1], ['2026-08-15', '케임브리지', false, 1, 1], ['2026-09-01', '레이턴 오리엔트', true, 3, 0]];
const rec = L => L.map(x => ({ date: x[0], comp: '리그 원', opp: x[1], home: x[2], league: true, res: x[3] > x[4] ? 'W' : x[3] < x[4] ? 'L' : 'D', gf: x[3], ga: x[4] })).reverse();
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', career: CAREER, club: CLUB, season: '2026/27' }, o)));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  ctl({ gdate: '2026-09-02', patch: { recent: rec(OLD), lastMatch: null, liveMatch: { scores: [] } } });
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage();
  // cid-gen-v1: what 야고비 tells the mod (which restart generation to file under); the mock answers ok
  const GEN = []; await pg.route('**/api/career-link', rt => { try { const j = JSON.parse(rt.request().postData() || '{}'); if (j.action === 'gen') GEN.push(j.gen); } catch (e) { } rt.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(a => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1');
    // the old career's own match archive (as 야고비 kept it while it was played)
    localStorage.setItem('yagobi.matches.' + a.c, JSON.stringify({ list: a.old.map(x => ({ date: x[0], home: x[2] ? a.club : x[1], away: x[2] ? x[1] : a.club, hs: x[2] ? x[3] : x[4], as: x[2] ? x[4] : x[3], comp: '리그 원', mineHome: x[2] })).reverse() })); }, { c: CAREER, club: CLUB, old: OLD });
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  const E = (fn, arg) => pg.evaluate(fn, arg);
  const ready = async gd => { for (let i = 0; i < 40; i++) { await sleep(500); const r = await E(a => !!(window.YG && YG.state && YG.state.data && YG.state.data.gameDate === a), gd).catch(() => false); if (r) return true; } return false; };
  const cid = () => E(() => YG.state.data.career); const a0 = CAREER;
  ok('setup', await ready('2026-09-02'), 'old career loaded');
  ok('A', (await cid()) === CAREER, 'old career keeps its id: ' + await cid());
  // a NEW game of the same club: same name, same start day, back in July, no results yet
  ctl({ gdate: '2026-07-13', bump: 2, patch: { recent: [], lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupB', await ready('2026-07-13'), 'new game loaded');
  await sleep(1500);
  let r = await E(() => ({ id: YG.state.data.career, bar: !!document.getElementById('yg-crnew'), n: (JSON.parse(localStorage.getItem('yagobi.matches.' + YG.state.data.career) || '{}').list || []).length }));
  ok('B', r.id === CAREER + '#r2026-07-13' && r.n === 0, 'new game gets its own records (no 케임브리지 1-1 from the old one): ' + JSON.stringify(r));
  await sleep(5500); r = await E(() => !!document.getElementById('yg-crnew'));
  ok('B-bar', r, "quiet bar '새 커리어로 보고 기록을 따로' with '예전 커리어 이어서'");
  // the new career plays its first match: another score on the same day → still the new one
  ctl({ gdate: '2026-08-10', bump: 3, patch: { recent: rec([['2026-08-08', '노츠 카운티', true, 0, 0]]), lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupC', await ready('2026-08-10'), 'new game day 2');
  ok('C', (await cid()) === CAREER + '#r2026-07-13', 'new career after its first match (0-0, the old one won 2-1): ' + await cid());
  // the OLD save is opened again → its results agree with the old archive → old records back
  ctl({ gdate: '2026-09-02', bump: 4, patch: { recent: rec(OLD), lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupD', await ready('2026-09-02'), 'old save again');
  ok('gen-B', GEN.includes('#r2026-07-13'), 'mod told the new generation: ' + JSON.stringify(GEN));
  ok('D', (await cid()) === CAREER, 'old save reopened → old records: ' + await cid());
  // and the new one again
  ctl({ gdate: '2026-08-10', bump: 5, patch: { recent: rec([['2026-08-08', '노츠 카운티', true, 0, 0]]), lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupE', await ready('2026-08-10'), 'new save again');
  ok('E', (await cid()) === CAREER + '#r2026-07-13', 'new save reopened → new records: ' + await cid());
  await sleep(1500); ok('gen-D', GEN.lastIndexOf('') > GEN.indexOf('#r2026-07-13'), 'old save → mod back to the first generation: ' + JSON.stringify(GEN));
  ok('reg', await E(() => { const R = JSON.parse(localStorage.getItem('yagobi.crestart') || '{}'); const k = Object.keys(R)[0]; return R[k] && R[k].gens.length === 2; }), 'two generations, nothing deleted');
  // the OLD save loaded back to its first days (no result yet): '예전 커리어 이어서' joins it back, and it stays joined the next day
  await E(() => { localStorage.removeItem('yagobi.crestart'); });
  ctl({ gdate: '2026-07-13', bump: 6, patch: { recent: [], lastMatch: null, liveMatch: { scores: [] } } });
  await pg.reload(); ok('setupF', await ready('2026-07-13'), 'early save of the old career');
  await sleep(6000);
  await E(() => { const x = document.querySelector('#yg-crnew [data-cr="old"]'); if (x) x.click(); });
  await sleep(1000); ok('setupF2', await ready('2026-07-13'), 'reloaded');
  ok('F', (await cid()) === CAREER, "'예전 커리어 이어서' → old records: " + await cid());
  ctl({ gdate: '2026-07-14', bump: 7, patch: { recent: [], lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupG', await ready('2026-07-14'), 'next day');
  ok('G', (await cid()) === CAREER && !(await E(() => !!document.getElementById('yg-crnew'))), 'stays the old career the next day, no bar: ' + await cid());
  // cid-restart-v2: the old career already reached a later season, so the DLL calls the new game a 과거 세이브 (archive) → still a new game here
  await E(() => { localStorage.removeItem('yagobi.crestart'); });
  ctl({ gdate: '2026-07-13', bump: 8, patch: { recent: [], lastMatch: null, liveMatch: { scores: [] }, archive: true, latestSeason: '2029/30' } });
  await pg.reload(); ok('setupH', await ready('2026-07-13'), 'restart after the old career reached 2029/30');
  await sleep(1500);
  r = await E(() => ({ id: YG.state.data.career, ar: YG.state.data.archive, bn: !!document.querySelector('.arch-bn') }));
  ok('H', /#r2026-07-13$/.test(r.id) && r.ar === false && !r.bn, 'new game, not a 과거 세이브: ' + JSON.stringify(r));
  ctl({ gdate: '2026-09-02', bump: 9, patch: { recent: rec(OLD), lastMatch: null, liveMatch: { scores: [] }, archive: true, latestSeason: '2029/30' } });
  ok('setupI', await ready('2026-09-02'), 'an older save of the OLD career (archive visit)');
  r = await E(() => ({ id: YG.state.data.career, ar: YG.state.data.archive }));
  ok('I', r.id === a0 && r.ar === true, "the old career's older save stays a 과거 세이브: " + JSON.stringify(r));
  // cid-restart-v3 (jacob 12-08 PC): the new career began before the split existed, so its rows went into the old store's list and the
  // old career's rows sit on the 'later' shelf; FM's results agree with the list → the shelf moves to a generation of its own
  await E(a => { localStorage.removeItem('yagobi.crestart'); const C = a.club, R = (d, o, h, x, y) => ({ id: d + '|' + (h ? C : o) + '|' + (h ? o : C), date: d, home: h ? C : o, away: h ? o : C, hs: h ? x : y, as: h ? y : x, comp: '리그 원', mineHome: h });
    localStorage.setItem('yagobi.matches.' + a.c, JSON.stringify({ list: [R('2026-08-18', '로더럼', false, 1, 0), R('2026-08-08', '노츠 카운티', false, 2, 2)], live: null, later: [R('2026-08-21', '셰필드 웬즈데이', false, 1, 1), R('2026-08-18', '뉴캐슬 U21', true, 2, 0), R('2026-08-08', '위건', true, 3, 0)] })); }, { c: CAREER, club: CLUB });
  ctl({ gdate: '2026-08-20', bump: 19, patch: { recent: rec([['2026-08-08', '노츠 카운티', false, 2, 2], ['2026-08-18', '로더럼', false, 1, 0]]), lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupK', await ready('2026-08-20'), 'mixed store loaded'); await sleep(1200);
  r = await E(a => { const S = JSON.parse(localStorage.getItem('yagobi.matches.' + a) || '{}'), O = JSON.parse(localStorage.getItem('yagobi.matches.' + a + '#o2026-08-08') || '{}'), G = (JSON.parse(localStorage.getItem('yagobi.crestart') || '{}')[a] || {}).gens || [];
    return { id: YG.state.data.career, list: (S.list || []).length, later: (S.later || []).length, old: (O.list || []).length, gens: G.length }; }, CAREER);
  ok('K', r.id === CAREER && r.list === 2 && r.later === 0 && r.old === 3 && r.gens === 2, 'old career shelf moved to its own generation, new rows stay: ' + JSON.stringify(r));
  // cr-redo-v1 (PC 12-09 Venezia): the save loaded again and the last match played again with another score = the same career (no split)
  await E(a => { localStorage.removeItem('yagobi.crestart'); localStorage.setItem('yagobi.matches.' + a.c, JSON.stringify({ list: a.old.map(x => ({ id: x[0] + '|' + x[1], date: x[0], home: x[2] ? a.club : x[1], away: x[2] ? x[1] : a.club, hs: x[2] ? x[3] : x[4], as: x[2] ? x[4] : x[3], comp: '리그 원', mineHome: x[2] })).reverse(), live: null })); }, { c: CAREER, club: CLUB, old: OLD });
  ctl({ gdate: '2026-09-02', bump: 60, patch: { recent: rec([OLD[0], OLD[1], ['2026-09-01', '레이턴 오리엔트', true, 1, 1]]), lastMatch: null, liveMatch: { scores: [] } } });
  await pg.reload(); await ready('2026-09-02'); await sleep(4000);
  r = await E(a => ({ id: YG.state.data.career, gens: ((JSON.parse(localStorage.getItem('yagobi.crestart') || '{}')[a]) || {}).gens || [] }), CAREER);
  ok('R', r.id === CAREER && r.gens.length <= 1, 'replayed last match (3-0 → 1-1) keeps the career: ' + JSON.stringify(r));
  // cr-redo-v2 (Fable X1/X2): ANOTHER career on the same real fixtures; first shared day happens to end with the same score, the next two differ
  for (const [nm, recs, gd] of [['X1', [OLD[0], ['2026-08-15', '케임브리지', false, 0, 3], ['2026-09-01', '레이턴 오리엔트', true, 1, 1]], '2026-09-02'], ['X2', [OLD[0], ['2026-08-15', '케임브리지', false, 0, 3], ['2026-09-01', '레이턴 오리엔트', true, 1, 1], ['2026-09-05', '로더럼', false, 0, 0], ['2026-09-12', '위건', true, 2, 2]], '2026-09-13']]) {
    await E(a => { localStorage.removeItem('yagobi.crestart'); Object.keys(localStorage).filter(k => k.indexOf('yagobi.matches.' + a.c) === 0).forEach(k => localStorage.removeItem(k)); localStorage.setItem('yagobi.matches.' + a.c, JSON.stringify({ list: a.old.map(x => ({ id: x[0] + '|' + x[1], date: x[0], home: x[2] ? a.club : x[1], away: x[2] ? x[1] : a.club, hs: x[2] ? x[3] : x[4], as: x[2] ? x[4] : x[3], comp: '리그 원', mineHome: x[2] })).reverse(), live: null })); }, { c: CAREER, club: CLUB, old: OLD.concat([['2026-09-05', '로더럼', false, 2, 0], ['2026-09-12', '위건', true, 1, 0]]) });
    ctl({ gdate: gd, bump: 70 + nm.length + (nm === 'X2' ? 5 : 0), patch: { recent: rec(recs), lastMatch: null, liveMatch: { scores: [] } } });
    await pg.reload(); await ready(gd); await sleep(4000);
    r = await E(a => ({ id: YG.state.data.career, gens: ((JSON.parse(localStorage.getItem('yagobi.crestart') || '{}')[a]) || {}).gens || [] }), CAREER);
    ok(nm, r.id !== CAREER, 'other career (1 same score, then ' + (recs.length - 1) + ' other scores) is split: ' + JSON.stringify(r));
  }
  try { const L = fs.readFileSync(path.join(RUN, 'applog.txt'), 'utf8').split('\n').filter(l => /error|Error|TypeError/.test(l)); ok('errors', !L.length, 'app errors: ' + L.slice(0, 3).join(' | ').slice(0, 300)); } catch (e) { ok('errors', true, 'no app log'); }
  await b.close(); srv.kill();
  rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' · ' + r[2]));
  process.exit(rows.every(r => r[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
