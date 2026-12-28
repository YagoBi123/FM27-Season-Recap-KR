// same-league-v1 (jacob 12-27 "최고시즌은 하위리그고", "그러면 다르니까"): '작년 이맘때', '최고 시즌 페이스' and the '작년 이맘때' card inside FM only compare seasons in one league.
// usage: node dev/checks/cases/same_league_test.js [live dir]
const fs = require('fs'), path = require('path'), assert = require('assert'); const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live');
let LOG = []; const games = (season, year, comp, res) => Array.from({ length: 30 }, (_, i) => ({ season, club: 'Us', comp, res, gf: res === 'W' ? 2 : 1, ga: 1, opp: 'T' + i, home: i % 2, date: year + '-' + String(1 + (i / 28 | 0)).padStart(2, '0') + '-' + String(1 + i % 28).padStart(2, '0') }));
const h = { esc: s => String(s), cleanName: s => s, lastName: s => s, careerKey: (d, k) => k, loadJson: (k, z) => z, saveJson() { }, recordMatches: () => LOG, isFriendlyComp: () => false, lgAll: () => [], perfAll: () => ({}), mcId: m => m.id, diag(w, e) { throw e; } };
global.window = { YG: { state: {} }, YG_COH: () => h }; (0, eval)(fs.readFileSync(path.join(live, 'mod-cohist.js'), 'utf8')); const C = window.YG.coHist, d = { club: 'Us', season: '2030/31', gameDate: '2030-12-01' };
const see = log => { LOG = log; return C._facts(d, { id: 'm' + Math.random(), date: '2030-12-01', home: 'Us', away: 'New' }, true).filter(f => /^(lastyr|pace)$/.test(f.kind)); }, kinds = log => see(log).map(f => f.kind).sort().join();
const now = games('2030/31', 2030, 'Upper League', 'W'), best = JSON.stringify(see([...games('2028/29', 2028, 'Lower League', 'W'), ...games('2027/28', 2027, 'Upper League', 'W'), ...now]).map(f => f.strip));
assert.equal(kinds([...games('2029/30', 2029, 'Upper League', 'W'), ...now]), 'lastyr,pace'); assert.equal(kinds([...games('2029/30', 2029, 'Lower League', 'W'), ...now]), '');
assert.ok(best.includes('2027/28') && !best.includes('2028/29'), 'the best season is one of this league: ' + best);
assert.equal(kinds([...games('2029/30', 2029, '', 'W'), ...games('2030/31', 2030, '', 'W')]), '', 'leagues not known');
assert.equal(C.lastYear(d, [...games('2029/30', 2029, 'Upper League', 'D'), ...now]).same, true); assert.equal(C.lastYear(d, [...games('2029/30', 2029, 'Lower League', 'D'), ...now]).same, false);
assert.ok(/past && past\.same &&/.test(fs.readFileSync(path.join(live, 'mod-infm.js'), 'utf8')) && /p\.division === S\.division/.test(fs.readFileSync(path.join(live, 'mod-seasonclean.js'), 'utf8')));
console.log('PASS same_league');
