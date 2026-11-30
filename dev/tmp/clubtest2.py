import json, copy
from playwright.sync_api import sync_playwright
exec(open('/tmp/cardtest.py').read().split("names=[p['name']")[0].replace("base=json.load(open('/home/claude/work/livetest/live.json'))","base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)"))
names=[p['name'] for p in base['squad'] if p['apps']>0]
O='/home/claude/out/v5.6_미리보기/'
import os; os.makedirs(O,exist_ok=True)
def clean(pg):
    for i in range(6): pg.evaluate("document.querySelectorAll('.celebrate .cb-x').forEach(x=>x.click())"); pg.wait_for_timeout(350)
    pg.evaluate("(document.getElementById('toasts')||{}).innerHTML=''")
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':950}, device_scale_factor=1.5); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' else None)
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500); clean(pg)
    n=names
    full={x:(0,0,90,7.0) for x in n[:11]}
    def P(over): q=dict(full); q.update(over); return q
    play(0,'W',4,0,P({n[2]:(3,0,90,8.9),n[3]:(1,1,90,8.0),n[4]:(0,2,90,7.6)})); pg.wait_for_timeout(4500); clean(pg)
    play(1,'L',0,3,P({n[2]:(0,0,90,5.5),n[0]:(0,0,90,5.7)})); pg.wait_for_timeout(4500); clean(pg)
    # number change + next fixture in 2 days
    d=copy.deepcopy(cur['d']); d['version']+=1
    byn={q['name']:q for q in d['squad']}; byn[n[3]]['number']=10; old10=[q for q in d['squad'] if q.get('number')==10 and q['name']!=n[3]]
    for q in old10: q['number']=33
    d['next']=[{'date':'2028-11-11','opp':'리버풀','home':True,'comp':'프리미어 리그'}]+(d.get('next') or [])[1:]
    cur['d']=d; pg.wait_for_timeout(4500); clean(pg)
    play(2,'W',2,1,P({n[6]:(1,0,20,7.4),n[3]:(1,0,90,7.8),n[4]:(0,1,90,7.5)})); pg.wait_for_timeout(4500); clean(pg)
    d=copy.deepcopy(cur['d']); d['version']+=1; d['gameDate']='2028-11-16'; d['next']=[{'date':'2028-11-18','opp':'아스널','home':False,'comp':'프리미어 리그'}]; cur['d']=d; pg.wait_for_timeout(4500); clean(pg)
    pg.evaluate("n=>openPlayerTest(n)", n[3]) if False else None
    pg.evaluate("document.querySelector('.sub[data-view=squad]').click()"); pg.wait_for_timeout(500)
    pg.evaluate("n=>{var e=[...document.querySelectorAll('[data-pid]')].find(x=>x.getAttribute('data-pid')===n); e&&e.click()}", n[3]); pg.wait_for_timeout(700)
    print('drawer', pg.locator('#drawer:not([hidden]) .pb-row').count(), pg.locator('#drawer .ml-row').count(), pg.locator('#drawer .rt-trend').count())
    pg.locator('#drawerCard').screenshot(path=O+'02_선수_팀내위치_평점추이.png')
    pg.keyboard.press('Escape')
    # notification settings: open and switch match popups off
    pg.evaluate("document.getElementById('notiBtn').click()"); pg.wait_for_timeout(500)
    pg.screenshot(path=O+'05_알림설정.png')
    pg.evaluate("document.querySelector('[data-nskey=match]').click()"); pg.wait_for_timeout(200)
    print('match pref', pg.evaluate("localStorage.getItem('yagobi.pop.match')"))
    pg.keyboard.press('Escape')
    play(3,'D',1,1,P({n[5]:(1,0,90,7.6)})); pg.wait_for_timeout(4500)
    print('match popup after off:', pg.locator('.matchres').count())
    clean(pg)
    pg.evaluate("document.querySelector('.sub[data-view=club]').click()"); pg.wait_for_timeout(600)
    pg.screenshot(path=O+'01_이주의팀.png')
    pg.evaluate("document.querySelector('[data-chtab=press]').click()"); pg.wait_for_timeout(500)
    pg.screenshot(path=O+'02_기자회견_질문.png')
    for i in range(6):
        if not pg.locator('[data-prpick]').count(): break
        pg.evaluate("document.querySelector('[data-prpick]').click()"); pg.wait_for_timeout(400)
    pg.wait_for_timeout(1800); clean(pg)
    pg.screenshot(path=O+'03_기자회견_결과.png')
    pg.evaluate("document.querySelector('[data-chtab=shirts]').click()"); pg.wait_for_timeout(500)
    pg.screenshot(path=O+'04_등번호계보.png')
    types=['base', 'join', 'future', 'motm', 'gna', 'firstgoal', 'inform', 'maestro', 'wall', 'saves', 'supersub', 'teen', 'veteran', 'rout', 'hat', 'poker', 'giant', 'derby', 'shame', 'potm', 'fan', 'fanhero', 'record', 'iron', 'breakout', 'mvp', 'boot', 'tots', 'flash', 'champ', 'bye', 'caps50', 'hero', 'icon', 'goals50', 'debut', 'debutgoal', 'winner', 'keeper0', 'cup', 'europe', 'assist3', 'perfect', 'streak3', 'revival', 'lastday', 'totw', 'potw', 'totw5', 'heir', 'numlegend', 'newnum', 'oneclub', 'homecoming', 'brace', 'joker', 'iron90', 'away', 'solace', 'thriller', 'giantwall', 'oldgoal', 'steady5', 'machine5', 'astreak', 'closer', 'derby2', 'boxing', 'newyear', 'opener', 'youngstar', 'glove', 'assistking', 'present', 'survivor', 'invincible', 'bigsign', 'freebie', 'loanstar', 'academy', 'wonderkid', 'anthem', 'prophecy', 'defgoal', 'gkassist', 'gkgoal', 'freeride', 'thirteen', 'fortress3', 'engine5', 'summit', 'comeback', 'youngest', 'g5', 'a5', 'tenten', 'min1000', 'min2500', 'starter25', 'true9', 'monthgoal', 'halfmvp', 'renew', 'topwage', 'benchwarm']
    pg.evaluate("""(types)=>{const k=Object.keys(localStorage).find(x=>x.startsWith('yagobi.cards.'));const S=JSON.parse(localStorage.getItem(k));const src=S.list.filter(c=>c.st&&c.st.length===6);
      types.forEach((t,i)=>{const c=JSON.parse(JSON.stringify(src[i%src.length]));c.k='demo|'+t;c.t=t;c.note='미리보기';c.ovr=62+(i*7)%30;c.shiny=i%19===0?1:0;c.ed1=false;c.stage=t==='future'?2:undefined;c.ser='';S.list.push(c);S.seen[c.k]=1});
      S.list=S.list.filter(c=>c.k.startsWith('demo|'));localStorage.setItem(k,JSON.stringify(S));}""",types)
    cur['d']=copy.deepcopy(cur['d']); cur['d']['version']+=1; pg.wait_for_timeout(4500); clean(pg)
    pg.evaluate("document.querySelector('.sub[data-view=cards]').click()"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-cdtab=special]').click()"); pg.wait_for_timeout(400)
    for _ in range(3):
        if pg.locator(".cd-more").count(): pg.evaluate("document.querySelector(\".cd-more\").click()"); pg.wait_for_timeout(400)
    print('cards shown', pg.locator('.cd-grid .ycard').count(), 'art missing', pg.evaluate("[...document.querySelectorAll('.cd-grid .ycard')].filter(c=>!c.querySelector('.yc-art') || !c.querySelector('.yc-art').children.length).map(c=>c.className).length"))
    pg.set_viewport_size({'width':1700,'height':1200})
    pg.locator('.cd-grid').screenshot(path=O+'06_카드_전체종류_그림.png')
    pg.evaluate("document.querySelector('[data-cdtab=dex]').click()"); pg.wait_for_timeout(400)
    pg.screenshot(path=O+'07_카드도감.png', full_page=True)
    pg.set_viewport_size({'width':1440,'height':950})
    pg.evaluate("document.querySelector('.sub[data-view=predict]').click()"); pg.wait_for_timeout(2500)
    if pg.locator('.ptable').count(): pg.locator('.ptable').locator('xpath=ancestor::div[contains(@class,"card")][1]').screenshot(path=O+'03_순위별_확률표.png')
    print('ptable', pg.locator('.ptable tr').count())
    print('errs', errs)
    b.close()
