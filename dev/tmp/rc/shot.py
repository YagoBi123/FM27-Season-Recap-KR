from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1600,'height':1000}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3500)
    pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov').forEach(x=>x.remove())")
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    pg.screenshot(path='/home/claude/out/v5.9.2_화면/1_현황.png')
    if pg.locator('.kpi-pv').count():
        pg.locator('.kpi-pv').first.click(); pg.wait_for_timeout(700); pg.screenshot(path='/home/claude/out/v5.9.2_화면/2_프리뷰_팝업.png'); pg.keyboard.press('Escape')
    print(pg.locator('.kpi-pv').count(), errs)
