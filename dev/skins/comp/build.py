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
    'term': ('데이터 터미널', 'dark', 'term:bar8'),   # 대회와 상관없는 테마: 대회 그림 조각은 빼고 만들어요
    'docu': ('구단 다큐', 'dark', 'docu:bar7'),   # 위와 같아요
}
PLAIN = {'term', 'docu'}   # 대회와 상관없는 테마
OC = 'polygon(var(--o) 0,calc(100% - var(--o)) 0,100% var(--o),100% calc(100% - var(--o)),calc(100% - var(--o)) 100%,var(--o) 100%,0 calc(100% - var(--o)),0 var(--o))'   # 모서리를 깎은 판: 크기 --o 는 판마다 달라서 이름표가 아니라 그 자리에 풀어 써요

def cut(f, keys):   # lux 파일에서 고른 구역만 (//#열쇠 또는 /*#열쇠*/ 로 시작해요)
    P = re.split(r'^(?://#(\w+).*|/\*#(\w+)\*/)\n', rd('lux/' + f), flags=re.M); return ''.join(P[i + 2] for i in range(1, len(P), 3) if (P[i] or P[i + 1]) in keys).rstrip('\n')

COL = json.loads(rd('lux/colours.json')); FIRST = {'roar': 'uel', 'road': 'ecl', 'cups': 'fa'}   # 테마를 그냥 골라 쓸 때의 대회
def lux(k):   # 이 테마의 대회마다 (이름, 짜임, 무늬)
    L = re.search(r'^  LUX = \{(.*)\};', rd(k + '.js'), re.M); return [(a or FIRST.get(k, k), b, c or a or FIRST.get(k, k)) for a, b, c in re.findall(r"'?(\w*)'?: \['(\w)', '[|\w]+', '(\w*)'", L.group(1))] if L else []
def low(s, K): return re.sub(r'^/\*@(\w)\*/(.*\n)', lambda m: m.group(2) if m.group(1) in K else '', s, flags=re.M)   # /*@열쇠*/ 줄은 그 칸을 쓰는 테마에만
def luxcss(k):   # 색 + 같이 쓰는 옷 + 이 테마가 쓰는 짜임
    C = lux(k); K = {'p' if b == 'f' else b for _, b, _ in C}
    return '\n'.join(('html:root%s{%s}' % ('' if i == 0 else '[data-comp="%s"]' % c, COL[c])) for i, (c, _, _) in enumerate(C)) + '\n' + low(rd('lux/home.css'), lowk(k)).rstrip('\n') + '\n' + cut('hero.css', K)

def lowk(k):   # 이 테마의 아래 칸에 쓰는 조각 ('|' 는 골 막대 줄 g)
    L = re.search(r'^  LUX = \{(.*)\};', rd(k + '.js'), re.M); return set(''.join(re.findall(r"\['\w', '([|\w]+)'", L.group(1)))).union('g' if '|' in L.group(1) else '') if L else set()

def art(m): return '--z-art:url("data:image/svg+xml,%s")' % ART[m.group(1)].replace('%', '%25').replace('#', '%23').replace('<', '%3C').replace('>', '%3E').replace('(', '%28').replace(')', '%29')

ART = json.loads(rd('art.json'))

def out():
    for e in ('ai/SeasonRecapAI', 'basic/SeasonRecap'): yield os.path.join(R, e, 'live', 'v6-comp-paper.css'), rd('paper.css')   # 신문은 대회 테마가 같이 쓰는 파일 하나로 (core.js 가 불러요)
    for k, (name, mode, f) in THEMES.items():
        if not os.path.exists(os.path.join(H, k + '.js')): continue
        t = rd(k + '.js').rstrip('\n')
        t = "  TH.fonts = { %s };\n" % ', '.join("%s: '%s'" % (a, base64.b64encode(open(os.path.join(H, 'fonts', b + '.woff2'), 'rb').read()).decode()) for a, b in (x.split(':') for x in f.split())) + t
        core = rd('core.js'); core = re.sub(r' */\*<대회\*/\n.*? */\*대회>\*/\n\n?', '', core, flags=re.S) if k in PLAIN else re.sub(r' */\*(?:<대회|대회>)\*/\n', '', core)
        C = lux(k); core = core.replace('@@LUX@@', rd('lux/home.js').rstrip('\n') + '\n' + cut('hero.js', {'p' if b == 'f' else b for _, b, _ in C}) + '\n' + cut('low.js', lowk(k)) + '\n' + cut('motif.js', {c for _, _, c in C}))
        js = core.replace('@@THEME@@', t).replace('@@ID@@', 'claude-' + k).replace('@@KEY@@', k).replace('@@MODE@@', mode).replace('@@NAME@@', name)
        for e in ('ai/SeasonRecapAI', 'basic/SeasonRecap'): yield os.path.join(R, e, 'live', 'mod-claude-%s.js' % k), js
        light = mode == 'light'
        css = rd(k + '.css').replace('@@ICONS@@', rd('icons.css').rstrip('\n')).replace('@@BASE@@', rd('base.css').rstrip('\n').replace('@@SHELL@@', rd('shell.css').rstrip('\n'))).replace('@@BUG@@', rd('bug.css').rstrip('\n')).replace('@@ROOMS@@', rd('rooms.css').rstrip('\n') + ('\n' + rd('light.css').rstrip('\n') if light else '')).replace('@@BAND@@', rd('band.css').rstrip('\n'))
        css = css.replace('@@LUX@@', luxcss(k) if lux(k) else '')
        # 설명, 숫자 끝의 0, 따옴표는 만든 파일에 넣지 않아요
        css = css.replace(',inherit;', ',YgLatin,"Pretendard Variable",Pretendard,sans-serif;').replace('XX-shell', k + '-shell').replace('var(--oc)', OC); css = re.sub(r'(?<!^)/\*(?!\*/).*?\*/\n?', '', css, flags=re.S); css = re.sub(r'(\.\d*?[1-9])0+(?=em|px|%)', r'\1', css); css = re.sub(r'\[data-comp="(\w+)"\]', r'[data-comp=\1]', re.sub(r'\n+', '\n', css)); css = re.sub(r'@@ART:(\w+)@@', art, css); yield os.path.join(R, 'skins', 'claude-' + k, 'skin.css'), css
if __name__ == '__main__':
    bad = 0
    for p, t in out():
        old = open(p, encoding='utf-8').read() if os.path.exists(p) else None
        if '--check' in sys.argv:
            if old != t: print('❌ 다시 만들어야 해요:', os.path.relpath(p, R)); bad = 1
        elif old != t: open(p, 'w', encoding='utf-8').write(t); print(os.path.relpath(p, R), len(t.encode()))
    if '--check' in sys.argv and not bad: print('✓ comp themes up to date')
    sys.exit(bad)
