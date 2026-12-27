#!/usr/bin/env python3
"""Shop pictures of the concept overlay sets: real renders of the overlay pieces → live/mod-ovtart.js (first five) mod-ovtart2.js (the next four) mod-ovtart3.js (the five of ovt-v3) mod-ovtart4.js (the three of ovt-v4) mod-ovtart5.js (데이터 터미널) mod-ovtart6.js (라이벌전, 겨울 경기) or mod-ovtart7.js (결승 무대, 개막전), both editions.
usage: shopart.py <1 … 8> <folder with <id>-<scorer|top1|top2|cap1|cap2|chat|pp>.png>   (dev/ovt/shots.cjs takes them, with a drawn silhouette, never a real face). A set with no photographs in the folder keeps the pictures it has."""
import base64, io, json, pathlib, sys
from PIL import Image
SETS = {'1': ('ovtart', ('manga', 'arcade', 'depart', 'najeon', 'jersey')), '2': ('ovtart2', ('alley', 'snack', 'bill', 'groovy')),
        '3': ('ovtart3', ('crst', 'hanji', 'pure', 'dlab', 'metro')),
        '4': ('ovtart4', ('isle', 'nova', 'fcut')), '5': ('ovtart5', ('term', 'note', 'pixel', 'knit')), '6': ('ovtart6', ('duel', 'frost')), '7': ('ovtart7', ('medal', 'debut')), '8': ('ovtart8', ('docu', 'tifo', 'tick'))}   # their sixth piece is the full-time window, not the fan chat
name, ids = SETS[sys.argv[1]]
src = pathlib.Path(sys.argv[2]); root = pathlib.Path(__file__).resolve().parents[2]
W, H = 480, 240
def pic(im, q=64 if sys.argv[1] == "1" else 50):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
def fit(im, w): return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def load(t, n): return Image.open(src / f'{t}-{n}.png').convert('RGBA')
def two(t, n): return [load(t, n + i) for i in '12' if (src / f'{t}-{n}{i}.png').exists()]
def one(im):
    k = min(W / im.width, H / im.height, 1); return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
def stack(a, b=None):
    if b is None: return one(a)
    a, b = fit(a, W), fit(b, W); out = Image.new('RGBA', (W, a.height + b.height + 14)); out.paste(a, (0, 0)); out.paste(b, (0, a.height + 14)); return one(out)
had = {}
for f in [root / f'ai/SeasonRecapAI/live/mod-{name}.js']:
    if f.exists(): t = f.read_text(); had = json.JSONDecoder().raw_decode(t[t.index('Y.ovtArt || {}, ') + 16:])[0]
art = {}
for t in ids:
    if t in had and not (src / f'{t}-pp.png').exists(): art[t] = had[t]; continue
    p = load(t, 'pp')
    art[t] = {'ovfjc': pic(one(load(t, 'scorer'))), 'ovpp': pic(one(p.crop((0, 0, p.width, min(p.height, round(p.width * .62)))))), 'ovtop': pic(stack(*two(t, 'top'))),
              'cap': pic(stack(*two(t, 'cap'))), 'ovother': pic(one(load(t, 'chat')))}
js = ("/* ovt-v1: shop pictures of the concept overlay sets " + ", ".join(ids) + " (real renders, made by dev/ovt/shopart.py); loaded only when the shop shows one of them. */\n"
      "(function () { var Y = window.YG = window.YG || {}; Y.ovtArt = Object.assign(Y.ovtArt || {}, " + json.dumps(art, separators=(',', ':')) + "); if (Y.mods) Y.mods." + name + " = 1; })();\n")
for e in ('ai/SeasonRecapAI', 'basic/SeasonRecap'): (root / e / f'live/mod-{name}.js').write_text(js)
print(len(js) // 1024, 'KB')
