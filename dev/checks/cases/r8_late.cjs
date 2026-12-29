'use strict';
// node dev/checks/cases/r8_late.cjs <edition/live>
// Isolate the pagehide/IDB race. Only the fictitious records in the two
// closing documents fail their commits, so no timing assumptions are needed.
const assert=require('node:assert/strict'), path=require('node:path');
const {withCase}=require('./r2_mock.cjs');
withCase(path.resolve(process.argv[2]),async({context,url})=>{
  const ctx=await context(), a=await ctx.newPage(), b=await ctx.newPage();
  const A='Round8|2027',B='Round8-B|2027',K='yagobi.fanclub.'+A,KB='yagobi.fanclub.'+B;
  const L='yagobi.late7', blank=url+'/api/version';
  const open=async p=>{await p.goto(url+'/');await p.waitForFunction(()=>window.YG?.records&&YG.state?.data);await p.evaluate(()=>YG.records.flush());};
  const number=(key,p=a)=>p.evaluate(async k=>JSON.parse(await YG.records.read(k,true)||'null')?.n??null,key);
  const failures=[];
  function check(name,actual,expected){
    console.log(name,JSON.stringify(actual));
    if(JSON.stringify(actual)!==JSON.stringify(expected)) failures.push({name,actual,expected});
  }
  // A delivery can be held until after pagehide. Do not let the other tab
  // invalidate an old copy here; the revision still in IDB decides.
  await b.addInitScript(()=>{window.BroadcastChannel=class extends BroadcastChannel{
    set onmessage(f){if(this.name!=='yagobi-records-2')super.onmessage=f;}
  };});
  await open(a);
  await a.evaluate(k=>YG.records.apply({[k]:'{"n":1}'}),K);
  await open(b); assert.equal(await number(K,b),1);
  await a.evaluate(k=>YG.records.apply({[k]:'{"n":2}'}),K);
  assert.equal(await number(K),2);
  async function close(p,items){
    await p.evaluate(items=>{
      const proto=IDBObjectStore.prototype, put=proto.put;
      proto.put=function(value,key){
        if(Array.isArray(key)&&typeof key[1]==='string'&&key[1].includes('Round8')){
          this.transaction.abort();throw Error('simulated close');
        }
        return put.apply(this,arguments);
      };
      for(const [k,n] of items)if(!YG.records.write(k,JSON.stringify({n})))throw Error('write not queued');
      location.assign('/api/version');
    },items);
    await p.waitForURL('**/api/version');
  }
  await close(a,[[K,3]]);
  await close(b,[[K,4],[KB,5]]);
  await open(a);
  check('two closes, second writer stale on A',[await number(K),await number(KB)],[3,5]);
  const d='yagobi.training.'+A,e='yagobi.training.'+B,t='yagobi.matches.'+B;
  const result=await a.evaluate(async({A,L,d,e,t})=>{
    if(!YG.mods.backup)await new Promise((ok,no)=>YG.loadMod('backup',ok,no));
    const backup=YG.mods.backup, save=async (items,opt)=>{
      const res=await new Promise(ok=>backup.apply(items,{},opt,ok));
      if(!res?.ok)throw Error('restore failed '+JSON.stringify(res));
    };
    const old=JSON.stringify([[d,'{"n":6}',null,0],[e,'{"n":7}',null,0],[t,'{"n":9}',null,0]]);
    const external=JSON.stringify([['yagobi.perf.'+A,'{"n":8}',null,0]]);
    localStorage.setItem(L,old); // old format: two careers in one receipt
    const user='yagobi.memo.'+A;
    const file=await backup.exportAll(false);
    await save({[user]:'{}'},{replace:{id:A,c:A}});
    await save({[user]:'{}',[L+'.foreign']:external},{allSaves:true});
    return [L in file.items,localStorage.getItem(L+'.foreign')!==null];
  },{A,L,d,e,t});
  check('no transport of pending writes',result,[false,false]);
  await a.goto(blank);await open(a);
  check('snapshot removal, other career, forbidden match, external write',
    [await number(d),await number(e),await number(t),await number('yagobi.perf.'+A)],[null,7,null,null]);
  // The fourth legacy field was a hash. Restoring the same bytes creates
  // a different revision, so an obsolete receipt must not take precedence.
  await a.evaluate(async ({K,L})=>{
    const r=YG.records;
    await r.apply({[K]:'{"n":10}'});
    let q;await r.saves('readonly',st=>{q=st.get([1,K]);});
    localStorage.setItem(L,JSON.stringify([[K,'{"n":11}','stale',q.result.sig]]));
  },{K,L});
  await a.goto(blank);await open(a);
  check('same bytes in a different revision',await number(K),10);
  // Force a second write after the first IDB put but before its transaction
  // completes. Keep the real pagehide receipt and the first committed revision.
  const handoff=await a.evaluate(async ({K,L})=>{
    const r=YG.records;
    const proto=IDBObjectStore.prototype, put=proto.put;
    let capture, attempted=false;
    proto.put=function(value,key){
      if(key[0]===1 && key[1]===K){
        if(attempted){this.transaction.abort();throw Error('interrupted next write');}
        attempted=true;
        const q=put.apply(this,arguments);
        if(!r.write(K,'{"n":13}'))throw Error('second write not queued');
        dispatchEvent(new PageTransitionEvent('pagehide'));
        const id=Object.keys(localStorage).find(name=>name.startsWith(L+'.') || name===L);
        capture=[id,localStorage.getItem(id)];
        return q;
      }
      return put.apply(this,arguments);
    };
    if(!r.write(K,'{"n":12}'))throw Error('first write not queued');
    let aborted=false;
    try{await r.flush();}catch(_){aborted=true;}
    if(!aborted||!capture?.[1])throw Error('missing pagehide fixture');
    let q;await r.saves('readonly',st=>{q=st.get([1,K]);});
    const token=JSON.parse(capture[1]).find(row=>row[0]===K)?.[3];
    return [capture,q.result.rev===token,q.result.data];
  },{K,L});
  await a.goto(blank);
  await a.evaluate(([k,v])=>localStorage.setItem(k,v),handoff[0]);
  await open(a);
  check('intervening commit has its exact token',[handoff[1],handoff[2],await number(K)],[true,'{"n":12}',13]);
  assert.deepEqual(failures,[]);
  console.log('PASS offline receipts');
}).catch(e=>{console.error(e);process.exitCode=1;});
