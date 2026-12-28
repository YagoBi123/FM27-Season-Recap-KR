/* 야고비 · 분석실 › 시즌 전망 (foresee-v1, jacob 12-27 "전부 만들기" on 시안 3). One answer first ("이대로면 3위, 81점이에요"), the way there, one table,
   and the 만약에 picks beside it. Numbers: YG_IN().getSim (one simulation per data version) and the league table; nothing is simulated here.
   The odds graph, the pace against earlier seasons and the weight of the games left sit in one fold and are drawn when it opens. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.foresee)) return;
  var I = window.YG_IN(), UI = { all: false, deep: false }, X = null;
  var esc = I.esc, KEYS = ['champion', 'up', 'europe', 'europe2', 'europe3', 'playoff', 'down'];
  function pc(p) { return p >= 0.995 ? '99%' : p > 0 && p < 0.005 ? '1% 미만' : Math.round(p * 100) + '%'; }
  function n0(v) { return Math.round(+v || 0); }

  var CSS = '.fsee{container-type:inline-size;font-variant-numeric:tabular-nums;grid-column:1/-1;min-width:0}.fsee .card{margin:0;min-width:0;max-width:none}.fsee small{font-size:14px;color:var(--muted)}'
    + '.fsee-a,.fsee-b{display:grid;gap:14px;margin-bottom:14px}html[data-uiskin=claude-white] :is(.fsee-a,.fsee-b){column-gap:44px}.fsee-a{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.fsee-b{grid-template-columns:minmax(0,1.85fr) minmax(0,1fr);align-items:start}.fsee-r{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0}.fsee-r>#ypl-race:empty{display:none}'
    + '.fsee .fsee-me{padding:20px 24px 16px}.fsee-me>div{display:flex;flex-direction:column;height:100%}.fsee h2{margin:0;font-size:clamp(26px,2.9cqw,38px);line-height:1.2;font-weight:850;letter-spacing:-.02em;color:var(--ink);text-wrap:balance}.fsee-me p{margin:8px 0 0;font-size:16px;line-height:1.5;color:var(--muted);text-wrap:pretty}.fsee-me p b{color:var(--ink)}'
    + '.fsee-br{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:clamp(5px,1.4cqw,20px);margin-top:auto;padding-top:14px}.fsee-br>div{display:grid;grid-template-rows:148px auto 4px;text-align:center;min-width:0}.fsee-br u{display:flex;flex-direction:column;justify-content:flex-end;text-decoration:none;font-size:15px;font-weight:750;white-space:nowrap}.fsee-br i{display:block;margin-top:5px;min-height:2px;border-radius:2px 2px 0 0;background:color-mix(in srgb,var(--ink) 34%,var(--panel))}.fsee-br .on i{background:var(--acc)}.fsee-br .on{color:var(--ink)}.fsee-br em{padding:5px 0 4px;font-style:normal;font-size:15px;font-weight:700;color:var(--muted)}.fsee-br .on em{color:var(--ink);font-weight:850}.fsee-br s{border-radius:2px}'
    + '.fsee-lg{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:9px;font-size:13px;color:var(--muted)}.fsee-lg i{display:inline-block;width:14px;height:4px;border-radius:2px;margin-right:6px;vertical-align:middle}'
    + '.fsee-ch{display:flex;flex-direction:column}.fsee-ch svg{display:block;width:100%;height:auto;margin:auto 0}.fsee-ch text{font-size:13.5px;fill:var(--muted)}.fsee-ch .g{stroke:var(--line)}.fsee-ch .t{font-weight:800}'
    + '.fsee-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:10px 14px;margin-top:10px;padding-top:12px;border-top:1px solid var(--line)}.fsee-g b{display:block;font-size:18px;font-weight:850}'
    + '#main#main .fsee .d8r :is(th,td){padding-inline:3px;white-space:nowrap}#main#main .fsee .d8r td:nth-child(2){white-space:normal;word-break:keep-all}#main#main .fsee .d8r th{font-size:12.5px}.fsee-h{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 10px}#main#main#main#main .fsee button.fsee-l{all:unset;cursor:pointer;margin-left:auto;background:none!important;color:var(--acc-t,var(--acc))!important;font-size:14px;font-weight:750;white-space:nowrap}.fsee button.fsee-l:is(:hover,:focus-visible){text-decoration:underline}'
    + '.fsee-t{width:100%;border-collapse:collapse;font-size:16px}.fsee-t th{padding:6px 8px;font-size:13px;font-weight:700;color:var(--muted);text-align:left;white-space:nowrap}.fsee-t td{padding:0 8px;height:44px;border-top:1px solid var(--line)}.fsee-t .r{text-align:right}.fsee-t .k{width:30px;color:var(--muted)}.fsee-t .b{font-size:19px;font-weight:850}.fsee-t .q{width:34%}.fsee-t .q div{height:12px;border-radius:2px;overflow:hidden;background:var(--line);display:flex}.fsee-t .q s{display:block;height:100%}.fsee-t .q s.fsee-dn{margin-left:auto}.fsee-t .p{width:66px;white-space:nowrap}'
    + '.fsee-t .team{display:flex;align-items:center;gap:9px;min-width:0;font-weight:700}.fsee-t .team img{width:22px;height:22px;object-fit:contain}.fsee-t tr.me td{background:color-mix(in srgb,var(--acc) 13%,transparent)}.fsee-t tr.me .team{font-weight:850}.fsee-t tr.gap td{height:18px;text-align:center;color:var(--muted);font-size:13px}'
    + '.fsee-n{margin:12px 0 0;font-size:13px;line-height:1.5;color:var(--muted)}'
    + '.fsee-c{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line);font-size:16px}.fsee-c:first-of-type{border-top:0}.fsee-c span{color:var(--muted)}.fsee-c b{min-width:0;font-weight:750}.fsee-c strong{font-weight:850;white-space:nowrap}.fsee-c .up{color:var(--ok)}.fsee-c .dn{color:var(--bad)}'
    + '.fsee-d>summary{cursor:pointer;font-size:16px;font-weight:800}.fsee-d>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:14px;margin-top:14px;align-items:start}.fsee-d>div>.mlb-wrap{grid-column:1/-1}'
    + '.fsee .ypl-racec>:first-child{margin-top:0;padding-top:0;border-top:0}.fsee .ypl-wr{font-size:16px;padding:7px 0}.fsee-dv{font-style:normal;font-size:.55em;font-weight:800;vertical-align:middle}.fsee .fsee-dv.up{color:var(--ok)!important}.fsee .fsee-dv.dn{color:var(--bad)!important}'
    + '@container(max-width:1000px){.fsee-b{grid-template-columns:minmax(0,1fr)}.fsee-r{grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));align-items:start}}@container(max-width:820px){.fsee-a{grid-template-columns:minmax(0,1fr)}.fsee-t .o{display:none}.fsee-t .q{width:26%}}';
  function css() { if (document.getElementById('fsee-css')) return; var s = document.createElement('style'); s.id = 'fsee-css'; s.textContent = CSS; document.head.appendChild(s); }

  function zones(d) { var Z = {}; (d.table || []).forEach(function (r, i) { if (!r.zone) return; var z = Z[r.zone] = Z[r.zone] || { from: i, to: i }; z.to = i; }); return Z; }
  // the goals worth talking about: neither certain nor out of reach; the drop only when it is near
  function goals(d, me) {
    var Z = zones(d), out = [];
    KEYS.forEach(function (z) {
      if (!Z[z] || me.zones[z] == null) return; var p = me.zones[z], dn = z === 'down', at = dn ? Z.down.from - 1 : Z[z].to, line = me.cutoffs && at >= 0 ? Math.ceil(me.cutoffs[at]) : null;
      out.push({ z: z, p: p, dn: dn, at: at + 1, line: line, live: dn ? p >= 0.02 : p >= 0.02 && p < 0.995 });
    });
    return out;
  }
  function name(g) { return g.z === 'champion' ? '우승' : g.dn ? '잔류' : (I.zoneLabel(g.z) || '') + '(' + g.at + '위 안)'; }
  // the headline with the finishing places. R = our row (with the picks), B = the row before the picks
  function me(d, R, B) {
    var P = R.probs, left = R.left != null ? R.left : d.status && d.status.remaining, a = 0, b = P.length - 1, mx = Math.max.apply(null, P.concat([0.0001])), Z = zones(d);
    while (a < b && P[a] < 0.005) a++; while (b > a && P[b] < 0.005) b--;
    while (b - a < 7 && (a > 0 || b < P.length - 1)) { if (a > 0 && (b - a) % 2) a--; else if (b < P.length - 1) b++; else a--; }
    if (a <= 2) a = 0;
    var dv = B && B.likely !== R.likely ? ' <em class="fsee-dv ' + (R.likely < B.likely ? 'up">▲' : 'dn">▼') + Math.abs(R.likely - B.likely) + '</em>' : '';
    var G = goals(d, R).filter(function (g) { return g.live; }), say = G.slice(0, 2).map(function (g) { return name(g) + ' 확률은 <b>' + pc(g.dn ? 1 - g.p : g.p) + '</b>'; }).join(', ');
    var was = B ? goals(d, B) : [], ch = B && G[0] ? was.filter(function (g) { return g.z === G[0].z; })[0] : null, one = function (g) { return pc(g.dn ? 1 - g.p : g.p); };
    var sub = B ? '고른 결과로 다시 돌려 봤어요. ' + (ch ? name(G[0]) + ' 확률이 ' + one(ch) + '에서 <b>' + one(G[0]) + '</b>' + (one(ch) === one(G[0]) ? ' 그대로예요.' : '로 바뀌어요.') : '고르기 전에는 ' + B.likely + '위, ' + n0(B.exp) + '점이었어요.')
      : '남은 ' + left + '경기를 ' + X.runs + ' 돌려 본 결과예요.' + (say ? ' ' + say + '예요.' : '') + (d.media ? ' 시즌 전 언론은 ' + d.media + '위로 봤어요.' : '');
    var used = {}, bars = ''; for (var i = a; i <= b; i++) { var z = (d.table[i] || {}).zone || ''; if (z) used[z] = 1;
      bars += '<div class="' + (i + 1 === R.likely ? 'on' : '') + '" title="' + (i + 1) + '위로 끝날 확률 ' + pc(P[i]) + '"><u>' + (P[i] >= 0.005 ? pc(P[i]) : '') + '<i style="height:' + Math.round(P[i] / mx * 118) + 'px"></i></u><em>' + (i + 1) + '</em><s class="' + (z ? 'zf-' + z : '') + '"></s></div>'; }
    return '<div><h2>' + (B ? '그러면 ' : '이대로면 ') + R.likely + '위' + dv + ', ' + n0(R.exp) + '점이에요.</h2><p>' + sub + '</p><div class="fsee-br">' + bars + '</div>'
      + (Object.keys(used).length ? '<div class="fsee-lg">' + KEYS.filter(function (z) { return used[z]; }).map(function (z) { return '<span><i class="zf-' + z + '"></i>' + esc(I.zoneLabel(z)) + '</span>'; }).join('') + '</div>' : '') + '</div>';
  }
  function road(d, R) {
    var L = ((d.chart && d.chart.rounds) || []).filter(function (r) { return r && r.round != null && r.points != null; }).sort(function (x, y) { return x.round - y.round; });
    var n = (d.status && +d.status.played) || R.played || 0, now = R.points || 0, left = R.left != null ? +R.left : +(d.status || {}).remaining || 0, end = n + left; L = L.filter(function (r) { return r.round < n; }); L.push({ round: n, points: now });
    var from = Math.max(0, n - Math.max(10, left * 2)); var near = L.filter(function (r) { return r.round >= from; }); if (near.length > 3 || L.length < 3) L = near; if (L.length < 2) L.unshift({ round: 0, points: 0 }); from = L[0].round;
    var G = goals(d, R).filter(function (g) { return g.line != null; }), aim = G.filter(function (g) { return g.live && !g.dn; })[0] || G.filter(function (g) { return g.live; })[0], ex = n0(R.exp);
    var lo = L[0].points, hi = Math.max(now + left * 3, aim ? aim.line : 0), st = hi - lo > 60 ? 20 : hi - lo > 24 ? 10 : 5; lo = Math.floor(lo / st) * st; hi = Math.ceil((hi + 1) / st) * st;
    var W = 620, H = 236, l = 38, r = 62, t = 14, b = 28, x = function (v) { return +(l + (v - from) / Math.max(1, end - from) * (W - l - r)).toFixed(1); }, y = function (v) { return +(H - b - (v - lo) / (hi - lo) * (H - t - b)).toFixed(1); }, s = '';
    for (var v = lo; v <= hi; v += st) s += '<line class="g" x1="' + l + '" x2="' + (W - r) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (l - 9) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    if (left) s += '<path d="M' + x(n) + ' ' + y(now) + 'L' + x(end) + ' ' + y(now + left * 3) + 'V' + y(now) + 'Z" fill="var(--acc)" opacity=".2"/>';
    if (aim) s += '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y(aim.line) + '" y2="' + y(aim.line) + '" stroke="var(--uic3_17_1,#e8c547)" stroke-width="2" stroke-dasharray="3 5"/><text class="t" x="' + (l + 6) + '" y="' + (y(aim.line) + (y(aim.line) < 34 ? 17 : -7)) + '" style="fill:var(--ink)">' + esc(name(aim)) + (aim.dn ? '하려면 ' : ' ') + aim.line + '점쯤' + (aim.line > now ? ', ' + (aim.line - now) + '점 더' : '') + '</text>';
    s += '<polyline points="' + L.map(function (q) { return x(q.round) + ',' + y(q.points); }).join(' ') + '" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>';
    if (left) s += '<line x1="' + x(n) + '" y1="' + y(now) + '" x2="' + x(end) + '" y2="' + y(ex) + '" stroke="var(--acc)" stroke-width="3" stroke-dasharray="6 5"/><circle cx="' + x(end) + '" cy="' + y(ex) + '" r="6" fill="var(--acc)"/><text class="t" x="' + (x(end) + 12) + '" y="' + (y(ex) + 6) + '" style="font-size:18px;fill:var(--ink)">' + ex + '점</text>';
    s += '<circle cx="' + x(n) + '" cy="' + y(now) + '" r="5" fill="var(--ink)"/>' + (x(n) - x(from) > 60 ? '<text x="' + x(from) + '" y="' + (H - 6) + '" text-anchor="middle">' + from + '경기</text>' : '') + '<text x="' + x(n) + '" y="' + (H - 6) + '" text-anchor="middle">' + n + '경기</text>' + (x(end) - x(n) > 56 ? '<text x="' + x(end) + '" y="' + (H - 6) + '" text-anchor="middle">' + end + '경기</text>' : '');
    var need = G.filter(function (g) { return g.live || !g.dn && g.p >= 0.995; }).slice(0, 4); need = need.length < 2 && need[0] === aim ? '' : need.map(function (g) { var q = Math.max(0, g.line - now); return '<div><b>' + g.line + '점</b><small>' + esc(name(g)) + (g.p >= 0.995 && !g.dn ? '<br>사실상 확정' : q ? '<br>' + q + '점 더' : '<br>지금으로 충분') + '</small></div>'; }).join('');
    return '<section class="card fsee-ch"><h3>승점은 이렇게 가요<small>음영은 전승부터 전패까지</small></h3><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="지금 ' + now + '점, 시즌 끝 예상 ' + ex + '점">' + s + '</svg>' + (need ? '<div class="fsee-g">' + need + '</div>' : '') + '</section>';
  }
  function table(d, S, R) {
    var Z = zones(d), T = {}, up = KEYS.filter(function (z) { return z !== 'down' && Z[z]; }).sort(function (a, b) { return Z[a].to - Z[b].to; }), i = S.indexOf(S.filter(function (r) { return r.mine; })[0]), N = 11;
    (d.table || []).forEach(function (r) { T[r.team] = r; });
    var dn = Z.down && (R.zones.down >= 0.05 || !Z.champion), key = dn ? 'down' : Z.champion ? 'champion' : up[0], win = [0, S.length];
    if (!UI.all && S.length > N) win = i < N - 1 ? [0, N] : [Math.min(S.length - N + 2, i - 5), Math.min(S.length, i + 5)];
    var row = function (r, k) {
      var prev = 0, seg = '', t = T[r.team] || {}, gd = t.gd != null ? t.gd : t.gf != null ? t.gf - t.ga : null, p = key ? r.zones[key] || 0 : 0;
      up.forEach(function (z) { var q = Math.max(prev, r.zones[z] || 0), w = q - prev; prev = q; if (w >= 0.005) seg += '<s class="zf-' + z + '" style="width:' + (w * 100).toFixed(1) + '%" title="' + esc(I.zoneLabel(z)) + ' ' + pc(w) + '"></s>'; });
      if ((r.zones.down || 0) >= 0.005) seg += '<s class="zf-down fsee-dn" style="width:' + (r.zones.down * 100).toFixed(1) + '%" title="강등 ' + pc(r.zones.down) + '"></s>';
      return '<tr class="' + (r.mine ? 'me' : '') + '"><td class="k r">' + (k + 1) + '</td><td><span class="team">' + (Y.teamLogo ? Y.teamLogo(d, r.team, '') || '' : '') + '<span>' + esc(r.team) + '</span></span></td><td class="r o">' + (t.played != null ? t.played : '') + '</td><td class="r o">' + (gd == null ? '' : (gd > 0 ? '+' : '') + gd) + '</td><td class="r">' + (r.points == null ? '–' : r.points) + '</td><td class="r b">' + n0(r.exp) + '</td><td class="q"><div>' + seg + '</div></td>' + (key ? '<td class="r p">' + (p < 0.005 ? '–' : pc(p)) + '</td>' : '') + '</tr>'; };
    var rows = S.map(function (r, k) { return k >= win[0] && k < win[1] ? row(r, k) : win[0] > 0 && k === 0 ? row(r, 0) + '<tr class="gap"><td colspan="8">⋯</td></tr>' : ''; }).join('');
    return '<section class="card"><h3 class="fsee-h">마지막 순위표<small>지금 승점, 예상 승점, 끝날 자리를 한 표에서</small>' + (S.length > N ? '<button type="button" class="fsee-l" data-fsee="all">' + (UI.all ? '줄여 보기' : S.length + '팀 모두 보기') + '</button>' : '') + '</h3><table class="fsee-t"><thead><tr><th></th><th>팀</th><th class="r o">경기</th><th class="r o">득실</th><th class="r">지금</th><th class="r">예상</th><th>어디서 끝날까</th>' + (key ? '<th class="r">' + (dn ? '강등' : key === 'champion' ? '우승' : esc(I.zoneLabel(key))) + ' 확률</th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table>'
      + '<div class="fsee-lg">' + up.concat(Z.down ? ['down'] : []).map(function (z) { return '<span><i class="zf-' + z + '"></i>' + esc(I.zoneLabel(z)) + (z === 'champion' ? '' : z === 'down' ? ' ' + (Z.down.from + 1) + '위부터' : ' ' + (Z[z].to + 1) + '위 안') + '</span>'; }).join('') + '<button type="button" class="fsee-l" data-nav="comps">승무패까지 보기 ›</button></div>'
      + '<p class="fsee-n">팀마다 골을 넣고 내준 흐름으로 계산해요. 시즌 초반에는 리그 평균 쪽으로 맞추고, 부상과 이적은 넣지 않아요.</p></section>';
  }
  function deep(d) { return '<div>' + Y.modPiece('insight', 'outlook', [d]) + Y.modPiece('deep', 'pace', [d]) + Y.modPiece('mlb', 'season', [d, 'imp']) + '</div>'; }
  // x: { sim, me, runs, calls }
  function page(d, x) {
    css(); X = x;
    return '<div class="fsee"><div class="fsee-a"><section class="card fsee-me"><div id="pv6me">' + me(d, x.me, null) + '</div></section>' + road(d, x.me) + '</div>'
      + '<div class="fsee-b">' + table(d, x.sim, x.me) + '<div class="fsee-r">' + Y.modPiece('plus', 'whatif', [d, 1]) + '<div id="ypl-race"></div>' + Y.modPiece('insight', 'turns', [d]) + (x.calls.length ? Y.modPiece('dayhome', 'calls', [d, x.calls]) : '') + '</div></div>'
      + '<details class="card fsee-d"' + (UI.deep ? ' open' : '') + '><summary>더 자세히 보기<small> · 확률이 변해 온 길, 지난 시즌과 견준 페이스, 남은 경기의 무게</small></summary>' + (UI.deep ? deep(d) : '') + '</details></div>';
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest || !t.closest('.fsee')) return; var d = Y.state && Y.state.data; if (!d) return;
    if (t.closest('[data-fsee=all]')) { UI.all = !UI.all; t.closest('section').outerHTML = table(d, X.sim, X.me); }
    else if (t.closest('.fsee-d>summary')) { e.preventDefault(); UI.deep = !UI.deep; var b = t.closest('.fsee-d'), o = b.querySelector(':scope>div'); if (o) o.remove(); if (UI.deep) b.insertAdjacentHTML('beforeend', deep(d)); b.open = UI.deep; }
  });
  Y.mods.foresee = { page: page, me: me };
})();
