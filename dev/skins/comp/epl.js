  // 프리미어리그: 실제 중계의 화면 짜임. 두 구단 색이 반씩 갈리는 대진 화면, 흰 판에 색 띠가 붙는 순위표와 일정, 형광 판 앞의 선수 기록표, 원근 경기장의 선발 명단.
  // 우리 색은 FM이 준 구단 색, 상대 색은 경기 자료나 구단 그림에서 읽어요. 가운데 표시는 직접 그린 왕관 쓴 공이에요.
  var MARK = '<svg class="is-mk" viewBox="-4 -4 56 72" aria-hidden="true"><path class="o" d="M8 22 4 4l11 8 9-11 9 11 11-8-4 18zM43 42a19 19 0 1 1-38 0 19 19 0 0 1 38 0z"/><path d="M8 22 4 4l11 8 9-11 9 11 11-8-4 18z" fill="currentColor"/><circle cx="24" cy="42" r="19" fill="currentColor"/><path class="c" d="m24 33 8.6 6.2-3.3 10h-10.6l-3.3-10zM24 23.5v9.500M43 38l-10.400 1.200M35.500 57l-6.200-7.800M12.500 57l6.200-7.800M5 38l10.400 1.200" fill="none" stroke-width="3" stroke-linejoin="round"/></svg>';
  var BOLT = '<svg class="is-bt" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h118l60 96h-46l120 164H96L30 150h42z"/><path d="M262 0h138v210l-54-74h40z"/></svg>';
  INK = '#37003c';
  TH.paint = function () { var c = mine(S.data), r = document.documentElement.style, t = c; for (var i = 0; i < 30 && 1.05 / (lum(t) + .05) < 4.6; i++) t = hex(rgb(t).map(function (v) { return v * .93; })); r.setProperty('--is-us', c); r.setProperty('--is-ui', ink(c)); r.setProperty('--is-ut', t); };
  function cd(n) { var c = code(n); return '<h1 class="k' + (/[가-힣]/.test(c) ? 'h' : 'l') + ' n' + len(c) + '" title="' + esc(n) + '">' + fit(c) + '</h1>'; }
  function team(H, n, home) {
    var r = row(H.T, n), us = n === H.d.club; if (us && H.me) r = H.me;
    return '<div class="is-h ' + (home ? 'l' : 'r') + '">' + BOLT + cd(n) + '<div class="is-in">' + crest(H.d, H.K, n, 'big') + '<p><b>' + esc(n) + '</b><span>' + (r && r.played !== 0 ? r.pos + '위, ' + r.points + '점' : home ? '홈' : '원정') + '</span>' + form(H.K, r) + '</p></div></div>';
  }
  function tbl(H) {
    var T = H.T, me = H.me, n = Math.min(8, T.length), at = me ? T.indexOf(me) : 0, a = Math.max(0, Math.min(T.length - n, at - 3)), L = T.slice(a, a + n); if (!n) return '';
    return '<article class="cpx is-tb"><h2><button type="button" ' + tblGo + '>' + esc(H.d.division || '순위표') + '</button><small>' + played(H) + '</small></h2><table><thead><tr><th></th><th></th><th>승</th><th>무</th><th>패</th><th>득실</th><th>승점</th></tr></thead><tbody>' + L.map(function (r) {
      var v = function (k) { return OK(r[k]) ? r[k] : '–'; };
      return '<tr class="' + (r.mine ? 'me' : '') + '"><td class="z-' + esc(r.zone || 'no') + '"' + (H.K.zone(r.zone) ? ' title="' + esc(H.K.zone(r.zone)) + '"' : '') + '>' + r.pos + '</td><td><span>' + crest(H.d, H.K, r.team) + '<em>' + esc(r.team) + '</em></span></td><td>' + v('won') + '</td><td>' + v('drawn') + '</td><td>' + v('lost') + '</td><td>' + sign(+r.gd || 0) + '</td><td><b>' + r.points + '</b></td></tr>'; }).join('') + '</tbody></table></article>';
  }
  function fix(H) {
    var R = strip(H, 7); if (!R.length) return '';
    return '<article class="cpx is-fx"><div class="is-gr">' + BOLT + '<h2><button type="button" data-v6tab="matches">경기 일정</button></h2>' + MARK + '</div><div class="is-ls">' + R.map(function (g) {
      var h = g.home !== '원정', us = H.d.club, A = h ? us : g.opp, B = h ? g.opp : us, one = function (n, r) { var c = code(n); return '<b class="' + (n === us ? 'u' : '') + (len(c) < c.length ? ' sm' : '') + '" title="' + esc(n) + '">' + esc(c) + '</b>' + crest(H.d, H.K, n); };
      return '<button type="button" class="' + (g.on ? 'on' : g.past ? 'p' : 'f') + '" ' + g.attr + '><small>' + g.date + '</small><span class="a">' + one(A) + '</span><strong>' + (g.past ? g.sc.replace('-', ' - ') : g.on ? g.sc : 'VS') + '</strong><span class="b">' + one(B) + '</span></button>'; }).join('') + '</div></article>';
  }
  function rec(H) {
    var P = (H.d.squad || []).filter(function (p) { return p && p.name && (+p.goals > 0 || +p.assists > 0); }).sort(function (a, b) { return (+b.goals || 0) - (+a.goals || 0) || (+b.assists || 0) - (+a.assists || 0); }).slice(0, 4), s = P[0] || H.star; if (!s) return ''; if (!P.length) P = [s];
    return '<article class="cpx is-pl"><button type="button" class="is-ph cp-big" ' + open(s) + ' aria-label="' + esc(clean(s.name)) + ' 선수 창 열기">' + BOLT + face(s) + '</button>' + MARK + '<div class="is-bd"><h2><button type="button" data-v6tab="stats">' + esc(clean(s.name)) + '</button><small>팀 최다 골</small></h2><table><thead><tr><th></th><th>골</th><th>도움</th><th>평점</th></tr></thead><tbody>' + P.map(function (p) { return '<tr data-pid="' + esc(p.name) + '"' + pid(p.id) + '><td><em>' + esc(last(p.name)) + '</em></td><td>' + (p.goals || 0) + '</td><td>' + (p.assists || 0) + '</td><td>' + (+p.rating > 0 ? n1(p.rating, 1) : '–') + '</td></tr>'; }).join('') + '</tbody></table></div></article>';
  }
  TH.home = function (H) {
    var d = H.d, opp = H.opp, hm = !H.away, two = !!opp, A = hm ? d.club : opp, B = hm ? opp : d.club, lv = H.st === 'live';
    var ck = '<div class="is-ck"><strong>' + H.big.join(lv ? ' ' : '') + '</strong>' + (lv ? '<span>' + esc(H.dt.split(' ')[0]) + '</span>' : '') + '</div>';
    var bar = '<div class="is-br"><b class="cp">' + pack('complogo', H.cn, 'lg') + esc(H.comp) + '</b><span>' + esc(H.dt) + '</span>' + (H.win ? '<em>' + esc(H.win) + '</em>' : '') + btns(H) + '</div>';
    return '<section class="is-st is-two' + (two ? '' : ' one') + '" style="' + (two ? pair(d, crest(d, H.K, opp), '', hm) : vars(mine(d), mine(d))) + '">' + (two ? team(H, A, true) + team(H, B, false) : team(H, d.club, true) + '<div class="is-h r">' + BOLT + (H.me ? '<p class="is-rc">' + [[H.me.won, '승'], [H.me.drawn, '무'], [H.me.lost, '패']].map(function (v) { return '<b>' + esc(v[0] == null ? '-' : v[0]) + '<i>' + v[1] + '</i></b>'; }).join('') + '</p>' : '') + '</div>') + MARK + ck + bar + '</section>'
      + '<div class="cpgr is-g">' + tbl(H) + fix(H) + rec(H) + todo(H, 'is-td') + '</div>';
  };
  TH.big = function (p) {
    return '<button type="button" class="is-ph cp-big" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + BOLT + face(p) + '</button>' + MARK + '<div class="cp-bd"><h2>' + esc(clean(p.name)) + '</h2><p class="cp-ps">' + who(p) + '</p>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    var one = function (a) { var y = a.y / 100, s = .9 + y * .12, x = 50 + (a.x - 50) * (.62 + y * .3); return man(a.p, 'pp', '<i>' + face(a.p) + '</i><span><u>' + (a.p.number || '') + '</u><em>' + esc(last(a.p.name)) + '</em><strong>' + rate(a.p) + '</strong></span>' + tag(a.p), 'left:' + x.toFixed(1) + '%;top:' + ((a.y - 18) / 72 * 80 + 1).toFixed(1) + '%;font-size:' + s.toFixed(2) + 'em;z-index:' + Math.round(a.y)); };
    return '<div class="cp-two is-sq"><div class="cp-l"><section class="is-pi"><svg class="ln" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="M190 24h620l170 552H20z"/><path d="M190 24h620l170 552H20zM106 296h788M392 24l-14 74h244l-14-74M318 576l22-104h320l22 104"/><ellipse cx="500" cy="296" rx="116" ry="62"/></svg>' + Q.xi.map(one).join('') + '<div class="is-sd">' + BOLT + '<b>' + esc(Q.form || '선발 11') + '</b><small>' + (Q.has ? '선발 명단' : '자주 뛴 11명') + '</small>' + crest(Q.d, Q.K, Q.d.club, 'big') + '</div></section>' + subs('is-sb') + '</div><section class="cpx cp-me is-me is-pl" id="uqPanel">' + TH.big(Q.me) + '</section></div>';
  };
  TH.live = function (V) {
    var F = V.flow(45), m = V.m, us = HEX.test(V.d.color || '') ? '' : V.mh ? m.hcol : m.acol, op = V.mh ? m.acol : m.hcol, nm = function (h) { return '<div class="is-tm ' + (h ? 'l' : 'r') + '">' + BOLT + crest(V.d, V.K, h ? V.h : V.a, 'big') + '<b' + (clean(h ? V.h : V.a).length > 7 ? ' class="s"' : '') + ' title="' + esc(h ? V.h : V.a) + '">' + esc(h ? V.h : V.a) + '</b></div>'; };
    if (us) V.d = Object.assign({}, V.d, { color: us });
    var gl = function (h) { return '<p class="' + (h ? 'l' : 'r') + '">' + V.goals.filter(function (g) { return g.home === h; }).slice(-4).map(function (g) { return '<span><b>' + esc(g.who) + '</b> ' + g.t + '\'' + (g.n ? '<em>시즌 ' + g.n + '호</em>' : '') + '</span>'; }).join('') + '</p>'; };
    return '<div class="cp-st is-lv is-two" style="' + pair(V.d, crest(V.d, V.K, V.mh ? V.a : V.h), op, V.mh) + '"><div class="is-bug">' + nm(true) + '<strong class="l">' + V.hs + '</strong>' + MARK + '<strong class="r">' + V.as + '</strong>' + nm(false) + '</div><div class="is-un">' + gl(true) + '<div class="is-ck"><strong>' + (V.clock || V.per) + '</strong>' + (V.clock ? '<span>' + V.per + '</span>' : '') + '</div>' + gl(false) + '</div>'
      + (F ? '<div class="cp-fl">' + F.map(function (v, i) { var on = i * 2 < V.min || V.over, up = v >= 0 === V.mh; return '<i class="' + (!on ? 'z' : up ? 'a' : 'b') + '" style="--q:' + (on ? Math.round(10 + Math.abs(v) * 90) : 4) + '%"></i>'; }).join('') + V.goals.map(function (g) { return '<u class="' + (g.home ? 'a' : 'b') + '" style="left:' + Math.min(99, g.t / .9).toFixed(1) + '%"></u>'; }).join('') + '</div>' : '')
      + '<p class="cp-ft"><span><i class="a"></i>' + esc(code(V.h)) + ' 공격</span><span><i class="b"></i>' + esc(code(V.a)) + ' 공격</span>' + nowLine(V) + '</p></div>';
  };
