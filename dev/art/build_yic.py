#!/usr/bin/env python3
"""야고비 그림 아이콘 (yic-v1, jacob 12-11 'UI 에셋 팩 180' 중 고른 42개).
dev/art/yic-src/<이름>.png (128px 원본) -> live/v6-yic.css (경기 사건 · 사기, 경기 중에 쓰는 것)
                                      + live/v6-yic2.css (트로피 · 신문 도장)
작은 아이콘은 48px, 신문 도장은 112px webp로 줄여 CSS 안에 넣어요. 앱은 Y.yic()이 처음 불릴 때만 이 파일을 읽어요.
usage: python3 dev/art/build_yic.py   (ai + basic 두 live 폴더에 같이 씀)"""
import base64, io, os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(R, 'dev', 'art', 'yic-src')
G1 = 'goal og pen penmiss assist yellow red y2 sub var vardis offside post save cs mom mo5 mo4 mo3 mo2 mo1 fit hot cold'.split()
G2 = 'cup cupeu cupfa shield super boot glove rival hof swin sdraw sloss sbreak sexcl soff sderby supset mic'.split()
BIG = {'swin', 'sdraw', 'sloss', 'sbreak', 'sexcl', 'soff', 'sderby', 'supset'}
BASE = ('y-i.yic{display:inline-block;width:1.2em;height:1.2em;line-height:1;vertical-align:-.22em;background:center/contain no-repeat;'
        'color:transparent!important;overflow:hidden;text-indent:-99em;white-space:nowrap;flex:none;font-style:normal}')
def build(names, out, extra=''):
    css = ['/* 야고비 그림 아이콘 (yic-v1). dev/art/build_yic.py가 만들어요. 손으로 고치지 마세요. */', BASE] + ([extra] if extra else [])
    for k in names:
        im = Image.open(os.path.join(SRC, k + '.png')).convert('RGBA')
        sz = 112 if k in BIG else 48
        im = im.resize((sz, sz), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, 'WEBP', quality=88, method=6)
        css.append('y-i.yic-%s{background-image:url(data:image/webp;base64,%s)}' % (k, base64.b64encode(b.getvalue()).decode()))
    body = '\n'.join(css) + '\n'
    for t in ('ai/SeasonRecapAI/live', 'basic/SeasonRecap/live'):
        open(os.path.join(R, t, out), 'w', newline='\n').write(body)
    print(out, len(body))
EXTRA2 = ('.ol-sheet{position:relative}.ol-stamps{position:absolute;right:16px;top:40px;display:flex;gap:2px;transform:rotate(-9deg);pointer-events:none;z-index:3;opacity:.93}'
          '.ol-stamps y-i.yic{width:62px;height:62px;filter:saturate(1.5) contrast(1.3) brightness(.92) drop-shadow(0 1px 1px rgba(0,0,0,.25))}'
          '.tr-stat y-i.yic{width:26px;height:26px;vertical-align:middle}'
          '@media (max-width:1100px){.ol-stamps y-i.yic{width:46px;height:46px}.ol-stamps{top:34px;right:10px}}')
build(G1, 'v6-yic.css'); build(G2, 'v6-yic2.css', EXTRA2)
