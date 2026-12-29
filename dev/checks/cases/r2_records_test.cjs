// Uses the unmodified record store, IndexedDB and two real BroadcastChannels.
'use strict';
const assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs'), live=process.argv[2];
const s=require('node:fs').readFileSync(require('node:path').join(live,'app.js'),'utf8');
withCase(live, async ({url,context})=>{
  const page=await (await context()).newPage();
  await page.goto(url+'/api/version');
  const result=await page.evaluate(async code=>{
    const {recordClient,makeRecords}=Function('state','sjLog','sjKeys','mdIsKey',
      code+';return {makeRecords,recordClient}')({},console.warn,()=>[],()=>false);
    const main=makeRecords(), side=recordClient(), key='yagobi.fanclub.case', photo='yagobi.coach.photo';
    const snap=n=>JSON.stringify({wallet:n});
    await side.read(key);await side.read(photo);
    const ok=[side.write(key,snap(100)),side.write(key,snap(120)),side.write(key,snap(110)),side.write(photo,'first')];
    await side.flush();
    const spent=await main.read(key,true);
    if(!ok.every(Boolean))return {ok,spent};
    side.write(photo,null);side.write(photo,'second');await side.flush();
    const pic=await main.read(photo,true);
    // Hold the second snapshot until the main window has written too: it must not be refused (d2-fix-v1).
    const post=BroadcastChannel.prototype.postMessage;
    let pass, count=0;
    const held=new Promise(resolve=>{
      BroadcastChannel.prototype.postMessage=function(msg){
        if(msg.op==='set' && msg.k===key && ++count===2){pass=()=>post.call(this,msg);resolve();}
        else post.call(this,msg);
      };
    });
    side.write(key,snap(130));side.write(key,snap(150));
    await held;
    const earned=await main.read(key,true);
    main.write(key,snap(125));await main.flush();pass();
    let err;try{await side.flush();}catch(e){err=e.message;}
    return {ok,spent,earned,pic,err,kept:await main.read(key,true),seen:await side.read(key)};
  },'var isHelper=true;'+s.slice(s.indexOf('  function recordKind('),s.indexOf('  var records = ')));
  assert.deepEqual(result,{ok:[true,true,true,true],spent:'{"wallet":110}',earned:'{"wallet":130}',pic:'second',
    err:undefined,kept:'{"wallet":150}',seen:'{"wallet":150}'});
  console.log('PASS IDB + BroadcastChannel: earn, spend, clear and replace photo, last writer wins, nothing refused');
}).catch(e=>{console.error(e);process.exitCode=1;});
