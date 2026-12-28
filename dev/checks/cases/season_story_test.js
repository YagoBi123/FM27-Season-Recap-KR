// node dev/checks/cases/season_story_test.js <live directory>
// season-story-v1, what-if-v1, year-line-v1: the other place of a turned match, which chat lines stay, and one window only at the season's end. No browser, no FM.
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(path.resolve(process.argv[2]), f), 'utf8');
const cut = (src, head, foot) => { const a = src.indexOf(head), b = src.indexOf(foot, a); assert.ok(a >= 0 && b > a, head); return src.slice(a, b + foot.length); };

// the other place
const sum = read('mod-seasonsum.js');
const parts = cut(sum, '    function flip(c, L) {', '\n    }\n') + cut(sum, '    const zones = c =>', '\n    }\n');
const {flip, zones} = new Function('ok', 'same', 'pts', parts + ';return {flip, zones}')(x => typeof x === 'number' && isFinite(x), (a, b) => a === b, r => r === 'W' ? 3 : r === 'D' ? 1 : 0);
const season = () => {
  const T = [['A', 60, 50, 30, 'champion'], ['우리', 58, 45, 30, 'up'], ['B', 57, 44, 31, 'playoff'], ['C', 30, 20, 40, ''], ['D', 20, 15, 60, 'down']]
    .map(([team, points, gf, ga, zone], i) => ({team, points, gf, ga, zone, pos: i + 1, won: 10, drawn: 5, lost: 5}));
  return {T, us: {...T[1], played: 20}, done: true, R: Array(20).fill(0)};
};
const turned = (g, more) => flip({...season(), ...more}, [g]);
let f = turned({o: 'B', gf: 1, ga: 0, r: 'W'});
assert.equal(f.q, 3); assert.equal(f.say, '바로 승격은 실패'); assert.equal(f.me.points, 55); assert.equal(f.T.find(t => t.team === 'B').points, 60); assert.equal(f.me.gf, 44); assert.equal(f.me.ga, 31);
f = turned({o: 'A', gf: 0, ga: 2, r: 'L'}); assert.equal(f.q, 1); assert.equal(f.say, '우승'); assert.equal(f.T.find(t => t.team === 'A').points, 57);
f = turned({o: 'C', gf: 1, ga: 1, r: 'D'}); assert.equal(f.me.points, 57); assert.equal(f.me.ga, 31); assert.equal(f.q, 2, 'level on points, ahead on goal difference'); assert.equal(f.say, '');
assert.equal(turned({o: '없는 팀', gf: 1, ga: 0, r: 'W'}), null, 'a club that is not in the table');
assert.equal(turned({o: 'B', gf: 1, ga: 0, r: 'W'}, {R: Array(19).fill(0)}), null, 'the table does not add up with our matches');
assert.equal(turned({o: 'B', gf: 1, ga: 0, r: 'W'}, {done: false}), null, 'a season still running');
const odd = season(); odd.T[1].zone = 'playoff'; odd.T[2].zone = 'up'; assert.equal(zones(odd), null, 'a play-off winner below: the zones belong to clubs, not to places');

// the lines that stay
const chat = read('mod-fanchat.js'), linePick = new Function(cut(chat, '  function linePick(L, us, ts) {', '\n  }\n') + ';return linePick')();
const L = [{n: 'a', x: '오늘 이길 것 같은데', m: 10, sit: 'goal'}, {n: 'b', x: '극장골이다 미쳤다', m: 90, sit: 'late'}, {n: 'b', x: '동상 세우자 진짜로', m: 90, sit: 'late'}, {n: 'c', x: '수비 뭐하냐 정말로', m: 60, sit: 'conc'}, {n: 'd', x: '올해 최고의 경기다', m: 90, sit: 'ftW'}, {n: 'e', x: '이 골은 못 잊는다', m: 89, sit: 'late'}, {n: 'g', x: '목이 다 쉬어 버렸다', m: 89, sit: 'late'}];
const P = linePick(L, 2, 1); assert.equal(P.length, 3); assert.equal(new Set(P.map(p => p.n)).size, 3, 'one line from one fan');
assert.ok(P.filter(p => p.sit === 'late').length <= 2, 'no more than two of one moment'); assert.ok(!P.some(p => p.sit === 'conc'), 'a won match is not remembered by the goal let in');
assert.equal(linePick(L, 0, 1)[0].sit, 'conc'); assert.deepEqual(linePick([], 1, 0), []);

// one window
const app = read('app.js'), card = cut(app, '  function seasonEndCard(d, id, turn) {', '\n  }\n');
const run = async (answers, open = {career: 'a', club: '우리'}) => {
  const log = [], make = new Function('fetch', 'summaryCard', 'noteOut', 'setTimeout', 'popOn', 'esc', 'seasonSubtitle', 'state', 'careerKey', card + ';return seasonEndCard');
  make(() => { const a = answers.shift(); return a === 'off' ? Promise.reject(Error('off')) : Promise.resolve({ok: !!a, json: () => a}); }, o => log.push('window:' + o.go), (...a) => log.push('line'), (fn, ms) => { log.push('wait'); setImmediate(fn); }, () => true, String, () => '', {data: open}, d => d.career)({career: 'a', season: '2028/29', club: '우리'}, 'x', 0);
  for (let i = 0; i < 60; i++) await new Promise(setImmediate); return log.join(' ');
};
(async () => {
  assert.equal(await run([{auto: true, shown: 4}]), 'line', 'FM opened its own: only a line');
  assert.equal(await run([{auto: false, shown: -1}], {career: 'b', club: '우리'}), '', 'another save is open by now: nothing');
  assert.equal(await run([{auto: true, shown: -1}, {auto: true, shown: 2}]), 'wait line');
  assert.equal(await run([{auto: false, shown: -1}]), 'window:스토리로 보기');
  assert.equal(await run([null]), 'window:스토리로 보기', 'an older plugin'); assert.equal(await run(['off']), 'window:스토리로 보기');
  assert.equal(await run(Array(9).fill({auto: true, shown: -1})), 'wait wait wait wait wait wait window:스토리로 보기', 'never waits for ever');
  assert.equal(await run([{auto: true, shown: 9000}, ...Array(9).fill({auto: false, shown: 9000})]), 'wait window:스토리로 보기', 'an older season of this sitting');
  console.log('season_story_test OK');
})().catch(e => { console.error(e); process.exit(1); });
