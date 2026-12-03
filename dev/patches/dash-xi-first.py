# Dashboard wide layout (jacob 12-03 04:06: "다음경기를 오른쪽으로 옮기고 포메를 올리고 경기일정을 그 밑으로"): in the 3-column
# layout the middle column starts with the season best XI with the fixture list under it; the next-match card moves to the
# right column under the coach's word, above the manager checklist. Usage: python3 dash-xi-first.py <app.js> (idempotent).
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'xiNext' in s: print('already patched'); sys.exit(0)
def rep(old, new):
    global s
    assert s.count(old) == 1, (old[:80], s.count(old)); s = s.replace(old, new)
rep("    var briefHtml = colA ? '' : topLead || topB ? '<div class=\"now-top\">' + topLead + topB + '</div>' : '';\n",
    "    var briefHtml = colA ? '' : topLead || topB ? '<div class=\"now-top\">' + topLead + topB + '</div>' : '';\n"
    "    var xiNext = ''; if (colA && colA === mdayHtml && infoLow && infoLow === nextCard) { colB = (kpRow ? kL : '') + mdayHtml + topB; xiNext = nextCard; infoLow = ''; colA = ''; }\n")
rep("      + colA + safeCard(function () { return nowXiCard(d); }) + monthHtml", "      + colA + safeCard(function () { return nowXiCard(d); }) + xiNext + monthHtml")
open(p, 'w', encoding='utf-8').write(s); print('patched')
s = open(p, encoding='utf-8').read()
o = "(kpRow && !colA && kL ? '<div class=\"kpis kp4 c1\">'"
if s.count(o) == 1: s = s.replace(o, "(kpRow && !colA && !xiNext && kL ? '<div class=\"kpis kp4 c1\">'"); open(p, 'w', encoding='utf-8').write(s); print('kpis row guarded')
