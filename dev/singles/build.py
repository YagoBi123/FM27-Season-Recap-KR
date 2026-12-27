#!/usr/bin/env python3
"""The coin shop's single pieces for FM: live/mod-singles.js (drawings) -> infm/singles.bin of both editions, read by src/SeasonReview/Singles.cs.
python3 dev/singles/build.py <PretendardVariable.woff2>      needs: node, pip install picosvg fonttools brotli
Every drawing becomes plain filled outlines (strokes, turns and letters worked out here), so FM paints them sharp at any size with one small painter."""
import json, os, re, struct, subprocess, sys, zlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from picosvg.svg import SVG
from picosvg.svg_types import SVGLinearGradient
from picosvg.geometric_types import Point

here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '../..')
font = instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 900}); glyphs = font.getGlyphSet(); cmap = font.getBestCmap(); em = font['head'].unitsPerEm
FIELDS = 'Bg Bg2 Head Tag Cell Line Ink Soft Dim Hot Mark Bad Fill FillInk Track Row Theirs Low Side Rule Num Ring'.split()
KINDS = ['cap', 'pp', 'other', 'top', 'fjc', 'frame']; Q = 16; FLAT = .07

def letters(m):
    a = dict(re.findall(r'([\w-]+)="([^"]*)"', m.group(1))); size = float(a['font-size']) / em; names = [cmap[ord(c)] for c in m.group(2)]
    x = float(a['x']); wide = sum(glyphs[n].width for n in names) * size; x -= wide / 2 if a['text-anchor'] == 'middle' else wide if a['text-anchor'] == 'end' else 0
    d = ''
    for n in names:
        pen = SVGPathPen(glyphs, lambda v: '%.2f' % v); glyphs[n].draw(TransformPen(pen, (size, 0, 0, -size, x, float(a['y'])))); d += pen.getCommands(); x += glyphs[n].width * size
    return '<path d="%s" fill="%s"/>' % (d, a['fill'])

def flat(path):   # contours of points, curves cut until they are nearly straight
    out, cur, at = [], [], (0., 0.)
    def cubic(p0, p1, p2, p3, deep=0):
        far = max(abs(p1[0] * 3 - p0[0] * 2 - p3[0]), abs(p2[0] * 3 - p3[0] * 2 - p0[0])) + max(abs(p1[1] * 3 - p0[1] * 2 - p3[1]), abs(p2[1] * 3 - p3[1] * 2 - p0[1]))
        if far < FLAT * 8 or deep > 7: cur.append(p3); return
        h = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); a, b, c = h(p0, p1), h(p1, p2), h(p2, p3); d, e = h(a, b), h(b, c); f = h(d, e); cubic(p0, a, d, f, deep + 1); cubic(f, e, c, p3, deep + 1)
    for cmd, v in path.arcs_to_cubics().explicit_lines().expand_shorthand().absolute():
        if cmd == 'M':
            if len(cur) > 2: out.append(cur)
            at = (v[0], v[1]); cur = [at]
        elif cmd == 'L': at = (v[0], v[1]); cur.append(at)
        elif cmd == 'Q': c = (v[0], v[1]); e = (v[2], v[3]); cubic(at, tuple(at[i] + (c[i] - at[i]) * 2 / 3 for i in (0, 1)), tuple(e[i] + (c[i] - e[i]) * 2 / 3 for i in (0, 1)), e); at = e
        elif cmd == 'C': cubic(at, (v[0], v[1]), (v[2], v[3]), (v[4], v[5])); at = (v[4], v[5])
        elif cmd in 'Zz':
            if len(cur) > 2: out.append(cur)
            at = cur[0] if cur else at; cur = []
        else: raise ValueError(cmd)
    if len(cur) > 2: out.append(cur)
    return out

def steps(ring):   # a ring as steps from point to point, seven bits a byte; equal points fall together
    pts = []
    for p in ring:
        q = (round(p[0] * Q), round(p[1] * Q))
        if not pts or q != pts[-1]: pts.append(q)
    b = bytearray(struct.pack('<H', len(pts))); x = y = 0
    for q in pts:
        for v in (q[0] - x, q[1] - y):
            v = v * 2 if v >= 0 else -v * 2 - 1
            while v > 127: b.append(v & 127 | 128); v >>= 7
            b.append(v)
        x, y = q
    return bytes(b)

def colour(s): s = s.lstrip('#'); s = ''.join(c * 2 for c in s) if len(s) == 3 else s; return int(s[:6], 16)
def cover(s): s = s.lstrip('#'); return int(s[6:8], 16) / 255 if len(s) == 8 else 1.

def layer(l):
    text = re.sub(r'<text ([^>]*)>([^<]*)</text>', letters, l['svg']); x, y, w, h = l['box']
    if not text: return struct.pack('<H', 0), 0
    text = re.sub(r'(fill|stroke)="(#[0-9a-f]{6})([0-9a-f]{2})"', lambda m: '%s="%s" opacity="%.3f"' % (m[1], m[2], int(m[3], 16) / 255), text)
    svg = SVG.fromstring('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%g %g %g %g">%s</svg>' % (x, y, w, h, text)).topicosvg(ndigits=3)
    grads = {g.id: g for g in (SVGLinearGradient.from_element(e, svg.view_box()) for e in svg.xpath('//svg:linearGradient'))}; stops = {e.get('id'): [(s.get('stop-color'), s.get('offset')) for s in e] for e in svg.xpath('//svg:linearGradient')}
    paths = []
    for shape in svg.shapes():
        rings = [r for r in flat(shape.as_path())]
        if not rings: continue
        if len(rings) == 2:   # a thin turned circle now and then comes back with its hole turning the same way as its rim, and would be painted full
            a, b = rings; box = lambda r: (min(q[0] for q in r), min(q[1] for q in r), max(q[0] for q in r), max(q[1] for q in r)); A, C = box(a), box(b)
            turn = lambda r: sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r)))
            if A[0] < C[0] and A[1] < C[1] and A[2] > C[2] and A[3] > C[3] and turn(a) * turn(b) > 0: rings[1] = b[::-1]
        a = max(0, min(255, round(shape.opacity * shape.fill_opacity * 255))); fill = shape.fill or 'black'
        if fill.startswith('url'):
            g = grads[re.search(r'#([^)]+)', fill)[1]]; m = g.gradientTransform; p, q = m.map_point(Point(g.x1, g.y1)), m.map_point(Point(g.x2, g.y2)); s = stops[g.id]
            head = struct.pack('<BB4h', len(s), a, *(round(v * Q) for v in (p.x, p.y, q.x, q.y))) + b''.join(struct.pack('<I', colour(c)) for c, _ in s)
        else: head = struct.pack('<BBI', 0, a, {'black': 0, 'white': 0xffffff}.get(fill) if fill in ('black', 'white') else colour(fill))
        paths.append(head + struct.pack('<H', len(rings)) + b''.join(steps(r) for r in rings))
    return struct.pack('<H', len(paths)) + b''.join(paths), len(paths)

items = json.loads(subprocess.run(['node', os.path.join(here, 'dump.js')], check=True, stdout=subprocess.PIPE).stdout); out = b'SGL1' + struct.pack('<H', len(items)); n = 0
for it in items:
    out += struct.pack('<B', len(it['id'])) + it['id'].encode() + struct.pack('<BBB', KINDS.index(it['k']), it['light'], it['club']) + struct.pack('<6f', it['round'], it['tl'], it['tw'], *it['p'])
    out += b''.join(struct.pack('<I', colour(it['look'][f])) for f in FIELDS)
    for key in ('bg', 'tail'): b, k = layer(it[key]); out += struct.pack('<I', len(b)) + b; n += k
z = zlib.compressobj(9, zlib.DEFLATED, -15); packed = z.compress(out) + z.flush()
for edition in ('ai/SeasonRecapAI', 'basic/SeasonRecap'): open(os.path.join(root, edition, 'infm/singles.bin'), 'wb').write(packed)
print(len(items), 'pieces', n, 'outlines', len(out), 'bytes', len(packed), 'packed')
