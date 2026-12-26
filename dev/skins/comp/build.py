#!/usr/bin/env python3
"""대회 큰 세트의 앱 테마를 만들어요. 고칠 곳은 이 폴더의 core.js · <테마>.js · *.css 이고, live/mod-claude-*.js 와 skins/*/skin.css 는 여기서 나와요.
  python3 dev/skins/comp/build.py [--check]   그다음 python3 tools/skins.py build"""
import base64, json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..', '..', '..')
rd = lambda f: open(os.path.join(H, f), encoding='utf-8').read()
THEMES = {   # 열쇠: (이름, 밝기, 숫자 글꼴)
    'epl': ('잉글랜드 중계', 'light', 'isle:mtaz'), 'liga': ('맞물린 조각 중계', 'light', 'liga:bric cdr:anto sce:unbo'), 'bund': ('걸개 점수판 중계', 'light', 'bund:bigs dfb:antn dsc:bodo'), 'seri': ('깎은 보석 중계', 'light', 'seri:mont cit:bigs'),
    'cups': ('단판 승부 중계', 'light', 'fa:bar8 lc:bar9 shield:figt'),
    'roar': ('각진 불꽃 중계', 'dark', 'roar:antn'), 'nova': ('유럽 대항전 중계', 'dark', 'nova:mont'), 'road': ('초록 물결 중계', 'light', 'road:outf'),
}
OC = 'polygon(var(--o) 0,calc(100% - var(--o)) 0,100% var(--o),100% calc(100% - var(--o)),calc(100% - var(--o)) 100%,var(--o) 100%,0 calc(100% - var(--o)),0 var(--o))'   # 모서리를 깎은 판: 크기 --o 는 판마다 달라서 이름표가 아니라 그 자리에 풀어 써요

def art(m): return '--z-art:url("data:image/svg+xml,%s")' % ART[m.group(1)].replace('%', '%25').replace('#', '%23').replace('<', '%3C').replace('>', '%3E').replace('(', '%28').replace(')', '%29')

ART = json.loads(rd('art.json'))

def out():
    for e in ('ai/SeasonRecapAI', 'basic/SeasonRecap'): yield os.path.join(R, e, 'live', 'v6-comp-paper.css'), rd('paper.css')   # 신문은 대회 테마가 같이 쓰는 파일 하나로 (core.js 가 불러요)
    for k, (name, mode, f) in THEMES.items():
        if not os.path.exists(os.path.join(H, k + '.js')): continue
        t = rd(k + '.js').rstrip('\n')
        t = "  TH.fonts = { %s };\n" % ', '.join("%s: '%s'" % (a, base64.b64encode(open(os.path.join(H, 'fonts', b + '.woff2'), 'rb').read()).decode()) for a, b in (x.split(':') for x in f.split())) + t
        js = rd('core.js').replace('@@THEME@@', t).replace('@@ID@@', 'claude-' + k).replace('@@KEY@@', k).replace('@@MODE@@', mode).replace('@@NAME@@', name)
        for e in ('ai/SeasonRecapAI', 'basic/SeasonRecap'): yield os.path.join(R, e, 'live', 'mod-claude-%s.js' % k), js
        light = mode == 'light'
        css = rd(k + '.css').replace('@@ICONS@@', rd('icons.css').rstrip('\n')).replace('@@BASE@@', rd('base.css').rstrip('\n').replace('@@SHELL@@', rd('shell.css').rstrip('\n'))).replace('@@BUG@@', rd('bug.css').rstrip('\n')).replace('@@ROOMS@@', rd('rooms.css').rstrip('\n') + ('\n' + rd('light.css').rstrip('\n') if light else '')).replace('@@BAND@@', rd('band.css').rstrip('\n'))
        css = css.replace(',inherit;', ',YgLatin,"Pretendard Variable",Pretendard,sans-serif;').replace('XX-shell', k + '-shell').replace('var(--oc)', OC); css = re.sub(r'@@ART:(\w+)@@', art, css); yield os.path.join(R, 'skins', 'claude-' + k, 'skin.css'), css
if __name__ == '__main__':
    bad = 0
    for p, t in out():
        old = open(p, encoding='utf-8').read() if os.path.exists(p) else None
        if '--check' in sys.argv:
            if old != t: print('❌ 다시 만들어야 해요:', os.path.relpath(p, R)); bad = 1
        elif old != t: open(p, 'w', encoding='utf-8').write(t); print(os.path.relpath(p, R), len(t.encode()))
    if '--check' in sys.argv and not bad: print('✓ comp themes up to date')
    sys.exit(bad)
