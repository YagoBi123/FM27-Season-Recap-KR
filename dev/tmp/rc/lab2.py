import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
muts={'players':lambda d:d['stats'].__setitem__('players',[{},{'name':'x','s':None}]),'league':lambda d:d['stats'].__setitem__('league',[{},{'title':'t','rows':[{}]}]),'form':lambda d:[r.__setitem__('form',None) for r in d['table']],'played0':lambda d:[r.__setitem__('played',0) for r in d['table'][:3]]}
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,m in muts.items():
        d=copy.deepcopy(base); m(d)
        def mk(d):
            def serve(route):
                u=route.request.url
                if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':d['version'],'report':True}))
                return route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
            return serve
        serve=mk(d)
        pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.on('console',lambda m: errs.append(m.text[:300]) if m.type=='error' else None)
        pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3000)
        print(n, pg.evaluate("[getComputedStyle(document.getElementById('overlay')).display, document.getElementById('view-now').innerText.length, document.getElementById('view-lab').innerText.slice(0,60)]"), errs[:2]); pg.close()
