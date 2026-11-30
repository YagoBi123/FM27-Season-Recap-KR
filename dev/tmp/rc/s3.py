import json,sys
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 1600; TH=sys.argv[2] if len(sys.argv)>2 else 'dark'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1000}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate("t=>localStorage.setItem('yagobi.theme',t)",TH); pg.reload(); pg.wait_for_timeout(3500)
    kill="document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov,.toast,.note').forEach(x=>x.remove())"
    pg.evaluate(kill); pg.keyboard.press('Escape')
    o='/tmp/rc/s3_%d_%s_'%(W,TH)
    pg.locator('.now-brief').first.screenshot(path=o+'brief.png') if pg.locator('.now-brief').count() else print('no brief')
    pg.keyboard.press('3'); pg.wait_for_timeout(900); pg.evaluate(kill)
    pg.locator('.pitch-cols').first.screenshot(path=o+'squad.png')
    pg.click('#modeReport, [data-mode=report]') if pg.locator('#modeReport, [data-mode=report]').count() else pg.evaluate("document.querySelectorAll('button').forEach(b=>{if(/시즌 결산/.test(b.textContent)&&!window.__c){window.__c=1;b.click()}})")
    pg.wait_for_timeout(1200)
    for k,n in [('7','timeline'),('8','club'),('9','next')]:
        pg.keyboard.press(k); pg.wait_for_timeout(900); pg.evaluate(kill)
        on=pg.evaluate("(document.querySelector('#rsubs .sub.on')||{}).getAttribute&&document.querySelector('#rsubs .sub.on').getAttribute('data-rv')")
        und=pg.evaluate("(document.getElementById('view-review').innerText.match(/undefined|NaN|null/g)||[]).length")
        print(n,on,'bad words',und, 'len', pg.evaluate("document.getElementById('view-review').innerHTML.length"))
        pg.screenshot(path=o+n+'.png', full_page=True)
    print('ERR',errs)
