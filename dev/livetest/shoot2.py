from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    pg=b.new_page(viewport={'width':1600,'height':1000}); pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and '404' not in m.text and errs.append(m.text))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    for _ in range(3):
        if pg.is_visible('#updateLater'): pg.click('#updateLater')
        cel=pg.query_selector_all('.celebrate')
        for c in cel: c.click(); pg.wait_for_timeout(500)
    print('celebrations at start', len(pg.query_selector_all('.celebrate')))
    for v in ['now','predict','market','ach','story']:
        pg.click(f'.sub[data-view={v}]'); pg.wait_for_timeout(500); pg.screenshot(path=f'v11_{v}.png',full_page=True)
    print(errs); b.close()
