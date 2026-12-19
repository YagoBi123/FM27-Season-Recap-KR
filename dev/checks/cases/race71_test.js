'use strict';
// Run from anywhere with node dev/checks/cases/race71_test.js. No browser or server.
const assert = require('node:assert/strict');
const d = require('../../livetest/live_desk8_bfd.json');
const original = JSON.stringify(d);
const picks = s => Object.fromEntries(d.next.map((g, i) => [g.date + '|' + g.opp, s[i]]));
for (const live of ['basic/SeasonRecap', 'ai/SeasonRecapAI']) {
  global.window = { YG: { mods: {}, esc: String, esCss() {} } };
  require('../../../' + live + '/live/mod-race.js');
  const {calc, html} = window.YG.mods.race;
  const all = calc(d, picks('WWW'));
  assert.deepEqual([all.state, all.rank, all.me.min, all.me.max], ['safe', 2, 91, 91]);
  const cardiff = p => p.rows.find(x => x.team === d.next[2].opp);
  assert.deepEqual(all.rows.slice(0, 5).map(x => x.max), [92, 91, 90, 85, 83]);
  const draw = calc(d, picks('WWD'));
  assert.deepEqual([draw.state, draw.me.max, cardiff(draw).max, cardiff(draw).rem], ['open', 89, 91, 2]);
  const loss = cardiff(calc(d, picks('WWL')));
  assert.deepEqual([loss.add, loss.min, loss.max], [3, 87, 93]);
  assert.equal(calc(d, picks('W')).me.rem, 2);
  const tie = structuredClone(d);
  Object.assign(tie.table[0], {points: 85, drawn: 1, lost: 14});
  assert.equal(calc(tie, picks('WWW')).state, 'tie');
  for (const bad of [null, {...d, phase: 'preseason'}, {...d, status: {}}, {...d, next: d.next.concat(d.next[0])},
      {...d, next: d.next.slice(1)}, {...d, table: d.table.map((t,i) => i ? t : {...t, points: null})}]) {
    assert.equal(calc(bad, picks('WWW')).state, 'hold');
  }
  const wi = {pick: picks('WWD'), pin: picks('WWW')};
  assert.match(html(d, wi, d.next), /91점.*89점/);
  assert.match(html(d, {...wi, why: true}, d.next), /고정안 최대/);
  assert.equal(JSON.stringify(d), original);
}
console.log('race71 OK');
