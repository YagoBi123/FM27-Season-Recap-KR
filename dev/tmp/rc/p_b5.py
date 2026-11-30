f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read(); n0=len(s)
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
# (4) season goal: the competition's picture, last five results, where this pace ends
rep("""</small><div class="tg-top"><b>' + s.position + '<i>위</i></b><span>' + (me.zone ? esc(zoneLabel(me.zone)) + ' 권' : '중위권') + (mood ? ' · ' + esc(mood) : '') + '</span></div><div class="tg-bar">' + cells + '</div><p>' + bits.join(' · ') + '</p>' + odds + '</div>';""","""</small><div class="tg-body">' + compPic(d.division || '', 'tg-pic') + '<div class="tg-main"><div class="tg-top"><b>' + s.position + '<i>위</i></b><span>' + (me.zone ? esc(zoneLabel(me.zone)) + ' 권' : '중위권') + (mood ? ' · ' + esc(mood) : '') + '</span>' + (function () { var f5 = String(me.form || s.form || '').slice(-5); return f5 ? '<span class="tg-form">' + f5.split('').map(function (c) { return '<b class="' + c + '">' + ({ W: '승', D: '무', L: '패' }[c] || '') + '</b>'; }).join('') + '</span>' : ''; })() + '</div><div class="tg-bar">' + cells + '</div><p>' + bits.join(' · ') + '</p></div></div>' + odds + '</div>';""")
# (5) what is coming, under the to-do chips
rep("""    return '<div class="card today slim' + (wxHtml ? ' haswx' : '')""","""    var soonHtml = '';
    try {
      var up = [], gd = d.gameDate, dn = function (iso) { return gd && iso ? daysBetween(gd, iso) : null; };
      var nx0 = (d.next || []).filter(function (g) { return g && g.opp && g.date; });
      if (nx0[0]) up.push([dn(nx0[0].date), '⚽', nx0[0].opp + (nx0[0].home ? ' (홈)' : ' (원정)'), 'now']);
      var cup = nx0.filter(function (g, i) { return i > 0 && g.league === false; })[0]; if (cup) up.push([dn(cup.date), '🏆', (cup.comp || '컵') + ' ' + cup.opp, 'now']);
      var big = nx0.filter(function (g, i) { if (i === 0 || g.league === false) return false; var r = (d.table || []).filter(function (x) { return x.team === g.opp; })[0]; return r && r.pos <= 3; })[0]; if (big) up.push([dn(big.date), '🔥', big.opp + ' 빅매치', 'now']);
      var pr = (d.promises || []).filter(function (p) { return p.ongoing && p.daysLeft != null && p.daysLeft >= 0; }).sort(function (a, b) { return a.daysLeft - b.daysLeft; })[0]; if (pr) up.push([pr.daysLeft, '🤝', '약속 기한', 'squad']);
      var mxMin = Math.max.apply(null, (d.squad || []).map(function (p) { return p.minutes || 0; }).concat([1]));
      var ct = (d.squad || []).filter(function (p) { return p.contract && (p.minutes || 0) / mxMin >= 0.3; }).map(function (p) { return [dn(p.contract), p]; }).filter(function (x) { return x[0] != null && x[0] >= 0 && x[0] <= 400; }).sort(function (a, b) { return a[0] - b[0]; })[0]; if (ct) up.push([ct[0], '📝', lastName(cleanName(ct[1].name)) + ' 계약 만료', 'squad']);
      var idy = (d.youth || {}).intakeDays; if (idy != null && idy >= 0) up.push([idy, '🌱', '유스 입단', 'youth']);
      up = up.filter(function (x) { return x[0] != null && x[0] >= 0; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 5);
      if (up.length) soonHtml = '<small class="tn-h">다가오는 일</small><div class="tn-r">' + up.map(function (x) { return '<span class="tn-c" data-go="' + x[3] + '"><b>' + (x[0] === 0 ? '오늘' : 'D-' + x[0]) + '</b>' + x[1] + ' ' + esc(x[2]) + '</span>'; }).join('') + '</div>';
    } catch (e) { soonHtml = ''; }
    return '<div class="card today slim' + (wxHtml ? ' haswx' : '')""")
rep("""'<span class="td-none">밀린 일이 없어요 👍</span>') + '</div></div>' + sdHtml + wxHtml + '</div>';""","""'<span class="td-none">밀린 일이 없어요 👍</span>') + '</div>' + soonHtml + '</div>' + sdHtml + wxHtml + '</div>';""")
# (6) home and away: results bar and goals; weather: points per game as a small bar
rep("""'</b><span class="ladder">' + lad + '</span><em>' + esc(det.slice(0, 2).join(' · ').replace(/^리그 /, '')) + '</em></span>'; }).join('')""","""'</b><span class="ladder">' + lad + '</span>' + (function () { var rc = (d.records || {})[x.kind]; if (!rc || !rc.played) return '<em>' + esc(det.slice(0, 2).join(' · ').replace(/^리그 /, '')) + '</em>'; var pp = (rc.won * 3 + rc.drawn) / rc.played;
        return '<span class="ts-wdl"><i class="w" style="flex:' + rc.won + '"></i><i class="d" style="flex:' + rc.drawn + '"></i><i class="l" style="flex:' + rc.lost + '"></i></span><em><u class="w">' + rc.won + '승</u> <u>' + rc.drawn + '무</u> <u class="l">' + rc.lost + '패</u> · 경기당 ' + num(pp, 2) + '점</em>' + (rc.gf != null && rc.ga != null ? '<em>득점 ' + rc.gf + ' · 실점 ' + rc.ga + (rc.cleanSheets != null ? ' · 무실점 ' + rc.cleanSheets : '') + '</em>' : ''); })() + '</span>'; }).join('')""")
rep("""'"><i>' + kd[0] + '</i><em>' + mo + '</em><b>' + q.w + '-' + q.d + '-' + q.l + '</b></span>'; }).join('')""","""'"><i>' + kd[0] + '</i><em>' + mo + '</em><b>' + q.w + '-' + q.d + '-' + q.l + '</b><u class="wx-pp"><u style="width:' + Math.round((q.w * 3 + q.d) / n / 3 * 100) + '%"></u></u></span>'; }).join('')""")
open(f,'w',encoding='utf-8').write(s); print(n0,len(s))
