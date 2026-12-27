'use strict';
// Exercise the real main-window producer without a note, caption or goal WebView.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const folder = process.argv[2] || 'ai/SeasonRecapAI/live';
async function run() {
  let now = 1800000000000, feed, goal, red, page, other, held = false;
  const m = { home:'North', away:'South', date:'2027-10-20', live:true, time:'60:59', period:'SecondHalf', playing:'True', hs:1, as:1 };
  const d = { club:m.home, liveMatch:{ match:m, infm:true } };
  const id = [m.date, m.home, m.away].join('|'), posts = [];
  let words = ['board','cap'];
  const Y = { mods:{}, state:{}, cleanName:s=>s, mcMinute:()=>61, spoilSc:()=>({wait:held}),
    loadJson:key=>key==='yagobi.cofeed' ? feed : null,
    raceLive:()=>other, cancelledGoal:g=>!!g.cancelled,
    ov3:{gsTrack:()=>goal, gxTrack:()=>red, mcId:()=>id, gsLive:()=>page&&({i:0,pages:[page]})} };
  const storage = new Map([['yagobi.overlay','{"gslive":false,"cap":false,"gstrip":false}']]);
  const ctx = { window:{YG:Y,addEventListener(){}}, TextEncoder, Date:class extends Date {static now(){return now;}},
    setInterval:()=>1, clearInterval(){}, localStorage:{getItem:k=>storage.get(k)??null,
      setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    fetch:async(url,opts={})=>{
      if(opts.method==='POST') { assert.equal(url,'/api/infm/push'); posts.push(JSON.parse(opts.body)); }
      else assert.equal(String(url).split('?')[0],'/api/infm');
      return {ok:true,status:200,json:async()=>({on:true,words})};
    }};
  vm.runInNewContext(fs.readFileSync(path.join(folder,'mod-infm.js'),'utf8'),ctx);
  const api = Y.mods.infm;
  const next = async (dt=1000)=>{now+=dt;api.tick(d);await new Promise(resolve=>setImmediate(resolve));};
  const get = k=>posts.at(-1).items.find(i=>i.id===k);
  const say = (text,props={})=>{feed={id,at:now,ev:{text,...props}};};
  m.live = false;
  await next(0);
  assert.equal(posts.length,0,'no board-only traffic outside the match');
  m.live = true;
  now += 1000;
  goal = {at:now-1200, min:"61'", hs:1, as:1, mean:'동점골', ours:true};
  page = {t:'note',nk:{id:'sample',tag:'주목',t:'경기 이야기',l1:'<em>첫 문장</em>',l2:'다음 문장'}};
  say('수비 뒷공간을 노리세요.');
  await next(0);
  assert.equal(get('strip').ttl,4.8);
  assert.match(get('strip').sub,/61′.*동점골/);
  assert.equal(get('note').lines[0].t,'첫 문장');
  assert.equal(get('note').lines[1].t,'다음 문장');
  assert.equal(get('cap').sub,feed.ev.text);
  const n = posts.length;
  await next();
  assert.equal(posts.length,n,'unchanged data must not republish every second');
  await next(3800);
  assert(!get('strip'),'six seconds from event time, even after late poll');
  red={kind:'red',at:now,ours:false,min:'62′',who:'Wang',n:10};
  await next();
  assert.match(get('strip').sub,/상대 퇴장.*Wang.*10명/);
  say('부상 경고',{tipId:'inj:10',tone:'r',nx:'상태 확인'});
  m.playing='False'; await next(); assert(!get('cap'),'wait during a stoppage');
  m.playing='True'; await next(7000);
  assert(get('cap').urgent); assert.equal(get('cap').ttl,6); assert.match(get('cap').sub,/상태 확인/);
  say('일반'); await next(); assert(get('cap').urgent);
  await next(5000); assert.equal(get('cap').sub,'일반');
  say('다른 경고',{tipId:'card:11',tone:'r'});await next();
  assert.equal(get('cap').sub,'일반','cap-read-v1: the line being read stays');await next(6000);
  assert(!(get('cap')||{}).urgent,'45 s global cooldown'); assert.equal(get('cap').sub,'다른 경고','said as an ordinary line instead (cap-urgent-keep-v1)');
  await next(46000);say('같은 부상',{tipId:'inj:10',tone:'r'});await next();
  assert(!(get('cap')||{}).urgent,'300 s per risk'); assert.equal(get('cap').sub,'같은 부상');
  say('추가 경고',{tipId:'card:11',tone:'r'});await next();assert(!get('cap').urgent,"cap-read-v1: even an urgent line waits 1.2 s");await next(1500);
  assert(get('cap').urgent);
  await next(6000);assert(!get('cap'),'no urgent replay as a plain caption');
  say('이전 경기');feed.id='old';await next();assert(!get('cap'));
  say('잘못된 득점',{goal:{id,ours:true,n:2,cancelled:true}});await next();assert(!get('cap'));
  goal={at:now,min:'64′',var:true,hs:1,as:1};await next();
  assert.match(get('strip').sub,/득점 취소/);assert.equal(get('strip').goalPin,false);
  held=true;await next();assert(!get('strip'),'respect spoiler delay');
  held=false;other={race:'우승',nk:{id:'othergoal',tag:'타구장',l1:'East 2–1 West'}};
  await next();assert.equal(get('note').sub,'우승 경쟁');assert(get('note').major);
  words=['note','othergoal','coin'];await next();assert.equal(posts.at(-1).items.length,0);
  words=['cap'];say('비서만');await next();assert.deepEqual(posts.at(-1).items.map(x=>x.id),['cap']);
  const last = posts.length;
  await next(6500);
  assert.equal(posts.length,last,'a quiet assistant has no six-second heartbeat');
  await next(7500);assert(!get('cap'));
  m.replay=true;say('다시 보기');await next();assert(!get('cap'));
  console.log('ov_one_push PASS '+folder+' (caption, urgent, cooldown, VAR, strip, spoiler, note, other goal, retired keys)');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
