/* 야고비 7 · 시즌 결산 › 시즌 노트 (rn-one-v1, jacob 12-23 "좋다" on 시안 5). The page used to hold four links.
   · page(S, live, mvp)  달마다 어땠나 (each result, league points a game, the widest score of the month) · 기억할 경기 · 감독 노트 + 한 줄 기록.
   Everything is counted from the season's own fixtures (S.fixtures) and S.records. No new read from FM, no timer, no storage of its own:
   the memo is the same 감독 노트 as 홈 and 다이어리 (YG.notesCard). An older season has no memo; a season without fixtures draws nothing. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.rnote) return;
  var E = Y.esc, KO = { W: '승', D: '무', L: '패' };
  var CSS = '#view-review .rn{container-type:inline-size;color:var(--da-text)}#view-review .rn-g{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,.8fr);gap:0 34px;min-height:calc(100vh - 290px)}'
    + '.rn-g>section{display:flex;flex-direction:column;min-width:0}.rn-g>section+section{border-left:1px solid var(--da-edge);padding-left:34px}'
    + '#view-review .rn h3{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;margin:0 0 6px;padding:0;border:0;background:none;font-size:1.25em;font-weight:800;color:var(--da-text)}#view-review .rn h3 small{font-size:14px;font-weight:500;color:var(--da-dim)}'
    + '.rn-l{flex:1;display:grid;grid-auto-rows:minmax(48px,1fr);max-height:110em}.rn-m{display:grid;grid-template-columns:3em 166px minmax(40px,.7fr) 2.8em minmax(0,1.5fr) 7.5em;gap:12px;align-items:center;border-bottom:1px solid var(--da-edge);color:var(--da-dim)}.rn-m>b{font-size:1.15em;color:var(--da-text)}'
    + '.rn-q{display:flex;flex-wrap:wrap;gap:4px}.rn-q i{flex:none;display:grid;place-items:center;width:23px;height:23px;border-radius:4px;font:700 13px/1 inherit;font-style:normal;color:#fff;background:#565d68}.rn-q .W{background:#247a54}.rn-q .L{background:#a8443a}'
    + '.rn-b{height:8px;border-radius:4px;background:var(--da-edge);overflow:hidden}.rn-b u{display:block;height:100%;background:var(--da-gold)}.rn-m em{font-style:normal;font-weight:800;text-align:right;color:var(--da-text);font-variant-numeric:tabular-nums}.rn-m>.rn-o{display:flex;gap:8px;min-width:0;white-space:nowrap}.rn-o span{min-width:0;overflow:hidden;text-overflow:ellipsis}.rn-m>span b{color:var(--da-text)}.rn-m small{font-size:14px;font-weight:700;text-align:right}.rn-m .up{color:var(--da-win)}.rn-m .dn{color:var(--da-loss)}'
    + '#view-review .rn-e{all:unset;box-sizing:border-box;display:grid;grid-template-columns:5px minmax(0,1fr) minmax(0,auto) 3em;gap:14px;align-items:center;min-height:62px;border-bottom:1px solid var(--da-edge);color:var(--da-dim)}#view-review button.rn-e{cursor:pointer}#view-review button.rn-e:is(:hover,:focus-visible){background:var(--da-tint)}.rn-e>i{height:42px;border-radius:3px;background:#7b828d}.rn-e>.W{background:var(--da-win)}.rn-e>.L{background:var(--da-loss)}.rn-e span{display:grid;gap:3px;min-width:0}.rn-e span b{font-size:1.05em;color:var(--da-text)}.rn-e small{font-size:14px}.rn-e em{font-style:normal;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rn-e strong{font-size:1.5em;text-align:right;color:var(--da-text);white-space:nowrap}'
    + '#view-review .rn-n .notes{margin:0 0 22px;padding:0;border:0;border-radius:0;background:none;box-shadow:none;display:block}#view-review .rn-n .nt-lab{display:none}#view-review .rn-n .notes h3{display:none}#view-review .rn-n .nt-add{margin-top:8px}'
    + '.rn-r{display:grid;grid-auto-rows:minmax(clamp(42px,6.4vh,84px),auto)}.rn-r>div{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid var(--da-edge);color:var(--da-dim)}.rn-r b{font-size:1.15em;color:var(--da-text);text-align:right}#view-review .rn-k{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:14px}'
    + '@container(max-width:1250px){#view-review .rn-g{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:26px;min-height:0}.rn-g>section:last-child{grid-column:1/-1;border-left:0;padding-left:0}.rn-g>section+section{padding-left:26px}.rn-m{grid-template-columns:2.8em 160px minmax(24px,.5fr) 2.6em minmax(0,1.4fr);gap:10px}.rn-m small{display:none}.rn-g>section:last-child{display:grid;grid-template-columns:1fr 1fr;gap:0 26px}}'
    + '@container(max-width:760px){#view-review .rn-g,.rn-g>section:last-child{grid-template-columns:minmax(0,1fr)}.rn-g>section+section{border-left:0;padding-left:0}}';
  function css() { if (document.getElementById('rn-css')) return; var s = document.createElement('style'); s.id = 'rn-css'; s.textContent = CSS; document.head.appendChild(s); }
  function md(s) { return +s.slice(5, 7) + '월 ' + +s.slice(8, 10) + '일'; }
  function side(f) { return f.h ? '홈' : '원정'; }
  function games(S) {
    return ((S && S.fixtures) || []).filter(function (f) { return f && KO[f.r] && f.o && /^\d{4}-\d\d-\d\d/.test(f.d || '') && f.gf != null && f.ga != null && !/친선|friendl/i.test(f.c || ''); })
      .sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  }
  function gap(f) { return f.gf - f.ga; }
  function months(F) {
    var M = {}; F.forEach(function (f) { var k = f.d.slice(0, 7); (M[k] = M[k] || []).push(f); });
    var L = Object.keys(M).sort().map(function (k) {
      var lg = M[k].filter(function (f) { return f.l; }), p = lg.reduce(function (t, f) { return t + (f.r === 'W' ? 3 : f.r === 'D' ? 1 : 0); }, 0);
      return { m: +k.slice(5), g: M[k], n: lg.length, v: lg.length ? p / lg.length : null, big: M[k].slice().sort(function (a, b) { return Math.abs(gap(b)) - Math.abs(gap(a)) || b.gf + b.ga - a.gf - a.ga; })[0] };
    });
    var C = L.filter(function (x) { return x.n >= 3; }).sort(function (a, b) { return b.v - a.v; });   // a month of one or two games is never the best or the worst
    if (C.length > 1 && C[0].v > C[C.length - 1].v) { C[0].t = 1; C[C.length - 1].t = -1; }
    return L;
  }
  function moments(F) {
    var by = function (f) { return F.slice().sort(f)[0]; }, last = F[F.length - 1], run = 0; while (run < F.length && F[F.length - 1 - run].r === 'W') run++;
    var win = by(function (a, b) { return gap(b) - gap(a) || b.gf - a.gf; }), los = by(function (a, b) { return gap(a) - gap(b) || b.ga - a.ga; });
    var L = [['가장 크게 이긴 날', win && gap(win) > 0 ? win : null], ['가장 아팠던 날', los && gap(los) < 0 ? los : null], ['시즌 첫 승', F.filter(function (f) { return f.r === 'W'; })[0]],
      [run + '연승의 시작', run >= 3 ? F[F.length - run] : null], ['골이 가장 많이 난 날', by(function (a, b) { return b.gf + b.ga - a.gf - a.ga; })], ['가장 최근 경기', last]], seen = [];
    if (L[4][1] && L[4][1].gf + L[4][1].ga < 4) L[4][1] = null;
    return L.filter(function (x) { return x[1] && seen.indexOf(x[1]) < 0 && seen.push(x[1]); }).sort(function (a, b) { return a[1].d < b[1].d ? -1 : 1; });
  }
  function page(S, live, mvp) {
    var F = games(S); if (!F.length) return '';
    css();
    var kept = {}; if (live) try { (Y.mcStore(Y.state.data).list || []).forEach(function (m) { if (m && m.date) kept[String(m.date).slice(0, 10)] = m.id; }); } catch (e) { }
    var M = months(F).map(function (x) {
      return '<div class="rn-m"><b>' + x.m + '월</b><span class="rn-q">' + x.g.map(function (f) { return '<i class="' + f.r + '" title="' + E(md(f.d) + ' ' + f.o + ' ' + side(f) + ' ' + f.gf + '-' + f.ga) + '">' + KO[f.r] + '</i>'; }).join('') + '</span>'
        + '<span class="rn-b">' + (x.v == null ? '' : '<u style="width:' + Math.round(x.v / 3 * 100) + '%"></u>') + '</span><em>' + (x.v == null ? '–' : x.v.toFixed(2)) + '</em><span class="rn-o"><span>' + E(x.big.o) + ' ' + side(x.big) + '</span><b>' + x.big.gf + '-' + x.big.ga + '</b></span>'
        + '<small class="' + (x.t > 0 ? 'up">가장 좋았던 달' : x.t < 0 ? 'dn">가장 힘들었던 달' : '">') + '</small></div>';
    }).join('');
    var N = moments(F).map(function (x) {
      var f = x[1], id = kept[f.d.slice(0, 10)], tag = id ? 'button type="button" data-rnmc="' + E(id) + '"' : 'div';
      return '<' + tag + ' class="rn-e"><i class="' + f.r + '"></i><span><small>' + md(f.d) + ' · ' + E(f.c || '') + '</small><b>' + x[0] + '</b></span><em>' + E(f.o) + ' ' + side(f) + '</em><strong>' + f.gf + '-' + f.ga + '</strong></' + (id ? 'button' : 'div') + '>';
    }).join('');
    var r = S.records || {}, row = function (t, v) { return v ? '<div>' + t + '<b>' + v + '</b></div>' : ''; }, n = function (v, u) { return v > 0 ? v + u : ''; };
    var R = row('최다 연승', n(r.longestWin, '연승')) + row('최장 무패', n(r.longestUnbeaten, '경기')) + row('무실점', n(r.cleanSheets, '경기')) + row('한 골도 못 넣은 경기', n(r.failedToScore, '경기')) + row('시즌 MVP', mvp ? E(mvp) : '');
    var go = function (v, t) { return '<button type="button" class="linkbtn" data-rvlive="' + v + '">' + t + ' ›</button>'; };
    return '<div class="rn"><div class="rn-g"><section><h3>달마다 어땠나<small>막대와 숫자는 리그 경기당 승점 · 오른쪽은 그 달 점수 차가 가장 큰 경기</small></h3><div class="rn-l">' + M + '</div></section>'
      + '<section><h3>기억할 경기' + (N.indexOf('data-rnmc') > 0 ? '<small>누르면 경기 분석</small>' : '') + '</h3><div class="rn-l">' + N + '</div></section><section>'
      + (live && Y.notesCard ? '<div><h3>감독 노트<small>홈 · 다이어리와 같은 노트</small></h3><div class="rn-n">' + Y.notesCard(Y.state.data) + '</div></div>' : '')
      + '<div>' + (R ? '<h3>시즌 한 줄 기록</h3><div class="rn-r">' + R + '</div>' : '') + '<div class="rn-k">' + go('squad', '선수단') + go('stats', '기록실') + go('market', '이적시장') + '<button type="button" class="linkbtn" data-rvpage="club">신문과 칼럼 ›</button></div></div></section></div></div>';
  }
  function redraw(e) { var b = e.target.closest && e.target.closest('.rn-n'); if (!b || (e.type === 'click' && !e.target.closest('[data-nact]'))) return; setTimeout(function () { if (b.isConnected) b.innerHTML = Y.notesCard(Y.state.data); }, 0); }
  document.addEventListener('submit', redraw); document.addEventListener('click', redraw);
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-rnmc]'); if (!b) return; Y.state.mcDirect = true; Y.state.mcSel = b.getAttribute('data-rnmc'); Y.navGo('analysis'); });
  Y.mods.rnote = { page: page, _: { months: months, moments: moments, games: games } };
})();
