# 지금 평점 player card (jacob 2026-12-02): opens only from a white ⓘ left of the name (hover or click), one popup at a time,
# no native white tooltips under it, nothing clipped.
# Usage: python apply.py <live folder with app.js + app.css>. Idempotent; small in-place edits, never overwrites the whole file.
import sys, os
d = sys.argv[1] if len(sys.argv) > 1 else '.'
js = os.path.join(d, 'app.js'); css = os.path.join(d, 'app.css')
s = open(js, encoding='utf-8').read()
def R(a, b):
    global s
    assert s.count(a) == 1, ('not found once', a[:70]); s = s.replace(a, b)
if 'mancard-1pop' not in s:
    # the row's own title (뛴 거리 / 반응) showed as a white native tooltip: gone (the card has both)
    R("""(p.km != null && p.km > 0 || p.body ? ' title="' + [p.km != null && p.km > 0 ? '뛴 거리 ' + num(p.km, 1) + 'km' : '', p.body ? '반응 ' + esc(p.body) : ''].filter(Boolean).join(' · ') + '"' : '')""", "''")
    # the name's title (태클 0 · 가로채기 0 · 패스 24/24) was a second tooltip on top of the card: gone; ⓘ before the name opens the card
    R("""<span class="nm" title="' + esc([kLine || bits.slice(0, 6).join(' · '), xn ? '💡 ' + xn[1] : ''].filter(Boolean).join(' · ')) + '"><b>'""",
      """<span class="nm"><b><i class="mpc-i" aria-label="선수 정보">i</i>'""")
    # the card carries the xG note and body language the tooltips used to show
    R("""'</div><div class="mpc-g">' + cells + '</div>';
  }""", """'</div><div class="mpc-g">' + cells + '</div>' + (function () { var xn = null; try { xn = mcXgOn() ? mcXgNote(p) : null; } catch (e) { } var t = [p.body ? '🗣️ ' + esc(p.body) : '', xn ? '💡 ' + esc(xn[1]) : ''].filter(Boolean); return t.length ? '<p class="mpc-x">' + t.join('<br>') + '</p>' : ''; })();
  } // mancard-1pop""")
    # hover target: the ⓘ, not the whole name
    R("""    var nm = e.target.closest ? e.target.closest('.mtc-man .nm') : null, row = nm && nm.closest('[data-mcman]'), old = document.querySelector('.mtc-pc');
    if (!row) { if (old && !(e.target.closest && e.target.closest('.mtc-pc'))) old.remove(); return; }""",
      """    var nm = e.target.closest ? e.target.closest('.mtc-man .mpc-i') : null, row = nm && nm.closest('[data-mcman]'), old = document.querySelector('.mtc-pc');
    if (!row) { if (old && !old.__pin && !(e.target.closest && e.target.closest('.mtc-pc'))) old.remove(); return; }""")
    R("""    document.body.appendChild(c);
    var r = nm.getBoundingClientRect(), w = c.offsetWidth""", """    document.body.appendChild(c); var ftp = document.getElementById('ftip'); if (ftp) ftp.style.display = 'none';
    var r = nm.getBoundingClientRect(), w = c.offsetWidth""")
    # click on ⓘ pins the card (and never triggers the row's quick sub); a click anywhere else closes it
    R("""  // v5.17.2: the season weather row starts""", """  document.addEventListener('click', function (e) {
    var ic = e.target.closest && e.target.closest('.mtc-man .mpc-i'), old = document.querySelector('.mtc-pc');
    if (!ic) { if (old && old.__pin && !(e.target.closest && e.target.closest('.mtc-pc'))) old.remove(); return; }
    e.preventDefault(); e.stopPropagation();
    var row = ic.closest('[data-mcman]'), p = row && (state.mcMenBy || {})[row.getAttribute('data-mcman')]; if (!p) return;
    if (old && old.__for === p.name && old.__pin) { old.remove(); return; }
    if (old) old.remove();
    var c = document.createElement('div'); c.className = 'mtc-pc pin'; c.__for = p.name; c.__pin = true; try { c.innerHTML = mcManCard(p); } catch (er) { return; }
    document.body.appendChild(c); var ftp = document.getElementById('ftip'); if (ftp) ftp.style.display = 'none';
    var r = ic.getBoundingClientRect(), w = c.offsetWidth, h = c.offsetHeight, x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left)), y = r.bottom + 6; if (y + h > window.innerHeight - 8) y = Math.max(8, r.top - h - 6);
    c.style.left = x + 'px'; c.style.top = y + 'px';
  }, true);
  // v5.17.2: the season weather row starts""")
    # one tooltip only: every title on the way up becomes ours, so the browser never adds its own white one underneath;
    # and no tooltip at all while the player card is up
    R("""      var t = el.closest('[data-ftip],[title],[data-ytt]'), html = '';""",
      """      if (el.closest('.mpc-i,.mtc-pc') || document.querySelector('.mtc-pc.pin')) { hide(); return; }
      for (var up = el; up && up.hasAttribute; up = up.parentElement) if (up.hasAttribute('title')) { var vt = up.getAttribute('title'); up.removeAttribute('title'); if (vt) up.setAttribute('data-ytt', vt); }
      var t = el.closest('[data-ftip],[title],[data-ytt]'), html = '';""")
    open(js, 'w', encoding='utf-8').write(s); print('app.js patched')
else: print('app.js already patched')
c = open(css, encoding='utf-8').read()
if 'mancard-1pop' not in c:
    c += """
/* mancard-1pop: ⓘ opens the player card; the card never clips its name or info line */
.mpc-i { display: inline-grid; place-items: center; flex: none; width: 15px; height: 15px; margin-right: 6px; border-radius: 50%; background: #fff; color: #0b1220; font: italic 800 10.5px/1 Georgia, serif; font-style: normal; cursor: help; vertical-align: 1px; opacity: .8; transition: opacity .12s, transform .12s; }
.mpc-i:hover { opacity: 1; transform: scale(1.12); }
.mtc-pc { width: 330px; } .mtc-pc.pin { pointer-events: auto; box-shadow: 0 0 0 2px var(--acc), 0 18px 44px rgba(0,0,0,.5); }
.mpc-h b, .mpc-h small { white-space: normal; overflow-wrap: anywhere; overflow: visible; text-overflow: clip; } .mpc-h b { line-height: 1.2; }
.mpc-x { margin: 8px 0 0; font-size: 11.5px; line-height: 1.45; color: var(--muted); }
"""
    open(css, 'w', encoding='utf-8').write(c); print('app.css patched')
else: print('app.css already patched')
