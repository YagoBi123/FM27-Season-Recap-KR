# Yagobi speed bench: cold load, live match (1 s ticks), overlay, mini. usage: bench.py [label] [secs]
import json, subprocess, sys, shutil, time, statistics as S
from playwright.sync_api import sync_playwright
LBL=sys.argv[1] if len(sys.argv)>1 else 'run'; SECS=int(sys.argv[2]) if len(sys.argv)>2 else 30
shutil.copy('/tmp/live_keep.json','/home/claude/work/livetest/live.json')
subprocess.run(['python3','/tmp/rc/mkmatch.py','live'],capture_output=True)
st={'ver':9000,'min':1,'hs':0,'xh':0.0,'sh':0}
def hx(route):
    rr=route.fetch(); d=rr.json(); d['version']=st['ver']
    m=(d.get('liveMatch') or {}).get('match') if not route.request.url.endswith('/api/version') else None
    if m:
        m['hs']=str(st['hs']); m['as']='0'; m['time']="%d'"%st['min']; m['overview']='False'; m['playing']='True'; m['highlight']='True'
        m['hStats'].update({'ExpectedGoals':st['xh'],'TotalShots':st['sh']})
    route.fulfill(response=rr, body=json.dumps(d))
def metrics(cdp): return {m['name']:m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}
INIT="try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.coach',JSON.stringify({tone:'calm',freq:'often'}))}catch(e){}"
OBS="""window.__mut=0;document.addEventListener('DOMContentLoaded',function(){new MutationObserver(function(l){l.forEach(function(r){window.__mut+=r.addedNodes.length})}).observe(document.body,{childList:true,subtree:true})});"""
out={}
with sync_playwright() as p:
    b=p.chromium.launch()
    # 1 cold load x5
    loads=[];scr=[];heap=[];nodes=[]
    for i in range(5):
        ctx=b.new_context(viewport={'width':1920,'height':1080}); pg=ctx.new_page(); pg.add_init_script(INIT)
        pg.route('**/api/live',hx); pg.route('**/api/version',hx)
        cdp=ctx.new_cdp_session(pg); cdp.send('Performance.enable')
        t0=time.time(); pg.goto('http://127.0.0.1:27027/'); pg.wait_for_selector('#view-now .card',state='attached',timeout=30000); loads.append((time.time()-t0)*1000)
        pg.wait_for_timeout(1500); m=metrics(cdp); scr.append(m['ScriptDuration']*1000); heap.append(m['JSHeapUsedSize']/1e6); nodes.append(m['Nodes']); ctx.close()
    out['load_ms']=round(S.median(loads)); out['load_script_ms']=round(S.median(scr)); out['heap_mb_after_load']=round(S.median(heap),1); out['dom_nodes']=int(S.median(nodes))
    # 2 live: main window on 'game' view + 'now' view, overlay, mini
    for name,url,view in [('live_now','/',None),('live_game','/','game'),('overlay','/?overlay=1',None),('mini','/?mini=1',None)]:
        ctx=b.new_context(viewport={'width':1920,'height':1080} if name.startswith('live') else {'width':520,'height':300}); pg=ctx.new_page(); pg.add_init_script(INIT); pg.add_init_script(OBS)
        errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:150]))
        pg.route('**/api/live',hx); pg.route('**/api/version',hx); cdp=ctx.new_cdp_session(pg); cdp.send('Performance.enable')
        pg.goto('http://127.0.0.1:27027'+url); pg.wait_for_timeout(3000)
        if view: pg.evaluate("v=>{var b=document.querySelector('[data-view=\"'+v+'\"]'); if(b) b.click()}",view); pg.wait_for_timeout(1500)
        m0=metrics(cdp); mu0=pg.evaluate('window.__mut'); t0=time.time()
        for s in range(SECS):
            st['ver']+=1; st['min']=min(90,st['min']+1); st['xh']=round(st['xh']+0.03,2)
            if s%10==5: st['sh']+=1
            if s==SECS//2: st['hs']+=1
            pg.wait_for_timeout(1000)
        el=time.time()-t0; m1=metrics(cdp); mu1=pg.evaluate('window.__mut')
        out[name]={'cpu_pct':round((m1['TaskDuration']-m0['TaskDuration'])/el*100,1),'script_pct':round((m1['ScriptDuration']-m0['ScriptDuration'])/el*100,1),
          'recalc_ms_per_s':round((m1['RecalcStyleDuration']-m0['RecalcStyleDuration'])/el*1000,1),'layout_ms_per_s':round((m1['LayoutDuration']-m0['LayoutDuration'])/el*1000,1),'script_ms_per_s':round((m1['ScriptDuration']-m0['ScriptDuration'])/el*1000,1),'layouts_per_s':round((m1['LayoutCount']-m0['LayoutCount'])/el,1),'style_recalc_per_s':round((m1['RecalcStyleCount']-m0['RecalcStyleCount'])/el,1),
          'nodes_added_per_s':round((mu1-mu0)/el),'heap_growth_mb':round((m1['JSHeapUsedSize']-m0['JSHeapUsedSize'])/1e6,1),'dom_nodes':int(m1['Nodes']),'live_elems':pg.evaluate("document.getElementsByTagName('*').length"),'anims':pg.evaluate("document.getAnimations().filter(a=>a.playState=='running').map(a=>a.animationName||'t').join(',')")[:300],'errors':errs[:3]}
        ctx.close()
    b.close()
print(json.dumps(out,ensure_ascii=False,indent=1)); json.dump(out,open('/home/claude/perf/%s.json'%LBL,'w'),ensure_ascii=False,indent=1)
