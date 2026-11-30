f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
rep("var YTABS = [['room', '🏫 육성실'],", "var YTABS = [['room', '🏫 육성실'], ['dev', '🌱 육성 보드'],")
rep("['star', 'goal', 'note', 'memo', 'loan', 'next', 'why', 'line'].forEach", "['star', 'goal', 'note', 'memo', 'loan', 'next', 'why', 'line', 'plan'].forEach")
rep("      body = tab === 'cards' ? youthCardsTab(d) :", "      body = tab === 'dev' ? youthDevTab(d) : tab === 'cards' ? youthCardsTab(d) :")
rep("    if ((el = t.closest('[data-ytab]'))) { state.youthTab = el.getAttribute('data-ytab'); rerenderYouth(); return; }",
"""    if ((el = t.closest('[data-ytab]'))) { state.youthTab = el.getAttribute('data-ytab'); rerenderYouth(); return; }
    if ((el = t.closest('[data-ydevsel]'))) { state.ydevSel = el.getAttribute('data-ydevsel'); rerenderYouth(); return; }
    if ((el = t.closest('[data-ydevfocus]'))) { var s9 = yStore(d), k9 = state.ydevSel, a9 = el.getAttribute('data-ydevfocus'), pl9 = s9.plan[k9] = s9.plan[k9] || {}; pl9.focus = pl9.focus || []; var i9 = pl9.focus.indexOf(a9); if (i9 >= 0) pl9.focus.splice(i9, 1); else if (pl9.focus.length < 3) pl9.focus.push(a9); ySave(d, s9); rerenderYouth(); return; }
    if ((el = t.closest('[data-ydevsave]'))) { var s8 = yStore(d), k8 = state.ydevSel, box8 = el.closest('.yd-plan'), pl8 = s8.plan[k8] = s8.plan[k8] || {}; var g8 = function (n) { var x = box8 && box8.querySelector('[data-ydevin="' + n + '"]'); return x ? String(x.value || '').trim().slice(0, 40) : ''; }; pl8.pos = g8('pos'); var o8 = parseInt(g8('ovr'), 10); pl8.ovr = o8 >= 1 && o8 <= 99 ? o8 : null; pl8.by = /^\\d{4}-\\d{2}$/.test(g8('by')) ? g8('by') : ''; ySave(d, s8); try { toast('🌱', '육성 계획 저장', '', false); } catch (er) { } rerenderYouth(); return; }
    if ((el = t.closest('[data-ydevclear]'))) { var s7 = yStore(d); delete s7.plan[state.ydevSel]; ySave(d, s7); rerenderYouth(); return; }""")
JS = r"""
  // ══ Youth development board: from intake to the first team, step by step. Growth is remembered month by
  // month here (ability and the visible attributes), a plan can be set for each player, and a suggestion is
  // made from age, ability and minutes — with its reason. Only what the game shows is used.
  function yGrowKey(d) { return careerKey(d, 'ygrow'); }
  function yGrowTick(d) {
    var ps = (d.youth && d.youth.players) || []; if (!ps.length || !d.gameDate) return;
    var G = loadJson(yGrowKey(d), null); if (!G || typeof G !== 'object') G = { m: {} }; G.m = G.m || {};
    var mon = String(d.gameDate).slice(0, 7); if (G.m[mon]) return;
    Object.keys(G.m).forEach(function (k) { if (k > mon) delete G.m[k]; });
    var snap = {}; ps.forEach(function (p) { if (p && p.name && p.ovr) snap[yKey(p)] = [p.ovr, p.attrs && typeof p.attrs === 'object' ? p.attrs : null, p.mins || 0]; });
    G.m[mon] = snap; var ks = Object.keys(G.m).sort(); while (ks.length > 30) delete G.m[ks.shift()];
    saveJson(yGrowKey(d), G);
  }
  function yGrowLine(d, p) { // [[month, ovr, attrs, mins] …] oldest first, ending with today
    var G = loadJson(yGrowKey(d), null), out = [], k = yKey(p);
    if (G && G.m) Object.keys(G.m).sort().forEach(function (mn) { var x = G.m[mn][k]; if (x) out.push([mn, x[0], x[1], x[2]]); });
    var now = String(d.gameDate || '').slice(0, 7);
    if (!out.length || out[out.length - 1][0] !== now || out[out.length - 1][1] !== p.ovr) out.push([now, p.ovr, p.attrs || null, p.mins || 0]);
    return out;
  }
  function yPace(d, p) { // how fast he is growing: [label, class, note]
    var line = yGrowLine(d, p), n = line.length;
    if (n >= 4 && line[n - 1][1] <= line[n - 4][1]) return ['정체', 'bad', '석 달째 능력이 그대로예요' + ((p.mins || 0) < 300 && p.age >= 18 ? ' · 출전이 적어요(' + (p.mins || 0) + '분)' : '')];
    var dlt = n >= 2 ? line[n - 1][1] - line[Math.max(0, n - 4)][1] : (p.prev != null ? p.ovr - p.prev : p.first != null ? p.ovr - p.first : null);
    if (dlt == null) return ['기록 중', '', '달이 바뀌면 성장 속도가 나와요'];
    return dlt >= 3 ? ['빠름', 'good', '최근 +' + dlt] : dlt >= 1 ? ['보통', '', '최근 +' + dlt] : ['정체', 'bad', '최근 변화 없음' + ((p.mins || 0) < 300 && p.age >= 18 ? ' · 출전이 적어요' : '')];
  }
  function yVerdict(d, p) { // [label, class, reason]
    var first = (d.squad || []).filter(function (x) { return x.card; }).map(function (x) { return x.card; }).sort(function (a, b) { return b - a; }), xi = first.slice(0, 11), avg = xi.length ? xi.reduce(function (a, b) { return a + b; }, 0) / xi.length : null;
    var months = null; try { months = p.contract ? dkMonths(d, p.contract) : null; } catch (e) { months = null; }
    if (p.borrowed) return ['임대 영입 선수', '', '우리 소속이 아니에요'];
    if (months != null && months >= 0 && months <= 12 && (p.grade === 'S' || p.grade === 'A' || p.firstTeam)) return ['재계약 먼저', 'warn', '계약이 ' + Math.max(0, Math.round(months)) + '개월 남았어요'];
    if (p.onLoan) { if ((p.loanApps || 0) >= 10 && (p.loanRating || 0) >= 7) return ['복귀시켜 1군 경쟁', 'good', '임대지 ' + p.loanApps + '경기 평점 ' + num(p.loanRating, 2)]; if (p.loanApps != null && p.loanApps < 5) return ['임대지 점검', 'bad', '임대지에서 ' + p.loanApps + '경기뿐이에요']; return ['임대 유지', '', '임대지에서 경기를 뛰는 중']; }
    if (p.firstTeam) return (p.share || 0) >= 50 ? ['주전 굳히기', 'good', '출전 비중 ' + p.share + '%'] : p.age >= 20 && (p.mins || 0) < 450 ? ['임대 추천', 'warn', p.age + '세인데 ' + (p.mins || 0) + '분만 뛰었어요'] : ['1군 로테이션', '', '출전 비중 ' + (p.share || 0) + '%'];
    if (avg != null && p.ovr >= avg - 4) return ['1군 승격 후보', 'good', '능력 ' + p.ovr + ' · 주전 평균 ' + Math.round(avg) + '에 가까워요'];
    if (p.age >= 21 && avg != null && p.ovr < avg - 10) return ['정리 후보', 'bad', p.age + '세 · 주전 평균보다 ' + Math.round(avg - p.ovr) + ' 낮아요'];
    if (p.age >= 18 && (p.mins || 0) < 300) return ['임대 추천', 'warn', p.age + '세 · 실전이 필요해요(' + (p.mins || 0) + '분)'];
    return ['유스에서 성장', '', p.age + '세 · 아직 시간이 있어요'];
  }
  function yPlanPct(p, pl) { if (!pl || !pl.ovr) return null; var base = p.first != null ? p.first : (p.prev != null ? p.prev : p.ovr); if (pl.ovr <= base) return p.ovr >= pl.ovr ? 100 : 0; return Math.max(0, Math.min(100, Math.round((p.ovr - base) * 100 / (pl.ovr - base)))); }
  function youthDevTab(d) {
    var y = d.youth || {}, ps = (y.players || []).filter(function (p) { return p && p.name && !p.borrowed; }), st = yStore(d);
    if (!ps.length) return '<div class="card"><p class="empty">유소년 선수 정보를 읽으면 육성 보드가 채워져요.</p></div>';
    var sel = ps.filter(function (p) { return yKey(p) === state.ydevSel; })[0] || ps.slice().sort(function (a, b) { return (b.score || b.ovr || 0) - (a.score || a.ovr || 0); })[0]; state.ydevSel = yKey(sel);
    var info = ps.map(function (p) { return { p: p, pace: yPace(d, p), v: yVerdict(d, p), plan: st.plan[yKey(p)] || null }; });
    // 1) intake, this month's growth, decisions waiting
    var G = { G: 0, D: 0, M: 0, A: 0 }, GK = { G: '골키퍼', D: '수비', M: '미드필더', A: '공격' }, need = { G: 3, D: 8, M: 7, A: 6 };
    (d.squad || []).concat(ps.filter(function (p) { return !p.firstTeam; }).map(function (p) { return { pos: p.pos, keeper: /GK/.test(p.pos || '') }; })).forEach(function (p) { var g = p.keeper ? 'G' : cardGroupOf(String(p.pos || '').replace(/\s*\(.*\)/, '')); if (G[g] != null) G[g]++; });
    var thin = Object.keys(G).filter(function (k) { return G[k] < need[k]; }).map(function (k) { return GK[k] + ' ' + G[k] + '명'; });
    var intake = '<div class="card yd-in"><h3>다음 입단<small>' + esc(y.previewStatus || '') + '</small></h3><div class="yd-cnt"><b>' + (y.intakeDays != null ? (y.intakeDays <= 0 ? '오늘' : 'D-' + y.intakeDays) : '–') + '</b><span>' + (y.candidates ? '후보 ' + y.candidates + '명' : '후보 정보 없음') + '</span></div>' + (y.previewValid && y.previewTitle ? '<p><b>' + esc(y.previewTitle) + '</b>' + (y.previewText ? '<br>' + esc(y.previewText) : '') + '</p>' : '') + '<p class="yd-want">' + (thin.length ? '🧩 인원이 적은 자리: <b>' + esc(thin.join(' · ')) + '</b> — 이 자리 후보를 눈여겨보세요' : '🧩 포지션별 인원은 고른 편이에요') + '</p></div>';
    var up = info.filter(function (x) { return x.pace[1] === 'good'; }).slice(0, 4), stall = info.filter(function (x) { return x.pace[1] === 'bad'; }).slice(0, 4);
    var mini = function (x, note, cls) { return '<div class="fm-row" data-ydevsel="' + esc(yKey(x.p)) + '">' + faceHtml(x.p.id, x.p.name, 'face xs', 'me') + '<b>' + esc(lastName(x.p.name)) + '</b><span>' + esc(note) + '</span><em class="' + (cls || '') + '">' + x.p.ovr + '</em></div>'; };
    var growth = '<div class="card"><h3>요즘 성장<small>달마다 능력을 기억해서 비교</small></h3><div class="fm-cols"><div><h4>📈 잘 크는 선수</h4>' + (up.map(function (x) { return mini(x, x.pace[2], 'up'); }).join('') || '<p class="empty">아직 없어요</p>') + '</div><div><h4>⏸️ 멈춘 선수</h4>' + (stall.map(function (x) { return mini(x, x.pace[2], 'dn'); }).join('') || '<p class="empty">없어요 👍</p>') + '</div></div></div>';
    var todo = info.filter(function (x) { return x.v[1] === 'warn' || x.v[1] === 'bad' || /승격|복귀/.test(x.v[0]); }).slice(0, 6);
    var decide = '<div class="card"><h3>결정이 필요한 선수<small>' + todo.length + '명</small></h3>' + (todo.map(function (x) { return mini(x, x.v[0] + ' — ' + x.v[2], x.v[1] === 'good' ? 'up' : x.v[1] === 'bad' ? 'dn' : ''); }).join('') || '<p class="empty">지금 급한 결정은 없어요.</p>') + '</div>';
    // 2) the board
    var cols = [['유스', function (p) { return !p.firstTeam && !p.onLoan; }], ['임대', function (p) { return p.onLoan; }], ['1군 로테이션', function (p) { return p.firstTeam && !p.onLoan && (p.share || 0) < 50; }], ['주전', function (p) { return p.firstTeam && !p.onLoan && (p.share || 0) >= 50; }]];
    var board = '<div class="card"><h3>육성 보드<small>왼쪽에서 오른쪽으로 · 선수를 누르면 아래에 자세히</small></h3><div class="yd-board">' + cols.map(function (c) {
      var l = info.filter(function (x) { return c[1](x.p); }).sort(function (a, b) { return b.p.ovr - a.p.ovr; });
      return '<div class="yd-col"><h4>' + c[0] + '<span>' + l.length + '</span></h4>' + (l.map(function (x) {
        var p = x.p, dl = p.first != null ? p.ovr - p.first : null, pc = yPlanPct(p, x.plan);
        return '<button type="button" class="yd-card' + (yKey(p) === state.ydevSel ? ' on' : '') + '" data-ydevsel="' + esc(yKey(p)) + '">' + faceHtml(p.id, p.name, 'face xs', 'me') + '<b>' + esc(lastName(p.name)) + (st.star[yKey(p)] ? ' ⭐' : '') + '</b><span>' + p.age + '세 · ' + esc(p.pos || '') + '</span><em>' + p.ovr + (dl ? '<i class="' + (dl > 0 ? 'up' : 'dn') + '">' + (dl > 0 ? '+' : '') + dl + '</i>' : '') + '</em><u class="yd-chip ' + x.pace[1] + '">' + x.pace[0] + '</u><u class="yd-chip ' + x.v[1] + '">' + esc(x.v[0]) + '</u>' + (pc != null ? '<i class="rvx-bar good yd-bar" title="계획 진행 ' + pc + '%"><u style="width:' + pc + '%"></u></i>' : '') + '</button>'; }).join('') || '<p class="empty">없음</p>') + '</div>'; }).join('') + '</div></div>';
    // 3) the chosen player
    var p = sel, line = yGrowLine(d, p), pl = st.plan[yKey(p)] || {}, pace = yPace(d, p), v = yVerdict(d, p), svg = '';
    var pts = line.slice(); if (p.first != null && (!pts.length || pts[0][1] !== p.first)) pts.unshift(['입단', p.first, null, 0]);
    if (pts.length >= 2) {
      var W = 520, H = 170, lo = Math.min.apply(null, pts.map(function (z) { return z[1]; }).concat(pl.ovr ? [pl.ovr] : [])) - 2, hi = Math.max.apply(null, pts.map(function (z) { return z[1]; }).concat(pl.ovr ? [pl.ovr] : [])) + 2;
      var X = function (i) { return 34 + i * (W - 60) / (pts.length - 1); }, Y = function (o) { return 14 + (hi - o) * (H - 44) / Math.max(1, hi - lo); };
      svg = '<svg class="yd-svg" viewBox="0 0 ' + W + ' ' + H + '">' + (pl.ovr ? '<line x1="30" x2="' + (W - 20) + '" y1="' + Y(pl.ovr).toFixed(1) + '" y2="' + Y(pl.ovr).toFixed(1) + '" class="tg"/><text x="' + (W - 22) + '" y="' + (Y(pl.ovr) - 5).toFixed(1) + '" text-anchor="end" class="tgt">목표 ' + pl.ovr + '</text>' : '')
        + '<polyline points="' + pts.map(function (z, i) { return X(i).toFixed(1) + ',' + Y(z[1]).toFixed(1); }).join(' ') + '"/>' + pts.map(function (z, i) { return '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(z[1]).toFixed(1) + '" r="4"/><text x="' + X(i).toFixed(1) + '" y="' + (Y(z[1]) - 9).toFixed(1) + '" text-anchor="middle" class="v">' + z[1] + '</text>' + (i === 0 || i === pts.length - 1 || pts.length <= 8 ? '<text x="' + X(i).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(/^\d{4}-\d{2}$/.test(z[0]) ? z[0].slice(2).replace('-', '.') : z[0]) + '</text>' : ''); }).join('') + '</svg>';
    }
    var base = null; for (var bi = 0; bi < line.length; bi++) if (line[bi][2]) { base = line[bi]; break; }
    var prevA = line.length >= 2 && line[line.length - 2][2] ? line[line.length - 2] : null, attrs = p.attrs || {}, keys = Object.keys(attrs);
    var attrRows = keys.sort(function (a, b) { return attrs[b] - attrs[a]; }).map(function (k) {
      var all = base && base[2] && base[2][k] != null ? attrs[k] - base[2][k] : null, mo = prevA && prevA[2][k] != null ? attrs[k] - prevA[2][k] : null, foc = (pl.focus || []).indexOf(k) >= 0;
      var ch = function (x) { return x == null ? '<td class="r muted">–</td>' : '<td class="r ' + (x > 0 ? 'up' : x < 0 ? 'dn' : 'muted') + '">' + (x > 0 ? '+' : '') + x + '</td>'; };
      return '<tr class="' + (foc ? 'foc' : '') + '"><td><button type="button" class="yd-foc' + (foc ? ' on' : '') + '" data-ydevfocus="' + esc(k) + '" title="키울 능력으로 고르기 (최대 3개)">' + (foc ? '🎯' : '○') + '</button>' + esc(attrKo(k)) + ((p.focus || []).indexOf(k) >= 0 ? ' <i class="yfocus">훈련</i>' : '') + '</td><td class="r num"><b>' + attrs[k] + '</b></td>' + ch(mo) + ch(all) + '</tr>'; }).join('');
    var pc0 = yPlanPct(p, pl), monthsTo = pl.by && d.gameDate ? Math.round((Date.parse(pl.by + '-01') - Date.parse(d.gameDate)) / 2629800000) : null;
    var detail = '<div class="card yd-detail"><h3>' + esc(cleanName(p.name)) + '<small>' + esc([p.age + '세', p.pos, p.firstTeam ? '1군' : p.onLoan ? '임대 · ' + (p.loanClub || '') : (p.team || '유스'), p.cohort ? 'Class of ' + p.cohort : ''].filter(Boolean).join(' · ')) + '</small></h3>'
      + '<div class="yd-two"><div><div class="yd-verd ' + v[1] + '"><b>' + esc(v[0]) + '</b><span>' + esc(v[2]) + '</span></div><div class="yd-verd ' + pace[1] + '"><b>성장 속도: ' + pace[0] + '</b><span>' + esc(pace[2]) + '</span></div>'
      + (svg || '<p class="empty">달이 바뀌면 성장 그래프가 그려져요. 지금 능력 ' + p.ovr + (p.first != null ? ' · 입단 때 ' + p.first : '') + '</p>')
      + '<div class="yd-plan"><h4>육성 계획' + (pc0 != null ? '<small>진행 ' + pc0 + '%' + (monthsTo != null ? (monthsTo >= 0 ? ' · ' + monthsTo + '개월 남음' : ' · 기한 지남') : '') + '</small>' : '') + '</h4>' + (pc0 != null ? '<i class="rvx-bar good"><u style="width:' + pc0 + '%"></u></i>' : '')
      + '<div class="yd-form"><label>목표 포지션<input type="text" data-ydevin="pos" maxlength="20" placeholder="예: CM" value="' + esc(pl.pos || '') + '"></label><label>목표 능력<input type="number" data-ydevin="ovr" min="1" max="99" placeholder="' + Math.min(99, p.ovr + 6) + '" value="' + (pl.ovr || '') + '"></label><label>언제까지<input type="month" data-ydevin="by" value="' + esc(pl.by || '') + '"></label></div>'
      + '<p class="yd-fnote">키울 능력: ' + ((pl.focus || []).length ? pl.focus.map(function (k) { return '<b>' + esc(attrKo(k)) + '</b>'; }).join(' · ') : '오른쪽 표에서 ○를 눌러 최대 3개') + '</p><div class="yd-acts"><button type="button" class="primary" data-ydevsave="1">계획 저장</button>' + (st.plan[yKey(p)] ? '<button type="button" class="ghost" data-ydevclear="1">계획 지우기</button>' : '') + '<button type="button" class="ghost" data-pid="' + esc(p.name) + '">선수 창 열기</button></div></div></div>'
      + '<div>' + (attrRows ? '<table class="ytable yd-attrs"><thead><tr><th>능력</th><th class="r">지금</th><th class="r">지난달</th><th class="r">기록 후</th></tr></thead><tbody>' + attrRows + '</tbody></table>' : '<p class="empty">능력 정보를 읽지 못했어요.</p>') + '</div></div></div>';
    return '<div class="yd-top">' + intake + growth + decide + '</div>' + board + detail;
  }
"""
rep("  function youthRoomTab(d) {", JS + "  function youthRoomTab(d) {")
rep("      try { labSnapTick(d); } catch (e) { }\n", "      try { labSnapTick(d); } catch (e) { }\n      try { yGrowTick(d); } catch (e) { }\n")
rep("fixes: '5.11.1: ", "fixes: '5.11.1: 유소년에 🌱 육성 보드(입단 → 유스 → 임대 → 1군, 성장 그래프, 능력별 변화, 육성 계획, 판정) · Yagobi 자체 제목줄(윈도우 제목줄 없이 상단 바로 창 이동) · ")
open(f,'w',encoding='utf-8').write(s)
