// Round 9, join storage. Two chat engines and a button row share only fake storage and time.
// node dev/checks/cases/r9_join.cjs <edition/live>
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const text = name => fs.readFileSync(path.resolve(process.argv[2], 'mod-' + name + '.js'), 'utf8');
const modules = Object.fromEntries(['fcjoin', 'chatsay', 'park'].map(n => [n, text(n)]));
const db = new Map(), career = 'Room|2027-06-01', key = 'yagobi.fcjoin.' + career, rowKey = 'yagobi.fcjoin';
const storage = { getItem: k => db.get(k) ?? null, setItem: (k, v) => db.set(k, String(v)) };
const read = k => JSON.parse(storage.getItem(k)), write = (k, v) => { storage.setItem(k, JSON.stringify(v)); return true; };
const saved = () => read(key);
const data = { season: '2027/28', recent: Array.from({length: 5}, (_, i) => ({opp:'은빛구단', gf:i, ga:1})) };
let clock = 1800000000000, random = 0.01, fixture = 0, goals = 0, C, nick = 0;
const A = { sys(){}, me(){}, say(){}, ask(){return true;}, pick(){return {nick:'팬'+ ++nick};} };
const shout = { ...A, me(){ goals++; } };
const tick = J => J.tick(C, A, slot => C.prev.fanGoals[slot]?.cut ? null : shout);
function tab(module='fcjoin', extra={}) {
  const YG = { state:{data}, mods:{}, store:{}, records:{get:storage.getItem, owns:()=>false}, saveJson:write };
  const window = {YG, ...extra.window};
  const MathCopy = Object.create(Math);
  MathCopy.random = () => random;
  vm.runInNewContext(modules[module], { localStorage:storage, Date:{now:()=>clock}, Math:MathCopy, ...extra, window });
  return YG;
}
function room(min=30) {
  clock += 30000;
  C = { id: (++fixture)+'|은빛구단|새벽구단', ctx:{fk:'yagobi.fanclub.'+career},
    snap:{scoreOK:true,us:0,ts:0,min}, seen:{half:min===45}, prev:{fanGoals:{}} };
}
function score(J) {
  const n = ++C.snap.us;
  C.prev.fanGoals['us'+n] = {row:1, rid:'us'+n+':'+clock};
  tick(J);
  assert.equal(J.busy(C),'mash');
  assert.equal(read(rowKey).until,clock+9500);
  return read(rowKey).until;
}
function push(k) { write('yagobi.ovplay', {k,at:clock}); }
const first = tab().fcJoin, next = tab().fcJoin;
write(key, {sea:data.season, best:8, qw:2, ql:1, used:[], pal:{n:'별',m:'처음'}});
room(); tick(first); tick(next);
const burst = score(first);
assert(first.act(C,'j:mash:14:'+burst,A));
assert.equal(saved().best,14); // closing now, before the timeout, must preserve it
assert(next.act(C,'j:mash:17:'+burst,A));
assert(first.act(C,'j:mash:6:'+burst,A));
assert.equal(saved().best,17);
clock += 9501; tick(next); tick(first);
assert.equal(goals,1); assert.equal(saved().best,17);
clock += 2000;
const second = score(next);
assert(next.act(C,'j:mash:41:'+second,A));
clock += 9501; tick(first);
assert.equal(saved().best,41); assert.equal(goals,2);
C.prev.fanGoals.us2.cut = 1; C.snap.us = 1; C.prev.varRev = 1;
next.cancel(C,2); tick(first);
assert.equal(saved().best,17); // late VAR leaves the smaller valid record
clock += 500; const fresh = score(first);
assert.equal(next.act(C,'j:mash:90:'+second,A),false);
assert(next.act(C,'j:mash:56:'+fresh,A));
C.prev.fanGoals.us2.cut = 1; C.snap.us = 1; C.prev.varRev++;
tick(first); assert.equal(saved().best,17); assert.equal(first.busy(C),'');
C.prev.fanGoals.us1.cut = 1; C.snap.us = 0; C.prev.varRev++;
first.cancel(C,1); assert.equal(saved().best,8);
assert.equal(saved().pal.n,'별');
room(); tick(first);
const late = score(first);
push('j:mash:23:'+late); C.over = true;
const final = tab().fcJoin;
tick(final); tick(first);
assert.equal(saved().best,23); assert.equal(read(rowKey).off,1);
assert.equal(saved().room.cur,null);
assert.equal(final.act(C,'j:mash:65:'+late,A),false);
room(); tick(first);
const penalty = score(first);
assert(first.act(C,'j:mash:33:'+penalty,A)); C.so = true; tick(next);
assert.equal(saved().best,33);

// A dip alone is not a cancellation. A later confirmed cut or lower final score is.
room(); tick(first);
const dip = score(first);
assert(first.act(C,'j:mash:45:'+dip,A));
C.snap.us = 0; C.prev.fanGoals.us1.dip = 1; tick(first);
assert.equal(saved().best,45);
C.snap.us = 1; tick(first); assert.equal(first.busy(C),'');
C.snap.us = 0; C.over = true; tick(next); assert.equal(saved().best,33);
data.season=''; assert.equal(tab().fcJoin._store(C).best,33); data.season='2027/28';

// A real button burst: one immediate batch, one held back, then pagehide.
room(); tick(first); score(first);
let hide, pending, sent = 0;
const overlay = tab('chatsay', {
  window:{addEventListener:(k,f,capture)=>{if(k==='pagehide') {assert.equal(capture,true); hide=f;}}},
  setTimeout:(f,ms)=>{assert.equal(ms,360); pending=f; return 1;},
  clearTimeout:()=>{}
});
overlay.mods.fanchat={_play:k=>{sent++; first.act(C,k,A);}};
const view = overlay.mods.chatsay;
function html() { return view._html({at:clock,id:C.id,b:[]},380,clock,read(rowKey)); }
assert.match(html(),/data-ovsay="mash"/);
const button={getAttribute:()=>'mash',classList:{contains:()=>false},firstChild:{}};
for(let i=0;i<39;i++) { view.hit(button); clock+=5; }
assert.equal(sent,1);
hide(); pending(); assert.equal(sent,2); assert.equal(saved().best,39);
C.over = true; tick(first); assert.equal(saved().best,39);

// One question, same answer order, same vote and same deadline across handover.
room(45); tick(first);
const waiting = read(rowKey);
assert.equal(waiting.d.wait,1); assert.equal(waiting.until,clock+600000);
tick(next); assert.deepEqual(read(rowKey).d, waiting.d);
const token = waiting.d.key;
assert(next.act(C,'j:seen:0:'+token,A));
const visible = saved().room.cur;
assert.equal(visible.until,clock+20000);
assert.equal(visible.d.wait,0);
assert.match(html(),new RegExp('j:z:'+visible.right+':'+token));
clock+=1500; tick(first); assert.deepEqual(saved().room.cur,visible);
assert.equal(first.act(C,'j:z:9:'+token,A),false);
const answer = 'j:z:'+visible.right+':'+token;
assert(first.act(C,answer,A));
assert.equal(next.act(C,answer,A),false);
assert.equal(saved().qw,3); assert.equal(saved().ql,1);
assert.equal(read(rowKey).until,clock+8000);
const answered = db.get(key);
clock+=8001; tick(next); tick(first); tick(tab().fcJoin);
assert.equal(first.busy(C),''); assert.equal(saved().qw,3);
assert.equal(saved().used.length,1);
random=0.9; room(45); tick(first);
const q = saved().room.cur;
assert.equal(first.act(C,answer,A),false);
assert(first.act(C,'j:seen',A));
push('j:z:'+((q.right+1)%3)+':'+q.d.key);
clock+=300; tick(tab().fcJoin); tick(next);
assert.equal(saved().qw,3); assert.equal(saved().ql,2);
assert.equal(saved().room.cur.m,'res');
C.over=true; tick(first); assert.equal(saved().ql,2);

// Closing and timing out before the quiz was visible never inspect a missing vote.
room(45); tick(first); assert(first.act(C,'j:x',A)); tick(next);
assert.equal(next.busy(C),'');
room(45); tick(first); clock+=600001; tick(next);
assert.equal(next.busy(C),''); assert.equal(saved().ql,2);
room(45); tick(next); assert(next.act(C,'j:seen',A)); clock+=20001;
assert.equal(next.act(C,'j:z:1',A),false); tick(first);
assert.equal(saved().qw,3); assert.equal(saved().ql,2);

// Same-window restore, a switch between two careers with identical fixtures,
// the season rollover, and the same park split rule as the fan stories.
db.set(key,answered);
assert.equal(first._store(C).ql,1); assert.equal(first._store(C).best,39);
C.ctx.fk='yagobi.fanclub.New'; assert.equal(first._store(C).best,0);
tick(first); assert.equal(saved().ql,1);
C.ctx.fk='yagobi.fanclub.'+career;
data.season='2028/29';
assert.equal(first._store(C).best,0); assert.equal(first._store(C).qw,0);
assert.equal(first._store(C).ql,0); assert.equal(first._store(C).room,undefined);
const story='yagobi.fcstory.'+career, matches='yagobi.matches.'+career;
const parts=tab('park').mods.park.split({[key]:answered,[story]:'{}',[matches]:'{}'},{career:'Another'});
assert.equal(parts.desk[key],answered); assert.equal(parts.desk[story],'{}');
assert.equal(parts.park[career].items[matches],'{}');
console.log('r9_join OK: cumulative batches, late VAR, same score again, handover, pagehide, full time, quiz, restore, career, season, park');
