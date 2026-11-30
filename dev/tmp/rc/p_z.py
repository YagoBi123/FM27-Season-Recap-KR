import re
# 1) post57: scale rules that target .rvx-rc and drop the zoom
c=open('/tmp/post57.css').read()
def sc(m):
    v=float(m.group(1)); 
    if v==0: return '0px'
    r=max(1,round(v*0.8)); return ('-' if v<0 else '')+str(abs(r) if v>0 else max(1,round(-v*0.8)))+'px'
def rule(m):
    sel,body=m.group(1),m.group(2)
    if '.rvx-rc' not in sel: return m.group(0)
    body=body.replace(' zoom: .8;','')
    body=re.sub(r'(-?\d*\.?\d+)px', sc, body)
    return sel+'{'+body+'}'
n=c.count('.rvx-rc')
c2=re.sub(r'([^{}]+)\{([^{}]*)\}', rule, c)
assert 'zoom: .8; font-size' not in c2
open('/tmp/post57.css','w').write(c2); print('rvx-rc rules',n)
# 2) app.js: scaled copy of the recap styles for the review
f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
rep("  try { var rcStyle = document.createElement('style'); rcStyle.textContent = RC_CSS; document.head.appendChild(rcStyle); } catch (e) { }",
"""  try { var rcStyle = document.createElement('style'); rcStyle.textContent = RC_CSS; document.head.appendChild(rcStyle); } catch (e) { }
  // The review screens reuse these blocks at four fifths of the size. Scaling the whole block with "zoom" left
  // text at sizes like 10.4px, which some fonts draw raggedly, so the sizes are worked out as whole pixels instead.
  try {
    var rvScaled = String(RC_CSS).replace(/([^{}]+)\\{([^{}]*)\\}/g, function (all, sel, body) {
      if (/^\\s*(@|from|to|\\d)/.test(sel)) return '';
      var b = body.replace(/(-?\\d*\\.?\\d+)px/g, function (m0, v) { v = parseFloat(v); if (!v) return '0px'; var r = Math.max(1, Math.round(Math.abs(v) * 0.8)); return (v < 0 ? '-' : '') + r + 'px'; });
      if (b === body) return '';
      return sel.split(',').map(function (x) { return '.rvx-rc ' + x.trim(); }).join(',') + '{' + b + '}';
    });
    var rvStyle = document.createElement('style'); rvStyle.id = 'rvxScaled'; rvStyle.textContent = rvScaled;
    document.head.insertBefore(rvStyle, document.head.firstChild); // before app.css, so the review's own rules still win
  } catch (e) { }""")
# 3) review pitch as cards
rep("    var asCards = false; try { asCards = localStorage.getItem('yagobi.pitchcards') !== 'off'; } catch (e) { asCards = true; }",
    "    var asCards = false; try { asCards = localStorage.getItem('yagobi.pitchcards') !== 'off'; } catch (e) { asCards = true; }\n    if (state.pitchForce) { asCards = true; if (d.lineup && d.lineup.length) mode = 'main'; }")
a="(card('가장 많이 쓴 선발', '선수를 누르면 선수 창이 열려요', rc(B.pitch, 'pitch'))"
rep(a, """(function () {
        var on = false; try { on = localStorage.getItem('yagobi.rvcards') === 'on'; } catch (e) { on = false; }
        var btn = '<button type="button" class="linkbtn" data-rvcards="1">' + (on ? '⚽ 기본으로 보기' : '🎴 카드로 보기') + '</button> · 선수를 누르면 선수 창이 열려요', inner = '';
        if (on) { try { state.pitchForce = true; var bx = document.createElement('div'); bx.innerHTML = pitchHtml(S); var pe = bx.querySelector('.pitch'); inner = pe && pe.querySelector('.pcard') ? '<div class="rvx-cardpitch">' + pe.outerHTML + '</div>' : ''; } catch (e) { inner = ''; } state.pitchForce = false; }
        return card('가장 많이 쓴 선발', btn, inner || rc(B.pitch, 'pitch'));
      })()""")
a="      if ((b = e.target.closest('[data-rvpage]'))) return rvGo(b.getAttribute('data-rvpage'));"
rep(a, "      if ((b = e.target.closest('[data-rvcards]'))) { try { localStorage.setItem('yagobi.rvcards', localStorage.getItem('yagobi.rvcards') === 'on' ? 'off' : 'on'); } catch (er) { } v.removeAttribute('data-sig'); try { renderReview(state.data); } catch (er) { } return; }\n"+a)
open(f,'w',encoding='utf-8').write(s)
