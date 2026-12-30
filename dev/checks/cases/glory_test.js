// recap-glory-v1 (jacob 12-12 "추천 4개"): 시즌 리캡 트로피 페이지 ① 우승 순간 ② 시즌 도장 ③ 커리어 신기록 ④ 진열장 NEW — rcGlory() alone.
// usage: node glory_test.js <live dir>
const fs = require('fs'), path = require('path'), vm = require('vm');
// Engraving is also used in the trophy room. Only the recap needs the season calculations.
const read = name => fs.readFileSync(path.join(process.argv[2] || '.',name),'utf8');
const app = read('app.js');
const pages = read('mod-seasonpages.js');
const src = app.slice(0,app.indexOf('  // One page as a PNG:')) + pages.slice(pages.indexOf('  function rcGlory(d, games) {'));
const i0 = src.indexOf('  // trophy-engrave-v1 (jacob'), i = src.indexOf('  function rcGlory(d, games) {'), j = src.indexOf('\n  }\n', i);
if (i < 0 || j < 0) { console.log('FAIL rcGlory not found'); process.exit(1); }
const store = {}; const ctx = { localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, esc: x => String(x) };
vm.createContext(ctx); vm.runInContext(src.slice(i0 < 0 ? i : i0, j + 4) + ';this.rcGlory=rcGlory;this.rcEngrave=typeof rcEngrave!=="undefined"?rcEngrave:null;this.engPlinth=typeof engPlinth!=="undefined"?engPlinth:null;', ctx);
const G = ctx.rcGlory; const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
const table = (pts, others, played) => [{ team: 'Bradford', mine: true, points: pts, played: played }].concat(others.map((p, k) => ({ team: 'T' + k, points: p, played: played })));
const games = (seq) => seq.split('').map((r, k) => ({ res: r, lg: true, date: '2027-0' + (1 + (k % 9)) + '-01', opp: 'O' + k, gf: 1, ga: 0 }));
// season end: 24 games, champions, nobody else above 50
let seq = 'WWWWWWWWWWWWWWWWWWWDDDDL'; // 19W 4D 1L → 61 pts
let d = { season: '2026/27', division: 'League One', seasonComplete: true, status: { position: 1, played: 24, lost: 1, points: 61 },
  table: table(61, [50, 40, 30], 24), trophies: [{ name: 'League Two', seasons: ['2025/26'] }],
  seasonLines: [{ season: '2025/26', played: 24, points: 50, won: 14, gf: 40, ga: 20, lost: 4 }, { season: '2026/27', current: true, played: 24, points: 61, won: 19, gf: 24, ga: 0, lost: 1 }] };
let g = G(d, games(seq));
const m = g.moments['LeagueOne'];
ok('M1', m && /^7경기 남기고 2위 최종 승점 돌파$/.test(m.head), 'passed the runner-up\'s final points: ' + (m && m.head));
ok('M2', m && m.g && m.g.opp, 'moment points at the deciding game');
ok('S1', g.stamps[0] === '리그 우승', 'title stamp leads: ' + g.stamps.join(','));
ok('S2', g.stamps.indexOf('1패 시즌') >= 0, '1-loss season stamp');
ok('S3', g.stamps.length <= 3, 'max 3 stamps');
ok('R1', g.recs && g.recs.rank === 1 && g.recs.seasons === 2, 'rank 1 of 2 seasons');
ok('R2', g.recs && g.recs.rows.some(r => r.label === '승점' && r.before === '50점'), 'points record vs 50');
ok('R3', g.recs && g.recs.rows.some(r => r.label === '최소 실점'), 'fewest conceded record');
ok('C1', g.shelf && g.shelf.total === 2 && g.shelf.now === 1 && g.shelf.items[1].isNew, 'shelf: old + NEW');
// points deduction (table 58, games add to 61) → no claim
g = G(Object.assign({}, d, { table: table(58, [50, 40, 30], 24) }), games(seq));
ok('M3', !g.moments['LeagueOne'], 'games ≠ table points → no deciding game');
// title already won mid-season → no deciding game (no rival timelines)
g = G(Object.assign({}, d, { seasonComplete: false, trophies: d.trophies.concat([{ name: 'League One', seasons: ['2026/27'] }]) }), games(seq));
ok('M4', !g.moments['LeagueOne'] && g.won.length === 1, 'mid-season title → trophy without a deciding game');
// mid-season: not decided, no title
d = Object.assign({}, d, { seasonComplete: false, status: { position: 1, played: 20, lost: 0, points: 50 }, table: table(50, [45, 40, 30], 20) });
d.seasonLines = [{ season: '2025/26', played: 24, points: 50 }, { season: '2026/27', current: true, played: 20, points: 50, lost: 0 }];
d.trophies = [{ name: 'League Two', seasons: ['2025/26'] }];
g = G(d, games('WWWWWWWWWWWWWWWWDDDDD'.slice(0, 20)));
ok('N1', !Object.keys(g.moments).length, 'no moment mid-season without a title');
ok('N2', g.stamps.indexOf('20경기 무패') >= 0, 'unbeaten-now stamp: ' + g.stamps.join(','));
ok('N3', g.recs && g.recs.now && !g.recs.rows.length, 'pace only, no records mid-season');
ok('N4', !g.shelf || !g.shelf.now, 'no NEW in the shelf mid-season');
// first career: no past → no shelf, no recs
g = G({ season: '2026/27', seasonComplete: true, status: { played: 30 }, trophies: [], seasonLines: [{ season: '2026/27', current: true, played: 30, points: 40 }] }, []);
ok('E1', !g.shelf && !g.recs && !g.stamps.length, 'empty career → nothing extra');
// missing games → no moment (never guess)
d = { season: '2026/27', division: 'L', seasonComplete: true, status: { position: 1, played: 24 }, table: table(61, [50, 40], 24), trophies: [] };
g = G(d, games('WWWWW'));
ok('E2', !g.moments['L'], 'partial game list → no deciding game');
// trophy-engrave-v1: plate + plinth
const E1 = ctx.rcEngrave({ season: '2026/27', club: 'Bradford', manager: 'YagoBi', trophies: [{ name: 'League One', seasons: ['2024/25'] }],
  seasonLines: [{ season: '2026/27', division: 'League One', played: 46, points: 109, won: 32, drawn: 13, lost: 1 }] }, 'League One', '2026/27', null);
ok('G1', E1.years.join(',') === '2024/25,2026/27' && E1.count === 2, 'years stack: ' + E1.years.join(','));
ok('G2', E1.line === '2026/27 · Bradford · 승점 109 · 32승 13무 1패', 'plate line: ' + E1.line);
ok('G3', E1.mgr === '', 'manager name off by default');
store['yagobi.engrave.mgr'] = '1';
ok('G4', ctx.rcEngrave({ season: '2026/27', club: 'B', manager: 'YagoBi' }, 'Cup', '2026/27', { g: { opp: 'Wigan', gf: 2, ga: 1 } }).mgr === '감독 YagoBi', 'manager name when turned on');
ok('G5', /결승 상대 Wigan 2-1/.test(ctx.rcEngrave({ season: '2026/27', club: 'B' }, 'Cup', '2026/27', { head: '결승', g: { opp: 'Wigan', gf: 2, ga: 1 } }).line), 'cup plate names the final');
ok('G5b', ctx.rcEngrave({ season: '2026/27', club: 'B' }, 'Cup', '2026/27', { head: '마지막 경기', g: { opp: 'Wigan', gf: 2, ga: 1 } }).line === '2026/27 · B', 'no stage → no "결승 상대"');
ok('G5c', ctx.rcEngrave({ season: '2026/27', club: 'B' }, 'Cup', '2026/27', { head: '준결승', g: { opp: 'Wigan', gf: 2, ga: 1 } }).line === '2026/27 · B', 'semi-final → no "결승 상대"');
ok('G5d', ctx.rcEngrave({ season: '2026/27', club: 'B', division: 'League One' }, 'League One', '2026/27', { head: '결승', g: { opp: 'Wigan', gf: 2, ga: 1 } }).line === '2026/27 · B', 'league trophy never takes the cup wording');
const P = ctx.engPlinth({ years: ['2019/20', '2020/21', '2022/23', '2024/25', '2026/27'] }, '2026/27');
ok('G8', /첫 우승/.test(ctx.engPlinth({ years: ['2026/27'] }, '2026/27')), 'first win: 첫 우승 on the plinth');
ok('G6', (P.match(/<i/g) || []).length === 4 && /\+1 · /.test(P) && /class="new">26\/27/.test(P), 'plinth: 4 places, +1, newest glows');
ok('G7', /empty/.test(ctx.engPlinth({ years: ['2024/25', '2026/27'] }, '2026/27')) && !/empty/.test(ctx.engPlinth({ years: ['2026/27'] }, '2026/27')), 'empty place only for repeat winners');
let fail = 0; rows.forEach(r => { if (!r[1]) fail++; console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + ' ' + r[2]); });
console.log((rows.length - fail) + '/' + rows.length); process.exit(fail ? 1 : 0);
