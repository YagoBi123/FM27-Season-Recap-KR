// press-sit-v1: every situation is asked only when the record proves it, with its own three wordings. usage: node press_sit_test.js <live dir>
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live');
const jos = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + ((c >= 0xAC00 ? (c - 0xAC00) % 28 !== 0 : /([lmn]|ng)$/i.test(w)) ? a : b); };
const win = { YG: { jos } }; vm.runInNewContext(fs.readFileSync(path.join(live, 'mod-presssit.js'), 'utf8'), { window: win });
const M = win.YG.mods.presssit, tones = /^(humble|bold|provoke|dodge|joke)$/;
const gen = n => Array.from({ length: n }, (_, i) => ({ q: '일반 질문 ' + i, o: [], pick: -1 }));
const H = o => Object.assign({ log: [], games: [], recs: [], rival: () => null, friendly: c => /친선/.test(c || ''), clean: x => String(x || ''), last: x => String(x).split(' ').pop(), past: [] }, o);
const D = o => Object.assign({ club: '우리', table: [], chart: { rounds: [] }, squad: [], market: {}, status: {} }, o);
const log = s => s.split('').map((r, i) => ({ date: '2027-01-' + String(10 + i).padStart(2, '0'), opp: 'X' + i, res: r, gf: r === 'W' ? 2 : r === 'D' ? 1 : 0, ga: r === 'L' ? 2 : r === 'D' ? 1 : 0, comp: '리그' }));
const pre = { opp: '첼시', date: '2027-02-01' }, keys = q => q.filter(x => x.sit).map(x => x.sit.k).join();
const P = (d, h, ctx = pre) => M.mix(D(d), 'pre', ctx, gen(3), H(h));
assert.equal(keys(P({}, { log: log('LWWW') })), 'win'); assert.equal(keys(P({}, { log: log('LWW') })), ''); assert.equal(keys(P({}, { log: log('LWWWW') })), '', '4연승은 다시 안 물음');
assert.equal(keys(P({}, { log: log('WLL') })), 'lose'); assert.equal(keys(P({}, { log: log('LWDWDWD') })), 'unb'); assert.equal(keys(P({}, { log: log('LDDWWW') })), 'win');
assert.equal(keys(P({}, { log: log('WL'), rival: () => ({ tier: 'area', name: 'x' }) })), '', '같은 지역만으로는 더비가 아님');
assert.equal(keys(P({}, { log: log('WLL'), rival: () => ({ tier: 'derby', name: '런던 더비' }) })), 'derby,lose');
const tb = p => [{ team: '우리', mine: true, pos: p, played: 20, points: 20, zone: p > 17 ? 'down' : '' }, { team: 'a', pos: 17, points: 21 }, { team: 'b', pos: 18, points: 19, zone: 'down' }, { team: 'c', pos: 19, zone: 'down' }].filter((t, i) => !i || t.pos !== p);
const ch = (a, b, r) => ({ length: 38, rounds: [{ round: 19, pos: a, res: 'W' }, { round: 20, pos: b, res: r }] });
assert.equal(keys(P({ table: tb(18), chart: ch(16, 18, 'L') }, { log: log('WL') })), 'down'); assert.equal(keys(P({ table: tb(18), chart: ch(18, 18, 'L') }, { log: log('WL') })), ''); assert.equal(keys(P({ table: tb(15), chart: ch(16, 18, 'L') }, { log: log('WL') })), '', '순위표와 다르면 안 물음');
const game = (gf, ga, ps, x) => Object.assign({ id: 'g', date: '2027-02-01', opp: '첼시', home: true, res: gf > ga ? 'W' : gf < ga ? 'L' : 'D', gf, ga, ps }, x);
const post = (g, o = {}, d = {}) => M.mix(D(d), 'post', { id: 'g', opp: g.opp, date: g.date, res: g.res, gf: g.gf, ga: g.ga }, gen(3), H(Object.assign({ games: [g] }, o)));
const rec = (ev, hMen) => [{ date: '2027-02-01', home: '우리', away: '첼시', mineHome: true, ev, hMen: hMen || [] }], G = (t, home, who) => ({ k: 'goal', t, home, who });
assert.equal(keys(post(game(3, 0, [{ n: 'A Kim', g: 3, r: 9.4 }]))), 'hat');
assert.equal(keys(post(game(1, 0, []), { recs: rec([G(71, true, 'A Kim')]) })), 'winner'); assert.equal(keys(post(game(2, 0, []), { recs: rec([G(71, true, 'A Kim'), G(80, true, 'B')]) })), '');
assert.equal(keys(post(game(1, 0, []), { recs: rec([]) })), '', '골 기록이 비면 결승골을 말하지 않음');
assert.equal(keys(post(game(1, 2, []), { recs: rec([G(10, true, 'A'), G(50, false, 'x'), G(70, false, 'y')]) })), 'turn');
const men = Array.from({ length: 11 }, (_, i) => ({ name: 's' + i })).concat({ name: 'C Lee', on: 62, goals: 1 });
assert.equal(keys(post(game(3, 0, []), { recs: rec([], men) })), 'sub'); assert.equal(keys(post(game(1, 0, []), { recs: rec([G(70, true, 'C Lee')], men) })), 'sub', '한 선수는 한 번만');
assert.equal(keys(post(game(2, 0, [{ n: 'N Park', g: 1 }]), {}, { squad: [{ name: 'N Park', goals: 1, apps: 4 }], market: { arrivals: [{ player: 'N Park' }] } })), 'first'); assert.equal(keys(post(game(2, 0, [{ n: 'N Park', g: 1 }]), {}, { squad: [{ name: 'N Park', goals: 5 }], market: { arrivals: [{ player: 'N Park' }] } })), '');
assert.equal(keys(post(game(2, 0, []), { rival: () => ({ tier: 'fm', name: '' }) })), 'dwin'); assert.equal(keys(post(game(2, 0, []), {}, { table: tb(15), chart: ch(17, 15, 'W') })), 'up');
const three = post(game(3, 2, [{ n: 'A Kim', g: 3 }]), { rival: () => ({ tier: 'derby', name: '런던 더비' }), recs: rec([], men) }); assert.equal(three.length, 3); assert.equal(keys(three), 'hat,dwin');
// the next wording each time, no left-over marks, four answers with known tones, polite press speech
let n = 0; for (const k in M.Q) { const v = { n: 4, o: '첼시', dn: '런던 더비', last: '', from: 18, to: 15, left: 9, p: '제임스', t: 71, on: 62, did: '골을 넣었습니다' }, L = M.Q[k][1](v); assert.equal(L.length, 3);
  for (const [q, o] of L) { n++; assert(!/undefined|NaN/.test(q)); assert.equal(o.length, 4); assert.equal(new Set(o.map(x => x[0])).size, 4); for (const [t, x] of o) { assert(tones.test(t)); assert(x.length > 6 && x.length <= 42, x); assert(!/undefined|NaN/.test(x)); } } }
const again = P({}, { log: log('WLL'), past: [{ sit: { k: 'lose' } }] })[0].q, one = P({}, { log: log('WLL') })[0].q; assert.notEqual(one, again);
for (const q of [three[0], P({}, { log: log('WLL') })[0]]) assert(q.sit.f.length && q.sit.f.length <= 3);
assert(!/이\(가\)/.test(JSON.stringify(post(game(3, 0, []), { recs: rec([], men) }))));
console.log('press_sit OK', Object.keys(M.Q).length, 'situations', n, 'wordings');
