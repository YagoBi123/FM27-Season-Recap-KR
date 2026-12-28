#!/usr/bin/env python3
"""'감독 수첩' 결산의 손글씨 글꼴(mod-recappen.js)을 다시 만듭니다.

    python3 dev/skins/recappen.py <나눔손글씨 펜 ttf>

구단과 선수 이름이 그대로 들어가서 KS X 1001 한글 2,350자와 라틴 글자를 모두 남겨요. 두 에디션 파일을 같이 씁니다.
글꼴: 나눔손글씨 펜 (SIL Open Font License 1.1, NanumPen-OFL.txt). 필요한 것: pip install fonttools brotli
"""
import base64, pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
FILES = [ROOT / e / 'live/mod-recappen.js' for e in ('ai/SeasonRecapAI', 'basic/SeasonRecap')]


def main(ttf):
    hangul = ''.join(bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF))
    text = hangul + ''.join(map(chr, [*range(32, 127), *range(0xA0, 0x180)])) + '–−×£€“”‘’…·'
    with tempfile.TemporaryDirectory() as tmp:
        out = pathlib.Path(tmp) / 'pen.woff2'
        subprocess.run(['pyftsubset', ttf, '--text=' + text, '--flavor=woff2', f'--output-file={out}',
                        '--layout-features=', '--no-hinting', '--desubroutinize', '--name-IDs='], check=True)
        data = base64.b64encode(out.read_bytes()).decode()
    new, n = re.subn(r'atob\("[^"]*"\)', lambda _: f'atob("{data}")', FILES[0].read_text(encoding='utf-8'), count=1)
    if n != 1:
        sys.exit('글꼴 자리를 찾지 못했어요')
    for f in FILES:
        f.write_text(new, encoding='utf-8')
    print(f'{len(data) * 3 // 4:,} bytes')


if __name__ == '__main__':
    main(sys.argv[1])
