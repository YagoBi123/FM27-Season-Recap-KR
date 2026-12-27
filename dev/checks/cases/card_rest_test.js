// card-rest-v1 (PC 12-26, 12' to 28': '실시간 순위 14위' and '타구장' three times): a card that says the same rests fifteen match minutes after its turn.
// node dev/checks/cases/card_rest_test.js [live dir]
const fs = require('fs'), path = require('path');
const L = process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live'), src = fs.readFileSync(L + '/mod-infm.js', 'utf8');
function grab(name) { const i = src.indexOf('  function ' + name + '('); if (i < 0) throw new Error(name); let d = 0; for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && !--d) return src.slice(i, k + 1); } }
let bad = 0, n = 0; const is = (c, t) => { n++; if (!c) { bad++; console.log('FAIL ' + t); } };
const S = { lastData: {} }, Y = {}, cn = s => String(s || '').trim(), matchKey = m => m.date, boardText = (s, k) => String(s || '').slice(0, k);
let REST = {};
eval(['boardGroups', 'cupOf', 'cupCut', 'fmCond', 'boardFmTurn', 'castCut', 'boardRest'].map(grab).join('\n'));
const card = (key, main, o) => Object.assign({ k: 'star', key, main: main || key }, o), m = { date: 'a' }, keys = L => L.map(c => c.key);
const early = ['fdeal', 'frank', 'source', 'flast', 'star', 'tilt', 'tackle', 'def', 'threat', 'h2h', 'cost', 'formula', 'venue', 'xi'];
const deck = (min, pos, o) => [card('stat', 'x' + min), card('flow', 'y' + min), card('rank', pos), card('other', '타구장', { rows: [{ a: 'A', k: '1-0', b: 'B', on: 1 }] })].concat((o || early).map(k => card(k)));
const runs = (from, to, pos, o) => { const at = {}; for (let i = from; i <= to; i++) for (const k of keys(boardRest(deck(i, pos(i), o), i, m, true, 'fm'))) (at[k] = at[k] || []).push(i); return at; };
let at = runs(11, 27, () => '14위'); const turns = a => a ? a.filter((v, i) => !i || v - a[i - 1] > 1).length : 0;
is(turns(at.rank) === 1 && at.rank.length <= 3, 'one turn of 실시간 순위: ' + at.rank); is(turns(at.other) <= 1, 'one turn of 타구장: ' + at.other);
is(at.stat.length === 17, 'the match figures stay'); is(Object.keys(at).length >= 10, 'different cards: ' + Object.keys(at));
REST = {}; at = runs(11, 28, i => i < 18 ? '14위' : '13위'); is(turns(at.rank) === 2 && at.rank.includes(18), 'a new place is news: ' + at.rank);
REST = {}; for (let i = 11; i <= 28; i++) is(boardRest(deck(i, '14위', []), i, m, true, 'fm').length >= 3, 'never under three at ' + i);
const a1 = keys(boardRest(deck(29, '14위'), 29, m, true, 'fm')), a2 = keys(boardRest(deck(29, '14위'), 29, m, true, 'fm')); is(a1.join() === a2.join(), 'asked twice in a minute, the same answer: ' + a1 + ' / ' + a2);
is(keys(boardRest(deck(12, '14위'), 12, m, true, 'fm')).includes('rank'), 'the match loaded again starts afresh');
is(keys(boardRest(deck(40, '14위'), 40, { date: 'b' }, true, 'fm')).includes('rank'), 'another match starts afresh');
console.log((bad ? 'FAIL' : 'PASS') + ' card_rest ' + n); process.exit(bad ? 1 : 0);
