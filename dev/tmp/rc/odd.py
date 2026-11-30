import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
mods={'months':lambda d:d.__setitem__('months',[{'month':None,'players':None},{'month':'x','players':[{'name':None}]}]),
'awards':lambda d:d.__setitem__('awards',[{},{'date':'bad','name':'x'}]),
'market':lambda d:d.__setitem__('market',{'arrivals':[{}, {'date':'2028-09-01'}],'departures':[None]}),
'weather':lambda d:d.__setitem__('extras',{'weather':[{}, {'month':'9월'}]}),
'promises':lambda d:d.__setitem__('promises',[{},{'title':'t','pct':'x'}]),
'fans':lambda d:d.__setitem__('fans',{'mood':'a','trends':None}),
'crowd':lambda d:d.__setitem__('crowd',{'average':'x'}),
'youth':lambda d:d.__setitem__('youth',{'players':[{}],'previewValid':True}),
'contract':lambda d:d['squad'][0].__setitem__('contract','bad'),
'records':lambda d:d.__setitem__('records',{'biggestWin':{}})}
cur={}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,f in mods.items():
        d=copy.deepcopy(base); f(d); cur['d']=d
        pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:160])); pg.on('console',lambda m: errs.append(m.text[:160]) if m.type=='error' else None)
        pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
        print(n, 'overlay', pg.evaluate("!document.getElementById('overlay').hidden && getComputedStyle(document.getElementById('overlay')).display!='none'"), errs[:2]); pg.close()
