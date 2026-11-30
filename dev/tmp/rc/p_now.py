f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
# 1) top strip: the next match, the league place and the form are all shown again right below, so the
#    strip keeps what is only here: the season's goal on one line, what to do now, and the season weather.
a="""    return '<div class="card today' + (wxHtml ? ' wx5' : '') + '"><div class="td-next"><small>'"""
i=s.index(a); j=s.index("\n",s.index("+ '<div class=\"td-todo\"><small>지금 할 일</small>", i))
new = """    var goalHtml = ''; try { goalHtml = seasonGoalHtml(d, mood); } catch (e) { goalHtml = ''; }
    return '<div class="card today slim' + (wxHtml ? ' haswx' : '') + (goalHtml ? ' hasgoal' : '') + '">' + goalHtml
      + '<div class="td-todo"><small>지금 할 일</small><div>' + (bits.length ? bits.join('') : '<span class="td-none">밀린 일이 없어요 👍</span>') + '</div></div>' + wxHtml + '</div>';"""
s=s[:i]+new+s[j:]
rep("  function todayCard(d) {", """  // The season's goal on one line: every league place as a small cell (coloured by what it leads to),
  // ours marked, and how far the nearest line is.
  function seasonGoalHtml(d, mood) {
    var s = d.status || {}, rows = (d.table || []).filter(function (r) { return r && r.pos; }).sort(function (a, b) { return a.pos - b.pos; });
    if (!s.position || rows.length < 4) return '';
    var me = rows.filter(function (r) { return r.mine; })[0]; if (!me) return '';
    var cells = rows.map(function (r) { return '<i class="' + (r.zone ? 'z-' + esc(r.zone) : '') + (r.mine ? ' me' : '') + '" title="' + esc(r.pos + '위 ' + r.team + (r.points != null ? ' · 승점 ' + r.points : '')) + '"></i>'; }).join('');
    var up = null, dn = null;
    // The nearest better line above us, and the nearest worse one below.
    for (var i = rows.indexOf(me) - 1; i >= 0; i--) if ((rows[i].zone || '') !== (me.zone || '') && rows[i].zone && rows[i].zone !== 'down') { up = rows[i]; break; }
    for (var k = rows.indexOf(me) + 1; k < rows.length; k++) if ((rows[k].zone || '') !== (me.zone || '')) { dn = rows[k]; break; }
    var bits = [];
    if (up && up.points != null && me.points != null) bits.push('<b class="up">' + esc(zoneLabel(up.zone)) + '</b>까지 ' + Math.max(0, up.points - me.points + 1) + '점');
    if (dn && dn.points != null && me.points != null) bits.push((dn.zone ? '<b class="' + (dn.zone === 'down' ? 'dn' : '') + '">' + esc(zoneLabel(dn.zone)) + '</b>' : esc(dn.pos + '위')) + '과 ' + (me.points - dn.points) + '점 차');
    if (s.remaining != null) bits.push('남은 리그 ' + s.remaining + '경기');
    return '<div class="td-goal" data-go="predict" title="눌러서 예측 보기"><small>시즌 목표' + (d.leagueObjective ? ' <u>' + esc(d.leagueObjective) + '</u>' : '') + '</small><div class="tg-top"><b>' + s.position + '<i>위</i></b><span>' + (me.zone ? esc(zoneLabel(me.zone)) + ' 권' : '중위권') + (mood ? ' · ' + esc(mood) : '') + '</span></div><div class="tg-bar">' + cells + '</div><p>' + bits.join(' · ') + '</p></div>';
  }
  // Players whose last few matches are clearly above or below their own season average.
  function formCard(d) {
    var games = []; try { games = perfAll(d).games.filter(function (g) { return g && !g.multi && g.ps; }).slice(0, 5); } catch (e) { games = []; }
    if (games.length < 3) return '';
    var by = {}; (d.squad || []).forEach(function (p) { by[cleanName(p.name)] = p; });
    var acc = {};
    games.forEach(function (g) { g.ps.forEach(function (x) { if (!x.r || !by[x.n]) return; var a = acc[x.n] = acc[x.n] || { n: x.n, sum: 0, c: 0, g: 0, a: 0 }; a.sum += x.r; a.c++; a.g += x.g || 0; a.a += x.a || 0; }); });
    var list = Object.keys(acc).map(function (n) { var a = acc[n], p = by[n]; return a.c >= 3 && p.rating && p.apps >= 5 ? { p: p, avg: a.sum / a.c, d: a.sum / a.c - p.rating, c: a.c, g: a.g, a: a.a } : null; }).filter(Boolean);
    var up = list.filter(function (x) { return x.d >= 0.2; }).sort(function (a, b) { return b.d - a.d; }).slice(0, 3), dn = list.filter(function (x) { return x.d <= -0.2; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 3);
    if (!up.length && !dn.length) return '';
    var row = function (x, cls) { return '<div class="fm-row" data-pid="' + esc(x.p.name) + '">' + faceHtml(x.p.id, x.p.name, 'face xs', 'me') + '<b>' + esc(lastName(x.p.name)) + '</b><span>' + x.c + '경기 ' + num(x.avg, 2) + (x.g || x.a ? ' · ' + x.g + '골 ' + x.a + '도움' : '') + '</span><em class="' + cls + '">' + (x.d > 0 ? '▲ +' : '▼ ') + num(x.d, 2) + '</em></div>'; };
    return '<div class="card formc"><h3>요즘 폼<small>최근 ' + games.length + '경기 평점을 자기 시즌 평균과 비교</small></h3><div class="fm-cols"><div><h4>🔥 뜨는 선수</h4>' + (up.map(function (x) { return row(x, 'up'); }).join('') || '<p class="empty">아직 없어요</p>') + '</div><div><h4>🧊 식는 선수</h4>' + (dn.map(function (x) { return row(x, 'dn'); }).join('') || '<p class="empty">아직 없어요</p>') + '</div></div></div>';
  }
  // The next match in one card: the opponent, the AI's preview, the pundits' guesses and the full preview,
  // one at a time on ordinary days; all side by side across the page on a match day.
  function matchdayCard(d, today) {
    var nx = (d.next || [])[0]; if (!nx) return '';
    var panes = [];
    var add = function (k, label, fn) { var h = ''; try { h = fn() || ''; } catch (e) { h = ''; } if (h) panes.push([k, label, h]); };
    add('scout', '🔎 상대 분석', function () { return scoutCard(d); });
    add('pv', '📊 프리뷰', function () { return previewCard(d, nx, strengths(d), 'mid'); });
    add('ai', '🤖 AI 프리뷰', function () { return aiPreviewNote(d); });
    add('pundit', '🎙️ 해설진 예측', function () { return punditGameCard(d); });
    if (!panes.length) return '';
    var dd = d.gameDate && nx.date ? daysBetween(d.gameDate, nx.date) : null;
    var head = '<h3>' + (today ? '🏟️ 오늘은 경기 날' : '다음 경기') + '<small>' + (dd === 0 ? '오늘' : dd != null && dd > 0 ? 'D-' + dd : '') + ' · ' + (nx.home ? '홈 ' : '원정 ') + esc(nx.opp) + (nx.comp ? ' · ' + esc(nx.comp) : '') + '</small></h3>';
    if (today) return '<div class="card mday today-on">' + head + '<div class="md-all n' + Math.min(3, panes.length) + '">' + panes.filter(function (p) { return p[0] !== 'ai'; }).slice(0, 3).map(function (p) { return '<div class="md-pane">' + p[2] + '</div>'; }).join('') + '</div>' + (panes.filter(function (p) { return p[0] === 'ai'; })[0] ? '<div class="md-pane md-ai">' + panes.filter(function (p) { return p[0] === 'ai'; })[0][2] + '</div>' : '') + '</div>';
    var cur = panes.filter(function (p) { return p[0] === state.mdTab; })[0] || panes[0];
    return '<div class="card mday">' + head + (panes.length > 1 ? '<div class="seg small md-tabs">' + panes.map(function (p) { return '<button type="button" data-mdtab="' + p[0] + '" class="' + (p === cur ? 'on' : '') + '">' + p[1] + '</button>'; }).join('') + '</div>' : '') + '<div class="md-pane">' + cur[2] + '</div></div>';
  }
  function todayCard(d) {""")
# 2 + 6) now view: one match card instead of three; across the top on a match day
rep("""    html = safeCard(function () { return todayCard(d); }) + safeCard(function () { return liveMatchCard(d); }) + safeCard(function () { return deadlineCard(d); }) + html + safeCard(function () { return bigMatchCard(d); });
""","""    var nx0 = (d.next || [])[0], matchToday = !!(nx0 && nx0.date && d.gameDate && daysBetween(d.gameDate, nx0.date) === 0 && !d.liveMatch);
    var mdayHtml = safeCard(function () { return matchdayCard(d, matchToday); });
    html = safeCard(function () { return todayCard(d); }) + safeCard(function () { return liveMatchCard(d); }) + safeCard(function () { return deadlineCard(d); }) + html + (matchToday ? mdayHtml : '') + safeCard(function () { return bigMatchCard(d); });
""")
rep("""'<div class="card sides-c"><h3>홈 요새 · 원정 군단</h3>' + safeCard(function () { return sidesHtml(d.sides); }) + '</div>' + '</div><div class="stack">' + safeCard(function () { return scoutCard(d); }) + aiNote + safeCard(function () { return punditGameCard(d); }) + safeCard(function () { return pressNowCard(d); })""",
"""safeCard(function () { return formCard(d); }) + '<div class="card sides-c"><h3>홈 요새 · 원정 군단</h3>' + safeCard(function () { return sidesHtml(d.sides); }) + '</div>' + '</div><div class="stack">' + (matchToday ? '' : mdayHtml) + safeCard(function () { return pressNowCard(d); })""")
rep("""    var all = $('predAll'); if (all) all.onclick = function () { state.userChose = true; showView('predict'); window.scrollTo(0, 0); };
  }

  // "Next target\"""".replace('\\"','"'), """    var all = $('predAll'); if (all) all.onclick = function () { state.userChose = true; showView('predict'); window.scrollTo(0, 0); };
    [].forEach.call(v.querySelectorAll('[data-mdtab]'), function (b) { b.onclick = function () { state.mdTab = b.getAttribute('data-mdtab'); renderNow(state.data); }; });
  }

  // "Next target\"""".replace('\\"','"'))
# 8) how hard each coming fixture looks, from the opponent's place in the table
rep("""        + '<span class="nx-meta"><i class="' + (g.home ? 'h' : 'a') + '">' + (g.home ? '홈' : '원정') + '</i></span></div>';""",
"""        + '<span class="nx-meta">' + (function () { var size = (d.table || []).length, row = (d.table || []).filter(function (r) { return r.team === g.opp; })[0]; if (!row || size < 6 || g.league === false) return ''; var q = (row.pos - 1) / (size - 1) + (g.home ? 0.08 : -0.08); var k = q <= 0.3 ? ['h', '어려움'] : q >= 0.7 ? ['e', '쉬움'] : ['m', '보통']; return '<i class="nx-df ' + k[0] + '" title="' + esc(g.opp + ' ' + row.pos + '위 · ' + (g.home ? '홈' : '원정')) + '">' + k[1] + '</i>'; })() + '<i class="' + (g.home ? 'h' : 'a') + '">' + (g.home ? '홈' : '원정') + '</i></span></div>';""")
open(f,'w',encoding='utf-8').write(s)
