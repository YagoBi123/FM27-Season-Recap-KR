/* Yagobi — card-book-v1 (jacob 12-26 "셋 다"): 카드 › 이번 시즌 앨범 is an open two-page book.
   Left page = 선수단 (one card per player), right page = 기록과 순간 (every other card of the season, newest first).
   Empty pockets show the cards a player is closest to: the season targets of app.js cardsTick (same numbers, same keys).
   It replaces the season set box, 다음 카드 (desk9 track), the stamp box and the two card lists. Reads the card store only;
   the card engine stays the only one that hands out a card. Loaded when the album opens. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, PER = 12, UI = { sea: '', at: 0, key: '' }, LAST = null, SHOWN = '';
  var TG = [['fg', 'goals', 1, '첫 골', '골'], ['g5', 'goals', 5, '5골', '골'], ['rg10', 'goals', 10, '10골', '골'], ['rg20', 'goals', 20, '20골', '골'], ['rg30', 'goals', 30, '30골', '골'],
    ['a5', 'assists', 5, '5도움', '도움'], ['ra10', 'assists', 10, '10도움', '도움'], ['ra20', 'assists', 20, '20도움', '도움'],
    ['m1', 'minutes', 1000, '1,000분', '분'], ['m2', 'minutes', 2500, '2,500분', '분'], ['s25', 'starts', 25, '선발 25경기', '경기'], ['zap', 'apps', 30, '30경기', '경기']];

  var CSS = '#view-cards .cbk{--ink:#231b17;--mut:#5b4d42;container:bk/inline-size;position:relative;margin-top:12px}'
    + '#view-cards .cd-stk.cbk-c.cbk-c{display:block;position:relative;min-height:0;padding:14px 50px 12px 14px;border-radius:14px}'
    + 'body:not([class*="ysk-album-"]) #view-cards .cd-stk.cbk-c.cbk-c{background:linear-gradient(#2a1d1e,#191214);box-shadow:inset 0 0 0 1px #4d383a,0 14px 36px rgba(0,0,0,.38)}'   // a cover bought in the shop keeps its own
    + 'body.ysk-album-cream #view-cards .cbk-f{color:#33291a}body.ysk-album-cream #view-cards .cbk-f :is(button,.cbk-m span){background:#2a1d1e;color:#f6efe0}'
    + 'body.ysk-album-index #view-cards .cbk-c::before,body.ysk-album-index #view-cards .cbk-c::after{display:none}'
    + '.cbk-s{display:grid;grid-template-columns:1fr 1fr}.cbk-p{min-width:0;background:#efe8da;color:var(--ink);padding:16px 20px 14px}.cbk-p.l{border-radius:7px 0 0 7px;box-shadow:inset -30px 0 30px -26px rgba(0,0,0,.45)}.cbk-p.r{border-radius:0 7px 7px 0;box-shadow:inset 30px 0 30px -26px rgba(0,0,0,.45)}'
    + '#view-cards .cbk-p h3{display:flex;align-items:baseline;gap:10px;margin:0 0 12px;padding:0;border:0;background:none;font-size:20px;font-weight:800;color:var(--ink);letter-spacing:0}#view-cards .cbk-p h3::before,#view-cards .cbk-p h3::after{display:none}#view-cards .cbk-p h3 span{margin-left:auto;font-size:14px;font-weight:600;color:var(--mut);white-space:nowrap}'
    + '#view-cards .cbk .cbk-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 4px;margin:0;justify-items:center;align-items:start}'
    + '#view-cards .cbk .cd-slot{display:block;width:128px;position:relative;text-align:center}#view-cards .cbk :is(.ycard,.yfc){zoom:1.1;margin:0}#view-cards#view-cards .cbk .cd-slot>:is(.ycard:is(.ycard,.yfc),.yfc.yfc){margin-inline:auto;transform:none}body:not([class*=ysk-cframe]) #view-cards#view-cards .cbk .cd-slot>.yfc.yfc{box-shadow:0 3px 9px rgba(40,25,15,.4)}#view-cards#view-cards .cbk .cd-slot>:is(.ycard,.yfc):hover{transform:translateY(-3px)}'
    + '#view-cards .cbk .cbk-k{display:block;margin-top:5px;font-size:13px;line-height:18px;font-weight:600;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.cbk-e{box-sizing:border-box;width:128px;height:196px;margin:auto;border:2px dashed #9d8c79;border-radius:11px;background:#e4dac8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:6px;color:#3a2f28}.cbk-e b{font-size:14px;line-height:1.4;font-weight:750;overflow-wrap:anywhere}.cbk-e span{font-size:13px;font-weight:600;color:var(--mut)}'
    + '.cd-slot.w2.w2.w2{grid-column:span 2;width:calc(100% - 8px)!important}.cd-slot.w2>.pcd{width:100%;height:196px}#view-cards .cbk .cbk-g{grid-auto-flow:dense}.cbk-z{display:flex;flex-direction:column}.cbk-z>.pzl{flex:1 1 0;min-height:420px;aspect-ratio:auto}#view-cards .cbk-z>p{margin:9px 0 0;font-size:14px;line-height:18px;font-weight:600;color:var(--mut);text-align:center}#view-cards .cbk-f .cbk-j{margin-left:4px}'
    + '.cbk-n::after{content:"새 카드";position:absolute;right:-7px;top:-7px;z-index:9;background:#a3203a;color:#fff;font-size:12px;line-height:20px;font-weight:700;border-radius:5px;padding:0 7px}#view-cards .cbk .yc-nw{display:none}'
    + '@keyframes bkin{0%{transform:translate(46px,-60px) rotate(9deg);opacity:0}60%{opacity:1}100%{transform:none}}@media (prefers-reduced-motion:no-preference){.cbk-n.go{animation:bkin .75s cubic-bezier(.2,.8,.3,1) both}}'
    + '.cbk-t{position:absolute;right:12px;top:32px;width:38px;display:flex;flex-direction:column;gap:7px}#view-cards .cbk-t button{all:unset;box-sizing:border-box;cursor:pointer;width:38px;height:84px;writing-mode:vertical-rl;display:flex;align-items:center;justify-content:center;background:#d8ccb5;color:#3a2f28;border-radius:0 8px 8px 0;font-size:14px;font-weight:700;white-space:nowrap}#view-cards .cbk-t button.w{background:#dcae45;color:#2b1f05}#view-cards .cbk-t button.on{background:#a3203a;color:#fff}#view-cards .cbk-t button.w.on{box-shadow:inset -5px 0 #e9bd55}#view-cards .cbk button:focus-visible{outline:3px solid #6cb2ff;outline-offset:2px}'
    + '.cbk-f{display:flex;align-items:center;gap:8px;min-height:36px;margin-top:10px;color:#f1e9e2;font-size:14px}#view-cards .cbk-f button{all:unset;box-sizing:border-box;cursor:pointer;height:34px;min-width:40px;padding:0 12px;text-align:center;border-radius:8px;background:rgba(0,0,0,.42);color:#f6efe8;font-size:14px;font-weight:700}#view-cards .cbk-f button[disabled]{opacity:.4;cursor:default}.cbk-f>b{min-width:44px;text-align:center}.cbk-m{margin-left:auto;display:flex;gap:6px;min-width:0;align-items:center;white-space:nowrap}.cbk-m span{background:rgba(0,0,0,.42);border-radius:999px;padding:5px 11px;font-size:13px;overflow:hidden;text-overflow:ellipsis}'
    + '@container bk (min-width:1420px){#view-cards .cbk .cbk-g{gap:16px 8px}#view-cards .cbk .cd-slot{width:151px}#view-cards .cbk :is(.ycard,.yfc){zoom:1.3}.cbk-e{width:151px;height:231px}.cd-slot.w2>.pcd{height:231px}.cbk-e b{font-size:16px}.cbk-e span,#view-cards .cbk .cbk-k{font-size:14px}}'
    + '@container bk (min-width:1640px){#view-cards .cbk .cd-slot{width:176px}#view-cards .cbk :is(.ycard,.yfc){zoom:1.52}.cbk-e{width:176px;height:270px}.cd-slot.w2>.pcd{height:270px}#view-cards .cbk .cbk-k{font-size:15px;line-height:20px}#view-cards .cbk-p h3{font-size:23px}}'
    + '@container bk (max-width:1195px){.cbk-p{padding-inline:14px}#view-cards .cbk .cd-slot{width:118px}#view-cards .cbk :is(.ycard,.yfc){zoom:1.01}.cbk-e{width:118px;height:180px}.cd-slot.w2>.pcd{height:180px}}'
    + '@container bk (max-width:1130px){.cbk-p{padding-inline:12px}#view-cards .cbk .cd-slot{width:100px}#view-cards .cbk :is(.ycard,.yfc){zoom:.86}.cbk-e{width:100px;height:153px}.cd-slot.w2>.pcd{height:153px}.cbk-e b{font-size:13px}}'
    + '@container bk (max-width:930px){.cbk-s{grid-template-columns:1fr}.cbk-p.l,.cbk-p.r{border-radius:7px;box-shadow:none}.cbk-p.r{margin-top:10px}#view-cards .cbk .cbk-g{grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}.cbk-m{display:none}.cbk-z>.pzl{flex:none;min-height:0;aspect-ratio:1}}'
    + '@container bk (max-width:560px){.pzg span{display:none}.pzg .c b{font-size:12px}}@container bk (max-width:320px){.pzg .c b{display:none}.cd-slot.w2.w2.w2{grid-column:1/-1;width:100%!important}}'
    + '@media print{.cbk-t,.cbk-f{display:none}}';
  function css() { if (document.getElementById('bk-css')) return; var s = document.createElement('style'); s.id = 'bk-css'; s.textContent = CSS; document.head.appendChild(s); }

  function champ(d, sea) { return (d.careerSeasons || []).some(function (x) { return x && x.season === sea && (!x.club || x.club === d.club) && (x.tone === 'champ' || /^우승/.test(x.outcome || '')); }); }
  function cap(p) { return !p ? '' : p.goals >= 3 && p.goals >= (p.assists || 0) ? p.goals + '골' : p.assists >= 3 ? p.assists + '도움' : p.apps + '경기'; }
  // The next cards, one per player, the nearest first.
  function targets(d, S) {
    var seen = S.seen || {}, tail = '|' + (d.club || '') + '|' + (d.season || '') + '|', rows = [];
    (d.squad || []).forEach(function (p) {
      if (!p || !p.name || !(p.apps >= 1)) return; var n = Y.cleanName(p.name), best = null;
      TG.forEach(function (t) { var cur = +p[t[1]] || 0; if (seen[t[0] + tail + n] || cur >= t[2] || cur / t[2] < 0.5) return; var r = { n: n, t: t, left: t[2] - cur, pct: cur / t[2] }; if (!best || r.pct > best.pct) best = r; });
      if (best) rows.push(best);
    });
    return rows.sort(function (a, b) { return b.pct - a.pct || a.left - b.left; });
  }
  function wide(h) { return h.indexOf('<div class="cd-slot w2') === 0 ? 2 : 1; }
  function size(list) { return list.reduce(function (n, h) { return n + wide(h); }, 0); }
  // Twelve pockets a page; a goal photo card fills two (the grid closes the gap it may leave at the end of a row).
  function pages(list) { var o = [], n = PER; list.forEach(function (h) { if (n + wide(h) > PER) { o.push([]); n = 0; } o[o.length - 1].push(h); n += wide(h); }); return o; }

  // The eleven of the puzzle: their season cards in black and gold, the manager's after them.
  function eleven(d, sea, q) {
    var S = LAST[1], H = LAST[2], PC = Y.mods.photocard, by = {}; H.mine.forEach(function (c) { if (c.t === 'base' && c.sea === sea) by[c.n] = c; });
    var cell = function (h, left, unit) { return '<div class="cd-slot">' + h + '<span class="cbk-k">' + (left > 0 ? unit + left + '경기 남음' : '조각 열림') + '</span></div>'; };
    var out = q.e.map(function (x) { var c = by[x[0]], o = { small: true, look: 'bk', kind: '선발 ' + x[2] + '경기' }; return cell(c ? H.cardHtml(c, S, o) : H.cardHtml({ t: 'base', k: '', n: x[0], id: x[1], ovr: '' }, null, o), PC.NEED - x[2], '선발 '); });
    for (var i = out.length; i < 11; i++) out.push('<div class="cd-slot"><div class="cbk-e"><b>빈자리</b><span>선발로 뛰면 채워져요</span></div></div>');
    return out.concat(cell(PC.boss(q), PC.NEED - q.g, ''));
  }

  // H = { mine, players, uniq, cardHtml, CARD_T, nw, stamps, loan, pend }
  function html(d, S, H) {
    css(); LAST = [d, S, H];
    var PC = Y.mods.photocard, again = function () { if (LAST && LAST[0] === d) redraw(); };   // photo-card-v1 · puzzle-v1
    if (!PC) Y.loadMod('photocard', again, function () { }); else if (!PC.ready(d, again)) PC = null;
    var T = H.CARD_T, now = d.season, seas = {}, key = (d.career || '') + '|' + (d.club || '');
    if (UI.key !== key) UI = { sea: '', at: 0, key: key };
    H.mine.forEach(function (c) { if (c.sea) seas[c.sea] = 1; }); seas[now] = 1;
    var shots = PC && !H.loan ? PC.cards(d) : []; shots.forEach(function (c) { if (c.sea) seas[c.sea] = 1; });
    var all = Object.keys(seas).sort().reverse(), sea = seas[UI.sea] ? UI.sea : now, cur = sea === now;
    var list = H.uniq(H.mine.filter(function (c) { return c.sea === sea && c.t !== 'bye'; })), byN = {}, taken = {};
    list.forEach(function (c) { if (c.t === 'base') byN[c.n] = c; });
    var slot = function (c, text, fresh) { return '<div class="cd-slot' + (fresh ? ' cbk-n' + (SHOWN !== H.batch ? ' go' : '') : '') + '">' + H.cardHtml(c, S, { small: true }) + '<span class="cbk-k">' + esc(text) + '</span></div>'; };
    var pocket = function (a, b, why) { return '<div class="cd-slot"><div class="cbk-e"' + (why ? ' title="' + esc(why) + '"' : '') + '><b>' + a + '</b><span>' + esc(b) + '</span></div></div>'; };
    var left = [], right = [], sq = {};
    (d.squad || []).forEach(function (p) { sq[Y.cleanName(p.name)] = p; });
    var fill = function (c, text) { taken[c.k] = 1; left.push(slot(c, text, cur && H.nw[c.k] === 1)); };
    if (cur && !H.loan) {
      H.players.forEach(function (p) { var c = byN[Y.cleanName(p.name)]; if (c) fill(c, cap(p)); });
      // a squad player whose season card has not come yet
      var wait = (d.squad || []).filter(function (p) { return p.name && !(p.apps >= 1); });
      list.forEach(function (c) { if (c.t === 'base' && !taken[c.k]) fill(c, sq[c.n] ? cap(sq[c.n]) : '떠난 선수'); });
      wait.slice(0, 8).forEach(function (p) { var o = H.pend[Y.cleanName(p.name)]; left.push(pocket(esc(Y.lastName(p.name)), o ? (o.loan ? '임대 합의' : '이적 합의') : '첫 출전이면')); });
    } else list.filter(function (c) { return c.t === 'base'; }).sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); }).forEach(function (c) { fill(c, c.date ? Y.md(c.date) : ''); });
    var rest = list.filter(function (c) { return !taken[c.k] && c.t !== 'shame'; }).sort(function (a, b) { return (H.nw[b.k] === 1) - (H.nw[a.k] === 1) || String(b.date || '').localeCompare(String(a.date || '')) || T[b.t].rar - T[a.t].rar; });
    var last = cur && shots.length ? Y.seasonGames(d).reduce(function (m, g) { return g && g.res && !Y.isFriendlyComp(g.comp) && String(g.date).slice(0, 10) > m && String(g.date).slice(0, 10) <= String(d.gameDate).slice(0, 10) ? String(g.date).slice(0, 10) : m; }, '') : '', ph = shots.filter(function (c) { return c.sea === sea; });
    var photo = function (c, fresh) { return '<div class="cd-slot w2' + (fresh ? ' cbk-n' + (SHOWN !== H.batch ? ' go' : '') : '') + '">' + PC.card(c) + '<span class="cbk-k">' + esc(Y.md(c.d) + ' ' + c.l) + '</span></div>'; };
    if (ph[0] && ph[0].d >= last) right.push(photo(ph.shift(), true));   // the last match's picture has the first two pockets
    rest.forEach(function (c) {
      var nu = cur && H.nw[c.k] === 1; while (!nu && ph[0] && ph[0].d >= String(c.date || '').slice(0, 10)) right.push(photo(ph.shift()));
      right.push(slot(c, c.date ? Y.md(c.date) : '', nu));
    });
    ph.forEach(function (c) { right.push(photo(c)); });
    var aim = cur && !H.loan && !d.seasonComplete ? targets(d, S) : [], hold = [];
    aim.slice(0, Math.max(4, PER - size(right))).forEach(function (r) { hold.push(pocket(esc(Y.lastName(r.n)) + '<br>' + esc(r.t[3]), r.left.toLocaleString('ko-KR') + r.t[4] + ' 남음', '지금까지 ' + Math.round(r.pct * 100) + '%')); });
    // the newest eight and the next pockets stay together on the first page
    if (hold.length && size(right) > PER - hold.length) {
      hold = hold.slice(0, 4); var top = 0, room = PER - hold.length, used = 0; while (top < right.length && used + wide(right[top]) <= room) used += wide(right[top++]);
      right = right.slice(0, top).concat(hold, right.slice(top));
    } else right = right.concat(hold);
    var L = pages(left), R = pages(right), seq = [], i;
    for (i = 0; i < Math.max(L.length, R.length, 1); i++) if (i < Math.min(L.length, R.length) || !i) seq.push(['l', L[i] || []], ['r', R[i] || []]); else seq.push(L[i] ? ['l', L[i]] : ['r', R[i]]);
    var pz = PC && !H.loan ? PC.puzzle(d, sea) : null; if (pz) { if (seq.length % 2) seq.push(null); seq.push(['e', eleven(d, sea, pz)], ['z', [PC.board(d, sea, pz)]]); }
    var n = Math.ceil(seq.length / 2), at = UI.at = Math.min(UI.at, n - 1), pair = [seq[at * 2], seq[at * 2 + 1]];
    var spec = rest.length + shots.filter(function (c) { return c.sea === sea; }).length, page = function (x, side) {
      if (x && x[0] === 'e') return '<section class="cbk-p l"><h3>시즌 열한 명<span>선발로 가장 많이 뛴 선수</span></h3><div class="cd-album cbk-g">' + x[1].join('') + '</div></section>';
      if (x && x[0] === 'z') return '<section class="cbk-p cbk-z r"><h3>한 장으로 맞추기<span>12조각 중 ' + pz.open + '조각</span></h3>' + x[1][0] + '<p>' + esc(pz.open >= 12 ? '열한 명과 감독이 함께 맞췄어요' : pz.n ? '이번 시즌 가장 큰 골의 사진이에요' : '골 사진이 생기면 그 사진으로 바뀌어요') + '</p></section>';
      var on = x && x[1].length, who = x ? x[0] === 'l' : false;
      return '<section class="cbk-p ' + side + '"><h3>' + (!x ? '' : who ? esc((d.club || '') + ' ' + sea) + '<span>선수단 ' + Object.keys(byN).length + '명</span>' : '기록과 순간<span>' + spec + '장' + (hold.length && !at ? ' · 다음 카드 ' + Math.min(4, hold.length) + (right.length <= PER && hold.length > 4 ? '+' : '') : '') + '</span>') + '</h3>'
        + (on ? '<div class="cd-album cbk-g">' + x[1].join('') + '</div>' : x && !at ? '<div class="cbk-g">' + pocket(who ? '선수 카드' : '첫 기록', '경기를 치르면 꽂혀요') + '</div>' : '') + '</section>';
    };
    var seen = {}, marks = (cur && H.stamps || []).slice().reverse().filter(function (x) { if (seen[x.k]) return false; seen[x.k] = 1; return true; });
    var tabs = all.slice(0, 5).map(function (s) { return '<button type="button" data-bksea="' + esc(s) + '" class="' + (s === sea ? 'on' : '') + (champ(d, s) ? ' w" title="' + esc(s) + ' 우승 시즌' : '') + '" aria-pressed="' + (s === sea) + '">' + esc(String(s).replace(/^20(\d\d)\s*\/\s*(?:20)?(\d\d)$/, '$1/$2')) + '</button>'; }).join('');
    var out = '<div class="cbk"><div class="cd-stk cbk-c"><div class="cbk-s">' + page(pair[0], 'l') + page(pair[1], 'r') + '</div><nav class="cbk-t" aria-label="시즌">' + tabs + (H.mine.some(function (c) { return c.t === 'bye'; }) ? '<button type="button" data-cdtab="bye">작별</button>' : '') + '</nav>'
      + '<div class="cbk-f"><button type="button" data-bkat="-1" aria-label="앞 장"' + (at ? '' : ' disabled') + '>‹</button><b>' + (at + 1) + ' / ' + n + '</b><button type="button" data-bkat="1" aria-label="다음 장"' + (at < n - 1 ? '' : ' disabled') + '>›</button>'
      + (pz && at < n - 1 ? '<button type="button" class="cbk-j" data-bkat="99">사진 맞추기 ' + pz.open + ' / 12</button>' : '')
      + (marks.length ? '<div class="cbk-m">' + marks.slice(0, 3).map(function (x) { return '<span title="' + esc((x.gd || '') + (x.opp ? ' ' + x.opp + '전' : '')) + '">' + esc((x.ic || '🏅') + ' ' + x.nm) + '</span>'; }).join('') + '<button type="button" data-cdview="yach">업적 도장 ' + marks.length + '</button></div>' : '') + '</div></div></div>';
    if (document.visibilityState !== 'hidden') setTimeout(function () { SHOWN = H.batch; }, 1200);
    return out;
  }
  function redraw(focus) {
    var el = document.querySelector('#view-cards .cbk'); if (!el || !LAST) return; var t = document.createElement('div'); t.innerHTML = html.apply(null, LAST); el.replaceWith(t.firstChild);
    var b = focus && document.querySelector('#view-cards .cbk ' + focus); if (b) b.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-bksea],[data-bkat]'); if (!b || b.disabled) return;
    if (b.hasAttribute('data-bksea')) { UI.sea = b.getAttribute('data-bksea'); UI.at = 0; redraw('[data-bksea].on'); }
    else { var st = +b.getAttribute('data-bkat'); UI.at = Math.max(0, UI.at + st); redraw('[data-bkat="' + st + '"]:not([disabled])'); }
  });
  Y.mods.cardbook = { html: html, _targets: targets };
})();
