"""포메이션 이중 점검 (jacob 12-05: "포메이션관련된애들은 항상 버그가있어서 매번 더블체크"):
12가지 대형(3백·5백·다이아몬드·4-2-4 등), 결장 선수, 10명·8명·라인업 없음으로 모든 화면을 열어
페이지 오류, 선수 점 겹침, 경기장 밖으로 나감을 셉니다. 연습용 서버(27027)가 떠 있어야 해요.
쓰는 법: python3 dev/checks/formcheck.py   (<< 표시 = 확인 필요; 덱 카드 out=1 은 확대 카드 바깥 틀이라 정상)"""
import json, glob, sys, copy
from playwright.sync_api import sync_playwright
base = json.load(open('/home/claude/work/livetest/live.json'))
names = [p['name'] for p in base['squad']]
def mk(spec):  # spec list of (pos,line)
    return [{'name': names[i], 'id': 1000+i, 'pos': p, 'line': l, 'index': i} for i,(p,l) in enumerate(spec)]
GK=[('GK',0)]
C = {
 '4-2-3-1': (base['formation'], base['lineup']),
 '3-5-2': ('3-5-2', mk(GK+[('CB',1)]*3+[('RWB',2),('CDM',2),('LWB',2),('CM',3),('CM',3),('ST',5),('ST',5)])),
 '5-3-2': ('5-3-2 WB', mk(GK+[('RWB',2),('CB',1),('CB',1),('CB',1),('LWB',2),('CM',3),('CM',3),('CM',3),('ST',5),('ST',5)])),
 '3-4-3': ('3-4-3', mk(GK+[('CB',1)]*3+[('RM',3),('CM',3),('CM',3),('LM',3),('RW',4),('ST',5),('LW',4)])),
 '4-4-2 diamond': ('4-4-2 Diamond Narrow', mk(GK+[('RB',1),('CB',1),('CB',1),('LB',1),('CDM',2),('CM',3),('CM',3),('CAM',4),('ST',5),('ST',5)])),
 '4-1-4-1': ('4-1-4-1 DM Wide', mk(GK+[('RB',1),('CB',1),('CB',1),('LB',1),('CDM',2),('RM',3),('CM',3),('CM',3),('LM',3),('ST',5)])),
 '4-2-4 odd': ('4-2-4', mk(GK+[('RB',1),('CB',1),('CB',1),('LB',1),('CM',3),('CM',3),('RW',4),('ST',5),('ST',5),('LW',4)])),
 '5-4-1': ('5-4-1', mk(GK+[('RWB',2),('CB',1),('CB',1),('CB',1),('LWB',2),('RM',3),('CM',3),('CM',3),('LM',3),('ST',5)])),
 '10 men': (base['formation'], base['lineup'][:7]+base['lineup'][8:]),
 'missing/injured': (base['formation'], [dict(x, name='Unknown Injured %d'%i) if i in (3,9) else x for i,x in enumerate(base['lineup'])]),
 '8 only': (base['formation'], base['lineup'][:8]),
 'no lineup': (None, []),
}
exe = glob.glob('/opt/pw-browsers/chromium*/chrome-linux*/chrome')[0]
out = []
CHK = """() => { var r=[]; document.querySelectorAll('.pitch, .mc-pitch, [class*=pitch]').forEach(function(pe){ if(!pe.offsetParent) return; var pr=pe.getBoundingClientRect(); if(pr.width<60) return;
  var pp=[...pe.querySelectorAll('.pp, [class*=dot], [data-pid]')].filter(e=>e.offsetParent&&e.parentElement.closest('.pitch,.mc-pitch,[class*=pitch]')===pe||e.offsetParent&&pe.contains(e));
  pp=pp.filter(e=>!pp.some(o=>o!==e&&o.contains(e)));
  var bs=pp.map(e=>e.getBoundingClientRect()), ov=0, outb=0;
  bs.forEach((b,i)=>{ if(b.left<pr.left-4||b.right>pr.right+4||b.top<pr.top-4||b.bottom>pr.bottom+4) outb++; for(var j=i+1;j<bs.length;j++){var c=bs[j]; var ix=Math.min(b.right,c.right)-Math.max(b.left,c.left), iy=Math.min(b.bottom,c.bottom)-Math.max(b.top,c.top); if(ix>Math.min(b.width,c.width)*0.5&&iy>Math.min(b.height,c.height)*0.5) ov++;}});
  var lab=(pe.closest('.card')||pe.parentElement).querySelector('h3 small, h3'); r.push({cls:pe.className.slice(0,30),n:pp.length,ov:ov,out:outb,lab:lab?lab.textContent.slice(0,60):''}); }); return r; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=exe)
    for name,(fm,lu) in C.items():
        d = copy.deepcopy(base); d['formation']=fm; d['lineup']=lu
        if d.get('liveMatch'): d['liveMatch']['formation']=fm
        pg = b.new_page(viewport={'width':1600,'height':1000})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
        pg.route('**/api/live*', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(d)))
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
        views = pg.evaluate("[...document.querySelectorAll('#subs .sub[data-view]')].map(x=>x.getAttribute('data-view'))")
        res={}
        for v in views:
            try:
                pg.evaluate("v=>{var e=[...document.querySelectorAll('[data-view='+v+']')].find(x=>x.offsetParent)||document.querySelector('[data-view='+v+']'); e&&e.click()}", v); pg.wait_for_timeout(450)
                for btn in ['best','main']:
                    pg.evaluate("m=>{var e=document.querySelector('#pitchMode [data-m='+m+']'); e&&e.offsetParent&&e.click()}", btn); pg.wait_for_timeout(250)
                    r = pg.evaluate(CHK)
                    if r: res[v+':'+btn]=r
            except Exception as e: errs.append('nav '+v+' '+str(e)[:80])
        out.append((name, errs, res)); pg.close()
    b.close()
for name, errs, res in out:
    print('==', name, 'errors:', len(errs), errs[:3])
    for k,r in res.items():
        for x in r:
            flag = ' <<' if x['ov'] or x['out'] else ''
            print('  ', k, x['cls'], 'n=%d ov=%d out=%d'%(x['n'],x['ov'],x['out']), '|', x['lab'].replace('\n',' '), flag)
