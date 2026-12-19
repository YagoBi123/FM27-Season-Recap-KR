/* Yagobi · 감독 공약. Pick up to three in the first quarter. Missed goals cost no coins. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.pledge) return;
  var esc = Y.esc, num = Y.num || function (n) { return String(n); };
  var DIFF = { easy: ['쉬움', 0.6, '🙂'], normal: ['보통', 1.2, '😤'], bold: ['무모함', 2.4, '🔥'] };
  var MAXP = 3;

  // Helpers
  function key(d) { return Y.careerKey ? Y.careerKey(d, 'pledge') : 'yagobi.pledge.' + (d.career || d.club || ''); }
  function load(d) { var s = Y.loadJson(key(d), null); if (!s || typeof s !== 'object') s = {}; s.hist = s.hist || []; return s; }
  function save(d, s) { try { if (Y.saveJson(key(d), s) !== false) return true; } catch (e) { } s._t = 0; return false; }
  function st(d) { return d.status || {}; }
  // Use played + remaining for split leagues.
  function games(d) { var t = st(d), z = +t.size || 20, g = Math.max(10, (z - 1) * 2); return t.remaining != null && (+t.played || 0) + (+t.remaining || 0) > 0 ? Math.max((+t.played || 0) + (+t.remaining || 0), +t.played || 0) : g; }
  function played(d) { return +st(d).played || 0; }
  // Compare only seasons at the same club.
  function lastLine(d) { var L = (d.seasonLines || []).filter(function (x) { return x && !x.current && x.played && (!x.club || !d.club || x.club === d.club); }); return L[L.length - 1] || null; }
  function rec(d) { return d.records || {}; }
  function yDeb(d) { var y = (d.youth || {}).debuts; return Array.isArray(y) ? y.length : +y || 0; }
  function avgAge(d) { var L = (d.squad || []).filter(function (p) { return p && p.age; }); return L.length ? L.reduce(function (a, p) { return a + p.age; }, 0) / L.length : 0; }
  function perMatch() { var v = 0; try { v = Y.shop && Y.shop.perMatch ? Y.shop.perMatch() : 0; } catch (e) { } return Math.max(300, v || 0); }
  function pay(diff) { return Math.round(perMatch() * DIFF[diff][1] / 10) * 10; }
  function r5(x) { return Math.max(1, Math.round(x)); }

  // Targets are fixed at announcement. ge = minimum, le = maximum, keep = unbroken.
  var LIST = [
    { id: 'goals', short: function (n) { return n + '골'; }, ic: '⚽', name: function (n) { return '리그 ' + n + '골'; }, tip: '리그 득점',
      base: function (d) { var l = lastLine(d); return l ? l.gf / l.played * games(d) : games(d) * 1.35; },
      t: { easy: 0.9, normal: 1.05, bold: 1.25 }, kind: 'ge', val: function (d) { return +st(d).goalsFor || 0; }, pace: true },
    { id: 'ga', short: function (n) { return n + '실점 이하'; }, ic: '🧱', name: function (n) { return '리그 실점 ' + n + '골 이하'; }, tip: '리그 실점',
      base: function (d) { var l = lastLine(d); return l ? l.ga / l.played * games(d) : games(d) * 1.35; },
      t: { easy: 1.1, normal: 0.95, bold: 0.78 }, kind: 'le', val: function (d) { return +st(d).goalsAgainst || 0; }, pace: true },
    { id: 'pos', short: function (n) { return n + '위 이내'; }, ic: '📈', name: function (n) { return '리그 ' + n + '위 이내'; }, tip: '리그 순위',
      base: function (d) { var l = lastLine(d), z = +st(d).size || 20; return l && l.division === d.division ? l.pos : Math.round(z * 0.5); },
      t: { easy: 2, normal: 0, bold: -3 }, add: true, kind: 'le', val: function (d) { return +st(d).position || 0; } },
    { id: 'cs', short: function (n) { return n + '회'; }, ic: '🧤', name: function (n) { return '무실점 ' + n + '경기'; }, tip: '시즌 무실점 경기 (모든 대회)',
      base: function (d) { return games(d) * 0.27; }, t: { easy: 0.8, normal: 1, bold: 1.35 }, kind: 'ge', val: function (d) { return +rec(d).cleanSheets || 0; }, pace: true },
    { id: 'win', short: function (n) { return n + '연승'; }, ic: '🔥', name: function (n) { return n + '연승'; }, tip: '시즌 최다 연승', fixed: { easy: 3, normal: 5, bold: 8 }, kind: 'ge', val: function (d) { return Math.max(+rec(d).longestWin || 0, +st(d).winRun || 0); } },
    { id: 'unb', short: function (n) { return n + '경기'; }, ic: '🛡️', name: function (n) { return n + '경기 연속 무패'; }, tip: '시즌 최다 무패', fixed: { easy: 6, normal: 10, bold: 16 }, kind: 'ge', val: function (d) { return Math.max(+rec(d).longestUnbeaten || 0, +st(d).unbeatenRun || 0); } },
    { id: 'home', ic: '🏰', name: function () { return '홈 무패'; }, tip: '이번 시즌 홈 경기에서 한 번도 안 지기', fixed: { bold: 0 }, kind: 'keep', ok: function (d) { return !(+((rec(d).home || {}).lost) > 0); }, val: function (d) { return +((rec(d).home || {}).lost) || 0; }, need: function (d) { return +((rec(d).home || {}).played) || 0; } },
    { id: 'derby', ic: '⚔️', name: function (d) { return '라이벌전 무패'; }, tip: '라이벌과의 경기에서 안 지기 (최소 1경기)', fixed: { normal: 0 }, kind: 'keep', delta: true,
      val: function (d) { var r = (d.extras || {}).rival; return r ? +r.lost || 0 : 0; }, need: function (d, p) { var r = (d.extras || {}).rival; return r ? (+r.played || 0) - (p.b2 || 0) : 0; }, b2: function (d) { var r = (d.extras || {}).rival; return r ? +r.played || 0 : 0; },
      ok: function (d) { return !!((d.extras || {}).rival); }, label: function (d) { var r = (d.extras || {}).rival; return r && r.team ? esc(r.team) + '전 무패' : '라이벌전 무패'; } },
    { id: 'youth', short: function (n) { return n + '명'; }, ic: '🌱', name: function (n) { return '유스 ' + n + '명 1군 데뷔'; }, tip: '유스 출신 1군 데뷔', fixed: { easy: 1, normal: 2, bold: 4 }, kind: 'ge', delta: true, val: yDeb, ok: function (d) { return !!d.youth; } },
    { id: 'net', ic: '💷', name: function () { return '순이적 흑자'; }, tip: '시즌이 끝날 때 판 돈 ≥ 쓴 돈', fixed: { normal: 0 }, kind: 'le', val: function (d) { return +((d.market || {}).netRaw) || 0; }, money: true, ok: function (d) { return !!d.market; } },
    { id: 'age', short: function (n) { return n.toFixed(1) + '세 이하'; }, ic: '🧒', name: function (n) { return '평균 나이 ' + n + '세 이하'; }, tip: '시즌이 끝날 때 1군 평균 나이', base: avgAge, t: { easy: 0, normal: -0.8, bold: -1.8 }, add: true, dec: 1, kind: 'le', val: avgAge },
    { id: 'wage', ic: '💰', name: function () { return '주급 예산 지키기'; }, tip: '시즌이 끝날 때 주급 합계 ≤ 예산', fixed: { easy: 0 }, kind: 'le', val: function (d) { var m = d.market || {}; return (+m.wagesRaw || 0) - (+m.budgetRaw || 0); }, money: true, ok: function (d) { return d.market && d.market.budgetRaw; } }
  ];
  function def(id) { return LIST.filter(function (x) { return x.id === id; })[0]; }
  function target(d, P, diff) {
    if (P.fixed) return P.fixed[diff];
    var b = P.base(d); if (P.add) { var v = b + P.t[diff]; return P.dec ? Math.round(v * 10) / 10 : Math.max(1, Math.round(v)); }
    return r5(b * P.t[diff]);
  }
  function title(d, P, n) { return P.label ? P.label(d) : P.name(P.dec ? n.toFixed(1) : n); }
  function diffs(P) { return P.fixed ? Object.keys(P.fixed) : ['easy', 'normal', 'bold']; }

  // Progress
  function prog(d, p, final) {
    var P = def(p.id); if (!P) return null;
    var v = P.val(d); if (P.delta) v -= (p.b || 0);
    var g = games(d), pl = played(d), left = Math.max(0, g - pl), n = p.n, out = { v: v };
    if (P.kind === 'ge') {
      out.pct = Math.min(1, v / Math.max(1, n)); out.txt = num(v) + ' / ' + num(n);
      if (v >= n) out.state = 'ok';
      else if (final) out.state = 'fail';
      else { var proj = P.pace && pl ? v / pl * g : null; out.state = proj == null ? (pl / g > 0.7 && out.pct < 0.5 ? 'risk' : 'on') : proj >= n ? 'on' : proj >= n * 0.9 ? 'risk' : 'risk';
        if (proj != null) out.note = '이 페이스면 ' + num(Math.round(proj)) + ' · 남은 ' + left + '경기에서 ' + num(n - v) + ' 더'; else out.note = (n - v) + ' 남음'; }
    } else if (P.kind === 'le') {
      if (P.money) { out.txt = v <= 0 ? '지키는 중' : (Y.money ? Y.money(v) : '£' + num(Math.round(v / 1e5) / 10, 1) + 'M') + ' 넘음'; out.pct = v <= 0 ? 1 : 0.3; out.state = v <= 0 ? (final ? 'ok' : 'on') : final ? 'fail' : 'risk'; }
      else if (P.pace && pl) { var pj = v / pl * g; out.txt = num(v) + (P.id === 'ga' ? '실점' : '') + ' (끝까지 ' + num(Math.round(pj)) + ')'; out.pct = Math.max(0, Math.min(1, 1 - (pj - n) / Math.max(1, n))); out.state = final ? (v <= n ? 'ok' : 'fail') : v > n ? 'fail' : pj <= n ? 'on' : 'risk'; out.note = '한계 ' + n + ' · 경기당 ' + (left ? ((n - v) / left).toFixed(2) : '0') + ' 이하'; }
      else { var vv = P.dec ? v.toFixed(1) : v; out.txt = (P.id === 'pos' ? vv + '위' : vv + (P.id === 'age' ? '세' : '')); out.pct = v <= n ? 1 : Math.max(0.15, 1 - (v - n) / Math.max(2, n)); out.state = final ? (v <= n ? 'ok' : 'fail') : v <= n ? 'on' : 'risk';
        // Show season progress while the position is provisional.
        if (P.id === 'pos' && !final) { out.txt = '지금 ' + vv + '위'; if (v <= n) out.pct = Math.max(0.06, Math.min(1, pl / Math.max(1, g))); out.note = (v > n ? n + '위까지 ' + (v - n) + '계단 · ' : '') + '시즌 끝 순위로 판정'; } if (P.id === 'pos' && v > n) out.note = n + '위까지 ' + (v - n) + '계단'; }
    } else { // keep
      var need = P.need ? P.need(d, p) : 1;
      out.txt = v > 0 ? v + '패' : need ? need + '경기 무패' : '아직 경기 전'; out.pct = v > 0 ? 0 : 1;
      out.state = v > 0 ? 'fail' : final ? (need > 0 ? 'ok' : 'fail') : 'on'; if (!v && P.need) out.note = P.id === 'derby' ? '이번 시즌 ' + need + '경기' : '홈 ' + need + '경기째';
    }
    return out;
  }
  var SLAB = { ok: ['달성', 'ok'], on: ['순항', 'on'], risk: ['고비', 'risk'], fail: ['실패', 'fail'] };

  // Settlement
  var S = { d: null, s: null };
  function openFor(d) { return played(d) <= Math.ceil(games(d) / 4) && d.phase !== 'review' && !d.seasonComplete; }
  // Old snapshots had no club/season. Only a finished table with all the pledged measures can replace review.
  function finalPicture(c, f) {
    if (!f || (f.club && f.club !== c.club) || (f.season && f.season !== c.season) || !played(f)) return false;
    var t = st(f), r = rec(f), m = f.market || {}, rival = (f.extras || {}).rival || {}, youth = (f.youth || {}).debuts;
    if (t.remaining !== 0 && !f.seasonComplete && f.phase !== 'review') return false;
    var fields = { goals: t.goalsFor, ga: t.goalsAgainst, pos: t.position > 0 ? t.position : null, cs: r.cleanSheets, win: r.longestWin, unb: r.longestUnbeaten,
      home: [r.home && r.home.played, r.home && r.home.lost], derby: [rival.played, rival.lost], youth: Array.isArray(youth) ? youth.length : youth,
      net: m.netRaw, wage: [m.wagesRaw, m.budgetRaw > 0 ? m.budgetRaw : null], age: avgAge(f) || null };
    return c.list.every(function (p) { return [].concat(fields[p.id]).every(Number.isFinite); });
  }
  function settle(d, s, final) {
    var c = s.cur; if (!c || c.done) return;
    if (!c.list.length) { c.done = 1; s.cur = null; save(d, s); return; }   // pl-club-v1: nothing pledged (joined mid-season) = nothing to judge
    var res = c.list.map(function (p) { var g = prog(final, p, true) || { state: 'fail' }; return { id: p.id, n: p.n, diff: p.diff, t: p.t, ok: g.state === 'ok', y: g.state === 'ok' ? p.y : 0 }; });
    var got = res.filter(function (x) { return x.ok; }).length, coins = res.reduce(function (a, x) { return a + x.y; }, 0);
    // A replay may earn a grade, never a second payout.
    var again = s.hist.concat(s.due || []).some(function (h) { return h && !h.held && h.season === c.season && h.club === d.club; }); if (again) { coins = 0; res.forEach(function (x) { x.y = 0; }); }
    var bold = res.filter(function (x) { return x.ok && x.diff === 'bold'; }).length;
    var grade = got === res.length ? (bold >= 2 ? 'S' : 'A') : got >= res.length - 1 && res.length > 1 ? 'B' : got ? 'C' : 'D';
    var h = { season: c.season, club: d.club, grade: grade, got: got, of: res.length, y: coins, res: res };
    s.cur = null;
    if (coins > 0) { (s.due = s.due || []).push(h); save(d, s); }
    else record(d, s, h);
  }
  function record(d, s, h) {
    s.hist.unshift(h); s.hist = s.hist.slice(0, 30); if (!save(d, s)) return;
    if (Y.toast) Y.toast('🤝', '공약 결산 · ' + h.grade, h.got + ' / ' + h.of + ' 지켰어요' + (h.y ? ' · +' + num(h.y) + ' Y코인' : ''), 'pledge');
  }
  function payPledge(d, s) {
    if (!s.due || S.s !== s || (Y.matchOn && Y.matchOn()) || (Y.state && Y.state.data && key(Y.state.data) !== key(d))) return;
    if (!Y.shop || !Y.shop.grant) { if (Y.loadMod) Y.loadMod('fanchat', function () { if (Y.shop && Y.shop.grant) payPledge(d, s); }); return; }
    while (s.due && s.due.length) {
      var h = s.due[0], y; try { y = Y.shop.grant(h.y, '감독 공약', 'pledge|' + h.club + '|' + h.season); } catch (e) { return; }
      if (!(y > 0)) return;
      h.y = y; s.due.shift(); if (!s.due.length) delete s.due;
      record(d, s, h);
    }
  }
  function tick(d) {
    if (!d || !d.club || d.archive || d.preview) return;
    if (S.d && (S.d.career || S.d.club) !== (d.career || d.club)) S.s = null;
    var s = S.s || load(d); S.d = d; S.s = s;
    var c = s.cur; if (c && c.locked && !d.season) return;
    // A club switch ends the old pledge without a grade or payment.
    if (c && !c.done && !c.club) c.club = d.clubJoined && c.locked ? '?' : d.club;
    if (c && !c.done && c.club !== d.club) { s.hist.unshift({ season: c.season, club: c.club === '?' ? '' : c.club, grade: '-', got: 0, of: c.list.length, y: 0, res: [], left: 1 }); s.hist = s.hist.slice(0, 30); s.cur = { season: d.season, list: [], locked: 1, club: d.club, none: 1 }; c = s.cur; save(d, s); }
    else if (c && c.locked && c.season !== d.season) {
      if (!c.list.length || finalPicture(c, s.lastD)) settle(d, s, s.lastD);
      else {
        s.hist.unshift({ season: c.season, club: c.club, grade: '–', held: c.list, got: 0, of: 0, y: 0, res: [] });
        s.hist = s.hist.slice(0, 30); s._t = 0;
      }
    } else if (c && c.locked && (d.phase === 'review' || d.seasonComplete)) {
      if (!c.list.length || finalPicture(c, d)) settle(d, s, d);
      else if (finalPicture(c, s.lastD)) settle(d, s, s.lastD);
    }
    if (!s.cur || s.cur.season !== d.season) { delete s.lastD; s.cur = { season: d.season, list: [], locked: 0, club: d.club }; }
    if (s.cur.locked && s.cur.list.length && !(Y.matchOn && Y.matchOn())) {
      var t = st(d), r = rec(d), m = d.market || {}, youth = (d.youth || {}).debuts;
      if (t.remaining === 0 && played(d) && (!s.lastD || st(s.lastD).remaining !== 0 || played(s.lastD) !== played(d))) s._t = 0;
      if (!finalPicture(s.cur, s.lastD) || !s.lastD.season || finalPicture(s.cur, d)) s.lastD = { club: d.club, season: d.season, phase: d.phase, status: Object.assign({}, t),
        records: { cleanSheets: r.cleanSheets, longestWin: r.longestWin, longestUnbeaten: r.longestUnbeaten, home: Object.assign({}, r.home) },
        market: { netRaw: m.netRaw, wagesRaw: m.wagesRaw, budgetRaw: m.budgetRaw }, youth: { debuts: Array.isArray(youth) ? youth.length : youth },
        extras: { rival: Object.assign({}, (d.extras || {}).rival) }, squad: (d.squad || []).map(function (p) { return { age: p.age }; }) };
    }
    if (s.due) payPledge(d, s);
    if (s.cur.locked) s.cur.list.forEach(function (p) { var g = prog(d, p); if (g && g.state !== p.st) { p.prev = p.st; p.st = g.state; } });
    ensureView(); if (Y.state && Y.state.view === 'pledge') paint(); briefReg();
    try { popTick(d); } catch (e) { }
    if (!s._t || Date.now() - s._t > 60000) { s._t = Date.now(); save(d, s); }
  }

  // View
  function ensureView() {
    // Pledges appear under achievements.
    var H = Y.hubs; if (H && H.ach) { var hi = -1; H.ach.forEach(function (x, i) { if (x[0] === 'pledge') hi = i; }); if (hi >= 0) { H.ach.splice(hi, 1); try { Y.hubSync(); } catch (e) { } } }
    if (!document.getElementById('view-pledge')) { var a = document.getElementById('view-ach'); if (!a) return; var v = document.createElement('section'); v.className = 'view'; v.id = 'view-pledge'; a.parentNode.insertBefore(v, a.nextSibling); new MutationObserver(function () { if (v.classList.contains('on')) paint(); }).observe(v, { attributes: true, attributeFilter: ['class'] }); }
    css();
  }
  var UI = { pick: {} };
  function card(d, p, locked) {
    var P = def(p.id), g = prog(d, p) || {}, L = SLAB[g.state] || SLAB.on, D = DIFF[p.diff];
    return '<div class="pl-c ' + L[1] + '"><i class="pl-ic">' + P.ic + '</i><div class="pl-m"><div class="pl-h"><b>' + title(d, P, p.n) + '</b><em class="pl-s ' + L[1] + '">' + L[0] + '</em><em class="pl-d ' + p.diff + '">' + D[2] + ' ' + D[0] + '</em></div>'
      + '<div class="pl-bar"><i style="width:' + Math.round((g.pct || 0) * 100) + '%"></i></div><small>' + esc(P.tip) + ' · <b>' + (g.txt || '') + '</b>' + (g.note ? ' · ' + esc(g.note) : '') + '</small></div>'
      + '<div class="pl-y"><span><i class="ycn"></i>+' + num(p.y) + ' Y</span><small>' + D[0] + ' ×' + D[1] + '</small></div></div>';
  }
  function picker(d, s) {
    var c = s.cur, chosen = c.list, rows = LIST.filter(function (P) { return !P.ok || P.ok(d); }).map(function (P) {
      var mine = chosen.filter(function (x) { return x.id === P.id; })[0];
      return '<div class="pl-pk' + (mine ? ' on' : '') + '"><i class="pl-ic">' + P.ic + '</i><div class="pl-pm"><b>' + esc(P.tip) + '</b><div class="pl-opts">' + diffs(P).map(function (k) {
        var n = target(d, P, k), on = mine && mine.diff === k;
        return '<button type="button" data-plpick="' + P.id + ':' + k + '" class="' + k + (on ? ' on' : '') + '" title="' + DIFF[k][0] + ' · 지키면 +' + num(pay(k)) + ' Y코인"><span>' + (P.short ? P.short(n) : title(d, P, n)) + '</span><small>' + DIFF[k][2] + ' ' + DIFF[k][0] + ' · +' + num(pay(k)) + '</small></button>';
      }).join('') + '</div></div></div>';
    }).join('');
    var tot = chosen.reduce(function (a, x) { return a + pay(x.diff); }, 0);
    return '<div class="card pl-card"><h3>🗳 이번 시즌 공약 고르기<small>' + esc(d.season || '') + ' · 리그 ' + Math.ceil(games(d) / 4) + '경기째까지 발표할 수 있어요 · 지금 ' + played(d) + '경기</small></h3>'
      + '<div class="pl-pks">' + rows + '</div>'
      + '<div class="pl-go"><span>' + chosen.length + ' / ' + MAXP + '개 골랐어요' + (chosen.length ? ' · 다 지키면 <b>+' + num(tot) + ' Y코인</b>' : '') + '</span><small>발표하면 시즌이 끝날 때까지 바꿀 수 없어요. 못 지켜도 코인은 안 빠지고, 신문 · 팬 반응만 달라져요.</small>'
      + (UI.ask && chosen.length ? '<div class="pl-ask"><b>이대로 발표할까요?</b><ul>' + chosen.map(function (x) { var P = def(x.id); return '<li>' + (P ? P.ic + ' ' : '') + esc(P ? title(d, P, x.n) : x.id) + ' <small>' + DIFF[x.diff][2] + ' ' + DIFF[x.diff][0] + '</small></li>'; }).join('') + '</ul><span><button type="button" class="ghost" data-plback>다시 고르기</button><button type="button" class="pl-btn" data-plgo="ok">📣 발표 확정</button></span></div>'
        : '<button type="button" class="pl-btn" data-plgo' + (chosen.length ? '' : ' disabled') + '>📣 공약 발표</button>') + '</div></div>';
  }
  function hist(d, s) {
    var H = (s.due || []).map(function (h) { return Object.assign({}, h, { y: 0, waiting: 1 }); }).concat(s.hist);
    var rows = H.length ? H.map(function (h) { return '<div class="pl-hr"><b class="pl-g g' + h.grade + '">' + h.grade + '</b><div><b>' + esc(h.season || '') + '</b> <small>' + esc(h.club || '') + '</small><div class="pl-hd">' + (h.held ? '최종 기록이 부족해 판정을 보류했어요.' : '') + h.res.map(function (x) { var P = def(x.id); return '<span class="' + (x.ok ? 'ok' : 'fail') + '" title="' + esc(P ? title(d, P, x.n) : x.id) + '">' + (P ? P.ic : '•') + (x.ok ? '✓' : '✕') + '</span>'; }).join('') + '</div></div><em>' + (h.waiting ? '지급 대기' : h.y ? '+' + num(h.y) + ' Y' : '–') + '</em></div>'; }).join('')
      : '<p class="pl-empty">시즌이 끝나면 여기에 공약 성적표가 쌓여요.<small>S = 다 지킴 + 무모함 2개 · A = 다 지킴 · B = 하나 빼고 · C = 하나 이상 · D = 못 지킴</small></p>';
    var kept = H.reduce(function (a, h) { return a + h.got; }, 0), all = H.reduce(function (a, h) { return a + h.of; }, 0);
    return '<div class="card pl-card"><h3>📋 공약 성적표<small>' + (all ? '커리어 ' + kept + ' / ' + all + ' 지킴 (' + Math.round(kept * 100 / all) + '%)' : '커리어 기록') + '</small></h3>' + rows + '</div>';
  }
  // Midseason estimate
  function preview(d, c, all) {
    var ok = 0, y = 0, bold = 0; c.list.forEach(function (p, i) { var g = all[i] || {}; if (g.state === 'ok' || g.state === 'on') { ok++; y += p.y || 0; if (p.diff === 'bold') bold++; } });
    var n = c.list.length, grade = ok === n ? (bold >= 2 ? 'S' : 'A') : ok >= n - 1 && n > 1 ? 'B' : ok ? 'C' : 'D';
    var head = { S: '“말한 것보다 더 해냈다”', A: '“약속은 지킨다” 감독, 공약 전부 달성', B: '공약 대부분 지켰지만… 아쉬운 하나', C: '공약 절반의 성공', D: '빈 약속? 팬들 “말만 앞섰다”' }[grade];
    return '<div class="card pl-card pl-pv"><h3>🔮 오늘 시즌이 끝난다면<small>순항 중인 공약을 지킨다고 볼 때</small></h3><div class="pl-pvr"><b class="pl-g g' + grade + '">' + grade + '</b><div><b>' + ok + ' / ' + n + ' 지킴</b><small>시즌 결산 신문 1면: ' + head + '</small></div><em><i class="ycn"></i>+' + num(y) + ' Y</em></div></div>';
  }
  function basis(d) {
    var l = lastLine(d), z = +st(d).size || 20, cells = [];
    if (l) cells.push(['지난 시즌', esc(l.season || '') + ' · ' + l.pos + '위'], ['경기당 득점', (l.gf / l.played).toFixed(2)], ['경기당 실점', (l.ga / l.played).toFixed(2)]);
    else cells.push(['지난 시즌', d.clubJoined ? '이 클럽 기록 없음' : '기록 없음'], ['경기당 득점', '1.35 (기본)'], ['경기당 실점', '1.35 (기본)']);
    cells.push(['리그 경기', games(d) + '경기'], ['1군 평균 나이', avgAge(d).toFixed(1) + '세'], ['순이적', (d.market && d.market.net) || '–']);
    return '<div class="card pl-card"><h3>📐 목표 숫자의 기준<small>지난 시즌 기록 → 이번 시즌 경기 수</small></h3><div class="pl-bs">' + cells.map(function (c) { return '<div><small>' + c[0] + '</small><b>' + c[1] + '</b></div>'; }).join('') + '</div></div>';
  }
  function rules() {
    return '<div class="card pl-card pl-rules"><h3>💡 보상은 이렇게 정해요</h3><div class="pl-rg"><div><b>' + num(perMatch()) + ' Y</b><small>요즘 경기당 수입</small></div><div><b>×0.6</b><small>🙂 쉬움</small></div><div><b>×1.2</b><small>😤 보통</small></div><div><b>×2.4</b><small>🔥 무모함</small></div></div>'
      + '<small>클럽 규모에 맞춰 보상이 정해져서, 약팀도 강팀도 같은 비율로 받아요. 시즌 결산 때 한 번에 들어와요.</small></div>';
  }
  function paint() {
    var v = document.getElementById('view-pledge'), d = S.d, s = S.s; if (!v || !d || !s) return;
    var c = s.cur || { list: [] }, h;
    if (c.locked && c.none && !c.list.length) {   // pl-none-v1: joined mid-season → no pledge here this season, said plainly
      h = '<div class="pl-cols"><div class="card pl-card"><h3>📜 이번 시즌 공약<small>' + esc(c.season || d.season || '') + '</small></h3><p class="pl-empty">' + esc(Y.cleanName ? Y.cleanName(d.club) : d.club) + '에는 시즌 중간에 와서 이번 시즌 공약이 없어요.<small>다음 시즌 프리시즌에 이 클럽에서 새로 고를 수 있어요.</small></p></div><div class="pl-side">' + hist(d, s) + basis(d) + rules() + '</div></div>';
    } else if (c.locked) {
      var all = c.list.map(function (p) { return prog(d, p) || {}; }), ok = all.filter(function (g) { return g.state === 'ok' || g.state === 'on'; }).length;
      h = '<div class="pl-cols"><div class="pl-side"><div class="card pl-card"><h3>📜 이번 시즌 공약<small>' + esc(c.season || '') + ' · ' + esc(String(c.at || '').replace(/-/g, '.')) + ' 발표 · 리그 ' + played(d) + ' / ' + games(d) + '경기</small><span class="pl-sum">순항 · 달성 <b>' + ok + ' / ' + c.list.length + '</b></span></h3>'
        + c.list.map(function (p) { return card(d, p, true); }).join('') + '<p class="pl-foot">시즌 결산 때 판정해요. 무모함 공약을 2개 이상 지키고 전부 지키면 S등급.</p></div>' + preview(d, c, all) + '</div><div class="pl-side">' + hist(d, s) + basis(d) + rules() + '</div></div>';
    } else if (openFor(d)) h = '<div class="pl-cols">' + picker(d, s) + '<div class="pl-side">' + basis(d) + rules() + hist(d, s) + '</div></div>';
    else h = '<div class="pl-cols"><div class="card pl-card"><h3>📜 이번 시즌 공약</h3><p class="pl-empty">이번 시즌은 발표 기간(리그 ' + Math.ceil(games(d) / 4) + '경기째까지)이 지났어요.<small>다음 시즌 프리시즌에 다시 고를 수 있어요. 시즌이 바뀌면 대시보드 브리핑에서 알려 드려요.</small></p></div><div class="pl-side">' + hist(d, s) + rules() + '</div></div>';
    h += '<div data-d10env></div>';   // desk10-v1 ㉖ 시즌 개막일 봉투 (mod-desk10, private guesses; no coins)
    if (v._h !== h) { v.innerHTML = h; v._h = h; try { Y.loadMod('desk10', function () { if (Y.mods.desk10) Y.mods.desk10.envFill(); }); } catch (e) { } }
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t || !S.d || !S.s) return; var b, d = S.d, s = S.s;
    if ((b = t.closest('[data-plpick]'))) {
      var p = b.getAttribute('data-plpick').split(':'), P = def(p[0]), c = s.cur; if (!P || c.locked) return;
      var had = c.list.filter(function (x) { return x.id === p[0]; })[0];
      if (had && had.diff === p[1]) c.list = c.list.filter(function (x) { return x !== had; });
      else if (had) { had.diff = p[1]; had.n = target(d, P, p[1]); }
      else { if (c.list.length >= MAXP) { if (Y.toast) Y.toast('🤝', '공약은 ' + MAXP + '개까지', '다른 공약을 하나 빼고 골라 주세요', false); return; } c.list.push({ id: p[0], diff: p[1], n: target(d, P, p[1]) }); }
      UI.ask = 0; try { if (Y.diag) Y.diag('pledge', 'pick ' + p.join(':') + ' → ' + c.list.map(function (x) { return x.id + ':' + x.diff; }).join(',')); } catch (e2) { }
      save(d, s); paint(); popPaint(); return;
    }
    if (t.closest('[data-plpopx]')) { popClose(); return; }
    // Preview the picks. Only confirmation locks them.
    if (t.closest('[data-plback]')) { UI.ask = 0; paint(); popPaint(); return; }
    if (t.closest('[data-plgo]') && t.closest('[data-plgo]').getAttribute('data-plgo') !== 'ok') { if (s.cur && s.cur.list.length && !s.cur.locked) { UI.ask = 1; paint(); popPaint(); } return; }
    if (t.closest('[data-plgo]')) {
      var c2 = s.cur; if (!c2.list.length || c2.locked) return; UI.ask = 0;
      c2.list.forEach(function (x) { var P2 = def(x.id); x.y = pay(x.diff); x.t = title(d, P2, x.n); if (P2.delta) x.b = P2.val(d); if (P2.b2) x.b2 = P2.b2(d); });
      c2.locked = 1; c2.at = d.gameDate; save(d, s); paint(); popPaint();
      if (Y.toast) Y.toast('📣', '공약 발표', c2.list.map(function (x) { return x.t; }).join(' · '), 'pledge');
    }
  });

  // Brief
  var bDone = false;
  function briefReg() {
    if (bDone || !Y.brief) return; bDone = true;
    Y.brief.add(function (d) {
      var s = S.s, c = s && s.cur; if (!c || !c.locked) return [];
      c.list.forEach(function (p) { var g = prog(d, p); if (g && g.state !== p.st) { p.prev = p.st; p.st = g.state; } });   // the brief runs before our tick on a match day
      return c.list.filter(function (p) { return p.prev && p.prev !== p.st; }).map(function (p) {
        var g = prog(d, p) || {}, L = SLAB[p.st] || SLAB.on; p.prev = p.st;
        return { pr: p.st === 'ok' ? 83 : p.st === 'fail' ? 81 : 66, ic: '🤝', h: '공약 ' + esc(p.t || '') + ' <em class="' + (p.st === 'ok' ? 'gold' : p.st === 'fail' ? 'bad' : 'ok') + '">' + L[0] + '</em>', s: g.txt || '', go: 'pledge' };
      });
    });
    Y.brief.add(function (d) { var s = S.s; if (!s || !s.cur || s.cur.locked || !openFor(d)) return []; return [{ pr: 64, ic: '🗳', h: '감독 공약 <em class="gold">발표 전</em>', s: '리그 ' + Math.ceil(games(d) / 4) + '경기째까지 골라요', go: 'pledge' }]; });
  }

  function css() {
    if (document.getElementById('pl-css')) return;
    var c = document.createElement('style'); c.id = 'pl-css';
    c.textContent = '.pl-ov{position:fixed;inset:0;z-index:9001;background:rgba(var(--uin5r, 5, 7, 11), .74);display:flex;align-items:center;justify-content:center;padding:16px}'
      + '.pl-pop{width:min(1080px,100%);max-height:calc(100vh - 32px);overflow:hidden;background:var(--uin7, #0f131a);border:1px solid rgba(255,255,255,.08);border-radius:16px;box-shadow:0 30px 80px rgba(0,0,0,.6);padding:16px;display:flex;flex-direction:column;gap:12px;animation:plIn .25s ease-out}@keyframes plIn{from{opacity:0;transform:translateY(8px)}}'
      + '.pl-ph{display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:12px;background:radial-gradient(120% 160% at 0 0,rgba(var(--uic3_17_1r, 242, 193, 78), .2),transparent 55%),linear-gradient(90deg,var(--uin10, #1a2030),var(--uin8, #121722))}.pl-mic{font-size:34px}.pl-ph>div{display:flex;flex-direction:column;gap:2px;min-width:0}'
      + '.pl-ph small{color:var(--uic3_17_1, #f2c14e);font-weight:700;font-size:11.5px;letter-spacing:.5px}.pl-ph b{font-size:22px;font-weight:900}.pl-ph em{font-style:normal;color:var(--uin29, #9aa5b4);font-size:12.5px}.pl-pt{margin-left:auto;text-align:right;display:flex;flex-direction:column;font-size:14px;white-space:nowrap}.pl-pt b{color:var(--uic3_17_1, #f2c14e)}.pl-pt small{color:var(--uic3_17_1, #f2c14e);font-weight:700}'
      + '.pl-pb{flex:1 1 auto;min-height:0;max-height:calc(100vh - 200px);overflow-y:auto;overscroll-behavior:contain}@media (max-height:720px){.pl-ov{padding:8px}.pl-pop{max-height:calc(100vh - 16px);padding:10px;gap:8px}.pl-ph{padding:8px 12px}.pl-mic{font-size:24px}.pl-ph b{font-size:17px}.pl-pb{max-height:calc(100vh - 150px)}}'   // pl-fit-v1 (빌라전: on a window that is not maximised the 공약 발표 button sat below the screen)
      + '.pl-pb .pl-go{position:sticky;bottom:0;z-index:2;background:var(--uin9, #151b25);box-shadow:0 -8px 16px rgba(0,0,0,.35)}.pl-pb .pl-card{margin:0;box-shadow:none}.pl-pb .pl-card>h3{display:none}.pl-pf{display:flex;justify-content:space-between;align-items:center;gap:10px}.pl-pf small{color:var(--uin23, #6d7684);font-size:11.5px}.pl-pf .ghost{padding:7px 14px;border-radius:9px}'
      + '.pl-cols{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(320px,1fr);gap:16px;align-items:start}.pl-side{display:flex;flex-direction:column;gap:16px}'
      + '.pl-card h3{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.pl-card h3 small{font-weight:500}.pl-sum{margin-left:auto;font-size:13px;color:var(--muted);font-weight:600}.pl-sum b{color:var(--ink)}'
      + '.pl-c{display:flex;align-items:center;gap:14px;padding:12px 14px;border-radius:10px;background:var(--soft);border:1px solid var(--line);margin-top:10px;border-left:4px solid var(--line)}'
      + '.pl-c.ok{border-left-color:var(--uic3_17_1, #f2c14e)}.pl-c.on{border-left-color:var(--ok)}.pl-c.risk{border-left-color:var(--warn)}.pl-c.fail{border-left-color:var(--bad);opacity:.8}'
      + '.pl-ic{font-style:normal;font-size:28px;width:40px;text-align:center;flex:none}'
      + '.pl-m{flex:1;min-width:0}.pl-h{display:flex;align-items:center;gap:8px}.pl-h b{font-size:16.5px;font-weight:800}'
      + '.pl-s,.pl-d{font-style:normal;font-size:11.5px;font-weight:800;padding:1px 7px;border-radius:5px}'
      + '.pl-s.ok{background:rgba(var(--uic3_17_1r, 242, 193, 78), .16);color:var(--uic3_17_1, #f2c14e)}.pl-s.on{background:rgba(var(--uic5_14_1r, 63, 191, 127), .15);color:var(--ok)}.pl-s.risk{background:rgba(var(--uic3_16_1r, 240, 178, 60), .15);color:var(--warn)}.pl-s.fail{background:rgba(var(--uic1_13_2r, 229, 96, 79), .15);color:var(--bad)}'
      + '.pl-d{background:var(--panel);color:var(--muted)}.pl-d.bold{color:var(--uic1_15_1, #ff8a65)}'
      + '.pl-bar{height:8px;border-radius:5px;background:var(--panel);margin:8px 0 5px;overflow:hidden}.pl-bar i{display:block;height:100%;border-radius:5px;background:var(--ok)}'
      + '.pl-c.ok .pl-bar i{background:var(--uic3_17_1, #f2c14e)}.pl-c.risk .pl-bar i{background:var(--warn)}.pl-c.fail .pl-bar i{background:var(--bad)}'
      + '.pl-m small{color:var(--muted);font-size:12.5px}.pl-m small b{color:var(--ink)}'
      + '.pl-y{text-align:right;flex:none}.pl-y span{display:inline-flex;align-items:center;gap:5px;font-weight:800;color:var(--uic3_17_1, #f2c14e);background:rgba(var(--uic3_17_1r, 242, 193, 78), .12);padding:3px 9px;border-radius:7px}.pl-y small{display:block;color:var(--faint);font-size:11.5px;margin-top:4px}'
      + '.pl-foot{margin:10px 2px 0;color:var(--faint);font-size:12px}'
      + '.pl-pks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}'
      + '.pl-pk{display:flex;gap:10px;padding:10px;border-radius:10px;background:var(--soft);border:1px solid var(--line)}.pl-pk.on{border-color:rgba(var(--acc-rgb),.6);box-shadow:inset 0 0 0 1px rgba(var(--acc-rgb),.25)}'
      + '.pl-pk .pl-ic{font-size:22px;width:30px}.pl-pm{flex:1;min-width:0}.pl-pm>b{font-size:12.5px;color:var(--muted);font-weight:700}'
      + '.pl-opts{display:flex;gap:6px;margin-top:6px}.pl-opts button{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:1px;padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--ink);text-align:left}'
      + '.pl-opts button span{font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.pl-opts button small{font-size:11px;color:var(--muted);white-space:nowrap}'
      + '.pl-opts button:hover{border-color:rgba(var(--acc-rgb),.5)}.pl-opts button.on{background:rgba(var(--acc-rgb),.16);border-color:var(--acc)}.pl-opts button.bold.on{background:rgba(var(--uic1_15_1r, 255, 138, 101), .16);border-color:var(--uic1_15_1, #ff8a65)}'
      + '.pl-go{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}.pl-go>span{font-weight:700}.pl-go>span b{color:var(--uic3_17_1, #f2c14e)}.pl-go>small{flex:1;min-width:200px;color:var(--faint);font-size:12px}'
      + '.pl-btn{border:0;border-radius:9px;padding:9px 18px;font-weight:800;background:var(--acc);color:var(--on-acc)}.pl-btn[disabled]{opacity:.45;cursor:default}'
      + '.pl-hr{display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid var(--hair)}.pl-hr:last-child{border:0}.pl-hr>div{flex:1;min-width:0}.pl-hr small{color:var(--muted)}.pl-hr em{font-style:normal;font-weight:800;color:var(--uic3_17_1, #f2c14e)}'
      + '.pl-g{width:38px;height:38px;border-radius:9px;display:grid;place-items:center;font-size:20px;font-weight:900;background:var(--soft)}.pl-g.gS{color:var(--uic3_17_1, #f2c14e);background:rgba(var(--uic3_17_1r, 242, 193, 78), .16)}.pl-g.gA{color:var(--ok)}.pl-g.gB{color:var(--uic8_17_1, #7dd3fc)}.pl-g.gC{color:var(--warn)}.pl-g.gD{color:var(--bad)}'
      + '.pl-hd{display:flex;gap:6px;margin-top:3px}.pl-hd span{font-size:12px;padding:0 5px;border-radius:5px;background:var(--soft)}.pl-hd .ok{color:var(--ok)}.pl-hd .fail{color:var(--bad)}'
      + '.pl-empty{color:var(--muted);text-align:center;padding:18px 6px;margin:0}.pl-empty small{display:block;color:var(--faint);margin-top:6px;font-size:12px}'
      + '.pl-rg{display:grid;grid-template-columns:1.4fr repeat(3,1fr);gap:6px;margin:8px 0}.pl-rg div{background:var(--soft);border-radius:8px;padding:8px;text-align:center}.pl-rg b{display:block;font-size:15px}.pl-rg small{color:var(--muted);font-size:11.5px}.pl-rules>small{color:var(--faint);font-size:12px}'
      + '.pl-pvr{display:flex;align-items:center;gap:14px;margin-top:8px}.pl-pvr>div{flex:1;min-width:0}.pl-pvr>div b{font-size:16px}.pl-pvr small{display:block;color:var(--muted);font-size:12.5px}.pl-pvr em{font-style:normal;font-weight:800;color:var(--uic3_17_1, #f2c14e);display:flex;gap:5px;align-items:center;font-size:16px}.pl-pv .pl-g{width:48px;height:48px;font-size:26px}'
      + '.pl-bs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}.pl-bs div{background:var(--soft);border-radius:8px;padding:8px 10px}.pl-bs small{display:block;color:var(--muted);font-size:11.5px}.pl-bs b{font-size:15px}'
      + '.pl-ask{flex-basis:100%;display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 12px;border-radius:10px;border:1px solid #f2c14e66;background:rgba(var(--uic3_17_1r, 242, 193, 78), .08)}.pl-ask>b{color:var(--uic3_17_1, #f2c14e)}.pl-ask ul{margin:0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:6px 14px;flex:1;min-width:220px}.pl-ask li{font-weight:700;font-size:13px}.pl-ask li small{color:var(--muted);font-weight:600;margin-left:4px}.pl-ask>span{display:flex;gap:8px;margin-left:auto}.pl-ask .ghost{padding:8px 14px;border-radius:9px}'
      + '@media (max-width:1180px){.pl-cols{grid-template-columns:1fr}.pl-pks{grid-template-columns:1fr}}';
    document.head.appendChild(c);
  }

  // Show once before the first league kick-off. Deferring keeps the first-quarter window open.
  function opener(d) {
    var g = (d.next || [])[0]; if (!g || g.league === false || played(d) !== 0 || !openFor(d)) return null;
    if (String(g.date || '').slice(0, 10) !== String(d.gameDate || '').slice(0, 10)) return null;
    // Never over a live match or at half time.
    var lm = d.liveMatch && d.liveMatch.match; if (lm && (lm.live || (!lm.done && (lm.period || /[1-9]/.test(String(lm.time || '')))))) return null; return g;
  }
  function popKey(d) { return key(d) + '.pop.' + String(d.season || '').slice(0, 9); }
  function pending(d) { try { return !!(d && opener(d) && !Y.loadJson(popKey(d), null)); } catch (e) { return false; } }
  function popHtml(d, s) {
    var g = opener(d) || (d.next || [])[0] || {}, c = s.cur || { list: [] }, lk = !!c.locked;
    var tot = c.list.reduce(function (a, x) { return a + (x.y || pay(x.diff)); }, 0);
    return '<div class="pl-pop"><div class="pl-ph"><span class="pl-mic">🎙️</span><div><small>' + esc(String(d.season || '')) + ' 개막 기자회견 · ' + esc(d.division || '') + '</small><b>' + (lk ? '이번 시즌 공약을 발표했어요' : '이번 시즌, 무엇을 약속할까요?') + '</b>'
      + '<em>개막전 ' + (g.home ? '홈 ' : '원정 ') + esc(g.opp || '') + ' 킥오프 전 · 기자들이 공약을 묻고 있어요</em></div>'
      + '<span class="pl-pt"><span>' + (lk ? '📣 발표 완료 · <b>' + c.list.length + '개</b>' : '<b>' + c.list.length + '</b> / ' + MAXP + '개 골랐어요') + '</span>' + (c.list.length ? '<small>다 지키면 +' + num(tot) + ' Y</small>' : '') + '</span></div>'
      + '<div class="pl-pb">' + (lk ? c.list.map(function (p) { return card(d, p, true); }).join('') + '<p class="pl-foot">시즌 결산 때 판정해요. 무모함 공약을 2개 이상 지키고 전부 지키면 S등급. 못 지켜도 코인은 안 빠져요.</p>' : picker(d, s)) + '</div>'
      + '<div class="pl-pf"><small>' + (lk ? '시즌 중엔 🏅 업적 › 🎯 목표에서 진행을 볼 수 있어요' : '나중에 골라도 돼요 · 리그 ' + Math.ceil(games(d) / 4) + '경기째까지 메뉴에서 발표할 수 있어요') + '</small>'
      + '<button type="button" class="' + (lk ? 'pl-btn' : 'ghost') + '" data-plpopx="1">' + (lk ? '확인하고 경기로 ▸' : '나중에 고를게요') + '</button></div></div>';
  }
  function popPaint() { var el = document.getElementById('pl-ov'); if (!el || !S.d || !S.s) return; var h = popHtml(S.d, S.s); if (el._h !== h) { el.innerHTML = h; el._h = h; } }
  function popKeyEv(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); popClose(); } }
  function popClose() {
    var el = document.getElementById('pl-ov'); if (el) el.remove(); document.removeEventListener('keydown', popKeyEv, true);
    setTimeout(function () { try { if (Y.mday && Y.mday.tick) Y.mday.tick(Y.state && Y.state.data); } catch (e) { } }, 400);
  }
  function popOpen(d) {
    d = d || S.d; if (!d || !S.s) return false; css();
    try { Y.saveJson(popKey(d), { at: Date.now() }); } catch (e) { }
    var el = document.getElementById('pl-ov'); if (!el) { el = document.createElement('div'); el.id = 'pl-ov'; el.className = 'pl-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '개막 공약 발표'); document.body.appendChild(el); el.addEventListener('click', function (e) { if (e.target === el) popClose(); }); }
    el._h = ''; popPaint(); document.addEventListener('keydown', popKeyEv, true); return true;
  }
  var PL_SEEN = null;
  function popTick(d) {
    try { var lm = d && d.liveMatch && d.liveMatch.match; if (lm && !lm.done && (lm.live || lm.period || /[1-9]/.test(String(lm.time || '')))) PL_SEEN = String(d.gameDate || '').slice(0, 10) || null; } catch (e) { }   // pl-ht-v2 (PC 12-12 노팅엄 첫 경기: the card came up at half time, the break's live data didn't look live): once today's match was seen live, no pop that day (the menu route stays)
    if (!pending(d) || document.getElementById('pl-ov')) return;
    if (navigator.webdriver && !/[?&]pl=1/.test(location.search)) return;
    if (PL_SEEN && PL_SEEN === String(d.gameDate || '').slice(0, 10)) return;   // pl-ht-v2
    if ((Y.popBusy && Y.popBusy('#pl-ov')) || document.querySelector('.tw-ov, .celebrate, .modal.on, .diag-ov, #ysk-settle, .wn-ov, #md-prog, .ht-ov')) return;   // next tick · pop-gate-v1 (pl-ht-v1: never over the locker room)
    popOpen(d);
  }

  // Goals view
  function goals(d) {
    var s = S.s, out = []; if (!s || !d) return out; var c = s.cur;
    var list = c && c.season === d.season ? c.list : [];
    list.forEach(function (p) {
      var P = def(p.id); if (!P) return; var g = prog(d, p) || {}, L = SLAB[g.state] || SLAB.on, D = DIFF[p.diff] || DIFF.normal;
      out.push({ src: 'pledge', name: title(d, P, p.n), sub: P.tip + ' · ' + D[2] + ' ' + D[0] + (c.locked ? '' : ' · 아직 발표 전'), note: g.note || '', pct: g.pct != null ? g.pct : null, txt: (g.txt || '') + ' · ' + L[0],
        rw: '<i class="ycn"></i>+' + num(p.y || pay(p.diff)) + ' Y', scope: 'season', st: g.state === 'ok' ? '' : g.state === 'fail' ? 'fail' : g.state === 'risk' ? 'risk' : '', act: c.locked ? null : ['고치기', 'data-go="pledge"'] });
    });
    if ((!c || !c.locked) && openFor(d) && list.length < MAXP) out.push({ src: 'pledge', name: list.length ? '공약 하나 더 걸기' : '이번 시즌 공약 걸기', sub: '리그 ' + Math.ceil(games(d) / 4) + '경기째까지 · 지키면 시즌 끝에 Y코인 (못 지켜도 안 빠져요)', pct: null, rw: '<i class="ycn"></i>수당 ×' + DIFF.easy[1] + '~' + DIFF.bold[1], scope: 'season', act: ['🤝 걸기', 'data-go="pledge"'], idle: true });
    return out;
  }
  Y.pledge = { pending: pending, open: popOpen, state: function () { return S.s; }, prog: function (p) { return S.d ? prog(S.d, p) : null; }, def: def, goals: goals };
  Y.mods.pledge = { tick: tick, paint: paint };
})();
