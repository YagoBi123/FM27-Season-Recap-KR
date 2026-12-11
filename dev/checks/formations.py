# 포메이션 그림 점검 (formations.py) — jacob 12-05 "포메이션 관련은 항상 더블체크"
# 포메이션 · 라인업을 그리는 화면을 전부, FM 이 실제로 보내는 자리 코드(DCL · DMCR · AMR · WBL · STCL …)로 만든
# 19가지 라인업(비대칭 4-3-3, 3백 · 5백, 윙백, 버밍엄 4-1-2-2-1, 10명, 이름 빈칸, 라인업 없음 …)과 3가지 폭으로 열어
#   · 겹침(선수 칸끼리 20% 넘게) · 잘림(피치 밖 / 화면 밖) · 같은 선수 두 번 · 빈 이름 칸
#   · 왼쪽/오른쪽 뒤집힘(LB · LM · LW · LWB 가 오른쪽에, R 이 왼쪽에) · GK 가 맨 끝 줄이 아님 · 선수 수(10~11명)
# 을 자동으로 찾는다. 문제가 하나라도 있으면 종료 코드 1. 그림: /tmp/formations/sheet-<화면>.png
#
# 쓰는 법 (저장소 맨 위에서, 연습 서버 127.0.0.1:27027 이 떠 있어야 함 — dev/setup.sh):
#   python3 dev/checks/formations.py                 # 전부 (약 4분, 4프로세스)
#   python3 dev/checks/formations.py --quick         # 1536 폭 하나만
#   V6=1 python3 dev/checks/formations.py            # 야고비 6 으로 (LITE=1 도 같이 쓰면 Lite)
#   python3 dev/checks/formations.py --only 442,asym433 --views squad,recap
# screens.py 가 끝날 때 이것도 같이 돈다 (--no-formations 로 끔). gate.sh 도 마지막에 --quick 으로 돌린다.
import argparse, json, os, sys, urllib.request
from concurrent.futures import ProcessPoolExecutor

def L(*codes):
    names = ['Keeper', 'Ashford', 'Bale', 'Carver', 'Dunn', 'Ekwe', 'Fofana', 'Gray', 'Hollis', 'Ince', 'Jolley', 'Kerr']
    return [{'name': names[i] + ' ' + c, 'pos': c, 'line': None, 'index': i} for i, c in enumerate(codes)]
# FM 의 자리 코드 그대로. 이름 끝에 코드를 붙여 화면에서 누가 어디 섰는지 바로 보이게.
FIX = {
    '442':      ('4-4-2', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'MR', 'MCR', 'MCL', 'ML', 'STCR', 'STCL')),
    '433dm':    ('4-3-3 DM Wide', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'DMC', 'MCR', 'MCL', 'AMR', 'AML', 'STC')),
    '433flat':  ('4-3-3', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'MCR', 'MC', 'MCL', 'AMR', 'AML', 'STC')),
    '4231':     ('4-2-3-1 DM Wide', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'DMCR', 'DMCL', 'AMR', 'AMC', 'AML', 'STC')),
    '4141':     ('4-1-4-1 DM Wide', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'DMC', 'MR', 'MCR', 'MCL', 'ML', 'STC')),
    '41212':    ('4-1-2-1-2 Narrow', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'DMC', 'MCR', 'MCL', 'AMC', 'STCR', 'STCL')),
    '424':      ('4-2-4 Wide', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'MCR', 'MCL', 'AMR', 'AML', 'STCR', 'STCL')),
    '352wb':    ('3-5-2 WB', L('GK', 'DCR', 'DC', 'DCL', 'WBR', 'MCR', 'MC', 'MCL', 'WBL', 'STCR', 'STCL')),
    '343':      ('3-4-3', L('GK', 'DCR', 'DC', 'DCL', 'MR', 'MCR', 'MCL', 'ML', 'AMR', 'STC', 'AML')),
    '5212wb':   ('5-2-1-2 WB', L('GK', 'WBR', 'DCR', 'DC', 'DCL', 'WBL', 'MCR', 'MCL', 'AMC', 'STCR', 'STCL')),
    '532':      ('5-3-2', L('GK', 'DR', 'DCR', 'DC', 'DCL', 'DL', 'MCR', 'MC', 'MCL', 'STCR', 'STCL')),
    'asym433':  ('4-3-3 Asym', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'DMCL', 'MCR', 'MC', 'AMR', 'STCR', 'STCL')),
    'bhm41221': ('4-1-2-2-1 DM Wide', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'DMC', 'MCR', 'MCL', 'AMR', 'AML', 'STC')),
    '541':      ('5-4-1', L('GK', 'WBR', 'DCR', 'DC', 'DCL', 'WBL', 'MR', 'MCR', 'MCL', 'ML', 'STC')),
    'diamond':  ('4-4-2 Diamond Narrow', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'DMC', 'MCR', 'MCL', 'AMC', 'STCR', 'STCL')),
    '10men':    ('4-4-1', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'MR', 'MCR', 'MCL', 'ML', 'STC')),
    '8only':    ('4-4-2', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'MR', 'MCR', 'MCL')),
    'blank':    ('4-4-2', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'MR', 'MCR', 'MCL', 'ML', 'STCR', 'STCL')),
    '41131':    ('4-1-1-3-1 DM Asym', L('GK', 'DR', 'DCR', 'DCL', 'DL', 'DMCL', 'MCR', 'AMR', 'AMC', 'AML', 'STC')),   # jacob 12-11 Bradford: 7 lines, lone DMCL + MCR pivot
    'nolineup': ('', []),
}
FIX['blank'][1][6]['name'] = ''
WIDTHS = [(1203, 616), (1536, 795), (1920, 1009)]
# 화면: (이름, navGo 키, 미리 넣을 localStorage, 열고 나서 할 JS)
VIEWS = [
    ('now', 'now', {'yagobi.nx.open': '1'}, None),
    ('squad', 'squad', {}, None),
    ('tactic', 'tactic', {}, None),
    ('club', 'club', {}, None),
    ('review', 'now', {}, "window.__ydev&&__ydev.review()"),
    ('deck', 'deck', {}, None),
    ('story', 'story', {}, None),
    ('scout', 'scout', {}, None),
    ('month', 'now', {}, "(()=>{try{const g=(YG.data()||{}).gameDate||'';const d=new Date(g.slice(0,7)+'-01');d.setMonth(d.getMonth()-1);window.__ydev&&__ydev.month(d.toISOString().slice(0,7));}catch(e){}})()"),
]
PLAYER = '.pp, .sr-pl, .mx-p, .sc-slot, .tl-node, .bd-pk:not(.ghost), .np-pp, .ht-pk:not(.ghost), .mp-p'

JS = r"""(A) => {
  const sel = A.sel, minN = A.min;
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && !e.closest('.view:not(.on)'); };   // sw-cv-v1: a hidden room keeps its boxes (content-visibility)
  const nodes = [...document.querySelectorAll(sel)].filter(vis).filter(e => !e.parentElement.closest(sel));
  // a pitch = the nearest ancestor that holds 7+ player nodes
  const groups = new Map();
  nodes.forEach(n => { let a = n.parentElement; while (a && a !== document.body && a.querySelectorAll(sel).length < 7) a = a.parentElement; if (!a || a === document.body) return; if (!groups.has(a)) groups.set(a, []); groups.get(a).push(n); });
  const out = [];
  const tag = x => (typeof x.className === 'string' && x.className.trim() ? '.' + x.className.trim().split(/\s+/).slice(0, 2).join('.') : x.tagName.toLowerCase());
  const SIDE = /\b(LB|LWB|LM|LW|RB|RWB|RM|RW|GK)\b/;
  groups.forEach((ns, g) => {
    const gr = g.getBoundingClientRect(), W = window.innerWidth, issues = [];
    const R = ns.map(n => { const r = n.getBoundingClientRect(); return { n, r, t: (n.innerText || '').replace(/\s+/g, ' ').trim(), pid: n.getAttribute('data-pid') || '' }; });
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
      const a = R[i].r, b = R[j].r, ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)), iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      const sm = Math.min(a.width * a.height, b.width * b.height); if (sm && ix * iy / sm > 0.2) issues.push('겹침 ' + R[i].t.slice(0, 18) + ' ↔ ' + R[j].t.slice(0, 18) + ' ' + Math.round(ix * iy / sm * 100) + '%');
    }
    R.forEach(x => { const r = x.r; if (r.left < gr.left - 3 || r.right > gr.right + 3 || r.top < gr.top - 3 || r.bottom > gr.bottom + 3) issues.push('피치 밖 ' + x.t.slice(0, 18)); if (r.left < 0 || r.right > W + 1) issues.push('화면 밖 ' + x.t.slice(0, 18)); if (!x.t) issues.push('빈 칸 (글자 없음)'); });
    const seen = {}; R.forEach(x => { if (x.pid) { if (seen[x.pid]) issues.push('같은 선수 두 번 ' + x.pid); seen[x.pid] = 1; } });
    const cx = gr.left + gr.width / 2, ys = R.map(x => x.r.top + x.r.height / 2), yMin = Math.min(...ys), yMax = Math.max(...ys);
    // 왼쪽 · 오른쪽: 이름 끝의 FM 코드(…DL, …WBR)나 칸에 적힌 자리(LB, RW)로 본다. 세로로 누운 피치(폭 < 높이)는 건너뜀.
    const landscape = gr.width >= gr.height * 0.9;
    R.forEach(x => {
      const code = (x.t.match(/\b(DL|DR|WBL|WBR|ML|MR|AML|AMR|DCL|DCR|DMCL|DMCR|MCL|MCR|STCL|STCR)\b/) || [])[1], m = x.t.match(SIDE), mid = x.r.left + x.r.width / 2;
      const side = code ? (/L$/.test(code) ? 'L' : 'R') : m && m[1] !== 'GK' && !x.n.querySelector('.ycard') ? m[1][0] : '';   // 카드 얼굴의 자리는 선수 자리라 빼고, 칸에 적힌 자리만
      if (!landscape || !side || /^(DCL|DCR|DMCL|DMCR|MCL|MCR|STCL|STCR)$/.test(code || '')) return;
      if (side === 'L' && mid > cx + 8) issues.push('왼쪽 선수가 오른쪽에 ' + x.t.slice(0, 18));
      if (side === 'R' && mid < cx - 8) issues.push('오른쪽 선수가 왼쪽에 ' + x.t.slice(0, 18));
    });
    const gk = R.filter(x => /\bGK\b|Keeper/.test(x.t));
    if (landscape && gk.length === 1) { const y = gk[0].r.top + gk[0].r.height / 2; if (Math.abs(y - yMin) > 6 && Math.abs(y - yMax) > 6) issues.push('GK 가 맨 끝 줄이 아님'); }
    const xiLike = R.some(x => x.n.matches('.pp, .sr-pl, .mx-p, .np-pp'));
    if (xiLike && (R.length < minN || R.length > 11)) issues.push('선수 수 ' + R.length);
    const h = g.closest('.card, .srv-c, .bxw, .np-box, .tw-box, section');
    const title = h ? ((h.querySelector('h3, h4') || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 70) : '';
    out.push({ pitch: tag(g), title, n: R.length, issues, box: [Math.round(gr.left), Math.round(gr.top + scrollY), Math.round(gr.width), Math.round(gr.height)] });
  });
  return out;
}"""

def run(job):
    fx, (W, H), views, url, out, theme = job
    from playwright.sync_api import sync_playwright
    form, lu = FIX[fx]
    base = json.load(open(os.path.join(out, 'base.json')))
    data = dict(base); data['formation'] = form; data['lineup'] = lu; data.pop('liveMatch', None)
    res = []
    with sync_playwright() as p:
        exe = '/opt/pw-browsers/chromium' if os.path.exists('/opt/pw-browsers/chromium') else None
        b = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
        for vw in views:
            vn, key, ls, after = vw[:4]
            body = json.dumps(dict(data, **(vw[4] if len(vw) > 4 else {})))
            ctx = b.new_context(viewport={'width': W, 'height': H}, color_scheme=theme)
            pg = ctx.new_page(); errs = []
            init = {'yagobi.theme': theme, 'yagobi.whatsnew': '9.9.9', 'yagobi.v6.tour': '1'}
            if os.environ.get('V6'): init['yagobi.v6'] = '1'
            else: init['yagobi.v6'] = '0'
            if os.environ.get('LITE'): init['yagobi.layout'] = 'lite'
            init.update(ls)
            pg.add_init_script('try{' + ''.join('localStorage.setItem(%s,%s);' % (json.dumps(k), json.dumps(v)) for k, v in init.items()) + '}catch(e){}')
            pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
            pg.route('**/api/live*', (lambda bd: lambda r: r.fulfill(status=200, content_type='application/json', body=bd))(body))
            pg.goto(url + ('?ydev=1' if after and '__ydev' in after else '')); pg.wait_for_timeout(2600)
            kill = "document.querySelectorAll('.celebrate,.ik,.sum-card,.wn-ov,.toast,.note,.pms-ov,.tw-ov:not(.mon-ov)').forEach(x=>x.remove())"
            pg.evaluate(kill); pg.keyboard.press('Escape')
            try: pg.evaluate('v=>YG.navGo(v)', key)
            except Exception: pass
            pg.wait_for_timeout(1300); pg.evaluate(kill)
            if after: pg.evaluate(after); pg.wait_for_timeout(900)
            r = pg.evaluate(JS, {'sel': PLAYER, 'min': 11 if len(lu) == 11 else max(1, len(lu)) if lu else 1})
            shot = os.path.join(out, 'shots', '%s-%s-%d.png' % (vn, fx, W))
            boxes = [x['box'] for x in r]
            if boxes:
                x0 = min(bx[0] for bx in boxes); y0 = min(bx[1] for bx in boxes); x1 = max(bx[0] + bx[2] for bx in boxes); y1 = max(bx[1] + bx[3] for bx in boxes)
                try: pg.screenshot(path=shot, full_page=True, clip={'x': max(0, x0 - 8), 'y': max(0, y0 - 40), 'width': min(W, x1 - x0 + 16), 'height': min(2400, y1 - y0 + 48)})
                except Exception: shot = ''
            else: shot = ''
            res.append({'fx': fx, 'w': W, 'view': vn, 'pitches': r, 'errs': errs, 'shot': shot})
            ctx.close()
        b.close()
    return res

def sheet(out, view, rows):
    from PIL import Image, ImageDraw
    shots = [r for r in rows if r['view'] == view and r['shot'] and os.path.exists(r['shot']) and r['w'] == 1536]
    if not shots: return None
    ims = []
    for r in shots:
        im = Image.open(r['shot']).convert('RGB'); im.thumbnail((520, 520)); ims.append((r, im))
    cols = 4; cw = 530; rh = max(i.size[1] for _, i in ims) + 26
    S = Image.new('RGB', (cols * cw, ((len(ims) + cols - 1) // cols) * rh), (13, 17, 23)); D = ImageDraw.Draw(S)
    for k, (r, im) in enumerate(ims):
        x = (k % cols) * cw + 5; y = (k // cols) * rh
        bad = sum(len(p['issues']) for p in r['pitches'])
        D.text((x, y + 5), '%s %s' % (r['fx'], ('OK' if not bad else 'X %d' % bad)), fill=(120, 220, 120) if not bad else (255, 110, 90))
        S.paste(im, (x, y + 22))
    p = os.path.join(out, 'sheet-%s.png' % view); S.save(p); return p

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://127.0.0.1:27027/')
    ap.add_argument('--out', default='/tmp/formations')
    ap.add_argument('--theme', default='dark')
    ap.add_argument('--quick', action='store_true')
    ap.add_argument('--only', default='')
    ap.add_argument('--views', default='')
    ap.add_argument('--jobs', type=int, default=4)
    a = ap.parse_args()
    os.makedirs(os.path.join(a.out, 'shots'), exist_ok=True)
    base = json.loads(urllib.request.urlopen(a.url.rstrip('/') + '/api/live', timeout=10).read().decode('utf-8'))
    json.dump(base, open(os.path.join(a.out, 'base.json'), 'w'))
    fxs = [f for f in FIX if not a.only or f in a.only.split(',')]
    views = [v for v in VIEWS if not a.views or v[0] in a.views.split(',')]
    widths = [WIDTHS[1]] if a.quick else WIDTHS
    jobs = [(f, w, views, a.url, a.out, a.theme) for f in fxs for w in widths]
    rows = []
    with ProcessPoolExecutor(a.jobs) as ex:
        for r in ex.map(run, jobs): rows.extend(r)
    bad = [(r, p, i) for r in rows for p in r['pitches'] for i in p['issues']] + [(r, None, 'JS 오류 ' + e) for r in rows for e in r['errs']]
    lines = ['# 포메이션 그림 점검', '', '라인업 %d가지 × 폭 %s × 화면 %d개 · 피치 %d개 · 문제 **%d**' % (len(fxs), '/'.join(str(w[0]) for w in widths), len(views), sum(len(r['pitches']) for r in rows), len(bad)), '']
    seenv = {}
    for r in rows: seenv.setdefault(r['view'], set()).add(len(r['pitches']))
    lines.append('화면별 피치 수: ' + ', '.join('%s %s' % (k, '/'.join(map(str, sorted(v)))) for k, v in seenv.items()))
    lines.append('')
    for r, p, i in bad: lines.append('- %s · %s · %d · %s: %s' % (r['view'], r['fx'], r['w'], (p or {}).get('title', '') or (p or {}).get('pitch', ''), i))
    sheets = [s for s in (sheet(a.out, v[0], rows) for v in views) if s]
    lines += ['', '그림: ' + ', '.join(sheets)]
    open(os.path.join(a.out, 'report.md'), 'w').write('\n'.join(lines) + '\n')
    json.dump(rows, open(os.path.join(a.out, 'report.json'), 'w'), ensure_ascii=False)
    print('\n'.join(lines[:3] + lines[4:4 + min(60, len(bad) + 2)]))
    print('합계: %d' % len(bad))
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
