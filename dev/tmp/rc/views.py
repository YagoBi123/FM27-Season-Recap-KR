import json, copy, random, sys
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None); random.seed(3)
def tb(t,title,f,fmt):
    rows=[{'team':r['team'],'logo':r.get('logo'),'value':(v:=f()),'text':fmt(v),'mine':r.get('mine',False)} for r in base['table']]; rows.sort(key=lambda x:-x['value'])
    for i,r in enumerate(rows): r['pos']=i+1
    return {'type':t,'title':title,'rows':rows}
base['stats']['teams']=[tb(28,'점유율',lambda:round(random.uniform(40,62),1),lambda v:'%s%%'%v),tb(34,'슈팅',lambda:random.randint(90,180),str),tb(35,'패스 성공률',lambda:round(random.uniform(72,90),1),lambda v:'%s%%'%v)]
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':base['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
kill="document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())"
W=int(sys.argv[1]) if len(sys.argv)>1 else 2067
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1337}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3500); pg.evaluate(kill); pg.keyboard.press('Escape')
    views=pg.evaluate("[...document.querySelectorAll('nav [data-view], .side [data-view], [data-view]')].map(b=>b.getAttribute('data-view')).filter((v,i,a)=>a.indexOf(v)===i)")
    print(views)
    for v in views:
        pg.evaluate("v=>{var b=document.querySelector('[data-view=\"'+v+'\"]'); b&&b.click()}",v); pg.wait_for_timeout(700); pg.evaluate(kill)
        pg.screenshot(path='/tmp/rc/vw_%s_%d.png'%(v,W), full_page=True)
    print(errs)
