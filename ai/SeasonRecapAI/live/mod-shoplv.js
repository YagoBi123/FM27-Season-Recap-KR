/* Yagobi — 꾸미기 무게 · 스킨 레벨 (jacob 2026-12-04 "ㅇㅋ ㄱ", 시안 v6 1·2 + v7 A1 · A2 · B2)
   ⚡ 무게 표시   : 카드마다 ●/●●/●●● (계속 움직임 · 순간만 · 정지). 값은 감이 아니라 실제 꾸미기 CSS를 한 번 훑어서 정해요.
   📊 무게 막대   : 상점 위에 지금 입은 것 전체의 무게 한 줄 + "프레임 낮으면" 설정 (자동 가볍게 · 항상 원본 · 항상 가볍게).
   ⏱ 내 PC 실측  : 경기 화면 미리보기에서 입은 모습 / 벗은 모습을 2.5초씩 재서 "내 PC −1"로 남겨요.
   🪶 자동 가볍게 : 경기 중 야고비 화면이 10초 동안 45fps 아래면 계속 도는 꾸미기만 한 바퀴 돌고 멈춰요 (골 같은 순간 연출은 그대로).
   🎚 스킨 레벨   : 🖥️ 스코어보드 스타일. Lv1 지금 모습 → Lv2 기록 카운터 → Lv3 승리 피니셔 → Lv4 크로마. 경기 수 또는 미션 중 하나, 아니면 Y코인.
   Nothing draws per frame unless a heavy look is worn on the visible 경기 중 screen in 자동 mode (one rAF counter, stopped otherwise). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.shoplv) return;
  var X = Y.shop && Y.shop.__x; if (!X || X.ov) return;   // the FM overlay window draws no shop
  var esc = Y.esc || function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var M = Y.mods.shoplv = {};
  function toast(i, t, b) { try { Y.toast(i, t, b); } catch (e) { } }
  // 개발 규칙 2-6 (jacob 2026-12-04): 놀이터(상점) 소식은 토스트 없이 알림함으로만. Only the 자동 가볍게 notice (a performance change on the match screen) still pops.
  function quiet(i, t, b) { try { if (Y.qol && Y.qol.note) Y.qol.note(i, t, b, ''); } catch (e) { } }
  function S() { try { X.ensure(); } catch (e) { } var s = X.shop(); if (!s) return null; s.lvx = s.lvx || { pc: {}, sk: {} }; s.lvx.pc = s.lvx.pc || {}; s.lvx.sk = s.lvx.sk || {}; return s; }

  // ── ⚡ weight ─────────────────────────────────────────────
  // event looks: they move only on a goal / alert / entrance / 15-min box, or are held still by #ysk-calm until something happens
  var EVT = { goal: 1, alert: 1, entry: 1, bmi: 1, q15: 1, rt: 1, crown: 1, flow: 1, chat: 1, engr: 1 };
  var ZERO = { title: 1, emote: 1, gpack: 1, speech: 1, voice: 1, gear: 1, boost: 1, horn: 1, frame: 1, dth: 1, ltb: 1 };
  var WT = null, EQW = null;
  function scan() {
    WT = {};
    var once = /goal|final|ysk-goalnow|:hover|\.go\b|fcnew|sbx-g|\.ent|stg-/;
    var add = function (sel, inf) { sel.split(',').forEach(function (one) { var m = /body[^ ]*\.ysk-([a-z0-9]+)-([a-z0-9]+)/.exec(one); if (!m) return; var k = m[1] + '.' + m[2], o = WT[k] || (WT[k] = {}); o.a = 1; if (inf && !once.test(one)) o.i = 1; }); };
    var walk = function (rules) { for (var i = 0; i < rules.length; i++) { var r = rules[i]; if (!r) continue; if (r.cssRules && !r.selectorText) { walk(r.cssRules); continue; } var sel = r.selectorText; if (!sel || sel.indexOf('ysk-') < 0 || !r.style) continue; var an = r.style.animationName; if (!an || an === 'none' || an === 'initial') continue; add(sel, /infinite/.test(r.style.animationIterationCount || '')); } };
    for (var i = 0; i < document.styleSheets.length; i++) { try { walk(document.styleSheets[i].cssRules || []); } catch (e) { } }
  }
  function wt(c, id) {
    if (!id || id === 'base') return 0; if (ZERO[c]) return 1;
    if (!WT) scan(); var o = WT[c + '.' + id];
    if (!o) return 1; if (EVT[c]) return 2; return o.i ? 3 : 2;
  }
  var WNAME = ['', '가벼움', '순간만', '계속 움직임'], WTXT = ['', '평소엔 정지 · 프레임 영향 거의 없음', '골 · 알림 같은 순간에만 잠깐 움직여요', '경기 내내 움직여요 · 노트북이면 프레임이 떨어질 수 있어요'];
  function dots(n, cls) { return '<i class="yl-w w' + n + (cls ? ' ' + cls : '') + '" title="무게: ' + WNAME[n] + '"><u></u><u></u><u></u></i>'; }
  function worn() {   // [[cat, id, weight]] of what is worn now (not being tried on)
    var s = X.shop(), out = []; if (!s) return out;
    X.SHOP.forEach(function (g) { if (g.multi) return; var id = (s.eq || {})[g.cat]; if (!id || id === 'base') return; out.push([g.cat, id, wt(g.cat, id)]); });
    return out;
  }
  function eqw() { if (!EQW) { var w = worn(); EQW = { n3: w.filter(function (x) { return x[2] === 3; }).length, n2: w.filter(function (x) { return x[2] === 2; }).length, n1: w.filter(function (x) { return x[2] === 1; }).length, list: w }; } return EQW; }
  window.addEventListener('yagobi:skins', function () { EQW = null; lvcSync(); });

  // ── 🪶 frame watch + 가볍게 mode ──────────────────────────
  var LK = 'yagobi.shop.lite';
  function liteMode() { try { var v = localStorage.getItem(LK); return v === 'off' || v === 'on' ? v : 'auto'; } catch (e) { return 'auto'; } }
  var LT = { on: false, low: 0, raf: 0, fr: 0, warm: 0 };
  function liteCls() { var on = liteMode() === 'on' || (liteMode() === 'auto' && LT.on); document.documentElement.classList.toggle('yl-lite', on); return on; }
  function rafStop() { if (LT.raf) { cancelAnimationFrame(LT.raf); LT.raf = 0; } }
  function rafGo() { if (LT.raf) return; LT.fr = 0; LT.warm = 1; var f = function () { LT.fr++; LT.raf = requestAnimationFrame(f); }; LT.raf = requestAnimationFrame(f); }
  function liveEl() { var L = document.querySelectorAll('.mtc-live.full:not(.ysk-stg)'); for (var i = 0; i < L.length; i++) if (!L[i].closest('#ysk-stage')) return L[i]; return null; }
  function watch() {
    if (liteMode() !== 'auto') { rafStop(); LT.low = 0; liteCls(); return; }
    var live = liveEl();
    if (!live) { rafStop(); LT.low = 0; if (LT.on) { LT.on = false; liteCls(); } return; }   // the match is over: next match starts with the full look
    var seen = live.offsetParent && !live.closest('.view:not(.on)') && document.visibilityState === 'visible' && !document.getElementById('ysk-stage');
    if (!seen || LT.on || !eqw().n3) { rafStop(); LT.low = 0; return; }
    if (!LT.raf) { rafGo(); return; }
    var f = LT.fr; LT.fr = 0; if (LT.warm) { LT.warm = 0; return; }
    if (f >= 5 && f < 45) LT.low++; else LT.low = 0;   // under 5 = the window is throttled in the background, not slow
    if (LT.low >= 10) { LT.on = true; LT.low = 0; rafStop(); liteCls(); toast('🪶', '꾸미기를 잠깐 가볍게 했어요', '프레임이 10초 동안 낮아서, 계속 움직이는 꾸미기만 멈췄어요. 모양은 그대로고, 다음 경기엔 다시 움직여요.'); }
  }
  var lastPulse=0; M.pulse=function(){ if(Date.now()-lastPulse>=1000){lastPulse=Date.now();watch();} }; liteCls();

  // ── ⏱ 내 PC 실측 (in the 경기 화면 preview) ───────────────
  var MS = null, LASTK = '';
  function frames(ms, done) { var n = 0, t0 = 0, last = 0, worst = 0; var f = function (t) { if (!t0) { t0 = last = t; } else { worst = Math.max(worst, t - last); last = t; n++; } if (t - t0 < ms) requestAnimationFrame(f); else done({ fps: n / ((t - t0) / 1000), worst: worst }); }; requestAnimationFrame(f); }
  function measure(c, id) {
    if (MS || !c || !id || id === 'base') return; var s = S(); if (!s) return;
    var o = {}; o[c] = id; LASTK = c + '.' + id; MS = { k: LASTK, step: 1 }; X.pre(o); X.peek(true); bar();
    setTimeout(function () { frames(2500, function (A) {
      var b = {}; b[c] = 'base'; MS.step = 2; X.pre(b); bar();
      setTimeout(function () { frames(2500, function (B) {
        var r = { a: Math.round(A.fps), b: Math.round(B.fps), lo: Math.round(1000 / Math.max(1, A.worst)), at: Date.now() }; r.d = r.a - r.b;
        var s2 = S(); if (s2) s2.lvx.pc[c + '.' + id] = r; try { X.save(); } catch (e) { } MS = null; X.pre(o); bar();
        quiet('⏱', '내 PC에서 재 봤어요', (r.d >= -1 ? '거의 차이 없어요' : '프레임 ' + r.d) + ' · 입기 전 ' + r.b + ' → 입은 뒤 ' + r.a + ' fps');
      }); }, 500);
    }); }, 700);
  }
  function pcTxt(r) { if (!r) return ''; return '내 PC ' + (r.d >= -1 ? '±0' : r.d); }
  function bar() { var b = document.querySelector('#ysk-stage .yl-ms'); if (!b) return; var k = (MS && MS.k) || LASTK; b.outerHTML = stgBar(k.split('.')[0], k.split('.')[1]); }
  function stgBar(c, id) {
    if (MS) return'<span class="yl-ms busy">⏱ ' + (MS.step === 1 ? '입은 모습 재는 중…' : '벗은 모습 재는 중…') + '</span>';
    if (!c || !id || id === 'base') return '';
    var s = S(), r = s && s.lvx.pc[c + '.' + id];
    return '<button type="button" class="ghost yl-ms" data-c="' + esc(c) + '" data-id="' + esc(id) + '" data-ylms="' + esc(c + '.' + id) + '" title="입은 모습과 벗은 모습을 2.5초씩 재요">⏱ ' + (r ? pcTxt(r) + ' fps · 다시 재기' : '내 PC에서 5초 재기') + '</button>';
  }

  // ── 🎚 스킨 레벨 (스코어보드 스타일) ──────────────────────
  var LV = [null, { n: '지금 모습', d: '산 그대로의 모양 · 움직임 · 골 연출' },
    { n: '기록 카운터', d: '스코어보드 구석에 이 꾸미기로 본 골 · 승리 수 (끄고 켤 수 있어요)', o: [['m', 3, '경기'], ['w', 2, '승리'], ['g', 5, '골']], pc: 4 },
    { n: '갈래 + 승리 피니셔', d: '성격을 둘 중 하나 골라요 (모양 · 골 반응 · 종료 마무리가 달라져요)', o: [['m', 10, '경기'], ['cs', 3, '무실점'], ['aw', 3, '원정 승리'], ['late', 1, '90분 이후 결승골']], pc: 5 },
    { n: '크로마', d: '모양 · 효과는 그대로, 색만 3가지 (흑백 · 황금 · 한밤)', o: [['m', 25, '경기'], ['w', 12, '승리'], ['cb', 1, '역전승'], ['big', 3, '3골 이상 경기']], pc: 6 }];
  var CHR = [['', '기본'], ['gray', '흑백'], ['gold', '황금'], ['night', '한밤']];
  // 🌿 진화 갈래 (v7 B1): at Lv3 the skin picks one of two personalities; the other opens later for 25% of the skin's price.
  // Both are drawn on one empty span in the scoreboard (.ysk-br): still at rest, one pass on a goal, their own full-time finish.
  var BR = { a: { n: '전광판', d: '위쪽 빛 라인 · 골에 빛줄기 · 파란 라이트 마무리' }, b: { n: '빈티지 중계', d: '옛 TV 주사선 · 골에 되감기 · REC 정지 마무리' } };
  function brCost(c, id) { var it = X.item(c, id), per = X.CUR.per || 100; return Math.max(10 * per, Math.round(((it ? it[2] : 0) * 0.25) / (10 * per)) * 10 * per); }
  var LVC = { sbst: 1 };
  function rec(k) { var s = S(); if (!s) return null; return s.lvx.sk[k] || (s.lvx.sk[k] = { m: 0, w: 0, g: 0, cs: 0, aw: 0, late: 0, cb: 0, big: 0, buy: 1, ctr: 1, chr: '' }); }
  function lvOf(k) { var s = S(), r = s && s.lvx.sk[k]; if (!r) return 1; var L = 1; for (var i = 2; i <= 4; i++) { if ((r.buy || 1) >= i || LV[i].o.some(function (x) { return (r[x[0]] || 0) >= x[1]; })) L = i; else break; } return L; }
  function lvCost(c, id, L) { var it = X.item(c, id); var p = X.CUR.per || 100; return it ? Math.max(10 * p, Math.round(it[2] * LV[L].pc / 100 / (10 * p)) * 10 * p) : 0; }
  function lvcSync() {
    var s = X.shop(), id = s && s.eq && s.eq.sbst, k = 'sbst.' + id, r = s && s.lvx && s.lvx.sk[k], L = id && id !== 'base' ? lvOf(k) : 1, h = document.documentElement;
    var on = L >= 2 && r && r.ctr !== 0; h.classList.toggle('yl-lvc', !!on); if (on) h.style.setProperty('--yl-lvc', JSON.stringify('⚽ ' + (r.g || 0) + ' · ' + (r.w || 0) + '승'));
    CHR.forEach(function (x) { if (x[0]) h.classList.toggle('yl-chr-' + x[0], L >= 4 && !!r && r.chr === x[0]); });
    ['a', 'b'].forEach(function (b) { h.classList.toggle('yl-br-' + b, L >= 3 && !!r && r.br === b); });
  }
  function brOf() { var s = X.shop(), id = s && s.eq && s.eq.sbst, k = 'sbst.' + id, r = s && s.lvx && s.lvx.sk[k]; return id && id !== 'base' && r && lvOf(k) >= 3 ? r.br || '' : ''; }
  function settled(sc, info) {
    var s = S(); if (!s || !sc) return; var id = s.eq && s.eq.sbst; if (!id || id === 'base') return;
    var k = 'sbst.' + id, r = rec(k), L0 = lvOf(k), win = sc.us > sc.ts;
    r.m++; r.g += sc.us || 0; if (win) r.w++; if (!sc.ts) r.cs++; if (win && info && info.home === false) r.aw++; if (win && info && info.late) r.late++; if (win && info && info.low <= -1) r.cb++; if ((sc.us || 0) >= 3) r.big++;
    var L = lvOf(k); try { X.save(); } catch (e) { } lvcSync();
    var it = X.item('sbst', id), nm = it ? it[1] : '스코어보드';
    if (win && L >= 3) setTimeout(function () { finisher(sc); }, 400);
    if (L > L0) setTimeout(function () { quiet('🎚', nm + ' Lv' + L + '!', 'Lv' + L + ' ' + LV[L].n + ' · ' + LV[L].d); }, win && L >= 3 ? 3000 : 600);
  }
  function finisher(sc, at) {
    var live = at || liveEl(), sb = live && live.querySelector('.mtc-sb'); if (!sb || !sb.offsetParent || sb.closest('.view:not(.on)')) return;
    var b = sb.getBoundingClientRect(); if (b.width < 80) return;
    var f = document.createElement('div'); f.id = 'yl-fin'; f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'left:' + b.left + 'px;top:' + b.top + 'px;width:' + b.width + 'px;height:' + b.height + 'px';
    var br = brOf(), scs = (sc.us || 0) + '–' + (sc.ts || 0); if (br) f.className = 'br-' + br;
    f.innerHTML = br === 'b' ? '<em>● REC</em><b>FT ▮▮ ' + scs + '</b><span>승리</span>' : '<i></i><b>FULL TIME</b><span>승리 · ' + scs + '</span>';
    var o = document.getElementById('yl-fin'); if (o) o.remove(); document.body.appendChild(f); setTimeout(function () { f.remove(); }, 2300);
  }

  // ── shop pieces ───────────────────────────────────────────
  function badge(c, id) {
    var w = wt(c, id), own = X.own(c, id), L = LVC[c] && own && id !== 'base' ? lvOf(c + '.' + id) : 0;
    return (w ? dots(w) : '') + (L >= 2 ? '<i class="yl-lvb">Lv' + L + '</i>' : '');
  }
  function meter() {
    var E = eqw(), tot = E.n3 * 3 + E.n2 * 2 + E.n1, lvl = E.n3 >= 3 ? 3 : E.n3 ? 2 : 1, m = liteMode();
    var seg = E.list.slice().sort(function (a, b) { return b[2] - a[2]; }).map(function (x) { var it = X.item(x[0], x[1]); return '<b class="w' + x[2] + '" style="flex:' + x[2] + '" title="' + esc((it ? it[1] : x[1]) + ' · ' + WNAME[x[2]]) + '"></b>'; }).join('');
    var st = m === 'on' ? '항상 가볍게 켜짐' : LT.on && m === 'auto' ? '지금 가볍게 모드' : '';
    return '<div class="yl-meter"><span class="yl-ml">⚡ 무게</span><span class="yl-lv l' + lvl + '">' + ['', '가벼움', '보통', '무거움'][lvl] + '</span>'
      + '<span class="yl-bar">' + (seg || '<b class="w0" style="flex:1"></b>') + '</span>'
      + '<span class="yl-cnt"><em class="w3">' + E.n3 + '</em> 늘 움직임 · <em class="w2">' + E.n2 + '</em> 순간만 · <em class="w1">' + E.n1 + '</em> 멈춤</span>'
      + (st ? '<span class="yl-st">🪶 ' + st + '</span>' : '')
      + '<span class="yl-seg" title="경기 중 야고비 화면 프레임이 10초 동안 45 아래면">느려지면' + [['auto', '자동', '느려질 때만 움직임을 멈춰요 (모양은 그대로)'], ['off', '원본', '느려져도 그대로 움직여요'], ['on', '늘 가볍게', '처음부터 움직임 없이']].map(function (x) { return '<button type="button" data-yllite="' + x[0] + '" class="' + (m === x[0] ? 'on' : '') + '" title="' + x[2] + '">' + x[1] + '</button>'; }).join('') + '</span></div>';
  }
  function detail(c, id) {
    if (!id || id === 'base') return '';
    var s = S(), w = wt(c, id), r = s && s.lvx.pc[c + '.' + id], h = '';
    h += '<div class="yl-d"><div class="yl-dr">' + dots(w) + '<b>' + WNAME[w] + '</b><small>' + WTXT[w] + '</small></div>';
    if (!ZERO[c]) h += '<div class="yl-dr yl-pc">' + (r ? '<b class="' + (r.d >= -1 ? 'ok' : r.d >= -5 ? 'mid' : 'bad') + '">' + pcTxt(r) + ' fps</b><small>입기 전 ' + r.b + ' → 입은 뒤 ' + r.a + ' · 가장 느린 순간 ' + r.lo + '</small>' : '<small>내 PC에서는 얼마나 무거울까요?</small>') + '<button type="button" class="ghost" data-ylms="' + esc(c + '.' + id) + '">⏱ ' + (r ? '다시 재기' : '5초 재기') + '</button></div>';
    return h + '</div>';
  }
  function lvPanel(c, id) {
    var k = c + '.' + id, own = X.own(c, id), s = S(), r = (s && s.lvx.sk[k]) || {}, L = own ? lvOf(k) : 0;
    var steps = LV.slice(1).map(function (x, i) {
      var n = i + 1, done = own && L >= n, now = own && L + 1 === n, best = null;
      if (x.o) x.o.forEach(function (o) { var p = Math.min(1, (r[o[0]] || 0) / o[1]); if (!best || p > best[1]) best = [o, p]; });
      var cond = x.o ? x.o.map(function (o) { return o[2] + ' ' + o[1]; }).join(' · ') + ' 중 하나' : '처음부터';
      return '<div class="yl-st' + (done ? ' done' : now ? ' now' : '') + '"><i>Lv' + n + '</i><b>' + x.n + '</b><small>' + (done || !x.o ? x.d : cond) + '</small>'
        + (now && best ? '<span class="yl-pg"><u><i style="width:' + Math.round(best[1] * 100) + '%"></i></u><em>' + best[0][2] + ' ' + (r[best[0][0]] || 0) + '/' + best[0][1] + '</em><button type="button" class="ghost" data-yllv="' + esc(k) + '"' + (X.wallet() >= lvCost(c, id, n) ? '' : ' disabled') + '>바로 올리기 <i class="ycn"></i>' + X.wonN(lvCost(c, id, n)) + '</button></span><small class="yl-nd">' + x.d + '</small>' : '') + '</div>';
    }).join('');
    var brH = own && L >= 3 ? '<div class="yl-brs">' + (r.br ? '' : '<p class="yl-brq">🌿 Lv3 갈래를 하나 골라 주세요 · 첫 선택은 무료</p>') + ['a', 'b'].map(function (b) {
        var has = (r.brs || {})[b] || !r.br, on = r.br === b, cost = brCost(c, id);
        return '<button type="button" class="yl-br' + (on ? ' on' : '') + '" data-ylbr="' + esc(k) + '|' + b + '"' + (!has && X.wallet() < cost ? ' disabled' : '') + '><b>' + b.toUpperCase() + ' ' + BR[b].n + (on ? ' <small>입는 중</small>' : '') + '</b><small>' + BR[b].d + '</small>'
          + (on ? '' : '<em>' + (has ? (r.br ? '바꿔 입기' : '이걸로 고르기') : '열기 <i class="ycn"></i>' + X.wonN(cost)) + '</em>') + '</button>'; }).join('') + '</div>' : '';
    var opt = own && L >= 2 ? '<div class="yl-opt"><label><input type="checkbox" data-ylctr="' + esc(k) + '"' + (r.ctr !== 0 ? ' checked' : '') + '> 기록 카운터 보이기 <small>⚽ ' + (r.g || 0) + ' · ' + (r.w || 0) + '승</small></label>'
      + (L >= 4 ? '<span class="yl-chr">' + CHR.map(function (x) { return '<button type="button" data-ylchr="' + esc(k) + '|' + x[0] + '" class="c-' + (x[0] || 'base') + ((r.chr || '') === x[0] ? ' on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span>' : '') + '</div>' : '';
    return '<div class="yl-lvp"><h6>🎚 꾸미기 레벨' + (own ? ' <b>Lv' + L + '</b><small>이 꾸미기를 쓰고 뛴 경기로 올라가요 · 친선 제외</small>' : '<small>사면 Lv1부터 · 입고 뛴 경기와 미션으로 올라가요</small>') + '</h6><div class="yl-sts">' + steps + '</div>' + brH + opt + '</div>';
  }
  function brPick(v) {
    var z = v.split('|'), k = z[0], b = z[1], p = k.split('.'), s = S(); if (!s || !BR[b] || lvOf(k) < 3 || !X.own(p[0], p[1])) return;
    var r = rec(k); r.brs = r.brs || {};
    if (!r.br) r.brs[b] = 1;
    else if (!r.brs[b]) { var cost = brCost(p[0], p[1]); if (X.wallet() < cost) return; s.spent += cost; r.brs[b] = 1; quiet('🌿', BR[b].n + ' 갈래를 열었어요', '이제 경기마다 두 갈래를 바꿔 입을 수 있어요'); }
    r.br = b; try { X.save(); } catch (e) { } lvcSync(); X.draw();
  }
  function lvBuy(k) {
    var p = k.split('.'), s = S(), L = lvOf(k); if (!s || L >= 4 || !X.own(p[0], p[1])) return;
    var cost = lvCost(p[0], p[1], L + 1); if (X.wallet() < cost) return;
    s.spent += cost; rec(k).buy = L + 1; try { X.save(); } catch (e) { } lvcSync(); X.draw();
    var it = X.item(p[0], p[1]); quiet('🎚', (it ? it[1] : '꾸미기') + ' Lv' + (L + 1), LV[L + 1].n + ' · ' + LV[L + 1].d);
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-ylms],[data-yllite],[data-yllv],[data-ylchr],[data-ylbr]') : null; if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.hasAttribute('data-ylms')) { var q = t.getAttribute('data-ylms').split('.'); measure(q[0], q[1]); return; }
    if (t.hasAttribute('data-yllite')) { try { localStorage.setItem(LK, t.getAttribute('data-yllite')); } catch (er) { } LT.on = false; LT.low = 0; liteCls(); X.draw(); return; }
    if (t.hasAttribute('data-yllv')) { lvBuy(t.getAttribute('data-yllv')); return; }
    if (t.hasAttribute('data-ylbr')) { brPick(t.getAttribute('data-ylbr')); return; }
    if (t.hasAttribute('data-ylchr')) { var z = t.getAttribute('data-ylchr').split('|'), r = rec(z[0]); r.chr = z[1]; try { X.save(); } catch (er) { } lvcSync(); X.draw(); return; }
  }, true);
  document.addEventListener('change', function (e) { var t = e.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-ylctr')) return; var r = rec(t.getAttribute('data-ylctr')); r.ctr = t.checked ? 1 : 0; try { X.save(); } catch (er) { } lvcSync(); }, true);

  // ── styles (Opta-clean: one accent, hairlines, small type) ──
  (function () {
    if (document.getElementById('yl-css')) return; var st = document.createElement('style'); st.id = 'yl-css';
    st.textContent = ''
      + '.yl-w{display:inline-flex;gap:2px;vertical-align:middle;font-style:normal}.yl-w u{width:6px;height:6px;border-radius:2px;background:rgba(var(--uin28r, 148, 163, 184), .28)}'
      + '.yl-w.w1 u:nth-child(1),.yl-w.w2 u:nth-child(-n+2),.yl-w.w3 u{background:var(--uic5_14_2, #22c55e)}.yl-w.w2 u:nth-child(-n+2){background:var(--uic2_15_2, #f59e0b)}.yl-w.w3 u{background:var(--uic1_13_2, #ef4444)}'
      + '#ysk-shop .sh-it>.yl-w{position:absolute;right:7px;bottom:7px}#ysk-shop .sh-it>.yl-lvb{position:absolute;left:7px;bottom:6px;font:800 10px/1 ui-monospace,monospace;font-style:normal;color:var(--uic3_18_1, #fcd34d);border:1px solid rgba(var(--uic3_18_1r, 252, 211, 77), .45);border-radius:4px;padding:2px 4px}'
      + '.yl-meter{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:7px 12px;margin:0 0 8px;border:1px solid rgba(var(--uin28r, 148, 163, 184), .18);border-radius:10px;background:rgba(var(--uin8r, 15, 22, 38), .6);font-size:12px;color:var(--uin35, #cbd5e1)}'
      // meter-side-v1: the meter sits in the side panel's 👕 지금 입은 것 card (what you wear = how heavy it is), not as its own row over the shop
      + '.sd-eq .yl-meter{gap:6px 8px;padding:0 0 8px;margin:0 0 8px;border:0;border-bottom:1px solid rgba(var(--uin28r, 148, 163, 184), .14);border-radius:0;background:none}.sd-eq .yl-ml{font-size:12px;color:var(--uin35, #cbd5e1)}.sd-eq .yl-bar{flex:1 1 90px;max-width:none}.sd-eq .yl-seg{margin-left:0;width:100%}.sd-eq .yl-seg button{margin:0 4px 0 0}'
      + '.yl-ml{font-weight:800;color:var(--uin28, #94a3b8)}.yl-lv{font-weight:900;font-size:12px;padding:1px 8px;border-radius:99px}.yl-lv.l1{color:var(--uic5_17_1, #86efac);background:rgba(var(--uic5_14_2r, 34, 197, 94), .12)}.yl-lv.l2{color:var(--uic3_18_1, #fcd34d);background:rgba(var(--uic2_15_2r, 245, 158, 11), .12)}.yl-lv.l3{color:var(--uic1_16_1, #fca5a5);background:rgba(var(--uic1_13_2r, 239, 68, 68), .12)}'
      + '.yl-bar{display:flex;gap:2px;flex:1 1 140px;min-width:120px;max-width:260px;height:8px}.yl-bar b{border-radius:2px}.yl-bar .w1{background:var(--uic5_14_2, #22c55e)}.yl-bar .w2{background:var(--uic2_15_2, #f59e0b)}.yl-bar .w3{background:var(--uic1_13_2, #ef4444)}.yl-bar .w0{background:rgba(var(--uin28r, 148, 163, 184), .2)}'
      + '.yl-cnt em{font-style:normal;font-weight:900}.yl-cnt .w3{color:var(--uic1_16_1, #fca5a5)}.yl-cnt .w2{color:var(--uic3_18_1, #fcd34d)}.yl-cnt .w1{color:var(--uic5_17_1, #86efac)}.yl-st{color:var(--uic8_16_1, #93c5fd);font-weight:800}'
      + '.yl-seg{margin-left:auto;display:inline-flex;align-items:center;gap:2px;color:var(--uin28, #94a3b8);font-weight:700}.yl-seg button{margin-left:4px;font:inherit;font-weight:800;font-size:11.5px;padding:3px 8px;border-radius:6px;border:1px solid rgba(var(--uin28r, 148, 163, 184), .25);background:transparent;color:var(--uin35, #cbd5e1);cursor:pointer}.yl-seg button.on{background:var(--uin37, #e2e8f0);color:var(--uin8, #0f172a);border-color:var(--uin37, #e2e8f0)}'
      + '.yl-d{margin:8px 0 0;border-top:1px solid rgba(var(--uin28r, 148, 163, 184), .16)}.yl-dr{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid rgba(var(--uin28r, 148, 163, 184), .12);font-size:12px}.yl-dr>b{font-weight:900;white-space:nowrap}.yl-dr small{color:var(--uin28, #94a3b8);flex:1;line-height:1.35}'
      + '.yl-dr button{flex:none;font-size:11.5px!important;padding:4px 9px!important}.yl-pc b.ok{color:var(--uic5_17_1, #86efac)}.yl-pc b.mid{color:var(--uic3_18_1, #fcd34d)}.yl-pc b.bad{color:var(--uic1_16_1, #fca5a5)}'
      + '.yl-lvp{margin:10px 0 2px}.yl-lvp h6{display:flex;align-items:baseline;gap:6px;margin:0 0 6px;font-size:12.5px;font-weight:900}.yl-lvp h6 b{color:var(--uic3_18_1, #fcd34d)}.yl-lvp h6 small{font-weight:600;color:var(--uin28, #94a3b8);font-size:11px}'
      + '.yl-sts{display:flex;flex-direction:column;border-top:1px solid rgba(var(--uin28r, 148, 163, 184), .14)}.yl-st{display:grid;grid-template-columns:30px auto 1fr;column-gap:8px;align-items:baseline;padding:6px 0;border-bottom:1px solid rgba(var(--uin28r, 148, 163, 184), .12);font-size:12px;color:var(--uin22, #64748b)}'
      + '.yl-st>i{font:900 11px/1 ui-monospace,monospace;font-style:normal;color:var(--uin22, #64748b)}.yl-st>b{font-weight:800;white-space:nowrap;color:var(--uin28, #94a3b8)}.yl-st>small{font-size:11px;color:var(--uin22, #64748b);line-height:1.35;min-width:0}'
      + '.yl-st.done>i,.yl-st.done>b{color:var(--uic5_17_1, #86efac)}.yl-st.done>small{color:var(--uin28, #94a3b8)}.yl-st.now>i,.yl-st.now>b{color:var(--uic3_18_1, #fcd34d)}.yl-st.now>small{color:var(--uin35, #cbd5e1)}'
      + '.yl-pg{grid-column:2/4;display:flex;align-items:center;gap:8px;margin-top:5px}.yl-pg u{flex:1;height:4px;border-radius:9px;background:rgba(var(--uin28r, 148, 163, 184), .2);overflow:hidden}.yl-pg u i{display:block;height:100%;background:var(--uic3_18_1, #fcd34d)}.yl-pg em{font-style:normal;font-size:11px;font-weight:800;color:var(--uic3_18_1, #fcd34d);white-space:nowrap}'
      + '.yl-pg button{font-size:11px!important;padding:3px 8px!important;white-space:nowrap}.yl-pg .ycn{margin:0 2px 0 4px}.yl-nd{grid-column:2/4;margin-top:3px;font-size:11px;color:var(--uin28, #94a3b8)}'
      + '.yl-opt{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:7px;font-size:12px}.yl-opt small{color:var(--uin28, #94a3b8);margin-left:4px}.yl-chr{display:inline-flex;gap:4px}.yl-chr button{font:inherit;font-size:11px;font-weight:800;padding:3px 8px;border-radius:6px;border:1px solid rgba(var(--uin28r, 148, 163, 184), .3);background:transparent;color:var(--uin37, #e2e8f0);cursor:pointer}.yl-chr button.on{border-color:var(--uic3_18_1, #fcd34d);color:var(--uic3_18_1, #fcd34d)}'
      + '#ysk-stage .yl-ms.busy{display:inline-flex;align-items:center;padding:6px 10px;font-size:12px;font-weight:800;color:var(--uic3_18_1, #fcd34d)}'
      // 경기 중: 기록 카운터 · 크로마 · 피니셔 · 가볍게
      + '.mtc-sb .ysk-lvc{display:none}html.yl-lvc .mtc-live.full .mtc-sb .ysk-lvc{display:block;position:absolute;left:10px;bottom:6px;z-index:6;pointer-events:none;font:800 10.5px/1 ui-monospace,Menlo,monospace;color:#e2e8f0;background:rgba(2,6,14,.62);border:1px solid rgba(255,255,255,.14);padding:2px 6px 3px;border-radius:5px;letter-spacing:.02em}'
      + 'html.yl-lvc .mtc-live.full .mtc-sb .ysk-lvc::after{content:var(--yl-lvc)}'
      + 'html.yl-chr-gray .mtc-live.full .mtc-sb{filter:grayscale(1) contrast(1.08)}html.yl-chr-gold .mtc-live.full .mtc-sb{filter:sepia(.85) saturate(1.9) hue-rotate(-8deg) brightness(1.04)}html.yl-chr-night .mtc-live.full .mtc-sb{filter:hue-rotate(150deg) saturate(1.15)}'
      + '#yl-fin{position:fixed;z-index:99990;pointer-events:none;display:flex;align-items:center;justify-content:center;gap:14px;border-radius:10px;overflow:hidden;background:rgba(var(--uin5r, 2, 6, 14), .86);animation:ylFin 2.2s ease both}'
      + '#yl-fin b{font:900 26px/1 ui-monospace,Menlo,monospace;letter-spacing:.22em;color:#fff}#yl-fin span{font-weight:900;font-size:15px;color:var(--uin8, #0f172a);background:var(--uic3_18_1, #fcd34d);padding:4px 10px;border-radius:5px}'
      + '#yl-fin i{position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--uic3_18_1, #fcd34d);transform-origin:left;animation:ylFinL 1.4s ease-out both}'
      + '@keyframes ylFin{0%{opacity:0;transform:scaleY(.6)}12%{opacity:1;transform:none}82%{opacity:1}100%{opacity:0}}@keyframes ylFinL{from{transform:scaleX(0)}to{transform:scaleX(1)}}'
      + '.yl-brs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}.yl-brq{grid-column:1/3;margin:0;font-size:11.5px;font-weight:800;color:var(--uic3_18_1, #fcd34d)}'
      + '.yl-br{text-align:left;display:flex;flex-direction:column;gap:3px;padding:8px 9px;border-radius:9px;border:1px solid rgba(var(--uin28r, 148, 163, 184), .25);background:transparent;color:var(--uin37, #e2e8f0);cursor:pointer;font:inherit}.yl-br:disabled{opacity:.55;cursor:default}'
      + '.yl-br b{font-size:12px;font-weight:900}.yl-br b small{font-size:10.5px;color:var(--uic5_17_1, #86efac);margin-left:3px}.yl-br>small{font-size:11px;color:var(--uin28, #94a3b8);line-height:1.35}.yl-br em{font-style:normal;font-size:11px;font-weight:800;color:var(--uic3_18_1, #fcd34d);margin-top:2px}.yl-br.on{border-color:rgba(var(--uic3_18_1r, 252, 211, 77), .6);background:rgba(var(--uic3_18_1r, 252, 211, 77), .06)}'
      + '.mtc-sb .ysk-br{display:none}html.yl-br-a .mtc-live.full .mtc-sb .ysk-br,html.yl-br-b .mtc-live.full .mtc-sb .ysk-br{display:block;position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:8;overflow:hidden}'
      + 'html.yl-br-a .mtc-live.full .mtc-sb .ysk-br{box-shadow:inset 0 2px 0 rgba(125,211,252,.9),inset 0 12px 16px -12px rgba(56,189,248,.45)}'
      + 'html.yl-br-a .mtc-live.full .mtc-sb.sbx-goal .ysk-br{background:linear-gradient(100deg,transparent 40%,rgba(186,230,253,.35) 47%,rgba(255,255,255,.7) 50%,rgba(186,230,253,.35) 53%,transparent 60%) no-repeat;background-size:250% 100%;animation:ylSweep 1.1s ease-out 1 both}'
      + 'html.yl-br-b .mtc-live.full .mtc-sb .ysk-br{background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 3px),radial-gradient(120% 140% at 50% 50%,transparent 55%,rgba(20,12,4,.45))}'
      + 'html.yl-br-b .mtc-live.full .mtc-sb.sbx-goal .ysk-br{background:repeating-linear-gradient(0deg,rgba(255,255,255,.18) 0 2px,transparent 2px 11px),linear-gradient(90deg,rgba(239,68,68,.16),transparent 30% 70%,rgba(59,130,246,.16));animation:ylRew 1s steps(8) 1 both}'
      + '@keyframes ylSweep{from{background-position:120% 0}to{background-position:-20% 0}}'
      + '@keyframes ylRew{0%{background-position:0 0,0 0;opacity:1}85%{opacity:1}100%{background-position:0 88px,0 0;opacity:0}}'
      // lv-slim-v1 (야고비 6): the same Lv2 counter · Lv3 갈래 · Lv4 색 on the 6 slim bar (#sbSlim), which replaces the big board during our match.
      // No new DOM: the counter sits in .sbs-more's ::before, the 갈래 layer is the bar's free ::after, a goal is the bar's own g-h / g-a class.
      + 'html.yl-lvc #sbSlim .sbs-more::before{content:var(--yl-lvc);display:block;font:800 10.5px/1 ui-monospace,Menlo,monospace;color:var(--uin37, #e2e8f0);margin-bottom:3px;opacity:.9}'
      + 'html.yl-chr-gray #sbSlim .sbs-bar{filter:grayscale(1) contrast(1.08)}html.yl-chr-gold #sbSlim .sbs-bar{filter:sepia(.85) saturate(1.9) hue-rotate(-8deg) brightness(1.04)}html.yl-chr-night #sbSlim .sbs-bar{filter:hue-rotate(150deg) saturate(1.15)}'
      + 'html.yl-br-a #sbSlim .sbs-bar::after,html.yl-br-b #sbSlim .sbs-bar::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:3}'
      + 'html.yl-br-a #sbSlim .sbs-bar::after{box-shadow:inset 0 2px 0 rgba(var(--uic8_17_1r, 125, 211, 252), .9),inset 0 12px 16px -12px rgba(var(--uic8_15_1r, 56, 189, 248), .45)}'
      + 'html.yl-br-a #sbSlim .sbs-bar.g-h::after,html.yl-br-a #sbSlim .sbs-bar.g-a::after{background:linear-gradient(100deg,transparent 40%,rgba(var(--uin36r, 186, 230, 253), .35) 47%,rgba(255,255,255,.7) 50%,rgba(var(--uin36r, 186, 230, 253), .35) 53%,transparent 60%) no-repeat;background-size:250% 100%;animation:ylSweep 1.1s ease-out 1 both}'
      + 'html.yl-br-b #sbSlim .sbs-bar::after{background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 3px),radial-gradient(120% 140% at 50% 50%,transparent 55%,rgba(var(--uin6r, 20, 12, 4), .45))}'
      + 'html.yl-br-b #sbSlim .sbs-bar.g-h::after,html.yl-br-b #sbSlim .sbs-bar.g-a::after{background:repeating-linear-gradient(0deg,rgba(255,255,255,.18) 0 2px,transparent 2px 11px),linear-gradient(90deg,rgba(var(--uic1_13_2r, 239, 68, 68), .16),transparent 30% 70%,rgba(var(--uic9_12_2r, 59, 130, 246), .16));animation:ylRew 1s steps(8) 1 both}'
      + '@media (prefers-reduced-motion:reduce){html.yl-br-a #sbSlim .sbs-bar::after,html.yl-br-b #sbSlim .sbs-bar::after{animation:none!important}}'
      + '#yl-fin.br-a i{background:var(--uic8_15_1, #38bdf8)}#yl-fin.br-a span{background:var(--uic8_15_1, #38bdf8)}'
      + '#yl-fin.br-b{background:rgba(var(--uin5r, 10, 8, 6), .9);font-family:ui-monospace,Menlo,monospace}#yl-fin.br-b::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 3px)}'
      + '#yl-fin.br-b em{position:absolute;left:14px;top:10px;font:800 12px/1 ui-monospace,Menlo,monospace;color:var(--uic1_13_2, #ef4444);font-style:normal;letter-spacing:.08em}#yl-fin.br-b b{color:var(--uic3_18_1, #fde68a);letter-spacing:.12em}#yl-fin.br-b span{background:var(--uic3_18_1, #fde68a);color:var(--uin9, #1c1917)}'
      + 'html.yl-lite .mtc-live.full,html.yl-lite .mtc-live.full *,html.yl-lite .mtc-live.full *::before,html.yl-lite .mtc-live.full *::after{animation-iteration-count:1!important}';
    document.head.appendChild(st);
  })();

  Y.shop.__ext = Object.assign(Y.shop.__ext || {}, { lvp: function (c, id) { return LVC[c] && id && id !== 'base' ? lvPanel(c, id) : ''; }, badge: badge, meter: meter, detail: detail, settled: settled, stgbar: stgBar, wt: function (c, id) { return wt(c, id); } });
  M.wt = wt; M.lv = lvOf; M.br = brPick; M.measure = measure; M.scan = function () { WT = null; EQW = null; }; M.lite = function () { return { mode: liteMode(), on: LT.on, low: LT.low }; }; M.settled = settled; M.finisher = finisher;
  lvcSync(); try { if (X.isOpen()) X.draw(); } catch (e) { }
})();
