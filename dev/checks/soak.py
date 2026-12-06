"""오래 켜 두기 시험 (jacob 12-05 "완전 대규모 업데이트니까 안정성이나 최적화도"):
야고비를 몇십 분 켜 둔 채 모든 화면을 계속 돌고, 경기 중 화면도 오래 띄워 두면서
GC 뒤 JS 메모리 · DOM 노드 수 · 오류를 재요. 메모리가 계속 오르면(누수) 실패.

쓰는 법:
  python3 dev/checks/soak.py [--min 20] [--url http://127.0.0.1:27030/] [--v6 1|0] [--out DIR]
  연습용 서버가 떠 있어야 해요 (경기 중 화면은 dev/perf/mock/srv.py 27030 live 모드가 좋아요).
판정: 처음 3바퀴 평균 대비 마지막 3바퀴 평균이 +3MB 넘게 늘거나, 바퀴마다 꾸준히 오르면(기울기 > 0.15MB/바퀴) FAIL.
      새 페이지 오류가 하나라도 있으면 FAIL. 종료 코드 1."""
import argparse, glob, json, os, sys, time
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('--min', type=float, default=20)
ap.add_argument('--url', default='http://127.0.0.1:27030/')
ap.add_argument('--v6', default='1')
ap.add_argument('--out', default='/tmp/soak')
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)
exe = (glob.glob('/opt/pw-browsers/chromium*/chrome-linux*/chrome') or [None])[0]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=exe, args=['--js-flags=--expose-gc'])
    ctx = b.new_context(viewport={'width': 1600, 'height': 900})
    ctx.add_init_script("try{localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6','%s')}catch(e){}" % a.v6)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    cdp = ctx.new_cdp_session(pg)
    pg.goto(a.url); pg.wait_for_timeout(4000)
    views = pg.evaluate("[...document.querySelectorAll('#subs .sub[data-view]')].map(x=>x.getAttribute('data-view'))")
    def sample():
        try: cdp.send('HeapProfiler.collectGarbage')
        except Exception: pass
        pg.wait_for_timeout(300)
        h = cdp.send('Runtime.getHeapUsage')['usedSize'] / 1048576
        n = pg.evaluate("document.getElementsByTagName('*').length")
        return round(h, 2), n
    rows = []; t0 = time.time(); lap = 0
    while time.time() - t0 < a.min * 60:
        lap += 1; tl = time.time()
        for v in views:
            pg.evaluate("v=>{var e=document.querySelector('#subs .sub[data-view='+v+']'); e&&e.click()}", v); pg.wait_for_timeout(350)
        pg.evaluate("()=>{try{YG.navGo('game')}catch(e){}}"); pg.wait_for_timeout(20000)   # 경기 중 화면 20초 (살아 있는 갱신)
        h, n = sample(); rows.append({'lap': lap, 'heapMB': h, 'nodes': n, 'sec': round(time.time() - tl, 1), 'errors': len(errs)})
        print('lap %d heap %.2fMB nodes %d errors %d' % (lap, h, n, len(errs)), flush=True)
    b.close()

hs = [r['heapMB'] for r in rows]
k = min(3, len(hs))
grow = (sum(hs[-k:]) / k - sum(hs[:k]) / k) if hs else 0
n = len(hs); slope = 0
if n >= 4:
    mx = (n - 1) / 2; my = sum(hs) / n
    slope = sum((i - mx) * (h - my) for i, h in enumerate(hs)) / sum((i - mx) ** 2 for i in range(n))
fail = grow > 3 or slope > 0.15 or errs
rep = {'laps': n, 'views': len(views), 'growMB': round(grow, 2), 'slopeMBperLap': round(slope, 3), 'errors': errs[:20], 'rows': rows, 'result': 'FAIL' if fail else 'PASS'}
json.dump(rep, open(os.path.join(a.out, 'soak.json'), 'w'), ensure_ascii=False, indent=1)
print('결과 %s · %d바퀴 · 메모리 변화 %+.2fMB · 기울기 %.3fMB/바퀴 · 오류 %d → %s' % (rep['result'], n, grow, slope, len(errs), os.path.join(a.out, 'soak.json')))
sys.exit(1 if fail else 0)
