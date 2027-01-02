/* 야고비 · 기록실 › 감독 커리어 (career-one-v1, jacob 12-27 "전부 만들기" on 시안 2). One page for what were 감독 카드, 감독 연대기 and 내 모든 커리어:
   one manager score (the six subjects of mod-mgrcard.js, the same number 시즌 결산 shows), the seasons walked, why that score,
   this season's big moments and the other saves. Nothing is calculated twice: seasons = YG.chronSeasons, saves = mod-lives.js.
   The long chronicle (야고비 책) stays one click away. Loaded when the tab opens; nothing runs outside it. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.mgrlife)) return;
  var OPEN = {}, UI = { nick: false, more: false, all: false };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function yy(s) { return String(s || '').replace(/^20/, '').replace('/20', '/'); }
  function ln(n) { return Y.lastName ? Y.lastName(Y.cleanName ? Y.cleanName(n) : n) : n; }
  function md(s) { var m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? (+m[1]) + '.' + (+m[2]) : ''; }
  function list(s) { return s ? String(s).split(/,\s*/).filter(Boolean) : []; }

  var CSS = '.kcr{container-type:inline-size;font-variant-numeric:tabular-nums}.kcr .card{margin:0;min-width:0;max-width:none}'
    + '.kcr-a,.kcr-b{display:grid;gap:14px;margin-bottom:14px}html[data-uiskin=claude-white] .kcr-b{column-gap:44px}.kcr-a{grid-template-columns:minmax(260px,300px) minmax(0,1fr)}.kcr-b{grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);align-items:start}.kcr-b.one{grid-template-columns:minmax(0,1fr)}.kcr-r{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0}'
    + '.kcr small{font-size:14px;color:var(--muted)}'
    + '.kcr .kcr-me{display:flex;flex-direction:column;padding:20px 24px 16px;background:color-mix(in srgb,var(--ink) 10%,var(--panel))}'
    + '.kcr-pt{display:flex;align-items:flex-start;justify-content:space-between}.kcr-pt b{font-size:84px;line-height:.95;font-weight:850;letter-spacing:-.03em}.kcr-pt i{font-style:normal;font-size:20px;font-weight:850;padding:3px 12px;border-radius:5px;background:var(--acc);color:var(--on-acc,var(--acc-ink,#111))}'
    + '.kcr-me>small{margin-top:8px}.kcr-me>strong{margin-top:14px;font-size:24px;line-height:1.25;overflow-wrap:anywhere}.kcr-nk{margin:2px 0 10px;font-size:15px;color:var(--muted)}'
    + '#main#main#main#main .kcr button.kcr-l{all:unset;cursor:pointer;background:none!important;color:var(--acc-t,var(--acc))!important;font-size:14px;font-weight:750;white-space:nowrap}.kcr button.kcr-l:is(:hover,:focus-visible){text-decoration:underline}'
    + '.kcr-ns{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.kcr-ns button{padding:5px 11px;min-height:0;font-size:14px;border:1px solid var(--line);border-radius:6px;background:none;color:var(--ink);cursor:pointer}.kcr-ns button.on{border-color:var(--acc);font-weight:800}'
    + '.kcr-k{flex:1 1 auto;max-height:78px;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--line);font-size:15px;color:var(--muted)}.kcr-k b{font-size:18px;font-weight:800;color:var(--ink);text-align:right}.kcr-k b small{display:block;font-weight:500}'
    + '.kcr-h{display:flex;align-items:baseline;gap:10px}.kcr-h .kcr-l{margin-left:auto!important}'
    + '.kcr .kcr-w{display:flex;flex-direction:column}.kcr-s{border-top:1px solid var(--line)}.kcr-s:first-of-type{border-top:0}.kcr-s>summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:62px minmax(110px,170px) 62px minmax(120px,1fr) minmax(130px,210px) 46px;gap:16px;align-items:center;min-height:76px;font-size:16px}.kcr-s>summary::-webkit-details-marker{display:none}.kcr-s>summary:is(:hover,:focus-visible){background:var(--soft)}'
    + '.kcr-s>summary>*{min-width:0}.kcr-s b{font-weight:800}.kcr-s summary span small{display:block;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kcr-s summary span b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kcr-ps{font-size:27px;font-weight:850;color:var(--acc-t,var(--acc));white-space:nowrap}.kcr-sc{font-size:21px;font-weight:850;text-align:right}'
    + '.kcr-bar{display:flex;height:28px;border-radius:4px;overflow:hidden;color:#fff;font-size:14px;font-weight:750}.kcr-bar i{flex:1 1 0;min-width:2em;display:grid;place-items:center;font-style:normal;background:#565d68}.kcr-bar i:first-child{background:#247a54}.kcr-bar i:last-child{background:#a8443a}'
    + '.kcr-d{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px 22px;padding:4px 0 18px 78px}.kcr-d div{min-width:0}.kcr-d small{display:block}.kcr-d b{font-size:16px;overflow-wrap:anywhere}'
    + '.kcr-top{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:14px;margin-top:auto;padding-top:14px;border-top:1px solid var(--line)}.kcr-top b{display:block;font-size:21px;font-weight:850}'
    + '.kcr-y{display:grid;grid-template-columns:92px minmax(90px,1fr) 40px minmax(150px,1fr);gap:16px;align-items:center;min-height:50px;border-top:1px solid var(--line);font-size:16px}.kcr-y:first-of-type{border-top:0}.kcr-y i{display:block;height:11px;border-radius:2px;background:var(--line);overflow:hidden}.kcr-y i s{display:block;height:100%;background:var(--acc)}.kcr-y>b:nth-of-type(2){text-align:right;font-size:18px}.kcr-y small{line-height:1.4;text-wrap:pretty}.kcr-y.na{color:var(--muted)}'
    + '.kcr-e{display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;padding:10px 0;border-top:1px solid var(--line);font-size:16px}.kcr-e:first-of-type{border-top:0}.kcr-e span{color:var(--muted)}.kcr-e b{font-weight:750;overflow-wrap:anywhere}'
    + '.kcr-v{display:flex;justify-content:space-between;gap:14px;padding:10px 0;border-top:1px solid var(--line);font-size:16px}.kcr-v:first-of-type{border-top:0}.kcr-v b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kcr-v span{color:var(--muted);white-space:nowrap}'
    + '.kcr .kcr-all>summary{cursor:pointer;font-size:16px;font-weight:800}.kcr-all .lv{margin-top:14px}'
    + '@container(max-width:980px){.kcr-b{grid-template-columns:minmax(0,1fr)}.kcr-s>summary{grid-template-columns:52px minmax(90px,1fr) 54px minmax(110px,1.2fr) 40px;gap:12px}.kcr-s>summary>.kcr-wh{display:none}.kcr-d{padding-left:0}}'
    + '@container(max-width:760px){.kcr-a{grid-template-columns:minmax(0,1fr)}.kcr-s>summary{grid-template-columns:48px minmax(0,1fr) 54px 40px;padding:10px 0}.kcr-s>summary>.kcr-bar{grid-column:1/-1;grid-row:2}.kcr-y{grid-template-columns:84px minmax(0,1fr) 36px}.kcr-y small{grid-column:1/-1;margin:-8px 0 8px}}';
  function css() { if (document.getElementById('kcr-css')) return; var s = document.createElement('style'); s.id = 'kcr-css'; s.textContent = CSS; document.head.appendChild(s); }

  function games(d) { try { return (Y.recordMatches(d) || []).filter(function (g) { return g && g.date && g.gf != null && !(Y.isFriendlyComp && Y.isFriendlyComp(g.comp)); }); } catch (e) { return []; } }
  // the seasons as the chronicle has them, with what each one is remembered for
  function seasons(d, past) {
    var C = Y.chronSeasons(d), G = games(d), A = Y.loadJson(Y.careerKey(d, 'album'), []) || [];
    var score = {}; past.forEach(function (x) { score[x.s + '|' + x.c] = x; });
    return C.order.map(function (k) {
      var x = C.seasons[k], c = x.c || {}, l = x.ln || {}, s = x.cs || {}, cur = x.season === d.season && (!x.club || x.club === d.club), st = cur ? d.status || {} : {};
      var one = function (a, b, e) { return a != null ? a : b != null ? b : e != null ? e : null; };
      var r = { k: k, season: x.season, club: x.club, cur: cur && !d.seasonComplete, pre: x.pre, div: cur && d.division || c.div || l.division || s.division || '', pos: cur && Y.preLeague(d) ? null : +one(st.position, l.pos, c.pos) || parseInt(s.position, 10) || null,
        w: one(st.won, l.won, c.w), d: one(st.drawn, l.drawn, c.dr), l: one(st.lost, l.lost, c.l), pts: one(st.points, l.points, c.pts), gf: one(st.goalsFor, l.gf, c.gf), ga: one(st.goalsAgainst, l.ga, c.ga), out: s.outcome || '', tro: list(s.trophies), c: c, oc: x.club && d.club && Y.cleanName(x.club) !== Y.cleanName(d.club) ? x.club : '' };
      if (cur) { var t = (d.squad || []).slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0]; r.top = t && t.goals ? { n: t.name, g: t.goals } : null; } else r.top = c.top || null;
      r.best = G.filter(function (g) { return g.season === x.season && (!g.club || !x.club || g.club === x.club) && g.gf > g.ga; }).sort(function (a, b) { return (b.gf - b.ga) * 2 + b.gf - (a.gf - a.ga) * 2 - a.gf; })[0];
      r.mom = A.filter(function (a) { return a.season === x.season && (!a.club || !x.club || a.club === x.club); }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
      r.sc = score[k] || score[x.season + '|' + d.club] && x.club === d.club && score[x.season + '|' + d.club] || null;
      return r;
    });
  }
  function row(r, now) {
    var sc = r.cur ? now : r.sc && r.sc.t, line = [r.oc, r.cur ? '진행 중' : r.out || (r.pre ? '야고비를 쓰기 전' : '시즌 끝'), r.tro.length ? '트로피 ' + r.tro.length + '개' : ''].filter(Boolean).join(' · ');
    var f = [], add = function (t, v) { if (v) f.push('<div><small>' + t + '</small><b>' + v + '</b></div>'); }, c = r.c;
    add('승점', r.pts != null ? r.pts + '점' : ''); add('득실', r.gf != null && r.ga != null ? r.gf + '골 넣고 ' + r.ga + '골 내줌' : '');
    add('시즌 MVP', c.mvp ? esc(ln(c.mvp.n)) + (c.mvp.x ? ' · ' + esc(c.mvp.x) : '') : ''); add('최고의 영입', c.buy ? esc(ln(c.buy.n)) + (c.buy.fee ? ' · ' + esc(c.buy.fee) : '') : '');
    add('감독상', (c.aw || []).slice(0, 2).map(esc).join(', ')); add('보드 목표', c.obj ? esc(c.obj) : ''); add('트로피', r.tro.map(esc).join(', '));
    if (!r.cur) add('기억에 남는 일', r.mom.slice(0, 3).map(function (m) { return esc(m.title); }).join(', '));
    var bar = !(r.w + (r.d || 0) + (r.l || 0)) ? '<span class="kcr-bar" style="visibility:hidden"></span>' : '<span class="kcr-bar" aria-label="' + r.w + '승 ' + (r.d || 0) + '무 ' + (r.l || 0) + '패"><i style="flex-grow:' + r.w + '">' + r.w + '승</i><i style="flex-grow:' + (r.d || 0) + '">' + (r.d || 0) + '</i><i style="flex-grow:' + (r.l || 0) + '">' + (r.l || 0) + '</i></span>';
    return '<details class="kcr-s" data-crs="' + esc(r.k) + '"' + (OPEN[r.k] ? ' open' : '') + '><summary><b>' + esc(yy(r.season)) + '</b><span><b title="' + esc(r.div) + '">' + esc(r.div || r.club) + '</b><small title="' + esc(line) + '">' + esc(line) + '</small></span><strong class="kcr-ps">' + (r.pos ? r.pos + '위' : '–') + '</strong>' + bar
      + '<span class="kcr-wh">' + (r.top ? '<b>' + esc(ln(r.top.n)) + ' ' + r.top.g + '골</b>' : '') + (r.best ? '<small>명경기 ' + esc(r.best.opp) + ' ' + r.best.gf + '-' + r.best.ga + '</small>' : r.tro.length && r.tro[0] !== r.div ? '<small title="' + esc(r.tro.join(', ')) + '">' + esc(r.tro[0]) + '</small>' : '') + '</span>'
      + '<strong class="kcr-sc" title="' + (sc == null ? '그 시즌 감독 점수가 남아 있지 않아요' : '감독 점수') + '">' + (sc == null ? '' : sc) + '</strong></summary><div class="kcr-d">' + (f.join('') || '<div><small>이 시즌은 순위만 남아 있어요</small></div>') + '</div></details>';
  }
  function tops(L) {
    var F = L.filter(function (r) { return (r.w || 0) + (r.d || 0) + (r.l || 0) >= 20 && r.gf != null; }); if (F.length < 2) return '';
    var hi = function (v) { return F.slice().sort(function (a, b) { return v(b) - v(a); })[0]; }, one = function (r, v, t) { return r && v ? '<div><b>' + v + '</b><small>' + t + ' ' + esc(yy(r.season)) + '</small></div>' : ''; }, rate = function (r) { return r.w / (r.w + r.d + r.l); };
    var p = hi(function (r) { return r.pts || 0; }), w = hi(rate), g = hi(function (r) { return r.gf; }), a = hi(function (r) { return -r.ga; });
    return '<div class="kcr-top">' + one(p, p.pts ? p.pts + '점' : '', '최다 승점') + one(w, Math.round(rate(w) * 100) + '%', '최고 승률') + one(g, g.gf + '골', '최다 득점') + one(a, a.ga + '실점', '최소 실점') + '</div>';
  }
  function events(d, L) {
    var r = L.filter(function (x) { return x.season === d.season && (!x.club || x.club === d.club); })[0], out = [];
    if (!r) return [];
    r.mom.forEach(function (m) { out.push({ d: /^\d{4}-\d{2}/.test(m.date || '') ? m.date : '', t: m.title }); });
    (r.c.aw || []).forEach(function (a) { out.push({ d: '', t: a }); });
    if (out.length < 5) games(d).filter(function (g) { return g.season === d.season && (!g.club || g.club === d.club) && g.gf - g.ga >= 3; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).forEach(function (g) { if (!out.some(function (o) { return String(o.d).slice(0, 10) === String(g.date).slice(0, 10); })) out.push({ d: g.date, t: g.opp + (g.home === false ? ' 원정 ' : ' ') + g.gf + '-' + g.ga }); });
    var seen = {}, now = String(d.gameDate || '').slice(0, 10); return out.filter(function (o) { if (seen[o.t] || now && o.d && String(o.d).slice(0, 10) > now) return false;   /* a day FM has not reached: left by a save that was loaded again */ return (seen[o.t] = 1); }).sort(function (a, b) { return String(b.d).localeCompare(String(a.d)); }).slice(0, 5);
  }
  // x: what mod-funv.js already worked out for the nickname and the career sums
  function page(d, x) {
    css();
    if (!Y.mods.mgrcard) return Y.modPiece('mgrcard', 'hold', [d, x]);
    if (!Y.mods.lives) { Y.loadMod('lives', redraw); }
    var K = Y.mods.mgrcard, R = K.subjects(d), past = K.past(d, R), V = Y.mods.lives ? Y.mods.lives.model(d) : null, me = V && V.me || {}, others = V ? V.rows.filter(function (r) { return !r.now; }) : [];
    if (V) try { Y.mods.lives.gather(d); } catch (e) { }
    var L = seasons(d, past), num = R.t != null ? R : past[0] || null, old = R.t == null && num;
    var P = 0, W = 0; L.forEach(function (r) { if (r.w != null) { P += r.w + (r.d || 0) + (r.l || 0); W += r.w; } });
    var k = function (t, v, s) { return v ? '<div class="kcr-k">' + t + '<b>' + v + (s ? '<small>' + esc(s) + '</small>' : '') + '</b></div>' : ''; };
    var card = '<section class="card kcr-me"><div class="kcr-pt"><b>' + (num ? num.t : '–') + '</b>' + (num ? '<i>' + esc(num.g) + '</i>' : '') + '</div><small>' + (num ? '감독 점수 · ' + esc(old ? old.s : d.season) + (old ? ' 최종' : d.seasonComplete ? ' 최종' : '') : '감독 점수는 리그 경기를 몇 번 치르면 나와요') + '</small>'
      + '<strong>' + esc(x.name) + '</strong><div class="kcr-nk">"' + esc(x.pick[0]) + '" ' + (x.nicks.length > 1 ? '<button type="button" class="kcr-l" data-crn="1">' + (UI.nick ? '닫기' : '바꾸기') + '</button>' : '') + '</div>'
      + (UI.nick ? '<div class="kcr-ns">' + x.nicks.map(function (n) { return '<button type="button" data-yznick="' + esc(n[0]) + '" class="' + (n === x.pick ? 'on' : '') + '" title="' + esc(n[1]) + '">' + esc(n[0]) + '</button>'; }).join('') + '</div>' : '')
      + k('맡은 리그 경기', P + '경기') + k('승률', P ? Math.round(W / P * 100) + '%' : '') + k('트로피', x.M.tro + '개') + k('승격', x.M.promo ? x.M.promo + '번' : '') + k('가장 긴 연승', me.run ? me.run.v + '연승' : '') + k('가장 큰 승리', me.big ? me.big.gf + '-' + me.big.ga : '', me.big ? me.big.opp : '') + '</section>';
    var n = UI.more ? L.length : 6;
    var walk = '<section class="card kcr-w"><h3 class="kcr-h">걸어온 시즌<small>누르면 그 시즌 이야기가 펼쳐져요</small><button type="button" class="kcr-l" data-career-open>커리어 결산</button><button type="button" class="kcr-l" data-nav="trophy@chron">책으로 보기 ›</button></h3>'
      + (L.length ? L.slice(0, n).map(function (r) { return row(r, R.t); }).join('') + (L.length > 6 ? '<button type="button" class="kcr-l" data-crm="1" style="padding:12px 0">' + (UI.more ? '최근 여섯 시즌만 보기' : '이전 시즌 ' + (L.length - 6) + '개 더 보기') + '</button>' : '') + tops(L) : '<p class="empty">첫 리그 경기를 치르면 이 시즌부터 한 줄씩 쌓여요.</p>') + '</section>';
    var why = R.t == null ? '' : '<section class="card"><h3>왜 ' + R.t + '점인가요<small>이번 시즌 ' + (function (n) { return n < K.SUB.length ? '여섯 과목 중 점수가 나온 ' + n + '과목의' : '여섯 과목의'; })(K.SUB.filter(function (s) { return R.S[s[0]].v != null; }).length) + ' 평균이에요. 시즌 결산도 이 점수를 써요</small></h3>' + K.SUB.map(function (s) { var q = R.S[s[0]]; return '<div class="kcr-y' + (q.v == null ? ' na' : '') + '"><b>' + s[2] + '</b><i><s style="width:' + (q.v || 0) + '%"></s></i><b>' + (q.v == null ? '–' : q.v) + '</b><small>' + esc(q.why) + '</small></div>'; }).join('') + '</section>';
    var E = events(d, L), side = (E.length ? '<section class="card"><h3 class="kcr-h">올 시즌 큰 사건<button type="button" class="kcr-l" data-nav="diary">다이어리 ›</button></h3>' + E.map(function (e) { return '<div class="kcr-e"><span>' + md(e.d) + '</span><b>' + esc(e.t) + '</b></div>'; }).join('') + '</section>' : '')
      + (others.length ? '<section class="card"><h3 class="kcr-h">다른 세이브의 나<button type="button" class="kcr-l" data-cra="1">모두 보기 ›</button></h3>' + others.slice(0, 4).map(function (r) { return '<div class="kcr-v"><b>' + esc(r.main || '이름 없는 커리어') + '</b><span>' + (r.seas || 1) + '시즌, 승률 ' + Math.round(r.w / r.n * 100) + '%</span></div>'; }).join('') + '</section>' : '');
    return '<div class="kcr"><div class="kcr-a">' + card + walk + '</div>' + (why || side ? '<div class="kcr-b' + (why && side ? '' : ' one') + '">' + why + (side ? '<div class="kcr-r">' + side + '</div>' : '') + '</div>' : '')
      + (V ? '<details class="card kcr-all" id="kcr-all"' + (UI.all ? ' open' : '') + '><summary>모든 커리어의 최고 기록' + (V.rows.length > 1 ? ' · 커리어 ' + V.rows.length + '개' : '') + '</summary>' + (UI.all ? Y.mods.lives.html(d) : '') + '</details>' : '') + '</div>';
  }
  function redraw() { var d = Y.state && Y.state.data; if (d && Y.state.view === 'mcard' && Y.renderMcard) Y.renderMcard(d); }
  function showAll() { UI.all = true; redraw(); var e = document.getElementById('kcr-all'); if (e) e.scrollIntoView({ block: 'start' }); }
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest || !t.closest('.kcr')) return;
    if ((b = t.closest('[data-crn]'))) { UI.nick = !UI.nick; redraw(); }
    else if (t.closest('[data-crm]')) { UI.more = !UI.more; redraw(); }
    else if (t.closest('[data-cra]')) showAll();
    else if (t.closest('.kcr-all>summary')) { e.preventDefault(); UI.all = !UI.all; redraw(); }
  });
  document.addEventListener('toggle', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-crs'); if (k) OPEN[k] = e.target.open ? 1 : 0; }, true);
  Y.mods.mgrlife = { page: page, redraw: redraw };
})();
