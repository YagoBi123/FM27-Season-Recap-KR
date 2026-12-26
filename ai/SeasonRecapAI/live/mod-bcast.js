/* laliga-cast-v1 (jacob 12-26 "일곱 가지", "서로의 시너지가나게"): WHEN the broadcast graphics that need the page's figures come, and with what in them:
   흐름이 뒤집힌 순간 (flow), 추격 순위 탑 (tower), 기록 선 (race), 오늘의 맞대결 (duel), 승격 포인트 (point). The pictures are drawn inside FM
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
  // The points of this season against the same number of matches in earlier ones. seas: [{season, pts:[3, 0, 1 …]}], cur: the same for this season.
  function race(cur, seas, prev) {
    var n = cur.length, sum = function (a) { return a.slice(0, n).reduce(function (t, x) { return t + x; }, 0); }; if (n < 5) return null;
    var full = seas.filter(function (s) { return s.pts.length >= n; }), ly = full.filter(function (s) { return s.season === prev; })[0]; if (!ly) return null;
    var rows = [{ b: '올해 우리', v: sum(cur), on: 1 }, { b: '작년 우리', v: sum(ly.pts) }], best = full.filter(function (s) { return s !== ly; }).sort(function (a, b) { return sum(b.pts) - sum(a.pts); })[0];
    if (best) rows.push({ b: '우리 최고 시즌', v: Math.max(sum(best.pts), rows[1].v) });
    return { n: n, rows: rows, d: rows[0].v - rows[1].v };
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
    var m = d && d.liveMatch && d.liveMatch.match, now = Date.now();
    if (!d || !d.club || !m || m.home !== d.club && m.away !== d.club || !m.live) { G = null; return; }
    var id = X.id(m), mine = m.home === d.club;
    if (!G || G.id !== id || G.run !== (m.gcRun || '')) G = { id: id, run: m.gcRun || '', mine: mine, opp: mine ? m.away : m.home, flips: 0, tops: 0, points: {}, place: 0, at: now };
    if (now - S.at > (S.off ? 30000 : 2500)) { S.at = now; send({}, d, m, X); }
    if (!S.on || S.off) return;
    var q = G, min = X.minute(m), us = num(mine ? m.hs : m['as']), them = num(mine ? m['as'] : m.hs), L = X.mem(m), ht = half(m.period), ft = full(m);
    rates(d, m, X, q);
    if (!q.inked) { q.inked = 1; inks(d, m, X); }   // a crest needs a moment to load
    if (us == null || them == null || min == null) return;
    if (!ht && !ft && min <= 1 && us + them === 0 && S.on.duel && !q.duel) duel(d, m, X, q);
    if (!ht && !ft && L) {
      if (S.on.flow && min >= 21 && q.flips < 2 && min - (q.flipAt || -99) >= 20 && q.swayAt !== min) { q.swayAt = min; swing(d, m, X, q, L, min); }
      if (min >= 5 && X.league(d, m)) table(d, m, X, q, us, them, min);
    }
    if (ft && !q.race && S.on.race && X.league(d, m)) { q.race = 1; season(d, m, X, q, us, them); }
  }

  function rates(d, m, X, q) {
    var men = (q.mine ? m.hMen : m.aMen) || [], by = {}, out = {}, app = {}, n = 0; if (men.length < 11) return;
    // sent again when the names change: the first eleven here can be the one from before the user's own changes, and the new men then had no average
    var who = men.map(function (p) { return p && p.name || ''; }).sort().join('|'); if (q.rated === who) return; q.rated = who;
    (d.squad || []).forEach(function (p) { if (p && p.name && (!by[X.clean(p.name)] || +p.apps > +by[X.clean(p.name)].apps)) by[X.clean(p.name)] = p; });
    men.forEach(function (p) { var s = p && p.name && by[X.clean(p.name)]; if (!s) return; if (+s.rating > 0 && +s.apps > 0) { out[p.name] = +s.rating; n++; } else if (s.apps != null) app[p.name] = Math.max(0, +s.apps || 0); });
    if (n) post({ rat: out, app: app });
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

  // The live table: it has to hold for eight seconds, for other grounds move it too.
  function table(d, m, X, q, us, them, min) {
    var P = X.live(d, m, us, them), now = Date.now(); if (!P || !P.T || P.T.length < 6 || !P.me) return;
    var pos = P.me.pos, order = P.T.map(function (r) { return r.team; }), played = +P.me.played || 0;
    if (!q.place) { q.place = pos; q.order = order; }
    if (pos === q.place) { q.next = 0; if (now - (q.keptAt || 0) > 8000) { q.order = order; q.keptAt = now; } }
    else if (q.next !== pos) { q.next = pos; q.nextAt = now; }
    var moved = q.next && now - q.nextAt >= 8000, pt = S.on.point && min >= 70 ? promo(d, X, q, us, them) : null;
    if (moved && (played < 6 || q.tops >= 3 || now - (q.topAt || 0) < 90000)) { q.place = pos; q.order = order; q.next = 0; moved = false; }
    if (moved && S.on.tower && !X.rank()) {
      var i = P.T.indexOf(P.me), a = Math.max(0, Math.min(i - 1, P.T.length - 3)), up = pos < q.place, G2 = X.live(d, m, us + 1, them), then = G2 && G2.me ? G2.me.pos : 0;
      show('tower', q.id + '|' + (++q.tops), {
        rows: P.T.slice(a, a + 3).map(function (r, n, R) { var old = function (x) { return q.order.indexOf(x.team); }, was = R.filter(function (x) { return old(x) < old(r); }).length; return { a: String(r.pos), b: cut(X.clean(r.team), /[가-힣]/.test(X.clean(r.team)) ? 10 : 16), c: r === P.me ? r.points + '점' : r.points === P.me.points ? '동점' : (r.points > P.me.points ? '+' : '') + (r.points - P.me.points), w: r === P.me ? q.place - pos : 0, v: was, on: r === P.me ? 1 : 0, ink: r === P.me ? d.color : r === P.op ? inks(d, m, X).them : '' }; }),
        note: then && then < pos ? '한 골 더 넣으면 ' + then + '위' : up ? q.place + '위에서 ' + pos + '위로 올라왔어요' : q.place + '위에서 ' + pos + '위로 내려갔어요', wait: 60
      }, d, m, X, up ? '지금 이대로면 ' + pos + '위예요.' + (then && then < pos ? ' 한 골이면 ' + then + '위까지 가요.' : '') : pos + '위로 밀렸어요.' + (then && then < pos ? ' 한 골이면 다시 ' + then + '위예요.' : ''), up ? ['현재 ' + pos + '위 ㄷㄷ', '순위표 캡처 떠라'] : ['순위 내려간 거 실화냐', '한 골만 제발']);
      q.topAt = now; q.place = pos; q.order = order; q.next = 0;
    }
    if (pt && !q.points[pt.k]) {
      if (q.ptNext !== pt.k) { q.ptNext = pt.k; q.ptAt = now; if (!moved) return; }
      else if (now - q.ptAt < 8000 && !moved) return;
      q.points[pt.k] = 1; if (/1$/.test(pt.k)) q.points.near = 1;
      // The trophy of this competition stands in the band: the user's own pack, or the one we drew. None when it is about staying up.
      X.picture(/^(우승|승격)/.test(pt.title) && d.division ? '/img/trophy/' + encodeURIComponent(d.division) : '').then(function (cup) { show('point', q.id + '|' + pt.k, { title: pt.title, sub: pt.sub, mark: pt.bad ? 1 : null, img: cup ? { p: cup } : null, wait: 75 }, d, m, X, pt.bad ? '이대로 끝나면 안 돼요. 끝까지 한 골을 노려요.' : /^이대로/.test(pt.sub) ? pt.sub + '이에요. 끝까지 집중해요.' : '한 골이면 돼요. 끝까지 노려요.', pt.bad ? ['제발 한 골만', '여기서 끝낼 수는 없다'] : ['심장 터진다', /^이대로/.test(pt.sub) ? '제발 이대로 끝나라' : '제발 한 골만']); });
    }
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
    var cur = sort(H.cur.filter(function (g) { return String(g.date).slice(0, 10) < today; })).map(won), me = (d.table || []).filter(function (r) { return r.mine; })[0];
    if (!me || (+me.played || 0) !== cur.length && (+me.played || 0) !== cur.length + 1) return;   // our own record has gaps: no comparison
    cur.push(us > them ? 3 : us === them ? 1 : 0);
    var yr = function (s) { return +(/\d{4}/.exec(String(s || '')) || [0])[0]; }, keys = Object.keys(H.seas), prev = keys.filter(function (s) { return yr(s) === yr(d.season) - 1; })[0];
    var r = race(cur, keys.map(function (s) { return { season: s, pts: sort(H.seas[s]).map(won) }; }), prev); if (!r) return;
    var end = (d.seasonLines || []).filter(function (l) { return l && l.season === prev && l.club === d.club && l.points > 0; })[0];
    show('race', q.id, { title: r.n + '경기까지 모은 승점', rows: r.rows, mark: end ? end.points : null, tag: end ? '작년 최종 ' + end.points + '점' : '', wait: 90 }, d, m, X, '', r.d > 0 ? ['작년보다 승점 ' + r.d + '점 많음', '올해는 다르다'] : r.d < 0 ? ['작년 이맘때보다 ' + -r.d + '점 모자라네', '다음 경기 꼭 이기자'] : ['작년이랑 똑같네 ㅋㅋ']);
  }

  // Today's duel: two men when both have figures of this season, else the two clubs of the table.
  function duel(d, m, X, q) {
    var ours = ((q.mine ? m.hMen : m.aMen) || []).filter(Boolean), theirs = ((q.mine ? m.aMen : m.hMen) || []).filter(Boolean);
    var K = X.clean, known = [d.scouted, d.scoutSearch, d.scouting].some(function (L) { return (L || []).some(function (p) { return p && p.name && p.club && K(p.club) === K(q.opp); }); });
    // Nobody of theirs is known: two men can never be compared, and the clubs need no line-ups (FM gives those up to 15 s later, often too late).
    if ((ours.length < 11 || theirs.length < 11) && known && Date.now() - q.at < 10000) return;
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
        show('duel', q.id, { title: cut(u, 24), tag: short(d.club) + ' ' + JOB[ln(fit.a.s.pos)], sub: cut(o, 24), note: short(q.opp) + ' ' + JOB[ln(fit.b.s.pos)], mark: num(fit.a.p.no), at: num(fit.b.p.no), rows: fit.rows, img: pics(img), wait: 600 }, d, m, X, '오늘은 ' + josa(u, '과', '와') + ' ' + o + ' 쪽을 지켜봐요. 여기서 승부가 갈려요.', ['오늘 ' + u + ' 믿는다', o + ' 만만치 않은데']);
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

  // ---- FM showed one of its own: the 비서 and the chat go on with its story ----
  function told(kind, w, d, m, X) {
    var a = w[0] || '', b = w[1] || '';
    if (kind === 'path') X.say(josa(a, '이', '가') + ' 시작한 공이 ' + b + '초 만에 골이 됐어요. 패스가 좋았어요.', m), X.chat(['패스 ' + (w[2] || '') + '번에 끝 ㄷㄷ', a + ' 첫 패스 미쳤다', '교과서네 교과서']);
    else if (kind === 'xi' && a) X.say('오늘 선발은 ' + a + '예요.' + (b ? ' 요즘은 ' + b + ' 쪽 발끝이 제일 좋아요.' : ''), m);
    else if (kind === 'dir') X.say((a === '가운데' ? '가운데로' : a + '으로') + ' 가장 많이 갔어요. 상대가 그쪽을 막으면 반대쪽이 비어요.', m), X.chat([a + '만 파네 ㅋㅋ']);
    else if (kind === 'ring') X.chat(['오늘 ' + a + ' 폼 뭐냐', a + ' ' + b + ' ㄷㄷ']);
    else if (kind === 'over') X.say(a + '의 패스 하나가 상대 ' + (w[2] || '') + '명을 넘겼어요.', m), X.chat(['방금 ' + a + ' 패스 봤냐', '한 방에 ' + (w[2] || '') + '명 지웠네']);
    else if (kind === 'more') X.say(b ? a + '에 우리 선수가 더 많아요. 그쪽으로 계속 가면 좋겠어요.' : a + '이 비었어요. 그쪽으로 한 번 보내면 좋겠어요.', m), X.chat([b ? a + '으로 밀어붙여' : a + ' 비었다 ' + a]);
    else if (kind === 'count') X.chat(['뺏고 ' + a + '초 만에 슛 ㄷㄷ', '이게 역습이지']);
    else if (kind === 'turn') X.say('상대가 ' + b + (/[036]$/.test(b) ? '으로' : '로') + ' 바꿨어요. 우리 자리도 한번 봐요.', m), X.chat(['상대 전술 바꿨네']);
    else if (kind === 'after' && a !== '' && b !== '' && a !== b) X.say(+b > +a ? '바꾸기 전 10분은 슈팅 ' + a + '번, 바꾼 뒤 10분은 ' + b + '번이에요. 효과가 있어요.' : '바꾸기 전 10분은 슈팅 ' + a + '번, 바꾼 뒤 10분은 ' + b + '번이에요. 한 번 더 손봐도 좋겠어요.', m);
    else if (kind === 'tail') X.chat([a + ' ' + b + 'm 킥 봤냐']);
  }

  // ---- sending: one after the other, so a tower and its promotion line arrive in that order ----
  // The two colours: FM's, or the crest's when FM names none (12-26: Ipswich came out pink beside a red Leyton); never two alike.
  function inks(d, m, X) {
    var home = !G || G.mine, of = function (side) { return m[side === 'home' ? 'hcol' : 'acol'] || X.ink && X.ink(d, m, side) || ''; }, us = of(home ? 'home' : 'away'), them = of(home ? 'away' : 'home');
    return { us: us, them: us && them && alike(us, them) ? alike(us, '#aab4c6') ? '#3f4a63' : '#aab4c6' : them };
  }
  function alike(a, b) { var p = function (c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }, x = p(a), y = p(b); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]) < 110; }
  function show(kind, id, s, d, m, X, say, chat) {
    s.key = kind + '|' + id + (m.gcRun ? '|' + m.gcRun : ''); s.kind = kind;   // the same match played again after loading is another one
    Object.keys(s).forEach(function (k) { if (s[k] == null) delete s[k]; });
    var C = inks(d, m, X); s.us = C.us; s.them = C.them; if (!s.us) delete s.us; if (!s.them) delete s.them;
    var g = G; if (g) (g.say = g.say || {})[kind] = { say: say, chat: chat };   // told once FM says it is on the screen
    send({ show: s }, d, m, X).then(function (j) { if (g && !(j && j.ok)) delete g.say[kind]; });
  }
  function post(o) {
    var job = line.then(function () { return fetch('/api/cast', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }); }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    line = job; return job;
  }
  function send(o, d, m, X) {
    return post(o).then(function (j) {
      if (!j || j.on == null) { S.on = null; S.off = 1; return j; }
      S.on = {}; String(j.on).split(',').forEach(function (k) { if (k) S.on[k] = 1; }); S.off = Object.keys(S.on).some(function (k) { return k !== 'none' && k !== 'long'; }) ? 0 : 1;
      if (S.n != null && j.n > S.n && j.kind) {
        var q = G && G.say && G.say[j.kind];
        if (q) { delete G.say[j.kind]; if (q.say) X.say(q.say, m); if (q.chat) X.chat(q.chat); } else told(j.kind, j.w || [], d, m, X);
      }
      S.n = j.n || 0; return j;
    });
  }
  Y.mods.bcast = { tick: tick, _t: { sway: sway, flip: flip, range: range, point: point, inks: inks, race: race, compare: compare, clubs: clubs, josa: josa }, _s: S, _g: function () { return G; } };
})();
