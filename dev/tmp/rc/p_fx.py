f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read(); n0=len(s)
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
rep("""      return '<div class="nx-g">'
        + '<span class="nx-when">""","""      var trow = g.league === false ? null : (d.table || []).filter(function (r) { return r.team === g.opp; })[0], ppg = trow && trow.played ? trow.points / trow.played : null;
      return '<div class="nx-g' + (ppg == null ? '' : ppg >= 1.9 ? ' df-h' : ppg >= 1.3 ? ' df-m' : ' df-e') + '">'
        + '<span class="nx-when">""")
rep("""teamLogo(d, g.opp, 'tlogo') + '<b>' + esc(g.opp) + '</b></span>'
        + '<span class="nx-meta">'""","""teamLogo(d, g.opp, 'tlogo') + '<span class="nx-nm"><b>' + esc(g.opp) + '</b>' + (ppg != null ? '<small>' + trow.pos + '위 · 경기당 ' + num(ppg, 2) + '점</small>' : '') + '</span></span>'
        + '<span class="nx-meta">'""")
rep(" + card('다가오는 4경기 난이도', '상대의 경기당 승점으로', fx ? '<div class=\"lab-fx\">' + fx + '</div>' : '')","")
print(s.count('데이터 랩')); s=s.replace('데이터 랩','Data Lab')
open(f,'w',encoding='utf-8').write(s); print(n0,len(s))
for g in ['/home/claude/src_ai/SeasonRecapAI/live/index.html']:
    t=open(g,encoding='utf-8').read(); open(g,'w',encoding='utf-8').write(t.replace('데이터 랩','Data Lab'))
