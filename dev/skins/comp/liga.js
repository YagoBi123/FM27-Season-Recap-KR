  // 라리가: 둥근 조각이 맞물려요. 앞뒤 아홉 경기가 조각 아홉 장이 되고, 경기 중에는 5분마다 조각 하나가 채워져요.
  TH.home = function (H) {
    var R = strip(H, 7);
    return stage(H, 'ug-st') + (R.length ? '<div class="ug-ms" style="--n:' + R.length + '">' + R.map(function (g) { return '<button type="button" class="' + (g.on ? 'on' : g.past ? 'past' : '') + '" ' + g.attr + '><small>' + g.date + (g.home ? ' ' + g.home : '') + '</small>' + crest(H.d, H.K, g.opp) + '<em' + lng(g.opp) + '>' + esc(g.opp) + '</em><strong>' + (g.sc || g.w) + '</strong></button>'; }).join('') + '</div>' : '')
      + '<div class="cpgr">' + (H.T.length ? panel('cp-tb', '순위', table(H, 5), tblGo, played(H)) : '')
      + (H.stars.length ? panel('ug-sr', '시즌의 선수', '<div class="g">' + H.stars.map(function (x, i) { return '<button type="button" class="t' + [1, 0, 2][i] + '" ' + open(x[0]) + '>' + face(x[0]) + '<span><strong>' + x[1] + '</strong><small>' + x[2] + '</small></span>' + sn(x[0], x[3]) + '</button>'; }).join('') + '</div>', 'data-v6tab="stats"') : '') + todo(H) + '</div>';
  };
  TH.big = function (p) {
    return '<div class="ug-pt cp-art"><button type="button" class="cp-big" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + face(p) + '</button><strong>' + rate(p) + '<small>평점</small></strong></div><div class="cp-bd"><h2>' + esc(clean(p.name)) + '</h2><p class="cp-ps">' + who(p) + '</p>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    return '<div class="cp-two"><div class="cp-l"><section class="ug-mo">' + Q.xi.map(function (a, i) { return man(a.p, 'mo t' + [3, 0, 2, 1, 4, 1, 4, 0, 3, 2, 1][i % 11], face(a.p) + '<u>' + (a.p.number || '') + '</u><span><em>' + esc(last(a.p.name)) + '</em><strong>' + rate(a.p) + '</strong></span>' + tag(a.p)); }).join('') + '<p class="cp-fm"><small>' + (Q.has ? '선발 11' : '자주 뛴 11명') + '</small><b>' + esc(Q.form || '') + '</b><small>팀 평점 ' + Q.avg + '</small></p></section>' + subs('ug-sb') + '</div><section class="cpx cp-me ug-me" id="uqPanel">' + TH.big(Q.me) + '</section></div>';
  };
  TH.live = function (V) {
    var F = V.flow(18), n = 18;
    return stageL(V, 'ug-lv', '<div class="cp-fl">' + Array.apply(null, Array(n)).map(function (_, i) {
      var v = F ? F[i] : 0, now = i * 5 < V.min || V.over, g = V.goals.filter(function (x) { return Math.min(n - 1, Math.floor(x.t / 5)) === i; });
      return '<i class="' + (!now ? 'z' : v >= 0 ? 'u' : 'o') + (g.length ? ' g' + (g[0].us ? 'u' : 'o') : '') + '" style="--q:' + (now ? Math.round(18 + Math.abs(v) * 82) : 0) + '%"' + (g.length ? ' title="' + esc(g.map(function (x) { return x.t + '분 ' + x.who; }).join(', ')) + '"' : '') + '>' + (g.length ? '<b>' + g[0].t + '\'</b><em>' + esc(g[0].who) + (g.length > 1 ? ' +' + (g.length - 1) : '') + '</em>' : i % 3 === 0 && i * 5 > V.min + 4 && !V.over ? '<small>' + i * 5 + '\'</small>' : '') + '</i>'; }).join('') + '</div><p class="cp-ft"><span><i class="u"></i>우리 공격</span><span><i class="o"></i>상대 공격</span>' + nowLine(V) + '</p>');
  };
