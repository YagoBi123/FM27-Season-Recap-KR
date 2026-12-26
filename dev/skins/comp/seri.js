  // 세리에A: 깎은 보석 같은 푸른 면 앞에 선수가 서고, 판은 모두 아래로 좁아져요. 선발 11명은 한 줄로 선 카드예요.
  TH.home = function (H) {
    var R = strip(H, 8);
    return stage(H, 'ur-st')
      + (R.length ? '<div class="ur-ms" style="--n:' + R.length + '">' + R.map(function (g) { return '<button type="button" class="' + (g.on ? 'on' : g.past ? 'past' : '') + '" ' + g.attr + '><small>' + g.date + (g.home ? ' ' + g.home : '') + '</small><span>' + crest(H.d, H.K, g.opp) + '<b' + lng(g.opp) + '>' + esc(g.opp) + '</b></span><strong class="r' + g.res + '">' + (g.sc || g.w) + '</strong></button>'; }).join('') + '</div>' : '')
      + '<div class="ur-bt">' + (H.stars.length ? '<div class="ur-sr">' + H.stars.map(function (x) { return '<button type="button" class="cp-art" ' + open(x[0]) + '>' + face(x[0]) + '<span><strong>' + x[1] + '</strong><small>' + x[2] + '</small></span>' + sn(x[0], x[3]) + '</button>'; }).join('') + '</div>' : '') + (H.T.length ? panel('cp-tb', '순위', table(H, 5), tblGo, played(H)) : '') + todo(H) + '</div>';
  };
  TH.big = function (p) {
    return '<button type="button" class="cp-big cp-art" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + face(p) + '</button><div class="cp-bd"><h2>' + esc(clean(p.name)) + '<small>' + who(p) + '</small></h2>' + stats(p) + '</div><div class="cp-rt"><strong>' + rate(p) + '</strong><small>시즌 평점</small><button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    return '<section class="cp-st ur-ph"><p class="cp-hd"><b>' + (Q.has ? '선발 11' : '자주 뛴 11명') + '</b>' + (Q.form ? '<span>' + esc(Q.form) + '</span>' : '') + '</p><div class="g">' + Q.xi.map(function (a) { return man(a.p, 'cd', '<u>' + (a.p.number || '') + '</u>' + face(a.p) + '<span><b>' + esc(last(a.p.name)) + '</b><small>' + esc(a.pos) + '</small><strong>' + rate(a.p) + '</strong></span>' + tag(a.p)); }).join('') + '</div></section><div class="ur-b2"><section class="cpx cp-me ur-me" id="uqPanel">' + TH.big(Q.me) + '</section>' + subs('ur-sb') + '</div>';
  };
  TH.live = function (V) {
    var F = V.flow(30), s = '';
    if (F) F.forEach(function (v, i) { var on = i * 3 < V.min || V.over, a = on ? Math.max(5, Math.abs(v) * 48) : 3, x = i * 30; s += '<path class="' + (!on ? 'z' : v >= 0 ? 'u' : 'o') + '" d="M' + (x + 1) + ' 50h28l-14 ' + (v >= 0 || !on ? -a : a).toFixed(1) + 'z"/>'; });
    var gc = function (g) { return '<div class="ur-g ' + (g.us ? 'us' : '') + '">' + (g.p ? face(g.p) : crest(V.d, V.K, g.home ? V.h : V.a, 'big')) + '<span><strong>' + g.t + '\'</strong><b>' + esc(g.who) + '</b><small>' + (g.n ? '시즌 ' + g.n + '호 골' : g.og ? '자책골' : '골') + '</small></span></div>'; };
    return stageL(V, 'ur-lv', '<div class="cp-md"><div class="us-gs">' + (V.goals.length ? V.goals.slice(-5).map(gc).join('') : '<p>아직 골이 없어요</p>') + '</div><div class="cp-fl"><small class="u">우리 공격</small><small class="o">상대 공격</small>' + (F ? '<svg viewBox="0 0 900 100" preserveAspectRatio="none" aria-hidden="true">' + s + '</svg>' : '<p>기록이 조금 더 모이면 경기 흐름이 그려져요.</p>') + '</div></div>' + (V.now ? '<p class="cp-ft">' + nowLine(V) + '</p>' : ''));
  };
