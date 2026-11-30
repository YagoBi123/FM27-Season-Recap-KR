from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]; pg=b.new_page(viewport={'width':1600,'height':1000})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and '404' not in m.text and errs.append(m.text))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    # scout briefing on 현황
    pg.click('#view-now .scout [data-aiask]'); pg.wait_for_timeout(1000); print('busy', pg.inner_text('#view-now .scout .ai-ask'))
    pg.wait_for_timeout(8000); print('scout ans', pg.query_selector('#view-now .scout .ai-ans') is not None)
    pg.query_selector('#view-now .scout').screenshot(path='ai_scout.png')
    # note
    pg.fill('form[data-noteform=quick] input[type=text]','센터백 영입'); pg.press('form[data-noteform=quick] input[type=text]','Enter'); pg.wait_for_timeout(300)
    pg.click('.sub[data-view=diary]'); pg.wait_for_timeout(400)
    pg.click('#view-diary .nt-ai [data-aiask]'); pg.wait_for_timeout(9000)
    pg.click('#view-diary [data-aiid=season]'); pg.wait_for_timeout(9000)
    pg.screenshot(path='ai_diary.png', full_page=True)
    print('answers', pg.evaluate("Object.keys((window.__x||{}))"), len(pg.query_selector_all('#view-diary .ai-ans')))
    print(errs); b.close()
