'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const edition of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  const YG = {mods:{}};
  const file = path.resolve(__dirname, '../../..', edition, 'live/mod-firstmatch.js');
  vm.runInNewContext(readFileSync(file,'utf8'), {window:{YG}});
  const {snapshot, scene} = YG.mods.firstmatch;
  const model = (c={}, opts={}, live={}) =>
    snapshot(k => k==='overlay' ? JSON.stringify(c) : opts[k] ?? null, live);
  const keys = (m,k) => Array.from(scene(m,k).rows, r => r.key).join(',');
  const first = model();
  assert.equal(first.count, 5);
  assert.equal(keys(first,'all'), 'pp,on,gslive,goal,gstrip');
  assert.equal(keys(first,'play'), 'pp,on,gslive');
  assert.equal(keys(first,'goal'), 'pp,on,goal,gstrip');
  assert.equal(keys(model({},{ovmode:'basic'}),'all'), 'pp,on,goal');
  assert.equal(keys(model({},{ovmode:'minimal'}),'play'), '');
  assert.equal(keys(model({gstrip:false}),'goal'), 'pp,on,goal');
  assert.equal(model({gstrip:false}).count,3);
  assert.equal(model({on:true}).play.find(r=>r.key==='cap').where,'채팅 안');
  assert.equal(model({place:'bl'}).play[0].slot,'br');
  assert.equal(model({},{ovnote:'{"pl":"bc"}'}).score[1].slot,'bc');
  const pinned = snapshot(()=>null, {}, {pp:{x:.5,y:1}, note:{x:1,y:0}, goal:{x:0,y:.5}});
  assert.equal(pinned.play[0].slot,'bc');
  assert.equal(pinned.score[0].slot,'ml');
  assert.equal(pinned.score[1].slot,'tr');
  assert.ok(pinned.custom);
  assert.equal(keys(model({},{ovmerge:'card'}),'goal'),'pp,on,gslive,goal,gstrip');
  const fm = {'infm.only':'1','infm':'1','infm.pcs':',pp,'};
  assert.equal(keys(model({},fm),'all'),keys(first,'all')); // ignore stale FM status
  assert.equal(model({pp:false},fm).rest[0].where,'FM 연결 대기');
  const nativeGoal = {...fm,'infm.pcs':',goal,','infm.only':'0'};
  const goalState = live => model({goal:false},nativeGoal,live).rest.find(r=>r.key==='goal').where;
  assert.equal(goalState({}),'FM 안에서 표시하도록 설정됨');
  assert.equal(goalState({infm:true}),'FM 안에서 표시');
  assert.equal(model({goal:false}).rest.find(r=>r.key==='goal').where,'꺼짐');
  assert.equal(keys(model({},fm,{infm:true}),'all'),'');
  assert.equal(keys(model({},{...fm,'infm.only':'0'},{infm:true}),'play'),'on,gslive');
}
console.log('firstmatch ok');
