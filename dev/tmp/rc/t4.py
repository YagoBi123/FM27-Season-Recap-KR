from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1500,'height':1000}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500)
    cl=lambda: pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.tw-x').forEach(x=>x.click());(document.getElementById('toasts')||{}).innerHTML=''")
    cl()
    order=lambda: pg.evaluate("[].map.call(document.querySelectorAll('#subs > *'),e=>(e.classList.contains('mn-hide')?'(x)':'')+e.textContent.trim().slice(0,12)).join(' | ')")
    print(order())
    pg.click('#menuBtn'); pg.wait_for_timeout(400)
    row=lambda k: f'.mn-row[data-k="{k}"]'
    for _ in range(3): pg.click(row('recap')+' [data-mnmv="-1"]'); pg.wait_for_timeout(120)
    for _ in range(14): pg.click(row('youth')+' [data-mnmv="1"]'); pg.wait_for_timeout(60)
    pg.fill(row('now')+' .mn-nm','우리 팀 지금'); pg.fill(row('now')+' .mn-ic','⚽'); pg.fill(row('g:기록')+' .mn-nm','숫자들')
    pg.click(row('predict')+' [data-mnhide]'); pg.click(row('ach')+' [data-mnhide]'); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/rc/menu.png'); print(order())
    pg.click('[data-mnok]'); pg.reload(); pg.wait_for_timeout(3000); print('after reload:', order())
    cl(); pg.keyboard.press('2'); pg.wait_for_timeout(400); print('hidden view via key:', pg.evaluate("document.querySelector('.view.on').id"))
    pg.click('#menuBtn')
    for k in ('cards','fans','club','youth'): pg.click(row(k)+' [data-mnhide]'); pg.wait_for_timeout(80)
    print(order()[-110:])
    pg.click('[data-mnreset]'); pg.wait_for_timeout(300); print('reset:', order()); print(errs)
