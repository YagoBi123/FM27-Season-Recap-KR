#!/usr/bin/env python3
"""The web overlays of the competition sets and the calm sets (comp-sets-v1, comp-lux-v1): dev/ovt/<id>.css from one template (comp.tpl.css), the colours and the field patterns of CompArt.cs.
usage: comp.py <folder with <id>-p.ppm and <id>-f.ppm>   (LOOK_FIELDS=<folder> dotnet run --project dev/boardart/looks -- x x); then node dev/ovt/build.cjs"""
import base64, io, pathlib, re, sys
from PIL import Image
here = pathlib.Path(__file__).resolve().parent; src = pathlib.Path(sys.argv[1])
cs = (here.parents[1] / 'basic/SeasonRecap/src/SeasonReview/CompArt.cs').read_text()
FACE = {'fcut': 'mt', 'liga': 'br', 'dlab': 'bs', 'nova': 'an', 'road': 'of', 'facup': 'bc', 'copa': 'ao', 'isle': 'fg', 'sce': 'ub', 'dsc': 'bo'}
MORE = {'term': '.ht-pop[data-ovt=term] .ht-pk .d{border-radius:0}\n'}   # a set's own lines after the shared ones
# The two sets drawn by hand inside FM (BoardArt.Dress.cs): their colours, and their field as a small drawing over the club's colour or a glow.
def svg(w, h, body): return "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + '%g %g' % (w, h) + "' preserveAspectRatio='none'%3E" + body.replace('<', '%3C').replace('>', '%3E').replace('#', '%23').replace('"', "'") + '%3C/svg%3E")'
def bolt(w, h, x, plate_left, thick):
    """the lightning seam: the plate on one side of it, the bright line on it"""
    a, b, m = h * .16, h * .15, h / 2; pts = [(x + a, 0), (x - b / 2, m), (x + b / 2, m), (x - a, h)]; far = -1 if plate_left else w + 1
    d = 'M%g 0L%s L%g %g' % (far, ' '.join('%g %g' % p for p in pts), far, h); t = thick
    q = [(pts[0][0] - t, 0), (pts[0][0] + t, 0), (pts[1][0] + t * 1.6, m - t / 2), (pts[2][0] + t, m - t / 2), (pts[3][0] + t, h), (pts[3][0] - t, h), (pts[2][0] - t * 1.6, m + t / 2), (pts[1][0] - t, m + t / 2)]
    return svg(w, h, '<path d="%sz" fill="#37003c"/><path d="M%sz" fill="#00ff85"/>' % (d, 'L'.join('%g %g' % p for p in q)))
def stars(w, h, x, y, r):
    """five thin outlines of one star, each a little smaller"""
    import math; one = 'M' + 'L'.join('%.1f %.1f' % (q * math.sin(k * math.pi / 5), -q * math.cos(k * math.pi / 5)) for k, q in ((k, 100 if k % 2 == 0 else 45) for k in range(10))) + 'z'
    return svg(w, h, '<g fill="none" stroke="#9fd8ff" stroke-width="1" stroke-opacity=".5" stroke-linejoin="round" transform="translate(%g %g)">' % (x, y) + ''.join('<path vector-effect="non-scaling-stroke" transform="scale(%.3f)" d="%s"/>' % (r / 100 * (1 - .07 * k), one) for k in range(5)) + '</g>')
MORE['pixel'] = '#stBoard[data-ovt=pixel] #ovBoard{position:relative}:is(#stBoard[data-ovt=pixel] #ovBoard,#ovScorer[data-ovt=pixel] .fjl,#ovCapS[data-ovt=pixel] .cs):after{content:"";position:absolute;z-index:3;inset:0;border:1px solid #b79a5e;pointer-events:none}\n'   # a thin gold edge, as inside FM
GLOW = 'radial-gradient(circle at 60% 50%,#1c2fb4,#101a78 45%,#0a1150)'
OWN = {'isle': dict(face='isle', light=False, round='10', bg='#37003c', head='#37003c', tag='#ffffff', ink='#ffffff', soft='#dcc8df', cell='#4a1750', line='#7d5183', hot='#00ff85', theirs='#a883ae', track='#57215e', row='#64286c', mark='#e4ff1a', bad='#ff7aa8',
                    fill='#00ff85', fillink='#37003c', low='#ffffff', rule=['37003c'], num='#ffffff', pn=bolt(152, 104, 34, True, 3) + ' 0 0/100% 100% no-repeat,var(--kc)', fd='var(--kc)', side='#37003c'),
       'nova': dict(face='nova', light=False, round='0', bg='#0b1354', head='#070c33', tag='#ffffff', ink='#ffffff', soft='#c3ccf5', cell='#141d66', line='#4f5aa0', hot='#9fd8ff', theirs='#7380c9', track='#1d2768', row='#223091', mark='#9fd8ff', bad='#ff9ac4',
                    fill='#ffffff', fillink='#070c33', low='#ffffff', rule=['070c33'], num='#ffffff', pn=stars(152, 104, 92, 56, 62) + ' 0 0/100% 100% no-repeat,' + GLOW, fd=stars(244, 274, 146, 140, 150) + ' 0 0/100% 100% no-repeat,' + GLOW)}
MORE['isle'] = """#ovScorer[data-ovt=isle] .fjl .fl-L{margin-left:212px;width:auto;padding-right:12px}#ovScorer[data-ovt=isle] .fjl .fl-P{left:0;right:auto;width:206px;clip-path:none}#ovScorer[data-ovt=isle] .fjl .fl-P img[data-p]{object-position:50% 100%;object-fit:cover;left:-16px;top:auto;bottom:0;height:86%}#ovScorer[data-ovt=isle] .fjl .fl-P span img{left:40px}
#ovScorer[data-ovt=isle] .fjl .fl-P:after{content:"";position:absolute;z-index:2;inset:0 -1px 0 0;width:auto;height:auto;border-radius:0;opacity:1;clip-path:none;background:@@seam@@ 0 0/100% 100%}#ovScorer[data-ovt=isle] .fjl .fl-P b{left:16px;right:auto;z-index:3}
@media(prefers-reduced-motion:no-preference){#ovScorer[data-ovt=isle] .fjl:not(.st) .fl-P{animation:ovtCs .5s .12s cubic-bezier(.2,.8,.2,1) both}}@keyframes ovtCs{from{transform:translateX(-90px);opacity:0}}
""".replace('@@seam@@', bolt(206, 274, 179, False, 4))
MORE['nova'] = """#ovScorer[data-ovt=nova] .fjl .fl-P{clip-path:none;-webkit-mask:linear-gradient(90deg,transparent,#000 40%);mask:linear-gradient(90deg,transparent,#000 40%)}
"""
TPL = (here / 'comp.tpl.css').read_text()
def web(f):
    im = Image.open(src / f).convert('RGB'); a, b = io.BytesIO(), io.BytesIO(); im.save(a, 'WEBP', quality=72, method=6); im.quantize(16).convert('RGB').save(b, 'WEBP', lossless=True, method=6)   # flat shapes: few colours often weigh less
    return 'url("data:image/webp;base64,' + base64.b64encode(min(a.getvalue(), b.getvalue(), key=len)).decode() + '")'
def lum(h):
    r = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; r = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in r]; return .2126 * r[0] + .7152 * r[1] + .0722 * r[2]
def mix(a, b, t): return ''.join('%02x' % round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t) for i in (0, 2, 4))
def sets():
    for m in re.finditer(r'new\(\) \{ Id = "(\w+)"(.*?)Rule = new\[\] \{([^}]*)\}', cs, re.S):
        i, body, rule = m.groups(); v = {k.lower(): '#' + x for k, x in re.findall(r'(\w+) = 0x([0-9a-f]{6})', body)}
        v.update(face=re.search(r'Face = "(\w+)"', body).group(1), light='Light = false' not in body, round=re.search(r'Round = (\d+)f', body).group(1), rule=re.findall(r'0x([0-9a-f]{6})', rule))
        v['pn'], v['fd'] = web(i + '-p.ppm') + ' 50%/cover no-repeat', web(i + '-f.ppm') + ' 50%/cover no-repeat'; yield i, v
    yield from OWN.items()
for i, v in sets():
    light, n, f = v['light'], len(v['rule']), FACE.get(v['face']); v['id'] = i; v['r2'] = str(min(8, int(v['round'])))
    v['rule'] = 'linear-gradient(90deg,' + ','.join('#%s %g%% %g%%' % (c, 100 * k / n, 100 * (k + 1) / n) for k, c in enumerate(v['rule'])) + ')' if n > 1 else 'linear-gradient(#%s,#%s)' % (v['rule'][0], v['rule'][0])
    con = lambda a, b: (max(lum(a[1:]), lum(b[1:])) + .05) / (min(lum(a[1:]), lum(b[1:])) + .05); side = v.get('side', v['bg']); v['no'] = next(c for c in (v['tag'], '#ffffff', v['low'], '#111111') if con(c, side) >= 4.5)   # the shirt number on the field
    v['font'] = '@font SC-%s %s\n' % (i, f) if f else ''; v['ff'] = 'SC-%s,' % i if f else ''; v['rowfig'] = '14' if f == 'ub' else '16' if f in ('mt', 'fg', 'of', 'bo', None) else '18'; v['rowwide'] = '42' if f == 'ub' else '38'
    chip = v['fill'] != v['head']; v['chip'], v['chipink'] = (v['fill'], v['fillink']) if chip else (v['low'], '#ffffff'); v['old'] = '#' + mix(v['track'][1:], v['theirs'][1:], .5)
    v.setdefault('num', v['ink'] if light else v['hot']); v['warnbar'] = v['bad']; v['disc'], v['hotink'] = (v['ink'], '#fff') if light else (v['head'], v['head']); v['capbg'] = v['head'] if light else v['bg']; v['capink'] = v['tag'] if light else v['ink']; v['edge'] = ';box-shadow:inset 0 0 0 2px %s' % v['frame'] if 'frame' in v else ''
    css = re.sub(r'@@(\w+)@@', lambda q: v[q.group(1)], TPL); css += MORE.get(i, ''); (here / (i + '.css')).write_text(css); print(i, len(css))
