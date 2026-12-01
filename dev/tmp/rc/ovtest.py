# Panel over the 3D match: the "?overlay=1" page (what it posts to the window) and the ordinary page asking for it.
import json, sys, subprocess
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else None
subprocess.run(['python3','/tmp/rc/mkmatch.py','live'],capture_output=True)
st={'ver':7000,'hs':1,'as':0,'hl':'True','live':True}
def handle(route):
    r=route.fetch(); d=r.json(); d['version']=st['ver']
    m=(d.get('liveMatch') or {}).get('match') if not route.request.url.endswith('/api/version') else None
    if m:
        if not st['live']: d['liveMatch']['match']=None
        else: m['hs']=str(st['hs']); m['as']=str(st['as']); m['highlight']=st['hl']; m['overview']='False'; m['playing']='True'
    route.fulfill(response=r, body=json.dumps(d))
init="window.__msgs=[];window.chrome=window.chrome||{};window.chrome.webview={postMessage:function(m){window.__msgs.push(m)},addEventListener:function(){}};try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.overlay',JSON.stringify(%s))}catch(e){}"
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(url,cfg,w=900,h=500):
        pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=2 if out else 1); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.add_init_script(init%json.dumps(cfg))
        pg.route('**/api/live',handle); pg.route('**/api/version',handle); pg.goto(url); pg.wait_for_timeout(2500); return pg,errs
    ms=lambda pg,pre: [m for m in pg.evaluate("window.__msgs") if m.startswith(pre) and not m.startswith('overlay:place')]
    # ordinary page asks for the panel
    pg,errs=page('http://127.0.0.1:27027/',{'on':True,'place':'br'}); print('host on', ms(pg,'overlay')); bad+= ['host on'] if ms(pg,'overlay')!=['overlay:on:br'] else []
    st['live']=False; st['ver']+=1; pg.wait_for_timeout(2500); print('host off', ms(pg,'overlay')[-1:]); bad+= ['host off'] if ms(pg,'overlay')[-1:]!=['overlay:off'] else []; bad+=errs; pg.close()
    st['live']=True; st['ver']+=1
    pg,errs=page('http://127.0.0.1:27027/',{}); print('default (off)', ms(pg,'overlay')); bad+= ['default'] if ms(pg,'overlay') not in ([],['overlay:off']) else []; bad+=errs; pg.close()
    # the panel page
    pg,errs=page('http://127.0.0.1:27027/?overlay=1',{'on':True}); m=ms(pg,'ov:'); print('strip', m, pg.evaluate("document.getElementById('ovRoot').innerText")); bad+= ['strip'] if not m or not m[-1].startswith('ov:show:540x') else []
    vis=pg.evaluate("[].filter.call(document.body.children,function(e){return e.id!=='ovRoot'&&e.offsetHeight>0}).map(function(e){return e.id||e.className})"); print('other visible', vis); bad+= [vis] if vis else []
    if out: pg.locator('#ovRoot').screenshot(path=out+'/ov-strip.png')
    st['hs']=2; st['ver']+=1; pg.wait_for_timeout(2300); m=ms(pg,'ov:'); print('goal', m[-1:], pg.evaluate("(document.querySelector('.ov-coach p')||{}).textContent")); bad+= ['coach'] if not pg.locator('.ov-coach').count() else []
    clip=pg.evaluate("(function(){var o=[];document.querySelectorAll('#ovRoot *').forEach(function(e){if(!e.children.length&&e.scrollWidth>e.clientWidth+1&&e.clientWidth>0&&getComputedStyle(e).display!=='inline')o.push(e.className+':'+e.textContent.slice(0,20))});return o})()"); print('clip',clip); bad+= [clip] if clip else []
    if out: pg.locator('#ovRoot').screenshot(path=out+'/ov-coach.png')
    st['hl']='False'; st['ver']+=1; pg.wait_for_timeout(5500); print('stats screen', ms(pg,'ov:')[-1:]); bad+= ['hide'] if ms(pg,'ov:')[-1:]!=['ov:hide'] else []
    st['hl']='True'; st['ver']+=1; pg.wait_for_timeout(2300); print('3D again', ms(pg,'ov:')[-1:]); bad+= ['show'] if not ms(pg,'ov:')[-1].startswith('ov:show') else []
    pg.wait_for_timeout(9500); print('no news', ms(pg,'ov:')[-1:]); bad+= ['failsafe'] if ms(pg,'ov:')[-1:]!=['ov:hide'] else []
    print('wrote storage keys', pg.evaluate("Object.keys(localStorage).filter(function(k){return !/whatsnew|overlay/.test(k)})")); bad+=errs; print('errs',errs)
subprocess.run(['python3','/tmp/rc/mkmatch.py','none'],capture_output=True)
print('RESULT','OK' if not bad else 'BAD %s'%bad)
