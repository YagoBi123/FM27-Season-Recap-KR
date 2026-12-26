#!/usr/bin/env python3
"""python3 dev/boardart/figures.py: the figures of the overlay themes (dev/ovt/fonts, licences there) for the cards drawn inside FM
-> infm/board-figures.bin, both editions. Every face is brought to the height and the baseline of Pretendard's figures, so that a card keeps its places.

File: deflate-raw of "BLF1", count u8; per theme: length u8 + id, size u32, then a pack as in letters.py ("BLT1" …) whose two weights are the same."""
import struct, zlib, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.boundsPen import BoundsPen

root = pathlib.Path(__file__).resolve().parents[2]
FACES = {'manga': 'bhs-l', 'arcade': 'g11b', 'najeon': 'nm-l', 'jersey': 'os-l', 'alley': 'tn', 'snack': 'lg', 'bill': 'sm', 'groovy': 'cg', 'hanji': 'nk', 'dlab': 'bs', 'isle': 'fg', 'nova': 'an', 'fcut': 'mt',
    'liga': 'br', 'road': 'of', 'facup': 'bc', 'copa': 'ao', 'sce': 'ub', 'dsc': 'bo'}   # 출발 안내판, 엠블럼, 깔끔 화이트, 노선도 keep Pretendard; the other sets of a competition share one of these (CompArt.cs, Face)
UP, TALL, WIDEST = 1000, 712, 720   # units of the pack, height of a figure, widest step of a figure (a digit rolls in a window .74 wide)

def var(n):
    n = n * 2 if n >= 0 else -n * 2 - 1; r = b''
    while n > 127: r += bytes([n & 127 | 128]); n >>= 7
    return r + bytes([n])
def pack(file):
    f = TTFont(root / 'dev/ovt/fonts' / (file + '.woff2')); cmap, gs = f.getBestCmap(), f.getGlyphSet()
    box = BoundsPen(gs); gs[cmap[ord('0')]].draw(box); low, high = box.bounds[1], box.bounds[3]; ky = TALL / (high - low)
    kx = min(ky, WIDEST / max(gs[cmap[ord(c)]].width for c in '0123456789')); body = []
    for ch in '0123456789.:%+-':
        if ord(ch) not in cmap: continue
        name = cmap[ord(ch)]; rec = DecomposingRecordingPen(gs); gs[name].draw(Cu2QuPen(rec, max_err=1.0, all_quadratic=True)); cur, out = None, []
        for op, p in rec.value:
            if op == 'moveTo': cur = [(p[0], 1)]; out.append(cur)
            elif op == 'lineTo': cur.append((p[0], 1))
            elif op == 'qCurveTo' and p[-1] is None: out.append([(q, 0) for q in p[:-1]])   # a closed line without a corner
            elif op == 'qCurveTo': cur.extend((q, 0) for q in p[:-1]); cur.append((p[-1], 1))
            elif op not in ('closePath', 'endPath'): raise SystemExit(op)
        for x in out:   # the reader wants one point on the line
            if not any(t for _, t in x): (a, _), (b, _) = x[-1], x[0]; x.insert(0, (((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), 1))
        wide = round(gs[name].width * kx); r = struct.pack('<HHHB', ord(ch), wide, wide, len(out))
        for x in out:
            assert len(x) < 256, (file, ch, len(x)); bits = bytearray((len(x) + 3) // 4); px = py = 0
            for i, (_, t) in enumerate(x): bits[i >> 2] |= t << ((i & 3) * 2)
            r += bytes([len(x)]) + bits
            for (a, b), _ in x:
                u, v = round(a * kx), round((b - low) * ky); r += var(u - px) + var(v - py) + b'\0\0'; px, py = u, v
        body.append(r)
    return b'BLT1' + struct.pack('<HhH', UP, 0, len(body)) + b''.join(body)
raw = b'BLF1' + bytes([len(FACES)])
for who, file in FACES.items(): one = pack(file); raw += bytes([len(who)]) + who.encode() + struct.pack('<I', len(one)) + one
z = zlib.compressobj(9, zlib.DEFLATED, -15); packed = z.compress(raw) + z.flush(); print('raw', len(raw), 'packed', len(packed))
for e in ('basic/SeasonRecap', 'ai/SeasonRecapAI'): (root / e / 'infm/board-figures.bin').write_bytes(packed)
