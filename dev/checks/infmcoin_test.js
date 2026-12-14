// node dev/checks/infmcoin_test.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
for (const edition of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  const live = path.resolve(__dirname,'../..',edition,'live');
  let time = 100000, cash = 1573, own = false;
  const entries = new Map(), listeners = {}, y = {mods:{},careerKey:d=>d.saveId,shop:{
    wallet:()=>cash,eq:()=>'fire',owns:()=>own
  }};
  const storage = {getItem:k=>entries.get(k)||null,setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)};
  const window = {YG:y,addEventListener:(k,f)=>(listeners[k] ||= []).push(f)};
  const context = {window,Date:{now:()=>time},localStorage:storage};
  const get = n=>fs.readFileSync(path.join(live,'mod-'+n+'.js'),'utf8');
  assert.match(get('infm'),/S\.on && hasWord\('coin'\).*?Y\.loadMod\('infmcoin'\)/);
  vm.runInNewContext(get('infmcoin'),context);
  const api = y.mods.infmcoin, m = {date:'2026-01-01',home:'홈',away:'원정',live:true};
  const d = {saveId:'s1',club:'홈',liveMatch:{match:m}}, words = ['coin','-coinflash'];
  const poll=()=>api.data(d,time,words), ack=p=>api.ack(p,time);
  const evt=(key,n,extra={})=>{
    const lease=JSON.parse(storage.getItem('yagobi.infm.coin.scope'));
    const p={...lease,key,at:time,ev:{k:'don',who:'팬',n,mn:41,q:'좋아요',...extra}};
    listeners['yagobi:infmcoin'][0]({detail:p}); listeners.storage[0]({key:'yagobi.infm.coin.event',newValue:JSON.stringify(p)});
  };
  let p=poll(); assert.equal(p.w,1573); assert.equal(p.dw,0); assert.equal(p.skin,''); assert.equal(p.opt.flash,0); ack(p);
  own=true; p=poll(); assert.equal(p.w,undefined); assert.equal(p.skin,'fire');
  evt('a',1);evt('b',19);evt('c',5);assert.equal(poll().ev.length,0);
  time+=9999;assert.equal(poll().ev.length,0);time++;
  p=poll();assert.equal(p.ev.length,1);assert.equal(p.ev[0].n,25);assert.equal(p.ev[0].who,'후원 3건');
  assert.equal(poll().ev[0].id,p.ev[0].id);ack(p);assert.equal(poll().ev.length,0);
  evt('d',499);evt('e',500);p=poll();assert.equal(p.ev[0].k,'don');assert.equal(p.ev[1].k,'bigdon');
  assert.ok(p.ev[0].id<p.ev[1].id);assert.equal(p.w,undefined);ack(p);evt('e',500);assert.equal(poll().ev.length,0);
  storage.setItem('yagobi.spoil','3');evt('f',21);cash+=30;assert.equal(poll().w,undefined);
  time+=2999;assert.equal(poll().ev.length,0);time++;p=poll();assert.equal(p.ev.length,1);assert.equal(p.dw,30);ack(p);
  storage.removeItem('yagobi.spoil');evt('expiry',30);time+=30000;assert.equal(poll().ev.length,0);
  for(let i=0;i<10;i++)evt('burst'+i,20+i);p=poll();assert.equal(p.ev.length,8);assert.equal(p.ev[0].n,22);ack(p);
  storage.setItem('yagobi.spoil','ft');evt('ticket',120,{k:'ybet',hits:2,of:3,mn:-1});
  assert.equal(poll().ev.length,0);m.live=false;m.done=true;p=poll();assert.equal(p.ev[0].hits,2);assert.equal(p.ev[0].mn,-1);ack(p);
  m.replay='True';assert.equal(poll().clear,true);assert.equal(storage.getItem('yagobi.infm.coin.scope'),null);
  delete m.replay;assert.equal(poll()?.ev,undefined);m.done=false;m.live=true;d.club='다른 팀';assert.equal(poll()?.ev,undefined);
  d.club='홈';d.archive=true;assert.equal(poll()?.ev,undefined);delete d.archive;storage.removeItem('yagobi.spoil');
  poll();evt('old',50);d.saveId='s2';p=poll();assert.equal(p.ev.length,0);assert.equal(p.dw,0);ack(p);
  evt('unsafe',100,{q:'승리 확률 78%',who:'1,000원'});p=poll();assert.equal(p.ev[0].q,'');assert.equal(p.ev[0].who,'');
  api.stop();assert.equal(storage.getItem('yagobi.infm.coin.scope'),null);
  console.log('PASS '+edition+' grouping, boundaries, scoped delivery, dedup, retries, TTL, cap, spoiler, wallet and filters');
}
