import json
from playwright.sync_api import sync_playwright
from PIL import Image
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':base['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1920,'height':1080}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3500)
    kill="document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov,.toast,.note').forEach(x=>x.remove())"
    pg.evaluate(kill); pg.keyboard.press('Escape')
    views=pg.evaluate("[...document.querySelectorAll('#subs .sub')].map(b=>b.getAttribute('data-view'))")
    out={}
    for v in views:
        pg.evaluate("v=>document.querySelector('#subs .sub[data-view='+v+']').click()", v); pg.wait_for_timeout(900); pg.evaluate(kill)
        f='/tmp/au/%s.png'%v; pg.screenshot(path=f, full_page=True)
        im=Image.open(f); 
        # empty-space measure: page height and each top-level column bottoms
        info=pg.evaluate("""v=>{var el=document.getElementById('view-'+v); var r=[]; el.querySelectorAll('.cols').forEach(c=>{var k=[...c.children].map(x=>Math.round(x.getBoundingClientRect().height)); if(k.length>1){var mx=Math.max(...k), mn=Math.min(...k); if(mx-mn>260) r.push(k.join('/'))}}); return [Math.round(el.getBoundingClientRect().height), r]}""", v)
        out[v]=info
        im.resize((1100, int(im.size[1]*1100/im.size[0]))).save(f)
    for k,v in out.items(): print(k, v)
    print(errs)
