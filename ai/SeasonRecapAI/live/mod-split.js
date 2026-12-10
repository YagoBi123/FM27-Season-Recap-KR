/* 야고비 6.0.1 · 📚 기록된 경기 합계의 두 보기 (mod-split.js, dl-split-v1; jacob 12-10 데이터랩 꾸러미 "추천 5개 전부" ①②)
 *  · opp  상대 모양별: 상대가 킥오프 때 선 모양(저장된 경기 기록의 상대 선발 위치 → app.js shapeOfPos, 우리 모양과 같은 이름 짓기)마다
 *         경기 · 승무패 · 득실 · 경기당 승점. 3경기 넘게 만난 모양 가운데 승점이 가장 적은 모양을 ⚠ 로 짚는다.
 *  · cmp  구간 비교: 홈 vs 원정 · 앞 절반 vs 뒤 절반 · 고른 날 앞 vs 뒤 (전술 바꾼 날이 기본) · 우리 모양 A vs B 를 좌우 두 칸으로.
 * Loaded only when one of the two chips is pressed (modPiece from app.js mcSeason). Reads the same X rows the card already has
 * (야고비가 기록한 경기 + its stored men/stats). Writes nothing except its own choices (yagobi.mtc.cmp / yagobi.mtc.cut). Never commands FM.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.split || !window.YG_IN) return;
  var H = window.YG_IN(), esc = H.esc, num = H.num;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem('yagobi.mtc.' + k) || ''; localStorage.setItem('yagobi.mtc.' + k, v); } catch (e) { } return ''; }
  function nm(n) { try { return H.lastName(H.cleanName(n)); } catch (e) { return String(n || ''); } }
  function pts(x) { return x.res === 'w' ? 3 : x.res === 'd' ? 1 : 0; }
  function css() {
    if (document.getElementById('dsp-css')) return;
    var s = document.createElement('style'); s.id = 'dsp-css';
    s.textContent = '.dsp .mtc-sr.thin{opacity:.62}.dsp .mtc-sr.hard{background:color-mix(in srgb,var(--loss) 14%,transparent);border-radius:6px}.dsp .mtc-sr.hard b{color:var(--ink)}'
      + '.dsp-say{margin:8px 0 0;font-size:12.5px;line-height:1.55;color:var(--ink)}.dsp-say a{cursor:pointer;color:var(--acc);text-decoration:underline}.dsp-note{margin:6px 0 0;font-size:11.5px;color:var(--faint)}'
      + '.dsp-sub{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px}.dsp-sub button{font:inherit;font-size:11.5px;padding:2px 9px;border-radius:7px;border:1px solid var(--line);background:transparent;color:var(--muted);cursor:pointer}.dsp-sub button.on{border-color:var(--acc);color:var(--ink);background:var(--soft)}'
      + '.dsp-cut{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);margin:0 0 8px}.dsp-cut select{font:inherit;font-size:12px;max-width:220px}'
      + '.dsp-two{container-type:inline-size;max-width:760px}.dsp-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}@container (max-width:340px){.dsp-g{grid-template-columns:1fr}}'
      + '.dsp-h{border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0}.dsp-h h4{margin:0 0 2px;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.dsp-big{font-size:22px;font-weight:800;line-height:1.2;font-variant-numeric:tabular-nums}.dsp-big small{font-size:11px;font-weight:600;color:var(--faint);margin-left:4px}.dsp-big.up{color:var(--win)}'
      + '.dsp-kv{display:flex;justify-content:space-between;gap:6px;font-size:12px;padding:3px 0;border-top:1px solid var(--line);font-variant-numeric:tabular-nums}.dsp-kv span{color:var(--muted);white-space:nowrap}.dsp-kv b{text-align:right;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}';
    document.head.appendChild(s);
  }
  function gauge(t, have, need, unit, note) { return Y.gauge ? Y.gauge(t, have, need, unit, note) : '<p class="empty">' + esc(t) + ' · ' + have + '/' + need + unit + '</p>'; }
  function agg(L) {
    var g = { n: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, p: 0, xn: 0, ux: 0, tx: 0 };
    L.forEach(function (x) { g.n++; g[x.res]++; g.gf += x.us; g.ga += x.ts; g.p += pts(x); if (x.ux != null && x.tx != null) { g.xn++; g.ux += x.ux; g.tx += x.tx; } });
    g.ppg = g.n ? g.p / g.n : 0; return g;
  }
  function row(label, g, cls) {
    return '<div class="mtc-sr' + (cls ? ' ' + cls : '') + '"><b>' + label + '</b><span>' + g.n + '</span><span class="wdl"><i class="w" style="flex:' + g.w + '"></i><i class="d" style="flex:' + g.d + '"></i><i class="l" style="flex:' + g.l + '"></i></span><span>' + g.w + '-' + g.d + '-' + g.l + '</span><span>' + g.gf + ':' + g.ga + '</span><span>' + num(g.ppg, 2) + '</span></div>';
  }

  // ═════ ① 상대 모양별 ═════
  function opp(d, X) {
    css(); d = d || H.state.data; X = X || [];
    var by = {}, order = [], unk = 0;
    X.forEach(function (x) { var s = Y.recOppShape ? Y.recOppShape(d, x.r) : null; if (!s) { unk++; return; } if (!by[s]) { by[s] = []; order.push(s); } by[s].push(x); });
    var known = X.length - unk;
    if (known < 3) return '<div class="dsp">' + gauge('상대 모양별 성적', known, 3, '경기', '상대 선발 위치가 남은 경기가 3경기 쌓이면 모양마다 성적을 나눠 보여 줘요.' + (unk ? ' 위치가 없는 ' + unk + '경기는 세지 않아요.' : '')) + '</div>';
    var G = order.map(function (s) { var g = agg(by[s]); g.s = s; g.L = by[s]; return g; }).sort(function (a, b) { return b.n - a.n || b.ppg - a.ppg; });
    var big = G.filter(function (g) { return g.n >= 3; }), hard = null;
    if (big.length >= 2 || (big.length === 1 && G.length >= 2)) {
      hard = big.slice().sort(function (a, b) { return a.ppg - b.ppg || (a.gf - a.ga) - (b.gf - b.ga); })[0];
      var avg = agg(X.filter(function (x) { return !!(Y.recOppShape && Y.recOppShape(d, x.r)); })).ppg;
      if (!(hard.ppg < avg - 0.25)) hard = null;   // only when it really is below our usual
    }
    var rows = G.slice(0, 8).map(function (g) { return row(esc(g.s) + (g === hard ? ' ⚠' : ''), g, g === hard ? 'hard' : g.n < 3 ? 'thin' : ''); }).join('');
    var say = '';
    if (hard) {
      var ex = hard.L.slice(-3).map(function (x) { return esc(x.opp || '') + ' ' + x.us + '-' + x.ts; }).join(' · ');
      say = '<p class="dsp-say">⚠ <b>' + esc(hard.s) + '</b> 상대로 ' + hard.n + '경기 ' + hard.w + '승 ' + hard.d + '무 ' + hard.l + '패, 경기당 승점 ' + num(hard.ppg, 2) + '이에요 (' + ex + '). 이 모양을 만나는 날은 <a data-go="tactic">전술 연구실</a>에서 미리 보세요.</p>';
    } else say = '<p class="dsp-say">아직 유난히 약한 상대 모양은 없어요.' + (big.length ? '' : ' 3경기 넘게 만난 모양이 생기면 짚어 줄게요.') + '</p>';
    return '<div class="dsp"><div class="mtc-sr hd"><b>상대 모양 (킥오프)</b><span>경기</span><span></span><span>승-무-패</span><span>득실</span><span>승점/경기</span></div>' + rows + say
      + '<p class="dsp-note">흐린 줄 = 3경기 아래 · 상대가 경기 중에 바꾼 모양은 세지 않아요' + (unk ? ' · 위치가 없는 ' + unk + '경기 빠짐' : '') + '</p></div>';
  }

  // ═════ ② 구간 비교 ═════
  var MODES = [['ha', '홈 vs 원정'], ['half', '앞 절반 vs 뒤 절반'], ['date', '고른 날 앞뒤'], ['form', '우리 모양 A vs B']];
  function mode() { var m = ls('cmp'); return MODES.some(function (x) { return x[0] === m; }) ? m : 'ha'; }
  function myShape(d, x) { try { return Y.recShape ? Y.recShape(d, x.r) : null; } catch (e) { return null; } }
  function cutGuess(d, C) {   // the last day our shape changed and then held for two matches
    for (var i = C.length - 3; i >= 1; i--) { var a = myShape(d, C[i]), p = myShape(d, C[i - 1]); if (a && p && a !== p && myShape(d, C[i + 1]) === a && myShape(d, C[i + 2]) === a) return C[i].r.date; }
    return C[Math.floor(C.length / 2)].r.date;
  }
  function side(d, title, L) {
    var g = agg(L), pos = [], R = {};
    L.forEach(function (x) {
      var r = x.r, s = x.mh ? r.hStats : r.aStats; if (s && s.TotalPossession != null && !isNaN(s.TotalPossession)) pos.push(+s.TotalPossession);
      ((x.mh ? r.hMen : r.aMen) || []).forEach(function (p) { if (!p || !p.name || p.rating == null || isNaN(p.rating) || +p.rating <= 0) return; var k = H.cleanName(p.name); (R[k] = R[k] || { n: 0, s: 0, nm: p.name }).n++; R[k].s += +p.rating; });
    });
    var need = Math.max(2, Math.ceil(L.length / 3)), best = Object.keys(R).map(function (k) { return R[k]; }).filter(function (q) { return q.n >= need; }).sort(function (a, b) { return b.s / b.n - a.s / a.n; })[0];
    var kv = function (k, v) { return '<div class="dsp-kv"><span>' + k + '</span><b>' + v + '</b></div>'; };
    g.html = function (up) {
      return '<div class="dsp-h"><h4>' + title + ' · ' + g.n + '경기</h4><div class="dsp-big' + (up ? ' up' : '') + '">' + num(g.ppg, 2) + '<small>경기당 승점</small></div>'
        + kv('승-무-패', g.w + '-' + g.d + '-' + g.l) + kv('경기당 득-실', num(g.gf / g.n, 2) + ' – ' + num(g.ga / g.n, 2))
        + kv('경기당 xG – 상대', g.xn ? num(g.ux / g.xn, 2) + ' – ' + num(g.tx / g.xn, 2) : '–') + (pos.length ? kv('점유율', Math.round(pos.reduce(function (a, b) { return a + b; }, 0) / pos.length) + '%') : '')
        + kv('평점 1위', best ? '<span data-pid="' + esc(best.nm) + '" style="cursor:pointer">' + esc(nm(best.nm)) + ' ' + num(best.s / best.n, 2) + '</span>' : '–') + '</div>';
    };
    return g;
  }
  function cmp(d, X) {
    css(); d = d || H.state.data; X = X || [];
    var m = mode(), C = X.slice().sort(function (a, b) { return String(a.r.date) < String(b.r.date) ? -1 : 1; }), A = [], B = [], tA = '', tB = '', extra = '';
    if (C.length < 4) return '<div class="dsp">' + gauge('구간 비교', C.length, 4, '경기', '두 구간에 2경기씩은 있어야 나눠 볼 수 있어요.') + '</div>';
    if (m === 'ha') { A = C.filter(function (x) { return x.mh; }); B = C.filter(function (x) { return !x.mh; }); tA = '🏠 홈'; tB = '✈️ 원정'; }
    else if (m === 'half') { var h = Math.floor(C.length / 2); A = C.slice(0, h); B = C.slice(h); tA = '앞 절반'; tB = '뒤 절반'; }
    else if (m === 'date') {
      var yrs = C[0].r.date.slice(0, 4) !== C[C.length - 1].r.date.slice(0, 4), cut = ls('cut'); if (!C.some(function (x, i) { return i > 0 && x.r.date === cut; })) cut = cutGuess(d, C);
      A = C.filter(function (x) { return x.r.date < cut; }); B = C.filter(function (x) { return x.r.date >= cut; });
      tA = '이 날 전'; tB = '이 날부터';
      extra = '<label class="dsp-cut">기준 날 <select data-spcut>' + C.slice(1).map(function (x) { var sh = myShape(d, x); return '<option value="' + esc(x.r.date) + '"' + (x.r.date === cut ? ' selected' : '') + '>' + esc(String(x.r.date).slice(yrs ? 2 : 5, 10)) + ' ' + esc(x.opp || '') + (sh ? ' · ' + esc(sh) : '') + '</option>'; }).join('') + '</select></label>';
    } else {
      var cnt = {}; C.forEach(function (x) { var s = myShape(d, x); if (s) cnt[s] = (cnt[s] || 0) + 1; });
      var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; });
      if (top.length < 2) return '<div class="dsp">' + sub(m) + '<p class="dsp-say">이번 기록에서는 우리가 한 모양' + (top[0] ? ' (' + esc(top[0]) + ')' : '') + '만 썼어요. 두 번째 모양으로 2경기 넘게 뛰면 나눠 볼 수 있어요.</p></div>';
      A = C.filter(function (x) { return myShape(d, x) === top[0]; }); B = C.filter(function (x) { return myShape(d, x) === top[1]; }); tA = top[0]; tB = top[1];
    }
    if (A.length < 2 || B.length < 2) return '<div class="dsp">' + sub(m) + extra + gauge('구간 비교', Math.min(A.length, B.length), 2, '경기', '양쪽에 2경기씩 쌓이면 나란히 보여 줘요. (지금 ' + A.length + ' · ' + B.length + '경기)') + '</div>';
    var a = side(d, esc(tA), A), b = side(d, esc(tB), B), dp = b.ppg - a.ppg;
    var say = Math.abs(dp) < 0.3 ? '두 구간 경기당 승점이 비슷해요 (차이 ' + num(Math.abs(dp), 2) + ').'
      : esc(dp > 0 ? tB : tA) + ' 쪽이 경기당 승점이 ' + num(Math.abs(dp), 2) + ' 높아요' + (Math.abs((b.gf - b.ga) / b.n - (a.gf - a.ga) / a.n) >= 0.5 ? ', 득실 차도 크게 달라요.' : '. 득실 차는 비슷해서 운이 섞였을 수 있어요.');
    return '<div class="dsp">' + sub(m) + extra + '<div class="dsp-two"><div class="dsp-g">' + a.html(dp < -0.3) + b.html(dp > 0.3) + '</div></div><p class="dsp-say">💬 ' + say + '</p>'
      + '<p class="dsp-note">야고비가 기록한 경기만 · 평점 1위 = 그 구간 ' + '⅓ 넘게 뛴 선수 중</p></div>';
  }
  function sub(m) { return '<div class="dsp-sub" role="tablist">' + MODES.map(function (x) { return '<button type="button" data-spcmp="' + x[0] + '"' + (x[0] === m ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>'; }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-spcmp]'); if (!b) return;
    ls('cmp', b.getAttribute('data-spcmp')); try { Y.rerender(); } catch (er) { }
  });
  document.addEventListener('change', function (e) {
    var s = e.target.closest && e.target.closest('select[data-spcut]'); if (!s) return;
    ls('cut', s.value || ''); try { Y.rerender(); } catch (er) { }
  });
  Y.mods.split = { opp: opp, cmp: cmp };
})();
