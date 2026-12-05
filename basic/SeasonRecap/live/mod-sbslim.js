/* 야고비 6 · 슬림 점수판 (sb-slim-v1) — from the 6 design hand-off; loaded by mod-rooms only under 6 during our live match.
 * Input: d.liveMatch.match (LiveMatch.Detail): home, away, hs, as, time, period, mineHome, live, done,
 *        hStats/aStats {TotalShots, ExpectedGoals, TotalPossession, YellowCards, RedCards, ...}, hInc/aInc [{type,time,p,p2}].
 * Call AFTER spoilGate(d) so held-back goals are already out of hInc/aInc and the score.
 * One bar (46px) + a goal strip for 8 s + an "이닝" linescore (15-min blocks) that opens on click or at half-time.
 * Weight: no timers while idle except the one 8 s strip timeout; re-renders only when the signature changes.
 * Optional: opts.winP = {w,d,l} in % from the shared calculator; the chip is hidden when absent (no own maths here).
 * Inside app.js, swap kind()/minute() for mcIncKind / mcIncMin / mcMinute and half() for mcHalf.
 */
(function () {
  var Y = window.YG; if (!Y || Y.sbSlim) return;
  var S = { key: '', sig: '', goals: -1, strip: null, stripT: 0, open: false, shots: {} };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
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
    var k = S.key, b = blk(min), T = S.shots[k] || (S.shots[k] = { h: [0, 0, 0, 0, 0, 0, 0], a: [0, 0, 0, 0, 0, 0, 0], lh: null, la: null, from: b });
    /* opened mid-match: blocks before the first sample are unknown ('–'), never a fake 0; the first total is not booked */
    ['h', 'a'].forEach(function (s) { var v = st(m, s, 'TotalShots'), l = T['l' + s]; if (v == null) return; if (l != null && v > l) T[s][b] += v - l; T['l' + s] = v; });
    return T;
  }
  function blk(min) { return Math.max(0, Math.min(5, Math.floor(((min || 1) - 1) / 15))); }
  function line(m, T, goals, min) {
    var cur = half(m) ? 2 : blk(min), hd = ['0–15', '15–30', '30–45', '45–60', '60–75', '75–90'];
    function row(s, name) {
      return '<tr><td class="nm">' + esc(short(name)) + '</td>' + hd.map(function (_, i) {
        var g = goals.filter(function (x) { return x.side === s && blk(x.t) === i; }).length;
        return '<td class="' + (i === cur && !m.done ? 'now ' : '') + (i > cur && !m.done ? 'fut' : '') + '">' + (i > cur && !m.done ? '·' : i < T.from ? '–' : T[s][i]) + (g ? '<i class="gl ' + s + '"></i>'.repeat(g) : '') + '</td>';
      }).join('') + '<td class="sep">' + (s === 'h' ? m.hs : m.as) + '</td><td>' + (st(m, s, 'TotalShots') == null ? '–' : st(m, s, 'TotalShots')) + '</td><td>' + (st(m, s, 'ExpectedGoals') != null ? st(m, s, 'ExpectedGoals').toFixed(2) : '–') + '</td></tr>';
    }
    return '<table class="sbs-ls"><tr><th></th>' + hd.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '<th class="sep">골</th><th>슈팅</th><th>xG</th></tr>' + row('h', m.home) + row('a', m.away) + '</table>' +
      '<div class="sbs-note">칸 숫자 = 그 15분 동안 슈팅 · ● = 골</div>';
  }
  function html(m, opts) {
    opts = opts || {};
    var min = clock(m), ht = half(m), goals = goalsOf(m), T = track(m, min);
    var xh = st(m, 'h', 'ExpectedGoals'), xa = st(m, 'a', 'ExpectedGoals'), ch = cards(m, 'h'), ca = cards(m, 'a');
    var mine = m.mineHome ? 'h' : 'a', wp = opts.winP;
    var tag = m.done ? 'FT' : ht ? 'HT' : (min != null ? min + "'" : '');
    var card = function (c) { return (c.y ? '<i class="y"></i>' + (c.y > 1 ? c.y : '') : '') + (c.r ? '<i class="r"></i>' + (c.r > 1 ? c.r : '') : ''); };
    var bar = '<div class="sbs-bar' + (m.done ? ' done' : ht ? ' ht' : '') + '" role="button" tabindex="0" title="눌러서 15분 점수판 펼치기">' +
      '<span class="sbs-clk">' + (m.live && !m.done && !ht ? '<i></i>' : '') + tag + '</span>' +
      '<span class="sbs-tm h' + (mine === 'h' ? ' me' : '') + '"><em>' + card(ch) + '</em>' + esc(short(m.home)) + crest(m.homeLogo, m.home) + '</span>' +
      '<span class="sbs-sc">' + esc(m.hs == null ? '0' : m.hs) + '<b>–</b>' + esc(m.as == null ? '0' : m.as) + '</span>' +
      '<span class="sbs-tm a' + (mine === 'a' ? ' me' : '') + '">' + crest(m.awayLogo, m.away) + esc(short(m.away)) + '<em>' + card(ca) + '</em></span>' +
      (xh != null && xa != null ? '<span class="sbs-mini">xG <b>' + xh.toFixed(2) + '</b> – ' + xa.toFixed(2) + '</span>' : '') +
      (wp && wp.w != null ? '<span class="sbs-mini">이길 확률 <b>' + Math.round(mine === 'h' ? wp.w : wp.l) + '%</b></span>' : '') +
      '<span class="sbs-more">' + (S.open ? '접기' : '15분 점수판') + '</span></div>';
    var strip = S.strip ? '<div class="sbs-goal ' + S.strip.side + '"><b>' + (S.strip.og ? '자책골' : '골') + '</b> ' + esc(S.strip.tx || S.strip.t) + "' " + esc(S.strip.p || '') + (S.strip.p2 ? '<span>' + esc(S.strip.p2) + ' 도움</span>' : '') + '</div>' : '';
    return bar + strip + ((S.open || ht) ? '<div class="sbs-open">' + line(m, T, goals, min) + '</div>' : '');
  }
  /* render(host, m, opts): call on every liveMatch update; touches the DOM only when something visible changed. */
  function render(host, m, opts) {
    if (!host || !m) return;
    var key = [m.date, m.home, m.away].join('|');
    if (key !== S.key) { S.key = key; S.goals = -1; S.strip = null; S.sig = ''; }
    var goals = goalsOf(m);
    if (S.goals >= 0 && goals.length > S.goals) {               // a new goal (after the spoiler gate): strip for 8 s
      S.strip = goals[goals.length - 1]; clearTimeout(S.stripT);
      S.stripT = setTimeout(function () { S.strip = null; S.sig = ''; render(host, m, opts); }, 8000);
      host.classList.remove('sbs-pulse'); void host.offsetWidth; host.classList.add('sbs-pulse');   // one 0.6 s pulse, then still
    }
    S.goals = goals.length;
    var sig = [m.hs, m.as, clock(m), half(m), m.done, S.open, !!S.strip, st(m, 'h', 'TotalShots'), st(m, 'a', 'TotalShots'), st(m, 'h', 'ExpectedGoals'), st(m, 'a', 'ExpectedGoals'), (m.hInc || []).length, (m.aInc || []).length, opts && opts.winP && opts.winP.w].join('|');
    if (sig === S.sig) return; S.sig = sig;
    host.innerHTML = html(m, opts);
    var b = host.querySelector('.sbs-bar'); if (b) b.onclick = function () { S.open = !S.open; S.sig = ''; render(host, m, opts); };
  }
  Y.sbSlim = { render: render, html: html, _S: S };
})();
