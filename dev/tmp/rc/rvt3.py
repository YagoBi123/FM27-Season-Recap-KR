import json, urllib.request, copy
from playwright.sync_api import sync_playwright
variants={
 'bare': lambda d: {k:d[k] for k in ('club','season','version','career','gameDate','phase','mod') if k in d},
 'nosquad': lambda d: dict(d, squad=[], lineup=[], market=None, records=None, table=[], chart=None, cups=None, cupRuns=None, awards=None, clubAwards=None, trophies=None, extras=None, achievements=None, paper=None, news=None),
 'nulls': lambda d: dict(d, squad=[dict(p, rating=None, pos=None, age=None, minutes=None, goals=None, assists=None, apps=1) for p in d['squad'][:5]], lineup=[{'name':None,'pos':None,'line':None}], market={'arrivals':[{'player':None}], 'departures':[{}]}, records={'comps':[{}]}, table=[{}], cups=[{}], cupRuns=[{}], awards=[{}], clubAwards=[{}], trophies=[{}], status={}),
 'done_bare': lambda d: dict({k:d[k] for k in ('club','season','version','career','gameDate','mod') if k in d}, seasonComplete=True, status={'played':3,'position':2}),
}
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,f in variants.items():
        pg=b.new_page(viewport={'width':1500,'height':950}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        def mk(f):
            def serve(route):
                d=json.loads(urllib.request.urlopen(route.request.url).read()); route.fulfill(json=f(d))
            return serve
        pg.route('**/api/live*',mk(f))
        pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500)
        for i in range(2): pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.tw-x,.cb-x').forEach(x=>x.click())"); pg.wait_for_timeout(200)
        pg.evaluate("document.querySelector('.mode[data-mode=report]').click()"); pg.wait_for_timeout(800)
        res=[]
        for key in '123456':
            pg.keyboard.press(key); pg.wait_for_timeout(600)
            res.append(pg.evaluate("(()=>{var v=document.getElementById('view-review');return (v.classList.contains('on')?'on':'OFF')+':'+v.innerHTML.length+(/undefined|NaN|null위|\\[object/.test(v.innerText)?':BADTEXT('+(v.innerText.match(/.{0,14}(undefined|NaN|null위|\\[object).{0,10}/)||[''])[0].replace(/\\n/g,' ')+')':'')})()"))
        pg.keyboard.press('r'); pg.wait_for_timeout(600); res.append('recap:'+pg.evaluate("document.querySelector('.view.on').id"))
        print(name, res, errs[:3]); pg.close()
