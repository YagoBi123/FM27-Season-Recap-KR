/* Yagobi v5.17.2 — 시즌 날씨 · 시즌 흐름 popups (jacob: "얘들 누르면 팝업이 떴으면 해 자세히").
   날씨: month by month, each month's games, goals for/against, the month's top scorer and best player, key moments.
   흐름: a big round-by-round league position chart; hover a round for the opponent, score and the move; biggest
   rise and fall, time at the top. Built from Yagobi's own records (match log, per-game ratings) and the season chart. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;

  function wxKind(w, dr, l) {
    var n = w + dr + l, ppg = n ? (w * 3 + dr) / n : 0;
    if (n >= 2 && w === n) return ['🌈', '전승', 'p'];
    if (n >= 2 && l === n) return ['🌪️', '전패', 'x'];
    if (n >= 2 && w === 0) return ['🌫️', '무승', 'b'];
    if (n >= 3 && l === 0) return [ppg >= 2 ? '☀️' : '🌤️', '무패', 'g'];
    return ppg >= 2.2 ? ['☀️', '맑음', 'g'] : ppg >= 1.7 ? ['🌤️', '대체로 맑음', 'g'] : ppg >= 1.3 ? ['⛅', '구름 조금', 'm'] : ppg >= 1 ? ['☁️', '흐림', 'm'] : ppg >= 0.6 ? ['🌧️', '비', 'b'] : ['⛈️', '폭풍우', 'x'];
  }
  function games(d) { var g = []; try { g = Y.seasonGames(d).filter(function (m) { return m.date && m.res; }); } catch (e) { } return g.slice().sort(function (a, b) { return a.date.localeCompare(b.date); }); }
  function perfGames(d) { var P = { games: [] }; try { P = Y.perfAll(d) || P; } catch (e) { } var s = {}; (P.games || []).forEach(function (g) { if (g && g.date) s[g.date + '|' + g.opp] = g; }); return s; }
  function resTxt(r) { return r === 'W' ? '승' : r === 'L' ? '패' : '무'; }
  function logoOf(d, team) { var r = (d.table || []).filter(function (x) { return x.team === team; })[0]; return r && r.logo != null ? Y.clubLogo(r.logo) : '<i class="logo"></i>'; }
  function shell(title, sub, body, cls) {
    var old = document.querySelector('.sp-ov'); if (old) old.remove();
    var ov = document.createElement('div'); ov.className = 'tw-ov sp-ov';
    ov.innerHTML = '<div class="tw-box sp-box ' + (cls || '') + '"><button type="button" class="tw-x" aria-label="닫기">✕</button><h2>' + title + '</h2><p class="sp-sub">' + sub + '</p><div class="sp-body">' + body + '</div></div>';
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', key); }, key = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.tw-x')) close(); });
    return ov;
  }

  // ── 시즌 날씨 ──
  function months(d) {
    var M = {}, order = [], PG = perfGames(d);
    games(d).forEach(function (g) { var k = g.date.slice(0, 7); if (!M[k]) { M[k] = { k: k, list: [], w: 0, d: 0, l: 0, gf: 0, ga: 0, cs: 0 }; order.push(k); } var m = M[k]; m.list.push(g); m[g.res === 'W' ? 'w' : g.res === 'L' ? 'l' : 'd']++; m.gf += +g.gf || 0; m.ga += +g.ga || 0; if ((+g.ga || 0) === 0) m.cs++; g._p = PG[g.date + '|' + g.opp] || null; });
    return order.sort().map(function (k) { return M[k]; });
  }
  function monthDetail(d, m) {
    var n = m.list.length, kd = wxKind(m.w, m.d, m.l), pp = n ? (m.w * 3 + m.d) / n : 0;
    var P = {}; m.list.forEach(function (g) { (g._p && g._p.ps || []).forEach(function (x) { var q = P[x.n] = P[x.n] || { n: x.n, id: x.id, g: 0, a: 0, r: 0, rn: 0, gp: 0 }; q.g += x.g || 0; q.a += x.a || 0; q.gp++; if (x.r) { q.r += x.r; q.rn++; } }); });
    var L = Object.keys(P).map(function (k) { return P[k]; });
    var scorer = L.filter(function (x) { return x.g > 0; }).sort(function (a, b) { return (b.g - a.g) || (b.a - a.a); })[0];
    var maker = L.filter(function (x) { return x.a > 0; }).sort(function (a, b) { return (b.a - a.a) || (b.g - a.g); })[0];
    var minG = Math.min(2, n), best = L.filter(function (x) { return x.rn >= minG; }).sort(function (a, b) { return b.r / b.rn - a.r / a.rn; })[0];
    var person = function (x, lab, val) { return x ? '<div class="sp-man">' + Y.faceHtml(x.id, x.n, 'face sm') + '<span><small>' + lab + '</small><b>' + esc(x.n) + '</b><em>' + val + '</em></span></div>' : ''; };
    var big = m.list.filter(function (g) { return g.res === 'W'; }).sort(function (a, b) { return (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; })[0];
    var hurt = m.list.filter(function (g) { return g.res === 'L'; }).sort(function (a, b) { return (b.ga - b.gf) - (a.ga - a.gf); })[0];
    var run = 0, bestRun = 0; m.list.forEach(function (g) { run = g.res === 'W' ? run + 1 : 0; if (run > bestRun) bestRun = run; });
    var mom = [];
    if (big) mom.push(['🎉', '가장 큰 승리', big.gf + '-' + big.ga + ' ' + big.opp]);
    if (hurt) mom.push(['💔', '가장 아픈 패배', hurt.gf + '-' + hurt.ga + ' ' + hurt.opp]);
    if (bestRun >= 2) mom.push(['🔥', '연승', bestRun + '연승']);
    if (m.cs) mom.push(['🧤', '무실점', m.cs + '경기']);
    var rows = m.list.map(function (g) {
      var top = (g._p && g._p.ps || []).filter(function (x) { return x.r; }).sort(function (a, b) { return b.r - a.r; })[0];
      var sc = (g._p && g._p.ps || []).filter(function (x) { return x.g; }).map(function (x) { return Y.lastName(x.n) + (x.g > 1 ? ' ×' + x.g : ''); }).join(', ');
      return '<div class="sp-g ' + g.res + '"><em>' + (+g.date.slice(8)) + '일</em><i class="ha">' + (g.home ? '홈' : '원정') + '</i>' + logoOf(d, g.opp) + '<span class="op"><b>' + esc(g.opp) + '</b><small>' + esc(g.comp || '') + (sc ? ' · ⚽ ' + esc(sc) : '') + '</small></span><strong class="r ' + g.res + '">' + (+g.gf || 0) + '-' + (+g.ga || 0) + '<u>' + resTxt(g.res) + '</u></strong>' + (top ? '<span class="mvp" title="이 경기 최고 평점">⭐ ' + esc(Y.lastName(top.n)) + ' <b>' + Y.num(top.r, 1) + '</b></span>' : '<span class="mvp"></span>') + '</div>';
    }).join('');
    return '<div class="sp-mh"><div class="sp-wx k' + kd[2] + '"><i>' + (window.YG && YG.wxIc ? YG.wxIc(kd[0]) : kd[0]) + '</i><b>' + (+m.k.slice(5)) + '월</b><small>' + kd[1] + '</small></div>'
      + '<div class="sp-kp"><span><small>성적</small><b>' + m.w + '승 ' + m.d + '무 ' + m.l + '패</b></span><span><small>경기당 승점</small><b>' + Y.num(pp, 2) + '</b></span><span><small>득점</small><b>' + m.gf + '</b></span><span><small>실점</small><b>' + m.ga + '</b></span><span><small>무실점</small><b>' + m.cs + '</b></span></div></div>'
      + '<div class="sp-men">' + person(best, '⭐ 이달의 선수', '평균 평점 ' + (best ? Y.num(best.r / best.rn, 2) + ' · ' + best.rn + '경기' : '')) + person(scorer, '⚽ 이달의 득점', scorer ? scorer.g + '골' + (scorer.a ? ' ' + scorer.a + '도움' : '') : '') + person(maker && (!scorer || maker.n !== scorer.n) ? maker : null, '👟 이달의 도움', maker ? maker.a + '도움' : '') + (!best && !scorer ? '<p class="sp-none">야고비가 경기마다 선수 기록을 모으면 이달의 선수가 나와요.</p>' : '') + '</div>'
      + (mom.length ? '<div class="sp-mom">' + mom.map(function (x) { return '<span><i>' + x[0] + '</i><small>' + x[1] + '</small><b>' + esc(x[2]) + '</b></span>'; }).join('') + '</div>' : '')
      + '<h4 class="sp-h">경기 ' + n + '개</h4><div class="sp-gs">' + rows + '</div>';
  }
  function openWx(d, pick) {
    d = d || Y.state.data; var M = months(d); if (!M.length) return;
    var cur = M.filter(function (m) { return m.k === pick; })[0] || M.filter(function (m) { return d.gameDate && m.k === d.gameDate.slice(0, 7); })[0] || M[M.length - 1];
    var tot = M.reduce(function (t, m) { t.w += m.w; t.d += m.d; t.l += m.l; t.gf += m.gf; t.ga += m.ga; return t; }, { w: 0, d: 0, l: 0, gf: 0, ga: 0 });
    var tabs = function (sel) { return '<div class="sp-tabs">' + M.map(function (m) { var kd = wxKind(m.w, m.d, m.l), n = m.w + m.d + m.l; return '<button type="button" class="sp-t k' + kd[2] + (m.k === sel ? ' on' : '') + '" data-spm="' + m.k + '"><i>' + (window.YG && YG.wxIc ? YG.wxIc(kd[0]) : kd[0]) + '</i><b>' + (+m.k.slice(5)) + '월</b><small>' + m.w + '-' + m.d + '-' + m.l + '</small><u><u style="width:' + Math.round((m.w * 3 + m.d) / Math.max(1, n) / 3 * 100) + '%"></u></u></button>'; }).join('') + '</div>'; };
    var ov = shell('🌤️ 시즌 날씨', '시즌 전체 ' + tot.w + '승 ' + tot.d + '무 ' + tot.l + '패 · 득점 ' + tot.gf + ' · 실점 ' + tot.ga + ' · 달을 누르면 바뀌어요', tabs(cur.k) + '<div class="sp-md">' + monthDetail(d, cur) + '</div>', 'wx');
    ov.addEventListener('click', function (e) { var b = e.target.closest('[data-spm]'); if (!b) return; var m = M.filter(function (x) { return x.k === b.getAttribute('data-spm'); })[0]; if (!m) return; ov.querySelectorAll('.sp-t').forEach(function (t) { t.classList.toggle('on', t === b); }); ov.querySelector('.sp-md').innerHTML = monthDetail(d, m); });
  }

  // ── 시즌 흐름 ──
  function rounds(d) {
    var c = d.chart || {}, rs = (c.rounds || []).filter(function (r) { return r && r.pos != null; });
    // League games from Yagobi's log, lined up with the rounds from the latest backwards (a game only sticks when the result agrees).
    var G = games(d), cnt = {}; G.forEach(function (g) { if (g.comp) cnt[g.comp] = (cnt[g.comp] || 0) + 1; });
    var lg = d.status && d.status.division && cnt[d.status.division] ? d.status.division : Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
    var L = G.filter(function (g) { return g.comp === lg; }), off = rs.length - L.length, bestN = -1;
    // The log may miss games (days Yagobi was closed) or hold extra ones: take the shift where most results agree, the latest first.
    for (var o = rs.length - L.length - 3; o <= rs.length; o++) { var hit = 0; rs.forEach(function (r, i) { var g = L[i - o]; if (g && g.res === r.res) hit++; }); if (hit > bestN || (hit === bestN && Math.abs(o - (rs.length - L.length)) < Math.abs(off - (rs.length - L.length)))) { bestN = hit; off = o; } }
    return rs.map(function (r, i) { var g = L[i - off]; return { round: r.round, pos: r.pos, res: r.res, points: r.points, g: g && g.res === r.res ? g : null }; });
  }
  function openFlow(d) {
    d = d || Y.state.data; var R = rounds(d); if (R.length < 2) return;
    var teams = Math.max(2, (d.chart && d.chart.teams) || 20), n = Math.max(R.length, (d.chart && d.chart.length) || R.length), W = 820, H = 300, Lm = 40, Rm = 16, Tm = 14, Bm = 26;
    var x = function (r) { return Lm + (r - 1) / Math.max(1, n - 1) * (W - Lm - Rm); }, y = function (p) { return Tm + (p - 1) / Math.max(1, teams - 1) * (H - Tm - Bm); };
    var col = { W: 'var(--win)', D: 'var(--draw)', L: 'var(--loss)' };
    var grid = ''; for (var p = 1; p <= teams; p++) if (p === 1 || p % 5 === 0 || p === teams) grid += '<line x1="' + Lm + '" x2="' + (W - Rm) + '" y1="' + y(p).toFixed(1) + '" y2="' + y(p).toFixed(1) + '" class="sp-gl"/><text x="' + (Lm - 6) + '" y="' + (y(p) + 4).toFixed(1) + '" text-anchor="end" class="sp-ax">' + p + '위</text>';
    for (var r0 = 5; r0 <= n; r0 += 5) grid += '<text x="' + x(r0).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" class="sp-ax">' + r0 + 'R</text>';
    var bands = '<rect x="' + Lm + '" y="' + (y(1) - 6).toFixed(1) + '" width="' + (W - Lm - Rm) + '" height="' + (y(4) - y(1) + 12).toFixed(1) + '" class="sp-bt"/>' + (teams > 6 ? '<rect x="' + Lm + '" y="' + (y(teams - 2) - 6).toFixed(1) + '" width="' + (W - Lm - Rm) + '" height="' + (y(teams) - y(teams - 2) + 12).toFixed(1) + '" class="sp-bb"/>' : '');
    var line = R.map(function (r, i) { return (i ? 'L' : 'M') + x(r.round).toFixed(1) + ' ' + y(r.pos).toFixed(1); }).join(' ');
    var dots = R.map(function (r, i) { return '<circle cx="' + x(r.round).toFixed(1) + '" cy="' + y(r.pos).toFixed(1) + '" r="5" fill="' + (col[r.res] || 'var(--draw)') + '" data-spr="' + i + '" class="sp-dot"/>'; }).join('');
    var mv = R.map(function (r, i) { return i ? R[i - 1].pos - r.pos : 0; });
    var up = -1, dn = -1; mv.forEach(function (v, i) { if (v > 0 && (up < 0 || v > mv[up])) up = i; if (v < 0 && (dn < 0 || v < mv[dn])) dn = i; });
    var top = R.filter(function (r) { return r.pos === 1; }).length, best = Math.min.apply(null, R.map(function (r) { return r.pos; })), worst = Math.max.apply(null, R.map(function (r) { return r.pos; })), last = R[R.length - 1];
    var rTxt = function (i) { var r = R[i], g = r.g; return r.round + '라운드 · ' + (g ? (g.home ? '홈 ' : '원정 ') + g.opp + ' ' + g.gf + '-' + g.ga + ' ' + resTxt(g.res) : resTxt(r.res)) + ' · ' + r.pos + '위' + (mv[i] ? ' (' + (mv[i] > 0 ? '▲' : '▼') + Math.abs(mv[i]) + ')' : '') + (r.points != null ? ' · 승점 ' + r.points : ''); };
    var info = function (i) { var r = R[i], g = r.g; return '<b class="rd">' + r.round + 'R</b>' + (g ? logoOf(d, g.opp) + '<span><b>' + (g.home ? '홈 · ' : '원정 · ') + esc(g.opp) + '</b><small>' + esc(g.date) + '</small></span><strong class="r ' + g.res + '">' + g.gf + '-' + g.ga + '<u>' + resTxt(g.res) + '</u></strong>' : '<span><b>' + resTxt(r.res) + '</b><small>야고비가 상대를 기록하지 못한 라운드</small></span>') + '<em class="ps">' + r.pos + '위' + (mv[i] ? '<i class="' + (mv[i] > 0 ? 'up' : 'dn') + '">' + (mv[i] > 0 ? '▲' : '▼') + Math.abs(mv[i]) + '</i>' : '<i>–</i>') + '</em>' + (r.points != null ? '<small class="pt">승점 ' + r.points + '</small>' : ''); };
    var chip = function (ic, lab, val, i) { return '<span' + (i != null && i >= 0 ? ' data-spr="' + i + '"' : '') + '><i>' + ic + '</i><small>' + lab + '</small><b>' + val + '</b></span>'; };
    var body = '<div class="sp-kp">' + chip('📍', '지금', last.pos + '위') + chip('🏔️', '최고', best + '위') + chip('🕳️', '최저', worst + '위') + chip('👑', '1위로 보낸 라운드', top + '번')
      + (up >= 0 ? chip('🚀', '가장 크게 오른 날', R[up].round + 'R ▲' + mv[up], up) : '') + (dn >= 0 ? chip('📉', '가장 크게 떨어진 날', R[dn].round + 'R ▼' + (-mv[dn]), dn) : '') + '</div>'
      + '<div class="sp-chart"><svg viewBox="0 0 ' + W + ' ' + H + '">' + bands + grid + '<path d="' + line + '" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>' + dots + '<line class="sp-cur" x1="0" x2="0" y1="' + Tm + '" y2="' + (H - Bm) + '" style="display:none"/></svg></div>'
      + '<div class="sp-info">' + info(R.length - 1) + '</div>'
      + '<p class="sp-key"><span><i class="k W"></i>승</span><span><i class="k D"></i>무</span><span><i class="k L"></i>패</span><span><i class="k bt"></i>상위 4위</span><span><i class="k bb"></i>강등권</span> · 점에 마우스를 올리면 그 라운드</p>'
      + '<div class="sp-rs">' + R.map(function (r, i) { return '<i class="' + r.res + '" data-spr="' + i + '" title="' + esc(rTxt(i)) + '">' + r.pos + '</i>'; }).join('') + '</div>';
    var ov = shell('📈 시즌 흐름', '라운드별 리그 순위 · ' + R.length + '라운드 · 승점 ' + (last.points != null ? last.points : '–'), body, 'flow');
    var svg = ov.querySelector('svg'), cur = ov.querySelector('.sp-cur'), box = ov.querySelector('.sp-info');
    var show = function (i) { if (!(i >= 0)) return; box.innerHTML = info(i); cur.style.display = ''; cur.setAttribute('x1', x(R[i].round).toFixed(1)); cur.setAttribute('x2', x(R[i].round).toFixed(1)); ov.querySelectorAll('.sp-dot').forEach(function (c) { c.classList.toggle('on', +c.getAttribute('data-spr') === i); }); };
    ov.addEventListener('mouseover', function (e) { var t = e.target.closest && e.target.closest('[data-spr]'); if (t) show(+t.getAttribute('data-spr')); });
    svg.addEventListener('mousemove', function (e) { var bb = svg.getBoundingClientRect(), px = (e.clientX - bb.left) / bb.width * W, bi = 0, bd = 1e9; R.forEach(function (r, i) { var dd = Math.abs(x(r.round) - px); if (dd < bd) { bd = dd; bi = i; } }); show(bi); });
    show(R.length - 1);
  }
  Y.mods.season = { openWx: openWx, openFlow: openFlow, months: months, rounds: rounds };
})();
