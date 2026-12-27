#!/usr/bin/env python3
"""python3 dev/boardart/letters.py <PretendardVariable.woff2>: letters of the cards drawn inside FM (BoardArt.cs) -> infm/board-letters.bin, both editions.
Pretendard is OFL. Outlines, not pictures: small, sharp at every screen size, and one pack holds every weight from 600 to 800 (each point has
two places, the reader goes between them). Letters: the 2,350 common Korean syllables, letters of European names, figures and signs.

File: deflate-raw of "BLT1", em u16, ascent i16, count u16; per letter: code u16, advance600 u16, advance800 u16, contours u8;
per contour: points u8, then the on/off-curve bits, then x600 y600 x800-x600 y800-y600 as signed varints (x600/y600 against the point before)."""
import sys, struct, zlib, pathlib, io
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

root = pathlib.Path(__file__).resolve().parents[2]
ks = [bytes((a, b)).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)]
# rare-letter-v1 (12-27): syllables foreign names and spoken words use beyond those (no last sound, or n l m ng), single jamo (ㅋㅋ ㅠㅠ), Vietnamese letters, money signs
more = [chr(c) for c in range(0xAC00, 0xD7A4) if (c - 0xAC00) % 28 in (0, 4, 8, 16, 21)] + [chr(c) for c in range(0x3131, 0x3164)] + [chr(c) for c in range(0x1EA0, 0x1EFA)] + list('₺₤₹₽₴₫₦₱₪')
chars = [chr(c) for c in range(0x20, 0x7F)] + [chr(c) for c in range(0xA1, 0x180)] + ks + more + list('ŞşȘșȚțƠơƯưẞ–—‘’“”…′·•▲▼△▽↑↓→←−×%힣€₩')
UP = 1000   # units of the pack

def load(w):
    f = TTFont(sys.argv[1]); return instancer.instantiateVariableFont(f, {'wght': w}, optimize=False)
a, b = load(600), load(800); cmap = a.getBestCmap(); ga, gb = a.getGlyphSet(), b.getGlyphSet(); em = a['head'].unitsPerEm; k = UP / em

def outline(gs, name):
    """contours of (x, y, on) quadratic points"""
    pen = DecomposingRecordingPen(gs); gs[name].draw(pen); out = []; cur = None
    for op, p in pen.value:
        if op == 'moveTo': cur = [(p[0], 1)]; out.append(cur)
        elif op == 'lineTo': cur.append((p[0], 1))
        elif op == 'qCurveTo': cur.extend((q, 0) for q in p[:-1]); cur.append((p[-1], 1)) if p[-1] else None
        elif op == 'curveTo': cur.extend(((q, 2) for q in p[:-1])); cur.append((p[-1], 1))
    return out
def var(n):
    n = n * 2 if n >= 0 else -n * 2 - 1; r = b''
    while n > 127: r += bytes([n & 127 | 128]); n >>= 7
    return r + bytes([n])
body, seen, kinds = [], set(), set()
for ch in chars:
    c = ord(ch)
    if c in seen or c not in cmap: continue
    seen.add(c); name = cmap[c]; A, B = outline(ga, name), outline(gb, name)
    assert [[t for _, t in x] for x in A] == [[t for _, t in x] for x in B], ch
    A = [x for x in A]; r = struct.pack('<HHHB', c, round(ga[name].width * k), round(gb[name].width * k), len(A))
    for x, y in zip(A, B):
        n = len(x); assert n < 256, (ch, n)
        kinds |= {t for _, t in x}
        bits = bytearray((n + 3) // 4)
        for i, (_, t) in enumerate(x): bits[i >> 2] |= t << ((i & 3) * 2)
        r += bytes([n]) + bits; px = py = 0
        for (p, _), (q, _) in zip(x, y):
            u = [round(v * k) for v in (*p, *q)]
            r += var(u[0] - px) + var(u[1] - py) + var(u[2] - u[0]) + var(u[3] - u[1]); px, py = u[0], u[1]
    body.append(r)
raw = b'BLT1' + struct.pack('<HhH', UP, round(a['hhea'].ascent * k), len(body)) + b''.join(body)
z = zlib.compressobj(9, zlib.DEFLATED, -15); packed = z.compress(raw) + z.flush()
print(len(body), 'letters', kinds, 'raw', len(raw), 'packed', len(packed))
for e in ('basic/SeasonRecap', 'ai/SeasonRecapAI'): (root / e / 'infm/board-letters.bin').write_bytes(packed)
