// node dev/checks/cases/addon1/alerts-extra.js [root] [edition live dir]
// Isolated published snapshots. No DOM, polling, host, player database or native process.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const filename = path.resolve(process.argv[2] || '.', process.argv[3] || 'ai/SeasonRecapAI/live', 'mod-addonalerts.js');
let now = 1797600000000;
const ctx = vm.createContext({window:{YG:{mods:{}}}, Date:class extends Date { static now() { return now; } }});
vm.runInContext(fs.readFileSync(filename, 'utf8'), ctx, {filename});
const E = ctx.window.YG.mods.addonalerts;
const club = 'Leyton Orient';
const man = (no, more={}) => ({no, name:'P' + no, yellow:false, red:false, ...more});
const inc = (type,no,m) => ({type, p:'P' + no, time:String(m)});
const helpers = {mcMinute:m=>Number(m.time), mcIncRaw:t=>t, mnMineHome:(d,m)=>m.mineHome,
  mcMarkCopy:men=>men.map(p=>({...p}))};
const row = (minute, fields={}) => ({
  home:club, away:'City', mineHome:true, date:'2026-12-18', time:String(minute), period:'SecondHalf',
  live:true, done:false, replay:'False', playing:true, hs:0, as:0, hInc:[], aInc:[],
  hMen:[man(4),man(6),man(8)], aMen:[man(9),man(10),man(11)], ...fields
});
const range = (a,b,f) => Array.from({length:b-a+1}, (_,i)=>row(a+i,f(a+i)));
const rule = (id,n,where='toast',on=true) => ({[id]:{n,where,on}});
function read(m, cfg) {
  // Space repeated frames beyond the delivery cooldown to test rule-level suppression itself.
  now += 9000;
  const d = {club, career:'A', liveMatch:{match:m}}, before = JSON.stringify([d,cfg]);
  const out = E.tick(d, cfg, helpers);
  assert.equal(JSON.stringify([d,cfg]),before,'input snapshot/settings are read-only');
  return JSON.parse(JSON.stringify(out));
}
function trace(sequence,cfg, repeats=1) {
  E.reset();
  const out = [];
  for (const frame of sequence)
    for (let i=0; i<repeats; i++) out.push(...read(frame,cfg));
  return out;
}
let tested = 0, edges = 0;
function check(id, n, minute, sequence, pattern, value) {
  // Two matching reads allow a multi-substitution batch or a statistic to settle.
  const cfg = rule(id,n), events = trace(sequence,cfg,2);
  assert.deepEqual(events.map(e=>[e.kind,e.minute,e.where]), [[id,minute,'toast']],id+' crossing');
  assert.match(events[0].text,pattern,id+' facts');
  assert.doesNotMatch(events[0].text,/[\r\n]/,id+' single line');
  if (value != null) assert.equal(events[0].value,value,id+' observed value');
  // Replay the entire sequence with six extra reads of each frame and the other destination.
  const flooded = trace(sequence,rule(id,n,'caption'),8);
  assert.deepEqual(flooded.map(e=>[e.kind,e.minute,e.where]), [[id,minute,'caption']],id+' flood');
  assert.deepEqual(trace(sequence,rule(id,n,'caption',false),2),[],id+' off');
  console.log('ok',++tested,id,'crossing / repeat suppression / both destinations / off');
}
function expect(label,id,n,sequence,minutes=[]) {
  const events = trace(sequence,rule(id,n),2);
  assert.deepEqual(events.map(e=>e.minute),minutes,label);
  console.log('edge',++edges,label);
}

const foul = (min,yellow,fouls,extra={}) => row(min,{
  hMen:[man(6,{yellow,fouls,...extra}),man(8)], hInc:yellow?[inc('yellow',6,54)]:[]
});
const booked = [foul(53,false,0),foul(54,true,1),foul(54,true,2),foul(55,true,2)];
check('foul',1,56,[...booked,foul(56,true,3),foul(57,true,4)],/6번.*파울/,1);
const loss = (min,lost) => ({hMen:[man(8,{lost}),man(6)]});
check('loss',4,60,range(50,63,m=>loss(m,6+Math.floor((m-50)*4/10))),/8번.*4회/,4);
const air = (min,aerial,aerialOk) => row(min,{hMen:[man(4,{aerial,aerialOk}),man(8)]});
check('air',20,55,[air(53,3,1),air(54,4,1),air(55,5,1),air(56,6,1),air(57,7,1)],/4번.*공중볼/);
const dry = shots => ({hStats:{TotalShots:shots}});
check('dry',15,67,range(50,72,m=>dry(m<52?3:4)),/15분/);
const chance = count => ({hStats:{ChancesCreated:count}});
check('chance',3,60,range(50,64,m=>chance(4+(m>=54)+(m>=58)+(m>=60)+(m>=62))),/3회/,3);
const blank = (m,xg,hs=0) => row(m,{hs,as:1,hStats:{ExpectedGoals:xg}});
check('blank',1,61,[blank(60,.96),blank(61,1.04),blank(62,1.15),blank(63,.95),blank(64,1.05)],/1\.04/);
const key = (m,count,extra={}) => row(m,{aMen:[man(10,{keyPasses:count,...extra}),man(11)]});
check('keypass',3,61,[key(60,2),key(61,4),key(62,5)],/10번.*4회/,4);

const subs = (min,n,shots=0) => {
  const incoming = [14,19,23].slice(0,n), replaced = [9,10,11];
  return row(min,{
    aMen:[man(3), ...replaced.map((no,i)=>man(no,i<n?{off:65}:{})),
      ...incoming.map(no=>man(no,{on:65,onTarget:no===19?shots:0}))],
    aInc:incoming.map(no=>inc('sub',no,65))
  });
};
const batch = [subs(64,0),subs(65,1),subs(65,2),subs(65,2),subs(65,3),subs(66,3)];
check('multi',2,65,batch,/2명/,2);
const debut = [subs(64,0),subs(65,2),subs(66,2),subs(67,2),subs(68,2)];
check('impact',10,69,[...debut,subs(69,2,1),subs(70,2,2)],/19번.*유효/);
const lead = (m,shots,hs=2) => ({hs,as:1,aStats:{TotalShots:shots}});
check('lead',3,77,range(72,80,m=>lead(m,5+(m>=74)+(m>=76)+(m>=77)+(m>=78))),/3회/,3);

const field = Array.from({length:11},(_,i)=>i+1);
const advantage = (m,hs=1,bench=false) => {
  const sent = m>=57;
  return {hs,as:0,hMen:field.map(no=>man(no)),aMen:field.map(no=>man(20+no,{red:!bench&&sent&&no===5})),
    hStats:{RedCards:0}, aStats:{RedCards:sent?1:0}, aInc:sent?[inc('red',bench?33:25,57)]:[]};
};
check('adv',10,67,range(56,71,m=>advantage(m)),/10분.*무득점/);
const draw = (m,hs=1) => ({hs,as:1,hStats:{TotalShots:5+(m>=78)},
  aStats:{TotalShots:3+(m>=72)+(m>=74)+(m>=76)+(m>=80)}});
check('level',80,80,range(70,83,m=>draw(m)),/동점.*1회.*4회/);

expect('01 avoid the booking foul, use final total of that minute','foul',2,
  [...booked,foul(56,true,3),foul(57,true,4),foul(58,true,5)],[57]);
expect('01 dismissal excludes the player','foul',1,[...booked,foul(56,true,3,{red:true})]);
expect('02 missing value breaks the ten-minute series','loss',4,
  range(50,60,m=>loss(m,m===55?null:m===60?7:1)));
expect('02 only two genuine bursts per player','loss',4,
  range(50,86,m=>loss(m,4*((m>=60)+(m>=71)+(m>=82)))),[60,71]);
expect('03 reject inconsistent totals','air',20,[air(54,4,1),air(55,5,6)]);
expect('04 wait for another shot to start a fresh drought','dry',5,
  range(50,65,m=>dry(m<58?1:2)),[55,63]);
expect('04 a replay interrupts the observation window','dry',5,
  range(50,56,m=>({...dry(3),replay:m===53})));
expect('05 respect the 15 minute cooldown','chance',3,
  range(50,74,m=>chance(3*((m>=60)+(m>=71)))),[60]);
expect('06 a goal beats crossing xG','blank',1,[blank(60,.98),blank(61,1.03,1)]);
expect('06 no history on enable','blank',1,[blank(60,1.03),blank(61,1.18)]);
expect('07 already subbed off','keypass',3,[key(60,2),key(61,3,{off:61})]);
expect('07 player selection follows away team','keypass',3,
  [key(60,2),key(61,3)].map(m=>({...m,home:'City',away:club,mineHome:false,hMen:m.aMen,aMen:m.hMen})),[61]);
expect('08 two identical entries still describe one arrival','multi',2,
  [subs(64,0),...Array(3).fill({...subs(65,1),aInc:[inc('sub',14,65),inc('sub',14,65)]})]);
expect('09 no first shot after the allowed interval','impact',5,
  [...debut,subs(69,2),subs(70,2),subs(71,2,1)]);
expect('10 the full window must be a one-goal lead','lead',3,
  range(72,77,m=>lead(m,m-70,m===74?3:2)));
expect('11 ignore dismissals off the pitch','adv',10,range(56,69,m=>advantage(m,1,true)));
expect('11 scoring ends this advantage alert','adv',10,range(56,69,m=>advantage(m,m>=62?2:1)));
expect('12 do not catch up on a missed target minute','level',80,
  range(70,82,m=>draw(m)).filter(m=>m.time!=='80'));
expect('12 drawing later does not qualify','level',80,range(70,83,m=>draw(m,m<=80?0:1)));
// LiveMatch.Detail publishes scores as strings even when match statistics are numbers.
const scoreStrings=rows=>rows.map(m=>({...m,hs:String(m.hs),as:String(m.as)}));
expect('06 string score','blank',1,scoreStrings([blank(60,.96),blank(61,1.04)]),[61]);
expect('06 missing score never becomes zero','blank',1,
  [blank(60,.96),blank(61,1.04,''),blank(62,1.06,0)]);
expect('10 string scores','lead',3,scoreStrings(range(72,78,m=>lead(m,5+(m>=74)+(m>=76)+(m>=77)))),[77]);
expect('11 string scores','adv',10,scoreStrings(range(56,70,m=>advantage(m))),[67]);
expect('12 string scores','level',80,scoreStrings(range(70,82,m=>draw(m))),[80]);
expect('12 no extra time','level',80,range(70,82,m=>({...draw(m),period:'ExtraTimeSecondHalf'})));
expect('08 no historical batch when enabled mid-minute','multi',2,[subs(65,2),subs(65,2),subs(66,2)]);
expect('09 recorded before rule enabled','impact',10,[subs(65,2),subs(66,2,1)]);
expect('01 never include stale rows','foul',1,[...booked,{...foul(56,true,3),_menOld:'55'},foul(57,true,4)]);
expect('03 alternate existing pair','air',20,[4,5,6].map(n=>row(n+50,
  {hMen:[man(4,{x:{AerialDuelsAttempted:n,AerialDuelsCompleted:1}})]})),[55]);
assert.deepEqual(trace([air(54,4,1),air(55,5,1),air(55,5,2),air(56,5,2)],rule('air',20)),[],
  '03 late update to aerial wins must cancel an unconfirmed crossing');
console.log('edge',++edges,'03 staggered statistics');
assert.equal(tested,12);
console.log('PASS',tested,'new conditions +',tested,'flood cases +',edges,'boundary cases');
