// Node 18+ | node tests/talk3_test.js src/ai/live [--samples SAMPLES.md]
// Only isolated JS logic. No page, HTTP, application boot, network, timers, or persistent storage.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const live=path.resolve(process.argv[2] || 'src/ai/live');
const read=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const app=read(path.join(live,'app.js'));
const plain=t=>String(t||'').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').trim();
const canon=t=>plain(t).toLowerCase().replace(/[\s\p{P}\p{S}\uFE0F]/gu,'');
const clean=t=>canon(t).replace(/^(?:ㄹㅇ|ㅇㅇ)[ㅋㅎ]*/,'').replace(/[ㅋㅎㅠㅜㄷ]+$/,'')||canon(t);
function simulation(initial) {
function decl(kind,key) {
  const needle='\n  '+kind+' '+key+(kind==='var'?' ':'(');
  let i=app.indexOf(needle);
  if (i<0 && kind==='var') i=app.indexOf('\n  var '+key+';');
  assert.ok(i>=0,'missing '+kind+' '+key);
  for(let end=i+1; (end=app.indexOf('\n',end+1))>=0;) {
    const text=app.slice(i,end);
    if(!/[};]/.test(text.slice(text.lastIndexOf('\n'))))continue;
    try {new vm.Script(text);return text;}catch{}
  }
  throw Error('unclosed '+key);
}
const kv=new Map(), storage={setItem:(k,v)=>kv.set(k,String(v)),getItem:k=>kv.get(k)??null,removeItem:k=>kv.delete(k)};
const errors=[];
const YG={mods:{},state:{}};
let now=10**12;
const box={YG,localStorage:storage,sessionStorage:storage,state:YG.state,
  location:{search:''},records:null, fresh7:()=>false, MD:null, logMemo13:null, isOverlay:true, isMini:false,
  Date:class extends Date {static now(){return now;}},
  setTimeout:()=>1, clearTimeout:()=>{},diagNote:s=>errors.push(s),
  recordMatches:()=>[], ovCfg:()=>({capLen:'short'}), document:{querySelectorAll:()=>[],addEventListener:()=>{},createElement:()=>({set innerHTML(t){this.textContent=plain(t)}})},
  addEventListener:()=>{},loadMod:()=>false};
box.window=box;
const ctx=vm.createContext(box), run=(text,name)=>vm.runInContext(text,ctx,{filename:name||'legacy-unit.js',timeout:5000});
const vars=('CO_T10 columns ACUTE_RE NM_RE CN_MEMO posMap NUMF HOLD1206 MH SPOIL MC_BITS COACH_TONES COACH_PAID COACH_WRAP COACH_EMO COACH_PLAIN EMO_RUN EMO_ONE COACH_SRC COACH_LINES CO_ALT COACH_CHAT_WRAP COM CO_CAT OPP_ROW TIP_TW LG_M7 COLOG').split(' ');
const functions=('planShort cupDay coachLineLru gwOgFor gwIncGoal coOwnLoad coOwn coOwnOld coOwnTable coOwnTip coOwnEv coTone10 coTone10Add esc hs2 cleanName lastName fixAccents posName num jos mdIsKey recent loadJson saveJson careerKey held isFriendlyComp seasonGames capsuleKept '+
 'mnMineHome mcIsFT mcMinute mcHalf mcSt mcId mcMarkMt mcFresh mcOnMin mcBitPos mcBenchHas mcAltIn mcGrp mcGrps mcOver mcDeskOn mcLeagueMatch mcLabel '+
 'spoilFt spoilMs spoilAuto spoilHt spoilSc coachToneOwned coachCfg mcIncKind mcIncMin coWhen coNext coNxOf capShort capPreCut capPlain coNum coachFill coachLine coachVoice coachEmo emoTrim coachWrap coachFlavor coachSide '+
 'coachNextGame coachTips oppShapeTip oppShapeOf coSubRisk lgIdx lateBase lateGear coLabel coCat coFirst coLevel coDescribe coTipEvent coMuted coBreak coSeconds coFollowEvent bsvOn tipTw '+
 'coKey coRead coSave coMemOf coAge coMark coFresh coVarySn coVarySns coVary coachKickoff coachHalfText htDraw coachEarly coachChat coachChatWrap matchLogKey coachH2H ccSeed coBigM coachSecondHalfOn gpackOn '+
 'htReady coCardMake coBig coCards coachEventLine coachRemember coachRecent coachSet coQuietUntil coQuietLeftMs coQuietMin coQuietSet coQuietToggle coQuietBtnText coQuietSyncDom cancelledGoal capWorthy coShotPick coShotAnswer coTopic coHeld coSpoken coBigEvent coQAOn coRoom coDrop coPair coCool coEtAhead coachMatchTick coLoad coRec '+
 'advAll advSave advLog advTrack capaMode sqCapa squadCols scCapaOf scCapa capaQa').split(' ');
for(const m of app.matchAll(/^  (function|var) (coTalk\w*)\b/gm))(m[1]==='var'?vars:functions).push(m[2]);
let seed=initial;
box.Math=Object.create(Math);
box.Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
run(vars.map(v=>decl('var',v)).concat(functions.map(f=>decl('function',f))).join('\n'),'app-unit.js');
Object.assign(YG, {ov3:{tips:box.coachTips,ko:box.coachKickoff,cat:box.coCat},_coTick:box.coachMatchTick,
  capsuleHeld:()=>false,capsuleBadge:()=>{},loadMod:()=>false});
for(const name of ['esc','cleanName','saveJson','loadJson','careerKey','seasonGames','isFriendlyComp','capsuleKept'])YG[name]=box[name];
const addon=path.join(live,'mod-talk2co.js');
run(read(addon),'mod-talk2co.js');

assert.ok(YG.mods.talk2co);
Object.assign(YG,{mcLeagueMatch:box.mcLeagueMatch,mcMinute:box.mcMinute,spoilSc:box.spoilSc,mcHalf:box.mcHalf,mcStore:()=>YG.state.mcS,data:()=>YG.state.data});
run(read(path.join(live,'mod-chatlive.js')),'mod-chatlive.js');
const fc=read(path.join(live,'mod-fanchat.js')), cut=fc.indexOf('  var FEED_AT = 0;');
assert.ok(cut>0);
const emotes=fc.slice(fc.indexOf('  var EMO_OK ='),fc.indexOf('  function shEmoSay('));
assert.match(emotes,/function emoFor\(/);
run(fc.slice(0,cut)+emotes+fc.slice(fc.indexOf('  function typed('),fc.indexOf('  function nickHtml('))+
  'function feed(){return true} function shTitle(){} function shEmotes(){return []} function shEntry(){} function achAdd(){} '+
  'window.fcUnit={set:r=>{C=r},nickFor,PER,snapOf,t2View,matchBooks,burst,concedeBurst,vBurst,emit,startGoal,goalLive,umSave,t2Ready,t2Key,t2Free};})();','mod-fanchat.logic');
const F=box.fcUnit, requested=[];
const load=name=>run(read(path.join(live,'mod-'+name+'.js')),'mod-'+name+'.js');
YG.loadMod=box.loadMod=(k,done)=>{
  requested.push(k);
  if(k==='talk2'||k==='talk3'){if(!YG.mods[k]&&!YG[k])load(k);if(done)done();return true;}
  return false;
};
YG.pnoteH={mineHome:box.mnMineHome,mcMinute:box.mcMinute,mcId:box.mcId,spoilSc:box.spoilSc,loadJson:box.loadJson,saveJson:box.saveJson,
  esc:box.esc,cleanName:box.cleanName,posName:box.posName,perfAll:()=>({}),fj:()=>false};
load('pnote');
const P=YG.mods.pnote;
assert.equal(YG.mods.talk3,undefined,'loaded before live request');

assert.equal(YG.talk2,undefined);


const club='은하빛 원더스';
const people=['헤일','이준혁','김승호','리드','정현우','장우진','최민규','윤태호','노아','한도윤','이든','류진','이준호','린든'];
const side=(ours)=>people.map((name,i)=>({name:ours?name:'상대 '+['조','정','이','김','차','최','유','황','장','신','오','양','공','권'][i]+'우성',pos:i===0?'GK':i<=4?'D (C)':i>=9?'ST (C)':'M (C)',rating:6.8,cond:96,goals:0,assists:0}));
const stat=()=>({TotalShots:0,ShotsOnTarget:0,ExpectedGoals:0,TotalPossession:50});
const fixtures=[
  ['초롱',true, [[8,'yelT'],[12,'goal'],[19,'bigU'],[24,'yelU'],[33,'wood'],[39,'goal'],[52,'bigT'],[55,'sub'],[61,'conc'],[68,'bigT'],[79,'rank',1],[84,'goal'],[92,'late']]],
  ['첫별',false, [[9,'conc'],[14,'bigT'],[17,'yelU'],[25,'conc'],[33,'bigU'],[37,'wood'],[48,'sub'],[55,'goal'],[62,'bigT'],[65,'redT'],[73,'bigU'],[78,'rank',3],[85,'bigU'],[92,'goal']]],
  ['푸른',true, [[7,'bigU'],[13,'yelT'],[18,'goal'],[23,'bigT'],[35,'conc'],[41,'yelU'],[48,'bigU'],[58,'redU'],[63,'sub'],[71,'conc'],[77,'rank',21],[85,'bigT'],[90,'wood'],[93,'late']]]
];
const count3={card:0,co:0,fan:0};
const md=['# 은하빛 원더스의 세 경기','',
'상황별로 만든 가상 경기다. 소속·선수·순위·더비 설정은 예시용이다. 표의 점수는 모두 은하빛 기준이다. 경기 시계 00:00부터 1분으로 세며 90+4분에 종료했다. 세 경기는 서로 다른 시즌의 막바지를 가정했다.','',
'같은 분에 선택된 카드 본문과 실제로 전송된 채팅, 비서 원문을 모았다. 띄우는 시각과 길이는 표시 옵션에 따라 달라질 수 있다. 빈칸은 해당 분에 출력이 없다는 뜻이다. ▶는 비서의 다음 행동 안내다. 상대 팬은 〈상대〉로 표시했다.','',''];
const sitName={derby:'더비',kick:'킥오프',goal:'득점',conc:'실점',bigU:'우리 기회',bigT:'상대 기회',wood:'골대',yelU:'우리 경고',yelT:'상대 경고',redU:'우리 퇴장',redT:'상대 퇴장',sub:'교체 투입',rank:'실시간 순위',half:'전반 종료',half2:'후반 시작',late:'막판',ftW:'승리',ftD:'무승부',ftL:'패배'};
const logs=[], totals=[], covered=new Set();
const bad=/undefined|NaN|Infinity|\{[^}]+\}|null|관중석이 꽉|잔디 상태|날씨가|비가 오|심판 매수|은퇴 추천|벤치 보내|경질 투표/;
const format=t=>plain(String(t||'').replace(/<\/(?:i|b|span)>/g,' ')).replace(/ +/g,' ').replace(/후반 계획\s*/g,'후반 계획 · ').replace(/\|/g,'&#124;').replace(/\r?\n/g,' ');
const intersection=(a,b)=>[...a].filter(k=>b.has(k)).length;
storage.setItem('yagobi.spoil','0');
storage.setItem('yagobi.coach',JSON.stringify({tone:'calm',freq:'often',chat:true,where:{live:true,half:true}}));
storage.setItem('yagobi.fanchat',JSON.stringify({rival:true,heat:'mid',don:false}));
for(const [ix,[opp,home,events]] of fixtures.entries()) {
  const day='203'+ix+'-04-'+['12','19','26'][ix], mine=side(true), other=side(false);
  const u=stat(),v=stat();
  const m={date:day,time:'00:00',home:home?club:opp,away:home?opp:club,mineHome:home,live:true,done:false,playing:'True',replay:'False',period:'FirstHalf',
    comp:'별빛 리그',hs:'0',as:'0',hInc:[],aInc:[],hStats:home?u:v,aStats:home?v:u,hMen:(home?mine:other).slice(0,11),aMen:(home?other:mine).slice(0,11),hBench:[],aBench:[]};
  const d={club,career:'orient',next:[],status:{},squad:mine.map((p,j)=>({...p,goals:j===9?0:2,apps:j+8})),gameDate:day,liveMatch:{match:m,table:[]},table:[]};
  const place=[0,2,19][ix], played=43+ix;
  d.table=Array.from({length:24},(_,j)=>({mine:j===place,team:j===place?club:j===[1,1,20][ix]?opp:'구단'+(j+1),
    points:95-3*j,played,pos:j+1,zone:j<2?'up':j<6?'playoff':j>=20?'down':''}));
  d.status={remaining:3-ix,size:24,position:place+1,played};
  d.next=[{date:day,opp,league:true,home,comp:m.comp}];d.division=m.comp;
  if(!ix)d.rivalsFierce=[opp];
  if(ix===1)d.rivals=[opp];
  box.saveJson(box.careerKey(d,'medret'),{back:{[mine[11+ix].name]:{from:day.slice(0,4)+'-02-10',d:day}}});
  const id=box.mcId(m), timeline=[];
  YG.state.data=d;YG.state.mcS={live:{id,ev:timeline}};
  const ctx={cs:'은하빛',os:opp,fk:'yagobi.fanclub.wonders',y0:2000,yy:29}, roster=[],used={};
  const C={id,ctx,roster,prev:{},seen:{},q:[],msgs:[],hl:[],recent:[],mood:56,hype:0,total:0,viewers:5000};
  F.set(C);
  F.matchBooks(m); F.matchBooks(m);
  for(const [per,traits] of Object.entries(F.PER)) {
    if(per==='mom')continue;
    for(let i=0;i<traits[3];i++)roster.push({nick:F.nickFor(per,ctx,used),per,w:1});
  }
  const fan=new Set(), sentences=new Set(), words=new Set();
  let us=0,ts=0,nco=0,ncard=0,prev=-1e4,lastCard=-10;
  const topSeen=new Set(), captions=new Set();
  md.push('## '+(ix+1)+'경기 · '+opp+' '+(home?'홈':'원정')+[' 더비 · 선두 경쟁',' · 승격 경쟁',' · 잔류 경쟁'][ix],'','| 분 | 상황 · 우리 기준 | 위 정보창 | 팬 채팅 | 비서 |','|---:|---|---|---|---|');
  const byMin=new Map(events.map(([n,k,y])=>[n,[k,y]]));
  for(let mn=1;mn<=94;mn++){
    now+=26000;
    m.time=(mn-1)+':15';m.period=mn===45?'HalfTime':mn<45?'FirstHalf':'SecondHalf';m.playing=mn===45?'False':'True';
    const [k,n]=byMin.get(mn)||[mn===1?'kick':mn===45?'half':mn===46?'half2':mn===82?'late':''];
    if(mn%(ix===0?5:ix===1?10:8)===4) {u.TotalShots++;u.ExpectedGoals+=.12}
    if(mn%(ix===0?13:ix===1?5:11)===3) {v.TotalShots++;v.ExpectedGoals+=.09}
    if(k==='bigU'||k==='wood') {u.TotalShots++;u.ExpectedGoals+=.38}
    if(k==='bigT'){v.TotalShots++;v.ShotsOnTarget++;v.ExpectedGoals+=.49}
    if(k==='bigU')u.ShotsOnTarget++;
    const x={m:mn};let event=sitName[k]||'';
    if(us!==ts) C.prev.t2Lead=us-ts;
    if(k==='goal'||k==='conc'){
      const ours=k==='goal', scoring=ours?mine:other, rec=ours?u:v;
      // Fixture one features a brace. In fixture two a returning sub scores.
      const scorer=scoring[ours?[[9,9,10],[12,10],[8]][ix][us]:10-ts];
      rec.TotalShots++;rec.ShotsOnTarget++;rec.ExpectedGoals+=.33;scorer.goals++;
      if(ours)us++;else ts++;
      m.hs=String(home?us:ts);m.as=String(home?ts:us);
      timeline.push({k:'goal',who:scorer.name,home:ours===home,t:mn,sc:m.hs+'-'+m.as});
      F.startGoal(ours,ours?us:ts);
      Object.assign(x,{m:mn,last:C.prev.t2Lead,sc:us+'-'+ts,gk:ours?'us':'them',gn:ours?us:ts,rid:C.prev.fanGoals[ours?'us'+us:'them'+ts].rid});
      event+=' · '+scorer.name+' ('+x.sc+')';
    }
    if(/^(yel|red)/.test(k)){const z=k.endsWith('U')?mine[[3,5,4][ix]]:other[4];z[k.startsWith('yel')?'yellow':'red']=true;if(k==='yelU')z.fouls=[3,1,2][ix];x.p=box.lastName(z.name);event+=' · '+x.p}
    if(k==='sub'){const z=mine[11+ix];z.on=mn;(home?m.hMen:m.aMen)[6]=z;x.p=z.name;event+=' · '+x.p}
    if(k==='rank'){x.n=n;x.sc=us+'-'+ts;d.liveMatch.table=[{mine:true,pos:n}];event+=' · '+n+'위'}
    mine.forEach((player,j)=>{player.cond=99-Math.floor((mn-(player.on||0))*(.16+(j%3)*.05))});
    u.TotalPossession=[mn<34?62:52,mn<60?61:43,mn<50?39:53][ix]+Math.round(Math.sin(mn/9)*2);v.TotalPossession=100-u.TotalPossession;
    if(mn===17)mine[1].body=['긴장','좌절','분노'][ix];
    if(mn===20)mine[1].body='';
    C.snap=F.snapOf(d,m,home);
    assert.equal(C.snap.us,us);assert.equal(C.snap.ts,ts);
    F.t2View(m,C.snap,home);
    let ev=box.coachMatchTick(d);
    P.board(d,'feed');
    const T=YG.mods.talk3;
    if(mn===2){
      assert.ok(T,'talk3 missing after kickoff');assert.equal(typeof YG.talk2.choose,'function');
      assert.equal(T.race(d,m,home),['top','up','down'][ix]);
      assert.equal(T.race(d,{...m,comp:'FA Cup'},home),'');
      assert.equal(T.race({...d,table:d.table.slice(1)},m,home),'');
      assert.equal(T.local(d,m,home),ix===0);assert.equal(T.derby(d,m,home),ix<2);
    }
    if(k==='sub')assert.equal(T.player(d,m,home,'return'),x.p);
    if(k==='yelU')assert.equal(T.player(d,m,home,'risk'),mine[[3,5,4][ix]].name);
    if(k==='goal'&&us===1)assert.equal(T.player(d,m,home,'first'),ix===0?mine[9].name:'');
    if(k==='goal'&&us===2&&ix!==1)assert.equal(T.player(d,m,home,'multi'),mine[9].name);
    if(mn>90)assert.ok(T.added(m));
    // Request only a selection, never boot the host, create a page or start a timer.
    let note='',card=null;
    if(mn>1 && mn!==45 && (mn-lastCard>=3 || k==='goal'||k==='conc')){
      card=P.board(d,'sit');
      if(!card && (mn-lastCard>=5||mn===46||mn===91))card=P.board(d,'any','match'+ix+'-'+mn);
    }
    if(card){
      const badge=card.pic?.type==='kv' && card.pic.v ? [card.pic.k,card.pic.v].join(' ') : '';
      note=[card.tag,card.t,card.l1,card.l2,badge].map(format).filter((s,i,a)=>s&&a.indexOf(s)===i).join(' · ');
      assert.doesNotMatch(note,bad);ncard++;lastCard=mn;
      if(/^t3/.test(card.id)){assert.ok(!topSeen.has(canon(note)),note);topSeen.add(canon(note));count3.card++}
      if(card.goal)assert.equal(card.goal.n,card.goal.ours?us:ts);
    }
    if(k==='half')for(let i=0;i<3&&!ev;i++)ev=box.coachMatchTick(d);
    if(ev) {
      if(ev.t3)count3.co++;
      const short=box.capShort(ev);assert.ok(plain(short));assert.doesNotMatch(short,bad);
      assert.ok(!captions.has(canon(short)),'repeated caption '+short);captions.add(canon(short));
      assert.ok(box.coWhen(ev.when));
      assert.equal(box.loadJson('yagobi.cofeed',{}).ev.text,ev.text);
      assert.ok(box.capWorthy(ev));
      assert.doesNotMatch(ev.text,bad);nco++;
      assert.ok(!words.has(canon(ev.text)),'repeat assistant '+ev.text);words.add(canon(ev.text));
      for(const phrase of plain(ev.text).split(/(?<=[.!?…~])\s+|\n+/)){
        const s=phrase.replace(/[^\p{L}\p{N}]+/gu,'').toLowerCase();if(!s)continue;
        assert.ok(!sentences.has(s),'repeat sentence '+s);sentences.add(s);
      }
      if(!box.coBigEvent(ev)&&!/^ack:/.test(ev.id)){
        assert.ok((mn-1)*60-prev>=120,'cooldown '+mn);prev=(mn-1)*60;
      }
    }
    if(k==='goal'||k==='conc')assert.ok(ev&&ev.goal&&ev.goal.ours===(k==='goal'),'score assistant '+mn);
    if(mn===1&&ix===0){F.burst('derby',{bf:1},3,1800);event='더비 · '+event}
    if(k==='conc')F.concedeBurst(x,us-ts);
    else if(k==='wood')F.vBurst(k,3,1500,0);
    else if(k)F.burst(k,x,k==='goal'?7:k==='kick'?5:3,3000);
    else if(mn%3===0&&mn!==94)F.burst(us>ts?'idleW':us<ts?'idleL':!us&&mn<12?'idle0':'idleD',{},1,0);
    if(mn===94){m.period='FullTime';C.over=true;C.snap.done=true;
      F.burst(us>ts?'ftW':us<ts?'ftL':'ftD',{},6,3000);event='종료 · '+us+'-'+ts;assert.equal(box.coachMatchTick(d),null)}
    const rows=[];
    let limit=250;
    while(C.q.length) {
      assert.ok(--limit>0,'unbounded retry queue');
      const j=C.q.shift();now=Math.max(j.at,now);
      const before=C.total;F.emit(j);if(C.total===before)continue;
      if(j.t3)count3.fan++;
      const msg=C.msgs.at(-1), text=plain(msg.html), key=clean(text);
      assert.ok(key&&!fan.has(key),'repeat fan '+text);fan.add(key);assert.doesNotMatch(text,bad);
      if(j.sit)covered.add(j.sit);
      rows.push((msg.who.per==='rival'?'〈상대〉':'')+format(msg.who.nick)+' · '+format(text));
    }
    md.push('| '+(mn>90?'90+'+(mn-90):mn)+' | '+(event||'')+' | '+note+' | '+rows.join('<br>')+' | '+format(ev?.text)+(ev?.nx?'<br>'+format(box.coNxOf(ev)):'')+' |');
  }
  F.umSave();logs.push(fan);totals.push([ncard,fan.size,nco]);
  assert.ok(ncard>=6&&fan.size>=55&&nco>=5,'not enough talk '+JSON.stringify(totals));md.push('');
}
assert.deepEqual(errors,[]);
const pairs=[], unions=[];
for(let i=1;i<3;i++){
  for(let j=0;j<i;j++){
    const common=intersection(logs[i],logs[j]), min=Math.min(logs[i].size,logs[j].size);
    assert.ok(common*2<min,'pair overlap');pairs.push([j+1,i+1,common,min]);
  }
  const prevSet=new Set(logs.slice(0,i).flatMap(a=>[...a]));
  const n=intersection(logs[i],prevSet);unions.push([i+1,n,logs[i].size]);
  assert.ok(n*2<logs[i].size,'union overlap');
}
const co={sec:0};
assert.ok(box.coTalkPass(co,{k:'chat',text:'좋은 출발이네요.'}));
co.sec=119;assert.ok(!box.coTalkPass(co,{k:'chat',text:'공이 바뀌었어요.'}));
assert.ok(box.coTalkPass(co,{k:'goal',text:'우리 골입니다!'}));
co.sec=120;assert.ok(box.coTalkPass(co,{k:'chat',text:'공이 바뀌었어요.'}));
for(let ix=1;ix<=9;ix++){co.sec+=120;assert.ok(box.coTalkPass(co,{k:'chat',text:'테스트 '+ix+'.'}))}
co.sec+=120;assert.ok(!box.coTalkPass(co,{k:'chat',text:'좋은  출발이네요!'}));
const T=YG.mods.talk3;
assert.ok(T);
for(const [u,v,w] of [
  [{TotalShots:7},{TotalShots:3},'shotU'],
  [{ExpectedGoals:1},{ExpectedGoals:.12},'xgU'],
  [{TotalPossession:61},{TotalPossession:39},'posU'],
  [{TotalPossession:61,TotalShots:2},{TotalPossession:39,TotalShots:5},'sterileU'],
  [{TotalPossession:89},{TotalPossession:null},''],
  [{TotalShots:''},{TotalShots:8},''],
  [{ExpectedGoals:null},{ExpectedGoals:1},''],
  [{TotalShots:0},{TotalShots:-1},''],
  [{TotalPossession:76},{TotalPossession:44},'']]){
  assert.equal(T.flow({hStats:u,aStats:v},true),w);
  assert.equal(T.flow({hStats:u,aStats:v},false),w.replace(/U$/,'T'));
}
assert.equal(T.added({time:'45+1',period:'FirstHalf'}),true);
assert.equal(T.added({time:'90:05',period:'ExtraTime'}),false);
assert.equal(T.added({time:'53:00',period:'SecondHalf'}),false);
const suggestion={nx:'리드 교체 검토 (남은 교체 5)'};
assert.equal(box.coNxOf(suggestion),'▶ 리드 교체 검토');
assert.equal(plain(box.coNext(suggestion)),'▶ 리드 교체 검토');
assert.equal(suggestion.nx,'리드 교체 검토 (남은 교체 5)');
const g=YG.state.data, p={name:'리드',goals:1};
const pm={...g.liveMatch.match,hs:1,as:0,hMen:[p],time:'31:12',period:'FirstHalf',date:'2042-02-01'};
for(const z of [null,undefined,'',' ',false,-1,Infinity,'NaN']){
  assert.equal(T.player({...g,squad:[{...p,goals:z}]},pm,true,'first'),'');
}
assert.equal(T.player({...g,squad:[{...p,goals:0}]},pm,true,'first'),'리드');
assert.equal(T.player({...g,squad:[{...p,goals:0}]},{...pm,comp:'친선 경기'},true,'first'),'');
assert.equal(T.player(g,{...pm,hMen:[{...p,goals:2}]},true,'multi'),'');
assert.equal(T.player(g,{...pm,hMen:[{...p,red:true,yellow:true}]},true,'risk'),'');
assert.equal(T.player(g,pm,true,'return'),'');
assert.equal(T.race({...g,status:{remaining:0}},pm,true),'');
assert.equal(T.derby({...g,rivals:[],extras:{rival:{team:pm.away}}},pm,true),false);
// One held goal, three consumers. Only the released score can reach event selection.
pm.hs='0';pm.as='0';p.goals=0;
const d={...g,gameDate:pm.date,liveMatch:{match:pm,table:[]}};
const r={ctx:{fk:'yagobi.fanclub.probe',cs:'우리',os:'상대'},id:box.mcId(pm),seen:{},prev:{},roster:[],q:[],recent:[],msgs:[],total:0,hl:[]};
F.set(r);YG.state.data=d;YG.state.coPrev=null;
storage.setItem('yagobi.spoil','6');
box.coachMatchTick(d);P.board(d,'feed');now+=2000;
pm.hs='1';p.goals=1;
assert.equal(box.coachMatchTick(d),null);
r.snap=F.snapOf(d,pm,true);F.t2View(pm,r.snap,true);
assert.ok(r.spW && !r.snap.us);
P.board(d,'feed');assert.ok(!P.board(d,'sit')?.goal);
assert.ok(!T.card(P._ctx(d,pm,true,32),null,P._S,YG.pnoteH,{},false));
now+=5900;assert.equal(box.coachMatchTick(d),null);now+=200;
assert.ok(box.coachMatchTick(d)?.goal?.ours);
r.snap=F.snapOf(d,pm,true);F.t2View(pm,r.snap,true);assert.ok(!r.spW&&r.snap.us===1);
P.board(d,'feed');assert.equal(P._S.vis0,'1-0');
assert.deepEqual(errors,[]);
// Exercise the real top page rotation too. The browser host and unrelated odds, league
// projections and sound are absent. All input comes from this synthetic fixture.
Object.assign(box,{fmAway:()=>false,gsPnCss(){},pnH(){},fjAll:()=>false,gsQuiet:()=>false,
  gsLiveOn:()=>true,gmBreak:()=>false,isNoteW:false,stkRuns:()=>null,flOddsFor:()=>()=>null,
  flPlace:()=>null,sbxCol:()=>'',logoSrc:()=>'',raceLive:()=>null,ovLook:()=>''});
run(decl('var','GSL_MS')+'\n'+
  'mcOnPitch goalNote cancelledNote goalNotePick gsNoteMod expiredGoalNote dropExpiredGoalNotes gsMomo gsGoalMins gsLive'
    .split(' ').map(f=>decl('function',f)).join('\n'),'top-window.js');
const q={...pm,date:'2042-03-12',period:'FirstHalf',time:'02:10',hs:0,as:0,hMen:[],aMen:[],hStats:stat(),aStats:stat(),mineHome:true};
const top={...d,gameDate:q.date,liveMatch:{match:q,table:[]}};
YG.state.data=top;
const page=()=>{now+=20000;return box.gsLive(top,now,'infm',false)};
const opening=page();
assert.ok(opening && opening.pages.some(p=>p.t==='note' && /^t3/.test(p.nk.id)),'top opening');
q.time='09:10';q.hStats.TotalShots=5;q.hStats.ExpectedGoals=.8;
const flow=page();assert.ok(flow.pages.some(p=>p.t==='flow'&&p.talk3));
q.time='12:10';q.hStats.ExpectedGoals='';q.aStats.TotalPossession=null;
assert.ok(page().pages.every(p=>!['race','stat','flow','half'].includes(p.t)));
q.time='13:10';q.hStats.ExpectedGoals=1;q.hs=1;
const hidden=page();assert.ok(!hidden.pages.some(p=>p.nk?.goal));
const release=page();const winner=release.pages.find(p=>p.nk?.goal);
assert.ok(winner?.nk.goal.ours&&winner.nk.goal.n===1,'release missing goal note');
const turn=P._ctx(top,q,true,14);
const turnState=()=>({id:box.mcId(q),shown:{},subMin:{}});
assert.ok(!T.card(turn,{k:'goal_us',goal:winner.nk.goal},turnState(),YG.pnoteH,{sit:1},false));
assert.ok(!T.card({...turn,m:{...q,replay:'True'}},null,turnState(),YG.pnoteH,{},false));
const missing=T.card({...turn,m:{...q,hs:''}},null,turnState(),YG.pnoteH,{},false);
assert.ok(missing && !missing.goal);
assert.doesNotMatch([missing.tag,missing.t,missing.l1,missing.l2,missing.pic.v].join(' '),/\d|동점|리드|실점|득점|우세/);
q.time='19:10';assert.ok(!page().pages.some(p=>p.nk?.goal));
q.period='FullTime';assert.equal(page(),null);
// A recent chance can colour a reaction only for this fixture, within the window and on the same side.
const C1={id:'chat-unit',snap:{min:13,scoreOK:true},msgs:[],q:[]};
YG.chatLive.note('bigU',{},C1); C1.snap.min=15;YG.chatLive.note('goal',{},C1);
assert.equal(YG.chatLive.beforeGoal(C1,'goal'),true);
assert.equal(YG.chatLive.beforeGoal(C1,'conc'),false);
assert.equal(YG.chatLive.beforeGoal({...C1,spW:1},'goal'),false);
assert.equal(YG.chatLive.beforeGoal({...C1,id:'other'},'goal'),false);
C1.snap.min=19;assert.equal(YG.chatLive.beforeGoal(C1,'goal'),false);
const html={sec:500};
const again='전반을 마쳤어요.';
assert.ok(box.coTalkPass(html,{k:'chat',text:again}));
const half={k:'half',text:'<b>'+again+'</b><br>후반에는 템포를 낮춰 보죠.'};
const halfRaw=half.text;assert.ok(box.coTalkPass(html,half));assert.equal(half.text,halfRaw);assert.ok(!box.coTalkPass(html,{k:'chat',text:'후반에는 템포를 낮춰 보죠.'}));   // talk3-mark-v1: markup kept, keys still recorded
assert.ok(count3.co>=3 && count3.card>=9 && count3.fan>=9,'new selections '+JSON.stringify(count3));

md.push('## 세 경기 검증','','| 경기 | 카드 | 팬 | 비서 | 경기 내 팬 중복 | 비서 문장 중복 |','|---|---:|---:|---:|---:|---:|',
 ...totals.map(([c,n,a],i)=>'| '+(i+1)+' | '+c+' | '+n+' | '+a+' | 0 | 0 |'),'',
 '| 비교 | 중복 / 기준 줄 수 | 중복률 |','|---|---:|---:|',
 ...pairs.map(([a,b,n,m])=>'| '+a+'↔'+b+' | '+n+' / '+m+' | '+(100*n/m).toFixed(1)+'% |'),
 ...unions.map(([b,n,m])=>'| 앞선 경기 전체 ↔ '+b+' | '+n+' / '+m+' | '+(100*n/m).toFixed(1)+'% |'),'',
 '두 경기를 비교할 때는 줄 수가 적은 경기, 앞선 경기 전체와 비교할 때는 새 경기의 줄 수가 분모다. 공백과 문장 부호, 끝의 웃음·감탄 변형은 같은 대사로 센다.','');
return {totals,pairs,count3,md:md.join('\n')};
}
// Count authored choices, not permutations. Each literal with five separators is one pool.
const moduleSource=read(path.join(live,'mod-talk3.js'));
const pools=[...moduleSource.matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)].map(m=>m[1].split('|')).filter(a=>a.length>=6);
assert.ok(pools.length>=116,'missing pool '+pools.length);
for(const a of pools)assert.ok(a.length===6 && new Set(a.map(clean)).size===6 && a.every(t=>t.trim()),a.join('/'));
const book2=read(path.join(live,'mod-talk2.js')).split('var P = {')[1].split('};')[0];
const oldPools=[...book2.matchAll(/\w+:\s*'([^'\n]+)'/g)].map(m=>m[1].split('/'));
assert.equal(oldPools.length,52);for(const group of oldPools)assert.ok(new Set(group).size>=6);
assert.doesNotMatch(moduleSource,/\b(?:localStorage|sessionStorage|fetch|setInterval|setTimeout|hostMessage)\b/);
const output=simulation(140);
console.log('PASS · [cards,fan,coach]',JSON.stringify(output.totals),'pairs [A,B,shared,min]',JSON.stringify(output.pairs),output.count3);
if(process.argv.includes('--stress')){
  for(let seed=141;seed<=150;seed++)simulation(seed);
  console.log('PASS · 10 additional seeds / 30 fixtures');
}
if(process.argv[3]==='--samples')fs.writeFileSync(path.resolve(process.argv[4]),output.md);
