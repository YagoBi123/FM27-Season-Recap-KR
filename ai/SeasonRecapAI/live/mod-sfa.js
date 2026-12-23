/* 야고비 6 — 세이브 분석기 글에서 배운 세 카드 (mod-sfa.js, sfa-v1). jacob 12-08 "페이블 검수받고 오케이받는건 올리자 · 업글할거는 업글".
   Fable 검수: /mnt/project-files/yagobi/savefile-ideas/fable/검수-결과.md (세 개 모두 "고쳐서 OK" + ★ 업그레이드 4개).
   · style   🎨 우리 팀 색깔   기록실 › 팀 기록 맨 위. 스타일 한 문장 (같은 경기 상대와 비교, 맞는 숫자만) + 스코어 상황 시간 + 15분 득실 (골 · xG).
   · league  📊 리그 속 우리 팀 기록실 › 팀 기록. 옛 '리그 팀 기록' TOP 3 보드는 두 번째 보기로 남음. 점줄 + 다음 상대 ⚔️ + 지난달 ▲▼.
   · xpect   🎯 기대 대비 결과 기록실 › 선수 기록 › 공격(골 vs xG) / 패스·창의성(도움 vs xA). 데이터 랩 '결정력 순위'를 대신함.
   Loaded only when one of these is drawn (modPiece). Reads what 야고비 already keeps (경기 기록 via Y.mcSeason, FM 순위표 · 리그 팀 기록 ·
   선수 기록, 달마다 순위표 tblsnap). Writes nothing except its own UI choices ('yagobi.sfa.*'). Never commands FM. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.sfa || !window.YG_IN) return;
  var H = window.YG_IN(), esc = H.esc;
  var C_US = '#4f8dff', C_GOOD = '#3fbf7f', C_BAD = '#e5604f';
  function lsGet(k, def) { try { var v = localStorage.getItem('yagobi.sfa.' + k); return v == null ? def : v; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem('yagobi.sfa.' + k, v); } catch (e) { } }
  function f(v, n) { return v == null || isNaN(v) ? '–' : (+v).toFixed(n == null ? 0 : n); }
  function mineHome(d, r) { return r.mineHome != null ? !!r.mineHome : r.home === d.club; }
  function st(r, home, k) { var s = home ? r.hStats : r.aStats; return s && s[k] != null && s[k] !== '' && !isNaN(s[k]) ? +s[k] : null; }
  function officialPlayed(d) {   // 공식 경기 수 (FM 기록): 대회별 팀 기록의 합
    var n = null;
    ((d.records && d.records.comps) || []).forEach(function (c) {
      if (c && !c.sep && c.played != null && !H.isFriendlyComp(c.name)) n = (n || 0) + (+c.played || 0);
    });
    return n;
  }
  function season(d) { try { return Y.mcSeason ? Y.mcSeason(d) : []; } catch (e) { return []; } }

  // ── one goal-minute reader (Fable 2-9 ~ 2-11): complete matches only, extra time kept apart, '45+2' stays in the first half ──
  function goalsOf(d, r) {
    var h = mineHome(d, r), us = +(h ? r.hs : r['as']) || 0, th = +(h ? r['as'] : r.hs) || 0;
    var G = (r.ev || []).filter(function (e) { return e && e.k === 'goal' && e.t != null && !isNaN(e.t); });
    var gu = G.filter(function (e) { return !!e.home === h; }).length, gt = G.length - gu;
    if (gu !== us || gt !== th) return null;   // a goal without its minute: the match is not counted
    var et = G.some(function (e) { return +e.t >= 106; }) || /연장|extra/i.test(String(r.stage || '')) || !!r.et;
    var out = [], etN = 0;
    G.forEach(function (e) {
      var t = +e.t, first = /^\s*45\s*\+/.test(String(e.tx || ''));
      if (et && t > 90 && !first) { etN++; return; }
      out.push({ t: first ? 45 : Math.min(90, Math.max(1, t)), us: !!e.home === h, band: first ? 2 : bandOf(t) });
    });
    out.sort(function (a, b) { return a.t - b.t; });
    return { g: out, et: etN };
  }
  function bandOf(t) { return t <= 15 ? 0 : t <= 30 ? 1 : t <= 45 ? 2 : t <= 60 ? 3 : t <= 75 ? 4 : 5; }
  var BANDS = ['1-15', '16-30', '31-45', '46-60', '61-75', '76-90+'];

  // ════ 🎨 우리 팀 색깔 ════
  // Fable 5번 규칙. U = 우리, O = 같은 경기의 상대. 비율은 합계끼리 나눔.
  function agg(d, M) {
    var A = { n: 0, poss: 0, pn: 0, U: {}, O: {}, per: [] }, keys = ['ProgressivePasses', 'PassAttempts', 'CrossAttempts', 'FinalThirdPasses', 'ExpectedGoals', 'TotalShots', 'LongShots', 'DistanceRan', 'TackleAttempts', 'FoulsMade'];
    var has = {}; keys.forEach(function (k) { A.U[k] = 0; A.O[k] = 0; has[k] = 0; });
    M.forEach(function (r) {
      if (!r.hStats || !r.aStats) return; var h = mineHome(d, r), gm = goalsOf(d, r), etGame = gm ? gm.et > 0 : false; A.n++;
      var p = st(r, h, 'TotalPossession'); if (p != null) { A.poss += p; A.pn++; }
      var pens = 0; (r.ev || []).forEach(function (e) { if (e && e.k === 'goal' && e.pen && !!e.home === h) pens++; });
      var row = { U: {}, O: {}, et: etGame };
      keys.forEach(function (k) { var u = st(r, h, k), o = st(r, !h, k); if (u == null || o == null) return; has[k]++; if (k === 'ExpectedGoals') u = Math.max(0, u - pens * 0.76); if (k === 'TotalShots') u = Math.max(0, u - pens); A.U[k] += u; A.O[k] += o; row.U[k] = u; row.O[k] = o; });
      A.per.push(row);
    });
    A.has = has; return A;
  }
  function ratio(o, a, b) { return o[b] > 0 ? o[a] / o[b] : null; }
  function slots(A) {
    var n = A.n, P = A.per, need = n < 10 ? 0.7 : 0.6, ok = function (k) { return A.has[k] >= n * 0.7; };
    var steady = function (fn) { var c = 0, m = 0; P.forEach(function (r) { var v = fn(r); if (v == null) return; m++; if (v) c++; }); return m > 0 && c / m >= need; };
    var rr = function (o, a, b) { return o[a] != null && o[b] > 0 ? o[a] / o[b] : null; };
    var poss = A.pn ? A.poss / A.pn : null;
    var U = A.U, O = A.O, pU = ratio(U, 'ProgressivePasses', 'PassAttempts'), pO = ratio(O, 'ProgressivePasses', 'PassAttempts');
    var cU = ratio(U, 'CrossAttempts', 'FinalThirdPasses'), cO = ratio(O, 'CrossAttempts', 'FinalThirdPasses'), cpg = U.CrossAttempts / Math.max(1, n);
    var qU = ratio(U, 'ExpectedGoals', 'TotalShots'), qO = ratio(O, 'ExpectedGoals', 'TotalShots'), lU = ratio(U, 'LongShots', 'TotalShots'), lO = ratio(O, 'LongShots', 'TotalShots');
    var nEt = P.filter(function (r) { return !r.et; }).length || 1, sU = 0, sO = 0, dU = 0, dO = 0, tU = 0, tO = 0, fU = 0, fO = 0;
    P.forEach(function (r) { if (r.et) return; sU += r.U.TotalShots || 0; sO += r.O.TotalShots || 0; dU += r.U.DistanceRan || 0; dO += r.O.DistanceRan || 0; tU += r.U.TackleAttempts || 0; tO += r.O.TackleAttempts || 0; fU += r.U.FoulsMade || 0; fO += r.O.FoulsMade || 0; });
    var lpg = U.LongShots / Math.max(1, n), on = [], tags = [];
    var push = function (slot, k, txt, tag, score, ev) { on.push({ slot: slot, k: k, txt: txt, tag: tag, score: score, ev: ev }); };
    // A 공
    if (poss != null && poss >= 55 && possSteady(A, function (p) { return p > 50; }, need)) push('A', 'own', '공을 오래 가지고', '공 오래 가짐', poss / 50, null);
    else if (poss != null && poss <= 45 && possSteady(A, function (p) { return p < 50; }, need)) push('A', 'wait', '공을 내주고 기다렸다가', '기다리는 축구', 50 / poss, null);
    // B 전진
    var B = [];
    if (ok('ProgressivePasses') && ok('PassAttempts') && pU != null && pO && pU >= pO * 1.15 && steady(function (r) { var a = rr(r.U, 'ProgressivePasses', 'PassAttempts'), b = rr(r.O, 'ProgressivePasses', 'PassAttempts'); return a == null || b == null ? null : a > b; }))
      B.push({ k: 'fast', txt: '빠르게 앞으로 보내서', tag: '빠른 전진', score: pU / pO, ev: ['전진 패스 비율', pct(pU), pct(pO)] });
    if (ok('ProgressivePasses') && ok('PassAttempts') && pU != null && pO && pU <= pO * 0.87 && steady(function (r) { var a = rr(r.U, 'ProgressivePasses', 'PassAttempts'), b = rr(r.O, 'ProgressivePasses', 'PassAttempts'); return a == null || b == null ? null : a < b; }))
      B.push({ k: 'slow', txt: '천천히 돌리며 풀어서', tag: '천천히 풀기', score: pO / pU, ev: ['전진 패스 비율', pct(pU), pct(pO)] });
    if (ok('CrossAttempts') && ok('FinalThirdPasses') && cU != null && cO && cU >= cO * 1.25 && cpg >= 10 && steady(function (r) { var a = rr(r.U, 'CrossAttempts', 'FinalThirdPasses'), b = rr(r.O, 'CrossAttempts', 'FinalThirdPasses'); return a == null || b == null ? null : a > b; }))
      B.push({ k: 'cross', txt: '크로스를 많이 올려서', tag: '크로스 많이', score: cU / cO, ev: ['경기당 크로스', f(cpg, 1), f(O.CrossAttempts / Math.max(1, n), 1)] });
    if (on.length && on[0].k === 'wait') B = B.filter(function (b) { return b.k !== 'slow'; });   // "기다렸다가" + "천천히 돌리며" never together
    B.sort(function (a, b) { return b.score - a.score; });
    if (B[0]) push('B', B[0].k, B[0].txt, B[0].tag, B[0].score, B[0].ev);
    B.slice(1).forEach(function (b) { tags.push(b.tag); });
    // C 마무리
    var Cs = [];
    if (ok('ExpectedGoals') && ok('TotalShots') && qU != null && qO && qU >= qO * 1.2 && (lU == null || lO == null || lU <= lO) && steady(function (r) { var a = rr(r.U, 'ExpectedGoals', 'TotalShots'), b = rr(r.O, 'ExpectedGoals', 'TotalShots'); return a == null || b == null ? null : a > b; }))
      Cs.push({ k: 'pick', txt: '좋은 기회만 골라 슈팅하는', tag: '슈팅은 아껴서', score: qU / qO, ev: ['슈팅 1개당 xG', f(qU, 2), f(qO, 2)] });
    if (!Cs.length && ok('LongShots') && lU != null && lO && lU >= lO * 1.25 && lpg >= 4 && steady(function (r) { var a = rr(r.U, 'LongShots', 'TotalShots'), b = rr(r.O, 'LongShots', 'TotalShots'); return a == null || b == null ? null : a > b; }))
      Cs.push({ k: 'long', txt: '멀리서도 과감히 때리는', tag: '중거리 과감', score: lU / lO, ev: ['중거리 슛 비율', pct(lU), pct(lO)] });
    if (!Cs.length && ok('TotalShots') && sO > 0 && sU >= sO * 1.3 && qU != null && qO && qU <= qO * 0.9 && steady(function (r) { var a = r.U.TotalShots, b = r.O.TotalShots; return a == null || b == null ? null : a > b; }))
      Cs.push({ k: 'many', txt: '슈팅을 많이 쏟아붓는', tag: '슈팅 많이', score: sU / sO, ev: ['경기당 슈팅', f(sU / nEt, 1), f(sO / nEt, 1)] });
    if (Cs[0]) push('C', Cs[0].k, Cs[0].txt, Cs[0].tag, Cs[0].score, Cs[0].ev);
    // 꼬리표만
    if (ok('DistanceRan') && dO > 0 && dU >= dO * 1.04) tags.push('많이 뛰는 팀');
    if (ok('TackleAttempts') && ok('FoulsMade') && tO > 0 && fO > 0 && tU >= tO * 1.2 && fU >= fO * 1.15) tags.push('거칠게 부딪힘');
    if (ok('CrossAttempts') && cU != null && cO && cU <= cO * 0.75) tags.push('크로스 자제');
    return { on: on, tags: tags, poss: poss };
  }
  function possSteady(A, fn, need) { var L = A._possList || [], c = 0; L.forEach(function (p) { if (fn(p)) c++; }); return L.length > 0 && c / L.length >= need; }
  function pct(v) { return v == null ? '–' : Math.round(v * 100) + '%'; }
  function sentence(S, n) {
    if (!S.on.length) return null;
    var parts = S.on.map(function (o) { return o.txt; }), top = S.on.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 2).map(function (o) { return o.k; });
    var hl = function (o) { return top.indexOf(o.k) >= 0 ? '<em>' + esc(o.txt) + '</em>' : esc(o.txt); };
    var body = S.on.map(hl), last = S.on[S.on.length - 1], end;
    // the last piece ends the sentence: "…하는 팀이에요" / "…가지는 팀이에요"
    if (last.slot === 'C') end = body.join(', ') + ' 팀이에요.';
    else {
      var tail = { own: '공을 오래 가지는', wait: '공을 내주고 기다리는', fast: '빠르게 앞으로 보내는', slow: '천천히 돌리며 푸는', cross: '크로스를 많이 올리는' }[last.k];
      body[body.length - 1] = top.indexOf(last.k) >= 0 ? '<em>' + esc(tail) + '</em>' : esc(tail); end = body.join(', ') + ' 팀이에요.';
    }
    return (n < 10 ? '지금까지는 ' : '') + end;
  }
  function possRank(d) {   // FM 리그 기록의 평균 점유율 순위 (리그만)
    var b = ((d.stats && d.stats.teams) || []).filter(function (x) { return String(x.type) === '28' || /점유/.test(x.title || ''); })[0]; if (!b) return null;
    var rows = b.rows.filter(function (r) { return r.value != null; }), me = rows.filter(function (r) { return r.mine; })[0]; if (!me || rows.length < 4) return null;
    var hi = rows.filter(function (r) { return r.value > me.value; }).length, tie = rows.filter(function (r) { return r.value === me.value; }).length;
    return { v: me.value, rk: hi + 1, tie: tie > 1, n: rows.length };
  }
  function pick(d, M) {
    var rng = lsGet('rng', 'all'), L = M, st0 = d.status || {}, tot = (+st0.played || 0) + (+st0.remaining || 0), half = tot > 0 && (+st0.played || 0) >= tot / 2;
    var lg = M.filter(function (r) { return /리그|league|championship|챔피언십|프리미어|premier/i.test(String(r.comp || '')) || r.comp === d.division; });
    var cut = null; if (half && lg.length >= 4) { var k = Math.round(lg.length * (tot / 2) / Math.max(1, +st0.played || 1)); cut = lg[Math.min(lg.length - 1, Math.max(0, k - 1))].date; }
    var chips = [['all', '시즌 전체', M.length], ['r10', '최근 10경기', Math.min(10, M.length)]];
    if (cut) { chips.push(['h1', '전반기', M.filter(function (r) { return r.date <= cut; }).length]); chips.push(['h2', '후반기', M.filter(function (r) { return r.date > cut; }).length]); }
    chips = chips.map(function (c) { return { k: c[0], t: c[1], ok: c[0] === 'all' || c[2] >= 8 }; });
    if (!chips.some(function (c) { return c.k === rng && c.ok; })) rng = 'all';
    if (rng === 'r10') L = M.slice(-10); else if (rng === 'h1') L = M.filter(function (r) { return r.date <= cut; }); else if (rng === 'h2') L = M.filter(function (r) { return r.date > cut; });
    return { L: L, rng: rng, chips: chips };
  }
  function style(d) {
    css(); if (!d || !d.club) return '';
    var M = season(d).filter(function (r) { return r && r.hStats && r.aStats; }), P = pick(d, M), L = P.L, N = officialPlayed(d), seen = M.length;
    var chips = '<span class="sfa-chips" data-sfachips="rng">' + P.chips.map(function (c) { return '<button type="button" data-sfarng="' + c.k + '" class="' + (c.k === P.rng ? 'on' : '') + '"' + (c.ok ? '' : ' disabled title="상세 기록 8건부터 볼 수 있어요"') + '>' + c.t + '</button>'; }).join('') + '</span>';
    var head = '<h3>🎨 우리 팀 색깔<small>경기 숫자로 본 축구 스타일</small>' + chips + '</h3>';
    var need = Math.min(5, seen), scope = N != null ? '공식 ' + N + '경기' + (seen <= N ? ' 중 ' : ' · ') : '공식 경기 수 확인 중 · ';
    head += '<p class="sfa-note">' + scope + '상세 기록 ' + seen + '건 · 분석까지 ' + need + '/5 '
      + '<progress max="5" value="' + need + '" aria-label="분석에 필요한 상세 기록"></progress>'
      + (seen < 8 ? ' · 최근 10경기는 상세 기록 8건부터 열려요.' : '') + '</p>';
    var foot = '<p class="sfa-note">' + (seen >= 5 && N && seen < N * 0.6 ? '상세 기록이 있는 경기만 분석했어요. ' : '') + '연구실 스타일과 비교는 <a data-go="tactic">전술 연구실</a></p>';
    if (seen < 5) return '<div class="card sfa sfa-st">' + head + '<p class="sfa-empty">상세 기록이 ' + (5 - seen) + '건 더 쌓이면 분석이 열려요.</p>' + foot + '</div>';
    // left: sentence + evidence
    var A = agg(d, L); A._possList = L.map(function (r) { return st(r, mineHome(d, r), 'TotalPossession'); }).filter(function (v) { return v != null; });
    var left;
    if (A.n < 5) left = '<p class="sfa-say quiet">이 구간은 경기 숫자가 있는 경기가 5경기보다 적어요.</p>';
    else {
      var S = slots(A), say = sentence(S, A.n), pr = possRank(d);
      var tags = S.on.map(function (o) { return o.tag; }).concat(S.tags).slice(0, 4);
      var evr = function (lab, u, o, note) { return '<div class="sfa-ev"><span>' + lab + '</span><b>' + u + '</b><em>' + (note || ('만난 상대 ' + o)) + '</em></div>'; };
      var ev = evr('점유율 <small>야고비가 본 경기</small>', S.poss != null ? Math.round(S.poss) + '%' : '–', '', pr ? 'FM 리그 기록 ' + (pr.tie ? '공동 ' : '') + pr.rk + '위/' + pr.n : '리그 순위 없음');
      S.on.forEach(function (o) { if (o.ev) ev += evr(o.ev[0], o.ev[1], o.ev[2]); });
      left = (say ? '<p class="sfa-say">' + say + '</p>' : '<p class="sfa-say quiet">아직 뚜렷한 색깔은 없어요. 숫자가 만난 상대들과 비슷해요.</p>')
        + (tags.length ? '<div class="sfa-tags">' + tags.map(function (t) { return '<i>' + esc(t) + '</i>'; }).join('') + '</div>' : '')
        + '<div class="sfa-cap">이렇게 본 이유 · 우리 vs 우리가 만난 상대 (같은 경기)</div>' + ev;
    }
    return '<div class="card sfa sfa-st">' + head + '<div class="sfa-g2"><div>' + left + '</div><div>' + flowHtml(d, L) + '</div></div>' + foot + '</div>';
  }
  // right: 스코어 상황 시간 + 15분 득실 (골 · xG ★4)
  function flowHtml(d, L) {
    var full = [], etOut = 0; L.forEach(function (r) { var g = goalsOf(d, r); if (g) { full.push({ r: r, g: g.g }); etOut += g.et; } });
    var out = '';
    if (full.length >= 5) {
      var T = [0, 0, 0];
      full.forEach(function (x) { var u = 0, t = 0, at = 0; x.g.forEach(function (e) { T[u > t ? 0 : u === t ? 1 : 2] += e.t - at; at = e.t; if (e.us) u++; else t++; }); T[u > t ? 0 : u === t ? 1 : 2] += 90 - at; });
      var tot = T[0] + T[1] + T[2] || 1, p = T.map(function (v) { return Math.round(v / tot * 100); });
      var seg = function (v, cls, lab) { return v > 0 ? '<i class="' + cls + '" style="width:' + v + '%"><span>' + (v >= 12 ? lab + ' ' : '') + v + '%</span></i>' : ''; };
      out += '<div class="sfa-cap">경기 시간 중 스코어 상황 <small>' + full.length + '경기 기준</small></div><div class="sfa-gs">' + seg(p[0], 'a', '앞섬') + seg(p[1], 'e', '동점') + seg(p[2], 'b', '뒤짐') + '</div>'
        + (function () { var lg = [['a', '앞섬', p[0]], ['e', '동점', p[1]], ['b', '뒤짐', p[2]]].filter(function (q) { return q[2] > 0 && q[2] < 12; }); return lg.length ? '<div class="sfa-leg">' + lg.map(function (q) { return '<span><i class="' + q[0] + '"></i>' + q[1] + ' ' + q[2] + '%</span>'; }).join('') + '</div>' : '<div style="height:6px"></div>'; })();   // tidy: the bar already names each part; the key only for parts too thin to hold a label
    } else out += '<div class="sfa-cap">경기 시간 중 스코어 상황</div><p class="sfa-empty sm">골 시간이 다 있는 경기가 5경기부터 나와요 (지금 ' + full.length + '경기)</p>';
    // 15분 막대: 골, 또는 xG (실시간으로 본 경기 5경기 이상일 때)
    var gf = [0, 0, 0, 0, 0, 0], ga = [0, 0, 0, 0, 0, 0]; full.forEach(function (x) { x.g.forEach(function (e) { (e.us ? gf : ga)[e.band]++; }); });
    var xm = xgBands(d, L), mode = lsGet('bmode', 'g'); if (!xm) mode = 'g';
    var U = mode === 'x' ? xm.u : gf, Tm = mode === 'x' ? xm.t : ga, dec = mode === 'x' ? 1 : 0;
    var sumGa = ga.reduce(function (a, b) { return a + b; }, 0), sumGf = gf.reduce(function (a, b) { return a + b; }, 0);
    var tg = xm ? '<span class="sfa-chips sm"><button type="button" data-sfabm="g" class="' + (mode === 'g' ? 'on' : '') + '">골</button><button type="button" data-sfabm="x" class="' + (mode === 'x' ? 'on' : '') + '">xG</button></span>' : '';
    out += '<div class="sfa-cap row">15분마다 ' + (mode === 'x' ? '만든 xG · 내준 xG <small>' + xm.n + '경기를 실시간으로 본 기록</small>' : '넣은 골 · 먹은 골') + tg + '</div>' + bandsSvg(U, Tm, dec);
    var line = '';
    if (mode === 'g') {
      var mx = Math.max.apply(null, ga), i = ga.indexOf(mx), rest = (sumGa - mx) / 5;
      if (sumGa >= 10 && mx >= 5 && mx / sumGa >= 0.35 && mx >= rest * 1.5) line = '<b>' + BANDS[i] + '분 실점 ' + mx + '골</b> · 가장 많아요. 교체 타이밍을 <a data-go="tactic">전술 연구실</a>에서 볼 만해요.';
      else if (sumGf + sumGa < 10) line = '아직 골이 적어서 구간 차이는 말하지 않아요 (10골부터).';
      if (etOut) line += (line ? ' · ' : '') + '연장 골 ' + etOut + '개는 빼고 셌어요.';
    } else line = 'xG는 운이 덜 섞여서 골이 적을 때도 흐름이 보여요.';
    return out + (line ? '<p class="sfa-line">' + line + '</p>' : '');
  }
  function xgBands(d, L) {
    var R = L.filter(function (r) { return (r.pts || []).length >= 8; }); if (R.length < 5) return null;
    var u = [0, 0, 0, 0, 0, 0], t = [0, 0, 0, 0, 0, 0];
    R.forEach(function (r) {
      var h = mineHome(d, r), P = r.pts, kU = h ? 'hx' : 'ax', kT = h ? 'ax' : 'hx', at = function (tt, k) { var v = 0; P.forEach(function (p) { if ((p.t || 0) <= tt && p[k] != null) v = Math.max(v, +p[k] || 0); }); return v; };
      for (var b = 0; b < 6; b++) { var lo = b * 15, hi = b === 5 ? 100 : lo + 15; u[b] += at(hi, kU) - at(lo, kU); t[b] += at(hi, kT) - at(lo, kT); }
    });
    return { u: u, t: t, n: R.length };
  }
  function bandsSvg(U, T, dec) {
    var mx = Math.max(0.0001, Math.max.apply(null, U.concat(T))), bw = 46, gap = 10, x0 = 4, H = 34, out = '';
    for (var i = 0; i < 6; i++) {
      var x = x0 + i * (bw + gap), hu = U[i] / mx * H, ht = T[i] / mx * H, vu = (+U[i]).toFixed(dec), vt = (+T[i]).toFixed(dec);
      out += '<rect x="' + x + '" y="' + (46 - hu).toFixed(1) + '" width="' + bw + '" height="' + Math.max(hu, 0.5).toFixed(1) + '" rx="2" class="u"/><text x="' + (x + bw / 2) + '" y="' + (42 - hu).toFixed(1) + '" text-anchor="middle">' + vu + '</text>'
        + '<rect x="' + x + '" y="48" width="' + bw + '" height="' + Math.max(ht, 0.5).toFixed(1) + '" rx="2" class="t"/><text x="' + (x + bw / 2) + '" y="' + (60 + ht).toFixed(1) + '" text-anchor="middle">' + vt + '</text>'
        + '<text x="' + (x + bw / 2) + '" y="106" text-anchor="middle" class="ax">' + BANDS[i] + '</text>';
    }
    return '<svg class="sfa-bands" viewBox="0 0 340 112" role="img" aria-label="15분 구간 득점과 실점"><line x1="0" x2="340" y1="47" y2="47" class="mid"/>' + out + '</svg><div class="sfa-leg"><span><i class="u"></i>우리</span><span><i class="t"></i>상대</span></div>';
  }

  // ════ 📊 리그 속 우리 팀 ════
  function league(d, tbH) {
    css(); var T = (d.table || []).filter(function (t) { return t && t.team && t.played; }); if (T.length < 4) return tbH || '';
    var me = T.filter(function (t) { return t.mine; })[0]; if (!me) return tbH || '';
    var pl = T.map(function (t) { return +t.played || 0; }).sort(function (a, b) { return a - b; }), med = pl[Math.floor(pl.length / 2)], early = med < 5;
    var view = early ? 'top' : lsGet('lv', 'dot');
    var nx = (d.next || [])[0], opp = nx && nx.opp ? String(nx.opp) : '', ded = function (t) { return (+t.points || 0) < (+t.won || 0) * 3 + (+t.drawn || 0); };
    var tm = {}; ((d.stats && d.stats.teams) || []).forEach(function (b) { b.rows.forEach(function (r) { if (r.value == null) return; var o = tm[r.team] = tm[r.team] || {}; if (String(b.type) === '28') { o.poss = r.value; var pc = parseFloat(r.c2); if (!isNaN(pc)) o.pass = pc; } if (String(b.type) === '35') o.air = r.value; }); });
    var snap = lastMonth(d, T);
    var rows = [
      { lab: '경기당 승점', v: function (t) { return Math.max(0, (+t.points || 0) / t.played); }, d: 2, good: 1, rank: 'table', mv: 'ppg' },
      { lab: '경기당 득점', v: function (t) { return (+t.gf || 0) / t.played; }, d: 2, good: 1, mv: 'gf' },
      { lab: '경기당 실점', v: function (t) { return (+t.ga || 0) / t.played; }, d: 2, good: -1, mv: 'ga' },
      { lab: '점유율', v: function (t) { return tm[t.team] ? tm[t.team].poss : null; }, unit: '%', good: 0, note: '스타일 · 좋고 나쁨 없음' },
      { lab: '패스 성공률', v: function (t) { return tm[t.team] ? tm[t.team].pass : null; }, unit: '%', good: 0, note: '스타일 · 좋고 나쁨 없음' },
      { lab: '헤더 성공률', v: function (t) { return tm[t.team] ? tm[t.team].air : null; }, unit: '%', good: 1, note: '공중볼 경합에서 이긴 비율' }];
    // dh-xg-v1 (Fable 검수-결과-데이터허브 3): FM's own league xG table, one row 득점 − xG (FM's goals and FM's xG, one source).
    //   Colour only from 10 games and a gap of 3 goals (a rank alone says nothing about luck); no row when FM gave no table.
    var xg = {}; ((d.stats && d.stats.xg) || []).forEach(function (x) { var tg = x && (d.table || []).filter(function (t) { return t.team === x.team; })[0]; if (tg && x.xgf != null && tg.gf != null) xg[x.team] = tg.gf - x.xgf; });   // x.gf is FM's own difference column, not the goals
    if (Object.keys(xg).length >= 4) rows.splice(3, 0, { lab: '득점 − xG', v: function (t) { return xg[t.team]; }, d: 1, good: 1, note: 'FM xG 표 · +면 기대보다 많이',
      cls: function (v) { return (+me.played || 0) < 10 ? '' : v >= 3 ? 'good' : v <= -3 ? 'bad' : ''; }, sgn: 1 });
    var body = rows.map(function (R) { return stripRow(R, T, me, opp, ded, snap); }).filter(Boolean).join('');
    var joined = joinedThisSeason(d);
    var anyDed = T.some(ded);
    var chips = '<span class="sfa-chips"><button type="button" data-sfalv="dot" class="' + (view === 'dot' ? 'on' : '') + '"' + (early ? ' disabled title="리그 5경기부터 볼 수 있어요"' : '') + '>점으로 보기' + (early ? ' <small>5경기부터</small>' : '') + '</button><button type="button" data-sfalv="top" class="' + (view === 'top' ? 'on' : '') + '">TOP 3로 보기</button></span>';
    var dot = '<div class="sfa-lv" data-lvv="dot"' + (view === 'dot' ? '' : ' hidden') + '><div class="sfa-leg lt"><span><i class="o"></i>다른 팀</span><span><i class="m"></i>우리</span><span>│ 리그 평균</span>' + (opp ? '<span>⚔️ 다음 상대</span>' : '') + '<span>오른쪽일수록 많아요 · 실점만 적을수록 오른쪽</span></div><div class="sfa-rows">' + body + '</div>'
      + '<p class="sfa-note">' + (anyDed ? '* 승점 감점 팀 · ' : '') + 'FM 순위표 · 리그 팀 기록 · 점을 누르면 팀 이름 · 두 기록을 같이 보려면 <a data-go="lab">데이터 랩 › 팀 기록 지도</a></p></div>';
    var top = '<div class="sfa-lv" data-lvv="top"' + (view === 'top' ? '' : ' hidden') + '>' + String(tbH || '').replace(/^<div class="card"[^>]*><h3>[\s\S]*?<\/h3>/, '').replace(/<\/div>$/, '') + '</div>';
    return '<div class="card sfa sfa-lg" style="margin-top:14px"><h3>📊 리그 속 우리 팀<small>' + esc(d.division || '') + ' · ' + T.length + '팀' + (joined ? ' · 부임 전 경기 포함' : '') + '</small>' + chips + '</h3>' + dot + top + '</div>';
  }
  function joinedThisSeason(d) { try { var J = String(d.clubJoined || '').slice(0, 10); var f0 = (d.recent || []).map(function (r) { return r.date; }).sort()[0]; return !!J && (!f0 || J > String(f0).slice(0, 10)); } catch (e) { return false; } }
  function lastMonth(d, T) {   // ★2 지난달 ▲▼: the newest monthly table snapshot from an earlier month (labSnapTick, tblsnap)
    try {
      var S = H.loadJson(H.careerKey(d, 'tblsnap'), null); if (!S || S.season !== d.season || !S.m) return null;
      var cur = String(d.gameDate || '').slice(0, 7), ks = Object.keys(S.m).filter(function (k) { return k < cur; }).sort(); if (!ks.length) return null;
      var t = S.m[ks[ks.length - 1]].t, o = {}; Object.keys(t).forEach(function (n) { var x = t[n]; if (x[0] > 0) o[n] = { ppg: Math.max(0, x[6]) / x[0], gf: x[4] / x[0], ga: x[5] / x[0], pl: x[0] }; });
      var mine = T.filter(function (r) { return r.mine; })[0]; if (!mine || !o[mine.team] || o[mine.team].pl === mine.played) return null;
      return { m: ks[ks.length - 1], o: o };
    } catch (e) { return null; }
  }
  function rankOf(list, val, hiGood) { var better = list.filter(function (v) { return hiGood ? v > val + 1e-9 : v < val - 1e-9; }).length, tie = list.filter(function (v) { return Math.abs(v - val) < 1e-9; }).length; return { rk: better + 1, tie: tie > 1 }; }
  function stripRow(R, T, me, opp, ded, snap) {
    var pts = T.map(function (t) { var v = R.v(t); return v == null || isNaN(v) ? null : { t: t, v: v }; }).filter(Boolean); if (pts.length < 4) return '';
    var mine = pts.filter(function (p) { return p.t.mine; })[0]; if (!mine) return '';
    var vals = pts.map(function (p) { return p.v; }), lo = R.mv === 'ppg' ? 0 : Math.min.apply(null, vals), hi = Math.max.apply(null, vals), sp = (hi - lo) || 1, inv = R.good < 0;
    var X = function (v) { var x = (v - lo) / sp; return 3 + (inv ? 1 - x : x) * 94; };
    var avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    // stack equal spots (Fable 2-16): bucket by 1.5% of the track, up to 4 high, then +N
    var B = {}; pts.forEach(function (p) { var k = Math.round(X(p.v) / 1.5); (B[k] = B[k] || []).push(p); });
    var dots = ''; Object.keys(B).forEach(function (k) {
      var g = B[k].sort(function (a, b) { return (a.t.mine ? -1 : 0) - (b.t.mine ? -1 : 0); });
      g.forEach(function (p, i) {
        if (i > 3) return; var x = X(p.v), y = i === 0 ? 0 : (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 7;
        var dd = R.mv === 'ppg' && ded(p.t), nm = p.t.team + ' · ' + fmt(R, p.v) + (dd ? ' (승점 감점)' : '');
        dots += '<button type="button" class="sfa-dot' + (p.t.mine ? ' me' : '') + (opp && p.t.team === opp ? ' opp' : '') + '" style="left:' + x.toFixed(1) + '%;--y:' + y + 'px" data-sfadot="' + esc(nm) + '" aria-label="' + esc(nm) + '">' + (dd ? '<b>*</b>' : '') + '</button>';
      });
      if (g.length > 4) dots += '<span class="sfa-more" style="left:' + X(g[0].v).toFixed(1) + '%">+' + (g.length - 4) + '</span>';
    });
    var rk = R.rank === 'table' ? { rk: me.pos || rankOf(vals, mine.v, true).rk, tie: false, table: 1 } : rankOf(vals, mine.v, !inv);
    var oppP = opp ? pts.filter(function (p) { return p.t.team === opp; })[0] : null, oppRk = oppP ? (R.rank === 'table' ? { rk: oppP.t.pos } : rankOf(vals, oppP.v, !inv)) : null;
    var mv = '';
    if (snap && R.mv) {
      var ov = Object.keys(snap.o).map(function (n) { return { n: n, v: snap.o[n][R.mv] }; }), myo = snap.o[me.team];
      if (myo && ov.length >= 4) { var was = rankOf(ov.map(function (z) { return z.v; }), myo[R.mv], !inv).rk, dlt = was - rk.rk; mv = '<small class="sfa-mv ' + (dlt > 0 ? 'up' : dlt < 0 ? 'dn' : '') + '" title="지난달 순위표(' + esc(snap.m) + ') 기준">지난달 ' + was + '위' + (dlt ? (dlt > 0 ? ' ▲' : ' ▼') + Math.abs(dlt) : ' –') + '</small>'; }
    }
    var cls = R.cls ? R.cls(mine.v) : R.good ? (rk.rk <= Math.max(3, Math.round(pts.length / 6)) ? 'good' : rk.rk > pts.length - Math.max(3, Math.round(pts.length / 6)) ? 'bad' : '') : '';
    return '<div class="sfa-row"><span class="lab">' + R.lab + (R.note ? '<small>' + R.note + '</small>' : '') + '</span><div class="sfa-trk">' + dots + '<u style="left:' + X(avg).toFixed(1) + '%" title="리그 평균 ' + fmt(R, avg) + '"></u></div>'
      + '<span class="val"><b>' + fmt(R, mine.v) + '</b><em class="' + cls + '">' + (rk.tie ? '공동 ' : '') + rk.rk + '위' + (rk.table ? ' <small>순위표</small>' : '') + '</em>' + mv + (oppRk ? '<small class="sfa-opp">⚔️ ' + esc(shortName(opp)) + ' ' + oppRk.rk + '위</small>' : '') + '<small class="sfa-pick" hidden></small></span></div>';
  }
  function fmt(R, v) { return R.unit ? Math.round(v) + R.unit : (R.sgn && v > 0 ? '+' : '') + (+v).toFixed(R.d || 0); }
  function shortName(n) { n = String(n || ''); return n.length > 7 ? n.slice(0, 6) + '…' : n; }

  // ════ dh-map-v1 · 지도 읽어 주기 (jacob 12-22 FM 데이터 허브: "쓸만한 거 + 더 업글") ════
  // FM's hub scatter leaves the reading to you (no names, no axis words). 데이터 랩's two maps already show crests and axes;
  // this adds the answer under them: our place on both axes, which corner that is, the two most alike clubs, the next opponent.
  // tx/ty = two 리그 팀 기록 board types (팀 기록 지도); none = 공격 · 수비 지도 (순위표 경기당 득점 · 실점). Reads only what is already loaded.
  function mapRead(d, tx, ty) {
    css(); var P = [], xl, yl, xInv = false, yInv = false, gfga = tx == null;
    if (gfga) {
      (d.table || []).forEach(function (r) { if (r && r.team && r.played >= 3) P.push({ n: r.team, me: !!r.mine, x: (+r.gf || 0) / r.played, y: (+r.ga || 0) / r.played }); });
      xl = '경기당 득점'; yl = '경기당 실점'; yInv = true;
    } else {
      var B = (d.stats && d.stats.teams) || [], bx = B.filter(function (b) { return String(b.type) === String(tx); })[0], by = B.filter(function (b) { return String(b.type) === String(ty); })[0]; if (!bx || !by || bx === by) return '';
      var yv = {}; by.rows.forEach(function (r) { if (r.value != null) yv[r.team] = r.value; });
      bx.rows.forEach(function (r) { if (r.value != null && yv[r.team] != null) P.push({ n: r.team, me: !!r.mine, x: +r.value, y: +yv[r.team] }); });
      xl = String(bx.title || '가로'); yl = String(by.title || '세로');
    }
    var me = P.filter(function (p) { return p.me; })[0]; if (!me || P.length < 4) return '';
    var xs = P.map(function (p) { return p.x; }), ys = P.map(function (p) { return p.y; });
    var sp = function (a) { return (Math.max.apply(null, a) - Math.min.apply(null, a)) || 1; }, sx = sp(xs), sy = sp(ys);
    var med = function (a) { a = a.slice().sort(function (p, q) { return p - q; }); return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
    var rkx = function (p) { return rankOf(xs, p.x, !xInv); }, rky = function (p) { return rankOf(ys, p.y, !yInv); };
    var rk = function (r) { return (r.tie ? '공동 ' : '') + r.rk + '위'; };
    var near = P.filter(function (p) { return !p.me; }).map(function (p) { var a = (p.x - me.x) / sx, b = (p.y - me.y) / sy; return { p: p, d: a * a + b * b }; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 2).map(function (z) { return z.p.n; });
    var hiX = me.x > med(xs), hiY = yInv ? me.y < med(ys) : me.y > med(ys), eqX = Math.abs(me.x - med(xs)) < 1e-9, eqY = Math.abs(me.y - med(ys)) < 1e-9, where = '';
    if (!eqX && !eqY) where = gfga ? (hiX && hiY ? '잘 넣고 잘 막는 칸' : hiX ? '넣는 건 잘하는 칸' : hiY ? '막는 건 잘하는 칸' : '둘 다 리그 중간 아래 칸')
      : (hiX && hiY ? '둘 다 리그 중간보다 높아요' : hiX ? esc(xl) + '만 리그 중간보다 높아요' : hiY ? esc(yl) + '만 리그 중간보다 높아요' : '둘 다 리그 중간보다 낮아요');
    var nx = (d.next || [])[0], on = nx && nx.opp ? P.filter(function (p) { return p.n === String(nx.opp); })[0] : null;
    var note = gfga ? '순위표 경기당 득실 기준(보정 전) · 실점은 적을수록 높은 순위' : '순위는 숫자가 큰 순서 · 좋고 나쁨이 아닌 기록도 있어요';
    return '<div class="sfa-mapread"><p><b>' + esc(me.n) + '</b> · ' + esc(xl) + ' <em>' + rk(rkx(me)) + '</em> · ' + esc(yl) + ' <em>' + rk(rky(me)) + '</em>' + (where ? ' · ' + where : '') + '</p>'
      + '<p class="s">' + (near.length ? '가장 비슷한 팀 <b>' + near.map(esc).join('</b> · <b>') + '</b>' : '')
      + (on ? (near.length ? ' · ' : '') + '⚔️ 다음 상대 <b>' + esc(on.n) + '</b> ' + esc(xl) + ' ' + rk(rkx(on)) + ' · ' + esc(yl) + ' ' + rk(rky(on)) : '') + '</p><small>' + P.length + '팀 중 · ' + note + '</small></div>';
  }

  // ════ dh-goal-v1 · ⚽ 골 해부 (jacob 12-22 FM 데이터 허브 화면: "쓸만한 거 + 더 업글") ════
  // FM's 데이터 허브 › 골 기록 분석 (d.stats.hub, read with the off-match stats read) on one card, answer first:
  // how we score / how we concede (where · what shot · when · what assist · which position) and up to three things to look at.
  // FM's numbers only (its own window of recent matches, every competition) — never mixed with 야고비's xG or own match log.
  var GH_T = ['1-15', '16-30', '31-45', '46-60', '61-75', '76-90', '90+'], GH_POS = ['GK', 'DL', 'DC', 'DR', 'WBL', 'WBR', 'DM', 'ML', 'MC', 'MR', 'AML', 'AMC', 'AMR', 'ST'];
  var GH_AL = ['박스 안', '박스 바로 앞', '왼쪽 측면', '오른쪽 측면', '우리 진영'];
  function ghSum(a) { return (a || []).reduce(function (x, y) { return x + (+y || 0); }, 0); }
  function ghTop(a) { var m = -1, i = -1; (a || []).forEach(function (v, k) { if (v > m) { m = v; i = k; } }); return i; }
  function ghPct(v, t) { return t > 0 ? Math.round(v * 100 / t) : 0; }
  function ghAreas(z) {   // 13 FM shot zones → 7 areas a person reads: 골문 앞 · 박스 가운데 · 박스 왼/오 · 박스 밖 가운데 · 먼 왼/오
    return z && z.length === 13 ? { six: z[0], mid: z[1], bl: z[2] + z[4], br: z[3] + z[5], out: z[6] + z[7] + z[8], wl: z[9] + z[11], wr: z[10] + z[12] } : null;
  }
  function ghPitch(A, cls) {
    if (!A) return ''; var mx = Math.max(A.six, A.mid, A.bl, A.br, A.out, A.wl, A.wr, 1);
    var c = function (k, v, st) { return '<i class="z ' + k + (v === mx ? ' ghx' : '') + '" style="' + st + ';--a:' + (v ? (0.12 + 0.6 * v / mx).toFixed(2) : 0) + '">' + (v || '–') + '</i>'; };
    return '<div class="sfa-ghp ' + cls + '" role="img" aria-label="슈팅 위치별 골 수">' + c('six', A.six, 'left:34%;top:0;width:32%;height:26%') + c('mid', A.mid, 'left:34%;top:26%;width:32%;height:32%')
      + c('bl', A.bl, 'left:14%;top:0;width:20%;height:58%') + c('br', A.br, 'left:66%;top:0;width:20%;height:58%')
      + c('wl', A.wl, 'left:0;top:0;width:14%;height:100%') + c('wr', A.wr, 'left:86%;top:0;width:14%;height:100%') + c('out', A.out, 'left:14%;top:58%;width:72%;height:42%') + '</div>';
  }
  function ghBars(rows, max, n) {   // [{k,v}] biggest first, n rows, the top one marked
    var L = (rows || []).filter(function (r) { return r && r.v > 0; }).sort(function (a, b) { return b.v - a.v; }).slice(0, n); if (!L.length) return '';
    var mx = L[0].v, tot = ghSum((rows || []).map(function (r) { return r.v; }));
    return '<div class="sfa-ghb">' + L.map(function (r, i) { return '<div' + (i === 0 ? ' class="ghx"' : '') + '><span>' + esc(r.k) + '</span><u><i style="width:' + Math.max(3, Math.round(r.v * 100 / mx)) + '%"></i></u><b>' + r.v + '</b><em>' + ghPct(r.v, tot) + '%</em></div>'; }).join('') + '</div>';
  }
  function ghTimes(t) {
    if (!t || t.length !== 7) return ''; var mx = Math.max.apply(null, t.concat([1])), top = ghTop(t);
    return '<div class="sfa-ght">' + t.map(function (v, i) { return '<div' + (i === top && v > 0 ? ' class="ghx"' : '') + '><b>' + v + '</b><i style="height:' + Math.round(v * 56 / mx) + 'px"></i><span>' + GH_T[i] + '</span></div>'; }).join('') + '</div>';
  }
  function ghPosChips(p) {
    if (!p || p.length !== 14) return ''; var L = p.map(function (v, i) { return { k: GH_POS[i], v: v }; }).filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    return L.length ? '<div class="sfa-ghc">' + L.map(function (x, i) { return '<span' + (i === 0 ? ' class="ghx"' : '') + '>' + x.k + '<b>' + x.v + '</b></span>'; }).join('') + '</div>' : '';
  }
  function ghSide(S, ours) {
    var tot = ghSum(S.t) || ghSum(S.z) || ghSum((S.how || []).map(function (r) { return r.v; })), A = ghAreas(S.z), cls = ours ? 'f' : 'a';
    var blk = function (lab, h) { return h ? '<div class="sfa-ghk"><h4>' + lab + '</h4>' + h + '</div>' : ''; };
    var al = S.al && S.al.length === 5 ? ghBars(S.al.map(function (v, i) { return { k: GH_AL[i], v: v }; }), 0, 3) : '';
    return '<div class="sfa-ghs ' + cls + '"><div class="sfa-ghn"><b>' + tot + '</b><span>' + (ours ? '득점' : '실점') + '</span></div>'
      + '<div class="sfa-ghg">' + blk('어디서 찼나', ghPitch(A, cls)) + blk('어떤 슛', ghBars(S.how, 0, 5)) + blk('언제', ghTimes(S.t)) + blk(ours ? '어떤 도움' : '어떤 도움을 내줬나', ghBars(S.ah, 0, 4))
      + blk(ours ? '도움이 나온 곳' : '도움을 내준 곳', al) + blk(ours ? '누가 (자리)' : '상대 누구에게 (자리)', ghPosChips(S.pos)) + '</div></div>';
  }
  function ghSay(S, ours) {   // one sentence per side, from the biggest share of each kind (only what FM answered)
    var P = [], tot = ghSum(S.t) || ghSum(S.z); if (!tot) return '';
    var A = ghAreas(S.z); if (A) { var box = A.six + A.mid; if (box > 0) P.push(tot + (ours ? '골' : '실점') + ' 중 <em>' + box + '골이 골문 앞 가운데</em>'); }
    var ah = (S.ah || []).slice().sort(function (a, b) { return b.v - a.v; })[0], at = ghSum((S.ah || []).map(function (r) { return r.v; }));
    if (ah && ah.v > 0) P.push((ours ? '도움 1위는 ' : '내준 도움 1위는 ') + '<em>' + esc(ah.k) + ' ' + ah.v + '개</em>(' + ghPct(ah.v, at) + '%)');
    if (S.t && S.t.length === 7) { var i = ghTop(S.t); if (S.t[i] > 0) P.push('<em>' + GH_T[i] + '분</em>에 가장 많이 ' + (ours ? '넣었어요' : '먹었어요') + '(' + S.t[i] + '골)'); }
    return P.length ? P.join(' · ') : '';
  }
  function ghTodo(H) {   // up to three plain observations; a line only when the share is clearly lopsided
    var out = [], F = H.f, A = H.a;
    if (A && A.t && A.t.length === 7) { var ta = ghSum(A.t), i = ghTop(A.t); if (ta >= 10 && A.t[i] >= ta / 7 * 1.5) out.push('실점이 <b>' + GH_T[i] + '분</b>에 몰려요 (' + A.t[i] + '골 · ' + ghPct(A.t[i], ta) + '%). 그 시간대 집중력과 교체 시점을 확인해 보세요.'); }
    if (A && A.ah) { var at = ghSum(A.ah.map(function (r) { return r.v; })), a1 = A.ah.slice().sort(function (x, y) { return y.v - x.v; })[0]; if (at >= 10 && a1 && a1.v >= at * 0.3) out.push('내준 도움의 <b>' + ghPct(a1.v, at) + '%가 ' + esc(a1.k) + '</b>예요. 그 길을 막는 수비 훈련과 지시를 확인해 보세요.'); }
    if (F && F.pos && F.pos.length === 14) { var tp = ghSum(F.pos), k = ghTop(F.pos); if (tp >= 10 && F.pos[k] >= tp * 0.45) out.push('득점의 <b>' + ghPct(F.pos[k], tp) + '%가 ' + GH_POS[k] + ' 한 자리</b>에서 나와요. 그 선수가 빠지는 날의 두 번째 길을 준비해 두세요.'); }
    if (out.length < 3 && F && F.t && F.t.length === 7) { var tf = ghSum(F.t), late = F.t[5] + F.t[6]; if (tf >= 10 && late <= tf * 0.12) out.push('<b>76분 이후 득점이 ' + late + '골</b>뿐이에요 (' + ghPct(late, tf) + '%). 막판 체력과 교체 카드를 확인해 보세요.'); }
    return out.slice(0, 3);
  }
  function goalhub(d) {
    var H = d && d.stats && d.stats.hub; if (!H || (!H.f && !H.a)) return ''; css();
    var n = (H.f && H.f.n) || (H.a && H.a.n), say = '', todo = ghTodo(H);
    if (H.f) { var s1 = ghSay(H.f, true); if (s1) say += '<div class="f"><small>넣는 법</small><p>' + s1 + '</p></div>'; }
    if (H.a) { var s2 = ghSay(H.a, false); if (s2) say += '<div class="a"><small>먹는 법</small><p>' + s2 + '</p></div>'; }
    return '<div class="card sfa sfa-gh" style="margin-top:14px"><h3>⚽ 골 해부<small>FM 데이터 허브 집계' + (n ? ' · 최근 ' + n + '경기 안팎' : '') + ' · 모든 대회</small></h3>'
      + (say ? '<div class="sfa-ghsay">' + say + '</div>' : '')
      + '<div class="sfa-gh2">' + (H.f ? ghSide(H.f, true) : '') + (H.a ? ghSide(H.a, false) : '') + '</div>'
      + (todo.length ? '<div class="sfa-ghtodo"><small>그래서 볼 것</small><ol>' + todo.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol></div>' : '')
      + '<p class="sfa-note">FM이 센 숫자예요. 야고비가 못 본 경기도 들어 있어서 위 \'15분 득실\'(야고비가 본 경기)과 다를 수 있어요. 실점의 자리는 골을 넣은 상대 선수의 자리예요.</p></div>';
  }

  // ════ 🎯 기대 대비 결과 ════
  function xpect(d, cat) {
    // U-2 · both tabs share the same lazy chart. Keep the original if GX7 is unavailable.
    if ((cat === 'att' || cat === 'cre') && Y.gx7Slot) {
      return Y.gx7Slot('finishing', [d, officialPlayed(d), false, cat], function () { return xpectOriginal(d, cat); });
    }
    return xpectOriginal(d, cat);
  }
  function xpectOriginal(d, cat) {
    css(); var A = cat === 'cre', st0 = d.stats; if (!st0 || !st0.players || officialPlayed(d) < 5) return '';
    var sq = {}; (d.squad || []).forEach(function (p) { if (p) sq[p.id] = p; });
    var P = st0.players.map(function (sp) { var q = sq[sp.id]; if (!q || q.keeper || /GK/.test(String(q.pos || ''))) return null; var s = sp.s || {}, x = A ? s.xa : s.xg; if (x == null || (q.minutes || 0) < 180 || (A && (q.assists == null || !String(q.assists).trim() || !Number.isFinite(+q.assists) || q.assists < 0))) return null; return { p: q, x: +x, y: +(A ? q.assists : q.goals) || 0, m: q.minutes || 0 }; }).filter(Boolean);
    if (P.length < 4) return '';
    var teamGoals = 0; (d.squad || []).forEach(function (p) { teamGoals += +p.goals || 0; });
    var diff = function (z) { return z.y - z.x; }, big = function (z) { return Math.abs(diff(z)) >= 1; };
    var W = 520, Hh = 300, L = 42, B = 34, mx = Math.max(1, Math.max.apply(null, P.map(function (z) { return Math.max(z.x, z.y); }))) * 1.1;
    var X = function (v) { return L + v / mx * (W - L - 12); }, Yy = function (v) { return Hh - B - v / mx * (Hh - B - 12); };
    var step = mx <= 1.5 ? .25 : mx <= 3 ? .5 : mx <= 7 ? 1 : mx <= 15 ? 2 : 5, grid = '';
    for (var t = 0; t <= mx + 1e-9; t += step) { var tt = Math.round(t * 100) / 100; grid += '<line x1="' + X(tt).toFixed(1) + '" x2="' + X(tt).toFixed(1) + '" y1="10" y2="' + (Hh - B) + '" class="g"/><text x="' + X(tt).toFixed(1) + '" y="' + (Hh - B + 15) + '" text-anchor="middle">' + tt + '</text><line x1="' + L + '" x2="' + (W - 12) + '" y1="' + Yy(tt).toFixed(1) + '" y2="' + Yy(tt).toFixed(1) + '" class="g"/><text x="' + (L - 7) + '" y="' + (Yy(tt) + 4).toFixed(1) + '" text-anchor="end">' + tt + '</text>'; }
    var top = P.slice().sort(function (a, b) { return b.y - a.y || b.m - a.m; })[0], mmax = Math.max.apply(null, P.map(function (z) { return z.m; }));
    var zw = (A ? 92 : 92), placed = [[L + 4, 10, L + 8 + zw, 26], [W - 20 - zw, Hh - B - 19, W - 14, Hh - B - 3]], labs = '', dots = '';   // the two corner hints are taken first
    P.forEach(function (z) { var cx = X(z.x), cy = Yy(z.y), r = 3.5 + 3.5 * z.m / Math.max.apply(null, P.map(function (q) { return q.m; })); placed.push([cx - r, cy - r, cx + r, cy + r]); });   // names never sit on a dot
    P.slice().sort(function (a, b) { return a.m - b.m; }).forEach(function (z) {
      var cx = X(z.x), cy = Yy(z.y), r = 3.5 + 3.5 * z.m / mmax, c = big(z) ? (diff(z) > 0 ? 'good' : 'bad') : 'mid', nm = H.lastName(z.p.name);
      dots += '<g class="pt ' + c + '" data-pid="' + esc(z.p.name) + '"><title>' + esc(z.p.name + ' · ' + z.y + (A ? '도움' : '골') + ' · 기대 ' + z.x.toFixed(1) + ' · ' + z.m + '분') + '</title><circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) + '"/></g>';
    });
    // names: the biggest gaps first (the ones the list names), so a crowd never hides them
    P.filter(function (z) { return big(z) || z === top; }).sort(function (a, b) { return (b === top) - (a === top) || Math.abs(diff(b)) - Math.abs(diff(a)); }).forEach(function (z) {
      var cx = X(z.x), cy = Yy(z.y), r = 3.5 + 3.5 * z.m / mmax, nm = H.lastName(z.p.name);
      var w = nm.length * 6.6 + 4, cand = [[cx + r + 3, cy - 4, 'start'], [cx - r - 3, cy - 4, 'end'], [cx + r + 3, cy + 12, 'start'], [cx - r - 3, cy + 12, 'end'], [cx - w / 2, cy - r - 5, 'start'], [cx - w / 2, cy + r + 13, 'start']], pickc = null;
      cand.some(function (q) { var x0 = q[2] === 'end' ? q[0] - w : q[0], bx = [x0, q[1] - 10, x0 + w, q[1] + 2]; if (bx[0] < L || bx[2] > W - 4 || bx[1] < 2 || bx[3] > Hh - B - 2) return false; if (placed.some(function (p) { return !(bx[2] < p[0] || bx[0] > p[2] || bx[3] < p[1] || bx[1] > p[3]); })) return false; placed.push(bx); pickc = q; return true; });
      if (pickc) labs += '<text x="' + pickc[0].toFixed(1) + '" y="' + pickc[1].toFixed(1) + '" text-anchor="' + pickc[2] + '" class="nm">' + esc(nm) + '</text>';
    });
    var diag = '<line x1="' + X(0) + '" y1="' + Yy(0) + '" x2="' + X(mx) + '" y2="' + Yy(mx) + '" class="dg"/>';
    var zone = '<text x="' + (L + 6) + '" y="22" class="zg">↖ 기대보다 더 ' + (A ? '도움' : '넣음') + '</text><text x="' + (W - 16) + '" y="' + (Hh - B - 7) + '" text-anchor="end" class="zb">기대보다 덜 ' + (A ? '도움' : '넣음') + ' ↘</text>';
    var svg = '<svg class="sfa-sc" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="기대 대비 결과">' + grid + diag + zone + dots + labs
      + '<text x="' + ((W + L) / 2) + '" y="' + (Hh - 3) + '" text-anchor="middle" class="ax">' + (A ? '기대 도움 xA' : '기대 득점 xG') + ' →</text><text x="11" y="' + ((Hh - B) / 2) + '" text-anchor="middle" class="ax" style="writing-mode:vertical-rl;text-orientation:upright;letter-spacing:1px">↑실제' + (A ? '도움' : '골') + '</text></svg>';
    var row = function (z) { var dv = diff(z); return '<div class="sfa-li" data-pid="' + esc(z.p.name) + '"><span>' + esc(z.p.name) + ' <small>' + z.y + (A ? '도움' : '골') + ' · 기대 ' + z.x.toFixed(1) + '</small></span><b class="' + (dv > 0 ? 'good' : 'bad') + '">' + (dv > 0 ? '+' : '−') + Math.abs(dv).toFixed(1) + '</b></div>'; };
    var over = P.filter(function (z) { return diff(z) >= 1; }).sort(function (a, b) { return diff(b) - diff(a); }).slice(0, 3), under = P.filter(function (z) { return diff(z) <= -1; }).sort(function (a, b) { return diff(a) - diff(b); }).slice(0, 3);
    var list = teamGoals < 10 ? '<p class="sfa-empty sm">팀 골이 10골이 되면 목록이 나와요. 지금은 점만 보세요 (우연이 커요).</p>'
      : '<div class="sfa-cap">기대보다 더 ' + (A ? '도운' : '넣은') + ' 선수</div>' + (over.map(row).join('') || '<p class="sfa-empty sm">아직 크게 벗어난 선수가 없어요.</p>')
      + '<div class="sfa-cap" style="margin-top:8px">기대보다 덜 ' + (A ? '도운' : '넣은') + ' 선수</div>' + (under.map(row).join('') || '<p class="sfa-empty sm">아직 크게 벗어난 선수가 없어요.</p>');
    return '<div class="card sfa sfa-xp"><h3>🎯 기대 대비 결과<small>' + (A ? '도움 vs xA' : '골 vs xG') + ' · 공식 경기 전체 · 180분 이상 · 골키퍼 제외</small></h3>'
      + '<div class="ps-basis">시즌 합계 고정</div><details class="ps-explain" data-ps="' + (A ? 'xa' : 'xg') + '"><summary>' + (A ? 'xA · 기대 도움' : 'xG · 기대 득점') + ' 뜻 보기</summary></details><div class="sfa-xg"><div class="sfa-scw">' + svg + '</div><div>' + list
      + '<p class="sfa-note">점 하나 = 선수 1명 (클수록 오래 뜀) · 대각선 위면 기대보다 잘 ' + (A ? '도운' : '넣은') + ' 거예요. 초록·빨강은 1개 이상 차이일 때만 · 점이나 이름을 누르면 선수 정보</p></div></div></div>';
  }

  // ── clicks (delegated once): range chips, xG/goal chip, view chips, dots ──
  var wired = false;
  function wire() {
    if (wired) return; wired = true;
    document.addEventListener('toggle', function (e) {
      var box = e.target;
      if (!box.open || !box.matches || !box.matches('details.ps-explain') || box.querySelector('p')) return;
      var p = document.createElement('p');
      p.textContent = box.getAttribute('data-ps') === 'xa'
        ? 'xA는 패스가 득점으로 이어질 확률을 더한 기대 도움 수예요.'
        : 'xG는 슈팅 위치와 상황에 따라 득점 확률을 더한 기대 득점 수예요. 페널티킥도 포함해요.';
      box.appendChild(p);
    }, true);
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-sfarng],[data-sfabm],[data-sfalv],[data-sfadot]') : null; if (!t) return;
      if (t.hasAttribute('data-sfadot')) { var row = t.closest('.sfa-row'), pk = row && row.querySelector('.sfa-pick'); if (pk) { pk.textContent = t.getAttribute('data-sfadot'); pk.hidden = false; } return; }
      if (t.disabled) return;
      if (t.hasAttribute('data-sfalv')) { var v = t.getAttribute('data-sfalv'), card = t.closest('.sfa-lg'); lsSet('lv', v); if (card) { card.querySelectorAll('[data-lvv]').forEach(function (x) { x.hidden = x.getAttribute('data-lvv') !== v; }); card.querySelectorAll('[data-sfalv]').forEach(function (b) { b.classList.toggle('on', b === t); }); } return; }
      if (t.hasAttribute('data-sfarng')) lsSet('rng', t.getAttribute('data-sfarng')); else lsSet('bmode', t.getAttribute('data-sfabm'));
      var c = t.closest('.sfa-st'), d = H.state && H.state.data; if (c && d) { var tmp = document.createElement('div'); tmp.innerHTML = style(d); if (tmp.firstChild) c.replaceWith(tmp.firstChild); }
    });
  }
  function css() {
    wire(); if (document.getElementById('sfa-css')) return; var s = document.createElement('style'); s.id = 'sfa-css';
    s.textContent = [
      '.sfa-gh{--ghf:var(--sfg);--gha:var(--sfb)}.sfa-ghsay{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin:2px 0 12px}.sfa-ghsay>div{border-left:4px solid var(--ghf);background:var(--soft);border-radius:0 8px 8px 0;padding:7px 12px}.sfa-ghsay>div.a{border-color:var(--gha)}.sfa-ghsay small{font-size:11.5px;font-weight:800;letter-spacing:.04em;color:var(--ghf)}.sfa-ghsay .a small{color:var(--gha)}.sfa-ghsay p{margin:2px 0 0;font-size:15.5px;font-weight:700;line-height:1.45;color:var(--ink)}.sfa-ghsay p em{font-style:normal;color:var(--acc)}',
      '.sfa-gh2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 20px}.sfa-ghs{--c:var(--ghf);min-width:0}.sfa-ghs.a{--c:var(--gha);border-left:1px solid var(--line);padding-left:20px}.sfa-ghn{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}.sfa-ghn b{font-size:38px;font-weight:900;line-height:1;color:var(--c)}.sfa-ghn span{font-size:14px;font-weight:700;color:var(--muted)}',
      '.sfa-ghg{display:grid;grid-template-columns:repeat(auto-fit,minmax(212px,1fr));gap:12px 18px}.sfa-ghk{min-width:0}.sfa-ghk h4{margin:0 0 5px;font-size:11.5px;font-weight:800;letter-spacing:.04em;color:var(--muted)}',
      '.sfa-ghp{position:relative;height:140px;max-width:230px;border:2px solid var(--muted);border-bottom-style:dashed;border-radius:2px}.sfa-ghp .z{position:absolute;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:14px;font-weight:800;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line);background:color-mix(in srgb,var(--c) calc(var(--a)*100%),transparent)}.sfa-ghp .z.ghx{font-size:18px;font-weight:900;box-shadow:inset 0 0 0 2px var(--acc)}.sfa-ghp .z.wl,.sfa-ghp .z.wr{font-size:12px}',
      '.sfa-ghb>div{display:grid;grid-template-columns:minmax(64px,auto) minmax(0,1fr) 26px 34px;gap:7px;align-items:center;height:22px;font-size:13.5px}.sfa-ghb span{white-space:nowrap;color:var(--ink)}.sfa-ghb u{height:9px;border-radius:2px;background:var(--soft);text-decoration:none;overflow:hidden}.sfa-ghb u i{display:block;height:100%;background:var(--c);border-radius:2px}.sfa-ghb .ghx u i{background:var(--acc)}.sfa-ghb b{text-align:right;font-weight:800}.sfa-ghb em{font-style:normal;font-size:11.5px;color:var(--faint);text-align:right}',
      '.sfa-ght{display:flex;gap:5px;align-items:flex-end;height:96px}.sfa-ght>div{flex:1 1 0;min-width:0;max-width:40px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}.sfa-ght b{font-size:13.5px;font-weight:800}.sfa-ght i{width:100%;border-radius:3px 3px 0 0;background:var(--c);min-height:2px}.sfa-ght .ghx i{background:var(--acc)}.sfa-ght .ghx b{color:var(--acc)}.sfa-ght span{font-size:10px;letter-spacing:-.4px;color:var(--faint);margin-top:3px;white-space:nowrap}',
      '.sfa-ghc{display:flex;flex-wrap:wrap;gap:5px}.sfa-ghc span{font-size:13px;font-weight:700;padding:2px 8px;border-radius:5px;background:var(--soft);border:1px solid var(--line);color:var(--ink)}.sfa-ghc span b{margin-left:5px;color:var(--c)}.sfa-ghc span.ghx{border-color:var(--acc)}',
      '.sfa-ghtodo{margin:14px 0 2px;padding:9px 14px;border:1px solid var(--line);border-radius:8px;background:var(--soft)}.sfa-ghtodo small{font-size:11.5px;font-weight:800;letter-spacing:.04em;color:var(--acc)}.sfa-ghtodo ol{margin:5px 0 0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:6px 18px;counter-reset:gh}.sfa-ghtodo li{counter-increment:gh;position:relative;padding-left:28px;font-size:14px;line-height:1.5;color:var(--ink)}.sfa-ghtodo li:before{content:counter(gh);position:absolute;left:0;top:1px;width:20px;height:20px;border-radius:50%;background:var(--acc);color:#fff;font-size:12px;font-weight:800;text-align:center;line-height:20px}',
      '@container (max-width:860px){.sfa-ghsay,.sfa-gh2{grid-template-columns:minmax(0,1fr)}.sfa-ghs.a{border-left:0;padding-left:0;border-top:1px solid var(--line);padding-top:12px;margin-top:12px}}',
      '.sfa-mapread{margin:8px 6px 2px;padding:8px 12px;border-left:4px solid var(--acc);background:var(--soft);border-radius:0 8px 8px 0;font-variant-numeric:tabular-nums}.sfa-mapread p{margin:0;font-size:15px;font-weight:700;line-height:1.45;color:var(--ink)}.sfa-mapread p em{font-style:normal;color:var(--acc)}.sfa-mapread p.s{font-size:13.5px;font-weight:600;color:var(--muted)}.sfa-mapread p.s b{color:var(--ink)}.sfa-mapread p.s:empty{display:none}.sfa-mapread small{display:block;margin-top:2px;font-size:11.5px;color:var(--faint)}',
      '.sfa{--sfu:' + C_US + ';--sfg:' + C_GOOD + ';--sfb:' + C_BAD + ';font-variant-numeric:tabular-nums;container-type:inline-size}',
      '.sfa h3{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.sfa-chips{display:inline-flex;gap:4px;margin-left:auto}.sfa-chips.sm{margin-left:8px}',
      '.sfa-chips button{font:inherit;font-size:12px;font-weight:650;padding:3px 9px;border-radius:6px;border:1px solid var(--line);background:var(--soft);color:var(--muted);cursor:pointer}.sfa-chips button.on{background:var(--acc);border-color:var(--acc);color:#fff}.sfa-chips button:disabled{opacity:.5;cursor:default}.sfa-chips small{font-size:11px;font-weight:500}',
      '.sfa-g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px 28px}@container (max-width:760px){.sfa-g2,.sfa-xg{grid-template-columns:minmax(0,1fr)!important}}',
      '.sfa-say{font-size:17px;font-weight:700;line-height:1.4;margin:2px 0 8px;color:var(--ink)}.sfa-say em{font-style:normal;color:var(--sfu)}.sfa-say.quiet{font-size:14px;font-weight:600;color:var(--muted)}',
      '.sfa-tags{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 10px}.sfa-tags i{font-style:normal;font-size:12px;padding:2px 8px;border-radius:5px;background:var(--soft);border:1px solid var(--line);color:var(--ink)}',
      '.sfa-cap{font-size:12px;color:var(--muted);margin:2px 0 4px;display:flex;align-items:center;gap:6px}.sfa-cap small{color:var(--faint);font-size:11.5px}',
      '.sfa-ev{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(120px,auto);gap:10px;align-items:baseline;padding:6px 0;border-top:1px solid var(--line);font-size:13.5px}.sfa-ev span small{color:var(--faint);font-size:11.5px;margin-left:4px}.sfa-ev b{font-size:15px}.sfa-ev em{font-style:normal;color:var(--muted);font-size:12.5px;text-align:right}',
      '.sfa-gs{display:flex;height:20px;border-radius:5px;overflow:hidden;margin:2px 0 4px;background:var(--soft)}.sfa-gs i{display:flex;align-items:center;justify-content:center;min-width:0}.sfa-gs i span{font-size:11.5px;font-weight:700;color:var(--uin7, #0b1019);white-space:nowrap;overflow:hidden}',
      '.sfa-gs .a,.sfa-leg i.a{background:var(--sfg)}.sfa-gs .e,.sfa-leg i.e{background:var(--uin26, #8a93a0)}.sfa-gs .b,.sfa-leg i.b{background:var(--sfb)}.sfa-leg{display:flex;gap:12px;flex-wrap:wrap;font-size:11.5px;color:var(--muted);margin:0 0 8px}.sfa-leg i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;vertical-align:-1px}.sfa-leg i.u{background:var(--sfu)}.sfa-leg i.t{background:var(--sfb)}.sfa-leg i.o{background:var(--uin26, #8a93a0);border-radius:50%}.sfa-leg i.m{background:var(--sfu);border-radius:50%}',
      '.sfa-bands{width:100%;max-width:420px;height:auto;display:block}.sfa-bands rect.u{fill:var(--sfu)}.sfa-bands rect.t{fill:var(--sfb)}.sfa-bands text{fill:var(--ink);font-size:10.5px}.sfa-bands text.ax{fill:var(--muted)}.sfa-bands .mid{stroke:var(--line)}',
      '.sfa-line{font-size:12.5px;color:var(--muted);margin:2px 0 0}.sfa-line b{color:var(--ink)}.sfa a[data-go]{color:var(--acc);cursor:pointer;text-decoration:underline;text-underline-offset:2px}',
      '.sfa-note{font-size:11.5px;color:var(--faint);margin:10px 0 0;padding-top:7px;border-top:1px solid var(--line)}.sfa-empty{color:var(--muted);font-size:13px;margin:6px 0}.sfa-empty.sm{font-size:12px}',
      '.sfa-row{display:grid;grid-template-columns:118px minmax(0,1fr) 150px;gap:12px;align-items:center;min-height:38px;border-top:1px solid var(--line)}.sfa-row .lab{font-size:13px;color:var(--ink)}.sfa-row .lab small{display:block;font-size:11px;color:var(--faint)}',
      '.sfa-trk{position:relative;height:30px}.sfa-trk::before{content:"";position:absolute;left:0;right:0;top:14px;height:2px;background:var(--line)}.sfa-trk u{position:absolute;top:5px;height:20px;width:2px;background:var(--ink);opacity:.55;margin-left:-1px}',
      '.sfa-dot{position:absolute;top:11px;width:9px;height:9px;margin-left:-4.5px;padding:0;border:0;border-radius:50%;background:var(--uin25, #7d8693);transform:translateY(var(--y,0));cursor:pointer}.sfa-dot b{position:absolute;left:8px;top:-9px;font-size:11px;color:var(--warn,var(--uic3_15_1, #e0a83a))}',
      '.sfa-dot.me{width:15px;height:15px;top:8px;margin-left:-7.5px;background:var(--sfu);border:2px solid var(--ink);z-index:3;transform:none}.sfa-dot.opp{box-shadow:0 0 0 2px var(--panel),0 0 0 4px var(--uic3_16_1, #f2b632);z-index:2}.sfa-dot:focus-visible{outline:2px solid var(--acc)}',
      '.sfa-more{position:absolute;top:-2px;font-size:10.5px;color:var(--muted);transform:translateX(6px)}',
      '.sfa-row .val{display:flex;flex-direction:column;align-items:flex-end;line-height:1.25}.sfa-row .val b{font-size:15px}.sfa-row .val em{font-style:normal;font-size:12px;color:var(--muted)}.sfa-row .val em.good{color:var(--sfg)}.sfa-row .val em.bad{color:var(--sfb)}.sfa-row .val small{font-size:11px;color:var(--faint)}.sfa-mv.up{color:var(--sfg)!important}.sfa-mv.dn{color:var(--sfb)!important}.sfa-pick{color:var(--ink)!important}',
      '.sfa-leg.lt{margin:0 0 2px;column-gap:16px}.sfa-rows{display:grid;grid-template-columns:minmax(0,1fr);column-gap:28px}@container (min-width:1100px){.sfa-rows{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}',
      '.sfa-xg{display:grid;grid-template-columns:minmax(0,520px) minmax(0,1fr);gap:18px;align-items:start}.sfa-sc{width:100%;height:auto;display:block}.sfa-sc text{fill:var(--muted);font-size:11px}.sfa-sc .nm,.sfa-sc .zg,.sfa-sc .zb{paint-order:stroke;stroke:var(--panel);stroke-width:3px;stroke-linejoin:round}.sfa-sc .g{stroke:var(--line)}.sfa-sc .dg{stroke:var(--muted);stroke-dasharray:4 4}.sfa-sc .ax{fill:var(--muted);font-size:11.5px}.sfa-sc .nm{fill:var(--ink);font-size:11.5px}.sfa-sc .zg{fill:var(--sfg);font-size:11.5px}.sfa-sc .zb{fill:var(--sfb);font-size:11.5px}',
      '.sfa-sc .pt{cursor:pointer}.sfa-sc .pt circle{stroke:var(--panel);stroke-width:1.5}.sfa-sc .pt.mid circle{fill:var(--uin26, #8a93a0)}.sfa-sc .pt.good circle{fill:var(--sfg)}.sfa-sc .pt.bad circle{fill:var(--sfb)}.sfa-sc .pt:hover circle{stroke:var(--ink)}',
      '.sfa-li{display:flex;justify-content:space-between;gap:8px;align-items:center;min-height:28px;border-top:1px solid var(--line);font-size:13px;cursor:pointer}.sfa-li small{color:var(--faint);font-size:11.5px}.sfa-li b.good{color:var(--sfg)}.sfa-li b.bad{color:var(--sfb)}',
      'html[data-theme="light"] .sfa{--sfg:var(--uic5_12_1, #1f9d60);--sfb:var(--uic1_12_2, #d0432f);--sfu:var(--uic9_11_2, #2f6fe0)}html[data-theme="light"] .sfa-gs i span{color:#fff}'
    ].join('\n');
    document.head.appendChild(s);
  }

  Y.mods.sfa = { style: style, league: league, xpect: xpect, mapRead: mapRead, goalhub: goalhub, _: { goalsOf: goalsOf, slots: slots, agg: agg, sentence: sentence } };
})();
