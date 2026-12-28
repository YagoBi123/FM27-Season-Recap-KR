  // 구단 다큐: 시즌이 다큐 한 편, 경기가 한 화예요. 화면 위는 큰 장면 하나, 그 아래로 지난 화와 다음 화가 이어져요.
  // 장면 사진은 신문이 쓰는 np-*.webp 를 그대로 써서 새 그림이 없어요.
  TH.plain = 1;   // 신문은 원래 모양 그대로
  var RT = {}, rates = function (d, p) { if (RT.d !== d) RT = { d: d, m: Y.lastRates ? Y.lastRates(d) : {} }; return RT.m[clean(p.name)] || []; };
  var jos = Y.jos || function (w, a, b) { return w + b; }, ro = Y.ro || function (w) { return w + '로'; }, was = function (w) { return jos(w, '이에요', '예요'); }, pic = function (n, cls) { return '<img class="dcu-pic ' + (cls || '') + '" src="/np-' + n + '.webp" alt="" decoding="async">'; };
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
  function row2(t, r, go) { return '<div class="dcu-h">' + (go ? '<h2><button type="button" ' + go + '>' + t + '</button></h2>' : '<h2>' + t + '</h2>') + (r ? '<small>' + r + '</small>' : '') + '</div>'; }
  function col(cls, t, r, body, go) { return '<section class="dcu-c ' + cls + '">' + row2(t, r, go) + body + '</section>'; }
  function acts(H) { return H.btn.length ? '<div class="dcu-bt">' + H.btn.map(function (b, i) { return '<button type="button" class="cpb' + (b[2] ? ' on' : '') + '" ' + b[1] + '>' + (i ? '' : PLAY) + b[0] + '</button>'; }).join('') + '</div>' : ''; }
  function star(p) { return p ? '<div class="dcu-st cp-big">' + face(p) + '</div>' : ''; }

  // ── 몇 화인지: 이번 시즌에 치른 공식 경기 수. 리그는 순위표, 컵은 컵 기록에서 세요 ──
  function done(d, me) {
    var F = (Array.isArray(d.fixtures) ? d.fixtures : []).filter(function (g) { return g && g.gf != null && g.ga != null && !/친선|friendly/i.test(g.c || ''); }).length, seen = {}, cup = 0;
    var add = function (g) { var k = String(g && g.date || '').slice(0, 10); if (!k || g.gf == null || g.league !== false && g.league != null || seen[k] || /친선|friendly/i.test(g.comp || '')) return; seen[k] = 1; cup++; };
    (d.cupRuns || []).forEach(function (r) { ((r && r.games) || []).forEach(function (g) { if (g) add({ date: g.date, gf: g.gf, comp: g.comp }); }); }); (d.recent || []).forEach(function (g) { if (g && g.league === false) add(g); });
    return Math.max(F, (+(me && me.played) || +((d.status || {}).played) || 0) + cup);
  }
  // 그날의 장면: 결과에 맞는 사진을 고르고, 나란히 같은 사진이 오지 않게 해요
  var SHOT = { W0: ['glove', 'day', 'net', 'stad'], W: ['net', 'stad', 'day', 'scarf'], D: ['spot', 'tunnel', 'board', 'boots'], L: ['rain', 'bench', 'boots', 'tunnel'], N: ['tunnel', 'spot', 'board', 'boots', 'day'] };
  function shot(g, used) { var L = SHOT[g.res === 'W' && +g.ga === 0 ? 'W0' : g.gf == null ? 'N' : g.res] || SHOT.N, s = L.filter(function (x) { return used.indexOf(x) < 0; })[0] || L[used.length % L.length]; used.push(s); return s; }
  function scorers(rec) { return !rec || typeof rec.scorers !== 'string' ? '' : rec.scorers.split(/\s*[,·]\s+(?=[^\d\s])/).map(function (x) { return last(x.replace(/\s*\d[\d+'′]*(?:\s*\([^)]*\))?(?:[\s,]+\d[\d+'′]*(?:\s*\([^)]*\))?)*\s*$/, '')); }).filter(function (x, i, A) { return x && A.indexOf(x) === i; }).slice(0, 4).join(', '); }

  // ── 홈: 이번 화 ──
  function lead(H) {
    var nx = H.nx, o = H.opp, m = /^이기면 (\d+위)까지$/.exec(H.win), g = /^이기면 (\d+위와 \d+점 차)$/.exec(H.win);
    if (H.st === 'live') return H.over ? ['오늘 이야기가', '끝났어요'] : [jos(o, '과', '와'), '맞서는 중'];
    if (H.st === 'end') return H.me ? ['최종 ' + H.me.pos + '위로', '막을 내렸어요'] : ['이번 시즌이', '막을 내렸어요'];
    if (H.st === 'wait') return ['다음 이야기를', '기다리고 있어요'];
    if (m || g) return [jos(o, '을', '를') + ' 넘으면', (m || g)[1]];
    if (fin(nx)) return [jos(o, '과', '와') + ' 만나는', '결승전'];
    return [jos(o, '을', '를'), nx.home == null ? '만나러 가요' : H.away ? '만나러 떠나요' : '안방에서 맞아요'];
  }
  function tale(H) {   // 줄거리: 실제로 읽은 것만 짧은 문장으로
    var d = H.d, S1 = [], nx = H.nx, s = H.star, f = H.or ? H.K.form(H.or).f : '', c = function (r) { return f.split(r).length - 1; }, hurt = (d.squad || []).filter(function (p) { return p && p.injured; }).length;
    if (H.st === 'next') {
      var mt = (nx.meetings || [])[0]; if (H.leg) S1.push('1차전은 ' + ro(H.leg.join('-')) + (H.leg[0] > H.leg[1] ? ' 앞섰어요.' : H.leg[0] < H.leg[1] ? ' 뒤졌어요.' : ' 비겼어요.'));
      else if (mt && mt.gf != null) S1.push('지난 만남은 ' + ro(mt.gf + '-' + mt.ga) + ({ W: ' 이겼어요.', L: ' 졌어요.' }[mt.res] || ' 비겼어요.'));
      if (f.length > 2) S1.push('상대는 최근 ' + f.length + '경기에서 ' + was([[c('W'), '승'], [c('D'), '무'], [c('L'), '패']].filter(function (x) { return x[0]; }).map(function (x) { return x.join(''); }).join(' ')) + '.');
    } else if (H.st === 'live') S1.push(H.over ? '경기 기록을 정리하고 있어요.' : '지금 점수는 ' + was(H.big.join('')) + '.');
    else if (H.st === 'end' && H.me) S1.push(H.me.played + '경기에서 승점 ' + H.me.points + '점을 쌓았어요.');
    if (s && s.goals > 1) S1.push('팀에서 가장 많이 넣은 선수는 ' + s.goals + '골의 ' + was(last(s.name)) + '.');
    if (H.st === 'next' && hurt) S1.push('부상으로 ' + hurt + '명이 쉬고 있어요.');
    return S1.slice(0, 4).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join(' ');
  }
  function hero(H, n) {
    var d = H.d, K = H.K, L = lead(H), long = Math.max(L[0].length, L[1].length), o = H.st === 'next' && H.lg && H.or ? K.odds(H.nx) : null, dd = H.st === 'next' && K.today && H.nx.date ? K.between(K.today, H.nx.date) : null;
    var when = H.st === 'live' ? H.over ? '방금 끝남' : '지금 방영 중' : H.st === 'end' ? '마지막 화' : dd === 0 ? '오늘 공개' : dd === 1 ? '내일 공개' : dd > 1 ? dd + '일 뒤 공개' : '';
    var kick = [d.season && !/^0/.test(d.season) ? esc(d.season) + ' 시즌' : '', H.st === 'next' || H.st === 'live' ? n + 1 + '화' : n ? '모두 ' + n + '화' : ''].filter(Boolean).join(', ');
    var meta = H.st === 'wait' ? '' : (H.opp ? crest(d, K, H.opp) : '') + '<span>' + esc(H.dt) + '</span>' + (H.comp && H.st !== 'end' ? '<i>' + esc(H.comp) + '</i>' : '') + (o ? '<i>승리 확률</i><b>' + Math.round(o.win * 100) + '%</b>' : '');
    return '<section class="dcu-hero' + (H.star ? '' : ' nost') + '">' + pic(H.st === 'next' && H.away ? 'tunnel' : 'stad') + star(H.star) + '<div class="dcu-tx"><p class="dcu-k">' + kick + (when ? '<b>' + when + '</b>' : '') + '</p><h1 class="x' + (long > 16 ? ' s3' : long > 12 ? ' s2' : long > 9 ? ' s1' : '') + '">' + esc(L[0]) + '<br>' + esc(L[1]) + '</h1>' + (meta ? '<p class="dcu-m">' + meta + '</p>' : '') + '<p class="dcu-s">' + tale(H) + '</p>' + acts(H) + '</div></section>';
  }
  function episodes(H, n) {
    var d = H.d, used = [], P = (d.recent || []).filter(function (g) { return g && g.opp && g.date && g.gf != null; }).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var ln = P.filter(function (g) { return !/친선|friendly/i.test(g.comp || ''); }).length, k = Math.max(n, ln), A = P.slice(0, 5).map(function (g) { return { g: g, n: /친선|friendly/i.test(g.comp || '') ? '친선' : k-- + '화' }; });
    var up = H.L.slice(H.st === 'next' ? 1 : 0).slice(0, 5 - A.length).map(function (g, i) { return { g: g, n: n + (H.st === 'next' ? 2 : 1) + i + '화' }; }); if (!A.length && !up.length) return '';
    return '<section class="dcu-ep">' + row2(A.length ? '지난 이야기' : '공개 예정', A.length && n ? n + '화까지, 모두 보기' : '', 'data-v6tab="matches"') + '<div style="--n:' + Math.max(3, A.length + up.length) + '">' + A.concat(up).map(function (e) {
      var g = e.g, D = day(g.date), past = g.gf != null, rec = past ? H.K.lastRec(g) : null, w = past ? scorers(rec) : '', at = g.home == null ? '' : g.home ? '홈' : '원정';
      return '<button type="button" class="dcu-e ' + (past ? g.res : 'N') + '" ' + (rec && rec.id ? 'data-mcsel="' + esc(rec.id) + '"' : 'data-v6tab="matches"') + ' title="' + esc(clean(g.opp) + (g.comp ? ', ' + g.comp : '')) + '">' + pic(shot(g, used)) + '<i>' + e.n + '</i>' + (past ? '<em>' + (RES[g.res] || '') + '</em>' : '<em>예정</em>') + '<span><b>' + esc(clean(g.opp)) + '</b><small>' + esc(w || [D ? D.m + '월 ' + D.d + '일' : '', at, g.league === false ? g.comp : ''].filter(Boolean).join(', ')) + '</small></span>' + (past ? '<strong>' + g.gf + '-' + g.ga + '</strong>' : '') + '</button>';
    }).join('') + '</div></section>';
  }
  function rank(H) {
    var T = H.T, me = H.me, n = Math.min(5, T.length), at = me ? T.indexOf(me) : 0, a = Math.max(0, Math.min(T.length - n, at - 2)); if (!n) return cast3(H);
    return col('dcu-rk', '순위', played(H), '<div class="dcu-l">' + T.slice(a, a + n).map(function (r) { var z = H.K.zone(r.zone); return '<p class="' + (r.mine ? 'me' : '') + ' z-' + esc(r.zone || 'no') + '"' + (z ? ' title="' + esc(z) + '"' : '') + '><strong>' + r.pos + '</strong>' + crest(H.d, H.K, r.team) + '<b>' + esc(r.team) + '</b><small>' + sign(+r.gd || 0) + '</small><strong class="p">' + r.points + '</strong></p>'; }).join('') + '</div>', tblGo);
  }
  function cast3(H) {   // 순위표나 다음 일정이 없을 때: 이번 시즌 주연 세 명
    var L = H.stars.length ? H.stars.map(function (s) { return [s[0], s[1], s[2]]; }) : (H.d.squad || []).filter(function (p) { return p && p.name; }).slice(0, 3).map(function (p) { return [p, p.age || '', p.age ? '세' : '']; });
    return L.length ? col('dcu-ca', '이번 시즌 주연', '', '<div class="dcu-l">' + L.map(function (s) { return '<button type="button" ' + open(s[0]) + '><i>' + face(s[0]) + '</i><b>' + esc(clean(s[0].name)) + '</b><small>' + s[2] + '</small><strong class="p">' + s[1] + '</strong></button>'; }).join('') + '</div>', 'data-v6tab="squad@now"') : '';
  }
  function coming(H, n) {
    var L = H.L.slice(H.st === 'next' ? 1 : 0).slice(0, 3); if (!L.length) return H.T.length ? cast3(H) : ''; var b = (H.d.market || {}).transferBudget;
    return col('dcu-nx', '다음 화 예고', b != null ? '이적 예산 <b>' + esc(b) + '</b>' : '', '<div class="dcu-l">' + L.map(function (g, i) { var D = day(g.date), r = row(H.T, g.opp); return '<button type="button" data-v6tab="matches">' + crest(H.d, H.K, clean(g.opp), 'big') + '<span><b><span>' + (n + (H.st === 'next' ? 2 : 1) + i) + '화</span> ' + esc(clean(g.opp)) + '</b><small>' + [fin(g) ? '결승' : g.home == null ? '' : g.home ? '홈' : '원정', g.league !== false && r && r.played ? '상대 ' + r.pos + '위' : esc(g.comp || '')].filter(Boolean).join(', ') + '</small></span><em>' + (D ? D.m + '월 ' + D.d + '일' : '') + '</em></button>'; }).join('') + '</div>', 'data-v6tab="matches"');
  }
  TH.home = function (H) {
    var n = done(H.d, H.me), t = H.K.rows.length;
    return hero(H, n) + episodes(H, n) + '<div class="dcu-3">' + rank(H) + col('dcu-td', H.st === 'next' ? '공개 전에 할 일' : '오늘 볼 것', t ? t + '건' : '', todoList(H), 'data-bfall="1"') + coming(H, n) + '</div>';
  };

  // ── 선수단: 주연과 조연 ──
  function nums(p) {
    var V = vals(p).filter(function (v) { return v[1] !== '계약' && v[1] !== '팀 내 평점'; }); if (rate(p) !== '–') V.unshift([rate(p), '평점']);
    return '<dl class="cps">' + V.slice(0, 6).map(function (v) { return '<div><dd>' + String(v[0]).replace(/(%|세)$/, '<small>$1</small>') + '</dd><dt>' + v[1] + '</dt></div>'; }).join('') + '</dl>';
  }
  TH.big = function (p, q) {
    q = q || Q; var L = rates(q.d, p).slice(-12), top = q.R[0] === p, end = p.contract ? String(p.contract).slice(0, 4) + '년까지 계약' : '', lo, right = '';
    if (L.length > 2) { lo = Math.min(6, Math.floor(Math.min.apply(0, L))); right = '<h2>최근 ' + L.length + '경기 평점</h2><div class="dcu-br">' + L.map(function (v) { return '<i class="' + (v >= 8 ? 'h' : '') + '"><b>' + n1(v, 1) + '</b><u style="height:' + Math.max(4, (v - lo) / (10 - lo) * 100).toFixed(0) + '%"></u></i>'; }).join('') + '</div>'; }
    else if (p.attrs) { var A = Object.keys(p.attrs).filter(function (k) { return OK(p.attrs[k]) && +p.attrs[k] > 0 && +p.attrs[k] <= 20; }).sort(function (a, b) { return p.attrs[b] - p.attrs[a]; }).slice(0, 5); if (A.length > 2) right = '<h2>가장 좋은 능력</h2><ul class="dcu-at">' + A.map(function (k) { return '<li><span>' + esc(Y.attrKo ? Y.attrKo(k) : k) + '</span><u><i style="width:' + p.attrs[k] * 5 + '%"></i></u><b>' + Math.round(p.attrs[k]) + '</b></li>'; }).join('') + '</ul>'; }
    var nm = clean(p.name);
    return pic('spot') + '<div class="dcu-st cp-big' + (right ? '' : ' nort') + '">' + face(p) + '</div><div class="dcu-tx"><p class="dcu-k">' + (top ? '이번 시즌 주연' : q.xi.some(function (a) { return a.p.name === p.name; }) ? '주연' : '조연') + (tag(p) ? '<b>' + esc(p.sts[0][0]) + '</b>' : '') + '</p><h1 class="x' + (nm.length > 16 ? ' s2' : nm.length > 10 ? ' s1' : '') + '">' + esc(nm) + '</h1><p class="dcu-m"><span>' + [p.number ? p.number + '번' : '', esc(q.K.pos(p)), end].filter(Boolean).join(', ') + '</span></p>' + nums(p) + '<div class="dcu-bt"><button type="button" class="cpb on" ' + open(p) + '>' + PLAY + '선수 열기</button></div></div>' + (right ? '<div class="dcu-rt">' + right + '</div>' : '');
  };
  TH.squad = function (Q) {
    var ga = function (p) { return p.keeper || short(Q.K.pos(p)) === 'GK' ? (+p.cleanSheets ? '무실점 ' + p.cleanSheets : (+p.apps || 0) + '경기') : [p.goals ? p.goals + '골' : '', p.assists ? p.assists + '도움' : ''].filter(Boolean).join(' ') || (+p.apps || 0) + '경기'; };
    var P = Q.K.players, age = P.filter(function (p) { return +p.age; }), end = P.filter(function (p) { return p.expiry; }).length;
    var foot = [['팀 평점', Q.avg], ['평균 나이', age.length ? n1(age.reduce(function (s, p) { return s + +p.age; }, 0) / age.length, 1) : '–'], ['계약 1년 이내', end + '명']];
    return '<section class="dcu-hero dcu-me" id="uqPanel">' + TH.big(Q.me, Q) + '</section><section class="dcu-xi">' + row2((Q.has ? '주연 ' : '자주 나온 ') + Q.xi.length + '명', [Q.form ? esc(Q.form) : '', '숫자는 시즌 평점'].filter(Boolean).join(', ')) + '<div>' + Q.xi.map(function (a) { var p = a.p; return man(p, 'dcu-po', '<span class="f">' + face(p) + '</span><strong>' + rate(p) + '</strong><span class="n"><b>' + esc(last(p.name)) + '</b><small>' + esc(a.pos) + ', ' + ga(p) + '</small></span>' + tag(p)); }).join('') + '</div></section>'
      + '<div class="dcu-2">' + (Q.sub.length ? '<section>' + row2('조연', '교체 ' + Q.sub.length + '명') + '<div class="dcu-sb">' + Q.sub.slice(0, 8).map(function (p) { return man(p, 'dcu-s1', '<span class="f">' + face(p) + '</span><span class="n"><b>' + esc(last(p.name)) + '</b><small>' + esc(short(Q.K.pos(p))) + ', ' + (+p.apps || 0) + '경기</small></span><strong>' + rate(p) + '</strong>' + tag(p)); }).join('') + '</div></section>' : '') + '<section>' + row2('촬영을 쉬는 선수', Q.hurt.length ? '부상 ' + Q.hurt.length + '명' : '') + (Q.hurt.length ? '<div class="dcu-l">' + Q.hurt.slice(0, 3).map(function (h) { return '<button type="button" ' + open(h[0]) + '><i>' + face(h[0]) + '</i><b>' + esc(clean(h[0].name)) + '</b><small>' + esc(short(Q.K.pos(h[0]))) + '</small><em class="bad">' + h[1] + '</em></button>'; }).join('') + '</div>' : '<p class="cpe">모두 뛸 수 있어요.</p>') + '<dl class="dcu-ft">' + foot.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl></section></div>';
  };

  // ── 경기 중: 지금 찍고 있는 장면 ──
  TH.live = function (V) {
    var B = V.flow(30), N = V.now, G = V.goals.slice().reverse(), a = N ? Math.max(0, Math.min(N.T.length - 5, N.T.map(function (r) { return !!r.mine; }).indexOf(true) - 2)) : 0, n = done(V.d, null);
    var side = function (h) { return '<div class="' + (h ? 'h' : 'w') + (h === V.mh ? ' us' : '') + '">' + crest(V.d, V.K, h ? V.h : V.a, 'big') + '<p><b title="' + esc(h ? V.h : V.a) + '">' + esc(h ? V.h : V.a) + '</b><small>' + (V.list(h) || '&nbsp;') + '</small></p></div>'; };
    return '<div class="dcu-lv"><header>' + pic(V.hs + V.as ? 'net' : 'stad') + '<p class="dcu-k">' + (/친선|friendly/i.test(((V.d.liveMatch || {}).match || {}).comp || '') ? '친선' : (V.over ? Math.max(n, 1) : n + 1) + '화') + '<b>' + (V.clock ? V.per + ' ' + V.clock.replace('\'', '분') : V.per) + '</b></p><div class="dcu-sc">' + side(true) + '<strong>' + V.hs + '<i>:</i>' + V.as + '</strong>' + side(false) + '</div></header><div class="dcu-3' + (N ? '' : ' two') + '">'
      + col('', '경기 흐름', '위로 솟으면 우리', B ? '<div class="dcu-fl" role="img" aria-label="경기 흐름, 위가 우리">' + B.map(function (v) { return '<i class="' + (v < 0 ? 'o' : 'u') + '" style="--v:' + Math.abs(v).toFixed(2) + '"></i>'; }).join('') + V.goals.map(function (g) { return '<em class="' + (g.us ? 'u' : 'o') + '" style="left:' + Math.min(99, g.t / .9).toFixed(1) + '%" title="' + esc(g.who) + ' ' + g.t + '분"></em>'; }).join('') + '</div><p class="dcu-ax"><span>시작</span><span>하프타임</span><span>90분</span></p>' : '<p class="cpe">기록이 조금 더 모이면 흐름이 보여요.</p>')
      + col('', '득점 장면', G.length ? G.length + '골' : '', G.length ? '<div class="dcu-l">' + G.slice(0, 4).map(function (g) { return '<p class="' + (g.us ? 'u' : 'o') + '"><strong>' + g.t + '분</strong><b>' + esc(g.who) + '</b><small>' + (g.og ? '자책골' : g.n ? '시즌 ' + g.n + '호' : g.us ? '우리 골' : '상대 골') + '</small></p>'; }).join('') + '</div>' : '<p class="cpe">아직 골이 없어요.</p>')
      + (N ? col('', '이대로 끝나면', V.co, '<div class="dcu-l">' + N.T.slice(a, a + 5).map(function (r) { return '<p class="' + (r.mine ? 'me' : '') + '"><strong>' + r.pos + '</strong><b>' + esc(r.team) + '</b><strong class="p">' + r.points + '</strong></p>'; }).join('') + '</div>') : '')
      + '</div></div>';
  };
