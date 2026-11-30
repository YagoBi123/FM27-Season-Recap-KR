from playwright.sync_api import sync_playwright
import json, copy, shutil
base=json.load(open('live.json'))
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    pg=b.new_page(viewport={'width':1600,'height':1000}); pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and '404' not in m.text and errs.append(m.text))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
    for v in ['predict','ach']:
        pg.click(f'.sub[data-view={v}]'); pg.wait_for_timeout(500); pg.screenshot(path=f'v11_{v}.png',full_page=True)
    # a new match: 5-0 win, position up, one more game played
    d=copy.deepcopy(base); d['version']=base['version']+1
    g=dict(d['recent'][0]); g.update({'date':'2028-11-02','opp':'브렌트퍼드','gf':5,'ga':0,'res':'W','home':True,'league':True}); d['recent'].insert(0,g)
    s=d['status']; s['played']+=1; s['won']+=1; s['points']+=3; s['position']=max(1,s['position']-2); s['goalsFor']+=5
    for r in d['table']:
        if r.get('mine'): r['played']+=1; r['won']+=1; r['points']+=3; r['gf']+=5
    d['gameDate']='2028-11-02'
    json.dump(d,open('live.json','w'),ensure_ascii=False)
    pg.wait_for_timeout(5000)
    pg.screenshot(path='v11_match.png')
    print('cards', [c.inner_text()[:60] for c in pg.query_selector_all('.celebrate')])
    for i in range(4):
        c=pg.query_selector('.celebrate')
        if not c: break
        c.click(); pg.wait_for_timeout(600)
        nx=pg.query_selector('.celebrate')
        if nx: print('next:', nx.inner_text()[:50]); 
    pg.click('.sub[data-view=ach]'); pg.wait_for_timeout(400); pg.screenshot(path='v11_ach2.png',full_page=True)
    json.dump(base,open('live.json','w'),ensure_ascii=False)
    print(errs); b.close()
