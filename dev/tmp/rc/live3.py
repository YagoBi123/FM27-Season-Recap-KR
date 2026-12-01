import json, subprocess, random, sys, shutil
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 1920; H=1080 if W>=1900 else 900
sharp='nosharp' not in sys.argv
shutil.copy('/tmp/live_keep.json','/home/claude/work/livetest/live.json')
P='/home/claude/work/livetest/live.json'; d=json.load(open(P)); r=random.Random(3)
if sharp:
    for p in d.get('squad',[]): p['cond']=r.choice([100,97,95,92,90,88,84,78,71]); p['sharp']=r.choice([100,96,92,88,81,74,66])
json.dump(d,open(P,'w'),ensure_ascii=False)
subprocess.run(['python3','/tmp/rc/mkmatch.py','live'],capture_output=True)
st={'ver':9000,'time':"1'",'hs':0,'as':0,'sh':0,'sa':0,'xh':0,'xa':0}
def hx(route):
    rr=route.fetch(); d=rr.json(); d['version']=st['ver']
    m=(d.get('liveMatch') or {}).get('match') if not route.request.url.endswith('/api/version') else None
    if m:
        m['hs']=str(st['hs']); m['as']=str(st['as']); m['time']=st['time']; m['overview']='False'; m['playing']='True'; m['highlight']='True'
        m['hStats'].update({'ExpectedGoals':st['xh'],'TotalShots':st['sh']}); m['aStats'].update({'ExpectedGoals':st['xa'],'TotalShots':st['sa']})
        for i,p in enumerate(m['hMen']): p['goals']=(2 if st['hs']>=2 else st['hs']) if i==10 else 0; p['assists']=(1 if st['hs']>=1 else 0) if i==7 else (1 if st['hs']>=2 and i==8 else 0)
    route.fulfill(response=rr, body=json.dumps(d))
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=1); pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.coach',JSON.stringify({tone:'calm',freq:'often'}))}catch(e){}")
    pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})")
    pg.route('**/api/live',hx); pg.route('**/api/version',hx); pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    random.seed(4)
    for t in range(3,61,3):
        if random.random()<0.55: st['xh']=round(st['xh']+random.random()*0.3,2); st['sh']+=1
        if random.random()<0.4: st['xa']=round(st['xa']+random.random()*0.25,2); st['sa']+=1
        if t==24: st['hs']=1
        if t==48: st['as']=1
        if t==54: st['hs']=2
        st['time']="%d'"%t; st['ver']+=1; pg.wait_for_timeout(1700)
    pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast,.co-toast,.pk-ov').forEach(x=>x.remove())")
    pg.evaluate("window.scrollTo(0,0)"); pg.locator('.mtc-live').first.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/claude-0/shots/l3-%d.png'%W)
    pg.locator('.mtc-live').first.screenshot(path='/tmp/claude-0/shots/l3c-%d.png'%W)
    print('clip',pg.evaluate("[...document.querySelectorAll('.mtc-live .mtc-man .nm b, .mtc-live .mtc-mh span, .mtc-live .mtc-man .cd, .mtc-live .mtc-man .ss')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className+':'+e.innerText.slice(0,20))"))
    print('row',pg.evaluate("(()=>{const r=document.querySelector('.mtc-live .mtc-man').getBoundingClientRect();return [r.width,r.height]})()"))
    pg.hover('.mtc-live .mtc-man .nm'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/claude-0/shots/l3h-%d.png'%W)
print('errs',errs)
subprocess.run(['python3','/tmp/rc/mkmatch.py','none'],capture_output=True)
