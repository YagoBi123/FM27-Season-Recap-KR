// node tests/alerts-rules.js [repo-or-src-root] — isolated synthetic snapshots, no webapp or host.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const base = path.resolve(process.argv[2] || '.');
const rel = 'ai/SeasonRecapAI/live/mod-addonalerts.js';
const filename = [rel, 'src/' + rel, 'live/mod-addonalerts.js', 'mod-addonalerts.js']
  .map(f => path.resolve(base, f)).find(f => fs.existsSync(f));
assert.ok(filename, 'Give the directory containing ai/SeasonRecapAI as argument');
const source = fs.readFileSync(filename, 'utf8');
const sandbox = vm.createContext({window:{YG:{mods:{}}}});
vm.runInContext(source, sandbox, {filename});
const engine = sandbox.window.YG.mods.addonalerts;
const cond = {cond:{on:true, n:60, where:'caption'}};
const yellow = {yellow:{on:true, n:4, where:'toast'}};
const xg = {xg:{on:true, n:0.50, where:'toast'}};
const all = {...cond, ...yellow, ...xg};
const club = 'Leyton Orient';
const player = (value, fields={}) => ({name:'Kim', no:8, cond:value, ...fields});
function fixture(min, fields={}, d={}) {
  return {club, career:'A', liveMatch:{match:{
    home:club, away:'City', mineHome:true, live:true, done:false, date:'2026-12-18',
    time:String(min), period:'SecondHalf', replay:'False', ...fields
  }}, ...d};
}
function tick(snapshot, cfg=cond, helpers) {
  const before = JSON.stringify([snapshot,cfg]);
  const events = engine.tick(snapshot,cfg,helpers);
  assert.equal(JSON.stringify([snapshot,cfg]), before, 'input untouched');
  return JSON.parse(JSON.stringify(events));
}
const stamina = (min, value, fields={}, p={}) => tick(fixture(min,{hMen:[player(value,p)],...fields}));
const cards = (min,n, fields={}) => tick(fixture(min,{hStats:{YellowCards:n},...fields}),yellow);
const pressure = (min,n, fields={}) => tick(fixture(min,{aStats:{ExpectedGoals:n},...fields}),xg);
let n = 0;
function test(label, check) {
  engine.reset();
  check();
  console.log('ok', ++n, label);
}
const none = events => assert.deepEqual(events, []);
test('disabled, invalid or missing settings never fire', () => {
  for(const cfg of [null, {}, {cond:{...cond.cond,on:false}}, {cond:{...cond.cond,where:'run'}},
      {cond:{...cond.cond,n:'60'}}, {cond:{...cond.cond,on:'yes'}}, {cond:{...cond.cond,n:-1}}]) {
    none(tick(fixture(67,{hMen:[player(60)]}),cfg));
    none(tick(fixture(68,{hMen:[player(58)]}),cfg));
  }
});
test('60 → 58 → 57 fires once, and the same player never again in this match (cond-once-v1)', () => {
  none(stamina(67,60));
  const result = stamina(68,58);
  assert.equal(result.length,1);
  assert.equal(result[0].where,'caption');
  assert.equal(result[0].kind,'cond');
  assert.equal(result[0].value,58);
  assert.equal(result[0].minute,68);
  assert.match(result[0].text,/8번.*58%/);
  none(stamina(68,58)); none(stamina(69,57)); none(stamina(70,60));
  none(stamina(71,59));
});
test('no stale or pre-match substitutions for missing or malformed condition', () => {
  for (const v of [null,undefined,NaN,Infinity,'58',false,-1,101]) {
    engine.reset(); none(stamina(63,61));
    none(stamina(64,v,{}, {_sq:{cond:57}})); none(stamina(65,56));
  }
  none(stamina(66,61)); none(tick(fixture(67,{hBench:[player(57)]}))); none(stamina(68,58));
});
test('gone, explicit off, inferred substitution, pending arrival and red all suppress', () => {
  for (const flag of [{off:58},{gone:true},{_mtOff:true},{_gone:true},{red:true},{on:70}]) {
    engine.reset(); none(stamina(60,60)); none(stamina(61,58,{},flag)); none(stamina(62,57));
  }
  none(stamina(63,60));
  none(tick(fixture(64,{hMen:[player(58)]}),cond,{
    mcMarkCopy: rows => rows.map(row=>({...row, _mtOff:true})),
    mcMinute: m => Number(m.time), mnMineHome: (d,m) => d.club===m.home
  }));
});
test('substitute wearing the same shirt and ambiguous names do not inherit old state', () => {
  none(stamina(60,61)); none(stamina(61,59,{}, {name:'Jo'}));
  for (const v of [61,59]) none(tick(fixture(62,{hMen:[player(v,{no:null}),player(v,{no:null})]})));
});
test('simultaneous teammates grouped, opponents and unused bench ignored', () => {
  const sample = n => fixture(64,{hMen:[player(n),player(n-1,{no:7,name:'Lee'})],
    aMen:[player(n,{no:6})],hBench:[player(n,{no:9})]});
  none(tick(sample(61)));
  const out = tick(sample(58));
  assert.equal(out.length,1); assert.equal(out[0].players.length,2);
  assert.match(out[0].text,/7번.*57%.*1명/);
});
test('replay, break, shootout, final, pause and spoiler delay suppress and rebase', () => {
  for (const flag of [{replay:'True'},{replay:true},{replay:'1'},{playing:'False'},{period:'Penalties'},
      {period:'HalfTime'},{period:'FullTime'},{period:'승부차기'},{done:true},{live:false},{time:null}]) {
    engine.reset(); none(stamina(62,60)); none(stamina(63,58,flag)); none(stamina(64,57));
  }
  none(stamina(65,61));
  none(tick(fixture(66,{hMen:[player(58)]}),cond,{spoilSc:()=>({wait:true})}));
  none(stamina(67,57));
});
test('rewind remains silent until clock catches up and re-establishes baseline', () => {
  none(stamina('67:45',62)); none(stamina('67:15',60)); none(stamina('67:30',57));
  none(stamina('67:48',57)); none(stamina('68:01',60)); assert.equal(stamina('68:02',58).length,1);
});
test('career, fixture, club and threshold changes cannot create crossings', () => {
  const second = {hMen:[player(58)]};
  for (const changed of [fixture(65,second,{career:'B'}),fixture(65,{...second,date:'2027-01-05'}),
    fixture(65,{...second,home:'City B'}),fixture(65,{...second,away:'Town'}),null]) {
    engine.reset(); none(stamina(64,61)); none(tick(changed));
  }
  none(stamina(66,61));
  none(tick(fixture(67,second),{cond:{...cond.cond,n:65}}));
  none(tick(fixture(68,second),{})); none(stamina(69,56));
});
test('yellow counts use only observed match team totals and cross upward once', () => {
  none(cards(63,3)); const out=cards(64,4);
  assert.equal(out[0].where,'toast'); assert.match(out[0].text,/이번 경기.*4장/);
  none(cards(65,4)); none(cards(66,5));
  engine.reset(); none(cards(63,3));
  none(cards(64,null,{hMen:[player(80,{yellow:true})],aStats:{YellowCards:4}})); none(cards(65,4));
  engine.reset(); none(cards(63,3)); none(cards(64,4,{replay:'True'})); none(cards(65,5));
});
test('away side selects our players and cards, opposing xG, all separate destinations', () => {
  for(let i=0;i<=10;i++) {
    const d = fixture(55+i,{home:'City',away:club,mineHome:false,
      hStats:{ExpectedGoals:i===10?0.86:0.36,YellowCards:0},aStats:{YellowCards:i===10?4:3},
      hMen:[player(98)],aMen:[player(i===10?58:60)]});
    const result=tick(d,all);
    if (i<10) none(result);
    else {
      assert.deepEqual(result.map(e=>e.kind),['cond','yellow','xg']);
      assert.deepEqual(result.map(e=>e.where),['caption','toast','toast']);
      assert.deepEqual(result.map(e=>e.value),[58,4,0.50]);
    }
  }
});
test('ten-minute xG ring handles repeated minutes, boundary, cooldown and rearming', () => {
  for(let min=50;min<=60;min++) none(pressure(min,min===60?0.85:0.36));
  assert.equal(pressure(60,0.86)[0].value,0.50);
  for(let min=60;min<70;min++) none(pressure(min,0.86));
  none(pressure(70,0.86)); assert.equal(pressure(71,1.36).length,1);
});
test('xG never bridges missing values, time gaps, halves, replay or corrections', () => {
  for(const gap of ['missing','skipped','period','replay','drop']) {
    engine.reset();
    for(let i=0;i<=10;i++) {
      if (gap==='skipped' && i===5) continue;
      const x = i===10 ? 1.2 : i===5 && gap==='missing' ? null : i===5 && gap==='drop' ? 0.1 : 0.4;
      none(pressure(51+i,x, {period:gap==='period' && i<5?'FirstHalf':'SecondHalf',
        replay:gap==='replay' && i===5?'True':'False'}));
    }
  }
});
console.log('PASS', n, 'alert groups');
