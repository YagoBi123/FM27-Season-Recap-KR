// mom-fm-v1 (PC 12-27, 제천 2-0): the MOM card went to 오인표 '8.6' (his real rating 7.7) while FM's best was Euller 8.1. Worked out from a rounded
// season average a rating can be off by half a point and more, so cards and deck points wait for FM's own ratings. usage: node mom_rate_test.js [live dir]
const fs = require('fs'), path = require('path'), LIVE = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live'));
const src = fs.readFileSync(path.join(LIVE, 'app.js'), 'utf8'), rows = [], ok = (n, c, m) => rows.push([n, !!c, m]);
const cut = n => { const a = src.indexOf('\n  function ' + n + '('), l = src.slice(a + 1, src.indexOf('\n', a + 1)); return /\}\s*$/.test(l) ? l : src.slice(a, src.indexOf('\n  }\n', a) + 4); };
function app() {
  const store = {}, given = [], recs = { list: [] };
  const api = new Function('saveJson', 'loadJson', 'mcStore', 'cleanName', 'posName', 'mcGd', 'diagNote', 'deckBuild', 'loadMod', 'modDiag', 'window',
    "function perfKey() { return 'perf'; }\n" + ['perfFm', 'perfReady', 'perfDeck', 'perfAll', 'perfTick'].map(cut).join('\n') + '\nreturn { perfTick, perfReady, perfAll };')(
    (k, v) => { store[k] = JSON.stringify(v); }, (k, v) => store[k] ? JSON.parse(store[k]) : v, () => recs, s => String(s), s => s, d => d.gameDate, () => {}, () => ({ cards: [1] }), (m, f) => f(), () => {},
    { YG: { mods: { deckpts: { score: (d, g) => given.push([g.id, g.ps.map(x => x.n + ' ' + x.r).join(',')]) } } } });
  return Object.assign(api, { given, recs });
}
const before = { club: '우리', gameDate: '2026-07-14', recent: [{ date: '2026-07-11', opp: '전남', res: 'W', gf: 1, ga: 0, home: true }], squad: [{ name: 'Oh', apps: 20, rating: 7.0, minutes: 1800 }, { name: 'Euller', apps: 20, rating: 7.1, minutes: 1800 }] };
const after = Object.assign({}, before, { gameDate: '2026-07-15', recent: [{ date: '2026-07-15', opp: '제천', res: 'W', gf: 2, ga: 0, home: true }].concat(before.recent), squad: [{ name: 'Oh', apps: 21, rating: 7.08, minutes: 1890 }, { name: 'Euller', apps: 21, rating: 7.12, minutes: 1890 }] });
const rec = { date: '2026-07-15', home: '우리', away: '제천', hs: 2, as: 0, hMen: [{ name: 'Oh', rating: 7.7 }, { name: 'Euller', rating: 8.1 }], aMen: [] };
let A = app(); A.perfTick(before); A.perfTick(after); let g = A.perfAll(after).games[0];
ok('the worked-out rating is wrong here (the case)', g.ps[0].r > 8.5 && g.ps[0].r > g.ps[1].r, g.ps); ok('nothing is handed out on it', !A.perfReady(after, g) && !A.given.length, A.given);
A.recs.list.push(rec); A.perfTick(after); g = A.perfAll(after).games[0];
ok("FM's own ratings come in on the next read", g.fm === 1 && g.ps[0].r === 7.7 && g.ps[1].r === 8.1, g); ok('now it may be handed out', A.perfReady(after, g)); ok('deck points once, with the real ratings', A.given.length === 1 && A.given[0][1] === 'Oh 7.7,Euller 8.1', A.given);
A.perfTick(after); ok('and not a second time', A.given.length === 1);
A = app(); A.recs.list.push(rec); A.perfTick(before); A.perfTick(after); ok('match record there already: no wait', A.perfReady(after, A.perfAll(after).games[0]) && A.given.length === 1, A.given);
A = app(); A.perfTick(before); A.perfTick(after); const next = Object.assign({}, after, { gameDate: '2026-07-16' }); A.perfTick(next); ok('no match record at all: handed out the day after', A.perfReady(next, A.perfAll(next).games[0]) && A.given.length === 1, A.given);
ok('the cards ask first', /gi === games\.length - 1 && !perfReady\(d, gm\)\) return; S\.seen\[gk\] = 1/.test(src));
rows.forEach(([n, c, m]) => console.log((c ? '✅ ' : '❌ ') + n + (c ? '' : ' ' + JSON.stringify(m)))); process.exit(rows.every(r => r[1]) ? 0 : 1);
