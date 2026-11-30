f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read(); n0=len(s)
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
rep("""    var html = '<div class="kpis">' + kpi('스쿼드 건강도',""","""    var ageCard = function () { return '<div class="card"><h3>📍 나이 분포도<small>누가 지금 뛰고, 누가 곧 떠날 나이인지</small></h3>' + dkAgeSvg(d) + '</div>'; };
    var html = '<div class="kpis k5">' + kpi('스쿼드 건강도',""")
rep("""      html += '<div class="cols"><div class="card"><h3>🩺 포지션별 진단<small>""","""      html += '<div class="cols"><div class="stack"><div class="card"><h3>🩺 포지션별 진단<small>""")
rep("""비슷한 능력치로 찾아보세요.</p></div>'
        + '<div class="stack"><div class="card"><h3>📍 나이 분포도<small>누가 지금 뛰고, 누가 곧 떠날 나이인지</small></h3>' + dkAgeSvg(d) + '</div>' + safeCard(function () { return dkCalendar(d); }) + '</div></div>';""","""비슷한 능력치로 찾아보세요.</p></div>' + safeCard(function () { return dkCalendar(d); }) + '</div>'
        + '<div class="stack">' + safeCard(ageCard) + '</div></div>';""")
rep("""        + '<div class="card"><h3>👴 세대교체<small>31세 이상 주전과 후계자</small></h3>' + (ag.length ? ag.map(row).join('') : '<p class="empty">31세 이상 주전이 없어요. 아직 걱정할 때가 아니에요.</p>') + '</div></div>';""","""        + '<div class="stack"><div class="card"><h3>👴 세대교체<small>31세 이상 주전과 후계자</small></h3>' + (ag.length ? ag.map(row).join('') : '<p class="empty">31세 이상 주전이 없어요. 아직 걱정할 때가 아니에요.</p>') + '</div>' + safeCard(function () { return dkCalendar(d); }) + safeCard(ageCard) + '</div></div>';""")
rep("""(top2.length ? top2.map(function (p, i) { return r2(p, 'good', (i + 1) + '위'); }).join('') : '<p class="empty">경기를 더 치르면 나와요.</p>') + '</div></div>';""","""(top2.length ? top2.map(function (p, i) { return r2(p, 'good', (i + 1) + '위'); }).join('') : '<p class="empty">경기를 더 치르면 나와요.</p>') + '</div></div>'
          + '<div class="cols" style="margin-top:14px"><div class="stack">' + safeCard(function () { return dkCalendar(d); }) + '</div><div class="stack">' + safeCard(ageCard) + '</div></div>';""")
rep("""(best.length ? best.map(function (r, i) { return vrow(r, i, 'good', i === 0 ? '가성비 1위' : (i + 1) + '위'); }).join('') : '<p class="empty">주급 정보를 읽으면 나와요.</p>') + '</div></div>';""","""(best.length ? best.map(function (r, i) { return vrow(r, i, 'good', i === 0 ? '가성비 1위' : (i + 1) + '위'); }).join('') : '<p class="empty">주급 정보를 읽으면 나와요.</p>') + '</div></div>'
        + '<div class="cols" style="margin-top:14px"><div class="stack">' + safeCard(function () { return dkCalendar(d); }) + '</div><div class="stack">' + safeCard(ageCard) + '</div></div>';""")
rep("""</span><em><u class="w">' + rc.won + '승</u>""","""</span><em class="ts-l"><u class="w">' + rc.won + '승</u>""")
rep("""(rc.gf != null && rc.ga != null ? '<em>득점 '""","""(rc.gf != null && rc.ga != null ? '<em class="ts-l">득점 '""")
open(f,'w',encoding='utf-8').write(s); print(n0,len(s))
