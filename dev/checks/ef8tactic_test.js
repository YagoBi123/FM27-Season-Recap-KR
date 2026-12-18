// node dev/checks/ef8tactic_test.js [live path]  · local snapshots only
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('node:assert/strict');
const live = process.argv[2] || path.resolve(__dirname, '../../ai/SeasonRecapAI/live');
const src = fs.readFileSync(path.join(live, 'mod-tactic.js'), 'utf8');
const Y = {mods:{}, esc:String, tacCfg:()=>({pi:true})};
const document = {addEventListener(){}, getElementById(){return true;}};
vm.runInNewContext(src.replace('Y.mods.tactic = {',
  'Y.test = {fmPhases, fmLoadCard, FM_INT_VAL, FM_PI_GROUP, piPicker, piCheck, piCache}; Y.mods.tactic = {'),
  {window:{YG:Y}, document});
const {fmPhases, fmLoadCard, FM_INT_VAL, FM_PI_GROUP, piPicker, piCheck, piCache} = Y.test;

const phases = ['공 있을 때','공 잃은 직후','공 없을 때','공 뺏은 직후','세트피스'];
const tags = ['IP','전환','OOP','전환','코너'];
for (let mask = 0; mask < 32; ++mask) {
  const j = {ti:{}};
  if (mask & 1) j.ip = '3-5-2';
  if (mask & 2) j.ti.DefensiveTransition = 1396068403;
  if (mask & 4) j.oop = '5-4-1';
  if (mask & 8) j.ti.AttackingTransition = 1734436950;
  if (mask & 16) j.setPieceTakers = [{name:'이'}];
  const html = fmPhases(j);
  const headings = phases.map((name,i)=>mask & (1<<i) ? name + '<em>' + tags[i] + '</em>' : '')
    .filter(Boolean).map((name,i)=>'①②③④⑤'[i]+' '+name);
  assert.deepEqual(Array.from(html.matchAll(/<b>(.*?)<\/b>/g), m=>m[1]), headings);
  assert.equal((html.match(/viewBox="0 0 100 60"/g)||[]).length, headings.length);
  if (!mask) assert.equal(html,'');
}

assert.equal(Object.keys(FM_INT_VAL).length, 0);
const j = {intensity:{raw:'unmapped'}, fam:{cx:{overall:0}}};
const one = fmLoadCard({},j);
assert.match(one, /익히기 어려움.*0%/);
assert.doesNotMatch(one, /강도|\/ 6|ef-power/);
assert.equal((one.match(/<i>/g)||[]).length, 6);
assert.doesNotMatch(fmLoadCard({}, {fam:{cx:{team:0}}}), /tm-levels/);
FM_INT_VAL.unmapped = 0;
assert.equal((fmLoadCard({}, j).match(/<i>/g)||[]).length, 12);

assert.equal(Object.keys(FM_PI_GROUP).length,0);
piCache.slots = [{i:0,ip:{0:true}}];
const row = {fmI:0,cur:{},s:{lab:'왼쪽'}};
assert.equal(piPicker(row),'');
FM_PI_GROUP.test = ['ip',0];
assert.doesNotMatch(piPicker(row), /ef-lock-tag|못 고름/);
const status = {set textContent(s){this.innerHTML=s;}};
const el = {getAttribute:()=>0, value:'test', nextElementSibling:status};
piCheck(el);
assert.match(status.innerHTML, /ef-lock-tag.*<svg.*stroke="currentColor".*<\/svg>FM에서 못 고름/);
assert.doesNotMatch(status.innerHTML, /🔒/);
piCache.slots[0].ip[0] = null;
piCheck(el);
assert.equal(status.innerHTML,'');
assert.equal(piPicker(row),'');
console.log('EF-8 tactic PASS · 32 phase subsets · 0/unknown KPI · confirmed-only SVG lock');
