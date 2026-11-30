import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
cur={'d':copy.deepcopy(base)}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
def play(d):
    d=copy.deepcopy(d); d['version']+=1; d['gameDate']='2028-11-01'
    d['recent']=[{'date':'2028-11-01','comp':'프리미어 리그','opp':'풀럼','home':True,'league':True,'res':'W','gf':4,'ga':0}]+d['recent']
    s=d['status']; s['played']+=1; s['won']+=1; s['goalsFor']+=4; s['points']+=3
    for i,p in enumerate([p for p in d['squad'] if p['apps']>0][:11]):
        p['rating']=round((p['rating']*p['apps']+ (8.9 if i==2 else 7.2))/(p['apps']+1),2); p['apps']+=1; p['minutes']+=90
        if i==2: p['goals']+=3
    return d
with sync_playwright() as p:
    b=p.chromium.launch()
    for W in (1840,1300,900):
        cur['d']=copy.deepcopy(base)
        pg=b.new_page(viewport={'width':W,'height':1000}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
        pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500)
        pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.wn-ov').forEach(x=>x.remove())"); pg.keyboard.press('Escape')
        cur['d']=play(cur['d']); pg.wait_for_timeout(7000)
        seq=[]
        for step in range(8):
            n=pg.evaluate("[...document.querySelectorAll('.celebrate:not(.out)')].map(b=>[b.className.replace('celebrate','').trim(), Math.round(b.getBoundingClientRect().left), Math.round(b.getBoundingClientRect().width)])")
            seq.append(n)
            if step==0: pg.screenshot(path='/tmp/rc/pop3_%d.png'%W)
            if not n: break
            pg.locator('.celebrate:not(.out) .cb-x, .celebrate:not(.out) .pack-x, .celebrate:not(.out) [aria-label=닫기]').first.click(); pg.wait_for_timeout(800)
        print(W, seq, errs); pg.close()
