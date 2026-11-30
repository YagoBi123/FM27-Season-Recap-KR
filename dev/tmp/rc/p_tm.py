f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
rep("      if (Array.isArray(d.stats.players)) d.stats.players =", "      d.stats.teams = Array.isArray(d.stats.teams) ? d.stats.teams.filter(function (b) { return b && b.title && Array.isArray(b.rows); }).map(function (b) { b.rows = b.rows.filter(function (r) { return r && r.team; }); return b; }).filter(function (b) { return b.rows.length >= 4; }) : [];\n      if (Array.isArray(d.stats.players)) d.stats.players =")
rep("  function labFormTable(d) {", """  // Any two of the league's team stats against each other, every club as its crest.
  function labTeamMap(d) {
    var B = ((d.stats || {}).teams || []).filter(function (b) { return b.rows.filter(function (r) { return r.value != null; }).length >= 4; }); if (B.length < 2) return '';
    var bx = B.filter(function (b) { return String(b.type) === String(state.labTx); })[0] || B[0], by = B.filter(function (b) { return String(b.type) === String(state.labTy); })[0] || B.filter(function (b) { return b !== bx; })[0];
    var yv = {}; by.rows.forEach(function (r) { if (r.value != null) yv[r.team] = r; });
    var pts = bx.rows.filter(function (r) { return r.value != null && yv[r.team]; }).map(function (r) { return { r: r, x: r.value, y: yv[r.team].value, ty: yv[r.team].text }; }); if (pts.length < 4) return '';
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var med = function (a) { a = a.slice().sort(function (p, q) { return p - q; }); return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
    var X = function (v) { return 6 + (v - x0) * 88 / Math.max(1e-9, x1 - x0); }, Y = function (v) { return 92 - (v - y0) * 84 / Math.max(1e-9, y1 - y0); };
    var sel = function (id, cur) { return '<select id="' + id + '">' + B.map(function (b) { return '<option value="' + b.type + '"' + (b === cur ? ' selected' : '') + '>' + esc(b.title) + '</option>'; }).join('') + '</select>'; };
    return '<div class="lab-pick"><span>가로</span>' + sel('labTx', bx) + '<span>세로</span>' + sel('labTy', by) + '</div><div class="lab-map"><i class="mp-v" style="left:' + X(med(xs)).toFixed(1) + '%"></i><i class="mp-h" style="top:' + Y(med(ys)).toFixed(1) + '%"></i>'
      + pts.map(function (p) { return '<span class="mp-p' + (p.r.mine ? ' mine' : '') + '" style="left:' + X(p.x).toFixed(1) + '%;top:' + Y(p.y).toFixed(1) + '%" title="' + esc(p.r.team + ' · ' + bx.title + ' ' + (p.r.text || p.x) + ' · ' + by.title + ' ' + (p.ty || p.y)) + '">' + (p.r.logo != null ? clubLogo(p.r.logo) : '<i class="logo"></i>') + (p.r.mine ? '<u>' + esc(p.r.team) + '</u>' : '') + '</span>'; }).join('')
      + '<em class="mp-ax x">' + esc(bx.title) + ' →</em><em class="mp-ax y">↑ ' + esc(by.title) + '</em></div>';
  }
  function labFormTable(d) {""")
rep("    var ft = labFormTable(d);\n    if (ft.length) add({ id: 'form',", """    ((d.stats && d.stats.teams) || []).forEach(function (b, i) {
      var rows = b.rows.filter(function (r) { return r.text != null || r.value != null; }).slice().sort(function (x, y) { return (x.pos || 99) - (y.pos || 99) || (y.value || 0) - (x.value || 0); });
      add({ id: 'tm' + i, kick: (d.division || '리그') + ' · 팀 기록', title: esc(b.title) + ' TOP 10', sub: d.season || '', rows: rows.slice(0, 10).concat(rows.filter(function (r, k) { return r.mine && k >= 10; })).map(function (r) { return { pic: r.logo != null ? clubLogo(r.logo) : '<i class="logo"></i>', name: r.team, small: [r.c1, r.c2].filter(Boolean).join(' · '), val: esc(r.text != null ? r.text : String(r.value)), mine: r.mine }; }) });
    });
    // Our players among the league's best in each stat.
    var inTop = []; ((d.stats && d.stats.league) || []).forEach(function (b) { (b.rows || []).forEach(function (r, k) { if (r.mine) inTop.push({ r: r, k: k + 1, t: b.title }); }); });
    inTop.sort(function (x, y) { return x.k - y.k; });
    if (inTop.length >= 2) add({ id: 'ours', kick: (d.division || '리그') + ' 순위권', title: '리그에서 통하는 우리 선수', sub: '각 기록의 리그 순위', rows: inTop.slice(0, 10).map(function (z) { return { pic: '<i class="lc-pos">' + z.k + '</i>', name: cleanName(z.r.name), small: z.t + ' ' + (z.r.text != null ? z.r.text : ''), val: z.k + '위', pid: z.r.name }; }) });
    var ft = labFormTable(d);
    if (ft.length) add({ id: 'form',""")
rep("card('선수 맞대결', '90분당 기록 · 높은 쪽이 굵게', duel)", "card('팀 기록 지도', '리그 팀 기록 두 가지를 골라 비교 · 점선은 중간값', labTeamMap(d)) + card('선수 맞대결', '90분당 기록 · 높은 쪽이 굵게', duel)")
rep("      if (t.id === 'labSince') state.labSince = t.value; else", "      if (t.id === 'labSince') state.labSince = t.value; else if (t.id === 'labTx') state.labTx = t.value; else if (t.id === 'labTy') state.labTy = t.value; else")
open(f,'w',encoding='utf-8').write(s)
