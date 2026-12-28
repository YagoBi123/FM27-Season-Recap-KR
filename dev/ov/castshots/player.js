/* cast-shots-v1: the broadcast graphics as small films for the settings window (mod-ovstudio.js). Drawn by the code FM runs, with made-up names;
   made by dev/ov/castshots, never by hand. A film: w, h, n = which look at each tenth of a second, f = looks (index, -n = n more after it), s = shapes and words. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.ovshots) return;
  var D = JSON.parse(/*DATA*/), run = [];
  function rgb(n) { return '#' + ('00000' + n.toString(16)).slice(-6); }
  function draw(c, d, at) {
    var W = c.clientWidth || 300, H = c.clientHeight || 150, q = Math.min(2, window.devicePixelRatio || 1), g = c.getContext('2d'), z;
    if (c.width !== Math.round(W * q)) { c.width = Math.round(W * q); c.height = Math.round(H * q); }
    var wide = d.w > 1400 && d.h > 800; z = wide ? Math.max(W / d.w, H / d.h) : Math.min(W * .92 / d.w, H * .86 / d.h, .62);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(z * q, 0, 0, z * q, (W - d.w * z) / 2 * q, (H - d.h * z) / 2 * q);
    var look = d.f[d.n[Math.min(at, d.n.length - 1)]], last = 0;
    function one(s) {
      if (typeof s[0] === 'string') { g.globalAlpha = s[5]; g.fillStyle = rgb(s[6]); g.font = '700 ' + s[4] + 'px Pretendard,"Malgun Gothic",sans-serif'; g.textBaseline = 'middle'; g.textAlign = s[7] < 0 ? 'left' : s[7] > 0 ? 'right' : 'center'; g.fillText(s[0], s[7] < 0 ? s[1] : s[7] > 0 ? s[1] + s[3] : s[1] + s[3] / 2, s[2], s[3] + 2); return; }
      var x = s[3], y = s[4]; g.globalAlpha = s[1]; g.beginPath(); g.moveTo(x, y); for (var i = 5, m; i < s.length; i += 2) { m = s[i] === null; if (m) i++; x += s[i]; y += s[i + 1]; if (m) g.moveTo(x, y); else g.lineTo(x, y); }
      if (s[2] < 0) g.closePath(); if (s[2]) { g.strokeStyle = rgb(s[0]); g.lineWidth = Math.abs(s[2]); g.stroke(); } else { g.fillStyle = rgb(s[0]); g.fill('evenodd'); }
    }
    look.forEach(function (i) { if (i < 0) for (var k = 0; k < -i; k++) one(d.s[++last]); else one(d.s[last = i]); });
  }
  // every still picture in a part of the page: the look the graphic keeps
  function still(root) { [].forEach.call(root.querySelectorAll('canvas[data-shot]'), function (c) { var d = D[c.getAttribute('data-shot')]; if (d && !c.__on) draw(c, d, Math.min(d.n.length - 1, 36)); }); }
  function play(c) {
    var d = D[c.getAttribute('data-shot')], t0 = 0; if (!d) return; clearTimeout(c.__t); c.__on = 1; run = run.filter(function (x) { return x !== c && x.isConnected; }).concat(c);
    (function step(t) {
      if (!c.isConnected) return; t = performance.now(); t0 = t0 || t; var at = Math.floor((t - t0) / 100);
      if (at >= d.n.length + 4) { c.__on = 0; draw(c, d, Math.min(d.n.length - 1, 36)); return; }
      draw(c, d, at); c.__t = setTimeout(step, 100);
    })();
  }
  Y.mods.ovshots = { still: still, play: play, has: function (k) { return !!D[k]; } };
})();
