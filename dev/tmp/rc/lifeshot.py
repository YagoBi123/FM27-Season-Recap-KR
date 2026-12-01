import json, sys
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 1400; theme=sys.argv[2] if len(sys.argv)>2 else 'dark'
base=json.load(open('/home/claude/work/livetest/live.json'))
win=json.loads(json.dumps(base)); win['gameDate']='2029-01-27'
log=[{"d":"2028-10-25","ic":"😠","t":"Jadon Sancho 불만 제기","x":"출전 시간에 불만이 있어요","tone":"bad","pid":"Jadon Sancho"},{"d":"2028-10-20","ic":"😟","t":"Max Sinclair 사기 하락","x":"좋음 → 나쁨","tone":"bad","pid":"Max Sinclair"},{"d":"2028-10-12","ic":"😊","t":"Josh Keeley 사기 회복","x":"이제 아주 좋음이에요","tone":"good","pid":"Josh Keeley"},{"d":"2028-10-03","ic":"📝","t":"Rob Happe 계약 6개월 남음","x":"다른 나라 구단과 사전 계약을 할 수 있는 시기예요","tone":"warn","pid":"Rob Happe"}]
init="""try{localStorage.setItem('yagobi.room.Test|2026-07-01',JSON.stringify({mor:{},iss:{},log:%s,seen:{},at:'2028-10-26'}));localStorage.setItem('yagobi.coach',JSON.stringify({tone:'calm'}));localStorage.setItem('yagobi.theme','%s')}catch(e){}""" % (json.dumps(log,ensure_ascii=False), theme)
kill="document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast,.pk-ov,.walk').forEach(x=>x.remove())"
cur={'d':base}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':1200},device_scale_factor=1); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:300])); pg.add_init_script(init)
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3500); pg.evaluate(kill); pg.keyboard.press('Escape')
    def go(v, name, sel=None, click=None):
        pg.evaluate("v=>{var b=document.querySelector('#subs [data-view=\"'+v+'\"]'); b&&b.click()}",v); pg.wait_for_timeout(800)
        if click: pg.evaluate("s=>{var b=document.querySelector(s); b&&b.click()}",click); pg.wait_for_timeout(700)
        pg.evaluate(kill)
        el=pg.query_selector(sel) if sel else None
        (el or pg).screenshot(path='/tmp/claude-0/shots/%s_%d_%s.png'%(name,W,theme), **({} if el else {'full_page':True}))
    go('trophy','chron','#view-trophy','[data-trtab=chron]')
    go('matches','analysis','.ca-wrap')
    go('squad','room','.card.room')
    go('desk','desk_closed','#view-desk','[data-dktab=room]')
    cur['d']=win; win['version']=base['version']+5
    pg.evaluate("()=>{var b=document.querySelector('[data-view=now]');b&&b.click()}"); pg.wait_for_timeout(6000)
    go('desk','desk_open','#view-desk','[data-dktab=room]')
    print('errors',errs)
    b.close()
