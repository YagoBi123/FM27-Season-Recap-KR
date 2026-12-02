# open the secretary chat, ask one question (mock AI answer), answer one event, screenshot. usage: cc.py out_prefix [width] [theme]
import sys, time, json
from playwright.sync_api import sync_playwright
out=sys.argv[1]; W=int(sys.argv[2]) if len(sys.argv)>2 else 1400; theme=sys.argv[3] if len(sys.argv)>3 else 'dark'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1000})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.add_init_script("try{localStorage.setItem('yagobi.theme','%s');localStorage.setItem('yagobi.coach', JSON.stringify({on:true,name:'한나',tone:'calm'}));}catch(e){}"%theme)
    pg.goto('http://127.0.0.1:27027/'); time.sleep(4); pg.add_style_tag(content='#toasts{display:none!important}')
    pg.evaluate("window.__coachChat()"); time.sleep(1)
    pg.locator('.cc-box').first.screenshot(path=out+'_open.png')
    pg.fill('.cc-in input','오른쪽 윙은 Sotona로 메우면 어때?'); pg.evaluate("document.querySelector('.cc-in').requestSubmit()")
    for i in range(40):
        time.sleep(.5)
        if pg.locator('.cc-rich').count(): break
    time.sleep(.8)
    print('rich', pg.locator('.cc-rich').count(), 'links', pg.locator('.cc-rich .cc-ln').count(), 'faces', pg.locator('.cc-faces span').count(), 'follow', pg.locator('.cc-fq').count(), 'acts', pg.locator('.cc-act').count())
    pg.locator('.cc-box').first.screenshot(path=out+'_answer.png')
    if pg.locator('[data-ccpick]').count():
        pg.locator('[data-ccpick]').first.click(); time.sleep(.5); print('picked event')
    pg.evaluate("document.querySelector('[data-ccmem]') && document.querySelector('[data-ccmem]').click()")
    time.sleep(.3); pg.locator('.cc-box').first.screenshot(path=out+'_mem.png')
    print('errs', [e for e in errs if '404' not in e])
    b.close()
