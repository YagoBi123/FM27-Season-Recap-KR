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
  var EN = [[/europa\s*conference|conference\s*league/i, '컨퍼런스리그'], [/europa/i, '유로파리그'], [/champions\s*league/i, '챔피언스리그'], [/community\s*shield/i, '커뮤니티 실드'], [/fa\s*cup/i, 'FA컵'],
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
  var ENGCUP = /카라바오|carabao|EFL\s*(컵|cup)/i, ONEGAME = /커뮤니티\s*실드|community\s*shield|uefa\s*(슈퍼\s*컵|super\s*cup)/i;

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
    o.prev = prevGames(d, comp, D);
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
      if (!A) { var f1 = o.prev.filter(function (x) { return key(cn(x.opp)) === key(o.opp); }).pop(); if (f1) A = { f: +f1.gf + us, a: +f1.ga + th }; }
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
        var t = { opp: cn(g.opp), two: true, f: +g.aggF, a: +g.aggA, pen: g.penWin ? 1 : g.penLoss ? -1 : 0, first: p && !p.two && key(p.opp) === key(cn(g.opp)) ? { f: p.f, a: p.a } : null };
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

  // On neutral ground nobody is at home: such a line is not said.
  function venueWord(t) { return /원정|(^|[^가-힣A-Za-z])(우리\s*)?홈(\s|에서|이|은|팬|관중|경기|구장|$)|안방/.test(String(t || '').replace(/<[^>]*>/g, '')); }

  Y.cup = { fact: fact, result: result, board: board, say: say, talk: talk, facts: facts, venueWord: venueWord, short: shortComp, _t: { readStage: readStage, mustBeFinal: mustBeFinal, ties: ties, ro: ro } };
  (Y.mods = Y.mods || {}).cupday = Y.cup;
})();
