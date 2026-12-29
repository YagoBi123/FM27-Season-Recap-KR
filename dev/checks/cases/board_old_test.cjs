// board-old-v1 + chat-wear-v1 — node dev/checks/cases/board_old_test.cjs <live dir>. Made-up settings, no game.
// 1) Board settings saved under "info" (before the board had its own row) read the same in both setting windows as in FM (InFmPush.cs).
// 2) Every paid chat frame wins over the free broadcast dress.
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), live = process.argv[2];
const rd = n => fs.readFileSync(path.join(live, n), 'utf8'), cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return s.slice(i, j); };
const ck = rd('mod-ovck.js'), st = rd('mod-ovstudio.js'), app = rd('app.js');
const T = new Function('piece', 'canFm', 'obj', cut(ck, '  function boardAt(', '  // ov-set-wide-v1') + cut(ck, '  var TIMES = ', '  var PACE') + cut(ck, '  function timeOf(', '  // the web windows') +
  'function put(cfg, op, edited) {' + cut(ck, '      if (op.time) Object.keys', '      // ov-studio-v1') + 'return cfg; } return { q: quietHtml, t: v => timeOf(v, TIMES[0]), put };')((c, k) => (c.pieces || {})[k] || {}, () => true, x => !!x);
const old = { cfg: { pieces: { board: { on: true }, info: { gsq: true, gstrip: false, table: false, rot: 12 } } } }, own = { cfg: { pieces: { board: { gsq: false, rot: 5 }, info: { gsq: true, rot: 12 } } } }, none = { cfg: { pieces: {} } };
assert.match(T.q(old), /aria-checked="true"/); assert.match(T.q(own), /aria-checked="false"/); assert.match(T.q(none), /aria-checked="false"/);
assert.deepEqual([T.t(old), T.t(own), T.t(none)], [12, 5, 8]);
const back = { cfg: T.put(JSON.parse(JSON.stringify(old.cfg)), { time: { board: null } }) }; assert.equal(T.t(back), 8, 'first value is the first value');
assert.equal('rot' in T.put({ pieces: { board: { rot: 5 } } }, { time: { board: null } }).pieces.board, false);
const F = new Function(cut(st, '  function field(', '\n') + 'return field;')(), row = cut(st, "old = function (n, d)", '   // board-old');
const read = v => new Function('field', 'v', 'var ' + row + ' return [sq, old("gstrip", true), old("table", true)];')(F, v);
assert.deepEqual(read(old), [true, false, false]); assert.deepEqual(read(none), [false, true, true]);
const re = new RegExp(/!lkC && !\/(\\bysk-ovchat-\(\?!.*?)\/\.test/.exec(app)[1]);
for (const id of ['booth', 'led', 'glass', 'prog', 's30']) assert(re.test('a ysk-ovchat-' + id + ' b'), id);
for (const id of ['crest', 'sidelight', 'base']) assert(!re.test('a ysk-ovchat-' + id + ' b'), id);
console.log('PASS board_old');
