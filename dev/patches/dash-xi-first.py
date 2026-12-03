# Dashboard wide layout (jacob 12-03 04:06: "다음경기를 오른쪽으로 옮기고 포메를 올리고 경기일정을 그 밑으로"): in the 3-column
# layout the middle column starts with the season best XI with the fixture list under it; the next-match card moves to the
# right column under the coach's word, above the manager checklist. Usage: python3 dash-xi-first.py <app.js> (idempotent).
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def rep(old, new):
    global s
    assert s.count(old) == 1, (old[:80], s.count(old)); s = s.replace(old, new)
if 'xiNext' not in s:
  rep("    var briefHtml = colA ? '' : topLead || topB ? '<div class=\"now-top\">' + topLead + topB + '</div>' : '';\n",
    "    var briefHtml = colA ? '' : topLead || topB ? '<div class=\"now-top\">' + topLead + topB + '</div>' : '';\n"
    "    var xiNext = ''; if (colA && colA === mdayHtml && infoLow && infoLow === nextCard) { colB = (kpRow ? kL : '') + mdayHtml + topB; xiNext = nextCard; infoLow = ''; colA = ''; }\n")
  rep("      + colA + safeCard(function () { return nowXiCard(d); }) + monthHtml", "      + colA + safeCard(function () { return nowXiCard(d); }) + xiNext + monthHtml")
open(p, 'w', encoding='utf-8').write(s); print('patched')
s = open(p, encoding='utf-8').read()
o = "(kpRow && !colA && kL ? '<div class=\"kpis kp4 c1\">'"
if s.count(o) == 1: s = s.replace(o, "(kpRow && !colA && !xiNext && kL ? '<div class=\"kpis kp4 c1\">'"); open(p, 'w', encoding='utf-8').write(s); print('kpis row guarded')
# 12-03 04:09 (jacob: "챔피언쉽 테이블 세로길이에 시즌베스트+다음일정을 맞춰줘 … 다음일정은 2개만나오게해도괜찮아"): the best XI and
# the fixture list end level with the league table — fixtures drop from the bottom (down to 2) when too tall, the card
# stretches when short.
s = open(p, encoding='utf-8').read()
if 'function fitMidCol' not in s or 'data-h0' not in s:
    if 'function fitMidCol' in s:
        a0 = s.index('  function fitMidCol() {'); a1 = s.index('  function renderNow(d) {'); s = s[:a0] + s[a1:]; s = s.replace('setView(v, html); fitMidCol(); setTimeout(fitMidCol, 450);', 'setView(v, html);')
    o = "    setView(v, html);\n    [].forEach.call(v.querySelectorAll('#predTabs button')"
    assert s.count(o) == 1
    s = s.replace(o, "    setView(v, html); fitMidCol(); setTimeout(fitMidCol, 450);\n    [].forEach.call(v.querySelectorAll('#predTabs button')")
    fn = r'''
  function fitMidCol() {
    try {
      var v = $('view-now'); if (!v) return;
      var lt = v.querySelector('.now3 > .stack > .ltable'), xi = v.querySelector('.now3 .now-side .nx-card'), nx = xi && xi.nextElementSibling;
      if (!lt || !nx || !/\bnb-next\b/.test(nx.className)) return;
      var pitch = xi.querySelector('.mx-pitch'), ps = pitch ? pitch.querySelectorAll('.mx-p') : [];
      // back to the drawn sizes first
      if (pitch) { if (!pitch.getAttribute('data-h0')) pitch.setAttribute('data-h0', parseFloat(pitch.style.height) || pitch.getBoundingClientRect().height); pitch.style.height = pitch.getAttribute('data-h0') + 'px';
        [].forEach.call(ps, function (c) { if (!c.getAttribute('data-t0')) c.setAttribute('data-t0', parseFloat(c.style.top) || 0); c.style.top = c.getAttribute('data-t0') + 'px'; }); }
      nx.style.minHeight = ''; var rows = nx.querySelectorAll('.nx-g'); [].forEach.call(rows, function (r) { r.style.display = ''; });
      var room = function () { return lt.getBoundingClientRect().bottom - nx.getBoundingClientRect().top; };
      // fixtures drop from the bottom, down to two
      for (var i = rows.length - 1; i >= 2 && nx.getBoundingClientRect().height > room() + 1; i--) rows[i].style.display = 'none';
      // still too tall: the pitch gets shorter (at most a fifth, so the players keep their spacing)
      // still too tall: the note under the pitch goes, then the pitch gets a little shorter; past 6% the goals · assists
      // line under each name goes too, so the players never overlap (at most 16%)
      var note = xi.querySelector('.nx-note'); if (note) note.style.display = '';
      if (pitch) pitch.classList.remove('fit-tight');
      var over = function () { return nx.getBoundingClientRect().height - room(); };
      if (note && over() > 1) note.style.display = 'none';
      if (pitch && over() > 1) {
        var h0 = +pitch.getAttribute('data-h0'), need = over(), nh = h0 - need;
        if (nh < h0 * 0.94) { pitch.classList.add('fit-tight'); nh = Math.max(h0 * 0.84, nh); }
        var k = nh / h0; pitch.style.height = Math.round(nh) + 'px'; [].forEach.call(ps, function (c) { c.style.top = Math.round(+c.getAttribute('data-t0') * k) + 'px'; });
      }
      if (nx.getBoundingClientRect().height < room() - 1) nx.style.minHeight = Math.floor(room()) + 'px';
    } catch (e) { }
  }
  window.addEventListener('resize', function () { clearTimeout(window.__fitMid); window.__fitMid = setTimeout(fitMidCol, 200); });
'''
    a = '  function renderNow(d) {'
    assert s.count(a) == 1
    s = s.replace(a, fn + a)
    open(p, 'w', encoding='utf-8').write(s); print('fit added')
# 12-03 04:10 (jacob: "이거 밑에 너무 갭이많이생기는데"): the column aligner no longer stretches the manager checklist (its rows
# sit at the top, so a stretched card shows an empty block underneath).
s = open(p, encoding='utf-8').read()
o = "var grow = function (c, px) { if (!c || px <= 1) return;"
if s.count(o) == 1: s = s.replace(o, "var grow = function (c, px) { if (!c || px <= 1 || /\\bnb-info\\b/.test(c.className)) return;"); open(p, 'w', encoding='utf-8').write(s); print('checklist not stretched')
