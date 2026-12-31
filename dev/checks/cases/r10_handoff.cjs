'use strict';
// Pass a goal to a second window in the 1.5/1.8 seconds between noticing
// the score and printing the row. Use the existing room serializer and pump.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(process.argv[2],'mod-fanchat.js'),'utf8');
const noop=()=>{},db=new Map(),d={club:'별빛 시티',career:'하늘빛|2027-07-01',gameDate:'2027-10-20'};
const id=[d.gameDate,d.club,'바다 시티'].join('|');
let now=1e9,cancelled=false;
function window10(){
 const YG={mods:{},state:{data:d},cleanName:String,esc:String,diag(k,e){throw e;},
  loadJson:(k,v)=>db.has(k)?JSON.parse(db.get(k)):v,
  saveJson:(k,v)=>{db.set(k,JSON.stringify(v));return true;},
  cancelledGoal:()=>cancelled};
 const node={className:'',classList:{contains:()=>false,add:noop,remove:noop,toggle:noop},
  appendChild:noop,addEventListener:noop,style:{},querySelector:()=>null,querySelectorAll:()=>[]};
 const env=vm.createContext({YG,document:{...node,documentElement:node,head:node,body:node,
  getElementById:()=>null,createElement:()=>({...node})},location:{search:''},
  addEventListener:noop,requestAnimationFrame:noop,setTimeout:noop,setInterval:noop,
  clearTimeout:noop,clearInterval:noop,localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},
  Date:class extends Date{static now(){return now;}}});
 env.window=env;
 vm.runInContext('Math.random=()=>.71',env);
 vm.runInContext(source.replace('  Y.mods.fanchat =',`
  window.room10=(room)=>{
   C=room; LEAD=true; leadOk=()=>true;
   fcLoad=fanBooks=ballTick=paint=paintHead=feed=()=>{};
   pxApi().pick=()=>null;
   return {pump,startGoal,goalJobs,sys,stSave,stLoad,askHalf};
  };
  Y.mods.fanchat =`),env);
 vm.runInContext(fs.readFileSync(path.join(process.argv[2],'mod-fcplus.js'),'utf8'),env);
 return env.room10;
}
const from=window10(),to=window10();
function fixture(us,ts){
 return {id,prev:{us,ts,askN:2},q:[],msgs:[],tick:[],ctx:{fk:'yagobi.fanclub.'+d.career,cs:d.club,os:'바다 시티'},
  snap:{scoreOK:true,us,ts,min:31},roster:[{nick:'별빛',per:'crowd'}],seen:{},hl:[],dons:[],mood:50,hype:0,vBase:100,
  viewers:100,nextIdle:Infinity,total:0};
}
function check(ours,mode){
 now+=60000;db.clear();cancelled=false;
 const kind=ours?'goal':'conc',key=ours?'us1':'them1',us=+ours,ts=+!ours;
 const first=fixture(us,ts),a=from(first);
 a.startGoal(ours,1);
 const g=first.prev.fanGoals[key];
 a.goalJobs(g.rid,()=>{
  a.sys(kind,ours?'득점':'실점',{gn:1,m:31,sc:us+'-'+ts,raw:1,rid:g.rid},ours?1800:1500);
  a.sys('mod','지난 잡담',{raw:1},2000);
 });
 if(mode==='sent'){now+=1900;a.pump();assert.equal(first.msgs.length,1);}
 now+=30;a.stSave(true);
 const second=fixture(us,ts),b=to(second);second.prev.askN=1;second.syncAt=now+1200;
 b.stSave(true);assert.equal(b.stLoad(id).prev.askN,2);
 if(mode==='cut')cancelled=true;
 if(mode==='stale')now+=30000;
 if(mode==='lowered'){second.snap.us=second.snap.ts=0;}
 now+=1250;b.pump();
 for(let i=0;i<5;i++){now+=400;b.pump();}
 assert.equal(second.prev.askN,2);
 const n=['pending','sent'].includes(mode)?1:0;
 assert.equal(second.msgs.filter(m=>m.sys===kind).length,n,kind+' '+mode);
 assert(!second.msgs.some(m=>m.html==='지난 잡담'));
 if(n){
  b.stSave(true);
  const third=fixture(us,ts),c=from(third);third.syncAt=now-1;c.pump();now+=2500;c.pump();
  assert.equal(third.msgs.filter(m=>m.sys===kind).length,1,kind+' once');
 }
}
for(const ours of [true,false])for(const mode of ['pending','sent','stale','lowered','cut'])check(ours,mode);
// Blocked on a prior question at half-time; pass the retry, then pass
// the 600ms queued poll before it has reached the first pinnable row.
{
 now+=60000;db.clear();cancelled=false;
 const half=()=>{const c=fixture(0,0);c.snap.min=46;c.snap.paused=true;c.seen.half=1;return c;};
 const old=half(),a=from(old);
 old.prev.askAt=now+2500;a.askHalf(old.snap);assert.equal(old.halfAsk,now+3000);
 a.stSave(true);
 const next=half(),b=to(next);next.syncAt=now+1200;now+=1300;b.pump();
 assert.equal(next.halfAsk,old.halfAsk,'pending HT retry');
 now+=1900;b.askHalf(next.snap);assert.equal(next.prev.askN,3);
 assert.equal(next.q.filter(j=>j.x?.px?.open).length,1);
 b.stSave(true);
 const last=half(),c=from(last);last.syncAt=now+1200;now+=1300;c.pump();
 assert.equal(last.halfAsk,0);assert.equal(last.prev.askN,3);
 assert.equal(last.msgs.filter(m=>m.px?.open).length,1,'pending poll');
}
console.log('PASS pending goal rows, visible once, stale or cancelled skipped, no stale question count');
