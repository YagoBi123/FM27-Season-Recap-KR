import json, urllib.request
from playwright.sync_api import sync_playwright
mode={'m':'done'}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1840,'height':1050}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    def serve(route):
        d=json.loads(urllib.request.urlopen(route.request.url).read())
        if mode['m']=='done': d['seasonComplete']=True
        else:
            d['season']='2029/30'; d['version']=d.get('version',1)+50; d['gameDate']='2029-08-20'
        route.fulfill(json=d)
    pg.route('**/api/live*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(4000)
    cl=lambda: pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.tw-x,.cb-x').forEach(x=>x.click());(document.getElementById('toasts')||{}).innerHTML=''")
    for i in range(3): cl(); pg.wait_for_timeout(250)
    keys=pg.evaluate("Object.keys(localStorage).filter(k=>/rvsnaps|reviews/.test(k)).map(k=>k+':'+localStorage.getItem(k).length)"); print('stored', keys)
    # an older season kept the old way
    pg.evaluate("""()=>{var k=Object.keys(localStorage).filter(k=>/yagobi\\.reviews\\./.test(k))[0]; var a=JSON.parse(localStorage.getItem(k)); a.unshift({id:'레이턴 오리엔트|2027/28',season:'2027/28',club:'레이턴 오리엔트',pos:1,title:'챔피언십 우승',html:a[0].html,at:'2028-05-20'}); localStorage.setItem(k,JSON.stringify(a));}""")
    mode['m']='next'; pg.reload(); pg.wait_for_timeout(4000)
    for i in range(3): cl(); pg.wait_for_timeout(250)
    pg.click('.mode[data-mode=report]'); pg.wait_for_timeout(1000); cl()
    print('pills', pg.evaluate("[].map.call(document.querySelectorAll('.rvx-seasons button'),b=>b.textContent+(b.classList.contains('on')?'*':''))"))
    pg.click('.rvx-seasons button[data-rvseason="레이턴 오리엔트|2028/29"]'); pg.wait_for_timeout(1000)
    for key,name in (('1','home'),('3','players'),('5','honours'),('6','story')):
        pg.keyboard.press(key); pg.wait_for_timeout(1000)
        print('snap',name, pg.evaluate("(()=>{var v=document.getElementById('view-review');return [v.querySelectorAll('.card').length, v.querySelector('.rvx-top span').textContent, (v.querySelector('.rvx-hl h1')||{}).textContent, document.querySelector('.rvx-seasons .on').textContent]})()"))
    pg.keyboard.press('1'); pg.wait_for_timeout(700); pg.screenshot(path='/tmp/rc/rv_snap_home.png')
    pg.click('.rvx-seasons button[data-rvseason="레이턴 오리엔트|2027/28"]'); pg.wait_for_timeout(1000)
    print('frozen', pg.evaluate("(()=>{var v=document.getElementById('view-review');return [v.querySelectorAll('.rvx-frozen').length, v.innerText.slice(0,160).replace(/\\n/g,' | ')]})()"))
    pg.screenshot(path='/tmp/rc/rv_frozen.png')
    pg.keyboard.press('3'); pg.wait_for_timeout(700); print('frozen other page', pg.evaluate("document.getElementById('view-review').querySelectorAll('.rvx-frozen').length"))
    pg.go_back(); pg.wait_for_timeout(600); print('after back', pg.evaluate("[document.querySelector('.view.on').id, document.querySelector('.mode.on').getAttribute('data-mode')]"))
    print('ERRS', errs[:6])
