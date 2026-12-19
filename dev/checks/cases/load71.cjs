// node dev/checks/cases/load71.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),a=require('node:assert/strict');
for(const edition of ['ai/SeasonRecapAI','basic/SeasonRecap']){
 const src=fs.readFileSync(path.resolve(__dirname,'../../..',edition,'live/app.js'),'utf8');
 const part=(from,to)=>src.slice(src.indexOf(from),src.indexOf(to,src.indexOf(from)));
 const pending=[],calls=[],failures=[],state={},YG={mods:{}};
 const ctx={state,window:{YG},document:{createElement:()=>({remove(){}}),head:{appendChild:x=>pending.push(x)}},
    BUILD_TAG:'test',isPP:false,isCK:false,loadJson:()=>({}),aiOn:()=>false,modDiag:(...args)=>failures.push(args),
    simulate:d=>({club:d.club}),diagError:e=>failures.push(e)};
 vm.runInNewContext(part('  var MODS =','  function aiX(')+part('  function getSim(d)','  // Compact predictions'),ctx);
 const data=state.data={career:'one',club:'브래드포드 시티',season:'2028/29',status:{remaining:3},liveMatch:{match:{live:true}}};
 for(let i=0;i<6;i++)ctx.fanTick(data);
 a.equal(pending.length,1);
 state.data={...data,version:2};
 YG.mods.fanchat={tick:d=>calls.push(d.version)};
 pending.shift().onload();
 a.deepEqual(calls,[2]);
 const failed=()=>calls.push('failed');
 ctx.loadMod('lobby',null,failed);ctx.loadMod('lobby',null,failed);
 pending.shift().onerror();
 a.deepEqual(calls,[2,'failed','failed']);
 ctx.loadMod('lobby',null,failed);a.equal(pending.length,0);
 ctx.MOD_RE.flobby-=4500;
 ctx.loadMod('lobby',()=>calls.push('ok'));YG.mods.lobby={};pending.shift().onload();
 a.equal(calls.at(-1),'ok');
 const sim=ctx.getSim(data);
 a.equal(ctx.getSim({...data}),sim);
 for(const delta of [{career:'two'},{season:'2029/30'},{status:{remaining:0}}]){
  a.notEqual(ctx.getSim({...data,...delta}),sim);a.notEqual(ctx.getSim(data),sim);
 }
 for(const phase of ['preseason','review'])a.equal(ctx.getSim({...data,phase}),null);
 a.equal(failures.length,1);
 console.log(edition,'load retry, single fan hand-off and forecast cache OK');
}
