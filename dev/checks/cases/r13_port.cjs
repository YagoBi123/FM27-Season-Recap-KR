// A deliberately occupied loopback port must receive no probe or page requests.
'use strict';
const assert=require('node:assert/strict'), net=require('node:net'), {once}=require('node:events');
const main=require('./r13_case.cjs');
const data=require('./r2_mock.cjs').fixture();
(async()=>{
  let probes=0,calls=0;
  const occupied=net.createServer(s=>{++probes;s.destroy();});
  occupied.listen(0,'127.0.0.1');
  await once(occupied,'listening');
  const port=occupied.address().port;
  const run=fn=>main.run(fn,{serverOnly:true,port,data,timeout:10000});
  try {
    await assert.rejects(run(()=>{++calls;}),/mock stopped: 98/);
    assert.equal(probes,0);
    assert.equal(calls,0);
  } finally {
    await new Promise(done=>occupied.close(done));
  }
  await run(async child=>{
    assert.equal(child.port,port);
    assert.equal(child.url,'http://127.0.0.1:'+port);
    const result=await fetch(child.url+'/api/live',{redirect:'error'}).then(r=>r.json());
    assert.equal(result.club,data.club);
    ++calls;
  });
  assert.equal(calls,1);
  console.log('PASS occupied fixed port untouched, then verified fixed-port child');
})().catch(main.fail);
