/* Yagobi 6 — 🏆 베스트 11 진열장 (jacob 2026-12-05 "바인더는 진열장"). Card album tab.
   The starting XI (FM lineup; without one, the most-played eleven) stands on a pitch, each spot holding that player's
   most precious card at this club: print grade first (1/1 › /10 › /50 › /99), then rarity, then level.
   Below: the print-grade checklist and the next-best cards on the bench. Reads only the album; writes nothing. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var CSS = '.cab{position:relative;border-radius:14px;padding:12px 14px 14px;background:radial-gradient(120% 80% at 50% 0,rgba(var(--acc-rgb,79,141,255),.22),transparent 60%),#0b1020;border:1px solid var(--line)}'
    + '.cab-hd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.cab-hd h3{margin:0;font-size:17px}.cab-hd small{color:var(--muted);font-size:12px}'
    + '.cab-pitch{position:relative;margin-top:10px;height:clamp(520px,62vw,700px);border-radius:12px;overflow:hidden;background:repeating-linear-gradient(180deg,#14532d 0 9%,#166534 9% 18%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.28)}'
    + '.cab-pitch::before{content:"";position:absolute;left:50%;top:-1px;width:30%;height:13%;margin-left:-15%;border:2px solid rgba(255,255,255,.28);border-top:0}.cab-pitch::after{content:"";position:absolute;left:50%;bottom:-1px;width:30%;height:13%;margin-left:-15%;border:2px solid rgba(255,255,255,.28);border-bottom:0}'
    + '.cab-ln{position:absolute;left:0;right:0;top:50%;border-top:2px solid rgba(255,255,255,.22)}.cab-ci{position:absolute;left:50%;top:50%;width:18%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:2px solid rgba(255,255,255,.22)}'
    + '.cab-s{position:absolute;transform:translate(-50%,-50%);z-index:2}.cab-s .cab-w{width:70px;height:107px}.cab-w .ycard{transform:scale(.6);transform-origin:0 0}.cab-s .ycard.empty{opacity:.55}'
    + '.cab-tag{position:absolute;left:50%;bottom:-14px;z-index:3;transform:translateX(-50%);white-space:nowrap;font-size:10.5px;font-weight:800;padding:1px 7px;border-radius:999px;background:rgba(2,6,23,.75);color:#e2e8f0;border:1px solid rgba(255,255,255,.15)}'
    + '.cab-foot{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:12px;margin-top:12px}.cab-box{border:1px solid var(--line);border-radius:10px;padding:9px 12px;background:var(--soft)}.cab-box b{font-size:13px}.cab-box small{color:var(--muted);font-size:11.5px}'
    + '.cab-pr{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center;margin-top:6px;font-size:12.5px}.cab-pr i{display:block;height:6px;border-radius:3px;background:var(--line);overflow:hidden}.cab-pr i u{display:block;height:100%;background:linear-gradient(90deg,#94a3b8,#e2e8f0)}.cab-pr em{font-style:normal;font-weight:800;font-variant-numeric:tabular-nums}'
    + '.cab-bench .cab-w .ycard{transform:scale(.62);transform-origin:0 0}.cab-bench{display:flex;gap:6px;overflow-x:auto;margin-top:6px;padding-bottom:4px}.cab-bench .cab-w{flex:none;width:72px;height:111px}'
    + '@container (max-width:700px){.cab-foot{grid-template-columns:1fr}}';
  function css() { if (document.getElementById('cab-css')) return; var s = document.createElement('style'); s.id = 'cab-css'; s.textContent = CSS; document.head.appendChild(s); }
  function grp(pos) { pos = String(pos || '').toUpperCase(); if (/GK/.test(pos)) return 0; if (/^D|WB/.test(pos)) return 1; if (/DM/.test(pos)) return 2; if (/^M/.test(pos)) return 3; if (/AM/.test(pos)) return 4; return 5; }
  function html(d, S, H) {
    css(); var esc = H.esc, T = H.CARD_T;
    var mine = H.mine || [], byN = {};
    mine.forEach(function (c) { if (c.t === 'bye') return; (byN[c.n] = byN[c.n] || []).push(c); });
    var score = function (c) { var P = H.prtOf(c), L = H.clvInfo(c, S) || {}; return (P ? (P.n === 1 ? 4000 : P.n === 10 ? 3000 : P.n === 50 ? 2000 : 1000) : 0) + (T[c.t] ? T[c.t].rar : 0) * 100 + (L.lv || 0) * 10 + (c.shiny ? 5 : 0) + (c.ovr || 0) / 100; };
    var best = function (n) { var L = byN[n]; if (!L) return null; return L.slice().sort(function (a, b) { return score(b) - score(a); })[0]; };
    // the XI: FM's lineup (line 0 = keeper … higher = further forward, index = left/right), or the most-played eleven
    var XI = (d.lineup || []).filter(function (p) { return p && p.name; }).slice(0, 11).map(function (p) { return { n: H.cleanName(p.name), pos: p.pos, line: p.line, ix: p.index }; });
    if (XI.length < 11) {
      var sq = (d.squad || []).filter(function (p) { return p.apps >= 1; }).sort(function (a, b) { return (b.starts || b.apps) - (a.starts || a.apps); });
      var gk = sq.filter(function (p) { return grp(p.pos) === 0; }).slice(0, 1), rest = sq.filter(function (p) { return grp(p.pos) !== 0; }).slice(0, 10);
      var rows = {}; rest.forEach(function (p) { var g = grp(p.pos); (rows[g] = rows[g] || []).push(p); });
      XI = gk.map(function (p) { return { n: H.cleanName(p.name), pos: p.pos, line: 0, ix: 0 }; });
      Object.keys(rows).sort().forEach(function (g, li) { var L = rows[g]; L.forEach(function (p, i) { XI.push({ n: H.cleanName(p.name), pos: p.pos, line: li + 1, ix: (i - (L.length - 1) / 2) * (L.length > 3 ? 1 : 1.4) }); }); });
    }
        // left → right by FM's index within each line, spread evenly (FM's numbers differ between builds)
    var lines = {}; XI.forEach(function (p) { (lines[p.line || 0] = lines[p.line || 0] || []).push(p); });
    Object.keys(lines).forEach(function (k) { var L = lines[k].sort(function (a, b) { return (a.ix || 0) - (b.ix || 0); }), n = L.length, w = n >= 5 ? 80 : n === 4 ? 72 : n === 3 ? 50 : n === 2 ? 30 : 0; L.forEach(function (p, i) { p.x = n === 1 ? 50 : 50 - w / 2 + i * w / (n - 1); }); });
    var used = Object.keys(lines).map(Number).sort(function (a, b) { return a - b; });
    var spots = XI.map(function (p) {
      var c = best(p.n), x = p.x, y = 88 - used.indexOf(p.line || 0) * (78 / Math.max(1, used.length - 1));
      var P = c && H.prtOf(c);
      return '<div class="cab-s" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%"><div class="cab-w">' + (c ? H.cardHtml(c, S, { small: true }) : '<div class="ycard empty sm"><span>?</span><b>' + esc(H.lastName(p.n)) + '</b><small>카드 없음</small></div>') + '</div>'
        + '<span class="cab-tag">' + esc(String(p.pos || '').replace(/\s.*/, '')) + (P ? ' · ' + (P.n === 1 ? '1/1' : '/' + P.n) : '') + '</span></div>';
    }).join('');
    // print-grade checklist over every card of this club (one per player · kind · season)
    var U = H.uniq(mine.filter(function (c) { return c.t !== 'bye'; })), tot = U.length, cnt = { 99: 0, 50: 0, 10: 0, 1: 0 };
    U.forEach(function (c) { var P = H.prtOf(c); if (P) cnt[P.n]++; });
    var pr = [[99, 'PRISM /99'], [50, 'WAVE /50'], [10, 'GOLD /10'], [1, 'AUTO 1/1']].map(function (r) { var n = cnt[r[0]], w = tot ? Math.max(n ? 4 : 0, Math.round(100 * n / tot)) : 0; return '<span>' + r[1] + '</span><i><u style="width:' + w + '%"></u></i><em>' + n + '</em>'; }).join('');
    var inXI = {}; XI.forEach(function (p) { inXI[p.n] = 1; });
    var bench = Object.keys(byN).filter(function (n) { return !inXI[n]; }).map(best).filter(Boolean).sort(function (a, b) { return score(b) - score(a); }).slice(0, 7);
    return '<div class="cab"><div class="cab-hd"><h3>🏆 ' + esc(d.club || '') + ' 베스트 11 진열장</h3><small>' + esc(d.formation || '') + ' · 자리마다 그 선수의 가장 귀한 카드 (판 번호 › 희귀도 › 레벨) · 스샷 찍기 좋게</small></div>'
      + '<div class="cab-pitch"><div class="cab-ln"></div><div class="cab-ci"></div>' + spots + '</div>'
      + '<div class="cab-foot"><div class="cab-box"><b>🎞️ 판 번호 모음</b> <small>모은 카드 ' + tot + '장 중</small><div class="cab-pr">' + pr + '</div></div>'
      + '<div class="cab-box"><b>🪑 벤치 진열</b> <small>선발 밖 선수 중 귀한 카드</small><div class="cab-bench">' + (bench.length ? bench.map(function (c) { return '<div class="cab-w">' + H.cardHtml(c, S, { small: true }) + '</div>'; }).join('') : '<small>아직 없어요</small>') + '</div></div></div></div>';
  }
  Y.mods.cabinet = { html: html };
})();
