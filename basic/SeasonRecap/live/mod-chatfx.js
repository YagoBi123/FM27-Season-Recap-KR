/* mod-chatfx.js — chat-live-v1 (jacob 12-30 card '시안 전부'): what moves in the fan chat over the game. Only at a moment, once, then still:
     goal  what the fans shout rises from the bottom (1.8 s) and the little stand gets up (2 s)     conc  the colours drain for a breath, the stand hangs its head
     wave  the last lines hop to the beat (3 s)     me  a light passes when the manager speaks (1.2 s)     a new emoticon pops up and plays its frames (1.6 s)
   The moment comes with the feed ('fx' = { k, at }, mod-fanchat.js). Transforms and opacity only; nothing runs between two moments.
   Off: 채팅 설정 › 채팅 움직임 / 채팅 아래 응원석, a calm screen (ov-rest, reduced motion) and the light guard. */
(function () {
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.chatfx) return;
  var CSS = 0, AT = 0, SEEN = '', EMO = typeof WeakSet === 'function' ? new WeakSet() : null, T = [];
  function calm() { try { return document.hidden || document.documentElement.classList.contains('ov-rest') || !!(Y.state && Y.state.lightGuard) || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return true; } }
  function css() { if (CSS) return; CSS = 1; var s = document.createElement('style'); s.id = 'chatfx-css';
    s.textContent = '#ovFan .ovf-fxl{position:absolute;inset:0;overflow:hidden;pointer-events:none;border-radius:inherit;z-index:0}#ovFan .ovf-fxl b{position:absolute;bottom:-34px;font-weight:900;white-space:nowrap;will-change:transform,opacity;opacity:0}'
      + '#ovFan .ovf-fxl i{position:absolute;top:-20%;bottom:-20%;left:-30%;width:26%;background:linear-gradient(90deg,transparent,rgba(255,220,130,.4),transparent)}'
      + '#ovFan .ov-fan[data-fx]>.ovf-row{position:relative;z-index:1}#ovFan .ov-fan .ovf-rl{transition:filter .45s}#ovFan .ov-fan[data-fx=gray] .ovf-rl{filter:grayscale(1) brightness(.62)}'
      + '#ovFan .ovf-stand{flex:none;height:34px;position:relative;contain:layout paint;overflow:hidden;pointer-events:none;border-top:2px solid var(--fxc,#7d27c4);background:rgba(0,0,0,.28)}#ovFan .ovf-stand svg{position:absolute;left:0;top:0;width:100%;height:34px}'
      + '#ovFan .ovf-stand .u,#ovFan .ovf-stand .s,#ovFan .ovf-stand.up .d,#ovFan .ovf-stand.sad .d{opacity:0}#ovFan .ovf-stand.up .u,#ovFan .ovf-stand.sad .s{opacity:1}';
    document.head.appendChild(s); }
  function color() { var q = /^#?([0-9a-f]{6})$/i.exec(String(((Y.state || {}).data || {}).color || '')); return q ? '#' + q[1] : '#7d27c4'; }
  // a fan, drawn by us: d sitting · u arms up · s head down
  var HC = ['#3a2a20', '#17120f', '#7a4a22', '#c9a15a', '#2b2230'], SK = ['#f2c9a0', '#d99f72', '#8d5a3b', '#f6d7b8'];
  function fan(i, x, c) { var k = SK[i % 4], h = HC[i % 5], head = '<circle cy="-13" r="6.200" fill="' + k + '"/><path d="M-6.200-14Q-6-20.500 0-20.500T6.200-14Q3-16.500-1-16.500T-6.200-14Z" fill="' + h + '"/>';
    return '<g transform="translate(' + x + ' 26)"><g class="f"><path d="M-8 14V1Q-8-6.500 0-6.500T8 1V14Z" fill="' + c + '"/><path d="M-5-5Q0-1.500 5-5L4.300-2Q0 1-4.300-2Z" fill="#fff"/>'
      + '<g class="d">' + head + '<circle cx="-2.200" cy="-13" r=".9"/><circle cx="2.200" cy="-13" r=".9"/></g>'
      + '<g class="u"><path d="M-6-3Q-11-9-8.500-18M6-3Q11-9 8.500-18" stroke="' + k + '" stroke-width="3.200" fill="none" stroke-linecap="round"/>' + head + '<path d="M-3.600-13.500q1.200-1.500 2.400 0M1.200-13.500q1.200-1.500 2.400 0" stroke="#222" fill="none"/><ellipse cy="-10" rx="1.900" ry="2.100" fill="#7a1f2c"/></g>'
      + '<g class="s" transform="translate(0 3.500)">' + head + '<path d="M-3.600-12h2.400M1.200-12h2.400M-1.500-9q1.500-1.500 3 0" stroke="#222" fill="none"/></g></g></g>'; }
  function stand(box, on) {
    var st = box.querySelector(':scope > .ovf-stand'), c = color(), w = box.clientWidth, W = Math.round(w * 32 / 34), n = Math.max(7, Math.min(20, Math.round(W / 27))), key = c + W;
    if (!on || box.clientHeight < 440 || w < 260) { if (st) st.remove(); return null; }
    if (!st || st.getAttribute('data-k') !== key) { if (st) st.remove(); st = document.createElement('div'); st.className = 'ovf-stand'; st.setAttribute('data-k', key); st.style.setProperty('--fxc', c); st.__keep = 1; var h = ['', '', '']; for (var i = 0; i < n; i++) h[i % 3] += fan(i * 7 + 3, Math.round(W / n * (i + 0.5)), c); st.innerHTML = h.map(function (g) { return '<svg viewBox="0 0 ' + W + ' 32" preserveAspectRatio="xMidYMax slice">' + g + '</svg>'; }).join(''); }   // three rows of seats: each jumps as one picture, so nothing is painted again while they jump
    var say = box.querySelector(':scope > .ovf-say'); if (st.parentNode !== box || (say ? st.nextElementSibling !== say : box.lastElementChild !== st)) box.insertBefore(st, say || null); return st;
  }
  function later(ms, f) { T.push(setTimeout(f, ms)); }
  function stop(box) { T.forEach(clearTimeout); T = []; box.removeAttribute('data-fx'); var l = box.querySelector(':scope > .ovf-fxl'), s = box.querySelector(':scope > .ovf-stand'); if (l) l.remove(); if (s) s.classList.remove('up', 'sad'); }
  function layer(box) { var l = document.createElement('div'); l.className = 'ovf-fxl'; l.__keep = 1; var rw = box.querySelector(':scope > .ovf-row'); if (rw) l.style.top = rw.offsetTop + 'px';   // the numbers above the lines stay clear
    box.insertBefore(l, box.firstChild); box.setAttribute('data-fx', 'on')   /* an attribute: the next draw writes the class anew */; return l; }
  function words(F) { var o = []; (F.rows || []).slice(-9).forEach(function (r) { var t = /class="fc-t">([^<]{1,6})</.exec(r.html || ''); if (t && /^(고?오*올?골?ㄹ*!*|와아*|우와|미쳤다|소름|ㅋ+|ㄷ+|크|[A-Za-z가-힣]+!!)$/.test(t[1].trim())) o.push(t[1].trim()); }); return o.concat(['골!', '와', 'ㅋㅋㅋ', '골!!', '미쳤다', '가자']).slice(0, 8); }
  function play(box, st, F) {
    var k = F.fx.k; stop(box); if (k === 'off') return; var rl = box.querySelector('.ovf-rl'), h = (box.querySelector(':scope > .ovf-row') || box).clientHeight + 60, w = box.clientWidth;
    if (k === 'goal') { var l = layer(box), W = words(F), C = ['#ffd45e', '#ffffff', '#ffb26b', '#fff1b8'];
      for (var i = 0; i < 22; i++) { var b = document.createElement('b'), x = w * (0.08 + 0.8 * Math.random()), up = h * (0.45 + Math.random() * 0.5), dx = (Math.random() - 0.5) * 70, r = (Math.random() - 0.5) * 36; b.textContent = W[i % W.length].replace(/&\w+;/g, ''); b.style.cssText = 'left:' + Math.round(x - 18) + 'px;font-size:' + Math.round(17 + Math.random() * 19) + 'px;color:' + C[i % 4]; l.appendChild(b);
        b.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 0 }, { transform: 'translate(' + dx * 0.4 + 'px,' + -up * 0.7 + 'px) rotate(' + r * 0.5 + 'deg)', opacity: 0.45, offset: 0.35, easing: 'cubic-bezier(.3,0,.7,1)' }, { transform: 'translate(' + dx * 0.8 + 'px,' + -up + 'px) rotate(' + r + 'deg)', opacity: 0.38, offset: 0.65 }, { transform: 'translate(' + dx + 'px,' + -up * 0.8 + 'px) rotate(' + r * 1.3 + 'deg)', opacity: 0 }], { duration: 1300, delay: Math.random() * 500, easing: 'cubic-bezier(.1,.7,.4,1)' }); }
      later(1850, function () { l.remove(); box.removeAttribute('data-fx'); }); }
    else if (k === 'conc') { box.setAttribute('data-fx', 'gray'); later(2300, function () { box.removeAttribute('data-fx'); }); }
    else if (k === 'wave' && rl) [].slice.call(rl.children, -9).forEach(function (e, i) { e.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-5px)' }, { transform: 'translateY(0)' }], { duration: 500, delay: i * 55, iterations: 6, easing: 'ease-in-out' }); });
    else if (k === 'me') { var l2 = layer(box), s = document.createElement('i'); l2.appendChild(s); s.animate([{ transform: 'translateX(0) skewX(-18deg)' }, { transform: 'translateX(620%) skewX(-18deg)' }], { duration: 1150, easing: 'ease-out', fill: 'forwards' });
      var mr = rl && [].slice.call(rl.children).filter(function (e) { return e.querySelector('.fc-bd.me'); }).pop(); if (mr) { mr.style.transformOrigin = '0 50%'; mr.animate([{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); } later(1200, function () { l2.remove(); box.removeAttribute('data-fx'); }); }
    if (st && /^(goal|conc)$/.test(k)) { st.classList.add(k === 'goal' ? 'up' : 'sad'); if (k === 'goal') [].forEach.call(st.children, function (f, i) { f.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-5px)' }, { transform: 'translateY(0)' }], { duration: 380, delay: i * 110, iterations: 4, easing: 'ease-in-out' }); }); later(k === 'goal' ? 2100 : 2600, function () { st.classList.remove('up', 'sad'); }); }
  }
  // once per second with the chat window's own tick
  function sync(fe, on) {
    var box = fe && fe.querySelector('.ov-fan:not(.ovf-chip):not(.ov-fan-sample)'); if (!on || !box || !Y.loadJson) return; var c = Y.loadJson('yagobi.fanchat', null) || {}, F = (Y.state || {}).fcF || Y.loadJson('yagobi.fcfeed', null) /* the copy the chat was just drawn from */, plain = !document.documentElement.classList.contains('ovl-c'); if (!F) return; css();
    var st = stand(box, plain && c.stand !== false), q = calm() || c.fx === false, em = box.querySelectorAll('.ovf-rl .fc-ep');
    if (em.length) { if (Y.fcEmo) Y.fcEmo.css([].map.call(em, function (e) { return e.getAttribute('data-e'); })); else if (Y.loadMod) Y.loadMod('fcemo'); }
    if (EMO && Y.fcEmo) [].forEach.call(em, function (e) { if (EMO.has(e)) return; EMO.add(e); if (!q && e.animate && Y.fcEmo) { Y.fcEmo.play(e); e.animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.2)', offset: 0.35 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); } });
    if (F.fx && F.fx.at > AT) { var fresh = Date.now() - F.fx.at < 5000; AT = F.fx.at; if (fresh && plain) { if (q && F.fx.k !== 'off') return; try { play(box, st, F); } catch (e) { stop(box); } } }
  }
  Y.mods.chatfx = { sync: sync, _play: function (fe, k) { var box = fe.querySelector('.ov-fan'); play(box, box.querySelector('.ovf-stand'), { fx: { k: k }, rows: [] }); } };
})();
