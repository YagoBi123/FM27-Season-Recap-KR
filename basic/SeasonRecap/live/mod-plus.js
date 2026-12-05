/* 야고비 6.0.2 · 더하기 묶음 (plus-v1, jacob 2026-12-05 23:11 KST "추천해주는것들 더 다듬어서 완벽하게 추가해줘")
 * Lazy: loaded by modPiece only when one of its three places is drawn. Nothing here writes to FM; numbers come from the
 * calculators 야고비 already has (dkCheck · simulate · perfAll), so no second answer to the same question.
 *  ① 뎁스 차트 (선수단 › 스쿼드 플랜 · 계약 › 🩺 스쿼드 진단): 포지션마다 주전 → 백업 → 3번째, 구멍 · 부상 · 노장 · 계약 끝 표시.
 *     Same rows as 포지션별 진단 (dkCheck): starters = most minutes for the most-used formation's slots.
 *  ③ 만약에 계산기 (기록실 › 시즌 전망): 다음 리그 경기(최대 5)를 승 · 무 · 패로 골라 보면 예상 순위 · 기대 승점 · 목표 확률이 바뀐다.
 *     Picked results go into a copy of the table (us and the opponent), the rest is the same season simulation (10000 runs; no pick = the page's getSim).
 *  ⑤ 평소 대비 (매치센터 › 경기 리포트 › ⭐ 우리 선수 평점): 이 경기 평점 − 그 선수의 다른 경기 평균, 위 3 · 아래 3.
 * Storage: none (what-if picks live in memory only).
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.plus)) return;
  var esc = Y.esc, num = Y.num || function (v, k) { return (+v).toFixed(k || 0); };
  var clean = Y.cleanName || function (s) { return String(s || '').trim(); };
  var last = Y.lastName || function (n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || n; };
  function $(id) { return document.getElementById(id); }
  function IN() { try { return window.YG_IN ? window.YG_IN() : {}; } catch (e) { return {}; } }   // simulate · zoneLabel (the season calculator)
  function dnum(s) { var t = Date.parse(String(s || '').slice(0, 10)); return isNaN(t) ? null : Math.round(t / 864e5); }

  function css() {
    if ($('ypl-css')) return;
    var s = document.createElement('style'); s.id = 'ypl-css';
    s.textContent = [
      // ① depth chart
      '.ypl-dp{display:grid;grid-template-columns:78px minmax(0,1fr) auto;align-items:center;gap:6px 10px;padding:6px 0;border-bottom:1px solid var(--line)}.ypl-dp:last-of-type{border-bottom:0}',
      '.ypl-dp>em{font-style:normal;font-weight:900;font-size:13px;color:var(--ink)}.ypl-dp>em small{display:block;font-size:10.5px;font-weight:600;color:var(--muted);line-height:1.25}',
      '.ypl-chs{display:flex;flex-wrap:wrap;gap:5px}.ypl-ch{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 8px;border-radius:7px;border:1px solid var(--line);background:var(--soft,rgba(255,255,255,.04));font-size:12.5px;white-space:nowrap;cursor:default}',
      '.ypl-ch.st{border-color:color-mix(in srgb,var(--ink) 45%,var(--line));border-width:1.5px;font-weight:800}.ypl-ch u{text-decoration:none;font-weight:800;color:var(--ink);opacity:.85;font-variant-numeric:tabular-nums}.ypl-ch i{font-style:normal;font-size:10.5px;font-weight:800;padding:0 4px;border-radius:4px}',
      '.ypl-ch.out{opacity:.55}.ypl-ch.gap{border:1.5px dashed #ef4444;color:#ef4444;font-weight:900;background:transparent}',
      '.ypl-t-inj{color:#ef4444;background:rgba(239,68,68,.12)}.ypl-t-old{color:#f59e0b;background:rgba(245,158,11,.12)}.ypl-t-yng{color:#22c55e;background:rgba(34,197,94,.12)}.ypl-t-ct{color:#eab308;background:rgba(234,179,8,.12)}.ypl-t-new{color:#60a5fa;background:rgba(96,165,250,.14)}',
      'html[data-theme="light"] .ypl-t-old{color:#b45309}html[data-theme="light"] .ypl-t-ct{color:#a16207}html[data-theme="light"] .ypl-t-yng{color:#15803d}html[data-theme="light"] .ypl-t-new{color:#1d4ed8}html[data-theme="light"] .ypl-t-inj,html[data-theme="light"] .ypl-ch.gap{color:#b91c1c}',
      '.ypl-dp>.dk-tag{min-width:0}.ypl-why{grid-column:2/-1;font-size:11.5px;color:var(--muted);margin-top:-2px}',
      '.ypl-ft{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;padding:9px 12px;border-radius:9px;background:var(--soft,rgba(255,255,255,.04));font-size:12.5px}.ypl-ft b{color:var(--ink)}.ypl-ft button{margin-left:auto}',
      '.ypl-key{display:flex;gap:10px;flex-wrap:wrap;font-size:11px;color:var(--muted);margin:2px 0 8px}.ypl-key i{font-style:normal;font-weight:800;padding:0 4px;border-radius:4px}',
      '.ypl-old summary{cursor:pointer;font-size:12.5px;font-weight:800;color:var(--muted);margin-top:10px}',
      // ③ what-if
      '.ypl-wi{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px}@media (max-width:1100px){.ypl-wi{grid-template-columns:1fr}}',
      '.ypl-wr{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);font-size:13px}.ypl-wr small{color:var(--muted);font-size:11.5px}.ypl-wr b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ypl-seg{display:flex;gap:4px}.ypl-seg button{width:38px;height:28px;border-radius:7px;border:1px solid var(--line);background:transparent;color:var(--muted);font-weight:900;font-size:12.5px;cursor:pointer}',
      '.ypl-seg button.on[data-r="W"]{background:#16a34a;border-color:#16a34a;color:#fff}.ypl-seg button.on[data-r="D"]{background:#64748b;border-color:#64748b;color:#fff}.ypl-seg button.on[data-r="L"]{background:#dc2626;border-color:#dc2626;color:#fff}',
      '.ypl-res{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-content:start}.ypl-k{padding:10px 12px;border-radius:9px;background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line)}.ypl-k small{display:block;font-size:11.5px;color:var(--muted)}.ypl-k b{font-size:22px;font-weight:900;font-variant-numeric:tabular-nums}.ypl-k em{font-style:normal;font-size:12px;font-weight:800;margin-left:6px}',
      '.ypl-mut{color:var(--muted)}.ypl-up{color:#16a34a}.ypl-dn{color:#dc2626}html:not([data-theme="light"]) .ypl-up{color:#4ade80}html:not([data-theme="light"]) .ypl-dn{color:#f87171}',
      '.ypl-zs{grid-column:1/-1;display:flex;flex-direction:column;gap:5px}.ypl-z{display:grid;grid-template-columns:110px minmax(0,1fr) 92px;align-items:center;gap:8px;font-size:12.5px}.ypl-z .bar{height:8px;border-radius:4px;background:var(--line);overflow:hidden;position:relative}.ypl-z .bar i{position:absolute;left:0;top:0;bottom:0;background:var(--acc);border-radius:4px}.ypl-z .bar s{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--ink);opacity:.55}.ypl-z b{text-align:right;font-variant-numeric:tabular-nums}',
      '.ypl-acts{display:flex;gap:6px;align-items:center;margin-top:8px;font-size:11.5px;color:var(--muted)}.ypl-acts button{margin-left:auto}',
      // ④ values
      '.ypl-vs{margin:0 0 8px;font-size:12px;color:var(--muted)}.ypl-vg{display:grid;grid-template-columns:repeat(2,minmax(0,460px));gap:12px 28px}@media (max-width:1000px){.ypl-vg{grid-template-columns:1fr}}.ypl-vg h5{margin:0 0 4px;font-size:12.5px;color:var(--muted)}',
      '.ypl-vr{display:grid;grid-template-columns:16px minmax(0,1fr) auto 52px;gap:4px 8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--line);font-size:12.5px}.ypl-vr .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}.ypl-vr .n small{font-weight:500;color:var(--muted)}.ypl-vr>b:last-of-type{text-align:right;font-variant-numeric:tabular-nums}.ypl-vr .h{grid-column:2/-1;color:#b45309;font-size:11.5px;margin-top:-3px}.ypl-vr .h:empty{display:none}html:not([data-theme="light"]) .ypl-vr .h{color:#fbbf24}',
      // ② off-season
      '.ypl-off h3{display:flex;align-items:baseline;gap:8px}.ypl-off h3 .ypl-of{margin-left:auto}.ypl-off.is-fold h3{margin:0}',
      '.ypl-ol{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px}.ypl-or{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:8px;align-items:center;padding:9px 12px;border-radius:9px;border:1px solid var(--line);border-left:4px solid #22c55e;background:var(--soft,rgba(255,255,255,.03))}.ypl-or.warn{border-left-color:#f59e0b}.ypl-or.bad{border-left-color:#ef4444}',
      '.ypl-or .e{font-size:18px}.ypl-or .t b{display:block;font-size:13px}.ypl-or .t small{display:block;font-size:11.5px;color:var(--muted);line-height:1.35}',
      // ⑤ vs usual
      '.ypl-us{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}.ypl-us>div{padding:8px 10px;border-radius:9px;background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line)}.ypl-us h5{margin:0 0 4px;font-size:12px;font-weight:800;color:var(--muted)}',
      '.ypl-u{display:grid;grid-template-columns:minmax(0,1fr) 40px 52px;gap:6px;font-size:12.5px;padding:2px 0;align-items:center}.ypl-u span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ypl-u u{text-decoration:none;color:var(--muted);text-align:right;font-variant-numeric:tabular-nums}.ypl-u b{text-align:right;font-variant-numeric:tabular-nums}',
      '.ypl-u0{font-size:12px;color:var(--muted)}.ypl-uh{grid-column:1/-1;margin:0}'
    ].join('\n');
    document.head.appendChild(s);
  }

  // ═════ ① 뎁스 차트 ═════
  var ORDER = ['GK', 'RB', 'CB', 'LB', 'CDM', 'CM', 'CAM', 'RW', 'LW', 'ST'];
  function depth(d) {
    css();
    var C = null; try { C = Y.dkCheck(d); } catch (e) { C = null; } if (!C || !C.rows || !C.rows.length) return '';
    var KO = Y.DK_KO || {}, injD = {}, newN = {}, today = dnum(d.gameDate);
    (d.injuries || []).forEach(function (x) { if (x && x.player) injD[clean(x.player)] = +x.days || 0; });
    (((d.market || {}).arrivals) || []).forEach(function (a) { var n = a && (a.name || a.player); if (n) newN[clean(n)] = 1; });
    var tag = function (p) {
      var t = [], dd = injD[clean(p.name)];
      if (p.injured || dd) t.push(['inj', '부상' + (dd ? ' ' + (dd >= 28 ? Math.round(dd / 7) + '주' : dd + '일') : '')]);
      var ct = p.contract ? dnum(p.contract) : null, mo = ct != null && today != null ? (ct - today) / 30.4 : null;
      if (mo != null && mo >= 0 && mo <= 6) t.push(['ct', '계약 ' + Math.max(1, Math.round(mo)) + '개월']);
      if ((p.age || 0) >= 31) t.push(['old', p.age + '세']);
      else if ((p.age || 99) <= 20) t.push(['yng', p.age + '세']);
      if (newN[clean(p.name)]) t.push(['new', '새 영입']);
      return t;
    };
    var chip = function (p, st) {
      var t = tag(p), out = p.injured || injD[clean(p.name)];
      var tip = (p.name || '') + ' · ' + (p.age || '?') + '세 · ' + (p.apps || 0) + '경기 ' + (p.minutes || 0) + '분' + (p.rating ? ' · 시즌 평점 ' + num(p.rating, 2) : '');
      return '<span class="ypl-ch' + (st ? ' st' : '') + (out ? ' out' : '') + '" title="' + esc(tip) + '"><b>' + esc(last(p.name)) + '</b>' + (p.rating ? '<u>' + num(p.rating, 1) + '</u>' : '') + t.slice(0, 2).map(function (x) { return '<i class="ypl-t-' + x[0] + '">' + esc(x[1]) + '</i>'; }).join('') + '</span>';
    };
    var gap = function (txt) { return '<span class="ypl-ch gap" title="이 자리를 맡을 선수가 없어요">' + txt + '</span>'; };
    var rows = C.rows.slice().sort(function (a, b) { return ORDER.indexOf(a.k) - ORDER.indexOf(b.k); });
    var holes = [];
    var html = rows.map(function (r) {
      var chs = r.st.map(function (p) { return chip(p, true); }).join(''), miss = Math.max(0, r.need - r.st.length);
      for (var i = 0; i < miss; i++) chs += gap('주전 구멍');
      var fit = r.bk.filter(function (p) { return !(p.injured || injD[clean(p.name)]); });
      chs += r.bk.slice(0, 3).map(function (p) { return chip(p, false); }).join('');
      if (!fit.length) chs += gap(r.bk.length ? '뛸 백업 없음' : '백업 구멍');
      if (miss || !fit.length || r.lv === 'bad') holes.push(r.k);
      var wy = r.why.filter(function (w) { return !/백업 없음|^주전 \d+세$/.test(w); }), why = r.lv !== 'good' && wy.length ? '<div class="ypl-why">' + esc(wy.slice(0, 2).join(' · ')) + '</div>' : '';
      return '<div class="ypl-dp"><em>' + esc(r.k) + '<small>' + esc(KO[r.k] || '') + (r.need > 1 ? ' ×' + r.need : '') + '</small></em><div class="ypl-chs">' + chs + '</div><span class="dk-tag ' + r.lv + '">' + { bad: '급함', warn: '주의', good: '탄탄' }[r.lv] + '</span>' + why + '</div>';
    }).join('');
    var key = '<div class="ypl-key"><span>테두리 진한 칸 = 주전 (출전 시간 순)</span><span>숫자 = 시즌 평점</span><span><i class="ypl-t-inj">부상</i> <i class="ypl-t-ct">계약</i> 6개월 이하 <i class="ypl-t-old">31세+</i> <i class="ypl-t-yng">20세−</i> <i class="ypl-t-new">새 영입</i></span></div>';
    var ft = holes.length ? '<div class="ypl-ft">🔎 <span>보강이 필요한 자리 <b>' + holes.map(function (k) { return esc(k); }).join(' · ') + '</b></span><button type="button" class="ghost sm" data-yplgo="scout">스카우팅에서 찾기 →</button></div>'
      : '<div class="ypl-ft">✅ <span>모든 자리에 뛸 수 있는 백업이 있어요</span></div>';
    return '<div class="card ypl-card"><h3>🧱 뎁스 차트<small>포지션마다 주전 → 백업 → 3번째 · 가장 많이 쓴 포메이션 기준 · 아래 점수 목록과 같은 계산</small></h3>' + key + html + ft + '</div>';
  }

  // ═════ ③ 만약에 계산기 ═════
  var WI = { pick: {}, key: '', res: null, base: null, t: 0 };
  function leagueNext(d) {
    var mine = (d.table || []).filter(function (r) { return r.mine; })[0]; if (!mine) return [];
    var teams = {}; (d.table || []).forEach(function (r) { teams[r.team] = 1; });
    return (d.next || []).filter(function (g) { return g && g.opp && teams[g.opp] && g.league !== false && !/컵|cup|트로피|trophy|챔피언스|유로파|컨퍼런스|친선|friendly/i.test(g.comp || ''); }).slice(0, 5);
  }
  function gid(g) { return String(g.date || '').slice(0, 10) + '|' + g.opp; }
  function runWI(d, fx) {
    var picks = fx.map(function (g) { return WI.pick[gid(g)] || ''; });
    var t = (d.table || []).map(function (x) { var y = {}; for (var q in x) y[q] = x[q]; return y; }), byT = {}; t.forEach(function (x) { byT[x.team] = x; });
    var me = t.filter(function (x) { return x.mine; })[0], used = 0;
    fx.forEach(function (g, i) {
      var r = picks[i]; if (!r) return; var o = byT[g.opp]; if (!o || !me) return; used++;
      var gf = r === 'W' ? 1 : 0, ga = r === 'L' ? 1 : 0;
      [[me, gf, ga, r === 'W' ? 3 : r === 'D' ? 1 : 0, r], [o, ga, gf, r === 'L' ? 3 : r === 'D' ? 1 : 0, r === 'W' ? 'L' : r === 'L' ? 'W' : 'D']].forEach(function (z) {
        var x = z[0]; x.played = (+x.played || 0) + 1; x.gf = (+x.gf || 0) + z[1]; x.ga = (+x.ga || 0) + z[2]; x.gd = (+x.gd || 0) + z[1] - z[2]; x.points = (+x.points || 0) + z[3];
        x.won = (+x.won || 0) + (z[4] === 'W' ? 1 : 0); x.drawn = (+x.drawn || 0) + (z[4] === 'D' ? 1 : 0); x.lost = (+x.lost || 0) + (z[4] === 'L' ? 1 : 0);
      });
    });
    var st = {}; for (var q in d.status || {}) st[q] = d.status[q]; if (st.remaining != null) st.remaining = Math.max(0, (+st.remaining || 0) - used);
    // the other teams' games in those rounds still count from the table: the season length (played + remaining) is the same for everyone
    // No pick = the page's own forecast (getSim, 10000 runs): same numbers as 시즌 전망 above (one calculator). Picks run the same simulation at the same size, so the difference is only the picks.
    var sim = null; try { sim = !used && IN().getSim ? IN().getSim(d) : IN().simulate({ table: t, chart: d.chart, status: st, season: d.season }, 10000); } catch (e) { sim = null; }
    return { me: (sim || []).filter(function (x) { return x.mine; })[0] || null, used: used, pts: me ? me.points : null };
  }
  function zoneList(me) {
    if (!me || !me.zones) return [];
    var order = ['champion', 'europe', 'europe2', 'europe3', 'up', 'playoff', 'down'];
    return order.filter(function (z) { return me.zones[z] != null; });
  }
  function pc(p) { return p == null ? '–' : p >= 0.995 ? '99%+' : p > 0 && p < 0.005 ? '<1%' : Math.round(p * 100) + '%'; }
  function delta(now, was, pct, lowGood, whole) {
    if (now == null || was == null) return ''; var dv = now - was; if (Math.abs(dv) < (pct ? 0.005 : whole ? 0.5 : 0.05)) return '<em class="ypl-mut">±0</em>';
    var good = lowGood ? dv < 0 : dv > 0;
    if (whole === 'rank') return '<em class="' + (good ? 'ypl-up' : 'ypl-dn') + '">' + (good ? '▲' : '▼') + Math.round(Math.abs(dv)) + '계단</em>';
    return '<em class="' + (good ? 'ypl-up' : 'ypl-dn') + '">' + (dv > 0 ? '+' : '−') + (pct ? Math.round(Math.abs(dv) * 100) + '%p' : whole ? Math.round(Math.abs(dv)) : num(Math.abs(dv), 1)) + '</em>';
  }
  function wiBody(d) {
    var fx = leagueNext(d); if (!fx.length) return '<p class="ypl-u0">남은 리그 경기가 일정에 없어요. FM이 다음 경기를 보여 주면 여기서 골라 볼 수 있어요.</p>';
    var key = (d.table || []).map(function (r) { return r.team + ':' + r.played + ':' + r.points; }).join('|');
    if (WI.key !== key) { WI.key = key; WI.pick = {}; WI.base = runWI(d, fx).me; WI.res = null; }
    var anyPick = fx.some(function (g) { return WI.pick[gid(g)]; });
    if (!WI.res || WI.res._k !== JSON.stringify(WI.pick)) { WI.res = anyPick ? runWI(d, fx) : { me: WI.base, used: 0 }; WI.res._k = JSON.stringify(WI.pick); }
    var B = WI.base, R = WI.res.me;
    var rows = fx.map(function (g) {
      var p = WI.pick[gid(g)] || '', md = String(g.date || '').slice(5, 10).replace('-', '.');
      return '<div class="ypl-wr"><small>' + esc(md) + '</small><b title="' + esc(g.opp) + '">' + (g.home ? '' : '@ ') + esc(g.opp) + ' <small>' + (g.home ? '홈' : '원정') + '</small></b><div class="ypl-seg" role="group" aria-label="' + esc(g.opp) + '전 결과 고르기">'
        + [['W', '승'], ['D', '무'], ['L', '패']].map(function (x) { return '<button type="button" data-yplwi="' + esc(gid(g)) + '" data-r="' + x[0] + '" class="' + (p === x[0] ? 'on' : '') + '" aria-pressed="' + (p === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></div>';
    }).join('');
    var zs = zoneList(R || B).map(function (z) {
      var now = R && R.zones ? R.zones[z] : null, was = B && B.zones ? B.zones[z] : null, lab = z === 'champion' ? '🏆 우승' : z === 'down' ? '⚠️ 강등' : (IN().zoneLabel ? IN().zoneLabel(z) : z);
      return '<div class="ypl-z"><span>' + esc(lab) + '</span><div class="bar"><i style="width:' + Math.round((now || 0) * 100) + '%"></i>' + (anyPick && was != null ? '<s style="left:' + Math.round(was * 100) + '%" title="고르기 전 ' + pc(was) + '"></s>' : '') + '</div><b>' + pc(now) + (anyPick ? ' ' + delta(now, was, true, z === 'down') : '') + '</b></div>';
    }).join('');
    var k = function (lab, v, dv) { return '<div class="ypl-k"><small>' + lab + '</small><b>' + v + '</b>' + (anyPick ? dv : '') + '</div>'; };
    var res = '<div class="ypl-res">' + k('가장 유력한 순위', R ? R.likely + '위' : '–', R && B ? delta(R.likely, B.likely, false, true, 'rank') : '')
      + k('시즌 끝 기대 승점', R ? Math.round(R.exp) : '–', R && B ? delta(R.exp, B.exp, false, false, true) : '') + (zs ? '<div class="ypl-zs">' + zs + '</div>' : '') + '</div>';
    var acts = '<div class="ypl-acts"><span>' + (anyPick ? '고른 ' + fx.filter(function (g) { return WI.pick[gid(g)]; }).length + '경기는 그 결과로, 나머지는 지금 전력대로 2,000번 시뮬레이션 · 세로 줄 = 고르기 전' : '결과를 눌러 보세요 · 안 고른 경기는 지금 전력대로 계산') + '</span>' + (anyPick ? '<button type="button" class="ghost sm" data-yplwireset="1">처음으로</button>' : '') + '</div>';
    return '<div class="ypl-wi"><div>' + rows + acts + '</div>' + res + '</div>';
  }
  function whatif(d) {
    css(); if (!d || !d.table || !d.table.length) return '';
    return '<div class="card ypl-wicard" id="ypl-wi"><h3>🎚 만약에 계산기<small>다음 리그 경기 결과를 골라 보면 순위 · 승점 · 목표 확률이 바로 바뀌어요 · 게임에는 아무것도 안 보내요</small></h3><div id="ypl-wib">' + wiBody(d) + '</div></div>';
  }
  function wiPaint() { var b = $('ypl-wib'), d = Y.state && Y.state.data; if (!b || !d) return; clearTimeout(WI.t); WI.t = setTimeout(function () { try { b.innerHTML = wiBody(d); } catch (e) { } }, 0); }

  // ═════ ⑤ 평소 대비 ═════
  function usual(d, r, mh) {
    css(); if (!d || !r) return '';
    var men = (mh ? r.hMen : r.aMen) || [], date = String(r.date || '').slice(0, 10), P = null; try { P = Y.perfAll(d); } catch (e) { P = null; }
    var sum = {}, cnt = {};
    ((P && P.games) || []).forEach(function (gm) { if (!gm || String(gm.date || gm.id || '').slice(0, 10) === date) return; (gm.ps || []).forEach(function (x) { if (!x || !(x.r > 0)) return; sum[x.n] = (sum[x.n] || 0) + x.r; cnt[x.n] = (cnt[x.n] || 0) + 1; }); });
    var sq = {}; (d.squad || []).forEach(function (p) { sq[clean(p.name)] = p; });
    var L = men.filter(function (p) { return p && p.name && +p.rating > 0; }).map(function (p) {
      var n = clean(p.name), c = cnt[n] || 0, avg = c >= 3 ? sum[n] / c : null, src = 'log';
      if (avg == null && sq[n] && sq[n].rating && (sq[n].apps || 0) >= 4) { avg = +sq[n].rating; src = 'season'; }
      return avg == null ? null : { n: p.name, r: +p.rating, avg: avg, dv: +p.rating - avg, c: c, src: src };
    }).filter(Boolean);
    if (L.length < 3) return '<div class="ypl-us"><p class="ypl-u0" style="grid-column:1/-1">평소 대비는 선수마다 경기가 3번 이상 쌓이면 보여요.</p></div>';
    var up = L.filter(function (x) { return x.dv >= 0.3; }).sort(function (a, b) { return b.dv - a.dv; }).slice(0, 3), dn = L.filter(function (x) { return x.dv <= -0.3; }).sort(function (a, b) { return a.dv - b.dv; }).slice(0, 3);
    var row = function (x) { return '<div class="ypl-u" title="' + esc(x.n) + ' · 이 경기 ' + num(x.r, 1) + ' · 평소 ' + num(x.avg, 2) + (x.src === 'log' ? ' (다른 ' + x.c + '경기 평균)' : ' (시즌 평점)') + '"><span>' + esc(last(x.n)) + '</span><u>' + num(x.r, 1) + '</u><b class="' + (x.dv > 0 ? 'ypl-up' : 'ypl-dn') + '">' + (x.dv > 0 ? '+' : '−') + num(Math.abs(x.dv), 1) + '</b></div>'; };
    return '<div class="ypl-us"><p class="ypl-u0 ypl-uh">📊 평소 대비 · 이 경기 평점과, 그 선수의 다른 경기 평균과의 차이 (이름에 마우스를 올리면 자세히)</p><div><h5>📈 평소보다 잘한 선수</h5>' + (up.length ? up.map(row).join('') : '<p class="ypl-u0">평소보다 0.3 넘게 높은 선수가 없어요</p>') + '</div><div><h5>📉 평소보다 아쉬운 선수</h5>' + (dn.length ? dn.map(row).join('') : '<p class="ypl-u0">평소보다 0.3 넘게 낮은 선수가 없어요</p>') + '</div></div>';
  }


  // ═════ ④ 몸값 오르내림 (6.0.3) ═════
  function fmtV(v, u) {
    if (v == null || isNaN(v)) return '–';
    // 'raw' = FM's own value number for our players (game currency): shown the way 야고비 shows budgets (원 when FM shows 원).
    if (u === 'raw' && Y.moneyRaw) { var s = Y.moneyRaw(Y.state && Y.state.data, v); if (s) return s; }
    if (/억|만|원|₩/.test(u || '')) return v >= 1e8 ? (v >= 1e10 ? Math.round(v / 1e8) : num(v / 1e8, 1).replace(/\.0$/, '')) + '억' : Math.round(v / 1e4) + '만';
    var sym = /[£€$]/.test(u || '') ? u : '£';
    return sym + (v >= 1e6 ? num(v / 1e6, v >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : Math.round(v / 1e3) + 'K');
  }
  function values(d) {
    css(); if (!d || !d.club) return '';
    var H = {}; try { H = Y.loadJson(Y.careerKey(d, 'valhist'), {}) || {}; } catch (e) { H = {}; }
    var ms = Object.keys(H).filter(function (x) { return /^\d{4}-\d{2}$/.test(x); }).sort(), u = H._u || '';
    var lab = function (m) { return (+m.slice(5)) + '월'; };
    if (ms.length < 2) return '<div class="card ypl-vc"><p class="ypl-u0">' + (ms.length ? lab(ms[0]) + ' 몸값을 기록했어요. 다음 달부터 누가 오르고 내렸는지 보여요.' : '이번 달부터 기록해요. 다음 달부터 누가 오르고 내렸는지 보여요.') + '</p></div>';
    var to = ms[ms.length - 1], from = ms[Math.max(0, ms.length - 4)], A = H[from] || {}, B = H[to] || {}, today = dnum(d.gameDate);
    var sq = {}; (d.squad || []).forEach(function (p) { sq[clean(p.name)] = p; });
    var L = Object.keys(B).filter(function (n) { return A[n] > 0 && sq[n]; }).map(function (n) {
      var p = sq[n], ct = p.contract ? dnum(p.contract) : null, mo = ct != null && today != null ? (ct - today) / 30.4 : null;
      return { n: n, p: p, a: A[n], b: B[n], dv: (B[n] - A[n]) / A[n], mo: mo };
    });
    var up = L.filter(function (x) { return x.dv >= 0.1; }).sort(function (a, b) { return b.dv - a.dv; }).slice(0, 5), dn = L.filter(function (x) { return x.dv <= -0.1; }).sort(function (a, b) { return a.dv - b.dv; }).slice(0, 5);
    var hint = function (x) {
      if (x.dv > 0 && x.mo != null && x.mo <= 18) return '계약 ' + Math.max(1, Math.round(x.mo)) + '개월 · 재계약 먼저';
      if (x.dv < 0 && x.mo != null && x.mo <= 6) return '계약 ' + Math.max(1, Math.round(x.mo)) + '개월 남음';
      if (x.dv < 0 && (x.p.age || 0) >= 30) return x.p.age + '세 · 팔지 정할 때';
      if (x.dv < 0 && x.p.injured) return '부상 중';
      return '';
    };
    var row = function (x) { var good = x.dv > 0; return '<div class="ypl-vr" title="' + esc(x.p.name + ' · ' + lab(from) + ' ' + fmtV(x.a, u) + ' → ' + lab(to) + ' ' + fmtV(x.b, u)) + '"><b class="' + (good ? 'ypl-up' : 'ypl-dn') + '">' + (good ? '▲' : '▼') + '</b><span class="n">' + esc(last(x.p.name)) + ' <small>' + esc(x.p.pos || '') + ' · ' + (x.p.age || '?') + '세</small></span><span>' + fmtV(x.a, u) + ' → ' + fmtV(x.b, u) + '</span><b class="' + (good ? 'ypl-up' : 'ypl-dn') + '">' + (good ? '+' : '−') + Math.round(Math.abs(x.dv) * 100) + '%</b><small class="h">' + esc(hint(x)) + '</small></div>'; };
    var col = function (t, arr, none) { return '<div><h5>' + t + '</h5>' + (arr.length ? arr.map(row).join('') : '<p class="ypl-u0">' + none + '</p>') + '</div>'; };
    return '<div class="card ypl-vc"><p class="ypl-vs">' + lab(from) + ' → ' + lab(to) + ' 비교 · FM 몸값 기준 · 10% 넘게 바뀐 선수만</p><div class="ypl-vg">'
      + col('📈 많이 오른 선수', up, '10% 넘게 오른 선수가 없어요') + col('📉 많이 내린 선수', dn, '10% 넘게 내린 선수가 없어요') + '</div></div>';
  }

  // ═════ ② 시즌 사이 할 일 한 장 (6.0.3) ═════
  function offKey(d) { return 'yagobi.offs.' + (d.career || d.club || '') + '|' + (d.season || ''); }
  function offseason(d) {
    css(); if (!d || !d.club) return '';
    var today = dnum(d.gameDate), R = [], C = null; try { C = Y.dkCheck(d); } catch (e) { C = null; }
    var add = function (ic, t, sub, lv, go, tab) { R.push({ ic: ic, t: t, sub: sub, lv: lv, go: go, tab: tab || '' }); };
    // 명단 등록 (the fix thread's regInfo when this build has it: one calculator)
    var G = null; try { G = Y.regInfo ? Y.regInfo(d, true) : null; } catch (e) { G = null; }
    if (G) { var gs = []; if (G.hg != null) gs.push('홈그로운 ' + G.hg + '명' + (G.club != null ? ' (클럽 육성 ' + G.club + ')' : '')); if (G.fresh) gs.push('새 영입 ' + (G.fresh.length != null ? G.fresh.length : G.fresh) + '명'); add('🧾', '명단 등록' + (G.bad ? ' · 확인 필요' : ' 확인'), String(G.verdict || '').slice(0, 70) || gs.join(' · ') || 'FM 선수 등록 화면에서 확인하기', G.bad ? 'bad' : 'warn', 'squad'); }
    // 계약
    var exp = (d.squad || []).filter(function (p) { if (p.loanedIn || !p.contract) return false; var c = dnum(p.contract); return c != null && today != null && c - today <= 183 && c - today >= -1; }).sort(function (a, b) { return dnum(a.contract) - dnum(b.contract); });
    if (exp.length) add('📄', '계약 6개월 안에 끝나는 선수 ' + exp.length + '명', exp.slice(0, 4).map(function (p) { return last(p.name); }).join(' · ') + (exp.length > 4 ? ' 외' : '') + ' · 재계약 · 방출 정하기', exp.length >= 3 ? 'bad' : 'warn', 'desk', 'alert');
    // 구멍 (뎁스 차트와 같은 계산)
    if (C && C.rows) { var holes = C.rows.filter(function (r) { return r.st.length < r.need || !r.bk.filter(function (p) { return !p.injured; }).length; }).map(function (r) { return r.k; }); if (holes.length) add('🧱', '백업이 없는 자리 ' + holes.length + '곳', holes.join(' · ') + ' · 뎁스 차트에서 보기', holes.length >= 3 ? 'bad' : 'warn', 'desk', 'check'); }
    // 임대 보낸 선수
    // Real data (PC 12-05): loan details live on d.youth.players[] (onLoan · loanClub); market.loansOut is a count (a list in older builds).
    var seenLo = {}, lo = (d.squad || []).concat((d.youth && d.youth.players) || []).filter(function (p) { if (!p || !p.onLoan || !p.name || seenLo[p.name]) return false; seenLo[p.name] = 1; return true; }), lmv = (d.market || {}).loansOut, lm = typeof lmv === 'number' ? lmv : (lmv || []).length, nLo = Math.max(lo.length, lm || 0);
    if (nLo) add('🔁', '임대 보낸 선수 ' + nLo + '명', (lo.length ? lo.slice(0, 3).map(function (p) { return last(p.name) + (p.loanClub ? ' (' + p.loanClub + ')' : ''); }).join(' · ') + ' · ' : '') + '복귀 · 재임대 정하기', 'good', 'desk', 'loan');
    // 부상
    var inj = (d.injuries || []).filter(function (x) { return x && x.player && (+x.days || 0) > 0; }).sort(function (a, b) { return b.days - a.days; });
    if (inj.length) add('🩹', '부상 ' + inj.length + '명', inj.slice(0, 3).map(function (x) { return last(x.player) + ' ' + (x.days >= 28 ? Math.round(x.days / 7) + '주' : x.days + '일'); }).join(' · '), inj.some(function (x) { return x.days >= 28; }) ? 'warn' : 'good', 'squad');
    // 유스 인테이크
    var yi = d.youth && d.youth.intakeDays; if (yi != null && yi >= 0 && yi <= 120) add('🌱', '유스 인테이크 D-' + yi, '새 유스가 들어오는 날 · 아카데미에서 미리 보기', 'good', 'youth');
    // 이적시장 (FM's window, same as 스쿼드 플랜)
    var w = null; try { w = Y.dkWindow ? Y.dkWindow(d) : null; } catch (e) { w = null; } var dl = null; try { dl = Y.deadlineOf ? Y.deadlineOf(d) : null; } catch (e) { }
    if (w) add('⏳', w.open ? w.n + ' 마감 D-' + Math.max(0, w.days) : w.n + ' 열리기까지 D-' + w.days, dl ? '위 데드라인 카드에서 마지막 이적 소식' : w.open ? '구멍 난 자리부터 채우기' : '영입 명단 미리 만들기', w.open && w.days <= 7 ? 'warn' : 'good', 'scout');
    if (!R.length) return '';
    var fold = false; try { fold = localStorage.getItem(offKey(d)) === '1'; } catch (e) { }
    var nb = R.filter(function (r) { return r.lv === 'bad'; }).length;
    var head = '<h3>🧾 시즌 사이 할 일<small>' + esc(d.season || '') + ' · 새 시즌 전에 FM 여기저기 흩어진 일을 한 장에 · ' + R.length + '가지' + (nb ? ' · 급한 것 ' + nb : '') + '</small><button type="button" class="ghost sm ypl-of" data-yploff="1">' + (fold ? '펼치기' : '접기') + '</button></h3>';
    if (fold) return '<div class="card ypl-off is-fold" id="ypl-off">' + head + '</div>';
    return '<div class="card ypl-off" id="ypl-off">' + head + '<div class="ypl-ol">' + R.map(function (r) { return '<div class="ypl-or ' + r.lv + '"><span class="e">' + r.ic + '</span><span class="t"><b>' + esc(r.t) + '</b><small>' + esc(r.sub) + '</small></span><button type="button" class="ghost sm" data-yplgo="' + r.go + '"' + (r.tab ? ' data-ypltab="' + r.tab + '"' : '') + '>보기 →</button></div>'; }).join('') + '</div></div>';
  }

  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var w = t.closest('[data-yplwi]'); if (w) { var k = w.getAttribute('data-yplwi'), r = w.getAttribute('data-r'); WI.pick[k] = WI.pick[k] === r ? '' : r; wiPaint(); return; }
    if (t.closest('[data-yplwireset]')) { WI.pick = {}; wiPaint(); return; }
    if (t.closest('[data-yploff]')) { var dd = Y.state && Y.state.data; if (dd) { var k2 = offKey(dd), f = false; try { f = localStorage.getItem(k2) === '1'; localStorage.setItem(k2, f ? '0' : '1'); } catch (er) { } var el = $('ypl-off'); if (el) { var w2 = document.createElement('div'); w2.innerHTML = offseason(dd); if (w2.firstChild) el.replaceWith(w2.firstChild); } } return; }
    var g = t.closest('[data-yplgo]'); if (g) { var tb = g.getAttribute('data-ypltab'); try { if (tb && Y.state) Y.state.dkTab = tb; (Y.navGo || Y.go)(g.getAttribute('data-yplgo')); } catch (er) { } }
  });

  Y.mods = Y.mods || {};
  Y.mods.plus = { depth: depth, whatif: whatif, usual: usual, values: values, offseason: offseason, _wi: WI };
})();
