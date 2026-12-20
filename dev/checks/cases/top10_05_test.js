'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const bradford = require('../../livetest/live_desk8_bfd.json');
for (const edition of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  const file = path.resolve(__dirname, '../../..', edition, 'live/mod-shop2.js');
  const key = 'big.museum', data = {...bradford};
  const wallet = {ret4:1,own:{},earned:3200000,spent:150000,log:[]};
  const shop = {__x:{shop:()=>wallet, CUR:{per:1000}, hide:{}, hideIt:{}, noPay:()=>false, noBuy:()=>!!data.archive,
    item:()=>['museum','클럽 박물관 한 칸',30000000],bridge:{family:()=>false,key:()=>'mock'}}};
  const window = {YG:{mods:{},shop,state:{data}},addEventListener(){}};
  // Reach private helpers inside a disposable VM, without a public test API in the app.
  const code = fs.readFileSync(file,'utf8').replace(/\}\)\(\);\s*$/, 'window.test={pacePlan,paceDialog};})();');
  vm.runInNewContext(code, {window,location:{search:''},ResizeObserver:class {}}, {filename:file});
  const {pacePlan,paceDialog} = window.test;
  const q = shop.shop2.quote(key);
  const render = mode => paceDialog({mode},{...q,name:'클럽 박물관 한 칸'},q.wallet);
  const calc = (log,remain=3) => pacePlan(log,1000,q.due,q.wallet,remain);
  assert.equal(q.wallet,3050);
  assert.equal(q.due,18000); // The original catalog price was 30,000.
  assert.deepEqual(Array.from(calc().rows,r=>[r.rate,r.games,r.balance,r.example]),
    [[875,18,5675,true],[737,21,5261,true],[240,63,3770,true]]);
  const html = render(1);
  assert.match(html,/12,739 Y/);
  assert.match(html,/위건 홈.*레스터 원정.*카디프 홈/);
  assert.match(render(0),/12,325 Y/);
  assert.match(render(2),/14,230 Y/);
  const direct = {total:800000,don:90000}, quick = {total:200000,qr:1};
  const log = [null,{total:null},{total:-10},{total:9000000,fix:1},{total:8000000,pot:1},
    {total:8000000,source:'gift'},direct,direct,direct,direct,quick,quick];
  assert.deepEqual(Array.from(calc(log).rows,r=>r.example),[false,true,true]);
  log.push(quick);
  assert.deepEqual(Array.from(calc(log).rows,r=>[r.rate,r.games,r.example]),
    [[800,19,false],[543,28,false],[200,75,false]]);
  assert.equal(calc([{total:0},{total:0},{total:0}]).rows[0].games,null);
  assert.equal(calc(log,null).rows[0].balance,null);
  assert.equal(calc(log,0).rows[0].balance,3050);
  assert.equal(pacePlan(log,1000,3000,3050,3).rows[1].games,0);
  wallet.shop2Deal={key,day:data.gameDate,price:15000};
  assert.equal(shop.shop2.quote(key).due,15000);
  data.next=[{league:false,date:'2029-04-22',opp:'컵 경기'},{league:true,date:'2029-04-27',opp:'<bad>'}];
  assert.doesNotMatch(render(1),/컵 경기|<bad>/);
  assert.match(render(1),/&lt;bad&gt;/);
  data.status={};assert.match(render(1),/리그 일정 미확인/);
  assert.equal(wallet.spent,150000);
  console.log(edition+' · top10 05 ok');
}
