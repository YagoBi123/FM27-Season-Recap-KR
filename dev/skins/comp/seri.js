  TH.mark = 'M9 2H15L22 8V12L15 18H9L2 12V8Z M7 10L12 5L17 10L12 15Z';
  // 세리에A: 깎은 보석 같은 푸른 면 앞에 선수가 서고, 판은 모두 아래로 좁아져요. 선발 11명은 한 줄로 선 카드예요.
  LUX = { '': ['c', 'Pptx', 'seri'], cit: ['c', 'Dpox', 'cit'], sci: ['c', 'Mpfx', 'sci'] };
  TH.big = function (p) {
    return '<button type="button" class="cp-big cp-art" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + face(p) + '</button><div class="cp-bd"><h2>' + esc(clean(p.name)) + '<small>' + who(p) + '</small></h2>' + stats(p) + '</div><div class="cp-rt"><strong>' + rate(p) + '</strong><small>시즌 평점</small><button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    return '<section class="cp-st ur-ph"><p class="cp-hd"><b>' + (Q.has ? '선발 11' : '자주 뛴 11명') + '</b>' + (Q.form ? '<span>' + esc(Q.form) + '</span>' : '') + '</p><div class="g">' + Q.xi.map(function (a) { return man(a.p, 'cd', '<u>' + (a.p.number || '') + '</u>' + face(a.p) + '<span><b>' + esc(last(a.p.name)) + '</b><small>' + esc(a.pos) + '</small><strong>' + rate(a.p) + '</strong></span>' + tag(a.p)); }).join('') + '</div></section><div class="ur-b2"><section class="cpx cp-me ur-me" id="uqPanel">' + TH.big(Q.me) + '</section>' + subs('ur-sb') + '</div>';
  };
