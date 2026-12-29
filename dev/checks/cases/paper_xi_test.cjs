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
// yn-xi-v2: no change minutes at all (nobody followed the match), only the minutes played
function bare(rows, end) { const html = end.map(n => '<div class="mx-p" style="left:1%" data-pid="' + n + '">').join('');
  const f = new Function('readPitch', 'sur', 'Y', 'menOf', 'faceOf', 'ko', 'num', 'esc', 'colCtx', s.slice(a, b) + 'return ynPitch;')(() => html, x => x, { cleanName: x => x }, () => rows.map(r => ({ name: r.n })), () => '', x => x, x => x, x => x, () => ({}));
  return [...f({ rows }).matchAll(/data-pid="([^"]+)"/g)].map(m => m[1]).sort(); }
const R = (off, on) => start.map(m => ({ n: m.name, pos: m.pos, m: off[m.name] || 90 })).concat(on.map(x => ({ n: x[0], pos: x[1], m: x[2] })));
assert.deepEqual(bare(R({}, []), want), want, 'no change');
assert.deepEqual(bare(R({ A2: 45, A7: 45 }, [['S1', 'DC', 45], ['S2', 'AMR', 45]]), want.filter(n => n !== 'A2' && n !== 'A7').concat('S1', 'S2')), want, 'two at half time');
assert.deepEqual(bare(R({ A10: 61, A8: 80 }, [['S1', 'ST', 30], ['S2', 'ST', 10]]), want.filter(n => n !== 'A10' && n !== 'A8').concat('S1', 'S2')), want, 'two times');
assert.deepEqual(bare(R({ A4: 50 }, []), want.filter(n => n !== 'A4')), want.filter(n => n !== 'A4'), 'sent off, nobody came on');
// yn-xi-v3: the starter stands where the man who replaced HIM stood, whatever order the names come in
function where(men, rows) { const html = men.filter(m => m.off == null).map((m, i) => '<div class="mx-p" style="left:' + i + '%" data-pid="' + m.name + '">').join('');
  const f = new Function('readPitch', 'sur', 'Y', 'menOf', 'faceOf', 'ko', 'num', 'esc', 'colCtx', s.slice(a, b) + 'return ynPitch;')(() => html, x => x, { cleanName: x => x }, () => rows ? men.map(m => ({ name: m.name })) : men, () => '', x => x, x => x, x => x, () => ({}));
  const got = {}; [...f({ rows: rows || [] }).matchAll(/style="left:(\d+)%"[^>]*data-pid="([^"]+)"/g)].forEach(m => { got[m[2]] = men.filter(q => q.off == null)[+m[1]].name; }); return got; }
[['D (C)', 'AM (RL)', 'D (RC)', 'AM (L)'], ['DC', 'AMR', 'DR', 'AML'], ['D', 'AM', 'D', 'AM'], ['CB', 'RW', 'RB', 'LW'], ['CB', 'CAM', 'LWB', 'CF'], ['DC', 'AM (RL)', 'DL', 'ST']].forEach(([p1, p2, q1, q2]) => [0, 1].forEach(sw => [[45, 45, 46, 46], [45, 46, 46, 45]].forEach(([o1, o2, n1, n2]) => {
  const st = start.slice(0, 9).map(m => Object.assign({}, m)), outs = [{ name: 'DEF', pos: p1, off: o1 }, { name: 'WING', pos: p2, off: o2 }], ins = [{ name: 'newDEF', pos: q1, on: n1 }, { name: 'newWING', pos: q2, on: n2 }];
  const men = st.concat(outs, sw ? ins.slice().reverse() : ins), g = where(men);
  assert.equal(g.DEF, 'newDEF'); assert.equal(g.WING, 'newWING');
  const g2 = where(men, men.map(m => ({ n: m.name, pos: m.pos, m: m.off || (m.on ? 90 - m.on : 90) })));
  assert.equal(g2.DEF, 'newDEF', 'by minutes'); assert.equal(g2.WING, 'newWING', 'by minutes'); })));
console.log('PASS paper_xi');
