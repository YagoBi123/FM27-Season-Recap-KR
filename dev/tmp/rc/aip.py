import sys, time, json
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 1500
theme=sys.argv[2] if len(sys.argv)>2 else 'dark'
act=sys.argv[3] if len(sys.argv)>3 else 'ask'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1100})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.add_init_script("try{localStorage.setItem('yagobi.theme','%s');}catch(e){}"%theme)
    pg.goto('http://127.0.0.1:27027/'); time.sleep(3)
    pg.evaluate("YG.go('story')"); time.sleep(1)
    print('bars', pg.locator('[data-aipbar]').count())
    el=pg.locator('.card.paper').first; el.scroll_into_view_if_needed()
    el.screenshot(path='/tmp/aip_before.png')
    if act=='ask':
        pg.locator('[data-aipgo]').first.click(); time.sleep(1.5)
        print(pg.locator('[data-aipbar]').first.inner_text())
        el.screenshot(path='/tmp/aip_wait.png')
        time.sleep(8)
        print(pg.locator('[data-aipbar]').first.inner_text())
        for i,t in enumerate(['1면','2면','3면','4면']):
            tab=pg.locator('.card.paper button', has_text=t).first
            if tab.count(): tab.click(); time.sleep(.4)
            el.screenshot(path='/tmp/aip_p%d.png'%(i+1))
    print('errs', errs[:5])
    b.close()
