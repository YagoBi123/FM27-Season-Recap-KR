//#p 선수가 한쪽에 서고 두 팀이 두 줄로 (유로파, 라리가, 스페인 슈퍼컵). f 는 좌우를 바꾼 것
  HERO.p = HERO.f = function (H) {
    var one = function (t) { return '<div>' + t.cr + nm(t) + val(t) + '</div>'; };
    return '<div class="cx-lf"><p class="cx-cn">' + H.em + H.cn + '</p><div class="cx-mu">' + H.h1 + '<div>' + one(H.a) + one(H.b) + '</div></div>' + H.dtl + H.bt + '</div>' + H.pl + H.cap;
  };
//#d 가운데 표시를 두고 두 팀이 마주 서요 (FA컵, 코파 델 레이, 코파 이탈리아, 독일 슈퍼컵)
  HERO.d = function (H) {
    var lv = H.leg, one = function (t, c) { return '<div class="cx-tm ' + c + '"><div><small>' + (t.ha || '&nbsp;') + '</small>' + nm(t) + '<p>' + esc(t.ln) + '</p></div>' + t.cr + (lv && !t.none ? val(t) : '') + '</div>'; };
    return one(H.a, 'l') + '<div class="cx-mid">' + H.em + H.h1 + '</div>' + one(H.b, 'r') + '<div class="cx-ft"><b>' + H.cn + '</b>' + H.dtl + H.bt + '</div>';
  };
//#c 선수가 가운데, 두 팀이 양쪽 (세리에A, 이탈리아 슈퍼컵)
  HERO.c = function (H) {
    var one = function (t, c) { return '<div class="cx-sd ' + c + '">' + t.cr + nm(t) + val(t) + '</div>'; };
    return '<p class="cx-cn">' + H.em + H.cn + '</p>' + one(H.a, 'l') + H.pl + one(H.b, 'r') + H.h1 + H.dtl + H.bt;
  };
//#b 왼쪽에 선수, 오른쪽에 검은 전광판 (분데스리가)
  HERO.b = function (H) {
    return H.pl + '<div class="cx-bd"><div class="cx-bh">' + H.em + '<b>' + H.cn + '</b>' + H.h1 + '</div>' + [H.a, H.b].map(function (t) { return '<div class="cx-br">' + t.cr + nm(t, 1) + val(t) + '</div>'; }).join('') + '<div class="cx-bf">' + H.dtl + H.bt + '</div></div>';
  };
//#t 큰 우승컵 표시 옆에 대진 (카라바오컵, DFB 포칼)
  HERO.t = function (H) {
    var lv = H.leg, one = function (t) { return t.cr + nm(t) + (lv && !t.none ? val(t) : ''); };
    return '<div class="cx-big">' + H.em + '</div><div class="cx-lf"><p class="cx-cn">' + H.cn + '</p>' + H.h1 + '<div class="cx-vs">' + one(H.a) + '<i></i>' + one(H.b) + '</div>' + H.dtl + H.bt + '</div>';
  };
//#h 반으로 나뉜 바탕 가운데에 흰 방패 (커뮤니티 실드)
  HERO.h = function (H) {
    var one = function (t, c) { return '<div class="cx-hf ' + c + '"><div>' + t.cr + nm(t) + '<small>' + [t.ha, t.ps].filter(Boolean).join(', ') + '</small></div>' + '</div>'; };
    return one(H.a, 'l') + one(H.b, 'r') + '<div class="cx-mid">' + H.em + H.h1 + '<b>' + H.cn + '</b>' + H.dtl + H.bt + '</div>';
  };
//#w 물결 위에 유럽에서 지나온 경기, 가운데 큰 고리 (컨퍼런스)
  HERO.w = function (H) {
    if (H.live) return [H.a, H.b].map(function (t, i) { return '<div class="cx-dot big" style="left:' + (i ? 81 : 19) + '%">' + t.cr + nm(t, 1) + '<small>' + t.ha + '</small></div>'; }).join('') + '<div class="cx-ring"><p class="cx-cn">' + H.cn + '</p>' + H.h1 + H.dtl + '</div>';
    var R = strip(H, 6), at = R.map(function (g) { return g.on; }).indexOf(true), eu = H.euro, k = at < 0 ? R.filter(function (g) { return g.past; }).length : at, A = R.slice(0, k).slice(-3), B = R.slice(at < 0 ? k : k + 1).slice(0, 2);
    var dot = function (g, x, y, c) { return '<button type="button" class="cx-dot ' + c + '" style="left:' + x + '%;top:' + y + 'em" ' + g.attr + '>' + crest(H.d, H.K, g.opp) + '<b>' + (g.past && g.sc ? g.sc : g.date) + '</b><small>' + esc(g.opp) + '</small></button>'; };
    return '<h2 class="cx-hd">' + (eu && eu.n ? '유럽에서 ' + eu.games.length + '경기 중 ' + eu.n + '경기를 지났어요' : H.me && H.me.played ? H.me.played + '경기를 치렀어요' : '새 시즌이 시작돼요') + '</h2>'
      + A.map(function (g, i) { i += 3 - A.length; return dot(g, [8, 21, 33.5][i], [15.4, 8.2, 16.6][i], ''); }).join('') + B.map(function (g, i) { return dot(g, [78, 92][i], [14.8, 7.4][i], 'nx'); }).join('')
      + '<div class="cx-ring"><p class="cx-cn">' + H.cn + '</p>' + H.h1 + '<div>' + H.a.cr + '<b>' + esc(H.a.sh) + '</b>' + (H.opp ? (H.leg ? '<small>1차전 ' + H.a.dg + '-' + H.b.dg + '</small>' : '<i></i>') + '<b>' + esc(H.b.sh) + '</b>' + H.b.cr : '') + '</div>' + H.dtl + '</div>' + H.bt;
  };
//#n 밤 경기장 가운데 대회 표시와 가는 별 (챔피언스리그)
  HERO.n = function (H) {
    var one = function (t, c) { return '<div class="cx-tm ' + c + '">' + t.cr + nm(t, 1) + '<p>' + t.ps + form(H.K, t.row) + '</p></div>'; }, sc = H.leg;
    return '<img class="cx-sky" src="/np-stad.webp" alt=""><svg class="cx-star" viewBox="-110 -110 220 220" aria-hidden="true">' + ['#8ea2ff', '#7fd4ff', '#dfe6ff', '#b79cff', '#6f86ff'].map(function (c, i) { return '<path transform="scale(' + (1 - i * .07) + ')" stroke="' + c + '" d="' + SP + '"/>'; }).join('') + '</svg>'
      + one(H.a, 'l') + '<div class="cx-mid">' + mark(H) + '<small>' + H.cn + '</small>' + H.h1 + H.dtl + (sc ? '<div class="cx-leg"><b>' + H.a.dg + '</b><i>' + (H.leg ? '1차전' : '') + '</i><b>' + H.b.dg + '</b></div>' : '') + '</div>' + one(H.b, 'r') + H.bt;
  };
//#s 보랏빛 밤 경기장 위에 흰 중계판 (프리미어리그)
  HERO.s = function (H) {
    var lv = H.st === 'live', one = function (t, c) { return '<div class="' + c + '">' + t.cr + '<div>' + nm(t, 1) + '<small>' + (t.row && t.row.played !== 0 ? t.row.pos + '위, ' + t.row.points + '점' : t.none ? t.ps : t.ha) + '</small></div>' + form(H.K, t.row) + '</div>'; };
    return '<img class="cx-sky" src="/np-stad.webp" alt=""><div class="cx-tt">' + H.em + '<div><b>' + H.cn + '</b><small>' + esc(H.dt) + '</small></div></div><div class="cx-bo">' + one(H.a, 'l') + '<strong' + (H.ko && !lv ? ' class="k"' : '') + '>' + esc(H.big.join('')) + '</strong>' + one(H.b, 'r') + '</div><div class="cx-un">' + (H.win ? '<em>' + esc(H.win) + '</em>' : '') + H.bt + '</div>';
  };
