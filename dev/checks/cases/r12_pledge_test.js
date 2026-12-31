// The 골 공약 is judged on the real scorer: FM's goal list comes after the score, so the first look can still show the goal before.
const fs = require('fs'), path = require('path'), assert = require('assert'), root = path.join(__dirname, '../../..');
for (const live of ['ai/SeasonRecapAI/live', 'basic/SeasonRecap/live']) {
  const code = fs.readFileSync(path.join(root, live, 'mod-fcevt.js'), 'utf8');
  const play = (steps, goals, end, bd = 1) => {
    let now = 1e6, timers = [], said = [], paid = 0, ended = [];
    const C = { id: 'm', evd: { k: 1, plg: { n: 'fan', p: 'Doku', bd } }, snap: steps[0] }, Y = { loadJson: () => ({}), saveJson() { }, diag: (k, e) => { throw e; } };
    const D = class extends Date { static now() { return now; } };
    new Function('window', 'Date', 'setTimeout', code)({ YG: Y }, D, (f, ms) => timers.push([now + ms, f]));
    const A = { C: () => C, byNick: n => ({ nick: n }), pick: () => ({ nick: 'x' }), say: (w, t) => said.push(t), don: () => { paid++; }, plgEnd: h => { ended.push(h); return !!h; }, chance: () => false, sys() { }, last: n => n.split(' ').pop() };
    for (const n of goals) Y.fcEvt.run('goalUs', A, C.snap, n);
    for (let i = 1; i <= 60; i++) { now += 1500; C.snap = steps[Math.min(i, steps.length - 1)]; const due = timers.filter(t => t[0] <= now); timers = timers.filter(t => t[0] > now); due.forEach(t => t[1]()); }
    assert(!timers.length, 'the wait ends'); if (end) Y.fcEvt.run('end', A, C.snap, 'ftW');
    return { done: !!C.evd.plg.done, ended, paid, said };
  };
  const S = (us, gw, men) => ({ us, ts: 0, gw, men: men || [] });
  let r = play([S(2, null), S(2, null), S(2, ['Haaland', 'Doku'])], [2]); assert.deepStrictEqual([r.done, r.ended], [true, [1]], 'late list: paid once');
  r = play([S(2, null), S(2, ['Doku', 'Haaland'])], [2]); assert(!r.done, "someone else's goal does not pay");
  r = play([S(1, ['Doku'])], [1]); assert.deepStrictEqual(r.ended, [1], 'list ready at once');
  r = play([S(3, null), S(3, ['Haaland', 'Doku', 'Foden'])], [2, 3]); assert.deepStrictEqual(r.ended, [1], 'two goals in one look: once');
  r = play([S(1, null), S(0, null)], [1], true); assert.deepStrictEqual(r.ended, [0], 'goal taken back: not reached');
  r = play([S(1, null)], [1], true); assert.deepStrictEqual(r.ended, [0], 'never known: not reached');
  r = play([S(1, null, [{ name: 'Jeremy Doku', goals: 1 }])], [1], true); assert.deepStrictEqual(r.ended, [1], 'full time looks once more');
  r = play([S(1, ['']), S(1, ['Doku'])], [1], false, 0); assert.deepStrictEqual([r.done, r.paid], [true, 1], 'name comes later, no gauge: one gift');
  console.log('OK', live);
}
