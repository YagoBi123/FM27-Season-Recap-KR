'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const data=require('../../livetest/live_desk8_bfd.json');
for(const dir of ['ai/SeasonRecapAI','basic/SeasonRecap']){
  const Y={mods:{}};
  global.window={YG:Y};
  require(path.resolve(__dirname,'../../..',dir,'live/mod-rosterwalk.js'));
  const {legacy,key,available}=Y.mods.rosterwalk;
  const a=data.squad.find(p=>p.number===10),b=data.squad.find(p=>p.number===12),c=data.squad.find(p=>p.number===18);
  const snapshot=[b,a,c].map(key);
  assert.deepEqual(available(snapshot,[a,c,b]),[b,a,c]);
  assert.deepEqual(available(snapshot,[a,c,{...b,name:'Other'}]),[a,c]);
  assert.deepEqual(available(snapshot,[a,c,b,{...b}]),[a,c]);
  const players=[{name:'A',id:2},{name:'A',id:1},{name:'B'}];
  const table={tHead:{rows:[{cells:[{dataset:{k:'name'}},{dataset:{k:'contract'}}]}]},querySelector:()=>null};
  const row={closest:()=>table,parentNode:{querySelectorAll:()=>players.map(p=>({dataset:{pid:p.name,puid:p.id}}))}};
  const l=legacy(row,1);
  assert.equal(l.tab,1);
  assert.equal(legacy(row,0).tab,0);
  assert.deepEqual(available(l.order,[...players].reverse()),players);
}
console.log('02 roster order, filters, identity and contract context OK (both)');
