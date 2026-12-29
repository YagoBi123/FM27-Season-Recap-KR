#!/usr/bin/env node
// node dev/checks/said7.cjs ai/SeasonRecapAI/live
// 가상의 경기, 시계, 저장소만 쓴다. 앱 초기화 코드와 생성된 번들은 실행하지 않는다.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
if (!process.argv[2]) throw Error('node dev/checks/said7.cjs <live 폴더>');
const live = path.resolve(process.argv[2]);
function read(file) {
  const js = fs.readFileSync(path.join(live,file),'utf8').replace(/\r\n/g,'\n');
  new vm.Script(js,{filename:file});
  return js;
}
const app = read('app.js');
const source = {};
for (const mod of ['relay','chatlive','fanchat','matchday','infm','infmset','chatboard','ovstudio','bcast','coown','cotone','fcstory','fcphase']) {
  source[mod] = read('mod-' + mod + '.js');
}
function appDecl(start) {
  const i = app.indexOf('\n  ' + start);
  assert(i > 0, start);
  for (let j=i+1; (j=app.indexOf('\n',j+1))>0;) {
    try { return new vm.Script(app.slice(i,j)).runInContext(ctx); } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
  }
  throw Error(start);
}
const db = new Map();
const storage = {getItem:k=>db.get(k) ?? null, setItem:(k,v)=>db.set(k,String(v)), removeItem:k=>db.delete(k)};
const Y = {mods:{ovck:{core:{checked:v=>v.on !== false}}},state:{},esc:t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;'),
  cleanName:s=>String(s || '').trim(), loadJson:(k,f)=>db.has(k)?JSON.parse(db.get(k)):f, saveJson:(k,v)=>db.set(k,JSON.stringify(v)),
  loadMod:()=>false, diag:(k,e)=>{throw e;}, data:()=>Y.state.data};
const box = {YG:Y, localStorage:storage, location:{search:''}, document:{getElementById:()=>true,addEventListener(){},querySelector:()=>null},
  addEventListener(){}, setTimeout:()=>1, setInterval:()=>1, clearTimeout(){}, state:Y.state, Math:Object.create(Math)};
box.window = box; box.Math.random=()=>0.37;
const ctx=vm.createContext(box);
function run(code,file) { vm.runInContext(code,ctx,{filename:file,timeout:3000}); }
function expose(k,code) {
  const js=source[k], i=js.lastIndexOf('})();');
  assert(i>0,k);
  run(js.slice(0,i)+'\n'+code+'\n'+js.slice(i),k);
}
box.cleanName=Y.cleanName;
box.mcIncLearned=()=>({});
for (const start of ['var MC_INC_FIXED =','function mcIncKind(','function mcMinute(','function lastName(']) appDecl(start);
for (const f of ['mcIncKind','mcMinute','lastName']) Y[f]=box[f];
expose('relay','window.coPool = CO7;');
run(source.chatlive,'chatlive');
run(source.matchday,'matchday');
expose('infm','window.board = {said7Turn,said7Deck,PN,S,SCORER_UP};');
expose('ovstudio','window.settings={boardCardRows,toggleCard};');
const boardCut=source.chatboard.lastIndexOf('\n  style();');
assert(boardCut>0);
run(source.chatboard.slice(0,boardCut)+'\nwindow.web={pick,cardHtml};})(window.YG);','chatboard');
// 기존 채팅 큐, 조사, 실제 줄 생성까지. 화면 전송과 상점·업적·저장은 생략한다.
const fc=source.fanchat, stop=fc.indexOf('  var FEED_AT = 0;');
assert(stop>0 && stop>fc.indexOf('function emitLine('));
run(fc.slice(0,stop)+'\n'+
  'var FEED_AT=0; function feed(){return true} function paint(){} function stSave(){} function shTitle(){} function shEntry(){} '+
  'function emoFor(){return []} function achAdd(){} function lineKeep(){} function castOn(){return false} '+
  'Y.mods.fanchat={retract7}; window.room={set:c=>{C=c},queueSaid7,CHAT7,fill,emit,startGoal};})();','chat queue');
const api=Y.said7, B=box.board, F=box.room;
const stage={YG:{mods:{}},localStorage:storage,location:{search:'?overlay=1&st=1'}};
stage.window=stage;
vm.runInNewContext(source.chatboard.slice(0,boardCut)+'\nwindow.web={cardHtml};})(window.YG);',stage,{timeout:3000});
assert(api && Y.chatLive && B && F);
for (const file of ['infm','bcast','fanchat']) assert.match(source[file],/Y\.said7\.tick\(d\)/);
assert.match(source.infm,/Y\.said7\.cancel\(m\)/);
assert(source.fanchat.includes('queueSaid7(d, m, mh, s);'));
assert(!/set(?:Interval|Timeout)\(/.test(source.relay.slice(source.relay.indexOf('Y.said7 ='))));
const cases=['01','02','03','05','09','pair','xps','last10'];
const scenario={pair:'01',xps:'xps',last10:'09'};
function player(n) { return {name:n,red:false,yellow:false,shots:0,onTarget:0}; }
function side(prefix) { return Array.from({length:11},(_,i)=>player(prefix+(i+1))); }
function team() { return {TotalShots:0,PassAttempts:0,ExpectedGoals:0,TotalPossession:50}; }
let count=0;
function fixture(which, opt={}) {
  const id=scenario[which]||which, mh=opt.away!==true;
  const A=team(), T=team(), us=side('우리'), them=side('상대'), ug=[],tg=[];
  us[0].name='김 지호'; us[1].name='이 민재';
  const m={date:'2031-09-13',gcRun:String(++count),live:true,done:false,mineHome:mh,home:mh?'서울':'제주',away:mh?'제주':'서울',
    hs:'0',as:'0',hStats:mh?A:T,aStats:mh?T:A,hInc:mh?ug:tg,aInc:mh?tg:ug,hMen:mh?us:them,aMen:mh?them:us};
  const d={club:'서울',career:'가상',liveMatch:{match:m}};
  const mid=[m.date,m.home,m.away].join('|');
  const cur={id:mid,log:[],sec:0};
  Y.state.data=d; Y.state.coPrev=cur; B.PN.said=null;
  const deck={mid,cards:['a','b','c','d','e'].map(key=>({key,k:'stat'})),tm:{}};
  function tick(min,period) {
    m.period=period || (min>45?'SecondHalf':'FirstHalf');
    m.time=String(Math.max(0,min-1)).padStart(2,'0')+':00';
    cur.sec=min*60;
    api.tick(d);
  }
  function score(ours,t,g,a) {
    const arr=ours?ug:tg;
    arr.push({type:'1',time:String(t)+"'",p:g||'선수',p2:a});
    m[ours===mh?'hs':'as']=String(arr.filter(x=>x.type==='1').length);
  }
  function ht() { tick(45,'HalfTime'); }
  if (!opt.late) tick(1);
  if (id==='01') {
    score(true,opt.added?'45+2':18,'이 민재','김 지호'); tick(opt.added?47:18,'FirstHalf');
    if (opt.against) {score(false,29);tick(29);}
    ht();
    if (opt.out) us[0].red=true;
    if (opt.tie) us[7].name='박 지호';
    score(true,opt.both?65:62,'김 지호',opt.missing?undefined:'이 민재');
    if (opt.both) { A.TotalShots=5; A.ExpectedGoals=0.9; T.TotalShots=9; T.ExpectedGoals=0.63; }
    if (opt.wait) Y.spoilSc=()=>({wait:true});
  } else if (id==='02') {
    A.TotalShots=us[0].shots=1;
    tick(5);
    if (opt.revise) {A.TotalShots=us[0].shots=0;tick(12);}
    A.TotalShots=us[0].shots=4; tick(19);
    A.TotalShots=5; us[0].shots=5;
    if (opt.missing) delete us[0].shots;
    if (opt.split) {us[0].shots=4;us[1].shots=1;}
    if (opt.gap) score(false,20);
  } else if (id==='03') {
    score(true,10); tick(10); ht();
    const sub=player('박 주환');
    sub.on=55; them[2].off=55; them.push(sub);
    sub.onTarget=opt.early?1:0;
    tick(55); sub.onTarget=1;
    if (opt.sameMinute) tick(55);
    tick(57); sub.onTarget=2;
    if (opt.missing) delete sub.onTarget;
    if (opt.out) sub.red=true;
    if (opt.gap) {score(false,60);tick(60);score(true,61);tick(61);}
  } else if (id==='05') {
    score(false,8);tick(8);score(true,opt.same?8:20);tick(20);
    ht();score(false,51);tick(51);score(true,66);
    if (opt.missing) delete tg[1].time;
  } else if (id==='09') {
    A.TotalPossession=60; A.PassAttempts=80; T.TotalShots=1; tick(opt.shift?14:15);
    A.PassAttempts=opt.few?139:148; T.TotalShots=4;
    if (opt.missing) delete A.PassAttempts;
    if (opt.low) A.TotalPossession=59;
  } else {
    A.TotalShots=5; A.ExpectedGoals=0.9; T.TotalShots=9; T.ExpectedGoals=0.63;
    if (opt.missing) delete T.ExpectedGoals;
    if (opt.close) A.ExpectedGoals=0.699;
    if (opt.edge) {A.ExpectedGoals=0.6;T.ExpectedGoals=0.54;}
  }
  if (opt.alert) tg.push({type:opt.alert,time:'20',p:'상대1'});
  const min=opt.min||{'01':62,'02':20,'03':63,'05':66,'09':25,xps:30}[id];
  tick(min);
  const s={min,scoreOK:true,us:+(mh?m.hs:m.as),ts:+(mh?m.as:m.hs)};
  const C={id:mid,snap:s,ctx:{cs:'서울',os:'제주'},prev:{},seen:{},roster:[{nick:'팬',per:'crowd',w:1}],
    q:[],msgs:[],recent:[],hl:[],total:0};
  F.set(C);
  if (id==='01'||id==='05') F.startGoal(true,2);
  function voice() {
    if (id==='01'||id==='05') {
      const ev={k:id==='01'?'lead2':'goal',text:'골'};
      Y.chatLive.coRecall(ev,cur,min);
      return ev.said7 ? ev : null;
    }
    return Y.chatLive.coTick(d,m,mh,cur,min,s.us,s.ts);
  }
  function chat() { F.queueSaid7(d,m,mh,s); while(C.q.length) F.emit(C.q.shift()); }
  function turn(now=100000) { return B.said7Turn(d,m,deck,now); }
  function withdraw() {
    if (id==='01'||id==='05') {
      ug.pop();m[mh?'hs':'as']='1';
      tick(min);
    } else {
      // 무득점 조건에서도 같은 경기의 잠정 득점 취소 통지를 직접 받는다.
      Y.mods.infm.cancelGoal(m,true,s.us,s.ts);
    }
    api.tick(d);
  }
  return {id,m,d,C,cur,A,T,us,them,ug,tg,deck,min,voice,chat,turn,withdraw,tick,ht,score};
}
function quiet(kind,opt) {
  const f=fixture(kind,opt);
  if (scenario[kind]) assert.equal(f.turn(),null,kind+' 노출 '+JSON.stringify(opt));
  else {
    assert.equal(f.voice()?.said7,undefined,kind+' 비서 '+JSON.stringify(opt));
    f.chat();assert.equal(f.C.msgs.length,0,kind+' 채팅 '+JSON.stringify(opt));
  }
}
function once(k,away=false) {
  const f=fixture(k,{away}), id=f.id;
  if (scenario[k]) {
    const card=f.turn(), ms=k==='pair'?6000:5000;
    assert.equal(card?.key,k);assert.equal(card.saidMs,ms);
    const deck=B.said7Deck(f.deck,card);
    assert.equal(deck.cards.length,5);assert.equal(f.deck.cards[0].key,'a');
    assert.equal(box.web.pick(deck,100000),card);
    const expected={pair:['서로 한 골씩 도왔다','18′ 지호 → 민재','62′ 민재 → 지호'],
      xps:['슛 한 번당 기대 득점','우리 0.18','상대 0.07'],last10:['최근 10분 · 우리 패스 68회','우리 0','상대 3']}[k];
    const html=box.web.cardHtml(card,deck);
    for(const word of expected) assert(html.includes(word),word+' / '+html);
    for (const look of ['w1','w2']) {
      storage.setItem('yagobi.boardchat.look',look);
      const panel=stage.web.cardHtml(card,deck);
      for(const word of expected) assert(panel.includes(word),word+' / '+panel);
    }
    assert.equal(f.turn(100000+ms-1),card);
    assert.equal(f.turn(100000+ms),null);
    f.tick(f.min);assert.equal(f.turn(140000),null);
  } else {
    const ev=f.voice();
    assert.equal(ev?.said7,id);assert(!/undefined|NaN|\{|\n|<br/.test(ev.text));
    f.cur.log.push(ev);Y.saveJson('yagobi.cofeed',{id:f.cur.id,ev});
    f.chat();assert.equal(f.C.msgs.length,1,id+' 팬');
    assert(!/undefined|NaN|\{/.test(f.C.msgs[0].html));
    f.tick(f.min);assert.equal(f.voice()?.said7,undefined);
    f.chat();assert.equal(f.C.msgs.length,1);
    assert(api.valid(id));
  }
}
for (const k of cases) {
  once(k);once(k,true);
  quiet(k,{missing:true});quiet(k,{late:true});
  const f=fixture(k);
  if (scenario[k]) assert(f.turn());
  else { f.cur.log.push(f.voice());f.chat();assert.equal(f.C.msgs.length,1); }
  f.withdraw();
  assert.equal(f.turn(100300),null);
  assert(!api.valid(f.id));assert.equal(f.cur.log.length,0);assert.equal(f.C.msgs.length,0);
  assert.equal(f.voice()?.said7,undefined);f.chat();assert.equal(f.C.msgs.length,0);
  console.log('PASS',k,'홈·원정 1회 / 한 값 누락 / 도중 시작 / 득점 취소');
}
for (const id of cases.slice(0,5)) {
  const pools=box.coPool[id];
  assert.equal(pools.calm.length,6);assert.equal(Object.keys(pools).length,id==='09'?1:7);
  for (const [tone,pool] of Object.entries(pools)) assert.equal(new Set(pool).size,tone==='calm'?6:2);
  assert.equal(new Set(F.CHAT7[id]).size,12);
  for (const alert of ['38','6','RedCard']) quiet(id,{alert});
  const f=fixture(id);
  Y.saveJson('yagobi.coach',{tone:'cold'});
  const text=f.voice().text;
  assert(pools.calm.some(t=>t.replace(/\{g\}/g,'지호').replace(/\{a\}/g,'민재').replace(/\{p\}/g,id==='02'?'지호':'주환')===text));
}
for(const [k,opts] of Object.entries({'01':[{out:true},{tie:true},{wait:true}],'02':[{revise:true},{split:true},{gap:true}],
  '03':[{early:true},{sameMinute:true},{out:true},{gap:true},{min:64}],'05':[{same:true}],'09':[{shift:true},{few:true},{low:true}],
  xps:[{close:true},{min:31}]})) for(const opt of opts) {quiet(k,opt);delete Y.spoilSc;}
const settings=box.settings;
for(const k of cases.slice(5)) {
  const row=()=>settings.boardCardRows({}).find(r=>r[4]==='data-ovscard="'+k+'"');
  assert(row()[3]);settings.toggleCard(k);assert.equal(row()[3],false);assert.equal(fixture(k).turn(),null);
  settings.toggleCard(k);assert(row()[3]);assert(fixture(k).turn());
}
assert(settings.boardCardRows({on:false}).every(r=>!r[3]));
{
  const f=fixture('01',{against:true});
  B.SCORER_UP.until=105000;assert.equal(f.turn(),null);assert(f.turn(105001));B.SCORER_UP.until=0;
  f.ug[1].p2='우리3';f.tick(62);
  assert(!api.valid('01'));assert.equal(f.turn(105500),null);
}
{
  const f=fixture('pair');f.score(false,63);f.tick(63);assert.equal(f.turn(),null);
}
{
  const f=fixture('09');assert(f.voice());assert(f.turn());
  f.ht();f.tick(46);f.A.PassAttempts+=60;f.T.TotalShots+=2;f.tick(56);
  assert.equal(api.card(f.m).id,'last10-2');assert.equal(api.take('coach',f.d,f.m),null);
}
{
  const f=fixture('xps',{edge:true});assert(f.turn());f.ht();f.tick(65);assert.equal(f.turn(),null);
  f.A.TotalShots=13;f.T.ExpectedGoals=2.7;f.tick(65);
  assert.equal(api.card(f.m).id,'xps-65');f.m.done=true;api.tick(f.d);
  assert.equal(api.card(f.m),null);assert.equal(api.take('chat',f.d,f.m),null);
}
{
  const f=fixture('pair',{added:true,both:true,min:65});
  assert(f.turn().sub.includes('45+2′ 지호 → 민재'));
}
{
  const f=fixture('01',{missing:true});
  assert.equal(f.voice(),null);f.ug[1].p2='이 민재';f.tick(62);
  assert.equal(f.voice().said7,'01');
  f.m.period='FullTime';api.tick(f.d);
  assert.equal(api.card(f.m),null);assert(!api.valid('01'));
}
{
  const f=fixture('03');
  assert.equal(Y.mday.ev(f.d,f.m,true,63,1,0)?.said7,'03');
  const chatReader={YG:{...Y,mods:{},state:{},chatLive:null,relay:null,said7:null},localStorage:storage,location:{search:'?overlay=1'}};
  chatReader.window=chatReader;
  vm.runInNewContext(source.relay,chatReader,{timeout:3000});
  const ov=chatReader.YG.said7;
  assert.equal(ov.take('chat',f.d,f.m).id,'03');
  assert.equal(ov.take('chat',f.d,f.m),null);
  assert.equal(api.take('chat',f.d,f.m),null);
  f.withdraw();ov.tick(f.d);assert(!ov.valid('03'));
}
{
  // 창 없는 기본판은 relay만 로드한다.
  const host={YG:{...Y,mods:{},state:{},chatLive:null,mday:null,relay:null,said7:null,_feed(){}},localStorage:storage,location:{search:'?overlay=1'}};
  host.window=host;vm.runInNewContext(source.relay,host,{timeout:3000});
  const f=fixture('09'), H=host.YG;
  f.A.PassAttempts=80;f.T.TotalShots=1;
  for (const min of [1,15,25]) {
    if (min===25) {f.A.PassAttempts+=60;f.T.TotalShots+=2;}
    f.m.time=(min-1)+':00';H.said7.tick(f.d);
  }
  assert.equal(H.chatLive.coTick(f.d,f.m,true,f.cur).said7,'09');
  assert.equal(H.said7.card(f.m).key,'last10');
}
console.log('PASS 경고·부상·퇴장 우선 / 78+60줄 / 정정·교체·구간 / 교대·설정 / 경기 종료 / 웹·무창 연결');

// 교정문이 그 상황의 실제 후보에 포함되는지 검사한다.
run(source.coown,'coown');
const cheer=Y.mods.coown.cheer;
Y.state.coPrev={us:3,ts:1,min:27};
assert(!cheer.cC.some(x=>x.includes('한 골 차')));
assert(cheer.cZ.includes('아직 우리가 앞서! 재개할 때 잘 보자.'));
Y.state.coPrev.us=2;assert(cheer.cC.includes('한 골 차로 좁혀졌어'));
const phrase=app+source.coown+source.fcstory+source.fcphase+source.cotone;
for(const t of ['바꿀 자리부터 찜해 두고 {m}분에 다시 보죠.','자, 재개 뒤 첫 경합도 보시죠!','동점이네요. 양쪽 기회가 어땠는지 보죠.',
  '{p} 쪽에 한 명 더 붙여 힘을 보탭시다!','재개 전에 수비 대형을 확인하십시오.','실점 직전 수비 간격부터 살펴보십시오.',
  '나 지금 키퍼 이름만 치고 있음','골이라고 쓴 거 지우러 감…','쉬는 시간에 잠깐 나갔으면 놓칠 뻔','{p} 이름 보니까 또 기대하게 되네',
  '후반 첫 골만 우리 거였으면','오늘 날짜 옆에 {g} 골이라고 써 둠','앞서는데 왜 내가 더 조용해지냐']) assert(phrase.includes(t),t);
for(const t of ['다음 5분 실점 확률이 가장 높습니다','원인은 수비 간격입니다','전반은 팽팽했어요.','후반 {t}분 만에 터졌다','벤치도 다 일어났을 텐데','와 손끝에 걸렸어']) assert(!phrase.includes(t),t);
run(source.fcstory.replace('  Y.fcStory = {','  choose = (c,groups,v)=>groups.flatMap(g=>g.slice(1).map(t=>fillT(t,v))); Y.fcStory = {'),'story candidates');
{
  const f=fixture('09'), C=f.C;
  C.snap.min=76;C.snap.us=0;C.snap.ts=2;C.snap.men=[{name:'김 지호',on:76}];
  const subs=()=>Y.fcStory.line('sub',C,{p:'지호'},2).some(t=>t.includes('마지막'));
  assert(!subs());f.m.qsSubs=1;assert(!subs());f.m.qsSubs=0;assert(subs());
  C.snap.men.push({name:'이 민재',on:76});assert(!subs());
  const draw=()=>Y.fcStory.line('half',C,{},2).includes('한 골이면 다시 원점이다');
  assert(!draw());C.snap.ts=1;assert(draw());
  C.snap.us=1;C.snap.ts=0;C.snap.min=48;f.m.period='SecondHalf';f.m.time='47:03';
  Y.fcStory.note('goal',{gn:1,m:48},C);
  const goal=()=>Y.fcStory.line('goal',C,{gn:1},2);
  assert(goal().includes('후반 3분 만에 터졌다'));
  f.m.period='FirstHalf';assert(!goal().some(t=>t.includes('후반 3분')));
}
console.log('PASS 교정 14곳 / 1골 차·후반 시계·마지막 교체 조건');
