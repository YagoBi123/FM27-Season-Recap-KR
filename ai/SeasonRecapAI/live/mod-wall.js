/* Yagobi v5.17 — 🎖️ 업적 벽: the manager's own career challenges (not player cards).
   Each challenge has bronze · silver · gold steps, a progress bar and a badge once done. Progress is the
   best ever seen in this career, kept in this browser (career key), so a record from an old season stays. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var TIER = ['브론즈', '실버', '골드'];

  function careerWins(d) {
    // wins over the whole career: our match archive first; when it is short, the season records.
    var L = (Y.mcStore(d).list || []), w = 0;
    L.forEach(function (r) { if (!r || r.hs == null) return; var mh = r.mineHome != null ? r.mineHome : r.home === d.club, us = +(mh ? r.hs : r['as']), th = +(mh ? r['as'] : r.hs); if (us > th) w++; });
    var s = d.status || {}; return Math.max(w, +s.won || 0);
  }
  function seasonsDone(d) { return (d.careerSeasons || []).filter(function (x) { return x && x.position; }); }
  function posNum(p) { var m = String(p || '').match(/\d+/); return m ? +m[0] : null; }
  function bigWin(d) { var b = 0; (d.recent || []).forEach(function (m) { if (m.res === 'W') b = Math.max(b, (+m.gf || 0) - (+m.ga || 0)); }); var r = d.records && d.records.biggestWin; if (r) b = Math.max(b, (+r.gf || 0) - (+r.ga || 0)); return b; }
  function rivalWins(d) { var r = d.extras && d.extras.rival; return r ? +r.won || 0 : 0; }

  // [id, icon, title, how, targets, value(d)]
  var LIST = [
    ['unbeaten', '🛡️', '무패 행진', '연속 무패 경기', [10, 20, 30], function (d) { return Math.max(+(d.records || {}).longestUnbeaten || 0, +(d.status || {}).unbeatenRun || 0); }],
    ['winrun', '🔥', '연승 기계', '연속 승리', [5, 8, 12], function (d) { return Math.max(+(d.records || {}).longestWin || 0, +(d.status || {}).winRun || 0); }],
    ['clean', '🧤', '철벽', '한 시즌 무실점 경기', [10, 15, 20], function (d) { return +(d.records || {}).cleanSheets || 0; }],
    ['goals', '⚽', '화력 쇼', '한 시즌 리그 득점', [60, 80, 100], function (d) { return +(d.status || {}).goalsFor || 0; }],
    ['points', '📈', '승점 사냥꾼', '한 시즌 리그 승점', [70, 85, 95], function (d) { return +(d.status || {}).points || 0; }],
    ['bigwin', '💥', '대승', '한 경기 최다 골 차 승리', [3, 5, 7], bigWin],
    ['youth', '🌱', '유스 키우기', '유스 출신 1군 데뷔', [3, 5, 10], function (d) { return ((d.youth || {}).debuts || []).filter(function (x) { return x && x.firstApp; }).length; }],
    ['derby', '⚔️', '더비 지배자', '라이벌전 승리', [3, 6, 10], rivalWins],
    ['wins', '🏟️', '승리 수집가', '감독 통산 승리', [50, 150, 300], careerWins],
    ['trophies', '🏆', '트로피 헌터', '커리어 트로피', [1, 5, 10], function (d) { return +d.trophyTotal || 0; }],
    ['titles', '👑', '챔피언', '리그 우승', [1, 3, 5], function (d) { return seasonsDone(d).filter(function (x) { return /우승/.test(x.outcome || '') || posNum(x.position) === 1; }).length; }],
    ['promo', '⬆️', '계단 오르기', '승격', [1, 2, 3], function (d) { return seasonsDone(d).filter(function (x) { return /승격/.test(x.outcome || ''); }).length; }],
    ['survive', '🪢', '강등권 잔류', '강등권을 피해 마친 시즌 (하위 5위 안에서)', [1, 2, 3], function (d) { var n = 0; seasonsDone(d).forEach(function (x) { var p = posNum(x.position); if (p && p >= 14 && p <= 17 && !/강등/.test(x.outcome || '')) n++; }); return n; }],
    ['seasons', '📅', '오래가는 감독', '완주한 시즌', [3, 5, 10], function (d) { return seasonsDone(d).length; }],
    ['awards', '🎙️', '이달의 감독', '감독상 수상', [1, 3, 6], function (d) { return (d.awards || []).filter(function (a) { return /감독/.test(a.name || ''); }).length; }]
  ];

  function key(d) { return Y.careerKey(d, 'wall'); }
  function tick(d, quiet) {
    if (!d || !d.club) return null;
    var S = Y.loadJson(key(d), null) || { best: {}, got: {} }, fresh = !Y.loadJson(key(d), null), ch = false, news = [];
    LIST.forEach(function (c) {
      var v = 0; try { v = +c[5](d) || 0; } catch (e) { v = 0; }
      if (v > (S.best[c[0]] || 0)) { S.best[c[0]] = v; ch = true; }
      var best = S.best[c[0]] || 0;
      c[4].forEach(function (t, i) { var k = c[0] + i; if (best >= t && !S.got[k]) { S.got[k] = fresh ? '1' : (d.gameDate || '1'); ch = true; if (!fresh) news.push([c, i]); } });
    });
    if (ch) Y.saveJson(key(d), S);
    if (!quiet && news.length) { var n = news[news.length - 1]; Y.toast(n[0][1], '업적 벽 · ' + n[0][2] + ' ' + TIER[n[1]], n[0][3] + ' ' + n[0][4][n[1]] + ' 달성', 'trophy'); }
    return S;
  }
  function html(d) {
    var S = tick(d, true) || { best: {}, got: {} };
    var cards = LIST.map(function (c) {
      var best = S.best[c[0]] || 0, lvl = c[4].filter(function (t) { return best >= t; }).length, next = c[4][Math.min(lvl, 2)], prev = lvl ? c[4][lvl - 1] : 0;
      var pct = lvl >= 3 ? 100 : Math.max(0, Math.min(100, Math.round((best - prev) / Math.max(1, next - prev) * 100)));
      var when = lvl ? S.got[c[0] + (lvl - 1)] : null;
      return { c: c, best: best, lvl: lvl, next: next, pct: pct, when: when, near: lvl < 3 ? (best - prev) / Math.max(1, next - prev) : -1 };
    });
    var earned = cards.reduce(function (t, x) { return t + x.lvl; }, 0), max = cards.length * 3;
    var near = cards.filter(function (x) { return x.lvl < 3 && x.near > 0; }).sort(function (a, b) { return b.near - a.near; }).slice(0, 3);
    cards.sort(function (a, b) { return b.lvl - a.lvl || b.near - a.near; });
    var tierCount = [1, 2, 3].map(function (n) { return cards.filter(function (x) { return x.lvl >= n; }).length; });
    var head = '<div class="card aw-hero"><div><span class="tr-kick">MANAGER WALL</span><h2>업적 벽</h2><p>감독으로서 해낸 도전들이에요. 선수 카드가 아니라 내 커리어 기록이에요.</p></div>'
      + '<div class="aw-sum"><span class="b"><b>' + tierCount[0] + '</b>브론즈</span><span class="s"><b>' + tierCount[1] + '</b>실버</span><span class="g"><b>' + tierCount[2] + '</b>골드</span><span class="all"><b>' + earned + '<small>/' + max + '</small></b>배지</span></div></div>';
    var nearHtml = near.length ? '<div class="card aw-near"><h3>🎯 곧 딸 수 있어요</h3><div class="aw-nrow">' + near.map(function (x) { return '<div><i>' + x.c[1] + '</i><b>' + esc(x.c[2]) + ' ' + TIER[x.lvl] + '</b><span>' + esc(x.c[3]) + ' ' + x.best + ' / ' + x.next + '</span><em style="--p:' + x.pct + '%"></em></div>'; }).join('') + '</div></div>' : '';
    var grid = '<div class="aw-grid">' + cards.map(function (x) {
      var medal = ['none', 'b', 's', 'g'][x.lvl];
      return '<div class="aw-card ' + medal + '" title="' + esc(x.c[3] + ' · 브론즈 ' + x.c[4][0] + ' · 실버 ' + x.c[4][1] + ' · 골드 ' + x.c[4][2]) + '"><div class="aw-medal"><i>' + x.c[1] + '</i></div><div class="aw-body"><b>' + esc(x.c[2]) + '</b><small>' + esc(x.c[3]) + '</small>'
        + '<div class="aw-steps">' + x.c[4].map(function (t, i) { return '<span class="' + (x.lvl > i ? 'on ' : '') + ['b', 's', 'g'][i] + '">' + t + '</span>'; }).join('') + '</div>'
        + '<div class="aw-bar"><em style="width:' + x.pct + '%"></em></div><span class="aw-val">' + (x.lvl >= 3 ? '골드 완성 · 최고 ' + x.best : '최고 ' + x.best + ' · 다음 ' + x.next) + (x.when && x.when !== '1' ? ' · ' + esc(Y.md(x.when)) + ' 달성' : '') + '</span></div></div>';
    }).join('') + '</div>';
    return head + nearHtml + '<div class="card"><h3>모든 도전<small>마우스를 올리면 단계별 목표가 보여요 · 최고 기록은 이 커리어 전체에서</small></h3>' + grid + '</div>';
  }
  Y.mods.wall = { html: html, tick: tick, LIST: LIST };
})();
