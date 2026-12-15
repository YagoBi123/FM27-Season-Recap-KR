'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs');
global.window=globalThis;
const source=fs.readFileSync(require.resolve('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/app.js'),'utf8');
const SC_ROLES=JSON.parse(source.match(/var SC_ROLES = (.*?);[\r\n]/)[1]);
const YG=window.YG={mods:{},SC_ROLES};
const data=new Map();
Object.defineProperty(global,'localStorage',{configurable:true,value:{
  getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
}});
// mod-tactic.js registers existing UI listeners. TLX itself runs without a DOM.
global.document={addEventListener(){},getElementById(){return {}},createElement(){return{}},head:{appendChild(){}}};
require('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-tactic.js');
delete global.document;
require('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-taclib.js');
require('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-tlx.js');
const {tlx:T,taclib:L}=YG.mods, B=YG.mods.tactic.tlx;
const mine=require('./tac_mine_bradford.json');
function runCompareTests(tlx, bradford) {
  const check = require('node:assert/strict');
  const clone = x => JSON.parse(JSON.stringify(x));
  const a = clone(bradford), b = clone(a);
  check.equal(a.slots.length, 11);
  const before = JSON.stringify(a);
  b.slots.reverse();
  b.name += ' B';
  check.equal(tlx.diff(a,b).length, 0);
  check.equal(tlx.famHint(b,a), '그대로');
  const s = b.slots.find(x => x.name === 'Swan');
  s.ipRole = 'n_cfip';
  s.pi = ['더 자주 드리블', '공간으로 이동'];
  b.ti.Tempo = '더욱 높게';
  b.mentality = '균형';
  const delta = tlx.diff(a,b);
  check.equal(Array.from(delta, x => x.grp).join('/'), '모양/역할/팀 지침/개인 지침');
  check.ok(delta.every(x => x.a !== x.b && !String(x.b).includes('n_')));
  check.match(delta[1].k, /Swan/);
  check.match(delta[1].b, /포워드/);
  check.equal(tlx.changes(b,a), 4);
  check.equal(tlx.famHint(b,a), '조금 ↓');
  check.match(tlx.famReason(b,a), /4개/);
  const c = clone(b);
  c.slots.find(x => x.name === 'Swan').pi.reverse();
  check.equal(tlx.diff(b,c).length, 0);
  c.ti.TacticWidth = '매우 좁게';
  check.equal(tlx.famHint(c,a), '많이 ↓');
  check.equal(tlx.famHint({...a,oopForm:'5-4-1'},a), '많이 ↓');
  const moved = clone(a);
  const sw = moved.slots.find(x => x.name === 'Swan');
  sw.key = 'ST_LC';
  sw.ipPos = 'STCL';
  check.equal(tlx.changes(moved,a), 1);
  check.match(tlx.diff(a,moved)[0].b, /왼쪽/);
  const fm = tlx.metaMatch(a);
  check.equal(fm.of, 14);
  check.equal(fm.rows.length, 14);
  check.equal(fm.hit, 2); // attacking mentality and direct passing
  check.equal(fm.rows.find(x => x.name === '템포').mine, '높게');
  check.equal(fm.rows.find(x => x.name === '템포').pct, 96);
  check.equal(fm.rows.find(x => x.name === '수비할 때').same,false);
  check.equal(fm.rows.find(x => x.name === '크로스').mine,'FM에서 확인');
  const full = {mentality:'공격형',oopForm:'5-2-3',ti:{
    Tempo:'더욱 높게', TacticWidth:'매우 좁게', PassingDirectness:'훨씬 더 다이렉트하게',
    Dribbling:'장려', ShotsFromDistance:'자제', DefensiveTransition:'재정비', AttackingTransition:'진형 유지',
    LineOfEngagement:'강한 압박', PressingTrigger:'훨씬 더 자주', Tackling:'강하게 태클하라',
    DefensiveLine:'낮게', CrossEngagement:'크로스 허용'
  }};
  const match = tlx.metaMatch(full);
  check.equal(match.hit, 14, JSON.stringify(match.rows.filter(x => !x.same)));
  check.equal(tlx.metaMatch({ti:{Tempo:'987654321'}}).hit,0);
  check.equal(tlx.metaMatch(null).hit,0);
  check.equal(tlx.diff({},null).length,0);
  check.equal(JSON.stringify(a),before);
  console.log('PASS tlx compare: reordered XI, 4 groups, 3 familiarity levels, 27.2 Bradford 2/14, synthetic 14/14');
}
assert(T && B);
assert.equal(T.credit,'자료 협조 FMAX 연구소');
assert.equal(T.fromJSON({form:'5-3-2'}).slots.filter(s=>/^WB/.test(s.ipPos)).length,2);
assert(fs.statSync(require.resolve('../../../'+(process.env.LIVE||'ai/SeasonRecapAI/live')+'/mod-tlx.js')).size<=60000);
const init=T.fromFM(mine,L);
assert.equal(init.src,'fm');
assert.equal(init.mentality,'공격형');
assert.equal(init.slots.length,11);
assert.deepEqual(init.slots.map(v=>v.ipRole),['n_bpgk','n_wbip','n_bpcb','n_cb','n_fbip','n_dmip','n_dlp','n_if','n_fr','n_wgip','n_chf']);
assert(init.slots.every(s=>s.oopRole && s.oopGuess));
assert.deepEqual(init.ti,{PassingDirectness:'더 다이렉트하게',Tempo:'높게',TacticWidth:'매우 넓게'});
assert.equal(init.slots.filter(s=>s.ipPos.startsWith('DM')).length,2);
assert.equal(init.slots.filter(s=>s.ipPos.startsWith('AM')).length,3);
assert.equal(T.roleOptions(init,'GK_C','ip').find(x=>x.key==='n_bpgk').pct,66);
assert.equal(T.roleOptions(init,'AM_R','ip').find(x=>x.key==='n_if').pct,null);
assert.equal(T.roleOptions(init,'D_RC','ip').find(x=>x.key==='n_bpcb').count,100);
assert.equal(T.roleOptions(init,'DM_LC','oop').find(x=>x.key==='n_ddm').pct,74);
assert.equal(T.tiOptions('Tempo').find(x=>x.key==='더욱 높게').pct,96);
assert.equal(T.tiOptions('CrossingStyle').find(x=>x.key==='낮은 크로스').pct,98);
assert.equal(T.tiFields().length,27);
for (const [field,values] of Object.entries(B.FM_TI_VAL))
  for (const [id,label] of Object.entries(values)) assert.equal(T.tiLabel(field,id),label);
assert.equal(T.tiLabel('Tempo',999999),'FM에서 확인');
assert.deepEqual(T.tiOptions('__proto__'),[]);
assert.equal(T.fromLib('none',L),null);
console.log('PASS G1 Bradford 4-2-3-1 / 4-4-1-1, 11 IP roles, 11 OOP estimates, 2 DM, 3 AM, 27 TI fields and 27.2 rates');
const models=Object.keys(L.files).map(k=>T.fromLib(k,L));
for (const t of models) {
  assert.equal(t.slots.length,11);
  assert.deepEqual(T.fromJSON(JSON.stringify(T.toJSON(t))),t);
  for(const ph of ['ip','oop']){
    assert.equal(new Set(t.slots.map(s=>s[ph+'Pos'])).size,11);
    for(const s of t.slots)assert(T.roleOptions(t,s.key,ph).some(x=>x.key===s[ph+'Role']),t.libKey+' '+s.key);
  }
}
for(const key of ['343m','532m']){
  const m=T.fromLib(key,L), t=T.fromFM({men:m.slots,ip:m.form,oop:m.oopForm,mentality:m.mentality},L);
  assert.equal(t.form,key==='343m'?'3-4-3':'5-3-2');
  assert(t.slots.every(s=>s.ipRole && s.oopRole && !s.oopGuess));
  assert.equal(t.slots.filter(s=>/^(D[C]|WB)/.test(s.ipPos)).length,5);
  assert(!T.roleOptions(t,'D_C','ip').some(x=>x.key==='n_wcb'));
}
for(const x of [null,{},false,'bad',{men:[null,{},[]]},{men:mine.men.slice(1),ti:{}},{men:[{ipRole:'?',ipPos:'DC'}],ti:null}]){
  const t=T.fromFM(x,L);T.metaMatch(t);T.diff(init,t);T.roleOptions(t,'unknown','ip');T.toJSON(t);
}
const short=structuredClone(mine);short.men.pop();short.men[1].ipRole='Unknown';short.ti={};
const ten=T.fromFM(short,L);
assert.equal(ten.slots.length,10);assert.equal(ten.slots[1].ipRole,'');assert.deepEqual(ten.ti,{});
assert.equal(T.fromJSON('[]').slots.length,0);
assert.equal(T.fromJSON('{broken').slots.length,0);
assert(T.fromFM(mine,{files:{}}).slots.every(s=>!s.oopRole && !s.oopGuess));
console.log('PASS G1 31 library plans, 3-4-3, 5-3-2, unknown role, no matching shape, 10 players and malformed inputs');
const m=T.fromFM(mine,L);
const before=structuredClone(m);
for(let i=0;i<32;i++)T.setTI(m,'Tempo',i%2?'높게':'낮게');
for(let i=0;i<32;i++){assert(T.canUndo(m));T.undo(m)}
assert.deepEqual(m,before);assert(!T.canUndo(m));
for(let i=0;i<32;i++){assert(T.canRedo(m));T.redo(m)}
assert(!T.canRedo(m));T.undo(m);T.setMentality(m,'신중형');assert(!T.canRedo(m));
T.setRole(m,'GK_C','ip','n_chf');assert.equal(m.slots[0].ipRole,'n_bpgk');
T.setRole(m,'AM_R','oop','n_twm');assert.equal(m.slots[7].oopGuess,false);
T.setPI(m,'AM_R',['짧은 패스','짧은 패스']);assert.deepEqual(m.slots[7].pi,['짧은 패스']);
assert(T.saveSlot('one','A',m));assert(T.saveSlot('one','B',models[0]));
assert(data.has('yagobi.tlx.one'));assert(!T.loadSlot('two','A'));
assert.deepEqual(T.loadSlot('one','A'),m);assert.deepEqual(T.loadSlot('one','B'),models[0]);
assert(T.saveSlot('one','A',null));assert.equal(T.loadSlot('one','A'),null);assert.deepEqual(T.loadSlot('one','B'),models[0]);
assert.equal(T.saveSlot('one','X',m),false);
T.resetToFM(m);assert.deepEqual(m,before);assert.deepEqual(T.resetToFM(),before);
console.log('PASS G1 32 undo/redo steps, redo invalidation, reset, PI, invalid role and career A/B isolation');
runCompareTests(T,init);
const pairs=[...models,init,ten,T.fromJSON({})];
for(const a of pairs)for(const b of pairs){
  const ab=T.diff(a,b), ba=T.diff(b,a);
  assert.equal(ab.length,ba.length);
  assert.deepEqual(ab.map(r=>JSON.stringify([r.grp,r.a,r.b])).sort(),ba.map(r=>JSON.stringify([r.grp,r.b,r.a])).sort());
}
console.log('PASS G1 symmetric comparisons',pairs.length**2);
