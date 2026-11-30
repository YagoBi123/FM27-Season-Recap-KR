from playwright.sync_api import sync_playwright
import json, copy
base=json.load(open('live.json'))
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]; ctx=b.new_context(viewport={'width':1600,'height':1000}, accept_downloads=True); pg=ctx.new_page()
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and '404' not in m.text and errs.append(m.text))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    pg.fill('form[data-noteform=quick] input[type=text]','1월에 센터백 영입하기'); pg.press('form[data-noteform=quick] input[type=text]','Enter'); pg.wait_for_timeout(300)
    print('now notes', pg.inner_text('.notes.compact')[:80].replace('\n',' | '))
    d=copy.deepcopy(base); d['version']+=1
    g=dict(d['recent'][0]); g.update({'date':'2028-11-02','opp':'브렌트퍼드','gf':4,'ga':0,'res':'W','home':True}); d['recent'].insert(0,g)
    d['status']['position']=2; d['status']['winRun']=3; d['gameDate']='2028-11-02'
    json.dump(d,open('live.json','w'),ensure_ascii=False); pg.wait_for_timeout(4200)
    for c in pg.query_selector_all('.celebrate'):
        try: c.click(); pg.wait_for_timeout(400)
        except Exception: pass
    pg.click('.sub[data-view=diary]'); pg.wait_for_timeout(400)
    pg.fill('form[data-noteform=full] input[type=text]','다음 시즌 목표: 유럽대항전'); pg.fill('form[data-noteform=full] input[type=date]','2028-11-01'); pg.press('form[data-noteform=full] input[type=text]','Enter'); pg.wait_for_timeout(300)
    pg.fill('form[data-diaryform] input[type=text]','주장이 부상. 플랜 B가 필요해'); pg.press('form[data-diaryform] input[type=text]','Enter'); pg.wait_for_timeout(300)
    pg.click('#view-diary .note [data-nact=done]'); pg.wait_for_timeout(300)
    pg.screenshot(path='diary.png',full_page=True)
    with pg.expect_download() as dl: pg.click('#diaryText')
    dl.value.save_as('diary.txt')
    pg.click('[data-dkind=transfer]'); pg.wait_for_timeout(200); print('transfer filter', len(pg.query_selector_all('.dy-e')))
    pg.click('.sub[data-view=now]'); pg.wait_for_timeout(300); pg.query_selector('.scout').screenshot(path='scout.png')
    json.dump(base,open('live.json','w'),ensure_ascii=False)
    print(errs); b.close()
