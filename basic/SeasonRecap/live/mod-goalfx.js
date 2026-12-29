/* goalfx-v1 (jacob 12-22 "goal 애니메이션 … 코인샵에서 팔게" + "애니메이션도 다 넣자"): plays a worn centre goal scene in the coin shop.
   The art is the same pack FM draws from (/goalfx-<id>.bin, embedded once in the DLL). ReportPanel.InFmGoalFx.cs + GoalFxArt.cs are the
   other half: a change in the pack format or in pose() belongs in both. Nothing runs until a preview asks for it. */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {}; Y.mods = Y.mods || {};
  var OX = 20, OY = 143, W = 1240, H = 300, packs = {}, fonts = {};
  var BARS = 'nova roar road isle facup lcup shield liga copa sce seri coppa sci bund pokal dsc'.split(' ');   // same list as GoalBar.Ids
  var KIND = { goal: 0, special: 1, calm: 2 };
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(e, p) {
    if (e === 'o') return 1 - Math.pow(1 - p, 3);
    if (e === 'i') return p * p * p;
    if (e === 'b') { p -= 1; return 1 + 2.7 * p * p * p + 1.7 * p * p; }
    if (e === 'q') return p < 1 ? Math.floor(p * 8) / 8 : 1;
    return p;
  }
  // One pose out of the node's tracks. i = place in its group, n = group size.
  function pose(node, i, n, t) {
    var r = { x: 0, y: 0, sx: 1, sy: 1, r: 0, o: 1, w: 1 }, tr = node.tr || [], alt = node.alt;
    if (alt) { r.r += (i % 2 ? 1 : -1) * alt[0]; r.y += (i % 2 ? 1 : -1) * alt[1]; }
    if (node.q) t = Math.floor(t * node.q + 1e-4) / node.q;
    for (var a = 0; a < tr.length; a++) {
      var k = tr[a], st = n > 5 ? k[2] * 4 / (n - 1) : k[2], at = k[1] + st * i, d = k[3], v = k[5] || {}, p, m;
      if (k[0] === 'fly') {
        m = t - at; if (m <= 0) continue;
        r.x += v.x * m; r.y += v.y * m + v.g * m * m; r.r += v.r * m; r.o *= clamp((d - m) / (d * .3)); continue;
      }
      p = clamp((t - at) / d);
      if (k[0] === 'kick') { m = p > 0 && p < 1 ? Math.sin(p * Math.PI) * (1 - p) : 0; }
      else if (k[0] === 'beat') { m = p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0; }
      else if (k[0] === 'shake') { m = p > 0 && p < 1 ? Math.sin(p * 27) * (1 - p) : 0; }
      else if (k[0] === 'wipe') { r.w = Math.min(r.w, ease(k[4], p)); if (p <= 0) r.o = 0; continue; }
      else if (k[0] === 'drain') { r.w = Math.min(r.w, 1 - ease(k[4], p)); continue; }
      else if (k[0] === 'out') { m = ease(k[4], p); if (v.o != null) { r.o *= 1 - m * (1 - v.o); } }
      else { m = 1 - ease(k[4], p); if (p <= 0) r.o = 0; else if (v.o != null) r.o *= 1 - (1 - v.o) * (1 - clamp(p * 2)); }
      if (v.x) r.x += v.x * m; if (v.y) r.y += v.y * m; if (v.r) r.r += v.r * m;
      if (v.s) { r.sx *= 1 + v.s * m; r.sy *= 1 + v.s * m; }
      if (v.sx) r.sx *= 1 + v.sx * m; if (v.sy) r.sy *= 1 + v.sy * m;
    }
    return r;
  }

  // When the last part has come to rest. Nothing is redrawn after that until the scene leaves.
  function settle(spec, list) {
    var end = spec.num.roll[0] + spec.num.roll[1];
    function look(tr, i, n) { (tr || []).forEach(function (k) { end = Math.max(end, k[1] + (n > 5 ? k[2] * 4 / (n - 1) : k[2]) * i + k[3]); }); }
    look(spec.stage, 0, 1); list.forEach(function (e) { look(e.node.tr, e.i, e.n); if (e.node.flap) end = Math.max(end, e.node.flap[1] + e.i * .13); });
    return end + .05;
  }

  function fetchRaw(name) {
    return fetch('/goalfx-' + name + '.bin').then(function (r) {
      if (!r.ok) throw new Error('goalfx ' + name);
      return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    });
  }
  // 'GX1' + json length + json, then palette rows (r g b a w1 w2), then every sprite's index bytes in json order.
  function parsePack(buf) {
    var b = new Uint8Array(buf), len = b[3] | b[4] << 8 | b[5] << 16, spec = JSON.parse(new TextDecoder().decode(b.subarray(6, 6 + len)));
    var at = 6 + len, n = b[at++] + 1; spec.pal6 = b.subarray(at, at + n * 6); at += n * 6;
    spec.art = {}; spec.sprites.forEach(function (s) { spec.art[s[0]] = { w: s[1], h: s[2], px: b.subarray(at, at + s[1] * s[2]) }; at += s[1] * s[2]; });
    return spec;
  }
  // 'GF1' + count, then code(2) em(1) adv(2) ox(2) top(2) w(2) h(2) per glyph, then 4 bit coverage, each glyph on its own byte.
  function parseFont(buf) {
    var b = new Uint8Array(buf), n = b[3] | b[4] << 8, map = {}, at = 5 + n * 13, s16 = function (i) { var v = b[i] | b[i + 1] << 8; return v > 32767 ? v - 65536 : v; };
    for (var i = 0; i < n; i++) {
      var p = 5 + i * 13, g = { em: b[p + 2], adv: s16(p + 3), ox: s16(p + 5), top: s16(p + 7), w: s16(p + 9), h: s16(p + 11), at: at };
      at += Math.ceil(g.w * g.h / 2); map[String.fromCharCode(b[p] | b[p + 1] << 8)] = g;
    }
    return { b: b, map: map };
  }
  function load(id) {
    return packs[id] || (packs[id] = fetchRaw(id).then(function (buf) {
      var spec = parsePack(buf);
      return Promise.all(spec.fonts.map(function (f) { return fonts[f] || (fonts[f] = fetchRaw('font-' + f).then(parseFont)); }))
        .then(function (list) { spec.font = {}; spec.fonts.forEach(function (f, i) { spec.font[f] = list[i]; }); return spec; });
    }).catch(function (e) { delete packs[id]; throw e; }));
  }

  function rgb(hex) { var n = parseInt(String(hex).replace('#', ''), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function named(spec, c, kind, tint) {
    if (Array.isArray(c)) c = c[kind];
    if (c === 'C') return tint[0]; if (c === 'D') return tint[1];
    return rgb(c);
  }
  function tints(spec, kind, club, second) { return spec.tint[kind].map(function (c, i) { return c === 'C' ? club : c === 'D' ? second : c === 'E' ? club.map(function (v) { return v * .46; }) : rgb(c); }); }
  function pixels(spec, name, tint) {
    var a = spec.art[name], out = new Uint8ClampedArray(a.w * a.h * 4), P = spec.pal6;
    for (var i = 0; i < a.px.length; i++) {
      var p = a.px[i] * 6; if (!P[p + 3]) continue;
      for (var k = 0; k < 3; k++) out[i * 4 + k] = P[p + k] + (tint[0][k] * P[p + 4] + tint[1][k] * P[p + 5]) / 255;
      out[i * 4 + 3] = P[p + 3];
    }
    return { w: a.w, h: a.h, px: out };
  }

  // ---- letters ----
  function sample(f, g, x, y) {
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    function at(u, v) { if (u < 0 || v < 0 || u >= g.w || v >= g.h) return 0; var i = v * g.w + u, b = f.b[g.at + (i >> 1)]; return ((i & 1) ? b & 15 : b >> 4) / 15; }
    return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
  }
  function glyph(spec, face, c) { var f = spec.font[c.charCodeAt(0) > 0x1100 ? face.fh : face.fl]; return f.map[c] && { f: f, g: f.map[c] }; }
  // Ink boxes of a line in units of one em, then fitted into the box.
  function line(spec, face, text, maxW, maxH) {
    var x = 0, up = 0, low = 0, list = [], sk = face.skew || 0, left = null, right = 0;
    for (var i = 0; i < text.length; i++) {
      var q = glyph(spec, face, text[i]); if (!q) { list.push(null); x += .3; continue; }
      var g = q.g, e = g.em, l = { f: q.f, g: g, x: x + g.ox / e, top: g.top / e, w: g.w / e, h: g.h / e };
      l.x0 = l.x - sk * Math.max(0, l.h - l.top); l.x1 = l.x + l.w + sk * Math.max(0, l.top);
      if (left === null) left = l.x0; right = Math.max(right, l.x1); up = Math.max(up, l.top); low = Math.max(low, l.h - l.top);
      list.push(l); x += g.adv / e + (face.gap || 0);
    }
    var s = Math.min(maxW / (right - left), maxH / (up + low));
    return { s: s, w: (right - left) * s, h: (up + low) * s, left: left, up: up, low: low, list: list };
  }
  function distance(a, w, h) {   // squared distance to the nearest inked pixel, two passes of the exact 1-D transform
    var INF = 1e9, d = new Float32Array(w * h), n = Math.max(w, h), v = new Int32Array(n), z = new Float32Array(n + 1), f = new Float32Array(n), i, x, y;
    for (i = 0; i < d.length; i++) d[i] = a[i] > .5 ? 0 : INF;
    function pass(o, st, m) {
      var k = 0, q, s; for (q = 0; q < m; q++) f[q] = d[o + q * st];
      v[0] = 0; z[0] = -INF; z[1] = INF;
      for (q = 1; q < m; q++) { s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
      for (k = 0, q = 0; q < m; q++) { while (z[k + 1] < q) k++; d[o + q * st] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
    }
    for (x = 0; x < w; x++) pass(x, w, h);
    for (y = 0; y < h; y++) pass(y * w, 1, w);
    return d;
  }
  // Paints one run of letters with the style's layers. Returns pixels with `pad` empty units around the ink.
  function paint(spec, ops, L, from, to, kind, tint, q, skew, pix) {
    var pad = spec.pad, l0 = 1e9, l1 = -1e9, i, x, y, k;
    for (i = from; i < to; i++) if (L.list[i]) { l0 = Math.min(l0, L.list[i].x0); l1 = Math.max(l1, L.list[i].x1); }
    if (l1 < l0) return null;
    var S = L.s * q, w = Math.ceil((l1 - l0) * S + pad * 2 * q) + 1, h = Math.ceil(L.h * q + pad * 2 * q) + 1, a = new Float32Array(w * h), P = pad * q;
    for (i = from; i < to; i++) {
      var l = L.list[i]; if (!l) continue;
      var g = l.g, gs = S / g.em, base = P + L.up * S;
      for (y = Math.max(0, Math.floor(base - l.top * S) - 1); y < Math.min(h, base + (l.h - l.top) * S + 2); y++) {
        var yy = y + .5, off = P + (l.x - l0) * S + skew * (base - yy);
        for (x = Math.max(0, Math.floor(off) - 1); x < Math.min(w, off + l.w * S + 2); x++) {
          var c = sample(l.f, g, (x + .5 - off) / gs - .5, (yy - base + l.top * S) / gs - .5);
          c = clamp((c - .5) * Math.max(1, .8 + .6 * gs) + .5); if (c > a[y * w + x]) a[y * w + x] = c;
        }
      }
    }
    if (pix) {   // big square pixels
      var cell = L.h * q / pix, b = new Float32Array(w * h);
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        var u = Math.floor((x - P) / cell), v = Math.floor((y - P) / cell), X = Math.round(P + (u + .5) * cell), Q = Math.round(P + (v + .5) * cell);
        if (X >= 0 && Q >= 0 && X < w && Q < h) b[y * w + x] = a[Q * w + X] > .45 ? 1 : 0;
      }
      a = b;
    }
    var out = new Float32Array(w * h * 4), dist = null, cover;
    function over(i, col, al) { var o = i * 4, was = out[o + 3], sum = al + was * (1 - al); if (al <= 0) return; for (var k = 0; k < 3; k++) out[o + k] = (col[k] * al + out[o + k] * was * (1 - al)) / sum; out[o + 3] = sum; }
    function grown(x, y, gr) { if (x < 0 || y < 0 || x >= w || y >= h) return 0; var i = y * w + x; if (!gr) return a[i]; return Math.max(a[i], clamp(gr * q + .5 - Math.sqrt(dist[i]))); }
    ops.forEach(function (op) {   // [grow, dx, dy, colour, alpha, extrude steps]  or  [grow, 0, 0, {t: tile, m: multiply colour}]  or  {g: [top, mid, low]}
      var gr = op[0], col = op[3], al = op[4] == null ? 1 : op[4], steps = op[5] || 0, dx = Math.round(op[1] * q), dy = Math.round(op[2] * q);
      if (gr && !dist) dist = distance(a, w, h);
      var tile = null, mul = null, grad = null, flat = null;
      if (col && col.t) { tile = pixels(spec, Array.isArray(col.t) ? col.t[kind] : col.t, tint); if (col.m) mul = named(spec, col.m, kind, tint); }
      else if (col && col.g) grad = col.g.map(function (c) { return named(spec, c, kind, tint); }); else flat = named(spec, col, kind, tint);
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        cover = steps ? 0 : grown(x - dx, y - dy, gr);
        for (k = 1; k <= steps && cover < 1; k++) cover = Math.max(cover, grown(x - Math.round(op[1] * q * k / steps), y - Math.round(op[2] * q * k / steps), gr));
        if (cover <= 0) continue;
        var c = flat, ca = cover * al;
        if (grad) { var v = (y - P) / (L.h * q); c = grad[v < .36 ? 0 : v < .68 ? 1 : 2]; }
        if (tile) { var j = ((Math.floor(y / q) % tile.h) * tile.w + Math.floor(x / q) % tile.w) * 4; c = [tile.px[j], tile.px[j + 1], tile.px[j + 2]]; ca *= tile.px[j + 3] / 255; if (mul) c = [c[0] * mul[0] / 255, c[1] * mul[1] / 255, c[2] * mul[2] / 255]; }
        over(y * w + x, c, ca);
      }
    });
    var px = new Uint8ClampedArray(w * h * 4);
    for (i = 0; i < w * h; i++) { if (!out[i * 4 + 3]) continue; for (k = 0; k < 3; k++) px[i * 4 + k] = out[i * 4 + k] + .5; px[i * 4 + 3] = out[i * 4 + 3] * 255 + .5; }
    return { w: w, h: h, px: px, x: (l0 - L.left) * L.s - pad, uw: w / q, uh: h / q };
  }

  // Everything the scene shows, placed. o: {kind, word, home, away, oldHome, oldAway, marks, club, second, minute, crest:[img,img]}
  function stage(spec, o, q) {
    var kind = KIND[o.kind] || 0, T = tints(spec, kind, o.club, o.second), out = [], word = spec.word, C = {}, hot = o.home !== o.oldHome ? 0 : 1;
    function bmp(p) { if (!p) return null; var c = document.createElement('canvas'); c.width = p.w; c.height = p.h; c.getContext('2d').putImageData(new ImageData(p.px, p.w, p.h), 0, 0); return c; }
    function art(name) { return C[name] || (C[name] = bmp(pixels(spec, name, T))); }
    function push(node, i, n, x, y, w, h, img, more) { out.push(Object.assign({ node: node, i: i, n: n, x: x, y: y, w: w, h: h, img: img }, more || {})); }
    var hangul = o.word.length > 1 && o.word.charCodeAt(o.word.length - 2) > 0x1100;
    var face = Object.assign({}, word, { gap: hangul ? word.gh || 0 : word.gap || 0 });
    var mh = word.h * (kind === 2 ? .8 : 1), L = line(spec, face, o.word, word.w, mh);
    spec.nodes.forEach(function (node) {
      if (node.only && node.only.indexOf(kind) < 0 || node.lang && node.lang !== (o.en ? 'en' : 'ko')) return;
      var a, i, n = o.word.length, name = Array.isArray(node.n) ? node.n[kind] : node.n;
      if (node.k === 's') { if (node.side != null) name = node.n[(node.side === hot) ? 0 : 1]; if (!name) return; push(node, 0, 1, node.x, node.y, node.w || spec.art[name].w, node.h || spec.art[name].h, art(name)); }
      else if (node.k === 'word') {
        if (node.cells) {
          var cw = Math.min(node.cells.max, (node.cells.w - 8 * (n - 1)) / n), x0 = node.cells.x + (node.cells.w - (cw + 8) * n + 8) / 2, S = line(spec, face, o.word, 1e6, mh).s;
          var one = o.word.split('').map(function (c) { return c === ' ' ? null : line(spec, face, c, cw - 12, mh); });
          for (i = 0; i < n; i++) push({ k: 's', tr: node.cells.tr }, i, n, x0 + i * (cw + 8), node.y - node.cells.h / 2, cw, node.cells.h, art('cell'));
          one.forEach(function (l) { if (l) S = Math.min(S, l.s); });   // one size for the whole word
          for (i = 0; i < n; i++) if (one[i]) { L.s = S; L.h = (L.up + L.low) * S; a = paint(spec, word.ops, L, i, i + 1, kind, T, q, word.skew || 0); push(node, i, n, x0 + i * (cw + 8) + cw / 2 - a.uw / 2, node.y - a.uh / 2, a.uw, a.uh, bmp(a)); }
          return;
        }
        var px = word.x + (word.w - L.w) / 2, py = word.y - L.h / 2;
        if (word.floor) py = word.floor - L.h;
        if (node.whole) { a = paint(spec, word.ops, L, 0, n, kind, T, q, word.skew || 0, word.pix && word.pix[hangul ? 1 : 0]); push(node, 0, 1, px + a.x, py - spec.pad, a.uw, a.uh, bmp(a)); return; }
        var made = []; for (i = 0; i < n; i++) if (L.list[i]) { a = paint(spec, word.ops, L, i, i + 1, kind, T, q, word.skew || 0, word.pix && word.pix[hangul ? 1 : 0]); made.push([i, a]); }
        if (node.rev) made.reverse();
        made.forEach(function (m) {
          push(node, m[0], n, px + m[1].x, py - spec.pad, m[1].uw, m[1].uh, bmp(m[1]));
        });
        if (node.shadow) made.forEach(function (m) { out.splice(0, 0, { node: { k: 's', tr: node.shadow }, i: m[0], n: n, x: px + m[1].x + spec.pad, y: word.floor - 9, w: m[1].uw - spec.pad * 2 + 24, h: 30, img: art('shadow') }); });
      }
      else if (node.k === 'num') {
        var to = node.side ? o.away : o.home, was = node.side ? o.oldAway : o.oldHome, on = to !== was;
        [was, to].forEach(function (v, j) {
          if (!on && !j) return;
          var sp = spec.num, t = String(v), l = line(spec, Object.assign({}, sp, { gap: 0 }), t, sp.w || 92, 1e6), cap = line(spec, Object.assign({}, sp, { gap: 0 }), '0', 1e6, sp.h); l.s = Math.min(l.s, cap.s); l.h = (l.up + 0) * l.s; l.w = 0;
          var lo = 1e9, hi = -1e9; l.list.forEach(function (g) { lo = Math.min(lo, g.x0); hi = Math.max(hi, g.x1); }); l.h = cap.h * l.s / cap.s;
          a = paint(spec, on ? sp.hot : sp.dim, l, 0, t.length, kind, T, q, sp.skew || 0, sp.pix);
          push(node, 0, 1, node.x - a.uw / 2, node.y - a.uh / 2, a.uw, a.uh, bmp(a), { num: on ? j ? 'to' : 'from' : '', box: node.box || sp.h * 1.15 });
        });
      }
      else if (node.k === 'crest') push(node, 0, 1, node.x - node.d / 2, node.y - node.d / 2, node.d, node.d, o.crest && o.crest[node.side === 2 ? hot : node.side]);
      else if (node.k === 'mark') (o.marks || []).slice(-3).forEach(function (m, i) {
        push({ k: 's', tr: node.tr, q: node.q }, i, 3, node.x + i * node.step, node.y, spec.art[name].w, spec.art[name].h, art(name), { label: m + '′', lx: node.tx, ls: node.fs * (m.length > 4 ? .62 : m.length > 3 ? .74 : 1), lc: named(spec, node.c, kind, T) });
      });
      else if (node.k === 'text') push(node, 0, 1, node.x, node.y, 0, 0, null, { label: node.min ? (o.minute || '') + '′' : name === '@head' ? o.head || '' : name === '@season' ? o.season || '' : name, ls: node.fs, lc: named(spec, node.c, kind, T), al: node.al });
    });
    return out;
  }
  function draw(g, spec, list, t, total) {
    var end = clamp((total - t) / .2), all = pose({ tr: spec.stage }, 0, 1, t); all.o = 1;
    g.save(); g.translate(all.x, all.y);
    list.forEach(function (e) {
      var p = pose(e.node, e.i, e.n, t), x = e.x, y = e.y, roll = spec.num.roll, u, name = e.node.k;
      if (e.num) {
        u = ease(spec.num.pop ? 'b' : 'o', clamp((t - roll[0]) / roll[1]));
        if (spec.num.pop) { if (e.num === 'from') p.o *= 1 - clamp((t - roll[0]) / .1); else { p.o *= clamp((t - roll[0]) / .08); p.sx *= 1.6 - .6 * u; p.sy *= 1.6 - .6 * u; } }
        else if (spec.num.flip) { u = clamp((t - roll[0]) / roll[1]); if (e.num === 'from') { p.sy *= Math.max(.02, 1 - u * 2); if (u >= .5) p.o = 0; } else { p.sy *= Math.max(.02, u * 2 - 1); if (u < .5) p.o = 0; } }
      }
      if (e.node.flap) { u = (t - e.node.flap[0] - e.i * .05) / .09; var stop = e.node.flap[1] + e.i * .13; if (t < stop) { if (u < 0) p.o = 0; else p.sy *= Math.max(.03, Math.abs(Math.cos((u % 1) * Math.PI))); e.show = Math.floor(u); } else e.show = -1; }
      p.o *= end; if (p.o <= .004) return;
      g.save(); g.globalAlpha = Math.min(1, p.o);
      if (e.num && !spec.num.pop && !spec.num.flip) { g.beginPath(); g.rect(x - 40, e.node.y - e.box / 2, e.w + 80, e.box); g.clip(); y += e.num === 'from' ? -u * e.box : (1 - u) * e.box; }
      var ox = e.node.k === 'word' && spec.word.floor ? spec.word.floor - y : e.h / 2;
      if (p.w < 1) { g.beginPath(); g.rect(e.node.wr ? x + e.w * (1 - p.w) : x, y - 200, e.w * p.w, e.h + 400); g.clip(); }
      g.translate(x + e.w / 2 + p.x, y + ox + p.y); g.rotate(p.r * Math.PI / 180); g.scale(p.sx, p.sy);
      var img = e.img; if (e.show >= 0) { var pool = list.filter(function (z) { return z.node === e.node; }); img = pool[(e.show * 3 + e.i * 5 + 1) % pool.length].img; }
      if (img) g.drawImage(img, -e.w / 2, -ox, e.w, e.h);
      if (e.label) { g.font = '900 ' + e.ls + 'px YgLatin,Pretendard, sans-serif'; g.textBaseline = 'middle'; g.textAlign = e.al || (e.lx != null ? 'center' : 'left'); g.fillStyle = 'rgb(' + e.lc.join() + ')'; g.fillText(e.label, e.lx != null ? -e.w / 2 + e.lx : 0, 2); }
      g.restore();
    });
    g.restore();
  }
  // goal-pair-v1: the scorer and the assister under the plate, as ReportPanel.InFmGoalPair.cs lays them out (a cell is 130 high, the scorer's 676 wide).
  // o.men: [{name, no, line, crest}] , crest = draw the club's crest instead of the shirt.
  function pairOf(spec, o, q) {
    var kind = KIND[o.kind] || 0, T = tints(spec, kind, o.club, o.second), css = function (c) { return 'rgb(' + named(spec, c, kind, T).map(Math.round).join() + ')'; };
    function bmp(p) { var c = document.createElement('canvas'); c.width = p.w; c.height = p.h; c.getContext('2d').putImageData(new ImageData(p.px, p.w, p.h), 0, 0); return c; }
    var at = {}; spec.sprites.forEach(function (s) { at[s[0]] = s; });
    return o.men.map(function (m, i) {
      var name = i ? 'h' : 'm'; if (kind === 2 && at[name + 'c']) name += 'c';
      var w = i ? 472 - spec.gap : 676, x = i ? 742 + spec.gap : o.men[1] ? 66 : 302;
      var cell = { m: m, w: w, x: x, y: spec.y, img: bmp(pixels(spec, name, T)), s: at[name], hole: spec.hole[i], tx: spec.text[i], round: spec.round, big: !i, name: css(spec.ink.name), sub: css(spec.ink.sub) };
      if (!i && o.clubGoal) {
        cell.extra = (m.line ? ' · ' : '') + (o.en ? 'Club goal #' + o.clubGoal : '구단 ' + o.clubGoal + '호');
        if (o.clubGoal % 50 === 0) cell.name = cell.sub = '#ffd469';
      }
      if (!m.crest) cell.shirt = bmp(pixels(spec, 'shirt', T));
      return cell;
    });
  }
  function drawPair(g, cells, t, total) {
    cells.forEach(function (c, i) {
      var p = clamp((t - 1.2 - i * .2) / .32), a = 1 - Math.pow(1 - p, 3), b = c.hole, d = b[3], x = c.tx, s;
      if (a <= 0) return;
      g.save(); g.globalAlpha = a * clamp((total - t) / .2); g.translate(c.x, c.y + (1 - a) * 28);
      g.fillStyle = '#dfe4ec'; g.beginPath(); if (c.round) g.arc(b[0] + b[2] / 2, b[1] + d / 2, d / 2, 0, 7); else g.rect(b[0], b[1], b[2], d); g.fill();
      if (c.m.crest) { s = d * .78; g.drawImage(c.m.crest, b[0] + (b[2] - s) / 2, b[1] + (d - s) / 2, s, s); }
      else {
        s = d * .94; g.drawImage(c.shirt, b[0] + (b[2] - s) / 2, b[1] + (d - s * .82) / 2 + d * .02, s, s * .82);
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + s * .32 + 'px YgLatin,Pretendard, sans-serif'; g.fillText(c.m.no, b[0] + b[2] / 2, b[1] + d * .47);
      }
      g.drawImage(c.img, c.s[3], c.s[4]);
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillStyle = c.name; g.font = '800 ' + (c.big ? 54 : 36) + 'px YgLatin,Pretendard, sans-serif'; g.fillText(c.m.name, x, c.big ? 47 : 50, c.w - x - 26);
      g.fillStyle = c.sub; g.font = '800 ' + (c.big ? 35 : 28) + 'px YgLatin,Pretendard, sans-serif';
      var label = c.m.line || '', room = c.w - c.tx - 26;
      if (c.extra && g.measureText(label + c.extra).width <= room) label += c.extra;
      g.fillText(label, c.tx, c.big ? 94 : 93, room);
      g.restore();
    });
  }
  // goal-bar-v1: the 16 leagues and cups are one bar that FM paints anew for every frame. The page asks for that very film (GoalBarFilm.cs) and only shows it.
  var films = {};
  function film(id, goal, en, w, still) {
    var key = [id, goal, en ? 1 : 0, w, still ? 1 : 0].join('-');
    return films[key] || (films[key] = fetch('/goalbar/' + key).then(function (r) { if (!r.ok) throw new Error('goalbar ' + id); return r.arrayBuffer(); }).then(function (buf) {
      var len = new DataView(buf).getInt32(3, true), f = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 7, len))); f.pack = new Uint8Array(buf, 7 + len); if (still) delete films[key]; return f;
    }).catch(function (e) { delete films[key]; throw e; }));
  }
  // The frames in turn, unpacked a few ahead: next() puts one more on r.c, false while it is still on its way.
  function reel(f) {
    if (![f.w, f.h, f.n].every(function (v) { return Number.isSafeInteger(v) && v > 0; }) || !Number.isFinite(f.rate) || f.rate <= 0) throw Error('damaged goalbar');
    var size = f.w * f.h * 4, c = document.createElement('canvas'), g, from = new Response(f.pack).body.pipeThrough(new DecompressionStream('deflate-raw')).getReader(), px = new ImageData(f.w, f.h), at = 0, ready = [], held = 0, busy = false, r = { n: -1, c: c, ended: false };
    c.width = f.w; c.height = f.h; g = c.getContext('2d');
    function fill() {
      if (r.ended || busy || held > size * 4) return;
      busy = true;
      r.more = from.read().then(function (v) {
        busy = false;
        // Keep the real byte count at EOF. Complete buffered frames are still playable.
        if (v.done || r.ended) { r.ended = true; return; }
        ready.push(v.value); held += v.value.length;
        fill();
        if (held < size) return r.more;
      }, function () { busy = false; r.ended = true; });
    }
    r.next = function () {
      if (held < size) { fill(); return false; }
      while (at < size) { var top = ready[0]; if (!top) return false; var m = Math.min(top.length, size - at); px.data.set(m < top.length ? top.subarray(0, m) : top, at); at += m; held -= m; if (m < top.length) ready[0] = top.subarray(m); else ready.shift(); }
      at = 0; r.n++; g.putImageData(px, 0, 0); fill(); return true;
    };
    r.stop = function () { r.ended = true; held = 0; ready = []; from.cancel().catch(function () { }); };
    return r;
  }
  // Freeze the number before waiting for the artwork. Only sample scenes use a made-up value.
  function numbered(o) {
    var n = o.demoNumber || 0;
    if (o.kind === 'calm') n = 0;
    else if (!n && Number.isSafeInteger(o.us) && o.us > 0) {
      var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match, cg = Y.mods.clubgoal;
      try { if (m && cg && cg.live) n = cg.live(d, m, o.us); } catch (e) { }
    }
    if (!Number.isSafeInteger(n) || n < 1) n = 0;
    return Object.assign({}, o, { clubGoal: n, lead: n && n % 100 === 0 && o.at == null ? 1.45 : 0 });
  }
  function countIn(canvas, g, n, t) {
    var f = ease('o', clamp(t / .45)), z = Math.min(canvas.width / 1280, canvas.height / 360);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    g.translate(canvas.width / 2, canvas.height / 2); g.scale(z, z);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 152px YgLatin,Pretendard,sans-serif';
    g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#211a11';
    g.beginPath(); g.rect(-600, -90, 1200, 180); g.clip();
    function digit(value, y, color) {
      g.fillStyle = color; g.strokeText(value, 0, y, 1140); g.fillText(value, 0, y, 1140);
    }
    if (f < 1) digit(n - 1, -180 * f, '#fff');
    digit(n, 180 * (1 - f), '#ffd469'); g.restore();
  }
  function playBar(canvas, id, o, row) {
    var still = o.at != null, w = still ? 40 : 70;
    return film(id, KIND[o.kind] || 0, o.en, w, still).then(function (f) {
      var g = canvas.getContext('2d'), pair = row && pairOf(row, o, 1.2), z = pair ? Math.min(canvas.width / 1280, canvas.height / 500) : canvas.width / 1280, roll = reel(f), t0 = 0, dead = false, b = f.box, late = f.settle - .35 - 1.2, total = f.n / f.rate;
      function show(t) {
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(z, 0, 0, z, (canvas.width - 1280 * z) / 2, (canvas.height / z / 2 - (pair ? 384 : b[1] + b[3] / 2)) * z);
        g.drawImage(roll.c, b[0], b[1], b[2], b[3]);
        var c = f.crests[roll.n] || []; for (var i = 0; i < 2; i++) { var img = o.crest && o.crest[i], d = c[i * 4 + 2]; if (img && c[i * 4 + 3] > .01) { g.globalAlpha = c[i * 4 + 3]; g.drawImage(img, c[i * 4] - d / 2, c[i * 4 + 1] - d / 2, d, d); g.globalAlpha = 1; } }
        if (pair) drawPair(g, pair, t - late, still ? 99 : total - late);
      }
      function first() {
        if (roll.next()) return;
        if (roll.ended) { roll.stop(); throw Error('damaged goalbar ' + id); }
        return roll.more.then(first);
      }
      function step(now) {
        if (dead || !canvas.isConnected) { roll.stop(); return; }
        t0 = t0 || now; var t = (now - t0) / 1000;
        if (t < o.lead) { countIn(canvas, g, o.clubGoal, t); return void requestAnimationFrame(step); }
        t -= o.lead;
        var want = Math.min(f.n - 1, Math.floor(t * f.rate)), moved = false;
        while (roll.n < want) {
          if (!roll.next()) { if (roll.ended) { roll.stop(); return; } break; }
          moved = true;
        }
        if (moved) show(roll.n / f.rate);
        if (t < total) return void requestAnimationFrame(step);
        roll.stop(); if (o.loop) { roll = reel(f); t0 = 0; requestAnimationFrame(step); } else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); canvas.dispatchEvent(new Event('goalfxend')); }
      }
      return Promise.resolve(first()).then(function () { if (still) { show(9); roll.stop(); } else requestAnimationFrame(step); return { stop: function () { dead = true; }, at: show }; });
    });
  }
  // Plays one scene on a canvas. Stops by itself when the canvas leaves the page.
  function play(canvas, id, o) {
    o = numbered(o);
    if (BARS.indexOf(id) >= 0) return load('row-' + id).catch(function () { return null; }).then(function (row) { return playBar(canvas, id, o, o.men && row); });
    return Promise.all([load(id), o.men ? load('row-' + id).catch(function () { return null; }) : null]).then(function (both) {
      var spec = both[0], pair = both[1] && pairOf(both[1], o, 1.2), g = canvas.getContext('2d'), z = pair ? Math.min(canvas.width / 1280, canvas.height / 500) : canvas.width / 1280, list = stage(spec, o, Math.max(.5, Math.min(1.2, z))), t0 = performance.now(), rest = Math.max(settle(spec, list), pair ? 1.8 : 0), total = o.total || rest + 2.6, dead = false;
      function step(now) {
        if (dead || !canvas.isConnected) return;
        var t = (now - t0) / 1000;
        if (t < o.lead) { if (t >= 0) countIn(canvas, g, o.clubGoal, t); return void requestAnimationFrame(step); }
        t -= o.lead;
        if (t > total) { if (o.loop) { t0 = now + 500; t = 0; } else { canvas.dispatchEvent(new Event('goalfxend')); return; } }
        if (o.still && t > rest && t < total - .25) { setTimeout(function () { requestAnimationFrame(step); }, 120); return; }
        paintAt(Math.max(0, t)); requestAnimationFrame(step);
      }
      function paintAt(t) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(z, 0, 0, z, (canvas.width - 1280 * z) / 2, (canvas.height / z / 2 - (pair ? 384 : 322)) * z); draw(g, spec, list, t, total); if (pair) drawPair(g, pair, t, total); }
      if (o.at != null) paintAt(o.at); else requestAnimationFrame(step);
      return { stop: function () { dead = true; }, at: paintAt };
    });
  }

  // ---- coin shop ----
  var SCENES = [
    { kind: 'goal', demoNumber: 298, word: 'GOAL!', home: 1, away: 0, oldHome: 0, oldAway: 0, head: '골 도착', minute: '34', men: [[9, '득점 선수', '시즌 3호 골'], [8, '도움 선수', '시즌 5호 도움']] },
    { kind: 'special', demoNumber: 300, word: '해트트릭!', home: 3, away: 1, oldHome: 2, oldAway: 1, head: '골 도착', minute: '88', marks: ['12', '34', '88'], men: [[9, '득점 선수', '시즌 5호 골']] },
    { kind: 'calm', word: '실점', home: 3, away: 2, oldHome: 3, oldAway: 1, head: '실점', minute: '90+2', men: [[7, '득점 선수', '득점'], [10, '도움 선수', '도움']] }
  ], EN = { '해트트릭!': 'HAT-TRICK!', '실점': 'CONCEDED', '골 도착': 'GOAL IN', '득점 선수': 'Scorer', '도움 선수': 'Assister', '시즌 3호 골': '3rd goal this season', '시즌 5호 골': '5th goal this season', '시즌 5호 도움': '5th assist this season', '득점': 'Goal', '도움': 'Assist' }, stills = {}, crests = null, crestOf = null, running = [], queue = Promise.resolve();
  // Same rule as GoalFxClub in C#: white letters lie on the club colour, so it is brought down; a white or grey club gets red.
  function clubInk(hex) {
    var c = /^#?[0-9a-f]{6}$/i.test(hex || '') ? rgb(hex) : [213, 18, 46], top = Math.max.apply(0, c), low = Math.min.apply(0, c);
    if (top - low < 31 && top > 89) c = [213, 18, 46]; else if (c[0] > 178 && c[1] > c[0] * .6 && c[2] < c[1] * .6) c = [c[0], c[1] * .72, c[2]];
    function lum() { return c.reduce(function (s, v, i) { v /= 255; return s + [.2126, .7152, .0722][i] * (v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); }, 0); }
    for (var i = 0; i < 16 && lum() > .25; i++) c = c.map(function (v) { return v * .86; });
    return c;
  }
  // 응원 머플러 is dyed as CompArt.Yarn() says: cream reads on it, a white or grey club knits in charcoal, a yellow one in amber
  function knitInk(hex) {
    var c = /^#?[0-9a-f]{6}$/i.test(hex || '') ? rgb(hex) : [213, 18, 46], top = Math.max.apply(0, c), i;
    if (top - Math.min.apply(0, c) < 31 && top > 89) c = [45, 52, 64]; else if (c[0] > 178 && c[1] > c[0] * .6 && c[2] < c[1] * .6) c = [c[0], c[1] * .72, c[2]];
    function lum() { return c.reduce(function (s, v, i) { v /= 255; return s + [.2126, .7152, .0722][i] * (v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); }, 0); }
    for (i = 0; i < 30 && .878 / (lum() + .05) < 5; i++) c = c.map(function (v) { return v * .94; });
    return c;
  }
  function shield(col) {
    var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 96;
    g.beginPath(); g.moveTo(12, 8); g.lineTo(84, 8); g.lineTo(84, 48); g.quadraticCurveTo(82, 78, 48, 92); g.quadraticCurveTo(14, 78, 12, 48); g.closePath();
    g.fillStyle = 'rgb(' + col.map(Math.round).join() + ')'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); return c;
  }
  function crestPair(d, ink) {
    var key = (d && d.hasCrest ? d.club : '') + '|' + ink.join();
    if (crestOf === key) return crests;
    crestOf = key;
    return (crests = new Promise(function (done) {
      var foe = shield([120, 134, 156]), own = shield(ink), img = new Image();
      if (!d || !d.hasCrest) return done([own, foe]);
      img.onload = function () { done([img, foe]); }; img.onerror = function () { done([own, foe]); }; img.src = '/img/crest?v=' + encodeURIComponent(d.club || '');
    }));
  }
  // Tiles show one still picture, painted once and kept. Only the big preview moves: goal, special goal, conceded, and again.
  function shop(root, d, en) {
    running.forEach(function (r) { r.stop(); }); running = []; films = {};
    var ours = Y.ourCast(d, en), ink = clubInk(d && d.color), yarn = knitInk(d && d.color), quiet = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var list = [].slice.call(root.querySelectorAll('canvas[data-gx]'));
    if (Object.keys(stills).length > 60) stills = {};
    crestPair(d, ink).then(function (pair) {
      list.forEach(function (c) {
        var id = c.getAttribute('data-gx'), box = c.getBoundingClientRect(), scale = Math.min(2, window.devicePixelRatio || 1), w = Math.round(Math.min(1100, (box.width || 240) * scale)), only = c.hasAttribute('data-gxn'), first = +c.getAttribute('data-gxn') || 0   /* goal-foe-v1: the settings show one look, ours or against */, h = Math.round(w * (box.height || 120) / (box.width || 240));
        if (!c.isConnected || !w || !h) return;
        c.width = w; c.height = h;
        function look(n) { var s = SCENES[n]; return Object.assign({ season: c.getAttribute('data-season') || '', club: /^(knit|tifo|tick)$/.test(id) ? yarn : ink, second: ink.map(function (v) { return v * .76; }), crest: pair }, s, { men: s.men.map(function (m, i) { return { no: s.kind !== 'calm' ? ours.men[i].no : m[0], name: s.kind !== 'calm' && ours.men[i].real ? ours.men[i].n : en ? EN[m[1]] : m[1], line: en ? EN[m[2]] : m[2], crest: s.kind === 'calm' ? pair[1] : null }; }) }, en ? { en: 1, word: EN[s.word] || s.word, head: EN[s.head] } : null); }
        if (c.hasAttribute('data-live') && !quiet) {
          var n = first, run = null, dead = false;
          running.push({ stop: function () { dead = true; if (run) run.stop(); } });
          c.addEventListener('goalfxend', function () { if (!only) n = (n + 1) % SCENES.length; setTimeout(next, only ? 900 : 350); });
          var next = function () { if (!dead && c.isConnected) play(c, id, Object.assign(look(n), { still: true })).then(function (r) { run = r; if (dead) r.stop(); }, function () { }); };
          next(); return;
        }
        var key = [id, c.getAttribute('data-season') || '', ink.map(Math.round).join('.'), crestOf, ours.id, w, h, en ? 'en' : '', first].join('|');
        if (stills[key]) { c.getContext('2d').drawImage(stills[key], 0, 0); return; }
        queue = queue.then(function () {   // one tile at a time, so opening the shelf never holds the page
          if (!c.isConnected) return;
          return play(c, id, Object.assign(look(first), { at: 3, total: 9 })).then(function () {
            var keep = document.createElement('canvas'); keep.width = w; keep.height = h; keep.getContext('2d').drawImage(c, 0, 0); stills[key] = keep;
            return new Promise(function (r) { setTimeout(r, 16); });
          });
        }).catch(function () { });
      });
    });
  }
  Y.mods.goalfx = { shop: shop, play: play, load: load, pose: pose, stage: stage, draw: draw, settle: settle, _raw: { parsePack: parsePack, parseFont: parseFont, packs: packs, fonts: fonts } };
})();
