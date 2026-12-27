// node dev/goalfx/build.js <folder with the fonts> : draws art.js once and writes infm/goalfx-*.bin for both editions.
// The folder holds PretendardVariable.woff2 and @fontsource (noto-serif-kr, black-han-sans, dokdo, alfa-slab-one, big-shoulders-display, figtree, montserrat, hind, anton, cinzel, jua, and WEB below) as fs/. All OFL.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const fonts = path.resolve(process.argv[2] || '.'), root = path.resolve(__dirname, '../..'), only = (process.argv[3] || '').split(',').filter(Boolean);
const LATIN = "GOALHTRICKSEN!-+0123456789PBDFJMQUVWXYZ'", HANGUL = '실점극장골역전해트포오늘도움구단통산경기연속시즌호멀티첫득위분만에우리팀번째취소이달최다헤더프킥왼발른중거바운드어스릭선제동추격상대자책개인록교체확정';
const WEB = ['bricolage-grotesque/800', 'outfit/600', 'outfit/800', 'barlow-condensed/800', 'barlow-condensed/900', 'antonio/700', 'unbounded/800', 'bodoni-moda/800', 'sofia-sans-semi-condensed/900'];   // the competition sets (art-comp.js)
const NP = Object.fromEntries(['net'].map(n => [n, 'data:image/webp;base64,' + fs.readFileSync(path.join(root, 'ai/SeasonRecapAI/live/np-' + n + '.webp')).toString('base64')]));   // night photos of 구단 다큐
const page = `<!doctype html><meta charset=utf8><style>@font-face{font-family:P;src:url(PretendardVariable.woff2);font-weight:45 920}</style>
<link rel=stylesheet href="fs/noto-serif-kr/900.css"><link rel=stylesheet href="fs/black-han-sans/400.css"><link rel=stylesheet href="fs/dokdo/400.css"><link rel=stylesheet href="fs/alfa-slab-one/400.css"><link rel=stylesheet href="fs/big-shoulders-display/900.css"><link rel=stylesheet href="fs/figtree/900.css"><link rel=stylesheet href="fs/montserrat/900.css"><link rel=stylesheet href="fs/hind/700.css"><link rel=stylesheet href="fs/anton/400.css"><link rel=stylesheet href="fs/cinzel/900.css"><link rel=stylesheet href="fs/jua/400.css">${WEB.map(f => '<link rel=stylesheet href="fs/' + f + '.css">').join('')}<script>${require('../comp/pack.cjs').source}\n${fs.readFileSync(path.join(__dirname, 'art.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, 'rows.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, 'art-sets.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, '../knit.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, 'art-knit.js'), 'utf8')}\nconst NP=${JSON.stringify(NP)};\n${fs.readFileSync(path.join(__dirname, '../trio.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, 'art-trio.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, '../castart.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, 'art-cast.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, 'art-air.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, 'art-myth.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, 'art-comp.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, 'art-league.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, 'art-shelf.js'), 'utf8')}</script>`;
const full = v => typeof v === 'string' && /^#...$/.test(v) ? v.replace(/[^#]/g, '$&$&') : Array.isArray(v) ? v.map(full) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, full(x)])) : v;   // #abc -> #aabbcc
const FACE = { p: ['900', 'P', LATIN + HANGUL], se: ['900', '"Noto Serif KR"', LATIN + HANGUL], bh: ['400', '"Black Han Sans"', LATIN + HANGUL], dk: ['400', '"Dokdo"', LATIN + HANGUL], sl: ['400', '"Alfa Slab One"', LATIN], bs: ['900', '"Big Shoulders Display"', LATIN], fg: ['900', '"Figtree"', LATIN], mo: ['900', '"Montserrat"', LATIN], hi: ['700', '"Hind"', LATIN], an: ['400', '"Anton"', '0123456789'], al: ['400', '"Anton"', LATIN], ci: ['900', '"Cinzel"', LATIN], ju: ['400', '"Jua"', LATIN + HANGUL],
  bg: ['800', '"Bricolage Grotesque"', LATIN], of: ['800', '"Outfit"', LATIN], o6: ['600', '"Outfit"', LATIN], b8: ['800', '"Barlow Condensed"', LATIN], b9: ['900', '"Barlow Condensed"', LATIN], ao: ['700', '"Antonio"', LATIN], ub: ['800', '"Unbounded"', LATIN], bo: ['800', '"Bodoni Moda"', LATIN], ss: ['900', '"Sofia Sans Semi Condensed"', LATIN],
  kn: ['400', '"Black Han Sans"', LATIN + HANGUL, 1],
  cd: ['400', '"Black Han Sans"', LATIN + HANGUL, 2] };   // the same letters knitted, one V stitch after another (응원 머플러); cd = as cards of a stand (카드 섹션)

// Up to 255 colours of (r g b a tint1 tint2): median cut, then the mean of every box.
const key = (px, i) => { let k = 0; for (let j = 0; j < 6; j++) k = k * 64 + (px[i + j] >> 2); return k; };
function palette(px) {
  const seen = new Map();
  for (let i = 0; i < px.length; i += 6) { if (px[i + 3] < 3) continue; const k = key(px, i); const e = seen.get(k); if (e) { e.n++; } else seen.set(k, { n: 1, v: Array.from(px.slice(i, i + 6)), k }); }
  let boxes = [[...seen.values()]];
  const mass = b => b.n || (b.n = b.reduce((x, e) => x + e.n, 0));
  const range = b => { let best = [0, 0]; for (let c = 0; c < 6; c++) { let lo = 255, hi = 0; for (const e of b) { if (e.v[c] < lo) lo = e.v[c]; if (e.v[c] > hi) hi = e.v[c]; } const s = (hi - lo) * (c === 3 ? 1.3 : 1); if (s > best[0]) best = [s, c]; } return best; };
  while (boxes.length < 255) {
    let pick = -1, top = 0, ch = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; const [s, c] = b.r || (b.r = range(b)), w = s * Math.pow(mass(b), .3); if (w > top) { top = w; pick = i; ch = c; } });
    if (pick < 0 || !top) break;
    const b = boxes[pick]; b.sort((x, y) => x.v[ch] - y.v[ch]); const half = b.reduce((x, e) => x + e.n, 0) / 2; let acc = 0, cut = 1;
    for (let i = 0; i < b.length - 1; i++) { acc += b[i].n; if (acc >= half) { cut = i + 1; break; } cut = i + 1; }
    boxes.splice(pick, 1, b.slice(0, cut), b.slice(cut));
  }
  const rows = [[0, 0, 0, 0, 0, 0]], map = new Map();
  boxes.forEach(b => { const n = b.reduce((x, e) => x + e.n, 0); rows.push([0, 1, 2, 3, 4, 5].map(c => Math.round(b.reduce((x, e) => x + e.v[c] * e.n, 0) / n))); b.forEach(e => map.set(e.k, rows.length - 1)); });
  return { rows, at: (px, i) => { if (px[i + 3] < 3) return 0; const k = key(px, i); return map.get(k); } };
}
(async () => {
  const tmp = path.join(fonts, 'goalfx-build-' + process.pid + '.html'); fs.writeFileSync(tmp, page);
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage(); p.on('pageerror', e => { console.error('page', e.message); process.exitCode = 1; });
  await p.goto('file://' + tmp);
  const save = (name, raw) => { const z = zlib.deflateRawSync(raw, { level: 9 }); for (const d of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) fs.writeFileSync(path.join(root, d, 'infm', 'goalfx-' + name + '.bin'), z); console.log(name, raw.length, '->', z.length); return z.length; };
  let sum = 0;
  if (!only.length || only.some(v => v.startsWith('font'))) for (const [id, [wt, fam, chars, knit]] of Object.entries(FACE)) {
    if (only.length && !only.includes('fonts') && !only.includes('font-' + id)) continue;
    const list = await p.evaluate(async ([wt, fam, chars, knit]) => {
      await document.fonts.load(`${wt} 40px ${fam}`, chars); await document.fonts.ready;
      const c = document.createElement('canvas'); c.width = c.height = 420; const x = c.getContext('2d', { willReadFrequently: true }), out = [];
      for (const ch of chars) {
        const em = ch.charCodeAt(0) > 0x1100 ? 128 : 200; x.clearRect(0, 0, 420, 420); x.font = `${wt} ${em}px ${fam}, monospace`;
        if (!document.fonts.check(`${wt} ${em}px ${fam}`, ch)) throw new Error(fam + ' lacks ' + ch);
        x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.fillText(ch, 100, 280); const im = x.getImageData(0, 0, 420, 420), d = im.data; if (knit === 2) cards(d, 420, em > 150 ? 11.6 : 5.2); else if (knit) stitch(d, 420, em > 150 ? 8.5 : 5); let l = 420, r = 0, t = 420, bt = 0;
        for (let y = 0; y < 420; y++) for (let X = 0; X < 420; X++) if (d[(y * 420 + X) * 4 + 3] > 8) { l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, y); bt = Math.max(bt, y); }
        const w = r - l + 1, h = bt - t + 1, px = []; for (let y = t; y <= bt; y++) for (let X = l; X <= r; X++) px.push(Math.round(d[(y * 420 + X) * 4 + 3] / 17));
        out.push({ ch, em, adv: Math.round(x.measureText(ch).width), ox: l - 100, top: 280 - t, w, h, px });
      } return out;
    }, [wt, fam, chars, knit]);
    const head = Buffer.alloc(5 + list.length * 13), body = []; head.write('GF1'); head.writeUInt16LE(list.length, 3);
    list.forEach((g, i) => { const o = 5 + i * 13; head.writeUInt16LE(g.ch.charCodeAt(0), o); head[o + 2] = g.em; [g.adv, g.ox, g.top, g.w, g.h].forEach((v, k) => head.writeInt16LE(v, o + 3 + k * 2)); const q = Buffer.alloc(Math.ceil(g.px.length / 2)); g.px.forEach((v, k) => { q[k >> 1] |= k & 1 ? v : v << 4; }); body.push(q); });
    sum += save('font-' + id, Buffer.concat([head, ...body]));
  }
  const ids = await p.evaluate(async () => { await document.fonts.load('900 40px P', '대0'); await document.fonts.load('900 40px "Noto Serif KR"', '득점활약분발GOALSTRNEX'); await document.fonts.load('400 40px "Jua"', '골이터졌습니다걸넣어잠깐만요ANDITSWH'); await document.fonts.load('400 40px "Black Han Sans"', '오늘상영잠시멈춤긁어서골!결과를확인해요'); for (const [n, w] of [['Bricolage Grotesque', 800], ['Outfit', 800], ['Barlow Condensed', 800], ['Barlow Condensed', 900], ['Antonio', 700], ['Unbounded', 800], ['Bodoni Moda', 800], ['Anton', 400], ['Montserrat', 900], ['Figtree', 900], ['Big Shoulders Display', 900]]) await document.fonts.load(w + ' 40px "' + n + '"', 'ABCDEFGHIJKLMNOPQRSTUVWXYZÑ0'); await Promise.all(CMP.PRE); return [...Object.keys(FX), ...Object.keys(ROW).map(id => 'row-' + id)]; });
  for (const id of ids) {
    if (only.length && !only.includes(id)) continue;
    const r = await p.evaluate(id => {
      const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 30000) s += String.fromCharCode.apply(null, a.subarray(i, i + 30000)); return btoa(s); };
      const fx = id.startsWith('row-') ? rowPack(id.slice(4)) : FX[id], sprites = [], W = 1400, H = 900, OX = 60, OY = 200;
      for (const [name, draw] of Object.entries(fx.art)) {
        const tile = fx.tiles && fx.tiles[name], got = [['#000', '#000'], ['#fff', '#000'], ['#000', '#fff']].map(([C, D]) => { const c = document.createElement('canvas'); c.width = tile ? tile[0] : W; c.height = tile ? tile[1] : H; const x = c.getContext('2d', { willReadFrequently: true }); if (!tile) x.translate(OX, OY); x.save(); draw(x, C, D); return x.getImageData(0, 0, c.width, c.height).data; });
        const w = tile ? tile[0] : W, h = tile ? tile[1] : H; let l = w, r = 0, t = h, b = 0; const a = got[0];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 0) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
        const sw = r - l + 1, sh = b - t + 1, px = new Uint8Array(sw * sh * 6); let o = 0; for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) { const i = (y * w + x) * 4; px.set([a[i], a[i + 1], a[i + 2], a[i + 3], Math.max(0, Math.round((got[1][i] + got[1][i + 1] + got[1][i + 2] - a[i] - a[i + 1] - a[i + 2]) / 3)), Math.max(0, Math.round((got[2][i] + got[2][i + 1] + got[2][i + 2] - a[i] - a[i + 1] - a[i + 2]) / 3))], o); o += 6; }
        sprites.push({ name, x: tile ? 0 : l - OX, y: tile ? 0 : t - OY, w: sw, h: sh, px: b64(px) });
      }
      const { art, tiles, ...spec } = fx; return { sprites, spec };
    }, id);
    r.sprites.forEach(s => { s.px = Buffer.from(s.px, 'base64'); });
    const at = Object.fromEntries(r.sprites.map(s => [s.name, s]));
    if (r.spec.nodes) r.spec.nodes = r.spec.nodes.filter(n => n).map(n => {
      const name = Array.isArray(n.n) ? n.n.find(v => v) : n.n, s = at[name]; n = { ...n };
      if (n.k === 's') { if (n.x == null) { n.x = s.x + (n.dx || 0); n.y = s.y; } delete n.dx; }
      if (n.k === 'mark') { n.x = s.x; n.y = s.y; } return n;
    });
    const all = new Uint8Array(r.sprites.reduce((x, s) => x + s.px.length, 0)); let o = 0; r.sprites.forEach(s => { all.set(s.px, o); o += s.px.length; });
    const pal = palette(all), idx = Buffer.alloc(all.length / 6); for (let i = 0; i < idx.length; i++) idx[i] = pal.at(all, i * 6);
    const json = Buffer.from(JSON.stringify({ id, ...full(r.spec), sprites: r.sprites.map(s => r.spec.nodes ? [s.name, s.w, s.h] : [s.name, s.w, s.h, s.x, s.y]) })), head = Buffer.alloc(6); head.write('GX1'); head.writeUIntLE(json.length, 3, 3);
    sum += save(id, Buffer.concat([head, json, Buffer.from([pal.rows.length - 1]), Buffer.from(pal.rows.flat()), idx]));
  }
  console.log('total', sum); fs.unlinkSync(tmp); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
