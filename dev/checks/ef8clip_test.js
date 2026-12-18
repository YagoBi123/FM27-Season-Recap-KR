// node dev/checks/ef8clip_test.js ai/SeasonRecapAI/live  (repeat with basic/SeasonRecap/live)
// Synthetic, post-match positions only. ef7a_test.js covers the live gate and 4 s resume.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const dir = process.argv[2] || path.resolve(__dirname, '../../ai/SeasonRecapAI/live');
const js = fs.readFileSync(path.join(dir, 'mod-gcpass.js'), 'utf8');
const team = { scorer: 0, conceder: 1 }, goal = { min: '12', side: 'h' };
const report = { hMen: [{ no: 8, name: '한지운', roleShort: 'AM' }, { no: 9, name: '김하준' }] };
function clip(x, y, d, dy = 0) {
  const p = [{ k: 0, n: 8, x, y }, { k: 0, n: 9, x: x + d, y: y + dy }];
  return { fr: [x, x + d, 1].map((bx, i) => ({ t: 300 * i, p, bx, by: i === 2 ? .5 : y + (i ? dy : 0) })) };
}
for (const theme of ['dark', 'light']) {
  const YG = { mods: {} }, light = theme === 'light', vars = { '--ink': light ? '#111' : '#eee', '--panel': light ? '#eee' : '#111' };
  let reads = 0;
  vm.runInNewContext(js, { document: { body: {}, documentElement: { dataset: { theme } } },
    window: { YG, getComputedStyle() { reads++; return { getPropertyValue: k => vars[k] }; } } });
  assert.equal(reads, 0);
  const prepare = (c, r = report) => YG.mods.gcpass.prepare(c, team, goal, r);
  function draw(f, ms, width = 346) {
    const ops = [], g = new Proxy({ canvas: { clientWidth: width }, measureText: s => ({ width: s.length * 26 }) }, {
      get(o, k) { return k in o ? o[k] : (...a) => ops.push({ k, a, alpha: o.globalAlpha, color: o.fillStyle, font: o.font }); }
    });
    f.paint(g, ms);
    const scrim = ops.find(v => v.k === 'fillRect');
    assert.deepEqual(scrim.a, [0, 0, 1050, 680]);
    assert.equal(scrim.color, 'rgba(7,10,13,.52)');
    assert.equal(scrim.alpha, Math.min(1, ms / 400));
    const text = ops.filter(v => v.k === 'fillText');
    const boxes = ops.filter(v => v.k === 'roundRect');
    assert.equal(boxes.length, text.length);
    for (const box of boxes) {
      const [x,y,w,h] = box.a;
      assert.ok(x >= 0 && y >= 0 && x+w <= 1050 && y+h <= 680);
      const lines = ops.slice(ops.indexOf(box)-5, ops.indexOf(box)-2);
      assert.deepEqual(lines.map(v => v.k), ['moveTo', 'lineTo', 'lineTo']);
      const [start, corner, end] = lines.map(v => v.a);
      assert.notEqual(start[1], corner[1]);
      assert.equal(corner[1], end[1]);
      assert.equal(Math.abs(corner[0] - end[0]), w);
    }
    if (boxes.length === 2) {
      const [[x,y,w,h], [u,v,a,b]] = boxes.map(i => i.a);
      assert.ok(x+w <= u || u+a <= x || y+h <= v || v+b <= y);
    }
    for (const t of text) {
      assert.equal(t.color, '#eee');
      assert.ok(+t.font.match(/(\d+)px/)[1] * 346 / 1050 >= 11);
    }
    return text.map(t => t.a);
  }
  const c = clip(.5, .5, .05), f = prepare(c);
  assert.deepEqual(draw(f, 200), []);
  assert.deepEqual(draw(f, 1000).map(t => t[0]), ['한지운 · AM']);
  const full = draw(f, 3000);
  assert.deepEqual(full.map(t => t[0]), ['한지운 · AM', '김하준']);
  assert.deepEqual(draw(f, 3400, 0), full, 'share frame reuses layout');
  assert.equal(reads, 1);
  assert.deepEqual(draw(prepare(c, {}), 3400), [], 'no names without squad');
  assert.equal(draw(prepare(clip(.02, .06, .05, -.05)), 3400).length, 2, 'stagger near the same touchline');
  for (const y of [.01, .99]) for (const x of [.02, .98])
    assert.equal(draw(prepare(clip(x, y, x < .5 ? .05 : -.05)), 3400).length, 2);
}
console.log('EF-8d p4 PASS · dark/light, 52% scrim, two-stage bent labels, four corners, shared frame, missing names');
