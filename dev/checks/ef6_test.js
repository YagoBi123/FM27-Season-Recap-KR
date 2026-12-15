// node dev/checks/ef6_test.js [path to extracted live assets]. No FM, server, browser or network.
'use strict';
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const live = process.argv[2] || path.join(__dirname, '../../ai/SeasonRecapAI/live');
const read = name => fs.readFileSync(path.join(live, name), 'utf8');
const Y = { mods: {}, esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') };
vm.runInNewContext(read('mod-tactl.js'), { window: { YG: Y } });
const { rows, card } = Y.mods.tactl;
const at = (min, kind = 'men', from = 'Balanced', to = 'Attacking') => ({ min, kind, from, to });
const opp = at(27, 'opshape', '4-4-2 Defensive', '5-3-2 <script>secret</script>');
const tl = [at(20), opp, at(46, 'ti', 'Tempo:999999999', 'Tempo:1345339954'), at(46, 'shape', '공 없을 때 4-3-3', '공 없을 때 4-4-2'), at(86, 'slot', '1', '2')];
const pts = [{ t: 10, hh: 0, hx: 0, ac: 0 }, { t: 20, hh: 1, hx: .08, ac: 1 }, { t: 27, hh: 5, hx: .69, ac: 1 }, { t: 30, hh: 7, hx: .8, ac: 1 },
  { t: 36, hh: 8, ac: 1 }, { t: 46, hh: 11, ac: 2 }, { t: 56, hh: 13, ac: 5 }, { t: 76, hh: 15 }, { t: 86, hh: 16 }, { t: 90, hh: 17 }];
assert.equal(card(undefined, pts, true), '');
assert.equal(card([], pts, true), '');
assert.equal(card([null, at(34, 'opti'), at(35, 'opshape', 'Defensive', 'Attacking'), at(30, 'ti', '?', '?')], pts, true), '');
const all = rows(tl, pts, true);
assert.equal(all[0].result.after, 7);
assert.equal(all[0].result.right, '슈팅 4 · xG 0.61 · 실점 기회 0');
assert.equal(all[0].result.verdict, '통함');
assert.equal(all[1].text, '상대 모양 바꿈 (4-4-2 → 5-3-2)');
assert.equal(all[1].result, undefined);
assert.equal(all[2].result.verdict, '역효과');
assert.equal(all[2].result.right, '슈팅 2 · 실점 기회 3');
assert.equal(rows(tl, [...pts.slice(0, 2), { t: 20, tv: 1, hh: 1 }, ...pts.slice(2)], true)[0].result.right, all[0].result.right);
assert.equal(all[2].text, '템포 · 높게');
assert.equal(all[3].result.after, 10);
assert.equal(all[4].result.brief, true);
assert.match(card(tl, pts, true), /짧아서 판단 안 해요/);
assert.doesNotMatch(card(tl, pts, true), /script|secret|Defensive|Tempo|999999999|NaN|undefined/);
assert.equal(rows(tl, pts, true, { time: '45:00', period: 'HalfTime' }).length, 2);
assert.equal(rows([at(46), at(49)], pts, true, { time: '45+2' }).length, 1);
assert.equal(rows([at(20), at(23)], pts, true)[0].result.brief, true);
const away = [{ t: 10, ah: 3, ax: 0, hc: 0, tv: 2 }, { t: 20, ah: 5, ax: 0, hc: 0, tv: 2 }, { t: 25, ah: 6, ax: 0, hc: 0, tv: 2 }];
assert.equal(rows([at(20)], away, false)[0].result.verdict, '그대로');
assert.equal(rows([at(20)], away, false)[0].result.right, '슈팅 1');
assert.equal(rows([at(20)], away, true)[0].result, null);
assert.equal(rows(Array.from({length: 50}, (_, i) => at(i)), [], true).length, 40);
console.log('EF-6 PASS | 10-minute windows, same-minute changes, 5-minute minimum, HT/FT cutoffs, away side, missing metrics, opponent privacy');

// Drive the real report writer (including the one-second counter fallback), with the storage and game boundaries stubbed.
const app = read('app.js'), ht = read('mod-halftime.js');
const from = app.indexOf('  function mcTacKeep('), to = app.indexOf('  function mcLogo(', from);
assert(from > 0 && to > from);
const json = x => JSON.parse(JSON.stringify(x));
let saved = { list: [] }, loads = 0;
const env = {
  state: {}, mcGd: d => d.gameDate, mcStoreFresh: () => json(saved), careerKey: () => 'matches', saveJson: (k, s) => (saved = json(s), true),
  diagNote: () => {}, menShape: () => null, mrGive: () => false, mcIncApply: () => false, ftLog: () => {},
  modPiece: (name, method, args) => { loads++; return Y.mods[name][method](...args); }
};
const helpers = ['mcId','mcMinute','mcSt','mcSameFx'].map(name => app.split('\n').find(s => s.startsWith('  function ' + name + '('))).join('\n');
vm.runInNewContext(helpers + '\n' + app.slice(from, to), env);
const game = { date: '2027-11-25', home: '우리', away: '상대', hs: 0, as: 0, hMen: [], aMen: [] };
const data = { club: game.home, gameDate: game.date, liveMatch: {} };
for (const p of pts) {
  data.liveMatch.match = { ...game, live: true, time: String(p.t), tacTl: tl.filter(e => e.min <= p.t),
    hStats: { TotalShots: p.hh, ExpectedGoals: p.hx }, aStats: { ChancesCreated: p.ac } };
  env.mcTick(data);
}
assert.equal(loads, 0);
assert.equal(saved.live.pts.length, pts.length);
assert.equal(saved.live.tacTl.length, tl.length);
data.liveMatch.match = null;
data.lastMatch = { ...game, done: true, hStats: { TotalShots: 17 }, aStats: { ChancesCreated: 5 } };
env.mcTick(data);
assert.equal(saved.live, null);
const rec = saved.list[0];
assert.deepEqual(rec.tacTl, tl);
assert.equal(env.mcTacCard({ pts }, true), '');
assert.equal(loads, 0);
assert.match(env.mcTacCard(rec, true), /xG 0\.61/);
assert.equal(loads, 1);
assert.equal(rows(rec.tacTl, rec.pts, true)[2].result.right, '슈팅 2 · 실점 기회 3');
data.liveMatch.match = { ...game, date: '2027-11-30', live: true, time: '3' };
env.mcTick(data);
assert.equal(saved.live.tacTl, undefined);
assert.equal(saved.live.pts[0].tv, undefined);
assert.deepEqual(saved.list[0].tacTl, tl);
assert.match(app, /modPiece\('htrx', 'card'.*mcTacCard\(r, mh\)/);
assert.match(ht, /Y\.loadMod\('tactl'/);
console.log('EF-6 PASS | real mcTick → archive → lazy card, flag off, fixture isolation, report and popup hooks');
