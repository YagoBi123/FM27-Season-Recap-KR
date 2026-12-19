/* Auto-arrange the six match WebViews. The app owns all saved positions and all host messages.
   Keep the original place as the baseline; a temporary correction is never a new user preference. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || !Y.mods || Y.mods.autoarrange) return;
  var keys = { chat: 'overlay', pp: 'ovpp', gs: 'ovnote', goal: 'ovgoal', fj: 'ovfj', cap: 'ovcap' };
  var names = { overlay: 'chat', ppov: 'pp', pnote: 'gs', goalfx: 'goal', fjwin: 'fj', caption: 'cap' };
  var order = ['goal', 'fj', 'pp', 'chat', 'gs', 'cap'];

  function own(k) {
    try {
      var p = JSON.parse(localStorage.getItem('yagobi.' + keys[k]) || '{}');
      if (p.fx != null && p.fy != null && p.fx >= 0 && p.fx <= 1 && p.fy >= 0 && p.fy <= 1 &&
          (k !== 'chat' || p.place === 'free') && !p.pl && !p.at) return 2;
      return p.pl || p.at || p.place ? 1 : 0;
    } catch (e) { return 0; }
  }
  function rect(x, y, w, h) { return { x: Math.round(x), y: Math.round(y), w: w, h: h }; }
  function area(a, b, gap) {
    var x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + gap;
    var y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + gap;
    return x > 0 && y > 0 ? x * y : 0;
  }
  // Named anchors reproduce the app's placement conventions when the WebView cannot report screenX/Y.
  function anchor(place, b, W, H) {
    var a = place.split(':'), p = a[0], w = b.w, h = b.h, x = (W - w) / 2;
    var floor = Math.max(106, Math.round(H * 106 / 1080));
    if (p === 'free') return rect(W * +a[1], H * +a[2] - (b.above || 0), w, h);
    if (p === 'pinb' || p === 'pint') return rect(W * +a[1] - w, H * +a[2] - (p === 'pinb' ? h : 0), w, h);
    if (p === 'mid') return rect(x, H * 0.42 - h / 2, w, h);
    if (p === 'tc0') return rect(x, x < W * 0.25 ? floor : 6, w, h);
    if (p.charAt(1) === 'l') x = 16;
    if (p.charAt(1) === 'r') x = W - w - 16;
    var y = p.charAt(0) === 'b' ? Math.max(0, H * 0.77 - h) : 84;
    if (p === 'blu') y -= +a[1] / (b.dpr || 1);
    return rect(x, y, w, h);
  }
  function ideal(k, b, W, H, goal) {
    var p = { chat: 'br', pp: 'bl', gs: 'tc0', goal: 'mid', fj: 'mid', cap: 'tr' }[k];
    var r = anchor(p, b, W, H);
    if (k === 'fj' && goal) r.y = goal.y + goal.h + 12;
    return r;
  }
  function valid(r, W, H) { return r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H; }
  // Edge contacts span each free rectangle. Prefer a ten-pixel gutter, then a narrower one if space is tight.
  function relocate(k, b, locked, W, H) {
    var t = ideal(k, b, W, H, locked.goal), w = t.w, h = t.h, low = Math.ceil(Math.max(106, H * 106 / 1080));
    if (!valid(b, W, H)) { // A clipped free position first tries the nearest in-bounds point.
      t.x = Math.max(1, Math.min(b.x, W - w - 1));
      t.y = Math.max(1, Math.min(b.y, H - h - 1));
    }
    var xs = [t.x, 16, W - w - 16, (W - w) / 2, 1, W - w - 1, Math.ceil(W / 4) + 1];
    var ys = [t.y, low, H - h - 16, H - h - 1, 6, 0.77 * H - h], obs = Object.keys(locked).map(function (i) { return locked[i]; });
    obs.forEach(function (q) {
      [10, 2].forEach(function (gap) {
        xs.push(q.x - w - gap, q.x + q.w + gap);
        ys.push(q.y - h - gap, q.y + q.h + gap);
      });
    });
    var best = null, min = Infinity;
    xs.forEach(function (x) { ys.forEach(function (y) {
      var r = rect(x, y, w, h);
      if (!valid(r, W, H) || (r.y < low && (r.x < W / 4 || k !== 'gs' && k !== 'cap'))) return;
      var score = Math.abs(r.x - t.x) + Math.abs(r.y - t.y), hit = 0;
      for (var j = 0; j < obs.length; j++) {
        hit += area(r, obs[j], 1);
        if (area(r, obs[j], 10)) score += W + H;
      }
      if (k === 'fj' && locked.goal && H <= 720 && r.y < locked.goal.y + locked.goal.h) score += (W + H) * 8;
      if (hit && k === 'fj' && locked.goal && area(r, locked.goal, 1)) score += 1e11;
      score += hit * 1e5;
      if (score < min) { min = score; best = { box: r, hit: hit }; }
    }); });
    return best;
  }
  // At most six windows. Check the 64 possible sets of untouched rectangles, keeping every isolated
  // one and favouring the user's own coordinates. Consider another set if the first has no room.
  function plan(boxes, W, H) {
    var ids = order.filter(function (k) { return boxes[k]; }), n = ids.length, must = 0, out = 0;
    var conflicts = [], weight = [], rows = [], best = {}, loss = Infinity;
    ids.forEach(function (k, i) {
      var a = boxes[k], near = ideal(k, a, W, H), m = 0;
      ids.forEach(function (other, j) { if (i !== j && area(a, boxes[other], 0) && !(a.pref === 2 && boxes[other].pref === 2)) m |= 1 << j; });   /* aa-hand-v1 (jacob 12-18 '위치 옮겼는데 계속 오른쪽 위로 돌아가'): two windows the user dragged by hand may overlap; neither is pushed away */
      conflicts.push(m);
      if (!valid(a, W, H)) out |= 1 << i;
      else if (!m || a.pref === 2) must |= 1 << i;   /* aa-hand-v1: a hand-dragged window always keeps its spot; only default-placed ones make room */
      // Try moving transient notices before chat. Manual placements still win via must.
      weight.push((k === 'chat' ? 200000 : 0) + (a.pref === 2 ? 10000 : a.pref === 1 ? 1000 : 0) + 100 + n - i +
        (Math.abs(a.x - near.x) + Math.abs(a.y - near.y) < 5 ? 10 : 0) + (k === 'goal' && H <= 720 ? 100000 : 0));
    });
    for (var mask = 0; mask < (1 << n); mask++) {
      if ((mask & must) !== must || (mask & out)) continue;
      var points = 0;
      for (var i = 0; i < n; i++) if (mask & (1 << i)) {
        if (mask & conflicts[i]) { points = -1; break; }
        points += weight[i];
      }
      if (points >= 0) rows.push({ mask: mask, points: points });
    }
    rows.sort(function (a, b) { return b.points - a.points || a.mask - b.mask; });
    for (var j = 0; j < rows.length; j++) {
      var locked = {}, moved = {}, hits = 0;
      ids.forEach(function (k, i) { if (rows[j].mask & (1 << i)) locked[k] = boxes[k]; });
      ids.forEach(function (k) {
        if (locked[k]) return;
        var v = relocate(k, boxes[k], locked, W, H);
        if (!v) { locked[k] = boxes[k]; hits += 1e10; return; }
        moved[k] = locked[k] = v.box;
        hits += v.hit;
        if (k === 'goal' && locked.fj && H <= 720 && locked.fj.y < v.box.y + v.box.h) hits += 1e8;
      });
      if (hits < loss) { loss = hits; best = moved; }
      if (!hits) break;
    }
    return best;
  }

  // The sender publishes geometry only. No football data, position keys or polling of an API.
  function publisher(bus, kind, state, size) {
    var timer = 0, beat = 0, last = '', at = 0;
    function send(row) {
      var sig = JSON.stringify(row);
      if (last === sig && Date.now() - at < 1700) return;
      last = sig; at = Date.now();
      try { bus.postMessage(row); } catch (e) { }
    }
    function off() { clearTimeout(timer); clearInterval(beat); beat = timer = 0; send({ k: kind }); }
    function sample() {
      timer = 0;
      var s = size(), sc = window.screen;
      if (!state.ovMove && (!s || state.ovVis === false)) { off(); return; }
      if (!beat) beat = setInterval(sample, 2000);
      if (state.ovMove || /\bov-rsz(?:-[rb])?\b/.test(document.documentElement.className)) { send({ k: kind, drag: true }); return; }
      var z = +window.__ovZ || 1, W = sc.width, H = sc.height, left = sc.availLeft || 0, top = sc.availTop || 0;
      var x = window.screenX - left, y = window.screenY - top;
      var iw = window.innerWidth, ih = window.innerHeight;
      // OVW holds CSS dimensions before ovFitMsg's DPI conversion. Prefer the actual client after resize.
      var w = iw > 20 && (iw !== s.iw || Math.abs(iw - s.w) < 5) ? iw : s.w;
      var h = ih > 12 && (ih !== s.ih || Math.abs(ih - s.h) < 5) ? ih : s.h;
      var b = { k: kind, W: W, H: H, left: left, top: top, w: Math.ceil(w * z), h: Math.ceil(h * z), dpr: (window.devicePixelRatio || 1) / z };
      if (kind === 'chat') b.above = Math.round((+String(state.ovAboveSent || '').split(':')[2] || 0) * z);
      if ((x || y) && x >= 0 && y >= 0 && x < W && y < H) { b.x = x; b.y = y; }
      send(b);
    }
    function soon() { if (!timer) timer = setTimeout(sample, 36); }
    function route(text) {
      if (text === 'ov:hide' || (text === 'ov:vis' && state.ovVis === false)) off();
      else if (text === 'ov:moving') sample();
      else if (/^ov:(show:|above:|movedone|vis|zoom:)/.test(text)) soon();
      return text;
    }
    bus.onmessage = function (e) { if (e.data && (e.data.ask === '*' || e.data.ask === kind)) { last = ''; soon(); } };
    window.addEventListener('resize', soon);
    window.addEventListener('pagehide', off);
    window.addEventListener('pageshow', soon);
    soon();
    return route;
  }

  function coordinator(bus, state, initial, refresh) {
    var wanted = {}, current = {}, peers = {}, bases = {}, since = {}, timer = 0, expire = 0, chatWait;
    function soon() { if (!timer) timer = setTimeout(run, 38); }
    function probe(k) { try { bus.postMessage({ ask: k }); } catch (e) { } }
    function route(text) {
      var m = /^(overlay|ppov|pnote|goalfx|fjwin|caption):(on|off|place)(?::(.+))?$/.exec(text);
      if (!m) return text;
      var k = names[m[1]], place = m[3];
      if (k === 'chat' && (m[2] === 'off' || m[2] === 'on' && wanted[k] !== place)) chatWait = null;
      if (m[2] === 'off') {
        delete wanted[k]; delete current[k]; delete peers[k]; delete bases[k]; soon();
      } else if (m[2] === 'on' && wanted[k] !== place) {
        wanted[k] = place; since[k] = Date.now(); delete current[k]; delete bases[k]; delete peers[k];
        probe(k); soon();
      }
      return current[k] && wanted[k] === place ? m[1] + ':' + m[2] + ':' + current[k] : text;
    }
    function run() {
      timer = 0;
      var now = Date.now(), groups = {}, changed = {}, drag = false, stale = Infinity;
      order.forEach(function (k) {
        var p = peers[k];
        if (!wanted[k] || !p) return;
        if (now - p.at >= 6500) { delete peers[k]; return; }
        stale = Math.min(stale, 6500 - (now - p.at));
        if (p.drag) { drag = true; return; }
        var id = [p.left, p.top, p.W, p.H].join('/');
        var g = groups[id] || (groups[id] = { W: p.W, H: p.H, boxes: {} });
        var tag = [id, wanted[k], p.w, p.h, p.above, p.dpr].join('|');
        // Ignore measurements of our own displaced window; otherwise two windows oscillate.
        if (!current[k] && p.x != null && p.at >= since[k]) bases[k] = { tag: tag, x: p.x, y: p.y };
        var b = bases[k], r = b && b.tag === tag ? rect(b.x, b.y, p.w, p.h) : anchor(wanted[k], p, p.W, p.H);
        r.pref = own(k);
        g.boxes[k] = r;
      });
      clearTimeout(expire);
      if (stale !== Infinity) expire = setTimeout(soon, stale + 1);
      if (!peers.chat || drag || state.ovMove || state.fails) chatWait = null;
      if (drag || state.ovMove || state.fails) return;
      Object.keys(groups).forEach(function (id) {
        var g = groups[id], moves = plan(g.boxes, g.W, g.H);
        Object.keys(g.boxes).forEach(function (k) {
          var r = moves[k], next = r ? 'free:' + (r.x / g.W).toFixed(4) + ':' + ((r.y + (peers[k].above || 0)) / g.H).toFixed(4) : '';
          if (k === 'chat') {
            // Use peer reports, not a new clock. Debounce both displacement and restoration.
            var b = g.boxes.chat;
            if (b.pref === 2 || !valid(b, g.W, g.H) || (current.chat || '') === next) chatWait = null;
            else {
              if (!chatWait || chatWait.id !== id || chatWait.next !== next) chatWait = { id: id, next: next, at: now };
              if (now - chatWait.at < 2000) return;
              chatWait = null;
            }
          }
          if ((current[k] || '') === next) return;
          current[k] = next; changed[k] = true; since[k] = now + 120;
        });
      });
      if (Object.keys(changed).length) refresh(changed);
    }
    bus.onmessage = function (e) {
      var p = e.data;
      if (!p || order.indexOf(p.k) < 0 || !wanted[p.k]) return;
      if (p.drag || (p.W > 0 && p.H > 0 && p.w > 0 && p.h > 0)) {
        p.at = Date.now(); peers[p.k] = p;
      } else delete peers[p.k];
      soon();
    };
    initial.forEach(function (s) { if (s) route(s); });
    window.addEventListener('resize', function () { if (Object.keys(wanted).length) probe('*'); });
    return route;
  }

  function connect(kind, state, size, initial, refresh) {
    var bus;
    try { bus = new window.BroadcastChannel('yagobi.autoarrange.v1'); }
    catch (e) { return function (text) { return text; }; }
    return kind ? publisher(bus, kind, state, size) : coordinator(bus, state, initial, refresh);
  }
  Y.mods.autoarrange = { connect: connect, plan: plan, anchor: anchor };
})();
