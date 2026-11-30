import json, sys
from playwright.sync_api import sync_playwright
DET = r"""
() => {
  function rgb(s){var m=s.match(/[\d.]+/g);return m?m.map(Number):[0,0,0,0];}
  function lum(c){var a=c.slice(0,3).map(function(v){v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2];}
  function bgOf(el){while(el){var c=rgb(getComputedStyle(el).backgroundColor);if(c[3]===undefined||c[3]>0.5)return c;if(getComputedStyle(el).backgroundImage!=='none')return null;el=el.parentElement;}return [11,13,18,1];}
  var out={overflow:[],small:[],contrast:[]};
  var view=document.querySelector('.view.active')||document.body;
  view.querySelectorAll('*').forEach(function(el){
    var cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden')return;
    var r=el.getBoundingClientRect(); if(!r.width||!r.height)return;
    var own=[].some.call(el.childNodes,function(n){return n.nodeType===3&&n.textContent.trim();});
    if(own){
      var fs=parseFloat(cs.fontSize); if(fs<11) out.small.push(el.className+' '+fs+' '+el.textContent.trim().slice(0,20));
      var bg=bgOf(el); if(bg){var fg=rgb(cs.color);var op=parseFloat(cs.opacity)||1;var L1=lum(fg),L2=lum(bg);var ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05); if(ratio<3.2&&op>0.5) out.contrast.push(el.tagName+'.'+el.className+' r='+ratio.toFixed(2)+' '+el.textContent.trim().slice(0,24));}
    }
    if(own && el.scrollWidth>el.clientWidth+2 && cs.overflow==='visible' && cs.textOverflow!=='ellipsis' && el.clientWidth>0) out.overflow.push(el.tagName+'.'+el.className+' '+el.scrollWidth+'>'+el.clientWidth+' '+el.textContent.trim().slice(0,24));
    // children sticking out of their card
    if(el.classList.contains('card')){ el.querySelectorAll('*').forEach(function(ch){var cr=ch.getBoundingClientRect(); if(cr.width && (cr.right>r.right+2) && getComputedStyle(ch).position!=='absolute' && !ch.closest('[style*=overflow]') && !ch.closest('table')) out.overflow.push('OUT '+ch.tagName+'.'+ch.className+' '+Math.round(cr.right-r.right)+'px '+ch.textContent.trim().slice(0,20));});}
  });
  for (var k in out) out[k]=Array.from(new Set(out[k])).slice(0,25);
  return out;
}
"""
data=sys.argv[1]; widths=[int(x) for x in sys.argv[2].split(',')]
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    for w in widths:
        pg=b.new_page(viewport={'width':w,'height':900})
        pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and '404' not in m.text and errs.append(m.text))
        pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(2200)
        for c in pg.query_selector_all('.celebrate'):
            try: c.click()
            except Exception: pass
        for v in ['now','predict','squad','stats','records','market','ach','story','diary','trophy']:
            pg.click(f'.sub[data-view={v}]'); pg.wait_for_timeout(350)
            res=pg.evaluate(DET)
            bad={k:v2 for k,v2 in res.items() if v2}
            if bad: print(w, v, json.dumps(bad, ensure_ascii=False))
            pg.screenshot(path=f'au_{data}_{w}_{v}.png', full_page=True)
        pg.close()
    print('errors', errs); b.close()
