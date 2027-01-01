// node dev/checks/cases/r13_contract.cjs [live | repo root]
// Exercise actual helpers with a synthetic squad. No app, browser or storage.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||'.');
const live=fs.existsSync(path.join(root,'app.js')) ? root : path.join(root,'ai/SeasonRecapAI/live');
const source=file=>fs.readFileSync(path.join(live,file+'.js'),'utf8');
const app=source('app'),free=source('mod-freeag'),sq=source('mod-sq642'),map=source('mod-scmap');
function part(s,start,end){
  const i=s.indexOf(start),j=s.indexOf(end,i+start.length);
  assert(i>=0 && j>i,start);
  return s.slice(i,j)+'\n';
}
const one=name=>part(app,'  function '+name+'(','\n');
const api=Function('leagueNation','cwarnOf',
  part(app,'  function contractClass(','  function sqSameInjuries(')+
  one('daysBetween')+one('scFree')+one('scLeave')+
  part(app,'  function scEngland(','  function scPreNow(')+
  'return {contractClass,sqExpiry,daysBetween,scLeave,scPre};'
)(d=>d.nation,d=>d.warning||{});
const bands=[];
const Y={state:{},mods:{},esc:String,money:String,cleanName:String,scStore:()=>({}),
  scBest:()=>({}),parseMoney:()=>null,scPre:api.scPre,daysBetween:api.daysBetween,
  modPiece(name,key,args){if(name==='xai'&&key==='band')bands.push(args[1].name);return '';}};
const deals=Function('Y',part(sq,'  const korDay =','  Y.mods.sq642 =')+'return deals;')(Y);
const fa=Function('Y','document',part(free,'  var S = Y.state','  function build(')+'return {score,model};')(Y,{});
const badge=Function('Y','esc','c',part(map,' function scLoanIn(',' function recentHits(')+'return starterMark;');
const mark=d=>badge(Y,Y.esc,{d,scLeave:api.scLeave});
function contractPage(d){
  bands.length=0;
  return deals(d,{warn:d.warning||{},cls:api.contractClass,face:()=>'',pid:()=>'',name:String,pos:String});
}
const day=(gd,n)=>new Date(Date.parse(gd)+n*86400000).toISOString().slice(0,10);
const wrap=raw=>({raw,name:raw.name,key:raw.name,mine:true});
const own=d=>fa.model(d,{list:[],mine:d.squad.map(wrap)},[]).own;
const ends=(d,raw)=>fa.score(d,{attrs:{}},null,{ev:{fit:1,total:55}},{st:[raw]},null,100).ends;
let bad=0;
function check(title,fn){
  try { fn();console.log('PASS '+title); }
  catch(e){++bad;console.error('FAIL '+title,e.stack);}
}
const gd='2027-07-01';
const player=(name,n,loanedIn=false)=>({name,wage:100,contract:n==null?null:day(gd,n),loanedIn});
const d={gameDate:gd,club:'가상 구단',nation:'가상 국가',
  squad:[player('오늘',0),player('여섯달',183),player('다음날',184),player('올해',365),
    player('거부자',366),player('지난날',-1),player('날짜없음',null),player('장기',900),player('빌린선수',40,true)],
  warning:{거부자:{no:1},날짜없음:{no:0},빌린선수:{no:1}}};
check('one-year totals and wage share stay separate from overdue deals and FM letters',()=>{
  const [left,right]=contractPage(d).split('<div class="dl-r">');
  assert.equal((left.match(/class="dc-row"/g)||[]).length,7);
  assert.match(left,/이미 지났어요/);assert.match(left,/오늘 끝나요/);assert.match(left,/날짜 모름/);
  assert.match(left,/재계약을 거부했어요/);assert.match(left,/계약이 끝나면 떠날 생각이에요/);
  assert(!left.includes('빌린선수')&&!right.includes('빌린선수'));
  assert.match(right,/1년 안<\/b><span>4명 · 주급 50%/);
  assert.match(right,/2028년<\/b><span>1명/);assert.match(right,/data-pid="거부자"/);
  assert(!right.includes('지난날')&&!right.includes('날짜없음'));
  assert.deepEqual(bands,['오늘','여섯달','다음날','올해']);
  assert.deepEqual(own(d).map(x=>x.x.name).sort(),bands.slice().sort());
});
check('a refusal with no contract date remains visible and cannot inflate the year total',()=>{
  const one={...d,squad:[player('거부자',null)]};
  const html=contractPage(one);
  assert.match(html,/재계약을 거부했어요/);
  assert.match(html,/1년 안<\/b><span>0명/);
});
check('0, 183, 184, 365, 366 days, missing dates, fractional days and loans',()=>{
  for(const [n,expected] of [[-1,''],[0,'exp soon'],[183,'exp soon'],[184,'exp'],[365,'exp'],[366,''],[null,'']]){
    const raw=player('예시',n),one={...d,squad:[raw],warning:{}};
    assert.equal(api.sqExpiry(raw,gd),expected);
    assert.equal(ends(one,raw),!!expected);
    assert.equal(own(one).length,Number(!!expected));
    const html=contractPage(one);
    assert.equal(html.includes('class="dl-g soon"'),expected==='exp soon');
    assert.equal(mark(one)(wrap(raw)).includes('계약'),expected==='exp soon');
    if(n===366)assert(html.includes('다음에 끝나는 계약') && html.includes('예시'));
  }
  for(const p of [player('임대',15,true),{name:'불명',contract:'unknown'},
    {name:'초과',contract:day(gd,365)+'T06:00:00Z'}]){
    assert.equal(api.sqExpiry(p,gd),'');
    assert.equal(ends(d,p),false);
    assert.deepEqual(own({...d,squad:[p]}),[]);
  }
});
check('the expiry date selects our players, not the pre-contract opening date',()=>{
  const risk=(gameDate,contract)=>own({gameDate,squad:[{name:'가상',contract}]});
  const [x]=risk('2027-07-01','2028-06-30');
  assert.equal(x.dd,184);assert.equal(new Date(x.open).toISOString().slice(0,10),'2028-01-01');
  assert.deepEqual(risk('2026-12-30','2027-12-31'),[]);
  assert.equal(api.scPre({gameDate:'2026-12-30'},{raw:{contract:'2027-12-31',club:'-'}}).dd,183);
  assert.equal(risk('2027-04-28','2027-10-30')[0].dd,2);
});
check('pitch and player file prefer a current loan over a parent club expiry',()=>{
  const x=player('빌린선수',40,true), draw=mark(d);
  for(const pitch of [true,false]){
    const text=draw(wrap(x),pitch);
    assert(text.includes('임대')&&!/계약|거부|만료/.test(text));
  }
  const hist=mark({...d,market:{arrivals:[{loan:true,player:x.name}]}});
  const absent={...x};delete absent.loanedIn;
  assert(hist(wrap(absent)).includes('임대'));
  const current=hist(wrap({...x,loanedIn:false}));
  assert(current.includes('계약 D-40')&&current.includes('재계약 거부'));
  assert(!mark({...d,warning:{빌린선수:{no:0}}})(wrap({...x,loanedIn:false})).includes('거부'));
});
{
 const render=Function('ls','money','Y',part(source('mod-kit'),'  function finHtml(d)', '\n  }')+'\n  }\nreturn finHtml;')(()=>'0',String,{mods:{}});
 const d={market:{},season:'2027/28',gameDate:'2028-05-10',squad:['2028-07-31','2028-10-02','2028-12-09','2028-01-01','2029-01-01'].map(contract=>({wage:100,contract}))};
 d.squad.push({wage:80,loanedIn:true,contract:'2028-06-30'},{contract:'2028-06-30'});
 const html=render(d);
 assert.match(html,/2028년 계약 만료 예정 · 주급 확인 <b>3명<\/b> 합계 <b>300\/주/);
 assert.doesNotMatch(html,/여름/);
 console.log('PASS calendar-year wages exclude loans, expired deals and unknown amounts');
}
{
 const ahead=Function('clean','list','last',part(source('mod-eleven'),'  function ahead(d, r)', '  function head(T)')+'return ahead;')(String,x=>x,String);
 const who={name:'숲',age:23,rating:7},r={now:{n:who.name},pos:'MC'};
 const note=(contract,loanedIn=false)=>ahead({gameDate:'2028-05-10',season:'2027/28',squad:[{...who,contract,loanedIn}]},r)[0];
 assert.equal(note('2028-07-31'),'2028.07 계약 만료');
 assert.equal(note('2028-10-02'),'2028.10 계약 만료');
 assert.equal(note('2028-06-30'),'재계약해야 해요');
 assert.equal(note('2028-07-31',true),'임대가 끝나요');
 assert.equal(note('2029-07-01'),'숲 계속');
 console.log('PASS next-season expiry month and current-season advice');
}
{
 const block=part(source('mod-seasonscene'),'        const S = c.S, end = d10(S.gameDate)', '        let B = [];');
 const calc=Function('c','d10',block+'return {until,go};');
 const cut=season=>calc({S:{gameDate:'2028-05-10',season},R:[],sq:Array(14)},s=>String(s||'').slice(0,10));
 const t=cut('2027/28');
 assert.equal(t.until,'2028.08.15');
 assert.equal(t.go({contract:'2028-08-15'}),'end');
 assert.equal(t.go({contract:'2028-08-16'}),'');
 assert.equal(t.go({contract:'2028-07-31',loanedIn:true}),'loan');
 assert.equal(t.go({contract:'미정'}),'');
 assert.equal(cut('2028').until,'2028.12.31');
 assert.equal(cut('2028').go({contract:'2028-12-31'}),'end');
 console.log('PASS recap distinguishes fixed cut, loan assumption and calendar years');
}
{
 const calc=Function(part(source('mod-kit'),'  function finCalc(', '  function finRes(')+'return finCalc;')();
 const d={squad:[{name:'하늘',wage:130},{name:'바다',wage:70}],market:{budgetRaw:2000,wagesRaw:1500}};
 const prior=JSON.stringify(d);
 assert.deepEqual(calc(d,200,['하늘','하늘']),{wb:2000,now:1500,after:1570,room0:500,room:430});
 assert.equal(calc(d,550,[]).room,-50);
 assert.equal(calc(d,100,['하늘','바다']).after,1400);
 assert.equal(JSON.stringify(d),prior);
 console.log('PASS unchanged payroll, single sale, two sales and budget overflow');
}
if(bad)process.exitCode=1;
