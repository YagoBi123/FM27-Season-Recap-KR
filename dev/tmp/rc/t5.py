from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1700,'height':1000}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3000); pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.tw-x').forEach(x=>x.click());(document.getElementById('toasts')||{}).innerHTML=''"); pg.keyboard.press('r'); pg.wait_for_timeout(600)
    ims=[]
    for i in range(7):
        pg.evaluate("i=>document.querySelectorAll('#view-recap .rc-th')[i].click()", i); pg.wait_for_timeout(800)
        pg.evaluate("(document.getElementById('toasts')||{}).innerHTML=''")
        pg.locator('#view-recap .rc-scale').screenshot(path='/tmp/rc/in%d.png'%i); ims.append(Image.open('/tmp/rc/in%d.png'%i))
        # in-app vs. exported: any text node set to nowrap by inheritance where the page CSS does not ask for it
        bad=pg.evaluate("""()=>[].filter.call(document.querySelectorAll('#view-recap .rc-scale .rc-page p, #view-recap .rc-scale .rc-page h1, #view-recap .rc-scale .rc-page h2'),e=>getComputedStyle(e).whiteSpace!=='normal' && !/rc-none/.test(e.className)).length""")
        if bad: print('page',i+1,'nowrap',bad)
    W,H=ims[0].size
    for k,(a,c) in enumerate(((5,6),(1,4),(0,2))):
        s=Image.new('RGB',(W,H*2)); s.paste(ims[a],(0,0)); s.paste(ims[c],(0,H)); s.save('/tmp/rc/s%d.png'%k)
    print(errs)
