'use strict';
// node dev/checks/cases/r2_fix06_test.cjs [source root]
// Execute only the lookup functions and two chat engines, with no browser, network or disk-backed state.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const base = path.resolve(process.argv[2] || path.join(__dirname, '../../..'));
for (const edition of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  const read = name => fs.readFileSync(path.join(base, edition, 'live', name + '.js'), 'utf8');
  function section(src, start, end) {
    const i = src.indexOf(start), j = src.indexOf(end, i + 1);
    assert(i >= 0 && j > i, start);
    return src.slice(i, j);
  }
  let cases = 0, failed = 0;
  function check(label, actual, expected) {
    cases++;
    try { assert.deepStrictEqual(actual, expected); }
    catch (e) { failed++; console.log(edition, label, JSON.stringify(actual), 'expected', JSON.stringify(expected)); }
  }
  const app = read('app'), chat = read('mod-fanchat');
  const stats = Function('cleanName', 'num',
    section(app, '  function pdUid(', '\n') + '\n' +
    section(app, '  function pdMatches(', '  function pdRecord(') +
    section(app, '  function mvpStats(', '\n  function ') +
    section(app, '  var XI_KEY =', '  function xiKS(') + 'return xiKeyStats;'
  )(s => String(s || '').trim(), n => String(n));
  const row = (id, sot, name = '소라 강') => ({ id, name, s: { sot } });
  const player = row(2, 8), other = row(1, 3), legacy = row(null, 4);
  const shots = (players, p = player, squad = [p]) => stats({ stats: { players }, squad }, p, 'ST');
  check('ID wins over first namesake', shots([other, player], player, [player, other]), ['유효 슈팅 8']);
  check('string ID wins over older name', shots([legacy, row('2', 9, '강 소라')]), ['유효 슈팅 9']);
  check('conflicting ID', shots([other]), []);
  check('duplicate stats ID', shots([player, row(2, 9)]), []);
  check('squad ID disagrees with old name lookup', shots([player], legacy, [other]), []);
  check('older unique name', shots([legacy]), ['유효 슈팅 4']);
  check('older unique squad player', shots([player], legacy), ['유효 슈팅 8']);
  check('two names in stats', shots([legacy, legacy]), []);
  check('two names in squad', shots([legacy], player, [player, other]), []);
  check('no number for missing name', shots([row(null, 1, '')], { name: '' }), []);
  check('no number for another club', stats({ club: '샘물', stats: { club: '새봄', players: [player] } }, player, 'ST'), []);
  check('keep real zero', stats({ stats: { players: [{ id: 2, s: { cs: 0 } }] } }, player, 'GK'), ['무실점 0']);

  const d = { squad: [] }, Y = { state: { data: d }, saveJson() {} };
  const goalMan = Function('Y', 'rnd',
    section(chat, '  function last(n)', '\n') + '\n' +
    section(chat, '  Y.fcGoalMan =', '  // The GOAL band') + 'return goalMan;'
  )(Y, arr => arr[0]);
  const last = n => n.split(' ').pop();
  const scorer = Function('Y', section(read('mod-fcevt'), '  function scorer(', '\n  //') + 'return scorer;')(Y);
  const gk = { name: '샘 워커', id: 4, pos: 'GK' }, wing = { name: '제이미 워커', id: 5, pos: 'LW', goals: 4 };
  const striker = { name: '주노 별', id: 7, pos: 'ST', goals: 1 };
  const S = { men: [wing, gk] }, bare = { men: [{ name: 'A One' }, { name: 'B Two' }] };
  check('forward, keeper by ID', [Y.fcGoalMan(S, { id: '5' }), Y.fcGoalMan(S, gk)], [2, 0]);
  check('keeper first, then winger', [gk, wing].map(p => Y.fcGoalMan({ men: [gk, wing] }, p)), [0, 2]);
  check('shared surname', Y.fcGoalMan(S, '워커'), null);
  check('full name', Y.fcGoalMan(S, gk.name), 0);
  check('wrong ID', Y.fcGoalMan(S, { ...wing, id: 9 }), null);
  check('legacy bare keeper', [Y.fcGoalMan(bare, 'One'), Y.fcGoalMan(bare, 'Two')], [0, 2]);
  check('no fallback to ambiguous surname', goalMan(S), '');
  check('no fallback to keeper', goalMan({ men: [gk] }), '');
  check('old unambiguous role', Y.fcGoalMan({ men: [{ name: 'A Def', pos: 'D (C)' }] }, 'Def'), 1);
  d.squad = [gk, wing, striker];
  check('choose unambiguous forward', goalMan({ men: [...S.men, striker] }), '별');
  check('same surname on bench', Y.fcGoalMan({ men: [wing] }, '워커'), null);
  check('ambiguous pledge', scorer({ last }, S, d), '');
  check('different ID pledge', scorer({ last }, { men: [{ ...striker, id: 77 }] }, d), '');
  check('substitute pledge', scorer({ last }, { men: [{ ...striker, on: 45 }] }, d), '');
  check('unique starter pledge', scorer({ last }, { men: [gk, { ...striker, id: null }] }, d), '별');
  d.squad = [{ ...wing, pos: 'GK' }, { ...wing, id: 6 }];
  check('roster position by ID', Y.fcGoalMan({ men: [{ name: wing.name, id: '6' }] }, { id: 6 }), 2);
  check('ambiguous old position', Y.fcGoalMan({ men: [{ name: wing.name }] }, wing.name), null);
  d.squad = [wing, gk, striker];
  const math = Object.create(Math); math.random = () => 0;
  for (const f of ['mod-fcregs', 'mod-fcsys']) Function('window', 'Math', 'localStorage', read(f))({ YG: Y }, math, { getItem: () => null });
  function fan(fav, stale) {
    const w = { nick: '단골', reg: 1 }, f = { fav, reg: 1 }, C = { id: fav + stale, snap: { men: [...S.men, striker] }, roster: [w], msgs: [] };
    const bets = [];
    if (stale) f.cl = { id: C.id, p: fav };
    else Y.fcRegs.line('kick', C, {}, w, f, false);
    if (f.cl && !stale) bets.push('예언');
    Y.fcSys.tick(C, { fans: { [w.nick]: f } }, {
      donOn: () => true, amt: () => 100, won: String, say() {}, pick() {}, chip(x) { if (/골이면/.test(x.wait)) bets.push('약속'); },
      join() { bets.push('참여'); }
    });
    return bets;
  }
  check('clerk, gift, poll: shared surname', fan('워커', false), []);
  check('stale claim cannot start a new poll', fan('워커', true), []);
  check('clerk, gift, poll: unique surname', fan('별', false), ['예언', '약속', '참여']);
  console.log(edition, (cases - failed) + '/' + cases, 'passed');
  if (failed) process.exitCode = 1;
}
