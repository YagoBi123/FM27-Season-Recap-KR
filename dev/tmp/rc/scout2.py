# Screenshots: youth monthly report, the growth note's style card, the menu. Usage: scout2.py [width] [theme]
import json, sys
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':base['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
kill="document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())"
W=int(sys.argv[1]) if len(sys.argv)>1 else 1600; TH=sys.argv[2] if len(sys.argv)>2 else 'dark'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1000}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:300])); pg.on('console',lambda m: m.type=='error' and 'Yagobi' in m.text and errs.append(m.text[:300]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','x')}catch(e){}")
    pg.add_init_script('window.__fold=1'); pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})"); pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3000); pg.evaluate(kill); pg.keyboard.press('Escape')
    pg.keyboard.press('y'); pg.wait_for_timeout(600); pg.evaluate(kill); pg.click('[data-ytab="report"]'); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/rc/sc_yreport_%d_%s.png'%(W,TH), full_page=True)
    pg.click('.yr-row'); pg.wait_for_timeout(600); pg.screenshot(path='/tmp/rc/sc_ynote_%d_%s.png'%(W,TH), full_page=True)
    print('ERR', errs)
