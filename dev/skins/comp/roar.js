  // 유로파 '각진 불꽃': 각진 주황 면과 꺾인 물결 선. 경기 중에는 그 물결이 진짜 경기 흐름이 돼요.
  TH.euro = /유로파|europa/i;
  TH.home = function (H) {
    var eu = H.euro, R = strip(H, 6), K = H.K;
    return stage(H, 'uv-st')
      + (R.length ? '<div class="uv-ms" style="--n:' + R.length + '">' + R.map(function (g) { return '<button type="button" class="' + (g.on ? 'on' : g.past ? 'past' : '') + '" ' + g.attr + '><span><em>' + g.date + (g.no ? ' · ' + esc(g.no) : ' ' + g.w) + '</em><em>' + g.home + '</em></span><span>' + crest(H.d, K, g.opp) + '<b' + lng(g.opp) + '>' + esc(g.opp) + '</b><strong class="r' + g.res + '">' + (g.sc || g.date) + '</strong></span></button>'; }).join('') + '</div>' : '')
      + '<div class="cpgr">' + (eu && eu.n ? panel('uv-eu', '유럽에서 지금까지', '<div class="cp-rec"><strong>' + eu.w + '<small>승</small></strong><strong>' + eu.d + '<small>무</small></strong><strong>' + eu.l + '<small>패</small></strong></div><dl class="cpd"><div><dt>골, 실점</dt><dd>' + eu.gf + ', ' + eu.ga + '</dd></div>' + (H.me ? '<div><dt>리그 순위</dt><dd>' + H.me.pos + '위</dd></div>' : '') + (eu.goal ? '<div class="w"><dt>구단 목표</dt><dd title="' + esc(eu.goal) + '">' + esc(eu.gs || eu.goal) + '</dd></div>' : '') + '</dl>', 'data-v6tab="comps"', eu.n + '경기') : H.T.length ? panel('cp-tb', '순위', table(H, 5), tblGo, played(H)) : '')
      + (H.stars.length ? panel('uv-sr', '시즌의 선수', '<div class="g">' + H.stars.map(function (x) { return '<button type="button" ' + open(x[0]) + '>' + face(x[0]) + '<strong>' + x[1] + '<small>' + x[2] + '</small></strong>' + sn(x[0], x[3]) + '</button>'; }).join('') + '</div>', 'data-v6tab="stats"') : '') + todo(H) + '</div>';
  };
  TH.big = function (p) {
    return '<div class="uv-rt"><b>' + rate(p) + '</b><small>시즌 평점</small></div><div class="uv-me"><h2>' + esc(clean(p.name)) + '<small>' + [p.number ? p.number + '번' : '', esc(Q.K.pos(p))].filter(Boolean).join(', ') + '</small></h2>' + stats(p) + '</div><button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button>';
  };
  TH.squad = function (Q) {
    var D = Q.xi.filter(function (a) { return a.ln < 2; }), n = Math.max(6, 11 - 5), B = Q.xi.slice(0, Math.min(n, Q.xi.length)), F = Q.xi.slice(B.length), g = B.shift(); if (g) B.splice(Math.floor(B.length / 2), 0, g);
    var one = function (a) { return man(a.p, '', face(a.p) + '<span><b>' + (a.p.number || '') + '</b><em>' + esc(last(a.p.name)) + '</em><strong>' + rate(a.p) + '</strong></span>' + tag(a.p)); };
    return '<section class="cp-st uv-ph"><p class="cp-fm">' + (Q.has ? '선발 11' : '자주 뛴 11명') + (Q.form ? ', ' + esc(Q.form) : '') + '</p><div class="r1">' + B.map(one).join('') + '</div><div class="r2">' + F.map(one).join('') + '</div></section><div class="cpgr two"><section class="cpx uv-bg" id="uqPanel">' + TH.big(Q.me) + '</section>'
      + panel('uv-sb', '교체 선수', '<div class="g">' + Q.sub.slice(0, 8).map(function (p) { return man(p, 'sb', '<i>' + (p.number || '') + '</i><u>' + rate(p) + '</u>' + face(p) + '<span><b>' + esc(last(p.name)) + '</b><small>' + esc(short(Q.K.pos(p))) + ', ' + (p.apps || 0) + '경기</small></span>' + tag(p)); }).join('') + '</div>', '', side()) + '</div>';
  };
  TH.live = function (V) {
    var F = V.flow(45), s = '';
    if (F) { var n = V.over ? 45 : Math.max(1, Math.min(45, Math.ceil(V.min / 2))), u = 'M0 50', o = 'M0 50', l = ['', '', ''], k = 0; F.slice(0, n).forEach(function (v, i) { var x = i * 2, a = Math.max(3, Math.abs(v) * 47), up = v >= 0; u += 'L' + (x + 1) + ' ' + (up ? 50 - a : 50).toFixed(1) + 'L' + (x + 2) + ' ' + (up ? 50 - a * .3 : 50).toFixed(1); o += 'L' + (x + 1) + ' ' + (up ? 50 : 50 + a).toFixed(1) + 'L' + (x + 2) + ' ' + (up ? 50 : 50 + a * .3).toFixed(1); for (k = 0; k < 3; k++) { var y = 50 + (up ? -1 : 1) * a * (.35 + k * .4); l[k] += (i ? 'L' : 'M0 50L') + (x + 1) + ' ' + y.toFixed(1) + 'L' + (x + 2) + ' ' + (50 + (y - 50) * .3).toFixed(1); } });
      s = '<path class="u" d="' + u + 'L' + n * 2 + ' 50z"/><path class="o" d="' + o + 'L' + n * 2 + ' 50z"/><path class="cp-l" d="' + l.join('') + '"/><path class="z" d="M' + n * 2 + ' 50H90"/>'; }
    return stageL(V, 'uv-lv', ''
      + '<div class="cp-fl">' + (F ? '<svg viewBox="0 0 90 100" preserveAspectRatio="none" aria-hidden="true">' + s + '</svg>' : '<p>기록이 조금 더 모이면 이 자리에 경기 흐름이 울려요.</p>') + flags(V, 'g') + (V.now ? '<p class="cp-nw">이대로면 <b>' + V.now.pos + '위</b> ' + V.now.pts + '점, ' + V.co + '</p>' : '') + '</div>' + (F ? '<small class="cp-key">위는 우리 공격, 아래는 상대 공격</small>' : ''));
  };
