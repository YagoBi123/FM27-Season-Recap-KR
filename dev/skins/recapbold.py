#!/usr/bin/env python3
"""결산의 '큰 숫자 타일', '선수 카드', '경기 중계'가 함께 쓰는 굵은 글꼴(mod-recapbold.js)을 다시 만듭니다.

    python3 dev/skins/recapbold.py <PretendardVariable ttf 또는 woff2>

맑은 고딕은 굵기가 한 단계뿐이라 큰 글자가 얇아 보여서, 굵기 700~900만 뽑아 KS X 1001 한글 2,350자와 라틴 글자를 남겨요. 두 에디션 파일을 같이 씁니다.
글꼴: Pretendard (SIL Open Font License 1.1, Pretendard-OFL.txt). 고친 글꼴이라 이름은 YgHeavy로 씁니다. 필요한 것: pip install fonttools brotli
"""
import base64, io, pathlib, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
FILES = [ROOT / e / 'live/mod-recapbold.js' for e in ('ai/SeasonRecapAI', 'basic/SeasonRecap')]
HEAD = """/* recap-bold-v1 · 결산 '큰 숫자 타일', '선수 카드', '경기 중계'의 굵은 글꼴. Pretendard를 고쳐 만든 글꼴, %s, SIL Open Font License 1.1 (Pretendard-OFL.txt).
   굵기 700~900, 한글 2,350자와 라틴 글자만 남긴 woff2. 이 모양을 볼 때만 한 번 불러와요. 다시 만들기: python3 dev/skins/recapbold.py <PretendardVariable> */
(function () {
  'use strict';
  var b = atob("%s"), a = new Uint8Array(b.length), i; for (i = 0; i < a.length; i++) a[i] = b.charCodeAt(i);
  var f = new FontFace('YgHeavy', a.buffer, { weight: '700 900' }); document.fonts.add(f); window.YG.mods.recapbold = f.load().catch(function () { });
})();
"""


def main(src):
    hangul = ''.join(bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF))
    text = hangul + ''.join(map(chr, [*range(32, 127), *range(0xA0, 0x180)])) + '–−×£€“”‘’…·'
    font = TTFont(src)
    owner = str(font['name'].getDebugName(0) or 'Copyright © 2023 Kil Hyung-jin').strip()
    opt = subset.Options(flavor='woff2', layout_features=['kern'], hinting=False, name_IDs=[0, 13, 14])
    cut = subset.Subsetter(opt); cut.populate(text=text); cut.subset(font)
    font = instantiateVariableFont(font, {'wght': (700, 900)})
    font.flavor = 'woff2'; out = io.BytesIO(); font.save(out)
    for f in FILES:
        f.write_text(HEAD % (owner, base64.b64encode(out.getvalue()).decode()), encoding='utf-8')
    print(f'{len(out.getvalue()):,} bytes')


if __name__ == '__main__':
    main(sys.argv[1])
