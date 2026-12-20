// Node-only smoke and regression checks. Each process gets fresh global state.
// No browser, server, live save, installation or project build is needed.
'use strict';
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const cwd=path.resolve(__dirname,'../..');
const both=['ai/SeasonRecapAI/live','basic/SeasonRecap/live'];
let total=0, failed=0;
function check(name,live,argument=live){
  const file=path.join('dev/checks',name);
  const env={...process.env};
  if(live)env.LIVE=live;else delete env.LIVE;
  const args=[file]; if(argument)args.push(argument);
  const result=spawnSync(process.execPath,args,{cwd,env,encoding:'utf8',timeout:90000,maxBuffer:8*1024*1024});
  const pass=!result.error && result.status===0;
  console.log(pass?'PASS':'FAIL',name,live||'');
  if(!pass||process.argv.includes('--verbose')){
    if(result.stdout)process.stdout.write(result.stdout);
    if(result.stderr)process.stderr.write(result.stderr);
    if(result.error)console.error(result.error.message);
  }
  total++; if(!pass)failed++;
}
const tests=(names,prefix='cases/')=>names.split(' ').map(name=>prefix+name+'_test.js');
for(const file of [
  ...tests('ef8b subdrop subpos',''),
  ...tests('awayticket buy_replay expiry feeread find71 firstmatch fj4 fxfind matchlinks71 month_compare pitchcare race71 top10_02 top10_03 top10_05 years'),
  ...'datalab-rooms.cjs lab-polish.cjs labdata.cjs load71.cjs oppcard.js sm2-moments.js'.split(' ').map(x=>'cases/'+x)
]) check(file);
for(const live of both){
  for(const file of [
    ...tests('ef5 ef6 ef7a ef7 ef8axis ef8clip ef8tactic',''),
    ...tests('cards dash drip ef4 fp glory mem ovm rc route talk3 top10_01 top10_04 topmore'),
    'cases/legacy_checks.js'
  ])check(file,live);
  for(const file of tests('g3 tlx_save tlx'))check(file,live,null);
  check('cases/tlsim_test.js',live,live+'/mod-tlsim.js');
}
console.log('TOTAL',total,'PASS',total-failed,'FAIL',failed);
if(failed)process.exitCode=1;
