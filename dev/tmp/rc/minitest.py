# Mini mode during / after our match: every tab, tiny strip, alert line; clipping, horizontal scroll, errors.
# usage: minitest.py [outdir]   (practice server on 27027)
import json, sys, os, subprocess, copy
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/claude-0/mini'; os.makedirs(out,exist_ok=True)
P='/home/claude/work/livetest/live.json'
def setm(mode): subprocess.run(['python3','/tmp/rc/mkmatch.py',mode],capture_output=True)
CHK="""()=>{var bad=[];document.querySelectorAll('#view-mini b, #view-mini span, #view-mini small, #view-mini em, #view-mini strong, #view-mini button').forEach(function(e){if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).textOverflow!=='ellipsis'&&e.clientWidth>0&&getComputedStyle(e).display!=='inline')bad.push(e.className+':'+e.textContent.slice(0,20))});return {clip:bad,hs:document.documentElement.scrollWidth>window.innerWidth+1,len:document.getElementById('view-mini').innerText.length}}"""
ok=True
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    def page(w,h,tiny=False,theme=None):
        pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=2)
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','x');localStorage.setItem('yagobi.miniSize','%s');%s}catch(e){}"%('tiny' if tiny else 'card',("localStorage.setItem('yagobi.theme','%s')"%theme) if theme else ''))
        pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})")
        pg.goto('http://127.0.0.1:27027/?mini=1'); pg.wait_for_timeout(2500); pg.evaluate("document.querySelectorAll('.toast,.ik').forEach(x=>x.remove())"); return pg
    setm('live')
    for w in (380,340):
        pg=page(w,640)
        for tab in ('sum','men','tbl'):
            pg.click('[data-mntab=%s]'%tab); pg.wait_for_timeout(300); r=pg.evaluate(CHK); print('card',w,tab,r)
            if r['clip'] or r['hs'] or r['len']<40: ok=False
            pg.screenshot(path='%s/live-%s-%d.png'%(out,tab,w),full_page=True)
        pg.close()
    pg=page(380,640,theme='light'); pg.screenshot(path=out+'/live-sum-light.png',full_page=True); pg.close()
    # alert line: a goal for us, then a tired man
    pg=page(380,640)
    d=json.load(open(P)); m=d['liveMatch']['match']; m['hs']='3'; m['time']="74'"; d['version']+=1; json.dump(d,open(P,'w'),ensure_ascii=False)
    pg.wait_for_timeout(4500); t=pg.evaluate("(document.querySelector('.mnl-toast,.co-toast')||{}).innerText||''"); print('toast goal:',t); ok=ok and ('골' in t)
    pg.screenshot(path=out+'/toast-goal.png')
    d=json.load(open(P)); d['liveMatch']['match']['hMen'][1]['cond']=61; d['version']+=1; json.dump(d,open(P,'w'),ensure_ascii=False)
    pg.wait_for_timeout(4500); t=pg.evaluate("(document.querySelector('.mnl-toast,.co-toast')||{}).innerText||''"); print('toast cond:',t); ok=ok and ('체력' in t)
    pg.click('#miniBell'); pg.wait_for_timeout(300); print('bell off', pg.evaluate("localStorage.getItem('yagobi.mini.toast')")); pg.close()
    setm('live')
    for w in (380,300):
        pg=page(w,120,tiny=True); r=pg.evaluate(CHK); print('tiny',w,r); ok=ok and not r['hs'] and not r['clip']; pg.screenshot(path='%s/tiny-%d.png'%(out,w)); pg.close()
    # after the match
    setm('done'); d=json.load(open(P)); d.pop('liveMatch',None); d['gameDate']='2028-10-28'; d['recent'].insert(0,dict(d['recent'][0],date='2028-10-28',opp='Spurs',res='W',gf=2,ga=1)); d['version']+=1; json.dump(d,open(P,'w'),ensure_ascii=False)
    pg=page(380,640); pg.wait_for_timeout(3500); pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.ik-x').forEach(x=>x.click())"); pg.wait_for_timeout(500)
    print('phase',pg.evaluate("(document.getElementById('miniPhase')||{}).innerText")); r=pg.evaluate(CHK); print('post',r, 'has review', pg.evaluate("!!document.querySelector('.mnl-rv')")); ok=ok and not r['hs'] and not r['clip'] and pg.evaluate("!!document.querySelector('.mnl-rv')")
    pg.screenshot(path=out+'/post-380.png',full_page=True); pg.close()
    setm('none'); pg=page(380,640); r=pg.evaluate(CHK); print('no match',r); ok=ok and r['len']>40; pg.close()
    print('errs',errs); ok=ok and not errs
print('RESULT','OK' if ok else 'FAIL')
