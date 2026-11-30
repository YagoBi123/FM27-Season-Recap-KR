import json,copy
from playwright.sync_api import sync_playwright
base=json.load(open('live.json')); d=copy.deepcopy(base); d['version']+=40
d['status']['played']=0; d['paper']=None; d['news']=[]
d['market']['arrivals'].append({'player':'Jonas Weber','club':'도르트문트','fee':'£18M','amount':18000000.0,'date':'2028-10-25','loan':True,'free':False})
json.dump(d,open('live.json','w'),ensure_ascii=False)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':1000}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.ik-x').forEach(x=>x.click())")
    pg.click('.sub[data-view=story]'); pg.wait_for_timeout(600)
    print('paper', pg.locator('.card.paper').count(), 'tr', pg.locator('.pp-tr').count(), 'fail', '그리지 못' in pg.inner_text('#view-story'), errs)
    print(pg.locator('.pp-tr h3').first.inner_text())
    b.close()
json.dump(base,open('live.json','w'),ensure_ascii=False)
