// day-v1: node dayhome_test.js <abs live dir>: what the one sheet above 홈 says (outcome words, forecast card), without a browser.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const live = process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live');
const el = () => ({ appendChild() { }, setAttribute() { }, classList: { toggle() { } } });
const win = { addEventListener() { }, YG: { mods: {}, state: {}, esc: s => String(s), cleanName: s => s, lastName: s => s, seasonDone: () => true } };
vm.runInNewContext(fs.readFileSync(path.join(live, 'mod-dayhome.js'), 'utf8'), { window: win, document: { getElementById: () => null, createElement: el, head: el(), body: el() }, localStorage: { getItem: () => null }, isFinite, console });
const M = win.YG.mods.dayhome;
function save(pos, o) {
  o = o || {}; const table = [];
  for (let i = 1; i <= 24; i++) table.push({ pos: i, team: i === pos ? '우리' : '팀' + i, mine: i === pos, points: 100 - 2 * i, zone: o.noZone ? '' : i === 1 ? 'champion' : i === 2 ? 'up' : i <= 6 ? 'playoff' : i >= 22 ? 'down' : '' });
  return Object.assign({ club: '우리', season: '2028/29', division: '리그', table, recent: [{ league: true, opp: '팀9', gf: 1, ga: 0, res: 'W' }], careerSeasons: [] }, o.d);
}
const big = (p, o) => M.outcome(save(p, o)).big, po = (stage, res, x) => ({ d: { recent: [Object.assign({ league: false, comp: '리그 플레이오프', stage, opp: '팀5', gf: 1, ga: 0, res }, x)] } });
assert.equal(big(1), '우승'); assert.equal(big(1, { noZone: 1 }), '1위'); assert.equal(big(2), '승격'); assert.equal(big(12), '12위'); assert.equal(big(20), '잔류'); assert.equal(big(23), '강등');
assert.equal(big(4), '4위'); assert.equal(big(4, po('결승', 'W')), '승격'); assert.equal(big(4, po('결승', 'D', { penWin: true })), '승격');
assert.equal(big(4, po('준결승', 'W')), '4위'); assert.equal(big(4, po('결승', 'L')), '4위'); assert.equal(big(20, po('결승', 'W')), '잔류');
assert.match(M.outcome(save(23)).sub, /안전한 21위까지 4점이 모자랐어요/);
assert.equal(M.outcome({ table: [] }), null);
assert.match(M.calls({}, [[.5, 'W']]), /지금 1경기/);
const c = M.calls({}, [[.6, 'W'], [.6, 'W'], [.4, 'L'], [.4, 'W'], [.2, 'L'], [.2, 'D']]);
assert.match(c, /2경기 중 2승/); assert.match(c, /예상대로면 2\.4승, 실제는 3승/); assert.match(c, /대체로 맞았어요/); assert.doesNotMatch(c, /NaN|undefined/);
console.log('dayhome ok');
