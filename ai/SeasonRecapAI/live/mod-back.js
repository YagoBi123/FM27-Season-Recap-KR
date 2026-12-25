/* 야고비 7 · 홈 › 지난번엔 여기까지 (back-v1, jacob 12-22 "추천하는거 다 ㄱㄱ").
   A one-line band above 홈, only when 야고비 is opened again after a break (3 h or more): what the last sitting covered —
   the matches played, the place and points moved, and up to three things that changed (goals, injuries, returns, new deals,
   arrivals, departures). Read once and it folds into a small chip for the rest of the sitting; the next sitting starts clean.
   · Two small snapshots per career in localStorage 'yagobi.back' (where this sitting began, and the one the band is telling),
     about 2 to 4 KB a career, at most 4 careers. Written only when the FM day or the last result changes — never on a timer.
   · No new read from FM: everything comes from the live data the home already has (status, recent, squad, injuries).
   · The band sits before #view-now (not inside it), so the home redraw never touches it. Place and height follow the new
     home mock-up (home-up-1222): full width under the room tabs, two parts, under 120 px; folded = a 34 px chip. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.back)) return;
  var KEY = 'yagobi.back', GAP = 3 * 3600 * 1000, MAXC = 4;
  var S = { key: '', base: null, at: 0, seen: false, open: true, last: '', html: '', css: false, lastSig: '' };
  function esc(s) { return Y.esc ? Y.esc(s) : String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nm(n) { try { return Y.sqName ? Y.sqName(n) : n; } catch (e) { return n; } }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } }
  function ckey(d) { return (d.career || '') + '|' + (d.club || ''); }
  function rkey(m) { return (m.date || '') + '|' + (m.opp || ''); }
  function sig(d) { var r = (d.recent || [])[0]; return (d.gameDate || '') + '#' + (r ? rkey(r) : '') + '#' + ((d.injuries || []).length) + '#' + ((d.squad || []).length); }
  function snap(d) {
    var st = d.status || {}, sq = {};
    (d.squad || []).forEach(function (p) { if (p && p.name) sq[p.name] = [p.goals || 0, p.assists || 0, String(p.contract || '').slice(0, 4)]; });
    return { gd: d.gameDate || '', sea: d.season || '', pos: st.position || 0, pts: st.points == null ? null : st.points,
      r: (d.recent || []).slice(0, 10).map(rkey), inj: (d.injuries || []).map(function (i) { return i.player; }), sq: sq };
  }
  function days(a, b) { var x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  function agoKo(ms) { var h = Math.round(ms / 36e5); if (h < 24) return h + '시간 전'; var dd = Math.round(h / 24); return dd + '일 전'; }
  function dayKo(ms) { var t = new Date(ms); return (t.getMonth() + 1) + '월 ' + t.getDate() + '일'; }

  // what changed between the snapshot and now — pure, so the check script can call it
  function diff(base, d) {
    var st = d.status || {}, same = base.sea === (d.season || ''), seenR = {}, out = { games: [], more: false, items: [] };
    (base.r || []).forEach(function (k) { seenR[k] = 1; });
    var rec = d.recent || [];
    for (var i = 0; i < rec.length; i++) { if (seenR[rkey(rec[i])]) break; out.games.push(rec[i]); }
    if (out.games.length && out.games.length === rec.length && (base.r || []).length) out.more = true;   // every listed match is new: there may be more than the list holds
    out.fmDays = days(base.gd, d.gameDate);
    out.newSeason = !same;
    if (same && base.pts != null && st.points != null) out.pts = st.points - base.pts;
    if (same && base.pos && st.position) { out.posFrom = base.pos; out.posTo = st.position; }
    var bs = base.sq || {}, now = {}, sq = d.squad || [], it = [];
    sq.forEach(function (p) { if (p && p.name) now[p.name] = p; });
    // 1) goals: the player who added the most since then (same season only — the count restarts in a new one)
    if (same) {
      var best = null;
      sq.forEach(function (p) { var b = bs[p.name]; if (!b) return; var g = (p.goals || 0) - b[0], a = (p.assists || 0) - b[1]; if (g <= 0 && a <= 0) return; var sc = g * 2 + a; if (!best || sc > best.sc) best = { p: p, g: g, a: a, sc: sc }; });
      if (best && best.sc >= 2) it.push({ k: 'goal', t: '<b>' + esc(nm(best.p.name)) + '</b> ' + (best.g > 0 ? best.g + '골' : '') + (best.g > 0 && best.a > 0 ? ' ' : '') + (best.a > 0 ? best.a + '도움' : '') + (best.g > 0 ? ' <i>시즌 ' + (best.p.goals || 0) + '골</i>' : '') });
    }
    // 2) injuries: new ones, and those who came back (still at the club)
    var bInj = {}, nInj = {};
    (base.inj || []).forEach(function (n) { bInj[n] = 1; });
    (d.injuries || []).forEach(function (x) { nInj[x.player] = x; });
    var hurt = Object.keys(nInj).filter(function (n) { return !bInj[n]; }), back = Object.keys(bInj).filter(function (n) { return !nInj[n] && now[n]; });
    if (hurt.length) it.push({ k: 'inj', t: '<b>' + esc(nm(hurt[0])) + '</b>' + (hurt.length > 1 ? ' 외 ' + (hurt.length - 1) + '명' : '') + ' 부상' + (hurt.length === 1 && nInj[hurt[0]].duration ? ' <i>' + esc(nInj[hurt[0]].duration) + '</i>' : '') });
    if (back.length) it.push({ k: 'back', t: '<b>' + esc(nm(back[0])) + '</b>' + (back.length > 1 ? ' 외 ' + (back.length - 1) + '명' : '') + ' 부상 복귀' });
    // 3) new deals: the contract year moved later
    var deal = sq.filter(function (p) { var b = bs[p.name], y = String(p.contract || '').slice(0, 4); return b && b[2] && y && y > b[2]; });
    if (deal.length) it.push({ k: 'deal', t: '<b>' + esc(nm(deal[0].name)) + '</b>' + (deal.length > 1 ? ' 외 ' + (deal.length - 1) + '명' : '') + ' 재계약 <i>' + String(deal[0].contract).slice(0, 4) + '년까지</i>' });
    // 4) arrivals and departures (only when the old list was a real one)
    if (Object.keys(bs).length >= 11) {
      var inn = sq.filter(function (p) { return p && p.name && !bs[p.name]; }), outN = Object.keys(bs).filter(function (n) { return !now[n]; });
      if (inn.length) it.push({ k: 'in', t: '<b>' + esc(nm(inn[0].name)) + '</b>' + (inn.length > 1 ? ' 외 ' + (inn.length - 1) + '명' : '') + ' 합류' });
      if (outN.length) it.push({ k: 'out', t: '<b>' + esc(outN[0]) + '</b>' + (outN.length > 1 ? ' 외 ' + (outN.length - 1) + '명' : '') + ' 떠남' });
    }
    out.items = it.slice(0, 3);
    out.any = out.games.length > 0 || out.items.length > 0;
    return out;
  }

  function css() {
    if (S.css) return; S.css = true;
    var st = document.createElement('style'); st.id = 'yg-back-css';
    st.textContent = '#yg-back{margin:0 0 10px;font-size:13px;line-height:1.45}#yg-back[hidden]{display:none}' +
      '#yg-back .bk{display:flex;align-items:stretch;gap:0;border:1px solid var(--line,#2a303c);border-radius:10px;background:var(--panel,#171b23);max-height:120px;overflow:hidden}' +
      '#yg-back .bk-h{flex:0 0 auto;display:flex;flex-direction:column;justify-content:center;gap:2px;padding:10px 16px;border-left:3px solid var(--accent,#f2a900);min-width:150px}' +
      '#yg-back .bk-h b{font-size:14px;font-weight:800;white-space:nowrap}#yg-back .bk-h span{font-size:12px;color:var(--muted,#8f97a6);white-space:nowrap}' +
      '#yg-back .bk-c{flex:1 1 0;min-width:0;padding:10px 16px;border-left:1px solid var(--line,#2a303c);display:flex;flex-direction:column;justify-content:center;gap:5px}' +
      '#yg-back .bk-c.g{flex:0 1 auto}' +
      '#yg-back .bk-k{font-size:11px;font-weight:700;color:var(--muted,#8f97a6);letter-spacing:.2px}' +
      '#yg-back .bk-r{display:flex;align-items:center;gap:4px;flex-wrap:wrap}' +
      '#yg-back .bk-r u{text-decoration:none;display:inline-block;min-width:20px;height:20px;padding:0 3px;border-radius:4px;font-size:11px;font-weight:800;line-height:20px;text-align:center;color:#0b0d11;background:#8f97a6}' +
      '#yg-back .bk-r u.W{background:#4cc38a}#yg-back .bk-r u.L{background:#ef6b6b}' +
      '#yg-back .bk-r em{font-style:normal;margin-left:8px;font-weight:700;white-space:nowrap}#yg-back .bk-r em.up{color:#4cc38a}#yg-back .bk-r em.dn{color:#ef6b6b}' +
      '#yg-back .bk-l{display:flex;gap:6px 18px;flex-wrap:wrap}#yg-back .bk-l span{white-space:nowrap}#yg-back .bk-l i{font-style:normal;color:var(--muted,#8f97a6);font-size:12px}' +
      '#yg-back .bk-x{flex:0 0 auto;align-self:center;margin:0 12px;border:1px solid var(--line,#2a303c);background:none;color:inherit;border-radius:6px;font:inherit;font-size:12px;font-weight:700;padding:5px 11px;cursor:pointer}' +
      '#yg-back .bk-x:hover,#yg-back .bk-chip:hover{border-color:var(--accent,#f2a900)}#yg-back .bk-x:focus-visible,#yg-back .bk-chip:focus-visible{outline:2px solid var(--accent,#f2a900);outline-offset:2px}' +
      '#yg-back .bk-fold{display:flex;justify-content:flex-end}' +
      '#yg-back-chip+.v6q{margin-left:0}#yg-back-chip{flex:0 0 auto;margin-left:auto;margin-right:8px;align-self:center;height:28px;border:1px solid var(--line,#2a303c);background:none;color:inherit;border-radius:14px;font:inherit;font-size:12px;font-weight:700;padding:0 12px;cursor:pointer;white-space:nowrap}#yg-back-chip:hover{border-color:var(--accent,#f2a900)}#yg-back-chip:focus-visible{outline:2px solid var(--accent,#f2a900);outline-offset:2px}' +
      '#yg-back .bk-chip{height:34px;border:1px solid var(--line,#2a303c);background:var(--panel,#171b23);color:inherit;border-radius:17px;font:inherit;font-size:12px;font-weight:700;padding:0 14px;cursor:pointer;white-space:nowrap}' +
      '@media (max-width:900px){#yg-back .bk{flex-wrap:wrap;max-height:none}#yg-back .bk-c{flex-basis:100%;border-left:0;border-top:1px solid var(--line,#2a303c)}}';
    document.head.appendChild(st);
  }
  function liveOn(d) { var m = d.liveMatch && d.liveMatch.match; return !!(m && m.live && !m.done); }
  function resKo(r) { return r === 'W' ? '승' : r === 'L' ? '패' : '무'; }
  function bandHtml(x) {
    var g = x.games.slice(0, 8).reverse(), n = x.games.length, head = '<div class="bk-h"><b>지난번엔 여기까지</b><span>' + esc(dayKo(S.at)) + ' · ' + esc(agoKo(Date.now() - S.at)) + (x.fmDays > 0 ? ' · FM ' + x.fmDays + '일 진행' : '') + '</span></div>';
    var mid = '';
    if (n) {
      var mv = '';
      if (x.pts != null && x.pts > 0) mv += '<em>승점 +' + x.pts + '</em>';
      if (x.posFrom && x.posTo && x.posFrom !== x.posTo) mv += '<em class="' + (x.posTo < x.posFrom ? 'up' : 'dn') + '">' + x.posFrom + '위 → ' + x.posTo + '위</em>';
      mid = '<div class="bk-c g"><div class="bk-k">지난번 ' + n + (x.more ? '경기 이상' : '경기') + (x.newSeason ? ' · 새 시즌' : '') + '</div><div class="bk-r">' +
        g.map(function (m) { return '<u class="' + esc(m.res || 'D') + '" title="' + esc((m.opp || '') + ' ' + (m.gf == null ? '' : m.gf + '-' + m.ga)) + '">' + resKo(m.res) + '</u>'; }).join('') + mv + '</div></div>';
    }
    var its = x.items.length ? '<div class="bk-c"><div class="bk-k">바뀐 것' + (x.items.length > 1 ? ' ' + x.items.length + '가지' : '') + '</div><div class="bk-l">' + x.items.map(function (i) { return '<span>' + i.t + '</span>'; }).join('') + '</div></div>' : '';
    return '<div class="bk" role="status">' + head + mid + its + '<button type="button" class="bk-x" data-bk="fold" title="접어 두기. 오른쪽 위 작은 단추로 다시 펼 수 있어요">접기</button></div>';
  }
  function host() {
    var v = document.getElementById('view-now'); if (!v || !v.parentNode) return null;
    var h = document.getElementById('yg-back');
    if (!h) {
      h = document.createElement('div'); h.id = 'yg-back'; v.parentNode.insertBefore(h, v);
      h.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-bk]'); if (!b) return;
        S.open = b.getAttribute('data-bk') === 'open'; S.seen = true; mark(); S.last = '\u0000'; paint();
      });
    }
    return h;
  }
  function mark() { var o = load(), c = o[S.key]; if (c) { c.seen = S.seen; c.open = S.open; save(o); } }
  // folded = a chip at the right end of the room tab row (#v6bar), as the new home mock-up places it; no row of its own
  function chip(on) {
    var c = document.getElementById('yg-back-chip'), bar = document.getElementById('v6bar');
    if (!on || !bar || !bar.offsetParent) { if (c) c.remove(); return !on; }
    if (c && c.parentNode === bar) return true;
    if (!c) {
      c = document.createElement('button'); c.type = 'button'; c.id = 'yg-back-chip'; c.textContent = '지난번엔 여기까지 ▾'; c.title = '지난번에 어디까지 했는지 다시 보기';
      c.addEventListener('click', function () { S.open = true; mark(); S.last = '\u0000'; paint(); });
    }
    var q = bar.querySelector('.v6q');
    if (q && q.parentNode === bar) bar.insertBefore(c, q); else bar.appendChild(c);
    return true;
  }
  function paint() {
    var d = Y.state && Y.state.data, h = host(); if (!h) return;
    var on = !!(S.html && d && Y.state.view === 'now' && !liveOn(d));
    var inBar = chip(on && !S.open);
    var want = !on ? '' : S.open ? S.html : inBar ? '' : '<div class="bk-fold"><button type="button" class="bk-chip" data-bk="open" title="지난번에 어디까지 했는지 다시 보기">지난번엔 여기까지 ▾</button></div>';
    if (want === S.last) return; S.last = want;
    h.hidden = !want; h.innerHTML = want;
  }
  function begin(d) {
    var o = load(), k = ckey(d), c = o[k], now = Date.now(), cur = snap(d);
    S.key = k; S.html = ''; S.base = null;
    if (c && c.a && c.at1 && now - c.at1 >= GAP) {
      // a new sitting: the card tells the last one (from where it began to where things stand now)
      S.base = c.a; S.at = c.at1; S.seen = false; S.open = true;
      o[k] = { a: cur, at0: now, at1: now, p: c.a, pat: c.at1, seen: false, open: true };
    } else if (c && c.a) {
      // the same sitting (a restart within 3 h): keep its start, and the card it was showing
      S.base = c.p || null; S.at = c.pat || 0; S.seen = !!c.seen; S.open = c.open !== false && !c.seen;
      c.at1 = now;
    } else o[k] = { a: cur, at0: now, at1: now, seen: true };
    var ks = Object.keys(o); if (ks.length > MAXC) { ks.sort(function (x, y) { return (o[x].at1 || 0) - (o[y].at1 || 0); }); ks.slice(0, ks.length - MAXC).forEach(function (x) { delete o[x]; }); }
    save(o);
    if (S.base) { try { var x = diff(S.base, d); if (x.any) { css(); S.html = bandHtml(x); } } catch (e) { S.html = ''; } }
  }
  // wait-last-v1: the start screen. One small record (about 400 B, one club) written with the snapshots above, read only while no save is open.
  function keep(d) {
    var st = d.status || {}, me = (d.table || []).filter(function (t) { return t && t.mine; })[0] || {}, r = (d.recent || [])[0], n = (d.next || [])[0], tn = n && (d.table || []).filter(function (t) { return t && t.team === n.opp; })[0];
    try { localStorage.setItem('yagobi.last', JSON.stringify({ at: Date.now(), club: d.club, sea: d.season || '', div: d.division || '', gd: String(d.gameDate || '').slice(0, 10), col: /^#[0-9a-f]{6}$/i.test(d.color || '') ? d.color : '', id: me.logo == null ? null : me.logo,
      pos: st.position || me.pos || 0, pts: st.points == null ? me.points : st.points, pl: me.played, form: String(me.form || st.form || '').replace(/[^WDL]/g, '').slice(-5),
      r: r && r.gf != null ? { o: r.opp, h: !!r.home, f: r.gf, a: r.ga, d: String(r.date || '').slice(0, 10) } : null, n: n && n.opp ? { o: n.opp, h: !!n.home, d: String(n.date || '').slice(0, 10), p: tn && tn.pos } : null })); } catch (e) { }
  }
  function md(s) { var m = /^\d{4}-(\d\d)-(\d\d)/.exec(s || ''); return m ? +m[1] + '.' + +m[2] : ''; }
  function wait(step) {
    var ov = document.getElementById('overlay'), L; try { L = JSON.parse(localStorage.getItem('yagobi.last') || 'null'); } catch (e) { }
    if (!ov || !L || !L.club) return;
    if (!document.getElementById('yg-last-css')) {
      var st = document.createElement('style'); st.id = 'yg-last-css';
      st.textContent = '.overlay.ol-on{align-content:safe center;gap:26px;overflow:auto;padding:24px;color:#fff;backdrop-filter:none;background:repeating-linear-gradient(115deg,rgba(255,255,255,.035) 0 34px,transparent 34px 96px),radial-gradient(circle at 24% 38%,color-mix(in srgb,var(--lc) 72%,#000),color-mix(in srgb,var(--lc) 26%,#0c0d0f) 46%,#0e1012 78%)}' +
        '.overlay:not(.ol-on)>#ovLast{display:none}#ovLast,.overlay.ol-on>.overlay-card{width:min(1040px,92vw);box-sizing:border-box}#ovLast .ol-t{display:flex;align-items:center;gap:36px}#ovLast .ol-t>img{width:128px;height:128px;object-fit:contain;flex:none}' +
        '#ovLast em{display:inline-block;padding:2px 12px;font-style:normal;font-weight:850;font-size:15px;color:#1a1408;background:#f2b134;border-radius:3px}#ovLast h1{margin:8px 0 4px;font-size:clamp(32px,4.4vw,56px);font-weight:900;line-height:1.1;color:#fff}#ovLast .ol-t span{font-size:17px;color:#eadfde}' +
        '#ovLast .ol-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:30px 0 28px}#ovLast .ol-g>div{padding:13px 16px;border-top:3px solid #f2b134;border-radius:4px;background:rgba(0,0,0,.5)}#ovLast .ol-g small{display:block;font-size:14px;color:#d8d2d1}#ovLast .ol-g b{display:block;margin:3px 0;font-size:27px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
        '#ovLast .ol-s{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0;padding:0;list-style:none}#ovLast .ol-s li{padding-top:11px;border-top:7px solid rgba(255,255,255,.2);font-size:16px;font-weight:700;color:#aaa5a5}#ovLast .ol-s .ok{border-color:#2fae6b;color:#fff}#ovLast .ol-s .on{border-color:#f2b134;color:#fff}' +
        '.overlay.ol-on>.overlay-card{padding:0;border:0;background:none;box-shadow:none;text-align:left}.overlay.ol-on .spinner{display:none}.overlay.ol-on .overlay-card h2{margin:0 0 4px;color:#fff;font-size:19px}.overlay.ol-on .overlay-card p,.overlay.ol-on .overlay-acts ul{color:#d8d2d1}.overlay.ol-on .overlay-acts .primary{display:inline-block;margin:0 8px 14px 0}.overlay.ol-on .overlay-acts b{color:#fff}' +
        '@media (max-width:760px){#ovLast .ol-t{gap:18px}#ovLast .ol-t>img{width:72px;height:72px}}';
      document.head.appendChild(st);
    }
    var h = document.getElementById('ovLast'); if (!h) { h = document.createElement('div'); h.id = 'ovLast'; ov.insertBefore(h, ov.firstChild); }
    ov.style.setProperty('--lc', L.col || '#4a5870'); ov.classList.add('ol-on');
    var f = L.form || '', k = f.slice(-1), n = 0; while (n < f.length && f.charAt(f.length - 1 - n) === k) n++;
    var cnt = function (c) { return f.split(c).length - 1; }, T = [];
    if (L.pos) T.push(['순위', L.pos + '위', [L.pts != null ? '승점 ' + L.pts : '', L.pl ? L.pl + '경기' : ''].filter(Boolean).join(' · ')]);
    if (f) T.push(['흐름', n > 1 ? n + (k === 'D' ? '경기 연속 무' : '연' + resKo(k)) : resKo(k) + (k === 'W' ? '리' : k === 'L' ? '배' : '승부'), '최근 ' + f.length + '경기 ' + cnt('W') + '승 ' + cnt('D') + '무 ' + cnt('L') + '패']);
    if (L.r) T.push(['지난 경기', L.r.f + ' – ' + L.r.a + ' ' + resKo(L.r.f > L.r.a ? 'W' : L.r.f < L.r.a ? 'L' : 'D'), md(L.r.d) + (L.r.h ? ' 홈 ' : ' 원정 ') + L.r.o]);
    if (L.n) T.push(['다음 경기', L.n.o, md(L.n.d) + (L.n.h ? ' 홈' : ' 원정') + (L.n.p ? ' · ' + L.n.p + '위' : '')]);
    var gd = /^(\d{4})-(\d\d)-(\d\d)/.exec(L.gd || ''), sg = JSON.stringify([step, L.at]); if (h.__s === sg) return; h.__s = sg;
    h.innerHTML = '<div class="ol-t">' + (L.id != null ? '<img alt="" src="/img/club/' + encodeURIComponent(L.id) + '">' : '') + '<div><em>지난번엔 여기까지</em><h1>' + esc(L.club) + '</h1><span>' + esc([[L.sea, L.div].filter(Boolean).join(' '), gd ? 'FM ' + +gd[1] + '년 ' + +gd[2] + '월 ' + +gd[3] + '일' : '', agoKo(Date.now() - L.at).replace(/^0시간 전$/, '방금 전')].filter(Boolean).join(' · ')) + '</span></div></div>' +
      '<div class="ol-g">' + T.map(function (t) { return '<div><small>' + t[0] + '</small><b>' + esc(t[1]) + '</b><small>' + esc(t[2]) + '</small></div>'; }).join('') + '</div>' +
      '<ol class="ol-s">' + ['FM27 연결', '세이브 불러오기', '우리 팀 기록 읽기'].map(function (t, i) { return '<li class="' + (i < step ? 'ok' : i === step ? 'on' : '') + '">' + (i < step ? '✓ ' : '') + t + '</li>'; }).join('') + '</ol>';
    var im = h.querySelector('img'); if (im) im.onerror = function () { im.remove(); };
  }
  function tick(d) {
    if (!d || !d.club || !d.squad || !d.squad.length) return;
    var k = ckey(d);
    if (k !== S.key || sig(d) !== S.lastSig) keep(d);
    if (k !== S.key) { S.lastSig = sig(d); begin(d); S.last = '\u0000'; paint(); return; }
    var sg = sig(d);
    if (sg !== S.lastSig) { S.lastSig = sg; var o = load(), c = o[k]; if (c) { c.at1 = Date.now(); save(o); } }
    paint();
  }
  window.addEventListener('yagobi:view', function () { try { if (S.html && S.open && !S.seen && Y.state && Y.state.view !== 'now') { S.seen = true; S.open = false; mark(); } paint(); if (S.html) { setTimeout(paint, 80); setTimeout(paint, 500); } } catch (e) { } });   // left the home after reading it: folded from now on
  // back-v1b: the 지난 이야기 card (mod-lastplay.js, three days or more) has told it already, so the band waits as its chip.
  function fold() { if (!S.html || !S.open) return; S.open = false; S.seen = true; mark(); S.last = '\u0000'; paint(); }
  Y.mods.back = { fold: fold, tick: tick, wait: wait, diff: diff, snap: snap, _s: S };
})();
