import re
f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read(); n0=len(s)
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
# (7) predict: needed points sits under the outlook, where the left column ran out
rep("""<div class="stack">' + outlookSide + '</div><div class="stack">' + finalCard + '</div></div>'""","""<div class="stack">' + outlookSide + targetsCard(d, me, cuts) + '</div><div class="stack">' + finalCard + '</div></div>'""")
rep("""'</div><div class="stack">' + targetsCard(d, me, cuts) + safeCard(function () { return oddsChartCard(d); })""","""'</div><div class="stack">' + safeCard(function () { return oddsChartCard(d); })""")
# (1) data cards: ten at a time, five rows each, the rest behind a button
rep("""c.rows.map(function (r, i) {
      return '<div class="lc-row'""","""(big || (state.labMore || {})[c.id] ? c.rows : c.rows.slice(0, 5).concat(c.rows.filter(function (r, k) { return k >= 5 && r.mine; }).slice(0, 1))).map(function (r, i0) {
      var i = c.rows.indexOf(r);
      return '<div class="lc-row'""")
rep("""'</em></div>'; }).join('') + '</div><span class="lc-foot">Yagobi Data Lab</span></div>';""","""'</em></div>'; }).join('') + '</div>' + (!big && c.rows.length > 5 ? '<button type="button" class="lc-more" data-lcmore="' + esc(c.id) + '">' + ((state.labMore || {})[c.id] ? '접기 ▴' : '더보기 ▾ · ' + c.rows.length + '위까지') + '</button>' : '') + '<span class="lc-foot">Yagobi Data Lab</span></div>';""")
rep("show = [0, 1, 2, 3, 4, 5].map(","show = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(")
rep("state.labCard = (state.labCard || 0) + 3 * (+b.getAttribute('data-labnav'));","state.labCard = (state.labCard || 0) + 5 * (+b.getAttribute('data-labnav'));")
rep("""      if ((b = e.target.closest('[data-lcard]')) && !e.target.closest('[data-pid]')) {""","""      if ((b = e.target.closest('[data-lcmore]'))) { state.labMore = state.labMore || {}; var mid = b.getAttribute('data-lcmore'); state.labMore[mid] = !state.labMore[mid]; try { renderLab(state.data); } catch (er) { } return; }
      if ((b = e.target.closest('[data-lcard]')) && !e.target.closest('[data-pid]')) {""")
# (2) briefing: one name per row until opened; the schedule row goes
i=s.index("      rows.push(['📅', '일정', text,"); j=s.index("\n",i); s=s[:i]+"      void text;"+s[j:]
rep("""'</span><div class="bf-v">' + r[2] + '</div></div>'; }).join('') + '</div><button type="button" class="bf-moreb" data-bfmore="1" hidden>'""","""'</span><div class="bf-v">' + r[2] + (function () { var n = (r[2].match(/class="bf-inj|class="bf-prom /g) || []).length, ex = /class="bf-more">\\+(\\d+)/.exec(r[2]); n += ex ? +ex[1] : 0; return n > 1 ? '<span class="bf-more c1">+' + (n - 1) + '</span>' : ''; })() + '</div></div>'; }).join('') + '</div><button type="button" class="bf-moreb" data-bfmore="1" hidden>'""")
rep("over = open || box.scrollHeight > box.clientHeight + 4;","over = open || box.scrollHeight > box.clientHeight + 4 || !!box.querySelector('.bf-more.c1');")
open(f,'w',encoding='utf-8').write(s); print(n0,len(s))
