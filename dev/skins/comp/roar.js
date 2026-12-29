  TH.mark = 'M2 2L10 10L2 18L5 10Z M22 2L14 10L22 18L19 10Z';
  // 유로파 '각진 불꽃': 각진 주황 면과 꺾인 물결 선. 경기 중에는 그 물결이 진짜 경기 흐름이 돼요.
  TH.euro = /유로파|europa/i;
  LUX = { '': ['e', 'Uqsx', 'uel', 6] };
  TH.big = function (p) {
    return '<div class="uv-rt"><b>' + rate(p) + '</b><small>시즌 평점</small></div><div class="uv-me"><h2>' + esc(clean(p.name)) + '<small>' + [p.number ? p.number + '번' : '', esc(Q.K.pos(p))].filter(Boolean).join(', ') + '</small></h2>' + stats(p) + '</div><button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button>';
  };
  TH.squad = function (Q) {
    var D = Q.xi.filter(function (a) { return a.ln < 2; }), n = Math.max(6, 11 - 5), B = Q.xi.slice(0, Math.min(n, Q.xi.length)), F = Q.xi.slice(B.length), g = B.shift(); if (g) B.splice(Math.floor(B.length / 2), 0, g);
    var one = function (a) { return man(a.p, '', face(a.p) + '<span><b>' + (a.p.number || '') + '</b><em>' + esc(last(a.p.name)) + '</em><strong>' + rate(a.p) + '</strong></span>' + tag(a.p)); };
    return '<section class="cp-st uv-ph"><p class="cp-fm">' + (Q.has ? '선발 11' : '자주 뛴 11명') + (Q.form ? ', ' + esc(Q.form) : '') + '</p><div class="r1">' + B.map(one).join('') + '</div><div class="r2">' + F.map(one).join('') + '</div></section><div class="cpgr two"><section class="cpx uv-bg" id="uqPanel">' + TH.big(Q.me) + '</section>'
      + panel('uv-sb', '교체 선수', '<div class="g">' + Q.sub.slice(0, 8).map(function (p) { return man(p, 'sb', '<i>' + (p.number || '') + '</i><u>' + rate(p) + '</u>' + face(p) + '<span><b>' + esc(last(p.name)) + '</b><small>' + esc(short(Q.K.pos(p))) + ', ' + (p.apps || 0) + '경기</small></span>' + tag(p)); }).join('') + '</div>', '', side()) + '</div>';
  };
