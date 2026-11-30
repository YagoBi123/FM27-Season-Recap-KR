import sys
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 1700
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1000}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3500)
    kill="document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov,.toast,.note').forEach(x=>x.remove())"
    pg.evaluate(kill); pg.keyboard.press('Escape')
    pg.click('[data-mode=report]'); pg.wait_for_timeout(1500); pg.evaluate(kill)
    for k in ['1','2','3','4','5','6']:
        pg.keyboard.press(k); pg.wait_for_timeout(900); pg.evaluate(kill); pg.screenshot(path='/tmp/rc/s4_%d_p%s.png'%(W,k), full_page=True)
    pg.keyboard.press('3'); pg.wait_for_timeout(700)
    pg.click('[data-rvcards]'); pg.wait_for_timeout(900)
    print('cards', pg.locator('.rvx-cardpitch .pcard').count()); pg.screenshot(path='/tmp/rc/s4_%d_cards.png'%W, full_page=True)
    pg.locator('.rvx-cardpitch .pcard').first.click(); pg.wait_for_timeout(600); print('drawer', pg.evaluate("!!document.querySelector('.drawer.open, .pd.open, #drawer:not([hidden])')"))
    fs=pg.evaluate("[...document.querySelectorAll('.rvx-rc *')].map(e=>getComputedStyle(e).fontSize).filter(x=>!/^\\d+px$/.test(x)).slice(0,5)")
    print('fractional fonts', fs, 'zoom', pg.evaluate("getComputedStyle(document.querySelector('.rvx-rc')).zoom"))
    print('ERR',errs)
