// num-why-v1 (director plan 4): a player's season number → the matches it is made of.  node numwhy_test.js <live dir>
// Done means: the parts add up to FM's number with no gap, no match twice, no other season or other man mixed in, an empty period says 기록 부족.
global.window = { YG: { mods: {}, isFriendlyComp: c => /친선/.test(c || ''), cleanName: n => String(n).trim(), lastName: n => String(n).trim().split(' ').pop(), esc: s => String(s).replace(/</g, '&lt;') } };
global.document = { addEventListener() { }, getElementById() { return null; } };
require(require('path').resolve(process.argv[2], 'mod-numwhy.js'));
const N = window.YG.mods.numwhy; let ok = true; const is = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) ok = false; };
const d = { club: '버밍엄', season: '2026/27', division: '챔피언십' }, p = { name: 'Jay Stansfield', id: 77, goals: 15, assists: 4, apps: 17 };
const man = (n, g, o) => Object.assign({ n, sub: false, min: 90, m: { name: n, rating: 7, goals: g, assists: 0 } }, o || {});
const rec = (date, comp, g, o) => Object.assign({ id: date + '|x', date, opp: '상대 ' + date.slice(5), home: true, comp, gf: 2, ga: 0, res: 'W', season: '2026/27', league: comp === '챔피언십', men: [man('Jay Stansfield', g), man('Other Man', 1)] }, o || {});
const led = (date, comp, g, o) => Object.assign({ id: date + '|x', date, opp: '상대 ' + date.slice(5), gf: 2, ga: 0, res: 'W', home: true, comp, league: comp === '챔피언십', multi: false, ps: [{ n: 'Jay Stansfield', id: 77, g, a: 0, m: 90, r: 7 }, { n: 'Other Man', id: 5, g: 1, a: 0, m: 90 }] }, o || {});
const days = n => Array.from({ length: n }, (_, i) => '2026-09-' + String(i + 1).padStart(2, '0'));
// 1. league 13 + cup 2 = 15, every match both in the ledger and in the reports
let L = days(13).map(x => led(x, '챔피언십', 1)).concat([led('2026-10-01', 'FA컵', 1), led('2026-10-08', 'FA컵', 1)]), R = L.map(g => rec(g.date, g.comp, 1));
let b = N.build(d, p, 'goals', R, L);
is(b.lg === 13 && b.cup === 2 && b.found === 15 && b.miss === 0 && b.over === 0, '리그 13 + 컵 2 = 15, 오차 0 (' + N.sumLine(b) + ')');
is(N.sumLine(b) === '리그 13 + 컵 2 = 15', 'the line reads 리그 13 + 컵 2 = 15');
is(b.items.length === 15 && new Set(b.items.map(i => i.date)).size === 15, 'a match in both stores is listed once');
is(b.items[0].date === '2026-10-08' && b.items[0].id === '2026-10-08|x', 'newest first, with the id that opens the match');
// 2. what 야고비 does not hold is its own part, and the parts still add up
b = N.build(d, p, 'goals', R.slice(3), L.slice(3));
is(b.found === 12 && b.miss === 3 && N.sumLine(b) === '리그 10 + 컵 2 + 기록 부족 3 = 15', 'three matches not kept → 기록 부족 3, still = 15');
is(/기록 부족 3골/.test(N.html(b)), 'the box says 기록 부족 3골');
// 3. nothing kept at all
b = N.build(d, p, 'goals', [], []);
is(b.items.length === 0 && b.miss === 15 && /기록 부족: 골이 나온 경기가/.test(N.html(b)), 'an empty period says 기록 부족, lists nothing');
// 4. a second record of the same day, another season, another man's lines
b = N.build(d, p, 'goals', [rec('2026-09-01', '챔피언십', 1), rec('2026-09-01', '챔피언십', 1), rec('2025-09-01', '챔피언십', 2, { season: '2025/26' })], []);
is(b.found === 1 && b.items.length === 1, 'same day twice counts once, last season stays out');
b = N.build(d, p, 'goals', [], [led('2026-09-01', '챔피언십', 2, { ps: [{ n: 'Jay Stansfield', id: 12, g: 2, a: 0, m: 90 }] })]);
is(b.found === 0, 'a ledger line of another man with the same name (other id) is not his');
b = N.build(d, p, 'goals', [rec('2026-09-01', '챔피언십', 0, { men: [man('J. Stansfield', 1), man('Other Man', 0)] })], []);
is(b.found === 1, "the report's short name (J. Stansfield) is found");
b = N.build(d, p, 'goals', [rec('2026-09-01', '챔피언십', 0, { men: [man('J. Stansfield', 1), man('Joe Stansfield', 1)] })], []);
is(b.found === 0, 'two men who fit the short name: neither is taken');
// 5. several matches read in one go: the ledger cannot split them, the reports can
b = N.build(d, p, 'goals', [rec('2026-09-01', '챔피언십', 1), rec('2026-09-04', '챔피언십', 2)], [led('2026-09-04', '챔피언십', 3, { multi: true })]);
is(b.found === 3 && b.items.length === 2 && b.items.every(i => i.src === 'rec'), 'a lumped ledger entry is not used, the two reports are (1 + 2)');
// 6. the ledger wins where both have a number (it is FM's own count), the report adds 선발/교체
b = N.build(d, p, 'goals', [rec('2026-09-01', '챔피언십', 1, { men: [man('Jay Stansfield', 1, { sub: true, min: 28 })] })], [led('2026-09-01', '챔피언십', 2)]);
is(b.found === 2 && b.items[0].sub === true && b.items[0].src === 'led', 'ledger number 2, 교체 from the report');
// 7. a replayed match is marked 정정 and falls back to its report
b = N.build(d, p, 'goals', [rec('2026-09-01', '챔피언십', 1)], [led('2026-09-01', '챔피언십', 0, { replay: 1, ps: [] })]);
is(b.found === 1 && b.items[0].fix === true && /정정/.test(N.html(b)), 'replayed match: 정정');
// 8. appearances: 선발 and 교체, friendlies named, more found than FM says is said, never hidden
b = N.build(d, Object.assign({}, p, { apps: 3 }), 'apps', [rec('2026-09-01', '챔피언십', 0), rec('2026-09-02', 'FA컵', 0, { men: [man('Jay Stansfield', 0, { sub: true, min: 20 })] })], [led('2026-08-01', '친선 경기', 0, { league: false })]);
is(b.found === 3 && b.starts === 1 && b.subs === 1 && b.fr === 1 && N.sumLine(b) === '리그 1 + 컵 1 + 친선 1 = 3', '출전 3 = 리그 1 + 컵 1 + 친선 1, 선발 1 교체 1');
b = N.build(d, Object.assign({}, p, { goals: 1 }), 'goals', [rec('2026-09-01', '챔피언십', 1), rec('2026-09-02', '챔피언십', 1)], []);
is(b.over === 1 && /FM 숫자 1/.test(N.sumLine(b)), 'more found than FM says: both numbers shown');
is(N.build(d, { name: 'X' }, 'goals', [], []) === null, 'no FM number → no box');
// 9. num-why-v4: our row of the league table. League results only, each day once, the gap named.
const tr = (date, comp, gf, ga, o) => Object.assign({ id: date + '|t', date, opp: '상대', home: true, comp, gf, ga, res: gf > ga ? 'W' : gf < ga ? 'L' : 'D', season: '2026/27', league: comp === '챔피언십', men: [] }, o || {});
const TR = [tr('2026-08-01', '챔피언십', 2, 0), tr('2026-08-08', '챔피언십', 1, 1), tr('2026-08-15', '챔피언십', 0, 3), tr('2026-08-20', 'FA컵', 4, 0), tr('2026-08-22', '챔피언십', 3, 1), tr('2026-08-22', '챔피언십', 3, 1), tr('2025-08-22', '챔피언십', 5, 0, { season: '2025/26' }), tr('2026-07-10', '친선 경기', 6, 0, { league: null })];
const row = { mine: true, won: 2, drawn: 1, lost: 1, gf: 6, ga: 5 };
let t = N.teamBuild(d, row, 'won', TR);
is(t.found === 2 && t.miss === 0 && t.items.length === 2 && N.sumLine(t) === '리그 2 = 2', '승 2 = 리그 2경기 (컵 · 친선 · 지난 시즌 · 같은 날 두 번은 빠짐)');
t = N.teamBuild(d, row, 'gf', TR); is(t.found === 6 && t.items.length === 3 && t.miss === 0, '득점 6 = 2 + 1 + 3, 무득점 경기는 줄에 없음');
t = N.teamBuild(d, row, 'ga', TR); is(t.found === 5 && t.miss === 0, '실점 5 = 1 + 3 + 1');
t = N.teamBuild(d, Object.assign({}, row, { lost: 3 }), 'lost', TR); is(t.found === 1 && t.miss === 2 && /기록 부족 2패/.test(N.html(t)), '패 3 중 1경기만 남음 → 기록 부족 2패');
t = N.teamBuild(d, Object.assign({}, row, { drawn: 0 }), 'drawn', TR); is(t.over === 1 && /순위표가 아직/.test(N.sumLine(t)), '순위표보다 많이 찾으면 두 숫자를 다 말함');
is(N.teamBuild(d, null, 'won', TR) === null && N.teamBuild(d, row, 'points', TR) === null, 'no row or another column → no box');
// 10. key-ko-v1: Korean names are told apart (NFD used to take every Hangul name down to nothing, so any two matched)
b = N.build(d, { name: '손흥민', goals: 1 }, 'goals', [rec('2026-09-01', '챔피언십', 0, { men: [man('김민재', 2), man('손흥민', 1)] })], []);
is(b.found === 1, 'a Korean name finds its own line, not the first man in the list');
console.log(ok ? 'ALL OK' : 'FAILED'); process.exit(ok ? 0 : 1);
