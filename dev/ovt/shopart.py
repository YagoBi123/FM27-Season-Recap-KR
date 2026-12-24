#!/usr/bin/env python3
"""Shop pictures of the concept overlay sets: real renders of the overlay pieces → live/mod-ovtart.js (first five) mod-ovtart2.js (the next four) mod-ovtart3.js (the five of ovt-v3) or mod-ovtart4.js (the three of ovt-v4), both editions.
usage: shopart.py <1|2|3|4> <folder with <id>-<scorer|top1|top2|cap1|cap2|chat|pp>.png>   (pieces are photographed with a drawn silhouette, never a real face)"""
import base64, io, json, pathlib, sys
from PIL import Image
SETS = {'1': ('ovtart', ('manga', 'arcade', 'depart', 'najeon', 'jersey')), '2': ('ovtart2', ('alley', 'snack', 'bill', 'groovy')),
        '3': ('ovtart3', ('crst', 'hanji', 'pure', 'dlab', 'metro')),
        '4': ('ovtart4', ('isle', 'nova', 'fcut'))}   # their sixth piece is the full-time window, not the fan chat
name, ids = SETS[sys.argv[1]]
src = pathlib.Path(sys.argv[2]); root = pathlib.Path(__file__).resolve().parents[2]
W, H = 480, 240
def pic(im, q=64 if sys.argv[1] == "1" else 50):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
def fit(im, w): return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def load(t, n): return Image.open(src / f'{t}-{n}.png').convert('RGBA')
def one(im):
    k = min(W / im.width, H / im.height, 1); return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
def stack(a, b):
    a, b = fit(a, W), fit(b, W); out = Image.new('RGBA', (W, a.height + b.height + 14)); out.paste(a, (0, 0)); out.paste(b, (0, a.height + 14)); return one(out)
art = {}
for t in ids:
    p = load(t, 'pp')
    art[t] = {'ovfjc': pic(one(load(t, 'scorer'))), 'ovpp': pic(one(p.crop((0, 0, p.width, round(p.width * .62))))), 'ovtop': pic(stack(load(t, 'top1'), load(t, 'top2'))),
              'cap': pic(stack(load(t, 'cap1'), load(t, 'cap2'))), 'ovother': pic(one(load(t, 'chat')))}
js = ("/* ovt-v1: shop pictures of the concept overlay sets " + ", ".join(ids) + " (real renders, made by dev/ovt/shopart.py); loaded only when the shop shows one of them. */\n"
      "(function () { var Y = window.YG = window.YG || {}; Y.ovtArt = Object.assign(Y.ovtArt || {}, " + json.dumps(art, separators=(',', ':')) + "); if (Y.mods) Y.mods." + name + " = 1; })();\n")
for e in ('ai/SeasonRecapAI', 'basic/SeasonRecap'): (root / e / f'live/mod-{name}.js').write_text(js)
print(len(js) // 1024, 'KB')
