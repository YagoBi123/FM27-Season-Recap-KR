import json, copy, random, base64, io, re
from playwright.sync_api import sync_playwright
from PIL import Image
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None); random.seed(3)
def tb(t,title,f,fmt):
    rows=[{'team':r['team'],'logo':r.get('logo'),'value':(v:=f()),'text':fmt(v),'mine':r.get('mine',False)} for r in base['table']]; rows.sort(key=lambda x:-x['value'])
    for i,r in enumerate(rows): r['pos']=i+1
    return {'type':t,'title':title,'rows':rows}
base['stats']['teams']=[tb(28,'점유율',lambda:round(random.uniform(40,62),1),lambda v:'%s%%'%v),tb(34,'슈팅',lambda:random.randint(90,180),str),tb(35,'패스 성공률',lambda:round(random.uniform(72,90),1),lambda v:'%s%%'%v)]
cur={'d':copy.deepcopy(base)}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
def play(d):
    d=copy.deepcopy(d); d['version']+=1; d['gameDate']='2028-11-01'
    d['recent']=[{'date':'2028-11-01','comp':'프리미어 리그','opp':'풀럼','home':True,'league':True,'res':'W','gf':4,'ga':0}]+d['recent']
    s=d['status']; s['played']+=1; s['won']+=1; s['goalsFor']+=4; s['points']+=3
    for i,p in enumerate([p for p in d['squad'] if p['apps']>0][:11]):
        p['rating']=round((p['rating']*p['apps']+ (8.9 if i==2 else 7.2))/(p['apps']+1),2); p['apps']+=1; p['minutes']+=90
        if i==2: p['goals']+=3
    return d
kill="document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())"
out={}
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':1600,'height':900}); pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500); pg.evaluate(kill); pg.keyboard.press('Escape'); pg.wait_for_timeout(300); pg.evaluate(kill)
    pg.screenshot(path='/tmp/rc/wn_now.png')
    pg.keyboard.press('l'); pg.wait_for_timeout(900); pg.evaluate(kill); pg.screenshot(path='/tmp/rc/wn_lab.png')
    pg.keyboard.press('y'); pg.wait_for_timeout(800); pg.click('[data-ytab=dev]'); pg.wait_for_timeout(700); pg.evaluate(kill); pg.screenshot(path='/tmp/rc/wn_dev.png')
    pg.keyboard.press('1'); pg.wait_for_timeout(500); cur['d']=play(cur['d']); pg.wait_for_timeout(7500); pg.screenshot(path='/tmp/rc/wn_pop.png')
    print(pg.evaluate("document.querySelectorAll('.celebrate:not(.out)').length"))
f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read(); n0=len(s)
for k in ('now','lab','dev','pop'):
    im=Image.open('/tmp/rc/wn_%s.png'%k).convert('RGB').resize((1280,720),Image.LANCZOS); bio=io.BytesIO(); im.save(bio,'WEBP',quality=72,method=6)
    uri='data:image/webp;base64,'+base64.b64encode(bio.getvalue()).decode()
    m=re.search(r'\n    %s: "data:image/webp;base64,[A-Za-z0-9+/=]+"'%k, s); assert m and s.count(m.group(0))==1
    s=s[:m.start()]+'\n    %s: "%s"'%(k,uri)+s[m.end():]; print(k,len(bio.getvalue())//1024,'KB')
open(f,'w',encoding='utf-8').write(s); print(n0,len(s))
