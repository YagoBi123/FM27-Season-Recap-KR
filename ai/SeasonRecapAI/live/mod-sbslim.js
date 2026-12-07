/* 야고비 6 · 슬림 점수판 (sb-slim-v1) — from the 6 design hand-off; loaded by mod-rooms only under 6 during our live match.
 * Input: d.liveMatch.match (LiveMatch.Detail): home, away, hs, as, time, period, mineHome, live, done,
 *        hStats/aStats {TotalShots, ExpectedGoals, TotalPossession, YellowCards, RedCards, ...}, hInc/aInc [{type,time,p,p2}].
 * Call AFTER spoilGate(d) so held-back goals are already out of hInc/aInc and the score.
 * 데이터 중계 look (sb-tv-v1): one 60px bar + a 34px stats strip; goal/card/sub cards replace the strip for 4–8 s + an "이닝" linescore (15-min blocks) that opens on click or at half-time.
 * Weight: no timers while idle except the one 8 s strip timeout; re-renders only when the signature changes.
 * Optional: opts.winP = {w,d,l} in % from the shared calculator; the chip is hidden when absent (no own maths here).
 * Inside app.js, swap kind()/minute() for mcIncKind / mcIncMin / mcMinute and half() for mcHalf.
 */
(function () {
  var Y = window.YG; if (!Y || Y.sbSlim) return;
  // styles ride with this file (loaded only during our live match under 6), so the startup CSS stays as it was
  var CSS = ".sbs{--sbs-opp:#5b8fd9;font-variant-numeric:tabular-nums}\n.sbd-wrap{display:flex;flex-direction:column;gap:2px}\n.sbs-bar{position:relative;display:flex;align-items:stretch;height:60px;color:#fff;border-radius:4px;cursor:pointer;font-size:17px;background:linear-gradient(90deg,color-mix(in srgb,var(--hc) 34%,transparent) 0,transparent 34%,transparent 66%,color-mix(in srgb,var(--ac) 34%,transparent) 100%),var(--skbg,#0e1116);box-shadow:0 2px 10px rgba(0,0,0,.35)}\n.sbs-bar>span{display:flex;align-items:center;gap:10px;padding:0 16px;white-space:nowrap}\n.sbs-clk{font-weight:850;font-size:20px;color:var(--skac,var(--acc));min-width:92px;background:rgba(0,0,0,.35);justify-content:center;border-right:1px solid #2a2f37;gap:6px!important}\n.sbs-clk i{width:8px;height:8px;border-radius:50%;background:var(--skac,var(--acc))}\n.sbs-clk .xt{font-style:normal;background:var(--skac,var(--acc));color:#111;font-size:14px;padding:2px 6px;border-radius:2px}\n.sbs-bar.ht .sbs-clk,.sbs-bar.done .sbs-clk{color:#cfd5dd}\n.sbs-tm{flex:1;font-weight:800;font-size:19px;min-width:0}\n.sbs-tm.h{justify-content:flex-end}\n.sbs-tm .nm{overflow:hidden;text-overflow:ellipsis}\n.sbs-tm.me .nm{font-weight:850}\n.sbs-tm .cb{width:5px;height:34px;border-radius:1px;flex:none;background:var(--hc)}\n.sbs-tm.a .cb{background:var(--ac)}\n.sbs-tm em{font-style:normal;display:inline-flex;gap:3px;align-items:center;font-size:12px;color:#cfd5dd}\n.yc{display:inline-block;width:10px;height:14px;border-radius:1.5px;background:#f5c518;flex:none}\n.yc.rc{background:#e5262f}\n.sbs-cr{position:relative;width:34px;height:34px;flex:none;display:inline-grid;place-items:center}\n.sbs-cr img{position:absolute;inset:0;width:34px;height:34px;object-fit:contain}\n.sbs-ini{font-style:normal;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:14px;font-weight:800;background:#252b33;color:#cfd5dd}\n.sbs-sc{font-size:36px;font-weight:900;gap:0!important;padding:0!important;background:rgba(0,0,0,.3)}\n.sbs-sc u{text-decoration:none;min-width:48px;height:100%;display:grid;place-items:center}\n.sbs-sc b{font-weight:500;font-size:24px;color:#7b838d;padding:0 2px}\n.sbs-bar.g-h .sbs-sc u.h{background:var(--hc)}.sbs-bar.g-a .sbs-sc u.a{background:var(--ac)}\n.sbs-wp{flex-direction:column;align-items:stretch!important;justify-content:center;gap:5px!important;width:168px;border-left:1px solid #2a2f37;font-size:12px;color:#cfd5dd;font-weight:700;background:rgba(0,0,0,.35)}\n.sbs-wp b{color:#fff;font-size:22px;margin-left:6px;vertical-align:-2px}\n.sbs-wp .tr{height:6px!important}\n.sbs-wp .tr{display:flex;height:5px;border-radius:2px;overflow:hidden;background:#2a2f37}\n.sbs-wp .tr i{display:block;background:#36c98a}.sbs-wp .tr i.d{background:#7b838d}\n.sbs-more{font-size:12.5px;font-weight:700;color:#cfd5dd;border-left:1px solid #2a2f37;background:rgba(0,0,0,.35)}\n.sbs-bar:hover .sbs-more{color:#fff}\n.sbs-st{display:flex;background:var(--skbg,#0e1116)!important;align-items:center;gap:12px;height:34px;padding:0 16px;width:max-content;max-width:100%;background:#0e1116;color:#a3abb5;font-size:14px;font-weight:600;border-radius:0 0 3px 3px}\n.sbs-st b{color:#fff;margin-left:4px}\n.sbs-st i{width:1px;height:12px;background:#2a2f37}\n.sbs-ev{display:flex;align-items:center;gap:8px;height:40px;padding:0 16px;width:max-content;max-width:100%;background:#f4f5f7;color:#111;font-size:16px;font-weight:600;border-left:5px solid var(--ec);border-radius:0 3px 3px 0;animation:sbsIn .35s ease-out 1}\n.sbs-ev b{font-weight:850}\n.sbs-ev small{color:#4b5563;font-size:14px;font-weight:600}\n.sbs-ev small b{color:#111}\n.sbs-ev .in{color:#14a05a}.sbs-ev .out{color:#d93636}\n@keyframes sbsIn{0%{opacity:0;transform:translateY(-6px)}100%{opacity:1;transform:none}}\n.sbs-open{border:1px solid var(--line);border-radius:4px;margin-top:4px;padding:4px 10px 8px}\n.sbs-ls{width:100%;border-collapse:collapse;font-size:13px}\n.sbs-ls th{font-size:11px;color:var(--muted);font-weight:700;padding:6px 0 4px;text-align:center;border-bottom:1px solid var(--line)}\n.sbs-ls td{text-align:center;height:28px;color:var(--muted)}\n.sbs-ls td.nm{text-align:left;font-weight:700;color:var(--ink);width:150px}\n.sbs-ls .sep{border-left:1px solid var(--line);color:var(--ink);font-weight:800}\n.sbs-ls td.sep~td{color:var(--ink);font-weight:700}\n.sbs-ls .now{background:color-mix(in srgb,var(--acc) 8%,transparent)}\n.sbs-ls .fut{opacity:.35}\n.sbs-ls .gl{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--acc);margin-left:4px;vertical-align:1px}\n.sbs-ls .gl.a{background:var(--sbs-opp)}\n.sbs-note{font-size:11px;color:var(--muted);margin-top:4px}\n.sbs.sbs-pulse .sbs-sc u{animation:sbsP .6s ease-out 1}\n@keyframes sbsP{0%{transform:scale(1.15)}100%{transform:none}}\n@media (prefers-reduced-motion:reduce){.sbs.sbs-pulse .sbs-sc u,.sbs-ev{animation:none}}\nbody.ysk-sbst-arcade .sbs{--skbg:#0d0b24;--skac:#ffe066}body.ysk-sbst-aurora .sbs{--skbg:linear-gradient(90deg,#030a1a,#0b2433 50%,#030a1a);--skac:#5effc4}body.ysk-sbst-bcast .sbs{--skbg:linear-gradient(180deg,#1b2438,#0b1020);--skac:#ffffff}body.ysk-sbst-champ .sbs{--skbg:radial-gradient(80% 120% at 50% 0%,#1e3a8a 0,#0b1b4d 60%,#050d26 100%);--skac:#f2c94c}body.ysk-sbst-chrome .sbs{--skbg:linear-gradient(180deg,#5b636e,#2a2f37 60%,#1d2127);--skac:#f6f8fb}body.ysk-sbst-cosmic .sbs{--skbg:radial-gradient(90% 140% at 50% 0%,#1e0b46,#090418 70%);--skac:#fde68a}body.ysk-sbst-dragon .sbs{--skbg:radial-gradient(100% 80% at 50% 110%,#5a0d06 0,#14080a 60%);--skac:#ffb21e}body.ysk-sbst-eclipse .sbs{--skbg:radial-gradient(40% 160% at 50% 50%,#1a1a22,#020205 70%);--skac:#fffbe8}body.ysk-sbst-flame .sbs{--skbg:radial-gradient(120% 90% at 50% 120%,#7a1405 0,#2a0703 55%,#120302 100%);--skac:#ffb21e}body.ysk-sbst-flat .sbs{--skbg:#14161c;--skac:#ffffff}body.ysk-sbst-galaxy .sbs{--skbg:radial-gradient(90% 140% at 50% 0%,#3b1d7a,#000 75%);--skac:#fde68a}body.ysk-sbst-glitch .sbs{--skbg:#07040f;--skac:#00fff0}body.ysk-sbst-gold .sbs{--skbg:linear-gradient(180deg,#2a1d06,#120c02);--skac:#f2c94c}body.ysk-sbst-holo .sbs{--skbg:linear-gradient(115deg,#1a1630,#3b1d4a 35%,#0f3a4a 60%,#3a3510);--skac:#aef6ff}body.ysk-sbst-ice .sbs{--skbg:radial-gradient(120% 80% at 50% 0%,#1e5a86,#0a1f33 70%);--skac:#f0fbff}body.ysk-sbst-led .sbs{--skbg:#050505;--skac:#ffcf5a}body.ysk-sbst-neon .sbs{--skbg:#120a18;--skac:#ff3df2}body.ysk-sbst-night .sbs{--skbg:linear-gradient(180deg,#050914,#0b1426 70%);--skac:#86efac}body.ysk-sbst-phoenix .sbs{--skbg:radial-gradient(60% 130% at 50% 40%,#7a1a04 0,#2a0602 55%,#0b0202 100%);--skac:#ffb21e}body.ysk-sbst-sakura .sbs{--skbg:linear-gradient(90deg,#3a1530,#7a2a52 60%,#a8487a);--skac:#ffc2dc}body.ysk-sbst-scarf .sbs{--skbg:linear-gradient(180deg,#0b1426,#141d33 60%,#0b1020);--skac:#ffffff}body.ysk-sbst-storm .sbs{--skbg:radial-gradient(60% 120% at 20% 0%,#3a4660 0,#0a0d16 70%);--skac:#9cc4ff}body.ysk-sbst-synth .sbs{--skbg:linear-gradient(180deg,#1a0638 0,#4a0b5e 55%,#8a1a5a);--skac:#ff8a3d}body.ysk-sbst-neon .sbs-bar{box-shadow:inset 0 2px 0 #ff3df2,inset 0 -2px 0 #2bf0ff}body.ysk-sbst-glitch .sbs-sc u{text-shadow:2px 0 #ff00c8,-2px 0 #00fff0}body.ysk-sbst-led .sbs-sc,body.ysk-sbst-led .sbs-clk{font-family:Consolas,monospace;color:#ffcf5a}body.ysk-sbst-scarf .sbs-bar{box-shadow:inset 0 -4px 0 var(--hc)}body.ysk-sbst-chrome .sbs-bar{box-shadow:inset 0 1px 0 rgba(255,255,255,.45)}body.ysk-sbst-gold .sbs-bar,body.ysk-sbst-champ .sbs-bar{box-shadow:inset 0 0 0 1px rgba(242,201,76,.55)}body.ysk-sb-gold .sbs-bar::before{box-shadow:0 0 0 2px #fbbf24,0 0 14px rgba(251,191,36,.35)}body.ysk-sb-neon .sbs-bar::before{box-shadow:0 0 0 2px #00e5ff,0 0 12px rgba(0,229,255,.6),0 0 24px rgba(255,61,189,.35)}body.ysk-sb-carbon .sbs-bar::before{box-shadow:0 0 0 3px #1b1d22,0 0 0 4px #3a3e48,0 6px 16px rgba(0,0,0,.45)}body.ysk-sb-holo .sbs-bar::before{box-shadow:0 0 0 2px rgba(255,255,255,.55),0 0 18px rgba(160,120,255,.45)}body.ysk-sb-ruby .sbs-bar::before{box-shadow:0 0 0 2px #e11d48,0 0 14px rgba(225,29,72,.5)}body.ysk-sb-sapphire .sbs-bar::before{box-shadow:0 0 0 2px #2563eb,0 0 14px rgba(37,99,235,.5)}body.ysk-sb-diamond .sbs-bar::before{box-shadow:0 0 0 2px #e0f2fe,0 0 16px rgba(240,171,252,.5)}body.ysk-sb-carbon .sbs-bar{background-image:linear-gradient(90deg,color-mix(in srgb,var(--hc) 34%,transparent) 0,transparent 34%,transparent 66%,color-mix(in srgb,var(--ac) 34%,transparent) 100%),repeating-linear-gradient(45deg,rgba(0,0,0,.25) 0 3px,rgba(255,255,255,.03) 3px 6px)}.sbs.sbs-pulse .sbs-bar{animation:sbsF .6s ease-out 1}@keyframes sbsF{0%{filter:brightness(1.35)}100%{filter:none}}@media (prefers-reduced-motion:reduce){.sbs.sbs-pulse .sbs-bar{animation:none}}.sbs-eng{display:none}body[class*=\"ysk-engr-\"] .sbs-eng{display:block;margin-left:auto;align-self:center}body[class*=\"ysk-engr-\"] .sbs-eng::after{content:var(--ysk-engr,\"\");white-space:pre;display:block;text-align:right;font:700 10.5px/1.45 inherit;letter-spacing:1px;color:#d8bf7d;padding:3px 10px;border:1px solid #6d5626;border-radius:3px;background:linear-gradient(90deg,rgba(20,14,4,.85),rgba(40,30,10,.92))}body.ysk-engr-cup .sbs-eng::after{border-color:#8a6d2a;color:#f0d68a}body.ysk-engr-unb .sbs-eng::after{border-color:#8fa6b6;color:#e4f0f8;background:linear-gradient(90deg,rgba(14,18,24,.85),rgba(30,40,50,.92))}.sbs-under{display:flex;align-items:flex-start;gap:10px}body[class*=\"ysk-sb-\"] .sbs-bar::before{content:\"\";position:absolute;inset:0;border-radius:inherit;pointer-events:none}";
  function css() { if (document.getElementById('sbtv-css')) return; var st = document.createElement('style'); st.id = 'sbtv-css'; st.textContent = CSS; document.head.appendChild(st); }
  var S = { key: '', sig: '', goals: -1, strip: null, stripT: 0, open: false, shots: {}, seen: null, men: null, lastW: null, col: {} };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function kind(t) { t = String(t || ''); if (t === '1') return 'goal'; if (t === '38') return 'yellow'; return /own|자책/i.test(t) ? 'og' : /pen.*miss|실축/i.test(t) ? '' : /goal|골|득점|pen/i.test(t) ? 'goal' : /second.*yellow|red|퇴장/i.test(t) ? 'red' : /yellow|경고/i.test(t) ? 'yellow' : ''; }
  function minute(i) { var m = /(\d+)/.exec(String(i && i.time || '')); return m ? +m[1] : null; }
  function clock(m) { var t = String(m.time || ''), c = t.match(/^\s*(\d+):(\d+)/); if (c) return Math.min(130, +c[1] + 1); var x = t.match(/(\d+)/); return x ? +x[1] : null; }
  function half(m) { return /half\s*time|하프/i.test(String(m.period || '')) ? 'HT' : ''; }
  // the app's own readers (same as the big scoreboard), when there
  if (Y.mcIncKind) kind = Y.mcIncKind; if (Y.mcIncMin) minute = function (i) { return i ? Y.mcIncMin(i) : null; }; if (Y.mcMinute) clock = Y.mcMinute; if (Y.mcHalf) half = function (m) { var h = Y.mcHalf(m); return h === 'HT' || /하프|HT/i.test(String(h || '')) ? 'HT' : ''; };
  function st(m, side, k) { var s = m[side + 'Stats']; return s && typeof s[k] === 'number' ? s[k] : null; }
  // team crest (sb-logo-v1): the user's FM logo pack via /img/club/<id>; when there is none, the team's first letter in a small badge
  function crest(id, name) { var ini = '<i class="sbs-ini">' + esc(String(name || '?').charAt(0)) + '</i>'; return '<span class="sbs-cr">' + ini + (id != null ? '<img src="/img/club/' + encodeURIComponent(id) + '" alt="" onerror="this.remove()">' : '') + '</span>'; }
  function short(n) { n = String(n || ''); return n.length > 14 ? n.slice(0, 13) + '…' : n; }
  function goalsOf(m) {
    var out = [];
    [['hInc', 'h'], ['aInc', 'a']].forEach(function (x) {
      (m[x[0]] || []).forEach(function (i) { var k = kind(i && i.type); if (k === 'goal' || k === 'og') out.push({ side: k === 'og' ? (x[1] === 'h' ? 'a' : 'h') : x[1], t: minute(i), tx: i.time, p: i.p, p2: i.p2, og: k === 'og' }); });
    });
    return out.sort(function (a, b) { return (a.t || 0) - (b.t || 0); });
  }
  function cards(m, side) { var y = 0, r = 0; (m[side + 'Inc'] || []).forEach(function (i) { var k = kind(i && i.type); if (k === 'yellow') y++; else if (k === 'red') r++; }); return { y: y, r: r }; }
  /* linescore: TotalShots deltas bucketed by the clock (no extra reads: the 1 s tick already carries the totals) */
  function track(m, min) {
    var k = S.key, b = blk(min), T = S.shots[k];
    /* ls15-keep-v1 (PC 12-07: after F5 the 15-minute cells turned '–' while the totals stayed): the buckets of the match in play are kept in localStorage (one small key, written only when a shot is booked) */
    if (!T) { try { var sv = JSON.parse(localStorage.getItem('yagobi.sbq15') || 'null'); if (sv && sv.k === k && sv.T && sv.T.h && sv.T.a && sv.T.h.length === 7 && sv.T.a.length === 7) T = S.shots[k] = sv.T; } catch (e) { T = null; } }
    if (!T) T = S.shots[k] = { h: [0, 0, 0, 0, 0, 0, 0], a: [0, 0, 0, 0, 0, 0, 0], lh: null, la: null, from: b };
    var ch = false;
    /* opened mid-match: blocks before the first sample are unknown ('–'), never a fake 0; the first total is not booked */
    ['h', 'a'].forEach(function (s) { var v = st(m, s, 'TotalShots'), l = T['l' + s]; if (v == null) return; if (l != null && v > l) T[s][b] += v - l; if (l !== v) ch = true; T['l' + s] = v; });
    if (ch && k) { try { localStorage.setItem('yagobi.sbq15', JSON.stringify({ k: k, T: T })); } catch (e) { } }
    return T;
  }
  function blk(min) { return Math.max(0, Math.min(5, Math.floor(((min || 1) - 1) / 15))); }
  function line(m, T, goals, min) {
    var cur = half(m) ? 2 : blk(min), hd = ['0–15', '15–30', '30–45', '45–60', '60–75', '75–90'];
    function row(s, name) {
      return '<tr><td class="nm">' + esc(short(name)) + '</td>' + hd.map(function (_, i) {
        var g = goals.filter(function (x) { return x.side === s && blk(x.t) === i; }).length;
        return '<td class="' + (i === cur && !m.done ? 'now ' : '') + (i > cur && !m.done ? 'fut' : '') + '">' + (i > cur && !m.done ? '·' : i < T.from ? '–' : T[s][i]) + (g ? ('<i class="gl ' + s + '"></i>').repeat(g) : '')   /* ls-dot-v1: .repeat bound only to '"></i>' → 2 goals in one 15 min showed '">' (PC 12-06) */ + '</td>';
      }).join('') + '<td class="sep">' + (s === 'h' ? m.hs : m.as) + '</td><td>' + (st(m, s, 'TotalShots') == null ? '–' : st(m, s, 'TotalShots')) + '</td><td>' + (st(m, s, 'ExpectedGoals') != null ? st(m, s, 'ExpectedGoals').toFixed(2) : '–') + '</td></tr>';
    }
    return '<table class="sbs-ls"><tr><th></th>' + hd.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '<th class="sep">골</th><th>슈팅</th><th>xG</th></tr>' + row('h', m.home) + row('a', m.away) + '</table>' +
      '<div class="sbs-note">칸 숫자 = 그 15분 동안 슈팅 · ● = 골</div>';
  }
  /* ── 데이터 중계 (sb-tv-v1, jacob 12-05 picked 시안 3): broadcast-style bar + a stats strip that an event card replaces for a few seconds ── */
  var DUR = { goal: 8000, og: 8000, red: 6000, sub: 5000, yellow: 4000 }, PRI = { goal: 4, og: 4, red: 3, sub: 2, yellow: 1 };
  // team colour: read once per crest from the logo pack image (16×16 canvas), cached; no logo → accent / blue
  function teamCol(id, cb) {
    if (id == null) return null; if (S.col[id] !== undefined) return S.col[id];
    S.col[id] = null;
    try {
      var im = new Image(); im.onload = function () {
        try { var c = document.createElement('canvas'); c.width = c.height = 16; var x = c.getContext('2d'); x.drawImage(im, 0, 0, 16, 16); var px = x.getImageData(0, 0, 16, 16).data, best = null, bs = 0, i;
          for (i = 0; i < px.length; i += 4) { var r = px[i], g = px[i + 1], b = px[i + 2], a = px[i + 3]; if (a < 200) continue; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx - mn; if (mx < 40 || sat < 50) continue; if (sat > bs) { bs = sat; best = [r, g, b]; } }
          S.col[id] = best ? 'rgb(' + best.join(',') + ')' : null; if (best) cb(); } catch (e) { }
      }; im.src = '/img/club/' + encodeURIComponent(id);
    } catch (e) { }
    return null;
  }
  function names(arr) { return (arr || []).slice(0, 11).map(function (p) { return p && p.name; }).filter(Boolean); }
  // new events since the last look: goals/cards from the incident list, subs from the players on the pitch changing
  function events(m) {
    var out = [], seen = S.seen, cur = {};
    [['h', 'hInc'], ['a', 'aInc']].forEach(function (x) {
      (m[x[1]] || []).forEach(function (i, n) { var k = kind(i && i.type); if (!PRI[k]) return; var id = x[0] + (i.time || '') + k + (i.p || ''); cur[id] = 1;
        if (seen && !seen[id]) { var side = k === 'og' ? (x[0] === 'h' ? 'a' : 'h') : x[0], yc = 0; if (k === 'yellow') (m[x[1]] || []).forEach(function (j) { if (kind(j && j.type) === 'yellow' && j.p === i.p) yc++; });
          out.push({ k: k, side: side, own: x[0], t: minute(i), p: i.p, p2: i.p2, y2: yc > 1 }); } });
    });
    var men = { h: names(m.hMen), a: names(m.aMen) };
    if (S.men) ['h', 'a'].forEach(function (sd) {
      var was = S.men[sd], now = men[sd]; if (!was.length || !now.length) return;
      var inn = now.filter(function (n) { return was.indexOf(n) < 0; }), off = was.filter(function (n) { return now.indexOf(n) < 0; });
      if (inn.length && inn.length <= 3) out.push({ k: 'sub', side: sd, own: sd, t: clock(m), p: inn.join(', '), p2: off.join(', ') });
    });
    S.seen = cur; S.men = men;
    return out;
  }
  function last(n) { n = String(n || ''); var p = n.split(' '); return p.length > 1 && /^[A-Za-z]/.test(n) ? p[p.length - 1] : n; }
  function evHtml(e, m, wp) {
    var team = e.own === 'h' ? m.home : m.away, mn = e.t != null ? '<b>' + e.t + "'</b>" : '';
    if (e.k === 'goal' || e.k === 'og') {
      var ch = e.w0 != null && wp ? ' · 이길 확률 ' + Math.round(e.w0) + '% → <b>' + Math.round(wp) + '%</b>' : '';
      return '<span class="ic">⚽</span>' + mn + ' <b>' + esc(e.p || '') + '</b>' + (e.k === 'og' ? ' <small>자책골</small>' : e.p2 ? ' <small>도움 ' + esc(e.p2) + '</small>' : '') + '<small>' + ch + '</small>';
    }
    if (e.k === 'yellow' || e.k === 'red') return '<i class="yc' + (e.k === 'red' ? ' rc' : '') + '"></i>' + mn + ' <b>' + esc(e.p || '') + '</b> <small>' + esc(team || '') + ' · ' + (e.k === 'red' ? '퇴장' : e.y2 ? '경고 두 장째' : '경고') + '</small>';
    return '<b>교체</b> <span class="in">▲</span> ' + esc(e.p) + (e.p2 ? ' <span class="out">▼</span> ' + esc(e.p2) : '') + ' <small>' + esc(team || '') + '</small>';
  }
  function fin0(m) { return !!m && (!!m.done || /^\s*full\s*-?\s*time\s*$/i.test(String(m.period || ''))); }
  function html(m, opts) {
    opts = opts || {};
    var min = clock(m), ht = half(m), goals = goalsOf(m), T = track(m, min);
    var ch = cards(m, 'h'), ca = cards(m, 'a'), mine = m.mineHome ? 'h' : 'a', wp = opts.winP;
    var base = ht ? '' : min == null ? '' : min > 90 && !/first|1st/i.test(String(m.period || '')) ? 90 : min > 45 && /first|1st/i.test(String(m.period || '')) ? 45 : min > 120 ? 120 : 0;
    // pso-ft-v1 (블랙번 8/7 요크 ㉟ ㊱: FM said FullTime but not done → '● 90' +1' after the shootout): FM's FullTime ends it too, and a shootout says its result
    var fin = fin0(m), pk = null; if (fin) try { pk = Y.psoOf ? Y.psoOf(null, m) : null; } catch (e) { pk = null; }
    var tag = fin ? 'FT' : ht ? 'HT' : base ? base + "'" : (min != null ? min + "'" : ''), xt = fin ? (pk ? '<em class="xt pk">' + (pk.u != null ? pk.u + '-' + pk.t + ' ' : '') + 'PK' + (pk.w ? (pk.w === 'W' ? '승' : '패') : '') + '</em>' : '') : base ? '<em class="xt">+' + (min - base) + '</em>' : '';
    if (fin && wp) wp = pk && pk.w ? { w: (pk.w === 'W') === (mine === 'h') ? 100 : 0, l: (pk.w === 'W') === (mine === 'a') ? 100 : 0, d: 0 } : wp;
    var card = function (c) { return (c.y ? '<i class="yc"></i>' + (c.y > 1 ? c.y : '') : '') + (c.r ? '<i class="yc rc"></i>' + (c.r > 1 ? c.r : '') : ''); };
    var hc = teamCol(m.homeLogo, again), ac = teamCol(m.awayLogo, again);
    var w = wp && wp.w != null ? Math.round(mine === 'h' ? wp.w : wp.l) : null, dr = wp && wp.d != null ? Math.round(wp.d) : 0;
    var bar = '<div class="sbs-bar sbd' + (fin ? ' done' : ht ? ' ht' : '') + (S.strip && (S.strip.k === 'goal' || S.strip.k === 'og') ? ' g-' + S.strip.side : '') + '" role="button" tabindex="0" title="눌러서 15분 점수판 펼치기" style="--hc:' + (hc || (mine === 'h' ? 'var(--acc)' : 'var(--sbs-opp)')) + ';--ac:' + (ac || (mine === 'a' ? 'var(--acc)' : 'var(--sbs-opp)')) + '">' +
      '<span class="sbs-clk">' + (m.live && !fin && !ht ? '<i></i>' : '') + tag + xt + '</span>' +
      '<span class="sbs-tm h' + (mine === 'h' ? ' me' : '') + '"><i class="cb"></i>' + crest(m.homeLogo, m.home) + '<span class="nm">' + esc(short(m.home)) + '</span><em>' + card(ch) + '</em></span>' +
      '<span class="sbs-sc"><u class="h">' + esc(m.hs == null ? '0' : m.hs) + '</u><b>–</b><u class="a">' + esc(m.as == null ? '0' : m.as) + '</u></span>' +
      '<span class="sbs-tm a' + (mine === 'a' ? ' me' : '') + '"><em>' + card(ca) + '</em><span class="nm">' + esc(short(m.away)) + '</span>' + crest(m.awayLogo, m.away) + '<i class="cb"></i></span>' +
      (w != null ? '<span class="sbs-wp"><span>이길 확률<b>' + w + '%</b></span><span class="tr"><i style="width:' + w + '%"></i><i class="d" style="width:' + dr + '%"></i></span></span>' : '') +
      '<span class="sbs-more">' + (S.open ? '접기' : '15분 점수판') + '</span></div>';
    var sv = function (s, k, f) { var v = st(m, s, k); return v == null ? null : f ? v.toFixed(2) : v; }, it = [];
    [['슈팅', 'TotalShots'], ['유효', 'ShotsOnTarget'], ['xG', 'ExpectedGoals', 1]].forEach(function (q) { var a = sv('h', q[1], q[2]), b = sv('a', q[1], q[2]); if (a != null && b != null) it.push(q[0] + ' <b>' + a + '–' + b + '</b>'); });
    var ph = st(m, 'h', 'TotalPossession'), pa = st(m, 'a', 'TotalPossession'); if (ph != null && pa != null) it.push('점유율 <b>' + Math.round(ph) + '–' + Math.round(pa) + '</b>');
    var under = S.strip ? '<div class="sbs-ev ' + S.strip.own + (S.strip.k === 'goal' || S.strip.k === 'og' ? ' gl' : '') + '" style="--ec:' + (S.strip.own === 'h' ? 'var(--hc)' : 'var(--ac)') + '">' + evHtml(S.strip, m, w) + '</div>'
      : it.length ? '<div class="sbs-st">' + it.join('<i></i>') + '</div>' : '';
    return '<div class="sbd-wrap' + (S.open ? ' uo' : '') + '" style="--hc:' + (hc || (mine === 'h' ? 'var(--acc)' : 'var(--sbs-opp)')) + ';--ac:' + (ac || (mine === 'a' ? 'var(--acc)' : 'var(--sbs-opp)')) + '">' + bar + '<div class="sbs-under">' + under + '<div class="sbs-eng"></div></div></div>' + ((S.open || ht) ? '<div class="sbs-open">' + line(m, T, goals, min) + '</div>' : '');
  }
  var RH = null; function again() { if (RH) { S.sig = ''; RH(); } }
  /* render(host, m, opts): call on every liveMatch update; touches the DOM only when something visible changed. */
  function render(host, m, opts) {
    if (!host || !m) return;
    css();
    var key = [m.date, m.home, m.away].join('|');
    if (key !== S.key) { S.key = key; S.strip = null; S.q = []; S.sig = ''; S.seen = null; S.men = null; S.lastW = null; }
    RH = function () { render(host, m, opts); };
    var mine = m.mineHome ? 'h' : 'a', wp = opts && opts.winP, wNow = wp && wp.w != null ? (mine === 'h' ? wp.w : wp.l) : null;
    var ev = events(m);
    // events queue (max 3): the most important first; each shows for its time, then the next one
    if (ev.length) { S.q = (S.q || []).concat(ev).sort(function (a, b) { return PRI[b.k] - PRI[a.k]; }).slice(0, 3); ev.forEach(function (e) { if (e.k === 'goal' || e.k === 'og') e.w0 = S.lastW; }); }
    var nowM = clock(m); if (S.q && nowM != null) S.q = S.q.filter(function (e) { return e.t == null || nowM - e.t <= 3; });   // an old event that waited too long is dropped
    if (S.q && S.q.length && (!S.strip || PRI[S.q[0].k] > PRI[S.strip.k])) {
      var e = S.q.shift(); S.strip = e; clearTimeout(S.stripT);
      S.stripT = setTimeout(function () { S.strip = null; S.sig = ''; if (RH) RH(); }, DUR[e.k] || 5000);
      if (e.k === 'goal' || e.k === 'og') { host.classList.remove('sbs-pulse'); void host.offsetWidth; host.classList.add('sbs-pulse'); }   // one 0.6 s flash, then still
    }
    if (!S.strip || (S.strip.k !== 'goal' && S.strip.k !== 'og')) S.lastW = wNow;
    var sig = [m.hs, m.as, clock(m), half(m), m.done, fin0(m) && Y.psoOf ? JSON.stringify(Y.psoOf(null, m)) : '', S.open, S.strip && S.strip.t + S.strip.k + S.strip.p, st(m, 'h', 'TotalShots'), st(m, 'a', 'TotalShots'), st(m, 'h', 'ShotsOnTarget'), st(m, 'a', 'ShotsOnTarget'), st(m, 'h', 'ExpectedGoals'), st(m, 'a', 'ExpectedGoals'), Math.round(st(m, 'h', 'TotalPossession') || 0), (m.hInc || []).length, (m.aInc || []).length, wNow == null ? '' : Math.round(wNow), S.col[m.homeLogo], S.col[m.awayLogo]].join('|');
    if (sig === S.sig) return; S.sig = sig;
    host.innerHTML = html(m, opts);
    var b = host.querySelector('.sbs-bar'); if (b) b.onclick = function () { S.open = !S.open; S.sig = ''; render(host, m, opts); };
  }
  Y.sbSlim = { render: render, html: html, _S: S };
})();
