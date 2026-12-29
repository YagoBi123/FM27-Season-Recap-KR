// node r2_mock_test.cjs <live dir>. No browser or existing service needed.
'use strict';
const assert=require('node:assert/strict'), net=require('node:net'), fs=require('node:fs');
const {withCase,club}=require('./r2_mock.cjs'), live=process.argv[2];
const run=(f,timeout=10000)=>withCase(live,f,{serverOnly:true,timeout});
const released=({port,dir})=>new Promise((resolve,reject)=>{
  assert(!fs.existsSync(dir));
  const probe=net.createServer().once('error',reject);
  probe.listen(port,'127.0.0.1',()=>probe.close(resolve));
});
(async()=>{
  const kept=await run(async a=>{
    const other=await run(async b=>{
      assert.notEqual(a.port,b.port);
      assert.notEqual(a.dir,b.dir);
      assert.equal((await (await fetch(b.url+'/api/live')).json()).club,club);
      return b;
    });
    await released(other);
    assert.equal((await (await fetch(a.url+'/api/live')).json()).club,club);
    return a;
  });
  await released(kept);
  let failed;
  await assert.rejects(run(async info=>{failed=info;throw Error('intentional');}),/intentional/);
  await released(failed);
  await assert.rejects(run(info=>{failed=info;return new Promise(()=>{});},2000),/case timed out: test/);
  await released(failed);
  const real=global.fetch;
  try {
    let blocked=0, called=0;
    global.fetch=async (...args)=>{
      if(!blocked++)throw new TypeError('fetch failed',{cause:Error('bad port')});
      return real(...args);
    };
    const retry=await run(async info=>{called++;return info;});
    assert.equal(blocked,2);assert.equal(called,1);await released(retry);
    global.fetch=async()=>Response.json({nonce:'not mine',pid:-1});
    await assert.rejects(run(()=>assert.fail('called with wrong server')),e=>e.code==='ERR_ASSERTION'&&e.actual==='not mine');
  } finally {global.fetch=real;}
  // When even finally cannot run, the server watches its private parent pipe.
  const child=require('node:child_process').spawn(process.execPath,['-e',
    "require(process.argv[1]).withCase(process.argv[2],({dir,port})=>{process.send({dir,port});return new Promise(()=>{});},{serverOnly:true,timeout:8000})",
    require.resolve('./r2_mock.cjs'),live],{windowsHide:true,stdio:['ignore','ignore','inherit','ipc']});
  const exited=new Promise(resolve=>child.once('exit',resolve));
  const info=await Promise.race([require('node:events').once(child,'message').then(([x])=>x),exited.then(()=>{throw Error('parent did not start')})]);
  child.kill('SIGKILL');await exited;
  const path=require('node:path'), tmp=path.resolve(require('node:os').tmpdir());
  assert.equal(path.dirname(info.dir),tmp);assert.match(path.basename(info.dir),/^yg-case-\w{6}$/);
  fs.rmSync(info.dir,{recursive:true,force:true,maxRetries:3});
  for(let i=0;;i++){
    try{await released(info);break;}
    catch(e){if(e.code!=='EADDRINUSE'||i>40)throw e;await new Promise(ok=>setTimeout(ok,75));}
  }
  console.log('PASS distinct ports, fake data, wrong server rejected, clean on return, error, timeout and killed parent');
})().catch(e=>{console.error(e);process.exitCode=1;});
