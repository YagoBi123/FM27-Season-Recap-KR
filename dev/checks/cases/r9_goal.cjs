'use strict';
// node dev/checks/cases/r9_goal.cjs <edition/live>
// Keep the real pump, queue, chip and VAR paths. Only the clock, storage, room
// ownership and painting are fakes. No browser, network or host bridge.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const assert=require('node:assert/strict');
const source=name=>fs.readFileSync(path.join(process.argv[2],'mod-'+name+'.js'),'utf8');
const noop=()=>{}, d={club:'구름별',gameDate:'2028-03-06'};
const m={date:d.gameDate,home:d.club,away:'파란단풍',comp:'가상 리그'};
let now=1e9, row=false;
const YG={mods:{},state:{data:d},cleanName:String,esc:String,diag(k,e){throw e;},
  careerKey:()=>'fiction', loadJson:(k,v)=>v, saveJson:()=>true,
  isFriendlyComp:()=>false, mcStore:()=>({list:Array.from({length:24},(_,i)=>({
    ...m,hs:4,as:1,date:'2028-01-'+String(i+1).padStart(2,'0')
  }))})};
const node={className:'',classList:{contains:()=>false,add:noop,remove:noop,toggle:noop},
  appendChild:noop,addEventListener:noop,style:{},querySelector:()=>null,querySelectorAll:()=>[]};
const env=vm.createContext({YG,document:{...node,documentElement:node,head:node,body:node,
  getElementById:()=>null,createElement:()=>({...node})},location:{search:''},
  addEventListener:noop,requestAnimationFrame:noop,setTimeout:noop,setInterval:noop,
  clearTimeout:noop,clearInterval:noop,localStorage:{getItem:()=>row?'row':null,setItem:noop,removeItem:noop},
  Date:class extends Date{static now(){return now;}}});
env.window=env;
vm.runInContext('Math.random=()=>.71',env);
vm.runInContext(source('clubgoal'),env);
vm.runInContext(source('fanchat').replace('  Y.mods.fanchat =',`
  window.testRoom=(room)=>{
    C=room; leadOk=()=>true; ballTick=paint=paintHead=stSave=feed=()=>{};
    return {pump,startGoal,goalJobs,sys,tickAdd,cancelGoal};
  };
  Y.mods.fanchat =`),env);
function fixture() {
  now+=60000;
  const C={id:[m.date,m.home,m.away].join('|'),prev:{us:1,ts:0},q:[],msgs:[],tick:[],
    ctx:{fk:String(now).padEnd(15)+now,cs:d.club,os:m.away}, snap:{scoreOK:true,us:1,ts:0,min:35},
    roster:[],seen:{},hl:[],dons:[],mood:50,hype:0,vBase:100,viewers:100,
    nextIdle:Infinity,total:0};
  const a=env.testRoom(C), t=now;
  const fan=i=>({nick:'별'+i,per:'crowd'});
  const step=ms=>{now=t+ms;a.pump();};
  const score=()=>{
    a.startGoal(true,1);
    const rid=C.prev.fanGoals.us1.rid;
    YG.mods.clubgoal.cheer(d,m,1,C,()=>fan(0),p=>p[0]);
    a.goalJobs(rid,()=>{
      a.sys('goal','골', {gn:1,sc:'1-0',raw:1},1800);
      a.sys('wave','떼창',{raw:1},2700);
      for(let i=1;i<=30;++i)
        C.q.push({at:now+1450+145*i,who:fan(i),x:{},sh:1,tpl:'짧게'+i,sit:'goal'});
      C.q.push({at:now+3000,don:1000,who:fan(40),dsit:'goal',tpl:'후원',x:{}});
      C.q.sort((x,y)=>x.at-y.at);
    });
    return rid;
  };
  return {a,C,step,score};
}
for(row of [false,true]){
  for(const beat of [350,400]){
    const {a,C,step,score}=fixture();
    a.tickAdd({mission:{k:'record',result:'won'},ms:30000});
    const rid=score();
    for(let ms=0;ms<=12000;ms+=beat)step(ms);
    const list=Array.from(C.msgs);
    const show=list.map(j=>j.sys||j.html);
    assert.deepEqual(show.slice(0,2),['goal','wave']);
    assert.ok(show[2].startsWith('짧게'),show.join());
    assert.equal(show.filter(x=>x.includes('100호')).length,1,show.join());
    assert.equal(list.find(j=>j.html.includes('100호')).rid,rid);
    assert.ok(list.every((v,i)=>!i||v.at-list[i-1].at>=900),show.join());
    assert.equal(C.tick[0].mission.result,'won');
    assert.equal(C.dons.length,1);
    assert.equal(C.tick.filter(x=>x.dq).length,row?0:1);
    assert.equal(list.filter(x=>x.dq).length,row?1:0);
    assert.equal(C.q.length,0);
    console.log(beat,row?'row':'chip',list.map(j=>(j.at-list[0].at)+' '+(j.sys||j.html)).join(' / '));
  }
}
{
  const {a,C,step,score}=fixture(), old=score();
  step(2000);
  assert.ok(C.q.some(j=>j.tpl.includes('100호')&&j.rid===old));
  a.cancelGoal(m,true,0,0);
  assert.ok(!C.q.some(j=>j.rid===old)&&!C.msgs.some(j=>j.rid===old));
  C.prev.us=1;
  const fresh=score();
  assert.notEqual(old,fresh);
  for(let ms=2400;ms<=14800;ms+=400)step(ms);
  assert.equal(C.msgs.filter(j=>j.rid===fresh&&j.html.includes('100호')).length,1);
  assert.equal(C.dons.length,1);
}
{
  const {C,step,score}=fixture();
  score();
  step(2600);
  C.snap.us=2;
  step(6000);
  assert.equal(C.msgs.some(j=>j.html.includes('100호')),false);
}
console.log('OK r9 goal');
