# Screenshots of the scouting desk (every tab, the player popup) and the folded menu. Usage: scout.py [width] [theme]
import json, sys
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':base['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
kill="document.querySelectorAll('.celebrate,.tw-ov:not(.sc-ov),.wn-ov,.toast').forEach(x=>x.remove())"
W=int(sys.argv[1]) if len(sys.argv)>1 else 1600; TH=sys.argv[2] if len(sys.argv)>2 else 'dark'; SC=int(sys.argv[3]) if len(sys.argv)>3 else 1
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1000},device_scale_factor=SC); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:300])); pg.on('console',lambda m: m.type=='error' and 'Yagobi' in m.text and errs.append(m.text[:300]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','x')}catch(e){}")
    pg.add_init_script('window.__fold=1'); pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})"); pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3000)
    if TH!='dark': pg.evaluate("t=>{document.documentElement.setAttribute('data-theme',t);document.body.setAttribute('data-theme',t)}",TH)
    pg.evaluate(kill); pg.keyboard.press('Escape'); pg.keyboard.press('s'); pg.wait_for_timeout(800); pg.evaluate(kill)
    def shot(n): pg.wait_for_timeout(400); pg.evaluate(kill); pg.screenshot(path='/tmp/rc/sc_%s_%d_%s.png'%(n,W,TH), full_page=True)
    shot('rank')
    for t in ['kw','cmp','board']:
        pg.click('[data-sctab="%s"]'%t); shot(t)
    pg.click('[data-sctab="kw"]'); pg.click('[data-sckpos="W"]'); pg.click('[data-sckt="w_speedstar"]'); pg.click('[data-sckc="u21"]'); shot('kw2')
    pg.click('[data-sctab="rank"]'); pg.click('[data-scslot="ST"]'); pg.wait_for_timeout(300); pg.click('.sc-row'); shot('player'); pg.keyboard.press('Escape')
    print('view', pg.evaluate("document.querySelector('.view.on').id"), 'ERR', errs)
