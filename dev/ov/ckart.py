#!/usr/bin/env python3
"""Pictures of the match pieces for 👁 오버레이 설정 › 미리 보기: real renders of the web pieces → live/mod-ovckart.js, both editions.
usage: ckart.py <folder with board.png board2.png cap.png scorer.png chat.png rec.png pp.png>
The pieces are photographed from the real pages on the mock match (dev/perf/mock/srv.py), with the drawn silhouette, never a real face."""
import base64, io, json, pathlib, sys
from PIL import Image
src = pathlib.Path(sys.argv[1]); root = pathlib.Path(__file__).resolve().parents[2]
W = {'board': 540, 'board2': 540, 'cap': 540, 'scorer': 520, 'chat': 440, 'rec': 440, 'pp': 440}
art = {}
for n, w in W.items():
    im = Image.open(src / f'{n}.png').convert('RGBA'); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=58, method=6)
    art[n] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
js = ("/* ov-set-real-v1: real pictures of the match pieces for 오버레이 설정 › 미리 보기 (made by dev/ov/ckart.py); read only when that window shows its preview. */\n"
      "(function () { var Y = window.YG = window.YG || {}; Y.ovckArt = " + json.dumps(art, separators=(',', ':')) + "; if (Y.mods) Y.mods.ovckart = 1; })();\n")
for d in ('ai/SeasonRecapAI/live', 'basic/SeasonRecap/live'):
    (root / d / 'mod-ovckart.js').write_text(js, encoding='utf-8')
print({k: len(v) for k, v in art.items()}, len(js))
