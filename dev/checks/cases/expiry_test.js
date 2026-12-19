'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const data=require('../../livetest/live_desk8_bfd.json');
for(const live of ['basic/SeasonRecap','ai/SeasonRecapAI']){
  global.window={YG:{mods:{},posName:x=>x==='DMCL'?'CDM':x,esc:String,esCss(){}}};
  const events={};
  global.document={addEventListener(k,handler){events[k]=handler}};
  window.YG.state={data};
  require(path.resolve(__dirname,'../../..',live,'live/mod-expiry.js'));
  const {calculate,panel}=window.YG.mods.expiry;
  const base=calculate(data), date=base.date;
  assert.deepEqual([date,base.count,base.expired],['2029-06-30',7,2]);
  const g=base.groups[0];
  assert.deepEqual([g.pos,g.due,g.total,g.pct.toFixed(1)],['CB',1815,2040,'89.0']);
  for(const [kept,mins,pct] of [[[1019],1030,'50.5'],[['1019',1002],500,'24.5']]){
    const cb=calculate(data,date,kept).groups[0];
    assert.deepEqual([cb.remaining,cb.remainingPct.toFixed(1)],[mins,pct]);
  }
  assert.equal(calculate(data,'2029-01-31').date,null);
  assert.equal(calculate({}).date,null);
  assert.equal(calculate({...data,gameDate:'2029-02-30'}).date,null);
  const [a,b,c]=data.squad.filter(x=>x.pos==='CB'&&x.contract===date);
  const test=(...squad)=>calculate({gameDate:date,squad}).groups[0];
  const partial=test({...a,minutes:null},b,{...c,loanedIn:true});
  assert.deepEqual([partial.missing,partial.total,partial.due],[1,b.minutes,b.minutes]);
  assert.equal(test({...a,minutes:0}).pct,null);
  assert.equal(test({...a,minutes:0,apps:2}).remaining,null);
  assert.equal(test({...a,minutes:0,apps:0}).remaining,0);
  assert.equal(test({...a,minutes:null}).remaining,null);
  assert.equal(test({...a,minutes:null},{...b,minutes:0,apps:0}).remaining,null);
  assert.equal(test({...a,minutes:null},{...b,minutes:0,apps:0},{...c,contract:'2031-07-01'}).pct,null);
  assert.equal(test({...a,wageText:''}).players[0].wage,'£9,000');
  assert.equal(test({...a,pos:''}).pct,null);
  assert.equal(test(a,{...a}),undefined);
  assert.match(panel(data),/1,815분.*2,040분.*89.0%/);
  assert.doesNotMatch(panel(data),/p\/w/);
  const root={querySelectorAll:()=>[],querySelector:()=>null};
  const act=(type,dataset,value)=>events[type]({type,target:{closest:()=>({dataset,value,closest:()=>root})}});
  act('click',{exKeep:'1019'});
  assert.match(root.innerHTML,/1,030분 \(50.5%\)/);
  assert.doesNotMatch(panel({...data,archive:true}),/1명 잔류 가정/);
  panel(data);
  act('change',{exDate:''},'2031-01-31');
  assert.match(root.innerHTML,/2031-01-31" selected/);
  assert.match(panel(null),/게임 날짜/);
}
console.log('expiry OK');
