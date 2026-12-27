/* moment-v1 (jacob 12-22 "나오는 타이밍도 잘 만들어" + "연장이나 승부차기같은 변수도생각하고" + "1,2차전있는경우도생각하고"): WHEN a win, a title or
   promotion and a MOM scene from the coin shop may play, and with which words. The scene itself is drawn inside FM (ReportPanel.InFmMoment.cs).
   Rules: only once the match is truly over; a level cup tie waits for extra time and the shoot-out; a first leg says so; a second leg counts by
   the aggregate; a title counts the moment nobody can catch us, and takes the place of that day's win scene.
   One scene a match (jacob 12-24 "한경기에 하나씩이 좋을거같은데"): title, else a special win, else win, else MOM if he is ours. One that is not worn or is switched off passes its turn on.
   A win and the MOM share that one scene, 6 : 4 (moment-pair-v1, jacob 12-25 "승리랑 mom동시에나오게하는건어떄", picked "승리를 더 크게").
   Anything unknown = no scene. Loaded by app.js only while such an item is worn. Nothing here writes to a save. */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {}; Y.mods = Y.mods || {};
  var LEN = { scarf: 5.2, stamp: 5.2, fire: 5.2, bus: 5.2, flag: 5.2, magnet: 5.4, drum: 5, lift: 6.4, grave: 7.2, table: 6.4, star: 6.4, cast: 6.6, parade: 6.6, peak: 6.6,
    crstc: 6.4, hanjic: 6.6, purec: 6.4, dlabc: 6.4, metroc: 6.4, islec: 6.4, novac: 6.4, fcutc: 6.4, termc: 6.4, duelc: 6.4, frostc: 6.4, medalc: 6.4, debutc: 6.4, stay: 6.4, top: 5 };
  // comp-sets-v1: the scenes of a competition's own set, <set>w|c|s|m (dev/momentfx/art-comp.js)
  var COMPW = /^(seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|pure|fcut|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)w$/, COMPC = /^(seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|pure|fcut|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)c$/, COMPS = /^(seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|pure|fcut|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)s$/, COMPM = /^(isle|nova|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|pure|fcut|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)m$/;
  // A win and an ordinary MOM stay for three seconds (ReportPanel.InFmMomentBand.cs MomentShort); a title plays in full.
  // moment-here-v1 (jacob 12-24 "넘 뜬금없이 늦게나온다"): a scene of a match is decided while FM still shows that match, or not at all.
  var SHORT = 3.2, SETTLE = 650, NAMED = 2000, LATE = 45000, RIVALS = 5000;
  var S = null, busyTill = 0, post = send, told = '', toldAt = 0;
  function day(x) { return String(x || '').slice(0, 10); }
  function num(x) { if (x == null || x === '') return null; var n = parseInt(x, 10); return isNaN(n) ? null : n; }
  function stage(s, m, g) { return [s.fx && s.fx.stage, m && m.stage, g && g.stage].filter(Boolean).join(' '); }

  // ---- pure rules (dev/checks/cases/moment_test.js) ----
  // Is the match over? A match left early hands over an old score, so short of 85' FM's own result is awaited.
  // moment-band-v1: the trophy ceremony lasts some 40 s after the whistle and most matches reach the team talk within 5 s, so a cup that is
  // settled at full time does not wait for FM's 'done' (settled = settledCup below). A level one still does: extra time may follow.
  function over(m, league, min, settled) {
    if (!m) return false;
    var p = String(m.period || ''), late = /full|extra|penalt|shoot|연장|승부|종료/i.test(p);
    if (m.done) return late || min == null || min >= 85;
    return !!(league || settled && (min == null || min >= 85)) && /^\s*full\s*-?\s*time\s*$/i.test(p);   // a cup's full time may only be the 90th minute
  }
  // o: {us, them, leg, agg}. No extra time can follow: a first leg never has it, a second leg goes by the sum, a single tie by the score.
  function settledCup(o) {
    if (o.us == null || o.them == null) return false;
    return o.leg === 1 || (o.leg === 2 ? !!o.agg && o.agg.f !== o.agg.a : o.us !== o.them);
  }
  function leg(fx, st, later) {
    if (fx && fx.leg2 || /2\s*차전|(2nd|second) leg/i.test(st)) return 2;
    if (/1\s*차전|(1st|first) leg/i.test(st) || later) return 1;
    return 0;
  }
  // occasion-sets-v2: 결승 승리 and 첫 승! are said on the very day only; the set worn on another day has the ordinary words
  function theDay(id) { var k = /^(medal|debut)w$/.exec(id || ''); try { return !!k && JSON.parse(localStorage.getItem('yagobi.comp.now') || '{}').id === '@' + k[1]; } catch (e) { return false; } }
  function isFinal(st) { return /결승|\bfinal\b/i.test(st) && !/준결승|준준결승|8강|4강|1\s*\/|semi|quarter|final (stage|phase|round)|결승\s*(토너먼트|라운드|진출)/i.test(st); }
  // null = not known yet. o: {us, them, league, leg, agg:{f,a}, pens:{w,u,t}, extra, said:{win,lost} from FM's own result}
  function verdict(o) {
    var no = { win: false }, pen = o.pens && o.pens.w ? o.pens : null, penTx = pen ? '승부차기' + (pen.u != null && pen.t != null ? ' ' + pen.u + ' - ' + pen.t : '') : '';
    if (o.us == null || o.them == null) return null;
    if (o.league || o.leg === 1) return o.us > o.them ? { win: true, sub: o.leg === 1 ? '1차전' : '' } : no;
    if (o.leg === 2) {
      if (!o.agg) return null;
      var f = o.agg.f, a = o.agg.a, tx = '합계 ' + f + ' - ' + a;
      if (f > a) return { win: true, thru: true, sub: tx };
      if (f < a) return no;
      return !pen ? null : pen.w === 'W' ? { win: true, thru: true, sub: penTx } : no;   // level: extra time or the shoot-out decides
    }
    if (o.us > o.them) return { win: true, sub: o.extra ? '연장전' : '' };
    if (o.us < o.them) return no;
    if (pen) return pen.w === 'W' ? { win: true, sub: penTx } : no;
    return o.drawn ? no : null;   // a level group match is a draw only once FM has written it down
  }
  // The table right after this match, before FM shows it. rows: {mine, team, points, left}. Others may still win everything they have left.
  function clinch(rows, cut, opp, us, them, included, othersLose) {
    var best = lowest(rows, opp, us, them, included, othersLose);
    return best === 1 ? 'champion' : cut && best && best <= cut ? 'up' : '';
  }
  // The lowest place we can still end in; 0 = not known. A team that can draw level counts as above us.
  function lowest(rows, opp, us, them, included, othersLose) {
    var me = rows.filter(function (r) { return r.mine; })[0]; if (!me || me.points == null || rows.length < 4) return 0;
    var gain = included ? 0 : us > them ? 3 : us === them ? 1 : 0, mine = me.points + gain, best = 1;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i]; if (r.mine) continue; if (r.points == null || r.left == null) return 0;
      var p = r.points, left = r.left;
      if (!included && r.team === opp) { p += us < them ? 3 : us === them ? 1 : 0; left = Math.max(0, left - 1); }
      else if (othersLose) left = Math.max(0, left - 1);
      if (p + 3 * left >= mine) best++;
    }
    return best;
  }
  // Places that go down, a relegation play-off included.
  function drops(rows) { return (rows || []).filter(function (r, i) { return r.zone === 'down' || r.zone === 'playoff' && i >= rows.length / 2; }).length; }
  function groupStage(st) { return /그룹|조별|리그\s*(페이즈|스테이지)|예선 리그|group|league (phase|stage)/i.test(st); }
  // moment-more-v1 (jacob 12-24 "새경기순서들좋다 더 찾아보고"): the special win of the day, the rarest one that is worn. It takes the place of the win scene.
  // o: {us, them, sub, thru, knock, low:[us,them] at our deepest deficit, derby, place, oppPlace, played, wins (league wins with this one), run (wins in a row with this one)}
  var RARE = ['pens', 'round', 'turn', 'derby', 'giant', 'hundred', 'big', 'streak', 'clean'];
  function special(o, one) {
    var yes = { pens: /^승부차기/.test(o.sub || ''), round: !!(o.thru || o.knock), turn: !!o.low && o.us > o.them, derby: !!o.derby && o.us > o.them,
      giant: o.us > o.them && o.oppPlace > 0 && o.place - o.oppPlace >= 6 && o.played >= 8, hundred: o.wins >= 100 && o.wins % 100 === 0,
      big: o.us - o.them >= 4, streak: o.run === 3 || o.run >= 5 && o.run % 5 === 0, clean: o.them === 0 && o.us > 0 };
    return RARE.filter(function (k) { return one[k] && yes[k]; })[0] || '';
  }
  function upper(div) {
    var t = /스코틀|scot|아일랜드|ireland/i.test(String(div || '')) ? '' : String(div || ''), L = [[/리그\s*투|league two/i, '리그 원'], [/리그\s*원|league one/i, '챔피언십'], [/챔피언십|championship/i, '프리미어리그'], [/내셔널|national league/i, '리그 투'], [/k\s*리그\s*2|k league 2/i, 'K리그1'], [/2\.\s*분데스|2\.\s*bundes/i, '분데스리가']];
    for (var i = 0; i < L.length; i++) if (L[i][0].test(t)) return L[i][1];
    return '';
  }
  function keepers(men, squad, theirs, clean) {
    var on = (men || []).filter(function (p) { return p && p.name && !p.gone && p.off == null; }), pos = {};
    (squad || []).forEach(function (p) { if (p && p.name && (p.keeper || /(^|[^A-Z])GK([^A-Z]|$)|골키퍼/i.test(String(p.pos || p.position || '')))) pos[clean(p.name)] = 1; });
    var gk = on.filter(function (p) { return pos[clean(p.name)]; }), out = [];
    if (gk.length !== 1) return [];   // unknown or two: never a guess
    var full = clean(gk[0].name), last = full.split(' ').pop();
    out.push(full);
    if (last !== full && last.length > 1 && !on.concat(theirs || []).some(function (p) { return p && p.name && clean(p.name) !== full && clean(p.name).split(' ').pop() === last; })) out.push(last);
    return out;
  }
  function manStats(p) { return manList(p).map(function (x) { return x[1] + x[0] + x[2]; }); }
  function manList(p) {
    var L = [[p.goals, '', '골'], [p.assists, '', '도움'], [p.saves, '선방 ', ''], [p.keyPasses, '키패스 ', ''], [p.tackles, '태클 ', ''], [p.interceptions, '가로채기 ', ''], [p.onTarget, '유효 슈팅 ', '']];
    return L.filter(function (x) { return x[0] > 0; }).slice(0, 3);
  }

  // ---- what is worn ----
  function wornOf(text) { var w = { one: {} }; String(text || '').split(/\s+/).forEach(function (x) { var m = /^(win|cup|mom|save|one)-([a-z]{2,10})$/.exec(x); if (m) { if (m[1] === 'one') w.one[m[2]] = 1; else w[m[1]] = m[2]; } }); return w; }

  // ---- every read of the live data ----
  function tick(d, worn, X, quiet) {
    if (!d || !d.club) return;
    var who = (d.career || '') + '|' + d.club, w = wornOf(worn), m = d.liveMatch && d.liveMatch.match;
    if (!S || S.who !== who) S = { who: who, first: true, trophies: null };
    if (m && (m.home !== d.club && m.away !== d.club)) m = null;
    wornTick(w, m && m.live);
    saveTick(d, w, m, X);
    if (m) {
      var id = [day(m.date), m.home, m.away, m.gcRun || ''].join('|'), day0 = day(m.date || d.gameDate);
      if (m.live && !m.done && (!S.game || S.game.id !== id)) {
        var opp = X.clean(m.home === d.club ? m.away : m.home), next = (d.nextRaw || d.next || []).filter(function (g) { return g && X.clean(g.opp || '') === opp; });
        var fx = next.filter(function (g) { return day(g.date) === day0; })[0] || null, me = (d.table || []).filter(function (r) { return r.mine; })[0];
        S.game = { id: id, day: day0, squad: tally(d, X), opp: opp, fx: fx, played: me ? +me.played || 0 : null, place: me && me.pos || 0,
          later: !!fx && next.some(function (g) { return g.leg2 && g.comp === fx.comp && day(g.date) > day0; }) };
      }
      if (S.game && S.game.id === id) {
        var q = S.game; q.m = m;
        if (!q.over) { try { liveTick(d, w, m, q, X); } catch (e) { } }
        if (!q.over) {
          var lg = q.fx ? !!q.fx.league : false;
          if (over(m, lg, X.minute(m), !lg && settledCup(cupNow(d, m, q, X)))) { q.over = Date.now(); setTimeout(function () { settle(q, X); }, SETTLE + 50); }   // one more read: a goal chalked off at the whistle
        }
      }
    }
    var s = S.game;
    if (s && !s.over && m && m.done) settle(s, X);   // ended from FM's menu before 85': waits for FM's own result
    else if (s && !s.told && !m && s.m) { s.gone = s.gone || Date.now(); if (Date.now() - s.gone > 3000) { s.told = true; why(X, 'the match was left before it was over'); } }   // left (one lost read is not leaving): no scene follows him to another screen
    else if (s && s.over && !s.told) settle(s, X);
    if (s && m) s.gone = 0;
    if (!(s && s.m && !s.told && (m && m.live || s.over))) laterTitle(d, w, X, quiet || S.first);
    S.first = false;
  }

  function cupNow(d, m, q, X) {
    var h = num(m._rawHs != null ? m._rawHs : m.hs), a = num(m._rawAs != null ? m._rawAs : m['as']), mine = m.home === d.club, L = leg(q.fx, stage(q, m, null), q.later), sum = L === 1 ? null : X.agg(d, m);
    return { us: mine ? h : a, them: mine ? a : h, leg: sum ? 2 : L, agg: sum };
  }

  // moment-why-v1: one line in the log for a match that ends without a scene.
  function why(X, t) { if (X.tell) X.tell('no moment scene: ' + t); }
  function line0(s) { var m = s.m || {}; return m.home + ' ' + m.hs + '-' + m['as'] + ' ' + m.away + (m.period ? ', ' + m.period : ''); }
  function settle(s, X) {
    var d = X.data(); if (!d || !S || S.game !== s || s.told) return;
    var w = wornOf(X.worn()), m = s.m, mine = m.home === d.club, now = Date.now();
    var g = (d.recent || []).filter(function (r) { return r && day(r.date) === s.day && r.gf != null && r.ga != null && (!r.opp || X.clean(r.opp) === s.opp); })[0] || null;
    if (!s.over && !g) return;
    s.over = s.over || now;
    if (now - s.over < SETTLE) return;
    if (now - s.over > LATE) { s.told = true; why(X, 'the result was not certain in time (' + line0(s) + ')'); return; }
    var hs = num(m._rawHs != null ? m._rawHs : m.hs), as = num(m._rawAs != null ? m._rawAs : m['as']), us = g ? +g.gf : mine ? hs : as, them = g ? +g.ga : mine ? as : hs;
    var league = g ? !!g.league : !!(s.fx && s.fx.league), st = stage(s, m, g), pens = X.pens(d, m), tie = g ? X.tie(d, g) : null, L = league ? 0 : leg(s.fx, st, s.later);
    if (g && (g.penWin || g.penLoss)) pens = { w: g.penWin ? 'W' : 'L', u: pens && pens.u, t: pens && pens.t };
    else if (!league && !pens && us === them && !!m.homeWon !== !!m.awayWon) pens = { w: !!m.homeWon === mine ? 'W' : 'L' };
    if (tie) L = 2;
    var v = verdict({ us: us, them: them, league: league, leg: L, agg: tie || (L === 2 ? X.agg(d, m) : null), pens: pens, extra: /extra|연장/i.test(String(m.period || '')) || (X.minute(m) || 0) > 100, drawn: !!g && L !== 2 && now - s.over > 8000 });
    if (!v) return;
    var kind = '', comp = g && g.comp || m.comp || s.fx && s.fx.comp || '';
    if (league) {
      var me = (d.table || []).filter(function (r) { return r.mine; })[0], inc = !!me && s.played != null && (+me.played || 0) > s.played, sim = X.sane(d, inc ? 0 : 1) ? X.sim(d) || [] : [];
      kind = clinch(sim, X.cut(d), s.opp, us, them, inc);
      if (kind && has(d, kind)) kind = '';
      // It may be settled today by the other results: the win waits for them a little, so the day has one scene, not two.
      if (!kind && w.cup && now - s.over < RIVALS) { var may = clinch(sim, X.cut(d), s.opp, us, them, inc, !inc); if (may && !has(d, may)) return; }
    } else if (v.win && (isFinal(st) || X.final && X.final(d, m)) && L !== 1) {
      var lad = (d.table || []).filter(function (r) { return r.mine; })[0];
      kind = /play-?\s?off|플레이오프/i.test(comp + ' ' + st) && lad && lad.zone === 'playoff' && X.zoneName('playoff') ? 'playoff' : /play-?\s?off|플레이오프/i.test(comp + ' ' + st) ? '' : 'cup';
    }
    // The MOM stands beside the win when he is ours. FM may name him a moment after the whistle: two seconds, then the win goes alone.
    var best = (v.win || kind && w.cup) && w.mom ? momBody(d, w, X, s) : null;
    if (best === undefined && now - s.over < NAMED) { setTimeout(function () { settle(s, X); }, 250); return; }
    s.told = true;
    if (once('m|' + S.who + '|' + s.id)) return;
    s.pair = best || null;
    try { boards(d, m, s, { us: us, them: them, mine: mine, league: league, v: v, kind: kind, comp: comp, inc: inc, pens: pens && pens.w || '' }, X); } catch (e) { }
    var H = { club: d.color, num: { h: mine ? us : them, a: mine ? them : us }, text: { home: m.home, away: m.away, club: d.club, win: d.club + (v.thru ? ' 진출' : ' 승리'), comp: comp, sub: v.sub || '' }, on: (v.thru ? ['thru'] : []).concat(theDay(w.win) ? ['day'] : []) };
    var line = us == null || them == null ? '' : m.home + ' ' + H.num.h + ' : ' + H.num.a + ' ' + m.away; H.text.score = line; if (w.win === 'docuw') { var ep = episode(d, s); if (ep) H.text.epw = (d.season ? d.season + ', ' : '') + ep + ' 끝'; }
    var turns = [], next = function () { var f = turns.shift(); if (f) f(); else why(X, (v.win ? 'won' : 'not won') + ', worn: ' + X.worn()); };   // a scene switched off in FM is refused: the next one has its turn
    if (kind && w.cup) turns.push(function () { title(d, w, X, kind, comp, line, next); hero(d, w, X, kind, comp, s, us, them, s.pair); if (w.mom && !s.pair) mom(d, w, X, s, 0); });
    else if (kind) mark(d, kind, comp);   // the scene is not worn: do not bring it up later as news
    turns.push(function () { if (!moment(d, w, X, s, v, kind, { us: us, them: them, league: league, st: st, sim: sim, inc: inc, comp: comp, leg: L }, next)) next(); });   // a special win goes before the plain one, never with it
    if (v.win && w.win) turns.push(function () { var pics = extras(d, w.win, m, X, H, mine, league && s) || { h: X.logo(d, m, 'home'), a: X.logo(d, m, 'away'), u: X.crest(d) }; play('w|' + s.id, w.win, 0, H, pics, true, next, s.pair); });
    if (w.mom) turns.push(function () { mom(d, w, X, s, 0); });
    next();
  }

  // The numbers of the match for 데이터 분석실, our goals as stations for 노선도. Only what the page really has.
  function extras(d, id, m, X, H, mine, s) {
    if (/^(isle|nova)w$/.test(id) || COMPW.test(id)) return cast(d, id, m, X, H, mine, s);
    if (id === 'dlabw') [['기대 득점', 'ExpectedGoals', 2], ['슈팅', 'TotalShots', 0], ['유효 슈팅', 'ShotsOnTarget', 0], ['점유율', 'TotalPossession', 0]].forEach(function (r, i) {
      var h = X.stat(m, true, r[1]), a = X.stat(m, false, r[1]); if (h == null || a == null || !(h + a > 0)) return;
      if (r[1] === 'TotalPossession') { h = Math.round(h / (h + a) * 100); a = 100 - h; }
      var t = function (x) { return (+x).toFixed(r[2]) + (r[1] === 'TotalPossession' ? '%' : ''); }; H.text['x' + i] = r[0]; H.text['x' + i + 'h'] = t(h); H.text['x' + i + 'a'] = t(a);
    });
    if (id === 'metrow') (X.ev && X.ev(m) || []).filter(function (e) { return e && (e.k === 'goal' || e.k === 'og') && !!e.home === mine && e.t != null; }).sort(function (a, b) { return a.t - b.t; }).slice(-3).forEach(function (e, i) {
      H.text['g' + i] = e.og || e.k === 'og' || !e.who ? '골' : X.clean(e.who).split(' ').pop(); H.text['g' + i + 'm'] = (e.tx || e.t) + '′';
    });
  }
  // The broadcast sets tell a win from our side: who scored for whom, the numbers, our best man.
  function cast(d, id, m, X, H, mine, s) {
    var t = H.text, us = mine ? H.num.h : H.num.a, them = mine ? H.num.a : H.num.h, pics = sides(d, m, X), our = [], their = [];
    H.num = { u: us, o: them }; t.us = d.club; t.op = mine ? m.away : m.home; if (t.comp) pics.l = '/img/complogo/' + encodeURIComponent(t.comp);
    (X.ev && X.ev(m) || []).filter(function (e) { return e && (e.k === 'goal' || e.k === 'og') && e.t != null; }).sort(function (a, b) { return a.t - b.t; }).forEach(function (e) {
      var own = e.og || e.k === 'og', side = !!e.home === mine ? our : their, who = own ? '자책골' : e.who ? X.clean(e.who).split(' ').pop() : '골', min = (e.tx || e.t) + '′', was = !own && side.filter(function (r) { return r.who === who; })[0];
      if (was) was.min += ', ' + min; else side.push({ who: who, min: min });
    });
    var say = function (r) { return r.who + ' ' + r.min; };
    our.slice(0, 3).forEach(function (r, i) { t['g' + i] = say(r); }); their.slice(0, 3).forEach(function (r, i) { t['o' + i] = say(r); });
    if (id === 'novaw' || COMPW.test(id)) { [['기대 득점', 'ExpectedGoals', 2], ['슈팅', 'TotalShots', 0], ['점유율', 'TotalPossession', 0]].forEach(function (r) {
      var h = X.stat(m, mine, r[1]), a = X.stat(m, !mine, r[1]), i; if (h == null || a == null || !(h + a > 0)) return;
      if (r[1] === 'TotalPossession') { h = Math.round(h / (h + a) * 100); a = 100 - h; }
      var f = function (x) { return (+x).toFixed(r[2]) + (r[1] === 'TotalPossession' ? '%' : ''); }; for (i = 0; t['x' + i];) i++; t['x' + i] = r[0]; t['x' + i + 'h'] = f(h); t['x' + i + 'a'] = f(a);
    }); return pics; }
    var men = ((mine ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && +p.rating > 0; }).sort(function (a, b) { return b.rating - a.rating; }), who = X.clean(m.potm || ''), best = men.filter(function (p) { return X.clean(p.name) === who; })[0];
    if (best) {   // FM's own man of the match and only when he is ours
      t.mom = who.split(' ').pop(); t.rate = (+best.rating).toFixed(1);   // mom-rate-v1
    }
    return pics;
  }
  // What else this match was. True when a scene of it plays; then the ordinary win stays away.
  function moment(d, w, X, s, v, kind, o, refused) {
    var one = w.one, m = s.m, me = (d.table || []).filter(function (r) { return r.mine; })[0] || {}, rows = d.table || [], text = { us: d.club, op: s.opp, comp: o.comp }, nums = { u: o.us, o: o.them }, pics = sides(d, m, X), score = d.club + ' ' + o.us + ' : ' + o.them + ' ' + s.opp;
    if (o.league && !kind) {
      var down = drops(rows), n = rows.length, stayKey = 'stay|' + S.who + '|' + (d.season || '');
      if (one.stay && down && s.place > n / 2 && s.played >= n * .7) {   // a side that was never in trouble has nothing to celebrate
        var low = lowest(o.sim, s.opp, o.us, o.them, o.inc);
        if (low && low <= n - down && !once(stayKey)) { play('s|' + s.id, 'stay', 0, { club: d.color, num: nums, text: Object.assign(text, { tag: '잔류 확정', line2: (d.division || '리그') + ' 잔류 확정', score: score }) }, pics, false, refused); return true; }
      }
      if (one.top && v.win && s.place > 1 && s.played >= 6 && X.place(d, m, m.home === d.club, o.us, o.them) === 1) {
        play('s|' + s.id, 'top', 0, { club: d.color, num: nums, text: Object.assign(text, { tag: '1위 등극', line2: (d.division || '리그') + ' 1위 등극', score: score }) }, pics, false, refused); return true;
      }
    }
    if (!v.win) return false;
    var opp = rows.filter(function (r) { return !r.mine && r.team && X.clean(r.team) === s.opp; })[0] || {}, knock = !o.league && !kind && o.leg !== 1 && !!o.st && !groupStage(o.st) && /라운드|\d+\s*강|준결승|준준|round|quarter|semi|last \d|1\s*\/|play-?\s?off|플레이오프/i.test(o.st);
    var run = X.wins ? X.wins(d, s.day) : null, f = { us: o.us, them: o.them, sub: v.sub, thru: v.thru, knock: knock, low: s.low, derby: X.derby && X.derby(d, s.opp), place: s.place, oppPlace: o.league ? +opp.pos || 0 : 0, played: s.played || 0,
      wins: o.league && run && run.league != null ? run.league + (o.inc ? 0 : 1) : 0, run: run ? run.row + 1 : 0 };
    var id = special(f, one); if (!id) return false;
    var on = [], more = { pens: ['승부차기 승리', v.sub.replace(/^승부차기\s*/, '')], round: ['다음 라운드 진출', o.comp + (v.sub ? ' · ' + v.sub : '')], turn: ['역전승', s.low ? s.low[0] + ' : ' + s.low[1] + '에서 ' + o.us + ' : ' + o.them + '로' : ''], derby: ['더비 승리', ''],
      giant: ['상위 팀 격파', opp.pos + '위를 ' + o.us + ' : ' + o.them + '로 이겼어요'], hundred: ['감독 통산 ' + f.wins + '승', ''], big: ['대승', ''], streak: [f.run + '연승', ''], clean: ['무실점 승리', ''] }[id];
    text.tag = more[0]; text.score = score; text.sub = more[1] || o.comp; if (more[1]) text.note = more[1];
    if (id === 'giant') text.oprank = opp.pos + '위';
    if (id === 'hundred') { nums.n = f.wins; text.name = '리그 경기 기준'; }
    if (id === 'streak') { nums.n = f.run; for (var i = 1; i <= Math.min(10, f.run); i++) on.push('k' + i); }
    if (id === 'clean') { var gk = keepers(m.home === d.club ? m.hMen : m.aMen, d.squad, [], X.clean)[0]; if (gk) text.name = gk; }
    play('x|' + s.id, id, 0, { club: d.color, num: nums, text: text, on: on }, pics, true, refused, s.pair);
    return true;
  }

  // ---- while the ball is in play: kick-off, red card, late goal, a substitute's goal, our place in the league ----
  // Goals and cards come from the app's own list, which never runs ahead of FM's screen. FM shows its goal first; a scene waits for that.
  function liveTick(d, w, m, q, X) {
    if (!m.live || m.done) return;
    var mine = m.home === d.club, us = num(mine ? m.hs : m['as']), them = num(mine ? m['as'] : m.hs), min = X.minute(m), now = Date.now(), one = w.one;
    if (us != null && them != null && us < them && (!q.low || them - us > q.low[1] - q.low[0] || them > q.low[1] && them - us === q.low[1] - q.low[0])) q.low = [us, them];
    if (/full|penalt|shoot|승부|종료/i.test(String(m.period || ''))) return;
    var ev = (X.ev && X.ev(m) || []).filter(Boolean), at = function (e) { return (+e.t || 0) + ((/\+\s*(\d+)/.exec(e.tx || '') || [])[1] / 100 || 0); };
    var goals = ev.filter(function (e) { return e.k === 'goal' || e.k === 'og'; }).sort(function (a, b) { return at(a) - at(b); }), ours = goals.filter(function (e) { return !!e.home === mine; });
    var reds = ev.filter(function (e) { return e.k === 'red'; }), key = function (e) { return (e.home ? 'h' : 'a') + '|' + X.clean(e.who || ''); };
    if (!q.live) {   // what had already happened when we looked first is no news
      q.live = { at: now, goals: ours.length, reds: {}, place: 0, shown: 0, sum: us + '-' + them }; reds.forEach(function (e) { q.live.reds[key(e)] = 1; });
      if (one.kick && us === 0 && them === 0 && min != null && min <= 2 && !once('k|' + S.who + '|' + q.id))
        live('k', 'kick', q, d, {}, { us: d.club, op: q.opp, tag: '킥오프', line: d.club + ' : ' + q.opp }, sides(d, m, X));
      return;
    }
    var L = q.live;
    reds.forEach(function (e) {
      if (L.reds[key(e)]) return; L.reds[key(e)] = 1;
      if (!one.red || !e.who) return;
      var theirs = !!e.home !== mine, name = X.clean(e.who);
      live('r', 'red', q, d, {}, { min: (e.tx || e.t || min) + '′', name: name, note: (theirs ? q.opp : d.club) + ' · ' + (11 - reds.filter(function (x) { return !!x.home === !!e.home; }).length) + '명', tag: '퇴장', line: name }, sides(d, m, X), theirs ? ['them'] : [], reds.length);
    });
    if (ours.length < L.goals) L.goals = ours.length;   // struck out
    if (ours.length > L.goals) {
      var g = ours[ours.length - 1];
      if (g.who || now - (L.wait = L.wait || now) > 6000) {   // the scorer's name may come a read later
        L.goals = ours.length; L.wait = 0;
        var own = g.og || g.k === 'og', who = own ? '' : X.clean(g.who || ''), p = who && ((mine ? m.hMen : m.aMen) || []).filter(function (x) { return x && X.clean(x.name) === who; })[0], t = at(g) >= 88 ? g.tx || g.t : 0;
        if (one.late && t && us != null && (us === them || us === them + 1)) live('l', 'late', q, d, {}, { min: t + '′', name: who, tag: '극장골', line: who || us + ' : ' + them, note: t + '′' }, {}, [], ours.length);
        else if (one.sub && p && X.cameOn(p)) { var sq = (d.squad || []).filter(function (x) { return x && X.clean(x.name) === who; })[0] || {}, no = num(p.no != null ? p.no : sq.number); live('l', 'sub', q, d, { n: no }, { name: who, tag: '교체 골', line: who, note: g.t ? (g.tx || g.t) + '′' : '' }, {}, [], ours.length); }
      }
    }
    if (one.rank && q.fx && q.fx.league && q.played >= 5 && us != null && them != null && min >= 5) {
      var pl = X.place(d, m, mine, us, them); if (!pl) return;
      if (!L.place) { L.place = pl; return; }
      if (pl === L.place) { L.next = 0; return; }
      if (L.next !== pl) { L.next = pl; L.nextAt = now; return; }
      if (now - L.nextAt < 8000 || now - (L.shownAt || 0) < 90000 || L.shown >= 4) return;   // it has to hold for a while
      var was = L.place; L.place = pl; L.next = 0; L.shownAt = now; L.shown++;
      // rank-cast-v1 (jacob 12-26 "리그 로고나 그런것도나오고 팀로고 그런것도나오게"): the league's name, logo and look, and our crest
      var lg = q.fx.comp || m.comp || d.division || '', look = X.league ? X.league(d, lg) : '';
      live('l', 'rank', q, d, { o: was, n: pl, d: Math.abs(pl - was) }, { tag: '순위 변동', line: was + '위 → ' + pl + '위', note: '이대로 끝나면', comp: lg, from: was + '위에서' }, { u: sides(d, m, X).u, l: lg ? '/img/complogo/' + encodeURIComponent(lg) : '' },
        [pl > was && 'down', pl > 9 && 'two', was > 9 && 'otwo', look].filter(Boolean), 'r' + L.shown);
    }
  }
  function sides(d, m, X) { var mine = m.home === d.club; return { u: X.crest(d) || X.logo(d, m, mine ? 'home' : 'away'), o: X.logo(d, m, mine ? 'away' : 'home') }; }
  function live(k, id, q, d, nums, text, pics, on, n) { play(k + '|' + q.id + '|' + id + '|' + (n || 0), id, 3, { club: d.color, num: nums, text: text, on: on || [] }, pics, true); }

  // MOM: FM's own man of the match, when he is one of ours. FM may write him down a moment after the whistle.
  function mom(d, w, X, s, tries) {
    if (s.cup) return;   // a cup came in while FM was still choosing him
    var b = momBody(d, w, X, s);
    if (b === undefined) { if (tries < 5) setTimeout(function () { if (S && S.game === s) mom(X.data() || d, w, X, s, tries + 1); }, 1500); return; }
    if (b) play(b.key, b.id, 2, b.body, b.pics, true);
  }
  // docu-ep-v1: 구단 다큐 calls every official match of the season an episode, counted as its theme does (mod-claude-docu.js done()): the ones before today plus this one.
  function episode(d, s) {
    var FR = /친선|friendly/i, day0 = s ? s.day : '', seen = {}, cup = 0, me = (d.table || []).filter(function (r) { return r.mine; })[0]; if (s && FR.test(s.m && s.m.comp || s.fx && s.fx.comp || '')) return '';
    var F = (Array.isArray(d.fixtures) ? d.fixtures : []).filter(function (g) { return g && g.gf != null && g.ga != null && !FR.test(g.c || '') && day(g.date) !== day0; }).length;
    var add = function (g, c) { var k = day(g && g.date); if (k && k !== day0 && g.gf != null && !seen[k] && !FR.test(c || '')) { seen[k] = 1; cup++; } };
    (d.cupRuns || []).forEach(function (r) { (r && r.games || []).forEach(function (g) { if (g) add(g, g.comp); }); }); (d.recent || []).forEach(function (g) { if (g && g.league === false) add(g, g.comp); });
    var n = Math.max(F, (s && s.played != null ? s.played : +(me && me.played) || 0) + cup) + (s ? 1 : 0); return n > 0 ? n + '화' : '';
  }
  // undefined = FM has not named him yet, null = he is not ours.
  function momBody(d, w, X, s) {
    var m = s.m, men = (m.home === d.club ? m.hMen : m.aMen) || [], who = X.clean(m.potm || ''), p = who && men.filter(function (q) { return q && X.clean(q.name) === who; })[0];
    if (!who) return undefined;
    var rate = p && (+p.rating > 0 ? p.rating : m.potmRating); if (!p || !rate) return null;   // mom-rate-v1 (jacob 12-26: 8.5 on the poster, 8.4 in FM's list and on our board): his own line first, as everywhere else
    var words = who.split(' '), last = words.pop(), st = manStats(p), t = { name: who, first: words.join(' '), last: last, shirt: last.toUpperCase(), rate: (+rate).toFixed(1), stats: st.join(' · ') };
    st.forEach(function (x, i) { t['s' + i] = x; });
    if (w.mom === 'docum') { var ep = episode(d, s); if (ep) t.epm = ep + ' 주연'; }
    var own = COMPM.test(w.mom), cup = own ? m.comp || s.fx && s.fx.comp || '' : '';
    if (own) { manList(p).forEach(function (x, i) { t['v' + i] = String(x[0]); t['k' + i] = (x[1] || x[2]).trim(); }); if (cup) t.comp = cup; }
    var sq = (d.squad || []).filter(function (q) { return q && X.clean(q.name) === who; })[0] || {}, no = num(p.no != null ? p.no : sq.number);
    return { key: 'p|' + s.id, id: w.mom, body: { club: d.color, num: no == null ? {} : { no: no }, text: t }, pics: { p: sq.id != null ? '/img/face/' + sq.id : '', u: X.crest(d), l: cup ? '/img/complogo/' + encodeURIComponent(cup) : '' } };
  }

  // ---- the dressing-room wall (moment-boards-v1) ----
  // jacob 12-26 "빈자리들에 들어갈거 더 있을거같은데", picked 말 걸어 볼 선수, 다음 경기 한 줄, 신문 1면 and 순위 + 오늘 나온 기록: small boards that hang beside FM's
  // team talk, win or not. Sent once when the match is settled; where they fit is decided in FM (ReportPanel.InFmMomentBoards.cs). Only what
  // the page really read: a line without its numbers is left out, and so is a board without lines.
  function tally(d, X) { var T = {}; (d.squad || []).forEach(function (p) { if (p && p.name) T[X.clean(p.name)] = { g: +p.goals || 0, a: +p.assists || 0, n: +p.apps || 0 }; }); return T; }
  function jos(w, a, b) { var c = String(w || '').charCodeAt(String(w || '').length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 ? a : b : /[aeiouy]$/i.test(w) ? b : a); }
  function talkMen(men, clean) {
    var L = (men || []).filter(function (p) { return p && p.name; }), last = function (p) { return clean(p.name).split(' ').pop(); }, used = [], out = [], R = L.filter(function (p) { return +p.rating >= 3 && +p.rating <= 10; }).sort(function (a, b) { return b.rating - a.rating; });
    var put = function (k, p, why, fig) { if (!p || used.indexOf(p) >= 0) return false; used.push(p); out.push([k, last(p), why, fig]); return true; };
    var top = R[0]; if (top && +top.rating >= 7) put('칭찬', top, manStats(top).slice(0, 2).join(' · ') || '오늘 팀 최고 평점', (+top.rating).toFixed(1));
    // Encouragement: he tried and it did not come off; else the lowest mark, when it was a poor one.
    var tried = R.filter(function (p) { return !(p.goals > 0) && +p.shots >= 3 && +p.rating < 7 && !p.red; }).sort(function (a, b) { return b.shots - a.shots; })[0], low = R.filter(function (p) { return !p.red; }).pop();
    if (tried && tried !== top) put('격려', tried, '슈팅 ' + tried.shots + '개, 골 없음', (+tried.rating).toFixed(1));
    else if (low && low !== top && +low.rating < 6.5) put('격려', low, '오늘 팀 최저 평점', (+low.rating).toFixed(1));
    var red = L.filter(function (p) { return p.red; })[0];
    if (red) put('걱정', red, '퇴장당했어요', '');
    else { var T = tired(L).filter(function (p) { return used.indexOf(p) < 0; })[0]; if (T) put('걱정', T, +T.cond < 60 ? '많이 지쳤어요' : '지쳤어요', Math.round(T.cond) + '%'); }
    return out;
  }
  // Who is worn out, the most tired first. Those who went off early have rested by now.
  function tired(men) { return (men || []).filter(function (p) { return p && p.name && +p.cond > 0 && +p.cond < 70 && !p.gone && p.off == null; }).sort(function (a, b) { return a.cond - b.cond; }); }
  // o: {men, was: counts before the match, log: earlier matches oldest first, us, them, home, lose}
  function records(o, clean) {
    var out = [], put = function (w, n, t) { out.push([w, String(n), t]); }, was = o.was || {};
    (o.men || []).forEach(function (p) {
      var b = p && p.name && was[clean(p.name)]; if (!b) return;
      var n = clean(p.name).split(' ').pop(), g = +p.goals || 0, a = +p.assists || 0;
      if (g >= 3) put(9, g, n + ' 한 경기 ' + g + '골');
      if (g > 0) { var all = b.g + g, step = [50, 40, 30, 25, 20, 15, 10, 5].filter(function (x) { return b.g < x && all >= x; })[0]; if (step) put(4 + step / 10, all, n + ' 시즌 ' + all + '호 골'); else if (!b.g && b.n >= 5) put(3, 1, n + ' 시즌 첫 골'); }
      if (a > 0) { var as = b.a + a, st = [30, 20, 15, 10, 5].filter(function (x) { return b.a < x && as >= x; })[0]; if (st) put(3.5 + st / 10, as, n + ' 시즌 ' + as + '호 도움'); }
    });
    var run = function (now, f) { if (!now) return 0; var L = o.log || [], n = 1; for (var i = L.length - 1; i >= 0 && f(L[i]); i--) n++; return n; }, sc = function (g) { return g.gf != null && g.ga != null; };
    var w = run(o.us > o.them && !o.lose, function (g) { return g.res === 'W'; }), u = run(!o.lose && o.us >= o.them, function (g) { return g.res === 'W' || g.res === 'D'; }), c = run(o.them === 0, function (g) { return sc(g) && +g.ga === 0; }), s = run(o.us > 0, function (g) { return sc(g) && +g.gf > 0; });
    if (w >= 3) put(5 + w / 4, w, '연승'); if (u >= 5 && u > w) put(4 + u / 6, u, '경기 연속 무패'); if (c >= 2) put(4 + c, c, '경기 연속 무실점'); if (s >= 8) put(3 + s / 8, s, '경기 연속 득점');
    return out.sort(function (a, b) { return b[0] - a[0]; }).slice(0, 2).map(function (x) { return [x[1], x[2]]; });
  }
  // The front page: two short lines and what happened. o: {club, opp, us, them, goals:[{who, at, tx, ours, own}] in order, low, pen:'W'|'L', out, thru}
  function front(o, clean) {
    var c = o.club, p = o.opp, sc = o.us + ' 대 ' + o.them, say = function (a, b) { return a + ' 대 ' + b + (/[036]$/.test(b) ? '으로' : '로'); }, ro = say(o.us, o.them), G = (o.goals || []).filter(function (g) { return g.ours; }), full = (o.goals || []).length === o.us + o.them, nm = function (g) { return g && g.who && !g.own ? clean(g.who).split(' ').pop() : ''; };
    if (o.won) {   // the day of a title or a promotion: that is the news, whatever the score
      var what = o.up ? '승격' : '우승';
      return [c, o.won + ' ' + what, o.pen === 'W' ? jos(p, '을', '를') + ' 승부차기 끝에 꺾고 ' + jos(what, '을', '를') + ' 확정했다' : o.us > o.them ? jos(p, '을', '를') + ' ' + ro + ' 꺾고 ' + jos(what, '을', '를') + ' 확정했다' : p + (o.us === o.them ? '전 무승부로 ' : '전에서 졌지만 ') + jos(what, '을', '를') + ' 확정했다'];
    }
    if (o.pen === 'W') return [c, '승부차기 끝에 웃었다', ro + ' 비긴 뒤 승부차기에서 ' + jos(p, '을', '를') + ' 이겼다'];
    if (o.pen === 'L') return [c, '승부차기에서 울었다', ro + ' 비긴 뒤 승부차기에서 ' + p + '에 졌다'];
    if (o.us > o.them) {
      var key = full ? G[o.them] : null, w = nm(key), at = key && (key.tx || key.at), by = {}, best = ''; G.forEach(function (g) { var n = nm(g); if (n) { by[n] = (by[n] || 0) + 1; if (by[n] >= 3) best = n; } });   // the goal that put us out of reach
      var end = jos(p, '을', '를') + ' ' + ro + ' 꺾었다';
      if (best) return [best, by[best] + '골 폭발', jos(c, '이', '가') + ' ' + end];
      if (o.low) return [c, '뒤집고 웃었다', say(o.low[0], o.low[1]) + ' 끌려가다 ' + end];
      if (o.us - o.them >= 3) return [c, '골 잔치', end];
      if (w && key.at >= 85) return [w + ' 극장골', c + ' 웃었다', at + '분 결승골로 ' + end];
      if (w && o.us === 1) return [w + ' 한 방', c + ' 웃었다', at + '분 결승골을 끝까지 지켜 ' + end];
      if (w) return [w + ' 결승골', c + ' 웃었다', at + '분 결승골로 ' + end];
      return [c, p + '전 승리', end];
    }
    if (o.us === o.them) return o.us ? [c, p + '전 ' + sc, jos(p, '과', '와') + ' ' + ro + ' 비겼다'] : [c, '끝내 안 열린 골문', jos(p, '과', '와') + ' 0 대 0으로 비겼다'];
    if (o.them - o.us >= 3) return [c, '무너졌다', p + '에 ' + ro + ' 크게 졌다'];
    return [c, '고개 숙였다', p + '에 ' + ro + ' 졌다'];
  }
  function boards(d, m, s, o, X) {
    var men = ((o.mine ? m.hMen : m.aMen) || []), B = {}, opp = o.mine ? m.away : m.home, short = function (t) { return X.short ? X.short(d, t) : t; };
    var log = X.log ? X.log(d, s.day) : [], pen = !o.league && o.pens, rise = o.kind === 'up' || o.kind === 'playoff', won = !o.kind ? '' : rise ? upper(d.division) || '상위 리그' : o.kind === 'cup' ? o.comp : d.division || '리그';
    B.talk = talkMen(men, X.clean);
    B.recs = records({ men: men, was: s.squad, log: log, us: o.us, them: o.them, lose: pen === 'L' }, X.clean);
    var T = X.table && o.league ? X.table(d, m, o.mine, o.us, o.them, !o.inc) : null;   // a cup night has no league table (jacob 12-26 "챔스인데 지금순위나오는거이상함")
    if (T && T.rows.length) { var me = T.rows.map(function (r) { return !!r.mine; }).indexOf(true), n = B.recs.length ? 3 : 5, from = Math.max(0, Math.min(me - (n >> 1), T.rows.length - n));
      if (me >= 0) B.rows = T.rows.slice(from, from + n).map(function (r, i) { return [String(from + i + 1), short(r.team), r.points + '점', r.mine ? T.was && T.was !== me + 1 ? (T.was > me + 1 ? '▲ ' : '▼ ') + Math.abs(T.was - me - 1) : '-' : '']; }); }
    var ev = (X.ev && X.ev(m) || []).filter(function (e) { return e && (e.k === 'goal' || e.k === 'og') && e.t != null; }).sort(function (a, b) { return a.t - b.t; }).map(function (e) { return { who: e.who, at: +e.t, tx: e.tx, own: !!e.og || e.k === 'og', ours: !!e.home === o.mine }; });
    if (won && B.rows) B.note = rise ? '승격 확정' : '우승 확정';
    B.paper = front({ club: short(d.club), opp: short(opp), us: o.us, them: o.them, goals: ev, low: s.low, pen: pen, won: won, up: rise }, X.clean);
    var from0 = Date.parse(s.day), nx = (d.nextRaw || d.next || []).filter(function (g) { return g && g.opp && day(g.date) > s.day; }).sort(function (a, b) { return day(a.date) < day(b.date) ? -1 : 1; })[0];
    if (nx) {
      var days = Math.round((Date.parse(day(nx.date)) - from0) / 864e5), F = X.form ? X.form(d, nx.opp, s.day) : null, T2 = tired(men).slice(0, 2);
      B.next = [(days === 1 ? '내일' : days + '일 뒤') + ' · ' + short(nx.opp) + ' ' + (nx.home ? '홈' : '원정')];
      if (F && F.length >= 3) { var c = function (k) { return F.filter(function (x) { return x === k; }).length; }; B.next.push('상대 최근 리그 ' + F.length + '경기 ' + c('W') + '승 ' + c('D') + '무 ' + c('L') + '패'); }
      if (days <= 4 && T2.length) B.next.push('쉬게 해 줄 선수 ' + T2.map(function (p) { return X.clean(p.name).split(' ').pop() + ' ' + Math.round(p.cond) + '%'; }).join(' · '));
    }
    Object.keys(B).forEach(function (k) { if (!B[k] || !B[k].length) delete B[k]; });
    if (Object.keys(B).length) post({ wall: Object.assign({ key: 'b|' + s.id, club: d.color || '' }, B) });
  }

  // ---- titles and promotions ----
  function seenKey(d) { return 'yagobi.momentup.' + (d.career || d.club); }
  function tag(d, kind, comp) { return (d.season || '') + '|' + (kind === 'champion' || kind === 'up' ? kind : kind === 'playoff' ? 'up' : 'cup:' + norm(comp)); }
  function norm(x) { return String(x || '').replace(/\s+/g, '').toLowerCase(); }
  function load(k) { try { var v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v.slice(-60))); } catch (e) { } }
  function has(d, kind, comp) { return load(seenKey(d)).indexOf(tag(d, kind, comp)) >= 0; }
  function mark(d, kind, comp) { var L = load(seenKey(d)), add = kind === 'champion' ? [tag(d, 'champion'), tag(d, 'up')] : [tag(d, kind, comp)]; add.forEach(function (t) { if (L.indexOf(t) < 0) L.push(t); }); store(seenKey(d), L); }
  function once(k) { var L = load('yagobi.momentdone'); if (L.indexOf(k) >= 0) return true; L.push(k); store('yagobi.momentdone', L); return false; }

  // wall-title-v1 (jacob 12-26, the day the league was won: the wall had neither win nor MOM): the title scene plays in the ceremony, then this poster with the trophy
  // hangs in the dressing room in place of the plain win, our MOM beside it. FM draws it itself (ReportPanel.InFmMomentWall.cs, HeroPoster).
  function hero(d, w, X, kind, comp, s, us, them, pair) {
    if (us == null || them == null) return;
    var ep = epc(d, w, s);
    var up = kind === 'up' || kind === 'playoff', nm = kind === 'cup' ? comp : d.division || '리그', year = String(d.season || ''), pics = sides(d, s.m, X);
    var own = '/img/comp/' + encodeURIComponent(nm), drawn = '/img/trophy/' + encodeURIComponent(nm);
    (up || !COMPC.test(w.cup) ? Promise.resolve(null) : picture(own)).then(function (got) {   // his own picture of it, else ours
      if (!up) pics.t = got ? own : drawn;
      play('c|' + s.id, w.cup, 1, { club: d.color, on: up ? ['hero', 'up'] : ['hero'], num: { u: us, o: them }, text: { tag: up ? '승격' : '우승', comp: up && upper(nm) || nm, year: year, epc: ep } }, pics, true, null, pair);
    });
  }
  function epc(d, w, s) { var e = w.cup === 'docuc' ? episode(d, s) : ''; return e ? (d.season ? d.season + ', ' : '') + e : ''; }
  function title(d, w, X, kind, comp, score, refused) {
    mark(d, kind, comp);
    var up = kind === 'up' || kind === 'playoff', lg = d.division || '리그', nm = kind === 'cup' ? comp : lg, to = upper(lg), year = String(d.season || ''), t = { club: d.club, comp: nm, year: year, score: score || '', epc: epc(d, w, S && S.game && S.game.told && score ? S.game : null) };
    t.upper = up ? to || '상위 리그' : '';
    var what = up ? t.upper + ' 승격' : nm + ' 우승';
    t.line = d.club + ', ' + what; t.line2 = what + (year ? ' · ' + year : '');
    if (kind !== 'cup') (d.table || []).filter(function (r) { return r.team && !r.mine; }).sort(function (a, b) { return (b.points || 0) - (a.points || 0); }).slice(0, 5).forEach(function (r, i) { t['r' + i] = r.team; t['p' + i] = String(r.points == null ? '' : r.points); });
    play('t|' + S.who + '|' + tag(d, kind, comp), w.cup, 0, { club: d.color, on: up ? ['up'] : [], num: {}, text: t }, { u: X.crest(d), t: up ? '' : (COMPC.test(w.cup) ? '/img/comp/' : '/img/trophy/') + encodeURIComponent(nm), l: (/^(isle|nova)c$/.test(w.cup) || COMPC.test(w.cup)) && nm ? '/img/complogo/' + encodeURIComponent(nm) : '' }, false, refused);
  }
  // Settled on a day without our match, or a cup the final whistle did not name: once, and never for something older than this visit.
  function laterTitle(d, w, X, quiet) {
    if (S.game && S.game.m && !S.game.told && S.game.over) return;
    var z = X.sane(d, 0) ? X.zone(d) : ''; if (z !== 'champion' && z !== 'up') z = '';
    if (z && !has(d, z)) { if (quiet || !w.cup || d.seasonComplete && !S.game) mark(d, z); else title(d, w, X, z, ''); }
    var T = X.trophies(d); if (!T) return;
    if (!S.trophies) { S.trophies = {}; T.forEach(function (t) { S.trophies[t.key] = 1; }); return; }
    T.forEach(function (t) {
      if (S.trophies[t.key]) return; S.trophies[t.key] = 1;
      var lg = norm(t.name) === norm(d.division), same = load(seenKey(d)).some(function (k) { var c = /\|cup:(.+)$/.exec(k); return c && k.indexOf((d.season || '') + '|') === 0 && (norm(t.name).indexOf(c[1]) >= 0 || c[1].indexOf(norm(t.name)) >= 0); });
      if (quiet || !w.cup || lg || same) return;
      var o = S.game && S.game.m, now = d.liveMatch && d.liveMatch.match;   // only while its match is still on the screen; the score ties it to that match in FM
      if (!o || !now || !(now.live || now.done)) { mark(d, 'cup', t.name); return; }
      S.game.cup = true;
      title(d, w, X, 'cup', t.name, o.home + ' ' + num(o.hs) + ' : ' + num(o['as']) + ' ' + o.away);
      var ours = o.home === d.club; hero(d, w, X, 'cup', t.name, S.game, num(ours ? o.hs : o['as']), num(ours ? o['as'] : o.hs), S.game.pair);
    });
  }

  // ---- saves: only who and what; FM's commentary line decides when ----
  // arrange-more-v1: which scenes of the match are worn, for their frames in 배치 바꾸기. Once a minute, for FM may have been started again.
  function wornTick(w, live) {
    var k = [w.save && 'save', (w.one.kick || w.one.red) && 'live', w.one.rank && 'rank', w.cup && 'cup'].filter(Boolean).join(' ');
    if (k === told && (!live || !k || Date.now() - toldAt < 60000)) return;
    told = k; toldAt = Date.now(); post({ worn: k });
  }
  function saveTick(d, w, m, X) {
    var on = w.save && m && m.live && !m.done, ours = on && (m.home === d.club ? m.hMen : m.aMen), names = on ? keepers(ours, d.squad, m.home === d.club ? m.aMen : m.hMen, X.clean) : [];
    var k = names.length ? w.save + '|' + names.join('|') + '|' + (d.color || '') : '';
    if (k === (S.save || '') && (!k || Date.now() - S.saveAt < 60000)) return;
    var fresh = k !== (S.save || ''); S.save = k; S.saveAt = Date.now();
    post({ save: k ? { id: w.save, gk: names, club: d.color || '' } : null });
    if (!k || !fresh || !(/^(isle|nova)s$/.test(w.save) || COMPS.test(w.save))) return;   // the set whose save scene has room for his face
    var gk = names[names.length - 1], q = (d.squad || []).filter(function (x) { return x && X.clean(x.name) === gk; })[0], id = w.save, club = d.color || '';
    picture(q && q.id != null ? '/img/face/' + q.id : '').then(function (img) { if (img && S && S.save === k) post({ save: { id: id, gk: names, club: club, img: img } }); });
  }

  // ---- sending ----
  // rank-cast-v1: a crest stands on a league's pattern: a thin white rim keeps it apart.
  function rim(im) {
    var s = 256, r = 7, q = (s - 2 * r) / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height), w = (im.naturalWidth || im.width) * q, h = (im.naturalHeight || im.height) * q, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = Math.round(w + 2 * r); c.height = Math.round(h + 2 * r); x.imageSmoothingQuality = 'high';
    for (var i = 0; i < 24; i++) x.drawImage(im, r + Math.cos(i * Math.PI / 12) * r, r + Math.sin(i * Math.PI / 12) * r, w, h);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over'; x.drawImage(im, r, r, w, h); return c;
  }
  function picture(src, most, edge) {
    return new Promise(function (done) {
      if (!src) return done(null);
      var im = new Image(), t = setTimeout(function () { done(null); }, 2000);
      im.onload = function () {
        clearTimeout(t);
        try {
          var q = Math.min(1, (most || 256) / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.naturalWidth * q)); c.height = Math.max(1, Math.round(im.naturalHeight * q));
          var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); if (edge) c = rim(im);
          done(c.toDataURL('image/png').split(',')[1]);
        } catch (e) { done(null); }
      };
      im.onerror = function () { clearTimeout(t); done(null); };
      im.src = src;
    });
  }
  function play(key, id, order, body, pics, short, refused, pair) {
    var now = Date.now(), len = /^[wpxc]\|/.test(key) ? 0 : (short ? SHORT : LEN[id] || (COMPC.test(id) ? 6.4 : 5)) * 1000 + 500; if (len) busyTill = Math.max(busyTill, now + 1500) + len;   // wall-only-v1: a win and the MOM wait for FM's team talk, nothing waits for them
    Promise.all([packed(key, id, order, body, pics), pair && packed(pair.key, pair.id, 2, pair.body, pair.pics)]).then(function (p) {
      if (p[1]) p[0].with = p[1];   // both parts in one post: they start and end together
      post({ play: p[0] }, function () { busyTill -= len; if (refused) refused(); });   // switched off in FM: nothing to wait for
    });
  }
  function packed(key, id, order, body, pics) {
    var names = Object.keys(pics || {}).filter(function (k) { return pics[k]; });
    return Promise.all(names.map(function (k) { return picture(pics[k], k === 't' && COMPC.test(id) ? 512 : 0, id === 'rank' && k === 'u'); })).then(function (got) {
      var img = {}; names.forEach(function (k, i) { if (got[i]) img[k] = got[i]; });
      var num0 = {}, text = {}; Object.keys(body.num || {}).forEach(function (k) { if (body.num[k] != null) num0[k] = String(body.num[k]); });
      Object.keys(body.text || {}).forEach(function (k) { var v = String(body.text[k] == null ? '' : body.text[k]).replace(/[<>\u0000-\u001f]/g, '').trim(); if (v) text[k] = v.slice(0, 80); });
      return { key: key, id: id, order: order, club: body.club || '', on: body.on || [], num: num0, text: text, img: img };
    });
  }
  function send(o, refused) { try { fetch('/api/moment', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }).then(function (r) { return r.json(); }).then(function (j) { if (refused && j && j.ok === false) refused(); }).catch(function () { }); } catch (e) { } }

  Y.mods.moment = {
    tick: tick,
    // The result window comes after the scenes: how long it still has to wait, 20 s at most.
    wait: function () { return Math.max(0, Math.min(20000, busyTill - Date.now())); },
    picture: picture,   // laliga-cast-v1: a face or a crest as a small PNG
    off: function () { if (S && S.save) post({ save: null }); S = null; },
    _t: { over: over, settledCup: settledCup, leg: leg, isFinal: isFinal, verdict: verdict, clinch: clinch, keepers: keepers, lowest: lowest, drops: drops, special: special, worn: wornOf, upper: upper, stats: manStats, talk: talkMen, records: records, front: front, hook: function (f) { post = f || send; }, reset: function () { S = null; busyTill = 0; told = ''; } }
  };
})();
