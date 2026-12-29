"""The letters that lie on the grass (Core/CastGlyphs.cs), made from Pretendard ExtraBold (SIL Open Font License).
usage: python3 make.py <PretendardVariable.woff2> <CastGlyphs.cs> ...   needs: fonttools brotli skia-pathops mapbox_earcut numpy
Units: 1000 = the height of a capital; y = 0 is the foot. A letter: width | outline;outline… (x,y,x,y…) | corners of its triangles."""
import sys, numpy as np, mapbox_earcut as ec
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
import pathops
from fontTools.pens.recordingPen import DecomposingRecordingPen
CH = "0123456789m%.초번명대골"
f = instantiateVariableFont(TTFont(sys.argv[1]), {"wght": 800}); gs, cmap = f.getGlyphSet(), f.getBestCmap(); cap = f["OS/2"].sCapHeight
def area(p): return sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p)))/2
def inside(q, p):
    c = False
    for i in range(len(p)):
        (x0, y0), (x1, y1) = p[i-1], p[i]
        if (y0 > q[1]) != (y1 > q[1]) and q[0] < (x1-x0)*(q[1]-y0)/(y1-y0)+x0: c = not c
    return c
rows = []
for ch in CH:
    pen = DecomposingRecordingPen(gs); gs[cmap[ord(ch)]].draw(pen); outs, cur = [], []
    for op, a in pen.value:
        if op == "moveTo": cur = [a[0]]
        elif op == "lineTo": cur.append(a[0])
        elif op in ("qCurveTo", "curveTo"):
            seg = []
            if op == "qCurveTo":
                a = list(a); on = cur[-1]
                for i in range(len(a)-1):
                    end = a[-1] if i == len(a)-2 else ((a[i][0]+a[i+1][0])/2, (a[i][1]+a[i+1][1])/2); seg.append((on, a[i], end)); on = end
                for p0, p1, p2 in seg:
                    bend = abs((p1[0]-p0[0])*(p2[1]-p0[1])-(p1[1]-p0[1])*(p2[0]-p0[0]))/max(1, np.hypot(p2[0]-p0[0], p2[1]-p0[1])); n = 1 if bend < cap*.006 else 2 if bend < cap*.03 else 3 if bend < cap*.09 else 4
                    cur += [((1-t)**2*p0[0]+2*t*(1-t)*p1[0]+t*t*p2[0], (1-t)**2*p0[1]+2*t*(1-t)*p1[1]+t*t*p2[1]) for t in np.arange(1, n+1)/n]
            else:
                p0 = cur[-1]; cur += [tuple((1-t)**3*np.array(p0)+3*t*(1-t)**2*np.array(a[0])+3*t*t*(1-t)*np.array(a[1])+t**3*np.array(a[2])) for t in np.arange(1, 5)/4]
        elif op in ("closePath", "endPath"):
            p = [(round(x*1000/cap), round(y*1000/cap)) for x, y in cur]; p = [q for i, q in enumerate(p) if q != p[i-1]]
            if len(p) > 2: outs.append(p)
    path = pathops.Path(); to = path.getPen()   # strokes that lie on each other become one outline
    for p in outs: to.moveTo(p[0]); [to.lineTo(q) for q in p[1:]]; to.closePath()
    path.simplify(fix_winding=True); outs = []
    for part in path.contours:
        p = [(round(a[0][0]), round(a[0][1])) for op, a in part.segments if op in ("moveTo", "lineTo")]; p = [q for i, q in enumerate(p) if q != p[i-1]]
        if len(p) > 2 and abs(area(p)) > 200: outs.append(p)
    # outer outlines first, each with the holes that lie in it
    outer = [p for p in outs if sum(inside(p[0], o) for o in outs if o is not p) % 2 == 0]; order, tris = [], []
    for o in outer:
        o = o if area(o) > 0 else o[::-1]; mine = [o]+[(h if area(h) < 0 else h[::-1]) for h in outs if h not in outer and h[::-1] not in outer and inside(h[0], o)]
        base = sum(len(p) for p in order); order += mine
        tris += [int(i)+base for i in ec.triangulate_float32(np.array(sum(mine, []), np.float32), np.cumsum([len(p) for p in mine]).astype(np.uint32))]
    adv = round(gs[cmap[ord(ch)]].width*1000/cap)
    rows.append((ch, f"{adv}|" + ";".join(",".join(f"{x},{y}" for x, y in p) for p in order) + "|" + ",".join(map(str, tris)))); print(ch, sum(map(len, order)), "corners", len(tris)//3, "triangles")
body = "\n".join(f"            ['{c}'] = \"{d}\"," for c, d in rows)
src = f"""using System.Collections.Generic;

namespace SeasonReview
{{
    /// <summary>grass-cast-v1: the letters that lie on the grass, as outlines and triangles. Made by dev/ov/castglyphs/make.py from Pretendard ExtraBold (SIL Open Font License), never by hand.</summary>
    internal static class CastGlyphs
    {{
        internal static readonly Dictionary<char, string> Raw = new()
        {{
{body}
        }};
    }}
}}
"""
for out in sys.argv[2:]: open(out, "w", encoding="utf-8").write(src)
