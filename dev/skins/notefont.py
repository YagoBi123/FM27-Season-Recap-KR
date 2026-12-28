#!/usr/bin/env python3
"""감독 수첩 테마의 손글씨 글꼴을 다시 만듭니다.

    python3 dev/skins/notefont.py <나눔손글씨 펜 ttf>

mod-claude-note.js 가 손글씨로 쓰는 글자만 남긴 woff2 를 만들어 두 에디션 파일의 FONT 값에 넣어요.
손글씨 제목이나 memo() 문장을 바꾸면 다시 돌리세요. 없는 글자는 앱 글꼴로 나와요.
글꼴: 나눔손글씨 펜 (SIL Open Font License 1.1, NanumPen-OFL.txt). 필요한 것: pip install fonttools brotli
"""
import base64, pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
FILES = [ROOT / 'ai/SeasonRecapAI/live/mod-claude-note.js', ROOT / 'basic/SeasonRecap/live/mod-claude-note.js']
ROOMS = '홈 매치센터 선수단 분석실 이적시장 기록실 클럽하우스'


def main(ttf):
    src = FILES[0].read_text(encoding='utf-8')
    memo = src[src.index('  function memo'):src.index('  function calendar')]
    heads = re.findall(r"hd\('([^']*)'", src)
    text = ROOMS + ''.join(heads) + ''.join(re.findall(r"'([^']*)'", memo)) + '오늘 볼 것 꼭 이기자! 월–·' + ''.join(map(chr, range(32, 127)))
    with tempfile.TemporaryDirectory() as tmp:
        out = pathlib.Path(tmp) / 'note.woff2'
        subprocess.run(['pyftsubset', ttf, '--text=' + ''.join(sorted(set(text))), '--flavor=woff2', f'--output-file={out}',
                        '--layout-features=', '--desubroutinize', '--name-IDs='], check=True)
        data = base64.b64encode(out.read_bytes()).decode()
    new, n = re.subn(r"var FONT = '[^']*'", lambda _: f"var FONT = '{data}'", src, count=1)
    if n != 1:
        sys.exit('FONT 값을 찾지 못했어요')
    for f in FILES:
        f.write_text(new, encoding='utf-8')
    print(len(set(text)), '글자,', len(data) // 1024, 'KB')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
