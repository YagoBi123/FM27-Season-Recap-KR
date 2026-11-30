p='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(p,encoding='utf-8').read()
def rep(x,y,n=1):
    global s
    assert s.count(x)==n,(s.count(x),x[:90]); s=s.replace(x,y)
a=s.index("  function chartSvg(c, small) {"); b=s.index("\n  }\n",a)+5
new=r'''  // Season flow. With league positions known: the position line (dots coloured by result) over a faint points area,
  // the current place labelled. Without them (rounds played before Yagobi was open): the points line itself, with
  // the result dots and a points axis. A line of key numbers sits under either.
  function chartSvg(c, small) {
    if (!c || !c.rounds || c.rounds.length < 2) return '<p class="empty">리그 2경기를 치르면 그래프가 나와요.</p>';
    var rs = c.rounds, W = small ? 440 : 760, H = small ? 200 : 240, L = small ? 30 : 36, R = small ? 34 : 40, T = 14, B = 24, n = Math.max(c.length || 0, rs.length), teams = Math.max(2, c.teams || 20);
    var last = rs[rs.length - 1], maxPts = Math.max(3, last.points || 0), withPos = rs.filter(function (r) { return r.pos != null; }), posMode = withPos.length >= 2;
    var col = function (r) { return { W: 'var(--win)', D: 'var(--draw)', L: 'var(--loss)' }[r.res] || 'var(--draw)'; };
    function x(r) { return L + (r - 0.5) * ((W - L - R) / n); }
    function yPos(p) { return T + (p - 1) / (teams - 1) * (H - T - B); }
    function yPts(p) { return H - B - p / (posMode ? Math.max(maxPts, n * 3 * 0.75) : maxPts * 1.08) * (H - T - B); }
    var grid = '', axis = '', i, step = small ? (n <= 12 ? 2 : 5) : n <= 12 ? 1 : n <= 24 ? 2 : 5;
    for (i = 1; i <= n; i++) if (i === 1 || i === n || i % step === 0) axis += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + i + '</text>';
    var area = 'M' + x(rs[0].round) + ' ' + (H - B), ptsLine = '';
    rs.forEach(function (r, k) { area += ' L' + x(r.round) + ' ' + yPts(r.points); ptsLine += (k ? ' L' : 'M') + x(r.round) + ' ' + yPts(r.points); });
    area += ' L' + x(last.round) + ' ' + (H - B) + ' Z';
    var body = '', foot = [];
    if (posMode) {
      [1, Math.round(teams / 4), Math.round(teams / 2), Math.round(teams * 3 / 4), teams].filter(function (v, k, a) { return a.indexOf(v) === k; }).forEach(function (p) {
        grid += '<line class="grid-line" x1="' + L + '" x2="' + (W - R) + '" y1="' + yPos(p) + '" y2="' + yPos(p) + '"/><text x="' + (L - 6) + '" y="' + (yPos(p) + 4) + '" text-anchor="end">' + p + '위</text>';
      });
      var line = '', dots = '', open = false;
      rs.forEach(function (r) {
        if (r.pos == null) { open = false; return; }
        line += (open ? ' L' : ' M') + x(r.round) + ' ' + yPos(r.pos); open = true;
        dots += '<circle cx="' + x(r.round) + '" cy="' + yPos(r.pos) + '" r="' + (small ? 3.2 : 3.8) + '" fill="' + col(r) + '"><title>' + r.round + 'R · ' + r.pos + '위 · 승점 ' + r.points + '</title></circle>';
      });
      var lp = withPos[withPos.length - 1];
      body = '<path class="pts" d="' + area + '"/><path class="pos" d="' + line.trim() + '"/>' + dots
        + '<circle cx="' + x(lp.round) + '" cy="' + yPos(lp.pos) + '" r="7" fill="none" stroke="var(--acc)" stroke-width="2"/><text class="now" x="' + Math.min(W - 26, x(lp.round) + 11) + '" y="' + (yPos(lp.pos) + 4) + '">' + lp.pos + '위</text>';
      var ps = withPos.map(function (r) { return r.pos; });
      foot = [['현재', lp.pos + '위'], ['최고', Math.min.apply(null, ps) + '위'], ['최저', Math.max.apply(null, ps) + '위'], ['승점', (last.points || 0) + '점']];
    } else {
      var ticks = [0, Math.round(maxPts / 2), maxPts].filter(function (v, k, a) { return a.indexOf(v) === k; });
      ticks.forEach(function (p) { grid += '<line class="grid-line" x1="' + L + '" x2="' + (W - R) + '" y1="' + yPts(p) + '" y2="' + yPts(p) + '"/><text x="' + (L - 6) + '" y="' + (yPts(p) + 4) + '" text-anchor="end">' + p + '점</text>'; });
      var pd = rs.map(function (r) { return r.res ? '<circle cx="' + x(r.round) + '" cy="' + yPts(r.points) + '" r="' + (small ? 2.6 : 3.2) + '" fill="' + col(r) + '"><title>' + r.round + 'R · 승점 ' + r.points + '</title></circle>' : ''; }).join('');
      body = '<path class="pts" d="' + area + '"/><path class="pos" d="' + ptsLine + '"/>' + pd
        + '<circle cx="' + x(last.round) + '" cy="' + yPts(last.points) + '" r="6" fill="none" stroke="var(--acc)" stroke-width="2"/><text class="now" x="' + Math.min(W - 26, x(last.round) + 10) + '" y="' + (yPts(last.points) + 4) + '">' + last.points + '</text>';
      var w = rs.filter(function (r) { return r.res === 'W'; }).length, dr = rs.filter(function (r) { return r.res === 'D'; }).length, lo = rs.filter(function (r) { return r.res === 'L'; }).length;
      foot = [['승점', (last.points || 0) + '점'], ['경기당', num((last.points || 0) / Math.max(1, last.round || rs.length), 2) + '점']].concat(w + dr + lo ? [['승 · 무 · 패', w + ' · ' + dr + ' · ' + lo]] : []);
    }
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="시즌 흐름">' + grid + body + axis + '</svg>'
      + '<div class="chart-foot"><span class="cf-key">' + (posMode ? '선 <b>리그 순위</b> · 면 누적 승점' : '선 <b>누적 승점</b>') + ' · <i class="W"></i>승 <i class="D"></i>무 <i class="L"></i>패</span>' + foot.map(function (f) { return '<span><em>' + f[0] + '</em><b>' + f[1] + '</b></span>'; }).join('') + '</div>'
      + (posMode ? '' : '<p class="chart-note">라운드별 순위는 Yagobi를 켜 둔 뒤의 라운드부터 쌓여요.</p>');
  }
'''
s=s[:a]+new+s[b:]
s=s.replace("<h3>시즌 흐름<small>선: 순위 · 면: 누적 승점</small></h3>","<h3>시즌 흐름<small>라운드별 리그 순위와 승점</small></h3>")
rep("    var g = (d.next || [])[0]; if (!g || !g.opp) return '';\n    var odds = null;","""    var g = (d.next || [])[0];
    if (!g || !g.opp) { var st0 = d.status || {}, fin = !!d.seasonComplete;
      return '<div class="kpi kpi-pv none"' + (fin ? ' data-kpvreview="1" title="눌러서 시즌 결산 보기"' : '') + '><span>다음 경기</span><div class="kpv-none"><b>' + (fin ? '🏁 시즌이 끝났어요' : '잡힌 경기가 없어요') + '</b><em>' + (st0.position ? (fin ? '최종 ' : '현재 ') + st0.position + '위 · 승점 ' + (st0.points != null ? st0.points : '–') + ' · ' + (st0.won || 0) + '승 ' + (st0.drawn || 0) + '무 ' + (st0.lost || 0) + '패' : '일정이 나오면 여기에 프리뷰가 보여요') + '</em>' + (fin ? '<u>📖 시즌 결산 보기 →</u>' : '') + '</div></div>'; }
    var odds = null;""")
rep("    if (t.closest('[data-pvopen]')) {","    if (t.closest('[data-kpvreview]')) { try { rvGo('home'); } catch (er) { } return; }\n    if (t.closest('[data-pvopen]')) {")
rep("""'</i></span></div>';
    }).join('') + '</div></div>';
  }""","""'</i></span></div>';
    }).join('') + (games.length < 4 ? '<div class="nx-end">' + (games.length === 1 ? '🏁 잡힌 일정은 이 경기가 마지막이에요' : '이후 잡힌 일정은 아직 없어요') + ((d.status || {}).remaining != null ? '<small>남은 리그 ' + d.status.remaining + '경기</small>' : '') + '</div>' : '') + '</div></div>';
  }""")
open(p,'w',encoding='utf-8').write(s)
c=open('/tmp/post57.css',encoding='utf-8').read()
c=c.replace(".kpv-row > img, .kpv-row > i { width: 36px;",".kpv-row > img, .kpv-row > i:not(.kpv-vs) { width: 36px;").replace(".kpv-row > i { border-radius: 50%; background: var(--soft); }",".kpv-row > i:not(.kpv-vs) { border-radius: 50%; background: var(--soft); }")
c+='''.kpv-none { display: grid; gap: 3px; } .kpv-none b { font-size: 19px; font-weight: 900; } .kpv-none em { font-style: normal; font-size: 12.5px; color: var(--muted); } .kpv-none u { text-decoration: none; font-size: 12.5px; font-weight: 800; color: var(--acc); } .kpis .kpi-pv.none:not([data-kpvreview]) { cursor: default; }
/* Season flow: clearer line, the current place labelled, key numbers under the chart */
svg.chart .pos { stroke-width: 2.6; stroke-linejoin: round; stroke-linecap: round; } svg.chart .pts { opacity: .55; } svg.chart text.now { font-size: 12px; font-weight: 900; fill: var(--ink); }
.chart-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; margin-top: 8px; font-size: 12px; color: var(--muted); } .chart-foot .cf-key { margin-right: auto; } .chart-foot .cf-key b { color: var(--ink); }
.chart-foot i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin: 0 3px 0 6px; } .chart-foot i.W { background: var(--win); } .chart-foot i.D { background: var(--draw); } .chart-foot i.L { background: var(--loss); }
.chart-foot span em { font-style: normal; margin-right: 5px; } .chart-foot span > b { color: var(--ink); font-size: 13.5px; font-weight: 900; font-variant-numeric: tabular-nums; } .chart-note { margin: 6px 0 0; font-size: 11.5px; color: var(--muted); }
.now-side svg.chart { max-height: 270px; }
.nx-end { align-self: stretch; display: grid; gap: 3px; align-content: center; justify-items: center; text-align: center; padding: 12px; border-radius: 10px; border: 1px dashed var(--hair); font-size: 12.5px; color: var(--muted); min-height: 50px; } .nx-end small { font-size: 11.5px; }
.now-side .bf-next .bf-col:has(.nx-end) { grid-template-rows: auto; grid-auto-rows: minmax(50px, auto); } .now-side .bf-next .bf-col:has(.nx-end) .nx-end { grid-row: span 2; }
'''
open('/tmp/post57.css','w',encoding='utf-8').write(c)
