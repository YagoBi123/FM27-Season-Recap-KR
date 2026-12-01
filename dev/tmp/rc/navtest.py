# Menu: folding, pins, hotkeys while folded, and an old saved menu order (pre-5.12 groups) falling back cleanly.
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch()
    for old in (False,True):
        pg=b.new_page(viewport={'width':1440,'height':950}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        init="window.__fold=1;try{localStorage.setItem('yagobi.whatsnew','5.12.0');"
        if old: init+="localStorage.setItem('yagobi.menu',JSON.stringify({order:['g:팀','squad','now','g:이야기','story','youth','g:없는묶음','desk'],hide:{fans:1},name:{now:'홈'},icon:{}}));"
        pg.add_init_script(init+"}catch(e){}")
        pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})"); pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
        pg.evaluate("document.querySelectorAll('.celebrate,.tw-ov,.wn-ov,.toast').forEach(x=>x.remove())")
        st=lambda: pg.evaluate("""()=>{var n=document.getElementById('subs');return {groups:[].map.call(n.querySelectorAll('.sub-group'),e=>e.textContent.trim()+(e.classList.contains('open')?'*':'')),
          vis:[].filter.call(n.querySelectorAll('.sub'),e=>e.getBoundingClientRect().height>2).map(e=>e.getAttribute('data-view')),first:n.querySelector('.sub,.sub-group').className,
          pins:[].map.call(document.querySelectorAll('#pins [data-pinview]'),e=>e.getAttribute('data-pinview')),view:document.querySelector('.view.on').id}}""")
        print('old' if old else 'new', st())
        pg.keyboard.press('s'); pg.wait_for_timeout(400); a=st(); print(' after S', a['view'], a['groups'], a['vis'])
        pg.click('#subs .sub-group >> nth=3'); pg.wait_for_timeout(300); a=st(); print(' open 4th', a['groups'], a['vis'])
        pg.click('#subs .sub:visible .nv-star >> nth=0'); pg.wait_for_timeout(200); print(' pins', st()['pins'])
        pg.click('#pins [data-pinview=youth]'); pg.wait_for_timeout(400); a=st(); print(' pin click', a['view'], a['groups'])
        pg.click('#menuBtn') if pg.locator('#menuBtn').count() else None
        print(' errs', errs); pg.close()
