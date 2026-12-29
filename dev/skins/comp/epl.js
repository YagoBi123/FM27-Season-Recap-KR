  TH.mark = 'M2 3H8V17H2Z M8 6H22V14H8 M12 10H19';
  // 프리미어리그: 실제 중계의 화면 짜임. 두 구단 색이 반씩 갈리는 대진 화면, 흰 판에 색 띠가 붙는 순위표와 일정, 형광 판 앞의 선수 기록표, 원근 경기장의 선발 명단.
  // 우리 색은 FM이 준 구단 색, 상대 색은 경기 자료나 구단 그림에서 읽어요. 가운데 표시는 직접 그린 왕관 쓴 공이에요.
  var MARK = '<svg class="is-mk" viewBox="-4 -4 56 72" aria-hidden="true"><path class="o" d="M8 22 4 4l11 8 9-11 9 11 11-8-4 18zM43 42a19 19 0 1 1-38 0 19 19 0 0 1 38 0z"/><path d="M8 22 4 4l11 8 9-11 9 11 11-8-4 18z" fill="currentColor"/><circle cx="24" cy="42" r="19" fill="currentColor"/><path class="c" d="m24 33 8.6 6.2-3.3 10h-10.6l-3.3-10zM24 23.5v9.500M43 38l-10.400 1.200M35.500 57l-6.200-7.800M12.500 57l6.200-7.800M5 38l10.400 1.200" fill="none" stroke-width="3" stroke-linejoin="round"/></svg>';
  var BOLT = '<svg class="is-bt" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h118l60 96h-46l120 164H96L30 150h42z"/><path d="M262 0h138v210l-54-74h40z"/></svg>';
  INK = '#37003c';
  TH.paint = function () { var c = mine(S.data), r = document.documentElement.style, t = c; for (var i = 0; i < 30 && 1.05 / (lum(t) + .05) < 4.6; i++) t = hex(rgb(t).map(function (v) { return v * .93; })); r.setProperty('--is-us', c); r.setProperty('--is-ui', ink(c)); r.setProperty('--is-ut', t); };
  TH.em = MARK;
  TH.wide = function (H) {
    var T = H.T, me = H.me, n = Math.min(6 + H.xr, T.length), at = me ? T.indexOf(me) : 0, a = Math.max(0, Math.min(T.length - n, at - 2 - Math.floor(H.xr / 2))), L = T.slice(a, a + n); if (!n) return '';
    return '<article class="cpx cx-wd"><h2><button type="button" ' + tblGo + '>' + '순위' + '</button><small>' + played(H) + '</small></h2><table><thead><tr><th></th><th>구단</th><th>승</th><th>무</th><th>패</th><th>득실</th><th>승점</th></tr></thead><tbody>' + L.map(function (r) {
      var v = function (k) { return OK(r[k]) ? r[k] : '–'; };
      return '<tr class="' + (r.mine ? 'me' : '') + '"><td class="z-' + esc(r.zone || 'no') + '"' + (H.K.zone(r.zone) ? ' title="' + esc(H.K.zone(r.zone)) + '"' : '') + '>' + r.pos + '</td><td><span>' + crest(H.d, H.K, r.team) + '<em>' + esc(r.team) + '</em></span></td><td>' + v('won') + '</td><td>' + v('drawn') + '</td><td>' + v('lost') + '</td><td>' + sign(+r.gd || 0) + '</td><td><b>' + r.points + '</b></td></tr>'; }).join('') + '</tbody></table></article>';
  };
  LUX = { '': ['s', 'Ewsx', '', 7] };
  TH.big = function (p) {
    return '<button type="button" class="is-ph cp-big" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + BOLT + face(p) + '</button>' + MARK + '<div class="cp-bd"><h2>' + esc(clean(p.name)) + '</h2><p class="cp-ps">' + who(p) + '</p>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    var one = function (a) { var y = a.y / 100, s = .9 + y * .12, x = 50 + (a.x - 50) * (.62 + y * .3); return man(a.p, 'pp', '<i>' + face(a.p) + '</i><span><u>' + (a.p.number || '') + '</u><em>' + esc(last(a.p.name)) + '</em><strong>' + rate(a.p) + '</strong></span>' + tag(a.p), 'left:' + x.toFixed(1) + '%;top:' + ((a.y - 18) / 72 * 80 + 1).toFixed(1) + '%;font-size:' + s.toFixed(2) + 'em;z-index:' + Math.round(a.y)); };
    return '<div class="cp-two is-sq"><div class="cp-l"><section class="is-pi"><svg class="ln" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="M190 24h620l170 552H20z"/><path d="M190 24h620l170 552H20zM106 296h788M392 24l-14 74h244l-14-74M318 576l22-104h320l22 104"/><ellipse cx="500" cy="296" rx="116" ry="62"/></svg>' + Q.xi.map(one).join('') + '<div class="is-sd">' + BOLT + '<b>' + esc(Q.form || '선발 11') + '</b><small>' + (Q.has ? '선발 명단' : '자주 뛴 11명') + '</small>' + crest(Q.d, Q.K, Q.d.club, 'big') + '</div></section>' + subs('is-sb') + '</div><section class="cpx cp-me is-me is-pl" id="uqPanel">' + TH.big(Q.me) + '</section></div>';
  };
