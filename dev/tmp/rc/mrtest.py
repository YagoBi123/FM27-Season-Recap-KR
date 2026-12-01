# Match reward card: a finished match arrives -> one card is drawn -> the pack opens with the walk-out. usage: mrtest.py [outdir]
import sys, subprocess, json
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else None
subprocess.run(['python3','/tmp/rc/mkmatch.py','none'],capture_output=True)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':950},device_scale_factor=2 if out else 1); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.add_init_script("try{localStorage.setItem('yagobi.whatsnew','9.9.9');['match','ach','lab','bigmatch','window','rewind','review','trophy','challenge'].forEach(function(k){localStorage.setItem(k==='ach'?'yagobi.achpop':'yagobi.pop.'+k,'off')})}catch(e){}")
    pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})")
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3000)
    pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())")
    pg.evaluate("(function(){var k=Object.keys(localStorage).filter(k=>k.indexOf('yagobi.cards.')===0)[0];var S=JSON.parse(localStorage[k]);S.packs=[];localStorage[k]=JSON.stringify(S)})()")
    subprocess.run(['python3','/tmp/rc/mkmatch.py']+sys.argv[2:3] if len(sys.argv)>2 else ['python3','/tmp/rc/mkmatch.py','done'],capture_output=True)
    pg.wait_for_selector('.walk',timeout=15000); t0=0
    for ms,name in ((500,'1-pack'),(900,'2-glow'),(1000,'3-chips'),(800,'4-chips'),(1600,'5-card')):
        pg.wait_for_timeout(ms)
        if out: pg.locator('.pack-box').screenshot(path='%s/walk-%s.png'%(out,name))
    st=pg.evaluate("""()=>{var k=Object.keys(localStorage).filter(k=>k.indexOf('yagobi.cards.')===0)[0],S=JSON.parse(localStorage[k]);var c=S.list.filter(c=>c.mr);return {n:c.length,c:c.map(x=>[x.t,x.n,x.pos,x.cp,x.ms,x.note]),mr:S.mr,walk:document.querySelectorAll('.walk').length,open:document.querySelectorAll('.yflip.open').length,kicker:document.querySelector('.pack-box .cb-kicker').textContent,cls:document.querySelector('.pack-box').className}}""")
    print(json.dumps(st,ensure_ascii=False)); print('errs',errs)
    # second arrival of the same match gives nothing more; walk-out off shows the card at once
    pg.reload(); pg.wait_for_timeout(3000); n2=pg.evaluate("(function(){var k=Object.keys(localStorage).filter(k=>k.indexOf('yagobi.cards.')===0)[0];return JSON.parse(localStorage[k]).list.filter(c=>c.mr).length})()")
    print('after reload cards', n2, 'errs', errs)
    ok=st['n']>=1 and n2==st['n'] and st['walk']==0 and st['open']>=1 and not errs
    pg.close(); b.close()
subprocess.run(['python3','/tmp/rc/mkmatch.py','none'],capture_output=True)
print('RESULT','OK' if ok else 'BAD')
