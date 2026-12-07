#!/usr/bin/env python3
"""plot-v1 (재미 3탄: 스토리 디렉터 · 용병술 장부 · 클럽 위키): one-line hooks in app.js / mod-paper.js / mod-subs.js (ai + basic).
Re-runnable: a hook whose marker is already in is skipped. Every anchor must appear exactly once."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
EDITS = {
 'app.js': [
  # 매치센터 › 다음 경기 (경기 전 대기 화면) 맨 위: 오늘의 줄거리
  ("      html = gmIdleDash(d, auto);\n",
   "      html = modPiece('plot', 'dir', [d]) + gmIdleDash(d, auto);   // plot-v1 오늘의 줄거리\n", "modPiece('plot', 'dir'"),
  # 매치센터 › 지난 경기: 징크스 카드 바로 뒤에 용병술 장부 (두 레이아웃 모두)
  ("      + '<div class=\"stack\">' + mcReport(d, sel) + '</div></div>' + modPiece('tale', 'jinx', [d]);   // tale-v1\n",
   "      + '<div class=\"stack\">' + mcReport(d, sel) + '</div></div>' + modPiece('tale', 'jinx', [d]) + modPiece('plot', 'boss', [d]);   // tale-v1 · plot-v1\n", "modPiece('tale', 'jinx', [d]) + modPiece('plot', 'boss', [d]);   // tale-v1 · plot-v1\n"),
  ("그래프도 같이 남아요.</p></div>' + modPiece('tale', 'jinx', [d]);   // tale-v1\n",
   "그래프도 같이 남아요.</p></div>' + modPiece('tale', 'jinx', [d]) + modPiece('plot', 'boss', [d]);   // tale-v1 · plot-v1\n", "남아요.</p></div>' + modPiece('tale', 'jinx', [d]) + modPiece('plot', 'boss'"),
  # 기록실 › 트로피룸 › 감독 연대기: [📜 연대기 | 📖 위키로 읽기]
  ("    if (state.trTab === 'chron') { setView(v, trTabs + chronHtml(d)); return; }\n",
   "    if (state.trTab === 'chron') { var wk0 = false; try { wk0 = localStorage.getItem('yagobi.chwiki') === '1'; } catch (e) { } setView(v, trTabs + '<div class=\"segs ch-wk\"><button type=\"button\" data-chwiki=\"0\" class=\"' + (wk0 ? '' : 'on') + '\">📜 연대기</button><button type=\"button\" data-chwiki=\"1\" class=\"' + (wk0 ? 'on' : '') + '\">📖 위키로 읽기</button></div>' + (wk0 ? modPiece('wiki', 'page', [d]) : chronHtml(d))); return; }   // plot-v1 클럽 위키\n", "data-chwiki=\"1\""),
  ("    if ((b = e.target.closest('[data-trtab]'))) { state.trTab = b.getAttribute('data-trtab'); renderTrophy(state.data); return; }\n",
   "    if ((b = e.target.closest('[data-trtab]'))) { state.trTab = b.getAttribute('data-trtab'); renderTrophy(state.data); return; }\n    if ((b = e.target.closest('[data-chwiki]'))) { try { localStorage.setItem('yagobi.chwiki', b.getAttribute('data-chwiki')); } catch (er) { } renderTrophy(state.data); return; }   // plot-v1\n", "closest('[data-chwiki]')"),
  # exports for mod-wiki (same numbers as the chronicle)
  ("  window.YG.hubs = HUBS;", "  window.YG.chronSeasons = chronSeasons; window.YG.seasonSortKey = seasonSortKey; window.YG.chHeadline = chHeadline;   // plot-v1\n  window.YG.hubs = HUBS;", "window.YG.chronSeasons = chronSeasons"),
 ],
 'mod-paper.js': [
  ("    var headline = pickR(rnd, H[E.tone] || H.calm);\n",
   "    var headline = pickR(rnd, H[E.tone] || H.calm);\n    try { var PLv = Y.mods.plot && Y.mods.plot.voice ? Y.mods.plot.voice(d, g) : null; if (PLv && PLv.paper && E.tone !== 'glory' && E.tone !== 'drama') headline = PLv.paper; } catch (e) { }   // plot-v1: 오늘의 줄거리 1번이 1면 헤드라인\n", "plot-v1: 오늘의 줄거리 1번이"),
 ],
 'mod-subs.js': [
  # remember (log only, nothing new sent to FM) which subs went out from 야고비 and whether it was 비서's pick
  ("          S.last = { ok: true, text: t }; S.lastAt = Date.now(); S.lastIns = pairs.map(function (p) { return p.in; });\n",
   "          S.last = { ok: true, text: t }; S.lastAt = Date.now(); S.lastIns = pairs.map(function (p) { return p.in; });\n          try { var dd = Y.state.data, kk = Y.careerKey(dd, 'subsent'), LG = Y.loadJson(kk, []) || [], dt = String((dd.liveMatch && dd.liveMatch.match && dd.liveMatch.match.date) || (dd.next && dd.next[0] && dd.next[0].date) || dd.gameDate || '').slice(0, 10); pairs.forEach(function (p) { LG.push({ date: dt, out: p.out, in: p.in, rec: S.fromRec ? 1 : 0 }); }); if (LG.length > 300) LG = LG.slice(-300); Y.saveJson(kk, LG); } catch (e) { } S.fromRec = 0;   // plot-v1 용병술 장부 (기록만)\n", "plot-v1 용병술 장부 (기록만)"),
  ("    if ((b = t.closest && t.closest('.qs-go1'))) { if (!PD || PD.el !== b || PD.out !== b.getAttribute('data-qs-out') || PD.in !== b.getAttribute('data-qs-in')) return; send([{ out: PD.out, in: PD.in }]);",
   "    if ((b = t.closest && t.closest('.qs-go1'))) { if (!PD || PD.el !== b || PD.out !== b.getAttribute('data-qs-out') || PD.in !== b.getAttribute('data-qs-in')) return; S.fromRec = 1; /* plot-v1 */ send([{ out: PD.out, in: PD.in }]);", "S.fromRec = 1; /* plot-v1 */"),
 ],
}
def run(p, edits):
    s = p.read_text(encoding='utf-8'); n0 = s
    for a, b, mark in edits:
        if mark in s: continue
        assert s.count(a) == 1, (str(p), a[:70], s.count(a))
        s = s.replace(a, b)
    if s != n0: p.write_text(s, encoding='utf-8'); print('patched', p)
    else: print('ok', p)
for sub in ('ai/SeasonRecapAI/live', 'basic/SeasonRecap/live'):
    for f, e in EDITS.items(): run(ROOT / sub / f, e)
