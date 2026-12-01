from playwright.sync_api import sync_playwright
views=['now','squad','youth','scout','stats','records','lab','desk']
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=2); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.add_init_script('window.__fold=1'); pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})"); pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    for k in range(6):
        for i in range(40):
            if pg.locator('.celebrate .cb-x').count(): pg.locator('.celebrate .cb-x').first.click(); pg.wait_for_timeout(200)
            else: break
        pg.wait_for_timeout(700)
    pg.evaluate("document.querySelectorAll('.ik-x').forEach(x=>x.click())")
    for n,v in enumerate(views):
        pg.evaluate("v=>{var b=document.querySelector('.sub[data-view='+v+']'); if(b) b.click()}",v); pg.wait_for_timeout(900)
        pg.evaluate("document.querySelectorAll('.celebrate .cb-x').forEach(x=>x.click())"); pg.wait_for_timeout(300)
        pg.screenshot(path='/mnt/project-files/yagobi/now/%02d-%s.png'%(n+1,v))
    print(errs)
