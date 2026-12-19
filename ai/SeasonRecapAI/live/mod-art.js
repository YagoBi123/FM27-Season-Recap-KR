/* 🖼️ 배경 그림 (mg-art-v1, jacob 12-11)
 * Magnific Plus 그림은 보조 배경으로만 써요. 처음 보일 때 그림별 CSS를 읽고 스킨색으로 대비를 맞춰요.
 * 유니폼·머플러·카드 등은 마스크를 써서 구단색을 입혀요. 흰색·검정·회색은 그대로예요.
 * 설정 › 기본 › 배경 그림 (yagobi.art = 'off')이 꺼져 있으면 불러오지 않아요.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.art) return;
  var root = document.documentElement, BT = encodeURIComponent(window.BUILD_TAG || '');
  var LOAD = {}, TINT = { dress: { k: 1.1 }, lounge: { hi: 1 }, terr: { hi: 1 }, pack: { k: 0.72 }, cup: { hi: 1 }, conf: { conf: 1 } };
  var A = { on: null, look: '', col: '', room: '', kind: '', obs: null, tobs: null, done: {} };
  // 칠하기 · 그림 풀기는 급하지 않아서 켠 직후 몇 초는 미루고, 그 뒤에도 한가할 때만 해요 (시작이 무거워지지 않게)
  var idle = function (f) { var w = Math.max(0, 4000 - (window.performance ? performance.now() : 4000)); setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 1500 }); else f(); }, w); };
  function on() { try { return localStorage.getItem('yagobi.art') !== 'off'; } catch (e) { return true; } }
  function v(n) { return TINT[n] ? 'var(--mgt-' + n + ',var(--mga-' + n + '))' : 'var(--mga-' + n + ')'; }
  function link(id, href, cb) {
    var l = document.getElementById(id); if (l) { if (cb) { if (l._ok) cb(); else (l._cb = l._cb || []).push(cb); } return; }
    l = document.createElement('link'); l.rel = 'stylesheet'; l.id = id; l.href = href; l._cb = cb ? [cb] : [];
    l.onload = function () { l._ok = 1; var c = l._cb; l._cb = []; c.forEach(function (f) { try { f(); } catch (e) { } }); };
    l.onerror = function () { l.remove(); if (id === 'mgArtCss') A.on = null; var n = /^mga-(.+?)(-m)?$/.exec(id); if (n) { delete LOAD[n[1]]; delete A.done[n[1]]; } };
    document.head.appendChild(l);
  }
  function need(n) {
    if (!n || LOAD[n]) return; LOAD[n] = 1;
    link('mga-' + n, '/v6-art-' + n + '.css?b=' + BT, TINT[n] ? function () { retint(n); } : null);
  }
  // 칠하기는 늘 '그림 → 마스크 → 칠' 순서 (마스크가 먼저 오면 그림이 아직 없어서 실패하던 것)
  function retint(n) { link('mga-' + n, '/v6-art-' + n + '.css?b=' + BT, function () { link('mga-' + n + '-m', '/v6-art-' + n + '-m.css?b=' + BT, function () { idle(function () { tint(n); }); }); }); }
  // Composite translucent UI colours over their parent.
  function rgba(s) {
    s = String(s || ''); var m = s.match(/[\d.]+/g); if (!m || m.length < 3) return null;
    if (/^(lab|lch|oklab|oklch|color\((?!srgb ))/.test(s)) return null;
    if (/^color\(srgb/.test(s)) return [m[0] * 255, m[1] * 255, m[2] * 255, m.length > 3 ? +m[3] : 1].map(function (x, i) { return i < 3 ? Math.round(x) : x; });   // color(srgb 0.1 0.2 0.3 / .5)
    return [+m[0], +m[1], +m[2], m.length > 3 ? +m[3] : 1];
  }
  function mix(c, b) { if (!c) return b; if (c[3] >= 0.98 || !b) return c; return [0, 1, 2].map(function (i) { return Math.round(c[i] * c[3] + b[i] * (1 - c[3])); }).concat(1); }
  function probe(cls, parent) { var d = document.createElement('div'); d.className = cls; d.style.cssText = 'position:absolute;left:-9999px;top:0;width:10px;height:10px;visibility:hidden'; (parent || document.body).appendChild(d); var c = rgba(getComputedStyle(d).backgroundColor); d.remove(); return c; }
  function look() {
    var b = document.body, had = b.classList.contains('mgart'); if (had) b.classList.remove('mgart');   // 우리 막 색이 아니라 스킨 원래 색을 읽어야 해서 잠깐 빼고 읽어요 (같은 틱이라 화면엔 안 보여요)
    try { look0(); } finally { if (had) b.classList.add('mgart'); }
  }
  function look0() {
    var bs = getComputedStyle(document.body), bg = rgba(bs.backgroundColor); if (!bg || bg[3] < 0.5) bg = mix(bg, rgba(getComputedStyle(root).backgroundColor) || [16, 16, 16, 1]);
    var vw = document.querySelector('.view.on') || document.querySelector('.content') || document.body;
    var card = document.querySelector('.view.on .card'), cc = card ? rgba(getComputedStyle(card).backgroundColor) : probe('card', vw);
    var hd = document.querySelector('header.top'), hc = hd ? rgba(getComputedStyle(hd).backgroundColor) : null;
    var pc = probe('tw-box');
    var f = function (c) { c = mix(c && c[3] > 0.05 ? c : null, bg) || bg; return c.slice(0, 3).join(','); };
    var B = f(bg), C = f(cc), P = f(pc), H = f(hc), st = document.body.style;
    st.setProperty('--mgb', B); st.setProperty('--mgc', C); st.setProperty('--mgp', P); st.setProperty('--mgh', H);
    var L = (0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]) / 255; document.body.classList.toggle('mgl', L > 0.5);
    if (L <= 0.5 && A.on === true && !A.kind) idle(headerArt);   // 머리 띠 그림 = 어두운 화면만
  }
  // PT7 hides the header and collapsed toasts. Load their pictures on first use.
  function headerArt() {
    var b = document.body;
    if (b.matches('.pt7.y5-town')) {
      if (A.on && !A.hobs) {
        A.hobs = new MutationObserver(headerArt);
        A.hobs.observe(b, { attributes:true, attributeFilter:['class'] });
      }
      return;
    }
    if (A.hobs) { A.hobs.disconnect(); A.hobs = null; }
    if (A.on && !b.classList.contains('mgl')) need('home1');
  }
  function cols() {
    var c = String((Y.state && Y.state.data && Y.state.data.color) || ''), q = /^#?([0-9a-f]{6})$/i.exec(c); if (!q) return null;
    var n = parseInt(q[1], 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn < 40 || mx < 40) return null;
    return { c1: [r / 255, g / 255, b / 255], c2: r > 180 && g > 140 && b < 120 ? [0.12, 0.12, 0.14] : [0.95, 0.93, 0.89], k: q[1] };
  }
  function img(n) {
    return new Promise(function (ok, no) {
      var s = getComputedStyle(root).getPropertyValue('--mga-' + n), m = /url\(["']?(data:[^"')]+)/.exec(s); if (!m) { no(); return; }
      var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = m[1];
    });
  }
  function fail(n, key) { if (A.done[n] === key) { delete A.done[n]; root.style.removeProperty('--mgt-' + n); } }   // 칠 실패 = 예전 구단 색 그림도 빼고 원래 그림으로
  function tint(n) {
    var c = cols(), key = c ? c.k : ''; if (A.done[n] === key) return; A.done[n] = key;
    if (!c) { root.style.removeProperty('--mgt-' + n); return; }
    Promise.all([img(n), img(n + '-m')]).then(function (p) {
      if (A.done[n] !== key) return;
      var a = p[0], w = a.naturalWidth, h = a.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var x = cv.getContext('2d'); x.drawImage(a, 0, 0); var px = x.getImageData(0, 0, w, h), d = px.data;
      x.clearRect(0, 0, w, h); x.drawImage(p[1], 0, 0, w, h); var md = x.getImageData(0, 0, w, h).data;
      var P = TINT[n], K = P.k || 1, S = 0.9, c1 = c.c1, c2 = c.c2;
      for (var i = 0, j = 0; i < d.length; i += 4, j++) {
        var mw = md[i] / 255; if (mw < 0.01) continue;
        var r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, lum = 0.299 * r + 0.587 * g + 0.114 * b, o0, o1, o2;
        if (P.conf) {
          var yy = (j / w) | 0, xx = j - yy * w, alt = ((((xx / 9) | 0) * 7 + ((yy / 9) | 0) * 13) % 3) === 0, cc = alt ? c2 : c1, ll = Math.min(1.2, lum * 1.5);
          o0 = cc[0] * ll; o1 = cc[1] * ll; o2 = cc[2] * ll; S = 1;
        } else {
          var L = Math.min(1, lum * K), hi = P.hi ? Math.max(0, Math.min(1, (lum - 0.5) / 0.15)) : 0;
          var k0 = c1[0] * (1 - hi) + c2[0] * hi, k1 = c1[1] * (1 - hi) + c2[1] * hi, k2 = c1[2] * (1 - hi) + c2[2] * hi;
          o0 = L < 0.5 ? 2 * L * k0 : 1 - 2 * (1 - L) * (1 - k0); o1 = L < 0.5 ? 2 * L * k1 : 1 - 2 * (1 - L) * (1 - k1); o2 = L < 0.5 ? 2 * L * k2 : 1 - 2 * (1 - L) * (1 - k2);
        }
        var t = mw * S;
        d[i] = 255 * Math.min(1, r * (1 - t) + o0 * t); d[i + 1] = 255 * Math.min(1, g * (1 - t) + o1 * t); d[i + 2] = 255 * Math.min(1, b * (1 - t) + o2 * t);
      }
      x.putImageData(px, 0, 0);
      cv.toBlob(function (bl) {
        if (A.done[n] !== key) return; if (!bl) { fail(n, key); return; } var u = URL.createObjectURL(bl), old = A['u' + n]; A['u' + n] = u;
        root.style.setProperty('--mgt-' + n, 'url("' + u + '")'); if (old) setTimeout(function () { URL.revokeObjectURL(old); }, 4000);
      }, 'image/webp', 0.84);
    }).catch(function () { fail(n, key); });
  }
  // ── 어느 화면에 어떤 그림 (방 띠: 탭 > 방, y = 그림에서 보일 높이)
  var ROOM = { match: ['pitch2', '50%'], squad: ['dress', '42%'], buy: ['scout2', '30%'], rec: ['arch2', '40%'], play: ['lounge', '30%'] };
  var TAB = { tactic: ['tactic', '50%'], training: ['train', '75%'], youth: ['youth', '60%'], desk: ['board', '45%'], market: ['deadline', '45%'], 'desk@ledger': ['deadline', '45%'], xfer: ['deadline', '45%'],
    lab: ['data', '40%'], rival: ['cup', '45%'], trophy: ['arch1', '35%'], recap: ['conf', '40%'], story: ['press', '45%'], stand: ['press', '45%'], club: ['media', '55%'],
    cards: ['shop2', '40%'], ach: ['arch1', '35%'], comps: ['cup', '45%'], matches: ['day', '62%'] };
  // 그림 쓰는 자리가 화면에 실제로 있을 때만 불러와요 (방마다 미리 다 부르지 않음)
  var SEL = [['home1', '.card.bmcard'], ['pitch2', '.lg-head.lg-ban'], ['empty2', '.card.sc-empty'], ['arch2', '.card.tr-hero'], ['arch1', '#view-trophy .cabinet'],
    ['conf', '.rc-page.land'], ['paper1', '.card.paper .book,.ol-sheet'], ['tiers', '.badge.bronze,.badge.silver,.badge.gold'], ['trophy2', '.card.lvcard'],
    ['terr', '.ch6-fan .card.v6-lead'], ['media', '.ch6-press'], ['ht2', '.hts2'], ['tunnel', '#overlay:not([hidden]) .overlay-card'], ['shop2', '#ysk-shop'], ['shop1', '#ysk-shop']];
  function scan() { if (A.on !== true) return; if (!LOAD.cup && document.body.style.getPropertyValue('--mgbm') && document.querySelector('.card.bmcard')) need('cup'); for (var i = 0; i < SEL.length; i++) if (!LOAD[SEL[i][0]] && document.querySelector(SEL[i][1])) need(SEL[i][0]); }
  function today() { try { var d = Y.state.data, r = d && d.recent && d.recent[0]; return r && r.date && r.date === d.gameDate ? r.res : ''; } catch (e) { return ''; } }
  function live() { try { var m = Y.state.data.liveMatch.match; return !!(m && m.live && !m.done); } catch (e) { return false; } }
  function matchDay() { try { var d = Y.state.data, n = d.next && d.next[0]; return !!(n && n.date && n.date === d.gameDate); } catch (e) { return false; } }
  function cupNext() { try { var n = Y.state.data.next[0]; return !!(n && n.league === false); } catch (e) { return false; } }
  function band(key, rk) {
    var t = TAB[key] || TAB[String(key).split('@')[0]] || ROOM[rk] || null;
    if (rk === 'match' && (!TAB[key] || key === 'game')) { var r = today(); t = live() ? null : matchDay() && !r ? ['tunnel', '45%'] : r === 'W' ? ['cup', '45%'] : r === 'L' ? ['rain', '55%'] : r === 'D' ? ['gloom', '55%'] : cupNext() ? ['cup', '45%'] : ['pitch2', '50%']; }
    return t;
  }
  // ── 팝업 위쪽 띠: 상자 종류 → 그림
  // 빅매치 · 레벨 · 데이터 카드 창은 이미 자기 색 머리(금색 · 트로피 · 보라)가 있어서 그대로 둬요
  var POP = { 'cs-box': 'dugout', 'scb-box': 'tunnel', 'cond-box': 'physio', 'bfp-box': 'home1', 'in-c': 'data',
    'np-box': 'press', 'pp-box-ov': 'press', 'pp-wait-b': 'press', 'sc-box': 'scout2', 'pvx-box': 'dress', 'mon-box': 'pitch2', 'lgp-box': 'pitch2', 'fmo-box': 'gloom', 'cc-box': 'lounge',
    'ct-box': 'board', 'sr-box': 'conf', 'yc-box': 'pack', 'who-box': 'home2' };
  // 그림에서 위 띠에 보일 높이 (그림 높이 대비 · 음수 px 로 바꿔 씀: 상자 키가 제각각이라 % 는 못 써요)
  var POPY = { dugout: .32, tunnel: .3, physio: .28, home1: .5, data: .18, press: .2, scout2: .3, dress: .22, pitch2: .42, gloom: .35, lounge: .12, board: .2, conf: .35, pack: .3, home2: .5 };
  function pop(box) {
    if (!box || box.classList.contains('mgpop') || !document.body.classList.contains('mgart')) return;
    var n = null; for (var k in POP) if (box.classList.contains(k)) { n = POP[k]; break; } if (!n) return;
    var w = Math.max(600, box.clientWidth || 600), ih = w / 2;   // 그림은 2:1 (폭 600px 아래 상자는 600px 로 그려서 가운데만)
    need(n); box.style.setProperty('--mgpop', v(n)); box.style.setProperty('--mgpy', Math.round(-(POPY[n] || 0.3) * ih) + 'px'); box.classList.add('mgpop');
  }
  function watch() {
    if (A.obs) return;
    A.obs = new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
        var nd = ms[i].addedNodes[j]; if (nd.nodeType !== 1) continue;
        var ovn = nd.classList.contains('tw-ov') ? nd : nd.firstElementChild && nd.firstElementChild.classList.contains('tw-ov') ? nd.firstElementChild : null;   // some windows are added inside el()'s wrapper div
        if (ovn) pop(ovn.querySelector('.tw-box'));
        else if (nd.id === 'ysk-shop' || (nd.querySelector && nd.querySelector('#ysk-shop'))) { need('shop1'); need('shop2'); }
        else if (nd.id === 'toasts') toasts(nd);
      }
    });
    A.obs.observe(document.body, { childList: true });
    setTimeout(function () { if (A.on === true) toasts(document.getElementById('toasts')); }, 200);   // 밝은 화면인지(look) 안 다음에
  }
  // 알림 카드 그림(라운지)은 첫 알림이 뜰 때 불러요 · 밝은 화면은 알림 그림 없음
  function toasts(box) {
    if (!box || A.tobs || LOAD.lounge) return;
    var parked = false;
    var go = function () {
      if (document.body.matches('.pt7.yg5') && !box.classList.contains('tf-open')) {
        if (parked) return;
        parked = true;
        var opt = { attributes:true, attributeFilter:['class'] };
        A.tobs.observe(box, { ...opt, childList:true });
        A.tobs.observe(document.body, opt);
        return;
      }
      if (parked) {
        A.tobs.disconnect();
        A.tobs.observe(box, {childList:true});
        parked = false;
      }
      if (box.children.length && !document.body.classList.contains('mgl')) { need('lounge'); if (A.tobs) { A.tobs.disconnect(); A.tobs = null; } } };
    A.tobs = new MutationObserver(go); A.tobs.observe(box, { childList: true }); go();
  }
  function off() {
    if (A.hobs) { A.hobs.disconnect(); A.hobs = null; }
    A.sig = ''; var b = document.body; b.classList.remove('mgart', 'mgl', 'mgnoband', 'mgband'); ['--mgroom', '--mgy', '--mgbm'].forEach(function (p) { b.style.removeProperty(p); }); try { var vb0 = document.getElementById('v6bar'); if (vb0) { vb0.style.removeProperty('--mgroom'); vb0.style.removeProperty('--mgy'); } } catch (e) { }   // art-var-v1
    if (A.obs) { A.obs.disconnect(); A.obs = null; } if (A.tobs) { A.tobs.disconnect(); A.tobs = null; }   // v6-art.css 링크는 그대로 둬요 (빼면 다시 켤 때 기본값 none 이 이겨요)
    [].forEach.call(document.querySelectorAll('.tw-box.mgpop'), function (x) { x.classList.remove('mgpop'); });
  }
  // 방 · 탭이 바뀔 때 (mod-rooms draw), 색 · 스킨 · 설정이 바뀔 때
  function room(key, rk) {
    var want = on(); if (!want) { if (A.on !== false) off(); A.on = false; return; }
    var b = document.body, first = A.on !== true; A.on = true;
    var lk = (root.getAttribute('data-uiskin') || '') + '|' + (root.getAttribute('data-theme') || '') + '|' + (b.classList.contains('yl') ? 1 : 0);
    if (first) { A.look = lk; look0(); link('mgArtCss', '/v6-art.css?b=' + BT); b.classList.add('mgart'); watch(); [].forEach.call(document.querySelectorAll('.tw-ov .tw-box'), pop); }   // 색 먼저 읽고 켜요 (밝은 스킨이 잠깐 어둡게 번쩍이지 않게)
    else if (lk !== A.look) { A.look = lk; setTimeout(look, 80); }
    var c = cols(); if ((c ? c.k : '') !== A.col) { A.col = c ? c.k : ''; Object.keys(LOAD).forEach(function (n) { if (TINT[n]) retint(n); }); }
    var gem = /^gemini-/.test(root.getAttribute('data-uiskin') || ''), t = gem || b.classList.contains('mgl') ? null : band(key || '', rk || ''), bm = rk === 'today' && cupNext();
    var sig = key + '|' + rk + '|' + gem + '|' + (t ? t.join() : '') + '|' + bm;
    if (sig === A.sig) return;   // 4초마다 다시 그려도 바뀐 게 없으면 아무것도 안 해요
    A.sig = sig; b.classList.toggle('mgnoband', gem);
    b.classList.toggle('mgband', !!t);   // 그림 없는 방(홈)은 띠를 키우지 않아요
    // Room variables stay on #v6bar to avoid full-page inherited style recalculation.
    var bar = document.getElementById('v6bar') || b; if (bar !== b && b.style.getPropertyValue('--mgroom')) { b.style.removeProperty('--mgroom'); b.style.removeProperty('--mgy'); }
    if (t) { need(t[0]); bar.style.setProperty('--mgroom', v(t[0])); bar.style.setProperty('--mgy', t[1]); } else bar.style.removeProperty('--mgroom');
    if (first) idle(scan); else { setTimeout(scan, 350); setTimeout(scan, 1600); }   // 켠 직후 첫 화면은 한가할 때 (시작 무게)
    if (bm) b.style.setProperty('--mgbm', v('cup')); else b.style.removeProperty('--mgbm');
    A.room = rk;
  }
  // Overlay pictures only for fan chat and match notes.
  function ov(kind) {
    var want = on(), b = document.body; A.kind = kind; if (!want) { if (A.on !== false) off(); A.on = false; return; }
    if (A.on !== true) { A.on = true; link('mgArtCss', '/v6-art.css?b=' + BT); b.classList.add('mgart'); need(kind === 'note' ? 'pitch2' : 'terr');
      try { var u = (getComputedStyle(root).getPropertyValue('--uin8') || '').trim(), q = /^#([0-9a-f]{6})$/i.exec(u), n = q ? parseInt(q[1], 16) : 0x0e1729; b.style.setProperty('--mgo', (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255)); } catch (e) { } }
    if (kind === 'note') return;
    var c = cols(); if ((c ? c.k : '') !== A.col) { A.col = c ? c.k : ''; if (LOAD.terr) retint('terr'); }
  }
  window.addEventListener('yagobi:uiskin', function () { A.look = ''; if (A.on) setTimeout(look, 120); });
  window.addEventListener('storage', function (e) { if (e.key !== 'yagobi.art') return; try { if (A.kind) ov(A.kind); else if (A.room !== null) { A.look = ''; room(Y.art._key, A.room); } } catch (x) { } });
  Y.art = { room: function (key, rk) { Y.art._key = key; try { room(key, rk); } catch (e) { } }, ov: function (k) { try { ov(k); } catch (e) { } }, redo: function () { A.look = ''; A.on = null; try { room(Y.art._key, A.room); } catch (e) { } } };
  if (Y.artWant) { var w = Y.artWant; Y.artWant = null; w(); }
})();
