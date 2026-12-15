// node dev/checks/cases/r2_test.js [live directory]  (Playwright, XAI_CHROME optional)
'use strict';
const R2LIVE = require('path').resolve(process.argv[2] || require('path').join(__dirname,'../../../ai/SeasonRecapAI/live'));

// H1–H6, P1–P2. Use the shipped functions in isolation, with no FM connection.
;(function homeRoom() {
  const assert = require('node:assert/strict'), vm = require('node:vm');
  const read = file => require('node:fs').readFileSync(require('node:path').join(R2LIVE, file + '.js'), 'utf8').replace(/\r/g, '');
  const app = read('app'), rooms = read('mod-rooms'), qol = read('mod-qol');
  function take(src, names) {
    return names.split(' ').map(name => {
      const start = src.indexOf('  function ' + name + '(');
      assert(start >= 0, name);
      const line = src.indexOf('\n', start);
      return src.slice(start, src.slice(start, line).trim().endsWith('{') ? src.indexOf('\n  }', line) + 4 : line);
    }).join('\n');
  }
  const a = {state:{}, esc:String, num:(v,n=0)=> Number(v).toFixed(n), zoneSure:()=>false, zoneLabel:()=>'', titleWon:()=>false,
    rivPos:()=>'', formGames:()=>[], compPic:()=>'', getSim:d=>d.sim, noGamesYet:()=>false, tsStreak:()=>'', tsForm:()=>''};
  vm.runInNewContext(take(app, 'lgUp lgGap lgRace seasonGoalHtml saveKey md homeGoal sidePpg homeSides homeSideGrades openSideGrades dismissRoomToast'), a);
  const me = {pos:2, mine:true, points:21};
  const d = {career:'A', club:'FC', season:'2026/27', gameDate:'2026-10-27', status:{position:2, remaining:21, played:10, pace:72, ppg:2},
    table:[{pos:1, points:23, zone:'champion'}, me, {pos:3, points:20}, {pos:4,points:19}],
    sim:[{mine:true, probs:[0,1,0,0], exp:74}]};
  const current = a.seasonGoalHtml(d);
  assert.match(current, /선두와 2점 차 · 현재 선두 승점을 넘으려면 3점 필요/);
  assert.match(a.lgRace(d, me), /선두와 2점 차/);
  const tied = {...d, table:[{pos:1, points:21}, ...d.table.slice(1)]};
  assert.match(a.seasonGoalHtml(tied), /선두와 승점 동률/);
  assert.match(a.lgRace(tied, tied.table[0]), /2위와 승점 동률/);
  assert.doesNotMatch(current, /우승까지/);
  assert.match(current, /현재 속도 <b>72점/);
  assert.match(current, /모의 시즌 평균<\/em><b>74점/);
  const noSim = a.seasonGoalHtml({...d, sim:null});
  assert.match(noSim, /현재 속도 <b>72점/);
  assert.doesNotMatch(noSim, /모의 시즌 평균/);
  console.log('PASS H1 H2 · gap 2, threshold 3, tie, pace 72, simulation 74 and missing');

  const snapshot = {...d, records:{home:{played:7, won:4, drawn:2}, away:{played:6, won:3, drawn:1}}};
  let grades = 0;
  a.state.data = snapshot;
  a.sideFill = () => [{kind:'home', title:'홈 요새'}, {kind:'away', title:'원정 군단'}];
  a.tsLadder = () => { grades++; return 'LEVEL'; };
  const bars = a.homeSides(snapshot);
  assert.match(bars, /경기당 승점/);
  assert.match(bars, /data-side="home"><b>홈<\/b><i class="hm-ha-bar" style="--v:0\.666\d+"><\/i><em>2.00점 · 7경기/);
  assert.match(bars, /data-side="away".*1\.67점 · 6경기/);
  assert.match(a.homeSides({records:{home:{won:0, drawn:0, played:1}}}),/0.00점 · 1경기.*– · 0경기/);
  assert.match(bars, /<details class="hm-ha-more">/);
  const slot = {}, target = {open:false, classList:{contains:k=>k==='hm-ha-more'}, querySelector:()=>slot};
  a.openSideGrades({target}); assert.equal(grades, 0);
  target.open = true; a.openSideGrades({target});
  assert.equal(grades, 2); assert.match(slot.innerHTML, /LEVEL/);
  console.log('PASS H3 · PPG / 3, zero vs unknown, lazy grades');

  const q = {alFil:'co', Q:{d}, AL:{list:[{k:'co', ic:'💬', h:'비서', rd:0}]}, KIND:{co:['💬','비서']},
    Y:{checkRows:()=>({now:[{ic:'📨', t:'보류 건'}], pre:[]})}, esc:String, bell:()=>null, bellPaint:()=>{},
    document:{getElementById:()=>q.panel}, panel:{}, alLoad:()=>q.AL.list};
  vm.runInNewContext(take(qol,'unread dayLabel alHtml alToggle openAlarm'), q);
  q.alToggle(true); assert.doesNotMatch(q.panel.innerHTML,/지금 처리/);
  const node = textContent=>({textContent, classList:{contains:()=>true,toggle(){}},matches:()=>false, querySelector:()=>null});
  const first = node('소식 A'); first.nextElementSibling = node('소식 B');
  const parent = {insertBefore(){}}, view = {firstElementChild:first, querySelector:()=>null,querySelectorAll:()=>[],parentNode:parent};
  const bar = {setAttribute(){}}, r = {NF:{}, S:{view:'now',data:d}, $:id=>id==='view-now'?view:null, liveKey:()=>false, esc:String, window:{},
    Y:{...q.Y, qol:{alarm:q.openAlarm}}, document:{body:{classList:{toggle(){},contains:()=>false,add(){}}},
      createTreeWalker:()=>({nextNode:()=>null}),createElement:()=>bar}};
  vm.runInNewContext(take(rooms,'nfold'), r);
  r.nfold();
  assert.match(bar.innerHTML,/소식 2개 펼치기/);
  assert.match(bar.innerHTML,/오늘 할 일 1건/);
  assert.equal(q.unread(),1);
  let stopped = false;
  bar.onclick({target:{closest:k=>k==='[data-nfbell]'},stopPropagation(){stopped=true;}});
  assert(stopped && q.AL.open); assert.equal(q.alFil,'all');
  assert.match(q.panel.innerHTML,/지금 처리 1.*보류 건/); assert.equal(q.unread(),1);
  console.log('PASS H4 P1 · 2 news, 1 task, bell filter retained, home opens tasks');

  const events = {}, Y = {mods:{},esc:String};
  const env = {window:{YG:Y}, document:{head:{appendChild(){}},body:{classList:{contains:()=>false}},
    getElementById:()=>null, createElement:()=>({}), addEventListener:(name,fn)=>{events[name]=fn;}}};
  vm.runInNewContext(read('mod-sched'),env);
  const checks = Y.mods.sched.oneHtml({...d, next:[{date:d.gameDate, opp:'FOE'}],
    squad:Array.from({length:13},(_,i)=>({name:'Player'+(i+1),cond:i<6?60:95,sharp:i<6?90:60}))});
  assert.equal(Y.sched.checkCounts({r:Array(6),y:Array(7),g:[1]},true),'🔴 긴급 6 · 🟡 확인 7 · 🟢 좋은 소식 1');
  assert.match(app,/data-hhone="1".*esc\(checkSummary\)/);
  assert.match(checks,/긴급 6.*확인 7.*좋은 소식 1/);
  assert.match(checks,/긴급 5\/6 · 1건 더 보기/); assert.match(checks,/확인 4\/7 · 3건 더 보기/);
  assert.equal((checks.match(/실전 감각 낮음/g)||[]).length,4);
  function more(k,count) {
    const tail = {hidden:true}, button = {closest:s=>s==='[data-ysmore]'?button:s==='.ys-one',
      parentNode:{querySelector:()=>tail},getAttribute:()=>k,setAttribute(key,v){this[key]=v;}};
    events.click({target:button}); assert.equal(tail.hidden,false);
    assert.equal((tail.innerHTML.match(/class="ys-row"/g)||[]).length,count);
    assert.match(tail.innerHTML, k==='r' ? /Player6\b/ : /Player13\b/);
    assert.match(button.textContent,/접기/); assert.equal(button['aria-expanded'],'true');
    events.click({target:button}); assert.equal(tail.hidden,true);
  }
  more('y',3); more('r',1);
  console.log('PASS H5 · 4/7 and 5/6, expanded rows and collapse');

  assert.equal(a.homeGoal(d,current),current);
  assert.match(a.homeGoal({...d,gameDate:'2026-10-28'},''),/10\.27 저장 순위/);
  for (const change of [{career:'B'},{career:''},{club:'X'},{season:'2027/28'},{gameDate:'2026-10-26'}]) {
    a.homeGoal(d,current); const wait = a.homeGoal({...d,...change},'');
    assert.match(wait,/순위 받는 중/); assert.doesNotMatch(wait,/저장 순위|승점/);
  }
  a.homeGoal(d,current); a.state.tdGoal.at-=1800001; assert.match(a.homeGoal(d,''),/순위 받는 중/);
  console.log('PASS H6 · day label, save, club, season, rewind and expiry');

  let removed=0;
  a.$=id=>({classList:{contains:()=>id==='view-now'}});
  a.document={querySelector:s=>s==='.co-toast'?{remove(){removed++;}}:null};
  a.dismissRoomToast('now'); assert.equal(removed,0);
  a.dismissRoomToast('squad'); assert.equal(removed,1);
  assert.equal(q.unread(),1); assert.match(app,/function showView\(view\)[\s\S]{0,550}dismissRoomToast\(view\);/);
  console.log('PASS P2 · immediate room dismissal, no read action');
})();

;(function testR2Match() {
  const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
  const app = fs.readFileSync(path.join(R2LIVE, 'app.js'), 'utf8').replace(/\r/g, '');
  const sched = fs.readFileSync(path.join(R2LIVE, 'mod-sched.js'), 'utf8').replace(/\r/g, '');
  function block(a, b) {
    const start = app.indexOf(a), end = app.indexOf(b, start + a.length);
    assert(start >= 0 && end > start, 'Missing match section ' + a);
    return app.slice(start, end);
  }
  const nx = { date: '2029-04-26', opp: '에버턴', comp: '리그', home: false, league: true };
  const d = { gameDate:'2029-04-21', club:'레이턴', next:[nx], status:{ form:'WWD' },
    table: [{team:'에버턴', played:10, gf:20, ga:10, pos:1, points:23}, {team:'레이턴', mine:true, played:10, gf:14, ga:11, pos:2, points:21}],
    lineup:Array.from({length:9}, (_,i) => ({name:'Player ' + i, pos:'CB'})) };
  const last = {id:'a', home:'레이턴', away:'다른 팀', mineHome:true, hs:2, as:1, date:'2029-04-05'};
  const state = { data:d, view:'matches' }, store = { list:[last] }, box = {}, clicks = [], prefs = {};
  let layout = '', pitch = 0, article = 0, previous = 0, next = 0, bet = 0, scrolled = 0;
  const empty = () => '', YG = { state, esc:String, mcStore:() => store, mods:{ fanchat: {
    ybLink: () => 'LINK', ybHome: () => { bet++; return 'TICKETS'; }
  } } };
  const c = vm.createContext({ state, YG, window:{ YG }, topDate:x=>x.gameDate, mcId:r=>r.id, daysBetween:()=>16, gmJustPlayed:()=>null,
    mcStore:()=>store, friendlyFirst:()=>null, esc:String, md:String, ymd:String, num:(v,n)=>Number(v).toFixed(n), pct:x=>Math.round(x*100)+'%',
    strengths:()=>({}), myTeamName:x=>x.club, paperBtn:empty, oddsDetail:empty, exAtClub:()=>[], oppX:empty, pkX:empty, fmjhOn:()=>false,
    matchOdds:()=>({xg:1,xga:0.6,win:0.5,loss:0.2,draw:0.3,score:'1-0'}), preLay:()=>layout, v6On:()=>true, jos:String,
    seasonGames:()=>{ article++; return []; }, modPiece:k=>{ if (k==='precheck') next++; return ''; }, cleanName:String,
    posName:String, MR_ROLE:{CB:'CB'}, sidesOf:()=>[], mxHtml:args=>{ pitch++; return 'PITCH'+args.fm.length; },
    shareBtn:empty, mcScore:empty, mcMen:empty, mcMenHead:empty, mcMenFoot:empty, mcMenWait:empty, mcXgToggle:empty,
    gxFtBoard:()=>{ previous++; return 'PREVIOUS'; }, coachReport:empty, mcBars:empty,
    $:()=>box, mcTick:()=>store, mcLogo:empty, mcSt:()=>null, mcPendRow:empty, mcCardsHtml:empty,
    mtagMap:()=>({a:'fm',b:'ys',c:'ai'}), mcReport:(_,r)=>'REPORT('+r.id+')',
    localStorage:{ getItem:k=>prefs[k], setItem:(k,v)=>{prefs[k]=v;} },
    document:{body:{classList:{contains:()=>true}}, getElementById:()=>({classList:{remove:empty}}),
      querySelector:()=>({scrollIntoView:()=>{scrolled++;}}), addEventListener:(k,f)=>{if(k==='click') clicks.push(f);} }
  });
  vm.runInContext(block('  function pvRowTxt(', '  // Where the chances') +
    block('  function preXiHtml(', '  // pre-check-v1: before kick-off') +
    block('  var MTAG = ', '  function v52Tick(') +
    block('  function renderMatches0(', '  // ══ v5.13: match reward'), c);
  // M1. Away and home odds, predicted score and goals have the same order.
  const away = c.previewCard(d, nx, {}, 'compact'), home = c.previewCard(d,{...nx,home:true},{},'compact');
  assert.match(away,/에버턴<\/b><span>[^<]*예상 득점 0\.6.*레이턴<\/b><span>[^<]*예상 득점 1\.0.*20%.*50%.*<b>0-1<\/b>/);
  assert.match(home,/레이턴<\/b><span>[^<]*예상 득점 1\.0.*에버턴<\/b><span>[^<]*예상 득점 0\.6.*50%.*20%.*<b>1-0<\/b>/);
  // M2. No article or league table calculations until opening.
  const front = c.gmIdleDash(d,'');
  assert.match(front,/np1-head.*2029\.04\.26.*원정.*np1-cmp.*2점.*에버턴 2\.00득점.*레이턴 1\.40득점.*<details class="np1-fold">/);
  assert(!front.includes('<table>')); assert.equal(article, 0);
  const articleBox = {}, fold = { classList:{contains:()=>true}, open:false, querySelector:()=>articleBox };
  c.prePaperToggle({target:fold}); assert.equal(article,0);
  fold.open = true; c.prePaperToggle({target:fold}); assert.equal(article,1); assert.match(articleBox.innerHTML, /<table>/);
  const cup = c.prePaper({club:d.club}, {...nx,league:false,comp:'FA컵'},'','','','','');
  assert.match(cup,/FA컵/); assert(!/undefined|NaN|null|승점 차|경기당 득실/.test(cup));
  // M3. Only one tab body exists, regardless of next-match layout. M4. Never fill unregistered slots.
  for (layout of ['', 'classic','hub','prog','board']) {
    const h = c.gmIdleDash(d,'');
    assert.match(h,/^<div class="[^"]*mc-tabs-fixed".*data-gx="next".*data-gx="last".*data-gx="yb"/);
    assert(!h.includes('PREVIOUS') && !h.includes('TICKETS'));
    if (['hub','board'].includes(layout)) assert.match(h,/FM에 등록된 선발 · 시즌 평점.*9\/11명 확인/);
  }
  assert.equal(pitch + previous + bet, 0);
  d.lineup.push({name:'P10',pos:'CB'},{name:'P11',pos:'CB'});
  assert.match(c.gmIdleDash(d,''),/PITCH11/); assert.equal(pitch,1);
  const n = next; state.gxFor='a'; state.gxView='last';
  assert.match(c.gmIdleDash(d,''),/PREVIOUS/); assert.equal(previous,1);
  state.gxView='yb'; assert.match(c.gmIdleDash(d,''),/TICKETS/); assert.equal(bet,1);
  assert.equal(next,n); assert.equal(pitch,1);
  store.list = []; assert(!c.gmIdleDash(d,'').includes('data-gx="last"'));
  // M5. One saved match only, correct day, opponent, side and current club. Also test actual routing.
  vm.runInContext(sched.replace('  Y.mods.sched = {','  Y.testCal = calHtml;\n  Y.mods.sched = {'),c);
  const awayGame = {id:'b', date:'2029-04-09', mineHome:false, home:'원정 팀', away:d.club, hs:3, as:0};
  d.recent = [{date:awayGame.date, opp:awayGame.home, home:false, res:'L', gf:0, ga:3}];
  store.list=[awayGame]; assert.match(YG.testCal(d), /data-ysreport data-mcsel="b"/);
  for (const r of [{date:'2029-04-10'}, {mineHome:true}, {home:'원정 팀 B'}, {away:'이전 구단'}, {restored:1}]) {
    store.list=[{...awayGame,...r}];
    assert.match(YG.testCal(d),/원정 팀<\/b>(?:<span[^>]*>[^<]*<\/span>)?<small>결과만/);
  }
  store.list=[awayGame,{...awayGame,id:'duplicate'}]; assert(!YG.testCal(d).includes('data-ysreport'));
  store.list=[last,awayGame,{...last,id:'c',hs:1}]; state.mtagF='fm'; state.mcTop='older';
  c.renderMatches=()=>c.renderMatches0(d);
  clicks[0]({target:{closest:q=>q==='[data-mcsel]'?{getAttribute:()=> 'b',hasAttribute:()=>true}:null}});
  assert.equal(prefs['yagobi.sched.sw'],'"tbl"'); assert.equal(scrolled,1); assert.equal(state.mtagF,'all'); assert.match(box.innerHTML,/REPORT\(b\)/);
  // M6. Header, selected report, filter counts and empty action all agree.
  state.mtagF='fm'; c.renderMatches0(d);
  assert.match(box.innerHTML,/1경기 · 1승 0무 0패.*REPORT\(a\)/);
  state.mtagF='ys'; c.renderMatches0(d);
  assert.match(box.innerHTML,/2경기 · 0승 1무 1패.*REPORT\(b\)/);
  assert(!box.innerHTML.includes('data-mcsel="a"')); assert.match(box.innerHTML,/전체 <i>3<\/i>/);
  state.mtagF='eng'; c.renderMatches0(d);
  assert.match(box.innerHTML,/0경기 · 0승 0무 0패.*필터 해제/); assert(!box.innerHTML.includes('REPORT('));
  console.log('PASS M1 M2 M3 M4 M5 M6');
})();

;(function squadAndFit() {
  'use strict';
  const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert').strict;
  const read = name => fs.readFileSync(path.join(R2LIVE, name), 'utf8');
  const app = read('app.js');
  const block = (start, end, text = app) => {
    const i = text.indexOf(start), j = text.indexOf(end, i + start.length);
    assert.ok(i >= 0 && j > i, start); return text.slice(i,j);
  };
  const fn = (name, text = app) => {
    const start = '  function ' + name + '(';
    const i = text.indexOf(start), firstLine = text.slice(i,text.indexOf('\n',i));
    assert.ok(i !== -1, name);
    if (/\}\s*(?:\/\/.*)?$/.test(firstLine) && !firstLine.includes('try {')) return firstLine;
    return block(start, '\n  }', text) + '\n  }';
  };
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const renew = {}, view = {
    querySelector: q => q === '[data-sq-contract]' ? renew : null, querySelectorAll: () => [],
    setAttribute() {}, removeAttribute() {}
  };
  const fixture = {
    gameDate: '2030-01-01', season: '29/30', squad: [
      {name:'Andy',pos:'GK',id:1,contract:'2030-06-01',minutes:300,morale:'Poor',injured:true},
      {name:'Loan',pos:'CB',id:2,contract:'2030-06-01',minutes:900,morale:'Superb',loanedIn:true},
      {name:'Past',pos:'CM',id:3,contract:'2029-12-30',minutes:120,morale:'Good'}
    ], injuries: [{player:'Andy',days:6}], next: [
      {opp:'Past match',date:'2029-12-31'}, {opp:'City FC',date:'2030-01-01',home:true},
      {opp:'A&B',date:'2030-01-07',home:false}, {opp:'After',date:'2030-01-09'}
    ]
  };
  const state = {squad:{filter:'all',q:'Loan',sort:'name'}, sqTab:'now', data:fixture}, toggles = [];
  let mapCount = 0, issueCount = 0, logsRead = 0, moodReads = 0;
  const Y = {mods:{rot3:{}},esc,careerKey:(d,k)=>k, loadJson:()=>{moodReads++;return [];}, saveJson(){},
    faceHtml:(id,n)=>'<img alt="'+esc(n)+'" data-test="'+id+'">',lastName:s=>s};
  const H = {state,esc,cleanName:s=>s,ymd:s=>s,careerKey:(d,k)=>k,matchLogKey:()=> 'log',
    loadJson:k=>{if(k==='log'){logsRead++;return [{date:'2030-01-01',res:'W'}];}
      return {open:{Andy:{season:'29/30',what:'inj',start:'2029-12-30'}},list:[]};}};
  const C = vm.createContext({
    document: {getElementById:()=>true, addEventListener(t,cb){if(t==='toggle')toggles.push(cb);}},
    window:{YG:Y,YG_IN:()=>H}, esc, cleanName:s=>s, ymd:s=>s, num:String, state,
    $:id=>id==='view-squad'?view:null, sqCss(){}, v6On:()=>true, needLine:()=>'', pdIdAttr:()=>'',
    tenBadge:()=>'',growTag:()=>'',capaSeg:()=>'',sqCapa:()=>0,rtChip:()=>'',squadCols:()=>[],regCard:()=>'',
    safeCard:cb=>cb(), roomCard:()=>{issueCount++;return 'promises';},
    navGo(key){assert.equal(key,'squad@list');state.sqTab='list';C.renderSquad(fixture);},
    modPiece(name,key,args){if(name==='mood'&&key==='card')mapCount++;return Y.mods[name]?.[key]?.(...args)||'';},
    lastName:s=>s,faceHtml:Y.faceHtml
  });
  vm.runInContext([fn('moraleLevel'),fn('kpi'),block('  function contractClass(', '  // ── Achievements')].join('\n'),C);
  Y.moraleLevel=C.moraleLevel;
  vm.runInContext(read('mod-mood.js'),C);
  vm.runInContext(read('mod-insight.js'),C);
  C.renderSquad(fixture);
  const home = view.innerHTML;
  assert.match(home,/data-sq-contract[^>]*><span>계약 1년 이내<\/span><strong[^>]*>1명/);
  renew.onclick();
  assert.equal(state.squad.q,''); assert.equal(state.squad.filter,'contract');
  assert.deepEqual([...view.innerHTML.matchAll(/<tr class="click" data-pid="([^"]+)/g)].map(m=>m[1]),['Andy']);
  assert.equal(C.sqExpiry({contract:'2031-01-01'},fixture.gameDate),'exp');
  assert.equal(C.sqExpiry({contract:'2031-01-02'},fixture.gameDate),'');
  console.log('PASS S1 · 계약 요약→명단, 임대·만료 제외, 검색 초기화, 365일 경계');
  assert.match(home,/팀 최다 출전 시간의 33% · 300분/);assert.match(home,/<meter class="rm-min"/);
  const zero=Y.mods.mood.care({squad:fixture.squad.map(p=>({...p,minutes:0}))});
  assert.match(zero,/출전 기록 전/); assert.doesNotMatch(zero,/<meter|NaN|Infinity/);
  console.log('PASS S2 · 300/900분 및 전원 0분');
  const a=fixture.squad[0];
  assert.equal(C.sqSameInjuries(fixture.squad,[a],fixture.injuries),true);
  assert.equal(C.sqSameInjuries(fixture.squad,[a],[{player:'Loan'}]),false);
  assert.equal(C.sqSameInjuries([a,{...a,id:4}],[a],fixture.injuries),false);
  assert.equal(C.sqSameInjuries([a,{...a,id:4}],[a],[{id:1,player:'Andy'}]),true);
  assert.doesNotMatch(home,/부상 명단 기준|City FC|A&amp;B|빠진 동안<\/th>/);
  assert.match(home,/결장 예상 2경기/); assert.equal(logsRead,0);
  const keys = [...home.matchAll(/data-inj-panel="(\d+)"/g)].map(m=>m[1]);
  const openInjury = (key,open=true) => {
    const body={innerHTML:''};
    const target={open,matches:()=>false,hasAttribute:k=>k==='data-inj-panel',getAttribute:()=>key,querySelector:()=>body};
    toggles.forEach(cb=>cb({target}));return body.innerHTML;
  };
  assert.equal(openInjury(keys[0],false),'');
  const matches=openInjury(keys[0]);
  assert.match(matches,/City FC · 홈/);assert.match(matches,/A&amp;B · 원정/);assert.doesNotMatch(matches,/Past match|After/);
  assert.equal(logsRead,0); assert.match(openInjury(keys[1]),/1승 0무 0패/);assert.equal(logsRead,1);
  const unk=Y.mods.insight.injuries({...fixture,injuries:[{player:'Loan'}]},false);
  assert.match(unk,/부상 명단 기준/);assert.match(unk,/복귀일 미정/);assert.doesNotMatch(unk,/결장 예상/);
  console.log('PASS S3 · 명단 대조, 미상, 상대와 부상 일지 지연 표시');
  const pre = vm.runInNewContext('('+fn('check',read('mod-sched.js'))+')',{
    cfg:()=>({}),lastXI:()=>[],ycOf:()=>()=>0,nameKey:s=>s,intlOf:()=>({Andy:'2030-01-10'}),
    amOf:()=>({Andy:{sus:{n:2}}}),Y:{mods:{}},esc
  });
  const safe = pre({squad:[{name:'Andy'}],injuries:[]});
  assert.match(JSON.stringify(safe.g),/부상 기록 없음/);
  assert.match(JSON.stringify(safe.r),/차출/);assert.match(JSON.stringify(safe.r),/출장 정지/);
  assert.doesNotMatch(JSON.stringify(safe),/전원 출전 가능|모두 출전 가능/);
  assert.doesNotMatch(JSON.stringify(pre({squad:[{name:'A',injured:true}]}).g),/부상 기록 없음/);
  console.log('PASS S4 · 부상과 차출·정지 구별');
  assert.match(home,/class="lr-pos"/); assert.match(home,/class="lr-pos-row"><b>골키퍼<\/b><i class="lr-bar" style="--v:0\.2"/);
  assert.equal((home.match(/<details class="lr-more"/g)||[]).length,2); assert.doesNotMatch(home,/class="rm-map"/);
  assert.equal(mapCount+issueCount,0);
  const room={};Y.mods.mood.care(fixture,room);const before=moodReads;Y.mods.mood.positions(fixture,room);
  const panel = type => {
    const body={childNodes:[],set innerHTML(x){this.html=x;this.childNodes=[x];}};
    return {open:false,getAttribute:()=>type,querySelector:()=>body,body};
  };
  const map=panel('map'),issues=panel('issues');
  C.sqOpenLocker(map,fixture,room);assert.equal(mapCount,0);
  map.open=true; C.sqOpenLocker(map,fixture,room);C.sqOpenLocker(map,fixture,room);
  assert.equal(mapCount,1);assert.equal(issueCount,0);assert.match(map.body.html,/class="rm-map"/);assert.equal(moodReads,before);
  issues.open=true;C.sqOpenLocker(issues,fixture,room);assert.equal(issueCount,1);
  console.log('PASS S6 · 사기 막대 및 지도/약속 독립 지연 렌더링');
  vm.runInContext([block('  var SC_GR =','  // sc-tune-4'),fn('scFace'),fn('scFitPair')].join('\n'),C);
  const pair=C.scFitPair({name:'Gloukh',raw:{id:44},attrR:true},66,{x:{name:'Brown',raw:{id:55}},f:34});
  assert.equal((pair.match(/class="cmp-fit-row"/g)||[]).length,2);
  assert.match(pair,/data-test="44".*Gloukh.*--v:0\.66.*>B\+<.*추정.*data-test="55".*Brown.*--v:0\.34.*>D-</);
  assert.equal((pair.match(/>D-</g)||[]).length,1);
  assert.match(C.scFitPair({name:'Trial',raw:{}},105,null),/--v:1".*빈 자리/);
  console.log('PASS T6 · 후보/주전 공통 적합도 눈금, 추정 및 빈 자리');
})();

;(function recordRoomTests() {
  'use strict';
  const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
  const js = f => fs.readFileSync(path.join(R2LIVE, f + '.js'), 'utf8').replace(/\r\n/g, '\n');
  const app = js('app');
  function fn(name) {
    const i = app.indexOf('  function ' + name + '(');
    const end = app.indexOf('\n  }', i);
    assert(i >= 0 && end > i, 'missing ' + name);
    return app.slice(i, end + 4);
  }
  const esc = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g,'&lt;');
  const d = { club: '테스트', season: '2028/29', status: { played: 10, points: 21, position: 3, won: 6, drawn: 3, lost: 1, goalsFor: 16, goalsAgainst: 8 },
    records: { comps: [{name:'리그', played:10}, {name:'컵', played:3}, {name:'친선', played:2}], cleanSheets:4, longestWin:3 } };
  const hooks = [], document = {getElementById: () => ({}), addEventListener: (type, handler) => { if (type === 'toggle') hooks.push(handler); }, createElement: () => ({})};
  const archive = [], log = [];
  const H = { esc, lastName:String, matchLogKey:()=>'log', loadJson:()=>log, isFriendlyComp:k=>k==='친선', state:{ data:d } };
  const Y = { mods:{}, mcSeason:()=>archive.slice() };
  const window = { YG:Y, YG_IN:()=>H, addEventListener:()=>{} };
  const ctx = vm.createContext({document, window, esc, num:(v,n)=>Number(v).toFixed(n || 0), state:H.state, capsuleKept:()=>false});   // capsule-v1 lives elsewhere in app.js
  const run = s => vm.runInContext(s, ctx);
  run(js('mod-sfa')); run(js('mod-insight'));
  run(['rcVenue','rcSituJump','trophyYears','rcBasis','rcBuild','renderRecap'].map(fn).join('\n'));
  const {sfa, insight} = Y.mods;
  const report = i => ({date:'2028-09-0'+(i+1), mineHome:true, hs:1, as:0, ev:[{k:'goal',t:30,home:true}], hStats:{TotalPossession:59},aStats:{TotalPossession:41}});
  archive.push({restored:1, hs:0, as:0});
  for (const n of [0,4,5,8]) {
    while (archive.length <= n) archive.push(report(archive.length-1));
    const html = sfa.style(d);
    assert(html.includes('공식 13경기 중 상세 기록 '+n+'건'), 'R1 official vs reports');
    assert(html.includes('분석까지 '+Math.min(5,n)+'/5') && html.includes('<progress '));
    assert.strictEqual(html.includes('class="sfa-g2"'), n >= 5, 'R1 analysis threshold');
    assert.strictEqual(/data-sfarng="r10"[^>]*disabled/.test(html), n < 8);
    assert(!html.includes('data-go="story"'));
  }
  console.log('R1 PASS · official 13, detailed 0/4/5/8, score-only excluded');
  archive.length = 0;
  const slot = () => ({innerHTML:'', firstChild:{}});
  let scrolled = 0;
  const view = {querySelector:s => {assert.strictEqual(s,'[data-rc-situ]'); return {focus(){},scrollIntoView(){scrolled++;}};}};
  const nil = ctx.rcSituJump(view), empty = slot(); nil.bind(empty);
  archive.push(report(0)); // first goal + leading at HT, only two rows
  assert.strictEqual(insight.situ(d, 1, nil),'');
  assert.strictEqual(empty.innerHTML,'');
  const makeLog = (home,day,gf,ga) => ({club:d.club,season:d.season,date:'2028-09-0'+day,opp:'팀'+day,home,gf,ga,comp:'컵'});
  log.push(makeLog(true,1,1,0),makeLog(false,4,0,1),makeLog(true,9,0,0));
  for (const later of [false,true]) {
    const jump = ctx.rcSituJump(view), host = slot();
    if (later) jump.bind(host);
    assert(insight.situ(d, 1, jump).includes('data-rc-situ'));
    if (!later) jump.bind(host);
    assert(host.innerHTML.includes('상황별 성적표로 이동 ↓'));
    host.firstChild.onclick();
  }
  assert.strictEqual(scrolled,2);
  console.log('R2 PASS · hidden below three rows, one-click jump, cold/warm module');
  const home = {played:2,won:1,drawn:1,lost:0,gf:1,ga:0}, away = {played:1,won:0,drawn:0,lost:1,gf:0,ga:1};
  Object.assign(d.records,{home,away});
  const venue = ctx.rcVenue(d.records);
  assert(venue.includes('data-side="home"') && venue.includes('홈 1승/2경기') && venue.includes('--w:0.5;--d:0.5;--l:0'));
  assert(venue.includes('data-side="away"') && venue.includes('--w:0;--d:0;--l:1'));
  assert(!/NaN|Infinity/.test(ctx.rcVenue({home:{played:0}})));
  const table = () => insight.situ(d, 0, ctx.rcSituJump(view));
  const folded = table();
  assert(folded.includes('class="rc-venue-more"') && !folded.includes('<td>홈</td>'));
  const details = {open:false,matches:s=>s==='details.rc-venue-more',querySelector:()=>null,
    getAttribute:n=>folded.match(new RegExp(n+'="([^"]*)"'))[1],
    insertAdjacentHTML:(_,text)=>{details.body=text;}};
  const toggle = target=>hooks.forEach(h=>h({target}));
  toggle(details); assert.strictEqual(details.body,undefined);
  details.open=true; toggle(details); assert(details.body.includes('<td>홈</td>') && details.body.includes('<td>원정</td>'));
  home.gf++; assert(table().includes('<td>홈</td>')); home.gf--;
  log[0].comp='친선'; assert(!table().includes('rc-venue-more')); log[0].comp='컵';
  console.log('R3 PASS · venue fractions, aggregate mismatch, lazy duplicate rows');
  Object.assign(ctx,{seasonSortKey:s=>parseInt(s,10),clubPic:()=>'',compTier:()=> 'cup'});
  const career = {...d, careerSeasons:[{season:'2027/28',club:'테스트',outcome:'승격',position:'2위'}]};
  const yrs=ctx.trophyYears(career,[],null);
  assert(yrs.includes('class="tr-now"') && yrs.includes('테스트 · 3위 · 진행 중') && yrs.includes('<details class="tr-past"'));
  assert(!yrs.includes('ycab-shelf') && !yrs.includes('승격'));
  let pastHandler;
  H.state.data = career;
  ctx.$ = () => null;
  ctx.v = {addEventListener:(event,fn)=>{assert.strictEqual(event,'toggle');pastHandler=fn;}};
  const paint = fn('renderTrophy');
  run(paint.slice(paint.indexOf('if (!v.rcPastBound)'),paint.lastIndexOf('\n  }')));
  const past = {open:true,matches:s=>s==='details.tr-past',querySelector:()=>null,
    getAttribute:n=>n==='data-season'?'2027/28':'테스트',appendChild:p=>{past.copy=p.textContent;}};
  pastHandler({target:past}); assert(past.copy.includes('승격')); H.state.data=d;
  const won = ctx.trophyYears(career,[{name:'FA컵',wins:[{season:career.season,club:career.club}]}],null);
  assert(!won.includes('class="tr-now"') && won.includes('ycab-shelf') && won.includes('FA컵'));
  assert(!ctx.trophyYears(career,[],{label:'다른 팀'}).includes('진행 중'));
  console.log('R4 PASS · no empty shelf, per-year folds, first trophy');
  // Execute the real cover branch, then pass it through the real PNG page builder.
  const start = app.indexOf('  function rcSeasonPages('), stop = app.indexOf("P.push(['표지', cover, 'cover']);",start);
  assert(start >= 0 && stop > start);
  run(app.match(/^  function rcTile\(.*$/m)[0] + '\n' + app.slice(start,stop) + 'return [["표지",cover,"cover"]]; }');
  run(app.slice(app.indexOf('  function rcHex('),app.indexOf('  function rcBasis(')));
  Object.assign(ctx,{matchOnNow:()=>false, RC_LOGO:'', rcHeadline:()=>['제목','한줄'], rcPosChart:()=>'', sh3:()=>({})});
  for(const shape of ['land','port']) {
    const cover = ctx.rcBuild(d,{kind:'season',shape,off:{}})[0];
    assert(cover.includes('rc-page '+shape+' ') && cover.includes('리그 10경기 시점'));
    assert.strictEqual((cover.match(/data-k="league">리그 10경기/g)||[]).length,3);
    assert(cover.includes('data-k="all">전체 대회') && cover.includes('무실점 · 최다 연승') && cover.includes('4<u>경기</u> 3<u>연승</u>'));
  }
  console.log('R5 PASS · league/all basis in landscape and portrait PNG source');
  const opt = {kind:'season',shape:'land',theme:'club',at:0,off:{}};
  const controls = {innerHTML:''}, options = {open:false,querySelector:()=>controls};
  const v = {innerHTML:'',getAttribute:()=>null,setAttribute(){},querySelector:s=>s==='details.rc-options'?options:null,querySelectorAll:()=>[],addEventListener(){}};
  Y.mods.xbook = {}; Y.mods.mgrcard = {};
  let optRead = 0;
  Object.assign(ctx,{$:()=>v,rcOpts:()=>opt,rcShow(){},dashRecapReady:()=>true,engMgrOn:()=>{optRead++;return true;},engFxOn:()=>false,
    rcSeasonPages:()=>['cover','xi','bxi','squad','transfer','transfer','table','column','trophy'].map(k=>[k,'<em>'+k+'</em>',k])});
  ctx.renderRecap({...d,seasonComplete:true});
  assert(v.innerHTML.includes('7종 선택 · 전체 9장 저장') && v.innerHTML.indexOf('rc-stage')<v.innerHTML.indexOf('저장 옵션'));
  assert(!v.innerHTML.includes('최대 7장') && !v.innerHTML.includes('data-engset') && optRead===0);
  options.open=true; options.ontoggle();
  assert(optRead>0 && controls.innerHTML.includes('저장 크기') && controls.innerHTML.includes('data-engset'));
  opt.off.xi=true; ctx.renderRecap(d);
  assert(v.innerHTML.includes('6종 선택 · 전체 7장 저장'));
  console.log('R6 PASS · 7/9 to 6/7, lazy options, best XI grouping');
  d.squad = Array.from({length:5},(_,i)=>({id:i+1,name:'선수'+i,minutes:i===4?179:180+i,goals:3,assists:2}));
  d.stats = {players:d.squad.map(p=>({id:p.id,s:{xg:1.2,xa:2.3}}))};
  for(const [cat,key] of [['att','xg'],['cre','xa']]){
    const html = sfa.xpect(d,cat);
    assert(html.includes('class="ps-basis">시즌 합계 고정') && html.includes('<details class="ps-explain"') && !html.includes('선수4'));
    const box = {open:true,matches:s=>s==='details.ps-explain',querySelector:()=>null,getAttribute:()=>key,appendChild:p=>{box.copy=p.textContent;}};
    toggle(box);
    assert(box.copy.includes(cat==='cre'?'기대 도움':'기대 득점') && !html.includes(box.copy));
  }
  assert(app.includes('class="ps-basis">아래 기록 기준'));
  console.log('R7 PASS · season totals, 180-minute threshold and lazy xG/xA');
})();


// Settings and the optional chat panel. Execute the shipped functions against isolated storage.
;(function settingsR2() {
  const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert').strict;
  const read = name => fs.readFileSync(path.join(R2LIVE, name + '.js'), 'utf8').replace(/\r\n/g, '\n');
  const app = read('app'), quick = read('mod-ovck'), map = read('mod-ovmap'), chat = read('mod-fanchat');
  let now = 50000, beats = 0, v6 = true, writes = 0;
  const kv = new Map();
  const localStorage = { getItem:k => kv.get(k) ?? null, setItem(k,v){writes++;kv.set(k,String(v));}, removeItem:k => kv.delete(k) };
  const loadJson = (k,f) => kv.has(k) ? JSON.parse(kv.get(k)) : f, saveJson = (k,v) => localStorage.setItem(k,JSON.stringify(v));
  const s = vm.createContext({
    localStorage, loadJson, saveJson, lj:loadJson, state:{}, window:{}, v6On:()=>v6, popOn:()=>true,
    soundButton(){}, overlayHostTick(){}, ovckDone(){}, capSpot:()=>'tl', Date:{now:()=>now},
    mcId:m=>m.id, capWorthy:()=>true, gsBusy:()=>false, coCatOf:()=>'', coCatLbl:()=>'',
    ovCapBeat(){beats++;}, coachName:()=>'코치', bsvOn:()=>false, coNums:String, capShort:e=>e.text, coNxHtml:()=>'',
    esc:String, num:(v,dp)=>v==null?'–':(+v).toFixed(dp||0), mcMinute:()=>null, mnMineHome:()=>true,
    C:{setOpen:true}, cfg:()=>({ovn:10}), QUIET:true, CUR:{name:''}
  });
  const take = (src,name) => {
    const start = src.indexOf('\n  function ' + name + '(');
    assert(start >= 0, 'missing function ' + name);
    const lines = src.substring(start+1).split('\n',100);
    for (let n=1; n<=lines.length; n++) {
      try { return vm.runInContext('(' + lines.slice(0,n).join('\n') + '\n)',s); } catch (e) { if(e.name!=='SyntaxError')throw e; }
    }
    throw Error('incomplete function ' + name);
  };
  const vars = (src,from,to) => {
    const i=src.indexOf('  var '+from+' = '), j=src.indexOf(to,i); assert(i>=0 && j>i,from);
    vm.runInContext(src.substring(i,j),s);
  };
  for (const name of ('toastInboxOnly toastOptions toastOn perfBrief soundOn muted sndMode sndSet sndChoice sndLabel sndSetKind ovWhenText '+
      'ovCfg ovBig ovLook ovChatLines ovPlaceMsg ovMine ovMineSeed ovResetPlaces ovSet ovckCur ovckIs ovckOpt ovLayOwn ovLaySet mcSt '+
      'ovStatCell ovStripHtml ovStripSync capPinHost capPinHtml').split(' ')) s[name]=take(app,name);
  vars(app,'TOAST_KINDS','  // 📋'); vars(quick,'SZ','  function segs');
  s.Y={ovCfg:s.ovCfg,loadJson}; s.K=()=>({cur:s.ovckCur,is:s.ovckIs});
  const mapCur=take(map,'cur'), segs=take(quick,'segs'), hint=take(quick,'hint'), fanSettings=take(chat,'setHtml');
  const options=()=>s.toastOptions(x=>x[0],(t,l)=>l);
  localStorage.setItem('yagobi.pop.t-cards','off');
  assert.equal(options().count,3); assert.equal(options().html.split('알림함에서만 확인').length-1,2);
  assert(!s.toastOn('fans')&&!s.toastOn('cards'));v6=false; assert.equal(options().count,5); v6=true;
  assert.equal(localStorage.getItem('yagobi.pop.t-cards'),'off');
  console.log('ok G1 inbox-only rows, legacy choices unchanged');
  const sk={},cost={},more={open:false,querySelector:()=>cost},box={querySelector:k=>k==='.ns-perfspk'?sk:more};
  s.perfBrief(box,{spk:[7,3,1],cost:'tick 0.3 ms/s x12, worst 1 ms'});
  assert.match(sk.textContent,/지난 1분간 0.1초 이상 멈춤 7회/); assert.equal(cost.textContent,undefined);
  more.open=true;more.ontoggle();assert.match(cost.textContent,/그 밖 3회.*시간·점수 0.3ms/);
  s.perfBrief(box,{spk:[0,0,0]});assert.match(sk.textContent,/멈춤 0회/);
  s.perfBrief(box,{});assert(!sk.textContent.includes('0회'));assert(more.hidden);
  assert(app.includes('data-sttxt="경기 중 끊김 줄이기'));
  console.log('ok G2 searchable summary, deferred details, unknown versus zero');
  localStorage.setItem('yagobi.sound','on'); s.sndSetKind('goal',false);
  assert.equal(s.sndLabel(),'알림 켬 · 골 끔'); s.sndSet('off'); assert.equal(s.sndLabel(),'알림 끔 · 골 끔');
  s.sndSet('on'); assert.equal(s.sndLabel(),'알림 켬 · 골 끔');
  s.sndSetKind('goal',true); s.sndSetKind('alert',false); s.sndSet('off');s.sndSet('on');assert.equal(s.sndLabel(),'알림 끔 · 골 켬');
  console.log('ok G3 mute and restore each saved sound choice');
  assert.equal(s.ovWhenText(s.ovCfg().when),'경기 중 계속');s.ovSet('when','3d');
  assert.equal(s.ovWhenText(s.ovCfg().when),'하이라이트 때만');
  assert(app.includes("closest('[data-stwhen]')") && app.includes('when.scrollIntoView'));
  console.log('ok G4 current timing label and focus target');
  assert.equal(s.ovckCur('pl.chat'),'br');assert.equal(mapCur().P.chat,'br');assert.match(segs('on'),/data-ovko="pl.chat" data-v="br" class="on"/);
  s.ovckOpt('pl.chat','free:0.4200:0.6100'); s.ovLaySet('b');
  assert.equal(mapCur().P.chat,'free:0.4200:0.6100');assert.equal(s.ovckCur('pl.chat'),mapCur().P.chat);
  s.ovResetPlaces();assert.equal(mapCur().P.chat,'br');assert.equal(mapCur().M.chat,'free:0.4200:0.6100');
  console.log('ok F1 bottom right, custom coordinates, reset');
  assert.equal(hint('on'),'경기 숫자 줄 꺼짐');assert.match(fanSettings(),/경기 숫자 줄 꺼짐/);
  s.ovckOpt('strip','on');assert.equal(s.ovCfg().strip,true);assert.equal(hint('on'),'경기 숫자 줄 켜짐');
  assert.match(fanSettings(),/경기 숫자 줄 켜짐/);assert(!app.includes('data-ovstrip='));
  console.log('ok F2 off by default, same strip switch from chat and quick settings');
  for (const [a,b,w] of [[0,0,0],[0,1,0],[1,0,100],[3,1,75]]) assert(s.ovStatCell('x',a,b).includes('width:'+w+'%'));
  const metrics=s.ovStripHtml({}, {hStats:{TotalShots:1},aStats:{TotalShots:0}});
  assert(metrics.includes('–')&&metrics.includes('슈팅')&&metrics.includes('width:100%'));
  const makeNodes=(title,w)=>[{tagName:'SMALL',textContent:title},{tagName:'U',style:{width:w}}];
  const old=makeNodes('슈팅','0%'),strip={firstChild:{},childElementCount:1,querySelectorAll:()=>old};
  s.document={createElement:()=>({childElementCount:1,querySelectorAll:()=>makeNodes('유효','100%')})};
  s.ovStripSync(strip,'changed');assert.equal(old[0].textContent,'유효');assert.equal(old[1].style.width,'100%');
  console.log('ok F3 zero, missing and changed statistic with same cell count');
  saveJson('yagobi.overlay',{on:true,cap:true,capStyle:'line',hold:0});
  const feed=(seq,text)=>saveJson('yagobi.cofeed',{id:1,at:now,seq,ev:{k:'goal',text}});
  feed(1,'첫 말');assert.match(s.capPinHtml({id:1}),/첫 말/);
  const before=writes;now+=16000;assert.match(s.capPinHtml({id:1}),/첫 말/);assert.equal(writes,before);assert.equal(beats,1);
  feed(2,'다음 말');assert.match(s.capPinHtml({id:1}),/다음 말/);assert.equal(s.capPinHtml({id:2}),'');
  s.ovSet('hold',7);feed(3,'짧게');assert.match(s.capPinHtml({id:1}),/짧게/);now+=8000;assert.equal(s.capPinHtml({id:1}),'');
  console.log('ok F4 unlimited display, no extra heartbeat, replacement, match change, finite timeout');
  s.ovckOpt('ovn','10');s.ovSet('look','c');assert.match(segs('on'),/최근 2줄/);assert(!segs('on').includes('data-ovko="ovn"'));
  assert.match(fanSettings(),/최근 2줄/);s.ovckOpt('ovn','24');s.ovSet('look','a');assert.equal(s.ovckCur('ovn'),'10');
  console.log('ok F5 last two only in compact mode, saved quantity restored');
  assert.match(segs('cap'),/팬 채팅 안.*채팅 자리 보기/);assert(!segs('cap').includes('data-ovko="pl.cap"'));
  s.ovckOpt('pl.cap','br');assert(!kv.has('yagobi.ovcap'));s.ovSet('capStyle','a');assert.match(segs('cap'),/data-ovko="pl.cap"/);
  console.log('ok F6 chat position link when attached, independent position when detached');
})();


// C1–C5 and P4 exercise the actual page with an in-memory, same-origin Bradford fixture.
;(async function clubhouseAndCompare() {
  const {chromium} = require('playwright');
  const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
  const base = JSON.parse(fs.readFileSync(path.join(__dirname, '../../livetest/live_desk8_bfd.json'), 'utf8'));
  const d = {...base, career:'R2|local', version:92734, seasonComplete:false,
    scouting:[{id:88171,name:'Candidate Example',club:'Test FC',group:'ST',pos:'ST (C)',age:24,minutes:1250}],
    ai:{edition:true, interview:[{q:'R2 원고', a:'<TEST>', reporter:'Reporter'}]},
    liveMatch:{match:{live:false}}};
  const origin = 'http://127.0.0.1:39241', errors=[];
  const browser=await chromium.launch({headless:true,...(process.env.XAI_CHROME?{executablePath:process.env.XAI_CHROME}:{})});
  try {
    const page=await browser.newPage({viewport:{width:1460,height:920}, serviceWorkers:'block'});
    page.setDefaultTimeout(12000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.text().startsWith('ok ')) console.log(m.text());});
    await page.route('**/*',r=>{
      const u = new URL(r.request().url()), p=u.pathname;
      if (u.origin!==origin) return r.abort();
      if (p==='/api/live') return r.fulfill({json:d});
      if (p==='/api/version') return r.fulfill({json:{version:d.version,report:true,fv:1}});
      if (p.startsWith('/api/')) return r.fulfill({json:{}});
      const f=path.join(R2LIVE,p==='/'?'index.html':path.basename(p));
      if (/\.(html|js|css)$/.test(f)&&fs.existsSync(f)) return r.fulfill({path:f});
      return r.fulfill({status:404,body:''});
    });
    await page.addInitScript(()=>{
      localStorage.setItem('yagobi.whatsnew','9.9.9');
      localStorage.setItem('yagobi.v6.tour','1');
      localStorage.setItem('yagobi.v6','1');
      localStorage.setItem('yagobi.uiskin','claude-classic');
      window.okR2 = (x,label)=>{if(!x) throw new Error(label); console.log('ok '+label);};
      window.enterR2 = v=>{YG.state.dirty=YG.state.dirty||{};YG.state.dirty[v]=true;YG.navGo(v);};
    });
    await page.goto(origin+'/');
    await page.waitForFunction(()=>window.YG && YG.state.data?.club && YG.mods.rooms && YG.mods.kit);
    await page.evaluate(async ()=>{
      const d=YG.state.data, open=m=>new Promise(res=>YG.loadMod(m,res));
      await Promise.all(['club6','cmp','outlets','olcol','oltoon','olboard'].map(open));
      document.querySelectorAll('.celebrate,.modal').forEach(el=>el.remove());
      const put=(k,value)=>localStorage.setItem(YG.careerKey(d,k),JSON.stringify(value));
      put('press',{list:[{id:'r2press',club:d.club,date:d.gameDate,opp:'원정팀',kind:'pre',home:true,
        qs:[1,2,3].map(i=>({q:'질문'+i,pick:-1,rep:0,o:[{tone:'humble',t:'답'}]}))}]});
      localStorage.setItem(YG.saveKey(d,'snsfeed'),JSON.stringify({mine:{},posts:[]}));
      enterR2('club');
      const host=document.getElementById('view-club');
      okR2(host.querySelector('.pc-mine')?.textContent==='내가 답할 질문 1/3' && !host.querySelector('.ch6-say'),'C1 first question, no empty history card');
      const fold=host.querySelector('details.pc-ai');
      okR2(fold && !fold.open && !fold.querySelector('.pq'),'C1 AI deferred');
      const loaded=new Promise(r=>fold.addEventListener('toggle',r,{once:true}));
      fold.open=true;await loaded;
      okR2(fold.querySelector('.pq')?.textContent.includes('R2 원고') && !fold.querySelector('test'),'C1 AI labeled and escaped');
      host.querySelector('[data-prpick]').click();
      okR2(host.querySelector('.pc-mine')?.textContent==='내가 답할 질문 2/3','C1 question progress');
      d.fans={mood:85,posts:['첫 글','두 번째 글']}; d.status.form='LLLLL';d.media=d.status.position;
      put('fanvote',{moodLog:[{k:'start',m:90}]});
      localStorage.setItem(YG.saveKey(d,'snsfeed'),JSON.stringify({posts:Array.from({length:15},(_,i)=>({role:i?'기자':'상대 팬',text:'글 '+i})),mine:{}}));
      enterR2('fans');
      const fans=document.getElementById('view-fans'), text=()=>fans.querySelector('.ch6-temp').textContent;
      okR2(fans.querySelector('.ch6-temp .lab.up')?.textContent.includes('축제') && !text().includes('직전 대비'),'C2 season 85, low recent mood, no false delta');
      const list=fans.querySelector('.ch6-feed'), tab=k=>list.querySelector('[data-ch6f="'+k+'"]');
      okR2(tab('all').textContent==='전체 16' && tab('off').textContent.includes('14') && tab('fan').textContent==='팬 2' && tab('opp').disabled,'C3 loaded rows only, 0 disabled');
      tab('fan').click();tab('opp').click();
      okR2(list.dataset.f==='fan','C3 disabled filter keeps current list');
      const first=JSON.parse(localStorage.getItem(YG.careerKey(d,'fanvote'))).moodLog.at(-1);
      put('fanvote',{moodLog:[{...first,k:'previous|A',date:'2020-01-01',opp:'A',m:first.m+7},first,{...first,m:0}]});
      d.fans.mood=null;enterR2('fans');
      okR2(text().includes('직전 대비 -7점') && !fans.querySelector('.ch6-src'),'C2 distinct matches only, missing season');
      put('cards',{list:[{n:'Sam Walker',k:'r2card',t:'glove',club:d.club,sea:d.season,ovr:80,date:d.gameDate}],seen:{},packs:[],rt:{}});
      YG.state.cardTab='dex';enterR2('cards');
      const cards=document.getElementById('view-cards');
      cards.querySelector('.cd-nums [data-cdtab="missing"]').click();
      okR2(!cards.querySelector('.cd-dx.got') && cards.querySelector('.cd-dx:not(.secret) small') && cards.querySelector('.ya-n em') && cards.querySelector('.cd-dx.secret') && !cards.querySelector('.cdfold').textContent.includes('무패 우승'),'C5 missing only, secret masked, public conditions');
      cards.querySelector('.cdfold [data-cdtab="dex"]').click();
      const closed=[...cards.querySelectorAll('details[data-dex-group]:not([open])')];
      okR2(closed.length && !closed.some(x=>x.querySelector('.cd-dx')),'C5 closed groups deferred');
      const restored=closed.find(x=>x.querySelector('.ya-n em')?.textContent==='1');
      if(restored){const visible=new Promise(r=>restored.addEventListener('toggle',r,{once:true}));restored.open=true;await visible;}
      okR2(cards.querySelector('.cd-dx.got')?.textContent.includes('골든 글러브'),'C5 back to full dex');
      enterR2('stand');enterR2('club');
      const paper=document.createElement('div');paper.className='ol-ph';document.body.appendChild(paper);
      YG.mods.outlets.paper(d,paper);
      paper.querySelector('[data-oldate="1"]').click();
      paper.querySelector('.ol-oth [data-olgo="rack"]').click();
      const stand=document.getElementById('view-stand');
      okR2(YG.state.view==='stand' && stand.querySelector('.ol-rack') && stand.querySelector('[data-oldate="1"].on'),'C4 previously cached stand opens selected back issue in rack mode');
      enterR2('club');paper.querySelector('.ol-oth [data-olgo]:nth-child(1)').click();
      okR2(stand.querySelector('[data-olmode="one"].on') && stand.querySelector('[data-oldate="1"].on'),'C4 individual outlet preserves issue');
      paper.remove();
      const M=YG.scModel(d), C=YG.mods.cmp, H={state:YG.state};
      const people=M.all.filter(x=>x.mine && x.raw.id!=null).slice(0,5), keys=people.map(x=>x.key);
      okR2(people.length===5,'P4 fixture');
      window.p4pick=people[1].name; C.setPicks(d,H,keys.slice(0,4));
      const stored=()=>localStorage.getItem(YG.careerKey(d,'cmp')), before=stored();
      okR2(C.add(d,H,keys[4],M).full && C.add(d,H,keys[2],M).same && stored()===before,'P4 duplicate and fifth leave selection intact');
      YG.openPlayer(people[4].raw.name);
      const drawer=document.getElementById('drawerCard'), add=()=>drawer.querySelector('[data-cmpadd]').click();
      okR2(drawer.querySelector('[data-cmpadd]').textContent.includes('비교 4/4'),'P4 count before click');
      add();
      okR2(drawer.querySelectorAll('[data-cmpout]').length===4,'P4 four inline choices');
      drawer.querySelector('[data-cmpcancel]').click();
      okR2(!drawer.querySelector('[data-cmpswap]') && stored()===before,'P4 cancel without write');
      add();drawer.querySelectorAll('[data-cmpout]')[1].click();
      okR2(stored()===JSON.stringify([keys[0],keys[4],keys[2],keys[3]]),'P4 explicit replacement only');
      document.getElementById('drawerClose').click();
      YG.navGo('scout@cmp');
    });
    await page.waitForSelector('#view-scout [data-cmpq]',{state:'attached'});
    await page.evaluate(()=>{
      const q=document.querySelector('#view-scout [data-cmpq]');
      okR2(!q.disabled && q.placeholder.includes('4/4'),'P4 board search remains available');
      q.value=window.p4pick;q.dispatchEvent(new Event('input',{bubbles:true}));
      const pick=document.querySelector('#view-scout [data-cmppick]');
      if(!pick) throw new Error('P4 replacement search');
      pick.click();
      okR2(document.querySelectorAll('#view-scout [data-cmpout]').length===4,'P4 same inline choices on board');
      document.querySelector('#view-scout [data-cmpcancel]').click();
    });
    assert.deepEqual(errors,[]); console.log('ok C1–C5 / P4 · no browser errors');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
