// From src/: node dev/checks/ef8b_test.js [path/to/live ...]. No game, server or dependencies.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const roots = process.argv.slice(2);
if (!roots.length) roots.push(...['ai/SeasonRecapAI','basic/SeasonRecap'].map(p => path.resolve(__dirname, '../../', p, 'live')));
for (const root of roots) {
  const read = name => fs.readFileSync(path.join(root,name+'.js'),'utf8');
  const app = read('app'), seg = read('mod-efseg'), desk = read('mod-desk10');
  assert.doesNotMatch(desk,/segmentDesk|yagobi\.desk\.seg|\bSEG_KEY\b/);
  assert.doesNotMatch(seg,/localStorage|sessionStorage|fetch\(|XMLHttpRequest|setInterval|setTimeout/);
  function part(a,b) {
    const i=app.indexOf(a), j=app.indexOf(b,i+1);
    assert(i>=0 && j>i, a); return app.slice(i,j);
  }
  const card = part('  function efMatch(d)', '  // ht-sheet-v1: the fold');
  assert.doesNotMatch(card,/loadMod\(['"](?:desk10|efseg)|이 구간의 기록이 아직 없어요/);
  const i = app.indexOf("closest('[data-efseg]')"), bind = "    v.addEventListener('click',";
  const click = app.slice(app.lastIndexOf(bind,i),app.indexOf(bind,i));
  assert.match(click,/loadMod\('efseg'/);
  let listener, queue=[], focused=0, gameHtml, grid=false, classic=false;
  const state={view:'game'}, YG={mods:{}}, empty=()=>'', no=()=>false, yes=()=>true;
  const ctx={
    v:{addEventListener:(type,fn)=>listener=fn, querySelector:()=>({focus(){focused++;}})},
    state,YG,window:{YG}, isMini:false, isOverlay:false, gameLive:d=>d?.liveMatch?.match?.live,
    loadMod:(name,fn)=>{assert.equal(name,'efseg');queue.push(fn);},
    renderGame:d=>gameHtml=ctx.matchCentreCard0(d,true),
    mcId:m=>m.date, mcMinute:m=>m.minute, mcIsFT:no, mcHalf:empty,
    localStorage:{getItem:empty}, flCss:empty, efStamp:(updated,fresh)=>fresh?'STAMP':'STAMP_OLD', mcSplitOn:no, mcOppSt:empty, mcLogo:empty, num:(v,dp)=>v.toFixed(dp), esc:String,
    mcDeskOn:()=>!classic, mcLay:()=>grid?'grid':'pitch', MC_FT:{}, coachOn:no, coachLiveBox:empty,
    capOnFm:no, liveSlotHtml:empty, mcSquadRace:()=>'RACE', mcXgChart:()=>'XG', mcWatch:()=>'WATCH',
    gmRaceHtml:()=>'TABLE', gmScoresHtml:()=>'SCORES', mcViewBtn:empty,mcViewTab:no,mcXgToggle:empty,labOn:no,
    mcMenBlock:(d,m,mh,mine,ef)=>'PLAYERS'+(ef.chips?ef.chips(mine[0]):''),
    mlbFlm:empty, mlbFlowHead:empty, mlbFlowBody:()=>'FLOW',mcTimeline:(m,ev)=>'TIMELINE'+ev.length,
    lcolMode:empty,lcolPick:()=> 'chat',lcolAuto:empty, mcShapeHtml:()=>'SHAPE',modPiece:()=>'CHAT',
    mcScore:m=>'SCORE'+m.hs,cupAggLine:empty,mcSt:(m,h,k)=>(h?m.hStats:m.aStats)[k], v6On:no
  };
  vm.createContext(ctx);
  vm.runInContext(part('  var MC_BARS =','  // 5.23.2') + part('  function mcBarsRest(', '  // Our players in the order') + part('  function mcMenKeep(m)', '  // v5.17.7: the game also') + card + click,ctx);
  const pts = [
    {t:11,hh:1,ah:2,hx:.1,ax:.2,tv:15},{t:21,hh:4,ah:3,hx:.42,ax:.25,tv:15},{t:31,hh:6,ah:7,hx:.79,ax:.7,tv:15}
  ];
  function live(id='A') {
    const m={live:true,minute:31,home:'A',away:'B',hs:2,as:1,date:id,mineHome:true,
      hStats:{TotalShots:6,ExpectedGoals:.79},aStats:{TotalShots:7,ExpectedGoals:.7},hMen:[{name:'Lee'}]};
    state.mcS={live:{id,pts,ev:[{t:3},{t:25}]}};
    state.data={career:'First',club:'A',liveMatch:{match:m}};
    ctx.renderGame(state.data);
  }
  function pick(mode){listener({target:{closest:()=>({getAttribute:()=>mode})}});}
  function flush(){queue.splice(0).forEach(fn=>fn());}
  function check(mode, shots) {
    assert.match(gameHtml,new RegExp('data-efseg="'+mode+'" aria-pressed="true"'));
    for (const x of ['FLOW','XG','PLAYERS','CHAT','TIMELINE2','SCORE2','STAMP','mtc-bar', classic?'mtc-grid':'mtc-desk'])
      assert(gameHtml.includes(x), x+' disappeared from '+mode);
    assert.match(gameHtml,new RegExp('>'+shots+'<[^<]+<span class="tr l"[^]*?<em>슈팅</em>'));
  }
  live(); check('all',6); assert.equal(queue.length,0);
  pick('last'); assert.equal(queue.length,1);
  live('B'); vm.runInContext(seg,ctx); flush(); check('all',6); assert.equal(focused,0);
  const before=JSON.stringify(state.data);
  for (const layout of ['pitch','grid','classic']) {
    classic=layout==='classic'; grid=layout==='grid';
    for (const [mode,shots] of [['last',2],['prev',3],['all',6]]) { pick(mode);flush();check(mode,shots); }
  }
  assert.equal(focused,9);assert.equal(JSON.stringify(state.data),before);
  pick('last');flush();live('C');check('all',6);
  for (const flag of ['isMini','isOverlay']) {
    ctx[flag]=true;ctx.renderGame(state.data);assert.doesNotMatch(gameHtml,/data-efseg/);ctx[flag]=false;
  }
  // A missing feed reuses the previous list. Clicking must not reclassify the same object as fresh.
  const fresh=state.data.liveMatch.match;
  state.data.liveMatch.match={...fresh,minute:32,hMen:[]};ctx.renderGame(state.data);
  assert.match(gameHtml,/STAMP_OLD/);pick('last');flush();assert.match(gameHtml,/STAMP_OLD/);
  state.data.liveMatch.match={...fresh,minute:33};ctx.renderGame(state.data);assert.doesNotMatch(gameHtml,/STAMP_OLD/);
  const api=YG.mods.efseg, m=state.data.liveMatch.match, snap=(t,home=true,stale=false,flow=[])=>api.segmentDesk('D',t,m,home,flow,stale);
  api.select('D','last');
  assert(!snap(31).stats);assert(!snap(31,true,false,[pts[0],pts[2]]).stats);
  assert(!snap(31,true,false,[pts[1],{...pts[2],tv:1}]).stats);
  const zero={t:21,hh:0,ah:0,hx:0,ax:0};
  const unknown=snap(31,true,false,[zero,pts[2]]);
  assert(!unknown.stats && !unknown.tiles);assert.match(unknown.caption,/전체 기록/);
  const measured=snap(31,true,false,[{...zero,tv:3}]);
  assert.equal(measured.stats.hStats.TotalShots,6);assert(!('ExpectedGoals' in measured.stats.hStats));
  const delayed=snap(31,true,false,[pts[1],{...pts[2],hh:5}]);assert.equal(delayed.stats.hStats.TotalShots,2);
  const away=snap(31,false,false,pts);assert.match(away.tiles,/>4</);assert.equal(away.stats.aStats.ExpectedGoals,.45);
  m.hStats={TotalShots:6,ShotsOnTarget:1,PassAttempts:33,PassCompleted:20,Pressures:4};
  m.hMen=[{name:'Lee',rating:6.4,passes:8,passesOk:7},{name:'Kim',rating:7.1,shots:1}];
  snap(31);
  m.hStats={TotalShots:9,ShotsOnTarget:3,PassAttempts:41,PassCompleted:26,Pressures:8};
  m.hMen=[{name:'Lee',rating:6.6,passes:11,passesOk:9},{name:'Kim',rating:7.2,shots:2}];
  const hot=snap(41);
  assert.match(hot.tiles,/75%/);assert.match(hot.tiles,/6\/8/);assert.match(hot.tiles,/>6\.90</);
  assert.match(hot.tiles,/\+0\.15/);assert.match(hot.tiles,/압박/);assert.match(hot.tiles,/\(2\)/);
  assert.match(hot.chips(m.hMen[0]),/2\/3/);assert.match(hot.chips(m.hMen[1]),/슈팅 1/);
  assert(!snap(41,true,true).chips);
  m.hStats.PassCompleted=30;m.hStats.Pressures=1;
  assert.doesNotMatch(snap(41).tiles,/압박|패스 성공/);
  m.hs=m.as=0; assert(!snap(1).mode);
  console.log('EF-8b PASS',root,'· first click, delayed load, pitch/grid/classic, both intervals, sparse + away, players, stale, reset, mini/overlay');
}
