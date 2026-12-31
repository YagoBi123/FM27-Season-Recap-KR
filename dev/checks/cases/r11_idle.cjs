'use strict';
// node r11_idle.cjs <live> [path to optional MemSaver.cs]
// No browser, server or GC. Exercise the two exact expressions in the opt-in patch.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const file=process.argv[3]||path.resolve(process.argv[2],'../src/Yagobi/MemSaver.cs');
const code=fs.readFileSync(file,'utf8');
function extract(name){
 const start='const string PostGc'+name+'Check = @"',i=code.indexOf(start),end=code.indexOf('\n}";',i);
 assert.ok(i>=0&&end>i,'apply optional patch first');
 return '('+code.slice(i+start.length,end+2).replace(/""/g,'"')+')';
}
const page=extract('Page'),final=extract('Final');
assert.equal(code.match(/"HeapProfiler\.collectGarbage"/g)?.length,1);
const t=1800000000000,day='2027-08-08',date='2027-08-07',run='a'.repeat(32),id=date+'|한솔|새봄';
const origin='http://127.0.0.1:1234';
let passed=0;
async function check(label,expected,change,stage){
 const d={club:'한솔',career:'가상',version:20,gameDate:day,next:[{date:'2027-08-14'}],
  lastMatch:{done:true,home:'한솔',away:'새봄',hs:2,as:1,date,gcRun:run},recent:[{date,home:true,opp:'새봄',gf:2,ga:1}]};
 const s={mode:'live',data:d,koOn:false,lastOk:t,fails:0,loadFails:0,wantFv:2,seenVersion:20,
  moAt:t-345000,ftSeenAt:t-330000,ftWid:{id,run},ftWdone:{id,run,at:t-290000},
  mcS:{list:[{gcRun:run,hs:'2',as:'1',id,pts:[{t:3},{t:87}]}]}};
 const YG={state:s,isHelper:false,matchOn:()=>false,mcConfirmedFT:()=>true,pmWaiting:()=>0,popBusy:()=>false};
 const document={hidden:true,visibilityState:'hidden',hasFocus:()=>false,querySelector:()=>null,body:{classList:{contains:()=>false}}};
 const m={version:20,fv:2,liveMatch:null,vizHt:null,vizFm:null,fmDay:null};
 const v={version:20,fv:2,report:false,html:0};
 const c={s,d,YG,document,m,v,ms:0},window={YG};window.top=window;
 const calls=[];
 const x=vm.createContext({window,document,location:{protocol:'http:',hostname:'127.0.0.1',origin,pathname:'/',search:''},
  performance:{now:()=>c.ms},Date:class extends Date{static now(){return t;}},
  fetch:async url=>{
   calls.push(url);
   if(calls.length===stage)change(c);
   return {url:origin+url,status:200,headers:{get:()=>'application/json'},json:async()=>calls.length===1?m:v};
  }});
 if(!stage)change?.(c);
 const read=vm.runInContext(page,x),guard=vm.runInContext(final,x),ticket=read();
 assert.equal(!!ticket&&await guard(read,ticket),expected,label);
 if(expected)assert.deepEqual(calls,['/api/live?m=1','/api/version']);
 passed++;
}
(async()=>{
 await check('기본',true);await check('AI',true,({v,s})=>{s.mv=v.mv='synthetic';});
 for(const [name,fn] of Object.entries({
  '다음 경기':({d})=>d.next[0].date=day,'경기 당일':({d})=>d.gameDate=date,'다시 표시':({document})=>document.hidden=false,
  '리포트':({d})=>d.liveMatch={match:{done:true}},'경기 중':({YG})=>YG.matchOn=()=>true,
  '새 경기 기록':({s})=>s.mcS.live={}, '다른 회차':({s})=>s.mcS.list[0].gcRun='b'.repeat(32),
  '표본 부족':({s})=>s.mcS.list[0].pts.pop(),'공식 결과 불일치':({d})=>d.recent[0].gf=1,
  '결과 대기':({s})=>s.ftAt=t,'새 팝업':({YG})=>YG.popBusy=()=>true,'폴링 중단':({s})=>s.lastOk-=8000,
  '실패':({s})=>s.fails=1,'기록 미저장':({s})=>s.mcUnsaved={},'이미 지난 결과':({s})=>s.ftWdone.at-=950000,
  '경기 종료 직후':({s})=>s.ftWdone.at=t-4000
 }))for(const when of [0,1,2])await check(name,false,fn,when);
 for(const [name,fn] of Object.entries({
  '시작':({m})=>m.liveMatch={match:{live:true}},'필드 없음':({m})=>delete m.liveMatch,
  '시계 변경':({m})=>m.fmDay=day,'교체':({v})=>v.fv++,'경기 화면':({v})=>v.match=1,'진행 신호':({v})=>v.flags={},
  '미확인 응답':({v})=>v.other=1,'회신 지연':c=>c.ms+=910,'연결 끊김':()=>{throw Error('offline');}
 }))await check(name,false,fn,1);
 console.log('OK',passed,'simulated checks, zero real GC calls');
})().catch(e=>{console.error(e);process.exitCode=1;});
