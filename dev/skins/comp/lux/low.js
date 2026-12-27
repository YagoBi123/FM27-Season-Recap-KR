// 아래 칸 가운데 대회마다 다른 것. //#열쇠 는 LUX 의 둘째 값(칸 순서)에 쓰는 글자예요. 쓰는 테마에만 붙어요
//#k 팀 안의 득점 경쟁: 얼굴, 골과 도움 막대 (라리가)
  LOW.k = function (H) {
    var P = (H.d.squad || []).filter(function (p) { return p && p.name && (+p.goals || 0) + (+p.assists || 0) > 0; }).sort(function (a, b) { return (b.goals || 0) - (a.goals || 0) || (b.assists || 0) - (a.assists || 0) || (+b.rating || 0) - (+a.rating || 0); }).slice(0, 5 + H.xr);
    if (P.length < 3) return cxStars(H); var mx = P.reduce(function (m, p) { return Math.max(m, (+p.goals || 0) + (+p.assists || 0)); }, 1), w = function (v) { return ((+v || 0) / mx * 100).toFixed(1) + '%'; };
    return panel('cx-rk', '골과 도움', '<ul>' + P.map(function (p) { return '<li><button type="button" ' + open(p) + '><i>' + face(p) + '</i><b title="' + esc(clean(p.name)) + '">' + esc(last(p.name)) + '</b><u><s style="width:' + w(p.goals) + '"></s><s class="a" style="width:' + w(p.assists) + '"></s></u><strong>' + (p.goals || 0) + '</strong><em>' + (p.assists || 0) + '</em></button></li>'; }).join('') + '</ul>', 'data-v6tab="stats"', '골, 도움');
  };
//#p 자주 뛴 선발 11명을 경기장 그림 위에 (세리에A)
  LOW.p = function (H) {
    var X = H.K.xi && H.K.xi(), A = X && X.list ? X.list.filter(function (s) { return s.p; }) : []; if (A.length < 9) return cxStars(H);
    var ys = A.map(function (a) { return a.y; }), lo = Math.min.apply(0, ys), hi = Math.max.apply(0, ys), by = {}; (H.d.squad || []).forEach(function (p) { if (p && p.name) by[p.name] = p; });
    return panel('cx-pi', '베스트 11', '<div class="g"><svg viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true"><path d="M1 1h298v198H1zM1 100h298M90 1v30h120V1M90 199v-30h120v30"/><ellipse cx="150" cy="100" rx="34" ry="24"/></svg>' + A.map(function (a) { var p = by[a.p.name] || a.p; return '<button type="button" ' + open(p) + ' style="left:' + Math.max(9, Math.min(91, a.x)).toFixed(1) + '%;top:' + (11 + (a.y - lo) / (hi - lo || 1) * 78).toFixed(1) + '%"><strong>' + (a.r > 0 ? n1(a.r, 1) : +p.rating > 0 ? n1(p.rating, 1) : '–') + '</strong><b>' + esc(last(p.name)) + '</b></button>'; }).join('') + '</div>', 'data-v6tab="squad"', esc(X.form || ''));
  };
//#g 모든 구단의 득점(위)과 실점(아래)을 순위 줄에 바로 붙여요 (분데스리가)
  LOW.g = function (H) {
    var T = H.T, ok = T.length && T.every(function (r) { return OK(r.gf) && OK(r.ga); }); if (!ok || H.xr < 1 || !T.some(function (r) { return +r.gf; })) return cxRail(H);   // 낮은 창에서는 막대 없이 한 줄만
    var mx = T.reduce(function (m, r) { return Math.max(m, +r.gf, +r.ga); }, 1), b = function (v) { return (+v / mx * 100).toFixed(0) + '%'; };
    return '<div class="cx-gb" style="--n:' + T.length + '"><p><b>득점</b><b>실점</b></p>' + T.map(function (r, i) { return '<button type="button" class="' + (r.mine ? 'me' : H.opp && clean(r.team) === H.opp ? 'op' : '') + '" ' + tblGo + ' title="' + esc((r.pos || i + 1) + '위 ' + r.team + '\n득점 ' + r.gf + ', 실점 ' + r.ga + ', 승점 ' + r.points) + '"><span><u>' + r.gf + '</u><i style="height:' + b(r.gf) + '"></i></span><small>' + (r.pos || i + 1) + '</small>' + crest(H.d, H.K, r.team) + '<b>' + r.points + '</b><span class="a"><i style="height:' + b(r.ga) + '"></i><u>' + r.ga + '</u></span></button>'; }).join('') + '</div>';
  };
//#f 다음 상대와 나란히 비교 (분데스리가, 슈퍼컵)
  LOW.f = function (H) {
    var a = H.me, b = H.or; if (!a || !b || !+a.played || !+b.played) return '';
    var g = function (r, k) { return +r[k] / +r.played; }, f5 = function (r) { return H.K.form(r).f.split('').reduce(function (t, c) { return t + (c === 'W' ? 3 : c === 'D' ? 1 : 0); }, 0); };
    var R = [['경기당 득점', g(a, 'gf'), g(b, 'gf'), 2], ['경기당 실점', g(a, 'ga'), g(b, 'ga'), 2, 1], ['경기당 승점', g(a, 'points'), g(b, 'points'), 2], ['최근 5경기 승점', f5(a), f5(b), 0]].filter(function (r) { return OK(r[1]) && OK(r[2]); });
    return panel('cx-vs2', '두 팀 비교', '<p>' + crest(H.d, H.K, H.d.club) + '<b>' + esc(H.d.club) + '</b><b>' + esc(H.opp) + '</b>' + crest(H.d, H.K, H.opp) + '</p><dl>' + R.map(function (r) { var m = Math.max(r[1], r[2]) || 1, w = r[4] ? r[1] < r[2] : r[1] > r[2], l = r[4] ? r[2] < r[1] : r[2] > r[1]; return '<div><dd class="' + (w ? 'w' : '') + '">' + n1(r[1], r[3]) + '</dd><dt>' + r[0] + '</dt><dd class="' + (l ? 'w' : '') + '">' + n1(r[2], r[3]) + '</dd><u><i style="width:' + (r[1] / m * 100).toFixed(0) + '%"></i></u><u class="o"><i style="width:' + (r[2] / m * 100).toFixed(0) + '%"></i></u></div>'; }).join('') + '</dl>', 'data-v6tab="game"');
  };
//#q 이 대회 성적 한 줄과, 경기마다 넣은 골과 내준 골 (유로파)
  LOW.q = function (H) {
    var e = H.euro; if (!e || !e.n) return ''; var G = e.games.slice(0, 8), dot = function (n, c) { return rep(Math.min(6, +n || 0), function () { return '<i class="' + c + '"></i>'; }); };
    return panel('cx-qg', '경기마다 넣은 골과 내준 골', '<p><strong>' + e.w + '<small>승</small></strong><strong>' + e.d + '<small>무</small></strong><strong>' + e.l + '<small>패</small></strong><span>' + e.gf + '골 넣고 ' + e.ga + '골 내줬어요' + (e.goal ? '<br>구단 목표 ' + esc(e.gs || e.goal) : '') + '</span></p><div class="g" style="--n:' + G.length + '">' + G.map(function (g) { var D = day(g.date), on = !g.past && H.nx && String(g.date).slice(0, 10) === String(H.nx.date).slice(0, 10); return '<button type="button" data-v6tab="comps" class="' + (on ? 'on' : g.past ? '' : 'z') + '" title="' + esc(g.opp) + '"><span>' + (g.past ? dot(g.gf, 'f') : '') + '</span>' + crest(H.d, H.K, clean(g.opp)) + '<span class="a">' + (g.past ? dot(g.ga, 'x') : '') + '</span><small>' + (g.past ? g.gf + '-' + g.ga : D ? D.m + '.' + D.d : '') + '</small></button>'; }).join('') + '</div>', 'data-v6tab="comps"', e.n + '경기');
  };
//#o 결승까지 가는 길: 지난 단계는 결과, 지금 단계는 상대, 남은 단계는 이름만 (챔피언스리그, 컨퍼런스, 컵)
  var ROAD = { eu: ['리그 페이즈', '플레이오프', '16강', '8강', '4강', '결승'], fa: ['3라운드', '4라운드', '5라운드', '8강', '4강', '결승'], lc: ['2라운드', '3라운드', '4라운드', '8강', '4강', '결승'], cdr: ['1라운드', '2라운드', '32강', '16강', '8강', '4강', '결승'], dfb: ['1라운드', '2라운드', '16강', '8강', '4강', '결승'], cit: ['1라운드', '2라운드', '16강', '8강', '4강', '결승'] };
  function step(s, eu) {
    s = String(s || ''); var m;
    if (/준준결승|8강|quarter/i.test(s)) return '8강'; if (/준결승|4강|semi/i.test(s)) return '4강'; if (/결승|\bfinal\b/i.test(s)) return '결승'; if (/16강|last 16|round of 16/i.test(s)) return '16강'; if (/32강|round of 32/i.test(s)) return '32강';
    if (/플레이오프|play-?off/i.test(s)) return '플레이오프'; if (m = /(\d)\s*(라운드|회전)|(\d)(st|nd|rd|th) round/i.exec(s)) return (m[1] || m[3]) + '라운드'; return eu && /차전|페이즈|phase|league|matchday/i.test(s) ? '리그 페이즈' : '';
  }
  LOW.o = function (H) {
    var e = H.euro, eu = !!TH.euro, N = ROAD[eu ? 'eu' : document.documentElement.getAttribute('data-comp') || 'fa']; if (!e || !N) return '';
    var at = -1, S = N.map(function () { return []; }), J = null; e.games.forEach(function (g) { var i = N.indexOf(step(g.stage, eu)); if (i < 0 && !eu && /^3라운드$/.test(step(g.stage))) i = 2; if (i < 0) { if (!g.past && !J) J = g; return; } S[i].push(g); at = Math.max(at, i); });
    // 마지막 단계를 이겼고 그 단계에 남은 경기가 없으면 지금은 다음 단계예요. 단계 이름 없이 온 다음 경기도 거기에 놓아요
    if (at >= 0 && at < N.length - 1 && S[at].length && S[at].every(function (g) { return g.past; }) && (J || S[at][S[at].length - 1].res === 'W')) { at++; if (J) S[at].push(J); } if (at < 0) return '';
    var sc = function (g) { return g.gf + '-' + g.ga; };
    return panel('cx-ro', '결승까지 가는 길', '<ol>' + N.map(function (n, i) {
      var G = S[i], P = G.filter(function (g) { return g.past; }), nx = G.filter(function (g) { return !g.past; })[0], D = nx && day(nx.date), now = i === at, t = '';
      if (eu && !i && P.length) { var c = function (r) { return P.filter(function (g) { return g.res === r; }).length; }; t = c('W') + '승 ' + c('D') + '무 ' + c('L') + '패' + (nx ? ', 다음 ' + esc(clean(nx.opp)) : ''); }
      else if (P.length) t = esc(clean(P[0].opp)) + ' ' + P.map(sc).join(', ') + (nx ? ', ' + (P.length + 1) + '차전 ' + D.m + '월 ' + D.d + '일' : '');
      else if (nx) t = esc(clean(nx.opp)) + ', ' + D.m + '월 ' + D.d + '일' + (nx.home == null ? '' : nx.home ? ' 홈' : ' 원정');
      return '<li class="' + (now ? 'on' : i < at ? 'p' : '') + '"><b>' + n + '</b><span>' + (t || (now ? '상대를 기다려요' : '')) + '</span></li>'; }).join('') + '</ol>', 'data-v6tab="comps"', e.n ? e.w + '승 ' + e.d + '무 ' + e.l + '패' : '');
  };
