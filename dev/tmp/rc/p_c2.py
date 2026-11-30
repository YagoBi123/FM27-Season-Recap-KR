f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read(); n0=len(s)
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
rep("""  function labFormTable(d) {""","""  // Power ranking: who is strongest right now — season points per game, the last five, and goal difference per game, each scaled across the league.
  function labPower(d) {
    var rows = (d.table || []).filter(function (r) { return r && r.played >= 3 && r.points != null; }); if (rows.length < 6) return '';
    var L = rows.map(function (r) { var f = String(r.form || '').slice(-5), fp = 0; f.split('').forEach(function (c) { fp += c === 'W' ? 3 : c === 'D' ? 1 : 0; }); return { r: r, a: r.points / r.played, b: f.length >= 3 ? fp / f.length : r.points / r.played, c: ((r.gf || 0) - (r.ga || 0)) / r.played }; });
    var nz = function (k) { var lo = Math.min.apply(null, L.map(function (z) { return z[k]; })), hi = Math.max.apply(null, L.map(function (z) { return z[k]; })); L.forEach(function (z) { z['n' + k] = hi > lo ? (z[k] - lo) / (hi - lo) : 0.5; }); };
    nz('a'); nz('b'); nz('c'); L.forEach(function (z) { z.s = Math.round((z.na * 0.4 + z.nb * 0.35 + z.nc * 0.25) * 100); }); L.sort(function (x, y) { return y.s - x.s || x.r.pos - y.r.pos; });
    var all = !!state.labPowAll, show = all ? L : L.slice(0, 8).concat(L.filter(function (z, i) { return i >= 8 && z.r.mine; }));
    return '<div class="lab-pw">' + show.map(function (z) { var i = L.indexOf(z), mv = z.r.pos - (i + 1);
      return '<div class="pw-row' + (z.r.mine ? ' mine' : '') + '"><i class="pw-n">' + (i + 1) + '</i><span class="db-t">' + (z.r.logo != null ? clubLogo(z.r.logo) : '<i class="logo"></i>') + '<b>' + esc(z.r.team) + '</b></span><span class="pw-bar"><i style="width:' + z.s + '%"></i></span><b class="pw-s">' + z.s + '</b><em class="' + (mv >= 2 ? 'up' : mv <= -2 ? 'dn' : '') + '" title="순위표 ' + z.r.pos + '위">' + (mv > 0 ? '▲' + mv : mv < 0 ? '▼' + (-mv) : '–') + '</em></div>'; }).join('')
      + (L.length > 8 ? '<button type="button" class="bf-moreb" data-labpow="1">' + (all ? '접기 ▴' : '전체 ' + L.length + '팀 보기 ▾') + '</button>' : '')
      + '<p class="lab-key">점수 = 시즌 경기당 승점 40% + 최근 5경기 35% + 경기당 득실 25% · ▲▼는 순위표보다 몇 계단 위·아래인지 (▲면 순위보다 기세가 좋은 팀)</p></div>';
  }
  // The race we are in: the clubs around us, where each stands now and where the simulation ends them.
  function labRace(d) {
    var sim = null; try { sim = getSim(d); } catch (e) { sim = null; } if (!sim || !sim.length) return '';
    var T = (d.table || []).filter(function (r) { return r && r.points != null; }), me = T.filter(function (r) { return r.mine; })[0]; if (!me || T.length < 6) return '';
    var byT = {}; sim.forEach(function (x) { byT[x.team] = x; });
    var near = T.filter(function (r) { return !r.mine && byT[r.team]; }).sort(function (a, b) { return Math.abs(a.points - me.points) - Math.abs(b.points - me.points) || Math.abs(a.pos - me.pos) - Math.abs(b.pos - me.pos); }).slice(0, 4);
    var L = [me].concat(near).filter(function (r) { return byT[r.team]; }).sort(function (a, b) { return a.pos - b.pos; }); if (L.length < 3) return '';
    var lo = Math.min.apply(null, L.map(function (r) { return r.points; })), hi = Math.max.apply(null, L.map(function (r) { return Math.max(r.points, byT[r.team].exp || 0); })); lo = Math.max(0, lo - 3); hi += 3;
    var X = function (v) { return ((v - lo) * 100 / Math.max(1, hi - lo)).toFixed(1); };
    return '<div class="lab-race">' + L.map(function (r) { var x = byT[r.team], nx = (d.next || []).filter(function (g) { return g && g.opp === r.team; })[0], best = Math.max(x.probs ? x.probs[0] || 0 : 0, 0);
      return '<div class="rc2-row' + (r.mine ? ' mine' : '') + '"><span class="db-t"><i class="pw-n">' + r.pos + '</i>' + (r.logo != null ? clubLogo(r.logo) : '<i class="logo"></i>') + '<b>' + esc(r.team) + '</b></span>'
        + '<span class="rc2-track"><i class="rc2-line" style="left:' + X(r.points) + '%;width:' + Math.max(0, X(x.exp) - X(r.points)).toFixed(1) + '%"></i><i class="rc2-now" style="left:' + X(r.points) + '%">' + (r.logo != null ? clubLogo(r.logo) : '') + '</i><i class="rc2-end" style="left:' + X(x.exp) + '%">🏁</i></span>'
        + '<span class="rc2-v"><b>' + r.points + '</b> → <b>' + num(x.exp, 0) + '</b>점</span><em>' + (best >= 0.005 ? '우승 ' + pct(best) : (r.mine ? '' : (r.points - me.points > 0 ? '+' : '') + (r.points - me.points) + '점')) + '</em>' + (nx ? '<u title="맞대결 남음">⚔️ ' + esc(md(nx.date)) + (nx.home ? ' 홈' : ' 원정') + '</u>' : '<u></u>') + '</div>'; }).join('')
      + '<p class="lab-key">엠블럼 = 지금 승점 · 🏁 = 시뮬레이션이 본 시즌 끝 승점 · ⚔️ = 우리와 남은 맞대결</p></div>';
  }
  function labFormTable(d) {""")
rep("""    html += '<div class="rvx-grid g2 lab-grid lab-g3">""","""    html += '<div class="lab-row2">' + card('우리가 뛰는 레이스', '가까운 경쟁 팀 · 지금 승점과 예상 승점', labRace(d)) + card('파워 랭킹', '지금 가장 센 팀은 · 순위표와 다를 수 있어요', labPower(d)) + '</div>';
    html += '<div class="rvx-grid g2 lab-grid lab-g3">""")
rep("""      if ((b = e.target.closest('[data-lcmore]'))) {""","""      if ((b = e.target.closest('[data-labpow]'))) { state.labPowAll = !state.labPowAll; try { renderLab(state.data); } catch (er) { } return; }
      if ((b = e.target.closest('[data-lcmore]'))) {""")
open(f,'w',encoding='utf-8').write(s); print(n0,len(s))
