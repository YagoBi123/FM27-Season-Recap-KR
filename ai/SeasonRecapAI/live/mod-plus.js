/* 야고비 6 · 더하기 묶음 (plus-v1 → 6.0.0 port 12-09: 뎁스 차트 · 만약에 · 평소 대비; 몸값 오르내림 (DLL valueRaw) dropped, 시즌 사이 할 일 folded into 다음 시즌 준비),
 *  first written as plus-v1 ( jacob 2026-12-05 23:11 KST "추천해주는것들 더 다듬어서 완벽하게 추가해줘")
 * Lazy: loaded by modPiece only when one of its three places is drawn. Nothing here writes to FM; numbers come from the
 * calculators 야고비 already has (dkCheck · simulate · perfAll), so no second answer to the same question.
 *  ① 뎁스 차트 (선수단 › 스쿼드 플랜 · 계약 › 🩺 스쿼드 진단): 포지션마다 주전 → 백업 → 3번째, 구멍 · 부상 · 노장 · 계약 끝 표시.
 *     Same rows as 포지션별 진단 (dkCheck): starters = most minutes for the most-used formation's slots.
 *  ③ 만약에 계산기 (시즌 데이터 › 시즌 전망): 다음 리그 경기(최대 6)를 승 · 무 · 패로 골라 보면 예상 순위 · 기대 승점 · 목표 확률이 바뀐다.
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
      '.ypl-dp>em{font-style:normal;font-weight:900;font-size:13px;color:var(--ink)}.ypl-dp>em small{display:block;font-size:12px;font-weight:600;color:var(--muted);line-height:1.25}',
      '.ypl-chs{display:flex;flex-wrap:wrap;gap:5px}.ypl-ch{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 8px;border-radius:7px;border:1px solid var(--line);background:var(--soft,rgba(255,255,255,.04));font-size:12.5px;white-space:nowrap;cursor:default}',
      '.ypl-ch.st{border-color:color-mix(in srgb,var(--ink) 45%,var(--line));border-width:1.5px;font-weight:800}.ypl-ch u{text-decoration:none;font-weight:800;color:var(--ink);font-variant-numeric:tabular-nums}.ypl-ch i{font-style:normal;font-size:12px;font-weight:800;padding:0 4px;border-radius:4px}',
      '.ypl-ch.out{border-style:dotted;background:transparent}.ypl-ch.gap{border:1.5px dashed var(--uic1_13_2, #ef4444);color:var(--uic1_13_2, #ef4444);font-weight:900;background:transparent}',
      '.ypl-t-inj{color:var(--uic1_13_2, #ef4444);background:rgba(var(--uic1_13_2r, 239, 68, 68), .28)}.ypl-t-old{color:var(--uic2_15_2, #f59e0b);background:rgba(var(--uic2_15_2r, 245, 158, 11), .28)}.ypl-t-yng{color:var(--uic5_14_2, #22c55e);background:rgba(var(--uic5_14_2r, 34, 197, 94), .28)}.ypl-t-ct{color:var(--uic3_16_2, #eab308);background:rgba(var(--uic3_16_2r, 234, 179, 8), .28)}.ypl-t-new{color:var(--uic8_14_1, #60a5fa);background:rgba(var(--uic8_14_1r, 96, 165, 250), .3)}',
      'html[data-theme="light"] .ypl-t-old{color:var(--uic2_11_1, #b45309)}html[data-theme="light"] .ypl-t-ct{color:var(--uic2_11_1, #a16207)}html[data-theme="light"] .ypl-t-yng{color:var(--uic5_11_1, #15803d)}html[data-theme="light"] .ypl-t-new{color:var(--uic9_10_2, #1d4ed8)}html[data-theme="light"] .ypl-t-inj,html[data-theme="light"] .ypl-ch.gap{color:var(--uic1_10_2, #b91c1c)}',
      '.ypl-ch i[class^="ypl-t-"],.ypl-key i[class^="ypl-t-"]{color:var(--ink)!important}',
      '.ypl-dp>.dk-tag{min-width:0}.ypl-why{grid-column:2/-1;font-size:12px;color:var(--muted);margin-top:-2px}',
      '.ypl-ft{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;padding:9px 12px;border-radius:9px;background:var(--soft,rgba(255,255,255,.04));font-size:12.5px}.ypl-ft b{color:var(--ink)}.ypl-ft button{margin-left:auto}',
      '.ypl-key{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--muted);margin:2px 0 8px}.ypl-key i{font-style:normal;font-weight:800;padding:0 4px;border-radius:4px}',
      '.ypl-old summary{cursor:pointer;font-size:12.5px;font-weight:800;color:var(--muted);margin-top:10px}',
      // ③ what-if
      '.ypl-wi{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px}@media (max-width:1100px){.ypl-wi{grid-template-columns:1fr}}',
      '.ypl-wr{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);font-size:13px}.ypl-wr small{color:var(--muted);font-size:12px}.ypl-wr b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ypl-seg{display:flex;gap:4px}.ypl-seg button{width:38px;height:28px;border-radius:7px;border:1px solid var(--line);background:transparent;color:var(--muted);font-weight:900;font-size:12.5px;cursor:pointer}',
      '.ypl-seg button.on[data-r="W"]{background:var(--uic5_11_1, #15803d);border-color:var(--uic5_11_1, #15803d);color:#fff}.ypl-seg button.on[data-r="D"]{background:var(--uin22, #64748b);border-color:var(--uin22, #64748b);color:#fff}.ypl-seg button.on[data-r="L"]{background:var(--uic1_12_2, #dc2626);border-color:var(--uic1_12_2, #dc2626);color:#fff}',
      '.ypl-res{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-content:start}.ypl-k{padding:10px 12px;border-radius:9px;background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line)}.ypl-k small{display:block;font-size:12px;color:var(--muted)}.ypl-k b{font-size:22px;font-weight:900;font-variant-numeric:tabular-nums}.ypl-k em{font-style:normal;font-size:12px;font-weight:800;margin-left:6px}',
      '.ypl-mut{color:var(--muted)}.ypl-up{color:var(--uic5_11_1, #15803d)}.ypl-dn{color:var(--uic1_12_2, #dc2626)}html:not([data-theme="light"]) .ypl-up{color:var(--uic5_16_2, #4ade80)}html:not([data-theme="light"]) .ypl-dn{color:var(--uic1_14_2, #f87171)}',
      '.ypl-zs{grid-column:1/-1;display:flex;flex-direction:column;gap:5px}.ypl-z{display:grid;grid-template-columns:110px minmax(0,1fr) 92px;align-items:center;gap:8px;font-size:12.5px}.ypl-z .bar{height:8px;border-radius:4px;background:var(--line);overflow:hidden;position:relative}.ypl-z .bar i{position:absolute;left:0;top:0;bottom:0;background:var(--acc);border-radius:4px}.ypl-z .bar s{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--ink);opacity:.55}.ypl-z b{text-align:right;font-variant-numeric:tabular-nums}',
      '.ypl-acts{display:flex;gap:6px;align-items:center;margin-top:8px;font-size:12px;color:var(--muted)}.ypl-acts button{margin-left:auto;white-space:nowrap;flex:none}',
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
      var tip = (p.name || '') + ' · ' + (p.age || '?') + '세 · ' + (p.apps || 0) + '경기 ' + (p.minutes>0 || !p.apps && p.minutes===0 ? p.minutes+'분' : '시간 미확인') + (p.rating ? ' · 시즌 평점 ' + num(p.rating, 2) : '');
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
    var key = '<div class="ypl-key"><span>진한 테두리 = 주전 · 등록 선발 우선, 이후 출전 시간 순</span><span>숫자 = 시즌 평점</span><span><i class="ypl-t-inj">부상</i> <i class="ypl-t-ct">계약</i> 6개월 이하 <i class="ypl-t-old">31세+</i> <i class="ypl-t-yng">20세−</i> <i class="ypl-t-new">새 영입</i></span></div>';
    var ft = holes.length ? '<div class="ypl-ft">🔎 <span>보강이 필요한 자리 <b>' + holes.map(function (k) { return esc(k); }).join(' · ') + '</b></span><button type="button" class="ghost sm" data-yplgo="scout">영입 센터에서 찾기 →</button></div>'
      : '<div class="ypl-ft">✅ <span>모든 자리에 뛸 수 있는 백업이 있어요</span></div>';
    return '<div class="card ypl-card"><h3>🧱 뎁스 차트<small>포지션마다 주전 → 백업 → 3번째 · 가장 많이 쓴 포메이션 기준 · 점수 목록과 같은 계산</small></h3>' + key + html + ft + '</div>';
  }

  // ═════ ③ 만약에 계산기 ═════
  var WI = { pick: {}, key: '', res: null, base: null, t: 0 };
  function leagueNext(d) {
    var mine = (d.table || []).filter(function (r) { return r.mine; })[0]; if (!mine) return [];
    var teams = new Set(d.table.map(r => String(r.team).trim()));
    return d.next.filter(g => g && g.opp && teams.has(String(g.opp).trim()) && g.league !== false &&
      !g.friendly && !g.playoff && !g.playOff && !/플레이오프|승강전|play[ -]?off/i.test([g.comp,g.stage].join(' ')) &&
      !/컵|cup|트로피|trophy|챔피언스|유로파|컨퍼런스|친선|friendly/i.test(g.comp || '') &&
      (!d.gameDate || String(g.date).slice(0,10) >= String(d.gameDate).slice(0,10)))
      .slice(0, d.status?.remaining === 6 ? 6 : 5);
  }
  function gid(g) { return String(g.date || '').slice(0, 10) + '|' + g.opp; }
  function runWI(d, fx) {
    var picks = fx.map(function (g) { return WI.pick[gid(g)] || ''; });
    var t = (d.table || []).map(function (x) { var y = {}; for (var q in x) y[q] = x[q]; return y; }), byT = new Map(t.map(x => [String(x.team).trim(),x]));
    var me = t.filter(function (x) { return x.mine; })[0], used = 0;
    fx.forEach(function (g, i) {
      var r = picks[i]; if (!r) return; var o = byT.get(String(g.opp).trim()); if (!o || !me) return; used++;
      var gf = r === 'W' ? 1 : 0, ga = r === 'L' ? 1 : 0;
      [[me, gf, ga, r === 'W' ? 3 : r === 'D' ? 1 : 0, r], [o, ga, gf, r === 'L' ? 3 : r === 'D' ? 1 : 0, r === 'W' ? 'L' : r === 'L' ? 'W' : 'D']].forEach(function (z) {
        var x = z[0]; x.played = (+x.played || 0) + 1; x.gf = (+x.gf || 0) + z[1]; x.ga = (+x.ga || 0) + z[2]; x.gd = (+x.gd || 0) + z[1] - z[2]; x.points = (+x.points || 0) + z[3];
        x.won = (+x.won || 0) + (z[4] === 'W' ? 1 : 0); x.drawn = (+x.drawn || 0) + (z[4] === 'D' ? 1 : 0); x.lost = (+x.lost || 0) + (z[4] === 'L' ? 1 : 0);
      });
    });
    var st = {}; for (var q in d.status || {}) st[q] = d.status[q]; if (st.remaining != null) st.remaining = Math.max(0, (+st.remaining || 0) - used);
    // the other teams' games in those rounds still count from the table: the season length (played + remaining) is the same for everyone
    // No pick = the page's own forecast (getSim, 10000 runs): same numbers as 시즌 전망 above (one calculator). Picks run the same simulation at the same size, so the difference is only the picks.
    // fable-delta ④: only the next match picked = the shared whatIf (same number as 매치센터 · 홈 '이기면')
    if (used === 1 && picks[0] && fx[0] && IN().whatIf) { var w1 = null; try { w1 = IN().whatIf(d, byT.get(String(fx[0].opp).trim()).team, !!fx[0].home, picks[0]); } catch (e) { w1 = null; } if (w1) return { me: w1, used: 1, pts: me ? me.points : null, runs: 3000 }; }
    var sim = null; try { sim = !used && IN().getSim ? IN().getSim(d) : IN().simulate({ table: t, chart: d.chart, status: st, season: d.season }, 10000); } catch (e) { sim = null; }
    return { me: (sim || []).filter(function (x) { return x.mine; })[0] || null, used: used, pts: me ? me.points : null, runs: 10000 };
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
    WI.race = '';
    if (d.seasonComplete || d.phase === 'review' || (d.status?.remaining === 0 && d.status.played > 0)) {
      WI.key = ''; WI.pick = {}; WI.res = WI.pin = null;
      return '<p class="ypl-u0">우리 팀의 리그 일정이 끝났어요. 데이터 랩에서 최종 승점을 확인해 보세요.</p>';
    }
    if (!Array.isArray(d.table) || !d.table.length || d.table.some(r => !r || !r.team) || !Array.isArray(d.next)) {
      WI.key = ''; WI.pick = {}; WI.res = WI.pin = null;
      return '<p class="ypl-u0">순위표와 잔여 일정을 확인한 뒤 계산할 수 있어요.</p>';
    }
    var fx = leagueNext(d);
    if (!fx.length) {
      WI.key = ''; WI.pick = {}; WI.res = WI.pin = null;
      return '<p class="ypl-u0">남은 리그 대진이 아직 보이지 않아요. 일정과 상대가 확인되면 결과를 고를 수 있어요.</p>';
    }
    var key = JSON.stringify([d.career, d.club, d.season, !!d.archive, d.status && d.status.remaining, fx.map(gid), d.table.map(function (r) { return [r.team, r.played, r.points, r.mine, r.zone, r.gf, r.ga]; })]);
    if (WI.key !== key) { WI.key = key; WI.pin = null; WI.why = false; WI.pick = {}; WI.base = runWI(d, fx).me; WI.res = null; }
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
    var acts = '<div class="ypl-acts"><span>' + (anyPick && !R ? '이 가정의 예상 순위를 계산할 수 없어요.' + (WI.split && B ? ' 위 전망은 선택 전 기준이에요.' : '') :
      anyPick ? '고른 ' + WI.res.used + '경기를 반영해 나머지를 ' + WI.res.runs.toLocaleString('ko-KR') + '번 계산했어요. 세로 줄은 선택 전 값이에요.' :
      '승·무·패를 골라 보세요. 나머지 경기는 지금 전력으로 계산해요.') + '</span>' + (anyPick ? '<button type="button" class="ghost sm" data-yplwireset="1">처음으로</button>' : '') + '</div>';
    var race = ''; // 7.1 · Load the points comparison only on the season run-in.
    if (!/^(preseason|pre)$/.test(d.phase) && d.status && Number.isInteger(d.status.remaining) && d.status.remaining <= 6) {
      if (Y.mods.race?.html) race = Y.mods.race.html(d, WI, fx);
      else if (WI.failed) race = '<div class="d8r" role="status">승점 계산을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요. <button type="button" data-r71="retry">다시 시도</button></div>';
      else if (!WI.loading) {
        WI.loading = true;
        var ready = function () {
          WI.loading = false;
          WI.failed = !Y.mods.race?.html;
          wiPaint(WI.retry ? WI.failed ? 'retry' : 'why' : '');
          WI.retry = false;
        };
        Y.loadMod('race', ready, ready);
      }
    }
    if (WI.split) { WI.race = race ? '<div class="card ypl-racec">' + race + '</div>' : ''; return '<div class="ypl-wi ypl-wi1"><div>' + rows + acts + '</div></div>'; }   // outlook-v1: results show in 우리 팀 시즌 전망 above, 경우의 수 in its own slot below
    return '<div class="ypl-wi"><div>' + rows + acts + '</div>' + res + '</div>' + race;
  }
  // outlook-v1: one calculator on 시즌 전망 (6) — the picks repaint 우리 팀 시즌 전망's bars (app.js predMeSync) instead of a second set here
  function wiSync() {
    if (!WI.split) return; var rc = $('ypl-race'); if (rc && rc._h !== (WI.race || '')) { rc.innerHTML = WI.race || ''; rc._h = WI.race || ''; }
    var any = false; for (var k in WI.pick) if (WI.pick[k]) any = true;
    try { if (IN().predMeSync && WI.res && (WI.res.me || WI.base)) IN().predMeSync(WI.res.me || WI.base, any && WI.res.me ? WI.base : null); } catch (e) { }
  }
  function whatif(d, split) {
    css(); if (!d || !d.table || !d.table.length) return '';
    WI.split = !!split;
    // After 데이터 랩 has already loaded race, plus may still be a late modPiece.
    if (WI.split) queueMicrotask(() => { if ($('ypl-wib') && $('ypl-race')?._h !== WI.race) wiSync(); });
    return '<div class="card ypl-wicard' + (split ? ' ypl-wis' : '') + '" id="ypl-wi"><h3>🎚 만약에 계산기<small>' + (split ? '다음 리그 경기 결과를 고르면 위 시즌 전망이 바로 바뀌어요 · 게임에는 아무것도 안 보내요' : '다음 리그 경기 결과를 골라 보면 순위 · 승점 · 목표 확률이 바로 바뀌어요 · 게임에는 아무것도 안 보내요') + '</small></h3><div id="ypl-wib">' + wiBody(d) + '</div></div>';
  }
  function wiPaint(focus) {
    var b = $('ypl-wib'), d = Y.state && Y.state.data;
    if (!b || !d) return;
    clearTimeout(WI.t);
    WI.t = setTimeout(function () {
      if (b !== $('ypl-wib')) return;
      b.innerHTML = wiBody(d); wiSync();
      var btn = focus === 'pin' || focus === 'why' || focus === 'retry' ? document.querySelector('[data-r71="' + focus + '"]') :
        focus === 'reset' ? b.querySelector('[data-yplwi]') :
        focus?.key ? Array.from(b.querySelectorAll('[data-yplwi]')).find(x => x.dataset.yplwi === focus.key && x.dataset.r === focus.result) : null;
      if (btn) btn.focus({ preventScroll: true });
    }, 0);
  }

  // ═════ ⑤ 평소 대비 ═════
  function usual(d, r, mh) {
    css(); if (!d || !r) return '';
    // fable-delta ③: the same 평소 as the report's ▲▼ column (caUsual: other recent matches, 3+ games), so one page shows one number
    var men = (mh ? r.hMen : r.aMen) || [], U = null; try { U = Y.caUsual ? Y.caUsual(d, r) : null; } catch (e) { U = null; } U = U || {};
    var L = men.filter(function (p) { return p && p.name && +p.rating > 0; }).map(function (p) {
      var avg = U[clean(p.name)];
      return avg == null ? null : { n: p.name, r: +p.rating, avg: avg, dv: +p.rating - avg };
    }).filter(Boolean);
    if (L.length < 3) return '<div class="ypl-us"><p class="ypl-u0" style="grid-column:1/-1">평소 대비는 선수마다 경기가 3번 이상 쌓이면 보여요.</p></div>';
    var up = L.filter(function (x) { return x.dv >= 0.3; }).sort(function (a, b) { return b.dv - a.dv; }).slice(0, 3), dn = L.filter(function (x) { return x.dv <= -0.3; }).sort(function (a, b) { return a.dv - b.dv; }).slice(0, 3);
    if (!up.length && !dn.length) return '<div class="ypl-us"><p class="ypl-u0" style="grid-column:1/-1">📊 평소 대비 · 이 경기는 모두 평소와 비슷했어요 (±0.3 안)</p></div>';
    var row = function (x) { return '<div class="ypl-u" title="' + esc(x.n) + ' · 이 경기 ' + num(x.r, 1) + ' · 평소 ' + num(x.avg, 2) + ' (최근 다른 경기 평균)"><span>' + esc(last(x.n)) + '</span><u>' + num(x.r, 1) + '</u><b class="' + (x.dv > 0 ? 'ypl-up' : 'ypl-dn') + '">' + (x.dv > 0 ? '+' : '−') + num(Math.abs(x.dv), 1) + '</b></div>'; };
    return '<div class="ypl-us"><p class="ypl-u0 ypl-uh">📊 평소 대비 요약 · 비서 리포트 ▲▼ 칸과 같은 기준, 차이가 큰 3명씩</p><div><h5>📈 평소보다 잘한 선수</h5>' + (up.length ? up.map(row).join('') : '<p class="ypl-u0">평소보다 0.3 넘게 높은 선수가 없어요</p>') + '</div><div><h5>📉 평소보다 아쉬운 선수</h5>' + (dn.length ? dn.map(row).join('') : '<p class="ypl-u0">평소보다 0.3 넘게 낮은 선수가 없어요</p>') + '</div></div>';
  }


  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var w = t.closest('[data-yplwi]'); if (w) { var k = w.getAttribute('data-yplwi'), r = w.getAttribute('data-r'); WI.pick[k] = WI.pick[k] === r ? '' : r; wiPaint({key:k,result:r}); return; }
    if (t.closest('[data-yplwireset]')) { WI.pick = {}; WI.pin = null; WI.why = false; wiPaint('reset'); return; }
    var act = t.closest('[data-r71]');
    if (act) {
      var op = act.getAttribute('data-r71');
      if (op === 'pin') WI.pin = WI.pin ? null : Object.assign({}, WI.pick);
      else if (op === 'why') WI.why = !WI.why;
      else if (op === 'retry') { WI.retry = true; WI.failed = false; }
      else return;
      wiPaint(op); return;
    }
    var g = t.closest('[data-yplgo]'); if (g) { var tb = g.getAttribute('data-ypltab'); try { if (tb && Y.state) Y.state.dkTab = tb; (Y.navGo || Y.go)(g.getAttribute('data-yplgo')); } catch (er) { } }
  });

  Y.mods = Y.mods || {};
  Y.mods.plus = { depth: depth, whatif: whatif, wiSync: wiSync, usual: usual, _wi: WI };
})();
