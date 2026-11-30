f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
# 1) data guard for month ratings
rep("      state.data = d; state.version = d.version; diagNote('데이터 v'", "      try { fixMonths(d); } catch (e) { }\n      state.data = d; state.version = d.version; diagNote('데이터 v'")
rep("  function monthMvp(m) {", """  // A month's rating comes from how the season total moved. When the earlier total was missing (a player
  // whose first appearance had no rating yet), the month looked far too good, e.g. 9.90 for two quiet games.
  // Such a value cannot fit the season average, so the season average is shown instead.
  function fixMonths(d) {
    var by = {}; (d.squad || []).forEach(function (p) { by[p.id != null ? 'i' + p.id : 'n' + p.name] = p; });
    (d.months || []).forEach(function (m) {
      (m.players || []).forEach(function (x) {
        if (!x || !x.rating) return;
        var p = by[x.id != null ? 'i' + x.id : 'n' + x.name]; if (!p || !p.rating || !p.apps) { if (x.rating > 10) x.rating = null; return; }
        var others = Math.max(0, p.apps - (x.apps || 0));
        if (x.rating > 10 || x.rating * (x.apps || 0) > p.rating * p.apps - 3 * others + 0.05) x.rating = Math.round(p.rating * 100) / 100;
      });
    });
  }
  function monthMvp(m) {""")
# 2) brief: month player instead of the next-match line
rep("    if (bits.length) rows.push(['📋', next ? '다음 경기' : '오늘', bits.join(' <i>·</i> '), 'top']);",
"""    // The next match has its own tile above, so the top of the briefing is the player of the month.
    var potmHtml = '';
    try {
      var mo = (d.months || [])[0], mv = mo && monthMvp(mo);
      if (mv) {
        var mg = monthTop(mo, 'goals'), ma = monthTop(mo, 'assists'), run = s.winRun >= 2 ? '<b class="up">' + s.winRun + '연승 중</b>' : s.unbeatenRun >= 3 ? '<b class="up">' + s.unbeatenRun + '경기 무패</b>' : s.form && /LL$/.test(s.form) ? '<b class="dn">' + (s.form.match(/L+$/) || [''])[0].length + '연패 중</b>' : '';
        potmHtml = '<div class="bf-potm"><div class="bf-potm-h"><b>' + (mo.current ? '이달의 선수' : monthLabel(mo) + '의 선수') + '</b><span>' + esc(monthLabel(mo)) + (mo.current ? ' · 진행 중' : '') + '</span>' + (run ? '<em>' + run + '</em>' : '') + '</div>'
          + '<div class="motm-main" data-pid="' + esc(cleanName(mv.name)) + '">' + faceHtml(mv.id, cleanName(mv.name), 'motm-face') + '<div><b>' + esc(cleanName(mv.name)) + '</b><span>' + mv.apps + '경기 · ' + mv.goals + '골 ' + mv.assists + '도움 · ' + num(mv.minutes) + '분</span></div>' + rtChip(mv.rating, true) + '</div>'
          + ((mg && mg.goals) || (ma && ma.assists) ? '<div class="bf-potm-s">' + (mg && mg.goals ? '<span>⚽ 최다 골 <b>' + esc(lastName(mg.name)) + ' ' + mg.goals + '골</b></span>' : '') + (ma && ma.assists ? '<span>🅰️ 최다 도움 <b>' + esc(lastName(ma.name)) + ' ' + ma.assists + '개</b></span>' : '') + '</div>' : '') + '</div>';
      }
    } catch (e) { potmHtml = ''; }
    if (!potmHtml && bits.length) rows.push(['📋', next ? '다음 경기' : '오늘', bits.join(' <i>·</i> '), 'top']);""")
rep("    if (!rows.length) return '';\n    var left = rows.map(", "    if (!rows.length && !potmHtml) return '';\n    var left = potmHtml + rows.map(")
open(f,'w',encoding='utf-8').write(s)
