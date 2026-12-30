  TH.mark = 'M2 4H22V12C15 4 9 20 2 12Z M2 16C9 24 15 8 22 16';
  // 컨퍼런스 '초록 물결': 부드럽게 휘는 물결 위에 경기가 동그라미로 놓이고, 경기 중에는 90분 시계가 돼요.
  TH.euro = /컨퍼런스|conference/i;
  LUX = { '': ['e', 'Yosx', 'ecl', 6] };
  TH.big = function (p) {
    var r = +p.rating > 0 && +p.apps > 0 ? Math.max(0, Math.min(1, (p.rating - 5) / 4)) : 0, c = 2 * Math.PI * 46;
    return '<div class="uc-pt"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" class="z"/><circle cx="50" cy="50" r="46" class="v" stroke-dasharray="' + (c * r).toFixed(1) + ' 400" transform="rotate(-90 50 50)"/></svg><button type="button" class="cp-big" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + face(p) + '</button><strong>' + rate(p) + '<small>평점</small></strong></div><h2>' + esc(clean(p.name)) + '</h2><p class="cp-ps">' + [p.number ? p.number + '번' : '', esc(Q.K.pos(p))].filter(Boolean).join(', ') + '</p>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button>';
  };
  TH.squad = function (Q) {
    var pt = Q.xi.map(function (a) { return { a: a, x: Math.max(7, Math.min(92, 7 + (90 - a.y) / 72 * 84)), y: Math.max(11, Math.min(80, 46 + (a.x - 50) * .92)) }; }), ls = '';
    pt.forEach(function (p) { if (p.a.ln === 0) return; var b = pt.filter(function (q) { return q.x < p.x - 4; }).sort(function (u, v) { return Math.pow(p.x - u.x, 2) + Math.pow((p.y - u.y) * 1.6, 2) - Math.pow(p.x - v.x, 2) - Math.pow((p.y - v.y) * 1.6, 2); })[0]; if (b) ls += 'M' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + 'L' + p.x.toFixed(1) + ' ' + p.y.toFixed(1); });
    return '<div class="uc-l"><section class="cp-art uc-pi"><i class="cp-ln"></i><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="' + ls + '" vector-effect="non-scaling-stroke"/></svg><p class="cp-fm">' + (Q.has ? '선발 11' : '자주 뛴 11명') + (Q.form ? ', ' + esc(Q.form) : '') + '</p>' + pt.map(function (p) { return man(p.a.p, 'pp', '<i>' + face(p.a.p) + '</i><span>' + esc(last(p.a.p.name)) + ' <b>' + rate(p.a.p) + '</b></span>' + tag(p.a.p), 'left:' + p.x.toFixed(1) + '%;top:' + p.y.toFixed(1) + '%'); }).join('') + '</section>'
      + '<section class="cpx uc-sb"><div><h2><b>교체 선수</b></h2><p>' + side() + '</p></div><div class="g">' + Q.sub.slice(0, 8).map(function (p) { return man(p, 'sb', '<i>' + face(p) + '</i><b>' + esc(last(p.name)) + '</b><small>' + esc(short(Q.K.pos(p))) + ' ' + rate(p) + '</small>' + tag(p)); }).join('') + '</div></section></div><section class="cpx uc-me" id="uqPanel">' + TH.big(Q.me) + '</section>';
  };
  function ring(M) {   // 시계 위 골 표시는 서로 6분쯤 떨어뜨려요
    var i; M.forEach(function (g, k) { g.at = Math.max(k ? M[k - 1].at + 6.5 : 2.5, Math.min(90, g.t)); });
    for (i = M.length - 1; i >= 0; i--) M[i].at = Math.min(M[i].at, i === M.length - 1 ? 87.5 : M[i + 1].at - 6.5); return M;
  }
