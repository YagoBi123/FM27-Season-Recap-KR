// node dev/checks/cases/addon1/alerts-injcard.js [root] [edition live dir] — addon-inj-card-v1 (jacob 12-18 '부상, 체력, 카드')
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const base = path.resolve(process.argv[2] || '.'), live = process.argv[3] || 'ai/SeasonRecapAI/live';
const src = fs.readFileSync(path.join(base, live, 'mod-addonalerts.js'), 'utf8');
const ctx = vm.createContext({window:{YG:{mods:{}}}}); vm.runInContext(src, ctx);
const E = ctx.window.YG.mods.addonalerts, club = 'Leyton Orient';
const cfg = {inj:{on:true,n:1,where:'caption'}, card:{on:true,n:1,where:'toast'}};
const h = {mcIncRaw: t => t === '9' ? 'inj' : ''};
const snap = (min, men, inc, f = {}) => ({club, career:'A', liveMatch:{match:{home:club, away:'City', mineHome:true, live:true, done:false,
  date:'2026-12-18', time:String(min), period:'SecondHalf', replay:'False', hMen:men, hInc:inc, ...f}}});
const men = (y, r) => [{name:'J. Smith', no:8, yellow:y, red:r}, {name:'Kim', no:4}];
const tick = (...a) => JSON.parse(JSON.stringify(E.tick(...a)));
// seed: a card and an injury already there before the rule saw the match are not reported
assert.deepEqual(tick(snap(60, men(true,false), [{type:'9', p:'Kim', time:'55'}]), cfg, h), []);
assert.deepEqual(tick(snap(61, men(true,false), [{type:'9', p:'Kim', time:'55'}]), cfg, h), []);
// new injury (by learned raw kind) and new red
let ev = tick(snap(62, men(true,true), [{type:'9', p:'Kim', time:'55'}, {type:'injury', p:'J. Smith', time:'62'}]), cfg, h);
assert.equal(ev.length, 2);
assert.equal(ev[0].kind, 'inj'); assert.equal(ev[0].where, 'caption'); assert.match(ev[0].text, /부상: J\. Smith/);
assert.equal(ev[1].kind, 'card'); assert.match(ev[1].text, /퇴장: 8번 J\. Smith/);
// replay holds keep the memory: nothing new during and no repeat after
assert.deepEqual(tick(snap(63, men(true,true), [], {replay:'True'}), cfg, h), []);
assert.deepEqual(tick(snap(64, men(true,true), [{type:'9', p:'Kim', time:'55'}, {type:'injury', p:'J. Smith', time:'62'}]), cfg, h), []);
// yellow for another player says one more means off
ev = tick(snap(65, [{name:'J. Smith', no:8, yellow:true, red:true}, {name:'Kim', no:4, yellow:true}], [], {}), cfg, h);
assert.equal(ev.length, 1); assert.match(ev[0].text, /경고: 4번 Kim · 한 장 더면 퇴장/);
// rule off = nothing, and the state is dropped
assert.deepEqual(tick(snap(66, men(false,false), []), {card:{on:false,n:1,where:'toast'}, inj:{on:false,n:1,where:'toast'}}, h), []);
// cond caption now carries the name (Fable S-2)
E.reset();
const c = {cond:{on:true,n:60,where:'caption'}};
tick(snap(70, [{name:'J. Smith', no:8, cond:61}], []), c, h);
ev = tick(snap(71, [{name:'J. Smith', no:8, cond:58}], []), c, h);
assert.match(ev[0].text, /^8번 J\. Smith 체력 58%/);
// cond-once-v1 (PC kit8): a half-time recovery 58 → 61 → 59 is not a second alert for the same man
tick(snap(72, [{name:'J. Smith', no:8, cond:61}], []), c, h);
assert.deepEqual(tick(snap(73, [{name:'J. Smith', no:8, cond:59}], []), c, h), []);
// card-min-v1 (PC kit8: 5′ vs FM 7′): the minute FM wrote for the card wins over the clock
E.reset();
const hc = {mcIncRaw: t => t === '38' ? 'yellow' : ''}, cc = {card:{on:true,n:1,where:'toast'}};
tick(snap(8, men(false,false), []), cc, hc);
ev = tick(snap(9, men(true,false), [{type:'38', p:'J. Smith', time:'7'}]), cc, hc);
assert.equal(ev.length, 1); assert.equal(ev[0].minute, 7);
E.reset(); tick(snap(8, men(false,false), []), cc, hc);
assert.equal(tick(snap(9, men(true,false), []), cc, hc)[0].minute, 9, 'no record yet → clock minute');
console.log('PASS addon inj/card: seed, injury by kind, red, replay hold, yellow wording, off, named stamina, once per man, FM card minute');
