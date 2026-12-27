"""recap-v1 (jacob 12-06 "게임 안 시즌 결산만"): the small 결산만 ZIP, made from the basic edition folder.

    python tools/recap_zip.py <basic folder> <out.zip> <version>

Leaves out what only 야고비 전부 uses (the Yagobi screen files, the Yagobi.exe source, examples, tests) and puts
recap-only.txt beside install.ps1, so install.ps1 installs the 결산만 form (no Yagobi.exe, no live server).
The mod is still built on the player's PC as usual; of live/ the DLL carries only the match scripts the overlay kinds run.
"""
import os, sys, zipfile

SKIP_DIRS = {('SeasonRecap', 'live'), ('SeasonRecap', 'examples'), ('SeasonRecap', 'tests'), ('SeasonRecap', 'docs'),
             ('SeasonRecap', 'src', 'Yagobi'), ('SeasonRecap', 'assets', 'screenshots')}
SKIP_FILES = {('SeasonRecap', 'preview.html'), ('시작하기.txt',)}
SKIP_NAMES = {'bin', 'obj'}
# feed-v1: the overlay kinds update from this ZIP too, and the mod runs these match scripts itself (OverlayFeed.cs)
FEED = ('index.html', 'mod-feedhost.js', 'mod-feedpart.js', 'mod-ovlean.js', 'mod-infm.js', 'mod-fjcard.js', 'mod-moment.js', 'mod-bcast.js', 'mod-cupday.js', 'mod-relay.js')

START = """FM27 시즌 결산 KR [게임 안 시즌 결산만] v{v}
Windows 64비트 · Steam판 Football Manager 27

야고비 프로그램 없이, FM27 안에서 시즌 결산만 보는 가장 가벼운 판이에요.
경기 중에는 아무것도 읽지 않아요. 시즌 끝과 시즌 중간에 결산이 저절로 뜨고, 언제든 Ctrl+F6으로 열어요.

설치하기
1. FM27을 종료하고, 이 ZIP을 마우스 오른쪽 버튼 → '모두 압축 풀기'로 풉니다.
2. 압축을 푼 폴더에서 Install_FM27.cmd를 더블클릭합니다. Steam 라이브러리에서 FM27을 찾아요.
3. 처음 설치할 때 BepInEx와 빌드 도구(.NET, 한 번만)를 자동으로 받아요. 게임이 한 번 열리면 메인 메뉴가 나올 때 FM27만 끄세요.
4. '설치 완료'가 뜨면 FM27을 켜고 커리어를 불러온 뒤 Ctrl+F6을 눌러 보세요.

설정 · 업데이트
결산 창 위쪽 '⚙ 설정'에서 시즌 끝·중간 자동 열기, 업적 알림, 자동 업데이트를 바꿀 수 있어요. 글자 크기와 색은 그 옆 버튼으로 바꿔요.
새 버전은 FM27 안에서 저절로 받아 두고, FM27을 끄면 바뀌어요(설정에서 끌 수 있어요).

야고비 전부를 쓰고 싶어지면
결산 창 '⚙ 설정 → 야고비 전부 켜기', 또는 릴리스 페이지의 Yagobi-Setup으로 '기본판'을 설치하세요. 기록은 그대로 이어져요.

지우기
Windows 설정 → 앱 → 'Yagobi · 야고비 (FM27)' → 제거. 게임 · 세이브 · 다른 모드는 그대로 남아요.
"""

def main(src, out, version):
    src = os.path.abspath(src)
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for root, dirs, files in os.walk(src):
            rel = tuple(os.path.relpath(root, src).split(os.sep)) if root != src else ()
            dirs[:] = sorted(d for d in dirs if d not in SKIP_NAMES and rel + (d,) not in SKIP_DIRS)
            for f in sorted(files):
                if rel + (f,) in SKIP_FILES: continue
                z.write(os.path.join(root, f), '/'.join(rel + (f,)))
        for f in FEED: z.write(os.path.join(src, 'SeasonRecap', 'live', f), 'SeasonRecap/live/' + f)
        z.writestr('SeasonRecap/recap-only.txt', '결산만: 이 ZIP은 게임 안 시즌 결산만 설치해요 (야고비 프로그램 없음).\r\n'.encode('utf-8-sig'))
        z.writestr('시작하기 (결산만).txt', START.format(v=version).replace('\n', '\r\n').encode('utf-8-sig'))
    print('%s  %d bytes' % (out, os.path.getsize(out)))

if __name__ == '__main__':
    main(*sys.argv[1:4])
