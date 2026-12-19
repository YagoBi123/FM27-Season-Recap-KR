/* Yagobi next major — 기존 화면 업그레이드 묶음 (jacob 12-04 "1,3,4,5,7,8,9 다듬고 만들어줘"). Loaded lazily by modPiece.
   · outlook  🔮 시즌 전망: 확률 변화 + 예측 순위 변화를 한 그래프로, ◆ 판을 바꾼 경기 (목표 확률 10%p 이상), 다음 경기에 걸린 것
   · injuries 👥 스쿼드 부상자 명단: 이번 시즌 부상 일지 (접기) + 다시 다침 · 과부하 배지
   · forms    🧠 전술 연구실 📊 성적표: 포메이션별 성적 (경기를 저장할 때 그날 포메이션을 같이 적어 둬요)
   · papers   📰 신문 "지난 호": 경기 전날 1면을 모아 보기
   · opp      🤜🤛 상대 전적 · 다음 상대 분석에서 여는 상대 페이지
   · wagemap  💼 영입 데스크 › 주급 · 방출 후보 맨 위: 주급 × 활약 지도
   · situ     ⚔️ 징크스 리포트: 상황별 성적표 (선제골 · 하프타임 · 휴식일 · 막판)
   Reads only what 야고비 already keeps (odds history, match log, match archive, its own injury log). Nothing here writes
   except the per-gameDate cache of the next-match stake (memory only). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !window.YG_IN) return;
  var H = window.YG_IN(), esc = H.esc, num = H.num, ymd = H.ymd;
  // ins-money-v1: wages in the game's own money (원 on a Korean save), the way the lists beside the chart show them
  var mny = function (v) { try { var C = window.YG_CT && window.YG_CT(); if (C && C.moneyRaw) return C.moneyRaw(H.state && H.state.data, v); } catch (e) { } return '£' + Math.round(v / 1000) + 'K'; };
  var RES = { W: '승', D: '무', L: '패' };

  var CSS = '.in-c{font-variant-numeric:tabular-nums}.in-c small.in-s{color:var(--faint);font-size:11.5px}'
    + '.in-chips{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 8px}.in-chips button{font:inherit;font-size:12px;font-weight:650;padding:4px 9px;border-radius:7px;border:1px solid var(--line);background:var(--soft);color:var(--muted);cursor:pointer}.in-chips button.on{border-color:var(--acc);color:var(--ink);background:color-mix(in srgb,var(--acc) 14%,transparent)}'
    + '.in-svg{width:100%;height:auto;display:block}.in-svg text{fill:var(--faint);font-size:11px}.in-svg .gl{stroke:var(--line);stroke-width:1}.in-svg .dm{stroke:var(--panel);stroke-width:1.5}'
    + '.in-svg text.dl{fill:var(--ink);font-weight:700;font-size:11px}'
    + '.in-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--muted);margin:6px 0 2px}.in-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}.in-leg b{color:var(--ink)}.in-leg em{font-style:normal;font-weight:700;margin-left:3px}.in-leg .up{color:var(--uic5_14_1, #3fbf7f)}.in-leg .dn{color:var(--uic1_13_2, #e5604f)}'
    + '.in-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-top:10px}'
    + '.in-box{border:1px solid var(--line);border-radius:10px;padding:9px 11px;background:var(--soft);min-width:0}.in-box h4{margin:0 0 7px;font-size:13px;font-weight:700;display:flex;gap:6px;align-items:baseline}.in-box h4 small{font-weight:500;color:var(--faint);font-size:11.5px}'
    + '.in-row{display:flex;align-items:center;gap:8px;padding:5px 0;border-top:1px solid var(--line);font-size:13px;min-width:0}.in-row:first-of-type{border-top:0}.in-row>b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.in-row small{color:var(--faint);font-size:11.5px;white-space:nowrap}'
    + '.in-row .v{font-weight:800;white-space:nowrap}.in-row .v.up{color:var(--uic5_14_1, #3fbf7f)}.in-row .v.dn{color:var(--uic1_13_2, #e5604f)}.in-dia{color:var(--uic2_15_1, #f0a040);font-weight:900}'
    + '.in-stk{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center;font-size:13px}.in-stk .bar{height:8px;border-radius:4px;background:var(--line);overflow:hidden}.in-stk .bar i{display:block;height:100%;border-radius:4px}'
    + '.in-note{font-size:12px;color:var(--faint);margin:6px 0 0;line-height:1.5}'
    + '.in-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px;margin:0 0 10px}.in-k{background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:6px 9px;min-width:0}.in-k span{display:block;font-size:11px;color:var(--faint)}.in-k b{font-size:18px;font-weight:800;white-space:nowrap}.in-k em{font-style:normal;font-size:11.5px;color:var(--muted);margin-left:4px}'
    + '.in-inj{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}.in-inj:first-child{border-top:0}.in-inj b{font-size:13.5px}.in-inj .w{font-size:12px;color:var(--muted)}'
    + '.in-inj .bar{grid-column:1/-1;height:6px;border-radius:3px;background:var(--line);overflow:hidden}.in-inj .bar i{display:block;height:100%;background:var(--uic1_13_2, #e5604f);border-radius:3px}'
    + '.in-bd{display:inline-block;font-size:11px;font-weight:750;padding:1px 6px;border-radius:5px;margin-left:5px;vertical-align:1px;background:rgba(var(--uic1_13_2r, 229, 96, 79), .16);color:var(--uic1_15_1, #f08a7c)}.in-bd.y{background:rgba(var(--uic2_15_1r, 240, 160, 64), .16);color:var(--uic2_16_1, #f0b060)}.in-bd.g{background:rgba(var(--uic5_14_1r, 63, 191, 127), .15);color:var(--uic5_16_1, #5fd398)}.in-bd.b{background:rgba(var(--uic9_13_2r, 79, 141, 255), .15);color:var(--uic9_15_1, #7ea8ff)}'
    + 'details.in-fold{margin-top:10px;border-top:1px solid var(--line);padding-top:8px}details.in-fold>summary{cursor:pointer;font-size:13px;font-weight:700;list-style:none}details.in-fold>summary::before{content:"▸ ";color:var(--faint)}details.in-fold[open]>summary::before{content:"▾ "}'
    + '.in-tab{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px}.in-tab th{font-size:11px;color:var(--faint);font-weight:600;padding:4px;border-bottom:1px solid var(--line);text-align:center}.in-tab td{padding:5px 4px;border-bottom:1px solid var(--line);text-align:center;white-space:nowrap}.in-tab td:first-child,.in-tab th:first-child{text-align:left}'
    + '.in-tab tr.in-gh td{text-align:left;font-size:11.5px;font-weight:700;color:var(--acc);padding:8px 4px 3px;border-bottom:0}.in-tab .ppg{display:flex;align-items:center;gap:6px}.in-tab .ppg i{display:block;height:7px;border-radius:4px;background:var(--acc)}'
    + '.in-pp{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:9px}.in-p{background:var(--uin37, #efe9dc);color:var(--uin9, #1c1a16);border-radius:6px;padding:7px 8px 8px;position:relative;box-shadow:0 2px 0 rgba(0,0,0,.35);min-width:0}'
    + '.in-p .m{font-size:10px;font-weight:900;border-bottom:2px solid var(--uin9, #1c1a16);padding-bottom:2px;display:flex;justify-content:space-between;gap:4px}.in-p .m i{font-style:normal;color:var(--uic1_8_1, #7a1d12);white-space:nowrap}.in-p h5{margin:5px 0 3px;font-size:13px;font-weight:900;line-height:1.25;color:var(--uin9, #1c1a16)}'
    + '.in-p p{margin:0;font-size:11px;color:var(--uin16, #4a443a);line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.in-p .r{position:absolute;right:6px;bottom:6px}.in-p .rb{width:18px;height:18px;font-size:10px}.in-p .d{font-size:10.5px;color:var(--uin18, #5c564b);margin-top:4px;padding-right:22px}'
    + '[data-inpapers] .in-chips button{background:var(--uin36, #e6dfd0);color:var(--uin13, #3a342a);border-color:var(--uin33, #cfc6b4)}[data-inpapers] .in-chips button.on{background:var(--uin9, #1c1a16);color:#fff;border-color:var(--uin9, #1c1a16)}'
    + '.in-p.derby{background:var(--uin37, #f2dede)}.in-p.crisis,.in-p.survival{background:var(--uin37, #e6e3e3)}.in-p.title,.in-p.cupfinal,.in-p.semi{background:var(--uin37, #f4e7c2)}.in-p.party{background:var(--uin38, #e5f1e4)}.in-p.euro{background:var(--uin37, #dfe6f2)}'
    + '.in-ov .tw-box{width:min(900px,100%)}.in-oh{display:flex;align-items:center;gap:12px;margin:0 30px 12px 0}.in-oh h3{margin:0;font-size:20px}.in-oh .logo{width:40px;height:40px}'
    + '.in-res{display:flex;flex-wrap:wrap;gap:3px}.in-gm{display:grid;grid-template-columns:22px 82px minmax(0,1fr) auto;gap:8px;align-items:center;padding:5px 0;border-top:1px solid var(--line);font-size:13px}.in-gm:first-child{border-top:0}.in-gm small{color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.in-link{font:inherit;font-size:12px;font-weight:650;background:none;border:0;color:var(--acc);cursor:pointer;padding:0}.in-opp{cursor:pointer}.in-opp:hover b{text-decoration:underline}'
    + 'html[data-theme="light"] .in-bd{color:var(--uic1_9_2, #a3241a)}html[data-theme="light"] .in-bd.y{color:var(--uic2_9_1, #7a4300)}html[data-theme="light"] .in-bd.g{color:var(--uic5_9_1, #14603a)}html[data-theme="light"] .in-bd.b{color:var(--uic9_9_2, #1d4fb8)}'
    + 'html[data-theme="light"] .in-row .v.up,html[data-theme="light"] .in-leg .up{color:var(--uic5_9_1, #14603a)}html[data-theme="light"] .in-row .v.dn,html[data-theme="light"] .in-leg .dn{color:var(--uic1_9_2, #a3241a)}html[data-theme="light"] .in-dia{color:var(--uic2_10_1, #8a4b00)}'
    + '.in-map{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(220px,1fr);gap:12px}@container (max-width:720px){.in-map{grid-template-columns:minmax(0,1fr)}}.in-wrap{container-type:inline-size}';
  function css() { if (document.getElementById('in-css')) return; var s = document.createElement('style'); s.id = 'in-css'; s.textContent = CSS; document.head.appendChild(s); }
  function pct(p) { return H.pctText(p); }
  function rb(r) { return '<i class="rb ' + r + '">' + (RES[r] || '') + '</i>'; }
  function dayDiff(a, b) { var x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  function log(d) { var L = []; try { L = H.loadJson(H.matchLogKey(d), []) || []; } catch (e) { L = []; } return L; }
  function mineLog(d) { return log(d).filter(function (m) { return !m.club || m.club === (d.club || ''); }); }
  function arc(d) { var L = []; try { L = (H.mcStore(d).list || []).filter(function (r) { return r && r.date && r.hs != null && !H.isFriendlyComp(r.comp); }); } catch (e) { L = []; } return L; }
  function mh(d, r) { return r.mineHome != null ? !!r.mineHome : r.home === d.club; }
  function oppOf(d, r) { return mh(d, r) ? r.away : r.home; }
  function score(d, r) { var h = mh(d, r); return [+(h ? r.hs : r['as']) || 0, +(h ? r['as'] : r.hs) || 0]; }

  // ═════ 1 시즌 전망 ═════
  var O = { zone: null, stake: {} };
  function pickZone(h, keys) {
    if (O.zone && keys.indexOf(O.zone) >= 0) return O.zone;
    var last = h[h.length - 1], best = keys[0], bv = -1;
    keys.forEach(function (z) { var p = (last.z && last.z[z]) || 0, v = Math.min(p, 1 - p) + (z === 'down' ? 0.02 : 0); if (v > bv) { bv = v; best = z; } });
    return best;
  }
  function swings(d, h, z) {
    var L = mineLog(d), out = [];
    for (var i = 1; i < h.length; i++) {
      var a = (h[i - 1].z && h[i - 1].z[z]) || 0, b = (h[i].z && h[i].z[z]) || 0, dv = b - a;
      if (Math.abs(dv) < 0.1) continue;
      var games = L.filter(function (m) { return m.date > String(h[i - 1].date || '') && m.date <= String(h[i].date || ''); });
      var g = games.filter(function (m) { return /리그|league|premier|championship|division/i.test(m.comp || '') || !m.comp; }).pop() || games.pop() || null;
      out.push({ i: i, p: h[i].p, dv: dv, g: g, pt: h[i] });
    }
    return out;
  }
  function outlook(d) {
    css();
    var h = H.oddsHistory(d);
    var head = '<div class="card in-c in-wrap" data-inout="1"><h3>📈 시즌 전망 변화<small>경기마다 남은 시즌을 다시 시뮬레이션 · ◆ 목표 확률이 10%p 넘게 움직인 경기</small></h3>';
    if (h.length < 2) {
      const ended=d.seasonComplete||d.phase==='review'||(d.status?.remaining===0&&d.status.played>0);
      return head+'<p class="empty">'+(ended?'저장된 전망이 두 번 미만이라 변화를 비교할 수 없어요.':'야고비가 리그 두 경기를 기록하면 그래프가 나와요.')+'</p>'+(ended?'':stakeBox(d))+'</div>';
    }
    var zs = {}; h.forEach(function (x) { Object.keys(x.z || {}).forEach(function (k) { if (x.z[k] > 0.001) zs[k] = 1; }); });
    var keys = ['champion', 'up', 'europe', 'europe2', 'europe3', 'playoff', 'down'].filter(function (k) { return zs[k]; });
    if (!keys.length) return head + '<p class="empty">확률 기록이 아직 없어요.</p></div>';
    var z = pickZone(h, keys), col = H.zoneColors;
    var W = 600, Ht = 300, L0 = 38, R0 = 14, T0 = 14, PB = 190, RT = 214, RB = 272, p0 = h[0].p, p1 = h[h.length - 1].p, span = Math.max(1, p1 - p0);
    var x = function (p) { return L0 + (p - p0) / span * (W - L0 - R0); }, y = function (v) { return T0 + (1 - v) * (PB - T0); };
    var n = (d.status && d.status.size) || (d.table || []).length || 20, yr = function (v) { return RT + (v - 1) / Math.max(1, n - 1) * (RB - RT); };
    var s = [0, 0.25, 0.5, 0.75, 1].map(function (v) { return '<line class="gl" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (L0 - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v * 100) + '%</text>'; }).join('');
    var sw = swings(d, h, z);
    sw.forEach(function (w) { s += '<line x1="' + x(w.p) + '" x2="' + x(w.p) + '" y1="' + T0 + '" y2="' + RB + '" stroke="#f0a040" stroke-opacity=".35" stroke-dasharray="3 3"/>'; });
    keys.forEach(function (k) {
      var on = k === z, path = h.map(function (pt, i) { return (i ? 'L' : 'M') + x(pt.p).toFixed(1) + ' ' + y((pt.z && pt.z[k]) || 0).toFixed(1); }).join(' ');
      s += '<path d="' + path + '" fill="none" stroke="' + col[k] + '" stroke-width="' + (on ? 3 : 1.4) + '" stroke-opacity="' + (on ? 1 : 0.45) + '" stroke-linejoin="round"/>';
    });
    sw.forEach(function (w) { var cx = x(w.p), cy = y((w.pt.z && w.pt.z[z]) || 0); s += '<path class="dm" d="M' + cx + ' ' + (cy - 7) + 'L' + (cx + 7) + ' ' + cy + 'L' + cx + ' ' + (cy + 7) + 'L' + (cx - 7) + ' ' + cy + 'Z" fill="#f0a040"><title>' + esc((w.g ? w.g.opp + ' ' + w.g.gf + '-' + w.g.ga + ' · ' : '') + (w.dv > 0 ? '+' : '') + Math.round(w.dv * 100) + '%p') + '</title></path>'; });
    var lst = h[h.length - 1]; s += '<circle cx="' + x(lst.p) + '" cy="' + y((lst.z && lst.z[z]) || 0) + '" r="4.5" fill="' + col[z] + '"/>';
    // the rank strip under it: 실제 순위 vs 예측 최종 순위 (예전 "예측 순위 변화" 카드)
    var hr = h.filter(function (pt) { return pt.likely && pt.pos; });
    s += [1, n].map(function (v) { return '<text x="' + (L0 - 6) + '" y="' + (yr(v) + 4) + '" text-anchor="end">' + v + '위</text>'; }).join('') + '<line class="gl" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + yr(1) + '" y2="' + yr(1) + '"/><line class="gl" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + yr(n) + '" y2="' + yr(n) + '"/>';
    if (hr.length > 1) ['pos', 'likely'].forEach(function (k) { s += '<path d="' + hr.map(function (pt, i) { return (i ? 'L' : 'M') + x(pt.p).toFixed(1) + ' ' + yr(pt[k]).toFixed(1); }).join(' ') + '" fill="none" stroke="' + (k === 'pos' ? '#8b95a5' : '#4f8dff') + '" stroke-width="2"' + (k === 'pos' ? ' stroke-dasharray="4 3"' : '') + '/>'; });
    var ticks = [], lp = p1; h.forEach(function (pt) { var px = x(pt.p); if (pt.p === lp) { while (ticks.length && px - x(ticks[ticks.length - 1]) < 56) ticks.pop(); ticks.push(pt.p); } else if (!ticks.length || px - x(ticks[ticks.length - 1]) >= 56 && x(lp) - px >= 56) ticks.push(pt.p); });
    s += ticks.map(function (p) { return '<text x="' + x(p) + '" y="' + (Ht - 8) + '" text-anchor="middle">' + p + '경기</text>'; }).join('');
    var first = h[0];
    var leg = keys.map(function (k) { var a = (first.z && first.z[k]) || 0, b = (lst.z && lst.z[k]) || 0, dv = Math.round((b - a) * 100); return '<span><i style="background:' + col[k] + '"></i>' + esc(H.zoneLabel(k)) + ' <b>' + pct(b) + '</b>' + (dv ? '<em class="' + ((dv > 0) !== (k === 'down') ? 'up' : 'dn') + '">' + (dv > 0 ? '▲' : '▼') + Math.abs(dv) + '%p</em>' : '') + '</span>'; }).join('')
      + '<span><i style="background:var(--uic9_13_2, #4f8dff)"></i>예측 최종 순위 <b>' + (lst.likely || '–') + '위</b></span><span><i style="background:var(--uin27, #8b95a5)"></i>실제 순위 <b>' + (lst.pos || '–') + '위</b></span>';
    var chips = keys.length > 1 ? '<div class="in-chips">' + keys.map(function (k) { return '<button type="button" data-inzone="' + k + '" class="' + (k === z ? 'on' : '') + '">' + esc(H.zoneLabel(k)) + '</button>'; }).join('') + '</div>' : '';
    var top = sw.slice().sort(function (a, b) { return Math.abs(b.dv) - Math.abs(a.dv); }).slice(0, 3);
    var tb = '<div class="in-box"><h4>◆ 판을 바꾼 경기 <small>' + esc(H.zoneLabel(z)) + ' 확률 기준 TOP 3</small></h4>' + (top.length ? top.map(function (w) {
      var g = w.g, up = (w.dv > 0) !== (z === 'down');
      return '<div class="in-row">' + (g ? rb(g.res) : '<span class="in-dia">◆</span>') + '<b>' + (g ? esc(g.opp) + ' ' + g.gf + '-' + g.ga : w.p + '경기째') + '</b><small>' + esc(ymd(w.pt.date)) + '</small><span class="v ' + (up ? 'up' : 'dn') + '">' + (w.dv > 0 ? '+' : '') + Math.round(w.dv * 100) + '%p</span></div>';
    }).join('') : '<p class="in-note">아직 ' + esc(H.zoneLabel(z)) + ' 확률이 한 경기에 10%p 넘게 움직인 적이 없어요.</p>') + '</div>';
    var a0 = first.likely, b0 = lst.likely, mv = (a0 || 0) - (b0 || 0);
    return head + chips + '<svg class="in-svg" viewBox="0 0 ' + W + ' ' + Ht + '" role="img" aria-label="시즌 전망 변화">' + s + '</svg><div class="in-leg">' + leg + '</div>'
      + '<p class="in-note">' + (a0 && b0 ? (mv > 0 ? '시즌 초반 예측 ' + a0 + '위 → 지금 ' + b0 + '위. 기대치를 ' + mv + '계단 끌어올렸어요.' : mv < 0 ? '시즌 초반 예측 ' + a0 + '위 → 지금 ' + b0 + '위. 기대치가 ' + (-mv) + '계단 내려갔어요.' : '예측 최종 순위가 ' + b0 + '위에서 흔들림 없이 유지되고 있어요.') : '') + '</p>'
      + '<div class="in-two">' + tb + stakeBox(d) + '</div></div>';
  }
  // 다음 경기에 걸린 것: the same simulation with that game already won, drawn or lost. Worked out after the screen is drawn,
  // once per table + fixture, with fewer runs (3 × 3000), so opening the screen never waits for it.
  function stakeKey(d, g) { return (d.table || []).map(function (r) { return r.team + ':' + r.played + ':' + r.points; }).join('|') + '#' + g.date + g.opp; }
  function stakeBox(d) {
    if (document.body.classList.contains('v6')) return '';   // dup-v1 (P2): 6 shows 걸린 것 in 매치센터 다음 경기 only
    var g = (d.next || []).filter(function (x) { return x && x.league !== false; })[0];
    if (!g || !(d.table || []).length) return '';
    var k = stakeKey(d, g), c = O.stake[k];
    if (!c) setTimeout(function () { runStake(d, g, k); }, 80);
    return '<div class="in-box" data-instake="' + esc(k) + '"><h4>🎯 다음 경기에 걸린 것 <small>' + esc(g.opp) + ' · ' + (g.home ? '홈' : '원정') + ' · ' + esc(ymd(g.date)) + '</small></h4>' + (c ? stakeHtml(c) : '<p class="in-note">계산 중…</p>') + '</div>';
  }
  function runStake(d, g, k) {
    if (O.stake[k]) return fillStake(k);
    var res = {}, me = null;
    try {
      ['W', 'D', 'L'].forEach(function (r) { res[r] = H.whatIf(d, g.opp, g.home, r); });   // cons-whatif-v1: one calculator
      me = (H.getSim(d) || []).filter(function (x) { return x.mine; })[0] || null;
    } catch (e) { res = {}; }
    O.stake[k] = { res: res, me: me };
    fillStake(k);
  }
  function fillStake(k) {
    var el = document.querySelector('[data-instake="' + (window.CSS && CSS.escape ? CSS.escape(k) : k) + '"]'); if (!el) return;
    var p = el.querySelector('.in-note, .in-stk'); if (!p) return;
    var t = document.createElement('div'); t.innerHTML = stakeHtml(O.stake[k]); p.replaceWith.apply(p, Array.prototype.slice.call(t.childNodes));
  }
  function stakeHtml(c) {
    var R = c.res || {}, me = c.me; if (!R.W || !R.L || !me) return '<p class="in-note">남은 경기가 없거나 순위표가 아직 부족해요.</p>';
    var z = O.zone, zs = Object.keys(me.zones || {}); if (!z || zs.indexOf(z) < 0) z = zs.sort(function (a, b) { var pa = me.zones[a], pb = me.zones[b]; return Math.min(pb, 1 - pb) - Math.min(pa, 1 - pa); })[0];
    if (!z) return '<p class="in-note">걸린 목표가 없어요.</p>';
    var now = me.zones[z] || 0, row = function (r, lab, colr) { var v = (R[r] && R[r].zones && R[r].zones[z]) || 0, dv = Math.round((v - now) * 100); return '<span>' + lab + '</span><div class="bar"><i style="width:' + Math.round(v * 100) + '%;background:' + colr + '"></i></div><b>' + pct(v) + ' <small class="in-s">' + (dv > 0 ? '+' : '') + dv + '%p</small></b>'; };
    var spread = Math.round((((R.W.zones || {})[z] || 0) - ((R.L.zones || {})[z] || 0)) * 100);
    var so = H.sameOut ? H.sameOut(H.state ? H.state.data : null, ['W', 'D', 'L'].map(function (r) { return pct((R[r] && R[r].zones && R[r].zones[z]) || 0); })) : null;   // same-out-v1
    if (so) return '<div class="in-stk one">결과와 상관없이 ' + esc(H.zoneLabel(z)) + ' ' + esc(so.v) + (so.z === z && so.sure ? ' · ' + esc(so.sure) : '') + '</div><p class="in-note">이 한 경기로는 ' + esc(H.zoneLabel(z)) + ' 확률이 바뀌지 않아요 · 예상 최종 ' + (R.W.likely || '–') + '위</p>';
    return '<div class="in-stk">' + row('W', '이기면', '#3fbf7f') + row('D', '비기면', '#8b95a5') + row('L', '지면', '#e5604f') + '</div><p class="in-note">' + esc(H.zoneLabel(z)) + ' 확률 지금 ' + pct(now) + ' · 이 한 경기에 <b>' + Math.abs(spread) + '%p</b>가 걸려 있어요 · 예상 최종 ' + (R.W.likely || '–') + '위(승) / ' + (R.L.likely || '–') + '위(패)</p>';
  }

  // ═════ 3 부상 일지 ═════
  function injStore(d) { var s = H.loadJson(H.careerKey(d, 'injlog'), null) || {}; s.open = s.open || {}; s.list = s.list || []; return s; }
  // Only the current squad card owns these deferred rows. Keep the exact fixtures counted in its summary.
  var injPanels = Object.create(null), injPanelSeq = 0;
  function injuryFold(label, render, open) {
    var key = ++injPanelSeq;
    injPanels[key] = render;
    return '<details class="in-fold" data-inj-panel="' + key + '"' + (open ? ' open' : '') + '><summary>' + label + '</summary><div></div></details>';
  }
  document.addEventListener('toggle', function (e) {
    var panel = e.target;
    if (!panel.open || !panel.hasAttribute || !panel.hasAttribute('data-inj-panel')) return;
    var key = panel.getAttribute('data-inj-panel'), render = injPanels[key];
    if (!render) return;
    panel.querySelector('div').innerHTML = render();
    delete injPanels[key];
  }, true);
  function injuryMiss(games) {
    return '<ul>' + games.map(function (g) {
      return '<li>' + esc(ymd(g.date)) + ' · ' + esc(g.opp || '상대 미정') + (g.home == null ? '' : g.home ? ' · 홈' : ' · 원정') + '</li>';
    }).join('') + '</ul>';
  }
  function injuries(d, merged) {
    injPanels = Object.create(null);
    css();
    var S = injStore(d), season = d.season || '', cur = d.injuries || [];
    var seas = S.list.filter(function (x) { return x.season === season; }).concat(Object.keys(S.open).map(function (k) { var o = S.open[k]; return { p: k, what: o.what, start: o.start, end: null, season: o.season }; }).filter(function (x) { return x.season === season; }));
    if (!cur.length && !seas.length && merged !== false) return '';
    var sq = {}; (d.squad || []).forEach(function (p) { sq[p.name] = p; });
    var played = (d.status && d.status.played) || 0;
    var cnt = {}; seas.forEach(function (x) { cnt[x.p] = (cnt[x.p] || 0) + 1; });
    var again = function (x) { var prev = S.list.filter(function (y) { return y.p === x.p && y.end && y.what === x.what; }).sort(function (a, b) { return String(b.end).localeCompare(String(a.end)); })[0]; var dd = prev ? dayDiff(prev.end, x.start || d.gameDate) : null; return dd != null && dd >= 0 && dd <= 120; };
    var heavy = function (p) { if (!p || !played) return false; var share = (+p.minutes || 0) / Math.max(1, played * 90); return share >= 0.88 && (+p.age || 0) >= 29 || share >= 0.95; };
    var rows = cur.map(function (i) {
      var o = S.open[i.player] || {}, p = sq[i.player], gone = o.start ? Math.max(0, dayDiff(o.start, d.gameDate) || 0) : 0, left = isFinite(+i.days) && +i.days > 0 ? +i.days : null, tot = left ? gone + left : 0, n = cnt[i.player] || 1;
      var miss = left ? (d.next || []).filter(function (g) { var dd = g && dayDiff(d.gameDate, g.date); return dd != null && dd >= 0 && dd <= left; }) : [];
      var note = miss.length ? injuryFold('결장 예상 ' + miss.length + '경기', function () { return injuryMiss(miss); }) : '';
      var bd = (n >= 2 ? '<span class="in-bd">이번 시즌 ' + n + '번째</span>' : '') + (again({ p: i.player, what: i.what, start: o.start }) ? '<span class="in-bd">같은 부위 재발</span>' : '') + (heavy(p) ? '<span class="in-bd y">과부하</span>' : '');
      return '<div class="in-inj"><div><b>' + esc(H.cleanName(i.player)) + '</b>' + bd + '<div class="w">' + esc(i.what || '') + (o.start ? ' · ' + esc(ymd(o.start)) + '부터' : '') + '</div>' + note + '</div><span class="pill bad">' + esc(left ? i.duration || left + '일' : i.duration && /\d/.test(i.duration) ? i.duration + ' · 복귀일 미정' : '복귀일 미정') + '</span>'
        + (tot ? '<div class="bar"><i style="width:' + Math.round(gone / tot * 100) + '%"></i></div>' : '') + '</div>';
    }).join('');
    // this season: per player, days out and the games we played without him
    var by = Object.create(null); seas.forEach(function (x) {
      var b = by[x.p] = by[x.p] || { p: x.p, n: 0, days: 0, w: 0, dr: 0, l: 0, whats: [] }, end = x.end || d.gameDate;
      b.n++; b.days += Math.max(0, dayDiff(x.start, end) || 0);
    });
    var bl = Object.keys(by).map(function (k) { return by[k]; });
    var totDays = bl.reduce(function (a, b) { return a + b.days; }, 0);
    var diff = '';
    if (merged===false) {
      var group = (d.squad||[]).filter(p=>p && p.injured), remaining = group.slice(), unmatched=[];
      cur.forEach(function (i) {
        var id=i.playerId!=null?i.playerId:i.id, name=H.cleanName(i.player||'');
        var matches=(d.squad||[]).filter(p=>p && (id!=null ? String(p.id)===String(id) : name && H.cleanName(p.name)===name));
        var at=matches.length===1 ? remaining.indexOf(matches[0]) : -1;
        if (at>=0) remaining.splice(at,1); else unmatched.push(i.player||'이름 미확인');
      });
      diff='<details style="font-size:13px;line-height:1.6;overflow-wrap:anywhere"><summary>부상 표시가 다른 선수</summary>선수단에만 표시　'+esc(remaining.map(p=>p.name).join(' · ')||'없음')+
        '<br>부상자 명단에만 표시 또는 식별 불가　'+esc(unmatched.join(' · ')||'없음')+'</details>';
    }
    var kp = '<div class="in-kpis">' + (merged ? '' : '<div class="in-k"><span>부상 명단 기준</span><b>' + cur.length + '</b><em>명</em></div>') + '<div class="in-k"><span>이번 시즌 부상</span><b>' + seas.length + '</b><em>건</em></div><div class="in-k"><span>누적 결장</span><b>' + totDays + '</b><em>일</em></div></div>';
    var fold = bl.length ? injuryFold('📒 이번 시즌 부상 일지 <small class="in-s">' + bl.length + '명 · 빠진 동안 성적</small>', function () {
      var L = mineLog(d).filter(function (m) { return !m.season || m.season === season; });
      seas.forEach(function (x) {
        var b = by[x.p], end = x.end || d.gameDate;
        if (b.whats.indexOf(x.what) < 0) b.whats.push(x.what);
        L.forEach(function (m) { if (m.date >= x.start && m.date <= end) { if (m.res === 'W') b.w++; else if (m.res === 'L') b.l++; else b.dr++; } });
      });
      return '<table class="in-tab"><thead><tr><th>선수</th><th>부상</th><th>결장</th><th>빠진 동안</th><th></th></tr></thead><tbody>'
      + bl.sort(function (a, b) { return b.days - a.days; }).slice(0, 14).map(function (b) { var p = sq[b.p], g = b.w + b.dr + b.l; return '<tr><td><b>' + esc(H.cleanName(b.p)) + '</b></td><td>' + b.n + '회 <small class="in-s">' + esc(b.whats.slice(0, 2).join(', ')) + '</small></td><td>' + b.days + '일</td><td>' + (g ? b.w + '승 ' + b.dr + '무 ' + b.l + '패' : '–') + '</td><td>' + (b.n >= 2 ? '<span class="in-bd">잦음</span>' : '') + (heavy(p) ? '<span class="in-bd y">과부하</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table><p class="in-note">과부하 = 이번 시즌 가능한 시간의 88% 이상 뛴 29세 이상 (또는 95% 이상) · 일지는 야고비를 켠 날부터 쌓여요</p>';
    }, !cur.length) : '';
    return '<div class="card in-c" style="margin-top:14px"><h3>🩹 부상자 명단<small>지금 부상 · 이번 시즌 부상 일지</small></h3>' + diff + kp + (rows ? '<div class="in-rows">' + rows + '</div>' : '<div class="yes yes-sm">' + (window.YG && YG.esArt ? YG.esArt('med') : '') + '<b>부상 기록 없음</b><span>부상자 명단 기준</span></div>') + fold + '</div>';
  }

  // ═════ 4 포메이션별 ═════
  function forms(d) {
    css();
    var A = arc(d).filter(function (r) { return r.form; }), by = {};
    if (!A.length) return '<div class="in-c" style="margin-top:12px"><h4 style="margin:0 0 4px">🧭 포메이션별 성적</h4><p class="in-note">다음 경기부터 경기마다 그날 포메이션을 같이 적어 둬요. 경기가 쌓이면 포메이션별 승률 · 득실 · xG가 여기에 나와요.</p></div>';
    A.forEach(function (r) {
      var sc = score(d, r), h = mh(d, r), a = h ? r.hStats : r.aStats, b = h ? r.aStats : r.hStats, o = by[r.form] = by[r.form] || { f: r.form, p: 0, w: 0, dr: 0, l: 0, gf: 0, ga: 0, xf: 0, xa: 0, xn: 0, last: r.date };
      o.p++; o.gf += sc[0]; o.ga += sc[1]; if (sc[0] > sc[1]) o.w++; else if (sc[0] < sc[1]) o.l++; else o.dr++;
      if (a && b && a.ExpectedGoals != null && b.ExpectedGoals != null) { o.xf += +a.ExpectedGoals; o.xa += +b.ExpectedGoals; o.xn++; }
      if (r.date > o.last) o.last = r.date;
    });
    var R = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.p - a.p; }), mx = 3;
    return '<div class="in-c" style="margin-top:12px"><h4 style="margin:0 0 4px">🧭 포메이션별 성적 <small class="in-s">' + A.length + '경기 · 그날 FM에 저장된 포메이션 기준</small></h4><table class="in-tab"><thead><tr><th>포메이션</th><th>경기</th><th>승-무-패</th><th>경기당 승점</th><th>득-실</th><th>xG 득/실</th><th>마지막</th></tr></thead><tbody>'
      + R.map(function (o) { var ppg = (o.w * 3 + o.dr) / o.p; return '<tr><td><b>' + esc(o.f) + '</b>' + (o.f === d.formation ? ' <span class="in-bd b">지금</span>' : '') + '</td><td>' + o.p + '</td><td>' + o.w + '-' + o.dr + '-' + o.l + '</td><td><span class="ppg"><i style="width:' + Math.round(ppg / mx * 60) + 'px"></i>' + ppg.toFixed(2) + '</span></td><td>' + o.gf + '-' + o.ga + '</td><td>' + (o.xn ? (o.xf / o.xn).toFixed(2) + ' / ' + (o.xa / o.xn).toFixed(2) : '–') + '</td><td>' + esc(ymd(o.last)) + '</td></tr>'; }).join('')
      + '</tbody></table><p class="in-note">경기 중에 포메이션을 바꾼 건 반영되지 않아요 (그날 시작 포메이션)</p></div>';
  }

  // ═════ 5 신문 지난 호 ═════
  var PG = { n: 12, ed: '' };
  function papers(d) {
    css();
    var A = (H.loadJson(H.careerKey(d, 'paperarc'), null) || {}).list || [];
    if (!A.length) return '<p class="empty">경기 전날 1면이 나오면 여기에 한 장씩 모여요.</p>';
    var L = mineLog(d), res = {}; L.forEach(function (m) { res[m.date + '|' + m.opp] = m; });
    var eds = {}; A.forEach(function (p) { eds[p.ed] = p.tag || p.ed; });
    var list = A.slice().reverse().filter(function (p) { return !PG.ed || p.ed === PG.ed; });
    var chips = Object.keys(eds).length > 1 ? '<div class="in-chips"><button type="button" data-inped="" class="' + (PG.ed ? '' : 'on') + '">전체 ' + A.length + '</button>' + Object.keys(eds).map(function (k) { return '<button type="button" data-inped="' + esc(k) + '" class="' + (PG.ed === k ? 'on' : '') + '">' + esc(eds[k]) + '</button>'; }).join('') + '</div>' : '';
    return '<div class="in-c" data-inpapers="1">' + chips + '<div class="in-pp">' + list.slice(0, PG.n).map(function (p) {
      var m = res[p.date + '|' + p.opp];
      return '<div class="in-p ' + esc(p.ed || '') + '"><div class="m"><span>' + esc(p.name || '야고비 스포츠') + '</span><i>' + esc(p.tag || '') + '</i></div><h5>' + esc(p.hl || '') + '</h5><p>' + esc(p.sub || '') + '</p><div class="d">' + esc(ymd(p.date)) + ' · vs ' + esc(p.opp || '') + (m ? ' · ' + m.gf + '-' + m.ga : '') + '</div>' + (m ? '<span class="r">' + rb(m.res) + '</span>' : '') + '</div>';
    }).join('') + '</div>' + (list.length > PG.n ? '<p style="text-align:center;margin:8px 0 0"><button type="button" class="in-link" data-inpmore="1">더보기 ▾ · ' + (list.length - PG.n) + '장 더</button></p>' : '') + '</div>';
  }

  // ═════ 7 상대 페이지 ═════
  function oppData(d, team) {
    var g = log(d).filter(function (m) { return m.opp === team; }), w = 0, dr = 0, l = 0, gf = 0, ga = 0, hw = [0, 0, 0], aw = [0, 0, 0];
    g.forEach(function (m) { var k = m.res === 'W' ? 0 : m.res === 'D' ? 1 : 2; if (k === 0) w++; else if (k === 1) dr++; else l++; gf += +m.gf || 0; ga += +m.ga || 0; (m.home ? hw : aw)[k]++; });
    var sc = {}, cards = 0, A = arc(d).filter(function (r) { return oppOf(d, r) === team; }), their = {};
    A.forEach(function (r) {
      var h = mh(d, r), men = (h ? r.hMen : r.aMen) || [], om = (h ? r.aMen : r.hMen) || [];
      men.forEach(function (m) { if (m && m.name && +m.goals) sc[m.name] = (sc[m.name] || 0) + (+m.goals); });
      om.forEach(function (m) { if (m && m.name && +m.goals) their[m.name] = (their[m.name] || 0) + (+m.goals); });
    });
    var top = function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3); };
    var streak = 0, sr = null; g.slice().reverse().some(function (m) { if (sr === null) { sr = m.res; streak = 1; return false; } if (m.res === sr) { streak++; return false; } return true; });
    var best = g.slice().sort(function (a, b) { return (b.gf - b.ga) - (a.gf - a.ga); })[0], worst = g.slice().sort(function (a, b) { return (a.gf - a.ga) - (b.gf - b.ga); })[0];
    var row = (d.table || []).filter(function (r) { return r.team === team; })[0] || null, nx = (d.next || []).filter(function (x) { return x.opp === team; })[0] || null;
    return { team: team, g: g, w: w, dr: dr, l: l, gf: gf, ga: ga, hw: hw, aw: aw, ours: top(sc), theirs: top(their), streak: streak, sr: sr, best: best, worst: worst, row: row, next: nx, arcN: A.length };
  }
  function open(d, team) {
    css();
    var o = oppData(d, team), n = o.g.length, ex = document.querySelector('.in-ov'); if (ex) ex.remove();
    var wl = function (t) { return t[0] + '승 ' + t[1] + '무 ' + t[2] + '패'; };
    var logo = o.row && o.row.logo != null ? H.clubLogo(o.row.logo) : (o.next && o.next.logo != null ? H.clubLogo(o.next.logo) : '');
    var tag = n >= 3 && o.w / n >= 0.67 ? '<span class="in-bd g">밥</span>' : n >= 3 && o.l / n >= 0.67 ? '<span class="in-bd">천적</span>' : '';
    var men = function (L, emp) { return L.length ? L.map(function (x, i) { return '<div class="in-row"><span class="rb" style="background:var(--line);color:var(--ink)">' + (i + 1) + '</span><b>' + esc(H.cleanName(x[0])) + '</b><span class="v">' + x[1] + '골</span></div>'; }).join('') : '<p class="in-note">' + emp + '</p>'; };
    var body = '<div class="in-oh">' + logo + '<div><h3>' + esc(team) + ' ' + tag + '</h3><small class="in-s">' + (o.row ? o.row.pos + '위 · 승점 ' + o.row.points + ' · ' : '') + 'Yagobi가 본 맞대결 ' + n + '경기</small></div></div>'
      + '<div class="in-kpis"><div class="in-k"><span>통산</span><b>' + o.w + '-' + o.dr + '-' + o.l + '</b><em>승무패</em></div><div class="in-k"><span>승률</span><b>' + (n ? Math.round(o.w / n * 100) + '%' : '–') + '</b></div><div class="in-k"><span>득실</span><b>' + o.gf + '-' + o.ga + '</b></div><div class="in-k"><span>지금 흐름</span><b>' + (o.sr ? o.streak + RES[o.sr] : '–') + '</b><em>' + (o.sr ? '연속' : '') + '</em></div><div class="in-k"><span>홈</span><b style="font-size:14px">' + wl(o.hw) + '</b></div><div class="in-k"><span>원정</span><b style="font-size:14px">' + wl(o.aw) + '</b></div></div>'
      + '<div class="in-two" style="margin-top:0"><div class="in-box"><h4>📅 맞대결 기록 <small>최근 순</small></h4>' + (n ? o.g.slice().reverse().slice(0, 12).map(function (m) { return '<div class="in-gm">' + rb(m.res) + '<span>' + esc(ymd(m.date)) + '</span><small>' + (m.home ? '홈' : '원정') + ' · ' + esc(m.comp || '') + (m.club && m.club !== d.club ? ' · ' + esc(m.club) + ' 시절' : '') + '</small><b>' + m.gf + '-' + m.ga + '</b></div>'; }).join('') : '<p class="in-note">아직 Yagobi가 본 맞대결이 없어요.</p>') + '</div>'
      + '<div style="display:grid;gap:10px;align-content:start"><div class="in-box"><h4>⚽ 이 팀 상대로 넣은 우리 선수</h4>' + men(o.ours, '지난 경기 기록에 이 팀과의 경기가 생기면 나와요.') + '</div><div class="in-box"><h4>🛑 우리에게 넣은 상대 선수</h4>' + men(o.theirs, '기록이 없어요.') + '</div>'
      + '<div class="in-box"><h4>📌 기억할 경기</h4>' + (o.best ? '<div class="in-row">' + rb(o.best.res) + '<b>최고 ' + o.best.gf + '-' + o.best.ga + '</b><small>' + esc(ymd(o.best.date)) + '</small></div>' : '') + (o.worst && o.worst !== o.best ? '<div class="in-row">' + rb(o.worst.res) + '<b>최악 ' + o.worst.gf + '-' + o.worst.ga + '</b><small>' + esc(ymd(o.worst.date)) + '</small></div>' : '') + (o.next ? '<div class="in-row"><span class="in-dia">▶</span><b>다음 만남 ' + (o.next.home ? '홈' : '원정') + '</b><small>' + esc(ymd(o.next.date)) + '</small></div>' : '') + (!o.best && !o.next ? '<p class="in-note">아직 없어요.</p>' : '') + '</div></div></div>'
      + '<p class="in-note">맞대결은 Yagobi가 본 경기 (커리어 전체) · 선수 골은 지난 경기 기록에 남은 경기 (' + o.arcN + '경기) 기준이에요.</p>';
    var ov = Y.el('<div class="tw-ov in-ov"><div class="tw-box in-c"><button type="button" class="tw-x" aria-label="닫기">✕</button>' + body + '</div></div>').firstChild;
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.tw-x')) ov.remove(); });
  }

  // ═════ 8 주급 효율 지도 ═════
  function wagemap(d) {
    css();
    var played = Math.max(1, (d.status && d.status.played) || 0);
    var P = (d.squad || []).filter(function (p) { return p && p.name && +p.wage > 0 && !/loan|임대/i.test(String(p.status || '')); });
    if (P.length < 6) return '';
    var mxMin = Math.max.apply(null, P.map(function (p) { return +p.minutes || 0; }).concat([1]));
    P = P.map(function (p) { return { p: p, w: +p.wage, r: +p.rating || 0, sh: (+p.minutes || 0) / mxMin }; });
    var ws = P.map(function (x) { return x.w; }).sort(function (a, b) { return a - b; }), wmed = ws[ws.length >> 1];
    var rs = P.filter(function (x) { return x.r > 0 && x.sh >= 0.2; }).map(function (x) { return x.r; }).sort(function (a, b) { return a - b; }), rmed = rs.length ? rs[rs.length >> 1] : 6.8;
    var W = 620, Ht = 360, L0 = 46, R0 = 16, T0 = 14, B0 = 36, wmax = ws[ws.length - 1] * 1.05;
    var rr = P.filter(function (x) { return x.r > 0; }).map(function (x) { return x.r; }), rlo = Math.min(6.2, Math.min.apply(null, rr.concat([6.2]))), rhi = Math.max(7.6, Math.max.apply(null, rr.concat([7.6])));
    var x = function (v) { return L0 + v / wmax * (W - L0 - R0); }, y = function (v) { return T0 + (1 - (v - rlo) / (rhi - rlo)) * (Ht - T0 - B0); };
    var s = '';
    for (var k = 0; k <= 4; k++) { var wv = wmax * k / 4; s += '<line class="gl" x1="' + x(wv) + '" x2="' + x(wv) + '" y1="' + T0 + '" y2="' + (Ht - B0) + '"/><text x="' + x(wv) + '" y="' + (Ht - B0 + 16) + '" text-anchor="middle">' + mny(wv) + '</text>'; }
    for (var rv = Math.ceil(rlo * 2) / 2; rv <= rhi; rv += 0.5) s += '<line class="gl" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(rv) + '" y2="' + y(rv) + '"/><text x="' + (L0 - 6) + '" y="' + (y(rv) + 4) + '" text-anchor="end">' + rv.toFixed(1) + '</text>';
    s += '<line x1="' + x(wmed) + '" x2="' + x(wmed) + '" y1="' + T0 + '" y2="' + (Ht - B0) + '" stroke="#8b95a5" stroke-dasharray="5 4"/><line x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(rmed) + '" y2="' + y(rmed) + '" stroke="#8b95a5" stroke-dasharray="5 4"/>';
    s += '<text x="' + (L0 + 6) + '" y="' + (T0 + 13) + '" class="dl" style="fill:var(--uic5_14_1, #3fbf7f)">💎 가성비</text><text x="' + (W - R0 - 6) + '" y="' + (T0 + 13) + '" text-anchor="end" class="dl" style="fill:var(--uic9_13_2, #4f8dff)">⭐ 제값</text><text x="' + (W - R0 - 6) + '" y="' + (Ht - B0 - 8) + '" text-anchor="end" class="dl" style="fill:var(--uic1_13_2, #e5604f)">💸 비싼 벤치</text>';
    var exp = [], val = [], placed = [];
    P.forEach(function (o) {
      var cls = o.w >= wmed && o.sh < 0.4 ? 'exp' : o.w <= wmed && o.r >= rmed && o.sh >= 0.25 ? 'val' : '';
      if (cls === 'exp') exp.push(o); if (cls === 'val') val.push(o);
      var c = cls === 'exp' ? '#e5604f' : cls === 'val' ? '#3fbf7f' : o.w >= wmed ? '#4f8dff' : '#8b95a5', cy = o.r > 0 ? y(o.r) : Ht - B0 - 4, rad = 4 + o.sh * 9;
      s += '<circle cx="' + x(o.w).toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rad.toFixed(1) + '" fill="' + c + '" fill-opacity=".3" stroke="' + c + '" stroke-width="1.6" data-pid="' + esc(o.p.name) + '" style="cursor:pointer"><title>' + esc(H.cleanName(o.p.name) + ' · ' + mny(o.w) + ' · 평점 ' + (o.r ? o.r.toFixed(2) : '–') + ' · 출전 ' + Math.round(o.sh * 100) + '%') + '</title></circle>';
      if (cls || o.w >= ws[ws.length - 3]) { var nm = (H.sqName || H.lastName)(o.p.name), lx = x(o.w) + rad + 3, lw = nm.length * 6.6 + 4, box = [lx, cy - 8, lx + lw, cy + 6]; if (lx + lw > W - R0) { box = [x(o.w) - rad - 3 - lw, cy - 8, x(o.w) - rad - 3, cy + 6]; } if (!placed.some(function (q) { return box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1]; })) { placed.push(box); s += '<text x="' + box[0].toFixed(1) + '" y="' + (cy + 4).toFixed(1) + '" class="dl">' + esc(nm) + '</text>'; } }
    });
    s += '<text x="' + (W - R0) + '" y="' + (Ht - 4) + '" text-anchor="end">주급 →</text><text x="' + L0 + '" y="' + (T0 - 2) + '" text-anchor="start">↑ 평균 평점</text>';
    exp.sort(function (a, b) { return b.w - a.w; }); val.sort(function (a, b) { return b.r - a.r || a.w - b.w; });
    var tot = ws.reduce(function (a, b) { return a + b; }, 0), ew = exp.reduce(function (a, b) { return a + b.w; }, 0);
    var li = function (L, tag) { return L.slice(0, 4).map(function (o) { return '<div class="in-row" data-pid="' + esc(o.p.name) + '" style="cursor:pointer"><b>' + esc(H.cleanName(o.p.name)) + '</b><small>' + mny(o.w) + ' · 출전 ' + Math.round(o.sh * 100) + '% · ' + (o.r ? o.r.toFixed(2) : '–') + '</small>' + tag(o) + '</div>'; }).join(''); };
    var yr = function (c) { return String(c || '').slice(0, 4); };
    return '<div class="card in-c in-wrap"><h3>🗺 주급 × 활약 지도<small>가로 주급 · 세로 평균 평점 · 원 크기 = 출전 시간 · 점선 = 팀 중간값</small></h3><div class="in-map"><svg class="in-svg" viewBox="0 0 ' + W + ' ' + Ht + '" role="img" aria-label="주급 효율 지도">' + s + '</svg>'
      + '<div style="display:grid;gap:10px;align-content:start"><div class="in-box"><h4>💸 비싼 벤치 <small>주급 상위 절반 · 출전 40% 미만</small></h4>' + (exp.length ? li(exp, function (o) { return '<span class="in-bd y">' + (o.p.contract ? '~' + yr(o.p.contract) : '') + '</span>'; }) : '<p class="in-note">없어요. 주급이 뛰는 선수에게 가고 있어요.</p>') + '</div>'
      + '<div class="in-box"><h4>💎 가성비 <small>주급 하위 절반 · 평점 팀 중간 이상</small></h4>' + (val.length ? li(val, function (o) { var dd = o.p.contract ? dayDiff(d.gameDate, o.p.contract) : null; return dd != null && dd < 400 ? '<span class="in-bd g">재계약</span>' : ''; }) : '<p class="in-note">아직 없어요.</p>') + '</div>'
      + '<p class="in-note">주급의 <b>' + (tot ? Math.round(ew / tot * 100) : 0) + '%</b>가 비싼 벤치 ' + exp.length + '명에게 가요 · 점이나 이름을 누르면 선수 정보</p></div></div></div>';
  }

  // ═════ 9 상황별 성적표 ═════
  // Match both venue totals against this season's competitive log. A game count alone is not evidence of a duplicate.
  function sameVenue(d, T, L) {
    var r = d.records;
    if (!r || !d.season || !L.length || !L.every(function (m) {
      return m.season === d.season && m.club === d.club && m.home != null && m.gf != null && m.ga != null && !H.isFriendlyComp(m.comp);
    })) return false;
    return ['home', 'away'].every(function (side) {
      var c = r[side], o = T[side] || [0, 0, 0, 0, 0];
      return c && +c.played === o[0] + o[1] + o[2] && ['won', 'drawn', 'lost', 'gf', 'ga'].every(function (k, i) { return c[k] != null && +c[k] === o[i]; });
    });
  }
  function situTable(rows, T) {
    return '<table class="in-tab"><thead><tr><th>상황</th><th>승-무-패</th><th>경기당 승점</th><th>득-실</th></tr></thead><tbody>' + rows.map(function (x, ri) { var o = T[x[1]], n = o[0] + o[1] + o[2], ppg = (o[0] * 3 + o[1]) / n, pl = /^(home|away|short|rest)$/; var gh = !pl.test(x[1]) && ri === 0 ? '<tr class="in-gh"><td colspan="4">점수 흐름</td></tr>' : pl.test(x[1]) && (ri === 0 || !pl.test(rows[ri - 1][1])) ? '<tr class="in-gh"><td colspan="4">장소 · 휴식</td></tr>' : ''; return gh + '<tr><td>' + x[0] + '</td><td>' + o[0] + '-' + o[1] + '-' + o[2] + '</td><td><span class="ppg"><i style="width:' + Math.round(ppg / 3 * 40) + 'px;background:' + (ppg >= 2 ? 'var(--uic5_14_1, #3fbf7f)' : ppg >= 1.2 ? 'var(--uic2_15_1, #f0a040)' : 'var(--uic1_13_2, #e5604f)') + '"></i>' + ppg.toFixed(2) + '</span></td><td>' + o[3] + '-' + o[4] + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  function situ(d, inside, jump) {
    css();
    var A = (Y.mcSeason ? Y.mcSeason(d).slice().reverse() : arc(d)).filter(function (r) { return r.ev && r.ev.length; }), Lg = mineLog(d).filter(function (m) { return (!d.season || !m.season || m.season === d.season) && !(d._skipLeague && m.lg && m.comp === d._skipLeague) && (!d.gameDate || m.date <= d.gameDate); });
    var T = {}, add = function (k, gf, ga) { var o = T[k] = T[k] || [0, 0, 0, 0, 0]; o[gf > ga ? 0 : gf === ga ? 1 : 2]++; o[3] += gf; o[4] += ga; };
    A.forEach(function (r) {
      var h = mh(d, r), sc = score(d, r), goals = r.ev.filter(function (e) { return e.k === 'goal'; }).sort(function (a, b) { return (+a.t || 0) - (+b.t || 0); });
      var f = goals[0]; if (f) add(!!f.home === h ? 'first' : 'conc', sc[0], sc[1]); else add('nil', sc[0], sc[1]);
      var hf = 0, ha = 0; goals.forEach(function (e) { if ((+e.t || 0) <= 45) { if (!!e.home === h) hf++; else ha++; } });
      add(hf > ha ? 'htw' : hf < ha ? 'htl' : 'htd', sc[0], sc[1]);
      var lf = 0, la = 0; goals.forEach(function (e) { if ((+e.t || 0) > 75) { if (!!e.home === h) lf++; else la++; } }); T.late = T.late || [0, 0]; T.late[0] += lf; T.late[1] += la;
    });
    var Ls = Lg.slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
    Ls.forEach(function (m, i) { add(m.home ? 'home' : 'away', +m.gf, +m.ga); if (i) { var dd = dayDiff(Ls[i - 1].date, m.date); if (dd != null) add(dd <= 3 ? 'short' : 'rest', +m.gf, +m.ga); } });
    var rows = [['선제골 넣었을 때', 'first'], ['선제골 먹었을 때', 'conc'], ['전반 앞선 채', 'htw'], ['전반 동점', 'htd'], ['전반 뒤진 채', 'htl'], ['홈', 'home'], ['원정', 'away'], ['3일 이내 연전', 'short'], ['4일 이상 쉬고', 'rest']].filter(function (x) { return T[x[1]]; });
    if (rows.length < 3) return '';
    var fold = jump && sameVenue(d, T, Ls);
    if (fold) rows = rows.filter(function (x) { return x[1] !== 'home' && x[1] !== 'away'; });
    var body = situTable(rows, T);
    if (fold) body += '<details class="rc-venue-more" data-home="' + (T.home || []).join(',') + '" data-away="' + (T.away || []).join(',') + '"><summary>장소별 승무패 다시 보기</summary></details>';
    var conc = T.conc, cb = conc ? conc[0] * 3 + conc[1] : 0, late = T.late;
    var say = (conc ? '먼저 먹은 ' + (conc[0] + conc[1] + conc[2]) + '경기에서 승점 ' + cb + '점을 되찾았어요. ' : '') + (late && late[0] + late[1] ? '76분 이후 ' + late[0] + '골 넣고 ' + late[1] + '골 먹었어요.' : '');
    var inner = '<h4 data-rc-situ tabindex="-1" style="margin:12px 0 2px;font-size:13px">📋 상황별 성적표 <small class="in-s">이번 시즌 · 지난 경기 기록 ' + A.length + '경기 · 홈/원정 · 휴식은 ' + Ls.length + '경기</small></h4>' + body + (say ? '<p class="in-note">' + esc(say) + '</p>' : '');
    if (jump && rows.length >= 3) jump.show();
    return inside ? '<div class="in-c">' + inner + '</div>' : '<div class="card in-c"><h3>징크스 · 명경기</h3>' + inner + '</div>';
  }

  // ═════ events ═════
  document.addEventListener('toggle', function (e) {
    var box = e.target;
    if (!box.open || !box.matches || !box.matches('details.rc-venue-more') || box.querySelector('table')) return;
    var T = {}, rows = [['홈', 'home'], ['원정', 'away']].filter(function (x) {
      var raw = box.getAttribute('data-' + x[1]); if (!raw) return false;
      T[x[1]] = raw.split(',').map(Number); return true;
    });
    box.insertAdjacentHTML('beforeend', situTable(rows, T));
  }, true);
  document.addEventListener('click', function (e) {
    var b, d = H.state.data; if (!d) return;
    if ((b = e.target.closest('[data-inzone]'))) { O.zone = b.getAttribute('data-inzone'); var c = b.closest('[data-inout]'); if (c) { var t = document.createElement('div'); t.innerHTML = outlook(d); c.replaceWith(t.firstChild); } return; }
    if ((b = e.target.closest('[data-inped]')) || (b = e.target.closest('[data-inpmore]'))) { if (b.hasAttribute('data-inped')) { PG.ed = b.getAttribute('data-inped'); PG.n = 12; } else PG.n += 12; var w = b.closest('[data-inpapers]'); if (w) { var t2 = document.createElement('div'); t2.innerHTML = papers(d); w.replaceWith(t2.firstChild); } return; }
  });
  Y.mods.insight = { outlook: outlook, injuries: injuries, forms: forms, papers: papers, open: open, wagemap: wagemap, situ: situ };
})();
