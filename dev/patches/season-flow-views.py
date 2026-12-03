# Season-flow views (jacob 12-03: "A가좋은데 … 다넣고 알아서 바꾸라할까"): the dashboard's 시즌 흐름 card gets five views
# switched from its top-right corner (흐름 = rank line + month W-D-L bars · 표 · 경기 · 막대 · 날씨 = the old weather cards, default since 12-03 03:51
# ); the choice is remembered. The card also moves left of the 득점·도움·평점 TOP 3, and the next-match card's
# "D-7 · 원정 …" line moves up beside its tabs.  Usage: python3 season-flow-views.py <path to app.js> (idempotent).
import sys, re
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'sfViews(' in s: print('already patched'); sys.exit(0)
def rep(old, new, cnt=1):
    global s
    assert s.count(old) == cnt, (old[:80], s.count(old)); s = s.replace(old, new)

# 1) per-month goals and match list; league round -> month
rep("if (!wxM[k]) { wxM[k] = { w: 0, d: 0, l: 0 }; wxOrder.push(k); } wxM[k][m.res === 'W' ? 'w' : m.res === 'L' ? 'l' : 'd']++;",
    "if (!wxM[k]) { wxM[k] = { w: 0, d: 0, l: 0, gf: 0, ga: 0, ms: [] }; wxOrder.push(k); } wxM[k][m.res === 'W' ? 'w' : m.res === 'L' ? 'l' : 'd']++; wxM[k].gf += +m.gf || 0; wxM[k].ga += +m.ga || 0; wxM[k].ms.push(m);")
rep("var mk = lg[li].date.slice(0, 7); if (wxPos[mk] == null) wxPos[mk] = rr[ri].pos; }",
    "var mk = lg[li].date.slice(0, 7); if (wxPos[mk] == null) wxPos[mk] = rr[ri].pos; rr[ri].mk = mk; }\n      state.sfRounds = rr;")

# 2) the card: header with the view switch, the four new views, then the old weather row as the fifth
old_head = "var wxHtml = wxOrder.length >= 2 ? '<div class=\"td-wx\" data-sppop=\"wx\" title=\"누르면 달마다 자세히\"><small>시즌 흐름 <u>달마다 순위 · 날씨 · 승-무-패</u>' + (wxNow != null ? '<b class=\"wx-now\">지금 <em>' + wxNow + '위</em></b>' : '') + '</small><div class=\"td-wxr\">'"
new_head = "var sfV = sfView(), wxHtml = wxOrder.length >= 2 ? '<div class=\"td-wx sfx\" data-sfv=\"' + sfV + '\" data-sppop=\"wx\" title=\"누르면 달마다 자세히\"><small>시즌 흐름 <u>' + SF_SUB.map(function (x) { return '<i data-sfs=\"' + x[0] + '\">' + x[2] + '</i>'; }).join('') + '</u>' + (wxNow != null ? '<b class=\"wx-now\">지금 <em>' + wxNow + '위</em></b>' : '') + '<span class=\"sf-sw\" role=\"group\" aria-label=\"시즌 흐름 보기\">' + SF_SUB.map(function (x) { return '<button type=\"button\" data-sfset=\"' + x[0] + '\" title=\"' + x[2] + '\">' + x[1] + '</button>'; }).join('') + '</span></small>' + sfViews(d, wxOrder, wxM, wxPos, wxNow) + '<div class=\"td-wxr sf-v sf-wx\">'"
rep(old_head, new_head)

# 3) helpers (before tdFlowHtml's comment block: put them right before 'function tdFlowHtml')
helpers = r'''
  // ---- Season-flow views (12-03). Same data as the weather row: month W-D-L, month-end league position, the league rounds.
  var SF_SUB = [['line', '흐름', '라운드별 순위 · 달마다 승-무-패'], ['tbl', '표', '달마다 순위 · 승-무-패 · 경기당 승점'], ['tile', '경기', '달마다 경기 하나하나'], ['bar', '막대', '달마다 경기당 승점 · 위 숫자 = 월말 순위'], ['wx', '날씨', '달마다 순위 · 날씨 · 승-무-패']];
  function sfView() { var v = ''; try { v = localStorage.getItem('yagobi.sfView') || ''; } catch (e) { } return /^(line|tbl|tile|bar|wx)$/.test(v) ? v : 'wx'; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-sfset]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var v = b.getAttribute('data-sfset'), box = b.closest('.td-wx'); if (box) box.setAttribute('data-sfv', v);
    try { localStorage.setItem('yagobi.sfView', v); } catch (er) { }
  }, true);
  function sfViews(d, order, M, P, now) {
    var ks = order.slice(-10), cur = d.gameDate ? d.gameDate.slice(0, 7) : '';
    var mo = function (k) { return (+k.slice(5)) + '월'; };
    var pp = function (q) { var n = q.w + q.d + q.l; return n ? (q.w * 3 + q.d) / n : 0; };
    var prevPos = function (k) { var bs = order.slice(0, order.indexOf(k)).filter(function (x) { return P[x] != null; }); return bs.length ? P[bs[bs.length - 1]] : null; };
    var mv = function (k) { var a = P[k], b = prevPos(k); if (a == null || b == null || a === b) return ''; var v = b - a; return '<s class="' + (v > 0 ? 'up' : 'dn') + '">' + (v > 0 ? '▲' : '▼') + Math.abs(v) + '</s>'; };
    var tip = function (k) { var q = M[k]; return esc(mo(k) + (P[k] != null ? ' · 월말 ' + P[k] + '위' : '') + ' · ' + q.w + '승 ' + q.d + '무 ' + q.l + '패 · 득점 ' + q.gf + ' 실점 ' + q.ga + ' · 경기당 ' + num(pp(q), 2) + '점'); };
    var at = function (k) { return ' data-spk="' + k + '" data-wxtip="' + tip(k) + '"' + (k === cur ? ' class="cur"' : ''); };
    var wdl = function (q) { return '<span class="sf-wdl"><i class="w" style="flex:' + q.w + '"></i><i class="d" style="flex:' + q.d + '"></i><i class="l" style="flex:' + q.l + '"></i></span>'; };
    var pcol = function (v) { return v >= 2.2 ? '#22c55e' : v >= 1.7 ? '#84cc16' : v >= 1.3 ? '#eab308' : v >= 1 ? '#f97316' : '#ef4444'; };
    var out = '';
    // 흐름: the league position round by round (one band per month), month-end badges on it, the month's W-D-L under it.
    (function () {
      var rr = (state.sfRounds || []).filter(function (r) { return r.mk && ks.indexOf(r.mk) >= 0; }), teams = Math.max(2, ((d.chart || {}).teams) || 20);
      var ps = rr.map(function (r) { return r.pos; }).concat(ks.map(function (k) { return P[k]; }).filter(function (x) { return x != null; }));
      var lo = ps.length ? Math.max(1, Math.min.apply(null, ps) - 1) : 1, hi = ps.length ? Math.min(teams, Math.max(lo + 5, Math.max.apply(null, ps) + 1)) : teams;
      var Y = function (p) { return 12 + (p - lo) / Math.max(1, hi - lo) * 76; }, n = ks.length, xs = [], line = '';
      ks.forEach(function (k, i) { var rs = rr.filter(function (r) { return r.mk === k; }); rs.forEach(function (r, j) { xs.push([(i + (j + .5) / rs.length) / n * 100, Y(r.pos)]); }); });
      var r0 = (state.sfRounds || []).indexOf(rr[0]); if (r0 > 0) xs.unshift([0, Y(Math.min(hi, Math.max(lo, state.sfRounds[r0 - 1].pos)))]);
      if (xs.length >= 2) line = '<svg class="sf-ln" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + xs.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(2) + ' ' + q[1].toFixed(2); }).join(' ') + '" vector-effect="non-scaling-stroke"/></svg>';
      var bands = '';
      try {
        var zs = {}; (d.table || []).forEach(function (r) { if (r && r.zone && r.pos >= lo && r.pos <= hi) (zs[r.zone] = zs[r.zone] || []).push(r.pos); });
        Object.keys(zs).forEach(function (z) { var a = Math.min.apply(null, zs[z]) - .5, b = Math.max.apply(null, zs[z]) + .5; bands += '<u class="sf-z z-' + z + '" style="top:' + Y(Math.max(lo, a)) + '%;height:' + (Y(Math.min(hi, b)) - Y(Math.max(lo, a))) + '%" title="' + esc(zoneLabel(z)) + '"></u>'; });
      } catch (e) { }
      var seps = ks.slice(1).map(function (k, i) { return '<u class="sf-sep" style="left:' + ((i + 1) / n * 100) + '%"></u>'; }).join('');
      var dots = xs.map(function (q) { return '<b class="sf-dot" style="left:' + q[0] + '%;top:' + q[1] + '%"></b>'; }).join('');
      var tags = ks.map(function (k, i) { if (P[k] == null) return ''; var y = Y(P[k]); return '<em class="sf-tag' + (k === cur ? ' now' : '') + (P[k] === 1 ? ' p1' : '') + (y > 60 ? ' up' : '') + '" style="left:' + ((i + .5) / n * 100) + '%;top:' + y + '%">' + P[k] + '위' + mv(k) + '</em>'; }).join('');
      out += '<div class="sf-v sf-line"><div class="sf-plot">' + bands + seps + line + dots + tags + '</div><div class="sf-mb">' + ks.map(function (k) { var q = M[k]; return '<span' + at(k) + '><b>' + mo(k) + '</b>' + wdl(q) + '<em>' + q.w + '-' + q.d + '-' + q.l + '</em></span>'; }).join('') + '</div></div>';
    })();
    // 표: Opta-style table, the points-per-game cell coloured by how good the month was.
    out += '<div class="sf-v sf-tbl"><table><thead><tr><th></th>' + ks.map(function (k) { return '<th' + (k === cur ? ' class="cur"' : '') + '>' + mo(k) + '</th>'; }).join('') + '</tr></thead><tbody>'
      + '<tr><th>월말 순위</th>' + ks.map(function (k) { return '<td' + at(k) + '><b class="' + (P[k] === 1 ? 'p1' : '') + '">' + (P[k] != null ? P[k] : '–') + '</b>' + mv(k) + '</td>'; }).join('') + '</tr>'
      + '<tr><th>승-무-패</th>' + ks.map(function (k) { var q = M[k]; return '<td' + at(k) + '><i class="w">' + q.w + '</i>-<i class="d">' + q.d + '</i>-<i class="l">' + q.l + '</i></td>'; }).join('') + '</tr>'
      + '<tr><th>경기당 승점</th>' + ks.map(function (k) { var v = pp(M[k]); return '<td' + at(k) + ' style="background:' + pcol(v) + '33;color:' + pcol(v) + '">' + num(v, 2) + '</td>'; }).join('') + '</tr>'
      + '<tr><th>골득실</th>' + ks.map(function (k) { var g = M[k].gf - M[k].ga; return '<td' + at(k) + '><i class="' + (g > 0 ? 'w' : g < 0 ? 'l' : 'd') + '">' + (g > 0 ? '+' : '') + g + '</i></td>'; }).join('') + '</tr></tbody></table></div>';
    // 경기: every match of the month as a result tile with the score.
    out += '<div class="sf-v sf-tile">' + ks.map(function (k) { return '<span' + at(k) + '><b>' + (P[k] != null ? P[k] + '<small>위</small>' : '–') + mv(k) + '</b><span class="sf-ms">' + M[k].ms.map(function (m) { return '<i class="' + m.res + '" title="' + esc((m.date || '').slice(5).replace('-', '/') + ' ' + (m.home ? '홈' : '원정') + ' ' + (m.opp || '') + ' ' + (m.gf != null ? m.gf + '-' + m.ga : '') + (m.comp ? ' · ' + m.comp : '')) + '">' + ({ W: '승', D: '무', L: '패' }[m.res] || '') + '<u>' + (m.gf != null ? m.gf + '-' + m.ga : '') + '</u></i>'; }).join('') + '</span><em>' + mo(k) + '</em></span>'; }).join('') + '</div>';
    // 막대: points per game as the bar height, month-end position on top, season average across.
    (function () {
      var t = ks.reduce(function (a, k) { var q = M[k]; a.p += q.w * 3 + q.d; a.n += q.w + q.d + q.l; return a; }, { p: 0, n: 0 }), avg = t.n ? t.p / t.n : 0;
      out += '<div class="sf-v sf-bar"><div class="sf-bars"><u class="sf-avg" style="bottom:' + (avg / 3 * 100) + '%"><small>평균 ' + num(avg, 2) + '</small></u>' + ks.map(function (k) { var v = pp(M[k]); return '<span' + at(k) + '><b>' + (P[k] != null ? P[k] + '<small>위</small>' : '–') + mv(k) + '</b><i style="height:' + Math.max(4, v / 3 * 100) + '%;background:' + pcol(v) + '"><em>' + num(v, 1) + '</em></i></span>'; }).join('') + '</div><div class="sf-bl">' + ks.map(function (k) { var q = M[k]; return '<span' + at(k) + '><b>' + mo(k) + '</b><em>' + q.w + '-' + q.d + '-' + q.l + '</em></span>'; }).join('') + '</div></div>';
    })();
    return out;
  }
'''
anchor = '  function tdFlowHtml('
assert s.count(anchor) == 1
s = s.replace(anchor, helpers + anchor)

# 4) the season-flow card goes left of the TOP 3
rep("'\">' + goalHtml + sdHtml + t3Html + wxHtml + '</div>';", "'\">' + goalHtml + sdHtml + wxHtml + t3Html + '</div>';")
open(p, 'w', encoding='utf-8').write(s); print('patched')

# 5) next match: the date line in parts, so a narrow card can drop the competition first (CSS container query)
s = open(p, encoding='utf-8').read()
old = "'<small>' + (dd === 0 ? '오늘' : dd != null && dd > 0 ? 'D-' + dd : '') + ' · ' + (nx.home ? '홈 ' : '원정 ') + esc(nx.opp) + (nx.comp ? ' · ' + esc(nx.comp) : '') + '</small></h3>'"
new = "'<small title=\"' + esc((nx.home ? '홈 ' : '원정 ') + nx.opp + (nx.comp ? ' · ' + nx.comp : '')) + '\">' + (dd === 0 ? '<b class=\"md-dd\">오늘</b> · ' : dd != null && dd > 0 ? '<b class=\"md-dd\">D-' + dd + '</b> · ' : '') + '<span class=\"md-op\">' + (nx.home ? '홈 ' : '원정 ') + esc(nx.opp) + '</span>' + (nx.comp ? '<span class=\"md-cp\"> · ' + esc(nx.comp) + '</span>' : '') + '</small></h3>'"
old2 = ".replace('<small>', tabsH + '<small>')"
if old in s and s.count(old2) == 1:
    s = s.replace(old, new).replace(old2, ".replace('<small', tabsH + '<small')"); open(p, 'w', encoding='utf-8').write(s); print('next-match line patched')
s = open(p, encoding='utf-8').read()
o3 = "'<button type=\"button\" data-mdtab=\"' + p[0] + '\" class=\"'"
if s.count(o3) == 1:
    s = s.replace(o3, "'<button type=\"button\" data-mdtab=\"' + p[0] + '\" title=\"' + p[1].replace(/^\\S+\\s/, '') + '\" class=\"'"); open(p, 'w', encoding='utf-8').write(s); print('tab titles')
