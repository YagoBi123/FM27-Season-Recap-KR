  // 데이터 터미널: 검은 바탕에 호박색 숫자. 판마다 머리 줄 하나와 표 하나, 그림은 선 그래프와 막대뿐이에요.
  TH.plain = 1;   // 신문은 원래 모양 그대로
  var RT = {}, SORT = 'rating', ALL = 0, rates = function (d) { if (RT.d !== d) RT = { d: d, m: Y.lastRates ? Y.lastRates(d) : {} }; return RT.m; };
  function sheet(cls, t, r, body, go) { return '<section class="dtm-b ' + cls + '"><h2>' + (go ? '<button type="button" ' + go + '>' + t + '</button>' : '<b>' + t + '</b>') + (r ? '<small>' + r + '</small>' : '') + '</h2>' + body + '</section>'; }
  // 최근 경기 평점 선 (야고비가 기록한 경기만). 두 경기부터 그려요
  function spark(L, up) {
    L = (L || []).slice(-8); if (L.length < 2) return ''; var lo = Math.min.apply(0, L), hi = Math.max.apply(0, L), m = (lo + hi) / 2, h = Math.max(1.6, hi - lo) / 2;
    return '<svg class="dtm-s ' + (up ? 'g' : 'r') + '" viewBox="0 0 100 20" preserveAspectRatio="none" role="img" aria-label="최근 평점 ' + L.map(function (v) { return n1(v, 1); }).join(', ') + '"><polyline points="' + L.map(function (v, i) { return (i * 98 / (L.length - 1) + 1).toFixed(1) + ',' + (10 - (v - m) / h * 8).toFixed(1); }).join(' ') + '"/></svg>';
  }
  // 최근 5경기 평균과 시즌 평균의 차이. 세 경기부터 말해요
  function trend(d, p) { var L = (rates(d)[clean(p.name)] || []).slice(-8), five = L.slice(-5); if (five.length < 3 || !(+p.rating > 0)) return { L: L, v: null }; var a = five.reduce(function (s, v) { return s + v; }, 0) / five.length; return { L: L, a: a, v: Math.round((a - p.rating) * 10) / 10 }; }
  var gap = function (v) { return v == null ? '<i class="dtm-n">–</i>' : v > 0 ? '<i class="g">▲' + n1(v, 1) + '</i>' : v < 0 ? '<i class="r">▼' + n1(-v, 1) + '</i>' : '<i class="m">0.0</i>'; };
  var sq = function (f) { return '<span class="dtm-f" title="최근 경기, 오른쪽이 가장 최근">' + f.split('').map(function (c) { return '<i class="' + c + '"></i>'; }).join('') + '</span>'; };

  // ── 홈 ──
  function nextUp(H) {
    var d = H.d, K = H.K, nx = H.nx, b = '', o = null;
    var dd = H.st === 'next' ? H.big.join('') : H.st === 'live' ? '진행 중' : '';
    if (H.st === 'live') b = '<p class="dtm-big">' + H.big.join('') + '</p>';
    else if (H.st === 'next') {
      if (nx.league !== false && H.or) o = K.odds(nx);
      var mt = (nx.meetings || [])[0], F = H.or ? K.form(H.or).f : '', fact = [];
      if (mt && mt.gf != null) fact.push('지난 맞대결 <b class="' + (mt.res === 'W' ? 'g' : mt.res === 'L' ? 'r' : '') + '">' + mt.gf + '-' + mt.ga + ' ' + (RES[mt.res] || '') + '</b>');
      if (o && o.score) fact.push('많이 나올 점수 <b>' + esc(o.score) + '</b>');
      if (H.win) fact.push(esc(H.win).replace(/(\d+위(?:까지)?|\d+점 차)$/, '<b class="g">$1</b>'));
      b = (o ? '<ul class="dtm-o">' + [['승', o.win, 'g'], ['무', o.draw, 'm'], ['패', o.loss, 'r']].map(function (x) { var v = Math.round(x[1] * 100); return '<li><b>' + x[0] + '</b><span><i class="' + x[2] + '" style="width:' + v + '%"></i></span><strong>' + v + '%</strong></li>'; }).join('') + '</ul>' : '<p class="dtm-big">' + dd + '</p>' + (F ? '<p class="dtm-w">상대 최근 경기 ' + sq(F) + '</p>' : ''))
        + (fact.length ? '<p class="dtm-t">' + fact.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</p>' : '');
    } else b = H.me ? '<p class="dtm-big">' + H.me.points + '<small>승점</small></p>' : '';
    var sub = H.st === 'next' ? H.dt + (H.or && H.or.played ? ', ' + H.or.pos + '위' : '') : H.dt;
    return sheet('dtm-nx', H.st === 'live' ? '지금 경기' : H.st === 'end' ? '시즌 끝' : '다음 경기', [H.comp && H.st !== 'end' ? esc(H.comp) : '', dd ? '<b>' + dd + '</b>' : ''].filter(Boolean).join(' '), '<div class="dtm-v">' + (H.opp ? crest(d, K, H.opp, 'big') : '') + '<div><h3>' + esc(H.opp || H.title) + '</h3><p>' + esc(sub) + '</p></div>' + btns(H) + '</div>' + b);
  }
  function rankFlow(H) {
    var d = H.d, me = H.me, A = (d.chart && d.chart.rounds || []).filter(function (r) { return r && OK(r.round) && OK(r.pos); }).map(function (r) { return { x: +r.round, y: +r.pos }; }), unit = 'R', go = 'data-v6tab="trend"', t = '리그 순위 흐름', now = '';
    if (me && +me.played && A.length && +me.played > A[A.length - 1].x && +me.played - A[A.length - 1].x < 3) A.push({ x: +me.played, y: +me.pos });
    A = A.slice(-15);
    if (A.length < 2) {   // 시즌 초: 지난 시즌들의 순위로 그려요
      A = (d.seasonLines || []).filter(function (s) { return s && OK(s.pos) && !(s.current && me && !+me.played); }).slice(-8).map(function (s, i) { return { x: i, y: +s.pos, n: String(s.season || '').replace(/^20/, '') }; }); unit = ''; t = '시즌별 리그 순위'; go = 'data-v6tab="career"';
      if (A.length < 2) return sheet('dtm-rk', '리그 순위 흐름', '', '<p class="cpe">두 경기를 치르면 순위가 선으로 그려져요.</p>');
    } else { var left = d.status && d.status.remaining, pc = null; try { pc = me && H.st !== 'end' && OK(left) && +left > 0 ? H.K.pace(d, +me.points, +me.played, +left) : null; } catch (e) { } now = '최근 ' + A.length + '경기, 지금 <b>' + (me && +me.played ? me.pos : A[A.length - 1].y) + '위</b>' + (pc ? ', 이 속도면 ' + pc + '점' : ''); }
    var lo = Math.min.apply(0, A.map(function (a) { return a.y; })), hi = Math.max.apply(0, A.map(function (a) { return a.y; })); lo = Math.max(1, lo - 1); hi = Math.max(hi + 1, lo + 4);
    var X = function (a) { return 100 * (a.x - A[0].x) / (A[A.length - 1].x - A[0].x || 1); }, Yy = function (v) { return 100 * (v - lo) / (hi - lo); }, st = Math.max(1, Math.round((hi - lo) / 4)), g = '', i, xs = Math.max(1, Math.ceil(A.length / 7));
    for (i = lo; i <= hi; i += st) g += '<u style="top:' + Yy(i).toFixed(1) + '%"><i>' + i + '위</i></u>';
    return sheet('dtm-rk', t, now, '<div class="dtm-g"><div>' + g + '<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="' + A.map(function (a) { return a.y + '위'; }).join(', ') + '"><polyline points="' + A.map(function (a) { return X(a).toFixed(2) + ',' + Yy(a.y).toFixed(2); }).join(' ') + '"/></svg>'
      + A.map(function (a, k) { var e = k === A.length - 1; return '<s class="' + (e ? 'e' : '') + '" style="left:' + X(a).toFixed(2) + '%;top:' + Yy(a.y).toFixed(2) + '%"></s>' + (e || k % xs === 0 && A.length - 1 - k >= xs * .6 ? '<em style="left:' + X(a).toFixed(2) + '%">' + (a.n || a.x + unit) + '</em>' : ''); }).join('') + '</div></div>', go);
  }
  function board(H, n) {
    var T = H.T, me = H.me; if (!T.length) return ''; n = Math.min(n, T.length); var at = me ? T.indexOf(me) : 0, a = Math.max(0, Math.min(T.length - n, at - Math.floor(n * .6)));
    return sheet('dtm-tb', '순위표', played(H), '<div class="dtm-l">' + T.slice(a, a + n).map(function (r) { var f = H.K.form(r).f, z = H.K.zone(r.zone); return '<p class="' + (r.mine ? 'me' : '') + ' z-' + esc(r.zone || 'no') + '"' + (z ? ' title="' + esc(z) + '"' : '') + '><strong>' + r.pos + '</strong>' + crest(H.d, H.K, r.team) + '<b>' + esc(r.team) + '</b>' + (f ? sq(f) : '') + '<strong class="d">' + sign(+r.gd || 0) + '</strong><strong class="p">' + r.points + '</strong></p>'; }).join('') + '</div>', tblGo);
  }
  function man1(H, p, x) { return '<button type="button" ' + open(p) + ' title="' + esc(clean(p.name)) + '"><b>' + esc(last(p.name)) + '</b><small>' + esc(short(p.pos)) + '</small>' + x + '</button>'; }
  function movers(H) {
    var d = H.d, R = H.R.map(function (p) { return { p: p, t: trend(d, p) }; }).filter(function (x) { return x.t.v != null && x.t.v !== 0; }), line = function (x) { return man1(H, x.p, spark(x.t.L, x.t.v > 0) + '<strong>' + n1(x.t.a, 1) + '</strong>' + gap(x.t.v)); };
    var up = R.filter(function (x) { return x.t.v > 0; }).sort(function (a, b) { return b.t.v - a.t.v; }).slice(0, 6), dn = R.filter(function (x) { return x.t.v < 0; }).sort(function (a, b) { return a.t.v - b.t.v; }).slice(0, up.length < 6 ? 10 - up.length : 4);
    if (up.length + dn.length >= 4) return sheet('dtm-fm', up.length ? '폼이 오른 선수' : '폼이 내린 선수', '최근 5경기 평점', '<div class="dtm-l">' + up.map(line).join('') + (up.length && dn.length ? '<h2><b>폼이 내린 선수</b></h2>' : '') + dn.map(line).join('') + '</div>', 'data-v6tab="stats"');
    var L = H.R.slice(0, 10); if (!L.length) { L = (d.squad || []).filter(function (p) { return p && p.name; }).slice(0, 10); return L.length ? sheet('dtm-fm one', '우리 선수', '', '<div class="dtm-l">' + L.map(function (p) { return man1(H, p, '<small class="w">' + (p.age ? p.age + '세' : '') + '</small><strong></strong>'); }).join('') + '</div>', 'data-v6tab="squad@now"') : ''; }
    var mx = Math.max.apply(0, L.map(function (p) { return +p.minutes || 1; }));
    return sheet('dtm-fm', '평점 높은 선수', '막대는 출전 시간', '<div class="dtm-l">' + L.map(function (p) { return man1(H, p, '<span class="dtm-br"><i style="width:' + Math.round((+p.minutes || 0) / mx * 100) + '%"></i></span><strong>' + n1(p.rating, 1) + '</strong><i class="m">' + (p.goals ? p.goals + '골' : p.assists ? p.assists + '도움' : p.apps + '경기') + '</i>'); }).join('') + '</div>', 'data-v6tab="stats"');
  }
  function wire(H) {   // 오늘 볼 것, 부상, 약속, 신문, 일정을 한 줄씩. 실제로 읽은 것만 적어요
    var d = H.d, L = [], add = function (k, c, t, s, go) { if (t && L.length < 10) L.push('<button type="button" ' + go + ' title="' + esc(t + (s ? ', ' + s : '')) + '"><small class="' + c + '">' + k + '</small><b>' + esc(t) + '</b>' + (s ? '<em>' + esc(s) + '</em>' : '') + '</button>'); }, seen = {};
    H.K.rows.slice(0, 5).forEach(function (r) { var p = String(r.t).split(' · '); seen[p[0].split(' ')[0]] = 1; add(r.lv === 'bad' ? '급함' : '확인', r.lv === 'bad' ? 'r' : 'a', p[0], p.slice(1).join(', '), 'data-bfall="1"'); });
    if (!H.K.rows.length) { var tip = H.K.tip(); add('비서', 'a', tip || '급한 일이 없어요', '', 'data-bfall="1"'); }
    (d.injuries || []).filter(function (i) { return i && i.player && !seen[last(i.player)]; }).slice(0, 2).forEach(function (i) { add('부상', 'r', last(i.player) + ' ' + (i.what || ''), i.duration || '', 'data-pid="' + esc(i.player) + '"'); });
    (d.news || []).slice(0, 3).forEach(function (n) { add('신문', 'y', n && n.title, n && n.text || '', 'data-v6tab="story"'); });
    (d.promises || []).filter(function (p) { return p && p.ongoing; }).slice(0, 1).forEach(function (p) { add('약속', 'g', p.title, p.daysLeft != null ? p.daysLeft + '일 남음' : '', 'data-v6tab="squad@now"'); });
    H.L.slice(H.st === 'next' ? 1 : 0, 6).forEach(function (g) { var D = day(g.date), r = row(H.T, g.opp); if (g.opp) add('일정', 'm', clean(g.opp) + (g.home == null ? '' : g.home ? ', 홈' : ', 원정'), (D ? D.m + '월 ' + D.d + '일' : '') + (r && r.played ? ', ' + r.pos + '위' : ''), 'data-v6tab="matches"'); });
    return sheet('dtm-nw', '오늘 볼 것과 소식', H.K.rows.length ? '할 일 ' + H.K.rows.length + '건' : '', '<div class="dtm-l">' + L.join('') + '</div>', 'data-bfall="1"');
  }
  function foot(H) {
    var R = (H.d.recent || []).filter(function (g) { return g && g.opp && g.gf != null; }).slice(0, 5);
    return '<footer class="dtm-ft"><b class="a">지난 경기</b>' + (R.length ? R.map(function (g) { var rec = H.K.lastRec(g); return '<button type="button" ' + (rec && rec.id ? 'data-mcsel="' + esc(rec.id) + '"' : 'data-v6tab="matches"') + '>' + esc(clean(g.opp)) + ' <b class="' + (g.res === 'W' ? 'g' : g.res === 'L' ? 'r' : 'm') + '">' + g.gf + '-' + g.ga + ' ' + (RES[g.res] || '') + '</b></button>'; }).join('') : '<span>아직 치른 경기가 없어요</span>') + money(H.d) + '</footer>';
  }
  TH.home = function (H) { return '<div class="dtm-h">' + nextUp(H) + rankFlow(H) + (board(H, 12) || sheet('dtm-tb', '순위표', '', '<p class="cpe">개막하면 순위표가 채워져요.</p>', tblGo)) + movers(H) + wire(H) + '</div>' + foot(H); };

  // ── 선수단: 표 하나. 머리를 누르면 그 순서로 서요 ──
  var AT = [['속도', 'Pace'], ['결정', 'Finishing'], ['패스', 'Passing'], ['드리블', 'Dribbling'], ['수비', 'Tackling'], ['몸', 'Strength']], GK = { Finishing: 1, Dribbling: 1, Tackling: 1 };
  var COL = [['번호', 'number', 1], ['선수', 'name', 1], ['자리', 'pos', 1], ['경기', 'apps'], ['평점', 'rating'], ['최근 8경기', '', 0, 'l'], ['변화', 'dif'], ['골', 'goals'], ['도움', 'assists'], ['뛴 시간', 'minutes', 0, 'l']];
  var keep = function (p) { return !!p.keeper || short(Q.K.pos(p)) === 'GK'; }, av = function (p, k) { var v = p.attrs && p.attrs[k]; return OK(v) && !(GK[k] && keep(p)) ? Math.round(v) : null; };
  function val(p, k) { if (k === 'name') return clean(p.name); if (k === 'pos') return 'GKLBCRMWST'.indexOf(short(Q.K.pos(p)).charAt(0)) + line(short(Q.K.pos(p))) * 100; if (k === 'dif') return trend(Q.d, p).v; if (/^[A-Z]/.test(k)) return av(p, k); var v = p[k]; return OK(v) && !(k === 'rating' && !(+p.apps > 0)) ? +v : null; }
  function sorted() { var c = COL.filter(function (x) { return x[1] === SORT; })[0], up = c && c[2]; return Q.K.players.map(function (p, i) { return [p, val(p, SORT), i]; }).sort(function (a, b) { if (a[1] == null || b[1] == null) return (a[1] == null) - (b[1] == null) || a[2] - b[2]; var r = typeof a[1] === 'string' ? a[1].localeCompare(b[1], 'ko') : a[1] - b[1]; return (up ? r : -r) || a[2] - b[2]; }).map(function (z) { return z[0]; }); }
  TH.squad = function (Q) {
    var P = sorted(), many = P.length > 24 && !ALL, mx = P.reduce(function (m, p) { return Math.max(m, +p.minutes || 0); }, 1), has = P.some(function (p) { return trend(Q.d, p).L.length > 1; }), at = P.some(function (p) { return p.attrs && OK(p.attrs.Pace); }), hurt = {}, C = COL.filter(function (c) { return has || c[0] !== '최근 8경기' && c[1] !== 'dif'; });
    Q.hurt.forEach(function (h) { hurt[h[0].name] = h[1]; });
    var head = C.concat(at ? AT : []).map(function (c) { return '<th class="' + (c[3] || c[1] === 'name' ? 'l' : '') + '"' + (c[1] === SORT ? ' aria-sort="' + (c[2] === 1 ? 'ascending' : 'descending') + '"' : '') + '>' + (c[1] ? '<button type="button" data-dtmsort="' + c[1] + '">' + c[0] + (c[1] === SORT ? c[2] === 1 ? ' ▲' : ' ▼' : '') + '</button>' : c[0]) + '</th>'; }).join('');
    var end = P.filter(function (p) { var D = String(p.contract || '').slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(D) || !Q.d.gameDate) return false; var n = Y.daysBetween ? Y.daysBetween(String(Q.d.gameDate).slice(0, 10), D) : null; return n != null && n >= 0 && n <= 365; }), few = P.filter(function (p) { return !p.injured && (+p.minutes || 0) < mx * .15; });
    var some = function (L) { return L.slice(0, 3).map(function (p) { return esc(last(p.name)); }).join(', ') + (L.length > 3 ? ' 외 ' + (L.length - 3) + '명' : ''); }, F = [];
    if (Q.hurt.length) F.push('부상 <b class="r">' + some(Q.hurt.map(function (h) { return h[0]; })) + '</b>'); if (end.length) F.push('계약 1년 안 <b class="a">' + some(end) + '</b>'); if (few.length && mx > 400) F.push('출전이 적은 선수 <b>' + some(few) + '</b>');
    return '<section class="dtm-b dtm-sq"><h2><b>선수단</b><small>' + P.length + '명, 팀 평균 평점 <b>' + Q.avg + '</b>' + (Q.form ? ', ' + esc(Q.form) : '') + '</small></h2><table' + (has ? '' : ' class="nos"') + '><thead><tr>' + head + '</tr></thead><tbody>' + (many ? P.slice(0, 22) : P).map(function (p) {
      var t = trend(Q.d, p), s = p.sts && p.sts[0], inj = p.injured, r = +p.rating > 0 && +p.apps > 0;
      return '<tr class="' + (inj ? 'x' : '') + '" ' + open(p) + '>' + C.map(function (c) {
        var k = c[1]; if (k === 'number') return '<td class="n a">' + (p.number || '') + '</td>'; if (k === 'name') return '<td class="l"><button type="button" ' + open(p) + '>' + esc(clean(p.name)) + '</button>' + (s && !inj ? '<s class="' + s[1] + '" title="' + esc(s[2]) + '">' + esc(s[0]) + '</s>' : '') + '</td>'; if (k === 'pos') return '<td class="m">' + esc(short(Q.K.pos(p))) + '</td>';
        if (k === 'rating') return '<td class="n big">' + (r ? n1(p.rating, 1) : '–') + '</td>'; if (!k) return '<td class="l">' + spark(t.L, !(t.v < 0)) + '</td>'; if (k === 'dif') return '<td class="n">' + gap(t.v) + '</td>';
        if (k === 'minutes') return '<td class="l">' + (inj ? '<b class="r">부상 ' + (hurt[p.name] || '') + '</b>' : '<span class="dtm-br" title="' + (+p.minutes || 0).toLocaleString('ko-KR') + '분"><i style="width:' + Math.round((+p.minutes || 0) / mx * 100) + '%"></i></span>') + '</td>'; return '<td' + (+p[k] ? '' : ' class="m"') + '>' + (p[k] || 0) + '</td>';
      }).join('') + (at ? AT.map(function (a) { var v = av(p, a[1]); return '<td class="n"><u class="' + (v == null ? 'm' : v >= 15 ? 'hi' : v >= 12 ? 'g' : v < 9 ? 'm' : '') + '">' + (v == null ? '–' : v) + '</u></td>'; }).join('') : '') + '</tr>';
    }).join('') + '</tbody></table>' + (P.length > 24 ? '<button type="button" class="dtm-m" data-dtmall="1">' + (many ? '나머지 ' + (P.length - 22) + '명 보기' : '접기') + '</button>' : '') + '</section>' + (F.length ? '<footer class="dtm-ft"><b class="a">오늘 확인</b>' + F.map(function (f) { return '<span>' + f + '</span>'; }).join('') + '</footer>' : '');
  };
  TH.big = function () { return ''; };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.cpq [data-dtmsort],.cpq [data-dtmall]'), w; if (!b || !Q || !(w = b.closest('.cpq'))) return; e.preventDefault(); e.stopPropagation();
    var k = b.getAttribute('data-dtmsort'); if (k) SORT = k; else ALL = !ALL; w.innerHTML = TH.squad(Q); var f = w.querySelector(k ? '[data-dtmsort="' + k + '"]' : '[data-dtmall]'); if (f) f.focus({ preventScroll: true });
  }, true);

  // ── 경기 중 ──
  function shots(V) {   // 3분마다 늘어난 슈팅 수: 위가 우리, 아래가 상대
    var P = V.P.L.pts || [], A = [], B = [], i; for (i = 0; i < 30; i++) { A.push(0); B.push(0); }
    for (i = 0; i < P.length; i++) { var q = P[i], o = P[i - 1] || {}, k = Math.max(0, Math.min(29, Math.floor(((q.t || 0) - .01) / 3))), h = Math.max(0, (q.hh || 0) - (o.hh || 0)), a = Math.max(0, (q.ah || 0) - (o.ah || 0)); A[k] += V.mh ? h : a; B[k] += V.mh ? a : h; }
    var mx = Math.max(2, Math.max.apply(0, A.concat(B))); return P.length < 3 ? '' : '<div class="dtm-sh" role="img" aria-label="3분마다 슈팅 수, 위가 우리">' + A.map(function (v, i) { return '<i><b style="height:' + v / mx * 100 + '%"></b><u style="height:' + B[i] / mx * 100 + '%"></u></i>'; }).join('') + V.goals.map(function (g) { return '<em class="' + (g.us ? '' : 'o') + '" style="left:' + Math.min(99, g.t / .9).toFixed(1) + '%" title="' + esc(g.who) + ' ' + g.t + '분"></em>'; }).join('') + '</div>';
  }
  TH.live = function (V) {
    var m = V.m, sc = function (h) { var S = h ? m.hStats : m.aStats, v = S && S.TotalShots; return OK(v) ? +v : null; }, u = sc(V.mh), o = sc(!V.mh);
    var side = function (h) { return '<div class="' + (h ? 'h' : 'w') + (h === V.mh ? ' us' : '') + '">' + crest(V.d, V.K, h ? V.h : V.a, 'big') + '<p><b>' + esc(h ? V.h : V.a) + '</b><small>' + (V.list(h) || '&nbsp;') + '</small></p></div>'; };
    var G = V.goals.slice().reverse(), sh = shots(V), N = V.now, a = N ? Math.max(0, Math.min(N.T.length - 5, N.T.map(function (r) { return !!r.mine; }).indexOf(true) - 2)) : 0;
    return '<div class="dtm-lv"><header>' + side(true) + '<strong>' + V.hs + '<i>:</i>' + V.as + '</strong>' + side(false) + '<span><b>' + (V.clock ? V.clock.replace('\'', '분') : V.per) + '</b>' + (V.clock ? '<small>' + V.per + '</small>' : '') + '</span></header><div class="dtm-lg' + (N ? '' : ' two') + '">'
      + sheet('dtm-l1', '슈팅', '3분마다, 위가 우리', '<div class="dtm-tw">' + (u != null ? '<strong class="a">' + u + '</strong>' : '') + (sh || '<p class="cpe">기록이 조금 더 모이면 막대가 서요.</p>') + (o != null ? '<strong>' + o + '</strong>' : '') + '</div>')
      + sheet('dtm-l3', '득점 기록', G.length ? G.length + '골' : '', G.length ? '<div class="dtm-l">' + G.slice(0, 5).map(function (g) { return '<p class="' + (g.us ? '' : 'o') + '"><strong>' + g.t + '분</strong><b>' + esc(g.who) + '</b><small>' + (g.og ? '자책골' : g.n ? '시즌 ' + g.n + '호' : g.us ? '우리 골' : '상대 골') + '</small></p>'; }).join('') + '</div>' : '<p class="cpe">아직 골이 없어요.</p>')
      + (N ? sheet('dtm-l3', '이대로 끝나면', V.co, '<div class="dtm-l">' + N.T.slice(a, a + 5).map(function (r) { return '<p class="' + (r.mine ? 'me' : '') + '"><strong>' + r.pos + '</strong><b>' + esc(r.team) + '</b><strong class="p">' + r.points + '</strong></p>'; }).join('') + '</div>') : '')
      + '</div></div>';
  };
