import json
from playwright.sync_api import sync_playwright
full=json.load(open('live_full.json'))
cases={
 'empty_bits': {k:v for k,v in full.items() if k not in ('market','stats','level','missions','paper','news','fans','board','supporters','trophies','extras','squad','records','chart','cupRuns')},
 'nulls': dict(full, market={'arrivals':[],'departures':[]}, stats={'transfers':[]}, squad=[], recent=[], table=[]),
}
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,d in cases.items():
        d=dict(d); d['version']=full['version']+7
        json.dump(d,open('live.json','w'),ensure_ascii=False)
        errs=[]; pg=b.new_page(viewport={'width':1000,'height':800})
        pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and '404' not in m.text and errs.append(m.text))
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2200)
        fails=[]
        for v in ['now','predict','squad','stats','records','market','ach','story']:
            pg.click(f'.sub[data-view={v}]'); pg.wait_for_timeout(300)
            if '그리지 못' in pg.inner_text(f'#view-{v}'): fails.append(v)
        pg.screenshot(path=f'edge_{name}.png',full_page=True)
        print(name, 'errors', errs[:5], 'fails', fails); pg.close()
    json.dump(full,open('live.json','w'),ensure_ascii=False)
    pg=b.new_page(viewport={'width':380,'height':640}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2000)
    pg.click('#miniOn'); pg.wait_for_timeout(500); pg.screenshot(path='edge_mini.png'); print('mini', errs)
    b.close()
