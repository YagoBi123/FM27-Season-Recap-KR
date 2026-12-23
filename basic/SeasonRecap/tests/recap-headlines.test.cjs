// node tests/recap-headlines.test.cjs — mock the browser bridge, not the rules.
'use strict';
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const assert = require('node:assert/strict');
const live = file => fs.readFileSync(path.join(__dirname, '../live', file), 'utf8');
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const hooks = {
  esc, num: Number, loadJson: () => null, careerKey: () => '', md: String,
  cleanName: String, lastName: String, mcStore: d => d, isFriendlyComp: () => false
};
const window = { YG: {mods: {}}, YG_LB: () => hooks };
const document = { addEventListener: () => {}, getElementById: () => true };
vm.runInNewContext(live('mod-labx.js'), {window, document});
const {cardLead, lrank, xg, net} = window.YG.mods.labx;
const card = (id, values, overrides) => ({id, rows: values.map((val,i) => ({val, name: ['한별', '정민', '다온', '민재'][i]})), ...overrides});
assert.equal(cardLead(card('ga', ['6P','6P','1P'])), '');
assert.equal(cardLead(card('ga', ['6P','—','1P'])), '');
assert.equal(cardLead(card('rate', ['7.12','7.11','5'])), '');
assert.equal(cardLead(card('unknown', [12,10,7])), '');
assert.equal(cardLead(card('ga', [10])), '');
const logs = [cardLead(card('ga', ['6P','3P','1P'])), cardLead(card('mins', ['1,500분','1,300분','900분']))];
assert.match(logs[0], /3개 앞섰다/);
assert.match(logs[1], /200분 앞섰다/);
assert.notEqual(...logs);
const chance = card('cc', ['4.80<small>4위</small>', '2.00', '1']);
chance.rows[0].name = '<script>';
assert.match(cardLead(chance), /&lt;script&gt;.*2.8회/);
assert.doesNotMatch(cardLead(chance), /<script>|<small>/);
assert.match(cardLead(card('gpm',['70분','83분','89분'])), /13분 짧다/);
assert.match(cardLead(card('expiry',['2029-06-15','2029-06-30','2029-12-31'],{league:true})), /2명의 계약이 2029년 6월/);
assert.match(cardLead(card('ev-first',['50%','25%','25%'],{first:[2,1,1]})), /4경기 중 2경기/);
assert.match(cardLead(card('x-home',['1.1','2.2'])), /원정에서 경기당 승점을 1.1점/);
const league = ['득점','도움','평점'].map(title => ({title, rows:[{mine:true,name:'한별',value:9}]}));
assert.match(lrank({stats:{league}}), /3개에서 우리 선수가 1위/);
const list = Array.from({length:4}, (_,i) => ({
  date:'2029-05-0'+(i+1), mineHome:true, hs:2, as:0,
  hStats:{ExpectedGoals:1}, aStats:{ExpectedGoals:.5},
  ev:[{k:'goal', home:true, who:'한별', ast:i?'정민':'민재'}]
}));
assert.match(xg({list}), /최근 4경기에서 기대 득점보다 4.0골 더 넣었다/);
assert.match(net({list}), /4골 중 3골이 정민의 패스/);
assert.doesNotMatch(xg({list:[]}), /lc-conclusion/);
console.log('Data Lab headline checks passed');
