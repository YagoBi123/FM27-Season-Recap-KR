from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    pg=b.new_page(viewport={'width':1440,'height':920}); pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and '404' not in m.text and errs.append(m.text))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    if pg.query_selector('#updateLater'): pg.click('#updateLater')
    for v in ['now','predict','squad','records','market','ach']:
        pg.click(f'.sub[data-view={v}]'); pg.wait_for_timeout(400); pg.screenshot(path=f'n_{v}.png',full_page=True)
    pg.click('.sub[data-view=squad]'); pg.wait_for_timeout(200)
    pg.click('tr.click >> nth=0'); pg.wait_for_timeout(400); pg.screenshot(path='n_drawer.png')
    print(errs); b.close()
