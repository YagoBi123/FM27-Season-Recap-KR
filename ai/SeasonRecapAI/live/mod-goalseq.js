/* The only scheduled beat here is chat. GOAL and card timestamps are read-only. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || !Y.mods || Y.mods.goalseq) return;
  var STEP = 400, PREFIX = 'yagobi.goalseq.', pending = null;

  function read(part, p, now) {
    try {
      var v = JSON.parse(localStorage.getItem(PREFIX + part));
      if (v && v.key === p.key && Number.isFinite(v.at) && v.at <= now &&
          v.at >= p.start - 2400 && now - v.at < 8000) return v;
    } catch (e) { }
    return null;
  }
  function finish(p, fire, cancel) {
    clearTimeout(p.timer);
    pending = null;
    var ready = [], q = p.room.q;
    p.lines.forEach(function (j, i) {
      var index = q.indexOf(j);
      if (index < 0) return;
      if (cancel) { q.splice(index, 1); return; }
      j.at = p.times[i];
      ready.push(j);
    });
    q.sort(function (a, b) { return a.at - b.at; });
    if (fire && ready.length && p.send(ready)) {
      try { localStorage.setItem(PREFIX + 'chat', JSON.stringify({ key: p.key, at: Date.now() })); } catch (e) { }
      window.dispatchEvent(new Event('yagobi-goal-line'));
    }
  }
  function check() {
    var p = pending;
    if (!p) return;
    clearTimeout(p.timer);
    var now = Date.now(), g = read('goal', p, now), c = read('card', p, now);
    if (p.room.over || p.room.so || (g && g.cancel && g.at >= p.start))
      return finish(p, false, true);
    if (now - p.start > 6000 || now < p.start || !Y.goalSeqOn() ||
        (Y.ovAllows && !Y.ovAllows('chat'))) return finish(p, false, false);
    // A corrected score can recur after VAR. An older mount is not proof that
    // this scorer rendered. The two views can also poll in reverse order.
    if (g && g.cancel) g = null;
    if (g && g.after && c && c.at < g.after) c = null;
    var t = p.start + 2200;
    if (g) {
      t = g.at + 2 * STEP;
      if (g.card) t = c ? Math.max(t, c.at + STEP) : g.at + 3000;
    }
    if (now < t) { p.timer = setTimeout(check, t - now); return; }
    finish(p, true, false);
  }
  window.addEventListener('storage', function (e) {
    if (pending && (e.key === PREFIX + 'goal' || e.key === PREFIX + 'card' ||
        e.key === 'yagobi.overlay' || e.key === 'yagobi.ovmode' || e.key === 'yagobi.infm.pcs')) check();
  });

  function reaction(room, x, home, start, send) {
    var goals = x.sc.split('-'), key = JSON.stringify([room.id, +goals[home ? 0 : 1], +goals[home ? 1 : 0]]);
    if (pending && pending.x === x) return;
    if (pending) finish(pending, false, true);
    var lines = room.q.filter(function (j) {
      return j.x === x && j.sit === 'goal' && j.who && !j.who.staff && !j.book &&
             !j.don && !j.sys && !j.staff && !j.gift && !j.subMsg && !j.pga;
    });
    if (!lines.length) return;
    // Keep candidates in the usual queue so that normal VAR removal still wins.
    var times = lines.map(function (j) { var at = j.at; j.at = Math.max(at, start + 6000); return at; });
    room.q.sort(function (a, b) { return a.at - b.at; });
    pending = { room: room, key: key, x: x, lines: lines, times: times, start: start, send: send };
    check();
  }
  // The compact layout uses host fractions of the display. Retain hand-placed windows
  // when the scorer is already below the effect. No writes to any layout preference.
  function slots(W, H, size, base, goal, card, zoom) {
    if (!(W > 0 && H > 0 && H <= 720)) return null;
    var bound = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
    function z(v, d) { return v >= 0.6 && v <= 2 ? +v : d; }
    function free(p) { return p && p.fx >= 0 && p.fx <= 1 && p.fy >= 0 && p.fy <= 1; }
    function place(x, y) { return 'free:' + (x / W).toFixed(4) + ':' + (y / H).toFixed(4); }
    var zg = z(zoom.goal, base ? Math.max(0.8, Math.min(1.6, W * 0.30 / 500)) :
      Math.max(0.6, Math.min(2, W * 0.4 / 900, (H * 0.77 - 84) / 412)));
    var zc = z(zoom.fj, 1) * bound(W / 1920, 0.8, 1.4);
    var gw = Math.ceil(size[0] * zg), gh = Math.ceil(size[1] * zg);
    var cw = Math.ceil(500 * zc), ch = Math.ceil(128 * zc), gap = 16;
    var gx = free(goal) ? goal.fx * W : goal.pl === 'tl' ? 16 : (W - gw) / 2;
    var gy = free(goal) ? goal.fy * H : goal.pl === 'tl' ? 106 : H * 0.42 - gh / 2;
    gy = bound(gy, 106, H - gh - ch - gap - 8);
    gx = bound(gx, 0, W - gw);
    var y = Math.ceil(gy + gh + gap), x = gx + (gw - cw) / 2;
    if (free(card) && card.fy * H >= y && card.fy * H + ch <= H && card.fx * W + cw <= W) {
      y = card.fy * H; x = card.fx * W;
    }
    return { goal: place(gx, gy), card: place(bound(x, 0, W - cw), bound(y, 106, H - ch)),
      fits: 106 + gh + gap + ch <= H };
  }
  Y.mods.goalseq = { reaction: reaction, slots: slots };
})();
