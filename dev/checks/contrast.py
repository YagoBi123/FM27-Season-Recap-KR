# Text contrast in every view and main dialogs, per theme. Reports text whose contrast with what is behind it is too low.
import os, sys, json, collections
from playwright.sync_api import sync_playwright
JS = r"""
(minC) => {
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const over = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
  const bgOf = el => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e); let c = parse(cs.backgroundColor);
      const img = cs.backgroundImage;
      if (img && img !== 'none') { const all = [...img.matchAll(/rgba?\([^)]+\)/g)].map(m => parse(m[0])).filter(x => x && x[3] > 0.5); if (all.length) { const a = all[all.length - 1]; layers.push(a); if (a[3] >= 0.99) break; } }
      if (c && c[3] > 0) { layers.push(c); if (c[3] >= 0.99) break; }
    }
    let base = parse(getComputedStyle(document.body).backgroundColor) || [0, 0, 0, 1]; base[3] = 1;
    for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
    return base;
  };
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = n.textContent.trim(); if (t.length < 2) continue;
    const el = n.parentElement; if (!el || el.closest('svg, script, style, [hidden], option, .ycard, .pitch, .sr-pitch, .mu-pitch, .spitch')) continue;
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue; if (el.closest('.initials,.rc-face')) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity < 0.5) continue;
    let fg = parse(cs.color); if (!fg) continue; let op=1; for(let e=el;e&&e!==document.body;e=e.parentElement){op*=+getComputedStyle(e).opacity;} fg[3]*=op; if (op<0.2) continue;
    const bg = bgOf(el); fg = over(fg, bg);
    const L1 = lum(fg), L2 = lum(bg), c = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    if (c < minC) { let sel = el.tagName.toLowerCase() + (el.className && el.className.baseVal === undefined ? '.' + String(el.className).trim().split(/\s+/).join('.') : ''); const pa = el.parentElement; sel = (pa ? pa.tagName.toLowerCase() + (pa.className && typeof pa.className === 'string' ? '.' + pa.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ' > ' : '') + sel; out.push([sel+' '+cs.fontSize+(op<1?' op'+op.toFixed(2):''), c.toFixed(2), t.slice(0, 18)]); }
  }
  return out;
}
"""
themes = sys.argv[1].split(',') if len(sys.argv) > 1 else ['dark', 'black', 'light']
minC = float(sys.argv[2]) if len(sys.argv) > 2 else 3.0
views = ['now','game','matches','predict','squad','desk','training','youth','scout','market','story','fans','diary','stats','trophy','recap','ach','cards','deck']
openers = [('[data-sropen=live]','story'), ('#notiBtn',None), ('#backupBtn',None), ('#diagBtn',None)]
with sync_playwright() as p:
    import os
    b = p.chromium.launch(executable_path=os.environ.get('YAGOBI_CHROME', '/opt/pw-browsers/chromium'), args=['--headless=new', '--no-sandbox'])
    for th in themes:
        pg = b.new_page(viewport={'width':1440,'height':950}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("localStorage.setItem('yagobi.theme','%s');%s" % (th, "localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.v6.tour','1');" + ("localStorage.setItem('yagobi.layout','lite');" if os.environ.get('LITE') else '') if os.environ.get('V6') else ''))
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2500)
        for i in range(8): pg.evaluate("document.querySelectorAll('.celebrate .cb-x').forEach(x=>x.click())"); pg.wait_for_timeout(250)
        pg.evaluate("(document.getElementById('toasts')||{}).innerHTML=''")
        found = collections.OrderedDict()
        def scan(where):
            for sel, c, t in pg.evaluate(JS, minC):
                found.setdefault(sel, [where, c, t, 0]); found[sel][3] += 1
        for v in views:
            pg.evaluate("v=>{var b=document.querySelector('[data-view='+v+']');b&&b.click()}", v); pg.wait_for_timeout(450); scan(v)
            if v == 'cards':
                for t in ['special','players','dex']: pg.evaluate("t=>{var q=document.querySelector('[data-cdtab='+t+']');q&&q.click()}", t); pg.wait_for_timeout(250); scan('cards-'+t)
            if v == 'desk':
                for t in ['alert','value','mins','ledger','loan']: pg.evaluate("t=>{var q=document.querySelector('[data-dktab='+t+']');q&&q.click()}", t); pg.wait_for_timeout(250); scan('desk-'+t)
            if v == 'club':
                for t in ['press','shirts']: pg.evaluate("t=>{var q=document.querySelector('[data-chtab='+t+']');q&&q.click()}", t); pg.wait_for_timeout(250); scan('club-'+t)
            if v == 'youth':
                for t in pg.evaluate("[...document.querySelectorAll('[data-ytab]')].map(x=>x.getAttribute('data-ytab'))"): pg.evaluate("t=>{var q=document.querySelector('[data-ytab='+t+']');q&&q.click()}", t); pg.wait_for_timeout(250); scan('youth-'+t)
        for op, v in openers:
            if v: pg.evaluate("v=>document.querySelector('.sub[data-view='+v+']').click()", v); pg.wait_for_timeout(300)
            if not pg.locator(op).count(): continue
            pg.evaluate("s=>document.querySelector(s).click()", op); pg.wait_for_timeout(600); scan('dlg ' + op)
            if 'sropen' in op: pg.evaluate("document.querySelectorAll('.sr-page .bk-tabs button')[1].click()"); pg.wait_for_timeout(300); scan('dlg sr2')
            pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
            pg.evaluate("document.querySelectorAll('.tw-ov .tw-x, .diag-ov .tw-x, .modal .close').forEach(x=>x.click())")
        pg.evaluate("document.querySelector('.sub[data-view=squad]').click()"); pg.wait_for_timeout(300)
        pg.evaluate("var e=document.querySelector('#view-squad [data-pid]'); e&&e.click()"); pg.wait_for_timeout(500); scan('drawer')
        print('==', th, 'low-contrast kinds:', len(found), 'errors:', errs[:2])
        for sel, (w, c, t, n) in list(found.items())[:int(sys.argv[3]) if len(sys.argv) > 3 else 60]: print('  %-5s %s x%d [%s] "%s"' % (c, sel[:110], n, w, t))
        pg.close()
