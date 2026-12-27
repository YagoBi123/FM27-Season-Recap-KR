  // 챔피언스리그: 밤 경기장, 가운데 하얀 별 안의 시계, 양 끝이 구단 색으로 물드는 푸른 띠, 별 모서리를 따라 도는 무지개 빛.
  TH.euro = /챔피언스|champions/i;
  var STAR = '<svg class="nv-s" viewBox="0 0 200 190" aria-hidden="true"><path d="M91.200 13.300Q100 -4 108.800 13.300L125.500 51.500Q129.300 60 138.500 61L180.500 65.400Q199.500 67.500 185.300 80.300L153.900 108.600Q147 114.800 149 123.900L158 165Q162 183.700 145.500 174L109 152.600Q100 147.500 91 152.600L54.500 174Q38 183.700 42 165L51 123.900Q53 114.800 46.100 108.600L14.700 80.300Q.5 67.500 19.500 65.400L61.500 61Q70.700 60 74.500 51.500z"/></svg>';
  // 가운데 큰 표시: 그래픽 폴더의 대회 로고, 없으면 별
  function mark(H) { var u = '/img/complogo/' + encodeURIComponent(H.cn || ''); return (!H.cn || MISS[u] || H.st === 'live' ? '' : '<span class="nv-lg"><img class="cp-pk nv-li" src="' + u + '" alt="' + esc(H.cn) + '"></span>') + STAR; }
  LUX = { '': ['n', 'osx', '', 6] };
  TH.big = function (p) {
    return STAR + (p.number ? '<i class="no">' + p.number + '</i>' : '') + '<button type="button" class="cp-big" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + face(p) + '</button><div class="nm"><div><h2>' + esc(clean(p.name)) + '</h2><p>' + who(p) + '</p></div><strong>' + rate(p) + '<small>평점</small></strong></div>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button>';
  };
  TH.squad = function (Q) {
    var GR = ['골키퍼', '수비수', '미드필더', '공격수'], v = function (x) { return '<u>' + (+x ? x : '-') + '</u>'; };
    var one = function (p, pos) { return man(p, 'ln', '<b>' + (p.number || '') + '</b><i>' + face(p) + '</i><em>' + esc(clean(p.name)) + '</em><small>' + esc(pos) + '</small>' + v(p.apps) + v(p.goals) + v(p.assists) + '<strong>' + rate(p) + '</strong>' + tag(p)); };
    return '<div class="nv-q"><section class="cpx nv-xi"><h2><b>' + (Q.has ? '선발 11' : '자주 뛴 11명') + (Q.form ? ', ' + esc(Q.form) : '') + '</b><small><u>경기</u><u>골</u><u>도움</u><u>평점</u></small></h2>' + GR.map(function (g, k) { var L = Q.xi.filter(function (a) { return a.ln === k; }); return L.length ? '<h3>' + g + '</h3>' + L.map(function (a) { return one(a.p, a.pos); }).join('') : ''; }).join('') + '</section><section class="nv-me" id="uqPanel">' + TH.big(Q.me) + '</section>' + panel('nv-sb', '교체 선수', Q.sub.slice(0, 12).map(function (p) { return man(p, 'ln', '<b>' + (p.number || '') + '</b><i>' + face(p) + '</i><em>' + esc(clean(p.name)) + '</em><small>' + esc(short(Q.K.pos(p))) + '</small><strong>' + rate(p) + '</strong>' + tag(p)); }).join('') + '<p class="cpe">' + side() + '</p>', '', '출전 시간 많은 순') + '</div>';
  };
  // 경기 흐름은 무지개 빛 다섯 줄이 되어, 밀어붙인 쪽으로 휘어요
