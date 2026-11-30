import json,copy
from playwright.sync_api import sync_playwright
O='/home/claude/out/v5.2_미리보기/'
base=json.load(open('live.json'))
def put(x): json.dump(x,open('live.json','w'),ensure_ascii=False)
d=copy.deepcopy(base); d['version']+=100; d['gameDate']='2028-08-31'; d['liveMatch']=None
d['next'][0]=dict(d['next'][0], opp='토트넘', date='2028-09-03', home=True)
d['market']['arrivals'].append({'player':'Jonas Weber','club':'도르트문트','fee':'£18M','amount':18000000.0,'date':'2028-08-30','loan':False,'free':False})
put(d)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':1000}, device_scale_factor=1.5); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(4000)
    for i in range(30):
        n=pg.locator('.celebrate .cb-x').count()+pg.locator('.ik-x').count()
        if not n: break
        pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.ik-x').forEach(x=>x.click())"); pg.wait_for_timeout(450)
    print('deadline', pg.locator('.dlcard').count(), 'bigmatch', pg.locator('.bmcard').count(), 'pg', pg.locator('.pgcard').count())
    if pg.locator('.dlcard').count(): pg.locator('.dlcard').screenshot(path=O+'1_데드라인데이.png')
    if pg.locator('.bmcard').count(): pg.locator('.bmcard').screenshot(path=O+'2_빅매치특집.png')
    if pg.locator('.pgcard').count(): pg.locator('.pgcard').screenshot(path=O+'3_해설진예측게임_경기전.png')
    # the match is played: result arrives, new week
    d2=copy.deepcopy(d); d2['version']+=1; d2['gameDate']='2028-09-08'
    d2['recent'].insert(0,{'date':'2028-09-03','comp':'프리미어 리그','opp':'토트넘','home':True,'league':True,'res':'W','gf':4,'ga':1,'logo':5})
    d2['next'][0]=dict(base['next'][0])
    put(d2); pg.wait_for_timeout(4500)
    for i in range(30):
        n=pg.locator('.celebrate .cb-x').count()+pg.locator('.ik-x').count()
        if not n: break
        pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.ik-x').forEach(x=>x.click())"); pg.wait_for_timeout(450)
    pg.click('.sub[data-view=now]'); pg.wait_for_timeout(500)
    if pg.locator('.pgcard').count(): pg.locator('.pgcard').screenshot(path=O+'4_해설진예측게임_결과.png')
    print('pg last', pg.locator('.pg-last').count())
    pg.click('.sub[data-view=story]'); pg.wait_for_timeout(600)
    print('feed', pg.locator('.sns-post').count(), 'album', pg.locator('.al-photo').count())
    pg.click('[data-mpost=troll]'); pg.wait_for_timeout(600)
    print('feed after post', pg.locator('.sns-post').count())
    pg.locator('.snscard').screenshot(path=O+'5_SNS타임라인_감독글.png')
    if pg.locator('.albumcard').count(): pg.locator('.albumcard').screenshot(path=O+'6_시즌앨범.png')
    pg.click('.sub[data-view=diary]'); pg.wait_for_timeout(500)
    print('weekdiary', '감독 일기' in pg.inner_text('#view-diary'))
    pg.click('.sub[data-view=predict]'); pg.wait_for_timeout(600)
    if pg.locator('.ptcard').count(): pg.locator('.ptcard').screenshot(path=O+'7_예측순위변화.png')
    # season end: museum
    d3=copy.deepcopy(d2); d3['version']+=1; d3['seasonComplete']=True
    put(d3); pg.wait_for_timeout(4500)
    for i in range(30):
        n=pg.locator('.celebrate .cb-x').count()+pg.locator('.ik-x').count()
        if not n: break
        pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.ik-x').forEach(x=>x.click())"); pg.wait_for_timeout(450)
    pg.click('.sub[data-view=trophy]'); pg.wait_for_timeout(700)
    print('museum', pg.locator('.mu-xi').count())
    if pg.locator('.museum').count(): pg.locator('.museum').screenshot(path=O+'8_클럽박물관.png')
    print(errs); b.close()
put(base)
