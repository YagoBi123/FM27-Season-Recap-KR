"""Puts the pictures of LOOK_SINGLES (dev/boardart/looks/P.cs) together the way FM lays them out, one sheet per kind.
python3 dev/singles/sheet.py <folder of .pam> <out folder>"""
import glob, os, sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
def pam(name):
    p = os.path.join(src, name + '.pam')
    if not os.path.exists(p): return None
    raw = open(p, 'rb').read(); end = raw.index(b'ENDHDR\n') + 7
    head = dict(l.split(b' ', 1) for l in raw[:end].split(b'\n') if b' ' in l)
    return Image.frombytes('RGBA', (int(head[b'WIDTH']), int(head[b'HEIGHT'])), raw[end:])
def grid(cells, cols, name, pad=16, ground=(38, 92, 52, 255)):
    if not cells: return
    w = max(c.width for c in cells); h = max(c.height for c in cells); rows = -(-len(cells) // cols)
    im = Image.new('RGBA', (cols * (w + pad) + pad, rows * (h + pad) + pad), ground)
    for i, c in enumerate(cells): im.alpha_composite(c, (pad + i % cols * (w + pad), pad + i // cols * (h + pad)))
    im.convert('RGB').save(os.path.join(out, name + '.png'))
names = {os.path.basename(p)[:-4] for p in glob.glob(src + '/*.pam')}
of = lambda end: sorted(n[:-len(end)] for n in names if n.endswith(end))
print({n: pam(n).size for n in ('xneon-photo', 'xneon-plate', 'xneon-words') if n in names})
def say(i, x=''):
    a, b, c = pam(i + '-photo' + x), pam(i + '-plate' + x), pam(i + '-words' + x)
    W = max(b.width, c.width); H = max(a.height, b.height, c.height); im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    im.alpha_composite(b, (W - b.width, H - b.height)); im.alpha_composite(a, (0, H - a.height)); im.alpha_composite(c, (W - c.width, H - c.height)); return im
def voice(i, x=''):
    a, b, c = pam(i + '-photo' + x), pam(i + '-plate' + x), pam(i + '-words' + x)
    im = Image.new('RGBA', (a.width + b.width, a.height), (0, 0, 0, 0)); im.alpha_composite(b, (a.width, 0)); im.alpha_composite(a, (0, 0)); im.alpha_composite(c, (a.width, 0)); return im
frames = [i for i in of('-photo') if i.startswith('xf') and i + '-photo2' not in names]
caps = [i for i in of('-photo') if i not in frames]
grid([voice(i) for i in caps], 3, 'fm-cap'); grid([voice(i, '2') for i in caps], 3, 'fm-cap2'); grid([voice(i) for i in frames], 3, 'fm-frame')
def under(a, b):
    im = Image.new('RGBA', (max(a.width, b.width), a.height + b.height)); im.alpha_composite(a, (0, 0)); im.alpha_composite(b, (0, a.height)); return im
grid([under(pam(i + '-head').resize((420, 42)), pam(i + '-body')) for i in of('-head')], 3, 'fm-pp')
grid([pam(i + e) for i in of('-a') for e in ('-a', '-b')], 2, 'fm-other')
def top(i):   # the end piece lies at the right, as InFmPush places it; the big figures and the bars' own colour are moving layers and not in here
    a, b = pam(i + '-still'), pam(i + '-panel'); a.alpha_composite(b, (a.width - b.width, 0)); return a
grid([top(i) for i in of('-still')], 1, 'fm-top')
def scorer(i, side):
    s = pam(i + side); parts = sorted(n for n in names if n.startswith(i + '-l')); im = Image.new('RGBA', (1240, s.height), (0, 0, 0, 0)); im.alpha_composite(s, (0, 0))
    for n in parts:
        _, x, y = n.rsplit('-l', 1)[1].split('_'); p = pam(n); im.alpha_composite(p, (min(s.width + int(x) * 2, im.width - 1), int(y) * 2))
    return im
grid([scorer(i, e) for i in of('-side') for e in ('-side', '-sidebare')], 2, 'fm-fjc')
if 'joined-ground' in names:
    g, w = pam('joined-ground'), pam('joined-words'); g.alpha_composite(w, (0, g.height - w.height)); grid([g], 1, 'fm-joined')
