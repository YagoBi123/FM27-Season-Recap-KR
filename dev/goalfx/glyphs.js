// node dev/goalfx/glyphs.js <folder with PretendardVariable.woff2> <letters> : adds missing letters to infm/goal-glyphs.bin (the plain centre goal) in both editions.
// The file is raw deflate of 'GL1' + count (2) + 0, then code (2) advance offset width 0 per letter, then 120 rows of 4 bit coverage per letter, each on its own byte.
// Pretendard Black 116 px, slanted .17 around the baseline at row 101: measured against the letters that were there. H is drawn again and compared.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const fonts = path.resolve(process.argv[2] || '.'), root = path.resolve(__dirname, '../..'), H = 120;
const files = ['ai/SeasonRecapAI', 'basic/SeasonRecap'].map(d => path.join(root, d, 'infm', 'goal-glyphs.bin')), raw = zlib.inflateRawSync(fs.readFileSync(files[0]));
const n = raw.readUInt16LE(3), old = []; let at = 6 + n * 6;
for (let i = 0; i < n; i++) { const p = 6 + i * 6, w = raw[p + 4], size = Math.ceil(w * H / 2); old.push({ ch: String.fromCharCode(raw.readUInt16LE(p)), head: raw.subarray(p, p + 6), px: raw.subarray(at, at + size) }); at += size; }
const add = [...new Set(process.argv[3] || '')].filter(c => !old.some(g => g.ch === c));
(async () => {
  const tmp = path.join(fonts, 'glyphs-' + process.pid + '.html'); fs.writeFileSync(tmp, '<!doctype html><meta charset=utf8><style>@font-face{font-family:P;src:url(PretendardVariable.woff2);font-weight:45 920}</style>');
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage(); await p.goto('file://' + tmp);
  const made = await p.evaluate(async ([list, H]) => {
    await document.fonts.load('900 116px P', list.join('')); const c = document.createElement('canvas'), W = 240; c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    return list.map(ch => {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.setTransform(1, 0, -.17, 1, .17 * 101 + 40, 0); x.font = '900 116px P'; x.fillStyle = '#fff'; x.fillText(ch, 0, 101);
      const d = x.getImageData(0, 0, W, H).data; let l = W, r = 0; for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 8) { l = Math.min(l, i % W); r = Math.max(r, i % W); }
      const w = r - l + 1, px = []; for (let y = 0; y < H; y++) for (let X = 0; X < w; X++) px.push(Math.round(d[(y * W + l + X) * 4 + 3] / 17));
      return { ch, adv: Math.round(x.measureText(ch).width), off: l - 40 + 3, w, px };
    });
  }, [['H', ...add], H]);
  const pack = g => { const q = Buffer.alloc(Math.ceil(g.px.length / 2)); g.px.forEach((v, i) => { q[i >> 1] |= i & 1 ? v : v << 4; }); return q; };
  const h = made.shift(), was = old.find(g => g.ch === 'H'), again = pack(h); let far = 0;
  if (h.w === was.head[4]) for (let i = 0; i < again.length; i++) far += Math.abs((again[i] >> 4) - (was.px[i] >> 4)); else console.log('H width', h.w, 'was', was.head[4]);
  console.log('H advance', h.adv, was.head[2], 'offset', h.off, was.head[3], 'mean difference', (far / again.length).toFixed(2), 'of 15');
  const all = old.concat(made.map(g => { const head = Buffer.alloc(6); head.writeUInt16LE(g.ch.charCodeAt(0)); head[2] = g.adv; head.writeInt8(g.off, 3); head[4] = g.w; return { head, px: pack(g) }; }));
  const top = Buffer.from(raw.subarray(0, 6)); top.writeUInt16LE(all.length, 3);
  const z = zlib.deflateRawSync(Buffer.concat([top, ...all.map(g => g.head), ...all.map(g => g.px)]), { level: 9 });
  console.log('letters', all.length, 'bytes', fs.statSync(files[0]).size, '->', z.length); files.forEach(f => fs.writeFileSync(f, z)); fs.unlinkSync(tmp); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
