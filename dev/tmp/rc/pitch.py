# Scouting pitch: every formation at several widths. No player twice, no spots overlapping, no clipped names.
import json, sys
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':base['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
kill="document.querySelectorAll('.celebrate,.tw-ov:not(.sc-ov),.wn-ov,.toast').forEach(x=>x.remove())"
chk="""()=>{var s=[].slice.call(document.querySelectorAll('.sc-slot')),names=s.map(e=>e.querySelector('b')?e.querySelector('b').textContent:null).filter(Boolean),dup=names.filter((n,i)=>names.indexOf(n)!==i),ov=0,clip=0,out=0,pr=document.querySelector('.sc-pitch').getBoundingClientRect();
s.forEach((a,i)=>{var r=a.getBoundingClientRect(); if(r.left<pr.left-1||r.right>pr.right+1||r.top<pr.top-12||r.bottom>pr.bottom+1) out++; [].forEach.call(a.querySelectorAll('b,small'),t=>{if(t.scrollWidth>t.clientWidth+1||t.scrollHeight>t.clientHeight+1) clip++;}); s.slice(i+1).forEach(b=>{var q=b.getBoundingClientRect(); if(r.left<q.right-2&&q.left<r.right-2&&r.top-10<q.bottom&&q.top-10<r.bottom) ov++;});});
return {slots:s.length,dup:dup,overlap:ov,clip:clip,out:out,pitchW:Math.round(pr.width)}}"""
shots=len(sys.argv)>1
with sync_playwright() as p:
    b=p.chromium.launch()
    for W in (1000,1150,1440,1920):
        pg=b.new_page(viewport={'width':W,'height':1000}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
        pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','x')}catch(e){}")
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500); pg.evaluate(kill); pg.keyboard.press('Escape'); pg.keyboard.press('s'); pg.wait_for_timeout(600)
        for f in ['auto','4-2-3-1','4-3-3','4-4-2','4-1-2-1-2','3-5-2','3-4-3','5-3-2']:
            pg.select_option('[data-scform]',f); pg.wait_for_timeout(250); pg.evaluate(kill)
            for pur in pg.evaluate("[].map.call(document.querySelectorAll('[data-scpur]'),e=>e.getAttribute('data-scpur'))") or [None]:
                if pur: pg.click('[data-scpur="%s"]'%pur); pg.wait_for_timeout(150)
                r=pg.evaluate(chk); bad=r['dup'] or r['overlap'] or r['clip'] or r['out'] or r['slots']!=11
                if bad: print('BAD',W,f,pur,r)
            if shots and W in (1150,1920): pg.locator('.sc-pitch').screenshot(path='/tmp/rc/pitch_%d_%s.png'%(W,f))
        print(W,'done',r,errs); pg.close()
