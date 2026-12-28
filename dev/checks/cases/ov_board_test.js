'use strict';
// Real main-window producer with a deterministic timer, no game and no network.
const assert = require('node:assert/strict');
const path = require('node:path'), fs = require('node:fs'), vm = require('node:vm');
async function run(live) {
  let now = 1890000000000, words = ['board','cap'], hold = false, fail = false;
  let feed = null, red = null, paused = false, reads = 0;
  const store = new Map(), posts = [], chatKey = 'yagobi.capchat.v1';
  const m = {home:'South', away:'North', date:'2027-10-21', mineHome:false, live:true, playing:'True',
    time:'60:58', period:'SecondHalf', hs:1, as:1, hcol:'#a04', acol:'#174eb5'};
  const mid = [m.date,m.home,m.away].join('|');
  const d = {club:m.away,squad:[],liveMatch:{infm:true,match:m}};
  const fixture = [
    {t:'stat',mid:{a:1.29,b:.69,k:'기대 득점',cells:[{k:'슈팅',a:10,b:6},{k:'유효',a:4,b:2},{k:'점유',a:57,b:43,u:'%'}]}},
    {t:'rank',l1:'이대로 끝나면 <b>3위</b>',chips:[{k:'이기면',v:'2위'},{k:'비기면',v:'3위',on:1}],rows:[{pos:3,team:'North',pts:44,me:true}]},
    {t:'flow',mo:[null,.1,-.2,0],bar:{a:'<small>슈팅</small> 3',b:'<small>슈팅</small> 2',k:'최근 10분 · <b>팽팽해요</b>'}},
    {t:'other',rows:[{h:'E',a:'West',hs:2,as:0,hcol:'rgb(255, 80, 40)',tm:'59′'}]},
    {t:'card',rows:[{n:'Lee',mn:32,pos:'CB'}]},
    {t:'stake',chips:[{k:'이기면',v:'4연승',on:true},{k:'비기면',v:'7경기 무패'}]},
    {t:'half',bar:{a:'슈팅 2',b:'슈팅 1',k:'후반만 보면',seg:[2,0,1]}},
    {t:'race',race:{pts:[[1,0,.1],[2,.3,.2]]},v:'앞서요',s:'xG'},
    {t:'note',nk:{id:'sample',tag:'이야기',l1:'<b>우리 팀 이야기</b>',l2:'시즌 기록'}}
  ];
  const page = {tm:{us:'North',th:'South',cu:'#174eb5',ct:'rgb(215,36,67)'},i:8,pages:fixture};
  const Y = {mods:{},state:{},cleanName:s=>s,mcMinute:()=>61,spoilSc:()=>({wait:hold}),
    loadJson:k=>k==='yagobi.cofeed'?feed:null, ov3:{mcId:()=>mid,gsTrack:()=>null,gxTrack:()=>red,gsLive:()=>{
      reads++; return paused ? null : page;
    }}};
  const ctx = {window:{YG:Y,addEventListener(){}},Date:class extends Date{static now(){return now;}},
    TextEncoder,setInterval:()=>1,clearInterval(){},
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    fetch:async(url,opts={})=>{
      if (url==='/api/infm/push') {
        assert(Buffer.byteLength(opts.body)<64000);posts.push(JSON.parse(opts.body));return {ok:!fail};
      }
      assert.equal(String(url).split('?')[0],'/api/infm');
      return {ok:true,status:200,json:async()=>({on:true,words,capChatUntil:words.includes('capchat')?now+2200:0})};
    }};
  vm.runInNewContext(fs.readFileSync(path.join(live,'mod-infm.js'),'utf8'),ctx);
  const step=async(ms=1000)=>{now+=ms;Y.mods.infm.tick(d);await new Promise(r=>setImmediate(r));};
  const get=id=>posts.at(-1)?.items.find(o=>o.id===id);
  const chat=()=>JSON.parse(store.get(chatKey)||'null');
  const speak=(text,extra={})=>{feed={id:mid,at:now,ev:{text,...extra}};};
  m.live=false;await step();assert.equal(reads,0);assert.equal(posts.length,0);
  m.live=true;await step();
  const card=k=>get('board').cards.find(c=>c.k===k);
  assert.equal(get('board').mid,mid);assert(get('board').cards.length<=5,'board-fm-v1: a short turn');
  assert.equal(card('stat').top,'North / South');assert.equal(card('stat').a,'1.29');
  assert.equal(card('stat').c2,'#d72443');assert.equal(card('stat').rows[0].p,57);
  assert.equal(card('stat').rows[2].b,'2');assert(card('rank').rows[0].on);
  assert.equal(card('flow').bars[2],-100);assert.equal(card('flow').a,'3');
  // board-fm-v1: by match time. At 60′ the other ground rides on the rank card, xG flow is folded into the flow card,
  // and from 60′ the booked and tired men share one card.
  assert(card('rank').sub.includes('타구장'));assert(!card('other') && !card('race'));
  assert.equal(card('stake').key,'tired');assert.equal(card('stake').tag,'선수 상태');
  assert.equal(get('note').lines[0].t,'우리 팀 이야기');
  assert(!JSON.stringify(get('board')).includes('<'));
  const n=posts.length;
  page.i=4;await step();page.i=7;await step(6000);
  assert.equal(posts.length,n,'no duplicate booking or xG note or idle heartbeat for board');
  speak('모의 조언');await step();
  assert(get('cap') && !chat());assert(posts.at(-1).boardSame && !get('board'));
  page.pages=structuredClone(fixture);page.pages[0].mid.a=1.72;
  fail=true;await step();assert.equal(card('stat').a,'1.72');
  fail=false;await step();assert.equal(card('stat').a,'1.72','repeat full data after transport failure');
  hold=true;await step();assert(!get('board') && !posts.at(-1).boardSame);
  hold=false;await step();assert(get('board'));
  red={at:now,min:'62′',kind:'red',ours:true,who:'Lee',n:10};await step();assert.equal(get('strip').ttl,5);
  await step(5000);assert(!get('strip'));
  words=['board','capchat'];speak('첫 채팅');await step();assert.equal(chat().text,'첫 채팅');assert(!get('cap'));
  assert.equal(chat().mid,mid);assert(chat().until-now===2200);
  speak('부상 경고',{tipId:'inj:10',tone:'r',nx:'상태 확인'});await step();
  assert.equal(chat().text,'첫 채팅','cap-read-v1: a line on show keeps its first 1.2 s, an urgent one waits');await step();
  assert(chat().urgent && !get('cap'));
  speak('새 일반');await step();assert(chat().urgent && !get('cap'));
  words=['board','cap'];await step();assert(!chat() && get('cap').urgent && get('cap').ttl<=3);
  await step(3000);assert.equal(get('cap').sub,'새 일반');
  words=['capchat'];await step();assert(!get('cap') && !get('board') && chat());
  const prev=reads;await step();assert.equal(reads,prev,'no deck production with the board switched off');
  m.replay=true;await step();assert(!chat());m.replay=false;
  words=['board'];paused=true;await step();assert(!get('board'));
  paused=false;await step();assert(get('board'));
  m.live=false;await step();assert(!get('board') && !get('strip') && !chat());
  console.log('PASS',live,'8 card types + story, away colours, changed deck only, retry, spoil, strip, priority, chat lease, replay and end');
}
run(process.argv[2]||'ai/SeasonRecapAI/live').catch(e=>{console.error(e);process.exitCode=1;});
