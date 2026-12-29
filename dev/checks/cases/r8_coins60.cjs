'use strict';
// node dev/checks/cases/r8_coins60.cjs <edition/live>
// fun8/coins-60b.cjs sample, same generated inputs. In-memory wallet only.
// Exercise the actual QUIET settlement, including the existing saved-match guard.
// Unrelated UI, shop add-ons, clocks and merchandise are isolated.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'), live=path.resolve(process.argv[2]||'.');
const read=f=>fs.readFileSync(path.join(live,f),'utf8');
function env(extra={}) {
  const db=new Map(),store={list:[]};
  const Y={mods:{},state:{},careerKey:(d,k)=>'yagobi.'+k+'.'+(d.career||d.club),
    loadJson:(k,def)=>db.has(k)?JSON.parse(db.get(k)):def,saveJson:(k,v)=>{db.set(k,JSON.stringify(v));return true},
    esc:x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),cleanName:x=>String(x||'').trim(),
    lastName:x=>String(x).split(' ').at(-1),mcStore:()=>store,isFriendlyComp:c=>/친선|friendl|프리시즌|pre-?season/i.test(c),
    reviewFinal:d=>!!(d.seasonComplete && !(d.status?.remaining>0) && (d.readyForFinalReview??(d.phase==='review'||d._rvArchived))),...extra};
  const ctx=vm.createContext({console,YG:Y,window:{YG:Y},performance,structuredClone,
    localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,String(v)),removeItem:k=>db.delete(k)}});
  function load(id){const file='mod-'+id+'.js';vm.runInContext(read(file),ctx,{filename:file});return Y.mods[id];}
  return {Y,load,db,store,ctx};
}
const {Y,ctx,load}=env(),code=read('mod-fanchat.js');
load('clubgoal');const mod=load('fcmission');
const functions=['RW','econScale','econPW','econSwing','econRB','gkBonus','missionKey','missionBook','missionPay','missionResume','fcPay','econSettle'];
for(const name of functions) {
 const start=code.indexOf('  function '+name+'(');assert.ok(start>=0,name);
 const end=code.indexOf('\n',start);
 const stop=code.slice(start,end).includes('}') && !code.slice(start,end).trim().endsWith('{')?end:code.indexOf('\n  }',end)+4;
 vm.runInContext(code.slice(start,stop),ctx);
}
let sh,FC,lead=true,enabled=true;
const api={chip:()=>1,unchip:()=>{}},noop=()=>{};
Object.assign(ctx,{QUIET:true,ECON_K:1.35,Y,FC_KEY:'test',FC_PAY:null,shop:()=>sh,shopShared:()=>false,
  shExt:()=>false,noPay:()=>false,xiRatio:()=>1,big6Opp:()=>null,potAdd:noop,gdSell:noop,
  dqTop:()=>null,achSt:()=>({}),fcSave:noop,setTimeout:noop,achCheck:noop,
  fcLog:noop,sys:noop,fcLoad:noop,sysApi:()=>api,missionOn:()=>enabled,writer:()=>lead,
  RWStub:noop,fcBets:noop,FC_WRITER:'w',FC_B:null,FC_SHARED:false});
Y.diag=(n,e)=>{throw e};
const rows=[];
function game(i,on){
 const date=new Date(Date.UTC(2027,7,1+i*4)).toISOString().slice(0,10);
 const d=Y.state.data={club:'가람',career:'demo'+i,gameDate:date,season:'2027/28'};
 const id=[date,'가람','해솔'].join('|'), quick=i%10===0;
 const C=ctx.C={id,prev:{missionKey:ctx.missionKey(d),missions:[]},home:true,ctx:{os:'해솔',cs:'가람',club:'가람'},
   roster:[{nick:'하늘'},{nick:'바다',reg:true}],econ:{T:30000+(i*37%180)*1000,parts:[[],[0,0,'리그']]},
   pW:.2+(i%12)*.05,donSum:(i%9)*1000,dqSum:(i%5)*1000};
 sh={earned:0};FC=ctx.FC={shop:sh,paid:{},fans:{}};
 const m={date,home:'가람',away:'해솔',comp:'리그'},spec={C,FC,d,m,scale:ctx.econScale(),lead:true,enabled:on,api};
 const s={us:0,ts:0,min:4,mh:true,scoreOK:true};
 if(on) mod.tick({...spec,s,half:'1h'});
 const us=i%4,ts=(i*7%5)%3;
 if(!quick) {
   s.min=28;s.us=us?1:0;s.ts=0;
   if(on)mod.tick({...spec,s,half:'1h'});
   s.min=76;s.us=us;s.ts=ts;
   if(on)mod.tick({...spec,s,half:'2h'});
 } else {C.quick=1;C.econ.T*=.3;}
 Object.assign(s,{us,ts,min:90,done:true});
 enabled=on;lead=i!==7;
 ctx.econSettle(s);
 const wallet=sh.earned;
 assert.ok(wallet>0);assert.ok(FC.paid[id]);
 if(!lead&&on){
   const pending=sh.last.pendingMission;
   assert.ok(pending);
   // A detached room must not label another career's receipt, cross a rewind
   // or mark the other window's game as settled when that owner is still live.
   const blocked=()=>{
     ctx.missionResume(d);
     assert.equal(sh.last.pendingMission,pending);
     assert.equal(sh.earned,wallet);
   };
   ctx.C=null;ctx.IS_OV=false;ctx.fcKeyOf=x=>x===d?'test':'other';
   ctx.leadNow=()=>false;blocked();
   ctx.leadNow=()=>true;
   Y.isHelper=true;blocked();Y.isHelper=false;
   ctx.IS_OV=true;blocked();ctx.IS_OV=false;
   ctx.noPay=()=>true;blocked();ctx.noPay=()=>false;
   d.gameDate='2027-06-01';blocked();d.gameDate=date;
   sh.last.f='other';blocked();sh.last.f='test';
   d.club='다른 팀';blocked();d.club='가람';
   d.season='2028/29';blocked();d.season='2027/28';
   const stamp=FC.paid[id];delete FC.paid[id];blocked();FC.paid[id]=stamp;
   ctx.C=C;lead=true;ctx.missionResume(d);ctx.missionResume(d);
   assert.ok(!sh.last.pendingMission);
 }
 C.settled=0;ctx.econSettle(s);assert.equal(sh.earned,wallet,'replay');
 const amount=sh.last.mission||0,normal=sh.last.normal??wallet;
 assert.equal(amount+normal,wallet);assert.ok(amount>=0&&normal>=0);
 return {total:wallet/1000,mission:amount/1000,normal:normal/1000,quick,us,ts};
}
for(let i=0;i<60;i++){
 const before=game(i,false),after=game(i,true);
 assert.equal(before.total,after.total);
 rows.push([i+1,after.quick?'즉결':'일반',after.us+'-'+after.ts,before.total,after.normal,after.mission,after.total]);
}
const sum=j=>rows.reduce((s,r)=>s+r[j],0);
const diff=(sum(6)/sum(3)-1)*100;
assert.ok(sum(5)>0 && Math.abs(diff)<=3 && diff===0);
assert.equal(sum(3),182*60);
assert.equal(sum(5),888);
assert.equal(sum(4),10032);
console.log('경기,종료,점수,기존 코인,일반 후원 몫,미션 몫,적용 후 코인');
for(const r of rows)console.log(r.join(','));
console.log('평균,,,'+[3,4,5,6].map(j=>(sum(j)/60).toFixed(3)).join(','));
console.log('증감률,,,'+diff.toFixed(3)+'%,,,');
