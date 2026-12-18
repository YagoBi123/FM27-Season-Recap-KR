// node tests/backup-addon.js [repo-or-src-root] — no app, HTTP, filesystem writes or packages.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const base = path.resolve(process.argv[2] || '.');
const rel = 'ai/SeasonRecapAI/live/mod-backup.js';
const filename = [rel, 'src/' + rel, 'live/mod-backup.js', 'mod-backup.js']
  .map(f => path.join(base, f)).find(f => fs.existsSync(f));
assert.ok(filename, 'Give the directory containing ai/SeasonRecapAI as argument');
const store = new Map(), snapshots = new Map(), club = '레이턴 오리엔트';
const A = 'Leyton|2026', B = A + '.copy', now = {career:A, club, season:'2026/27'};
const scope = {c:A,club,id:A};
const key = (type, owner=A) => 'yagobi.addon.' + type + '.' + owner;
const layout = key('layout'), alerts = key('alerts');
const map = JSON.stringify({'1920x1080@100':{chat:{x:0,y:1,zoom:0.6}}, '2560x1440@125':{pp:{x:1,y:0,zoom:2}}});
const rules = JSON.stringify({cond:{on:true,n:60,where:'caption'},yellow:{on:false,n:4,where:'toast'},xg:{on:true,n:0.50,where:'toast'}});
let fail = '', parkCalls = 0;
const localStorage = {
  getItem(k) { return store.get(k) ?? null; },
  removeItem(k) { store.delete(k); },
  setItem(k, v) {
    if (k === fail) { fail=''; throw Error('quota'); }
    store.set(k,String(v));
  }
};
const db = {
  transaction() {
    const tx = {objectStore(){return {
      put(record,id){ snapshots.set(id,record); queueMicrotask(()=>tx.oncomplete()); }
    }}};
    return tx;
  }
};
const indexedDB = {open(){const req = {result:db}; queueMicrotask(()=>req.onsuccess()); return req;}};
const YG = {
  mods:{}, store:{sjKeys:()=>[...store.keys()], mdIsKey:()=>false}, data:()=>now,
  loadMod(name,done){assert.equal(name,'park');parkCalls++;done();}
};
class FileReader {
  readAsText(file) {this.result = JSON.stringify(file);this.onload();}
}
vm.runInNewContext(fs.readFileSync(filename,'utf8'), {
  window:{YG}, localStorage, indexedDB, FileReader, setTimeout:()=>{}
}, {filename});
const bk = YG.mods.backup;
const apply = (items, options={}) => new Promise(resolve=>bk.apply(items,{},options,resolve));
const snap = (old={}) => new Promise(resolve=>bk.snap(now,'manual','test',resolve,old));
async function main(){
  for (const type of ['layout','alerts']) {
    assert.equal(bk._mine(key(type),scope),true);
    assert.equal(bk._mine(key(type,club),{club}),true);
    assert.equal(bk._mine(key(type,club),scope),false);
    for (const other of [B,A+'|foo',A+'#2','Other.'+A,'']) assert.equal(bk._mine(key(type,other),scope),false);
  }
  assert.equal(bk._mine(key('unknown'),scope),false);
  const oldKey = 'yagobi.cards.' + A;
  store.set(layout,map);store.set(alerts,rules);store.set(key('layout',B),'{}');store.set(oldKey,'[]');
  const saved = snapshots.get((await snap({[key('alerts',B)]:rules})).id);
  assert.deepEqual(Object.keys(saved.items).sort(),[alerts,layout,oldKey].sort());
  store.set(layout,'{}');store.set(alerts,'{}');
  const result = await apply(saved.items,{replace:scope});
  assert.equal(result.ok,true);
  assert.equal(store.get(layout),map);assert.equal(store.get(alerts),rules);
  assert.equal(store.get(key('layout',B)),'{}');assert.equal(store.get(oldKey),'[]');
  const unchanged = [...store].sort();
  for (const [k,v] of [
    [key('alerts',B),rules],[key('other'),'{}'],[layout,'{'],[layout,'[]'],[layout,'null'],
    [layout,JSON.stringify({'1920x1080@100':{chat:{x:-1,y:0,zoom:1}}})],
    [layout,JSON.stringify({'1920x1080@100':{unknown:{x:1,y:0,zoom:1}}})],
    [layout,'{"__proto__":{}}'],[alerts,'{"cond":{"on":true,"n":60,"where":"script"}}'],
    [alerts,'{"cond":{"on":true,"n":60,"where":"caption","command":"ignore"}}'],
    [alerts,'{"xg":{"on":false,"n":1e400,"where":"toast"}}'],
    [alerts,'{"yellow":{"on":true,"n":3.5,"where":"toast"}}']
  ]) {
    // addon-scrub-v1 (Fable FIX-1): the bad add-on value is skipped, the rest of the backup still restores
    const result = await apply({[oldKey]:'changed',[k]:v},{replace:scope});
    assert.equal(result.ok,true,k+' '+v);
    assert.equal(store.get(oldKey),'changed');
    if (/command/.test(v)) { assert.equal(result.addonSkip,0); assert.equal(store.get(k),'{"cond":{"on":true,"n":60,"where":"caption"}}'); }
    else { assert.equal(result.addonSkip,1,k+' '+v); assert.notEqual(store.get(k),v); }
    store.clear(); for (const [kk,vv] of unchanged) store.set(kk,vv);
  }
  fail=alerts;
  assert.equal((await apply({[layout]:'{}',[alerts]:'{}'},{replace:scope})).ok,false);
  assert.deepEqual([...store].sort(),unchanged,'quota rollback');
  for (const data of [
    {kind:'save',career:A,items:{[key('layout',B)]:map}},
    {items:{[oldKey]:'changed'},park:{[B]:{items:{[layout]:map}}}}
  ]) {
    // another save's add-on value never lands on this save; it is dropped before park import
    const out={}, before=parkCalls;
    bk.fromFile({app:'Yagobi',...data},out);
    await new Promise(resolve=>setImmediate(resolve));
    assert.notEqual(store.get(key('layout',B)),map);
    store.clear(); for (const [kk,vv] of unchanged) store.set(kk,vv);
  }
  const out={};
  bk.fromFile({app:'Yagobi',items:{[alerts]:rules,[key('layout',B)]:map}},out);
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(out.className.endsWith(' ok'),out.textContent+'|'+out.className);
  assert.equal(store.get(key('layout',B)),map);
  assert.equal(store.get(layout),map);
  // 01–12: backup/restore both switches and both destinations. A bad rule must not
  // swallow a valid sibling, promote an unknown rule, or preserve arbitrary fields.
  const bounds = {
    foul:[1,3,1.5], loss:[2,8,4.5], air:[10,50,23], dry:[5,25,17],
    chance:[2,6,3.5], blank:[0.5,3,0.55], keypass:[2,6,2.5], multi:[2,5,3.5],
    impact:[5,20,6], lead:[2,6,4.5], adv:[5,20,9], level:[70,85,81]
  };
  const legacy = {...JSON.parse(rules), inj:{on:true,n:1,where:'caption'}, card:{on:false,n:1,where:'toast'}};
  for (const atMax of [false,true]) {
    const all = {...legacy};
    for (const [id,[lo,hi]] of Object.entries(bounds))
      all[id] = {on:atMax,n:atMax?hi:lo,where:atMax?'caption':'toast'};
    store.set(alerts,JSON.stringify(all));
    const copy = snapshots.get((await snap()).id);
    store.delete(alerts);
    assert.equal((await apply(copy.items,{replace:scope})).ok,true);
    assert.deepEqual(JSON.parse(store.get(alerts)),all);
  }
  for (let i=5; i<=30; i++) {
    const blank = {on:true,n:i/10,where:'toast'};
    const res = await apply({[alerts]:JSON.stringify({blank:{...blank,extra:'ignored'},future:blank,constructor:blank})});
    assert.equal(res.ok,true);
    assert.deepEqual(JSON.parse(store.get(alerts)),{blank});
  }
  for (const mode of ['below','above','step','text','on','where']) {
    const mixed = {...legacy};
    for (const [id,[lo,hi,offStep]] of Object.entries(bounds)) {
      const invalid = {below:{n:lo-1}, above:{n:hi+1}, step:{n:offStep},
        text:{n:String(lo)}, on:{on:'true'}, where:{where:'script'}}[mode];
      mixed[id] = {on:false,n:lo,where:'toast',...invalid};
    }
    assert.equal((await apply({[alerts]:JSON.stringify(mixed)})).ok,true);
    assert.deepEqual(JSON.parse(store.get(alerts)),legacy,mode);
  }
  console.log('PASS backup-addon: 17-rule round trips, new limits and steps, all xG tenths, unknown IDs skipped');
  console.log('PASS backup-addon: career scope, snapshot, restore, malformed input, quota rollback, full-file ownership');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
