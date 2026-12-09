/* Yagobi v5.18 — 🏟️ 2D 경기장: FM's own 2D match picture, live in Yagobi.
   The mod reads the game's 2D match data (every player's shirt number, kit colours and place, and the ball)
   a dozen times a second while this screen asks for it (/api/pitch). Here the frames are drawn with the
   steps in between filled in, so the dots move smoothly like FM's 2D view.
   During a highlight the screen opens by itself and the Yagobi window can come up over the game
   (Yagobi.exe "pop:on" / "pop:off"); both can be turned off. Read only: nothing in the game is changed. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var isMini = /[?&]mini=1/.test(location.search), isOverlayPage = /[?&]overlay=1/.test(location.search);
  var KEY = 'yagobi.pitch';
  function cfg() { var c = {}; try { c = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { c = {}; } return { auto: c.auto2 === true, auto2: c.auto2 === true, pop: c.pop2 === true && !(window.YG && window.YG.winSwOn && !window.YG.winSwOn()), way: c.way, names: c.names !== false, trail: c.trail !== false, cal: c.cal || null }; }
  function setCfg(k, v) { var c = {}; try { c = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { c = {}; } c[k] = v; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { } }
  function host(msg) { try { if (window.chrome && window.chrome.webview) { window.chrome.webview.postMessage(msg); return true; } } catch (e) { } return false; }

  var S = {
    m: null, d: null, live: false, hl: false, hlOffAt: 0,
    open: false, mode: null, // 'auto' (a highlight opened it) or 'pin' (the user opened it)
    seq: 0, frames: [], polling: false, pollT: 0, lastAns: 0, note: '', still: 0,
    off: null, raf: 0, popped: false, popKeep: 0, el: null, launcher: null, range: null, teams: null, teamAt: 0, err: 0
  };

  // ---------- data ----------
  function poll() {
    if (S.polling) return;
    S.polling = true;
    var ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) { } }, 1500);
    fetch('/api/pitch?since=' + S.seq, { cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(function (r) { if (r.status === 404) { S.unavail = true; throw new Error('no pitch'); } return r.text(); }).then(function (tx) { var j = JSON.parse(String(tx).replace(/"ku":(?=[,}\]])/g, '"ku":null')); /* old DLL wrote "ku":, */
      if (S.unavail) { S.unavail = false; if (S.inl && S.inl.wrap.classList.contains('ypt-inl')) S.inl.wrap.hidden = false; }
      clearTimeout(tm); S.polling = false; S.lastAns = Date.now(); S.err = 0;
      S.note = j.note || ''; S.still = +j.still || 0;
      // v5.19.7: the 2D pitch is off by default (설정 → 경기 중 성능): the inline pitch hides and this asks only every 3 s.
      // The page redraws its screens by patching the DOM in place: our wrap can end up reused as another element. Then it is let go.
      if (S.inl && !S.inl.wrap.classList.contains('ypt-inl')) S.inl = null;
      S.off = S.note.indexOf('꺼짐') === 0; if (S.inl && !S.unavail) S.inl.wrap.hidden = S.off;
      window.__yptOff = S.off; // the 경기 중 screen puts 지금 흐름 where the pitch was (app.js matchCentreCard)
      if (j.seq < S.seq) S.frames = []; // the game restarted
      S.seq = j.seq || S.seq;
      var now = performance.now();
      (j.f || []).forEach(function (f) {
        if (!f || !f.p) return;
        // Seen on the PC: some frames come with every player at 0,0 (the game's 2D picture between scenes). Skipped,
        // or every dot jumps to the corner and back (the blinking). A ball at exactly 0,0 keeps its last place.
        var zero = 0, n = 0; f.p.forEach(function (p) { if (p[6] !== 1) { n++; if (!+p[3] && !+p[4]) zero++; } });
        if (n && zero * 2 >= n) return;
        if (f.b && !+f.b[0] && !+f.b[1]) { var lb = S.frames.length ? S.frames[S.frames.length - 1].b : null; if (lb) f.b = lb; else delete f.b; }
        learnRange(f);
        ingest(f, now);
        if (vizOn()) { if (!S.teams || !S.teams.by || !S.teams.by[f.p[0] && f.p[0][0]]) S.teams = teamsOf(f); try { Y.mods.viz.feed(f, S.m, S.teams, norm, S.d); } catch (e) { } }   // viz-v1: 🗺️ 평균 위치 adds up the frames read anyway
      });
      if (S.frames.length > 60) S.frames.splice(0, S.frames.length - 60);
      if (S.frames.length && Date.now() - S.teamAt > 3000) { S.teams = teamsOf(S.frames[S.frames.length - 1]); S.teamAt = Date.now(); }
    }).catch(function () { clearTimeout(tm); S.polling = false; S.err++; if (S.unavail) { window.__yptOff = true; if (S.inl && S.inl.wrap.classList.contains('ypt-inl')) S.inl.wrap.hidden = true; } });   // no 2D read at all: the page shows 득점·도움 TOP 3 + 경기 기록 in its place (they used to vanish inside the hidden pitch box) // an older mod without the 2D read: no pitch at all
  }
  try { document.addEventListener('visibilitychange', function () { if (!document.hidden) pollLoop(); }); } catch (e) { }
  function pollLoop() {
    clearTimeout(S.pollT);
    var want = S.open || (S.live && (S.hl || inlineOn() || S.off)); // off: a look every 3 s, to notice it being switched on
    // v5.19.7 (frame drops): Yagobi minimised or hidden: no 2D asks, so the game stops reading its 2D picture (it reads only while asked).
    if (!want || document.hidden) return;
    poll();
    S.pollT = setTimeout(pollLoop, S.off ? 3000 : S.open || S.hl || S.still < 12 && S.frames.length ? 100 : 500);
  }

  // Coordinates: the game's 2D picture uses its own scale. Learnt from what comes: 0..1, -1..1 or metres.
  function learnRange(f) {
    var r = S.range || { mx: 0, my: 0, lo: 0 };
    f.p.forEach(function (p) { var x = +p[3], y = +p[4]; r.mx = Math.max(r.mx, Math.abs(x)); r.my = Math.max(r.my, Math.abs(y)); r.lo = Math.min(r.lo, x, y); });
    S.range = r;
  }
  // -> [0..1 along the length (home goal left), 0..1 across]
  function norm(x, y) {
    var c = cfg().cal, r = S.range || { mx: 1, my: 1, lo: 0 };
    if (c && c.swap) { var t = x; x = y; y = t; }
    var u, v;
    if (r.lo >= -0.25 && r.mx <= 1.5 && r.my <= 1.5) { u = x; v = y; }                   // 0..1 (players a little off the pitch at a throw-in)
    else if (r.mx <= 1.6 && r.my <= 1.6) { u = (x + 1) / 2; v = (y + 1) / 2; }           // -1..1
    else { var L = c && c.len || 105, W = c && c.wid || 68; u = x / L + 0.5; v = y / W + 0.5; } // metres from the centre spot
    if (c && c.fx) u = 1 - u;
    if (c && c.fy) v = 1 - v;
    return [u, v];
  }

  // Which dots are home and which are away: kit colours group the outfield players; shirt numbers vote.
  function teamsOf(f) {
    var m = S.m || {}, hn = {}, an = {};
    (m.hMen || []).forEach(function (x) { if (x.no != null) hn[x.no] = x; });
    (m.aMen || []).forEach(function (x) { if (x.no != null) an[x.no] = x; });
    var groups = {};
    f.p.forEach(function (p) { (groups[p[7]] = groups[p[7]] || []).push(p); });
    var keys = Object.keys(groups).sort(function (a, b) { return groups[b].length - groups[a].length; });
    var side = {};
    keys.forEach(function (k) {
      var h = 0, a = 0;
      groups[k].forEach(function (p) { var inH = !!hn[p[2]], inA = !!an[p[2]]; if (inH && !inA) h++; else if (inA && !inH) a++; });
      side[k] = h > a ? 'h' : a > h ? 'a' : null;
    });
    // the two biggest groups are the two outfield teams
    if (keys.length >= 2) {
      var k0 = keys[0], k1 = keys[1];
      if (!side[k0] && !side[k1]) { side[k0] = groups[k0][0][1] <= groups[k1][0][1] ? 'h' : 'a'; side[k1] = side[k0] === 'h' ? 'a' : 'h'; }
      else if (!side[k0]) side[k0] = side[k1] === 'h' ? 'a' : 'h';
      else if (!side[k1]) side[k1] = side[k0] === 'h' ? 'a' : 'h';
    }
    var out = {}, kit = { h: null, a: null };
    f.p.forEach(function (p) {
      var s = side[p[7]], inH = !!hn[p[2]], inA = !!an[p[2]];
      if (groups[p[7]].length <= 2) s = inH && !inA ? 'h' : inA && !inH ? 'a' : s || (p[1] < 11 ? 'h' : 'a'); // keepers
      out[p[0]] = s || 'h';
      if (groups[p[7]].length > 2 && s && !kit[s]) kit[s] = { bg: p[7], fg: p[8] };
    });
    return { by: out, kit: kit, hn: hn, an: an };
  }

  // jacob: "실시간 2d 너무 끊기게" — why it stuttered: the game moves its 2D picture a few times a second, the mod reads it
  // ~12 times a second, so most reads were the same picture twice: the dots slid, stopped, slid. Now:
  //  1. a read with no change is dropped, so every kept frame is a real step of the game;
  //  2. each step gets an even time (the game's own beat, learnt from the steps), not the jittery time it was read;
  //  3. the picture plays a steady beat behind (like a video buffer), long enough that the next step is always there;
  //  4. dots move on smooth curves through the steps (Catmull-Rom), not straight lines with corners;
  //  5. a jump (kick-off, free kick set-up, a new clip) is drawn as a jump, never a slide across the pitch.
  function sigOf(f) { var s = ''; f.p.forEach(function (p) { s += p[3] + ',' + p[4] + ';'; }); return s + (f.b ? f.b[0] + ',' + f.b[1] + ',' + f.b[2] : ''); }
  function ingest(f, now) {
    var F = S.frames, last = F[F.length - 1], sig = sigOf(f);
    if (last && last._sig === sig) return;                          // the same picture read again
    f._sig = sig; f._rt = f.t;
    var P = S.beat || 200; // the beat is the mean gap: reads ~12 a second of steps ~5 a second give gaps of 167, 250, 167... ms
    if (last) {
      var gap = f.t - last._rt;
      if (gap > 0 && gap < 3 * P + 100) { S.gaps = (S.gaps || []).concat([gap]).slice(-15); var g = S.gaps.reduce(function (x, y) { return x + y; }, 0) / S.gaps.length; P = S.beat = Math.max(40, Math.min(500, g)); }
      var want = last.t + P;
      // follow the game's beat; a late or early read only nudges it (it never drifts away from the real time)
      f.t = gap > 3 * P || gap < 0 ? f.t : Math.max(last.t + P * 0.5, want + (f.t - want) * 0.1);
      f._jump = jumpers(last, f, Math.max(gap, P));
    }
    var o = now - f.t; S.off = S.off == null ? o : Math.min(o, S.off + 2); // the smallest delay seen, slowly forgiving
    F.push(f);
  }
  // Players who moved further than anyone can run in that time: drawn at their new place at once.
  function jumpers(a, b, ms) {
    var prev = {}, out = {}, n = 0, lim = Math.max(0.04, 0.0001 * ms * 1.6); // ~10 m/s on a 105 m pitch, with room to spare
    a.p.forEach(function (p) { prev[p[0]] = p; });
    b.p.forEach(function (p) { var q = prev[p[0]]; if (q && Math.hypot(p[3] - q[3], p[4] - q[4]) > lim) { out[p[0]] = 1; n++; } });
    if (n >= 6) out.all = 1; // a new scene: everyone moved
    return n ? out : null;
  }
  // The picture at render time: a steady beat behind the newest step, between the steps around it.
  function sample() {
    var F = S.frames; if (!F.length) return null;
    var lag = Math.max(220, (S.beat || 200) * 1.25 + 150);        // one beat plus one page read, so there is always a next step
    var t = performance.now() - (S.off || 0) - lag;
    var i = F.length - 1;
    while (i > 0 && F[i - 1].t > t) i--;
    var a = F[Math.max(0, i - 1)], b = F[i];
    if (b.t <= t || a === b) return { f: b, k: 1, a: b, a0: b, b1: b };
    var k = Math.max(0, Math.min(1, (t - a.t) / Math.max(1, b.t - a.t)));
    return { f: b, a: a, k: k, a0: F[Math.max(0, i - 2)], b1: F[Math.min(F.length - 1, i + 1)] };
  }
  // Catmull-Rom through p0..p3 at k (0 = p1, 1 = p2): smooth turns and speed changes.
  function cr(p0, p1, p2, p3, k) {
    var k2 = k * k, k3 = k2 * k;
    return 0.5 * (2 * p1 + (p2 - p0) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k2 + (3 * p1 - p0 - 3 * p2 + p3) * k3);
  }
  function byId(f) { if (!f._by) { f._by = {}; f.p.forEach(function (p) { f._by[p[0]] = p; }); } return f._by; }

  // ---------- screen ----------
  function makeField() {
    var f = document.createElement('div');
    f.className = 'ypt-field';
    f.innerHTML = '<svg class="ypt-lines" viewBox="0 0 1050 680" preserveAspectRatio="none" aria-hidden="true">' + linesSvg() + '</svg>'
      + '<div class="ypt-dots"></div><div class="ypt-ballsh"></div><div class="ypt-ball"></div><div class="ypt-msg"></div>';
    f.querySelector('.ypt-ball').style.display = f.querySelector('.ypt-ballsh').style.display = 'none';   // big-fit-v1: no ball in the corner before the first position
    return { field: f, dots: {}, box: f.querySelector('.ypt-dots'), ball: f.querySelector('.ypt-ball'), sh: f.querySelector('.ypt-ballsh'), msg: f.querySelector('.ypt-msg') };
  }
  // v5.18 (jacob: "실시간 2D는 경기 기록 위로"): the small pitch on the 경기 중 screen, above 경기 기록.
  // The page redraws that screen often, so the pitch is one element kept here and moved into each new slot.
  function inlineEl() {
    if (S.inl) return S.inl;
    var w = document.createElement('div');
    w.className = 'ypt-inl';
    // v5.18 (jacob: "실시간을 좀 더 줄여서 그 오른쪽에 경기 기록"): a smaller pitch with the match numbers beside it.
    w.innerHTML = '<h4 class="ypt-inl-h"><span>🏟️ 실시간 2D</span><small class="ypt-inl-st"></small><button type="button" class="ypt-inl-b" data-ypt="big" title="크게 보기">⤢ 크게</button></h4>'
      + '<div class="ypt-inl-row"><div class="ypt-inl-stats"></div></div>';
    var v = makeField(); w.querySelector('.ypt-inl-row').insertBefore(v.field, w.querySelector('.ypt-inl-stats')); v.wrap = w;
    v.field.addEventListener('click', function (e) { if (!e.target.closest('.ypt-dot')) openPitch('pin'); });
    v.field.title = '누르면 크게';
    w.addEventListener('click', onClick);
    w.addEventListener('mousemove', onHover);
    w.addEventListener('mouseleave', function () { tip(null); });
    S.inl = v;
    // jacob: "이거 둘도 높이 맞춰주고": the pitch is as tall as 경기 기록 beside it (width from the pitch's 105:68 shape).
    try { var ro = new ResizeObserver(function () { fitInline(); }); ro.observe(w.querySelector('.ypt-inl-stats')); ro.observe(w); } catch (e) { }
    return v;
  }
  function fitInline() {
    var v = S.inl; if (!v) return;
    var row = v.wrap.querySelector('.ypt-inl-row'), box = v.wrap.querySelector('.ypt-inl-stats'), f = v.field;
    if (!row || !box) return;
    if (!row.clientWidth || getComputedStyle(row).flexDirection === 'column') { if (f._w) { f._w = 0; f.style.width = f.style.flex = box.style.height = ''; box.classList.remove('fit'); } return; }
    // How tall 경기 기록 wants to be (rows at their tight size), then a pitch that tall if the row has room for it.
    var cuts = box.querySelectorAll('.ypt-cut');
    for (var i = 0; i < cuts.length; i++) cuts[i].classList.remove('ypt-cut');
    var oh = box.style.height, had = box.classList.contains('fit');
    box.style.height = ''; box.classList.remove('fit');
    var need = box.scrollHeight;
    box.style.height = oh; if (had) box.classList.add('fit');
    var rw = row.clientWidth, w = Math.round(Math.max(160, Math.min(rw * 0.62, rw - 190, Math.max(rw * 0.42, need * 105 / 68)))), h = Math.round(w * 68 / 105);
    if (Math.abs((f._w || 0) - w) >= 2) {
      f._w = w; f.style.width = w + 'px'; f.style.flex = '0 0 ' + w + 'px';
      box.style.height = h + 'px'; box.classList.add('fit'); // the rows of 경기 기록 spread or tighten to the pitch's height
    }
    // On a narrow screen not every row fits beside the pitch: the last rows (the least looked at) step out, never clipped.
    var bars = box.querySelector('.mtc-bars'); if (!bars) return;
    var rows = bars.querySelectorAll('.mtc-bar'), k = rows.length;
    var used = function () { var t = 0; for (var c = bars.firstElementChild; c; c = c.nextElementSibling) t += c.offsetHeight; return t; };
    while (k > 5 && (box.scrollHeight > box.clientHeight + 1 || used() + 2 * k + 6 > bars.clientHeight)) rows[--k].classList.add('ypt-cut'); // each row keeps a little air
  }

  // 경기 기록 (its title and the bars right after it) is drawn by the page under the slot: it moves in beside the pitch.
  function grabStats(slot) {
    var box = S.inl.wrap.querySelector('.ypt-inl-stats'), h = null;
    for (var n = slot.nextElementSibling; n; n = n.nextElementSibling) { if (n.tagName === 'H4' && n.textContent.indexOf('경기 기록') >= 0) { h = n; break; } }
    if (!h) return;
    var bars = h.nextElementSibling;
    box.innerHTML = '';
    box.appendChild(h);
    if (bars && bars.tagName !== 'H4') box.appendChild(bars);
    fitInline();
  }
  var lastSlot = 0;
  function placeInline() {
    if (isMini) return;
    var slot = document.querySelector('[data-ypt-inline]');
    if (!slot) return;
    var v = inlineEl();
    if (v.wrap.parentNode !== slot) { slot.innerHTML = ''; slot.appendChild(v.wrap); }
    grabStats(slot);
    if (!S.raf && S.live) S.raf = requestAnimationFrame(draw);
  }
  // The 경기 중 screen is redrawn with each answer from the game: move the pitch (and 경기 기록) into the new place
  // before the browser paints (a MutationObserver runs before paint), so nothing blinks or jumps.
  function needPlace() {
    var sl = document.querySelector('[data-ypt-inline]'); if (!sl || !S.inl) return false;
    if (S.inl.wrap.parentNode !== sl) return true;
    for (var n = sl.nextElementSibling; n; n = n.nextElementSibling) if (n.tagName === 'H4' && n.textContent.indexOf('경기 기록') >= 0) return true;
    return false;
  }
  try { new MutationObserver(function () { if (needPlace()) placeInline(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
  function inlineOn() { return !!(S.inl && S.inl.wrap.isConnected && S.inl.wrap.offsetParent && !S.inl.wrap.closest('.view:not(.on)')); }
  function ensureEl() {
    if (S.el) return S.el;
    var el = document.createElement('div');
    el.id = 'ypitch'; el.className = 'ypt';
    el.innerHTML = '<div class="ypt-top">'
      + '<div class="ypt-side h"><i class="ypt-kit" data-k="h"></i><b class="ypt-nm" data-n="h"></b></div>'
      + '<div class="ypt-mid"><b class="ypt-sc"></b><span class="ypt-clock"></span><span class="ypt-st"></span></div>'
      + '<div class="ypt-side a"><b class="ypt-nm" data-n="a"></b><i class="ypt-kit" data-k="a"></i></div>'
      + '<div class="ypt-btns"><button class="ypt-b" data-ypt="cfg" title="설정">⚙</button><button class="ypt-b" data-ypt="pin" title="계속 보기">📌</button><button class="ypt-b" data-ypt="close" title="닫기">✕</button></div>'
      + '</div>'
      + '<div class="ypt-stage"></div>'
      + '<div class="ypt-foot"><span class="ypt-src">FM 2D 데이터 · 실시간</span><span class="ypt-hint"></span></div>'
      + '<div class="ypt-pop" hidden></div>';
    document.body.appendChild(el);
    S.big = makeField(); el.querySelector('.ypt-stage').appendChild(S.big.field);
    // big-fit-v1 (PC 12-05 셰필드: the big pitch ran off the bottom of the window): the size is worked out from the stage's own
    // box (the page zoom can throw the container units off), on open and when the window changes.
    var fit = function () { try { var st = el.querySelector('.ypt-stage'); if (!st || !el.classList.contains('on')) return; var w = Math.max(200, Math.min(st.clientWidth - 36, (st.clientHeight - 12) * 105 / 68)); if (S._fitW !== w) { S._fitW = w; S.big.field.style.width = Math.floor(w) + 'px'; } } catch (e) { } };
    window.addEventListener('resize', function () { S._fitW = 0; fit(); }); S.fitBig = fit;
    el.addEventListener('click', onClick);
    el.addEventListener('mousemove', onHover);
    el.addEventListener('mouseleave', function () { tip(null); });
    S.el = el;
    return el;
  }
  function linesSvg() {
    var s = '';
    for (var i = 0; i < 10; i++) s += '<rect x="' + (i * 105) + '" y="0" width="105" height="680" class="ypt-stripe' + (i % 2 ? ' o' : '') + '"/>';
    s += '<g class="ypt-ln"><rect x="2" y="2" width="1046" height="676"/><line x1="525" y1="2" x2="525" y2="678"/><circle cx="525" cy="340" r="91.5"/><circle cx="525" cy="340" r="4" class="dot"/>'
      + '<rect x="2" y="138.4" width="165" height="403.2"/><rect x="2" y="248.4" width="55" height="183.2"/><circle cx="110" cy="340" r="4" class="dot"/><path d="M165,266.9 A91.5,91.5 0 0 1 165,413.1"/>'
      + '<rect x="883" y="138.4" width="165" height="403.2"/><rect x="993" y="248.4" width="55" height="183.2"/><circle cx="940" cy="340" r="4" class="dot"/><path d="M885,266.9 A91.5,91.5 0 0 0 885,413.1"/>'
      + '<path d="M2,12 A10,10 0 0 0 12,2 M1038,2 A10,10 0 0 0 1048,12 M2,668 A10,10 0 0 1 12,678 M1048,668 A10,10 0 0 0 1038,678"/>'
      + '<rect x="-14" y="303.4" width="16" height="73.2" class="goal"/><rect x="1048" y="303.4" width="16" height="73.2" class="goal"/></g>';
    return s;
  }
  function dotEl(v, key) {
    var d = v.dots[key];
    if (d) return d;
    d = document.createElement('div'); d.className = 'ypt-dot'; d.setAttribute('data-e', key);
    d.innerHTML = '<span class="n"></span><span class="nm"></span><i class="dir"></i>';
    v.box.appendChild(d);
    v.dots[key] = d;
    return d;
  }
  function lastName(n) { if (!n) return ''; try { return Y.lastName ? Y.lastName(n) : n.split(' ').pop(); } catch (e) { return n; } }
  function manOf(e, no) {
    var t = S.teams; if (!t) return null;
    var s = t.by[e];
    return s === 'a' ? t.an[no] : t.hn[no];
  }

  function draw() {
    S.raf = 0;
    var views = [];
    if (S.open && S.big) views.push([S.big, true]);
    if (inlineOn()) views.push([S.inl, false]);
    if (Date.now() - lastSlot > 300) { lastSlot = Date.now(); placeInline(); }
    if (!views.length && !(S.live && document.querySelector('[data-ypt-inline]'))) return;
    S.raf = requestAnimationFrame(draw);
    if (!views.length) return;
    var smp = sample();
    views.forEach(function (vw) { drawView(vw[0], vw[1], smp); });
    if (S.el) { S.el.classList.toggle('still', S.still > 12); S.el.classList.toggle('hl', !!S.hl); }
    if (S.inl && !S.inl.wrap.classList.contains('ypt-inl')) S.inl = null;
    if (S.inl) { var st = S.inl.wrap.querySelector('.ypt-inl-st'), t = S.hl ? '● 하이라이트' : S.frames.length && S.still < 12 ? '움직이는 중' : '하이라이트 때 움직여요'; if (st && st._t !== t) { st._t = t; st.textContent = t; st.className = 'ypt-inl-st' + (S.hl ? ' on' : ''); } }
  }
  function inlineTeams() {
    var m = S.m || {}, kit = S.teams && S.teams.kit || {}, key = (m.home || '') + '|' + (m.away || '') + '|' + JSON.stringify(kit);
    if (S.inl._tk === key) return; S.inl._tk = key;
    ['h', 'a'].forEach(function (s) {
      var r = S.inl.wrap.querySelector('[data-t=' + s + ']'), c = kit[s], k = r.querySelector('.ypt-kit');
      r.querySelector('b').textContent = (s === 'h' ? m.home : m.away) || (s === 'h' ? '홈' : '원정');
      k.style.background = c ? c.bg : ''; k.style.borderColor = c ? c.fg : '';
    });
  }
  function drawView(v, big, smp) {
    var W = v.field.clientWidth, H = v.field.clientHeight, msg = v.msg;
    if (!W || !H) return;
    if (!smp) {
      msg.hidden = false;
      var t = S.err > 3 ? '게임과 연결이 안 돼요' : (S.note && S.note.indexOf('ok') !== 0 && S.note !== '아직 안 읽음' ? S.note : '하이라이트가 시작되면 선수들이 움직여요');
      if (msg._t !== t) { msg._t = t; msg.textContent = t; }
      return;
    }
    msg.hidden = true;
    var a = smp.a, b = smp.f, k = smp.k, seen = {}, C = cfg();
    var prev = byId(a), pp = byId(smp.a0 || a), nx = byId(smp.b1 || b), J = b._jump || {}, Jn = (smp.b1 && smp.b1._jump) || {}, Ja = a._jump || {};
    var tm = S.teams || { by: {} };
    var edge = 0; b.p.forEach(function (p) { var uv = norm(p[3], p[4]); if (uv[1] < 0.02 || uv[1] > 0.98) edge++; });
    b.p.forEach(function (p) {
      if ((p[6] === 1 || edge > 4) && !onPitch(p)) return; // the bench: a row of players on the touchline
      var id = p[0], q = prev[id] || p, x, y;
      if (J.all || J[id]) { q = p; x = p[3]; y = p[4]; }               // a jump: no slide
      else {
        var q0 = Ja.all || Ja[id] || !pp[id] ? q : pp[id], q3 = Jn.all || Jn[id] || !nx[id] ? p : nx[id];
        x = cr(q0[3], q[3], p[3], q3[3], k); y = cr(q0[4], q[4], p[4], q3[4], k);
      }
      var uv = norm(x, y), px = uv[0] * W, py = uv[1] * H;
      var el = dotEl(v, p[0]); seen[p[0]] = 1;
      var side = tm.by[p[0]] || 'h';
      if (el._c !== p[7] + p[8]) { el._c = p[7] + p[8]; el.style.background = p[7]; el.style.color = p[8]; el.style.borderColor = p[8]; }
      if (el._n !== p[2]) { el._n = p[2]; el.querySelector('.n').textContent = p[2] || ''; }
      var man = manOf(p[0], p[2]), nm = big && C.names && man ? lastName(man.name) : '';
      if (el._nm !== nm) { el._nm = nm; el.querySelector('.nm').textContent = nm; }
      if (el._s !== side) { el._s = side; el.className = 'ypt-dot ' + side; }
      var rot = q[5] + angDiff(q[5], p[5]) * k;
      el.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)';
      if (big) { var dr = Math.round(-rot); if (el._r !== dr) { el._r = dr; el.querySelector('.dir').style.transform = 'rotate(' + dr + 'deg)'; } }
    });
    Object.keys(v.dots).forEach(function (key) { var d = v.dots[key], on = !!seen[key]; if (d._on !== on) { d._on = on; d.style.display = on ? '' : 'none'; } });
    var ball = v.ball, sh = v.sh;
    if (b.b) {
      var ab = J.all ? b.b : a.b || b.b, bx = ab[0] + (b.b[0] - ab[0]) * k, by = ab[1] + (b.b[1] - ab[1]) * k, bh = Math.max(0, ab[2] + (b.b[2] - ab[2]) * k); // the ball goes straight (passes are straight lines)
      var buv = norm(bx, by), lift = Math.min(1, bh / (S.range && S.range.mx > 2 ? 6 : 0.12)), up = big ? 26 : 12;
      ball.style.display = sh.style.display = '';
      ball.style.transform = 'translate(' + (buv[0] * W).toFixed(1) + 'px,' + (buv[1] * H - lift * up).toFixed(1) + 'px) scale(' + (1 + lift * 0.6).toFixed(2) + ')';
      sh.style.transform = 'translate(' + (buv[0] * W).toFixed(1) + 'px,' + (buv[1] * H).toFixed(1) + 'px) scale(' + (1 - lift * 0.4).toFixed(2) + ')';
      sh.style.opacity = (0.5 - lift * 0.3).toFixed(2);
    } else { ball.style.display = sh.style.display = 'none'; }
  }
  function onPitch(p) { var uv = norm(p[3], p[4]); return uv[0] > 0.01 && uv[0] < 0.99 && uv[1] > 0.035 && uv[1] < 0.965; } // the bench sits on the touchline (seen in the real game)
  function angDiff(a, b) { var d = b - a; while (d > 180) d -= 360; while (d < -180) d += 360; return d; } // the game gives degrees

  function header() {
    if (!S.el) return;
    var m = S.m || {}, t = S.teams && S.teams.kit || {};
    S.el.querySelector('[data-n=h]').textContent = m.home || '홈';
    S.el.querySelector('[data-n=a]').textContent = m.away || '원정';
    ['h', 'a'].forEach(function (s) { var k = S.el.querySelector('[data-k=' + s + ']'), c = t[s]; k.style.background = c ? c.bg : ''; k.style.borderColor = c ? c.fg : ''; });
    S.el.querySelector('.ypt-sc').textContent = (m.hs != null ? m.hs : '-') + ' : ' + (m.as != null ? m.as : '-');
    S.el.querySelector('.ypt-clock').textContent = m.time || '';
    var st = S.el.querySelector('.ypt-st');
    st.textContent = S.hl ? '하이라이트' : m.live ? '진행 중' : '';
    st.className = 'ypt-st' + (S.hl ? ' on' : '');
    S.el.querySelector('.ypt-hint').textContent = S.mode === 'auto' ? '하이라이트가 끝나면 닫혀요 · 📌 누르면 계속 보기' : '';
    S.el.querySelector('[data-ypt=pin]').classList.toggle('on', S.mode === 'pin');
  }

  function openPitch(mode) {
    if (isMini) return;
    ensureEl();
    S.mode = mode; S.open = true;
    S.el.classList.add('on'); S._fitW = 0; try { S.fitBig && S.fitBig(); requestAnimationFrame(function () { S.fitBig && S.fitBig(); }); } catch (e) { }
    document.body.classList.add('ypt-open');
    header(); launcher();
    pollLoop();
    if (!S.raf) S.raf = requestAnimationFrame(draw);
    if (mode === 'auto' && cfg().pop) popOn();
  }
  function closePitch() {
    S.open = false; S.mode = null;
    if (S.el) S.el.classList.remove('on');
    document.body.classList.remove('ypt-open');
    popOff(); launcher(); cfgPop(false); tip(null);
  }
  // win-v2: the window itself (Yagobi.exe WinDirector) says whether 야고비 is up over FM; S.popped follows its word.
  // S.out: the user ended a layer by hand (picked FM or 야고비, or went to another app) → no new request until the phase changes.
  function win(verb) { try { if (Y.win) return Y.win.send(verb); } catch (e) { } return host(({ 'layer:match': 'pop:on', 'layer:post': 'pop:on', keep: 'pop:keep', off: 'pop:off', fm: 'pop:fm' })[verb] || verb); }
  try { if (Y.win) Y.win.on(function (o) { var was = S.popped; S.popped = o.m === 'layer' && o.why !== 'run'; if (was && !S.popped && !o.r && o.ok && (S.phase === 'between' || S.phase === 'ht' || S.post)) S.out = true; fmBtn(); if (o.m === 'layer' && Y.loadMod && !Y.winUi) Y.loadMod('winui', function () { S.uiKey = null; ui(); }); }); } catch (e) { }
  function popOn() { if (S.popped) return; if (win('layer:match')) { S.popped = true; S.popKeep = Date.now(); } }
  // Other screens (the half-time popup's FM checklist) can hand the front back to FM.
  window.YG = window.YG || {}; window.YG.fmFront = function (till) { S.popped = false; if (S.wasLive) { S.hold = true; S.holdTill = till === 'half' || till === 'match' ? till : 'clip'; S.holdAtHt = S.phase === 'ht'; } if (S.post) postHold(false); fmBtn(); ui(); return win('fm'); };
  // winui-v1 ③: "FM 화면 보기" takes a choice of how long 야고비 keeps out of the way: 이번만 (until the next clip, as before) ·
  // 전반/후반 끝까지 · 이 경기 내내. A longer hold is ended by hand (the same button, or the chip in the top bar) or by the whistle.
  function holdOff() { S.hold = false; S.holdTill = ''; S.holdAtHt = false; S.phase = ''; fmBtn(); ui(); }
  function halfTx() { var mn = parseInt(String(S.m && S.m.time || ''), 10) || 0; return S.phase === 'ht' ? (mn >= 90 ? '연장 끝까지' : '후반 끝까지') : mn >= 90 ? '연장 끝까지' : mn >= 45 ? '후반 끝까지' : '전반 끝까지'; }
  // brk-name-v1 (PC 12-07: the stop at 90:00 of a league match was called 하프타임 and offered "연장 끝까지"): which stop it is, by the clock.
  // At 90' and 120' the match is over or FM decides what comes next, so the button only goes back to FM.
  function brk() { if (S.phase !== 'ht') return ''; var mn = parseInt(String(S.m && S.m.time || ''), 10) || 0; return mn >= 120 ? '연장 끝' : mn >= 105 ? '연장 전반 끝' : mn >= 90 ? '90분 끝' : '하프타임'; }
  function brkEnd() { var b = brk(); return b === '90분 끝' || b === '연장 끝'; }
  // ways-v1: how a 3D clip is lived with. 'swap' (as before: FM takes the screen) · 'pip' (A 장면 창) · 'strip' (B 옆 띠) ·
  // 'side' (C 나란히). The three new ones keep the layer up through the clip and need a window program that says it can.
  function way() {
    var w = cfg().way; if (w !== 'pip' && w !== 'strip' && w !== 'side' || S.wayFail === w) return 'swap';
    var cap = ''; try { cap = String(Y.win && Y.win.state().cap || ''); } catch (e) { }
    return cap.indexOf(w === 'pip' ? 'pip' : 'shape') >= 0 ? w : 'swap';
  }
  var WAPI = { send: function (v) { return win(v); }, fm: function () { try { window.YG.fmFront('clip'); } catch (e) { } },
    wide: function () { if (way() === 'side') S.wide = true; else S.stay = Date.now(); altSync(); },
    fail: function () { S.wayFail = cfg().way; host('log:[전환 방법] ' + S.wayFail + ' 을(를) 못 써서 이 경기는 창 바꾸기로'); altSync(); } };
  function altSync() {
    var w = way(), up = !isOverlayPage && !isMini && cfg().pop && S.popped && S.wasLive && !S.post && !apart(), clipNow = S.phase === 'clip' && !S.stay;
    var mode = !up || w === 'swap' ? '' : w === 'side' ? (S.wide || S.phase === 'ht' || !S.phase ? '' : 'side') : clipNow ? w : '';
    var shape = mode === 'side' ? 'strip:34' : mode === 'strip' ? 'strip:24' : 'full';
    if (shape !== S.shape) { var had = S.shape && S.shape !== 'full'; S.shape = shape; if (shape !== 'full' || had) win('shape:' + shape); }
    if (Y.winCol) { if (mode || S.colOn) { S.colOn = !!mode; Y.winCol.sync(mode, S, WAPI); } }
    else if (mode && Y.loadMod) Y.loadMod('wincol', function () { altSync(); });
  }
  window.YG.winWay = function () { S.wayFail = ''; S.wide = false; altSync(); };
  function apart() { try { return !!(Y.win && Y.win.state().ov === 0); } catch (e) { return false; } }
  // winui-v1 ①⑤: the chip in the top bar (mod-winui) is told the phase; the module is fetched the first time there is something to say.
  function ui() {
    altSync();
    var on = !isOverlayPage && !isMini && cfg().pop && (S.wasLive || S.post) && !!(Y.win && Y.win.v2 && Y.win.v2());
    var o = on ? { on: true, phase: S.phase || '', post: !!S.post, hold: !!S.hold, till: S.holdTill || 'clip', tillTx: S.holdTill === 'match' ? '이 경기 내내' : S.holdTx || '', brk: brk() } : null;
    var k = o ? o.phase + o.post + o.hold + o.till + o.brk : ''; if (k === S.uiKey) return; S.uiKey = k;
    if (Y.winUi) { Y.winUi.match(o); return; }
    if (o && Y.loadMod) Y.loadMod('winui', function () { S.uiKey = null; ui(); });
  }
  // winui-v1 ②: what happened in the clip the user just watched on FM (goal · red card · substitution), from the line-ups.
  function snap() { var m = S.m || {}, o = { hs: m.hs, as: m.as, g: {}, r: {}, on: {} }; ['hMen', 'aMen'].forEach(function (k) { (m[k] || []).forEach(function (p) { var id = k + '|' + p.name; if (p.goals) o.g[id] = p.goals; if (p.red) o.r[id] = 1; if (p.on) o.on[id] = 1; }); }); return o; }
  function justLine(a) {
    var m = S.m || {}, b = snap(), bits = [], min = (parseInt(String(m.time || ''), 10) || 0);
    if (!a) return '';
    ['hMen', 'aMen'].forEach(function (k) { (m[k] || []).forEach(function (p) { var id = k + '|' + p.name, nm = lastName(p.name);
      if ((b.g[id] || 0) > (a.g[id] || 0)) bits.push('⚽ ' + nm + ' 골'); else if (b.r[id] && !a.r[id]) bits.push('🟥 ' + nm + ' 퇴장'); else if (b.on[id] && !a.on[id]) bits.push('🔁 ' + nm + ' 투입'); }); });
    if (!bits.length && (String(b.hs) !== String(a.hs) || String(b.as) !== String(a.as)) && b.hs != null) bits.push('⚽ 골');
    if (!bits.length) return '';
    return (min ? min + "' " : '') + bits.slice(0, 2).join(' · ') + ' · ' + (m.home || '홈') + ' ' + (m.hs != null ? m.hs : '-') + '–' + (m.as != null ? m.as : '-') + ' ' + (m.away || '원정');
  }
  // jacob: the user wants a look at FM between clips. Yagobi stays out of the way until the next 3D clip (or half/full time),
  // then the switching goes on as usual. A small button on Yagobi does it (Yagobi over the match never has the keyboard).
  // After the final whistle Yagobi stays up over FM's post-match screens (up to 10 minutes) without taking the activation
  // from FM: FM goes grey for ~15 s whenever it gets the activation back. "FM으로" (or a click on FM) ends it.
  function postHold(on) {
    clearInterval(S.postT); S.post = !!on;
    if (on) { S.postAt = Date.now(); S.postT = setInterval(function () { if (!S.post || Date.now() - S.postAt > 600000) { postHold(false); return; } if (S.out) { postHold(false); return; } win('keep'); }, 1000); }
    fmBtn();
  }
  function fmBtn() {
    var base = !isOverlayPage && !isMini && cfg().pop, longHold = base && S.hold && S.holdTill && S.holdTill !== 'clip' && S.wasLive;
    var show = longHold || base && S.popped && !apart() && (S.post || S.wasLive && (S.phase === 'between' || S.phase === 'ht'));   // beside FM (second monitor) there is nothing to get out of the way of
    var b = document.getElementById('ypt-fmb');
    if (!show) { if (b) b.hidden = true; return; }
    if (!b) {
      b = document.createElement('div'); b.id = 'ypt-fmb'; b.className = 'ypt-fmb';
      b.innerHTML = '<button type="button" class="ypt-fmb-m" data-till="clip"><i>🎮</i><span><b></b><small></small></span></button><span class="ypt-fmb-o"><button type="button" data-till="half"></button><button type="button" data-till="match">이 경기 내내</button></span>';
      b.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('[data-till]'); if (!t) return;
        try { if (b._long) holdOff(); else { var till = t.getAttribute('data-till'); S.holdTx = till === 'half' ? halfTx() : ''; window.YG.fmFront(till); } } catch (er) { }
      });
      document.body.appendChild(b);
    }
    var end = !longHold && !S.post && brkEnd();
    var key = (longHold ? 'L' : S.post ? 'P' : end ? 'E' + brk() : 'N') + halfTx() + (S.holdTill || '');
    if (b._k !== key) {
      b._k = key; b._long = longHold;
      b.querySelector('b').textContent = longHold ? '다시 자동 전환' : S.post || end ? 'FM으로 돌아가기' : 'FM 화면 보기';
      b.querySelector('small').textContent = longHold ? '지금은 FM에 머무는 중 · ' + (S.holdTill === 'match' ? '이 경기 내내' : S.holdTx || halfTx()) : S.post ? '경기 후 화면은 FM에서 계속' : end ? brk() + ' · FM에서 계속을 눌러 주세요' : '이번만 · 다음 장면부터 다시 자동';
      b.querySelector('i').textContent = longHold ? '↩' : '🎮';
      var o = b.querySelector('.ypt-fmb-o'); o.hidden = longHold || !!S.post || end; o.firstChild.textContent = halfTx();
    }
    b.hidden = false;
  }
  function popOff() { if (!S.popped) return; S.popped = false; win('off'); }
  // 설정 (jacob: some users will not want it): turning the switching off puts FM back and Yagobi stays an ordinary window.
  window.YG.winSwitch = function (on) { if (on == null) return cfg().pop; setCfg('pop2', !!on); if (!on) { S.hold = false; S.holdTill = ''; S.stay = 0; if (S.popped) popOff(); win('off'); fmBtn(); } ui(); return !!on; };
  setInterval(function () { if (S.popped && S.open) win('keep'); }, 5000);

  function onClick(e) {
    var b = e.target.closest && e.target.closest('[data-ypt]');
    if (!b) { if (!e.target.closest('.ypt-pop')) cfgPop(false); return; }
    var k = b.getAttribute('data-ypt');
    if (k === 'big') { openPitch('pin'); return; }
    if (k === 'close') { S.dismissed = S.hl; closePitch(); }
    else if (k === 'pin') { S.mode = S.mode === 'pin' ? 'auto' : 'pin'; if (S.mode === 'pin') popOff(); header(); }
    else if (k === 'cfg') cfgPop(S.el.querySelector('.ypt-pop').hidden);
    else if (k.indexOf('set:') === 0) { var key = k.slice(4), c = cfg(); setCfg(key === 'pop' ? 'pop2' : key, !c[key]); if (key === 'pop' && c.pop) popOff(); cfgPop(true); }
  }
  function cfgPop(show) {
    if (!S.el) return;
    var p = S.el.querySelector('.ypt-pop');
    if (!show) { p.hidden = true; return; }
    var c = cfg();
    function row(key, title, sub) { return '<button class="ypt-row" data-ypt="set:' + key + '"><span><b>' + title + '</b><small>' + sub + '</small></span><i class="ypt-sw' + (c[key] ? ' on' : '') + '"></i></button>'; }
    p.innerHTML = '<div class="ypt-pop-h">2D 경기장 설정</div>'
      + row('auto2', '하이라이트 때 2D 크게 열기', '3D 장면이 나오면 이 큰 화면이 열려요 (기본 꺼짐)')
      + (window.YG.labOn && !window.YG.labOn() || window.YG.winSwOn && window.YG.winSwHide ? '' : row('pop', '하이라이트 사이엔 야고비를 앞으로', '기본은 꺼짐. 켜면 3D 장면이 끝날 때 야고비 창이 FM 위로 오고, 3D가 시작되면 FM이 다시 앞으로 와요. 꺼 두면 스코어보드의 하이라이트 표시만 바뀌어요'))
      + row('names', '선수 이름 보기', '등번호 아래에 성을 적어요');
    p.hidden = false;
  }
  function onHover(e) {
    var d = e.target.closest && e.target.closest('.ypt-dot');
    if (!d) { tip(null); return; }
    var key = d.getAttribute('data-e'), f = S.frames[S.frames.length - 1], p = null;
    if (f) f.p.forEach(function (x) { if (String(x[0]) === key) p = x; });
    if (!p) { tip(null); return; }
    var man = manOf(p[0], p[2]), side = S.teams && S.teams.by[p[0]], m = S.m || {};
    var h = '<div class="ypt-tip-h">' + (man ? Y.faceHtml(man.id, man.name, 'ypt-face') : '') + '<span><b>' + esc(man ? man.name : '#' + p[2]) + '</b><small>' + esc((side === 'a' ? m.away : m.home) || '') + ' · ' + (p[2] || '-') + '번</small></span></div>';
    if (man) {
      var bits = [];
      if (man.rating != null) bits.push('<span><em>평점</em><b>' + man.rating.toFixed(1) + '</b></span>');
      if (man.goals) bits.push('<span><em>골</em><b>' + man.goals + '</b></span>');
      if (man.assists) bits.push('<span><em>도움</em><b>' + man.assists + '</b></span>');
      if (man.cond != null) bits.push('<span><em>체력</em><b>' + man.cond + '%</b></span>');
      if (man.km != null) bits.push('<span><em>뛴 거리</em><b>' + man.km + 'km</b></span>');
      if (bits.length) h += '<div class="ypt-tip-s">' + bits.join('') + '</div>';
    }
    tip(h, e.clientX, e.clientY);
  }
  function tip(h, x, y) {
    var t = S.tipEl;
    if (!t) { if (!h) return; t = S.tipEl = document.createElement('div'); t.className = 'ypt-tip'; t.hidden = true; document.body.appendChild(t); }
    if (!h) { t.hidden = true; return; }
    if (t._h !== h) { t.innerHTML = h; t._h = h; }
    t.hidden = false;
    var w = t.offsetWidth, hh = t.offsetHeight;
    t.style.left = Math.min(window.innerWidth - w - 8, x + 14) + 'px';
    t.style.top = Math.max(8, Math.min(window.innerHeight - hh - 8, y - hh - 10)) + 'px';
  }

  // A small button while a match is on, to open the pitch by hand.
  function launcher() { } // the pitch has its own place on the 경기 중 screen (above 경기 기록)

  // v5.18.2 (jacob: "하이라이트 때는 야고비가 위로, 3D로 들어가면 FM이 위로"): the normal Yagobi window comes up over the
  // game while FM waits between clips, and goes back behind it as soon as a 3D clip plays. Keyboard focus stays in FM.
  // v5.18.5: FM's own screen flags decide it at once (no holds). overview=True with the clock running = between clips
  // (Yagobi up, no focus taken); a 3D clip playing (highlight, not overview) = FM to the front, even when the user was in
  // Yagobi (it hands focus back to FM, unless the user is typing in Yagobi). Half-time: Yagobi up. Paused / tactics: FM.
  // v5.18.6: called from the fast flags (src 'q', five a second) or, when they are missing, from each full answer.
  function swTick(m, live, src) {
    if (!m) return;
    var running = live && Date.now() - (S.clkAt || 0) < 4000;
    if (cfg().pop && !isOverlayPage) { var fl = [m.overview, m.highlight, m.replay, m.playing, m.commentary, m.banner].map(function (v) { return v === 'True' ? 1 : v === 'False' ? 0 : '-'; }).join('') + (running ? ' run' : ''); if (fl !== S.flLog) { S.flLog = fl; var ms = new Date(); host('log:' + (m.time || '') + ' ovw/hl/rep/play/com/ban=' + fl + ' ' + src + ' .' + ('00' + ms.getMilliseconds()).slice(-3) + (m.cs != null ? ' slice ' + m.cs + '/' + m.ms : '')); } }
    if (!(cfg().pop && !isOverlayPage)) { S.hold = false; fmBtn(); return; }
    if (live && Date.now() - (S.glueAt || 0) > 1000) { S.glueAt = Date.now(); host('glue:on'); } // FM and Yagobi keep together in the window order (Alt+Tab)
    // Half-time (clock stopped on 45:00): Yagobi comes up with the 🏟️ half-time popup; its FM checklist has a button back to FM.
    var tm = String(m.time || ''), ht = live && !running && (/^45:00/.test(tm) || (/^(90|105|120):00/.test(tm) && m.highlight !== 'True')); // 90:00 stopped = full time (or the break before extra time): Yagobi comes up like at half time
    // Full time: Yagobi comes to the front for good with its post-match screens (jacob: FM's own full-time screen should not stay up).
    if (!live && S.wasLive && (m.done || !m.live)) { S.wasLive = false; S.phase = ''; S.hold = false; S.holdTill = ''; S.stay = 0; S.wide = false; S.wayFail = ''; S.out = false; win('layer:post'); S.popped = true; postHold(true); ui(); return; }
    S.wasLive = live; if (live && S.post) postHold(false);
    if (!live && S.post) return; // the post-match hold keeps Yagobi up until FM으로 (or 10 minutes)
    // The whistle at 45:00 / 90:00: the clock has only just stopped, so 'running' is still true for a few seconds and no flag is up.
    // Hold Yagobi where it is instead of sending FM to the front for a moment (it came back 3 s later as the half-time screen).
    if (live && running && m.overview !== 'True' && m.highlight !== 'True' && /^(45|90|105|120):00/.test(String(m.time || ''))) { if (!S.out && Date.now() - (S.keepAt || 0) > 1000) { S.keepAt = Date.now(); win('keep'); } return; }
    if (S.earlyAt) { // switched early: wait for FM's own clip flag (2.5 s at most), then on as usual
      if (m.highlight === 'True' && m.overview !== 'True') { host('log:[미리 전환] 장면 플래그 +' + (Date.now() - S.earlyAt) + 'ms'); S.earlyAt = 0; S.phase = 'clip'; return; }
      if (Date.now() - S.earlyAt < 3500 && live && !ht) return;
      host('log:[미리 전환] 장면이 안 와서 되돌림'); S.earlyAt = 0;
    }
    var ph = !live ? '' : ht ? 'ht' : m.overview === 'True' && running ? 'between' : m.highlight === 'True' && m.overview !== 'True' && m.playing !== 'False' ? 'clip' : '';
    if ((ph === 'ht') !== (S.phase === 'ht') && ph !== '') { // half or full time, or the restart after it: Yagobi comes up again
      // winui-v1 ③: "이 경기 내내" stays; "전반/후반 끝까지" ends at the next whistle (asked at half time: at the one after the restart)
      if (S.holdTill === 'match') { }
      else if (S.holdTill === 'half' && ph !== 'ht' && S.holdAtHt) S.holdAtHt = false;
      else { S.hold = false; S.holdTill = ''; }
    }
    if (S.hold && S.holdTill && S.holdTill !== 'clip') { if (ph) { S.phase = ph; S.blankAt = 0; } S.popped = false; fmBtn(); ui(); return; } // a longer look at FM: clips come and go, 야고비 keeps out
    if ((ph === 'between' || ph === 'ht') && S.hold) { S.phase = ph; S.blankAt = 0; fmBtn(); ui(); return; } // the user is looking at FM
    if (ph !== S.phase) S.out = false;
    if (S.stay && (Date.now() - S.stay > 9000 && ph !== 'clip' || ph !== 'clip' && S.phase === 'clip')) S.stay = 0;   // "그대로 있기" covers one clip
    if (ph === 'clip' && S.phase !== 'clip') { S.wide = false; S.snap = snap(); try { Y.winUi && Y.winUi.soonOff(); } catch (e) { } }
    if ((ph === 'between' || ph === 'ht') && S.phase === 'clip' && !S.stayed && S.snap) { var sn = S.snap; S.snap = null; setTimeout(function () { try { var jl = justLine(sn); if (jl && S.popped && Y.winUi) Y.winUi.just(jl); } catch (e) { } }, 600); }
    if (ph !== 'clip') S.stayed = false;
    var alt = way() !== 'swap' && !apart();   // ways-v1: the layer stays up through the clip (beside FM, on a second monitor, nothing needs it)
    if (ph === 'between' || ph === 'ht' || ph === 'clip' && alt && !S.hold) { if (ph === 'clip') S.stayed = true; if (S.phase !== ph && !(alt && S.popped)) { win('layer:match'); S.popped = true; S.keepAt = Date.now(); } else if (!S.out && Date.now() - (S.keepAt || 0) > 1000) { S.keepAt = Date.now(); win('keep'); } }
    else if (ph === 'clip' && S.stay) { S.stayed = true; if (!S.out && Date.now() - (S.keepAt || 0) > 1000) { S.keepAt = Date.now(); win('keep'); } }   // the user chose to keep reading: 야고비 stays up for this clip
    else if (ph === 'clip') { S.hold = false; if (S.phase !== 'clip') { var ae = document.activeElement, typing = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable); win(typing ? 'off' : 'fm'); S.popped = false; } }
    else if ((S.phase === 'between' || S.phase === 'ht') && live) { // a blank moment (neither overview nor a clip): wait 1.2 s before Yagobi steps back
      if (!S.blankAt) S.blankAt = Date.now();
      if (Date.now() - S.blankAt < 1200) return;
      popOff();
    }
    else popOff();
    if (ph) S.blankAt = 0;
    S.phase = ph;
    fmBtn(); ui();
  }
  function onFlags(f) {
    if (isMini || isOverlayPage || !f || !S.live || !S.m) return;
    if (f.n != null && f.n === S.flN) return; S.flN = f.n;
    S.flAt = Date.now();
    function b(v) { return v === 1 ? 'True' : v === 0 ? 'False' : null; }
    var m = { time: f.t, overview: b(f.o), highlight: b(f.h), replay: b(f.r), playing: b(f.p), commentary: b(f.c), banner: b(f.b), cs: f.cs, ms: f.ms };
    if (m.time && m.time !== S.clk) { S.clk = m.time; S.clkAt = Date.now(); }
    // v5.18.8: the DLL's look ahead at FM's next 3D clip (ld: current slice, chosen clip start/end, pacer target).
    // Logged whenever the chosen clip changes, to measure how early a clip is known before FM shows it.
    var ld = f.ld; S.ld = ld || null;
    if (ld && cfg().pop && (ld.hs !== S.ldHs || ld.nx !== S.ldNx)) { S.ldHs = ld.hs; S.ldNx = ld.nx; host('log:[다음 장면] ' + (m.time || '') + ' cur ' + ld.cur + ' hs ' + ld.hs + ' he ' + ld.he + ' nx ' + ld.nx + ' (' + (ld.hs - ld.cur) + ' 남음)'); }
    swTick(m, S.live, 'q');
    earlyClip(ld);
  }
  // v5.18.8 (jacob: "동시에, 아니면 1초쯤 먼저"): FM's flag for a 3D clip comes only once the clip is on screen (and then
  // ~0.2 s late). The DLL's look ahead (ld) knows the next clip's start slice 3–5 s before; from how fast the slices run
  // between clips, FM comes to the front just as the clip begins (LEAD ms early, which covers the fade).
  var LEAD = 250;
  function earlyClip(ld) {
    var now = Date.now();
    if (!ld) return;
    if (S.rcs != null && ld.cur > S.rcs && now > S.rAt) { var r = (ld.cur - S.rcs) / ((now - S.rAt) / 1000); if (r > 20 && r < 3000) S.rate = S.rate ? S.rate * 0.6 + r * 0.4 : r; }
    S.rcs = ld.cur; S.rAt = now;
    if (!cfg().pop || S.hold || S.phase !== 'between' || !S.popped || !S.rate || way() !== 'swap') return;
    // v5.18.9: the pacer's target (nx) is no longer required (it can be gone or not yet set while the chosen clip is
    // already known), and every flag read re-plans one timer from the latest slice and speed, so a stalled flag stream
    // (the 75' clip of the 버밍엄 match) still switches on time.
    if (!(ld.hs > ld.cur && ld.hs < 2000000000 && ld.he >= ld.hs && (ld.nx === ld.hs || ld.nx <= 0)) || S.earlyHs === ld.hs) return;
    var eta = (ld.hs - ld.cur) / S.rate * 1000;
    if (eta > 3500) return;
    var ae = document.activeElement; if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return; // typing: the clip flag hands over as before
    clearTimeout(S.earlyT); var hs = ld.hs, rate = S.rate;
    // winui-v1 ②: a word before the screen changes (once per clip, only when there is at least a second to read it)
    if (S.soonHs !== hs && eta > 1000 && !S.stay) { S.soonHs = hs; try { if (Y.winUi) Y.winUi.soon(eta / 1000, function () { S.stay = Date.now(); host('log:[미리 알림] 그대로 있기 (이 장면은 야고비 그대로)'); }); } catch (e) { } }
    S.earlyT = setTimeout(function () {
      if (S.stay) return;
      if (S.phase !== 'between' || S.hold || !S.popped || S.earlyHs === hs) return;
      S.earlyHs = hs; S.snap = snap(); win('fm'); S.popped = false; S.phase = 'clip'; S.earlyAt = Date.now(); ui();
      host('log:[미리 전환] hs ' + hs + ' 예상 ' + Math.round(eta) + 'ms 속도 ' + Math.round(rate) + '/s'); fmBtn();
    }, Math.max(0, eta - LEAD));
  }

  // Called with each dashboard answer.
  // viz-v1 (🗺️ 경기 지도, mod-viz.js): only the main window adds up (the overlay window reads the same frames); loaded once frames arrive.
  function vizOn() { if (isOverlayPage) return false; if (Y.mods.viz) return true; if (!S.vizAsk && Y.loadMod) { S.vizAsk = 1; Y.loadMod('viz'); } return false; }
  function tick(d) {
    if (isMini) return;
    if (Y.mods.viz && !isOverlayPage) { var vm = d && d.liveMatch && d.liveMatch.match; if (!vm || vm.done) try { Y.mods.viz.end(d); } catch (e) { } }
    var lm = d && d.liveMatch, m = lm && lm.match;
    var live = !!(m && m.live && !m.done);
    var hl = live && m.highlight === 'True' && m.overview !== 'True';
    S.d = d; S.m = m || S.m;
    // v5.19.7: tell the DLL whether the window switch is on (only then does it read FM's scene flags 5 times a second
    // and the next-clip times); said again every 20 s, and at once when the setting changes.
    if (live && !isOverlayPage) { var swOn = !!cfg().pop; if (swOn !== S.swLast || Date.now() - (S.swSent || 0) > 20000) { S.swLast = swOn; S.swSent = Date.now(); try { fetch('/api/perf?sw=' + (swOn ? 1 : 0), { method: 'POST', cache: 'no-store' }).catch(function () { }); } catch (e) { } } }
    var was = S.hl;
    S.live = live;
    if (hl) { S.hl = true; S.hlOffAt = 0; }
    else if (S.hl) { if (!S.hlOffAt) S.hlOffAt = Date.now(); if (Date.now() - S.hlOffAt > 2500 || !live) S.hl = false; } // FM leaves the 3D scene for a moment between clips
    if (S.hl && !was) {
      if (cfg().auto && !S.open && !S.dismissed && !S.unavail && !S.off) openPitch('auto');
    }
    // v5.18.2 (jacob: "하이라이트 때는 야고비가 위로, 3D로 들어가면 FM이 위로"): the normal Yagobi window comes up over the
    // game while FM waits between clips, and goes back behind it as soon as a 3D clip plays. Keyboard focus stays in FM.
    // Only while the match clock runs: paused for tactics or a team talk, FM stays in front.
    if (m && m.time !== S.clk) { S.clk = m.time; S.clkAt = Date.now(); }
    // v5.18.6: while the fast flags come in (five a second, with /api/version), they alone drive the switch.
    if (Date.now() - (S.flAt || 0) > 1500 || (!live && S.wasLive)) swTick(m || (S.wasLive ? { done: true } : null), live, 'f');
    if (!S.hl && was) {
      S.dismissed = false;
      if (S.open && S.mode === 'auto') closePitch();
    }
    if (!live && S.open && S.mode === 'auto') closePitch();
    if (!live && !S.post && (S.hold || S.holdTill)) { S.hold = false; S.holdTill = ''; }
    ui();
    if (!live && !S.post) popOff();   // post-hold-v2: the full-time layer used to be taken down again by this very line, in the same tick that put it up
    if (!live) { S.frames = []; S.teams = null; S.range = null; }
    if (S.open) header();
    launcher();
    placeInline();
    if (!S.raf && S.live) S.raf = requestAnimationFrame(draw);
    pollLoop();
  }

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.open) closePitch(); });
  window.addEventListener('beforeunload', popOff);

  Y.mods.pitch = { hold: function (on) { if (!on) holdOff(); }, tick: tick, flags: onFlags, open: function () { openPitch('pin'); }, close: closePitch, state: S, cfg: cfg, setCfg: setCfg, _t: { ingest: ingest, sample: sample, cr: cr, byId: byId } }; // _t: for the smoothness test
})();
