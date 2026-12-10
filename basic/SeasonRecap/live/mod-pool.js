/* Yagobi v5.19 — 🗂️ 통합 스카우팅 풀.
   One pool from every place a manager meets a player: the shortlist (📋), the scouting centre's reports (🔭),
   the game's player search list (🔍) and the players seen before (📼). app.js (scModel) merges them, each player once;
   this module keeps the pool's own record per career (careerKey 'scpool'): when and where each player was first seen,
   his value and rating over time, and a scouting diary of what changed (new names, a move, a value jump, a contract
   running down, a signing). Saved searches of 키워드로 찾기 / 말로 찾기 raise "찾던 선수가 나타났어요".
   Visible values only. The scout's one-line verdict is the game's own text and is shown, never scored. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, S = Y.state;
  var MAXP = 300, MAXLOG = 200, MAXH = 12;

  function key(d) { return Y.careerKey(d, 'scpool'); }
  function load(d) { var A = Y.loadJson(key(d), null); if (!A || typeof A !== 'object' || !A.p) A = { v: 1, p: {}, log: [], hits: {} }; A.log = A.log || []; A.hits = A.hits || {}; return A; }
  function days(a, b) { var x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  function M$(n) { n = +n || 0; if (!(n > 0)) return '–'; if (Y.money) return Y.money(n); return n >= 1e6 ? '£' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n > 0 ? '£' + Math.round(n / 1e3) + 'K' : '–'; }
  function tip(t, a) { return Y.scTip ? Y.scTip(t, a) : esc(t + (a ? ' · ' + a : '')); }
  function srcName(k) { var s = (Y.SC_SRC || []).filter(function (x) { return x[0] === k; })[0]; return s ? s[1] + ' ' + s[2] : k; }
  function live(x) { return !x.sticky && x.src && (x.src.list || x.src.scouted || x.src.focus || x.src.search); }
  function trimRaw(r) { var o = {}; for (var k in r) if (r[k] != null && r[k] !== '' && k !== 'ca' && k !== 'pa') o[k] = r[k]; return o; }   // capa-scout-v1: hidden CA/PA never stored
  function addLog(A, d, k, x, text) { A.log.push({ t: d.gameDate, k: k, key: x.key, n: x.name, id: x.raw && x.raw.id != null ? x.raw.id : null, c: x.clubId != null ? x.clubId : null, x: text || '' }); }

  // ── the record: run on every data refresh, cheap when nothing changed ──
  function tick(d) {
    if (!d || !d.gameDate || !d.club) return;
    var M = Y.scModel(d), now = (M.pool || []).filter(live);
    var sig = d.gameDate + '|' + now.map(function (x) { return x.key + ':' + Object.keys(x.src).sort().join('') + ':' + (x.value || 0) + ':' + (x.club || ''); }).join(',');
    var A = load(d); if (A.sig === sig) return;
    if (!now.length && !Object.keys(A.p).length) return;
    var first = !Object.keys(A.p).length, seen = {}, news = [], mineNames = {};
    (M.mine || []).forEach(function (x) { mineNames[x.name] = 1; });
    now.forEach(function (x) {
      seen[x.key] = 1;
      var e = A.p[x.key], srcs = Object.keys(x.src).filter(function (k) { return k !== 'mem'; });
      if (!e) {
        e = A.p[x.key] = { n: x.name, f: d.gameDate, l: d.gameDate, src: {}, c: x.club || '', h: [] };
        srcs.forEach(function (k) { e.src[k] = d.gameDate; });
        if (!first) { addLog(A, d, 'new', x, srcs.map(srcName).join(' · ')); news.push(x); }
      } else {
        srcs.forEach(function (k) {
          if (e.src[k] && !(e.gone && e.gone[k])) return;
          var back = e.gone && e.gone[k] ? days(e.gone[k], d.gameDate) : null;
          if (e.gone) delete e.gone[k];
          if (back != null && back <= 7 && k !== 'list') return;
          e.src[k] = d.gameDate;
          if (k === 'list') addLog(A, d, 'up', x, '영입 명단에 올렸어요');
          else if (k === 'scouted') addLog(A, d, 'rep', x, '스카우트 보고가 올라왔어요');
        });
        if (x.club && e.c && x.club !== e.c) addLog(A, d, 'move', x, e.c + ' → ' + x.club);
        var last = e.h.length ? e.h[e.h.length - 1] : null;
        if (last && last[1] && x.value && Math.abs(x.value - last[1]) / last[1] >= 0.2) addLog(A, d, 'val', x, (x.value > last[1] ? '+' : '') + Math.round((x.value / last[1] - 1) * 100) + '% (' + M$(last[1]) + ' → ' + M$(x.value) + ')');
        if (x.months != null && x.months >= 0 && x.months <= 6 && !e.free) { e.free = 1; addLog(A, d, 'free', x, '계약 ' + x.months + '개월 남음 · 사전 계약 가능'); }
        e.l = d.gameDate; e.c = x.club || e.c;
      }
      if (x.months != null && x.months >= 0 && x.months <= 6) e.free = 1;
      var h = e.h, hl = h[h.length - 1], pt = [d.gameDate, x.value ? Math.round(x.value) : null, x.rating || null, x.club || ''];
      if (!hl || hl[0] !== d.gameDate && (hl[1] !== pt[1] || hl[2] !== pt[2] || hl[3] !== pt[3])) { h.push(pt); if (h.length > MAXH) h.splice(1, 1); }
      e.raw = trimRaw(x.raw); e.n = x.name;
    });
    // Who left a list since last time: off the shortlist, or signed by us.
    Object.keys(A.p).forEach(function (k) {
      var e = A.p[k]; if (seen[k] || !e.src) return;
      e.gone = e.gone || {};
      if (mineNames[e.n] && !e.signed) { e.signed = d.gameDate; addLog(A, d, 'sign', { key: k, name: e.n, raw: e.raw || {}, clubId: e.raw && e.raw.clubId }, '우리 선수가 됐어요'); return; }
      if (e.src.list && !e.gone.list && !e.signed) { e.gone.list = d.gameDate; addLog(A, d, 'drop', { key: k, name: e.n, raw: e.raw || {}, clubId: e.raw && e.raw.clubId }, '영입 명단에서 빠졌어요'); }
      Object.keys(e.src).forEach(function (s) { if (!e.gone[s]) e.gone[s] = d.gameDate; });
    });
    if (first) A.log.push({ t: d.gameDate, k: 'start', key: '', n: '', x: '후보 ' + now.length + '명으로 기록을 시작했어요' });
    // Keep the record small: the oldest unseen players without a board entry go first.
    var ks = Object.keys(A.p);
    if (ks.length > MAXP) {
      var board = ((S.scS || Y.scStore(d)).board) || {};
      ks.filter(function (k) { return !seen[k] && !board[k]; }).sort(function (a, b) { return String(A.p[a].l).localeCompare(String(A.p[b].l)); }).slice(0, ks.length - MAXP).forEach(function (k) { delete A.p[k]; });
    }
    if (A.log.length > MAXLOG) A.log = A.log.slice(-MAXLOG);
    A.sig = sig;
    Y.saveJson(key(d), A);
    S.poolA = A;
    if (news.length) alerts(d, news);
  }

  // Saved searches (키워드로 찾기 · 말로 찾기) against the newcomers: "찾던 선수가 나타났어요".
  function alerts(d, news) {
    var P = Y.loadJson(Y.careerKey(d, 'scsearch'), []) || []; if (!P.length) return;
    Y.loadMod('search', function () {
      var SQ = Y.mods.search; if (!SQ || !S.data) return;
      var M = Y.scModel(d), A = load(d), M2 = {}, hit = 0;
      for (var k in M) M2[k] = M[k];
      M2.list = news;
      P.forEach(function (p) {
        var q = p.q || {}; if (!q.pos) return;
        var rows = SQ.run(d, M2, { pos: q.pos, t: q.t || {}, c: q.c || {}, vmax: q.vmax || 0, wmax: q.wmax || 0, nat: q.nat || '', scope: 'list', rank: false });
        rows.filter(function (r) { return r.score >= 60 && !A.hits[p.name + '|' + r.pl.key]; }).slice(0, 2).forEach(function (r) {
          A.hits[p.name + '|' + r.pl.key] = d.gameDate; hit++;
          addLog(A, d, 'hit', r.pl, '"' + p.name + '" 검색에 맞아요 · ' + Math.round(r.score) + '점');
          if (hit <= 2) Y.toast('🔔', '찾던 선수가 나타났어요', p.name + ' · ' + r.pl.name + ' (' + Math.round(r.score) + '점)', 'scout');
        });
      });
      if (hit) { Y.saveJson(key(d), A); S.poolA = A; }
    });
  }

  // ── the tab ──
  var SORTS = [['score', '추천순'], ['new', '새로 온 순'], ['trend', '몸값 흐름'], ['deal', '계약 임박']];
  var EV = { 'new': ['🆕', 'n'], up: ['📋', 'u'], rep: ['🔭', 'r'], move: ['✈️', 'm'], val: ['💷', 'v'], free: ['⏳', 'f'], sign: ['🖊️', 's'], drop: ['➖', 'x'], hit: ['🔔', 'h'], start: ['🗂️', 'n'] };

  function spark(h) {
    var pts = (h || []).filter(function (p) { return p[1]; }); if (pts.length < 2) return '<i class="pl-sp none"></i>';
    var vs = pts.map(function (p) { return p[1]; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), W = 54, H = 18;
    var xy = pts.map(function (p, i) { return [Math.round(i * W / (pts.length - 1) * 10) / 10, Math.round((H - 2 - (hi === lo ? (H - 4) / 2 : (p[1] - lo) / (hi - lo) * (H - 4))) * 10) / 10]; });
    var up = vs[vs.length - 1] >= vs[0];
    return '<svg class="pl-sp ' + (up ? 'up' : 'dn') + '" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><polyline points="' + xy.map(function (p) { return p.join(','); }).join(' ') + '"/><circle cx="' + xy[xy.length - 1][0] + '" cy="' + xy[xy.length - 1][1] + '" r="2.2"/></svg>';
  }
  function trendOf(e) { var pts = ((e && e.h) || []).filter(function (p) { return p[1]; }); return pts.length >= 2 ? pts[pts.length - 1][1] / pts[0][1] - 1 : null; }

  var SHORT = { GK: 'GK', CB: 'CB', FB: '풀백', DM: 'DM', CM: 'CM', AM: 'AM', W: '윙어', ST: 'ST' };
  function poolTab(d, M) {
    var A = S.poolA || load(d), purpose = S.scPurpose || 'now', pos = S.plPos || 'ALL', sort = S.plSort || 'score', st = S.scS || Y.scStore(d), board = st.board || {};
    var B = Y.scBest ? Y.scBest(d, purpose) : {};   // sc-one-v1: the same grade as 🎯 추천 (his best spot in the formation)
    var L = M.list.map(function (x) {
      var g = x.groups[0] || 'CM', e = A.p[x.key] || null, b = B[x.key];
      return { pl: x, g: b ? b.group : g, slot: b ? b.slot : null, e: e, ev: b ? b.ev : Y.scEval(d, M, x, g, null, purpose === 'value' ? 'now' : purpose), age: e ? days(e.f, d.gameDate) : null, tr: trendOf(e) };
    });
    var groups = {}; L.forEach(function (r) { r.pl.groups.forEach(function (g) { groups[g] = (groups[g] || 0) + 1; }); });
    var rows = pos === 'ALL' ? L : L.filter(function (r) { return r.pl.groups.indexOf(pos) >= 0; });
    var lgF = S.plLg || ''; if (lgF && !L.some(function (r) { return lgOf(r.pl) === lgF; })) lgF = S.plLg = '';   // lg-map-v1: a league tile filters the list
    if (lgF) rows = rows.filter(function (r) { return lgOf(r.pl) === lgF; });
    rows.sort(sort === 'new' ? function (a, b) { return (a.age == null ? 1e9 : a.age) - (b.age == null ? 1e9 : b.age) || b.ev.total - a.ev.total; }
      : sort === 'trend' ? function (a, b) { return (b.tr == null ? -9 : b.tr) - (a.tr == null ? -9 : a.tr) || b.ev.total - a.ev.total; }
      : sort === 'deal' ? function (a, b) { return (a.pl.months == null ? 999 : a.pl.months) - (b.pl.months == null ? 999 : b.pl.months) || b.ev.total - a.ev.total; }
      : function (a, b) { return b.ev.total - a.ev.total || (b.ev.pre || 0) - (a.ev.pre || 0); });   // world-blind-v1: ties at the cap keep the uncapped order
    var fresh = L.filter(function (r) { return r.age != null && r.age <= 7; }).length, rising = L.filter(function (r) { return r.tr != null && r.tr >= 0.1; }).length;
    var deal = L.filter(function (r) { return r.pl.months != null && r.pl.months >= 0 && r.pl.months <= 6; }).length, onIt = L.filter(function (r) { return r.pl.raw.onIt; }).length;
    var kp = function (n, l, t, cls) { return '<div class="pl-k ' + (cls || '') + '" data-mctip="' + tip(l + ' ' + n + '명', t) + '"><b>' + n + '</b><small>' + l + '</small></div>'; };
    var more = S.scMore, shown = more ? rows : rows.slice(0, 8);
    var left = '<div class="card pl-card"><h3>🗂️ 후보 풀<small>' + rows.length + '명 · 출처 상관없이 한 사람은 한 번만</small>' + (lgF ? '<button type="button" class="ghost sm pl-lgx" data-pllg="">리그: ' + esc(lgF) + ' ✕</button>' : '') + '</h3>'
      + '<div class="pl-kpis">' + kp(L.length, '전체', '지금 켜 둔 출처의 후보') + kp(fresh, '이번 주 새 얼굴', '7일 안에 처음 본 선수', fresh ? 'hi' : '') + kp(rising, '몸값 오름', '처음 본 뒤 10% 넘게 오른 선수', rising ? 'warn' : '') + kp(deal, '사전 계약', '계약 6개월 이하', deal ? 'hi' : '') + kp(onIt, '스카우트 중', '지금 스카우트가 보고 있는 선수') + '</div>'
      + '<div class="pl-ctl"><div class="seg small sc-pos"><button type="button" data-plpos="ALL" class="' + (pos === 'ALL' ? 'on' : '') + '">전체</button>' + Y.SC_POSN.filter(function (p) { return p[0] !== 'ALL'; }).map(function (p) { var n = groups[p[0]] || 0; return '<button type="button" data-plpos="' + p[0] + '" class="' + (pos === p[0] ? 'on' : '') + (n ? '' : ' zero') + '" data-mctip="' + tip(p[1], n + '명') + '">' + esc(SHORT[p[0]] || p[1]) + '<em>' + n + '</em></button>'; }).join('') + '</div>'
      + '<div class="seg small pl-sort">' + SORTS.map(function (s) { return '<button type="button" data-plsort="' + s[0] + '" class="' + (sort === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + '</div></div>'
      + (rows.length ? '<div class="pl-rows">' + shown.map(function (r, i) { return rowHtml(d, r, i, board); }).join('') + '</div>' + (rows.length > 8 ? '<button type="button" class="ghost sc-moreb" data-scmore>' + (more ? '접기 ▴' : '더보기 ▾ (' + (rows.length - 8) + '명)') + '</button>' : '')
        : '<p class="empty">' + (L.length ? '이 포지션 후보가 없어요. 게임에서 이 포지션 선수를 검색하거나 쇼트리스트에 넣어 보세요.' : '켜 둔 출처에 후보가 없어요. 위의 출처 버튼을 켜 보세요.') + '</p>') + '</div>';
    var right = diaryCard(d, M, A) + mixCard(d, M, L) + savedCard(d, M);
    return '<div class="cols sc-cols pl-cols"><div class="stack">' + left + '</div><div class="stack">' + right + '</div></div>';
  }

  function rowHtml(d, r, i, board) {
    var pl = r.pl, e = r.e, b = board[pl.key], stg = b ? Y.SC_STAGES.filter(function (s) { return s[0] === b.st; })[0] : null, vd = Y.scVerdict(r.ev.total);
    var seen = e ? (r.age === 0 ? '오늘 처음' : r.age != null ? (r.age < 60 ? r.age + '일 전' : Math.round(r.age / 30) + '달 전') + ' 발견' : '') : '';
    var firstSrc = e && e.src ? Object.keys(e.src).sort(function (a, c) { return String(e.src[a]).localeCompare(String(e.src[c])); })[0] : null;
    var rec = pl.raw.rec ? '<q data-mctip="' + tip('스카우트 한 줄 평', '게임 스카우트가 쓴 말 그대로예요 · 야고비 점수에는 쓰지 않아요') + '">' + esc(pl.raw.rec) + '</q>' : '';
    var tr = r.tr, trTxt = tr == null ? '' : '<b class="' + (tr >= 0.05 ? 'up' : tr <= -0.05 ? 'dn' : '') + '">' + (tr > 0 ? '+' : '') + Math.round(tr * 100) + '%</b>';
    var hist = e && e.h ? e.h.filter(function (p) { return p[1]; }) : [];
    var trTip = hist.length ? tip('몸값 흐름 · ' + hist.length + '번 기록', hist.slice(-4).map(function (p) { return Y.ymd(p[0]) + ' ' + M$(p[1]); }).join(' · ')) : tip('몸값 흐름', '두 번 넘게 보면 선이 그려져요');
    return '<div class="sc-row pl-row' + (pl.src && pl.src.mem ? ' mem' : '') + '" data-scp="' + esc(pl.key) + '"><b class="sc-no">' + (i + 1) + '</b>' + Y.scFace(pl, 'face')
      + '<div class="sc-who"><b>' + esc(pl.name) + (pl.clubId != null ? Y.clubLogo(pl.clubId) : '') + (stg ? '<i class="pl-stg" data-mctip="' + tip('영입 보드: ' + stg[1]) + '">' + stg[2] + '</i>' : '') + (pl.raw.onIt ? '<i class="pl-on" data-mctip="' + tip('스카우트가 지금 보는 중') + '">🔎</i>' : '') + '</b><small>' + Y.scSub(pl) + '</small>'
      + '<span class="pl-meta">' + (Y.scSrcBadges ? Y.scSrcBadges(pl) : '') + (seen ? '<em data-mctip="' + tip('처음 본 날 ' + Y.ymd(e.f), firstSrc ? '처음 본 곳: ' + srcName(firstSrc) : '') + '">' + esc(seen) + '</em>' : '') + (pl.months != null && pl.months >= 0 && pl.months <= 12 ? '<em class="ct">계약 ' + pl.months + '개월</em>' : '') + rec + '</span></div>'
      + '<div class="pl-tr" data-mctip="' + trTip + '">' + spark(e && e.h) + '<small>' + esc(Y.scMoneyText(pl)) + '</small>' + trTxt + '</div>'
      + '<div class="sc-tot">' + (Y.scGradeHtml ? Y.scGradeHtml(r.ev.total, null, null, r.pl) : '<b>' + Math.round(r.ev.total) + '</b>') + '<small>' + (r.slot && Y.scSlotName ? Y.scSlotName(d, r.slot) + ' 자리' : esc(Y.SC_GKO[r.g] || r.g)) + '</small></div></div>';
  }

  function diaryCard(d, M, A) {
    var by = {}; (M.all || []).forEach(function (x) { by[x.key] = x; });
    var lg = A.log.slice(-18).reverse(), out = '', lastT = null;
    lg.forEach(function (g) {
      if (g.t !== lastT) { out += '<div class="pl-dd">' + esc(Y.ymd(g.t)) + (g.t === d.gameDate ? ' · 오늘' : '') + '</div>'; lastT = g.t; }
      var ev = EV[g.k] || ['•', 'n'], pl = by[g.key];
      out += '<div class="pl-ev ' + ev[1] + '"' + (pl ? ' data-scp="' + esc(g.key) + '"' : '') + '><i>' + ev[0] + '</i>' + (g.n ? Y.faceHtml(g.id, g.n, 'face xs', g.c != null ? g.c : null) + '<b>' + esc(g.n) + '</b>' : '') + '<span>' + esc(g.x) + '</span></div>';
    });
    var cnt = {}; A.log.forEach(function (g) { cnt[g.k] = (cnt[g.k] || 0) + 1; });
    var tot = Object.keys(A.p).length;
    return '<div class="card pl-diary"><h3>📜 스카우팅 일지<small>지금까지 ' + tot + '명을 봤어요</small></h3>'
      + '<div class="pl-dsum">' + [['new', '발견'], ['up', '명단 올림'], ['val', '몸값 변동'], ['sign', '영입']].map(function (k) { return '<span><i>' + EV[k[0]][0] + '</i><b>' + (cnt[k[0]] || 0) + '</b><small>' + k[1] + '</small></span>'; }).join('') + '</div>'
      + (out ? '<div class="pl-dlist">' + out + '</div>' : '<p class="empty">아직 기록이 없어요. 게임 날짜가 지나면서 새 후보 · 이적 · 몸값 변화가 여기에 쌓여요.</p>') + '</div>';
  }

  // Where the pool is thick or thin, set beside the squad's own needs (the same diagnosis as 추천 순위).
  function mixCard(d, M, L) {
    var slots = []; try { slots = Y.scSlots(d) || []; } catch (e) { slots = []; }
    var need = {}; slots.forEach(function (s) { if (!need[s.group] || s.score < need[s.group].score) need[s.group] = s; });
    var G = Y.SC_POSN.filter(function (p) { return p[0] !== 'ALL'; }), max = 1, by = {};
    G.forEach(function (p) { by[p[0]] = { n: 0, good: 0 }; });
    L.forEach(function (r) { var g = by[r.pl.groups[0]]; if (!g) return; g.n++; if (r.ev.total >= 62) g.good++; });
    G.forEach(function (p) { max = Math.max(max, by[p[0]].n); });
    var src = (Y.SC_SRC || []).map(function (s) { return [s, L.filter(function (r) { return r.pl.src && r.pl.src[s[0]]; }).length]; }), stot = Math.max(1, L.length);
    var thin = G.filter(function (p) { var s = need[p[0]]; return s && s.lv && s.lv !== 'good' && by[p[0]].good === 0; });
    var mv = S.plMix === 'lg' ? 'lg' : 'pos', seg = '<span class="seg small pl-mixv"><button type="button" data-plmix="pos" class="' + (mv === 'pos' ? 'on' : '') + '">자리별</button><button type="button" data-plmix="lg" class="' + (mv === 'lg' ? 'on' : '') + '">리그별</button></span>';
    if (mv === 'lg') return '<div class="card pl-mix"><h3>📊 풀 구성<small>후보가 어느 리그에 몰려 있나 · 칸을 누르면 그 리그만</small>' + seg + '</h3>' + lgMap(d, L, need) + '</div>';
    return '<div class="card pl-mix"><h3>📊 풀 구성<small>자리별 후보 · 진한 칸 = 추천(62점+)</small>' + seg + '</h3>'
      + '<div class="pl-srcbar">' + src.filter(function (x) { return x[1]; }).map(function (x) { return '<i class="sb-' + x[0][0] + '" style="flex:' + x[1] + '" data-mctip="' + tip(x[0][1] + ' ' + x[0][2] + ' ' + x[1] + '명', Math.round(x[1] / stot * 100) + '% · 한 선수가 여러 곳에 있으면 모두 셉니다') + '">' + x[0][1] + ' ' + x[1] + '</i>'; }).join('') + '</div>'
      + '<div class="pl-pos">' + G.map(function (p) {
        var g = by[p[0]], s = need[p[0]], lv = s ? s.lv : '';
        return '<div class="pl-pr ' + esc(lv || '') + '" data-plpos="' + p[0] + '" data-mctip="' + tip(p[1] + ' 후보 ' + g.n + '명', '추천 ' + g.good + '명' + (s ? ' · 우리 팀 이 자리: ' + (lv === 'bad' ? '급함' : lv === 'warn' ? '주의' : '탄탄') : '')) + '"><span>' + esc(p[1]) + '</span><div class="pb-bar"><i class="all" style="width:' + Math.round(g.n / max * 100) + '%"></i><i class="good" style="width:' + Math.round(g.good / max * 100) + '%"></i></div><b>' + g.n + '</b></div>';
      }).join('') + '</div>'
      + (thin.length ? '<p class="pl-warn">⚠️ <b>' + thin.map(function (p) { return esc(p[1]); }).join(' · ') + '</b> 보강이 필요한데 추천할 후보가 없어요. 게임에서 이 자리를 검색해 보세요.</p>' : '') + '</div>';
  }

  // lg-map-v1 (jacob 12-08 '영입 후보 지도'): the pool by the league each candidate plays in (FM's division text; nation when the
  // league is unknown). Tiles, not a world map: drawn once when the card is open, no picture files. Read only.
  function lgOf(pl) { var r = pl && pl.raw || {}; return String(r.division || '').trim() || (r.nation ? String(r.nation).trim() + ' (리그 모름)' : '리그 모름'); }
  function lgMap(d, L, need) {
    if (!L.length) return '<p class="empty">후보가 없어요.</p>';
    var by = {}, ours = String(d.division || '').trim();
    L.forEach(function (r) { var k = lgOf(r.pl), o = by[k] || (by[k] = { k: k, n: 0, good: 0, g: {} }); o.n++; if (r.ev.total >= 62) o.good++; var g = r.pl.groups[0]; if (g) o.g[g] = (o.g[g] || 0) + 1; });
    var A = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.n - a.n || b.good - a.good; }), top = A.slice(0, 7), rest = A.slice(7);
    if (rest.length) { var o = { k: '그 밖의 리그 ' + rest.length + '곳', n: 0, good: 0, g: {}, rest: 1 }; rest.forEach(function (x) { o.n += x.n; o.good += x.good; }); top.push(o); }
    var mx = Math.max.apply(null, top.map(function (x) { return x.n; })), nm = {}; (Y.SC_POSN || []).forEach(function (p) { nm[p[0]] = p[1]; });
    var tile = function (x) {
      var gs = Object.keys(x.g).sort(function (a, b) { return x.g[b] - x.g[a]; }).slice(0, 2).map(function (g) { return esc(nm[g] || g) + ' ' + x.g[g]; }).join(' · ');
      return '<button type="button" class="pl-lt' + (x.k === S.plLg ? ' on' : '') + (x.k === ours ? ' ours' : '') + '"' + (x.rest ? ' disabled' : ' data-pllg="' + esc(x.k) + '"') + ' style="--a:' + (0.06 + 0.22 * x.n / mx).toFixed(2) + '"><span class="t">' + esc(x.k) + (x.k === ours ? ' <em>우리 리그</em>' : '') + '</span><b>' + x.n + '</b><small>' + (x.good ? '추천 ' + x.good + (gs ? ' · ' : '') : '') + gs + '</small></button>';
    };
    var tot = L.length, say = [], t0 = A[0];
    if (tot >= 8 && t0 && t0.n / tot >= 0.5) say.push('후보 ' + Math.round(t0.n / tot * 100) + '%가 <b>' + esc(t0.k) + '</b>에 몰려 있어요. 다른 리그도 검색하면 고를 폭이 넓어져요.');
    Object.keys(need || {}).forEach(function (g) {
      var s = need[g]; if (!s || s.lv !== 'bad') return;
      var where = A.filter(function (x) { return !x.rest && L.some(function (r) { return lgOf(r.pl) === x.k && r.pl.groups[0] === g && r.ev.total >= 62; }); });
      if (where.length === 1) say.push('급한 자리 <b>' + esc(nm[g] || g) + '</b> 추천 후보는 <b>' + esc(where[0].k) + '</b>에만 있어요.');
    });
    return '<div class="pl-lgm">' + top.map(tile).join('') + '</div>' + (say.length ? '<p class="pl-lgs">' + say.slice(0, 2).join(' ') + '</p>' : '');
  }

  // v5.19: an empty 저장한 검색 card offers one-click searches for the spots the squad needs most.
  function quickStarts(d) {
    var slots = []; try { slots = Y.scSlots(d) || []; } catch (e) { }
    var seen = {}, need = slots.filter(function (s) { return s.lv && s.lv !== 'good'; }).sort(function (a, b) { return a.score - b.score; }).filter(function (s) { if (seen[s.group]) return false; seen[s.group] = 1; return true; }).slice(0, 4);
    if (!need.length) return '';
    var nm = {}; (Y.SC_POSN || []).forEach(function (p) { nm[p[0]] = p[1]; });
    return '<div class="pl-qs"><small>급한 자리부터 찾아보기</small>' + need.map(function (s) { return '<button type="button" class="ghost ' + esc(s.lv) + '" data-plqs="' + esc(s.group) + '"><i></i>' + esc(nm[s.group] || s.group) + '<em>점수 ' + s.score + '</em></button>'; }).join('') + '</div>';
  }
  function savedCard(d, M) {
    var P = Y.loadJson(Y.careerKey(d, 'scsearch'), []) || [], SQ = Y.mods.search;
    if (!P.length) return '<div class="card pl-saved"><h3>🔔 저장한 검색<small>새 후보가 맞으면 알려 드려요</small></h3><p class="pl-svhint">키워드로 찾기에서 <b>💾 이 검색 저장</b>을 누르면, 새로 들어온 후보 중 맞는 선수를 알려 드려요.</p>' + quickStarts(d) + '</div>';
    if (!SQ) Y.loadMod('search', function () { if (S.scTab === 'pool' && S.data) Y.renderScout(S.data); });
    var A = S.poolA || load(d);
    return '<div class="card pl-saved"><h3>🔔 저장한 검색<small>새 후보가 맞으면 알려 드려요</small></h3>' + P.map(function (p, i) {
      var q = p.q || {}, rows = SQ && q.pos ? SQ.run(d, M, { pos: q.pos, t: q.t || {}, c: q.c || {}, vmax: q.vmax || 0, wmax: q.wmax || 0, nat: q.nat || '', scope: 'list', rank: false }) : null;
      var good = rows ? rows.filter(function (r) { return r.score >= 60; }) : null, top = good && good[0];
      var hits = Object.keys(A.hits || {}).filter(function (k) { return k.indexOf(p.name + '|') === 0; }).length;
      return '<div class="pl-sv" data-plpreset="' + i + '"><b>' + esc(p.name) + '</b><span>' + (good ? '<em class="' + (good.length ? 'hi' : '') + '">' + good.length + '명</em>' : '<em>…</em>') + (top ? Y.scFace(top.pl, 'face xs') + '<small>' + esc(Y.lastName(top.pl.name)) + ' ' + Math.round(top.score) + '</small>' : '') + (hits ? '<i data-mctip="' + tip('지금까지 알림 ' + hits + '번') + '">🔔' + hits + '</i>' : '') + '</span></div>';
    }).join('') + '</div>';
  }

  function inScout(e) { var v = document.getElementById('view-scout'); return v && e.target.closest && v.contains(e.target); }
  document.addEventListener('click', function (e) {
    if (!inScout(e) || !S.data || S.scTab !== 'pool') return;
    var b, d = S.data, again = function () { S.scMore = false; Y.renderScout(d); };
    if ((b = e.target.closest('[data-plmix]'))) { e.stopPropagation(); S.plMix = b.getAttribute('data-plmix'); Y.renderScout(d); return; }
    if ((b = e.target.closest('[data-pllg]'))) { e.stopPropagation(); var lg = b.getAttribute('data-pllg'); S.plLg = S.plLg === lg ? '' : lg; again(); return; }
    if ((b = e.target.closest('[data-plpos]'))) { e.stopPropagation(); S.plPos = b.getAttribute('data-plpos'); again(); return; }
    if ((b = e.target.closest('[data-plsort]'))) { e.stopPropagation(); S.plSort = b.getAttribute('data-plsort'); again(); return; }
    if ((b = e.target.closest('[data-plqs]'))) { e.stopPropagation(); var q0 = S.scQ || (S.scQ = { pos: 'ST', t: {}, c: {}, vmax: 0, wmax: 0, nat: '', scope: 'list', rank: false }); q0.pos = b.getAttribute('data-plqs'); q0.t = {}; q0.c = {}; q0.vmax = 0; q0.wmax = 0; q0.nat = ''; S.scTab = 'kw'; again(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-plpreset]'))) {
      e.stopPropagation(); var p = (Y.loadJson(Y.careerKey(d, 'scsearch'), []) || [])[+b.getAttribute('data-plpreset')]; if (!p) return;
      var x = p.q || {}, q = S.scQ || (S.scQ = { pos: 'ST', t: {}, c: {}, vmax: 0, wmax: 0, nat: '', scope: 'list', rank: false });
      q.pos = x.pos || q.pos; q.t = x.t || {}; q.c = x.c || {}; q.vmax = x.vmax || 0; q.wmax = x.wmax || 0; q.nat = x.nat || '';
      S.scTab = 'kw'; again(); window.scrollTo(0, 0); return;
    }
  }, true);

  Y.mods.pool = { tick: tick, poolTab: poolTab, load: load };
})();
