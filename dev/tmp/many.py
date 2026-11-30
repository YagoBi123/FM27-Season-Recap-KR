import json,copy
from playwright.sync_api import sync_playwright
base=json.load(open('live.json'))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':950}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    for i in range(40):
        if pg.locator('.celebrate .cb-x').count(): pg.click('.celebrate .cb-x'); pg.wait_for_timeout(450)
        else: break
    pg.evaluate("document.querySelectorAll('.ik-x').forEach(x=>x.click())")
    d=copy.deepcopy(base); d['version']+=30
    for n,t in [('클린시트 장인','gold'),('홈 요새','silver'),('대승','bronze'),('득점 폭발','legend')]:
        d['achievements']['earned'].append({'name':n,'detail':'테스트 '+n,'tier':t,'category':'리그','first':n=='대승'})
    json.dump(d,open('live.json','w'),ensure_ascii=False); pg.wait_for_timeout(4500)
    print('cards',pg.locator('.celebrate').count(),'rows',pg.locator('.cb-row').count(), errs)
    pg.screenshot(path='/tmp/many.png')
    pg.click('.celebrate .cb-x'); pg.wait_for_timeout(600); print('after close',pg.locator('.celebrate').count())
    b.close()
json.dump(base,open('live.json','w'),ensure_ascii=False)
