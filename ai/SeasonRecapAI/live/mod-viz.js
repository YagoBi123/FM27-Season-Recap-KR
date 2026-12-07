/* 야고비 6 — 🗺️ 경기 지도 (mod-viz.js · viz-v2)
   jacob 12-07 22:01 KST "1,2,3우선 좋다 다듬어서 넣자" · 22:04 "공격시위치 수비시위치 / 그럼 전술만들때나 끝나고 보고서에" ·
   22:22 "패스맵은 굵기보다 색상이 다르게" · 22:23 "저런 정보들이 나오니까 더 발전시킬부분들은 발전시키고".
   v2 = Fable 검수 (plugin-ideas/fable/검수-결과.md) 반영: 선발만으로 모양, 쉬운 말 해설, 탭 한 줄, 세로 그림(포메이션 카드와 같은 방향),
   계획 위에 실제 겹치기, 미터 숫자 세 개, 패스 3색 + 외로웠던 선수, 골 지도 반쪽 두 개 + 시즌별 보관, 경기 중 계산 초당 ~3번.

   One calculator, four places that never repeat each other:
   · 매치센터 › 지난 경기 리포트, under 📊 경기 기록: one card, one tab row 계획 · 공격 때 · 수비 때 · 패스 연결
     (계획 = the existing 🧩 포메이션 · 패스 card; 패스 연결 only when FM's analysis gave the links).
   · 전술 연구실 › 🔬 실전 검증: one fold, the same numbers added up over the last matches with this shape + 평소와 비교.
   · 매치센터 › 다음 경기 › 🔍 상대 분석: one line, where this opponent went for us last time (oppLine).
   · 기록실 › 팀 기록: ⚽ 시즌 골 지도 (two half pitches).
   Where the numbers come from (src):
   · 'fm' — FM's own post-match analysis (DataHubVisualisations › Home/AwayAveragePositionMap In/OutOfPossession,
     Home/AwayPassMap PassCombinations · PassCompletionData; 6 thread probe 12-07), put in with put() by the DLL once the PC
     check reads the values. Record: { id, date, opp, home, club, season, form, src:'fm', gk:<shirt>, len, wid,
     pos: { all|att|def|pas: [[shirt, name, x, y, minutes, starter 1|0]] }, links: [[fromShirt, toShirt, value]], lk: 'r' (value = FM's 0–1 colour scale,
     no counts in FM), pt: { shirt: [passes involved, completion %] }, zones: { us: [def, mid, final third completed] } }
     The DLL hands FM's raw numbers to putFm(d, raw, meta) — fromFm() turns them into this record (shape written next to it).
     x 0..1 toward the goal we attack, y 0..1 with our left at 0 (else my: 1). With it, the 2D numbers are not used for places.
   · '2d' — only when FM's are missing: the 2D frames the 🏟️ 2D 경기장 already reads (/api/pitch), added up ~3 times a second.
     Shown only after 20 minutes of pictures, without shape names (the clips are mostly chances and corners). Goals (where
     the ball was struck) and the attack-side counts come from here either way.
   Stores (this browser only): careerKey 'viz' = { m: { <match id>: record } } (60 matches), 'vizi' = the ids (app.js checks it
   before loading this file), 'vizg' = { <season>: [goals] } (kept whole, ~20 bytes a goal). Writes nothing to FM. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.viz) return;
  var esc = Y.esc;
  var KEEP = 60, NEAR = 0.02, HOLD = 3000, STEP = 1000, TICK = 300, MIN2D = 1200;
  function cn(n) { try { return Y.cleanName(n); } catch (e) { return String(n || ''); } }
  function ln(n) { try { return Y.lastName(cn(n)); } catch (e) { var p = cn(n).split(' '); return p[p.length - 1]; } }
  function key(d, w) { return Y.careerKey(d, w); }
  function load(d) { var S = null; try { S = Y.loadJson(key(d, 'viz'), null); } catch (e) { } if (!S || typeof S !== 'object' || !S.m) S = { v: 2, m: {} }; return S; }
  function store(d, S) {
    var ids = Object.keys(S.m).sort(function (a, b) { return String(S.m[a].date || '').localeCompare(String(S.m[b].date || '')); });
    while (ids.length > KEEP) { delete S.m[ids.shift()]; }
    try { Y.saveJson(key(d, 'viz'), S); Y.saveJson(key(d, 'vizi'), ids); } catch (e) { }
  }
  var MEM = { k: '', S: null };
  function get(d) { var k = key(d, 'viz'); if (MEM.k !== k || !MEM.S) { MEM.k = k; MEM.S = load(d); } return MEM.S; }
  function rec(d, id) { var S = get(d); return S.m[id] || null; }
  function minOf(t) { var m = /^(\d+)/.exec(String(t || '')); return m ? +m[1] + (/:/.test(String(t)) ? 1 : 0) : null; }
  function usable(r) { return r && r.pos && (r.src === 'fm' || (r.secs || 0) >= MIN2D); }

  // ── live: add up the frames the 2D pitch receives ──────────────────────────────────────────────
  var L = null;
  function mid(m) { return [m.date || '', m.home || '', m.away || ''].join('|'); }
  function startLive(m, d) {
    var mine = m.mineHome != null ? (m.mineHome ? 'h' : 'a') : (d && m.home === d.club ? 'h' : 'a');
    L = { id: mid(m), m: m, side: mine, P: {}, n: 0, last: 0, tick: 0, own: null, ownAt: 0, ring: [], dir: { us: [0, 0, 0], op: [0, 0, 0] }, pend: [], goals: [], gseq: 0, hs: +m.hs || 0, as: +m['as'] || 0, flip: null, gk: null, t0: Date.now() };
  }
  function men(m, s) { var by = {}; ((s === 'h' ? m.hMen : m.aMen) || []).forEach(function (x) { if (x && x.no != null) by[x.no] = x; }); return by; }
  // f: one frame as /api/pitch gives it (p: [entity, index, shirt, x, y, rot, sub, kitBg, kitFg], b: [x, y, h]);
  // T: the pitch's sides ({ by: entity → 'h'|'a', kit }); norm: the pitch's own scale → 0..1.
  function feed(f, m, T, norm, d) {
    try {
      if (!f || !f.p || !m || !T || !T.by || !m.live || m.done) { if (L && m && m.done) finish(d); return; }   // half-time and pauses keep adding to the same match
      if (!L || L.id !== mid(m)) { if (L) finish(d); startLive(m, d); }
      L.m = m;
      var now = Date.now(), us = L.side, them = us === 'h' ? 'a' : 'h';
      // score moved: a goal is waiting to be shown (FM moves the score ~10 s before its clip shows it)
      var hs = +m.hs || 0, as = +m['as'] || 0;
      if (hs > L.hs) L.pend.push({ s: 'h', at: now, t: minOf(m.time) });
      if (as > L.as) L.pend.push({ s: 'a', at: now, t: minOf(m.time) });
      L.hs = hs; L.as = as;
      // Fable: ~10 frames a second → the full pass runs ~3 times a second; between, only a goal being waited for looks at the ball
      if (now - L.tick < TICK) { if (L.pend.length && f.b && L.flip != null) { var bq = norm(+f.b[0], +f.b[1]); if (bq) { if (L.flip) bq = [1 - bq[0], 1 - bq[1]]; L.ring.push({ at: now, x: bq[0], y: bq[1], tk: null }); goalCheck(now); } } return; }
      L.tick = now;
      var pl = [], gk = null, kit = T.kit && T.kit[us];
      for (var i = 0; i < f.p.length; i++) {
        var p = f.p[i]; if (p[6] === 1) continue;   // the bench row
        var s = T.by[p[0]]; if (!s) continue;
        var q = norm(+p[3], +p[4]); if (!q || isNaN(q[0]) || isNaN(q[1])) continue;
        var o = { e: p[0], no: p[2], s: s, x: q[0], y: q[1] }; pl.push(o);
        if (s === us && kit && p[7] !== kit.bg) gk = o;
      }
      if (pl.length < 14) return;
      // our side attacks left → right: turn the picture when our keeper stands in the right half. No keeper found yet → nothing is
      // counted (else the two halves mix into one middle blob, Fable ①-8).
      if (gk) { L.flip = gk.x > 0.5; L.gk = gk.no; }
      if (L.flip == null) return;
      var flip = L.flip;
      pl.forEach(function (o) { if (flip) { o.x = 1 - o.x; o.y = 1 - o.y; } });
      var b = f.b ? norm(+f.b[0], +f.b[1]) : null; if (b && flip) b = [1 - b[0], 1 - b[1]];
      if (b) {
        var best = null, bd = 9; pl.forEach(function (o) { var dd = Math.hypot(o.x - b[0], (o.y - b[1]) * 0.65); if (dd < bd) { bd = dd; best = o; } });
        if (best && bd < NEAR) { L.own = best.s; L.ownAt = now; }
        else if (now - L.ownAt > HOLD) L.own = null;
        L.ring.push({ at: now, x: b[0], y: b[1], tk: best && bd < NEAR ? best.s : null }); if (L.ring.length > 60) L.ring.splice(0, L.ring.length - 60);
        goalCheck(now);
      }
      if (now - L.last < STEP) return;
      L.last = now; L.n++;
      var ph = L.own === us ? 'a' : L.own === them ? 'd' : '';
      var by = men(m, us);
      pl.forEach(function (o) {
        if (o.s !== us) return;
        var k = o.no != null ? String(o.no) : 'e' + o.e, P = L.P[k] || (L.P[k] = { no: o.no, nm: by[o.no] ? by[o.no].name : '', st: by[o.no] && +by[o.no].on > 0 ? 0 : 1, n: 0, x: 0, y: 0, an: 0, ax: 0, ay: 0, dn: 0, dx: 0, dy: 0 });
        if (!P.nm && by[o.no]) { P.nm = by[o.no].name; P.st = +by[o.no].on > 0 ? 0 : 1; }
        P.n++; P.x += o.x; P.y += o.y;
        if (ph === 'a') { P.an++; P.ax += o.x; P.ay += o.y; } else if (ph === 'd') { P.dn++; P.dx += o.x; P.dy += o.y; }
      });
      if (b && ph === 'a' && b[0] > 0.5) L.dir.us[b[1] < 1 / 3 ? 0 : b[1] < 2 / 3 ? 1 : 2]++;
      if (b && ph === 'd' && b[0] < 0.5) L.dir.op[b[1] < 1 / 3 ? 0 : b[1] < 2 / 3 ? 1 : 2]++;
    } catch (e) { }
  }
  // A goal the score already showed: when the ball reaches the goal, the last touch by the scoring side is the shot. No touch by
  // the scoring side in the last 9 s (an own goal, or the clip missed it) → counted, not drawn.
  function goalCheck(now) {
    if (!L.pend.length) return;
    var g = L.pend[0], us = L.side, R = L.ring, last = R[R.length - 1];
    if (now - g.at > 40000) { L.pend.shift(); L.goals.push({ k: ++L.gseq, us: g.s === us ? 1 : 0, t: g.t, x: null, y: null }); return; }
    var toR = g.s === us;   // in our turned picture we score at x = 1, they at x = 0
    if (!last || !(toR ? last.x > 0.985 : last.x < 0.015) || Math.abs(last.y - 0.5) > 0.12) return;
    var shot = null, side = toR ? us : (us === 'h' ? 'a' : 'h');
    for (var i = R.length - 2; i >= 0 && now - R[i].at < 9000; i--) { if (R[i].tk) { if (R[i].tk === side) shot = R[i]; break; } }
    L.pend.shift();
    L.goals.push({ k: ++L.gseq, us: toR ? 1 : 0, t: g.t, x: shot ? +shot.x.toFixed(3) : null, y: shot ? +shot.y.toFixed(3) : null });
  }
  function finish(d) {
    var X = L; L = null; if (!X) return;
    X.pend.forEach(function (g) { X.goals.push({ k: ++X.gseq, us: g.s === X.side ? 1 : 0, t: g.t, x: null, y: null }); });
    d = d || (Y.data && Y.data()) || null; if (!d) return;
    var m = X.m, id = X.id;
    putGoals(d, d.season || '', id, X.t0, X.goals, X.side === 'h' ? m.away : m.home, String(m.date || '').slice(0, 10));
    if (X.n < 60) return;   // under a minute of pictures: nothing worth a map
    var avg = function (P, k) { var n = k ? P[k + 'n'] : P.n, x = k ? P[k + 'x'] : P.x, y = k ? P[k + 'y'] : P.y; return n >= 5 ? [P.no, P.nm, +(x / n).toFixed(3), +(y / n).toFixed(3), n, P.st] : null; };
    var L3 = function (k) { return Object.keys(X.P).map(function (q) { return avg(X.P[q], k); }).filter(Boolean); };
    var r = { id: id, date: String(m.date || '').slice(0, 10), opp: X.side === 'h' ? m.away : m.home, home: X.side === 'h', club: d.club || '', season: d.season || '',
      form: d.formation || '', src: '2d', secs: X.n, gk: X.gk, pos: { all: L3(''), att: L3('a'), def: L3('d') }, dir: X.dir };
    r.my = mirrorY(d, r.pos.all);
    var o = rec(d, id); if (o && o.src === '2d' && o.secs) r = merge(o, r);   // Yagobi restarted mid-match: both parts count
    put(d, id, r);
  }
  function merge(o, r) {
    ['all', 'att', 'def'].forEach(function (k) {
      var by = {}; (o.pos[k] || []).concat(r.pos[k] || []).forEach(function (p) { var q = by[p[0]]; if (!q) { by[p[0]] = p.slice(); return; } var n = q[4] + p[4]; q[2] = +((q[2] * q[4] + p[2] * p[4]) / n).toFixed(3); q[3] = +((q[3] * q[4] + p[3] * p[4]) / n).toFixed(3); q[4] = n; if (!q[1]) q[1] = p[1]; });
      r.pos[k] = Object.keys(by).map(function (x) { return by[x]; });
    });
    ['us', 'op'].forEach(function (k) { for (var i = 0; i < 3; i++) r.dir[k][i] += (o.dir && o.dir[k] ? +o.dir[k][i] || 0 : 0); });
    r.secs += o.secs; if (r.gk == null) r.gk = o.gk; return r;
  }
  // Goals by season, kept whole (Fable ③-3: 60 matches can be shorter than a season). Each goal keeps its match and its own number,
  // so two goals in the same minute both stay (③-4).
  function putGoals(d, season, id, t0, G, opp, date) {
    if (!G || !G.length) return;
    var k = key(d, 'vizg'), A = null; try { A = Y.loadJson(k, null); } catch (e) { } if (!A || typeof A !== 'object') A = {};
    var L0 = A[season] || (A[season] = []), seen = {};
    L0.forEach(function (g) { seen[g.id + '#' + g.k] = 1; });
    G.forEach(function (g) { var kk = (t0 || 0) + '.' + g.k; if (seen[id + '#' + kk]) return; L0.push({ id: id, k: kk, club: d.club || '', us: g.us, t: g.t, x: g.x, y: g.y, opp: opp, date: date }); });
    try { Y.saveJson(k, A); } catch (e) { }
  }
  // Left and right: the line-up's sides (LB, LW, ML … vs …R). When our left-siders stand lower on the turned picture, the map is mirrored.
  function mirrorY(d, all) {
    var lu = (d && d.lineup) || [], side = {};
    lu.forEach(function (x) { if (!x || !x.name) return; var p = String(x.raw || x.pos || '').toUpperCase().replace(/[^A-Z]/g, ''); if (/^L[A-Z]|[A-Z]L$/.test(p)) side[cn(x.name)] = -1; else if (/^R[A-Z]|[A-Z]R$/.test(p)) side[cn(x.name)] = 1; });
    var l = 0, ln0 = 0, r = 0, rn = 0;
    all.forEach(function (a) { var s = side[cn(a[1])]; if (s === -1) { l += a[3]; ln0++; } else if (s === 1) { r += a[3]; rn++; } });
    if (!ln0 || !rn) return 0;
    return l / ln0 > r / rn ? 1 : 0;   // on the map our left side is at small y
  }
  // Put a record in (also the door for FM's own post-match numbers: src 'fm' wins over '2d').
  function put(d, id, r) {
    if (!d || !id || !r) return false;
    var S = get(d), o = S.m[id];
    if (o && o.src === 'fm' && r.src !== 'fm') return false;
    if (o && r.src === 'fm' && !r.dir && o.dir) r.dir = o.dir;   // FM's analysis has no attack sides; the 2D ones stay
    S.m[id] = r; store(d, S); return true;
  }
  // FM's own post-match analysis → a record (PC probe round 3, 12-07: readable from LastFixture without opening FM's screen).
  // raw (sent by the DLL, read on FM's UI thread only): { len, wid, us|op: { all|att|def: [[shirt, name, X, Y]],
  //   pass: [[shirt, name, X, Y, totalPasses, completion%, [[partnerName, scale0to1], …]]], thirds: [def, mid, final] } }
  // X/Y = FM's metres from the centre spot, each team in its own frame: +Y toward the goal it attacks, +X its right.
  // Names may be FM link strings ("\x01<id>\x02Name\x01"): the shown name is the part after \x02; partners are matched on the raw string.
  function fmName(s) { s = String(s == null ? '' : s); var i = s.indexOf('\x02'); if (i >= 0) s = s.slice(i + 1); return s.replace(/[\x00-\x1f]/g, '').trim(); }
  function fromFm(d, raw, meta) {
    var u = raw && raw.us; if (!u || !u.all || u.all.length < 7) return null;
    var len = +raw.len || 105, wid = +raw.wid || 68, cl = function (v) { return Math.max(0, Math.min(1, v)); };
    var pt = function (a) { return [+a[0], fmName(a[1]), +cl((+a[3] + len / 2) / len).toFixed(3), +cl((+a[2] + wid / 2) / wid).toFixed(3), 90, 1]; };
    var L = function (k) { return (u[k] || []).filter(function (a) { return a && a[0] != null && isFinite(+a[2]) && isFinite(+a[3]); }).map(pt); };
    var r = { id: meta.id, date: meta.date || '', opp: meta.opp || '', home: !!meta.home, club: meta.club || (d && d.club) || '', season: meta.season || '', form: meta.form || '',
      src: 'fm', len: len, wid: wid, pos: { all: L('all'), att: L('att'), def: L('def') }, dir: null, secs: 0 };
    var g = null; r.pos.all.forEach(function (a) { if (!g || a[2] < g[2]) g = a; }); r.gk = g ? g[0] : null;
    if (u.pass && u.pass.length) {
      var no = {}; u.pass.forEach(function (a) { no[String(a[1])] = +a[0]; no[fmName(a[1])] = +a[0]; });
      r.pos.pas = u.pass.map(pt); r.pt = {}; r.links = []; r.lk = 'r';
      u.pass.forEach(function (a) { r.pt[+a[0]] = [+a[4] || 0, +a[5] || 0]; (a[6] || []).forEach(function (c) { var b = no[String(c[0])]; if (b == null) b = no[fmName(c[0])]; if (b == null || b === +a[0]) return; r.links.push([+a[0], b, +(+c[1] || 0).toFixed(3)]); }); });
    }
    if (u.thirds && u.thirds.length === 3) r.zones = { us: u.thirds.map(function (v) { return +v || 0; }) };
    r.my = mirrorY(d, r.pos.all);   // safety net only: FM's frame already has our left at −X
    return r;
  }
  function putFm(d, raw, meta) { var r = fromFm(d, raw, meta || {}); return r && meta && meta.id ? put(d, meta.id, r) : false; }

  // ── numbers for the screens (one calculator) ───────────────────────────────────────────────────
  function Yv(r, y) { return r.my ? 1 - y : y; }
  // The starting eleven (or what is left of it after a red card) make the shape; subs come back separately, drawn faint.
  function players(r, ph) {
    var L0 = ((r.pos && r.pos[ph]) || []).map(function (a) { return { no: a[0], nm: a[1], x: a[2], y: Yv(r, a[3]), n: a[4], st: a[5] == null ? null : +a[5] }; });
    var known = L0.some(function (q) { return q.st != null; });
    var st = known ? L0.filter(function (q) { return q.st === 1; }) : L0.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 11);
    var sub = known ? L0.filter(function (q) { return q.st === 0; }) : L0.slice().sort(function (a, b) { return b.n - a.n; }).slice(11);
    st.slice(11).forEach(function (q) { sub.push(q); }); st = st.slice(0, 11);
    return { st: st, sub: sub };
  }
  function gkOf(r, P) { var g = null; if (r.gk != null) P.forEach(function (q) { if (q.no === r.gk) g = q; }); if (!g) P.forEach(function (q) { if (!g || q.x < g.x) g = q; }); return g; }
  function outfield(r, P) { var g = gkOf(r, P); return P.filter(function (q) { return q !== g; }); }
  // Lines from back to front. FM's averages sit close together (a whole match, both halves), so there the planned shape's
  // counts split the men from back to front (probe round 3: Blackburn's back four came out as the deepest four). The 2D
  // picture uses gaps of 6% of the length (at most 4 lines), and the plan only when no gap is clear.
  function byPlan(r, out) {
    var c = plan(r).split('-').map(Number); if (c.length < 3 || c.reduce(function (t, v) { return t + v; }, 0) !== out.length) return null;
    // who is in which line comes from the out-of-possession picture (a full-back stays a defender when he pushes on)
    var ref = r.pos && r.pos.def ? outfield(r, players(r, 'def').st).sort(function (a, b) { return a.x - b.x; }) : [], li = {}, k = 0;
    if (ref.length === out.length) c.forEach(function (v, i) { for (var j = 0; j < v; j++) li[ref[k++].no] = i; });
    if (!out.every(function (q) { return li[q.no] != null; })) { li = {}; k = 0; c.forEach(function (v, i) { for (var j = 0; j < v; j++) li[out[k++].no] = i; }); }
    var lines = c.map(function () { return []; }); out.forEach(function (q) { lines[li[q.no]].push(q); }); lines.plan = 1; return lines;
  }
  function linesOf(r, P) {
    var out = outfield(r, P).sort(function (a, b) { return a.x - b.x; });
    if (out.length < 7) return null;
    if (r.src === 'fm') { var bp = byPlan(r, out); if (bp) return bp; }
    var G = []; for (var i = 1; i < out.length; i++) G.push({ i: i, g: out[i].x - out[i - 1].x });
    var cut = G.filter(function (g) { return g.g >= 0.06; }).sort(function (a, b) { return b.g - a.g; }).slice(0, 3).map(function (g) { return g.i; }).sort(function (a, b) { return a - b; });
    if (!cut.length) return byPlan(r, out);
    var lines = [], from = 0; cut.concat([out.length]).forEach(function (c) { lines.push(out.slice(from, c)); from = c; });
    return lines;
  }
  function shapeOf(r, P) { var Ls = linesOf(r, P); return Ls ? Ls.map(function (l) { return l.length; }).join('-') : ''; }
  // Shape names only where everyone knows them (Fable ①-2); otherwise the plain sentence carries it.
  var KNOWN = ['4-4-2', '4-3-3', '4-2-3-1', '4-1-4-1', '4-5-1', '4-4-1-1', '4-3-1-2', '4-1-2-1-2', '3-5-2', '3-4-3', '3-4-2-1', '3-4-1-2', '5-3-2', '5-4-1', '5-2-3', '4-2-4', '3-6-1', '2-3-5', '3-2-5', '3-2-4-1'];
  function niceShape(r, P) { if (r.src !== 'fm') return ''; var Ls = linesOf(r, P); if (!Ls || Ls.plan) return ''; var s = shapeOf(r, P); return KNOWN.indexOf(s) >= 0 ? s : ''; }
  // Three plain numbers in metres (FM gives the pitch size; 105 × 68 otherwise): back-line height, width, length.
  function meters(r, P) {
    var Ls = linesOf(r, P), out = outfield(r, P); if (!Ls || out.length < 7) return null;
    var len = +r.len || 105, wid = +r.wid || 68, back = Ls[0], xs = out.map(function (q) { return q.x; }), ys = out.map(function (q) { return q.y; });
    var bx = back.reduce(function (t, q) { return t + q.x; }, 0) / back.length;
    return { line: Math.round(bx * len), width: Math.round((Math.max.apply(null, ys) - Math.min.apply(null, ys)) * wid), length: Math.round((Math.max.apply(null, xs) - bx) * len) };
  }
  // 평소: the same numbers over this club's other matches (3 or more), FM's and long 2D ones.
  function usual(d, r, ph) {
    var S = get(d), A = { line: 0, width: 0, length: 0, n: 0 };
    Object.keys(S.m).forEach(function (k) { var o = S.m[k]; if (!o || o === r || o.id === r.id || o.club !== d.club || !usable(o) || o.src !== r.src) return; var M = meters(o, players(o, ph).st); if (!M) return; A.line += M.line; A.width += M.width; A.length += M.length; A.n++; });
    return A.n >= 3 ? { line: A.line / A.n, width: A.width / A.n, length: A.length / A.n, n: A.n } : null;
  }
  function chips(M, U, ph) {
    if (!M) return '';
    var c = function (lab, v, u, hint) { var df = u ? Math.round(v - u) : null; return '<span class="vz-c" title="' + esc(hint) + '"><small>' + lab + '</small><b>' + v + ' m</b>' + (df && Math.abs(df) >= 2 ? '<em>평소보다 ' + (df > 0 ? '+' : '') + df + ' m</em>' : '') + '</span>'; };
    return '<div class="vz-cs">' + c(ph === 'def' ? '수비 줄 높이' : '맨 뒤 줄 높이', M.line, U && U.line, '우리 골라인에서 맨 뒤 줄까지') + c('좌우 폭', M.width, U && U.width, '가장 왼쪽 선수 ~ 가장 오른쪽 선수 (골키퍼 빼고)') + c('앞뒤 길이', M.length, U && U.length, '맨 뒤 줄 ~ 가장 앞 선수') + '</div>';
  }
  function dirPct(a) { var t = (a[0] || 0) + (a[1] || 0) + (a[2] || 0); return t < 8 ? null : a.map(function (v) { return Math.round(v / t * 100); }); }
  function dirOf(r) { var u = r.dir ? r.dir.us.slice() : [0, 0, 0], o = r.dir ? r.dir.op.slice() : [0, 0, 0]; if (r.my) { u.reverse(); o.reverse(); } return { us: dirPct(u), op: dirPct(o) }; }
  function plan(r) { var f = String(r.form || '').match(/\d(?:\s*-\s*\d){2,4}/); return f ? f[0].replace(/\s+/g, '') : ''; }
  // ── plain words (Fable ①-2): what moved, said the way a coach says it; shape names only when everyone knows them ──
  function kOf(q) { return q.nm ? cn(q.nm) : '#' + q.no; }
  function byNm(P) { var A = {}; P.forEach(function (q) { A[kOf(q)] = q; }); return A; }
  function wideBacks(r, D) { var Ls = linesOf(r, D); if (!Ls || Ls[0].length < 3) return []; var b = Ls[0].slice().sort(function (a, c) { return a.y - c.y; }); return [b[0], b[b.length - 1]]; }
  function sayOf(d, r, ph) {
    var A = players(r, 'att').st, D = players(r, 'def').st; if (A.length < 7 || D.length < 7) return '';
    var a = byNm(A), dd = byNm(D), out = [], nm = function (q) { return esc(ln(q.nm) || '#' + q.no); };
    var mids = linesOf(r, A), midX = mids && mids.length >= 3 ? mids[1].reduce(function (t, q) { return t + q.x; }, 0) / mids[1].length : 0.45;
    var cbx = (function () { var Ls = linesOf(r, D); if (!Ls) return 0.2; return Ls[0].reduce(function (t, q) { return t + q.x; }, 0) / Ls[0].length; })();
    if (ph === 'att') {
      var wb = wideBacks(r, D).map(function (q) { return { d: q, a: a[kOf(q)] }; }).filter(function (o) { return o.a; });
      var up = wb.filter(function (o) { return o.a.x - o.d.x >= 0.15; });
      if (up.length === 2) out.push('공을 가지면 양쪽 풀백이 ' + (Math.min(up[0].a.x, up[1].a.x) >= midX - 0.05 ? '미드필더 줄까지' : '높이') + ' 올라갔어요.');
      else if (up.length === 1) out.push((up[0].d.y < 0.5 ? '왼쪽' : '오른쪽') + ' 풀백 ' + nm(up[0].a) + ' 선수만 높이 올라갔어요.');
      wb.forEach(function (o) { if (out.length < 2 && Math.abs(o.d.y - 0.5) - Math.abs(o.a.y - 0.5) >= 0.12) out.push(nm(o.a) + ' 선수가 안쪽으로 들어왔어요.'); });
      if (out.length < 2) D.forEach(function (q) { var x = a[kOf(q)]; if (!x || out.length >= 2) return; if (q.x > cbx + 0.08 && x.x < cbx + 0.05 && Math.abs(x.y - 0.5) < 0.2) out.push(nm(x) + ' 선수가 수비수 사이로 내려왔어요.'); });
      if (out.length < 2) A.forEach(function (q) { if (out.length >= 2) return; var x = dd[kOf(q)]; if (x && x.x > 0.5 && Math.abs(x.y - 0.5) > 0.3 && Math.abs(x.y - 0.5) - Math.abs(q.y - 0.5) >= 0.14) out.push(nm(q) + ' 선수가 측면에서 안쪽으로 좁혀 들어왔어요.'); });
      if (!out.length) out.push('공을 가져도 자리를 크게 바꾸지 않았어요.');
    } else {
      var M = meters(r, D); if (M) out.push('공이 없으면 수비 줄이 우리 골에서 ' + M.line + ' m 지점에 섰어요.');
      A.forEach(function (q) { if (out.length >= 2) return; var x = dd[kOf(q)]; if (x && q.x > 0.55 && Math.abs(q.y - 0.5) > 0.25 && q.x - x.x >= 0.15) out.push(nm(q) + ' 선수가 미드필더 줄까지 내려와 막았어요.'); });
    }
    var P = ph === 'att' ? A : D, ns = niceShape(r, P);
    return out.join(' ') + (ns ? ' <span class="vz-tag">' + (ph === 'att' ? '공 가졌을 때 ' : '공 없을 때 ') + esc(ns) + '</span>' : '');
  }

  // ── drawing: upright pitch (attack upward), as the 🧩 포메이션 card draws it (Fable ①-4) ─────────────
  var PW = 340, PH = 500;
  function sx(y) { return 14 + y * (PW - 28); }
  function sy(x) { return 12 + (1 - x) * (PH - 24); }
  function lines(W, H, half) {
    var a = 'class="vz-l"', s = '<rect x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '" ' + a + '/>', FH = half ? H * 2 : H;
    var bw = W * 0.592, bh = FH * 0.157, sw = W * 0.266, sh = FH * 0.052;
    var box = function (y, h, w) { return '<rect x="' + ((W - w) / 2).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" ' + a + '/>'; };
    s += box(1, bh, bw) + box(1, sh, sw);
    if (half) { var rr = FH * 0.087; s += '<path d="M' + (W / 2 - rr).toFixed(1) + ' ' + (H - 1) + ' A' + rr.toFixed(1) + ' ' + rr.toFixed(1) + ' 0 0 1 ' + (W / 2 + rr).toFixed(1) + ' ' + (H - 1) + '" ' + a + '/>'; }
    else { s += '<line x1="0" y1="' + H / 2 + '" x2="' + W + '" y2="' + H / 2 + '" ' + a + '/><circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + (H * 0.087).toFixed(1) + '" ' + a + '/>' + box(H - 1 - bh, bh, bw) + box(H - 1 - sh, sh, sw); }
    return s;
  }
  // name tags step aside when two would touch, and stay inside the pitch (Fable ①-6)
  // Names go under the dot, else above, else further down or beside it: never on another name or another man's dot.
  function tags(D) {
    var placed = [];
    D.slice().sort(function (a, b) { return a.Y - b.Y || a.X - b.X; }).forEach(function (q) {
      var w = Math.min(10, q.t.length) * 6.4 + 6, cx = function (x) { return Math.max(w / 2 + 2, Math.min(PW - w / 2 - 2, x)); };
      var hit = function (tx, y) { return placed.some(function (p) { return Math.abs(p.x - tx) < (p.w + w) / 2 && Math.abs(p.y - y) < 12; })
        || D.some(function (o) { return o !== q && Math.abs(o.X - tx) < w / 2 + 9 && Math.abs(o.Y - (y - 4)) < 15; }); };
      var opts = [[q.X, q.Y + 25], [q.X, q.Y - 17], [q.X, q.Y + 37], [q.X + w / 2 + 14, q.Y + 4], [q.X - w / 2 - 14, q.Y + 4]], pick = null;
      for (var i = 0; i < opts.length && !pick; i++) { var tx = cx(opts[i][0]); if (!hit(tx, opts[i][1])) pick = [tx, opts[i][1]]; }
      if (!pick) pick = [cx(q.X), q.Y + 25];
      placed.push({ x: pick[0], y: pick[1], w: w }); q.tx = pick[0]; q.ty = Math.min(PH - 4, pick[1]);
    });
  }

  function pitch(P, opt) {
    opt = opt || {};
    var small = !!opt.small, ring = '', links = opt.links || '', D = P.map(function (q) { return { q: q, X: sx(q.y), Y: sy(q.x), t: ln(q.nm) || '' }; });
    if (opt.plan) {   // 계획 위에 실제 겹치기: the planned place as a dashed ring, a thin line to where he really stood
      var at = {}; P.forEach(function (q) { if (!q.sub) at[cn(q.nm)] = q; });
      ring = opt.plan.map(function (p) { var q = at[cn(p.nm)], X = sx(p.y), Yp = sy(p.x); return (q && Math.hypot(sx(q.y) - X, sy(q.x) - Yp) > 16 ? '<line class="vz-mv" x1="' + X.toFixed(1) + '" y1="' + Yp.toFixed(1) + '" x2="' + sx(q.y).toFixed(1) + '" y2="' + sy(q.x).toFixed(1) + '"/>' : '') + '<circle class="vz-pl" cx="' + X.toFixed(1) + '" cy="' + Yp.toFixed(1) + '" r="11"><title>' + esc(ln(p.nm) + ' 계획 자리' + (p.pos ? ' (' + p.pos + ')' : '')) + '</title></circle>'; }).join('');
    }
    if (!small) tags(D);
    var dots = D.map(function (o) {
      var q = o.q, X = o.X.toFixed(1), Yp = o.Y.toFixed(1), nm = o.t.length > 10 ? o.t.slice(0, 9) + '…' : o.t;
      return '<g class="vz-d' + (q.sub ? ' sub' : '') + '"><circle cx="' + X + '" cy="' + Yp + '" r="' + (small ? 10 : 12) + '"/><text x="' + X + '" y="' + (o.Y + 4).toFixed(1) + '" class="vz-n">' + esc(q.no != null ? q.no : '') + '</text>'
        + (!small && nm ? '<text x="' + o.tx.toFixed(1) + '" y="' + o.ty.toFixed(1) + '" class="vz-t">' + esc(nm) + '</text>' : '') + '<title>' + esc((cn(q.nm) || '#' + q.no) + (q.sub ? ' (교체)' : '')) + '</title></g>';
    }).join('');
    return '<svg class="vz-p' + (small ? ' sm' : '') + '" viewBox="0 0 ' + PW + ' ' + PH + '" role="img" aria-label="' + esc(opt.label || '평균 위치 지도') + '">' + lines(PW, PH) + ring + links + '<text x="8" y="17" class="vz-ar" text-anchor="start">공격 ↑</text>' + dots + '</svg>';
  }
  function bars(D) {
    var lab = ['우리 왼쪽', '가운데', '우리 오른쪽'];
    var row = function (t, a, c) { return '<div class="vz-dr"><span>' + t + '</span>' + (a ? '<div class="vz-db">' + a.map(function (v, i) { return '<i class="' + c + (i === 1 ? ' m' : '') + '" style="flex:' + Math.max(v, 6) + '" title="' + lab[i] + ' ' + v + '%">' + (v >= 22 ? lab[i].replace('우리 ', '') + ' ' + v + '%' : v + '%') + '</i>'; }).join('') + '</div>' : '<em>아직 적어요</em>') + '</div>'; };
    if (!D.us && !D.op) return '';
    return '<div class="vz-dir"><h5>공격 방향 <small>상대 진영에 들어간 공 · 왼쪽·오른쪽은 우리 쪽에서 본 기준</small></h5>' + row('우리가 공격한 곳', D.us, 'u') + row('상대가 노린 곳', D.op, 'o') + '</div>';
  }
  function src(r) {
    if (r.src === 'fm') return 'FM 경기 분석 기준 · 경기 전체';
    return '2D 경기장 기준 · FM이 보여 준 ' + Math.max(1, Math.round((r.secs || 0) / 60)) + '분 (하이라이트 장면이라 대략)';
  }

  // ── ② 패스 연결 (jacob "굵기보다 색" + Fable ②): 3 colours that differ in lightness (grey · sky · yellow, colour-blind safe on the
  //    dark grass), width barely moves; A→B and B→A drawn as one line; the 14 busiest pairs with 3 passes or more.
  // FM gives each link as its own 0–1 colour scale (the busiest link of the match = 1), not a count (probe round 3):
  // records with lk 'r' band on that scale; count records (lk missing) keep the pass-count bands.
  var BANDS = ['3~6회', '7~12회', '13회 이상'], BANDR = ['적음', '보통', '많음'];
  function isR(r) { return r && r.lk === 'r'; }
  function band(n, rr) { return rr ? (n >= 0.67 ? 2 : n >= 0.34 ? 1 : 0) : (n >= 13 ? 2 : n >= 7 ? 1 : 0); }
  function pairs(r) {
    var rr = isR(r), M = {}; (r.links || []).forEach(function (k) { var a = +k[0], b = +k[1], n = +k[2] || 0; if (a === b || (!rr && !n)) return; var kk = Math.min(a, b) + '-' + Math.max(a, b), o = M[kk] || (M[kk] = { a: Math.min(a, b), b: Math.max(a, b), n: 0, ab: 0, ba: 0 }); if (a === o.a) o.ab = rr ? Math.max(o.ab, n) : o.ab + n; else o.ba = rr ? Math.max(o.ba, n) : o.ba + n; o.n = rr ? Math.max(o.ab, o.ba) : o.ab + o.ba; });
    return Object.keys(M).map(function (k) { return M[k]; }).filter(function (o) { return rr ? o.n >= 0.1 : o.n >= 3; }).sort(function (x, y) { return y.n - x.n; });
  }
  // passes each man took part in: FM's own per-player total when there (a real count), else the links added up
  function touches(r, P) { var t = {}; P.forEach(function (q) { t[q.no] = 0; }); if (r.pt) { P.forEach(function (q) { var v = r.pt[q.no]; t[q.no] = v ? +v[0] || 0 : 0; }); return t; } (r.links || []).forEach(function (k) { if (t[k[0]] != null) t[k[0]] += +k[2] || 0; if (t[k[1]] != null) t[k[1]] += +k[2] || 0; }); return t; }
  function passBody(d, r) {
    var rr = isR(r), P = players(r, r.pos && r.pos.pas ? 'pas' : 'all').st, at = {}; P.forEach(function (q) { at[q.no] = q; });
    var all = pairs(r); if (P.length < 7 || !all.length) return '<p class="vz-empty">이 경기는 패스 연결 기록이 없어요.</p>';
    var shown = all.filter(function (o) { return at[o.a] && at[o.b]; }).slice(0, 14), left = 0;
    if (!rr) (r.links || []).forEach(function (k) { if (!at[k[0]] || !at[k[1]]) left += +k[2] || 0; });
    var svgL = shown.slice().reverse().map(function (o) { var a = at[o.a], c = at[o.b];
      return '<line class="vz-k s' + band(o.n, rr) + '" x1="' + sx(a.y).toFixed(1) + '" y1="' + sy(a.x).toFixed(1) + '" x2="' + sx(c.y).toFixed(1) + '" y2="' + sy(c.x).toFixed(1) + '"><title>' + esc(rr ? ln(a.nm) + ' ↔ ' + ln(c.nm) + ' · ' + BANDR[band(o.n, rr)] : ln(a.nm) + ' → ' + ln(c.nm) + ' ' + o.ab + '회 · ' + ln(c.nm) + ' → ' + ln(a.nm) + ' ' + o.ba + '회') + '</title></line>'; }).join('');
    var leg = '<p class="vz-kl">' + (rr ? BANDR : BANDS).map(function (b, i) { return '<span><i class="s' + i + '"></i>' + b + '</span>'; }).join('') + '<span class="vz-kn">' + (rr ? '두 선수 사이 패스 양 · FM 패스맵과 같은 기준 (그 경기 가장 많은 길 = 노랑 끝)' : '두 선수가 주고받은 패스 (양쪽 합)') + '</span></p>';
    // one plain reading FM's own map does not give: the busiest lane and the loneliest man (Fable ② 더 좋게)
    var top = shown[0], tot = touches(r, P);
    var g = gkOf(r, P), cand = P.filter(function (q) { return q !== g; }).sort(function (a, b) { return tot[a.no] - tot[b.no]; }), lone = cand[0];
    var front = P.slice().sort(function (a, b) { return b.x - a.x; })[0];
    var say = top ? '가장 많이 이어진 길: <b>' + esc(ln(at[top.a].nm)) + ' ↔ ' + esc(ln(at[top.b].nm)) + '</b>' + (rr ? '.' : ' ' + top.n + '회.') : '';
    if (lone && cand.length > 3 && tot[lone.no] <= tot[cand[Math.floor(cand.length / 2)].no] * 0.5) say += ' <b>' + esc(ln(lone.nm)) + '</b> 선수가 가장 외로웠어요 (패스 관여 ' + tot[lone.no] + '회' + (lone === front ? ' · 맨 앞에서 동료와 떨어져 있었어요' : '') + ').';
    var z = r.zones && r.zones.us, zl = z && z.length === 3 ? '<p class="vz-src">성공한 패스 · 우리 진영 1/3 ' + z[0] + ' · 가운데 1/3 ' + z[1] + ' · 상대 진영 1/3 ' + z[2] + '</p>' : '';
    return '<div class="vz-row">' + pitch(P, { links: svgL, label: '패스 연결 지도' }) + '<div class="vz-side">' + (say ? '<p class="vz-say">' + say + '</p>' : '') + leg + zl + (left ? '<p class="vz-src">교체 선수가 낀 패스 ' + left + '회는 그림에서 빠졌어요.</p>' : '') + '</div></div>';
  }

  // ── 매치센터 › 지난 경기: one card, one tab row 계획 · 공격 때 · 수비 때 · 패스 연결 (Fable ①-5) ───────────────
  function tabsOf(r, planHtml) { var T = []; if (planHtml) T.push(['plan', '계획']); T.push(['att', '공격 때'], ['def', '수비 때']); if (r.src === 'fm' && r.links && r.links.length) T.push(['pass', '패스 연결']); return T; }
  function tabPref(T) { var v = ''; try { v = localStorage.getItem('yagobi.viz.ph') || ''; } catch (e) { } return T.some(function (t) { return t[0] === v; }) ? v : 'att'; }
  function body(d, r, ph, mr) {
    if (ph === 'pass') return passBody(d, r);
    var S = players(r, ph), P = S.st;
    if (P.length < 7) return '<p class="vz-empty">' + (ph === 'att' ? '공을 가진' : '공이 없던') + ' 장면이 적어서 이 보기는 비어 있어요.</p>';
    var pl = mr && Y.vizPlan ? Y.vizPlan(d, mr) : null;
    var top = P.reduce(function (t, q) { return Math.max(t, q.n || 0); }, 0);
    var subs = S.sub.filter(function (q) { return (q.n || 0) >= top * 0.15; }).map(function (q) { return { no: q.no, nm: q.nm, x: q.x, y: q.y, sub: 1 }; });
    var say = sayOf(d, r, ph), M = meters(r, P);
    return '<div class="vz-row">' + pitch(P.concat(subs), { plan: pl, label: ph === 'att' ? '공격 때 평균 위치' : '수비 때 평균 위치' }) + '<div class="vz-side">' + (say ? '<p class="vz-say">' + say + '</p>' : '')
      + chips(M, M && usual(d, r, ph), ph) + '<p class="vz-lgd">' + (pl ? '<span><i class="pl"></i>계획한 자리</span>' : '') + '<span><i class="ac"></i>실제 평균 자리</span>' + (subs.length ? '<span><i class="sb"></i>교체 선수 (모양 계산에서 뺌)</span>' : '') + '</p></div></div>';
  }
  function report(d, mr, planHtml) {
    css();
    var r = rec(d, mr.id);
    if (!r || !usable(r)) return planHtml ? '<div class="card gmd-c gmd-pitch">' + planHtml + '</div>' : '';
    var T = tabsOf(r, planHtml), ph = tabPref(T);
    var seg = '<div class="vz-seg" role="tablist">' + T.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (t[0] === ph) + '" data-vzph="' + t[0] + '"' + (t[0] === ph ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>';
    return '<div class="card gmd-c vz-card" data-vzid="' + esc(mr.id) + '" data-vzon="' + ph + '"><div class="vz-hd"><h4>🗺️ 실제로 선 자리<small>' + esc(src(r)) + '</small></h4>' + seg + '</div>'
      + (planHtml ? '<div class="vz-plan">' + planHtml + '</div>' : '') + '<div class="vz-body">' + (ph === 'plan' ? '' : body(d, r, ph, mr)) + '</div><div class="vz-dirw">' + bars(dirOf(r)) + '</div></div>';
  }

  // ── 전술 연구실 › 실전 검증: the same numbers over the last matches with this shape ────────────────────
  // Each match counts the same (Fable: FM minutes and 2D seconds were mixed, 2D weighed ~7×): a man's place is averaged over matches.
  function blend(list, ph) {
    var A = {};
    list.forEach(function (r) { players(r, ph).st.forEach(function (q) { var k = kOf(q), a = A[k] || (A[k] = { no: q.no, nm: q.nm, x: 0, y: 0, g: 0 }); a.x += q.x; a.y += q.y; a.g++; }); });
    return Object.keys(A).map(function (k) { var a = A[k]; return { no: a.no, nm: a.nm, x: a.x / a.g, y: a.y / a.g, n: a.g, g: a.g }; })
      .sort(function (a, b) { return b.g - a.g; }).slice(0, 11);
  }
  function lab(d, form) {
    css();
    var S = get(d), f = String(form || d.formation || '').match(/\d(?:\s*-\s*\d){2,4}/), fm = f ? f[0].replace(/\s+/g, '') : '';
    var all = Object.keys(S.m).map(function (k) { return S.m[k]; }).filter(function (r) { return r && r.club === d.club && usable(r); })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    if (all.some(function (r) { return r.src === 'fm'; })) all = all.filter(function (r) { return r.src === 'fm'; });   // FM's own numbers once there are any (Fable: 2D only as a fallback)
    var L0 = all.filter(function (r) { return !fm || plan(r) === fm; }).slice(0, 5);
    if (!L0.length && fm) { var f2 = String(d.formation || '').match(/\d(?:\s*-\s*\d){2,4}/); f2 = f2 ? f2[0].replace(/\s+/g, '') : ''; if (f2 && f2 !== fm) { var L2 = all.filter(function (r) { return plan(r) === f2; }).slice(0, 5); if (L2.length) { L0 = L2; fm = f2; } } }   // the lab's shape name can differ from FM's (4-1-2-3 ↔ 4-3-3)
    var sum = '🗺️ 실제로 선 자리 <small>' + (L0.length ? (fm ? esc(fm) + ' · ' : '') + '최근 ' + L0.length + '경기 · 공격 때 · 수비 때' : '경기 지도가 아직 없어요') + '</small>';
    if (!L0.length) return '<details class="tl-pfold vz-lab"><summary>' + sum + '</summary><p class="vz-empty">경기 끝 리포트의 <b>🗺️ 실제로 선 자리</b>와 같은 숫자를 이 전술로 치른 경기만 모아 보여 줘요. '
      + (all.length ? '지금 모양(' + esc(fm) + ')으로 치른 경기에는 지도가 아직 없어요.' : '지도는 FM 경기 분석을 읽은 경기나, <b>설정 › 경기 중 성능 › 2D 피치</b>를 켜고 치른 경기부터 쌓여요.') + '</p></details>';
    var R0 = { src: L0.every(function (r) { return r.src === 'fm'; }) ? 'fm' : '2d', len: L0[0].len, wid: L0[0].wid, form: L0[0].form };
    var rest = all.filter(function (r) { return L0.indexOf(r) < 0 && r.src === R0.src; }).slice(0, 10);   // FM's numbers and the 2D ones are never compared with each other
    var one = function (P, t, ph) { var M = meters(R0, P), U = null, ns = niceShape(R0, P);
      // 평소 = this club's matches with other shapes (or older ones): what this tactic does differently
      if (rest.length >= 3) { var A = { line: 0, width: 0, length: 0, n: 0 }; rest.forEach(function (o) { var M2 = meters(o, players(o, ph).st); if (!M2) return; A.line += M2.line; A.width += M2.width; A.length += M2.length; A.n++; }); if (A.n >= 3) U = { line: Math.round(A.line / A.n), width: Math.round(A.width / A.n), length: Math.round(A.length / A.n) }; }
      return '<div class="vz-lc"><h5>' + t + (ns ? ' <span class="vz-tag">' + esc(ns) + '</span>' : '') + '</h5>' + (P.length >= 7 ? pitch(P, { small: true, label: t }) : '<p class="vz-empty">장면이 적어요</p>') + chips(M, U, ph) + '</div>'; };
    // the man the ball reached least over these matches (FM's links only)
    var lone = '', T = {}, G = 0; L0.forEach(function (r) { if (r.src !== 'fm' || !r.links) return; G++; var PP = players(r, 'all').st, g = gkOf(r, PP), tt = touches(r, PP); PP.forEach(function (q) { if (q === g) return; var kk = cn(q.nm); T[kk] = (T[kk] || 0) + (tt[q.no] || 0); }); });
    if (G >= 2) { var ks = Object.keys(T).sort(function (a, b) { return T[a] - T[b]; }); if (ks.length > 5) lone = '<p class="vz-say">이 전술에서 패스가 가장 덜 닿은 선수: <b>' + esc(ln(ks[0])) + '</b> (경기당 ' + Math.round(T[ks[0]] / G) + '회 · 팀 가운데값 ' + Math.round(T[ks[Math.floor(ks.length / 2)]] / G) + '회). 역할을 바꿀 때 이 선수 주변을 먼저 보세요.</p>'; }
    var mins = Math.round(L0.reduce(function (t, r) { return t + (r.src === 'fm' ? 90 * 60 : r.secs || 0); }, 0) / 60);
    var BA = blend(L0, 'att'), BD = blend(L0, 'def'), row = function (P) { return P.map(function (q) { return [q.no, q.nm, q.x, q.y, q.g, 1]; }); };
    var R1 = { src: R0.src, form: R0.form, gk: L0[0].gk, len: R0.len, wid: R0.wid, pos: { att: row(BA), def: row(BD) } }, sa = sayOf(d, R1, 'att'), sd = sayOf(d, R1, 'def');
    var side = '<div class="vz-lt"><h5>다듬을 때 볼 것</h5>' + (sa ? '<p class="vz-say">' + sa + '</p>' : '') + (sd ? '<p class="vz-say">' + sd + '</p>' : '') + lone
      + (rest.length < 3 ? '<p class="vz-src">다른 경기 지도가 3개 넘게 쌓이면 미터 숫자 아래에 평소와 차이가 나와요.</p>' : '') + '</div>';
    return '<details class="tl-pfold vz-lab" open><summary>' + sum + '</summary><div class="vz-lg">' + one(BA, '공격 때', 'att') + one(BD, '수비 때', 'def') + side + '</div>'
      + '<p class="vz-src">경기 끝 리포트의 🗺️ 실제로 선 자리와 같은 계산 · ' + L0.length + '경기를 같은 무게로 · 약 ' + mins + '분 장면' + (rest.length >= 3 ? ' · 평소 = 다른 경기 ' + rest.length + '개' : '') + ' · 원에 마우스를 올리면 이름</p></details>';
  }

  // ── 매치센터 › 다음 경기 › 🔍 상대 분석: where this opponent went for us last time (one line) ─────────────
  function oppLine(d, opp) {
    var S = get(d), o = cn(opp), L0 = Object.keys(S.m).map(function (k) { return S.m[k]; }).filter(function (r) { return r && r.club === d.club && cn(r.opp) === o; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var r = L0[0]; if (!r) return ''; var D = dirOf(r).op; if (!D) return '';
    var i = D.indexOf(Math.max.apply(null, D)); if (D[i] < 40) return '';
    return '<p class="vz-opp">🗺️ 지난 맞대결(' + esc(String(r.date).slice(5).replace('-', '/')) + ')에서 상대가 노린 곳: <b>' + ['우리 왼쪽', '가운데', '우리 오른쪽'][i] + ' ' + D[i] + '%</b></p>';
  }

  // ── 기록실 › 팀 기록: this season's goals on two half pitches (Fable ③-1) ──────────────────────────────
  function seasonGoals(d) {
    var A = null; try { A = Y.loadJson(key(d, 'vizg'), null); } catch (e) { }
    var G = ((A && A[d.season || '']) || []).filter(function (g) { return !g.club || g.club === d.club; }), my = 0;
    var S = get(d); Object.keys(S.m).forEach(function (k) { var r = S.m[k]; if (r && r.club === d.club) my = r.my || 0; });   // left-right as the line-up reads them
    return G.map(function (g) { return { us: g.us, x: g.x, y: g.x == null ? null : (my ? 1 - g.y : g.y), t: g.t, opp: g.opp, date: g.date }; });
  }
  function inBox(g) { var x = g.us ? g.x : 1 - g.x, y = g.us ? g.y : 1 - g.y; return x >= 0.843 && y >= 0.204 && y <= 0.796; }
  function half(L0, us) {
    var W = 340, H = 250;
    var dots = L0.map(function (g) { var x = us ? g.x : 1 - g.x, y = us ? g.y : 1 - g.y, X = 14 + y * (W - 28), Yp = 8 + (1 - x) * 2 * (H - 16);   // the goal being shot at is at the top
      return '<circle class="' + (us ? 'vz-gf' : 'vz-ga') + '" cx="' + X.toFixed(1) + '" cy="' + Math.max(8, Math.min(H - 6, Yp)).toFixed(1) + '" r="7"><title>' + esc((g.t ? g.t + "' " : '') + 'vs ' + (g.opp || '') + (g.date ? ' · ' + String(g.date).slice(5).replace('-', '/') : '')) + '</title></circle>'; }).join('');
    return '<svg class="vz-p vz-half" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (us ? '넣은 골 지도' : '먹힌 골 지도') + '">' + lines(W, H, true) + dots + '</svg>';
  }
  function season(d) {
    css();
    var G = seasonGoals(d); if (!G.length) return '';
    var F = G.filter(function (g) { return g.us; }), A = G.filter(function (g) { return !g.us; });
    var Fm = F.filter(function (g) { return g.x != null; }), Am = A.filter(function (g) { return g.x != null; });
    var rr = d.records || {}, tot = function (k) { var h = rr.home, a = rr.away; return h && a && h[k] != null && a[k] != null ? (+h[k] || 0) + (+a[k] || 0) : null; }, tf = tot('gf'), ta = tot('ga');
    var side = function (L0, us) { var c = [0, 0, 0]; L0.forEach(function (g) { var y = us ? g.y : g.y; c[y < 1 / 3 ? 0 : y < 2 / 3 ? 1 : 2]++; }); var i = c.indexOf(Math.max.apply(null, c)); return L0.length >= 4 && c[i] >= L0.length * 0.45 ? { t: ['우리 왼쪽', '가운데', '우리 오른쪽'][i], n: c[i] } : null; };
    var col = function (L0, Lm, us, totN) {
      var bx = Lm.filter(inBox).length, sd = side(Lm, us);
      var rows = [['박스 안', bx], ['박스 밖', Lm.length - bx]]; if (sd) rows.push([us ? '많이 넣은 쪽' : '많이 먹힌 쪽', sd.t + ' ' + sd.n]);
      if (L0.length > Lm.length) rows.push(['자리 모름', (L0.length - Lm.length) + '골']);
      return '<div class="vz-gc"><h5>' + (us ? '⚽ 넣은 골' : '🥅 먹힌 골') + ' <b>' + Lm.length + '</b><small>지도에 찍힌 골' + (totN != null ? ' · 시즌 ' + totN + '골 중' : '') + '</small></h5>' + half(Lm, us)
        + '<div class="vz-gl">' + rows.map(function (x) { return '<span>' + x[0] + ' <b>' + x[1] + '</b></span>'; }).join('') + '</div></div>';
    };
    var sa = side(Am, 0), say = Am.length >= 4 && sa ? '먹힌 골은 <b>' + sa.t + '</b>에서 가장 많이 나왔어요.' : Fm.length >= 4 ? '넣은 골의 <b>' + Math.round(Fm.filter(inBox).length / Fm.length * 100) + '%가 박스 안</b>이에요.' : '';
    return '<div class="card vz-sg"><h3>⚽ 시즌 골 지도<small>' + esc(d.season || '') + ' · 슈팅한 순간의 자리 · 위쪽이 골문</small></h3><div class="vz-sgb">' + col(F, Fm, 1, tf) + col(A, Am, 0, ta)
      + '<div class="vz-gt">' + (say ? '<p class="vz-say">' + say + '</p>' : '') + '<p class="vz-src">2D 경기장으로 본 골만 찍혀요 · 자책골은 숫자만 세요 · 자리는 대략이에요</p><p class="vz-src">언제 먹혔는지는 전술 연구실 › 시간대별 실점</p></div></div></div>';
  }

  // ── events + style ────────────────────────────────────────────────────────────────────────────────
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest) return;
    if ((b = t.closest('[data-vzph]'))) {
      var c = b.closest('.vz-card'), d = Y.data && Y.data(), ph = b.getAttribute('data-vzph'); if (!c || !d) return;
      var id = c.getAttribute('data-vzid'), r = rec(d, id); if (!r) return;
      var mr = null; try { var M = Y.mcStore ? Y.mcStore(d) : null; ((M && M.list) || []).forEach(function (x) { if (x.id === id) mr = x; }); } catch (e2) { }
      c.setAttribute('data-vzon', ph);
      c.querySelector('.vz-body').innerHTML = ph === 'plan' ? '' : body(d, r, ph, mr || { id: id });
      c.querySelectorAll('[data-vzph]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
      try { localStorage.setItem('yagobi.viz.ph', ph); } catch (e3) { }
    }
  });
  var CSS = '.vz-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}.vz-hd h4{margin:0;font-size:13.5px}.vz-hd h4 small{font-weight:600;color:var(--faint);font-size:11.5px;margin-left:6px}'
    + '.vz-seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.vz-seg button{font-size:12.5px;font-weight:750;padding:4px 11px;border:0;background:transparent;color:var(--muted);cursor:pointer}.vz-seg button.on{background:var(--acc);color:var(--on-acc,#1a1407)}'
    + '.vz-card:not([data-vzon="plan"]) .vz-plan,.vz-card[data-vzon="plan"] .vz-body,.vz-card[data-vzon="pass"] .vz-dirw{display:none}.vz-plan .mtc-pitchc>h4{display:none}.vz-plan{max-width:560px}'
    + '.vz-card{container-type:inline-size}.vz-row{display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:14px;align-items:start}@container (max-width:540px){.vz-row{grid-template-columns:1fr}}'
    + '.vz-p{display:block;width:100%;height:auto;max-width:320px;margin:0 auto;background:#10261a;border-radius:8px}.vz-p.sm{max-width:240px}.vz-p.vz-half{max-width:none}'
    + '.vz-l{stroke:rgba(230,240,250,.34);stroke-width:1.4;fill:none}.vz-pl{fill:none;stroke:rgba(230,240,250,.6);stroke-width:1.6;stroke-dasharray:3 3}.vz-mv{stroke:rgba(230,240,250,.45);stroke-width:1.4}'
    + '.vz-d circle{fill:#e9eef4;stroke:#0b1016;stroke-width:2}.vz-d.sub circle{fill:rgba(233,238,244,.4);stroke-dasharray:3 2}.vz-n{font:800 11.5px Pretendard,sans-serif;fill:#0b1016;text-anchor:middle}.vz-p.sm .vz-n{font-size:10.5px}'
    + '.vz-t{font:700 11px Pretendard,sans-serif;fill:#e6eef6;text-anchor:middle;paint-order:stroke;stroke:#10261a;stroke-width:3px}.vz-ar{font:700 10.5px Pretendard,sans-serif;fill:rgba(230,240,250,.6)}'
    + '.vz-side{min-width:0}.vz-say{margin:0 0 8px;font-size:13px;line-height:1.55;color:var(--ink);background:var(--soft);border-left:3px solid var(--acc);border-radius:0 7px 7px 0;padding:7px 10px}'
    + '.vz-tag{display:inline-block;font-size:11.5px;font-weight:700;color:var(--muted);border:1px solid var(--line);border-radius:6px;padding:0 6px;margin-left:4px;white-space:nowrap}'
    + '.vz-cs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0 0 8px;max-width:420px}.vz-c{background:var(--soft);border:1px solid var(--line);border-radius:7px;padding:5px 8px;display:flex;flex-direction:column;min-width:0}.vz-c small{font-size:11px;color:var(--muted);font-weight:650}.vz-c b{font-size:15px;font-variant-numeric:tabular-nums}.vz-c em{font-style:normal;font-size:11px;font-weight:700;color:var(--muted)}'
    + '.vz-lgd{display:flex;flex-wrap:wrap;gap:4px 12px;margin:0;font-size:11.5px;color:var(--muted)}.vz-lgd i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:5px;vertical-align:-1px}.vz-lgd i.pl{border:1.6px dashed var(--muted)}.vz-lgd i.ac{background:#e9eef4;box-shadow:0 0 0 1.5px #0b1016}.vz-lgd i.sb{background:rgba(160,170,180,.45);border:1px dashed var(--muted)}'
    + '.vz-empty{margin:6px 0;font-size:12.5px;color:var(--muted)}.vz-src{margin:6px 0 0;font-size:11.5px;color:var(--faint)}'
    + '.vz-dir{margin-top:10px}.vz-dir h5{margin:0 0 5px;font-size:12.5px}.vz-dir h5 small{font-weight:600;color:var(--faint);font-size:11px;margin-left:5px}'
    + '.vz-dr{display:grid;grid-template-columns:96px minmax(0,520px);gap:6px;align-items:center;font-size:12px;margin:3px 0}.vz-dr em{font-style:normal;color:var(--faint)}'
    + '.vz-db{display:flex;height:19px;border-radius:5px;overflow:hidden;gap:2px}.vz-db i{font-style:normal;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#0b1016;white-space:nowrap;overflow:hidden;min-width:0}'
    + '.vz-db i.u{background:#7cc4ff}.vz-db i.u.m{background:#5d9fd6}.vz-db i.o{background:#ffb3a1}.vz-db i.o.m{background:#e99784}'
    + '.vz-k{stroke-linecap:round}.vz-k.s0{stroke:#8f9aa8;stroke-width:1.5;opacity:.85}.vz-k.s1{stroke:#5cc8ff;stroke-width:2.5}.vz-k.s2{stroke:#ffd84d;stroke-width:3.5}'
    + '.vz-kl{display:flex;gap:4px 14px;flex-wrap:wrap;margin:0 0 6px;font-size:11.5px;color:var(--muted)}.vz-kl span{white-space:nowrap}.vz-kl i{display:inline-block;width:20px;height:5px;border-radius:3px;margin-right:6px;vertical-align:2px;box-shadow:0 0 0 1px rgba(0,0,0,.45)}.vz-kl i.s0{background:#8f9aa8}.vz-kl i.s1{background:#5cc8ff}.vz-kl i.s2{background:#ffd84d}.vz-kl .vz-kn{color:var(--faint);flex-basis:100%}'
    + '.vz-lg{display:grid;grid-template-columns:minmax(0,280px) minmax(0,280px) minmax(240px,420px);gap:18px;margin-top:8px}.vz-lt h5{margin:0 0 6px;font-size:13px}.vz-lc h5{margin:0 0 6px;font-size:13px;color:var(--ink)}.vz-lc .vz-cs{margin-top:8px}'
    + '.vz-opp{margin:6px 0 0;font-size:12.5px;color:var(--ink)}'
    + '.vz-sgb{display:grid;grid-template-columns:minmax(0,330px) minmax(0,330px) minmax(220px,380px);gap:18px;align-items:start}.vz-gt{padding-top:24px}.vz-gc h5{margin:0 0 6px;font-size:13px}.vz-gc h5 b{font-size:15px;margin-left:2px}.vz-gc h5 small{font-weight:600;color:var(--faint);font-size:11px;margin-left:6px}'
    + '.vz-gl{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;font-size:12px;color:var(--muted)}.vz-gl b{color:var(--ink);font-variant-numeric:tabular-nums}'
    + '.vz-gf{fill:#ffd84d;stroke:#0b1016;stroke-width:1.5}.vz-ga{fill:#10261a;stroke:#ffb3a1;stroke-width:2.6}'
    + '@media (max-width:1100px){.vz-lg,.vz-sgb{grid-template-columns:repeat(2,minmax(0,1fr))}.vz-lt,.vz-gt{grid-column:1/-1;padding-top:0}}@media (max-width:640px){.vz-lg,.vz-sgb{grid-template-columns:1fr}}';
  function css() { if (document.getElementById('vz-css')) return; var s = document.createElement('style'); s.id = 'vz-css'; s.textContent = CSS; document.head.appendChild(s); }

  Y.mods.viz = { feed: feed, putFm: putFm, finish: finish, end: function (d) { if (L) finish(d); }, put: put, rec: rec, report: report, lab: lab, season: season, oppLine: oppLine,
    _t: { players: players, shapeOf: shapeOf, meters: meters, mirrorY: mirrorY, dirOf: dirOf, blend: blend, pairs: pairs, fromFm: fromFm, fmName: fmName, touches: touches, seasonGoals: seasonGoals, sayOf: sayOf, get: get, mem: MEM } };
})();
