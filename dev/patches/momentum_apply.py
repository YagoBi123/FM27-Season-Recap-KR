# 지금 흐름 (jacob 2026-12-02 "그 방향에 맞아야할거같아 위랑 아래랑"): the gauge has 상대 left / 우리 right,
# so every bar below does too: opponent's number on the left, ours on the right, our colour filling from the right.
import sys
JS, CSS = sys.argv[1], sys.argv[2]
s = open(JS, encoding='utf-8').read()
a = "return '<div class=\"mgm-r\"><b class=\"u' + (a > b ? ' lead' : '') + '\">' + (f ? f(a) : a) + '</b><span><i style=\"width:' + w + '%\"></i></span><b class=\"t' + (b > a ? ' lead' : '') + '\">' + (f ? f(b) : b) + '</b><em>' + lab + '</em>"
b = "return '<div class=\"mgm-r\"><b class=\"t' + (b > a ? ' lead' : '') + '\">' + (f ? f(b) : b) + '</b><span><i style=\"width:' + w + '%\"></i></span><b class=\"u' + (a > b ? ' lead' : '') + '\">' + (f ? f(a) : a) + '</b><em>' + lab + '</em>"
if a in s: assert s.count(a) == 1; s = s.replace(a, b)
else: assert b in s, 'row not found'
open(JS, 'w', encoding='utf-8').write(s)
c = open(CSS, encoding='utf-8').read()
add = """
/* 지금 흐름: bars follow the gauge (상대 left, 우리 right) */
.mgm-r > b.t { text-align: right !important; } .mgm-r > b.u { text-align: left !important; }
.mgm-r > span > i { inset: 0 0 0 auto !important; background: linear-gradient(270deg, color-mix(in srgb, var(--acc) 70%, #000), var(--acc)) !important; }
"""
if '/* 지금 흐름: bars follow the gauge' not in c: open(CSS, 'a', encoding='utf-8').write(add)
print('ok')

# jacob "작은 로고도 좋을듯": a small crest on each side, on the gauge labels and over the bars (logo pack; the initial when none)
s = open(JS, encoding='utf-8').read()
a = "'<span class=\"mgm-l t\">상대</span><span class=\"mgm-l u\">우리</span>"
b = "'<span class=\"mgm-l t\">' + mcLogo(mineHome ? m.awayLogo : m.homeLogo, mineHome ? m.away : m.home) + '상대</span><span class=\"mgm-l u\">우리' + mcLogo(mineHome ? m.homeLogo : m.awayLogo, mineHome ? m.home : m.away) + '</span>"
if a in s:
    assert s.count(a) == 1; s = s.replace(a, b)
a = "+ '<div class=\"mgm-s\">' + row('슈팅'"
b = "+ '<div class=\"mgm-s\"><div class=\"mgm-th\"><span class=\"t\">' + mcLogo(mineHome ? m.awayLogo : m.homeLogo, mineHome ? m.away : m.home) + '<b>' + esc((mineHome ? m.away : m.home) || '상대') + '</b></span><span class=\"u\"><b>' + esc((mineHome ? m.home : m.away) || '우리') + '</b>' + mcLogo(mineHome ? m.homeLogo : m.awayLogo, mineHome ? m.home : m.away) + '</span></div>' + row('슈팅'"
if a in s:
    assert s.count(a) == 1; s = s.replace(a, b)
open(JS, 'w', encoding='utf-8').write(s)
c = open(CSS, encoding='utf-8').read()
add = """
.mgm-l { display: inline-flex; align-items: center; gap: 3px; } .mgm-l .mtc-crest { width: 14px !important; height: 14px !important; font-size: 8px; }
.mgm-th { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding-right: 37px; font-size: 11px; font-weight: 800; color: var(--muted); }
.mgm-th span { display: inline-flex; align-items: center; gap: 5px; min-width: 0; } .mgm-th b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mgm-th .u { color: var(--acc-t, var(--acc)); } .mgm-th .mtc-crest { width: 16px !important; height: 16px !important; flex: none; font-size: 9px; }
"""
if '.mgm-th {' not in c: open(CSS, 'a', encoding='utf-8').write(add)
print('ok2')
