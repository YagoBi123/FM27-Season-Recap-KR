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
  var CSS = ".sbs{--sbs-opp:var(--uic9_13_1, #5b8fd9);font-variant-numeric:tabular-nums}\n.sbd-wrap{display:flex;flex-direction:column;gap:2px}\n.sbs-bar{position:relative;display:flex;align-items:stretch;height:60px;color:#fff;border-radius:4px;cursor:pointer;font-size:17px;background:linear-gradient(90deg,color-mix(in srgb,var(--hc) 34%,transparent) 0,transparent 34%,transparent 66%,color-mix(in srgb,var(--ac) 34%,transparent) 100%),var(--skbg,var(--uin7, #0e1116));box-shadow:0 2px 10px rgba(0,0,0,.35)}\n.sbs-bar>span{display:flex;align-items:center;gap:10px;padding:0 16px;white-space:nowrap}\n.sbs-clk{font-weight:850;font-size:20px;color:var(--skac,var(--acc));min-width:92px;background:rgba(0,0,0,.35);justify-content:center;border-right:1px solid var(--uin12, #2a2f37);gap:6px!important}\n.sbs-clk i{width:8px;height:8px;border-radius:50%;background:var(--skac,var(--acc))}\n.sbs-clk .xt{font-style:normal;background:var(--skac,var(--acc));color:var(--uin7, #111);font-size:14px;padding:2px 6px;border-radius:2px}\n.sbs-bar.ht .sbs-clk,.sbs-bar.done .sbs-clk{color:var(--uin35, #cfd5dd)}\n.sbs-tm{flex:1;font-weight:800;font-size:19px;min-width:0}\n.sbs-tm.h{justify-content:flex-end}\n.sbs-tm .nm{overflow:hidden;text-overflow:ellipsis}\n.sbs-tm.me .nm{font-weight:850}\n.sbs-tm .cb{width:5px;height:34px;border-radius:1px;flex:none;background:var(--hc)}\n.sbs-tm.a .cb{background:var(--ac)}\n.sbs-tm em{font-style:normal;display:inline-flex;gap:3px;align-items:center;font-size:12px;color:var(--uin35, #cfd5dd)}\n.yc{display:inline-block;width:10px;height:14px;border-radius:1.5px;background:var(--uic3_17_2, #f5c518);flex:none}\n.yc.rc{background:var(--uic1_12_2, #e5262f)}\n.sbs-cr{position:relative;width:34px;height:34px;flex:none;display:inline-grid;place-items:center}\n.sbs-cr img{position:absolute;inset:0;width:34px;height:34px;object-fit:contain}\n.sbs-ini{font-style:normal;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:14px;font-weight:800;background:var(--uin11, #252b33);color:var(--uin35, #cfd5dd)}\n.sbs-sc{font-size:36px;font-weight:900;gap:0!important;padding:0!important;background:rgba(0,0,0,.3)}\n.sbs-sc u{text-decoration:none;min-width:48px;height:100%;display:grid;place-items:center}\n.sbs-sc b{font-weight:500;font-size:24px;color:var(--uin24, #7b838d);padding:0 2px}\n.sbs-bar.g-h .sbs-sc u.h{background:var(--hc)}.sbs-bar.g-a .sbs-sc u.a{background:var(--ac)}\n.sbs-wp{flex-direction:column;align-items:stretch!important;justify-content:center;gap:5px!important;width:168px;border-left:1px solid var(--uin12, #2a2f37);font-size:12px;color:var(--uin35, #cfd5dd);font-weight:700;background:rgba(0,0,0,.35)}\n.sbs-wp b{color:#fff;font-size:22px;margin-left:6px;vertical-align:-2px}\n.sbs-wp .tr{height:6px!important}\n.sbs-wp .tr{display:flex;height:5px;border-radius:2px;overflow:hidden;background:var(--uin12, #2a2f37)}\n.sbs-wp .tr i{display:block;background:var(--uic5_15_1, #36c98a)}.sbs-wp .tr i.d{background:var(--uin24, #7b838d)}\n.sbs-more{font-size:12.5px;font-weight:700;color:var(--uin35, #cfd5dd);border-left:1px solid var(--uin12, #2a2f37);background:rgba(0,0,0,.35)}\n.sbs-bar:hover .sbs-more{color:#fff}\n.sbs-st{display:flex;background:var(--skbg,var(--uin7, #0e1116))!important;align-items:center;gap:12px;height:34px;padding:0 16px;width:max-content;max-width:100%;background:var(--uin7, #0e1116);color:var(--uin30, #a3abb5);font-size:14px;font-weight:600;border-radius:0 0 3px 3px}\n.sbs-st b{color:#fff;margin-left:4px}\n.sbs-st i{width:1px;height:12px;background:var(--uin12, #2a2f37)}\n.sbs-ev{display:flex;align-items:center;gap:8px;height:40px;padding:0 16px;width:max-content;max-width:100%;background:var(--uin39, #f4f5f7);color:var(--uin7, #111);font-size:16px;font-weight:600;border-left:5px solid var(--ec);border-radius:0 3px 3px 0;animation:sbsIn .35s ease-out 1}\n.sbs-ev b{font-weight:850}\n.sbs-ev small{color:var(--uin18, #4b5563);font-size:14px;font-weight:600}\n.sbs-ev small b{color:var(--uin7, #111)}\n.sbs-ev .in{color:var(--uic5_12_1, #14a05a)}.sbs-ev .out{color:var(--uic1_12_2, #d93636)}\n@keyframes sbsIn{0%{opacity:0;transform:translateY(-6px)}100%{opacity:1;transform:none}}\n.sbs-open{border:1px solid var(--line);border-radius:4px;margin-top:4px;padding:4px 10px 8px}\n.sbs-ls{width:100%;border-collapse:collapse;font-size:13px}\n.sbs-ls th{font-size:11px;color:var(--muted);font-weight:700;padding:6px 0 4px;text-align:center;border-bottom:1px solid var(--line)}\n.sbs-ls td{text-align:center;height:28px;color:var(--muted)}\n.sbs-ls td.nm{text-align:left;font-weight:700;color:var(--ink);width:150px}\n.sbs-ls .sep{border-left:1px solid var(--line);color:var(--ink);font-weight:800}\n.sbs-ls td.sep~td{color:var(--ink);font-weight:700}\n.sbs-ls .now{background:color-mix(in srgb,var(--acc) 8%,transparent)}\n.sbs-ls .fut{opacity:.35}\n.sbs-ls .gl{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--acc);margin-left:4px;vertical-align:1px}\n.sbs-ls .gl.a{background:var(--sbs-opp)}\n.sbs-note{font-size:11px;color:var(--muted);margin-top:4px}\n.sbs.sbs-pulse .sbs-sc u{animation:sbsP .6s ease-out 1}\n@keyframes sbsP{0%{transform:scale(1.15)}100%{transform:none}}\n@media (prefers-reduced-motion:reduce){.sbs.sbs-pulse .sbs-sc u,.sbs-ev{animation:none}}\nbody.ysk-sbst-arcade .sbs{--skbg:#0d0b24;--skac:#ffe066}body.ysk-sbst-aurora .sbs{--skbg:linear-gradient(90deg,#030a1a,#0b2433 50%,#030a1a);--skac:#5effc4}body.ysk-sbst-bcast .sbs{--skbg:linear-gradient(180deg,#1b2438,#0b1020);--skac:#ffffff}body.ysk-sbst-champ .sbs{--skbg:radial-gradient(80% 120% at 50% 0%,#1e3a8a 0,#0b1b4d 60%,#050d26 100%);--skac:#f2c94c}body.ysk-sbst-chrome .sbs{--skbg:linear-gradient(180deg,#5b636e,#2a2f37 60%,#1d2127);--skac:#f6f8fb}body.ysk-sbst-cosmic .sbs{--skbg:radial-gradient(90% 140% at 50% 0%,#1e0b46,#090418 70%);--skac:#fde68a}body.ysk-sbst-dragon .sbs{--skbg:radial-gradient(100% 80% at 50% 110%,#5a0d06 0,#14080a 60%);--skac:#ffb21e}body.ysk-sbst-eclipse .sbs{--skbg:radial-gradient(40% 160% at 50% 50%,#1a1a22,#020205 70%);--skac:#fffbe8}body.ysk-sbst-flame .sbs{--skbg:radial-gradient(120% 90% at 50% 120%,#7a1405 0,#2a0703 55%,#120302 100%);--skac:#ffb21e}body.ysk-sbst-flat .sbs{--skbg:#14161c;--skac:#ffffff}body.ysk-sbst-galaxy .sbs{--skbg:radial-gradient(90% 140% at 50% 0%,#3b1d7a,#000 75%);--skac:#fde68a}body.ysk-sbst-glitch .sbs{--skbg:#07040f;--skac:#00fff0}body.ysk-sbst-gold .sbs{--skbg:linear-gradient(180deg,#2a1d06,#120c02);--skac:#f2c94c}body.ysk-sbst-holo .sbs{--skbg:linear-gradient(115deg,#1a1630,#3b1d4a 35%,#0f3a4a 60%,#3a3510);--skac:#aef6ff}body.ysk-sbst-ice .sbs{--skbg:radial-gradient(120% 80% at 50% 0%,#1e5a86,#0a1f33 70%);--skac:#f0fbff}body.ysk-sbst-led .sbs{--skbg:#050505;--skac:#ffcf5a}body.ysk-sbst-neon .sbs{--skbg:#120a18;--skac:#ff3df2}body.ysk-sbst-night .sbs{--skbg:linear-gradient(180deg,#050914,#0b1426 70%);--skac:#86efac}body.ysk-sbst-phoenix .sbs{--skbg:radial-gradient(60% 130% at 50% 40%,#7a1a04 0,#2a0602 55%,#0b0202 100%);--skac:#ffb21e}body.ysk-sbst-sakura .sbs{--skbg:linear-gradient(90deg,#3a1530,#7a2a52 60%,#a8487a);--skac:#ffc2dc}body.ysk-sbst-scarf .sbs{--skbg:linear-gradient(180deg,#0b1426,#141d33 60%,#0b1020);--skac:#ffffff}body.ysk-sbst-storm .sbs{--skbg:radial-gradient(60% 120% at 20% 0%,#3a4660 0,#0a0d16 70%);--skac:#9cc4ff}body.ysk-sbst-synth .sbs{--skbg:linear-gradient(180deg,#1a0638 0,#4a0b5e 55%,#8a1a5a);--skac:#ff8a3d}body.ysk-sbst-neon .sbs-bar{box-shadow:inset 0 2px 0 #ff3df2,inset 0 -2px 0 #2bf0ff}body.ysk-sbst-glitch .sbs-sc u{text-shadow:2px 0 #ff00c8,-2px 0 #00fff0}body.ysk-sbst-led .sbs-sc,body.ysk-sbst-led .sbs-clk{font-family:Consolas,monospace;color:#ffcf5a}body.ysk-sbst-scarf .sbs-bar{box-shadow:inset 0 -4px 0 var(--hc)}body.ysk-sbst-chrome .sbs-bar{box-shadow:inset 0 1px 0 rgba(255,255,255,.45)}body.ysk-sbst-gold .sbs-bar,body.ysk-sbst-champ .sbs-bar{box-shadow:inset 0 0 0 1px rgba(242,201,76,.55)}body.ysk-sb-gold .sbs-bar::before{box-shadow:0 0 0 2px #fbbf24,0 0 14px rgba(251,191,36,.35)}body.ysk-sb-neon .sbs-bar::before{box-shadow:0 0 0 2px #00e5ff,0 0 12px rgba(0,229,255,.6),0 0 24px rgba(255,61,189,.35)}body.ysk-sb-carbon .sbs-bar::before{box-shadow:0 0 0 3px #1b1d22,0 0 0 4px #3a3e48,0 6px 16px rgba(0,0,0,.45)}body.ysk-sb-holo .sbs-bar::before{box-shadow:0 0 0 2px rgba(255,255,255,.55),0 0 18px rgba(160,120,255,.45)}body.ysk-sb-ruby .sbs-bar::before{box-shadow:0 0 0 2px #e11d48,0 0 14px rgba(225,29,72,.5)}body.ysk-sb-sapphire .sbs-bar::before{box-shadow:0 0 0 2px #2563eb,0 0 14px rgba(37,99,235,.5)}body.ysk-sb-diamond .sbs-bar::before{box-shadow:0 0 0 2px #e0f2fe,0 0 16px rgba(240,171,252,.5)}body.ysk-sb-carbon .sbs-bar{background-image:linear-gradient(90deg,color-mix(in srgb,var(--hc) 34%,transparent) 0,transparent 34%,transparent 66%,color-mix(in srgb,var(--ac) 34%,transparent) 100%),repeating-linear-gradient(45deg,rgba(0,0,0,.25) 0 3px,rgba(255,255,255,.03) 3px 6px)}.sbs.sbs-pulse .sbs-bar{animation:sbsF .6s ease-out 1}@keyframes sbsF{0%{filter:brightness(1.35)}100%{filter:none}}@media (prefers-reduced-motion:reduce){.sbs.sbs-pulse .sbs-bar{animation:none}}.sbs-eng{display:none}body[class*=\"ysk-engr-\"] .sbs-eng{display:block;margin-left:auto;align-self:center}body[class*=\"ysk-engr-\"] .sbs-eng::after{content:var(--ysk-engr,\"\");white-space:pre;display:block;text-align:right;font:700 10.5px/1.45 inherit;letter-spacing:1px;color:var(--uic3_16_1, #d8bf7d);padding:3px 10px;border:1px solid var(--uic3_9_0, #6d5626);border-radius:3px;background:linear-gradient(90deg,rgba(var(--uin7r, 20, 14, 4), .85),rgba(var(--uin10r, 40, 30, 10), .92))}body.ysk-engr-cup .sbs-eng::after{border-color:#8a6d2a;color:#f0d68a}body.ysk-engr-unb .sbs-eng::after{border-color:#8fa6b6;color:#e4f0f8;background:linear-gradient(90deg,rgba(14,18,24,.85),rgba(30,40,50,.92))}.sbs-under{display:flex;align-items:flex-start;gap:10px}body[class*=\"ysk-sb-\"] .sbs-bar::before{content:\"\";position:absolute;inset:0;border-radius:inherit;pointer-events:none}";
  function css() { if (document.getElementById('sbtv-css')) return; var st = document.createElement('style'); st.id = 'sbtv-css'; st.textContent = CSS; document.head.appendChild(st); bcss(); }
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
  /* tc-apart-v1 (PC 177): two clubs whose crest colours are close (Venezia vs Torino read alike) → the opponent's block drops to the neutral look */
  function apart(hc, ac, mine) { var p = function (c) { var x = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(String(c || '')); return x ? [+x[1], +x[2], +x[3]] : null; }, h = p(hc), a = p(ac);
    if (h && a && Math.sqrt(Math.pow(h[0] - a[0], 2) + Math.pow(h[1] - a[1], 2) + Math.pow(h[2] - a[2], 2)) < 110) { if (mine === 'h') ac = 'rgb(138,148,166)'; else hc = 'rgb(138,148,166)'; } return [hc, ac]; }
  function teamCol(id, cb) {
    if (id == null) return null; if (S.col[id] !== undefined) return S.col[id];
    S.col[id] = null;
    try {
      var im = new Image(); im.onload = function () {
        try { var c = document.createElement('canvas'); c.width = c.height = 16; var x = c.getContext('2d'); x.drawImage(im, 0, 0, 16, 16); var px = x.getImageData(0, 0, 16, 16).data, best = null, i, bk = {}, top = null;
          /* crest-dom-v1 (PC 177: Venezia and Torino both came out bronze): the crest's MAIN colour = the hue group with the most coloured pixels
             (weighted by saturation), averaged — not the single most saturated pixel, which was often a small gold trim */
          for (i = 0; i < px.length; i += 4) { var r = px[i], g = px[i + 1], b = px[i + 2], a = px[i + 3]; if (a < 200) continue; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx - mn; if (mx < 40 || sat < 50) continue;
            var hu = mx === r ? ((g - b) / sat + 6) % 6 : mx === g ? (b - r) / sat + 2 : (r - g) / sat + 4, q = Math.floor(hu * 2 + 0.5) % 12, o = bk[q] || (bk[q] = { w: 0, r: 0, g: 0, b: 0 }); o.w += sat; o.r += r * sat; o.g += g * sat; o.b += b * sat; if (!top || o.w > top.w) top = o; }
          if (top) best = [Math.round(top.r / top.w), Math.round(top.g / top.w), Math.round(top.b / top.w)];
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
      return '<span class="ic">' + (Y.evIc ? Y.evIc({ k: 'goal', og: e.k === 'og' }) : '⚽') + '</span>' + mn + ' <b>' + esc(e.p || '') + '</b>' + (e.k === 'og' ? ' <small>자책골</small>' : e.p2 ? ' <small>도움 ' + esc(e.p2) + '</small>' : '') + '<small>' + ch + '</small>';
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
    if (fin && wp) wp = pk && pk.w ? { w: (pk.w === 'W') === (mine === 'h') ? 100 : 0, l: (pk.w === 'W') === (mine === 'a') ? 100 : 0, d: 0 } : null; // ft-wp-v1: no win % after FT
    var card = function (c) { return (c.y ? '<i class="yc"></i>' + (c.y > 1 ? c.y : '') : '') + (c.r ? '<i class="yc rc"></i>' + (c.r > 1 ? c.r : '') : ''); };
    var hc = teamCol(m.homeLogo, again), ac = teamCol(m.awayLogo, again);
    var hcac = apart(hc, ac, m.mineHome ? 'h' : 'a'); hc = hcac[0]; ac = hcac[1];
    var w = wp && wp.w != null ? Math.round(mine === 'h' ? wp.w : wp.l) : null, dr = wp && wp.d != null ? Math.round(wp.d) : 0;
    var cpn = opts.comp || m.comp || '', cpv = bcComp(cpn).replace(/^style="|"$/g, '');   // bc-board-v1
    var bar = '<div class="sbs-bar sbd sbbc bc2' + (fin ? ' done' : ht ? ' ht' : '') + (S.strip && (S.strip.k === 'goal' || S.strip.k === 'og') ? ' g-' + S.strip.side : '') + '" role="button" tabindex="0" title="눌러서 15분 점수판 펼치기" style="' + cpv + ';--hc:' + (hc || (mine === 'h' ? 'var(--acc)' : 'var(--sbs-opp)')) + ';--ac:' + (ac || (mine === 'a' ? 'var(--acc)' : 'var(--sbs-opp)')) + '">' +
      (cpn ? '<span class="sbs-cpt" title="' + esc(cpn) + '">' + cpLogo(cpn) + '<span>' + esc(cpn) + '</span></span>' : '') +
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
      : (it.length ? '<div class="sbs-st">' + it.join('<i></i>') + '</div>' : '') + glist(m, goals, opts.sq, mine, fin);   // bc-goals-v1
    return '<div class="sbd-wrap' + (S.open ? ' uo' : '') + '" style="--hc:' + (hc || (mine === 'h' ? 'var(--acc)' : 'var(--sbs-opp)')) + ';--ac:' + (ac || (mine === 'a' ? 'var(--acc)' : 'var(--sbs-opp)')) + '">' + bar + '<div class="sbs-under' + (!S.strip && goals.length ? ' hasgl' : '') + '">' + under + '<div class="sbs-eng"></div></div></div>' + ((S.open || ht) ? '<div class="sbs-open">' + line(m, T, goals, min) + '</div>' : '');
  }
  /* ── 큰 점수판 2 (sb-hero-v1, 12-07 jacob "스코어보드쪽 더 크게 키우고 더 업글", 디자인 2 '매치 데스크') ──
   * 한 장에: 시계 · 점수 128px · 엠블럼 · 순위+최근 5경기 · 경고/퇴장/교체 · 득점자 · 승무패 막대 · 0–90′ 타임라인 · 점유율/슈팅/xG + 이길 확률 변화.
   * 같은 S(이벤트 띠·15분 점수판·팀색)를 그대로 쓴다. 색: 막대·점은 안전한 팀색(빨강 계열 팀은 흰색) → 빨강 = 나쁨·LIVE 만.
   * 가벼움: 타이머 없음(기존 8 s 띠 하나), 그림자·블러·애니메이션 없음, 숫자가 바뀔 때만 다시 그림. 이길 확률 기록은 분마다 한 점(sessionStorage, F5 안전). */
  var HCSS = ".sbh{position:relative;overflow:hidden;border-radius:14px;padding:16px 24px 14px;color:var(--ink,var(--uin39, #f1f4f8));background:linear-gradient(90deg,color-mix(in srgb,var(--hc) 22%,transparent) 0,transparent 30%,transparent 70%,color-mix(in srgb,var(--ac) 16%,transparent) 100%),var(--panel,var(--uin9, #131a26));font-variant-numeric:tabular-nums}\n" +
    ".sbh-meta .sbh-agg{padding:2px 9px;border-radius:5px;font-weight:800;color:var(--ink,#eef2f7);background:rgba(127,127,127,.16);border-left:3px solid var(--muted,#aeb9c9);white-space:nowrap}.sbh-meta .sbh-agg.thru{border-left-color:#2fbf71}.sbh-meta .sbh-agg.out{border-left-color:#e0594f}.sbh-meta .sbh-agg.lvl{border-left-color:#f0a531}\n" +
    ".sbh-meta{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:600;color:var(--muted,var(--uin31, #aeb9c9))}\n.sbh-meta .cp{height:22px;padding:0 9px;border-radius:5px;background:var(--soft,var(--uin10, #1a2331));color:var(--ink,#fff);display:inline-flex;align-items:center}\n.sbh-meta .ls{margin-left:auto;height:28px;padding:0 12px;border-radius:7px;border:1px solid var(--line,var(--uin14, #2f3b50));background:none;color:var(--muted);font-weight:700;font-size:12.5px;cursor:pointer}\n" +
    ".sbh-main{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:30px;margin-top:8px}\n.sbh-tm{display:flex;align-items:center;gap:18px;min-width:0}\n.sbh-tm.h{justify-content:flex-end;text-align:right}\n.sbh-tm>div{min-width:0}\n" +
    ".sbh-nm{font-size:38px;font-weight:800;line-height:1.1;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.sbh-ts{margin-top:5px;font-size:13px;color:var(--muted);display:flex;gap:6px;align-items:center;flex-wrap:wrap}\n.sbh-tm.h .sbh-ts{justify-content:flex-end}\n" +
    ".sbh-fm{display:inline-flex;gap:2px}.sbh-fm i{width:20px;height:20px;border-radius:4px;font-size:11px;font-style:normal;font-weight:800;display:grid;place-items:center;color:#fff;background:var(--uin20, #5b6578)}.sbh-fm .W{background:var(--uic5_14_2, #2fbf71);color:var(--uin7, #0b1019)}.sbh-fm .L{background:var(--uic1_12_2, #d63a3a)}\n" +
    ".sbh-sl{display:flex;flex-direction:column;gap:2px;margin-top:8px;font-size:15px;color:var(--muted)}\n.sbh-sl b{color:var(--ink)}\n.sbh-cr{position:relative;width:104px;height:104px;flex:none;display:grid;place-items:center}\n.sbh-cr img{position:absolute;inset:0;width:104px;height:104px;object-fit:contain}\n.sbh-cr .ini{width:96px;height:96px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:38px;font-weight:800;color:#fff;background:var(--c)}\n" +
    ".sbh-ctr{display:flex;flex-direction:column;align-items:center;gap:6px}\n.sbh-clk{display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 12px;border-radius:14px;background:var(--uic1_14_2, #ff5a3c);color:#fff;font-weight:800;font-size:15px}\n.sbh-clk i{width:7px;height:7px;border-radius:50%;background:#fff}\n.sbh-clk em{font-style:normal;font-size:13px;opacity:.9}\n.sbh.ht .sbh-clk{background:var(--uic7_16_1, #4fd6dc);color:var(--uin9, #062226)}.sbh.done .sbh-clk{background:var(--soft);color:var(--ink)}\n" +
    ".sbh-sc{display:flex;align-items:center;gap:24px;font-size:128px;font-weight:800;line-height:.95;letter-spacing:-.03em}\n.sbh-sc u{position:relative;text-decoration:none;min-width:84px;text-align:center}\n.sbh-sc u:after{content:'';position:absolute;left:12%;right:12%;bottom:-8px;height:4px;border-radius:2px;background:var(--hb)}\n.sbh-sc u.a:after{background:var(--ab)}\n.sbh-sc b{font-size:60px;font-weight:300;color:var(--faint,var(--uin26, #8693a6))}\n" +
    ".sbh-wp{width:420px;max-width:100%;margin-top:14px}\n.sbh-wp .bb{display:flex;height:10px;gap:3px}.sbh-wp .bb i{border-radius:5px;min-width:3px}\n.sbh-wp .ln{display:flex;justify-content:space-between;font-size:13px;color:var(--muted);margin-top:6px}.sbh-wp .ln b{color:var(--ink);font-size:15px}\n" +
    ".sbh-tl{margin-top:10px}.sbh-tl small{font-size:12px;color:var(--faint)}.sbh-tl svg{display:block;width:100%;height:auto;font-size:12px;fill:var(--muted)}\n" +
    ".sbh-st{display:grid;grid-template-columns:repeat(3,minmax(0,300px)) auto;justify-content:center;column-gap:56px;margin-top:10px;padding-top:12px;border-top:1px solid var(--line,var(--uin12, #232d3e))}\n.sbh-s .lb{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:5px}.sbh-s .lb span{font-size:13px;color:var(--faint);font-weight:600}.sbh-s .lb b{font-size:17px}.sbh-s .lb b.lo{color:var(--muted)}\n.sbh-s .bb{display:flex;height:7px;gap:3px}.sbh-s .bb i{border-radius:4px}\n" +
    ".sbh-sp{text-align:center;font-size:12px;color:var(--muted)}.sbh-sp svg{display:block;width:130px;height:34px}\n" +
    ".sbh-ev{margin-top:8px;padding:8px 14px;border-radius:8px;background:var(--soft);border-left:4px solid var(--ec);font-size:15px;display:flex;gap:8px;align-items:center}.sbh-ev small{color:var(--muted);margin-left:6px}\n" +
    ".sbs-pulse .sbh-sc u{animation:sbhG 1.2s ease-out 1}@keyframes sbhG{0%{color:#fff;text-shadow:0 0 0 transparent}30%{text-shadow:0 0 24px var(--hb)}100%{text-shadow:none}}\n" +
    "html[data-theme='light'] .sbh{background:linear-gradient(90deg,color-mix(in srgb,var(--hc) 12%,transparent) 0,transparent 30%,transparent 70%,color-mix(in srgb,var(--ac) 9%,transparent) 100%),var(--panel,#fff);border:1px solid var(--line)}\n" +
    "@media (max-width:1500px){.sbh-sc{font-size:104px}.sbh-nm{font-size:30px}.sbh-cr,.sbh-cr img{width:84px;height:84px}.sbh-cr .ini{width:78px;height:78px;font-size:30px}.sbh-st{column-gap:30px}}\n" +
    ".sbh-meta .ls2{height:28px;padding:0 12px;border-radius:7px;border:1px solid var(--line,var(--uin14, #2f3b50));background:none;color:var(--muted);font-weight:700;font-size:12.5px;cursor:pointer;display:inline-flex;align-items:center;gap:8px}.sbh-meta .ls2:hover,.sbh-meta .ls:hover{color:var(--ink)}.sbh-meta .pz{color:var(--ink);border-color:var(--uic7_16_1, #4fd6dc)}.sbh-meta kbd{font:600 11px/1 inherit;padding:3px 5px;border-radius:4px;background:var(--soft,var(--uin10, #1a2331));color:var(--muted)}\n" +
    ".sbh-co{display:flex;align-items:baseline;justify-content:center;text-align:center;flex-wrap:wrap;gap:4px 10px;margin-top:12px;padding:9px 14px;border-radius:8px;background:var(--soft,var(--uin10, #1a2331));border-left:3px solid var(--uic7_16_1, #4fd6dc);font-size:14px;line-height:1.45}.sbh-co b{color:var(--uic7_16_1, #4fd6dc);flex:none}.sbh-co small{color:var(--faint);font-size:12px;flex:none}.sbh-co span{color:var(--ink);min-width:0}\n" +
    ".sbh-tl .sbh-tlm{cursor:help}\n" +
    "/* tl-top-v1: goal strip left, timeline beside it in the top row */\nbody.v6 #sbSlim .sbh-meta .sbh-gs{flex:none;justify-content:flex-start}body.v6 #sbSlim .sbh-meta .sbh-gs:empty{display:none}\n.sbh-meta .sbh-tl.top{flex:1;min-width:0;margin:0!important;align-self:center;background:none!important;border:0!important;padding:0!important}.sbh-meta .sbh-tl.top svg{max-height:64px}.sbh-meta .sbh-tl.top + .ls2{margin-left:4px}\n" +
    "/* gs-one-v1 (jacob 12-08 16:58 KST '두개나온다 밑에꺼는 안나오게'): the goal strip rides only in the board top row; the copy under the board hides here, in the module CSS that always loads */\nbody.sbhero #view-game .gs-mc{display:none!important}\n" +
    "/* mc-desk-v4 (jacob 12-08 14:19 KST '채팅을 왼쪽위에'): 채팅 = 왼쪽 맨 위, 그 아래 순위 · TOP3 | 가운데 경기 기록 | 오른쪽 선수. was mc-desk-v3 (jacob 12-08 00:35 KST): 왼쪽 순위 + TOP3 | 가운데 경기 흐름 + 채팅 | 오른쪽 선수 · 점수판 양옆 = 경기 기록 / 교체 체크 */\nbody.sbhero #v6how,body.sbhero #sbBigT,body.sbhero #view-game .gm-top{display:none!important}\nbody.sbhero #sbSlim{margin-bottom:14px}\n#view-game .mtc-live.mtc-dk{background:none;border:0;padding:0;box-shadow:none;margin:0}\nbody.sbhero #view-game .mtc-dk>.mtc-sb{display:none}\n.mtc-desk{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.22fr);grid-template-areas:'d b c';gap:14px}\n.mtc-desk.nochat{grid-template-columns:minmax(0,1.3fr) minmax(0,1.22fr);grid-template-areas:'b c'}\n.dk-a{grid-area:a}.dk-b{grid-area:b}.dk-c{grid-area:c}.dk-d{grid-area:d}\n.dk-col{display:flex;flex-direction:column;gap:14px;min-width:0}\n.dk-card{min-width:0;background:var(--panel,var(--uin9, #131a26));border:1px solid var(--line,var(--uin12, #222c3c));border-radius:12px;padding:14px 16px;margin:0!important}\n.dk-a>.dk-card:last-child,.dk-b>.dk-card:last-child,.dk-c>.dk-card:last-child{flex:1}\n.dk-card>h4:first-child,.dk-card>.mtc-subh:first-child{margin-top:0!important}\n.dk-card>.gm-race,.dk-card>.gm-sc,.dk-card>.ypt-alt{margin:0!important;padding:0!important;border:0!important;background:none!important}.dk-card>.gm-race>h4:first-child,.dk-card>.gm-sc>h4:first-child{margin-top:0!important}\n.dk-card .mgm{border:0!important;background:none!important;padding:0!important;margin:0!important}\n.dk-men .ten{display:none}\n.dk-msum{display:flex;flex-wrap:wrap;gap:6px 16px;margin:-2px 0 10px;padding:8px 10px;border-radius:8px;background:var(--soft,var(--uin10, #1a2331));font-size:13px;color:var(--muted)}.dk-msum b{color:var(--ink);margin-left:3px}.dk-msum .warn b{color:var(--uic3_16_1, #f5b84a)}\n.dk-men .mtc-man .kl{display:block!important;font-size:12px;color:var(--faint);font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dk-men .mtc-man .kl:empty{display:none!important}\n.dk-d{display:flex;flex-direction:column}\n.dk-d>.card.fc{flex:1;display:flex;flex-direction:column;height:auto;min-height:620px;max-height:calc(100vh - 40px);position:sticky;top:12px;margin:0;border-radius:12px}\n.dk-d>.card.fc>.fc-body{flex:1 1 0;height:auto!important;min-height:200px}\n@media (max-width:1499px){.mtc-desk{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:'d c' 'b b'}.mtc-desk.nochat{grid-template-areas:'b c'}.dk-d>.card.fc{flex:none}.dk-b{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}}\nbody.yl .dk-card,body.yl .dk-d>.card.fc{border-radius:4px}\nhtml[data-theme='light'] .sbh-co,html[data-theme='light'] .sbh-meta .pz{border-color:var(--uic7_12_1, #0e8f96)}html[data-theme='light'] .sbh-co b{color:var(--uic7_11_1, #0b7a80)}\n" +
    ".sbh-main.sbhx{grid-template-columns:minmax(300px,420px) minmax(0,1fr) auto minmax(0,1fr) minmax(250px,320px);gap:22px}\n.sbh-main.sbhx .sbh-nm{font-size:30px;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:keep-all}.sbh-main.sbhx .sbh-nm{overflow-wrap:normal}.sbh-main.sbhx .sbh-nm.n5{font-size:24px}.sbh-main.sbhx .sbh-nm.n7{font-size:20px}.sbh-fl .dk-xgl{display:flex;align-items:baseline;gap:10px;margin:0 0 6px;font-size:13px}.sbh-fl .dk-xgl span{margin-right:auto;color:var(--faint)}.sbh-fl .dk-xgl em{font-style:normal;color:var(--faint)}.sbh-main.sbhx .sbh-cr,.sbh-main.sbhx .sbh-cr img{width:88px;height:88px}.sbh-main.sbhx .sbh-cr .ini{width:82px;height:82px;font-size:32px}\n@media (min-width:2200px){.sbh-main.sbhx .sbh-nm{font-size:38px}.sbh-main.sbhx .sbh-nm.n5{font-size:30px}.sbh-main.sbhx .sbh-nm.n7{font-size:25px}.sbh-main.sbhx .sbh-cr,.sbh-main.sbhx .sbh-cr img{width:104px;height:104px}.sbh-main.sbhx .sbh-cr .ini{width:96px;height:96px;font-size:36px}}\n.sbh-bars .mtc-bar .tr.l i{background:var(--sbhb,var(--uic9_13_2, #4c8dff))!important}.sbh-bars .mtc-bar .tr.r i{background:var(--sbab,var(--uin35, #cfd6e0))!important}.sbh-main.sbhx .sbh-ts{font-size:12px;white-space:nowrap;flex-wrap:nowrap}.sbh-main.sbhx .sbh-ts *{white-space:nowrap}\n.sbh-fl{min-width:0;align-self:center;font-size:13px}\n.sbh-fl h4{font-size:12px;font-weight:700;color:var(--faint);margin:0 0 6px;display:flex;justify-content:space-between;gap:8px}\n.sbh-fl h4 small{font-weight:500;font-size:11.5px}\n.sbh-fl .mtc-bars{margin:0;padding:0;background:none;border:0}\n.sbh-fl .mtc-bar{margin:0 0 5px}\n.sbh-fl .mtc-subl{display:flex!important;flex-direction:column;gap:5px;max-height:none!important;overflow:visible!important;margin:0}\n.sbh-fl .msl{margin:0;padding:5px 8px;min-height:0;display:flex;align-items:center;gap:6px;flex-wrap:nowrap}\n.sbh-fl .msl b{flex:none}.sbh-fl .msl .why{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px}.sbh-fl .msl .tg{flex:none}.sbh-fl .msl .alt{display:none}\n.sbh-un{display:none}\n@media (max-width:1799px){.sbh-main.sbhx{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:30px}.sbh-main.sbhx .sbh-nm{font-size:38px}.sbh-main>.sbh-fl{display:none}.sbh-un{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:40px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line,var(--uin12, #232d3e))}.sbh-un .sbh-fl{align-self:start}}\n@media (max-width:1500px){.sbh-main.sbhx .sbh-nm{font-size:30px}}\n" +
    "@media (max-width:1400px){.sbh-nm{font-size:26px}.sbh-main{gap:20px}}\n" +
    "/* ft-size-v1 (Fable final: 지난 경기 score 128px too big) */.sbh.ftc .sbh-sc{font-size:76px}.sbh.ftc .sbh-sc b{font-size:40px}.sbh.ftc .sbh-sc u{min-width:52px}\n" +
    "body.yl .sbh{border-radius:4px;padding:10px 18px}body.yl .sbh-sc{font-size:84px}body.yl .sbh-nm{font-size:26px}body.yl .sbh-cr,body.yl .sbh-cr img{width:64px;height:64px}body.yl .sbh-cr .ini{width:60px;height:60px;font-size:24px}";
  /* ── bc-board-v1 (jacob 12-10 00:36 KST "추천대로": 시안 B 방송 그래픽): team-colour blocks, a white score box, a slanted competition tab in the
   * competition's own colour (no logos, no sponsor names), the clock as a dark tab. Same CSS for the big board and the 60px bar; shop skins still paint the bar (--skbg). */
  var BCP = { pl: ['#3d1a5b', '#fff'], champ: ['#c9a227', '#0d1b3a'], l1: ['#1f3f99', '#fff'], l2: ['#b3262e', '#fff'], facup: ['#b3122e', '#fff'], eflcup: ['#1f7a3f', '#fff'], vt: ['#0f7a78', '#fff'],
    ucl: ['#0b1f5c', '#fff'], uel: ['#f26b1d', '#140a02'], uecl: ['#2aa84a', '#071a0d'], usc: ['#0b1f5c', '#fff'], intl: ['#1d2f6f', '#fff'], friendly: ['#3a7d8c', '#fff'], gen: ['#3b4558', '#fff'] };
  /* bc-all-v1 (jacob 12-10 'A 방송 그래픽 완성' + '대회 로고도 나오게'): the competition tab carries the logo from the player's own FM logo pack
     (/img/complogo/<name>, the same route the old boards used); no logo in the pack → the text tab alone */
  var NOCPL = {}, OKCPL = {}; Y._noCpl = function (c) { NOCPL[c] = 1; }; Y._okCpl = function (c) { OKCPL[c] = 1; };   // a pack without that logo answers 404 every time → remember, so a redraw asks once
  var CPG = '<svg class="cpg" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5 17.5 4v6c0 4.3-3.2 7.4-7.5 8.5C5.7 17.4 2.5 14.3 2.5 10V4z" fill="rgba(255,255,255,.16)" stroke="currentColor" stroke-width="1.4"/><circle cx="10" cy="9.6" r="3.6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';   // bc2-v1: neutral shield, no official shape
  function cpLogo(comp) { return comp ? '<span class="cpw' + (OKCPL[comp] ? ' ok' : '') + '">' + (OKCPL[comp] ? '' : CPG) + (!NOCPL[comp] ? '<img class="cpl" src="/img/complogo/' + encodeURIComponent(comp) + '" alt="" onload="try{YG._okCpl(' + esc(JSON.stringify(String(comp))) + ')}catch(e){}this.parentNode.classList.add(\'ok\')" onerror="try{YG._noCpl(' + esc(JSON.stringify(String(comp))) + ')}catch(e){}this.remove()">' : '') + '</span>' : ''; }
  function leagueLike(comp) { var c = String(comp || ''); if (/컵|cup|trophy|트로피|챔피언스|유로파|컨퍼런스|슈퍼 ?컵|shield|play-?off|플레이 ?오프|결승|final/i.test(c)) return false; var k = ''; try { var x = Y.sbxKind ? Y.sbxKind(comp) : null; k = x ? x.k : ''; } catch (e) { } if (/^(pl|champ|l1|l2)$/.test(k)) return true; if (k && k !== 'gen') return false; return /리그|league|liga|리가|serie|세리에|bundesliga|ligue|eredivisie|에레디비시|primeira|championship|division|디비시/i.test(c); }
  function bcComp(comp) { var k = 'gen'; try { var x = Y.sbxKind ? Y.sbxKind(comp) : null; if (x) k = x.k === 'europe' ? (x.v || 'ucl') : x.k === 'eflcup' && x.v === 'vt' ? 'vt' : x.k; } catch (e) { } var c = BCP[k] || BCP.gen; return 'style="--cpc:' + c[0] + ';--cpi:' + c[1] + '"'; }
  var BCSS = ".sbs-bar.sbbc{background:var(--skbg,var(--uin5, #05070c));border-radius:0;overflow:visible}\n" +
    ".sbs-bar.sbbc>.sbs-cpt{display:flex!important;flex-direction:column;justify-content:center;gap:0!important;padding:0 22px 0 12px!important;max-width:132px;font-size:13px;font-weight:850;line-height:1.15;white-space:normal!important;color:var(--cpi,#fff);background:var(--cpc,var(--uin16, #3b4558));clip-path:polygon(0 0,100% 0,86% 100%,0 100%);margin-right:-8px;word-break:keep-all}\n" +
    ".sbs-bar.sbbc .sbs-clk{order:9;background:var(--uin5, #05070c);color:#fff;border:0;clip-path:polygon(12% 0,100% 0,100% 100%,0 100%);padding-left:20px!important}.sbs-bar.sbbc .sbs-clk i{background:var(--uic1_13_2, #ff3b3b)}\n" +
    ".sbs-bar.sbbc .sbs-clk .xt{background:var(--uic1_13_2, #ff3b3b);color:#fff}\n" +
    ".sbs-bar.sbbc .sbs-tm.h{background:linear-gradient(100deg,transparent 0 18px,color-mix(in srgb,var(--hc) 45%,var(--uin7, #0b0f18)) 18px);padding-left:30px}\n" +
    ".sbs-bar.sbbc .sbs-tm.a{background:linear-gradient(80deg,color-mix(in srgb,var(--ac) 45%,var(--uin7, #0b0f18)) 0 calc(100% - 18px),transparent calc(100% - 18px));padding-right:30px}\n" +
    ".sbs-bar.sbbc .sbs-tm .cb{display:none}.sbs-bar.sbbc .sbs-tm em{color:rgba(255,255,255,.8)}\n" +
    ".sbs-bar.sbbc .sbs-sc{background:var(--uin39, #f6f7f9);color:var(--uin7, #0c111d);z-index:1}.sbs-bar.sbbc .sbs-sc b{color:var(--uin28, #9aa3ae)}\n" +
    ".sbs-bar.sbbc.g-h .sbs-sc u.h{background:color-mix(in srgb,var(--hc) 45%,var(--uin7, #0b0f18));color:#fff}.sbs-bar.sbbc.g-a .sbs-sc u.a{background:color-mix(in srgb,var(--ac) 45%,var(--uin7, #0b0f18));color:#fff}\n" +
    ".sbs-bar.sbbc .sbs-wp,.sbs-bar.sbbc .sbs-more{background:rgba(255,255,255,.04)}\n" +
    ".sbs-gl{display:flex;flex:1 1 0;min-width:0;align-items:center;gap:0;height:34px;padding:0 6px 0 0;background:var(--skbg,var(--uin7, #0e1116));border-radius:0 0 3px 3px;font-size:14px;font-weight:700;color:var(--uin30, #a3abb5);white-space:nowrap;overflow:hidden}\n" +
    ".sbs-gl>span{display:inline-flex;align-items:center;gap:6px;padding:0 10px;height:100%;border-left:1px solid var(--uin12, #2a2f37)}.sbs-gl>span:first-child{border-left:0}\n" +
    ".sbs-gl b{color:#fff}.sbs-gl u{text-decoration:none;color:var(--uin35, #cfd5dd);font-weight:800}.sbs-gl em{font-style:normal;font-size:12.5px;color:var(--uic3_16_1, #f5b84a)}\n" +
    ".sbs-gl>span.now{background:color-mix(in srgb,var(--gc,var(--uic1_13_2, #ff3b3b)) 30%,transparent)}.sbs-gl>span.now b{color:#fff}.sbs-gl .mn{font-weight:850;color:var(--uin35, #cfd5dd)}\n" +
    ".sbs-gl .more{color:var(--uin24, #7b838d);font-weight:700}\n" +
    /* big board */
    ".sbh.sbbc{background:linear-gradient(180deg,rgba(255,255,255,.05),transparent 40%),var(--panel,var(--uin9, #131a26))}\n" +
    ".sbh.sbbc .sbh-meta .cp{height:26px;padding:0 24px 0 12px;border-radius:0;background:var(--cpc,var(--uin16, #3b4558));color:var(--cpi,#fff);font-weight:850;clip-path:polygon(0 0,100% 0,88% 100%,0 100%)}\n" +
    ".sbh.sbbc .sbh-tm.h{background:linear-gradient(100deg,transparent 0 28px,color-mix(in srgb,var(--hc) 45%,var(--uin7, #0b0f18)) 28px);padding:0 20px 0 40px;align-self:stretch;color:#fff}\n" +
    ".sbh.sbbc .sbh-tm.a{background:linear-gradient(80deg,color-mix(in srgb,var(--ac) 45%,var(--uin7, #0b0f18)) 0 calc(100% - 28px),transparent calc(100% - 28px));padding:0 40px 0 20px;align-self:stretch;color:#fff}\n" +
    ".sbh.sbbc .sbh-tm .sbh-ts,.sbh.sbbc .sbh-tm .sbh-sl{color:rgba(255,255,255,.8)}.sbh.sbbc .sbh-tm .sbh-ts b,.sbh.sbbc .sbh-tm .sbh-sl b{color:#fff}.sbh.sbbc .sbh-sl em{font-style:normal;color:var(--uic3_17_1, #f5c86a);font-weight:700}\n" +
    ".sbh.sbbc .sbh-sc{background:var(--uin39, #f6f7f9);color:var(--uin7, #0c111d);padding:0 22px;box-shadow:0 0 0 3px rgba(0,0,0,.28),0 10px 24px rgba(0,0,0,.35)}.sbh.sbbc .sbh-sc b{color:var(--uin28, #9aa3ae)}\n" +
    "body #sbSlim .sbh.sbbc.sbbc .sbh-sc u:after{display:none}.sbh.sbbc .sbh-main.sbhx .sbh-tm{align-self:center;padding-top:8px;padding-bottom:8px}\n" +
    ".sbh.sbbc .sbh-clk{border-radius:0;background:var(--uin5, #05070c);color:#fff;clip-path:polygon(8% 0,100% 0,92% 100%,0 100%);padding:0 18px}.sbh.sbbc .sbh-clk i{background:var(--uic1_13_2, #ff3b3b)}\n" +
    ".sbh.sbbc.ht .sbh-clk{background:var(--uin5, #05070c);color:var(--uic7_16_1, #4fd6dc)}.sbh.sbbc.done .sbh-clk{background:var(--uin5, #05070c);color:#fff}\n" +
    "html[data-theme='light'] .sbh.sbbc .sbh-sc{box-shadow:0 0 0 2px var(--uin7, #0c111d),0 8px 18px rgba(0,0,0,.18)}\n" +
    ".sbs-under.hasgl{flex-wrap:nowrap}.sbs-under.hasgl>.sbs-st{flex:none}.sbs-gl>span{flex:none}\n" +
    "@media (max-width:1040px){.sbs-bar.sbbc>.sbs-cpt{display:none!important}.sbs-bar.sbbc{border-top:3px solid var(--cpc,var(--uin16, #3b4558))}.sbs-under.hasgl>.sbs-st{display:none!important}}\n" +
    ".sbh-sl>div.sbh-ne em{display:none}.sbh.sbbc .sbh-tm>div{min-width:0}.sbh.sbbc .sbh-sl>div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sbh.sbbc .sbh-sl em{white-space:nowrap}\n" +
    "@media (max-width:1500px){.sbh.sbbc .sbh-tm.h{padding:0 12px 0 24px;background:linear-gradient(100deg,transparent 0 14px,color-mix(in srgb,var(--hc) 45%,var(--uin7, #0b0f18)) 14px)}.sbh.sbbc .sbh-tm.a{padding:0 24px 0 12px;background:linear-gradient(80deg,color-mix(in srgb,var(--ac) 45%,var(--uin7, #0b0f18)) 0 calc(100% - 14px),transparent calc(100% - 14px))}.sbh.sbbc .sbh-sc{padding:0 12px}}\n" +
    "@media (max-width:1180px){.sbs-bar.sbbc>.sbs-cpt{max-width:92px;font-size:12px;padding:0 16px 0 9px!important}.sbs-bar.sbbc .sbs-tm.h{padding-left:22px}.sbs-bar.sbbc .sbs-tm.a{padding-right:22px}.sbs-bar.sbbc .sbs-tm{gap:6px!important}.sbh.sbbc .sbh-sl em{display:none}}\n" +
    /* bc-skin-v1: a bought shop skin (body.ysk-sbst-<id>) paints the whole board, score block included; only the competition tab keeps its colour, the clubs stay as a thin stripe */
    "body[class*=\"ysk-sbst-\"] .sbs-bar.sbbc .sbs-tm.h,body[class*=\"ysk-sbst-\"] .sbs-bar.sbbc .sbs-tm.a{background:none;box-shadow:inset 0 -3px 0 color-mix(in srgb,var(--hc) 70%,#fff)}body[class*=\"ysk-sbst-\"] .sbs-bar.sbbc .sbs-tm.a{box-shadow:inset 0 -3px 0 color-mix(in srgb,var(--ac) 70%,#fff)}\n" +
    "body[class*=\"ysk-sbst-\"] .sbs-bar.sbbc .sbs-sc{background:rgba(0,0,0,.32);color:var(--skac,#fff);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--skac,#fff) 40%,transparent)}body[class*=\"ysk-sbst-\"] .sbs-bar.sbbc .sbs-sc b{color:rgba(255,255,255,.45)}\n" +
    "body[class*=\"ysk-sbst-\"] .sbs-bar.sbbc .sbs-clk{background:rgba(0,0,0,.4);color:var(--skac,#fff)}body[class*=\"ysk-sbst-\"] .sbs-bar.sbbc .sbs-clk i,body[class*=\"ysk-sbst-\"] .sbs-bar.sbbc .sbs-clk .xt{background:var(--skac,#fff)}body[class*=\"ysk-sbst-\"] .sbs-bar.sbbc .sbs-clk .xt{color:var(--uin7, #0c111d)}\n" +
    "body[class*=\"ysk-sbst-\"] .sbh.sbbc{background:var(--skbg,linear-gradient(180deg,var(--uin10, #1b2438),var(--uin7, #0b1020)));color:#fff;border-color:transparent}body[class*=\"ysk-sbst-\"] .sbh.sbbc .sbh-tm.h,body[class*=\"ysk-sbst-\"] .sbh.sbbc .sbh-tm.a{background:none;box-shadow:inset 0 -4px 0 color-mix(in srgb,var(--hc) 70%,#fff)}body[class*=\"ysk-sbst-\"] .sbh.sbbc .sbh-tm.a{box-shadow:inset 0 -4px 0 color-mix(in srgb,var(--ac) 70%,#fff)}body.ysk-sbst-scarf .sbs-bar.sbbc .sbs-tm.a{box-shadow:inset 0 -4px 0 var(--ac)}body.ysk-sbst-scarf .sbs-bar.sbbc .sbs-tm.h{box-shadow:inset 0 -4px 0 var(--hc)}\n" +
    "body[class*=\"ysk-sbst-\"] .sbh.sbbc .sbh-sc{background:rgba(0,0,0,.32);color:var(--skac,#fff);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--skac,#fff) 45%,transparent),0 10px 24px rgba(0,0,0,.35)}body[class*=\"ysk-sbst-\"] .sbh.sbbc .sbh-sc b{color:rgba(255,255,255,.45)}\n" +
    "body[class*=\"ysk-sbst-\"] .sbh.sbbc .sbh-clk,body[class*=\"ysk-sbst-\"] .sbh.sbbc.ht .sbh-clk,body[class*=\"ysk-sbst-\"] .sbh.sbbc.done .sbh-clk{background:rgba(0,0,0,.45);color:var(--skac,#fff)}body[class*=\"ysk-sbst-\"] .sbh.sbbc .sbh-clk i{background:var(--skac,#fff)}\n" +
    "html[data-theme='light'] body[class*=\"ysk-sbst-\"] .sbh.sbbc{background:linear-gradient(90deg,color-mix(in srgb,var(--hc) 12%,transparent) 0,transparent 30%,transparent 70%,color-mix(in srgb,var(--ac) 9%,transparent) 100%),var(--panel,#fff);color:var(--ink);border-color:var(--line)}html[data-theme='light'] body[class*=\"ysk-sbst-\"] .sbh.sbbc .sbh-main{background:var(--skbg,linear-gradient(180deg,var(--uin10, #1b2438),var(--uin7, #0b1020)));color:#fff;padding:8px 12px;border-radius:4px;--ink:#fff;--muted:rgba(255,255,255,.78);--faint:rgba(255,255,255,.6);--line:rgba(255,255,255,.18);--soft:rgba(255,255,255,.08)}\n" +
    /* white score box: the old goal glow started at white digits (blank box on PC 177) → a short pop instead */
    ".sbs-pulse .sbh.sbbc .sbh-sc u{animation:sbhGb .7s ease-out 1}@keyframes sbhGb{0%{transform:scale(1.16)}100%{transform:none}}@media (prefers-reduced-motion:reduce){.sbs-pulse .sbh.sbbc .sbh-sc u{animation:none}}\n" +
    /* bc-all-v1: competition logo inside the tab · result tab on the finished board · half-time score · stats as a broadcast lower band */
    ".sbs-bar.sbbc>.sbs-cpt{flex-direction:row!important;align-items:center;gap:7px!important}@media (min-width:1181px){.sbs-bar.sbbc>.sbs-cpt{max-width:168px}}.sbs-bar.sbbc>.sbs-cpt>span{display:block;min-width:0}@media (max-width:1180px){.sbs-bar.sbbc>.sbs-cpt .cpl{display:none}.sbs-bar.sbbc>.sbs-cpt{max-width:108px;font-size:11.5px!important}}.sbs-bar.sbbc>.sbs-cpt>span{word-break:keep-all;overflow-wrap:normal}.sbs-bar.sbbc>.sbs-cpt .cpl{width:26px;height:26px;object-fit:contain;flex:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}\n" +
    ".sbh.sbbc .sbh-meta .cp{display:inline-flex;align-items:center;gap:7px}.sbh.sbbc .sbh-meta .cp .cpl{width:20px;height:20px;object-fit:contain;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}\n" +
    ".sbh-res{margin-left:auto;height:26px;display:inline-flex;align-items:center;padding:0 14px 0 20px;font-weight:850;font-size:13.5px;color:#fff;background:var(--uic5_11_1, #1e8f4e);clip-path:polygon(12% 0,100% 0,100% 100%,0 100%)}.sbh-res.d{background:var(--uin18, #4b5563)}.sbh-res.l{background:var(--uic1_10_2, #b3262e)}\n" +
    ".sbh.sbbc .sbh-sc u:after{display:none}\n" +
    ".sbh.sbbc .sbh-hts{display:block;text-align:center;font-size:12.5px;font-weight:750;color:var(--muted);margin-top:8px}\n" +
    ".sbh.sbbc .sbh-st{--muted:var(--uin30, #a3abb5);--faint:var(--uin27, #8a94a6);--line:var(--uin13, #2a3142);color:#fff;background:var(--uin5, #05070c);border-top:0;margin-top:14px;padding:0;column-gap:0;justify-content:stretch;grid-template-columns:repeat(3,minmax(0,1fr)) auto}\n" +
    ".sbh.sbbc .sbh-st>.sbh-s{padding:10px 22px 12px;border-left:1px solid var(--uin10, #1d2230)}.sbh.sbbc .sbh-st>.sbh-s:first-child{border-left:0}\n" +
    ".sbh.sbbc .sbh-st .lb b{color:#fff;font-size:20px;font-weight:850}.sbh.sbbc .sbh-st .lb b.lo{color:var(--uin27, #8a94a6)}.sbh.sbbc .sbh-st .lb span{color:var(--uin30, #a3abb5);font-weight:700}\n" +
    ".sbh.sbbc .sbh-st .bb i{border-radius:0;clip-path:polygon(0 0,100% 0,calc(100% - 4px) 100%,0 100%)}.sbh.sbbc .sbh-st .bb i+i{clip-path:polygon(4px 0,100% 0,100% 100%,0 100%)}\n" +
    ".sbh.sbbc .sbh-st .bb i:first-child{background:color-mix(in srgb,var(--hb) 78%,#fff)!important}.sbh.sbbc .sbh-st .bb i+i{background:color-mix(in srgb,var(--ab) 62%,#fff)!important}\n" +
    ".sbh.sbbc .sbh-st>.sbh-sp{padding:6px 16px;border-left:1px solid var(--uin10, #1d2230);align-self:stretch;display:flex;align-items:center}\n" +
    "/* bc2-v1 (jacob 12-10 v2 지시서 'ㄱㄱ 다음패치에'): skewed competition tab, club wings tuck under a skewed score box (no gaps), wing = gradient + accent edge + fine stripes + faint crest, capsules, gold season badge */\n" +
    ".bc2 .cpw{position:relative;display:inline-grid;flex:none;place-items:center}.bc2 .cpw>*{grid-area:1/1}.bc2 .cpg{width:20px;height:20px}.sbs-bar.bc2 .cpw .cpg{width:22px;height:22px}\n" +
    ".sbs-bar.sbbc.bc2>.sbs-cpt{clip-path:none;transform:skewX(-12deg);background:linear-gradient(110deg,var(--cpc,var(--uin16, #3b4558)),color-mix(in srgb,var(--cpc,var(--uin16, #3b4558)) 62%,#000));margin:0 -6px 0 8px;padding:0 18px 0 14px!important;position:relative;z-index:2;box-shadow:0 3px 10px rgba(0,0,0,.35)}.sbs-bar.sbbc.bc2>.sbs-cpt>*{transform:skewX(12deg)}\n" +
    ".sbs-bar.sbbc.bc2 .sbs-tm{position:relative;overflow:hidden;isolation:isolate;background:none!important}\n" +
    ".sbs-bar.sbbc.bc2 .sbs-tm::before{content:'';position:absolute;top:0;bottom:0;z-index:-1;transform:skewX(-12deg);background:repeating-linear-gradient(45deg,rgba(255,255,255,.045) 0 2px,transparent 2px 8px),linear-gradient(125deg,color-mix(in srgb,var(--w) 30%,var(--uin7, #0b0f18)),color-mix(in srgb,var(--w) 52%,var(--uin7, #0b0f18)))}\n" +
    ".sbs-bar.sbbc.bc2 .sbs-tm.h{--w:var(--hc);margin-right:-14px;padding-right:30px}.sbs-bar.sbbc.bc2 .sbs-tm.h::before{left:14px;right:-24px;transform-origin:0 100%;border-left:3px solid color-mix(in srgb,var(--w) 55%,#fff);box-shadow:-3px 0 10px color-mix(in srgb,var(--w) 55%,transparent)}\n" +
    ".sbs-bar.sbbc.bc2 .sbs-tm.a{--w:var(--ac);margin-left:-14px;padding-left:30px}.sbs-bar.sbbc.bc2 .sbs-tm.a::before{left:-24px;right:14px;transform-origin:100% 0;border-right:3px solid color-mix(in srgb,var(--w) 55%,#fff);box-shadow:3px 0 10px color-mix(in srgb,var(--w) 55%,transparent)}\n" +
    ".sbs-bar.sbbc.bc2 .sbs-sc{position:relative;z-index:1;transform:skewX(-12deg);padding:0 8px!important;box-shadow:0 0 0 2px rgba(0,0,0,.3),0 6px 14px rgba(0,0,0,.35)}.sbs-bar.sbbc.bc2 .sbs-sc>*{transform:skewX(12deg)}\n" +
    ".sbs-bar.sbbc.bc2.g-h .sbs-sc u.h,.sbs-bar.sbbc.bc2.g-a .sbs-sc u.a{background:none;color:inherit}.sbs-bar.sbbc.bc2.g-h .sbs-sc{box-shadow:inset 0 -5px 0 color-mix(in srgb,var(--hc) 80%,#fff),0 0 0 2px rgba(0,0,0,.3)}.sbs-bar.sbbc.bc2.g-a .sbs-sc{box-shadow:inset 0 -5px 0 color-mix(in srgb,var(--ac) 80%,#fff),0 0 0 2px rgba(0,0,0,.3)}\n" +
    ".sbs-bar.sbbc.bc2 .sbs-tm em:empty{display:none}.sbs-bar.sbbc.bc2 .sbs-tm em{height:20px;padding:0 7px;border-radius:10px;background:rgba(0,0,0,.28);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);color:#fff}\n" +
    ".sbs-bar.sbbc.bc2 .sbs-clk{margin-left:-6px}\n" +
    ".sbh.sbbc.bc2 .sbh-meta .cp{clip-path:none;transform:skewX(-12deg);margin-left:6px;padding:0 18px 0 12px;background:linear-gradient(110deg,var(--cpc,var(--uin16, #3b4558)),color-mix(in srgb,var(--cpc,var(--uin16, #3b4558)) 62%,#000));box-shadow:0 3px 10px rgba(0,0,0,.3)}.sbh.sbbc.bc2 .sbh-meta .cp>*{transform:skewX(12deg)}\n" +
    ".sbh.sbbc.bc2 .sbh-res{clip-path:none;transform:skewX(-12deg);margin-right:4px;padding:0 16px}.sbh.sbbc.bc2 .sbh-res>span{display:inline-block;transform:skewX(12deg)}\n" +
    ".sbh.sbbc.bc2 .sbh-main{column-gap:0}.sbh.sbbc.bc2 .sbh-ctr{position:relative;z-index:1}\n" +
    ".sbh.sbbc.bc2 .sbh-tm{position:relative;overflow:hidden;isolation:isolate;background:none!important}\n" +
    ".sbh.sbbc.bc2 .sbh-tm::before{content:'';position:absolute;top:0;bottom:0;z-index:-2;transform:skewX(-12deg);background:repeating-linear-gradient(45deg,rgba(255,255,255,.045) 0 2px,transparent 2px 8px),linear-gradient(125deg,color-mix(in srgb,var(--w) 30%,var(--uin7, #0b0f18)),color-mix(in srgb,var(--w) 52%,var(--uin7, #0b0f18)))}\n" +
    ".sbh.sbbc.bc2 .sbh-tm::after{content:'';position:absolute;z-index:-1;top:50%;width:150px;height:150px;margin-top:-75px;background:var(--wm) center/contain no-repeat;opacity:.085;pointer-events:none}\n" +
    ".sbh.sbbc.bc2 .sbh-tm.h{--w:var(--hc);margin-right:-64px;padding-right:88px;padding-left:46px}.sbh.sbbc.bc2 .sbh-tm.h::before{left:22px;right:0;transform-origin:0 100%;border-left:4px solid color-mix(in srgb,var(--w) 55%,#fff);box-shadow:-4px 0 14px color-mix(in srgb,var(--w) 55%,transparent)}.sbh.sbbc.bc2 .sbh-tm.h::after{left:64px;transform:rotate(-12deg)}\n" +
    ".sbh.sbbc.bc2 .sbh-tm.a{--w:var(--ac);margin-left:-64px;padding-right:46px;padding-left:88px}.sbh.sbbc.bc2 .sbh-tm.a::before{left:0;right:22px;transform-origin:100% 0;border-right:4px solid color-mix(in srgb,var(--w) 55%,#fff);box-shadow:4px 0 14px color-mix(in srgb,var(--w) 55%,transparent)}.sbh.sbbc.bc2 .sbh-tm.a::after{right:64px;transform:rotate(12deg)}\n" +
    ".sbh.sbbc.bc2 .sbh-main.sbhx{column-gap:22px}.sbh.sbbc.bc2 .sbh-main.sbhx .sbh-tm.h{margin-right:-86px}.sbh.sbbc.bc2 .sbh-main.sbhx .sbh-tm.a{margin-left:-86px}\n" +
    "@media (max-width:1500px){.sbh.sbbc.bc2 .sbh-tm.h{padding-right:78px;padding-left:36px}.sbh.sbbc.bc2 .sbh-tm.a{padding-right:36px;padding-left:78px}.sbh.sbbc.bc2 .sbh-tm::after{width:110px;height:110px;margin-top:-55px}}\n" +
    ".sbh.sbbc.bc2 .sbh-sc{transform:skewX(-12deg)}.sbh.sbbc.bc2 .sbh-sc>u,.sbh.sbbc.bc2 .sbh-sc>b{display:inline-block;transform:skewX(12deg)}\n" +
    ".sbh.sbbc .sbh-caps{gap:6px}.sbh-cap{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 8px;border-radius:10px;background:rgba(0,0,0,.28);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);font-size:11.5px;font-weight:750;color:rgba(255,255,255,.92);white-space:nowrap}.sbh-cap i{display:inline-block;width:8px;height:11px;border-radius:1.5px;background:var(--uic3_17_2, #f5c518);transform:rotate(8deg)}.sbh-cap i.r{background:var(--uic1_12_2, #e5262f)}\n" +
    ".sbh.sbbc .sbh-sl em,.sbs-gl em{display:inline-block;padding:1px 7px;border-radius:4px;font-size:11.5px!important;font-weight:850;line-height:1.35;color:var(--uin9, #2a1a00)!important;background:linear-gradient(180deg,var(--uic3_18_1, #ffd76a),var(--uic3_15_1, #e8a91c));box-shadow:0 0 0 1px rgba(0,0,0,.25)}\n" +
    ".sbh.sbbc.bc2 .sbh-st .bb{gap:3px}.sbh.sbbc.bc2 .sbh-st .bb i{clip-path:polygon(0 0,100% 0,calc(100% - 6px) 100%,0 100%)}.sbh.sbbc.bc2 .sbh-st .bb i+i{clip-path:polygon(6px 0,100% 0,100% 100%,0 100%)}.sbh.sbbc.bc2 .sbh-st .lb b:not(.lo){font-size:22px}\n" +
    "body[class*=\"ysk-sbst-\"] .sbs-bar.sbbc.bc2 .sbs-tm.h::before,body[class*=\"ysk-sbst-\"] .sbs-bar.sbbc.bc2 .sbs-tm.a::before,body[class*=\"ysk-sbst-\"] .sbh.sbbc.bc2 .sbh-tm.h::before,body[class*=\"ysk-sbst-\"] .sbh.sbbc.bc2 .sbh-tm.a::before{background:none;box-shadow:none;border-color:var(--w)}body[class*=\"ysk-sbst-\"] .sbs-bar.bc2 .sbs-tm,body[class*=\"ysk-sbst-\"] .sbh.bc2 .sbh-tm{box-shadow:none!important}\n" +
    "html[data-theme='light'] body[class*=\"ysk-sbst-\"] .sbh.sbbc.bc2 .sbh-sc{background:var(--uin8, #0F172A);color:#fff}\n" +
    "body.v6:not(.hts-on) #sbSlim .sbh.bc2 .sbh-main{column-gap:0!important}body.v6:not(.hts-on) #sbSlim .sbh.bc2 .sbh-main.sbhx{column-gap:22px!important}\n" +
    ".sbh.sbbc.bc2 .sbh-wp,body.v6:not(.hts-on) #sbSlim .sbh.bc2 .sbh-wp{width:0!important;min-width:100%;max-width:none}.sbh.sbbc.bc2 .sbh-wp .n{display:none}.sbh.sbbc.bc2 .sbh-wp .ln{gap:8px;white-space:nowrap}\n" +
    "/* tm-even-v1 (jacob 12-11 '색 있는 걸 처음부터 세로를 좀 더 길게'): both club bands one fixed height from kick-off (fits 3 scorers), so a goal never changes the shape; more scorers scroll inside */\n" +
    ".sbh.sbbc.bc2 .sbh-main .sbh-tm{align-self:center!important;height:var(--tmh,180px);box-sizing:border-box}.sbh.sbbc.bc2 .sbh-tm .sbh-sl{max-height:76px;overflow:hidden auto;scrollbar-width:thin}.sbh.sbbc.bc2 .sbh-tm .sbh-sl>*{flex:none}\n" +
    "@media (max-width:1500px){.sbh.sbbc.bc2 .sbh-main .sbh-tm{--tmh:160px}.sbh.sbbc.bc2 .sbh-tm .sbh-sl{max-height:68px}}\n" +
    ".sbh.sbbc.bc2 .sbh-tm .sbh-nm,.sbh.sbbc.bc2 .sbh-tm .sbh-sl,.sbh.sbbc.bc2 .sbh-tm .sbh-ts,.sbs-bar.sbbc.bc2 .sbs-tm .nm{text-shadow:0 1px 2px rgba(0,0,0,.55)}\n" +
    ".sbs.sbs-pulse .sbs-bar.bc2 .sbs-sc u{animation:sbsP2 .6s ease-out 1}.sbs-pulse .sbh.sbbc.bc2 .sbh-sc u{animation:sbsP2 .7s ease-out 1}@keyframes sbsP2{0%{transform:skewX(12deg) scale(1.15)}100%{transform:skewX(12deg)}}@media (prefers-reduced-motion:reduce){.sbs.sbs-pulse .sbs-bar.bc2 .sbs-sc u,.sbs-pulse .sbh.sbbc.bc2 .sbh-sc u{animation:none}}\n" +
    ".sbs-bar.sbbc.bc2>.sbs-cpt>.cpw{display:inline-grid}.bc2 .cpw.ok .cpg{visibility:hidden}\n" +
    "@media (max-width:1180px){.sbs-bar.sbbc.bc2>.sbs-cpt>.cpw{display:none}.sbs-bar.sbbc.bc2>.sbs-cpt{padding:0 14px 0 10px!important}.sbh.sbbc .sbh-sl em{display:none}}\n" +
    "@media (prefers-reduced-motion:reduce){.sbs-bar.sbbc,.sbh.sbbc{transition:none}}\n";
  function bcss() { if (document.getElementById('sbbc-css')) return; var st = document.createElement('style'); st.id = 'sbbc-css'; st.textContent = BCSS; document.head.appendChild(st); }
  /* timeline goal list (bc-goals-v1, from jacob's 타임라인 시안): every goal in time order with the running score; our scorer's season count from the squad (squad goals + today's so far) */
  function seasonN(sq, name, k) { if (!sq || !name) return 0; var n = String(name).toLowerCase(), ln = last(name).toLowerCase(), g = null, lm = []; for (var i = 0; i < sq.length; i++) { var q = sq[i]; if (!q || !q.name) continue; var qn = String(q.name).toLowerCase(); if (qn === n) { g = q.goals; break; } if (ln.length >= 2 && last(q.name).toLowerCase() === ln) lm.push(q.goals); } if (g == null && lm.length === 1) g = lm[0]; return g == null ? 0 : (+g || 0) + k; }   // full name first; a last name only when one squad man has it
  function glist(m, goals, sq, mine, fin) {
    if (!goals.length) return '';
    /* newest first, so the latest goal is never the one cut off on a narrow window; no season count after the whistle (FM may already have added today's goals to the squad) */
    var h = 0, a = 0, cnt = {}, out = goals.map(function (g) { if (g.side === 'h') h++; else a++; var nm = last(g.p) || (g.side === 'h' ? m.home : m.away), k = g.side + '|' + (g.p || nm); cnt[k] = (cnt[k] || 0) + 1;
      var n = g.side === mine && !g.og && !fin ? seasonN(sq, g.p, cnt[k]) : 0; return { t: g.t, nm: nm, sc: h + '–' + a, og: g.og, n: n, side: g.side }; });
    var more = out.length > 4 ? out.length - 4 : 0, L = out.slice(-4).reverse();
    return '<div class="sbs-gl">' + L.map(function (x, i) { return '<span' + (i === 0 ? ' class="now" style="--gc:' + (x.side === 'h' ? 'var(--hc)' : 'var(--ac)') + '"' : '') + '><i class="mn">' + (x.t != null ? x.t + '′' : '') + '</i><b>' + esc(short(x.nm)) + (x.og ? ' (자책)' : '') + '</b><u>' + x.sc + '</u>' + (x.n ? '<em>시즌 ' + x.n + '호</em>' : '') + '</span>'; }).join('') + (more ? '<span class="more">+' + more + '골</span>' : '') + '</div>';
  }
  function hcss() { if (document.getElementById('sbh-css')) return; var st = document.createElement('style'); st.id = 'sbh-css'; st.textContent = HCSS; document.head.appendChild(st); bcss(); }
  // 빨강·주황 계열 팀색은 막대·점에서 흰색(밝은 테마는 남색)으로 — 빨강은 '나쁨·LIVE' 뜻으로만 남긴다. 무채색(흑백 팀)도 밝은 회색으로.
  /* tc-bar-v1 (jacob 12-08 '이거 팀색으로 나오게가능?'): the 경기 기록 split bars carry each club's own crest colour (red clubs too: the
     bar is a team swatch, not a 'bad' signal). Too dark on navy → lifted toward white; two colours too close → the opponent goes neutral grey. */
  function pairCols(hc, ac, hb, ab, mine) {
    var rgb = function (c) { var x = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(String(c || '')); return x ? [+x[1], +x[2], +x[3]] : null; };
    // bar-deep-v1 (jacob 12-11 '색상도 좀더 진하면'): a dark club colour is lifted in lightness only (HSL), keeping its saturation, so
    //   maroon reads crimson, not washed-out pink; a greyish colour stays as it is
    var lift = function (v) { var r = v[0] / 255, g = v[1] / 255, b = v[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = (mx + mn) / 2, d = mx - mn, S = d ? d / (1 - Math.abs(2 * L - 1)) : 0, H = 0;
      if (d) { H = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; H = (H * 60 + 360) % 360; }
      if (S < 0.15) { if (L >= 0.5) return v; L = 0.55; } else { L = Math.max(L, 0.47); if (L > 0.72) L = 0.72; S = Math.max(S, 0.62); }
      var C = (1 - Math.abs(2 * L - 1)) * S, X = C * (1 - Math.abs((H / 60) % 2 - 1)), m0 = L - C / 2, q = H < 60 ? [C, X, 0] : H < 120 ? [X, C, 0] : H < 180 ? [0, C, X] : H < 240 ? [0, X, C] : H < 300 ? [X, 0, C] : [C, 0, X];
      return q.map(function (c) { return Math.round((c + m0) * 255); }); };
    var h = rgb(hc), a = rgb(ac); h = h && lift(h); a = a && lift(a);
    var out = [h ? 'rgb(' + h.join(',') + ')' : hb, a ? 'rgb(' + a.join(',') + ')' : ab];
    if (h && a) { var d = Math.sqrt(Math.pow(h[0] - a[0], 2) + Math.pow(h[1] - a[1], 2) + Math.pow(h[2] - a[2], 2)); if (d < 120) out[mine === 'h' ? 1 : 0] = '#8a94a6'; }
    return out;
  }
  function safe(c, fb) {
    var x = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(String(c || '')); if (!x) return fb;
    var r = x[1] / 255, g = x[2] / 255, b = x[3] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, d = mx - mn;
    if (d < .12) return 'var(--sbh-neu,#cfd6e0)';
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
    return (h < 40 || h > 330) ? 'var(--sbh-red,#eef2f7)' : c;
  }
  function sget(k) { try { return JSON.parse(sessionStorage.getItem('yagobi.sbh.' + k) || 'null'); } catch (e) { return null; } }
  function sset(k, v) { try { sessionStorage.setItem('yagobi.sbh.' + k, JSON.stringify(v)); } catch (e) { } }
  function whist(w, min) {
    var k = 'w' + S.key, H = S.wh || (S.wh = {}), a = H[k] || (H[k] = sget(k) || []);
    if (w != null && min != null) { var l = a[a.length - 1]; if (!l || l[0] !== min) { a.push([min, Math.round(w)]); if (a.length > 140) a.shift(); sset(k, a); } }
    return a;
  }
  function hero(m, opts) {
    opts = opts || {};
    var min = clock(m), ht = half(m), goals = goalsOf(m), T = track(m, min), fin = fin0(m), mine = m.mineHome ? 'h' : 'a';
    var base = ht ? '' : min == null ? '' : min > 90 && !/first|1st/i.test(String(m.period || '')) ? 90 : min > 45 && /first|1st/i.test(String(m.period || '')) ? 45 : min > 120 ? 120 : 0;
    var pk = null; if (fin) try { pk = Y.psoOf ? Y.psoOf(null, m) : null; } catch (e) { pk = null; }
    var wp = opts.winP; if (fin && wp) wp = pk && pk.w ? { w: (pk.w === 'W') === (mine === 'h') ? 100 : 0, l: (pk.w === 'W') === (mine === 'a') ? 100 : 0, d: 0 } : null; // ft-wp-v1: no win % after FT
    var w = wp && wp.w != null ? Math.round(mine === 'h' ? wp.w : wp.l) : null, dr = wp && wp.d != null ? Math.round(wp.d) : null, ls = w != null && dr != null ? Math.max(0, 100 - w - dr) : null;
    var hist = whist(fin ? null : w, min);
    var hc = teamCol(m.homeLogo, again), ac = teamCol(m.awayLogo, again);
    var hcac = apart(hc, ac, m.mineHome ? 'h' : 'a'); hc = hcac[0]; ac = hcac[1];
    var hb = safe(hc, mine === 'h' ? '#4c8dff' : 'var(--sbh-neu,#cfd6e0)'), ab = safe(ac, mine === 'a' ? '#4c8dff' : 'var(--sbh-neu,#cfd6e0)');
    try { var R = document.documentElement.style; R.setProperty('--sbhb', hb); R.setProperty('--sbab', ab); } catch (e) { }
    try { var P2 = pairCols(hc, ac, hb, ab, mine); R.setProperty('--sbhc', P2[0]); R.setProperty('--sbac', P2[1]); } catch (e) { }   // tc-bar-v1   // the 경기 기록 card under the board uses the same safe team colours
    if (hb === ab) ab = 'var(--sbh-neu,#cfd6e0)';
    var tag = fin ? 'FT' : ht ? '하프타임' : (min != null ? (base ? base + "'+" + (min - base) : min + "'") : ''), sub = fin ? (pk ? ' <em>' + (pk.u != null ? pk.u + '-' + pk.t + ' ' : '') + 'PK</em>' : '') : ht ? '' : min != null ? ' <em>' + (min > 45 && !/first|1st/i.test(String(m.period || '')) ? '후반' : '전반') + '</em>' : '';
    var tb = opts.tab || {}, fm = function (f) { f = String(f || '').toUpperCase().replace(/[^WDL]/g, '').slice(-5); return f ? '<span class="sbh-fm">' + f.split('').map(function (c) { return '<i class="' + c + '">' + ({ W: '승', D: '무', L: '패' })[c] + '</i>'; }).join('') + '</span>' : ''; };
    // sub-n-v1 (PC 단계 112: HT 교체 Ayling ↔ Phillips 뒤에도 '교체 0 명'): FM gives no 'on' minute on a man who came on — the app marks him
    // from MatchTime (mcMarkCopy / mcOnAt, the same count the 평점 list uses); 'on' alone is the mock's shape
    var subsN = function (s) { var n = 0; try { if (Y.mcOurSubs) n = Y.mcOurSubs(m, s === 'h').length; else n = (m[s + 'Men'] || []).filter(function (p) { return p && p.on; }).length; } catch (e) { } return Math.max(n, m._subs ? m._subs[s] || 0 : 0); };   // ft-subs-v1
    var cd = function (s) { var c = cards(m, s), n = subsN(s), o = '';   // bc2-v1: small capsules, only what happened (title keeps the full sentence)
      if (c.y) o += '<span class="sbh-cap" title="경고 ' + c.y + '장"><i class="y"></i>' + c.y + '</span>'; if (c.r) o += '<span class="sbh-cap" title="퇴장 ' + c.r + '명"><i class="r"></i>' + c.r + '</span>'; if (n) o += '<span class="sbh-cap" title="교체 ' + n + '명">교체 ' + n + '</span>';
      return o; };
    var scl = function (s) { var by = {}, order = [], ogN = {}; goals.filter(function (g) { return g.side === s; }).forEach(function (g) { var n = (g.og ? 'og|' : '') + (g.p || '?'); if (!by[n]) { by[n] = []; order.push(n); } if (!g.og) ogN[n] = 1; by[n].push((g.t != null ? g.t + "'" : '') + (g.og ? ' (자책)' : '')); });
      return order.map(function (n) { var full = n.replace(/^og\|/, ''), sn = s === mine && ogN[n] && !fin ? seasonN(opts.sq, full, by[n].length) : 0; return '<div>' + (Y.evIc ? Y.evIc({ k: 'goal', og: /^og\|/.test(n) }) : '⚽') + ' <b>' + esc(last(full) || '?') + '</b> ' + by[n].join(' ') + (sn ? ' <em>시즌 ' + sn + '호</em>' : '') + '</div>'; }).join(''); };   // bc-goals-v1: our scorer's season count
    var crestH = function (id, nm, c) { return '<span class="sbh-cr" style="--c:' + (c || '#3b4558') + '"><i class="ini">' + esc(String(nm || '?').charAt(0)) + '</i>' + (function () { var u = null; try { u = Y.logoSrc ? Y.logoSrc(id, nm) : null; } catch (e) { } if (!u && id != null) u = '/img/club/' + encodeURIComponent(id); return u ? '<img src="' + esc(u) + '" alt="" onerror="this.remove()">' : ''; })() + '</span>'; };   // crest-src-v1
    var team = function (s) {
      var nm = s === 'h' ? m.home : m.away, t = tb[s] || {}, info = (t.pos ? t.pos + '위 ' : '') + fm(t.form);
      var nmW = String(nm || '').split(/\s+/).reduce(function (x, w) { return Math.max(x, w.length); }, 0);   // sbh-name-fit-v1 (PC 12-08 미들즈브러 HT: '미들스브 / 러'): a long single word gets smaller letters, never a break inside the word
      var txt = '<div><div class="sbh-nm' + (nmW >= 7 ? ' n7' : nmW >= 5 ? ' n5' : '') + '" title="' + esc(nm) + '">' + esc(nm) + '</div>' + (info ? '<div class="sbh-ts">' + info + '</div>' : '') + (cd(s) ? '<div class="sbh-ts sbh-caps">' + cd(s) + '</div>' : '') + '<div class="sbh-sl">' + scl(s) + '</div></div>';
      var cr = crestH(s === 'h' ? m.homeLogo : m.awayLogo, nm, s === 'h' ? hc : ac);
      var wu = null; try { wu = Y.logoSrc ? Y.logoSrc(s === 'h' ? m.homeLogo : m.awayLogo, nm) : null; } catch (e) { } if (!wu && (s === 'h' ? m.homeLogo : m.awayLogo) != null) wu = '/img/club/' + encodeURIComponent(s === 'h' ? m.homeLogo : m.awayLogo);
      return '<div class="sbh-tm ' + s + '"' + (wu ? ' style="--wm:url(\'' + esc(String(wu).replace(/['()\\]/g, '')) + '\')"' : '') + '>' + (s === 'h' ? txt + cr : cr + txt) + '</div>';   // bc2-v1: --wm = faint crest watermark
    };
    // 0–90′ 타임라인 (골 = 동그라미, 카드 = 네모, 지금 = 흰 점). 위 = 홈 · 아래 = 원정
    // tl-top-v1 (jacob 12-08 '2번 왼쪽으로 · 3번사진을 2번 오른쪽에 · 전체적인 세로 줄일수있을듯'): on a wide live board the timeline rides in the top row,
    // right of the goal strip (strip left, the old centring undone), so the board loses a whole row; narrow boards and FT keep it below
    var noTl = !opts.ft && !!(opts.fl || opts.fr);   // tl-off-v1 (jacob 12-10 '위에 타임라인 사실 필요없을듯'): 경기 흐름 next to the board already shows goals and cards
    var tlTop = !noTl && !opts.ft && (opts._w || 1200) >= 1500;
    var W = tlTop ? Math.max(420, Math.round((opts._w || 1200) * 0.40)) : Math.max(600, Math.round((opts._w || 1200) - 60)), y = 30, X = function (t) { return Math.max(0, Math.min(W, (t || 0) / 90 * W)); }, o = [];
    o.push('<rect x="0" y="' + (y - 4) + '" width="' + W + '" height="8" rx="4" fill="var(--soft,#232e40)" stroke="var(--line,#2c3647)" stroke-width="1.5"/>');   // tl-track-v1 (Fable final): the part still to play stays visible on every skin
    if (min == null && fin) min = 90;   // a finished match fills the bar
    if (min != null) o.push('<rect x="0" y="' + (y - 4) + '" width="' + X(Math.min(min, 90)) + '" height="8" rx="4" fill="var(--faint,#8693a6)" opacity=".6"/>');
    [15, 30, 60, 75].forEach(function (t) { o.push('<line x1="' + X(t) + '" x2="' + X(t) + '" y1="' + (y - 7) + '" y2="' + (y + 7) + '" stroke="var(--muted)" stroke-width="1.5" opacity=".7"/><text x="' + X(t) + '" y="' + (y + 38) + '" text-anchor="middle">' + t + "'</text>"); });   // bc2-v1: 15′ ticks
    o.push('<rect x="' + (W / 2 - 15) + '" y="' + (y - 8) + '" width="30" height="16" rx="3" fill="var(--uin18, #4b5563)"/><text x="' + W / 2 + '" y="' + (y + 4) + '" text-anchor="middle" fill="#fff" font-weight="800" font-size="10.5">HT</text>');   // HT badge sits on the line (labels below stay free for goals)
    // tl-tip-v1 (jacob 12-08 '마우스 올리면 어떤건지'): every mark says what it was on hover (the app's quick tip, data-mctip), with a wider hit area
    var tip = function (ic, t, what, who, side, more) { return esc('<b>' + ic + ' ' + (t != null ? t + "' " : '') + what + (who ? ' · ' + esc(who) : '') + '</b><br>' + esc(side === 'h' ? m.home : m.away) + (more ? ' · ' + more : '')); };
    goals.forEach(function (g) { var up = g.side === 'h', yy = up ? y - 17 : y + 17, c = up ? 'var(--hb)' : 'var(--ab)', sc = g.side === mine ? '골' : '실점';
      o.push('<g class="sbh-tlm" data-mctip="' + tip('⚽', g.t, g.og ? '자책골' : sc, g.p, g.og ? (g.side === 'h' ? 'a' : 'h') : g.side, g.og ? esc(g.side === 'h' ? m.home : m.away) + ' 득점' : g.p2 ? '도움 ' + esc(g.p2) : '') + '"><circle cx="' + X(g.t) + '" cy="' + yy + '" r="14" fill="#000" fill-opacity="0"/><circle cx="' + X(g.t) + '" cy="' + yy + '" r="6.5" fill="#f4f6f9" stroke="' + c + '" stroke-width="3"/><text x="' + (X(g.t) + 11) + '" y="' + (yy + 4) + '" fill="var(--ink)" font-weight="700">' + (g.t != null ? g.t + "'" : '') + '</text></g>'); });
    ['h', 'a'].forEach(function (s) { (m[s + 'Inc'] || []).forEach(function (i) { var k = kind(i && i.type); if (k !== 'yellow' && k !== 'red') return; var t = minute(i), up = s === 'h', yy = up ? y - 24 : y + 11; o.push('<g class="sbh-tlm" data-mctip="' + tip(k === 'red' ? '🟥' : '🟨', t, k === 'red' ? '퇴장' : '경고', i.p, s) + '"><rect x="' + (X(t) - 10) + '" y="' + (yy - 5) + '" width="21" height="22" fill="#000" fill-opacity="0"/><rect x="' + (X(t) - 4) + '" y="' + yy + '" width="9" height="12" rx="1.5" fill="' + (k === 'red' ? '#e5262f' : '#f5c518') + '"/></g>'); }); });
    if (min != null && !fin) o.push('<circle cx="' + X(Math.min(min, 90)) + '" cy="' + y + '" r="6.5" fill="var(--ink)" stroke="var(--panel,#131a26)" stroke-width="3"/>');
    o.push('<text x="0" y="' + (y + 38) + '">0\'</text><text x="' + W + '" y="' + (y + 38) + '" text-anchor="end">90\'</text>');
    var tl = noTl ? '' : tlTop ? '<div class="sbh-tl top" title="경기 타임라인 · 위 = ' + esc(m.home || '') + ' · 아래 = ' + esc(m.away || '') + '"><svg viewBox="-12 -2 ' + (W + 24) + ' 74">' + o.join('') + '</svg></div>'
      : '<div class="sbh-tl"><small>경기 타임라인 · 위 = ' + esc(short(m.home)) + ' · 아래 = ' + esc(short(m.away)) + '</small><svg viewBox="-12 -2 ' + (W + 24) + ' 74">' + o.join('') + '</svg></div>';
    var s3 = function (lab, h, a, f) { if (h == null || a == null) return ''; var t = (h + a) || 1; return '<div class="sbh-s"><div class="lb"><b class="' + (h >= a ? '' : 'lo') + '">' + f(h) + '</b><span>' + lab + '</span><b class="' + (a >= h ? '' : 'lo') + '">' + f(a) + '</b></div><div class="bb"><i style="flex:' + (h / t).toFixed(3) + ';background:' + (h >= a ? 'var(--hb)' : 'var(--line,#2f3b50)') + '"></i><i style="flex:' + (a / t).toFixed(3) + ';background:' + (a >= h ? 'var(--ab)' : 'var(--line,#2f3b50)') + '"></i></div></div>'; };
    var so = st(m, 'h', 'ShotsOnTarget'), sa = st(m, 'a', 'ShotsOnTarget');
    var sp = hist.length > 1 ? '<div class="sbh-sp"><svg viewBox="0 0 130 34"><line x1="0" x2="130" y1="17" y2="17" stroke="var(--line)" stroke-dasharray="2 3"/><polyline fill="none" stroke="var(--' + (mine === 'h' ? 'hb' : 'ab') + ')" stroke-width="2" points="' + hist.map(function (p) { return (Math.min(p[0], 95) / 95 * 130).toFixed(1) + ',' + (32 - p[1] / 100 * 30).toFixed(1); }).join(' ') + '"/></svg>이길 확률 변화</div>' : '';
    var stats = s3('점유율', st(m, 'h', 'TotalPossession') != null ? Math.round(st(m, 'h', 'TotalPossession')) : null, st(m, 'a', 'TotalPossession') != null ? Math.round(st(m, 'a', 'TotalPossession')) : null, function (v) { return v + '%'; }) +
      s3('슈팅' + (so != null && sa != null ? ' (유효 ' + so + '–' + sa + ')' : ''), st(m, 'h', 'TotalShots'), st(m, 'a', 'TotalShots'), String) +
      s3('기대 득점 xG', st(m, 'h', 'ExpectedGoals'), st(m, 'a', 'ExpectedGoals'), function (v) { return v.toFixed(2); }) + sp;
    // ft-nowp-v1 (PC stage 110 ⚠: '승 4% 무 92% 4%' and 일시정지 Space under a final 0-0): no win chance and no pause button once the match is over
    // wp-side-v1 (jacob 12-08 14:31 KST PC: '우리 승 33%' sat under the home side when we were away): each % sits under its own team
    var hw = mine === 'h' ? w : ls, aw = mine === 'h' ? ls : w;
    var wpb = w != null && dr != null && !fin ? '<div class="sbh-wp"><div class="bb"><i style="flex:' + Math.max(hw, 1) + ';background:var(--hb)"></i><i style="flex:' + Math.max(dr, 1) + ';background:var(--faint)"></i><i style="flex:' + Math.max(aw, 1) + ';background:var(--ab)"></i></div><div class="ln"><span' + (mine === 'h' ? ' class="me"' : '') + '>' + '<i class="n">' + esc(short(m.home)) + ' </i>승 <b>' + hw + '%</b></span><span>무 ' + dr + '%</span><span' + (mine === 'a' ? ' class="me"' : '') + '>' + '<i class="n">' + esc(short(m.away)) + ' </i>승 <b>' + aw + '%</b></span></div></div>' : '';
    var ev = S.strip && !(opts.gs && (S.strip.k === 'goal' || S.strip.k === 'og')) ? '<div class="sbh-ev" style="--ec:' + (S.strip.own === 'h' ? 'var(--hb)' : 'var(--ab)') + '">' + evHtml(S.strip, m, w) + '</div>' : '';
    var comp = opts.comp || m.comp || '';
    // st-move-v1 (jacob 12-08 14:33 KST '이것들도 밑에 경기기록에 넣어버리자'): live board keeps score · clock · win chance; 점유율 · 슈팅 · xG live in the 경기 기록 card
    if (!opts.ft) stats = '';
    var resTab = '', htS = '';
    if (opts.ft) { var us = +(mine === 'h' ? m.hs : m.as) || 0, th = +(mine === 'h' ? m.as : m.hs) || 0, rk = us > th ? 'w' : us < th ? 'l' : 'd';
      if (pk && pk.w) rk = pk.w === 'W' ? 'w' : 'l';   // psoOf: w is OUR side (W = we won the shoot-out)
      var pts = !(pk && pk.w) && leagueLike(comp) ? (rk === 'w' ? 3 : rk === 'd' ? 1 : 0) : null;
      resTab = m.hs == null || m.as == null ? '' : pk && !pk.w ? '<span class="sbh-res d"><span>승부차기</span></span>' : '<span class="sbh-res ' + rk + '"><span>' + (pk && pk.w ? '승부차기 ' : '') + ({ w: '승', d: '무', l: '패' })[rk] + (pts != null ? ' · ' + pts + '점' : '') + '</span></span>';
      var h1 = 0, a1 = 0; goals.forEach(function (g) { if (g.t != null && g.t <= 45) { if (g.side === 'h') h1++; else a1++; } });
      if (goals.length && goals.length === (+m.hs || 0) + (+m.as || 0)) htS = '<small class="sbh-hts">전반 ' + h1 + '–' + a1 + '</small>'; }
    return '<div class="sbd-wrap sbh-wrap' + (S.open && !opts.ft ? ' uo' : '') + '" style="--hc:' + (hc || hb) + ';--ac:' + (ac || ab) + ';--hb:' + hb + ';--ab:' + ab + '"><div class="sbh sbbc bc2' + (fin ? ' done' : ht ? ' ht' : '') + (opts.ft ? ' ftc' : '') + '" ' + bcComp(comp) + '>' +
      '<div class="sbh-meta">' + (comp ? '<span class="cp">' + cpLogo(comp) + '<span>' + esc(comp) + '</span></span>' : '') + (opts.line ? '<span>' + esc(opts.line) + '</span>' : '') + (opts.agg ? '<span class="sbh-agg ' + esc(opts.agg.cls) + '">🧮 ' + esc(opts.agg.txt) + '</span>' : '') + (opts.ft ? '' : '<div class="sbh-gs">' + (opts.gs || '') + '</div>') + (tlTop ? tl : '') + (opts.ft ? '' : '<button type="button" class="ls2" data-sbh="slim" title="60px 작은 점수판으로 바꿔요">작은 점수판</button>') + (opts.ft ? resTab : '') + (opts.pause && !fin ? '<button type="button" class="ls2 pz" data-sbh="pause" title="FM 경기 일시정지 (스페이스바)">' + esc(opts.pause) + '<kbd>Space</kbd></button>' : '') + '</div>' + ev +
      '<div class="sbh-main' + (opts.fl || opts.fr ? ' sbhx' + (opts.fl ? '' : ' sbh-l0') + (opts.fr ? '' : ' sbh-r0') : '') + '">' + (opts.fl || opts.fr ? '<div class="sbh-fl l' + (/mfl-none/.test(opts.fl || '') ? ' fl-none' : '') + '">' + (opts.fl || '') + '</div>' : '') + team('h') + '<div class="sbh-ctr"><span class="sbh-clk">' + (m.live && !fin && !ht ? '<i></i>' : '') + tag + sub + '</span><div class="sbh-sc"><u class="h">' + esc(m.hs == null ? '0' : m.hs) + '</u><b>–</b><u class="a">' + esc(m.as == null ? '0' : m.as) + '</u></div>' + htS + wpb + '</div>' + team('a') + (opts.fl || opts.fr ? '<div class="sbh-fl r' + (/mfl-none/.test(opts.fr || '') ? ' fl-none' : '') + '">' + (opts.fr || '') + '</div>' : '') + '</div>' +
      (tlTop ? '' : tl) + (stats ? '<div class="sbh-st">' + stats + '</div>' : '') + (opts.fl || opts.fr ? '<div class="sbh-un"><div class="sbh-fl l">' + (opts.fl || '') + '</div><div class="sbh-fl r">' + (opts.fr || '') + '</div></div>' : '') + (opts.co ? '<div class="sbh-co" title="' + esc(opts.co[1]) + '"><button type="button" class="sbh-cox" data-cox="1" title="닫기 · 다음 말이 나오면 다시 보여요" aria-label="비서 말 닫기">✕</button>' + (Y.coachAv ? Y.coachAv('sbh-av') : '') + '<b>비서</b>' + (opts.co[0] ? '<small>' + esc(opts.co[0]) + '</small>' : '') + '<span>' + esc(opts.co[1]) + '</span></div>' : '') + '</div></div>';   // ls15-off-v1 (jacob 12-08 '그냥 빼자 안이쁘다'): the big board no longer opens the 15분 점수판 table (button + HT auto-open gone); the desk's 15분 구간표 card stays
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
      if (e.k === 'goal' || e.k === 'og') { host.classList.remove('sbs-pulse'); void host.offsetWidth; host.classList.add('sbs-pulse'); clearTimeout(S.pulT); S.pulT = setTimeout(function () { host.classList.remove('sbs-pulse'); }, 1300); }   /* pulse-off-v1: else every redraw replays it; one short flash, then still */
    }
    if (!S.strip || (S.strip.k !== 'goal' && S.strip.k !== 'og')) S.lastW = wNow;
    var sig = [m.hs, m.as, clock(m), half(m), m.done, fin0(m) && Y.psoOf ? JSON.stringify(Y.psoOf(null, m)) : '', S.open, S.strip && S.strip.t + S.strip.k + S.strip.p, st(m, 'h', 'TotalShots'), st(m, 'a', 'TotalShots'), st(m, 'h', 'ShotsOnTarget'), st(m, 'a', 'ShotsOnTarget'), st(m, 'h', 'ExpectedGoals'), st(m, 'a', 'ExpectedGoals'), Math.round(st(m, 'h', 'TotalPossession') || 0), (m.hInc || []).length, (m.aInc || []).length, (m.hMen || []).length, (m.aMen || []).length, wNow == null ? '' : Math.round(wNow), S.col[m.homeLogo], S.col[m.awayLogo], opts && opts.hero ? 'H' + JSON.stringify(opts.tab || '') + (opts.line || '') + (opts.pause || '') + JSON.stringify(opts.co || '') + (opts.fl || '') + (opts.fr || '') + Math.round((host.clientWidth || 0) / 40) : ''].join('|');
    sig += '|' + (opts && opts.agg ? opts.agg.txt : '');   // cup-agg-v1
    sig += '|' + ((opts && opts.gs) || '').length + ((opts && opts.gs) || '').slice(-60);   // gs-top-v1
    if (sig === S.sig) return; S.sig = sig;
    var H = opts && opts.hero; if (H) { hcss(); opts._w = host.clientWidth || 1200; }
    host.classList.toggle('sbh-host', !!H);
    var hx = H ? hero(m, opts) : html(m, opts);
    // sb-morph-v1 (경기 중 CPU): the clock moves every second; only what changed is written (the board was rebuilt whole each second)
    if (Y.morphInto && host.firstChild) Y.morphInto(host, hx); else host.innerHTML = hx;
    if (H) { try { heroFit(host, opts._w); } catch (e) { } }   // ko-name-v2
    if (H && Y.bmiKick) { try { Y.bmiKick(host, m); } catch (e) { } }   // bmi-v6: 🔥 빅매치 인트로 over the v6 board (once per match, item worn)
    var b = host.querySelector(H ? '.sbh-meta .ls' : '.sbs-bar'); if (b) b.onclick = function () { S.open = !S.open; S.sig = ''; render(host, m, opts); };
    if (H) [].forEach.call(host.querySelectorAll('[data-sbh]'), function (x) { x.onclick = function () { var k = x.getAttribute('data-sbh'), t = k === 'pause' ? document.querySelector('#view-game .gm-pause') : document.getElementById('sbBigT'); if (t) t.click(); }; });
  }
  // ko-name-v2 (jacob 12-11 '브래드포... / 웨스트 ... / Swan 28' ...'): a team name that does not fit gets smaller letters (85 %, then 72 %),
  // then the short name (브래드퍼드, 웨스트 브롬); a scorer line that does not fit drops its '시즌 N호' (the goal strip has it), then wraps.
  // fit-memo-v1 (lightness pass 12-12): the board is morphed every second (the clock), which puts the full names and sizes back, and
  // heroFit then measured every name again (forced layout each second). The answer for a name at a board width is kept and put
  // back without measuring; a new name, scorer line or board width is measured once.
  function heroFit(host, W) {
    if (S.fitW !== W || S.fitK !== S.key) { S.fitC = {}; S.fitW = W; S.fitK = S.key; }
    var C = S.fitC, over = function (x) { return x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 2; };
    [].forEach.call(host.querySelectorAll('.sbh-nm'), function (n, ix) {
      var full = n.getAttribute('title') || n.textContent, key = 'n' + ix + '|' + full + '|' + n.clientWidth + '|' + document.body.className, r = C[key];   // the cell's own width (side panels arriving change it at the same board width), skin / name-language classes
      if (r !== undefined) { if (r) { if (r.t && n.textContent !== r.t) n.textContent = r.t; n.style.fontSize = r.fs; } return; }
      if (!n.clientWidth) return;
      if (!over(n)) { C[key] = null; return; }
      var base = parseFloat(getComputedStyle(n).fontSize) || 30, i;
      for (i = 0; i < 2; i++) { n.style.fontSize = Math.round(base * (i ? .72 : .85)) + 'px'; if (!over(n)) { C[key] = { fs: n.style.fontSize }; return; } }
      var sh = /[가-힣]/.test(full) && Y.sbxCode ? Y.sbxCode(full) : '';
      if (sh && sh !== full) { n.textContent = sh; n.style.fontSize = Math.round(base * .85) + 'px'; if (over(n)) n.style.fontSize = Math.round(base * .72) + 'px'; C[key] = { t: sh, fs: n.style.fontSize }; }
      else C[key] = { fs: n.style.fontSize };
    });
    [].forEach.call(host.querySelectorAll('.sbh-sl>div'), function (d, ix) {
      var key = 's' + ix + '|' + d.textContent + '|' + d.clientWidth, r = C[key];
      if (r !== undefined) { if (r) { d.classList.add('sbh-ne'); if (r.ws) d.style.whiteSpace = 'normal'; } return; }
      if (!d.clientWidth) return;
      if (!over(d)) { C[key] = null; return; }
      d.classList.add('sbh-ne'); var ws = over(d); if (ws) d.style.whiteSpace = 'normal'; C[key] = { ws: ws };
    });
  }
  /* sb-ft-v1 (jacob 12-08 '스코어보드 디자인이랑 대회 로고 이상하게'): the last match between matches gets the same big board, finished —
     no live buttons, no event strip; the live board's own state (shots per 15', win-chance line) is left as it was */
  function ft(m, opts) {
    if (!m) return '';
    hcss();
    var keep = { key: S.key, strip: S.strip, open: S.open }, out = '';
    try {
      S.key = 'ft|' + [m.date, m.home, m.away].join('|'); S.strip = null; S.open = false;
      var mm = {}; for (var k in m) mm[k] = m[k]; mm.done = true; mm.live = false;
      out = hero(mm, { ft: 1, comp: (opts && opts.comp) || m.comp, line: opts && opts.line, tab: opts && opts.tab, _w: (opts && opts._w) || 1200 });
    } catch (e) { out = ''; }
    S.key = keep.key; S.strip = keep.strip; S.open = keep.open;
    return out;
  }
  Y.sbSlim = { render: render, html: html, ft: ft, _S: S };
})();
