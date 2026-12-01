# Patch-note pictures for v5.12 (scout, nav, yrep) -> /tmp/rc/wn_<key>.webp (640x360)
import json
from playwright.sync_api import sync_playwright
from PIL import Image
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':base['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
kill="document.querySelectorAll('.celebrate,.tw-ov:not(.sc-ov),.wn-ov,.toast,.ik').forEach(x=>x.remove())"
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':720},device_scale_factor=1)
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.add_init_script("window.__fold=1;try{localStorage.setItem('yagobi.whatsnew','x')}catch(e){}")
    pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})"); pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3000); pg.evaluate(kill); pg.keyboard.press('Escape')
    def shot(k):
        pg.wait_for_timeout(600); pg.evaluate(kill); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/rc/wn_%s.png'%k)
        Image.open('/tmp/rc/wn_%s.png'%k).convert('RGB').resize((640,360),Image.LANCZOS).save('/tmp/rc/wn_%s.webp'%k,'WEBP',quality=62,method=6)
    pg.keyboard.press('s'); pg.evaluate("var e=document.querySelector('.sc-pitch'); if(e) window.scrollTo(0, e.getBoundingClientRect().top+window.scrollY-170)"); shot('scout')
    pg.keyboard.press('1'); pg.evaluate("window.scrollTo(0,0)"); shot('nav')
    pg.keyboard.press('y'); pg.click('[data-ytab="report"]'); pg.evaluate("window.scrollTo(0,0)"); shot('yrep')
