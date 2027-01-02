/* season-clean-v1 · 시즌 결산 '깔끔형': big centred words, one black scene per chapter,
   a tile board, then every remaining table as a spec sheet. Loaded only when this look is chosen.
   Nothing is dropped: panels the chapter does not redraw are printed under '모든 기록' exactly as mod-seasonpages built them. */
(function () {
  'use strict';
  window.YG.mods.seasonclean = function (H) {
    const { esc: E, N, league, run, person, posKo, cleanName, lastName, bestXi, xiLayout, seasonGames, board, final, state } = H;
    const ok = v => v != null && v !== '' && Number.isFinite(+v), nm = p => E(cleanName(p?.name || '') || '—');
    const pid = p => /^\d+$/.test(String(p?.id ?? '')) ? p.id : null;
    const first = (players, key) => (key === 'goals' ? '득점 ' : '도움 ') + (players[1] && +players[1][key] === +players[0][key] ? '공동 1위' : '1위');
    const face = (p, c = '') => '<span class="kf ' + c + '">' + (pid(p) != null ? '<img src="/img/face/' + pid(p) + '" alt="" decoding="async" onerror="this.parentNode.classList.add(\'no\');this.remove()">' : '') + '<i>' + E((cleanName(p?.name || '') || '?').slice(0, 1)) + '</i></span>';
    const pts = g => g.r === 'W' ? 3 : g.r === 'D' ? 1 : 0, wdl = L => ['W', 'D', 'L'].map((k, i) => L.filter(g => g.r === k).length + '승무패'[i]).join(' ');
    const day = d => d ? +String(d).slice(5, 7) + '월 ' + +String(d).slice(8, 10) + '일' : '';
    const tile = (w, title, sub, body, c = '') => body ? '<section class="kt w' + w + ' ' + c + '" data-r>' + (title ? '<header><h3>' + E(title) + '</h3>' + (sub ? '<span>' + E(sub) + '</span>' : '') + '</header>' : '') + '<div class="kb">' + body + '</div></section>' : '';
    const big = (v, u, c = '') => '<b class="kbig ' + c + '">' + v + (u ? '<small>' + u + '</small>' : '') + '</b>';
    const kv = (a, b, c = '') => '<div class="kkv"><span>' + a + '</span><b class="' + c + '">' + b + '</b></div>';
    const bar = (l, v, p, c = '', pre = '') => '<div class="kbar ' + c + '">' + pre + '<span>' + l + '</span><i><u style="width:' + Math.max(2, Math.min(100, p * 100)).toFixed(1) + '%"></u></i><b>' + v + '</b></div>';
    const wrap = (t, c) => '<em class="' + (c || 'g') + '">' + E(t) + '</em>';

    // club colours carry white text and stand on white, so a light one (yellow, sky, white) is taken down until it reads
    const deep = h => {
      let c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
      const lum = () => c.reduce((n, v, i) => { v /= 255; return n + [.2126, .7152, .0722][i] * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }, 0);
      while (lum() > .16) c = c.map(v => v * .93);
      return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    };
    // a missing panel must not leave a hole: the last tile of a short row takes the rest of it
    const pack = L => {
      const w = t => +(/^<[^>]*?\bw(\d+)/.exec(t) || [0, 12])[1], set = (i, n) => { L[i] = L[i].replace(/\bw\d+/, 'w' + n); };
      let row = 0;
      L.forEach((t, i) => { const n = w(t); if (row + n > 12) { set(i - 1, w(L[i - 1]) + 12 - row); row = 0; } row += n; if (row === 12) row = 0; });
      if (row && L.length) set(L.length - 1, w(L[L.length - 1]) + 12 - row);
      return L;
    };
    // columns of words start at the left, columns of numbers end at the right
    const align = box => box.querySelectorAll('table').forEach(t => {
      const R = [...t.querySelectorAll('tbody tr')].slice(0, 8), n = R[0]?.children.length || 0;
      for (let i = 1; i < n - 1; i++) if (R.filter(r => /[A-Za-z가-힣]{2}/.test(r.children[i]?.textContent || '') && !/^[^A-Za-z가-힣]*\d/.test(r.children[i].textContent.trim()) && !r.children[i].querySelector('.do-form')).length > R.length / 2)
        t.querySelectorAll('tr').forEach(r => r.children[i]?.classList.add('wd'));
    });

    // page(S,key,info): info = {stats, summary, html, extra}; html holds the finished panels of the ordinary look
    function page(S, key, info) {
      const done = final(S), me0 = league(S), me = !done && +me0.played === 0 ? { ...me0, pos: 0 } : me0, st = S.status || {}, T = (S.table || []).filter(t => t && t.pos > 0).sort((a, b) => a.pos - b.pos);
      const sq = (S.squad || []).filter(p => p && p.name), G = games(S);
      const col = deep(/^#[0-9a-f]{6}$/i.test(S.color || '') ? S.color : '#0071e3');
      const url = (team, logo) => team === S.club && S.hasCrest && S.club === state.data?.club ? '/img/crest?v=' + encodeURIComponent(S.club) : Number.isSafeInteger(+logo) && +logo > 0 ? '/img/club/' + (+logo) : '';
      const crest = (team, logo, c = '') => { const u = url(team, logo); return '<span class="kc ' + c + '">' + (u ? '<img src="' + E(u) + '" alt="" decoding="async" onerror="this.remove()">' : '') + '</span>'; };
      const by = (k, okp) => sq.filter(p => +p[k] > 0 && (!okp || okp(p))).sort((a, b) => b[k] - a[k] || (b.apps || 0) - (a.apps || 0));
      const min = Math.max(3, Math.round((me.played || 0) * .3)), rated = by('rating', p => (p.apps || 0) >= min);
      // the finished panels, by title
      const box = document.createElement('template'); box.innerHTML = info.html; align(box.content);
      const P = [...box.content.querySelectorAll('.da-box')].filter(b => !b.parentElement.closest('.da-box')).map(el => {
        const h = el.querySelector(':scope>header'), b = el.querySelector(':scope>.da-in');
        return { t: h?.querySelector('b')?.textContent || '', s: h?.querySelector('span')?.textContent || '', el, body: b ? b.innerHTML : null, c: el.className };
      });
      const get = t => P.find(p => p.t === t || p.t.startsWith(t)), take = t => { const p = get(t); if (p) p.used = 1; return p; };
      const from = (w, t, title, c) => { const p = take(t); return p && p.body && p.body !== '—' ? tile(w, title || p.t, p.s, p.body, 'kp ' + (c || '')) : ''; };
      const drop = (...a) => a.forEach(take);
      const c = { S, key, me, st, done, T, sq, G, crest, by, rated, min, from, drop, take, info };
      const X = ({ home, table, players, market, honours, club, next })[key](c);
      let Y = {}; try { Y = MORE[key](G.length === me.played ? c : { ...c, G: [] }) || {}; } catch (_) { }   // an odd save loses the extra scenes, never the chapter
      const stats = info.stats.filter(x => x && x[1] != null && x[1] !== '—');
      const rest = P.filter(p => !p.used && (p.body == null || p.body && p.body !== '—'));
      return '<article class="kn kn-' + key + '" style="--club:' + col + '">' +
        '<section class="kh">' + (X.pre || '') + '<p class="kh-k">' + E([S.season, S.division].filter(Boolean).join(' ')) + (done ? ' 시즌 결산' : ' 중간 결산') + '</p><h1>' + X.head + '</h1><p class="kh-s">' + X.sub + '</p>' +
        '<div class="kh-a"><button type="button" class="kpill" data-yb-share>공유 이미지 보기</button>' + (X.link || '') + '</div>' + (X.art || '') + '</section>' +
        (stats.length ? '<dl class="kst" data-r>' + stats.map(([l, v, s]) => '<div><dt>' + E(l) + '</dt><dd>' + E(v).replace(/^(−?-?[£€$]?[\d,.]+)(.*)$/, '$1<small>$2</small>') + '</dd><dd>' + E(s || '') + '</dd></div>').join('') + '</dl>' : '') +
        (Y.pin || '') + (X.band ? '<section class="kband"><div data-r>' + X.band + '</div></section>' : '') +
        (Y.mid || '') + '<div class="kgrid">' + pack(X.tiles.filter(Boolean)).join('') + '</div>' + (Y.say || '') + (Y.more || '') +
        (rest.length || info.extra ? '<section class="kspec"><h2>모든 기록.</h2>' + (info.extra || '') + rest.map(p => p.body == null ? '<div class="ksp raw"><div>' + p.el.outerHTML + '</div></div>' :
          '<div class="ksp ' + (/da-roster/.test(p.c) ? 'da-roster' : '') + '"><header><h3>' + E(p.t) + '</h3><span>' + E(p.s) + '</span></header><div class="da-in kp">' + p.body + '</div></div>').join('') + '</section>' : '') + '</article>';
    }
    // league games only, oldest first; the season's own list first, the filed matches when a save has no list
    function games(S) {
      let F = (S.fixtures || []).filter(g => g && g.l && g.r && g.d);
      if (F.length < 3 && !S._rvArchived && S.club === state.data?.club && S.season === state.data?.season)
        try { F = (seasonGames(S) || []).filter(g => g && g.lg && g.date && /^[WDL]$/.test(g.res)).map(g => ({ d: g.date, o: g.opp, gf: g.gf, ga: g.ga, r: g.res, h: g.home })); } catch (_) { }
      return F.slice().sort((a, b) => a.d < b.d ? -1 : 1);
    }
    const link = (k, t) => '<button type="button" class="klink" data-rvpage="' + k + '">' + t + ' ›</button>';
    // one line over a soft area; x and y are 0..100. Labels are HTML so they never stretch.
    function line(V, y, o = {}) {
      const x = i => V.length > 1 ? i * (o.w || 100) / (V.length - 1) : 50, d = V.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(v).toFixed(2)).join('');
      return '<div class="kline ' + (o.c || '') + '"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="kg' + (o.id || '') + '" x2="0" y2="1"><stop class="a"/><stop offset="1" class="b"/></linearGradient></defs>' +
        '<path d="' + d + 'L' + x(V.length - 1).toFixed(2) + ' 100L0 100z" fill="url(#kg' + (o.id || '') + ')"/><path class="l" pathLength="1" d="' + d + '"/>' + (o.to != null ? '<path class="t" d="M' + x(V.length - 1).toFixed(2) + ' ' + y(V[V.length - 1]).toFixed(2) + 'L100 ' + y(o.to).toFixed(2) + '"/>' : '') + '</svg>' +
        (o.marks || []).map(m => '<span class="' + (m.c || '') + '" style="left:' + x(m.i).toFixed(2) + '%;top:' + y(V[m.i]).toFixed(2) + '%"><b>' + m.t + '</b></span>').join('') + '</div>';
    }
    function rings(A) {
      return '<div class="kring"><svg viewBox="0 0 230 230" aria-hidden="true">' + A.map((a, i) => { const r = 102 - i * 27, L = 2 * Math.PI * r; return '<g class="r' + i + '"><circle cx="115" cy="115" r="' + r + '" opacity=".18"/><circle cx="115" cy="115" r="' + r + '" stroke-dasharray="' + (L * Math.max(.01, Math.min(1, a[1]))).toFixed(1) + ' ' + L.toFixed(1) + '" stroke-linecap="round"/></g>'; }).join('') + '</svg><ul>' + A.map((a, i) => '<li class="r' + i + '"><span>' + a[0] + '</span><b>' + a[2] + '</b></li>').join('') + '</ul></div>';
    }
    const cast = (L, sub) => { L = L.filter((p, i, a) => p && pid(p) != null && a.indexOf(p) === i).slice(0, 5); return L.length >= 3 ? '<div class="kcast n' + L.length + '">' + L.map((p, i) => '<figure style="--i:' + i + '"' + person(p) + '>' + face(p) + '<figcaption>' + E(lastName(p.name)) + '<small>' + sub(p) + '</small></figcaption></figure>').join('') + '</div>' : ''; };
    const mid = L => [L[3], L[1], L[0], L[2], L[4]].filter(Boolean);   // the first name stands in the middle

    function home({ S, me, st, done, T, sq, G, crest, by, rated, from, drop }) {
      const pos = me.pos, pred = Number.isInteger(S.media) && S.media > 0 ? S.media : null, left = st.remaining > 0 ? st.remaining : 0;
      const fa = H.fate ? H.fate(S) : null;
      const head = fa ? wrap(fa.word + '.') + '<br>' + (!pred ? E(S.club) + '.' : fa.k === 'champ' && pred > 1 || pred > pos ? '모두가 ' + pred + '위라 했을 때.' : pred < pos ? '예상은 ' + pred + '위였다.' : '예상한 그대로.') : !(pos > 0) ? E(S.club) + '.<br>' + wrap('지금까지의 기록.') : wrap(pos + '위.') + '<br>' + (!pred ? E(S.club) + '.' : pred > pos ? '모두가 ' + pred + '위라 했을 때.' : pred < pos ? '예상은 ' + pred + '위였다.' : '예상한 그대로.');
      const up = T.find(t => t.pos === pos - 1), dn = T.find(t => t.pos === pos + 1), gap = up && ok(up.points) && ok(me.points) ? up.points - me.points : null;
      const pace = me.played && ok(me.points) ? me.points / me.played : null, proj = pace != null ? Math.round(pace * (me.played + left)) : null;
      const sub = done ? E(S.club) + '의 시즌이 끝났어요. ' + run(me) + ', 승점 ' + N(me.points) + '점.' : gap != null && left ? up.pos + '위까지 ' + (gap ? '단 ' + gap + '점' : '승점 동률') + '. 남은 경기는 ' + left + '번이에요.' : run(me) + ', 승점 ' + N(me.points) + '점이에요.';
      const R = (S.chart?.rounds || []).filter(r => r && r.round > 0 && ok(r.points)).sort((a, b) => a.round - b.round);
      const topY = Math.max(1, proj || 0, me.points || 0), len = me.played + left;
      const band = ok(me.points) ? '<div class="kduo"><div>' + big(N(me.points), '점', 'g xl') + '<p>' + N(me.played) + '경기를 치르며 쌓은 승점이에요.' + (left && ok(proj) ? ' 이 속도라면 시즌이 끝날 때 ' + proj + '점, 남은 경기를 모두 이기면 ' + (me.points + left * 3) + '점이 돼요.' : '') + '</p></div><dl>' +
        [['경기당 승점', pace == null ? '—' : N(pace, '점', 2)], left ? ['예상 승점', N(proj, '점')] : ['득실', (me.gd > 0 ? '+' : '') + N(me.gd ?? me.gf - me.ga)], left ? ['전승 시', N(me.points + left * 3, '점')] : null].concat(T.filter(t => t.pos < pos).slice(-2).map(t => [t.pos + '위 ' + t.team, '+' + (t.points - me.points) + '점']), dn ? [[dn.pos + '위 ' + dn.team, (dn.points - me.points) + '점']] : []).filter(Boolean).map(a => '<div><dt>' + E(a[0]) + '</dt><dd>' + a[1] + '</dd></div>').join('') + '</dl></div>' +
        (R.length > 2 ? line(R.map(r => r.points), v => 100 - v / topY * 90, { id: 'p', w: len ? 100 * (R.length - 1) / Math.max(R.length - 1, len - 1) : 100, to: left && R.length === me.played ? proj : null, marks: [{ i: R.length - 1, t: R[R.length - 1].round + 'R · ' + N(R[R.length - 1].points) + '점', c: 'now' }] }) + '<div class="kx"><span>1R</span>' + (left && R.length === me.played ? '<span>' + len + 'R 예상 ' + proj + '점</span>' : '<span>' + R[R.length - 1].round + 'R</span>') + '</div>' : '') : '';
      const form = String(me.form || '').replace(/[^WDL]/g, '').slice(-5), fp = [...form].reduce((n, x) => n + (x === 'W' ? 3 : x === 'D' ? 1 : 0), 0);
      const ring = me.played && ok(me.won) ? rings([['치른 경기', me.played / (me.played + left || 1), me.played + ' / ' + (me.played + left)], ['이긴 경기', me.won / me.played, me.won + ' / ' + me.played]].concat(form ? [['최근 ' + form.length + '경기 승점', fp / (form.length * 3), fp + ' / ' + form.length * 3]] : [])) : '';
      const star = sq.find(p => cleanName(p.name) === cleanName((S.clubAwards || []).find(a => a && /MVP/i.test(a.name || ''))?.winner || S.seasonMvp || '')) || rated[0];
      const M = {}; G.forEach(g => (M[g.d.slice(0, 7)] = M[g.d.slice(0, 7)] || []).push(g));
      const cal = G.length >= 6 ? '<div class="kcal">' + Object.keys(M).sort().map(m => { const L = M[m], q = L.reduce((n, g) => n + pts(g), 0); return '<div><b>' + +m.slice(5) + '월</b><p>' + L.map(g => '<i class="' + g.r + '" title="' + E(day(g.d) + ' ' + g.o + (g.h ? ' 홈 ' : ' 원정 ') + g.gf + '–' + g.ga) + '">' + g.gf + '<u>' + g.ga + '</u></i>').join('') + '</p><span>' + wdl(L) + '</span><small>경기당 ' + N(q / L.length, '점', 2) + '</small></div>'; }).join('') + '</div>' : '';
      if (cal) drop('월별 기록', '최근 ');
      const r = S.records || {}, sc = (g, t, c2) => g ? '<div class="kscore ' + c2 + '"><span>' + t + '</span><b>' + N(g.gf) + '–' + N(g.ga) + '</b><p>' + E([day(g.date), g.opp, g.home == null ? '' : g.home ? '홈' : '원정'].filter(Boolean).join(' ')) + '</p></div>' : '';
      const facts = [['최다 연승 · 모든 대회', r.longestWin], ['최장 무패 · 모든 대회', r.longestUnbeaten], ['무실점 · 모든 대회', r.cleanSheets]].filter(a => ok(a[1]));
      const side = (u, t) => u && u.played ? '<div class="kside"><h4>' + t + '</h4>' + big(N(100 * u.won / u.played, '', 1), '%') + '<p>승률</p>' + kv('전적', run(u)) + kv('득점', N(u.gf)) + kv('실점', N(u.ga)) + '</div>' : '';
      const nx = (S.next || []).map((g, i) => [g, i]).filter(([g]) => g?.opp && (!g.date || !S.gameDate || g.date >= S.gameDate)).slice(0, 5);
      const nxt = nx.map(([g, i]) => { const q = T.find(t => t.team === g.opp && g.league !== false) || {}, m = (g.meetings || [])[0]; return '<div class="krow" tabindex="0" role="button" data-da-game="' + i + '">' + crest(g.opp, g.logo, 'm') + '<div><b>' + E(g.opp) + '</b><small>' + E([day(g.date), g.home == null ? '' : g.home ? '홈' : '원정', g.comp].filter(Boolean).join(' · ')) + '</small></div><div class="e"><b>' + (q.pos ? q.pos + '위 · ' + N(q.points) + '점' : '') + '</b><small>' + (m ? '지난번 ' + m.gf + '–' + m.ga : '') + '</small></div></div>'; }).join('');
      drop('시즌 흐름', '승점 전망', '시즌의 순간들'); if (r.home && r.away) drop('홈과 원정'); if (nxt) drop('다음 일정');
      const goal = ok(me.gf) && ok(me.ga) && me.played ? '<div class="kvs"><div>' + big(N(me.gf), '골') + '<p>넣은 골<br>경기당 ' + N(me.gf / me.played, '골', 2) + '</p></div><div>' + big(N(me.ga), '골', 'dim') + '<p>내준 골<br>경기당 ' + N(me.ga / me.played, '골', 2) + '</p></div></div><div class="ksplit"><i style="flex:' + me.gf + '"></i><i style="flex:' + me.ga + '"></i></div>' : '';
      const g = by('goals'), a = by('assists'), g1 = g[0], a1 = a[0];
      return {
        head, sub, link: link('table', '순위표 보기'), pre: (fa ? fa.cup('kh-cup') : '') + crest(S.club, me.logo, 'xl'),
        art: cast(mid(rated), p => N(+p.rating, '', 2)), band,
        tiles: [
          star ? tile(4, '올해의 선수', '', '<div class="kstar"' + person(star) + '><div><b>' + nm(star) + '</b><p>' + E(posKo(star.pos)) + '<br>' + N(star.apps) + '경기 ' + N(star.goals) + '골 ' + N(star.assists) + '도움</p>' + big(N(+star.rating, '', 2), '', 'g') + '<p>평균 평점</p></div>' + face(star) + '</div>', 'star') : '',
          tile(4, '시즌 고리', done ? '시즌 종료' : left + '경기 남음', ring), tile(4, '골', '득실 ' + (me.gf - me.ga > 0 ? '+' : '') + (me.gf - me.ga), goal + (g1 ? '<div class="kmini">' + face(g1) + '<span>' + first(g, 'goals') + '<b>' + nm(g1) + ' ' + g1.goals + '골</b></span>' + (a1 ? face(a1) + '<span>' + first(a, 'assists') + '<b>' + nm(a1) + ' ' + a1.assists + '개</b></span>' : '') + '</div>' : '')),
          tile(12, '한 경기도 빠짐없이.', '리그 ' + G.length + '경기 · 큰 숫자가 우리 득점', cal, 'cal'),
          tile(5, '', '', sc(r.biggestWin, '가장 크게 이긴 날', 'win') + sc(r.heaviestDefeat, '가장 아팠던 날', 'loss') + (facts.length ? '<div class="kfx">' + facts.map(a => '<span><b>' + a[1] + '</b>' + a[0] + '</span>').join('') + '</div>' : ''), 'clubbg'),
          tile(7, '홈과 원정', r.home && r.away ? '전체 대회 기록 ' + (r.home.played + r.away.played) + '경기' : '', r.home || r.away ? '<div class="ksides">' + side(r.home, '홈') + side(r.away, '원정') + '</div>' : ''),
          tile(6, '다음 경기', '눌러서 지난 맞대결 보기', nxt),
          from(6, '시즌 성적표')
        ]
      };
    }

    function table({ S, me, st, done, T, crest, from, info }) {
      const R = (S.chart?.rounds || []).filter(r => r && r.round > 0 && r.pos > 0).sort((a, b) => a.round - b.round);
      const P0 = R.map(r => r.pos), hi = Math.min(...P0), lo = Math.max(...P0), last = R[R.length - 1];
      let band = '';
      if (R.length > 2) {
        const i1 = P0.indexOf(hi), i2 = P0.lastIndexOf(lo), marks = [{ i: R.length - 1, t: (done ? '마지막 ' : '지금 ') + last.pos + '위', c: 'now' }];
        if (hi !== last.pos) marks.push({ i: i1, t: R[i1].round + 'R ' + hi + '위' }); if (lo !== last.pos && i2 !== i1) marks.push({ i: i2, t: R[i2].round + 'R ' + lo + '위', c: 'lo' });
        band = '<div class="kduo"><div>' + big(hi, '위', 'g xl') + '<p>이번 시즌 가장 높이 오른 순위예요. ' + (P0.filter(p => p === hi).length > 1 ? P0.filter(p => p === hi).length + '번의 라운드를 이 자리에서 마쳤어요.' : R[i1].round + '라운드에 올랐어요.') + '</p></div><dl>' + [['최고', hi + '위'], ['최저', lo + '위'], ['평균', N(P0.reduce((a, b) => a + b, 0) / P0.length, '위', 1)], ['6위 안에 있던 라운드', P0.filter(p => p <= 6).length + ' / ' + P0.length]].map(a => '<div><dt>' + a[0] + '</dt><dd>' + a[1] + '</dd></div>').join('') + '</dl></div>' +
(H.raced && H.raced(S) ? '' : line(P0, v => 10 + (v - hi) / Math.max(1, lo - hi) * 76, { id: 'r', marks, c: 'rank' }) + '<div class="kx"><span>' + R[0].round + 'R</span><span>' + last.round + 'R</span></div>');
      }
      const up = T.find(t => t.pos === me.pos - 1), g = up ? up.points - me.points : null;
      const L = T.filter(t => t.pos <= 5);
      return {
        head: me.pos > 0 ? T.length + '팀 중 ' + wrap(me.pos + '위.') + '<br>' + (me.pos === 1 ? '위에는 아무도 없다.' : g != null && g <= 3 && !done ? '한 경기면 뒤집힌다.' : done ? '마지막 순위표.' : '아직 끝나지 않았다.') : '순위와 대회.',
        sub: E(info.summary || ''), link: link('home', '시즌 요약 보기'),
        art: L.length === 5 ? '<div class="kpod">' + mid(L).map(t => '<figure class="p' + t.pos + (t.mine ? ' me' : '') + '">' + crest(t.team, t.logo) + '<b>' + t.pos + '</b><figcaption>' + E(t.team) + '<small>' + N(t.points) + '점</small></figcaption></figure>').join('') + '</div>' : '',
        band,
        tiles: [from(8, '리그 순위표', done ? '최종 순위표' : '순위표', 'rank') || from(8, '최종 순위표', '', 'rank'), '<div class="kcol w4">' + from(12, '승점 경쟁') + from(12, '상대 순위별') + from(12, '작년과 비교') + '</div>', from(12, '승점 사다리', '', 'lad'), from(5, '대회별 성적'), from(7, '컵 대회 진행')]
      };
    }

    function players({ S, sq, by, rated, from, drop, me, done }) {
      const g = by('goals'), a = by('assists'), ap = sq.map(p => ({ p, v: (+p.goals || 0) + (+p.assists || 0) })).filter(x => x.v).sort((x, y) => y.v - x.v || y.p.goals - x.p.goals), mn = by('minutes')[0], ps = by('apps')[0];
      const yg = sq.filter(p => p.age > 0 && p.apps > 0).sort((x, y) => x.age - y.age)[0], top = g[0];
      const pod = (t, p, v, u, s) => p ? '<figure' + person(p) + '>' + face(p) + '<figcaption><span>' + t + '</span><b>' + nm(p) + '</b>' + big(v, u, 'g') + '<small>' + s + '</small></figcaption></figure>' : '';
      const band = top ? '<h2 class="kc-h">이름을 남긴 셋.</h2><div class="klineup">' + pod(first(g, 'goals'), top, top.goals, '골', N(top.apps) + '경기') + pod(first(a, 'assists'), a[0], a[0]?.assists, '도움', N(a[0]?.apps) + '경기') + pod('평점 1위', rated[0], N(+rated[0]?.rating, '', 2), '', posKo(rated[0]?.pos) + ' · ' + N(rated[0]?.apps) + '경기') + '</div>' : '';
      const m = Math.max(1, ...ap.map(x => x.v));
      const att = ap.slice(0, 8).map(x => '<div class="kap"' + person(x.p) + '>' + face(x.p) + '<span>' + nm(x.p) + '</span><i><u style="width:' + x.p.goals / m * 100 + '%"></u><u style="width:' + x.p.assists / m * 100 + '%"></u></i><small>' + x.p.goals + '골 ' + x.p.assists + '도움</small><b>' + x.v + '</b></div>').join('');
      let xi = '', shape = '';
      try {
        const B = bestXi(S), rows = xiLayout(B, s => s); shape = H.shapeOf(S, B);
        const n = rows.length; if (rows.flat().filter(x => x.it.best).length >= 9) xi = '<div class="kxi">' + rows.map((r, i) => r.map(x => x.it.best ? '<span' + person(x.it.best) + ' style="left:' + x.x + '%;top:' + (9 + i * 80 / Math.max(1, n - 1)) + '%">' + face(x.it.best) + '<b>' + E(lastName(x.it.best.name)) + '</b><small>' + N(+x.it.best.rating, '', 2) + '</small></span>' : '').join('')).join('') + '</div>';
      } catch (_) { }
      drop('공격 포인트', '올해의 선수', '선발 상위'); const sc = sq.filter(p => p.goals > 0), row = (t, p, v) => p ? '<div class="krow"' + person(p) + '>' + face(p) + '<div><b>' + nm(p) + '</b><small>' + t + '</small></div><div class="e"><b>' + v + '</b></div></div>' : '';
      return {
        head: top ? E(cleanName(top.name)) + '.<br>' + wrap(top.goals + '골' + (top.assists ? ' ' + top.assists + '도움.' : '.')) : '선수들의 시즌.', sub: sc.length + '명이 ' + sc.reduce((n, p) => n + p.goals, 0) + '골을 함께 만들었어요.', link: link('honours', '수상 기록 보기'),
        band,
        tiles: [tile(7, '골과 도움.', '진한 색이 골', att, 'att'), tile(5, '시즌 베스트 11', shape, xi, 'xi'),
          tile(4, '평점 상위 5명', '', rated.slice(0, 5).map((p, i) => row((i + 1) + '위 · ' + p.apps + '경기', p, N(+p.rating, '', 2))).join('')),
          tile(4, '가장 많이 뛴 선수', '', by('starts').slice(0, 3).map(p => row('선발 ' + p.starts + ' · 출전 ' + p.apps, p, N(p.minutes, '분'))).join('') + row('최다 출전', ps, N(ps?.apps, '경기')) + row('가장 어린 출전', yg, N(yg?.age, '세'))),
          from(4, '나이대별 출전'), from(12, '리그 부문별 1위', '리그에서 가장 앞선 이름.', 'tops'), from(6, '선수단 구성'), from(6, '시즌 중 합류')]
      };
    }

    function market({ S, sq, crest, from, drop, info }) {
      const m = S.market || {}, A = (m.arrivals || []).filter(a => a && a.player).sort((a, b) => (b.amount || 0) - (a.amount || 0)), D = (m.departures || []).filter(a => a && a.player);
      const fee = a => a.fee || (a.loan ? '임대' : a.free ? '자유 이적' : '—'), who = a => sq.find(p => p.name === a.player) || { id: a.id, name: a.player }, sum = L => L.reduce((n, a) => n + (+a.amount || 0), 0), paid = sum(A), got = sum(D);
      const net = info.stats[0]?.[1];
      const band = A.length ? '<h2 class="kc-h">새로 온 얼굴.</h2><div class="klineup sm">' + A.slice(0, 5).map(a => { const p = who(a); return '<figure' + (p.apps != null ? person(p) : '') + '>' + face(p) + '<figcaption><b>' + E(cleanName(a.player)) + '</b><small>' + E(a.club || '') + '에서</small>' + big(E(fee(a)), '', 'g') + '<small>' + (p.apps != null ? N(p.apps) + '경기 ' + N(p.goals) + '골 ' + N(p.assists) + '도움' : '&nbsp;') + '</small></figcaption></figure>'; }).join('') + '</div>' : '';
      const flow = paid + got > 0 || m.paid ? '<div class="kvs"><div>' + big(E(m.paid || '—')) + '<p>쓴 돈 · ' + A.length + '명 영입</p></div><div>' + big(E(m.received || '—'), '', 'dim') + '<p>번 돈 · ' + D.length + '명 방출</p></div></div>' + (paid + got > 0 ? '<div class="ksplit"><i style="flex:' + Math.max(1, paid) + '"></i><i style="flex:' + Math.max(1, got) + '"></i></div>' : '') : '';
      const w = m.budgetRaw > 0 && m.wagesRaw > 0 ? m.wagesRaw / m.budgetRaw : null, tb = m.transferBudgetStartRaw > 0 && ok(m.transferBudgetRaw) ? m.transferBudgetRaw / m.transferBudgetStartRaw : null;
      const rg = [w != null ? ['주급 예산 사용', w, Math.round(w * 100) + '%'] : null, tb != null ? ['남은 이적 예산', tb, Math.round(tb * 100) + '%'] : null].filter(Boolean);
      const bud = rg.length ? rings(rg) + (m.wages ? kv('주급 총액', E(String(m.wages).replace(/\s*p\/w/i, ''))) : '') + (m.wageLeft ? kv('주급 여유', E(m.wageLeft)) : '') + (m.transferBudget ? kv('이적 예산', E(m.transferBudget)) : '') : '';
      if (bud) drop('예산 현황');
      return {
        head: net && net !== '—' ? '순지출 ' + wrap(net + '.') + '<br>' + (A.length ? A.length + '명의 새 얼굴.' : /[1-9]/.test(net) ? '새 얼굴은 없었다.' : '지갑은 닫혀 있었다.') : '이적과 재정.', sub: A[0] && A[0].amount ? '가장 큰 영입은 ' + E(cleanName(A[0].player)) + '. ' + E(fee(A[0])) + '에 데려왔어요.' : E(info.summary || ''), link: link('players', '선수 기록 보기'),
        band, tiles: [tile(7, '들어오고 나간 돈.', '', flow + (from(12, '이적료 비교') || ''), 'nest'), tile(5, '예산 고리', '이번 시즌', bud), from(7, '영입 명세'), from(5, '방출 명세'), from(7, '주급과 평점', '몸값을 한 선수는.'), from(5, '선수별 주급', '', 'wage')]
      };
    }

    function honours({ S, sq, from, info, me, done, take }) {
      const a = S.achievements || {}, tier = k => { const x = new RegExp(k + '\\s*(\\d+)').exec(String(a.score || '')); return x ? +x[1] : 0; }, score = parseInt(a.score, 10);
      const won = (S.clubAwards || []).concat(S.awards || []).filter(x => x && x.winner && x.winner !== '—'), off = won.filter(x => (S.awards || []).includes(x)).length, prize = off ? off + '번의 공식 수상.' : '야고비가 뽑은 이름들.', who = n => sq.find(p => cleanName(p.name) === cleanName(n));
      const path = (S.careerSeasons || []).filter(t => t && t.season && t.club === S.club && t.season !== S.season).slice(-5).concat([{ season: S.season, division: S.division, position: me.pos > 0 ? me.pos + '위' : '', outcome: done ? '' : '진행 중', now: 1 }]);
      const W = won.map(x => ({ x, p: who(x.winner) }));
      const band = W.some(o => o.p) ? '<h2 class="kc-h">이름이 불린 순간.</h2><div class="klineup sm">' + W.filter(o => o.p).slice(0, 5).map(o => '<figure' + person(o.p) + '>' + face(o.p) + '<figcaption><span>' + E(o.x.name) + '</span><b>' + nm(o.p) + '</b><small>' + E(o.x.detail || '') + '</small></figcaption></figure>').join('') + '</div>' : '';
      const near = (a.near || []).filter(Boolean);
      const cup = (S.trophies || []).filter(t => t && (t.seasons || []).includes(S.season)).map(t => E(t.name));
      return {
        head: cup.length ? cup.slice(0, 2).join(', ') + '<br>' + wrap(cup.length > 2 ? '트로피 ' + cup.length + '개.' : '우승.') : ok(score) ? '업적 ' + wrap(score + '점.') + '<br>' + (won.length ? prize : '다음은 트로피다.') : won.length ? wrap(prize) : '수상과 기록.', sub: E(String(a.rank || info.summary || '').replace(/^(?:시즌|업적) 평가[:：]\s*/, '업적 평가 ')) + (ok(a.codexEarned) && a.codexTotal ? ' · 업적 도감 ' + a.codexTotal + '개 중 ' + a.codexEarned + '개를 모았어요.' : ''), link: link('players', '선수 기록 보기'),
        art: ok(score) ? '<div class="kmed">' + [['금', 'gold'], ['은', 'silver'], ['동', 'bronze']].map(([k, c]) => '<figure class="' + c + '"><b>' + tier(k) + '</b><figcaption>' + k + '</figcaption></figure>').join('') + '</div>' : '', band,
        tiles: [path.length > 1 ? tile(12, '여기까지 온 길.', S.club, '<div class="kpath">' + path.map(t => '<div class="' + (t.now ? 'now' : '') + (t.tone === 'gold' ? ' gold' : '') + '"><small>' + E(t.season) + '</small><b>' + E(t.position || '—') + '</b><span>' + E(t.division || '') + '</span><em>' + E(t.outcome || '') + '</em></div>').join('') + '</div>') : '',
          from(7, '시즌 업적'), near.length ? from(5, '곧 달성할 업적') : '', from(12, '리그 연속 기록', '흐름.', 'form'), from(7, '분야별 달성', '도감을 채워 가는 중.'), from(5, '경기 기록'), from(6, '수상 명단'), from(6, '구단의 발자취')]
      };
    }

    function club({ S, from, info, drop, done }) {
      const c = S.crowd || {}, f = S.fans || {}, cap = Math.max(+c.capacity || 0, +c.best || 0), pct = cap && ok(c.average) ? Math.round(c.average * 100 / cap) : null, dif = ok(c.average) && ok(c.expected) ? c.average - c.expected : null;
      const po = (f.posts || []).filter(Boolean);
      const band = po.length ? '<div class="kq"><p class="g">“' + E(po[0]) + '”</p>' + po.slice(1, 3).map(t => '<p>“' + E(t) + '”</p>').join('') + '<small>팬들의 한마디</small></div>' : '';
      const seats = Array.from({ length: 6 }, (_, r) => { const d = 'd="M' + (62 - r * 11) + ' ' + (150 - r * 24) + 'Q200 ' + (200 - r * 24) + ' ' + (338 + r * 11) + ' ' + (150 - r * 24) + '"', w = Math.round(Math.max(0, Math.min(1, pct * 6 / 100 - r)) * 100); return '<path class="o" ' + d + '/>' + (w ? '<path ' + d + ' pathLength="100" stroke-dasharray="' + w + ' 200"/>' : ''); }).join('');
      return {
        head: ok(c.average) ? '매 경기 ' + wrap(N(+c.average) + '명.') + '<br>' + (dif > 0 ? '예상보다 많이 왔다.' : pct >= 100 ? '빈자리가 없다.' : pct >= 90 ? '빈자리가 거의 없다.' : '함께한 사람들.') : '팬과 구단.', sub: E(f.text || info.summary || ''), link: '<button type="button" class="klink" data-da-detail>신문과 칼럼 전문 ›</button>',
        art: pct != null ? '<div class="kstand"><svg viewBox="0 0 400 200" aria-hidden="true">' + seats + '</svg><div>' + big(pct, '%') + '<span>' + (c.capacity ? '좌석 점유율' : '가장 많이 온 날 대비') + (dif ? ' · 예상보다 ' + N(Math.abs(Math.round(dif))) + '명 ' + (dif > 0 ? '많아요' : '적어요') : '') + '</span></div></div>' : '', band,
        tiles: [ok(f.mood) ? tile(4, '팬 온도', f.label || '', '<div class="kmood">' + big(N(f.mood), '점', 'g') + '<div class="kbarr"><i style="width:' + f.mood + '%"></i></div><p>' + (f.trends || []).map(t => '#' + E(t)).join(' ') + '</p></div>') : '',
          from(8, '홈 관중', '관중석 숫자.', 'crowd'), from(6, '이사회와 서포터'), from(6, '감독의 약속'), from(8, '선수단 분위기'), from(4, '팬 한마디'), from(12, '신문 헤드라인') || from(12, done && S.paper?.masthead || '시즌 신문')]
      };
    }

    function next({ S, T, me, st, crest, from, info, done, sq }) {
      const g = (S.next || []).filter(x => x?.opp && (!x.date || !S.gameDate || x.date >= S.gameDate)), g0 = g[0], o = T.find(t => t.team === g0?.opp) || {}, dd = g0?.date && S.gameDate ? Math.round((Date.parse(g0.date.slice(0, 10)) - Date.parse(S.gameDate.slice(0, 10))) / 864e5) : null;
      const m = (g0?.meetings || [])[0];
      const cmp = [['순위', me.pos, o.pos, '위'], ['승점', me.points, o.points, '점'], ['득점', me.gf, o.gf, '골'], ['실점', me.ga, o.ga, '골']].filter(a => ok(a[1]) && ok(a[2]));
      const band = g0 && cmp.length ? '<div class="kmatch"><div>' + crest(S.club, me.logo, 'xl') + '<b>' + E(S.club) + '</b></div><dl>' + cmp.map(a => '<div><dd class="' + ((a[0] === '순위' || a[0] === '실점' ? a[1] < a[2] : a[1] > a[2]) ? 'g' : '') + '">' + N(a[1]) + '</dd><dt>' + a[0] + '</dt><dd>' + N(a[2]) + '</dd></div>').join('') + (m ? '<p>지난 맞대결 ' + m.gf + '–' + m.ga + ' ' + (m.res === 'W' ? '승' : m.res === 'L' ? '패' : '무') + '</p>' : '') + '</dl><div>' + crest(g0.opp, g0.logo, 'xl') + '<b>' + E(g0.opp) + '</b></div></div>' : '';
      const inj = (S.injuries || []).filter(x => x && x.player && sq.some(p => cleanName(p.name) === cleanName(x.player)));
      return {
        head: g0 ? '다음은 ' + E(g0.opp) + '.<br>' + wrap(ok(dd) && dd >= 0 ? dd === 0 ? '오늘.' : dd === 1 ? '바로 내일.' : dd + '일 뒤.' : '준비는 끝났다.') : '다음 시즌.<br>' + wrap(done ? '이미 시작됐다.' : '미리 준비한다.'), sub: g0 ? E([day(g0.date), g0.home == null ? '' : g0.home ? '홈' : '원정', g0.comp].filter(Boolean).join(' · ')) + (st.remaining > 0 ? ' · 리그 ' + st.remaining + '경기가 남았어요.' : '') : E(info.summary || ''), link: link('table', '순위표 보기'), band,
        tiles: [from(7, '다가오는 경기', '남은 길.'), from(5, '남은 ', '경우의 수'), from(12, '계약 끝나는 해', '계약과 나이.'), 
          from(7, '계약 만료 일정'), '<div class="kcol w5">' + from(5, '다음 시즌 준비', '여름 전에 할 일.') + (inj.length ? tile(5, '부상', inj.length + '명', inj.map(x => { const p = sq.find(q => cleanName(q.name) === cleanName(x.player)); return '<div class="krow"' + person(p) + '>' + face(p) + '<div><b>' + nm(p) + '</b><small>' + E(x.what || '') + '</small></div><div class="e"><b>' + E(x.duration || '') + '</b></div></div>'; }).join('')) : '') + '</div>', from(6, '자라는 선수'), from(6, '세대교체'), from(6, '포지션별 인원'), from(6, '유소년 영입')]
      };
    }

    // ── what season reviews keep telling and the chapters above did not (jacob 12-23 "내용 좀더 있으면좋을듯"). Every number is counted
    //    from this season's own lists; a line without its data is simply not there.
    const jo = (w, a, b) => { const c = String(w).trim().slice(-1).charCodeAt(0) - 0xac00; return E(w) + (c >= 0 && c < 11172 && c % 28 ? a : b); };
    const ppg = L => L.reduce((n, g) => n + pts(g), 0) / L.length, mon = d => +String(d).slice(5, 7) + '월';
    const streak = (L, f) => { let b = { n: 0 }, s = 0; L.forEach((g, i) => { if (!f(g)) { s = i + 1; return; } if (i - s + 1 > b.n) b = { n: i - s + 1, a: L[s], z: g }; }); return b; };
    const say = (L, cls = '') => { L = L.filter(Boolean); return L.length ? '<section class="ksay ' + cls + '"><div>' + L.map(t => '<p>' + t + '</p>').join('') + '</div></section>' : ''; };
    const lead = (v, u, t, p, c = '') => '<div class="klead ' + c + '">' + big(v, u) + '<div><b>' + t + '</b>' + (p ? '<p>' + p + '</p>' : '') + '</div></div>';
    const group = (title, L) => { L = L.filter(Boolean); return L.length ? '<div class="kmore"><h2 data-r>' + title + '</h2><div class="kgrid">' + pack(L).join('') + '</div></div>' : ''; };
    const half = (S, G) => { const all = (S.status?.played || G.length) + Math.max(0, S.status?.remaining || 0), h = Math.round(all / 2), a = G.slice(0, h), b = G.slice(h); return b.length >= 5 ? [a, b] : null; };

    // the filed matches (goal minutes) that agree with this season's results; matches played without the app are never guessed
    function filed(S, G) {
      let L = []; try { L = H.matches(S) || []; } catch (_) { }
      const F = new Map(G.map(g => [g.d.slice(0, 10) + '|' + cleanName(g.o), g])), seen = new Set();
      return L.map(r => {
        if (!r || !r.date) return null; const h = r.mineHome != null ? !!r.mineHome : r.home === S.club, k = String(r.date).slice(0, 10) + '|' + cleanName(h ? r.away : r.home), g = F.get(k);
        if (!g || seen.has(k) || +(h ? r.hs : r.as) !== g.gf || +(h ? r.as : r.hs) !== g.ga) return null;
        const ev = (r.ev || []).filter(e => e && e.k === 'goal' && e.t != null).map(e => ({ t: +e.t, us: !!e.home === h, who: e.who || '', x: String(e.tx || '') })).sort((a, b) => a.t - b.t);
        if (ev.filter(e => e.us).length !== g.gf || ev.filter(e => !e.us).length !== g.ga) return null;
        seen.add(k); return { g, ev };
      }).filter(Boolean);
    }
    function clock(S, G) {
      const M = filed(S, G); if (M.length < 5) return {};
      const at = e => /^45/.test(e.x) ? 2 : Math.min(5, Math.max(0, Math.ceil(e.t / 15) - 1)), us = [0, 0, 0, 0, 0, 0], th = [0, 0, 0, 0, 0, 0];
      let first = [], back = 0, late = [];
      M.forEach(m => { let d = 0, low = 0; m.ev.forEach((e, i) => { (e.us ? us : th)[at(e)]++; if (!i && e.us) first.push(m.g); d += e.us ? 1 : -1; low = Math.min(low, d); if (e.us && e.t >= 85 && (d === 0 || d === 1)) { if (d === 1 && m.g.r === 'W' && m.g.gf - m.g.ga === 1 || d === 0 && m.g.r === 'D') late.push({ m, e }); } }); if (low < 0) back += pts(m.g); });
      const mx = Math.max(1, ...us, ...th), nu = us.reduce((a, b) => a + b, 0), pk = us.indexOf(Math.max(...us)), lb = ['1–15', '16–30', '31–45', '46–60', '61–75', '76–90'];
      const w = first.filter(g => g.r === 'W').length, note = M.length === G.length ? '리그 ' + G.length + '경기' : '득점 시간이 남아 있는 ' + M.length + '경기 기준';
      return {
        tile: tile(12, '골이 터진 시간.', note, '<div class="kclock">' + lb.map((l, i) => '<div class="' + (i === pk ? 'pk' : '') + '"><p><i style="height:' + us[i] / mx * 100 + '%"><b>' + us[i] + '</b></i><i style="height:' + th[i] / mx * 100 + '%"><b>' + th[i] + '</b></i></p><span>' + l + '분</span></div>').join('') + '</div><p class="kleg"><i></i>넣은 골<i></i>내준 골</p>', 'wide') +
          tile(12, '', '', '<div class="k3">' + (first.length ? lead(Math.round(100 * w / first.length), '%', '먼저 넣으면 이겼다', '선제골을 넣은 ' + first.length + '경기에서 ' + wdl(first)) : '') + lead(back, '점', '끌려가다 가져온 승점', back ? '먼저 뒤지고도 포기하지 않은 경기에서.' : '뒤집거나 따라잡은 경기가 아직 없어요.') + lead(late.length, '번', '85분 이후의 한 방', late.length ? E(late.slice(-1)[0].m.g.o) + '전 ' + late.slice(-1)[0].e.t + '분, ' + E(lastName(late.slice(-1)[0].e.who) || '우리 팀') + '.' : '승점을 바꾼 막판 골은 아직 없어요.') + '</div>', 'wide'),
        line: nu ? '우리 골은 ' + wrap(lb[pk] + '분') + '에 가장 많았다.' : ''
      };
    }

    // what went well and what did not, each against the league or against ourselves
    function verdict({ S, me, T, G }) {
      const A = [], add = (s, v, u, t, p, w) => A.push({ s, v, u, t, p, w }), n = T.length;
      const rank = (k, up) => T.every(t => ok(t[k])) && n >= 6 ? 1 + T.filter(t => up ? t[k] > me[k] : t[k] < me[k]).length : null;
      const rf = rank('gf', 1), ra = rank('ga', 0), z = r => ((n + 1) / 2 - r) / (n / 2);
      if (rf) add(z(rf), rf, '위', '리그 득점 순위', '경기당 ' + N(me.gf / me.played, '골', 2) + (rf <= n / 3 ? '. 상대가 가장 먼저 걱정할 숫자.' : rf > n * 2 / 3 ? '. 골이 모자랐다.' : '.'), '득점력');
      if (ra) add(z(ra), ra, '위', '리그 최소 실점 순위', '경기당 ' + N(me.ga / me.played, '골', 2) + (ra <= n / 3 ? '만 내줬다.' : '을 내줬다.'), '수비');
      if (G.length >= 10) {
        const h = half(S, G), one = G.filter(g => Math.abs(g.gf - g.ga) === 1), ow = one.filter(g => g.r === 'W').length, H1 = G.filter(g => g.h), A1 = G.filter(g => !g.h), z0 = G.filter(g => !g.gf).length, cs = G.filter(g => !g.ga).length;
        if (h) { const d = ppg(h[1]) - ppg(h[0]); add(d * 1.3, (d > 0 ? '+' : '−') + N(Math.abs(d), '', 2), '점', d >= 0 ? '갈수록 강해졌다' : '갈수록 힘이 빠졌다', '경기당 승점 전반기 ' + N(ppg(h[0]), '', 2) + ', 후반기 ' + N(ppg(h[1]), '', 2) + '.', '시즌 후반의 뒷심'); }
        if (one.length >= 5) add((ow / one.length - .45) * 2, ow, '승', '한 골 차 승부', one.length + '번 중에서. ' + wdl(one) + '.', '한 골 차 승부');
        if (H1.length >= 5 && A1.length >= 5) { const d = ppg(A1) - ppg(H1); add(d > -.15 ? .35 + d : d * .8, N(ppg(A1), '', 2), '점', d >= 0 ? '원정에서 더 강했다' : '원정 경기당 승점', '홈에서는 ' + N(ppg(H1), '점', 2) + '.', '원정 경기'); }
        add((.22 - z0 / G.length) * 3, z0, '경기', '골 없이 끝난 날', '리그 ' + G.length + '경기의 ' + Math.round(100 * z0 / G.length) + '%.', '골이 터지지 않는 날');
        add((cs / G.length - .28) * 3, cs, '경기', '실점 없이 끝낸 날', '리그 ' + G.length + '경기의 ' + Math.round(100 * cs / G.length) + '%.', '한 골도 내주지 않는 수비');
        const pos = {}; T.forEach(t => pos[t.team] = t.pos); const tp = G.filter(g => pos[g.o] <= 6), lo = G.filter(g => pos[g.o] > n / 2);
        if (tp.length >= 4) add((ppg(tp) - 1.2) * .8, N(ppg(tp), '', 2), '점', '상위 여섯 팀 상대 경기당 승점', wdl(tp) + '.', '강한 팀을 만나는 날');
        if (lo.length >= 6) add((ppg(lo) - 1.75) * .9, lo.reduce((q, g) => q + 3 - pts(g), 0), '점', '아래쪽 절반 팀에게 놓친 승점', wdl(lo) + '.', '아래쪽 팀에게 흘린 승점');
      }
      A.sort((a, b) => b.s - a.s);
      return { good: A.filter(a => a.s > .12).slice(0, 3), bad: A.filter(a => a.s < -.08).reverse().slice(0, 3) };
    }
    const leads = L => L.map(a => lead(a.v, a.u, a.t, a.p)).join('');

    // a row of wide cards moved by hand; no timer turns them
    function reel(title, L) {
      L = L.filter(Boolean); if (L.length < 3) return '';
      return '<section class="kreel" data-r><header><h2>' + title + '</h2></header><div class="kreel-t" tabindex="0" role="group" aria-label="' + title + '">' + L.map((c, i) => '<article class="' + (c.c || '') + '" data-i="' + i + '"><div><small>' + c.k + '</small><h3>' + c.t + '</h3><p>' + (c.p || '') + '</p></div>' + (c.a || '') + '</article>').join('') +
        '</div><nav><span>' + L.map((c, i) => '<button type="button" data-reel="' + i + '"' + (i ? '' : ' class="on"') + ' aria-label="' + (i + 1) + '번째 장면"></button>').join('') + '</span><button type="button" class="ar" data-reel="-" aria-label="이전 장면">‹</button><button type="button" class="ar" data-reel="+" aria-label="다음 장면">›</button></nav></section>';
    }
    // one black scene that stays while the numbers change with the scroll; without that, the same numbers stand side by side
    const pin = L => { L = L.filter(Boolean); return L.length > 2 ? '<section class="kpin" style="--n:' + L.length + '"><div>' + L.map((a, i) => '<div class="ks' + (i ? i === L.length - 1 ? ' z' : '' : ' a') + '" style="--i:' + i + ';--f:' + (88 / (.55 * String(a[0]).length + .3 + .36 * a[1].length)).toFixed(1) + '"><b class="g">' + a[0] + '<small>' + a[1] + '</small></b><p>' + a[2] + '</p></div>').join('') + '</div></section>' : ''; };

    function homeMore({ S, me, st, done, T, G, by, crest }) {
      if (G.length < 6) return {};
      const lg = {}; T.forEach(t => lg[t.team] = t); const art = g => '<div class="krs">' + crest(S.club, me.logo) + '<b>' + g.gf + '–' + g.ga + '</b>' + crest(g.o, lg[g.o]?.logo) + '</div>', at = g => day(g.d) + (g.h ? ' 홈' : ' 원정');
      const W = streak(G, g => g.r === 'W'), U = streak(G, g => g.r !== 'L'), L = streak(G, g => g.r !== 'W'), win = G.filter(g => g.r === 'W');
      const f = G[0], bigW = win.slice().sort((a, b) => b.gf - b.ga - a.gf + a.ga || b.gf - a.gf)[0], tall = win.filter(g => lg[g.o]?.pos < me.pos && g !== bigW).sort((a, b) => lg[a.o].pos - lg[b.o].pos || a.ga - a.gf - b.ga + b.gf)[0], wild = G.filter(g => g !== bigW && g !== tall).sort((a, b) => b.gf + b.ga - a.gf - a.ga)[0], cs = G.filter(g => !g.ga).length, top = by('goals')[0], last = G[G.length - 1];
      const run2 = (s, c) => '<div class="krun">' + G.slice(G.indexOf(s.a), G.indexOf(s.z) + 1).slice(-8).map(g => '<span>' + crest(g.o, lg[g.o]?.logo) + '<b>' + g.gf + '–' + g.ga + '</b></span>').join('') + '</div>';
      const span = s => mon(s.a.d) === mon(s.z.d) ? mon(s.a.d) : mon(s.a.d) + '에서 ' + mon(s.z.d) + '까지';
      const h = half(S, G), V = verdict({ S, me, T, G });
      const goals = [['이사회 목표', S.leagueObjective, me.pos > 0 ? (done ? '최종 ' : '지금 ') + me.pos + '위' : ''], ['전문가 예상', S.media > 0 ? S.media + '위' : '', me.pos > 0 && S.media > 0 ? me.pos < S.media ? S.media - me.pos + '계단 위' : me.pos > S.media ? me.pos - S.media + '계단 아래' : '예상 그대로' : '']]
        .concat((S.cupRuns || []).filter(c => c && c.name && c.objective).slice(0, 4).map(c => [c.name, c.objective, c.status === 'winner' ? '우승' : c.status === 'out' ? (c.outStage || '') + ' 탈락' : '진행 중'])).filter(a => a[1] && a[2]);
      const word = { W: '이겼다', D: '비겼다', L: '졌다' };
      return {
        pin: pin([[N(G.length), '경기', mon(f.d) + '의 첫 휘슬부터 ' + mon(last.d) + '까지.'], [N(me.gf), '골', top ? '가장 많이 넣은 이름은 ' + E(cleanName(top.name)) + '.' : '함께 만든 숫자.'], cs ? [N(cs), '번', '골문을 끝까지 잠근 날.'] : null, [N(win.length), '승', W.n > 2 ? '가장 길게는 ' + W.n + '경기를 내리 이겼다.' : '하나하나 쌓아 올렸다.']]),
        mid: reel('시즌 하이라이트.', [
          { k: at(f), t: '첫 경기.<br>' + jo(f.o, '을', '를') + ' 만나 ' + word[f.r] + '.', a: art(f), c: 'w' },
          W.n > 2 ? { k: span(W), t: W.n + '연승.<br>아무도 막지 못했다.', a: run2(W), c: 'club' } : null,
          tall ? { k: at(tall), t: lg[tall.o].pos + '위 ' + E(tall.o) + '.<br>그 팀을 잡았다.', a: art(tall), c: 'b' } : null,
          bigW ? { k: at(bigW), t: '가장 크게<br>웃은 날.', a: art(bigW), c: 'club' } : null,
          wild && wild.gf + wild.ga > 3 ? { k: at(wild), t: '한 경기에<br>' + (wild.gf + wild.ga) + '골.', a: art(wild), c: 'w' } : null,
          L.n > 2 ? { k: span(L), t: '승리가 없던<br>' + L.n + '경기.', a: run2(L), c: 'b' } : null]),
        say: say([jo(f.o, '과의', '와의') + ' 첫 경기에서 ' + word[f.r] + '.', W.n > 2 ? span(W) + ' <em class="g">' + W.n + '경기를 내리 이겼다.</em>' : '', L.n > 2 ? span(L) + ' ' + L.n + '경기 동안 승리가 없었다.' : '', U.n > W.n && U.n > 3 ? '그래도 ' + U.n + '경기를 지지 않고 버텼다.' : '', me.pos > 0 ? done ? '그렇게 ' + me.pos + '위로 시즌을 마쳤다.' : '그리고 지금, <em class="g">' + me.pos + '위에 서 있다.</em>' : '']),
        more: group('한 걸음 물러나 보면.', [
          h ? tile(7, '전반기와 후반기', '경기당 승점', '<div class="khalf">' + h.map((l, i) => '<div class="' + (ppg(l) >= ppg(h[1 - i]) ? 'up' : '') + '">' + big(N(ppg(l), '', 2), '') + '<i><u style="width:' + ppg(l) / 3 * 100 + '%"></u></i><p>' + (i ? '후반기 ' : '전반기 ') + l.length + '경기<br>' + wdl(l) + ' · ' + l.reduce((n, g) => n + g.gf, 0) + '득점 ' + l.reduce((n, g) => n + g.ga, 0) + '실점</p></div>').join('') + '</div>') : '',
          goals.length > 1 ? tile(5, '목표와 결과', done ? '시즌 종료' : '진행 중', goals.map(a => '<div class="kgoal"><span>' + E(a[0]) + '<b>' + E(a[1]) + '</b></span><b>' + E(a[2]) + '</b></div>').join('')) : '',
          V.good.length ? tile(6, '잘한 것.', '', leads(V.good), 'good') : '', V.bad.length ? tile(6, '아쉬운 것.', '', leads(V.bad), 'bad') : ''])
      };
    }

    function tableMore({ S, me, T, G, crest, done }) {
      const lg = {}; T.forEach(t => lg[t.team] = t);
      const P0 = (S.chart?.rounds || []).filter(r => r && r.round > 0 && r.pos > 0).map(r => r.pos), n = T.length || 20, cnt = {}; P0.forEach(p => cnt[p] = (cnt[p] || 0) + 1);
      const keys = Object.keys(cnt).map(Number).sort((a, b) => a - b), lo = keys[0], hi = keys[keys.length - 1], mx = Math.max(1, ...Object.values(cnt)), most = keys.filter(p => cnt[p] === mx);
      const stay = P0.length > 5 && hi - lo < 24 ? '<div class="kstay">' + Array.from({ length: hi - lo + 1 }, (_, i) => { const p = lo + i, v = cnt[p] || 0; return '<div class="' + (v === mx ? 'pk' : '') + '"><b>' + (v || '') + '</b><i style="--v:' + (v / mx).toFixed(3) + '"></i><span>' + p + '위</span></div>'; }).join('') + '</div>' : '';
      if (G.length < 6) return { more: stay ? group('순위의 뒷면.', [tile(12, '가장 오래 머문 자리.', P0.length + '라운드', stay)]) : '' };
      const O = {}; G.forEach(g => (O[g.o] = O[g.o] || []).push(g));
      const dbl = Object.keys(O).filter(o => O[o].length > 1 && O[o].every(g => g.r === 'W')), nev = Object.keys(O).filter(o => O[o].length > 1 && O[o].every(g => g.r !== 'W')), ord = L => L.sort((a, b) => (lg[a]?.pos || 99) - (lg[b]?.pos || 99));
      const crew = L => '<div class="kcrew">' + ord(L).slice(0, 10).map(o => '<figure>' + crest(o, lg[o]?.logo) + '<figcaption>' + E(o) + '<small>' + O[o].map(g => g.gf + '–' + g.ga).join(', ') + '</small></figcaption></figure>').join('') + '</div>';
      const one = G.filter(g => Math.abs(g.gf - g.ga) === 1), sc = {}; G.forEach(g => { const k = g.gf + '–' + g.ga; (sc[k] = sc[k] || []).push(g); });
      const SC = Object.keys(sc).sort((a, b) => sc[b].length - sc[a].length), Hm = G.filter(g => g.h), Aw = G.filter(g => !g.h);
      const RN = [['연승', streak(G, g => g.r === 'W')], ['무패', streak(G, g => g.r !== 'L')], ['홈 무패', streak(Hm, g => g.r !== 'L')], ['원정 무패', streak(Aw, g => g.r !== 'L')], ['연속 득점', streak(G, g => g.gf > 0)], ['연속 무실점', streak(G, g => !g.ga)]].filter(a => a[1].n > 1), rm = Math.max(1, ...RN.map(a => a[1].n));
      const w1 = one.filter(g => g.r === 'W').length, c = clock(S, G);
      return {
        say: say([one.length > 3 ? '한 골로 갈린 경기가 <em class="g">' + one.length + '번.</em>' : '', one.length > 3 ? w1 ? '그중 ' + w1 + '번을 이겼다.' : '아직 한 번도 이기지 못했다.' : '', dbl.length ? '두 번 만나 두 번 다 이긴 팀은 ' + dbl.length + '팀.' : '', c.line || '', P0.length > 5 && most[0] <= 6 ? '가장 오래 머문 자리는 <em class="g">' + most.join('위·') + '위였다.</em>' : '']),
        more: group('순위의 뒷면.', [
          stay ? tile(7, '가장 오래 머문 자리.', P0.length + '라운드 · 막대 위 숫자가 머문 라운드', stay) : '', RN.length > 2 ? tile(5, '가장 길었던 행진', '리그', RN.map(a => bar(a[0], a[1].n + '경기', a[1].n / rm)).join(''), 'runs') : '',
          c.tile || '',
          dbl.length ? tile(nev.length ? 6 : 12, '두 번 다 이긴 팀', dbl.length + '팀', crew(dbl)) : '', nev.length ? tile(dbl.length ? 6 : 12, '이기지 못한 팀', nev.length + '팀', crew(nev)) : '',
          SC.length > 3 ? tile(12, '가장 자주 나온 스코어.', '앞이 우리 득점', '<div class="ksc">' + SC.slice(0, 6).map(k => '<div class="r' + sc[k][0].r + '"><b>' + k + '</b><span>' + sc[k].length + '번</span></div>').join('') + '</div>') : ''])
      };
    }

    function playersMore({ S, sq, by, rated, me }) {
      const on = sq.filter(p => p.apps > 0), g = by('goals'), sum = g.reduce((n, p) => n + p.goals, 0), top = g[0]; if (on.length < 11) return {};
      const age = on.filter(p => p.age > 0).sort((a, b) => a.age - b.age), ys = g.filter(p => p.age > 0).sort((a, b) => a.age - b.age), tm = on.reduce((n, p) => n + (+p.minutes || 0), 0), u21 = on.filter(p => p.age > 0 && p.age <= 21), um = u21.reduce((n, p) => n + (+p.minutes || 0), 0);
      let M = null; try { M = H.merit(S); } catch (_) { } const R = (M?.ranked || []).filter(p => !p.loan), band = k => R.filter(p => p.grade[0] === k);
      const tiers = R.length > 6 ? '<div class="ktier">' + ['S', 'A', 'B', 'C', 'D', 'F'].map(k => [k, band(k)]).filter(a => a[1].length).map(([k, L]) => '<div class="t' + k + '"><b>' + k + '</b><p>' + L.map(p => { const q = M.live.get(p) || p; return '<span' + person(q) + '>' + face(q) + '<i>' + E(lastName(p.name)) + '</i></span>'; }).join('') + '</p></div>').join('') + '</div>' : '';
      const LN = [['골문', p => p.line === 0], ['수비', p => p.line === 1], ['중원', p => p.line > 1 && p.line < 5], ['공격', p => p.line === 5]].map(([t, f]) => [t, on.filter(f)]).filter(a => a[1].length);
      const lines = LN.length > 2 && on.every(p => ok(p.line)) ? '<div class="klines">' + LN.map(([t, L]) => {
        const r = L.filter(p => p.rating > 0), b = r.slice().sort((a, z) => (z.apps >= 10) - (a.apps >= 10) || (window.YG.byRate ? window.YG.byRate(a, z) : z.rating - a.rating))[0], tot = r.reduce((n, p) => n + (+p.minutes || 0), 0), av = tot ? r.reduce((n, p) => n + p.rating * (+p.minutes || 0), 0) / tot : null, gl = L.reduce((n, p) => n + (+p.goals || 0), 0); if (!b) return '';
        return '<div' + person(b) + '>' + face(b) + '<small>' + t + ' ' + L.length + '명</small><h4>' + (av >= 7.3 ? '빛난 시즌이었다.' : av >= 7.05 ? '믿고 맡겼다.' : av >= 6.8 ? '제 몫을 했다.' : '힘든 시즌이었다.') + '</h4><p>평균 평점 ' + N(av, '', 2) + (gl ? ' · ' + gl + '골' : '') + '<br>가장 돋보인 이름은 ' + nm(b) + '.</p></div>';
      }).join('') + '</div>' : '';
      const mvp = (S.extras?.mvp || []).filter(p => p && p.name && p.share > 0).slice(0, 5), mm = Math.max(1, ...mvp.map(p => p.share)), q = p => sq.find(x => cleanName(x.name) === cleanName(p.name)) || p;
      const Y = S.youth || {}, yp = (Y.players || []).filter(p => p && p.name && p.ovr > 0 && p.prev > 0 && p.ovr > p.prev).sort((a, b) => b.ovr - b.prev - a.ovr + a.prev).slice(0, 4);
      return {
        say: top && sum ? say([jo(cleanName(top.name), '이', '가') + ' 넣은 골, ' + top.goals + '골.', '모든 대회 팀 골의 <em class="g">' + Math.round(100 * (H.goalShare ? H.goalShare(S, top) : top.goals / sum)) + '%</em>였다.', '나머지는 ' + (g.length - 1) + '명이 나눠 넣었다.', um && tm && um / tm >= .08 ? '스물한 살 이하 ' + u21.length + '명이 전체 시간의 <em class="g">' + Math.round(100 * um / tm) + '%</em>를 뛰었다.' : '']) : '',
        more: group('모두의 시즌.', [
          tiers ? tile(12, '등급표.', '얼굴을 누르면 근거가 나와요', tiers, 'wide') : '', lines ? tile(12, '자리별 한 줄 평.', '출전 시간으로 가중한 평균 평점', lines, 'wide') : '',
          tile(mvp.length > 1 ? 7 : 12, '숫자로 보는 선수단', '모든 대회', '<div class="k2">' + lead(on.length, '명', '한 번이라도 뛴 선수', '') + lead(g.length, '명', '골 맛을 본 선수', '') + (ys[0] ? lead(ys[0].age, '세', '가장 어린 득점자', nm(ys[0])) + lead(ys[ys.length - 1].age, '세', '가장 나이 많은 득점자', nm(ys[ys.length - 1])) : '') + '</div>'),
          mvp.length > 1 ? tile(5, S.extras.mvpTitle || '시즌 MVP 경쟁', '', mvp.map(p => bar(E(cleanName(p.name)), p.share + '%', p.share / mm, 'f', face(q(p)))).join('')) : '',
          yp.length ? tile(12, '이번 시즌 자란 유망주.', Y.debuts ? '1군 데뷔 ' + Y.debuts + '명' : '', '<div class="kgrow">' + yp.map(p => '<div' + (pid(p) != null ? person(p) : '') + '><small>' + p.age + '세 ' + E(p.group || '') + '</small><b>' + E(cleanName(p.name)) + '</b><p>' + big(p.prev, '', 'dim') + '<i>→</i>' + big(p.ovr, '', 'g') + '</p></div>').join('') + '</div>') : ''])
      };
    }

    function marketMore({ S, sq, by, rated }) {
      const A = (S.market?.arrivals || []).filter(a => a && a.player), J = A.map(a => [a, sq.find(p => p.name === a.player || cleanName(p.name) === cleanName(a.player))]).filter(a => a[1] && a[1].apps > 0);
      const sum = (L, k) => L.reduce((n, p) => n + (+p[k] || 0), 0), P0 = J.map(a => a[1]), pc = k => { const t = sum(sq, k); return t ? Math.round(100 * sum(P0, k) / t) : null; }, gp = pc('goals'), mp = pc('minutes');
      const best = J.filter(a => a[1].apps >= 10).sort((a, b) => b[1].rating - a[1].rating)[0];
      const ST = (S.extras?.stocks || []).filter(x => x && x.name && x.buy && x.now && ok(x.change)).sort((a, b) => b.change - a.change).slice(0, 6), who = n => sq.find(p => cleanName(p.name) === cleanName(n));
      return {
        say: P0.length > 1 ? say(['새 얼굴 ' + P0.length + '명.', mp ? '전체 출전 시간의 <em class="g">' + mp + '%</em>를 뛰었다.' : '', gp ? '골은 <em class="g">' + gp + '%</em>를 책임졌다.' : '', best ? '평점이 가장 높은 새 얼굴은 ' + E(cleanName(best[1].name)) + '.' : '']) : '',
        more: group('값어치.', [
          P0.length > 1 ? tile(ST.length ? 7 : 12, '새 얼굴이 만든 몫', P0.length + '명 · 모든 대회', '<div class="kshare">' + [['출전 시간', 'minutes'], ['골', 'goals'], ['도움', 'assists']].map(([t, k]) => [t, pc(k), sum(P0, k)]).filter(a => a[1] != null).map(a => '<div>' + big(a[1], '%') + '<i><u style="width:' + a[1] + '%"></u></i><p>' + a[0] + '<br>' + N(a[2]) + (a[0] === '골' ? '골' : a[0] === '도움' ? '개' : '분') + '</p></div>').join('') + '</div>') : '',
          ST.length ? tile(P0.length > 1 ? 5 : 12, '데려온 뒤 바뀐 몸값', '', ST.map(x => { const p = who(x.name); return '<div class="krow"' + (p ? person(p) : '') + '>' + face(p || x) + '<div><b>' + E(cleanName(x.name)) + '</b><small>' + E(x.buy) + ' → ' + E(x.now) + '</small></div><div class="e"><b class="' + (x.change >= 0 ? 'up' : 'dn') + '">' + (x.change > 0 ? '+' : '−') + N(Math.abs(x.change)) + '%</b></div></div>'; }).join('')) : ''])
      };
    }

    function honoursMore({ S, me, done }) {
      const L = (S.seasonLines || []).filter(s => s && s.club === S.club && s.played > 0 && ok(s.points)), now = L.find(s => s.season === S.season); if (L.length < 2 || !now) return {};
      const p = s => s.points / s.played, R = L.slice().sort((a, b) => p(b) - p(a)), r = R.indexOf(now) + 1, mx = Math.max(...L.map(p)), t = k => L.reduce((n, s) => n + (+s[k] || 0), 0);
      const best = (k, up) => { const v = L.map(s => s[k] / s.played); return (up ? Math.max(...v) : Math.min(...v)) === now[k] / now.played; };
      return {
        say: say(['기록이 남은 ' + L.length + '시즌.', N(t('played')) + '경기에서 <em class="g">' + N(t('won')) + '번 이겼다.</em>', r === 1 ? '경기당 승점은 ' + (done ? '' : '지금까지 ') + '이번 시즌이 <em class="g">가장 높다.</em>' : '경기당 승점은 이번 시즌이 ' + r + '번째로 높다.']),
        more: group('지난 시즌들과 나란히.', [tile(12, '경기당 승점', '리그 · ' + S.club, '<div class="kyears">' + L.slice(-8).map(s => '<div class="' + (s === now ? 'now' : '') + '"><b>' + N(p(s), '', 2) + '</b><i style="--v:' + (p(s) / mx).toFixed(3) + '"></i><span>' + E(s.season) + '</span><small>' + E(s.division || '') + '<br>' + (s.pos ? s.pos + '위 · ' : '') + s.points + '점</small></div>').join('') + '</div>'),
          tile(12, '', '', '<div class="k3">' + lead(N(now.gf / now.played, '', 2), '골', '경기당 득점', best('gf', 1) ? '기록이 남은 시즌 가운데 가장 많다.' : '가장 많던 때는 ' + N(Math.max(...L.map(s => s.gf / s.played)), '골', 2) + '.') + lead(N(now.ga / now.played, '', 2), '골', '경기당 실점', best('ga', 0) ? '기록이 남은 시즌 가운데 가장 적다.' : '가장 적던 때는 ' + N(Math.min(...L.map(s => s.ga / s.played)), '골', 2) + '.') + lead(Math.round(100 * now.won / now.played), '%', '승률', best('won', 1) ? '기록이 남은 시즌 가운데 가장 높다.' : '가장 높던 때는 ' + Math.round(100 * Math.max(...L.map(s => s.won / s.played))) + '%.') + '</div>', 'wide')])
      };
    }

    function clubMore({ S }) {
      const c = S.crowd || {}, n = +c.homeGames || 0, all = n && c.average > 0 ? c.average * n : 0, x = S.extras || {}, M = x.manager, Y = x.style;
      const ax = o => (o.axes || []).filter(a => a && ok(a.value)).map(a => '<div class="kax"><span class="' + (a.rightWins ? '' : 'on') + '">' + E(a.left) + '</span><i><u style="left:' + Math.max(3, Math.min(97, a.value * 100)) + '%"></u></i><span class="' + (a.rightWins ? 'on' : '') + '">' + E(a.right) + '</span></div>').join('');
      const ty = (o, t, w) => o && o.name ? tile(w, t, o.code || '', '<div class="ktype"><h4>' + E(o.name) + '.</h4><p>' + E(o.text || '') + '</p>' + ax(o) + '</div>') : '';
      return {
        pin: all && n > 2 ? pin([[N(Math.round(all / 100) * 100), '명', '홈 ' + n + '경기에 모인 사람들. 평균 관중으로 셈한 숫자예요.'], [N(Math.round(c.average)), '명', '한 경기에 평균 이만큼.'], c.full > 0 ? [N(+c.full), '경기', '관중석이 거의 다 찬 날.'] : null, c.bestOpp && c.best ? [N(+c.best), '명', E(c.bestOpp) + '전. 가장 많이 온 날이었다.'] : null]) : '',
        more: group('우리다운 것.', [ty(Y, '우리의 축구', M && M.name ? 6 : 12), ty(M, '감독의 성격', Y && Y.name ? 6 : 12)])
      };
    }

    function nextMore({ S, me, T, G, done, st, sq }) {
      const V = verdict({ S, me, T, G }), L = (S.seasonLines || []).filter(s => s && s.club === S.club && !s.current && s.season !== S.season), p = L[L.length - 1], d = p && p.division === S.division && ok(p.points) && ok(me.points) ? p.points - me.points : null, yr = +String(S.gameDate || '').slice(0, 4), ends = yr ? sq.filter(q => q.contract && Date.parse(q.contract) - Date.parse(S.gameDate) < 370 * 864e5 && q.apps >= 10).length : 0;
      const old = sq.filter(q => q.age >= 31 && q.minutes > 0), om = sq.reduce((n, q) => n + (+q.minutes || 0), 0), op = om ? Math.round(100 * old.reduce((n, q) => n + +q.minutes, 0) / om) : 0;
      const todo = [ends ? { v: ends, u: '명', t: '1년 안에 끝나는 계약', p: '열 경기 넘게 뛴 선수만 센 숫자.' } : null, op >= 15 ? { v: op, u: '%', t: '서른한 살 이상이 뛴 시간', p: old.length + '명. 다음 주인을 찾을 때.' } : null].filter(Boolean), L3 = V.bad.concat(todo).slice(0, 3);
      return {
        say: say([!done && d > 0 && st.remaining * 3 >= d ? '지난 시즌 승점 ' + p.points + '점까지 <em class="g">' + d + '점.</em>' : d != null && d <= 0 ? '지난 시즌 승점 ' + p.points + '점은 <em class="g">이미 넘었다.</em>' : '', V.bad[0] ? '가장 먼저 손볼 곳은 ' + E(V.bad[0].w) + '.' : '', ends ? '자주 뛴 선수 ' + ends + '명의 계약이 1년 안에 끝난다.' : '']),
        more: L3.length ? group('다음 시즌 숙제.', [tile(12, '', '', '<div class="k3">' + leads(L3) + '</div>', 'wide')]) : ''
      };
    }
    const MORE = { home: homeMore, table: tableMore, players: playersMore, market: marketMore, honours: honoursMore, club: clubMore, next: nextMore };

    // reveal once per chapter: nothing moves for people who ask for less motion, or on a data refresh of the same page
    let io, ro;
    const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // a big number counts up once when its block arrives; the exact text is put back at the end
    function count(box) {
      const L = [...box.querySelectorAll('.kbig,.kst dt+dd')].slice(0, 6).map(e => { const n = e.firstChild, m = n?.nodeType === 3 && /^(\D*)([\d,]+(?:\.\d+)?)$/.exec(n.data); return m && { n, all: n.data, pre: m[1], to: +m[2].replace(/,/g, ''), d: (m[2].split('.')[1] || '').length, e }; }).filter(x => x && x.to > 0);
      if (!L.length) return; let t0; const T = 1100;
      const step = t => {
        t0 ??= t; const k = Math.min(1, (t - t0) / T), q = 1 - (1 - k) ** 4;
        L.forEach(x => { x.n.data = k < 1 ? x.pre + (x.to * q).toLocaleString('en-US', { minimumFractionDigits: x.d, maximumFractionDigits: x.d }) : x.all; });
        if (k < 1 && box.isConnected) requestAnimationFrame(step); else L.forEach(x => { x.n.data = x.all; });
      };
      requestAnimationFrame(step);
    }
    function reels(v) {
      ro?.disconnect(); const box = v.querySelector('.kreel'), t = box?.querySelector('.kreel-t'); if (!t) return;
      const C = [...t.children], D = [...box.querySelectorAll('nav span button')], on = i => D.forEach((d, j) => d.classList.toggle('on', i === j)); let at = 0;
      const go = i => { at = Math.max(0, Math.min(C.length - 1, i)); on(at); t.scrollTo({ left: C[at].offsetLeft - C[0].offsetLeft, behavior: still() ? 'auto' : 'smooth' }); };
      box.addEventListener('click', e => { const b = e.target.closest('[data-reel]'); if (!b) return; e.stopPropagation(); const k = b.dataset.reel; go(k === '+' ? at + 1 : k === '-' ? at - 1 : +k); });
      t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); go(at + (e.key === 'ArrowRight' ? 1 : -1)); } });
      if (typeof IntersectionObserver !== 'undefined') { ro = new IntersectionObserver(a => a.forEach(e => { if (e.isIntersecting) { at = +e.target.dataset.i; on(at); } }), { root: t, threshold: .75 }); C.forEach(c => ro.observe(c)); }
    }
    function run2(v, id) {
      const L = [...v.querySelectorAll('.kn [data-r]')]; io?.disconnect(); reels(v);
      if (typeof IntersectionObserver === 'undefined' || still()) return;
      // fresh data redraws the same chapter: what was already seen stays put, the rest still arrives as it is reached
      const again = v._knSeen === id, kn = v.querySelector('.kn');
      kn.classList.add('anim'); if (!again) { v._knSeen = id; v._knMax = 0; kn.classList.add('first'); }
      else { const end = Math.max(v._knMax || 0, scrollY + innerHeight); for (const e of L) { if (e.getBoundingClientRect().top + scrollY >= end) break; e.classList.add('in'); } }
      io = new IntersectionObserver(a => a.forEach(e => { if (e.isIntersecting) { if (!e.target.classList.contains('in')) { e.target.classList.add('in'); count(e.target); } io.unobserve(e.target); v._knMax = Math.max(v._knMax, scrollY + innerHeight); } }), { rootMargin: '0px 0px -6% 0px' });
      L.forEach(e => io.observe(e));
    }
    return { page, run: run2, css: CSS };
  };
  const CSS = `#view-review :is(.kn,.kn-nav){--da-bg:#fff;--da-card:#fff;--da-text:#1d1d1f;--da-dim:#6a6a6f;--da-edge:#d8d8dd;--da-gold:#0066cc;--da-win:#1a7f43;--da-loss:#c9302c;--da-tint:#e8f1fb;--da-soft:#f5f5f7;--da-size:17px;color-scheme:light}
body.da-open.kn-on{background:#fff!important;background-image:none!important}
body.da-open.kn-on :is(header.top,#v6rooms,#v6bar,aside.side,.v6bar,#rsubs,#v6news,#v6alerts,#v6how,.foot,.rail,.v6crumb){display:none!important}
/* 픽셀 타운: 자기 막대와 글씨체는 이 모양 안에서 비켜 준다 (seasongraph 와 같게) */
html body.da-open.kn-on :is(#pt,#pxStage){display:none!important}html.ypt200 body.v6.da-open.kn-on,html.ypt200 body.v6.da-open.kn-on :is(.layout,.content,#main,#view-review){padding:0!important;margin:0!important}
html.ypt200 body.v6.kn-on #view-review :is(.kn,.kn-nav,.kend) :is(button,a,select,th,h1,h2,h3,h4){font-family:YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif!important}
body.da-open.kn-on .layout,body.da-open.kn-on .content,body.da-open.kn-on #main{display:block!important;width:100%!important;max-width:none!important;margin:0!important;padding:0!important;background:#fff!important;border:0!important;min-height:100vh!important;overflow:visible!important}
body.da-open.kn-on .content::before,body.da-open.kn-on .content::after,body.da-open.kn-on::before,body.da-open.kn-on::after,body.da-open.kn-on #main::before,body.da-open.kn-on #main::after{display:none!important}
body.da-open.kn-on #view-review{display:block!important;padding:0!important;height:auto!important;background:#fff!important;overflow:visible!important}
.kn,.kn-nav{--ink:#1d1d1f;--sub:#6a6a6f;--t:#f5f5f7;--ln:#d8d8dd;--blue:#0066cc;--good:#1a7f43;--bad:#c9302c;--w:min(1680px,calc(100vw - 2*var(--g)));--g:clamp(24px,4vw,72px);--gap:clamp(14px,1.05vw,22px);--r:clamp(22px,1.6vw,32px);--ga:color-mix(in oklab,var(--club) 72%,#ff2d55);--gb:#d9480f;font-family:YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif;color:var(--ink);letter-spacing:-.014em;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;word-break:keep-all}
.kn{font-size:clamp(15px,.83vw,18px);line-height:1.42;background:#fff}
.kn *,.kn-nav *{box-sizing:border-box}.kn :is(h1,h2,h3,h4,p,ul,dl,dd,figure){margin:0;padding:0}.kn ul{list-style:none}
.kn small{font-size:inherit}.kn [data-pid],.kn [data-da-game],.kn [data-merit-id]{cursor:pointer}
#view-review .kn-nav{position:sticky;top:0;z-index:60;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:20px;height:60px;padding:0 var(--g);background:#ffffffd1;backdrop-filter:saturate(180%) blur(20px);border-bottom:1px solid #0000001a;font-size:15px}
.kn-nav>div:first-child{display:flex;gap:18px;align-items:center;white-space:nowrap}.kn-nav strong{font-size:19px;font-weight:650;letter-spacing:-.03em}
#view-review .kn-nav .ch{justify-content:center}@media(max-width:1760px){#view-review .kn-nav{grid-template-columns:auto 1fr;height:auto;padding-block:6px;row-gap:2px}.kn-nav .ch{grid-column:1/-1;grid-row:2;flex-wrap:wrap}.kn-nav>:last-child{justify-self:end}}
#view-review .kn-nav button{font:inherit;background:none;border:0;box-shadow:none;color:var(--ink);cursor:pointer;border-radius:99px;padding:7px 13px;min-height:0;white-space:nowrap}
#view-review .kn-nav .x{color:var(--blue);padding-left:0}.kn-nav .ch{display:flex}#view-review .kn-nav .ch button{color:#4a4a4f}#view-review .kn-nav .ch button:hover{color:var(--blue)}#view-review .kn-nav .ch .on{color:var(--ink);background:#0000000f;font-weight:650}
#view-review .kn-nav .da-tools{min-height:0;justify-content:flex-end;gap:4px}#view-review .kn-nav .da-heading{display:none}
#view-review .kn-nav .da-tools :is(summary,select){font:inherit;background:none;border:0;box-shadow:none;color:var(--ink);padding:7px 11px;min-height:0;border-radius:99px;letter-spacing:0}
#view-review .kn-nav .da-tools option{color:#1d1d1f;background:#fff}#view-review .kn-nav :is(.da-tools summary:hover,.da-tools select:hover,.da-look:hover){background:#0000000d;color:var(--ink)}
#view-review .kn-nav .da-share summary{background:var(--blue);color:#fff;font-weight:600;padding:7px 16px}#view-review .kn-nav .da-share summary:hover{background:#0056ad;color:#fff}
#view-review .kn-nav .da-tools details>div{border:0;border-radius:18px;padding:8px;background:#fff;box-shadow:0 12px 44px #0000002e,0 0 0 1px #0000000f}#view-review .kn-nav .da-tools details button{text-align:left;border-radius:11px;padding:10px 14px}
.kn .g{color:transparent;background:linear-gradient(95deg,var(--ga),var(--gb));-webkit-background-clip:text;background-clip:text;font-style:normal;padding-right:.04em}
.kh{text-align:center;padding:clamp(34px,3.6vw,76px) var(--g) 0;overflow:hidden}
.kh .kc.xl{margin:0 auto 20px}.kh-cup{display:block;height:clamp(150px,13vw,260px);width:auto;margin:-14px auto 14px;filter:drop-shadow(0 12px 18px #0003)}.kh-cup+.kc.xl{display:none}.kh-k{font-size:1.18em;font-weight:600;color:var(--sub)}
.kh h1{font-size:clamp(46px,6.1vw,132px);font-weight:700;letter-spacing:-.055em;line-height:1.08;margin:10px 0 18px;color:var(--ink)}
.kh-s{font-size:clamp(18px,1.36vw,29px);font-weight:500;color:var(--sub);letter-spacing:-.025em;max-width:42em;margin:0 auto!important}
.kh-a{display:flex;justify-content:center;align-items:center;gap:26px;margin-top:26px}
#view-review .kn button.kpill{font:inherit;font-weight:550;background:var(--blue);color:#fff;border:0;border-radius:99px;padding:12px 25px;cursor:pointer;min-height:0}#view-review .kn button.kpill:hover{background:#0056ad}
#view-review .kn button.klink{font:inherit;font-weight:500;background:none;border:0;color:var(--blue);padding:4px 0;cursor:pointer;min-height:0}#view-review .kn button.klink:hover{text-decoration:underline}
.kc{display:inline-grid;place-items:center;width:22px;height:22px;flex:none}.kc img{width:100%;height:100%;object-fit:contain}.kc.m{width:42px;height:42px}.kc.xl{display:grid;width:clamp(84px,6vw,132px);height:clamp(84px,6vw,132px)}.kc.xl img{filter:drop-shadow(0 16px 20px #00000026)}.kc:empty{display:none}
.kf{position:relative;display:inline-block;width:44px;height:44px;border-radius:50%;background:#e4e4e9;overflow:hidden;flex:none;text-align:center}.kf img{position:relative;z-index:1;width:100%;height:100%;object-fit:cover;object-position:50% 0;display:block}.kf i{position:absolute;inset:0;display:none;place-items:center;font-style:normal;font-weight:650;color:#55555a}.kf:not(:has(img)) i{display:grid}
.kcast{display:flex;justify-content:center;align-items:flex-end;margin-top:clamp(20px,2vw,40px)}.kcast figure{position:relative;width:clamp(120px,13.2vw,290px);margin:0 clamp(-30px,-1.5vw,-10px)!important;z-index:1}.kcast figure:nth-child(3){z-index:3;width:clamp(150px,16.4vw,350px)}.kcast figure:is(:nth-child(2),:nth-child(4)){z-index:2;width:clamp(134px,14.8vw,318px)}
.kcast .kf{width:100%;height:auto;aspect-ratio:1/.93;border-radius:0;background:none;-webkit-mask:linear-gradient(#000 76%,transparent 99%);mask:linear-gradient(#000 76%,transparent 99%)}.kcast .kf i{font-size:4em}
.kcast figcaption{font-weight:650;font-size:1.05em;padding-bottom:4px}.kcast small{display:block;color:var(--sub);font-weight:500}
/* no portrait: the initial sits on a soft disc, never alone on the page */
.kcast .kf:not(:has(img)),.kstar .kf:not(:has(img)),.klineup .kf:not(:has(img)){-webkit-mask:none;mask:none;border-radius:50%;aspect-ratio:1;background:#ececf0}.kcast .kf:not(:has(img)){width:78%;margin:0 auto 14px;display:block}.kstar .kf:not(:has(img)){width:36%;margin:0 28px 28px 0}.klineup .kf:not(:has(img)){width:58%;margin-bottom:22px;background:#3a3a3e}.klineup .kf:not(:has(img)) i{color:#c7c7cc;font-size:3.4em}.kstar .kf:not(:has(img)) i{font-size:2.8em}
.kst{display:flex;justify-content:center;margin:clamp(28px,2.6vw,54px) auto clamp(34px,3vw,64px)!important;width:var(--w)}.kst>div{flex:1;text-align:center;padding:0 12px;border-left:1px solid var(--ln);min-width:0}.kst>div:first-child{border:0}
.kst dt{color:var(--sub);font-weight:500}.kst dd{color:var(--sub);font-size:.94em}.kst dt+dd{font-size:clamp(25px,2.05vw,44px);font-weight:680;letter-spacing:-.045em;line-height:1.25;color:var(--ink);white-space:nowrap}.kst dt+dd small{font-size:.5em;margin-left:2px;letter-spacing:-.02em}
.kband{background:#000;color:#f5f5f7;--sub:#a1a1a6;--ga:color-mix(in oklab,var(--club) 38%,#ff6482);--gb:#ffb340;padding:clamp(44px,4.4vw,96px) var(--g);overflow:hidden}.kband>div{max-width:var(--w);margin:auto}
.kc-h{text-align:center;font-size:clamp(34px,3.5vw,76px);font-weight:700;letter-spacing:-.05em;line-height:1.1;margin-bottom:clamp(24px,2.4vw,50px)!important}
.kbig{display:inline-block;font-size:clamp(46px,3.7vw,80px);font-weight:700;letter-spacing:-.055em;line-height:1.06;white-space:nowrap}.kbig small{font-size:.42em;letter-spacing:-.02em;margin-left:3px;font-weight:650}.kbig.xl{font-size:clamp(110px,11.4vw,250px);line-height:.98}.kbig.dim{color:#717177}
.kduo{display:grid;grid-template-columns:1.15fr 1fr;gap:clamp(24px,4vw,90px);align-items:end}.kduo p{font-size:clamp(17px,1.2vw,25px);font-weight:500;color:var(--sub);letter-spacing:-.025em;line-height:1.42;margin-top:14px;max-width:26em}
.kduo dl>div{display:flex;justify-content:space-between;padding:clamp(9px,.68vw,15px) 0;border-top:1px solid #3a3a3e;font-size:clamp(16px,1.02vw,22px)}.kduo dt{color:var(--sub)}.kduo dd{font-weight:600}
.kline{position:relative;height:clamp(190px,17vw,370px);margin-top:clamp(28px,2.8vw,58px)}.kline svg{width:100%;height:100%;overflow:visible;display:block}.kline path{fill:none;vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-linejoin:round}.kline .l{stroke:#ff9f0a;stroke-width:4}.kline .t{stroke:#8a8a90;stroke-width:3;stroke-dasharray:1 9}.kline path[fill]{stroke:none}.kline .a{stop-color:#ff9f0a;stop-opacity:.36}.kline .b{stop-color:#ff375f;stop-opacity:0}
.kline path:first-of-type{fill:url(#kgp)}.kline.rank path:first-of-type{fill:url(#kgr)}
.kline span{position:absolute;width:0;height:0}.kline span::before{content:'';position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:#000;border:3px solid #ff9f0a}.kline .now::before{background:#ff9f0a;border-color:#fff}.kline span b{position:absolute;bottom:14px;left:0;transform:translateX(-50%);white-space:nowrap;font-weight:650;font-size:1.08em}.kline .now b{transform:translateX(-88%)}.kline .lo b{bottom:auto;top:12px;color:var(--sub)}
.kx{display:flex;justify-content:space-between;color:var(--sub);margin-top:12px}
.klineup{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:var(--gap)}.klineup{grid-template-columns:none}.klineup figure{border-radius:var(--r);background:linear-gradient(#2c2c2e,#161617);text-align:center;overflow:hidden;display:flex;flex-direction:column}
.klineup .kf{width:min(78%,310px);height:auto;aspect-ratio:1/.96;border-radius:0;background:none;margin:clamp(16px,1.6vw,34px) auto 0}.klineup .kf img{height:100%}.klineup .kf i{font-size:5em;color:#6a6a6f}.klineup figcaption{position:relative;z-index:2;background:#1c1c1e;flex:1;padding:clamp(16px,1.3vw,28px) 14px clamp(20px,1.6vw,34px)}
.klineup figcaption>*{display:block}.klineup figcaption>span{color:var(--sub);font-weight:500}.klineup figcaption>b:not(.kbig){font-size:clamp(18px,1.36vw,29px);font-weight:650;letter-spacing:-.035em}.klineup .kbig{margin:8px 0 6px}.klineup .kbig small{display:inline}.klineup figcaption>small{color:var(--sub)}.klineup.sm .kbig{font-size:clamp(26px,2vw,42px)}
.kgrid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:var(--gap);width:var(--w);margin:clamp(34px,3.4vw,76px) auto}.kcol{display:flex;flex-direction:column;gap:var(--gap)}.kcol>*{flex:1 0 auto}
.w4{grid-column:span 4}.w5{grid-column:span 5}.w6{grid-column:span 6}.w7{grid-column:span 7}.w8{grid-column:span 8}.w12{grid-column:span 12}
.kt{background:var(--t);border-radius:var(--r);padding:clamp(20px,1.7vw,36px);min-width:0;overflow:hidden;display:flex;flex-direction:column}.kt>header{display:flex;justify-content:space-between;align-items:baseline;gap:16px;margin-bottom:clamp(12px,1vw,22px)}.kn h3{font-size:clamp(20px,1.42vw,30px);font-weight:680;letter-spacing:-.04em;line-height:1.2;color:var(--ink)}.kt>header span{color:var(--sub);text-align:right;font-weight:450}.kb{flex:1;display:flex;flex-direction:column;justify-content:center;min-width:0}.kb:has(>table,>.krow,>.kkv:first-child){justify-content:flex-start}
.kkv{display:flex;justify-content:space-between;gap:14px;padding:.62em 0;border-top:1px solid var(--ln)}.kkv span{color:var(--sub)}.kkv b{font-weight:620;text-align:right}
.krow{display:flex;align-items:center;gap:15px;padding:.72em 0;border-top:1px solid var(--ln);width:100%}.krow:first-child{border:0}.krow>div{min-width:0}.krow b{font-weight:640;font-size:1.08em;display:block}.krow small{color:var(--sub);display:block}.krow .e{margin-left:auto;text-align:right;white-space:nowrap;flex:none}.krow:hover b{color:var(--blue)}
.kstar{display:flex;align-items:flex-end;justify-content:space-between;flex:1;margin:-6px calc(-1*clamp(20px,1.7vw,36px)) calc(-1*clamp(20px,1.7vw,36px)) 0}.kstar>div{align-self:center;padding-bottom:20px}.kstar>div>b:first-child{font-size:clamp(20px,1.42vw,30px);font-weight:680;letter-spacing:-.04em;line-height:1.15;display:block}.kstar p{color:var(--sub);margin:4px 0 12px}.kstar .kbig+p{margin:0}.kstar .kf{width:54%;height:auto;aspect-ratio:1;border-radius:0;background:none;margin-left:-8%}.kstar .kf i{font-size:4em}
.kring{display:flex;align-items:center;justify-content:center;gap:clamp(16px,1.8vw,40px)}.kring svg{width:min(52%,250px);flex:none;transform:rotate(-90deg)}.kring circle{fill:none;stroke-width:23}.kring .r0 circle{stroke:#0a84ff}.kring .r1 circle{stroke:#34c759}.kring .r2 circle{stroke:#ff9f0a}.kring li{margin:10px 0}.kring li span{color:var(--sub);display:block}.kring li b{font-size:1.4em;font-weight:680;letter-spacing:-.03em;color:#0066cc;white-space:nowrap}.kring li.r1 b{color:#1a7f43}.kring li.r2 b{color:#9a5b00}
.kvs{display:grid;grid-template-columns:1fr 1fr;gap:16px}.kvs p{color:var(--sub);margin-top:4px}.ksplit{display:flex;gap:5px;height:14px;margin:20px 0}.ksplit i{border-radius:9px;background:linear-gradient(90deg,var(--ga),var(--gb))}.ksplit i+i{background:#c9c9cf}
.kmini{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:10px;align-items:center;border-top:1px solid var(--ln);padding-top:16px}.kmini span:not(.kf){color:var(--sub);line-height:1.3;font-size:.94em}.kmini b{display:block;color:var(--ink);font-weight:620}
.kcal{display:grid;grid-template-columns:repeat(auto-fit,minmax(clamp(130px,8.3vw,190px),1fr));gap:20px clamp(14px,1.2vw,26px)}.kcal>div{border-top:2px solid var(--ink);padding-top:11px;display:flex;flex-direction:column}.kcal>div>b{font-size:1.25em;font-weight:680;letter-spacing:-.03em}.kcal p{display:flex;flex-wrap:wrap;gap:5px;margin:9px 0 11px!important;flex:1;align-content:flex-start}.kcal i{font-style:normal;font-weight:680;width:2.15em;height:2.15em;border-radius:.62em;display:grid;place-items:center;position:relative;background:#c9c9cf;color:#1d1d1f;font-size:.97em}.kcal i.W{background:#1d1d1f;color:#fff}.kcal i.L{background:#fff;color:#55555a;box-shadow:inset 0 0 0 1.5px #b5b5bb}.kcal u{display:none}.kcal span{font-weight:600}.kcal small{color:var(--sub)}
.clubbg{background:linear-gradient(150deg,color-mix(in oklab,var(--club) 88%,#000),color-mix(in oklab,var(--club) 55%,#000));color:#fff}.kscore{padding-bottom:clamp(12px,1.1vw,24px)}.kscore span{font-weight:550;opacity:.86}.kscore>b{display:block;font-size:clamp(60px,5vw,110px);font-weight:700;letter-spacing:-.055em;line-height:1.05}.kscore.loss>b{font-size:clamp(34px,2.4vw,52px)}.kscore p{opacity:.86}.kfx{display:flex;gap:10px;border-top:1px solid #ffffff40;padding-top:16px}.kfx span{flex:1;opacity:.94}.kfx b{display:block;font-size:1.9em;font-weight:680;letter-spacing:-.04em;line-height:1.15}
.ksides{display:grid;grid-template-columns:1fr 1fr;gap:clamp(20px,2.4vw,54px)}.kside h4{font-size:1.1em;font-weight:620;color:var(--sub)}.kside>p{color:var(--sub);margin-bottom:14px!important}
.kpod{display:flex;justify-content:center;align-items:flex-end;gap:clamp(12px,1.4vw,30px);margin:clamp(26px,2.4vw,50px) 0 10px}.kpod figure{width:clamp(110px,10vw,210px)}.kpod .kc{width:58%;height:auto;aspect-ratio:1}.kpod .p1 .kc{width:78%}.kpod .me .kc{width:92%;filter:drop-shadow(0 18px 20px #0000002e)}.kpod b{display:block;font-size:1.7em;font-weight:700;letter-spacing:-.04em;margin-top:10px}.kpod figcaption{color:var(--sub);font-weight:550}.kpod .me :is(b,figcaption){color:var(--ink)}.kpod small{display:block;font-weight:450}
.kap{display:grid;grid-template-columns:44px minmax(110px,1.1fr) 2.4fr auto 2em;gap:14px;align-items:center;padding:.36em 0}.kap>span:nth-child(2){font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kap i{display:flex;gap:3px;height:16px}.kap u{border-radius:6px;background:linear-gradient(90deg,var(--ga),var(--gb))}.kap u+u{background:#b9b9bf}.kap small{color:var(--sub);white-space:nowrap}.kap b{font-size:1.3em;font-weight:680;text-align:right}
.kxi{position:relative;height:clamp(420px,30vw,620px);margin:0 -6px}.kxi>span:not(.kf){position:absolute;transform:translate(-50%,-50%);text-align:center;line-height:1.2;white-space:nowrap}.kxi .kf{width:clamp(42px,3vw,62px);height:clamp(42px,3vw,62px);display:block;margin:0 auto 3px}.kxi b{font-weight:620;display:block;font-size:.96em}.kxi small{color:var(--sub)}
.kmed{display:flex;justify-content:center;gap:clamp(22px,3vw,64px);margin:clamp(28px,2.8vw,58px) 0 6px}.kmed b{display:grid;place-items:center;width:clamp(100px,9vw,190px);aspect-ratio:1;border-radius:50%;font-size:clamp(44px,4vw,86px);font-weight:700;letter-spacing:-.05em;color:#5b3c00;background:radial-gradient(circle at 32% 24%,#fff6d6,#f3cf6b 42%,#c88a13);box-shadow:0 20px 34px #00000024,inset 0 0 0 5px #ffffff66}.kmed .silver b{color:#3c3f45;background:radial-gradient(circle at 32% 24%,#fff,#d5d8de 45%,#9b9fa8)}.kmed .bronze b{color:#4a2510;background:radial-gradient(circle at 32% 24%,#ffe6d3,#d99a6c 45%,#9c5a2c)}.kmed figcaption{margin-top:14px;font-weight:600;color:var(--sub)}
.kpath{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:var(--gap)}.kpath>div{border-top:3px solid #c9c9cf;padding-top:14px}.kpath .gold{border-color:#d99a1c}.kpath .now{border-color:var(--blue)}.kpath>div>*{display:block}.kpath small,.kpath span{color:var(--sub)}.kpath b{font-size:clamp(40px,3.4vw,74px);font-weight:700;letter-spacing:-.055em;line-height:1.15}.kpath em{font-style:normal;font-weight:620;min-height:1.4em}.kpath .gold em{color:#8a5a00}.kpath .now em{color:var(--blue)}
.kq{text-align:center}.kq p{font-size:clamp(24px,2vw,42px);font-weight:600;letter-spacing:-.04em;color:var(--sub);margin-top:16px}.kq p.g{font-size:clamp(44px,5vw,108px);font-weight:700;letter-spacing:-.055em;line-height:1.15;color:transparent;margin:0}.kq small{display:block;margin-top:26px;color:var(--sub)}
.kstand{position:relative;width:clamp(420px,38vw,800px);margin:clamp(10px,1vw,20px) auto 0}.kstand svg{width:100%;display:block}.kstand path{fill:none;stroke:var(--club);stroke-width:14;stroke-linecap:round}.kstand path.o{stroke:#e4e4e9}.kstand path{position:relative}.kstand>div{margin-top:-6px;text-align:center}.kstand span{display:block;color:var(--sub);font-weight:550}
.kmood .kbarr{height:14px;border-radius:9px;background:#dedee3;margin:16px 0}.kbarr i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,var(--ga),var(--gb))}.kmood p{color:var(--sub)}
.kmatch{display:grid;grid-template-columns:1fr 1.25fr 1fr;align-items:center;text-align:center}.kmatch .kc.xl{width:clamp(120px,12vw,250px);height:clamp(120px,12vw,250px);margin:0 auto 18px}.kmatch>div>b{font-size:clamp(22px,1.9vw,40px);font-weight:680;letter-spacing:-.04em}.kmatch dl>div{display:grid;grid-template-columns:1fr 5em 1fr;align-items:baseline;padding:10px 0;border-top:1px solid #3a3a3e}.kmatch dl>div:first-child{border:0}.kmatch dd{font-size:clamp(28px,2.4vw,50px);font-weight:680;letter-spacing:-.045em}.kmatch dt{color:var(--sub)}.kmatch dl p{color:var(--sub);margin-top:14px}
.kspec{background:#fff;width:var(--w);margin:clamp(40px,4vw,90px) auto 0}.kspec>h2{font-size:clamp(34px,3.1vw,68px);font-weight:700;letter-spacing:-.05em;color:var(--ink);margin-bottom:clamp(18px,1.6vw,34px)}.ksp{display:grid;grid-template-columns:minmax(170px,.24fr) minmax(0,1fr);gap:clamp(20px,3vw,64px);border-top:1px solid var(--ln);padding:clamp(20px,1.8vw,38px) 0}.ksp.raw{display:block}.ksp header span{display:block;color:var(--sub);margin-top:5px}
.kend{background:var(--t);text-align:center;padding:clamp(44px,4.6vw,100px) var(--g);margin-top:clamp(40px,4vw,90px)}.kend p{color:var(--sub);font-size:1.18em;font-weight:600}#view-review .kend button{font:inherit;background:none;border:0;color:var(--ink);cursor:pointer}#view-review .kend .n{font-size:clamp(40px,4.7vw,100px);font-weight:700;letter-spacing:-.055em;line-height:1.15;display:block;margin:6px auto 20px}#view-review .kend .n:hover{color:var(--blue)}.kend div{display:flex;justify-content:center;gap:30px}
/* the finished panels of the ordinary look, in this look's clothes */
#view-review .kp{font-size:inherit;color:var(--ink);overflow:visible;max-height:none;padding:0;display:block}.kt.kp{display:flex!important;padding:clamp(20px,1.7vw,36px)!important;overflow:hidden!important}
#view-review .kp table{width:100%;border-collapse:collapse;background:none;border:0;font-size:1em;table-layout:auto}#view-review .kp thead,#view-review .kp thead tr,#view-review .kp tr{background:none!important}#view-review .kp th{position:static;background:none!important;color:var(--sub)!important;font-weight:500;font-size:.94em;text-align:right;padding:.4em .55em;border:0;white-space:nowrap}#view-review .kp td{border:0;border-top:1px solid var(--ln);padding:.52em .55em;text-align:right;height:auto;color:var(--ink);background:none!important;font-weight:450;line-height:1.35}#view-review .kp :is(th,td):first-child{text-align:left;padding-left:0}#view-review .kp :is(th,td):last-child{padding-right:0}
#view-review .kp th button{all:unset;cursor:pointer;color:inherit}#view-review .kp tr:hover td{color:var(--blue)}#view-review .kp .mine td{font-weight:680;background:#e8f1fb!important}#view-review .kp .mine td:first-child{border-radius:10px 0 0 10px;padding-left:10px}#view-review .kp .mine td:last-child{border-radius:0 10px 10px 0;padding-right:10px}
#view-review .kp .do-people :is(th,td):nth-child(2),#view-review .kp .do-fixtures :is(th,td):nth-child(2),#view-review .kp .do-rank :is(th,td):nth-child(2),#view-review .kp .do-deals :is(th,td):is(:nth-child(2),:nth-child(3)),#view-review .kp .da-squad :is(th,td):nth-child(2){text-align:left}
#view-review .kp :is(.do-gold,.do-text,.do-win,.do-loss,.do-dim,strong,b){font-weight:620;background:none}#view-review .kp :is(b,strong).do-gold{color:var(--ink)}#view-review .kp :is(b,strong).do-text{color:var(--ink)}#view-review .kp b.do-win{color:var(--good)}#view-review .kp b.do-loss{color:var(--bad)}#view-review .kp b.do-dim{color:var(--sub);font-weight:500}
#view-review .kp :is(.do-kv,.da-pair){display:flex;justify-content:space-between;align-items:center;gap:14px;padding:.62em 0;border:0;border-top:1px solid var(--ln);margin:0;background:none;color:var(--ink)}#view-review .kp :is(.do-kv,.da-pair)>span{color:var(--sub)}#view-review .kp>:first-child:is(.do-kv,.da-pair){border:0}
#view-review .kp .do-note{color:var(--sub);font-size:.94em;margin:12px 0 0;padding:0;border:0;background:none}#view-review .kp .do-lead{font-size:1.32em;font-weight:660;letter-spacing:-.03em;line-height:1.35;margin:0 0 12px;color:var(--ink);background:none;border:0;padding:0}#view-review .kp p{color:#3a3a3e;line-height:1.62;margin:0 0 10px}#view-review .kp .do-post{font-size:1.12em;font-weight:550;padding:.6em 0;border:0;border-top:1px solid var(--ln);background:none;color:var(--ink)}
#view-review .kp .do-game{display:flex;gap:14px;align-items:center;padding:.42em 0;color:var(--ink);background:none;border:0}#view-review .kp .do-game>span{color:var(--sub);min-width:3.4em}#view-review .kp .do-game>b{margin-left:auto}
#view-review .kp .do-bar{display:grid;grid-template-columns:minmax(6.5em,1.05fr) 2fr auto auto;gap:14px;align-items:center;padding:.5em 0;border:0;background:none;color:var(--ink)}#view-review .kp .do-bar>span{white-space:normal;overflow:visible;line-height:1.25}#view-review .kp .do-track{display:block;height:10px;border-radius:9px;background:#dedee3;overflow:hidden;min-width:40px;border:0}#view-review .kp .do-track>i{display:block;height:100%;border-radius:9px;background:#8a8a90}#view-review .kp .do-track>i.do-gold{background:linear-gradient(90deg,var(--ga),var(--gb))}#view-review .kp .do-track>i.do-win{background:#0a84ff}
#view-review .kp .dp-bar{display:grid;grid-template-columns:minmax(9em,1.3fr) 1.5fr auto;gap:14px;align-items:center;padding:.52em 0;color:var(--ink);margin:0}#view-review .kp .dp-bar>i{height:10px;border-radius:9px;background:#dedee3;overflow:hidden;display:block}#view-review .kp .dp-bar u{display:block;height:100%;border-radius:9px;background:#0a84ff}#view-review .kp .dp-bar.good u{background:#34c759}#view-review .kp .dp-bar.bad u{background:#ff453a}
#view-review .kp meter{accent-color:#0a84ff;flex:1;max-width:46%;height:12px}#view-review .kp button:is(.do-link,[data-rvpage]){background:none;border:0;color:var(--blue);padding:8px 14px 0 0;font-weight:500;min-height:0}
#view-review .kp .do-form b{display:inline-grid;place-items:center;width:1.55em;height:1.55em;border-radius:50%;font-size:.84em;margin-left:3px;background:#dedee3!important;color:#3a3a3e!important}#view-review .kp .do-form b.do-win{background:#1d1d1f!important;color:#fff!important}#view-review .kp .do-form b.do-loss{background:none!important;box-shadow:inset 0 0 0 1.5px #b5b5bb;color:#55555a!important}
.w3{grid-column:span 3}.w9{grid-column:span 9}.w10{grid-column:span 10}.w11{grid-column:span 11}
#view-review .kp :is(td,td *){font-size:inherit}#view-review .kp td:has(.kf,img):first-child{white-space:nowrap}#view-review .kp td button{all:unset;cursor:pointer}#view-review .kp :is(th,td).wd{text-align:left}#view-review .kp td small{color:var(--sub);font-weight:450}
#view-review .kp td img{display:inline-block;vertical-align:middle;width:1.7em;height:1.7em;object-fit:contain;margin:0 .55em 0 0;border-radius:0}#view-review .kp .da-roster td img{width:2em;height:2em;object-fit:cover;object-position:50% 0;border-radius:50%;background:#e4e4e9}#view-review .kp .da-roster td:first-child :is(.da-face,.da-who,span,b){display:inline-block;vertical-align:middle;margin:0}#view-review .kp .da-roster td:first-child>:first-child{margin-right:.5em}
#view-review .kp tr>td:first-child{border-left:0;box-shadow:none}#view-review .kp tr{outline:0;box-shadow:none}#view-review .kp tr::before{display:none}
.kc.xl{grid-template:100%/100%}.kc.xl img{min-width:0;min-height:0}
.kcal{grid-template-columns:repeat(auto-fit,minmax(clamp(112px,6vw,150px),1fr))}
.kap{min-height:3.3em}.kb:has(>.kap){justify-content:space-between}
.kt.nest .kt{padding:0!important;margin-top:28px;border-radius:0}
.kt.nest .kt h3{font-size:1.18em}
#view-review .kp .do-bar{grid-template-columns:minmax(0,1.1fr) 2fr minmax(3.4em,auto) minmax(2.6em,auto)}#view-review .kp .do-bar>b{text-align:right}#view-review .kp .dp-bar{grid-template-columns:max-content minmax(60px,1fr) 4.4em}.kb:has(>.dp-bar){display:block}#view-review .kp .dp-bar b{text-align:right}#view-review .kp .dp-bar>span{min-width:12.6em;color:var(--ink)}
#view-review .kp :is(.do-link,[data-rvpage]){display:block;text-align:left;margin:0;width:auto;align-self:flex-start;font-size:1em}
#view-review .kp .dp-scatter{height:clamp(320px,26vw,560px);flex:none;background:linear-gradient(20deg,#ff453a12,#fff0 40%,#34c75914);border-left:1px solid #c9c9cf;border-bottom:1px solid #c9c9cf;margin:0 0 14px 3.4em;width:auto;font-size:1em}#view-review .kp .dp-scatter :is(em,b){font-size:.94em}#view-review .kp .dp-scatter>em{left:-3.6em}#view-review .kp .dp-scatter span img{width:34px;height:34px}#view-review .kp .dp-scatter :is(.good,.bad) img{width:56px;height:56px}
#view-review .kp .dp-tops{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--gap)}#view-review .kp .dp-tops span{display:block;border:0;border-top:3px solid #c9c9cf;border-radius:0;background:none;padding:14px 0 0;position:relative;min-height:0}#view-review .kp .dp-tops .me{border-color:var(--blue)}#view-review .kp .dp-tops :is(small,b,em){display:block;font-size:1em;font-style:normal;color:var(--sub);margin:0;padding-right:4.6em;white-space:normal}#view-review .kp .dp-tops b{font-size:1.4em;font-weight:660;letter-spacing:-.035em;color:var(--ink);padding-right:3.3em}#view-review .kp .dp-tops img{position:absolute;right:0;top:14px;width:4em;height:4em;border-radius:50%;object-fit:cover;object-position:50% 0;background:#e4e4e9}
#view-review .kp .dp-form{display:flex;gap:4px;height:clamp(34px,2.8vw,58px);margin:4px 0 0}#view-review .kp .dp-form i{flex:1;height:100%;border-radius:7px;background:#ff453a;opacity:1;margin:0}#view-review .kp .dp-form .w{background:#1a7f43}#view-review .kp .dp-form .l{background:#c9302c;height:58%;align-self:flex-end}#view-review .kp .dp-form .d{background:#9a9aa0;height:78%;align-self:flex-end}
#view-review .kp .dp-facts{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:var(--gap);margin-top:26px;height:auto}#view-review .kp .dp-facts>*{display:block;text-align:left;border:0;background:none;padding:0;color:var(--sub);font-size:1em;line-height:1.3;height:auto;position:static}#view-review .kp .dp-facts b{display:block;width:auto;height:auto;border-radius:0;background:none;font-size:clamp(28px,2.3vw,50px);font-weight:690;letter-spacing:-.05em;color:var(--ink);line-height:1.2;position:static}
#view-review .kp .dp-cols{display:grid;grid-template-columns:1fr 1fr;gap:clamp(30px,3vw,70px);height:clamp(250px,17vw,360px);width:100%}#view-review .kp .dp-cols>div{display:flex;gap:clamp(8px,1vw,22px);align-items:flex-end;height:100%;width:100%;min-width:0;border:0;padding:0;background:none}#view-review .kp .dp-cols>div>div{flex:1;min-width:0;height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) 34px auto;justify-items:center;position:relative}#view-review .kp .dp-cols i{width:min(100%,74px);align-self:end;border-radius:12px;background:#0a84ff;grid-row:2;position:static}#view-review .kp .dp-cols>div:first-child i{background:#34c759}#view-review .kp .dp-cols .soon i{background:#ff453a!important}#view-review .kp .dp-cols b{grid-row:1;font-size:1.35em;font-weight:680;color:var(--ink);position:static;margin-bottom:6px}#view-review .kp .dp-cols span{grid-row:3;display:flex;position:static;justify-content:center;align-items:center;height:34px}#view-review .kp .dp-cols span img{width:28px;height:28px;border-radius:50%;margin:0 -4px;border:2px solid var(--t);background:#e4e4e9;object-fit:cover}#view-review .kp .dp-cols small{grid-row:4;font-size:.96em;color:var(--sub);white-space:nowrap;position:static}
#view-review .kp .dp-scatter{flex:1 0 clamp(320px,26vw,560px)}#view-review .kp .dp-scatter .good img{border-color:#d99a1c}#view-review .kp .dp-scatter .bad img{border-color:#c9302c}#view-review .kp .dp-scatter span b{position:absolute;top:calc(100% + 1px);left:50%;transform:translateX(-50%);text-shadow:0 0 4px #fff,0 0 4px #fff}
#view-review .kp .dp-ladder .me :is(b,small,em),#view-review .kp .dp-ladder .me{color:#fff}
#view-review .kn-nav select{field-sizing:content;width:auto}
#view-review .rv-exit{all:unset;position:fixed;left:clamp(20px,2vw,40px);top:20px;color:#0066cc;font-size:16px;font-weight:500;cursor:pointer;z-index:3}
#view-review .kp .dp-axis :is(b,small,span){font-size:1em}
.kspec .da-medals,.kspec>:not(h2,.ksp){font-size:1em;margin:0 0 14px;color:var(--ink);overflow:visible;height:auto;max-height:none;white-space:normal}
#view-review .kp .do-dim:not(b){font-size:1em;color:var(--sub)}#view-review .kspec .kp>p:last-child,#view-review .kp>.do-note{font-size:.94em}
@media(max-width:1900px){#view-review .kn-nav{grid-template-columns:auto 1fr auto}.kn-nav .ch{justify-content:center}.kn-nav strong{display:none}}@media(max-width:1500px){#view-review .kn-nav{gap:8px;padding:0 20px;font-size:14px}#view-review .kn-nav button{padding:6px 9px}#view-review .kn-nav .da-tools :is(summary,select){padding:6px 7px}}
@media(max-width:1180px){#view-review .kn-nav{grid-template-columns:auto 1fr;height:auto;padding-block:6px}.kn-nav .ch{grid-column:1/-1;grid-row:2;justify-content:center;flex-wrap:wrap}.kn .w4,.kn .w5,.kn .w6,.kn .w7,.kn .w8{grid-column:span 12}.kduo,.kmatch{gap:20px}.ksp{grid-template-columns:1fr;gap:10px}.kst{flex-wrap:wrap}.kst>div{flex:0 0 33%;border:0;margin-bottom:14px}}
.kn.anim [data-r]{opacity:0;transform:translateY(34px)}.kn.anim [data-r].in{opacity:1;transform:none;transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}
.kn.anim .kline .l{stroke-dasharray:1;stroke-dashoffset:1}.kn.anim .in .kline .l{stroke-dashoffset:0;transition:stroke-dashoffset 1.6s cubic-bezier(.4,0,.2,1) .15s}.kn.first .kh>*{animation:knup .8s cubic-bezier(.2,.7,.2,1) both}.kn.first .kh h1{animation-delay:.07s}.kn.first .kh-s{animation-delay:.14s}.kn.first .kh-a{animation-delay:.2s}@keyframes knup{from{opacity:0;transform:translateY(24px)}}
#view-review .rv-wait{padding:30vh 0;text-align:center;color:#6a6a6f}
.rv-looks{max-width:2080px;min-height:100vh;display:flex;flex-direction:column;justify-content:center;margin:auto;padding:clamp(28px,4.6vh,80px) clamp(24px,4vw,72px) 40px;text-align:center;color:#1d1d1f;letter-spacing:-.014em;font-family:YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif;word-break:keep-all}
.rv-looks header h1{font-size:clamp(34px,3.4vw,72px);font-weight:700;letter-spacing:-.05em;line-height:1.15;margin:0;color:#1d1d1f}.rv-looks header p{font-size:clamp(16px,1.15vw,24px);color:#6a6a6f;font-weight:500;margin:10px 0 clamp(24px,3.6vh,52px)}
.rv-looks>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:clamp(20px,2.2vw,48px);align-items:start}
@media(min-width:1440px){#view-review .rv-looks>div{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(24px,3.4vh,52px) clamp(16px,2vw,40px)}.rv-one{width:calc((100% - 4*clamp(16px,2vw,40px))/5 - .5px)}}
.rv-one>p{font-size:clamp(14px,.92vw,18px);font-weight:600;color:#1d1d1f;margin:9px 0 0}.rv-one>div{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:9px}
#view-review .rv-looks button{all:unset;box-sizing:border-box;cursor:pointer;display:block;text-align:center;border-radius:28px}#view-review .rv-looks button:focus-visible{outline:4px solid #0a84ff;outline-offset:8px}
.rv-shot{display:block;position:relative;overflow:hidden;border-radius:22px;box-shadow:0 0 0 1px #00000014,0 24px 60px #00000024;background:#fff;transition:transform .45s cubic-bezier(.2,.7,.2,1),box-shadow .45s;contain:strict;width:100%}
#view-review .rv-looks button:hover .rv-shot{transform:translateY(-6px) scale(1.012);box-shadow:0 0 0 3px #0a84ff,0 34px 80px #00000033}
.rv-shot>span{display:flex;flex-direction:column;position:absolute;left:0;top:0;transform-origin:0 0;text-align:left;pointer-events:none;overflow:hidden}
.rv-shot.now,.rv-shot.now>span{background:var(--da-bg);color:var(--da-text)}.rv-shot.now>span{padding:26px}
.rv-looks button>b{display:block;font-size:clamp(21px,1.6vw,34px);font-weight:680;letter-spacing:-.04em;margin-top:clamp(16px,2.2vh,30px)}.rv-looks button>b i{font-style:normal;font-size:.5em;font-weight:600;letter-spacing:-.01em;color:#0066cc;background:#e8f1fb;border-radius:99px;padding:.35em .85em;margin-left:.7em;vertical-align:middle}.rv-looks button>small{font-size:clamp(15px,1vw,20px);color:#6a6a6f;display:block;margin-top:4px;text-wrap:balance}.rv-looks button>em{font-style:normal;font-size:clamp(14px,.92vw,18px);font-weight:700;color:#1d1d1f;display:block;margin-top:5px}#view-review .rv-one>div button{border-radius:99px;display:flex;align-items:center;gap:7px;padding:5px 12px 5px 8px;font-size:clamp(14px,.88vw,17px);font-weight:600;color:#1d1d1f;background:#f0f0f3}.rv-one>div i{width:16px;height:16px;border-radius:50%;box-shadow:0 0 0 1px #0000002e}#view-review .rv-one>div button:hover{background:#e2e2e8}#view-review .rv-one>div [aria-current]{background:#1d1d1f;color:#fff}.rv-tip{color:#6a6a6f;font-size:clamp(14px,.85vw,17px);margin:clamp(20px,3.4vh,44px) 0 0}
/* ── scenes: one thought a screen. Everything moves on transform and opacity only, tied to the scroll by the browser itself */
.kpin{background:#000;color:#f5f5f7;--sub:#a1a1a6;--ga:color-mix(in oklab,var(--club) 38%,#ff6482);--gb:#ffb340}.kpin>div{display:grid;grid-template-columns:repeat(var(--n),1fr);padding:clamp(50px,5vw,110px) var(--g);text-align:center}
.kpin .ks b{display:inline-block;font-size:min(7vw,calc(var(--f)*.86vw/var(--n)));font-weight:700;letter-spacing:-.06em;line-height:1;white-space:nowrap}.kpin .ks b small{font-size:.36em;letter-spacing:-.03em;margin-left:.1em}.kpin .ks p{color:var(--sub);font-size:clamp(17px,1.2vw,25px);font-weight:500;margin-top:14px;padding:0 10px}
.ksay{padding:clamp(80px,11vw,250px) var(--g)}.ksay>div{max-width:min(1680px,var(--w));margin:auto}.ksay p{font-size:clamp(36px,4.7vw,104px);font-weight:700;letter-spacing:-.055em;line-height:1.24;text-wrap:balance}.ksay em{font-style:normal}
.kmore,.kspec{content-visibility:auto;contain-intrinsic-size:auto 1700px}
.kmore{background:var(--t);padding:clamp(60px,6.4vw,140px) 0 clamp(30px,3vw,60px)}.kmore>h2{font-size:clamp(38px,4.3vw,94px);font-weight:700;letter-spacing:-.055em;line-height:1.1;width:var(--w);margin:0 auto;color:var(--ink)}.kmore .kt{background:#fff}.kmore .kgrid{margin-top:clamp(26px,2.6vw,56px)}.kmore+.kspec{margin-top:clamp(60px,6vw,130px)}
.kreel{padding:clamp(54px,5.6vw,120px) 0 clamp(10px,1vw,20px);overflow:hidden}.kreel h2{font-size:clamp(38px,4.3vw,94px);font-weight:700;letter-spacing:-.055em;line-height:1.1;width:var(--w);margin:0 auto clamp(26px,2.6vw,56px)}
.kreel-t{--e:calc((100vw - var(--w))/2);display:flex;gap:var(--gap);overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:0 var(--e);padding:0 var(--e);scrollbar-width:none;outline-offset:-4px}.kreel-t::-webkit-scrollbar{display:none}
.kreel article{flex:none;width:min(1240px,72vw);height:clamp(340px,29vw,620px);border-radius:var(--r);scroll-snap-align:start;background:var(--t);color:var(--ink);display:grid;grid-template-columns:.92fr 1fr;align-items:center;gap:20px;padding:clamp(26px,3vw,64px);overflow:hidden}.kreel article>div:first-child{align-self:start}
.kreel article small{color:var(--sub);font-size:1.1em;font-weight:600}.kreel article h3{font-size:clamp(30px,3vw,64px);font-weight:700;letter-spacing:-.055em;line-height:1.14;margin-top:10px;color:inherit}
.kreel .b{background:#000;color:#f5f5f7;--sub:#a1a1a6}.kreel .club{background:linear-gradient(150deg,color-mix(in oklab,var(--club) 88%,#000),color-mix(in oklab,var(--club) 55%,#000));color:#fff;--sub:#ffffffd9}
.krs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;justify-items:center;gap:clamp(12px,1.4vw,30px)}.krs .kc{width:clamp(76px,8vw,170px);height:clamp(76px,8vw,170px)}.krs b{font-size:clamp(56px,6vw,128px);font-weight:700;letter-spacing:-.06em;white-space:nowrap}
.krun{display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(14px,1.6vw,34px) 10px;justify-items:center}.krun span:not(.kc){text-align:center}.krun .kc{width:clamp(50px,4.8vw,104px);height:clamp(50px,4.8vw,104px);display:grid;margin:0 auto 8px}.krun b{font-size:clamp(18px,1.5vw,32px);font-weight:680;letter-spacing:-.04em}
.kreel nav{width:var(--w);margin:clamp(16px,1.4vw,28px) auto 0;display:flex;align-items:center;gap:12px}.kreel nav span{display:flex;align-items:center;margin-right:auto;background:var(--t);border-radius:99px;padding:6px 10px}
#view-review .kreel nav button{all:unset;cursor:pointer;box-sizing:border-box}#view-review .kreel nav span button{width:26px;height:28px;display:grid;place-items:center}.kreel nav span button::before{content:'';width:9px;height:9px;border-radius:9px;background:#8a8a90;transition:width .35s,background .35s}#view-review .kreel nav span button.on{width:52px}.kreel nav span button.on::before{width:40px;background:var(--ink)}
#view-review .kreel nav .ar{width:44px;height:44px;border-radius:50%;background:var(--t);color:#4a4a4f;text-align:center;font-size:26px;line-height:40px}#view-review .kreel nav .ar:hover{background:#e4e4e9}#view-review .kreel nav button:focus-visible,.kreel-t:focus-visible{outline:3px solid #0a84ff}
.klead{display:grid;grid-template-columns:minmax(2.6em,auto) 1fr;gap:clamp(14px,1.4vw,30px);align-items:center;padding:clamp(12px,1vw,22px) 0;border-top:1px solid var(--ln)}.klead:first-child{border:0}.klead>.kbig{font-size:clamp(44px,3.5vw,76px);min-width:2.35em}.klead b:not(.kbig){font-size:clamp(18px,1.2vw,25px);font-weight:660;letter-spacing:-.035em}.klead p{color:var(--sub);margin-top:2px}
.good .kbig,.up>.kbig{color:var(--good)}.bad .kbig{color:var(--bad)}

.kmore .kb{justify-content:flex-start}.klead:only-child{display:block;padding-top:0}.klead:only-child>.kbig{font-size:clamp(76px,7.4vw,160px);margin-bottom:14px}.klead:only-child b:not(.kbig){font-size:1.7em}.klead:only-child p{font-size:1.2em}
.k3{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:clamp(24px,3vw,64px)}.k3{grid-template-columns:none}.k3 .klead{display:block;border:0;border-left:1px solid var(--ln);padding:0 0 0 clamp(20px,2vw,44px)}.k3 .klead:first-child{border:0;padding-left:0}.k3 .klead>.kbig{font-size:clamp(56px,5.4vw,116px);margin-bottom:10px}
.k2{display:grid;grid-template-columns:1fr 1fr;gap:clamp(16px,1.6vw,34px) clamp(20px,2.4vw,50px);flex:1;align-content:center}.k2 .klead{display:block;border:0;border-top:1px solid var(--ln);padding:clamp(12px,1vw,22px) 0 0}
.khalf{display:grid;grid-template-columns:1fr 1fr;gap:clamp(24px,3vw,64px);flex:1;align-content:center}.khalf .kbig{font-size:clamp(64px,6.6vw,142px)}.khalf i,.kshare i{display:block;height:14px;border-radius:9px;background:#dedee3;margin:16px 0;overflow:hidden}.khalf u,.kshare u{display:block;height:100%;border-radius:9px;background:#b9b9bf}.khalf .up u,.kshare u{background:linear-gradient(90deg,var(--ga),var(--gb))}.khalf p,.kshare p{color:var(--sub)}
.kshare{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(20px,2.4vw,50px);flex:1;align-content:center}.kshare .kbig{font-size:clamp(50px,4.8vw,104px)}
.kgoal{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:.8em 0;border-top:1px solid var(--ln)}.kgoal:first-child{border:0}.kgoal span{color:var(--sub)}.kgoal span b{display:block;color:var(--ink);font-weight:620;font-size:1.08em}.kgoal>b{font-weight:660;font-size:1.15em;text-align:right}
.kstay{display:flex;align-items:flex-end;gap:clamp(5px,.5vw,12px);height:clamp(240px,17vw,380px);flex:1}.kstay>div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;text-align:center;min-width:0}.kstay i{display:block;border-radius:9px 9px 4px 4px;background:#c9c9cf;margin:6px 0 9px;min-height:3px;height:calc((100% - 5em)*var(--v))}.kstay .pk i{background:linear-gradient(var(--ga),var(--gb))}.kstay span{color:var(--sub);white-space:nowrap}.kstay .pk :is(b,span){font-weight:700;color:var(--ink)}.kstay .pk b{font-size:1.7em;letter-spacing:-.04em}
.runs .kb,.kt .kb:has(>.kbar){display:flex;flex-direction:column;justify-content:space-around}.kbar{display:grid;grid-template-columns:minmax(5.4em,auto) 1fr 3.6em;gap:14px;align-items:center;padding:.5em 0}.kbar.f{grid-template-columns:44px minmax(6em,1fr) 1.3fr 3em}.kbar>i{height:14px;border-radius:9px;background:#ececf0;overflow:hidden}.kbar u{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,var(--ga),var(--gb))}.kbar>b{text-align:right;font-weight:660;white-space:nowrap}
.kcrew{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(104px,7.4vw,164px),1fr));gap:clamp(18px,1.6vw,34px) 10px}.kcrew figure{text-align:center}.kcrew .kc{display:grid;width:clamp(54px,4vw,86px);height:clamp(54px,4vw,86px);margin:0 auto 10px}.kcrew figcaption{font-weight:620;line-height:1.3}.kcrew small{display:block;color:var(--sub);font-weight:500}
.ksc{display:grid;grid-template-columns:repeat(6,1fr);gap:var(--gap)}.ksc>div{border-top:3px solid #b9b9bf;padding-top:14px}.ksc .rW{border-color:#1a7f43}.ksc .rL{border-color:#d33}.ksc b{display:block;font-size:clamp(44px,4.2vw,92px);font-weight:700;letter-spacing:-.06em;line-height:1.1}.ksc span{color:var(--sub);font-weight:550}
.kclock{display:grid;grid-template-columns:repeat(6,1fr);gap:clamp(10px,1.4vw,30px)}.kclock p{display:flex;justify-content:center;align-items:flex-end;gap:6px;height:clamp(180px,15vw,330px);padding-top:2em}.kclock i{position:relative;flex:0 1 clamp(30px,3.4vw,74px);background:#c9c9cf;border-radius:10px 10px 4px 4px;min-height:4px;font-style:normal}.kclock i:first-child{background:linear-gradient(var(--ga),var(--gb))}.kclock i b{position:absolute;bottom:calc(100% + 3px);left:0;right:0;text-align:center;font-weight:660;font-size:1.15em}.kclock span{display:block;text-align:center;margin-top:10px;color:var(--sub)}.kclock .pk span{color:var(--ink);font-weight:680}
.kleg{color:var(--sub);margin-top:14px!important;display:flex;align-items:center;gap:8px}.kleg i{width:12px;height:12px;border-radius:4px;background:linear-gradient(var(--ga),var(--gb))}.kleg i+i{background:#c9c9cf;margin-left:12px}
.ktier>div{display:grid;grid-template-columns:clamp(74px,6vw,130px) 1fr;gap:clamp(16px,1.8vw,38px);align-items:center;border-top:1px solid var(--ln);padding:clamp(12px,1vw,22px) 0}.ktier>div:first-child{border:0}.ktier>div>b{font-size:clamp(50px,4.4vw,96px);font-weight:700;letter-spacing:-.05em;line-height:1;text-align:center}.ktier .tS>b{color:transparent;background:linear-gradient(95deg,var(--ga),var(--gb));-webkit-background-clip:text;background-clip:text}.ktier .tC>b,.ktier .tD>b,.ktier .tF>b{color:#717177}.ktier p{display:flex;flex-wrap:wrap;gap:12px clamp(12px,1.2vw,26px)}.ktier p>span{width:clamp(74px,5.4vw,116px);text-align:center}.ktier .kf{width:clamp(56px,4.2vw,92px);height:clamp(56px,4.2vw,92px);background:#ececf0}.ktier p i{font-style:normal}.ktier p>span>i{display:block;font-weight:600;margin-top:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.klines{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:clamp(20px,2.4vw,52px)}.klines .kf{width:clamp(96px,8vw,170px);height:clamp(96px,8vw,170px);background:#ececf0;margin-bottom:16px;font-size:2em}.klines small{display:block;color:var(--sub);font-weight:600}.klines h4{font-size:clamp(20px,1.6vw,34px);font-weight:680;letter-spacing:-.045em;line-height:1.2;margin:4px 0 8px}.klines p{color:var(--sub)}
.kgrow{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:var(--gap)}.kgrow>div{border-top:3px solid var(--good);padding-top:14px}.kgrow small{display:block;color:var(--sub)}.kgrow>div>b{font-size:1.25em;font-weight:660}.kgrow p{display:flex;align-items:baseline;gap:12px}.kgrow p i{font-style:normal;color:var(--sub);font-size:1.6em}.kgrow .kbig{font-size:clamp(44px,3.6vw,78px)}
.kn .e .up{color:var(--good)}.kn .e .dn{color:var(--bad)}.kn .krow .e b{font-size:1.25em}
.kyears{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:clamp(16px,2vw,44px);height:clamp(320px,24vw,520px)}.kyears>div{display:flex;flex-direction:column;justify-content:flex-end;height:100%}.kyears b{font-size:clamp(34px,3.2vw,70px);font-weight:700;letter-spacing:-.055em;line-height:1.2}.kyears i{display:block;border-radius:14px 14px 5px 5px;background:#dedee3;margin:6px 0 12px;height:calc((100% - 13em)*var(--v));width:min(100%,clamp(80px,8.4vw,190px))}.kyears .now i{background:linear-gradient(var(--ga),var(--gb))}.kyears span{font-weight:620}.kyears small{color:var(--sub)}
.ktype h4{font-size:clamp(28px,2.5vw,54px);font-weight:700;letter-spacing:-.05em;line-height:1.15}.ktype>p{color:var(--sub);font-size:1.12em;margin:8px 0 22px}.kax{display:grid;grid-template-columns:3.4em 1fr 3.4em;gap:16px;align-items:center;padding:.6em 0}.kax span{color:var(--sub)}.kax span:last-child{text-align:right}.kax .on{color:var(--ink);font-weight:680}.kax i{position:relative;height:8px;border-radius:9px;background:#dedee3}.kax u{position:absolute;top:-7px;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:linear-gradient(135deg,var(--ga),var(--gb))}
@media(max-width:1180px){.kreel article{width:84vw}.k3{grid-auto-flow:row}.k3 .klead{border:0!important;padding:0}.klines,.kgrow{grid-auto-flow:row;grid-template-columns:1fr 1fr}.ksc{grid-template-columns:repeat(3,1fr)}.kpin>div{grid-template-columns:1fr 1fr;gap:40px 0}}
@media(prefers-reduced-motion:no-preference){
.kn.anim .kgrid>[data-r]:nth-child(2n).in{transition-delay:.09s}.kn.anim .kgrid>[data-r]:nth-child(3n).in{transition-delay:.16s}.kn.anim .kt[data-r]{transform:translateY(60px) scale(.965)}.kn.anim .kt[data-r].in{transform:none}
.kn.anim .kt[data-r] :is(.kbar u,.khalf u,.kshare u){transform:scaleX(0);transform-origin:0 50%}.kn.anim .kt[data-r].in :is(.kbar u,.khalf u,.kshare u){transform:none;transition:transform 1.2s cubic-bezier(.2,.7,.2,1) .25s}.kn.anim .kt[data-r] :is(.kstay i,.kclock i,.kyears i){transform:scaleY(0);transform-origin:50% 100%}.kn.anim .kt[data-r].in :is(.kstay i,.kclock i,.kyears i){transform:none;transition:transform 1s cubic-bezier(.2,.7,.2,1) .2s}
@supports(animation-timeline:view()){
.kpin{height:calc(var(--n)*82vh + 60vh);view-timeline:--pin block}#view-review .kpin>div{position:sticky;top:60px;height:calc(100vh - 60px);display:block;padding:0;overflow:hidden}
.kpin .ks{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-bottom:4vh;opacity:0;animation:kstep linear both;animation-timeline:--pin;animation-range:contain calc(var(--i)*100%/var(--n)) contain calc((var(--i) + 1)*100%/var(--n))}.kpin .ks.a{animation-name:kstepa}.kpin .ks.z{animation-name:kstepz}
.kpin .ks b{font-size:min(27vw,58vh,calc(var(--f)*1vw))}.kpin .ks p{font-size:clamp(22px,2vw,42px);margin-top:1.2vh;color:#f5f5f7;font-weight:600;letter-spacing:-.035em}
@keyframes kstep{0%{opacity:0;transform:scale(.72)}24%,76%{opacity:1;transform:none}100%{opacity:0;transform:scale(1.28)}}@keyframes kstepa{0%,70%{opacity:1;transform:none}100%{opacity:0;transform:scale(1.28)}}@keyframes kstepz{0%{opacity:0;transform:scale(.72)}30%,100%{opacity:1;transform:none}}
.ksay p{animation:kread linear both;animation-timeline:view(block);animation-range:cover 12% cover 42%}@keyframes kread{from{opacity:.14}to{opacity:1}}
.kh>:is(.kcast,.kpod,.kmed,.kstand){animation:kaway linear both;animation-timeline:view(block);animation-range:exit 0% exit 100%}.kn.first .kh>:is(.kcast,.kpod,.kmed,.kstand){animation:knup .8s cubic-bezier(.2,.7,.2,1) both,kaway linear forwards;animation-timeline:auto,view(block);animation-range:normal,exit 0% exit 100%}@keyframes kaway{to{opacity:.25;transform:scale(.88) translateY(-4vh)}}
.kstand svg{animation:none}
}}
#view-review .kspec .merit-top{display:flex;flex-wrap:wrap;gap:10px 26px;align-items:center;border:0;background:none;padding:0;color:var(--sub)}#view-review .kspec .merit-top button{all:unset;cursor:pointer;display:flex;gap:8px;color:var(--ink);font-weight:600}#view-review .kspec .merit-top button b{color:var(--blue)}#view-review .kspec .merit-top button:focus-visible{outline:3px solid #0a84ff;border-radius:6px}
#view-review .kcol.w5 .kp td{white-space:normal;word-break:keep-all;overflow-wrap:anywhere}`;
})();
