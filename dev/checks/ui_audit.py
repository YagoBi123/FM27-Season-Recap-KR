# UI audit: every view and the new pop-ups at three widths. Reports page errors, broken text
# (undefined/NaN/null/[object/replacement chars), text cut off (overflow), elements wider than the screen.
import json, sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:27027/'
JS = r"""() => {
  const bad = [], cut = [], wide = [];
  const W = window.innerWidth;
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = walker.nextNode())) { const t = n.textContent; if (/\bundefined\b|\bNaN\b|\[object|�|\bnull\b(?!\w)/.test(t) && n.parentElement && vis(n.parentElement) && !n.parentElement.closest('script,style,select')) bad.push(t.trim().slice(0, 60)); }
  document.querySelectorAll('body *').forEach(e => {
    if (!vis(e) || e.closest('svg')) return;
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    if (r.right > W + 2 && !e.closest('.ytabs,.bk-tabs,.segs,.tabs,.sns-list,.lm-table,.tbl,table,.scroll,[style*=overflow]')) wide.push((e.className || e.tagName) + ':' + Math.round(r.right));
    if ((s.overflow === 'hidden' || s.textOverflow === 'ellipsis' || s.overflowX === 'hidden') && e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 2 && s.textOverflow !== 'ellipsis') cut.push((e.className || e.tagName) + ': ' + e.textContent.trim().slice(0, 30));
  });
  return { bad: [...new Set(bad)].slice(0, 8), cut: [...new Set(cut)].slice(0, 8), wide: [...new Set(wide)].slice(0, 6) };
}"""
views = ['now','predict','squad','stats','records','market','ach','story','diary','trophy','youth','cards','fans','club','desk']
problems = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for w in (1000, 1440, 1920):
        pg = b.new_page(viewport={'width': w, 'height': 950}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(2800)
        for i in range(40):
            if not (pg.locator('.celebrate .cb-x').count() + pg.locator('.ik-x').count()): break
            pg.evaluate("document.querySelectorAll('.celebrate .cb-x,.ik-x').forEach(x=>x.click())"); pg.wait_for_timeout(420)
        for v in views:
            pg.click(f'.sub[data-view={v}]'); pg.wait_for_timeout(300)
            r = pg.evaluate(JS)
            if r['bad'] or r['cut'] or r['wide']: problems += 1; print(w, v, r)
            if v == 'desk':
                for t in ['alert','value','mins','ledger','loan']:
                    pg.evaluate("t=>document.querySelector('[data-dktab='+t+']').click()", t); pg.wait_for_timeout(250); r = pg.evaluate(JS)
                    if r['bad'] or r['cut'] or r['wide']: problems += 1; print(w, 'desk-'+t, r)
        for opener, closer in [("[data-sropen=live]", None), ("#backupBtn", None), ("#diagBtn", None)]:
            try:
                if opener == "[data-sropen=live]": pg.click('.sub[data-view=story]'); pg.wait_for_timeout(300)
                pg.click(opener); pg.wait_for_timeout(500)
                tabs = pg.locator('.sr-page .bk-tabs button').count()
                for k in range(max(1, tabs)):
                    if tabs: pg.click(f'.sr-page [data-bkgo="{k}"]'); pg.wait_for_timeout(250)
                    r = pg.evaluate(JS)
                    if r['bad'] or r['cut'] or r['wide']: problems += 1; print(w, opener, k, r)
                pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
            except Exception as e: print(w, opener, 'open failed', str(e)[:80]); problems += 1
        if errs: problems += 1; print(w, 'page errors', errs[:3])
        pg.close()
    b.close()
print('UI audit problems:', problems)
