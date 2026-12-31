// Scoped to new loopback cases. Python binds first; never probe an unrelated port.
// YG_PYTHON and YG_CHROME may point to offline installations. Use a disposable TEMP.
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {spawn} = require('node:child_process'), {randomUUID} = require('node:crypto');
const assert = require('node:assert/strict');
const club = '한솔 시티', opp = '해솔 유나이티드', other = '새봄 애슬레틱', comp = '별빛 리그';
const fixture = () => {
  const names = '지호 민준 현우 도현 준서 유준 시우 서준 우빈 하준 민재 찬영 시윤 정우 다온 은호 준수 승현 진우 태민 강준 준영'.split(' ');
  const pos = ['GK','D (R)','D (C)','D (C)','D (L)','DM','AM (C)','M (C)','ST (C)','AM (L)','ST (C)'];
  const squad = names.map((n,i)=>({name:'한 '+n,id:301+i,number:i+1,pos:pos[i%11],keeper:i%11===0,age:21+i%9,apps:8,minutes:580,goals:i%4,assists:i%3,cond:96,rating:6.6+i%8/10}));
  const table = [club,opp,other,'가온 원더스','노을 로버스','별숲 시티','초롱 아틀레틱','모래 유나이티드'].map((team,i)=>({
    team,pos:i+1,mine:!i,played:8,won:7-i,drawn:1,lost:i,points:22-i*3,gf:18-i,ga:4+i,gd:14-2*i
  }));
  return {club,season:'2027/28',career:'Case|2027-07-01',manager:'김 감독',gameDate:'2027-10-20',division:comp,color:'#305689',squad,lineup:squad.slice(0,11),table,
    status:{played:8,size:8,remaining:20,position:1,points:22,goalsFor:18,goalsAgainst:4,won:7,drawn:1,lost:0},
    stats:{players:[],league:[]},chart:{rounds:[]},matches:[],fixtures:[],market:{arrivals:[],departures:[]},liveMatch:{scores:[]},
    recent:[{date:'2027-10-13',comp,opp:other,home:true,league:true,res:'W',gf:1,ga:0}],
    next:[{date:'2027-10-20',comp,opp,home:true,league:true},{date:'2027-10-27',comp,opp:other,home:false,league:true}]};
};
async function withCase(live, test, options={}) {
  if (options.fixedPort) {
    assert(Number.isInteger(options.fixedPort) && options.fixedPort>0 && options.fixedPort<=65535);
    return oneCase(live,test,options); // no fallback to another port
  }
  // Some Windows ephemeral ranges overlap ports disallowed by fetch.
  // Retry only the handshake, after the rejected listener has closed.
  for (let i=0;;i++) {
    try { return await oneCase(live,test,options); }
    catch (e) { if (i>=7 || e.code!=='YG_BAD_CASE_PORT') throw e; }
  }
}
async function oneCase(live, test, options) {
  const base=options.data||fixture(), nonce=randomUUID(), dir=fs.mkdtempSync(path.join(os.tmpdir(),'yg-case-'));
  const file=path.join(dir,'base.json'), write=(name,o)=>fs.writeFileSync(path.join(dir,name),JSON.stringify(o));
  const ctl=o=>{
    write('next.json',{opp,comp,...o});
    // Windows briefly locks the destination while srv.py reads it. Publish
    // the same complete input atomically; never rerun the case or its checks.
    for(let i=0;;i++){
      try {fs.renameSync(path.join(dir,'next.json'),path.join(dir,'ctl.json'));return;}
      catch(e){
        if(process.platform!=='win32'||i>=20||!['EACCES','EPERM','EBUSY'].includes(e.code))throw e;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,5);
      }
    }
  };
  let server, browser, closed, timeout, ending=false, stage='bind';
  const abort=()=>{if(server && server.exitCode===null)server.kill();};
  let fail;
  const stopped=new Promise((_,reject)=>{fail=reject;});
  const stop=()=>fail(Error('case interrupted'));
  try {
    write('base.json',base);ctl({mode:'idle'});
    const requested=String(options.fixedPort||0);
    server=spawn((options.fixedPort && process.env.NSP_PYTHON)||process.env.YG_PYTHON||(process.platform==='win32'?'python':'python3'),
      ['-B','-u',path.resolve(__dirname,'../../perf/mock/srv.py'),requested,path.resolve(live),dir],
      {windowsHide:true,stdio:['pipe','pipe','inherit'],env:{...process.env,PYTHONUTF8:'1',MOCK_LIVE:file,YAGOBI_CASE_NONCE:nonce,YAGOBI_CASE_PORT:requested}});
    closed=new Promise(resolve=>server.once('close',resolve));
    server.once('error',fail);server.once('close',code=>fail(Error('mock stopped: '+code)));
    process.once('exit',abort);process.once('SIGTERM',stop);process.once('SIGINT',stop);
    timeout=setTimeout(()=>fail(Error('case timed out: '+stage)),options.timeout||100000);
    const run=async()=>{
      const port=await new Promise(resolve=>{let s='';server.stdout.on('data',buf=>{s+=buf;if(s.includes('\n'))resolve(Number(s.trim()));});});
      assert(Number.isInteger(port)&&port>0&&port<65536);
      if (options.fixedPort) assert.equal(port,options.fixedPort);
      const url='http://127.0.0.1:'+port;
      stage='verify';
      const info=await fetch(url+'/__case',{redirect:'error',signal:AbortSignal.timeout(4000)}).catch(e=>{
        if(e.cause?.message==='bad port') e.code='YG_BAD_CASE_PORT';
        throw e;
      }).then(res=>res.json());
      assert.equal(info.nonce,nonce);assert.equal(info.pid,server.pid);
      if (ending) return;
      if (!options.serverOnly) {
        stage='launch';
        browser=await require('playwright').chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' },headless:true,chromiumSandbox:process.getuid?.()!==0,executablePath:process.env.YG_CHROME||undefined,
          args:['--noerrdialogs','--disable-gpu','--disable-crashpad-for-testing','--disable-crash-reporter','--disable-breakpad','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
      }
      if (ending) return browser?.close();
      async function context(cfg={}) {
        const ctx=await browser.newContext({locale:'ko-KR',...cfg,serviceWorkers:'block'});
        await ctx.route('**/*',r=>(new URL(r.request().url()).origin===url?r.continue():r.abort())
          .catch(e=>{ if (!/already handled|has been closed/.test(e.message)) throw e; }));   // a page closing under load
        return ctx;
      }
      stage='test';
      const pages=browser && {newContext:context,newPage:async cfg=>(await context(cfg)).newPage(),close:()=>browser.close()};
      const result=await test({url,port,dir,ctl,context,base,browser:pages});
      // Finish pending mock interceptions before the server closes its socket.
      // Route failures during the test still propagate normally.
      for (const ctx of browser?.contexts() || []) {
        for (const p of ctx.pages()) await p.unrouteAll({behavior:'wait'});
        await ctx.unrouteAll({behavior:'wait'});
        await ctx.close();
      }
      return result;
    };
    return await Promise.race([run(),stopped]);
  } finally {
    ending=true;
    clearTimeout(timeout);
    if (server) {
      server.stdin.on('error',()=>{});server.stdin.end();
      const kill=setTimeout(abort,1600);
      await closed;clearTimeout(kill);
    }
    if(browser)await browser.close().catch(()=>{});
    process.off('exit',abort);process.off('SIGTERM',stop);process.off('SIGINT',stop);
    fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});
  }
}
module.exports={withCase,fixture,club,opp,other,comp};
