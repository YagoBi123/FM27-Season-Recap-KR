'use strict';
// Run with Node. Both search and the fixture provider run against the same mock.
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const {readFileSync} = require('node:fs');
const dir = path.resolve(__dirname, '../../../basic/SeasonRecap/live');
const data = require('../../livetest/live_desk8_bfd.json');
const noop = () => {};
const YG = {
  mods:{}, state:{data}, esCss:noop,
  esc:s=>String(s).replaceAll('<','&lt;')
};
const ctx = vm.createContext({
  window:{YG,addEventListener:noop},
  document:{querySelectorAll:()=>[], addEventListener:noop}
});
for (const mod of ['find', 'fxfind']) {
  vm.runInContext(readFileSync(path.join(dir,'mod-'+mod+'.js'), 'utf8'), ctx);
}
const fixtures = q => YG.find._search(q).filter(it=>it.g==='경기');
const html = it => it.fxRow(0,true,'5월');
const wigan = fixtures('위건'), may = fixtures('5월');
assert.equal(wigan.length,2);
assert.match(html(wigan[0]), /04\.26.*위건 · 홈.*4위 · 79점/);
assert.match(html(wigan[1]), /11\.02.*위건 · 원정.*2–0 승/);
assert.equal(may.length,2);
assert.match(html(may[0]), /05\.01.*레스터 · 원정.*맞대결 기록 없음/);
assert.match(html(may[1]), /05\.05.*카디프 · 홈.*2028\.12\.20.*0–1 패/);
assert.equal(fixtures('1월').length,0); // not November
for (const q of ['ㅇㄱ 홈','위건 4월','2029-04-26','4/26','04.26','4월 26일','4.26','2029-4-26','ㅇㄱ 4.26']) {
  assert.equal(fixtures(q).length,1,q);
}
assert.match(html(fixtures('5.1')[0]),/레스터/);
assert.equal(fixtures('5.11').length,0);
const g = data.next[0];
YG.state.data = {next:[g],table:[{team:g.opp, pos:24, points:-3}]};
assert.match(html(fixtures('위건')[0]), /24위 · -3점/);
YG.state.data = {next:[g,{...g,comp:'컵'},{opp:'<A>',date:null}]};
assert.equal(fixtures('위건').length,3); // distinct competitions, shared past game
assert.match(html(fixtures('<A>')[0]), /미정.*&lt;A>.*장소 미정/);
YG.state.data = {next:[{...g,meetings:[{date:'2028-11-02',gf:null,ga:0}]}]};
assert.match(html(fixtures('11월')[0]), /점수 미확인/);
YG.state.data = {};
assert.equal(fixtures('위건').length,0);
console.log('fxfind ok');
