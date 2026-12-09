#!/usr/bin/env python3
"""tale-v1 (재미 기능 2탄): one-line hooks for mod-tale.js in app.js (ai + basic). Re-runnable (skips hooks already in)."""
import sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
HOOKS = [
  # (anchor, insert-after-anchor text, marker)
  ("// ideasPack\n", "    try { if (d && d.club && !isMini && !/[?&]overlay=1/.test(location.search) && !matchOnNow()) loadMod('tale', function () { var m = window.YG.mods.tale; if (m && state.data) m.tick(state.data); }); } catch (e) { } // tale-v1 재미 2탄 (경기 중엔 안 불러옴)\n", "tale-v1 재미 2탄 (경기 중엔"),
]
REPL = [
  # squad: folded 선수 서사 card after the injuries piece
  ("      + modPiece('insight', 'injuries', [d]);\n", "      + modPiece('insight', 'injuries', [d]) + modPiece('tale', 'arcs', [d]);   // tale-v1\n", "modPiece('tale', 'arcs'"),
  # records: folded 기록 추격전 card at the end
  ("    html += safeCard(function () { return h2hCard(d); });\n    v.innerHTML = html ||", "    html += safeCard(function () { return h2hCard(d); }) + modPiece('tale', 'chase', [d]);   // tale-v1\n    v.innerHTML = html ||", "modPiece('tale', 'chase'"),
  # matches: folded 징크스 card at the end (both layouts)
  ("      + '<div class=\"stack\">' + mcReport(d, sel) + '</div></div>';\n", "      + '<div class=\"stack\">' + mcReport(d, sel) + '</div></div>' + modPiece('tale', 'jinx', [d]);   // tale-v1\n", "modPiece('tale', 'jinx'"),
  ("야고비를 켜 두면 경기 흐름 그래프도 같이 남아요.</p></div>';\n      return;", "야고비를 켜 두면 경기 흐름 그래프도 같이 남아요.</p></div>' + modPiece('tale', 'jinx', [d]);   // tale-v1\n      return;", "그래프도 같이 남아요.</p></div>' + modPiece('tale', 'jinx'"),
  # exports
  ("  window.YG.hubs = HUBS;", "  window.YG.recordMatches = recordMatches; window.YG.lgAll = lgAll; window.YG.teamLogo = teamLogo;   // tale-v1\n  window.YG.hubs = HUBS;", "window.YG.recordMatches = recordMatches; window.YG.lgAll"),
]
def run(p):
    s = p.read_text(encoding='utf-8'); n0 = s
    for a, ins, mark in HOOKS:
        if mark in s: continue
        i = s.find(a); assert i >= 0 and s.count(a) == 1, (p, a)
        s = s[:i + len(a)] + ins + s[i + len(a):]
    for a, b, mark in REPL:
        if mark in s: continue
        assert s.count(a) == 1, (p, a[:60], s.count(a))
        s = s.replace(a, b)
    if s != n0: p.write_text(s, encoding='utf-8'); print('patched', p)
    else: print('ok', p)
for sub in ('ai/SeasonRecapAI/live', 'basic/SeasonRecap/live'):
    run(ROOT / sub / 'app.js')
