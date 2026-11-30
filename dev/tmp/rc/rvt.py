import json, sys, os, urllib.request
from playwright.sync_api import sync_playwright
W=int(os.environ.get('W','1840')); TH=os.environ.get('TH',''); DONE=os.environ.get('DONE'); TAG=os.environ.get('TAG','')
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1050}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append('console:'+m.text[:200]) if m.type=='error' else None)
    if DONE:
        def serve(route):
            d=json.loads(urllib.request.urlopen(route.request.url).read()); d['seasonComplete']=True; route.fulfill(json=d)
        pg.route('**/api/live*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()')
    if TH: pg.evaluate("t=>localStorage.setItem('yagobi.theme',t)",TH)
    pg.reload(); pg.wait_for_timeout(3500)
    cl=lambda: pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.tw-x,.cb-x').forEach(x=>x.click());(document.getElementById('toasts')||{}).innerHTML=''")
    for i in range(3): cl(); pg.wait_for_timeout(250)
    pg.click('.mode[data-mode=report]'); pg.wait_for_timeout(1200); cl()
    for key,name in (('1','home'),('2','table'),('3','players'),('4','market'),('5','honours'),('6','story')):
        pg.keyboard.press(key); pg.wait_for_timeout(1300); cl()
        info=pg.evaluate("""()=>{var v=document.getElementById('view-review');var bad=[];v.querySelectorAll('.rvx-rc *').forEach(e=>{if(e.children.length===0&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).textOverflow!=='ellipsis'&&getComputedStyle(e).overflow!=='visible')bad.push(e.className+':'+e.textContent.slice(0,20))});
          return {on:v.classList.contains('on'),len:v.innerHTML.length,cards:v.querySelectorAll('.card').length,empty:[].filter.call(v.querySelectorAll('.rvx-rc'),e=>!e.innerHTML.trim()).length,over:document.documentElement.scrollWidth>window.innerWidth+2,side:[].map.call(document.querySelectorAll('#rsubs .sub.on'),b=>b.textContent.trim()),bad:bad.slice(0,5)}}""")
        print(name, info)
        pg.screenshot(path='/tmp/rc/rv_%s%s.png'%(TAG,name), full_page=True)
    # a player opens from the review
    pg.keyboard.press('3'); pg.wait_for_timeout(800); pg.evaluate("document.querySelector('#view-review .rc-tr[data-pid]').click()"); pg.wait_for_timeout(700)
    print('player popup', pg.evaluate("!!document.querySelector('.drawer:not([hidden]), .tw-ov, .pl-ov, .player-ov')"), pg.evaluate("[].map.call(document.querySelectorAll('body > div, body > aside'),e=>e.className).join(' | ').slice(0,200)"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300); cl()
    pg.keyboard.press('0'); pg.wait_for_timeout(1200); print('old report iframe', pg.evaluate("document.getElementById('view-report').classList.contains('on') && document.getElementById('reportFrame').getAttribute('src')"))
    pg.keyboard.press('1'); pg.wait_for_timeout(600); pg.keyboard.press('r'); pg.wait_for_timeout(900); print('recap ->', pg.evaluate("[document.querySelector('.view.on').id, document.querySelector('.mode.on').getAttribute('data-mode'), document.getElementById('subs').hidden, document.getElementById('rsubs').hidden]"))
    pg.click('.mode[data-mode=report]'); pg.wait_for_timeout(700); print('back to review', pg.evaluate("[document.querySelector('.view.on').id, document.getElementById('subs').hidden, document.getElementById('rsubs').hidden]"))
    pg.click('.mode[data-mode=live]'); pg.wait_for_timeout(500); pg.keyboard.press('3'); pg.wait_for_timeout(500); print('live key 3', pg.evaluate("document.querySelector('.view.on').id"))
    print('ERRS', errs[:8])
