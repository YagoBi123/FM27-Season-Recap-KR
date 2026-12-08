// night test 12-09 (미들즈브러): (1) plot-unsaved-v1 — a match played and NOT saved (FM loaded back to its day) must not stay as
// 오늘의 줄거리 '지난 경기 결말'; (2) live-shape-v1 — fan chat's {f} is the shape on the pitch now (3-4-3 loaded at kick-off), not d.formation.
// usage: node n9_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27290);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'n9-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', patch: { liveMatch: { scores: [] } } }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(6000);
  const r1 = await pg.evaluate(() => new Promise(res => {
    const d0 = YG.state.data, d = JSON.parse(JSON.stringify(d0)), opp = '버밍엄', gd = '2027-10-20';
    d.gameDate = gd; d.next = [{ date: gd, opp: opp, comp: '챔피언십', home: false, league: true }].concat((d.next || []).slice(1));
    d.recent = [{ date: '2027-10-13', opp: '밀월', comp: '챔피언십', home: true, league: true, res: 'D', gf: 0, ga: 0 }]; d.lastMatch = { done: true, date: '2027-10-13', home: d.club, away: '밀월', hs: '0', as: '0' }; d.liveMatch = { scores: [] };
    const k = YG.careerKey(d, 'plot'), E = [{ c: 'no', l: '내려감', t: '13위 → 13위 (경기 직후)', s: '0-2' }];
    const put = last => { const s = { hist: [], last: Object.assign({ club: d.club, e: E }, last) }; localStorage.setItem(k, JSON.stringify(s)); };
    put({ g: gd + '|' + opp, opp: opp, home: false, gf: 0, ga: 2, res: 'L', date: gd });
    YG.loadMod('plot', () => { try {
      const P = YG.mods.plot; P.tick(d); const a = JSON.parse(localStorage.getItem(k) || '{}');
      // control: an ending FM already lists as played stays
      const d2 = Object.assign({}, d, { career: (d.career || 'c') + '-ctl', season: (d.season || '') + '~' }), k2 = YG.careerKey(d2, 'plot');   // another key (the module caches its store per key)
      localStorage.setItem(k2, JSON.stringify({ hist: [], last: { club: d.club, e: E, g: '2027-10-13|밀월', opp: '밀월', home: true, gf: 0, ga: 0, res: 'D', date: '2027-10-13' } })); P.tick(d2);
      const c = JSON.parse(localStorage.getItem(k2) || '{}');
      // plot-unsaved-v2: the same fixture later played for real (1-0) and saved → the old 0-2 ending is rewritten from it (stories kept) or dropped
      const d3 = Object.assign({}, d, { career: (d.career || 'c') + '-v2', gameDate: '2027-10-21', next: (d.next || []).slice(1), recent: [{ date: gd, opp: opp, comp: '챔피언십', home: false, league: true, res: 'W', gf: 1, ga: 0 }].concat(d.recent), lastMatch: { done: true, date: gd, home: opp, away: d.club, hs: '0', as: '1' } }), k3 = YG.careerKey(d3, 'plot');
      localStorage.setItem(k3, JSON.stringify({ hist: [], last: { club: d.club, e: E, st: [{ key: 's1', kind: 'season', tag: '', title: 't', meta: { pos: 13 } }], g: gd + '|' + opp, opp: opp, home: false, gf: 0, ga: 2, res: 'L', date: gd } })); P.tick(d3);
      const v2 = JSON.parse(localStorage.getItem(k3) || '{}').last || null;
      const d4 = Object.assign({}, d3, { career: (d.career || 'c') + '-v2b', season: (d3.season || '') + '·' }), k4 = YG.careerKey(d4, 'plot');
      localStorage.setItem(k4, JSON.stringify({ hist: [], last: { club: d.club, e: E, g: gd + '|' + opp, opp: opp, home: false, gf: 0, ga: 2, res: 'L', date: gd } })); P.tick(d4);
      const v2b = JSON.parse(localStorage.getItem(k4) || '{}').last || null;
      res({ gone: !a.last, kept: !!(c.last && c.last.g === '2027-10-13|밀월'), v2: v2 && v2.gf + '-' + v2.ga + ' ' + v2.res, v2b: v2b ? 'kept' : 'dropped' });
    } catch (e) { res({ err: String(e) }); } });
  }));
  ok('unsaved', r1.gone, "an unsaved 0-2 on FM's own match day (still listed as next) is not '지난 경기 결말': " + JSON.stringify(r1));
  ok('kept', r1.kept, 'an ending FM lists as played stays');
  ok('replayed', r1.v2 === '1-0 W' && r1.v2b === 'dropped', 'same fixture played again for real (1-0): ending rewritten from it, or dropped without stories: ' + JSON.stringify(r1));
  const r2 = await pg.evaluate(() => {
    const B = { GK: 1, CB: 16, RB: 4, LB: 8, RWB: 32, LWB: 64, CDM: 128, RM: 256, LM: 512, CM: 1024, RW: 2048, LW: 4096, CAM: 8192, ST: 16384 };
    const men = ps => ps.map((p, i) => ({ name: 'P' + i, x: { Position: B[p] } }));
    const d = ps => ({ club: 'Us', liveMatch: { match: { live: true, mineHome: true, home: 'Us', away: 'Them', hMen: men(ps), aMen: [] } } });
    return {
      a343: YG.liveShape(d(['GK', 'CB', 'CB', 'CB', 'LWB', 'RWB', 'CM', 'CM', 'LW', 'RW', 'ST'])),
      a4231: YG.liveShape(d(['GK', 'LB', 'CB', 'CB', 'RB', 'CM', 'CM', 'LW', 'CAM', 'RW', 'ST'])),
      a433: YG.liveShape(d(['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CM', 'LW', 'RW', 'ST'])),
      a442: YG.liveShape(d(['GK', 'LB', 'CB', 'CB', 'RB', 'LM', 'CM', 'CM', 'RM', 'ST', 'ST'])),
      red: YG.liveShape(d(['GK', 'LB', 'CB', 'CB', 'RB', 'LM', 'CM', 'CM', 'RM', 'ST'])),
    };
  });
  ok('shape', r2.a343 === '3-4-3' && r2.a4231 === '4-2-3-1' && r2.a433 === '4-3-3' && r2.a442 === '4-4-2' && r2.red === null, 'live shape named like FM: ' + JSON.stringify(r2));
  // live-day-v1: FM's full read a day behind during our match → the top bar takes the match's day
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 0.5, start: 30, date: '2027-10-20', gdate: '2027-10-19' }));
  await sleep(5000);
  const r3 = await pg.evaluate(() => ({ gd: YG.state.data.gameDate, top: YG.topDate(YG.state.data), bar: (document.getElementById('gameDate') || {}).textContent }));
  ok('liveday', String(r3.top).slice(0, 10) === '2027-10-20' && /10\.20/.test(r3.bar || ''), 'top bar = the live match day: ' + JSON.stringify(r3));
  const pn = fs.readFileSync(path.join(LIVE, 'mod-pnote.js'), 'utf8'), hx = fs.readFileSync(path.join(LIVE, 'mod-hubx.js'), 'utf8'), ap = fs.readFileSync(path.join(LIVE, 'app.js'), 'utf8');
  ok('round', /Math\.round\(\+S0\.change/.test(pn), "영입 가성비 % rounded");
  ok('onecount', !/'신문 D-'/.test(ap) && !/'다음 경기까지 ' \+ gap/.test(hx), 'no second/third day count (신문 D-N, 다음 경기까지 N일 = gap after it)');
  // intret-v1: FM's packed GameDate in training.players[].intReturn ("GameDate { Data1 = N … }") is read as a date
  const r4 = await pg.evaluate(() => new Promise(res => YG.loadMod('sched', () => { try {
    const d = JSON.parse(JSON.stringify(YG.state.data)); d.gameDate = '2027-10-23'; d.next = [{ date: '2027-10-23', opp: '볼턴', comp: 'EFL 챔피언십', home: false, league: true }];
    d.training = { players: [{ name: 'Back Man', intReturn: 'GameDate { Data1 = 265752832, Type = FmdateSiDate }' }, { name: 'Away Man', intReturn: 'GameDate { Data1 = 265760512, Type = FmdateSiDate }' }] };
    res(YG.sched.intlOf(d)); } catch (e) { res({ err: String(e) }); } })));
  ok('intret', !Object.keys(r4).some(k => /back/i.test(k)) && Object.keys(r4).some(k => /away/i.test(k) && r4[k] === '2027-10-30'), 'packed return date 9/30 = back, 10/30 = still away: ' + JSON.stringify(r4));
  // fm-day-v1: the full read stuck on the last match's day, FM's own day (DLL peek, 'fmDay') wins
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', date: '2027-10-20', bump: 5, patch: { liveMatch: { scores: [] }, fmDay: '2027-10-24', next: [{ date: '2027-10-24', opp: '렉섬', comp: '챔피언십', home: false, league: true }] } }));
  await sleep(6000);
  const r5 = await pg.evaluate(() => ({ gd: YG.state.data.gameDate, read: YG.state.data.gameDateRead, bar: (document.getElementById('gameDate') || {}).textContent }));
  ok('fmday', r5.gd === '2027-10-24' && /10\.24/.test(r5.bar || ''), "FM's own day over a stale full read: " + JSON.stringify(r5));
  const src = fs.readFileSync(path.join(LIVE, 'mod-fanchat.js'), 'utf8');
  ok('nostale', !/f: d\.formation/.test(src) && !/s\.f \|\| '4-2-3-1'/.test(src), "fan chat no longer falls back to d.formation / '4-2-3-1'");
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
