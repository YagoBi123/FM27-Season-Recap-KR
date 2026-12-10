/* Yagobi next major — 📊 Data Lab 추가 (jacob 12-04 "6개 다 좋아"). Loaded when the 우리 팀 / 선수 tab or a 📷 button is used.
   · xg     📈 xG 추세: 5경기 이동 평균 우리 xG · 실점 xG, 막대 = 실제 골, 골이 xG보다 많던 구간, 운 지표
   · net    🔗 골 연결망: 도움 → 골 화살표 (지난 경기 기록의 골 사건), 최고의 짝
   · pmap   🗺 선수 기록 지도: 90분당 기록 두 개를 골라 우리 선수를 점으로 (팀 기록 지도의 선수판)
   · lrank  🏅 리그 속 우리 선수: FM 리그 기록 순위 안 우리 선수 · 지난달 대비
   · snap   📷 카드 한 장을 1080×1350 PNG로 (사진 · 엠블럼 없이 이니셜만)
   Reads only what 야고비 already keeps. Writes nothing. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !window.YG_LB) return;
  var H = window.YG_LB(), esc = H.esc, num = H.num;
  var CSS = '.lx-ctl{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;color:var(--muted);margin-top:6px}.lx-ctl input[type=range]{width:150px;accent-color:var(--acc)}.lx-ctl b{color:var(--ink);font-variant-numeric:tabular-nums;min-width:52px}.lx-ctl small{color:var(--faint);font-size:11.5px}.lx-seg{display:inline-flex;border:1px solid var(--line);border-radius:7px;overflow:hidden;margin-left:auto}.lx-seg button{font:inherit;font-size:12px;padding:2px 10px;border:0;background:transparent;color:var(--muted);cursor:pointer}.lx-seg button.on{background:var(--soft);color:var(--ink);font-weight:700}.lx svg{width:100%;height:auto;display:block}.lx svg text{fill:var(--faint);font-size:11px}.lx svg .gl{stroke:var(--line)}.lx svg .nm{fill:var(--ink);font-weight:700;font-size:11.5px}'
    + '.lx-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--muted);margin:6px 0 0}.lx-leg i{display:inline-block;width:12px;height:3px;border-radius:2px;margin-right:5px;vertical-align:3px}'
    + '.lx-kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;margin:0 0 10px}.lx-k{background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:6px 10px;min-width:0}.lx-k span{display:block;font-size:11px;color:var(--faint)}.lx-k b{font-size:18px;font-weight:800}.lx-k em{font-style:normal;font-size:12px;color:var(--muted);margin-left:5px}'
    + '.lx-k b.up{color:var(--uic5_14_1, #3fbf7f)}.lx-k b.dn{color:var(--uic1_13_2, #e5604f)}html[data-theme="light"] .lx-k b.up{color:var(--uic5_9_1, #14603a)}html[data-theme="light"] .lx-k b.dn{color:var(--uic1_9_2, #a3241a)}'
    + '.lx-sel{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px;font-size:12px;color:var(--muted)}.lx-sel select{font:inherit;font-size:12px;padding:3px 6px;border-radius:7px;border:1px solid var(--line);background:var(--panel);color:var(--ink)}'
    + '.lx-row{display:flex;align-items:center;gap:8px;padding:5px 0;border-top:1px solid var(--line);font-size:13px}.lx-row:first-child{border-top:0}.lx-row b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lx-row small{color:var(--faint);font-size:11.5px;white-space:nowrap}.lx-row .v{font-weight:800}'
    + '.lx-two{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(220px,1fr);gap:12px}@container (max-width:700px){.lx-two{grid-template-columns:minmax(0,1fr)}}.lx-wrap{container-type:inline-size}'
    + '.lx-pr{display:grid;grid-template-columns:minmax(120px,1.1fr) minmax(0,1.6fr) 54px 46px;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--line);font-size:13px}.lx-pr:first-child{border-top:0}.lx-pr small{color:var(--faint);font-size:11.5px;margin-left:5px}'
    + '.lx-pr .bar{height:8px;border-radius:4px;background:var(--line);overflow:hidden}.lx-pr .bar i{display:block;height:100%;border-radius:4px}.lx-pr .up{color:var(--uic5_14_1, #3fbf7f);font-weight:750}.lx-pr .dn{color:var(--uic1_13_2, #e5604f);font-weight:750}html[data-theme="light"] .lx-pr .up{color:var(--uic5_9_1, #14603a)}html[data-theme="light"] .lx-pr .dn{color:var(--uic1_9_2, #a3241a)}'
    + '.lx-box{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--soft)}.lx-box h4{margin:0 0 6px;font-size:13px}.lx-note{font-size:12px;color:var(--faint);margin:6px 0 0;line-height:1.5}';
  function css() { if (document.getElementById('lx-css')) return; var s = document.createElement('style'); s.id = 'lx-css'; s.textContent = CSS; document.head.appendChild(s); }
  var SNAP = '<button type="button" class="lab-snap" data-labsnap="1" title="이 카드를 이미지로 저장">📷</button>';
  function card(t, sm, inner, cls) { return '<div class="card lx ' + (cls || '') + '"><h3>' + t + (sm ? '<small>' + sm + '</small>' : '') + SNAP + '</h3>' + inner + '</div>'; }
  function games(d) {
    var L = []; try { L = (H.mcStore(d).list || []).filter(function (r) { return r && r.date && r.hs != null && !H.isFriendlyComp(r.comp); }); } catch (e) { L = []; }
    return L.map(function (r) { var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, a = mh ? r.hStats : r.aStats, b = mh ? r.aStats : r.hStats;
      return { r: r, mh: mh, opp: mh ? r.away : r.home, us: +(mh ? r.hs : r['as']) || 0, th: +(mh ? r['as'] : r.hs) || 0, xf: a && a.ExpectedGoals != null ? +a.ExpectedGoals : null, xa: b && b.ExpectedGoals != null ? +b.ExpectedGoals : null }; })
      .sort(function (a, b) { return String(a.r.date).localeCompare(String(b.r.date)); });
  }

  // ═════ 📈 xG 추세 ═════
  var XN = 5;
  function xg(d) {
    css();
    var G = games(d).filter(function (g) { return g.xf != null && g.xa != null; });
    if (G.length < 4) return card('📈 xG 추세', '경기마다 저장한 우리 xG · 실점 xG', (Y.gauge ? Y.gauge('야고비가 본 경기', G.length, 4, '경기', '4경기부터 5경기 이동 평균 선을 그려요.' + (G.length ? ' 지금까지 우리 xG 합 <b>' + num(G.reduce(function (a, g) { return a + (+g.xf || 0); }, 0), 2) + '</b> · 상대 <b>' + num(G.reduce(function (a, g) { return a + (+g.xa || 0); }, 0), 2) + '</b>.' : '')) : '<p class="empty">야고비가 본 경기가 4경기 이상 쌓이면 그려져요 (지금 ' + G.length + '경기).</p>'));
    var n = G.length, ma = function (k, i) { var s = 0, c = 0; for (var j = Math.max(0, i - XN + 1); j <= i; j++) { s += G[j][k]; c++; } return s / c; };
    var W = 760, Ht = 300, L0 = 36, R0 = 12, T0 = 12, B0 = 30, mx = Math.max(2, Math.ceil(Math.max.apply(null, G.map(function (g, i) { return Math.max(ma('xf', i), ma('xa', i), ma('us', i)); })) * 2) / 2);
    var x = function (i) { return L0 + (n === 1 ? 0 : i / (n - 1)) * (W - L0 - R0); }, y = function (v) { return T0 + (1 - v / mx) * (Ht - T0 - B0); };
    var s = '';
    for (var v = 0; v <= mx + 1e-9; v += 0.5) s += '<line class="gl" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(v) + '" y2="' + y(v) + '"' + (v % 1 ? ' stroke-dasharray="2 4"' : '') + '/><text x="' + (L0 - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v.toFixed(1) + '</text>';
    // lucky stretches: 5-game goals above 5-game xG by 0.4+ per game
    var run = null, bands = [];
    G.forEach(function (g, i) { var luck = ma('us', i) - ma('xf', i) >= 0.4 && i >= XN - 1; if (luck && run == null) run = i; if ((!luck || i === n - 1) && run != null) { bands.push([run, luck ? i : i - 1]); run = null; } });
    bands.forEach(function (b) { var a = x(b[0]) - 6, w = Math.max(12, x(b[1]) - x(b[0]) + 12); s += '<rect x="' + a + '" y="' + T0 + '" width="' + w + '" height="' + (Ht - T0 - B0) + '" fill="rgba(240,180,60,.10)" stroke="rgba(240,180,60,.45)" stroke-dasharray="3 3"/>'; });
    var bw = Math.max(3, Math.min(12, (W - L0 - R0) / n * 0.5));
    G.forEach(function (g, i) { var h = Math.min(g.us, mx) / mx * (Ht - T0 - B0) * 0.4; s += '<rect x="' + (x(i) - bw / 2).toFixed(1) + '" y="' + (Ht - B0 - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" fill="rgba(148,163,184,.28)"><title>' + esc(H.md(g.r.date) + ' ' + g.opp + ' ' + g.us + '-' + g.th + ' · xG ' + g.xf.toFixed(2) + ' : ' + g.xa.toFixed(2)) + '</title></rect>'; });
    var path = function (k) { return G.map(function (g, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(ma(k, i)).toFixed(1); }).join(' '); };
    s += '<path d="' + path('xa') + '" fill="none" stroke="#e5604f" stroke-width="2.6" stroke-linejoin="round"/><path d="' + path('xf') + '" fill="none" stroke="#3fbf7f" stroke-width="2.8" stroke-linejoin="round"/>';
    var step = Math.max(1, Math.ceil(n / 8)); G.forEach(function (g, i) { if (i % step === 0 || i === n - 1) s += '<text x="' + x(i) + '" y="' + (Ht - 10) + '" text-anchor="middle">' + esc(H.md(g.r.date)) + '</text>'; });
    var sum = function (k, a) { return a.reduce(function (t, g) { return t + g[k]; }, 0); }, last = G.slice(-5);
    var atk = sum('us', G) - sum('xf', G), def = sum('xa', G) - sum('th', G), rec = sum('us', last) - sum('xf', last);
    var sg = function (v) { return (v > 0 ? '+' : '') + v.toFixed(1); }, cl = function (v) { return v >= 0 ? 'up' : 'dn'; };
    var say = rec >= 2 ? '최근 5경기는 골이 xG보다 ' + rec.toFixed(1) + '골 많아요. 결정력이 버텨 주는 중이라 오래 가기 어려울 수 있어요.' : rec <= -2 ? '최근 5경기는 xG보다 ' + (-rec).toFixed(1) + '골 적게 넣었어요. 찬스는 만들고 있으니 곧 터질 수 있어요.' : '최근 5경기 골이 xG와 비슷해요. 지금 성적이 실력 그대로예요.';
    var kp = '<div class="lx-kp"><div class="lx-k"><span>xG (' + n + '경기)</span><b>' + sum('xf', G).toFixed(1) + '</b><em>골 ' + sum('us', G) + '</em></div><div class="lx-k"><span>실점 xG</span><b>' + sum('xa', G).toFixed(1) + '</b><em>실점 ' + sum('th', G) + '</em></div>'
      + '<div class="lx-k"><span>🍀 공격 운 (골 − xG)</span><b class="' + cl(atk) + '">' + sg(atk) + '</b></div><div class="lx-k"><span>🧤 수비 운 (xG − 실점)</span><b class="' + cl(def) + '">' + sg(def) + '</b></div><div class="lx-k"><span>최근 5경기 운</span><b class="' + cl(rec) + '">' + sg(rec) + '</b></div></div>';
    var chips = '<div class="lx-sel">이동 평균 <select data-lxn="1">' + [3, 5, 10].map(function (k) { return '<option value="' + k + '"' + (k === XN ? ' selected' : '') + '>' + k + '경기</option>'; }).join('') + '</select></div>';
    return card('📈 xG 추세', XN + '경기 이동 평균 · 막대 = 실제 골 · 야고비가 본 경기', kp + chips + '<svg viewBox="0 0 ' + W + ' ' + Ht + '" role="img" aria-label="xG 추세">' + s + '</svg>'
      + '<div class="lx-leg"><span><i style="background:var(--uic5_14_1, #3fbf7f)"></i>우리 xG</span><span><i style="background:var(--uic1_13_2, #e5604f)"></i>실점 xG</span><span><i style="background:rgba(var(--uic3_16_1r, 240, 180, 60), .6);height:9px"></i>골이 xG보다 많던 구간</span></div><p class="lx-note">' + esc(say) + '</p>', 'lx-xg wide');
  }

  // ═════ 🔗 골 연결망 ═════
  function net(d) {
    css();
    var G = games(d), pairs = {}, goals = {}, solo = {}, nG = 0, nA = 0;
    G.forEach(function (g) { (g.r.ev || []).forEach(function (e) { if (!e || e.k !== 'goal' || !!e.home !== g.mh || e.og || !e.who) return; nG++; goals[e.who] = (goals[e.who] || 0) + 1; if (e.ast && e.ast !== e.who) { nA++; var k = e.ast + '→' + e.who; pairs[k] = (pairs[k] || 0) + 1; goals[e.ast] = goals[e.ast] || 0; } else solo[e.who] = (solo[e.who] || 0) + 1; }); });
    var P = Object.keys(pairs).map(function (k) { var a = k.split('→'); return { a: a[0], b: a[1], n: pairs[k] }; }).sort(function (a, b) { return b.n - a.n; });
    if (P.length < 2) return card('🔗 골 연결망', '누가 누구 골을 도왔나', '<p class="empty">도움이 붙은 골이 쌓이면 그려져요 (지금 ' + nA + '골).</p>');
    var E = P.slice(0, 18), who = {}; E.forEach(function (e) { who[e.a] = 1; who[e.b] = 1; });
    var N = Object.keys(who).sort(function (a, b) { return (goals[b] || 0) - (goals[a] || 0); }).slice(0, 12), idx = {}; N.forEach(function (n0, i) { idx[n0] = i; });
    E = E.filter(function (e) { return idx[e.a] != null && idx[e.b] != null; });
    var W = 640, Ht = 440, cx = W / 2, cy = Ht / 2 - 4, R = 165, pos = N.map(function (n0, i) { if (i === 0) return [cx, cy]; var t = (i - 1) / (N.length - 1) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(t) * R * 1.25, cy + Math.sin(t) * R]; });
    var rad = function (n0) { return 13 + Math.min(16, (goals[n0] || 0) * 1.1); }, mxn = E.length ? E[0].n : 1, s = '<defs><marker id="lxa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--uin28, #94a3b8)"/></marker><marker id="lxb" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--uic1_13_2, #ef5b4b)"/></marker></defs>';
    E.slice().reverse().forEach(function (e) {
      var A = pos[idx[e.a]], B = pos[idx[e.b]], dx = B[0] - A[0], dy = B[1] - A[1], dd = Math.hypot(dx, dy) || 1, rb = rad(e.b) + 4, ex = B[0] - dx / dd * rb, ey = B[1] - dy / dd * rb, mx0 = (A[0] + ex) / 2 - dy * 0.1, my0 = (A[1] + ey) / 2 + dx * 0.1, top = e.n >= Math.max(3, mxn * 0.6);
      s += '<path d="M' + A[0].toFixed(1) + ' ' + A[1].toFixed(1) + 'Q' + mx0.toFixed(1) + ' ' + my0.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1) + '" fill="none" stroke="' + (top ? '#ef5b4b' : '#94a3b8') + '" stroke-opacity="' + (top ? 0.85 : 0.45) + '" stroke-width="' + Math.min(1.2 + e.n * 1.2, 1.4 + 10 * e.n / mxn).toFixed(1) + '" marker-end="url(#' + (top ? 'lxb' : 'lxa') + ')"><title>' + esc(H.lastName(e.a) + ' → ' + H.lastName(e.b) + ' ' + e.n + '골') + '</title></path>';
      if (e.n >= 2) s += '<text x="' + mx0.toFixed(1) + '" y="' + (my0 - 4).toFixed(1) + '" text-anchor="middle" class="nm" style="fill:' + (top ? 'var(--uic1_16_1, #f59e8b)' : 'var(--muted)') + '" stroke="var(--panel)" stroke-width="4" paint-order="stroke">' + e.n + '</text>';
    });
    N.forEach(function (n0, i) { var p = pos[i], r = rad(n0); s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + r.toFixed(1) + '" fill="var(--panel)" stroke="' + (i === 0 ? '#f2c14e' : 'var(--line)') + '" stroke-width="2.5"/><text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '" text-anchor="middle" class="nm">' + (goals[n0] || 0) + '</text><text x="' + p[0].toFixed(1) + '" y="' + (i === 0 ? p[1] - r - 7 : p[1] + r + 14).toFixed(1) + '" text-anchor="middle" class="nm" stroke="var(--panel)" stroke-width="4" paint-order="stroke">' + esc(H.lastName(n0)) + '</text>'; });
    var top3 = P.slice(0, 5).map(function (e, i) { return '<div class="lx-row"><span class="v" style="width:16px">' + (i + 1) + '</span><b>' + esc(H.lastName(e.a)) + ' → ' + esc(H.lastName(e.b)) + '</b><span class="v">' + e.n + '골</span></div>'; }).join('');
    var star = N[0], sg = 0, from = {}; P.forEach(function (e) { if (e.b === star) { sg += e.n; from[e.a] = e.n; } });
    var f2 = Object.keys(from).sort(function (a, b) { return from[b] - from[a]; }).slice(0, 2), f2n = f2.reduce(function (t, k) { return t + from[k]; }, 0), sG = goals[star] || 1;
    var side = '<div class="lx-box"><h4>🤝 최고의 짝 <small style="color:var(--faint);font-weight:500">도움 → 골</small></h4>' + top3 + '</div>'
      + '<p class="lx-note">' + esc(H.lastName(star)) + ' 골의 <b>' + Math.round(f2n * 100 / sG) + '%</b>가 ' + esc(f2.map(H.lastName).join(' · ')) + '에게서 · 도움 없이 넣은 골 <b>' + (nG - nA) + '</b>개 · 도움 붙은 골 ' + nA + ' / ' + nG + '</p>';
    return card('🔗 골 연결망', '선이 굵을수록 많이 · 화살표 = 도움 → 골 · 원 안 숫자 = 골', '<div class="lx-wrap"><div class="lx-two"><svg viewBox="0 0 ' + W + ' ' + Ht + '" role="img" aria-label="골 연결망">' + s + '</svg><div>' + side + '</div></div></div><p class="lx-note">FM이 도움을 붙인 골만 선으로 이어요 · 야고비가 본 경기 (' + G.length + '경기)</p>', 'lx-net wide');
  }

  // ═════ 🗺 선수 기록 지도 ═════
  var PM = { x: 'shots', y: 'kp', pos: '', min: 0, unit: 'p90' };   // dl-map-v1: min 0 = 시즌 진행에 맞춘 자동 기준
  var PAIRS = [['shots', 'kp'], ['xg', 'xa'], ['tkc', 'int'], ['drb', 'prog'], ['hdc', 'tkc']];
  function pmap(d) {
    css();
    // dl-map-v1 (jacob 12-10 데이터랩 꾸러미 ③): 450분 고정 → 출전 시간 막대 (자동 = 가장 많이 뛴 선수의 30%, 180–900분), 합계 ↔ 90분당,
    //   이름은 '둘 다 높은' 쪽 위 5명만 (나머지는 마우스를 올리면). Same labPlayers numbers; totals = 90분당 × 분 ÷ 90.
    var L0 = []; try { L0 = H.labPlayers(d).filter(function (z) { return z.has; }); } catch (e) { L0 = []; }
    var mxAll = Math.max.apply(null, [180].concat(L0.map(function (z) { return z.p.minutes || 0; }))), top90 = Math.max(180, Math.ceil(mxAll / 90) * 90);
    var auto = Math.min(900, Math.max(180, Math.round(mxAll * 0.3 / 90) * 90)), minM = PM.min ? Math.min(PM.min, top90) : auto, tot = PM.unit === 'tot';
    var L = L0.filter(function (z) { return (z.p.minutes || 0) >= minM; });
    var M = H.LAB_M.filter(function (m) { return m[0] !== 'pcp'; }), lab = {}, p90 = {}; H.LAB_M.forEach(function (m) { lab[m[0]] = m[1]; p90[m[0]] = !!m[3]; });
    if (tot) L = L.map(function (z) { var v = {}; Object.keys(z.v).forEach(function (k) { v[k] = z.v[k] == null ? null : p90[k] ? z.v[k] * (z.p.minutes || 0) / 90 : z.v[k]; }); return { p: z.p, v: v, has: z.has }; });
    if (PM.pos) L = L.filter(function (z) { var p = String(z.p.pos || '').toUpperCase(); return PM.pos === 'f' ? /ST|FW|AM|W/.test(p) : PM.pos === 'm' ? /M/.test(p) && !/AM/.test(p) : /D|B/.test(p) && !/M/.test(p); });
    var pts = L.filter(function (z) { return z.v[PM.x] != null && z.v[PM.y] != null; });
    var sel = function (k, cur) { return '<select data-lxpm="' + k + '">' + M.map(function (m) { return '<option value="' + m[0] + '"' + (m[0] === cur ? ' selected' : '') + '>' + esc(m[1]) + '</option>'; }).join('') + '</select>'; };
    var bar = '<div class="lx-sel">가로 ' + sel('x', PM.x) + ' 세로 ' + sel('y', PM.y) + ' · ' + [['', '전체'], ['f', '공격'], ['m', '미드'], ['d', '수비']].map(function (q) { return '<button type="button" class="ghost' + (PM.pos === q[0] ? ' on' : '') + '" data-lxpos="' + q[0] + '" style="padding:3px 8px;font-size:12px' + (PM.pos === q[0] ? ';border-color:var(--acc);color:var(--ink)' : '') + '">' + q[1] + '</button>'; }).join('') + ' · ' + PAIRS.map(function (p) { return '<button type="button" class="linkbtn" data-lxpair="' + p.join(',') + '" style="font-size:12px">' + esc(lab[p[0]] + '×' + lab[p[1]]) + '</button>'; }).join(' ') + '</div>';
    bar += '<div class="lx-sel lx-ctl">최소 출전 <input type="range" data-lxmin min="180" max="' + top90 + '" step="90" value="' + minM + '" aria-label="최소 출전 시간"><b data-lxminv>' + minM + '분+</b>'
      + '<small>' + (PM.min ? '<button type="button" class="linkbtn" data-lxminauto style="font-size:11.5px">자동으로</button>' : '자동 · 가장 많이 뛴 선수의 30%') + '</small>'
      + '<span class="lx-seg">' + [['tot', '합계'], ['p90', '90분당']].map(function (u) { return '<button type="button" data-lxunit="' + u[0] + '"' + ((tot ? 'tot' : 'p90') === u[0] ? ' class="on"' : '') + '>' + u[1] + '</button>'; }).join('') + '</span></div>';
    var subT = (tot ? '합계' : '90분당') + ' · ' + minM + '분 이상';
    if (pts.length < 3) return card('🗺 선수 기록 지도', subT + ' · 우리 선수', bar + (Y.gauge ? Y.gauge('이 두 기록이 있는 선수', pts.length, 3, '명', minM + '분 넘게 뛴 선수 ' + L.length + '명 중 ' + pts.length + '명이 두 기록을 다 갖고 있어요.' + (minM > 180 ? ' 막대를 왼쪽으로 옮기면 더 보여요.' : ' 경기가 쌓이면 늘어나요.')) : '<p class="empty">이 두 기록이 있는 선수가 3명 이상이면 그려져요.</p>'), 'lx-pm wide');
    var xs = pts.map(function (z) { return z.v[PM.x]; }), ys = pts.map(function (z) { return z.v[PM.y]; }), med = function (a) { var b = a.slice().sort(function (p, q) { return p - q; }); return b[b.length >> 1]; };
    var lo = function (a) { var mn = Math.min.apply(null, a), mxv = Math.max.apply(null, a); return mn > mxv * 0.35 ? Math.max(0, mn - (mxv - mn) * 0.12) : 0; }, x0 = lo(xs), y0 = lo(ys), xm = (Math.max.apply(null, xs) - x0) * 1.12 + x0 || 1, ym = (Math.max.apply(null, ys) - y0) * 1.12 + y0 || 1, mx0 = med(xs), my0 = med(ys), mxMin = Math.max.apply(null, pts.map(function (z) { return z.p.minutes || 0; }));
    var W = 760, Ht = 420, L0 = 44, R0 = 14, T0 = 16, B0 = 34, x = function (v) { return L0 + (v - x0) / (xm - x0) * (W - L0 - R0); }, y = function (v) { return T0 + (1 - (v - y0) / (ym - y0)) * (Ht - T0 - B0); }, s = '';
    for (var k = 0; k <= 4; k++) { var vx = x0 + (xm - x0) * k / 4, vy = y0 + (ym - y0) * k / 4; s += '<line class="gl" x1="' + x(vx) + '" x2="' + x(vx) + '" y1="' + T0 + '" y2="' + (Ht - B0) + '"/><text x="' + x(vx) + '" y="' + (Ht - B0 + 15) + '" text-anchor="middle">' + num(vx, 1) + '</text><line class="gl" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(vy) + '" y2="' + y(vy) + '"/><text x="' + (L0 - 6) + '" y="' + (y(vy) + 4) + '" text-anchor="end">' + num(vy, 1) + '</text>'; }
    s += '<line x1="' + x(mx0) + '" x2="' + x(mx0) + '" y1="' + T0 + '" y2="' + (Ht - B0) + '" stroke="#94a3b8" stroke-dasharray="5 4"/><line x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(my0) + '" y2="' + y(my0) + '" stroke="#94a3b8" stroke-dasharray="5 4"/>';
    s += '<text x="' + (W - R0 - 6) + '" y="' + (T0 + 13) + '" text-anchor="end" class="nm" style="fill:var(--uic3_15_1, #e0a92e)">⭐ 둘 다 높음</text><text x="' + (L0 + 6) + '" y="' + (T0 + 13) + '" class="nm" style="fill:var(--uic10_13_2, #9b7bea)">↑ ' + esc(lab[PM.y]) + ' 쪽</text><text x="' + (W - R0 - 6) + '" y="' + (Ht - B0 - 8) + '" text-anchor="end" class="nm" style="fill:var(--uic9_13_2, #4f8dff)">' + esc(lab[PM.x]) + ' 쪽 →</text>';
    var placed = [], q = { both: [], y: [], x: [] }, rx = (xm - x0) || 1, ry = (ym - y0) || 1, named = {};
    pts.slice().sort(function (a, b) { return ((b.v[PM.x] - x0) / rx + (b.v[PM.y] - y0) / ry) - ((a.v[PM.x] - x0) / rx + (a.v[PM.y] - y0) / ry); }).slice(0, 5).forEach(function (z) { named[z.p.name] = 1; });
    pts.sort(function (a, b) { return (b.p.minutes || 0) - (a.p.minutes || 0); }).forEach(function (z) {
      var vx = z.v[PM.x], vy = z.v[PM.y], hx = vx >= mx0, hy = vy >= my0, c = hx && hy ? '#e0a92e' : hy ? '#9b7bea' : hx ? '#4f8dff' : '#94a3b8', r = 5 + (z.p.minutes || 0) / mxMin * 8, px = x(vx), py = y(vy);
      if (hx && hy) q.both.push(z); else if (hy) q.y.push(z); else if (hx) q.x.push(z);
      s += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + c + '" fill-opacity=".3" stroke="' + c + '" stroke-width="2" data-pid="' + esc(z.p.name) + '" style="cursor:pointer"><title>' + esc(H.cleanName(z.p.name) + ' · ' + lab[PM.x] + ' ' + num(vx, 2) + ' · ' + lab[PM.y] + ' ' + num(vy, 2)) + '</title></circle>';
      var nm = H.lastName(z.p.name), lw = nm.length * 6.8 + 4, left = px + r + lw + 4 > W - R0, bx = left ? px - r - 4 - lw : px + r + 4, box = [bx, py - 8, bx + lw, py + 6];
      if (named[z.p.name] && !placed.some(function (b) { return box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]; })) { placed.push(box); s += '<text x="' + bx.toFixed(1) + '" y="' + (py + 4).toFixed(1) + '" class="nm">' + esc(nm) + '</text>'; }
    });
    var li = function (a) { return a.slice(0, 3).map(function (z) { return '<div class="lx-row" data-pid="' + esc(z.p.name) + '" style="cursor:pointer"><b>' + esc(H.cleanName(z.p.name)) + '</b><small>' + num(z.v[PM.x], 2) + ' · ' + num(z.v[PM.y], 2) + '</small></div>'; }).join('') || '<p class="lx-note">없어요</p>'; };
    return card('🗺 선수 기록 지도', subT + ' · 점선 = 팀 중간값 · 원 크기 = 출전 시간 · 이름은 위 5명', bar + '<div class="lx-wrap"><div class="lx-two"><svg viewBox="0 0 ' + W + ' ' + Ht + '" role="img" aria-label="선수 기록 지도">' + s + '</svg>'
      + '<div style="display:grid;gap:8px;align-content:start"><div class="lx-box"><h4>⭐ 둘 다 높음</h4>' + li(q.both) + '</div><div class="lx-box"><h4>↑ ' + esc(lab[PM.y]) + ' 쪽</h4>' + li(q.y) + '</div><div class="lx-box"><h4>' + esc(lab[PM.x]) + ' 쪽 →</h4>' + li(q.x) + '</div></div></div></div>'
      + '<p class="lx-note">우리 선수만 · 다른 팀 선수는 FM이 세부 기록을 주지 않아요</p>', 'lx-pm wide');
  }

  // ═════ 🏅 리그 속 우리 선수 ═════
  var LR = { t: null };
  function lrank(d) {
    css();
    var B = ((d.stats && d.stats.league) || []).filter(function (b) { return b && b.title && (b.rows || []).length; });
    if (!B.length) return card('🏅 리그 속 우리 선수', 'FM 리그 기록 순위', '<p class="empty">FM 리그 기록 화면의 순위를 읽으면 나와요.</p>');
    var S = H.loadJson(H.careerKey(d, 'lgrank'), null), mon = String(d.gameDate || '').slice(0, 7), prevK = S && S.season === d.season ? Object.keys(S.m || {}).filter(function (k) { return k < mon; }).sort().pop() : null, prev = prevK ? S.m[prevK] : null;
    var best = B.map(function (b) { var i = -1; b.rows.some(function (r, j) { if (r.mine) { i = j; return true; } return false; }); return { b: b, i: i, r: i >= 0 ? b.rows[i] : null }; });
    var rows = best.map(function (z) {
      var n = z.b.rows.length, rk = z.i + 1, w = z.r ? Math.round((n - z.i) / n * 100) : 0, was = z.r && prev ? prev[z.b.title + '|' + z.r.name] : null, mv = was ? was - rk : null;
      var col = z.r ? (rk <= 3 ? '#e0a92e' : rk <= 6 ? '#3fbf7f' : '#4f8dff') : 'transparent';
      return '<div class="lx-pr"><span><b>' + esc(z.b.title) + '</b>' + (z.r ? '<small>' + esc(H.cleanName(z.r.name)) + '</small>' : '') + '</span><div class="bar"><i style="width:' + w + '%;background:' + col + '"></i></div><b>' + (z.r ? rk + '위' : '<small style="margin:0">순위 밖</small>') + '</b><span class="' + (mv > 0 ? 'up' : mv < 0 ? 'dn' : '') + '">' + (mv ? (mv > 0 ? '▲' : '▼') + Math.abs(mv) : z.r ? '–' : '') + '</span></div>';
    }).join('');
    var cur = B.filter(function (b) { return b.title === LR.t; })[0] || B.filter(function (b) { return /골|득점/.test(b.title); })[0] || B[0], lead = cur.rows[0];
    var tb = '<div class="lx-sel">' + B.map(function (b) { return '<button type="button" class="ghost" data-lxlr="' + esc(b.title) + '" style="padding:3px 8px;font-size:12px' + (b === cur ? ';border-color:var(--acc);color:var(--ink)' : '') + '">' + esc(b.title) + '</button>'; }).join('') + '</div>'
      + cur.rows.map(function (r, i) { return '<div class="lx-row"' + (r.mine ? ' style="background:color-mix(in srgb,var(--acc) 10%,transparent);border-radius:6px;padding-left:6px"' : '') + '><span class="v" style="width:18px">' + (i + 1) + '</span><b>' + esc(H.cleanName(r.name)) + ' <small>' + esc(r.team || '') + '</small></b><span class="v">' + esc(r.text != null ? r.text : r.value) + '</span></div>'; }).join('');
    var inTop = best.filter(function (z) { return z.r && z.i < 10; }).length, first = best.filter(function (z) { return z.i === 0; }).length;
    return card('🏅 리그 속 우리 선수', 'FM 리그 기록 순위 · 항목마다 우리 팀 최고 순위 · ▲▼ 지난달', '<div class="lx-kp"><div class="lx-k"><span>TOP ' + (B[0].rows.length) + ' 안</span><b>' + inTop + '</b><em>/ ' + B.length + '개 항목</em></div><div class="lx-k"><span>리그 1위</span><b>' + first + '</b><em>개 항목</em></div>' + (lead && !lead.mine ? '<div class="lx-k"><span>' + esc(cur.title) + ' 1위</span><b style="font-size:14px">' + esc(H.cleanName(lead.name)) + '</b><em>' + esc(lead.text != null ? lead.text : lead.value) + '</em></div>' : '') + '</div>'
      + '<div class="lx-wrap"><div class="lx-two"><div>' + rows + '</div><div class="lx-box">' + tb + '</div></div></div><p class="lx-note">FM이 보여 주는 상위 ' + B[0].rows.length + '명 안에 없으면 "순위 밖" · 지난달 순위는 야고비가 달마다 기억해요</p>', 'lx-lr wide');
  }

  // ═════ 📷 snap ═════
  var PROPS = ['display', 'position', 'top', 'right', 'bottom', 'left', 'width', 'height', 'min-width', 'max-width', 'margin', 'padding', 'border', 'border-radius', 'box-sizing', 'background', 'background-color', 'background-image', 'color', 'font', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-align', 'white-space', 'overflow', 'text-overflow', 'opacity', 'gap', 'grid-template-columns', 'grid-template-rows', 'grid-column', 'align-items', 'align-content', 'justify-content', 'justify-items', 'flex', 'flex-direction', 'flex-wrap', 'vertical-align', 'fill', 'stroke', 'stroke-width', 'stroke-opacity', 'fill-opacity', 'stroke-dasharray', 'box-shadow', 'text-decoration', 'font-variant-numeric', 'transform', 'place-items', 'z-index'];
  function inline(src, dst) {
    var cs = getComputedStyle(src), st = ''; PROPS.forEach(function (p) { var v = cs.getPropertyValue(p); if (v) st += p + ':' + v + ';'; }); dst.setAttribute('style', st);
    for (var i = 0, a = src.children, b = dst.children; i < a.length && i < b.length; i++) inline(a[i], b[i]);
  }
  function snap(el) {
    try {
      // a wide card is laid out at 660px for the shot (its two columns stack), then put back in the same task, so nothing flashes
      var w0 = el.getBoundingClientRect().width, nar = w0 > 720, keep = el.style.width; if (nar) el.style.width = '660px';
      var box = el.getBoundingClientRect(), w = Math.ceil(box.width), h = Math.ceil(box.height), c0 = el.cloneNode(true);
      try { inline(el, c0); } finally { if (nar) el.style.width = keep; }
      [].forEach.call(c0.querySelectorAll('.lab-snap, .lc-snap, .lc-pin, .lc-more, .lq-x, select, button.linkbtn, [data-lxpos], [data-lxlr]'), function (x) { if (x.tagName === 'SELECT') { var t = document.createElement('b'); t.textContent = x.options[x.selectedIndex] ? x.options[x.selectedIndex].text : ''; x.replaceWith(t); } else x.remove(); });
      // no photos or crests in a shared image: initials only
      [].forEach.call(c0.querySelectorAll('img'), function (im) { var sp = document.createElement('span'), nm = String(im.getAttribute('alt') || im.closest('[data-pid]') && im.closest('[data-pid]').getAttribute('data-pid') || '').replace(/[^A-Za-z가-힣 ]/g, ''); sp.textContent = nm.split(' ').filter(Boolean).map(function (q) { return q[0]; }).join('').slice(0, 2).toUpperCase(); sp.setAttribute('style', (im.getAttribute('style') || '') + ';display:inline-grid;place-items:center;width:' + (im.offsetWidth || 22) + 'px;height:' + (im.offsetHeight || 22) + 'px;border-radius:50%;background:var(--uin13, #2a3344);color:var(--uin35, #cbd5e1);font:800 9px sans-serif'); im.replaceWith(sp); });
      c0.style.margin = '0'; c0.style.transform = 'none';
      var OW = 1080, OH = 1350, pad = 60, sc = Math.min((OW - pad * 2) / w, (OH - pad * 2 - 70) / h), bg = getComputedStyle(document.body).backgroundColor || '#0b0f16';
      var wrap = '<div xmlns="http://www.w3.org/1999/xhtml" style="width:' + OW + 'px;height:' + OH + 'px;background:' + bg + ';display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:' + getComputedStyle(document.body).fontFamily.replace(/"/g, "'") + '"><div style="width:' + w + 'px;height:' + h + 'px;transform:scale(' + sc.toFixed(3) + ');transform-origin:center">' + new XMLSerializer().serializeToString(c0) + '</div>'
        + '<div style="position:absolute;bottom:34px;left:0;right:0;text-align:center;color:var(--uin27, #8b95a5);font:700 22px sans-serif;letter-spacing:.08em">YAGOBI DATA LAB · ' + esc(String((H.state.data || {}).gameDate || '').replace(/-/g, '.')) + '</div></div>';
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + OW + '" height="' + OH + '"><foreignObject x="0" y="0" width="100%" height="100%">' + wrap + '</foreignObject></svg>';
      var img = new Image();
      img.onload = function () {
        try { var cv = document.createElement('canvas'); cv.width = OW; cv.height = OH; cv.getContext('2d').drawImage(img, 0, 0); cv.toBlob(function (blob) { if (!blob) return fail(); var a = document.createElement('a'), t = (el.querySelector('h4, h3') || {}).textContent || 'card'; a.href = URL.createObjectURL(blob); a.download = 'Yagobi_DataLab_' + String(t).replace(/[📷⤢]|크게/g, '').replace(/[^0-9A-Za-z가-힣]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); try { H.toast('📷', '이미지로 저장했어요', '다운로드 폴더를 확인해 주세요. (1080×1350)', false); } catch (e) { } }, 'image/png'); } catch (e) { fail(); }
      };
      img.onerror = fail; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch (e) { fail(); }
    function fail() { try { H.toast('📷', '이미지를 만들지 못했어요', '이 카드는 저장할 수 없어요. 다른 카드로 해 주세요.', false); } catch (e) { } }
  }

  // ═════ events ═════
  function swap(sel, html) { var c = document.querySelector(sel); if (!c) return; var t = document.createElement('div'); t.innerHTML = html; c.replaceWith(t.firstChild); }
  document.addEventListener('change', function (e) {
    var t = e.target, d = H.state.data; if (!d || !t.getAttribute) return;
    if (t.getAttribute('data-lxn')) { XN = +t.value || 5; swap('.lx-xg', xg(d)); }
    else if (t.getAttribute('data-lxpm')) { PM[t.getAttribute('data-lxpm')] = t.value; swap('.lx-pm', pmap(d)); }
    else if (t.hasAttribute('data-lxmin')) { PM.min = +t.value || 0; swap('.lx-pm', pmap(d)); }   // dl-map-v1: redraw once on release
  });
  document.addEventListener('input', function (e) { var t = e.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-lxmin')) return; var o = t.parentNode && t.parentNode.querySelector('[data-lxminv]'); if (o) o.textContent = t.value + '분+'; });
  document.addEventListener('click', function (e) {
    var b, d = H.state.data; if (!d || !e.target.closest) return;
    if ((b = e.target.closest('[data-lxpos]'))) { PM.pos = b.getAttribute('data-lxpos'); swap('.lx-pm', pmap(d)); }
    else if ((b = e.target.closest('[data-lxunit]'))) { PM.unit = b.getAttribute('data-lxunit'); swap('.lx-pm', pmap(d)); }
    else if (e.target.closest('[data-lxminauto]')) { PM.min = 0; swap('.lx-pm', pmap(d)); }
    else if ((b = e.target.closest('[data-lxpair]'))) { var p = b.getAttribute('data-lxpair').split(','); PM.x = p[0]; PM.y = p[1]; swap('.lx-pm', pmap(d)); }
    else if ((b = e.target.closest('[data-lxlr]'))) { LR.t = b.getAttribute('data-lxlr'); swap('.lx-lr', lrank(d)); }
  });
  Y.mods.labx = { xg: xg, net: net, pmap: pmap, lrank: lrank, snap: snap };
})();
