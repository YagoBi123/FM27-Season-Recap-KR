// node dev/checks/cases/r2_fix05_test.cjs [live dir]  (no browser)
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const src = fs.readFileSync(path.join(process.argv[2] || 'ai/SeasonRecapAI/live', 'app.js'), 'utf8');
const start = src.indexOf('  function recordKind('), end = src.indexOf('  function makeRecords()', start);
assert(start > 0 && end > start);
const key = 'yagobi.fanclub.mock', other = 'yagobi.cards.mock';
const saved = new Map(), sent = [], wait = [];
class Bus {
  postMessage(x) {
    const reply = () => {
      const row = saved.get(x.k) || {s:null,v:undefined};
      const r = {n:x.n,to:x.from};
      if (x.op === 'set') {
        sent.push([x.k,x.s.text,x.s.version]);
        if (x.s.version !== row.v) r.err = 'stale revision';
        else { row.s = x.s.text; row.v = (row.v || 0)+1; saved.set(x.k,row); }
      }
      this.onmessage({data:{...row,...r}});
    };
    if (x.op === 'get') queueMicrotask(reply); else wait.push(reply);
  }
}
const c = Function('BroadcastChannel','location','state','localStorage','sjLog',
  'var isHelper=true;'+src.slice(start,end)+';return recordClient()')(Bus,{search:'?overlay=1'},{},{getItem:()=>null},()=>{});
const turn = () => new Promise(resolve=>setImmediate(resolve));
const ack = async () => { await turn(); assert(wait.length); wait.shift()(); await turn(); };
const snap = n => JSON.stringify({wallet:n});
(async () => {
  assert.equal(c.write(key,snap(100)),false); // no revision from the main window yet
  await c.read(key); await c.read(other);
  assert(c.write(key,snap(100))); await turn();
  assert(c.write(key,snap(120)));                    // +20 once
  assert.equal(c.get(key),snap(120));
  assert(c.write(key,snap(110)));                    // spend 10 once
  assert(c.write(other,'A')); assert(c.write(other,'B'));
  const first = c.flush();
  for(let i=0;i<4;i++) await ack();
  await first;
  assert.deepEqual(sent,[[key,snap(100),undefined],[key,snap(110),1],[other,'A',undefined],[other,'B',1]]);
  assert.equal(saved.get(key).s,snap(110));
  assert(c.write(key,snap(130))); assert(c.write(key,snap(110))); // undo back to original
  await ack(); await ack(); await c.flush();
  assert.equal(saved.get(key).s,snap(110));
  assert(c.write(key,snap(115))); assert(c.write(key,snap(125)));
  await ack();
  saved.set(key,{s:snap(135),v:20}); // main adds 20 after the first acknowledgement
  await ack(); await assert.rejects(c.flush(),/stale revision/);
  assert.equal(await c.read(key),snap(135));
  assert(c.write(key,snap(135))); await c.flush();
  assert.equal(saved.get(key).s,snap(135)); assert.equal(wait.length,0);
  console.log('PASS last snapshot, independent keys, revision chain, coins, undo, conflict, reread');
})().catch(e=>{console.error(e);process.exitCode=1});
