// yn-xi-v1 — node dev/checks/cases/paper_xi_test.cjs <live dir>. Made-up names. The paper's "선발" pitch shows starters only.
'use strict';
const assert = require('node:assert/strict'), s = require('node:fs').readFileSync(require('node:path').join(process.argv[2], 'mod-outlets.js'), 'utf8');
const a = s.indexOf('  function ynPitch('), b = s.indexOf('  D.y2 = ', a); assert(a > 0 && b > a);
const P = ['GK', 'DR', 'DC', 'DCL', 'DL', 'MCR', 'MCL', 'AMR', 'AMC', 'AML', 'ST'], start = P.map((p, i) => ({ name: 'A' + i, pos: p }));
function run(subs, end) { const men = start.map(m => Object.assign({}, m)).concat(subs.map(x => ({ name: x[0], pos: x[1], on: x[2], off: x[3] }))); end.forEach(e => { men.find(m => m.name === e[0]).off = e[1]; });
  const on = men.filter(m => m.off == null), html = on.map(m => '<div class="mx-p" style="left:1%" data-pid="' + m.name + '">').join('');
  const f = new Function('readPitch', 'sur', 'Y', 'menOf', 'faceOf', 'ko', 'num', 'esc', 'colCtx', s.slice(a, b) + 'return ynPitch;')(() => html, x => x, { cleanName: x => x }, () => men, () => '', x => x, x => x, x => x, () => ({}));
  return [...f({ rows: [] }).matchAll(/data-pid="([^"]+)"/g)].map(m => m[1]).sort(); }
const want = start.map(m => m.name).sort();
assert.deepEqual(run([], []), want);
assert.deepEqual(run([['S1', 'ST', 63]], [['A10', 63]]), want, 'same minute');
assert.deepEqual(run([['S1', 'ST', 64], ['S2', 'AML', 64]], [['A10', 63], ['A9', 63]]), want, 'a minute apart');
assert.deepEqual(run([['S1', 'DC', 60], ['S2', 'ST', 61]], [['A10', 62], ['A8', 59]]), want, 'other places');
assert.deepEqual(run([['S1', 'ST', 50, 79], ['S2', 'ST', 80]], [['A10', 50]]), want, 'a sub who went off again');
console.log('PASS paper_xi');
