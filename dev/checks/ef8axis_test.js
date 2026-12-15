// node dev/checks/ef8axis_test.js [path/to/edition/live] [--axis-only for the EF-8c layer]
'use strict';
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const live = process.argv[2] || path.join(__dirname, '../../ai/SeasonRecapAI/live');
const Y = { mods: {}, esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') };
vm.runInNewContext(fs.readFileSync(path.join(live, 'mod-tactl.js'), 'utf8'), { window: { YG: Y } });
const { card } = Y.mods.tactl;
const at = min => ({ min, kind: 'men', from: 'Balanced', to: 'Attacking' });
const other = { min: 27, kind: 'opshape', from: '4-3-3', to: '5-3-2 secret" onclick="fake' };
const tl = Object.freeze([at(86), at(0), at(20), other, at(46), at(46), at(47), at(92)]);
const half = { time: '45:00', period: 'HalfTime' };
function marks(html) {
  return Array.from(html.matchAll(/class="ef-tl-dot ef-tl-(\w+)" style="left:([\d.]+)%;top:(\d+)px".*?aria-label="([^"]+)"/g),
    m => ({ kind: m[1], x: +m[2], y: +m[3], name: m[4] }));
}
const full = card(tl, [], true), dots = marks(full);
assert.deepEqual(dots.map(d => d.x), [0, 22.222, 30, 51.111, 51.111, 52.222, 95.556, 100]);
assert.equal(new Set(dots.slice(3, 6).map(d => d.y)).size, 3);
assert.equal(dots[2].kind, 'op');
assert.match(full, /상대 모양 바꿈 \(4-3-3 → 5-3-2\)/);
assert.match(full, /92′/);
assert.match(full, /50\.000%">HT/);
assert.doesNotMatch(full, /secret|onclick|undefined|NaN/);
assert.deepEqual(marks(card(tl, [], true, half)).map(d => d.x), [0, 44.444, 60]);
assert.deepEqual(marks(card(tl, [], true, { time: '45+1' })).map(d => d.x), [0, 44.444, 60, 100, 100]);
assert.deepEqual(marks(card([at(15)], [], true, half)).map(d => d.x), [33.333]);
console.log('EF-8c PASS | minute placement, same and adjacent minutes, HT, stoppage time, opponent privacy');
if (!process.argv.includes('--axis-only')) {
  const ev = Object.freeze([
    { t: 27, k: 'goal', home: true, who: 'secret', inc: 1 }, { t: 45, tx: '45+2', k: 'goal', home: false, inc: 1 },
    { t: 70, k: 'goal', home: false }, { t: 25, k: 'yellow', home: true }, { t: 33, k: 'goal' },
    { t: -1, k: 'goal', home: true }, { t: 131, k: 'goal', home: true }, { t: null, k: 'goal', home: true }, null
  ]);
  const ht = card(tl, [], false, half, ev), ft = card(tl, [], true, null, ev);
  const goals = html => marks(html).filter(d => /^g/.test(d.kind)).map(d => [d.kind, d.x, d.name]);
  assert.deepEqual(goals(ht), [['ga', 60, '27′ 실점'], ['gf', 100, '45+2′ 득점']]);
  assert.deepEqual(goals(ft), [['gf', 30, '27′ 득점'], ['ga', 50, '45+2′ 실점'], ['ga', 77.778, '~70′ 실점']]);
  assert.deepEqual(goals(card(tl, [], null, null, ev)), []);
  assert.equal(card([], [], true, null, ev), '');
  assert.doesNotMatch(ft, /secret|onclick|undefined|NaN/);
  for (const [end, cls, text] of [[.8, 'good', '통함'], [.4, 'even', '그대로'], [.2, 'bad', '역효과']]) {
    const pts = [{ t: 10, hx: 0 }, { t: 20, hx: .2 }, { t: 30, hx: end }];
    const html = card([at(20)], pts, true, null, ev);
    assert(html.includes('class="ef-verdict ' + cls + '" title="판정">' + text));
    assert.match(html, /바꾼 뒤 10분/); // A goal at 27' is not a new tactic.
  }
  console.log('EF-8d PASS | real goals only, home/away, provisional clock, stoppage labels, all verdicts and unchanged windows');
}
