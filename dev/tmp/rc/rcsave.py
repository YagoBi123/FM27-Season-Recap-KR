import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1840,'height':1000},accept_downloads=True); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.add_init_script("window.__yagobiShell = true;")
    names=[]; pg.on('download',lambda d: names.append(d.suggested_filename))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3500); pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())"); pg.keyboard.press('Escape'); pg.keyboard.press('r'); pg.wait_for_timeout(1200)
    pg.click('[data-rcsave="all"]'); pg.wait_for_timeout(15000)
    print(names, pg.evaluate("document.querySelector('.rc-msg').textContent"), errs)
