import json
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None); base['missions']=[]
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':base['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1700,'height':1000}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3500)
    pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov,.toast,.note').forEach(x=>x.remove())"); pg.keyboard.press('Escape')
    pg.keyboard.press('7'); pg.wait_for_timeout(900)
    print(pg.locator('.ach-fill').count(), pg.locator('.ach-sum').count(), errs)
    pg.locator('#view-ach .cols').nth(1).screenshot(path='/tmp/rc/ach.png')
