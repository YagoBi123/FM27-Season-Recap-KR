  // ── 홈: 맨 위 큰 화면은 대회마다 짜임이 다르고 (lux/hero.js 에서 쓰는 것만 붙어요), 아래 세 칸은 같이 써요 ──
  var HERO = {}, MO = {}, LUX = {};   // LUX[대회] = [짜임, 아래 칸 순서]
  // 대회마다 하나뿐인 무늬: 가는 선이나 같은 색의 큰 면
  function mot(i) { return '<svg class="cx-ln" viewBox="0 0 1600 420" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">' + i + '</svg>'; }
  function rep(n, f) { for (var s = '', i = 0; i < n; i++) s += f(i); return s; }
  function side1(H, n) {
    var t = n ? team2(H, n) : { n: '', cr: '', none: 1, dg: H.me ? H.me.points : '', u: H.me ? '점' : '' }, r = n && (n === H.d.club ? H.me : row(H.T, n)); var big = !n && H.me && H.big1; t.sh = n ? code(n) : big ? H.me.points + '점' : H.me ? '승점' : ''; t.row = r;
    t.ps = r && r.played !== 0 ? '리그 ' + r.pos + '위' : big ? '승점' : ''; t.ha = !n || !H.opp || fin(H.nx) || H.nx && H.nx.home == null ? '' : n === H.d.club === !H.away ? '홈' : '원정'; t.ln = [t.n !== t.sh ? t.n : '', t.ps].filter(Boolean).join(', ') ; return t;
  }
  function heroOf(H) {   // 큰 화면에 쓰는 값: a 는 왼쪽(홈), b 는 오른쪽
    var us = side1(H, H.d.club), op = side1(H, H.opp), lv = H.st === 'live', s = H.star, E = H; E.a = H.away && H.opp ? op : us; E.b = E.a === us ? op : us;
    if (lv) { E.a.dg = H.big[0]; E.b.dg = H.big[2]; [E.a, E.b].forEach(function (t) { t.u = t.k = ''; }); }
    E.ck = lv ? H.mid ? H.big.join('') : (H.over ? '종료' : H.dt.split(' ')[0]) : H.big.join(''); E.h1 = '<h1' + (/[가-힣]/.test(E.ck) ? '' : ' class="cx-n"') + '>' + esc(E.ck) + '</h1>';
    E.em = '<span class="cx-em">' + (TH.em || pack('complogo', H.cn, 'lg')) + '</span>'; E.cn = esc(H.comp || String(H.d.division || ''));
    E.dtl = '<p class="cx-dt">' + esc(lv && !H.mid ? H.over ? '' : H.dt.split(' ').slice(1).join(' ') : H.over && lv ? '경기 종료' : H.dt) + (H.win ? '<em>' + esc(H.win) + '</em>' : '') + '</p>'; E.bt = btns(H);
    E.pl = s ? '<button type="button" class="cx-pl" ' + open(s) + ' aria-label="' + esc(clean(s.name)) + ' 선수 창 열기">' + face(s) + '</button>' : '';
    E.cap = s ? '<div class="cx-cap"><strong>' + (s.goals || (+s.rating > 0 ? n1(s.rating, 1) : s.number || '')) + '</strong><b>' + esc(last(s.name)) + '</b><small>' + (s.goals ? '시즌 골' : +s.rating > 0 ? '시즌 평점' : '등번호') + '</small></div>' : '';
    return E;
  }
  function val(t) { return '<strong class="' + (t.k || '') + '">' + t.dg + (t.u ? '<small>' + t.u + '</small>' : '') + '</strong>'; }
  function nm(t, x) { return '<h2 title="' + esc(t.n) + '">' + (x ? esc(t.n || t.sh) : fit(t.sh)) + '</h2>'; }
  function cxStrip(H, n) {
    var R = strip(H, n); return R.length > 1 ? '<div class="cx-ms">' + R.map(function (g) { return '<button type="button" class="' + (g.on ? 'on' : g.past ? 'p r' + g.res : '') + '" ' + g.attr + '><small><span>' + g.date + (g.no ? ' · ' + esc(g.no) : '') + '</span><span>' + g.home + '</span></small><span>' + crest(H.d, H.K, g.opp) + '<b' + lng(g.opp) + '>' + esc(g.opp) + '</b><strong' + (/[가-힣]/.test(g.sc) && !/위/.test(g.sc) ? ' class="k"' : '') + '>' + g.sc + '</strong></span></button>'; }).join('') + '</div>' : '';
  }
  function cxStars(H, n) { return H.stars.length ? panel('cx-sr', '시즌의 선수', '<div class="g">' + H.stars.slice(0, n || 3).map(function (x) { return '<button type="button" ' + open(x[0]) + '><i>' + face(x[0]) + '</i><strong>' + x[1] + '<small>' + x[2] + '</small></strong>' + sn(x[0], x[3]) + '</button>'; }).join('') + '</div>', 'data-v6tab="stats"') : ''; }
  function cxRec(H) {
    var e = H.euro; return e && e.n ? panel('cx-rc', TH.recName || '유럽에서 지금까지', '<div class="g"><strong>' + e.w + '<small>승</small></strong><strong>' + e.d + '<small>무</small></strong><strong>' + e.l + '<small>패</small></strong></div><dl class="cpd"><div><dt>골, 실점</dt><dd>' + e.gf + ', ' + e.ga + '</dd></div>' + (H.me ? '<div><dt>리그 순위</dt><dd>' + H.me.pos + '위</dd></div>' : '') + (e.goal ? '<div><dt>구단 목표</dt><dd title="' + esc(e.goal) + '">' + esc(e.gs || e.goal) + '</dd></div>' : '') + '</dl>', 'data-v6tab="comps"', e.n + '경기') : '';
  }
  function cxRail(H) { return H.T.length ? '<div class="cx-rail" style="--n:' + H.T.length + '">' + H.T.map(function (r, i) { return '<button type="button" class="' + (r.mine ? 'me' : '') + '" ' + tblGo + ' title="' + esc((r.pos || i + 1) + '위 ' + r.team + (H.K.zone && H.K.zone(r.zone) ? '\n' + H.K.zone(r.zone) : '')) + '"><small>' + (r.pos || i + 1) + '</small>' + crest(H.d, H.K, r.team) + '<b>' + r.points + '</b></button>'; }).join('') + '</div>' : ''; }
  var cxTable = function (H) { return H.T.length ? panel('cp-tb', '순위', table(H, 5), tblGo, played(H)) : ''; };
  var lux = function () { return LUX[document.documentElement.getAttribute('data-comp')] || LUX['']; };
  function cxHero(H) { var L = lux(); H.mid = /[tdhnw]/.test(L[0]); H.big1 = H.mid || L[0] === 's'; heroOf(H); return '<section class="cx cx-' + L[0] + (L[0] === 'f' ? ' cx-p' : '') + (H.live ? ' cx-lv' : '') + '">' + (MO[L[2] || ''] || '') + HERO[L[0]](H) + '</section>'; }
  TH.home = function (H) {
    var L = lux(), h = cxHero(H);
    var P = { r: cxRec, t: cxTable, s: cxStars, y: function (H) { return cxStars(H, 2); }, x: todo, w: TH.wide }, B = L[1].replace('|', '');
    if (B[0] === 'r' && !(H.euro && H.euro.n)) B = 't' + B.slice(1);
    return h + (L[0] === 'w' ? '' : cxStrip(H, L[3] || 7)) + (/\|/.test(L[1]) ? cxRail(H) : '')
      + '<div class="cpgr cx-g">' + B.split('').map(function (k) { return P[k](H); }).join('') + '</div>';
  };
  // 경기 흐름: 위는 홈, 아래는 원정. 가운데 실선에 골 넣은 때를 점으로 찍고 이름을 붙여요
  function cxFlow(V) {
    var F = V.flow(45);
    return '<div class="cx-fl' + (F ? '' : ' no') + '"><div class="b">' + (F ? F.map(function (v, i) { var on = i * 2 < V.min || V.over; return '<i class="' + (on ? v >= 0 ? 'u' : 'o' : '') + (v >= 0 === V.mh ? ' t' : '') + '" style="--q:' + (on ? Math.round(8 + Math.abs(v) * 92) : 0) + '%"></i>'; }).join('') : '')
      + V.marks(12).map(function (g) { var h = g.L[0].home, w = g.L.map(function (x) { return esc(x.who) + ' ' + x.t + '\''; }).join(', '); return '<span class="' + (h ? 't' : '') + (g.us ? ' u' : '') + (g.t > 70 ? ' e' : '') + '" style="left:' + Math.min(99, g.t / .9).toFixed(1) + '%"><b>' + w + '</b>' + (g.L[g.L.length - 1].n ? '<small>시즌 ' + g.L[g.L.length - 1].n + '호</small>' : '') + '</span>'; }).join('') + '</div>'
      + '<p class="cx-fx"><span><i></i>우리 공격</span><span><i class="o"></i>상대 공격</span>' + (F ? '' : '<em>기록이 조금 더 모이면 경기 흐름이 그려져요.</em>') + (V.now ? '<span class="n">이대로면 <b>' + V.now.pos + '위</b> ' + V.now.pts + '점, ' + V.co + '</span>' : '') + '</p></div>';
  }
  // 경기 중 맨 위: 홈과 같은 큰 화면에 진짜 점수와 시계, 그 아래 골 넣은 선수
  TH.live = function (V) {
    var m = V.m, given = V.mh ? m.acol : m.hcol, own = V.mh ? m.hcol : m.acol, d = HEX.test(V.d.color || '') || !HEX.test(own || '') ? V.d : Object.assign({}, V.d, { color: own }), op = V.mh ? V.a : V.h, sc = V.goals.filter(function (g) { return g.us && g.p; }).pop();
    var H = { d: V.d, K: V.K, T: [], me: null, nx: null, st: 'live', live: 1, over: V.over, opp: op, away: !V.mh, comp: m.comp || '', cn: m.comp || '', big: [String(V.hs), '-', String(V.as)], dt: V.over ? '' : V.clock ? V.clock.replace("'", '분') + ' ' + V.per : V.per, win: '', btn: [], stars: [], star: sc ? sc.p : (V.d.squad || []).filter(function (p) { return p && p.name && +p.goals > 0; }).sort(function (a, b) { return b.goals - a.goals; })[0] };
    return '<div class="cx-st" style="' + pair(d, crest(V.d, V.K, op, 'big'), HEX.test(given || '') ? given : '', V.mh) + '">' + cxHero(H) + cxFlow(V) + '</div>';
  };
