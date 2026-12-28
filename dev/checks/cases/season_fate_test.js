// node dev/checks/cases/season_fate_test.js <live directory>
// big-season-v1: when the first page of the season recap calls a season a title, a promotion or a relegation. No browser, no FM.
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(path.resolve(process.argv[2]), 'mod-seasonpages.js'), 'utf8');
const from = src.indexOf('  function seasonFate(S){'), body = src.slice(from, src.indexOf('\n  }\n', from) + 4);
assert.ok(from > 0);
const fate = new Function('window', 'daLeague', 'esc', body + ';return seasonFate')({YG: {reviewFinal: S => !!S.over}}, S => S.table.find(t => t.mine), s => s);
const season = (pos, zones = {}, more = {}) => ({over: true, club: '우리', season: '2028/29', division: '챔피언십', media: 16,
  table: Array.from({length: 24}, (_, i) => ({pos: i + 1, team: i + 1 === pos ? '우리' : 'T' + i, mine: i + 1 === pos, points: 90 - 2 * i, zone: zones[i + 1] || ''})), ...more});
const Z = {1: 'champion', 2: 'up', 3: 'playoff', 4: 'playoff', 5: 'playoff', 6: 'playoff', 22: 'down', 23: 'down', 24: 'down'}, kind = (...a) => fate(season(...a))?.k || null;
const playoff = status => ({cupRuns: [{name: '챔피언십 플레이오프', status}]});

assert.equal(kind(1, Z), 'champ');
assert.equal(kind(2, Z), 'up');
assert.equal(kind(4, Z), null, 'a play-off place alone is no promotion');
assert.equal(kind(4, Z, playoff('winner')), 'up');
assert.equal(kind(4, Z, playoff('out')), null);
assert.equal(kind(4, Z, {careerSeasons: [{season: '2028/29', club: '우리', outcome: '승격'}]}), 'up');
assert.equal(kind(4, Z, {careerSeasons: [{season: '2027/28', club: '우리', outcome: '승격'}]}), null, 'another season says nothing');
assert.equal(kind(10, Z), null);
assert.equal(kind(23, Z), 'down');
assert.equal(kind(23), null, 'the place alone never relegates');
assert.equal(kind(19, {19: 'playoff'}, playoff('winner')), null, 'staying up through a play-off is no promotion');
assert.equal(kind(1, {1: 'playoff'}), null, 'first before the play-offs is no title');
assert.equal(kind(1, Z, {over: false}), null, 'a season still running');
assert.equal(fate(null), null);

const title = fate(season(1, Z));
assert.deepEqual(title.gap, {team: 'T1', n: 2});
assert.match(title.cup('x'), /\/img\/trophy\//);
assert.equal(fate(season(2, Z)).cup('x'), '', 'the trophy is for the title only');
assert.match(fate(season(23, Z)).say[1], /4점이 모자랐어요/);
console.log('season_fate_test OK');
