/* cup-day-v1 (jacob 12-24, his Europa League final won 4-0: "저거나올때 채팅도 나오게하고 그 우승에대해 이야기하는거어떄" · "어려웠던경기나 기록들이야기도하고"):
   what a cup match is and how it ended, for 정보판, 비서, 팬 채팅 and the title scene, so they all say the same thing.
   Rules: only certain facts. FM's own flags, stage names and results come first; a final without a stage name counts only where the
   competition can be nothing else. Unknown = '' or null, and nothing special is said. Reads only, writes nothing. */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {};
  function day(x) { return String(x || '').slice(0, 10); }
  function num(x) { return x == null || x === '' || !isFinite(+x) ? null : +x; }
  function cn(x) { x = String(x || ''); try { return String(Y.cleanName ? Y.cleanName(x) : x).trim(); } catch (e) { return x.trim(); } }
  function last(x) { return cn(x).split(' ').pop(); }
  function key(x) { return String(x || '').replace(/\s+/g, '').toLowerCase(); }
  function jos(w, a, b) { var c = String(w || '').charCodeAt(String(w || '').length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); }
  function ro(sc) { var n = +String(sc).slice(-1); return sc + (n === 0 || n === 3 || n === 6 ? '으로' : '로'); }   // a score: 영 · 삼 · 육 end in a consonant

  // ---- names ----
  var EN = [[/europa\s*conference|conference\s*league/i, '컨퍼런스리그'], [/europa/i, '유로파리그'], [/champions\s*league/i, '챔피언스리그'], [/(community|charity)\s*shield|(커뮤니티|채리티)\s*[실쉴]드/i, '커뮤니티 실드'], [/fa\s*cup/i, 'FA컵'],
    [/carabao|efl\s*cup|league\s*cup/i, '리그컵'], [/super\s*cup/i, '슈퍼컵']];
  function shortComp(c) {
    c = String(c || '').trim(); if (!c) return '';
    if (!/[가-힣]/.test(c)) for (var i = 0; i < EN.length; i++) if (EN[i][0].test(c)) return EN[i][1];
    return c.replace(/^UEFA\s*/i, '').replace(/(유로파|챔피언스|컨퍼런스)\s+리그/, '$1리그').replace(/^FA\s+컵/, 'FA컵');
  }
  function stageOf(s) { s = String(s || '').trim(); return !s || s.length > 60 || s.charAt(0) === '#' || /Reference|FM\.UI|Il2Cpp/.test(s) ? '' : s; }
  function readStage(st, comp) {
    var semi = /(?:^|[^준])준결승|(?:^|[^0-9])4강|semi/i.test(st) && !/준준결승|quarter/i.test(st);
    var early = semi || /준준결승|준결승|8강|16강|32강|quarter|semi|round of|1\s*\/|결승\s*(토너먼트|라운드|진출)|final (stage|phase|round|group|day)|최종전/i.test(st);
    var fin = !early && (/(^|[^가-힣])결승(전)?(?![가-힣])/.test(st) || /\bfinal\b/i.test(st));
    return { final: fin, semi: semi, playoff: /플레이\s*오프|play[\s-]?off/i.test(comp + ' ' + st), group: /조별|그룹|리그\s*(페이즈|스테이지|단계)|group|league (phase|stage)/i.test(st) };
  }
  var UEFA = /유로파|챔피언스\s*리그|컨퍼런스\s*리그|europa|champions\s*league|conference\s*league/i, NOTUEFA = /afc|아시아|asia|caf\b|아프리카|africa|concacaf|북중미|여자|여성|women|유스|youth/i;
  var ENGCUP = /카라바오|carabao|EFL\s*(컵|cup)/i, ONEGAME = /(커뮤니티|채리티)\s*[실쉴]드|(community|charity)\s*shield|uefa\s*(슈퍼\s*컵|super\s*cup)/i;

  // Is this the final although FM gave no stage name? prev: our earlier games of this competition, oldest first.
  // · one-match cups are their own final;
  // · in Europe every knock-out tie but the final has two legs and the final is the only match after mid-May;
  // · England's league cup has two legs only in the semi-final, so one match after them is the final.
  function mustBeFinal(comp, date, opp, prev, more) {
    if (ONEGAME.test(comp)) return 'one';
    var a = prev[prev.length - 1], b = prev[prev.length - 2], md = day(date).slice(5);
    if (more || !a || !b || !a.opp || key(cn(a.opp)) !== key(cn(b.opp)) || key(cn(a.opp)) === key(opp)) return '';
    if (UEFA.test(comp) && !NOTUEFA.test(comp) && md >= '05-14' && md <= '06-30') return 'europe';
    if (ENGCUP.test(comp) && md >= '02-01' && md <= '04-30') return 'engcup';
    return '';
  }
  function runOf(d, comp) { var k = key(comp); return k ? (d.cupRuns || []).filter(function (r) { return r && key(r.name) === k; })[0] || null : null; }
  function prevGames(d, comp, date) {
    var run = runOf(d, comp), L = run && run.games && run.games.length ? run.games : (d.recent || []).filter(function (g) { return g && !g.friendly && key(g.comp) === key(comp); });
    return L.filter(function (g) { return g && g.date && day(g.date) < day(date) && g.gf != null && g.ga != null; }).slice().sort(function (a, b) { return day(a.date).localeCompare(day(b.date)); });
  }

  // ---- what this match is ----
  var F = { k: '', v: null };
  function fact(d, m) {
    if (!d || !m || !m.home || !m.away) return null;
    // the lists are replaced only by a full read, so the same lists and the same match mean the same answer
    var k = [day(m.date || d.gameDate), m.home, m.away, m.comp || '', m.stage || ''].join('|');
    if (F.k === k && F.n === d.next && F.r === d.recent && F.c === d.cupRuns) return F.v;
    F.k = k; F.n = d.next; F.r = d.recent; F.c = d.cupRuns; F.v = null;
    var mine = m.mineHome != null ? !!m.mineHome : cn(m.home) === cn(d.club), opp = cn(mine ? m.away : m.home), D = day(m.date || d.gameDate);
    function at(g) { return g && day(g.date || g.d) === D && key(cn(g.opp || g.o)) === key(opp); }
    var fx = (d.next || []).filter(at)[0] || null, rc = (d.recent || []).filter(at)[0] || null, fs = (d.fixtures || []).filter(at)[0] || null;
    var comp = String(m.comp || fx && fx.comp || rc && rc.comp || fs && fs.c || '').trim(), run = runOf(d, comp), g0 = run && (run.games || []).filter(at)[0] || null;
    var league = !!(fx && fx.league || rc && rc.league) || (Y.mcLeagueMatch ? !!Y.mcLeagueMatch(d, m) : false);
    var o = { mine: mine, opp: opp, day: D, comp: comp, name: shortComp(comp), league: league, final: false, semi: false, playoff: false, leg: 0, neutral: false, why: '' };
    if (league || !comp && !fx && !rc) return (F.v = o);
    var st = [stageOf(m.stage), stageOf(fx && fx.stage), stageOf(rc && rc.stage), stageOf(fs && fs.s), stageOf(g0 && g0.stage), run && run.next && at(run.next) ? stageOf(run.next.stage) : ''].filter(Boolean).join(' ');
    var S = readStage(st, comp), later = (d.next || []).filter(function (g) { return g && day(g.date) > D && key(g.comp) === key(comp); });
    o.semi = S.semi; o.playoff = S.playoff; o.group = S.group;
    o.leg = fx && fx.leg2 || m.leg2 || rc && rc.aggF != null || /2\s*차전|(2nd|second) leg/i.test(st) ? 2 : /1\s*차전|(1st|first) leg/i.test(st) || later.some(function (g) { return g.leg2 && key(cn(g.opp)) === key(opp); }) ? 1 : 0;
    o.prev = prevGames(d, comp, D); o.stage = stg(st);
    if (S.final) { o.final = true; o.why = 'stage'; }
    else if (!st && !o.leg) { o.why = mustBeFinal(comp, D, opp, o.prev, later.length > 0); o.final = !!o.why; }
    // A cup final is played on neutral ground, unless it has two legs.
    o.neutral = o.final && !o.leg;
    return (F.v = o);
  }

  // ---- how it ended ----  Call it only once the match is over. null = not certain yet.
  // kind: title (우승) · second (준우승) · up / stay (승격 결승) · thru / out (2차전) · win / lose / draw
  function result(d, m) {
    var o = fact(d, m); if (!o || o.league) return null;
    var g = (d.recent || []).filter(function (r) { return r && day(r.date) === o.day && r.gf != null && r.ga != null && key(cn(r.opp)) === key(o.opp); })[0] || null;
    var hs = num(m.hs), as = num(m.as), us = g ? +g.gf : o.mine ? hs : as, th = g ? +g.ga : o.mine ? as : hs; if (us == null || th == null) return null;
    var R = { kind: '', us: us, th: th, comp: o.comp, name: o.name, opp: o.opp, final: o.final, pens: '', extra: /extra|연장/i.test(String(m.period || '')), agg: null };
    var pw = g && (g.penWin || g.penLoss) ? (g.penWin ? 1 : -1) : 0, pTx = '';
    try { var P = Y.psoOf && Y.psoOf(d, m); if (P) { pTx = P.u != null && P.t != null ? P.u + '-' + P.t : ''; if (!pw && P.w && (m.done || /after/i.test(String(m.period || '')))) pw = P.w === 'W' ? 1 : -1; } } catch (e) { }
    if (!pw && !!m.homeWon !== !!m.awayWon && us === th) pw = !!m.homeWon === o.mine ? 1 : -1;   // FM names the winner of a level match
    var diff = us - th;
    if (o.leg === 2) {
      var A = g && g.aggF != null && g.aggA != null ? { f: +g.aggF, a: +g.aggA } : null;
      if (!A) { var f1 = o.prev.filter(x=>key(cn(x.opp))===key(o.opp)&&Date.parse(o.day)-Date.parse(x.date)<=40*864e5).pop(); if (f1) A = { f: +f1.gf + us, a: +f1.ga + th }; }
      if (!A) return null;
      R.agg = A; diff = A.f - A.a;
    }
    if (!diff && pw) { diff = pw; R.pens = pTx || '?'; }
    // FM's own word on who won a single match must not disagree with the score
    if (o.leg !== 2 && us !== th && !!m.homeWon !== !!m.awayWon && (!!m.homeWon === o.mine) !== (us > th)) return null;
    var run = runOf(d, o.comp), champ = !!(run && run.status === 'winner' && o.leg !== 1 && !(run.next && day(run.next.date) > o.day));
    if (champ) { R.kind = 'title'; R.final = true; return R; }
    if (!diff) { if (o.leg === 1 || g && o.leg !== 2 && !o.final) { R.kind = 'draw'; return R; } return null; }   // level: extra time or the shoot-out still decides
    if (o.final && o.leg !== 1) R.kind = o.playoff ? (diff > 0 ? 'up' : 'stay') : diff > 0 ? 'title' : 'second';
    else if (o.leg === 2) R.kind = diff > 0 ? 'thru' : 'out';
    else R.kind = diff > 0 ? 'win' : 'lose';
    return R;
  }

  // ---- the way here, from the matches Yagobi has on file ----
  function ties(L, euro) {   // a second leg closes the tie its first leg opened. In Europe two matches in a row with the same club are one tie, also when FM left the sum out.
    var out = [];
    L.forEach(function (g, i) {
      var g1 = L[i - 1];
      if (euro && g.aggF == null && g1 && g1.aggF == null && key(cn(g1.opp)) === key(cn(g.opp)) && !!g1.home !== !!g.home) g = Object.assign({}, g, { aggF: +g1.gf + +g.gf, aggA: +g1.ga + +g.ga });
      var p = out[out.length - 1], S = readStage(stageOf(g.stage), '');
      if (g.aggF != null && g.aggA != null) {
        var t = { opp: cn(g.opp), two: true, st: stageOf(g.stage), f: +g.aggF, a: +g.aggA, pen: g.penWin ? 1 : g.penLoss ? -1 : 0, first: p && !p.two && key(p.opp) === key(cn(g.opp)) ? { f: p.f, a: p.a } : null };
        if (t.first) out.pop(); out.push(t); return;
      }
      out.push({ opp: cn(g.opp), two: false, f: +g.gf, a: +g.ga, pen: g.penWin ? 1 : g.penLoss ? -1 : 0, group: S.group, stage: stageOf(g.stage) });
    });
    return out;
  }
  function goalsOf(men) { return (men || []).filter(function (p) { return p && p.name && +p.goals > 0; }).map(function (p) { return { n: cn(p.name), g: +p.goals }; }).sort(function (a, b) { return b.g - a.g; }); }
  function facts(d, m, R) {
    var o = fact(d, m), T = { run: null, hard: [], scorers: goalsOf(o.mine ? m.hMen : m.aMen), mom: '', top: null, nth: 0, season: 0, clean: false, won: [] };
    var all = o.prev.concat([{ date: o.day, opp: o.opp, gf: R.us, ga: R.th, penWin: !!R.pens && R.kind === 'title', stage: '', aggF: R.agg ? R.agg.f : null, aggA: R.agg ? R.agg.a : null }]);
    if (T.scorers.reduce(function (n, p) { return n + p.g; }, 0) > R.us) T.scorers = [];
    if (m.potm) { var mm = ((o.mine ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && cn(p.name) === cn(m.potm); })[0]; if (mm) T.mom = cn(mm.name); }
    T.clean = R.th === 0;
    if (o.prev.length) {
      var W = 0, D = 0, L = 0, f = 0, a = 0, z = 0, big = null;
      all.forEach(function (g) { var x = +g.gf - g.ga; if (x > 0) W++; else if (x < 0) L++; else D++; f += +g.gf; a += +g.ga; if (!+g.ga) z++; if (x >= 4 && day(g.date) !== o.day && (!big || x > big.x)) big = { x: x, opp: cn(g.opp), sc: g.gf + '-' + g.ga }; });
      T.run = { n: all.length, W: W, D: D, L: L, f: f, a: a, z: z, big: big };
      ties(o.prev, UEFA.test(o.comp)).forEach(function (t) {
        if (t.pen > 0) T.hard.push({ t: 'pen', opp: t.opp, w: 5 });
        else if (t.two && t.first && t.first.f < t.first.a && t.f > t.a) T.hard.push({ t: 'turn', opp: t.opp, sc: t.f + '-' + t.a, w: 4 });
        else if (t.two && t.f - t.a === 1) T.hard.push({ t: 'agg', opp: t.opp, sc: t.f + '-' + t.a, w: 3 });
        else if (!t.two && !t.group && t.stage && t.f - t.a === 1) T.hard.push({ t: 'one', opp: t.opp, sc: t.f + '-' + t.a, w: 2 });
        else if (!t.two && t.f < t.a) T.hard.push({ t: 'lost', opp: t.opp, sc: t.f + '-' + t.a, w: 1 });
        if (t.pen > 0 || (t.two && t.f > t.a) || (!t.two && !t.group && t.stage && t.f > t.a)) T.won.push(t.opp);
      });
      T.hard.sort(function (x, y) { return y.w - x.w; });
      // goals by man: only when every match of the way is on file with its players
      try {
        var S = ((Y.mcStore && Y.mcStore(d)) || {}).list || [], by = {}, ok = true;
        o.prev.forEach(function (g) {
          var r = S.filter(function (x) { return x && day(x.date) === day(g.date) && (key(cn(x.home)) === key(cn(g.opp)) || key(cn(x.away)) === key(cn(g.opp))); })[0];
          var mh = r && (r.mineHome != null ? r.mineHome : cn(r.home) === cn(d.club)), men = r && (mh ? r.hMen : r.aMen);
          if (!men || !men.length) { ok = false; return; }
          goalsOf(men).forEach(function (p) { by[p.n] = (by[p.n] || 0) + p.g; });
        });
        if (ok) { goalsOf(o.mine ? m.hMen : m.aMen).forEach(function (p) { by[p.n] = (by[p.n] || 0) + p.g; }); var B = Object.keys(by).map(function (n) { return { n: n, g: by[n] }; }).sort(function (x, y) { return y.g - x.g; }); if (B[0] && B[0].g >= 3 && (!B[1] || B[1].g < B[0].g)) T.top = B[0]; }
      } catch (e) { }
    }
    // the trophy room: this club's shelf, without the one won today
    try {
      var rooms = d.trophyRooms || [], room = rooms.filter(function (r) { return r && key(r.label) === key(d.club); })[0] || (rooms.length === 1 ? rooms[0] : null);
      if (room) {
        var sh = (room.shelves || []).filter(function (s) { return s && key(s.name) === key(o.comp); })[0], had = ((sh && sh.wins) || []).filter(function (w) { return w && w.season !== d.season; }).length;
        T.nth = had + 1;
        T.season = 1 + (room.shelves || []).reduce(function (n, s) { return n + (key(s.name) === key(o.comp) ? 0 : (s.wins || []).filter(function (w) { return w && w.season === d.season; }).length); }, 0);
      }
    } catch (e) { }
    return T;
  }

  // ---- words: 정보판 ----
  function board(R) {
    if (!R) return null;
    var p = R.pens ? '승부차기' + (R.pens !== '?' ? ' ' + R.pens : '') : '', a = R.agg ? '합계 ' + R.agg.f + '-' + R.agg.a : '', sub = p || a;
    if (R.kind === 'title') return { main: '우승했어요!', sub: [R.name, sub].filter(Boolean).join(' · '), title: true };
    if (R.kind === 'second') return { main: '준우승이에요', sub: [R.name, sub].filter(Boolean).join(' · '), title: false };
    if (R.kind === 'up') return { main: '플레이오프 우승!', sub: [R.name, sub].filter(Boolean).join(' · '), title: true };
    if (R.kind === 'thru') return { main: '다음 라운드 진출', sub: sub };
    if (R.kind === 'out') return { main: '여기서 탈락', sub: sub };
    return { main: R.pens ? (R.kind === 'win' ? '승부차기로 이겼어요' : '승부차기로 졌어요') : R.kind === 'win' ? '이겼어요' : R.kind === 'draw' ? '비겼어요' : '졌어요', sub: R.pens && R.pens !== '?' ? p : '' };
  }

  // ---- words: 비서 (one line at the whistle, then up to two more while the cup is lifted) ----
  function hardSay(h) {
    return h.t === 'pen' ? h.opp + '전은 승부차기까지 갔었죠.' : h.t === 'turn' ? h.opp + '한테 1차전을 지고도 합계 ' + ro(h.sc) + ' 뒤집었고요.' : h.t === 'agg' ? h.opp + '전은 합계 ' + h.sc + ', 한 골 차였어요.' :
      h.t === 'one' ? h.opp + '전은 ' + h.sc + ', 한 골 차로 겨우 넘겼죠.' : h.opp + '한테 ' + ro(h.sc) + ' 진 날도 있었죠.';
  }
  function say(d, m, R) {
    if (!R) return [];
    var sc = R.us + '-' + R.th, pen = R.pens ? (R.pens !== '?' ? '승부차기 ' + ro(R.pens) : '승부차기로') : '', L = [];
    if (R.kind === 'title' || R.kind === 'up') {
      var T = facts(d, m, R), q = T.run;
      L.push(R.name + ' 우승이에요!' + ' ' + (pen ? jos(R.opp, '을', '를') + ' ' + pen + ' 이겼어요.' : R.agg ? jos(R.opp, '을', '를') + ' 합계 ' + ro(R.agg.f + '-' + R.agg.a) + ' 이겼어요.' : jos(R.opp, '을', '를') + ' ' + ro(sc) + ' 이겼어요.') + ' 정말 축하해요.');
      if (q && q.n >= 3) L.push(q.n + '경기 ' + q.W + '승' + (q.D ? ' ' + q.D + '무' : '') + (q.L ? ' ' + q.L + '패' : '') + '로 여기까지 왔어요.' + (T.hard[0] ? ' ' + hardSay(T.hard[0]) : q.L ? '' : ' 한 번도 안 졌어요.'));
      var c = T.top ? last(T.top.n) + ' 선수가 이 대회에서만 ' + T.top.g + '골을 넣었어요.' : T.scorers[0] ? (T.scorers[0].g > 1 ? last(T.scorers[0].n) + ' 선수가 ' + T.scorers[0].g + '골을 넣었어요.' : last(T.scorers[0].n) + ' 선수 골이 컸어요.') : '';
      var e = T.nth > 1 ? ' 이 대회 우승만 ' + T.nth + '번째예요.' : T.season > 1 ? ' 올 시즌 ' + T.season + '번째 트로피예요.' : '';
      if (c || e) L.push((c + e).trim());
    } else if (R.kind === 'second' || R.kind === 'stay') {
      L.push((R.kind === 'second' ? R.name + ' 준우승이에요. ' : '결승에서 멈췄어요. ') + (pen ? pen + ' 졌어요.' : (R.agg ? '합계 ' + ro(R.agg.f + '-' + R.agg.a) : ro(sc)) + ' 졌어요.') + ' 결승까지 온 것도 잘한 거예요.');
    } else if (R.kind === 'thru') L.push(sc + (pen ? ', ' + pen + ' 이겨서' : ', 합계 ' + ro(R.agg.f + '-' + R.agg.a)) + ' 다음 라운드에 올라가요.');
    else if (R.kind === 'out') L.push(sc + (pen ? ', ' + pen + ' 져서' : ', 합계 ' + ro(R.agg.f + '-' + R.agg.a)) + ' 여기서 탈락했어요.');
    else if (pen) L.push(sc + ', ' + pen + (R.kind === 'win' ? ' 이겼어요.' : ' 졌어요.'));
    return L;
  }

  // ---- words: 팬 채팅 while the cup is lifted ----  groups are mixed so that the talk moves from one side to another
  function mix(G) { var out = [], i = 0, more = true; while (more) { more = false; G.forEach(function (L) { if (L[i]) { out.push(L[i]); more = true; } }); i++; } return out; }
  function shuffle(L) { L = L.slice(); for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; } return L; }
  function talk(d, m, R) {
    if (!R || R.kind !== 'title' && R.kind !== 'up') return [];
    var T = facts(d, m, R), c = R.name, sc = R.us + '-' + R.th, q = T.run, s = T.scorers, now = [], man = [], lift = [], hard = [], road = [], rec = [];
    now.push(c + ' 우승!!!', '우리가 ' + c + ' 챔피언이다', '결승 ' + sc + ' 실화냐');
    if (R.pens) now.push('결승을 승부차기로 이기네', '승부차기 우승이라니 ㅠㅠ'); else if (R.us - R.th >= 3) now.push('결승에서 ' + (R.us - R.th) + '골 차라니', '결승을 이렇게 편하게 보네'); else if (R.us - R.th === 1 && !R.agg) now.push('한 골 차 우승 심장 터짐');
    if (T.clean) now.push('결승에서 무실점 미쳤다');
    s.slice(0, 3).forEach(function (p) { var n = last(p.n); man.push(p.g >= 3 ? n + ' 결승 해트트릭!!' : p.g === 2 ? n + ' 결승에서 두 골!!' : n + ' 결승에서 넣었다!!'); });
    if (T.mom) man.push('결승 MOM ' + last(T.mom) + ' 인정');
    if (T.top) man.push(last(T.top.n) + ' 이 대회만 ' + T.top.g + '골');
    lift = shuffle(['트로피 드는 거 봐 ㅠㅠ', '와 진짜 트로피다', '주장 트로피 번쩍!!', '저 장면 평생 간직한다', '배경화면 바꾼다 지금', '선수들 웃는 거 봐 ㅋㅋ', '나도 저기 껴 있고 싶다']);
    T.hard.slice(0, 3).forEach(function (h) {
      if (h.t === 'pen') hard.push(h.opp + ' 승부차기 기억나지', '그때 ' + h.opp + '전 죽는 줄'); else if (h.t === 'turn') hard.push(h.opp + '전 뒤집은 게 컸다', '1차전 지고 ' + h.sc + ' 뒤집음');
      else if (h.t === 'agg') hard.push(h.opp + '전 합계 ' + h.sc + ' 휴'); else if (h.t === 'one') hard.push(h.opp + '전 ' + h.sc + ' 진짜 힘들었다'); else hard.push(h.opp + '한테 졌을 때 생각남');
    });
    if (q && q.n >= 3) {
      road.push(q.n + '경기 뛰고 우승이다', q.W + '승' + (q.D ? ' ' + q.D + '무' : '') + (q.L ? ' ' + q.L + '패' : '') + ' 우승');
      if (T.won.length >= 2) road.push(T.won.slice(-2).join(' ') + ' 다 잡고 왔다');
      if (q.big) road.push(q.big.opp + '전 ' + q.big.sc + '도 있었지');
      if (!q.L && q.n >= 5) rec.push(q.n + '경기 무패 우승 미쳤다'); if (q.z >= 3) rec.push('무실점만 ' + q.z + '경기였다'); if (q.f >= 10) rec.push('대회에서 ' + q.f + '골 넣었다');
    }
    if (T.nth > 1) rec.push('이 대회 우승만 ' + T.nth + '번째다'); else if (T.nth === 1) rec.push('트로피룸에 첫 ' + c);
    if (T.season > 1) rec.push('올 시즌 트로피 ' + T.season + '개째다');
    var fine = function (t) { return t.length <= 24; };
    return [now[0]].concat(mix([shuffle(now.slice(1)), man, lift.slice(0, 4), hard, road, rec].map(function (L) { return L.filter(fine); })), lift.slice(4));
  }

  // ---- cup-talk-v1 (jacob 12-26 "정보창에서 리그관련이야기하는데 · 챔스에서는 챔스관련 · 특정컵에서는 그 컵에관련한 이야기하게") ----
  // On a cup day the 정보판 and the 비서 leave our league out (Y.cupDay, Y.lgTalk in app.js) and tell this competition instead. Only what
  // FM's own results give: a figure that is not on file brings no card and no line. The other side's record is not on file, so it is not told.
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ye(w) { return jos(w, '이에요', '예요') + '.'; }
  // One match decides: a final, or a knock-out round of a cup that plays it once. European rounds and a cup's semi-final are often two matches.
  function single(o) { return !o.leg && !o.group && !!o.stage && !/조별|페이즈/.test(o.stage) && (o.final || !UEFA.test(o.comp) && (!o.semi || /FA\s?(컵|cup)/i.test(o.comp))); }
  var ON = { d: null, m: null, v: null };
  function on(d, m) {   // this match as a cup match, or null (a league match, a friendly, a competition that is not known yet)
    if (ON.d === d && ON.m === m) return ON.v;
    var o = fact(d, m);
    ON = { d: d, m: m, v: !o || o.league || !o.comp || /친선|friendl|프리시즌|pre-?season/i.test(o.comp) || !o.prev ? null : o };
    return ON.v;
  }
  function stg(s) {   // FM's stage in one short word; '' when it says nothing sure
    s = stageOf(String(s || '').replace(/\s*·\s*합계.*$/, '')); var q;
    if (/준준결승|8강|quarter/i.test(s)) return '8강';
    if (/준결승|(^|[^0-9])4강|semi/i.test(s)) return '준결승';
    if (/(^|[^0-9])16강|(round of|last)\s*16/i.test(s)) return '16강';
    if (/32강|(round of|last)\s*32/i.test(s)) return '32강';
    if (/플레이\s*오프|play[\s-]?off/i.test(s)) return '플레이오프';
    if ((q = /(\d)\s*(?:라운드|회전)/.exec(s) || /(\d)(?:st|nd|rd|th)\s+round/i.exec(s) || /round\s+(\d)\b/i.exec(s))) return q[1] + '라운드';
    if (/조별|그룹|group/i.test(s)) return '조별 경기';
    if (/리그\s*(페이즈|스테이지|단계)|league (phase|stage)/i.test(s)) return '리그 페이즈';
    return readStage(s, '').final ? '결승' : '';
  }
  function cut(n) {   // a club in a small cell
    n = cn(n); var w = n.split(' ')[0];
    return n.length <= 7 ? n : /^맨체스터 유/.test(n) ? '맨유' : /^맨체스터 시/.test(n) ? '맨시티' : w.length >= 3 ? w.slice(0, 9) : n.slice(0, 7);
  }
  // Our scorers in this competition before today: only when every earlier match is on file with its players. One reading a match.
  var SC = { k: '', r: null, n: 0, v: null };
  function men(d, o) {
    var G = null, S = null, by = {}, ok = o.prev.length > 0, k = o.day + '|' + o.opp + '|' + o.comp;
    if (SC.k === k && SC.r === d.recent && SC.n === o.prev.length) return SC.v;
    try { S = ((Y.mcStore && Y.mcStore(d)) || {}).list || []; } catch (e) { S = []; }
    try { G = (window.YG_COH && window.YG_COH().perfAll(d).games) || []; } catch (e) { G = []; }
    o.prev.forEach(function (g) {
      var same = function (n) { return key(cn(n)) === key(cn(g.opp)); }, L = null;
      var r = S.filter(function (x) { return x && day(x.date) === day(g.date) && (same(x.home) || same(x.away)); })[0];
      if (r) { var men = (r.mineHome != null ? r.mineHome : cn(r.home) === cn(d.club)) ? r.hMen : r.aMen; if (men && men.length) L = goalsOf(men); }
      if (!L) { var p = G.filter(function (x) { return x && !x.multi && day(x.date) === day(g.date) && same(x.opp) && (x.ps || []).length >= 11; })[0]; if (p) L = p.ps.filter(function (x) { return x && x.n && +x.g > 0; }).map(function (x) { return { n: cn(x.n), g: +x.g }; }); }
      if (!L || L.reduce(function (n, x) { return n + x.g; }, 0) > +g.gf || !L.length && +g.gf > 1) { ok = false; return; }
      L.forEach(function (x) { by[x.n] = (by[x.n] || 0) + x.g; });
    });
    SC = { k: k, r: d.recent, n: o.prev.length, v: ok ? by : null };
    return SC.v;
  }
  function tops(d, m, o) {   // with today's goals, most first
    var B = men(d, o); if (!B) return [];
    var by = Object.assign({}, B);
    goalsOf(o.mine ? m.hMen : m.aMen).forEach(function (p) { by[p.n] = (by[p.n] || 0) + p.g; });
    return Object.keys(by).map(function (n) { return { n: n, g: by[n] }; }).sort(function (a, b) { return b.g - a.g; });
  }
  function sums(L) {
    var s = { n: L.length, W: 0, D: 0, L: 0, f: 0, a: 0, z: 0 };
    L.forEach(function (g) { var x = +g.gf - g.ga; s[x > 0 ? 'W' : x < 0 ? 'L' : 'D']++; s.f += +g.gf; s.a += +g.ga; if (!+g.ga) s.z++; }); return s;
  }
  function wdl(s) { return s.W + '승 ' + s.D + '무 ' + s.L + '패'; }
  function firstLeg(o) { return o.leg === 2 ? o.prev.filter(function (g) { return key(cn(g.opp)) === key(o.opp); }).pop() || null : null; }
  function nextIn(d, o) {   // our next match of this competition, when FM has already drawn it
    var g = (d.next || []).filter(function (x) { return x && x.opp && day(x.date) > o.day && key(x.comp) === key(o.comp); }).sort(function (a, b) { return day(a.date).localeCompare(day(b.date)); })[0], n = g ? Math.round((Date.parse(day(g.date)) - Date.parse(o.day)) / 864e5) : 0;
    return n > 0 && n <= 60 ? { g: g, days: n, leg2: o.leg === 1 && key(cn(g.opp)) === key(o.opp) } : null;
  }
  // cast-run-v1 (jacob 12-27 "45번과 47번"): the steps of the broadcast card 여기까지 온 길. Only ties we won and whose stage FM names; null = nothing certain to show.
  function road(d, m) {
    var o = on(d, m); if (!o || o.group || o.playoff) return null;
    var P = o.leg === 2 && firstLeg(o) ? o.prev.slice(0, -1) : o.prev, now = o.final ? '결승' : o.semi ? '준결승' : stg(o.stage); if (!now || /조별|리그/.test(now)) return null;
    var won = ties(P, UEFA.test(o.comp)).filter(function (x) { return !x.group && stg(x.st || x.stage) && x.f + x.pen / 2 > x.a; });
    if (!won.length) return null;
    var short = function (s) { return s === '플레이오프' ? 'PO' : s; }, L = won.slice(-3).map(function (x) { return { a: short(stg(x.st || x.stage)), b: x.f + '-' + x.a, c: x.pen ? '승부차기' : x.two ? '합계' : '', on: 0 }; });
    if (L.some(function (x) { return x.a === short(now); })) return null;   // a replay, or a stage that came twice: no straight way
    L.push({ a: now, b: '', c: o.leg === 1 ? '1차전' : o.leg === 2 ? '2차전' : '', on: 1 });
    // what still lies ahead is certain only from the last sixteen on
    if (now === '16강') L.push({ a: '8강', on: 2 }); if (/^(16강|8강)$/.test(now)) L.push({ a: '준결승', on: 2 }); if (now !== '결승') L.push({ a: '결승', on: 2 });
    return { rows: L.slice(-6), name: o.name, comp: o.comp };
  }
  // 정보판: h = the board's own helpers { text, ln, man, solo }. The shapes are the ones both boards already draw.
  function cards(d, m, t, h) {
    var o = on(d, m), out = []; if (!o) return out;
    var N = o.name, P = o.prev, s = sums(P), us = num(o.mine ? m.hs : m.as) || 0, th = num(o.mine ? m.as : m.hs) || 0;
    var add = function (k, tag, main, sub, more) { out.push(Object.assign({ k: 'info', key: k, tag: h.text(tag, 40), top: '', main: h.text(main, 60), sub: h.text(sub, 60), c1: t.c1, c2: t.c2 }, more)); };
    var tiles = function (s) { return [{ v: String(s.W), k: '승', hi: true }, { v: String(s.D), k: '무' }, { v: String(s.L), k: '패' }]; };
    var cells = function (L, five) { return { pic: { t: 'cells', five: five ? 1 : undefined, L: L }, fmr: L.slice(-3).map(function (c) { return { a: '', k: five ? c.a : c.a + ' ' + c.v, b: five ? c.v : c.h, on: c.on ? true : undefined }; }) }; };
    if (s.n) add('cuprun', '올 시즌 ' + N, s.n + '경기 ' + wdl(s), !s.L && s.n >= 3 ? '아직 한 번도 안 졌어요' : s.z >= 2 ? '무실점 경기 ' + s.z + '번' : '', { k: 'star', stats: tiles(s) });
    if (s.n >= 2) add('cupgoals', N + ' 득점과 실점', s.f + '골 넣고 ' + s.a + '골 내줬어요', '', { pic: { t: 'figs', L: [{ k: '넣은 골', v: String(s.f), u: '골', hi: 1 }, { k: '내준 골', v: String(s.a), u: '골' }], x: s.z ? [{ v: String(s.z), k: '무실점' }] : [] },
      fmr: [{ a: '', k: '넣은 골', b: s.f + '골', on: true }, { a: '', k: '내준 골', b: s.a + '골' }].concat(s.z ? [{ a: '', k: '무실점', b: s.z + '경기' }] : []) });
    var H = o.neutral ? [] : P.filter(function (g) { return g.home != null && !!g.home === o.mine; }), hs = sums(H), at = o.mine ? '홈' : '원정';
    if (hs.n >= 2 && hs.n < s.n) add('cuphome', N + ' ' + at + ' 성적', at + ' ' + wdl(hs), hs.f + '골 넣고 ' + hs.a + '골 내줬어요', { k: 'star', stats: tiles(hs) });
    if (s.n >= 3) { var F = P.slice(-5); add('cupform', N + ' 최근 ' + ['세', '네', '다섯'][F.length - 3] + ' 경기', wdl(sums(F)), '', cells(F.map(function (g) { return { v: g.gf + '-' + g.ga, a: cut(g.opp), c: +g.gf > +g.ga ? 'w' : +g.gf < +g.ga ? 'l' : 'd' }; }), 1)); }
    var R = ties(o.leg === 2 && firstLeg(o) ? P.slice(0, -1) : P, UEFA.test(o.comp)).filter(function (x) { return x.two || x.stage && !x.group && stg(x.stage) && x.f + x.pen / 2 > x.a; }).slice(-3);
    if (R.length >= 2) add('cuproad', '여기까지 온 길', R.map(function (x) { return x.opp; }).join(', '), '', cells(R.map(function (x) { return { a: stg(x.st || x.stage) || (x.two ? '두 경기' : '한 경기'), v: cut(x.opp), h: (x.two ? '합계 ' : '') + x.f + '-' + x.a + (x.pen ? ' 승부차기' : '') }; })));
    var g1 = firstLeg(o), A = o.leg !== 2 ? P.filter(function (g) { return key(cn(g.opp)) === key(o.opp); }).slice(-3) : [];
    if (g1 && !g1.penWin && !g1.penLoss) {
      var f = +g1.gf + us, a = +g1.ga + th, x = f - a;
      add('agg', '2차전 합계', '합계 ' + f + ' – ' + a, x < 0 ? (x === -1 ? '한 골이면 동률' : -x + '골이 필요해요') : x > 0 ? '합계에서 앞서는 중' : '합계 동률',
        { big: x ? { v: Math.abs(x), u: x < 0 ? '골 뒤짐' : '골 앞섬' } : { v: f, u: '골' }, legs: [{ k: '1차전', a: +g1.gf, b: +g1.ga }, { k: '오늘', a: us, b: th }], fmr: [{ a: '', k: '1차전', b: g1.gf + '-' + g1.ga }, { a: '', k: '오늘', b: us + '-' + th }, { a: '', k: '합계', b: f + '-' + a, on: true }] });
    }
    if (A.length) add('cupmet', '이 대회에서 다시 만난 상대', cn(o.opp) + ' ' + wdl(sums(A)), '', cells(A.map(function (g, i) { var q = day(g.date).split('-'); return { a: +q[1] + '월 ' + +q[2] + '일', v: g.gf + '-' + g.ga, h: g.home === false ? '원정' : g.home ? '홈' : '', on: i === A.length - 1 ? 1 : undefined }; })));
    var nx = nextIn(d, o);
    if (nx) { var w = nx.g.home ? '홈' : '원정', tag = nx.leg2 ? '오늘은 1차전' : N + ' 다음 경기', who = nx.leg2 ? w : cut(nx.g.opp);
      add('cupleg', tag, (nx.leg2 ? '2차전은 ' : '') + nx.days + '일 뒤 ' + (nx.leg2 ? w : cn(nx.g.opp) + ' ' + w), '', { pic: { t: 'figs', L: [{ k: nx.leg2 ? '2차전' : '남은 날', v: String(nx.days), u: '일 뒤', hi: 1 }, { k: nx.leg2 ? '장소' : '상대', v: who, u: nx.leg2 ? '' : w }] }, fmr: [{ a: '', k: nx.leg2 ? '2차전' : '남은 날', b: nx.days + '일 뒤', on: true }, { a: '', k: nx.leg2 ? '장소' : '상대', b: who }] }); }
    var B = tops(d, m, o), sq = function (n) { return (d.squad || []).filter(function (p) { return p && cn(p.name) === n; })[0] || { name: n }; };
    if (B.length >= 3 && B[0].g >= 2) add('cupman', N + ' 우리 득점', h.ln(B[0].n) + ' ' + B[0].g + '골', '', { pic: { t: 'trio', L: B.slice(0, 3).map(function (x, i) { return Object.assign(h.man(d, sq(x.n)), { v: String(x.g), u: '골', on: i ? undefined : 1 }); }) }, fmr: B.slice(0, 3).map(function (x, i) { return { a: '', k: h.text(h.ln(x.n), 16), b: x.g + '골', on: i ? undefined : true }; }) });
    else if (B[0] && B[0].g >= 2 && (!B[1] || B[1].g < B[0].g)) add('cupman', N + ' 우리 팀 최다 득점', h.ln(B[0].n) + ' ' + B[0].g + '골', '', { pic: h.solo(d, sq(B[0].n), String(B[0].g), '이 대회 골', []), fmr: [{ a: '', k: '이 대회 골', b: B[0].g + '골', on: true }] });
    try {
      var rooms = d.trophyRooms || [], room = rooms.filter(function (r) { return r && key(r.label) === key(d.club); })[0] || (rooms.length === 1 ? rooms[0] : null), sh = room && (room.shelves || []).filter(function (r) { return r && key(r.name) === key(o.comp); })[0], won = ((sh && sh.wins) || []).filter(function (r) { return r && r.season !== d.season; });
      if (won.length) { var ly = won.map(function (r) { return String(r.season || ''); }).sort().pop(); add('cuproom', '이 대회 우승 기록', N + ' 우승 ' + won.length + '번', ly ? '마지막 우승 ' + ly : '', { big: { v: won.length, u: '번 우승' }, fmr: [{ a: '', k: '우승', b: won.length + '번', on: true }].concat(ly ? [{ a: '', k: '마지막', b: ly }] : []) }); }
    } catch (e) { }
    var run = runOf(d, o.comp), ob = String(run && run.objective || '').trim();
    if (/[가-힣]/.test(ob) && ob.length <= 24) add('cupobj', '이사회 목표', ob, N);
    if (o.final && o.leg !== 1) add('cupstake', N + ' 결승', o.playoff ? '이기면 플레이오프 우승' : '이기면 우승이에요', '');
    else if (o.semi && single(o)) add('cupstake', N + ' 준결승', '이기면 결승이에요', '');
    return out;
  }
  // 비서 at kick-off: what this match is and one thing to do about it
  function kick(d, m) {
    var o = on(d, m); if (!o) return '';
    var g = firstLeg(o), x = g ? +g.gf - g.ga : 0, st = o.stage && o.stage !== o.name ? ' ' + o.stage : '', name = esc(o.name) + st;
    if (o.final && o.leg !== 1) return ye(name) + ' 오늘 하루만 보고 다 쏟아요.';
    if (o.leg === 1) return ye(name + ' 1차전') + (o.mine ? ' 홈에서는 실점하지 않는 게 먼저예요.' : ' 급하게 나가지 말고 2차전까지 보고 가요.');
    if (o.leg === 2) return ye(name + ' 2차전') + (!g ? ' 합계 점수를 보고 움직여요.' : x > 0 ? ' 앞서서 시작하니 상대가 먼저 나올 거예요. 뒷공간을 노려요.' : x < 0 ? ' 따라가야 하는 경기예요. 그래도 처음부터 서두르진 말아요.' : ' 1차전은 비겼으니 오늘이 진짜 승부예요.');
    if (o.group || /조별|페이즈/.test(o.stage)) return ye(name) + ' 한 골 차이도 나중에 크게 돌아와요.';
    return ye(name) + (single(o) ? ' 지면 여기서 끝이라 초반 실수부터 줄여요.' : ' 초반 10분은 차분하게 가요.');
  }
  // 비서 during the match: { id, w, t: wordings, short, title }. The 정보판 has the figures; these say what to do.
  function lines(d, m, min, us, th) {
    var o = on(d, m), L = []; if (!o) return L;
    var N = esc(o.name), s = sums(o.prev), diff = us - th, opp = esc(o.opp), g = firstLeg(o), title = o.name.length <= 12 ? o.name : '컵 대회';
    var add = function (id, w, t, short) { L.push({ id: 'cup-' + id, w: w, t: t, short: short, title: title }); };
    if (o.leg === 1) {
      if (min <= 45 && !diff) add('leg1', 94, ['오늘이 끝이 아니에요. 2차전이 남아 있으니 무리해서 나갈 필요는 없어요.', '두 경기로 가리는 승부예요. 오늘은 실점을 줄이는 쪽이 이득이에요.', '1차전은 길게 봐야 해요. 뒤를 비우지 말고 기회를 기다려요.'], '1차전. 무리하지 않기.');
      if (min >= 55 && diff > 0) add('leg1up', 95, ['한 골 더 넣으면 2차전이 훨씬 편해져요. 그래도 역습은 꼭 막아요.', '지금 점수도 좋아요. 2차전을 생각하면 실점만은 피하고 싶어요.', '앞선 채로 2차전에 가면 상대가 급해져요. 끝까지 집중해요.'], '리드 안고 2차전으로.');
      if (min >= 55 && diff < 0) add('leg1dn', 95, ['2차전이 있어요. 더 먹히지 않는 게 지금은 제일 중요해요.', '한 골만 따라가도 2차전이 달라져요. 서두르다 뒤를 내주지는 말아요.', '아직 반밖에 안 왔어요. 점수 차를 지금보다 벌리지만 말아요.'], '2차전 남음. 추가 실점 금지.');
      if (min >= 70 && !diff) add('leg1lv', 90, ['비겨도 나쁘지 않아요. 결판은 2차전에서 내도 돼요.', '이대로면 2차전에서 처음부터 다시예요. 막판 실점만 조심해요.', '무리한 교체보다 지금 균형을 지키는 게 나아 보여요.'], '동점도 괜찮음.');
    } else if (o.leg === 2 && g) {
      var x = +g.gf - g.ga + diff;
      if (min >= 15 && x > 0) add('agg+' + x, 95, ['합계로는 우리가 앞서요. 급한 쪽은 상대니까 뒷공간을 노려요.', '두 경기를 합치면 우리가 위예요. 공을 오래 갖고 상대를 지치게 해요.', '합계에서 앞서 있어요. 너무 내려서지만 않으면 돼요.'], '합계 리드.');
      if (min >= 15 && x < 0) add('agg' + x, 96, [(x === -1 ? '합계로 한 골이 모자라요.' : '합계로 ' + -x + '골이 모자라요.') + ' ' + (min < 60 ? '아직 시간은 있으니 순서대로 따라가요.' : '이제는 앞쪽에 한 명 더 둘 때예요.'), (x === -1 ? '한 골이면' : '한 골만 넣어도') + ' 이 승부는 다시 살아나요. ' + (min < 60 ? '급하게 띄우지 말고 풀어 가요.' : '플레이 성향을 한 단계 올려 봐요.')], '합계 ' + -x + '골 부족.');
      if (min >= 55 && !x) add('agg0', 95, ['두 경기를 합치면 똑같아요. 이대로면 90분에 안 끝날 수 있으니 교체 카드를 아껴요.', '합계가 같아요. 다음 한 골이 승부를 갈라요.'], '합계 동률. 다음 골이 승부.');
    } else if (single(o)) {
      if (min >= 5 && min <= 50) add('ko', 90, [o.final ? '결승이에요. 다음은 없으니 아끼지 말아요.' : '지면 여기서 끝나는 경기예요. 위험한 곳에서는 쉽게 걷어 내요.', o.final ? '오늘 한 경기만 이기면 돼요. 준비한 대로 가요.' : jos(N, '은', '는') + ' 한 번의 실수가 커요. 뒤에서부터 차분하게 풀어요.'], '단판 승부.');
      if (min >= 70 && !diff) add('level', 95, ['이대로면 90분에 안 끝날 수 있어요. 교체 한 장은 남겨 둬요.', '비긴 채로 끝나면 더 뛰어야 할 수 있어요. 다리 무거운 선수를 살펴봐요.'], '연장 대비. 교체 아끼기.');
    } else if ((o.group || /조별|페이즈/.test(o.stage)) && min >= 5 && min <= 60) add('group', 86, ['여기서 쌓은 결과가 다음 상대를 정해요. 한 골도 가볍게 보지 말아요.', '이 대회는 한 골 차이가 나중에 크게 돌아와요. 끝까지 집중해요.'], '한 골도 중요.');
    if (s.n >= 3 && !s.L) add('unb', 84, [jos(N, '은', '는') + ' 아직 진 적이 없어요. 하던 대로 가면 돼요.', '이 대회에서 우리를 이긴 팀은 아직 없어요. 자신 있게 가요.'], '이 대회 무패 중.');
    var T = ties(g ? o.prev.slice(0, -1) : o.prev, UEFA.test(o.comp)), hard = T.filter(function (t) { return t.pen > 0 || t.two && t.first && t.first.f < t.first.a && t.f > t.a; }).pop();
    if (hard && min >= 20) add('hard', diff < 0 ? 92 : 78, hard.pen > 0 ? [esc(hard.opp) + '전은 승부차기까지 가서 이겼어요. 이 팀은 쉽게 안 무너져요.', '승부차기까지 버틴 팀이에요. ' + esc(hard.opp) + '전을 떠올려요.'] : [esc(hard.opp) + '한테 먼저 지고도 뒤집은 팀이에요. 오늘도 끝까지 가 봐요.', '이 대회에서 이미 한 번 뒤집어 봤어요. ' + esc(hard.opp) + '전처럼 해요.'], '이 대회에서 버텨 낸 팀.');
    if (!g) { var A = o.prev.filter(function (q) { return key(cn(q.opp)) === key(o.opp); }).pop(); if (A) add('met', 82, +A.gf > +A.ga ? ['이 대회에서 한 번 이겨 본 상대예요. 그때보다 더 조심해서 나올 거예요.', opp + '전은 이번이 처음이 아니에요. 지난번에 통한 걸 다시 써 봐요.'] : +A.gf < +A.ga ? ['이 대회에서 먼저 졌던 상대예요. 오늘 갚아 줘요.', opp + '한테 한 번 당했어요. 같은 곳을 또 내주지 말아요.'] : ['이 대회에서 비겼던 상대예요. 오늘은 갈라야죠.', opp + '전은 지난번에 승부를 못 냈어요. 오늘 끝내요.'], '이 대회 재대결.'); }
    var B = tops(d, m, o)[0], w = B && B.g >= 2 && ((o.mine ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && cn(p.name) === B.n && p.off == null && !p.red && !p.gone; })[0];
    if (w && min >= 12) add('man', 88, [esc(last(B.n)) + ' 선수가 이 대회에서 골을 제일 많이 넣었어요. 박스 근처에서 찾아 줘요.', '이 대회만 되면 ' + esc(last(B.n)) + ' 선수가 살아나요. 공을 더 보내 봐요.'], esc(last(B.n)) + ' 활용.');
    return L;
  }

  // On neutral ground nobody is at home: such a line is not said.
  function venueWord(t) { return /원정|(^|[^가-힣A-Za-z])(우리\s*)?홈(\s|에서|이|은|팬|관중|경기|구장|$)|안방/.test(String(t || '').replace(/<[^>]*>/g, '')); }

  Y.cup = { fact: fact, on: on, road: road, cards: cards, kick: kick, lines: lines, result: result, board: board, say: say, talk: talk, facts: facts, venueWord: venueWord, short: shortComp, _t: { readStage: readStage, mustBeFinal: mustBeFinal, ties: ties, ro: ro, stg: stg } };
  (Y.mods = Y.mods || {}).cupday = Y.cup;
})();
