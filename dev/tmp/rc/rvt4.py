import json, urllib.request
from playwright.sync_api import sync_playwright
def pre(d):
    d['status']={'position':20,'size':24,'played':0,'won':0,'drawn':0,'lost':0,'goalsFor':0,'goalsAgainst':0,'points':0,'ppg':0}
    for p in d['squad']: p.update(apps=0,starts=0,goals=0,assists=0,minutes=0,rating=None)
    d['lineup']=[]; d['records']={'longestWin':0,'longestUnbeaten':0,'cleanSheets':0,'failedToScore':0,'comps':[]}; d['chart']={'rounds':[]}; d['recent']=[]; d['awards']=[]; d['cups']=[]; d['cupRuns']=[]
    d['clubAwards']=[{'name':'최악의 영입 (웃음)','icon':'💸','winner':'Harvey Morton','detail':'0경기'}]; d['achievements']={'earned':[]}; d['media']=20
    for r in d['table']: r.update(played=0,won=0,drawn=0,lost=0,gd=0,points=0,gf=0,ga=0)
    return d
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1840,'height':1050}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    def serve(route):
        d=json.loads(urllib.request.urlopen(route.request.url).read()); route.fulfill(json=pre(d))
    pg.route('**/api/live*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500)
    cl=lambda: pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.tw-x,.cb-x').forEach(x=>x.click());(document.getElementById('toasts')||{}).innerHTML=''")
    for i in range(3): cl(); pg.wait_for_timeout(250)
    pg.evaluate("document.querySelector('.mode[data-mode=report]').click()"); pg.wait_for_timeout(1000); cl()
    for key,name in (('1','home'),('2','table'),('3','players'),('4','market'),('5','honours'),('6','story')):
        pg.keyboard.press(key); pg.wait_for_timeout(1100); cl()
        print(name, pg.evaluate("(()=>{var v=document.getElementById('view-review');return [v.querySelectorAll('.card').length, [].filter.call(v.querySelectorAll('.card'),c=>c.innerText.trim().split('\\n').length<2).map(c=>c.innerText.trim().slice(0,20)), /undefined|NaN/.test(v.innerText)]})()"))
        pg.screenshot(path='/tmp/rc/pre_%s.png'%name, full_page=True)
    print(errs)
