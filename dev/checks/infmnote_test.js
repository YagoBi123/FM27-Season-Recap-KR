// node dev/checks/infmnote_test.js [--examples]
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const fs = require('node:fs');
const load = ed => fs.readFileSync(path.resolve(__dirname, '../..', ed, 'live/mod-infm.js'), 'utf8');
const ai = load('ai/SeasonRecapAI'), basic = load('basic/SeasonRecap');
assert.equal(ai, basic);
const plain = obj => JSON.parse(JSON.stringify(obj));
const clean = item => {
  const json = JSON.stringify(item);
  assert.ok(Buffer.byteLength(json) <= 2048);
  assert.doesNotMatch(json, /확률|승률|probab|win[\s_-]*(prob|chance)|:null|:\[\]/i);
  assert.ok(!item.tiles || (item.tiles.length<=3 && item.tiles.every(t => t.l.length<=6 && t.v.length<=7)));
  return item;
};

async function run(source, print) {
  const storage = new Map(), posts = [];
  let clock=100000, perfReads=0, pageReads=0, wait=false;
  const m = {home:'Ipswich',away:'Bradford',mineHome:false,live:true,date:'2026-01-17',time:'67',period:'SecondHalf'};
  const d = {club:'Bradford',liveMatch:{match:m},squad:[{id:42,name:'Ben Marshall'}]};
  const hero = {id:'fjstar2',tag:'주인공',t:'후반 주인공',g:'<img src="/img/face/42" title="Ben Marshall">',
    l1:'<em>Marshall</em> 평점 8.2 · 시즌 평균 7.3',l2:'1골 · 키패스 3 · 슈팅 4 · 패스 81%'};
  const record = {id:'fjclub',tag:'구단 기록',t:'구단 레전드 도전',g:hero.g,
    l1:'<em>Marshall</em> 구단 통산 10골 · 역대 2위',l2:'1위 Hall (12골)까지 2골'};
  const race = {t:'race',l1:'xG 흐름 · 기회는 우리가 더 많아요', l2:'xG <b>1.90</b> : 0.60',
    race:{pts:[[0,0,0],[10,0.2,0.1],[20,0.5,0.1],[30,0.9,0.3],[45,1.3,0.5],[67,1.9,0.6]]}};
  const sh={pages:[{t:'stat'},{t:'note',nk:hero},{t:'note',nk:record},race,{t:'flow'}],i:1,tm:{th:'입스위치'}};
  const games=[6.9,7,7.4,6.5,7.1,6.8,6].map(r=>({ps:[{n:'Ben Marshall',r}]}));
  games.unshift({multi:true,ps:[{n:'Ben Marshall',r:10}]},{date:m.date,ps:[{n:'Ben Marshall',r:9.9}]});
  const Y={mods:{},cleanName:s=>String(s).trim(), lastName:s=>s.split(' ').pop(),spoilSc:()=>({wait}),
    ov3:{gsLive:(d,t,mode)=>{assert.equal(mode,'infm');pageReads++;return sh;}},
    perfAll:()=>{perfReads++;return {games};}};
  const ctx={window:{YG:Y,addEventListener(){}},document:{addEventListener(){}},TextEncoder,
    Date:{now:()=>clock},setInterval:()=>1,clearInterval(){},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    fetch:async(url,req)=>{
      if(url==='/api/infm')return {ok:true,json:async()=>({on:true,words:['note']})};
      assert.equal(url,'/api/infm/push');assert.ok(Buffer.byteLength(req.body)<=64000);
      posts.push(JSON.parse(req.body));return {ok:true};
    }};
  vm.runInNewContext(source.replace('Y.mods.infm = { tick: tick };','Y.mods.infm = { tick: tick, build: pnBuildItem, collect: collectNotes };'),ctx);
  const api=Y.mods.infm;
  async function tick(dt=1100){clock+=dt;api.tick(d);await new Promise(r=>setImmediate(r));}
  const last=()=>posts[posts.length-1].items.find(x=>x.id==='note');
  await tick();
  const h=clean(last());
  assert.deepEqual([h.title,h.sub,h.img,h.lines],['주인공 · 후반 주인공',"67'",'face:Ben Marshall',
    [{t:'Marshall 평점 8.2 · 시즌 평균 7.3',s:'accent',b:true},{t:hero.l2,s:'dim',b:false}]]);
  assert.deepEqual([h.ck,h.rt,h.pg,h.gfx],['hero',8.2,'2/5',{k:'form',v:[6.8,7.1,6.5,7.4,7,6.9,8.2]}]);
  assert.deepEqual(h.tiles,[{l:'골',v:'1'},{l:'키패스',v:'3'},{l:'슈팅',v:'4'}]);
  const collected=[];api.collect(d,clock+949,collected);assert.equal(pageReads,1);
  api.collect(d,clock+950,collected);assert.equal(pageReads,2);assert.equal(collected[0],collected[1]);
  await tick();assert.equal(perfReads,1);
  sh.i=2;await tick();const r=clean(last());
  assert.deepEqual([r.ck,r.pg,r.title,r.img,r.lines[1].t],['record','3/5','구단 기록 · 구단 레전드 도전',h.img,record.l2]);
  assert.deepEqual(r.gfx,{k:'bars',rows:[{l:'Hall',n:12},{l:'Marshall 지금',n:10,me:1}]});
  sh.i=3;storage.set('yagobi.ovnote.hb',clock);storage.set('yagobi.ovnote.cur',JSON.stringify({at:clock,key:'nk:fjclub',nk:record}));
  await tick();const x=clean(last());
  assert.deepEqual([x.ck,x.pg,x.big,x.gfx.k,x.gfx.bl],['xg','4/5','1.9 : 0.6','line','입스위치']);
  assert.deepEqual(x.gfx.a,[0,.2,.5,.9,1.3,1.9]);assert.deepEqual(x.gfx.b,[0,.1,.1,.3,.5,.6]);
  if(print)console.log(JSON.stringify([h,r,x]));
  wait=true;await tick();assert.equal(last(),undefined);wait=false;
  sh.i=2;await tick();assert.equal(last().pg,'3/5');
  const build = raw=>plain(api.build(d,m,raw));
  const large=clean(build({...race,race:{pts:Array.from({length:76},(_,i)=>[i,i/10,i/100])}}));
  assert.equal(large.gfx.a.length,12);assert.equal(large.gfx.b.length,12);
  assert.equal(large.gfx.b[0],0);assert.equal(large.gfx.b[11],.75);
  assert.ok(!build({...race,race:{pts:[[1,null,0],[2,1,1]]}}).gfx);
  for(const bad of ['승리 확률','승률','동점 확률','WIN PROB','Probability','win chance'])
    assert.equal(build({nk:{...hero,l1:bad}}),null);
  assert.equal(clean(build({nk:{...hero,l2:'승률 10%'}})).lines.length,1);
  assert.equal(clean(build({nk:{...record,l2:'구단 통산 25골까지 1골'}})).gfx.rows[0].n,25);
  assert.equal(clean(build({nk:{...record,l2:'Hall와 공동 1위 · 한 골이면 단독'}})).gfx.rows[0].n,10);
  assert.equal(clean(build({nk:{...record,l2:'1부 최다 14골 · 작년 최다 9골'}})).gfx.rows[2].n,9);
  games.length=0;const short=clean(build({nk:{...hero,l2:''}}));assert.ok(!short.gfx&&!short.tiles&&!short.pg);
  const other=clean(build({nk:{tag:'리그',t:'기록',l1:'우리 팀 🔵'.repeat(500),l2:'가'.repeat(900)}}));
  assert.equal(other.ck,'other');assert.ok(!other.rt&&!other.gfx&&!other.tiles&&!other.big);
  assert.equal(clean(build({rows:[{n:'Marshall',mn:30,id:42}]})).ck,'other');
  assert.equal(build({nk:{...hero,id:'race',tag:'순위'}}).ck,'other');
  m.period='FT';await tick();assert.equal(last(),undefined);
}
(async()=>{await run(ai,process.argv.includes('--examples'));await run(basic,false);console.log('PASS hero, record, xG, legacy, limits, cache, hold and fallback (AI + basic)');})().catch(e=>{console.error(e);process.exitCode=1;});
