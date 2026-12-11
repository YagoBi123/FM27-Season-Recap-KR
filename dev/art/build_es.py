#!/usr/bin/env python3
"""야고비 빈 화면 그림 · 처음 켰을 때 환영 그림 (es-v1, UI redo 공통 틀, jacob 12-12 '이대로 만들기').
dev/art/es-src/<kind>.png (jacob이 Gemini로 만든 굵은 선 그림, 투명 배경) -> live/v6-es.css  (mask 로 칠해요: 스킨 색을 따라가요)
dev/art/es-src/w1..w3.webp (환영 세 칸 그림)                          -> live/v6-welc.css (처음 켰을 때만 읽어요)
usage: python3 dev/art/build_es.py   (ai + basic 두 live 폴더에 같이 씀)"""
import base64, io, os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(R, 'dev', 'art', 'es-src')
KINDS = ['done', 'med', 'search', 'nomatch', 'tactic']
def b64(im, q, lossless=False):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, lossless=lossless); return base64.b64encode(b.getvalue()).decode()
def write(out, css):
    body = '\n'.join(css) + '\n'
    for t in ('ai/SeasonRecapAI/live', 'basic/SeasonRecap/live'):
        open(os.path.join(R, t, out), 'w', newline='\n').write(body)
    print(out, len(body))
css = ['/* 야고비 빈 화면 그림 (es-v1). dev/art/build_es.py가 만들어요. 손으로 고치지 마세요. */']
for k in KINDS:
    im = Image.open(os.path.join(SRC, k + '.png')).convert('RGBA').resize((192, 192), Image.LANCZOS)
    a = im.split()[3]; m = Image.new('RGBA', im.size, (0, 0, 0, 0)); m.putalpha(a)   # only the shape is used (mask)
    css.append('.yes-art.yes-%s{--yes-m:url(data:image/webp;base64,%s)}' % (k, b64(m, 80)))
css.append('.yes-art{-webkit-mask-image:var(--yes-m);mask-image:var(--yes-m)}')
write('v6-es.css', css)
css = ['/* 야고비 환영 그림 (es-v1). dev/art/build_es.py가 만들어요. 손으로 고치지 마세요. */']
for i in (1, 2, 3):
    im = Image.open(os.path.join(SRC, 'w%d.webp' % i)).convert('RGB')
    w = 560; im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    css.append('.yw-art.yw-%d{background-image:url(data:image/webp;base64,%s)}' % (i, b64(im, 72)))
write('v6-welc.css', css)
