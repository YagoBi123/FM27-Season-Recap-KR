#!/usr/bin/env python3
"""pack-share-v1: makes the scene packs smaller without changing one pixel. Run it after build.js.

  pip install zopfli
  python3 dev/momentfx/pack.py share bund roar ...   scenes of one competition (win, title, MOM, save) keep a picture they have in common
                                                     once, in moment-<set>x.bin; each scene lists what it takes from there under "share"
  python3 dev/momentfx/pack.py squeeze [name ...]    packs both kinds (moment-*, goalfx-*) again, tighter; no name = every pack

MomentArt.cs and live/mod-momentfx.js read "share". Every result is unpacked again and compared before it is written, in both editions."""
import json, os, sys, zlib
from collections import Counter
from concurrent.futures import ProcessPoolExecutor

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
FOLDERS = [os.path.join(ROOT, d, 'infm') for d in ('ai/SeasonRecapAI', 'basic/SeasonRecap')]
KINDS = 'cwsm'


def path(name, folder=0): return os.path.join(FOLDERS[folder], name + '.bin')


def plain(name):
    with open(path(name), 'rb') as f: return zlib.decompress(f.read(), -15)


def squeeze(name, raw=None):
    import zopfli.zopfli as zopfli
    old = os.path.getsize(path(name)) if os.path.exists(path(name)) else 0
    keep = raw is None
    raw = plain(name) if keep else raw
    out = zopfli.compress(raw, numiterations=15, gzip_mode=0)[2:-4]   # the bare deflate stream: no zlib head and foot
    if zlib.decompress(out, -15) != raw: raise SystemExit(name + ': does not unpack to the same bytes')
    if keep and len(out) >= old:
        with open(path(name), 'rb') as f: out = f.read()
    for i in range(len(FOLDERS)):
        with open(path(name, i), 'wb') as f: f.write(out)
    return name, old, len(out)


def read(raw):
    """-> spec without sprites, {name: (row of the list, bytes)}"""
    size = int.from_bytes(raw[3:6], 'little'); spec = json.loads(raw[6:6 + size]); at = 6 + size; art = {}
    for row in spec.pop('sprites'):
        end = at + 1 + (raw[at] + 1) * 6 + row[1] * row[2]; art[row[0]] = (row, raw[at:end]); at = end
    if at != len(raw): raise SystemExit('pack has a tail')
    return spec, art


def write(spec, art):
    head = json.dumps({**spec, 'sprites': [row for row, _ in art]}, ensure_ascii=False, separators=(',', ':')).encode()
    return b'MX1' + len(head).to_bytes(3, 'little') + head + b''.join(b for _, b in art)


def whole(name, raw):
    """A scene with every picture it can use, also the ones that lie in the shared pack."""
    spec, art = read(raw); take = spec.pop('share', None)
    if take:
        shared = read(plain('moment-' + take[0]))[1]
        for n in take[1:]: art[n] = shared[n]
    return spec, art


def share(kind):
    names = ['moment-' + kind + k for k in KINDS if os.path.exists(path('moment-' + kind + k))]
    scenes = {n: whole(n, plain(n)) for n in names}
    count = Counter((k, json.dumps(row), b) for _, art in scenes.values() for k, (row, b) in art.items())
    best = {}   # one picture for each name: the one that saves the most
    for (k, row, b), n in count.items():
        if n > 1 and (k not in best or (n - 1) * len(b) > best[k][0]): best[k] = ((n - 1) * len(b), json.loads(row), b)
    jobs = [('moment-' + kind + 'x', write({'id': kind + 'x'}, [(v[1], v[2]) for v in best.values()]))]
    for n, (spec, art) in scenes.items():
        take = [k for k, v in best.items() if art.get(k) == (v[1], v[2])]
        if take: spec = {**spec, 'share': [kind + 'x', *take]}
        jobs.append((n, write(spec, [v for k, v in art.items() if k not in take])))
    return jobs


def main(what, names):
    if what == 'share': jobs = [j for n in names for j in share(n)]
    elif what == 'squeeze':
        every = sorted(f[:-4] for f in os.listdir(FOLDERS[0]) if f.startswith(('moment-', 'goalfx-')) and f.endswith('.bin'))
        jobs = [(n, None) for n in names or every]
    else: raise SystemExit(__doc__)
    with ProcessPoolExecutor() as pool: done = list(pool.map(squeeze, *zip(*jobs)))
    for row in done: print('%-22s %8d -> %8d' % row)
    print('sum', sum(r[1] for r in done), '->', sum(r[2] for r in done))


if __name__ == '__main__': main(sys.argv[1] if len(sys.argv) > 1 else '', sys.argv[2:])
