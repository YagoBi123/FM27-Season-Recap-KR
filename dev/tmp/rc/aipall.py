# v5.18 AI pieces: visit each place, ask the AI (mock answers), screenshot. usage: aipall.py [width] [theme]
import sys, time
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 1500; theme=sys.argv[2] if len(sys.argv)>2 else 'dark'
out='/tmp/aip_%d_%s_'%(W,theme)
def wait_done(pg, sel, t=20):
    for i in range(t*2):
        txt=pg.locator(sel).first.inner_text() if pg.locator(sel).count() else ''
        if pg.locator(sel+' .aip-st.ok').count(): return True
        time.sleep(.5)
    return False
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1100})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.add_init_script("try{localStorage.setItem('yagobi.theme','%s');}catch(e){}"%theme)
    pg.goto('http://127.0.0.1:27027/'); time.sleep(3.5); pg.add_style_tag(content='#toasts{display:none!important}')
    def shot(name, sel):
        el=pg.locator(sel).first
        if not el.count(): print('MISSING', name, sel); return
        el.scroll_into_view_if_needed(); time.sleep(.3); el.screenshot(path=out+name+'.png'); print('shot', name)
    def ask(name, host, bar='[data-aipgo]'):
        h=pg.locator(host).first
        if not h.count(): print('NO HOST', name, host); return False
        btn=h.locator(bar).first
        if not btn.count(): print('NO BUTTON', name); return False
        btn.scroll_into_view_if_needed(); btn.evaluate('b=>b.click()'); time.sleep(1)
        ok=wait_done(pg, host+' [data-aipbar]'); print(name, 'done' if ok else 'TIMEOUT'); time.sleep(.6); return ok
    # 1 match analysis
    pg.evaluate("YG.go('matches')"); time.sleep(1.5)
    if ask('analysis', '.mtc-review.an'): shot('analysis', '.mtc-review.an')
    # 2 squad mood
    pg.evaluate("YG.go('squad')"); time.sleep(1.5)
    if ask('mood', '.card.rmood'): shot('mood', '.card.rmood')
    # 3 war room
    pg.evaluate("YG.go('market')"); time.sleep(1.5)
    if ask('warroom', '.card.wr'): shot('warroom', '.card.wr')
    # 4 book
    pg.evaluate("YG.go('trophy')"); time.sleep(1); pg.locator('[data-trtab=book]').first.evaluate('b=>b.click()'); time.sleep(1.5)
    pg.locator('.bk-wrap [data-bkgo="2"]').first.evaluate('b=>b.click()'); time.sleep(.8)
    if ask('book', '.bk-wrap'): shot('book', '.bk-wrap')
    # 5 legend popup
    pg.locator('[data-trtab=legend]').first.evaluate('b=>b.click()'); time.sleep(1.2)
    c=pg.locator('[data-lgp]').first
    print('legend opener', c.count())
    if c.count():
        c.evaluate('b=>b.click()'); time.sleep(1)
        if ask('legend', '.lgp-box'): shot('legend', '.lgp-box')
        pg.keyboard.press('Escape'); pg.evaluate("document.querySelectorAll('.lgp-ov').forEach(function(x){x.remove()})")
    # 6 search
    pg.evaluate("YG.go('scout')"); time.sleep(1.2)
    t=pg.locator('[data-sctab=kw]').first
    if t.count(): t.evaluate('b=>b.click()'); time.sleep(1)
    if pg.locator('[data-aisq]').count():
        pg.fill('[data-aisq]','빠르고 젊은 왼쪽 윙어, 예산 안에서'); pg.locator('[data-aisqgo]').evaluate('b=>b.click()'); time.sleep(10)
        shot('search', '.card.sq')
    else: print('NO SEARCH BOX')
    print('errs', errs[:6])
    b.close()
