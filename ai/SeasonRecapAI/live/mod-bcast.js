/* laliga-cast-v1 (jacob 12-26 "일곱 가지", "서로의 시너지가나게"): WHEN the broadcast graphics that need the page's figures come, and with what in them:
   흐름이 뒤집힌 순간 (flow), 실시간 순위 (tower), 득점 순위 (lead), 승점 비교 (race), 오늘의 맞대결 (duel), 승격 포인트 (point). The pictures are drawn inside FM
   (ReportPanel.InFmCast.cs), which also has the last word on the moment. What was shown is taken up by the 비서 (one line) and the fan chat (two).
   A figure that is not known = no graphic. No forecast and no win % anywhere. Loaded by app.js during our match only; writes nothing to a save. */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {}; Y.mods = Y.mods || {};
  var G = null, S = { on: null, n: null, at: 0, off: 0 }, line = Promise.resolve();
  function num(x) { if (x == null || x === '') return null; var n = parseInt(x, 10); return isNaN(n) ? null : n; }
  function last(n) { var w = String(n || '').trim().split(' '), t = w.pop(); return t.length > 1 ? t : n; }
  function cut(s, n) { s = String(s == null ? '' : s).replace(/[<>\u0000-\u001f]/g, '').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }
  function josa(w, a, b) { var c = String(w || '').charCodeAt(String(w || '').length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? a : b) : /[0-9]$/.test(w) ? (/[013678]$/.test(w) ? a : b) : /[lmnr]$/i.test(w) ? a : b); }
  function half(p) { return /half\s*-?\s*time|^HT$|하프타임/i.test(String(p || '')); }
  function full(m) { return !!m.done || /^\s*full\s*-?\s*time\s*$/i.test(String(m.period || '')); }

  // ---- pure rules (dev/checks/cases/cast_test.js) ----
  // Who had the better of the last twelve minutes, three minutes a step: shots count one, expected goals three. Ours above zero.
  function sway(pts, mine, now) {
    var P = (pts || []).filter(function (p) { return p && p.t != null; }), out = [];
    function at(t) { var best = null; for (var i = 0; i < P.length; i++) if (P[i].t <= t) best = P[i]; else break; return best; }
    function sum(t) { var p = at(t); if (!p) return 0; var u = mine ? 'h' : 'a', o = mine ? 'a' : 'h'; return (+p[u + 'h'] || 0) - (+p[o + 'h'] || 0) + 3 * ((+p[u + 'x'] || 0) - (+p[o + 'x'] || 0)); }
    for (var t = 3; t <= now; t += 3) out.push({ t: t, v: Math.round((sum(t) - sum(Math.max(0, t - 12))) * 100) / 100 });
    return out;
  }
  // The swing: at least nine minutes theirs (or ours), and now clearly the other way for two steps. {to: 1 | -1, at: row where it crossed}
  function flip(rows) {
    var n = rows.length, a = rows[n - 1], b = rows[n - 2]; if (n < 7) return null;
    var to = a.v >= 2 && b.v >= 1 ? 1 : a.v <= -2 && b.v <= -1 ? -1 : 0; if (!to) return null;
    var i = n - 1; while (i >= 0 && rows[i].v * to > 0) i--;
    if (i < 0) return null;
    var run = 0; for (var j = i; j >= 0 && rows[j].v * to <= 0; j--) if (rows[j].v * to <= -1) run++;
    return run >= 3 && n - 1 - i <= 6 ? { to: to, at: Math.min(n - 1, i + 1) } : null;
  }
  // Our place after everything still to play: the worst (certain) and the best. The score of today is in; every other match may go against us.
  function range(rows, opp, us, them) {
    var me = (rows || []).filter(function (r) { return r.mine; })[0]; if (!me || me.points == null || me.left == null || rows.length < 4) return null;
    var win = us > them ? 3 : us === them ? 1 : 0, mine = me.points + win, most = mine + 3 * Math.max(0, me.left - 1), low = 1, high = 1;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i]; if (r.mine) continue; if (r.points == null || r.left == null) return null;
      var o = r.team === opp, p = r.points + (o ? (us < them ? 3 : us === them ? 1 : 0) : 0), left = o ? Math.max(0, r.left - 1) : r.left;
      if (p + 3 * left >= mine) low++;
      if (p > most) high++;
    }
    return { low: low, high: high };
  }
  // The promotion point: settled by one goal more, or by the score as it stands. Not when it was settled before kick-off.
  function point(o) {   // {rows, opp, us, them, up (places that go up), down (places that go down), upper}
    var n = (o.rows || []).length, r0 = range(o.rows, o.opp, 0, 1), now = range(o.rows, o.opp, o.us, o.them), goal = range(o.rows, o.opp, o.us + 1, o.them); if (!r0 || !now || !goal) return null;
    var L = [['우승 포인트', 1, '우승 확정'], o.up > 1 && [(o.upper ? '승격' : '유럽') + ' 포인트', o.up, o.upper ? '승격 확정' : ''], o.down > 0 && ['잔류 포인트', n - o.down, '잔류 확정']];
    for (var i = 0; i < L.length; i++) {
      var x = L[i]; if (!x || !x[2] || r0.low <= x[1]) continue;
      if (now.low <= x[1]) return { title: x[0], sub: '이대로 끝나면 ' + x[2], k: x[2] + '0' };
      if (goal.low <= x[1]) return { title: x[0], sub: '한 골 더 넣으면 ' + x[2], k: x[2] + '1' };
    }
    if (o.down > 0 && now.high > n - o.down && range(o.rows, o.opp, 1, 0).high <= n - o.down) return { title: '강등 위기', sub: '이대로 끝나면 강등이에요', k: 'down', bad: 1 };
    return null;
  }
  // The league most of these matches were in.
  function mostly(games) {
    var by = {}, best = ''; games.forEach(function (g) { var k = String(g.comp || '').toLowerCase().replace(/[^a-z0-9\u00c0-\u024f가-힣]/g, ''); if (k) by[k] = (by[k] || 0) + 1; });
    Object.keys(by).forEach(function (k) { if (!best || by[k] > by[best]) best = k; }); return best;
  }
  // The points of this season against the same number of matches in earlier ones. seas: [{season, lg, pts:[3, 0, 1 …]}], cur: the same for this season.
  // same-league-v1 (jacob 12-27 "최고시즌은 하위리그고", "그러면 다르니까"): only seasons in the league we play in now; a season whose league is not known is left out.
  function race(cur, seas, prev, lg) {
    var n = cur.length, sum = function (a) { return a.slice(0, n).reduce(function (t, x) { return t + x; }, 0); }; if (n < 5) return null;
    var full = seas.filter(function (s) { return lg && s.lg === lg && s.pts.length >= n; }), ly = full.filter(function (s) { return s.season === prev; })[0], best = full.slice().sort(function (a, b) { return sum(b.pts) - sum(a.pts); })[0]; if (!best) return null;
    var rows = [{ b: '올해 우리', v: sum(cur), on: 1 }]; if (ly) rows.push({ b: '작년 우리', v: sum(ly.pts) });
    if (!ly || sum(best.pts) > sum(ly.pts)) rows.push({ b: '우리 최고 시즌', v: sum(best.pts) });   // last year was the best: said once
    var d = rows[0].v - rows[1].v; return { n: n, rows: rows, d: d, last: !!ly, title: (ly ? '작년' : '최고 시즌') + (d ? '보다 ' + Math.abs(d) + '점 ' + (d > 0 ? '많아요' : '적어요') : '과 승점이 같아요') };
  }
  // Two men side by side: only figures both have. a, b: {goals, assists, rating, attrs}
  var ATTR = { D: [['Strength', '몸싸움'], ['Pace', '스피드'], ['JumpingReach', '점프']], M: [['Passing', '패스'], ['Stamina', '체력'], ['Tackling', '태클']], F: [['Pace', '스피드'], ['Strength', '몸싸움'], ['Dribbling', '드리블']] };
  function compare(a, b, line) {
    var R = [], add = function (k, x, y, tx) { if (x == null || y == null || !(x + y > 0)) return; tx = tx || String; R.push({ a: tx(x), b: k, c: tx(y), on: x > y ? 1 : y > x ? 2 : 0 }); };
    add('시즌 골', a.goals, b.goals); add('시즌 도움', a.assists, b.assists); if (a.rating > 0 && b.rating > 0) add('평점', a.rating, b.rating, function (x) { return (+x).toFixed(1); });
    if (a.attrs && b.attrs) ATTR[line].forEach(function (k) { add(k[1], a.attrs[k[0]], b.attrs[k[0]]); });
    return R.slice(0, 5);
  }
  function clubs(a, b) {   // two rows of the table
    var won = function (r) { var f = String(r.form || ''); return f.length >= 3 ? f.slice(-5).split('W').length - 1 : null; }, n = Math.min(5, String(a.form || '').length, String(b.form || '').length), R = [];
    var add = function (k, x, y, less, u) { if (x == null || y == null) return; R.push({ a: x + (u || ''), b: k, c: y + (u || ''), on: x === y ? 0 : (less ? x < y : x > y) ? 1 : 2 }); };
    add('순위', a.pos, b.pos, true, '위'); add('승점', a.points, b.points); add('득점', a.gf, b.gf); add('실점', a.ga, b.ga, true); if (n === 5) add('최근 5경기 승리', won(a), won(b));
    return R;
  }

  // ---- every read of the live data ----
  function tick(d, X) {
    if (Y.said7) Y.said7.tick(d);
    var m = d && d.liveMatch && d.liveMatch.match, now = Date.now();
    if (!d || !d.club || !m || m.home !== d.club && m.away !== d.club || !m.live) { G = null; return; }
    var id = X.id(m), mine = m.home === d.club;
    if (!G || G.id !== id || G.run !== (m.gcRun || '')) G = { id: id, run: m.gcRun || '', mine: mine, opp: mine ? m.away : m.home, flips: 0, tops: 0, points: {}, place: 0, at: now, leads: 0 };
    if (wants.length) wants.splice(0).forEach(want);
    if (now - S.at > (S.off ? 30000 : 2500)) { S.at = now; send({}, d, m, X); }
    if (!S.on || S.off) return;
    if (!G.comp && X.comp) { G.comp = 1; var cid = G.id; X.comp(d, m).then(function (id) { post({ comp: { m: cid, id: id || '' } }); }); }   // cast-enter-v1
    var q = G, min = X.minute(m), us = num(mine ? m.hs : m['as']), them = num(mine ? m['as'] : m.hs), L = X.mem(m), ht = half(m.period), ft = full(m);
    rates(d, m, X, q);
    if (!q.inked) { q.inked = 1; inks(d, m, X); }   // a crest needs a moment to load
    if (us == null || them == null || min == null) return;
    if (!ht && !ft && min <= 1 && us + them === 0 && S.on.duel && !q.duel) duel(d, m, X, q);
    if (!ht && !ft && L) {
      if (S.on.flow && min >= 21 && q.flips < 2 && min - (q.flipAt || -99) >= 20 && q.swayAt !== min) { q.swayAt = min; swing(d, m, X, q, L, min); }
      if (q.sum != null && q.sum !== us + them) q.goalAt = now;
      q.sum = us + them;
      if (min >= 5 && X.league(d, m)) table(d, m, X, q, us, them, min);
      if (X.leads) leaders(d, m, X, q, us, them);
    }
    if (!ht && !ft && min >= 8 && min < 40 && !q.road && S.on.run && !X.league(d, m)) run(d, m, X, q);
    if (ht && !q.climb && S.on.climb && X.flow && X.league(d, m)) { q.climb = 1; climb(d, m, X, q); }
    if (ft && !q.race && S.on.race && X.league(d, m)) { q.race = 1; season(d, m, X, q, us, them); }
  }

  function rates(d, m, X, q) {
    var men = (q.mine ? m.hMen : m.aMen) || [], by = {}, out = {}, app = {}, n = 0; if (men.length < 11) return;
    // sent again when the names change: the first eleven here can be the one from before the user's own changes, and the new men then had no average
    var who = men.map(function (p) { return p && p.name || ''; }).sort().join('|'); if (q.rated === who) return; q.rated = who;
    (d.squad || []).forEach(function (p) { if (p && p.name && (!by[X.clean(p.name)] || +p.apps > +by[X.clean(p.name)].apps)) by[X.clean(p.name)] = p; });
    men.forEach(function (p) { var s = p && p.name && by[X.clean(p.name)]; if (!s) return; if (+s.rating > 0 && +s.apps > 0) { out[p.name] = +s.rating; n++; } else if (s.apps != null) app[p.name] = Math.max(0, +s.apps || 0); });
    if (!n) return;
    // penalty-card-v1: who takes them well, and the penalties our men scored this season
    var pen = {}, pg = {}, from = String(d.season || '').slice(0, 4) + '-07-01';
    men.forEach(function (p) { var s = p && p.name && by[X.clean(p.name)], v = s && s.attrs && s.attrs.PenaltyTaking; if (+v > 0) pen[p.name] = Math.min(20, +v); });
    try { (Y.mcStore(d).list || []).forEach(function (r) { if (!r || String(r.date) < from) return; var h = r.mineHome != null ? !!r.mineHome : r.home === d.club; (r.ev || []).forEach(function (e) { if (!e || e.k !== 'goal' || !e.pen || !!e.home !== h || !e.who) return; var g = men.filter(function (p) { return p && X.clean(p.name) === X.clean(e.who); })[0]; if (g) pg[g.name] = (pg[g.name] || 0) + 1; }); }); } catch (_) { }
    post({ rat: out, app: app, pen: pen, peng: pg });
  }

  function swing(d, m, X, q, L, min) {
    var rows = sway(L.pts, q.mine, min), f = flip(rows); if (!f) return;
    q.flips++; q.flipAt = min;
    var u = f.to > 0, vals = rows.map(function (r) { return { v: Math.max(-9.5, Math.min(9.5, r.v)), a: r.t % 30 === 0 || r.t === 45 || r.t === 15 || r.t === 75 ? r.t + '′' : '', on: 0 }; });
    (L.ev || []).forEach(function (e) { var r = e && e.k === 'goal' && e.t != null && vals[Math.min(vals.length, Math.max(1, Math.ceil(e.t / 3))) - 1]; if (r) r.on |= !!e.home === q.mine ? 1 : 2; });
    show('flow', q.id + '|' + q.flips, { title: u ? '흐름이 넘어왔어요' : '흐름이 넘어갔어요', sub: short(d.club), note: short(q.opp), at: f.at, rows: vals, wait: 60 }, d, m, X,
      u ? rows[f.at].t + '분쯤부터 흐름이 우리 쪽이에요. 지금 밀어붙여요.' : rows[f.at].t + '분쯤부터 상대가 더 위협적이에요. 한 번 끊어 가요.', u ? ['분위기 넘어왔다', '지금 넣어야 돼'] : ['분위기 넘어갔다 정신 차리자', '여기서 버텨야 된다']);
  }
  function short(n) { var w = String(n || '').trim(); return cut(/^[A-Za-z]/.test(w) ? w.split(' ')[0].toUpperCase().slice(0, 9) : w.split(' ')[0], 9); }

  // cast-run-v1: once in the first half of a cup match, where a league match has its table.
  function run(d, m, X, q) {
    q.road = 1; if (!X.road) return;
    Promise.all([X.road(d, m), X.comp ? X.comp(d, m) : '']).then(function (got) {
      var r = got[0]; if (!r) return;
      return X.picture('/img/trophy/' + encodeURIComponent(r.comp), 256).then(function (img) {
        show('run', q.id, { title: '여기까지 온 길', tag: cut(r.name, 14), lg: got[1] || null, rows: r.rows, img: img ? { p: img } : null, wait: 600 }, d, m, X, '', ['여기까지 어떻게 왔는데', '우승까지 가자']);
      });
    });
  }
  // The live table: it has to hold for eight seconds, for other grounds move it too.
  function table(d, m, X, q, us, them, min) {
    var P = X.live(d, m, us, them), now = Date.now(); if (!P || !P.T || P.T.length < 6 || !P.me) return;
    var pos = P.me.pos, order = P.T.map(function (r) { return r.team; }), played = +P.me.played || 0;
    var pts = {}; P.T.forEach(function (r) { pts[r.team] = +r.points || 0; });
    if (!q.place) { q.place = pos; q.order = order; q.pts = pts; }
    if (pos === q.place) { q.next = 0; if (now - (q.keptAt || 0) > 8000) { q.order = order; q.pts = pts; q.keptAt = now; } }
    else if (q.next !== pos) { q.next = pos; q.nextAt = now; }
    var moved = q.next && now - q.nextAt >= 8000, pt = S.on.point && min >= 70 ? promo(d, X, q, us, them) : null;
    if (moved && (played < 6 || q.tops >= 3 || now - (q.topAt || 0) < 90000)) { q.place = pos; q.order = order; q.pts = pts; q.next = 0; moved = false; }
    if (moved && S.on.tower && !X.rank()) {
      var i = P.T.indexOf(P.me), a = Math.max(0, Math.min(i - 1, P.T.length - 3)), up = pos < q.place, G2 = X.live(d, m, us + 1, them), then = G2 && G2.me ? G2.me.pos : 0;
      var three = P.T.slice(a, a + 3), key = q.id + '|' + (++q.tops), body = {
        rows: three.map(function (r, n, R) { var old = function (x) { return q.order.indexOf(x.team); }, was = R.filter(function (x) { return old(x) < old(r); }).length; return { a: String(r.pos), c: old(r) >= 0 ? String(P.T[old(r)].pos) : '', b: cut(X.clean(r.team), /[가-힣]/.test(X.clean(r.team)) ? 10 : 16), w: +r.points || 0, x: q.pts[r.team], v: was, on: r === P.me ? 1 : 0, ink: r === P.me ? d.color : r === P.op ? inks(d, m, X).them : '' }; }),
        note: then && then < pos ? '한 골 더 넣으면 ' + then + '위예요' : '', goal: q.goalAt && now - q.goalAt < 60000 ? 1 : null, wait: q.goalAt && now - q.goalAt < 60000 ? 120 : 60
      };
      dressed(d, X, q, body, three.map(function (r) { return X.crest(d, r.team); })).then(function (b) { show('tower', key, b, d, m, X, up ? '지금 이대로면 ' + pos + '위예요.' + (then && then < pos ? ' 한 골이면 ' + then + '위까지 가요.' : '') : pos + '위로 밀렸어요.' + (then && then < pos ? ' 한 골이면 다시 ' + then + '위예요.' : ''), up ? ['현재 ' + pos + '위 ㄷㄷ', '순위표 캡처 떠라'] : ['순위 내려간 거 실화냐', '한 골만 제발']); });
      q.topAt = now; q.place = pos; q.order = order; q.pts = pts; q.next = 0;
    }
    if (pt && !q.points[pt.k]) {
      if (q.ptNext !== pt.k) { q.ptNext = pt.k; q.ptAt = now; if (!moved) return; }
      else if (now - q.ptAt < 8000 && !moved) return;
      q.points[pt.k] = 1; if (/1$/.test(pt.k)) q.points.near = 1;
      // The trophy of this competition stands in the band: the user's own pack, or the one we drew. None when it is about staying up.
      dressed(d, X, q, { title: pt.title, sub: pt.sub, mark: pt.bad ? 1 : null, wait: 75 }, { u: X.crest(d, d.club), p: /^(우승|승격)/.test(pt.title) && d.division ? '/img/trophy/' + encodeURIComponent(d.division) : '' }).then(function (b) { show('point', q.id + '|' + pt.k, b, d, m, X, pt.bad ? '이대로 끝나면 안 돼요. 끝까지 한 골을 노려요.' : /^이대로/.test(pt.sub) ? pt.sub + '이에요. 끝까지 집중해요.' : '한 골이면 돼요. 끝까지 노려요.', pt.bad ? ['제발 한 골만', '여기서 끝낼 수는 없다'] : ['심장 터진다', /^이대로/.test(pt.sub) ? '제발 이대로 끝나라' : '제발 한 골만']); });
    }
  }
  // cast-lead-v1 (jacob 12-27 "우리 골넣으면 나오게", "골수가 올라가면서 애니메이션으로 위로 올라가게", "너무 정신없거나 정보가너무많거나"): the scorers of the competition after a
  // goal of ours: the first three and our man, when he climbed a place or, with the first goal, is one of the first ten. Twice a match at most. No assists (jacob 12-27 "도움까지나오니까 정신없네"). FM's boards are from before the match, so today's
  // goals of both teams are put on top; goals of the other grounds are not in them.
  // comp-scorers-v1 (jacob 12-28 "챔스는 그 챔스 순위 안나오나?", "ㅇㅇ 리그마다도 다 나오게하자"): the ranking is always the one of the competition of this match, with its name on the
  // plate. Cups, European cups and leagues in several stages come from /api/comp-scorers (CompScorers.cs, read before the match); a plain league keeps its own boards.
  function ofComp(d, m, X, q) {
    var lg = X.league(d, m);
    if (q.scorers === undefined) {
      if (!q.compAt || !q.compBusy && Date.now() - q.compAt > 15000) {
        q.compAt = Date.now(); q.compBusy = 1; q.compTry = (q.compTry || 0) + 1;
        fetch('/api/comp-scorers', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { q.scorers = j || {}; }).catch(function () { q.compBusy = 0; if (q.compTry >= 3) q.scorers = { why: 'no answer about this competition' }; });
      }
      return undefined;
    }
    var C = q.scorers, no = function (why) { q.noBoard = why; return null; }, day = function (x) { return String(x || '').slice(0, 10); }, date = day(m.date) || day(d.gameDate), its = m.comp || (C.date === date ? C.comp : '');
    if (lg && !(C.ok && (C.stages || []).length > 1 && C.comp === its)) return X.leads(d, m);
    if (!C.ok) return no((its || 'a match without a competition') + ': ' + (C.why || 'no scorers'));
    if (C.comp !== its || C.date !== date) return lg ? X.leads(d, m) : no('the scorers are those of ' + C.comp + ' for ' + C.date + ', the match is ' + its + ' on ' + date);
    if ((d.recent || []).some(function (g) { var at = day(g && g.date); return g && g.comp === its && at > (C.last || '') && at < date; })) return no('the scorers of ' + C.comp + ' are older than our last match in it');
    var ids = {}; (d.squad || []).forEach(function (p) { if (p && p.id != null) ids[p.id] = 1; });
    var g = (C.rows || []).map(function (r) { return { n: r.name, club: r.team, logo: r.logo, v: +r.v || 0, id: r.id, ours: !!(r.mine || r.id != null && ids[r.id]), unsure: r.unsure }; });
    return g.length >= 3 ? { g: g, pre: true, comp: lg ? '' : its } : no('only ' + g.length + ' scorers in ' + C.comp + ' yet');   // never read during a match, and the match had no result then
  }
  function leaders(d, m, X, q, us, them) {
    var now = Date.now();
    if (q.ours == null || us < q.ours) { q.ours = us; q.skipped = null; }
    if (us > q.ours) { q.ours = us; q.scored = now; }
    // lead-why-v1: one line in the log for each goal of ours that the ranking does not follow
    var skip = function (why) { if (q.scored && q.skipped !== us) { q.skipped = us; noLead(us, why); } }, drop = function (why) { skip(why); q.scored = 0; };
    if (!S.on.lead) return drop('switched off in the settings');
    if (q.board === undefined) { q.board = ofComp(d, m, X, q); if (q.board === undefined) { if (now - q.scored > 30000) skip('the page has not loaded the boards yet'); return; } if (q.board && us + them > 0 && !q.board.pre) { q.board = null; q.noBoard = 'the board was read today, after a goal had fallen'; } }   // they may be in it
    if (!q.board) return drop(q.noBoard || X.leadWhy && X.leadWhy() || 'no board of the scorers');
    if (!q.scored || now - q.scored < 1200) return;   // lead-with-goal-v1 (jacob 12-28): beside the GOAL, so as soon as FM names him; our place in the table comes after it
    var ev = ((X.mem(m) || {}).ev || []).filter(function (e) { return e && e.k === 'goal'; }), mine = ev.filter(function (e) { return !!e.home === q.mine; }).sort(function (a, b) { return (+a.t || 0) - (+b.t || 0); }), g = mine[mine.length - 1];
    if (mine.length !== us || !g || !g.who && !g.og) { if (now - q.scored > 30000) drop('no scorer after 30 s: ' + mine.length + ' goals of ours known, score says ' + us); return; }
    if (g.og) return drop('an own goal');
    var n = Y.castUp('lead') ? q.leads : 0; if (n >= 2) return drop('shown twice already');
    var his = scorers(d, X, q, ev, g.who); if (his && his.unsure) return drop('not sure how many goals the first ones have: a list was cut off'); if (!his) return drop(cut(g.who, 40) + ' is not on the board (' + q.board.g.length + ' names), so his goals are not known');
    if (!his.up && (n || his.place > 10)) return drop(cut(g.who, 40) + ' stays ' + his.place + '.' + (n ? ', shown once already' : ', outside the first ten'));
    q.scored = 0;   // a place that was climbed; with the first goal also a man of the first ten
    var src = { u: X.crest(d, d.club) }, man = (d.squad || []).filter(function (p) { return p && X.clean(p.name) === X.clean(g.who); })[0]; if (man && man.id != null) src.p = '/img/face/' + man.id;
    his.rows.forEach(function (r, i) { if (r.src) src[i] = r.src; delete r.src; });
    var who = last(X.clean(g.who)); q.leads = n + 1;
    dressed(d, X, q, { title: cut(g.who, 60), rows: his.rows, goal: 1, wait: 120 }, src, 64, q.board.comp).then(function (b) {
      show('lead', q.id + '|' + us, b, d, m, X, '', his.place <= 5 ? [who + ' 득점왕 가자'] : his.up ? [who + ' 순위 올라간다'] : [who + ' 계속 넣네']).then(function (j) { if (!j || !j.ok) noLead(us, j ? 'FM did not take it' : 'no answer from FM'); });
    });
  }
  function noLead(goal, why) { try { fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[cast] no lead after our goal ' + goal + ': ' + why }).catch(function () { }); } catch (e) { } }
  // The board with our man in it: {rows, up: places climbed, place}. Null when he is not on it and nobody can say how many he has.
  function scorers(d, X, q, ev, name) {
    var B = q.board.g;
    var K = function (n) { return X.clean(n).toLowerCase().replace(/[.\s]+/g, ' ').trim(); }, tail = function (n) { return K(n).split(' ').pop(); };
    var many = function (n, home) { return ev.filter(function (e) { return !e.og && !!e.home === home && e.who && K(e.who) === K(n); }).length; }, today = {};
    ev.forEach(function (e) { if (!e.og && e.who) today[(e.home ? 'h' : 'a') + K(e.who)] = e.who; });
    var sq = (d.squad || []).filter(function (p) { return p && K(p.name) === K(name); })[0], find = function (L, n) { var x = L.filter(function (r) { return K(r.n) === K(n); }); if (x.length !== 1) x = L.filter(function (r) { return tail(r.n) === tail(n) && (K(r.n).charAt(0) === K(n).charAt(0) || K(r.n) === tail(r.n)); }); return x.length === 1 ? x[0] : null; };
    var L = B.map(function (r) { return { n: r.n, club: r.club, logo: r.logo, v: r.v, id: r.id, ours: r.ours, unsure: r.unsure }; }), men = L.filter(function (r) { return r.ours; });
    var own = sq && sq.id != null && L.filter(function (r) { return String(r.id) === String(sq.id); })[0] || find(men, name);
    // A board that goes down to one goal names everybody who has any: who is not there had none before today.
    if (!own) { if (Math.min.apply(null, B.map(function (r) { return r.v; })) > 1) return null; own = { n: X.clean(name), club: d.club, v: 0, ours: true }; L.push(own); men.push(own); }
    Object.keys(today).forEach(function (k) { var home = k.charAt(0) === 'h', us = home === q.mine, r = us ? K(today[k]) === K(name) ? own : find(men, today[k]) : find(L.filter(function (x) { return !x.ours && X.clean(x.club) === X.clean(q.opp); }), today[k]); if (r) r.v += many(today[k], home); });
    if (!many(name, q.mine)) return null;
    var now = own.v, was = now - 1, rest = L.filter(function (r) { return r !== own; }).sort(function (a, b) { return b.v - a.v; });
    var above = function (v) { return rest.filter(function (r) { return r.v > v; }).length; }, order = function (v) { var o = rest.slice(); o.splice(above(v), 0, own); return o; }, A = order(now), Z = order(was);
    var see = A.slice(0, 3).concat(Z.slice(0, 3)).filter(function (r, i, all) { return all.indexOf(r) === i; }); if (see.indexOf(own) < 0) see.push(own);
    if (see.length > 4) see = see.filter(function (r) { return r === own || rest.indexOf(r) < 3; });
    if (see.some(function (r) { return r.unsure; })) return { unsure: 1 };
    var place = function (r, v) { return r === own ? above(v) + 1 : 1 + rest.filter(function (x) { return x.v > r.v; }).length + (v > r.v ? 1 : 0); }, old = see.slice().sort(function (a, b) { return Z.indexOf(a) - Z.indexOf(b); });
    see.sort(function (a, b) { return A.indexOf(a) - A.indexOf(b); });
    return { up: Math.max(0, above(was) - above(now)), place: above(now) + 1, rows: see.map(function (r) { var nm = last(X.clean(r.n)); return { a: String(place(r, now)), c: String(place(r, was)), b: cut(nm, 20), w: r.v, x: r === own ? was : r.v, v: old.indexOf(r), on: r === own ? 1 : 0, src: r === own ? '' : r.club && X.crest(d, r.club) || X.badge(r.logo, r.club) }; }) };
  }
  // cast-league-v1 (jacob 12-26 "리그 로고나 그런것도나오고 팀로고 그런것도나오게"): the look and the emblem of the league and the pictures of the card. One after the other, so a tower stays before its point.
  function dressed(d, X, q, body, src, small, comp) {
    var names = Object.keys(src), job = Promise.all([comp ? X.lig(d, comp) : q.lig = q.lig || X.lig(d), q.dressing].concat(names.map(function (k) { return X.picture(src[k], small ? /[pu]/.test(k) ? 128 : small : k === 'p' ? 256 : 128); }))).then(function (got) {
      var img = {}, L = got[0] || {}; names.forEach(function (k, i) { if (got[i + 2]) img[k] = got[i + 2]; }); if (L.img) img.l = L.img;
      body.lg = L.id || null; body.tag = L.name || null; body.img = Object.keys(img).length ? img : null; return body;
    });
    q.dressing = job; return job;
  }
  function promo(d, X, q, us, them) {
    var rows = X.left(d); if (!rows) return null;
    return point({ rows: rows, opp: q.opp, us: us, them: them, up: X.up(d), upper: X.upper(d), down: rows.filter(function (r) { return r.zone === 'down'; }).length });
  }

  // FM hands over the trophy after the whistle (jacob 12-26, a picture of our plate over the cup): nothing of ours comes up on a day we are certain of the title or of going up.
  function party(d, X, q, us, them) {
    var me = (d.table || []).filter(function (r) { return r.mine; })[0], rows = X.left(d), up = X.upper(d) ? Math.max(1, X.up(d)) : 1, now = rows && range(rows, q.opp, us, them);
    return now ? now.low <= up : !me || !(me.pos > up);
  }
  function season(d, m, X, q, us, them) {
    if (party(d, X, q, us, them)) return;
    var H = X.history(d), today = String(m.date || d.gameDate || '').slice(0, 10), won = function (g) { return g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0; }, sort = function (a) { return a.slice().sort(function (x, y) { return String(x.date).localeCompare(String(y.date)); }); }; if (!H) return;
    var cur = sort(H.cur.filter(function (g) { return String(g.date).slice(0, 10) < today; })), lg = mostly(cur), me = (d.table || []).filter(function (r) { return r.mine; })[0];
    if (!me || (+me.played || 0) !== cur.length && (+me.played || 0) !== cur.length + 1) return;   // our own record has gaps: no comparison
    cur = cur.map(won); cur.push(us > them ? 3 : us === them ? 1 : 0);
    var yr = function (s) { return +(/\d{4}/.exec(String(s || '')) || [0])[0]; }, keys = Object.keys(H.seas), prev = keys.filter(function (s) { return yr(s) === yr(d.season) - 1; })[0];
    var r = race(cur, keys.map(function (s) { return { season: s, lg: mostly(H.seas[s]), pts: sort(H.seas[s]).map(won) }; }), prev, lg); if (!r) return;
    var talk = !r.last ? null : r.d > 0 ? ['작년보다 승점 ' + r.d + '점 많음', '올해는 다르다'] : r.d < 0 ? ['작년 이맘때보다 ' + -r.d + '점 모자라네', '다음 경기 꼭 이기자'] : ['작년이랑 똑같네 ㅋㅋ'];
    dressed(d, X, q, { title: r.title, sub: r.n + '경기까지', rows: r.rows, wait: 90 }, { u: X.crest(d, d.club) }).then(function (b) { show('race', q.id, b, d, m, X, '', talk); });
  }

  // rank-line-v1 (jacob 12-31, card "A + B 둘 다"): the places after our last eight league matches, once at half-time: ours and the clubs right beside us in the table before today's match.
  function near8(T, F) {
    var me = T.filter(function (r) { return r.mine; })[0], n = F && F.n; if (!me || !F.all || n < 6 || T.length < 6) return null;
    var k = Math.min(8, n), a = Math.max(0, Math.min(T.indexOf(me) - 1, T.length - 4)), was = F.all[me.pos][n - k], now = me.pos, all = F.all[me.pos].slice(n - k), rows = T.slice(a, a + 4).map(function (r) { return { a: String(r.pos), team: r.team, logo: r.logo, c: F.all[r.pos].slice(n - k).join(','), on: r.mine ? 1 : 0 }; });
    if (rows.every(function (r) { return r.c.split(',').every(function (p, i, L) { return p === L[0]; }); })) return null;   // four flat lines tell nothing
    var top = Math.min.apply(null, all), low = Math.max.apply(null, all);
    return { n: n, k: k, rows: rows, title: was > now ? k + '라운드 만에 ' + was + '위에서 ' + now + '위로' : was < now ? k + '라운드 사이 ' + was + '위에서 ' + now + '위로 내려왔어요' : top === low ? k + '라운드째 ' + now + '위예요' : '최고 ' + top + '위, 최저 ' + low + '위, 지금 ' + now + '위' };
  }
  function climb(d, m, X, q) {
    var T = (d.table || []).filter(function (r) { return r && r.pos > 0; }).sort(function (a, b) { return a.pos - b.pos; });
    X.flow(d, T).then(function (F) {
      var r = near8(T, F), src = {}; if (!r || G !== q) return;
      r.rows.forEach(function (o, i) { src[o.on ? 'u' : i] = o.on ? X.crest(d, d.club) : X.badge(o.logo, o.team); });
      var body = { title: r.title, sub: '최근 ' + r.k + '라운드', rows: r.rows.map(function (o) { return { a: o.a, b: cut(X.clean(o.team), /[가-힣]/.test(X.clean(o.team)) ? 9 : 13), c: o.c, on: o.on }; }), wait: 240 };
      dressed(d, X, q, body, src, 96).then(function (b) { if (G === q) show('climb', q.id, b, d, m, X, ''); });
    }).catch(function () { });
  }

  // Today's duel: two men when both have figures of this season, else the two clubs of the table.
  function duel(d, m, X, q) {
    var ours = ((q.mine ? m.hMen : m.aMen) || []).filter(Boolean), theirs = ((q.mine ? m.aMen : m.hMen) || []).filter(Boolean);
    var K = X.clean, known = [d.scouted, d.scoutSearch, d.scouting].some(function (L) { return (L || []).some(function (p) { return p && p.name && p.club && K(p.club) === K(q.opp); }); });
    // Nobody of theirs is known: two men can never be compared, and the clubs need no line-ups (FM gives those up to 15 s later, often too late).
    if ((ours.length < 11 || theirs.length < 11) && known && Date.now() - q.at < 5000) return;   // ov-order-v1: ten seconds were longer than the teams stood there (12-28 Bournemouth 7.3 s)
    q.duel = 1;
    var sq = {}, fit = null, ln = function (p) { var s = String(p || '').toUpperCase(); return /^GK/.test(s) ? '' : /^(ST|AM|F)|W$|^RW|^LW/.test(s) ? 'F' : /^(D|WB)/.test(s) && !/^DM/.test(s) ? 'D' : 'M'; };
    (d.squad || []).forEach(function (p) { if (p && p.name) sq[K(p.name)] = p; });
    var S2 = {}; [d.scouted, d.scoutSearch, d.scouting].forEach(function (L) { (L || []).forEach(function (p) { if (p && p.name && p.club && K(p.club) === K(q.opp)) S2[K(p.name)] = p; }); });
    var A = ours.slice(0, 11).map(function (p) { return { p: p, s: sq[K(p.name)] }; }).filter(function (x) { return x.s && ln(x.s.pos); }).sort(function (a, b) { return (+b.s.goals || 0) * 3 + (+b.s.assists || 0) * 2 + (+b.s.rating || 0) - (+a.s.goals || 0) * 3 - (+a.s.assists || 0) * 2 - (+a.s.rating || 0); });
    var B = theirs.slice(0, 11).map(function (p) { return { p: p, s: S2[K(p.name)] }; }).filter(function (x) { return x.s && ln(x.s.pos) && (+x.s.apps || 0) > 2; });
    if (A[0] && B.length) {
      var want = ln(A[0].s.pos) === 'F' ? 'D' : ln(A[0].s.pos) === 'D' ? 'F' : 'M', rank = function (x) { return (ln(x.s.pos) === want ? 100 : 0) + (+x.s.goals || 0) + (+x.s.rating || 0); };
      B.sort(function (a, b) { return rank(b) - rank(a); });
      var rows = compare(A[0].s, B[0].s, ln(A[0].s.pos)); if (rows.length >= 3) fit = { a: A[0], b: B[0], rows: rows };
    }
    var JOB = { F: '공격수', M: '미드필더', D: '수비수' };
    if (fit) {
      var u = last(K(fit.a.p.name)), o = last(K(fit.b.p.name));
      Promise.all([X.picture(fit.a.s.id != null ? '/img/face/' + fit.a.s.id : ''), X.picture(fit.b.s.id != null ? '/img/pface/' + fit.b.s.id : '')]).then(function (img) {
        show('duel', q.id, { title: cut(u, 24), tag: short(d.club) + ' ' + JOB[ln(fit.a.s.pos)], sub: cut(o, 24), note: short(q.opp) + ' ' + JOB[ln(fit.b.s.pos)], mark: num(fit.a.p.no), at: num(fit.b.p.no), man: fit.b.s.id, rows: fit.rows, img: pics(img), wait: 600 }, d, m, X, '오늘은 ' + josa(u, '과', '와') + ' ' + o + ' 쪽을 지켜봐요. 여기서 승부가 갈려요.', ['오늘 ' + u + ' 믿는다', o + ' 만만치 않은데']);
      });
      return;
    }
    if (!X.league(d, m)) return;
    var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], op = T.filter(function (r) { return r.team === q.opp || K(r.team) === K(q.opp); })[0];
    if (!me || !op || !(me.played > 2)) return;
    var L = clubs(me, op); if (L.length < 3) return;
    Promise.all([X.picture(X.logo(d, m, q.mine ? 'home' : 'away')), X.picture(X.logo(d, m, q.mine ? 'away' : 'home'))]).then(function (img) {
      show('duel', q.id, { title: short(d.club), tag: q.mine ? '홈' : '원정', sub: short(q.opp), note: q.mine ? '원정' : '홈', at: 0, rows: L, img: pics(img), wait: 600 }, d, m, X,
        op.pos < me.pos ? '우리보다 위에 있는 팀이에요. 이기면 더 값진 승점이에요.' : '순위는 우리가 앞서요. 그래도 방심은 금물이에요.', op.pos < me.pos ? [op.pos + '위 잡으러 가자', '오늘 이기면 대박'] : ['순위는 우리가 위다', '방심만 하지 말자']);
    });
  }
  function pics(img) { var o = {}; if (img[0]) o.p = img[0]; if (img[1]) o.o = img[1]; return o; }

  // after-fair-v1: ten minutes before and after a change of ours, judged on the chances of both sides (xG), not on how often we shot.
  // w = shots before, after · our xG before, after · theirs before, after. Ten minutes prove nothing, so she says what was seen and no more.
  function afterLine(w) {
    if (w.length < 6 || w.slice(2, 6).some(function (v) { return v === '' || !isFinite(+v); })) return '';
    var up = +w[3] - +w[2], hurt = +w[5] - +w[4], T = .12;
    if (up >= T && hurt < T) return '바꾼 뒤로 우리 기회가 더 좋아졌어요. 조금 더 지켜봐요.';
    if (up >= T) return '기회는 늘었는데 뒤쪽도 더 열렸어요. 수비 쪽을 같이 봐 주세요.';
    if (hurt >= T) return '바꾼 뒤로 위험한 기회를 더 내주고 있어요. 한 번 더 손봐도 좋겠어요.';
    if (hurt <= -T) return up <= -T ? '서로 기회가 줄었어요. 골이 필요하면 앞쪽을 더 살려 봐요.' : '바꾼 뒤로 뒤쪽이 단단해졌어요. 이대로 가도 좋겠어요.';
    if (up <= -T) return '바꾼 뒤로 우리 기회가 줄었어요. 한 번 더 손봐도 좋겠어요.';
    return '';
  }

  // ---- FM showed one of its own: the 비서 and the chat go on with its story ----
  function told(kind, w, d, m, X) {
    // three-roles-v1 (jacob 12-26 "겹치는거는 정리하고"): the graphic shows the scene, the 정보판 has the figures, the 비서 says what to do. So nothing here repeats a figure that is on the card,
    // and she keeps quiet where she speaks on her own (the shape they changed to, the line-up, the ones of castUp).
    var a = w[0] || '', b = w[1] || '', c = w[2] || '';
    // cast-name-v1 (PC 맨시티 1-3 파리 12-28: "가 시작한 공이 골이 됐어"): these lines are about a man, so without his name nothing is said; and the way of an own goal is nobody's good work.
    if (!a.trim() && NAMED.test(kind) || kind === 'path' && X.own && X.own(d, m)) return;
    if (kind === 'path') X.say(josa(a, '이', '가') + ' 시작한 공이 골이 됐어요. 지금처럼 짧게 이어 가요.', m), X.chat(['패스 ' + c + '번에 끝 ㄷㄷ', a + ' 첫 패스 미쳤다', '교과서네 교과서']);
    else if (kind === 'dir') X.say(a === '가운데' ? '가운데로 많이 가고 있어요. 거기서 한 번 더 빠르게 이어 봐요.' : a + '으로 많이 가고 있어요. 그쪽에서 한 번 더 빠르게 올려 봐요.', m), X.chat([a + '만 파네 ㅋㅋ']);
    else if (kind === 'ring') X.chat(['오늘 ' + a + ' 폼 뭐냐', a + ' ' + b + ' ㄷㄷ']);
    else if (kind === 'over') X.chat(['방금 ' + a + ' 패스 봤냐', '한 방에 ' + c + '명 지웠네']);
    else if (kind === 'more') X.say(b ? a + '에 우리 선수가 더 많아요. 그쪽으로 계속 가면 좋겠어요.' : a + '이 비었어요. 그쪽으로 한 번 보내면 좋겠어요.', m), X.chat([b ? a + '으로 밀어붙여' : a + ' 비었다 ' + a]);
    else if (kind === 'count') X.chat(['뺏고 ' + a + '초 만에 슛 ㄷㄷ', '이게 역습이지']);
    else if (kind === 'turn') X.chat(['상대 전술 바꿨네']);
    else if (kind === 'after') { var after = afterLine(w); if (after) X.say(after, m); }
    else if (LINES[kind]) { var L = LINES[kind](a, b, c); if (L && L.length) X.chat(L); }
  }
  var NAMED = /^(path|dir|ring|over|more|tail|wall|sprint|dribble|open|keeper|chase|one|ghost|hard|score|bat)$/;
  // cast-scenes-v1: what the fans say to the new ones. None before a free kick: nobody knows how it ends.
  var LINES = {
    tail: function (a, b, c) { return c ? [a + ' ' + b + 'm 킥 봤냐', a + ' 배달 정확하네'] : [a + ' 거기서 때리네 ㄷㄷ']; },
    wall: function (a, b, c) { return c ? [a + ' 앞에 벽 세웠네 ㅋㅋ', '수비 좋다'] : ['앞에 ' + b + '명인데 때리네 ㅋㅋ', '저걸 어떻게 뚫어']; },
    sprint: function (a) { return [a + ' 미친 듯이 뛰네', a + ' 스피드 뭐냐']; },
    dribble: function (a, b) { return [a + ' ' + b + '명 제꼈다 ㄷㄷ', a + ' 발재간 봐라']; },
    again: function (a) { return a ? ['아 ' + a + ' 아깝다', '저건 넣어야지'] : null; },
    open: function (a) { return [a + ' 완전 혼자였네', '아무도 안 붙음 ㅋㅋ']; },
    mouth: function (a) { return ['아 그쪽 말고', a + ' 반대로 찼으면 골인데']; },
    back: function (a) { return ['뺏기고 ' + a + '초 만에 다시 뺏음 ㅋㅋ', '압박 좋다']; },
    keeper: function (a) { return [a + ' 거기까지 나왔어? ㄷㄷ', '골키퍼가 수비수네']; },
    combo: function () { return ['패스 계속 돌아간다', '뺏어 봐라 ㅋㅋ']; },
    siege: function () { return ['계속 몰아붙인다', '이러다 들어간다']; },
    chase: function (a) { return [a + ' 달려!!', '따라온다 따라온다']; },
    one: function (a) { return [a + ' 1대1!!', '제발 넣어라']; },
    ghost: function (a) { return [a + ' 움직임 봐라', '저걸 저렇게 파고드네']; },
    hard: function (a, b) { return +b >= 85 ? [a + ' 저걸 넣네 ㄷㄷ', '올해의 골 아니냐'] : [a + ' 쉬운 골 아니었다']; },
    score: function (a, b, c) { return +b > +c ? [a + ' 맞대결 이기고 있네'] : +b < +c ? [a + ' 좀 밀리는데', a + ' 힘내라'] : ['맞대결 팽팽하네']; },
    // cast-tale-v1
    offside: function (a, b) { return b ? ['깃발 올라갔다 ㅋㅋ', '라인 잘 맞췄네'] : ['아 ' + a + ' 조금만 늦게 뛰지', '저걸 오프사이드에 걸리네']; },
    bat: function (a, b, c) { return c ? [a + ' 결국 넣었다!!', '계속 때리더니 ㅋㅋ'] : [a + ' 오늘 계속 때리네', a + ' 하나만 들어가자']; },
    miss: function (a) { return ['아 조금만 안쪽으로', a + ' 아깝다 진짜']; },
    clutch: function (a, b) { return b === '1' ? [a + ' 저걸 혼자 막네 ㄷㄷ', a + ' 오늘 밥값 했다'] : [a + ' 살렸다 ㄷㄷ', '수비 집중력 뭐냐']; },
    pull: function (a, b) { return [a + ' 혼자 다 끌고 다니네', b + ' 완전 비었잖아']; },
    cross: function (a, b) { return b ? ['크로스가 다 ' + b + '이네'] : null; }
  };

  // three-link-v1 (jacob 12-26 "ㅇㅇ 셋이 더욱더 시너지가 나게", 21 to 25): the 정보판 and the 비서 ask what the graphics have just shown, and tell what the next one should go on with.
  // castUp(kind): {at, w} of its last time in this match, else null. castWant('more', 'L' | 'R') the side she advised, ('foe', shirt number) the man of theirs we watch, ('mark', '시즌 10호', name) the record his next goal makes.
  Y.castUp = function (kind) { return G && G.up && G.up[kind] || null; };
  Y.castWant = function (k, v, name) { var o = { k: k, v: String(v == null ? '' : v).slice(0, 24), n: String(name || '').slice(0, 60) }; if (!G) { wants.push(o); if (wants.length > 4) wants.shift(); return; } want(o); };
  var wants = [];
  function want(o) { o.m = G.id + '|' + G.run; if ((G.want = G.want || {})[o.k] === o.v + o.n) return; G.want[o.k] = o.v + o.n; post({ want: o }); }

  // ---- sending: one after the other, so a tower and its promotion line arrive in that order ----
  // The two colours: FM's, or the crest's when FM names none (12-26: Ipswich came out pink beside a red Leyton); never two alike.
  function inks(d, m, X) {
    var home = !G || G.mine, of = function (side) { return m[side === 'home' ? 'hcol' : 'acol'] || X.ink && X.ink(d, m, side) || ''; }, us = of(home ? 'home' : 'away'), them = of(home ? 'away' : 'home');
    return { us: us, them: us && them && alike(us, them) ? alike(us, '#aab4c6') ? '#3f4a63' : '#aab4c6' : them };
  }
  function alike(a, b) { var p = function (c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }, x = p(a), y = p(b); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]) < 110; }
  // ov-amount-v1: what came in the last match and when, for '지난 경기에 나온 것' of the settings window. Two of our windows can hear of the same one.
  function seen(kind, m, X) {
    try {
      var k = 'yagobi.cast.log', id = G.id + '|' + G.run, L = JSON.parse(localStorage.getItem(k) || 'null'), min = X.minute(m) || 0; if (!L || L.id !== id) L = { id: id, opp: G.opp, L: [] };
      if (L.L.some(function (x) { return x[0] === kind && Math.abs(x[1] - min) < 2; }) || L.L.length > 59) return;
      L.L.push([kind, min]); localStorage.setItem(k, JSON.stringify(L));
    } catch (e) { }
  }
  function show(kind, id, s, d, m, X, say, chat) {
    s.key = kind + '|' + id + (m.gcRun ? '|' + m.gcRun : ''); s.kind = kind;   // the same match played again after loading is another one
    Object.keys(s).forEach(function (k) { if (s[k] == null) delete s[k]; });
    var C = inks(d, m, X); s.us = C.us; s.them = C.them; if (!s.us) delete s.us; if (!s.them) delete s.them;
    var g = G; if (g) (g.say = g.say || {})[kind] = { say: say, chat: chat };   // told once FM says it is on the screen
    return send({ show: s }, d, m, X).then(function (j) { if (g && !(j && j.ok)) delete g.say[kind]; return j; });
  }
  function post(o) {
    var job = line.then(function () { return fetch('/api/cast', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }); }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    line = job; return job;
  }
  function send(o, d, m, X) {
    return post(o).then(function (j) {
      try { var was = localStorage.getItem('yagobi.cast.on') || '', is = j && j.on || ''; if (was !== is) localStorage.setItem('yagobi.cast.on', is); } catch (e) { }   // for the cards that would tell the same (mod-fjcard.js leadOn)
      if (!j || j.on == null) { S.on = null; S.off = 1; return j; }
      S.on = {}; String(j.on).split(',').forEach(function (k) { if (k) S.on[k] = 1; }); S.off = Object.keys(S.on).some(function (k) { return k !== 'none' && k !== 'long'; }) ? 0 : 1;
      if (S.n != null && j.n > S.n && j.kind) {
        if (G) (G.up = G.up || {})[j.kind] = { at: Date.now(), w: j.w || [] };
        if (G) seen(j.kind, m, X);
        var q = G && G.say && G.say[j.kind];
        if (q) { delete G.say[j.kind]; if (q.say) X.say(q.say, m); if (q.chat) X.chat(q.chat); } else told(j.kind, j.w || [], d, m, X);
      }
      S.n = j.n || 0; return j;
    });
  }
  Y.mods.bcast = { tick: tick, _t: { sway: sway, flip: flip, range: range, point: point, inks: inks, race: race, compare: compare, near8: near8, clubs: clubs, josa: josa }, _s: S, _g: function () { return G; } };
})();
