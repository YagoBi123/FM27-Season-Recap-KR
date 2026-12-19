/* Yagobi 6 — 🏆 베스트 11 진열장 (jacob 2026-12-05 "바인더는 진열장"). Card album tab.
   The starting XI (FM lineup; without one, the most-played eleven) stands on a pitch, each spot holding that player's
   most precious card at this club: print grade first (1/1 › /10 › /50 › /99), then rarity, then level.
   Below: the print-grade checklist and the next-best cards on the bench. Reads only the album; writes nothing. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var CSS = '.cab{container:cab/inline-size;position:relative;border-radius:14px;padding:12px 14px 14px;background:radial-gradient(120% 80% at 50% 0,rgba(var(--acc-rgb,79,141,255),.22),transparent 60%),var(--uin7, #0b1020);border:1px solid var(--line)}'
    + '#view-cards .cab-hd{background:#15253d;border-radius:8px;padding:9px 12px}#view-cards .cab-hd h3{color:#fff!important;background:none!important}#view-cards .cab-hd small{color:#d9e8ff!important;font-size:13px}#view-cards .cab-box{background:var(--bg2,#15253d);color:var(--text)}'
    + '.cab-hd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.cab-hd h3{margin:0;font-size:17px}.cab-hd small{color:var(--muted);font-size:12px}'
    + '.cab-pitch{position:relative;margin-top:10px;height:clamp(520px,68cqw,740px);border-radius:12px;overflow:hidden;background:repeating-linear-gradient(180deg,var(--uic5_8_1, #14532d) 0 9%,var(--uic5_9_1, #166534) 9% 18%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.28)}'
    + '.cab-pitch::before{content:"";position:absolute;left:50%;top:-1px;width:30%;height:13%;margin-left:-15%;border:2px solid rgba(255,255,255,.28);border-top:0}.cab-pitch::after{content:"";position:absolute;left:50%;bottom:-1px;width:30%;height:13%;margin-left:-15%;border:2px solid rgba(255,255,255,.28);border-bottom:0}'
    + '.cab-ln{position:absolute;left:0;right:0;top:50%;border-top:2px solid rgba(255,255,255,.22)}.cab-ci{position:absolute;left:50%;top:50%;width:18%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:2px solid rgba(255,255,255,.22)}'
    + '.cab-s{position:absolute;transform:translate(-50%,-50%);z-index:2}.cab-s .cab-w{width:70px;height:107px}.cab-w .ycard{transform:scale(.6);transform-origin:0 0}.cab-s .ycard.empty{opacity:.55}'
    + '.cab-tag{position:absolute;left:50%;bottom:-14px;z-index:3;transform:translateX(-50%);white-space:nowrap;font-size:10.5px;font-weight:800;padding:1px 7px;border-radius:999px;background:rgba(var(--uin5r, 2, 6, 23), .75);color:var(--uin37, #e2e8f0);border:1px solid rgba(255,255,255,.15)}'
    + '.cab-foot{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:12px;margin-top:12px}.cab-box{border:1px solid var(--line);border-radius:10px;padding:9px 12px;background:var(--soft)}.cab-box b{font-size:13px}.cab-box small{color:var(--muted);font-size:11.5px}'
    + '.cab-pr{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center;margin-top:6px;font-size:12.5px}.cab-pr i{display:block;height:6px;border-radius:3px;background:var(--line);overflow:hidden}.cab-pr i u{display:block;height:100%;background:linear-gradient(90deg,var(--uin28, #94a3b8),var(--uin37, #e2e8f0))}.cab-pr em{font-style:normal;font-weight:800;font-variant-numeric:tabular-nums}'
    + '.cab-bench .cab-w .ycard{transform:scale(.62);transform-origin:0 0}.cab-bench{display:flex;gap:6px;overflow-x:auto;margin-top:6px;padding-bottom:4px}.cab-bench .cab-w{flex:none;width:72px;height:111px}'
    + '.cab.r6 .cab-s .cab-w{width:62px;height:95px}.cab.r6 .cab-s .cab-w .ycard{transform:scale(.535)}.cab.r6 .cab-tag{bottom:-8px}'
    + '@container cab (max-width:760px){.cab-pitch{height:clamp(480px,92cqw,620px)}.cab-s .cab-w{width:52px;height:80px}.cab-s .cab-w .ycard{transform:scale(.45)}.cab-tag{font-size:9.5px;bottom:-12px}.cab-foot{grid-template-columns:1fr}.cab.r6 .cab-s .cab-w{width:47px;height:72px}.cab.r6 .cab-s .cab-w .ycard{transform:scale(.405)}.cab.r6 .cab-tag{bottom:-7px}}';
  function css() { if (document.getElementById('cab-css')) return; var s = document.createElement('style'); s.id = 'cab-css'; s.textContent = CSS; document.head.appendChild(s); }
  function grp(pos) { pos = String(pos || '').toUpperCase(); if (/GK/.test(pos)) return 0; if (/^D|WB/.test(pos)) return 1; if (/DM/.test(pos)) return 2; if (/^M/.test(pos)) return 3; if (/AM/.test(pos)) return 4; return 5; }
  function html(d, S, H) {
    css(); var esc = H.esc, T = H.CARD_T;
    var mine = H.mine || [], byN = {};
    mine.forEach(function (c) { if (c.t === 'bye') return; (byN[c.n] = byN[c.n] || []).push(c); });
    var score = function (c) { var P = H.prtOf(c), L = H.clvInfo(c, S) || {}; return (P ? (P.n === 1 ? 4000 : P.n === 10 ? 3000 : P.n === 50 ? 2000 : 1000) : 0) + (T[c.t] ? T[c.t].rar : 0) * 100 + (L.lv || 0) * 10 + (c.shiny ? 5 : 0) + (c.ovr || 0) / 100; };
    // desk9-v1 ⑯: a card the manager pinned (📌 대표 카드, card pop-up) stands first while it is still in the album; else the order above
    var PIN = {}; try { PIN = (Y.loadJson(Y.careerKey(d, 'desk9'), {}) || {}).pin || {}; } catch (e) { PIN = {}; }
    var best = function (n) { var L = byN[n]; if (!L) return null; var pk = PIN[n] && L.filter(function (c) { return c.k === PIN[n]; })[0]; return pk || L.slice().sort(function (a, b) { return score(b) - score(a); })[0]; };
    // the XI: FM's lineup (line 0 = keeper … higher = further forward, index = left/right), or the most-played eleven
    // The XI: FM's lineup as is (pos, line 0 GK … 5 ST, index = side L -2 … R +2), or the most-played eleven by position.
    // Placement is the one shared layout (YG.xiLayout, same as the dashboard · museum · paper): no layout of our own here.
    // A real lineup with one blank name still counts (that spot shows the empty card), so the true shape is never swapped for the template.
    var LU = (d.lineup || []).filter(Boolean).slice(0, 11), XI;
    if (LU.length === 11 && LU.filter(function (p) { return p.name; }).length >= 10) XI = LU.map(function (p) { return { n: p.name ? H.cleanName(p.name) : '', pos: p.pos, raw: p.raw, line: p.line, index: p.index }; });
    else {
      // No lineup from FM yet: a plain 4-3-3 filled by the most-played player for each spot (same group if nobody fits exactly).
      var PN = window.YG_LG ? window.YG_LG().posName : function (x) { return x; };
      var sq = (d.squad || []).filter(function (p) { return p.apps >= 1 && p.pos; }).sort(function (a, b) { return ((b.starts != null ? b.starts : b.apps) - (a.starts != null ? a.starts : a.apps)) || (b.apps - a.apps); });
      var G = function (p) { var q = String(PN(p.pos) || p.pos).toUpperCase(); return q === 'GK' ? 'G' : /^(CB|LB|RB|LWB|RWB|SW)$/.test(q) ? 'D' : /^(CDM|DM|CM|LM|RM|CAM)$/.test(q) ? 'M' : 'F'; };
      var TP = [['GK', 'G', /^GK$/, 0, 0], ['LB', 'D', /^(LB|LWB)$/, 1, -2], ['CB', 'D', /^CB$/, 1, -1], ['CB', 'D', /^CB$/, 1, 1], ['RB', 'D', /^(RB|RWB)$/, 1, 2], ['CM', 'M', /^(CDM|DM|CM)$/, 3, -1], ['CDM', 'M', /^(CDM|DM|CM)$/, 2, 0], ['CM', 'M', /^(CM|CAM|CDM)$/, 3, 1], ['LW', 'F', /^(LW|LM|AML)$/, 4, -2], ['ST', 'F', /^(ST|CF)$/, 5, 0], ['RW', 'F', /^(RW|RM|AMR)$/, 4, 2]];
      var used = {}, take = function (f) { for (var i = 0; i < sq.length; i++) if (!used[i] && f(sq[i])) { used[i] = 1; return sq[i]; } return null; };
      XI = TP.map(function (t) { var p = take(function (x) { return t[2].test(String(PN(x.pos) || x.pos).toUpperCase()); }) || take(function (x) { return G(x) === t[1]; }) || take(function (x) { return t[1] !== 'G' && G(x) !== 'G'; }); return p ? { n: H.cleanName(p.name), pos: t[0], line: t[3], index: t[4] } : null; }).filter(Boolean);
    }
    var rows = []; try { rows = Y.xiLayout(XI, function (p) { return { pos: p.pos, raw: p.raw, line: p.line, index: p.index }; }); } catch (e) { rows = []; }
    var nR = rows.length, spots = '';
    rows.forEach(function (row, ri) {
      var y = nR > 1 ? 11 + ri * (78 / (nR - 1)) : 50;
      row.forEach(function (q) {
        var p = q.it, c = best(p.n), P = c && H.prtOf(c), yy = y + (row.merged ? (q.deep ? 5 : -5) : 0), x = q.x != null ? q.x : 50;
        spots += '<div class="cab-s" style="left:' + x.toFixed(1) + '%;top:' + yy.toFixed(1) + '%"><div class="cab-w">' + (c ? H.cardHtml(c, S, { small: true }) : '<div class="ycard empty sm"><span>?</span><b>' + esc(H.lastName(p.n)) + '</b><small>카드 없음</small></div>') + '</div>'
          + '<span class="cab-tag">' + esc(window.YG_LG ? window.YG_LG().posName(p.pos) || p.pos || '' : p.pos || '') + (P ? ' · ' + (P.n === 1 ? '1/1' : '/' + P.n) : '') + '</span></div>';
      });
    });
    // print-grade checklist over every card of this club (one per player · kind · season)
    var U = H.uniq(mine.filter(function (c) { return c.t !== 'bye'; })), tot = U.length, nBye = H.uniq(mine).length - tot,   /* cab-cnt-v1 (PC 12-06: 284 here vs 카드 tab 286 — the 2 farewell cards carry no print number) */ cnt = { 99: 0, 50: 0, 10: 0, 1: 0 };
    U.forEach(function (c) { var P = H.prtOf(c); if (P) cnt[P.n]++; });
    var pr = [[99, 'PRISM /99'], [50, 'WAVE /50'], [10, 'GOLD /10'], [1, 'AUTO 1/1']].map(function (r) { var n = cnt[r[0]], w = tot ? Math.max(n ? 4 : 0, Math.round(100 * n / tot)) : 0; return '<span>' + r[1] + '</span><i><u style="width:' + w + '%"></u></i><em>' + n + '</em>'; }).join('');
    var inXI = {}; XI.forEach(function (p) { if (p.n) inXI[p.n] = 1; });
    var bench = Object.keys(byN).filter(function (n) { return !inXI[n]; }).map(best).filter(Boolean).sort(function (a, b) { return score(b) - score(a); }).slice(0, 7);
    // cab-form-v1 (PC 12-06: label 4-1-2-2-1 while the season's most-used shape is 4-2-3-1): the pitch is FM's XI now, so say so,
    // and name the most-used shape beside it when they differ (formation rule: summaries show the most-used shape).
    var shapeTxt = esc(d.formation || ''); try { var U0 = (Y.formUse(d) || [])[0]; if (d.formation && U0 && U0.n > 0 && U0.name !== d.formation) shapeTxt = '지금 FM 전술 ' + esc(d.formation) + ' · 가장 많이 쓴 모양 ' + esc(U0.name); } catch (e) { }
    return '<div class="cab' + (nR >= 6 ? ' r6' : '') + '"><div class="cab-hd"><h3>🏆 ' + esc(d.club || '') + ' 베스트 11 진열장</h3><small>' + shapeTxt + ' · 자리마다 그 선수의 가장 귀한 카드 (판 번호 › 희귀도 › 레벨)</small></div>'
      + '<div class="cab-pitch"><div class="cab-ln"></div><div class="cab-ci"></div>' + spots + '</div>'
      + '<div class="cab-foot"><div class="cab-box"><b>🎞️ 판 번호 모음</b> <small>모은 카드 ' + tot + '장 중' + (nBye ? ' · 작별 카드 ' + nBye + '장은 판 번호가 없어요' : '') + '</small><div class="cab-pr">' + pr + '</div></div>'
      + '<div class="cab-box"><b>🪑 벤치 진열</b> <small>선발 밖 선수 중 귀한 카드</small><div class="cab-bench">' + (bench.length ? bench.map(function (c) { return '<div class="cab-w">' + H.cardHtml(c, S, { small: true }) + '</div>'; }).join('') : '<small>아직 없어요</small>') + '</div></div></div></div>';
  }
  Y.mods.cabinet = { html: html };
})();
