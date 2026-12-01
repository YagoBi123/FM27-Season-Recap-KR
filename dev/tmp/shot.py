import json, subprocess
from playwright.sync_api import sync_playwright
subprocess.run(['python3','/tmp/rc/mkmatch.py','live'],capture_output=True)
st={'ver':7000,'time':"58'",'hs':0,'as':1}
def handle(route):
    r=route.fetch(); d=r.json(); d['version']=st['ver']
    m=(d.get('liveMatch') or {}).get('match') if not route.request.url.endswith('/api/version') else None
    if m:
        m['hs']=str(st['hs']); m['as']=str(st['as']); m['time']=st['time']; m['overview']='False'; m['playing']='True'; m['highlight']='True'
        m['hStats'].update({'LongShots':8,'ShotsBlockedDefending':1,'CrossAttempts':12,'CrossesCompleted':2}); m['aStats'].update({'ShotsBlockedDefending':5,'ShotsOnTarget':7})
        men=m['hMen']; men[6]['rating']=5.8; men[6]['lost']=13; men[5]['fouls']=3
    route.fulfill(response=r, body=json.dumps(d))
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    def mk(url,cfg,w=1440,h=900):
        pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=2); pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.coach',%s);localStorage.setItem('yagobi.overlay','{\"on\":true}')}catch(e){}"%json.dumps(json.dumps(cfg)))
        pg.add_init_script("window.chrome=window.chrome||{};window.__m=[];window.chrome.webview={postMessage:function(t){window.__m.push(t)}};document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})")
        pg.route('**/api/live',handle); pg.route('**/api/version',handle); pg.goto(url); pg.wait_for_timeout(2500); return pg
    for size in ['m','xl']:
        pg=mk('http://127.0.0.1:27027/?overlay=1',{'tone':'calm','freq':'often','size':size},700,400)
        st['ver']+=1; st['time']="59'"; pg.wait_for_timeout(2500)
        pg.locator('#ovRoot').screenshot(path='/tmp/claude-0/shots/ov-tip-%s.png'%size); print(size, pg.evaluate("document.getElementById('ovRoot').innerText")[:200], pg.evaluate("window.__m.slice(-2)"))
    pg.evaluate("window.__ovMove(true)"); pg.wait_for_timeout(300); pg.locator('#ovRoot').screenshot(path='/tmp/claude-0/shots/ov-move.png')
    pg.mouse.move(100,15); pg.mouse.down(); pg.mouse.move(160,60); pg.mouse.up(); pg.click('[data-ovdone]'); print(pg.evaluate("window.__m.slice(-4)"))
    pg.evaluate("window.__ovMoved(0.31,0.22)"); print(pg.evaluate("localStorage.getItem('yagobi.overlay')"))
    pg=mk('http://127.0.0.1:27027/',{'tone':'calm','freq':'often'})
    pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())")
    st['ver']+=1; st['time']="60'"; pg.wait_for_timeout(2500)
    el=pg.locator('.co-live').first; el.scroll_into_view_if_needed(); pg.screenshot(path='/tmp/claude-0/shots/live.png')
    print('tips',pg.evaluate("[...document.querySelectorAll('.co-tips li')].map(x=>x.innerText)"))
    print('clip',pg.evaluate("[...document.querySelectorAll('.co-tips li span,.co-tips li b')].filter(e=>e.scrollWidth>e.clientWidth+1).length"))
    pg.evaluate("document.querySelectorAll('.co-toast').forEach(x=>x.remove())"); 
    pg.locator('.co-live .co-av').first.click(); pg.wait_for_timeout(400); pg.locator('.co-set').screenshot(path='/tmp/claude-0/shots/settings.png')
    pg.click('[data-ovmove]'); print(pg.evaluate("window.__m.slice(-1)"))
print('errs',errs)
