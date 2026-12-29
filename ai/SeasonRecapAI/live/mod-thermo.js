/* 야고비 6 · 홈 🌡️ 내 자리 온도계 (mod-thermo.js, thermo-v1; jacob 12-07 "우선 추천하는거넣자" = ideas-7 ①)
 * FM이 주는 이사회 · 서포터 평가(BoardConfidenceOverallString · SupporterConfidenceOverallString)를 주마다 기억해
 * (app.js thermoRec → careerKey 'thermo'), 홈 맨 위 카드 아래에 한 줄로: 지금 온도(뜨거울수록 경질 위험) · 최근 12주 선 · 이유 칩.
 * 안전할 때는 한 줄로 작게, 뜨거울 때만 크게. 숫자는 FM 말에서만 나온다(숨은 값 없음). 자세한 문장은 클럽하우스 › 팬 광장(분위기 카드).
 * 읽기만. 경기 중에는 그리지 않는다(app.js가 부르지 않음).
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.thermo) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cssOn = false;
  // FM's words → how safe the seat is (0 = 가장 위험, 100 = 가장 안전). Korean FM gives a word or a whole sentence; English too.
  function lvl(t) {
    t = String(t || ''); if (!t) return null;
    if (/매우\s*실망|크게\s*실망|매우\s*불만|극도|분노|격분|격노|최악|참담|인내심이\s*바닥|very\s*(unhappy|poor|disappointed)|furious|angry|abysmal|appalled|dismal/i.test(t)) return 10;
    if (/실망|불만|우려|걱정|불안|위태|기대\s*이하|못\s*미치|unhappy|disappoint|poor|concern|worr|below|uneasy/i.test(t)) return 30;
    if (/열광|황홀|매우\s*기뻐|크게\s*기뻐|매우\s*만족|아주\s*만족|delighted|ecstatic|very\s*pleased|superb|excellent|thrilled/i.test(t)) return 92;
    if (/기대\s*이상|exceed/i.test(t)) return 84;
    if (/기뻐|기쁘|만족|흡족|pleased|happy|good/i.test(t)) return 74;
    if (/보통|괜찮|무난|판단\s*보류|보류|시간을\s*주|관찰|지켜|기대\s*중|기대하|안달|satisf|\bok\b|average|neutral|accept|patient|expect/i.test(t)) return 55;
    return null;
  }
  function word(v) { return v == null ? '–' : v <= 15 ? '매우 불만' : v <= 35 ? '불만' : v <= 60 ? '보통' : v <= 80 ? '만족' : '매우 만족'; }
  function tone(v) { return v == null ? '' : v <= 35 ? 'dn' : v >= 70 ? 'up' : 'mid'; }
  function rows(d) { var L = null; try { L = Y.loadJson(Y.careerKey(d, 'thermo'), null); } catch (e) { L = null; } L = Array.isArray(L) ? L : []; var c = Y.cleanName ? Y.cleanName(d.club || '') : d.club; return L.filter(function (r) { return r && r.g && (!r.c || r.c === c); }); }
  function dn(s) { var t = Date.parse(String(s || '').slice(0, 10)); return isNaN(t) ? null : t / 864e5; }
  // one point per game week (the last word of that week), newest 12 weeks
  function weeks(L, g) {
    var end = dn(g); if (end == null) return [];
    var W = {}; L.forEach(function (r) { var x = dn(r.g); if (x == null || x > end) return; var w = Math.floor((end - x) / 7); if (w > 11) return; if (!W[w] || W[w].g < r.g) W[w] = r; });
    var out = []; for (var w = 11; w >= 0; w--) if (W[w]) out.push({ w: w, b: lvl(W[w].b), s: lvl(W[w].s), p: W[w].p, n: W[w].n });
    return out;
  }
  function score(b, s) { return b == null && s == null ? null : b == null ? s : s == null ? b : Math.round(b * 0.75 + s * 0.25); }   // the board decides the sack
  function weeksAt(W, k, v) { var n = 0; for (var i = W.length - 1; i >= 0; i--) { if (word(W[i][k]) === word(v)) n++; else break; } return n; }
  function spark(W) {
    if (W.length < 2) return '';
    var w = 200, h = 46, x = function (i) { return 4 + i * (w - 8) / 11; }, yv = function (v) { return 4 + (100 - v) * (h - 8) / 100; };
    var off = 12 - W.length, path = function (k) { var p = ''; W.forEach(function (r, i) { if (r[k] == null) return; p += (p ? 'L' : 'M') + x(i + off).toFixed(1) + ' ' + yv(r[k]).toFixed(1); }); return p; };
    var band = '<path d="M0 ' + yv(35).toFixed(1) + 'H' + w + '" class="th-hot"/>';   // under this line = 불만
    var lb = W[W.length - 1];
    return '<svg class="th-sp" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="최근 ' + W.length + '주 이사회 · 서포터 평가">' + band
      + '<path d="' + path('s') + '" class="th-ls"/><path d="' + path('b') + '" class="th-lb"/>' + (lb.b != null ? '<circle cx="' + x(11) + '" cy="' + yv(lb.b) + '" r="3" class="th-dot"/>' : '') + '</svg>';
  }
  function css() {
    if (cssOn || document.getElementById('thCss')) { cssOn = true; return; } cssOn = true;
    var c = document.createElement('style'); c.id = 'thCss';
    c.textContent = '.th-card{display:grid;grid-template-columns:auto minmax(150px,230px) auto minmax(0,1fr) auto;gap:6px 18px;align-items:center;padding:12px 16px}'
      + '.th-ttl{display:flex;flex-direction:column;gap:2px;min-width:0}.th-ttl span{font-size:12px;font-weight:800;color:var(--muted);white-space:nowrap}.th-ttl b{font-size:19px;font-weight:900;white-space:nowrap}.th-ttl b.dn{color:var(--bad,var(--uic1_13_2, #e5534b))}.th-ttl b.mid{color:var(--warn,var(--uic3_16_1, #f0b23c))}.th-ttl b.up{color:var(--good,var(--uic5_14_1, #3fb978))}.th-ttl small{font-size:12px;color:var(--faint);white-space:nowrap}'
      + '.th-g{position:relative;height:10px;border-radius:6px;background:linear-gradient(90deg,var(--uic5_14_1, #3fb978) 0%,var(--uic4_15_1, #8fc35a) 35%,var(--uic3_16_1, #f0b23c) 62%,var(--uic1_13_2, #e5534b) 100%);opacity:.9}.th-g i{position:absolute;top:-4px;width:6px;height:18px;margin-left:-3px;border-radius:3px;background:var(--ink,#fff);box-shadow:0 0 0 2px var(--card,var(--uin7, #111))}'
      + '.th-gl{display:flex;justify-content:space-between;font-size:11px;color:var(--faint);margin-top:5px}'
      + '.th-sp{display:block}.th-sp .th-hot{stroke:rgba(var(--uic1_13_2r, 229, 83, 75), .45);stroke-width:1;stroke-dasharray:2 3}.th-sp .th-lb{fill:none;stroke:var(--uic9_13_2, #4f8ff7);stroke-width:2.2;stroke-linejoin:round}.th-sp .th-ls{fill:none;stroke:var(--faint,var(--uin26, #8a93a6));stroke-width:1.6;stroke-dasharray:4 3}.th-sp .th-dot{fill:var(--uic9_13_2, #4f8ff7)}'
      + '.th-leg{display:flex;gap:10px;font-size:11px;color:var(--faint);margin-top:2px}.th-leg i{display:inline-block;width:12px;height:0;border-top:2px solid var(--uic9_13_2, #4f8ff7);vertical-align:middle;margin-right:4px}.th-leg i.s{border-top:2px dashed var(--faint,var(--uin26, #8a93a6))}'
      + '.th-why{display:flex;flex-wrap:wrap;gap:5px;min-width:0}.th-why b{font-size:12px;font-weight:700;background:var(--soft,rgba(255,255,255,.05));border-radius:7px;padding:3px 8px;white-space:nowrap}.th-why b.dn{box-shadow:inset 3px 0 0 var(--bad,var(--uic1_13_2, #e5534b))}.th-why b.up{box-shadow:inset 3px 0 0 var(--good,var(--uic5_14_1, #3fb978))}.th-why b.mid{box-shadow:inset 3px 0 0 var(--warn,var(--uic3_16_1, #f0b23c))}'
      + '.th-go{font-size:12px;font-weight:700;border-radius:7px;padding:3px 10px;border:1px solid var(--hair,rgba(255,255,255,.12));background:transparent;color:var(--ink);cursor:pointer;white-space:nowrap}.th-go:hover{background:var(--soft,rgba(255,255,255,.06))}'
      + '.th-card.hot{box-shadow:inset 4px 0 0 var(--bad,var(--uic1_13_2, #e5534b))}.th-card.calm{padding:8px 16px}.th-card.calm .th-ttl b{font-size:15px}'
      + '.th-new{font-size:12px;color:var(--faint)}'
      + '@media (max-width:1280px){.th-card{grid-template-columns:auto minmax(140px,340px) minmax(0,1fr) auto;}.th-card .th-go{grid-column:4}.th-card .th-why{grid-column:1/-1}.th-card .th-spw{display:none}}'
      + '@media (max-width:760px){.th-card{grid-template-columns:1fr auto}.th-card .th-gw{grid-column:1/-1}}';
    document.head.appendChild(c);
  }
  // th-side-v1 (jacob 12-08 card '이대로 만들기'): the same reading as a small card under the 6 menu (every room); the 홈 strip goes away
  function calc(d) {
      if (!d || !d.club) return null;
      var B = d.board || {}, Su = d.supporters || {}; if (!B.overall && !Su.overall) return null;
      var b = lvl(B.overall), s = lvl(Su.overall), sc = score(b, s); if (sc == null) return null;
      var L = rows(d), W = weeks(L, d.gameDate), why = [], adj = 0;
      // The first marked relegation place and the three places immediately above it.
      var me = ((d.table || []).filter(function (r) { return r && r.mine; })[0]), n = (d.table || []).length, safe = Y.objTarget('강등', n, d.table);
      if (me && me.played >= 6 && n >= 10 && me.pos > safe) { adj -= 8; why.push(['dn', '📉 ' + me.pos + '위 · 강등권']); }
      else if (me && me.played >= 6 && n >= 10 && me.pos > safe - 3) { adj -= 3; why.push(['mid', '📉 ' + me.pos + '위 · 강등권 가까이']); }
      // falling: the board 3+ weeks ago was clearly happier
      var old = W.length >= 4 ? W[W.length - 4].b : null, fall = old != null && b != null && old - b >= 20;
      var bw = b != null ? weeksAt(W, 'b', b) : 0;
      if (fall) { adj -= 6; if (bw < 2) why.push(['dn', '↘ 3주 전 \'' + word(old) + '\'에서 내려왔어요']); }
      else if (old != null && b != null && b - old >= 20) why.push(['up', '↗ 3주 전보다 좋아졌어요']);
      var v = Math.max(0, Math.min(100, sc + adj)), temp = 100 - v;   // hot = the seat is in danger
      if (B.overall) why.unshift([tone(b), '🏛 이사회 \'' + esc(word(b)) + '\'' + (bw >= 2 ? ' ' + bw + '주째' : '')]);
      if (Su.overall) why.splice(1, 0, [tone(s), '📣 서포터 \'' + esc(word(s)) + '\'']);
      if (B.matches) { var bm = lvl(B.matches); if (bm != null && bm <= 35) why.push(['dn', '⚽ 경기 결과에 \'' + word(bm) + '\'']); }
      var st = temp >= 75 ? ['dn', '🔥 뜨거워요', '경질 위험 높음'] : temp >= 55 ? ['dn', '♨️ 따끈해요', '조심할 때'] : temp >= 35 ? ['mid', '🌤 미지근해요', '괜찮지만 지켜봐요'] : ['up', '❄️ 시원해요', '자리 안전'];
      var calm = temp < 35 && !fall, hot = temp >= 55;
      return { B: B, Su: Su, b: b, s: s, W: W, L: L, why: why, fall: fall, bw: bw, temp: temp, st: st, calm: calm, hot: hot };
  }
  function side(d) {
    try {
      var C = calc(d); if (!C) return '';
      var sp = C.W.length >= 2 ? spark(C.W).replace('class="th-sp"', 'class="th-sp" preserveAspectRatio="none"').replace(/ width="\d+" height="\d+"/, '') : '';
      var ln = function (k, v, n) { return v == null ? '' : '<div class="ths-l"><span>' + k + '</span><b class="' + tone(v) + '">' + esc(word(v)) + (n >= 2 ? ' ' + n + '주' : '') + '</b></div>'; };
      return '<div class="ths' + (C.hot ? ' hot' : '') + '" data-thgo="1" title="' + esc('이사회: ' + (C.B.overall || '–') + ' · 서포터: ' + (C.Su.overall || '–') + ' · 누르면 평가 전체') + '">'
        + '<div class="ths-h"><span>🌡️ 내 자리 온도</span><u>평가 ›</u></div><div class="ths-s ' + C.st[0] + '">' + C.st[1] + ' <small>' + C.temp + '°</small></div>'
        + '<div class="th-g"><i style="left:' + C.temp + '%"></i></div>' + ln('이사회', C.b, C.bw) + ln('서포터', C.s, 0)
        + (sp ? '<div class="ths-sp">' + sp + '<small>최근 ' + C.W.length + '주</small></div>' : '') + '</div>';
    } catch (e) { try { Y.diag && Y.diag('thermo', e); } catch (er) { } return ''; }
  }
  function mini(d) { try { var C = calc(d); return C ? { icon: C.st[1].split(' ')[0], temp: C.temp, tone: C.st[0], word: C.st[1] } : null; } catch (e) { return null; } }
  function card(d) {
    try {
      var C = calc(d); if (!C) return '';
      css();
      var B = C.B, Su = C.Su, b = C.b, s = C.s, W = C.W, L = C.L, why = C.why, fall = C.fall, bw = C.bw, temp = C.temp, st = C.st, calm = C.calm, hot = C.hot;
      var tip = '이사회: ' + (B.overall || '–') + (B.matches ? ' / 경기: ' + B.matches : '') + (B.squad ? ' / 선수단: ' + B.squad : '') + (B.transfers ? ' / 이적: ' + B.transfers : '') + ' · 서포터: ' + (Su.overall || '–');
      var gauge = '<div class="th-gw" title="' + esc(tip) + '"><div class="th-g"><i style="left:' + temp + '%"></i></div><div class="th-gl"><span>시원 · 안전</span><span>자리 온도 ' + temp + '°</span><span>뜨거움 · 경질 위험</span></div></div>';
      var sp = W.length >= 2 ? '<div class="th-spw">' + spark(W) + '<div class="th-leg"><span><i></i>이사회</span><span><i class="s"></i>서포터</span><span>최근 ' + W.length + '주 · 빨간 점선 아래 = 불만</span></div></div>' : '<div class="th-spw th-new">주마다 선이 생겨요<br>' + (L.length ? L.length + '일째 기록 중' : '오늘부터 기록해요') + '</div>';
      var whyH = '<div class="th-why">' + why.slice(0, calm ? 2 : 5).map(function (x) { return '<b class="' + x[0] + '">' + x[1] + '</b>'; }).join('') + '</div>';
      return '<div class="card th-card' + (hot ? ' hot' : '') + (calm ? ' calm' : '') + '" title="FM 이사회 · 서포터 평가로 재요 · 뜨거울수록 경질 위험"><div class="th-ttl"><span>🌡️ 내 자리 온도계</span><b class="' + st[0] + '">' + st[1] + '</b><small>' + st[2] + '</small></div>'
        + gauge + sp + whyH + '<button type="button" class="th-go" data-thgo="1" title="이사회 · 서포터 평가 문장 전체 (클럽하우스 › 팬 광장)">평가 전체 ›</button></div>';
    } catch (e) { try { Y.diag && Y.diag('thermo', e); } catch (er) { } return ''; }
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-thgo]'); if (!b) return; try { Y.navGo('fans'); } catch (er) { } });
  Y.mods.thermo = { card: card, lvl: lvl, side: side, mini: mini };
})();
