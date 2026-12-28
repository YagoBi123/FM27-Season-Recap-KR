/* Yagobi v5.17 — 🔬 경기 후 분석실: what the coach report does not say yet.
   The match against our own season (each number next to our average this season), the six 15-minute spells
   (who made the chances), the factors that decided it (finishing against xG, goalkeeping, shots on target,
   late goals), the last meetings with the same opponent and the form line of the last five. Only the game's own
   match numbers and our match archive are used. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var KEYS = [['TotalPossession', '점유율', '%', 0], ['TotalShots', '슈팅', '', 0], ['ShotsOnTarget', '유효 슈팅', '', 0], ['ExpectedGoals', 'xG', '', 2], ['PassCompletionPercentage', '패스 성공', '%', 0], ['ChancesCreated', '만든 기회', '', 0]];
  function mh(d, r) { return r.mineHome != null ? !!r.mineHome : r.home === d.club; }
  function st(r, home, k) { var s = home ? r.hStats : r.aStats; return s && s[k] != null && !isNaN(s[k]) ? +s[k] : null; }
  function sc(d, r) { var h = mh(d, r); return { us: +(h ? r.hs : r['as']) || 0, th: +(h ? r['as'] : r.hs) || 0, opp: h ? r.away : r.home, h: h }; }
  function seasonOf(date) { var y = +String(date || '').slice(0, 4), m = +String(date || '').slice(5, 7); if (!y) return ''; var s = m >= 7 ? y : y - 1; return s + '/' + String(s + 1).slice(2); }
  function f(v, dp) { return v == null ? '–' : dp ? (+v).toFixed(dp) : String(Math.round(v)); }
  function J(w, a, b) { var c = (w || '').charCodeAt((w || '').length - 1); var has = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 !== 0 : false; return (w || '') + (has ? a : b); }

  function archive(d) { var S = Y.state.mcS || Y.mcStore(d); return (S && S.list) || []; }

  // Our numbers in this match against our average in the same season (other matches only).
  function vsSeason(d, r, L) {
    var s = seasonOf(r.date), others = L.filter(function (x) { return x !== r && x.id !== r.id && seasonOf(x.date) === s && (x.hStats || x.aStats); });
    if (others.length < 3) return { n: others.length, rows: [] };
    var rows = [];
    KEYS.forEach(function (k) {
      var me = st(r, mh(d, r), k[0]); if (me == null) return;
      var vals = others.map(function (x) { return st(x, mh(d, x), k[0]); }).filter(function (v) { return v != null; }); if (vals.length < 3) return;
      var avg = vals.reduce(function (t, v) { return t + v; }, 0) / vals.length, sorted = vals.concat([me]).sort(function (a, b) { return b - a; }), rank = sorted.indexOf(me) + 1;
      rows.push({ k: k, me: me, avg: avg, diff: me - avg, rank: rank, of: sorted.length });
    });
    // what we allowed: their xG and shots, lower is better
    [['ExpectedGoals', '내준 xG', '', 2], ['ShotsOnTarget', '내준 유효 슈팅', '', 0]].forEach(function (k) {
      var me = st(r, !mh(d, r), k[0]); if (me == null) return;
      var vals = others.map(function (x) { return st(x, !mh(d, x), k[0]); }).filter(function (v) { return v != null; }); if (vals.length < 3) return;
      var avg = vals.reduce(function (t, v) { return t + v; }, 0) / vals.length, sorted = vals.concat([me]).sort(function (a, b) { return a - b; });
      rows.push({ k: k, me: me, avg: avg, diff: avg - me, rank: sorted.indexOf(me) + 1, of: sorted.length, inv: true });
    });
    return { n: others.length, rows: rows };
  }

  // Six spells of 15 minutes: the xG and shots each side made in it, from the points we kept while it was played.
  function spells(d, r) {
    var p = r.pts || []; if (p.length < 6) return null;
    var h = mh(d, r), out = [];
    for (var i = 0; i < 6; i++) {
      var a = i * 15, b = i === 5 ? 200 : (i + 1) * 15;
      var at = function (t) { var last = null; p.forEach(function (x) { if (x.t <= t) last = x; }); return last || { hx: 0, ax: 0, hh: 0, ah: 0 }; };
      var p0 = i === 0 ? { hx: 0, ax: 0, hh: 0, ah: 0 } : at(a), p1 = at(b);
      var ux = (h ? p1.hx - p0.hx : p1.ax - p0.ax) || 0, tx = (h ? p1.ax - p0.ax : p1.hx - p0.hx) || 0, us = (h ? p1.hh - p0.hh : p1.ah - p0.ah) || 0, ts = (h ? p1.ah - p0.ah : p1.hh - p0.hh) || 0;
      var g = (r.ev || []).filter(function (e) { return e.k === 'goal' && e.t != null && e.t > a && e.t <= b; });
      out.push({ a: a, b: i === 5 ? 90 : b, ux: Math.max(0, ux), tx: Math.max(0, tx), us: us, ts: ts, gu: g.filter(function (e) { return !!e.home === h; }).length, gt: g.filter(function (e) { return !!e.home !== h; }).length });
    }
    return out;
  }

  // The few things that decided it, each with a plain sentence.
  function factors(d, r) {
    var h = mh(d, r), s = sc(d, r), ux = st(r, h, 'ExpectedGoals'), tx = st(r, !h, 'ExpectedGoals'), uso = st(r, h, 'ShotsOnTarget'), tso = st(r, !h, 'ShotsOnTarget'), ush = st(r, h, 'TotalShots'), pos = st(r, h, 'TotalPossession'), F = [];
    if (ux != null) {
      var fin = s.us - ux;
      if (fin >= 1) F.push(['good', '🎯', '결정력', 'xG ' + f(ux, 2) + '로 ' + s.us + '골 · 기대보다 ' + f(fin, 1) + '골 더 넣었어요']);
      else if (fin <= -1) F.push(['bad', '🎯', '결정력', 'xG ' + f(ux, 2) + '인데 ' + s.us + '골 · 기회를 ' + f(-fin, 1) + '골만큼 놓쳤어요']);
    }
    if (tx != null) {
      var gk = tx - s.th;
      if (gk >= 1) F.push(['good', '🧤', '골문', '상대 xG ' + f(tx, 2) + '를 ' + s.th + '실점으로 막았어요']);
      else if (gk <= -1) F.push(['bad', '🧤', '골문', '상대 xG ' + f(tx, 2) + '인데 ' + s.th + '실점 · 적은 기회에 당했어요']);
    }
    if (ux != null && tx != null) {
      var dx = ux - tx, res = s.us > s.th ? 'W' : s.us < s.th ? 'L' : 'D';
      if (dx >= 0.7 && res !== 'W') F.push(['warn', '⚖️', '내용 vs 결과', 'xG는 ' + f(ux, 1) + ' 대 ' + f(tx, 1) + '로 앞섰는데 결과가 따라오지 않았어요 · 이 경기력이면 다음은 웃을 확률이 높아요']);
      else if (dx <= -0.7 && res === 'W') F.push(['warn', '⚖️', '내용 vs 결과', 'xG는 ' + f(ux, 1) + ' 대 ' + f(tx, 1) + '로 밀렸는데 이겼어요 · 운도 따른 승리예요']);
      else if (dx >= 1) F.push(['good', '⚖️', '경기 지배', 'xG ' + f(ux, 1) + ' 대 ' + f(tx, 1) + ' · 기회의 질에서 확실히 앞섰어요']);
      else if (dx <= -1) F.push(['bad', '⚖️', '경기 내줌', 'xG ' + f(ux, 1) + ' 대 ' + f(tx, 1) + ' · 상대가 더 좋은 기회를 만들었어요']);
    }
    if (ush && uso != null) { var acc = uso / ush; if (ush >= 8 && acc < 0.25) F.push(['bad', '🥅', '슈팅 정확도', ush + '번 중 ' + uso + '번만 골문으로 · 먼 거리 슈팅이 많았을 수 있어요']); else if (ush >= 6 && acc >= 0.5) F.push(['good', '🥅', '슈팅 정확도', ush + '번 중 ' + uso + '번이 유효 슈팅']); }
    if (pos != null) { if (pos >= 60 && s.us <= s.th) F.push(['warn', '🔄', '점유율', pos + '%를 가졌지만 골로 바꾸지 못했어요']); else if (pos <= 40 && s.us > s.th) F.push(['good', '🔄', '점유율', pos + '%로 공을 내주고도 이겼어요 · 역습이 통했어요']); }
    var late = (r.ev || []).filter(function (e) { return e.k === 'goal' && e.t >= 80; });
    if (late.length) { var lu = late.filter(function (e) { return !!e.home === h; }).length, lt = late.length - lu; if (lu) F.push(['good', '⏱️', '막판', '80분 이후 ' + lu + '골 · 끝까지 밀어붙였어요']); if (lt) F.push(['bad', '⏱️', '막판', '80분 이후 ' + lt + '실점 · 마지막 10분 집중력']); }
    var ord = { bad: 0, warn: 1, good: 2 }; return F.sort(function (a, b) { return ord[a[0]] - ord[b[0]]; }).slice(0, 4);
  }

  function meetings(d, r, L) {
    var s = sc(d, r); return L.filter(function (x) { return x.id !== r.id && (x.home === s.opp || x.away === s.opp) && String(x.date || '') < String(r.date || ''); }).slice(0, 4).map(function (x) { var q = sc(d, x); return { r: x, us: q.us, th: q.th, h: q.h, res: q.us > q.th ? 'W' : q.us < q.th ? 'L' : 'D' }; });
  }
  function formLine(d, r, L) {
    // rb-v1 (PC check 12-04: 아스날 1-2 twice): r is often another copy of the same record, so it is found by id, and never counted twice
    var i = L.indexOf(r); if (i < 0 && r.id) i = L.findIndex(function (x) { return x && x.id === r.id; });
    var five = (i >= 0 ? L.slice(i, i + 5) : [r].concat(L.filter(function (x) { return x && x.id !== r.id; }).slice(0, 4))).slice().reverse();
    return five.map(function (x) { var q = sc(d, x), h = mh(d, x); return { r: x, ux: st(x, h, 'ExpectedGoals'), tx: st(x, !h, 'ExpectedGoals'), res: q.us > q.th ? 'W' : q.us < q.th ? 'L' : 'D', s: q.us + '-' + q.th, opp: q.opp, me: x === r || (!!r.id && x.id === r.id) }; });
  }

  function card(d, r) {
    if (!r) return '';
    // an-club-v1 (블랙번 사우샘프턴전 리포트: '지난 맞대결 4-1' was a Birmingham game of the same career): only this match's club's records
    var ourOf = function (x) { var mh = x.mineHome != null ? !!x.mineHome : x.home === d.club; return String((mh ? x.home : x.away) || ''); }, rc = ourOf(r);
    var L = archive(d).filter(function (x) { return x && (!rc || ourOf(x) === rc); }), V = vsSeason(d, r, L), P = spells(d, r), F = factors(d, r), H = meetings(d, r, L), FL = formLine(d, r, L), s = sc(d, r);
    var post = Y.state.view === 'game' && !r.live && r.date && !Y.matchOn?.();
    // map-in-analysis-v1 (PC 36bfab88: 패스 연결 only in the FT popup): the 🗺️ 경기 지도 card (패스 연결 · 슈팅 tabs) sits in 경기 분석 too.
    // When its 슈팅 tab has the 2D shot list it already carries the FM zones, so the zone-only card is not shown twice.
    // goal-list-stay-v1 (PC 12-28): 득점 장면 is the way to each goal's 2D and film, so it stays, in the same place above the map.
    var vrec = null; try { vrec = post && Y.mods.viz && Y.mods.viz.recOf ? Y.mods.viz.recOf(d, r) : null; } catch (e) { vrec = null; }
    var map = post ? Y.modPiece('viz', 'report', [d, r, '']) : '';
    var report = (post ? Y.modPiece('shot642','legacy',[d,r,true,!!(vrec && vrec.shotList && vrec.shotList.length)]) : '') + map;
    if (!V.rows.length && !P && !F.length && !H.length && !(Y.mods.ai && Y.mods.ai.on(d))) return report;
    var out = '<div class="mtc-review an"><h4>🔬 분석실<small>이 경기만이 아니라 시즌 전체와 견줘 봐요</small></h4>';
    try { if (Y.mods.ai && Y.mods.ai.analysis) out += Y.mods.ai.analysis(d, r, { F: F, V: V, P: P, H: H }); } catch (e) { } // v5.18: the AI analyst
    if (F.length) out += '<div class="an-f">' + F.map(function (x) { return '<div class="' + x[0] + '"><i>' + x[1] + '</i><span><small>' + esc(x[2]) + '</small><b>' + esc(x[3]) + '</b></span></div>'; }).join('') + '</div>';
    if (V.rows.length) out += '<h5 class="ca-h">📏 시즌 평균과 비교<small>이번 시즌 다른 ' + V.n + '경기 평균 · 순위는 ' + (V.n + 1) + '경기 중</small></h5><div class="an-v">' + V.rows.map(function (x) {
      var good = x.diff > (x.k[3] ? 0.15 : 1.5), bad = x.diff < -(x.k[3] ? 0.15 : 1.5), w = Math.max(4, Math.min(100, x.inv ? 50 : x.avg ? x.me / Math.max(x.me, x.avg) * 100 : 50));
      return '<div class="' + (good ? 'up' : bad ? 'dn' : '') + '"><span>' + esc(x.k[1]) + '</span><b>' + f(x.me, x.k[3]) + x.k[2] + '</b><small>평균 ' + f(x.avg, x.k[3]) + x.k[2] + '</small><em>' + (good ? '▲' : bad ? '▼' : '–') + '</em><i class="' + (x.rank <= 3 ? 'hi' : x.rank > x.of - 3 ? 'lo' : '') + '">' + (x.rank <= 3 ? '시즌 ' + x.rank + '위' : x.rank > x.of - 3 ? '시즌 하위권' : '') + '</i></div>';
    }).join('') + '</div>';
    if (P) {
      var mx = Math.max(0.3, Math.max.apply(null, P.map(function (p) { return Math.max(p.ux, p.tx); })));
      var best = P.slice().sort(function (a, b) { return (b.ux - b.tx) - (a.ux - a.tx); })[0], worst = P.slice().sort(function (a, b) { return (a.ux - a.tx) - (b.ux - b.tx); })[0];
      out += '<h5 class="ca-h">⏳ 15분 구간별 기회<small>위 우리 xG · 아래 상대 xG · ⚽ 골</small></h5><div class="an-sp">' + P.map(function (p) {
        return '<div class="' + (p === best && p.ux - p.tx > 0.2 ? 'best' : p === worst && p.tx - p.ux > 0.2 ? 'worst' : '') + '"><span class="u"><i style="height:' + Math.round(p.ux / mx * 100) + '%"></i></span><span class="t"><i style="height:' + Math.round(p.tx / mx * 100) + '%"></i></span><small>' + p.a + '–' + p.b + '\'</small><b>' + (p.gu ? '⚽'.repeat(Math.min(3, p.gu)) : '') + (p.gt ? '<u>' + '⚽'.repeat(Math.min(3, p.gt)) + '</u>' : '') + '</b></div>';
      }).join('') + '</div><p class="an-note">' + (best.ux - best.tx > 0.2 ? '가장 좋았던 구간은 <b>' + best.a + '–' + best.b + '분</b>(xG ' + f(best.ux, 2) + ' 대 ' + f(best.tx, 2) + ')' : '어느 구간도 확실히 앞서지 못했어요') + (worst.tx - worst.ux > 0.2 ? ' · 가장 힘들었던 구간은 <b>' + worst.a + '–' + worst.b + '분</b>(상대 xG ' + f(worst.tx, 2) + ')' : '') + '</p>';
    }
    if (FL.length >= 3) {
      var fm = Math.max(1, Math.max.apply(null, FL.map(function (x) { return Math.max(x.ux || 0, x.tx || 0); })));
      out += '<h5 class="ca-h">📈 최근 ' + FL.length + '경기 흐름<small>막대 = xG (우리 · 상대)</small></h5><div class="an-fl">' + FL.map(function (x) {
        return '<div class="' + (x.me ? 'me' : '') + '" title="' + esc(x.opp + ' ' + x.s) + '"><span><i class="u" style="height:' + Math.round((x.ux || 0) / fm * 100) + '%"></i><i class="t" style="height:' + Math.round((x.tx || 0) / fm * 100) + '%"></i></span><b class="r' + x.res + '">' + x.s + '</b><small>' + esc(String(x.opp || '').slice(0, 6)) + '</small></div>';
      }).join('') + '</div>';
    }
    if (H.length) {
      var w = H.filter(function (x) { return x.res === 'W'; }).length, dr = H.filter(function (x) { return x.res === 'D'; }).length, l = H.length - w - dr;
      out += '<h5 class="ca-h">🤝 ' + esc(J(s.opp, '과', '와')) + '의 지난 맞대결<small>야고비 기록 ' + H.length + '경기 · ' + w + '승 ' + dr + '무 ' + l + '패</small></h5><div class="an-h2h">' + H.map(function (x) { return '<span class="r' + x.res + '"><b>' + x.us + '-' + x.th + '</b><small>' + (x.h ? '홈' : '원정') + ' · ' + esc(Y.md(x.r.date)) + '</small></span>'; }).join('') + '</div>';
    }
    return report + out + '</div>';
  }
  Y.mods.analysis = { card: card, factors: factors, spells: spells, vsSeason: vsSeason };
})();
