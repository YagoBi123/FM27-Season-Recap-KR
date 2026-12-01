import json, sys
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 1400; theme=sys.argv[2] if len(sys.argv)>2 else 'dark'
base=json.load(open('/home/claude/work/livetest/live.json'))
init="""try{localStorage.setItem('yagobi.coach',JSON.stringify({tone:'%s',monthly:false}));localStorage.setItem('yagobi.theme','%s')}catch(e){}""" % (sys.argv[3] if len(sys.argv)>3 else 'calm', theme)
kill="document.querySelectorAll('.celebrate,.tw-ov:not(.cc-ov),.wn-ov,.pk-ov,.walk,.packpop').forEach(x=>x.remove())"
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':base['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1100},device_scale_factor=1); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:300])); pg.add_init_script(init)
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3500); pg.evaluate(kill); pg.keyboard.press('Escape')
    # a second load so the match archive (saved on the first) is seen by the legend tick
    pg.reload(); pg.wait_for_timeout(3500); pg.evaluate(kill); pg.evaluate("document.querySelectorAll('.toast').forEach(t=>console.log('TOAST',t.innerText.replace(/\\n/g,' | ')))")
    toasts=pg.evaluate("[...document.querySelectorAll('.toast')].map(t=>t.innerText.replace(/\\n/g,' | '))"); print('toasts',toasts)
    pg.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())")
    def go(v, name, click=None, sel=None):
        pg.evaluate("v=>{var b=document.querySelector('#subs [data-view=\"'+v+'\"]'); b&&b.click()}",v); pg.wait_for_timeout(700)
        for c in (click or []): pg.evaluate("s=>{var b=document.querySelector(s); b&&b.click()}",c); pg.wait_for_timeout(500)
        pg.evaluate(kill)
        el=pg.query_selector(sel) if sel else None
        (el or pg).screenshot(path='/tmp/claude-0/shots/%s_%d_%s.png'%(name,W,theme), **({} if el else {'full_page':True}))
    go('trophy','legend',['[data-trtab=legend]','[data-lgseg=hall]'],'#view-trophy')
    go('trophy','gone',['[data-lgseg=gone]'],'#view-trophy')
    go('trophy','gone',['[data-lgseg=gone]'],'#view-trophy')
    pg.evaluate("()=>document.querySelector('[data-lgp=i2003]').click()"); pg.wait_for_timeout(500)
    pg.query_selector('.lgp-box').screenshot(path='/tmp/claude-0/shots/lgp_%d_%s.png'%(W,theme)); pg.evaluate("document.querySelector('.lgp-ov').remove()")
    go('now','now',None,'.kpi-coach')
    pg.evaluate("()=>document.querySelector('#coachOn').click()"); pg.wait_for_timeout(500)
    for t in ['next','gone','legend','form']:
        pg.evaluate("t=>document.querySelector('[data-cctopic='+t+']').click()",t); pg.wait_for_timeout(250)
    pg.fill('.cc-in input','요즘 분위기 어때?'); pg.press('.cc-in input','Enter'); pg.wait_for_timeout(300)
    pg.query_selector('.cc-box').screenshot(path='/tmp/claude-0/shots/chat_%d_%s.png'%(W,theme))
    txt=pg.evaluate("[...document.querySelectorAll('.cc-m')].map(m=>(m.classList.contains('me')?'ME: ':'CO: ')+m.innerText)")
    print('\n'.join(txt))
    print('errors',errs)
    b.close()
