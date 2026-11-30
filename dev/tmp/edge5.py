import json
from playwright.sync_api import sync_playwright
base=json.load(open('live_v52.json'))
cases={'empty_youth':dict(base,youth={}),'no_youth':{k:v for k,v in base.items() if k!='youth'},
 'bare_players':dict(base,youth={'players':[{'name':'X','age':17,'ovr':50,'score':60,'grade':'C','group':'ST','path':'develop','reason':'young'}],'cohorts':[{'season':'2028/29','count':1,'inFirstTeam':0,'debuts':0,'growth':0}]}),
 'no_lineup':dict({k:v for k,v in base.items() if k not in ('lineup',)},squad=[])}
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,d in cases.items():
        d=dict(d); d['version']=base['version']+50
        json.dump(d,open('live.json','w'),ensure_ascii=False)
        errs=[]; pg=b.new_page(viewport={'width':1200,'height':900})
        pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and '404' not in m.text and errs.append(m.text))
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2200)
        fails=[]
        for v in ['now','squad','records','ach','youth']:
            pg.click(f'.sub[data-view={v}]'); pg.wait_for_timeout(200)
            if '그리지 못' in pg.inner_text(f'#view-{v}'): fails.append(v)
        if pg.locator('[data-ytab]').count():
            for t in ['room','cards','succ','class','loan','review']:
                pg.click(f'[data-ytab={t}]'); pg.wait_for_timeout(150)
                if '그리지 못' in pg.inner_text('#view-youth'): fails.append('y'+t)
            if pg.locator('#view-youth tr.click').count(): pg.click('#view-youth tr.click >> nth=0'); pg.wait_for_timeout(200)
        print(name,'fails',fails,'errs',errs[:3]); pg.close()
    json.dump(base,open('live.json','w'),ensure_ascii=False)
