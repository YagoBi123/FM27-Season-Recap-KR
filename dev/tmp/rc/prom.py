import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
sq=[p for p in base['squad'] if not p.get('injured')]; sq.sort(key=lambda p:-p['wage'])
sq[1]['minutes']=60; sq[2]['minutes']=150; a=sq[3]['name']; b=sq[5]['name']
base['promises']=[{"title":"출전 시간의 상당한 증가","text":a.split()[-1]+"가 팀에서 차지하는 중요도에 따라 적절한 출전 시간을 부여","status":"자신이 받는 출전 시간에 불만을 느끼고 있습니다","target":"출전 시간의 상당한 증가","daysLeft":36,"pct":40,"ongoing":True},{"title":"출전 시간의 상당한 증가","text":b+"가 팀에서 차지하는 중요도","status":"판단하기에는 너무 이름","target":None,"daysLeft":55,"pct":10,"ongoing":True},{"title":"영입 약속","text":"공격수를 영입하겠다","status":"좋음","target":"선수단","daysLeft":9,"pct":80,"ongoing":True}]
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':base['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
kill="document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())"
with sync_playwright() as p:
    b=p.chromium.launch()
    for W in (2067,1840,1300,760):
        pg=b.new_page(viewport={'width':W,'height':1337}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3500); pg.evaluate(kill); pg.keyboard.press('Escape')
        r=pg.evaluate("[document.querySelectorAll('.bf-prom').length, [...document.querySelectorAll('.bf-prom .pm-st, .bf-prom .pm-who b')].filter(e=>e.scrollWidth>e.clientWidth+1).length, [...document.querySelectorAll('.brief .bf-row, .brief [class*=bf-r]')].map(e=>e.innerText.slice(0,60).replace(/\\n/g,' '))]")
        pg.wait_for_timeout(1500); pg.locator('.card.brief').first.screenshot(path='/tmp/rc/prom_%d.png'%W); h1=pg.evaluate("[document.querySelector('.card.brief').offsetHeight, document.querySelector('.bf-moreb').hidden, getComputedStyle(document.querySelector('.card.brief')).backgroundColor]"); pg.click('.bf-moreb'); pg.wait_for_timeout(300); h2=pg.evaluate("[document.querySelector('.card.brief').offsetHeight, document.querySelector('.bf-moreb').innerText]"); pg.locator('.card.brief').first.screenshot(path='/tmp/rc/promo_%d.png'%W); print(W,r[:2],h1,h2,errs); pg.close()
