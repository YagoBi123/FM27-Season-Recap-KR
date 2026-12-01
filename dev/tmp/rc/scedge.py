# Scouting with thin data: no shortlist, an empty one, players with almost nothing, no squad, no lineup.
import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
def v_none(d): d.pop('scouting',None)
def v_empty(d): d['scouting']=[]
def v_bare(d): d['scouting']=[{'name':'Only Name'},{'name':None},{'name':'No Attrs','pos':'ST (C)','age':0,'rating':0},{'name':'Odd','pos':'???','attrs':{},'valueMax':None,'contract':'bad-date','wage':None}]
def v_nosquad(d): d['squad']=[]; d.pop('lineup',None); d.pop('formation',None)
def v_one(d): d['scouting']=d['scouting'][:1]
def v_many(d): d['scouting']=[dict(p,name=p['name']+' '+str(i),id=(p.get('id') or 0)*100+i) for i in range(3) for p in d['scouting']]
with sync_playwright() as p:
    b=p.chromium.launch()
    for nm,f in [('none',v_none),('empty',v_empty),('bare',v_bare),('nosquad',v_nosquad),('one',v_one),('many',v_many)]:
        d=copy.deepcopy(base); f(d)
        def serve(route,req=None,d=d):
            if '/api/version' in route.request.url: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':d['version'],'report':True}))
            return route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
        pg=b.new_page(viewport={'width':1440,'height':950}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.on('console',lambda m: m.type=='error' and '404' not in m.text and errs.append(m.text[:200]))
        pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
        pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','5.12.0')}catch(e){}")
        pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})"); pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
        kill="document.querySelectorAll('.celebrate,.tw-ov:not(.sc-ov),.wn-ov,.toast').forEach(x=>x.remove())"
        pg.evaluate(kill); pg.keyboard.press('Escape'); pg.keyboard.press('s'); pg.wait_for_timeout(500); fails=[]
        for t in ['rank','kw','cmp','board']:
            if pg.locator('[data-sctab="%s"]'%t).count(): pg.click('[data-sctab="%s"]'%t); pg.wait_for_timeout(300)
            tx=pg.inner_text('#view-scout')
            if '그리지 못' in tx or 'undefined' in tx or 'NaN' in tx or '[object' in tx: fails.append(t)
        if pg.locator('[data-sctab="rank"]').count():
            pg.click('[data-sctab="rank"]')
            for i in range(min(3,pg.locator('.sc-slot').count())): pg.locator('.sc-slot').nth(i).click(); pg.wait_for_timeout(150)
            if pg.locator('.sc-row').count():
                pg.locator('.sc-row').first.click(); pg.wait_for_timeout(300); tx=pg.inner_text('body')
                if 'undefined' in tx or 'NaN' in tx: fails.append('popup')
                pg.keyboard.press('Escape')
        pg.keyboard.press('y'); pg.wait_for_timeout(300)
        if pg.locator('[data-ytab="report"]').count():
            pg.click('[data-ytab="report"]'); pg.wait_for_timeout(300)
            if '그리지 못' in pg.inner_text('#view-youth'): fails.append('yreport')
        print(nm,'fails',fails,'errs',errs[:3]); pg.close()
