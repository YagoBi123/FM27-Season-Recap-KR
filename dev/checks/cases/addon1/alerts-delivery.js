// One physical line for a tick, even if the saved destinations differ.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]||'.',process.argv[3]||'ai/SeasonRecapAI/live','mod-addonalerts.js');
let now=9999999;
const logs=[], box={fetch:(_u,o)=>(logs.push(o.body),Promise.resolve()),window:{YG:{mods:{}}},Date:class extends Date {static now(){return now;}}};
vm.runInNewContext(fs.readFileSync(file,'utf8'),box);
const e=box.window.YG.mods.addonalerts, out=[];
const rule=(n,where='toast')=>({n,on:true,where});
let opts={}, clock=60, event=null, cap=false, cardOff=false;   // card-dup-v1: card pairing below is with the 비서 caption off
const h={mcMinute:m=>+m.time,mcId:m=>m.date,coBigEvent:c=>c?.k==='goal',ovAllows:()=>true,ovCfg:()=>({cap}),
  coachCfg:()=>({}),coLevel:(_c,id)=> id==='card:x'&&cardOff?'off':'full',esc:t=>t.replaceAll('<','&lt;'),
  toast:(_icon,_title,text)=>out.push({kind:'toast',text}),coQueue:ev=>out.push(ev)};
const setup=rules=>{e.reset();out.length=0;opts=rules;event=null;clock=60;};
const me=(no,n=0,booked=false)=>({name:'P'+no,no,yellow:booked,fouls:n,red:false,cond:65});
const read=(men,nt=3,other={},delta=1000)=>{
  now+=delta;
  const m={live:true,date:'2026-12-18',home:'A',away:'B',time:String(clock),period:'SecondHalf',hs:1,as:0,
    hMen:men,aMen:[me(9)],hInc:[],aInc:[],hStats:{YellowCards:nt},aStats:{TotalShots:0},...other};
  const before=out.length;
  e.run({club:'A',career:'C',liveMatch:{match:m}},opts,event,h);
  assert.ok(out.length-before<=1,'one writer and one line per tick');
  out.forEach(p=>assert.doesNotMatch(p.text,/[\r\n]/));
};
const booked=[me(6,1,true)], clear=[me(6)], pair={yellow:rule(4),card:rule(1)};   // both toasts: with the 비서 off a caption is muted
setup(pair);read(clear);read(booked,4);read(booked,4);
assert.equal(out.length,1);assert.equal(out[0].kind,'toast');
assert.match(out[0].text,/6번.*누적 4장/);
read([...booked,me(7,1,true)],5);
assert.equal(out.length,2,'a different new booking is retained');
for(const playerFirst of [true,false]){
  setup(pair);read(clear);
  read(playerFirst?booked:clear,playerFirst?3:4);
  read(booked,4);read(booked,4);
  assert.equal(out.length,1,'split card counters must not duplicate');
}
setup({foul:rule(1,'caption'),card:rule(1),inj:rule(1)});
read(clear);read(booked);clock++;
read([me(6,2,true)],3,{hInc:[{type:'injury',p:'P6',time:61}]});
assert.equal(out.length,2);assert.match(out.at(-1).text,/부상/);
assert.doesNotMatch(out.at(-1).text,/파울/);
setup({foul:rule(1),card:rule(1)});
read([me(6),me(7)]);read([me(6,1,true),me(7)]);clock++;
read([me(6,2,true),me(7,1,true)]);
assert.equal(out.length,2);assert.match(out.at(-1).text,/7번/);assert.doesNotMatch(out.at(-1).text,/파울/);
cap=true;
setup({inj:rule(1,'caption'),card:rule(1,'caption')});
read(clear);read(booked);clock++;
assert.equal(out.length,0,'card-dup-v1: a plain yellow is left to the 비서 when its caption is live');
read(booked,3,{hInc:[{type:'injury',time:61,p:'P6'}]});
assert.equal(out.length,1);assert.match(out[0].text,/부상/);assert.doesNotMatch(out[0].text,/경고/);
out[0].at=now;
read([{...booked[0],red:true}]);assert.equal(out.length,2,'a red is still said');assert.match(out[1].text,/^퇴장: 6번/);
setup({card:rule(1)});read(clear);read(booked);assert.equal(out.length,0,'toast too: no second copy of the 비서 line');
setup({keypass:rule(3),blank:rule(1,'caption')});
const pressure=(passes,xg,dt=1000)=>read(clear,0,{hs:0,hStats:{ExpectedGoals:xg},aMen:[{...me(9),keyPasses:passes}]},dt);
pressure(2,.8);pressure(3,.9);pressure(4,1.2);pressure(4,1.3,9000);
// Fable S-1 (addon2): the advisory held back by the 8 s gap comes back once (≤60 s), not lost
assert.equal(out.length,2,'held advisory retried once');assert.match(out[0].text,/키패스/);assert.match(out[1].text,/xG/);
setup({keypass:rule(3),blank:rule(1,'caption')});
pressure(2,.5);pressure(3,1);assert.equal(out.length,1);assert.match(out[0].text,/키패스/);
setup({keypass:rule(3),blank:rule(1,'caption')});
pressure(2,.8);pressure(3,.9);pressure(4,1.2,8000);
assert.equal(out.length,2);assert.match(out[1].text,/xG/);
setup({keypass:rule(3)});pressure(2,.8);event={k:'goal'};pressure(3,.8);
event=null;pressure(4,.9,9000);assert.equal(out.length,1,'advisory held by a goal comes back once');assert.match(out[0].text,/키패스/);
setup({lead:rule(3,'caption'),xg:rule(.5)});
for(clock=50;clock<=60;clock++)read(clear,0,{aStats:{TotalShots:clock===60?3:0,ExpectedGoals:clock===60?.8:.1}});
assert.equal(out.length,1);assert.match(out[0].text,/xG/);assert.doesNotMatch(out[0].text,/리드/);
console.log('PASS delivery: card ordering, split counters, injury, one line, queue, cooldown, priority, xG overlap');
// Fable S-1 (addon2): important kinds of one tick share the line (부상 + 체력 keeps 체력)
setup({inj:rule(1,'caption'),cond:rule(60,'caption')});
read([{...me(6),cond:65}]);clock++;
read([{...me(6),cond:58}],3,{hInc:[{type:'injury',p:'P6',time:61}]});
assert.equal(out.length,1);assert.match(out[0].text,/부상/);assert.match(out[0].text,/체력 58%/);
console.log('PASS delivery S-1: injury + stamina in one line');
// log-mute-v1 (PC kit8): a caption with the 비서 off is logged as muted, a yellow left to the 비서 as skip
cap=false;setup({card:rule(1,'caption')});e.log=null;logs.length=0;clock=70;read(clear);read(booked);
assert.ok(logs.some(l=>/card 70' muted/.test(l)),'muted line');assert.ok(!logs.some(l=>/fired \(caption\)/.test(l)));
cap=true;setup({card:rule(1)});e.log=null;logs.length=0;read(clear);read(booked);
assert.ok(logs.some(l=>/card 60' skip/.test(l)),'skip line');
cardOff=true;setup({card:rule(1)});read(clear);read(booked);assert.equal(out.length,1,'Fable S-1: 비서 card lines off → we say the yellow');cardOff=false;
console.log('PASS delivery kit8: muted and skip log lines, 비서 card level');
