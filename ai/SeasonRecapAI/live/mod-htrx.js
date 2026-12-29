/* Yagobi — 🩺 하프타임 처방 채점 (htrx-v1, 일레븐폼 study ①, jacob 12-13 card '1·2·3').
   In the match-end report (매치센터 › 일정 · 리포트), under the coach card: what the half-time sheet said, and whether the second
   half went that way. mod-htcheck.js keeps the half-time numbers and tips once per match (careerKey 'htrx'); this file only reads them.
   - Second-half numbers = full time − half time (FM gives match totals). Possession of the second half is an estimate (2 × full − first).
   - It grades what happened after the break, not whether the tip caused it: the line says whether the user wrote down that they changed it.
   - Loaded only for a report whose match has a half-time record (careerKey 'htrxi'), so other reports stay as light as before. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.htrx) return;
  var esc = Y.esc;
  // Fable r1 #6: each store is parsed once per render (tally walks up to 40 matches)
  var CH = { at: 0, k: '' };
  function store(d, name) { var k = Y.careerKey(d, name), now = Date.now(); if (CH.k !== Y.careerKey(d, '') || now - CH.at > 1500) { CH = { at: now, k: Y.careerKey(d, '') }; } if (!(k in CH)) { var o = null; try { o = Y.loadJson(k, null); } catch (e) { } CH[k] = o && Array.isArray(o.L) ? o.L : []; } return CH[k]; }
  function rec(d, id) { return store(d, 'htrx').filter(function (x) { return x && x.m === id; })[0] || null; }
  function all(d) { return store(d, 'htrx'); }
  function fix(d, id) { return store(d, 'htfix').filter(function (x) { return x && x.m === id; })[0] || null; }
  function full(r, mh, k) { var s = mh ? r.hStats : r.aStats; return s && s[k] != null && !isNaN(s[k]) ? +s[k] : null; }
  // the two halves for one stat: { a1, b1, a2, b2 } (a = us, b = them); null when either side is missing
  function halves(r, mh, S, k) {
    var f = null; (S.R || []).forEach(function (x) { if (x.k === k) f = x; }); if (!f) return null;
    var A = full(r, mh, k), B = full(r, !mh, k); if (A == null || B == null) return null;
    if (k === 'TotalPossession') { var a2 = Math.max(0, Math.min(100, 2 * A - f.a)); return { a1: f.a, b1: f.b, a2: a2, b2: 100 - a2, est: 1 }; }
    return { a1: f.a, b1: f.b, a2: Math.max(0, A - f.a), b2: Math.max(0, B - f.b) };
  }
  // Fable r1 #1: the tip's headline decides what it asked for (mod-htcheck build(): each add() has a fixed headline shape). Unknown → the
  //   whole balance (net xG). 역습형인데 점유 asks for space behind (our chances), not more of the ball.
  function kind(t) {
    var h = String(t.h || '');
    if (/^🧭/.test(h)) return 'net';
    if (/앞서는 중/.test(h)) return 'lead';
    if (/지는 중|버티기/.test(h)) return 'behind';
    if (/^역습형인데 점유/.test(h)) return 'att';
    if (/인데 점유 \d+%$/.test(h)) return 'poss';
    if (/^낮은 블록인데|^(xG|슈팅) [\d.]+ : [\d.]+.*밀려요$/.test(h)) return 'def';
    if (/^슈팅 \d+개, 슈팅당 xG|^유효 슈팅 \d/.test(h)) return 'shotq';
    if (/인데 무득점$/.test(h)) return 'finish';
    if (/^태클 성공/.test(h)) return 'tackle';
    if (/^전반 계획대로/.test(h)) return 'keep';
    return 'net';
  }
  var V = { up: ['✅', '나아졌어요', 'up'], same: ['➖', '비슷했어요', 'same'], dn: ['❌', '나빠졌어요', 'dn'] };
  function f2(v) { return v == null ? '–' : (+v).toFixed(2); }
  // one tip → { v: 'up'|'same'|'dn', why } from the two halves
  function grade(r, mh, S, t) {
    var us = +(mh ? r.hs : r['as']) || 0, th = +(mh ? r['as'] : r.hs) || 0, g2f = us - (+S.gf || 0), g2a = th - (+S.ga || 0);
    var xg = halves(r, mh, S, 'ExpectedGoals'), sh = halves(r, mh, S, 'TotalShots'), on = halves(r, mh, S, 'ShotsOnTarget'), ps = halves(r, mh, S, 'TotalPossession'), tk = halves(r, mh, S, 'TackleCompleted');
    var k = kind(t), out = function (v, why) { return { v: v, why: why, k: k }; }, by = function (d, lo) { return d >= lo ? 'up' : d <= -lo ? 'dn' : 'same'; };
    if (k === 'lead') return g2a === 0 ? out('up', '후반 실점 0 · ' + us + '-' + th + '로 끝') : us > th ? out('same', '후반 ' + g2a + '실점했지만 ' + us + '-' + th + ' 승리') : out('dn', '앞서다가 ' + us + '-' + th + (us === th ? ' 무승부' : ' 패배'));
    if (k === 'behind') return g2f > 0 ? out(us >= th ? 'up' : 'same', '후반 ' + g2f + '골 · ' + us + '-' + th + '로 끝') : out(g2a > 0 ? 'dn' : 'same', '후반 득점 없음' + (g2a > 0 ? ' · ' + g2a + '골 더 먹음' : ''));
    if (k === 'att' && (xg || sh)) return xg ? out(by(xg.a2 - xg.a1, 0.25), '우리 xG ' + f2(xg.a1) + ' → ' + f2(xg.a2) + (sh ? ' · 슈팅 ' + sh.a1 + ' → ' + sh.a2 : '')) : out(by(sh.a2 - sh.a1, 3), '우리 슈팅 ' + sh.a1 + ' → ' + sh.a2);
    if (k === 'poss' && ps) return out(by(ps.a2 - ps.a1, 5), '점유 ' + Math.round(ps.a1) + '% → 약 ' + Math.round(ps.a2) + '%');
    if (k === 'def' && (xg || sh)) { if (xg) return out(by(xg.b1 - xg.b2, 0.25), '상대 xG ' + f2(xg.b1) + ' → ' + f2(xg.b2) + (sh ? ' · 상대 슈팅 ' + sh.b1 + ' → ' + sh.b2 : '')); return out(by(sh.b1 - sh.b2, 3), '상대 슈팅 ' + sh.b1 + ' → ' + sh.b2); }
    if (k === 'shotq' && sh && xg) { var q1 = sh.a1 ? xg.a1 / sh.a1 : 0, q2 = sh.a2 ? xg.a2 / sh.a2 : 0; return sh.a2 ? out(by(q2 - q1, 0.03), '슈팅당 xG ' + q1.toFixed(2) + ' → ' + q2.toFixed(2) + (on ? ' · 유효 ' + on.a1 + '/' + sh.a1 + ' → ' + on.a2 + '/' + sh.a2 : '')) : out('dn', '후반 슈팅 0'); }
    if (k === 'finish') return g2f > 0 ? out('up', '후반 ' + g2f + '골') : out(xg && xg.a2 >= xg.a1 ? 'same' : 'dn', '후반에도 무득점' + (xg ? ' · xG ' + f2(xg.a2) : ''));
    if (k === 'tackle' && tk) return out(by((tk.a2 - tk.b2) - (tk.a1 - tk.b1), 3), '태클 성공 ' + tk.a1 + ':' + tk.b1 + ' → ' + tk.a2 + ':' + tk.b2);
    if (xg) { var n1 = xg.a1 - xg.b1, n2 = xg.a2 - xg.b2; return out(k === 'keep' ? (n2 - n1 <= -0.35 ? 'dn' : 'up') : by(n2 - n1, 0.3), 'xG ' + f2(xg.a1) + ':' + f2(xg.b1) + ' → ' + f2(xg.a2) + ':' + f2(xg.b2)); }
    if (sh) return out(by((sh.a2 - sh.b2) - (sh.a1 - sh.b1), 3), '슈팅 ' + sh.a1 + ':' + sh.b1 + ' → ' + sh.a2 + ':' + sh.b2);
    return null;
  }
  // season tally: main tip of every recorded match that also has a filed report
  function tally(d) {
    var L = all(d), M = {}; try { (Y.mcStore(d).list || []).forEach(function (r) { if (r && r.id) M[r.id] = r; }); } catch (e) { }
    var n = { up: 0, same: 0, dn: 0, did: 0, didUp: 0 }; L.forEach(function (S) { var r = M[S.m]; if (!r || !S.t || !S.t[0]) return; var mh = r.mineHome != null ? r.mineHome : r.home === d.club, g = grade(r, mh, S, S.t[0]); if (!g) return; n[g.v]++; if (fix(d, S.m)) { n.did++; if (g.v === 'up') n.didUp++; } });
    return n;
  }
  function has(d, id) { try { var L = Y.loadJson(Y.careerKey(d, 'htrxi'), null); return !!(L && L.indexOf && L.indexOf(id) >= 0); } catch (e) { return false; } }
  function card(d, r) {
    if (!d || !r || !r.id) return ''; css();
    var S = rec(d, r.id); if (!S || !S.t || !S.t.length) return '';
    var mh = r.mineHome != null ? r.mineHome : r.home === d.club, G = S.t.map(function (t) { return { t: t, g: grade(r, mh, S, t) }; }).filter(function (x) { return x.g; }); if (!G.length) return '';
    var m0 = G[0], v0 = V[m0.g.v], F = fix(d, r.id), subs = []; try { subs = (Y.mcOurSubs(r, mh) || []).filter(function (x) { return x.t >= 45; }); } catch (e) { }
    var rows = [['ExpectedGoals', 'xG', 2], ['TotalShots', '슈팅'], ['ShotsOnTarget', '유효 슈팅'], ['TotalPossession', '점유율', '%']].map(function (x) {
      var h = halves(r, mh, S, x[0]); if (!h) return ''; var fm = function (v) { return x[2] === 2 ? f2(v) : x[2] === '%' ? Math.round(v) + '%' : String(Math.round(v)); };
      var nd = x[2] === '%' ? h.a2 - h.a1 : (h.a2 - h.b2) - (h.a1 - h.b1), c = Math.abs(nd) < (x[2] === 2 ? 0.15 : x[2] === '%' ? 3 : 2) ? '' : nd > 0 ? 'up' : 'dn';
      return '<tr><th>' + x[1] + (h.est ? '<sup title="후반 점유율은 경기 전체와 전반으로 어림한 값이에요">≈</sup>' : '') + '</th><td>' + fm(h.a1) + (x[2] === '%' ? '' : ' : ' + fm(h.b1)) + '</td><td class="' + c + '">' + fm(h.a2) + (x[2] === '%' ? '' : ' : ' + fm(h.b2)) + '</td></tr>';
    }).join('');
    var did = F ? '✓ 하프타임에 \'' + esc(F.f || '지침') + '\' 바꿨다고 기록함' : '바꿨는지 기록은 없어요 (하프타임 표의 \'바꿨으면 눌러서 기록\')';
    var sb = subs.length ? ' · 교체 ' + subs.slice(0, 3).map(function (x) { return x.t + '′ ' + esc(Y.lastName(x.who)); }).join(', ') + (subs.length > 3 ? ' 외 ' + (subs.length - 3) : '') : '';
    var others = G.slice(1).map(function (x) { var v = V[x.g.v]; return '<li class="' + v[2] + '"><i>' + v[0] + '</i><b>' + esc(x.t.h) + '</b><span>' + esc(x.g.why) + '</span></li>'; }).join('');
    var T = tally(d), tn = T.up + T.same + T.dn;
    var tl = tn >= 3 ? '<p class="htx-sum">기록된 ' + tn + '경기 첫 처방: <b class="up">나아짐 ' + T.up + '</b> · ' + T.same + ' 비슷 · <b class="dn">나빠짐 ' + T.dn + '</b>' + (T.did ? ' · 바꾼 경기 ' + T.did + '번 중 ' + T.didUp + '번 나아짐' : '') + '</p>' : '';
    return '<div class="card gmd-c htx"><h4><span>🩺 하프타임 처방 채점</span><small>전반 ' + (+S.gf || 0) + '-' + (+S.ga || 0) + ' 때 한 말 → 후반</small></h4>'
      + '<div class="htx-main ' + v0[2] + '"><em>' + v0[0] + '</em><div><b>' + esc(m0.t.h) + '</b><span>후반에 ' + v0[1] + ' · ' + esc(m0.g.why) + '</span></div></div>'
      + '<div class="htx-mid">' + (rows ? '<table class="htx-t"><thead><tr><th></th><th>전반</th><th>후반</th></tr></thead><tbody>' + rows + '</tbody></table>' : '')
      + '<div class="htx-side"><p class="htx-did">' + did + sb + '</p>' + (others ? '<ul class="htx-o">' + others + '</ul>' : '') + '</div></div>'
      + tl + '<p class="htx-note"><button type="button" class="htx-go" data-cochat="sc">비서 성적표 ›</button> 후반 숫자 = 경기 끝 − 하프타임 · 처방 때문인지는 모르고, 후반이 그 방향으로 갔는지만 봐요</p></div>';
  }
  function css() {
    if (document.getElementById('htx-css')) return; var s = document.createElement('style'); s.id = 'htx-css';
    s.textContent = '.htx h4{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.htx h4 small{font-size:12px;color:var(--muted);font-weight:600}'
      + '.htx-main{color:var(--ink);display:flex;gap:10px;align-items:flex-start;padding:9px 11px;border-radius:9px;border:1px solid var(--line);border-left-width:4px;margin:2px 0 8px}'
      + '.htx-main em{font-style:normal;font-size:18px;line-height:1.1}.htx-main b{color:var(--ink);display:block;font-size:14px;line-height:1.3}.htx-main span{display:block;font-size:12.5px;color:var(--muted);margin-top:2px;line-height:1.35}'
      + '.htx-main.up{border-left-color:var(--uic5_14_1,#3fbf7f)}.htx-main.dn{border-left-color:var(--uic1_13_2,#e5604f)}.htx-main.same{border-left-color:var(--uin27,#8b95a5)}'
      + '.htx-mid{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 18px;align-items:start}'
      + '.htx .htx-t{border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums;width:auto!important;min-width:200px;max-width:340px;margin:0}.htx .htx-t tr,.htx .htx-t td,.htx .htx-t th{background:none}.htx-t th,.htx-t td{padding:3px 6px;text-align:right;white-space:nowrap}.htx-t th:first-child{text-align:left;color:var(--muted);font-weight:600}'
      + '.htx-t thead th{font-size:11px;color:var(--muted);font-weight:700;border-bottom:1px solid var(--line)}.htx-t td.up{color:var(--uic5_14_1,#3fbf7f);font-weight:800}.htx-t td.dn{color:var(--uic1_13_2,#e5604f);font-weight:800}.htx-t sup{font-size:10px;margin-left:1px}'
      + '.htx-did{margin:0 0 6px;font-size:12px;line-height:1.4;color:var(--ink)}.htx-o{list-style:none;margin:0;padding:0;display:grid;gap:4px}'
      + '.htx-o li{display:grid;grid-template-columns:18px minmax(0,1fr);column-gap:4px;font-size:12px;line-height:1.35}.htx-o li i{font-style:normal}.htx-o li b{font-weight:700;color:var(--ink)}.htx-o li span{grid-column:2;color:var(--muted)}'
      + '.htx-sum{margin:8px 0 0;font-size:12px;color:var(--ink)}.htx-sum b.up{color:var(--uic5_14_1,#3fbf7f)}.htx-sum b.dn{color:var(--uic1_13_2,#e5604f)}'
      + '.htx-note{margin:6px 0 0;font-size:11px;color:var(--muted);line-height:1.35}'
      + '.htx-go{float:right;margin:0 0 0 10px;padding:0;border:0;background:none;font:inherit;font-weight:700;color:var(--acc);cursor:pointer}.htx{container-type:inline-size}@container (max-width:600px){.htx-mid{grid-template-columns:minmax(0,1fr)}.htx .htx-t{min-width:0;width:100%!important;max-width:none}}';
    document.head.appendChild(s);
  }
  Y.mods.htrx = { card: card, has: has, grade: grade, tally: tally };
})();
