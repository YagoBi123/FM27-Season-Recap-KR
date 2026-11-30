import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
cur={'d':copy.deepcopy(base)}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
sq=[p for p in base['squad'] if p['apps']>0][:11]
# first read: three players have apps but no rating yet (the bug's trigger)
d0=copy.deepcopy(base)
for p in d0['squad']:
    if p['name'] in [x['name'] for x in sq[:3]]: p['rating']=0
cur['d']=d0
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':950}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500)
    # plant an old wrong card + old wrong perf rating
    pg.evaluate("""()=>{var k=Object.keys(localStorage).find(k=>k.startsWith('yagobi.cards.'));var S=JSON.parse(localStorage.getItem(k));delete S.fix592;
      S.list.push({k:'pfX',t:'perfect',n:'X',club:S.list[0].club,sea:S.list[0].sea,ovr:80,st:[],note:'원정 A 1-0 · 평점 10.0'});
      S.list.push({k:'ifX',t:'inform',n:'X',club:S.list[0].club,sea:S.list[0].sea,ovr:80,st:[],note:'원정 A 3-0 · 2골 · 평점 10.0'});S.packs=['pfX'];localStorage.setItem(k,JSON.stringify(S));}""")
    d=copy.deepcopy(d0); d['version']+=1; d['gameDate']='2028-12-30'
    d['recent']=[{'date':'2028-12-30','comp':'프리미어 리그','opp':'풀럼','home':True,'league':True,'res':'W','gf':1,'ga':0}]+d['recent']
    by={x['name']:x for x in d['squad']}
    for x in sq:
        q=by[x['name']]; q['apps']+=1; q['minutes']+=90
        if q['rating']==0: q['rating']=6.2   # average appears only now
    cur['d']=d; pg.wait_for_timeout(5000)
    r=pg.evaluate("""()=>{var k=Object.keys(localStorage).find(k=>k.startsWith('yagobi.cards.'));var S=JSON.parse(localStorage.getItem(k));
      var pk=Object.keys(localStorage).find(k=>k.startsWith('yagobi.perf'));var P=JSON.parse(localStorage.getItem(pk));
      return {perfect:S.list.filter(c=>c.t==='perfect').length, informX:S.list.filter(c=>c.k==='ifX').length, packs:S.packs.indexOf('pfX'), fix:S.fix592, g0:P.games[0].ps.map(x=>x.r)}}""")
    print(r); print('ERR',errs)
