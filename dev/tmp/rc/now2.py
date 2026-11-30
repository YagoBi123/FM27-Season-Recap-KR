import json, copy, sys
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
W=int(sys.argv[1]) if len(sys.argv)>1 else 1840
def run(tag, d, W=W, theme='dark'):
    def serve(route):
        u=route.request.url
        if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':d['version'],'report':True}))
        return route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
    pg=b.new_page(viewport={'width':W,'height':1050}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate("t=>localStorage.setItem('yagobi.theme',t)",theme)
    # some match history so the form card has something to show
    pg.reload(); pg.wait_for_timeout(3200)
    pg.evaluate("""()=>{var k=Object.keys(localStorage).find(k=>k.indexOf('yagobi.perf')===0); if(!k) return; var P=JSON.parse(localStorage.getItem(k)); var names=Object.keys(P.snap||{}).slice(0,11); P.games=[];
      for(var i=0;i<5;i++) P.games.push({id:'f'+i,date:'2028-10-1'+i,opp:'X',res:'W',gf:2,ga:1,home:true,league:true,multi:false,ps:names.map(function(n,j){return {n:n,g:j==1?1:0,a:0,m:90,r:(P.snap[n].r||7)+(j<3?0.6:j>7?-0.5:0)}})});
      localStorage.setItem(k,JSON.stringify(P));}""")
    pg.reload(); pg.wait_for_timeout(3200)
    pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov,.toast,.note').forEach(x=>x.remove())"); pg.keyboard.press('Escape')
    info=pg.evaluate("[!!document.querySelector('.today.slim'), !!document.querySelector('.td-goal'), document.querySelectorAll('.mday').length, !!document.querySelector('.mday.today-on'), document.querySelectorAll('.md-tabs button').length, !!document.querySelector('.formc'), document.querySelectorAll('.nx-df').length, (document.getElementById('view-now').innerText.match(/undefined|NaN/g)||[]).length]")
    if pg.locator('.md-tabs button').count()>1:
        for i in range(pg.locator('.md-tabs button').count()): pg.locator('.md-tabs button').nth(i).click(); pg.wait_for_timeout(250)
        pg.locator('.md-tabs button').first.click(); pg.wait_for_timeout(250)
    pg.screenshot(path='/tmp/rc/now_%s_%d.png'%(tag,W), full_page=False)
    print(tag, W, info, errs); pg.close()
with sync_playwright() as p:
    b=p.chromium.launch()
    run('normal', copy.deepcopy(base))
    d=copy.deepcopy(base); d['gameDate']=d['next'][0]['date']; run('matchday', d)
    d=copy.deepcopy(base); d['next']=[]; d['table']=[]; run('bare', d)
    run('light', copy.deepcopy(base), 1300, 'light')
