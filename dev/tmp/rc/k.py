import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
cur={'d':copy.deepcopy(base)}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1840,'height':1050}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3300)
    pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.wn-ov').forEach(x=>x.remove())"); pg.keyboard.press('Escape')
    print([t for t in pg.evaluate("[...document.querySelectorAll('#view-now .kpis .kpi')].map(k=>k.innerText.replace(/\\n/g,' | '))")])
    pg.locator('#view-now .kpis').screenshot(path='/tmp/rc/kpis.png')
    # next month, some teams played
    d=copy.deepcopy(cur['d']); d['version']+=1; d['gameDate']='2028-11-20'
    for i,r in enumerate(d['table']): r['played']+=2; r['won']+= (2 if i%3==0 else 0); r['drawn']+=(1 if i%3==1 else 0); r['lost']+= (2 if i%3==2 else (1 if i%3==1 else 0)); r['points']+= (6 if i%3==0 else 1 if i%3==1 else 0); r['gf']+=i%4; r['ga']+=(i+1)%3
    cur['d']=d; pg.wait_for_timeout(4500); pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov').forEach(x=>x.remove())")
    pg.keyboard.press('l'); pg.wait_for_timeout(900)
    print(pg.evaluate("[document.querySelectorAll('.lab-prob tbody tr').length, document.querySelectorAll('.lab-prob thead th').length, document.querySelectorAll('.lab-ft.since .ft-row').length, [...document.querySelectorAll('#labSince option')].map(o=>o.textContent), (document.getElementById('view-lab').innerText.match(/undefined|NaN/g)||[]).length]"), errs)
    pg.screenshot(path='/tmp/rc/lab2.png', full_page=True)
