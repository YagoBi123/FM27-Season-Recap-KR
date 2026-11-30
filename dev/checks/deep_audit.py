# Deep audit: every view, every inner tab, the main pop-ups; looks for clipped content (both directions),
# overlapping siblings, things wider than the screen, broken text/images and script errors.
import sys, json, collections
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]); TH=sys.argv[2]; FONT=sys.argv[3] if len(sys.argv)>3 else ''; ZOOM=sys.argv[4] if len(sys.argv)>4 else ''
JS=r"""() => {
  const out = {bad:[], vclip:[], hclip:[], over:[], wide:[], img:[], tiny:[]};
  const W = window.innerWidth;
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const tag = e => { let p = e.parentElement; const c = x => (typeof x.className === 'string' && x.className ? '.' + x.className.trim().split(/\s+/).slice(0,2).join('.') : x.tagName.toLowerCase()); return (p ? c(p) + ' > ' : '') + c(e); };
  const root = document.querySelector('.tw-ov, .celebrate, .modal.on, .diag-ov, .drawer:not([hidden])') || document.querySelector('.view.on') || document.body;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = walker.nextNode())) { const t = n.textContent; if (/\bundefined\b|\bNaN\b|\[object|�|\bnull\b(?!\w)|Infinity/.test(t) && n.parentElement && vis(n.parentElement) && !n.parentElement.closest('script,style,select')) out.bad.push(tag(n.parentElement) + ': ' + t.trim().slice(0, 50)); }
  root.querySelectorAll('*').forEach(e => {
    if (e.closest('svg') || !vis(e)) return;
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    if (e.tagName === 'IMG') { if (e.complete && e.naturalWidth === 0 && s.visibility !== 'hidden') out.img.push(tag(e) + ' ' + (e.getAttribute('src')||'').slice(0,40)); return; }
    if (r.right > W + 2 && r.left < W && !e.closest('.ytabs,.bk-tabs,.segs,.tabs,.sns-list,.lm-table,.tbl,table,.scroll,[style*=overflow],.cd-mini')) { let p = e.parentElement, sc = false; while (p && p !== document.body) { const ps = getComputedStyle(p); if (/auto|scroll|hidden/.test(ps.overflowX)) { sc = true; break; } p = p.parentElement; } if (!sc) out.wide.push(tag(e) + ':' + Math.round(r.right)); }
    const hid = s.overflowY === 'hidden' || s.overflowY === 'clip', hidx = s.overflowX === 'hidden' || s.overflowX === 'clip';
    if (hid && e.scrollHeight > e.clientHeight + 3 && e.clientHeight > 0 && !/-webkit-box/.test(s.display) && s.webkitLineClamp === 'none' && s.whiteSpace !== 'nowrap' && !e.matches('.cd-mini,.yhero')) out.vclip.push(tag(e) + ' ' + e.clientHeight + '<' + e.scrollHeight);
    if (hidx && s.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 3 && e.clientWidth > 0 && e.textContent.trim() && !e.matches('.yhero')) out.hclip.push(tag(e) + ' ' + e.clientWidth + '<' + e.scrollWidth + ' "' + e.textContent.trim().slice(0, 18) + '"');
    if (e.children.length === 0 && e.textContent.trim() && parseFloat(s.fontSize) < 9.5) out.tiny.push(tag(e) + ' ' + s.fontSize);
    // overlapping text siblings
    const kids = [...e.children].filter(k => vis(k) && !['absolute','fixed'].includes(getComputedStyle(k).position) && k.textContent.trim());
    if (kids.length >= 2 && kids.length <= 14) for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
      const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
      const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ix > 4 && iy > 4 && ix * iy > 0.25 * Math.min(a.width * a.height, b.width * b.height)) { const sa = getComputedStyle(kids[i]), sb = getComputedStyle(kids[j]); if (sa.gridArea === sb.gridArea && sa.gridRowStart !== 'auto') continue; if (parseFloat(sa.marginTop) < -3 || parseFloat(sb.marginTop) < -3 || parseFloat(sb.marginLeft) < -3) continue; out.over.push(tag(kids[i]) + ' x ' + tag(kids[j]).split(' > ').pop()); }
    }
  });
  for (const k in out) out[k] = [...new Set(out[k])].slice(0, 15);
  return out;
}"""
found=collections.OrderedDict(); errs=[]
def rec(where, r):
    for k,v in r.items():
        for x in v:
            key=k+' | '+x.split(' "')[0]
            found.setdefault(key,[where,x,0]); found[key][2]+=1
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':950})
    pg.on('pageerror',lambda e:errs.append('ERR '+str(e)[:150])); pg.on('console',lambda m: errs.append('CON '+m.text[:150]) if m.type=='error' and 'favicon' not in m.text and '404' not in m.text else None)
    init="try{localStorage.setItem('yagobi.theme','%s');%s}catch(e){}"%(TH, "localStorage.setItem('yagobi.zoom','%s')"%ZOOM if ZOOM else '')
    pg.add_init_script(init)
    pg.goto('http://localhost:27027/'); pg.wait_for_timeout(2800)
    if FONT: pg.add_style_tag(content="body, body *:not(svg):not(svg *) { font-family: %s !important; }"%FONT)
    def closeall():
        for i in range(40):
            if not pg.locator('.celebrate .cb-x,.ik-x,.tw-ov .tw-x').count(): break
            pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.ik-x,.tw-ov .tw-x').forEach(x=>x.click())"); pg.wait_for_timeout(350)
    closeall()
    def scan(where):
        pg.wait_for_timeout(250)
        try: rec(where, pg.evaluate(JS))
        except Exception as e: errs.append('SCAN '+where+' '+str(e)[:100])
    views=pg.evaluate("[...document.querySelectorAll('.sub[data-view]')].map(x=>x.getAttribute('data-view'))")
    for v in views:
        pg.evaluate("v=>document.querySelector('.sub[data-view='+v+']').click()",v); pg.wait_for_timeout(450); closeall(); scan(v)
        n=pg.evaluate("v=>document.querySelectorAll('#view-'+v+' .seg button, #view-'+v+' .ytabs button, #view-'+v+' .cd-tabs button').length",v)
        for i in range(min(n,26)):
            try:
                lab=pg.evaluate("([v,i])=>{var b=document.querySelectorAll('#view-'+v+' .seg button, #view-'+v+' .ytabs button, #view-'+v+' .cd-tabs button')[i]; if(!b) return null; var t=b.textContent.trim().slice(0,10); b.click(); return t}",[v,i])
                if lab is None: break
                pg.wait_for_timeout(300); closeall(); scan(v+'/'+lab)
            except Exception as e: errs.append('TAB '+v+' '+str(e)[:80])
    # pop-ups
    def op(view, sel, name, after=None):
        try:
            if view: pg.evaluate("v=>document.querySelector('.sub[data-view='+v+']').click()",view); pg.wait_for_timeout(350)
            if not pg.locator(sel).count(): errs.append('NOTFOUND '+name); return
            pg.evaluate("s=>document.querySelector(s).click()",sel); pg.wait_for_timeout(600); scan('pop '+name)
            if after: after()
            pg.keyboard.press('Escape'); pg.wait_for_timeout(200); pg.evaluate("document.querySelectorAll('.tw-ov .tw-x, .diag-ov .tw-x, .modal .close, #drawerClose').forEach(x=>x.click())"); pg.wait_for_timeout(200)
        except Exception as e: errs.append('POP '+name+' '+str(e)[:100])
    def pdtabs():
        for t in pg.evaluate("[...document.querySelectorAll('[data-pdtab]')].map(x=>x.getAttribute('data-pdtab'))"):
            pg.evaluate("t=>document.querySelector('[data-pdtab='+t+']').click()",t); scan('pop drawer-'+t)
    op('squad','#view-squad [data-pid]','drawer',pdtabs)
    op(None,'#notiBtn','settings', lambda: (pg.evaluate("document.querySelector('[data-nswn]').click()"), scan('pop patchnotes')))
    op(None,'#backupBtn','backup'); op(None,'#diagBtn','diag')
    def srtabs():
        for k in range(pg.locator('.sr-page .bk-tabs button').count()): pg.evaluate("k=>document.querySelector('.sr-page [data-bkgo=\"'+k+'\"]').click()",k); scan('pop review-%d'%k)
    op('story','[data-sropen=live]','review',srtabs)
    pg.evaluate("document.querySelector('.sub[data-view=cards]').click()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-cdtab=album]').click()"); pg.wait_for_timeout(300); op(None,'#view-cards [data-ycard]','carddetail')
    op(None,'#wnBtn','patchnotes-top')
    op('stats',None or '#view-stats .lrow','statrow')
    print('views',views)
print('== %s %s font=%s zoom=%s : %d kinds'%(W,TH,FONT[:14],ZOOM,len(found)))
for k,(w,x,c) in found.items(): print('  [%s] %s  x%d  (%s)'%(k.split(' | ')[0],x,c,w))
for e in list(dict.fromkeys(errs))[:15]: print('  !!',e)
