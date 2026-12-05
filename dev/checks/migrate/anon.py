# Makes the migration-test fixture from a read-only copy of a real 야고비 localStorage (ccl_chromium_reader dump) + a live.json.
# Save names → neutral names, the Bradford save (jacob's real save) and personal bits dropped. Output stays OUT of the repo.
# usage: python3 -I anon.py <ls dump.json> <live.json> <out dir>
import json, sys, gzip, re
ls, live, out = sys.argv[1], sys.argv[2], sys.argv[3]
D = json.load(open(ls, encoding='utf-8')); D = D[next(iter(D))] if all(k.startswith('http') for k in D) else D
NAMES = [('야고비 PARK - 레이턴 오리엔트', '테스트 P'), ('브라이튼 야고비 테스트', '테스트 B'), ('버밍엄 letz go', '테스트 A'), ('CHARLTON ATHLETIC', 'TEST C')]
DROP = re.compile(r'브래드포드|Bradford|coach\.photo|^yagobi\.v6\b|^yagobi\.cid$|^yagobi\.(fc\.)?ovn|"\s버밍엄"')
def an(s):
    for a, b in NAMES: s = s.replace(a, b)
    return s
o = {}
for k, v in D.items():
    if v is None or DROP.search(k): continue
    v2 = an(v)
    if '브래드포드' in v2 and k == 'yagobi.park.idx':   # the index names every parked save: take Bradford out of it
        I = json.loads(v2); I = {x: I[x] for x in I if '브래드포드' not in x}; v2 = json.dumps(I, ensure_ascii=False)
    o[an(k)] = v2
L = json.load(open(live, encoding='utf-8')); L = json.loads(an(json.dumps(L, ensure_ascii=False)))
gzip.open(out + '/v5-store.json.gz', 'wt', encoding='utf-8').write(json.dumps(o, ensure_ascii=False))
json.dump(L, open(out + '/live.json', 'w', encoding='utf-8'), ensure_ascii=False)
left = [k for k in o if '브래드포드' in k or '버밍엄 letz' in k]
print('keys', len(o), 'KB', sum(len(k) + len(v) for k, v in o.items()) * 2 // 1024, 'leftover', left[:3])
