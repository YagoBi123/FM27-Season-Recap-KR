/* Yagobi — 🧮 평점 해설 (Yagobi Stat). Splits each of our players' match rating into the parts of the game's own
   rating formula: start 6.70, each recorded action × its weight, the minutes adjuster, and what is left over
   (the game's inner bonuses that are not in the match archive: decisive / good goals, beating expectations…).
   The formula is the one in FM27's simatch.fmf: FM's stock one, or a Yagobi Stat preset when the Yagobi Stat
   installer left mod-ystatcfg.js beside this file. Only visible match numbers from our archive are used. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var D = {"names":["90min Adjuster","Goals","Good Goal Adder","Great Goal Adder","Decisive Goal","Decisive Late Goal","Cumulative Goal Bonus","Goals minus xG times 100 (only if negative)","Assists","Cumulative Assist Bonus","Shots","Shots On Target","Penalties Scored","Penalties Missed","Key Passes","Passes Completed","Passes Incomplete","Dribbles","Times Was Fouled","Crosses Completed","Crosses Incompleted","Chances Created","Open Play xA","Tackles Won","Tackles Lost","Interceptions","Fouls Committed","Blocks","Clearances","Mistakes Leading to Goals","Possession Won","Aerial Duels Won","Aerial Duels Lost","Clean Sheet","Own Goal","Saves","Good Saves Adder","Great Saves Adder","Penalties Saved Adder","Penalties Conceded","Keeper less than 5 shot boost","Yellow Card","Second Yellow Card","Red Card","Shootout Scored","Shootout Missed","Shootout Saved","Shootout Winning Pen","Shootout Saved Pen to Win","Shootout Missed Losing Pen","Team Goals For","Team Goals Conceded"],"best":{"GK":0,"CB":1,"SW":1,"RB":12,"LB":12,"CDM":24,"CM":24,"CAM":8,"RM":7,"LM":7,"RW":7,"LW":10,"ST":21,"RWB":12,"LWB":12},"tabs":{"salty":{"0":[-371,960,80,200,200,280,120,3,480,80,0,0,280,-320,40,2,-5,0,0,0,0,96,4,0,0,0,-16,0,8,-800,4,0,0,320,-480,80,120,280,640,-400,0,-120,-200,-800,120,-200,240,80,160,-120,40,-120],"1":[-547,880,80,200,200,280,120,3,480,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,56,-16,48,-20,64,16,-640,12,24,-16,240,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,-96],"7":[-767,760,80,200,200,280,120,3,440,80,0,28,280,-320,64,3,-11,44,24,32,-8,96,4,52,-16,48,-20,60,12,-600,6,20,-12,40,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,-20],"8":[-837,760,80,200,200,280,120,3,440,80,0,28,280,-320,64,3,-11,44,24,32,-8,96,4,52,-16,48,-20,60,12,-600,6,20,-12,40,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,-20],"10":[-617,720,80,200,200,280,120,3,440,80,0,32,280,-320,64,2,-10,40,24,32,-8,96,4,40,-16,40,-20,48,8,-560,12,24,-8,0,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,0],"12":[-543,880,80,200,200,280,120,3,480,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,56,-16,48,-20,64,16,-640,12,24,-16,240,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,-96],"21":[-431,720,80,200,200,280,120,3,440,80,0,32,280,-320,64,2,-10,40,24,32,-8,96,4,40,-16,40,-20,48,8,-560,12,24,-8,0,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,0],"24":[-472,800,80,200,200,280,120,3,440,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,64,-16,56,-20,72,16,-640,0,16,-16,80,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,-40]},"base":{"0":[-399,1140,95,238,238,332,142,4,570,95,0,0,332,-380,48,2,-6,0,0,0,0,114,5,0,0,0,-19,0,10,-950,5,0,0,380,-570,95,142,332,760,-475,0,-142,-238,-950,142,-238,285,95,190,-142,48,-142],"1":[-605,1045,95,238,238,332,142,4,570,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,66,-19,57,-24,76,19,-760,14,28,-19,285,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,-114],"7":[-859,902,95,238,238,332,142,4,522,95,0,33,332,-380,76,3,-13,52,28,38,-10,114,5,62,-19,57,-24,71,14,-712,7,24,-14,48,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,-24],"8":[-945,902,95,238,238,332,142,4,522,95,0,33,332,-380,76,3,-13,52,28,38,-10,114,5,62,-19,57,-24,71,14,-712,7,24,-14,48,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,-24],"10":[-677,855,95,238,238,332,142,4,522,95,0,38,332,-380,76,3,-11,48,28,38,-10,114,5,48,-19,48,-24,57,10,-665,14,28,-10,0,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,0],"12":[-595,1045,95,238,238,332,142,4,570,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,66,-19,57,-24,76,19,-760,14,28,-19,285,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,-114],"21":[-463,855,95,238,238,332,142,4,522,95,0,38,332,-380,76,3,-11,48,28,38,-10,114,5,48,-19,48,-24,57,10,-665,14,28,-10,0,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,0],"24":[-511,950,95,238,238,332,142,4,522,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,76,-19,66,-24,86,19,-760,0,19,-19,95,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,-48]},"generous":{"0":[-400,1380,115,288,288,402,172,5,690,115,0,0,402,-460,57,2,-7,0,0,0,0,138,6,0,0,0,-23,0,12,-1150,6,0,0,460,-690,115,172,402,920,-575,0,-172,-288,-1150,172,-288,345,115,230,-172,57,-172],"1":[-642,1265,115,288,288,402,172,5,690,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,80,-23,69,-29,92,23,-920,17,34,-23,345,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,-138],"7":[-935,1092,115,288,288,402,172,5,632,115,0,40,402,-460,92,4,-16,63,34,46,-12,138,6,75,-23,69,-29,86,17,-862,9,29,-17,57,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,-29],"8":[-1045,1092,115,288,288,402,172,5,632,115,0,40,402,-460,92,4,-16,63,34,46,-12,138,6,75,-23,69,-29,86,17,-862,9,29,-17,57,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,-29],"10":[-708,1035,115,288,288,402,172,5,632,115,0,46,402,-460,92,3,-14,57,34,46,-12,138,6,57,-23,57,-29,69,12,-805,17,34,-12,0,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,0],"12":[-622,1265,115,288,288,402,172,5,690,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,80,-23,69,-29,92,23,-920,17,34,-23,345,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,-138],"21":[-462,1035,115,288,288,402,172,5,632,115,0,46,402,-460,92,3,-14,57,34,46,-12,138,6,57,-23,57,-29,69,12,-805,17,34,-12,0,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,0],"24":[-522,1150,115,288,288,402,172,5,632,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,92,-23,80,-29,103,23,-920,0,23,-23,115,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,-57]},"stock":{"0":[-720,600,100,200,350,400,300,4,300,200,30,20,350,-200,30,7,0,20,30,40,-8,0,7,40,-20,50,-40,50,0,-300,0,20,-20,500,-300,100,200,400,450,0,125,-50,-100,-300,200,-200,300,100,300,-100,50,-100],"1":[-590,500,100,200,350,400,300,4,300,200,30,20,350,-200,30,5,-15,20,30,40,-8,0,7,56,-28,70,-40,100,30,-200,10,20,-20,300,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,50,-75],"7":[-770,500,100,200,350,400,300,4,350,200,30,20,350,-200,40,7,-21,40,30,60,-12,0,10,40,-20,25,-40,50,10,-200,10,20,-20,75,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,50,-50],"8":[-700,550,100,200,350,400,300,4,350,200,42,28,350,-200,40,7,-21,40,30,40,-8,0,10,40,-20,50,-40,50,10,-200,10,20,-20,75,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,75,-50],"10":[-690,550,100,200,350,400,300,4,350,200,42,28,350,-200,40,7,-14,20,30,40,-8,0,10,40,-20,25,-20,50,10,-200,10,20,-20,25,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,75,-50],"12":[-650,500,100,200,350,400,300,4,300,200,30,20,350,-200,30,5,-15,28,30,40,-8,0,7,56,-28,70,-40,100,30,-200,10,20,-20,300,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,50,-75],"21":[-620,550,100,200,350,400,300,4,350,200,42,28,350,-200,40,7,-14,20,30,40,-8,0,10,40,-20,25,-20,50,10,-200,10,20,-20,25,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,75,-50],"24":[-650,550,100,200,350,400,300,4,350,200,42,28,350,-200,40,7,-21,40,30,40,-8,0,10,40,-20,50,-40,50,10,-200,10,20,-20,75,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,75,-50]},"salty13":{"0":[-283,960,64,160,144,200,80,3,480,80,0,0,280,-320,40,2,-5,0,0,0,0,96,4,0,0,0,-16,0,8,-800,4,0,0,224,-480,80,120,280,640,-400,0,-120,-200,-800,120,-200,240,80,160,-120,28,-84],"1":[-799,880,64,160,144,200,80,3,480,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,80,-16,80,-20,96,28,-640,12,40,-16,200,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,-67],"7":[-789,760,64,160,144,200,80,3,440,80,0,28,280,-320,64,3,-11,44,24,32,-8,96,4,52,-16,48,-20,60,12,-600,6,20,-12,28,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,-14],"8":[-697,760,64,160,144,200,80,3,440,80,0,28,280,-320,64,3,-11,44,24,32,-8,96,4,52,-16,48,-20,60,12,-600,6,20,-12,28,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,-14],"10":[-688,720,64,160,144,200,80,3,440,80,0,32,280,-320,64,2,-10,40,24,32,-8,96,4,40,-16,40,-20,48,8,-560,12,24,-8,0,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,0],"12":[-758,880,64,160,144,200,80,3,480,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,80,-16,80,-20,96,28,-640,12,40,-16,200,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,-67],"21":[-603,720,64,160,144,200,80,3,440,80,0,32,280,-320,64,2,-10,40,24,32,-8,96,4,40,-16,40,-20,48,8,-560,12,24,-8,0,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,0],"24":[-478,800,64,160,144,200,80,3,440,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,64,-16,56,-20,72,16,-640,0,16,-16,56,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,-28]},"base13":{"0":[-295,1140,76,190,171,238,95,4,570,95,0,0,332,-380,48,2,-6,0,0,0,0,114,5,0,0,0,-19,0,10,-950,5,0,0,266,-570,95,142,332,760,-475,0,-142,-238,-950,142,-238,285,95,190,-142,33,-100],"1":[-903,1045,76,190,171,238,95,4,570,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,95,-19,95,-24,114,33,-760,14,48,-19,238,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-80],"7":[-889,902,76,190,171,238,95,4,522,95,0,33,332,-380,76,3,-13,52,28,38,-10,114,5,62,-19,57,-24,71,14,-712,7,24,-14,33,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-17],"8":[-782,902,76,190,171,238,95,4,522,95,0,33,332,-380,76,3,-13,52,28,38,-10,114,5,62,-19,57,-24,71,14,-712,7,24,-14,33,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-17],"10":[-763,855,76,190,171,238,95,4,522,95,0,38,332,-380,76,3,-11,48,28,38,-10,114,5,48,-19,48,-24,57,10,-665,14,28,-10,0,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,0],"12":[-850,1045,76,190,171,238,95,4,570,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,95,-19,95,-24,114,33,-760,14,48,-19,238,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-80],"21":[-667,855,76,190,171,238,95,4,522,95,0,38,332,-380,76,3,-11,48,28,38,-10,114,5,48,-19,48,-24,57,10,-665,14,28,-10,0,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,0],"24":[-519,950,76,190,171,238,95,4,522,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,76,-19,66,-24,86,19,-760,0,19,-19,66,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-33]},"generous13":{"0":[-273,1380,92,230,207,288,115,5,690,115,0,0,402,-460,57,2,-7,0,0,0,0,138,6,0,0,0,-23,0,12,-1150,6,0,0,322,-690,115,172,402,920,-575,0,-172,-288,-1150,172,-288,345,115,230,-172,40,-121],"1":[-1001,1265,92,230,207,288,115,5,690,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,115,-23,115,-29,138,40,-920,17,57,-23,288,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,-97],"7":[-979,1092,92,230,207,288,115,5,632,115,0,40,402,-460,92,4,-16,63,34,46,-12,138,6,75,-23,69,-29,86,17,-862,9,29,-17,40,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,-20],"8":[-854,1092,92,230,207,288,115,5,632,115,0,40,402,-460,92,4,-16,63,34,46,-12,138,6,75,-23,69,-29,86,17,-862,9,29,-17,40,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,-20],"10":[-818,1035,92,230,207,288,115,5,632,115,0,46,402,-460,92,3,-14,57,34,46,-12,138,6,57,-23,57,-29,69,12,-805,17,34,-12,0,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,0],"12":[-930,1265,92,230,207,288,115,5,690,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,115,-23,115,-29,138,40,-920,17,57,-23,288,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,-97],"21":[-709,1035,92,230,207,288,115,5,632,115,0,46,402,-460,92,3,-14,57,34,46,-12,138,6,57,-23,57,-29,69,12,-805,17,34,-12,0,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,0],"24":[-532,1150,92,230,207,288,115,5,632,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,92,-23,80,-29,103,23,-920,0,23,-23,80,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,-40]}}};
  var PRE = { stock: ['FM 원래 공식', ''], salty: ['Yagobi Stat · 짠물', 'ys-salty'], base: ['Yagobi Stat · 기본', 'ys-base'], generous: ['Yagobi Stat · 후함', 'ys-gen'], salty13: ['Yagobi Stat 1.3 · 짠물', 'ys-salty'], base13: ['Yagobi Stat 1.3 · 기본', 'ys-base'], generous13: ['Yagobi Stat 1.3 · 후함', 'ys-gen'] };
  var KO = {"90min Adjuster": "출전 시간 보정", "Goals": "골", "Good Goal Adder": "좋은 골", "Great Goal Adder": "멋진 골", "Decisive Goal": "결승골", "Decisive Late Goal": "막판 결승골", "Cumulative Goal Bonus": "멀티골", "Goals minus xG times 100 (only if negative)": "xG보다 못 넣음", "Assists": "도움", "Cumulative Assist Bonus": "멀티 도움", "Shots": "슈팅", "Shots On Target": "유효 슈팅", "Penalties Scored": "PK 골", "Penalties Missed": "PK 실축", "Key Passes": "키패스", "Passes Completed": "패스 성공", "Passes Incomplete": "패스 실패", "Dribbles": "드리블", "Times Was Fouled": "파울 얻음", "Crosses Completed": "크로스 성공", "Crosses Incompleted": "크로스 실패", "Chances Created": "찬스 메이킹", "Open Play xA": "xA", "Tackles Won": "태클 성공", "Tackles Lost": "태클 실패", "Interceptions": "가로채기", "Fouls Committed": "파울", "Blocks": "슈팅 블록", "Clearances": "걷어내기", "Mistakes Leading to Goals": "실점 이어진 실수", "Possession Won": "볼 탈취", "Aerial Duels Won": "공중볼 승", "Aerial Duels Lost": "공중볼 패", "Clean Sheet": "무실점", "Own Goal": "자책골", "Saves": "선방", "Good Saves Adder": "좋은 선방", "Great Saves Adder": "슈퍼 세이브", "Penalties Saved Adder": "PK 선방", "Penalties Conceded": "PK 내줌", "Keeper less than 5 shot boost": "GK 보정", "Yellow Card": "경고", "Second Yellow Card": "경고 2장", "Red Card": "퇴장", "Team Goals For": "팀 득점", "Team Goals Conceded": "팀 실점"};
  var BITS = [[1, 'GK'], [2, 'SW'], [4, 'RB'], [8, 'LB'], [16, 'CB'], [32, 'RWB'], [64, 'LWB'], [128, 'CDM'], [256, 'RM'], [512, 'LM'], [1024, 'CM'], [2048, 'RW'], [4096, 'LW'], [8192, 'CAM'], [16384, 'ST']];
  // The installer's small file that says which formula is in the game. Missing = FM's stock formula.
  var cfg = 'wait', cfgWait = [], seq = 0;
  (function () {
    var done = function () { if (cfg !== 'wait') return; cfg = 'ok'; var w = cfgWait; cfgWait = []; w.forEach(function (f) { try { f(); } catch (e) { } }); };
    try { var sc = document.createElement('script'); sc.src = '/mod-ystatcfg.js?b=' + Date.now(); sc.onload = done; sc.onerror = done; document.head.appendChild(sc); } catch (e) { done(); }
    setTimeout(done, 2500);
  })();
  function preset() { var c = window.YG_YSTAT; return c && D.tabs[c.preset] ? c.preset : 'stock'; }
  // Which formula was in the game when a match was played: a small history per career, one entry each time the
  // formula is seen to change ({p, from: game date when first seen}). A match counts for the entry it comes after.
  function histKey(d) { return 'yagobi.ystathist.' + (d.career || d.club || ''); }
  function loadH(k) { try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function presetFor(d, r) {
    var k = histKey(d), H = loadH(k), cur = preset(), gd = String(d.gameDate || '').slice(0, 10);
    if ((!H.length || H[H.length - 1].p !== cur) && /^\d{4}-\d{2}-\d{2}$/.test(gd)) { H.push({ p: cur, from: gd }); try { localStorage.setItem(k, JSON.stringify(H.slice(-40))); } catch (e) { } }
    var md = String(r.date || '').slice(0, 10), hit = null;
    H.forEach(function (h) { if (md && md > h.from) hit = h.p; });
    return hit ? { p: hit, known: true } : { p: cur, known: false };
  }
  function n(v) { v = +v; return isFinite(v) ? v : 0; }
  function posOf(p) { var v = Math.floor(n((p.x || {}).Position)) % 32768; for (var i = 0; i < BITS.length; i++) if (v & BITS[i][0]) return BITS[i][1]; return ''; }
  function mins(p) { var x = p.x || {}, mt = x.MatchTime; if (mt == null) return 90; if (x.Position && p.yellow && !p.red && p._mtOff !== true && p.off == null) return 90; /* a booking minute, not a substitution */ mt = n(mt); return x.Position ? Math.max(1, Math.min(90, mt)) : Math.max(1, 90 - mt); }
  function stats(p, sc, conc) {
    var x = p.x || {}, g = function (k) { return n(x[k]); }, s = {};
    s['90min Adjuster'] = mins(p) / 90;
    s['Goals'] = n(p.goals); s['Shots'] = n(p.shots); s['Shots On Target'] = n(p.onTarget); s['Assists'] = n(p.assists);
    s['Key Passes'] = n(p.keyPasses); s['Passes Completed'] = n(p.passesOk); s['Passes Incomplete'] = Math.max(0, n(p.passes) - n(p.passesOk));
    s['Dribbles'] = n(p.dribbles); s['Times Was Fouled'] = g('FoulsAgainst'); s['Crosses Completed'] = g('CrossesCompleted');
    s['Crosses Incompleted'] = Math.max(0, g('CrossAttempts') - g('CrossesCompleted')); s['Open Play xA'] = n(p.xa) * 100;
    s['Tackles Won'] = n(p.tackles); s['Interceptions'] = n(p.interceptions); s['Fouls Committed'] = n(p.fouls);
    s['Blocks'] = g('ShotsBlockedDefending'); s['Clearances'] = g('Clearances'); s['Mistakes Leading to Goals'] = g('GoalMistakes');
    s['Possession Won'] = g('PossessionWon'); s['Aerial Duels Won'] = g('AerialDuelsCompleted');
    s['Aerial Duels Lost'] = Math.max(0, g('AerialDuelsAttempted') - g('AerialDuelsCompleted'));
    s['Clean Sheet'] = conc === 0 ? 1 : 0; s['Saves'] = n(p.saves);
    s['Yellow Card'] = p.yellow && !p.red ? 1 : 0; s['Red Card'] = p.red ? 1 : 0;
    s['Team Goals For'] = sc; s['Team Goals Conceded'] = conc;
    s['Goals minus xG times 100 (only if negative)'] = Math.min(0, (n(p.goals) - n(p.xg)) * 100);
    s['Chances Created'] = g('ChancesCreated');
    return s;
  }
  // One player's rating split into parts. null when his position is not known (substitutes).
  // FM picks the formula row by the tactical role (a box-to-box CM can be rated on the attacking-mid row), and the
  // archive only keeps the position. So learn it: for each position (+ the role bits above the position bits), the
  // row that best matched this career's past ratings under the same formula. Needs 4+ ratings and a clear win (0.1).
  var LR = {};
  function calcRow(row, st) { var t = 6.7; D.names.forEach(function (k, i) { var v = st[k]; if (v && row[i]) t += row[i] * v / 1000; }); return t; }
  function roleKey(p) { var v = Math.floor(n((p.x || {}).Position)); return posOf(p) + ':' + Math.floor(v / 32768); }
  function learned(d, pre) {
    var list = []; try { var st0 = Y.mcStore ? Y.mcStore(d) : (Y.loadJson && Y.careerKey ? Y.loadJson(Y.careerKey(d, 'matches'), {}) : null); list = st0 && Array.isArray(st0.list) ? st0.list : []; } catch (e) { }
    var ck = pre + '|' + list.length + '|' + (d.career || d.club || ''); if (LR[pre] && LR[pre].k === ck) return LR[pre].m;
    var tab = D.tabs[pre], rows = Object.keys(tab), acc = {};
    list.forEach(function (m) {
      if (!m || m.hs == null || m['as'] == null || presetFor(d, m).p !== pre) return;
      [[m.hMen, n(m.hs), n(m['as'])], [m.aMen, n(m['as']), n(m.hs)]].forEach(function (t) { (t[0] || []).forEach(function (p) {
        var pos = posOf(p), a = n(p.rating); if (!pos || !(a > 0) || D.best[pos] == null) return;
        var key = roleKey(p), st = stats(p, t[1], t[2]), o = acc[key] = acc[key] || { n: 0, e: {} }; o.n++;
        rows.forEach(function (ri) { o.e[ri] = (o.e[ri] || 0) + Math.abs(calcRow(tab[ri], st) - a); });
      }); });
    });
    var map = {};
    Object.keys(acc).forEach(function (key) { var o = acc[key], def = String(D.best[key.split(':')[0]]), best = def; if (o.n < 4) return;
      rows.forEach(function (ri) { if (o.e[ri] < o.e[best]) best = ri; }); if (best !== def && (o.e[def] - o.e[best]) / o.n >= 0.1) map[key] = best; });
    LR[pre] = { k: ck, m: map }; return map;
  }
  function explain(p, sc, conc, pre, d) {
    var pos = posOf(p); if (!pos || D.best[pos] == null) return null;
    pre = pre || preset(); var ri = String(D.best[pos]); if (d) { try { ri = learned(d, pre)[roleKey(p)] || ri; } catch (e) { } }
    var row = D.tabs[pre][ri], st = stats(p, sc, conc), parts = [], tot = 6.7;
    D.names.forEach(function (k, i) {
      var v = st[k]; if (!v || !row[i]) return;
      var c = row[i] * v / 1000; tot += c;
      parts.push({ k: k, n: v, w: row[i] / 1000, c: c });
    });
    var actual = n(p.rating), rest = actual > 0 ? actual - Math.max(1, Math.min(10, tot)) : 0;
    return { pos: pos, parts: parts, calc: tot, actual: actual, rest: rest };
  }
  function f2(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2); }
  function fw(v) { var a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= 0.1 ? a.toFixed(2) : a.toFixed(3)); }
  var PER100 = { 'Open Play xA': 1, 'Goals minus xG times 100 (only if negative)': 1 };
  function label(k) { return KO[k] || k; }
  function cnt(q) { var k = q.k; if (k === '90min Adjuster') return Math.round(q.n * 90) + '분'; if (k === 'Open Play xA') return 'xA ' + (q.n / 100).toFixed(2); if (k === 'Goals minus xG times 100 (only if negative)') return '골−xG ' + (q.n / 100).toFixed(2); if (k === 'Clean Sheet') return ''; return q.n % 1 ? q.n.toFixed(1) : String(q.n); }
  function css() {
    if (document.getElementById('ys-css')) return;
    var s = document.createElement('style'); s.id = 'ys-css';
    s.textContent = '.ys-wrap{margin-top:10px}.ys-row{display:grid;grid-template-columns:minmax(0,1.3fr) 44px minmax(0,2.4fr);gap:8px;align-items:center;padding:5px 4px;border-radius:8px;cursor:pointer}'
      + '.ys-row:hover{background:rgba(127,127,127,.08)}.ys-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.ys-nm small{opacity:.6;font-weight:400;margin-left:4px}'
      + '.ys-bar{display:flex;height:9px;border-radius:5px;overflow:hidden;background:rgba(127,127,127,.12)}.ys-bar i{display:block;height:100%}.ys-bar .p{background:#3fb950}.ys-bar .m{background:#f85149}.ys-bar .r{background:#8b98a5}'
      + '.ys-top{font-size:11.5px;opacity:.8;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ys-top b.p{color:#3fb950}.ys-top b.m{color:#f85149}'
      + '.ys-det{display:none;grid-column:1/-1;font-size:12px;padding:4px 2px 6px}.ys-row.on .ys-det{display:block}.ys-det table{width:100%;border-collapse:collapse}.ys-det td{padding:2px 4px;border-bottom:1px solid rgba(127,127,127,.12)}.ys-det td:last-child{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}.ys-det tr.sum td{font-weight:700;border-bottom:0}'
      + '.ys-det .p{color:#3fb950}.ys-det .m{color:#f85149}.ys-det .q{opacity:.65}.ys-tag{font-size:11px;padding:1px 7px;border-radius:9px;background:rgba(127,127,127,.15)}.ys-tag.ys-base,.ys-tag.ys-salty,.ys-tag.ys-gen{background:#2f6f4a;color:#fff}.ys-note{font-size:11px;opacity:.6;margin:6px 2px 0}';
    document.head.appendChild(s);
  }
  function rowHtml(p, e) {
    var pos = e.parts.filter(function (q) { return q.c > 0 && q.k !== '90min Adjuster'; }), neg = e.parts.filter(function (q) { return q.c < 0 && q.k !== '90min Adjuster'; });
    var P = pos.reduce(function (t, q) { return t + q.c; }, 0), M = -neg.reduce(function (t, q) { return t + q.c; }, 0), R = Math.abs(e.rest), S = P + M + R || 1;
    var top = e.parts.slice().filter(function (q) { return q.k !== '90min Adjuster'; }).sort(function (a, b) { return Math.abs(b.c) - Math.abs(a.c); }).slice(0, 3)
      .map(function (q) { return label(q.k) + ' <b class="' + (q.c > 0 ? 'p' : 'm') + '">' + f2(q.c) + '</b>'; }).join(' · ');
    var det = '<tr><td>시작</td><td class="q"></td><td>6.70</td></tr>' + e.parts.slice().sort(function (a, b) { return b.c - a.c; }).map(function (q) {
      return '<tr><td>' + esc(label(q.k)) + '</td><td class="q">' + esc(cnt(q)) + (q.k === '90min Adjuster' ? ' (기본 깎임)' : ' × ' + fw(PER100[q.k] ? q.w * 100 : q.w)) + '</td><td class="' + (q.c > 0 ? 'p' : 'm') + '">' + f2(q.c) + '</td></tr>';
    }).join('') + '<tr><td>공식 계산</td><td class="q"></td><td>' + e.calc.toFixed(2) + '</td></tr>'
      + (e.actual > 0 ? '<tr><td>게임 속 보너스·반올림</td><td class="q">결승골·좋은 골·기대 이상 승리 등</td><td class="' + (e.rest >= 0 ? 'p' : 'm') + '">' + f2(e.rest) + '</td></tr><tr class="sum"><td>FM 평점</td><td></td><td>' + e.actual.toFixed(1) + '</td></tr>' : '');
    return '<div class="ys-row"><span class="ys-nm">' + esc(Y.cleanName ? Y.cleanName(p.name) : p.name) + '<small>' + esc(e.pos) + '</small></span>'
      + '<span class="rt ' + Y.rtClass(e.actual || e.calc) + '">' + (e.actual || e.calc).toFixed(1) + '</span>'
      + '<span><span class="ys-bar"><i class="p" style="width:' + (P / S * 100).toFixed(1) + '%"></i><i class="r" style="width:' + (R / S * 100).toFixed(1) + '%"></i><i class="m" style="width:' + (M / S * 100).toFixed(1) + '%"></i></span><div class="ys-top">' + (top || '기록 없음') + '</div></span>'
      + '<div class="ys-det"><table>' + det + '</table></div></div>';
  }
  // The card in the match report: our players, best first; a row opens to the full split.
  function card(d, r) {
    if (!r) return '';
    if (cfg === 'wait') {
      var id = 'ysw' + (++seq);
      cfgWait.push(function () { var el0 = document.getElementById(id); if (!el0) return; var t = document.createElement('div'); t.innerHTML = card(d, r); el0.replaceWith.apply(el0, Array.prototype.slice.call(t.childNodes)); });
      return '<div id="' + id + '"></div>';
    }
    // Private until the Yagobi Stat installer has run on this PC (it writes mod-ystatcfg.js): no card otherwise.
    if (!window.YG_YSTAT) return '';
    css();
    var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, men = (mh ? r.hMen : r.aMen) || [];
    var sc = n(mh ? r.hs : r['as']), conc = n(mh ? r['as'] : r.hs), PF = presetFor(d, r), pre = PF.p;
    var L = men.map(function (p) { return { p: p, e: explain(p, sc, conc, pre, d) }; }).filter(function (o) { return o.e; });
    if (!L.length) return '';
    L.sort(function (a, b) { return (b.e.actual || b.e.calc) - (a.e.actual || a.e.calc); });
    var skipped = men.length - L.length;
    return '<div class="ys-wrap"><h4><span>🧮 평점 해설</span><small><span class="ys-tag ' + PRE[pre][1] + '"' + (PF.known ? '' : ' title="이 경기 때 어떤 공식이었는지 기록이 없어서 지금 공식으로 계산했어요"') + '>' + PRE[pre][0] + (PF.known ? '' : ' · 지금 공식') + '</span></small></h4>'
      + L.map(function (o) { return rowHtml(o.p, o.e); }).join('')
      + '<p class="ys-note">막대: 초록 = 올린 기록 · 빨강 = 깎은 기록 · 회색 = 기록에 없는 게임 속 보너스. 모두 받는 출전 시간 보정은 막대에서 빼고, 줄을 누르면 전부 보여요.' + (skipped ? ' 교체 선수 ' + skipped + '명은 포지션 정보가 없어 빠졌어요.' : '') + '</p></div>';
  }
  document.addEventListener('click', function (e) { var row = e.target.closest && e.target.closest('.ys-row'); if (row) row.classList.toggle('on'); });
  Y.mods.ystat = { card: card, explain: explain, preset: preset };
})();
