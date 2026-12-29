'use strict';
// node dev/checks/cases/r2_fix07_test.cjs [source root]
// The browser functions run with synthetic rows. No live data, files written, or server.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const base = path.resolve(process.argv[2] || path.join(__dirname, '../../..'));
for (const edition of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  const read = name => fs.readFileSync(path.join(base, edition, 'live', name + '.js'), 'utf8');
  function section(src, start, end) {
    const i = src.indexOf(start), j = src.indexOf(end, i + 1);
    assert(i >= 0 && j > i, start);
    return src.slice(i, j);
  }
  function load(code, deps, result) {
    return Function(...Object.keys(deps), code + '\nreturn ' + result)(...Object.values(deps));
  }
  let total = 0, fails = 0;
  function check(label, actual, expected) {
    total++;
    try { assert.deepEqual(actual, expected); }
    catch (e) { fails++; console.log(edition, label, actual, 'expected', expected); }
  }
  const app = read('app'), empty = () => '', list = () => [];
  const goal = '강등 피하기';
  const Y = load(section(app, '  function seasonGoalHtml(', '  // Players whose last few matches') +
    section(app, '  function seasonSubtitle(', '\n  }\n') + '\n  }\n' +
    section(app, '  function momPick(', '\n  }\n') + '\n  }', {
      state: {}, seasonDone: d => d.seasonComplete, preLeague: () => false, zoneSure: empty, zoneLabel: String,
      esc: String, jos: String, compPic: empty, getSim: list, lgUp: empty, lgGap: empty, formGames: list, rivPos: empty, rivalKpi: empty,
      trophiesThisSeason: () => 0, clvSeaStart: empty, mcStore: () => ({ list: [] }), perfAll: () => ({})
    }, '({objTarget, seasonGoalHtml, seasonSubtitle, momPick})');
  const ctx = { window: { YG: Y }, Y };
  const side = load(section(read('mod-side'), 'function sections(', '\n}\n') + '}', ctx, 'sections');
  const gx = load(section(read('mod-gx7'), '    function lrZoneEnd(', '    function lrSides('),
    { ...ctx, lrCap: empty, fmt: String, esc: String, lrInt: Number.isInteger }, '({lrTarget,lrClub})');
  const preseason = load(section(read('mod-data642'), '  function preseason(', '    const med=') + 'return aim; }', ctx, 'preseason');
  const headline = load(section(read('mod-seasonpages'), '  function rcHeadline(', '  function rcPosChart('), ctx, 'rcHeadline');
  const thermo = load(section(read('mod-thermo'), '  function calc(d)', '  function side(d)'), {
    ...ctx, lvl: () => 50, score: () => 50, rows: list, weeks: list, weeksAt: () => 0, tone: empty, esc: String, word: String
  }, 'calc');
  function season(position, first, size = 24) {
    const table = Array.from({ length: size }, (_, i) => ({
      pos: i + 1, team: '별' + (i + 1), mine: i + 1 === position, played: 12, points: 51 - i,
      zone: first && i + 1 >= first ? 'down' : ''
    }));
    return { club: '별' + position, seasonComplete: true, leagueObjective: goal, table, board: { overall: '보통' },
      status: { size, position, played: 12, points: 52 - position } };
  }
  for (const [first, expected] of [[21, 20], [22, 21], [23, 22], [24, 23], [null, 21]]) {
    const d = season(21, first), tag = String(first) + ' first down';
    check('home ' + tag, Y.objTarget(goal, 24, d.table), expected);
    check('rail ' + tag, gx.lrTarget(goal, 24, d.table), expected);
    check('preseason ' + tag, preseason(d, d.table), expected);
    check('side ' + tag, side(d, 'data', 'stats').find(x => x[0] === '리그 목표')[2][1][0], '목표 ' + expected + '위 이내');
  }
  const d = season(21, 21);
  const turn = load('', {sizeH:24,safePos: x => Y.objTarget(goal, 24, x.table)},
    '(h0,d) => !!(' + section(app, 'h0 && h0 ', ' && me.pos <= Math.floor(sizeH') + ')');
  check('turnaround, four down', turn(21, d), true);
  check('turnaround, two down', turn(22, season(2,23)), false);
  check('home rendering', /목표까지 1계단|목표보다 1계단 아래/.test(Y.seasonGoalHtml(d)), true);
  check('rail rendering', /목표선 20위/.test(gx.lrClub(d, d.table)), true);
  check('sidebar rendering', side(d, 'data', 'stats')[0][2][1][1], '1계단 아래');
  check('summary', /강등/.test(Y.seasonSubtitle(d)), true);
  check('recap', headline(d)[0], '버티지 못한 시즌');
  check('board', thermo(d).why.some(w => /21위 · 강등권$/.test(w[1])), true);
  check('no survival for a relegated club', Y.momPick(d, {}).length, 0);
  check('gap is to first relegated club', Y.momPick(season(19, 21), {})[0]?.sub, '강등권과 2점 차');
  check('last safe place', /목표 안/.test(Y.seasonGoalHtml(season(20, 21))), true);
  check('two relegated', /강등/.test(Y.seasonSubtitle(season(22, 23))), false);
  check('title', Y.seasonSubtitle(season(1, 21)).includes('별1'), true);
  check('reverse rows', Y.objTarget(goal, 24, [...d.table].reverse()), 20);
  check('legacy index', Y.objTarget(goal, 24, d.table.map(r => ({ zone: r.zone }))), 20);
  const partial = season(19, null);
  delete partial.status.size;
  check('team count from table', /강등|버티지 못한/.test(headline(partial)[0]), false);
  check('preseason survival, unmarked', preseason({leagueObjective:'잔류'},partial.table), 13);
  check('no table', Y.objTarget(goal, 24), 21);
  check('tiny league', Y.objTarget(goal, 3, []), 0);
  check('other objective', Y.objTarget('중위권', 24, d.table), 13);
  check('playoff range', gx.lrTarget('플레이오프', 24, d.table.map(r => ({ zone: r.pos >= 3 && r.pos <= 8 ? 'playoff' : r.zone }))), 8);
  console.log(edition, (total - fails) + '/' + total, 'passed');
  if (fails) process.exitCode = 1;
}
