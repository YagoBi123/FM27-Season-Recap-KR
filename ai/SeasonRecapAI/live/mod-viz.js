/* 야고비 6 — 🗺️ 경기 지도 (mod-viz.js, jacob 12-07 22:01 KST "1,2,3우선 좋다 다듬어서 넣자" · 22:04 "공격시위치 수비시위치 /
   그럼 전술만들때나 끝나고 보고서에 적용하기좋을듯")
   One calculator for where our players really stood and where the goals came from, shown in three places that never repeat
   each other:
   · 매치센터 › 지난 경기 리포트: the 우리 배치 card gets a second tab, 🗺️ 평균 위치 (전체 · 공격 때 · 수비 때) + 공격 방향.
   · 전술 연구실 › 🔬 실전 검증: one fold, the same numbers added up over the last matches with the shape FM has now.
   · 기록실 › 팀 기록: ⚽ 시즌 골 지도, where this season's goals were scored and let in.
   Where the numbers come from (src):
   · '2d' — FM's own 2D match picture that 야고비 already reads for the 🏟️ 2D 경기장 (/api/pitch). Nothing new is read: the
     frames the 2D pitch receives anyway are added up here once a second. So it exists only for matches played with the 2D
     경기장 on (설정 › 경기 중 성능), and only for the minutes FM showed (highlights). The card says how many minutes.
   · 'fm' — FM's own post-match analysis (평균 위치 · 패스맵), put in with put() once the DLL reads it (the PC check of
     12-07 found DataHubVisualisations › Home/AwayAveragePositionMap (Combined/InPossession/OutOfPossessionPlayerData) and
     Home/AwayPassMap (PassCombinations)). It replaces a '2d' record of the same match; links (who passed to whom, the
     ② 패스 연결 tab) come only from it. Record: { id, date, opp, home, club, season, form, src:'fm',
     pos: { all|att|def: [[shirt, name, x, y, minutes]] }, links: [[fromShirt, toShirt, passes]] }, x 0..1 toward the goal
     we attack, y 0..1 with our left at 0 (else my: 1).
   Possession: a frame counts as 공격 때 when the ball is at one of our players' feet (within 2 m) or was within the last 3 s,
   as 수비 때 when at theirs. Our side is turned to attack left → right; left and right are set from the line-up's sides.
   Stores (this browser only): careerKey 'viz' = { m: { <match id>: record } } (60 matches), careerKey 'vizi' = the ids
   (app.js checks it before loading this file). Nothing runs on any screen but the three above; during a match only feed()
   runs, and only while the 2D pitch is already reading. Writes nothing to FM. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.viz) return;
  var esc = Y.esc;
  var KEEP = 60, NEAR = 0.02, HOLD = 3000, STEP = 1000;
  function cn(n) { try { return Y.cleanName(n); } catch (e) { return String(n || ''); } }
  function ln(n) { try { return Y.lastName(cn(n)); } catch (e) { var p = cn(n).split(' '); return p[p.length - 1]; } }
  function key(d, w) { return Y.careerKey(d, w); }
  function load(d) { var S = null; try { S = Y.loadJson(key(d, 'viz'), null); } catch (e) { } if (!S || typeof S !== 'object' || !S.m) S = { v: 1, m: {} }; return S; }
  function store(d, S) {
    var ids = Object.keys(S.m).sort(function (a, b) { return String(S.m[a].date || '').localeCompare(String(S.m[b].date || '')); });
    while (ids.length > KEEP) { delete S.m[ids.shift()]; }
    try { Y.saveJson(key(d, 'viz'), S); Y.saveJson(key(d, 'vizi'), ids); } catch (e) { }
  }
  var MEM = { k: '', S: null };
  function get(d) { var k = key(d, 'viz'); if (MEM.k !== k || !MEM.S) { MEM.k = k; MEM.S = load(d); } return MEM.S; }
  function rec(d, id) { var S = get(d); return S.m[id] || null; }
  function minOf(t) { var m = /^(\d+)/.exec(String(t || '')); return m ? +m[1] + (/:/.test(String(t)) ? 1 : 0) : null; }

  // ── live: add up the frames the 2D pitch receives ──────────────────────────────────────────────
  var L = null;
  function mid(m) { return [m.date || '', m.home || '', m.away || ''].join('|'); }
  function startLive(m, d) {
    var mine = m.mineHome != null ? (m.mineHome ? 'h' : 'a') : (d && m.home === d.club ? 'h' : 'a');
    L = { id: mid(m), m: m, side: mine, P: {}, n: 0, last: 0, own: null, ownAt: 0, ring: [], dir: { us: [0, 0, 0], op: [0, 0, 0] }, pend: [], goals: [], hs: +m.hs || 0, as: +m['as'] || 0, t0: Date.now() };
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
      var pl = [], gk = null, kit = T.kit && T.kit[us];
      f.p.forEach(function (p) {
        if (p[6] === 1) return;   // the bench row
        var s = T.by[p[0]]; if (!s) return;
        var q = norm(+p[3], +p[4]); if (!q || isNaN(q[0]) || isNaN(q[1])) return;
        var o = { e: p[0], no: p[2], s: s, x: q[0], y: q[1] }; pl.push(o);
        if (s === us && kit && p[7] !== kit.bg) gk = o;
      });
      if (pl.length < 14) return;
      // our side attacks left → right: turn the picture when our keeper stands in the right half
      var flip = gk ? gk.x > 0.5 : (L.flip || false); L.flip = flip;
      var tf = function (x, y) { return flip ? [1 - x, 1 - y] : [x, y]; };
      pl.forEach(function (o) { var r = tf(o.x, o.y); o.x = r[0]; o.y = r[1]; });
      var b = f.b ? norm(+f.b[0], +f.b[1]) : null; if (b) b = tf(b[0], b[1]);
      if (b) {
        var best = null, bd = 9; pl.forEach(function (o) { var dd = Math.hypot(o.x - b[0], (o.y - b[1]) * 0.65); if (dd < bd) { bd = dd; best = o; } });
        if (best && bd < NEAR) { L.own = best.s; L.ownAt = now; L.touch = best; }
        else if (now - L.ownAt > HOLD) L.own = null;
        L.ring.push({ at: now, x: b[0], y: b[1], tk: best && bd < NEAR ? best.s : null }); if (L.ring.length > 90) L.ring.splice(0, L.ring.length - 90);
        goalCheck(now);
      }
      if (now - L.last < STEP) return;
      L.last = now; L.n++;
      var ph = L.own === us ? 'a' : L.own === them ? 'd' : '';
      var by = men(m, us);
      pl.forEach(function (o) {
        if (o.s !== us) return;
        var k = o.no != null ? String(o.no) : 'e' + o.e, P = L.P[k] || (L.P[k] = { no: o.no, nm: by[o.no] ? by[o.no].name : '', n: 0, x: 0, y: 0, an: 0, ax: 0, ay: 0, dn: 0, dx: 0, dy: 0 });
        if (!P.nm && by[o.no]) P.nm = by[o.no].name;
        P.n++; P.x += o.x; P.y += o.y;
        if (ph === 'a') { P.an++; P.ax += o.x; P.ay += o.y; } else if (ph === 'd') { P.dn++; P.dx += o.x; P.dy += o.y; }
      });
      if (b && ph === 'a' && b[0] > 0.5) L.dir.us[b[1] < 1 / 3 ? 0 : b[1] < 2 / 3 ? 1 : 2]++;
      if (b && ph === 'd' && b[0] < 0.5) L.dir.op[b[1] < 1 / 3 ? 0 : b[1] < 2 / 3 ? 1 : 2]++;
    } catch (e) { }
  }
  // A goal the score already showed: when the ball reaches the goal, the last touch by the scoring side is the shot.
  function goalCheck(now) {
    if (!L.pend.length) return;
    var g = L.pend[0], us = L.side, R = L.ring, last = R[R.length - 1];
    if (now - g.at > 40000) { L.pend.shift(); L.goals.push({ us: g.s === us ? 1 : 0, t: g.t, x: null, y: null }); return; }
    var toR = g.s === us;   // in our turned picture we score at x = 1, they at x = 0
    if (!(toR ? last.x > 0.985 : last.x < 0.015) || Math.abs(last.y - 0.5) > 0.12) return;
    var shot = null;
    for (var i = R.length - 2; i >= 0 && now - R[i].at < 9000; i--) { if (R[i].tk === (toR ? us : (us === 'h' ? 'a' : 'h'))) { shot = R[i]; break; } }
    L.pend.shift();
    L.goals.push({ us: toR ? 1 : 0, t: g.t, x: shot ? +shot.x.toFixed(3) : null, y: shot ? +shot.y.toFixed(3) : null });
  }
  function finish(d) {
    var X = L; L = null; if (!X || X.n < 60) return;   // under a minute of pictures: nothing worth a map
    X.pend.forEach(function (g) { X.goals.push({ us: g.s === X.side ? 1 : 0, t: g.t, x: null, y: null }); });
    d = d || (Y.data && Y.data()) || null; if (!d) return;
    var avg = function (P, k) { var n = P[k + 'n'] != null ? P[k + 'n'] : P.n, x = k ? P[k + 'x'] : P.x, y = k ? P[k + 'y'] : P.y; return n >= 5 ? [P.no, P.nm, +(x / n).toFixed(3), +(y / n).toFixed(3), n] : null; };
    var L3 = function (k) { return Object.keys(X.P).map(function (q) { return avg(X.P[q], k); }).filter(Boolean); };
    var m = X.m, r = { id: X.id, date: String(m.date || '').slice(0, 10), opp: X.side === 'h' ? m.away : m.home, home: X.side === 'h', club: d.club || '', season: d.season || '',
      form: d.formation || '', src: '2d', secs: X.n, pos: { all: L3(''), att: L3('a'), def: L3('d') }, dir: X.dir, goals: X.goals };
    r.my = mirrorY(d, r.pos.all);
    var o = rec(d, X.id); if (o && o.src === '2d' && o.secs) r = merge(o, r);   // Yagobi restarted mid-match: both parts count
    put(d, X.id, r);
  }
  function merge(o, r) {
    ['all', 'att', 'def'].forEach(function (k) {
      var by = {}; (o.pos[k] || []).concat(r.pos[k] || []).forEach(function (p) { var q = by[p[0]]; if (!q) { by[p[0]] = p.slice(); return; } var n = q[4] + p[4]; q[2] = +((q[2] * q[4] + p[2] * p[4]) / n).toFixed(3); q[3] = +((q[3] * q[4] + p[3] * p[4]) / n).toFixed(3); q[4] = n; if (!q[1]) q[1] = p[1]; });
      r.pos[k] = Object.keys(by).map(function (x) { return by[x]; });
    });
    ['us', 'op'].forEach(function (k) { for (var i = 0; i < 3; i++) r.dir[k][i] += (o.dir && o.dir[k] ? +o.dir[k][i] || 0 : 0); });
    var seen = {}; r.goals = (o.goals || []).concat(r.goals).filter(function (g) { var kk = g.us + ':' + g.t; if (seen[kk]) return false; seen[kk] = 1; return true; });
    r.secs += o.secs; return r;
  }
  // Left and right: the line-up's sides (DL, WBL, ML, AML … vs …R). When our left-siders stand lower on the turned picture, the map is mirrored.
  function mirrorY(d, all) {
    var lu = (d && d.lineup) || [], side = {};
    lu.forEach(function (x) { if (!x || !x.name) return; var p = String(x.raw || x.pos || '').toUpperCase().replace(/[^A-Z]/g, ''); if (/^L[A-Z]|[A-Z]L$/.test(p) && !/^GK$/.test(p)) side[cn(x.name)] = -1; else if (/^R[A-Z]|[A-Z]R$/.test(p)) side[cn(x.name)] = 1; });
    var l = 0, ln0 = 0, r = 0, rn = 0;
    all.forEach(function (a) { var s = side[cn(a[1])]; if (s === -1) { l += a[3]; ln0++; } else if (s === 1) { r += a[3]; rn++; } });
    if (!ln0 || !rn) return 0;
    return l / ln0 > r / rn ? 1 : 0;   // on the map our left side is at the top (small y)
  }
  // Put a record in (also the door for FM's own post-match numbers: src 'fm' wins over '2d').
  function put(d, id, r) {
    if (!d || !id || !r) return false;
    var S = get(d), o = S.m[id];
    if (o && o.src === 'fm' && r.src !== 'fm') return false;
    if (o && r.src === 'fm' && !r.goals && o.goals) r.goals = o.goals;   // FM's analysis has no goal places; the 2D ones stay
    if (o && r.src === 'fm' && !r.dir && o.dir) r.dir = o.dir;
    S.m[id] = r; store(d, S); return true;
  }

  // ── numbers for the screens (one calculator) ───────────────────────────────────────────────────
  function Yv(r, y) { return r.my ? 1 - y : y; }
  function players(r, ph) {
    var L0 = (r.pos && r.pos[ph]) || [];
    // eleven at most: the men FM showed longest (a sub who came on late stays out unless he played long)
    var top = L0.slice().sort(function (a, b) { return b[4] - a[4]; });
    var cut = top.length ? top[0][4] * 0.25 : 0;
    return top.filter(function (a, i) { return i < 11 || a[4] >= cut; }).slice(0, 13).map(function (a) { return { no: a[0], nm: a[1], x: a[2], y: Yv(r, a[3]), n: a[4] }; });
  }
  // Lines from back to front (the keeper left out). "3-2-5"
  function shapeOf(P) {
    var out = P.slice().sort(function (a, b) { return a.x - b.x; });
    if (out.length < 8) return '';
    out = out.slice(1);   // the deepest man is the keeper
    // gaps of 6% of the length or more start a new line; at most 4 lines (the widest gaps win), as FM names shapes
    var G = []; for (var i = 1; i < out.length; i++) G.push({ i: i, g: out[i].x - out[i - 1].x });
    var cut = G.filter(function (g) { return g.g >= 0.06; }).sort(function (a, b) { return b.g - a.g; }).slice(0, 3).map(function (g) { return g.i; }).sort(function (a, b) { return a - b; });
    if (!cut.length) return '';
    var lens = [], from = 0; cut.concat([out.length]).forEach(function (c) { lens.push(c - from); from = c; });
    return lens.join('-');
  }
  function dirPct(a) { var t = (a[0] || 0) + (a[1] || 0) + (a[2] || 0); return t < 8 ? null : a.map(function (v) { return Math.round(v / t * 100); }); }
  function dirOf(r) { var u = r.dir ? r.dir.us.slice() : [0, 0, 0], o = r.dir ? r.dir.op.slice() : [0, 0, 0]; if (r.my) { u.reverse(); o.reverse(); } return { us: dirPct(u), op: dirPct(o) }; }
  // The planned shape FM had for this match: the record's own, else the 우리 배치 card's
  function plan(r) { var f = String(r.form || '').match(/\d(?:\s*-\s*\d){2,4}/); return f ? f[0].replace(/\s+/g, '') : ''; }
  function sayOf(r, P, ph) {
    var s = shapeOf(P), p = plan(r);
    if (!s) return '';
    var who = '';
    if (ph === 'att') {
      // the man who moved most from where the 'all' map has him (an inverted full-back, a winger tucking in …)
      var A = {}; players(r, 'all').forEach(function (q) { A[q.nm || q.no] = q; });
      var mv = null; P.forEach(function (q) { var a = A[q.nm || q.no]; if (!a) return; var dy = Math.abs(q.y - a.y); if (dy > 0.08 && (!mv || dy > mv.d)) mv = { q: q, d: dy }; });
      if (mv) who = ' ' + esc(ln(mv.q.nm) || '#' + mv.q.no) + ' 선수가 ' + (mv.q.y > 0.33 && mv.q.y < 0.67 ? '안쪽으로' : '바깥으로') + ' 움직였어요.';
    }
    var lab = { all: '평균적으로', att: '공 가졌을 때', def: '공 없을 때' }[ph];
    return (p && p !== s ? '계획 <b>' + esc(p) + '</b> → ' : '') + lab + ' <b>' + esc(s) + '</b>처럼 섰어요.' + who;
  }

  // ── drawing ──────────────────────────────────────────────────────────────────────────────────────
  function lines(W, H, half) {
    var a = 'class="vz-l"';
    var s = '<rect x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '" ' + a + '/>';
    if (!half) s += '<line x1="' + W / 2 + '" y1="0" x2="' + W / 2 + '" y2="' + H + '" ' + a + '/><circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + H * 0.134 + '" ' + a + '/>';
    var box = function (x, w, y, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" ' + a + '/>'; };
    s += box(1, W * 0.157, H * 0.204, H * 0.592) + box(1, W * 0.052, H * 0.367, H * 0.266);
    s += box(W - 1 - W * 0.157, W * 0.157, H * 0.204, H * 0.592) + box(W - 1 - W * 0.052, W * 0.052, H * 0.367, H * 0.266);
    return s;
  }
  function pitch(P, cls, links) {
    var W = 525, H = 340, ln0 = '';
    if (links && links.length) {
      var at = {}; P.forEach(function (q) { at[q.no] = q; });
      var mx = 1; links.forEach(function (k) { if (+k[2] > mx) mx = +k[2]; });
      ln0 = links.filter(function (k) { return at[k[0]] && at[k[1]] && +k[2] >= mx * 0.2; }).sort(function (a, b) { return a[2] - b[2]; }).map(function (k) {
        var a = at[k[0]], c = at[k[1]], w = 1 + 6 * (+k[2] / mx);
        return '<line class="vz-k" x1="' + (a.x * W).toFixed(1) + '" y1="' + (a.y * H).toFixed(1) + '" x2="' + (c.x * W).toFixed(1) + '" y2="' + (c.y * H).toFixed(1) + '" stroke-width="' + w.toFixed(1) + '" style="opacity:' + (0.35 + 0.55 * k[2] / mx).toFixed(2) + '"><title>' + esc(ln(a.nm) + ' → ' + ln(c.nm) + ' ' + k[2] + '회') + '</title></line>';
      }).join('');
    }
    var dots = P.map(function (q) {
      var x = Math.max(16, Math.min(W - 16, q.x * W)), y = Math.max(14, Math.min(H - 24, q.y * H)), nm = ln(q.nm);
      return '<g class="vz-d"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="12"/><text x="' + x.toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" class="vz-n">' + esc(q.no != null ? q.no : '') + '</text>'
        + (nm ? '<text x="' + x.toFixed(1) + '" y="' + (y + 25).toFixed(1) + '" class="vz-t">' + esc(nm.length > 11 ? nm.slice(0, 10) + '…' : nm) + '</text>' : '') + '<title>' + esc(cn(q.nm) || '#' + q.no) + '</title></g>';
    }).join('');
    return '<svg class="vz-p ' + (cls || '') + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="평균 위치 지도">' + lines(W, H) + ln0 + '<text x="' + (W - 8) + '" y="' + (H - 6) + '" class="vz-ar">공격 방향 →</text>' + dots + '</svg>';
  }
  function bars(D) {
    var row = function (lab, a, c) { return '<div class="vz-dr"><span>' + lab + '</span>' + (a ? '<div class="vz-db">' + a.map(function (v, i) { return '<i class="' + c + (i === 1 ? ' m' : '') + '" style="flex:' + Math.max(v, 4) + '">' + ['왼', '가운데', '오른'][i] + ' ' + v + '%</i>'; }).join('') + '</div>' : '<em>아직 적어요</em>') + '</div>'; };
    if (!D.us && !D.op) return '';
    return '<div class="vz-dir"><h5>공격 방향 <small>상대 진영에 들어간 공 · 우리 쪽에서 본 왼쪽·오른쪽</small></h5>' + row('우리', D.us, 'u') + row('상대', D.op, 'o') + '</div>';
  }
  function src(r) {
    if (r.src === 'fm') return 'FM 경기 분석 기준 · 경기 전체';
    var mins = Math.max(1, Math.round((r.secs || 0) / 60));
    return '2D 경기장 기준 · FM이 보여 준 ' + mins + '분';
  }
  var PH = [['all', '전체'], ['att', '공격 때'], ['def', '수비 때'], ['pass', '패스 연결']];
  function phPref(r) { try { var v = localStorage.getItem('yagobi.viz.ph'); return v === 'att' || v === 'def' || (v === 'pass' && r && r.links && r.links.length) ? v : 'all'; } catch (e) { return 'all'; } }
  // ② 패스 연결: who passed to whom, drawn on the 전체 average places; only FM's own analysis has it (no tab otherwise)
  function passBody(r) {
    var P = players(r, 'all'), L0 = r.links || [];
    if (P.length < 7 || !L0.length) return '<p class="vz-empty">이 경기는 패스 연결 기록이 없어요.</p>';
    var top = L0.slice().sort(function (a, b) { return b[2] - a[2]; }).slice(0, 3), at = {}; P.forEach(function (q) { at[q.no] = q; });
    var say = top.filter(function (k) { return at[k[0]] && at[k[1]]; }).map(function (k) { return '<b>' + esc(ln(at[k[0]].nm)) + ' → ' + esc(ln(at[k[1]].nm)) + '</b> ' + k[2] + '회'; }).join(' · ');
    return pitch(P, '', L0) + (say ? '<p class="vz-say">가장 많이 이어진 패스: ' + say + '</p>' : '');
  }
  function body(r, ph) {
    if (ph === 'pass') return passBody(r);
    var P = players(r, ph);
    if (P.length < 7) return '<p class="vz-empty">' + (ph === 'all' ? '선수 위치가 충분히 모이지 않았어요.' : (ph === 'att' ? '공을 가진' : '공이 없던') + ' 장면이 적어서 이 보기는 비어 있어요.') + '</p>';
    var s = sayOf(r, P, ph);
    return pitch(P) + (s ? '<p class="vz-say">' + s + '</p>' : '');
  }
  function seg(ph, attr, r) { return '<div class="vz-seg" role="tablist">' + PH.filter(function (p) { return p[0] !== 'pass' || (r && r.links && r.links.length); }).map(function (p) { return '<button type="button" role="tab" aria-selected="' + (p[0] === ph) + '" ' + attr + '="' + p[0] + '"' + (p[0] === ph ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</div>'; }

  // ── 매치센터 › 지난 경기: the 우리 배치 card with a second tab ───────────────────────────────────
  function tabPref() { try { return localStorage.getItem('yagobi.viz.tab') === 'map' ? 'map' : 'xi'; } catch (e) { return 'xi'; } }
  function report(d, r, pitchHtml) {
    css();
    var v = rec(d, r.id);
    if (!v) return pitchHtml ? '<div class="card gmd-c gmd-pitch">' + pitchHtml + '</div>' : '';
    var tab = pitchHtml ? tabPref() : 'map', ph = phPref(v);
    var head = '<div class="vz-tabs" role="tablist">' + (pitchHtml ? '<button type="button" data-vztab="xi" class="' + (tab === 'xi' ? 'on' : '') + '">📋 배치 · 패스</button>' : '') + '<button type="button" data-vztab="map" class="' + (tab === 'map' ? 'on' : '') + '">🗺️ 평균 위치</button></div>';
    var map = '<div class="vz-map" data-vzid="' + esc(r.id) + '"><div class="vz-hd"><h4>🗺️ 실제로 선 자리<small>' + esc(src(v)) + '</small></h4>' + seg(ph, 'data-vzph', v) + '</div><div class="vz-body">' + body(v, ph) + '</div>' + bars(dirOf(v)) + '</div>';
    return '<div class="card gmd-c gmd-pitch vz-card" data-vztabs="' + tab + '">' + head + (pitchHtml ? '<div class="vz-xi">' + pitchHtml + '</div>' : '') + map + '</div>';
  }

  // ── 전술 연구실 › 실전 검증: the same numbers over the last matches with the shape FM has now ──────────
  function blend(list, ph) {
    var A = {};
    list.forEach(function (r) { players(r, ph).forEach(function (q) { var k = cn(q.nm) || '#' + q.no, a = A[k] || (A[k] = { no: q.no, nm: q.nm, n: 0, x: 0, y: 0, g: 0 }); a.n += q.n; a.x += q.x * q.n; a.y += q.y * q.n; a.g++; }); });
    return Object.keys(A).map(function (k) { var a = A[k]; return { no: a.no, nm: a.nm, x: a.x / a.n, y: a.y / a.n, n: a.n, g: a.g }; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, 11);
  }
  function lab(d, form) {
    css();
    var S = get(d), f = String(form || d.formation || '').match(/\d(?:\s*-\s*\d){2,4}/), fm = f ? f[0].replace(/\s+/g, '') : '';
    var all = Object.keys(S.m).map(function (k) { return S.m[k]; }).filter(function (r) { return r && r.club === d.club; })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var L0 = all.filter(function (r) { return !fm || plan(r) === fm; }).slice(0, 5);
    if (!L0.length && fm) { var f2 = String(d.formation || '').match(/\d(?:\s*-\s*\d){2,4}/); f2 = f2 ? f2[0].replace(/\s+/g, '') : ''; if (f2 && f2 !== fm) { var L2 = all.filter(function (r) { return plan(r) === f2; }).slice(0, 5); if (L2.length) { L0 = L2; fm = f2; } } }   // the lab's shape name can differ from FM's (4-1-2-3 ↔ 4-3-3)
    var sum = '🗺️ 실제로 선 자리 <small>' + (L0.length ? (fm ? esc(fm) + ' · ' : '') + '최근 ' + L0.length + '경기 · 공격 때 · 수비 때' : '경기 지도가 아직 없어요') + '</small>';
    if (!L0.length) return '<details class="tl-pfold vz-lab"><summary>' + sum + '</summary><p class="vz-empty">경기 끝 리포트의 <b>🗺️ 평균 위치</b>와 같은 숫자를 이 전술로 치른 경기만 모아 보여 줘요. '
      + (all.length ? '지금 FM 모양(' + esc(fm) + ')으로 치른 경기에는 지도가 아직 없어요.' : '지도는 <b>설정 › 경기 중 성능 › 2D 피치</b>를 켜고 치른 경기부터 쌓여요.') + '</p></details>';
    var A = blend(L0, 'att'), D = blend(L0, 'def'), sa = shapeOf(A), sd = shapeOf(D);
    var one = function (P, t, s) { return '<div class="vz-lc"><h5>' + t + (s ? ' <b>' + esc(s) + '</b>' : '') + '</h5>' + (P.length >= 7 ? pitch(P, 'sm') : '<p class="vz-empty">장면이 적어요</p>') + '</div>'; };
    var mins = Math.round(L0.reduce(function (t, r) { return t + (r.src === 'fm' ? 90 * 60 : r.secs || 0); }, 0) / 60);
    var note = fm && sa && sd ? '계획은 <b>' + esc(fm) + '</b>, 공 가졌을 때 <b>' + esc(sa) + '</b>, 공 없을 때 <b>' + esc(sd) + '</b>로 섰어요.' + (sa === sd ? '' : ' 다듬기에서 역할을 바꿀 때 이 두 모양을 같이 보세요.') : '';
    return '<details class="tl-pfold vz-lab" open><summary>' + sum + '</summary><div class="vz-lg">' + one(A, '공격 때', sa) + one(D, '수비 때', sd) + '</div>'
      + (note ? '<p class="vz-say">' + note + '</p>' : '') + '<p class="vz-src">경기 끝 리포트의 🗺️ 평균 위치와 같은 계산 · ' + L0.length + '경기 · 약 ' + mins + '분 장면</p></details>';
  }

  // ── 기록실 › 팀 기록: this season's goals on one pitch ────────────────────────────────────────────
  function seasonGoals(d) {
    var S = get(d), G = [], games = 0;
    Object.keys(S.m).forEach(function (k) { var r = S.m[k]; if (!r || r.club !== d.club || r.season !== d.season) return; games++; (r.goals || []).forEach(function (g) { G.push({ us: g.us, x: g.x, y: g.x == null ? null : Yv(r, g.y), t: g.t, opp: r.opp, date: r.date }); }); });
    return { G: G, games: games };
  }
  function inBox(g) { return g.us ? g.x >= 0.843 && g.y >= 0.204 && g.y <= 0.796 : g.x <= 0.157 && g.y >= 0.204 && g.y <= 0.796; }
  function season(d) {
    css();
    var Z = seasonGoals(d), G = Z.G; if (!G.length) return '';
    var on = G.filter(function (g) { return g.x != null; }), F = G.filter(function (g) { return g.us; }), A = G.filter(function (g) { return !g.us; });
    var Fm = F.filter(function (g) { return g.x != null; }), Am = A.filter(function (g) { return g.x != null; });
    var W = 525, H = 340;
    var dots = on.map(function (g) { var x = g.x * W, y = g.y * H; return g.us ? '<circle class="vz-gf" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="6.5"><title>' + esc((g.t ? g.t + "' " : '') + 'vs ' + (g.opp || '')) + '</title></circle>' : '<circle class="vz-ga" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="6"><title>' + esc((g.t ? g.t + "' " : '') + 'vs ' + (g.opp || '')) + '</title></circle>'; }).join('');
    var side = function (L0) { var c = [0, 0, 0]; L0.forEach(function (g) { c[g.y < 1 / 3 ? 0 : g.y < 2 / 3 ? 1 : 2]++; }); var i = c.indexOf(Math.max.apply(null, c)); return L0.length >= 4 && c[i] >= L0.length * 0.45 ? ['왼쪽', '가운데', '오른쪽'][i] + ' ' + c[i] : ''; };
    var rows = [['넣은 골', F.length + (Fm.length < F.length ? '<small> (지도 ' + Fm.length + ')</small>' : '')], ['└ 박스 안', Fm.filter(inBox).length], ['└ 박스 밖', Fm.length - Fm.filter(inBox).length],
      ['먹힌 골', A.length + (Am.length < A.length ? '<small> (지도 ' + Am.length + ')</small>' : '')], ['└ 박스 안', Am.filter(inBox).length], ['많이 먹힌 쪽', side(Am) || '–']];
    var ab = Am.length ? Am.filter(inBox).length : 0, sd = side(Am);
    var say = Am.length >= 4 && sd ? '먹힌 ' + Am.length + '골 중 <b>' + esc(sd.replace(/ (\d+)$/, '')) + '에서 ' + sd.replace(/^\D+/, '') + '골</b>이에요.' : Fm.length >= 4 ? '넣은 골의 <b>' + Math.round(Fm.filter(inBox).length / Fm.length * 100) + '%가 박스 안</b>이에요.' : '';
    return '<div class="card vz-sg"><h3>⚽ 시즌 골 지도<small>' + esc(d.season || '') + ' · 골 순간 공 위치 · 2D 경기장으로 본 ' + Z.games + '경기</small></h3><div class="vz-sgb"><svg class="vz-p" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="시즌 골 지도">' + lines(W, H)
      + '<text x="' + (W - 8) + '" y="' + (H - 6) + '" class="vz-ar">우리 공격 →</text>' + dots + '</svg><div class="vz-sgl"><p class="vz-lgd"><i class="f"></i>넣은 골 <i class="a"></i>먹힌 골</p>' + rows.map(function (x) { return '<div><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div></div>'
      + (say ? '<p class="vz-say">' + say + '</p>' : '') + '<p class="vz-src">골 장면이 2D로 나온 골만 지도에 찍혀요 · 슈팅한 자리는 대략이에요 · 우리 왼쪽이 위</p></div>';
  }

  // ── events + style ────────────────────────────────────────────────────────────────────────────────
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest) return;
    if ((b = t.closest('[data-vztab]'))) { var c = b.closest('.vz-card'); if (!c) return; var v = b.getAttribute('data-vztab'); c.setAttribute('data-vztabs', v); c.querySelectorAll('[data-vztab]').forEach(function (x) { x.classList.toggle('on', x === b); }); try { localStorage.setItem('yagobi.viz.tab', v); } catch (e2) { } return; }
    if ((b = t.closest('[data-vzph]'))) {
      var mp = b.closest('.vz-map'), d = Y.data && Y.data(), ph = b.getAttribute('data-vzph'); if (!mp || !d) return;
      var r = rec(d, mp.getAttribute('data-vzid')); if (!r) return;
      mp.querySelector('.vz-body').innerHTML = body(r, ph);
      mp.querySelectorAll('[data-vzph]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
      try { localStorage.setItem('yagobi.viz.ph', ph); } catch (e3) { }
    }
  });
  var CSS = '.vz-tabs{display:flex;gap:4px;margin:-2px 0 8px}.vz-tabs button{font-size:12.5px;font-weight:750;padding:4px 10px;border-radius:7px;border:1px solid var(--line);background:transparent;color:var(--muted);cursor:pointer}'
    + '.vz-tabs button.on{background:var(--soft);color:var(--ink);border-color:var(--acc)}'
    + '.vz-card[data-vztabs="xi"] .vz-map,.vz-card[data-vztabs="map"] .vz-xi{display:none}'
    + '.vz-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px}.vz-hd h4{margin:0;font-size:13.5px}.vz-hd h4 small{font-weight:600;color:var(--faint);font-size:11.5px;margin-left:6px}'
    + '.vz-seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.vz-seg button{font-size:12px;font-weight:700;padding:3px 10px;border:0;background:transparent;color:var(--muted);cursor:pointer}.vz-seg button.on{background:var(--acc);color:var(--on-acc,#1a1407)}'
    + '.vz-p{display:block;width:100%;height:auto;max-width:560px;margin:0 auto;background:#10261a;border-radius:8px}.vz-p.sm{max-width:460px}'
    + '.vz-l{stroke:rgba(230,240,250,.32);stroke-width:1.4;fill:none}.vz-k{stroke:#ffd166;stroke-linecap:round}'
    + '.vz-d circle{fill:#7cc4ff;stroke:#0b1016;stroke-width:2}.vz-n{font:800 11.5px Pretendard,sans-serif;fill:#0b1016;text-anchor:middle}.vz-t{font:700 11px Pretendard,sans-serif;fill:#e6eef6;text-anchor:middle;paint-order:stroke;stroke:#10261a;stroke-width:3px}'
    + '.vz-ar{font:700 10.5px Pretendard,sans-serif;fill:rgba(230,240,250,.55);text-anchor:end}'
    + '.vz-say{margin:8px 0 0;font-size:12.5px;color:var(--ink);background:var(--soft);border-left:3px solid var(--acc);border-radius:0 7px 7px 0;padding:6px 9px}'
    + '.vz-empty{margin:6px 0;font-size:12.5px;color:var(--muted)}.vz-src{margin:6px 0 0;font-size:11.5px;color:var(--faint)}'
    + '.vz-dir{margin-top:9px}.vz-dir h5{margin:0 0 5px;font-size:12.5px}.vz-dir h5 small{font-weight:600;color:var(--faint);font-size:11px;margin-left:5px}'
    + '.vz-dr{display:grid;grid-template-columns:34px 1fr;gap:6px;align-items:center;font-size:12px;margin:3px 0}.vz-dr em{font-style:normal;color:var(--faint)}'
    + '.vz-db{display:flex;height:19px;border-radius:5px;overflow:hidden;gap:2px}.vz-db i{font-style:normal;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#0b1016;white-space:nowrap;overflow:hidden;min-width:0}'
    + '.vz-db i.u{background:#7cc4ff}.vz-db i.u.m{background:#5d9fd6}.vz-db i.o{background:#ff9aa3}.vz-db i.o.m{background:#d9737d}'
    + '.vz-lg{display:grid;grid-template-columns:repeat(2,minmax(0,460px));gap:10px;margin-top:8px}.vz-lc h5{margin:0 0 5px;font-size:12.5px;color:var(--muted)}.vz-lc h5 b{color:var(--ink)}'
    + '.vz-sgb{display:grid;grid-template-columns:minmax(0,600px) 210px;justify-content:start;gap:12px;align-items:start}.vz-sgl{font-size:12.5px}.vz-sgl>div{display:flex;justify-content:space-between;padding:4px 0;border-top:1px solid var(--line)}.vz-sgl b{color:var(--acc);font-variant-numeric:tabular-nums}.vz-sgl small{color:var(--faint);font-weight:600}'
    + '.vz-lgd{margin:0 0 4px;font-size:11.5px;color:var(--muted)}.vz-lgd i{display:inline-block;width:9px;height:9px;border-radius:50%;margin:0 4px 0 8px;vertical-align:-1px}.vz-lgd i:first-child{margin-left:0}.vz-lgd i.f{background:#ffd166}.vz-lgd i.a{border:2px solid #ff8f99}'
    + '.vz-gf{fill:#ffd166;stroke:#0b1016;stroke-width:1.5}.vz-ga{fill:none;stroke:#ff8f99;stroke-width:2.4}'
    + '@media (max-width:900px){.vz-lg,.vz-sgb{grid-template-columns:1fr}}';
  function css() { if (document.getElementById('vz-css')) return; var s = document.createElement('style'); s.id = 'vz-css'; s.textContent = CSS; document.head.appendChild(s); }

  Y.mods.viz = { feed: feed, finish: finish, end: function (d) { if (L) finish(d); }, put: put, rec: rec, report: report, lab: lab, season: season, _t: { players: players, shapeOf: shapeOf, mirrorY: mirrorY, dirOf: dirOf, blend: blend, seasonGoals: seasonGoals, get: get, mem: MEM } };
})();
