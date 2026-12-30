// node dev/checks/ask/board.cjs [source root] [--html]
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const preview = process.argv.includes('--html');
const source = path.resolve(process.argv.slice(2).find(v => v !== '--html') || path.resolve(__dirname,'../../..'));

function test(live) {
  const read = k => fs.readFileSync(path.join(live,'mod-'+k+'.js'),'utf8').replace(/\r\n/g,'\n');
  const entries = new Map(), localStorage = {getItem:k=>entries.get(k)??null, setItem:(k,v)=>entries.set(k,String(v)), removeItem:k=>entries.delete(k)};
  const clean = v => String(v || '').trim();
  const Y = {
    mods:{ovck:{core:{checked:v=>v.on!==false}}}, state:{}, cleanName:clean, lastName:v=>clean(v).split(' ').pop(),
    mcMinute:m=>parseInt(m.time,10)+1, mcIncKind:k=>k, spoilSc:m=>({hs:m.hs,as:m.as,...m.hide}),
    mcLeagueMatch:()=>true, mcConfirmedFT:(d,m)=>m.period==='FullTime' && m.final!==false,
    jos:(n,a,b)=>n+((n.charCodeAt(n.length-1)-44032)%28 ? a : b), diag:(k,e)=>{throw e;}
  };
  const stop = () => {throw Error('Unexpected timer/request');};
  const ctx = vm.createContext({YG:Y, localStorage, addEventListener(){}, location:{search:'?st=1'},
    document:{addEventListener(){}, getElementById(){return true;}}, setInterval:stop, setTimeout:stop, fetch:stop});
  ctx.window = ctx;
  const run = (src,k) => vm.runInContext(src,ctx,{filename:k,timeout:3000});
  const expose = (k,api) => run(read(k).replace(/\}\)\(\);\s*$/,()=>'\n'+api+'\n})();'),k);
  run(read('relay'),'relay');
  expose('infm','window.board={said7Turn,said7Deck,collectNotes,PN,S,SCORER_UP,relayBoardChat};');
  expose('ovstudio','window.studio={toggleCard,boardCardRows};');
  const web = read('chatboard');
  run(web.slice(0,web.lastIndexOf('\n  style();'))+'\nwindow.draw=cardHtml;window.sheet=style;})(window.YG);','chatboard');
  const B=ctx.board, S=B.S, PN=B.PN, studio=ctx.studio;
  const club='버밍엄', opponent='밀월', date='2030-10-23', season='2030/31', comp='가상 리그';
  const question='오늘은 프리스케 말고 누가 넣을까요?', reply='스탠스필드가 먼저, 이와타가 한 골 더 넣었어요';
  const reading='최근 우리 9골 중 7골을 프리스케가 넣었어요';
  const event={id:'in|2030-09-07|i1',kind:'in',date:'2030-09-07',confirmed:'2030-09-07',name:'프리스케'};
  let serial=0;
  function game(kind='share',home=true) {
    const m = {date,home:home?club:opponent,away:home?opponent:club,mineHome:home,season,comp,live:true,
      time:'00:20',period:'FirstHalf',hs:0,as:0,hInc:[],aInc:[],gcRun:String(++serial)};
    const d=Y.state.data={club,career:'가상',season,gameDate:date,division:comp,liveMatch:{match:m}};
    const prior=[[2,2],[1,1],[0,0],[2,1],[2,2],[1,0],[1,1]].map(([gf,g],i)=>({gf,g,ga:1,shots:8+i}));
    const q={date,home,opp:opponent,comp,season,club,kind,name:'프리스케',pid:'1',n:prior.length,ev:prior,
      decision:kind==='share'?event.id:null};
    const deck={id:'board',mid:[date,m.home,m.away].join('|'),tm:{},cards:[{k:'stat',key:'stat'}]};
    const archived=Array.from({length:4},(_,i)=>({date:'2030-09-1'+i,gf:2,ga:0,league:true}));
    let filed=null, reads=0, ends=0;
    Y.mods.oneq={
      current:()=>{reads++;return q;}, result:(data,match)=>{assert.equal(data,d);assert.equal(match,m);ends++;return filed;},
      question:()=>question,reply:()=>reply,reason:()=>reading,pick:stop,
      matches:(q,m)=>q.date===m.date && q.home===m.mineHome && q.opp===(m.mineHome?m.away:m.home) && q.comp===m.comp
    };
    Y.mods.decide={read:()=>({events:[event],all:archived,games:archived})};
    Y.mods.recq={rows:()=>archived.concat(archived).map(x=>({...x,gf:0,ga:0,home,ev:[]}))};
    S.on=true; S.capField=true; S.words=['board']; S.lastData=d;
    PN.deck=deck; PN.mid=deck.mid; PN.said=PN.item=PN.goal=null;
    function tick(time=m.time) {
      m.time=time; m.period=parseInt(time,10)>45?'SecondHalf':'FirstHalf'; Y.said7.tick(d);
    }
    function goal(scorer='스탠스필드',us=true) {
      const h=us===home;
      m[h?'hs':'as']++;
      m[h?'hInc':'aInc'].push({type:'goal',time:'63',p:scorer});
      tick('62:40');
    }
    function end(save=true) {
      m.period='FullTime'; m.time='90:00';
      if(save) filed={...q,st:'shared',today:{gf:home?m.hs:m.as,ga:home?m.as:m.hs,g:0}};
      Y.said7.tick(d);
    }
    tick();
    return {m,d,deck,q,tick,goal,end,reads:()=>reads,ends:()=>ends,turn:(now=100000,busy=false)=>B.said7Turn(d,m,deck,now,busy)};
  }
  const row=v=>studio.boardCardRows(v||{}).find(r=>r[4]==='data-ovscard="ask"');
  assert(row()[3] && !row({on:false})[3]);
  for (const off of ['setting','board','all']) {
    const g=game();
    if(off==='setting') studio.toggleCard('ask');
    if(off==='board') S.words=[];
    if(off==='all') S.on=false;
    const rest=()=>assert.notEqual(g.turn()?.key,'ask');
    rest(); g.goal(); rest(); g.end(); rest();
    assert.equal(g.ends(),0);
    if(off==='setting') {assert(!row()[3]);studio.toggleCard('ask');}
  }
  let samples, size;
  for (const home of [true,false]) {
    const g=game('share',home), m=g.m;
    const start=g.turn();
    assert.equal(start.key,'ask'); assert.equal(start.main,question);
    assert.equal(g.turn(105999),start);
    assert.equal(g.turn(106000),null);
    PN.said=null; g.tick('02:10'); assert.equal(g.turn(117000),null);
    g.goal(); m.hide={wait:1}; assert.equal(g.turn(200000),null);
    delete m.hide; g.tick();
    B.SCORER_UP.until=201000; assert.equal(g.turn(200100),null); B.SCORER_UP.until=0;
    assert.equal(g.turn(201000,true),null);
    localStorage.setItem('yagobi.gwon','201000'); assert.equal(g.turn(204000),null);
    const play=g.turn(210000); localStorage.removeItem('yagobi.gwon');
    assert.equal(play.key,'ask'); assert.match(play.main,/스탠스필드가 먼저/);
    assert.equal(g.turn(215999),play);
    assert.equal(g.turn(216000),null);
    g.goal('이와타'); assert.equal(g.turn(225000),null);
    g.end(false); assert.equal(g.turn(300000),null);
    g.end();
    const end=g.turn(301000);
    assert.equal(end.main,reply); assert(end.atEnd);
    assert.equal(g.turn(304000),end); assert.equal(g.turn(307000),null);
    PN.said=null; assert.equal(g.turn(317000),null);
    const deck=B.said7Deck(g.deck,play);
    assert.equal(deck.cards[0],play); assert.equal(g.deck.cards.length,1);

    for(const look of ['w1','w2']) {
      localStorage.setItem('yagobi.boardchat.look',look);
      const html=ctx.draw(play,deck);
      assert(html.includes(play.main) && html.includes('ask-strip'));
      assert.equal((html.match(/class="gold"/g)||[]).length,7);
      const evil={...play,tag:'<script>',main:'<img>',sub:'<svg>',run:{...play.run,label:'"><img>'}};
      assert(!/<script>|<img>|<svg>/.test(ctx.draw(evil,deck)));
    }
  }
  for(const k of ['streak','best','mark']) {
    const g=game(k); assert.equal(g.turn().key,'ask');
    g.goal('프리스케',k!=='mark');
    assert.match(g.turn(205000).main,/프리스케/);
  }
  for(const [k,t] of [['shots',60],['late',75],['first',80]]) {
    const g=game(k); g.m.hStats={TotalShots:14};
    g.tick((t-1)+':50'); assert.notEqual(g.turn()?.key,'ask');
    g.tick(t+':00');
    const at=g.turn(200000);
    assert.equal(at.key,'ask'); assert(at.main.includes(t+'분'));
    if(k==='shots') assert(at.main.includes('14개'));
    assert.equal(g.turn(203000),at);
    assert.notEqual(g.turn(210000)?.key,'ask');
  }
  for(const action of [
    g=>g.m.replay=true,g=>g.m.replay='True',g=>Y.state.fmTcAt=99999,
    g=>{Y.state.fmFl={r:1};Y.state.fmFlAt=99950;},g=>S.capField=false,
    g=>g.m.hide={wait:true},g=>g.m.hide={ft:1},g=>g.m.hide={hs:1},
    g=>g.d.gameDate='2029-01-01',g=>g.d.season='2029/30',g=>g.q.opp='다른 팀',
    g=>g.q.home=false,g=>g.q.comp='다른 컵',g=>g.tick('00:00'),
    g=>localStorage.setItem('yagobi.spoil','ft'),g=>Y.mods.oneq.current=()=>null
  ]) {
    const g=game(); action(g); assert.notEqual(g.turn()?.key,'ask');
    Y.state.fmTcAt=0; Y.state.fmFl=null; localStorage.removeItem('yagobi.spoil');
  }
  const active=game(); assert.equal(active.turn().key,'ask');
  Y.state.fmTcAt=100010; assert.notEqual(active.turn(100020)?.key,'ask'); Y.state.fmTcAt=0;
  const f=game();
  S.words=['board','boardchat'];
  assert.equal(f.turn().key,'ask');
  f.goal(); f.end(); f.m.final=false; assert.equal(f.turn(200000),null);
  f.m.final=true; f.m.done=true;
  const items=[], fin=B.collectNotes(f.d,201000,items);
  assert.equal(fin?.key,'ask');
  assert.equal(items[0].cards[0],fin);
  assert(items[0].cards.some(c=>c.key==='end' && c.sc));
  assert.equal(B.collectNotes(f.d,204000,[]),fin);
  assert(!B.collectNotes(f.d,208000,[]));
  // One real lock from home, the live board and the eventual filed report.
  const same=game(), {d,m}=same;
  delete Y.mods.oneq;
  let saved;
  ctx.TextEncoder=TextEncoder;
  Object.assign(Y,{
    esc:x=>String(x??'').replace(/[&<"]/g,'_'),careerKey:(_,k)=>k,perfAll:()=>({games:[]}),
    loadJson:(_,v)=>saved ? JSON.parse(saved) : v,saveJson:(k,v)=>{assert.equal(k,'oneq');saved=JSON.stringify(v);}
  });
  const prev=same.q.ev;
  const past=prev.concat(prev).map(({gf,g},i)=>({
    date:i<7?'2030-08-'+(10+i):'2030-09-'+(10+i),opp:'가상 구단 '+i,home:true,gf,ga:0,comp,season,
    men:[],ev:Array.from({length:gf},(_,j)=>({us:true,t:23+j,who:i>=7 && j<g?'프리스케':j?'스탠스필드':'이와타'}))
  }));
  d.next=[{date,opp:opponent,home:true,comp,league:true}];
  d.squad=[{name:'프리스케',id:1,goals:7}];
  Y.mods.recq.rows=()=>past;
  const e={...event,pid:'i1',before:past.slice(0,7),after:past.slice(7)};
  Y.mods.decide.read=()=>({events:[e],all:past,games:past});
  run(read('oneq'),'oneq');
  const Q=Y.mods.oneq;
  const liveMatch=d.liveMatch;
  delete d.liveMatch;
  const html=Q.card(d), lock=Q.current(d);
  assert.equal(lock.kind,'share'); assert(html.includes(Q.question(lock)));
  d.liveMatch=liveMatch;
  Y.mods.decide.read=stop;
  const open=same.turn(); assert.equal(open.main,Q.question(lock));
  same.goal();
  const hit=same.turn(210000); assert.equal(hit.sub,open.main);
  S.words=['boardchat'];
  B.relayBoardChat(m,210000,null);
  const before=entries.get('yagobi.boardchat.v1');
  B.relayBoardChat(m,210001,hit);
  const during=entries.get('yagobi.boardchat.v1');
  assert.equal(JSON.parse(during).cards[0].main,hit.main);
  size=Buffer.byteLength(during)-Buffer.byteLength(before);
  assert(size>0 && size<1024);
  same.goal('이와타'); same.end(false); assert(!same.turn(300000));
  past.push({date,opp:opponent,home:true,gf:2,ga:0,comp,season,
    men:[{id:1,n:'프리스케',min:90,m:{id:1,goals:0}}],
    ev:[{us:true,t:63,who:'스탠스필드'},{us:true,t:81,who:'이와타'}]});
  const answer=same.turn(301000);
  assert.equal(answer.main,Q.reply(Q.history(d)[0])); assert.equal(answer.sub,open.main);
  assert(!same.turn(308000)); assert.equal(Q.history(d).length,1);
  samples=[open,hit,answer];
  if(preview) {
    let css='';
    ctx.document.createElement=()=>({});
    ctx.document.head={appendChild:node=>{css=node.textContent;}};
    ctx.sheet(); localStorage.setItem('yagobi.boardchat.look','w1');
    const pitch=(c,i)=>'<section class="pitch"><div class="lines"></div><div class="score"><span>'+['00:20','62:40','90:00'][i]+'</span> 버밍엄 <b>'+i+' : 0</b> 밀월</div>'+
      '<div id="stBoard"><div id="ovBoard" class="w1">'+ctx.draw(c,{cards:[c],tm:{}})+'</div></div></section>';
    const html=samples.map((c,i)=>'<article><h2>'+['킥오프','결정적인 순간','경기 종료'][i]+'</h2>'+pitch(c,i)+'</article>');
    const style='body{background:#141311;color:#f9f6ef;display:grid;place-items:center;margin:0;min-height:100vh;font-family:"Malgun Gothic",sans-serif}'+
      'main{width:min(86vw,1520px);display:grid;grid-template-columns:1fr 1fr;gap:20px 28px}article:first-child{grid-column:1/-1}h2{margin:0 0 10px;font-size:18px;color:#ffce69}'+
      '.pitch{border-radius:12px;position:relative;background:repeating-linear-gradient(90deg,#235e48 0%,#235e48 6.25%,#29664e 6.25%,#29664e 12.5%);height:clamp(205px,23vh,295px);overflow:hidden}'+
      'article:first-child .pitch{height:clamp(255px,38vh,530px)}.lines,.lines:after,.pitch:before{position:absolute;content:""}.lines{inset:16px;border:2px solid #ffffff70}'+
      '.pitch:before{top:16px;bottom:16px;left:50%;width:2px;background:#ffffff70}.lines:after{border-radius:50%;height:39%;aspect-ratio:1;top:50%;left:50%;transform:translate(-50%,-50%);border:2px solid #ffffff70}'+
      '.score{position:absolute;left:25px;top:24px;background:#10192c;font-size:15px;font-weight:700;padding:8px 12px;border-radius:5px}.score span{color:#bfd2e9;margin-right:8px}.score b{font-size:18px;color:#ffcf6f;margin:0 9px}'+
      '#stBoard{position:absolute;right:26px;bottom:24px;width:min(720px, calc(100% - 52px))}#ovBoard.w1{width:100%;margin:0}article:not(:first-child) #stBoard{width:min(590px,calc(100% - 52px))}';
    process.stdout.write('<!doctype html><html lang="ko"><meta charset="utf-8"><title>오늘의 질문 · 정보판</title><style>'+css+style+'</style><main>'+html[1]+html[0]+html[2]+'</main></html>');
    return;
  }
  console.log('PASS',path.basename(path.dirname(live)),'정보판 7종, 경기당 최대 3번, 꺼짐, 전술, 골 장면, 스포일러, 다시보기, 우선순위, 종료. 표본 정보판 증가분',size,'B');
}
const editions=fs.existsSync(path.join(source,'mod-relay.js'))?[source]:['ai/SeasonRecapAI/live','basic/SeasonRecap/live'].map(s=>path.join(source,s));
for(const live of preview?editions.slice(0,1):editions)test(live);
