'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const data=require('../../livetest/live_desk8_bfd.json');
for(const root of ['ai/SeasonRecapAI','basic/SeasonRecap']){
  const noop=()=>{}, document={addEventListener:(name,fn)=>document[name]=fn,getElementById:()=>({})};
  const YG={mods:{},esc:x=>String(x??''),state:{data}};
  const ctx=vm.createContext({document,window:{YG}});
  for(const k of ['matchlinks','comphub'])vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../../..',root,'live','mod-'+k+'.js'),'utf8'),ctx);
  const {matchlinks:m,comphub:c}=YG.mods;
  const fa=c.list(data).find(x=>x.name==='FA 컵');
  assert.equal(fa.st,'pending');assert.equal(fa.next,null);
  assert.match(c.html(data),/결과를 아직 받지 못했어요/);
  const g={opp:'위건',date:'2029-04-02',home:true,gf:1,ga:2,comp:'리그'};
  const d={division:'리그',club:'우리 팀',gameDate:'2029-04-03',recent:[g],next:[g,{...g,comp:'컵',league:true,date:'2029-04-05'}],
    cupRuns:[{name:'컵',games:[{...g,comp:'컵',gf:3}]}]};
  YG.mcSeason=()=>[{date:g.date,comp:'컵',home:d.club,away:g.opp,hs:3,as:2,id:'cup'}];
  const rows=m.rows(d);
  assert.equal(rows.length,3);
  assert.equal(m.select(rows,{comp:'리그'})[0].result,'1 – 2');
  assert.equal(m.select(rows,{comp:'리그'})[0].id,undefined);
  assert.equal(m.select(rows,{comp:'컵',date:g.date})[0].id,'cup');
  assert.equal(c.list(d)[0].next,null);
  assert.equal(c.list(d)[1].next.date,'2029-04-05');
  const incomplete={cupRuns:[{name:'컵',games:[null,{...g,home:null,ga:undefined,comp:'컵'}]}]};
  assert.doesNotMatch(c.html(incomplete),/undefined|NaN|원정/);
  assert.match(c.html(incomplete),/장소 미정/);
  YG.mcSeason=()=>[{date:g.date,home:d.club,away:g.opp,hs:1,as:2,id:'report'}];
  assert.equal(m.rows({...d,cupRuns:[],next:[]})[0].id,'report');
  // A delayed click must not navigate in a different season, and an old
  // report button must not reach the document's data-mcsel handler.
  const dialog={setAttribute:noop,showModal:noop,close:noop};
  document.createElement=()=>dialog;
  document.body={appendChild:noop,classList:{contains:()=>false}};
  document.getElementById=()=>null;
  let opened=0,stopped=false,loaded;
  YG.navGo=()=>opened++;YG.esCss=noop;YG.state.data=d;YG.state.view='comps';
  YG.loadMod=(_,done)=>loaded=done;
  document.click({target:{closest:()=>({dataset:{chcomp:'리그'}})}});
  YG.state.data={...d,season:'다음'};loaded();assert.equal(opened,0);
  YG.state.data=d;m.open({comp:'리그'});assert.equal(opened,1);
  YG.state.data={...d,club:'다른 구단'};
  dialog.onclick({target:{closest:()=>({dataset:{mcsel:'report'}})},stopPropagation:()=>stopped=true});
  assert.equal(stopped,true);
}
console.log('matchlinks71 ok');
