f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
# --- tiles
rep("""      + kpi('경기당 승점', s.played ? num(s.ppg, 2) : '–', '득점 ' + num(s.goalsFor) + ' · 실점 ' + num(s.goalsAgainst))
      + kpi('시즌 페이스', s.pace != null ? '약 ' + num(s.pace) + '점' : '–', s.remaining != null ? '남은 리그 ' + s.remaining + '경기' : '')
      + kpi(gapLabel, gapValue === '–' ? gapValue : gapValue + '<small style="font-size:15px;color:var(--muted)">점</small>', gapSub)
      + safeCard(function () { return targetKpi(d); })
""","""      + kpi('시즌 페이스', s.pace != null ? '약 ' + num(s.pace) + '점' : '–', (s.played ? '경기당 ' + num(s.ppg, 2) + '점' : '') + (s.remaining != null ? ' · 남은 ' + s.remaining + '경기' : ''))
      + (safeCard(function () { return paceKpis(d); }) || (kpi(gapLabel, gapValue === '–' ? gapValue : gapValue + '<small style="font-size:15px;color:var(--muted)">점</small>', gapSub) + safeCard(function () { return targetKpi(d); })))
""")
rep("  // \"Next target\": points to the nearest better zone", """  // Three tiles: how the last five went against the whole season, points against what the goals suggest,
  // and home against away.
  function paceKpis(d) {
    var s = d.status || {}, me = (d.table || []).filter(function (r) { return r.mine; })[0]; if (!me || !s.played) return '';
    var total = s.played + (s.remaining || 0), f = String(me.form || s.form || '').slice(-5), fp = 0; f.split('').forEach(function (c) { fp += c === 'W' ? 3 : c === 'D' ? 1 : 0; });
    var t1 = f.length >= 3 ? kpi('요즘 페이스', fp + '<small style="font-size:15px;color:var(--muted)">점 / ' + f.length + '경기</small>', '이대로면 시즌 약 ' + Math.round(fp / f.length * total) + '점' + (s.ppg ? (fp / f.length > s.ppg + 0.15 ? ' · 상승세' : fp / f.length < s.ppg - 0.15 ? ' · 하락세' : '') : ''), fp / f.length >= 2 ? 'zone-champion' : fp / f.length < 1 ? 'zone-down' : '') : kpi('요즘 페이스', '–', '경기가 쌓이면 나와요');
    var rows = (d.table || []).filter(function (r) { return r && r.played >= 3 && r.points != null; }), t2 = kpi('기대 대비', '–', '3경기부터 나와요');
    if (rows.length >= 4 && me.played >= 3) {
      var sumX = 0, sumP = 0; rows.forEach(function (r) { sumX += labExpPts(r); sumP += r.points; });
      var x = labExpPts(me) * (sumX > 0 ? sumP / sumX : 1), dv = me.points - x;
      t2 = '<div class="kpi kpi-go" data-go="lab" title="눌러서 데이터 랩 보기"><span>기대 대비</span><strong class="num ' + (dv >= 0.5 ? 'up' : dv <= -0.5 ? 'dn' : '') + '">' + (dv > 0 ? '+' : '') + num(dv, 1) + '<small style="font-size:15px;color:var(--muted)">점</small></strong><em>득실로 본 기대 ' + num(x, 1) + '점</em></div>';
    }
    var r = d.records || {}, H = r.home, A = r.away, t3 = kpi('홈 · 원정', '–', '');
    if (H && A && H.played && A.played) {
      var hp = (H.won * 3 + H.drawn) / H.played, ap = (A.won * 3 + A.drawn) / A.played;
      t3 = kpi('홈 · 원정', num(hp, 2) + '<small style="font-size:15px;color:var(--muted)"> · ' + num(ap, 2) + '</small>', '경기당 승점 · ' + (Math.abs(hp - ap) < 0.3 ? '고른 편' : hp > ap ? '홈에서 강해요' : '원정에서 강해요'));
    }
    return t1 + t2 + t3;
  }
  // "Next target": points to the nearest better zone""")
# --- lab: table snapshots by month, probability table
rep("  function labFormTable(d) {", """  // The league table as it stood at the first read of each month, so "the table since then" can be worked out.
  function labSnapTick(d) {
    var rows = (d.table || []).filter(function (r) { return r && r.team && r.played != null; }); if (rows.length < 4 || !d.gameDate || !d.season) return;
    var key = careerKey(d, 'tblsnap'), S = loadJson(key, null); if (!S || S.season !== d.season || S.div !== (d.division || '')) S = { season: d.season, div: d.division || '', m: {} };
    var mon = String(d.gameDate).slice(0, 7); if (S.m[mon]) return;
    Object.keys(S.m).forEach(function (k) { if (k > mon) delete S.m[k]; }); // an older save loaded
    var snap = {}; rows.forEach(function (r) { snap[r.team] = [r.played || 0, r.won || 0, r.drawn || 0, r.lost || 0, r.gf || 0, r.ga || 0, r.points || 0]; });
    S.m[mon] = { d: d.gameDate, t: snap }; var ks = Object.keys(S.m).sort(); while (ks.length > 14) delete S.m[ks.shift()];
    saveJson(key, S);
  }
  function labSinceHtml(d) {
    var S = loadJson(careerKey(d, 'tblsnap'), null); if (!S || S.season !== d.season) return '';
    var ks = Object.keys(S.m).sort(), rows = d.table || [];
    var build = function (k) { var t = S.m[k].t; return rows.map(function (r) { var o = t[r.team]; if (!o) return null; var p = (r.played || 0) - o[0]; return { r: r, p: p, w: (r.won || 0) - o[1], d: (r.drawn || 0) - o[2], l: (r.lost || 0) - o[3], gd: ((r.gf || 0) - o[4]) - ((r.ga || 0) - o[5]), pts: (r.points || 0) - o[6] }; }).filter(function (z) { return z && z.p > 0; }).sort(function (a, b) { return b.pts - a.pts || b.gd - a.gd || a.r.pos - b.r.pos; }); };
    var usable = ks.filter(function (k) { return build(k).length >= 4; }); if (!usable.length) return '<p class="empty">달이 바뀔 때마다 순위표를 기억해 둬요. 기억한 날 이후로 경기가 치러지면 "그날 이후 순위표"가 나와요.' + (ks.length ? ' (첫 기억: ' + esc(ymd(S.m[ks[0]].d)) + ')' : '') + '</p>';
    var cur = usable.indexOf(state.labSince) >= 0 ? state.labSince : usable[0], list = build(cur);
    return '<div class="lab-pick"><select id="labSince">' + usable.map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(ymd(S.m[k].d)) + ' 이후</option>'; }).join('') + '</select><span>그날부터 지금까지의 성적만으로 매긴 순위</span></div><div class="lab-ft since">' + list.map(function (z, i) {
      return '<div class="ft-row' + (z.r.mine ? ' mine' : '') + '"><i>' + (i + 1) + '</i><span>' + (z.r.logo != null ? clubLogo(z.r.logo) : '<i class="logo"></i>') + '<b>' + esc(z.r.team) + '</b></span><em class="ft-f">' + z.p + '경기 ' + z.w + '-' + z.d + '-' + z.l + ' · ' + (z.gd > 0 ? '+' : '') + z.gd + '</em><u class="' + (z.r.pos - (i + 1) >= 3 ? 'up' : z.r.pos - (i + 1) <= -3 ? 'dn' : '') + '">실제 ' + z.r.pos + '위</u><strong>' + z.pts + '</strong></div>'; }).join('') + '</div>';
  }
  // Every team's chance of each finish that matters, shaded by size.
  function labProbHtml(d) {
    var sim = null; try { sim = getSim(d); } catch (e) { sim = null; } if (!sim || !sim.length) return '';
    var zs = []; sim.forEach(function (r) { Object.keys(r.zones || {}).forEach(function (z) { if (zs.indexOf(z) < 0 && zoneLabel(z)) zs.push(z); }); });
    var ord = ['champion', 'up', 'europe', 'playoff', 'europe2', 'europe3', 'down']; zs.sort(function (a, b) { return ord.indexOf(a) - ord.indexOf(b); });
    var cols = [['우승', function (r) { return r.probs[0] || 0; }, 0]].concat(zs.filter(function (z) { return z !== 'champion'; }).map(function (z) { return [zoneLabel(z), function (r) { return r.zones[z] || 0; }, z === 'down' ? 1 : 0]; }));
    var cell = function (p, bad) { var a = Math.min(.85, p * .9 + (p > 0 ? .06 : 0)); return '<td style="background:rgba(' + (bad ? '239,68,68' : '236,72,153') + ',' + a.toFixed(2) + ')">' + (p > 0 ? pct(p) : '–') + '</td>'; };
    return '<div class="lab-prob"><table><thead><tr><th></th><th class="l">팀</th>' + cols.map(function (c) { return '<th>' + esc(c[0]) + '</th>'; }).join('') + '<th>예상 승점</th></tr></thead><tbody>'
      + sim.slice().sort(function (a, b) { return b.exp - a.exp; }).map(function (r, i) { return '<tr class="' + (r.mine ? 'mine' : '') + '"><td class="n">' + (i + 1) + '</td><td class="l">' + (r.logo != null ? clubLogo(r.logo) : '<i class="logo"></i>') + '<b>' + esc(r.team) + '</b></td>' + cols.map(function (c) { return cell(c[1](r), c[2]); }).join('') + '<td class="x">' + num(r.exp, 0) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function labFormTable(d) {""")
rep("card('요즘 순위표', '최근 5경기만으로 매긴 순위', formHtml) + '</div>'", "card('요즘 순위표', '최근 5경기만으로 매긴 순위', formHtml) + card('그날 이후 순위표', '달이 바뀔 때 기억한 순위표와 비교', labSinceHtml(d)) + '</div>'")
rep("    html += '<div class=\"rvx-grid g2 lab-grid\"><div class=\"rvx-col\">' + card('기대보다 잘하는 팀", "    html += card('시즌이 끝나면 · 확률표', '시뮬레이션 1만 번 · 칸이 진할수록 확률이 높아요', labProbHtml(d), 'lab-probc');\n    html += '<div class=\"rvx-grid g2 lab-grid\"><div class=\"rvx-col\">' + card('기대보다 잘하는 팀")
rep("      if (t.id === 'labWho') state.labWho = t.value; else", "      if (t.id === 'labSince') state.labSince = t.value; else if (t.id === 'labWho') state.labWho = t.value; else")
rep("      try { labTick(prev, d); } catch (e) { }\n", "      try { labTick(prev, d); } catch (e) { }\n      try { labSnapTick(d); } catch (e) { }\n")
rep("id: '5.11.0', big: true, title: '데이터 랩 · 시즌 덱 · 명예의 전당', fixes: '", "id: '5.11.1', big: true, title: '데이터 랩 · 시즌 덱 · 명예의 전당', fixes: '5.11.1: 현황 숫자 줄을 요즘 페이스 · 기대 대비 · 홈·원정으로 · 데이터 랩에 확률표와 \"그날 이후 순위표\" 추가 · ")
open(f,'w',encoding='utf-8').write(s)
