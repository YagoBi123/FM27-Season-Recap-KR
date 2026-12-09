#!/usr/bin/env python3
"""Offline scouting grader (dev/test only, never shipped): joins a locked recommendation snapshot with a CA/PA answer key.

usage: python3 -I dev/checks/scout_grade.py <dump.json> <gold.csv> [out_dir]

  dump.json  the scouting dump (Ctrl+Alt+Shift+D in 스카우팅, mod-world dev build): its 'stages' carry, per spot x purpose,
             the starter id, every eligible man (id -> age) and the five on screen. Its SHA-256 is printed first: lock it
             before the answer key is looked at.
  gold.csv   columns uid/ca/pa (also unique_id/ability_current/ability_potential from fmsave). Joined by FM id only, never by name.

Hit rules (same as the PC rounds): now = CA >= starter CA · backup = CA >= starter CA - 10 · future = age <= 24 and PA >= starter CA.
Unscored men (no answer, conflicting answers, out of 1..200) are counted, not guessed: hits are shown as a range lo..hi.
The app never reads these files; the grade never feeds a score.
"""
import csv, hashlib, json, os, sys
from collections import defaultdict

PURPOSE = {'now': 'now', 'future': 'future', 'resale': 'resale'}


def load_gold(path):
    with open(path, newline='', encoding='utf-8-sig') as f:
        sample = f.read(4096); f.seek(0)
        rd = csv.DictReader(f, delimiter='\t' if sample.count('\t') > sample.count(',') else ',')
        cols = {c.lower().strip(): c for c in rd.fieldnames or []}
        pick = lambda *ns: next((cols[n] for n in ns if n in cols), None)
        cu, cc, cp = pick('uid', 'unique_id', 'unique id', 'id'), pick('ca', 'ability_current', 'current ability'), pick('pa', 'ability_potential', 'potential ability')
        if not (cu and cc): sys.exit('gold.csv needs uid + ca columns, got ' + ', '.join(rd.fieldnames or []))
        gold, bad = {}, defaultdict(int)
        for row in rd:
            uid = (row.get(cu) or '').strip()
            if not uid: bad['no uid'] += 1; continue
            def num(c):
                try: v = int(float((row.get(c) or '').strip()))
                except ValueError: return None
                return v if 1 <= v <= 200 else None
            ca, pa = num(cc), num(cp) if cp else None
            if uid in gold and (gold[uid][0], gold[uid][1]) != (ca, pa):
                if gold[uid] != 'conflict': bad['conflict'] += 1
                gold[uid] = 'conflict'; continue
            gold[uid] = (ca, pa)
        return {k: v for k, v in gold.items() if v != 'conflict'}, dict(bad)


def hit(purpose, ca, pa, age, st):
    """True/False, or None when it can't be scored."""
    if st is None: return None
    if purpose == 'now': return None if ca is None else ca >= st
    if purpose == 'backup': return None if ca is None else ca >= st - 10
    if purpose == 'future':
        if age is not None and age > 24: return False
        return None if pa is None else pa >= st
    return None


def main():
    if len(sys.argv) < 3: sys.exit(__doc__)
    raw = open(sys.argv[1], 'rb').read()
    print('snapshot sha256', hashlib.sha256(raw).hexdigest())
    snap = json.loads(raw.decode('utf-8'))
    gold, bad = load_gold(sys.argv[2])
    out = sys.argv[3] if len(sys.argv) > 3 else None
    by_slot, by_player = [], []
    groups = []
    for g in snap.get('stages') or []:
        groups.append(g)
        if g.get('purpose') == 'now': groups.append(dict(g, purpose='backup'))   # backup is judged on the 지금 list, like the PC rounds
    for g in groups:
        pu = g['purpose']
        if pu not in ('now', 'backup', 'future'): continue
        sid = str(g.get('starter')) if g.get('starter') is not None else None
        st = gold.get(sid, (None, None))[0] if sid else None
        elig = {str(k): v for k, v in (g.get('elig') or {}).items()}
        top = [str(x) for x in (g.get('top5') or []) if x is not None]
        def tally(ids):
            h = m = u = 0
            for i in ids:
                ca, pa = gold.get(i, (None, None))
                r = hit(pu, ca, pa, elig.get(i), st)
                if r is None: u += 1
                elif r: h += 1
                else: m += 1
            return h, m, u
        ph, pm, pu_ = tally(elig.keys()); th, tm, tu = tally(top)
        by_slot.append({'slot': g.get('slot'), 'purpose': pu, 'starter': g.get('starterName'), 'starter_ca': st, 'eligible': len(elig),
                        'pool_hits': f'{ph}..{ph + pu_}', 'pool_unscored': pu_, 'top5': len(top), 'top5_hits': f'{th}..{th + tu}', 'top5_unscored': tu,
                        'target2': 'yes' if th >= 2 else ('maybe' if th + tu >= 2 else 'no'), 'target3': 'yes' if th >= 3 else ('maybe' if th + tu >= 3 else 'no'),
                        'note': 'collection' if ph + pu_ < 2 else ('sorting' if th < 2 and ph >= 3 else '')})
        for rank, i in enumerate(top, 1):
            ca, pa = gold.get(i, (None, None)); r = hit(pu, ca, pa, elig.get(i), st)
            by_player.append({'slot': g.get('slot'), 'purpose': pu, 'rank': rank, 'uid': i, 'age': elig.get(i), 'ca': ca, 'pa': pa, 'starter_ca': st,
                              'result': 'unscored' if r is None else ('hit' if r else 'miss')})
    tot = defaultdict(lambda: [0, 0, 0])
    for r in by_slot:
        lo, hi = (int(x) for x in r['top5_hits'].split('..')); t = tot[r['purpose']]; t[0] += lo; t[1] += hi; t[2] += r['top5']
    print('answer key rows', len(gold), 'skipped', bad or '-')
    for pu, (lo, hi, n) in tot.items(): print(f'{pu:7s} TOP5 hits {lo}..{hi} / {n}')
    for r in by_slot: print('  ', r['slot'], r['purpose'], 'starter', r['starter_ca'], 'pool', r['pool_hits'], '/', r['eligible'], '· top5', r['top5_hits'], '/', r['top5'], r['note'])
    if out:
        os.makedirs(out, exist_ok=True)
        for name, rows in (('by_slot.csv', by_slot), ('by_player.csv', by_player)):
            if not rows: continue
            with open(os.path.join(out, name), 'w', newline='', encoding='utf-8') as f:
                w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)


if __name__ == '__main__':
    main()
