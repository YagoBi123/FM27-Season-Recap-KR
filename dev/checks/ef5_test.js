// node dev/checks/ef5_test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const src = fs.readFileSync(path.resolve(process.argv[2] || path.resolve(__dirname,'../../ai/SeasonRecapAI/live'), 'mod-tactic.js'), 'utf8');
const code = src.slice(src.indexOf('  var FM_PI_GROUP'), src.indexOf('  // ── 비서 추천 3'));
const r = { fmI:0, s:{id:'AM_L',k:'W',lab:'왼쪽'}, r:{ip:'n_w',oop:'n_w'},cur:{pl:{attrs:{Dribbling:16,Crossing:16,LongShots:15}}} };
let count=0;
const v = { FMT:{}, C0:()=>({pi:true}), esc:x=>x, Y:{state:{data:{}}}, fetch:()=>{count++;return Promise.resolve({ok:true,json:()=>({ok:true,slots:[{i:0,ip:{0:true,1:false},oop:{0:false,1:true}}]})})} };
vm.runInNewContext(code, v);
const words = row=>Array.from(v.piFor(row),pair=>pair[0]);
v.piRead({}); assert.equal(count,0); assert.equal(v.piPicker(r),'');
assert.deepEqual(words(r),['더 자주 드리블','더 자주 크로스']);
v.FM_PI_GROUP={'더 자주 드리블':['ip',0],'더 자주 크로스':['ip',1]};
v.piRead({liveMatch:{match:{live:true}}}); assert.equal(count,0);
v.piRead({}); assert.equal(count,1);
setImmediate(()=>{
 assert.deepEqual(words(r),['더 자주 크로스','중거리 슛 더 자주']);
 assert.deepEqual(words({...r,fmI:1}),['더 자주 드리블','더 자주 크로스']);
 assert.match(v.piPicker(r),/data-tlpi="0"/);
 const el={getAttribute:()=>0,value:'더 자주 드리블',nextElementSibling:{}};
 v.piCheck(el); assert.match(el.nextElementSibling.innerHTML, /<svg.*<\/svg>FM에서 못 고름/); assert(!el.nextElementSibling.innerHTML.includes('🔒'));
 v.FM_PI_GROUP[el.value]=['oop',0]; v.piCheck(el);
 assert.equal(el.nextElementSibling.textContent,'고를 수 있음');
 assert.equal(words(r)[0],el.value);
 v.piCache.slots=null; assert.equal(v.piPicker(r),''); assert.equal(words(r).length,2);
 assert.equal((src.match(/piFor\(r\)/g)||[]).length,3);
 console.log('EF-5 PASS · empty table, no live fetch, slot 0, group 0, phase, manual check, missing answers, both advice paths');
});
