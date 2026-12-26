#!/usr/bin/env python3
"""The web overlays of the 14 competition sets (comp-sets-v1): dev/ovt/<id>.css from one template (comp.tpl.css), the colours and the field patterns of CompArt.cs.
usage: comp.py <folder with <id>-p.ppm and <id>-f.ppm>   (LOOK_FIELDS=<folder> dotnet run --project dev/boardart/looks -- x x); then node dev/ovt/build.cjs"""
import base64, io, pathlib, re, sys
from PIL import Image
here = pathlib.Path(__file__).resolve().parent; src = pathlib.Path(sys.argv[1])
cs = (here.parents[1] / 'basic/SeasonRecap/src/SeasonReview/CompArt.cs').read_text()
FACE = {'fcut': 'mt', 'liga': 'br', 'dlab': 'bs', 'nova': 'an', 'road': 'of', 'facup': 'bc', 'copa': 'ao', 'isle': 'fg', 'sce': 'ub', 'dsc': 'bo'}
DARKFIELD = 'seri bund roar facup lcup copa pokal sce dsc'.split()   # white figures on the field, dark ones on the others
TPL = (here / 'comp.tpl.css').read_text()
def web(f):
    im = Image.open(src / f).convert('RGB'); a, b = io.BytesIO(), io.BytesIO(); im.save(a, 'WEBP', quality=72, method=6); im.quantize(16).convert('RGB').save(b, 'WEBP', lossless=True, method=6)   # flat shapes: few colours often weigh less
    return 'url("data:image/webp;base64,' + base64.b64encode(min(a.getvalue(), b.getvalue(), key=len)).decode() + '")'
def lum(h):
    r = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; r = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in r]; return .2126 * r[0] + .7152 * r[1] + .0722 * r[2]
def mix(a, b, t): return ''.join('%02x' % round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t) for i in (0, 2, 4))
for m in re.finditer(r'new\(\) \{ Id = "(\w+)"(.*?)Rule = new\[\] \{([^}]*)\}', cs, re.S):
    i, body, rule = m.groups(); v = dict(re.findall(r'(\w+) = 0x([0-9a-f]{6})', body)); light = 'Light = false' not in body
    rule = re.findall(r'0x([0-9a-f]{6})', rule); n = len(rule)
    v = {k.lower(): '#' + x for k, x in v.items()}; v['id'] = i; v['round'] = re.search(r'Round = (\d+)f', body).group(1); v['r2'] = str(min(8, int(v['round'])))
    v['rule'] = 'linear-gradient(90deg,' + ','.join('#%s %g%% %g%%' % (c, 100 * k / n, 100 * (k + 1) / n) for k, c in enumerate(rule)) + ')'
    v['font'] = FACE[re.search(r'Face = "(\w+)"', body).group(1)]; v['rowfig'] = '14' if v['font'] == 'ub' else '16' if v['font'] in ('mt', 'fg', 'of', 'bo') else '18'; v['rowwide'] = '42' if v['font'] == 'ub' else '38'; v['no'] = '#fff' if i in DARKFIELD else v['low']
    chip = v['fill'] != v['head']; v['chip'], v['chipink'] = (v['fill'], v['fillink']) if chip else (v['low'], '#ffffff'); v['old'] = '#' + mix(v['track'][1:], v['theirs'][1:], .5)
    v['num'] = v['ink'] if light else v['hot']; v['warnbar'] = v['bad'] if light else v['fill']; v['capbg'] = v['head'] if light else v['bg']; v['capink'] = v['tag'] if light else v['ink']
    v['panel'] = web(i + '-p.ppm'); v['field'] = web(i + '-f.ppm')
    css = re.sub(r'@@(\w+)@@', lambda q: v[q.group(1)], TPL); (here / (i + '.css')).write_text(css); print(i, len(css))
