#!/usr/bin/env python3
"""The web overlays of the competition sets and the calm sets (comp-sets-v1, comp-lux-v1): dev/ovt/<id>.css from one template (comp.tpl.css), the colours and the field patterns of CompArt.cs.
usage: comp.py <folder with <id>-p.ppm and <id>-f.ppm> [ids]   (LOOK_FIELDS=<folder> dotnet run --project dev/boardart/looks -- x x); then node dev/ovt/build.cjs"""
import base64, io, pathlib, re, sys
from PIL import Image
here = pathlib.Path(__file__).resolve().parent; src = pathlib.Path(sys.argv[1])
cs = (here.parents[1] / 'basic/SeasonRecap/src/SeasonReview/CompArt.cs').read_text()
FACE = {'isle': 'ss', 'manga': 'bhs-l', 'fcut': 'mt', 'liga': 'br', 'dlab': 'bs', 'nova': 'an', 'road': 'of', 'facup': 'bc', 'copa': 'ao', 'sce': 'ub', 'dsc': 'bo'}
MORE = {'term': '.ht-pop[data-ovt=term] .ht-pk .d{border-radius:0}\n'}   # a set's own lines after the shared ones
def svg(w, h, body): return "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + '%g %g' % (w, h) + "' preserveAspectRatio='none'%3E" + body.replace('<', '%3C').replace('>', '%3E').replace('#', '%23').replace('"', "'") + '%3C/svg%3E")'
def edge(kind, trim, bg, w=206, h=274):
    """comp-look-v1: where the photo of the scorer card ends (BoardArt.Cast.cs Past()): the plate past the seam and the trim before it; the photo stands under it"""
    ink = '<linearGradient id="t" x1="0" x2="0" y1="0" y2="1">%s</linearGradient>' % ''.join('<stop offset="%g" stop-color="%s"/>' % (k / max(1, len(trim) - 1), c) for k, c in enumerate(trim))
    if kind == 'disc':
        r = h * .66; cx = w - 2 - r; ring = 'M%g -9A%g %g 0 0 1 %g %g' % (cx, r, r, cx, h + 9); mid = h / 2
        arc = lambda q: 'M%g %gA%g %g 0 0 1 %g %g' % (cx, mid - q, q, q, cx, mid + q)
        return svg(w, h, ink + '<path d="%sH%gV%gz" fill="%s"/><path d="%s" fill="none" stroke="url(#t)" stroke-width="7"/>' % (arc(r), w + 1, mid - r, bg, arc(r - 3.5)))
    wide, seam = {'bolt': (17, [(w - 4, 0), (w - 16, h / 2), (w - 3, h / 2), (w - 18, h)]), 'slant': (13, [(w, 0), (w - 40, h)]), 'bar': (7, [(w - 6, 0), (w - 6, h)])}[kind]
    line = lambda q: 'L'.join('%g %g' % (x, y) for x, y in q)
    return svg(w, h, ink + '<path d="M%sL%g %gL%g 0z" fill="%s"/><path d="M%sL%sz" fill="url(#t)"/>' % (line(seam), w + 1, h, w + 1, bg, line(seam), line([(x - wide, y) for x, y in reversed(seam)])))
def bolt(bg, w=152, h=104): return svg(w, h, '<path d="M-1 0L47 0L24 52L38 52L14 104L-1 104z" fill="%s"/>' % bg)
def cast(i, v):
    """his photo at the left on the colour of his club (mod-ovt.js club()), the words at the right"""
    q = '#ovScorer[data-ovt=%s] .fjl ' % i
    b = '#stBoard[data-ovt=%s] #ovBoard .pn .cr' % i   # the crest in the middle of its ring, 92 of 152 as inside FM
    return (b + '{right:28px}@container (max-width:520px){' + b + '{right:7px}}\n' + q + '.fl-L{margin-left:212px;width:auto;padding-right:12px}' + q + '.fl-P{left:0;right:auto;width:206px;clip-path:none}' + q + '.fl-P img[data-p]{object-position:50% 100%;object-fit:cover;left:-16px;top:auto;bottom:0;height:86%}' + q + '.fl-P span img{left:40px}\n'
        + q + '.fl-P:after{content:"";position:absolute;z-index:2;inset:0 -1px 0 0;width:auto;height:auto;border-radius:0;opacity:1;clip-path:none;background:' + edge(v['edge'], v['trim'], v['bg']) + ' 0 0/100% 100%}' + q + '.fl-P b{left:16px;right:auto;z-index:3;color:var(--ki,#fff)}\n'
        + '#ovScorer[data-ovt=%s]{--bg:%s}' % (i, v['bg']) + q + '.fl-t{color:%s}\n' % v['soft']
        + '@media(prefers-reduced-motion:no-preference){#ovScorer[data-ovt=%s] .fjl:not(.st) .fl-P{animation:ovtCs .5s .12s cubic-bezier(.2,.8,.2,1) both}}@keyframes ovtCs{from{transform:translateX(-90px);opacity:0}}\n' % i)
MORE['pixel'] = '#stBoard[data-ovt=pixel] #ovBoard{position:relative}:is(#stBoard[data-ovt=pixel] #ovBoard,#ovScorer[data-ovt=pixel] .fjl,#ovCapS[data-ovt=pixel] .cs):after{content:"";position:absolute;z-index:3;inset:0;border:1px solid #b79a5e;pointer-events:none}\n'   # a thin gold edge, as inside FM
OWN = {}
# 응원 머플러 (knit-set-v1, CompArt.Dye): the club's yarn comes from the page (mod-ovt.js club()), so its colours are names here; YARN = name: the red it is drawn in before the page has said.
YARN = {'nk': '#b5101f', 'nh': '#b51020', 'nl': '#630811', 'nr': '#f0d3cd'}
def stitches(rows, w=7, h=6):
    """one column of V stitches, rows of them on top of each other; laid side by side it is knitted cloth"""
    d = ''.join('M0 %gL%g %gL%g %g' % (y, w / 2, y + h * .65, w, y) for y in (h * (k - .5) for k in range(rows + 2)))
    return "url(\"data:image/svg+xml,%%3Csvg xmlns='http://www.w3.org/2000/svg' width='%g' height='%g'%%3E%%3Cpath fill='none' stroke='%%23000' stroke-opacity='.2' stroke-width='1.3' d='%s'/%%3E%%3C/svg%%3E\")" % (w, h * rows, d)
def bars(w): return 'repeating-linear-gradient(90deg,%s 0 %gpx,#f3ead8 %gpx %gpx)' % (YARN['nk'], w, w, 2 * w)
OWN['knit'] = dict(face='manga', light=True, round='6', bg='#fbf6ec', head=YARN['nk'], tag='#ffffff', ink='#2a1a17', soft='#5c4d46', cell='#f0e6d3', line='#dccfb6', hot=YARN['nh'], theirs='#857c72', track='#e4dac6', row=YARN['nr'], mark='#1f6a48', bad='#9c1f18',
                   fill=YARN['nh'], fillink='#ffffff', low=YARN['nl'], rule=['f3ead8'], num=YARN['nh'], side=YARN['nk'], pn='radial-gradient(circle at 76px 52px,#fbf6ec 42.5px,transparent 43.5px),' + stitches(4) + ',' + bars(25),
                   fd='linear-gradient(#f3ead8,#f3ead8) 0 100%/100% 65px no-repeat,' + stitches(4) + ',' + bars(41))
MORE['knit'] = """:is(.mrcard,.ht-pop)[data-ovt=knit]{--hk:#f3ead8;--hkc:@@nh@@;--hr:#f3ead8;--hrc:@@nh@@}
:is(#stBoard,#ovCapS)[data-ovt=knit]{--bg:linear-gradient(#f3ead8,#f3ead8) 0 23px/100% 1px no-repeat,@@s4@@ 0 0 repeat-x,linear-gradient(@@nk@@ 24px,#fbf6ec 24px)}#ovScorer[data-ovt=knit]{--bg:linear-gradient(#f3ead8,#f3ead8) 0 42px/100% 1px no-repeat,@@s7@@ 0 0 repeat-x,linear-gradient(@@nk@@ 43px,#fbf6ec 43px)}
#ovScorer[data-ovt=knit] .fjl .fl-P:after{content:"";position:absolute;z-index:2;inset:auto 0 0;width:auto;height:62px;border-radius:0;opacity:1;clip-path:none;background:@@s4@@,@@nk@@}#ovScorer[data-ovt=knit] .fjl .fl-P b{z-index:3}
@container (max-width:520px){#stBoard[data-ovt=knit]{--pn:radial-gradient(circle at 50px 54px,#fbf6ec 35.5px,transparent 36.5px),@@s4@@,@@b16@@}}
""".replace('@@s4@@', stitches(4)).replace('@@s7@@', stitches(7)).replace('@@b16@@', bars(16)).replace('@@nk@@', YARN['nk']).replace('@@nh@@', YARN['nh'])
# 카드 섹션 and 입장권 (card-ticket-v1): dyed in the same yarn. cards() is the stand: small square cards, some a tone off, over two slanted colours
def cards(a, b):
    size, n = 8, 10; r = lambda i, j: (i * 73 + j * 151 + i * j * 17) % 11
    body = ''.join('<path fill="%s" fill-opacity="%s" d="M%g %gh8v8h-8z"/>' % ('#000' if r(i, j) < 3 else '#fff', ('.08', '.15', '.21')[r(i, j)] if r(i, j) < 3 else '.12', i * size, j * size) for i in range(n) for j in range(n) if r(i, j) < 3 or r(i, j) > 8)
    body += '<path stroke="#0d0e12" d="%s"/>' % ''.join('M0 %gH80M%g 0V80' % (k * size + .5, k * size + .5) for k in range(n))
    tile = svg(80, 80, body).replace("preserveAspectRatio='none'", "width='80' height='80'")
    return '%s,repeating-linear-gradient(142deg,%s 0 %gpx,#f4f2ec %gpx %gpx)' % (tile, YARN['nk'], a, a, a + b)
def patch(x, y, r, c): return 'linear-gradient(%s,%s) %gpx %gpx/%gpx %gpx no-repeat,' % (c, c, x, y, r, r)
def holes(c): return 'radial-gradient(circle at 4px 4.5px,%s 2px,transparent 2.6px) 0 0/9px 9px repeat-y,' % c
OWN['tifo'] = dict(face='facup', light=False, round='6', bg='#15171d', head='#15171d', tag='#f4f2ec', ink='#f6f4ee', soft='#c9ccd4', cell='#242830', line='#3a3f4a', hot='#f2c230', theirs='#9298a6', track='#444957', row='#343845', mark='#8fd6a0', bad='#ff9a86',
                   fill='#f2c230', fillink='#15171d', low='#0d0e12', rule=['3a3f4a'], num='#f6f4ee', side='#15171d', pn=patch(42, 18, 68, '#15171d') + cards(30, 24), fd=cards(40, 32))
MORE['tifo'] = """:is(#stBoard,#ovCapS,#ovScorer)[data-ovt=tifo]{--rl:@@nk@@}#ovScorer[data-ovt=tifo] .fjl .fl-P:after{content:"";position:absolute;z-index:2;inset:auto 0 0 auto;width:84px;height:56px;border-radius:0;opacity:1;clip-path:none;background:#15171d}#ovScorer[data-ovt=tifo] .fjl .fl-P b{z-index:3}
@container (max-width:520px){#stBoard[data-ovt=tifo]{--pn:@@small@@}}
""".replace('@@nk@@', YARN['nk']).replace('@@small@@', patch(20, 26, 56, '#15171d') + cards(30, 24))
OWN['tick'] = dict(face='facup', light=True, round='4', bg='#f6f0e4', head='#f6f0e4', tag='#1a1917', ink='#1a1917', soft='#5b554c', cell='#fffdf8', line='#cfc5b0', hot=YARN['nh'], theirs='#857c6c', track='#d9cfbb', row=YARN['nr'], mark='#1f6a48', bad='#9c1f18',
                   fill=YARN['nh'], fillink='#ffffff', low='#1a1917', rule=['cfc5b0'], num='#1a1917', side=YARN['nk'], pn=patch(42, 18, 68, '#f6f0e4') + holes('#f6f0e4') + YARN['nk'], fd=holes('#f6f0e4') + YARN['nk'])
MORE['tick'] = """#ovScorer[data-ovt=tick] .fjl .fl-P{clip-path:none;width:212px}#ovScorer[data-ovt=tick] .fjl .fl-P b{color:#fff;top:10px;bottom:auto}:is(.mrcard,.ht-pop)[data-ovt=tick]{--hb:@@h@@@@nk@@;--hi:#fff;--hn:#fff;--hk:#f6f0e4;--hkc:#1a1917;--hr:#f6f0e4;--hrc:#1a1917;--hs:#fff}
@container (max-width:520px){#stBoard[data-ovt=tick]{--pn:@@small@@}}
""".replace('@@h@@', 'radial-gradient(circle at 4.5px 100%,#f6f0e4 2.2px,transparent 2.8px) 0 100%/9px 5px repeat-x,').replace('@@small@@', patch(20, 26, 56, '#f6f0e4') + holes('#f6f0e4') + YARN['nk']).replace('@@nk@@', YARN['nk'])
# 구단 다큐 (docu-set-v1): the newspaper's own night photographs, the ones the theme claude-docu shows
MORE['docu'] = """#stBoard[data-ovt=docu]{--pn:linear-gradient(90deg,#0d0c0f,rgba(13,12,15,.15) 55%),url(/np-stad.webp) 62% 40%/auto 190%}#ovScorer[data-ovt=docu] .fjl .fl-P{clip-path:none;background:linear-gradient(90deg,#0d0c0f,rgba(13,12,15,0) 45%),linear-gradient(transparent 60%,rgba(13,12,15,.75)),url(/np-stad.webp) 66% 50%/auto 100%}
#ovScorer[data-ovt=docu] .fjl .fl-P:after{content:"";position:absolute;z-index:2;inset:auto 0 0;width:auto;height:96px;border-radius:0;opacity:1;clip-path:none;background:linear-gradient(transparent,rgba(13,12,15,.88))}#ovScorer[data-ovt=docu] .fjl .fl-P b{z-index:3}
:is(.mrcard,.ht-pop)[data-ovt=docu]{--hb:linear-gradient(90deg,rgba(13,12,15,.9) 20%,rgba(13,12,15,.35)),linear-gradient(transparent 50%,#0d0c0f),url(/np-stad.webp) 50% 45%/cover}
"""
only = sys.argv[2:]   # ids, or none for all
TPL = (here / 'comp.tpl.css').read_text()
def web(f):
    im = Image.open(src / f).convert('RGB'); a, b = io.BytesIO(), io.BytesIO(); im.save(a, 'WEBP', quality=72, method=6); im.quantize(16).convert('RGB').save(b, 'WEBP', lossless=True, method=6)   # flat shapes: few colours often weigh less
    return 'url("data:image/webp;base64,' + base64.b64encode(min(a.getvalue(), b.getvalue(), key=len)).decode() + '")'
def lum(h):
    r = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; r = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in r]; return .2126 * r[0] + .7152 * r[1] + .0722 * r[2]
def mix(a, b, t): return ''.join('%02x' % round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t) for i in (0, 2, 4))
def sets():
    for m in () if only and set(only) <= set(OWN) else re.finditer(r'new\(\) \{ Id = "(\w+)"(.*?)Rule = new\[\] \{([^}]*)\}', cs, re.S):
        i, body, rule = m.groups(); v = {k.lower(): '#' + x for k, x in re.findall(r'(\w+) = 0x([0-9a-f]{6})', body)}
        v.update(face=re.search(r'Face = "(\w+)"', body).group(1), light='Light = false' not in body, round=re.search(r'Round = (\d+)f', body).group(1), rule=re.findall(r'0x([0-9a-f]{6})', rule))
        for k in 'Band', 'Trim':
            m = re.search(k + r' = new\[\] \{([^}]*)\}', body); v[k.lower()] = ['#' + x for x in re.findall(r'0x([0-9a-f]{6})', m.group(1))] if m else None
        m = re.search(r'Edge = "(\w+)"', body); v['edge'] = m.group(1) if m else None
        v['pn'], v['fd'] = web(i + '-p.ppm') + ' 50%/cover no-repeat', web(i + '-f.ppm') + ' 50%/cover no-repeat'
        if v['edge']: v['fd'] = 'var(--kc)'
        if v['edge'] == 'bolt': v['pn'] = bolt(v['bg']) + ' 0 0/100% 100% no-repeat,linear-gradient(' + ','.join(v['trim']) + ')'   # the plate of the board starts with the same lightning
        yield i, v
    yield from OWN.items()
for i, v in sets():
    if only and i not in only: continue
    light, n, f = v['light'], len(v['rule']), FACE.get(v['face']); v['id'] = i; v['r2'] = str(min(8, int(v['round'])))
    v['rule'] = 'linear-gradient(90deg,' + ','.join('#%s %g%% %g%%' % (c, 100 * k / n, 100 * (k + 1) / n) for k, c in enumerate(v['rule'])) + ')' if n > 1 else 'linear-gradient(#%s,#%s)' % (v['rule'][0], v['rule'][0])
    con = lambda a, b: (max(lum(a[1:]), lum(b[1:])) + .05) / (min(lum(a[1:]), lum(b[1:])) + .05); side = v.get('side', v['bg']); v['no'] = next(c for c in (v['tag'], '#ffffff', v['low'], '#111111') if con(c, side) >= 4.5)   # the shirt number on the field
    v['font'] = '@font SC-%s %s\n' % (i, f) if f else ''; v['ff'] = 'SC-%s,' % i if f else ''; v['rowfig'] = '14' if f == 'ub' else '16' if f in ('mt', 'fg', 'of', 'bo', None) else '18'; v['rowwide'] = '42' if f == 'ub' else '38'
    chip = v['fill'] != v['head']; v['chip'], v['chipink'] = (v['fill'], v['fillink']) if chip else (v['low'], '#ffffff'); v['old'] = '#' + mix(v['track'][1:], v['theirs'][1:], .5)
    v.setdefault('num', v['ink'] if light else v['hot']); v['warnbar'] = v['bad']; v['disc'], v['hotink'] = (v['ink'], '#fff') if light else (v['head'], v['head']); v['capbg'] = v['head'] if light else v['bg']; v['capink'] = v['tag'] if light else v['ink']; v['headbg'] = 'linear-gradient(160deg,%s)' % ','.join(v['band']) if v.get('band') else v['head']; v['top'] = 'linear-gradient(90deg,%s) 0 0/100%% 24px no-repeat,%s' % (','.join(v['band']), v['bg']) if v.get('band') else 'linear-gradient(%s 24px,%s 24px)' % (v['head'], v['bg'])
    css = re.sub(r'@@(\w+)@@', lambda q: v[q.group(1)], TPL); css += (cast(i, v) if v.get('edge') else '') + MORE.get(i, '')
    if i in ('knit', 'tifo', 'tick'): css = re.sub('|'.join(YARN.values()), lambda q: 'var(--%s,%s)' % ({x: k for k, x in YARN.items()}[q.group()], q.group()), css)
    (here / (i + '.css')).write_text(css); print(i, len(css))
