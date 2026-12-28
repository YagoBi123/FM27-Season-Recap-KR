# python3 dev/ovt/figfont.py <source.woff2> <fonts/out.woff2> <letters> : cuts a face down to the letters asked for (figures, or GOAL!), and sets its line so that
# the figures stand in the middle of a line box, as Pretendard's do (display faces often sit high or low). Needs fonttools + brotli.
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
src, out, text = sys.argv[1:4]
o = subset.Options(); o.layout_features = []; o.flavor = 'woff2'
f = subset.load_font(src, o); s = subset.Subsetter(o); s.populate(text='0G'[text[0] == 'G'] + text); s.subset(f)
if 'glyf' in f: g = f['glyf'][f.getBestCmap()[ord('G' if text[0] == 'G' else '0')]]; lo, hi = g.yMin, g.yMax
else:
    from fontTools.pens.boundsPen import BoundsPen
    p = BoundsPen(f.getGlyphSet()); f.getGlyphSet()[f.getBestCmap()[ord('G' if text[0] == 'G' else '0')]].draw(p); lo, hi = p.bounds[1], p.bounds[3]
u = f['head'].unitsPerEm; mid = (lo + hi) / 2; a, d = round(mid + .6 * u), round(mid - .6 * u)
h, w = f['hhea'], f['OS/2']; h.ascent, h.descent, h.lineGap = a, d, 0; w.sTypoAscender, w.sTypoDescender, w.sTypoLineGap = a, d, 0; w.usWinAscent, w.usWinDescent = max(a, 0), max(-d, 0)
f.flavor = 'woff2'; f.save(out); print(out, 'figure', lo, hi, 'of', u)
