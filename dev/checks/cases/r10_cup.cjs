'use strict';
// node dev/checks/cases/r10_cup.cjs <edition/live>
// The room, score, cup result and queue run in one VM. No browser, disk writes,
// network, wall timers, real club or wallet. The test advances every minute.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),read=n=>fs.readFileSync(path.join(process.argv[2],n+'.js'),'utf8');
const app=read('app');
function body(name) {
 const i=app.indexOf('  function '+name+'(');assert(i>0,name);
 for(let j=i;(j=app.indexOf('\n',j+1))>0;){
  const b=app.slice(i,j);
  if(b.trimEnd().endsWith('}'))try{new vm.Script(b);return b;}catch{}
 }
 throw Error(name);
}
const db=new Map(),noop=()=>{},state={},club='노을별',opp='바람꽃',cup='달빛 컵';
let now=1e9, C, d, m, log=[];
const cfg={on:true,story:true,live:true,ov:true,cast:true,ball:false,don:false,mission:false,regs:false,play:false,words:false,year:false,yearlife:false};
db.set('yagobi.fanchat',JSON.stringify(cfg));
const YG={records:{get:k=>db.get(k)??null,keys:()=>[],names:()=>[]},store:{sjKeys:()=>[]},mods:{},state,cleanName:String,esc:String,diag(k,e){throw e;},data:()=>d,
 loadJson:(k,f)=>db.has(k)?JSON.parse(db.get(k)):f,saveJson:(k,x)=>{db.set(k,JSON.stringify(x));return true;},
 careerKey:(d,k)=>'yagobi.'+k+'.test',isFriendlyComp:()=>false,mcStore:()=>state.mcS,
 mcLeagueMatch:(d,m)=>m.comp!==cup,loadMod:noop};
const node={className:'',classList:{contains:()=>false,add:noop,remove:noop,toggle:noop},
 appendChild:noop,addEventListener:noop,style:{},querySelector:()=>null,querySelectorAll:()=>[]};
const env=vm.createContext({YG,state,loadJson:YG.loadJson,cleanName:String,held:()=>false,
 document:{...node,documentElement:node,head:node,body:node,getElementById:()=>null,createElement:()=>({...node})},
 location:{search:''},addEventListener:noop,requestAnimationFrame:noop,setTimeout:noop,setInterval:noop,
 clearTimeout:noop,clearInterval:noop,localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)},
 Date:class extends Date{static now(){return now;}}});
env.window=env;
vm.runInContext('let seed=91;Math.random=()=>((seed=seed*16807%2147483647)/2147483647)',env);
for(const fn of ['mcMinute','psoOf','cupAggOf'])YG[fn]=vm.runInContext('('+body(fn)+')',env);
for(const f of ['cupday','fcstory','fcphase','fcnow','fclive','fclines','chatcast','fanchat']){
 const src=read('mod-'+f).replace('  Y.mods.fanchat =',[
  '  LEAD=true;leadOk=()=>true;ballTick=paint=paintHead=stSave=feed=ensureTimer=()=>{};',
  '  window.inspect={tick,pump,phase,castPlate,pkDone,shop};',
  '  Y.mods.fanchat ='].join('\n'));
 vm.runInContext(src,env,{filename:f+'.js'});
}
Object.assign(env,{psoOf:YG.psoOf,mcLeagueMatch:YG.mcLeagueMatch,num:String,lastName:String,esc:String,evIc:()=>'',mcId:()=>state.mcS.live.id});
const api=env.inspect, card=vm.runInContext('('+body('mcFtCard')+')',env);
function begin(date,home,stage,recent=[],league=false){
 const team=p=>Array.from({length:11},(_,i)=>({name:p+' 이름'+i,rating:7,goals:0,red:false,saves:0}));
 const comp=league?'별빛 리그':cup;
 m={date,home:home?club:opp,away:home?opp:club,stage,comp,mineHome:home,hs:'0',as:'0',live:true,done:false,
  hInc:[],aInc:[],hMen:team('하늘'),aMen:team('단풍'),hStats:{},aStats:{}};
 d=state.data={gameDate:date,club,career:'시뮬',season:'2030/31',liveMatch:{match:m},squad:home?m.hMen:m.aMen,
  next:[{date,opp,comp,league,home,leg2:stage.includes('2차전')}],recent,table:[],status:{}};
 state.mcS={list:[],live:{id:[date,m.home,m.away].join('|'),ev:[]}};
 now+=1e6;log=[];
}
function pump(ms=2000){
 for(let i=0;i<ms;i+=400){
  now+=400;
  const mid=C.mid||0;
  api.pump();
  for(const msg of C.msgs)if(msg.id>mid)log.push(msg);
 }
}
function step(min,period,goal,delay=2000){
 m.time=typeof min==='string'?min:min+':00';
 m.period=period||(min===45?'HalfTime':min<45?'FirstHalf':'SecondHalf');
 m.playing=m.period==='HalfTime'?'False':'True';
 if(goal){
  const own=goal.endsWith('og'),home=goal[0]==='u'?m.mineHome:!m.mineHome,k=home?'hs':'as';
  m[k]=String(+m[k]+1);
  const p=(home!==own?m.hMen:m.aMen)[8];
  if(!own)p.goals++;
  state.mcS.live.ev.push({k:'goal',who:p.name,t:YG.mcMinute(m),og:own,home});
  (home?m.hInc:m.aInc).push({type:'1',p:p.name,time:typeof min==='string'?min:String(YG.mcMinute(m))});
 }
 const prev=C,mid=C?.mid||0;
 api.tick(d);C=YG.mods.fanchat._debug();
 for(const msg of C.msgs)if(prev!==C||msg.id>mid)log.push(msg);
 pump(delay);
}
function run(first,last,goals={},period){
 for(let i=first;i<=last;i++)step(i,period,goals[i]);
}
function shootout(win){
 const us=m.mineHome?m.hInc:m.aInc,them=m.mineHome?m.aInc:m.hInc;
 for(const [i,type] of Array.from(win?'777777777778':'777777777787').entries()){
  (i%2?them:us).push({p:'가온 '+i,type,order:i,time:'120'});
  step(120,'PenaltyShootout');step(120,'PenaltyShootout');
  assert.equal(C.prev.pk.a+C.prev.pk.b,i+1,'same kick repeated');
  if(i<11){assert(!C.over);assert(!C.pso);assert(!C.prev.pk.decided);}
 }
 m.done=true;step(120,'FullTime');step(120,'FullTime');
 assert(C.over&&!C.waitPk&&C.prev.pk.decided);
 assert.equal(C.ftKind,win?'ftPkW':'ftPkL');
 assert.equal(YG.cup.result(d,m).pens,win?'6-5':'5-6');
 const verdict=win?'승부차기 6-5 승':'승부차기 5-6 패';
 assert.equal(YG.psoOf(d,m).txt,verdict);
 assert(card(d,m,m.mineHome,state.mcS.live.ev).includes(verdict));
}
begin('2030-09-11',true,'8강 1차전');run(0,90,{15:'t',50:'u',60:'t'});
m.done=true;step(93,'FullTime');assert.equal(C.ftKind,'ftL');assert(!C.prev.bf.reported);
const first={date:m.date,gf:m.hs,ga:m.as,comp:cup,home:true,opp};
begin('2030-09-18',false,'8강 2차전',[first]);run(0,90,{50:'u'});
assert.equal(C.prev.bf.gap,0);assert.equal(YG.cupAggOf(d,m).cls,'lvl');
assert.match(YG.cupAggOf(d,m).txt,/합계 2-2 동점/);assert.equal(YG.fcNow.facts(C).agg,'2-2');
assert.equal(YG.cupAggOf({...d,recent:[]},m),null);
assert.equal(YG.cupAggOf({...d,recent:[{...first,date:'2029-09-11'}]},m),null);
assert.equal(YG.cupAggOf({...d,next:[]},m).f,2);
assert.equal(YG.psoOf(d,{...m,mscore:'0-1 (1-0)'}),null,'no shoot-out evidence');
step(90,'FullTime');assert(!C.over,'aggregate level at 90');run(91,119,{},'ExtraTime');
assert.equal(api.phase(),'et');assert(YG.fcPhase.pool('crowd','et',C).some(x=>x.includes('승부차기')));
shootout(true);assert.equal(YG.cup.result(d,m).kind,'thru');
begin('2030-10-18',false,'8강 2차전',[{...first,date:'2030-10-11'}]);run(0,90,{50:'u'});
step(90,'FullTime');assert(!C.over);run(91,120,{104:'t'},'ExtraTime');
m.done=true;step(120,'FullTime');assert.equal(C.ftKind,'ftEtL');
assert.equal(YG.cup.result(d,m).kind,'out');assert.equal(YG.cupAggOf(d,m).a,3);
begin('2030-10-26',true,'결승 1차전');run(0,90);
step(90,'FullTime');assert.equal(C.ftKind,'ftD');assert(!C.prev.bf.reported);
assert(!log.some(x=>/승부차기|우승했다/.test(x.html)));
begin('2030-11-11',true,'준결승');run(0,90,{40:'u',50:'t'});step(90,'FullTime');assert(!C.over);
run(91,120,{},'ExtraTime');shootout(false);assert.equal(C.prev.bf.reported,'cupLose');
begin('2030-11-21',true,'',[],true);
run(0,4);m.hMen[6].red=true;run(5,20,{10:'tog',16:'uog'});
assert(!C.snap.scorerOK);assert.equal(C.redU,1);
const plates=log.filter(x=>x.sys==='goal'||x.sys==='conc').map(x=>api.castPlate(x,x.sys).replace(/<[^>]+>/g,''));
assert.equal(plates.length,2);assert.match(plates[0],/^실점자책골/);assert.match(plates[1],/^GOAL상대 자책골/);
function undo(){
 state.mcS.live.ev.pop();m.hs=String(m.hs-1);m.hInc.pop();m.hMen[8].goals--;
 YG.mods.fanchat.cancelGoal(m,true,+m.hs,+m.as);
}
for(const n of [21,25]){step(n,'FirstHalf','u',4300);undo();step(n+1);step(n+2);}
assert.equal(C.prev.varRev,2);assert.equal(C.msgs.filter(x=>/득점 취소/.test(x.html)).length,2);
assert.equal(C.msgs.filter(x=>x.sys==='goal'&&x.gn===2).length,0);
assert.equal(YG.fcStory._M().goals.length,1);
run(28,90);step('90+5','SecondHalf','u',400);m.done=true;step('90+6','FullTime');step('90+6','FullTime');
assert.equal(C.ftKind,'ftW');assert.equal(C.prev.fanGoals.us2.row,1);
assert.equal(C.msgs.filter(x=>x.sys==='goal'&&x.gn===2).length,1);
const story=YG.fcStory._M().goals;
assert.equal(story.length,2);assert(story[0].og);assert.equal(story[1].t,95);assert.equal(story[1].kind,'turn');
for(const goal of ['u','t']){
 begin(goal==='u'?'2030-12-11':'2030-12-18',false,'',[],true);run(0,90);
 m.done=true;step('90+3','FullTime',goal);step('90+3','FullTime');
 assert.equal(C.ftKind,goal==='u'?'ftW':'ftL');
 assert.equal(C.msgs.filter(x=>x.sys===(goal==='u'?'goal':'conc')).length,1,'one score row on final packet');
}
begin('2030-12-25',true,'결승 1차전');run(0,90,{14:'u'});
m.done=true;step(93,'FullTime');
const finals=()=>api.shop()?.cards?.filter(c=>c.kind==='fin')||[];
assert.equal(finals().length,0,'a first leg win is not a title');
const won={date:m.date,gf:m.hs,ga:m.as,comp:cup,home:true,opp};
begin('2030-12-30',false,'결승 2차전',[won]);run(0,90);
m.done=true;step(93,'FullTime');step(93,'FullTime');
assert.equal(C.prev.bf.reported,'cupWin');assert.equal(YG.cup.result(d,m).kind,'title');
assert.equal(finals().length,1);assert.equal(finals()[0].sub,'합계 승리');
console.log('OK · cup legs, ET, sudden death x2, own goals, two reversals, red + 90+5 winner, final-packet scores, two-leg title');
