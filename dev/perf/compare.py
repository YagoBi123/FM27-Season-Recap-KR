#!/usr/bin/env python3
"""야고비 무게 점검: compares measure.js results of two builds and writes a pass/fail report.
usage: compare.py <out dir> <base label> <head label>
  reads <out dir>/<label>.r<N>.json (one per round), writes report.md + result.json, exit 1 on FAIL."""
import json, sys, os, glob, re, statistics as S

OUT, BL, HL = sys.argv[1], sys.argv[2], sys.argv[3]
def load(lbl):
    rs = [json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(OUT, lbl + '.r*.json')))]
    if not rs: sys.exit('no results for ' + lbl)
    return rs
B, H = load(BL), load(HL)
def get(r, path):
    for k in path.split('.'):
        if not isinstance(r, dict) or k not in r: return None
        r = r[k]
    return r
def avg(rs, path):
    v = [get(r, path) for r in rs]; v = [x for x in v if isinstance(x, (int, float))]
    return (S.mean(v), (max(v) - min(v)) if len(v) > 1 else 0.0) if v else (None, 0.0)

# rule: (path, 한국어 이름, unit, rel limit, abs limit, kind) -> FAIL when head > base*(1+rel) AND head-base > abs
# AND the change is bigger than twice the base's own round-to-round spread (noise). kind 'warn' only warns.
RULES = [
    ('boot.ready_ms', '시작: 첫 화면까지', 'ms', .15, 100, 'fail'),
    ('boot.busy_ms', '시작: 처음 3초 동안 일한 시간', 'ms', .15, 150, 'fail'),
    ('boot.heap_mb', '시작: 메모리(JS)', 'MB', .15, 1.5, 'fail'),
    ('boot.dom_nodes', '시작: 화면 요소 수', '개', .20, 800, 'warn'),
    ('boot.first_ready_ms', '업데이트 후 첫 실행(데이터 옮기기 포함)', 'ms', .50, 500, 'warn'),
]
for w, nm in [('main_now', '경기 중 · 대시보드'), ('main_game', '경기 중 · 경기 화면'), ('overlay', '경기 중 · FM 위 오버레이'), ('mini', '경기 중 · 미니 창')]:
    RULES += [
        ('live.%s.cpu_pct' % w, nm + ' CPU', '%', .10, 2.0, 'fail'),
        ('live.%s.style_ms_s' % w, nm + ' 스타일 계산', 'ms/s', .20, 5, 'fail'),
        ('live.%s.script_ms_s' % w, nm + ' 스크립트', 'ms/s', .20, 5, 'fail'),
        ('live.%s.longtask_ms' % w, nm + ' 렉(50ms 넘는 작업 합)', 'ms', .30, 150, 'fail'),
        ('live.%s.janky_frames' % w, nm + ' 끊긴 프레임', '개', .50, 5, 'fail'),
        ('live.%s.heap_mb' % w, nm + ' 메모리(JS)', 'MB', .20, 3, 'fail'),
    ]
RULES += [
    ('idle.main.cpu_pct', '대기 중 · 대시보드 CPU', '%', .15, 1.5, 'fail'),
    ('idle.overlay.cpu_pct', '대기 중 · 오버레이 CPU', '%', .15, 1.0, 'fail'),
    ('views_total.longtask_ms', '화면 이동 렉 합계(전체 메뉴)', 'ms', .20, 100, 'fail'),
    ('views_total.worst_freeze_ms', '화면 이동 가장 긴 멈춤', 'ms', .30, 60, 'fail'),
    ('views_total.heap_after_gc_mb', '화면 다 돌고 난 메모리', 'MB', .15, 1.5, 'fail'),
]
HARD = [('views_total.heap_leak_mb', '화면 3바퀴 돈 뒤 메모리 증가(누수)', 'MB', 2.0), ('views_total.worst_freeze_ms', '화면 이동 멈춤 절대 한도', 'ms', 300)]

rows, fails, warns = [], [], []
def fmt(x, u):
    if x is None: return '-'
    return ('%.1f' % x if abs(x) < 100 and u in ('%', 'MB', 'ms/s') else '%d' % round(x)) + ('' if u == '개' else ' ' + u if u != '%' else '%')
for path, nm, u, rel, ab, kind in RULES:
    (b, bn), (h, hn) = avg(B, path), avg(H, path)
    if b is None or h is None: continue
    noise = max(bn, hn); d = h - b
    bad = h > b * (1 + rel) and d > ab and d > 2 * noise
    better = b > h * (1 + rel) and -d > ab
    st = ('❌' if kind == 'fail' else '⚠️') if bad else ('✅⬇' if better else '✅')
    if bad: (fails if kind == 'fail' else warns).append('%s: %s → %s' % (nm, fmt(b, u), fmt(h, u)))
    rows.append('| %s | %s | %s | %s%s | %s |' % (nm, fmt(b, u), fmt(h, u), '+' if d > 0 else '', fmt(d, u), st))
for path, nm, u, lim in HARD:
    h, _ = avg(H, path)
    if h is not None and h > lim: fails.append('%s: %s (한도 %s)' % (nm, fmt(h, u), fmt(lim, u)))

# per-screen switch table
views = sorted(set(k for r in H for k in (r.get('views') or {})) | set(k for r in B for k in (r.get('views') or {})))
vrows = []
for v in views:
    (b, bn), (h, hn) = avg(B, 'views.%s.freeze_ms' % v), avg(H, 'views.%s.freeze_ms' % v)
    if h is None: continue
    bad = b is not None and h > b * 1.3 and h - b > 50 and h - b > 2 * max(bn, hn)
    if bad: fails.append('화면 이동 [%s]: %d → %d ms' % (v, b, h))
    if h > 300: fails.append('화면 이동 [%s] 멈춤 %d ms (300 ms 넘음)' % (v, h))
    hf, _ = avg(H, 'views.%s.first_ms' % v)
    vrows.append('| %s | %s | %s | %s | %s |' % (v, '-' if b is None else '%d' % b, '%d' % h, '-' if hf is None else '%d' % hf, '❌' if bad or h > 300 else ('✅⬇' if b and b > h * 1.3 and b - h > 50 else '✅')))

# errors: anything in head that the base doesn't have (numbers and positions ignored)
norm = lambda s: re.sub(r'\d+', '#', s)
def errs(rs):
    o = {}
    for r in rs:
        for sec, a in (r.get('errors') or {}).items():
            for e in a: o.setdefault(norm(e), (sec, e))
    return o
be, he = errs(B), errs(H)
new_err = [v for k, v in he.items() if k not in be]
for sec, e in new_err: fails.append('새 에러 [%s] %s' % (sec, e))

# weight on disk
def size(rs, k): v = [r.get('files', {}).get(k) for r in rs]; v = [x for x in v if x]; return v[0] if v else None
sb, sh = size(B, 'total_kb'), size(H, 'total_kb')
if sb and sh and sh > sb * 1.10: warns.append('파일 크기 %d KB → %d KB (+%d%%)' % (sb, sh, round((sh / sb - 1) * 100)))

from entry_compare import compare_entries
entry_fails, entry_warns, entry_lines = compare_entries(OUT, BL, HL, os.environ.get('YG_REQUIRE_ENTRIES') == '1')
fails.extend(entry_fails)
warns.extend(entry_warns)
verdict = 'FAIL' if fails else 'PASS'
L = ['# 야고비 무게 점검: %s' % ('❌ 실패' if fails else '✅ 통과'), '',
     '- 이전: **%s** · 새 버전: **%s** · 반복 %d회 (각 화면 %s초)' % (BL, HL, min(len(B), len(H)), B[0].get('secs')),
     '- 연습 서버(FM 없음) · Chromium 헤드리스 · 실사용 크기 저장소(60경기 리포트, 약 6.7 MB). 절대값보다 **두 버전 차이**를 본다.', '']
if fails: L += ['## ❌ 실패 이유', ''] + ['- ' + f for f in fails] + ['']
if warns: L += ['## ⚠️ 볼 것 (실패는 아님)', ''] + ['- ' + w for w in warns] + ['']
L += ['## 항목별', '', '| 항목 | 이전 | 새 버전 | 차이 | |', '|---|---|---|---|---|'] + rows + ['']
L += ['## 화면 이동 멈춤 (메뉴별, ms · 3번 중 가운데 값)', '', '| 화면 | 이전 | 새 버전 | 새 버전 첫 이동 | |', '|---|---|---|---|---|'] + vrows + ['']
L += ['## 파일 크기', '', '| | 이전 | 새 버전 |', '|---|---|---|']
for k in ('app.js', 'app.css', 'mods', 'total_kb'):
    L.append('| %s | %s | %s |' % (k, size(B, k) or '-', size(H, k) or '-'))
L += ['', '## 에러', '', '- 새 버전 에러 %d개, 그중 이전 버전엔 없던 것 %d개' % (len(he), len(new_err))] + ['  - [%s] %s' % x for x in list(he.values())[:15]]
L += ['', '판정 규칙: 새 버전이 이전보다 (비율 한도) **그리고** (절대 한도) 이상 나쁘고, 그 차이가 반복 측정 흔들림의 2배보다 클 때만 ❌. 규칙은 `dev/perf/compare.py` 맨 위 RULES.', '',
      'FM 프레임(fps)과 야고비 ms/frame은 여기서 못 잰다 → PC 점검 `dev/perf/pc/` (README 참고).']
L.extend(entry_lines)
open(os.path.join(OUT, 'report.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
json.dump({'verdict': verdict, 'fails': fails, 'warns': warns, 'base': BL, 'head': HL}, open(os.path.join(OUT, 'result.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('\n'.join(L[:3 + len(fails) + len(warns) + 6])); print('\n=> %s  (%s)' % (verdict, os.path.join(OUT, 'report.md')))
sys.exit(1 if fails else 0)
