#!/usr/bin/env python3
# 야고비 화면 스킨 도구 (ui-skin-v1) — 파이썬 3.8+ 만 있으면 돈다 (추가 설치 없음).
#
#   python3 tools/skins.py check            스킨 폴더(skins/<id>/)를 모두 검사 + 만들어 둔 파일이 최신인지 확인 (틀리면 종료 코드 1)
#   python3 tools/skins.py build            검사 후 live/v6-uiskin-<id>.css 와 live/mod-uiskin.js 목록을 두 판(AI판 · 기본판)에 만든다
#   python3 tools/skins.py new <id> --author GPT --name "이름"   새 스킨 폴더를 틀(skins/_template)에서 복사
#   python3 tools/skins.py build --test <live 폴더>   검사용 스킨(skins/_test-*)까지 그 폴더에만 만든다 (dev/checks/skincover.py 가 씀)
#
# 스킨 하나 = skins/<id>/skin.json (색 · 모서리 · 간격 · 글꼴) + (선택) skins/<id>/skin.css (모양 다듬기).
# 앱의 색은 tools/uiskin/tokenize.js 가 var(--ui<칸>, 원래 색) 로 이름표를 붙여 두었다. 이 도구는 스킨의 색으로
# 칸마다 새 색을 계산해 한 파일에 적는다. 고른 스킨 파일 하나만 불러오므로 기본 모양과 시작 무게는 그대로다.
# 자세한 규칙: skins/SKINS-README.md
import json, math, os, re, sys, shutil, collections

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SKINS = os.path.join(ROOT, 'skins')
LIVES = [os.path.join(ROOT, 'ai', 'SeasonRecapAI', 'live'), os.path.join(ROOT, 'basic', 'SeasonRecap', 'live')]
CLUB_DESIGNS = set()   # jacob 12-10 '7~11 다 없앨까': all GPT club concept skins (라커룸 · 팬진 · 매치 포스터 · 클럽 에디션 · 터치라인 다큐) removed
ID_RE = re.compile(r'^[a-z][a-z0-9-]{1,19}$')
MAX_SKINS = 17           # 진열장 · 작전판 · 유리 · 먹빛 · 분석실 · 클라렛 (Claude) · 제미나이 5 (중계석 · 연감 · 상황실 · 더그아웃 · 아틀리에) + 전광판 (GPT); GPT 구단 콘셉트 스킨은 CLUB_DESIGNS 로 따로
MAX_CSS = 40 * 1024      # skin.css 크기 한도
MAX_CSS_OWN = 72 * 1024  # own-look-v1: "only": "light" 테마 (메뉴 · 홈까지 제 모양인 깔끔 화이트 · 감독 수첩)
MAX_TEX = 50 * 1024      # 질감 그림 하나 (tex-*.webp) 한도 · jacob 12-09 Magnific 질감
MAX_TEX_ALL = 120 * 1024 # 한 스킨의 질감 그림 합계 한도
TOKENS = ['bg', 'bg2', 'panel', 'soft', 'line', 'faint', 'muted', 'ink']
STATUS = ['win', 'draw', 'loss', 'ok', 'warn', 'bad']
HUES = collections.OrderedDict([('red', '#ef4444'), ('orange', '#f97316'), ('amber', '#f59e0b'), ('yellow', '#eab308'), ('lime', '#84cc16'), ('green', '#22c55e'),
                                ('teal', '#14b8a6'), ('cyan', '#06b6d4'), ('sky', '#38bdf8'), ('blue', '#3b82f6'), ('indigo', '#6366f1'), ('purple', '#a855f7'), ('pink', '#ec4899')])
# 지금 기본 모양 (야고비 6). 다크와 블랙은 v6-base.css 의 같은 값을 쓴다.
DEFAULT = {
    'dark': {'bg': '#0d0f12', 'bg2': '#101318', 'panel': '#13161b', 'soft': '#191d23', 'line': '#242a32', 'faint': '#7b838d', 'muted': '#a3abb5', 'ink': '#eef1f4'},
    'light': {'bg': '#eef1f6', 'bg2': '#e8ecf3', 'panel': '#ffffff', 'soft': '#f2f5fa', 'line': '#d5dce8', 'faint': '#6a7587', 'muted': '#465163', 'ink': '#111827'},
}
DEFAULT['black'] = dict(DEFAULT['dark'])
DEFAULT_STATUS = {'dark': {'win': '#1d9152', 'draw': '#6e7787', 'loss': '#e5604f', 'ok': '#3fbf7f', 'warn': '#f0b23c', 'bad': '#e5604f'},
                  'light': {'win': '#15803d', 'draw': '#6e7787', 'loss': '#c0392b', 'ok': '#15803d', 'warn': '#a16207', 'bad': '#c0392b'}}
DEFAULT_STATUS['black'] = DEFAULT_STATUS['dark']
FONT_BASE = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif'
# 수집품 · 물건 모양은 스킨이 바꾸지 않는다 (tokenize.js EXEMPT 와 같은 뜻)
EXEMPT_SEL = re.compile(r'\.(ysk-|sbx|bxv?-|bx\b|sk-|ycard|yc-|yflip|gw-|np-|pp-|paper|sh-sbst|sh-emos|sh-qm|cv-|rc-|tier-|rar-)|#(ovgoal|gw)')
# 간격(density)을 바꾸는 상자: 카드 · 표 칸 · 버튼 · 탭 · 팝업 · 사이드 메뉴 · 설정 칸
DENSE_SEL = re.compile(r'(card|kpi|tile|panel|modal|dlg|dialog|pop|sheet|side|tab|seg|chip|badge|btn|button|\btd\b|\bth\b|\bli\b|row|cols|grid|stack|hub|st-|v6)', re.I)

# ── 색 계산 (OKLab) ─────────────────────────────────────────────
def hex_rgb(h):
    h = h.strip().lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    if not re.fullmatch(r'[0-9a-fA-F]{6}', h): raise ValueError(h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def rgb_hex(c): return '#%02x%02x%02x' % tuple(max(0, min(255, int(round(v)))) for v in c)
def _lin(v): v /= 255; return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
def _gam(v): v = max(0.0, min(1.0, v)); return 255 * (12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055)
def oklab(c):
    R, G, B = (_lin(v) for v in c)
    l = (0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B) ** (1 / 3)
    m = (0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B) ** (1 / 3)
    s = (0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B) ** (1 / 3)
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)
def from_oklab(L, a, b):
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3; m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3; s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    return (_gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), _gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), _gam(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s))
def lch(c): L, a, b = oklab(c); C = math.hypot(a, b); h = math.degrees(math.atan2(b, a)) % 360; return L, C, h
def from_lch(L, C, h): return from_oklab(L, C * math.cos(math.radians(h)), C * math.sin(math.radians(h)))
def slot(c):
    """tools/uiskin/color.js slot() 와 같은 규칙 (흰/검은 None)"""
    if c in ((255, 255, 255), (0, 0, 0)): return None
    L, C, h = lch(c); r = lambda x: int(math.floor(x + 0.5))
    if C < 0.06: return 'n%d' % r(L * 40)
    return 'c%d_%d_%d' % (r(h / 30) % 12, r(L * 20), 0 if C < 0.08 else 1 if C < 0.16 else 2)
def mix(c1, c2, t): a, b = oklab(c1), oklab(c2); return from_oklab(*[a[i] + (b[i] - a[i]) * t for i in range(3)])
def lum(c): R, G, B = (_lin(v) for v in c); return 0.2126 * R + 0.7152 * G + 0.0722 * B
def contrast(c1, c2): a, b = sorted([lum(c1), lum(c2)]); return (b + 0.05) / (a + 0.05)

# ── 앱 소스에서 색 칸 모으기 ───────────────────────────────────
VAR_HEX = re.compile(r'var\(--ui([nc][0-9_]+), (#[0-9a-fA-F]{3,6}|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\))\)')
VAR_RGB = re.compile(r'var\(--ui([nc][0-9_]+)r, (\d+), (\d+), (\d+)\)')
def src_files(live):
    return [os.path.join(live, f) for f in sorted(os.listdir(live)) if re.fullmatch(r'(app|v6-(base|lite)|mod-[a-z0-9-]+)\.(css|js)', f) and not f.startswith('mod-uiskin')]
def scan(live):
    slots, rgbs = collections.defaultdict(collections.Counter), set()
    for p in src_files(live):
        t = open(p, encoding='utf-8').read()
        for s, c in VAR_HEX.findall(t):
            rgb = hex_rgb(c) if c.startswith('#') else tuple(int(x) for x in re.findall(r'\d+', c)[:3])
            slots[s][rgb] += 1
        for s, r, g, b in VAR_RGB.findall(t):
            slots[s][(int(r), int(g), int(b))] += 1; rgbs.add(s)
    return slots, rgbs
def rep(counter):
    n = sum(counter.values()); acc = [0.0, 0.0, 0.0]
    for c, k in counter.items():
        o = oklab(c)
        for i in range(3): acc[i] += o[i] * k
    return from_oklab(*[v / n for v in acc])

# ── 스킨 읽기 · 검사 ───────────────────────────────────────────
def load(d):
    """returns (skin dict or None, errors, warnings)"""
    E, W = [], []
    sid = os.path.basename(d.rstrip('/'))
    try: s = json.load(open(os.path.join(d, 'skin.json'), encoding='utf-8'))
    except FileNotFoundError: return None, ['skin.json 이 없어요'], W
    except Exception as e: return None, ['skin.json 을 읽을 수 없어요 (JSON 형식): %s' % e], W
    if not isinstance(s, dict): return None, ['skin.json 은 { … } 하나여야 해요'], W
    test = sid.startswith('_test-')
    if s.get('id') != sid and not (test and s.get('id') == sid[1:]): E.append('id(%r)가 폴더 이름(%s)과 달라요' % (s.get('id'), sid))
    if not ID_RE.match(str(s.get('id', ''))): E.append('id 는 영어 소문자 · 숫자 · - 만, 2~20자 (예: gpt-stadium)')
    if s.get('id') == 'default': E.append('id "default" 는 기본 모양 자리라 쓸 수 없어요')
    for k, mx in (('name', 16), ('author', 16), ('description', 44), ('version', 12)):
        v = s.get(k)
        if not isinstance(v, str) or not v.strip(): E.append('%s 가 비어 있어요' % k)
        elif len(v) > mx: E.append('%s 는 %d자 이하 (지금 %d자)' % (k, mx, len(v)))
    modes = s.get('modes')
    own = s.get('only') in ('light', 'dark')   # own-look-v1: 밝은 모습 하나만 있는 테마 (야고비가 켜는 동안 밝기를 화이트로 고정)
    if 'only' in s and not own: E.append('only 는 "light" 나 "dark" 만 쓸 수 있어요')
    if own and (not isinstance(modes, dict) or set(modes) != {s['only']}): E.append('"only" 를 쓰면 modes 에 그 밝기 하나만 있어야 해요'); modes = {}
    elif not own and (not isinstance(modes, dict) or 'dark' not in modes): E.append('modes 에 "dark" 가 꼭 있어야 해요 (black · light 는 선택)'); modes = {}
    for m, tk in modes.items():
        if m not in ('dark', 'black', 'light'): E.append('modes 는 dark · black · light 만 (%s?)' % m); continue
        if not isinstance(tk, dict): E.append('modes.%s 는 { … } 여야 해요' % m); continue
        bad = False
        for k in TOKENS:
            try: hex_rgb(str(tk.get(k, '')))
            except Exception: E.append('modes.%s.%s: #rrggbb 색이 필요해요' % (m, k)); bad = True
        for k in tk:
            if k not in TOKENS and k != 'accent': W.append('modes.%s.%s 는 쓰지 않는 칸이에요 (무시)' % (m, k))
        if bad: continue
        c = {k: hex_rgb(tk[k]) for k in TOKENS}
        dark = m != 'light'
        if dark and lum(c['bg']) > 0.06: E.append('modes.%s: bg 가 너무 밝아요 (어두운 테마)' % m)
        if not dark and lum(c['bg']) < 0.6: E.append('modes.light: bg 가 너무 어두워요 (밝은 테마)')
        # 바탕 → 글자 순서 (기본 모양과 같은 방향): 다크는 점점 밝게, 화이트는 점점 어둡게
        order = ['bg', 'bg2', 'panel', 'soft', 'line', 'faint', 'muted', 'ink'] if dark else ['panel', 'soft', 'bg', 'bg2', 'line', 'faint', 'muted', 'ink']
        if own: order = order[4:]   # 흰 종이 위에 회색 카드처럼 바탕 순서가 반대인 테마도 돼요 (대비 검사는 그대로)
        L = [oklab(c[k])[0] for k in order]
        for i in range(len(L) - 1):
            if (L[i + 1] < L[i] - 0.004) if dark else (L[i + 1] > L[i] + 0.004):
                E.append('modes.%s: %s 는 %s 보다 %s 해요 (순서: %s)' % (m, order[i + 1], order[i], '밝아야' if dark else '어두워야', ' → '.join(order))); break
        for fg, bgs, need in (('ink', ('bg', 'panel', 'soft'), 7.0), ('muted', ('bg', 'panel', 'soft'), 4.5), ('faint', ('panel',), 3.0)):
            for b in bgs:
                r = contrast(c[fg], c[b])
                if r < need: E.append('modes.%s: %s 글자와 %s 바탕 대비 %.1f (최소 %.1f)' % (m, fg, b, r, need))
        if contrast(c['line'], c['panel']) < 1.25: W.append('modes.%s: line 이 panel 과 거의 같아 칸 경계가 안 보일 수 있어요' % m)
    # accent: 전체 하나 (accent) + 테마마다 따로 (modes.<테마>.accent, 있으면 그게 먼저)
    for m in [None] + [x for x in ('dark', 'black', 'light') if isinstance(modes.get(x), dict)]:
        acc = s.get('accent', 'club') if m is None else modes[m].get('accent')
        if acc is None or acc == 'club': continue
        try:
            a = hex_rgb(acc)
            for mm in ([x for x in ('dark', 'black', 'light') if isinstance(modes.get(x), dict) and not modes[x].get('accent')] if m is None else [m]):
                if all(k in modes[mm] for k in TOKENS):
                    try:
                        if contrast(a, hex_rgb(modes[mm]['panel'])) < 3.0: E.append('accent 와 %s panel 대비가 3.0 미만이에요' % mm)
                    except Exception: pass
        except Exception: E.append('accent 는 "club"(클럽 색, 기본) 또는 #rrggbb' + ('' if m is None else ' (modes.%s.accent)' % m))
    st = s.get('status', {}) or {}
    if not isinstance(st, dict): E.append('status 는 { win, draw, loss, ok, warn, bad } 형식'); st = {}
    for k, v in st.items():
        if k not in STATUS: W.append('status.%s 는 쓰지 않는 칸이에요' % k); continue
        try:
            sc = hex_rgb(v)
            for m in modes:
                if isinstance(modes[m], dict) and 'panel' in modes[m]:
                    try:
                        if contrast(sc, hex_rgb(modes[m]['panel'])) < 3.0: E.append('status.%s 와 %s panel 대비가 3.0 미만이에요' % (k, m))
                    except Exception: pass
        except Exception: E.append('status.%s 는 #rrggbb' % k)
    hu = s.get('hues', {}) or {}
    if not isinstance(hu, dict): E.append('hues 는 { red: "#…", … } 형식'); hu = {}
    for k, v in hu.items():
        if k not in HUES: E.append('hues.%s 는 없는 계열이에요 (%s)' % (k, ', '.join(HUES))); continue
        try:
            if lch(hex_rgb(v))[1] < 0.04: E.append('hues.%s 는 색이 있는 값이어야 해요 (회색 X)' % k)
        except Exception: E.append('hues.%s 는 #rrggbb' % k)
    lay = s.get('layout', {}) or {}
    if not isinstance(lay, dict): E.append('layout 은 { radius, density, font… } 형식'); lay = {}
    for k, lo, hi in (('radius', 0.0, 2.0), ('density', 0.85, 1.15), ('saturation', 0.3, 1.4)):
        v = (s if k == 'saturation' else lay).get(k, 1.0)
        if not isinstance(v, (int, float)) or not lo <= v <= hi: E.append('%s 는 %.2f ~ %.2f 사이 숫자 (1 = 기본)' % (k, lo, hi))
    for k in ('font', 'fontHead', 'fontNum'):
        v = lay.get(k, '')
        if v and (not isinstance(v, str) or re.search(r'[;{}<>\\()"/]|url', v) or len(v) > 40): E.append('layout.%s 는 PC에 깔린 글꼴 이름 하나 (40자 이하, 따옴표 · 괄호 X)' % k)
    for k in lay:
        if k not in ('radius', 'density', 'font', 'fontHead', 'fontNum'): W.append('layout.%s 는 쓰지 않는 칸이에요' % k)
    cssp = os.path.join(d, 'skin.css'); css = ''
    if os.path.exists(cssp):
        css = open(cssp, encoding='utf-8').read()
        if sid in CLUB_DESIGNS:
            with open(os.path.join(SKINS, '_club-common.css'), encoding='utf-8') as shared:
                css = shared.read() + '\n' + css
        E += css_rules(css, s.get('id', sid), own)
    used = set(re.findall(r'tex:(tex-[\w-]+\.webp)', css)); tot = 0
    for f in os.listdir(d):
        if re.fullmatch(r'tex-[\w-]+\.webp', f):
            n = os.path.getsize(os.path.join(d, f)); tot += n
            if n > MAX_TEX: E.append('%s 가 %d KB 보다 커요 (질감은 작게 줄여서)' % (f, MAX_TEX // 1024))
            if open(os.path.join(d, f), 'rb').read(12)[8:12] != b'WEBP': E.append('%s 는 webp 그림이 아니에요' % f)
            if f not in used: W.append('%s 는 skin.css 에서 안 써요' % f)
        elif f not in ('skin.json', 'skin.css', 'inks.json', 'ink.css', 'README.md', 'preview.png'): W.append('%s 는 쓰지 않는 파일이에요 (빌드에 안 들어가요)' % f)
    for f in used:
        if not os.path.exists(os.path.join(d, f)): E.append('skin.css 가 부르는 %s 가 폴더에 없어요' % f)
    if tot > MAX_TEX_ALL: E.append('질감 그림 합계가 %d KB 보다 커요' % (MAX_TEX_ALL // 1024))
    s['_css'] = css; s['_dir'] = d
    return (None if E else s), E, W

def css_rules(css, sid, own=False):
    E = []; mx = MAX_CSS_OWN if own else MAX_CSS
    if len(css.encode('utf-8')) > mx: E.append('skin.css 가 %d KB 보다 커요' % (mx // 1024))
    body = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    if body.count('{') != body.count('}'): E.append('skin.css 의 { } 짝이 안 맞아요')
    for pat, why in ((r'@import', '@import 금지 (다른 파일을 부르지 않아요)'), (r'@font-face', '@font-face 금지 (글꼴은 내려받지 않아요 · layout.font 로 PC 글꼴만)'),
                     (r'url\((?!\s*["\']?(?:data:image/svg\+xml|tex:tex-[\w-]+\.webp["\']?\s*\)))', 'url() 은 작은 data:image/svg+xml 무늬나 이 폴더의 질감 url("tex:tex-이름.webp") 만 (인터넷 · 다른 파일 X)'),
                     (r'display\s*:\s*none', 'display:none 금지 (스킨은 모양만 · 기능을 숨기면 안 돼요)'), (r'visibility\s*:\s*hidden', 'visibility:hidden 금지'),
                     (r'(?<![\w-])opacity\s*:\s*0?\.?0*\s*[;}!]', 'opacity:0 금지'), (r'position\s*:\s*fixed', 'position:fixed 금지 (화면 위에 새 층을 만들지 않아요)'),
                     (r'(?<![\w-])content\s*:\s*["\'][^"\']{2,}', 'content 로 글자를 넣지 않아요 (::before/after 꾸밈은 빈 "" 만)'), (r'expression\(|javascript:|behavior\s*:', '스크립트 금지'),
                     (r'(?<![\w-])zoom\s*:', 'zoom 금지 (글자 크기는 설정 › 글자 크기가 맡아요)'), (r'\bdata-uiskin\b', 'data-uiskin 은 도구가 붙여요 · 쓰지 마세요')):
        if own and pat.startswith('display'): continue   # 제 메뉴와 홈을 그리는 테마는 겹치는 옛 칸을 접어요
        if re.search(pat, body, re.I): E.append('skin.css: ' + why)
    for m in re.finditer(r'font-size\s*:\s*([\d.]+)px', body):
        if float(m.group(1)) < 12: E.append('skin.css: 글자 %spx 는 너무 작아요 (12px 이상)' % m.group(1))
    for m in re.finditer(r'url\(\s*["\']?(data:image/svg\+xml[^)]*)\)', body):
        if len(m.group(1)) > (4608 if own else 2048): E.append('skin.css: 무늬 그림 하나는 %s 이하' % ('4.5KB' if own else '2KB'))   # comp-set-v1: 대회 테마는 머리 바탕 그림 한 장을 그려요
    for m in re.finditer(r'@keyframes\s+([\w-]+)', body):
        if not m.group(1).startswith(sid.replace('_', '') + '-'): E.append('skin.css: @keyframes 이름은 "%s-" 로 시작 (%s)' % (sid, m.group(1)))
    return E

# ── 작은 CSS 읽기 (규칙 · @media) ──────────────────────────────
def parse_css(t):
    t = re.sub(r'/\*.*?\*/', '', t, flags=re.S)
    out, i, n = [], 0, len(t)
    def block(i, media):
        while i < n:
            j = t.find('{', i); k = t.find('}', i)
            if j < 0 or (0 <= k < j): return k + 1 if k >= 0 else n
            head = t[i:j].strip(); i = j + 1
            if head.startswith('@media') or head.startswith('@supports'): i = block(i, media + [head]); continue
            if head.startswith('@'):   # @keyframes, @font-face… skip the whole block
                d = 1
                while i < n and d: d += {'{': 1, '}': -1}.get(t[i], 0); i += 1
                continue
            k = t.find('}', i); out.append((media, head, t[i:k])); i = k + 1
        return i
    block(0, [])
    return out
def decls(body):
    for part in re.split(r';(?![^(]*\))', body):
        if ':' in part:
            p, v = part.split(':', 1); yield p.strip().lower(), v.strip()
def scope(sel, sid):
    out = []
    for s in [x.strip() for x in re.split(r',(?![^(]*\))', sel) if x.strip()]:
        if s.startswith(':root'): s = 'html[data-uiskin="%s"]' % sid + s[5:]
        elif re.match(r'html\b', s): s = 'html[data-uiskin="%s"]' % sid + s[4:]
        else: s = 'html[data-uiskin="%s"] ' % sid + s
        out.append(s)
    return ',\n'.join(out)
def scale_px(v, k, keep_round=False):
    def f(m):
        x = float(m.group(1))
        if x in (0, 1) or (keep_round and x >= 99): return m.group(0)
        return ('%g' % round(x * k, 1)) + 'px'
    return re.sub(r'(?<![\w.-])(\d+(?:\.\d+)?)px', f, v)
def derived(live, sid, radius, density):
    """re-emit border-radius (scaled) and, for boxes, padding/gap (scaled) from the app's own CSS, scoped to this skin"""
    if radius == 1 and density == 1: return ''
    rules = []
    for f in ('app.css', 'v6-base.css', 'v6-lite.css'):
        p = os.path.join(live, f)
        if os.path.exists(p): rules += parse_css(open(p, encoding='utf-8').read())
    out = []
    # fm-read-v1: padding/gap of zero-specificity :where() rules is not re-emitted (a scoped copy would beat compact tables)
    for media, sel, body in rules:
        if EXEMPT_SEL.search(sel) or not sel or sel.startswith('@'): continue
        ds = []
        for p, v in decls(body):
            if radius != 1 and re.fullmatch(r'border(-(top|bottom)-(left|right))?-radius', p) and 'px' in v:
                nv = scale_px(v, radius, True)
                if nv != v: ds.append('%s:%s' % (p, nv))
            elif density != 1 and ':where(' not in sel and p in ('padding', 'padding-top', 'padding-bottom', 'padding-left', 'padding-right', 'gap', 'row-gap', 'column-gap') and 'px' in v and 'var(' not in v and DENSE_SEL.search(sel.split(',')[-1]):
                nv = scale_px(v, density)
                if nv != v: ds.append('%s:%s' % (p, nv))
        if not ds: continue
        r = scope(sel, sid) + '{' + ';'.join(ds) + '}'
        for m in reversed(media): r = m + '{' + r + '}'
        out.append(r)
    # Generated geometry only. Adjacent rule blocks need no separator.
    # Valid skin IDs are CSS identifiers. Keep the fallback for other inputs.
    css = ''.join(out)
    if ID_RE.fullmatch(sid):
        css = css.replace('html[data-uiskin="%s"]' % sid, 'html[data-uiskin=%s]' % sid)
    return css

# ── 색 칸 → 스킨 색 ──────────────────────────────────────────
def anchors(mode, tok):
    """(default ramp, skin ramp) sorted by the default lightness; pure black / white ends kept"""
    d = {k: hex_rgb(v) for k, v in DEFAULT[mode].items()}; s = {k: hex_rgb(v) for k, v in tok.items() if k in TOKENS}
    pairs = [(d[k], s[k]) for k in TOKENS]
    if mode == 'light': pairs += [((0, 0, 0), mix(s['ink'], (0, 0, 0), 0.5))]
    else: pairs += [((0, 0, 0), (0, 0, 0)), ((255, 255, 255), (255, 255, 255))]
    pairs.sort(key=lambda p: oklab(p[0])[0])
    ded = []
    for p in pairs:
        if ded and abs(oklab(p[0])[0] - oklab(ded[-1][0])[0]) < 1e-4: continue
        ded.append(p)
    return ded
def map_neutral(c, ramp):
    L = oklab(c)[0]; Ls = [oklab(p[0])[0] for p in ramp]
    if L <= Ls[0]: return ramp[0][1]
    if L >= Ls[-1]: return ramp[-1][1]
    for i in range(len(ramp) - 1):
        if Ls[i] <= L <= Ls[i + 1]:
            t = (L - Ls[i]) / max(1e-6, Ls[i + 1] - Ls[i]); return mix(ramp[i][1], ramp[i + 1][1], t)
def hue_map(skin):
    """per default family: (default hue, hue shift, chroma ratio)"""
    hu = skin.get('hues', {}) or {}; out = []
    for k, dv in HUES.items():
        Ld, Cd, hd = lch(hex_rgb(dv))
        if k in hu: Ls, Cs, hs = lch(hex_rgb(hu[k])); out.append((hd, ((hs - hd + 540) % 360) - 180, Cs / Cd))
        else: out.append((hd, 0.0, 1.0))
    return sorted(out)
def map_chroma(c, hm, sat):
    L, C, h = lch(c)
    for i in range(len(hm)):
        a, b = hm[i], hm[(i + 1) % len(hm)]
        span = (b[0] - a[0]) % 360 or 360; off = (h - a[0]) % 360
        if off <= span:
            t = off / span; dh = a[1] + (b[1] - a[1]) * t; kr = a[2] + (b[2] - a[2]) * t
            return from_lch(L, C * kr * sat, h + dh)
    return c
COLOR = re.compile(r'var\(--ui[nc][0-9_]+r?, ?(?:#[0-9a-fA-F]{3,6}|rgba?\([^()]*\)|\d+, \d+, \d+)\)|#[0-9a-fA-F]{3,8}\b|rgba?\([^()]*\)|(?<![\w-])(?:white|black)(?![\w-])')
def relight(skin, live):
    """own-look-v1: 밝은 모습에서도 어둡게 그려진 칸(옛 다크 전용 화면)을 밝은 쪽 색으로 다시 적은 규칙.
    skin.json "relight": { "파일": ["칸 선택자", …] } — 그 칸의 색 선언만 골라 적으므로 다른 테마와 원래 파일은 그대로다."""
    tok = skin['modes']['light']; ink, sub, line = (hex_rgb(tok[k]) for k in ('ink', 'muted', 'line'))
    d = {k: hex_rgb(v) for k, v in DEFAULT['dark'].items()}
    bgr = sorted([((0, 0, 0), hex_rgb(tok['panel'])), (d['panel'], hex_rgb(tok['panel'])), (d['soft'], hex_rgb(tok['soft'])), (d['line'], hex_rgb(tok['bg2'])), ((90, 98, 110), line)], key=lambda p: oklab(p[0])[0])
    fgr = sorted([((60, 66, 76), hex_rgb(tok['faint'])), (d['faint'], hex_rgb(tok['faint'])), (d['muted'], sub), (d['ink'], ink), ((255, 255, 255), ink)], key=lambda p: oklab(p[0])[0])
    def one(s, prop):
        m = re.match(r'var\(--ui[nc][0-9_]+(r?), ?(.*)\)$', s); raw = bool(m and m.group(1)); s = m.group(2) if m else s
        s = {'white': '#ffffff', 'black': '#000000'}.get(s, s); al = 1.0
        if s[0] == '#':
            h = s[1:]
            if len(h) in (4, 8): al = int(h[-1] * 2 if len(h) == 4 else h[-2:], 16) / 255; h = h[:-1] if len(h) == 4 else h[:-2]
            c = hex_rgb(h)
        else:
            n = [float(x) for x in re.findall(r'[\d.]+', s)]; c = tuple(int(x) for x in n[:3]); al = n[3] if len(n) > 3 else 1.0
        L, C, h = lch(c)
        if prop in ('color', 'fill', 'stroke'):
            if C < 0.06: nc = map_neutral(c, fgr) if L > 0.45 else c
            else:
                nc = c
                while contrast(nc, hex_rgb(tok['panel'])) < 4.6 and L > 0.2: L -= 0.02; nc = from_lch(L, min(C, 0.2), h)
        elif prop.startswith(('border', 'outline')): nc = line if C < 0.06 else c
        elif prop in ('box-shadow', 'text-shadow'): return s if L > 0.35 and C >= 0.06 else 'rgba(0,0,0,%g)' % min(al, 0.06)
        elif al < 0.5 and C < 0.06: nc = ink if L > 0.6 else (255, 255, 255); al = al * (0.7 if L > 0.6 else 1)   # 흰 막 → 옅은 회색 막
        elif C < 0.06: nc = map_neutral(c, bgr) if L < 0.5 else c
        else: nc = from_lch(0.955, min(C, 0.028), h) if L < 0.42 else c
        r = ','.join(str(max(0, min(255, int(round(v))))) for v in nc)
        return r if raw else 'rgba(%s,%g)' % (r, round(al, 3)) if al < 1 else rgb_hex(nc)
    out = []
    for f, sels in skin['relight'].items():
        t = open(os.path.join(live, f), encoding='utf-8').read(); hit = re.compile('|'.join('(?:%s)(?![\\w-])' % re.escape(s) for s in sels))
        rules = parse_css(t) if f.endswith('.css') else [([], m.group(1).strip(), m.group(2)) for m in re.finditer(r'(?<![^}\'"`\n])\s*([.#:a-z][^{}\'"`;]*)\{([^{}\'"`]*)\}', re.sub(r'/\*.*?\*/', '', t, flags=re.S))]
        for media, sel, body in rules:
            if not hit.search(sel) or 'data-uiskin' in sel or 'data-theme' in sel or '&' in sel or sel.startswith('@'): continue
            ds = []
            for p, v in decls(body):
                if p.startswith('--') or re.fullmatch(r'(color|fill|stroke|background(-color|-image)?|border(-(top|right|bottom|left))?(-color)?|outline(-color)?|box-shadow|text-shadow)', p):
                    if 'url(' in v: continue
                    q = p if not p.startswith('--') else 'color' if re.search(r'fg|sub|ink|tx|paper|muted|mint|gold|red|blue|mt|ye|bl|label|green|amber', p) else 'border' if re.search(r'edge|line', p) else 'background'
                    nv = COLOR.sub(lambda m: one(m.group(0), q), v)
                    if nv != v: ds.append('%s:%s' % (p, nv))
            if ds:
                r = scope(sel, skin['id']) + '{' + ';'.join(ds) + '}'
                for m in reversed(media): r = m + '{' + r + '}'
                out.append(r)
    return '\n'.join(out)
def slot_vals(skin, mode, slots, rgbs):
    tok = skin['modes'].get(mode) or (skin['modes'].get('dark') if mode == 'black' and not skin.get('only') else None)
    if tok is None: return None
    ramp, hm, sat = anchors(mode, tok), hue_map(skin), float(skin.get('saturation', 1.0))
    out = []
    for s in sorted(slots, key=lambda x: (x[0], [int(v) for v in re.findall(r'\d+', x)])):
        c = rep(slots[s])
        nc = map_neutral(c, ramp) if s[0] == 'n' else map_chroma(c, hm, sat)
        out.append('--ui%s:%s' % (s, rgb_hex(nc)))
        if s in rgbs: out.append('--ui%sr:%s' % (s, ','.join(str(max(0, min(255, int(round(v))))) for v in nc)))
    return out, tok

def build_css(skin, live):
    sid = skin['id']; slots, rgbs = scan(live); lay = skin.get('layout', {}) or {}
    H = ['/* 야고비 화면 스킨 "%s" (%s) · %s · v%s — tools/skins.py 가 skins/%s/ 에서 만든 파일이에요. 여기를 고치지 말고 skins/%s/ 를 고친 뒤 build. */'
         % (skin['name'], sid, skin['author'], skin['version'], sid, sid)]
    sels = {'dark': ':not([data-theme])', 'black': '[data-theme="black"]', 'light': '[data-theme="light"]'}
    acc = skin.get('accent', 'club'); st = skin.get('status', {}) or {}; all_vals = []
    for mode in ('dark', 'black', 'light'):
        r = slot_vals(skin, mode, slots, rgbs)
        if not r: continue
        vals, tok = r; all_vals.extend(vals)
        H.append('html[data-uiskin="%s"]%s{%s}' % (sid, sels[mode], ';'.join(vals)))
        core = ['--%s:%s' % (k, tok[k]) for k in TOKENS]
        hp = oklab(hex_rgb(tok['ink']))[0] > 0.5
        core.append('--hair:%s' % ('rgba(255,255,255,.06)' if hp else 'rgba(15,23,42,.08)'))
        ds = DEFAULT_STATUS[mode]
        for k in STATUS:
            v = st.get(k)
            if v: core.append('--%s:%s' % (k, v))
            else:
                c = hex_rgb(ds[k]); core.append('--%s:%s' % (k, rgb_hex(map_chroma(c, hue_map(skin), float(skin.get('saturation', 1.0))) if lch(c)[1] >= 0.06 else map_neutral(c, anchors(mode, tok)))))
        acc = (skin['modes'].get(mode) or {}).get('accent') or skin.get('accent', 'club')
        if acc != 'club':
            a = hex_rgb(acc); onacc = '#ffffff' if contrast(a, (255, 255, 255)) >= contrast(a, (20, 16, 10)) else '#14100a'
            core += ['--acc:%s' % acc, '--acc-rgb:%d,%d,%d' % a, '--on-acc:%s' % onacc]
            if mode == 'light':
                c = list(a)
                for _ in range(30):
                    if contrast(c, hex_rgb(tok['panel'])) >= 4.5: break
                    c = [v * 0.9 for v in c]
                core.append('--acc-t:%s' % rgb_hex(c))
        # body:not(#uisk) = 한 단계 강하게 (테마 · Lite 의 토큰보다 먼저). 카드처럼 제 토큰을 가진 칸은 그대로.
        H.append('html[data-uiskin="%s"]%s body:not(#uisk){%s}' % (sid, sels[mode], ';'.join(core)))
    rad = float(lay.get('radius', 1.0)); den = float(lay.get('density', 1.0))
    if rad != 1: H.append('html[data-uiskin="%s"] body:not(#uisk){--r:%gpx}' % (sid, round(12 * rad, 1)))
    if rad != 1: H.append('html[data-uiskin="%s"] body.v6:not(#uisk){--r:%gpx}' % (sid, round(6 * rad, 1)))
    fonts = []
    if lay.get('font'): fonts.append('html[data-uiskin="%s"] body:not(#uisk){font-family:"%s",%s}' % (sid, lay['font'], FONT_BASE))
    if lay.get('fontHead'): fonts.append('html[data-uiskin="%s"] :is(h1,h2,h3,h4,.card h3,.st-h b):not(:is(.ycard,.pp,.paper,.sbx,.np,.gw,[class*="ysk"],.bx,.sk,.yc,.rc,.tier,.rar,.mtc-sb) *){font-family:"%s",%s}' % (sid, lay['fontHead'], FONT_BASE))
    if lay.get('fontNum'): fonts.append('html[data-uiskin="%s"] :is(.num,.kpi b,.kpi strong,td.num):not(:is(.ycard,.pp,.paper,.sbx,.np,.gw,[class*="ysk"],.bx,.sk,.yc,.rc,.tier,.rar,.mtc-sb) *){font-family:"%s",%s}' % (sid, lay['fontNum'], FONT_BASE))
    H += fonts
    dv = derived(live, sid, rad, den)
    if dv: H.append('/* 모서리 · 간격 (layout.radius %g · density %g) */\n' % (rad, den) + dv)
    if skin.get('relight'): H.append('/* 어두운 칸을 밝게 (relight) */\n' + relight(skin, live))
    if skin.get('_css', '').strip():
        css = skin['_css']; rules = []
        # 질감 그림 (tex-*.webp) 은 CSS 안에 넣어요: 이 스킨을 고를 때만 같이 불러와요 (따로 파일 길 X)
        # 그림 하나는 한 번만 넣고 (변수 --uitex-이름) 쓰는 곳은 var() 로 불러요
        import base64
        texs = sorted(set(re.findall(r'tex:(tex-[\w-]+)\.webp', css)))
        css = re.sub(r'url\(\s*["\']?tex:(tex-[\w-]+)\.webp["\']?\s*\)', lambda m: 'var(--ui%s)' % m.group(1), css)
        if texs: css = ':root {\n' + ''.join('  --ui%s: url("data:image/webp;base64,%s");\n' % (t, base64.b64encode(open(os.path.join(skin['_dir'], t + '.webp'), 'rb').read()).decode()) for t in texs) + '}\n' + css
        # 스킨이 쓴 규칙도 이 스킨이 켜져 있을 때만 (선택자 앞에 html[data-uiskin] 을 붙임)
        def wrap(t):
            o, i, n = [], 0, len(t)
            while i < n:
                j = t.find('{', i)
                if j < 0: o.append(t[i:]); break
                head = t[i:j]; hs = head.strip()
                d, k = 1, j + 1
                while k < n and d: d += {'{': 1, '}': -1}.get(t[k], 0); k += 1
                inner = t[j + 1:k - 1]
                if hs.startswith('@media') or hs.startswith('@supports'): o.append(head + '{' + wrap(inner) + '}')
                elif hs.startswith('@'): o.append(head + '{' + inner + '}')
                else:
                    pre = head[:len(head) - len(head.lstrip())]
                    o.append(pre + scope(hs, sid) + '{' + inner + '}')
                i = k
            return ''.join(o)
        H.append('/* skin.css */\n' + wrap(re.sub(r'/\*.*?\*/', '', css, flags=re.S)).strip())
    # Y코인 상점 창은 기본 모양 그대로 (어두운 상점 바탕 + 수집품 카드가 한 벌로 디자인돼 있어서, 색 이름표만 바꾸면 글자가 안 보임).
    # 이름표 값을 initial 로 비우면 var(--ui…, #원래색) 의 원래 색이 쓰인다.
    names = sorted({v.split(':', 1)[0] for v in all_vals})
    if names: H.append('html[data-uiskin="%s"] #ysk-shop{%s}' % (sid, ';'.join(n + ':initial' for n in names)))
    H.append('html[data-uiskin="%s"]{--uiskin-ok:%s}' % (sid, sid))   # 끝 표시: 야고비가 이 값을 보고 파일이 끝까지 읽혔는지 확인
    return '\n'.join(H) + '\n'

# ── 먹빛 색 (ink-v1) ───────────────────────────────────────────
# 모양은 먹빛 그대로, 색만 다르다. skins/<id>/inks.json (색 값) + skins/<id>/ink.css (모든 색이 같이 쓰는 규칙)
# → live/v6-uiink-<색>.css. 앱은 html[data-uiink] 로 먹빛 파일 위에 얹는다. 금색(기본)은 파일이 없다.
def load_inks(skin):
    p = os.path.join(skin['_dir'], 'inks.json')
    if not os.path.exists(p): return [], []
    out, E = [], []
    for k in json.load(open(p, encoding='utf-8')):
        s = dict(skin, modes=k['modes'], ink=k['id'], inkName=k['name'], dot=k['dot'])
        if not ID_RE.match(k['id']): E.append('%s: 색 id 는 영어 소문자 · 숫자 · -' % k['id'])
        if set(k['modes']) != {'dark', 'black', 'light'}: E.append('%s: dark · black · light 가 다 있어야 해요' % k['id']); continue
        E += ['%s: %s' % (k['id'], e) for e in mode_errors(s['modes'])]
        out.append(s)
    return out, E
def mode_errors(modes):
    """the palette rules of load() for a colour set: lightness order, text and accent contrast"""
    E = []
    for m, tk in modes.items():
        c = {k: hex_rgb(tk[k]) for k in TOKENS + ['accent']}
        order = ['bg', 'bg2', 'panel', 'soft', 'line', 'faint', 'muted', 'ink'] if m != 'light' else ['panel', 'soft', 'bg', 'bg2', 'line', 'faint', 'muted', 'ink']
        L = [oklab(c[k])[0] * (1 if m != 'light' else -1) for k in order]
        E += ['%s: %s 와 %s 의 밝기 순서' % (m, order[i], order[i + 1]) for i in range(len(L) - 1) if L[i + 1] < L[i] - 0.004]
        for fg, bgs, need in (('ink', ('bg', 'panel', 'soft'), 7.0), ('muted', ('bg', 'panel', 'soft'), 4.5), ('faint', ('panel',), 4.5), ('accent', ('panel', 'soft'), 4.5)):
            E += ['%s: %s 글자와 %s 바탕 대비 %.1f (최소 %.1f)' % (m, fg, b, contrast(c[fg], c[b]), need) for b in bgs if contrast(c[fg], c[b]) < need]
    return E
def build_ink(skin, ink, live):
    sid, iid = skin['id'], ink['ink']; slots, rgbs = scan(live)
    at = 'html[data-uiskin="%s"][data-uiink="%s"]' % (sid, iid)
    H = ['/* 먹빛 색 "%s" (%s) — tools/skins.py 가 skins/%s/inks.json 과 ink.css 에서 만든 파일이에요. 여기를 고치지 마세요. */' % (ink['inkName'], iid, sid)]
    for mode, sel in (('dark', ':not([data-theme])'), ('black', '[data-theme="black"]'), ('light', '[data-theme="light"]')):
        base = set(slot_vals(skin, mode, slots, rgbs)[0]); vals, tok = slot_vals(ink, mode, slots, rgbs)
        H.append('%s%s{%s}' % (at, sel, ';'.join(v for v in vals if v not in base)))   # 먹빛과 다른 칸만
        a = hex_rgb(tok['accent']); onacc = '#ffffff' if contrast(a, (255, 255, 255)) >= contrast(a, (20, 16, 10)) else '#14100a'
        core = ['--%s:%s' % (k, tok[k]) for k in TOKENS] + ['--draw:%s' % rgb_hex(map_neutral(hex_rgb(DEFAULT_STATUS[mode]['draw']), anchors(mode, tok))), '--acc:%s' % tok['accent'], '--acc-rgb:%d,%d,%d' % a, '--on-acc:%s' % onacc]
        # 이김 · 짐 · 주의 글자는 먹빛 값 그대로, 이 색 바탕에서 흐릴 때만 조금 밝게(어둡게)
        for k in STATUS:
            if k == 'draw': continue
            c0 = map_chroma(hex_rgb((skin.get('status') or {}).get(k) or DEFAULT_STATUS[mode][k]), hue_map(skin), float(skin.get('saturation', 1.0))); Lc, C, h = lch(c0); c = c0
            need = 3.0 if k in ('win', 'loss') and mode != 'light' else 4.5   # 바탕으로 쓰는 색은 흰 글자가 얹혀 덜 밝힌다
            while contrast(c, hex_rgb(tok['soft'])) < need and 0.2 < Lc < 0.9: Lc += 0.01 if mode != 'light' else -0.01; c = from_lch(Lc, C, h)
            if c != c0: core.append('--%s:%s' % (k, rgb_hex(c)))
        if mode == 'light': core.append('--acc-t:%s' % tok['accent'])
        H.append('%s[data-uiink]%s body:not(#uisk){%s}' % (at, sel, ';'.join(core)))
    css = re.sub(r'/\*.*?\*/', '', open(os.path.join(skin['_dir'], 'ink.css'), encoding='utf-8').read(), flags=re.S)
    for media, sel, body in parse_css(css):
        assert not media, 'ink.css 에는 @media 를 쓰지 않아요'
        H.append(scope(sel, sid).replace('[data-uiskin="%s"]' % sid, '[data-uiskin="%s"][data-uiink="%s"]' % (sid, iid)) + '{' + re.sub(r'\s+', ' ', body).strip() + '}')
    H.append('%s{--uiink-ok:%s}' % (at, iid))
    return '\n'.join(H) + '\n'

# ── 고르기 화면 목록 (mod-uiskin.js) ───────────────────────────
def preview(skin):
    out = {}
    for m in ('dark', 'black', 'light'):
        t = skin['modes'].get(m) or (skin['modes'].get('dark') if m == 'black' and not skin.get('only') else None)
        if t: out[m] = [t['bg'], t['panel'], t['soft'], t['line'], t['ink'], t['muted'], (lambda a: a if a != 'club' else '')(t.get('accent') or skin.get('accent', 'club'))]
    return out
def list_js(skins):
    arr = [{'id': s['id'], 'name': s['name'], 'author': s['author'], 'ver': s['version'], 'desc': s['description'], 'modes': sorted(k for k in s['modes']), 'pv': preview(s),
            'r': (s.get('layout', {}) or {}).get('radius', 1.0), 'font': (s.get('layout', {}) or {}).get('font', ''), **({'set': s['set']} if s.get('set') else {})} for s in skins]   # comp-set-v1: "set" = 대회 세트 테마 (세트를 가진 사람에게만 목록에 보여요)
    return json.dumps(arr, ensure_ascii=False, separators=(',', ':'))
BEGIN, END = '/*SKINS:BEGIN*/', '/*SKINS:END*/'

def all_skins(test=False):
    out, bad = [], 0
    if not os.path.isdir(SKINS): return out, 0
    for f in sorted(os.listdir(SKINS)):
        d = os.path.join(SKINS, f)
        if not os.path.isdir(d) or f == '_template' or (f.startswith('_') and not (test and f.startswith('_test-'))): continue
        s, E, W = load(d)
        for w in W: print('  ⚠ %s: %s' % (f, w))
        for e in E: print('  ❌ %s: %s' % (f, e))
        if s: out.append(s)
        else: bad += 1
        if s:
            for e in load_inks(s)[1]: print('  ❌ %s 색 %s' % (f, e)); bad += 1
    real = [s for s in out if not s['_dir'].split(os.sep)[-1].startswith('_')]
    if sum(s['id'] not in CLUB_DESIGNS for s in real) > MAX_SKINS:  # catalogue slots (MAX_SKINS); the club design collection is extra
        print('  ❌ 스킨은 %d개까지예요 (지금 %d개)' % (MAX_SKINS, len(real))); bad += 1
    return out, bad

def outputs(skins, live):
    o = {}
    inks = []
    for s in skins:
        o['v6-uiskin-%s.css' % s['id']] = build_css(s, live)
        for k in load_inks(s)[0]: o['v6-uiink-%s.css' % k['ink']] = build_ink(s, k, live); inks.append({'id': k['ink'], 'name': k['inkName'], 'dot': k['dot'], 'pv': preview(k)})
    mj = os.path.join(live, 'mod-uiskin.js')
    if os.path.exists(mj):
        t = open(mj, encoding='utf-8').read(); a, b = t.find(BEGIN), t.find(END)
        if a >= 0 and b > a: o['mod-uiskin.js'] = t[:a + len(BEGIN)] + 'var SKINS = ' + list_js(skins) + ', INKS = ' + json.dumps(inks, ensure_ascii=False, separators=(',', ':')) + ';' + t[b:]
    return o

def main(a):
    cmd = a[0] if a else 'check'
    if cmd == 'new':
        if len(a) < 2 or not ID_RE.match(a[1]): print('python3 tools/skins.py new <id> [--author GPT] [--name 이름]  (id: 영어 소문자 · 숫자 · -)'); return 2
        d = os.path.join(SKINS, a[1])
        if os.path.exists(d): print('이미 있어요: %s' % d); return 2
        shutil.copytree(os.path.join(SKINS, '_template'), d)
        j = json.load(open(os.path.join(d, 'skin.json'), encoding='utf-8')); j['id'] = a[1]
        if '--author' in a: j['author'] = a[a.index('--author') + 1]
        if '--name' in a: j['name'] = a[a.index('--name') + 1]
        json.dump(j, open(os.path.join(d, 'skin.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
        print('만들었어요: %s  → skin.json 의 색을 바꾸고 python3 tools/skins.py build' % d); return 0
    test = '--test' in a
    lives = [a[a.index('--test') + 1]] if test else LIVES
    skins, bad = all_skins(test)
    print('스킨 %d개 검사: %s' % (len(skins) + bad, '✅ 통과' if not bad else '❌ %d개 문제' % bad))
    if bad: return 1
    rc = 0
    for live in lives:
        if not os.path.isdir(live): continue
        # ai-only-v1: a skin.json with "editions": ["ai"] (픽셀 타운) is built only into the AI live folder
        sk = [x for x in skins if live == LIVES[0] or 'basic' in (x.get('editions') or ['ai', 'basic'])] if not test else skins
        want = outputs(sk, live)
        have = {f for f in os.listdir(live) if re.fullmatch(r'v6-ui(skin|ink)-[a-z0-9-]+\.css', f)}
        stale = [f for f, t in want.items() if not os.path.exists(os.path.join(live, f)) or open(os.path.join(live, f), encoding='utf-8').read() != t]
        extra = sorted(have - set(want))
        if cmd == 'build':
            for f in stale: open(os.path.join(live, f), 'w', encoding='utf-8', newline='\n').write(want[f])
            for f in extra: os.remove(os.path.join(live, f))
            print('  %s: %s%s' % (os.path.relpath(live, ROOT), ', '.join(stale) or '바뀐 것 없음', (' · 지움 ' + ', '.join(extra)) if extra else ''))
        else:
            if stale or extra: rc = 1; print('  ❌ %s 가 최신이 아니에요: %s → python3 tools/skins.py build' % (os.path.relpath(live, ROOT), ', '.join(stale + extra)))
        for f, t in want.items():
            if f.endswith('.css'): print('  · %s %.1f KB' % (f, len(t.encode('utf-8')) / 1024))
    # 이름표 안 붙은 새 색: tokenize.js 를 미리보기로 돌려 본다 (node 와 dev/v6 도구가 있을 때만 · 경고만)
    if cmd == 'check' and not test and shutil.which('node') and os.path.isdir(os.path.join(ROOT, 'dev', 'v6', 'node_modules')):
        import subprocess
        r = subprocess.run(['node', os.path.join(ROOT, 'tools', 'uiskin', 'tokenize.js'), LIVES[0], '--dry'], capture_output=True, text=True)
        m = re.search(r'hex (\d+) · rgb (\d+)', r.stdout or '')
        if m:
            n = int(m.group(1)) + int(m.group(2))
            print('  · 이름표 없는 새 색 %d곳%s' % (n, ' → node tools/uiskin/tokenize.js <live> (두 판) 후 build' if n else ' ✅'))
    return rc

if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
