import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':950}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(3000)
    pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.ik-x').forEach(x=>x.click())")
    pg.click('.sub[data-view=ach]'); pg.wait_for_timeout(500)
    new=['철벽','원정 깡패','천적','100골 시즌','영건즈','가성비 감독','승격 후 잔류','센추리온','1-0 장인','무승부 수집가','롤러코스터','디펜딩 챔피언의 몰락','슬럼프','돈값 못한 영입']
    got=pg.evaluate("[...document.querySelectorAll('.yach .badge:not(.locked) b')].map(x=>x.textContent)")
    print('new earned on base data:',[x for x in got if x in new]); print('total badges',pg.locator('.yach .badge').count(), errs)
    pg.locator('.yach').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/ach3.png')
    b.close()
