// node dev/momentfx/build.js <folder with the fonts> [ids] : draws the scenes once and writes infm/moment-*.bin for both editions.
// Afterwards python3 dev/pack.py makes the packs smaller without changing what is in them.
// The folder holds PretendardVariable.woff2 and @fontsource (noto-serif-kr, black-han-sans, east-sea-dokdo, big-shoulders-display, figtree, montserrat, hind, anton, and for the competition sets bricolage-grotesque, outfit, barlow-condensed, antonio, unbounded, bodoni-moda, sofia-sans-semi-condensed) as fs/. All OFL.
// Pack = raw deflate of 'MX1' + 3 byte json length + json + sprites. A sprite = colour count, rows of (r g b a clubTint darkTint), one index byte per pixel.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const fonts = path.resolve(process.argv[2] || '.'), root = path.resolve(__dirname, '../..'), only = (process.argv[3] || '').split(',').filter(Boolean);
const NP = 'const NP=' + JSON.stringify(Object.fromEntries(['stad'].map(n => [n, 'data:image/webp;base64,' + fs.readFileSync(path.join(root, 'ai/SeasonRecapAI/live/np-' + n + '.webp')).toString('base64')]))) + ';\n';   // the night photo of 구단 다큐
const js = NP + require('../comp/pack.cjs').source + ['kit.js', 'art-win.js', 'art-title.js', 'art-man.js', 'art-sets.js', '../castart.js', 'art-cast.js', 'art-moments.js', 'art-comp.js', 'art-league.js', '../knit.js', 'art-knit.js', '../trio.js', 'art-trio.js', 'art-shelf.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
const page = `<!doctype html><meta charset=utf8><style>@font-face{font-family:P;src:url(PretendardVariable.woff2);font-weight:45 920}</style>
<link rel=stylesheet href="fs/noto-serif-kr/900.css"><link rel=stylesheet href="fs/black-han-sans/400.css"><link rel=stylesheet href="fs/east-sea-dokdo/400.css"><link rel=stylesheet href="fs/big-shoulders-display/900.css"><link rel=stylesheet href="fs/figtree/900.css"><link rel=stylesheet href="fs/montserrat/900.css"><link rel=stylesheet href="fs/hind/700.css"><link rel=stylesheet href="fs/anton/400.css">${['bricolage-grotesque/800', 'outfit/800', 'barlow-condensed/800', 'barlow-condensed/900', 'antonio/700', 'unbounded/800', 'bodoni-moda/800', 'sofia-sans-semi-condensed/900'].map(f => '<link rel=stylesheet href="fs/' + f + '.css">').join('')}<script>${js}</script>`;

// Up to 255 colours of (r g b a tint1 tint2): median cut, then the mean of every box.
const key = (px, i) => { let k = 0; for (let j = 0; j < 6; j++) k = k * 64 + (px[i + j] >> 2); return k; };
function palette(px) {
  const seen = new Map();
  for (let i = 0; i < px.length; i += 6) { if (px[i + 3] < 3) continue; const k = key(px, i), e = seen.get(k); if (e) e.n++; else seen.set(k, { n: 1, v: Array.from(px.slice(i, i + 6)), k }); }
  let boxes = [[...seen.values()]].filter(b => b.length);
  const mass = b => b.n || (b.n = b.reduce((x, e) => x + e.n, 0));
  const range = b => { let best = [0, 0]; for (let c = 0; c < 6; c++) { let lo = 255, hi = 0; for (const e of b) { if (e.v[c] < lo) lo = e.v[c]; if (e.v[c] > hi) hi = e.v[c]; } const s = (hi - lo) * (c === 3 ? 1.3 : 1); if (s > best[0]) best = [s, c]; } return best; };
  while (boxes.length < 255) {
    let pick = -1, top = 0, ch = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; const [s, c] = b.r || (b.r = range(b)), w = s * Math.pow(mass(b), .3); if (w > top) { top = w; pick = i; ch = c; } });
    if (pick < 0 || !top) break;
    const b = boxes[pick]; b.sort((x, y) => x.v[ch] - y.v[ch]); const half = b.reduce((x, e) => x + e.n, 0) / 2; let acc = 0, cut = 1;
    for (let i = 0; i < b.length - 1; i++) { acc += b[i].n; cut = i + 1; if (acc >= half) break; }
    boxes.splice(pick, 1, b.slice(0, cut), b.slice(cut));
  }
  const rows = [[0, 0, 0, 0, 0, 0]], map = new Map();
  boxes.forEach(b => { const n = b.reduce((x, e) => x + e.n, 0); rows.push([0, 1, 2, 3, 4, 5].map(c => Math.round(b.reduce((x, e) => x + e.v[c] * e.n, 0) / n))); b.forEach(e => map.set(e.k, rows.length - 1)); });
  return { rows, at: i => px[i + 3] < 3 ? 0 : map.get(key(px, i)) };
}

// Letters and other pictures of one colour keep 16 steps of cover (weight-1227): no eye sees the difference, and the pack is smaller.
function steps(rows) {
  const n = rows.length - 1, last = rows[n], one = rows.slice(1).every(r => [0, 1, 2, 4, 5].every(c => Math.abs(r[c] - rows[1][c]) < 14)); if (!one || n < 19) return null;
  const out = [rows[0]], at = new Map(); return { map: rows.map((r, i) => { const a = i ? Math.round(r[3] / 17) * 17 : 0; if (!a) return 0; if (!at.has(a)) { at.set(a, out.length); out.push([last[0], last[1], last[2], a, last[4], last[5]]); } return at.get(a); }), rows: out };
}

// Runs in the page: turns a scene into nodes with key lists and lists the sprites it uses.
function compile(id) {
  const fx = FX[id], N = Math.round(fx.dur * 60), used = new Set();
  // channel: [default, multiplier, tolerance in stored units]
  const CH = { x: [0, 2, 1.2], y: [0, 2, 1.2], r: [0, 573, 3], sx: [1, 500, 2.5], sy: [1, 500, 2.5], k: [0, 1000, 6], o: [1, 100, 2] };
  function slim(v, tol) {   // Ramer-Douglas-Peucker over (frame, value)
    const keep = new Uint8Array(v.length); keep[0] = keep[v.length - 1] = 1; const todo = [[0, v.length - 1]];
    while (todo.length) { const [a, b] = todo.pop(); let top = tol, at = -1; for (let i = a + 1; i < b; i++) { const d = Math.abs(v[i] - (v[a] + (v[b] - v[a]) * (i - a) / (b - a))); if (d > top) { top = d; at = i; } } if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]); } }
    const r = []; for (let i = 0; i < v.length; i++) if (keep[i]) r.push(i, v[i]); return r;
  }
  function keys(pose, lite) {
    if (!pose) return undefined;
    const got = [...Array(N + 1)].map((_, i) => { const p = pose(i / 60) || {}, s = p.s ?? 1; return { x: p.x || 0, y: p.y || 0, r: p.r || 0, sx: s * (p.sx ?? 1), sy: s * (p.sy ?? 1), k: p.k || 0, o: Math.max(0, Math.min(1, p.o ?? 1)) }; });
    // While something is hidden it keeps its last place and moves to the next one just before it shows.
    for (let i = 0; i <= N; i++) if (got[i].o < .005) { let j = i; while (j <= N && got[j].o < .005) j++; const prev = got[i - 1], next = got[j]; for (let q = i; q < j; q++) got[q] = { ...((q === i || !next) && prev || next || got[q]), o: 0 }; i = j; }
    const out = {};
    for (const [c, [def, mul, tol]] of Object.entries(CH)) { const v = got.map(p => Math.round(p[c] * mul)); if (v.some(Number.isNaN)) throw new Error(id + ' ' + c + ' is not a number'); const k = v.every(q => q === v[0]) ? [0, v[0]] : slim(v, tol * (lite ? 2.5 : 1)); if (k.length > 2 || k[1] !== def * mul) out[c] = k; }
    return Object.keys(out).length ? out : undefined;
  }
  const r1 = v => Math.round(v * 10) / 10;
  function node(n, ox, oy) {
    if (!n) return null; if (Array.isArray(n)) return n.map(q => node(q, ox, oy));
    const o = { k: n.k, f: n.f || undefined, t: keys(n.pose, n.lite), full: n.full, wz: n.wz, hz: n.hz && n.hz.map((v, i) => i ? r1(v) : v) };
    if (n.k === 'g') { if (n.pv) o.p = [r1(n.pv[0] - ox), r1(n.pv[1] - oy)]; o.c = n.c.flat(9).map(q => node(q, ox, oy)).flat(9).filter(Boolean); return o; }
    if (n.k === 'x') { Object.assign(o, { x: r1(n.x - ox), y: r1(n.y - oy), w: r1(n.w), h: r1(n.h) }); o.c = n.c.flat(9).map(q => node(q, n.x, n.y)).flat(9).filter(Boolean); return o; }
    let { x, y, w, h } = n;
    if (n.k === 's') { const s = sprite(n.n); if (x == null) { x = s.x; y = s.y; } else if (w != null) { const b = s.box; x += (s.x - b[0]) * w / b[2]; y += (s.y - b[1]) * h / b[3]; w *= s.w / b[2]; h *= s.h / b[3]; } else { x += s.x - s.box[0]; y += s.y - s.box[1]; }
      if (w == null) { w = s.w; h = s.h; }
      if (n.u) { const a = Math.max(0, n.u[0] - 1.5), b = Math.min(s.box[2], n.u[0] + n.u[1] + 1.5); if (Math.abs(s.w - s.box[2]) > 3) throw new Error('strip art must fill its box: ' + n.n); x = n.x + (a - n.u[0]); w = b - a; o.u = [r1(a / s.box[2] * 1e4), r1((b - a) / s.box[2] * 1e4)]; }
      o.n = n.n; used.add(n.n); }
    if (n.k === 'n') { o.v = n.v; o.n = n.n; for (let i = 0; i < 10; i++) { sprite(n.n + i); used.add(n.n + i); } o.w = r1(w); o.h = Math.round(n.h * 1000) / 1000; o.x = r1(x - ox); o.y = r1(y - oy); return o; }
    if (n.k === 'c') o.v = n.v;
    if (n.k === 't') Object.assign(o, { v: n.v, fs: r1(n.fs), c: n.c, al: n.al === 'c' ? undefined : n.al });
    Object.assign(o, { x: r1(x - ox), y: r1(y - oy), w: r1(w), h: r1(h) });
    if (n.pv) o.p = [r1(n.pv[0] - x), r1(n.pv[1] - y)];
    return o;
  }
  const done = {};
  function sprite(name) {
    if (done[name]) return done[name];
    const [draw, o] = fx.art[name] || [], q = o?.k || 1.25, box = o?.box || [-60, -60, 1400, 840]; if (!draw) throw new Error(id + ' has no art ' + name);
    const cw = Math.ceil(box[2] * q), ch = Math.ceil(box[3] * q);
    const got = [['#000', '#000'], ['#fff', '#000'], ['#000', '#fff']].map(([C, D]) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(q, q); x.translate(-box[0], -box[1]); x.save(); draw(x, C, D); return x.getImageData(0, 0, cw, ch).data; });
    const a = got[0]; let l = cw, r = -1, t = ch, b = -1;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (a[(y * cw + x) * 4 + 3] > 2) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
    if (r < 0) throw new Error(id + ' empty art ' + name);
    const sw = r - l + 1, sh = b - t + 1, px = new Uint8Array(sw * sh * 6); let at = 0;
    for (let y = t; y <= b; y++) for (let x = l; x <= r; x++, at += 6) { const i = (y * cw + x) * 4, d = m => Math.max(0, Math.round((got[m][i] + got[m][i + 1] + got[m][i + 2] - a[i] - a[i + 1] - a[i + 2]) / 3)); px[at] = a[i]; px[at + 1] = a[i + 1]; px[at + 2] = a[i + 2]; px[at + 3] = a[i + 3]; px[at + 4] = d(1); px[at + 5] = d(2); }
    let s = ''; for (let i = 0; i < px.length; i += 30000) s += String.fromCharCode.apply(null, px.subarray(i, i + 30000));
    return done[name] = { x: box[0] + l / q, y: box[1] + t / q, w: sw / q, h: sh / q, box, q, pw: sw, ph: sh, bx: r1(box[0] + l / q), by: r1(box[1] + t / q), px: btoa(s) };
  }
  const nodes = node(fx.nodes, 0, 0).flat(9).filter(Boolean);
  return { spec: { id, dur: fx.dur, size: fx.size, foot: fx.foot || undefined, nodes }, sprites: [...used].map(n => ({ name: n, digit: /^d.*\d$/.test(n), ...done[n] })) };
}
(async () => {
  const tmp = path.join(fonts, 'momentfx-build-' + process.pid + '.html'); fs.writeFileSync(tmp, page);
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage(); p.on('pageerror', e => { console.error('page', e.message); process.exitCode = 1; });
  await p.goto('file://' + tmp);
  await p.evaluate(() => loadArt()); await p.evaluate('window.compile=' + compile.toString());
  const ids = await p.evaluate(() => Object.keys(FX)); let sum = 0;
  for (const id of ids) {
    if (only.length && !only.includes(id)) continue;
    const r = await p.evaluate(id => compile(id), id), parts = []; let gpu = 0;
    for (const s of r.sprites) { const px = Buffer.from(s.px, 'base64'), pal = palette(px), idx = Buffer.alloc(px.length / 6); for (let i = 0; i < idx.length; i++) idx[i] = pal.at(i * 6); const few = steps(pal.rows); if (few) { for (let i = 0; i < idx.length; i++) idx[i] = few.map[idx[i]]; pal.rows = few.rows; } parts.push(Buffer.from([pal.rows.length - 1]), Buffer.from(pal.rows.flat()), idx); gpu += s.pw * s.ph * 4; }
    // Digits carry where their picture lies around the middle of the figure.
    const json = Buffer.from(JSON.stringify({ ...r.spec, sprites: r.sprites.map(s => s.digit ? [s.name, s.pw, s.ph, s.bx, s.by, Math.round(s.w * 10) / 10, Math.round(s.h * 10) / 10] : [s.name, s.pw, s.ph]) })), head = Buffer.alloc(6); head.write('MX1'); head.writeUIntLE(json.length, 3, 3);
    const z = zlib.deflateRawSync(Buffer.concat([head, json, ...parts]), { level: 9 });
    let count = 0; (function walk(l) { l.forEach(n => { count++; if (n.c && Array.isArray(n.c)) walk(n.c); }); })(r.spec.nodes);
    for (const d of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) fs.writeFileSync(path.join(root, d, 'infm', 'moment-' + id + '.bin'), z);
    console.log(id.padEnd(8), 'pack', z.length, 'json', json.length, 'nodes', count, 'sprites', r.sprites.length, 'pixels', Math.round(gpu / 1e5) / 10 + ' MB'); sum += z.length;
  }
  console.log('total', sum); fs.unlinkSync(tmp); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
