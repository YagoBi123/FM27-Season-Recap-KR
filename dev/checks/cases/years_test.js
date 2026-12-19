'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const sample = require('../../livetest/live_desk8_bfd.json');
for (const edition of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  global.window = {YG:{mods:{}}};
  require(path.resolve(__dirname,'../../..',edition,'live/mod-years.js'));
  const {timeline} = window.YG.mods.years;
  const d = structuredClone(sample), p = d.past.players[0], rows = () => timeline(d,1008).rows;
  assert.deepEqual(rows().map(y=>y.numbers), [[34,4,5],[32,5,6],[36,7,9],[38,8,7]]);
  assert.deepEqual(rows().slice(-2).map(y=>y.result), ['자동 승격','진행 중']);
  assert.deepEqual(timeline({},1008).rows,[]);
  assert.equal(timeline({...d,phase:'preseason'},1008).rows.at(-1).numbers,null);
  assert.equal(timeline({...d,pastOff:true},1008).rows[0].numbers,null);
  p.c.at(-1)[2] += ' U21';
  assert.equal(rows()[2].numbers,null);
  p.c = null; // A club-only snapshot may omit the full career.
  assert.deepEqual(rows()[2].numbers,[36,7,9]);
  p.s[1][4] = null;
  assert.deepEqual(rows()[0].numbers,[34,4,null]);
  p.name += ' B';
  assert.equal(rows()[0].numbers,null);
  p.name = sample.past.players[0].name;
  d.past.club = 'Other';
  assert.equal(rows()[0].numbers,null);
  d.past.club = d.club;
  d.squad.push({...d.squad.find(v=>v.id===1008)});
  assert.ok(rows().every(y=>y.numbers==null));
}
console.log('years OK');
