import re
f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read(); n0=len(s)
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
i=s.index("if (me) add({ id: 'mine',"); j=s.index("\n",i); old=s[i:j]; print(old[:900])
new="""if (me) { var mx = Math.max.apply(null, me.probs); add({ id: 'mine', kick: '시뮬레이션 1만 번', title: '우리 팀의 끝은 어디', sub: '최종 순위별 확률 · 가장 유력한 순위 강조', hot: true, rows: me.probs.map(function (p, i) { return { i: i, p: p }; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 10).sort(function (a, b) { return a.i - b.i; }).map(function (z) { return { n: z.i + 1, name: (z.i + 1) + '위로 마감', val: pct(z.p), hot: z.p === mx }; }) }); }"""
s=s[:i]+new+s[j:]
rep("""'<div class="lc-row' + (r.mine ? ' mine' : '') + (i === 0 ? ' first' : '') + '"'""","""'<div class="lc-row' + (r.mine ? ' mine' : '') + ((c.hot ? r.hot : i === 0) ? ' first' : '') + (r.pic ? '' : ' nopic') + '"'""")
rep("""'><i class="lc-n">' + (i + 1) + '</i>""","""'><i class="lc-n">' + (r.n != null ? r.n : i + 1) + '</i>""")
rep("show = [0, 1, 2].map(","show = [0, 1, 2, 3, 4, 5].map(")
rep("state.labCard = (state.labCard || 0) + (+b.getAttribute('data-labnav'));","state.labCard = (state.labCard || 0) + 3 * (+b.getAttribute('data-labnav'));")
rep("id: '5.11.1', big: true","id: '5.11.2', big: true")
open(f,'w',encoding='utf-8').write(s); print(n0,len(s))
