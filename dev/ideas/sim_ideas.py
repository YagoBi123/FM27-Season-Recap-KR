#!/usr/bin/env python3
"""Y코인 20-season Monte Carlo, mirrors econCalc/econSettle/ach/feats/channel in mod-fanchat.js (a4b02ddb).
Units: displayed Y (internal / 1000)."""
import json, random, math, sys, statistics as st

BASE = float(sys.argv[1]) if len(sys.argv) > 1 else 320.0   # 320000 internal
RUNS = int(sys.argv[2]) if len(sys.argv) > 2 else 300
CHK = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0
CHCAP = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
SEAS = 20
PLEDGE = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0   # ideas pack: expected 감독 공약 pay per season, in per-match units
TRACK = float(sys.argv[6]) if len(sys.argv) > 6 else 0.0    # ideas pack: 시즌 트랙 coins per season, in per-match units

cat = json.load(open('/tmp/eco/cat.json'))
TL = [(270, 'c'), (1130, 'r'), (3600, 'e'), (11250, 'l'), (1e18, 'm')]
def tier(p): return next(k for lim, k in TL if p <= lim)
items = [(c, i, p / 1000, sec) for c, i, n, p, sec, mul in cat if p]
gear = [(p / 1000, pct) for c, i, p, pct in [(c, i, p, None) for c, i, n, p, s, m in cat if c == 'gear' and p]]
gear = [(405, 3), (1260, 5), (2480, 6), (7200, 8), (15370, 10)]
tot = {}
for c, i, p, sec in items:
    if c == 'gear': continue
    k = 'x' if sec else tier(p); tot[k] = tot.get(k, 0) + p
GEAR = sum(g[0] for g in gear)
lower = tot['c'] + tot['r'] + tot['e']; avgL = tot['l'] / sum(1 for c, i, p, s in items if not s and c != 'gear' and tier(p) == 'l')
TARGET = {
    5: 0.65 * lower + avgL + sum(g[0] for g in gear[:4]),
    10: lower + tot['l'] + GEAR,
    17: lower + tot['l'] + GEAR + tot['m'],
}
TARGET['all'] = TARGET[17] + tot['x']

ACH_T = [0, 30, 80, 200, 500, 1200]                          # old ×100 internal → /1000
XG = {0: 30, 1: 100, 2: 250, 3: 600, 4: 1500}
FEATS = [1]*7 + [2]*19 + [3]*17 + [4]*9 + [0]*14              # grade counts from ACH_X
HID = [250, 200, 200, 200, 150, 250, 30, 300, 150]
CH_MS = [(1000, 50), (2000, 80), (5000, 150), (10000, 250), (20000, 350), (50000, 600), (100000, 1000), (200000, 1500), (500000, 2500), (1000000, 4000), (2000000, 5000), (5000000, 6000), (10000000, 8000)]

def kf(f): return f if f < 1 else f ** 0.6

CLUBS = {
  # league L, att, mood, size, (W,D,L) league, goals for in W/D/L, run-in prob, big-match share/heat, GK chance, cups list
  'weak':   dict(L=0.38, att=5000,  mood=50, size=24, wdl=(0.32, 0.27, 0.41), place=1.0, runin=0.35, bigN=3, gk=0.22, b6w=0.22,
                 cups=[(1.3, 1.6, (0.30, 0.20, 0.50)), (1.1, 1.4, (0.35, 0.15, 0.50)), (0.8, 3.5, (0.45, 0.15, 0.40))], feat=0.35, ach=1.6, subs=1.0),
  'mid':    dict(L=0.6,  att=20000, mood=55, size=24, wdl=(0.40, 0.28, 0.32), place=1.0, runin=0.15, bigN=4, gk=0.10, b6w=0.30,
                 cups=[(1.3, 1.8, (0.40, 0.15, 0.45)), (1.1, 2.0, (0.45, 0.15, 0.40))], feat=0.5, ach=1.3, subs=1.0),
  'strong': dict(L=1.0,  att=60000, mood=75, size=20, wdl=(0.65, 0.20, 0.15), place=1.25, runin=0.8, bigN=8, gk=0.0, b6w=0.50,
                 cups=[(1.8, 9.0, (0.55, 0.20, 0.25)), (1.3, 3.0, (0.70, 0.10, 0.20)), (1.1, 3.0, (0.65, 0.10, 0.25))], feat=0.65, ach=1.0, subs=1.0),
}
CLUBS['mid→up'] = dict(CLUBS['mid'], grow={4: dict(L=1.0, att=32000, mood=65, size=20, place=1.0, wdl=(0.36, 0.27, 0.37), runin=0.3, bigN=6, gk=0.04, b6w=0.3, ach=1.15, feat=0.55),
    9: dict(att=42000, place=1.25, wdl=(0.55, 0.22, 0.23), runin=0.7, cups=[(1.5, 8.0, (0.5, 0.2, 0.3)), (1.3, 3.0, (0.6, 0.1, 0.3)), (1.1, 3.0, (0.6, 0.1, 0.3))])})
CLUBS['weak→up'] = dict(CLUBS['weak'], grow={4: dict(L=0.45, att=9000, wdl=(0.4, 0.27, 0.33)), 7: dict(L=0.6, att=18000, mood=60, wdl=(0.4, 0.28, 0.32), cups=CLUBS['mid']['cups'], gk=0.1, b6w=0.3),
    11: dict(L=1.0, att=30000, size=20, wdl=(0.34, 0.27, 0.39), gk=0.05, runin=0.3, bigN=6)})

def club_factor(C):
    crowd = max(0.45, min(2, math.sqrt(C['att'] / 15000))); pop = 0.75 + C['mood'] / 200
    c0 = (C['L'] * crowd * pop * C['place']) ** 0.2
    return c0 + (1.05 - c0) * 0.8 if c0 < 1.05 else c0

def goals(r):
    lam = 2.2 if r == 'w' else 1.0 if r == 'd' else 0.6
    g = 0; p = math.exp(-lam); u = random.random(); cdf = p
    while u > cdf and g < 9: g += 1; p *= lam / g; cdf += p
    return max(g, 1) if r == 'w' else g

def season_matches(C):
    lg = C['size'] * 2 - 2; out = []
    for i in range(lg): out.append(('L', 1.0, 1.0, C['wdl'], i >= lg * 0.75))
    for f, n, wdl in C['cups']:
        k = int(n) + (1 if random.random() < n - int(n) else 0)
        for j in range(k):
            r = 1.0
            if j == k - 1 and k >= 3 and random.random() < 0.35: r = random.choice([1.2, 1.5, 2.5])
            out.append(('C', f, r, wdl, False))
    for i in range(6): out.append(('F', 0.3, 1.0, (0.5, 0.25, 0.25), False))
    return out

SUBS={}
def run(C, base):
    club = club_factor(C); earned = 1000.0   # v2 opening gift 1,000 Y
    gpct = 0; gi = 0; spentG = 0; log = []; subs = 7200; ms = 0; fcN = 0
    feats = [g for g in FEATS if random.random() < C['feat']]; random.shuffle(feats)
    ach_got = set(); per = []; res = []
    for s in range(1, SEAS + 1):
        if C.get('grow') and s in C['grow']:
            C = dict(C, **C['grow'][s]); club = club_factor(C)
        runin = random.random() < C['runin']; big = set(random.sample(range(C['size'] * 2 - 2), C['bigN']))
        fcN += random.randint(6, 10)
        for idx, (kind, f, r, wdl, late) in enumerate(season_matches(C)):
            fcF = 1 + min(0.2, fcN * 0.008)
            bp = (random.choice([1.1, 1.25, 1.5]) if kind == 'L' and idx in big else 1.0)
            rn = 1.3 if (kind == 'L' and late and runin) else 1.0
            chF = 1 + CHK * ms
            T = base * club * chF * kf(f) * r ** 0.8 * rn * fcF * (1 + gpct / 100) * bp
            w, d, l = wdl; gkr = 0; b6 = False
            if kind != 'F' and random.random() < C['gk']:
                gkr = random.choices([2, 3, 5], [0.7, 0.25, 0.05])[0]; w, d, l = 0.2, 0.25, 0.55
            elif kind == 'L' and random.random() < 6 / (C['size'] - 1):
                b6 = True; w = C['b6w']; d = 0.25; l = 1 - w - d
            u = random.random(); rr = 'w' if u < w else 'd' if u < w + d else 'l'; g = goals(rr)
            pW = w
            tot = T * {'w': 1.05, 'd': 1.0, 'l': 0.85}[rr] * (1 + 0.05 * min(6, g))
            tot += T * (0.3 * (1 - pW) if rr == 'w' else 0.15 * (1 - pW) if rr == 'd' else 0)
            if rr == 'w' and gkr: tot += T * {2: 0.1, 3: 0.2, 5: 0.35}[gkr]
            if rr == 'w' and b6: tot += T * 0.1 * (1.5 if random.random() < 0.25 else 1)
            # 감독 보너스 (≤3, 5–8%) + 비서 조언 (≤2, ≤5%)
            pm = st.mean(per[-10:]) if len(per) >= 3 else T
            extra = 0
            for _ in range(3):
                if random.random() < 0.22: extra += pm * random.choice([0.08, 0.05, 0.06])
            for _ in range(2):
                if random.random() < 0.15: extra += pm * 0.04
            earned += tot + extra; per.append(tot)
            res.append(rr)
            # channel subscribers
            if kind != 'F':
                p = 1.5 if rr == 'w' else 0.3 if rr == 'd' else 0
                if rr == 'w' and gkr: p += {2: 4, 3: 6, 5: 8}[gkr]
                if rr == 'w' and b6: p += 3
                subs = subs * (1 + p / 100) + (random.randint(5, 30) if rr == 'w' else 0)
                while ms < len(CH_MS) and subs >= CH_MS[ms][0]: earned += CH_MS[ms][1]; ms += 1
            # gear: bought once the wallet comfortably covers it (3× price earned since last buy)
            if gi < len(gear) and earned - spentG >= 3 * gear[gi][0] + spentG * 0:
                spentG += gear[gi][0]; gpct += gear[gi][1]; gi += 1
        # achievements (19 lines × 5 steps): step t reached around season t_s × club pace
        k = max(0.4, min(1, st.mean(per[-10:]) / 300))
        for line in range(19):
            for t, ts in enumerate([0.3, 1, 2.5, 5, 10], 1):
                if (line, t) not in ach_got and s >= ts * C['ach'] * random.uniform(0.6, 1.6):
                    ach_got.add((line, t)); earned += ACH_T[t] * k
        # 도전 업적 first-time (front-loaded) + 25% repeats (≈10 a season) + hidden
        nnew = max(1, len(feats) // 4) if s <= 3 else max(0, len(feats) // 10)
        for _ in range(min(nnew, len(feats))): earned += XG[feats.pop()] * k
        earned += sum(0.25 * XG[random.choice([0, 1, 2, 2, 3])] * k for _ in range(10))
        if s <= 4: earned += sum(HID) * k / 4 * 0.8
        sp = st.mean(per[-40:]); earned += sp * (PLEDGE + TRACK)
        log.append(earned); SUBS.setdefault(id(C),[]).append(subs)
    return log, spentG

def main():
    print(f'BASE {base_str()}  targets: S5 {TARGET[5]:,.0f}  S10 {TARGET[10]:,.0f}  S17 {TARGET[17]:,.0f}  all+??? {TARGET["all"]:,.0f}')
    print('catalog', {k: round(v) for k, v in tot.items()}, 'gear', GEAR)
    out = {}
    for name, C in CLUBS.items():
        runs = [run(C, BASE)[0] for _ in range(RUNS)]
        med = [st.median(r[s]for r in runs) for s in range(SEAS)]
        out[name] = med
        import collections
        sb=SUBS[id(C)]; ss=[st.median(sb[i::SEAS]) for i in range(SEAS)]; SUBS[id(C)]=[]
        print('   subs', [round(ss[i]) for i in (0,2,4,9,16,19)])
        def when(x): return next((s + 1 + (x - (med[s-1] if s else 0)) / (med[s] - (med[s-1] if s else 0)) - 1 for s in range(SEAS) if med[s] >= x), None)
        print(f"{name:8} S1 {med[0]:>8,.0f} S3 {med[2]:>8,.0f} S5 {med[4]:>8,.0f} S10 {med[9]:>9,.0f} S17 {med[16]:>9,.0f} S20 {med[19]:>9,.0f} | 10y-target@{when(TARGET[10])} 17y@{when(TARGET[17])} all@{when(TARGET['all'])}")
    json.dump(out, open('/tmp/eco/out_%d.json' % BASE, 'w'))
def base_str(): return f'{BASE*1000:,.0f}'
main()
