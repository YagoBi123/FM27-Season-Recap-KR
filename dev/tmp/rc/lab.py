import json, copy, sys
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
W=int(sys.argv[1]) if len(sys.argv)>1 else 1840; TH=sys.argv[2] if len(sys.argv)>2 else 'dark'
def page(b, d, W=W):
    def serve(route):
        u=route.request.url
        if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':d['version'],'report':True}))
        return route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
    pg=b.new_page(viewport={'width':W,'height':1050}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate("t=>localStorage.setItem('yagobi.theme',t)",TH); pg.reload(); pg.wait_for_timeout(3300)
    pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov,.toast,.note').forEach(x=>x.remove())"); pg.keyboard.press('Escape')
    pg.keyboard.press('l'); pg.wait_for_timeout(900)
    return pg, errs
with sync_playwright() as p:
    b=p.chromium.launch()
    pg,errs=page(b, copy.deepcopy(base))
    info=pg.evaluate("[document.querySelector('.view.on').id, document.querySelectorAll('.lcard').length, document.querySelectorAll('.db-row').length, document.querySelectorAll('.mp-p').length, !!document.querySelector('.lab-wheel'), document.querySelectorAll('.ld-row').length, document.querySelectorAll('.ft-row').length, document.querySelectorAll('.fx-cell').length, (document.getElementById('view-lab').innerText.match(/undefined|NaN|null/g)||[]).length]")
    print(info); pg.screenshot(path='/tmp/rc/lab_%d_%s.png'%(W,TH), full_page=True)
    n0=pg.evaluate("document.querySelector('.lcard h4').textContent"); pg.click('[data-labnav="1"]'); pg.wait_for_timeout(300); print('nav', n0, '->', pg.evaluate("document.querySelector('.lcard h4').textContent"))
    pg.locator('.lcard').first.locator('h4').click(); pg.wait_for_timeout(400); print('popup', pg.locator('.lab-ov .lcard.big').count()); pg.screenshot(path='/tmp/rc/lab_pop_%d.png'%W); pg.keyboard.press('Escape'); pg.wait_for_timeout(200); print('closed', pg.locator('.lab-ov').count())
    opts=pg.evaluate("[...document.querySelectorAll('#labWho option')].map(o=>o.value)"); pg.select_option('#labWho', opts[-1]); pg.wait_for_timeout(400); print('who', pg.evaluate("document.getElementById('labWho').value")==opts[-1], pg.locator('.lab-wheel').count())
    pg.select_option('#labB', opts[0]); pg.wait_for_timeout(300); print('duelB', pg.evaluate("document.getElementById('labB').value")==opts[0], errs); pg.close()
    for name,mut in [('bare',lambda d:[d.pop(k,None) for k in ['stats','table','squad','next','seasonLines','chart']]),('nulls',lambda d:[d.__setitem__(k,None) for k in ['stats','next','seasonLines']]),('odd',lambda d:(d['stats'].__setitem__('players',[{},{'name':'x','s':None}]), d['stats'].__setitem__('league',[{},{'title':'t','rows':[{}]}]), [r.__setitem__('form',None) for r in d['table']], [r.__setitem__('played',0) for r in d['table'][:3]]))]:
        d=copy.deepcopy(base); mut(d); pg,errs=page(b,d,1500)
        print(name, pg.evaluate("[document.querySelector('.view.on').id, document.getElementById('view-lab').innerText.length, (document.getElementById('view-lab').innerText.match(/undefined|NaN|null|Infinity/g)||[]).length]"), errs); pg.close()
