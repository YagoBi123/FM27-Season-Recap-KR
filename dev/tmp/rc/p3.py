p='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(p,encoding='utf-8').read()
def rep(x,y,n=1):
    global s
    assert s.count(x)==n,(s.count(x),x[:80]); s=s.replace(x,y)
# cover: name the chart
rep("<div class=\"rc-h\">리그 순위 변화 · 점 색: 승 무 패</div>","<div class=\"rc-h\">시즌 흐름 · 라운드별 리그 순위 · 점 색: 초록 승 · 회색 무 · 빨강 패</div>")
# transfers: signing grades
rep("    var inRow = function (x) { var p = byN[cleanName(x.player)]; return '<div class=\"rc-li\"><b>' + esc(cleanName(x.player)) + '</b><strong>' + esc(feeOf(x)) + '</strong>",
"""    var sgBy = {}, sgRows = []; try { sgRows = gradeSignings(d); sgRows.forEach(function (x) { sgBy[cleanName(x.t.player)] = x; }); } catch (e) { sgRows = []; }
    var sgJ = sgRows.filter(function (x) { return x.key !== 'wait' && x.key !== 'gone'; }), sgAvg = sgJ.length ? sgJ.reduce(function (t, x) { return t + x.score; }, 0) / sgJ.length : null;
    var gm = sgAvg == null ? ['–', '아직 평가 전'] : sgAvg >= 4 ? ['S', '이적시장의 신'] : sgAvg >= 3 ? ['A', '협상의 달인'] : sgAvg >= 2 ? ['B', '무난한 단장'] : sgAvg >= 1 ? ['C', '반반 단장'] : sgAvg >= 0 ? ['D', '영수증 확인 필요'] : ['F', '이적시장 흑역사'];
    var sgChip = function (x) { var g = sgBy[cleanName(x.player)], gi = g && gradeInfo[g.key]; return gi ? '<u class="rc-sg ' + (g.score >= 4 ? 'a' : g.score >= 3 ? 'b' : g.score >= 2 ? 'c' : g.score >= 0 ? 'd' : 'e') + '">' + gi[0] + ' ' + esc(gi[1]) + '</u>' : g && g.key === 'wait' ? '<u class="rc-sg w">평가 대기</u>' : ''; };
    var inRow = function (x) { var p = byN[cleanName(x.player)]; return '<div class="rc-li"><b>' + esc(cleanName(x.player)) + sgChip(x) + '</b><strong>' + esc(feeOf(x)) + '</strong>""")
rep("rcTile('최고의 영입', bestIn ? esc(lastName(bestIn.name)) : '–', bestIn ? '평점 ' + num(bestIn.rating, 2) + ' · ' + (bestIn.apps || 0) + '경기' : '5경기 이상 뛴 영입 기준')",
    "rcTile('영입 성적표 · 단장 평가', gm[0] + '<u>' + esc(gm[1]) + '</u>', bestIn ? '최고의 영입 ' + lastName(bestIn.name) + ' · 평점 ' + num(bestIn.rating, 2) : '4경기 이상 뛴 영입부터 평가')")
rep("<div class=\"rc-h\">들어온 선수</div>","<div class=\"rc-h\">들어온 선수 · 영입 성적표</div>")
rep(".rc-li b{font-size:20px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",".rc-li b{font-size:20px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-sg{display:inline-block;margin-left:10px;padding:1px 10px;border-radius:999px;font-size:14px;font-weight:900;text-decoration:none;color:#fff;vertical-align:2px}.rc-sg.a{background:#15803d}.rc-sg.b{background:#0f766e}.rc-sg.c{background:#a16207}.rc-sg.d{background:#b45309}.rc-sg.e{background:#b91c1c}.rc-sg.w{background:none;border:1px solid var(--line);color:var(--mut)}")
# page 5: season weather instead of plain squares
a=s.index("    var moHtml = order.slice(-11).map("); b=s.index("\n",a)
s=s[:a]+"""    var wx = function (w, dr, l) { var n = w + dr + l, pp = n ? (w * 3 + dr) / n : 0; return n >= 2 && w === n ? ['🌈', '전승'] : n >= 2 && l === n ? ['🌪️', '전패'] : n >= 2 && w === 0 ? ['🌫️', '무승'] : n >= 3 && l === 0 ? [pp >= 2 ? '☀️' : '🌤️', '무패'] : pp >= 2.2 ? ['☀️', '맑음'] : pp >= 1.7 ? ['🌤️', '대체로 맑음'] : pp >= 1.3 ? ['⛅', '구름 조금'] : pp >= 1 ? ['☁️', '흐림'] : pp >= 0.6 ? ['🌧️', '비'] : ['⛈️', '폭풍우']; };
    var moHtml = order.slice(-10).map(function (k) { var gs = mo[k], w = gs.filter(function (g) { return g.res === 'W'; }).length, l = gs.filter(function (g) { return g.res === 'L'; }).length, kd = wx(w, gs.length - w - l, l); return '<span class="rc-wx"><i>' + kd[0] + '</i><b>' + (+k.slice(5)) + '월</b><em>' + w + '-' + (gs.length - w - l) + '-' + l + '</em><small>' + kd[1] + '</small></span>'; }).join('');"""+s[b:]
rep("<div class=\"rc-h\">달마다 치른 경기 · 초록 승 · 회색 무 · 빨강 패</div>","<div class=\"rc-h\">시즌 날씨 · 달마다 승-무-패</div>")
rep(".rc-mos{display:flex;flex-wrap:wrap;gap:8px 18px}",".rc-mos{display:flex;gap:8px}.rc-wx{flex:1;min-width:0;max-width:110px;text-align:center;padding:8px 2px;border-radius:12px;background:var(--panel);border:1px solid var(--line)}.rc-wx i{display:block;font-style:normal;font-size:30px;line-height:1.15}.rc-wx b{display:block;font-size:15px;font-weight:900}.rc-wx em{display:block;font-style:normal;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums}.rc-wx small{display:block;font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden}")
# column page, before the trophies
a=s.index("    // 6 — the season's trophies and awards")
col = r'''    // 6 — the season column and its report card (the same column the season review prints)
    try {
      var flopP = rated.length > 3 ? rated[rated.length - 1] : null, cx = document.createElement('div');
      cx.innerHTML = seasonColumnHtml(d, !done, { mvp: mvp, scorer: topG, maker: topA, young: young, flop: flopP, iron: iron, sign: sgJ.slice().sort(function (a, b) { return b.score - a.score; }) });
      var tx = function (q) { var e = cx.querySelector(q); return e ? e.textContent.trim() : ''; }, budget = port ? 1150 : 760, used = 0, ps = [];
      [].forEach.call(cx.querySelectorAll('.col-art > p'), function (e) { var t = e.textContent.trim(); if (!t || used + t.length > budget) { used = budget + 1; return; } used += t.length; ps.push(t); });
      var grades = [].map.call(cx.querySelectorAll('.col-grades > div'), function (e) { var q = function (t) { var x = e.querySelector(t); return x ? x.textContent.trim() : ''; }; return [q('span'), q('b'), q('small')]; });
      var gcls = function (g) { return /^(S|A)/.test(g) ? 'a' : /^B/.test(g) ? 'b' : /^C/.test(g) ? 'c' : /^D/.test(g) ? 'd' : /^F/.test(g) ? 'e' : 'w'; };
      if (tx('.col-title') && ps.length) {
        var total = grades[0] || ['종합', '–', ''], cn = tx('.col-counter p');
        P.push(['시즌 칼럼 · 성적표', '<div class="rc-body rc-col"><div class="rc-card rc-cola"><span class="rc-kick">' + esc(tx('.col-kick').split(' · ')[0] || '시즌 칼럼') + '</span><h2>' + esc(tx('.col-title')) + '</h2><small class="rc-by">' + esc(tx('.col-by') || tx('.col-who')) + '</small>'
          + ps.map(function (t, i) { return '<p>' + esc(t) + '</p>' + (i === 0 && tx('.col-pull') ? '<blockquote>' + esc(tx('.col-pull')) + '</blockquote>' : ''); }).join('') + '</div>'
          + '<div class="rc-side"><div class="rc-card rc-gr"><div class="rc-h">시즌 성적표</div><div class="rc-grt"><b class="rc-sg ' + gcls(total[1]) + '">' + esc(total[1]) + '</b><div><strong>종합 평가</strong><span>' + esc(total[2]) + '</span></div></div>'
          + grades.slice(1).map(function (g) { return '<div class="rc-grr"><span>' + esc(g[0]) + '</span><b class="rc-sg ' + gcls(g[1]) + '">' + esc(g[1]) + '</b><small>' + esc(g[2]) + '</small></div>'; }).join('') + '</div>'
          + (cn ? '<div class="rc-card"><div class="rc-h">' + esc(tx('.col-counter b') || '반대편 시선') + '</div><p class="rc-cn">' + esc(cn.length > 150 ? cn.slice(0, 148) + '…' : cn) + '</p></div>' : '') + '</div></div>', 'column']);
      }
    } catch (e) { }
'''
s=s[:a]+col+s[a:].replace("    // 6 — the season's trophies and awards","    // 7 — the season's trophies and awards",1)
rep("    // trophies\n","    // column\n    '.rc-col{grid-template-columns:1.55fr 1fr}.port .rc-col{grid-template-columns:1fr;grid-template-rows:1fr auto}.rc-cola{padding:26px 30px}.rc-cola h2{margin:14px 0 6px;font-size:36px;line-height:1.22;font-weight:900}.rc-by{display:block;font-size:15px;font-weight:700;color:var(--mut);margin-bottom:12px}.rc-cola p{font-size:19.5px;line-height:1.62;margin:0 0 12px;word-break:keep-all}.rc-cola blockquote{margin:4px 0 14px;padding:6px 0 6px 18px;border-left:5px solid var(--c);font-size:23px;font-weight:900;line-height:1.4;color:var(--ct);word-break:keep-all}',\n    '.rc-grt{display:flex;align-items:center;gap:16px;margin-bottom:10px}.rc-grt > b{margin:0;min-width:84px;text-align:center;font-size:44px;line-height:1.3;border-radius:16px;padding:2px 12px}.rc-grt strong{display:block;font-size:22px;font-weight:900}.rc-grt span{display:block;font-size:15px;color:var(--mut)}.rc-grr{display:grid;grid-template-columns:96px 58px minmax(0,1fr);gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}.rc-grr span{font-size:17px;font-weight:800}.rc-grr b{margin:0;text-align:center;font-size:17px;padding:1px 0}.rc-grr small{font-size:14.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-cn{font-size:17px;line-height:1.55;word-break:keep-all}.port .rc-col .rc-side{grid-template-columns:1.2fr 1fr}',\n    // trophies\n")
# page ids + chooser
for t,i in (("P.push(['표지', cover]);","cover"),("P.push(['베스트 XI · 올해의 선수', xi]);","xi"),("P.push(['선수단 기록', tb]);","squad"),("P.push(['영입 · 방출', tf]);","transfer"),("P.push(['순위표 · 대회', rs]);","table"),("P.push(['트로피 · 수상', tp]);","trophy")):
    rep(t,t.replace("]);",", '"+i+"']);"))
rep("function rcBuild(d, o) { var P = o.kind === 'project' ? rcProjectPages(d, o) : rcSeasonPages(d, o); return","function rcBuild(d, o) { var P = o.kind === 'project' ? rcProjectPages(d, o) : rcSeasonPages(d, o).filter(function (p) { return !(o.off || {})[p[2]]; }); return")
rep("var o = { kind: 'season', shape: 'land', theme: 'club', seasons: null, at: 0 }; try { var sv = JSON.parse(localStorage.getItem('yagobi.recap') || '{}');","var o = { kind: 'season', shape: 'land', theme: 'club', seasons: null, at: 0, off: {} }; try { var sv = JSON.parse(localStorage.getItem('yagobi.recap') || '{}'); if (sv.off && typeof sv.off === 'object') o.off = sv.off;")
rep("var sig = [o.kind, o.shape, o.theme, o.seasons.join(','),","var sig = [o.kind, o.shape, o.theme, Object.keys(o.off).filter(function (k) { return o.off[k]; }).join('+'), o.seasons.join(','),")
rep("+ '<div class=\"rc-opt\"><span>모양</span>'","+ (o.kind === 'season' ? '<div class=\"rc-opt\"><span>넣을 장</span><div class=\"seg rc-pick\">' + [['cover', '표지'], ['xi', '베스트 XI'], ['squad', '선수단'], ['transfer', '영입 · 방출'], ['table', '순위표 · 대회'], ['column', '칼럼 · 성적표'], ['trophy', '트로피']].map(function (x) { return '<button type=\"button\" class=\"' + (o.off[x[0]] ? '' : 'on') + '\" data-rcpage=\"' + x[0] + '\">' + (o.off[x[0]] ? '' : '✓ ') + x[1] + '</button>'; }).join('') + '</div></div>' : '')\n      + '<div class=\"rc-opt\"><span>모양</span>'")
rep("JSON.stringify({ kind: o.kind, shape: o.shape, theme: o.theme })","JSON.stringify({ kind: o.kind, shape: o.shape, theme: o.theme, off: o.off })")
rep("      if ((b = e.target.closest('[data-rcstep]')))","      if ((b = e.target.closest('[data-rcpage]'))) { var pid = b.getAttribute('data-rcpage'); o.off[pid] = !o.off[pid]; o.at = 0; keep(); return renderRecap(dd); }\n      if ((b = e.target.closest('[data-rcstep]')))")
rep("['season', d.seasonComplete ? '이번 시즌 · 6장' : '지금까지 · 중간 리포트 6장']","['season', d.seasonComplete ? '이번 시즌 · 최대 7장' : '지금까지 · 중간 리포트']")
rep("(o.kind === 'project' ? '합산할 시즌을 두 개 이상 골라 주세요.' : '기록이 조금 더 쌓이면 리캡이 만들어져요.')","(o.kind === 'project' ? '합산할 시즌을 두 개 이상 골라 주세요.' : '넣을 장을 하나 이상 골라 주세요. 기록이 조금 더 쌓여야 나오는 장도 있어요.')")
s=s.replace("6장: 표지 · 베스트 XI와 올해의 선수 · 선수단 기록 · 영입과 방출 · 순위표와 대회 · 트로피와 수상","최대 7장: 표지(시즌 흐름) · 베스트 XI와 올해의 선수 · 선수단 기록 · 영입과 방출(영입 성적표) · 순위표와 대회(시즌 날씨) · 시즌 칼럼과 성적표 · 트로피와 수상").replace("시즌 리캡 · 한 시즌을 6장 이미지로","시즌 리캡 · 한 시즌을 이미지 7장으로").replace('"🖼️ 시즌 리캡: 6장 이미지"','"🖼️ 시즌 리캡: 이미지 7장"').replace('"모양(가로 16:9 · 세로 4:5)과 색','"넣을 장을 고를 수 있어요 (마지막 장은 그 시즌에 든 트로피)", "모양(가로 16:9 · 세로 4:5)과 색')
open(p,'w',encoding='utf-8').write(s)
