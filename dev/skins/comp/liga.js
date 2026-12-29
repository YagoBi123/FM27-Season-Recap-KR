  TH.mark = 'M2 3H10V9H2Z M13 3H21V9H13Z M7 12H15V18H7Z';
  // 라리가: 둥근 조각이 맞물려요. 앞뒤 아홉 경기가 조각 아홉 장이 되고, 경기 중에는 5분마다 조각 하나가 채워져요.
  LUX = { '': ['l', 'Ktkx', 'liga'], cdr: ['d', 'Tokx', 'cdr'], sce: ['l', 'Vfkx', 'sce'] };
  TH.big = function (p) {
    return '<div class="ug-pt cp-art"><button type="button" class="cp-big" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + face(p) + '</button><strong>' + rate(p) + '<small>평점</small></strong></div><div class="cp-bd"><h2>' + esc(clean(p.name)) + '</h2><p class="cp-ps">' + who(p) + '</p>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    return '<div class="cp-two"><div class="cp-l"><section class="ug-mo">' + Q.xi.map(function (a, i) { return man(a.p, 'mo t' + [3, 0, 2, 1, 4, 1, 4, 0, 3, 2, 1][i % 11], face(a.p) + '<u>' + (a.p.number || '') + '</u><span><em>' + esc(last(a.p.name)) + '</em><strong>' + rate(a.p) + '</strong></span>' + tag(a.p)); }).join('') + '<p class="cp-fm"><small>' + (Q.has ? '선발 11' : '자주 뛴 11명') + '</small><b>' + esc(Q.form || '') + '</b><small>팀 평점 ' + Q.avg + '</small></p></section>' + subs('ug-sb') + '</div><section class="cpx cp-me ug-me" id="uqPanel">' + TH.big(Q.me) + '</section></div>';
  };
