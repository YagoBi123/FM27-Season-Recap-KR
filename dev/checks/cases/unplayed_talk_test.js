// unplayed-talk-v1: a save from before the match opened again must not keep the 비서's words about its result.
const fs = require('fs'), path = require('path'), live = process.argv[2] || process.env.LIVE;
const s = fs.readFileSync(path.join(live, 'app.js'), 'utf8'), a = s.indexOf('function ccUnplayed(d, L)'), z = s.indexOf('// Dropped for good only', a);
const f = new Function(s.slice(a, z) + ';return ccUnplayed;')();
let bad = 0; const ok = (n, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g !== w) { bad++; console.log('FAIL', n, g, w); } else console.log('ok', n); };
const L = [{ w: 'co', t: 'old', at: '2026-09-10', ev: 'm2026-09-09' }, { w: 'me', t: 'before', at: '2026-09-13' }, { w: 'co', t: 'bet', at: '2026-09-13', betres: {} }, { w: 'co', t: '2-3', at: '2026-09-13', ev: 'm2026-09-13' }, { w: 'me', t: 'after', at: '2026-09-13' }];
const left = d => { const g = f(d, L); return L.filter((m, i) => !g(m, i)).map(m => m.t); }, all = L.map(m => m.t);
ok('match day opened again', left({ gameDate: '2026-09-13', recent: [{ date: '2026-09-09' }] }), ['old', 'before']);
ok('match played', left({ gameDate: '2026-09-13', recent: [{ date: '2026-09-13' }, { date: '2026-09-09' }] }), all);
ok('two days later', left({ gameDate: '2026-09-15', recent: [{ date: '2026-09-13' }] }), all);
ok('an older save', left({ gameDate: '2026-09-11', recent: [{ date: '2026-09-09' }] }), ['old']);
ok('no list of matches says nothing', left({ gameDate: '2026-09-13', recent: [] }), all);
ok('no date says nothing', left({ recent: [{ date: '2026-09-09' }] }), all);
process.exit(bad ? 1 : 0);
