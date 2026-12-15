// Run from src/: node dev/checks/ef7_test.js. No game or network.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const live = process.argv[2] || path.resolve(__dirname, '../../ai/SeasonRecapAI/live');
const read = n => fs.readFileSync(path.resolve(live, n+'.js'), 'utf8');
const part = (s, a, b) => { assert(s.includes(a) && s.indexOf(b,s.indexOf(a)) > s.indexOf(a)); return s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a))); };
const app = read('app'), desk = read('mod-efseg'), tac = read('mod-tactic');
let storage = {}, time = new Date(2026,1,1,14,32,45).getTime(), timer;
const badge = { textContent:'● 실시간', getAttribute:()=>String(time-1000),removeAttribute(){} };
class Clock extends Date { static now() { return time; } }
const env={esc:s=>s,Date:Clock, state:{}, Y:{state:{data:{club:'Test'}}}, FMT:{}, localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},
 document:{querySelectorAll:()=>[badge],querySelector:()=>null},setTimeout:fn=>{timer=fn;return 1;},clearTimeout(){}};
vm.runInNewContext(part(app,'  var efFreshTimer','  function scoutCard')+part(tac,'  function fmtFailed','  // GET what the DLL')+part(desk,'  var segBook','  Y.mods = Y.mods ||'),env);
env.Y.freshTag=env.efStamp;
assert.equal(env.efFresh(time-19999,true),'● 실시간');
assert.equal(env.efFresh(time-20000,true),'○ 14:32 확인');
assert.equal(env.efFresh(time,false),'○ 14:32 확인');
assert.equal(env.efFresh(new Date(time).toISOString(),true),'● 실시간');
for (const bad of [null,NaN,'2027-04-02',0,'?','']) assert.equal(env.efFresh(bad,true),'');
assert.match(env.efStamp(time,true),/class="ef-live" data-ef-now="\d+">실시간<\/span>/);
assert.match(env.efStamp(time-20000,true),/class="ef-stale">14:32 확인<\/span>/);
env.efExpire(true);
assert.equal(badge.className,'ef-stale');assert.equal(badge.textContent,'14:32 확인');
assert.doesNotMatch(env.efStamp(time,true),/실시간/);
env.FMT.j={readAt:new Date(time).toISOString()};env.FMT.owner='|Test|';
assert.equal(env.fmtSeen(null),env.FMT.j);assert.equal(env.FMT.failed,time);
env.Y.state.data.club='Other';assert.equal(env.fmtSeen(null),null);
function sample(i) {
 const stats={TotalShots:i,PassAttempts:i*5,PassCompleted:i*4,Pressures:i*2,ExpectedGoals:i/10};
 return {home:'A',away:'B',hStats:stats,aStats:{...stats,TotalShots:i*2},hMen:[{id:1,name:'Uno',shots:i,passes:i*3,passesOk:i*2,rating:6+i/10,x:{Pressures:i}}]};
}
assert.equal(env.segBook.mode,'all');
const m1=sample(1), m11=sample(11), m21=sample(21); m21.hMen[0].passes=45; m21.hStats.TotalShots=16;
env.select('match','last');
for (const [i,m] of [[1,m1],[11,m11],[21,m21]]) env.segmentDesk('match',i,m,true,[],false);
const cur=env.segmentDesk('match',21,m21,true,[],false); assert.equal(cur.lo,11);assert.equal(cur.hi,21);
assert.equal(cur.stats.hStats.TotalShots,5);assert.match(cur.tiles,/80%/);
const player=cur.chips(m21.hMen[0]);assert.match(player,/7.1 → 8.1/);assert.match(player,/패스 12/);assert.match(player,/압박/);
assert.equal(storage['yagobi.desk.seg'],undefined);
env.select('match','prev');const prev=env.segmentDesk('match',21,m21,true,[],false);
assert.equal(prev.stats.hStats.TotalShots,10);assert.match(prev.chips(m21.hMen[0]),/6.1 → 7.1/);assert.match(prev.chips(m21.hMen[0]),/20\/30/);
assert.equal(m21.hStats.TotalShots,16);assert.equal(env.segBook.rows.length,3);
assert.equal(env.segDelta(0,3),null);assert.equal(env.segDelta(null,3),null);
const no=env.segmentDesk('second',21,m21,true,[],false);assert(!no.stats && !no.chips);assert.equal(env.segBook.mode,'all');
env.select('second','prev');
const cold=env.segmentDesk('second',21,m21,true,[{t:1,hh:0,ah:0,hx:0,ax:0,tv:3},{t:11,hh:2,ah:3,hx:0,ax:0,tv:3}],false);
assert.match(cold.tiles,/슈팅/);assert.doesNotMatch(cold.tiles,/기대 득점/);
for (let i=22;i<80;i++) env.segmentDesk('second',i,sample(i),true,[],false);
assert(env.segBook.rows.length<=23);env.select('second','bad');assert.equal(env.segBook.mode,'all');
console.log('EF-7b/c PASS · exact 20 s, failed re-read, clock, career reset, adjacent windows, rating, shots, passes, pressing, reset, sparse totals, memory bound');
