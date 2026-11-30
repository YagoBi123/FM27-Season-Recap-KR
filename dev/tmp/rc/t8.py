import json, urllib.request
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1700,'height':1050}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    def serve(route):
        d=json.loads(urllib.request.urlopen(route.request.url).read()); d['seasonComplete']=True
        d['paper'].update(masthead='FM 스포츠 데일리',edition='2029년 5월 23일 · 2028/29 시즌 결산 특집호',kicker='프리미어 리그',headline='예상을 뒤엎은 레이턴 오리엔트의 반란! 최종 4위')
        d['news']=[{'kicker':'리그','title':'레이턴 오리엔트, 프리미어 리그 4위로 시즌 마감','text':'20승 9무 9패 · 승점 69'},{'kicker':'명승부','title':'노팅엄 포레스트 상대로 6-0 대승','text':'2029년 4월 4일 · 프리미어 리그'}]
        route.fulfill(json=d)
    pg.route('**/api/live*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500)
    cl=lambda: pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.tw-x,.cb-x').forEach(x=>x.click());(document.getElementById('toasts')||{}).innerHTML=''")
    cl(); pg.wait_for_timeout(400); cl()
    pg.evaluate("document.querySelector('.mode[data-mode=live]').click()"); pg.wait_for_timeout(300)
    pg.keyboard.press('8'); pg.wait_for_timeout(800); cl()
    print('tabs', pg.evaluate("[].map.call(document.querySelectorAll('#view-story .paper .bk-tabs button'),b=>b.textContent)"))
    pg.evaluate("document.querySelector('#view-story [data-ppzoom]').click()"); pg.wait_for_timeout(600)
    n=pg.locator('.pp-ov .bk-tabs button').count()
    for i in range(n):
        pg.evaluate("i=>document.querySelectorAll('.pp-ov .bk-tabs button')[i].click()", i); pg.wait_for_timeout(500)
        pg.screenshot(path='/tmp/rc/pp%d.png'%i)
    print(n, errs)
