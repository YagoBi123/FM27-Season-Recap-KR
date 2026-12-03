# Dashboard before the first match (jacob 12-03 04:38 "화면 왜 이상해보이지", v5.19.0 preseason, 0 games):
# - the "득점 · 도움 1위 – 첫 골이 나오면 보여요" placeholder chip (a half-width box) is left out until there is a goal;
# - an empty fixture list ("일정 없음") stays a slim card instead of four empty rows;
# - the column aligner only stretches a card a little (never into a big empty block) — columns may end at different heights.
# Usage: python3 dash-preseason.py <app.js> (idempotent).
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
n = 0
o = "if (!g && !a) return kpi('득점 · 도움 1위', '–', '첫 골이 나오면 보여요');"
if o in s: s = s.replace(o, "if (!g && !a) return '';"); n += 1
o = "bottoms.forEach(function (c) { if (!c) return; var gap = maxB - c.getBoundingClientRect().bottom; if (gap > 1 && gap < 360) grow(c, gap); });"
if o in s: s = s.replace(o, "bottoms.forEach(function (c) { if (!c) return; var gap = maxB - c.getBoundingClientRect().bottom; if (gap > 1 && gap < 360 && gap <= Math.max(60, c.getBoundingClientRect().height * 0.35)) grow(c, gap); });"); n += 1
open(p, 'w', encoding='utf-8').write(s); print('patched', n)
