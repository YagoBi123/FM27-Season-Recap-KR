"""망가뜨리기 시험 (jacob 12-05 "안정성이나 최적화도"): FM 연결이 끊기거나 데이터가 이상할 때
야고비가 멈추거나 하얗게 되지 않는지 봐요.

장면마다: /api/live 응답을 바꿔 띄우고 → 모든 화면을 빠르게 돌고 → 마지막에 정상 데이터로 돌아와
화면이 다시 그려지는지(살아 있는지) 확인. 페이지 오류 · 200ms 넘는 긴 작업 · 회복 실패를 셉니다.
쓰는 법: python3 dev/checks/chaos.py [--url http://127.0.0.1:27027/] [--v6 1|0]   (종료 코드 1 = 문제)"""
import argparse, copy, glob, json, sys
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('--url', default='http://127.0.0.1:27027/')
ap.add_argument('--v6', default='1')
ap.add_argument('--data', default='/home/claude/work/livetest/live.json')
a = ap.parse_args()
base = json.load(open(a.data))
exe = (glob.glob('/opt/pw-browsers/chromium*/chrome-linux*/chrome') or [None])[0]

def strip(d, keys):
    d = copy.deepcopy(d)
    for k in keys: d.pop(k, None)
    return d
def nulls(d):
    d = copy.deepcopy(d)
    for k in list(d.keys()):
        if k not in ('club', 'season', 'gameDate'): d[k] = None
    return d
def big(d):
    d = copy.deepcopy(d); sq = d.get('squad') or []
    d['squad'] = [dict(sq[i % len(sq)], name='Player %d' % i, id=90000 + i) for i in range(400)] if sq else []
    return d
def weird(d):
    d = copy.deepcopy(d)
    for p in (d.get('squad') or [])[:5]: p['name'] = '<img src=x onerror=alert(1)> "\'​😀' + str(p.get('name'))
    d['club'] = 'Club "<b>" & 클럽'
    return d
S = [
    ('정상', lambda: (200, base)),
    ('FM 끊김 (500)', lambda: (500, None)),
    ('빈 응답 {}', lambda: (200, {})),
    ('깨진 JSON', lambda: (200, '{"club": "x", "squad": [')),
    ('값 전부 null', lambda: (200, nulls(base))),
    ('선수·경기 없음', lambda: (200, strip(base, ['squad', 'recent', 'fixtures', 'table', 'lineup', 'liveMatch', 'stats']))),
    ('선수 400명', lambda: (200, big(base))),
    ('이상한 글자·태그', lambda: (200, weird(base))),
]
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=exe)
    for name, mk in S:
        ctx = b.new_context(viewport={'width': 1600, 'height': 900})
        ctx.add_init_script("try{localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6','%s')}catch(e){};window.__lt=[];try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(e.duration>200)window.__lt.push(Math.round(e.duration))})}).observe({type:'longtask',buffered:true})}catch(e){}" % a.v6)
        pg = ctx.new_page(); errs = []; dialogs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160] + ' @ ' + (getattr(e, 'stack', '') or '')[:600]))
        pg.on('dialog', lambda d: (dialogs.append(d.message), d.dismiss()))
        state = {'mode': 'bad'}
        def handle(r):
            if state['mode'] == 'good': return r.fulfill(status=200, content_type='application/json', body=json.dumps(dict(base, version=int(base.get('version') or 1) + 100000)))
            st, body = mk()
            r.fulfill(status=st, content_type='application/json', body=body if isinstance(body, str) else json.dumps(body) if body is not None else 'error')
        pg.route('**/api/live*', handle)
        # 실제 서버는 데이터가 바뀌면 version 숫자를 올려요. 정상 데이터로 돌아올 때 그 신호를 흉내 내요.
        def ver(r):
            try:
                v = r.fetch().json()
                if state['mode'] == 'good': v['version'] = int(v.get('version') or 0) + 100000
                r.fulfill(status=200, content_type='application/json', body=json.dumps(v))
            except Exception: r.continue_()
        pg.route('**/api/version*', ver)
        pg.goto(a.url); pg.wait_for_timeout(3000)
        views = pg.evaluate("[...document.querySelectorAll('#subs .sub[data-view]')].map(x=>x.getAttribute('data-view'))")
        for i in range(2):   # 빠르게 두 바퀴 (연타)
            for v in views:
                pg.evaluate("v=>{var e=document.querySelector('#subs .sub[data-view='+v+']'); e&&e.click()}", v); pg.wait_for_timeout(60 if i else 150)
        lt = pg.evaluate("window.__lt.slice()")
        state['mode'] = 'good'; pg.wait_for_timeout(500)
        try: pg.evaluate("()=>{try{YG.refresh&&YG.refresh()}catch(e){}}")
        except Exception: pass
        pg.evaluate("()=>{var e=document.querySelector('#subs .sub[data-view=squad]'); e&&e.click()}"); pg.wait_for_timeout(16000)
        alive = pg.evaluate("()=>{var v=document.getElementById('view-squad'); return !!(v && v.offsetParent && v.innerText.length>200)}")
        ok = not errs and not dialogs and alive
        if not ok: bad += 1
        print(('OK  ' if ok else 'BAD ') + name, '| 오류 %d %s | 대화상자 %s | 긴 작업 %s | 정상 데이터로 회복 %s' % (len(errs), errs[:2], dialogs[:1], sorted(lt, reverse=True)[:3], '예' if alive else '아니오'), flush=True)
        ctx.close()
    b.close()
print('결과: %s (문제 장면 %d / %d)' % ('PASS' if not bad else 'FAIL', bad, len(S)))
sys.exit(1 if bad else 0)
