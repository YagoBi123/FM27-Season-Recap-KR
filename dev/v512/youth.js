  // ══ v5.12: the academy director's monthly report (one letter per game month, kept so older ones can be read
  // again) and, in the growth note, the styles a prospect resembles. Rules only; hidden values are never read.
  function yrAvg(h) { var ks = Object.keys((h && h.A) || {}); return ks.length ? ks.reduce(function (t, k) { return t + h.A[k]; }, 0) / ks.length : null; }
  function yrBuild(d) {
    var ps = ((d.youth || {}).players || []).filter(function (p) { return p.name; }), who = function (p) { return { k: yKey(p), n: cleanName(p.name), id: p.id }; }, sec = [];
    var grow = ps.map(function (p) { var h = (p.track || {}).history || [], a = h.length >= 2 ? yrAvg(h[h.length - 1]) : null, b = h.length >= 2 ? yrAvg(h[h.length - 2]) : null; return { p: p, ch: a != null && b != null ? a - b : null }; }).filter(function (x) { return x.ch != null; });
    var up = grow.filter(function (x) { return x.ch > 0.04; }).sort(function (a, b) { return b.ch - a.ch; }).slice(0, 4), flat = grow.filter(function (x) { return x.ch <= 0 && /S|A|B/.test(x.p.grade || '') && x.p.age <= 21; }).slice(0, 4);
    if (up.length) sec.push({ t: '📈 이달에 가장 많이 큰 선수', lv: 'good', rows: up.map(function (x) { var w = who(x.p); w.x = x.p.age + '세 · 능력 ' + x.p.ovr + ' · 역할 능력치 평균 +' + num(x.ch, 2); return w; }) });
    if (flat.length) sec.push({ t: '⏸️ 성장이 멈춘 선수', lv: 'warn', rows: flat.map(function (x) { var w = who(x.p); w.x = x.p.age + '세 · ' + (x.p.onLoan ? '임대지 출전을 점검하세요' : (x.p.mins || 0) < 450 ? '출전이 적어요(' + num(x.p.mins || 0) + '분). 임대나 컵 출전을 검토하세요' : '개인 훈련 초점을 바꿔 보세요'); return w; }) });
    var loans = ps.filter(function (p) { return p.onLoan; }).map(function (p) { var bad = (p.loanApps || 0) < 5 || (p.loanRating && p.loanRating < 6.5), w = who(p); w.x = (p.loanClub || '임대지') + ' · ' + (p.loanApps || 0) + '경기' + (p.loanRating ? ' · 평점 ' + num(p.loanRating, 2) : '') + (bad ? ' · 복귀나 임대지 변경 검토' : ' · 순조로워요'); w.bad = bad; return w; });
    if (loans.length) sec.push({ t: '✈️ 임대 선수 근황', lv: loans.some(function (l) { return l.bad; }) ? 'warn' : 'info', rows: loans.slice(0, 5) });
    var exp = ps.map(function (p) { return { p: p, m: dkMonths(d, p.contract) }; }).filter(function (x) { return x.m != null && x.m <= 12 && /S|A|B/.test(x.p.grade || ''); }).sort(function (a, b) { return a.m - b.m; }).slice(0, 4);
    if (exp.length) sec.push({ t: '📝 재계약이 필요한 유망주', lv: 'bad', rows: exp.map(function (x) { var w = who(x.p); w.x = x.p.grade + '등급 · 계약 ' + Math.max(0, Math.round(x.m)) + '개월 남음'; return w; }) });
    var ready = ps.filter(function (p) { return !p.firstTeam && !p.onLoan && /starter|rotation|promote/.test(p.path || ''); }).slice(0, 3);
    if (ready.length) sec.push({ t: '⬆️ 1군에 올려 볼 만한 선수', lv: 'good', rows: ready.map(function (p) { var w = who(p); w.x = p.age + '세 · 능력 ' + p.ovr + (p.gap != null ? ' · 주전과 차이 ' + p.gap : ''); return w; }) });
    // Signings that would stand in a prospect's way (the scouting desk's shortlist).
    try {
      var M = scModel(d), S = scStore(d), clash = [];
      ps.filter(function (p) { return /S|A/.test(p.grade || '') && p.age <= 21 && p.group; }).forEach(function (p) {
        var c = M.list.filter(function (x) { var b = S.board[x.key]; return x.groups[0] === p.group && b && (b.st === 'talk' || b.st === 'scout' || (b.pr || 0) >= 2); })[0];
        if (c) { var w = who(p); w.x = '영입 후보 ' + c.name + '(' + (c.age || '?') + '세)와 자리가 겹쳐요. ' + (c.age >= 27 ? '2~3년 다리 역할이면 괜찮아요.' : '둘 다 키우기는 어려워요.'); clash.push(w); }
      });
      if (clash.length) sec.push({ t: '🔭 영입과 겹치는 유망주', lv: 'warn', rows: clash.slice(0, 3) });
    } catch (e) { }
    var y = d.youth || {}, head = [];
    head.push('이번 달 아카데미에는 ' + ps.length + '명이 있어요' + (ps.filter(function (p) { return /S|A/.test(p.grade || ''); }).length ? ', 그중 S·A등급이 ' + ps.filter(function (p) { return /S|A/.test(p.grade || ''); }).length + '명이에요.' : '.'));
    if (y.intakeDays != null && y.intakeDays >= 0 && y.intakeDays <= 120) head.push('유스 인테이크까지 ' + y.intakeDays + '일 남았어요.');
    if (y.debuts) head.push('이번 시즌 1군에 데뷔한 유스 출신은 ' + y.debuts + '명이에요.');
    var todo = []; sec.forEach(function (s) { if (s.lv === 'bad' || s.lv === 'warn') s.rows.slice(0, 2).forEach(function (r) { if (todo.length < 5) todo.push(r.n + ': ' + r.x); }); });
    return { m: String(d.gameDate || '').slice(0, 7), date: d.gameDate, club: d.club, head: head, sec: sec, todo: todo };
  }
  function yrKey(d) { return careerKey(d, 'yreports'); }
  function yrTick(d) {
    var all = loadJson(yrKey(d), {}) || {}, r = yrBuild(d); if (!r.m) return all;
    var isNew = !all[r.m]; all[r.m] = r;
    var ms = Object.keys(all).sort(); while (ms.length > 24) delete all[ms.shift()];
    saveJson(yrKey(d), all);
    if (isNew && ms.length > 1) { try { toast('📬', '유소년 총괄 월간 보고', yrLabel(r.m) + ' 보고가 도착했어요', 'youth'); } catch (e) { } }
    return all;
  }
  function yrLabel(m) { var q = String(m).split('-'); return q.length >= 2 ? q[0] + '년 ' + (+q[1]) + '월' : m; }
  function youthReportTab(d) {
    var all = yrTick(d), ms = Object.keys(all).sort().reverse(), cur = all[state.yrMonth] ? state.yrMonth : ms[0], r = all[cur];
    if (!r) return '<div class="card"><p class="empty">첫 보고는 게임에서 하루가 지나면 도착해요.</p></div>';
    var inbox = '<div class="card"><h3>📬 받은 보고<small>달마다 한 통</small></h3><div class="yr-inbox">' + ms.slice(0, state.yrMore ? 24 : 8).map(function (m) { var x = all[m], n = x.sec.filter(function (s) { return s.lv === 'bad' || s.lv === 'warn'; }).length; return '<button type="button" class="yr-mail' + (m === cur ? ' on' : '') + '" data-yrm="' + esc(m) + '"><b>' + esc(yrLabel(m)) + ' 월간 보고</b><small>' + (n ? '챙길 일 ' + n + '가지' : '특이 사항 없음') + ' · ' + esc(ymd(x.date)) + '</small></button>'; }).join('') + '</div>'
      + (ms.length > 8 ? '<button type="button" class="ghost sc-moreb" data-yrmore>' + (state.yrMore ? '접기 ▴' : '더보기 ▾') + '</button>' : '') + '</div>'
      + '<div class="card"><h3>✅ 이번 달 할 일<small>급한 순</small></h3>' + (r.todo.length ? '<ul class="sc-notes">' + r.todo.map(function (t) { return '<li class="warn">' + esc(t) + '</li>'; }).join('') + '</ul>' : '<p class="empty">급하게 챙길 일이 없어요. 좋은 달이에요.</p>') + '</div>';
    var letter = '<div class="card yr-letter"><div class="yr-from"><span class="initials">총괄</span><div><b>유소년 총괄</b><small>받는 사람: 감독님 · ' + esc(ymd(r.date)) + '</small></div><em>' + esc(yrLabel(r.m)) + '</em></div><h2>' + esc(r.club || '') + ' 아카데미 ' + esc(yrLabel(r.m)) + ' 보고</h2><p class="yr-lead">' + r.head.map(esc).join(' ') + '</p>'
      + (r.sec.length ? r.sec.map(function (s) { return '<div class="yr-sec ' + s.lv + '"><h4>' + esc(s.t) + '</h4>' + s.rows.map(function (w) { return '<div class="yr-row" data-ynote="' + esc(w.k) + '">' + faceHtml(w.id, w.n, 'face') + '<span><b>' + esc(w.n) + '</b><small>' + esc(w.x) + '</small></span></div>'; }).join('') + '</div>'; }).join('') : '<p class="empty">이번 달에는 따로 보고할 변화가 없어요.</p>')
      + '<p class="rt-key">보이는 능력치와 기록만으로 쓴 보고예요. 선수를 누르면 성장 노트가 열려요.</p></div>';
    return '<div class="cols yr-cols"><div class="stack">' + letter + '</div><div class="stack">' + inbox + '</div></div>';
  }
  // The growth note's style card: best roles, play-style keywords, and the players whose strengths have the same shape.
  function youthStyleCard(d, p) {
    try {
      if (!p.all || Object.keys(p.all).length < 16 || !p.group) return '';
      var M = scModel(d), pl = { key: 'y' + yKey(p), raw: p, attrs: p.all, groups: [p.group], minutes: p.mins || 0, rating: p.rating || null, g90: null, a90: null, age: p.age, name: p.name };
      var roles = scRolesFor(p.group).map(function (k) { var f = scRoleFit(pl, k); return f && f.cov >= 0.4 ? { k: k, fit: Math.round(f.fit) } : null; }).filter(Boolean).sort(function (a, b) { return b.fit - a.fit; }).slice(0, 3);
      var tr = scTraitsOf(M, pl, p.group, 50).slice(0, 5), like = scLike(M, pl, p.group);
      if (!roles.length && !tr.length) return '';
      return '<div class="card yn-style"><h3>🌟 잘 크면 이런 스타일<small>강점의 모양으로 본 것 · 성장 예측이 아니에요</small></h3><div class="yn-style-g"><div><h4>잘 맞는 역할</h4><div class="sc-pbs">' + roles.map(function (r) { return '<div class="sc-pb"><span>' + esc(SC_ROLES[r.k][0]) + '</span><div class="pb-bar"><i class="' + (r.fit >= 70 ? 'hi' : r.fit >= 55 ? 'mid' : 'lo') + '" style="width:' + r.fit + '%"></i></div><b>' + r.fit + '</b></div>'; }).join('') + '</div></div>'
        + '<div><h4>플레이 스타일</h4><span class="sc-tags big">' + (tr.map(function (x) { return '<em title="' + esc(x.t[3]) + '">' + esc(x.t[1]) + ' ' + x.s + '</em>'; }).join('') || '<em>아직 뚜렷하지 않아요</em>') + '</span></div>'
        + '<div><h4>닮은 현역 선수</h4>' + (like.length ? '<div class="sc-like">' + like.map(function (l) { return '<span><b>' + esc(l.name) + '</b><small>닮은 정도 ' + l.sim + '% · ' + esc(l.why.join(', ')) + '</small></span>'; }).join('') + '</div>' : '<p class="empty">아직 뚜렷하게 닮은 선수가 없어요.</p>') + '</div></div></div>';
    } catch (e) { return ''; }
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !state.data) return; var b;
    if ((b = e.target.closest('[data-yrm]'))) { state.yrMonth = b.getAttribute('data-yrm'); renderYouth(state.data); return; }
    if (e.target.closest('[data-yrmore]')) { state.yrMore = !state.yrMore; renderYouth(state.data); }
  });
