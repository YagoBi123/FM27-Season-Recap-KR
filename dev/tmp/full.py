# Every view, every youth tab, mini modes, the diag box, at three widths: page errors and broken tabs.
from playwright.sync_api import sync_playwright
views=['now','predict','squad','stats','records','market','ach','story','diary','trophy','cards','fans','club','youth','desk']
ytabs=['room','cards','succ','scout','class','loan','games','review','hall']
with sync_playwright() as p:
    b=p.chromium.launch()
    for w in (1000,1440,1920):
        pg=b.new_page(viewport={'width':w,'height':950}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.on('console',lambda m: m.type=='error' and '404' not in m.text and errs.append(m.text))
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
        for i in range(40):
            if pg.locator('.celebrate .cb-x').count(): pg.click('.celebrate .cb-x'); pg.wait_for_timeout(200)
            else: break
        pg.evaluate("document.querySelectorAll('.ik-x').forEach(x=>x.click())")
        bad=[]
        for v in views:
            pg.click(f'.sub[data-view={v}]'); pg.wait_for_timeout(250)
            if '그리지 못' in pg.inner_text(f'#view-{v}'): bad.append(v)
            if v=='youth':
                for t in ytabs:
                    pg.click(f'[data-ytab={t}]'); pg.wait_for_timeout(200)
                    if '그리지 못' in pg.inner_text('#view-youth'): bad.append('y-'+t)
                    ov=pg.evaluate("document.documentElement.scrollWidth>window.innerWidth+2")
                    if ov: bad.append('overflow-'+t)
        pg.click('#diagBtn'); pg.wait_for_timeout(200); pg.click('#diagMake'); pg.wait_for_timeout(500)
        ok='바탕화면' in pg.inner_text('.diag-box'); pg.keyboard.press('Escape')
        print(w,'bad',bad,'diag',ok,'errs',errs[:3]); pg.close()
    for q in ('?mini=1',):
        pg=b.new_page(viewport={'width':380,'height':600}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.goto('http://127.0.0.1:27027/'+q); pg.wait_for_timeout(2500)
        print('mini errs',errs, 'diagBtn visible', pg.locator('#diagBtn').is_visible())
    b.close()
