// node dev/checks/cases/ef4_test.js [live path] — local snapshots; never requests FM.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('node:assert/strict');
const live = process.argv[2] || path.resolve(__dirname, '../../../ai/SeasonRecapAI/live');
const source = fs.readFileSync(path.join(live, 'mod-tactic.js'), 'utf8');
const Y = { mods: {}, esc: s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),
  lastName: s => s.split(' ').pop(), SC_ROLES: { n_chf: ['채널 포워드'], n_if: ['인사이드 포워드'], n_dmip: ['수비형 미드필더'] } };
const document = { addEventListener(){}, getElementById(){return true;} };
vm.runInNewContext(source.replace('Y.mods.tactic = {', 'Y.check = { fmPhases, fmLoadCard, FM_INT_VAL }; Y.mods.tactic = {'), {window:{YG:Y}, document});
const {fmPhases, fmLoadCard, FM_INT_VAL} = Y.check;
const d = {gameDate:'2027-10-01', next:[{date:'2027-10-09'},{date:'2027-10-07'}]};
const j = {intensity:{raw:'test'}, fam:{cx:{overall:62,team:0,player:96,opp:100}}};
assert.equal(Object.keys(FM_INT_VAL).length, 0);
assert.equal(fmLoadCard(d, {intensity:j.intensity}), '');
assert.equal(fmLoadCard(d,{fam:{cx:{overall:null,team:-1,opp:101}}}), '');
const original = fmLoadCard(d,j);
for (const text of ['익히기 어려움','62%','팀 지침 <b>0%','개인 지침 <b>96%','상대 대응 <b>100%']) assert(original.includes(text));
assert(!original.includes('강도'));
for (const n of [0,4,5,6,7]) {
  FM_INT_VAL.test = n;
  const h = fmLoadCard(d,j,true);
  assert(h.includes('지금 쓰는 FM 전술'));
  assert.equal(h.includes(n + ' / 6'), n <= 6);
  assert.equal(h.includes('data-nav="squad@mins"'), n===5 || n===6);
}
FM_INT_VAL.test = 5;
for (const dates of [['01','08'],['14','15'],['03','03'],['02'],['bad','01']]) {
  assert(!fmLoadCard({...d,next:dates.map(n=>({date:'2027-10-'+n}))},j).includes('로테이션'));
}
assert(!fmLoadCard(d,j,false,true).includes('로테이션'));
assert.equal(fmPhases(null),'');
assert.equal(fmPhases({men:[],ti:{Tempo:'?',StoppageStrategy:999999}}),'');
const data = {ip:'3-5-2 WB',oop:'5-4-1',men:[{ipPos:1,oopPos:1},{ipPos:'DM',ipRole:'수비형 미드필더',name:'오'},
  {ipPos:'AML',ipRole:'인사이드 포워드',name:'백'},{ipPos:'STC',ipRole:'채널 포워드',name:'김'}],
  ti:{Tempo:1345339954,DefensiveTransition:1396068403,PressingTrigger:2000905329,LineOfEngagement:1196979288,
    DefensiveLine:894978671,PressingTrap:1381658469,AttackingTransition:1734436950,StoppageStrategy:1869829494}};
const phases = fmPhases(data);
assert.equal((phases.match(/<svg/g)||[]).length,5);
for (const word of ['3-5-2','5-4-1','템포 높게','압박 실행 더 자주','중간 블록','수비 라인 보통','밖으로 유도','역습','김 · 백','인플레이 상황 유지','어느 지침이 어느 순간인지는 야고비가 묶은 거예요']) assert(phases.includes(word), word);
assert(!/WB|키커|undefined|NaN|\?/.test(phases));
assert(fmPhases({...data,setPieceTakers:[{name:'이'}]}).includes('키커 이'));
assert(!fmPhases({men:[{ipPos:'STC'}],ti:{Tempo:987654321}}).length);
console.log('EF-4 PASS · raw guard + 0–6 · difficulty · fixtures + rotation · phases + missing slots');
