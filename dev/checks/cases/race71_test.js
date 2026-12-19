'use strict';
// Run from anywhere with node dev/checks/cases/race71_test.js. No browser or server.
const assert = require('node:assert/strict');
const d = require('../../livetest/live_desk8_bfd.json');
const original = JSON.stringify(d);
const picks = s => Object.fromEntries(d.next.map((g, i) => [g.date + '|' + g.opp, s[i]]));
for (const live of ['basic/SeasonRecap', 'ai/SeasonRecapAI']) {
  global.window = { YG: { mods: {}, esc: String, esCss() {} } };
  require('../../../' + live + '/live/mod-race.js');
  const {calc, html} = window.YG.mods.race;
  const all = calc(d, picks('WWW'));
  assert.deepEqual([all.state, all.rank, all.me.min, all.me.max], ['safe', 2, 91, 91]);
  const cardiff = p => p.rows.find(x => x.team === d.next[2].opp);
  assert.deepEqual(all.rows.slice(0, 5).map(x => x.max), [92, 91, 90, 85, 83]);
  const draw = calc(d, picks('WWD'));
  assert.deepEqual([draw.state, draw.me.max, cardiff(draw).max, cardiff(draw).rem], ['open', 89, 91, 2]);
  const loss = cardiff(calc(d, picks('WWL')));
  assert.deepEqual([loss.add, loss.min, loss.max], [3, 87, 93]);
  assert.equal(calc(d, picks('W')).me.rem, 2);
  const tie = structuredClone(d);
  Object.assign(tie.table[0], {points: 85, drawn: 1, lost: 14});
  assert.equal(calc(tie, picks('WWW')).state, 'tie');
  const at = (pos, top=false) => ({...d,table:d.table.map(t=>({...t,mine:t.pos===pos,
    zone:top && (t.zone==='up'||t.zone==='playoff')?'europe':t.zone}))});
  assert.equal(calc(at(3,true),picks('WWW')).goal,'우승');
  const single=at(3);
  single.table[1].zone='playoff';
  assert.deepEqual([calc(single).slots,calc(single).goal],[1,'자동 승격']);
  for (const result of ['WWW','LLL']) {
    const po=calc(at(7),picks(result));
    assert.deepEqual([po.goal,po.slots],['플레이오프 진출',6]);
    const stay=calc(at(22),picks(result));
    assert.deepEqual([stay.goal,stay.slots,stay.state],['잔류',21,result==='WWW'?'open':'out']);
    assert.ok(stay.near.some(t=>t.pos===21));
  }
  assert.equal(calc(at(21),picks('WWW')).state,'safe');
  const danger=at(22,true);
  danger.table[20].zone='playoff';
  assert.equal(calc(danger).goal,'승강 플레이오프 회피');
  assert.equal(calc(danger).slots,20);
  const penalty=at(24);
  penalty.table[23].points=-10;
  const bottom=calc(penalty,picks('WWW'));
  assert.deepEqual([bottom.state,bottom.me.max],['out',-1]);
  assert.match(html(penalty,{pick:{}},d.next),/순위표에 나온 값/);
  const done=at(3);
  done.next=[]; done.status={...done.status,remaining:0};
  done.table[1].points=82;
  assert.equal(calc(done).state,'tie');
  assert.equal(calc({...done,phase:'review'}).state,'out');
  assert.equal(calc({...done,phase:'review'}).rank,3);
  const extras=[{...d.next[0],stage:'Promotion Play-off'},{...d.next[0],friendly:true},{...d.next[0],league:false}];
  assert.equal(calc({...d,next:d.next.concat(extras)},picks('WWW')).me.max,91);
  for (const bad of [null, {...d, phase: 'preseason'}, {...d, status: {}}, {...d, next: d.next.concat(d.next[0])},
      {...d, next: d.next.slice(1)}, {...d, table: d.table.map((t,i) => i ? t : {...t, points: null})}]) {
    assert.equal(calc(bad, picks('WWW')).state, 'hold');
  }
  const wi = {pick: picks('WWD'), pin: picks('WWW')};
  assert.match(html(d, wi, d.next), /91점.*89점/);
  assert.match(html(d, {...wi, why: true}, d.next), /고정안 최대/);
  assert.equal(JSON.stringify(d), original);
}
async function renderTests(live) {
  let click, focused, forecast;
  const key = Object.keys(picks('WWW'))[0];
  const W = {dataset:{yplwi:key,r:'W'},focus(){focused='W'}};
  const body = {querySelectorAll:()=>[W],querySelector:()=>W};
  const race = {};
  global.document = {
    getElementById:k=>({'ypl-css':{},'ypl-wib':body,'ypl-race':race})[k],
    querySelector:s=>({focus(){focused=s}}),addEventListener(k,f){if(k==='click') click=f}
  };
  const y=window.YG={state:{data:d},esc:String,esCss(){},mods:{},loadMod:(k,ok,fail)=>fail()};
  const base={mine:true,likely:3,exp:88};
  window.YG_IN=()=>({getSim:()=>[base],simulate:()=>[],predMeSync:r=>{forecast=r}});
  const file='../../../'+live+'/live/';
  delete require.cache[require.resolve(file+'mod-race.js')];
  require(file+'mod-race.js');
  const model=y.mods.race;
  require(file+'mod-plus.js');
  const {whatif,_wi}=y.mods.plus;
  const wait=()=>new Promise(resolve=>setTimeout(resolve,0));
  const hit=(sel,attrs)=>click({target:{closest:s=>s===sel?{getAttribute:k=>attrs[k]}:null}});
  const extra=[7,8,9].map(i=>({...d.next[0],date:'2029-05-0'+i,opp:d.table[i].team,logo:d.table[i].logo}));
  const six=whatif({...d,status:{...d.status,remaining:6},next:d.next.concat(extra)},1);
  assert.equal(six.match(/data-yplwi=/g).length,18);
  assert.match(whatif({...d,phase:'review'},1),/끝났어요/);
  for(const change of [{stage:'Play-off'},{league:false},{friendly:true},{date:'2027-01-01'}])
    assert.doesNotMatch(whatif({...d,next:[{...d.next[0],...change}]},1),/data-yplwi/);
  whatif(d,1);
  await wait();
  assert.match(race.innerHTML,/자동 승격 경우의 수/);
  hit('[data-yplwi]',{'data-yplwi':key,'data-r':'W'});
  await wait();
  assert.equal(focused,'W');
  assert.equal(forecast,base);
  assert.match(body.innerHTML,/선택 전 기준/);
  hit('[data-r71]',{'data-r71':'pin'});
  await wait();
  assert.equal(_wi.pin[key],'W');
  whatif({...d,archive:true},1);
  assert.equal(_wi.pin,null);
  delete y.mods.race;
  whatif(d,1);
  await wait();
  assert.match(race.innerHTML,/다시 시도/);
  y.loadMod=(k,ok)=>{y.mods.race=model;ok()};
  hit('[data-r71]',{'data-r71':'retry'});
  await wait(); await wait(); // repaint starts the load, its callback queues a second repaint.
  assert.match(race.innerHTML,/자동 승격 경우의 수/);
  assert.match(focused,/why/);
  require(file+'mod-schrace.js');
  document.createElement=()=>({});
  document.getElementById=()=>true;
  const box={querySelector:()=>null,insertBefore(el){this.html=el.innerHTML}};
  y.mods.schrace.apply(box,{gameDate:d.gameDate,table:[null],status:{position:1,points:0},
    next:[null,{date:'2028-01-01',opp:'지난 경기'},d.next[0],{friendly:true},{league:false,comp:'FA컵'}],
    recent:[null,{gf:0,ga:0},d.recent[0]]});
  assert.match(box.html,/리그 순위 미확인.*친선 경기.*리그 외 경기.*최근 1경기/);
  assert.doesNotMatch(box.html,/지난 경기<\/b>|컵 경기 · 순위 없음|NaN|undefined/);
  assert.equal(JSON.stringify(d),original);
}
(async()=>{
  for (const live of ['basic/SeasonRecap','ai/SeasonRecapAI']) await renderTests(live);
  console.log('race71 OK');
})().catch(err=>{console.error(err);process.exitCode=1});
