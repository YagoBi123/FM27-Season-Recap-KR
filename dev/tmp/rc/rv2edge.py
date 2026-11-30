import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
def variant(n):
    d=copy.deepcopy(base)
    if n=='bare':
        for k in ['squad','months','extras','market','fans','board','supporters','crowd','promises','issues','youth','awards','records','recent','chart','next','achievements','missions']: d.pop(k,None)
    if n=='nulls':
        for k in ['months','extras','market','fans','board','supporters','crowd','promises','issues','youth','awards','records','recent','chart','next']: d[k]=None
        for p in d['squad']: p['contract']=None; p['age']=None; p['rating']=None; p['pos']=None
    if n=='odd':
        d['months']=[{'month':None,'players':None},{'month':'x','players':[{'name':None}]}]; d['awards']=[{},{'date':'bad','name':'x'}]; d['market']={'arrivals':[{}, {'date':'2028-09-01'}],'departures':[None]}
        d['extras']={'weather':[{}, {'month':'9월'}]}; d['promises']=[{},{'title':'t','pct':'x'}]; d['fans']={'mood':'a','trends':None}; d['crowd']={'average':'x'}; d['youth']={'players':[{}],'previewValid':True}
        d['squad'][0]['contract']='bad'; d['records']={'biggestWin':{}}
    if n=='done': d['seasonComplete']=True
    return d
cur={}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
with sync_playwright() as p:
    b=p.chromium.launch()
    for n in ['bare','nulls','odd','done']:
        cur['d']=variant(n)
        pg=b.new_page(viewport={'width':1500,'height':950}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3000)
        kill="document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov').forEach(x=>x.remove())"
        pg.evaluate(kill); pg.keyboard.press('Escape'); out=[]
        for k in ['1','3','7','k']:   # LIVE views touched: now, squad, ach, deck
            pg.keyboard.press(k); pg.wait_for_timeout(500)
        dk=pg.evaluate("[document.querySelector('.view.on').id, (document.getElementById('view-deck').innerText.match(/undefined|NaN|null/g)||[]).length, document.getElementById('view-deck').innerText.length]"); pg.evaluate("var b=document.querySelector('[data-dktab=hall]'); if(b) b.click()"); pg.wait_for_timeout(300); dk.append(pg.evaluate("(document.getElementById('view-deck').innerText.match(/undefined|NaN|null/g)||[]).length")); print('  deck',dk)
        pg.click('[data-mode=report]'); pg.wait_for_timeout(1200); pg.evaluate(kill)
        for k in ['3','7','8','9']:
            pg.keyboard.press(k); pg.wait_for_timeout(700)
            t=pg.evaluate("document.getElementById('view-review').innerText")
            import re
            out.append((k,len(t),[t[max(0,m.start()-30):m.end()+10] for m in re.finditer('undefined|NaN|null|Invalid',t)], '그리지 못했어요' in t))
        print(n,out,errs); pg.close()
