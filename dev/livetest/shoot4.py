from playwright.sync_api import sync_playwright
import json, copy
base=json.load(open('live.json'))
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    ctx=b.new_context(viewport={'width':1600,'height':1000}, accept_downloads=True); pg=ctx.new_page()
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and '404' not in m.text and errs.append(m.text))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    d=copy.deepcopy(base)
    for k in range(3):
        d=copy.deepcopy(d); d['version']+=1
        g=dict(d['recent'][0]); g.update({'date':'2028-11-0%d'%(2+k*3),'opp':['브렌트퍼드','풀럼','첼시'][k],'gf':[2,0,1][k],'ga':[0,2,1][k],'res':'WLD'[k]}); d['recent'].insert(0,g)
        s=d['status']; s['played']+=1
        for r in d['table']:
            if r.get('mine'): r['played']+=1; r['points']+=[3,0,1][k]
            elif r['pos']<=6: r['played']+=1; r['points']+=[1,3,1][k]
        s['points']+= [3,0,1][k]
        json.dump(d,open('live.json','w'),ensure_ascii=False); pg.wait_for_timeout(4200)
        for c in pg.query_selector_all('.celebrate'): 
            try: c.click(); pg.wait_for_timeout(450)
            except Exception: pass
    pg.click('.sub[data-view=predict]'); pg.wait_for_timeout(500); pg.screenshot(path='v11_predict.png',full_page=True)
    pg.click('.sub[data-view=ach]'); pg.wait_for_timeout(500); pg.screenshot(path='v11_ach3.png',full_page=True)
    pg.click('.sub[data-view=story]'); pg.wait_for_timeout(500)
    with pg.expect_download() as dl: pg.click('#shareCard')
    dl.value.save_as('share.png'); print('saved', dl.value.suggested_filename)
    pg.click('#soundBtn'); print('sound', pg.inner_text('#soundBtn'))
    json.dump(base,open('live.json','w'),ensure_ascii=False)
    print(errs); b.close()
