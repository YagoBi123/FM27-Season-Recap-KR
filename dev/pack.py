#!/usr/bin/env python3
"""weight-1227: packs infm/*.bin (raw deflate) tighter with zopfli: the same bytes come out, only the file is smaller. Needs `pip install zopfli`. Both editions.
usage: pack.py [name …]   (without names: every pack; run it after dev/momentfx/build.js or dev/goalfx/build.js)"""
import concurrent.futures as cf, pathlib, sys, zlib
import zopfli.zopfli as z
root = pathlib.Path(__file__).resolve().parents[1]; dirs = [root / d / 'infm' for d in ('ai/SeasonRecapAI', 'basic/SeasonRecap')]
def one(f):
    raw = f.read_bytes(); d = zlib.decompressobj(-15)
    try: full = d.decompress(raw) + d.flush()
    except zlib.error: return f.name, len(raw), len(raw)
    if not d.eof or d.unused_data: return f.name, len(raw), len(raw)
    out = z.compress(full, numiterations=5, gzip_mode=0)[2:-4]   # without the zlib head and tail
    if len(out) >= len(raw): return f.name, len(raw), len(raw)
    assert zlib.decompress(out, -15) == full
    for g in (x / f.name for x in dirs):
        if g.exists() and g.read_bytes() == raw: g.write_bytes(out)
    return f.name, len(raw), len(out)
if __name__ == '__main__':
    files = {f.name: f for d in dirs for f in d.glob('*.bin') if len(sys.argv) < 2 or f.stem in sys.argv[1:]}
    with cf.ProcessPoolExecutor() as p: got = list(p.map(one, files.values()))
    print(len(got), 'packs', sum(a for _, a, _ in got), '->', sum(b for *_, b in got))
