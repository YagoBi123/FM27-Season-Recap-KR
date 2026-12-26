  // 잉글랜드 컵 (FA컵, 리그컵, 커뮤니티 실드): 단판 승부라 두 팀을 한 판에 마주 세우고, 이번 컵에서 지나온 길을 보여 줘요.
  TH.home = function (H) {
    var R = strip(H, 7), eu = H.euro;
    return stage(H, 'uk-st')
      + (R.length ? '<div class="uk-ms" style="--n:' + R.length + '">' + R.map(function (g) { return '<button type="button" class="' + (g.on ? 'on' : g.past ? 'past' : '') + '" ' + g.attr + '>' + crest(H.d, H.K, g.opp) + '<span><small>' + g.date + (g.no ? ' · ' + esc(g.no) : '') + (g.home ? ' ' + g.home : '') + '</small><b' + lng(g.opp) + '>' + esc(g.opp) + '</b></span><strong class="r' + g.res + '">' + (g.sc || g.date) + '</strong></button>'; }).join('') + '</div>' : '')
      + '<div class="cpgr">' + (H.stars.length ? panel('uk-sr', '시즌의 선수', '<div class="g">' + H.stars.map(function (x) { return '<button type="button" ' + open(x[0]) + '><i class="cp-art">' + face(x[0]) + '</i>' + sn(x[0], x[3]) + '<strong>' + x[1] + '</strong><small>' + x[2] + '</small></button>'; }).join('') + '</div>', 'data-v6tab="stats"', eu && eu.n ? '이 대회 ' + eu.w + '승 ' + eu.d + '무 ' + eu.l + '패' : '') : '') + (H.T.length ? panel('cp-tb', '리그 순위', table(H, 5), tblGo, played(H)) : '') + todo(H) + '</div>';
  };
  TH.big = function (p) {
    return '<button type="button" class="cp-big cp-art" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + face(p) + '<strong>' + rate(p) + '</strong></button><div class="cp-bd"><h2>' + esc(clean(p.name)) + '<small>' + who(p) + '</small></h2>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    var B = Q.xi.slice(0, 6), F = Q.xi.slice(6), g = B.shift(); if (g) B.splice(Math.floor(B.length / 2), 0, g);
    var one = function (a) { return man(a.p, 'ph2', face(a.p) + '<span><b>' + (a.p.number || '') + '</b><em>' + esc(last(a.p.name)) + '</em><strong>' + rate(a.p) + '</strong></span>' + tag(a.p)); };
    return '<section class="cp-st uk-ph"><p class="cp-hd"><b>' + (Q.has ? '선발 11' : '자주 뛴 11명') + '</b><span>' + esc(Q.form || '') + '</span></p><div class="r1">' + B.map(one).join('') + '</div><div class="r2">' + F.map(one).join('') + '</div></section><div class="uk-b2"><section class="cpx cp-me uk-me" id="uqPanel">' + TH.big(Q.me) + '</section>' + subs('uk-sb') + '</div>';
  };
  TH.live = function (V) {
    var F = V.flow(45);
    return stageL(V, 'uk-lv', '<div class="cp-fl">' + (F ? '<div class="b">' + F.map(function (v, i) { var on = i * 2 < V.min || V.over; return '<i class="' + (!on ? 'z' : v >= 0 ? 'u' : 'o') + '" style="--q:' + (on ? Math.round(12 + Math.abs(v) * 88) : 6) + '%"></i>'; }).join('') + '</div>' : '<p>기록이 조금 더 모이면 경기 흐름이 그려져요.</p>')
      + flags(V, 'gg') + '</div><p class="cp-ft">' + (F ? '<span>위는 우리 공격, 아래는 상대 공격</span>' : '') + nowLine(V) + '</p>');
  };
