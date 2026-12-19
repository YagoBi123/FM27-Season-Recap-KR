'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const data=require('../../livetest/live_desk8_bfd.json');
for(const live of ['basic/SeasonRecap','ai/SeasonRecapAI']){
  global.window={YG:{mods:{},esc:String,esCss(){},posName:x=>x}};
  require(path.resolve(__dirname,'../../..',live,'live/mod-pitchcare.js'));
  const {inspect,view}=window.YG.mods.pitchcare;
  assert.deepEqual(inspect(data).injured.map(x=>[x.p.number,x.place]),[[7,'in'],[16,'out']]);
  const root={}, ui=view({d:data},root);
  assert.equal(data.lineup.filter(ui.pin).length,1);
  assert.equal(ui.pin({...data.lineup[6],name:'Other'}),'');
  root.pcKey='1006';
  assert.match(view({d:data},root).detail,/Metcalfe.*1,020.*Wright.*275.*Swan.*140.*있음/);
  assert.equal(view({d:{...data,archive:true}},root).detail,'');
  for(const change of [{id:null},{id:123456},{name:'Other'}]){
    const d=structuredClone(data);
    Object.assign(d.lineup[6],change);
    assert.equal(view({d},{}).pin(d.lineup[6]),'');
    assert.equal(inspect(d).injured[0].place,'unknown');
  }
  const d=structuredClone(data);
  d.squad.push({...d.squad[6]});
  assert.equal(view({d},{}).pin(d.lineup[6]),'');
  assert.match(view({d},{}).check,/부상 표시 1명 · 미확인 1명/);
  assert.equal(inspect(d).injured.length,1);
  assert.match(view({d:null},{}).check,/미확인/);
  assert.match(view({d:{}},{}).check,/미확인/);
}
console.log('pitchcare OK');
