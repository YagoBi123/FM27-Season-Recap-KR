import json, glob, copy, sys
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from form_fixtures import F
from playwright.sync_api import sync_playwright
base = json.load(open('/home/claude/work/livetest/live.json')); names=[p['name'] for p in base['squad']]
exe = glob.glob('/opt/pw-browsers/chromium*/chrome-linux*/chrome')[0]
mk=lambda spec:[{'name':names[i],'id':1000+i,'pos':pos,'line':ln,'index':sd} for i,(pos,ln,sd) in enumerate(spec)]
full=mk(F['4-4-2']); moved=copy.deepcopy(full[:10]); moved[5].update(pos='AML',line=4)
nogk=full[1:]
def view(ctx,d,mode):
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:90]))
    pg.route('**/api/live*', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(d)))
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2000)
    pg.evaluate("()=>document.querySelector('#subs .sub[data-view=squad]').click()"); pg.wait_for_timeout(600)
    pg.evaluate("m=>{var e=document.querySelector('#pitchMode [data-m='+m+']'); e&&e.click()}",mode); pg.wait_for_timeout(400)
    r=pg.evaluate("()=>{var c=document.querySelector('#view-squad .pitch-card'); return [c.querySelector('h3').textContent, c.querySelectorAll('.pitch .pp').length, c.querySelectorAll('.pitch .pp.empty').length, [...c.querySelectorAll('.pitch .pp em, .pitch .pp.empty b')].map(e=>e.textContent).join(' ')]}")
    dk=None
    pg.evaluate("()=>document.querySelector('#subs .sub[data-view=deck]').click()"); pg.wait_for_timeout(800)
    dk=pg.evaluate("()=>{var p=document.querySelector('.dk-pitch'); return p?p.querySelectorAll('.pp').length:-1}")
    pg.close(); return r+[dk,errs]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe)
    for tag,lu,hist in [('moved+missing, history',moved,True),('10 no GK, no history',nogk,False),('10 moved, no history',moved,False)]:
        ctx=b.new_context(viewport={'width':1600,'height':1000}); ctx.add_init_script("try{localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.pitchcards','off')}catch(e){}")
        d=copy.deepcopy(base); d['formation']='4-4-2'
        if hist: d['lineup']=full; view(ctx,d,'main')
        d['lineup']=lu
        for m in ['main','best']: print(tag, m, view(ctx,d,m))
        ctx.close()
    b.close()
