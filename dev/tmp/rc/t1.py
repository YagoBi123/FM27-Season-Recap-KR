import sys, json, os
from playwright.sync_api import sync_playwright
O='/tmp/rc/shots/'; os.makedirs(O,exist_ok=True)
combos=sys.argv[1:] or ['season:land:club']
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1840,'height':1000}, accept_downloads=True); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' else None)
    def serve(route):
        import urllib.request
        d=json.loads(urllib.request.urlopen(route.request.url.replace('localhost','127.0.0.1')).read()); d['seasonComplete']=True; route.fulfill(json=d)
    if os.environ.get('DONE'): pg.route('**/api/live*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500)
    pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.tw-x').forEach(x=>x.click());(document.getElementById('toasts')||{}).innerHTML=''")
    pg.evaluate("document.querySelector('.sub[data-view=recap]').click()"); pg.wait_for_timeout(1200)
    pg.screenshot(path=O+'view.png')
    for c in combos:
        k,sh,th=c.split(':')
        for key,val in (('kind',k),('shape',sh),('theme',th)):
            pg.evaluate("s=>{var b=document.querySelector('#view-recap [data-rcset=\"'+s+'\"]'); if(b&&!b.disabled) b.click()}", key+':'+val); pg.wait_for_timeout(300)
        n=pg.locator('#view-recap .rc-th').count(); print(c,'pages',n)
        for i in range(n):
            pg.evaluate("i=>document.querySelectorAll('#view-recap .rc-th')[i].click()", i); pg.wait_for_timeout(700)
            # overflow check at native size
            bad=pg.evaluate("""()=>{var p=document.querySelector('#view-recap .rc-scale .rc-page'),out=[];p.querySelectorAll('*').forEach(e=>{ if(e.children.length===0||/^(B|SMALL|SPAN|STRONG|H1|P)$/.test(e.tagName)){ if(e.scrollWidth>e.clientWidth+1 && getComputedStyle(e).overflow!=='visible') out.push('clip:'+e.className+':'+e.textContent.slice(0,30)); } });
              p.querySelectorAll('.rc-card,.rc-body,.rc-tb,.rc-lt,.rc-side,.rc-tpl,.rc-tros,.rc-aw,.rc-pitch').forEach(e=>{ if(e.scrollHeight>e.clientHeight+2) out.push('OVERFLOW-Y:'+e.className+' '+e.scrollHeight+'>'+e.clientHeight); });
              var body=p.querySelector('.rc-body'); var br=body.getBoundingClientRect(); [].forEach.call(body.children,e=>{var r=e.getBoundingClientRect(); if(r.bottom>br.bottom+1) out.push('BELOW:'+e.className);}); return out}""")
            if bad: print('  p%d'%(i+1), bad[:8])
            with pg.expect_download(timeout=15000) as dl:
                pg.evaluate("document.querySelector('#view-recap [data-rcsave=one]').click()")
            f=O+os.environ.get('TAG','')+c.replace(':','_')+'_%d.png'%(i+1); dl.value.save_as(f); pg.wait_for_timeout(300)
    print('ERRS',errs[:6])
    b.close()
