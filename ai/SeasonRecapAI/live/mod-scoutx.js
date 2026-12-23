/* Yagobi — 스카우팅 2차 (v5.24, 화면 점검 T1 · S1–S5). Loaded on the scouting screen's first draw and on a 🔁 click.
   T1 🔗 내 전술로 스카우팅: the tactic lab's current tactic (careerKey 'tactic'.cur) as a formation; its in/out-of-possession
        roles score the candidates (the lab's own formula: IP fit × 설정 % + OOP fit × rest, minus an out-of-position cost).
   S1 🔦 1순위 후보 vs 지금 주전: mirrored bars of the role's key visible attributes.
   S2 💷 가성비 지도: score × value midpoint, the transfer budget as a line. Fixed width (≤ 560 px), never stretched.
   S3 ⏳ 영입 타이밍: candidates' contract end / pre-contract window (추정) beside our own players running out, month by month.
   S4 🌱 사 올까, 키울까: each weak spot's top candidate against our best academy player, the youth carried on at his recent
        visible growth (추정). No hidden attributes, no PA.
   S5 🔁 대체 후보: a small popover from the squad table (on click only).
   Everything is computed when the screen draws or on a click; nothing runs on the live tick. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;

  var CSS = '.sx-labi{background:var(--uic10_11_2, #7c3aed)!important;color:#fff!important}'
    + '.sx-ban{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:8px 0;padding:7px 10px;border-radius:8px;background:rgba(var(--uic10_11_2r, 124, 58, 237), .13);border:1px solid rgba(var(--uic10_11_2r, 124, 58, 237), .45);font-size:12.5px}'
    + '.sx-ban b{font-weight:800}.sx-ban small{color:var(--muted);font-size:12px}.sx-ban em{margin-left:auto;font-style:normal;font-size:11.5px;padding:2px 7px;border-radius:6px;background:rgba(var(--uic10_11_2r, 124, 58, 237), .25)}'
    + '.sx-roles{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.sx-roles span{font-size:12px;font-weight:700;padding:3px 8px;border-radius:6px;border:1px solid var(--line)}.sx-roles span.ip{background:var(--uic10_11_2, #7c3aed);border-color:var(--uic10_11_2, #7c3aed);color:#fff}.sx-roles small{color:var(--muted);font-size:11.5px}'
    + '.sx-top{display:flex;align-items:center;gap:10px;margin-bottom:8px}.sx-top .nm{min-width:0}.sx-top .nm b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sx-top .nm small{color:var(--muted);font-size:12px}'
    + '.sx-top .vs{margin-left:auto;display:flex;align-items:center;gap:8px;font-weight:900;font-size:24px}.sx-top .vs i{font-style:normal;font-size:12px;color:var(--muted);font-weight:600}.sx-top .vs .b{color:var(--muted)}.sx-top .r{text-align:right}'
    + '.sx-mr{display:grid;grid-template-columns:26px minmax(0,1fr) 84px minmax(0,1fr) 26px;align-items:center;gap:6px;margin:4px 0;font-size:12.5px}.sx-mr b{text-align:right;font-variant-numeric:tabular-nums}.sx-mr b+div+span+div+b{text-align:left}'
    + '.sx-mr span{text-align:center;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sx-mr .l{display:flex;justify-content:flex-end}.sx-mr i{display:block;height:7px;border-radius:4px}'
    + '.sx-mr .up{color:var(--uic5_14_2, #22c55e)}.sx-mr .dn{color:var(--uic1_13_2, #ef4444)}'
    + '.sx-ft{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}.sx-ft div{border:1px solid var(--line);border-radius:8px;padding:6px 8px;min-width:0}.sx-ft small{display:block;color:var(--muted);font-size:11.5px}.sx-ft b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}'
    + '.sx-note{color:var(--muted);font-size:11.5px;margin:6px 0 0}'
    + '.sx-vm{display:grid;grid-template-columns:minmax(0,560px) minmax(0,220px);gap:12px;align-items:start}.sx-vm svg{width:100%;max-width:560px;height:auto;display:block}.sx-vm text{font-size:10.5px;fill:var(--muted)}.sx-vm .lb{fill:currentColor;font-weight:800;font-size:11px}'
    + '@container sccard (max-width:640px){.sx-vm{grid-template-columns:minmax(0,1fr)}}@media(max-width:1500px){.sx-vm{grid-template-columns:minmax(0,1fr)}}'
    + '.sx-top3 div{display:flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:8px;padding:5px 8px;margin-bottom:5px;font-size:12.5px;white-space:nowrap;min-width:0}.sx-top3 span.n{overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}.sx-top3 em{font-style:normal;font-size:11px;padding:1px 6px;border-radius:5px;background:rgba(var(--uin24r, 127, 127, 127), .18)}'
    + '.sx-lg{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11.5px;color:var(--muted);margin-top:4px}.sx-lg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px;vertical-align:middle}'
    + '.sx-tm{display:grid;gap:2px;max-width:640px;align-items:center;font-size:11.5px}.sx-tm .h{color:var(--muted);text-align:center;white-space:nowrap}.sx-tm .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700;padding-right:6px}.sx-tm .n small{color:var(--muted);font-weight:600}.sx-tm .n.me{color:var(--uic1_13_2, #ef4444)}'
    + '.sx-tm .c{height:15px;border-radius:3px;background:rgba(var(--uin24r, 127, 127, 127), .1)}.sx-tm .c.pc{background:var(--uic3_16_1, #f0b23c)}.sx-tm .c.fr{background:var(--uic5_14_2, #22c55e)}.sx-tm .c.ex{background:rgba(var(--uic1_13_2r, 239, 68, 68), .65)}.sx-tm .c.win{box-shadow:inset 0 -2px 0 var(--uic9_12_2, #3b82f6)}'
    + '.sx-tip{margin-top:8px;border-left:3px solid var(--uic5_14_2, #22c55e);padding:6px 9px;border-radius:6px;background:rgba(var(--uic5_14_2r, 34, 197, 94), .08);font-size:12.5px}'
    + '.sx-yb{display:grid;grid-template-columns:96px minmax(0,1fr) minmax(0,1fr) 86px;gap:6px;align-items:center;margin:5px 0;font-size:12.5px}.sx-yb>div{border:1px solid var(--line);border-radius:8px;padding:5px 8px;min-width:0}.sx-yb>div b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}.sx-yb>div small{color:var(--muted);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}'
    + '.sx-yb .vd{text-align:center;font-weight:800;font-size:12px;border-radius:7px;padding:4px 6px;border:0}.sx-yb .vd.buy{background:var(--uic9_12_2, #3b82f6);color:#fff}.sx-yb .vd.grow{background:var(--uic5_13_2, #16a34a);color:#fff}.sx-yb .vd.both{background:var(--uic2_13_1, #d97706);color:#fff}'
    + '@media(max-width:1500px){.sx-yb{grid-template-columns:80px minmax(0,1fr) minmax(0,1fr)}.sx-yb .vd{grid-column:1/-1}}'
    + '.sx-pop{position:absolute;z-index:60;width:min(440px,92vw);background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 12px;box-shadow:0 12px 32px rgba(0,0,0,.45);font-size:12.5px}'
    + '.sx-pop h4{margin:0 0 6px;font-size:13.5px;display:flex;gap:8px;align-items:center}.sx-pop h4 small{color:var(--muted);font-weight:600;font-size:11.5px}.sx-pop h4 button{margin-left:auto}'
    + '.sx-pr{display:flex;align-items:center;gap:7px;border:1px solid var(--line);border-radius:8px;padding:5px 8px;margin:4px 0;cursor:pointer}.sx-pr:hover{border-color:var(--acc)}.sx-pr .n{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sx-pr .n small{color:var(--muted)}.sx-pr b{font-variant-numeric:tabular-nums}'
    + '.sx-pop .hint{margin-top:6px;color:var(--muted);font-size:11.5px}.sx-pop .hint b{color:inherit}';
  if (!document.getElementById('sx-css')) { var st = document.createElement('style'); st.id = 'sx-css'; st.textContent = CSS; document.head.appendChild(st); }

  // ── T1: the tactic lab's tactic ──
  // A lab slot id (D_L, AM_C, …) as the scouting spot it stands for. Same map as mod-tactic.js dkOfSlot.
  function dkOf(id) { var p = String(id || '').split('_'), r = p[0], l = p[1] || 'C', side = l === 'L' ? 'L' : l === 'R' ? 'R' : ''; if (r === 'GK') return 'GK'; if (r === 'ST') return 'ST'; if (r === 'D') return side ? side + 'B' : 'CB'; if (r === 'DM') return side ? side + 'B' : 'CDM'; if (r === 'M') return side ? side + 'W' : 'CM'; if (r === 'AM') return side ? side + 'W' : 'CAM'; return null; }
  var NAT = { GK: ['GK'], LB: ['FB', 'W'], RB: ['FB', 'W'], CB: ['CB'], CDM: ['DM', 'CM'], CM: ['CM', 'DM', 'AM'], CAM: ['AM', 'CM'], LW: ['W', 'AM'], RW: ['W', 'AM'], ST: ['ST'] };
  var AB_FIX = { n_fbip: 'FB', n_wbip: 'WB', n_dmip: 'DM', n_cmip: 'CM', n_wmip: 'WM', n_amip: 'AM', n_wgip: 'W', n_cfip: 'CF', n_wg: 'W', n_twg: 'TW', n_wowg: 'WOW' };
  function ab(k) { return AB_FIX[k] || (Y.SC_ROLES[k] ? String(k).replace(/^n_/, '').toUpperCase() : ''); }
  // sc-lab-pair-v1 (jacob 12-11: board showed FM24-looking CF/IF/SS/B2B while FM27 shows pairs): the lab's own FM27 abbreviations,
  // in-possession / out-of-possession like FM's tactics screen (e.g. CHF/TAM)
  function tab(k) { var T = Y.mods.tactic; return T && T.roleAb ? T.roleAb(k) : ab(k); }
  function pairAb(s) { return s ? tab(s.ip) + (s.oop && s.oop !== s.ip ? '/' + tab(s.oop) : '') : ''; }
  function roleName(k) { var r = Y.SC_ROLES[k]; return r ? String(r[0]).replace(/\s*\((공격|수비) 시\)/, '') : k; }
  function fitRole(pl, rk) { var f = Y.scRoleFit ? Y.scRoleFit(pl, rk) : null; return f && f.cov >= 0.4 ? f.fit : null; }
  function labCur(d) { try { var s = Y.loadJson(Y.careerKey(d, 'tactic'), null), T = Y.mods.tactic; if (!(s && s.cur) && T && T.cur) s = { cur: T.cur(d) }; return s && s.cur && s.cur.roles ? s.cur : null; } catch (e) { return null; } }
  var LABC = { k: '', v: null };
  function lab(d) {
    var t = labCur(d); if (!t) return null;
    var sig = JSON.stringify(t.roles) + t.form; if (LABC.k === sig && LABC.v) return LABC.v;
    var by = {}; Object.keys(t.roles).forEach(function (id) { var k = dkOf(id); if (!k) return; (by[k] = by[k] || []).push({ id: id, ip: t.roles[id].ip, oop: t.roles[id].oop }); });
    Object.keys(by).forEach(function (k) { by[k].sort(function (a, b) { return /_R/.test(a.id) - /_R/.test(b.id); }); });
    var w = 60; try { w = +(Y.tacCfg ? Y.tacCfg().fit : 60) || 60; } catch (e) { }
    var cache = {};
    var api = {
      ip: function (k) { var s = (by[k] || [])[0]; return s ? s.ip : null; },
      ab: function (k, i) { var s = (by[k] || [])[i || 0] || (by[k] || [])[0]; return pairAb(s); },
      fit: function (k, pl) {
        var s = (by[k] || [])[0]; if (!s || !pl) return null;
        var ck = k + '|' + pl.key; if (ck in cache) return cache[ck];
        if ((k === 'GK') !== (pl.groups.indexOf('GK') >= 0)) return (cache[ck] = null);
        var a = fitRole(pl, s.ip), b = fitRole(pl, s.oop); if (a == null && b == null) return (cache[ck] = null);
        var f = a != null && b != null ? a * w / 100 + b * (1 - w / 100) : a != null ? a : b, nat = NAT[k] || [], gi = -1;
        pl.groups.forEach(function (g) { var i = nat.indexOf(g); if (i >= 0 && (gi < 0 || i < gi)) gi = i; });
        var pen = gi === 0 ? 0 : gi > 0 ? 3 : 14;
        return (cache[ck] = { f: Math.max(0, f - pen), fit: Math.max(0, f - pen), ip: a, oop: b, pen: pen });
      },
      banner: function () { return '<div class="sx-ban"><b>🧠 전술 연구실 역할로 점수</b><small>공 있을 때 ' + w + '% + 없을 때 ' + (100 - w) + '% · 자리 칩 = 내 전술 역할 줄임말</small><em>전술을 바꾸면 순위도 바뀌어요</em></div>'; },
      head: function (k) { var s = (by[k] || [])[0]; if (!s) return '<span class="sx-roles"><small>이 자리는 내 전술에 없어요 · 기본 역할로 계산</small></span>'; return '<span class="sx-roles"><span class="ip" title="' + esc(roleName(s.ip)) + '">' + esc(tab(s.ip)) + ' ' + esc(roleName(s.ip)) + '</span><span title="' + esc(roleName(s.oop)) + '">' + esc(tab(s.oop)) + ' ' + esc(roleName(s.oop)) + '</span><small>' + esc(pairAb(s)) + ' = 공 있을 때 / 없을 때 (FM 전술 화면과 같은 표기)</small></span>'; }
    };
    LABC = { k: sig, v: api };
    return api;
  }

  // ── S1: the top candidate against our starter ──
  function keyAttrs(rk, a, b) {
    var r = Y.SC_ROLES[rk], out = []; if (!r) return out;
    r[3].concat(r[4]).forEach(function (x) { if (out.indexOf(x) < 0 && out.length < 7) out.push(x); });
    return out;
  }
  function spot(d, M, row, sel) {
    var pl = row.pl, ev = row.ev, rk = ev.role || (Y.scBestRole(pl, ev.group) || {}).key, vs = row.vs;
    // pend-out-v1: every starter of the spot is tried, then our best-used man of that position group, before '주전 없음'
    if (!vs && sel && sel.st) sel.st.some(function (q) { var nm = Y.cleanName(q.name || ''); vs = (M.mine || []).filter(function (x) { return x.name === nm; })[0] || null; return !!vs; });
    if (!vs && sel && sel.group) vs = (function () { var PS = Y.pendOutSet ? Y.pendOutSet(Y.state.data || {}) : {}; return (M.mine || []).filter(function (x) { return x.groups && x.groups[0] === sel.group && !PS[x.name]; }); })().sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0) || (b.raw && b.raw.card || 0) - (a.raw && a.raw.card || 0); })[0] || null;
    var at = keyAttrs(rk), A = pl.attrs || {}, B = (vs && vs.attrs) || {};
    var vf = vs ? (ev.lab && Y.mods.scoutx ? null : null) : null;
    var vsScore = vs && rk ? (function () { var f = Y.scRoleFit(vs, rk); return f ? Math.round(f.fit) : null; })() : null;
    var lab = (Y.state.scS || {}).form === 'lab' ? ' (내 전술)' : '';
    var bars = at.map(function (k) {
      var a = A[k], b = B[k], d0 = a != null && b != null ? a - b : 0;
      return '<div class="sx-mr"><b class="' + (d0 > 0 ? 'up' : '') + '">' + (a == null ? '?' : Y.scAttrT ? esc(Y.scAttrT(pl, k)) : a) + '</b><div class="l"><i style="width:' + (a == null ? 0 : a * 5) + '%;background:' + (d0 > 0 ? 'var(--uic5_14_2, #22c55e)' : 'var(--uic9_12_2, #3b82f6)') + '"></i></div><span title="' + esc(Y.attrKo(k)) + '">' + esc(Y.attrKo(k)) + '</span><div><i style="width:' + (b == null ? 0 : b * 5) + '%;background:' + (d0 < 0 ? 'var(--uic1_13_2, #ef4444)' : 'var(--uin22, #64748b)') + '"></i></div><b class="' + (d0 < 0 ? 'dn' : '') + '">' + (b == null ? '?' : b) + '</b></div>';
    }).join('');
    var cRaw = pl.raw || {}, ctr = pl.months < 0 ? '<b>' + Y.scContract(pl) + '</b>' : pl.months != null ? (pl.months <= 6 ? '<b style="color:var(--uic3_16_1, #f0b23c)">' + pl.months + '개월 · 사전 계약</b>' : '<b>' + pl.months + '개월 남음</b>') : '<b>–</b>';
    return '<div class="card sc-spot sx-spot" data-scp="' + esc(pl.key) + '"><h3>🔦 1순위 후보 vs 지금 주전<small>' + esc(Y.DK_KO[(sel || {}).k] || '') + (rk ? ' · ' + esc(lab ? tab(rk) : ab(rk)) + ' ' + esc(roleName(rk)) + lab : '') + '</small></h3>'
      + '<div class="sx-top">' + Y.scFace(pl, 'face') + '<div class="nm"><b>' + esc(pl.name) + '</b><small>' + Y.scSub(pl) + '</small></div><div class="vs"><span style="color:var(--uic3_16_1, #f0b23c)">' + (Y.scGrade ? Y.scGrade(ev.fit != null ? ev.fit : ev.total) : Math.round(ev.fit != null ? ev.fit : ev.total)) + (pl.attrR ? ' <small>추정</small>' : '') + '</span><i>vs</i><span class="b">' + (vsScore == null ? '–' : Y.scGrade ? Y.scGrade(vsScore) : vsScore) + '</span></div>'
      + (vs ? '<div class="nm r"><b>' + esc(vs.name) + '</b><small>' + (vs.age ? vs.age + '세 · ' : '') + '지금 주전</small></div>' + Y.scFace(vs, 'face') : '<div class="nm r"><b>주전 없음</b><small>이 자리</small></div>') + '</div>'
      + (pl.attrs ? bars : '<p class="empty">아직 능력치를 못 봤어요. 스카우트를 보내면 막대가 생겨요.</p>')
      + '<div class="sx-ft"><div><small>시즌 평점</small><b>' + (pl.rating ? pl.rating.toFixed(2) : '–') + ' <span style="color:var(--muted);font-weight:600">vs ' + (vs && vs.rating ? vs.rating.toFixed(2) : '–') + '</span></b></div><div><small>몸값 (범위)</small><b>' + esc(Y.scMoneyText(pl)) + '</b></div><div><small>계약</small>' + ctr + '</div></div>'
      + '<p class="sx-note">점수 = 역할 적합도 (보이는 능력치만) · ? = 아직 스카우트가 못 본 능력치 · 누르면 자세히</p></div>';
  }

  // Best score per candidate over every spot (for the value map and the timing grid). Once per draw.
  var BEST = { d: null, k: '', v: null };
  function bestOf(d, slots, purpose) {
    var k = purpose + '|' + slots.map(function (s) { return s.k; }).join(',') + '|' + ((Y.state.scS || {}).form || '');
    if (BEST.d === d && BEST.k === k) return BEST.v;
    var out = {};
    slots.forEach(function (s) { (Y.scRank(d, s, purpose) || []).slice(0, 30).forEach(function (r) { var o = out[r.pl.key]; if (!o || r.ev.total > o.score) out[r.pl.key] = { pl: r.pl, score: r.ev.total, slot: s.k }; }); });
    BEST = { d: d, k: k, v: out }; return out;
  }

  // ── S2: value map ──
  var GCOL = { GK: '#94a3b8', CB: '#f0b23c', FB: '#22c55e', DM: '#fb923c', CM: '#f472b6', AM: '#a78bfa', W: '#3b82f6', ST: '#ef4444' };
  function money(v) { if (v != null && Y.moneyShown) return Y.moneyShown(v); return v == null ? '–' : v >= 1e6 ? '£' + (Math.round(v / 1e5) / 10) + 'M' : '£' + Math.round(v / 1e3) + 'K'; }
  function valueMap(d, M, slots, purpose) {
    var B = bestOf(d, slots, purpose), P = Object.keys(B).map(function (k) { return B[k]; }).filter(function (x) { return x.pl.value; });
    if (P.length < 3) return '';
    var rt = Y.moneyRate && Y.moneyRate() || 1, bud0 = (d.market || {}).transferBudgetRaw, bud = bud0 == null ? null : bud0 * rt, vals = P.map(function (x) { return x.pl.value; }), sc = P.map(function (x) { return x.score; });
    var x0 = 0, x1 = Math.max.apply(null, vals.concat(bud ? [bud] : [])) * 1.08, y0 = Math.max(0, Math.floor(Math.min.apply(null, sc) / 10) * 10 - 5), y1 = Math.min(100, Math.ceil(Math.max.apply(null, sc) / 10) * 10 + 5);
    var W = 560, H = 250, L = 34, R = 12, T = 12, Bm = 26;
    var X = function (v) { return L + (v - x0) / (x1 - x0) * (W - L - R); }, Yp = function (s) { return T + (1 - (s - y0) / (y1 - y0)) * (H - T - Bm); };
    var inB = function (x) { return bud == null || x.pl.value <= bud; };
    var top = P.filter(inB).map(function (x) { return { x: x, r: x.score / Math.log(2 + x.pl.value / rt / 1e6) }; }).sort(function (a, b) { return b.r - a.r; }).slice(0, 3).map(function (o) { return o.x; });
    var tk = top.map(function (x) { return x.pl.key; });
    var step = Math.pow(10, Math.floor(Math.log(x1 / 3) / Math.LN10)); step *= x1 / step > 12 ? 5 : x1 / step > 6 ? 2 : 1; var ticks = []; for (var v = step; v < x1; v += step) ticks.push(v);
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="가성비 지도">'
      + (bud ? '<rect x="' + L + '" y="' + T + '" width="' + Math.max(0, X(bud) - L) + '" height="' + (H - T - Bm) + '" fill="rgba(34,197,94,.08)"/><line x1="' + X(bud) + '" x2="' + X(bud) + '" y1="' + T + '" y2="' + (H - Bm) + '" stroke="#22c55e" stroke-dasharray="4 3"/><text x="' + (X(bud) + 4) + '" y="' + (T + 11) + '" style="fill:var(--uic5_14_2, #22c55e);font-weight:700">예산 ' + money(bud) + '</text>' : '')
      + [y0 + 5, Math.round((y0 + y1) / 2), y1 - 5].map(function (s) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Yp(s) + '" y2="' + Yp(s) + '" stroke="rgba(127,127,127,.15)"/><text x="' + (L - 5) + '" y="' + (Yp(s) + 4) + '" text-anchor="end">' + s + '</text>'; }).join('')
      + ticks.map(function (v) { return '<text x="' + X(v) + '" y="' + (H - 8) + '" text-anchor="middle">' + money(v) + '</text>'; }).join('')
      + P.map(function (x) { var g = (x.pl.groups || [])[0], on = tk.indexOf(x.pl.key) >= 0; return '<circle cx="' + X(x.pl.value).toFixed(1) + '" cy="' + Yp(x.score).toFixed(1) + '" r="' + (on ? 6.5 : 4.5) + '" fill="' + (GCOL[g] || '#94a3b8') + '"' + (on ? ' stroke="currentColor" stroke-width="2"' : ' fill-opacity=".85"') + ' data-scp="' + esc(x.pl.key) + '" style="cursor:pointer"><title>' + esc(x.pl.name + ' · ' + Math.round(x.score) + '점 · ' + money(x.pl.value)) + '</title></circle>'; }).join('')
      + top.map(function (x) { var cx = X(x.pl.value), right = cx > W - 140; return '<text class="lb" x="' + (cx + (right ? -9 : 9)) + '" y="' + (Yp(x.score) - 8) + '" text-anchor="' + (right ? 'end' : 'start') + '">' + esc(Y.lastName(x.pl.name)) + '</text>'; }).join('')
      + '</svg>';
    var gs = {}; P.forEach(function (x) { var g = (x.pl.groups || [])[0]; if (g) gs[g] = 1; });
    return '<div class="card sx-vmc"><h3>💷 가성비 지도<small>점수 × 예상 몸값 · 초록 = 예산 안</small></h3><div class="sx-vm">' + svg
      + '<div><div class="sx-note" style="margin:0 0 5px">예산 안 가성비 TOP 3</div><div class="sx-top3">' + (top.length ? top.map(function (x, i) { return '<div data-scp="' + esc(x.pl.key) + '" style="cursor:pointer"><b>' + (i + 1) + '</b><span class="n">' + esc(x.pl.name) + '</span><em>' + esc(x.slot) + '</em><b style="color:var(--uic3_16_1, #f0b23c)">' + Math.round(x.score) + '</b><small style="color:var(--muted)">' + money(x.pl.value) + '</small></div>'; }).join('') : '<p class="sx-note">예산 안 후보가 없어요</p>') + '</div>'
      + '<div class="sx-lg">' + Object.keys(gs).map(function (g) { return '<span><i style="background:' + (GCOL[g] || 'var(--uin28, #94a3b8)') + '"></i>' + esc(Y.SC_GKO[g] || g) + '</span>'; }).join('') + '</div></div></div>'
      + '<p class="sx-note">몸값 = FM이 보여 주는 범위의 가운데 값 · 점은 누르면 자세히</p></div>';
  }

  // ── S3: timing ──
  function monthIdx(d) { var m = String(d.gameDate || '').match(/^(\d{4})-(\d{2})/); return m ? +m[1] * 12 + (+m[2] - 1) : null; }
  function timing(d, M, slots, purpose) {
    var m0 = monthIdx(d); if (m0 == null) return '';
    var N = 12, B = bestOf(d, slots, purpose);
    var cand = Object.keys(B).map(function (k) { return B[k]; }).filter(function (x) { return x.pl.months != null && x.pl.months <= 18 && x.pl.months >= 0; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 5);
    if (!cand.length) return '';
    var mineOut = (M.mine || []).filter(function (x) { return x.months != null && x.months >= 0 && x.months <= 12; });
    var MK = []; for (var i = 0; i < N; i++) { var mm = (m0 + i) % 12; MK.push({ t: (mm + 1) + '월', win: mm === 0 || mm === 6 || mm === 7 }); }
    var cols = 'grid-template-columns:minmax(120px,170px) repeat(' + N + ',minmax(0,38px))';
    var row = function (name, sub, cls, f) { return '<div class="n' + (cls ? ' ' + cls : '') + '">' + name + ' <small>' + sub + '</small></div>' + MK.map(function (c, i) { return '<div class="c ' + f(i) + (c.win ? ' win' : '') + '"></div>'; }).join(''); };
    var rows = '', tip = '';
    cand.forEach(function (x) {
      var e = x.pl.months, g = (x.pl.groups || [])[0];
      rows += row('<span data-slpid="' + esc(x.pl.key) + '">' + esc(Y.lastName(x.pl.name)) + '</span>', esc(x.slot) + ' ' + Math.round(x.score), '', function (i) { return i >= e ? 'fr' : i >= e - 6 ? 'pc' : ''; });
      var ours = mineOut.filter(function (o) { return (o.groups || [])[0] === g; })[0];
      if (ours) { rows += row('↳ ' + esc(Y.lastName(ours.name)), '우리 ' + esc(Y.SC_GKO[g] || g), 'me', function (i) { return i <= ours.months ? 'ex' : ''; }); if (!tip && Math.abs(ours.months - e) <= 3) tip = (ours.months <= 0 ? '이번 달' : ours.months + '개월 뒤') + ' ' + Y.lastName(ours.name) + ' 계약이 끝나요 → 그때 ' + Y.lastName(x.pl.name) + ' (' + (e <= 0 ? '자유 이적' : e + '개월 뒤 계약 끝') + ')를 사전 계약으로 노려 보세요'; }
    });
    return '<div class="card sx-tmc"><h3>⏳ 영입 타이밍<small>후보 계약 · 우리 계약이 끝나는 달</small></h3>'
      + '<div class="sx-tm" style="' + cols + '"><div></div>' + MK.map(function (c) { return '<div class="h">' + c.t + '</div>'; }).join('') + rows + '</div>'
      + '<div class="sx-lg" style="margin-top:6px"><span><i style="background:var(--uic3_16_1, #f0b23c);border-radius:2px"></i>사전 계약 가능 (추정, 계약 끝 6개월 전부터)</span><span><i style="background:var(--uic5_14_2, #22c55e);border-radius:2px"></i>자유 이적</span><span><i style="background:rgba(var(--uic1_13_2r, 239, 68, 68), .65);border-radius:2px"></i>우리 선수 계약</span><span><i style="background:var(--uic9_12_2, #3b82f6);border-radius:2px"></i>이적시장 달 (추정)</span></div>'
      + (tip ? '<div class="sx-tip">💡 ' + esc(tip) + '</div>' : '') + '</div>';
  }

  // ── S4: buy or grow ──
  var YG2DK = { GK: ['GK'], CB: ['CB'], FB: ['LB', 'RB'], DM: ['CDM'], CM: ['CM', 'CDM', 'CAM'], AM: ['CAM', 'LW', 'RW'], W: ['LW', 'RW'], ST: ['ST'] };
  function avgA(A) { var ks = Object.keys(A || {}), s = 0; ks.forEach(function (k) { s += +A[k] || 0; }); return ks.length ? s / ks.length : null; }
  function youthGrow(p) {
    // Recent visible growth per month from the academy track (same attributes only), carried two seasons on. 추정.
    var h = p.track && p.track.history; if (!h || h.length < 2) return null;
    var a = h[0], b = h[h.length - 1], ks = Object.keys(b.A || {}).filter(function (k) { return a.A && a.A[k] != null; }); if (!ks.length) return null;
    var da = 0; ks.forEach(function (k) { da += b.A[k] - a.A[k]; }); da /= ks.length;
    var mon = (function () { var x = String(a.M).split('-'), y = String(b.M).split('-'); return (+y[0] - +x[0]) * 12 + (+y[1] - +x[1]); })();
    return mon > 0 ? da / mon : null;
  }
  function buyGrow(d, M, slots, purpose) {
    var ys = ((d.youth || {}).players || []).filter(function (p) { return p && p.name && (p.all || p.attrs); }); if (!ys.length) return '';
    var weak = slots.filter(function (s) { return s.lv !== 'good'; }).sort(function (a, b) { return a.score - b.score; }).slice(0, 3); if (!weak.length) return '';
    var bud = (d.market || {}).transferBudgetRaw, used = {};
    var rows = weak.map(function (s) {
      var top = (Y.scRank(d, s, purpose) || [])[0], rk = top && top.ev.role || (top ? (Y.scBestRole(top.pl, s.group) || {}).key : null);
      var best = null;
      ys.forEach(function (p) {
        if (used[p.name] || p.onLoan === undefined && false) return;
        var dk = YG2DK[p.group] || []; if (dk.indexOf(s.k) < 0) return;
        var pl = { key: 'y' + p.name, name: Y.cleanName(p.name), attrs: p.all || p.attrs, groups: [p.group] }, k2 = rk || (Y.scBestRole(pl, s.group) || {}).key; if (!k2) return;
        var f = Y.scRoleFit(pl, k2); if (!f || f.cov < 0.4) return;
        var g = youthGrow(p), proj = g == null ? null : Math.min(f.fit + 15, f.fit + g * 24 * 100 / 19);
        if (!best || (proj || f.fit) > (best.proj || best.now)) best = { p: p, now: f.fit, proj: proj };
      });
      if (best) used[best.p.name] = 1;
      var cf = top ? (top.ev.fit != null ? top.ev.fit : top.ev.total) : null, over = top && bud != null && top.pl.value != null && top.pl.value > bud;
      var vd = !best ? ['buy', '영입'] : !top ? ['grow', '키우기'] : (best.proj != null && best.proj >= cf - 3) || (over && (best.proj || best.now) >= cf - 10) ? ['grow', '키우기'] : (best.p.age || 99) <= 19 ? ['both', '영입 + 유스 임대'] : ['buy', '영입'];
      return '<div class="sx-yb"><b>' + esc(Y.DK_KO[s.k] || s.k) + '</b>'
        + '<div>' + (top ? '<b>🔭 ' + esc(top.pl.name) + ' ' + Math.round(cf) + '</b><small>' + esc(Y.scMoneyText(top.pl)) + (over ? ' · ⚠ 예산 초과' : '') + '</small>' : '<b>🔭 후보 없음</b><small>후보 풀에 이 자리 선수가 없어요</small>') + '</div>'
        + '<div>' + (best ? '<b>🌱 ' + esc(Y.cleanName(best.p.name)) + ' ' + Math.round(best.now) + (best.proj != null ? ' → ' + Math.round(best.proj) : '') + '</b><small>' + (best.p.age ? best.p.age + '세 · ' : '') + (best.proj != null ? '2시즌 뒤 (추정)' : '성장 기록 부족') + '</small>' : '<b>🌱 유스 없음</b><small>이 자리 아카데미 선수 없음</small>') + '</div>'
        + '<span class="vd ' + vd[0] + '">' + vd[1] + '</span></div>';
    });
    return '<div class="card sx-ybc"><h3>🌱 사 올까, 키울까<small>급한 자리마다 영입 1순위 vs 우리 유스</small></h3>' + rows.join('')
      + '<p class="sx-note">점수 = 같은 역할 적합도 (보이는 능력치) · 유스 예상은 최근 성장 속도가 그대로 이어질 때 (추정, 숨은 능력치 안 씀)</p></div>';
  }

  // ── S5: replacements from the squad table ──
  var POP = null;
  function closePop() { if (POP) { POP.remove(); POP = null; document.removeEventListener('mousedown', outside, true); document.removeEventListener('keydown', esck, true); } }
  function outside(e) { if (POP && !POP.contains(e.target) && !(e.target.closest && e.target.closest('[data-sxrep]'))) closePop(); }
  function esck(e) { if (e.key === 'Escape' || (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey)) closePop(); } // a view shortcut key also closes it
  function repPop(d, name, btn) {
    if (POP && POP._n === name) { closePop(); return; } closePop(); if (!d) return;
    var M = Y.scModel(d), me = (M.mine || []).filter(function (x) { return x.name === Y.cleanName(name); })[0]; if (!me) return;
    var g = (me.groups || [])[0], rk = (Y.scBestRole(me, g) || {}).key, my = rk ? Y.scRoleFit(me, rk) : null, myF = my ? my.fit : null;
    var cands = (M.list || []).filter(function (x) { return x.groups.indexOf(g) >= 0; }).map(function (x) { var f = rk ? Y.scRoleFit(x, rk) : null; return { pl: x, f: f && f.cov >= 0.4 ? f.fit : null }; }).filter(function (x) { return x.f != null; }).sort(function (a, b) { return b.f - a.f; }).slice(0, 3);
    var yb = null; ((d.youth || {}).players || []).forEach(function (p) { if (!p || !(p.all || p.attrs) || p.group !== g || Y.cleanName(p.name) === me.name) return; var pl = { key: 'y', name: p.name, attrs: p.all || p.attrs, groups: [p.group] }, f = rk ? Y.scRoleFit(pl, rk) : null; if (f && f.cov >= 0.4 && (!yb || f.fit > yb.f)) yb = { p: p, f: f.fit }; });
    var hint = me.months < 0 ? '계약 끝남 · FM에서 현재 계약 확인' : me.months != null && me.months <= 12 ? (me.minutes < 450 ? '계약 ' + me.months + '개월 · 출전이 적어요 → 팔거나 임대 검토' : '계약 ' + me.months + '개월 · 주전이면 재계약 먼저') : me.months != null ? '계약 ' + me.months + '개월 남음' : '';
    var el = document.createElement('div'); el.className = 'sx-pop'; el._n = name;
    el.innerHTML = '<h4>🔁 ' + esc(me.name) + ' 대체 후보<small>' + esc(Y.SC_GKO[g] || g || '') + (rk ? ' · ' + esc(roleName(rk)) : '') + (myF != null ? ' · 지금 ' + Math.round(myF) : '') + '</small><button type="button" class="ghost sm" data-sxx>✕</button></h4>'
      + (cands.length ? cands.map(function (c) { var dlt = myF != null ? Math.round(c.f - myF) : null; return '<div class="sx-pr" data-sxpk="' + esc(c.pl.key) + '">' + Y.scFace(c.pl, 'face') + '<span class="n">' + esc(c.pl.name) + ' <small>' + (c.pl.age ? c.pl.age + '세 · ' : '') + esc(Y.scMoneyText(c.pl)) + (c.pl.months < 0 ? ' · ' + Y.scContract(c.pl) : c.pl.months != null && c.pl.months <= 6 ? ' · 사전 계약' : '') + '</small></span><b style="color:var(--uic3_16_1, #f0b23c)">' + Math.round(c.f) + '</b>' + (dlt != null ? '<small style="color:' + (dlt >= 0 ? 'var(--uic5_14_2, #22c55e)' : 'var(--uic1_13_2, #ef4444)') + '">' + (dlt >= 0 ? '+' : '') + dlt + '</small>' : '') + '</div>'; }).join('') : '<p class="sx-note">후보 풀에 이 자리 선수가 없어요. FM 선수 검색이나 영입 명단에 넣으면 여기 떠요.</p>')
      + (yb ? '<div class="sx-pr" data-sxy="1">🌱<span class="n">' + esc(Y.cleanName(yb.p.name)) + ' <small>' + (yb.p.age ? yb.p.age + '세 · ' : '') + '아카데미</small></span><b style="color:var(--uic3_16_1, #f0b23c)">' + Math.round(yb.f) + '</b></div>' : '')
      + '<div class="hint">' + (hint ? '📝 ' + esc(hint) + ' · ' : '') + '점수 = 같은 역할 적합도 (보이는 능력치)</div>';
    document.body.appendChild(el); POP = el;
    var r = btn.getBoundingClientRect(), w = el.offsetWidth, left = Math.min(window.innerWidth - w - 12, Math.max(8, r.left)), top = r.bottom + window.scrollY + 4;
    if (r.bottom + el.offsetHeight + 8 > window.innerHeight) top = Math.max(window.scrollY + 8, r.top + window.scrollY - el.offsetHeight - 4);
    el.style.left = left + 'px'; el.style.top = top + 'px';
    el.addEventListener('click', function (e) { var b; if (e.target.closest('[data-sxx]')) { closePop(); return; } if ((b = e.target.closest('[data-sxpk]'))) { var k = b.getAttribute('data-sxpk'); closePop(); try { Y.scOpen(k); } catch (er) { } return; } if (e.target.closest('[data-sxy]')) { closePop(); Y.go('youth'); } });
    setTimeout(function () { document.addEventListener('mousedown', outside, true); document.addEventListener('keydown', esck, true); }, 0);
  }

  function safe(f) { return function () { try { return f.apply(null, arguments) || ''; } catch (e) { try { Y.diag('scoutx', e); } catch (x) { } return ''; } }; }
  Y.mods.scoutx = {
    lab: lab, spot: safe(spot), repPop: repPop, dkOf: dkOf,
    left: safe(function (d, M, slots, purpose) { return buyGrow(d, M, slots, purpose) + timing(d, M, slots, purpose); }),
    grow: safe(function (d, M, slots, purpose) { return buyGrow(d, M, slots, purpose); }),   // sc-rooms-v1: 자세한 분석 keeps 사 올까 키울까 …
    timing: safe(function (d, M, slots, purpose) { return timing(d, M, slots, purpose) || '<div class="card sx-tmc"><h3>⏳ 영입 타이밍<small>후보 계약 · 우리 계약이 끝나는 달</small></h3><p class="empty">계약이 1년 반 안에 끝나는 후보가 아직 없어요. 계약이 짧은 후보가 생기면 몇 월에 데려오기 좋은지 여기에 보여 드려요.</p></div>'; }),   // … and ⏳ 영입 타이밍 is a sub-room of 영입 보드
    right: safe(function (d, M, slots, purpose) { return valueMap(d, M, slots, purpose); })
  };
})();
