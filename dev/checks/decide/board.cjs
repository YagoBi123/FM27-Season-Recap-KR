// node board.cjs [소스 폴더 또는 live 폴더]  ·  --html 선택 시 가상 정보판 미리보기 출력
// 화면 모듈의 실제 정보판 경로를 메모리 저장소와 가상의 경기로 확인합니다.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const preview = process.argv.includes('--html');
function test(live) {
  const read = key => fs.readFileSync(path.join(live, 'mod-' + key + '.js'), 'utf8').replace(/\r\n/g, '\n');
  const store = new Map();
  const localStorage = {
    getItem:k => store.get(k) ?? null, setItem:(k,v) => store.set(k,String(v)), removeItem:k => store.delete(k)
  };
  const timer = () => { throw Error('정보판에 타이머를 만들었어요'); };
  const Y = {
    mods:{ovck:{core:{checked:v => v.on !== false}}}, state:{}, cleanName:s => String(s || '').trim(),
    mcMinute:m => 1 + parseInt(m.time,10), mcIncKind:() => '', isFriendlyComp:c => /친선/.test(c),
    spoilSc:m => ({hs:m.hs, as:m.as}), diag:(k,e) => { throw e; }
  };
  const ctx = vm.createContext({ YG:Y, localStorage, location:{search:'?st=1'}, setTimeout:timer, setInterval:timer,
    document:{addEventListener(){},getElementById(){return true;}}, addEventListener(){} });
  ctx.window = ctx;
  const run = (k,code = read(k)) => vm.runInContext(code,ctx,{filename:k,timeout:3000});
  const expose = (k,api) => run(k,read(k).replace(/\}\)\(\);\s*$/,() => '\n' + api + '\n})();'));
  run('relay');
  expose('infm','window.board={said7Turn,said7Deck,PN,SCORER_UP,S};');
  expose('ovstudio','window.studio={boardCardRows,toggleCard};');
  const web = read('chatboard');
  run('chatboard', web.slice(0,web.lastIndexOf('\n  style();')) + '\nwindow.cardHtml=cardHtml;window.makeStyle=style;})(window.YG);');
  const board = ctx.board, studio = ctx.studio;
  const row = v => studio.boardCardRows(v || {}).find(r => r[4] === 'data-ovscard="decide"');
  const date = '2031-08-28', season = '2031/32', club = '은하', previous = '해솔';
  const transfer = {date:'2031-08-01', confirmed:'2031-08-01', name:'김하늘', from:previous, kind:'in', inclusive:false};
  const form = {date:'2031-08-01', confirmed:'2031-08-05', kind:'form', to:'4-3-3', inclusive:true};
  let serial = 0;
  function game(n, event = transfer, opt = {}) {
    const opponent = opt.opp || '누리', mh = !opt.away;
    const m = {date, home:mh ? club : opponent, away:mh ? opponent : club, mineHome:mh, comp:'가상 리그',
      gcRun:String(++serial), live:true, hs:0, as:0, period:'FirstHalf', time:'00:00', hInc:[], aInc:[]};
    const d = Y.state.data = {club, gameDate:date, career:'가상', division:m.comp, season, liveMatch:{match:m}};
    const deck = {id:'board', mid:[date,m.home,m.away].join('|'), cards:[{k:'stat',key:'stat'}], tm:{}};
    const events = opt.events || [event];
    const past = Array.from({length:n},(_,i) => ({
      date:'2031-08-' + String(i + (event.inclusive ? 1 : 2)).padStart(2,'0'), season,
      gf:i < 6 ? 2 : i === 6 ? 1 : 0, ga:1, league:!(opt.cup && i === 0)
    }));
    if (!event.inclusive) past.unshift({date:event.date, season, gf:5, ga:0, league:true});
    const all = [...past, {date, season, gf:4, ga:0, league:true}, {date:'2031-08-29', season, gf:2, ga:0, league:true}];
    let reads = 0;
    const api = Y.mods.decide = {read:(current,s) => {
      assert.equal(current,d); assert.equal(s,season); reads++;
      return {events, all, games:all.filter(g => g.league)};
    }};
    board.PN.said = board.PN.item = board.PN.goal = null;
    const tick = () => Y.said7.tick(d);
    const turn = (now = 100000,busy = false) => board.said7Turn(d,m,deck,now,busy);
    tick();
    return {tick, turn, m, d, deck, api, reads:() => reads};
  }

  assert(row()[3]); assert(!row({on:false})[3]);
  studio.toggleCard('decide');
  const disabled = game(4);
  assert.equal(disabled.turn(),null); assert.equal(disabled.reads(),0);
  studio.toggleCard('decide');
  assert(row()[3]); assert.equal(disabled.turn().key,'decide');

  for (const n of [0,1,2,3,5,6,7,8,10,15]) {
    const f = game(n);
    assert.equal(f.turn(),null); assert.equal(f.turn(),null); assert.equal(f.reads(),1);
  }
  for (const away of [true,false]) {
    const f = game(4,transfer,{away});
    assert.equal(f.turn(99000,true),null);
    board.SCORER_UP.until = 100500; assert.equal(f.turn(),null); board.SCORER_UP.until = 0;
    const card = f.turn(101000);
    assert.equal(card.key,'decide'); assert.match(card.main,/김하늘 영입 뒤 5번째 경기/);
    assert.equal(card.sub,'지난 4경기 승점 12점');
    assert.equal(f.turn(106999),card); assert.equal(f.turn(107000),null); assert.equal(f.reads(),1);
    const extended = board.said7Deck(f.deck,card);
    assert.equal(extended.cards[0],card); assert.equal(f.deck.cards.length,1);
    assert.equal(f.deck.cards[0].key,'stat');
    f.m.live = false; f.tick(); f.m.live = true; f.tick();
    board.PN.said = null; assert.equal(f.turn(120000),null);
    for (const look of ['w1','w2']) {
      localStorage.setItem('yagobi.boardchat.look',look);
      const html = ctx.cardHtml(card,extended);
      assert(html.includes(card.main) && html.includes(card.sub));
      assert(!ctx.cardHtml({...card,main:'<script>',sub:'<img>'},f.deck).match(/<script>|<img>/));
    }
  }
  const tenth = game(9,form);
  assert.equal(tenth.turn().main,'4-3-3으로 바꾸고 10번째 경기');
  assert.equal(tenth.turn().sub,'지난 9경기 승점 19점');
  const cup = game(4,{...transfer,kind:'out'},{cup:true});
  assert.match(cup.turn().main,/방출 뒤/);
  assert.equal(cup.turn().sub,'지난 공식전 4경기 4승 0무 0패');
  assert.match(game(9,{...transfer,kind:'tactic'}).turn().main,/전술 변경 뒤/);
  const starter = {...transfer,kind:'starter',inclusive:true,confirmed:'2031-08-08'};
  assert.match(game(9,starter).turn().main,/주전 기용 뒤/);
  assert.equal(game(4,{...form,confirmed:date}).turn(),null);
  assert.equal(game(7,{...starter,confirmed:date},{opp:previous}).turn(),null);
  assert.equal(game(4,{...transfer,date}).turn(),null);
  assert.equal(game(4,transfer,{events:[]}).turn(),null);
  assert.equal(game(4,transfer,{events:[transfer,{...transfer,date:'2031-08-04',from:'다른 팀'}],opp:previous}).turn(),null);
  assert.equal(game(2,transfer,{opp:previous + ' B'}).turn(),null);
  for (const n of [2,4,9]) {
    const f = game(n,transfer,{away:true,opp:previous});
    assert.match(f.turn().sub,/옛 팀/); assert.equal(f.turn(106500),null); assert.equal(f.reads(),1);
  }
  const long = game(4,{...transfer,name:'Maximilian <script>VeryLongFamilyName</script>'});
  assert(!/[<>]/.test(long.turn().main));
  assert(long.turn().main.length < 26);
  for (const props of [{replay:true},{done:true},{comp:'친선'},{live:false},{period:'HalfTime'}]) {
    const f = game(4); Object.assign(f.m,props);
    if (props.period) Y.mods.recq = {rows:() => []};
    f.tick(); assert.equal(f.turn(),null); assert.equal(f.reads(),0);
  }
  const rollback = game(4);
  assert(rollback.turn()); rollback.d.gameDate = '2031-07-01'; assert.equal(rollback.turn(100100),null);
  const changed = game(4);
  assert(changed.turn()); changed.d.season = '2032/33'; assert.equal(changed.turn(100100),null);
  const pending = game(4);
  delete Y.mods.decide;
  let requests = 0;
  Y.loadDecide = () => { requests++; };
  assert.equal(pending.turn(),null); assert.equal(pending.turn(),null); assert.equal(requests,1);
  Y.mods.decide = pending.api; assert(pending.turn()); assert.equal(pending.reads(),1);
  const feed = game(4);
  delete Y.mods.decide; Y._feed = () => {};
  assert.equal(feed.turn(),null); assert.equal(requests,1);
  if (preview) {
    let css = '';
    ctx.document.createElement = () => ({});
    ctx.document.head = {appendChild:node => {css = node.textContent;}};
    ctx.makeStyle();
    delete Y._feed;
    localStorage.setItem('yagobi.boardchat.look','w1');
    const cards = [[4],[9,form],[6,transfer,{opp:previous,away:true}]].map(args => {
      const f = game(...args), card = f.turn();
      return ctx.cardHtml(card,{...f.deck,cards:[card]});
    });
    process.stdout.write('<!doctype html><html lang="ko"><meta charset="utf-8"><title>결정의 전과 후 · 정보판</title><style>' +
      css + 'body{font:16px "Malgun Gothic",sans-serif;margin:0;background:#091422;color:#eef5ff;display:grid;place-items:center;min-height:100vh}' +
      'main{width:min(560px,95vw)}h1{font-size:28px;letter-spacing:-1px;margin:0 0 6px}p{font-size:14px;color:#adbfcd;margin:0 0 26px}' +
      '#ovBoard{display:grid;gap:14px}.st-history{outline:1px solid #24364c}</style><main><h1>결정의 전과 후</h1>' +
      '<p>가상 경기로 본 정보판이에요. 한 경기에는 카드가 한 번만 나와요.</p><section id="stBoard"><div id="ovBoard" class="w1">' +
      cards.join('') + '</div></section></main></html>');
    return;
  }
  // 실제 저장 경기 형식으로 recq, 선발 모양 판정, 결정 모듈을 거쳐 정보판까지 연결해요.
  // 저장 시점의 form은 14경기 모두 같아요. 선수의 선발 위치는 6번째부터 달라져요.
  delete Y._feed;
  const real = game(9,form);
  delete Y.mods.recq;
  delete Y.mods.decide;
  const shapeA = [1,4,8,16,16,1024,1024,256,512,16384,16384];
  const shapeB = [1,4,8,16,16,1024,1024,1024,2048,4096,16384];
  const archive = Array.from({length:14},(_,i) => ({
    date:'2031-08-' + String(i+1).padStart(2,'0'), season, mineHome:true, home:club, away:'상대'+i,
    comp:real.d.division, hs:i < 11 ? 2 : i === 11 ? 1 : 0, as:1, id:'fixture'+i, form:'3-2-5',
    hMen:(i < 5 ? shapeA : shapeB).map((slot,id) => ({name:'선수'+id,id,slot}))
  }));
  Y.recordMatches = () => [];
  Y.mcStore = () => ({list:archive});
  Y.careerKey = (d,k) => k;
  Y.loadJson = () => null;
  const app = fs.readFileSync(path.join(live,'app.js'),'utf8').replace(/\r\n/g,'\n');
  function part(a,b) {
    const i = app.indexOf(a), j = app.indexOf(b,i);
    assert(i > 0 && j > i,a);
    return app.slice(i,j);
  }
  run('shape',part('  var MC_BITS = ','  var MC_POS_ORDER = ') + '\n' +
    part('  function shapeOfPos(P)','  function menShape(') + '\n' +
    part('  window.YG.startShape =','  window.YG.collect ='));
  run('recq');
  run('decide');
  assert.equal(real.turn()?.main,'4-3-3으로 바꾸고 10번째 경기');
  assert.equal(real.turn()?.sub,'지난 9경기 승점 19점');
  console.log('PASS',path.basename(path.dirname(live)),'정보판 5·10경기, 옛 팀, 보류·중복·되감기, 설정, 웹 표시, 선발 위치 연동');
}
const source = path.resolve(process.argv.slice(2).find(s => s !== '--html') || '.');
const editions = fs.existsSync(path.join(source,'mod-relay.js')) ? [source] :
  ['ai/SeasonRecapAI/live','basic/SeasonRecap/live'].map(dir => path.join(source,dir));
for (const live of preview ? editions.slice(0,1) : editions) test(live);