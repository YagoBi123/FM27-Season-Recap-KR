"""10명 점검: 실제 FM 코드 12대형에서 선수 1명씩 빼고(빨간 카드 등) 남은 선수가 안 움직이는지, 빈자리가 뺀 선수 자리에 나오는지 봐요. 연습용 서버 27027 필요."""
import json, glob, copy, sys
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from form_fixtures import F
from playwright.sync_api import sync_playwright
base = json.load(open('/home/claude/work/livetest/live.json')); names=[p['name'] for p in base['squad']]
exe = glob.glob('/opt/pw-browsers/chromium*/chrome-linux*/chrome')[0]
JS = """()=>{var c=document.querySelector('#view-squad .pitch-card'); var pr=c.querySelector('.pitch').getBoundingClientRect(); return [c.querySelector('h3 small').textContent, [...c.querySelectorAll('.pitch .pp')].map(e=>{var b=e.getBoundingClientRect(); return [e.getAttribute('data-pid')||'EMPTY:'+((e.querySelector('b')||{}).textContent), Math.round((b.left+b.width/2-pr.left)/pr.width*100), Math.round((b.top+b.height/2-pr.top)/pr.height*100)]})]}"""
bad=0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=exe)
    for fname, spec in F.items():
        lu=[{'name':names[i],'id':1000+i,'pos':pos,'line':ln,'index':sd} for i,(pos,ln,sd) in enumerate(spec)]
        ctx=b.new_context(viewport={'width':1600,'height':1000}); ctx.add_init_script("try{localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.pitchcards','off')}catch(e){}")
        def load(lineup):
            d=copy.deepcopy(base); d['formation']=fname.replace('BHM ',''); d['lineup']=lineup
            pg=ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:100]))
            pg.route('**/api/live*', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(d)))
            pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2000)
            pg.evaluate("()=>document.querySelector('#subs .sub[data-view=squad]').click()"); pg.wait_for_timeout(600)
            pg.evaluate("()=>{var e=document.querySelector('#pitchMode [data-m=main]'); e&&e.click()}"); pg.wait_for_timeout(400)
            r=pg.evaluate(JS); pg.close(); return r, errs
        (lab, full), e0 = load(lu)
        pos={n:(x,y) for n,x,y in full}
        for k in range(1,11):
            (lab2, part), e = load(lu[:k]+lu[k+1:])
            pm={n:(x,y) for n,x,y in part}
            moved=[n for n in pm if not n.startswith('EMPTY') and n in pos and (abs(pm[n][0]-pos[n][0])>2 or abs(pm[n][1]-pos[n][1])>2)]
            empt=[(n,xy) for n,xy in pm.items() if n.startswith('EMPTY')]
            hole=pos.get(lu[k]['name']) or pos.get(lu[k]['name'].rstrip('´`\'" '))
            ok = len(part)==11 and not moved and len(empt)==1 and hole and abs(empt[0][1][0]-hole[0])<=2 and abs(empt[0][1][1]-hole[1])<=2 and lab2==lab and not e
            if not ok: bad+=1; print('BAD', fname, 'minus', spec[k][0], 'n=%d moved=%s empty=%s hole=%s lab=%s/%s err=%s'%(len(part),moved,empt,hole,lab,lab2,e[:1]))
        print('ok' if not e0 else 'ERR', fname, '|', lab)
        ctx.close()
    b.close()
print('bad', bad)
