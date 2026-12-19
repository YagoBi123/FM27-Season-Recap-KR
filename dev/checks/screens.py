# 해상도 · 배율 점검 (screens.py)
# 야고비 앱(WebView2)의 모든 화면 · 안쪽 탭 · 주요 팝업을 자주 쓰는 해상도와 Windows 배율 조합에서 열어
# 잘림 · 겹침 · 넘침 · 가로 스크롤 · 화면 밖으로 나간 팝업을 자동으로 찾고 화면마다 스크린샷을 남긴다.
#
# 쓰는 법 (저장소 맨 위에서):
#   bash dev/setup.sh                       # 연습용 서버(127.0.0.1:27027)와 연습 데이터 준비
#   python3 dev/checks/screens.py           # 전체 (약 10~15분, 4프로세스)
#   python3 dev/checks/screens.py --quick   # 안쪽 탭 빼고 화면 + 팝업만 (약 3분)
#   python3 dev/checks/screens.py --only fhd125,hd --theme light
#   python3 dev/checks/screens.py --zoom 120   # 야고비 설정의 글자 크기 120% (90 · 110 · 130 도 가능)
#   python3 dev/checks/screens.py --sweep      # 창 크기 16가지(900~2560 폭, 낮은 높이 포함): 모서리로 끌어 쓰는 경우
# 결과: /tmp/screens/report.md · report.json · shots/<프로필>/<화면>.png · sheets/<화면>.png(프로필 나란히)
# 문제가 하나라도 있으면 종료 코드 1 (출시 전 점검에서 그대로 쓸 수 있다).
# 끝에 포메이션 그림 점검(dev/checks/formations.py)도 같이 돈다 (--no-formations 로 끔).
#
# 프로필의 폭 · 높이는 "CSS 픽셀"이다: 모니터 해상도 ÷ Windows 배율, 그리고 작업 표시줄(약 40~48px)과
# 야고비 창 제목 줄(약 31px)을 뺀 값. 야고비 창은 처음에 min(1440×배율, 작업 영역 94%) × min(920×배율, 94%)로
# 열리므로(Program.cs MainForm) "기본 창" 프로필도 같이 본다.
import argparse, json, os, sys, time, collections
from concurrent.futures import ProcessPoolExecutor

PROFILES = [
    # 이름, 설명, CSS 폭, CSS 높이, 배율(deviceScaleFactor)
    ('hd',      '1366×768 · 100% · 최대화',            1366,  697, 1.0),
    ('hdplus',  '1600×900 · 100% · 최대화',            1600,  829, 1.0),
    ('fhd',     '1920×1080 · 100% · 최대화',           1920, 1009, 1.0),
    ('fhd125',  '1920×1080 · 125% · 최대화 (노트북)',   1536,  795, 1.25),
    ('fhd150',  '1920×1080 · 150% · 최대화 (노트북)',   1280,  657, 1.5),
    ('fhd150w', '1920×1080 · 150% · 기본 창 크기',      1203,  616, 1.5),
    ('qhd150',  '2560×1440 · 150% · 최대화',           1707,  898, 1.5),
    ('qhd',     '2560×1440 · 100% · 최대화',           2560, 1369, 1.0),
    ('uhd150',  '3840×2160 · 150% · 최대화',           2560, 1369, 1.5),
    ('uhd',     '3840×2160 · 100% · 최대화',           3840, 2089, 1.0),
]
# 같은 CSS 크기는 배율만 달라도 따로 본다(반올림 차이로 1px 잘림이 생기는 일이 있다). uhd150은 --all 에서만.
# 창 모서리를 끌어 아무 크기로 쓰는 사람용: --sweep 은 폭 900~2560 을 촘촘히, 높이도 낮은 것부터 섞어서 본다.
for _w, _h in [(900, 560), (960, 600), (1024, 640), (1100, 700), (1180, 600), (1250, 760), (1320, 640), (1400, 820), (1460, 700), (1540, 900),
               (1640, 760), (1760, 980), (1850, 700), (2000, 1100), (2300, 900), (2560, 1080)]:
    PROFILES.append(('w%d' % _w, '창 %d×%d (모서리로 조절)' % (_w, _h), _w, _h, 1.0))
SWEEP = [p[0] for p in PROFILES if p[0].startswith('w')]
DEFAULT = ['hd', 'hdplus', 'fhd', 'fhd125', 'fhd150', 'fhd150w', 'qhd150', 'qhd', 'uhd']

# 일부러 잘라 두는 장식 · 가로로 넘겨 보는 띠. 여기 넣을 때는 이유를 같이 적는다.
IGNORE = [
    '.rc-',        # 리캡 이미지: 고정 크기 캔버스를 줄여 보여 준다
    '.col-art',    # 장식 그림
    '.exmatch', '.bf-v', '.bf-rows',  # deep_audit 에서 알려진 장식 잘림
    '.ticker',     # 흘러가는 전광판 띠
    '.cd-mini',    # 대시보드 최근 받은 카드: 한 줄에 들어가는 만큼만 보여 주고 나머지 줄은 일부러 숨긴다
    '.sh-sbst', '.sh-emos', '.sh-qm',  # Y코인 상점 칸 안의 작은 미리보기(실제 스킨을 줄여 잘라 보여 준다)
]

JS = r"""(ign) => {
  const out = {hscroll:[], wide:[], hclip:[], vclip:[], over:[], offscreen:[], squeeze:[], hwrap:[], bad:[]};
  const W = window.innerWidth, H = window.innerHeight;
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const cls = x => (typeof x.className === 'string' && x.className.trim() ? '.' + x.className.trim().split(/\s+/).slice(0,2).join('.') : x.tagName.toLowerCase() + (x.id ? '#' + x.id : ''));
  const tag = e => (e.parentElement ? cls(e.parentElement) + ' > ' : '') + cls(e);
  const ignored = e => { for (let p = e; p && p !== document.body; p = p.parentElement) { const c = typeof p.className === 'string' ? p.className : ''; if (ign.some(k => c.indexOf(k.slice(1)) >= 0 && k[0] === '.')) return true; } return false; };
  // 가로 스크롤: 문서 전체, 그리고 세로로 스크롤되는 큰 틀(#main, .content, 팝업 안쪽)
  const se = document.scrollingElement;
  if (se.scrollWidth > W + 1) out.hscroll.push('page ' + W + '<' + se.scrollWidth);
  document.querySelectorAll('#main, .content, .layout, .side, .tw-ov *, .modal *, .drawer-card').forEach(e => {
    if (!vis(e)) return; const s = getComputedStyle(e);
    if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && /auto|scroll/.test(s.overflowY) && e.scrollWidth > e.clientWidth + 2 && e.clientHeight > 120) out.hscroll.push(tag(e) + ' ' + e.clientWidth + '<' + e.scrollWidth);
  });
  // 보이는 팝업이 있으면 그 팝업만, 없으면 지금 화면 + 위쪽 줄 + 메뉴
  // 팝업 = 화면의 1/5 이상을 덮는 position:fixed 요소(맨 위 줄 · 메뉴 · 알림 띠 제외). 모듈이 만드는 새 팝업도 자동으로 잡힌다.
  const pops = [...document.querySelectorAll('body *')].filter(e => { if (!vis(e) || e.closest('header.top, aside.side, #toasts')) return false; const s = getComputedStyle(e); if (s.position !== 'fixed') return false; const r = e.getBoundingClientRect(); return r.width * r.height > 0.2 * W * H; }).filter((e, i, a) => !a.some(o => o !== e && o.contains(e)));
  const roots = pops.length ? pops : [document.querySelector('.view.on') || document.querySelector('#main'), document.querySelector('header.top'), document.querySelector('aside.side')].filter(Boolean);
  // 넘친 상자 안에서 실제로 잘린 글자를 찾는다. 장식(absolute로 띄운 얼굴 · 배경 그림)이 삐져나간 것은 문제로 보지 않는다.
  const cutText = (box, ax) => {
    const br = box.getBoundingClientRect();
    for (const k of box.querySelectorAll('*')) {
      if (k.children.length || !k.textContent.trim() || !vis(k)) continue;
      let deco = false; for (let q = k; q && q !== box; q = q.parentElement) { const qs = getComputedStyle(q); if (qs.position === 'absolute' || qs.position === 'fixed') { deco = true; break; } } if (deco) continue;
      const r = k.getBoundingClientRect();
      if (ax === 'y' ? (r.bottom > br.bottom + 2 && r.top < br.bottom) || (r.top >= br.bottom) : (r.right > br.right + 2)) return k.textContent.trim().slice(0, 16);
    }
    return '';
  };
  const scroller = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p); if (/auto|scroll|hidden|clip/.test(ps.overflowX)) return p; } return null; };
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) { const t = n.textContent; if (/\bundefined\b|\bNaN\b|\[object|�|\bnull\b(?!\w)|Infinity/.test(t) && n.parentElement && vis(n.parentElement) && !n.parentElement.closest('script,style,select,textarea')) out.bad.push(tag(n.parentElement) + ': ' + t.trim().slice(0, 40)); }
    [root, ...root.querySelectorAll('*')].forEach(e => {
      if (e.closest('svg') || !vis(e) || ignored(e)) return;
      const s = getComputedStyle(e), r = e.getBoundingClientRect();
      if (e.tagName === 'IMG' || e.tagName === 'CANVAS' || e.tagName === 'IFRAME') return;
      // 팝업 안 내용이 화면 위 · 아래 · 옆으로 나가서 스크롤로도 못 닿음
      if (pops.length && e.textContent.trim() && r.height > 6) {
        const o = Math.max(r.bottom - H, -r.top, r.right - W, -r.left);
        if (o > 2) {
          let reach = false;
          for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p); if ((/auto|scroll/.test(ps.overflowY) && p.scrollHeight > p.clientHeight + 1) || (/auto|scroll/.test(ps.overflowX) && p.scrollWidth > p.clientWidth + 1) || /hidden|clip/.test(ps.overflowY + ps.overflowX)) { reach = true; break; } }
          const par = e.parentElement; const parOut = par && (() => { const q = par.getBoundingClientRect(); return Math.max(q.bottom - H, -q.top, q.right - W, -q.left) > 2; })();
          if (!reach && !(parOut && root.contains(par) && par !== root)) out.offscreen.push(tag(e) + ' ' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
        }
      }
      // 화면 오른쪽 밖으로 나간 요소 (가로 스크롤 틀 안은 제외)
      if (r.right > W + 2 && r.left < W && s.position !== 'fixed') { const sc = scroller(e); if (!sc) out.wide.push(tag(e) + ' →' + Math.round(r.right)); else { const pr = sc.getBoundingClientRect(); const ps = getComputedStyle(sc); if (/hidden|clip/.test(ps.overflowX) && !/auto|scroll/.test(ps.overflowX) && r.left < pr.right - 4 && r.right > pr.right + 2 && e.children.length === 0 && e.textContent.trim() && s.textOverflow !== 'ellipsis' && !e.closest('.ytabs,.bk-tabs,.segs,.tabs,.seg,.marquee,.tk,.cd-mini')) out.hclip.push(tag(e) + ' "' + e.textContent.trim().slice(0, 16) + '"'); } }
      const hy = s.overflowY === 'hidden' || s.overflowY === 'clip', hx = s.overflowX === 'hidden' || s.overflowX === 'clip';
      if (hy && e.scrollHeight > e.clientHeight + 3 && e.clientHeight > 0 && !/-webkit-box/.test(s.display) && s.webkitLineClamp === 'none' && s.whiteSpace !== 'nowrap' && e.textContent.trim()) { const c = cutText(e, 'y'); if (c) out.vclip.push(tag(e) + ' ' + e.clientHeight + '<' + e.scrollHeight + ' "' + c + '"'); }
      if (hx && s.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 3 && e.clientWidth > 0 && e.textContent.trim()) { const c = cutText(e, 'x'); if (c) out.hclip.push(tag(e) + ' ' + e.clientWidth + '<' + e.scrollWidth + ' "' + c + '"'); }
      // 카드 제목 줄이 두 줄로 꺾임 (제목 옆 설명 · 버튼에 밀려서)
      if (/^H[23]$/.test(e.tagName) && e.closest('.card') && e.querySelector('small') && s.display === 'flex') { const lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.3; const tn = [...e.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (tn) { const rg = document.createRange(); rg.selectNodeContents(tn); const rs = [...rg.getClientRects()].filter(q => q.width > 1); if (new Set(rs.map(q => Math.round(q.top))).size > 1) out.hwrap.push(tag(e) + ' "' + tn.textContent.trim().slice(0, 16) + '"'); } }
      // 말줄임(…)으로 글자가 거의 다 사라짐: 보이는 폭이 원래 글자 폭의 40% 미만
      if (s.textOverflow === 'ellipsis' && e.children.length === 0 && e.textContent.trim().length > 3 && e.scrollWidth > e.clientWidth + 3 && e.clientWidth < 0.4 * e.scrollWidth) out.squeeze.push(tag(e) + ' ' + e.clientWidth + '/' + e.scrollWidth + ' "' + e.textContent.trim().slice(0, 16) + '"');
      // 글자가 있는 형제끼리 겹침
      const kids = [...e.children].filter(k => vis(k) && !['absolute','fixed','sticky'].includes(getComputedStyle(k).position) && k.textContent.trim());
      if (kids.length >= 2 && kids.length <= 16) for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
        const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
        const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ix > 4 && iy > 4 && ix * iy > 0.25 * Math.min(a.width * a.height, b.width * b.height)) {
          const sa = getComputedStyle(kids[i]), sb = getComputedStyle(kids[j]);
          if (sa.gridArea === sb.gridArea && sa.gridRowStart !== 'auto') continue;
          if (sa.display === 'inline' || sb.display === 'inline') continue;  // 여러 줄로 감긴 글자 상자는 사각형이 겹쳐 보일 뿐이다
          if (parseFloat(sa.marginTop) < -3 || parseFloat(sb.marginTop) < -3 || parseFloat(sb.marginLeft) < -3 || parseFloat(sa.marginLeft) < -3) continue;
          out.over.push(tag(kids[i]) + ' × ' + cls(kids[j]));
        }
      }
    });
  }
  for (const k in out) out[k] = [...new Set(out[k])].slice(0, 12);
  return out;
}"""

KILL = "document.querySelectorAll('.celebrate .cb-x,.ik-x,.tw-ov .tw-x,.wn-ov .tw-x').forEach(x=>x.click())"


def run_profile(args):
    pname, opts = args
    from playwright.sync_api import sync_playwright
    prof = [p for p in PROFILES if p[0] == pname][0]
    _, label, W, H, dsf = prof
    if opts['zoom'] and not opts['csszoom']:
        # 야고비 글자 크기 = WebView2 자체 배율(Yagobi.exe 가 ZoomFactor 로 적용): 화면 폭이 그만큼 좁아지고 픽셀은 촘촘해진다
        z = int(opts['zoom']) / 100.0; W, H, dsf = round(W / z), round(H / z), dsf * z
    out_dir = os.path.join(opts['out'], 'shots', pname); os.makedirs(out_dir, exist_ok=True)
    found = []; errs = []; shots = {}
    def rec(where, r):
        for kind, items in r.items():
            for x in items: found.append({'profile': pname, 'screen': where, 'kind': kind, 'what': x})
    with sync_playwright() as p:
        try: b = p.chromium.launch()
        except Exception:  # 파이썬 playwright 와 설치된 브라우저 버전이 다를 때 (클라우드 컨테이너)
            b = p.chromium.launch(executable_path=os.environ.get('YAGOBI_CHROME', '/opt/pw-browsers/chromium'), args=['--headless=new', '--no-sandbox'])
        ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=dsf)
        init = "try{localStorage.setItem('yagobi.theme','%s');%s}catch(e){}" % (opts['theme'], ("localStorage.setItem('yagobi.zoom','%s');" % opts['zoom']) if opts['zoom'] else '')
        if os.environ.get('V6'): init = init.replace('}catch', "localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.v6.tour','1');" + ("localStorage.setItem('yagobi.layout','lite');" if os.environ.get('LITE') else '') + "}catch")
        if not opts['csszoom']: init += "window.__yagobiZoom=true;"   # 새 Yagobi.exe 처럼: 페이지는 CSS zoom 을 쓰지 않는다
        if os.environ.get('YG_INIT'): init += os.environ['YG_INIT']   # ui-skin-v1: 예) YG_INIT="localStorage.setItem('yagobi.uiskin','test-a');" — 스킨을 켠 채 같은 점검
        ctx.add_init_script(init)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('script error: ' + str(e)[:140]))
        # The live review opener was retired from the newspaper. Expose the
        # same test-only review hook used by formations.py on the local mock.
        from urllib.parse import urlsplit, urlunsplit
        u = urlsplit(opts['url'])
        query = '&'.join(filter(None, (u.query, 'ydev=1')))
        pg.goto(urlunsplit(u._replace(query=query))); pg.wait_for_timeout(3000)
        def closeall():
            for _ in range(30):
                if not pg.evaluate("!!document.querySelector('.celebrate .cb-x,.ik-x,.tw-ov .tw-x')"): break
                pg.evaluate(KILL); pg.wait_for_timeout(250)
            pg.evaluate("document.querySelectorAll('#toasts > *,.toast,.note,.walk').forEach(x=>x.remove())")
        closeall()
        def scan(where, shot=False):
            pg.wait_for_timeout(opts['settle'])
            try: rec(where, pg.evaluate(JS, IGNORE))
            except Exception as e: errs.append('scan ' + where + ': ' + str(e)[:100])
            if shot and opts['shots']:
                f = os.path.join(out_dir, where.replace('/', '_').replace(' ', '_') + '.png')
                pg.screenshot(path=f, scale='css'); shots[where] = f
        def esc():
            pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
            pg.evaluate("document.querySelectorAll('.tw-ov .tw-x, .diag-ov .tw-x, .modal .close, #drawerClose, .st-x, [data-close], #ysk-shop .sh-x').forEach(x=>{try{x.click()}catch(e){}})"); pg.wait_for_timeout(200)
            pg.evaluate("document.querySelectorAll('.tw-ov,.diag-ov').forEach(x=>x.remove())")
        opened = set()
        views = pg.evaluate("[...document.querySelectorAll('#subs .sub[data-view]')].map(x=>x.getAttribute('data-view'))")
        # 야고비 6 방 탭에만 있는 화면 (옛 메뉴에 버튼이 없음): YG.navGo 로 연다
        V6ONLY = [x for x in pg.evaluate("['rival','lab','records','lobby'].filter(v=>document.getElementById('view-'+v))") if x not in views]
        views = views + V6ONLY
        if opts['views']: views = [v for v in views if v in opts['views']]
        TABSEL = "#view-%s .seg button, #view-%s .ytabs button, #view-%s .cd-tabs button, #view-%s [data-tab]"
        for v in views:
            esc()
            if v in V6ONLY: pg.evaluate("v=>window.YG.navGo(v)", v)
            else: pg.evaluate("v=>document.querySelector('#subs .sub[data-view='+v+']').click()", v)
            pg.wait_for_timeout(500); closeall()
            pg.evaluate("document.querySelector('#main') && (document.querySelector('#main').scrollTop=0)")
            if v == 'lab':
                try: pg.wait_for_selector('#view-lab .lab-tabs button', state='visible', timeout=5000)
                except Exception as e: errs.append('lab tabs: ' + str(e)[:100])
            scan(v, True)
            # 이 화면에 있는 팝업 여는 버튼(data-…open)을 종류마다 하나씩 눌러 본다
            if not opts['quick']:
                for attr in pg.evaluate("v=>{var s=new Set();document.querySelectorAll('#view-'+v+' *').forEach(e=>{if(!e.offsetParent)return;for(var a of e.getAttributeNames())if(/^data-[a-z0-9]*open$/.test(a))s.add(a)});return [...s]}", v):
                    if attr in opened: continue
                    opened.add(attr)
                    try:
                        pg.evaluate("([v,a])=>{var e=[...document.querySelectorAll('#view-'+v+' ['+a+']')].find(x=>x.offsetParent); e&&e.click()}", [v, attr]); pg.wait_for_timeout(700)
                        scan('팝업-' + attr.replace('data-', ''), True); esc()
                        if v in V6ONLY: pg.evaluate("v=>window.YG.navGo(v)", v)
                        else: pg.evaluate("v=>document.querySelector('#subs .sub[data-view='+v+']').click()", v)
                        pg.wait_for_timeout(300); closeall()
                    except Exception as e: errs.append('opener ' + attr + ': ' + str(e)[:80]); esc()
            if opts['quick']: continue
            n = pg.evaluate("s=>document.querySelectorAll(s).length", TABSEL % (v, v, v, v))
            for i in range(min(n, 30)):
                try:
                    lab = pg.evaluate("([s,i])=>{var b=document.querySelectorAll(s)[i]; if(!b||!b.offsetParent) return null; var t=(b.textContent||'').trim().replace(/\\s+/g,' ').slice(0,12); b.click(); return t}", [TABSEL % (v, v, v, v), i])
                    if lab is None: continue
                    pg.wait_for_timeout(250); closeall(); scan(v + '/' + lab)
                except Exception as e: errs.append('tab ' + v + ': ' + str(e)[:80])
        # 시즌 결산 화면들
        esc()
        try:
            pg.evaluate("document.querySelector('.mode[data-mode=report]').click()"); pg.wait_for_timeout(600); closeall()
            for rv in pg.evaluate("[...document.querySelectorAll('#rsubs .sub[data-rv]')].map(x=>x.getAttribute('data-rv'))"):
                if opts['views'] and ('rv-' + rv) not in opts['views']: continue
                pg.evaluate("v=>document.querySelector('#rsubs .sub[data-rv='+v+']').click()", rv); pg.wait_for_timeout(500); closeall(); scan('결산-' + rv, True)
            pg.evaluate("document.querySelector('.mode[data-mode=live]').click()"); pg.wait_for_timeout(500); closeall()
        except Exception as e: errs.append('report: ' + str(e)[:100])
        # 팝업
        def pop(name, view, sel, after=None, js=None):
            if opts['views'] and ('pop-' + name) not in opts['views']: return
            esc()
            try:
                if view: pg.evaluate("v=>document.querySelector('#subs .sub[data-view='+v+']').click()", view); pg.wait_for_timeout(350); closeall()
                if js: pg.evaluate(js)
                if sel:
                    book = False
                    if pg.evaluate("s=>!!document.querySelector(s)", sel):
                        book = name == '리뷰' and '[data-lbchapter' in sel
                        pg.evaluate("s=>document.querySelector(s).click()", sel)
                    elif name == '리뷰' and pg.evaluate("!!window.__ydev?.review && document.body.classList.contains('v6')"):
                        pg.evaluate("window.__ydev.review()")
                    else:
                        errs.append('popup not found: ' + name); return
                    if name == '리뷰':
                        # 기록 홈은 결산 책 본문을 열고, 이전 메뉴는 리뷰 팝업을 열어요.
                        target = 'body[data-y5key="@report"] #view-review.on [data-yb-style]' if book else '.sr-ov .sr-page'
                        pg.wait_for_selector(target, state='visible', timeout=4000)
                pg.wait_for_timeout(700); scan('팝업-' + name, True)
                if after: after()
                esc()
            except Exception as e: errs.append('popup ' + name + ': ' + str(e)[:100]); esc()
        def tabs_in(name, selector):
            def f():
                for k in range(pg.evaluate("s=>document.querySelectorAll(s).length", selector)):
                    pg.evaluate("([s,k])=>{var b=document.querySelectorAll(s)[k]; b&&b.click()}", [selector, k]); pg.wait_for_timeout(220); scan('팝업-' + name + '/' + str(k + 1))
            return f
        pop('선수', 'squad', '#view-squad [data-pid]', tabs_in('선수', '[data-pdtab]'))
        pop('설정', None, '#notiBtn', tabs_in('설정', '.st-nav [data-stgo], .st-side button'))
        pop('패치노트', None, '#wnBtn')
        pop('메뉴커스텀', None, '#menuBtn')
        pop('비서', None, '#coachOn')
        pop('기록백업', None, '#backupBtn', js="var t=document.querySelector('#toolsBtn'); t&&t.click()")
        pop('플러그인점검', None, '#plugBtn', js="var t=document.querySelector('#sideMore'); if(t&&t.hidden){var b=document.querySelector('#toolsBtn'); b&&b.click()}")
        pop('버그제보', None, '#diagBtn', js="var t=document.querySelector('#sideMore'); if(t&&t.hidden){var b=document.querySelector('#toolsBtn'); b&&b.click()}")
        pop('삭제', None, '#delBtn', js="var t=document.querySelector('#sideMore'); if(t&&t.hidden){var b=document.querySelector('#toolsBtn'); b&&b.click()}")
        # The five-room newspaper has no season-review button. Open both yearbook paths in Records.
        if pg.evaluate("document.body.classList.contains('yg5') && !!window.YG?.mods?.yg5"):
            if not opts['views'] or any(k in opts['views'] for k in ('pop-리뷰', 'pop-선수 연감')):
                pg.evaluate("window.YG.mods.yg5.go('lobby')"); pg.wait_for_timeout(900)
                pop('선수 연감', None, '#view-lobby [data-lbgo=years]', tabs_in('선수 연감', '#yr71 [data-year]'))
                pop('리뷰', None, '#view-lobby [data-lbchapter=home][data-lbseason=live]',
                    lambda: pg.evaluate("document.querySelector('.mode[data-mode=live]').click()"))
        else:
            pop('리뷰', 'story', '[data-sropen=live]', tabs_in('리뷰', '.sr-page .bk-tabs button'))
        pop('카드', 'cards', '#view-cards [data-ycard]', js="var t=document.querySelector('[data-cdtab=album]'); t&&t.click()")
        pop('단축키', None, None, js="document.dispatchEvent(new KeyboardEvent('keydown',{key:'?',bubbles:true}))")
        pop('찾기', 'now', None, js="document.dispatchEvent(new KeyboardEvent('keydown',{key:'k',ctrlKey:true,bubbles:true}))")
        pop('상점', None, '#shopBtn')
        pop('도움말', None, '#helpBtn', tabs_in('도움말', '.hp-cats [data-hpcat]'), js="setTimeout(function(){[].forEach.call(document.querySelectorAll('.hp-it'),function(d){d.open=true})},500)")   # faq-v1: every answer open
        b.close()
    return {'profile': pname, 'label': label, 'size': '%d×%d @%.3g' % (W, H, dsf), 'found': found, 'errs': list(dict.fromkeys(errs)), 'shots': shots}


def sheets(results, out):
    from PIL import Image, ImageDraw, ImageFont
    font = None
    for f in ('/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 'C:/Windows/Fonts/malgunbd.ttf'):
        try: font = ImageFont.truetype(f, 22); break
        except Exception: pass
    font = font or ImageFont.load_default()
    os.makedirs(os.path.join(out, 'sheets'), exist_ok=True)
    screens = []
    for r in results:
        for s in r['shots']:
            if s not in screens: screens.append(s)
    for s in screens:
        tiles = []
        for r in results:
            f = r['shots'].get(s)
            if not f or not os.path.exists(f): continue
            im = Image.open(f).convert('RGB'); k = 640 / im.size[0]; im = im.resize((640, int(im.size[1] * k)))
            n = sum(1 for x in r['found'] if x['screen'] == s)
            cap = Image.new('RGB', (640, 34), (24, 30, 40) if not n else (120, 28, 28)); d = ImageDraw.Draw(cap)
            d.text((10, 5), r['label'] + ('  ·  문제 %d' % n if n else '  ·  OK'), fill=(240, 240, 240), font=font)
            t = Image.new('RGB', (640, im.size[1] + 34)); t.paste(cap, (0, 0)); t.paste(im, (0, 34)); tiles.append(t)
        if not tiles: continue
        cols = 3; rows = (len(tiles) + cols - 1) // cols
        rh = [max(t.size[1] for t in tiles[i * cols:(i + 1) * cols]) for i in range(rows)]
        sheet = Image.new('RGB', (cols * 650 + 10, sum(rh) + 10 * (rows + 1)), (10, 12, 16)); y = 10
        for i in range(rows):
            for j, t in enumerate(tiles[i * cols:(i + 1) * cols]): sheet.paste(t, (10 + j * 650, y))
            y += rh[i] + 10
        sheet.save(os.path.join(out, 'sheets', s.replace('/', '_').replace(' ', '_') + '.png'), optimize=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://127.0.0.1:27027/')
    ap.add_argument('--out', default='/tmp/screens')
    ap.add_argument('--theme', default='dark')
    ap.add_argument('--zoom', default='', help='야고비 설정의 글자 크기 (90~130)')
    ap.add_argument('--css-zoom', action='store_true', help='예전 Yagobi.exe 처럼 글자 크기를 CSS zoom 으로 (v5.21 이하)')
    ap.add_argument('--only', default='')
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--sweep', action='store_true', help='창 크기를 촘촘히 바꿔 가며 (모서리로 끌어 쓰는 사람)')
    ap.add_argument('--views', default='')
    ap.add_argument('--quick', action='store_true')
    ap.add_argument('--no-shots', action='store_true')
    ap.add_argument('--no-formations', action='store_true', help='포메이션 그림 점검(formations.py)을 건너뜀')
    ap.add_argument('--jobs', type=int, default=4)
    ap.add_argument('--settle', type=int, default=220)
    a = ap.parse_args()
    names = a.only.split(',') if a.only else ([p[0] for p in PROFILES] if a.all else SWEEP if a.sweep else DEFAULT)
    opts = {'url': a.url, 'out': a.out, 'theme': a.theme, 'zoom': a.zoom, 'quick': a.quick, 'shots': not a.no_shots,
            'views': [x for x in a.views.split(',') if x], 'settle': a.settle, 'csszoom': a.css_zoom}
    import urllib.request
    try: urllib.request.urlopen(a.url, timeout=5).read(10)
    except Exception: print('연습용 서버가 안 떠 있어요: bash dev/setup.sh 를 먼저 실행하세요 (' + a.url + ')'); sys.exit(2)
    os.makedirs(a.out, exist_ok=True); t0 = time.time()
    with ProcessPoolExecutor(max_workers=a.jobs) as ex: results = list(ex.map(run_profile, [(n, opts) for n in names]))
    results.sort(key=lambda r: names.index(r['profile']))
    json.dump(results, open(os.path.join(a.out, 'report.json'), 'w'), ensure_ascii=False, indent=1)
    if opts['shots']: sheets(results, a.out)
    KIND = {'hscroll': '가로 스크롤', 'wide': '화면 밖으로 넘침', 'hclip': '글자 잘림(가로)', 'vclip': '내용 잘림(세로)', 'over': '겹침', 'offscreen': '팝업이 화면 밖', 'squeeze': '말줄임으로 거의 안 보임', 'hwrap': '카드 제목이 두 줄로 꺾임', 'bad': '깨진 글자'}
    lines = ['# 해상도 · 배율 점검', '', '테마 %s%s · %d초' % (a.theme, ' · 글자 크기 %s%%' % a.zoom if a.zoom else '', time.time() - t0), '']
    total = 0
    by = collections.OrderedDict()
    for r in results:
        for f in r['found']: by.setdefault((f['kind'], f['what']), []).append((r['profile'], f['screen']))
        total += len(r['found']) + len(r['errs'])
    lines.append('| 프로필 | CSS 크기 | 문제 | 오류 |'); lines.append('|---|---|---|---|')
    for r in results: lines.append('| %s | %s | %d | %d |' % (r['label'], r['size'], len(r['found']), len(r['errs'])))
    lines.append('')
    lines.append('## 문제 (같은 것끼리 묶음)')
    for (k, w), where in sorted(by.items(), key=lambda x: -len(x[1])):
        profs = sorted(set(p for p, _ in where), key=lambda p: names.index(p)); scr = sorted(set(s for _, s in where))
        lines.append('- **%s** `%s` — %s · %s' % (KIND.get(k, k), w, ', '.join(profs), ', '.join(scr[:6]) + (' 외 %d' % (len(scr) - 6) if len(scr) > 6 else '')))
    for r in results:
        for e in r['errs']: lines.append('- ⚠ %s: %s' % (r['profile'], e))
    # 포메이션 그림 점검도 매번 같이 (jacob 12-05 "포메이션 관련은 항상 더블체크"): --quick 이면 1536 폭 하나만
    if not a.no_formations:
        import subprocess
        fo = os.path.join(a.out, 'formations')
        fr = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'formations.py'), '--url', a.url, '--out', fo, '--theme', a.theme] + (['--quick'] if a.quick else []), capture_output=True, text=True)
        fn = 0
        for ln in fr.stdout.splitlines():
            if ln.startswith('합계:'): fn = int(ln.split(':')[1])
        if fr.returncode not in (0, 1): fn = max(fn, 1); lines.append('- ⚠ 포메이션 점검이 끝나지 못함: ' + (fr.stderr or '')[-200:])
        lines.append(''); lines.append('## 포메이션 그림 점검: %d (%s/report.md)' % (fn, fo))
        lines += [l for l in fr.stdout.splitlines() if l.startswith('- ')][:30]
        total += fn
    lines.append(''); lines.append('합계: %d' % total)
    open(os.path.join(a.out, 'report.md'), 'w').write('\n'.join(lines) + '\n')
    print('\n'.join(lines[:12 + len(results)]))
    print('문제 종류 %d개, 합계 %d → %s/report.md' % (len(by), total, a.out))
    sys.exit(1 if total else 0)


if __name__ == '__main__':
    main()
