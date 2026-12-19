'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const sample = require('../../livetest/live_desk8_bfd.json');
for (const edition of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  global.window = { YG: { mods: {} } };
  require(path.resolve(__dirname, '../../..', edition, 'live/mod-mon.js'));
  const { monthPairs } = window.YG.mods.mon;
  const rows = monthPairs(sample, '2028-10', '2028-09');
  assert.deepEqual(rows.map(x => x.delta), [1.25, .97, .16, -.10, .27, .66]);
  assert.deepEqual([rows[0].now.name, rows[0].prev.minutes, rows[0].now.minutes], ['Callum Wood', 288, 382]);
  const p = { name: 'Kim', id: 4, apps: 2, rating: 7 };
  const d = { months: [{ month: '2029-01', players: [p] }, { month: '2028-12', players: [{ ...p }] }] };
  const calc = () => monthPairs(d, '2029-01', '2028-12');
  assert.equal(calc()[0].delta, 0);
  for (const change of [{ apps: 1 }, { id: 5 }, { id: null }, { name: 'Lee' }, { rating: null }, { rating: 11 }, { source: 'matches' }]) {
    d.months[1].players = [{ ...p, ...change }];
    assert.deepEqual(calc(), []);
  }
  d.months[1].players = [p, p];
  assert.deepEqual(calc(), []);
  for (const mo of d.months) mo.players = [{ ...p, source: 'season' }];
  assert.deepEqual(calc(), []); // Even two season fallbacks are not monthly data.
  d.months[0].players = [p];
  d.months[1].players = [p];
  d.clubJoined = '2028-12-15';
  assert.deepEqual(calc(), []);
  d.months[1].from = d.clubJoined;
  assert.equal(calc().length, 1);
  d.months.pop();
  assert.deepEqual(calc(), []);
}
console.log('monthly comparison OK');
