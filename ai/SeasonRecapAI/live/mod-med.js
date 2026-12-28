/* 야고비 6.2 · 선수단 › 훈련 🩺 부상 · 복귀 관리 (mod-med.js, med-v1; 6.2 확장팩 ③, jacob 12-11 "골 2D까지 4개 다")
 * 훈련 화면 맨 위 카드 하나 (보고 다음). DLL이 읽은 부상 기록(d.medical: FM 의료 화면에 보이는 것 · 이번 시즌 + 지금 부상)만 쓴다.
 *   ① 돌아온 선수, 몇 분까지: 최근 21일 안에 복귀한 선수의 경기 감각(훈련 화면과 같은 값)으로 권장 출전 시간
 *      감각 55% 아래 → 20~25분 · 70% 아래 → 45분 · 80% 아래이고 4주 넘게 쉬었으면 → 60분. 감각을 모르면 쉰 기간으로만.
 *   ② 지금 부상: 남은 날 → 그쯤 있는 경기 (FM 일정)
 *   ③ 이번 시즌 부상 달력: 달마다 경기 수 + 부상 점 (1주 안 · 1~4주 · 4주+)
 * 많이 뛴 선수(쉬게 할 선수)는 로테이션 판(restRank · 🔄 다음 3경기 선발 계획)이 맡는다: 여기서 다시 세지 않는다.
 * FM 숨은 '부상 잘 당함' 능력치는 읽지 않는다. 읽기 · 안내만. 경기 중(시계가 돌 때)에는 그리지 않는다 (훈련 화면이 그렇듯).
 * 저장 값: careerKey 'medret' (선수가 실제로 돌아온 날 · 부상 기록에는 다친 날만 있어서).
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.med) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cn = function (n) { try { return Y.cleanName ? Y.cleanName(n || '') : String(n || '').trim(); } catch (e) { return String(n || ''); } };
  var ln = function (n) { try { return Y.lastName ? Y.lastName(cn(n)) : cn(n).split(' ').pop(); } catch (e) { return cn(n); } };
  var day = function (s) { return String(s || '').slice(0, 10); };
  var dnum = function (s) { var t = Date.parse(day(s)); return isNaN(t) ? null : Math.round(t / 864e5); };
  var dstr = function (n) { return new Date(n * 864e5).toISOString().slice(0, 10); };
  var md = function (s) { s = day(s); return s ? (+s.slice(5, 7)) + '.' + (+s.slice(8, 10)) : ''; };
  var BACK = 21;
  // FM's duration text → days (upper end): '2~3주' 21, '1주' 7, '며칠' 4, '3개월' 90, '2-3 weeks' 21
  function durDays(t) {
    t = String(t || ''); if (!t) return null;
    if (/며칠|few days|couple of days/i.test(t)) return 4; if (/하루|\ba day\b|(^|\D)1 day\b/i.test(t)) return 1;
    var two = t.match(/(\d+)\s*(개월|달|주|months?|weeks?)\D*?(\d+)\s*(주|일|weeks?|days?)/i);   // '1주 3일'
    if (two) return durDays(two[1] + ' ' + two[2]) + durDays(two[3] + ' ' + two[4]);
    var n = (t.match(/\d+(?:\.\d+)?/g) || []).map(Number), v = n.length ? n[n.length - 1] : 1;
    if (/개월|달|month/i.test(t)) return Math.round(v * 30); if (/주|week/i.test(t)) return v * 7; if (/일|day/i.test(t)) return v;
    return null;
  }
  function len(x) { var n = durDays(x.duration); if (n == null && x.days) n = x.days; return n; }
  function sev(n) { return n == null ? 1 : n <= 7 ? 0 : n <= 28 ? 1 : 2; }
  function store(d) { try { return Y.loadJson(Y.careerKey(d, 'medret'), {}) || {}; } catch (e) { return {}; } }
  function save(d, S) { try { localStorage.setItem(Y.careerKey(d, 'medret'), JSON.stringify(S)); } catch (e) { } }
  // Remember the day a player we saw injured is no longer injured (the log only has the day he got hurt).
  function track(d, M) {
    var S = store(d), now = day(d.gameDate), ch = false; if (!now) return S;
    S.seen = S.seen || {}; S.back = S.back || {};
    var act = {}; (M.log || []).forEach(function (x) { if (x.active && x.player) act[x.player] = x; });
    Object.keys(act).forEach(function (n) { var x = act[n], o = S.seen[n]; if (!o || o.date !== day(x.date)) { S.seen[n] = { what: x.what || '', dur: x.duration || '', date: day(x.date) }; ch = true; } if (S.back[n]) { delete S.back[n]; ch = true; } });
    Object.keys(S.seen).forEach(function (n) { if (act[n]) return; var o = S.seen[n]; S.back[n] = { d: now, what: o.what, dur: o.dur, from: o.date }; delete S.seen[n]; ch = true; });
    var t = dnum(now); Object.keys(S.back).forEach(function (n) { if (t - dnum(S.back[n].d) > 60) { delete S.back[n]; ch = true; } });
    if (ch) save(d, S); return S;
  }
  function sharpOf(R, name) { for (var i = 0; i < (R || []).length; i++) if (R[i].p && R[i].p.name === name) return R[i]; return null; }
  function sq(d, name) { return (d.squad || []).filter(function (p) { return p.name === name; })[0] || null; }
  // returned players with a minutes cap: [{name, what, len, ago, sharp, cap, how}]
  function returns(d, R, all) {
    var M = d.medical; if (!M) return [];
    var S = track(d, M), t = dnum(d.gameDate), out = [], done = {};
    var add = function (name, what, L, backDay, est) {
      if (done[name] || t == null || backDay == null) return; var ago = t - backDay; if (ago < 0 || ago > BACK) return;
      var p = sq(d, name); if (!p || p.injured) return; done[name] = 1;
      var r = sharpOf(R, name), sh = r && r.sharp != null ? Math.round(+r.sharp) : p.sharp != null ? Math.round(+p.sharp) : null;
      var cap = null, how = '';
      if (sh != null) {
        if (sh < 55) { cap = 25; how = '최대 20~25분 · 후반 65분 뒤 투입'; }
        else if (sh < 70) { cap = 45; how = '최대 45분 · 전반만 또는 후반 시작'; }
        else if (sh < 80 && L != null && L >= 28) { cap = 60; how = '최대 60분 · 선발이면 일찍 교체'; }
      } else if (L != null && L >= 28 && ago <= 10) { cap = 45; how = '최대 45분쯤 · 오래 쉬었어요 (경기 감각은 FM에서 확인)'; }
      else if (L != null && L >= 14 && ago <= 7) { cap = 60; how = '최대 60분쯤 · 경기 감각은 FM에서 확인'; }
      if (!cap) return;
      out.push({ name: name, p: p, what: what, len: L, ago: ago, sharp: sh, cap: cap, how: how, est: est });
    };
    Object.keys(S.back || {}).forEach(function (n) { var b = S.back[n]; add(n, b.what, durDays(b.dur), dnum(b.d), false); });
    (M.log || []).forEach(function (x) { if (x.active || !x.player || !x.date) return; var L = len(x); if (L == null) return; add(x.player, x.what, L, dnum(x.date) + L, true); });
    return out.sort(function (a, b) { return a.cap - b.cap || a.ago - b.ago; }).slice(0, all ? 99 : 5);
  }
  // the same cap for other screens (🔄 다음 3경기 선발 계획): sharpness from the training read, else the squad row
  var capC = { k: '', m: {} };
  function capOf(d, name) {
    try {
      if (!d || !d.medical) return null; var k = day(d.gameDate) + '|' + (d.medical.log || []).length;
      if (capC.k !== k || capC.d !== d) { var R = ((d.training && d.training.players) || []).map(function (t) { return { p: { name: t.name }, sharp: t.sharp }; }); capC = { k: k, d: d, m: {} }; returns(d, R, 1).forEach(function (r) { capC.m[r.name] = r.cap; }); }
      return capC.m[name] || null;
    } catch (e) { return null; }
  }
  function matchNear(d, dayN) {
    var best = null; (d.next || []).forEach(function (g) { var n = dnum(g.date); if (n != null && n >= dayN && (!best || n < dnum(best.date))) best = g; });
    return best;
  }
  function matchDays(d) {
    var by = {}; try { var s = Y.loadJson(Y.careerKey(d, 'matches'), {}) || {}; (s.list || []).forEach(function (r) { if (r && r.date) by[day(r.date)] = 1; }); } catch (e) { }
    (d.recent || []).forEach(function (r) { if (r && r.date) by[day(r.date)] = 1; });
    return Object.keys(by);
  }
  function calendar(d) {
    var M = d.medical, log = (M && M.log) || []; if (!log.length) return '';
    var start = null; (d.finance && d.finance.start) && (start = day(d.finance.start));
    var se = String(d.season || '').match(/^(\d{4})/); if (!start && se) start = se[1] + '-07-01';
    var now = day(d.gameDate), mons = []; if (!start || !now) return '';
    for (var y = +start.slice(0, 4), m = +start.slice(5, 7), k = 0; k < 13; k++) { var key = y + '-' + (m < 10 ? '0' : '') + m; if (key > now.slice(0, 7)) break; mons.push(key); m++; if (m > 12) { m = 1; y++; } }
    if (mons.length < 2) return '';
    var gm = {}; matchDays(d).forEach(function (x) { gm[x.slice(0, 7)] = (gm[x.slice(0, 7)] || 0) + 1; });
    var inj = {}; log.forEach(function (x) { var k = day(x.date).slice(0, 7); if (!k || k < mons[0]) return; (inj[k] = inj[k] || []).push(x); });
    var hasG = mons.some(function (k) { return gm[k]; }), mxG = Math.max.apply(null, mons.map(function (k) { return gm[k] || 0; })) || 1;
    var worst = mons.slice().sort(function (a, b) { return (inj[b] || []).length - (inj[a] || []).length || (gm[b] || 0) - (gm[a] || 0); })[0];
    var cols = mons.map(function (k) {
      var L = inj[k] || [], g = gm[k] || 0;
      var dots = L.map(function (x) { var s = sev(len(x)); return '<i class="md-dot md-s' + s + '" title="' + esc(cn(x.player) + ' · ' + (x.what || '') + (x.duration ? ' (' + x.duration + ')' : '') + ' · ' + md(x.date)) + '"></i>'; }).join('');
      return '<div class="md-m"><div class="md-dots">' + dots + '</div>' + (hasG ? '<div class="md-g"><u style="height:' + Math.max(2, Math.round(g / mxG * 26)) + 'px"></u></div>' : '') + '<small>' + (+k.slice(5)) + '월</small>' + (hasG ? '<small class="md-gn">' + (g ? g + '경기' : '–') + '</small>' : '') + '</div>';
    }).join('');
    var wl = (inj[worst] || []).length, tip = wl >= 3 ? '📌 ' + (+worst.slice(5)) + '월에 ' + wl + '번' + (gm[worst] ? ' — ' + gm[worst] + '경기 있던 달' : '') + '. 경기 몰리는 달 앞에서는 로테이션을 미리 짜 두면 좋아요.' : '';
    return '<div class="md-cal"><div class="md-ch"><b>이번 시즌 부상 달력</b><small>' + (hasG ? '막대 = 경기 수 · ' : '') + '점 = 부상</small><span class="md-lg"><i class="md-dot md-s0"></i>1주 안 <i class="md-dot md-s1"></i>1~4주 <i class="md-dot md-s2"></i>4주+</span></div><div class="md-ms">' + cols + '</div>' + (tip ? '<p class="md-tip">' + tip + '</p>' : '') + '</div>';
  }
  function card(d, R) {
    var M = d.medical; if (!M) return '';
    addCss();
    var t = dnum(d.gameDate), rows = returns(d, R); Y.mods.med._last = rows;
    var act = (M.log || []).filter(function (x) { return x.active; });
    var cal = calendar(d), total = M.total != null ? M.total : (M.log || []).length;
    if (!rows.length && !act.length && !cal) return '';
    var open = (function () { try { return localStorage.getItem('yagobi.med.fold') !== '0'; } catch (e) { return true; } })();
    var sub = ['지금 부상 ' + act.length + '명', rows.length ? '복귀 관리 ' + rows.length + '명' : '', total ? '이번 시즌 부상 ' + total + '번' : ''].filter(Boolean).join(' · ');
    var head = '<h3>🩺 부상 · 복귀 관리<small>' + sub + ' — 보이는 숫자만 (경기 감각 · FM 부상 기록)</small><button type="button" class="md-fold" data-medfold>' + (open ? '접기' : '펼치기') + '</button></h3>';
    if (!open) return '<div class="card md-card" id="md-card">' + head + '</div>';
    var tbl = rows.length ? '<div class="md-sub">돌아온 선수, 몇 분까지 <small>경기 감각으로 정해요 · 🔄 다음 3경기 선발 계획에도 같은 배지</small></div><div class="md-t"><div class="md-r md-hd"><span>선수</span><span>다쳤던 곳</span><span>복귀</span><span>경기 감각</span><span>권장 출전</span></div>'
      + rows.map(function (r) {
        var sc = r.sharp == null ? '' : r.sharp < 55 ? 'md-bad' : r.sharp < 70 ? 'md-warn' : 'md-mid';
        return '<div class="md-r"><span><b>' + esc(cn(r.name)) + '</b><small>' + esc([r.p.age ? r.p.age + '세' : '', r.p.pos || ''].filter(Boolean).join(' · ')) + '</small></span><span>' + esc(r.what || '부상') + (r.len ? ' <small>(' + (r.len >= 28 ? Math.round(r.len / 7) + '주' : r.len >= 7 ? Math.round(r.len / 7) + '주' : r.len + '일') + ')</small>' : '') + '</span>'
          + '<span>' + (r.ago === 0 ? '오늘' : r.ago < 7 ? r.ago + '일 전' : Math.round(r.ago / 7) + '주 전') + (r.est ? '<small>추정</small>' : '') + '</span><span class="' + sc + '">' + (r.sharp != null ? '<b>' + r.sharp + '%</b><u class="md-bar"><u style="width:' + r.sharp + '%"></u></u>' : '<small>FM에서 확인</small>') + '</span>'
          + '<span><b class="md-cap md-c' + r.cap + '">⏱ ' + r.cap + '′</b> ' + esc(r.how) + '</span></div>';
      }).join('') + '</div>' : '';
    var now = act.length ? '<p class="md-now"><b>🚑 지금 부상</b> ' + act.slice(0, 6).map(function (x) {
      var dd = +x.days > 0 ? +x.days : null, iv = (d.injuries || []).filter(function (y) { return y && y.player === x.player && y.duration; })[0], du = x.duration && !/^\s*0\s*일?\s*$/.test(x.duration) ? x.duration : iv ? iv.duration : '';   // med-days-v1 (PC 12-28: three men '0일 남음'): FM gives a span, not a day
      var g = dd != null && t != null ? matchNear(d, t + dd) : null;
      return '<span><b>' + esc(ln(x.player)) + '</b> ' + esc(x.what || '') + (dd != null ? ' · ' + dd + '일 남음' : du ? ' · ' + esc(du) : '') + (g ? ' → ' + md(g.date) + ' ' + esc(g.opp || '') + '전쯤 복귀' : '') + '</span>';
    }).join(' · ') + (act.length > 6 ? ' 외 ' + (act.length - 6) + '명' : '') + '</p>' : '';
    var note = '<p class="md-note">많이 뛴 선수(쉬게 할 선수)는 로테이션 판과 🔄 다음 3경기 선발 계획이 맡아요. FM 숨은 \'부상 잘 당함\' 능력치는 읽지 않아요.' + (M.partial ? ' 지난 부상 일부는 FM이 아직 안 보여줘서 빠졌을 수 있어요.' : '') + '</p>';
    return '<div class="card md-card" id="md-card">' + head + '<div class="md-grid' + (cal ? '' : ' md-one') + '"><div>' + (tbl || '<p class="md-none">✅ 최근 3주 안에 돌아와서 출전 시간을 챙길 선수는 없어요.</p>') + now + '</div>' + cal + '</div>' + note + '</div>';
  }
  var css = false;
  function addCss() {
    if (css) return; css = true; var s = document.createElement('style'); s.id = 'med-css';   // style-id-v1: 'md-css' is mod-matchday.js's id, whose guard skipped its own CSS after this
    s.textContent = [
      '.md-card h3{display:flex;align-items:baseline;gap:8px}.md-card h3 small{flex:1}.md-card .md-fold{font:inherit;font-size:12px;padding:2px 10px;border-radius:6px;border:1px solid var(--line);background:transparent;color:inherit;cursor:pointer}',
      '.md-card .md-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:14px;align-items:start}.md-card .md-grid.md-one{grid-template-columns:1fr}@media (max-width:1180px){.md-card .md-grid{grid-template-columns:1fr}}',
      '.md-card .md-sub{font-weight:700;font-size:13px;margin:0 0 6px}.md-card .md-sub small{color:var(--muted);font-weight:600;font-size:12px;margin-left:6px}',
      '.md-card .md-t{display:grid;gap:2px}.md-card .md-r{display:grid;grid-template-columns:minmax(120px,1.3fr) minmax(90px,1.1fr) 70px 92px minmax(170px,2fr);gap:8px;align-items:center;padding:5px 6px;border-radius:6px;font-size:13px}',
      '.md-card .md-r:not(.md-hd){background:var(--panel2,rgba(var(--uin24r, 127, 127, 127), .06))}.md-card .md-hd{color:var(--muted);font-size:12px;font-weight:700;padding-top:0;padding-bottom:0}',
      '.md-card .md-r small{display:block;color:var(--muted);font-size:12px}.md-card .md-r:not(.md-hd)>span:last-child{font-size:13px;line-height:1.4}.md-card .md-r>span{min-width:0}',
      '.md-card .md-bar{display:block;height:4px;border-radius:2px;background:var(--line);margin-top:3px;text-decoration:none}.md-card .md-bar u{display:block;height:4px;border-radius:2px;background:currentColor}',
      '.md-card .md-bad{color:var(--bad,var(--uic1_13_2, #e5604f))}.md-card .md-warn{color:var(--warn,var(--uic2_16_1, #f5a524))}.md-card .md-mid{color:var(--ink,inherit)}',
      '.md-card .md-cap{display:inline-block;padding:0 6px;border-radius:6px;font-variant-numeric:tabular-nums;margin-right:4px}.md-card .md-c25{background:rgba(var(--uic1_13_2r, 239, 83, 80), .18)}.md-card .md-c45{background:rgba(var(--uic2_16_1r, 245, 165, 36), .18)}.md-card .md-c60{background:rgba(var(--uin24r, 127, 127, 127), .18)}',
      '.md-card .md-now{margin:8px 0 0;font-size:13px;line-height:1.6}.md-card .md-none{margin:0;font-size:13px;color:var(--muted)}',
      '.md-card .md-cal{background:var(--panel2,rgba(var(--uin24r, 127, 127, 127), .06));border:1px solid var(--line);border-radius:8px;padding:8px 10px}',
      '.md-card .md-ch{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;font-size:13px}.md-card .md-ch small{color:var(--muted);font-size:12px}.md-card .md-lg{margin-left:auto;font-size:11px;color:var(--muted);display:flex;align-items:center;gap:3px}',
      '.md-card .md-ms{display:flex;gap:3px;margin-top:6px}.md-card .md-m{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px}',
      '.md-card .md-dots{display:flex;flex-wrap:wrap-reverse;justify-content:center;align-content:flex-start;gap:2px;height:26px;width:100%;max-width:34px}',
      '.md-card .md-dot{display:inline-block;width:8px;height:8px;border-radius:50%}.md-card .md-s0{background:var(--uic9_15_1, #8fb3ff)}.md-card .md-s1{background:var(--warn,var(--uic2_16_1, #f5a524))}.md-card .md-s2{background:var(--bad,var(--uic1_13_2, #e5604f))}',
      '.md-card .md-g{height:28px;width:100%;display:flex;align-items:flex-end;justify-content:center}.md-card .md-g u{display:block;width:min(18px,60%);background:var(--line);border-radius:2px 2px 0 0}',
      '.md-card .md-m small{color:var(--muted);font-size:11px;white-space:nowrap}.md-card .md-m .md-gn{font-size:11px}',
      '.md-card .md-tip{margin:6px 0 0;font-size:13px}.md-card .md-note{margin:8px 0 0;font-size:12px;color:var(--muted)}'
    ].join('');
    document.head.appendChild(s);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-medfold]'); if (!b) return; e.preventDefault();
    try { localStorage.setItem('yagobi.med.fold', localStorage.getItem('yagobi.med.fold') === '0' ? '1' : '0'); } catch (er) { }
    var el = document.getElementById('md-card'), D = Y.data ? Y.data() : null;
    if (el && D) { var t = document.createElement('div'); t.innerHTML = card(D, Y.mods.med._R); if (t.firstChild) el.replaceWith(t.firstChild); }
  });
  Y.mods.med = { card: function (d, R) { Y.mods.med._R = R; return card(d, R); }, cap: capOf, durDays: durDays, _last: [] };
})();
