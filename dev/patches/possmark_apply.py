# 15분 구간 점유율 (jacob 2026-12-02 "세모 표시는 머야 / 지면 어케 나와"): the ▲/▼ becomes a small labelled chip,
# "우리" in our colour when we had 55%+ of that period, "상대" in grey when they did; nothing when it was even.
# A tiny legend in the header says the rule.  Usage: python apply.py app.js app.css   (idempotent)
import sys
JS, CSS = sys.argv[1], sys.argv[2]
s = open(JS, encoding='utf-8').read()
a = "<s>' + (dom === 'u' ? '▲' : dom === 't' ? '▼' : '') + '</s></div>'; }"
b = "<s title=\"' + (dom === 'u' ? '이 15분 동안 우리 점유율 ' + r.us + '% (55% 이상 = 우세)' : dom === 't' ? '이 15분 동안 상대 점유율 ' + r.them + '% (55% 이상 = 우세)' : '') + '\">' + (dom === 'u' ? '우리' : dom === 't' ? '상대' : '') + '</s></div>'; }"
if a in s: s = s.replace(a, b)
else: assert b in s, 'mark not found'
a2 = "hd = '<b>15분 구간 점유율</b>"
b2 = "hd = '<b>15분 구간 점유율</b><small class=\"msr-lg\" title=\"한 구간에서 점유율 55% 이상이면 그 팀 칸에 우세 표시가 붙어요\">55%↑ 우세</small>"
if b2 not in s:
    assert s.count(a2) == 1, s.count(a2); s = s.replace(a2, b2)
open(JS, 'w', encoding='utf-8').write(s)
c = open(CSS, encoding='utf-8').read(); M = '/* possmark-v1 */'
if M not in c:
    open(CSS, 'a', encoding='utf-8').write('\n' + M + '\n.msr.poss2 { grid-template-columns: 30px minmax(0,1fr) 32px !important; }\n'
      '.msr.poss2 > s { font-size: 10px !important; line-height: 16px; border-radius: 5px; padding: 0 2px; white-space: nowrap; }\n'
      '.msr.poss2.d-u > s { background: var(--acc); color: #fff !important; } .msr.poss2.d-t > s { background: #475569; color: #e2e8f0 !important; }\n'
      '.msr-lg { margin-left: 6px; font-size: 10px; font-weight: 800; color: var(--muted); padding: 1px 6px; border: 1px solid rgba(var(--ov,255,255,255),.18); border-radius: 5px; }\n'
      '.msr-w.cc .msr-lg { display: none; }\n')
print('ok')
