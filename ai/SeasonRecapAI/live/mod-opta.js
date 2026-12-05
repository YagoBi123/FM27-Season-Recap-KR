/* Yagobi — 옵타식 기록 (jacob 12-04 "다 넣어", MLB 스레드 · 기존 기능과 겹치는 건 합침). Loaded the first time a piece is shown.
   · seg     15분 구간별 필드 틸트 · 압박(PPDA*) — 경기 중 15분 구간표(app.js mcZone)와 MLB 라인스코어가 같이 써요
   · xgSlot  📊 데이터 랩 › 우리 팀: 'xG 추세 | 기대 승점' 한 칸 (경기별 xG로 계산한 승·무·패 확률 → 기대 승점)
   · style   🧬 전술 › 실전 검증: 팀 스타일 지문 (경기당 평균을 우리와 맞붙은 상대 팀들 사이에 놓기) + 스타일 지도
   · gk      🧤 기록실 › 골키퍼: 5경기 단위 허용 xG vs 실점
   · facts   📌 기록 한 줄 (옵타 팩트식): 다음 경기 허브 3줄 · 종료 카드 1줄. 틀 문장 · AI 호출 없음
   Reads only what 야고비 already keeps (match records with both teams' stats). Writes nothing.
   * PPDA: 상대 패스 ÷ 우리 태클 시도 + 가로채기 + 파울. FM은 구역을 주지 않아 경기장 전체 기준이에요. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !window.YG_LB) return;
  var H = window.YG_LB(), esc = H.esc, num = H.num, cleanName = H.cleanName;
  var CSS = '.opx{font-variant-numeric:tabular-nums}.opx svg{display:block;width:100%;height:auto}.opx svg text{fill:var(--faint);font-size:11px}.opx svg .gl{stroke:var(--line)}.opx svg .nm{fill:var(--ink);font-weight:700;font-size:11.5px}'
    + '.opx-lb{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:11px;font-weight:800;color:var(--faint);letter-spacing:.3px;margin:0 0 6px}.opx-lb i{font-style:normal;font-weight:600;letter-spacing:0}'
    + '.opx-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:0 0 10px}.opx-k div{padding:6px 10px 6px 0;min-width:0}.opx-k div+div{border-left:1px solid var(--line);padding-left:10px}'
    + '.opx-k small{display:block;font-size:11px;color:var(--faint);font-weight:700;white-space:nowrap}.opx-k b{display:block;font-size:20px;font-weight:800;line-height:1.25}.opx-k em{font-style:normal;font-size:11px;color:var(--muted)}'
    + '.opx .up{color:#3fbf7f}.opx .dn{color:#e5604f}.opx .us{color:#ff7a5c}html[data-theme="light"] .opx .up{color:#14603a}html[data-theme="light"] .opx .dn{color:#a3241a}html[data-theme="light"] .opx .us{color:#c2410c}'
    + '.opx-two{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:16px;align-items:start}.opx-wrap{container-type:inline-size}@container (max-width:980px){.opx-two{grid-template-columns:minmax(0,1fr)}.opx-two>div{max-width:660px}}'
    + '.opx-tb{width:100%;border-collapse:collapse;font-size:12.5px}.opx-tb th{font-size:11px;color:var(--faint);font-weight:700;text-align:right;padding:4px 6px;border-bottom:1px solid var(--line);white-space:nowrap}.opx-tb td{padding:4px 6px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}.opx-tb th:first-child,.opx-tb td:first-child{text-align:left;padding-left:0}.opx-tb td.o{max-width:120px;overflow:hidden;text-overflow:ellipsis}'
    + '.opx-wdl{display:inline-flex;width:84px;height:8px;border-radius:2px;overflow:hidden;vertical-align:middle}.opx-wdl i{display:block;height:100%}'
    + '.opx-sw{display:grid;grid-template-columns:minmax(84px,110px) minmax(0,1fr) 58px 34px;gap:8px;align-items:center;height:27px;font-size:12.5px}.opx-sw>span{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.opx-sw>b{text-align:right;font-weight:800}.opx-sw>em{font-style:normal;text-align:right;font-size:11px;color:var(--faint)}'
    + '.opx-bee{position:relative;height:14px}.opx-bee:before{content:"";position:absolute;left:0;right:0;top:7px;height:1px;background:var(--line)}.opx-bee i{position:absolute;top:4px;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:rgba(148,163,184,.55)}.opx-bee i.nx{background:#5f8ff0;width:8px;height:8px;top:3px;margin-left:-4px}'
    + '.opx-bee u{position:absolute;top:1px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#ff5a3c;box-shadow:0 0 0 2px rgba(0,0,0,.25)}.opx-bee s{position:absolute;top:1px;width:2px;height:12px;margin-left:-1px;background:var(--ink);opacity:.55;text-decoration:none}'
    + '.opx-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}.opx-chips span{font-size:11.5px;font-weight:700;padding:3px 8px;border:1px solid var(--line);border-radius:6px;color:var(--muted)}.opx-chips span b{color:#ff7a5c}html[data-theme="light"] .opx-chips span b{color:#c2410c}'
    + '.opx-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11.5px;color:var(--muted);margin:6px 0 0}.opx-leg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:-1px}'
    + '.opx-note{font-size:11.5px;color:var(--faint);margin:8px 0 0}.opx-seg{margin:0 0 8px}'
    + '.opx-f{display:grid;grid-template-columns:58px minmax(0,1fr) 30px;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--line)}.opx-f:first-child{border-top:0}.opx-f>b{font-size:20px;font-weight:850;text-align:right;line-height:1;white-space:nowrap}.opx-f>p{margin:0;font-size:12.5px;line-height:1.4}.opx-f>p small{display:block;font-size:11px;color:var(--faint)}'
    + '.opx-rar{display:inline-flex;gap:2px}.opx-rar i{width:4px;height:9px;background:var(--line)}.opx-rar i.on{background:#ff7a5c}'
    + '.opx-facts{margin:10px 0 0;padding-top:8px;border-top:1px solid var(--line)}.opx-facts .opx-lb{margin-bottom:2px}'
    + '.opx-fl{display:flex;gap:8px;align-items:baseline;margin:6px 0 0;font-size:12px;line-height:1.4}.opx-fl small{flex:none;font-size:11px;font-weight:800;color:var(--faint)}.opx-fl b{color:#ff7a5c}html[data-theme="light"] .opx-fl b{color:#c2410c}'
    + '.leaders.l4g{grid-template-columns:repeat(3,minmax(0,1fr)) minmax(0,1.35fr)}@media (max-width:1100px){.leaders.l4g{grid-template-columns:1fr 1fr}}.opx-gkc h3{display:flex;align-items:center;gap:6px}.opx-gk{display:flex;align-items:flex-end;gap:8px;height:84px;padding:0 2px}.opx-gk div{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0}.opx-gk .bb{display:flex;align-items:flex-end;gap:3px;height:62px}.opx-gk .bb i{display:block;width:14px;border-radius:2px 2px 0 0}.opx-gk small{font-size:11px;color:var(--faint);white-space:nowrap}';
  function css() { if (document.getElementById('opx-css')) return; var s = document.createElement('style'); s.id = 'opx-css'; s.textContent = CSS; document.head.appendChild(s); }
  var US = '#ff5a3c', THEM = '#5f8ff0', GREY = 'rgba(148,163,184,.55)';
  function nz(v) { return v == null || v === '' || isNaN(v) ? null : +v; }
  function f1(v) { return v == null ? '–' : num(v, 1); }
  function sg(v, d) { return v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), d == null ? 1 : d); }
  function card(t, sm, inner, cls) { return '<div class="card opx ' + (cls || '') + '"><h3>' + t + (sm ? '<small>' + sm + '</small>' : '') + '</h3>' + inner + '</div>'; }

  // ═════ records ═════
  function mh(d, r) { return r.mineHome != null ? !!r.mineHome : r.home === d.club; }
  function inter(M) { var s = 0, n = 0; (M || []).forEach(function (p) { if (p && p.interceptions != null) { s += +p.interceptions || 0; n++; } }); return n ? s : null; }
  // One side's numbers in one match (a = that side's stats, b = the other side's, men = that side's players).
  function side(a, b, men) {
    if (!a || !b) return null;
    var g = function (o, k) { return nz(o[k]); }, pa = g(a, 'PassAttempts'), f3 = g(a, 'FinalThirdPasses'), f3o = g(b, 'FinalThirdPasses'), sh = g(a, 'TotalShots'), xg = g(a, 'ExpectedGoals');
    var act = g(a, 'TackleAttempts') != null ? (g(a, 'TackleAttempts') || 0) + (g(a, 'FoulsMade') || 0) + (inter(men) || 0) : null, opa = g(b, 'PassAttempts');
    return { pos: g(a, 'TotalPossession'), tilt: f3 != null && f3o != null && f3 + f3o >= 10 ? f3 / (f3 + f3o) * 100 : null, ppda: act && opa != null ? opa / act : null,
      prog: g(a, 'ProgressivePasses'), direct: pa && g(a, 'ProgressivePasses') != null ? g(a, 'ProgressivePasses') / pa * 100 : null, cross: pa && g(a, 'CrossAttempts') != null ? g(a, 'CrossAttempts') / pa * 100 : null,
      longs: sh && g(a, 'LongShots') != null ? g(a, 'LongShots') / sh * 100 : null, xgs: sh && xg != null ? xg / sh : null, km: g(a, 'DistanceRan') != null ? (g(a, 'DistanceRan') > 1000 ? g(a, 'DistanceRan') / 1000 : g(a, 'DistanceRan')) : null, xg: xg, sh: sh };
  }
  // Competitive matches of this save, oldest first. season = only since the last summer break (a gap of 45+ days).
  function games(d, season) {
    var L = []; try { L = (H.mcStore(d).list || []).filter(function (r) { return r && r.date && r.hs != null && r['as'] != null && !H.isFriendlyComp(r.comp); }); } catch (e) { L = []; }
    L = L.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    if (season && L.length) { var cut = 0; for (var i = 1; i < L.length; i++) if ((Date.parse(L[i].date) - Date.parse(L[i - 1].date)) / 864e5 >= 45) cut = i; L = L.slice(cut); }
    return L.map(function (r) { var h = mh(d, r); return { r: r, mh: h, opp: h ? r.away : r.home, home: h, us: +(h ? r.hs : r['as']) || 0, th: +(h ? r['as'] : r.hs) || 0,
      U: side(h ? r.hStats : r.aStats, h ? r.aStats : r.hStats, h ? r.hMen : r.aMen), T: side(h ? r.aStats : r.hStats, h ? r.hStats : r.aStats, h ? r.aMen : r.hMen) }; });
  }

  // ═════ 15' tilt · PPDA* (for the MLB line score too) ═════
  function seg(rec, mineHome) { try { var t = Y.mcTiltSeg ? Y.mcTiltSeg(rec, mineHome) : null; if (!t || !t.seg || t.seg.length !== 6 || !t.seg.some(Boolean)) return null; return t.seg.map(function (x) { return x ? { tilt: x.tilt, ppdaU: x.ppdaU, ppdaT: x.ppdaT } : null; }); } catch (e) { return null; } }

  // ═════ 📊 기대 승점 (xPts) ═════
  function ptab(l) { var p = [], f = Math.exp(-l), i; for (i = 0; i <= 10; i++) { p.push(f); f = f * l / (i + 1); } return p; }
  function wdl(xu, xt) { var a = ptab(Math.max(0.05, xu)), b = ptab(Math.max(0.05, xt)), w = 0, dr = 0, l = 0; a.forEach(function (pa, i) { b.forEach(function (pb, j) { var q = pa * pb; if (i > j) w += q; else if (i === j) dr += q; else l += q; }); }); var s = w + dr + l; return [w / s, dr / s, l / s]; }
  var XM = (function () { try { return localStorage.getItem('yagobi.opx.xg') === 'xpts' ? 'xpts' : 'xg'; } catch (e) { return 'xg'; } })(), XL = true;
  function xgSlot(d) {
    css(); try { XM = localStorage.getItem('yagobi.opx.xg') === 'xpts' ? 'xpts' : 'xg'; } catch (e) { }
    var tabs = '<div class="seg small opx-seg">' + [['xg', '📈 xG 추세'], ['xpts', '📊 기대 승점']].map(function (t) { return '<button type="button" data-opxm="' + t[0] + '" class="' + (XM === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    var inner = XM === 'xpts' ? xpts(d) : (Y.modPiece ? Y.modPiece('labx', 'xg', [d]) : '');
    return '<div class="opx-slot">' + tabs + inner + '</div>';
  }
  function xpts(d) {
    css();
    var all = games(d, true).filter(function (g) { return g.U && g.T && g.U.xg != null && g.T.xg != null; });
    var lg = all.filter(function (g) { try { return Y.mcLeagueMatch ? Y.mcLeagueMatch(d, g.r) : true; } catch (e) { return true; } });
    var G = XL && lg.length >= 3 ? lg : all, isLg = G === lg && XL;
    var segT = '<div class="seg small" style="float:right;margin-top:-2px">' + [[1, '리그'], [0, '전체 대회']].map(function (t) { return '<button type="button" data-opxl="' + t[0] + '" class="' + ((t[0] === 1) === isLg ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (G.length < 3) return card('📊 기대 승점 (xPts)', '경기마다 두 팀 xG로 계산한 승·무·패 확률', '<p class="empty">야고비가 xG를 본 경기가 3경기 이상 쌓이면 그려져요 (지금 ' + G.length + '경기).</p>', 'opx-xp');
    var ca = 0, ce = 0, A = [], E = [], xd = 0, gx = 0, ga = 0, close = [0, 0];
    G.forEach(function (g) { g.p = wdl(g.U.xg, g.T.xg); g.xp = 3 * g.p[0] + g.p[1]; g.pt = g.us > g.th ? 3 : g.us === g.th ? 1 : 0; ca += g.pt; ce += g.xp; A.push(ca); E.push(ce); xd += g.U.xg - g.T.xg; gx += g.T.xg; ga += g.th; if (Math.abs(g.us - g.th) === 1) { if (g.us > g.th) close[0]++; else close[1]++; } });
    var n = G.length, diff = ca - ce;
    var kp = '<div class="opx-k"><div><small>실제 승점</small><b>' + ca + '</b><em>' + n + '경기</em></div><div><small>xPts</small><b>' + num(ce, 1) + '</b><em>xG로 본 몫</em></div><div><small>차이</small><b class="' + (diff >= 0 ? 'up' : 'dn') + '">' + sg(diff) + '</b><em>' + (diff >= 3 ? '운이 따른 편' : diff <= -3 ? '내용보다 아쉬운 결과' : '내용대로') + '</em></div>'
      + '<div><small>xG 차</small><b>' + sg(xd) + '</b><em>경기당 ' + sg(xd / n, 2) + '</em></div><div><small>실점 − 허용 xG</small><b class="' + (ga - gx <= 0 ? 'up' : 'dn') + '">' + sg(ga - gx) + '</b><em>' + (ga - gx <= -2 ? '키퍼 덕' : ga - gx >= 2 ? '막을 걸 못 막음' : '') + '</em></div><div><small>1골 차 경기</small><b>' + close[0] + '승 ' + close[1] + '패</b></div></div>';
    var W = 560, Ht = 220, L0 = 30, R0 = 46, T0 = 10, B0 = 24, mx = Math.max(6, Math.ceil(Math.max(ca, ce) / 5) * 5), x = function (i) { return L0 + (n === 1 ? 0 : i / (n - 1)) * (W - L0 - R0); }, y = function (v) { return T0 + (1 - v / mx) * (Ht - T0 - B0); };
    var s = '', st = mx <= 15 ? 5 : mx <= 45 ? 15 : 30;
    for (var v = 0; v <= mx; v += st) s += '<line class="gl" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (L0 - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    s += '<polygon points="' + A.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ') + ' ' + E.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).reverse().join(' ') + '" fill="' + (diff >= 0 ? 'rgba(255,90,60,.14)' : 'rgba(95,143,240,.16)') + '"/>';
    s += '<polyline points="' + E.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ') + '" fill="none" stroke="' + THEM + '" stroke-width="2" stroke-dasharray="5 4"/>';
    s += '<polyline points="' + A.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ') + '" fill="none" stroke="var(--ink)" stroke-width="2.2"/>';
    var ly = Math.abs(y(ca) - y(ce)) < 14 ? (ca >= ce ? [-7, 9] : [9, -7]) : [0, 0];
    s += '<text class="nm" x="' + (x(n - 1) + 6) + '" y="' + (y(ca) + 4 + ly[0]) + '">' + ca + '</text><text x="' + (x(n - 1) + 6) + '" y="' + (y(ce) + 4 + ly[1]) + '" style="fill:' + THEM + ';font-weight:800">' + num(ce, 1) + '</text>';
    var step = Math.max(1, Math.ceil(n / 7)); G.forEach(function (g, i) { if (i % step === 0 || i === n - 1) s += '<text x="' + x(i) + '" y="' + (Ht - 6) + '" text-anchor="middle">' + esc(H.md(g.r.date)) + '</text>'; });
    var rows = G.slice(-8).reverse().map(function (g) { var dd = g.pt - g.xp; return '<tr><td class="o">' + esc(g.opp || '') + (g.home ? '' : ' <small class="dim">원정</small>') + '</td><td><b>' + g.us + '–' + g.th + '</b></td><td>' + num(g.U.xg, 2) + ' · ' + num(g.T.xg, 2) + '</td><td><span class="opx-wdl" title="' + esc('승 ' + Math.round(g.p[0] * 100) + '% · 무 ' + Math.round(g.p[1] * 100) + '% · 패 ' + Math.round(g.p[2] * 100) + '%') + '"><i style="width:' + (g.p[0] * 100).toFixed(1) + '%;background:' + US + '"></i><i style="width:' + (g.p[1] * 100).toFixed(1) + '%;background:rgba(148,163,184,.5)"></i><i style="width:' + (g.p[2] * 100).toFixed(1) + '%;background:' + THEM + '"></i></span></td><td>' + num(g.xp, 2) + '</td><td>' + g.pt + '</td><td class="' + (dd >= 0 ? 'up' : 'dn') + '">' + sg(dd, 2) + '</td></tr>'; }).join('');
    var tb = '<table class="opx-tb"><tr><th>상대</th><th>결과</th><th>xG</th><th>승 · 무 · 패</th><th>xPts</th><th>실제</th><th>차이</th></tr>' + rows + '</table>';
    return card('📊 기대 승점 (xPts)' + segT, (isLg ? '리그' : '전체 대회') + ' · 경기마다 두 팀 xG로 계산한 승·무·패 확률 · 이번 시즌', kp + '<div class="opx-wrap"><div class="opx-two"><div><div class="opx-lb">누적 승점 <i><b style="color:var(--ink)">━ 실제</b> · <b style="color:' + THEM + '">╌ xPts</b></i></div><svg viewBox="0 0 ' + W + ' ' + Ht + '" role="img" aria-label="누적 승점과 기대 승점">' + s + '</svg></div><div><div class="opx-lb">최근 8경기 <i>막대 = xG로 본 승·무·패</i></div>' + tb + '</div></div></div>'
      + '<p class="opx-note">리그 전체 팀은 🏁 리그 레이스의 \'기대보다 잘하는 팀\'(득실 기준)에서, 우리 팀은 여기서 경기별 xG로 더 자세히 봐요.</p>', 'opx-xp wide');
  }

  // ═════ 🧬 팀 스타일 지문 ═════
  var SM = [['pos', '점유율', '%', 0], ['tilt', '필드 틸트', '%', 0], ['ppda', '압박 강도 (PPDA*)', '', 1, true], ['prog', '전진 패스', '', 0], ['direct', '직선성', '%', 1], ['cross', '크로스 비중', '%', 0], ['longs', '중거리 슈팅 비중', '%', 0], ['xgs', 'xG / 슈팅', '', 2], ['xgsA', '허용 xG / 슈팅', '', 2, true], ['km', '활동량', 'km', 1]];
  function avg(L, k) { var s = 0, c = 0; L.forEach(function (o) { var v = o && o[k]; if (v != null && !isNaN(v)) { s += v; c++; } }); return c ? s / c : null; }
  function styleData(d) {
    var G = games(d, true).filter(function (g) { return g.U && g.T && (g.U.tilt != null || g.U.ppda != null); });
    if (G.length < 5) G = games(d, false).filter(function (g) { return g.U && g.T && (g.U.tilt != null || g.U.ppda != null); }).slice(-38);
    if (G.length < 5) return null;
    G.forEach(function (g) { g.U.xgsA = g.T.xgs; g.T.xgsA = g.U.xgs; });
    var us = {}, last = {}, by = {};
    SM.forEach(function (m) { us[m[0]] = avg(G.map(function (g) { return g.U; }), m[0]); last[m[0]] = avg(G.slice(-5).map(function (g) { return g.U; }), m[0]); });
    G.forEach(function (g) { (by[g.opp] = by[g.opp] || []).push(g.T); });
    var opp = Object.keys(by).map(function (k) { var o = { team: k }; SM.forEach(function (m) { o[m[0]] = avg(by[k], m[0]); }); return o; });
    return { G: G, us: us, last: last, opp: opp };
  }
  function pctOf(S, k, inv) { var v = S.us[k]; if (v == null) return null; var L = S.opp.map(function (o) { return o[k]; }).filter(function (x) { return x != null; }); if (L.length < 3) return null; var below = L.filter(function (x) { return inv ? x > v : x < v; }).length; return Math.round(below / L.length * 100); }
  function style(d) {
    css();
    var S = styleData(d);
    if (!S) return card('🧬 팀 스타일 지문', '경기당 평균 · 상대 팀들 사이 우리 위치', '<p class="empty">두 팀 기록이 있는 경기가 5경기 이상 쌓이면 보여 드려요 (경기를 야고비를 켜 둔 채 치르면 쌓여요).</p>', 'opx-st');
    var nx = (d.next || [])[0], nxo = nx && nx.opp;
    var rows = SM.map(function (m) {
      var k = m[0], v = S.us[k]; if (v == null) return '';
      var vals = S.opp.map(function (o) { return o[k]; }).filter(function (x) { return x != null; }).concat([v, S.last[k]].filter(function (x) { return x != null; }));
      var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), span = hi - lo || 1, at = function (x) { var p = (x - lo) / span; if (m[4]) p = 1 - p; return (4 + p * 92).toFixed(1); };
      var p = pctOf(S, k, m[4]), tag = p == null ? '' : p >= 70 ? '상위' : p <= 30 ? '하위' : '중간';
      var dots = S.opp.map(function (o) { return o[k] == null ? '' : '<i class="' + (o.team === nxo ? 'nx' : '') + '" style="left:' + at(o[k]) + '%" title="' + esc(o.team + ' ' + num(o[k], m[3])) + '"></i>'; }).join('');
      return '<div class="opx-sw"><span title="' + esc(m[1]) + '">' + esc(m[1]) + '</span><div class="opx-bee">' + dots + (S.last[k] != null ? '<s style="left:' + at(S.last[k]) + '%" title="최근 5경기 ' + num(S.last[k], m[3]) + '"></s>' : '') + '<u style="left:' + at(v) + '%"></u></div><b class="' + (p != null && p >= 70 ? 'us' : '') + '">' + num(v, m[3]) + m[2] + '</b><em>' + tag + '</em></div>';
    }).join('');
    var R = SM.map(function (m) { return { m: m, p: pctOf(S, m[0], m[4]) }; }).filter(function (x) { return x.p != null; });
    var top = R.filter(function (x) { return x.p >= 70; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 2), low = R.filter(function (x) { return x.p <= 30 && x.m[0] !== 'xgsA'; }).sort(function (a, b) { return a.p - b.p; }).slice(0, 2);
    var pp = pctOf(S, 'ppda', true), po = pctOf(S, 'pos'), type = po == null || pp == null ? null : po >= 50 ? (pp >= 50 ? '점유 + 압박형' : '점유 + 물러서는 형') : (pp >= 50 ? '역습 + 압박형' : '내려앉는 형');
    var chips = '<div class="opx-chips">' + (type ? '<span>유형 <b>' + type + '</b></span>' : '') + (top.length ? '<span>강점 <b>' + top.map(function (x) { return x.m[1].replace(/ \(.*\)/, ''); }).join(' · ') + '</b></span>' : '') + (low.length ? '<span>덜 쓰는 것 ' + low.map(function (x) { return x.m[1].replace(/ \(.*\)/, ''); }).join(' · ') + '</span>' : '') + '</div>';
    // style map: possession × pressing
    var P = S.opp.filter(function (o) { return o.pos != null && o.ppda != null; }), all = P.concat([{ team: '_us', pos: S.us.pos, ppda: S.us.ppda }]).filter(function (o) { return o.pos != null && o.ppda != null; });
    var map = '';
    if (all.length >= 4) {
      var W = 460, Ht = 260, L0 = 30, R0 = 12, T0 = 14, B0 = 24, xs = all.map(function (o) { return o.pos; }).concat(S.last.pos != null && S.last.ppda != null ? [S.last.pos] : []), ys = all.map(function (o) { return o.ppda; }).concat(S.last.pos != null && S.last.ppda != null ? [S.last.ppda] : []);
      var xa = Math.min.apply(null, xs), xb = Math.max.apply(null, xs), ya = Math.min.apply(null, ys), yb = Math.max.apply(null, ys), xp = Math.max(2, (xb - xa) * 0.12), yp = Math.max(0.5, (yb - ya) * 0.16);
      var x0 = Math.floor(Math.min(xa, 50) - xp), x1 = Math.ceil(Math.max(xb, 50) + xp), y0 = ya - yp, y1 = yb + yp;
      var X = function (v) { return L0 + (v - x0) / (x1 - x0) * (W - L0 - R0); }, Yp = function (v) { return T0 + (v - y0) / (y1 - y0) * (Ht - T0 - B0); }; // low PPDA (hard press) at the top
      var mx = X(50), my = Yp(avg(all, 'ppda')), s = '';
      s += '<line class="gl" x1="' + mx.toFixed(1) + '" x2="' + mx.toFixed(1) + '" y1="' + T0 + '" y2="' + (Ht - B0) + '"/><line class="gl" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + my.toFixed(1) + '" y2="' + my.toFixed(1) + '"/>';
      s += '<text x="' + (W - R0) + '" y="' + (T0 + 2) + '" text-anchor="end">점유 + 압박</text><text x="' + (L0 + 4) + '" y="' + (T0 + 2) + '">역습 + 압박</text><text x="' + (W - R0) + '" y="' + (Ht - B0 - 5) + '" text-anchor="end">점유 + 물러섬</text><text x="' + (L0 + 4) + '" y="' + (Ht - B0 - 5) + '">내려앉기</text>';
      P.forEach(function (o) { var nxx = o.team === nxo; s += '<circle cx="' + X(o.pos).toFixed(1) + '" cy="' + Yp(o.ppda).toFixed(1) + '" r="' + (nxx ? 5 : 3.6) + '" fill="' + (nxx ? THEM : GREY) + '"><title>' + esc(o.team + ' · 점유 ' + Math.round(o.pos) + '% · PPDA* ' + num(o.ppda, 1)) + '</title></circle>' + (nxx ? '<text class="nm" x="' + (X(o.pos) + 8).toFixed(1) + '" y="' + (Yp(o.ppda) + 4).toFixed(1) + '" style="fill:' + THEM + '">' + esc(o.team) + ' (다음 상대)</text>' : ''); });
      if (S.last.pos != null && S.last.ppda != null) s += '<line x1="' + X(S.last.pos).toFixed(1) + '" y1="' + Yp(S.last.ppda).toFixed(1) + '" x2="' + X(S.us.pos).toFixed(1) + '" y2="' + Yp(S.us.ppda).toFixed(1) + '" stroke="var(--ink)" stroke-opacity=".35" stroke-dasharray="2 3"/><circle cx="' + X(S.last.pos).toFixed(1) + '" cy="' + Yp(S.last.ppda).toFixed(1) + '" r="4" fill="none" stroke="var(--ink)" stroke-opacity=".6"><title>최근 5경기</title></circle>';
      s += '<circle cx="' + X(S.us.pos).toFixed(1) + '" cy="' + Yp(S.us.ppda).toFixed(1) + '" r="7" fill="' + US + '"/><text class="nm" x="' + (X(S.us.pos) + 11).toFixed(1) + '" y="' + (Yp(S.us.ppda) + 4).toFixed(1) + '">우리</text>';
      for (var t = Math.ceil(x0 / 5) * 5; t <= x1; t += 5) s += '<text x="' + X(t).toFixed(1) + '" y="' + (Ht - 6) + '" text-anchor="middle">' + t + '%</text>';
      map = '<div class="opx-lb">스타일 지도 <i>가로 점유율 · 세로 압박 (위 = 강함)</i></div><svg viewBox="0 0 ' + W + ' ' + Ht + '" style="max-width:520px" role="img" aria-label="스타일 지도">' + s + '</svg>';
    }
    var leg = '<div class="opx-leg"><span><i style="background:' + US + '"></i>우리 (' + S.G.length + '경기 평균)</span><span><i style="background:' + GREY + '"></i>상대 팀 (우리와 맞붙은 경기)</span><span><i style="background:var(--ink);opacity:.55;border-radius:1px;width:2px"></i>최근 5경기</span>' + (nxo && S.opp.some(function (o) { return o.team === nxo; }) ? '<span><i style="background:' + THEM + '"></i>다음 상대</span>' : '') + '</div>';
    return card('🧬 팀 스타일 지문', '경기당 평균을 우리와 맞붙은 상대 팀들 사이에 놓기 · 오른쪽 = 많이 · 강하게', '<div class="opx-wrap"><div class="opx-two"><div>' + rows + chips + leg + '</div><div>' + map + '</div></div></div><p class="opx-note">* PPDA = 상대 패스 ÷ 우리 태클 시도 · 가로채기 · 파울 (낮을수록 강한 압박). FM이 구역을 주지 않아 경기장 전체 기준이에요. 두 팀 기록이 있는 경기만 써요.</p>', 'opx-st');
  }
  // per match tilt / PPDA* for the 전술별 성적표 (mod-tactic.js)
  function matchStyle(d, r) { try { var h = mh(d, r), U = side(h ? r.hStats : r.aStats, h ? r.aStats : r.hStats, h ? r.hMen : r.aMen); return U ? { tilt: U.tilt, ppda: U.ppda } : null; } catch (e) { return null; } }
  function styleMini(d) {
    css(); var S = styleData(d); if (!S) return '';
    var pp = pctOf(S, 'ppda', true), po = pctOf(S, 'pos'), type = po == null || pp == null ? null : po >= 50 ? (pp >= 50 ? '점유 + 압박형' : '점유 + 물러서는 형') : (pp >= 50 ? '역습 + 압박형' : '내려앉는 형');
    var k = [['점유율', S.us.pos, '%', 0], ['필드 틸트', S.us.tilt, '%', 0], ['PPDA*', S.us.ppda, '', 1], ['직선성', S.us.direct, '%', 1]].filter(function (x) { return x[1] != null; });
    return card('🧬 팀 스타일' + (type ? ' · ' + type : ''), S.G.length + '경기 평균 · 자세히는 전술 › 실전 검증', '<div class="opx-k">' + k.map(function (x) { return '<div><small>' + x[0] + '</small><b>' + num(x[1], x[3]) + x[2] + '</b></div>'; }).join('') + '</div><button type="button" class="linkbtn" data-goto="tactic">🔬 실전 검증에서 전체 보기 →</button>', 'opx-stm');
  }

  // ═════ 🧤 골키퍼: 5경기 단위 허용 xG vs 실점 ═════
  function gk(d) {
    css();
    var G = games(d, true).filter(function (g) { return g.T && g.T.xg != null; }); if (G.length < 5) return '';
    var B = []; for (var i = 0; i < G.length; i += 5) { var c = G.slice(i, i + 5); B.push({ n: c.length, a: i + 1, xa: c.reduce(function (s, g) { return s + g.T.xg; }, 0), ga: c.reduce(function (s, g) { return s + g.th; }, 0) }); }
    B = B.slice(-6); var mx = Math.max.apply(null, B.map(function (b) { return Math.max(b.xa, b.ga); }).concat([1])), tot = G.reduce(function (s, g) { return s + g.T.xg - g.th; }, 0);
    var bars = B.map(function (b) { return '<div title="' + esc(b.a + '–' + (b.a + b.n - 1) + '번째 경기 · 허용 xG ' + num(b.xa, 1) + ' · 실점 ' + b.ga) + '"><span class="bb"><i style="height:' + (b.xa / mx * 70).toFixed(1) + 'px;background:rgba(148,163,184,.5)"></i><i style="height:' + Math.max(2, b.ga / mx * 62).toFixed(1) + 'px;background:' + (b.ga <= b.xa ? '#3fbf7f' : '#e5604f') + '"></i></span><small>' + b.a + '–' + (b.a + b.n - 1) + '</small></div>'; }).join('');
    return card('🧤 허용 xG vs 실점 <b class="' + (tot >= 0 ? 'up' : 'dn') + '" style="margin-left:auto" title="' + (tot >= 1.5 ? '골키퍼 · 수비가 막아 준 골' : tot <= -1.5 ? '막을 만한 걸 내줬어요' : '기대만큼') + '">' + sg(tot) + '</b>', '', '<p class="opx-note" style="margin:0 0 6px">5경기씩 · 이번 시즌 ' + G.length + '경기 · 팀 전체 · ' + (tot >= 1.5 ? '막아 준 골이 많아요' : tot <= -1.5 ? '막을 만한 걸 내줬어요' : '기대만큼 막았어요') + '</p><div class="opx-gk">' + bars + '</div><div class="opx-leg"><span><i style="background:rgba(148,163,184,.5);border-radius:2px"></i>허용 xG</span><span><i style="background:#3fbf7f;border-radius:2px"></i>실점 (xG보다 적음)</span><span><i style="background:#e5604f;border-radius:2px"></i>실점 (xG보다 많음)</span></div>', 'opx-gkc');
  }

  // ═════ 📌 기록 한 줄 (옵타 팩트식) ═════
  function res(g) { return g.us > g.th ? 'W' : g.us < g.th ? 'L' : 'D'; }
  function runOf(G, ok) { var n = 0; for (var i = G.length - 1; i >= 0 && ok(G[i]); i--) n++; return n; }
  function longest(G, ok) { var b = 0, n = 0; G.forEach(function (g) { n = ok(g) ? n + 1 : 0; b = Math.max(b, n); }); return b; }
  function cnt(G, c) { return G.filter(function (g) { return res(g) === c; }).length; }
  function evOf(g) { return (g.r.ev || []).filter(function (e) { return e && e.k === 'goal'; }); }
  function preFacts(d) {
    var G = games(d, true), F = []; if (G.length < 3) return F;
    var nx = (d.next || [])[0], add = function (k, n, t, sm, r, c) { F.push({ k: k, n: n, t: t, sm: sm, r: r, c: c }); };
    var unb = function (g) { return g.us >= g.th; }, win = function (g) { return g.us > g.th; }, lose = function (g) { return g.us < g.th; };
    var w = runOf(G, win), u = runOf(G, unb), l = runOf(G, lose);
    if (w >= 3) add('run', w + '연승', '최근 ' + w + '경기 연속 승리' + (w >= longest(G, win) ? ' · 이번 시즌 최장' : ''), '팀 · 결과', w >= longest(G, win) ? 5 : 4, 'us');
    else if (u >= 4) { var Gu = G.slice(-u); add('run', String(u), '최근 ' + u + '경기 무패 (' + cnt(Gu, 'W') + '승 ' + cnt(Gu, 'D') + '무)' + (u >= longest(G, unb) ? ' · 이번 시즌 최장' : ''), '팀 · 결과', u >= longest(G, unb) ? 5 : 3, 'us'); }
    else if (l >= 3) add('run', l + '연패', '최근 ' + l + '경기 연속 패배 · 흐름을 끊을 경기', '팀 · 결과', 3, 'them');
    if (nx && nx.home != null) { var V = G.filter(function (g) { return g.home === !!nx.home; }), vu = runOf(V, unb), vl = runOf(V, function (g) { return g.us <= g.th; }), where = nx.home ? '홈' : '원정';
      if (vu >= 4 && vu !== u) { var Vu = V.slice(-vu); add('venue', String(vu), cnt(Vu, 'D') ? '최근 ' + where + ' ' + vu + '경기 무패 (' + cnt(Vu, 'W') + '승 ' + cnt(Vu, 'D') + '무)' : where + ' ' + vu + '연승', '팀 · ' + where, vu >= longest(V, unb) ? 4 : 3, 'us'); }
      else if (vl >= 3) add('venue', String(vl), '최근 ' + where + ' ' + vl + '경기 승리 없음', '팀 · ' + where, 3, 'them'); }
    var sc = runOf(G, function (g) { return g.us > 0; }), cs = runOf(G, function (g) { return g.th === 0; });
    if (cs >= 3) add('cs', String(cs), cs + '경기 연속 무실점', '팀 · 수비', cs >= 4 ? 5 : 4, 'us'); else if (sc >= 6) add('sc', String(sc), sc + '경기 연속 득점', '팀 · 공격', sc >= longest(G, function (g) { return g.us > 0; }) ? 4 : 3, 'us');
    // a player on a run: goals + assists in the last 6 (from the goal list we keep)
    var last6 = G.slice(-6), ga = {}; last6.forEach(function (g) { evOf(g).forEach(function (e) { if (e.home !== g.mh) return; if (e.who) { var a = cleanName(e.who); (ga[a] = ga[a] || [0, 0])[0]++; } if (e.ast) { var b = cleanName(e.ast); (ga[b] = ga[b] || [0, 0])[1]++; } }); });
    var best = Object.keys(ga).map(function (k) { return { n: k, g: ga[k][0], a: ga[k][1] }; }).sort(function (a, b) { return (b.g + b.a) - (a.g + a.a) || b.g - a.g; })[0];
    if (best && best.g + best.a >= 4) add('player', String(best.g + best.a), H.lastName(best.n) + ' 최근 ' + last6.length + '경기에서 ' + (best.g + best.a) + '골 관여 (' + best.g + '골 ' + best.a + '도움)', '선수 · 경기 기록', best.g + best.a >= 6 ? 5 : 4, 'us');
    // when goals come: late conceded / late scored share
    var lt = [0, 0], al = [0, 0]; G.forEach(function (g) { evOf(g).forEach(function (e) { if (e.t == null) return; var ours = e.home === g.mh ? 0 : 1; al[ours]++; if (e.t >= 75) lt[ours]++; }); });
    if (al[1] >= 6 && lt[1] / al[1] >= 0.4) add('late', Math.round(lt[1] / al[1] * 100) + '%', '실점의 ' + Math.round(lt[1] / al[1] * 100) + '% (' + lt[1] + '/' + al[1] + ')가 75분 이후', '팀 · 득점 시간', 4, 'them');
    else if (al[0] >= 6 && lt[0] / al[0] >= 0.35) add('late', Math.round(lt[0] / al[0] * 100) + '%', '득점의 ' + Math.round(lt[0] / al[0] * 100) + '% (' + lt[0] + '/' + al[0] + ')가 75분 이후 · 끝까지 가요', '팀 · 득점 시간', 3, 'us');
    // the next opponent: past meetings the game lists, plus their xG against us from our records
    if (nx && nx.opp) {
      var M = (nx.meetings || []).filter(function (m) { return m && m.res; }), Rv = G.filter(function (g) { return g.opp === nx.opp && g.T && g.T.xg != null; });
      if (M.length >= 2) { var c3 = function (c) { return M.filter(function (m) { return m.res === c; }).length; }; add('opp', M.length + '경기', esc(nx.opp) + '와 최근 ' + M.length + '번 · ' + c3('W') + '승 ' + c3('D') + '무 ' + c3('L') + '패', '상대 · 맞대결', c3('L') === 0 && M.length >= 3 ? 4 : c3('W') === 0 && M.length >= 3 ? 4 : 2, c3('W') >= c3('L') ? 'us' : 'them'); }
      else if (Rv.length) add('opp', num(avg(Rv.map(function (g) { return g.T; }), 'xg'), 2), esc(nx.opp) + '는 우리와의 ' + Rv.length + '경기에서 경기당 xG ' + num(avg(Rv.map(function (g) { return g.T; }), 'xg'), 2), '상대 · 야고비 기록', 2, 'them');
    }
    var seen = {}; return F.sort(function (a, b) { return b.r - a.r; }).filter(function (f) { if (seen[f.k]) return false; seen[f.k] = 1; return true; });
  }
  function rar(r) { var h = '<span class="opx-rar" title="희귀도">'; for (var i = 1; i <= 5; i++) h += '<i class="' + (i <= r ? 'on' : '') + '"></i>'; return h + '</span>'; }
  function facts(d) {
    css(); var F = preFacts(d).slice(0, 3); if (!F.length) return '';
    return '<div class="opx opx-facts"><div class="opx-lb">📌 기록 한 줄 <i>희귀한 순 · 야고비 경기 기록에서</i></div>' + F.map(function (f) { return '<div class="opx-f"><b class="' + (f.c === 'us' ? 'us' : '') + '" style="' + (f.c === 'them' ? 'color:' + THEM : '') + '">' + esc(f.n) + '</b><p>' + f.t + '<small>' + esc(f.sm) + '</small></p>' + rar(f.r) + '</div>'; }).join('') + '</div>';
  }
  // One line for the full-time card: the rarest thing this match did.
  function factLine(d, m, mineHome, ev) {
    css();
    try {
      var id = [m.date || '', m.home || '', m.away || ''].join('|'), G = games(d, true).filter(function (g) { return g.r.id !== id; });
      var me = { r: { id: id, date: m.date, ev: ev || [] }, mh: mineHome, home: mineHome, us: +(mineHome ? m.hs : m['as']) || 0, th: +(mineHome ? m['as'] : m.hs) || 0,
        U: side(mineHome ? m.hStats : m.aStats, mineHome ? m.aStats : m.hStats, mineHome ? m.hMen : m.aMen) }, A = G.concat([me]), F = [];
      var add = function (t, r) { F.push({ t: t, r: r }); };
      var win = function (g) { return g.us > g.th; }, unb = function (g) { return g.us >= g.th; }, w = runOf(A, win), u = runOf(A, unb);
      if (w >= 3) add('<b>' + w + '연승</b>' + (w > longest(G, win) ? ' · 이번 시즌 최장' : ''), w > longest(G, win) ? 5 : 4);
      else if (u >= 5) add('<b>' + u + '경기 무패</b>' + (u > longest(G, unb) ? ' · 이번 시즌 최장' : ''), u > longest(G, unb) ? 4 : 3);
      // came from behind
      var gs = (ev || []).filter(function (e) { return e.k === 'goal'; }).sort(function (a, b) { return (a.t || 0) - (b.t || 0); }), hu = 0, ht = 0, behind = false;
      gs.forEach(function (e) { if (e.home === mineHome) hu++; else ht++; if (ht > hu) behind = true; });
      if (behind && me.us > me.th) { var cb = G.filter(function (g) { if (!win(g)) return false; var a = 0, b = 0, bh = false; evOf(g).sort(function (x, y) { return (x.t || 0) - (y.t || 0); }).forEach(function (e) { if (e.home === g.mh) a++; else b++; if (b > a) bh = true; }); return bh; }).length;
        add(cb ? '이번 시즌 <b>' + (cb + 1) + '번째 역전승</b>' : '이번 시즌 <b>첫 역전승</b>', cb ? 3 : 5); }
      // our best ever field tilt / xG of the season
      if (me.U && me.U.tilt != null) { var tl = G.map(function (g) { return g.U && g.U.tilt; }).filter(function (x) { return x != null; }); if (tl.length >= 5 && me.U.tilt > Math.max.apply(null, tl)) add('필드 틸트 <b>' + Math.round(me.U.tilt) + '%</b> · 이번 시즌 최고', 4); }
      if (me.U && me.U.xg != null) { var xl = G.map(function (g) { return g.U && g.U.xg; }).filter(function (x) { return x != null; }); if (xl.length >= 5 && me.U.xg > Math.max.apply(null, xl)) add('xG <b>' + num(me.U.xg, 2) + '</b> · 이번 시즌 한 경기 최고', 4); }
      // a brace or more
      var by = {}; gs.forEach(function (e) { if (e.home === mineHome && e.who) { var k = cleanName(e.who); by[k] = (by[k] || 0) + 1; } });
      Object.keys(by).forEach(function (k) { if (by[k] < 2) return; var before = G.some(function (g) { var c = 0; evOf(g).forEach(function (e) { if (e.home === g.mh && e.who && cleanName(e.who) === k) c++; }); return c >= 2; }); add(esc(H.lastName(k)) + ' ' + (by[k] >= 3 ? '<b>해트트릭</b>' : before ? '<b>멀티골</b>' : '<b>시즌 첫 멀티골</b>'), by[k] >= 3 ? 5 : before ? 2 : 3); });
      // how dramatic, from the MLB report when it is loaded
      try { var ml = Y.mods && Y.mods.mlb; if (ml && ml.seasonExc) { var E = ml.seasonExc(d) || [], k2 = -1; E.forEach(function (x, i) { if (x.id === id) k2 = i; }); if (k2 >= 0 && k2 < 3 && E.length >= 8) add('이번 시즌 <b>' + (k2 + 1) + '번째로 극적인</b> 경기', 3); } } catch (e) { }
      if (!F.length) return '';
      F.sort(function (a, b) { return b.r - a.r; });
      return '<p class="opx opx-fl"><small>📌 기록</small><span>' + F[0].t + '</span></p>';
    } catch (e) { return ''; }
  }

  // ═════ events ═════
  function swap(sel, html) { var c = document.querySelector(sel); if (!c) return; var t = document.createElement('div'); t.innerHTML = html; c.replaceWith(t.firstChild); }
  document.addEventListener('click', function (e) {
    var b, d = H.state.data; if (!d || !e.target.closest) return;
    if ((b = e.target.closest('[data-opxm]'))) { XM = b.getAttribute('data-opxm'); try { localStorage.setItem('yagobi.opx.xg', XM); } catch (er) { } swap('.opx-slot', xgSlot(d)); }
    else if ((b = e.target.closest('[data-opxl]'))) { XL = b.getAttribute('data-opxl') === '1'; swap('.opx-xp', xpts(d)); }
  });
  Y.mods.opta = { seg: seg, xgSlot: xgSlot, xpts: xpts, style: style, styleMini: styleMini, matchStyle: matchStyle, gk: gk, facts: facts, factLine: factLine, _t: { wdl: wdl, side: side, games: games, preFacts: preFacts } };
})();
