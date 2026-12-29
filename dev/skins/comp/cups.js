  TH.mark = 'M2 4H10V16H2 M10 10H16 M16 6H23V14H16Z';
  // 잉글랜드 컵 (FA컵, 리그컵, 커뮤니티 실드): 단판 승부라 두 팀을 한 판에 마주 세우고, 이번 컵에서 지나온 길을 보여 줘요.
  LUX = { '': ['f', 'Aosx', 'fa'], lc: ['k', 'Cosx', 'lc'], shield: ['f', 'Sfsx', 'shield'] };
  TH.big = function (p) {
    return '<button type="button" class="cp-big cp-art" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + face(p) + '<strong>' + rate(p) + '</strong></button><div class="cp-bd"><h2>' + esc(clean(p.name)) + '<small>' + who(p) + '</small></h2>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    var B = Q.xi.slice(0, 6), F = Q.xi.slice(6), g = B.shift(); if (g) B.splice(Math.floor(B.length / 2), 0, g);
    var one = function (a) { return man(a.p, 'ph2', face(a.p) + '<span><b>' + (a.p.number || '') + '</b><em>' + esc(last(a.p.name)) + '</em><strong>' + rate(a.p) + '</strong></span>' + tag(a.p)); };
    return '<section class="cp-st uk-ph"><p class="cp-hd"><b>' + (Q.has ? '선발 11' : '자주 뛴 11명') + '</b><span>' + esc(Q.form || '') + '</span></p><div class="r1">' + B.map(one).join('') + '</div><div class="r2">' + F.map(one).join('') + '</div></section><div class="uk-b2"><section class="cpx cp-me uk-me" id="uqPanel">' + TH.big(Q.me) + '</section>' + subs('uk-sb') + '</div>';
  };
