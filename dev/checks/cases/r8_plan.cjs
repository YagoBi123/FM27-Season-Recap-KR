'use strict';
// node dev/checks/cases/r8_plan.cjs <edition/live>
// Ask the full selector first. A negative early filter must never lose that
// choice. No browser, user data, wall clock, or copied candidate algorithm.
const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const live=path.resolve(process.argv[2]),M={},club='가람 시티',comp='가상 리그',opp='푸른 마을',player='김하늘';
let d;
const Y={mods:M,mcStore:x=>({list:x.reports}),recordMatches:x=>x.scores,
  perfAll:x=>({games:x.games}),careerKey:(x,k)=>'yagobi.'+k+'.'+x.career,
  loadJson:k=>k.startsWith('yagobi.signings.')?{list:d.signings}:null,
  cleanName:s=>String(s||'').trim(),lastName:n=>n,esc:String,isFriendlyComp:s=>s==='친선',
  startShape:xi=>xi[0]?.m?.line};
const ctx=vm.createContext({window:{YG:Y},document:{addEventListener(){},getElementById(){return null;}}});
for(const k of ['recq','oneq','decide'])new vm.Script(readFileSync(path.join(live,'mod-'+k+'.js'),'utf8'),{filename:k}).runInContext(ctx,{timeout:1800});
M.tale={chases:x=>x.chase?[{kind:'p',id:'sgoals',by:player,now:3,rec:4}]:[]};
const Q=M.oneq,R=M.recq,D=M.decide,kinds=new Set(),fail=[];
let n=0;
const date=i=>'2027-08-'+String(i*2+1).padStart(2,'0');
const row=(i,extra={})=>({id:'m'+i,date:date(i),home:club,away:'상대 '+i,mineHome:true,comp,hs:0,as:0,ev:[],...extra});
const scorer=(goals=1,name=player)=>({name,goals,rating:7});
const goal=(t,who,home=false)=>({k:'goal',t,home,who});
function run(tag,kind,setup,negative=false){
  d={career:'sample-'+(++n),season:'2027/28',club,division:comp,gameDate:'2027-09-12',next:[{date:'2027-09-13',opp,home:true,league:true,comp}],
    squad:[],reports:[],scores:[],games:[],signings:[],market:{arrivals:[],departures:[]}};
  setup(d);
  const nx=d.next[0],rows=R.rows(d),q=Q.pick(d,rows,d.games);
  assert.equal(q?.kind||null,kind,tag+' fixture');
  if(kind)kinds.add(kind);
  const full=R.askPlan(d,nx,null);
  delete M.decide;
  let cold;
  try{cold=R.askPlan(d,nx,null);}finally{M.decide=D;}
  const decision=kind==='share'||kind==='shots';
  if(kind&&(!full||!cold||decision&&cold!==2)||negative&&(cold||full))fail.push({tag,kind,cold,full});
  assert(R.askPlan(d,nx,{v:2,q:{},log:[]})>0,tag+' pending answer');
}
run('past opponent, scorer','mark',x=>x.reports=[row(0,{date:'2026-11-01',away:opp,as:1,ev:[goal(32,'정여름')]})]);
run('three score-only draws','first',x=>x.scores=[0,1,2].map(i=>({date:date(i),opp,home:true,comp,gf:0,ga:0})));
run('two late concessions','late',x=>x.reports=[0,1,2,3].map(i=>row(i,i%2?{as:1,ev:[goal(75,'상대')]}:{})));
run('hat-trick within one of record','best',x=>{x.chase=true;x.squad=[scorer(3)];x.reports=[row(0,{hs:3,hMen:[scorer(3)]})];});
function streak(x){
  x.squad=[scorer(3)];x.reports=[0,1,2].map(i=>row(i,{hs:1,hMen:[scorer()]}));
}
run('three league games','streak',streak);
run('season ledger only','streak',x=>{
  streak(x);
  for(const r of x.reports){delete r.hMen;x.games.push({date:r.date,ps:[{n:player,g:1}]});}
});
function share(x){
  x.squad=[scorer(3)];x.market.arrivals=[{date:'2027-08-06',player,club:opp}];
  x.next[0].comp='가상 컵';x.next[0].league=false;
  x.reports=Array.from({length:6},(_,i)=>row(i,{comp:'가상 컵',hs:1,hMen:[scorer(1,i<3?'첫 득점자 '+i:player)]}));
}
run('arrival, former club next','share',share);
run('signings ledger only','share',x=>{share(x);x.market.arrivals=[];x.signings=[{date:'2027-08-06',n:player,club,from:opp}];});
function shape(x){
  x.reports=Array.from({length:10},(_,i)=>row(i,{shape:i<5?'4-4-2':'4-3-3',hStats:{TotalShots:i<5?4:14}}));
}
run('5+5 shape','shots',shape);
run('eleven starters, no shape string','shots',x=>{shape(x);for(const r of x.reports){
  r.hMen=Array.from({length:11},(_,i)=>({name:'가상 '+i,line:r.shape}));delete r.shape;
}});
run('missing division, one tagged league result','shots',x=>{
  shape(x);delete x.division;x.scores=[{date:date(0),opp:'상대 0',lg:true,comp,gf:0,ga:0}];
});
run('stable formation',null,x=>{shape(x);x.reports.forEach(r=>r.shape='4-3-3');},true);
run('empty',null,()=>{},true);
run('no next, saved answer still required',null,x=>{x.next=[];},true);
run('two opponents insufficient',null,x=>x.reports=[row(0,{away:opp}),row(1,{away:opp})],true);
run('own goal has no named rival',null,x=>x.reports=[row(0,{away:opp,as:1,ev:[{...goal(8,player),og:true}]})],true);
run('not enough shape history',null,x=>{shape(x);x.reports.pop();},true);
run('75th minute only once',null,x=>{x.reports=[0,1,2,3].map(i=>row(i,{as:1,ev:[goal(i===1?75:74,'상대')]}));},true);
run('excluded friendlies',null,x=>{streak(x);for(const r of x.reports)r.comp='친선';},true);
assert.equal(kinds.size,7);assert.deepEqual(fail,[]);
console.log('PASS',n,'cases, cold and preloaded decide, retained pending answers:',[...kinds].join(', '));
