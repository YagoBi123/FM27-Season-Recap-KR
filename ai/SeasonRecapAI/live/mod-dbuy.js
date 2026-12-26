/* Yagobi 6 — 💷 데이터 영입 (dbuy-v1, jacob 12-11 "브라이튼 스카우팅시스템이나 머니볼시스템도 야고비에 넣을수있나" → ①②③ picked with ④).
   Loaded the first time the scouting list draws, the desk's 💷 주급 · 팔 선수 tab opens, or 홈 sits in an open transfer window
   (never during a live match). Visible values only: FM's public value range, wage, contract, age, season numbers and xG.
   No hidden attributes, no CA/PA, never TransferValueRange.SortValue. Nothing is sent to FM.
   ① value(d, rows): 🎯 추천's 💷 가성비 order — quality (role fit, else the scouting score) for each £ he costs. Cost = FM value
      midpoint (0 for a free agent) + half of three years' wage, the same cost scEval's 가성비 part uses. Candidates clearly below the
      man there now (▼, SC_UP 12) are not ranked by price: a cheap backup is not a bargain.
   ② mark(d, rows): 🔍 저평가 — clearly better than his price among this spot's candidates (quality rank − FM value rank ≥ 30
      points), or a forward who scored well under his xG (bad luck keeps the price down); the reasons go in the chip's tooltip.
   ③ sell(d): 📈 지금 팔면 제일 비쌀 선수 for our squad (two signals or more: peak age, 31+, goals well over xG, contract ≤ 2 years,
      little play for a high value, big rise since we bought him) with 🔁 who takes over (inside the squad first, then 🎯 추천's top
      pick for the spot), and 🔒 the young regulars to keep. sellTop(d) gives the 감독 체크리스트 row its names. */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y || Y.mods.dbuy)return;
var H = window.YG_LG ? window.YG_LG():{},esc = Y.esc || H.esc,num = Y.num || H.num || function(n){return String(n);};
var UP = 12,FWD ={ST:1,W:1,AM:1};
var CSS = '.dbs{container-type:inline-size}.dbs h3 small{font-weight:600}'
+ '.dbs-r{display:grid;grid-template-columns:minmax(150px,1fr) auto minmax(0,1.7fr) minmax(150px,1.05fr);gap:6px 14px;align-items:center;padding:9px 2px;border-top:1px solid var(--line)}.dbs-r:first-of-type{border-top:0}'
+ '.dbs-who{display:flex;align-items:center;gap:8px;min-width:0}.dbs-who>span{min-width:0}.dbs-who b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dbs-who small{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+ '.dbs-v{font-size:12px;font-weight:800;padding:3px 8px;border-radius:7px;white-space:nowrap;border:1px solid var(--line)}.dbs-v.now{background:rgba(var(--uic1_13_2r, 239, 68, 68),.16);color:var(--uic1_15_1, #ff9aa2)}.dbs-v.last,.dbs-v.renew{background:rgba(var(--uic3_17_1r, 245, 200, 75),.16);color:var(--uic3_17_1, #f2c95c)}.dbs-v.think{background:var(--soft);color:var(--ink)}'
+ '.dbs-why{display:flex;flex-wrap:wrap;gap:4px 6px;min-width:0}.dbs-why span{font-size:12px;padding:2px 7px;border-radius:6px;background:var(--soft);border:1px solid var(--line);color:var(--ink)}.dbs-why span.k{border-color:rgba(var(--uic3_17_1r, 245, 200, 75),.6)}'
+ '.dbs-suc{font-size:13px;min-width:0;display:grid;gap:3px}.dbs-suc b{font-weight:800}.dbs-suc small{color:var(--muted);font-size:12px}.dbs-suc button{justify-self:start;font:inherit;font-size:12px;padding:2px 8px;border-radius:7px;border:1px solid var(--line);background:var(--soft);color:var(--acc, var(--uic9_15_1, #7fb0ff));cursor:pointer;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dbs-suc button:hover{border-color:var(--acc, var(--uic9_15_1, #7fb0ff))}'
+ '.dbs-keep{margin:10px 0 0;padding:8px 10px;border-radius:9px;background:var(--soft);border:1px solid var(--line);font-size:13px}.dbs-keep i{font-style:normal;font-weight:800;color:var(--uic5_14_1, #3fbf7f);margin-right:6px}.dbs-keep em{font-style:normal;color:var(--muted);font-size:12px}'
+ '.dbs-note{font-size:12px;color:var(--faint, var(--muted));margin:8px 0 0}.dbs-none{font-size:13px;color:var(--muted);margin:4px 0}'
+ 'html[data-theme="light"] .dbs-v.now{color:var(--uic1_9_2, #a3241a)}html[data-theme="light"] .dbs-v.last,html[data-theme="light"] .dbs-v.renew{color:var(--uic3_9_1, #7a5a00)}html[data-theme="light"] .dbs-keep i{color:var(--uic5_9_1, #14603a)}'
+ '@container (max-width:760px){.dbs-r{grid-template-columns:minmax(0,1fr) auto}.dbs-why,.dbs-suc{grid-column:1/-1}}'
+ '.sc-undb{font-size:12px;padding:4px 10px;margin-left:8px}.sc-undb.on{background:rgba(var(--uic5_14_1r, 63, 191, 127),.18);border-color:var(--uic5_14_1, #3fbf7f);color:var(--ink)}';
function css(){if(document.getElementById('dbuy-css'))return;var s = document.createElement('style');s.id = 'dbuy-css';s.textContent = CSS; document.head.appendChild(s); }
  css();
  function money(d, v) { try { return Y.moneyShown(v); } catch (e) { return '£' + num(Math.round(v)); } }
  function free(pl) { var r = pl.raw || {}; return !pl.mine && (!r.club || /팀\s*없음|무소속|free\s*agent|자유\s*계약/i.test(String(r.club))); }
  function quality(r) { var e = r.ev || {}; return e.fit != null ? e.fit - (e.adj || 0) : e.total; }   // sc-capa-v1: same age / back-line adjustment as the row
  // what he costs us: the fee (FM's value midpoint; nothing for a free agent) + half of three years' wage (scEval's 가성비 part)
  function cost(pl, mode) {
    var fee = free(pl) ? 0 : pl.value, wage = pl.wage;
    // xai: keep the two budget lines separate, including an unknown wage.
    if (mode === 'parts') return { fee: fee, wage: wage };
    if (pl.value == null && wage == null) return null;
    return (fee || 0) + (Y.scWageCost ? Y.scWageCost(wage) : (wage || 0) * 52 * 3 * 0.5);   // val-money-v1: same money and same sum as scEval
  }
  function pctRank(arr, v) { if (!arr.length || v == null) return null; var lo = 0, eq = 0; arr.forEach(function (x) { if (x < v) lo++; else if (x === v) eq++; }); return Math.round((lo + eq / 2) / arr.length * 100); }
  function lastName(n) { try { return Y.lastName(n); } catch (e) { return n; } }

  // ① 💷 가성비: same rows as 지금 주전감, ordered by quality per £ (only those not clearly below our starter)
  function value(d, rows) {
    var M = Y.scModel(d), sc = M.scale || 1;
    rows.forEach(function (r) {
      var q = quality(r), c = cost(r.pl), ok = q != null && !r.pl.mine && (r.up == null ? q >= 50 : r.up > -UP);
      r.dv = { q: q, c: c, ok: ok, k: ok && c != null ? (q - 40) / Math.max(c / sc, 0.05) : ok ? -1 : -2 };
    });
    var R = rows.filter(function (r) { return r.dv.k >= 0; }).sort(function (a, b) { return b.dv.k - a.dv.k; });
    R.forEach(function (r, i) { r.dv.n = i + 1; });
    rows.forEach(function (r) {
      var c = r.dv.c, g = Y.scGrade ? Y.scGrade(r.dv.q) : '';
      if (r.dv.n) r.ev.dvc = ['b', '💷 ' + r.dv.n + '위 · 약 ' + money(d, c), '가성비 ' + r.dv.n + '위 (이 자리 후보 ' + R.length + '명 중) · 점수 ' + (g || '–') + ' · 드는 돈 약 ' + money(d, c) + ' = FM 몸값 중간값' + (free(r.pl) ? ' (자유 계약이라 0)' : '') + ' + 주급 3년치의 절반'];
      else if (r.dv.ok) r.ev.dvc = ['', '💷 몸값 모름', 'FM이 몸값 · 주급을 아직 안 보여 줘서 가성비 순위에 못 넣었어요 · 스카우트를 보내면 보여요'];
      else r.ev.dvc = ['', '💷 순위 밖', '지금 주전보다 확실히 낮아서 (▼) 싸도 가성비 순위에 넣지 않았어요 · 백업용'];
    });
    return rows.slice().sort(function (a, b) { return b.dv.k - a.dv.k; });
  }
  // ② 🔍 저평가: quality rank vs FM's value rank among this spot's candidates (+ xG luck), reasons for the tooltip
  function mark(d, rows) {
    var C = rows.filter(function (r) { return !r.pl.mine && quality(r) != null; }), Q = C.map(quality), V = C.filter(function (r) { return r.pl.value != null; }).map(function (r) { return r.pl.value; });
    if (C.length < 4) return;
    C.forEach(function (r) {
      var pl = r.pl, e = r.ev, q = quality(r), qp = pctRank(Q, q), vp = pl.value != null && V.length >= 4 ? pctRank(V, pl.value) : null, why = [], hit = false;
      if (e.wb && (e.rel || 0) < 0.45) return;   // a 🌍 man with few minutes: his numbers say too little
      if (vp != null && q >= 50 && qp >= 60 && qp - vp >= 30) { hit = true; why.push('실력은 이 자리 후보 상위 ' + Math.max(1, 100 - qp) + '% · 몸값은 하위 ' + Math.max(1, vp) + '%'); }
      var st = pl.raw && pl.raw.st, xg = st && st.xg, g = pl.raw && pl.raw.goals;
      if (FWD[e.group] && xg != null && xg >= 3 && g != null && g <= xg - 2 && pl.minutes >= 900 && qp >= 50) { hit = true; why.push('xG ' + num(xg, 1) + '인데 ' + g + '골 · 운이 나빴던 쪽이라 몸값이 덜 올랐을 수 있어요'); }
      if (!hit) return;
      if (pl.months != null && pl.months >= 0 && pl.months <= 12) why.push('계약 ' + pl.months + '개월 남음');
      if (pl.lvl != null && pl.lvl < 0.9) why.push('더 약한 리그 선수예요 · 성적은 리그 수준만큼 낮춰서 봤어요');
      if (pl.age && pl.age >= 19 && pl.age <= 23) why.push(pl.age + '세 · 나중에 되팔 값도 있어요');
      e.under = why.join(' · ') + ' · FM이 보여 주는 값만 써요';
    });
  }

  // ③ 📈 팔 때 체크
  function ymdMonths(d, c) { var a = Date.parse(c), b = Date.parse(d.gameDate); return isNaN(a) || isNaN(b) ? null : Math.round((a - b) / 2629800000); }
  function sellRows(d, all) {
    var sq = (d.squad || []).filter(function (p) { return p && p.name && !p.loanedIn; }), mx = Math.max.apply(null, sq.map(function (p) { return p.minutes || 0; }).concat([1]));
    var S = {}; ((d.stats && d.stats.players) || []).forEach(function (x) { if (x && x.s) { if (x.id != null) S['i' + x.id] = x.s; S['n' + H.cleanName(x.name || '')] = x.s; } });
    var K = {}; (((d.extras || {}).stocks) || []).forEach(function (s) { if (s && s.name) K[H.cleanName(s.name)] = s; });
    var val = function (p) { var a = Y.parseMoney(p.valueMin), b = Y.parseMoney(p.valueMax); return a != null && b != null ? (a + b) / 2 : a != null ? a : b; };
    var V = sq.map(val).filter(function (v) { return v != null; }), rated = sq.filter(function (p) { return (p.minutes || 0) >= mx * 0.4 && p.rating; }).map(function (p) { return p.rating; }).sort(function (a, b) { return a - b; }), med = rated.length ? rated[Math.floor(rated.length / 2)] : 6.8;
    var out = [], keep = [];
    sq.forEach(function (p) {
      var n = H.cleanName(p.name), age = p.age || 0, gk = Y.dkPos(p.pos) === 'GK', sh = (p.minutes || 0) / mx, st = S['i' + p.id] || S['n' + n], m = ymdMonths(d, p.contract), v = val(p), vp = v != null && V.length >= 6 ? pctRank(V, v) : null, sig = [], pts = 0, k = K[n];
      if (age >= (gk ? 29 : 27) && age <= (gk ? 31 : 29) && sh >= 0.3) { sig.push(['', '정점 나이 ' + age + '세 · 몸값이 제일 높을 때']); pts++; }
      var old = age >= (gk ? 33 : 31) && sh >= 0.3; if (old) { sig.push(['', age + '세 · 해마다 몸값이 떨어지는 나이']); pts++; }
      if (st && st.xg != null && st.xg >= 3 && (p.goals || 0) >= st.xg + 3) { sig.push(['k', 'xG ' + num(st.xg, 1) + '인데 ' + p.goals + '골 · 다음 시즌엔 덜 넣을 확률이 높아요']); pts += 2; }
      // dbuy-key-v1 (Fable FIX-1): a key regular (half the minutes or more, rating at the team median or better) is not 'sell now' just
      // for his age and contract: renew first, sell only if he will not sign
      var key = sh >= 0.5 && (p.rating || 0) >= med && !old;
      if (m != null && m <= 24 && m >= 0) { sig.push([m <= 12 ? 'k' : '', '계약 ' + m + '개월 · ' + (key ? '재계약하거나 지금 팔거나' : m <= 12 ? '이대로면 공짜로 떠날 수 있어요' : '짧아질수록 값이 떨어져요')]); pts += m <= 12 ? 2 : 1; }
      if (sh < 0.35 && vp != null && vp >= 60 && age >= 22) { sig.push(['', '출전 ' + Math.round(sh * 100) + '%인데 몸값은 팀 상위 ' + Math.max(1, 100 - vp) + '%']); pts++; }
      if (k && k.change >= 50) { sig.push(['', '산 값보다 ▲' + Math.round(k.change) + '% (' + (k.buy || '') + ' → ' + (k.now || '') + ')']); pts++; }
      if (age <= 23 && sh >= 0.5 && (p.rating || 0) >= med) { keep.push({ p: p, n: n, sh: sh }); return; }
      if (sig.length < 2) return;
      var lab = old && m != null && m <= 24 ? ['last', '마지막 기회'] : key ? (m != null && m <= 24 && m >= 0 ? ['renew', '재계약 먼저'] : ['think', '고민']) : pts >= 3 ? ['now', '지금 팔 때'] : ['think', '고민'];
      out.push({ p: p, n: n, age: age, sh: sh, sig: sig, pts: pts, lab: lab, v: v });
    });
    var LO = { now: 0, last: 1, renew: 2, think: 3 }; out.sort(function (a, b) { return LO[a.lab[0]] - LO[b.lab[0]] || b.pts - a.pts || (b.v || 0) - (a.v || 0); });
    keep.sort(function (a, b) { return (b.p.rating || 0) - (a.p.rating || 0); });
    return { rows: all ? out : out.slice(0, 4), keep: keep.slice(0, 3), sq: sq, mx: mx };
  }
  function heir(d, R, x) {
    var k = Y.dkPos(x.p.pos), bad = {}; R.rows.forEach(function (r) { bad[r.n] = 1; });
    var h = R.sq.filter(function (q) { var n = H.cleanName(q.name); return !bad[n] && n !== x.n && Y.dkPos(q.pos) === k && (q.age || 99) < x.age && !q.injured; })
      .sort(function (a, b) { return (b.rating || 0) * (0.5 + (b.minutes || 0) / R.mx) - (a.rating || 0) * (0.5 + (a.minutes || 0) / R.mx); })[0];
    var slot = null, top = null;
    try { var SL = Y.scSlots(d); slot = SL.filter(function (s) { return s.st.some(function (q) { return H.cleanName(q.name || '') === x.n; }); })[0] || SL.filter(function (s) { return s.k === k; })[0] || null;
      if (slot) top = Y.scRank(d, slot, 'now').filter(function (r) { return !r.pl.mine && !r.ev.wb && !Y.scBlocked(r.pl) && !Y.scOver(d, r.pl); })[0] || null; } catch (e) { }
    return { h: h, slot: slot, top: top };
  }
  function face(p) { try { return H.faceHtml(p.id, p.name, 'face', 'me'); } catch (e) { return ''; } }
  function sell(d) {
    var R = sellRows(d);
    try { H.saveJson(H.careerKey(d, 'dbsell'), { at: d.gameDate, r: R.rows.slice(0, 3).map(function (x) { return [x.n, x.lab[1]]; }) }); } catch (e) { }
    var body = R.rows.length ? R.rows.map(function (x) {
      var p = x.p, s = heir(d, R, x), pos = H.posName ? H.posName(p.pos) : p.pos;
      var suc = (s.h ? '<span>팀 안: <b data-pid="' + esc(s.h.name) + '">' + esc(lastName(s.h.name)) + '</b> <small>' + (s.h.age || '?') + '세 · ' + (s.h.apps || 0) + '경기' + (s.h.rating ? ' · 평점 ' + num(s.h.rating, 2) : '') + '</small></span>' : '<span><small>팀 안엔 같은 자리 후배가 없어요</small></span>')
        + (s.slot ? '<button type="button" data-dbgo="' + esc(s.slot.k) + '" title="이적시장 › 스카우팅 › 자리별 추천에서 이 자리 순위를 열어요">' + (s.top ? '밖: ' + esc(lastName(s.top.pl.name)) + ' ' + (Y.scGrade(s.top.ev.total) || '') + ' · 🎯 추천 보기 →' : '🎯 이 자리 추천 보기 →') + '</button>' : '')
        + '<button type="button" data-dbsim="' + esc(x.n) + '" title="이적시장 › 스카우팅 › 🧬 닮은 선수: 이 선수와 스타일이 비슷한 후보">🧬 닮은 스타일 후보 →</button>';   // scout-up-v1 S1
      return '<div class="dbs-r"><span class="dbs-who">' + face(p) + '<span><b data-pid="' + esc(p.name) + '">' + esc(x.n) + '</b><small>' + esc([fmtPos642(pos), x.age ? x.age + '세' : '', (p.apps || 0) + '경기 ' + (p.goals || 0) + '골', p.rating ? '평점 ' + num(p.rating, 2) : ''].filter(Boolean).join(' · ')) + '</small></span></span>'
        + '<span class="dbs-v ' + x.lab[0] + '">' + x.lab[1] + '</span><span class="dbs-why">' + x.sig.map(function (g) { return '<span class="' + g[0] + '">' + esc(g[1]) + '</span>'; }).join('') + '</span><span class="dbs-suc">' + suc + '</span></div>';
    }).join('') : '<p class="dbs-none">지금은 팔 때 신호가 2개 이상인 선수가 없어요. 몸값이 오르는 중이거나 한창 뛰는 선수들이에요.</p>';
    var keep = R.keep.length ? '<p class="dbs-keep"><i>🔒 팔지 마요 · 값 오르는 중</i>' + R.keep.map(function (k) { return '<b data-pid="' + esc(k.p.name) + '">' + esc(lastName(k.p.name)) + '</b> <em>' + k.p.age + '세 · 출전 ' + Math.round(k.sh * 100) + '%' + (k.p.rating ? ' · 평점 ' + num(k.p.rating, 2) : '') + '</em>'; }).join(' · ') + '</p>' : '';
    return '<div class="card dbs"><h3>📈 지금 팔면 제일 비쌀 선수<small>신호 2개 이상 · 팔기 전에 대신할 선수부터 확인</small></h3>' + body + keep
      + '<p class="dbs-note">ⓘ 신호: 정점 나이 (27~29세, GK 29~31) · 31세 이상 · xG보다 3골 이상 많이 넣음 · 계약 2년 이하 · 덜 뛰는데 몸값 높음 · 산 값보다 50% 넘게 오름. FM이 보여 주는 값만 써요. 파는 건 FM에서 직접 해요. ' + (window.YG.fmGo ? window.YG.fmGo('screen', 'transfer', 'FM 이적 열기') : '') + '</p></div>';
  }
  function sellTop(d) { try { var R = sellRows(d); return R.rows.filter(function (x) { return x.lab[0] !== 'think'; }).slice(0, 3); } catch (e) { return []; } }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-scunder],[data-dbgo],[data-dbsim]'); if (!b) return;
    var st = Y.state; if (!st) return;
    if (b.hasAttribute('data-dbsim')) { var nm = b.getAttribute('data-dbsim'), M = Y.scModel(st.data), me = (M.mine || []).filter(function (x) { return H.cleanName(x.name) === nm; })[0]; st.scSimKey = me ? me.key : null; st.scTab = 'sim'; st.scMore = false; Y.go('scout'); try { Y.renderScout(); } catch (x) { } window.scrollTo(0, 0); return; }
    if (b.hasAttribute('data-scunder')) { st.scUnder = !st.scUnder; st.scMore = false; Y.renderScout(); return; }
    st.scSlot = b.getAttribute('data-dbgo'); st.scTab = 'rank'; st.scMore = false; st.scUnder = false; st.scHungry = false; Y.go('scout'); try { Y.renderScout(); } catch (x) { } window.scrollTo(0, 0);
  });
  Y.mods.dbuy = { value: value, mark: mark, sell: sell, sellTop: sellTop, cost: cost, sellRows: sellRows,
    contractHint: function () { return Y.mods.xai.band.apply(null, arguments); } };   // xai · first open via modPiece
})();
