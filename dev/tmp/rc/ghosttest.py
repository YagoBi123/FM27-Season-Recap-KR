# Mini mode "only on the 3D match": the page asks the Yagobi window to hide/show. Needs `mkmatch.py live` first.
import json
from playwright.sync_api import sync_playwright
flag={'hl':'True','ov':'False','ver':1000}
def handle(route):
    r=route.fetch(); d=r.json()
    if route.request.url.endswith('/api/version'): d['version']=flag['ver']
    else:
        d['version']=flag['ver']; m=(d.get('liveMatch') or {}).get('match')
        if m: m['highlight']=flag['hl']; m['overview']=flag['ov']
    route.fulfill(response=r, body=json.dumps(d))
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':380,'height':600}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.add_init_script("window.__msgs=[];window.chrome=window.chrome||{};window.chrome.webview={postMessage:function(m){window.__msgs.push(m)},addEventListener:function(){}};try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.mini.auto','live3d')}catch(e){}")
    pg.route('**/api/live',handle); pg.route('**/api/version',handle)
    pg.goto('http://127.0.0.1:27027/?mini=1'); pg.wait_for_timeout(3000)
    def msgs(): return [m for m in pg.evaluate("window.__msgs") if m.startswith('mini:h') or m.startswith('mini:s')]
    print('3D on', msgs()); bad+= ['hidden in 3D'] if msgs() else []
    flag['hl']='False'; flag['ver']+=1; pg.wait_for_timeout(2500); print('one answer', msgs()); 
    flag['ver']+=1; pg.wait_for_timeout(2500); print('stats screen', msgs()); bad+= ['not hidden'] if msgs()[-1:]!=['mini:hide'] else []
    flag['hl']='True'; flag['ver']+=1; pg.wait_for_timeout(2500); print('3D again', msgs()); bad+= ['not shown'] if msgs()[-1:]!=['mini:show'] else []
    flag['hl']='False'; flag['ver']+=1; pg.wait_for_timeout(2000); flag['ver']+=1; pg.wait_for_timeout(2000); print('hidden', msgs()[-1:])
    pg.wait_for_timeout(8000); print('no news 8s', msgs()[-1:]); bad+= ['no failsafe'] if msgs()[-1:]!=['mini:show'] else []
    print('button', pg.locator('#miniAuto').count(), pg.locator('#miniAuto').get_attribute('title') if pg.locator('#miniAuto').count() else None)
    if pg.locator('#miniAuto').count(): pg.click('#miniAuto'); pg.wait_for_timeout(300); print('after click', pg.evaluate("localStorage.getItem('yagobi.mini.auto')"))
    else: bad.append('no button')
    pg.screenshot(path='/tmp/claude-0/ghost-mini.png')
    bad+=errs; print('errs',errs)
print('RESULT','OK' if not bad else 'BAD %s'%bad)
