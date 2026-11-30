import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    for k,w in (('full',1860),('one',1860),('full',1500),('full',1300),('full',1050)):
        d=copy.deepcopy(base)
        if k=='one': d['next']=d['next'][:1]
        json.dump(d,open('live.json','w'),ensure_ascii=False)
        pg=b.new_page(viewport={'width':w,'height':1000}); pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3000); pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.tw-x').forEach(x=>x.click());(document.getElementById('toasts')||{}).innerHTML=''")
        c=pg.locator('#view-now .card.brief').first; c.screenshot(path='/tmp/rc/bf_%s_%d.png'%(k,w))
        print(k,w,pg.evaluate("(()=>{var c=document.querySelector('#view-now .card.brief'),n=c.querySelector('.bf-next'),cr=c.getBoundingClientRect(),nr=n.getBoundingClientRect(),m=c.querySelector('.bf-main').getBoundingClientRect();return [Math.round(cr.height),Math.round(nr.height),Math.round(m.height),[].map.call(n.querySelectorAll('.bf-col'),x=>Math.round(x.getBoundingClientRect().height)), [].map.call(n.querySelectorAll('.bf-col:first-child .nx-g'),x=>Math.round(x.getBoundingClientRect().height)).join(',')]})()"))
        pg.close()
    print(errs)
