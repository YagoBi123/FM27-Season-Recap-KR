# 화면 스킨 빠진 곳 찾기 (skincover.py, ui-skin-v1)
# 스킨을 켠 채 screens.py 와 같은 길로 모든 화면 · 안쪽 탭 · 팝업을 열고, 보이는 칸의 색(글자 · 바탕 · 테두리 · 그라데이션 · SVG)을 읽어
# "스킨이 바꿨어야 하는데 기본 색 그대로 남은 곳"을 찾는다. 수집품(상점 스킨 · 스코어보드 · 선수 카드 · 신문 지면 · 골 연출)은 뺀다.
# 같은 길로 찍은 스크린샷도 남긴다 (스킨마다 모든 화면이 한 모양인지 눈으로 보기).
#
#   bash dev/setup.sh                                      # 연습용 서버 (127.0.0.1:27027)
#   python3 dev/checks/skincover.py                        # 검사용 스킨 test-a, 다크 · 화이트, 1536×795
#   python3 dev/checks/skincover.py --skin gpt-stadium --theme dark,black,light --quick
# 결과: /tmp/skincover/<skin>-<theme>/report.md · shots/   (빠진 곳이 하나라도 있으면 종료 코드 1, --warn 이면 0)
import argparse, collections, json, os, re, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(ROOT, 'tools'))
import screens, skins

COVER = r"""
(arg) => {
  const D = new Set(arg.d), EX = new RegExp(arg.ex), W = innerWidth, H = innerHeight, out = { miss: [] }, seen = new Set();
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < H && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const cls = x => (typeof x.className === 'string' && x.className.trim() ? '.' + x.className.trim().split(/\s+/).slice(0,2).join('.') : x.tagName.toLowerCase() + (x.id ? '#' + x.id : ''));
  const tag = e => (e.parentElement ? cls(e.parentElement) + ' > ' : '') + cls(e);
  const exempt = e => { for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const c = (typeof p.className === 'string' ? p.className : (p.className && p.className.baseVal) || '') + ' #' + (p.id || ''); if (EX.test(' ' + c)) return true; } return false; };
  const key = c => { const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/); if (!m || (m[4] != null && +m[4] < 0.3)) return null; /* 옅은 겹침(그림자 · 선 · 바탕 물들이기)은 빼고 */ return Math.round(+m[1]) + ',' + Math.round(+m[2]) + ',' + Math.round(+m[3]); };
  const hex = k => '#' + k.split(',').map(v => (+v).toString(16).padStart(2, '0')).join('');
  const pops = [...document.querySelectorAll('body *')].filter(e => { if (!vis(e) || e.closest('header.top, aside.side, #toasts')) return false; const s = getComputedStyle(e); if (s.position !== 'fixed') return false; const r = e.getBoundingClientRect(); return r.width * r.height > 0.2 * W * H; }).filter((e, i, a) => !a.some(o => o !== e && o.contains(e)));
  const roots = pops.length ? pops : [document.querySelector('.view.on') || document.querySelector('#main'), document.querySelector('header.top'), document.querySelector('aside.side'), document.querySelector('#v6bar')].filter(Boolean);
  const add = (e, prop, k) => { const t = tag(e) + ' ' + prop + ' ' + hex(k); if (!seen.has(t)) { seen.add(t); out.miss.push(t); } };
  for (const root of roots) [root, ...root.querySelectorAll('*')].forEach(e => {
    if (e.tagName === 'IMG' || e.tagName === 'CANVAS' || e.tagName === 'IFRAME' || e.tagName === 'VIDEO' || !vis(e) || exempt(e)) return;
    const s = getComputedStyle(e), svg = e instanceof SVGElement;
    const txt = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const check = (prop, v) => { const k = v && key(v); if (k && D.has(k)) add(e, prop, k); };
    if (txt) check('color', s.color);
    check('background', s.backgroundColor);
    if (s.backgroundImage && s.backgroundImage !== 'none' && !/url\(/.test(s.backgroundImage)) (s.backgroundImage.match(/rgba?\([^)]+\)/g) || []).forEach(v => check('gradient', v));
    for (const sd of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(s['border' + sd + 'Width']) > 0 && s['border' + sd + 'Style'] !== 'none') check('border', s['border' + sd + 'Color']);
    if (svg) { if (s.fill && s.fill !== 'none') check('fill', s.fill); if (s.stroke && s.stroke !== 'none') check('stroke', s.stroke); }
  });
  out.miss = out.miss.slice(0, 60);
  return out;
}"""
EXEMPT_JS = r'[\s.](ysk-|sbx|bxv?-|bx\b|sk-|ycard|yc-|yflip|gw-|np-|pp-|paper|sh-sbst|sh-emos|sh-qm|cv-|rc-|tier-|rar-|crest|face|initials|logo)|#(ovgoal|gw|ysk-shop)'

def literals(live):
    """every literal colour the app's code writes (the default look's colours)"""
    out = set()
    for p in skins.src_files(live) + [os.path.join(live, 'index.html')]:
        t = open(p, encoding='utf-8').read()
        for h in re.findall(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])', t):
            try: out.add(skins.hex_rgb(h))
            except Exception: pass
        for r, g, b in re.findall(r'rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})', t): out.add((int(r), int(g), int(b)))
    return out

def missing_set(skin, mode, live):
    """default colours this skin maps to something visibly different = should not be seen with the skin on"""
    slots, rgbs = skins.scan(live)
    r = skins.slot_vals(skin, mode, slots, rgbs)
    if not r: return set()
    vals = dict(x.split(':', 1) for x in r[0] if not x.split(':', 1)[0].endswith('r') or ',' not in x.split(':', 1)[1])
    css = skins.build_css(skin, live)
    own = set()   # 스킨이 직접 정한 색 (토큰 · 칸 값 · 강조 위 글자)은 '안 바뀐 기본 색'이 아니다
    for h in re.findall(r'#([0-9a-fA-F]{6})\b', css): own.add(skins.hex_rgb(h))
    for r_, g_, b_ in re.findall(r'(?:r:|rgba?\()\s*(\d+),\s*(\d+),\s*(\d+)', css): own.add((int(r_), int(g_), int(b_)))
    D = set()
    for c in literals(live):
        if c in own: continue
        s = skins.slot(c)
        if not s or ('--ui' + s) not in vals: continue
        m = skins.hex_rgb(vals['--ui' + s])
        if sum(abs(a - b) for a, b in zip(c, m)) > 12: D.add('%d,%d,%d' % c)
    return D

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--skin', default='test-a'); ap.add_argument('--theme', default='dark,light')
    ap.add_argument('--profile', default='fhd125'); ap.add_argument('--url', default='http://127.0.0.1:27027/')
    ap.add_argument('--live', default='/home/claude/work/livetest', help='연습용 서버가 쓰는 화면 파일 폴더 (dev/setup.sh)')
    ap.add_argument('--out', default='/tmp/skincover'); ap.add_argument('--quick', action='store_true'); ap.add_argument('--warn', action='store_true')
    ap.add_argument('--views', default='')
    a = ap.parse_args()
    # 검사용 스킨(skins/_test-*)과 진짜 스킨을 연습용 서버 폴더에 만든다
    rc = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'skins.py'), 'build', '--test', a.live], capture_output=True, text=True)
    if rc.returncode: print(rc.stdout + rc.stderr); sys.exit(2)
    sd = None
    for f in sorted(os.listdir(skins.SKINS)):
        d = os.path.join(skins.SKINS, f)
        if os.path.isdir(d) and f.lstrip('_') == a.skin or (f.startswith('_test-') and f[1:] == a.skin): sd = d
    if not sd: print('스킨을 못 찾았어요: ' + a.skin); sys.exit(2)
    skin, E, _ = skins.load(sd)
    if not skin: print('\n'.join(E)); sys.exit(2)
    total = 0; summary = []
    for th in a.theme.split(','):
        mode = th if th in skin['modes'] or th != 'black' else 'dark'
        D = missing_set(skin, 'black' if th == 'black' else th, a.live)
        out = os.path.join(a.out, '%s-%s' % (a.skin, th)); shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
        if not D: summary.append('- %s: 이 스킨은 %s 테마를 바꾸지 않아요 (기본 모양)' % (th, th)); continue
        os.environ['V6'] = '1'
        os.environ['YG_INIT'] = "try{localStorage.setItem('yagobi.uiskin','%s');localStorage.setItem('yagobi.welcome','done')}catch(e){}" % a.skin
        screens.JS = COVER; screens.IGNORE = {'d': sorted(D), 'ex': EXEMPT_JS}
        opts = {'url': a.url, 'out': out, 'theme': th, 'zoom': '', 'quick': a.quick, 'shots': True, 'views': [x for x in a.views.split(',') if x], 'settle': 260, 'csszoom': False}
        res = screens.run_profile((a.profile, opts))
        by = collections.defaultdict(set)
        for f in res['found']: by[f['what']].add(f['screen'])
        n = len(by); total += n
        lines = ['# 화면 스킨 빠진 곳: %s · %s 테마 · %s' % (a.skin, th, res['size']), '', '기본 색 %d가지가 이 스킨에선 바뀌어야 해요. 그대로 남은 칸 %d종류 · 화면 %d개 · 오류 %d' % (len(D), n, len(res['shots']), len(res['errs'])), '']
        for w, scr in sorted(by.items(), key=lambda x: -len(x[1])): lines.append('- `%s` — %s' % (w, ', '.join(sorted(scr)[:5]) + (' 외 %d' % (len(scr) - 5) if len(scr) > 5 else '')))
        for e in res['errs']: lines.append('- ⚠ ' + e)
        open(os.path.join(out, 'report.md'), 'w').write('\n'.join(lines) + '\n')
        json.dump({'miss': {k: sorted(v) for k, v in by.items()}, 'errs': res['errs'], 'shots': res['shots']}, open(os.path.join(out, 'report.json'), 'w'), ensure_ascii=False, indent=1)
        summary.append('- %s: 빠진 칸 %d종류 · 화면 %d개 · 오류 %d → %s/report.md' % (th, n, len(res['shots']), len(res['errs']), out))
    print('화면 스킨 빠진 곳 찾기 (%s)' % a.skin); print('\n'.join(summary))
    sys.exit(0 if (a.warn or total == 0) else 1)

if __name__ == '__main__':
    main()
