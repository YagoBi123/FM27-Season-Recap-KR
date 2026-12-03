#!/usr/bin/env python3
"""야고비 PC 무게 점검 (FM fps, 야고비 ms/frame, 메모리, 멈춤). Reads logs copied from jacob's PC.
  summary:  pc_report.py sum --label v5.22 --events events.log [--ylog Yagobi.log] [--samples samples.csv] [--from HH:MM] [--to HH:MM] > v5.22.json
  compare:  pc_report.py cmp base.json head.json [--md report.md]      (exit 1 on FAIL)
events.log = BepInEx\\SeasonRecap-logs\\events.log ("Yagobi frame cost" line every minute)
Yagobi.log = %LOCALAPPDATA%\\Yagobi\\Yagobi.log ([상태] memory every 10 min, [멈춤] window hangs)
samples.csv = from sample.ps1 (CPU and memory of Yagobi + its WebView2 + FM every 5 s)"""
import re, sys, json, csv, statistics as S, argparse

FC = re.compile(r'^(\d\d:\d\d:\d\d) Yagobi frame cost \(last minute(, match on)?\): (\d+) frames \((\d+) fps, game frame worst (\d+) ms, over 33 ms: (\d+)\), Yagobi average ([\d.]+) ms, worst ([\d.]+) ms, over 8 ms: (\d+)')
def inwin(t, a, b): return (not a or t[:5] >= a) and (not b or t[:5] <= b)
def summarize(a):
    lines = open(a.events, encoding='utf-8', errors='replace').read().splitlines()
    # the last game session only (a new session starts with '게임 시작')
    starts = [i for i, l in enumerate(lines) if '게임 시작' in l]
    if starts and not a.all_sessions: lines = lines[starts[-1]:]
    match_on, mins = False, []
    for l in lines:
        if re.search(r'match state \(\w+\): during=True', l): match_on = True
        elif 'match ended' in l or re.search(r'match state \(\w+\): during=False', l): match_on = False
        m = FC.match(l)
        if not m or not inwin(m.group(1), a.frm, a.to): continue
        on = bool(m.group(2)) or match_on
        mins.append(dict(t=m.group(1), match=on, frames=int(m.group(3)), fps=int(m.group(4)), gworst=int(m.group(5)), g33=int(m.group(6)), yavg=float(m.group(7)), yworst=float(m.group(8)), y8=int(m.group(9))))
    out = {'label': a.label, 'minutes': len(mins)}
    for key, sel in (('match', [m for m in mins if m['match']]), ('idle', [m for m in mins if not m['match']])):
        if not sel: continue
        fr = sum(m['frames'] for m in sel)
        out[key] = {'minutes': len(sel), 'fps_avg': round(S.mean(m['fps'] for m in sel), 1), 'fps_min': min(m['fps'] for m in sel),
                    'yagobi_ms_per_frame': round(sum(m['yavg'] * m['frames'] for m in sel) / max(1, fr), 3), 'yagobi_worst_ms': max(m['yworst'] for m in sel),
                    'yagobi_over8_total': sum(m['y8'] for m in sel), 'game_over33_per_min': round(S.mean(m['g33'] for m in sel), 1),
                    'game_worst_median_ms': int(S.median(m['gworst'] for m in sel))}
    if a.ylog:
        mem, hang = [], []
        for l in open(a.ylog, encoding='utf-8', errors='replace'):
            t = l[11:16] if re.match(r'\d{4}-\d\d-\d\d ', l) else ''
            if t and not inwin(t + ':00', a.frm, a.to): continue
            m = re.search(r'\[상태\] 정상 · 메모리 (\d+)MB', l)
            if m: mem.append(int(m.group(1)))
            m = re.search(r'\[멈춤\] 창이 ([\d.]+)초', l)
            if m: hang.append(float(m.group(1)))
        out['yagobi_exe'] = {'mem_mb_max': max(mem) if mem else None, 'hangs': len(hang), 'hang_worst_s': max(hang) if hang else 0}
    if a.samples:
        g = {}
        for r in csv.DictReader(open(a.samples, encoding='utf-8-sig')):
            k = (r['phase'], r['group']); g.setdefault(k, []).append((float(r['cpu_pct']), float(r['private_mb'])))
        out['procs'] = {'%s.%s' % k: {'cpu_avg': round(S.mean(x[0] for x in v), 1), 'mem_mb_max': round(max(x[1] for x in v))} for k, v in sorted(g.items())}
    return out

# (path, 이름, 단위, 더 나쁜 방향 +1/-1, 비율 한도, 절대 한도)
RULES = [('match.yagobi_ms_per_frame', '경기 중 야고비 ms/frame', 'ms', 1, .30, .03), ('match.fps_avg', '경기 중 FM fps 평균', 'fps', -1, .05, 4),
         ('match.yagobi_over8_total', '경기 중 야고비 8ms 넘은 프레임', '개', 1, .50, 5), ('match.game_over33_per_min', '경기 중 FM 33ms 넘은 프레임/분', '개', 1, .30, 5),
         ('idle.yagobi_ms_per_frame', '대기 중 야고비 ms/frame', 'ms', 1, .30, .03), ('idle.fps_avg', '대기 중 FM fps 평균', 'fps', -1, .05, 4),
         ('yagobi_exe.mem_mb_max', 'Yagobi.exe 메모리', 'MB', 1, .15, 8), ('yagobi_exe.hangs', '야고비 창 멈춤 횟수', '번', 1, 0, 0),
         ('procs.match.webview.mem_mb_max', '경기 중 WebView2 메모리', 'MB', 1, .15, 40), ('procs.match.webview.cpu_avg', '경기 중 WebView2 CPU', '%', 1, .20, 1.5),
         ('procs.match.yagobi.cpu_avg', '경기 중 Yagobi.exe CPU', '%', 1, .20, 1.0), ('procs.idle.webview.cpu_avg', '대기 중 WebView2 CPU', '%', 1, .20, 1.0),
         ('procs.idle.webview.mem_mb_max', '대기 중 WebView2 메모리', 'MB', 1, .15, 40),
         ('match.yagobi_worst_ms', '경기 중 야고비가 FM 한 프레임을 잡은 최대 시간', 'ms', 1, 1.0, 25), ('match.fps_min', '경기 중 FM fps 최저(분 평균)', 'fps', -1, .08, 8),
         ('procs.match.fm.cpu_avg', '경기 중 FM CPU', '%', 1, .10, 3.0), ('procs.match.fm.mem_mb_max', '경기 중 FM 메모리', 'MB', 1, .10, 300)]
def get(d, p):
    for k in p.split('.') if not p.startswith('procs.') else ['procs', p[6:]]:
        if not isinstance(d, dict) or k not in d: return None
        d = d[k]
    return d
def compare(a):
    b, h = json.load(open(a.base, encoding='utf-8')), json.load(open(a.head, encoding='utf-8'))
    rows, fails = [], []
    for p, nm, u, sgn, rel, ab in RULES:
        if p.startswith('procs.'):
            parts = p.split('.'); x, y = get(b, 'procs.' + parts[1] + '.' + parts[2]), get(h, 'procs.' + parts[1] + '.' + parts[2])
            x = x.get(parts[3]) if isinstance(x, dict) else None; y = y.get(parts[3]) if isinstance(y, dict) else None
        else: x, y = get(b, p), get(h, p)
        if x is None or y is None: continue
        d = (y - x) * sgn; bad = d > ab and d > abs(x) * rel
        if p == 'yagobi_exe.hangs': bad = y > 0
        if bad: fails.append('%s: %s → %s %s' % (nm, x, y, u))
        rows.append('| %s | %s | %s | %s |' % (nm, x, y, '❌' if bad else '✅'))
    # hard limits whatever the base did
    y = get(h, 'match.yagobi_ms_per_frame')
    if y is not None and y > 0.25: fails.append('경기 중 야고비 ms/frame %.3f (한도 0.25 ms)' % y)
    y = get(h, 'match.yagobi_worst_ms')
    if y is not None and y > 100: fails.append('경기 중 야고비 때문에 FM 프레임이 %.0f ms 멈춤 (한도 100 ms)' % y)
    y = get(h, 'yagobi_exe.hang_worst_s')
    if y: fails.append('야고비 창이 %.1f초 멈춤' % y)
    L = ['# 야고비 PC 점검 (FM): %s' % ('❌ 실패' if fails else '✅ 통과'), '', '- 이전: **%s** · 새 버전: **%s**' % (b['label'], h['label']),
         '- 경기 분: %s → %s · 대기 분: %s → %s' % (get(b, 'match.minutes'), get(h, 'match.minutes'), get(b, 'idle.minutes'), get(h, 'idle.minutes')), '']
    if fails: L += ['## ❌ 실패 이유', ''] + ['- ' + f for f in fails] + ['']
    L += ['| 항목 | 이전 | 새 버전 | |', '|---|---|---|---|'] + rows
    L += ['', '경기 장면(3D/하이라이트)에 따라 fps가 ±5 흔들린다. 같은 세이브 · 같은 경기 · 같은 속도로 잰 두 결과만 비교한다.']
    md = '\n'.join(L) + '\n'; print(md)
    if a.md: open(a.md, 'w', encoding='utf-8').write(md)
    return 1 if fails else 0

ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd', required=True)
s1 = sp.add_parser('sum'); s1.add_argument('--label', required=True); s1.add_argument('--events', required=True); s1.add_argument('--ylog'); s1.add_argument('--samples')
s1.add_argument('--from', dest='frm'); s1.add_argument('--to'); s1.add_argument('--all-sessions', action='store_true')
s2 = sp.add_parser('cmp'); s2.add_argument('base'); s2.add_argument('head'); s2.add_argument('--md')
a = ap.parse_args()
if a.cmd == 'sum': print(json.dumps(summarize(a), ensure_ascii=False, indent=1))
else: sys.exit(compare(a))
