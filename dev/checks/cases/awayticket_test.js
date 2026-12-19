'use strict';
const assert = require('node:assert/strict');
const data = require('../../livetest/live_desk8_bfd.json');
for (const edition of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  global.window = {YG: {mods: {}, esc: String}};
  require('../../../' + edition + '/live/mod-awayticket.js');
  const {games, buy, view, id} = window.YG.mods.awayticket;
  const d = structuredClone(data), s = {earned: 3050000, spent: 0}, key = d.career;
  const list = () => games(d, s, key);
  const [w, c] = list();
  assert.deepEqual(list().map(t=>[t.opp,t.gf]), [['위건',2],['첼시',3]]);
  d.fixtures = [{d:c.date,o:c.opp,h:false,r:'W',gf:3,ga:0},
    {d:'2028-08-01',o:'A',h:false,r:'W',gf:1,ga:0}];
  assert.equal(list().length,3);
  d.clubJoined='2028-09-01';
  d.recent.push(...[{home:true}, {home:null}, {gf:0}, {ga:null}, {date:'2029-04-22'}, {res:'L'}, {penLoss:true}]
    .map(v=>({...d.recent[2],opp:'X',...v})));
  assert.equal(list().length,2);
  const pen = {...d.recent[2],opp:'P',gf:0,res:'D',penWin:true};
  d.recent.push(pen);
  assert.equal(list().length,3);
  assert.equal(buy({earned:799999,spent:0},d,key,w,1000),false);
  assert.equal(buy(s,d,key,{...w,gf:7},1000),false);
  assert.equal(buy(s,d,key,w,1000),true);
  assert.equal(buy(s,d,key,w,1000),false);
  assert.equal(s.earned-s.spent,2250000);
  assert.equal(s.x3.log.length,1);
  const later={...d,season:'2029/30',fixtures:[],next:[],recent:[],color:'#fff'};
  assert.deepEqual(games(later,s,key),[w]);
  assert.deepEqual(games(later,s,'other'),[]);
  assert.deepEqual(games({...later,club:'other'},s,key),[]);
  assert.match(view(later,s,key,{wallet:0,awayId:id(w)},false),/다시 보기/);
  assert.doesNotMatch(view(later,s,key,{wallet:0,awayLook:true},false),/만들기|800 Y/);
  assert.match(view(d,s,key,{wallet:500,awayId:id(c)},false),/300 Y가 더 필요해요/);
}
console.log('away ticket OK');
