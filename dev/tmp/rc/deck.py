import json, copy, sys
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
cur={'d':copy.deepcopy(base)}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
W=int(sys.argv[1]) if len(sys.argv)>1 else 1700
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1000}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500)
    kill="document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov,.toast,.note').forEach(x=>x.remove())"
    pg.evaluate(kill); pg.keyboard.press('Escape')
    pg.keyboard.press('k'); pg.wait_for_timeout(1000); pg.evaluate(kill)
    print('view', pg.evaluate("document.querySelector('.view.on').id"), 'slots', pg.locator('.dk-slot').count(), 'empty', pg.locator('.dk-empty').count(), 'syn', pg.locator('.dk-syn li').count(), 'on', pg.locator('.dk-syn li.on').count())
    sc=lambda: pg.evaluate("[...document.querySelectorAll('#view-deck .rvx-k b')].map(b=>b.textContent)")
    print(sc()); pg.screenshot(path='/tmp/rc/deck_%d.png'%W, full_page=True)
    pg.locator('.dk-slot').nth(3).click(); pg.wait_for_timeout(500); print('picker opts', pg.locator('.dk-picker .dk-opt').count())
    pg.screenshot(path='/tmp/rc/deck_pick_%d.png'%W, full_page=True)
    if pg.locator('.dk-picker .dk-opt:not(.on)').count(): pg.locator('.dk-picker .dk-opt:not(.on)').first.click(); pg.wait_for_timeout(500)
    print('after set', sc(), 'hand', pg.locator('.dk-pos.hand').count())
    pg.reload(); pg.wait_for_timeout(3000); pg.evaluate(kill); pg.keyboard.press('Escape'); pg.keyboard.press('k'); pg.wait_for_timeout(800)
    print('persist hand', pg.locator('.dk-pos.hand').count())
    pg.click('[data-dkreset]'); pg.wait_for_timeout(400); print('reset hand', pg.locator('.dk-pos.hand').count())
    pg.click('[data-dktab=hall]'); pg.wait_for_timeout(500); print('hall live', pg.locator('.hl-entry.live').count(), 'stored', pg.locator('.hl-entry:not(.live)').count())
    # season ends
    d=copy.deepcopy(cur['d']); d['version']+=1; d['seasonComplete']=True; cur['d']=d; pg.wait_for_timeout(5000); pg.evaluate(kill)
    pg.keyboard.press('k'); pg.wait_for_timeout(500)
    print('after end: live', pg.locator('.hl-entry.live').count(), 'stored', pg.locator('.hl-entry:not(.live)').count())
    pg.screenshot(path='/tmp/rc/hall_%d.png'%W, full_page=True)
    pg.click('[data-hlpick]'); pg.wait_for_timeout(400); n=pg.locator('[data-hlrep]').count(); print('rep opts', n)
    before=pg.evaluate("document.querySelector('.hl-rep > span').textContent"); pg.locator('[data-hlrep]').nth(3).click(); pg.wait_for_timeout(400)
    print('rep', before, '->', pg.evaluate("document.querySelector('.hl-rep > span').textContent"))
    pg.click('[data-mode=report]'); pg.wait_for_timeout(1000); pg.keyboard.press('5'); pg.wait_for_timeout(800); print('review hall card', pg.locator('.rvx-hall').count())
    print('ERR',errs)
