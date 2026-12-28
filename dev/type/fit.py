#!/usr/bin/env python3
"""type-fit-v1: 방 화면의 반 픽셀 글자 크기를 정수로 올린다 (10.5→11, 11.5→12 …).

  python3 dev/type/fit.py            두 판을 고친다 (여러 번 돌려도 같다)
  python3 dev/type/fit.py --check    남은 곳이 있으면 1로 끝난다

합치다 충돌이 나면 어느 쪽이든 고른 뒤 다시 돌리면 된다.
FM 위 창, 팬 채팅, 선수 카드, 결산 쪽 그림은 크기를 따로 맞춘 것이라 건드리지 않는다.
"""
import glob, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SKIP_FILE = re.compile(
    r'^(v6-ov|v6-uiskin-|v6-bcast|v6-shop|mod-(ov|infm|chat|fanchat|board|cast|minilean|goalclip|halftime|ht|'
    r'fjcard|mgrcard|seasonpages|recshow|recappost|mdposter|share|notes|outlets|paper|toon|viz|tactic|kit|shop|pp|sb|scup|cabinet|film|claude-))')
SKIP_SEL = re.compile(r'overlay|#ov|\.ov|#fan|\.fc\b|\.fc-|\.mini|\.yc|ycard|\.sbh?\b|\.sb-|\.gc-|\.pp-|poster|\bsvg\b|\btext\b')
SIZE = re.compile(r'(?<![\d.])(1[0-5])\.5px')
FONT = re.compile(r'font(?:-size)?\s*:[^:;{}"\'()]*$')


def fit(css):
    """크기마다 앞쪽만 조금 되짚는다. 긴 JS 줄에서도 빠르다."""
    def one(m):
        at = m.start()
        head = css[max(0, at - 1500):at]
        if not FONT.search(head[-80:]):
            return m.group(0)
        brace = head.rfind('{')
        if brace < 0 or '}' in head[brace:]:
            return m.group(0)          # 규칙 안이 아니면 (style="" 같은 곳) 그대로
        sel = re.split(r'[{};]', head[:brace])[-1]
        return m.group(0) if SKIP_SEL.search(sel) else '%dpx' % (int(m.group(1)) + 1)
    return SIZE.sub(one, css)


def main():
    check, left = '--check' in sys.argv, 0
    for live in ('ai/SeasonRecapAI/live', 'basic/SeasonRecap/live'):
        for path in sorted(glob.glob(os.path.join(ROOT, live, '*'))):
            name = os.path.basename(path)
            if not name.endswith(('.css', '.js')) or SKIP_FILE.match(name):
                continue
            with open(path, encoding='utf-8', newline='') as f:
                old = f.read()
            new = fit(old)
            if new == old:
                continue
            n = sum(a != b for a, b in zip(old.split('\n'), new.split('\n')))
            left += n
            print('%s/%s %d줄' % (live.split('/')[0], name, n))
            if not check:
                with open(path, 'w', encoding='utf-8', newline='') as f:
                    f.write(new)
    print('바뀐 줄' if not check else '남은 줄', left)
    return 1 if check and left else 0


sys.exit(main())
