/* EF-7a · only requested from an open, post-match goal clip. No timers, fetch or match subscriptions. */
(function () {
  'use strict';
  var Y = window.YG;
  function metres(a, b) { return Math.hypot(105 * (a.x - b.x), 68 * (a.y - b.y)); }
  function player(f, p) { return f.p.find(function (q) { return q.n === p.n && q.k === p.k; }); }
  function touch(f) {
    var ball = { x: f.bx, y: f.by }, one = Infinity, two = Infinity, man;
    f.p.forEach(function (p) {
      var n = metres(ball, p);
      if (n < one) { two = one; one = n; man = p; }
      else if (n < two) two = n;
    });
    return one <= 2.2 && two - one > .25 && man.n > 0 ? man : null;
  }
  // A cut includes up to 1.5 s after the ball crossed the line. Ignore that tail.
  function transfer(fr, T) {
    var goal = -1, inside = false, prev, pair;
    fr.forEach(function (f, i) {
      var mouth = (f.bx <= .012 || f.bx >= .988) && f.by >= .4 && f.by <= .6;
      if (mouth && !inside) goal = i;
      inside = mouth;
    });
    if (goal < 2) return;
    for (var i = 0; i < goal; i++) {
      var f = fr[i], dt = fr[i + 1].t - f.t;
      if (dt <= 0 || dt > 1200) { prev = pair = null; continue; }
      var p = touch(f);
      if (!p) continue;
      if (p.k !== T.scorer) { prev = pair = null; continue; }
      if (prev && prev.p.n !== p.n) {
        var travel = f.t - fr[prev.i].t, dist = metres(prev.p, p);
        pair = travel <= 3500 && dist >= 3 && dist <= travel * .075 + 3 ?
          { a: prev.i, b: i, from: prev.p, to: p, dir: fr[goal].bx < .5 ? -1 : 1 } : null;
      }
      prev = { i: i, p: p };
    }
    return pair;
  }
  function tag(men, p) {
    var L = men.filter(function (m) { return m && +m.no === p.n; });
    if (L.length !== 1 || !L[0].name) return '';
    var m = L[0], n = String(Y.lastName ? Y.lastName(m.name) : m.name).trim();
    var role = String(m.roleShort || m.roleName || m.role || m.ipRole || '').trim();
    if (!/^(?:[A-Z]{1,6}|[가-힣 ]{1,12})$/.test(role)) role = '';
    return n && !/[?？]/.test(n) ? n + (role ? ' · ' + role : '') : '';
  }
  function prepare(C, T, x, r) {
    var v = T && transfer(C.fr, T), mm = String(x.min || '').match(/\d+(?:\s*\+\s*\d+)?/);
    if (!v || !mm) return null;
    var f = C.fr[v.a], from = v.from, to = v.to, run = [];
    for (var i = v.a; i <= v.b; i++) {
      var p = player(C.fr[i], to);
      if (!p || (run.length && metres(run[run.length - 1], p) > 9)) return null;
      run.push(p);
    }
    var home = x.side === 'h', men = (home ? r.hMen : r.aMen) || [];
    var ev = (r.ev || []).filter(function (e) {
      return e && (e.k === 'goal' || e.k === 'og') && !!e.home === home && Math.abs(e.t - parseInt(mm[0], 10)) <= 2;
    });
    if (ev.length === 1) {
      var e = ev[0], norm = function (s) { return Y.cleanName ? Y.cleanName(s) : s; };
      var wrong = function (n, q) {
        if (!n) return false;
        var matches = men.filter(function (m) { return m && m.no > 0 && norm(m.name) === norm(n); });
        return matches.length === 1 && +matches[0].no !== q.n;
      };
      if (e.k === 'og' || wrong(e.who, to) || wrong(e.ast, from)) return null;
    }
    var def = f.p.filter(function (p) { return p.k === T.conceder; });
    var nearest = def.reduce(function (d, p) { return Math.min(d, metres(p, to)); }, Infinity);
    def.sort(function (a, b) { return v.dir * (b.x - a.x); });
    var line = def.filter(function (p, i) { return def[1] && i < 5 && Math.abs(p.x - def[1].x) < .10; })
      .sort(function (a, b) { return a.y - b.y; });
    var scene = { from: from, to: to, run: run, nearest: nearest, line: line, all: f.p, team: T.scorer,
      names: [tag(men, from), tag(men, to)] };
    return { t: f.t, elapsed: 0, minute: mm[0], report: r, paint: function (g, ms) { paint(g, scene, ms); } };
  }
  function X(p) { return 30 + 990 * p.x; }
  function Z(p) { return 30 + 620 * p.y; }

  // Measure only once per clip. Reuse the same layout on the detached PNG canvas.
  function labels(g, s) {
    var css = window.getComputedStyle && window.getComputedStyle(document.body);
    var light = css && document.documentElement.dataset.theme === 'light';
    var size = Math.max(21, Math.ceil(11 * 1050 / (g.canvas && g.canvas.clientWidth || 1050)));
    var h = size + 16, out = { tags: [], font: '700 ' + size + 'px YgLatin,Pretendard,system-ui,sans-serif',
      bg: (css && css.getPropertyValue(light ? '--ink' : '--panel').trim()) || '#0d0f12',
      fg: (css && css.getPropertyValue(light ? '--panel' : '--ink').trim()) || '#eef1f4' };
    g.font = out.font;
    var players = [s.from, s.run[0]];
    players.forEach(function (p, i) {
      var text = s.names[i]; if (!text) return;
      var w = Math.min(320, Math.ceil(g.measureText(text).width)) + 26;
      var side = X(p) < X(players[1 - i]) ? -1 : 1;
      if (X(p) + side * (48 + w) < 12 || X(p) + side * (48 + w) > 1038) side *= -1;
      var elbow = X(p) + side * 48, left = Math.min(elbow, elbow + side * w);
      // Stay on the pitch and avoid covering another tag or the players.
      var best, score = Infinity;
      for (var j = 0; j < 6; j++) {
        var dir = j < 3 ? -1 : 1, y = Z(p) + dir * (64 + h / 2 + (j % 3) * (h + 14));
        if (y < h / 2 + 10 || y > 670 - h / 2) continue;
        var q = out.tags[0];
        if (q && Math.abs(y - q.y) < h + 8 && left < q.left + q.w + 8 && left + w + 8 > q.left) continue;
        var cost = 0;
        s.all.concat(s.to).forEach(function (v) {
          if (X(v) > left - 18 && X(v) < left + w + 18 && Math.abs(Z(v) - y) < h / 2 + 18)
            cost += v === s.to || players.indexOf(v) >= 0 ? 30 : 1;
        });
        if (cost >= score) continue;
        score = cost;
        best = { i: i, text: text, left: left, y: y, w: w, h: h, elbow: elbow,
          line: y - dir * (h / 2 + 4), x0: X(p) + side * (i ? 12 : 18), y0: Z(p) + dir * (i ? 16 : 24) };
        if (!cost) break;
      }
      if (best) out.tags.push(best);
    });
    return out;
  }
  function paint(g, s, ms) {
    var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(v, hi)); };
    var fade = function (start, span) { return clamp((ms - start) / span, 0, 1); };
    var a = s.from, b = s.to, r = s.run[0], gold = '#ffd167';
    function stroke(col, w) { g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
    function path(points) {
      g.beginPath(); points.forEach(function (p, i) { if (i) g.lineTo(X(p), Z(p)); else g.moveTo(X(p), Z(p)); });
    }
    function dot(p, radius, col) {
      g.beginPath(); g.arc(X(p), Z(p), radius, 0, 2 * Math.PI);
      if (col) { g.fillStyle = col; g.fill(); }
    }
    g.save();
    g.globalAlpha = fade(0, 400);
    g.fillStyle = 'rgba(7,10,13,.52)'; g.fillRect(0, 0, 1050, 680);
    g.globalAlpha = 1;
    g.lineJoin = g.lineCap = 'round';
    s.all.forEach(function (p) { dot(p, 9, p.k === s.team ? '#8aa799' : '#935e5b'); });
    if (isFinite(s.nearest)) {
      var rx = clamp(s.nearest * 8, 17, 96);
      g.save(); g.globalAlpha = fade(1000, 700); g.translate(X(b), Z(b)); g.scale(rx, rx * .64);
      var glow = g.createRadialGradient(0, 0, .1, 0, 0, 1);
      glow.addColorStop(0, 'rgba(255,209,101,.54)'); glow.addColorStop(1, 'rgba(255,209,101,.06)');
      g.fillStyle = glow; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.globalAlpha = fade(1700, 700);
    if (s.line.length > 1) { path(s.line); stroke('#f18f88', 2); s.line.forEach(function (p) { dot(p, 9, '#cb746f'); }); }
    g.globalAlpha = fade(400, 600); path(s.run); g.setLineDash([5, 8]); stroke(gold, 3); g.setLineDash([]);
    dot(b, 13); stroke('#fff', 2);
    var t = fade(2400, 600), angle = Math.atan2(Z(b) - Z(a), X(b) - X(a)), len = Math.hypot(X(b) - X(a), Z(b) - Z(a));
    if (t > 0) {
      g.save(); g.translate(X(a), Z(a)); g.rotate(angle); var tip = (len - 12) * (1 - Math.pow(1 - t, 2));
      g.beginPath(); g.moveTo(0, 0); g.lineTo(tip, 0); stroke('white', 5);
      g.beginPath(); g.moveTo(tip - 11, -7); g.lineTo(tip, 0); g.lineTo(tip - 11, 7); stroke('white', 4); g.restore();
    }
    g.globalAlpha = 1; dot(a, 23 + 7 * (1 - fade(0, 400))); stroke(gold, 5); dot(a, 13, '#fff'); dot(r, 13, '#fff');
    var plate = s.plate || (s.plate = labels(g, s));
    g.font = plate.font; g.textAlign = 'center'; g.textBaseline = 'middle';
    plate.tags.forEach(function (q) {
      var alpha = fade(q.i ? 2400 : 400, 600); if (!alpha) return;
      g.globalAlpha = alpha;
      g.beginPath(); g.moveTo(q.x0, q.y0); g.lineTo(q.elbow, q.line);
      g.lineTo(2 * q.left + q.w - q.elbow, q.line); stroke('rgba(255,255,255,.9)', 2);
      g.beginPath();
      if (g.roundRect) g.roundRect(q.left, q.y - q.h / 2, q.w, q.h, 5);
      else g.rect(q.left, q.y - q.h / 2, q.w, q.h);
      g.globalAlpha = alpha * .9; g.fillStyle = plate.bg; g.fill();
      g.globalAlpha = alpha; stroke('rgba(255,255,255,.22)', 1.5);
      g.fillStyle = plate.fg; g.fillText(q.text, q.left + q.w / 2, q.y, q.w - 26);
    });
    g.restore();
  }
  Y.mods.gcpass = { prepare: prepare };
})();
