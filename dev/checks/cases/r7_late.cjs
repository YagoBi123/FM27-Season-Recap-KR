'use strict';
// node dev/checks/cases/r7_late.cjs <edition/live>
// A record left by a closing window is taken only over the revision it was made from.
const assert=require('node:assert/strict'), path=require('node:path');
const {withCase}=require('./r2_mock.cjs');
withCase(path.resolve(process.argv[2]),async({context,url})=>{
  const ctx=await context(), p=await ctx.newPage(), K='yagobi.fanclub.late-test';
  const open=async()=>{await p.goto(url+'/');await p.waitForFunction(()=>window.YG?.records&&YG.state?.data);await p.evaluate(()=>YG.records.flush());};
  const row=()=>p.evaluate(k=>new Promise((ok,no)=>{const q=indexedDB.open('yagobi-park',1);q.onerror=no;q.onsuccess=()=>{const g=q.result.transaction('save').objectStore('save').get([1,k]);g.onsuccess=()=>{q.result.close();ok(g.result&&(g.result.rev||g.result.sig));};};}),K);
  const read=()=>p.evaluate(async k=>JSON.parse(await YG.records.read(k,true)||'null')?.n??null,K);
  // The next start finds the receipt before the app writes anything.
  const leave=async(n,base)=>{await p.goto(url+'/api/version');await p.evaluate(([k,n,b])=>localStorage.setItem('yagobi.late7',JSON.stringify([[k,JSON.stringify({n}),b,0]])),[K,n,base]);await open();};
  await open();
  await leave(1,null); assert.equal(await read(),1,'first record');
  const one=await row(); assert(one);
  await leave(2,one); assert.equal(await read(),2,'made from the current revision');
  await leave(3,one); assert.equal(await read(),2,'a newer revision stays');
  await leave(4,null); assert.equal(await read(),2,'an old empty base never replaces a record');
  assert.equal(await p.evaluate(()=>localStorage.getItem('yagobi.late7')),null);
  // Two writes, then away at once. Several rounds, so the first can be on its way.
  for(let n=10;n<18;n++){
    await p.evaluate(([k,n])=>{YG.records.write(k,JSON.stringify({n:-n}));if(n%2)YG.records.write(k,JSON.stringify({n}));else setTimeout(()=>YG.records.write(k,JSON.stringify({n})),0);setTimeout(()=>location.assign('/api/version'),n%4);},[K,n]);
    await p.waitForURL('**/api/version'); await open();
    assert.equal(await read(),n,'closed while saving '+n);
  }
  console.log('PASS late records');
}).catch(e=>{console.error(e);process.exitCode=1;});
