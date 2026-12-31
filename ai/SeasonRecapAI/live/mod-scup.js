/* Yagobi 6 — 🔭 스카우팅 발전 (scout-up-v1, jacob 12-11 "스카우팅 시스템도 더 발전시켜바" → S1·S2·S3·S4·S6 picked).
   Lazy: loaded when 후보 전체 › 🧬 닮은 선수 or 내 영입 보드 opens. Visible values only (FM's attributes as shown, season numbers,
   public value range). No hidden attributes, no CA/PA. Nothing is sent to FM; the board stays in 야고비's own store.
   S1 sim(d, M): 🧬 닮은 선수 찾기 — pick one of ours (or a board/candidate man): the candidates whose 20–80 tool shape is nearest
      (mod-grade's 닮은꼴, the one calculator for 'looks like') blended with the season shape (per-90 numbers of the position, 40%).
      Grade = his 🎯 추천 grade (scBest). A man without attributes is matched by his numbers only, said so.
   S2 lanes(d, M, S): 📋 자리별 1·2·3순위 — the board by spot (red → yellow → green, the same spot colours as 🎯 추천), 1순위 · 2순위 ·
      플랜 B per spot; ▲ moves a man up (S.board[k].ord), the stage stays a small tag (관찰 → 스카우트 → 협상 · 완료/포기 stay in the
      stage view). Empty places offer 🎯 추천 for that spot. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.scup) return;
  var H = window.YG_LG ? window.YG_LG() : {}, esc = Y.esc || H.esc, num = Y.num || H.num || function (n) { return String(n); };
  var STAT = { GK: ['svp'], CB: ['aer', 'tkp', 'int90', 'prog90'], FB: ['a90', 'prog90', 'kp90', 'tkp', 'pwon90'], DM: ['tkp', 'int90', 'prog90'], CM: ['g90', 'a90', 'prog90', 'kp90'],
    AM: ['g90', 'a90', 'kp90'], W: ['g90', 'a90', 'kp90'], ST: ['g90', 'a90'] };
  var STATN = { svp: '선방률', aer: '공중볼 승률', tkp: '태클 성공률', int90: '90분당 가로채기', prog90: '90분당 전진 패스', a90: '90분당 도움', kp90: '90분당 키패스', pwon90: '90분당 경합 승리', g90: '90분당 골' };
  var GKO = { GK: '골키퍼', CB: '센터백', FB: '풀백', DM: '수비형 미드', CM: '중앙 미드', AM: '공격형 미드', W: '윙어', ST: '스트라이커' };
  var CSS = '.scu-subj{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}.scu-subj .sc-ctl{margin:0}.scu-subj select{max-width:340px}.scu-subj .muted{font-size:12.5px;color:var(--muted)}'
    + '.scu-t{width:100%;border-collapse:collapse;font-size:13px}.scu-t th{font-size:12px;color:var(--muted);font-weight:600;text-align:left;padding:5px 8px;border-bottom:1px solid var(--line)}'
    + '.scu-t td{padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:middle}.scu-t tr[data-scp]{cursor:pointer}.scu-t tr[data-scp]:hover td{background:var(--soft)}'
    + '.scu-pc{font-weight:800;font-size:15px;font-variant-numeric:tabular-nums;white-space:nowrap}.scu-pc.hi{color:var(--uic5_14_1, #3fbf7f)}.scu-pc.mid{color:var(--uic3_17_1, #f5c84b)}'
    + '.scu-who{display:flex;align-items:center;gap:8px;min-width:0}.scu-who b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px}.scu-who small{display:block;color:var(--muted);font-size:12px;white-space:nowrap}'
    + '.scu-why{font-size:12px;color:var(--muted);line-height:1.45}.scu-mo{white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}.scu-act{white-space:nowrap;text-align:right}'
    + '.scu-act button{font:inherit;font-size:12px;padding:2px 8px;border-radius:7px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer;margin-left:4px}'
    + '.scu-note{font-size:12px;color:var(--muted);margin:8px 0 0;line-height:1.5}.scu-t tr.scu-div td{font-size:12px;color:var(--muted);padding:8px 8px 4px;border-bottom:1px solid var(--line);font-weight:600}'
    + '.scl-lane{display:grid;grid-template-columns:132px repeat(3,minmax(0,1fr));gap:8px;margin:0 0 8px}'
    + '.scl-sp{border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:12.5px;background:var(--soft);min-width:0}.scl-sp b{display:block;font-size:14px}.scl-sp small{display:block;color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.scl-sp i{font-style:normal;font-weight:700}.scl-sp i.bad{color:var(--uic1_15_1, #ff8a8f)}.scl-sp i.warn{color:var(--uic3_17_1, #f5c84b)}.scl-sp i.good{color:var(--uic5_14_1, #3fbf7f)}'
    + '.scl-c{position:relative;border:1px solid var(--line);border-radius:10px;padding:7px 10px 8px;min-width:0;cursor:pointer;background:var(--panel)}.scl-c.p1{border-color:rgba(var(--acc-rgb),.75);background:rgba(var(--acc-rgb),.08)}'
    + '.scl-c .rk{font-size:11.5px;font-weight:800;color:var(--acc)}.scl-c.pb .rk{color:var(--uic3_17_1, #f5c84b)}.scl-c .stg{position:absolute;right:8px;top:6px;font-size:11.5px;padding:0 7px;border-radius:9px;background:var(--soft);color:var(--muted)}'
    + '.scl-c b.n{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:44px}.scl-c small{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:40px}'
    + '.scl-c .gr{position:absolute;right:9px;bottom:6px}.scl-c .up{position:absolute;right:8px;top:22px;font:inherit;font-size:11px;padding:0 5px;border-radius:5px;border:1px solid var(--line);background:var(--soft);color:var(--muted);cursor:pointer}'
    + '.scl-e{border:1px dashed var(--line);border-radius:10px;font-size:12.5px;color:var(--muted);display:flex;align-items:center;justify-content:center;text-align:center;padding:8px;min-height:44px}'
    + '.scl-e button{font:inherit;font-size:12px;border:0;background:none;color:var(--acc);cursor:pointer;padding:0;margin-top:2px}.scl-ok{font-size:12.5px;color:var(--muted);margin:4px 0 0}'
    + '.scl-bare{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 10px;font-size:12.5px;color:var(--muted)}.scl-bare button{font:inherit;font-size:12.5px;padding:3px 10px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer}.scl-bare button.bad{border-color:var(--uic1_15_1, #ff8a8f)}.scl-bare button.warn{border-color:var(--uic3_17_1, #f5c84b)}'
    + '.scl-vw{margin-left:auto;font-size:12px}.scl-more{font-size:12px;color:var(--muted);margin:-2px 0 8px 140px}'
    + 'html[data-theme="light"] .scu-pc.hi,html[data-theme="light"] .scl-sp i.good{color:var(--uic5_9_1, #17643c)}html[data-theme="light"] .scu-pc.mid,html[data-theme="light"] .scl-sp i.warn,html[data-theme="light"] .scl-c.pb .rk{color:var(--uic3_9_1, #7a5a00)}html[data-theme="light"] .scl-sp i.bad{color:var(--uic1_9_2, #a3241a)}'
    + '.scl-c .rk{display:block;line-height:16px;height:16px}';
  function css() { if (document.getElementById('scup-css')) return; var s = document.createElement('style'); s.id = 'scup-css'; s.textContent = CSS; document.head.appendChild(s); }
  css();
  var S0 = Y.state;
  function lastName(n) { try { return Y.lastName(n); } catch (e) { return n; } }
  function grade(d, pl) { var B = Y.scBest ? Y.scBest(d, 'now') : {}, b = B[pl.key]; return b ? b : null; }
  function gradeHtml(d, pl) {
    if (!Y.mods.freeag) { Y.loadMod('freeag',()=>{if(Y.state.view==='scout')Y.renderScout(Y.state.data);});return '…'; }
    const M=Y.scModel(d);
    return Y.mods.freeag.badge(d,M,pl);
  }
  function groupOf(d, pl) { var g = (pl.groups || [])[0]; if (!g && pl.pos) { try { var k = Y.dkPos(pl.pos); g = { GK: 'GK', CB: 'CB', LB: 'FB', RB: 'FB', LWB: 'FB', RWB: 'FB', CDM: 'DM', CM: 'CM', CAM: 'AM', LW: 'W', RW: 'W', LM: 'W', RM: 'W', ST: 'ST' }[k]; } catch (e) { } } return g || 'CM'; }

  // ── S1 🧬 닮은 선수 찾기 ──
  // season shape: per-90 numbers of the position as percentiles inside the group (so 0.31 xG and 61% tackles weigh alike)
  function pct(M, g, k) { var V = (M.all || []).filter(function (x) { return (x.groups || []).indexOf(g) >= 0 && x[k] != null && (x.minutes || 0) >= 450; }).map(function (x) { return x[k]; }).sort(function (a, b) { return a - b; });
    return function (v) { if (v == null || V.length < 6) return null; var lo = 0; V.forEach(function (x) { if (x < v) lo++; }); return lo / V.length * 100; }; }
  function statSim(M, g, a, b) {
    if ((a.minutes || 0) < 450 || (b.minutes || 0) < 450) return null;
    var ks = STAT[g] || [], n = 0, diff = 0, near = [];
    ks.forEach(function (k) { var P = pct(M, g, k), pa = P(a[k]), pb = P(b[k]); if (pa == null || pb == null) return; n++; var dd = Math.abs(pa - pb); diff += dd; if (dd <= 12 && Math.round(b[k] * 100) / 100 !== 0) near.push([k, b[k]]); });
    return n >= 2 ? { sim: Math.max(0, 100 - diff / n * 1.6), near: near } : null;
  }
  function fmtStat(k, v) { return STATN[k] + ' ' + (/p$|aer/.test(k) ? Math.round(v) + '%' : num(v, 2)); }   // Fable FIX-1b: num(n) alone rounds to a whole number
  function simList(d, M, subj, g) {
    var G = Y.mods.grade, A = G && G.simAll ? G.simAll(d, M, subj, g) : [], byA = {}, out = [];
    A.forEach(function (r) { byA[r.x.key] = r; });
    (M.list || []).forEach(function (x) {
      if (x.key === subj.key || x.mine || (x.groups || []).indexOf(g) < 0) return;
      var a = byA[x.key], s = statSim(M, g, subj, x), sim = a && s ? 0.6 * a.sim + 0.4 * s.sim : a ? a.sim : s ? s.sim * 0.9 : null;   // numbers only: a little less sure
      if (sim == null) return;
      var why = [];
      if (a && a.g && a.g.tools) { var mt = {}; ((G.grades(d, M, subj, g) || {}).tools || []).forEach(function (t) { mt[t.k] = t; }); a.g.tools.filter(function (t) { return mt[t.k] && Math.abs(mt[t.k].now - t.now) <= 5 && t.now >= 50; }).sort(function (p, q) { return q.now - p.now; }).slice(0, 2).forEach(function (t) { why.push((t.name || t.k) + ' ' + t.now); }); }
      if (s && s.near.length) why.push(fmtStat(s.near[0][0], s.near[0][1]));
      if (!why.length && sim >= 65) why.push(a ? '능력치 모양이 전체적으로 비슷' : '기록 모양이 전체적으로 비슷');   // Fable FIX-1: the words never contradict the number
      out.push({ x: x, sim: Math.round(sim), kind: a && s ? 'both' : a ? 'attr' : 'stat', why: why });
    });
    return out.sort(function (p, q) { return q.sim - p.sim; });
  }
  function subjects(d, M) {
    var S = S0.scS || Y.scStore(d), B = S.board || {}, sell = [];
    try { var DB = Y.mods.dbuy; if (DB && DB.sellTop) sell = (DB.sellTop(d) || []).map(function (r) { return r.n || r.name || (r.p && r.p.name); }).filter(Boolean); } catch (e) { }
    var mine = (M.mine || []).filter(function (x) { return x.attrs || (x.minutes || 0) >= 450; }).slice().sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); });
    var bd = (M.list || []).filter(function (x) { return B[x.key] && B[x.key].st !== 'drop' && B[x.key].st !== 'done'; });
    return { mine: mine, board: bd, sell: sell };
  }
  function sim(d, M) {
    var SB = subjects(d, M), all = SB.mine.concat(SB.board), key = S0.scSimKey, subj = all.filter(function (x) { return x.key === key; })[0];
    if (!subj) { subj = SB.mine.filter(function (x) { return SB.sell.indexOf(x.name) >= 0; })[0] || SB.mine[0]; }
    if (!subj) return '<div class="card"><h3>🧬 닮은 선수 찾기</h3><p class="scu-note">우리 선수 정보가 아직 없어요. FM에서 선수단 화면을 한 번 열면 채워져요.</p></div>';
    if (!Y.mods.grade) { Y.loadMod('grade', function () { try { if (S0.view === 'scout') Y.renderScout(S0.data); } catch (e) { } }); }
    // Fable FIX-1: under 40% is not 'alike' at all (left out); 40–64% go under '덜 닮은 후보'
    var g = groupOf(d, subj), L0 = simList(d, M, subj, g), L = L0.filter(function (r) { return r.sim >= 40; }), hiN = L.filter(function (r) { return r.sim >= 65; }).length, more = S0.scMore, shown = L.slice(0, more ? 20 : 8);
    var opt = function (x, tag) { return '<option value="' + esc(x.key) + '"' + (x.key === subj.key ? ' selected' : '') + '>' + esc(x.name) + ' · ' + esc(GKO[groupOf(d, x)] || '') + (tag ? ' · ' + tag : '') + '</option>'; };
    var sel = '<select data-scsim aria-label="닮은 선수를 찾을 선수"><optgroup label="우리 선수">' + SB.mine.map(function (x) { return opt(x, SB.sell.indexOf(x.name) >= 0 ? '📈 팔 때' : ''); }).join('') + '</optgroup>'
      + (SB.board.length ? '<optgroup label="📋 영입 보드">' + SB.board.map(function (x) { return opt(x, ''); }).join('') + '</optgroup>' : '') + '</select>';
    var rows = shown.map(function (r, i) {
      var x = r.x, b = grade(d, x), pc = r.sim >= 80 ? 'hi' : r.sim >= 65 ? 'mid' : '';
      return (i === hiN && hiN > 0 && r.sim < 65 ? '<tr class="scu-div"><td colspan="6">덜 닮은 후보 · 스타일이 일부만 비슷해요</td></tr>' : '') + '<tr data-scp="' + esc(x.key) + '"><td class="scu-pc ' + pc + '">' + r.sim + '%</td><td><div class="scu-who">' + Y.scFace(x, 'face') + '<span><b>' + esc(x.name) + '</b><small>' + Y.scSub(x) + '</small></span></div></td>'
        + '<td>' + (b ? gradeHtml(d, x) : '<span class="scu-why">–</span>') + '</td><td class="scu-mo">' + esc(Y.scMoneyText(x)) + '</td>'
        + '<td class="scu-why">' + esc(r.why.join(' · ') || '') + (r.kind === 'stat' ? (r.why.length ? ' · ' : '') + '기록만 닮음 (능력치 모름)' : r.kind === 'attr' ? (r.why.length ? ' · ' : '') + '능력치로만 비교' : '') + '</td>'
        + '<td class="scu-act"><button type="button" data-scsimcmp="' + esc(x.key) + '" title="⚖️ 선수 비교에 넣기">⚖️</button><button type="button" data-scsimbd="' + esc(x.key) + '" title="📋 영입 보드에 넣기">📋</button></td></tr>';
    }).join('');
    return '<div class="card scu"><h3>🧬 닮은 선수 찾기<small>' + esc(GKO[g] || g) + ' · 후보 ' + L0.length + '명 중 40% 넘게 닮은 ' + L.length + '명</small></h3>'
      + '<div class="scu-subj"><div class="sc-ctl">' + sel + '</div><span class="muted">' + (subj.mine ? '이 선수를 대신할 · 비슷한 스타일의 후보' : '이 후보와 비슷한 다른 후보 (플랜 B 찾기)') + '</span></div>'
      + (L0.length && !hiN ? '<p class="scu-note" style="margin:0 0 6px">많이 닮은 후보(65% 이상)가 아직 없어요 · FM에서 같은 포지션으로 선수 검색을 하면 후보가 늘어요</p>' : '')
      + (L.length ? '<table class="scu-t"><tr><th>닮음</th><th>후보</th><th>추천도</th><th style="text-align:right">몸값</th><th>어디가 닮았나</th><th></th></tr>' + rows + '</table>'
        + (L.length > 8 ? '<button type="button" class="ghost sc-moreb" data-scmore>' + (more ? '접기 ▴' : '더보기 ▾ (' + (Math.min(20, L.length) - 8) + '명)') + '</button>' : '')
        : L0.length ? '' : '<p class="scu-note">이 자리 후보 중에 비교할 능력치나 기록이 있는 선수가 아직 없어요. FM에서 같은 포지션으로 선수 검색을 하거나 스카우트를 보내 보세요.</p>')
      + '<p class="scu-note">닮음 = 20–80 도구 모양(보이는 능력치) 60% + 이 포지션 90분당 기록 모양 40% · 실력 높낮이보다 <b>스타일</b>이 비슷한 순 · 등급은 자리별 추천과 같은 계산 · 숨은 능력치는 안 써요</p></div>';
  }

  // ── S2 📋 자리별 1·2·3순위 ──
  // the spot a board man stands in: his best 🎯 spot, else the first spot of his position group (one rule for drawing and ▲)
  function laneOf(pl, k, BS, slots) { var b = BS[k]; if (b) return b.slot; if (!pl) return null; var s = slots.filter(function (s) { return (pl.groups || []).indexOf(s.group) >= 0; })[0]; return s ? s.k : null; }
  function lanes(d, M, S) {
    var B = S.board || {}, by = {}; (M.pool || M.list || []).forEach(function (x) { by[x.key] = x; });
    var act = Object.keys(B).filter(function (k) { var st = B[k].st; return st !== 'done' && st !== 'drop'; });
    var slots = Y.scSlots(d) || [], BS = Y.scBest ? Y.scBest(d, 'now') : {}, lv = { bad: 0, warn: 1, good: 2 };
    var lane = {}, other = [];
    act.forEach(function (k) { var sk = slots.some(function(s){return s.k===B[k].slSlot;}) ? B[k].slSlot : laneOf(by[k], k, BS, slots); if (sk) (lane[sk] = lane[sk] || []).push(k); else other.push(k); });
    var order = slots.slice().sort(function (a, b) { return (lv[a.lv] != null ? lv[a.lv] : 1) - (lv[b.lv] != null ? lv[b.lv] : 1) || a.score - b.score; });
    var STG = {}; (Y.SC_STAGES || []).forEach(function (s) { STG[s[0]] = s[2] + ' ' + s[1].replace(/ 중$/, ''); });
    var sortK = function (ks) { return ks.slice().sort(function (a, b) { var oa = B[a].ord, ob = B[b].ord; if (oa != null || ob != null) return (oa == null ? 99 : oa) - (ob == null ? 99 : ob);
      return (B[b].pr || 0) - (B[a].pr || 0) || ((BS[b] && BS[b].ev.total) || 0) - ((BS[a] && BS[a].ev.total) || 0); }); };
    var card = function (k, i, sk) { var b = B[k], pl = by[k], bs = BS[k], rk = i === 0 ? '1순위' : i === 1 ? '2순위' : '플랜 B';
      return '<div class="scl-c' + (i === 0 ? ' p1' : i >= 2 ? ' pb' : '') + '"' + (pl ? ' data-scp="' + esc(k) + '"' : '') + '><span class="rk">' + rk + '</span><span class="stg">' + esc(STG[b.st] || '') + '</span>'
        + (i > 0 ? '<button type="button" class="up" data-sclup="' + esc(k) + '" data-sk="' + esc(sk) + '" title="순위 올리기">▲</button>' : '')
        + '<b class="n">' + esc(b.name || (pl && pl.name) || '') + '</b><small>' + (pl ? (pl.age ? pl.age + '세' : '') + (/\d/.test(Y.scMoneyText(pl)) ? ' · ' + esc(Y.scMoneyText(pl)) : '') + (pl.months != null && pl.months <= 12 ? ' · ' + (pl.months < 0 ? Y.scContract(pl) : '계약 ' + Y.scContract(pl)) : '') : '게임 명단에서 빠졌어요') + '</small>'
        + (bs ? '<span class="gr">' + gradeHtml(d, pl) + '</span>' : '') + '</div>'; };
    var empty = function (sk, what) { return '<div class="scl-e"><span>' + what + ' · <button type="button" data-sclgo="' + esc(sk) + '">자리별 추천에서 채우기 ›</button></span></div>'; };
    var html = '', calm = [], bare = [];
    order.forEach(function (s) {
      var ks = sortK(lane[s.k] || []), st0 = s.st && s.st[0] ? lastName(s.st[0].name) : '';
      if (!ks.length && s.lv === 'good') { calm.push(s.k); return; }
      if (!ks.length) { bare.push(s); return; }   // a needy spot with nobody yet: one chip in the 'still empty' line, not a whole lane
      var need = s.lv === 'bad' || s.lv === 'warn';   // a calm spot shows only its men; empty places only where the spot needs a buy
      // one empty place per lane at most (the next rank to fill), spread over the free columns — no wall of empty boxes
      var cells = ks.slice(0, 3).map(function (k, i) { return card(k, i, s.k); }).join('') + (need && ks.length < 3 ? empty(s.k, ks.length === 0 ? '아직 후보 없음' : ks.length === 1 ? '2순위 · 플랜 B 비어 있음' : '플랜 B 비어 있음').replace('class="scl-e"', 'class="scl-e" style="grid-column:span ' + (3 - ks.length) + '"') : '');
      html += '<div class="scl-lane"><div class="scl-sp"><b>' + esc(s.k) + '</b><i class="' + esc(s.lv || '') + '">● ' + (s.lv === 'bad' ? '보강 먼저' : s.lv === 'warn' ? '조금 아쉬움' : '탄탄') + '</i><small>' + (st0 ? '지금 ' + esc(st0) : '주전 없음') + '</small></div>' + cells + '</div>'
        + (ks.length > 3 ? '<p class="scl-more">이 자리 후보 ' + (ks.length - 3) + '명 더 · 단계별 보기에서 전부</p>' : '');
    });
    if (other.length) html += '<div class="scl-lane"><div class="scl-sp"><b>기타</b><small>지금 포메이션 밖 자리</small></div>' + sortK(other).slice(0, 3).map(function (k, i) { return card(k, i, 'other'); }).join('') + '</div>';
    return '<div class="card scl"><h3>📋 자리별 1·2·3순위<small>급한 자리부터 · 진행 중 ' + act.length + '명</small>' + (Y.scBvSeg ? Y.scBvSeg('lane') : '<button type="button" class="ghost sm scl-vw" data-sclview="stage">단계별 보기</button>') + '</h3>'
      + (bare.length ? '<div class="scl-bare"><span>아직 후보가 없는 급한 자리</span>' + bare.map(function (s) { return '<button type="button" data-sclgo="' + esc(s.k) + '" class="' + esc(s.lv || '') + '">' + esc(s.k) + ' · 🎯 추천 ›</button>'; }).join('') + '</div>' : '')
      + (html || bare.length ? html : '<p class="scu-note">영입 보드가 비어 있어요. FM 영입 명단에 넣거나 자리별 추천에서 선수를 눌러 보드에 넣으면 자리별로 줄 서요.</p>')
      + (calm.length ? '<p class="scl-ok">탄탄한 자리: ' + calm.map(esc).join(' · ') + ' · 지금은 관찰만 해도 돼요</p>' : '')
      + '<p class="scu-note">자리 = 그 선수가 자리별 추천에서 가장 높게 나오는 자리 · ▲로 순위 바꾸기 · 1순위가 무산되면(포기) 2순위가 올라와요 · 카드를 누르면 단계 · 메모 · 이 보드는 야고비에만 저장돼요</p></div>';
  }

  function again() { try { Y.renderScout(S0.data); } catch (e) { } }
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.matches && t.matches('[data-scsim]')) { S0.scSimKey = t.value; S0.scMore = false; again(); } });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-scsimcmp],[data-scsimbd],[data-sclup],[data-sclgo],[data-sclview]'); if (!b) return;
    var d = S0.data; if (!d) return; e.stopPropagation(); e.preventDefault();
    var S = Y.scStore(d), k;
    if ((k = b.getAttribute('data-scsimcmp'))) { var c = (S0.scCmp || []).filter(function (x) { return x !== k; }); c.push(k); S0.scCmp = c.slice(-4); S0.scTab = 'cmp'; again(); return; }
    if ((k = b.getAttribute('data-scsimbd'))) { var M = Y.scModel(d), pl = (M.all || []).filter(function (x) { return x.key === k; })[0]; if (pl && !S.board[k]) { S.board[k] = { st: 'watch', name: pl.name, t: d.gameDate }; Y.scSave(d, S); S0.scS = S; } try { Y.toast('📋', '영입 보드에 넣었어요', pl ? pl.name : '', 'info'); } catch (e2) { } again(); return; }
    if ((k = b.getAttribute('data-sclup'))) { var sk = b.getAttribute('data-sk'), M2 = Y.scModel(d), BS = Y.scBest ? Y.scBest(d, 'now') : {};
      var by2 = {}; (M2.pool || M2.list || []).forEach(function (x) { by2[x.key] = x; }); var SL2 = Y.scSlots(d) || [];
      var ks = Object.keys(S.board).filter(function (x) { var s = S.board[x]; return s.st !== 'done' && s.st !== 'drop' && ((SL2.some(function(t){return t.k===s.slSlot;}) ? s.slSlot : laneOf(by2[x], x, BS, SL2)) || '') === (sk === 'other' ? '' : sk); });
      var cur = lanesOrder(S.board, ks, BS), i = cur.indexOf(k); if (i > 0) { cur.splice(i, 1); cur.splice(i - 1, 0, k); cur.forEach(function (x, j) { S.board[x].ord = j; }); Y.scSave(d, S); S0.scS = S; } void M2; again(); return; }
    if ((k = b.getAttribute('data-sclgo'))) { S0.scSlot = k; S0.scTab = 'rank'; S0.scPurpose = 'now'; again(); window.scrollTo(0, 0); return; }
    if ((k = b.getAttribute('data-sclview'))) { S0.scBoardView = k; again(); }
  }, true);
  function lanesOrder(B, ks, BS) { return ks.slice().sort(function (a, b) { var oa = B[a].ord, ob = B[b].ord; if (oa != null || ob != null) return (oa == null ? 99 : oa) - (ob == null ? 99 : ob); return (B[b].pr || 0) - (B[a].pr || 0) || ((BS[b] && BS[b].ev.total) || 0) - ((BS[a] && BS[a].ev.total) || 0); }); }
  Y.mods.scup = { sim: sim, lanes: lanes, simList: simList };
})();
