// node dev/checks/actual_positions_test.cjs — synthetic boards, no server or game.
'use strict';
const assert = require('node:assert/strict'), vm = require('node:vm');
const fs = require('node:fs'), path = require('node:path');
const tick = () => new Promise(ok => setImmediate(ok));
const make = (club, date) => ({club, season:'2028/29', career:club+'|test', gameDate:date});
const data = make('우리','2029-04-21');
const hot = {hot:true,n:2,no:3,role:'왼쪽 풀백',pos:'LB',x:.04,y:.28,bx:.12,by:.20,forward:8,right:-5,line:'왼쪽 풀백 <선수> · 9.4m 앞·바깥쪽'};
const tactic = {ip:'4-2-3-1',oop:'4-2-3-1',ti:{TacticWidth:'매우 넓게',SupportingRuns:'양쪽 측면 오버랩',DefensiveLine:'높게'}};
const board = {form:'4-2-3-1-123',forms:[{id:'4-2-3-1-123',label:'4-2-3-1',n:3}],n:3,phase:'att',rows:[hot,hot]};
const response = (d,b) => ({ok:true,json:async()=>({...b,career:d.career,club:d.club,season:d.season,day:d.gameDate})});
async function test(edition) {
  const Y = {mods:{},state:{data,view:'tactic'},esc:s=>s.replaceAll('<','&lt;').replaceAll('>','&gt;')};
  const node={innerHTML:'',querySelector(){return null;}}, handlers={}, calls=[];
  const document={createElement:()=>({}),head:{appendChild(){}},addEventListener:(k,f)=>handlers[k]=f,querySelector:()=>node};
  const fetch = url=>new Promise(resolve=>calls.push({url,resolve}));
  const src=fs.readFileSync(path.join(__dirname,'../..',edition,'live/mod-actualpositions.js'),'utf8');
  vm.runInNewContext(src,{window:{YG:Y},document,fetch});
  const html=(t=tactic)=>Y.mods.actualpositions.html(Y.state.data,()=>t,(k,v)=>v);
  assert.equal(calls.length,0);
  html(); html(); assert.equal(calls.length,1);
  assert.match(calls[0].url,/range=five&phase=att/);
  calls[0].resolve(response(data,board)); await tick();
  const first=html();
  assert.match(first,/&lt;선수&gt;/); assert.doesNotMatch(first,/<선수>/);
  assert.equal((first.match(/오버랩을 끄면/g)||[]).length,1);
  assert.match(first,/공격 폭을 좁히면/);
  for (const t of [null,{...tactic,ip:'3-5-2'},{...tactic,ti:{TacticWidth:42}}])
    assert.doesNotMatch(html(t),/ap-tips/);
  html();
  function toggle(k,value) {
    const el={dataset:{ap:k},value,closest:()=>true};
    handlers[k==='form'?'change':'click']({target:{closest:()=>el}});
  }
  toggle('phase','def');
  assert.match(calls[1].url,/phase=def&form=4-2-3-1-123/);
  toggle('range','season');
  assert.match(calls[2].url,/range=season&phase=def&form=$/);
  calls[2].resolve(response(data,{...board,phase:'def'}));await tick();
  calls[1].resolve(response(data,board));await tick();
  assert.match(node.innerHTML,/수비 라인을 내리면/);
  assert.doesNotMatch(node.innerHTML,/오버랩을 끄면/);
  toggle('form','3-5-2-456');
  assert.match(calls[3].url,/form=3-5-2-456/);
  calls[3].resolve(response(data,{...board,rows:[]})); await tick();
  assert.match(node.innerHTML,/조건에 맞는 평균 위치가 없어요/);
  Y.state.data=make('다른 팀',data.gameDate);html();
  calls[4].resolve(response(data,board));await tick();
  assert.doesNotMatch(node.innerHTML,/선수&gt;/);
  assert.match(node.innerHTML,/다시 보기/);
  toggle('retry','');calls[5].resolve(response(Y.state.data,{forms:[],rows:[]})); await tick();
  assert.match(node.innerHTML,/선발 11명/);assert.doesNotMatch(node.innerHTML,/<svg/);
  console.log(edition,'actual position UI PASS');
}
(async()=>{for(const edition of ['ai/SeasonRecapAI','basic/SeasonRecap'])await test(edition);})()
.catch(e=>{console.error(e);process.exitCode=1;});
