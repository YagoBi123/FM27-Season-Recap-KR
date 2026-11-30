from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch()
    for th,h in (('dark',950),('light',700),('black',950)):
        pg=b.new_page(viewport={'width':1440,'height':h}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.add_init_script("try{localStorage.setItem('yagobi.theme','%s')}catch(e){}"%th)
        pg.goto('http://localhost:27027/?wn=1'); pg.wait_for_timeout(3000)
        for i in range(40):
            if pg.locator('.wn-ov').count(): break
            pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.ik-x,.tw-ov:not(.wn-ov) .tw-x').forEach(x=>x.click())"); pg.wait_for_timeout(700)
        pg.wait_for_timeout(400); pg.screenshot(path='/tmp/wn_%s.png'%th)
        r=pg.evaluate("(()=>{var b=document.querySelector('.wn-box'),r=b.getBoundingClientRect();return [r.width,r.height,b.scrollHeight>b.clientHeight+2,[...b.querySelectorAll('.wn-card b,.wn-card small')].filter(e=>e.scrollWidth>e.clientWidth+1).length]})()"); print(th,'popup',pg.locator('.wn-ov').count(),r)
        pg.click('[data-wnopen="1"]'); pg.wait_for_timeout(200); pg.click('.wn-detail [data-wngo]'); pg.wait_for_timeout(500)
        print(' go: ov',pg.locator('.wn-ov').count(),pg.evaluate("document.querySelector('.view.on').id"),pg.evaluate("(document.querySelector('[data-dktab].on')||{}).textContent"),pg.evaluate("localStorage.getItem('yagobi.whatsnew')"))
        pg.reload(); pg.wait_for_timeout(7000); print(' reload popup',pg.locator('.wn-ov').count())
        pg.click('#notiBtn'); pg.wait_for_timeout(300); pg.click('[data-nswn]'); pg.wait_for_timeout(300); print(' reopen',pg.locator('.wn-ov').count())
        pg.click('[data-wnok]'); pg.wait_for_timeout(200); print(' closed',pg.locator('.wn-ov').count()==0, errs)
        pg.evaluate("localStorage.removeItem('yagobi.whatsnew');localStorage.setItem('yagobi.pop.whatsnew','off')"); pg.reload(); pg.wait_for_timeout(7000); print(' off->popup',pg.locator('.wn-ov').count())
        pg.close()
