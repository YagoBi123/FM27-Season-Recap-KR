# 수석 코치: lines during a (practice) live match in all five tones, settings popup, review header, first-screen line.
# usage: coachtest.py [outdir]   (runs mkmatch.py live itself)
import json, sys, subprocess
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else None
subprocess.run(['python3','/tmp/rc/mkmatch.py','live'],capture_output=True)
st={'ver':5000,'hs':2,'as':2,'time':"71'",'ov':'False','pl':'True','cond':None,'live':True}
def handle(route):
    r=route.fetch(); d=r.json(); d['version']=st['ver']
    m=(d.get('liveMatch') or {}).get('match') if not route.request.url.endswith('/api/version') else None
    if m:
        if not st['live']: d['liveMatch']['match']=None
        else:
            m['hs']=str(st['hs']); m['as']=str(st['as']); m['time']=st['time']; m['overview']=st['ov']; m['playing']=st['pl']; m['highlight']='True'
            if st['cond'] is not None:
                men=m['hMen'] if m.get('mineHome',True) else m['aMen']; men[3]['cond']=st['cond']
    route.fulfill(response=r, body=json.dumps(d))
chk="""(sel)=>{var o=[];document.querySelectorAll(sel+' *').forEach(function(e){if(!e.children.length&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).textOverflow!=='ellipsis'&&e.clientWidth>0&&getComputedStyle(e).display!=='inline')o.push(e.className+':'+e.textContent.slice(0,20))});return o}"""
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for tone in ['calm','fire','mentor','short','cheer']:
        st.update(ver=st['ver']+100,hs=2,**{'as':2},time="71'",ov='False',pl='True',cond=None,live=True)
        pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=2 if out else 1); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.coach',%s)}catch(e){}"%json.dumps(json.dumps({'tone':tone,'freq':'often'})))
        pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})")
        pg.route('**/api/live',handle); pg.route('**/api/version',handle)
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500); pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())")
        said=[]
        def step(name,**kw):
            st.update(kw); st['ver']+=1; pg.wait_for_timeout(2300)
            t=pg.evaluate("(function(){var e=document.querySelector('.co-toast .co-b p');return e?e.textContent:null})()"); said.append((name,t)); 
            if not t: bad.append((tone,name,'no line'))
            pg.evaluate("document.querySelectorAll('.co-toast').forEach(x=>x.remove())")
        box0=pg.evaluate("(function(){var e=document.querySelector('.co-live p');return e?e.textContent:null})()")
        step('goal',hs=3,time="73'"); 
        if out and tone=='calm': pg.evaluate("window.scrollTo(0,0)"); 
        step('conceded',**{'as':3},time="76'"); step('tired',cond=58,time="78'"); step('lead2',hs=5,time="80'")
        box=pg.evaluate("(function(){var e=document.querySelector('.co-live p');return e?e.textContent:null})()")
        clip=pg.evaluate(chk,'.co-live')
        print(tone,'| box0:',box0,'|',' / '.join('%s: %s'%x for x in said),'| box:',box,'| clip',clip,'errs',errs)
        if errs or clip or not box: bad.append((tone,errs,clip,box))
        if tone=='cheer':
            # goal toast for the screenshot
            st.update(hs=6,time="84'"); st['ver']+=1; pg.wait_for_timeout(2300)
            if out: pg.screenshot(path=out+'/coach-live.png')
            pg.evaluate("document.querySelectorAll('.co-toast').forEach(x=>x.remove())")
            # settings
            pg.click('.co-live .co-av'); pg.wait_for_timeout(300); n=pg.locator('.co-ov').count(); print('settings open',n); bad+= ['no settings'] if n!=1 else []
            pg.fill('#coName','김 코치'); pg.click('[data-cokey="tone"][data-coval="short"]'); pg.click('[data-cowhere="app"]'); pg.wait_for_timeout(200)
            cfg=pg.evaluate("localStorage.getItem('yagobi.coach')"); print('cfg',cfg); bad+= ['cfg'] if '김 코치' not in cfg or '"short"' not in cfg else []
            pg.click('[data-cowhere="app"]')
            # a picture from this PC (a drawn test square)
            from PIL import Image; Image.new('RGB',(400,300),(40,120,200)).save('/tmp/claude-0/cotest.png')
            pg.set_input_files('#coFile','/tmp/claude-0/cotest.png'); pg.wait_for_timeout(500)
            ph=pg.evaluate("(localStorage.getItem('yagobi.coach.photo')||'').slice(0,23)"); print('photo',ph, pg.locator('.co-ov img.co-av').count()); bad+= ['photo'] if 'data:image/jpeg' not in ph else []
            clip=pg.evaluate(chk,'.co-ov'); print('settings clip',clip); bad+= [clip] if clip else []
            if out: pg.locator('.co-set').screenshot(path=out+'/coach-settings.png')
            pg.click('[data-coreset]'); pg.wait_for_timeout(200); print('reset', pg.evaluate("localStorage.getItem('yagobi.coach.photo')"))
            pg.keyboard.press('Escape'); pg.wait_for_timeout(200); bad+= ['not closed'] if pg.locator('.co-ov').count() else []
            # no match: first-screen line + review header
            st.update(live=False); st['ver']+=1; pg.wait_for_timeout(2500)
            day=pg.evaluate("(function(){var e=document.querySelector('.co-day p');return e?e.textContent:null})()"); print('day:',day); bad+= ['no day'] if not day else []
            if out: pg.locator('.co-day').screenshot(path=out+'/coach-day.png')
            bad+=errs
        pg.close()
    # half-time (flags from the game) + mini
    st.update(ver=st['ver']+100,hs=1,**{'as':0},time="45'",ov='True',pl='False',cond=None,live=True)
    pg=b.new_page(viewport={'width':380,'height':600},device_scale_factor=2 if out else 1); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','9.9.9')}catch(e){}"); pg.route('**/api/live',handle); pg.route('**/api/version',handle)
    pg.goto('http://127.0.0.1:27027/?mini=1'); pg.wait_for_timeout(2500); st['ver']+=1; pg.wait_for_timeout(2500)
    t=pg.evaluate("(function(){var e=document.querySelector('.co-toast .co-b p');return e?e.textContent:null})()"); print('half (mini):',t); bad+= ['no half'] if not t else []
    clip=pg.evaluate(chk,'.co-toast'); print('mini clip',clip,'errs',errs); bad+=errs; bad+= [clip] if clip else []
    if out: pg.screenshot(path=out+'/coach-mini-half.png')
subprocess.run(['python3','/tmp/rc/mkmatch.py','none'],capture_output=True)
print('RESULT','OK' if not bad else 'BAD %s'%bad)
