#!/usr/bin/env node
// node dev/checks/cases/state.cjs [live 폴더]  —  가상 구단, 스크립트와 메모리 저장소만 사용.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const root = path.resolve(__dirname,'../../..');
function check(live) {
  const js = k => fs.readFileSync(path.join(live,'mod-' + k + '.js'),'utf8').replace(/\r\n/g,'\n');
  const db = new Map(), localStorage = { getItem:k => db.get(k) ?? null, setItem:(k,v) => db.set(k,String(v)), removeItem:k => db.delete(k) };
  const Y = { mods:{ovck:{core:{checked:v => v.on !== false}}}, state:{}, cleanName:s => String(s || '').trim(),
    mcMinute:m => parseInt(m.time,10) + Number(m.time.includes(':')), mcHalf:m => m.period === 'HalfTime' ? 'ht' : m.period === 'SecondHalf' ? '2h' : '1h',
    mcIncKind:s => String(s)==='1' ? 'goal' : s==='RedCard' ? 'red' : '', spoilSc:m => ({hs:+m.hs, as:+m.as}),
    isFriendlyComp:c => /친선/.test(c), diag:(k,e) => { throw e; } };
  const ctx = vm.createContext({ YG:Y, localStorage, location:{search:'?st=1'}, document:{addEventListener(){},getElementById(){return true;}},
    addEventListener(){}, setTimeout(){throw Error('new timeout');}, setInterval(){throw Error('new interval');} });
  ctx.window = ctx;
  const run = (k, code) => vm.runInContext(code,ctx,{filename:k,timeout:3000});
  const expose = (k,code) => run(k,js(k).replace(/\}\)\(\);\s*$/,() => '\n' + code + '\n})();'));
  run('relay',js('relay'));
  expose('infm','window.board={said7Turn,said7Deck,PN,S,SCORER_UP,collectNotes};');
  expose('ovstudio','window.studio={boardCardRows,toggleCard};');
  const web = js('chatboard');
  run('chatboard',web.slice(0,web.lastIndexOf('\n  style();')) + '\nwindow.cardHtml=cardHtml;})(window.YG);');
  const B = ctx.board, club = '한빛', date = '2031-05-15', fixture = (i, home=true, w='W', t=60) => {
    const ev = [{t,us:true}];
    if (w !== 'W') ev.push({t:86,us:false});
    if (w === 'L') ev.push({t:90,us:false});
    return { date:new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10), club, home, gf:1, ga:ev.length-1, ev };
  };
  const list = (n,home=true) => Array.from({length:n},(_,i) => fixture(i,home,['W','D','L'][i%3]));
  let serial=0;
  function game(rows,home=true,late=false) {
    const m = { date, home:home?club:'강서', away:home?'강서':club, mineHome:home, gcRun:String(++serial),
      live:true, hs:0, as:0, period:'FirstHalf', time:'00:00', hInc:[], aInc:[] };
    const d = Y.state.data = {club,gameDate:date,career:'가상',season:'2030/31',liveMatch:{match:m}};
    const deck = {id:'board',mid:[m.date,m.home,m.away].join('|'),cards:[{k:'stat',key:'stat',c1:'#425a7c'}],tm:{}};
    let calls=0;
    if (rows) Y.mods.recq = { rows:()=>{calls++;return rows;} };
    B.PN.said=null; B.PN.item=null; B.PN.goal=null; B.PN.mid=deck.mid; B.PN.deck=deck;
    if (!late) Y.said7.tick(d);
    function tick(t='60:12',u=1,v=0) {
      m.period=t==='ht'?'HalfTime':'SecondHalf';m.time=t==='ht'?'47:20':t;
      m.hs=home?u:v;m.as=home?v:u;
      const goals = (n,our) => Array.from({length:n},(_,i)=>({type:'1',time:our?(t==='ht'?'45+2':(t==='59:10'?'58':'60')):'72',p:'선수'+i}));
      m.hInc=goals(m.hs,home);m.aInc=goals(m.as,!home);
      Y.said7.tick(d);
    }
    return {m,d,deck,tick,turn:(now=100000,busy=false)=>B.said7Turn(d,m,deck,now,busy),calls:()=>calls};
  }
  for (const rows of [[],list(4),list(4).concat({...fixture(5),ev:null},{...fixture(6),ev:[]},{...fixture(7),ev:[{us:true,t:null}]},
    {...fixture(8),date},{...fixture(9),date:'2031-06-10'},{...fixture(10),club:'이전 구단'},{...fixture(11),id:'2027-01-12|이전 구단|상대'})]) {
    const f=game(rows);f.tick();assert.equal(f.turn(),null);f.turn();assert.equal(f.calls(),1);
  }
  {
    const f=game(list(5));
    f.tick('59:10');assert.equal(f.turn(),null);assert.equal(f.calls(),0);
    f.tick();const c=f.turn();assert.equal(c.main,'5경기 2승 2무 1패');assert.equal(c.tag,'지난 기록');
    assert.equal(c.sub,'60분에 한 골 앞섰던 홈·원정 전체 경기');assert.equal(c.form,'WDLWD');
    assert.equal(f.turn(105999),c);assert.equal(f.turn(106000),null);
    f.tick('80:00');assert.equal(f.turn(150000),null);assert.equal(f.calls(),1); // Same message.
    for(const look of ['w1','w2']){
      localStorage.setItem('yagobi.boardchat.look',look);
      const html=ctx.cardHtml(c,B.said7Deck(f.deck,c));
      assert(html.includes(c.main) && html.includes(c.sub) && html.includes('최근 5경기'));
      const attack=ctx.cardHtml({...c,form:'<script>',main:'<script>'},f.deck);
      assert(!attack.includes('<script>'));
    }
  }
  for (const home of [true,false]) for(const n of [7,8]) {
    const f=game(list(n,home).concat(fixture(n,!home)),home,true);f.tick();
    const c=f.turn();assert.equal(c.main,n===7?'8경기 4승 2무 2패':'8경기 3승 3무 2패');
    assert(c.sub.includes(n===7?'홈·원정 전체':home?' 홈 경기':' 원정 경기'));
    assert.doesNotMatch(c.main+c.sub,/예상|확률|승률|%/);
  }
  {
    const f=game([...list(5),...Array.from({length:5},(_,i)=>fixture(i+5,true,'W',45))]);
    f.tick('ht');B.S.words=['boardchat'];
    const c=B.collectNotes(f.d,100000,[]);assert(c.atHalf);assert.equal(c.main,'5경기 5승 0무 0패');
    assert.equal(B.collectNotes(f.d,101000,[]),c);assert.equal(B.collectNotes(f.d,106000,[]),null);
    B.S.cfg={times:{board:4}};
    const deck=B.said7Deck({...f.deck,cards:[...f.deck.cards,{key:'half1',sc:[1,0]}]},c);
    assert(deck.cards.some(r=>r.key==='half1'));
    f.tick();assert.equal(f.turn(130000).main,'10경기 7승 2무 1패');
    f.tick('80:20',1,1);assert.equal(f.turn(160000),null);assert.equal(f.calls(),1);
  }
  {
    const f=game(list(8));f.tick();assert(f.turn());
    Y.mods.infm.cancelGoal(f.m,true,0,0);assert.equal(f.turn(100100),null);
    f.tick('60:13',0,0);assert.equal(f.turn(100200),null);
  }
  {
    const f=game(list(8));f.tick();assert(f.turn());f.tick('60:14',0,0);assert.equal(f.turn(100200),null);
  }
  {
    const f=game(list(8));f.tick();B.SCORER_UP.until=105000;assert.equal(f.turn(),null);
    B.SCORER_UP.until=0;assert.equal(f.turn(105100,true),null);
    B.PN.item={major:true};B.PN.until=107000;assert.equal(f.turn(105200),null);
    assert(f.turn(107100));f.m.done=true;Y.said7.tick(f.d);assert.equal(f.turn(107300),null);
  }
  {
    const f=game(list(8)), shown=Y.spoilSc;
    for(const vis of [{wait:true},{ft:1},{hs:0,as:0}]){ Y.spoilSc=()=>vis;f.tick();assert.equal(f.turn(),null); }
    Y.spoilSc=shown;f.tick();assert(f.turn());
  }
  {
    const f=game(list(8));f.tick();f.m.hInc[0].time='61';assert.equal(f.turn(),null);
  }
  {
    const row=()=>ctx.studio.boardCardRows({}).find(r=>r[4]==='data-ovscard="state"');
    assert(row()[3]);ctx.studio.toggleCard('state');assert(!row()[3]);
    const f=game(list(8));f.tick();assert.equal(f.turn(),null);assert.equal(f.calls(),0);
    ctx.studio.toggleCard('state');assert(row()[3]);assert(f.turn());
  }
  {
    const f=game(list(6));f.d.gameDate='2027-01-04';f.tick();assert.equal(f.turn(),null);
    f.d.club='이전 구단';f.tick();assert.equal(f.turn(),null);
  }
  {
    // Each of the three checkpoints has a different cohort. No repeat on a paused clock.
    const tied=list(5).map((g,i)=>({...g,gf:1,ga:1,ev:[{t:60,us:true},{t:80,us:false}],res:'W',penWin:true}));
    const f=game(tied.concat(list(5).map((g,i)=>({...g,date:'2030-02-0'+(i+1)}))));
    f.tick('ht',0,0);assert.equal(f.turn().main,'10경기 2승 7무 1패');
    f.tick('60:00');assert.equal(f.turn(130000).main,'10경기 2승 7무 1패');
    f.tick('80:00',1,1);const end=f.turn(170000);
    assert.equal(end.main,'5경기 0승 5무 0패');assert.match(end.sub,/80분에 비기고 있던/);
    assert.equal(f.turn(176001),null);assert.equal(f.calls(),1);
  }
  {
    const f=game(list(8));B.S.words=['goal'];Y.state.gs={id:f.deck.mid,cur:{at:99000}};
    f.tick();assert.equal(f.turn(),null);assert(f.turn(106100));
    B.S.words=[];delete Y.state.gs;
  }
  {
    const f=game(list(8));f.tick();f.m.aInc.push({time:'60',type:'RedCard'});Y.said7.tick(f.d);
    assert.equal(f.turn(),null);
  }
  {
    const f=game(list(8));f.tick();assert(f.turn());f.d.gameDate='2027-01-03';
    assert.equal(f.turn(102000),null);assert.equal(f.calls(),1);
  }
  const raw=(n)=>list(n).map((r,i)=>({date:r.date,id:[r.date,club,'상대'+i].join('|'),home:club,away:'상대'+i,
    hs:r.gf,as:r.ga,mineHome:true,ev:r.ev.map(g=>({k:'goal',t:g.t,home:g.us})),hMen:Array.from({length:11},(_,j)=>({name:'선수'+j}))}));
  let archive = raw(5);
  archive[1].pen='W';
  archive.push({...archive[0],date:'2029-08-01',ev:null},{...archive[0],date:'2029-09-01',home:'이전 구단'});
  Y.mcStore=()=>({list:archive}); Y.recordMatches=()=>[];
  delete Y.mods.recq;
  {
    const f=game(null);f.tick();assert.equal(f.turn().main,'5경기 2승 2무 1패');
  }
  archive=raw(364);
  run('recq',js('recq'));
  const rows=Y.mods.recq.rows;let calls=0;
  Y.mods.recq.rows=d=>{calls++;return rows(d);};
  const f=game(null);f.tick();const then=performance.now(), c=f.turn(), ms=performance.now()-then;
  assert.equal(c.main,'364경기 122승 121무 121패');assert.equal(c.form.length,14);
  f.tick('80:33');f.turn(220000);assert.equal(calls,1);
  console.log('PASS',path.relative(root,live),'state 화면 첫 계산 (recq.rows 포함) 364경기',ms.toFixed(2)+'ms');
}
for(const live of process.argv.length>2 ? [path.resolve(process.argv[2])] : ['ai/SeasonRecapAI/live','basic/SeasonRecap/live'].map(v=>path.join(root,v))) check(live);
