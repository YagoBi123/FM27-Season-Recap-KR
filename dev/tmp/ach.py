# Bad read (no achievements, no recent) then a normal one: no flood of old pop-ups; a new one still pops.
import json,copy
from playwright.sync_api import sync_playwright
base=json.load(open('live.json'))
def put(d): json.dump(d,open('live.json','w'),ensure_ascii=False)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':950}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    for i in range(40):
        if pg.locator('.celebrate .cb-x').count(): pg.click('.celebrate .cb-x'); pg.wait_for_timeout(150)
        else: break
    pg.evaluate("document.querySelectorAll('.ik-x').forEach(x=>x.click())")
    v=base['version']
    bad=copy.deepcopy(base); bad['version']=v+1; bad['achievements']['earned']=[]; bad['recent']=[]; put(bad); pg.wait_for_timeout(4500)
    good=copy.deepcopy(base); good['version']=v+2; put(good); pg.wait_for_timeout(4500)
    n1=pg.locator('.celebrate').count(); mc=pg.locator('.matchcard, .mcard').count()
    new=copy.deepcopy(good); new['version']=v+3; new['achievements']['earned'].append({'name':'테스트 업적','detail':'x','tier':'gold','category':'리그','first':True}); put(new); pg.wait_for_timeout(4500)
    n2=pg.locator('.celebrate').count()
    print('after bad->good celebrations',n1,'matchcards',mc,'| after real new',n2, errs)
    b.close()
put(base)
