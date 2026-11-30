import json,copy
from playwright.sync_api import sync_playwright
base=json.load(open('live.json'))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':1000}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    for i in range(40):
        if pg.locator('.celebrate .cb-x').count(): pg.click('.celebrate .cb-x'); pg.wait_for_timeout(420)
        else: break
    pg.evaluate("document.querySelectorAll('.ik-x').forEach(x=>x.click())")
    d=copy.deepcopy(base); d['version']+=60; d['liveMatch']=None
    d['recent'].insert(0,{'date':'2028-10-28','comp':'프리미어 리그','opp':'에버턴','home':False,'league':True,'res':'W','gf':2,'ga':1,'logo':5})
    json.dump(d,open('live.json','w'),ensure_ascii=False); pg.wait_for_timeout(4500)
    print('mrcard', pg.locator('.mrcard').count(), 'btn', pg.locator('.mr-paper').count())
    if pg.locator('.mr-paper').count():
        pg.click('.mr-paper'); pg.wait_for_timeout(800)
        print('paper ov', pg.locator('.pp-ov').count()); pg.screenshot(path='/tmp/mp.png')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300); print('closed', pg.locator('.pp-ov').count())
    print(errs); b.close()
json.dump(base,open('live.json','w'),ensure_ascii=False)
