import json, copy, random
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
kill="document.querySelectorAll('.celebrate,.tw-ov,.toast').forEach(x=>x.remove())"
with sync_playwright() as p:
    b=p.chromium.launch()
    for W,H in ((2067,1337),(1840,1000),(1300,800),(760,900)):
        pg=b.new_page(viewport={'width':W,'height':H}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
        pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500); pg.evaluate(kill); pg.keyboard.press('Escape'); pg.screenshot(path='/tmp/rc/now_%d.png'%W); pg.click('#notiBtn'); pg.wait_for_timeout(300); pg.click('[data-nswn]'); pg.wait_for_timeout(500)
        wn=pg.evaluate("(function(){var b=document.querySelector('.wn-box'); if(!b) return null; var r=b.getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height),b.scrollHeight>b.clientHeight+2, r.bottom<=innerHeight+1, r.right<=innerWidth+1]})()")
        pg.screenshot(path='/tmp/rc/wn_%d.png'%W)
        if wn: pg.locator('.wn-card').first.click(); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/rc/wnd_%d.png'%W)
        pg.evaluate("document.querySelectorAll('.wn-ov').forEach(x=>x.remove())"); pg.evaluate(kill); pg.keyboard.press('Escape'); pg.keyboard.press('l'); pg.wait_for_timeout(900); pg.evaluate(kill)
        vis=pg.evaluate("[...document.querySelectorAll('.lab-cards .lcard')].filter(c=>c.offsetParent).length"); 
        clip=pg.evaluate("[...document.querySelectorAll('.lab-cards .lc-row em')].filter(e=>e.scrollWidth>e.clientWidth+1).length")
        pg.locator('.lab-deck').screenshot(path='/tmp/rc/six_%d.png'%W); pg.locator('.lab-xp').screenshot(path='/tmp/rc/xp_%d.png'%W)
        pg.click('[data-labnav="1"]'); pg.wait_for_timeout(300); t=pg.evaluate("[...document.querySelectorAll('.lab-cards h4')].map(h=>h.innerText)")
        print(W,'wn',wn,'cards',vis,'clip',clip,t[:3],errs); pg.close()
