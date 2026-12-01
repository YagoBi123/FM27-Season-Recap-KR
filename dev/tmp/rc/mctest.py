# Match centre: live card on the first screen + 경기 기록실 with a seeded archive. usage: mctest.py [outdir]
# Run `python3 /tmp/rc/mkmatch.py live` first (and `none` after) so the practice server has a live match.
import sys, json, random
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else None
r=random.Random(7); opps=[('토트넘',100),('아스날',101),('뉴캐슬',102),('맨체스터 시티',104),('첼시',105),('웨스트 브롬',5),('에버턴',106),('리버풀',107),('브라이턴 앤 호브 앨비언',108),('풀럼',109),('울버햄프턴',110),('애스턴 빌라',111),('크리스탈 팰리스',112),('브렌트퍼드',113)]
def pts(hs,as_):
    p=[];hx=ax=0;hh=ah=0;h=a=0;gh=sorted(r.sample(range(3,90),hs));ga=sorted(r.sample(range(3,90),as_));ev=[]
    for t in range(0,94,2):
        if r.random()<.35: hh+=1;hx+=r.uniform(.03,.3)
        if r.random()<.28: ah+=1;ax+=r.uniform(.03,.3)
        while gh and gh[0]<=t: gh.pop(0);h+=1;ev.append({'t':t,'k':'goal','home':True,'sc':'%d-%d'%(h,a)})
        while ga and ga[0]<=t: ga.pop(0);a+=1;ev.append({'t':t,'k':'goal','home':False,'sc':'%d-%d'%(h,a)})
        p.append({'t':t,'hs':h,'as':a,'hx':round(hx,2),'ax':round(ax,2),'hh':hh,'ah':ah})
    return p,ev
SQ=[p['name'] for p in json.load(open('/home/claude/work/livetest/live.json'))['squad']]
def men(seed):
    q=random.Random(seed); return [{'name':SQ[i] if seed<50 and i<len(SQ) else '선수 %d'%i,'xg':round(q.uniform(0,.9),2),'xa':round(q.uniform(0,.5),2),'interceptions':q.randint(0,5),'onTarget':q.randint(0,2),'dribbles':q.randint(0,3),'lost':q.randint(2,12),'no':i+1,'rating':round(q.uniform(5.9,8.8),1),'goals':int(q.random()<.15),'assists':int(q.random()<.15),'shots':q.randint(0,4),'passes':q.randint(20,60),'passesOk':q.randint(15,20),'keyPasses':q.randint(0,3),'tackles':q.randint(0,5),'saves':0,'yellow':q.random()<.1,'red':False} for i in range(11)]
L=[]
for i,(o,lg) in enumerate(opps):
    home=i%2==0; us=r.randint(0,4); th=r.randint(0,3); hs,as_=(us,th) if home else (th,us); p,ev=pts(hs,as_)
    st=lambda: {'TotalPossession':r.randint(38,62),'TotalShots':r.randint(5,19),'ShotsOnTarget':r.randint(1,8),'ExpectedGoals':round(r.uniform(.4,2.9),2),'PassCompletionPercentage':r.randint(74,91),'ChancesCreated':r.randint(2,12),'Corners':r.randint(1,9),'FoulsMade':r.randint(6,15),'Offsides':r.randint(0,4),'TackleCompleted':r.randint(8,20)}
    rec={'id':'m%d'%i,'date':'2028-%02d-%02d'%(10-i//4,27-(i%4)*7),'home':'레이턴 오리엔트' if home else o,'away':o if home else '레이턴 오리엔트','hs':str(hs),'as':str(as_),'comp':'프리미어 리그' if i%5 else 'FA컵','mineHome':home,'homeLogo':103 if home else lg,'awayLogo':lg if home else 103,
      'att':r.randint(8000,60000),'potm':'선수 3','potmRating':8.6,'scorers':'선수 9 12, 선수 7 55','hStats':st(),'aStats':st(),'hMen':men(i),'aMen':men(i+50)}
    if i%3!=2: rec['pts']=p; rec['ev']=ev   # every third match: the app was closed, no flow graph
    L.append(rec)
lp,lev=pts(2,2)
while [x for x in lp if x['t']<=70][-1]['hs']!=2 or [x for x in lp if x['t']<=70][-1]['as']!=2: lp,lev=pts(2,2)
lp=[x for x in lp if x['t']<=70]; lev=[e for e in lev if e['t']<=70]
store={'list':L,'live':{'id':'2028-10-28|레이턴 오리엔트|Spurs','pts':lp,'ev':lev,'seen':{}}}
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for theme in ('dark','light','black'):
      for w in (1920,1440,1150,820):
        if theme!='dark' and w not in (1440,): continue
        pg=b.new_page(viewport={'width':w,'height':1000},device_scale_factor=2 if out and w==1440 else 1); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.theme',%s);if(!sessionStorage.getItem('_s')){sessionStorage.setItem('_s','1');localStorage.setItem('yagobi.matches.Test|2026-07-01',%s);}}catch(e){}"%(json.dumps(theme),json.dumps(json.dumps(store,ensure_ascii=False))))
        pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})")
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500); pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())")
        chk="""(sel)=>{var o=[];document.querySelectorAll(sel+' *').forEach(function(e){if(!e.children.length&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).textOverflow!=='ellipsis'&&e.clientWidth>0&&getComputedStyle(e).display!=='inline')o.push(e.className+':'+e.textContent.slice(0,20))});var r=document.documentElement;return {clip:o.slice(0,6),hscroll:r.scrollWidth>r.clientWidth+1,n:document.querySelectorAll(sel).length}}"""
        a=pg.evaluate(chk,'.mtc-live'); 
        if out: pg.locator('.mtc-live').screenshot(path='%s/live-%s-%d.png'%(out,theme,w)) if a['n'] else None
        pg.keyboard.press('m'); pg.wait_for_timeout(500); v=pg.evaluate("document.querySelector('.view.on').id")
        c=pg.evaluate(chk,'#view-matches'); rows=pg.locator('.mtc-row').count()
        pg.click('.mtc-row >> nth=2'); pg.wait_for_timeout(200); on=pg.locator('.mtc-row.on').count()
        if pg.locator('[data-mcmore]').count(): pg.click('[data-mcmore]'); pg.wait_for_timeout(200)
        rows2=pg.locator('.mtc-row').count(); pg.click('[data-mcmore]'); pg.click('.mtc-tile >> nth=0'); pg.wait_for_timeout(200)
        if out: pg.screenshot(path='%s/matches-%s-%d.png'%(out,theme,w),full_page=True)
        line=(theme,w,'live',a,'view',v,c,'rows',rows,rows2,'on',on,'errs',errs); print(*line)
        if errs or a['clip'] or c['clip'] or a['hscroll'] or c['hscroll'] or not a['n'] or v!='view-matches' or rows!=12 or rows2!=14 or on!=1: bad.append(line)
        pg.close()
    # empty archive + broken data must not throw
    pg=b.new_page(viewport={'width':1440,'height':900}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.matches.Test|2026-07-01','{\"list\":[{\"id\":\"x\"},{\"id\":\"y\",\"home\":null,\"hStats\":{\"ExpectedGoals\":\"abc\"},\"hMen\":[{}],\"pts\":[{},{},{},{}],\"ev\":[{}]}],\"live\":7}');}catch(e){}")
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500); pg.keyboard.press('m'); pg.wait_for_timeout(500)
    print('broken store', pg.locator('.mtc-row').count(), errs, pg.evaluate("(window.__diag||[]).length")); bad+= [errs] if errs else []
    pg.close(); b.close()
print('RESULT', 'OK' if not bad else 'BAD %d'%len(bad))
