import json
from playwright.sync_api import sync_playwright
kill="document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())"
with sync_playwright() as p:
    b=p.chromium.launch()
    for W in (2067,1840,1500,1300,900,560):
        pg=b.new_page(viewport={'width':W,'height':1100}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3200); pg.evaluate(kill); pg.keyboard.press('Escape'); pg.keyboard.press('6'); pg.wait_for_timeout(900); pg.evaluate(kill)
        r=pg.evaluate("[document.querySelector('.view.on').id, document.querySelectorAll('.mk-t').length, [...document.querySelectorAll('.mk-t strong, .mk-t > span')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.innerText), [...document.querySelectorAll('.mk-t em')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.innerText)]")
        pg.screenshot(path='/tmp/rc/mk_%d.png'%W); print(W,r,errs); pg.close()
