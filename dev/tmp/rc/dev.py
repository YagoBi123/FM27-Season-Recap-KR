import json, copy, sys
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
cur={'d':copy.deepcopy(base)}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
W=int(sys.argv[1]) if len(sys.argv)>1 else 1840
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1050}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3300)
    kill="document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())"
    for mon,add in [('2028-11-20',1),('2028-12-20',3),('2029-01-20',3),('2029-02-20',3)]:
        d=copy.deepcopy(cur['d']); d['version']+=1; d['gameDate']=mon
        for i,pl in enumerate(d['youth']['players']):
            if i==0: pl['ovr']+= (1 if add==1 else 2); pl['attrs']['Pace']+=1
        cur['d']=d; pg.wait_for_timeout(3600)
    pg.evaluate(kill); pg.keyboard.press('Escape'); pg.keyboard.press('y'); pg.wait_for_timeout(800); pg.click('[data-ytab=dev]'); pg.wait_for_timeout(700); pg.evaluate(kill)
    print(pg.evaluate("[document.querySelectorAll('.yd-card').length, [...document.querySelectorAll('.yd-col h4')].map(h=>h.textContent), !!document.querySelector('.yd-svg'), document.querySelectorAll('.yd-attrs tbody tr').length, [...document.querySelectorAll('.yd-verd')].map(v=>v.innerText.replace(/\\n/g,' / ')), (document.getElementById('view-youth').innerText.match(/undefined|NaN|null/g)||[]).length]"))
    pg.locator('[data-ydevfocus]').nth(0).click(); pg.wait_for_timeout(300); pg.locator('[data-ydevfocus]').nth(2).click(); pg.wait_for_timeout(300)
    pg.fill('[data-ydevin=pos]','CM'); pg.fill('[data-ydevin=ovr]','90'); pg.fill('[data-ydevin=by]','2030-06'); pg.click('[data-ydevsave]'); pg.wait_for_timeout(500); pg.evaluate(kill)
    print('plan', pg.evaluate("[document.querySelector('.yd-plan h4').innerText, document.querySelectorAll('.yd-foc.on').length, document.querySelectorAll('.yd-card .yd-bar').length, document.querySelector('[data-ydevin=pos]').value]"))
    pg.screenshot(path='/tmp/rc/dev_%d.png'%W, full_page=True)
    pg.locator('.yd-card').nth(3).click(); pg.wait_for_timeout(400); print('sel', pg.evaluate("document.querySelector('.yd-detail h3').innerText.slice(0,40)"))
    pg.reload(); pg.wait_for_timeout(3000); pg.evaluate(kill); pg.keyboard.press('Escape'); pg.keyboard.press('y'); pg.wait_for_timeout(600); pg.click('[data-ytab=dev]'); pg.wait_for_timeout(500)
    print('persist bars', pg.locator('.yd-card .yd-bar').count(), errs)
    # odd data
    d=copy.deepcopy(base); d['youth']['players']=[{'name':'A'},{'name':'B','ovr':50,'age':None,'attrs':None,'pos':None},{}]; d['version']=999; cur['d']=d; pg.wait_for_timeout(3600)
    print('odd', pg.evaluate("[document.querySelectorAll('.yd-card').length,(document.getElementById('view-youth').innerText.match(/undefined|NaN|null/g)||[]).length, document.getElementById('view-youth').innerText.length]"), errs)
