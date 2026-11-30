import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
print('lineup idx', [(x.get('index'),x.get('pos')) for x in base['lineup']][:11])
for x in base['lineup']: x['index']=x['index']%3      # repeated numbers, as in the report
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':base['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1700,'height':1000}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500)
    pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov,.toast,.note').forEach(x=>x.remove())"); pg.keyboard.press('Escape'); pg.keyboard.press('k'); pg.wait_for_timeout(900)
    n=pg.locator('.dk-slot').count(); bad=[]
    for i in range(n):
        sl=pg.locator('.dk-slot').nth(i); want=sl.locator('.dk-pos').inner_text().replace('✋','').strip(); sl.click(); pg.wait_for_timeout(250)
        got=pg.evaluate("(document.querySelector('.dk-picker h3')||{}).firstChild && document.querySelector('.dk-picker h3').firstChild.textContent"); on=pg.locator('.dk-slot.dk-on').count()
        if not got or not got.startswith(want+' ') or on!=1: bad.append((want,got,on))
        pg.evaluate("var c=document.querySelector('[data-dkclose]'); if(c) c.click()"); pg.wait_for_timeout(150)
    print('slots',n,'bad',bad)
    # set a card on slot 2, check only that slot is marked by hand
    pg.locator('.dk-slot').nth(2).click(); pg.wait_for_timeout(250); pg.locator('.dk-picker .dk-opt:not(.on)').first.click(); pg.wait_for_timeout(300)
    print('hand', pg.locator('.dk-pos.hand').count(), errs)
