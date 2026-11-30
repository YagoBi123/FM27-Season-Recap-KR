# Every view and tab: where one column of a two-column block ends far above the other, and how tall the page is against the window.
import json, sys
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':base['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
kill="document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())"
JS="""()=>{var v=document.querySelector('.view.on'),out=[];
 [].forEach.call(v.querySelectorAll('.cols, .rvx-grid, .lab-row2'),function(c){ if(!c.offsetParent) return; var ks=[].filter.call(c.children,function(k){return k.offsetParent}); if(ks.length<2) return; var cb=c.getBoundingClientRect().bottom;
   ks.forEach(function(k,i){ var last=k.lastElementChild&&k.classList.contains('stack')||k.classList.contains('rvx-col')?k.lastElementChild:k; if(!last) return; var gap=Math.round(cb-last.getBoundingClientRect().bottom); if(gap>140) out.push((c.className.slice(0,22))+' col'+(i+1)+' gap '+gap+' after "'+((last.querySelector('h3')||last).innerText||'').slice(0,18).replace(/\\n/g,' ')+'"'); }); });
 var kp=v.querySelector('.kpis'); if(kp){var r=kp.getBoundingClientRect(), lastk=kp.lastElementChild.getBoundingClientRect(); if(r.right-lastk.right>60) out.push('kpis right gap '+Math.round(r.right-lastk.right));}
 var h=v.getBoundingClientRect().height; if(h<innerHeight-330) out.push('short page '+Math.round(h)+' of '+innerHeight);
 return out;}"""
W=int(sys.argv[1]) if len(sys.argv)>1 else 2067
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1337}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3500); pg.evaluate(kill); pg.keyboard.press('Escape')
    views=pg.evaluate("[...document.querySelectorAll('[data-view]')].map(b=>b.getAttribute('data-view')).filter((v,i,a)=>a.indexOf(v)===i)")
    for v in views:
        pg.evaluate("v=>{var b=document.querySelector('[data-view=\"'+v+'\"]'); b&&b.click()}",v); pg.wait_for_timeout(1500); pg.evaluate(kill)
        tabs=pg.evaluate("()=>{var v=document.querySelector('.view.on'); var t=v.querySelector('.tabs, .ytabs, .dk-tabs, .seg, [role=tablist]'); return t?[...t.querySelectorAll('button')].length:0}")
        for i in range(max(1,tabs)):
            name=''
            if tabs:
                name=pg.evaluate("i=>{var v=document.querySelector('.view.on'); var t=v.querySelector('.tabs, .ytabs, .dk-tabs, .seg, [role=tablist]'); var b=t.querySelectorAll('button')[i]; if(!b) return ''; b.click(); return b.innerText}",i); pg.wait_for_timeout(1400); pg.evaluate(kill)
            r=pg.evaluate(JS)
            if r: print(v, '['+name.strip()+']' if name else '', r)
    print('errs',errs)
