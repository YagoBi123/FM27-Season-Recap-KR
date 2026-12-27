/* Yagobi — 야구(MLB) 스타일 기록 3종 (jacob 12-04 "추천 3개 먼저 (3·1·4)"). Loaded the first time one of them is shown.
   · wp      📉 승리 확률: 경기 흐름 칸의 [흐름 | 승리 확률] 전환 (경기 중 · 지난 경기 기록)
   · report  ⚡ 라인스코어 (15분 구간) · 결정적 순간 · 선수 기여 승점 · 흥분도 (지난 경기 기록)
   · pct     📊 선수 프로필 › 스탯: 숫자 줄 · 팀 내 백분위 · 롤링 평점 · 상황별 기록 (예전 '팀 내 위치' 자리)
   · season  🏅 예측 화면: 기여 승점 순위 · 다음 경기 중요도 · 최종 승점 범위
   The win chances are 야고비's own estimate from what it already reads (score, minute, red cards, xG so far and the
   pre-match odds from the table). It reads nothing new from the game and writes nothing. */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y || !window.YG_LB || !window.YG_IN)return;
var H = window.YG_LB(),I = window.YG_IN(),esc = H.esc,num = H.num,cleanName = H.cleanName;
var THEM = '95,140,240';
var CSS = '.mlb{font-variant-numeric:tabular-nums}.mlb svg{width:100%;height:auto;display:block}.mlb svg text{fill:var(--faint);font-size:11px}.mlb svg .gl{stroke:var(--line)}.mlb svg .nm{fill:var(--ink);font-weight:700;font-size:11.5px}'
+ '.mlb-lb{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:11px;font-weight:800;color:var(--faint);letter-spacing:.4px;margin:12px 0 6px}.mlb-lb:first-child{margin-top:0}.mlb-lb i{font-style:normal;font-weight:600;letter-spacing:0}'
+ '.mlb-big{display:grid;grid-template-columns:repeat(auto-fit,minmax(58px,1fr));border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:0 0 4px}.mlb-big div{padding:6px 8px 6px 0;min-width:0}.mlb-big small{display:block;font-size:11px;color:var(--faint);font-weight:700;white-space:nowrap}.mlb-big b{display:block;font-size:17px;white-space:nowrap;font-weight:800;line-height:1.25}.mlb-big em{font-style:normal;font-size:11px;color:var(--muted);white-space:nowrap}.mlb-big em.hi{color:var(--acc);font-weight:700}'
+ '.mlb-gs{display:flex;margin:2px 0 8px}.mlb-gs div{flex:1;border-left:2px solid var(--line);padding-left:8px}.mlb-gs small{display:block;font-size:11px;color:var(--faint);font-weight:700}.mlb-gs b{font-size:19px;font-weight:800}.mlb-gs b.hi{color:var(--acc)}'
+ '.mlb-pr{display:grid;grid-template-columns:minmax(74px,96px) minmax(0,1fr) 28px 44px;gap:8px;align-items:center;height:21px;font-size:13px}.mlb-pr span{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mlb-pr b{text-align:right;font-weight:800}.mlb-pr b.hi{color:var(--acc)}.mlb-pr em{font-style:normal;text-align:right;color:var(--faint);font-size:12px}'
+ '.mlb-tr{height:7px;background:var(--soft);position:relative;border-radius:2px;overflow:hidden}.mlb-tr i{position:absolute;left:0;top:0;bottom:0;background:var(--acc)}'
+ '.mlb-tb{width:100%;border-collapse:collapse;font-size:13px}.mlb-tb th{font-size:11px;color:var(--faint);font-weight:700;text-align:right;padding:4px 6px;border-bottom:1px solid var(--line);white-space:nowrap}.mlb-tb td{padding:4px 6px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}.mlb-tb th:first-child,.mlb-tb td:first-child{text-align:left;padding-left:0}.mlb-tb tr.me td{font-weight:800}.mlb-tb .c{padding:1px 5px;border-radius:3px}.mlb-tb .dim{color:var(--faint)}'
+ '.mlb .up{color:var(--uic5_14_1, #3fbf7f)}.mlb .dn{color:var(--uic1_13_2, #e5604f)}html[data-theme="light"] .mlb .up{color:var(--uic5_9_1, #14603a)}html[data-theme="light"] .mlb .dn{color:var(--uic1_9_2, #a3241a)}'
+ '.mlb-sw{font-size:13px;padding:3px 0;border-bottom:1px solid var(--line)}.mlb-sw i{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px;vertical-align:1px}'
+ '.mlb-two{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:14px}.mlb-wrap{container-type:inline-size}@container (max-width:640px){.mlb-two{grid-template-columns:minmax(0,1fr)}}'
+ '.mlb-hb{height:8px;background:var(--soft);position:relative;border-radius:2px}.mlb-hb i{position:absolute;top:0;bottom:0;border-radius:2px}'
+ '.mlb-fm{display:inline-flex;gap:2px;margin-left:8px;vertical-align:1px}.mlb-fm button{font:inherit;font-size:11px;font-weight:700;padding:1px 7px;border-radius:5px;border:1px solid var(--line);background:transparent;color:var(--faint);cursor:pointer}.mlb-fm button.on{color:var(--ink);border-color:var(--acc)}'
+ '.mlb-wp .key{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--muted);margin-top:4px}.mlb-wp .key i{display:inline-block;width:10px;height:8px;margin-right:4px;border-radius:2px;vertical-align:0}'
+ '.mlb-tag{font-size:11px;font-weight:800;padding:0 4px;border:1px solid var(--acc);color:var(--acc);border-radius:3px;margin-left:4px}'
    + '.mlb-note{font-size:11px;color:var(--faint);margin:8px 0 0}'
    // turn-v1 (GPT 아이디어 ④, jacob 12-08): 경기가 바뀐 순간 3줄 — 누르면 흐름 그래프의 그 구간 · 타임라인 줄이 켜진다
    + '.mlb-tn{display:flex;flex-direction:column;gap:4px}.mlb-tn button{display:grid;grid-template-columns:62px minmax(0,1fr) auto;gap:8px;align-items:center;width:100%;text-align:left;font:inherit;font-size:13px;color:var(--ink);background:var(--soft);border:1px solid transparent;border-left:3px solid var(--line);border-radius:6px;padding:6px 8px;cursor:pointer}'
    + '.mlb-tn button.us{border-left-color:var(--acc)}.mlb-tn button.th{border-left-color:rgba(' + THEM + ',.9)}.mlb-tn button:hover,.mlb-tn button.on{border-color:var(--acc)}.mlb-tn b{font-weight:800;white-space:nowrap}.mlb-tn span{min-width:0;color:var(--muted)}.mlb-tn span em{font-style:normal;color:var(--ink);font-weight:700}.mlb-tn u{text-decoration:none;font-size:12px;color:var(--acc);white-space:nowrap}'
    + '.mtc-ev.mlb-hl{background:rgba(var(--acc-rgb),.16);border-radius:4px}';
  function css() { if (document.getElementById('mlb-css')) return; var s = document.createElement('style'); s.id = 'mlb-css'; s.textContent = CSS; document.head.appendChild(s); }
  css();

  // ── the win-chance model ──
  function ptab(l) { var p = [], f = Math.exp(-l), i; for (i = 0; i <= 9; i++) { p.push(f); f = f * l / (i + 1); } return p; }
  // v6-num-v1: one model — app.js YG.winRates / YG.winAt when there (야고비 6), else the copy below
  function preRates(d, m, mineHome) {
    if (Y.winRates) return Y.winRates(d, m, mineHome);
    var us = mineHome ? m.home : m.away, them = mineHome ? m.away : m.home, o = null;
    try { var st = Y.strengths(d); if (st) o = Y.matchOdds(st, us, them, mineHome); } catch (e) { o = null; }
    if (o && o.xg > 0 && o.xga > 0) return [o.xg, o.xga];
    return mineHome ? [1.45, 1.15] : [1.15, 1.45];
  }
  // [win, draw, loss] for us at minute t with goals gu:gt, red cards ru/rt and xG so far (or null)
  function wpAt(R, t, gu, gt, ru, rt, xu, xt) {
    if (Y.winAt) return Y.winAt(R, t, gu, gt, ru, rt, xu, xt);
    var f = Math.max(0, 94 - t) / 94, lu = R[0], lt = R[1];
    if (xu != null && t >= 10) { var w = Math.min(0.45, t / 90 * 0.5); lu = lu * (1 - w) + (xu / t * 90) * w; lt = lt * (1 - w) + (xt / t * 90) * w; }
    lu *= Math.pow(0.78, ru) * Math.pow(1.15, rt); lt *= Math.pow(0.78, rt) * Math.pow(1.15, ru);
    var a = ptab(Math.max(0.001, lu * f)), b = ptab(Math.max(0.001, lt * f)), W = 0, D = 0, L = 0, i, j;
    for (i = 0; i <= 9; i++) for (j = 0; j <= 9; j++) { var p = a[i] * b[j], df = gu + i - gt - j; if (df > 0) W += p; else if (df === 0) D += p; else L += p; }
    var s = W + D + L; return [W / s, D / s, L / s];
  }
  var ep = function (x) { return 3 * x[0] + x[1]; };
  function liveMin(m) { var tc = String(m && m.time || ''), c1 = tc.match(/^\s*(\d+):(\d+)/), x1 = tc.match(/(\d+)(?:\s*\+\s*(\d+))?/); return c1 ? Math.min(130, +c1[1] + 1) : x1 ? Math.min(130, +x1[1] + (x1[2] ? +x1[2] : 0)) : null; }
  // The match minute by minute: [{t, w:[W,D,L]}], from the read points when there are some, else from goals and red cards.
  function series(d, m, pts, mineHome, ev, goalsOnly) {
    var R = preRates(d, m, mineHome), out = [], reds = (ev || []).filter(function (e) { return e.k === 'red' && e.t != null; });
    var redAt = function (t) { var u = 0, h = 0; reds.forEach(function (e) { if (e.t <= t) { if (e.home === mineHome) u++; else h++; } }); return [u, h]; };
    out.push({ t: 0, w: wpAt(R, 0, 0, 0, 0, 0, null, null) });
    if (!goalsOnly && pts && pts.length >= 3) {
      var lastT = -1;
      pts.forEach(function (p) { var t = Math.max(0, p.t || 0); if (t === lastT) out.pop(); lastT = t; var gu = mineHome ? p.hs : p['as'], gt = mineHome ? p['as'] : p.hs, xu = mineHome ? p.hx : p.ax, xt = mineHome ? p.ax : p.hx, rr = redAt(t);
        out.push({ t: t, w: wpAt(R, t, +gu || 0, +gt || 0, rr[0], rr[1], xu, xt), gu: +gu || 0, gt: +gt || 0 }); });
      if (out.length > 1 && out[1].t === 0) out.splice(0, 1);
      return { R: R, s: out };
    }
    var goals = (ev || []).filter(function (e) { return e.k === 'goal' && e.t != null; }).sort(function (a, b) { return a.t - b.t; }), gu0 = 0, gt0 = 0, end = Math.max(90, goals.length ? goals[goals.length - 1].t : 0);
    // wp-live-v1 (블랙번 7/17 친선: at 1' the chart had already drawn a goal-only curve to 90' and its key read the 90' values): live, the
    // goal-only line stops at the clock
    if (m && m.live && !m.done) { var lm = liveMin(m); end = lm != null ? Math.max(1, Math.min(end, lm)) : (goals.length ? goals[goals.length - 1].t : 1); }
    for (var t2 = 1; t2 <= end; t2++) { goals.forEach(function (g) { if (g.t === t2) { if (g.home === mineHome) gu0++; else gt0++; } }); var rr2 = redAt(t2); out.push({ t: t2, w: wpAt(R, t2, gu0, gt0, rr2[0], rr2[1], null, null), gu: gu0, gt: gt0 }); }
    return { R: R, s: out };
  }
  // Goals and red cards with the win chance just before and just after (goal-only model, so every match is measured alike).
  function moments(d, m, mineHome, ev) {
    var R = preRates(d, m, mineHome), list = (ev || []).filter(function (e) { return (e.k === 'goal' || e.k === 'red') && e.t != null; }).sort(function (a, b) { return a.t - b.t; });
    var gu = 0, gt = 0, ru = 0, rt = 0, out = [];
    list.forEach(function (e) {
      var t = e.t, b = wpAt(R, Math.max(0, t - 0.01), gu, gt, ru, rt, null, null), ours = e.home === mineHome, gu0 = gu, gt0 = gt;
      if (e.k === 'goal') { if (ours) gu++; else gt++; } else { if (ours) ru++; else rt++; }
      var a = wpAt(R, t, gu, gt, ru, rt, null, null);
      out.push({ e: e, ours: ours, t: t, b: b, a: a, dEp: ep(a) - ep(b), dW: a[0] - b[0], close: Math.abs(gu0 - gt0) <= 1 });
    });
    return out;
  }
  function excitement(M) { var s = 0; M.forEach(function (x) { s += Math.abs(x.dW); }); return s; }
  /* turn-v1 · 경기가 바뀐 순간 (최대 3개, 시간순). 후보 세 가지를 같은 잣대(점수)로 줄 세운다:
     ① 골 · 퇴장 — 승리 확률 변화 |dW| 그대로 (결정적 순간 표가 하던 일)
     ② 몰아붙인 15분 — 라인스코어와 같은 0·15·30·45·60·75 구간, 슈팅 차 3개 이상(그리고 한쪽 4개 이상) 또는 xG 차 0.5 이상
     ③ 교체 뒤 15분 — 우리 교체(2분 안 묶음) 앞뒤 15분 슈팅을 비교, 상대 슈팅이 3개 이상 늘거나 우리 슈팅이 3개 이상 늘면
     흐름 기록(r.pts)이 그 구간을 다 덮을 때만 ②③을 센다 (경기 중간에 야고비를 켠 경기는 골 · 퇴장만). ②와 ③이 같은 시간을 말하면 하나만. */
  function turns(d, r, mh, M) {
    var pts = r.pts || [], has = pts.length >= 3, t0 = has ? (+pts[0].t || 0) : 999, tEnd = has ? (+pts[pts.length - 1].t || 0) : 0, out = [];
    var at = function (t, k) { var v = 0; for (var i = 0; i < pts.length; i++) { if ((+pts[i].t || 0) <= t) v = +pts[i][k] || 0; else break; } return v; };
    var uk = mh ? 'hh' : 'ah', tk = mh ? 'ah' : 'hh', ux = mh ? 'hx' : 'ax', tx = mh ? 'ax' : 'hx';
    var win = function (a, b) { return { su: at(b, uk) - at(a, uk), st: at(b, tk) - at(a, tk), xu: at(b, ux) - at(a, ux), xt: at(b, tx) - at(a, tx) }; };
    var covers = function (a, b) { return has && t0 <= a + 2 && tEnd >= Math.min(b, a >= 90 ? 120 : 90) - 2; };
    (M || []).forEach(function (x) {
      var who = x.e.who ? cleanName(x.e.who) : (x.ours ? '우리' : '상대'), what = x.e.k === 'goal' ? '골' : '퇴장', pc = function (v) { return Math.round(v * 100); };
      out.push({ a: Math.max(0, x.t - 3), b: x.t + 2, t: x.t, lab: x.t + "'", us: x.dW >= 0, s: Math.abs(x.dW), kind: 'ev',
        txt: '<em>' + esc(who) + ' ' + what + '</em>' + (x.ours || !x.e.who ? '' : ' (상대)') + ' · 승리 확률 ' + pc(x.b[0]) + '→' + pc(x.a[0]) + '%' });
    });
    var ET = tEnd >= 100;   // 연장전: 75–90 다음에 90–105 · 105–120 (75 구간이 120분까지 늘어나지 않게)
    [0, 15, 30, 45, 60, 75].concat(ET ? [90, 105] : []).forEach(function (a) {
      var b = a === 75 ? (ET ? 90 : Math.max(90, tEnd)) : a >= 105 ? Math.max(120, tEnd) : a + 15; if (!covers(a, b)) return;
      var w = win(a, b), dS = w.su - w.st, dX = w.xu - w.xt;
      if (!((Math.abs(dS) >= 3 && Math.max(w.su, w.st) >= 4) || Math.abs(dX) >= 0.5)) return;
      var us = dS > 0 || (dS === 0 && dX > 0);
      out.push({ a: a, b: b, t: a, lab: a + '–' + (a === 75 ? 90 : a >= 105 ? 120 : b) + "'", us: us, s: Math.min(0.32, 0.05 * Math.abs(dS) + 0.22 * Math.abs(dX)), kind: 'run',
        txt: (us ? '<em>우리가 몰아붙인 구간</em>' : '<em>상대가 몰아붙인 구간</em>') + ' · 슈팅 ' + w.su + ' : ' + w.st + (Math.abs(dX) >= 0.3 ? ' · xG ' + w.xu.toFixed(2) + ' : ' + w.xt.toFixed(2) : '') });
    });
    // Fable 검수: 저장된 ev에는 교체가 거의 없다 (타임라인도 명단에서 그때그때 만든다) → 같은 명단 계산(YG.mcOurSubs) + ev의 교체, 같은 사람 2분 안은 하나로
    var subs = (r.ev || []).filter(function (e) { return e && e.k === 'sub' && e.t != null && !!e.home === !!mh; }).map(function (e) { return { t: +e.t, who: e.who || '' }; });
    try { (Y.mcOurSubs ? Y.mcOurSubs(r, mh) : []).forEach(function (x) { var L0 = H.lastName ? H.lastName(cleanName(x.who || '')) : x.who; if (!subs.some(function (e) { return Math.abs(e.t - x.t) <= 2 && (H.lastName ? H.lastName(cleanName(e.who || '')) : e.who) === L0; })) subs.push({ t: +x.t, who: x.who }); }); } catch (e) { }
    subs.sort(function (a, b) { return a.t - b.t; }); var grp = [];
    subs.forEach(function (e) { var g = grp[grp.length - 1]; if (g && e.t - g.t <= 2) g.n.push(e); else grp.push({ t: +e.t, n: [e] }); });
    grp.forEach(function (g) {
      var t = g.t; if (t < 15 || t > 80 || !covers(t - 15, t + 15)) return;
      var bf = win(t - 15, t), af = win(t, t + 15), dT = af.st - bf.st, dU = af.su - bf.su, bad = dT >= 3 && dT >= dU, good = !bad && dU >= 3;
      if (!bad && !good) return;
      var nm = g.n.map(function (e) { return esc(H.lastName ? H.lastName(cleanName(e.who || '')) : cleanName(e.who || '')); }).filter(Boolean).slice(0, 2).join(' · ');
      out.push({ a: t, b: t + 15, t: t, lab: t + "' 교체", us: good, s: Math.min(0.38, 0.06 * Math.max(dT, dU) + 0.06), kind: 'sub',
        txt: (nm ? '<em>' + nm + ' 투입</em> 뒤 15분 · ' : '교체 뒤 15분 · ') + (bad ? '상대 슈팅 ' + bf.st + '→' + af.st + '회' : '우리 슈팅 ' + bf.su + '→' + af.su + '회') });
    });
    // ②와 ③이 같은 시간(겹침 8분 이상)을 말하면 점수가 높은 쪽만 (교체는 +0.04: '왜 바뀌었나'를 말해 주니 같은 크기면 교체 쪽)
    out.sort(function (a, b) { return b.s - a.s; });
    var keep = [];
    out.forEach(function (x) { if (keep.length >= 3) return; if (x.kind !== 'ev' && keep.some(function (k) { return k.kind !== 'ev' && Math.min(k.b, x.b) - Math.max(k.a, x.a) >= 8; })) return; keep.push(x); });
    return keep.sort(function (a, b) { return a.t - b.t; });
  }
  function turnsHtml(T, mx) {
    return '<div class="mlb-tn" data-mx="' + (mx || 90) + '">' + T.map(function (x) { return '<button type="button" class="' + (x.us ? 'us' : 'th') + '" data-mlbturn="' + Math.round(x.a) + '-' + Math.round(x.b) + '" title="흐름 그래프 · 타임라인에서 이 구간 보기"><b>' + esc(x.lab) + '</b><span>' + x.txt + '</span><u>그래프로 →</u></button>'; }).join('') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-mlbturn]'); if (!b) return;
    var wrap = b.closest('.gmd-wrap') || document, on = b.classList.contains('on'), ab = b.getAttribute('data-mlbturn').split('-'), A = +ab[0] || 0, B = +ab[1] || 0;
    [].forEach.call(wrap.querySelectorAll('[data-mlbturn].on'), function (x) { x.classList.remove('on'); });
    [].forEach.call(wrap.querySelectorAll('.mlb-seg'), function (x) { x.parentNode.removeChild(x); });
    [].forEach.call(wrap.querySelectorAll('.mtc-ev.mlb-hl'), function (x) { x.classList.remove('mlb-hl'); });
    if (on) return;
    b.classList.add('on');
    var fl = wrap.querySelector('.gmd-fl'), svg = fl && fl.querySelector('svg');
    if (svg && svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width) {
      var vb = svg.viewBox.baseVal, tn = b.closest('.mlb-tn'), mx = Math.max(90, +(tn && tn.getAttribute('data-mx')) || 90), x0 = A / mx * vb.width, x1 = Math.min(vb.width, B / mx * vb.width);
      var NS = 'http://www.w3.org/2000/svg', rc = document.createElementNS(NS, 'rect');
      rc.setAttribute('class', 'mlb-seg'); rc.setAttribute('x', x0.toFixed(1)); rc.setAttribute('y', '0'); rc.setAttribute('width', Math.max(6, x1 - x0).toFixed(1)); rc.setAttribute('height', String(vb.height));
      rc.setAttribute('fill', 'rgba(250,204,21,.16)'); rc.setAttribute('stroke', 'rgba(250,204,21,.85)'); rc.setAttribute('stroke-dasharray', '4 3'); rc.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.appendChild(rc);
    }
    [].forEach.call(wrap.querySelectorAll('.gmd-tl .mtc-ev'), function (row) { var mt = String((row.querySelector('b') || {}).textContent || '').match(/\d+/), t = mt ? +mt[0] : NaN; if (!isNaN(t) && t >= A && t <= B) row.classList.add('mlb-hl'); });
    if (fl) { try { fl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (er) { } }
  });

  // ── 📉 the chart ──
  function wpSvg(S, live, lastT, marks) {
    var W = 1000, Hh = 150, maxT = Math.max(90, lastT || 0, S.length ? S[S.length - 1].t : 0), x = function (t) { return (t / maxT * W).toFixed(1); }, y = function (v) { return (4 + (1 - v) * (Hh - 8)).toFixed(1); };
    var top = S.map(function (p) { return x(p.t) + ',' + y(p.w[0]); }), mid = S.map(function (p) { return x(p.t) + ',' + y(1 - p.w[2]); });
    var x0 = x(S[0].t), x1 = x(S[S.length - 1].t), g = '';
    [15, 30, 45, 60, 75].forEach(function (t) { g += '<line class="gl" x1="' + x(t) + '" x2="' + x(t) + '" y1="0" y2="' + Hh + '"' + (t === 45 ? '' : ' stroke-dasharray="2 4"') + ' vector-effect="non-scaling-stroke"/>'; });
    g += '<line class="gl" x1="0" x2="' + W + '" y1="' + y(0.5) + '" y2="' + y(0.5) + '" stroke-dasharray="2 4" vector-effect="non-scaling-stroke"/>';
    var win = '<polygon points="' + x0 + ',' + y(0) + ' ' + top.join(' ') + ' ' + x1 + ',' + y(0) + '" fill="rgba(var(--acc-rgb),.5)"/>';
    var loss = '<polygon points="' + x0 + ',' + y(1) + ' ' + mid.join(' ') + ' ' + x1 + ',' + y(1) + '" fill="rgba(' + THEM + ',.4)"/>';
    var drw = '<polygon points="' + top.join(' ') + ' ' + mid.slice().reverse().join(' ') + '" fill="rgba(140,150,165,.16)"/>';
    // fl-sub-v1 (PC 브롬리전: our 72' and 79' goals at 1% sat under the bottom edge): a mark keeps 9 px inside the chart; subs are small ticks at the foot
    var yc = function (v) { return Math.max(9, Math.min(Hh - 9, +y(v))).toFixed(1); };
    var mk = (marks || []).filter(function (q) { return !q.sub; }).map(function (q) { var p = S.filter(function (s) { return s.t >= q.t; })[0] || S[S.length - 1]; return '<circle cx="' + x(q.t) + '" cy="' + yc(p.w[0]) + '" r="4" fill="' + (q.ours ? 'var(--acc)' : 'rgb(' + THEM + ')') + '" stroke="var(--panel)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>'; }).join('')
      + (marks || []).filter(function (q) { return q.sub; }).map(function (q) { return '<line x1="' + x(q.t) + '" x2="' + x(q.t) + '" y1="' + (Hh - 10) + '" y2="' + Hh + '" stroke="var(--muted)" stroke-width="2" vector-effect="non-scaling-stroke"><title>' + q.tip + '</title></line>'; }).join('');
    var lab = [0, 15, 30, 45, 60, 75, 90].map(function (t) { return '<u style="' + (t >= maxT ? 'right:0;transform:none' : 'left:' + (t / maxT * 100).toFixed(1) + '%') + '">' + (t === 45 ? 'HT' : t + "'") + '</u>'; }).join('');
    return '<div style="position:relative"><svg viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="none" style="height:150px">' + g + win + drw + loss + '<polyline points="' + top.join(' ') + '" fill="none" stroke="var(--ink)" stroke-width="1.6" vector-effect="non-scaling-stroke"/>' + mk + '</svg>'
      + '<div style="position:relative;height:14px;font-size:10.5px;color:var(--faint)">' + lab.replace(/<u /g, '<u class="mlb-ax" ') + '</div></div>';
  }
  var AXCSS = '.mlb-ax{position:absolute;text-decoration:none;transform:translateX(-50%)}.mlb-ax:first-child{transform:none}';
  (function () { var s = document.getElementById('mlb-css'); if (s) s.textContent += AXCSS; })();
  var WPC = { k: '', h: '' };
  // The 경기 흐름 box's 승리 확률 view. args from app.js: (d, m, pts, mineHome, ev)
  function wp(d, m, pts, mineHome, ev) {
    var last = pts && pts.length ? pts[pts.length - 1] : null, key = (m.home || '') + '|' + (m.away || '') + '|' + (pts ? pts.length : 0) + '|' + (last ? last.t + ':' + last.hs + ':' + last['as'] : '') + '|' + (ev || []).length + '|' + !!m.live + '|' + (function () { try { var q = Y.psoOf && Y.psoOf(d, m); return q ? q.w || 'p' : ''; } catch (e) { return ''; } })() + '|' + (m.live ? String(m.time || '') + ':' + String(m.period || '') + ':' + !!m.done + ':' + ((m.hStats || {}).ExpectedGoals || '') + ':' + ((m.aStats || {}).ExpectedGoals || '') : '');
    if (WPC.k === key) return WPC.h;
    var Sx = series(d, m, pts, mineHome, ev, false), S = Sx.s;
    // live: the last point uses exactly what '이대로' uses (FM clock, scoreline, match-stat xG) so both read the same %
    var ft = !!m.done || /^\s*full\s*-?\s*time\s*$/i.test(String(m.period || ''));   // full time: lock to the result (same test as app mcIsFT)
    if (m.live && !ft && S.length) { try { var tc = String(m.time || ''), c1 = tc.match(/^\s*(\d+):(\d+)/), x1 = tc.match(/(\d+)(?:\s*\+\s*(\d+))?/), mn = c1 ? Math.min(130, +c1[1] + 1) : x1 ? Math.min(130, +x1[1] + (x1[2] ? +x1[2] : 0)) : null;
      if (mn != null && mn >= S[S.length - 1].t) { var hs0 = m.hStats || {}, as0 = m.aStats || {}, u0 = +(mineHome ? m.hs : m['as']) || 0, t0 = +(mineHome ? m['as'] : m.hs) || 0, xu0 = +((mineHome ? hs0 : as0).ExpectedGoals) || 0, xt0 = +((mineHome ? as0 : hs0).ExpectedGoals) || 0, ru0 = 0, rt0 = 0;
        (ev || []).forEach(function (e) { if (e.k === 'red' && (e.t == null || e.t <= mn)) { if (e.home === mineHome) ru0++; else rt0++; } });
        S.push({ t: mn, w: wpAt(Sx.R, mn, u0, t0, ru0, rt0, xu0, xt0) }); } } catch (e) { } }
    if ((!m.live || ft) && S.length) { var lp = S[S.length - 1], us = +(mineHome ? m.hs : m['as']) || 0, th = +(mineHome ? m['as'] : m.hs) || 0; var pk = us === th && Y.psoOf ? Y.psoOf(d, m) : null; S.push({ t: Math.max(90, lp.t), w: us > th || (pk && pk.w === 'W') ? [1, 0, 0] : us < th || (pk && pk.w === 'L') ? [0, 0, 1] : [0, 1, 0] }); }   // pso-ft-v1: a shootout decides it
    var now = S[S.length - 1].w, pre = S[0].w, lo = 1, hi = 0; S.forEach(function (p) { lo = Math.min(lo, p.w[0]); hi = Math.max(hi, p.w[0]); });
    var marks = (ev || []).filter(function (e) { return e.k === 'goal' && e.t != null; }).map(function (e) { return { t: e.t, ours: e.home === mineHome }; });
    try { if (Y.mcOurSubs) Y.mcOurSubs(m, mineHome).forEach(function (q) { marks.push({ t: q.t, sub: 1, tip: esc(q.t + "' 교체 · " + q.who + (q.out ? ' ↔ ' + q.out : '')) }); }); } catch (e) { }   // fl-sub-v1
    var pc = function (v) { var r = Math.round(v * 100); return r <= 0 && v > 0 ? '<1%' : r >= 100 && v < 1 ? '>99%' : r + '%'; };   // PC 12-04: no hard 0% while the ball is still live
    var h = '<div class="mlb mlb-wp">' + wpSvg(S, m.live, last ? last.t : 0, marks)
      + '<div class="key"><span><i style="background:rgba(var(--acc-rgb),.7)"></i>우리 승 <b>' + pc(now[0]) + '</b></span><span><i style="background:rgba(var(--uin27r, 140, 150, 165), .4)"></i>무 <b>' + pc(now[1]) + '</b></span><span><i style="background:rgba(' + THEM + ',.6)"></i>상대 승 <b>' + pc(now[2]) + '</b></span><span style="margin-left:auto">킥오프 ' + pc(pre[0]) + ' · 최저 ' + pc(lo) + ' · 최고 ' + pc(hi) + '</span></div>'
      + '<p class="mlb-note">점수 · 시간 · 퇴장 · 지금까지 xG와 경기 전 전력으로 야고비가 계산한 값이에요 (FM 내부 값 아님).</p></div>';
    WPC.k = key; WPC.h = h; return h;
  }

  // ── ⚡ after the match: line score, key moments, player credit ──
  function lineScore(r, mineHome, d) {
    var pts = r.pts || [], ev = r.ev || [], edges = [0, 15, 30, 45, 60, 75, 200], has = pts.length >= 3, t0 = has ? (pts[0].t || 0) : 999;
    var at = function (t, k) { var v = 0; for (var i = 0; i < pts.length; i++) { if ((pts[i].t || 0) <= t) v = +pts[i][k] || 0; else break; } return v; };
    var row = function (home) {
      var cells = [], gs = 0, hk = home ? 'hh' : 'ah', xk = home ? 'hx' : 'ax';
      for (var b = 0; b < 6; b++) {
        var g = ev.filter(function (e) { return e.k === 'goal' && e.home === home && e.t != null && e.t > edges[b] && e.t <= edges[b + 1] - (b === 5 ? 0 : 0); }).length; if (b === 0) g += ev.filter(function (e) { return e.k === 'goal' && e.home === home && e.t === 0; }).length; gs += g;
        var known = has && t0 <= edges[b] + 2; cells.push({ g: g, sh: known ? at(edges[b + 1], hk) - at(edges[b], hk) : null, x: known ? at(edges[b + 1], xk) - at(edges[b], xk) : null });
      }
      return cells;
    };
    var H0 = row(true), A0 = row(false), us = mineHome ? H0 : A0, th = mineHome ? A0 : H0, nmU = mineHome ? r.home : r.away, nmT = mineHome ? r.away : r.home;
    var stat = function (m, home, k) { var s = home ? m.hStats : m.aStats; return s && s[k] != null ? s[k] : null; };
    var tot = function (home) { var x = stat(r, home, 'ExpectedGoals'), sh = stat(r, home, 'TotalShots'), ps = stat(r, home, 'TotalPossession'); return '<td><b>' + (home ? r.hs : r['as']) + '</b></td><td>' + (sh != null ? sh : '–') + '</td><td>' + (x != null ? num(x, 2) : '–') + '</td>'; };
    var cell = function (c, ours) { return '<td><b' + (c.g ? ' style="color:' + (ours ? 'var(--acc)' : 'rgb(' + THEM + ')') + '"' : '') + '>' + c.g + '</b></td>'; };
    return '<table class="mlb-tb"><tr><th>팀</th>' + ['15', '30', '45', '60', '75', '90+'].map(function (p) { return '<th>' + p + "'</th>"; }).join('') + '<th>골</th><th>슈팅</th><th>xG</th></tr>'
      + '<tr class="me"><td>' + esc(nmU || '') + '</td>' + us.map(function (c) { return cell(c, true); }).join('') + tot(mineHome) + '</tr>'
      + '<tr><td>' + esc(nmT || '') + '</td>' + th.map(function (c) { return cell(c, false); }).join('') + tot(!mineHome) + '</tr>' + wpRow(r, mineHome, d) + tiltRow(r, mineHome) + '</table>';
  }
  // our win chance at the end of each 15' (the line score's own row: 분석실 already has xG per 15')
  function wpRow(r, mineHome, d) {
    if (!d) return ''; var P0 = r.pts || [], S = series(d, r, P0, mineHome, r.ev, !(P0.length >= 3 && (P0[0].t || 0) <= 5)).s; if (!S || S.length < 2) return '';
    var at = function (t) { var v = S[0].w[0]; for (var i = 0; i < S.length; i++) { if (S[i].t <= t) v = S[i].w[0]; else break; } return v; };
    var last = S[S.length - 1].t, ends = [15, 30, 45, 60, 75, Math.max(90, last)], prev = S[0].w[0];
    return '<tr title="그 구간이 끝났을 때 우리 승리 확률"><td class="dim" style="font-size:11.5px">우리 승리 확률</td>' + ends.map(function (t) { var v = at(t), dv = v - prev; prev = v; return '<td>' + Math.round(v * 100) + '<span class="' + (dv >= 0.1 ? 'up' : dv <= -0.1 ? 'dn' : 'dim') + '" style="display:block;font-size:11px;line-height:1.1">' + (Math.abs(dv) >= 0.1 ? (dv > 0 ? '▲' : '▼') + Math.round(Math.abs(dv) * 100) : '·') + '</span></td>'; }).join('') + '<td colspan="3" class="dim">킥오프 ' + Math.round(S[0].w[0] * 100) + '%</td></tr>';
  }
  // Opta thread's field tilt per 15' (YG.mods.opta.seg → 6 periods {tilt}), one row under the line score when that data exists
  function tiltRow(r, mineHome) {
    var O = Y.mods && Y.mods.opta, S = null; try { S = O && O.seg ? O.seg(r, mineHome) : null; } catch (e) { S = null; } if (!S || S.length !== 6) return '';
    var vals = S.map(function (x) { return x && x.tilt != null ? +x.tilt : null; }), ok = vals.filter(function (v) { return v != null; }); if (!ok.length) return '';
    var avg = ok.reduce(function (a, b) { return a + b; }, 0) / ok.length, pc = function (v) { return Math.round(v <= 1 ? v * 100 : v); };
    return '<tr title="틸트 = 상대 진영 마지막 1/3 패스 중 우리 몫"><td class="dim">틸트</td>' + vals.map(function (v) { return '<td' + (v != null && pc(v) >= 60 ? ' style="color:var(--acc);font-weight:700"' : '') + '>' + (v == null ? '·' : pc(v)) + '</td>'; }).join('') + '<td colspan="3" class="dim">평균 ' + pc(avg) + '%</td></tr>';
  }
  function credit(M) { // ΔEP of our goals: scorer 70 %, assister 30 % (scorer 100 % without an assist)
    var C = {}; M.forEach(function (x) { if (!x.ours || x.e.k !== 'goal' || !x.e.who) return; var n = cleanName(x.e.who), a = x.e.ast ? cleanName(x.e.ast) : null, v = x.dEp;
      (C[n] = C[n] || { v: 0, g: 0, a: 0, close: 0, clutch: 0 }); C[n].v += a ? v * 0.7 : v; C[n].g++; if (x.close) C[n].close += a ? v * 0.7 : v; if (x.close && x.t >= 70) C[n].clutch++;
      if (a) { (C[a] = C[a] || { v: 0, g: 0, a: 0, close: 0, clutch: 0 }); C[a].v += v * 0.3; C[a].a++; if (x.close) C[a].close += v * 0.3; } });
    return C;
  }
  function seasonExc(d) { // every recorded match of this season with its excitement, for "시즌 N번째로 극적"
    var out = []; seasonRecs(d).forEach(function (r) { var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club; try { out.push({ id: r.id, x: excitement(moments(d, r, mh, r.ev)) }); } catch (e) { } });
    return out.sort(function (a, b) { return b.x - a.x; });
  }
  function report(d, r) {
    var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, M = moments(d, r, mh, r.ev);
    var ls = ''; try { ls = lineScore(r, mh, d); } catch (e) { ls = ''; }
    var key = M.slice().sort(function (a, b) { return Math.abs(b.dW) - Math.abs(a.dW); }).slice(0, 4).sort(function (a, b) { return a.t - b.t; });
    var C = credit(M), names = Object.keys(C).sort(function (a, b) { return C[b].v - C[a].v; }).slice(0, 5);
    var exc = excitement(M), rank = 0, n = 0; try { var SE = seasonExc(d); n = SE.length; SE.forEach(function (x, i) { if (x.id === r.id) rank = i + 1; }); } catch (e) { }
    var pc = function (v) { return Math.round(v * 100); };
    var T = []; try { T = turns(d, r, mh, M); } catch (e) { T = []; } var lp = r.pts || [], tmx = Math.max(90, lp.length ? +lp[lp.length - 1].t || 0 : 0);
    var km = T.length ? turnsHtml(T, tmx) : key.length ? '<table class="mlb-tb">' + key.map(function (x) { var who = x.e.who ? cleanName(x.e.who) : (x.ours ? '우리' : '상대'), what = x.e.k === 'goal' ? '골' : '퇴장';
      return '<tr><td class="dim">' + x.t + "'</td><td style=\"text-align:left\">" + esc(who) + ' ' + what + (x.ours ? '' : ' <span class="dim">(상대)</span>') + '</td><td class="dim">' + pc(x.b[0]) + '→' + pc(x.a[0]) + '%</td><td class="' + (x.dW >= 0 ? 'up' : 'dn') + '"><b>' + (x.dW >= 0 ? '+' : '−') + Math.abs(pc(x.dW)) + '</b></td></tr>'; }).join('') + '</table>' : '<p class="mlb-note">골 기록이 없어요.</p>';
    var mx = Math.max(0.2, names.reduce(function (s, k) { return Math.max(s, Math.abs(C[k].v)); }, 0));
    var wpa = names.length ? names.map(function (k) { var v = C[k].v; return '<div class="mlb-pr" style="grid-template-columns:minmax(70px,110px) minmax(0,1fr) 44px"><span>' + esc(H.lastName ? H.lastName(k) : k) + '</span><div class="mlb-hb"><i style="left:0;width:' + Math.min(100, Math.abs(v) / mx * 100).toFixed(0) + '%;background:var(--acc)"></i></div><b>' + (v >= 0 ? '+' : '') + num(v, 2) + '</b></div>'; }).join('') : '<p class="mlb-note">골에 관여한 우리 선수가 없어요.</p>';
    return '<div class="card gmd-c mlb mlb-wrap"><h4><span>⚡ 승부의 순간</span><small style="margin-left:10px">흥분도 ' + Math.round(exc * 100) + (rank && n >= 3 ? ' · 이번 시즌 ' + n + '경기 중 ' + rank + '번째로 짜릿' : '')   /* mlb-rank-v1 (PC 12-06: '시즌 4/22위' read like the league table) */ + '</small></h4>'
      + (ls ? '<div class="mlb-lb">라인스코어 <i>15분 구간별 골 · 아래는 구간 끝 승리 확률</i></div><div style="overflow-x:auto">' + ls + '</div>' : '')
      + '<div class="mlb-two"><div><div class="mlb-lb">' + (T.length ? '경기가 바뀐 순간 <i>누르면 흐름 그래프에서 보여요 · 교체 줄은 앞뒤 15분 비교(원인이라는 뜻은 아니에요)</i>' : '결정적 순간 <i>우리 승리 확률 전 → 후 · %p</i>') + '</div>' + km + '</div><div><div class="mlb-lb">기여 승점 <i>골 70% · 도움 30%</i></div>' + wpa + '</div></div>'
      + '<p class="mlb-note">기여 승점 = 그 골로 늘어난 기대 승점(승 3 · 무 1). 실점·선방은 누가 관여했는지 읽지 못해 빠져요.</p></div>';
  }

  // ── 📊 player profile ──
  var PM = [['xg', 'xG/90', 'a'], ['goals', '골/90', 'a'], ['shots', '슈팅', 'a'], ['sot', '유효 슈팅', 'a'], ['kp', '키패스', 'c'], ['prog', '전진 패스', 'c'], ['xa', 'xA/90', 'c'], ['cc', '기회 창출', 'c'], ['drb', '드리블', 'c'], ['tkc', '태클 성공', 'd'], ['int', '인터셉트', 'd'], ['hdc', '공중볼', 'd'], ['pcp', '패스 성공률', 'd']];
  var LINE = function (pos) { var p = String(pos || '').toUpperCase(); if (/GK/.test(p)) return 'G'; if (/^(D|CB|LB|RB|SW|WB|LWB|RWB)/.test(p)) return 'D'; if (/^(ST|CF|F)/.test(p)) return 'A'; return 'M'; };
  function pctOf(list, v) { var vals = list.filter(function (x) { return x != null && !isNaN(x); }); if (vals.length < 3 || v == null) return null; var below = vals.filter(function (x) { return x < v; }).length, same = vals.filter(function (x) { return x === v; }).length; return Math.max(1, Math.min(99, Math.round((below + (same - 1) / 2) * 100 / Math.max(1, vals.length - 1)))); }
  function leagueRanks(d, name) {
    var n = cleanName(name), out = []; ((d.stats && d.stats.league) || []).forEach(function (b) { (b.rows || []).forEach(function (r, i) { if (cleanName(r.name) === n && i < 20) out.push([b.title, i + 1]); }); });
    return out.sort(function (a, b) { return a[1] - b[1]; });
  }
  function pct(d, p, lab) {
    var one = lab === 'one'; if (one) lab = false;   // pd-one-v1: the season chart of 경기 is on the same tab, so no second rating line
    if (!p) return '';
    var roll = function () { if (one) return ''; var h = ''; try { h = rolling(d, p, lab ? 360 : 560); } catch (e) { } return h && !lab ? '<div class="pd-sec mlb">' + h + '</div>' : h; };   // pl-stat-v1: in the player window the head has the totals and the 경기 tab the kinds of match, so only the percentiles and the form line stay
    if (p.keeper) return lab ? '' : roll();
    var all = H.labPlayers(d), me = all.filter(function (x) { return x.p === p || cleanName(x.p.name) === cleanName(p.name); })[0];
    if (!me || all.length < 4) return lab ? '' : '<div class="pd-sec mlb"><h3>팀 내 백분위</h3><p class="empty">출전 180분이 넘으면 팀 동료들과 비교해 보여 줘요.</p></div>' + roll();
    var ln = LINE(H.posName(p.pos)), same = all.filter(function (x) { return LINE(H.posName(x.p.pos)) === ln; }), pool = same.length >= 6 ? same : all, poolTxt = same.length >= 6 ? { D: '수비수', M: '미드필더', A: '공격수' }[ln] + ' ' + pool.length + '명' : '필드 선수 ' + pool.length + '명';
    var rows = PM.map(function (m) { var v = me.v[m[0]], pc = pctOf(pool.map(function (x) { return x.v[m[0]]; }), v); return { m: m, v: v, p: pc }; }).filter(function (r) { return r.p != null; });
    var grp = function (g) { var L = rows.filter(function (r) { return r.m[2] === g; }); return L.length ? Math.round(L.reduce(function (s, r) { return s + r.p; }, 0) / L.length) : null; };
    var rankIn = function (f) { var v = f(p), list = pool.map(function (x) { return f(x.p); }); return 1 + list.filter(function (x) { return x > v; }).length; };
    var LR = leagueRanks(d, p.name), lr = function (re) { var x = LR.filter(function (q) { return re.test(String(q[0])); })[0]; return x ? '리그 ' + x[1] + '위' : ''; };
    var mins = p.minutes || 0, st = me.v;
    var big = [['경기', p.apps || 0, (p.starts != null ? '선발 ' + p.starts : '')], ['출전(분)', num(mins), ''], ['골', p.goals || 0, lr(/골|득점|goal/i) || '팀 ' + rankIn(function (x) { return x.goals || 0; }) + '위'], ['도움', p.assists || 0, lr(/도움|assist/i) || '팀 ' + rankIn(function (x) { return x.assists || 0; }) + '위'],
      ['키패스/90', st.kp != null ? num(st.kp, 1) : '–', ''], ['평점', p.rating ? num(p.rating, 2) : '–', lr(/평점|rating/i) || (p.rating ? '팀 ' + rankIn(function (x) { return x.rating || 0; }) + '위' : '')]];
    var bigH = '<div class="mlb-big">' + big.map(function (b) { return '<div><small>' + b[0] + '</small><b>' + b[1] + '</b><em class="' + (/리그/.test(b[2]) ? 'hi' : '') + '">' + (b[2] || '&nbsp;') + '</em></div>'; }).join('') + '</div>';
    var gA = grp('a'), gC = grp('c'), gD = grp('d');
    var gs = '<div class="mlb-gs">' + [['공격', gA], ['창출', gC], ['수비 · 정확도', gD]].filter(function (g) { return g[1] != null; }).map(function (g) { return '<div><small>' + g[0] + '</small><b class="' + (g[1] >= 80 ? 'hi' : '') + '">' + g[1] + '</b></div>'; }).join('') + '</div>';
    var fmtV = function (r) { return r.m[0] === 'pcp' ? Math.round(r.v) + '%' : num(r.v, r.v < 1 ? 2 : 1); };
    var bars = rows.map(function (r) { return '<div class="mlb-pr"><span>' + r.m[1] + '</span><div class="mlb-tr"><i style="width:' + r.p + '%;opacity:' + (0.25 + 0.75 * r.p / 100).toFixed(2) + '"></i></div><b class="' + (r.p >= 80 ? 'hi' : '') + '">' + r.p + '</b><em>' + fmtV(r) + '</em></div>'; }).join('');
    var sw = rows.filter(function (r) { return r.p >= 80; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 2).map(function (r) { return ['up', r.m[1] + ' 상위 ' + Math.max(1, 100 - r.p) + '%']; })
      .concat(rows.filter(function (r) { return r.p <= 20; }).sort(function (a, b) { return a.p - b.p; }).slice(0, 1).map(function (r) { return ['dn', r.m[1] + ' 하위 ' + Math.max(1, r.p) + '%']; }));
    var right = ''; if (lab) try { right = roll() + splits(d, p); } catch (e) { right = ''; }
    // 데이터 랩 shows the percentiles and strengths in 선수 백분위 right beside this card, so here only what that one lacks.
    if (lab) return '<div class="card mlb mlb-wrap"><h3>기록 요약 · 상황별<small>' + esc(cleanName(p.name)) + ' · 순위는 ' + esc(poolTxt) + ' 중</small></h3>' + bigH + right + '</div>';
    return '<div class="pd-sec mlb"><h3>팀 안 백분위<small>' + esc(poolTxt) + ' 중 · 90분당 · 99 = 최고</small></h3>' + (rows.length > 3 ? gs : '') + bars
      + (sw.length && rows.length > 3 ? '<div class="mlb-lb">강점 · 약점</div>' + sw.map(function (x) { return '<div class="mlb-sw"><i style="background:' + (x[0] === 'up' ? 'var(--acc)' : 'rgb(' + THEM + ')') + '"></i>' + esc(x[1]) + '</div>'; }).join('') : '') + '</div>' + roll();
  }
  function myGames(d, p) { var n = cleanName(p.name); return (Y.perfAll(d).games || []).filter(function (g) { return g && !g.multi; }).map(function (g) { var x = (g.ps || []).filter(function (y) { return y.n === n; })[0]; return x ? { g: g, x: x } : null; }).filter(Boolean).reverse(); }
  function rolling(d, p, wide) {
    var G = myGames(d, p).filter(function (r) { return r.x.r > 0; }).slice(-24); if (G.length < 6) return '';
    var R = [], i; for (i = 4; i < G.length; i++) { var s = 0; for (var j = i - 4; j <= i; j++) s += G[j].x.r; R.push(s / 5); }
    var team = []; (Y.perfAll(d).games || []).slice(0, 24).forEach(function (g) { (g.ps || []).forEach(function (y) { if (y.r > 0 && (y.m || 90) >= 45) team.push(y.r); }); });
    var tAvg = team.length ? team.reduce(function (a, b) { return a + b; }, 0) / team.length : null;
    var lo = Math.min.apply(null, R.concat(tAvg != null ? [tAvg] : [])) - 0.15, hi = Math.max.apply(null, R.concat(tAvg != null ? [tAvg] : [])) + 0.15, W = wide || 360, Hh = 112;
    var x = function (k) { return (24 + k * (W - 34) / Math.max(1, R.length - 1)).toFixed(1); }, y = function (v) { return (8 + (hi - v) * (Hh - 26) / (hi - lo)).toFixed(1); };
    var s2 = ''; [Math.ceil(lo * 2) / 2, Math.floor(hi * 2) / 2].forEach(function (v) { if (v > lo && v < hi) s2 += '<line class="gl" x1="24" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="0" y="' + (+y(v) + 4) + '">' + v.toFixed(1) + '</text>'; });
    if (tAvg != null) s2 += '<line x1="24" x2="' + W + '" y1="' + y(tAvg) + '" y2="' + y(tAvg) + '" stroke="var(--muted)" stroke-dasharray="3 3"/><text x="' + W + '" y="' + (+y(tAvg) + (R[R.length - 1] < tAvg ? -5 : 13)) + '" text-anchor="end" style="paint-order:stroke;stroke:var(--panel);stroke-width:5px">팀 평균 ' + num(tAvg, 2) + '</text>';
    s2 += '<polyline points="' + R.map(function (v, k) { return x(k) + ',' + y(v); }).join(' ') + '" fill="none" stroke="var(--acc)" stroke-width="2"/><circle cx="' + x(R.length - 1) + '" cy="' + y(R[R.length - 1]) + '" r="3.5" fill="var(--acc)"/>';
    s2 += '<text x="24" y="' + (Hh - 2) + '">← 이전</text><text x="' + W + '" y="' + (Hh - 2) + '" text-anchor="end">최근</text>';
    var last = R[R.length - 1], prev = R.length > 5 ? R[R.length - 6] : R[0], best = Math.max.apply(null, R);
    var cap = '5경기 이동 평균 · 최근 ' + G.length + '경기';
    return (wide > 360 ? '<h3>평점 흐름<small>' + cap + '</small></h3>' : '<div class="mlb-lb">롤링 평점 <i>' + cap + '</i></div>') + '<svg viewBox="0 0 ' + W + ' ' + Hh + '">' + s2 + '</svg>'
      + '<div class="mlb-gs" style="margin-top:4px"><div><small>최근 5경기</small><b>' + num(last, 2) + '</b> <span class="' + (last >= prev ? 'up' : 'dn') + '" style="font-size:11.5px;font-weight:700">' + (last >= prev ? '▲' : '▼') + num(Math.abs(last - prev), 2) + '</span></div><div><small>최고 구간</small><b>' + num(best, 2) + '</b></div></div>';
  }
  function splits(d, p) {
    var G = myGames(d, p).filter(function (r) { return r.x.r > 0; }); if (G.length < 4) return '';
    var T = d.table || [], n = T.length, posOf = {}; T.forEach(function (r) { posOf[r.team] = r.pos; });
    var avg = G.reduce(function (s, r) { return s + r.x.r; }, 0) / G.length;
    var S = [['홈', function (r) { return r.g.home; }], ['원정', function (r) { return !r.g.home; }], ['상위 6팀 상대', function (r) { return posOf[r.g.opp] && posOf[r.g.opp] <= 6; }], ['하위 6팀 상대', function (r) { return posOf[r.g.opp] && n >= 12 && posOf[r.g.opp] > n - 6; }],
      ['60분 이상', function (r) { return (r.x.m || 0) >= 60; }], ['60분 미만', function (r) { return (r.x.m || 0) > 0 && (r.x.m || 0) < 60; }], ['이긴 경기', function (r) { return r.g.res === 'W'; }], ['진 경기', function (r) { return r.g.res === 'L'; }]];
    var rows = S.map(function (s) { var L = G.filter(s[1]); if (!L.length) return ''; var rt = L.reduce(function (a, r) { return a + r.x.r; }, 0) / L.length, ga = L.reduce(function (a, r) { return a + (r.x.g || 0) + (r.x.a || 0); }, 0), dd = rt - avg;
      var bg = Math.abs(dd) < 0.08 || L.length < 2 ? '' : dd > 0 ? 'background:rgba(var(--acc-rgb),' + Math.min(0.45, dd * 0.9).toFixed(2) + ')' : 'background:rgba(' + THEM + ',' + Math.min(0.4, -dd * 0.8).toFixed(2) + ')';
      return '<tr><td>' + s[0] + '</td><td class="dim">' + L.length + '</td><td><span class="c" style="' + bg + '">' + num(rt, 2) + '</span></td><td>' + ga + '</td></tr>'; }).join('');
    return '<div class="mlb-lb">상황별 <i>칸 색 = 내 평균 ' + num(avg, 2) + ' 대비</i></div><table class="mlb-tb"><tr><th>상황</th><th>경기</th><th>평점</th><th>골+도움</th></tr>' + rows + '</table>';
  }

  // ── 🏅 season ──
  function seasonRecs(d) {
    // the season holding today's game date, from 1 July (FM's European calendar)
    var gd = String(d.gameDate || '').slice(0, 10), gy = parseInt(gd, 10), from = gy > 1900 ? (+gd.slice(5, 7) >= 7 ? gy : gy - 1) + '-07-01' : '';
    var S = I.mcStore(d), L = ((S && S.list) || []).filter(function (r) { return r && r.date && (!from || String(r.date).slice(0, 10) >= from) && !I.isFriendlyComp(r.comp) && (r.ev || []).length; });
    // mlb-club-v1 (PC 12-10 Venezia: 기여 승점 listed Middlesbrough's Lankshear · Conway · Edmundson above Adorante): a career that moved
    //   club mid-season keeps one match store, so only this club's matches count here
    var cl = cleanName(d.club || ''); if (cl) L = L.filter(function (r) { return cleanName(r.home || '') === cl || cleanName(r.away || '') === cl; });
    return L;
  }
  function pointsAdded(d) {
    var tot = {}, perGame = [];
    seasonRecs(d).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).forEach(function (r) {
      var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, C = credit(moments(d, r, mh, r.ev));
      Object.keys(C).forEach(function (k) { var t = tot[k] = tot[k] || { v: 0, g: 0, a: 0, close: 0, clutch: 0, path: [] }; t.v += C[k].v; t.g += C[k].g; t.a += C[k].a; t.close += C[k].close; t.clutch += C[k].clutch; });
      perGame.push(Object.keys(tot).reduce(function (o, k) { o[k] = tot[k].v; return o; }, {}));
    });
    return { tot: tot, games: perGame };
  }
  function leaderboard(d) {
    var P = pointsAdded(d), T = P.tot, ks = Object.keys(T).sort(function (a, b) { return T[b].v - T[a].v; }).slice(0, 10);
    if (!ks.length) return '<p class="empty">야고비를 켜 둔 채 치른 이번 시즌 경기의 골 기록이 쌓이면 보여요.</p>';
    var sq = {}; (d.squad || []).forEach(function (p) { sq[cleanName(p.name)] = p; });
    var rated = (d.squad || []).filter(function (p) { return p.rating && (p.minutes || 0) >= 270; }).sort(function (a, b) { return b.rating - a.rating; }).map(function (p) { return cleanName(p.name); });
    var mx = Math.max(0.5, T[ks[0]].v);
    var rows = ks.map(function (k, i) { var t = T[k], p = sq[k], rr = rated.indexOf(k) + 1, tag = rr && rr - (i + 1) >= 3 && t.v >= 1 ? '<span class="mlb-tag">결정적</span>' : '';
      return '<tr class="' + (i === 0 ? 'me' : '') + '"><td class="dim">' + (i + 1) + '</td><td style="text-align:left">' + esc(k) + (p && p.pos ? ' <span class="dim">' + esc(fmtPos642(p.pos)) + '</span>' : '') + '</td><td style="text-align:left;min-width:110px"><div class="mlb-hb"><i style="left:0;width:' + Math.max(2, t.v / mx * 100).toFixed(0) + '%;background:' + (i < 3 ? 'var(--acc)' : 'var(--muted)') + '"></i></div></td><td><b>+' + num(t.v, 1) + '</b></td><td>' + num(t.close, 1) + '</td><td>' + (t.clutch || '–') + '</td><td>' + t.g + '·' + t.a + '</td><td>' + (p && p.rating ? num(p.rating, 2) : '–') + '</td><td>' + (rr ? rr + '위' : '–') + tag + '</td></tr>'; }).join('');
    // running totals of the top three, match by match
    var top = ks.slice(0, 3), G = P.games, chart = '';
    if (G.length >= 4) {
      var W = 640, Hh = 120, maxV = Math.max(1, T[top[0]].v), x = function (i) { return (26 + i * (W - 120) / Math.max(1, G.length - 1)).toFixed(1); }, y = function (v) { return (8 + (maxV - v) * (Hh - 24) / maxV).toFixed(1); };
      chart = '<svg viewBox="0 0 ' + W + ' ' + Hh + '">' + [0, Math.round(maxV / 2), Math.floor(maxV)].map(function (v) { return '<line class="gl" x1="26" x2="' + (W - 94) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="0" y="' + (+y(v) + 4) + '">' + v + '</text>'; }).join('')
        + (function () { var ly = top.map(function (k) { return +y(G[G.length - 1][k] || 0) + 4; }); for (var q = 1; q < ly.length; q++) if (ly[q] - ly[q - 1] < 13) ly[q] = ly[q - 1] + 13; return top.map(function (k, j) { var col = j === 0 ? 'var(--acc)' : j === 1 ? 'var(--ink)' : 'var(--muted)', last = G[G.length - 1][k] || 0; return '<polyline points="' + G.map(function (g, i) { return x(i) + ',' + y(g[k] || 0); }).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="2"/><text class="nm" x="' + (W - 90) + '" y="' + ly[j] + '" style="fill:' + col + '">' + esc(H.lastName ? H.lastName(k) : k) + ' ' + num(last, 1) + '</text>'; }).join(''); })()
        + '<text x="26" y="' + (Hh - 1) + '">1경기</text><text x="' + (W - 94) + '" y="' + (Hh - 1) + '" text-anchor="end">' + G.length + '경기</text></svg>';
    }
    return '<table class="mlb-tb"><tr><th>#</th><th style="text-align:left">선수</th><th style="text-align:left">기여 승점</th><th></th><th>접전</th><th>클러치</th><th>골·도움</th><th>평점</th><th>평점 순위</th></tr>' + rows + '</table>'
      + (chart ? '<div class="mlb-lb">누적 기여 승점 <i>Top 3 · 경기별</i></div>' + chart : '')
      + '<p class="mlb-note">골 하나가 늘린 기대 승점(승 3 · 무 1)을 골 70% · 도움 30%로 나눠 더했어요. 접전 = 동점이나 1골 차에서 · 클러치 = 그중 70분 이후 골. 야고비를 켜 둔 채 치른 경기만 들어가요.</p>';
  }
  // next fixtures: how far the season's odds move with a win, a draw or a loss (the same simulation as 예측, run on a table with that result added)
  var IMP = { k: '', v: null, busy: false };
  function focusZone(me) { var best = null; ['champion', 'up', 'playoff', 'europe', 'europe2', 'down'].forEach(function (z) { var p = me.zones && me.zones[z]; if (p == null || p < 0.02 || p > 0.98) return; if (!best || Math.abs(p - 0.5) < Math.abs(me.zones[best] - 0.5)) best = z; }); return best; }
  function withResult(d, opp, home, res) {
    var gU = res === 'W' ? 1 : 0, gT = res === 'L' ? 1 : 0;
    var rows = (d.table || []).map(function (r) { var c = {}; for (var k in r) c[k] = r[k];
      if (r.mine || r.team === opp) { var me = !!r.mine, gf = me ? gU : gT, ga = me ? gT : gU; c.played = (r.played || 0) + 1; c.gf = (r.gf || 0) + gf; c.ga = (r.ga || 0) + ga; c.gd = (r.gd || 0) + gf - ga; c.points = (r.points || 0) + (gf > ga ? 3 : gf === ga ? 1 : 0); }
      return c; });
    return { table: rows, chart: d.chart, status: { remaining: Math.max(0, ((d.status && d.status.remaining) || 0) - 1) } };
  }
  function impCompute(d, done) {
    var sim = I.getSim(d), me = sim && sim.filter(function (r) { return r.mine; })[0]; if (!me) { done(null); return; }
    var z = focusZone(me), T = {}; (d.table || []).forEach(function (r) { T[r.team] = 1; });
    var fx = (d.next || []).filter(function (g) { return g && g.opp && T[g.opp] && !I.isFriendlyComp(g.comp); }).slice(0, 3);
    if (!z || !fx.length) { done({ z: z, base: z ? me.zones[z] : null, fx: [] }); return; }
    var out = [], jobs = []; fx.forEach(function (g, i) { ['W', 'D', 'L'].forEach(function (res) { jobs.push([i, g, res]); }); });
    var step = function () {
      var j = jobs.shift(); if (!j) { done({ z: z, base: me.zones[z], fx: out }); return; }
      var r = null; try { if (j[0] === 0 && I.whatIf) r = I.whatIf(d, j[1].opp, j[1].home, j[2]); else { var s = I.simulate(withResult(d, j[1].opp, j[1].home, j[2]), 1000); r = s && s.filter(function (x) { return x.mine; })[0]; } } catch (e) { r = null; }   /* cons-whatif-v1: the next match = same numbers as 홈 · 인사이트 */
      var o = out[j[0]] = out[j[0]] || { g: j[1] }; o[j[2]] = r && r.zones ? r.zones[z] || 0 : null;
      setTimeout(step, 30);
    };
    setTimeout(step, 60);
  }
  function impHtml(d, R) {
    if (!R) return '<p class="mlb-note">순위표를 읽으면 계산해요.</p>';
    if (!R.z) return '<p class="mlb-note">지금은 결과에 따라 크게 흔들리는 구역이 없어요 (모두 2% 미만이거나 98% 넘음).</p>';
    if (!R.fx.length) return '<p class="mlb-note">남은 리그 경기를 찾지 못했어요.</p>';
    var zl = I.zoneLabel ? I.zoneLabel(R.z) : R.z, pc = function (v) { return v == null ? '–' : Math.round(v * 100) + '%'; }, dp = function (v) { if (v == null) return '–'; var x = Math.round((v - R.base) * 100); return (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x); };
    var mx = Math.max(0.05, R.fx.reduce(function (s, o) { return Math.max(s, (o.W || 0) - (o.L || 0)); }, 0));
    return '<table class="mlb-tb"><tr><th>상대</th><th></th><th style="text-align:left">중요도 <span class="dim">(승−패 폭)</span></th><th>승</th><th>무</th><th>패</th></tr>' + R.fx.map(function (o, i) { var sw = (o.W || 0) - (o.L || 0);
      return '<tr class="' + (i === 0 ? 'me' : '') + '"><td>' + esc(o.g.opp) + '</td><td class="dim">' + (o.g.home ? '홈' : '원정') + '</td><td style="text-align:left;min-width:90px"><div style="display:flex;gap:6px;align-items:center"><div class="mlb-hb" style="flex:1"><i style="left:0;width:' + Math.max(3, sw / mx * 100).toFixed(0) + '%;background:var(--acc);opacity:' + (0.35 + 0.65 * sw / mx).toFixed(2) + '"></i></div><b>' + Math.round(sw * 100) + '</b></div></td><td class="up">' + dp(o.W) + '</td><td>' + dp(o.D) + '</td><td class="dn">' + dp(o.L) + '</td></tr>'; }).join('') + '</table>'
      + '<p class="mlb-note">' + esc(String(zl).replace(/<[^>]+>/g, '')) + ' 확률 지금 ' + pc(R.base) + ' 기준, 그 경기 결과만 더해 ' + '1,000번 다시 시뮬레이션한 %p 변화예요.</p>';
  }
  function band(d) {
    var st = Y.strengths(d), T = d.table || [], me = T.filter(function (r) { return r.mine; })[0]; if (!st || !me) return '';
    var total = (d.chart && d.chart.length) || (me.played + ((d.status && d.status.remaining) || 0)), left = Math.max(0, total - me.played); if (!left) return '';
    var mu = 0, va = 0, n = 0; T.forEach(function (r) { if (r.mine) return; [true, false].forEach(function (h) { var o = Y.matchOdds(st, me.team, r.team, h); if (!o) return; var e = 3 * o.win + o.draw, e2 = 9 * o.win + o.draw; mu += e; va += e2 - e * e; n++; }); });
    if (!n) return ''; var em = mu / n * left, sd = Math.sqrt(va / n * left), base = me.points || 0;
    // merge: centre on the 예측 simulation's own expected points so this card and '가장 유력한 순위 · 예상 승점' never disagree
    try { var sm = (I.getSim(d) || []).filter(function (r) { return r.mine; })[0]; if (sm && sm.exp != null && isFinite(sm.exp)) em = sm.exp - base; } catch (e) { }
    var m50 = [base + em - 0.674 * sd, base + em + 0.674 * sd], m80 = [base + em - 1.2816 * sd, base + em + 1.2816 * sd], mid = base + em;
    var sim = I.getSim(d) || [], cut = sim.length ? sim[0].cutoffs : null, cuts = []; if (cut) { var zs = {}; T.forEach(function (r, i) { if (r.zone && r.zone !== 'down') zs[r.zone] = i; }); Object.keys(zs).forEach(function (z) { cuts.push([I.zoneLabel ? String(I.zoneLabel(z)).replace(/<[^>]+>/g, '') : z, cut[zs[z]]]); }); var dn = T.map(function (r) { return r.zone; }).indexOf('down'); if (dn > 0) cuts.push(['잔류', cut[dn - 1]]); }
    var lo = Math.max(0, Math.floor(Math.min(m80[0] - 10, base) / 5) * 5), hi = Math.ceil((m80[1] + 10) / 5) * 5, W = 460, x = function (v) { return (8 + (v - lo) * (W - 16) / Math.max(1, hi - lo)).toFixed(1); };
    var s = '<rect x="' + x(m80[0]) + '" y="20" width="' + (x(m80[1]) - x(m80[0])).toFixed(1) + '" height="16" fill="rgba(var(--acc-rgb),.22)"/><rect x="' + x(m50[0]) + '" y="20" width="' + (x(m50[1]) - x(m50[0])).toFixed(1) + '" height="16" fill="rgba(var(--acc-rgb),.45)"/><rect x="' + (x(mid) - 1.5) + '" y="16" width="3" height="24" fill="var(--acc)"/><rect x="' + (x(base) - 1) + '" y="22" width="2" height="12" fill="var(--ink)"/>';
    var seenC = {}; cuts = cuts.filter(function (c) { if (seenC[c[0]] || !(c[1] >= m80[0] - 10 && c[1] <= m80[1] + 10)) return false; seenC[c[0]] = 1; return true; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 3);
    cuts.forEach(function (c, i) { if (!(c[1] > lo && c[1] < hi)) return; s += '<line x1="' + x(c[1]) + '" x2="' + x(c[1]) + '" y1="12" y2="44" stroke="var(--muted)" stroke-dasharray="2 3"/><text x="' + x(c[1]) + '" y="' + (i % 2 ? 56 : 9) + '" text-anchor="middle">' + esc(c[0]) + ' ' + Math.round(c[1]) + '</text>'; });
    s += '<text x="' + x(lo) + '" y="56">' + lo + '</text><text x="' + x(hi) + '" y="56" text-anchor="end">' + hi + '점</text>';
    return '<div class="mlb-lb">최종 승점 예측 <i>지금 ' + base + '점 · 남은 ' + left + '경기 · 진한 띠 50% · 옅은 띠 80%</i></div><div class="mlb-gs"><div><small>예상</small><b class="hi">' + Math.round(mid) + '점</b></div><div><small>50% 범위</small><b>' + Math.round(m50[0]) + '–' + Math.round(m50[1]) + '</b></div><div><small>80% 범위</small><b>' + Math.round(m80[0]) + '–' + Math.round(m80[1]) + '</b></div></div><svg class="mlb-gsv" viewBox="0 0 ' + W + ' 60">' + s + '</svg>';
  }
  var SEQ = 0;
  // Data Lab › 우리 팀: the season's most dramatic matches (same excitement index as 승부의 순간), a win-probability strip each; row opens the match record
  function drama(d) {
    var R = seasonRecs(d), byId = {}; R.forEach(function (r) { byId[r.id] = r; });
    var L = seasonExc(d).filter(function (x) { return x.x > 0 && byId[x.id]; }).slice(0, 5);
    if (!L.length) return '';
    var spark = function (S) { var W = 120, Hh = 24, x = function (t) { return (t / Math.max(90, S[S.length - 1].t) * W).toFixed(1); }, y = function (v) { return (2 + (1 - v) * (Hh - 4)).toFixed(1); };
      return '<svg viewBox="0 0 ' + W + ' ' + Hh + '" style="width:120px;height:24px"><line class="gl" x1="0" x2="' + W + '" y1="' + y(.5) + '" y2="' + y(.5) + '" stroke-dasharray="2 3"/><polyline points="' + S.map(function (p) { return x(p.t) + ',' + y(p.w[0]); }).join(' ') + '" fill="none" stroke="var(--acc)" stroke-width="1.6"/></svg>'; };
    var rows = L.map(function (o, i) { var r = byId[o.id], mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, opp = mh ? r.away : r.home, gu = mh ? r.hs : r['as'], gt = mh ? r['as'] : r.hs;
      var M = moments(d, r, mh, r.ev), big = M.slice().sort(function (a, b) { return Math.abs(b.dW) - Math.abs(a.dW); })[0], S = series(d, r, null, mh, r.ev, true).s, sp = ''; try { sp = spark(S); } catch (e) { sp = ''; }
      var res = gu > gt ? '<b class="up">승</b>' : gu < gt ? '<b class="dn">패</b>' : '<b>무</b>';
      var bw = big ? big.t + "' " + esc(big.e.who ? (H.lastName ? H.lastName(cleanName(big.e.who)) : cleanName(big.e.who)) : (big.ours ? '우리' : '상대')) + ' ' + (big.e.k === 'goal' ? '골' : '퇴장') + ' <span class="' + (big.dW >= 0 ? 'up' : 'dn') + '">' + (big.dW >= 0 ? '+' : '') + Math.round(big.dW * 100) + '</span>' : '';
      return '<tr data-mcsel="' + esc(String(r.id)) + '" style="cursor:pointer" title="지난 경기 기록에서 열기"><td class="dim">' + (i + 1) + '</td><td style="text-align:left;white-space:nowrap">' + esc(String(r.date).slice(5, 10).replace('-', '.')) + ' <b>' + esc(opp || '') + '</b> <span class="dim">' + (mh ? '홈' : '원정') + '</span></td><td>' + res + ' ' + gu + '–' + gt + '</td><td>' + sp + '</td><td style="text-align:left;white-space:nowrap">' + bw + '</td><td><b>' + Math.round(o.x * 100) + '</b></td></tr>'; }).join('');
    return '<div class="card mlb"><h3>⚡ 가장 극적이었던 경기<small>흥분도 = 경기 중 승리 확률이 움직인 양 · 누르면 지난 경기 기록</small></h3><table class="mlb-tb"><tr><th>#</th><th style="text-align:left">경기</th><th>결과</th><th>승리 확률</th><th style="text-align:left">가장 큰 순간 (%p)</th><th>흥분도</th></tr>' + rows + '</table></div>';
  }
  function season(d, part, slot) {
    if (part === 'lead') { var lb0 = ''; try { lb0 = leaderboard(d); } catch (e) { lb0 = ''; } return '<div class="card mlb"><h3>🏅 기여 승점 순위<small>누가 승점을 만들었나 · 이번 시즌 우리 팀</small></h3>' + lb0 + '</div>'; }
    var key = (d.table || []).map(function (r) { return r.team + ':' + r.played + ':' + r.points; }).join('|') + '#' + ((d.next || [])[0] || {}).opp, id = 'mlbimp-' + (part || 'all'), imp;   // clk-only-v1: one id per place (a new number each draw made the whole 예측 room look new every second)
    if (!(d.next || []).length && (d.seasonComplete || (d.status && d.status.remaining === 0 && d.status.played > 0))) imp = '<p class="mlb-note">리그가 끝나서 남은 경기가 없어요.</p>';
    else if (IMP.k === key && IMP.v !== undefined && !IMP.busy) imp = impHtml(d, IMP.v);
    else { imp = '<p class="mlb-note">계산 중…</p>'; if (!(IMP.busy && IMP.k === key)) { IMP.k = key; IMP.busy = true; impCompute(d, function (v) { IMP.v = v; IMP.busy = false; var el = document.getElementById(id); if (el) el.innerHTML = impHtml(d, v); }); } else { var w = setInterval(function () { if (!IMP.busy) { clearInterval(w); var el = document.getElementById(id); if (el) el.innerHTML = impHtml(d, IMP.v); } }, 400); } }
    var bd = ''; try { bd = band(d); } catch (e) { bd = ''; }
    if (part === 'imp' && slot) bd = slot('band',bd);
    if (part === 'imp') return '<div class="card mlb mlb-wrap"><h3>📅 남은 일정 중요도<small>다음 경기 결과에 따라 시즌 확률이 얼마나 움직이나</small></h3><div class="mlb-two"><div><div class="mlb-lb">다음 경기 중요도 <i>결과에 따른 확률 변화 · %p</i></div><div id="' + id + '">' + imp + '</div></div><div>' + bd + '</div></div></div>';
    var lb = ''; try { lb = leaderboard(d); } catch (e) { lb = ''; }
    return '<div class="card mlb mlb-wrap"><h3>🏅 기여 승점 · 남은 일정 중요도<small>야구 기록처럼: 누가 승점을 만들었고, 어떤 경기가 시즌을 흔드나</small></h3><div class="mlb-two"><div><div class="mlb-lb">기여 승점 순위 <i>이번 시즌 · 우리 팀</i></div>' + lb + '</div>'
      + '<div><div class="mlb-lb">다음 경기 중요도 <i>결과에 따른 확률 변화 · %p</i></div><div id="' + id + '">' + imp + '</div>' + bd + '</div></div></div>';
  }

  Y.mods.mlb = { wp: wp, report: report, pct: pct, season: season, drama: drama, seasonExc: function (d) { return seasonExc(d); }, _t: { turns: turns, wpAt: wpAt, preRates: preRates, moments: moments, series: series, credit: credit } };
})();
