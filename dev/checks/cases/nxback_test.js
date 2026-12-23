// nx-back-v1: a kept final dated after FM's date must not hide the next match. Usage: node nxback_test.js <live dir>
const fs = require('fs'), src = fs.readFileSync(process.argv[2] + '/app.js', 'utf8');
const cut = name => { const i = src.indexOf('  function ' + name + '('); let j = src.indexOf('\n  function ', i + 10); return src.slice(i, j); };
const state = {};
const line = name => { const i = src.indexOf('  function ' + name + '('); return src.slice(i, src.indexOf('\n', i)); };
const mk = new Function('state', line('sameTeam') + '\n' + cut('nextDone') + 'return nextDone;');
const nextDone = mk(state);
const wh = { date: '2027-04-28', opp: 'West Ham' }, bu = { date: '2027-05-01', opp: 'Burnley' };
const fin = { home: 'West Ham', away: 'Birmingham', date: '2027-04-28', done: true, period: 'FullTime' };
let bad = 0; const ck = (n, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + n); if (!ok) bad++; };
const run = (gd, extra) => { const d = Object.assign({ club: 'Birmingham', gameDate: gd, recent: [], next: [wh, bu].map(x => Object.assign({}, x)) }, extra || {}); nextDone(d); return d.next[0].opp; };
state.mcFinal = { id: 'x', m: fin };
ck('reload-back: FM 4/26, kept final 4/28 -> West Ham stays', run('2027-04-26') === 'West Ham');
ck('same day after continue: FM 4/28 -> Burnley', run('2027-04-28') === 'Burnley');
ck('next day, result not filed: FM 4/29 -> Burnley', run('2027-04-29') === 'Burnley');
ck('no FM date -> as before (Burnley)', run('') === 'Burnley');
ck('FM lastMatch names it: FM 4/28 -> Burnley', (state.mcFinal = null, run('2027-04-28', { lastMatch: fin })) === 'Burnley');
ck('nothing kept: West Ham stays', run('2027-04-26') === 'West Ham');
process.exit(bad ? 1 : 0);
