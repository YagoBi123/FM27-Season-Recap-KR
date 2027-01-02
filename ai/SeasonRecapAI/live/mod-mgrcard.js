/* 야고비 6 — 🎓 감독 성적표 · 📈 성장 기록 (mod-mgrcard.js, FM Legacy study 1·2, jacob 12-13 card "1·2·3")
   · card  기록실 › 감독 연대기: one season in six subjects (영입 · 키우기 · 임대 · 살림 · 성적 · 기회 나누기), each 0–100,
           and their average as the season's score + grade, the season's four players, and the seasons kept before.
   · mini  시즌 결산 (오른쪽, 시즌 성적표 아래): the same numbers in one line of chips.
   · page  시즌 결산 이미지: one page (with 칼럼 · 성적표, the same ✓ in 넣을 장).
   · grow  선수단 › 선수 › 📈 성장 기록: every player of ours since 야고비 first saw him → now (카드 능력, from visible attributes).
   The six subjects use the same rules as the in-FM recap (ReportBuilder.Subjects.cs, Ctrl+F6 · 결산만): one calculator.
   Only what FM shows: no CA/PA, no hidden attributes, nothing sent to FM. Loaded when one of those screens opens.
   Its only store: careerKey 'mgrcard' = { s: { '<season>|<club>': { t, g, p: { buy, grow, loan, money, result, rot }, at } } }. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.mgrcard || !window.YG_MG) return;
  var M = window.YG_MG(), esc = M.esc, num = M.num;
  var CSS = '.mgc{container-type:inline-size}.mgc h3 small{font-weight:600}'
    + '.mgc-top{display:flex;align-items:center;gap:16px;margin:4px 0 12px}.mgc-n{font-size:52px;font-weight:900;line-height:1;color:var(--uic3_17_1,#e9c46a);font-variant-numeric:tabular-nums;min-width:74px}'
    + '.mgc-t b{display:block;font-size:15px;font-weight:850}.mgc-t p{margin:3px 0 0;font-size:13.5px;line-height:1.45;color:var(--ink)}.mgc-t em{font-style:normal;font-size:12.5px;font-weight:800}.mgc-t em.up{color:var(--uic5_14_1,#3fbf7f)}.mgc-t em.dn{color:var(--uic1_13_2,#e5604f)}.mgc-t em.eq{color:var(--muted)}'
    + '.mgc-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.mgc-s{border:1px solid var(--line);border-radius:8px;padding:9px 11px;min-width:0;background:var(--soft)}'
    + '.mgc-s span{display:block;font-size:12.5px;font-weight:750;color:var(--muted)}.mgc-s b{display:block;font-size:24px;font-weight:900;line-height:1.15;font-variant-numeric:tabular-nums;color:var(--uic3_17_1,#e9c46a)}.mgc-s.na b{color:var(--muted);font-size:18px}.mgc-s.lo b{color:var(--uic1_13_2,#e5604f)}.mgc-s.lo i s{background:var(--uic1_13_2,#e5604f)}.mgc-s.md b{color:var(--ink)}.mgc-s.md i s{background:var(--uin27,#8b95a5)}@container (min-width:1250px){.mgc-g{grid-template-columns:repeat(6,minmax(0,1fr))}}'
    + '.mgc-s i{display:block;height:5px;border-radius:3px;background:var(--line);margin:5px 0 5px;overflow:hidden}.mgc-s i s{display:block;height:100%;border-radius:3px;background:var(--uic3_17_1,#e9c46a)}.mgc-s small{display:block;font-size:12px;line-height:1.35;color:var(--muted);overflow-wrap:anywhere}'
    + '.mgc-p{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:8px}.mgc-p>div{border:1px solid var(--line);border-radius:8px;padding:7px 10px;min-width:0}.mgc-p small{display:block;font-size:12px;color:var(--muted);font-weight:700}.mgc-p b{display:block;font-size:14px;font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.mgc-past{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;align-items:center;font-size:12.5px;color:var(--muted)}.mgc-past u{text-decoration:none;border:1px solid var(--line);border-radius:999px;padding:2px 9px;color:var(--ink);font-weight:700}'
    + '.mgc-note{margin:8px 0 0;font-size:12px;color:var(--muted);line-height:1.4}'
    + '@container (max-width:720px){.mgc-g{grid-template-columns:repeat(2,minmax(0,1fr))}.mgc-p{grid-template-columns:repeat(2,minmax(0,1fr))}}@container (max-width:420px){.mgc-g,.mgc-p{grid-template-columns:minmax(0,1fr)}.mgc-n{font-size:40px}}'
    + '.mgm{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.mgm>b{font-size:22px;font-weight:900;color:var(--uic3_17_1,#e9c46a);margin-right:4px}.mgm u{text-decoration:none;font-size:12.5px;border:1px solid var(--line);border-radius:999px;padding:2px 9px;white-space:nowrap}.mgm u em{font-style:normal;font-weight:850;margin-left:3px}.mgm-go{font:inherit;font-size:12.5px;background:none;border:0;color:var(--acc);cursor:pointer;padding:2px 4px}'
    // 성장 기록
    + '.sgr{container-type:inline-size}.sgr-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px}.sgr-bar button{font:inherit;font-size:12.5px;font-weight:750;padding:4px 11px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer}.sgr-bar button.on{border-color:var(--acc);color:var(--acc)}.sgr-bar button i{font-style:normal;color:var(--muted);margin-left:3px}.sgr-bar .sp{flex:1 1 auto}'
    + '.sgr-t{width:100%;border-collapse:collapse;font-size:13px}.sgr-t th{font-size:12px;color:var(--muted);font-weight:650;text-align:left;padding:4px 6px;white-space:nowrap}.sgr-t th[data-sgrs]{cursor:pointer}.sgr-t th.on{color:var(--ink)}.sgr-t td{padding:6px 6px;border-top:1px solid var(--line);vertical-align:middle}'
    + '.sgr-t .r{text-align:right;font-variant-numeric:tabular-nums}.sgr-t .nm{font-weight:800;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sgr-t tr[data-sgrp]{cursor:pointer}.sgr-t tr[data-sgrp]:hover td{background:var(--soft)}.sgr-t td small{color:var(--muted);font-size:11.5px;margin-left:4px}'
    + '.sgr-t .up{color:var(--uic5_14_1,#3fbf7f);font-weight:850}.sgr-t .dn{color:var(--uic1_13_2,#e5604f);font-weight:850}.sgr-t u{text-decoration:none;font-size:11.5px;font-weight:750;border:1px solid var(--line);border-radius:5px;padding:1px 6px;white-space:nowrap}.sgr-t .why{color:var(--muted);font-size:12.5px}'
    + '.sgr-two:not(:has(.sgr-side)){display:block}.sgr-two{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:14px;align-items:start}.sgr-side{border:1px solid var(--line);border-radius:8px;padding:10px 12px;background:var(--soft)}.sgr-side h4{margin:0 0 6px;font-size:13px}.sgr-side h4+h4,.sgr-side div+h4{margin-top:12px}'
    + '.sgr-r{display:grid;grid-template-columns:minmax(0,1fr) 90px 34px;gap:8px;align-items:center;font-size:12.5px;padding:3px 0}.sgr-r b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sgr-r i{display:block;height:6px;border-radius:3px;background:var(--line);overflow:hidden}.sgr-r i s{display:block;height:100%;background:var(--uic5_14_1,#3fbf7f)}.sgr-r em{font-style:normal;text-align:right;font-weight:850;color:var(--uic5_14_1,#3fbf7f)}'
    + '.sgr-k{display:flex;justify-content:space-between;font-size:12.5px;padding:3px 0;border-top:1px solid var(--line)}.sgr-k:first-of-type{border-top:0}.sgr-k b.up{color:var(--uic5_14_1,#3fbf7f)}.sgr-k b.dn{color:var(--uic1_13_2,#e5604f)}'
    + '@container (max-width:900px){.sgr-two{grid-template-columns:minmax(0,1fr)}}'
    + '.sgr-more{margin-top:8px}.sgr-key{margin:8px 0 0;font-size:12px;color:var(--muted);line-height:1.4}'
    + '@container (max-width:640px){.sgr-t .c-age,.sgr-t .c-why{display:none}}';
  function css() { if (document.getElementById('mgc-css')) return; var s = document.createElement('style'); s.id = 'mgc-css'; s.textContent = CSS; document.head.appendChild(s); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function cn(n) { try { return M.cleanName(n); } catch (e) { return String(n || ''); } }
  function ln(n) { try { return M.lastName(cn(n)); } catch (e) { return String(n || ''); } }
  // ManagerRating.Grade (C#), the same letters everywhere
  function grade(t) { return t >= 92 ? 'S' : t >= 85 ? 'A+' : t >= 78 ? 'A' : t >= 72 ? 'A-' : t >= 66 ? 'B+' : t >= 60 ? 'B' : t >= 54 ? 'B-' : t >= 48 ? 'C+' : t >= 42 ? 'C' : t >= 34 ? 'D' : 'F'; }
  function money(t) { if (t == null) return null; t = String(t).replace(/,/g, ''); var m = t.match(/(\d+(?:\.\d+)?)\s*([KMB]|천|만|억|조)?/i); if (!m) return null; var k = { k: 1e3, m: 1e6, b: 1e9, '천': 1e3, '만': 1e4, '억': 1e8, '조': 1e12 }[String(m[2] || '').toLowerCase()] || 1; return +m[1] * k; }
  var SUB = [['buy', '🛒', '영입'], ['grow', '🌱', '키우기'], ['loan', '✈️', '임대'], ['money', '💷', '살림'], ['result', '🏆', '성적'], ['rot', '🔄', '기회 나누기']];

  // ── the six subjects (keep in step with ReportBuilder.Subjects.cs) ──
  function subjects(d) {
    var sq = (d.squad || []).filter(function (p) { return p && p.name && !p.loanedOut; }), st = d.status || {}, lp = +st.played || 0;
    var maxApps = 0; sq.forEach(function (p) { maxApps = Math.max(maxApps, +p.apps || 0); }); var games = Math.max(1, lp, maxApps);
    var by = {}; sq.forEach(function (p) { by[cn(p.name)] = p; if (p.id != null) by['#' + p.id] = p; });
    var S = {}, put = function (k, v, why) { S[k] = v == null ? { v: null, why: why || '' } : { v: Math.round(cl(v, 0, 100)), why: why || '' }; };
    // 🛒 영입: this season's arrivals with five games or more, rating + share of the games (TransferVerdicts' points)
    var judged = [];
    ((d.market && d.market.arrivals) || []).forEach(function (a) {
      var p = (a.id != null && by['#' + a.id]) || by[cn(a.player)]; if (!p || (+p.apps || 0) < 5 || judged.some(function (x) { return x.p === p; })) return;
      var r = +p.rating || 0, sh = Math.min(1, (+p.apps || 0) / games), pts = (r >= 7.2 ? 3 : r >= 6.95 ? 2 : r >= 6.7 ? 1 : 0) + (sh >= 0.6 ? 3 : sh >= 0.4 ? 2 : sh >= 0.2 ? 1 : 0);
      var g = pts >= 5 ? 4 : pts >= 4 ? 3 : pts >= 2 ? 2 : 1; judged.push({ a: a, p: p, g: g, r: r });
    });
    if (judged.length) put('buy', judged.reduce(function (t, x) { return t + { 4: 100, 3: 80, 2: 55, 1: 25 }[x.g]; }, 0) / judged.length, '5경기 넘게 뛴 영입 ' + judged.length + '명 중 ' + judged.filter(function (x) { return x.g >= 3; }).length + '명이 제 몫');
    else put('buy', null, '5경기 넘게 뛴 영입이 아직 없어요');
    // 🌱 키우기: 23 and under — their share of the minutes and their rating
    var tot = 0, ym = 0, yr = 0, yrm = 0; sq.forEach(function (p) { var m = +p.minutes || 0; tot += m; if (p.age && p.age <= 23) { ym += m; if ((+p.apps || 0) >= 5 && +p.rating > 0) { yr += p.rating * m; yrm += m; } } });
    if (tot > 0 && lp >= 3) { var ysh = ym / tot, yav = yrm ? yr / yrm : null; put('grow', Math.min(1, ysh / 0.3) * 60 + (yav ? cl((yav - 6.5) / 0.7, 0, 1) * 40 : 0), '23세 이하 출전 시간 ' + Math.round(ysh * 100) + '%' + (yav ? ' · 평점 ' + num(yav, 2) : '')); }
    else put('grow', null, '경기를 더 치르면 매겨요');
    // ✈️ 임대: our youth out on loan — games there and the rating
    var lo = ((d.youth && d.youth.players) || []).filter(function (p) { return p && p.name && p.onLoan && !p.borrowed; });
    if (lo.length) put('loan', lo.reduce(function (t, p) { var a = +p.loanApps || 0, r = +p.loanRating || 0; return t + Math.min(1, a / 15) * 50 + (r ? cl((r - 6.4) / 0.8, 0, 1) * 50 : 0); }, 0) / lo.length, '임대 간 유망주 ' + lo.length + '명 · 8경기 넘게 뛴 선수 ' + lo.filter(function (p) { return (+p.loanApps || 0) >= 8; }).length + '명');
    else put('loan', null, '임대 보낸 유망주가 없어요');
    // 💷 살림: the balance since the season began, against the year's income (ManagerRating.Finance)
    var f = d.finance || {};
    if (f.balStart != null && f.bal != null) { var sc = f.inc > 0 ? f.inc : Math.max(Math.abs(f.balStart), 1e6), dv = f.bal - f.balStart; put('money', cl(10 + dv / sc * 25, 0, 15) / 15 * 100, '시즌 시작보다 잔고가 ' + (Math.abs(dv) < sc * 0.02 ? '거의 그대로' : dv > 0 ? '늘었어요' : '줄었어요') + (f.inc > 0 ? ' (수입의 ' + (dv > 0 ? '+' : '') + Math.round(dv / f.inc * 100) + '%)' : '')); }
    else put('money', null, '구단 재정을 아직 못 읽었어요');
    // 🏆 성적: league place against the table and the media's pre-season pick (ManagerRating.League)
    var pos = +st.position || 0, size = +st.size || 0, media = +d.media || 0;
    if (pos && pos === 1 && d.seasonComplete) put('result', 100, '리그 우승');
    else if (pos && size >= 2 && lp >= 3) { var tb = 1 - (pos - 1) / (size - 1), ex = media > 0 ? cl((media - pos) * 2, -10, 14) : 4; put('result', cl(26 * tb + 6 + ex, 0, 40) / 40 * 100, (media ? '개막 전 예상 ' + media + '위 → ' : '') + (d.seasonComplete ? '최종 ' : '지금 ') + pos + '위'); }
    else put('result', null, '리그 경기를 더 치르면 매겨요');
    // 🔄 기회 나누기: how much of the minutes the eleven most-used players took
    var mins = sq.map(function (p) { return +p.minutes || 0; }).filter(function (m) { return m > 0; }).sort(function (a, b) { return b - a; });
    if (lp >= 5 && mins.length >= 11) { var t11 = mins.slice(0, 11).reduce(function (t, m) { return t + m; }, 0), all = mins.reduce(function (t, m) { return t + m; }, 0), s11 = t11 / all; put('rot', cl((0.95 - s11) / 0.25, 0, 1) * 100, '많이 뛴 11명이 출전 시간의 ' + Math.round(s11 * 100) + '% (낮을수록 고르게 나눔) · 10경기 넘게 뛴 선수 ' + sq.filter(function (p) { return (+p.apps || 0) >= 10; }).length + '명'); }
    else put('rot', null, '5경기를 치르면 매겨요');
    var vs = SUB.map(function (x) { return S[x[0]].v; }).filter(function (v) { return v != null; });
    var total = vs.length >= 3 ? Math.round(vs.reduce(function (t, v) { return t + v; }, 0) / vs.length) : null;
    return { S: S, t: total, g: total == null ? null : grade(total), judged: judged, sq: sq };
  }
  function players(d, R) {
    var sq = R.sq, top = function (k) { return sq.filter(function (p) { return (+p[k] || 0) > 0; }).sort(function (a, b) { return (+b[k] || 0) - (+a[k] || 0); })[0]; };
    var g = top('goals'), a = top('assists'), up = null;
    sq.forEach(function (p) { var x = null; try { x = M.seasonGrowth(d, p); } catch (e) { } if (x && x.sum > 0 && (!up || x.sum > up.s)) up = { p: p, s: x.sum }; });
    var bb = (Y.bestSignings ? Y.bestSignings(d) : [])[0];
    return [['⚽', '최다 골', g ? ln(g.name) + ' ' + g.goals + '골' : '–'], ['🎯', '최다 도움', a ? ln(a.name) + ' ' + a.assists + '도움' : '–'], ['📈', '가장 많이 큼', up ? ln(up.p.name) + ' +' + up.s : '–'], ['💰', '최고 영입', bb && bb.score >= 2 ? ln(bb.p.name) + ' · 평점 ' + num(bb.p.rating, 2) : '–']];
  }
  function say(R) {
    var L = SUB.filter(function (x) { return R.S[x[0]].v != null; }).map(function (x) { return { n: x[2], v: R.S[x[0]].v }; }); if (!L.length) return '';
    L.sort(function (a, b) { return b.v - a.v; }); var hi = L[0], lo = L[L.length - 1];
    if (lo.v >= 75) return '여섯 과목 모두 고르게 잘했어요.';
    if (hi.v < 50) return '힘든 시즌이에요. ' + hi.n + ' 과목이 그나마 버텼어요.';   // same words as Ctrl+F6 · 결산만 (lang subj.say*)
    return hi.n + ' 과목이 가장 좋았고, ' + lo.n + ' 과목이 아쉬웠어요.';
  }
  // the season's numbers kept per season (only when they change), and the season before
  function keep(d, R) {
    var K = M.careerKey(d, 'mgrcard'), S = M.loadJson(K, null); if (!S || typeof S !== 'object') S = {}; S.s = S.s || {};
    var id = d.season + '|' + d.club, p = {}; SUB.forEach(function (x) { if (R.S[x[0]].v != null) p[x[0]] = R.S[x[0]].v; });
    var old = S.s[id];
    if (R.t != null && !(old && old.done) && (!old || old.t !== R.t || JSON.stringify(old.p) !== JSON.stringify(p))) { S.s[id] = { t: R.t, g: R.g, p: p, at: d.gameDate || '', done: d.seasonComplete ? 1 : 0 }; try { M.saveJson(K, S); } catch (e) { } }
    var past = Object.keys(S.s).filter(function (k) { return k !== id && M.seasonSortKey(k.split('|')[0]) < M.seasonSortKey(d.season); }).sort(function (a, b) { return M.seasonSortKey(b.split('|')[0]) - M.seasonSortKey(a.split('|')[0]); });
    return past.map(function (k) { var x = S.s[k], q = k.split('|'); return { s: q[0], c: q[1], t: x.t, g: x.g }; });
  }
  function card(d) {
    css(); var R = subjects(d);
    if (R.t == null) return '<div class="card mgc"><h3>🎓 감독 성적표<small>' + esc(d.season || '') + '</small></h3><p class="empty">리그 경기를 몇 번 더 치르면 여섯 과목 점수를 매기기 시작해요.</p></div>';
    var past = keep(d, R), prev = past[0], dl = prev ? R.t - prev.t : null;
    var tiles = SUB.map(function (x) { var s = R.S[x[0]]; return s.v == null ? '<div class="mgc-s na"><span>' + x[1] + ' ' + x[2] + '</span><b>–</b><i></i><small>' + esc(s.why) + '</small></div>'
      : '<div class="mgc-s' + (s.v < 50 ? ' lo' : s.v < 70 ? ' md' : '') + '"><span>' + x[1] + ' ' + x[2] + '</span><b>' + s.v + '</b><i><s style="width:' + s.v + '%"></s></i><small>' + esc(s.why) + '</small></div>'; }).join('');
    var P = players(d, R).map(function (x) { return '<div><small>' + x[0] + ' ' + x[1] + '</small><b title="' + esc(x[2]) + '">' + esc(x[2]) + '</b></div>'; }).join('');
    return '<div class="card mgc"><h3>🎓 감독 성적표<small>' + esc(d.season || '') + (d.seasonComplete ? ' · 최종' : ' · 시즌 중 (경기마다 바뀌어요)') + '</small></h3>'
      + '<div class="mgc-top"><div class="mgc-n">' + R.t + '</div><div class="mgc-t"><b>' + esc(R.g) + ' · ' + esc(d.club || '') + '</b><p>' + esc(say(R)) + '</p>'
      + (prev ? '<em class="' + (dl > 0 ? 'up' : dl < 0 ? 'dn' : 'eq') + '">지난 시즌(' + esc(prev.s) + ' ' + prev.t + ')보다 ' + (dl > 0 ? '▲ ' + dl : dl < 0 ? '▼ ' + -dl : '그대로') + '</em>' : '') + '</div></div>'
      + '<div class="mgc-g">' + tiles + '</div><div class="mgc-p">' + P + '</div>'
      + (past.length ? '<div class="mgc-past">지난 시즌 ' + past.slice(0, 6).map(function (x) { return '<u title="' + esc(x.c) + '">' + esc(x.s) + ' · ' + esc(x.g) + ' ' + x.t + '</u>'; }).join('') + '</div>' : '')
      + '<p class="mgc-note">과목마다 0~100점이고, 기록이 모자란 과목은 빼고 평균을 내요. 점수는 FM 안 시즌 결산(Ctrl+F6)과 같은 계산이에요. 숨은 능력치는 안 써요.</p></div>';
  }
  function mini(d) {
    css(); var R = subjects(d); if (R.t == null) return '<p class="mgc-note">리그 경기를 몇 번 더 치르면 여섯 과목 점수를 매겨요.</p>';
    return '<div class="mgm"><b>' + R.t + ' · ' + esc(R.g) + '</b>' + SUB.map(function (x) { var v = R.S[x[0]].v; return v == null ? '' : '<u>' + x[1] + ' ' + x[2] + '<em>' + v + '</em></u>'; }).join('') + '<button type="button" class="mgm-go" data-nav="mcard">자세히 ›</button></div>';
  }
  // the recap image page: tiles in the recap's own style (rc-n)
  function page(d) {
    var R = subjects(d); if (R.t == null) return null;
    var tile = function (lab, big, sub) { return '<div class="rc-n"><small>' + esc(lab) + '</small><b>' + big + '</b><span>' + esc(sub || '') + '</span></div>'; };
    var T = SUB.map(function (x) { var s = R.S[x[0]]; return tile(x[1] + ' ' + x[2], s.v == null ? '–' : String(s.v), s.why); });
    var P = players(d, R);
    return '<div class="rc-body rc-sq"><div class="rc-three">' + tile('🎓 감독 성적표', R.t + '<u>' + esc(R.g) + '</u>', say(R)) + T.slice(0, 3).join('') + '</div><div class="rc-three">' + T.slice(3).join('') + tile(P[0][0] + ' ' + P[0][1] + ' · ' + P[2][1], esc(P[0][2]), P[2][2]) + '</div></div>';
  }

  // ── 📈 성장 기록: 우리 손을 거친 선수 성장표 ──
  var UI = { f: 'all', span: 'all', sort: 'dv', asc: false, more: false };
  // One visible-card scale per spell. A loan-to-academy switch resets the baseline in sgrTick.
  function cardChange(e, season, now, academy) {
    if (!e || !!e.y !== !!academy || !(now > 0)) return null;
    var base = season ? e.s?.[season] : e.c0;
    return base > 0 ? now - base : null;
  }
  function rows(d) {
    var S = M.sgrStore(d), sq = (d.squad || []).filter(function (p) { return p && p.name && !p.loanedIn; }), yth = (d.youth && d.youth.players) || [];
    var buys = {}; try { var B = M.byStore(d).b || {}; Object.keys(B).forEach(function (k) { var b = B[k]; if (b && !b.loan) { buys[cn(b.n || b.player || '')] = 1; if (b.id != null) buys['#' + b.id] = 1; } }); } catch (e) { }
    var ys = {}; yth.forEach(function (p) { if (p && p.name && (p.firstTeam || /클럽 육성|club/i.test(p.homeGrown || ''))) ys[cn(p.name)] = 1; });
    var out = [], one = function (p, now, kind) {
      var e = S.p[M.lgId(p.id, p.name)]; if (!e || !(now > 0)) return;
      var dv = cardChange(e, UI.span === 'sea' ? d.season : '', now, kind === 'loan');
      if (dv == null) return;
      var base = now - dv;
      var g = null; if (kind !== 'loan') { try { g = M.seasonGrowth(d, p); } catch (x) { g = null; } }
      var ups = g ? g.ups.slice(0, 2).map(function (u) { return M.attrKo(u[0]); }) : [], dn = g && g.downs[0] ? M.attrKo(g.downs[0][0]) + ' ▼' : '';
      out.push({ p: p, n: cn(p.name), age: p.age || null, kind: kind, c0: base, d0: UI.span === 'sea' ? '' : e.d0, now: now, dv: dv, why: now - base < 0 && dn ? dn : ups.join(' · ') || (now - base < 0 ? dn : '') });
    };
    sq.forEach(function (p) { one(p, +p.card || 0, (p.id != null && buys['#' + p.id]) || buys[cn(p.name)] ? 'buy' : ys[cn(p.name)] ? 'yt' : 'sq'); });
    yth.forEach(function (p) { if (p && p.onLoan && !p.borrowed) one(p, +p.ovr || 0, 'loan'); });
    return out;
  }
  var KIND = { sq: '1군', buy: '영입', yt: '유스', loan: '임대' };
  function grow(d) {
    css(); var all = rows(d), cnt = function (k) { return all.filter(function (r) { return k === 'all' ? true : k === 'sq' ? r.kind !== 'loan' : r.kind === k; }).length; };
    var L = all.filter(function (r) { return UI.f === 'all' || (UI.f === 'sq' ? r.kind !== 'loan' : r.kind === UI.f); });
    var k = UI.sort, sgn = UI.asc ? 1 : -1; L.sort(function (a, b) { var x = a[k], y = b[k]; if (typeof x === 'string' || typeof y === 'string') return sgn * String(x || '').localeCompare(String(y || '')); return sgn * ((x == null ? -999 : x) - (y == null ? -999 : y)) || b.dv - a.dv; });
    var chip = function (f, lab) { var n = cnt(f); return n || f === 'all' ? '<button type="button" data-sgrf="' + f + '" class="' + (UI.f === f ? 'on' : '') + '">' + lab + '<i>' + n + '</i></button>' : ''; };
    var th = function (key, lab, cls) { return '<th class="' + (cls || '') + (UI.sort === key ? ' on' : '') + '" data-sgrs="' + key + '">' + lab + (UI.sort === key ? (UI.asc ? ' ▲' : ' ▼') : '') + '</th>'; };
    var dt = function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})/); return m ? "'" + m[1].slice(2) + '년 ' + (+m[2]) + '월' : ''; };   // Fable r1 #9: '27.07' read like a day
    var shown = UI.more ? L : L.slice(0, 25), up = L.filter(function (r) { return r.dv > 0; }).length;
    // side: the five who grew most, and the average change of each kind (same span as the table)
    var ris = all.filter(function (r) { return r.dv > 0; }).sort(function (a, b) { return b.dv - a.dv; }).slice(0, 5), mx = ris.length ? ris[0].dv : 1;
    var avg = ['sq', 'buy', 'yt', 'loan'].map(function (k) { var g = all.filter(function (r) { return r.kind === k; }); if (!g.length) return ''; var a = g.reduce(function (t, r) { return t + r.dv; }, 0) / g.length; return '<div class="sgr-k"><span>' + KIND[k] + ' ' + g.length + '명</span><b class="' + (a > 0.05 ? 'up' : a < -0.05 ? 'dn' : '') + '">평균 ' + (a > 0 ? '+' : '') + num(a, 1) + '</b></div>'; }).join('');
    var side = ris.length ? '<div class="sgr-side"><h4>🚀 가장 많이 오른 5명</h4>' + ris.map(function (r) { return '<div class="sgr-r"><b title="' + esc(r.n) + '">' + esc(ln(r.n)) + '</b><i><s style="width:' + Math.round(r.dv / mx * 100) + '%"></s></i><em>+' + r.dv + '</em></div>'; }).join('') + '<h4>🧭 구분별 평균 변화</h4>' + avg + '</div>' : '';
    var body = shown.map(function (r) {
      return '<tr' + (r.kind !== 'loan' ? ' data-sgrp="' + esc(r.n) + '"' : '') + '><td class="nm" title="' + esc(r.n) + '">' + esc(r.n) + '</td><td class="r c-age">' + (r.age || '–') + '</td><td><u>' + KIND[r.kind] + '</u></td>'
        + '<td class="r">' + r.c0 + (r.d0 ? '<small>' + dt(r.d0) + '</small>' : '') + '</td><td class="r"><b>' + r.now + '</b></td><td class="r ' + (r.dv > 0 ? 'up' : r.dv < 0 ? 'dn' : '') + '">' + (r.dv > 0 ? '+' : '') + r.dv + '</td><td class="why c-why">' + esc(r.why || '–') + '</td></tr>';
    }).join('');
    return '<div class="card sgr"><h3>📈 우리 손을 거친 선수 성장표<small>야고비가 처음 본 날 → 지금 · ' + (UI.f === 'all' ? '' : '고른 ') + L.length + '명 중 ' + up + '명이 올랐어요</small></h3>'
      + '<div class="sgr-bar">' + chip('all', '전체') + chip('sq', '1군') + chip('buy', '직접 영입') + chip('yt', '유스 출신') + chip('loan', '임대 보냄') + '<span class="sp"></span>'
      + '<button type="button" data-sgrspan="all" class="' + (UI.span === 'all' ? 'on' : '') + '">재임 전체</button><button type="button" data-sgrspan="sea" class="' + (UI.span === 'sea' ? 'on' : '') + '">이번 시즌</button></div>'
      + '<div class="sgr-two"><div>' + (L.length ? '<div class="tbl-wrap"><table class="sgr-t"><thead><tr>' + th('n', '선수') + th('age', '나이', 'r c-age') + th('kind', '구분') + th('c0', UI.span === 'sea' ? '시즌 처음' : '처음 본 날', 'r') + th('now', '지금', 'r') + th('dv', '변화', 'r') + '<th class="c-why">많이 오른 것</th></tr></thead><tbody>' + body + '</tbody></table></div>'
        + (L.length > 25 ? '<button type="button" class="ghost sgr-more" data-sgrmore>' + (UI.more ? '접기 ▴' : '전체 ' + L.length + '명 보기 ▾') + '</button>' : '')
        : '<p class="empty">' + (all.length ? '해당하는 선수가 없어요.' : '오늘부터 기록을 모아요. 하루가 지나면 처음 본 날 숫자가 생기고, 경기를 치르며 변화가 쌓여요.') + '</p>') + '</div>' + side + '</div>'
      + '<p class="sgr-key">숫자 = 야고비 카드 능력 (보이는 능력치로 계산). 임대 보낸 유망주는 아카데미 능력 기준이라 그 선수 안에서만 비교해요. 숨은 CA · PA와 \'남은 성장 여력\'은 쓰지 않아요. 많이 오른 것 = 이번 시즌 보이는 능력치.</p></div>';
  }
  function swap() { var c = document.querySelector('.sgr'), d = M.state && M.state.data; if (!c || !d) return; var t = document.createElement('div'); t.innerHTML = grow(d); c.replaceWith(t.firstChild); }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return; var b;
    if ((b = e.target.closest('[data-sgrf]'))) { UI.f = b.getAttribute('data-sgrf'); UI.more = false; swap(); return; }
    if ((b = e.target.closest('[data-sgrspan]'))) { UI.span = b.getAttribute('data-sgrspan'); swap(); return; }
    if ((b = e.target.closest('[data-sgrs]'))) { var k = b.getAttribute('data-sgrs'); if (UI.sort === k) UI.asc = !UI.asc; else { UI.sort = k; UI.asc = k === 'n' || k === 'kind'; } swap(); return; }
    if (e.target.closest('[data-sgrmore]')) { UI.more = !UI.more; swap(); return; }
    if ((b = e.target.closest('[data-sgrp]'))) { try { M.openPlayer(b.getAttribute('data-sgrp')); } catch (er) { } }
  });
  function hall(d, all, gone, archive) {
    return M.matchOnNow() ? '' : Y.modPiece('medals', 'hall', [d, all, gone, archive]);
  }
  function chronicle(d) {
    return card(d) + (M.matchOnNow() ? '' : Y.modPiece('medals', 'profile', [d]));
  }
  // career-one-v1: 감독 커리어 needs the subjects first, so a page that came before this file is drawn from here
  function hold(d, x) { return Y.modPiece('mgrlife', 'page', [d, x]); }
  Y.mods.mgrcard = { hold: hold, past: keep, SUB: SUB, card: chronicle, mini: mini, page: page, grow: grow, subjects: subjects, hall, cardChange };
})();
