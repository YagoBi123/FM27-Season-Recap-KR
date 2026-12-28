// cut-lead-v1 · pl-expect-v1 (PC 12-28): advice that spoke of the score of a goal taken back goes with it; pledges of a new save start from the press forecast; a shut window is shut.
// usage: node cut_lead_test.js [live dir]
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../../..');let n=0,bad=0;const is=(c,t,x)=>{n++;if(!c){bad++;console.log('FAIL',t,x===undefined?'':JSON.stringify(x));}};
const grab=(s,name)=>{const i=s.indexOf('  function '+name+'(');if(i<0)throw Error(name);const e=s.indexOf('\n  }',i),l=s.indexOf('\n',i),one=s.slice(i,l);return one.split('{').length===one.split('}').length?one:s.slice(i,e+4);};
for(const L of process.argv[2]?[process.argv[2]]:['ai/SeasonRecapAI/live','basic/SeasonRecap/live'].map(p=>path.join(R,p))){
  const s=fs.readFileSync(L+'/app.js','utf8'),state={},run=new Function('state','localStorage','loadJson',/  var SCORE_TALK = .*\n/.exec(s)[0]+grab(s,'cancelledGoal')+grab(s,'dropGoalCaptions')+'return dropGoalCaptions;')(state,{removeItem(){}},()=>null);
  const at=1e6,left=evs=>{state.coPrev={id:'m',log:evs};state.gs={id:'m',u:2,t:2};run({id:'m',cut:{ours:true,at}});return state.coPrev.log.map(e=>e.text);};
  const ev=(k,text,ago)=>({k,text,at:at-ago});
  is(left([ev('late','한 골 앞서 있어요. 서두르지 말아요.',5000)]).length===0,'the lead that is gone');
  is(left([ev('chat','지금 한 골 리드예요.',30000)]).length===0,'so is this one');
  is(left([ev('late','한 골 앞서 있어요.',20*60000)]).length===1,'an old line was true when it was said');
  is(left([ev('tired','박지성이 지쳤어요. 교체를 생각해요.',5000)]).length===1,'other advice stays');
  is(left([ev('varus','골이 취소됐어요. 점수는 그대로 2-2.',0)]).length===1,'the news of the cancel stays');
  // dip-talk-v1: the score went back a moment ago, nobody has called the goal off yet
  const early=evs=>{state.coPrev={id:'m',log:evs};state.gs={id:'m',u:3,t:2};run({id:'m',cut:null},{at});return state.coPrev.log.map(e=>e.k).join();};
  is(early([ev('protect','한 골 차로 앞서 있어. 남은 시간은 지키는 쪽으로.',6000),ev('goal','골이에요! 3-2로 앞서요.',8000),ev('tired','박지성이 지쳤어요.',5000)])==='goal,tired','only the advice about the lead leaves at once');
  // tw-day0-v1 · dl-shut-v1
  const W=new Function('REP',['careerFromYmd','careerStartYmd','dealsIn','deadlineOf'].map(f=>grab(s,f)).join('\n')+"\nconst windowsAround=()=>[{id:'S',from:'2026-06-15',to:'2026-09-02'}],addDays=x=>x,savedWindows=()=>REP;return{dealsIn,deadlineOf};");
  const D={career:'맨시티|2026-07-13',gameDate:'2026-09-02',market:{arrivals:[{player:'A',date:'2026-07-13'},{player:'B',date:'2026-07-14'}],departures:[{player:'C',date:'2026-07-01'}]}},w={from:'2026-06-15',to:'2026-09-02'};
  const X=W({}).dealsIn(D,w);is(X.buys.map(b=>b.player).join()==='B'&&!X.sells.length,'moves dated the day the save began are not ours',X);
  is(W({}).deadlineOf(D).left===0,'last day');is(W({S:{closedAt:'2026-09-02'}}).deadlineOf(D)===null,'its report is out: shut');is(W({S:{closedAt:'2026-09-05'}}).deadlineOf(D).left===0,'an older save loaded again');
  const p=fs.readFileSync(L+'/mod-pledge.js','utf8'),A=new Function('const st=d=>d.status||{};'+grab(p,'guess')+grab(p,'lean')+'return{guess,lean};')();
  is(A.guess({media:1,status:{size:20}})===1,'favourite');is(A.guess({status:{size:20}})===10,'no forecast: the middle');is(A.lean({media:1,status:{size:20}})>.5&&A.lean({media:20,status:{size:20}})<-.5&&A.lean({})===0,'goals lean the same way');
}
console.log((bad?'FAILED '+bad+' of ':'PASS cut_lead ')+n);process.exit(bad?1:0);
