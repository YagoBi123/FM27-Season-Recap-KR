import json, copy, random
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None); random.seed(3)
def tb(t,title,f,fmt): 
    rows=[{'team':r['team'],'logo':r.get('logo'),'value':(v:=f()), 'text':fmt(v),'mine':r.get('mine',False)} for r in base['table']]; rows.sort(key=lambda x:-x['value'])
    for i,r in enumerate(rows): r['pos']=i+1
    return {'type':t,'title':title,'rows':rows}
base['stats']['teams']=[tb(28,'점유율',lambda:round(random.uniform(40,62),1),lambda v:'%s%%'%v),tb(34,'슈팅',lambda:random.randint(90,180),str),tb(35,'패스 성공률',lambda:round(random.uniform(72,90),1),lambda v:'%s%%'%v)]
def mk(d):
    def serve(route):
        u=route.request.url
        if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':d['version'],'report':True}))
        return route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
    return serve
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,d in [('ok',base),('odd',dict(copy.deepcopy(base),stats=dict(base['stats'],teams=[{},{'title':'x','rows':[{}]},{'type':1,'title':'y','rows':[{'team':'a'},{'team':'b'},{'team':'c'},{'team':'d'}]}]))),('none',dict(copy.deepcopy(base),stats=dict(base['stats'],teams=None)))]:
        pg=b.new_page(viewport={'width':1840,'height':1050}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        s=mk(d); pg.route('**/api/live*',s); pg.route('**/api/version*',s)
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3200); pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.wn-ov').forEach(x=>x.remove())"); pg.keyboard.press('Escape'); pg.keyboard.press('l'); pg.wait_for_timeout(900)
        r=pg.evaluate("[document.querySelector('.view.on').id, !!document.getElementById('labTx'), document.querySelectorAll('#labTx ~ * , .lab-map .mp-p').length, (document.getElementById('view-lab').innerText.match(/undefined|NaN|null/g)||[]).length, document.querySelector('.lab-deck small').innerText.slice(0,5)]")
        if name=='ok': pg.select_option('#labTy','35'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/rc/lab3.png', full_page=True)
        print(name,r,errs); pg.close()
