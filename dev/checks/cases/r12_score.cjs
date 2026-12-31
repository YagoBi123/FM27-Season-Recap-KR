'use strict';
// node dev/checks/cases/r12_score.cjs <live dir>
// One synthetic squad, no browser profile, files written or commands sent to FM.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const live = path.resolve(process.argv[2]);
const source = fs.readFileSync(path.join(live,'mod-freeag.js'),'utf8');
const roles = {
  finish:['공격수',['ST'],'ip',['Finishing','Composure'],['Flair']],
  create:['공격형 미드필더',['AM'],'ip',['Vision'],[]]
};
const d = {gameDate:'2027-01-01',club:'한솔 시티',market:{wageLeftRaw:200,transferBudget:'1000'}};
const st = {name:'한별',attrs:{Finishing:12},contract:'2027-06-30'};
const slot = {group:'ST',k:'ST',lv:'bad',st:[st]};
const Y = {
  state:{scS:{roles:{ST:'finish'}}},mods:{},SC_ROLES:roles,esc:x => String(x).replace(/</g,'&lt;'),
  daysBetween:(a,b)=>(Date.parse(b)-Date.parse(a))/86400000,
  parseMoney:text=>text==null?null:Number(text), scBestRole:()=>null,
  scPre:(d,p)=>p.pre, scReach:(d,p)=>p.reach, scBest:()=>bestRows,
  scEval:()=>({fit:null,wb:1,pre:67,total:61}),
  attrKo:k=>({Finishing:'골 결정력',Composure:'침착성',Vision:'시야'})[k],jos:(s,a)=>s+a
};
const tags=[];
const document={currentScript:null,addEventListener(){},getElementById:id=>tags.find(t=>t.id===id),
  head:{appendChild:t=>tags.push(t)},createElement:()=>({})};
vm.runInNewContext(source,{document,window:{YG:Y}});
const F=Y.mods.freeag;
const pre={k:'pre',dd:-2},r0={lv:0}, synthetic={key:'i1',raw:{},pre,reach:r0,wage:100,attrs:{Finishing:12},groups:['ST']};
function interval(lo,hi){return {...synthetic,attrR:{Finishing:[lo,hi]}};}
function exact(n){return {...synthetic,attrs:{Finishing:n}};}
function compare(candidate,starter){
  const a=F.attributes(d,candidate,slot,starter);
  assert.equal(a.length,2);
  assert.equal(a[0].key,'Finishing');
  assert.equal(a[1].key,'Composure');
  return a[0];
}
assert.equal(compare(interval(13,14)).verdict,'앞섬');
assert.equal(compare(exact(12)).verdict,'같음');
assert.equal(compare(interval(10,11)).verdict,'뒤짐');
assert.equal(compare(interval(10,14)).verdict,'아직 몰라요');
assert.equal(compare({}).verdict,'아직 몰라요');
assert.equal(compare(interval(11,12),interval(12,13)).verdict,'아직 몰라요');
assert.equal(compare(interval(10,14)).hint,'골 결정력이 13 이상이면 주전보다 좋아요.');
assert.equal(compare(interval(11,12),interval(12,13)).hint,'');
assert.equal(compare(interval(10,20),exact(20)).hint,'');
assert.equal(compare(interval(10,20),null).hint,'');
assert.equal(compare(interval(11,11),interval(11,11)).verdict,'같음');
assert.equal(compare(interval(10,14),interval(10,14)).verdict,'아직 몰라요');
// No midpoint leak when the only attribute range belongs to a raw or secondary FM source.
assert.equal(compare({attrs:{Finishing:14},raw:{arng:{Finishing:[11,17]}}}).verdict,'아직 몰라요');
assert.equal(compare({attrs:{Finishing:13},attrR:{Finishing:[15,10]}}).candidate,null);
assert.equal(compare(exact(0)).candidate,null);
assert.equal(compare(exact(21)).candidate,null);
const html=F.attrHtml(d,interval(10,14),slot,{name:'<주전>',attrR:{Finishing:[12,13]}});
assert.match(html,/10~14 \/ 12~13/);assert.match(html,/sm-attr-band/);assert.match(html,/sm-attr-ref/);
assert.match(html,/골 결정력이 14 이상/);assert.doesNotMatch(html,/Flair|<주전>/);
F.attrHtml(d,synthetic,slot);assert.equal(tags.length,1);
Y.state.scS.form='lab';Y.mods.scoutx={lab:()=>({ip:()=> 'create'})};
const planned=F.attributes(d,synthetic,slot);
assert.equal(planned.length,1);assert.equal(planned[0].role,'create');assert.equal(planned[0].key,'Vision');
Y.state.scS.form='auto';
assert.equal(compare(synthetic).role,'finish');

// Before S1 the free transfer formula used adjusted scBest values, not a new
// normalization. Concrete vectors keep even half-point rounding under test.
const vectors=[
 // total, fit, wb pre, up, reach, wage, level, ends, expected skill/need/reach/wage
 [80,80,null,5,0,100,'bad',true,[40,25,18,15]],
 [65,52,null,1,1,200,'warn',false,[28,13,10,12]],
 [20,null,null,-1,null,null,'ok',false,[0,4,11,9]],
 [61,null,71,0,2,201,'bad',false,[33,15,3,4]],
 [30,55,null,4,2,0,'warn',true,[0,18,3,9]],
 [105,75,null,null,null,125,'ok',true,[40,9,11,12]]
];
let tested=0;
for(const k of ['free','pre','soon','dom','unk'])for(const comp of [false,true]){
  if(comp && !['pre','dom'].includes(k))continue;
  for(const [total,fit,blind,up,level,wage,lv,ends,expected] of vectors){
    const p={...synthetic,attrs:fit==null?null:synthetic.attrs,reach:level==null?{unk:true}:{lv:level},wage};
    const group={k,comp},b={ev:{total,fit,wb:blind!=null,pre:blind},up};
    const score=F.score(d,p,group,b,{lv,st:ends?[st]:[]});
    const target=expected.slice();
    if(k==='free')target[2]+=2;
    if(comp)target[3]-=3;
    assert.deepEqual([...score.c],target);assert.equal(score.v,target.reduce((a,b)=>a+b));
    assert.equal(score.ends,ends);assert.equal(score.tmp,fit==null);tested++;
  }
}
const b={slot:'ST',group:'ST',ev:{total:80,fit:80},up:5},bestRows={i1:b,i2:b};
for(const [value,expected] of [[500,15],[501,14],[1000,14],[1001,10],[null,12]]){
  const p={...synthetic,value};
  assert.equal(F.score(d,p,null,b,slot).c[3],expected);
  assert.equal(F.score(d,p,pre,b,slot).c[3],15);
}
assert.equal(F.score({...d,market:{wageLeftRaw:0,transferBudget:'0'}},{...synthetic,value:1},null,b,slot).c[3],4);
const paid={...synthetic,key:'i2',value:1200,pre:{k:'soon',dd:366}};
const blind={...synthetic,key:'i3',pre:{k:'soon',dd:365},attrs:null,groups:['FB']};
const stale={...synthetic,key:'i4',old:'2026-06-03'};
const M={list:[synthetic,paid,blind,stale],mine:[]};
const D=F.model(d,M,[slot]);
assert.equal(D.rows.length,4);
assert.equal(D.rows[0].s.v,98);
assert.equal(D.free.length,2);
assert.equal(D.row(paid).pre,null);
assert.equal(D.row(blind).s.tmp,true);
assert.equal(D.row(blind).slot,null);
assert.equal(D.row(stale).pre,null);
assert.equal(D.row(synthetic),D.free[0]);
assert.equal(D.row(synthetic).s.v,F.score(d,synthetic,pre,b,slot).v);
assert.equal(D,F.model(d,M,[slot]));
assert.notEqual(D,F.model(d,M,[{...slot,lv:'warn'}]));
assert.equal(F.model(d,{mine:[],list:[]},[]).rows.length,0);
console.log('shared scouting recommendation OK, free samples',tested,'plus fee thresholds, role intervals, fallback and cache');
