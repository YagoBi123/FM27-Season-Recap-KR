import json, copy, random
from playwright.sync_api import sync_playwright
exec(open('/tmp/cardtest.py').read().split("names=[p['name']")[0].replace("base=json.load(open('/home/claude/work/livetest/live.json'))","base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)"))
names=[p['name'] for p in base['squad'] if p['apps']>0]; random.seed(5)
kill="document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())"
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1900,'height':1300}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500); pg.evaluate(kill)
    n=names
    for i,(res,gf,ga) in enumerate([('W',4,0),('L',0,3),('W',2,1),('D',1,1),('W',3,1),('W',1,0),('D',2,2)]):
        pl={x:(0,0,90,round(random.uniform(6.2,7.8),1)) for x in random.sample(n[:15],11)}
        ks=list(pl); 
        for k in range(gf): 
            x=random.choice(ks); g,a,m,r=pl[x]; pl[x]=(g+1,a,m,min(9.9,r+0.8))
            y=random.choice(ks); g,a,m,r=pl[y]; pl[y]=(g,a+1,m,r+0.2)
        play(i,res,gf,ga,pl); pg.wait_for_timeout(3600); pg.evaluate(kill)
    pg.evaluate("document.querySelector('[data-view=club]').click()"); pg.wait_for_timeout(900); pg.evaluate(kill)
    pg.screenshot(path='/tmp/rc/club2.png', full_page=True)
    r=pg.evaluate("[document.querySelectorAll('.hm-c').length, [...document.querySelectorAll('.hm-n span')].filter(e=>e.scrollWidth>e.clientWidth+1).length, (document.getElementById('view-club').innerText.match(/undefined|NaN/g)||[]).length]")
    print(r, errs)
    for W in (1300,760):
        pg.set_viewport_size({'width':W,'height':1000}); pg.wait_for_timeout(500); pg.locator('.tw-heatc').screenshot(path='/tmp/rc/hm_%d.png'%W)
