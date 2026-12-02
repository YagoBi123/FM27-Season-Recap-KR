# open the pre-match paper and screenshot it. usage: np.py out.png [width] [theme] [ai]
import sys, time
from playwright.sync_api import sync_playwright
out=sys.argv[1]; W=int(sys.argv[2]) if len(sys.argv)>2 else 1500; theme=sys.argv[3] if len(sys.argv)>3 else 'dark'; ai=len(sys.argv)>4
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1700})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.add_init_script("try{localStorage.setItem('yagobi.theme','%s');}catch(e){}"%theme)
    pg.goto('http://127.0.0.1:27027/'); time.sleep(3.5); pg.add_style_tag(content='#toasts,.tw-closeall,.toast-all{display:none!important}')
    pg.evaluate("YG.loadMod('paper', function(){ YG.mods.paper.open(YG.state.data); })"); time.sleep(2.5)
    if ai:
        btn=pg.locator('.np-aibox [data-aipgo]').first
        if btn.count():
            btn.evaluate('b=>b.click()')
            for i in range(40):
                time.sleep(.5)
                if pg.locator('.np-aibox .aip-st.ok').count(): break
            time.sleep(1); print('ai done', pg.locator('.np-aibox .aip-st.ok').count())
        else: print('NO AI BUTTON')
    el=pg.locator('.np-spread').first
    if not el.count(): print('NO PAPER'); print(errs); sys.exit(1)
    el.screenshot(path=out); print('shot', out, el.bounding_box())
    print('errs', [e for e in errs if '404' not in e])
    b.close()
