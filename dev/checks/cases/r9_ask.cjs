"use strict";
// One deterministic room, virtual time and memory-only storage. Exercise the real chat APIs together.
const assert=require("node:assert/strict"), vm=require("node:vm"), fs=require("node:fs"), path=require("node:path");
const read = name => fs.readFileSync(path.join(process.argv[2],name),"utf8");
const mem=new Map(), storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
const squad=["솔","비","여울","별"].map((name,i)=>({name,goals:6-i,assists:4-i}));
const data={club:"노을",season:"2028/29",squad};
const Y={mods:{},state:{data},loadJson:(k,x)=>mem.has(k)?JSON.parse(mem.get(k)):x,
  saveJson(k,x){storage.setItem(k, JSON.stringify(x));return true;},diag(k,e){throw e;},esc:String};
let now=1e12;
const box={YG:Y,location:{search:""},localStorage:storage,sessionStorage:storage,
  document:{createElement:()=>({}),head:{appendChild(){}},addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null,getElementById:()=>null,body:{className:""}},
  setInterval:()=>0,clearInterval(){},setTimeout:()=>0,clearTimeout(){},addEventListener(){},Date:class extends Date{static now(){return now;}}};
box.window=box;
const ctx=vm.createContext(box);
const run=(code,filename)=>vm.runInContext(code,ctx,{filename,timeout:3000});
run("Math.random=()=>0.38","fixed");
const base=read("mod-fanchat.js"), tail=base.lastIndexOf("Y.mods.fanchat = {");
assert.ok(tail>0);
run(base.slice(0,tail)+"window.api={room:r=>{C=r;LEAD=true;FC={fans:{}}},askHalf,poll,pxGo,pxApi,jnApi,stApply};})();","fanchat");
for (const name of ["mod-fcplus.js","mod-fcjoin.js","mod-fcplay.js"]) run(read(name),name);
const {api:F}=box,J=Y.fcJoin;
Y.saveJson("yagobi.fanchat",{on:true,ov:true,play:true});
function room(id) {
  const C={id,ctx:{fk:"yagobi.fanchat.demo",cs:"노을",os:"햇빛"},q:[],msgs:[],prev:{},seen:{},tick:[],
    snap:{us:0,ts:0,min:2,scoreOK:true,men:squad},roster:[{nick:"서포터",per:"jjin"},{nick:"운영진",staff:"mgr"}]};
  F.room(C);
  return C;
}
let C=room("one");
const A=F.jnApi(), P=F.pxApi();
P.pick=()=>null; A.pick=()=>C.roster[0]; A.say=()=>{}; A.me=()=>{};
const tap=k=>J.act(C,"j:"+k,A), tick=()=>J.tick(C,A,()=>null), vote=k=>F.pxGo(k,C.snap,{nick:"서포터",p:"솔"});
tick();
assert.ok(vote("join"));
assert.equal(C.prev.askN,1);
function pin() {
  const j=C.q.find(j=>j.x?.px?.open);
  assert.ok(j);
  C.q=C.q.filter(q=>q!==j);
  const x={sys:"px",px:j.x.px,id:C.msgs.length+1};
  C.msgs.push(x);
  return x.px;
}
function advance(m,ms=32000) {C.snap.min=m; now+=ms;}
function only(k) {
  const visible=C.msgs.filter(x=>x.px?.open).length+C.q.filter(j=>j.x?.px?.open||j.x?.staffPoll).length;
  assert.equal(visible+(J.busy(C)?1:0),k?1:0);
  if (k && k!=="poll") assert.equal(J.busy(C),k);
}
advance(9,250000); // Delayed pin still in the queue after the initial cooldown.
assert.equal(vote("mpoll"),false);
tick(); only("poll");
const j=pin();
assert.equal(j.k,"join");
advance(10); tick(); only("poll");
advance(13); P.pin=P.feed=()=>{};
vote("tick"); assert.equal(j.open,false);
tick(); only("q"); assert.equal(C.prev.askN,2);
assert.equal(vote("mpoll"),false);
assert.ok(tap("x"));
assert.equal(vote("poll"),false,"cooldown even after dismissal");
advance(45,420000);
C.seen.half=1;
F.askHalf(C.snap);
tick(); only("quiz"); assert.equal(C.prev.askN,3);
advance(46);
assert.equal(vote("poll"),false,"a waiting quiz still owns the row");
assert.equal(vote("mpoll"),false);
assert.equal(vote("join"),false);
F.poll(0); only("quiz");
assert.ok(tap("x"));
advance(65,300000); vote("tick"); only("poll");
assert.equal(C.prev.askN,4); const p=pin();
const saved=Y.loadJson("yagobi.fcstate");
assert.equal(saved.prev.askN,4,"handoff snapshot");
advance(74,500000); vote("tick"); assert.equal(p.open,false);
tick(); only(null);
assert.ok(now>J._day(C).qAt && J._day(C).nq===1,"second fan question actually due");
assert.equal(vote("poll"),false);
assert.equal(C.prev.askN,4);
A.hype=()=>{};
assert.ok(Y.fcPlay.act(C,{},"pl",A),"manager-initiated pledge still works");
assert.equal(C.prev.askN,4);
advance(75);
assert.ok(vote("mpoll"),"the manager can still choose to open a poll");
assert.equal(C.prev.askN,4);
advance(90); C.over=true; tick();
C=room("two"); advance(45); C.seen.half=1; data.squad=[];
F.askHalf(C.snap); tick(); only("poll");
assert.equal(C.prev.askN,1);
C=room("three"); advance(45); C.seen.half=1; data.squad=squad;
Y.saveJson("yagobi.fanchat",{on:true,ov:false,play:true});
F.askHalf(C.snap); tick(); only("poll");
assert.equal(C.prev.askN,1);
Y.saveJson("yagobi.fanchat",{on:true,ov:true,play:true});
C=room("four"); advance(13); F.poll(0); only("poll");
assert.equal(C.prev.askN,1);
advance(14); assert.equal(vote("mpoll"),false);
assert.equal(vote("join"),false);
C=room("one"); F.stApply(saved); advance(73); assert.equal(C.prev.askN,4);
assert.equal(vote("poll"),false);
console.log("ask9 OK: join / fan / quiz / poll; fifth denied; manual, handoff and fallback checked");
