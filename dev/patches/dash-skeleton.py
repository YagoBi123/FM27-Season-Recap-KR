# Dashboard with no data yet (jacob 12-03 04:55: "모든걸 데이터 없을때 형태는 유지하고 위에 데이터없음 상태로"): before the
# season's first game every card keeps the place and shape it has during the season — the season strip (home/away,
# season flow, TOP 3), next match, best XI, fixtures, season prediction, player of the month — drawn as a dimmed
# placeholder with a "데이터 없음" note on top. Usage: python3 dash-skeleton.py <app.js> (idempotent).
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'function skelCard' in s: print('already patched'); sys.exit(0)
def rep(old, new):
    global s
    assert s.count(old) == 1, (old[:90], s.count(old)); s = s.replace(old, new)

helpers = r'''
  // ---- "데이터 없음" placeholders (12-03): the card's own frame and rough shape, dimmed, with a note on top.
  function noGamesYet(d) { try { return !seasonGames(d).length && !(((d.chart || {}).rounds) || []).some(function (r) { return r && r.res; }); } catch (e) { return false; } }
  function skelBars(kind) {
    var b = function (w, h) { return '<i style="width:' + w + '%;height:' + (h || 10) + 'px"></i>'; }, rows = function (n, f) { var o = ''; for (var i = 0; i < n; i++) o += f(i); return o; };
    if (kind === 'pitch') { var pos = [[50, 8], [20, 26], [50, 26], [80, 26], [50, 44], [35, 60], [65, 60], [12, 76], [37, 78], [63, 78], [88, 76], [50, 93]]; return '<div class="mx-pitch sk-pitch" style="height:560px">' + pos.slice(0, 11).concat([pos[11]]).slice(0, 11).map(function (q) { return '<u class="sk-dot" style="left:' + q[0] + '%;top:' + q[1] + '%"></u>'; }).join('') + '</div>'; }
    if (kind === 'rows') return '<div class="sk-rows">' + rows(4, function (i) { return '<div class="sk-row">' + b(18, 26) + b(40 - i * 4, 12) + b(14, 12) + '</div>'; }) + '</div>';
    if (kind === 'table') return '<div class="sk-rows">' + rows(8, function (i) { return '<div class="sk-row t">' + b(6) + b(30 - (i % 3) * 4) + b(10) + b(10) + b(10) + b(10) + '</div>'; }) + '</div>';
    if (kind === 'stats') return '<div class="sk-grid">' + rows(3, function () { return '<div class="sk-box">' + b(50, 9) + b(35, 18) + b(60, 8) + '</div>'; }) + '</div>' + '<div class="sk-rows">' + rows(3, function (i) { return '<div class="sk-row">' + b(4, 12) + b(55 - i * 8, 10) + '</div>'; }) + '</div>';
    if (kind === 'months') return '<div class="sk-months">' + rows(9, function (i) { return '<div class="sk-m">' + b(70, 14) + b(50, 14) + b(80, 6) + '</div>'; }) + '</div>';
    if (kind === 'top3') return '<div class="sk-grid">' + rows(3, function () { return '<div class="sk-col"><div class="sk-box">' + b(70, 22) + '</div>' + b(85, 9) + b(75, 9) + '</div>'; }) + '</div>';
    if (kind === 'sides') return '<div class="sk-grid two">' + rows(2, function () { return '<div class="sk-box">' + b(60, 12) + '<span class="sk-flags">' + rows(5, function () { return '<u></u>'; }) + '</span>' + b(70, 8) + b(55, 8) + '</div>'; }) + '</div>';
    if (kind === 'motm') return '<div class="sk-box sk-motm"><u class="sk-face"></u><span>' + b(45, 14) + b(30, 9) + '</span>' + b(12, 30) + '</div>' + '<div class="sk-rows">' + rows(2, function () { return '<div class="sk-row">' + b(60, 10) + '</div>'; }) + '</div>';
    return '<div class="sk-rows">' + rows(4, function (i) { return '<div class="sk-row">' + b(80 - i * 10) + '</div>'; }) + '</div>';
  }
  function skelNote(msg) { return '<div class="sk-note"><b>데이터 없음</b><span>' + esc(msg || '첫 경기가 끝나면 채워져요') + '</span></div>'; }
  function skelCard(cls, title, kind, msg) { return '<div class="card ' + cls + ' skel"><h3>' + title + '</h3><div class="sk-body">' + skelBars(kind) + skelNote(msg) + '</div></div>'; }
'''
anchor = '  function safeCard(make) {'
s = s.replace(anchor, helpers + anchor, 1)

# next match: in-season the dashboard leads with it
rep("    var mdayHtml = safeCard(function () { return matchdayCard(d, matchToday); });",
    "    var mdayHtml = safeCard(function () { return matchdayCard(d, matchToday); }), skel0 = noGamesYet(d);\n"
    "    if (!mdayHtml && skel0) mdayHtml = skelCard('mday', '다음 경기', 'stats', '경기 일정이 나오면 상대 분석 · 프리뷰가 여기에 보여요');")
# fixture list: four placeholder rows instead of "일정 없음"
rep("    if (!games.length) return '<div class=\"bf-next\"><div class=\"bf-col\"><h4>다음 일정</h4><div class=\"nx-none\">",
    "    if (!games.length && noGamesYet(d) && !d.seasonComplete) return '<div class=\"bf-next\"><div class=\"bf-col\"><h4>다음 일정</h4><div class=\"sk-body\">' + skelBars('rows') + skelNote('경기 일정이 나오면 채워져요') + '</div></div></div>';\n"
    "    if (!games.length) return '<div class=\"bf-next\"><div class=\"bf-col\"><h4>다음 일정</h4><div class=\"nx-none\">")
# best XI, season prediction, player of the month
rep("safeCard(function () { return predWidget(d); })", "(safeCard(function () { return predWidget(d); }) || (skel0 ? skelCard('predw', '시즌 예측', 'table', '몇 경기 치르면 순위 확률이 나와요') : ''))")
rep("      + colA + safeCard(function () { return nowXiCard(d); })", "      + colA + (safeCard(function () { return nowXiCard(d); }) || (skel0 ? skelCard('nx-card', '⭐ 시즌 베스트 11', 'pitch', '경기를 치르면 자리마다 최고 평점 선수가 서요') : ''))")
rep("monthCard(d); })) + safeCard(function () { return pressNowCard(d)", "monthCard(d); }) || (skel0 ? skelCard('motm', '이달의 선수', 'motm') : '')) + safeCard(function () { return pressNowCard(d)")
# the season strip: home/away, season flow, TOP 3
rep("    var t3Html = ''; try { t3Html = top3Card(d); } catch (e) { t3Html = ''; }",
    "    var t3Html = ''; try { t3Html = top3Card(d); } catch (e) { t3Html = ''; }\n"
    "    if (noGamesYet(d)) {\n"
    "      if (!sdHtml) sdHtml = '<div class=\"td-sides skel\"><small>홈 요새 · 원정 군단</small><div class=\"sk-body\">' + skelBars('sides') + skelNote() + '</div></div>';\n"
    "      if (!wxHtml) wxHtml = '<div class=\"td-wxf solo wxonly\"><div class=\"td-wx skel\"><small>시즌 흐름</small><div class=\"sk-body\">' + skelBars('months') + skelNote() + '</div></div></div>';\n"
    "      if (!t3Html) t3Html = '<div class=\"td-top3 kpi kt3 t3v2 skel\"><div class=\"t3-ttl\">득점 · 도움 · 평점 TOP 3</div><div class=\"sk-body\">' + skelBars('top3') + skelNote('첫 골이 나오면 채워져요') + '</div></div>';\n"
    "    }")
open(p, 'w', encoding='utf-8').write(s); print('patched')
