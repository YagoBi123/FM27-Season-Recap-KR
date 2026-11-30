import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
def var(k):
    d=copy.deepcopy(base); T=d['table']
    if k=='leader':
        for r in T: r['mine']=False
        T[0]['mine']=True; d['status']['position']=1; d['status']['gap']=1
    if k=='mid':
        for r in T: r['mine']=False
        T[9]['mine']=True; d['status']['position']=10
    if k=='second':
        for r in T: r['mine']=False
        T[1]['mine']=True; d['status']['position']=2
    return d
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    for k in ('base','leader','second','mid'):
        json.dump(var(k),open('live.json','w'),ensure_ascii=False)
        pg=b.new_page(viewport={'width':1700,'height':1000}); pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3000)
        print(k, pg.evaluate("[].map.call(document.querySelectorAll('#view-now .kpi'),e=>e.innerText.replace(/\\n/g,' / ')).filter(t=>/차이|까지|여유|유지/.test(t))"))
        if k=='base': pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.tw-x').forEach(x=>x.click());(document.getElementById('toasts')||{}).innerHTML=''"); pg.locator('#view-now .kpis, #view-now .kpi-row').first.screenshot(path='/tmp/rc/kpi.png') if pg.locator('#view-now .kpis, #view-now .kpi-row').count() else None
        pg.close()
    print(errs)
