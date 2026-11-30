f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
rep("['story', '신문 · 칼럼'], ['old', '예전 결산 리포트']];", "['story', '신문 · 칼럼'], ['timeline', '타임라인'], ['club', '팬 · 구단'], ['next', '다음 시즌 준비'], ['old', '예전 결산 리포트']];")
JS = r"""
  // ── Season review, part two: the season month by month, the club around the team, and what next season needs.
  // Everything here is counted from the records already on the other screens; nothing is made up.
  function rvMore(page, S, x) {
    var st = S.status || {}, m = S.market || {}, sq = (S.squad || []).filter(function (p) { return p && p.name; });
    var card = x.card, k6 = x.k6, go = x.go, done = x.done, note = function (t) { return '<p class="rvx-note">' + t + '</p>'; };
    var who = function (p, extra) { return '<div class="rvx-pr" data-pid="' + esc(cleanName(p.name)) + '">' + faceHtml(p.id, cleanName(p.name), 'face xs', 'me') + '<b>' + esc(cleanName(p.name)) + '</b><span>' + esc([posName(p.pos), p.age ? p.age + '세' : ''].filter(Boolean).join(' · ')) + '</span><em>' + extra + '</em></div>'; };
    var bar = function (pct, cls) { pct = Math.max(0, Math.min(100, Math.round(pct || 0))); return '<i class="rvx-bar ' + (cls || '') + '"><u style="width:' + pct + '%"></u></i>'; };
    if (page === 'timeline') {
      var months = {}, order = [], M = function (key) { if (!/^\d{4}-\d{2}$/.test(key)) return null; if (!months[key]) { months[key] = { key: key, games: [], ev: [] }; order.push(key); } return months[key]; };
      var seenG = {}, games = [];
      try { games = (perfAll(S).games || []).slice(); } catch (e) { games = []; }
      games.concat(S.recent || []).forEach(function (g) { if (!g || !g.date || !g.opp || !g.res) return; var id = g.date + '|' + g.opp; if (seenG[id]) return; seenG[id] = 1; var mm = M(String(g.date).slice(0, 7)); if (mm) mm.games.push(g); });
      (S.months || []).forEach(function (mo) { var mm = mo && M(String(mo.month || '')); if (mm) mm.book = mo; });
      var first = order.slice().sort()[0] || '';
      (S.awards || []).forEach(function (a) { var mm = a && a.date && a.name ? M(String(a.date).slice(0, 7)) : null; if (mm) mm.ev.push(['🏅', esc(a.name) + (a.winner ? ' · <b>' + esc(cleanName(a.winner)) + '</b>' : '') + (a.detail ? ' <span>' + esc(a.detail) + '</span>' : ''), a.date]); });
      (m.arrivals || []).forEach(function (t) { if (!t || !t.date || !t.player) return; var key = String(t.date).slice(0, 7); if (first && key < first && !months[key]) return; var mm = M(key); if (mm) mm.ev.push(['✈️', '영입 <b>' + esc(cleanName(t.player)) + '</b>' + (t.club ? ' <span>← ' + esc(t.club) + (t.fee ? ' · ' + esc(t.fee) : '') + '</span>' : ''), t.date]); });
      (m.departures || []).forEach(function (t) { if (!t || !t.date || !t.player) return; var key = String(t.date).slice(0, 7); if (first && key < first && !months[key]) return; var mm = M(key); if (mm) mm.ev.push(['👋', '이적 <b>' + esc(cleanName(t.player)) + '</b>' + (t.club ? ' <span>→ ' + esc(t.club) + (t.fee ? ' · ' + esc(t.fee) : '') + '</span>' : ''), t.date]); });
      var r = S.records || {};
      [[r.biggestWin, '💥', '시즌 최다 점수 차 승리'], [r.heaviestDefeat, '🕳️', '시즌 최다 점수 차 패배']].forEach(function (z) { var g = z[0]; if (!g || !g.date || !g.opp) return; var mm = M(String(g.date).slice(0, 7)); if (mm) mm.ev.push([z[1], z[2] + ' <b>' + esc(g.opp) + ' ' + g.gf + '-' + g.ga + '</b>', g.date]); });
      var wx = {}; ((S.extras || {}).weather || []).forEach(function (w) { if (w && w.month) wx[parseInt(w.month, 10)] = w; });
      order.sort();
      var rows = order.map(function (key) {
        var mm = months[key], mon = +key.slice(5, 7), w = wx[mon], mv = null; try { mv = mm.book ? monthMvp(mm.book) : null; } catch (e) { mv = null; }
        mm.games.sort(function (a, b) { return a.date < b.date ? -1 : 1; }); mm.ev.sort(function (a, b) { return a[2] < b[2] ? -1 : 1; });
        var W = 0, D = 0, L = 0; mm.games.forEach(function (g) { if (g.res === 'W') W++; else if (g.res === 'D') D++; else if (g.res === 'L') L++; });
        var rec = w && w.record ? w.record : (W + D + L ? W + '승 ' + D + '무 ' + L + '패' : '');
        var chips = mm.games.map(function (g) { return '<span class="rvx-g ' + (g.res === 'W' ? 'w' : g.res === 'L' ? 'l' : 'd') + '" title="' + esc(md(g.date) + ' · ' + (g.comp || '')) + '">' + (g.home ? '홈' : '원정') + ' ' + esc(g.opp) + ' <b>' + g.gf + '-' + g.ga + '</b></span>'; }).join('');
        if (!rec && !chips && !mm.ev.length && !mv) return '';
        return '<div class="rvx-mo"><div class="rvx-mo-h"><i>' + (w ? w.icon : '📅') + '</i><b>' + mon + '월</b><span>' + esc(w && w.label ? w.label : key.slice(0, 4)) + '</span></div><div class="rvx-mo-b">'
          + (rec ? '<div class="rvx-mo-rec">' + esc(rec) + (w && w.temp ? '<span>경기당 승점 ' + esc(String(w.temp)) + '</span>' : '') + '</div>' : '')
          + (mv ? '<div class="rvx-mo-mvp" data-pid="' + esc(cleanName(mv.name)) + '">' + faceHtml(mv.id, cleanName(mv.name), 'face xs', 'me') + '<span>이달의 선수</span><b>' + esc(cleanName(mv.name)) + '</b><em>평점 ' + num(mv.rating, 2) + ' · ' + mv.apps + '경기 ' + mv.goals + '골 ' + mv.assists + '도움</em></div>' : '')
          + (chips ? '<div class="rvx-gs">' + chips + '</div>' : '')
          + (mm.ev.length ? '<ul class="rvx-ev">' + mm.ev.map(function (e) { return '<li><i>' + e[0] + '</i><span>' + md(e[2]) + '</span><div>' + e[1] + '</div></li>'; }).join('') + '</ul>' : '') + '</div></div>';
      }).join('');
      var bw = r.biggestWin, hd = r.heaviestDefeat;
      var html = k6([['최다 연승', (r.longestWin || 0) + '연승', '모든 대회'], ['최장 무패', (r.longestUnbeaten || 0) + '경기', '모든 대회'], ['가장 큰 승리', bw && bw.opp ? bw.gf + '-' + bw.ga : '–', bw && bw.opp ? (bw.home ? '홈 ' : '원정 ') + bw.opp + ' · ' + md(bw.date) : ''], ['가장 큰 패배', hd && hd.opp ? hd.gf + '-' + hd.ga : '–', hd && hd.opp ? (hd.home ? '홈 ' : '원정 ') + hd.opp + ' · ' + md(hd.date) : ''], ['무실점', (r.cleanSheets || 0) + '경기', ''], ['기록된 달', order.length + '개월', 'Yagobi를 켜 둔 동안 쌓여요']]);
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + card('달마다 돌아보기', '결과 · 이달의 선수 · 영입과 수상', rows ? '<div class="rvx-tl">' + rows + '</div>' : note('경기를 치르면 달마다 기록이 쌓여요.')) + '</div>'
        + '<div class="rvx-col">' + card('시즌 흐름', '라운드별 리그 순위', x.rc(x.B.chart, 'flow')) + card('시즌 날씨', '달마다 승-무-패', x.rc(x.B.weather, 'bare')) + card(done ? '시즌의 순간들' : '지금까지의 순간들', '', x.rc(x.B.moments, 'bare')) + '</div></div>';
      return html;
    }
    if (page === 'club') {
      var fans = S.fans || {}, board = S.board || {}, sup = S.supporters || {}, cr = S.crowd || {};
      var rowsOf = function (o, names) { return names.filter(function (n) { return o[n[0]]; }).map(function (n) { return '<div class="rvx-kv"><span>' + n[1] + '</span><b>' + esc(o[n[0]]) + '</b></div>'; }).join(''); };
      var wagePct = m.wagesRaw && m.budgetRaw ? m.wagesRaw * 100 / m.budgetRaw : null;
      var html2 = k6([['팬 분위기', esc(fans.label || '–'), fans.mood != null ? '열기 ' + fans.mood + ' / 100' : ''], ['이사회', esc(board.overall || '–'), '전체 평가'], ['서포터', esc(sup.overall || '–'), '전체 평가'], ['평균 관중', cr.average ? num(cr.average) + '명' : '–', cr.expected ? '기대 ' + num(cr.expected) + '명' : ''], ['주급', esc(m.wages || '–'), m.wageBudget ? '예산 ' + m.wageBudget : ''], ['이적 수지', esc(m.net || '–'), m.netRaw > 0 ? '쓴 돈이 더 많음' : m.netRaw < 0 ? '번 돈이 더 많음' : '']]);
      var fanCard = fans.label || fans.text ? '<div class="rvx-mood"><b>' + esc(fans.label || '') + '</b>' + (fans.mood != null ? bar(fans.mood, fans.mood >= 60 ? 'good' : fans.mood < 35 ? 'bad' : '') + '<em>' + fans.mood + '</em>' : '') + '</div>' + (fans.text ? note(esc(fans.text)) : '') + ((fans.trends || []).length ? '<div class="rvx-tags">' + fans.trends.slice(0, 8).map(function (t) { return '<span>#' + esc(t) + '</span>'; }).join('') + '</div>' : '') : '';
      var boardRows = rowsOf(board, [['overall', '전체'], ['matches', '경기 성적'], ['squad', '선수단 관리'], ['transfers', '이적 활동']]), supRows = rowsOf(sup, [['overall', '전체'], ['matches', '경기 성적'], ['squad', '선수단']]);
      var crowdRows = cr.average ? '<div class="rvx-kv"><span>평균 관중</span><b>' + num(cr.average) + '명</b></div>' + (cr.expected ? '<div class="rvx-kv"><span>기대 관중</span><b>' + num(cr.expected) + '명 <em class="' + (cr.average >= cr.expected ? 'up' : 'dn') + '">' + (cr.average >= cr.expected ? '+' : '') + num(cr.average - cr.expected) + '</em></b></div>' : '') + (cr.best ? '<div class="rvx-kv"><span>최다 관중</span><b>' + num(cr.best) + '명' + (cr.bestOpp ? ' <em>' + esc(cr.bestOpp) + (cr.bestDate ? ' · ' + md(cr.bestDate) : '') + '</em>' : '') + '</b></div>' : '') + (cr.homeGames ? '<div class="rvx-kv"><span>홈 경기</span><b>' + cr.homeGames + '경기</b></div>' : '') : '';
      var prom = (S.promises || []).filter(function (p) { return p && (p.title || p.text); });
      var promRows = prom.slice(0, 8).map(function (p) { var ok = /지킴|완료|달성/.test(p.status || ''), bad = /실패|어김|못/.test(p.status || ''); return '<div class="rvx-prm"><b>' + esc(p.title || p.text) + '</b><span>' + esc([p.target, p.text && p.text !== p.title ? p.text : ''].filter(Boolean).join(' · ')) + '</span>' + (p.pct != null ? bar(p.pct, ok ? 'good' : bad ? 'bad' : '') : '') + '<em class="' + (ok ? 'up' : bad ? 'dn' : '') + '">' + esc(p.status || '') + (p.ongoing && p.daysLeft != null ? ' · ' + p.daysLeft + '일 남음' : '') + '</em></div>'; }).join('');
      var money = (m.transferBudgetStart || m.transferBudget || m.wages) ? (m.transferBudgetStart ? '<div class="rvx-kv"><span>시즌 시작 이적 예산</span><b>' + esc(m.transferBudgetStart) + '</b></div>' : '') + (m.transferBudget ? '<div class="rvx-kv"><span>남은 이적 예산</span><b>' + esc(m.transferBudget) + '</b></div>' : '') + (m.paid ? '<div class="rvx-kv"><span>영입에 쓴 돈</span><b>' + esc(m.paid) + '</b></div>' : '') + (m.received ? '<div class="rvx-kv"><span>이적으로 번 돈</span><b>' + esc(m.received) + '</b></div>' : '')
        + (m.wages ? '<div class="rvx-kv"><span>주급 / 예산</span><b>' + esc(m.wages) + (m.wageBudget ? ' / ' + esc(m.wageBudget) : '') + '</b></div>' + (wagePct != null ? bar(wagePct, wagePct > 100 ? 'bad' : wagePct > 92 ? 'warn' : 'good') : '') : '') + (m.policy ? note('영입 방침: ' + esc(m.policy)) : '') : '';
      var iss = (S.issues || []).filter(function (i) { return i && i.text; });
      html2 += '<div class="rvx-grid g3"><div class="rvx-col">' + (card('팬 분위기', go('fans', '팬 광장'), fanCard) || card('팬 분위기', '', note('팬 반응이 쌓이면 나와요.'))) + card('관중', '', crowdRows) + '</div>'
        + '<div class="rvx-col">' + (card('이사회 평가', go('club', '클럽하우스'), boardRows) || card('이사회 평가', '', note('이사회 평가를 읽으면 나와요.'))) + card('서포터 평가', '', supRows) + card('감독의 약속', prom.length + '건', promRows) + '</div>'
        + '<div class="rvx-col">' + card('돈 이야기', go('market', 'LIVE 이적시장'), money) + card('선수단 분위기', iss.length ? '불만 ' + iss.length + '건' : '', iss.length ? iss.slice(0, 6).map(function (i) { return '<div class="rvx-kv"><span>' + esc(i.player ? cleanName(i.player) : '') + '</span><b>' + esc(i.text) + (i.severity ? ' <em>' + esc(i.severity) + '</em>' : '') + '</b></div>'; }).join('') : note('지금 불만을 말한 선수는 없어요.')) + '</div></div>';
      return html2;
    }
    if (page === 'next') {
      var left = function (p) { var v = null; try { v = p.contract ? dkMonths(S, p.contract) : null; } catch (e) { v = null; } return v; };
      var exp = sq.map(function (p) { return { p: p, m: left(p) }; }).filter(function (z) { return z.m != null && z.m >= 0 && z.m <= 13; }).sort(function (a, b) { return a.m - b.m || (b.p.minutes || 0) - (a.p.minutes || 0); });
      var ages = sq.filter(function (p) { return p.age; }), avgAge = ages.length ? ages.reduce(function (a, p) { return a + p.age; }, 0) / ages.length : null;
      var old = sq.filter(function (p) { return p.age >= 31; }).sort(function (a, b) { return b.age - a.age || (b.minutes || 0) - (a.minutes || 0); });
      var young = sq.filter(function (p) { return p.age && p.age <= 21 && (p.apps || 0) >= 1; }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });
      var G = { G: ['골키퍼', []], D: ['수비', []], M: ['미드필더', []], A: ['공격', []] };
      sq.forEach(function (p) { var g = p.keeper ? 'G' : cardGroupOf(p.pos); (G[g] || G.M)[1].push(p); });
      var need = { G: 2, D: 7, M: 6, A: 5 }, thin = [];
      var depth = ['G', 'D', 'M', 'A'].map(function (k) {
        var l = G[k][1], rated = l.filter(function (p) { return p.rating && p.apps >= 3; }), avgR = rated.length ? rated.reduce(function (a, p) { return a + p.rating; }, 0) / rated.length : null, ag = l.filter(function (p) { return p.age; }), avA = ag.length ? ag.reduce(function (a, p) { return a + p.age; }, 0) / ag.length : null;
        var goneSoon = l.filter(function (p) { var v = left(p); return v != null && v >= 0 && v <= 13; }).length, short = l.length < need[k];
        if (short) thin.push(G[k][0]);
        return '<div class="rvx-dp' + (short ? ' thin' : '') + '"><b>' + G[k][0] + '</b><strong>' + l.length + '명</strong><span>' + [avgR != null ? '평균 평점 ' + num(avgR, 2) : '', avA != null ? '평균 ' + num(avA, 1) + '세' : '', goneSoon ? '계약 임박 ' + goneSoon + '명' : ''].filter(Boolean).join(' · ') + '</span>' + (short ? '<em>인원이 적어요</em>' : '') + '</div>';
      }).join('');
      var y = S.youth || {}, yp = (y.players || []).filter(function (p) { return p && p.name; }).slice().sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });
      var todo = [];
      var keyExp = exp.filter(function (z) { return (z.p.starts || 0) >= 5 || (z.p.apps || 0) >= 8; });
      if (keyExp.length) todo.push(['📝', '주전급 <b>' + keyExp.length + '명</b>의 계약이 1년 안에 끝나요: ' + keyExp.slice(0, 3).map(function (z) { return esc(lastName(z.p.name)); }).join(', ') + (keyExp.length > 3 ? ' 외' : '')]);
      if (thin.length) todo.push(['🧩', '<b>' + thin.join(' · ') + '</b> 자리는 인원이 적어요']);
      var oldKey = old.filter(function (p) { return (p.starts || 0) >= 5; });
      if (oldKey.length) todo.push(['⏳', '31세 이상 주전이 <b>' + oldKey.length + '명</b>이에요: ' + oldKey.slice(0, 3).map(function (p) { return esc(lastName(p.name)) + '(' + p.age + ')'; }).join(', ')]);
      var n = (st.won || 0) + (st.drawn || 0) + (st.lost || 0);
      if (n >= 5 && st.goalsAgainst / n >= 1.5) todo.push(['🛡️', '경기당 <b>' + num(st.goalsAgainst / n, 2) + '실점</b>이에요. 수비 보강을 생각해 볼 만해요']);
      if (n >= 5 && st.goalsFor / n < 1.1) todo.push(['⚽', '경기당 <b>' + num(st.goalsFor / n, 2) + '득점</b>이에요. 골을 넣어 줄 선수가 필요해요']);
      if (m.wageLeftRaw != null && m.wageLeftRaw < 0) todo.push(['💸', '주급이 예산을 넘었어요']);
      if (y.previewValid && y.previewTitle) todo.push(['🌱', esc(y.previewTitle)]);
      if (m.loansOut) todo.push(['🔁', '임대 보낸 선수 <b>' + m.loansOut + '명</b>이 돌아올 예정이에요']);
      var html3 = k6([['계약 임박', exp.length + '명', '13개월 안에 만료'], ['평균 나이', avgAge != null ? num(avgAge, 1) + '세' : '–', '31세 이상 ' + old.length + '명'], ['21세 이하', young.length + '명', '이번 시즌 출전한 선수'], ['다음 이적 예산', esc(m.transferBudgetNext || m.transferBudget || '–'), m.transferBudgetNext ? '다음 시즌 예상' : m.transferBudget ? '지금 남은 예산' : ''], ['다음 주급 예산', esc(m.wageBudgetNext || m.wageBudget || '–'), m.wages ? '지금 주급 ' + m.wages : ''], ['임대 중', (m.loansOut || 0) + '명', '']]);
      html3 += '<div class="rvx-grid g3"><div class="rvx-col">' + card(done ? '여름에 할 일' : '미리 보는 숙제', '기록에서 뽑은 것만', todo.length ? '<ul class="rvx-todo">' + todo.map(function (t) { return '<li><i>' + t[0] + '</i><div>' + t[1] + '</div></li>'; }).join('') + '</ul>' : note('지금은 급한 숙제가 없어요.')) + card('포지션별 인원', go('squad', 'LIVE 스쿼드'), '<div class="rvx-dps">' + depth + '</div>') + '</div>'
        + '<div class="rvx-col">' + card('계약이 끝나 가는 선수', exp.length + '명 · ' + go('desk', '영입 데스크'), exp.length ? '<div class="rvx-prs">' + exp.slice(0, 12).map(function (z) { return who(z.p, (z.m < 1 ? '이번 달' : Math.round(z.m) + '개월') + ' · ' + (z.p.apps || 0) + '경기' + (z.p.rating ? ' ' + num(z.p.rating, 2) : '')); }).join('') + '</div>' + (exp.length > 12 ? note('외 ' + (exp.length - 12) + '명') : '') : note('13개월 안에 계약이 끝나는 선수가 없어요.')) + '</div>'
        + '<div class="rvx-col">' + card('세대교체', '31세 이상', old.length ? '<div class="rvx-prs">' + old.slice(0, 6).map(function (p) { return who(p, (p.apps || 0) + '경기' + (p.rating ? ' · ' + num(p.rating, 2) : '')); }).join('') + '</div>' : note('31세 이상 선수가 없어요.'))
        + card('자라는 선수', '21세 이하 · ' + go('youth', '유소년'), young.length ? '<div class="rvx-prs">' + young.slice(0, 6).map(function (p) { return who(p, (p.apps || 0) + '경기' + (p.rating ? ' · ' + num(p.rating, 2) : '')); }).join('') + '</div>' : (yp.length ? '<div class="rvx-prs">' + yp.slice(0, 6).map(function (p) { return '<div class="rvx-pr"><b>' + esc(cleanName(p.name)) + '</b><span>' + esc([p.pos, p.age ? p.age + '세' : ''].filter(Boolean).join(' · ')) + '</span><em>' + (p.grade ? esc(p.grade) + ' 등급' : '') + '</em></div>'; }).join('') + '</div>' : note('이번 시즌 출전한 21세 이하 선수가 없어요.')))
        + (y.previewValid && (y.previewTitle || y.previewText) ? card('유소년 인테이크', esc(y.previewStatus || ''), '<b class="rvx-yt">' + esc(y.previewTitle || '') + '</b>' + (y.previewText ? note(esc(y.previewText)) : '')) : '') + '</div></div>';
      return html3;
    }
    return '';
  }
"""
rep("  function renderReview(d) {\n", JS + "  function renderReview(d) {\n")
a="    v.innerHTML = html;\n    try { rcLoadImages(v); } catch (e) { }"
rep(a, "    if (page === 'timeline' || page === 'club' || page === 'next') {\n      var more = ''; try { more = rvMore(page, S, { card: card, k6: k6, go: go, rc: rc, B: B, done: done, pre: pre }); } catch (e) { diagNote('review ' + page + ' ' + e); more = ''; }\n      html += more || card(esc(name), '', '<p class=\"rvx-note\">이 화면을 그리지 못했어요. 다른 화면은 그대로 볼 수 있어요.</p>');\n    }\n"+a)
open(f,'w',encoding='utf-8').write(s)
f='/home/claude/src_ai/SeasonRecapAI/live/index.html'; h=open(f,encoding='utf-8').read()
a='    <button type="button" class="sub" data-rv="story"><i>📰</i><span>신문 · 칼럼</span><kbd>6</kbd></button>\n'
assert h.count(a)==1
h=h.replace(a,a+'    <button type="button" class="sub" data-rv="timeline"><i>🗓️</i><span>타임라인</span><kbd>7</kbd></button>\n    <button type="button" class="sub" data-rv="club"><i>🏛️</i><span>팬 · 구단</span><kbd>8</kbd></button>\n    <button type="button" class="sub" data-rv="next"><i>🧭</i><span>다음 시즌 준비</span><kbd>9</kbd></button>\n')
open(f,'w',encoding='utf-8').write(h)
