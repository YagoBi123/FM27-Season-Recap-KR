# 사용: bash dev/setup.sh 후 python3 dev/checks/looks.py  (화면 스타일 × 테마 전환마다 모든 화면: 에러 · 가로 넘침 · 글자 대비 · 기본 복귀)
# 화면 스타일 전환 점검: 설정에서 스타일을 바꿀 때마다 모든 화면을 돌며 에러 · 가로 넘침 · 글자 대비 · 기본 복귀 확인
import json
from playwright.sync_api import sync_playwright
FULL=json.load(open('/home/claude/work/livetest/live.json'))
CHK=r"""()=>{const W=innerWidth;const o={hs:document.scrollingElement.scrollWidth>W+1,low:[]};
 const lum=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;const a=m[3]===undefined?1:+m[3];if(a<.9)return null;const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(+m[0])+.7152*f(+m[1])+.0722*f(+m[2])};
 const bgOf=e=>{for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);if(s.backgroundImage!=='none')return null;const l=lum(s.backgroundColor);if(l!==null)return l}return lum('rgb(10,13,18)')};
 document.querySelectorAll('.view.on *, aside.side *, header.top *').forEach(e=>{if(!e.childNodes.length)return;let t='';e.childNodes.forEach(n=>{if(n.nodeType===3)t+=n.nodeValue.trim()});if(t.length<2||!e.offsetParent)return;
  const s=getComputedStyle(e);if(+s.opacity<.9)return;const fl=lum(s.color),bl=bgOf(e);if(fl===null||bl===null)return;const r=(Math.max(fl,bl)+.05)/(Math.min(fl,bl)+.05);
  if(r<2.5&&o.low.length<6)o.low.push(t.slice(0,18)+' '+r.toFixed(1))});return o}"""
res={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium')
    pg=b.new_page(viewport={'width':1600,'height':1000}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:160]))
    pg.add_init_script("try{localStorage.setItem('yagobi.look','');localStorage.setItem('yagobi.theme','')}catch(e){}")
    pg.route('**/api/live*',lambda r,q=None:r.fulfill(status=200,content_type='application/json',body=json.dumps(FULL)))
    pg.route('**/api/version*',lambda r,q=None:r.fulfill(status=200,content_type='application/json',body=json.dumps({'version':FULL['version']})))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500); pg.keyboard.press('Escape')
    pg.add_init_script("") 
    views=pg.evaluate("[...document.querySelectorAll('#subs .sub[data-view]')].map(x=>x.getAttribute('data-view'))")
    kill="document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov,.toast,.np-toast').forEach(x=>x.remove())"
    def setlook(l,th):
        pg.evaluate("document.getElementById('notiBtn').click()"); pg.wait_for_timeout(500)
        pg.evaluate("t=>{var b=document.querySelector('[data-nstheme=\"'+t+'\"]');b&&b.click()}",th); pg.wait_for_timeout(200)
        pg.evaluate("l=>document.querySelector('[data-nslook=\"'+l+'\"]').click()",l); pg.wait_for_timeout(200)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    seq=[('','light'),('opta','dark'),('sky','dark'),('app','dark'),('opta','black'),('sky','black'),('app','black'),('app','light'),('','dark')]
    for l,th in seq:
        setlook(l,th); key=(l or '기본')+'/'+th
        at=pg.evaluate("[document.documentElement.getAttribute('data-look'),document.documentElement.getAttribute('data-theme')]")
        bad=[]
        for v in views:
            pg.evaluate("v=>document.querySelector('#subs .sub[data-view='+v+']').click()",v); pg.wait_for_timeout(350); pg.evaluate(kill)
            o=pg.evaluate(CHK)
            if o['hs'] or o['low']: bad.append((v,o['hs'],o['low']))
        res[key]=(at,bad,list(errs)); errs.clear()
        print(key,'attr',at,'problems',len(bad),'errors',res[key][2]); [print('   ',x) for x in bad[:25]]
    # residue: after back to 기본, compare to fresh default page
    pg.evaluate("document.querySelector('#subs .sub[data-view=now]').click()"); pg.wait_for_timeout(800); pg.evaluate(kill)
    pg.screenshot(path='/tmp/op/sw-back.png')
    p2=b.new_page(viewport={'width':1600,'height':1000})
    p2.add_init_script("try{localStorage.setItem('yagobi.look','');localStorage.setItem('yagobi.theme','')}catch(e){}")
    p2.route('**/api/live*',lambda r,q=None:r.fulfill(status=200,content_type='application/json',body=json.dumps(FULL)))
    p2.route('**/api/version*',lambda r,q=None:r.fulfill(status=200,content_type='application/json',body=json.dumps({'version':FULL['version']})))
    p2.goto('http://127.0.0.1:27027/'); p2.wait_for_timeout(2500); p2.keyboard.press('Escape')
    p2.evaluate("document.querySelector('#subs .sub[data-view=now]').click()"); p2.wait_for_timeout(800); p2.evaluate(kill)
    p2.screenshot(path='/tmp/op/sw-fresh.png')
    print('back-to-default vars', pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--bg')"), p2.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--bg')"))
