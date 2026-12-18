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
    const result = await apply({[oldKey]:'changed',[k]:v},{replace:scope});
    assert.equal(result.why,'addon');
    assert.deepEqual([...store].sort(),unchanged);
  }
  fail=alerts;
  assert.equal((await apply({[layout]:'{}',[alerts]:'{}'},{replace:scope})).ok,false);
  assert.deepEqual([...store].sort(),unchanged,'quota rollback');
  for (const data of [
    {kind:'save',career:A,items:{[key('layout',B)]:map}},
    {items:{[oldKey]:'changed'},park:{[B]:{items:{[layout]:map}}}}
  ]) {
    const out={};
    bk.fromFile({app:'Yagobi',...data},out);
    assert.ok(out.className.endsWith(' bad'));
    assert.equal(parkCalls,0,'invalid file must fail before park import');
    assert.deepEqual([...store].sort(),unchanged);
  }
  const out={};
  bk.fromFile({app:'Yagobi',items:{[alerts]:rules,[key('layout',B)]:map}},out);
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(out.className.endsWith(' ok'));
  assert.equal(store.get(key('layout',B)),map);
  assert.equal(store.get(layout),map);
  console.log('PASS backup-addon: career scope, snapshot, restore, malformed input, quota rollback, full-file ownership');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
