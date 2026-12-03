#!/usr/bin/env python3
"""Adds the hooks for the ideas pack (mod-find / brief / pledge / xfer / track) to app.js and mod-fanchat.js.
Anchored and idempotent: run it on any copy of the live folder (repo ai/ + basic/, or the PC live build) after the
mod-*.js files are copied next to app.js. Usage: python3 apply_ideas.py <live folder> [<live folder> ...]"""
import sys, os
MARK = 'ideasPack'
HOOK_YG = ("  window.YG.hubs = HUBS; window.YG.showView = showView; window.YG.hubSync = hubSync; window.YG.navMark = navMark; "
           "window.YG.openPlayer = function (n) { state.player = n; openPlayer(n); }; // ideasPack: 찾기 · 브리핑 · 공약 · 영입 센터 · 시즌 트랙\n")
HOOK_TICK = ("    try { if (d && d.club && !isMini && !/[?&]overlay=1/.test(location.search)) ['find', 'brief', 'pledge', 'xfer', 'track'].forEach(function (n) { "
             "loadMod(n, function () { var m = window.YG.mods[n]; if (m && m.tick && state.data) m.tick(state.data); }); }); } catch (e) { } // ideasPack\n")
CAT = ("  Y.shop.catalog = function () { return SHOP.map(function (g) { var m = String(g.name || '').match(/^(\\S+)\\s+(.*)$/); "
       "return { cat: g.cat, icon: m ? m[1] : '🛍', name: m ? m[2] : g.name, items: (g.items || []).map(function (i) { return { id: i[0], name: i[1], price: Math.round((+i[2] || 0) / CUR.per), own: shOwn(g.cat, i[0]) }; }) }; }); }; // ideasPack\n"
       "  Y.shop.grant = function (n, why) { var s = fcEnsure() && shop(); if (!s || !(n > 0)) return 0; var raw = Math.round(n * CUR.per); s.earned = (s.earned || 0) + raw; s.xtra = s.xtra || {}; s.xtra[why || '보너스'] = (s.xtra[why || '보너스'] || 0) + raw; fcSave(true); return n; }; // ideasPack: 공약 · 시즌 트랙 보상 (not in s.log, so the per-match average stays)\n"
       "  Y.shop.perMatch = function () { try { fcEnsure(); return Math.round(shPerMatch() / CUR.per); } catch (e) { return 0; } }; // ideasPack\n")
def once(src, anchor, add, where='after'):
    assert src.count(anchor) == 1, ('anchor count', anchor[:60], src.count(anchor))
    i = src.index(anchor)
    if where == 'after':
        j = src.index('\n', i) + 1
        return src[:j] + add + src[j:]
    k = src.rfind('\n', 0, i) + 1
    return src[:k] + add + src[k:]
for live in sys.argv[1:]:
    p = os.path.join(live, 'app.js'); s = open(p, encoding='utf-8').read(); n0 = len(s)
    if MARK not in s:
        s = once(s, 'window.YG.labOn = labOn;', HOOK_YG)
        s = once(s, "loadMod('wall', function () { var m = window.YG.mods.wall;", HOOK_TICK)
        open(p, 'w', encoding='utf-8').write(s); print(p, 'hooked', n0, '->', len(s))
    else: print(p, 'already hooked')
    f = os.path.join(live, 'mod-fanchat.js')
    if os.path.exists(f):
        s = open(f, encoding='utf-8').read()
        if MARK not in s:
            s = once(s, 'Y.shop.sndOn = function', CAT, 'before'); open(f, 'w', encoding='utf-8').write(s); print(f, 'catalog added')
        else: print(f, 'already has catalog')
    # 🎟 시즌 트랙: limited reward items (bought only after their season, at 1.5×) + giving an item for free
    TRK = ("  Y.shop.addReq = function (cat, list) { var g = shCat(cat); if (!g || !list) return; list.forEach(function (x) { if (!x || !x[0] || shItem(cat, x[0])) return; g.items.push([String(x[0]), String(x[1]), Math.round((+x[2] || 0) * CUR.per), x[3], x[4]]); if (cat === 'flag' && x[5]) FLAG_ST[x[0]] = x[5]; }); if (SH_OPEN) shDraw(); }; // ideasTrack: price in Y코인 as shown, no curve\n"
           "  Y.shop.give = function (cat, id) { var s = fcEnsure() && shop(); if (!s || !shItem(cat, id) || shOwn(cat, id)) return false; s.own[cat + '.' + id] = 1; fcSave(true); try { shApply(); } catch (e) { } if (SH_OPEN) shDraw(); return true; }; // ideasTrack\n"
           "  Y.shop.owns = function (cat, id) { try { fcEnsure(); return shOwn(cat, id); } catch (e) { return false; } }; // ideasTrack\n")
    if os.path.exists(f):
        s = open(f, encoding='utf-8').read()
        if 'ideasTrack' not in s:
            s = once(s, 'Y.shop.sndOn = function', TRK, 'before')
            s = once(s, "    if (r === 'final') return !!(m && m.live", "    if (/^trk:/.test(r)) { try { return !!(Y.track && Y.track.sellable(r)); } catch (e) { return false; } } // ideasTrack\n", 'before')
            a = "function shReqTxt(r) { return r === 'bigday'"; assert s.count(a) == 1
            s = s.replace(a, "function shReqTxt(r) { if (/^trk:/.test(r)) { try { return Y.track.reqTxt(r); } catch (e) { return '시즌 트랙 보상 · 그 시즌이 끝난 뒤'; } } /* ideasTrack */ return r === 'bigday'")
            open(f, 'w', encoding='utf-8').write(s); print(f, 'track hooks added')
        else: print(f, 'already has track hooks')
