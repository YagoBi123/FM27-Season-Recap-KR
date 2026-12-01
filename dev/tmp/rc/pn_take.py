import json, sys
sys.path.insert(0,'/tmp/claude-0/pn')
from pn_names import S, scrub
from playwright.sync_api import sync_playwright
OUT='/tmp/claude-0/pn/img/'
import os; os.makedirs(OUT,exist_ok=True)
base=S(json.load(open('/home/claude/work/livetest/live.json'))); base.pop('liveMatch',None)
win=json.loads(json.dumps(base)); win['gameDate']='2029-01-27'
log=[{"d":"2028-10-20","ic":"😟","t":"Max Sinclair 사기 하락","x":"좋음 → 나쁨","tone":"bad","pid":"Max Sinclair"},{"d":"2028-10-12","ic":"😊","t":"Josh Keeley 사기 회복","x":"이제 아주 좋음이에요","tone":"good","pid":"Josh Keeley"}]
ck=base.get('career') or base.get('club')
init=scrub("""try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.room.%s',JSON.stringify({mor:{},iss:{},log:%s,seen:{},at:'2028-10-26'}));localStorage.setItem('yagobi.coach',JSON.stringify({tone:'calm'}));localStorage.setItem('yagobi.monthpop.%s',JSON.stringify({m:'2028-10'}))}catch(e){}""" % (ck, json.dumps(log,ensure_ascii=False), ck))
init+=";document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})"
kill="document.querySelectorAll('.celebrate,.tw-ov:not(.mon-ov),.wn-ov,.toast,.pk-ov,.walk,.packpop').forEach(x=>x.remove())"
cur={'d':base}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':800},device_scale_factor=2); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:300])); pg.add_init_script(init)
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3000)
    # monthly popup (waits for other popups)
    pg.evaluate("document.querySelectorAll('.celebrate,.wn-ov,.toast,.pk-ov,.walk,.packpop').forEach(x=>x.remove())")
    for i in range(0):
        if pg.query_selector('.mon-ov'): break
        pg.wait_for_timeout(1000); pg.evaluate("document.querySelectorAll('.celebrate,.wn-ov,.pk-ov,.walk,.packpop').forEach(x=>x.remove())")
    pg.evaluate("document.querySelectorAll('.mon-ov').forEach(x=>x.remove())"); pg.evaluate(kill)
    def go(v, name, sel=None, click=None):
        pg.evaluate("v=>{var b=document.querySelector('#subs [data-view=\"'+v+'\"]'); b&&b.click()}",v); pg.wait_for_timeout(900)
        if click: pg.evaluate("s=>{var b=document.querySelector(s); b&&b.click()}",click); pg.wait_for_timeout(700)
        pg.evaluate(kill)
        pg.evaluate("()=>[...document.querySelectorAll('body *')].filter(e=>['sticky','fixed'].includes(getComputedStyle(e).position)&&!e.closest('.mon-ov')&&e.getBoundingClientRect().top<80).forEach(e=>e.style.visibility='hidden')")
        el=pg.query_selector(sel) if sel else None
        print(name, bool(el))
        (el or pg).screenshot(path=OUT+name+'.png', **({} if el else {'full_page':True}))
    go('training','train','#view-training')
    pg.click('text=단계별'); pg.wait_for_timeout(800)
    r=pg.evaluate("()=>{var h=[...document.querySelectorAll('#view-training h3, #view-training .card')].find(e=>/나이별 개인 훈련 규칙/.test(e.textContent)&&e.classList.contains('card'));return !!h}")
    rc=pg.query_selector('#view-training .card:has-text(\"나이별 개인 훈련 규칙\")')
    if rc: rc.screenshot(path=OUT+'rules.png')
    print('rules', bool(rc))
    go('trophy','chron','#view-trophy','[data-trtab=chron]')
    go('matches','analysis','.ca-wrap')
    go('squad','room','.card.room')
    cur['d']=win; win['version']=base['version']+5
    pg.evaluate("()=>{var b=document.querySelector('[data-view=now]');b&&b.click()}"); pg.wait_for_timeout(6000)
    for i in range(15):
        if pg.query_selector('.mon-ov'): break
        pg.wait_for_timeout(1000); pg.evaluate("document.querySelectorAll('.celebrate,.wn-ov,.pk-ov,.walk,.packpop').forEach(x=>x.remove())")
    mo=pg.query_selector('.mon-ov .tw-box') or pg.query_selector('.mon-ov')
    if mo: mo.screenshot(path=OUT+'month.png')
    print('month', bool(mo))
    pg.evaluate("document.querySelectorAll('.mon-ov').forEach(x=>x.remove())")
    go('desk','war','#view-desk','[data-dktab=room]')
    print('errors',errs)
    b.close()
