import json, copy, sys
from playwright.sync_api import sync_playwright
base=json.load(open('/home/claude/work/livetest/live.json'))
cur={'d':copy.deepcopy(base)}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
opps=['풀럼','첼시','번리','에버턴','본머스','토트넘']
def play(i, res, gf, ga, perf):
    d=copy.deepcopy(cur['d']); d['version']+=1
    date='2028-11-%02d'%(1+i*4)
    d['gameDate']=date
    d['recent']=[{'date':date,'comp':'프리미어 리그','opp':opps[i%len(opps)],'home':i%2==0,'league':True,'res':res,'gf':gf,'ga':ga}]+d['recent']
    s=d['status']; s['played']+=1; s['won']+= res=='W'; s['drawn']+=res=='D'; s['lost']+=res=='L'; s['goalsFor']+=gf; s['goalsAgainst']+=ga
    s['form']=(s['form']+res)[-6:]; s['winRun']= (s.get('winRun',0)+1) if res=='W' else 0
    byn={p['name']:p for p in d['squad']}
    for name,(g,a,m,r) in perf.items():
        p=byn[name]; old=p['apps']; p['rating']=round((p['rating']*old + r)/(old+1),2); p['apps']=old+1; p['goals']+=g; p['assists']+=a; p['minutes']+=m
    cur['d']=d
names=[p['name'] for p in base['squad'] if p['apps']>0]
print(len(names), names[:12])
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':950}, device_scale_factor=1.3); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' else None)
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(4000)
    pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card').forEach(x=>x.remove())")
    print('cards after first', pg.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('yagobi.cards.')))||'{}').list?.length"))
    n=names
    # match 1: hat-trick + gna
    play(0,'W',4,0,{n[2]:(3,0,90,8.9),n[3]:(1,1,90,8.0),n[4]:(0,2,90,7.6),n[5]:(0,0,90,7.0),n[6]:(0,0,90,7.2),n[7]:(0,0,90,7.1),n[8]:(0,0,25,6.8),n[9]:(0,0,90,7.0),n[10]:(0,0,90,6.9),n[11]:(0,0,90,7.3),n[0]:(0,0,90,7.0)})
    pg.wait_for_timeout(5000)
    print('popups', pg.locator('.celebrate').count(), 'fvpop', pg.locator('.fv-pop').count())
    pg.screenshot(path='/tmp/ct_match.png')
    if pg.locator('.fv-pop .fv-opt').count():
        pg.locator('.fv-pop .fv-opt').first.click(); pg.wait_for_timeout(600)
        pg.locator('.matchres .mrcard').screenshot(path='/tmp/ct_matchvote.png')
    # close match popup → pack
    for i in range(6):
        if pg.locator('.packpop').count(): break
        pg.evaluate("document.querySelectorAll('.celebrate:not(.packpop) .cb-x').forEach(x=>x.click())"); pg.wait_for_timeout(500)
    print('pack', pg.locator('.packpop').count(), pg.locator('.packpop .yflip').count())
    if pg.locator('.packpop').count():
        pg.screenshot(path='/tmp/ct_pack0.png')
        pg.locator('.packpop .yflip').first.click(); pg.wait_for_timeout(800)
        pg.click('.pack-all'); pg.wait_for_timeout(2000)
        pg.screenshot(path='/tmp/ct_pack1.png')
        pg.click('.pack-go'); pg.wait_for_timeout(900)
    # more matches: loss with shame, sub goal, teen
    play(1,'L',0,3,{n[2]:(0,0,90,5.5),n[3]:(0,0,90,6.2),n[4]:(0,0,90,6.0),n[0]:(0,0,90,5.7),n[5]:(0,0,90,6.1)})
    pg.wait_for_timeout(5000)
    pg.evaluate("document.querySelectorAll('.celebrate .cb-x').forEach(x=>x.click())"); pg.wait_for_timeout(700)
    pg.evaluate("document.querySelectorAll('.celebrate .cb-x').forEach(x=>x.click())"); pg.wait_for_timeout(700)
    play(2,'W',2,1,{n[6]:(1,0,20,7.4),n[3]:(1,0,90,7.8),n[4]:(0,1,90,7.5),n[5]:(0,0,90,7.0)})
    pg.wait_for_timeout(5000)
    for i in range(4): pg.evaluate("document.querySelectorAll('.celebrate .cb-x').forEach(x=>x.click())"); pg.wait_for_timeout(600)
    pg.evaluate("document.querySelector('.sub[data-view=cards]').click()"); pg.wait_for_timeout(600)
    pg.screenshot(path='/tmp/ct_album.png', full_page=False)
    for t in ['special','players','dex']:
        pg.evaluate("t=>document.querySelector('[data-cdtab='+t+']').click()",t); pg.wait_for_timeout(500)
        pg.screenshot(path='/tmp/ct_%s.png'%t, full_page=False)
    pg.evaluate("document.querySelector('[data-cdtab=special]').click()"); pg.wait_for_timeout(400)
    pg.locator('.cd-grid .ycard').first.click(); pg.wait_for_timeout(500)
    pg.screenshot(path='/tmp/ct_detail.png'); pg.keyboard.press('Escape')
    for i in range(4): pg.evaluate("document.querySelectorAll('.celebrate .cb-x').forEach(x=>x.click())"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('.sub[data-view=fans]').click()"); pg.wait_for_timeout(600)
    pg.screenshot(path='/tmp/ct_fans.png')
    # vote all open
    for i in range(6):
        if not pg.locator('#view-fans .fv-opt').count(): break
        pg.evaluate("document.querySelector('#view-fans .fv-opt').click()"); pg.wait_for_timeout(500)
    pg.wait_for_timeout(1800)
    pg.screenshot(path='/tmp/ct_fans2.png', full_page=True)
    st=pg.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('yagobi.fanvote.'))))")
    print('vote st', st['st'], 'mom', len(st['mom']), 'polls', len(st['poll']), 'potm', len(st['potm']))
    S=pg.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('yagobi.cards.'))))")
    from collections import Counter
    print('cards', len(S['list']), Counter(c['t'] for c in S['list']))
    pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.tw-x,.cb-x').forEach(x=>x.click());(document.getElementById('toasts')||{}).innerHTML=''")
    pg.set_viewport_size({'width':1840,'height':1300}); pg.keyboard.press('3'); pg.wait_for_timeout(900)
    pg.evaluate("(document.getElementById('toasts')||{}).innerHTML=''")
    print('pcards', pg.locator('#view-squad .pp.pcard').count(), 'plain', pg.locator('#view-squad .pitch .pp:not(.pcard)').count())
    print(pg.evaluate("(()=>{var z=document.querySelector('.pc-zoom'),c=z.querySelector('.ycard');return [getComputedStyle(c).height,getComputedStyle(c).width,getComputedStyle(c).zoom,c.className,getComputedStyle(z).zoom,getComputedStyle(z).display,c.getBoundingClientRect().width,c.getBoundingClientRect().height,getComputedStyle(z.parentNode).width,document.querySelector('.pitch').className,getComputedStyle(document.querySelector('.prow.xy')).height]})()"))
    pg.locator('#view-squad .pitch-card').screenshot(path='/tmp/rc/pitchcards.png')
    pg.click('#view-squad .pp.pcard'); pg.wait_for_timeout(500); print('drawer', pg.evaluate("!document.getElementById('drawer').hidden")); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('drawer').hidden=true")
    pg.click('#pitchCards'); pg.wait_for_timeout(500); print('off ->', pg.locator('#view-squad .pp.pcard').count()); pg.click('#pitchCards'); pg.wait_for_timeout(400)
    pg.click('#pitchMode [data-m=main]'); pg.wait_for_timeout(500); pg.locator('#view-squad .pitch-card').screenshot(path='/tmp/rc/pitchcards_main.png')
    print('ERR', errs)
    b.close()
