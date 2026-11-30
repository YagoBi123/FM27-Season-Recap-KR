import json, copy
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
d=copy.deepcopy(base); sq=[p for p in d['squad'] if p['apps']>0]
d['youth']['captain']=sq[0]['name']; sq[0]['apps']=20; sq[0]['minutes']=1800
d['seasonComplete']=True; d['status']['position']=1; d['status']['played']=20
for p in sq[:6]: p['apps']=20; p['minutes']=1790
cur={'d':d}
def serve(route):
    u=route.request.url
    if '/api/version' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps({'version':cur['d']['version'],'report':True}))
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(cur['d']))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1600,'height':1000}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.route('**/api/live*',serve); pg.route('**/api/version*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(3500)
    # plant perf games: a pair combining 3 times vs a top-6 side, in one-goal cup wins
    n1,n2=sq[3]['name'],sq[4]['name']; top=[t['team'] for t in d['table'] if t['pos']<=6 and not t.get('mine')][0]
    pg.evaluate("""([n1,n2,top])=>{var k=Object.keys(localStorage).find(k=>k.indexOf('yagobi.perf')===0); var P=JSON.parse(localStorage.getItem(k)); P.games=[];
      for(var i=0;i<5;i++) P.games.push({id:'g'+i,date:'2028-09-0'+(i+1),opp:top,res:'W',gf:2,ga:1,home:true,comp:'FA 컵',league:false,multi:false,ps:[{n:n1,g:2,a:0,m:90,r:8},{n:n2,g:0,a:1,m:90,r:7.5}]});
      localStorage.setItem(k,JSON.stringify(P));}""",[n1,n2,top])
    dd=copy.deepcopy(d); dd['version']+=1; cur['d']=dd; pg.wait_for_timeout(5000)
    r=pg.evaluate("""()=>{var k=Object.keys(localStorage).find(k=>k.indexOf('yagobi.cards.')===0); var S=JSON.parse(localStorage.getItem(k)); var c={}; S.list.forEach(x=>{if(/^(captain|duo|bigmatch|clutch|ironman|cupspec|oneclub|champion|bestdeck)$/.test(x.t)) c[x.t]=(c[x.t]||0)+1}); return c}""")
    print(r)
    print(pg.evaluate("""()=>{var k=Object.keys(localStorage).find(k=>k.indexOf('yagobi.cards.')===0); var S=JSON.parse(localStorage.getItem(k)); var pk=Object.keys(localStorage).find(k=>k.indexOf('yagobi.perf')===0); var P=JSON.parse(localStorage.getItem(pk)); return [S.list.filter(x=>x.t==='bigmatch').map(x=>x.n+' '+x.note), P.games.length, P.games.slice(0,2).map(g=>g.id+' '+g.league+' '+g.res+' '+g.gf+'-'+g.ga+' '+JSON.stringify(g.ps.slice(0,2))), Object.keys(localStorage).filter(k=>/diag|log/.test(k))]}"""))
    print(n1,'|',n2,'|',top)
    pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov').forEach(x=>x.remove())"); pg.keyboard.press('Escape'); pg.keyboard.press('k'); pg.wait_for_timeout(900)
    print('syn', pg.evaluate("[...document.querySelectorAll('.dk-syn li.on b')].map(b=>b.textContent)"))
    print('ERR',errs)
