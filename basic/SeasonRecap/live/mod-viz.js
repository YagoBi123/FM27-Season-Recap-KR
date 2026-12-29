/* 야고비 6 — 🗺️ 경기 지도 (mod-viz.js · viz-v2)
   jacob 12-07 22:01 KST "1,2,3우선 좋다 다듬어서 넣자" · 22:04 "공격시위치 수비시위치 / 그럼 전술만들때나 끝나고 보고서에" ·
   22:22 "패스맵은 굵기보다 색상이 다르게" · 22:23 "저런 정보들이 나오니까 더 발전시킬부분들은 발전시키고".
   v2 = Fable 검수 (plugin-ideas/fable/검수-결과.md) 반영: 선발만으로 모양, 쉬운 말 해설, 탭 한 줄, 세로 그림(포메이션 카드와 같은 방향),
   계획 위에 실제 겹치기, 미터 숫자 세 개, 패스 방향과 강도, 골 지도 반쪽 두 개 + 시즌별 보관, 경기 중 계산 초당 ~3번.

   One calculator, four places that never repeat each other:
   · 매치센터 › 지난 경기 리포트, under 📊 경기 기록: one card, one tab row 계획 · 공격 때 · 수비 때 · 패스 연결
     (계획 = the existing 🧩 포메이션 · 패스 card; 패스 연결 shows a notice if FM supplied no links).
   · 전술 연구실 › 🔬 실전 검증: one fold, the same numbers added up over the last matches with this shape + 평소와 비교.
   · 매치센터 › 다음 경기 › 🔍 상대 분석: one line, where this opponent went for us last time (oppLine).
   · 기록실 › 팀 기록: ⚽ 시즌 골 지도 (two half pitches).
   Where the numbers come from (src):
   · 'fm' — FM's own post-match analysis (DataHubVisualisations › Home/AwayAveragePositionMap In/OutOfPossession,
     Home/AwayPassMap PassCombinations · PassCompletionData; 6 thread probe 12-07), put in with put() by the DLL once the PC
     check reads the values. Record: { id, date, opp, home, club, season, form, src:'fm', gk:<shirt>, len, wid,
     pos: { all|att|def|pas: [[shirt, name, x, y, minutes, starter 1|0]] }, links: [[fromShirt, toShirt, colourScale, optionalPassMapSize]], lk: 'r' (value = FM's 0–1 colour scale,
     no counts in FM), pt: { shirt: [passes involved, completion %] }, zones: { us, op: [def, mid, final third completed] }, shots: { us, op: [[zone, count, xG]] },
     shotList?: [[side, shirt, x, y, endX, endY, result, minute]] or packed by saveShots, shotFm?: {h, a: [[shirt, attempts, target, woodwork, goals]]} }
     The DLL hands FM's raw numbers to putFm(d, raw, meta) — fromFm() turns them into this record (shape written next to it).
     x 0..1 toward the goal we attack, y 0..1 with our left at 0 (else my: 1). With it, the 2D numbers are not used for places.
   · '2d' — only when FM's are missing: the 2D frames the 🏟️ 2D 경기장 already reads (/api/pitch), added up ~3 times a second.
     Shown only after 20 minutes of pictures, without shape names (the clips are mostly chances and corners). Goals (where
     the ball was struck) and the attack-side counts come from here either way.
   Stores (this browser only): careerKey 'viz' = { m: { <match id>: record } } (60 matches), 'vizi' = the ids (app.js checks it
   before loading this file), 'vizg' = { <season>: [goals] } (kept whole, ~20 bytes a goal). Writes nothing to FM. */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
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
  // Another dashboard may finish filing the same match first. Drop only
  // this career's memo; the next read uses the regular validated JSON path.
  if (typeof window.addEventListener === 'function') window.addEventListener('storage', e => {
    if (MEM.k && (e.key === null || e.key === MEM.k)) {
      MEM.S = null;
      MEM.changed = true;
      if (file.last) setTimeout(() => { const d=Y.data?.(); if (d?.vizFm?.raw && d.club && !Y.matchOn?.()) file(d,d.vizFm); });   // viz-refile-v1
    }
  });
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
    var r = { id: id, gcRun:m.gcRun, date: String(m.date || '').slice(0, 10), opp: X.side === 'h' ? m.away : m.home, home: X.side === 'h', club: d.club || '', season: d.season || '',
      form: d.formation || '', src: '2d', secs: X.n, gk: X.gk, pos: { all: L3(''), att: L3('a'), def: L3('d') }, dir: X.dir };
    r.my = mirrorY(d, r.pos.all);
    var o = rec(d, id); if (o && sameRun(o,r) && o.src === '2d' && o.secs) r = merge(o, r);   // Yagobi restarted mid-match: both parts count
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
  function sameRun(a,b) {
    return (a.gcRun||'')===(b.gcRun||'') && ['hs','as','hShots','aShots'].every(k=>a[k]==null || b[k]==null || +a[k]===+b[k]);
  }
  // viz-play-v1 (PC 12-23 웨스트햄 원정, replayed without saving: 7·13 shots and 2 goals of the first play under the second one's 1-3): date and
  // teams name the fixture, not the play. Run id, score and shot totals must agree with the match report before a map is shown for it.
  function playOf(mr, r) {
    if (mr.gcRun && r.gcRun && mr.gcRun!==r.gcRun) return false;
    return sameRun({hs:mr.hs,as:mr.as,hShots:mr.hStats?.TotalShots,aShots:mr.aStats?.TotalShots},{...r,gcRun:''});
  }
  function recOf(d, mr) { const r=mr && mr.id!=null ? rec(d,mr.id) : null; return r && playOf(mr,r) ? r : null; }
  function put(d, id, r) {
    if (!d || !id || !r) return false;
    var S = get(d), o = S.m[id];
    if (o?.gcRun && !r.gcRun) {   // an unmarked read gives way, unless the report says the filed one is another play
      const mr=mrOf(d,id); if (!mr || playOf(mr,o) || !playOf(mr,r)) return false;
    }
    if (o && !sameRun(o,r)) o=null;
    if (o && o.src === 'fm' && r.src !== 'fm') return false;
    if (o && r.src === 'fm' && !r.dir && o.dir) r.dir = o.dir;   // FM's analysis has no attack sides; the 2D ones stay
    if (o && o.shots && !r.shots && r.src === '2d') r.shots = o.shots;
    if (o && !r.shotList && o.home===r.home && o.club===r.club && o.opp===r.opp) {
      if (o.shotList) r.shotList=o.shotList;
      if (o.shotFm && !r.shotFm) r.shotFm=o.shotFm;
    }
    S.m[id] = r; store(d, S); return true;
  }
  // FM's own post-match analysis → a record (PC probe round 3, 12-07: readable from LastFixture without opening FM's screen).
  // raw (sent by the DLL, read on FM's UI thread only): { len, wid, us|op: { all|att|def: [[shirt, name, X, Y]],
  //   pass: [[shirt, name, X, Y, totalPasses, completion%, [[partnerName, colourScale, optionalPassMapSize], …]]], thirds: [def, mid, final] } }
  // X/Y = FM's metres from the centre spot, each team in its own frame: +Y toward the goal it attacks, +X its right.
  // Names may be FM link strings ("\x01<id>\x02Name\x01"): the shown name is the part after \x02; partners are matched on the raw string.
  function fmName(s) { s = String(s == null ? '' : s); var i = s.indexOf('\x02'); if (i >= 0) s = s.slice(i + 1); return s.replace(/[\x00-\x1f]/g, '').trim(); }
  // dpl: keep the colour scale at index 2 for existing maps. Width is a separate optional FM value.
  function fmLink(no, other, pair, precision) {
    var l = [+no, other, +(+pair[1] || 0).toFixed(precision)];
    if (pair[2] != null && +pair[2] >= 0 && +pair[2] <= 1) l.push(+(+pair[2]).toFixed(3));
    return l;
  }
  function fmThirds(a) {
    return Array.isArray(a) && a.length === 3 && a.every(function (n) { return typeof n === 'number' && isFinite(n) && n >= 0; });
  }
  function fromFm(d, raw, meta) {
    var archive = !/^(ht|ft)\|/.test(meta && meta.id);   // transient break maps skip dashboard fields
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
      u.pass.forEach(function (a) { r.pt[+a[0]] = [+a[4] || 0, +a[5] || 0]; (a[6] || []).forEach(function (c) { var b = no[String(c[0])]; if (b == null) b = no[fmName(c[0])]; if (b == null || b === +a[0]) return; r.links.push(fmLink(a[0], b, c, 3)); }); });
    }
    if (fmThirds(u.thirds)) r.zones = { us: u.thirds.slice() };
    if (archive && raw.op && fmThirds(raw.op.thirds)) (r.zones || (r.zones = {})).op = raw.op.thirds.slice();
    if (archive && raw.shots) r.shots = raw.shots;
    r.my = mirrorY(d, r.pos.all);   // safety net only: FM's frame already has our left at −X
    // The same read supplies the opponent, in their own frame: x toward THEIR target, y from THEIR left.
    var o = raw.op;
    if (o && ((o.att && o.att.length >= 7) || (archive && o.pass && o.pass.length))) {
      var sh = function (a) { var q = pt(a); return [q[0], ln(q[1]) || q[1], q[2], q[3]]; };
      var OL = function (k) { return (o[k] || []).filter(function (a) { return a && a[0] != null && isFinite(+a[2]) && isFinite(+a[3]); }).map(sh); };
      r.op = { att: OL('att').slice(0, 11) };
      if (o.pass && o.pass.length) {
        var on = {}; o.pass.forEach(function (a) { on[String(a[1])] = +a[0]; on[fmName(a[1])] = +a[0]; });
        r.op.pt = {}; r.op.links = [];
        // Keep the directions (including weak returns and substitutes) for the report.
        // Limit the drawing after finding each player's favourite target, never by pair.
        if (archive) r.op.pas = OL('pass');
        var keep = {}; (r.op.pas || r.op.att).forEach(function (q) { keep[+q[0]] = 1; });
        o.pass.forEach(function (a) {
          if (!keep[+a[0]]) return;
          r.op.pt[+a[0]] = [+a[4] || 0, +a[5] || 0];
          (a[6] || []).forEach(function (c) {
            const bb = on[String(c[0])] ?? on[fmName(c[0])];
            if (bb == null || bb === +a[0] || !keep[bb]) return;
            if (!archive && (+c[1] || 0) < 0.1 && !(+c[2] > 0)) return;
            r.op.links.push(fmLink(a[0], bb, c, archive ? 3 : 2));
          });
        });
        if (!archive) { // Keep the compact HT/FT view unchanged.
          const top = new Set(pairs({ lk: 'r', links: r.op.links }).slice(0, 12).map(k => k.a + '-' + k.b));
          r.op.links = r.op.links.filter(([a,b]) => top.has(Math.min(a,b) + '-' + Math.max(a,b)));
        }
      }
    }
    return r;
  }
  // Results may arrive in stages. A date/team match is not sufficient after replaying a save.
  function file(d,v) {
    const date=String(v.date).slice(0,10), id=[date,v.home,v.away].join('|');
    const home=v.home===d.club;
    if (!home && v.away!==d.club || v.weHome!=null && v.weHome!==home) return;
    const mr=(Y.mcStore(d).list||[]).find(x=>x && x.id===id);
    if (mr && (mr.gcRun && mr.gcRun!==v.gcRun || mr.mineHome!=null && !!mr.mineHome!==home ||
      !sameRun({...mr,gcRun:v.gcRun,hShots:mr.hStats?.TotalShots,aShots:mr.aStats?.TotalShots},v))) return;
    const meta={id,date,home,opp:home?v.away:v.home,club:d.club,season:d.season,form:v.form||mr?.form||d.formation||'',
      gcRun:v.gcRun,hs:v.hs,as:v.as,hShots:v.hShots,aShots:v.aShots};
    // A later read may fill in links or phases without changing either line-up.
    const stamp=JSON.stringify([key(d,'viz'),meta,v.raw]);
    // An unchanged payload needs re-filing only if a different window
    // removed this record. Do not replace a newer play or keep writing at capacity.
    const changed=MEM.changed;
    MEM.changed=false;
    // viz-refile-v1: the archive loads a moment after the page. A write before that is refused and the earlier play's record comes back,
    // so 'a record is there' is not enough: it has to be this play's.
    const kept=changed && rec(d,id);
    if (file.last===stamp && (!changed || kept && sameRun(kept,v))) return;
    if (putFm(d,v.raw,meta)) file.last=stamp;
  }
  // An incoming snapshot can be shorter than the one already filed. Validate
  // each side independently; never splice individual zones from two reads.
  function shotSample(rows,total) {
    if (!Array.isArray(rows) || !rows.length || rows.length > 13) return null;
    let seen=0, sum=0, xg=0;
    for (const row of rows) {
      if (!Array.isArray(row)) return null;
      const [i,n,x]=row;
      if (!Number.isInteger(i) || i<1 || i>13 || (seen & (1<<i)) ||
          !Number.isSafeInteger(n) || n<0) return null;
      seen |= 1<<i;
      sum += n;
      if (n && Number.isFinite(x) && x>=0 && x<=n) xg++;
    }
    if (!Number.isSafeInteger(sum)) return null;
    if (total!=null && (sum>total || (rows.length===13 && sum<total))) return {rejected:sum};
    return sum || total===0 ? {rows,sum,xg} : null;
  }
  function keepShots(r,prev) {
    const latest=r.shots, old=prev?.shots;
    if (!latest && !old) return;
    const result={};
    for (const k of ['us','op']) {
      const total=(k==='us')===r.home ? r.hShots : r.aShots;
      const a=shotSample(latest?.[k],total), b=shotSample(old?.[k],total);
      const reason=k+'Rejected';
      if (!a?.rows && !b?.rows) {
        result[k]=[];
        const n=a?.rejected ?? latest?.[reason] ?? b?.rejected ?? old?.[reason];
        if (Number.isSafeInteger(n) && n>=0 && Number.isSafeInteger(total) && total!==n) result[reason]=n;
        continue;
      }
      // A complete grid has priority. With only partial answers use the
      // largest verified coverage, keeping known xG on an equal count.
      const earlier=b?.rows && (!a?.rows || (b.rows.length===13 && a.rows.length<13) ||
        (a.rows.length<13 && b.sum>a.sum) || (b.sum===a.sum &&
         (b.rows.length>a.rows.length || (b.rows.length===a.rows.length && b.xg>a.xg))));
      result[k]=(earlier?b:a).rows;
    }
    r.shots=result;
  }
  function putFm(d, raw, meta) {
    var lm = d && d.liveMatch && d.liveMatch.match;
    if (!meta || !meta.id || !d || (lm && lm.live && !lm.done) || (Y.matchOn && Y.matchOn())) return false;
    const old=rec(d,meta.id), prev=old && sameRun(old,meta)?old:null;
    var r = fromFm(d, raw, meta);
    // A shot-only read cannot stand in for a position map or erase one already filed.
    if (!r && raw && (raw.shots || raw.shotList || (meta.gcRun && (raw.shotMen || meta.hShots>0 || meta.aShots>0)))) {
      r = Object.assign({}, prev || meta, { shots: raw.shots });
      if (!r.pos) { r.len=+raw.len || 105; r.wid=+raw.wid || 68; }
      if (raw.us && fmThirds(raw.us.thirds)) (r.zones || (r.zones = {})).us = raw.us.thirds.slice();
      if (raw.op && fmThirds(raw.op.thirds)) (r.zones || (r.zones = {})).op = raw.op.thirds.slice();
    }
    if (!r) return false;
    for (const k of ['gcRun','hs','as','hShots','aShots']) if (meta[k]!=null) r[k]=meta[k];
    // A date and a score alone cannot identify one play after a reload.
    const same=prev?.gcRun && prev.club===meta.club && prev.home===meta.home && prev.opp===meta.opp ? prev : null;
    if (same) for (const k of ['hs','as','hShots','aShots']) if (r[k]==null && same[k]!=null) r[k]=same[k];
    keepShots(r,same);
    if (raw.shotList) withShots(r,mrOf(d,meta.id),raw);
    else if (same?.shotList) withShots(r,mrOf(d,meta.id),{shotList:same.shotList,shotMen:raw.shotMen || same.shotFm});
    else if (raw.shotMen && r.shots) withShots(r,mrOf(d,meta.id),raw);
    if (!put(d,meta.id,r)) return false;
    collectShots(d,meta,raw);
    return true;
  }

  // shotmap-v1. In both halves and for both teams 1 is the attacked goal.
  // The wire uses thousandths, the page accepts the usual 0..1 viz coordinates too.
  const shotKinds = {
    g:['득점','#2fd9a0'], m:['빗나감 · 옆그물','#e5534b'], p:['골대','#e8a33d'],
    s:['키퍼가 막음','#f2d23c'], b:['수비가 막음','#5b9bd5']
  };
  const shotCodes = 'gmpsb', digits64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
  function shotCount(x) {
    return x != null && x !== '' && Number.isSafeInteger(+x) && +x >= 0 ? +x : null;
  }
  function readShots(input) {
    // A long match uses six pairs of printable base-64 digits per row, lossless at 0.001.
    if (typeof input === 'string' && input.startsWith('!') && input.length <= 1024 && /^![0-9a-zA-Z_-]+$/.test(input)) {
      const get = i => digits64.indexOf(input[i])*64 + digits64.indexOf(input[i+1]);
      const rows = [];
      for (let i=1; i+12<=input.length; i+=12) {
        const shirt=get(i), result=get(i+10);
        rows.push([shirt>=2048?'a':'h', shirt%2048, get(i+2), get(i+4), get(i+6), get(i+8), shotCodes[result%5], Math.floor(result/5)]);
      }
      input=rows;
    }
    if (!Array.isArray(input)) return [];
    const rows=[];
    input.forEach((a,i)=>{
      if (!Array.isArray(a) || a.length!==8 || !['h','a'].includes(a[0]) || !Number.isInteger(a[1]) ||
          a[1]<1 || a[1]>1295 || (typeof a[6]!=='string' || !Object.hasOwn(shotKinds,a[6])) || !Number.isInteger(a[7]) || a[7]<0 || a[7]>255) return;
      const p=a.slice(2,6), scale=p.some(x=>x>1)?1000:1;
      if (!p.every(x=>Number.isFinite(x) && x>=0 && x<=scale && (scale===1 || Number.isInteger(x)))) return;
      rows.push({a:[a[0],a[1],...p.map(x=>Math.round(x*1000/scale)/1000),a[6],a[7]],i});
    });
    return rows;
  }
  function saveShots(r, rows) {
    // Cap the whole increment to the existing viz record (including keys and FM quotas).
    // Rows arrive in priority order, goals first. Never invent a point for an omitted shot.
    const bytes = () => JSON.stringify({shotFm:r.shotFm,shotList:r.shotList}).length;
    r.shotList=rows;
    if (bytes()<=1024) return;
    const pair = n => digits64[n>>6]+digits64[n&63];
    r.shotList='!';
    if (bytes()+12*rows.length>1024) delete r.shotFm;
    const limit=Math.floor((1024-bytes())/12);
    for (const [s,no,x,y,u,v,c,t] of rows.slice(0,limit)) {
      r.shotList+=pair(no+(s==='a'?2048:0))+[x,y,u,v].map(z=>pair(Math.round(z*1000))).join('')+pair(t*5+shotCodes.indexOf(c));
    }
  }

  // A player's shooting line is [shirt, attempts, on target, woodwork, goals].
  // Discard partial line-ups as constraints when they do not add up to the final team line.
  function shotFacts(r,mr,k) {
    const home=(k==='us')===!!r.home, s=home?'h':'a', stats=mr?.[s+'Stats'] || {};
    const team=shotCount(r[s+'Shots']) ?? shotCount(stats.TotalShots);
    const grid=shotSample(r.shots?.[k],team);
    const zones=grid?.rows || [], names=new Map();
    const pos=k==='us'?r.pos:r.op;
    for (const p of [...(pos?.all||[]),...(pos?.att||[]),...(pos?.pas||[])]) if (p?.[1]) names.set(+p[0],fmName(p[1]));
    const line=[];
    for (const p of mr?.[s+'Men'] || []) {
      if (!p?.no) continue;
      if (p.name) names.set(+p.no,fmName(p.name));
      if (+p.shots>0) line.push([+p.no,+p.shots,shotCount(p.onTarget),shotCount(p.woodwork ?? p.x?.ShotHitWoodwork),shotCount(p.goals)]);
    }
    const sum=(arr,i)=>arr.length && arr.every(a=>a[i]!=null) ? arr.reduce((v,a)=>v+a[i],0) : null;
    const full=team ?? (zones.length===13?grid.sum:null);
    const valid=arr=>Array.isArray(arr) && arr.length>0 && arr.every(a=>Array.isArray(a) && a.length===5 &&
      a.every(n=>n===null || (Number.isSafeInteger(n) && n>=0)) && a[0]>0 && a[0]<=1295 && a[1]>0 &&
      (a[4]||0)<=(a[2]??a[1]) && (a[2]??a[4]??0)+(a[3]||0)<=a[1]) &&
      new Set(arr.map(a=>a[0])).size===arr.length && (full==null || full===sum(arr,1)) && sum(arr,1)>=(grid?.sum||0);
    const result=shotCount(r[home?'hs':'as']) ?? shotCount(mr?.[home?'hs':'as']);
    const on=shotCount(stats.ShotsOnTarget);
    const fm=[r.shotFm?.[s],line].find(rows=>valid(rows) && (result==null || sum(rows,4)<=result)
      && (on==null || sum(rows,2)==null || sum(rows,2)===on)) || [];
    const n=full ?? sum(fm,1), score=result ?? sum(fm,4);
    const target=on ?? sum(fm,2), wood=sum(fm,3), credited=sum(fm,4) ?? score;
    const covered=zones.length===13 || (n!=null && grid?.sum===n);
    const known=covered && zones.every(([,count,x])=>!count || (Number.isFinite(x) && x>=0 && x<=count));
    const xg=known?zones.reduce((v,[,count,x])=>v+(count?x:0),0):stats.ExpectedGoals;
    return {k,s,n,score,credited,target,wood,fm,zones,covered,names,xg:Number.isFinite(xg) && xg>=0?xg.toFixed(2):'–'};
  }
  function reconcileShots(r,mr,input,confidence) {
    const candidates=readShots(input);
    for (const item of candidates) item.rank=Number.isFinite(confidence?.[item.i])?confidence[item.i]:0;
    const priority=(u,v)=>(v.a[6]==='g')-(u.a[6]==='g') || v.rank-u.rank || u.i-v.i;
    candidates.sort(priority);
    const keep=[];
    for (const k of ['us','op']) {
      const f=shotFacts(r,mr,k);
      // Reserve known outcomes even when a highlight is missing. A goal in the
      // score but not credited to a shooter (e.g. an own goal) has no invented dot.
      function budget([no,n,on,post,goal]) {
        return {no,n,on,post,goal,other:n==null?null:n-(on??goal??0)-(post??0)};
      }
      const team=budget([0,f.n,f.target,f.wood,f.credited]), players=f.fm.map(budget);
      function fits(b,c) {
        if (b.n===0) return false;
        if (c==='g') return b.goal!==0 && b.on!==0;
        if (c==='s' && b.on!=null) return b.on>(b.goal??0);
        if (c==='p' && b.post!=null) return b.post>0;
        return b.other==null || b.other>0;
      }
      function take(b,c) {
        if (b.n!=null) b.n--;
        if (c==='g' && b.goal!=null) b.goal--;
        if ((c==='s' || c==='g') && b.on!=null) b.on--;
        else if (c==='p' && b.post!=null) b.post--;
        else if (c!=='g' && b.other!=null) b.other--;
      }
      // Prefer retaining the observed shirt. Resolve mismatches only after
      // reserving exact matches of the same outcome for later candidates.
      for (const [index,item] of candidates.entries()) {
        const a=item.a, c=a[6];
        if (a[0]!==f.s || !fits(team,c) || (c==='g' && f.score==null)) continue;
        const available=players.filter(b=>fits(b,c));
        if (players.length && !available.length) continue;
        const owner=available.find(b=>b.no===a[1]) || available.find(b=>!candidates.some((later,j)=>
          j>index && later.a[0]===f.s && later.a[1]===b.no && later.a[6]===c)) || available[0];
        if (owner) { take(owner,c); a[1]=owner.no; }
        take(team,c);
        keep.push(item);
      }
    }
    return keep.sort(priority).map(x=>x.a);
  }
  function hasShots(r) {
    return !!r && (readShots(r.shotList).length>0 ||
      ['us','op'].some(k=>shotSample(r.shots?.[k],(k==='us')===r.home?r.hShots:r.aShots)?.rows));
  }
  function withShots(r,mr,raw) {
    const candidate={...r,shotFm:{...r.shotFm}};
    for (const side of ['h','a']) if (raw.shotMen?.[side]?.length) candidate.shotFm[side]=raw.shotMen[side];
    const rows=reconcileShots(candidate,mr,raw.shotList,raw.confidence);
    const stats={};
    for (const k of ['us','op']) {
      const f=shotFacts(candidate,mr,k);
      if (f.fm.length) stats[f.s]=f.fm;
    }
    if (stats.h || stats.a) r.shotFm=stats;
    else delete r.shotFm;
    if (rows.length || readShots(raw.shotList).length) saveShots(r,rows);
    else if (JSON.stringify({shotFm:r.shotFm}).length>1024) delete r.shotFm;
    return r;
  }

  // The score, shots and lineup belong to one play. A late HTTP answer must
  // neither replace a fuller FM map nor follow a reload to the next play.
  let shotRequest=0;
  async function collectShots(d,meta,raw) {
    if (!meta.gcRun || typeof fetch!=='function' || raw?.shotList) return;
    const request=++shotRequest, career=key(d,'viz');
    try {
      const response=await fetch('/api/pitch/shots',{cache:'no-store'});
      const j=response.ok && await response.json();
      const now=Y.data?.() || d;
      if (!j || request!==shotRequest || key(now,'viz')!==career || j.gcRun!==meta.gcRun ||
          j.m!==[meta.home?meta.club:meta.opp,meta.home?meta.opp:meta.club,meta.date].join('|') ||
          !Array.isArray(j.shotList) || !j.shotList.length || Y.matchOn?.() ||
          (now.liveMatch?.match?.live && !now.liveMatch.match.done)) return;
      const prev=rec(now,meta.id), mr=mrOf(now,meta.id);
      if (!prev || !sameRun(prev,meta) || prev.club!==meta.club || prev.home!==meta.home ||
          (mr && !sameRun({...mr,gcRun:mr.gcRun||meta.gcRun,hShots:mr.hStats?.TotalShots,aShots:mr.aStats?.TotalShots},meta))) return;
      const r=withShots({...prev},mr,{...j,shotMen:raw?.shotMen});
      if (!r.shotList || JSON.stringify([prev.shotList,prev.shotFm])===JSON.stringify([r.shotList,r.shotFm])) return;
      if (!put(now,meta.id,r)) return;
      // A report already open on the grid can upgrade in place.
      document.querySelectorAll('.vz-card[data-vzid]').forEach(card=>{
        if (card.dataset.vzid!==meta.id || !hasShots(r)) return;
        if (!card.querySelector('[data-vzph="shot"]')) {
          card.querySelector('.vz-seg')?.insertAdjacentHTML('beforeend','<button type="button" role="tab" aria-selected="false" data-vzph="shot">슈팅</button>');
        }
        if (card.dataset.vzon==='shot') card.querySelector('.vz-body').innerHTML=shotBody(r,mr,card.querySelector('[data-vzteam][aria-pressed="true"]')?.dataset.vzteam);
      });
    } catch (_) { /* Older DLL / dashboard closed: keep the validated grid. */ }
  }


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
      var rw = opt.ring === 'w';   // bridge-v1: 'w' = the wanted shape's places (원하는 모양), else the board's slots
      ring = opt.plan.map(function (p) { var q = at[cn(p.nm)], X = sx(p.y), Yp = sy(p.x); return (q && Math.hypot(sx(q.y) - X, sy(q.x) - Yp) > 16 ? '<line class="vz-mv" x1="' + X.toFixed(1) + '" y1="' + Yp.toFixed(1) + '" x2="' + sx(q.y).toFixed(1) + '" y2="' + sy(q.x).toFixed(1) + '"/>' : '') + '<circle class="vz-pl' + (rw ? ' w' : '') + '" cx="' + X.toFixed(1) + '" cy="' + Yp.toFixed(1) + '" r="11"><title>' + esc(ln(p.nm) + (rw ? ' 목표 자리' : ' 전술판 자리') + (p.pos ? ' (' + (POSKO[p.pos] || p.pos) + ')' : '')) + '</title></circle>'; }).join('');
    }
    if (!small) tags(D);
    var dots = D.map(function (o) {
      var q = o.q, X = o.X.toFixed(1), Yp = o.Y.toFixed(1), nm = o.t.length > 10 ? o.t.slice(0, 9) + '…' : o.t;
      var mc = opt.cls && opt.cls[kOf(q)];
      return '<g class="vz-d' + (q.sub ? ' sub' : '') + (mc ? ' m' + mc : '') + '"><circle cx="' + X + '" cy="' + Yp + '" r="' + (small ? 10 : 12) + '"/><text x="' + X + '" y="' + (o.Y + 4).toFixed(1) + '" class="vz-n">' + esc(q.no != null ? q.no : '') + '</text>'
        + (!small && nm ? '<text x="' + o.tx.toFixed(1) + '" y="' + o.ty.toFixed(1) + '" class="vz-t">' + esc(nm) + '</text>' : '') + '<title>' + esc((cn(q.nm) || '#' + q.no) + (q.sub && !q.dim ? ' (교체)' : '')) + '</title></g>';
    }).join('');
    return '<svg class="vz-p' + (small ? ' sm' : '') + (opt.team ? ' ' + opt.team : '') + '" viewBox="0 0 ' + PW + ' ' + PH + '" role="img" aria-label="' + esc(opt.label || '평균 위치 지도') + '">' + lines(PW, PH) + ring + links + '<text x="8" y="17" class="vz-ar" text-anchor="start">' + esc(opt.arrow || '공격 ↑') + '</text>' + dots + '</svg>';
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

  // Shared pair-based analysis for HT/FT, opponent scouting and the tactics lab.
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
  // ── 패스 연결 · direction is significant both for the map and for the table ─────────────
  const passColors = ['#6f88b8', '#1fb39a', '#46e07a', '#d4f28a'];
  const passWidths = [1.4, 2.3, 3.2, 4];
  const passLevels = ['적음', '보통', '많음', '가장 많음'];

  function passRoutes(r, at) {
    const scale = isR(r), routes = new Map(), best = {}, incoming = {}, outgoing = {};
    // Collapse duplicate entries only within a direction. The optional FM size is not a count.
    for (const [from, to, value] of r.links || []) {
      const a = +from, b = +to, n = +value;
      if (a === b || !Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(n) || n <= 0) continue;
      const key = a + '>' + b, prev = routes.get(key)?.n || 0;
      routes.set(key, {a, b, n: scale ? Math.max(n, prev) : n + prev});
    }
    let omitted = 0;
    const eligible = [];
    for (const link of routes.values()) {
      const {a, b, n} = link;
      if (!best[a] || n > best[a].n) best[a] = link;
      if (!at[a] || !at[b]) { omitted += scale ? 1 : n; continue; }
      incoming[b] = (incoming[b] || 0) + n;
      outgoing[a] = (outgoing[a] || 0) + n;
      if (n < (scale ? 0.1 : 3)) continue;
      link.level = scale ? (n >= 0.8 ? 3 : n >= 0.6 ? 2 : n >= 0.4 ? 1 : 0) : band(n, false);
      eligible.push(link);
    }
    const shown = eligible.sort((x,y) => y.n - x.n).slice(0, 40);
    const visible = new Set(shown);
    for (const link of shown) {
      const back = routes.get(link.b + '>' + link.a);
      link.paired = visible.has(back);
      link.back = back?.n || 0;
    }
    return {shown, best, incoming, outgoing, omitted};
  }

  function passArrow(link, dots, levels) {
    const {a, b, paired, level} = link, from = dots[a], to = dots[b];
    const dx = to.x - from.x, dy = to.y - from.y, distance = Math.hypot(dx, dy);
    // The local x-axis follows the pass. Reversing direction reverses the normal too.
    // Intersect each offset shaft with its two circles, including the arrow tip.
    const offset = paired ? 3.6 : 0;
    const edge = p => Math.sqrt(p.radius * p.radius - offset * offset);
    const start = edge(from), length = distance - start - edge(to);
    if (length <= 0) return '';
    const w = passWidths[level] / 2, head = Math.min(7 + 2*w, length * 0.78);
    const wing = Math.min(2.5 + 1.25*w, paired && length < 2*head ? 3.3 : 5);
    const shaft = length - head, angle = Math.atan2(dy,dx) * 180 / Math.PI;
    const path = 'M0 ' + (-w) + 'H' + shaft + 'V' + (-wing) + 'L' + length + ' 0L' + shaft + ' ' + wing + 'V' + w + 'H0Z';
    return '<path data-pass-from="' + a + '" data-pass-to="' + b + '" data-pass-band="' + level
      + '" fill="' + passColors[level] + '" transform="translate(' + from.x + ' ' + from.y + ') rotate(' + angle
      + ') translate(' + start + ' ' + offset + ')" d="' + path + '"><title>'
      + esc(from.name + ' → ' + to.name + ' · ' + levels[level]) + '</title></path>';
  }

  function passPitch(P, shown, levels, team, weight) {
    const W = 340, H = 520, dots = {};
    // passmap-v3 (jacob 12-22 "보기좋게 · 정보도 더"): circle size follows pass involvement, last name under each circle,
    // a gold ring on the busiest player. weight = {no: involvement}; without it every circle keeps the old size.
    const most = Math.max(0, ...P.map(q => +weight?.[q.no] || 0));
    const hub = most > 0 ? P.slice().sort((x,y) => (+weight[y.no] || 0) - (+weight[x.no] || 0))[0].no : null;
    P.forEach(q => {
      dots[q.no] = {x: q.y * W, y: (1 - q.x) * H, radius: most > 0 ? 11 + 6 * (+weight[q.no] || 0) / most : 14, name: cn(q.nm) || q.no + '번'};
    });
    // Only nudge centres too close for two small shirts and an arrow. Work in SVG
    // coordinates before rendering, with no DOM measurement or layout callbacks.
    const points = Object.values(dots);
    const move = (p, dx, dy) => {
      p.x = Math.max(0, Math.min(W, p.x + dx));
      p.y = Math.max(0, Math.min(H, p.y + dy));
    };
    for (let step = 0; step < 4; step++) {
      let moved = false;
      for (let i = 1; i < points.length; i++) for (let j = 0; j < i; j++) {
        const p = points[i], q = points[j], dx = p.x-q.x, dy = p.y-q.y, dist = Math.hypot(dx,dy);
        if (dist >= 26.9) continue;
        const shift = (27-dist)/2, angle = dist ? Math.atan2(dy,dx) : i * 2.4;
        const x = shift * Math.cos(angle), y = shift * Math.sin(angle);
        move(p,x,y);
        move(q,-x,-y);
        moved = true;
      }
      if (!moved) break;
    }
    for (const p of points) for (const q of points) {
      if (p !== q) p.radius = Math.min(p.radius, Math.max(9, (Math.hypot(q.x-p.x,q.y-p.y) - 9) / 2));
    }
    const arrows = shown.slice().reverse().map(link => passArrow(link, dots, levels)).join('');
    const shirts = P.map(q => {
      const p = dots[q.no];
      return '<g transform="translate(' + p.x + ' ' + p.y + ')"><title>' + esc(p.name)
        + '</title><circle r="' + p.radius.toFixed(1) + '" fill="#15191e" stroke="' + (q.no === hub ? '#f5c451' : '#fff') + '" stroke-width="' + (q.no === hub ? 2.4 : 1.6) + '"/>'
        + '<text y="0.35em" font-size="' + Math.min(12, p.radius).toFixed(1) + '">' + esc(q.no) + '</text>'
        + '<text class="vz-pm-nm" y="' + (p.radius + 10.5).toFixed(1) + '">' + esc(ln(p.name)) + '</text></g>';
    }).join('');
    return '<div class="vz-pm-field"><svg role="img" aria-label="' + esc(team) + ' 패스 연결 지도" viewBox="-15 -15 370 550">'
      + lines(W,H) + arrows + shirts + '</svg>↑ 공격 방향</div>';
  }

  function passReading(r, P, at, info) {
    const {shown, incoming, outgoing} = info, top = shown[0], a = at[top.a], b = at[top.b];
    const name = q => esc(cn(q.nm) || q.no + '번');
    let text = '패스는 <b>' + name(a) + ' → ' + name(b) + '</b> 방향으로 가장 많이 이어졌어요.';
    if (top.back >= (isR(r) ? 0.6 : 13)) {
      const side = Math.max(a.y,b.y) < 0.33 ? '왼쪽 측면에서 ' : Math.min(a.y,b.y) > 0.67 ? '오른쪽 측면에서 ' : '';
      text += ' 두 선수가 ' + side + '패스를 자주 주고받았어요.';
    }
    // Compare direction strengths, never present their sums as FM pass counts.
    const keeper = gkOf(r,P), gap = q => incoming[q.no] - (outgoing[q.no] || 0);
    const receiver = P.filter(q => q !== keeper && incoming[q.no] >= (isR(r) ? 0.4 : 7)
      && (outgoing[q.no] || 0) <= incoming[q.no] * 0.4).sort((x,y) => gap(y) - gap(x))[0];
    if (receiver) text += ' <b>' + name(receiver) + '</b> 선수는 받은 패스에 비해 돌려준 패스가 적었어요.';
    return '<p class="vz-say">' + text + '</p>';
  }

  function passTable(r, squad, best, info, men) {
    const names = {}, totals = !isR(r) && !r.pt ? touches(r,squad.st) : {};
    for (const q of squad.st.concat(squad.sub)) names[q.no] = cn(q.nm);
    const total = q => r.pt?.[q.no]?.[0] ?? totals[q.no];
    const top = Math.max(0, ...squad.st.map(q => +total(q) || 0)), lanes = {};
    for (const link of info?.shown || []) lanes[link.b] = (lanes[link.b] || 0) + 1;   // drawn routes into each player, never a pass count
    const keys = !!men && squad.st.some(q => men[q.no]?.keyPasses != null);
    const rows = squad.st.slice().sort((x,y) => (total(y) ?? -1) - (total(x) ?? -1)).map(q => {
      const target = best[q.no]?.b, pct = r.pt?.[q.no]?.[1];
      const who = target == null ? '–' : target + (names[target] ? ' ' + ln(names[target]) : '번');
      const n = total(q), wide = top > 0 && n != null ? Math.round(100 * n / top) : 0;
      return '<tr><td><div><span>' + esc(q.no) + '</span>' + esc(names[q.no] || '–') + '</div></td>'
        + '<td class="vz-pm-inv"><b>' + esc(n ?? '–') + '</b><i><i style="width:' + wide + '%"></i></i></td><td>' + (pct == null ? '–' : esc(pct) + '%') + '</td>'
        + (keys ? '<td>' + esc(men[q.no]?.keyPasses ?? '–') + '</td>' : '')
        + '<td>' + (lanes[q.no] || 0) + '</td>'
        + '<td title="' + esc(names[target] || '') + '">' + esc(who) + '</td></tr>';
    }).join('');
    return '<table class="vz-pm-table' + (keys ? ' vz-pm-k' : '') + '"><thead><tr><th>선수</th><th title="패스를 주고받은 횟수">관여</th><th>성공률</th>' + (keys ? '<th>키패스</th>' : '')
      + '<th title="이 선수에게 패스를 자주 보낸 동료 수">받는 길</th><th>가장 많이 준 상대</th></tr></thead><tbody>'
      + rows + '</tbody></table>';
  }

  function passBody(d, r, side = 'us', mr = null) {
    const op = r.op, theirPos = op?.pas?.length >= 7 ? op.pas : op?.att;
    const canSwitch = theirPos?.length >= 7 && op?.links?.some(k => k[2] > 0), away = canSwitch && side === 'op';
    const us = r.club || d?.club || '우리 팀', them = r.opp || '상대 팀';
    const toggle = canSwitch ? '<div class="vz-sh-switch" role="group" aria-label="패스 연결 팀 선택">'
      + '<button type="button" data-vzpass="us" aria-pressed="' + !away + '">' + esc(us) + '</button>'
      + '<button type="button" data-vzpass="op" aria-pressed="' + away + '">' + esc(them) + '</button></div>' : '';
    // Opponent records use their own attacking frame. Older records only have att.
    const team = away ? {pos:{pas:theirPos}, lk:'r', links:op.links, pt:op.pt} : r;
    const squad = players(team, team.pos?.pas?.length ? 'pas' : 'all'), P = squad.st, at = {};
    P.forEach(q => { at[q.no] = q; });
    const info = passRoutes(team,at), scale = isR(team), levels = scale ? passLevels : BANDS;
    const sub = info.omitted ? '<p class="vz-src">교체 선수가 낀 패스' + (scale ? '는' : ' ' + info.omitted + '회는') + ' 그림에서 빠졌어요.</p>' : '';
    if (P.length < 7 || !info.shown.length) {
      const message = !team.links?.length ? '이 경기는 패스 연결 기록이 없어요.'
        : P.length < 7 ? '평균 위치 기록이 부족해서 패스 지도를 그릴 수 없어요.' : '표시 기준에 맞는 패스 연결이 없어요.';
      return toggle + '<p class="vz-empty">' + message + '</p>' + (P.length >= 7 ? sub : '');
    }
    const key = '<div class="vz-pm-key">' + levels.map((label,i) => '<span><i style="background:' + passColors[i]
      + ';height:' + passWidths[i] + 'px"></i>' + label + '</span>').join('') + '</div>';
    const help = '<p class="vz-pm-help">원은 평균 위치, 숫자는 등번호, 화살표는 패스 방향을 뜻해요. 원이 클수록 패스에 많이 관여했고, 금색 테두리가 가장 많이 관여한 선수예요.<br>'
      + (scale ? '굵기와 색은 FM 패스맵 기준이에요. 패스가 많을수록 화살표가 굵어요.' : '굵기와 색은 각 방향으로 보낸 패스 횟수를 나타내요.')
      + '<br>' + P.length + '명 사이에서 패스가 많은 경로를 최대 40개까지 표시해요.</p>';
    const weight = {}, counted = !scale && !team.pt ? touches(team,P) : {};
    P.forEach(q => { weight[q.no] = team.pt?.[q.no]?.[0] ?? counted[q.no] ?? 0; });
    // Match men by shirt number on the side shown; an old record without them simply has no 키패스 column.
    let men = null;
    try {
      const list = mr && (away === !!r.home ? mr.aMen : mr.hMen);
      if (Array.isArray(list)) { men = {}; list.forEach(p => { if (p && p.no != null && men[p.no] == null) men[p.no] = p; }); }
    } catch (e) { men = null; }
    const where = (a,b) => {
      const y = (a.y + b.y) / 2, lane = y < 0.36 ? '왼쪽' : y > 0.64 ? '오른쪽' : '가운데', dx = b.x - a.x;
      return lane + (dx > 0.08 ? ' · 앞으로' : dx < -0.08 ? ' · 뒤로' : ' · 옆으로');
    };
    const tops = info.shown.slice(0,3).map(l => '<div><b>' + esc(l.a + ' ' + ln(cn(at[l.a].nm) || '')) + ' → ' + esc(l.b + ' ' + ln(cn(at[l.b].nm) || ''))
      + '</b><small>' + where(at[l.a],at[l.b]) + ' · ' + esc(levels[l.level]) + '</small></div>').join('');
    return '<div class="vz-pm">' + passPitch(P,info.shown,levels,away ? them : us,weight)
      + '<div class="vz-side">' + toggle + passReading(team,P,at,info) + '<div class="vz-pm-top">' + tops + '</div>' + key + passTable(team,squad,info.best,info,men)
      + help + sub + '</div></div>';
  }

  // ── ㉒ 두 선수 (desk10, jacob 'Addon 21–27' 12-09 '동선 겹쳐보기'): two starters' average places with and without the ball.
  //    FM gives one average place per phase (no tracks), so this says what those places can: how far each moves up when we
  //    win the ball, how far apart the two stand, and whether they share one of 6 × 4 zones in attack (the package's grid).
  var TWO = { id: '', a: '', b: '' };
  var ZX = ['우리 박스 앞', '우리 진영', '중앙선 뒤', '중앙선 앞', '상대 진영', '상대 박스 앞'], ZY = ['왼쪽 측면', '왼쪽 안쪽', '오른쪽 안쪽', '오른쪽 측면'];
  function zoneOf(q) { return [Math.min(5, Math.max(0, Math.floor(q.x * 6))), Math.min(3, Math.max(0, Math.floor(q.y * 4)))]; }
  function twoBody(d, r) {
    var A = {}, D = {}, len = +r.len || 105, wid = +r.wid || 68; players(r, 'att').st.forEach(function (q) { A[kOf(q)] = q; }); players(r, 'def').st.forEach(function (q) { D[kOf(q)] = q; });
    var g = gkOf(r, players(r, 'att').st), ks = Object.keys(A).filter(function (k) { return D[k] && A[k] !== g; });
    if (ks.length < 2) return '<p class="vz-empty">두 장면(공격 때 · 수비 때)에 함께 있는 선수가 적어서 비교할 수 없어요.</p>';
    var dist = function (p, q) { return Math.hypot((p.x - q.x) * len, (p.y - q.y) * wid); };
    if (TWO.id !== r.id || ks.indexOf(TWO.a) < 0 || ks.indexOf(TWO.b) < 0 || TWO.a === TWO.b) {   // first look: the two who stood closest in the attacking half
      var best = null; ks.forEach(function (a, i) { ks.slice(i + 1).forEach(function (b) { var p = A[a], q = A[b], dd = dist(p, q) - (p.x + q.x) * 6; if (!best || dd < best[2]) best = [a, b, dd]; }); });
      TWO.id = r.id; TWO.a = best[0]; TWO.b = best[1];
    }
    var a = TWO.a, b = TWO.b, pa = A[a], pb = A[b], da = D[a], db = D[b];
    var others = Object.keys(A).filter(function (k) { return k !== a && k !== b; }).map(function (k) { var q = A[k]; return { no: q.no, nm: q.nm, x: q.x, y: q.y, sub: 1, dim: 1 }; });
    var ghost = [[da, pa, 'a'], [db, pb, 'b']].map(function (z) { var X0 = sx(z[0].y), Y0 = sy(z[0].x), X1 = sx(z[1].y), Y1 = sy(z[1].x);
      return '<line class="vz-2l ' + z[2] + '" x1="' + X0.toFixed(1) + '" y1="' + Y0.toFixed(1) + '" x2="' + X1.toFixed(1) + '" y2="' + Y1.toFixed(1) + '"/><circle class="vz-2g ' + z[2] + '" cx="' + X0.toFixed(1) + '" cy="' + Y0.toFixed(1) + '" r="9"/>'; }).join('');
    var za = zoneOf(pa), zb = zoneOf(pb), same = za[0] === zb[0] && za[1] === zb[1];
    var box = same ? (function () { var x0 = 14 + za[1] / 4 * (PW - 28), x1 = 14 + (za[1] + 1) / 4 * (PW - 28), y1 = sy(za[0] / 6), y0 = sy((za[0] + 1) / 6); return '<rect class="vz-2z" x="' + x0.toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + (x1 - x0).toFixed(1) + '" height="' + (y1 - y0).toFixed(1) + '"/>'; })() : '';
    var up = function (q0, q1) { var m = Math.round((q1.x - q0.x) * len); return m >= 2 ? '앞으로 <b>' + m + ' m</b>' : m <= -2 ? '뒤로 <b>' + -m + ' m</b>' : '<b>거의 그대로</b>'; };
    var opt = function (sel, other) { return ks.slice().sort(function (x, y) { return (A[x].no || 99) - (A[y].no || 99); }).map(function (k) { return '<option value="' + esc(k) + '"' + (k === sel ? ' selected' : '') + (k === other ? ' disabled' : '') + '>' + esc((A[k].no != null ? A[k].no + ' ' : '') + ln(A[k].nm || k)) + '</option>'; }).join(''); };
    var na = esc(ln(pa.nm || a)), nb = esc(ln(pb.nm || b)), z = function (q) { var t = zoneOf(q); return ZX[t[0]] + ' ' + ZY[t[1]]; };
    var hl = [{ no: pa.no, nm: pa.nm, x: pa.x, y: pa.y }, { no: pb.no, nm: pb.nm, x: pb.x, y: pb.y }];
    return '<div class="vz-row">' + pitch(others.concat(hl), { links: box + ghost, cls: (function () { var c = {}; c[a] = '2a'; c[b] = '2b'; return c; })(), label: '두 선수 평균 자리' })
      + '<div class="vz-side"><div class="vz-2s"><label>첫 번째 <select data-vz2="a">' + opt(a, b) + '</select></label><label>두 번째 <select data-vz2="b">' + opt(b, a) + '</select></label></div>'
      + '<p class="vz-say">' + (same ? '공격 때 둘이 <b>같은 칸</b>(' + esc(z(pa)) + ')에 섰어요. 한 자리를 둘이 나눠 쓴 셈이라, 한 명은 다른 길로 뛰게 하면 넓게 쓸 수 있어요.' : (dist(pa, pb) < 12 ? '다른 칸이지만 ' + Math.round(dist(pa, pb)) + ' m로 가까이 섰어요: ' : '공격 때 둘은 다른 칸에 섰어요: ') + na + ' ' + esc(z(pa)) + ' · ' + nb + ' ' + esc(z(pb)) + '.') + '</p>'
      + '<div class="vz-2t"><div><small>둘 사이 · 공격 때</small><b>' + Math.round(dist(pa, pb)) + ' m</b></div><div><small>둘 사이 · 수비 때</small><b>' + Math.round(dist(da, db)) + ' m</b></div>'
      + '<div><small>' + na + ' · 공을 가지면</small><span>' + up(da, pa) + '</span></div><div><small>' + nb + ' · 공을 가지면</small><span>' + up(db, pb) + '</span></div></div>'
      + '<p class="vz-lgd"><span><i class="ac m2a"></i>' + na + '</span><span><i class="ac m2b"></i>' + nb + '</span><span><i class="pl"></i>수비 때 자리 → 공격 때 자리</span>' + (same ? '<span><i class="zz"></i>함께 선 칸 (경기장 6 × 4 칸)</span>' : '') + '</p>'
      + '<p class="vz-src">' + esc(src(r)) + ' · 경기 전체 평균 자리라 장면마다 움직인 길은 아니에요.</p></div></div>';
  }

  // ── 매치센터 › 지난 경기: one card, one tab row 계획 · 공격 때 · 수비 때 · 패스 연결 (Fable ①-5) ───────────────
  // VizFm.ShotZones order. The binding gives named regions, not their polygons.
  // Use the same boundaries for shading and subtracting mapped attempts.
  function shotZones(w,depth) {
    const mid=w/2, l=mid-20.16, r=mid+20.16, a=mid-9.16, b=mid+9.16;
    // [left, distance from goal line, right, far edge] in metres, attacking upwards.
    return [null,[0,27,w,depth],[l,16.5,mid,27],[0,0,l,10],[mid,16.5,r,27],[r,0,w,10],
      [0,10,l,27],[r,10,w,27],[l,0,a,8.25],[l,8.25,a,16.5],[a,5.5,b,16.5],
      [b,0,r,8.25],[b,8.25,r,16.5],[a,0,b,5.5]];
  }
  function shotSummary(r,mr,k,all) {
    const f=shotFacts(r,mr,k), count={g:0,m:0,p:0,s:0,b:0}, by=new Map();
    const L=r.len>=90 && r.len<=120?+r.len:105, W=r.wid>=55 && r.wid<=90?+r.wid:68;
    const dots=all.filter(a=>a[0]===f.s).map(([,no,x,y,u,v,c,t])=>{
      const p=by.get(no) || [no,0,0,0,0];
      p[1]++; count[c]++; if (c==='s' || c==='g') p[2]++; if (c==='g') p[4]++;
      by.set(no,p);
      return {no,c,t,x:y*W,y:(1-x)*L,u:v*W,v:(1-u)*L};
    });
    const depth=Math.max(W*0.54,...dots.map(p=>Math.max(p.y,p.v)+3));
    const boxes=shotZones(W,depth), left=Array(14).fill(null);
    let listed=0, inside=0;
    f.zones.forEach(([id,n])=>{left[id]=n; listed+=n; if (id>=8) inside+=n;});
    // Exact matches first. With approximate boundaries, consume the nearest
    // remaining FM cell only when the totals require it. Unknown cells stay unknown.
    const missing=Math.max(0,(f.n??Math.max(dots.length,listed))-dots.length);
    let remain=listed;
    const distance=(p,[x,y,u,v])=>Math.hypot(Math.max(0,x-p.x,p.x-u),Math.max(0,y-p.y,p.y-v));
    const others=[];
    for (const p of dots) {
      const id=boxes.findIndex((z,i)=>z && left[i]>0 && distance(p,z)===0);
      if (id>0) { left[id]--; remain--; } else others.push(p);
    }
    for (const p of others) {
      if (remain<=missing) break;
      let best=0;
      for (let i=1;i<=13;i++) if (left[i]>0 && (!best || distance(p,boxes[i])<distance(p,boxes[best]))) best=i;
      if (best) { left[best]--; remain--; }
    }
    const mappedIn=dots.filter(p=>p.y<=16.5 && Math.abs(p.x-W/2)<=20.16);
    const players=(f.fm.length?f.fm.slice():[...by.values()]).sort((a,b)=>b[1]-a[1] || b[4]-a[4] || b[2]-a[2] || a[0]-b[0]);
    const n=f.n ?? (listed || dots.length?Math.max(listed,dots.length):null);
    const partial=f.n==null && !!listed && !f.covered;
    const full=!partial && n!=null && n===dots.length;
    return {...f,W,depth,boxes,left,dots,count,players,missing,remain,mappedIn,n:partial?n+'+':n,full,
      target:f.target ?? (full?count.g+count.s:null), score:f.score ?? (full?count.g:null),
      inside:f.covered?inside:full?mappedIn.length:null};
  }
  function shotPitch(f) {
    const sx=580/f.W, sy=314/f.depth, mid=290;
    const X=x=>+(x*sx).toFixed(1), Y=y=>+(21+y*sy).toFixed(1);
    const box=(half,d)=>'M'+(mid-X(half))+' 21V'+Y(d)+'H'+(mid+X(half))+'V21';
    let grass='', labels='', paths='', points='';
    for (let i=0;i<8;i+=2) grass+='<rect y="'+(21+i*39.25)+'" width="580" height="39.25" fill="#fff" opacity=".032"/>';
    const arc=X(Math.sqrt(9.15**2-5.5**2));
    const lines='<g stroke="#efffef" fill="none" stroke-width="1.8" stroke-opacity=".63"><path d="M0 21H580'+box(20.16,16.5)+box(9.16,5.5)
      +'M'+(mid-arc)+' '+Y(16.5)+'A'+X(9.15)+' '+(9.15*sy).toFixed(1)+' 0 0 0 '+(mid+arc)+' '+Y(16.5)+'"/>'
      +'<path stroke="white" stroke-opacity="1" stroke-width="2.2" d="M'+(mid-X(3.66))+' 21V7H'+(mid+X(3.66))+'V21Z"/></g>'
      +'<circle cx="290" cy="'+Y(11)+'" r="2.4" fill="#efffef" opacity=".64"/>';
    const occupied=[];
    // Keep true starts and ends on the field. When shirts coincide, move the
    // number just enough to read it and connect it to the exact starting point.
    function place(x,y,r,limits=[0,1,580,335]) {
      for (let d=0;d<=62;d+=6) for (let j=0;j<(d?16:1);j++) {
        const a=j*Math.PI/8, u=Math.round(x+d*Math.cos(a)), v=Math.round(y+d*Math.sin(a));
        if (u<limits[0]+r || v<limits[1]+r || u>limits[2]-r || v>limits[3]-r) continue;
        if (occupied.every(p=>Math.hypot(p[0]-u,p[1]-v)>=p[2]+r+1)) {
          occupied.push([u,v,r]); return [u,v];
        }
      }
      return [Math.max(r,Math.min(580-r,x)),Math.max(r,Math.min(335-r,y))];
    }
    const peak=Math.max(1,...f.left);
    for (let i=1;f.zones.length && i<=13;i++) {
      const n=f.left[i];
      if (f.dots.length && !n) continue;
      const [a,b,c,d]=f.boxes[i], x=X(a), y=Y(b), w=X(c)-x, h=Y(d)-y;
      grass+='<rect data-shot-zone="'+i+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#f5d46a" fill-opacity="'+(n?(.12+.32*n/peak).toFixed(2):0)
        +'" stroke="#fff" stroke-opacity=".24" stroke-dasharray="4 3"><title>FM '+i+'구역 · '+(n==null?'기록 없음':n+'개')+'</title></rect>';
      const [u,v]=place(x+w/2,y+h/2,13,[x,y,x+w,y+h]);
      labels+='<text x="'+u+'" y="'+(v+5)+'" class="vz-sh-zone" opacity="'+(n?1:.65)+'">'+(n??'–')+'</text>';
    }
    for (const p of f.dots.slice().sort((a,b)=>(b.c==='g')-(a.c==='g'))) {
      const goal=p.c==='g', [name,color]=shotKinds[p.c], x=X(p.x), y=Y(p.y), radius=goal?13.5:11.5;
      const [u,v]=place(x,y,radius);
      const tip=(p.t?p.t+'′ · ':'')+(f.names.get(p.no)||p.no+'번')+' · '+name;
      paths+='<path d="M'+x+' '+y+'L'+X(p.u)+' '+Y(p.v)+'" fill="none" stroke="'+color+'" stroke-linecap="round" stroke-width="'+(goal?2.8:1.9)
        +'" opacity=".88"'+(p.c==='b'?' stroke-dasharray="4 4"':'')+'/>';
      if (Math.hypot(x-u,y-v)>2) paths+='<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="#fff" stroke-width="1"/><circle cx="'+x+'" cy="'+y+'" r="2.5" fill="'+color+'"/>';
      points+='<g data-shot="'+p.c+'"><title>'+esc(tip)+'</title><circle cx="'+u+'" cy="'+v+'" r="'+radius+'" fill="'+color+'" stroke="#091311" stroke-width="2.2"/>'
        +'<text x="'+u+'" y="'+(v+4.5)+'" class="vz-sh-no">'+p.no+'</text>';
      if (goal && p.t) {
        const [a,b]=place(u,v+23,9);
        points+='<text class="vz-sh-min" x="'+a+'" y="'+(b+4)+'">'+p.t+'′</text>';
      }
      points+='</g>';
    }
    return '<svg class="vz-sh-pitch" viewBox="0 0 580 335" role="img" aria-label="'+esc(f.label+' 슈팅 지도 · 골문은 위쪽')+'">'+grass+lines+paths+labels+points+'</svg>';
  }
  function shotComment(f) {
    if (!f.dots.length && f.zones.length) return '이 경기는 FM 구역 기록만 있어요';
    if (!f.dots.length) return f.n===0?'이 팀은 슈팅이 없었어요.':'이 팀의 슈팅 위치 기록이 없어요.';
    const goals=f.mappedIn.filter(p=>p.c==='g').length;
    if (goals && goals===f.score) return (goals===1?'득점은':'득점 '+goals+'개가 모두')+' <b>페널티 박스 안</b>에서 나왔어요.';
    if (f.count.p) return '지도에 잡힌 슈팅 중 <b>'+f.count.p+'개</b>가 골대에 맞았어요.';
    const [no,n]=f.players[0];
    return (f.fm.length?'':'지도에 잡힌 슈팅 중 ')+'<b>'+esc(f.names.get(no)||no+'번')+'</b>의 슈팅이 '+n+'개로 가장 많았어요.';
  }
  // shot-sum-v1 (PC 12-24: 유효 5, 득점 0, yet '키퍼가 막음 0', and the row added up to 4 of 9 shots): what FM counts for the whole match
  // comes first, and the shots no scene showed have a place of their own, so the row adds up to the 슈팅 figure
  function shotLegend(f,show) {
    const goals=f.credited??f.score, saved=f.target!=null && goals!=null?Math.max(0,f.target-goals):null;
    const n={g:f.score, p:f.wood??(f.dots.length?f.count.p:null), s:saved??(f.dots.length?f.count.s:null), m:f.dots.length?f.count.m:null, b:f.dots.length?f.count.b:null};
    const rest=f.n!=null && f.dots.length?f.n-(goals||0)-(n.p||0)-(n.s||0)-n.m-n.b:0;
    return Object.entries(shotKinds).map(([c,[label,color]])=>'<span><i style="background:'+color+'"></i>'+label+(show?' <b>'+show(n[c])+'</b>':n[c]!=null?' <b>'+n[c]+'</b>':'')+'</span>').join('')
      +(rest>0?'<span title="하이라이트에 나오지 않아 어떻게 끝났는지 모르는 슈팅"><i style="background:#8b93a1"></i>장면 없음 <b>'+rest+'</b></span>':'');
  }
  // goal-spot-v1: a goal the shot scenes missed gets the spot its own 2D replay shows (mod-shot642). The score still limits the dots.
  function withGoals(r,mr) {
    const rows=readShots(r.shotList).map(x=>x.a);
    if (!rows.length || !mr) return r.shotList;
    for (const c of Y.mods.shot642?.spots?.(mr) || []) {
      const s=c.home?'h':'a', goals=rows.filter(a=>a[0]===s && a[6]==='g'), f=shotFacts(r,mr,(s==='h')===!!r.home?'us':'op');
      if (f.score==null || goals.length>=f.score || goals.some(a=>a[7]===c.t || Math.abs(a[7]-c.t)<2)) continue;
      const no=c.no || (f.fm.filter(p=>p[4]>0).length===1?f.fm.find(p=>p[4]>0)[0]:0), p=[1-c.y,c.x,1-c.ty,c.tx].map(z=>Math.max(0,Math.min(1,z)));
      if (no) rows.push([s,no,...p,'g',Math.min(255,c.t)]);
    }
    return rows;
  }
  function goalSpots(mr) {
    document.querySelectorAll('.vz-card[data-vzon="shot"]').forEach(card=>{
      const d=Y.data?.(), r=card._vzmr===mr || card.dataset.vzid===String(mr.id)?recOr(d,mr):null;
      if (r) card.querySelector('.vz-body').innerHTML=shotBody(r,mr,card.querySelector('[data-vzteam][aria-pressed="true"]')?.dataset.vzteam);
    });
  }
  function shotBody(r,mr,k='us') {
    const all=reconcileShots(r,mr,withGoals(r,mr)), us=shotSummary(r,mr,'us',all), op=shotSummary(r,mr,'op',all);
    us.label=r.club||'우리 팀'; op.label=r.opp||'상대 팀';
    const f=k==='op'?op:us, other=f===op?us:op, show=n=>n??'–';
    const toggle=[us,op].map(t=>'<button type="button" data-vzteam="'+t.k+'" aria-pressed="'+(f===t)+'">'+esc(t.label)+' '+show(t.n)+'</button>').join('');
    const chips=[['슈팅',f.n],['유효 슈팅',f.target],['xG (FM)',f.xg],['박스 안',f.inside]]
      .map(([label,n])=>'<div><small>'+label+'</small><b>'+show(n)+'</b></div>').join('');
    const legend=shotLegend(f,show);
    const table=f.players.map(([no,n,on,,goals])=>'<tr><td><span>'+no+'</span>'+esc(f.names.get(no)||no+'번')+'</td><td>'+n+'</td><td>'+show(on)+'</td><td>'+(goals?'⚽'+(goals>1?' ×'+goals:''):goals===0?'–':'?')+'</td></tr>').join('');
    const missingGoal=Math.max(0,(f.score||0)-f.count.g);
    let help=f.dots.length?'점은 슈팅 위치 · 숫자는 등번호 · 선은 공이 간 길 · 점선은 수비가 막은 슈팅':f.zones.length?'구역의 숫자는 슈팅 수예요. 색이 진할수록 슈팅이 많아요.':'';
    if (f.dots.length && f.missing) help+='<br><b>하이라이트 밖 '+f.missing+'개</b>'+(f.remain?' · 구역 숫자로만 '+f.remain+'개 표시':'')+(f.missing>f.remain?' · 구역 미확인 '+(f.missing-f.remain)+'개':'');
    else if (f.dots.length) help+='<br>슈팅 위치와 궤적은 2D 장면으로 추정했어요. 장면이 없으면 FM 구역에 숫자만 표시해요.';
    if (missingGoal) help+='<br>득점 '+missingGoal+'개는 어디서 찼는지 기록에 없어서 점이 없어요.';
    if (f.zones.length && !f.covered) help+='<br>FM 구역 기록 일부만 확인됐어요. –는 기록이 없는 칸이에요.';
    const otherText=[(other===op?'상대 ':'우리 팀 ')+esc(other.label),other.n!=null?'슈팅 '+other.n+'개':'슈팅 기록 없음',
      other.target!=null?'유효 '+other.target+'개':'',other.inside!=null?'박스 안 '+other.inside+'개':''].filter(Boolean).join(' · ');
    return '<div class="vz-sh"><div>'+shotPitch(f)+'<p class="vz-sh-help">'+help+'</p><p class="vz-sh-note">'+otherText+'</p></div>'
      +'<div><div class="vz-sh-switch" role="group" aria-label="슈팅 팀 선택">'+toggle+'</div><p class="vz-sh-note">'+shotComment(f)+'</p>'
      +'<div class="vz-sh-chips">'+chips+'</div><div class="vz-sh-key">'+legend+'</div>'
      +(f.dots.length && (!f.full || missingGoal)?'<p class="vz-sh-help">'+['득점',f.target!=null?'선방':'',f.wood!=null?'골대':''].filter(Boolean).join(', ')+' 숫자는 FM 전체 기록, 나머지 결과는 지도에 표시된 슈팅 기준이에요.</p>':'')
      +(table?'<table class="vz-sh-table"><thead><tr><th>선수'+(f.fm.length?'':' · 지도 기준')+'</th><th>슈팅</th><th>유효</th><th>골</th></tr></thead><tbody>'+table+'</tbody></table>':'')
      +'</div></div>';
  }

  // analysis-a-v1: both teams' per-shot pitches side by side for 매치센터 › 경기 분석 (the 슈팅 tab keeps the full view).
  function shotMini(d, mr, side) {
    try {
      css();
      const r=recOf(d,mr);
      if (!r || !readShots(r.shotList).length) return '';
      const all=reconcileShots(r,mr,withGoals(r,mr)), show=n=>n??'–', k=side==='op'?'op':'us';
      const facts={us:shotSummary(r,mr,'us',all),op:shotSummary(r,mr,'op',all)}, f=facts[k];
      const name=t=>(t==='us'?r.club:r.opp)||(t==='us'?'우리 팀':'상대 팀');
      const toggle=['us','op'].map(t=>'<button type="button" class="md-btn" data-md642="shots" data-value="'+t+'" aria-pressed="'+(t===k)+'">'+esc(name(t))+' '+show(facts[t].n)+'</button>').join('');
      const legend=shotLegend(f);
      return '<div class="vz-mini"><div class="vz-mini-h"><div class="vz-sh-switch" role="group" aria-label="슈팅 팀 선택">'+toggle+'</div>'
        +'<span>유효 '+show(f.target)+(f.xg!=null?' · xG '+f.xg:'')+(f.inside!=null?' · 박스 안 '+f.inside:'')+'</span></div>'
        +shotPitch(f)+(f.dots.length?'<div class="vz-sh-key">'+legend+'</div>':'')+'</div>';
    } catch (e) { return ''; }
  }

  function tabsOf(r, planHtml) {
    const T=[];
    if (planHtml) T.push(['plan','계획']);
    if (usable(r)) {
      T.push(['att','공격 때'],['def','수비 때']);
      if (r.src==='fm' || r.links?.length) T.push(['pass','패스 연결']);
      if (players(r,'att').st.length>=7 && players(r,'def').st.length>=7) T.push(['two','두 선수']);
    }
    if (hasShots(r)) T.push(['shot','슈팅']);
    return T;
  }
  function tabPref(T) { var v = ''; try { v = localStorage.getItem('yagobi.viz.ph') || ''; } catch (e) { } return T.some(function (t) { return t[0] === v; }) ? v : T.some(t=>t[0]==='att')?'att':'shot'; }
  function body(d, r, ph, mr) {
    if (ph === 'shot') return shotBody(r,mr);
    if (ph === 'pass') return passBody(d, r, 'us', mr);
    if (ph === 'two') return twoBody(d, r);
    var S = players(r, ph), P = S.st;
    if (P.length < 7) return '<p class="vz-empty">' + (ph === 'att' ? '공을 가진' : '공이 없던') + ' 장면이 적어서 이 보기는 비어 있어요.</p>';
    var pl = mr && Y.vizPlan && ph === 'att' ? Y.vizPlan(d, mr) : null;   // the board is the in-possession one: no rings on 수비 때 (Fable 빌드 22)
    var top = P.reduce(function (t, q) { return Math.max(t, q.n || 0); }, 0);
    var subs = S.sub.filter(function (q) { return (q.n || 0) >= top * 0.15; }).map(function (q) { return { no: q.no, nm: q.nm, x: q.x, y: q.y, sub: 1 }; });
    var say = sayOf(d, r, ph), M = meters(r, P);
    // bridge-v1 ①②: in attack the board's slots are stretched onto the team's real spread, dots coloured by how far each man stood from his
    var G = ph === 'att' && mr && r.src === 'fm' ? gap(d, r, mr, 'att') : null, cls = null, fit = pl;
    if (G) { cls = {}; G.rows.forEach(function (x) { if (x.cls) cls[kOf(x.q)] = x.cls; }); fit = pl.map(function (p) { var f = G.F[cn(p.nm)]; return f ? { nm: p.nm, pos: p.pos, x: f.x, y: f.y } : p; }); }
    return '<div class="vz-row">' + pitch(P.concat(subs), { plan: fit, cls: cls, label: ph === 'att' ? '공격 때 평균 위치' : '수비 때 평균 위치' }) + '<div class="vz-side">' + (say ? '<p class="vz-say">' + say + '</p>' : '')
      + chips(M, M && usual(d, r, ph), ph) + '<p class="vz-lgd">' + (pl ? '<span><i class="pl"></i>' + (G ? '전술판 칸 (실제 범위에 맞춤)' : '전술판 칸') + '</span>' : '') + '<span><i class="ac"></i>실제 평균 자리</span>' + (G ? '<span><i class="ac m1"></i>4 m 넘게 떨어짐</span><span><i class="ac m2"></i>8 m 넘게</span>' : '') + (subs.length ? '<span><i class="sb"></i>교체 선수 (모양 계산에서 뺌)</span>' : '') + '</p>'
      + gapSide(d, r, G) + '</div></div>';
  }
  // map-ft-v1 (PC 4a117ba2 #34): FM files the post-match read only after 계속. Until then 경기 지도 uses the
  // full-time result-screen read (d.vizHt, '|ft'), the same record the FT report's pass links already use.
  function recOr(d, mr) {
    var r = recOf(d, mr);
    if (r || !mr || !mr.home) return r;
    try { var f = repRec(d, mr, true, true); return f && ((f.links && f.links.length) || usable(f)) ? f : null; } catch (e) { return null; }
  }
  function report(d, mr, planHtml) {
    css();
    var r = recOr(d, mr);
    if (!r || (!usable(r) && !hasShots(r)) || (mr.gcRun && r.gcRun && r.gcRun!==mr.gcRun))
      return planHtml ? '<div class="card gmd-c gmd-pitch">' + planHtml + '</div>' : '';
    var T = tabsOf(r, planHtml), ph = tabPref(T);
    var seg = '<div class="vz-seg" role="tablist">' + T.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (t[0] === ph) + '" data-vzph="' + t[0] + '"' + (t[0] === ph ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>';
    const shots=T.some(t=>t[0]==='shot'), result=res({...mr,mineHome:r.home});
    const title=shots ? [r.club,result?result.f+'–'+result.a:'',r.opp,mr.comp?'· '+mr.comp:'',r.home?'· 홈':'· 원정'].filter(Boolean).join(' ') : src(r);
    return '<div class="card gmd-c vz-card'+(shots?' vz-has-shots':'')+'" data-vzid="' + esc(mr.id) + '" data-vzon="' + ph + '"><div class="vz-hd"><h4>🗺️ '+(shots?'경기 지도':'실제로 선 자리')+'<small>' + esc(title) + '</small></h4>' + seg + '</div>'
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
  // the matches the lab looks at: this club's, FM's own numbers once there are any, the last 5 with this shape
  function labSet(d, form) {
    var S = get(d), f = String(form || d.formation || '').match(/\d(?:\s*-\s*\d){2,4}/), fm = f ? f[0].replace(/\s+/g, '') : '';
    var all = Object.keys(S.m).map(function (k) { return S.m[k]; }).filter(function (r) { return r && r.club === d.club && usable(r); })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    if (all.some(function (r) { return r.src === 'fm'; })) all = all.filter(function (r) { return r.src === 'fm'; });   // FM's own numbers once there are any (Fable: 2D only as a fallback)
    var L0 = all.filter(function (r) { return !fm || plan(r) === fm; }).slice(0, 5);
    if (!L0.length && fm) { var f2 = String(d.formation || '').match(/\d(?:\s*-\s*\d){2,4}/); f2 = f2 ? f2[0].replace(/\s+/g, '') : ''; if (f2 && f2 !== fm) { var L2 = all.filter(function (r) { return plan(r) === f2; }).slice(0, 5); if (L2.length) { L0 = L2; fm = f2; } } }   // the lab's shape name can differ from FM's (4-1-2-3 ↔ 4-3-3)
    L0.fm = fm; L0.all = all; return L0;
  }
  function lab(d, form, st, tab, stn) {
    css();
    var L0 = labSet(d, form), fm = L0.fm, all = L0.all;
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
    // tsim-v1 (jacob 12-10 '예상 → 실제'): the lab's sketch of this plan (마무리 · 공 없을 때) against the shape FM measured
    var vs = ''; try { var TS = Y.mods.tacsim, ex = TS && Y.mods.tactic && Y.mods.tactic.expShape ? Y.mods.tactic.expShape(d) : null, sh = function (P) { var Ls = linesOf(R0, P); return Ls && !Ls.plan ? Ls.map(function (l) { return l.length; }).join('-') : ''; };
      if (ex && (!form || ex.form === form)) vs = TS.versus(ex, sh(BA), sh(BD)); } catch (e) { vs = ''; }
    var side = '<div class="vz-lt"><h5>다듬을 때 볼 것</h5>' + vs + (sa ? '<p class="vz-say">' + sa + '</p>' : '') + (sd ? '<p class="vz-say">' + sd + '</p>' : '') + lone
      + (rest.length < 3 ? '<p class="vz-src">다른 경기 지도가 3개 넘게 쌓이면 미터 숫자 아래에 평소와 차이가 나와요.</p>' : '') + '</div>';
    // bridge-v1: one tab row inside the fold — 모양 (above) · 전술판과 차이 · 내 축구 · 바꾼 뒤 · 원하는 모양 (FM's numbers only: the board is compared to FM's places)
    var T = [['shape', '모양'], ['gap', '전술판과 차이'], ['goal', '내 축구'], ['want', '원하는 모양'], ['note', '바꾼 뒤'], ['eng', '🔬 엔진 노트']], fmOnly = R0.src === 'fm';
    if (!fmOnly) T = T.slice(0, 1);
    var lt = tab || ''; if (!lt) { try { lt = localStorage.getItem('yagobi.viz.lt') || ''; } catch (e) { } }
    if (!T.some(function (t) { return t[0] === lt; })) lt = 'shape';
    var wk = ''; try { wk = localStorage.getItem('yagobi.viz.want') || ''; } catch (e) { } if (!wk) { try { var sv = Y.loadJson(key(d, 'vizt'), null); wk = sv && sv.k || ''; } catch (e) { } }
    var shapeH = '<div class="vz-lg">' + one(BA, '공격 때', 'att') + one(BD, '수비 때', 'def') + side + '</div>'
      + '<p class="vz-src">경기 끝 리포트의 🗺️ 실제로 선 자리와 같은 계산 · ' + L0.length + '경기를 같은 무게로 · 약 ' + mins + '분 장면' + (rest.length >= 3 ? ' · 평소 = 다른 경기 ' + rest.length + '개' : '') + ' · 원에 마우스를 올리면 이름</p>';
    var bodyH = lt === 'gap' ? labGap(d, L0) : lt === 'goal' ? goalBody(d, L0, st, stn) : lt === 'note' ? scBody(d) + noteBody(d, all) : lt === 'want' ? wantBody(d, L0, wk) : lt === 'eng' ? engBody(d) : shapeH;
    var seg = T.length > 1 ? '<div class="vz-seg vz-lseg" role="tablist">' + T.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (t[0] === lt) + '" data-vzlt="' + t[0] + '"' + (t[0] === lt ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>' : '';
    return '<details class="tl-pfold vz-lab" open data-vzform="' + esc(form || '') + '" data-vzst="' + esc(st || '') + '" data-vzstn="' + esc(stn || '') + '"><summary>' + sum + '</summary>' + seg + '<div class="vz-lb">' + bodyH + '</div></details>';
  }

  // ── 매치센터 › 다음 경기 › 🔍 상대 분석: where this opponent went for us last time (one line) ─────────────
  function oppLine(d, opp) {
    var S = get(d), o = cn(opp), L0 = Object.keys(S.m).map(function (k) { return S.m[k]; }).filter(function (r) { return r && r.club === d.club && cn(r.opp) === o && !(d.next || []).some(function (g) { return g && g.date && String(g.date).slice(0, 10) === String(r.date).slice(0, 10); }); }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });   // opp-unplayed-v1 (PC 12-24): on the match day itself the map of the same match from an earlier, unsaved run is not '지난 맞대결'
    var r = L0[0]; if (!r) return '';
    var D = dirOf(r).op, i = D ? D.indexOf(Math.max.apply(null, D)) : -1, when = esc(String(r.date).slice(5).replace('-', '/'));
    try { (Y.mcStore(d).list || []).some(function (x) { if (!x || x.id !== r.id || x.hs == null || x['as'] == null) return false; var mh = x.mineHome != null ? !!x.mineHome : !!r.home, f = mh ? +x.hs : +x['as'], a2 = mh ? +x['as'] : +x.hs; when += ' · ' + f + '-' + a2 + ' ' + (f > a2 ? '승' : f < a2 ? '패' : '무'); return true; }); } catch (e) { }
    var side = i >= 0 && D[i] >= 40 ? ['우리 왼쪽', '가운데', '우리 오른쪽'][i] + ' ' + D[i] + '%' : '';
    var line = side ? '<p class="vz-opp">🗺️ 지난 맞대결(' + when + ')에서 상대가 노린 곳: <b>' + side + '</b></p>' : '';
    var m = oppMap(r, side);
    if (!m) return line;
    return '<details class="vz-om"' + (OMO ? ' open' : '') + '><summary>🗺️ 지난 맞대결(' + when + ') 상대 지도' + (side ? ' · 노린 곳 <b>' + side + '</b>' : '') + '</summary>' + m + '</details>';
  }
  // open/closed survives the 상대 분석 re-render (Fable): remembered for this session only
  var OMO = false;
  try { document.addEventListener('toggle', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('vz-om')) OMO = !!t.open; }, true); } catch (e) { }
  // ④ 상대 지도: the opponent's average places with the ball + their pass links (FM's 3 steps), the man most passes went
  // through, and which of ours stood nearest him when we defended. Facts from one meeting only, said so.
  function oppMap(r, side) {
    var O = r.op; if (!O || !O.att || O.att.length < 7) return '';
    css();
    var P = O.att.map(function (a) { return { no: a[0], nm: a[1], x: a[2], y: a[3] }; }), at = {}; P.forEach(function (q) { at[q.no] = q; });
    var rr = { lk: 'r', links: O.links || [] }, prs = pairs(rr).filter(function (k) { return at[k.a] && at[k.b]; }).slice(0, 12);
    var tot = {}; P.forEach(function (q) { tot[q.no] = O.pt && O.pt[q.no] ? +O.pt[q.no][0] || 0 : 0; });
    if (!O.pt) prs.forEach(function (k) { tot[k.a] += k.n; tot[k.b] += k.n; });
    var g = P.slice().sort(function (a, b) { return a.x - b.x; })[0];
    var hub = P.filter(function (q) { return q !== g; }).sort(function (a, b) { return tot[b.no] - tot[a.no]; })[0];
    var hubOk = hub && tot[hub.no] > 0;
    var svgL = prs.slice().reverse().map(function (k) { var a = at[k.a], c = at[k.b];
      return '<line class="vz-k s' + band(k.n, true) + '" x1="' + sx(a.y).toFixed(1) + '" y1="' + sy(a.x).toFixed(1) + '" x2="' + sx(c.y).toFixed(1) + '" y2="' + sy(c.x).toFixed(1) + '"><title>' + esc(a.nm + ' ↔ ' + c.nm + ' · ' + BANDR[band(k.n, true)]) + '</title></line>'; }).join('');
    if (hubOk) svgL += '<circle class="vz-oh" cx="' + sx(hub.y).toFixed(1) + '" cy="' + sy(hub.x).toFixed(1) + '" r="17"/>';
    // ours with no ball, turned into their frame (we face each other: their x = 1 − ours, their left = our right)
    var near = null;
    // mirror check (Fable): only when their keeper really sits at their own end and our lineup was not flipped by the safety net
    if (hubOk && g && g.x < 0.3 && !r.my) {
      var len = +r.len || 105, wid = +r.wid || 68, U = players(r, 'def').st;
      U.forEach(function (q) { var dm = Math.hypot((1 - q.x - hub.x) * len, (1 - q.y - hub.y) * wid); if (!near || dm < near.m) near = { q: q, m: dm }; });
    }
    var say = hubOk ? '상대 패스가 가장 많이 거쳐 간 선수: <b>상대 ' + esc(hub.no) + '번 ' + esc(hub.nm) + '</b>' + (O.pt ? ' (패스 관여 ' + tot[hub.no] + '회)' : '') + '.' : '';
    var tip = near && near.m < 22 ? '<p class="vz-say ok">우리가 수비할 때 그 자리 가까이 선 선수: <b>' + esc(near.q.no) + ' ' + esc(ln(near.q.nm)) + '</b> (평균 자리 기준 약 ' + Math.round(near.m) + ' m)</p>' : '';
    var leg = '<p class="vz-kl">' + BANDR.map(function (b, k) { return '<span><i class="s' + k + '"></i>' + b + '</span>'; }).join('') + (hubOk ? '<span><i class="oh"></i>가장 많이 거친 선수</span>' : '') + '</p>';
    return '<div class="vz-row vz-omb">' + pitch(P, { links: svgL, team: 'op', arrow: '상대 공격 ↑', label: '상대 평균 위치와 패스 연결 지도' }) + '<div class="vz-side">' + (say ? '<p class="vz-say">' + say + '</p>' : '') + tip + leg
      + '<p class="vz-src"><b>위쪽이 우리 골문 · 화면 오른쪽 = 우리 왼쪽</b> (상대 쪽에서 본 그림)</p><p class="vz-src">지난 맞대결 1경기 · FM 경기 분석 기준 (공 가졌을 때 자리) · 그때와 선발이 다를 수 있어요</p></div></div>';
  }

  // ── viz-ht-v1 하프타임 시트 (jacob 12-12 "히트맵이랑 패스맵은 하프타임 리포트에도"): two boxes for mod-htcheck's .hts-row3
  // (contract with the half-time thread: each box .hts-c.hts-map, h4 13px, box ≤160 px, picture ≤120 px tall — HT thread 12-12 for 1456×819). FM's first-half maps (d.vizHt,
  // read once at half-time) go through the same fromFm/meters/pairs as the post-match card: one calculator. Not stored.
  // Pitches lie on their side here (attack →) so two fit in the short box. Heat map: added once the PC check shows FM's values.
  // A compact update brings a new raw object even when the teams, clock and
  // final score are unchanged. Reuse work only within that particular answer.
  const breakMaps = new WeakMap();
  function breakRecord(d, v, id, home) {
    if (!v.raw || typeof v.raw !== 'object') return null;
    const known = breakMaps.get(v.raw);
    if (known && known.id === id && known.home === home) return known;
    const r = fromFm(d, v.raw, { id, date: v.date || '', opp: home ? v.away : v.home, home, club: d.club, season: d.season, form: '' });
    if (r?.links?.length && r.pos.att.length >= 7 && r.pos.def.length >= 7) breakMaps.set(v.raw, r);
    return r;
  }
  function matchesReport(d, m, v, atBreak) {
    if (!m?.home || !m.away || !m.date || !v?.raw || (m.gcRun && m.gcRun !== v.gcRun)) return false;
    const date = String(m.date).slice(0,10);
    const home = m.mineHome == null ? m.home === d.club : !!m.mineHome;
    if ((home ? m.home : m.away) !== d.club || (v.weHome != null && v.weHome !== home)) return false;
    if (atBreak) {
      const key = [m.home,m.away,date].join('|');
      return (v.key === key || v.key === key+'|ft') && (!v.home || v.home === m.home) && (!v.away || v.away === m.away);
    }
    return v.home === m.home && v.away === m.away && String(v.date).slice(0,10) === date &&
      sameRun({gcRun:v.gcRun,hs:m.hs,as:m.as,hShots:m.hStats?.TotalShots,aShots:m.aStats?.TotalShots},v);
  }
  function htRec(d, m, ft=false) {
    const v = d?.vizHt;
    if (!matchesReport(d,m,v,true) || !!(v.ft || v.key.endsWith('|ft')) !== !!ft) return null;
    return breakRecord(d,v,'ht|'+v.key+'|'+(v.gcRun||''),v.weHome ?? (m.home===d.club));
  }
  var HW = 200, HH = 130;
  function hx(x) { return 6 + x * (HW - 12); }
  function hy(y) { return 6 + y * (HH - 12); }
  function hpitch(P, inner, label, cap) {
    var a = 'class="vz-l"', bw = HW * 0.157, bh = HH * 0.592, sw = HW * 0.052, sh = HH * 0.266, s = '<rect x="1" y="1" width="' + (HW - 2) + '" height="' + (HH - 2) + '" ' + a + '/>';
    s += '<line x1="' + HW / 2 + '" y1="0" x2="' + HW / 2 + '" y2="' + HH + '" ' + a + '/><circle cx="' + HW / 2 + '" cy="' + HH / 2 + '" r="' + (HW * 0.087).toFixed(1) + '" ' + a + '/>';
    [[1, bw, bh], [1, sw, sh], [HW - 1 - bw, bw, bh], [HW - 1 - sw, sw, sh]].forEach(function (b) { s += '<rect x="' + b[0].toFixed(1) + '" y="' + ((HH - b[2]) / 2).toFixed(1) + '" width="' + b[1].toFixed(1) + '" height="' + b[2].toFixed(1) + '" ' + a + '/>'; });
    var dots = P.map(function (q) { var X = hx(q.x).toFixed(1), Yp = hy(q.y).toFixed(1); return '<g class="vz-d"><circle cx="' + X + '" cy="' + Yp + '" r="8.5"/><text x="' + X + '" y="' + (hy(q.y) + 3.5).toFixed(1) + '" class="vz-n">' + esc(q.no) + '</text><title>' + esc(q.no + ' ' + cn(q.nm)) + '</title></g>'; }).join('');
    return '<svg class="vz-hp" viewBox="0 0 ' + HW + ' ' + HH + '" role="img" aria-label="' + esc(label) + '">' + s + (inner || '') + '<text x="' + (HW - 8) + '" y="' + (HH - 8) + '" class="vz-ar" text-anchor="end">공격 →</text>' + (cap ? '<text x="8" y="' + (HH - 8) + '" class="vz-ar vz-hc">' + esc(cap) + '</text>' : '') + dots + '</svg>';
  }
  function htMaps(d, m, mh) {
    var r = htRec(d, m); if (!r) return '';
    css();
    var A = players(r, 'att').st, D = players(r, 'def').st; if (A.length < 7 || D.length < 7) return '';
    var MA = meters(r, A), MD = meters(r, D), UD = usual(d, r, 'def'), UA = usual(d, r, 'att');
    var dv = function (v, u) { if (u == null) return ''; var k = Math.round(v - u); return Math.abs(k) < 3 ? '<em>≈</em>' : '<em class="' + (k > 0 ? 'up' : 'dn') + '">' + (k > 0 ? '+' : '−') + Math.abs(k) + '</em>'; };
    var cell = function (M, U, k) { return M ? '<td><b>' + M[k] + '</b>' + dv(M[k], U && U[k]) + '</td>' : '<td>–</td>'; };
    var tbl = '<table class="vz-ht"><thead><tr><th></th><th>공 없을 때</th><th>가졌을 때</th></tr></thead><tbody>'
      + [['line', '수비 줄 높이'], ['width', '좌우 폭'], ['length', '앞뒤 길이']].map(function (k) { return '<tr><td>' + k[1] + ' <small>m</small></td>' + cell(MD, UD, k[0]) + cell(MA, UA, k[0]) + '</tr>'; }).join('')
      + '</tbody></table>' + (UD || UA ? '<p class="vz-src">± 평소(지난 ' + ((UD || UA).n) + '경기)와 차이</p>' : '<p class="vz-src">FM 분석 3경기 이상이면 평소와 비교</p>');
    var min = d.vizHt && d.vizHt.min ? String(d.vizHt.min).split(':')[0] + '분까지' : '전반';
    var box1 = '<div class="hts-c hts-map"><h4><span>🗺️ 전반 자리</span><small>FM 경기 분석 · ' + esc(min) + '</small></h4>'
      + '<div class="vz-h2"><figure>' + hpitch(D, '', '공 없을 때 평균 자리', '공 없을 때') + '</figure><figure>' + hpitch(A, '', '공 가졌을 때 평균 자리', '공 가졌을 때') + '</figure><div class="vz-side">' + tbl + '</div></div></div>';
    var box2 = '';
    if (r.links && r.links.length) {
      var P = players(r, r.pos.pas ? 'pas' : 'all').st, at = {}; P.forEach(function (q) { at[q.no] = q; });
      var prs = pairs(r).filter(function (o) { return at[o.a] && at[o.b]; }).slice(0, 12);
      var L = prs.slice().reverse().map(function (o) { var a = at[o.a], c = at[o.b]; return '<line class="vz-k s' + band(o.n, true) + '" x1="' + hx(a.x).toFixed(1) + '" y1="' + hy(a.y).toFixed(1) + '" x2="' + hx(c.x).toFixed(1) + '" y2="' + hy(c.y).toFixed(1) + '"/>'; }).join('');
      var tot = touches(r, P), g = gkOf(r, P), cand = P.filter(function (q) { return q !== g; }).sort(function (a, b) { return tot[a.no] - tot[b.no]; }), lone = cand[0], top = prs[0];
      var say = top ? '가장 많이 이어진 길: <b>' + esc(top.a + ' ' + ln(at[top.a].nm)) + ' ↔ ' + esc(top.b + ' ' + ln(at[top.b].nm)) + '</b>' : '';
      if (lone && cand.length > 3 && tot[lone.no] <= tot[cand[Math.floor(cand.length / 2)].no] * 0.5) say += '<br>가장 외로웠던 선수: <b>' + esc(lone.no + ' ' + ln(lone.nm)) + '</b> (패스 관여 ' + tot[lone.no] + '회)';
      var z = r.zones && r.zones.us, zl = z && z.length === 3 ? '<p class="vz-src">성공한 패스 · 우리 진영 ' + z[0] + ' · 중원 ' + z[1] + ' · 상대 진영 ' + z[2] + '</p>' : '';
      box2 = '<div class="hts-c hts-map"><h4><span>🔗 전반 패스맵</span><small>두 선수 사이 패스 양 · FM 3단계</small></h4><div class="vz-h1">' + hpitch(P, L, '전반 패스 연결 지도')
        + '<div class="vz-side">' + (say ? '<p class="vz-say">' + say + '</p>' : '') + '<p class="vz-kl">' + BANDR.map(function (b, k) { return '<span><i class="s' + k + '"></i>' + b + '</span>'; }).join('') + '</p>' + zl + '</div></div></div>';
    }
    return box1 + box2;
  }

  // ── 기록실 › 팀 기록: this season's goals on two half pitches (Fable ③-1) ──────────────────────────────
  function seasonGoals(d) {
    var A = null; try { A = Y.loadJson(key(d, 'vizg'), null); } catch (e) { }
    var G = ((A && A[d.season || '']) || []).filter(function (g) { return !g.club || g.club === d.club; }), my = 0;
    var S = get(d); Object.keys(S.m).forEach(function (k) { var r = S.m[k]; if (r && r.club === d.club) my = r.my || 0; });   // left-right as the line-up reads them
    return G.map(function (g) { return { us: g.us, x: g.x, y: g.x == null ? null : (my ? 1 - g.y : g.y), t: g.t, opp: g.opp, date: g.date }; });
  }
  // ㉝ 골 자수 (desk10, jacob 'Addon 30–33' 12-09): who scored each mapped goal, from the match records' goal events (same day + opponent,
  // minute ±1). Also every goal of ours this season in the records, so a scorer's count includes the goals the map never saw.
  var SGP = { n: '' };
  function scorers(d, F) {
    var I = window.YG_IN ? window.YG_IN() : null, S0 = null; try { S0 = I && I.mcStore ? I.mcStore(d) : null; } catch (e) { }
    var L0 = ((S0 && S0.list) || []).concat((S0 && S0.later) || []), sea = String(d.season || ''), by = {};
    var seaOf = function (dt) { var m = /^(\d{4})-(\d{2})/.exec(String(dt || '')); if (!m) return ''; if (/^\d{4}$/.test(sea.trim())) return m[1]; var y = +m[1] - (+m[2] >= 7 ? 0 : 1); return y + '/' + String(y + 1).slice(2); };
    L0.forEach(function (r) { if (!r || !r.date || (r.home !== d.club && r.away !== d.club) || seaOf(r.date) !== sea || /친선|friendl/i.test(String(r.comp || ''))) return; var h = r.mineHome != null ? !!r.mineHome : r.home === d.club, opp = h ? r.away : r.home;
      (r.ev || []).forEach(function (e) { if (!e || e.k !== 'goal' || !!e.home !== h || e.og || !e.who) return; var n = cn(e.who), o = by[n] || (by[n] = { n: n, all: [], map: [] }); o.all.push({ t: e.t, date: String(r.date).slice(0, 10), opp: opp, id: [r.date || '', r.home || '', r.away || ''].join('|'), sc: (h ? r.hs + '-' + r['as'] : r['as'] + '-' + r.hs) }); }); });
    F.forEach(function (g) { if (g.x == null) return; Object.keys(by).forEach(function (n) { by[n].all.forEach(function (a) { if (!a.g && a.date === String(g.date || '').slice(0, 10) && cn(a.opp) === cn(g.opp) && Math.abs((+a.t || 0) - (+g.t || 0)) <= 1 && !g._w) { a.g = g; g._w = n; by[n].map.push(g); } }); }); });
    return Object.keys(by).map(function (n) { return by[n]; }).sort(function (a, b) { return b.all.length - a.all.length; });
  }
  function stitch(o) {
    var W = 300, H = 230, dots = o.map.map(function (g) { var X = 14 + g.y * (W - 28), Yp = Math.max(10, Math.min(H - 8, 8 + (1 - g.x) * 2 * (H - 16))); return '<path class="vz-st" d="M' + (X - 7).toFixed(1) + ' ' + (Yp - 7).toFixed(1) + 'l14 14m0 -14l-14 14"/>'; }).join('');
    // emb-art-v1 (jacob 12-10 "그 느낌 유지는 못하나?"): GPT 시안's real twill cloth + gold cord border (emblem painted out), loaded only here.
    var art = Y.d10art && Y.d10art.cloth; if (!art && !SGP.ld && Y.loadMod) { SGP.ld = 1; Y.loadMod('desk10art', function () { var u = Y.d10art && Y.d10art.cloth; if (u) document.querySelectorAll('.vz-emb-c').forEach(function (x) { x.classList.add('art'); x.style.backgroundImage = 'url(' + u + ')'; if (x.parentNode) x.parentNode.classList.add('paper-emb'); }); }); }
    return '<div class="vz-emb' + (art ? ' paper-emb' : '') + '"><div class="vz-emb-c' + (art ? ' art" style="background-image:url(' + art + ')' : '') + '"><div class="vz-emb-top"><small>' + esc(SGP.club || '') + '</small><small>' + esc(SGP.sea || '') + '</small></div><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.n) + ' 골 자리"><rect class="vz-emb-l" x="14" y="8" width="' + (W - 28) + '" height="' + (H - 16) + '"/><rect class="vz-emb-l" x="' + (W / 2 - 80.5) + '" y="8" width="161" height="67"/><rect class="vz-emb-l" x="' + (W / 2 - 36) + '" y="8" width="72" height="22"/>' + dots + '</svg><b>' + esc(o.n.split(' ').slice(-1)[0].toUpperCase()) + '</b><small>' + esc(o.n) + '</small></div>'
      + '<div class="vz-emb-s"><p class="vz-emb-n"><b>' + o.all.length + '</b>골 <small>이번 시즌 경기 기록 · 자리 찍힌 골 ' + o.map.length + ' · 자리 모름 ' + (o.all.length - o.map.length) + '</small></p><ul class="vz-emb-g">' + o.all.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 12).map(function (a) { return '<li><i>' + esc(a.date.slice(5).replace('-', '/')) + '</i><span>' + esc(cn(a.opp)) + ' · ' + (a.t != null ? a.t + '′' : '') + ' · 최종 ' + esc(a.sc) + (a.g ? '' : ' <small>자리 모름</small>') + '</span><button type="button" class="linkbtn" data-mcsel="' + esc(a.id) + '">리포트</button></li>'; }).join('') + '</ul>' + (o.all.length > 12 ? '<p class="vz-emb-more">외 ' + (o.all.length - 12) + '골</p>' : '') + '</div></div>';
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
    var SC = scorers(d, F).filter(function (o) { return o.all.length; }); SGP.club = d.club; SGP.sea = d.season || ''; if (SGP.n && !SC.some(function (o) { return o.n === SGP.n; })) SGP.n = '';
    var emb = SC.length ? '<div class="vz-sgp"><span>선수별 골 자수</span>' + ['<button type="button" data-vzsgp="" class="' + (SGP.n ? '' : 'on') + '">팀 전체</button>'].concat(SC.slice(0, 8).map(function (o) { return '<button type="button" data-vzsgp="' + esc(o.n) + '" class="' + (SGP.n === o.n ? 'on' : '') + '">' + esc(ln(o.n)) + ' ' + o.all.length + '</button>'; })).join('') + '</div>' + (SGP.n ? stitch(SC.filter(function (o) { return o.n === SGP.n; })[0]) : '') : '';   // ㉝
    return '<div class="card vz-sg"><h3>⚽ 시즌 골 지도<small>' + esc(d.season || '') + ' · 슈팅한 순간의 자리 · 위쪽이 골문</small></h3>' + emb + (SGP.n ? '' : '<div class="vz-sgb">' + col(F, Fm, 1, tf) + col(A, Am, 0, ta)
      + '<div class="vz-gt">' + (say ? '<p class="vz-say">' + say + '</p>' : '') + '<p class="vz-src">2D 경기장으로 본 골만 찍혀요 · 자책골은 숫자만 세요 · 자리는 대략이에요</p><p class="vz-src">언제 먹혔는지는 전술 연구실 › 시간대별 실점</p></div></div>') + '</div>';
  }


  // ── 전술판 ↔ 실제 (bridge-v1, jacob 12-08 "12346ㄱㄱ" + 역번역 "페이블 보내고 검수받고 괜찮으면 올려") ─────────────────────
  // FM27's board is mostly not where men stand: the same numbers as above, read against the board of that match
  // (app.js vizPlan: each starter's slot from FM's own position mask). Read and guide only, nothing goes to FM.
  // ① who stood away from his slot (dots coloured by how far) · ② "이 자리 = 실제로는" rows · ③ triangle check on the pass map ·
  // ④ 내 축구 달성도 (the lab's style against the real shape) · ⑥ 바꾼 것 → 달라진 것 · 원하는 모양 → 전술판 (reverse).
  // Board slots: row 1 수비 · 2 수비형 미드 (± 2 = 윙백) · 3 미드 · 4 공격형 미드 · 5 공격수 (FM has no outer striker slots);
  // column −2 … 2 from our left. The board is stretched onto the team's real spread first (mean + spread per axis), so a
  // 4-2-3-1 board and a match where everyone stood 10 m higher are compared fairly; only men away from that are "moved".
  var POSKO = { GK: '골키퍼', SW: '스위퍼', CB: '중앙 수비수', LB: '왼쪽 풀백', RB: '오른쪽 풀백', LWB: '왼쪽 윙백', RWB: '오른쪽 윙백', CDM: '수비형 미드필더', CM: '중앙 미드필더',
    LM: '왼쪽 미드필더', RM: '오른쪽 미드필더', CAM: '공격형 미드필더', LW: '왼쪽 윙어', RW: '오른쪽 윙어', ST: '공격수' };
  var ROWKO = { 1: '수비 줄', 2: '수비형 미드 줄', 3: '미드 줄', 4: '공격형 미드 줄', 5: '공격수 줄' }, COLKO = { '-2': '왼쪽 끝', '-1': '가운데 왼쪽', 0: '가운데', 1: '가운데 오른쪽', 2: '오른쪽 끝' };
  var ROWFM = { 1: 'D', 2: 'DM', 3: 'M', 4: 'AM', 5: 'ST' }, COLFM = { '-2': 'L', '-1': 'CL', 0: 'C', 1: 'CR', 2: 'R' };
  var DEPS = [0.05, 0.2, 0.34, 0.47, 0.62, 0.78], WIDE = { LB: -2, RB: 2, LWB: -2, RWB: 2, LM: -2, RM: 2, LW: -2, RW: 2 };
  function slotKo(l, c) { if (l === 1 && Math.abs(c) === 2) return (c < 0 ? '왼쪽' : '오른쪽') + ' 풀백 칸'; if (l === 2 && Math.abs(c) === 2) return (c < 0 ? '왼쪽' : '오른쪽') + ' 윙백 칸'; return ROWKO[l] + ' ' + COLKO[c]; }
  function slotFm(l, c) { if (l === 2 && Math.abs(c) === 2) return c < 0 ? 'WBL' : 'WBR'; return ROWFM[l] + COLFM[c]; }
  function okSlot(l, c) { return l >= 1 && l <= 5 && c >= -2 && c <= 2 && !(l === 5 && Math.abs(c) === 2); }
  // the board of one filed match: [{no, nm, pos, l, c, x, y}] (GK left out), or null
  // Only a board FM itself gave for that match (position masks): an older record filled from today's line-up is not a board (Fable 빌드 4).
  var BC = { k: '', m: {} };
  function board(d, mr) {
    if (!mr) return null; var ck = key(d, 'viz'); if (BC.k !== ck) { BC.k = ck; BC.m = {}; } if (mr.id && BC.m[mr.id] !== undefined) return BC.m[mr.id];
    var pl = Y.vizPlan ? Y.vizPlan(d, mr) : null, B = null;
    if (pl && pl.length >= 8 && pl.exact) B = boardOf(pl);
    if (mr.id) BC.m[mr.id] = B; return B;
  }
  function boardOf(pl) {
    var B = pl.map(function (p) { var l = p.l != null ? p.l : DEPS.indexOf(p.x); return { no: p.no, nm: p.nm, pos: p.pos, l: Math.round(l), x: p.x, y: p.y, side: p.side }; }).filter(function (p) { return p.l >= 1; });
    var rows = {}; B.forEach(function (p) { (rows[p.l] = rows[p.l] || []).push(p); });
    Object.keys(rows).forEach(function (k) {
      var R = rows[k].slice().sort(function (a, b) { return a.y - b.y; }), mid = R.filter(function (p) { return WIDE[p.pos] == null; });
      R.forEach(function (p) { if (WIDE[p.pos] != null) p.c = WIDE[p.pos]; });
      var cols = mid.length === 1 ? [0] : mid.length === 2 ? [-1, 1] : mid.length === 3 ? [-1, 0, 1] : mid.length === 4 ? [-2, -1, 1, 2] : [-2, -1, 0, 1, 2];
      // a lone or paired centre man keeps the side the board drew him on (a lone DMCL stays left of centre), else spread by count
      var want = mid.map(function (p) { return typeof p.side === 'number' && Math.abs(p.side) <= 1 ? p.side : p.y < 0.42 ? -1 : p.y > 0.58 ? 1 : 0; }), uniq = want.every(function (v, i) { return want.indexOf(v) === i; });
      mid.forEach(function (p, i) { p.c = mid.length <= 3 && uniq ? want[i] : cols[i] != null ? cols[i] : 0; });
    });
    return B;
  }
  function sd(a) { var m = a.reduce(function (t, v) { return t + v; }, 0) / a.length; return { m: m, s: Math.sqrt(a.reduce(function (t, v) { return t + (v - m) * (v - m); }, 0) / a.length) }; }
  // the board stretched onto where the same men really stood (per axis); returns { <name>: {x, y} }
  function fitB(B, P) {
    var at = byNm(P), pr = B.filter(function (b) { return at[cn(b.nm)]; }); if (pr.length < 6) return null;
    var bx = sd(pr.map(function (b) { return b.x; })), by = sd(pr.map(function (b) { return b.y; })), rx = sd(pr.map(function (b) { return at[cn(b.nm)].x; })), ry = sd(pr.map(function (b) { return at[cn(b.nm)].y; }));
    var F = {}; B.forEach(function (b) { F[cn(b.nm)] = { x: bx.s ? (b.x - bx.m) / bx.s * rx.s + rx.m : b.x, y: by.s ? (b.y - by.m) / by.s * ry.s + ry.m : b.y }; });
    return F;
  }
  function mv(dist) { return dist >= 8 ? 2 : dist >= 4 ? 1 : 0; }
  function howS(dx, dy) { var o = []; if (Math.abs(dx) >= 3) o.push((dx > 0 ? '앞 ' : '뒤 ') + Math.round(Math.abs(dx)) + ' m'); if (Math.abs(dy) >= 3) o.push((dy > 0 ? '오른쪽 ' : '왼쪽 ') + Math.round(Math.abs(dy)) + ' m'); return o.join(' · '); }
  // one match, one phase: each starter against his stretched slot
  function gap(d, r, mr, ph) {
    var B = board(d, mr); if (!B) return null;
    var P = outfield(r, players(r, ph || 'att').st), F = fitB(B, P); if (!F) return null;
    var len = +r.len || 105, wid = +r.wid || 68, bN = {}; B.forEach(function (b) { bN[cn(b.nm)] = b; });
    var rows = P.filter(function (q) { return bN[kOf(q)]; }).map(function (q) {
      var b = bN[kOf(q)], f = F[kOf(q)], dx = (q.x - f.x) * len, dy = (q.y - f.y) * wid, dist = Math.hypot(dx, dy), near = null, nd = 1e9;
      B.forEach(function (o) { var g = F[cn(o.nm)], e = Math.hypot((q.x - g.x) * len, (q.y - g.y) * wid); if (e < nd) { nd = e; near = o; } });
      return { q: q, b: b, f: f, dx: dx, dy: dy, dist: dist, cls: mv(dist), near: near && near !== b && near.pos !== b.pos ? near : null };
    }).sort(function (a, b) { return b.dist - a.dist; });
    return { rows: rows, B: B, F: F, same: rows.filter(function (x) { return !x.cls; }).length };
  }
  function nearS(x) { return x.near ? (POSKO[x.near.pos] || x.near.pos) + ' 자리 근처' : ''; }
  // who travels much more than the team between attack and defence (the team as a whole moves too)
  function swing(r) {
    var A = byNm(outfield(r, players(r, 'att').st)), D = byNm(outfield(r, players(r, 'def').st)), len = +r.len || 105, wid = +r.wid || 68;
    var V = Object.keys(A).filter(function (k) { return D[k]; }).map(function (k) { return { k: k, q: A[k], x: (A[k].x - D[k].x) * len, y: (A[k].y - D[k].y) * wid }; }); if (V.length < 7) return null;
    var mx = V.reduce(function (t, v) { return t + v.x; }, 0) / V.length, my = V.reduce(function (t, v) { return t + v.y; }, 0) / V.length;
    var team = Math.hypot(mx, my);
    V.forEach(function (v) { v.e = Math.hypot(v.x - mx, v.y - my); v.d = Math.hypot(v.x, v.y); v.df = v.d - team; });
    return { team: Math.round(team), top: V.filter(function (v) { return v.e >= 5; }).sort(function (a, b) { return b.e - a.e; }).slice(0, 3) };
  }
  // ② under the 공격 때 map: the men who stood away from their slot, in plain words
  function gapSide(d, r, G) {
    if (!G) return '';
    var mvd = G.rows.filter(function (x) { return x.cls; }).slice(0, 5), n = G.rows.length;
    var rows = mvd.map(function (x) { return '<tr><td><i class="vz-sw m' + x.cls + '"></i><b>' + esc(ln(x.q.nm)) + '</b></td><td>' + esc(POSKO[x.b.pos] || x.b.pos) + '</td><td>' + howS(x.dx, x.dy) + (nearS(x) ? '<small>' + esc(nearS(x)) + '</small>' : '') + '</td></tr>'; }).join('');
    var S = swing(r), sw = S && S.top.length ? '<p class="vz-src">공을 잃으면 선수들이 평균 ' + S.team + ' m 움직여요. 팀과 다르게 움직인 선수: ' + S.top.map(function (v) { return '<b>' + esc(ln(v.q.nm)) + '</b> ' + Math.round(v.d) + ' m' + (Math.abs(v.df) >= 2 ? ' (팀보다 ' + Math.round(Math.abs(v.df)) + ' m ' + (v.df > 0 ? '더' : '덜') + ')' : ' (방향이 달라요)'); }).join(' · ') + '</p>' : '';
    return '<div class="vz-gp"><h5>전술판과 다르게 선 선수 <small>' + n + '명 중 ' + G.same + '명은 자기 칸 4 m 안 · 팀 전체가 올라간 만큼은 빼고 혼자 벗어난 거리</small></h5>'
      + (rows ? '<table class="vz-gt"><thead><tr><th>선수</th><th>전술판 자리</th><th>실제로는</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p class="vz-empty">모두 전술판 칸 근처에 섰어요.</p>') + sw + '</div>';
  }
  // ③ triangles: three men who all passed to each other; strong = all three lanes 보통 or more
  function tris(r, P) {
    var rr = isR(r), at = {}, E = {}, g = gkOf(r, P); P.forEach(function (q) { if (q !== g) at[q.no] = q; });
    pairs(r).forEach(function (o) { if (at[o.a] && at[o.b]) E[o.a + '-' + o.b] = E[o.b + '-' + o.a] = o.n; });
    var ids = Object.keys(at).map(Number), T = [], cnt = {}; ids.forEach(function (i) { cnt[i] = 0; });
    var lim = rr ? 0.07 : 3, e = function (a, b) { var v = E[a + '-' + b]; return v != null && v >= lim ? v : null; };
    for (var i = 0; i < ids.length; i++) for (var j = i + 1; j < ids.length; j++) for (var k = j + 1; k < ids.length; k++) {
      var a = ids[i], b = ids[j], c = ids[k], x = e(a, b), y = e(b, c), z = e(a, c); if (x == null || y == null || z == null) continue;
      T.push({ m: [a, b, c], strong: band(x, rr) >= 1 && band(y, rr) >= 1 && band(z, rr) >= 1 }); cnt[a]++; cnt[b]++; cnt[c]++;
    }
    var Ls = linesOf(r, P), front = Ls ? Ls[Ls.length - 1].concat(Ls.length >= 4 && Ls[Ls.length - 1].length < 3 ? Ls[Ls.length - 2] : []) : [], back = Ls ? Ls[0] : [], fr = {}, bk = {}; front.forEach(function (q) { fr[q.no] = 1; }); back.forEach(function (q) { bk[q.no] = 1; });
    var paths = [], midTo = 0, midOk = 0;
    // passes from behind into the front line only (A → B as FM counted it, not the busier way round, Fable 빌드 2)
    pairs(r).forEach(function (o) { var A = at[o.a], B2 = at[o.b]; if (!A || !B2 || (!!fr[o.a]) === (!!fr[o.b])) return; var from = fr[o.a] ? B2 : A, to = fr[o.a] ? A : B2, v = from.no === o.a ? o.ab : o.ba;
      if (!v) return; var bd = band(v, rr); if (!bk[from.no]) { midTo++; if (bd >= 1) midOk++; } if (bd >= 1) paths.push({ f: from, t: to, b: bd, v: v }); });
    paths.sort(function (x, y) { return y.v - x.v; });
    return { n: T.length, strong: T.filter(function (t) { return t.strong; }).length, cnt: cnt, paths: paths.slice(0, 3), midTo: midTo, midOk: midOk };
  }

  // ── 전술 연구실 › 실전 검증 › tabs: 모양 · 전술판과 차이 · 내 축구 · 바꾼 뒤 · 원하는 모양 ───────────────────────────────
  function mrOf(d, id) { var mr = null; try { var M = Y.mcStore ? Y.mcStore(d) : null; ((M && M.list) || []).some(function (x) { if (x && x.id === id) { mr = x; return true; } return false; }); } catch (e) { } return mr; }
  function res(mr) { if (!mr || mr.hs == null || mr['as'] == null) return null; var h = mr.mineHome != null ? !!mr.mineHome : null; if (h == null) return null; var f = h ? +mr.hs : +mr['as'], a = h ? +mr['as'] : +mr.hs; return { f: f, a: a, r: f > a ? 'W' : f < a ? 'L' : 'D' }; }
  // the matches played with the same board as the latest one that has a board (Fable 빌드 5: never mix two boards)
  function sameBoard(d, L0) {
    var k0 = null, out = []; out.B = null;
    L0.forEach(function (r) { if (outfield(r, players(r, 'att').st).length < 10) return;   // a red card changes the shape: left out
      var b = board(d, mrOf(d, r.id)); if (!b) return; var k = b.map(function (x) { return x.l + ',' + x.c; }).sort().join('|');   /* the slots, not the names: a rotated starter in the same slot is the same board (Fable 재검수 2) */ if (k0 == null) { k0 = k; out.B = b; out.date = r.date; } if (k === k0) out.push(r); });
    return out;
  }
  function evB(n) { return '<span class="vz-ev' + (n < 3 ? ' weak' : '') + '">근거 ' + n + '경기' + (n < 3 ? ' · 아직 약함' : '') + '</span>'; }
  function md(dt) { return String(dt || '').slice(5).replace('-', '/'); }
  function labGap(d, L0) {
    var A = {}, N = 0, SB = sameBoard(d, L0);
    SB.forEach(function (r) { var G = gap(d, r, mrOf(d, r.id), 'att'); if (!G) return; N++; G.rows.forEach(function (x) { var k = kOf(x.q), a = A[k] || (A[k] = { q: x.q, b: x.b, n: 0, m: 0, dx: 0, dy: 0, near: {} }); a.n++; if (x.cls) { a.m++; a.dx += x.dx; a.dy += x.dy; if (x.near) a.near[x.near.pos] = (a.near[x.near.pos] || 0) + 1; } }); });
    if (!N) return '<p class="vz-empty">전술판 자리를 아는 경기(지난 경기 리포트에 선발 자리가 있는 경기)가 아직 없어요.</p>';
    var R = Object.keys(A).map(function (k) { return A[k]; }).filter(function (a) { return N < 2 ? a.m >= 1 : a.n >= 2 && a.m >= 2 && a.m * 2 >= a.n; }).sort(function (a, b) { return b.m / b.n - a.m / a.n || b.m - a.m; });
    var rows = R.slice(0, 6).map(function (a) { var nr = Object.keys(a.near).sort(function (x, y) { return a.near[y] - a.near[x]; })[0];
      return '<tr><td><b>' + esc(ln(a.q.nm)) + '</b></td><td>' + esc(POSKO[a.b.pos] || a.b.pos) + '</td><td>' + a.n + '경기 중 <b>' + a.m + '번</b></td><td>' + (howS(a.dx / a.m, a.dy / a.m) || '여러 쪽') + (nr ? '<small>' + esc(POSKO[nr] || nr) + ' 자리 근처</small>' : '') + '</td></tr>'; }).join('');
    var far = 0, tot = 0; SB.forEach(function (r) { var G2 = gap(d, r, mrOf(d, r.id), 'att'); if (!G2) return; tot += G2.rows.length; far += G2.rows.filter(function (x) { return x.cls; }).length; });
    var big = tot ? '<p class="vz-big">' + (N < 2 ? '지난 경기에서는 ' + tot + '명 중 <b>' + far + '명</b>이' : N + '경기 평균 ' + Math.round(tot / N) + '명 중 <b>' + (Math.round(far / N * 10) / 10) + '명</b>이') + ' 전술판 칸과 4 m 넘게 다르게 섰어요</p>' : '';
    return big + '<p class="vz-say">공 가졌을 때, 지난 경기(' + md(SB.date) + ')와 같은 전술판으로 치른 ' + N + '경기에서 <b>' + (N < 2 ? '' : '자주 ') + '전술판 칸과 다르게 선 선수</b>예요. 실제 모양은 이 선수들 쪽에서 많이 달라져요. ' + evB(N) + '</p>'
      + (rows ? '<table class="vz-gt"><thead><tr><th>선수</th><th>전술판 자리</th><th>다르게 선 경기</th><th>보통 (전술판 칸에서)</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p class="vz-empty">경기마다 전술판 칸 근처에 섰어요. 전술판 모양이 실제 모양과 거의 같아요.</p>')
      + '<p class="vz-src">전술판 칸은 팀 전체가 실제로 선 범위에 맞춰 늘이고 줄인 뒤 비교해요 · 4 m 넘게 떨어지면 ‘다르게’ · FM27의 공 없을 때 전술판은 아직 읽지 않아요</p>' + dictHtml(d);
  }
  // ④ the lab's style (t.st) against the real shape, three checks each; rough lines from FM's average places, said as such
  // Lines set on FM's own averages (whole match, both halves: they sit much closer together than a still picture — Blackburn 0-3 at
  // Hull: attack 36 m wide · 19 m long, Hull 32 · 20; defence line 30 vs 36 m). Rough, and said so on screen.
  var GOALS = {
    press: ['압박 점유형', [['def', 'line', '>=', 34, '공 없을 때 수비 줄이 높게 (34 m 이상)'], ['att', 'line', '>=', 50, '공 가졌을 때 맨 뒤 줄이 올라가기 (50 m 이상)'], ['tri', 'strong', '>=', 1, '짧게 풀기 (단단한 삼각형 1개 이상)']]],
    possess: ['점유 지배형', [['tri', 'n', '>=', 10, '주고받는 묶음 (삼각형 10개 이상)'], ['tri', 'strong', '>=', 1, '단단한 삼각형 1개 이상'], ['att', 'line', '>=', 50, '공 가졌을 때 맨 뒤 줄이 올라가기 (50 m 이상)']]],
    counter: ['빠른 역습형', [['def', 'line', '<=', 32, '공 없을 때 내려서 기다리기 (32 m 이하)'], ['tri', 'paths', '>=', 1, '뒤에서 앞줄로 간 굵은 길 1개 이상']]],
    direct: ['직선 타깃형', [['tri', 'paths', '>=', 1, '뒤에서 앞줄로 간 굵은 길 1개 이상'], ['def', 'line', '<=', 34, '수비 줄 무리하게 안 올리기 (34 m 이하)']]],
    wide: ['측면 크로스형', [['att', 'width', '>=', 38, '공 가졌을 때 넓게 (좌우 38 m 이상)'], ['fb', 'up', '>=', 1, '풀백이 높이 올라가기 (1명 이상)']]],
    block: ['낮은 블록 버티기', [['def', 'line', '<=', 30, '공 없을 때 낮게 (30 m 이하)'], ['def', 'width', '<=', 27, '공 없을 때 좁게 (좌우 27 m 이하)']]],
    meta: ['테스트 상위형', [['def', 'back', '>=', 5, '공 없을 때 뒤에 5명'], ['att', 'width', '>=', 36, '공 가졌을 때 넓게 (좌우 36 m 이상)'], ['tri', 'paths', '>=', 1, '뒤에서 앞줄로 간 굵은 길 1개 이상']]]
  };
  function facts(r) {
    var A = players(r, 'att').st, D = players(r, 'def').st, F = { att: meters(r, A), def: meters(r, D) };
    var Ld = linesOf(r, D); if (F.def) F.def.back = Ld ? Ld[0].length : null;
    if (r.links && r.links.length) { var P = players(r, r.pos && r.pos.pas ? 'pas' : 'all').st, T = tris(r, P); F.tri = { n: T.n, strong: T.strong, paths: T.paths.length }; }
    var Lb = linesOf(r, D); F.fb = Lb && Lb[0].length >= 4 && A.length >= 7 ? { up: wideBacks(r, D).filter(function (q) { var a = byNm(A)[kOf(q)]; return a && a.x - q.x >= 0.15; }).length } : null;   // a back three has no full-backs to measure (Fable 빌드 12)
    var dr = dirOf(r).us; F.dir = dr ? { side: dr[0] + dr[2] } : null;
    return F;
  }
  function goalBody(d, L0, st, stn) {
    var G = GOALS[st] || null;
    if (!G) return '<p class="vz-empty">위쪽 <b>① 고르기</b>에서 스타일을 고르면, 그 스타일대로 실제로 섰는지 여기서 세 가지로 확인해요.</p>';
    var FS = L0.map(facts), rows = G[1].map(function (c) {
      var v = FS.map(function (F) { var o = F[c[0]]; return o && o[c[1]] != null ? +o[c[1]] : null; }).filter(function (x) { return x != null; });
      if (!v.length) return '<tr><td>' + esc(c[4]) + '</td><td colspan="2" class="vz-na">이 경기들로는 잴 수 없어요</td></tr>';
      var ok = v.filter(function (x) { return c[2] === '>=' ? x >= c[3] : x <= c[3]; }).length, avg = v.reduce(function (t, x) { return t + x; }, 0) / v.length, u = c[0] === 'tri' ? '개' : c[0] === 'fb' || c[1] === 'back' ? '명' : c[0] === 'dir' ? '%' : ' m';
      var mark = ok * 2 >= v.length + 1 ? '✅' : ok ? '△' : '✗';
      return '<tr><td>' + esc(c[4]) + '</td><td><b>' + (Math.round(avg * 10) / 10) + u + '</b> <small>평균</small></td><td><b class="vz-mk">' + mark + '</b> ' + v.length + '경기 중 ' + ok + '번</td></tr>';
    });
    var good = rows.filter(function (x) { return x.indexOf('✅') >= 0; }).length, can = rows.filter(function (x) { return x.indexOf('vz-na') < 0; }).length;
    return '<p class="vz-say"><b>' + esc(stn || G[0]) + '</b> 스타일로 짠 전술이 실제로 그렇게 섰는지: <b>잴 수 있는 ' + can + '개 중 ' + good + '개</b>가 대체로 맞았어요. ' + evB(L0.length) + ' <span class="vz-ev weak">임시 기준</span></p><table class="vz-gt"><thead><tr><th>스타일대로라면</th><th>실제</th><th>맞은 경기</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>'
      + '<p class="vz-src">기준 숫자는 FM 경기 분석의 평균 자리로 정한 임시값이라 경기가 쌓이면 바뀔 수 있어요 · 상대가 강하면 내려서는 게 자연스러워요 · 스타일은 위쪽 ① 고르기에서 바꿔요</p>';
  }
  // ⑥ what changed on the board between matches, and what changed on the pitch after it
  function slotMap(B) { var M = {}; (B || []).forEach(function (b) { M[cn(b.nm)] = b.l + ',' + b.c; }); return M; }
  function noteBody(d, all) {
    var L = all.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).map(function (r) { var mr = mrOf(d, r.id); return { r: r, mr: mr, B: board(d, mr), f: plan(r) }; }).filter(function (x) { return x.B; });
    if (L.length < 2) return '<p class="vz-empty">전술판 자리를 아는 경기가 2경기 넘게 쌓이면, 전술판을 바꾼 날과 그 뒤에 달라진 것을 모아 보여 줘요.</p>';
    var C = [];
    for (var i = 1; i < L.length; i++) {
      var a = slotMap(L[i - 1].B), b = slotMap(L[i].B), what = [];
      if (L[i].f && L[i - 1].f && L[i].f !== L[i - 1].f) what.push(esc(L[i - 1].f) + ' → <b>' + esc(L[i].f) + '</b>');
      else L[i].B.forEach(function (x) { var k = cn(x.nm); if (a[k] && a[k] !== b[k]) { var o = a[k].split(',').map(Number); what.push('<b>' + esc(ln(x.nm)) + '</b> ' + esc(slotKo(o[0], o[1])) + ' → ' + esc(slotKo(x.l, x.c))); } });
      if (what.length) C.push({ i: i, what: what.slice(0, 3) });
    }
    if (!C.length) return '<p class="vz-empty">기록된 ' + L.length + '경기 동안 전술판 모양과 선수 칸을 바꾼 적이 없어요 (선수만 바뀐 건 빼고 봐요).</p>';
    var avg = function (S, f) { var v = S.map(f).filter(function (x) { return x != null; }); return v.length ? v.reduce(function (t, x) { return t + x; }, 0) / v.length : null; };
    var cards = C.slice(-3).reverse().map(function (c, ci, CC) {
      var stop = C[C.indexOf(c) + 1] ? C[C.indexOf(c) + 1].i : L.length, prev = C[C.indexOf(c) - 1] ? C[C.indexOf(c) - 1].i : 0;
      var bef = L.slice(Math.max(prev, c.i - 3), c.i), aft = L.slice(c.i, Math.min(stop, c.i + 3));
      var line = [['att', 'line', '공 가졌을 때 맨 뒤 줄'], ['att', 'width', '공 가졌을 때 좌우 폭'], ['att', 'length', '공 가졌을 때 앞뒤 길이'], ['def', 'line', '공 없을 때 수비 줄']].map(function (k) {
        var f = function (x) { var F = facts(x.r)[k[0]]; return F ? F[k[1]] : null; }, b0 = avg(bef, f), a0 = avg(aft, f); if (b0 == null || a0 == null || Math.abs(a0 - b0) < 2) return '';
        return '<span>' + k[2] + ' <b>' + (a0 > b0 ? '+' : '') + Math.round(a0 - b0) + ' m</b></span>'; }).filter(Boolean);
      var tb = avg(bef, function (x) { return x.r.links && x.r.links.length ? facts(x.r).tri.n : null; }), ta = avg(aft, function (x) { return x.r.links && x.r.links.length ? facts(x.r).tri.n : null; });
      if (tb != null && ta != null && Math.abs(ta - tb) >= 1) line.push('<span>삼각형 <b>' + (ta > tb ? '+' : '') + (Math.round((ta - tb) * 10) / 10) + '개</b></span>');
      var rs = function (S) { var w = 0, dr = 0, l = 0, gf = 0, ga = 0, n = 0; S.forEach(function (x) { var R = res(x.mr); if (!R) return; n++; gf += R.f; ga += R.a; if (R.r === 'W') w++; else if (R.r === 'D') dr++; else l++; }); return n ? w + '승 ' + dr + '무 ' + l + '패 · 득실 ' + gf + '-' + ga : '결과 기록 없음'; };
      var dt = String(L[c.i].r.date || '').slice(5).replace('-', '/');
      return '<div class="vz-nt"><h5>' + esc(dt) + ' · ' + c.what.join(' · ') + '</h5><p class="vz-nr"><span>전 ' + bef.length + '경기: ' + rs(bef) + '</span><span>뒤 ' + aft.length + '경기: ' + rs(aft) + '</span></p>'
        + (line.length ? '<p class="vz-nd">' + line.join('') + '</p>' : '<p class="vz-src">실제 자리는 2 m 넘게 달라진 게 없어요.</p>') + '</div>';
    }).join('');
    return '<p class="vz-say">전술판을 바꾼 날마다, 바꾸기 <b>전</b>과 <b>뒤</b> 몇 경기를 나란히 봐요. 경기가 적으면 상대 · 홈/원정 · 점수 영향이 더 커서, 3경기 이상씩 쌓였을 때 믿어 주세요.</p>' + cards + '<p class="vz-src">선발 선수만 바뀐 건 바꾼 것으로 안 세요 · 전술판은 FM이 경기 기록에 남긴 선수 자리로 읽어요</p>';
  }
  // 원하는 모양 → 전술판: the look wanted in possession, drawn inside the team's own real spread; who is far from it; which board
  // slot to try (one row ≈ forward/back, one column ≈ sideways; validity checked; never two men in one slot). A guess to test.
  var WANT = [['4-2-3-1', [4, 2, 3, 1]], ['4-3-3', [4, 3, 3]], ['4-4-2', [4, 4, 2]], ['3-4-3', [3, 4, 3]], ['3-2-4-1', [3, 2, 4, 1]], ['3-2-5', [3, 2, 5]], ['2-3-5', [2, 3, 5]]];
  // the wanted places inside the team's own spread, then each man to the place that keeps the total distance smallest (exact, 10 men = 1024 states)
  function target(P, cnts, len, wid) {
    var n = P.length; if (n !== cnts.reduce(function (t, v) { return t + v; }, 0) || n > 12) return null;
    var out = P.slice().sort(function (a, b) { return a.x - b.x; });
    var back = out.slice(0, cnts[0]).reduce(function (t, q) { return t + q.x; }, 0) / cnts[0], front = out[n - 1].x;
    var ys = out.map(function (q) { return q.y; }), lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys), mid = (lo + hi) / 2, w = hi - lo, S = [];
    cnts.forEach(function (c, i) {
      var x = cnts.length > 1 ? back + (front - back) * i / (cnts.length - 1) : back, half = c >= 4 ? w / 2 : c === 3 ? w * 0.36 : c === 2 ? w * 0.2 : 0;
      for (var j = 0; j < c; j++) S.push({ x: x, y: c > 1 ? mid - half + 2 * half * j / (c - 1) : mid });
    });
    var L = len || 105, Wd = wid || 68, cost = function (q, t) { var dx = (q.x - t.x) * L, dy = (q.y - t.y) * Wd; return dx * dx + dy * dy; };
    var N = 1 << n, best = new Array(N), from = new Array(N); best[0] = 0;
    for (var m = 0; m < N; m++) { if (best[m] == null) continue; var k = 0; for (var b = m; b; b &= b - 1) k++; if (k >= n) continue;
      for (var i = 0; i < n; i++) { if (m & (1 << i)) continue; var m2 = m | (1 << i), v = best[m] + cost(P[i], S[k]); if (best[m2] == null || v < best[m2]) { best[m2] = v; from[m2] = i; } } }
    var T = new Array(n), mm = N - 1; for (var k2 = n - 1; k2 >= 0; k2--) { var pi = from[mm]; T[k2] = { q: P[pi], x: S[k2].x, y: S[k2].y }; mm &= ~(1 << pi); }
    return T;
  }
  function wantPlan(d, L0, key) {
    var W = null; WANT.forEach(function (w) { if (w[0] === key) W = w; }); if (!W) return null;
    var SB = sameBoard(d, L0), U = SB.length ? SB : L0;   // the places of the matches with today's board only (Fable 빌드 5)
    var BA = blend(U, 'att'), R0 = { src: U[0].src, gk: U[0].gk, len: U[0].len, wid: U[0].wid, pos: { att: BA.map(function (q) { return [q.no, q.nm, q.x, q.y, q.g, 1]; }) } };
    var P = outfield(R0, players(R0, 'att').st), T = target(P, W[1], R0.len, R0.wid); if (!T) return null;
    var B = SB.B; if (!B) return { T: T, R0: R0, B: null, n: U.length, U: U };
    var len = +R0.len || 105, wid = +R0.wid || 68, bN = {}, used = {}; B.forEach(function (b) { bN[cn(b.nm)] = b; used[b.l + ',' + b.c] = cn(b.nm); });
    var M = T.map(function (t) { var b = bN[kOf(t.q)]; return { t: t, b: b, dx: (t.x - t.q.x) * len, dy: (t.y - t.q.y) * wid }; }).filter(function (m) { return m.b; });
    M.forEach(function (m) { m.dist = Math.hypot(m.dx, m.dy); });
    M.sort(function (a, b) { return b.dist - a.dist; });
    var place = function (m) {
      m.none = 0; if (m.dist < 4 || m.to) return;
      // one board row is roughly a step forward or back, one column a step sideways; small gaps (< 6 m) are left alone
      var rs = Math.abs(m.dx) >= 6 ? (m.dx > 0 ? 1 : -1) * (Math.abs(m.dx) >= 16 ? 2 : 1) : 0, cs = Math.abs(m.dy) >= 7 ? (m.dy > 0 ? 1 : -1) * (Math.abs(m.dy) >= 16 ? 2 : 1) : 0;
      if (!rs && !cs) return;
      var l = Math.max(1, Math.min(5, m.b.l + rs)), c = Math.max(-2, Math.min(2, m.b.c + cs)), note = '';
      if (l === 5 && Math.abs(c) === 2) { c = c > 0 ? 1 : -1; note = 'FM에는 공격수 줄 양 끝 칸이 없어서 안쪽 칸으로 골랐어요.'; }
      if (Math.abs(m.b.c) <= 1 && Math.abs(c) === 2 && Math.abs(m.dy) < 16) c = c > 0 ? 1 : -1;   // a centre man is not sent to a wing slot for a small drift
      if (l === m.b.l && c === m.b.c) { if (m.dist >= 6) m.none = 1; return; }   // the board has no slot that way: say so
      var me = kOf(m.t.q), sg = m.dy > 0 ? 1 : -1, free = function (cc) { var o = used[l + ',' + cc]; return okSlot(l, cc) && (!o || o === me); };
      // taken: the next central column that way (a centre man is not pushed out wide just because his slot is taken)
      if (!free(c)) { var alt = [c + sg, c - sg].filter(function (cc) { return Math.abs(cc) <= 1 || Math.abs(m.b.c) === 2; }).filter(free)[0]; if (alt == null) { m.none = 1; return; } c = alt; }   // never two men in one slot, never a slot FM does not have
      if (l === m.b.l && c === m.b.c) return;
      delete used[m.b.l + ',' + m.b.c]; used[l + ',' + c] = me; m.to = { l: l, c: c }; m.note = note;
    };
    M.forEach(place); M.forEach(function (m) { if (m.none) place(m); });   // a slot freed by a later move is tried once more
    // never empty the back line (Fable 빌드 7): at least 3 men and two centre-backs (or as many as there were) stay in the 수비 줄
    var cnt = function (now) { var n = 0, c0 = 0; M.forEach(function (m) { var l = now && m.to ? m.to.l : m.b.l, c = now && m.to ? m.to.c : m.b.c; if (l === 1) { n++; if (Math.abs(c) <= 1) c0++; } }); return { n: n, c: c0 }; };
    var c0 = cnt(false), needC = Math.min(2, c0.c), backOk = function () { var k = cnt(true); return k.n >= 3 && k.c >= needC; }, wasOk = c0.n >= 3;
    if (wasOk) M.filter(function (m) { return m.to && m.b.l === 1 && m.to.l > 1; }).sort(function (a, b) { return a.dist - b.dist; }).forEach(function (m) { if (backOk()) return; m.to = null; m.none = 1; m.back = 1; });
    return { T: T, R0: R0, B: B, M: M, near: M.filter(function (m) { return m.dist < 4; }).length, n: U.length, U: U, date: SB.date, same: shapesB(B).indexOf(W[0]) >= 0 };
  }
  function shapeB(B) { var c = [0, 0, 0, 0, 0]; B.forEach(function (b) { if (b.l >= 1 && b.l <= 5) c[b.l - 1]++; }); return c.filter(Boolean).join('-'); }
  // the names FM itself would give: a lone holder + a lone central midfielder is a pair of two (4-1-1-3-1 = 4-2-3-1)
  function shapesB(B) { var c = [0, 0, 0, 0, 0]; B.forEach(function (b) { if (b.l >= 1 && b.l <= 5) c[b.l - 1]++; }); var o = [c.filter(Boolean).join('-')]; if (c[1] && c[2]) o.push([c[0], c[1] + c[2], c[3], c[4]].filter(Boolean).join('-')); if (c[2] && c[3]) o.push([c[0], c[1], c[2] + c[3], c[4]].filter(Boolean).join('-')); return o; }
  function boardSvg(B, M) {
    var W = 190, H = 170, cx = function (c) { return 19 + (c + 2) * 38; }, cy = function (l) { return H - 14 - (l - 1) * 34; }, s = '';
    for (var l = 1; l <= 5; l++) for (var c = -2; c <= 2; c++) if (okSlot(l, c)) s += '<rect class="vz-bc" x="' + (cx(c) - 15) + '" y="' + (cy(l) - 12) + '" width="30" height="24" rx="5"><title>' + esc(slotKo(l, c) + ' (FM ' + slotFm(l, c) + ')') + '</title></rect>';
    var to = {}; (M || []).forEach(function (m) { if (m.to) to[cn(m.b.nm)] = m.to; });
    B.forEach(function (b) { var t = to[cn(b.nm)], X = cx(b.c), Yp = cy(b.l);
      if (t) s += '<line class="vz-ba" x1="' + X + '" y1="' + Yp + '" x2="' + cx(t.c) + '" y2="' + cy(t.l) + '"/><circle class="vz-bn" cx="' + cx(t.c) + '" cy="' + cy(t.l) + '" r="11"/><text class="vz-bt" x="' + cx(t.c) + '" y="' + (cy(t.l) + 4) + '">' + esc(b.no != null ? b.no : '') + '</text>';
      s += '<circle class="vz-bo' + (t ? ' mv' : '') + '" cx="' + X + '" cy="' + Yp + '" r="10"/><text class="vz-bt' + (t ? ' mv' : '') + '" x="' + X + '" y="' + (Yp + 4) + '">' + esc(b.no != null ? b.no : '') + '</text>'; });
    return '<svg class="vz-bd" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="FM 공 가졌을 때 전술판 (칸만, 골키퍼 빼고)">' + s + '<text class="vz-ar" x="4" y="11">공격 ↑</text></svg>';
  }
  function wantBody(d, L0, key) {
    var wm = ''; try { wm = localStorage.getItem('yagobi.viz.wm') || ''; } catch (e) { }
    var mode = '<div class="vz-seg vz-wmd" role="tablist"><button type="button" role="tab" data-vzwm="pick" aria-selected="' + (wm !== 'draw') + '"' + (wm !== 'draw' ? ' class="on"' : '') + '>모양 고르기</button><button type="button" role="tab" data-vzwm="draw" aria-selected="' + (wm === 'draw') + '"' + (wm === 'draw' ? ' class="on"' : '') + '>✏️ 직접 그리기</button></div>';
    if (wm === 'draw') return mode + drawBody(d, L0);
    return mode + wantPick(d, L0, key);
  }
  function wantPick(d, L0, key) {
    var chipsH = '<div class="vz-wc" role="group" aria-label="원하는 모양">' + WANT.map(function (w) { return '<button type="button" data-vzwant="' + w[0] + '" title="' + esc(WANTKO[w[0]] || '') + '"' + (w[0] === key ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + w[0] + '</button>'; }).join('') + '</div>';
    var X = key ? wantPlan(d, L0, key) : null, n = X ? X.n : sameBoard(d, L0).length || L0.length;
    var head = '<div class="vz-wh"><p class="vz-say">공 가졌을 때 <b>실제로</b> 나왔으면 하는 모양을 고르면, 전술판에서 <b>어느 칸을 옮겨 볼지</b> 골라 드려요. ' + evB(n) + '</p>' + chipsH
      + (key && WANTKO[key] ? '<p class="vz-src">' + esc(key) + ': ' + esc(WANTKO[key]) + '</p>' : '') + '</div>';
    if (!key) return head + '<p class="vz-empty">위에서 원하는 모양을 하나 골라 주세요. 그림의 노란 테두리 원이 그 모양이에요 (지금 팀이 실제로 쓰는 앞뒤 · 좌우 범위 안에서).</p>';
    if (!X) return head + '<p class="vz-empty">이 경기들로는 공격 때 모양을 만들 수 없어요 (선발 10명이 다 있어야 해요).</p>';
    var pl = X.T.map(function (t) { return { nm: t.q.nm, x: t.x, y: t.y, pos: '' }; }), P = players(X.R0, 'att').st;
    var pic = pitch(P, { plan: pl, ring: 'w', label: '원하는 모양과 실제 자리' });
    var no = '<p class="vz-no">야고비는 FM을 건드리지 않아요. FM 전술 화면에서 직접 옮겨 보세요.</p>';
    if (!X.B) return head + '<div class="vz-row">' + pic + '<div class="vz-side"><p class="vz-empty">FM이 선수 자리를 남긴 경기가 아직 없어서 옮길 칸은 못 골라요. 노란 원(목표)과 점(실제) 차이만 보세요.</p>' + no + '</div></div>';
    var ch = X.M.filter(function (m) { return m.to; }), stuck = X.M.filter(function (m) { return m.none; }), sh = ch.slice(0, 3), more = ch.length - sh.length;
    var li = sh.map(function (m) { var newRow = m.to.l !== m.b.l;
      return '<li><b>' + esc(ln(m.t.q.nm)) + '</b> <span class="vz-fm" title="FM ' + slotFm(m.b.l, m.b.c) + ' → ' + slotFm(m.to.l, m.to.c) + '">' + esc(slotKo(m.b.l, m.b.c)) + ' → <b>' + esc(slotKo(m.to.l, m.to.c)) + '</b></span><small>지금은 목표보다 ' + (howS(-m.dx, -m.dy) || '조금') + ' 떨어져 서요' + (newRow ? ' · 줄이 바뀌면 그 줄에 맞는 역할을 새로 골라야 해요' : '') + (m.note ? ' · ' + esc(m.note) : '') + '</small></li>'; }).join('');
    var tell = X.same ? '<p class="vz-say"><b>지난 경기 전술판이 이미 ' + esc(key) + ' 모양이에요.</b> 칸을 옮기기보다 목표와 먼 선수의 역할 · 지시를 보세요 (' + X.M.length + '명 중 ' + X.near + '명이 목표 4 m 안).</p>'
      : !ch.length ? (stuck.length ? '<p class="vz-empty">목표와 먼 선수가 있지만, 칸을 옮겨서는 맞출 수 없어요 (빈 칸이 없거나 수비 줄이 비어요). 역할이나 선수를 바꾸는 쪽을 보세요.</p>' : '<p class="vz-say"><b>지금 전술판 그대로 두세요.</b> 이미 ' + X.M.length + '명 중 ' + X.near + '명이 목표 4 m 안에 서요.</p>')
      : '<p class="vz-say">지난 경기(' + md(X.date) + ') 전술판에서 <b>공 가졌을 때 전술판</b>의 칸을 이렇게 옮겨 보세요. 공 없을 때 전술판은 그대로 둬요. <small>(' + X.M.length + '명 중 ' + X.near + '명은 이미 목표 4 m 안)</small></p><ol class="vz-wl">' + li + '</ol>' + (more > 0 ? '<p class="vz-src">나머지 ' + more + '곳은 이 ' + sh.length + '곳을 먼저 바꿔 본 뒤에 보세요.</p>' : '')
        + (stuck.length ? '<p class="vz-src">' + stuck.map(function (m) { return esc(ln(m.t.q.nm)) + (m.back ? ' (수비 줄이 비어서)' : ''); }).join(' · ') + ': 칸으로는 못 맞춰요.</p>' : '');
    var sv = null; try { sv = Y.loadJson(key2(d, 'vizt'), null); } catch (e) { } var chk = checkBody(d, sv), mine = sv && sv.k === key;
    return head + '<div class="vz-row">' + pic + '<div class="vz-side">' + tell + (ch.length && !X.same ? boardSvg(X.B, X.M) : '') + no
      + '<p class="vz-src">한 줄 위 · 아래 칸 ≈ 앞 · 뒤, 한 칸 옆 ≈ 옆으로 옮긴다는 대략의 규칙이에요. 자리를 옮겨도 역할 · 선수 성향 · 상대에 따라 다르게 설 수 있어서 <b>시험해 볼 만한</b> 정도예요. 칸은 FM이 경기 기록에 남긴 선수 자리로 읽었어요.</p>'
      + (mine ? '' : '<p class="vz-wsv"><button type="button" data-vzwsave="' + esc(key) + '">이 모양을 목표로 저장</button><small>야고비 안에만 저장돼요. 전술판을 바꾸고 치른 다음 경기들에서 목표에 몇 명이 가까워졌는지 아래에 보여 줘요.</small></p>') + chk + '</div></div>';
  }
  var WANTKO = { '4-2-3-1': '뒤 4명 · 가운데 2명 · 그 앞 3명 · 맨 앞 1명', '4-3-3': '뒤 4명 · 가운데 3명 · 앞 3명', '4-4-2': '뒤 4명 · 가운데 4명 · 앞 2명', '3-4-3': '뒤 3명 · 가운데 4명 · 앞 3명',
    '3-2-4-1': '뒤 3명 · 그 앞 2명 · 그 앞 4명 · 맨 앞 1명', '3-2-5': '뒤 3명 · 가운데 2명 · 앞 5명 (풀백 하나가 올라가는 모양)', '2-3-5': '뒤 2명 · 가운데 3명 · 앞 5명 (양쪽 풀백이 올라가는 모양)' };
  function key2(d, w) { return Y.careerKey(d, w); }
  function nearN(r, tgt, len, wid) { var at = byNm(outfield(r, players(r, 'att').st)), n = 0, of = 0; tgt.forEach(function (t) { var q = at[t[0]]; if (!q) return; of++; if (Math.hypot((q.x - t[1]) * len, (q.y - t[2]) * wid) < 4) n++; }); return { n: n, of: of }; }
  function saveWant(d, L0, k) {
    var X = wantPlan(d, L0, k); if (!X || !X.B) return;
    var len = +X.R0.len || 105, wid = +X.R0.wid || 68, tgt = X.T.map(function (t) { return [cn(t.q.nm), +t.x.toFixed(3), +t.y.toFixed(3)]; });
    // the "before" number is counted match by match, the same way as the later check (Fable 빌드 13)
    var B0 = X.U.map(function (r) { return nearN(r, tgt, len, wid); }), near = B0.reduce(function (t, x) { return t + x.n; }, 0) / Math.max(1, B0.length);
    try { Y.saveJson(key2(d, 'vizt'), { k: k, at: String(X.U[0].date || ''), base: slotMap(X.B), near: +near.toFixed(1), of: tgt.length, tgt: tgt, len: len, wid: wid }); } catch (e) { }
  }
  function checkBody(d, sv) {
    if (!sv || !sv.tgt) return '';
    var S = get(d), L = Object.keys(S.m).map(function (k) { return S.m[k]; }).filter(function (r) { return r && r.club === d.club && r.src === 'fm' && String(r.date) > sv.at; });
    var after = L.map(function (r) { var B = board(d, mrOf(d, r.id)), M = slotMap(B), ch = B && Object.keys(sv.base).some(function (k) { return M[k] && M[k] !== sv.base[k]; }); return ch ? nearN(r, sv.tgt, sv.len || 105, sv.wid || 68) : null; }).filter(Boolean);
    var hd = '<h5>저장한 목표: ' + esc(sv.k) + ' 모양 <small>' + esc(md(sv.at)) + ' 경기까지 보고 저장 · <button type="button" class="vz-lk" data-vzwdel="1">목표 지우기</button></small></h5>';
    if (!after.length) return '<div class="vz-chk">' + hd + '<p class="vz-empty">저장한 뒤 전술판을 바꾸고 치른 경기가 아직 없어요 (안 바꾼 경기는 세지 않아요). 저장할 때는 경기당 ' + sv.near + '명 / ' + sv.of + '명이 목표 4 m 안이었어요.</p></div>';
    var avg = after.reduce(function (t, x) { return t + x.n; }, 0) / after.length;
    return '<div class="vz-chk">' + hd + '<p class="vz-say">전술판을 바꾸고 치른 ' + after.length + '경기: 목표 4 m 안 경기당 <b>' + (Math.round(avg * 10) / 10) + '명</b> / ' + sv.of + '명 <small>(저장할 때 경기당 ' + sv.near + '명)</small></p>'
      + '<p class="vz-src">' + (after.length < 3 ? '아직 ' + after.length + '경기라 상대 · 홈/원정 · 점수 영향이 커요. 3경기 이상 보고 판단하세요.' : '경기마다 상대가 달라 흔들릴 수 있어요.') + '</p></div>';
  }

  // ── 엔진 통역 (jacob 12-08 "그것들을 조합해서 하나 만들어바" + "페이블에 넘겨서 완벽하게 업그레이드해서 만들어바") ─────────────
  // One fold, no new room (Fable 검수 M26): 전술판과 차이 + 칸 사전 · 원하는 모양 › 직접 그리기 · 바꾼 뒤 › 적어 둔 장면 채점 · 🔬 엔진 노트.
  // Everything is read from the match records yagobi already keeps (FM's own board per match + FM's average places + pass links);
  // computed when the tab opens, never at startup or in a match. Nothing is sent to FM.
  function engV() { var v = ''; try { v = localStorage.getItem('yagobi.viz.eng') || ''; } catch (e) { } return v === 'patch' ? 'patch' : 'stock'; }
  var ENGKO = { stock: '순정 27.1.1', patch: '패치 엔진' };
  function fmRecs(d, n) {   // this club's FM-analysis matches that have FM's own board, newest first
    var S = get(d); return Object.keys(S.m).map(function (k) { return S.m[k]; }).filter(function (r) { return r && r.club === d.club && r.src === 'fm' && usable(r); })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, n || 30);
  }
  function conf(n) { return n >= 12 ? [3, '많이 봤어요'] : n >= 6 ? [2, '꽤 봤어요'] : n >= 3 ? [1, '조금 봤어요'] : [0, '아직 적어요']; }
  function confH(n) { var c = conf(n); return '<span class="vz-cf" title="' + n + '경기"><i' + (c[0] >= 1 ? ' class="on"' : '') + '></i><i' + (c[0] >= 2 ? ' class="on"' : '') + '></i><i' + (c[0] >= 3 ? ' class="on"' : '') + '></i><small>' + c[1] + '</small></span>'; }
  // 칸 사전: "this man in this slot usually stands here" over the last 30 matches (a slot alone only once 2+ men played it 3+ times each)
  var DMEM = { k: '', v: null };
  function slotDict(d) {
    var R = fmRecs(d, 30), ck = key(d, 'viz') + '|' + R.length + '|' + (R[0] ? R[0].id : ''); if (DMEM.k === ck) return DMEM.v;
    var P = {}, N = 0;
    R.forEach(function (r) { var G = gap(d, r, mrOf(d, r.id), 'att'); if (!G) return; N++;
      G.rows.forEach(function (x) { var sk = x.b.l + ',' + x.b.c, k = kOf(x.q) + '@' + sk, a = P[k] || (P[k] = { q: x.q, b: x.b, sk: sk, n: 0, dx: 0, dy: 0, far: 0 }); a.n++; a.dx += x.dx; a.dy += x.dy; if (x.cls) a.far++; }); });
    var S = {}; Object.keys(P).forEach(function (k) { var a = P[k]; if (a.n < 3) return; var s = S[a.sk] || (S[a.sk] = { b: a.b, men: 0, n: 0, dx: 0, dy: 0, v: [] }); s.men++; s.n += a.n; s.dx += a.dx; s.dy += a.dy; s.v.push([a.dx / a.n, a.dy / a.n]); });
    // Fable B13: two men pulling opposite ways average out to "near the slot" — then the slot line says the men differ
    Object.keys(S).forEach(function (k) { var V2 = S[k].v; S[k].mix = V2.some(function (p) { return V2.some(function (q) { return Math.hypot(p[0], p[1]) >= 3 && Math.hypot(q[0], q[1]) >= 3 && p[0] * q[0] + p[1] * q[1] < 0; }); }); });
    DMEM.k = ck; DMEM.v = { N: N, men: Object.keys(P).map(function (k) { return P[k]; }).filter(function (a) { return a.n >= 3; }), slots: Object.keys(S).map(function (k) { return S[k]; }).filter(function (s) { return s.men >= 2; }) };
    return DMEM.v;
  }
  function dictHtml(d) {
    var D = slotDict(d); if (!D.N) return '';
    var row = function (t, b, n, dx, dy, mix) { var h = howS(dx, dy), far = Math.hypot(dx, dy) >= 4; return '<tr><td>' + t + '<small>' + esc(slotKo(b.l, b.c)) + '</small></td><td>' + (mix ? '선수마다 달라요' : far ? '칸에서 ' + h : '칸 근처') + '</td><td>' + n + '경기</td><td>' + confH(n) + '</td></tr>'; };
    var far = function (a) { return Math.hypot(a.dx / a.n, a.dy / a.n) >= 4; };   // tidy: men who stay in their slot fold into one line
    var all = D.men.slice().sort(function (a, b) { return Math.hypot(b.dx / b.n, b.dy / b.n) - Math.hypot(a.dx / a.n, a.dy / a.n); }), men = all.filter(far).slice(0, 6), seen = {}; men.forEach(function (a) { seen[ln(a.q.nm)] = 1; }); var near = all.filter(function (a) { var k = ln(a.q.nm); if (far(a) || seen[k]) return false; seen[k] = 1; return true; });
    var rows = D.slots.map(function (s) { return row('<b>이 칸은</b> (' + s.men + '명이 뛰었어요)', s.b, s.n, s.dx / s.n, s.dy / s.n, s.mix); }).join('') + men.map(function (a) { return row('<b>' + esc(ln(a.q.nm)) + '</b> 선수는', a.b, a.n, a.dx / a.n, a.dy / a.n); }).join('')
      + (near.length ? '<tr class="vz-dn"><td colspan="4">칸 근처에 선 선수 ' + near.length + '명: ' + near.map(function (a) { return esc(ln(a.q.nm)); }).join(' · ') + '</td></tr>' : '');
    return '<details class="vz-dict"><summary>📒 칸 사전 <small>최근 ' + D.N + '경기 · 공 가졌을 때 · 3경기 이상 뛴 칸만</small></summary>'
      + (rows ? '<table class="vz-gt vz-dt"><thead><tr><th>칸 · 선수</th><th>보통 선 자리</th><th>경기</th><th>얼마나 봤나</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p class="vz-empty">한 칸에서 3경기 넘게 뛴 선수가 아직 없어요.</p>')
      + '<p class="vz-src">한 칸에 한 선수만 뛰면 칸 때문인지 선수 버릇인지 가를 수 없어서 "○○ 선수는"으로 말해요. 같은 칸에서 두 명 이상이 3경기 이상씩 뛰면 "이 칸은" 줄이 생겨요 · 3~5경기 조금 · 6~11경기 꽤 · 12경기 넘게 많이 봤어요 · ' + esc(ENGKO[engV()]) + ' (설정 값)</p></details>';
  }

  // ✏️ 직접 그리기: pick a man, then a slot (or, for a pass, a team-mate). The line sticks to FM's board slots; only start/end/kind are kept.
  var DRAW = { k: '', ph: 'att', ty: 'run', L: [], sel: null };
  var TYKO = { run: '공 없이 뛰기', carry: '공 몰고 가기', pass: '패스' };
  function kindOf(l, c) { var w = Math.abs(c) === 2; return l === 1 ? (w ? 'FB' : 'CB') : l === 2 ? (w ? 'WB' : 'DM') : l === 3 ? (w ? 'WM' : 'CM') : l === 4 ? (w ? 'W' : 'AM') : 'ST'; }
  // a role family for the drawn line, only roles FM27 offers in that slot when in possession (mod-tactic SLOT_ROLES); none → no role option
  var RF = {
    pass: { CB: 'n_bpcb', FB: 'n_plwb', WB: 'n_plwb', DM: 'n_dlp', CM: 'n_mpm', WM: 'n_wpm', AM: 'n_ap', W: 'n_wpm', ST: 'n_dlf' },
    back: { ST: 'n_f9', AM: 'n_ap', W: 'n_wpm' },
    inRun: { W: 'n_if', WM: 'n_isw', FB: 'n_iwb', WB: 'n_iwb', AM: 'n_ss' }, inCarry: { W: 'n_isw', WM: 'n_isw', FB: 'n_iwb', WB: 'n_iwb', AM: 'n_fr' },
    out: { ST: 'n_chf', AM: 'n_chm', CM: 'n_chm' },
    fwdRun: { CB: 'n_ocb', FB: 'n_wbip', WB: 'n_awb', DM: 'n_b2b', CM: 'n_chm', WM: 'n_wgip', AM: 'n_ss', W: 'n_if', ST: 'n_pch' },
    fwdCarry: { CB: 'n_ocb', FB: 'n_wbip', WB: 'n_awb', DM: 'n_b2bp', CM: 'n_amip', WM: 'n_wmip', AM: 'n_fr', W: 'n_wgip', ST: 'n_cfip' }
  };
  function roleFor(x) {
    var kd = kindOf(x.f[0], x.f[1]); if (x.ty === 'pass') return RF.pass[kd] || null;
    var dl = x.t[0] - x.f[0], inw = Math.abs(x.f[1]) - Math.abs(x.t[1]);
    var T = dl < 0 ? RF.back : inw > 0 ? (x.ty === 'carry' ? RF.inCarry : RF.inRun) : inw < 0 ? RF.out : dl > 0 ? (x.ty === 'carry' ? RF.fwdCarry : RF.fwdRun) : null;
    return T && T[kd] || null;
  }
  function roleKo(k) { var R = Y.SC_ROLES && Y.SC_ROLES[k]; return R ? R[0] : k; }
  function stepS(f, t) { var o = [], dl = t[0] - f[0], dc = Math.abs(t[1]) - Math.abs(f[1]); if (dl) o.push(Math.abs(dl) + '줄 ' + (dl > 0 ? '위' : '아래')); if (t[1] !== f[1]) o.push(Math.abs(t[1] - f[1]) + '칸 ' + (dc < 0 ? '안쪽' : dc > 0 ? '바깥쪽' : (t[1] > f[1] ? '오른쪽' : '왼쪽'))); return o.join(', ') || '같은 칸'; }
  function drawBoard(B, L, sel, ph) {
    var W = 300, H = 268, cx = function (c) { return 40 + (c + 2) * 52; }, cy = function (l) { return H - 26 - (l - 1) * 50; }, s = '', at = {};
    B.forEach(function (b) { at[b.l + ',' + b.c] = b; });
    for (var l = 1; l <= 5; l++) { s += '<text class="vz-drw" x="0" y="' + (cy(l) + 4) + '">' + ['', '수비', '수미', '미드', '공미', '공격'][l] + '</text>';
      for (var c = -2; c <= 2; c++) if (okSlot(l, c)) s += '<rect class="vz-dc" data-vzdc="' + l + ',' + c + '" tabindex="0" role="button" aria-label="' + esc(slotKo(l, c)) + '" x="' + (cx(c) - 22) + '" y="' + (cy(l) - 18) + '" width="44" height="36" rx="7"><title>' + esc(slotKo(l, c)) + '</title></rect>'; }
    L.forEach(function (x) { var x1 = cx(x.f[1]), y1 = cy(x.f[0]), x2 = cx(x.t[1]), y2 = cy(x.t[0]), dx = x2 - x1, dy = y2 - y1, ln0 = Math.hypot(dx, dy) || 1, ex = x2 - dx / ln0 * 13, ey = y2 - dy / ln0 * 13;
      s += '<rect class="vz-de" x="' + (x2 - 22) + '" y="' + (y2 - 18) + '" width="44" height="36" rx="7"/><line class="vz-dl ' + x.ty + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + ex.toFixed(1) + '" y2="' + ey.toFixed(1) + '" marker-end="url(#vzda)"/>'; });
    B.forEach(function (b) { var k = cn(b.nm), on = sel === k, drawn = L.some(function (x) { return x.k === k; });
      s += '<g class="vz-dp' + (on ? ' on' : '') + (drawn ? ' dr' : '') + '" data-vzdp="' + esc(k) + '" tabindex="0" role="button" aria-label="' + esc(ln(b.nm) + ' · ' + slotKo(b.l, b.c)) + '"><circle cx="' + cx(b.c) + '" cy="' + cy(b.l) + '" r="13"/><text x="' + cx(b.c) + '" y="' + (cy(b.l) + 4) + '">' + esc(b.no != null ? b.no : '') + '</text><title>' + esc(ln(b.nm)) + '</title></g>'; });
    return '<svg class="vz-draw" viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="전술판 칸 (공격 ↑)"><defs><marker id="vzda" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" class="vz-dm"/></marker></defs>' + s + '<text class="vz-ar" x="40" y="10">공격 ↑' + (ph === 'def' ? ' · 공 없을 때 (어림)' : '') + '</text></svg>';
  }
  // the scene once drawn: where each mover ends up (pass lines move nobody)
  function sceneEnd(B, L) { var E = B.map(function (b) { var x = null; L.forEach(function (y) { if (y.k === cn(b.nm) && y.ty !== 'pass') x = y; }); return { k: cn(b.nm), nm: b.nm, l: x ? x.t[0] : b.l, c: x ? x.t[1] : b.c }; }); return E; }
  function sceneChecks(B, L) {
    var E = sceneEnd(B, L), out = [];
    L.forEach(function (x) { if (x.ty === 'pass') return;
      var nb = E.filter(function (e) { return e.k !== x.k && e.l === x.t[0] && Math.abs(e.c - x.t[1]) <= 1; });
      if (nb.length) out.push(['w', '<b>' + esc(ln(x.nm)) + '</b>의 도착 칸에 <b>' + nb.map(function (e) { return esc(ln(e.nm)); }).join(' · ') + '</b>도 서요 (같은 칸이나 바로 옆) — 같은 공간에서 겹칠 수 있어요.']);
      var sup = E.filter(function (e) { return e.k !== x.k && Math.abs(e.l - x.t[0]) <= 1 && Math.abs(e.c - x.t[1]) <= 1; }).length;
      if (sup < 2) out.push(['w', '<b>' + esc(ln(x.nm)) + '</b> 도착 칸 한 칸 안에 받쳐 줄 동료가 ' + sup + '명이에요.']); else out.push(['o', '<b>' + esc(ln(x.nm)) + '</b> 도착 칸 한 칸 안에 동료 ' + sup + '명.']); });
    var back = E.filter(function (e) { return e.l <= 2; }).length;
    out.push(back < 3 ? ['w', '공을 잃으면 수비 줄 + 수미 줄에 남는 필드 선수가 ' + back + '명이에요.'] : ['o', '공을 잃으면 수비 줄 + 수미 줄에 ' + back + '명이 남아요.']);
    return out;
  }
  // A = slot option: each mover one step toward the end slot (free, FM-valid, back line kept); B = role option (slot kept)
  function optA(B, L) {
    var used = {}, M = {}, note = []; B.forEach(function (b) { used[b.l + ',' + b.c] = cn(b.nm); });
    L.forEach(function (x) { if (x.ty === 'pass') return; var b = null; B.forEach(function (y) { if (cn(y.nm) === x.k) b = y; }); if (!b) return;
      var dl = x.t[0] - b.l, dc = x.t[1] - b.c, l = b.l + (dl ? (dl > 0 ? 1 : -1) : 0), c = b.c + (dc ? (dc > 0 ? 1 : -1) : 0);
      if (l === 5 && Math.abs(c) === 2) c = c > 0 ? 1 : -1;
      var tries = [[l, c], [b.l + (dl ? (dl > 0 ? 1 : -1) : 0), b.c], [b.l, c]].filter(function (p) { return okSlot(p[0], p[1]) && !(p[0] === b.l && p[1] === b.c) && (!used[p[0] + ',' + p[1]] || used[p[0] + ',' + p[1]] === x.k); });
      if (!tries.length) { note.push(esc(ln(x.nm)) + ': 옮길 빈 칸이 없어요'); return; }
      var p = tries[0]; delete used[b.l + ',' + b.c]; used[p[0] + ',' + p[1]] = x.k; M[x.k] = p; });
    var back = Object.keys(used).filter(function (s) { return +s.split(',')[0] === 1; }).length, back0 = B.filter(function (b) { return b.l === 1; }).length;
    if (back0 >= 3 && back < 3) { Object.keys(M).forEach(function (k) { var b = null; B.forEach(function (y) { if (cn(y.nm) === k) b = y; }); if (b && b.l === 1 && M[k][0] > 1) { delete M[k]; note.push(esc(ln(b.nm)) + ': 수비 줄이 비어서 그대로 둬요'); } }); }
    return { M: M, note: note };
  }
  function optB(L, ph) { var R = {}; if (ph === 'def') return R; /* roles are what FM27 gives in possession: no B out of possession (Fable B6) */ L.forEach(function (x) { var r = roleFor(x); if (r) R[x.k] = r; }); return R; }
  function drawBody(d, L0) {
    var SB = sameBoard(d, L0), B = SB.B; if (!B) return '<p class="vz-empty">FM이 선수 자리를 남긴 경기가 아직 없어서 그릴 전술판이 없어요.</p>';
    var dk = key(d, 'viz') + '|' + SB.date; if (DRAW.k !== dk) { DRAW.k = dk; DRAW.L = []; DRAW.sel = null; try { var p = JSON.parse(localStorage.getItem('yagobi.viz.dk') || '{}'); if (p.ty) DRAW.ty = p.ty; if (p.ph) DRAW.ph = p.ph; } catch (e) { } }
    if (DRAW.ph === 'def' && DRAW.ty === 'pass') DRAW.ty = 'run';
    var L = DRAW.L, seg = function (a, cur, attr) { return '<div class="vz-seg vz-dsg" role="group">' + a.map(function (t) { return '<button type="button" ' + attr + '="' + t[0] + '" aria-pressed="' + (t[0] === cur) + '"' + (t[0] === cur ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>'; };
    var tools = '<div class="vz-dtl">' + seg([['att', '공 가졌을 때'], ['def', '공 없을 때']], DRAW.ph, 'data-vzdph') + seg([['run', '- - 공 없이 뛰기'], ['carry', '━ 공 몰고 가기']].concat(DRAW.ph === 'def' ? [] : [['pass', '··· 패스']]), DRAW.ty, 'data-vzdk')
      + '<button type="button" class="vz-lk" data-vzdx="undo"' + (L.length ? '' : ' disabled') + '>↩ 한 단계 취소</button><button type="button" class="vz-lk" data-vzdx="clear"' + (L.length ? '' : ' disabled') + '>전체 지우기</button></div>';
    var help = DRAW.sel ? '<b>' + esc(ln(DRAW.sel)) + '</b> 선택됨 — ' + (DRAW.ty === 'pass' ? '공을 받을 동료를 누르세요.' : '도착할 칸을 누르세요.') : L.length >= 3 ? '선은 3개까지예요. 지우고 다시 그려 보세요.' : '선수를 누른 다음, 도착할 칸(패스는 받을 동료)을 누르세요. 선수 한 명에 선 하나 · 3개까지.';
    var left = '<div class="vz-dlft">' + tools + drawBoard(B, L, DRAW.sel, DRAW.ph) + '<p class="vz-src">' + help + '</p></div>';
    var head = '<p class="vz-say">보고 싶은 장면을 <b>선으로</b> 그리면, FM 전술판의 <b>칸 · 역할</b>로 바꿔서 시험해 볼 안 두 개를 보여 드려요. 공 없이 뛰기와 공 몰고 가기는 안을 고를 때만 다르고, 확인은 둘 다 평균 자리로 해요. ' + evB(SB.length) + '</p>';
    if (!L.length) return head + '<div class="vz-row">' + left + '<div class="vz-side"><p class="vz-empty">아직 그린 선이 없어요. 예: 오른쪽 끝 공미 칸 선수를 누르고 → 공격수 줄 오른쪽 안 칸을 누르면 "측면에서 안으로" 장면이에요.</p></div></div>';
    var tr = L.map(function (x) { return '<li><b>' + esc(ln(x.nm)) + '</b> <span class="vz-ty">' + TYKO[x.ty] + '</span> ' + (x.ty === 'pass' ? '→ <b>' + esc(ln(x.to)) + '</b>' : esc(slotKo(x.f[0], x.f[1])) + ' → <b>' + esc(slotKo(x.t[0], x.t[1])) + '</b> <small>(' + stepS(x.f, x.t) + ')</small>') + '</li>'; }).join('');
    var ck = sceneChecks(B, L).map(function (c) { return '<li class="' + c[0] + '"><i>' + (c[0] === 'w' ? '!' : '✓') + '</i><span>' + c[1] + '</span></li>'; }).join('');
    var A = optA(B, L), Bo = optB(L, DRAW.ph), aK = Object.keys(A.M), bK = Object.keys(Bo), mv = L.filter(function (x) { return x.ty !== 'pass'; }), ps = L.filter(function (x) { return x.ty === 'pass'; });
    var yes = mv.map(function (x) { return esc(ln(x.nm)) + (DRAW.ph === 'def' ? ' 수비 때' : ' 공격 때') + ' 평균 자리가 도착 칸 쪽으로 절반 넘게 다가가요'; }).concat(ps.map(function (x) { return esc(ln(x.nm)) + ' ↔ ' + esc(ln(x.to)) + ' 패스 연결이 지금보다 한 단계 굵어져요'; })).join(' · ');
    var no = mv.length ? '지금 자리 근처 그대로예요' : '연결 굵기가 그대로예요';
    var pair = '<div class="vz-pr"><div><i class="y">●</i> 맞다면 다음 경기들에서: ' + yes + '</div><div><i class="n">○</i> 아니라면: ' + no + '</div></div>';
    var chip = '<span class="vz-ch">📐 야고비 어림 규칙</span>';
    var oa = '<div class="vz-op"><h5><span class="vz-ol">A</span>칸을 한 칸씩 · 역할은 그대로</h5>' + chip + (aK.length ? '<ul class="vz-wl2">' + aK.map(function (k) { var x = null; L.forEach(function (y) { if (y.k === k) x = y; }); return '<li><b>' + esc(ln(x.nm)) + '</b> ' + esc(slotKo(x.f[0], x.f[1])) + ' → <b>' + esc(slotKo(A.M[k][0], A.M[k][1])) + '</b> <small>FM ' + slotFm(x.f[0], x.f[1]) + ' → ' + slotFm(A.M[k][0], A.M[k][1]) + '</small></li>'; }).join('') + '</ul>' : '<p class="vz-src">' + (mv.length ? '칸으로 옮길 수 있는 곳이 없어요.' : '패스 선은 칸을 옮기지 않아요.') + '</p>') + (A.note.length ? '<p class="vz-src">' + A.note.join(' · ') + '</p>' : '') + (aK.length ? pair + '<p class="vz-sv"><button type="button" data-vzds="A">A로 적어 두기</button></p>' : '') + '</div>';
    var ob = '<div class="vz-op"><h5><span class="vz-ol">B</span>칸은 그대로 · 역할만</h5>' + chip + (bK.length ? '<ul class="vz-wl2">' + bK.map(function (k) { var x = null; L.forEach(function (y) { if (y.k === k) x = y; }); return '<li><b>' + esc(ln(x.nm)) + '</b> 공 가졌을 때 역할: <b>' + esc(roleKo(Bo[k])) + '</b> 계열</li>'; }).join('') + '</ul><p class="vz-src">이 칸에서 FM27이 실제로 고를 수 있는 역할 중에서만 골라요. 역할 이름이 비슷하다고 그 움직임이 꼭 나오지는 않아요.</p>' + pair + '<p class="vz-sv"><button type="button" data-vzds="B">B로 적어 두기</button></p>' : '<p class="vz-src">' + (DRAW.ph === 'def' ? 'FM27의 공 없을 때 전술판은 아직 못 읽어요. 공 없을 때 장면은 칸 옮기기(A)만 시험해 볼 수 있어요.' : '이 선에 맞는 역할이 그 칸에는 없어요.') + '</p>') + '</div>';
    return head + '<div class="vz-row">' + left + '<div class="vz-side"><h5 class="vz-h5">칸으로 바꾸면</h5><ul class="vz-trl">' + tr + '</ul><ul class="vz-ckl">' + ck + '</ul><p class="vz-src">점검은 칸으로 본 어림이에요.</p><p class="vz-km">하이라이트에서 볼 것: ' + watchS(L, DRAW.ph) + '</p>'
      + '<h5 class="vz-h5">시험해 볼 안</h5><div class="vz-ops">' + oa + ob + '</div><p class="vz-no">야고비는 FM을 건드리지 않아요. 고른 안은 FM 전술 화면에서 직접 바꿔 주세요. 적어 둔 장면은 <b>바꾼 뒤</b> 탭에서 경기마다 확인해요.</p></div></div>';
  }

  // 적어 둔 장면 (careerKey 'vizs', ≤ 3 scenes): graded on FM's own records only — how much of the gap to the drawn end slot was closed
  function scLoad(d) { var S = null; try { S = Y.loadJson(key(d, 'vizs'), null); } catch (e) { } return S && S.sc ? S : { v: 1, sc: [] }; }
  function scSave(d, S) { try { Y.saveJson(key(d, 'vizs'), S); } catch (e) { } }
  function colY(B, c) { var v = B.filter(function (b) { return b.c === c; }).map(function (b) { return b.y; }); return v.length ? v.reduce(function (t, x) { return t + x; }, 0) / v.length : 0.5 + c * 0.2; }
  function fitT(B, P, ex) {   // the same per-axis stretch as fitB, as a function of a board point; ex = the drawn man, left out so his own move does not pull the stretch (Fable B14)
    var at = byNm(P), pr = B.filter(function (b) { return at[cn(b.nm)] && cn(b.nm) !== ex; }); if (pr.length < 6) return null;
    var bx = sd(pr.map(function (b) { return b.x; })), by = sd(pr.map(function (b) { return b.y; })), rx = sd(pr.map(function (b) { return at[cn(b.nm)].x; })), ry = sd(pr.map(function (b) { return at[cn(b.nm)].y; }));
    return function (x, y) { return { x: bx.s ? (x - bx.m) / bx.s * rx.s + rx.m : x, y: by.s ? (y - by.m) / by.s * ry.s + ry.m : y }; };
  }
  function lineDist(d, r, x, ph) {   // metres between where the man stood and the drawn end slot, on this match's own stretch
    var B = board(d, mrOf(d, r.id)); if (!B) return null; var P = outfield(r, players(r, ph).st), T = fitT(B, P, x.k); if (!T) return null;
    var q = byNm(P)[x.k]; if (!q) return null; var g = T(DEPS[x.t[0]], colY(B, x.t[1])); return Math.hypot((q.x - g.x) * (+r.len || 105), (q.y - g.y) * (+r.wid || 68));
  }
  function linkBand(r, a, b) { var at = {}; players(r, 'all').st.forEach(function (q) { at[kOf(q)] = q.no; }); var A = at[a], Bn = at[b]; if (A == null || Bn == null) return null; var o = null; pairs(r).forEach(function (p) { if ((p.a === A && p.b === Bn) || (p.a === Bn && p.b === A)) o = p; }); return o ? band(o.n, isR(r)) : -1; }
  function medianOf(v) { if (!v.length) return null; var s = v.slice().sort(function (a, b) { return a - b; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function saveScene(d, L0, v) {
    var SB = sameBoard(d, L0), B = SB.B; if (!B || !DRAW.L.length) return;
    var L = DRAW.L.map(function (x) { return { k: x.k, nm: x.nm, ty: x.ty, f: x.f, t: x.t, to: x.to || '' }; }), base = {};
    var prev = fmRecs(d, 12).filter(function (r) { var Bb = board(d, mrOf(d, r.id)), M = slotMap(Bb); return Bb && L.every(function (x) { return x.ty === 'pass' || M[x.k] === x.f[0] + ',' + x.f[1]; }); }).slice(0, 5);
    L.forEach(function (x, i) { if (x.ty === 'pass') { var bb = prev.map(function (r) { return linkBand(r, x.k, x.to); }).filter(function (v) { return v != null; }); base[i] = bb.length ? medianOf(bb) : null; }
      else { var dd = prev.map(function (r) { return lineDist(d, r, x, DRAW.ph); }).filter(function (v) { return v != null; }); base[i] = dd.length ? +medianOf(dd).toFixed(1) : null; } });
    var S = scLoad(d), A = optA(B, L), id = String(Date.now());
    S.sc = S.sc.filter(function (s) { return s; }).slice(-2); S.sc.push({ id: id, at: String(SB.date || ''), ph: DRAW.ph, L: L, A: A.M, B: optB(L, DRAW.ph), base: base, nb: prev.length, cur: v, ans: {}, eng: engV() });
    scSave(d, S); DRAW.L = []; DRAW.sel = null;
  }
  // which option a match belongs to: A when FM's board shows A's slots; with the slots unchanged it can be B or nothing → asked once
  function scMatches(d, s) {
    return fmRecs(d, 40).filter(function (r) { return String(r.date) > s.at && outfield(r, players(r, 'att').st).length >= 10; }).map(function (r) {
      var Bb = board(d, mrOf(d, r.id)), M = slotMap(Bb); if (!Bb) return null;
      var mv = s.L.filter(function (x) { return x.ty !== 'pass'; }), inA = Object.keys(s.A).length && Object.keys(s.A).every(function (k) { return M[k] === s.A[k][0] + ',' + s.A[k][1]; });
      var still = s.L.every(function (x) { return M[x.k] === x.f[0] + ',' + x.f[1] || (x.ty === 'pass' && M[x.k]); });
      var v = inA ? 'A' : still ? (Object.keys(s.B || {}).length ? (s.ans[r.id] || '?') : null) : 'x';   /* no B option → nothing to ask; 'x' = slots neither A nor the start: counted, not graded */ if (v === 'x') return { r: r, v: 'x' }; if (!v || v === '-') return null;
      var fs = [], pb = [], hasMv = mv.length > 0;
      s.L.forEach(function (x, i) { if (x.ty === 'pass') { if (hasMv) return;   /* a scene with moves is graded on the moves only (said on the card, Fable B5) */ var b0 = s.base[i], b1 = linkBand(r, x.k, x.to); if (b0 != null && b1 != null) pb.push(b1 >= b0 + 1 ? 1 : 0); return; }
        var d0 = s.base[i], d1 = lineDist(d, r, x, s.ph); if (d0 == null || d0 < 4 || d1 == null) return; fs.push((d0 - d1) / d0); });
      var mr = mrOf(d, r.id); return { r: r, v: v, f: fs.length ? fs.reduce(function (t, x) { return t + x; }, 0) / fs.length : null, p: pb.length ? pb.reduce(function (t, x) { return t + x; }, 0) / pb.length : null, home: mr && mr.mineHome != null ? !!mr.mineHome : null };
    }).filter(Boolean);
  }
  function dots(n) { return '<span class="vz-dots" title="그린 장면에 다가간 정도">' + [1, 2, 3].map(function (i) { return '<i' + (i <= n ? ' class="on"' : '') + '></i>'; }).join('') + '</span>'; }
  // what to look for in FM's highlights for each drawn line (eyes only: yagobi cannot see the moment itself)
  function ro(w) { var c = String(w || '').slice(-1).charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) return /([mn]|ng|[0368])$/i.test(String(w || '')) ? '으로' : '로'; var j = c % 28; return j === 0 || j === 8 ? '로' : '으로'; }
  function watchS(L, ph) { return L.map(function (x) { var a = '<b>' + esc(ln(x.nm)) + '</b> 선수가 ', to = slotKo(x.t[0], x.t[1]);
    if (ph === 'def') return a + '공을 잃은 뒤 ' + esc(to) + ro(to) + ' 자리를 옮기는지';   // Fable C2: out of possession nobody runs onto a pass or carries
    return x.ty === 'run' ? a + '패스가 나오기 전에 이미 뛰기 시작하는지' : x.ty === 'carry' ? a + '공을 받은 뒤 ' + esc(to) + ro(to) + ' 몰고 가는지' : a + '공을 잡았을 때 <b>' + esc(ln(x.to)) + '</b> 선수가 받을 수 있게 떨어져 있는지'; }).join(' · '); }
  function dotsL(n, pass) { return (pass ? ['', '굵어진 경기 적음', '절반 이상 굵어짐', '거의 매번 굵어짐'] : ['', '조금 다가감', '절반쯤 다가감', '거의 다 다가감'])[n] || ''; }
  function scBody(d) {
    var S = scLoad(d); if (!S.sc.length) return '';
    return '<div class="vz-scs"><h5 class="vz-h5">✏️ 적어 둔 장면</h5>' + S.sc.slice().reverse().map(function (s) {
      var X = scMatches(d, s), mvL = s.L.filter(function (x) { return x.ty !== 'pass'; }), pass = !mvL.length, hasA = Object.keys(s.A || {}).length > 0, hasB = Object.keys(s.B || {}).length > 0;
      var ask = hasB ? X.filter(function (x) { return x.v === '?'; }).slice(0, 1) : [], G = { A: X.filter(function (x) { return x.v === 'A'; }), B: X.filter(function (x) { return x.v === 'B'; }) };   // fmRecs is newest first, so G[v][0] is the latest match
      var what = s.L.map(function (x) { return esc(ln(x.nm)) + ' ' + TYKO[x.ty] + (x.ty === 'pass' ? ' → ' + esc(ln(x.to)) : ' → ' + esc(slotKo(x.t[0], x.t[1]))); }).join(' · ');
      var noBase = s.L.every(function (x, i) { return s.base[i] == null || (x.ty !== 'pass' && s.base[i] < 4) || (!pass && x.ty === 'pass'); }), few = (s.nb || 0) < 3;
      var nameOf = function (k) { var o = k; s.L.forEach(function (x) { if (x.k === k) o = x.nm; }); return esc(ln(o)); };
      var aTx = hasA ? Object.keys(s.A).map(function (k) { var x = null; s.L.forEach(function (y) { if (y.k === k) x = y; }); return '<b>' + nameOf(k) + '</b> ' + (x ? esc(slotKo(x.f[0], x.f[1])) + ' → ' : '') + esc(slotKo(s.A[k][0], s.A[k][1])); }).join('<br>') : '이 안은 없어요';
      var bTx = hasB ? Object.keys(s.B).map(function (k) { return '<b>' + nameOf(k) + '</b> 역할: ' + esc(roleKo(s.B[k])) + ' 계열'; }).join('<br>') : '이 안은 없어요';
      // Fable B5: moves → median share of the gap closed; pass lines → share of matches where the link got one step thicker
      var col = function (v, has) { var g = G[v], fs = g.map(function (x) { return pass ? x.p : x.f; }).filter(function (x) { return x != null; }), m = pass ? (fs.length ? fs.reduce(function (t, x) { return t + x; }, 0) / fs.length : null) : medianOf(fs), h = g.filter(function (x) { return x.home === true; }).length, a = g.filter(function (x) { return x.home === false; }).length;
        var n = m == null ? 0 : pass ? (m >= 0.8 ? 3 : m >= 0.5 ? 2 : 1) : (m <= 0 ? 0 : m >= 2 / 3 ? 3 : m >= 1 / 3 ? 2 : 1);   // Fable C1: moved away = no dot
        return { n: fs.length, m: m, fs: fs, h: h, a: a, html: '<td>' + (!has ? '<small>이 안은 없어요</small>' : fs.length < 3 ? '<small>' + (3 - fs.length) + '경기 더 필요해요</small>' : dots(n) + '<b class="vz-dl2">' + (!pass && m != null && m <= 0 ? (m < 0 ? '오히려 멀어짐' : '다가가지 않음') : dotsL(n, pass)) + (few ? ' · 어림' : '') + '</b><small>' + fs.length + '경기 · 홈 ' + h + ' · 원정 ' + a + '</small>') + '</td>' }; };
      var cA = col('A', hasA), cB = col('B', hasB), say = '';
      if (noBase) say = '<p class="vz-src">적을 때 이미 그린 자리 근처였거나(4 m 안), 비교할 이전 경기가 없어서 채점하지 않아요.</p>';
      else if (few && (cA.n >= 3 || cB.n >= 3)) say = '<p class="vz-src">적기 전 비교한 경기가 ' + (s.nb || 0) + '경기뿐이라 어림으로만 보여 드리고, 어느 안이 나은지는 말하지 않아요.</p>';
      else if (cA.n >= 5 && cB.n >= 5) { var hiA = cA.m >= cB.m, w = hiA ? cA : cB, o = hiA ? cB : cA, beat = pass ? 5 : w.fs.slice(0, 5).filter(function (x) { return x > o.m; }).length;   // the 5 latest (Fable B3)
        var tl = (cA.h === 0 || cA.a === 0) || (cB.h === 0 || cB.a === 0);
        say = Math.abs(cA.m - cB.m) >= 1 / 3 && beat >= 4 ? '<p class="vz-say"><b>' + (hiA ? 'A' : 'B') + '가 그린 장면에 더 가깝게 나왔어요.</b>' + (tl ? ' 다만 한 안이 홈이나 원정에만 쏠려 있어서 어림이에요.' : '') + '</p>' : '<p class="vz-say">두 안이 <b>비슷해요</b>.</p>'; }
      else if (hasA && hasB && (cA.n >= 3 || cB.n >= 3)) say = '<p class="vz-src">아직 말하기 일러요. 안마다 5경기 이상 쌓이면 비교해요.</p>';
      var tilt = (cA.n >= 3 && (cA.h === 0 || cA.a === 0)) || (cB.n >= 3 && (cB.h === 0 || cB.a === 0)) ? ' · 한 안이 홈이나 원정에만 쏠려 있어요' : '';
      var q = ask.length ? '<p class="vz-ask">' + esc(md(ask[0].r.date)) + ' 경기는 칸이 그대로였어요. 역할을 바꾼 <b>B</b>였나요? <button type="button" data-vzsa="' + esc(s.id) + '" data-vzsm="' + esc(ask[0].r.id) + '" data-vzsv="B">B였어요</button><button type="button" data-vzsa="' + esc(s.id) + '" data-vzsm="' + esc(ask[0].r.id) + '" data-vzsv="-">아니에요</button></p>' : '';
      var nx = X.filter(function (x) { return x.v === 'x'; }).length, eng = s.eng && s.eng !== engV() ? ' · 적을 때 엔진 설정(' + esc(ENGKO[s.eng] || s.eng) + ')과 지금 설정이 달라요' : '';
      var mixed = !pass && s.L.some(function (x) { return x.ty === 'pass'; }) ? ' · 이동 선과 같이 그린 패스 선은 채점에서 빼요 (이동만 재요)' : '';
      return '<div class="vz-sc"><h5>' + esc(md(s.at)) + ' 경기까지 보고 적음 · ' + (s.ph === 'def' ? '공 없을 때' : '공 가졌을 때') + (s.cur === 'A' || s.cur === 'B' ? ' · 먼저 해 볼 안 ' + s.cur : '') + ' <button type="button" class="vz-lk" data-vzsdel="' + esc(s.id) + '">지우기</button></h5><p class="vz-src">' + what + '</p>'
        + '<table class="vz-gt vz-abt"><thead><tr><th></th><th>A 칸 옮기기</th><th>B 역할만</th></tr></thead><tbody><tr><td>안</td><td>' + aTx + '</td><td>' + bTx + '</td></tr><tr><td>' + (pass ? '패스 연결' : '그린 장면에 다가감') + '</td>' + cA.html + cB.html + '</tr></tbody></table>' + say + q + '<p class="vz-km">하이라이트에서 볼 것: ' + watchS(s.L, s.ph) + '</p>'
        + '<p class="vz-src">FM 기록의 평균 자리' + (pass ? '와 패스 연결 굵기' : '') + '로만 재요 (점수 · 실점은 안 넣어요) · 시기가 달라 상대 · 컨디션 차이가 섞일 수 있어요 · 팀 지침은 아직 못 읽어서, 그 사이 지침을 바꿨다면 비교가 섞여요' + tilt + mixed + (nx ? ' · 그린 선수가 빠졌거나 칸이 달랐던 경기 ' + nx + '개는 뺐어요' : '') + eng + '</p></div>';
    }).join('') + '</div>';
  }

  // 🔬 엔진 노트: what a community analysis says about FM27's engine, each with where it comes from and (where yagobi can measure it) how my matches look
  var NOTE_SRC = { calc: '🔬 계산해 본 글', talk: '💬 경험담 · 판단', rank: '📊 순위표' };
  var NOTES = [
    ['cells', '엔진은 포메이션 이름 대신 줄 · 칸 · 역할을 받는다는 분석', '선수마다 5줄 × 5칸 중 어느 칸인지와 역할만 받고, "4-3-3" 같은 이름은 안 본다고 해요.', 'calc', null, '모양'],
    ['ti', '실제 자리는 팀 지침이 크게 정한다는 판단', '앞뒤는 수비 라인 · 압박 기준선, 좌우는 공격 폭, 앞으로 나가는 힘은 멘탈리티라고 해요.', 'talk', null, '모양'],
    ['ss', '가운데 쪽 공미 칸 · SS는 경기에서 바깥으로 빠져 선다는 경험', '공미 칸 안쪽에 둔 선수가 안쪽 윙어처럼 측면 쪽에 서는 일이 많다고 해요.', 'talk', 'ss', '모양'],
    ['dmcm', '수미 줄과 미드 줄은 한 끗 차이라는 경험', '수미가 한 명이어도 미드 줄 · 공미가 바로 위에서 받아 줘서 버틴다고 해요.', 'talk', 'dmcm', '모양'],
    ['ipoop', '공 가졌을 때와 없을 때 자리가 따로 움직인다는 경험', '어떤 칸은 공격 때 높이 서다가 공을 잃으면 수미 줄까지 내려온다고 해요.', 'talk', 'ipoop', '모양'],
    ['tri', '수미 한 명 · 3백이면 약팀도 삼각형이 이어진다는 경험', '패스가 끊기지 않으려면 한 길이 막혀도 삼각형이 계속 생기게 놓으라고 해요.', 'talk', 'tri', '모양'],
    ['fb', '4백 양쪽 윙백이 다 올라가면 빌드업에서 잘 끊긴다는 경험', '센터백이 약하면 한쪽 풀백만 안으로 좁혀 숫자를 맞췄다고 해요.', 'talk', null, '모양'],
    ['width', '공격형 멘탈리티에선 폭 「넓게」와 「보통」이 같은 값이라는 분석', '차이가 없는 설정이라고 해요. 더 넓게 서게 하려면 칸을 바깥으로 옮겨 보는 게 시험해 볼 만해요.', 'calc', null, '같은 값'],
    ['short', '「짧게」를 고르면 템포 값이 같이 내려간다는 분석', '템포 값이 패스 길이에 묶여서, 공격형 + 짧게면 16이 11이 된다고 해요.', 'calc', null, '딸려 오는 것'],
    ['bp', '「압박 돌파」가 뒤쪽 다섯 명의 패스를 덜 곧게 만든다는 분석', '뒤에서 앞으로 찌르는 첫 패스가 줄 수 있다고 해요. 그 장면을 원하면 「보통」으로 한 경기 시험해 볼 만해요.', 'calc', null, '딸려 오는 것'],
    ['reg', '「재정비」를 켜면 잠시 압박이 꺼진다는 분석', '공격형 기준으로 약 12초 동안 압박 상태가 켜지지 않는다고 해요.', 'calc', null, '딸려 오는 것'],
    ['def5', '상위 순위표 전술은 공 없을 때 거의 5-2-3이라는 통계', '공격 모양은 제각각인데 수비 모양은 하나로 모였다고 해요. 왜 그런지는 아직 모른다고 해요.', 'rank', null, '모양']
  ];
  var STOCK = { width: 1, 'short': 1, bp: 1, reg: 1, def5: 1 };
  var MEAS = { ss: '공미 안쪽 칸 선수가 칸보다 바깥쪽으로 4 m 넘게 선 경기 (야고비 어림 기준)', dmcm: '공 가졌을 때 수미 줄과 미드 줄 평균 앞뒤 거리가 6 m 안인 경기 (야고비 어림 기준)', ipoop: '공을 잃을 때 팀과 따로 8 m 넘게 움직인 선수가 있는 경기 (야고비 어림 기준)', tri: '수미가 한 명인 경기에서 삼각형이 3개 이상 생긴 경기 · 3백은 아직 안 재요 (야고비 어림 기준)' };
  // the four yagobi can measure from FM's records (Fable 3-6): each match says yes / no / can't tell
  function noteMeasure(d, id) {
    var yes = 0, no = 0;
    fmRecs(d, 30).forEach(function (r) { var B = board(d, mrOf(d, r.id)); if (!B) return; var v = null;
      if (id === 'ss') { var G = gap(d, r, mrOf(d, r.id), 'att'); if (!G) return; var am = G.rows.filter(function (x) { return x.b.l === 4 && Math.abs(x.b.c) <= 1; }); if (!am.length) return;
        v = am.some(function (x) { var sg = x.b.c ? (x.b.c > 0 ? 1 : -1) : (x.dy >= 0 ? 1 : -1); return x.dy * sg >= 4; }); }
      else if (id === 'dmcm') { var A = byNm(outfield(r, players(r, 'att').st)), dm = B.filter(function (b) { return b.l === 2 && Math.abs(b.c) <= 1 && A[cn(b.nm)]; }), cm = B.filter(function (b) { return b.l === 3 && Math.abs(b.c) <= 1 && A[cn(b.nm)]; }); if (!dm.length || !cm.length) return;
        var av = function (S) { return S.reduce(function (t, b) { return t + A[cn(b.nm)].x; }, 0) / S.length; }; v = Math.abs(av(cm) - av(dm)) * (+r.len || 105) < 6; }
      else if (id === 'ipoop') { var S2 = swing(r); if (!S2) return; v = S2.top.some(function (t) { return Math.abs(t.x) >= 8; }); }
      else if (id === 'tri') { if (!r.links || !r.links.length) return; var one = B.filter(function (b) { return b.l === 2 && Math.abs(b.c) <= 1; }).length === 1; if (!one) return; v = tris(r, players(r, 'all').st).n >= 3; }
      if (v === true) yes++; else if (v === false) no++; });
    return { yes: yes, no: no };
  }
  function engBody(d) {
    var ev = engV(), sel = '<label class="vz-eng">내 FM 엔진 <select data-vzeng="1"><option value="stock"' + (ev === 'stock' ? ' selected' : '') + '>순정 27.1.1</option><option value="patch"' + (ev === 'patch' ? ' selected' : '') + '>매치엔진 패치 사용</option></select><small>야고비가 읽을 수 없어서 직접 골라요</small></label>';
    var card = function (n) { var me = '야고비 자료로는 확인 못 해요';
      if (n[4]) { var m = noteMeasure(d, n[4]), t = m.yes + m.no; me = t < 5 ? '내 경기: 아직 못 봄' + (t ? ' (' + t + '경기)' : '') : m.yes >= t * 0.6 ? '내 경기와 맞는 편 · ' + m.yes + '/' + t + '경기' : m.no >= t * 0.6 ? '내 경기와 다른 편 · ' + m.no + '/' + t + '경기' : '내 경기에선 반반 · ' + t + '경기'; }
      var st = STOCK[n[0]], stale = st && ev === 'patch', eg = st ? (stale ? '순정 기준 · 패치 엔진에선 다시 확인 필요' : '순정 27.1.1 기준') : '엔진 구분 모름';   /* only the claims the knowledge file tags 순정 (Fable B8) */
      return '<div class="vz-kc"><h6>' + esc(n[1]) + '</h6><p>' + esc(n[2]) + '</p>' + (n[4] && MEAS[n[4]] ? '<p class="vz-km">잰 것: ' + MEAS[n[4]] + '</p>' : '') + '<p class="vz-kt"><span class="vz-ch">' + NOTE_SRC[n[3]] + '</span><span class="vz-ch e">' + eg + '</span><span class="vz-ch m">' + me + '</span>' + (n[5] !== '모양' ? '<span class="vz-ch">' + esc(n[5]) + '</span>' : '') + '</p></div>'; };
    var A = NOTES.filter(function (n) { return n[5] === '모양'; }), Bn = NOTES.filter(function (n) { return n[5] !== '모양'; });
    return '<p class="vz-say">커뮤니티의 엔진 분석 글(FM코리아)에서 배운 것을 카드로 모았어요. <b>개발사가 확인한 내용이 아니에요.</b> 야고비가 FM 기록으로 잴 수 있는 4장은 내 경기로 채점해요 (5경기부터).</p>' + sel
      + '<h5 class="vz-h5">자리 · 모양</h5><div class="vz-kg">' + A.map(card).join('') + '</div>'
      + '<h5 class="vz-h5">헷갈리기 쉬운 설정 <small>(이런 조합이라면 · 팀 지침은 아직 못 읽어서 채점은 안 해요)</small></h5><div class="vz-kg">' + Bn.map(card).join('') + '</div>'
      + '<p class="vz-src">FM 버전이 바뀌면 (27.2 등) 모든 카드를 다시 확인해야 해요 · 능력치 · 승점 같은 숫자는 이 카드에 넣지 않았어요</p>';
  }

  // ── events + style ────────────────────────────────────────────────────────────────────────────────
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest) return;
    if ((b = t.closest('[data-vzsgp]'))) { var dg = Y.data && Y.data(), cg = b.closest('.vz-sg'); if (dg && cg) { SGP.n = b.getAttribute('data-vzsgp'); var w0 = document.createElement('div'); w0.innerHTML = season(dg); if (w0.firstChild) { cg.replaceWith(w0.firstChild); var f0 = document.querySelector('[data-vzsgp="' + (window.CSS && CSS.escape ? CSS.escape(SGP.n) : '') + '"]'); if (f0) f0.focus(); } } return; }   // ㉝
    if ((b = t.closest('[data-vzpass]'))) {
      const card=b.closest('.vz-card'), data=Y.data?.(), record=card && data && rec(data,card.dataset.vzid);
      if (!record || card.dataset.vzon!=='pass') return;
      const bodyEl=card.querySelector('.vz-body');
      bodyEl.innerHTML=passBody(data,record,b.dataset.vzpass,mrOf(data,record.id)||card._vzmr||null);
      bodyEl.querySelector('[data-vzpass][aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }
    if ((b = t.closest('[data-vzteam]'))) {
      const card=b.closest('.vz-card'), data=Y.data?.(), record=card && data && rec(data,card.dataset.vzid);
      if (!record) return;
      const team=b.dataset.vzteam==='op'?'op':'us', bodyEl=card.querySelector('.vz-body');
      bodyEl.innerHTML=shotBody(record,mrOf(data,record.id),team);
      bodyEl.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }
    if ((b = t.closest('[data-vzph]'))) {
      var c = b.closest('.vz-card'), d = Y.data && Y.data(), ph = b.getAttribute('data-vzph'); if (!c || !d) return;
      var id = c.getAttribute('data-vzid'), mr = null;
      try { var M = Y.mcStore ? Y.mcStore(d) : null; ((M && M.list) || []).forEach(function (x) { if (x.id === id) mr = x; }); } catch (e2) { }
      if (!mr && c._vzmr && c._vzmr.id === id) mr = c._vzmr;   // map-ft-v1: a just-finished match is not filed yet
      var r = recOr(d, mr || { id: id }); if (!r) return;
      c.setAttribute('data-vzon', ph);
      c.querySelector('.vz-body').innerHTML = ph === 'plan' ? '' : body(d, r, ph, mr || { id: id });
      c.querySelectorAll('[data-vzph]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
      try { localStorage.setItem('yagobi.viz.ph', ph); } catch (e3) { }
    }
    // bridge-v1: the lab fold's tabs, the wanted-shape chips and the save button redraw the fold in place
    var lf = t.closest('.vz-lab'); if (!lf) return;
    var d2 = Y.data && Y.data(); if (!d2) return;
    var FA = ['data-vzdp', 'data-vzdc', 'data-vzlt', 'data-vzdk', 'data-vzdph', 'data-vzdx', 'data-vzwm', 'data-vzds', 'data-vzsa', 'data-vzsdel', 'data-vzwant'];
    var redraw = function (tb) { var ae = document.activeElement, fa = null; if (ae && lf.contains(ae)) FA.forEach(function (a) { if (!fa && ae.hasAttribute && ae.hasAttribute(a)) fa = [a, ae.getAttribute(a)]; });
      var h = lab(d2, lf.getAttribute('data-vzform') || '', lf.getAttribute('data-vzst') || '', tb, lf.getAttribute('data-vzstn') || ''), w = document.createElement('div'); w.innerHTML = h; var nf = w.firstElementChild; if (nf) { lf.replaceWith(nf);   /* keep keyboard focus on the same control after the fold is redrawn (Fable B11) */
        if (fa) { var tg = null; try { var sel = '[' + fa[0] + '="' + window.CSS.escape(fa[1]) + '"]' + (fa[0] === 'data-vzsa' && ae.getAttribute('data-vzsv') ? '[data-vzsv="' + window.CSS.escape(ae.getAttribute('data-vzsv')) + '"]' : ''); tg = nf.querySelector(sel) || (fa[0] === 'data-vzsa' || fa[0] === 'data-vzsdel' ? null : nf.querySelector('[' + fa[0] + ']'));   /* Fable C3: never land on another scene's 지우기 / next question */ } catch (e0) { } if (tg && tg.focus) try { tg.focus({ preventScroll: true }); } catch (e1) { } } } };
    if ((b = t.closest('[data-vzlt]'))) { var lt = b.getAttribute('data-vzlt'); try { localStorage.setItem('yagobi.viz.lt', lt); } catch (e4) { } redraw(lt); }
    else if ((b = t.closest('[data-vzwant]'))) { try { localStorage.setItem('yagobi.viz.want', b.getAttribute('data-vzwant')); } catch (e5) { } redraw('want'); }
    else if ((b = t.closest('[data-vzwdel]'))) { try { localStorage.removeItem(Y.careerKey(d2, 'vizt')); } catch (e6) { } redraw('want'); }
    else if ((b = t.closest('[data-vzwm]'))) { try { localStorage.setItem('yagobi.viz.wm', b.getAttribute('data-vzwm')); } catch (e7) { } redraw('want'); }
    else if ((b = t.closest('[data-vzdph],[data-vzdk]'))) { if (b.hasAttribute('data-vzdph')) { DRAW.ph = b.getAttribute('data-vzdph'); if (DRAW.ph === 'def') { DRAW.L = DRAW.L.filter(function (x) { return x.ty !== 'pass'; }); if (DRAW.ty === 'pass') DRAW.ty = 'run'; DRAW.sel = null; } } else { DRAW.ty = b.getAttribute('data-vzdk'); DRAW.sel = null; } try { localStorage.setItem('yagobi.viz.dk', JSON.stringify({ ty: DRAW.ty, ph: DRAW.ph })); } catch (e8) { } redraw('want'); }
    else if ((b = t.closest('[data-vzdx]'))) { if (b.getAttribute('data-vzdx') === 'undo') DRAW.L.pop(); else DRAW.L = []; DRAW.sel = null; redraw('want'); }
    else if ((b = t.closest('[data-vzdp]'))) { var pk = b.getAttribute('data-vzdp'), L1 = labSet(d2, lf.getAttribute('data-vzform') || ''), B1 = L1.length ? sameBoard(d2, L1).B : null;
      if (DRAW.sel && DRAW.ty === 'pass' && pk !== DRAW.sel && B1) { var fb = null; B1.forEach(function (x) { if (cn(x.nm) === DRAW.sel) fb = x; });
        if (fb && DRAW.L.length < 3) { DRAW.L = DRAW.L.filter(function (x) { return x.k !== DRAW.sel; }); DRAW.L.push({ k: DRAW.sel, nm: fb.nm, ty: 'pass', f: [fb.l, fb.c], t: [fb.l, fb.c], to: pk }); } DRAW.sel = null; }
      else if (DRAW.sel && pk !== DRAW.sel && B1) {   // a carry/run onto a team-mate's slot: the line ends in that slot (the check then says they overlap)
        var f0 = null, t0 = null; B1.forEach(function (x) { if (cn(x.nm) === DRAW.sel) f0 = x; if (cn(x.nm) === pk) t0 = x; });
        if (f0 && t0 && (DRAW.L.some(function (x) { return x.k === DRAW.sel; }) || DRAW.L.length < 3)) { DRAW.L = DRAW.L.filter(function (x) { return x.k !== DRAW.sel; }); DRAW.L.push({ k: DRAW.sel, nm: f0.nm, ty: DRAW.ty, f: [f0.l, f0.c], t: [t0.l, t0.c] }); }
        DRAW.sel = null; }
      else DRAW.sel = DRAW.sel === pk ? null : pk;
      redraw('want'); }
    else if ((b = t.closest('[data-vzdc]'))) { if (!DRAW.sel || DRAW.ty === 'pass') return; var L2 = labSet(d2, lf.getAttribute('data-vzform') || ''), B2 = L2.length ? sameBoard(d2, L2).B : null, fb2 = null; if (!B2) return;
      B2.forEach(function (x) { if (cn(x.nm) === DRAW.sel) fb2 = x; }); var to = b.getAttribute('data-vzdc').split(',').map(Number);
      if (fb2 && !(to[0] === fb2.l && to[1] === fb2.c)) { var had = DRAW.L.some(function (x) { return x.k === DRAW.sel; }); if (had || DRAW.L.length < 3) { DRAW.L = DRAW.L.filter(function (x) { return x.k !== DRAW.sel; }); DRAW.L.push({ k: DRAW.sel, nm: fb2.nm, ty: DRAW.ty, f: [fb2.l, fb2.c], t: to }); } }
      DRAW.sel = null; redraw('want'); }
    else if ((b = t.closest('[data-vzds]'))) { var L3 = labSet(d2, lf.getAttribute('data-vzform') || ''); if (L3.length) saveScene(d2, L3, b.getAttribute('data-vzds')); try { localStorage.setItem('yagobi.viz.lt', 'note'); } catch (e9) { } redraw('note'); }
    else if ((b = t.closest('[data-vzsa]'))) { var a3 = [b.getAttribute('data-vzsa'), b.getAttribute('data-vzsm'), b.getAttribute('data-vzsv')], S3 = scLoad(d2); S3.sc.forEach(function (s) { if (s.id === a3[0] && a3[1] && (a3[2] === 'B' || a3[2] === '-')) { s.ans[a3[1]] = a3[2]; var ok = {}; fmRecs(d2, 40).forEach(function (r) { ok[r.id] = 1; }); Object.keys(s.ans).forEach(function (k) { if (!ok[k]) delete s.ans[k]; }); } });   /* match ids are date|home|away: never split on | (Fable B1) */ scSave(d2, S3); redraw('note'); }
    else if ((b = t.closest('[data-vzsdel]'))) { var S4 = scLoad(d2), id4 = b.getAttribute('data-vzsdel'); S4.sc = S4.sc.filter(function (s) { return s.id !== id4; }); scSave(d2, S4); redraw('note'); }
    else if ((b = t.closest('[data-vzwsave]'))) { var L0 = labSet(d2, lf.getAttribute('data-vzform') || ''); if (L0.length) saveWant(d2, L0, b.getAttribute('data-vzwsave')); redraw('want'); }
  });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.key !== ' ') return; var t = e.target; if (!t || !t.closest || !t.closest('.vz-draw')) return; if (t.matches('[data-vzdp],[data-vzdc]')) { e.preventDefault(); t.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  document.addEventListener('change', function (e) { var t = e.target; if (!t || !t.matches || !t.matches('[data-vz2]')) return; var c = t.closest('.vz-card'), d = Y.data && Y.data(); if (!c || !d) return; var r = rec(d, c.getAttribute('data-vzid')); if (!r) return;
    TWO[t.getAttribute('data-vz2')] = t.value; var w = t.getAttribute('data-vz2'); c.querySelector('.vz-body').innerHTML = twoBody(d, r); var f = c.querySelector('[data-vz2="' + w + '"]'); if (f) f.focus(); });   // ㉒ 두 선수
  document.addEventListener('change', function (e) { var t = e.target; if (!t || !t.matches || !t.matches('[data-vzeng]')) return; try { localStorage.setItem('yagobi.viz.eng', t.value); } catch (e2) { } var lf = t.closest('.vz-lab'), d = Y.data && Y.data(); if (!lf || !d) return; var w = document.createElement('div'); w.innerHTML = lab(d, lf.getAttribute('data-vzform') || '', lf.getAttribute('data-vzst') || '', 'eng', lf.getAttribute('data-vzstn') || ''); if (w.firstElementChild) lf.replaceWith(w.firstElementChild); });
  var CSS = '.vz-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}.vz-hd h4{margin:0;font-size:13.5px}.vz-hd h4 small{font-weight:600;color:var(--faint);font-size:11.5px;margin-left:6px}'
    + '.vz-seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.vz-seg button{font-size:12.5px;font-weight:750;padding:4px 11px;border:0;background:transparent;color:var(--muted);cursor:pointer}.vz-seg button.on{background:var(--acc);color:var(--on-acc,var(--uin8, #1a1407))}'
    + '.vz-card:not([data-vzon="plan"]) .vz-plan,.vz-card[data-vzon="plan"] .vz-body,.vz-card[data-vzon="pass"] .vz-dirw{display:none}.vz-plan .mtc-pitchc>h4{display:none}.vz-plan{max-width:560px}'
    + '.vz-card{container-type:inline-size}.vz-row{display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:14px;align-items:start}@container (max-width:540px){.vz-row{grid-template-columns:1fr}}'
    + '.vz-card[data-vzon="shot"] .vz-dirw{display:none}.vz-card .vz-seg{flex-wrap:wrap;max-width:100%}.vz-card.vz-has-shots .vz-hd{display:grid;gap:12px;justify-content:stretch;margin:0 0 15px}.vz-card.vz-has-shots h4{font-size:16px;color:var(--ink)}'
    + '.vz-has-shots .vz-seg{gap:6px;border:0}.vz-has-shots .vz-seg button{padding:5px 13px;border-radius:24px;border:1px solid var(--line);font-weight:600;background:var(--soft)}.vz-has-shots .vz-seg button.on{border-color:transparent;background:var(--acc);color:var(--on-acc,#081915);font-weight:800}'
    + '.vz-has-shots [data-vzph="shot"]::after{content:"NEW";display:inline-block;margin-left:5px;padding:1px 4px;border-radius:3px;font:italic 800 10px/1.05 sans-serif;color:#171008;background:#e8a33d;vertical-align:1px}'
    + '.vz-sh{display:grid;grid-template-columns:minmax(0,1.33fr) minmax(350px,1fr);gap:18px;align-items:start;font-variant-numeric:tabular-nums;color:var(--ink);font-size:13px;line-height:1.5;word-break:keep-all;overflow-wrap:anywhere}.vz-sh>div{min-width:0}'
    + '.vz-sh-pitch{display:block;box-sizing:border-box;width:100%;height:auto;border:1px solid var(--line);border-radius:9px;background:linear-gradient(#296536,#204d2c);text-anchor:middle}.vz-sh-pitch text{font:850 13px YgLatin,Pretendard,"Malgun Gothic",sans-serif;fill:#091311}.vz-sh-pitch .vz-sh-min,.vz-sh-pitch .vz-sh-zone{fill:#fff;paint-order:stroke;stroke:#0c1711;stroke-width:3px;stroke-linejoin:round;font-size:12px}.vz-sh-pitch .vz-sh-zone{font-size:16px}'
    + '.vz-sh-switch{display:inline-flex;max-width:100%;gap:2px;padding:3px;border:1px solid var(--line);border-radius:9px;background:var(--soft);box-sizing:border-box}.vz-sh-switch button{font:inherit;font-weight:650;padding:4px 13px;border:0;border-radius:6px;background:none;color:var(--muted);cursor:pointer;overflow-wrap:anywhere}.vz-sh-switch button[aria-pressed="true"],.vz-sh-table td span{background:var(--vz-kit,#aa3423);color:#fff;font-weight:800}'
    + '.vz-sh .vz-sh-note{margin:12px 0 0;border-left:3px solid var(--acc);background:var(--soft);border-radius:6px;font-size:13px;line-height:1.65;padding:9px 12px;color:var(--ink)}.vz-sh>div:first-child .vz-sh-note{border-color:#e5534b}.vz-sh .vz-sh-help{margin:10px 0 0;color:var(--muted);font-size:12px;line-height:1.65}.vz-sh-help b{color:var(--ink)}'
    + '.vz-sh-chips{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}.vz-sh-chips div{background:var(--soft);padding:8px 10px;border-radius:8px}.vz-sh-chips small{display:block;font-size:11.5px;color:var(--muted)}.vz-sh-chips b{display:block;font-size:21px;line-height:1.18;color:var(--ink)}'
    + '.vz-sh-key{display:grid;grid-template-columns:auto auto auto;gap:5px 10px;color:var(--muted);font-size:12.5px}.vz-sh-key span{display:flex;align-items:center;gap:6px}.vz-sh-key i{width:12px;height:12px;border-radius:50%;flex:none}.vz-sh-key b{color:var(--ink);font-size:14px}'
    + '.vz-sh-table{border-collapse:collapse;table-layout:fixed;width:100%;margin-top:11px;font-size:13px;color:var(--ink)}.vz-sh-table th,.vz-sh-table td{text-align:right;width:13%;padding:4px;border-bottom:1px solid var(--line);white-space:normal;line-height:1.55}.vz-sh-table th{font-size:12px;font-weight:500;color:var(--muted)}.vz-sh-table tr:last-child td{border-bottom:0}.vz-sh-table :is(td,th):first-child{text-align:left;width:auto}.vz-sh-table td span{display:inline-grid;place-content:center;width:21px;height:21px;border-radius:50%;margin-right:7px;font-size:11px}'
    + '@container (max-width:800px){.vz-sh{grid-template-columns:1fr;gap:14px}}@container (max-width:365px){.vz-sh-key,.vz-sh-chips{grid-template-columns:repeat(2,minmax(0,1fr))}.vz-sh-table :is(td,th):not(:first-child){width:16%}.vz-sh-switch button{padding:5px 7px}}'
    + '@container (min-width:1250px){.vz-sh{gap:24px}.vz-sh,.vz-sh .vz-sh-note,.vz-sh-table,.vz-sh-key,.vz-sh-key b{font-size:15px}.vz-sh .vz-sh-note{padding:12px 15px}.vz-sh .vz-sh-help,.vz-sh-chips small,.vz-sh-table th{font-size:13px}.vz-sh-chips{margin:16px 0}.vz-sh-chips b{font-size:24px}.vz-sh-table td{padding:6px 4px}}'
    + '.vz-pm{display:grid;grid-template-columns:min(42%,440px) minmax(0,1fr);gap:clamp(14px,2cqw,24px);align-items:start;color:var(--ink);font-size:13px;line-height:1.5;font-variant-numeric:tabular-nums;word-break:keep-all;overflow-wrap:anywhere}'
    + '.vz-pm-field{min-width:0;text-align:center;color:var(--muted);font-size:12px}.vz-pm-field svg{display:block;width:100%;height:auto;max-width:440px;max-height:660px;margin:0 auto 5px;border-radius:8px;background:var(--vz-pass-pitch,#22262b)}'
    + '.vz-pm-field .vz-l{stroke:#e6ebf0;stroke-opacity:.72;stroke-width:1.2}.vz-pm-field text{fill:#fff;text-anchor:middle;font-family:YgLatin,Pretendard,"Malgun Gothic",sans-serif;font-weight:800}'
    + '.vz-pm .vz-sh-switch{margin-bottom:11px}.vz-pm .vz-say{margin:0;padding:8px 12px;border-radius:6px;font-size:inherit;line-height:1.6}.vz-pm-key{display:flex;flex-wrap:wrap;gap:6px 15px;margin:10px 0;color:var(--muted);font-size:12px}.vz-pm-key span{display:inline-flex;align-items:center;gap:6px}.vz-pm-key i{width:22px;border-radius:2px}'
    + '.vz-pm-table{table-layout:fixed;border-collapse:collapse;width:100%;font-size:inherit;color:var(--ink)}.vz-pm-table :is(th,td){box-sizing:border-box;padding:4px;text-align:right;white-space:normal;border-bottom:1px solid var(--line);line-height:1.4}.vz-pm-table th{color:var(--muted);font-size:11.5px;font-weight:550}.vz-pm-table :is(th,td):first-child{text-align:left}.vz-pm-table th{white-space:nowrap}.vz-pm-table th:nth-child(2){width:19%}.vz-pm-table th:nth-child(3){width:10%}.vz-pm-table th:nth-child(4){width:10%}.vz-pm-table.vz-pm-k th:nth-child(5){width:10%}.vz-pm-table th:last-child{width:21%}.vz-pm-table td div{overflow-wrap:normal}.vz-pm-table td:not(:first-child):not(:last-child){white-space:nowrap}'
    + '.vz-pm-field text.vz-pm-nm{font-size:10px;font-weight:650;fill:#d5dce5;paint-order:stroke;stroke:#22262b;stroke-width:3px;stroke-linejoin:round}.vz-pm-top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:10px 0 0}.vz-pm-top div{background:var(--soft);border-radius:7px;padding:6px 9px;min-width:0}.vz-pm-top b{display:block;font-size:.95em}.vz-pm-top small{color:var(--muted);font-size:.85em}.vz-pm-inv{white-space:nowrap}.vz-pm-inv>i{display:inline-block;width:42%;max-width:70px;height:5px;margin-left:6px;border-radius:3px;background:var(--line);vertical-align:2px;text-align:left}.vz-pm-inv>i>i{display:block;height:5px;border-radius:3px;background:#1fb39a}@container (max-width:900px){.vz-pm-inv>i{display:none}.vz-pm-table th:nth-child(2){width:12%}.vz-pm-table th:nth-child(3){width:13%}}@container (max-width:520px){.vz-pm-top{grid-template-columns:minmax(0,1fr)}}.vz-pm-table tr:last-child td{border:0}'
    + '.vz-pm-table td div{display:flex;gap:7px;align-items:center}.vz-pm-table td span{display:inline-grid;place-content:center;flex:none;width:21px;height:21px;box-sizing:border-box;border-radius:50%;border:1px solid currentColor;font-size:10.5px;font-weight:700;background:var(--soft)}.vz-pm-help{margin:13px 0 0;color:var(--muted);font-size:11.5px;line-height:1.65}'
    + '@container (max-width:650px){.vz-pm{grid-template-columns:minmax(0,1fr)}}@container (max-width:400px){.vz-card[data-vzon="pass"] .vz-hd h4 small{display:block;margin:3px 0 0;word-break:keep-all;overflow-wrap:anywhere}.vz-pm-table{font-size:12px}.vz-pm-table :is(th,td){padding:4px 2px}.vz-pm-table td div{gap:4px}.vz-pm-key{gap:5px 10px}}'
    + '@container (min-width:1120px){.vz-pm,.vz-pm-key{font-size:14px}.vz-pm-help,.vz-pm-table th{font-size:12px}.vz-pm-table td{padding:4.5px 5px}}'
    + '.vz-p{display:block;width:100%;height:auto;max-width:320px;margin:0 auto;background:var(--uin10, #10261a);border-radius:8px}.vz-p.sm{max-width:240px}.vz-p.vz-half{max-width:none}'
    + '.vz-l{stroke:rgba(var(--uin38r, 230, 240, 250), .34);stroke-width:1.4;fill:none}.vz-pl{fill:none;stroke:rgba(var(--uin38r, 230, 240, 250), .6);stroke-width:1.6;stroke-dasharray:3 3}.vz-mv{stroke:rgba(var(--uin38r, 230, 240, 250), .45);stroke-width:1.4}'
    + '.vz-d circle{fill:var(--uin38, #e9eef4);stroke:var(--uin7, #0b1016);stroke-width:2}.vz-d.sub circle{fill:rgba(var(--uin38r, 233, 238, 244), .4);stroke-dasharray:3 2}.vz-n{font:800 11.5px YgLatin,Pretendard,sans-serif;fill:var(--uin7, #0b1016);text-anchor:middle}.vz-p.sm .vz-n{font-size:10.5px}'
    + '.vz-t{font:700 11px YgLatin,Pretendard,sans-serif;fill:var(--uin38, #e6eef6);text-anchor:middle;paint-order:stroke;stroke:var(--uin10, #10261a);stroke-width:3px}.vz-ar{font:700 10.5px YgLatin,Pretendard,sans-serif;fill:rgba(var(--uin38r, 230, 240, 250), .6)}'
    + '.vz-sgp{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:8px 0 10px}.vz-sgp span{font-size:12px;font-weight:800;color:var(--muted);margin-right:4px}.vz-sgp button{font-size:12.5px;padding:3px 10px;border-radius:999px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer}.vz-sgp button.on{background:var(--acc);border-color:var(--acc);color:var(--acc-ink, var(--on-acc, #fff))}'
    + '.vz-emb{display:grid;grid-template-columns:270px minmax(0,1fr);gap:16px;align-items:start;max-width:860px}.vz-emb-c{border-radius:10px;padding:12px 12px 14px;background:repeating-linear-gradient(45deg,var(--uic1_7_1, #6e1c22) 0 3px,var(--uic1_7_1, #651820) 3px 6px);border:2px solid var(--uic3_15_1, #c9a24a);box-shadow:inset 0 0 0 5px var(--uic1_7_1, #6e1c22),inset 0 0 0 6px rgba(var(--uic3_17_1r, 233, 196, 106), .6);color:var(--uic3_18_1, #f1d48a);text-align:center;display:grid;gap:4px}'
    + '.vz-emb-c small{font-size:11px;letter-spacing:.12em;opacity:.85}.vz-emb-c b{font:italic 900 22px Georgia,serif;letter-spacing:.08em}.vz-emb-c svg{width:100%;height:auto}.vz-emb-l{fill:none;stroke:var(--uic3_17_1, #e9c46a);stroke-width:1.6;stroke-dasharray:5 4;opacity:.7}.vz-st{stroke:var(--uic3_18_1, #f1d48a);stroke-width:3.4;stroke-linecap:round}'
    + '.vz-emb-n{margin:0 0 6px;font-size:14px}.vz-emb-n b{font:italic 900 40px Georgia,serif;color:var(--acc)}.vz-emb-n small{display:block;font-size:12px;color:var(--muted)}.vz-emb-g{list-style:none;margin:0;padding:0;font-size:12.5px;display:grid;gap:2px}.vz-emb-g li{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:8px;align-items:center;padding:3px 0;border-bottom:1px dashed var(--line)}.vz-emb-g i{font-style:normal;color:var(--muted);font-variant-numeric:tabular-nums}.vz-emb-g small{color:var(--muted)}.vz-emb-g .linkbtn{color:var(--acc);font-size:12px}.vz-emb-more{margin:6px 0 0;font-size:12px;color:var(--muted)}'
    + '@media (max-width:760px){.vz-emb{grid-template-columns:1fr}}.vz-emb-top{display:flex;justify-content:space-between;gap:8px}.vz-emb-c.art{background-color:var(--uic1_7_1, #6e1c22);background-size:100% 100%;border:0;box-shadow:0 8px 22px rgba(0,0,0,.45);padding:22px 22px 20px;aspect-ratio:3/4;align-content:space-between}.vz-emb-c.art .vz-emb-l{opacity:.85}.vz-emb-c.art b{font-size:26px;text-shadow:0 1px 0 rgba(0,0,0,.55),0 0 1px rgba(var(--uic3_19_1r, 255, 230, 160), .6)}.vz-emb-c.art .vz-st{filter:drop-shadow(0 1px 0 rgba(0,0,0,.6))}.paper-emb{background:#ece4d3;color:#2a1d18;padding:20px 22px;border-radius:12px;grid-template-columns:420px minmax(0,1fr);gap:26px;max-width:1080px}.paper-emb .vz-emb-c.art b{font-size:34px}.paper-emb .vz-emb-c.art small{font-size:13px}.paper-emb .vz-emb-n b{color:#7a2335;font-size:52px}.paper-emb .vz-emb-n small,.paper-emb .vz-emb-g i,.paper-emb .vz-emb-g small{color:#5e4e3c}.paper-emb .vz-emb-g li{border-bottom:1px dashed #c4b394}.paper-emb .vz-emb-g .linkbtn{color:#7a2335;font-weight:800}.paper-emb .vz-emb-more{color:#5e4e3c}@media (max-width:760px){.paper-emb{grid-template-columns:1fr}}'
    + '.vz-2s{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px}.vz-2s label{display:flex;flex-direction:column;gap:3px;font-size:12px;font-weight:700;color:var(--muted)}.vz-2s select{font-size:13px;min-width:130px;background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:7px;padding:4px 6px}'
    + '.vz-2t{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:0 0 8px;max-width:420px}.vz-2t div{border:1px solid var(--line);border-radius:9px;padding:6px 9px;background:var(--soft)}.vz-2t small{display:block;font-size:11.5px;color:var(--muted)}.vz-2t b{font-size:16px;font-variant-numeric:tabular-nums}.vz-2t span{font-size:13px}.vz-2t span b{font-size:14px}'
    + '.vz-d.m2a circle{fill:var(--uic3_17_1, #ffcf4a)}.vz-d.m2b circle{fill:var(--uic6_16_1, #5fd3e6)}.vz-2g{fill:none;stroke-width:2;stroke-dasharray:3 2;opacity:.7;pointer-events:none}.vz-2g.a,.vz-2l.a{stroke:var(--uic3_17_1, #ffcf4a)}.vz-2g.b,.vz-2l.b{stroke:var(--uic6_16_1, #5fd3e6)}.vz-2l{stroke-width:2;opacity:.85}.vz-2z{fill:rgba(255,255,255,.10);stroke:rgba(255,255,255,.55);stroke-dasharray:4 3}'
    + '.vz-lgd i.ac.m2a{background:var(--uic3_17_1, #ffcf4a)}.vz-lgd i.ac.m2b{background:var(--uic6_16_1, #5fd3e6)}.vz-lgd i.zz{background:rgba(var(--uin24r, 127, 127, 127), .25);border:1px dashed var(--muted)}'
    + '.vz-side{min-width:0}.vz-say{margin:0 0 8px;font-size:13px;line-height:1.55;color:var(--ink);background:var(--soft);border-left:3px solid var(--acc);border-radius:0 7px 7px 0;padding:7px 10px}'
    + '.vz-tag{display:inline-block;font-size:11.5px;font-weight:700;color:var(--muted);border:1px solid var(--line);border-radius:6px;padding:0 6px;margin-left:4px;white-space:nowrap}'
    + '.vz-cs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0 0 8px;max-width:420px}.vz-c{background:var(--soft);border:1px solid var(--line);border-radius:7px;padding:5px 8px;display:flex;flex-direction:column;min-width:0}.vz-c small{font-size:11px;color:var(--muted);font-weight:650}.vz-c b{font-size:15px;font-variant-numeric:tabular-nums}.vz-c em{font-style:normal;font-size:11px;font-weight:700;color:var(--muted)}'
    + '.vz-lgd{display:flex;flex-wrap:wrap;gap:4px 12px;margin:0;font-size:11.5px;color:var(--muted)}.vz-lgd i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:5px;vertical-align:-1px}.vz-lgd i.pl{border:1.6px dashed var(--muted)}.vz-lgd i.ac{background:var(--uin38, #e9eef4);box-shadow:0 0 0 1.5px var(--uin7, #0b1016)}.vz-lgd i.sb{background:rgba(var(--uin29r, 160, 170, 180), .45);border:1px dashed var(--muted)}'
    + '.vz-empty{margin:6px 0;font-size:12.5px;color:var(--muted)}.vz-src{margin:6px 0 0;font-size:11.5px;color:var(--faint)}'
    + '.vz-dir{margin-top:10px}.vz-dir h5{margin:0 0 5px;font-size:12.5px}.vz-dir h5 small{font-weight:600;color:var(--faint);font-size:11px;margin-left:5px}'
    + '.vz-dr{display:grid;grid-template-columns:96px minmax(0,520px);gap:6px;align-items:center;font-size:12px;margin:3px 0}.vz-dr em{font-style:normal;color:var(--faint)}'
    + '.vz-db{display:flex;height:19px;border-radius:5px;overflow:hidden;gap:2px}.vz-db i{font-style:normal;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:var(--uin7, #0b1016);white-space:nowrap;overflow:hidden;min-width:0}'
    + '.vz-db i.u{background:var(--uic8_16_1, #7cc4ff)}.vz-db i.u.m{background:var(--uic8_14_1, #5d9fd6)}.vz-db i.o{background:var(--uic1_17_1, #ffb3a1)}.vz-db i.o.m{background:var(--uic1_15_1, #e99784)}'
    + '.vz-k{stroke-linecap:round}.vz-k.s0{stroke:var(--uin27, #8f9aa8);stroke-width:1.5;opacity:.85}.vz-k.s1{stroke:var(--uic8_16_1, #5cc8ff);stroke-width:2.5}.vz-k.s2{stroke:var(--uic3_18_1, #ffd84d);stroke-width:3.5}'
    + '.vz-kl{display:flex;gap:4px 14px;flex-wrap:wrap;margin:0 0 6px;font-size:11.5px;color:var(--muted)}.vz-kl span{white-space:nowrap}.vz-kl i{display:inline-block;width:20px;height:5px;border-radius:3px;margin-right:6px;vertical-align:2px;box-shadow:0 0 0 1px rgba(0,0,0,.45)}.vz-kl i.s0{background:var(--uin27, #8f9aa8)}.vz-kl i.s1{background:var(--uic8_16_1, #5cc8ff)}.vz-kl i.s2{background:var(--uic3_18_1, #ffd84d)}.vz-kl .vz-kn{color:var(--faint);flex-basis:100%}'
    + '.vz-lg{display:grid;grid-template-columns:minmax(0,280px) minmax(0,280px) minmax(240px,420px);gap:18px;margin-top:8px}.vz-lt h5{margin:0 0 6px;font-size:13px}.vz-lc h5{margin:0 0 6px;font-size:13px;color:var(--ink)}.vz-lc .vz-cs{margin-top:8px}'
    + '.vz-opp{margin:6px 0 0;font-size:12.5px;color:var(--ink)}'
    + '.hts-map{min-width:0}.vz-hp{display:block;width:100%;max-width:184px;max-height:120px;height:auto;background:var(--uin10, #10261a);border-radius:6px}.vz-hp .vz-n{font-size:9.5px}.vz-h2{display:grid;grid-template-columns:repeat(2,minmax(0,184px)) minmax(150px,1fr);gap:8px;align-items:start}.vz-h2 figure{margin:0}.hts-map{container-type:inline-size}/* ht-narrow-v1 (PC 220 800 px) */@container (max-width:540px){.vz-h2{grid-template-columns:repeat(2,minmax(0,1fr))}.vz-h2 .vz-side{grid-column:1/-1}}'
    + '.vz-hn{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 6px;font-size:11.5px;color:var(--muted);margin-top:4px}.vz-hn span{min-width:52px;color:var(--ink);font-weight:700}.vz-hn b{font-size:14px;color:var(--ink);font-variant-numeric:tabular-nums}.vz-hn small{font-size:11px;margin-right:2px}.vz-hn em{font-style:normal;font-size:11px;margin-right:8px}.vz-hn em.up{color:var(--uic3_15_1, #e0a422)}.vz-hn em.dn{color:var(--uic8_16_1, #5cc8ff)}'
    + '.vz-ht{border-collapse:collapse;font-size:12px;width:100%}.vz-ht th{font-size:11px;color:var(--muted);font-weight:600;text-align:right;padding:2px 4px}.vz-ht td{padding:3px 4px;border-top:1px solid var(--line);text-align:right;white-space:nowrap}.vz-ht td:first-child{text-align:left;color:var(--muted)}.vz-ht td b{font-size:14px;color:var(--ink);font-variant-numeric:tabular-nums}.vz-ht em{font-style:normal;font-size:11px;margin-left:4px;color:var(--muted)}.vz-ht em.up{color:var(--uic3_15_1, #e0a422)}.vz-ht em.dn{color:var(--uic8_16_1, #5cc8ff)}'
    + '.vz-hc{font-weight:700}.vz-h1{display:grid;grid-template-columns:minmax(0,184px) minmax(0,1fr);gap:10px;align-items:start}.vz-h1 .vz-say{font-size:12.5px;padding:5px 8px}'
    + '.vz-om{margin:8px 0 0;container-type:inline-size}.vz-om summary{cursor:pointer;font-size:12.5px;color:var(--ink);font-weight:650}.vz-om summary b{font-weight:800}.vz-omb{margin-top:8px;grid-template-columns:minmax(0,220px) minmax(0,1fr)}.vz-omb .vz-p{max-width:220px}@container (max-width:470px){.vz-omb{grid-template-columns:1fr}.vz-omb .vz-p{max-width:210px}}'
    + '.vz-p.op .vz-d circle{fill:var(--uic3_15_1, #e0a422)}.vz-oh{fill:none;stroke:var(--uic1_13_2, #e5533d);stroke-width:2.5}.vz-kl i.oh{background:transparent;border:2px solid var(--uic1_13_2, #e5533d);border-radius:50%;width:9px;height:9px}.vz-say.ok{border-left-color:var(--uic5_14_1, #3bb273)}'
    + '.vz-sgb{display:grid;grid-template-columns:minmax(0,330px) minmax(0,330px) minmax(220px,380px);gap:18px;align-items:start}.vz-gt{padding-top:24px}.vz-gc h5{margin:0 0 6px;font-size:13px}.vz-gc h5 b{font-size:15px;margin-left:2px}.vz-gc h5 small{font-weight:600;color:var(--faint);font-size:11px;margin-left:6px}'
    + '.vz-gl{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;font-size:12px;color:var(--muted)}.vz-gl b{color:var(--ink);font-variant-numeric:tabular-nums}'
    + '.vz-gf{fill:var(--uic3_18_1, #ffd84d);stroke:var(--uin7, #0b1016);stroke-width:1.5}.vz-ga{fill:var(--uin10, #10261a);stroke:var(--uic1_17_1, #ffb3a1);stroke-width:2.6}'
    + '.vz-d.m1 circle{fill:var(--uic8_16_1, #5cc8ff)}.vz-d.m2 circle{fill:var(--uic3_18_1, #ffd84d)}.vz-lgd i.ac.m1{background:var(--uic8_16_1, #5cc8ff)}.vz-lgd i.ac.m2{background:var(--uic3_18_1, #ffd84d)}.vz-pl.w{stroke:var(--uic3_18_1, #ffd84d);stroke-width:2;stroke-dasharray:4 3}'
    + '.vz-gp{margin-top:10px}.vz-gp h5,.vz-tri h5,.vz-chk h5,.vz-nt h5{margin:0 0 6px;font-size:13px;color:var(--ink)}.vz-gp h5 small,.vz-chk h5 small{display:block;font-weight:600;color:var(--muted);font-size:11.5px;margin:1px 0 0}'
    + '.vz-gt{width:100%;max-width:560px;table-layout:fixed;border-collapse:collapse;font-size:12.5px;margin:0 0 6px}.vz-gt th{text-align:left;font-size:11.5px;font-weight:700;color:var(--muted);padding:3px 6px;border-bottom:1px solid var(--line)}.vz-gt td{text-align:left;padding:5px 6px;border-bottom:1px solid var(--line);vertical-align:top;color:var(--ink)}.vz-gt td,.vz-gt th{white-space:normal;word-break:keep-all;overflow-wrap:anywhere}.vz-gt td small{display:block;color:var(--muted);font-size:11.5px}.vz-gt .vz-na{color:var(--muted)}.vz-mk{font-size:13px}'
    + '.vz-sw{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;box-shadow:0 0 0 1.5px var(--uin7, #0b1016)}.vz-sw.m1{background:var(--uic8_16_1, #5cc8ff)}.vz-sw.m2{background:var(--uic3_18_1, #ffd84d)}'
    + '.vz-tri{margin-top:10px}.vz-tr{display:flex;gap:16px;margin:0 0 4px;font-size:12px;color:var(--muted)}.vz-tr b{font-size:18px;color:var(--ink);margin-right:5px;font-variant-numeric:tabular-nums}.vz-say small{color:var(--muted);font-weight:650}'
    + '.vz-lseg{margin:0 0 10px;flex-wrap:wrap}.vz-wh{display:flex;flex-direction:column;gap:6px;margin-bottom:10px;max-width:760px}.vz-wh .vz-say{margin:0}'
    + '.vz-wc{display:flex;flex-wrap:wrap;gap:6px}.vz-wc button,.vz-wsv button{font-size:12.5px;font-weight:750;padding:4px 11px;border:1px solid var(--line);border-radius:8px;background:var(--card,transparent);color:var(--ink);cursor:pointer}.vz-wc button.on{background:var(--acc);color:var(--on-acc,var(--uin8, #1a1407));border-color:var(--acc)}'
    + '.vz-ev{display:inline-block;font-size:11.5px;font-weight:750;border:1px solid var(--line);border-radius:6px;padding:0 6px;color:var(--ink);white-space:nowrap}.vz-ev.weak{border-color:var(--uic3_18_1, #ffd84d)}'
    + '.vz-wl{margin:0 0 8px;padding-left:20px;font-size:13px;line-height:1.5;color:var(--ink)}.vz-wl li{margin:0 0 6px}.vz-wl small{display:block;color:var(--muted);font-size:11.5px}.vz-fm{white-space:normal}'
    + '.vz-bd{display:block;width:100%;max-width:240px;height:auto;margin:4px 0 6px}.vz-bc{fill:rgba(var(--uin28r, 150, 160, 175), .08);stroke:var(--line);stroke-width:1}.vz-bo{fill:var(--uin38, #e9eef4);stroke:var(--uin7, #0b1016);stroke-width:1.5}.vz-bo.mv{fill:none;stroke:var(--muted);stroke-dasharray:3 2}'
    + '.vz-bn{fill:var(--uic3_18_1, #ffd84d);stroke:var(--uin7, #0b1016);stroke-width:1.5}.vz-ba{stroke:var(--uic3_18_1, #ffd84d);stroke-width:2}.vz-bt{font:800 11.5px YgLatin,Pretendard,sans-serif;fill:var(--uin7, #0b1016);text-anchor:middle}.vz-bt.mv{fill:var(--muted)}.vz-bd .vz-ar{fill:var(--muted)}'
    + '.vz-no{margin:8px 0 0;font-size:12.5px;font-weight:750;color:var(--ink)}.vz-lk{border:0;background:none;padding:0;color:var(--acc);font:inherit;font-weight:700;cursor:pointer;text-decoration:underline}.vz-wsv{display:flex;flex-direction:column;align-items:flex-start;gap:4px;margin:8px 0 0}.vz-wsv small{font-size:11.5px;color:var(--muted)}'
    + '.vz-chk{margin-top:10px;border-top:1px solid var(--line);padding-top:8px}.vz-nt{border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:0 0 8px;max-width:760px}.vz-nr{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0 0 4px;font-size:12.5px;color:var(--ink)}'
    + '.vz-nd{display:flex;flex-wrap:wrap;gap:6px;margin:0}.vz-nd span{font-size:12px;background:var(--soft);border:1px solid var(--line);border-radius:6px;padding:2px 7px;color:var(--ink)}'
    + '.vz-big{margin:0 0 8px;font-size:17px;font-weight:800;color:var(--ink)}.vz-big b{color:var(--uic3_18_1, #ffd84d)}.vz-dict{margin-top:10px;max-width:760px}.vz-dict summary{cursor:pointer;font-weight:750;font-size:13px}.vz-dict summary small{color:var(--muted);font-weight:600;margin-left:6px}.vz-dt td small{display:block;color:var(--muted);font-size:11.5px}'
    + '.vz-cf{display:inline-flex;align-items:center;gap:3px}.vz-cf i{width:12px;height:6px;border-radius:2px;background:var(--line)}.vz-cf i.on{background:var(--uic8_16_1, #5cc8ff)}.vz-cf small{margin-left:5px;font-size:11.5px;color:var(--muted)}'
    + '.vz-wmd{margin:0 0 10px}.vz-dtl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px}.vz-dsg button{font-size:12px}.vz-dlft{min-width:0}'
    + '.vz-dn td{color:var(--muted);font-size:12px}html[data-theme="light"] .vz-big b{color:var(--uic3_10_1, #7a5e00)}html[data-theme="light"] .vz-cf i.on,html[data-theme="light"] .vz-dots i.on{background:var(--uic8_11_1, #0072a8)}html[data-theme="light"] .vz-dots i{border-color:var(--uic8_11_1, #0072a8)}html[data-theme="light"] .vz-ckl li.w i{color:var(--uic3_10_1, #7a5e00)}html[data-theme="light"] .vz-ckl li.o i,html[data-theme="light"] .vz-pr i.y{color:var(--uic8_11_1, #0072a8)}'
    + '.vz-km{margin:2px 0 4px;font-size:11.5px;color:var(--muted)}.vz-dl2{font-size:12px;font-weight:750;margin-right:6px}.vz-abt td{vertical-align:top}'
    + '.vz-draw{display:block;width:100%;max-width:320px;height:auto;background:var(--uin10, #10261a);border-radius:8px}.vz-dc{fill:rgba(var(--uin38r, 230, 240, 250), .05);stroke:rgba(var(--uin38r, 230, 240, 250), .28);stroke-dasharray:3 3;cursor:pointer}.vz-dc:hover,.vz-dc:focus{fill:rgba(var(--uic3_18_1r, 255, 216, 77), .12);stroke:var(--uic3_18_1, #ffd84d);outline:none}'
    + '.vz-drw{font:700 11.5px YgLatin,Pretendard,sans-serif;fill:rgba(var(--uin38r, 230, 240, 250), .82)}.vz-de{fill:rgba(var(--uic3_18_1r, 255, 216, 77), .12);stroke:var(--uic3_18_1, #ffd84d);stroke-width:1.6}.vz-dl{stroke:var(--uic3_18_1, #ffd84d);stroke-width:3;fill:none;stroke-linecap:round}.vz-dl.run{stroke-dasharray:7 5}.vz-dl.pass{stroke-dasharray:2 5}.vz-dm{fill:var(--uic3_18_1, #ffd84d)}'
    + '.vz-dp{cursor:pointer}.vz-dp circle{fill:var(--uin38, #e9eef4);stroke:var(--uin7, #0b1016);stroke-width:2}.vz-dp.dr circle{fill:var(--uic3_18_1, #ffd84d)}.vz-dp.on circle{stroke:var(--uic8_16_1, #5cc8ff);stroke-width:4}.vz-dp:focus{outline:none}.vz-dp:focus circle{stroke:var(--uic8_16_1, #5cc8ff);stroke-width:4}.vz-dp text{font:800 12px YgLatin,Pretendard,sans-serif;fill:var(--uin7, #0b1016);text-anchor:middle;pointer-events:none}'
    + '.vz-h5{margin:10px 0 6px;font-size:13px}.vz-h5:first-child{margin-top:0}.vz-h5 small{color:var(--muted);font-weight:600}.vz-trl,.vz-ckl{list-style:none;margin:0 0 6px;padding:0;display:grid;gap:4px;font-size:12.5px;color:var(--ink)}.vz-trl small{color:var(--muted)}.vz-ty{font-size:11.5px;color:var(--muted);border:1px solid var(--line);border-radius:5px;padding:0 5px}'
    + '.vz-ckl li{display:flex;gap:7px}.vz-ckl i{font-style:normal;font-weight:800;width:12px;flex:none}.vz-ckl li.o i{color:var(--uic8_16_1, #5cc8ff)}.vz-ckl li.w i{color:var(--uic3_18_1, #ffd84d)}'
    + '.vz-ops{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@container (max-width:700px){.vz-ops{grid-template-columns:1fr}}.vz-op{border:1px solid var(--line);border-radius:8px;padding:8px 10px;min-width:0}.vz-op h5{margin:0 0 5px;font-size:13px;display:flex;gap:7px;align-items:center}'
    + '.vz-ol{display:inline-grid;place-content:center;width:20px;height:20px;border-radius:5px;background:var(--soft);border:1px solid var(--line);font-size:12px}.vz-ch{display:inline-block;font-size:11.5px;font-weight:700;color:var(--ink);border:1px solid var(--line);border-radius:99px;padding:0 7px;margin:0 4px 4px 0}.vz-ch.e{border-color:rgba(var(--uic8_16_1r, 92, 200, 255), .55)}.vz-ch.m{border-color:rgba(var(--uic3_18_1r, 255, 216, 77), .6)}'
    + '.vz-wl2{margin:4px 0;padding-left:18px;font-size:12.5px;color:var(--ink)}.vz-wl2 small{color:var(--muted);margin-left:4px}.vz-pr{border-top:1px solid var(--line);margin-top:6px;padding-top:5px;display:grid;gap:2px;font-size:12px;color:var(--ink)}.vz-pr i{font-style:normal;margin-right:4px}.vz-pr i.y{color:var(--uic8_16_1, #5cc8ff)}.vz-pr i.n{color:var(--muted)}'
    + '.vz-sv{margin:6px 0 0}.vz-sv button,.vz-ask button{font-size:12.5px;font-weight:750;padding:4px 11px;border:1px solid var(--line);border-radius:8px;background:var(--card,transparent);color:var(--ink);cursor:pointer;margin-left:6px}.vz-sv button{margin-left:0}'
    + '.vz-scs{margin:0 0 12px}.vz-sc{border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:0 0 8px;max-width:760px}.vz-sc h5{margin:0 0 3px;font-size:13px}.vz-dots{display:inline-flex;gap:3px;margin-right:6px}.vz-dots i{width:9px;height:9px;border-radius:50%;border:1.5px solid var(--uic8_16_1, #5cc8ff)}.vz-dots i.on{background:var(--uic8_16_1, #5cc8ff)}.vz-abt td small{display:block;color:var(--muted);font-size:11.5px}.vz-ask{font-size:12.5px;color:var(--ink);margin:4px 0}'
    + '.vz-eng{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12.5px;font-weight:700;color:var(--ink);margin:0 0 6px}.vz-eng select{font:inherit;padding:2px 6px;border-radius:6px;border:1px solid var(--line);background:var(--card,transparent);color:var(--ink)}.vz-eng small{font-weight:600;color:var(--muted)}'
    + '.vz-kg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-width:900px}@container (max-width:700px){.vz-kg{grid-template-columns:1fr}}.vz-kc{border:1px solid var(--line);border-radius:8px;padding:8px 10px}.vz-kc h6{margin:0 0 3px;font-size:13px;color:var(--ink)}.vz-kc p{margin:0 0 5px;font-size:12.5px;color:var(--ink);line-height:1.5}.vz-kt{margin:0!important}'
    + '@media (max-width:1100px){.vz-lg,.vz-sgb{grid-template-columns:repeat(2,minmax(0,1fr))}.vz-lt,.vz-gt{grid-column:1/-1;padding-top:0}}@media (max-width:640px){.vz-lg,.vz-sgb{grid-template-columns:1fr}}';
  function css() { if (document.getElementById('vz-css')) return; var s = document.createElement('style'); s.id = 'vz-css'; s.textContent = CSS; document.head.appendChild(s); }

  // rep-ov-v1 (jacob 12-14 22:35 KST "선 굵기나 색으로 어디가 연결 잘되는지" · "넣자그럼"): the half-time / full-time report draws our
  // busiest pass links on its own formation, so it asks only for names + strength (one calculator: the same fromFm/pairs/band as the
  // maps), plus average places (in / out of possession) for the full-time box. HT = d.vizHt (read once at half-time), FT = d.vizFm.
  function repRec(d, m, ft, links) {
    if (!ft) return htRec(d,m);
    const v = d?.vizFm;
    if (matchesReport(d,m,v,false)) {
      const r = breakRecord(d,v,'ft|'+mid(m)+'|'+(v.gcRun||''),v.home===d.club);
      if (links ? r?.links?.length : r?.pos?.att?.length >= 7 && r?.pos?.def?.length >= 7) return r;
    }
    // A shot-only post-match read must not suppress the full-time break map.
    return htRec(d,m,true);
  }
  function repLinks(d, m, ft) {
    try {
      var r = repRec(d, m, ft, true); if (!r || !r.links || !r.links.length) return null;
      var rr = isR(r), P = players(r, r.pos.pas ? 'pas' : 'all').st, at = {}; P.forEach(function (q) { at[q.no] = q; });
      var L = pairs(r).filter(function (o) { return at[o.a] && at[o.b]; }).slice(0, 14).map(function (o) { return { a: ln(at[o.a].nm), b: ln(at[o.b].nm), band: band(o.n, rr), n: o.n }; });
      return L.length ? { links: L, min: d.vizHt && d.vizHt.min && r.id.startsWith('ht|') ? String(d.vizHt.min).split(':')[0] : '' } : null;
    } catch (e) { return null; }
  }
  function repAvg(d, m, ft) {
    try {
      var r = repRec(d, m, ft); if (!r) return null;
      var f = function (ph) { return players(r, ph).st.map(function (q) { return { n: ln(q.nm), no: q.no, x: q.x, y: q.y }; }); }, A = f('att'), D = f('def');
      return A.length >= 7 && D.length >= 7 ? { att: A, def: D } : null;
    } catch (e) { return null; }
  }
  // pass-hub-v1 · get() is invalidated on storage events. Do not open another copy.
  function hub(d, piece) {
    const maps = get(d).m;
    if (Object.keys(maps).length < 5) return '';
    return piece('hub', 'card', [d, maps]);
  }
  Y.mods.viz = { hub, file, repLinks: repLinks, repAvg: repAvg, feed: feed, putFm: putFm, htMaps: htMaps, finish: finish, end: function (d) { if (L) finish(d); }, put: put, rec: rec, recOf: recOf, report: report, shotMini: shotMini, goalSpots: goalSpots, lab: lab, season: season, oppLine: oppLine,
    _t: { players: players, shapeOf: shapeOf, meters: meters, mirrorY: mirrorY, dirOf: dirOf, blend: blend, pairs: pairs, fromFm: fromFm, fmName: fmName, touches: touches, seasonGoals: seasonGoals, sayOf: sayOf, get: get, mem: MEM, board: board, gap: gap, tris: tris, facts: facts, wantPlan: wantPlan, target: target, slotDict: slotDict, drawBody: drawBody, sceneChecks: sceneChecks, optA: optA, optB: optB, roleFor: roleFor, scMatches: scMatches, scBody: scBody, saveScene: saveScene, noteMeasure: noteMeasure, engBody: engBody, DRAW: DRAW, scLoad: scLoad, swing: swing, labSet: labSet, noteBody: noteBody, goalBody: goalBody, slotFm: slotFm } };
})();
