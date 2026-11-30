f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read(); n0=len(s)
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
# season best XI in place of the month's
rep("""mGames = perfAll(d).games.filter(function (g) { return !g.multi && g.date && g.date.slice(0, 7) === mon; }), mAgg = {}, sqN = {};""","""mGames = perfAll(d).games.filter(function (g) { return !g.multi && g.date; }), mAgg = {}, sqN = {};""")
rep("""    var need = mGames.length >= 4 ? 2 : 1, mPool""","""    var need = mGames.length >= 12 ? 4 : mGames.length >= 6 ? 3 : mGames.length >= 4 ? 2 : 1, mPool""")
i=s.index("    var monthCard = '<div class=\"srv-c tw-monthc\">"); j=s.index("\n    var aw = function (ic, t, p, val, cls)",i)
new="""    var mTopG = mPool.slice().sort(function (x, y) { return y.g - x.g; })[0], mTopA = mPool.slice().sort(function (x, y) { return y.a - x.a; })[0];
    var monthCard = '<div class="srv-c tw-monthc"><h3 class="srv-h">🏆 시즌 베스트 XI<small>' + esc(d.season || '') + ' · ' + mGames.length + '경기' + (need > 1 ? ' · ' + need + '경기 이상 뛴 선수' : '') + (mIn.length ? ' · 평균 ' + num(mIn.reduce(function (t0, x) { return t0 + x.p.r; }, 0) / mIn.length, 2) : '') + '</small></h3>'
      + '<div class="tw-mbar">' + (mStar ? '🌟 시즌 최고 <b>' + esc(lastName(mStar.n)) + '</b> · 평균 ' + num(mStar.r, 2) : '시즌 기록') + '</div>'
      + (mIn.length >= 8 ? mkPitch(mXi.xi, mStar, '') + '<div class="tw-res">' + (mStar ? '<span class="twk-g W">🌟 ' + esc(lastName(mStar.n)) + ' <b>' + num(mStar.r, 2) + '</b></span>' : '') + (mTopG && mTopG.g ? '<span class="twk-g">⚽ ' + esc(lastName(mTopG.n)) + ' <b>' + mTopG.g + '골</b></span>' : '') + (mTopA && mTopA.a ? '<span class="twk-g">🅰️ ' + esc(lastName(mTopA.n)) + ' <b>' + mTopA.a + '도움</b></span>' : '') + '</div><p class="srv-note">Yagobi가 본 경기의 평점 평균으로 뽑아요 · 경기가 쌓일수록 정확해져요</p>' : '<p class="empty">경기 기록이 조금 더 쌓이면 나와요.</p>') + '</div>';"""
s=s[:i]+new+s[j:]
# calmer heatmap with goals and assists
i=s.index("      var heat = hg.length >= 2 && hrows.length ? '<div class=\"tw-heat\""); j=s.index("\n      var doneW = W.filter(",i)
new="""      var hmCls = function (r) { return r >= 8.5 ? 'e' : r >= 7.5 ? 'g' : r >= 7.0 ? 'ok' : r >= 6.5 ? 'm' : 'b'; };
      var heat = hg.length >= 2 && hrows.length ? '<div class="hm" style="grid-template-columns:minmax(150px,1.5fr) repeat(' + hg.length + ',minmax(50px,1fr)) 40px 40px 56px"><span class="hm-h"></span>' + hg.map(function (g) { var lg = g.logo != null ? g.logo : logoByTeam(d, g.opp), cs = compShort(g.comp); return '<span class="hm-h r' + g.res + '" title="' + esc(md(g.date) + ' ' + (g.home ? '홈 ' : '원정 ') + g.opp + ' ' + g.gf + '-' + g.ga + (g.comp ? ' · ' + g.comp : '')) + '">' + (lg != null ? '<img src="/img/club/' + lg + '" alt="" onerror="this.remove()">' : '<i class="hm-nl"></i>') + '<b>' + g.gf + '-' + g.ga + '</b><small>' + esc(md(g.date)) + (cs !== '리그' ? ' · ' + cs : '') + '</small></span>'; }).join('') + '<span class="hm-h t">골</span><span class="hm-h t">도움</span><span class="hm-h t">평균</span>'
        + hrows.map(function (q) { var avg = q.rs / q.c, tg = 0, ta = 0, sp0 = sqN[q.n] || {}; Object.keys(q.cells).forEach(function (k) { tg += q.cells[k].g || 0; ta += q.cells[k].a || 0; });
          return '<b class="hm-n" data-pid="' + esc(sp0.name || q.n) + '" title="' + esc(q.n + (hpos(q) ? ' · 뛴 자리: ' + hpos(q) : '')) + '">' + faceHtml(q.id, q.n, 'face xs') + '<span>' + esc(lastName(q.n)) + '</span>' + (hpos(q) ? '<small>' + esc(hpos(q)) + '</small>' : '') + '</b>'
            + hg.map(function (g, gi) { var x = q.cells[gi]; return x ? '<i class="hm-c ' + hmCls(x.r) + '" title="' + esc(q.n + ' · ' + g.opp + ' · ' + num(x.r, 2) + (x.g ? ' · ' + x.g + '골' : '') + (x.a ? ' · ' + x.a + '도움' : '')) + '"><b>' + num(x.r, 1) + '</b>' + (x.g || x.a ? '<u>' + (x.g ? '⚽' + (x.g > 1 ? x.g : '') : '') + (x.a ? ' 🅰' + (x.a > 1 ? x.a : '') : '') + '</u>' : '') + '</i>' : '<i class="hm-c no"></i>'; }).join('')
            + '<em class="hm-t' + (tg ? ' on' : '') + '">' + (tg || '–') + '</em><em class="hm-t' + (ta ? ' on' : '') + '">' + (ta || '–') + '</em><em class="hm-a ' + hmCls(avg) + '">' + num(avg, 2) + '</em>'; }).join('') + '</div><p class="rt-key hm-key"><i class="hm-c e"></i>8.5+ <i class="hm-c g"></i>7.5+ <i class="hm-c ok"></i>7.0+ <i class="hm-c m"></i>6.5+ <i class="hm-c b"></i>6.5 미만 · ⚽ 골 · 🅰 도움 · 빈칸은 결장 · 최근 ' + hg.length + '경기, 왼쪽이 오래된 경기</p>'
        : '<p class="empty">경기가 두 번 이상 쌓이면 선수별 평점이 색으로 나와요.</p>';"""
s=s[:i]+new+s[j:]
open(f,'w',encoding='utf-8').write(s); print(n0,len(s))
