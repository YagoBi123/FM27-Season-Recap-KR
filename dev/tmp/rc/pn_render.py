from playwright.sync_api import sync_playwright
import os
out='/tmp/claude-0/pn/out/'; os.makedirs(out,exist_ok=True)
names=['00-cover','01-training','02-manager-life-1','03-manager-life-2','04-install']
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1080,'height':1350},device_scale_factor=1)
    pg.goto('file:///tmp/claude-0/pn/page/source.html'); pg.wait_for_timeout(1500)
    for i,n in enumerate(names):
        el=pg.query_selector('#q%d'%i)
        print(n, pg.evaluate("i=>{var p=document.querySelector('#q'+i);var over=[...p.children].filter(c=>c.getBoundingClientRect().bottom>p.getBoundingClientRect().bottom+1).length;return over}",i))
        el.screenshot(path=out+n+'.png')
    b.close()
