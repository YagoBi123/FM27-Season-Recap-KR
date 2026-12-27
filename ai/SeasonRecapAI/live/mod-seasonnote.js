/* season-note-v1 · 시즌 결산 '감독 수첩': seven spreads of a manager's notebook, two pages side by side. Last year's homework is marked on the first page,
   this year's list closes the last one. Loaded only when this look is chosen (RV_LOOKS in mod-seasonpages.js).
   Handwriting (mod-recappen.js) is for titles, short notes and figures; everything to be read is in the app's own letters. No chances or odds here. */
(function () {
  'use strict';
  window.YG.mods.seasonnote = function (H) {
    const { esc: E, money, N, league, run, person, posKo, cleanName, lastName, bestXi, xiLayout, final, state, redraw } = H, D = H.data;
    const RED = '#c3262e', BLUE = '#1d3fae', INK = '#23262d', SUB = '#62645f', LN = '#ddd5bd', GREY = '#8f8b7e';
    const ok = v => v != null && v !== '' && Number.isFinite(+v), sum = (L, f) => L.reduce((n, x) => n + (+f(x) || 0), 0), avg = (L, f) => L.length ? sum(L, f) / L.length : 0;
    const f1 = v => (+v).toFixed(1), cut = (v, a, b) => Math.max(a, Math.min(b, v)), same = (a, b) => cleanName(a || '') === cleanName(b || '');
    const pid = p => /^\d+$/.test(String(p?.id ?? '')) ? p.id : null, sn = p => E(lastName(p?.name || '') || '—');
    const pts = g => g.r === 'W' ? 3 : g.r === 'D' ? 1 : 0, wdl = L => ['W', 'D', 'L'].map((k, i) => L.filter(g => g.r === k).length + '승무패'[i]).join(' ');
    const day = d => d ? +String(d).slice(5, 7) + '월 ' + +String(d).slice(8, 10) + '일' : '';
    const jong = w => { const s = String(w).trim().slice(-1), c = s.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? c % 28 > 0 : /(?:[013678lmnp]|[lmn]e|ng|ck|[aeio]k|tt|bb)$/i.test(String(w).trim()); }, jo = (w, a, b) => E(w) + (jong(w) ? a : b);
    const per = t => String(t || '').replace(/\s*p\/w/i, ''), len = (t, s) => [...String(t)].reduce((n, c) => n + (c > '⿿' ? .9 : c === ' ' ? .28 : .56), 0) * s;
    const clip = (t, w, s) => { t = String(t || ''); if (len(t, s) <= w) return t; while (t.length > 2 && len(t + '…', s) > w) t = t.slice(0, -1); return t.trim() + '…'; };
    let W = 670, uid = 0, seed = 7;

    // ── pen strokes. The wobble comes from a fixed seed, so a redraw gives the same line
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
    const line = (P, j = 1.8) => 'M' + P.map(p => f1(p[0] + rnd() * j) + ' ' + f1(p[1] + rnd() * j)).join('L');
    const ring = (x, y, rx = 15, ry = 13, c = RED) => '<path d="' + line(Array.from({ length: 26 }, (_, i) => { const a = -2 + i / 23 * 6.283, k = 1 + i * .004; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; }), 1.3) + '" stroke="' + c + '" stroke-width="2.4"/>';
    const T_ = (x, y, t, o = {}) => '<text x="' + f1(x) + '" y="' + f1(y) + '"' + (o.a ? ' text-anchor="' + o.a + '"' : '') + ' style="fill:' + (o.c || INK) + ';font-size:' + (o.s || 14) + 'px;font-weight:' + (o.w || 500) + '"' + (o.h ? ' class="sn-h"' : '') + '>' + t + '</text>';
    const hw = (x, y, t, o = {}) => T_(x, y, t, { s: 25, c: RED, w: 400, h: 1, ...o });
    const DEFS = '<defs>' + [['b', '#4c69c6', BLUE], ['r', '#db6167', RED], ['k', '#c9c3b2', '#aba591']].map(a => '<pattern id="snp' + a[0] + '" width="6" height="6" patternTransform="rotate(28)" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="' + a[1] + '"/><rect width="3" height="6" fill="' + a[2] + '"/></pattern>').join('') + '</defs>';
    const svg = (w, h, b) => '<svg width="' + Math.round(w) + '" height="' + Math.round(h) + '" viewBox="0 0 ' + Math.round(w) + ' ' + Math.round(h) + '" aria-hidden="true">' + b + '</svg>';
    const tip = t => '<title>' + t + '</title>';
    const dot = (p, x, y, z, c = '#fff') => { const k = 'snc' + ++uid; return '<g' + person(p) + '><circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + z / 2 + '" fill="#e6d8b4"/>' + T_(x, y + z * .13, E((lastName(p.name) || '?').slice(0, 1)), { s: z * .4, a: 'middle', w: 800, c: SUB }) + (pid(p) != null ? '<clipPath id="' + k + '"><circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + z / 2 + '"/></clipPath><image href="/img/face/' + pid(p) + '" x="' + f1(x - z / 2) + '" y="' + f1(y - z / 2) + '" width="' + z + '" height="' + z + '" clip-path="url(#' + k + ')" preserveAspectRatio="xMidYMin slice" onerror="this.remove()"/>' : '') + '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + z / 2 + '" fill="none" stroke="' + c + '" stroke-width="2"/>' + tip(E(cleanName(p.name))) + '</g>'; };

    // ── paper pieces
    const face = (p, z = 44, c = '') => '<span class="sn-f ' + c + '"' + (z ? ' style="width:' + z + 'px;height:' + z + 'px"' : '') + '><i>' + E((lastName(p?.name || '') || '?').slice(0, 1)) + '</i>' + (pid(p) != null ? '<img src="/img/face/' + pid(p) + '" alt="" decoding="async" onerror="this.remove()">' : '') + '</span>';
    const h1 = (a, b) => '<h1 class="sn-h">' + a + (b ? ' <em>' + b + '</em>' : '') + '</h1>';
    const h2 = (t, s) => '<h2 class="sn-h">' + t + (s ? '<small>' + s + '</small>' : '') + '</h2>';
    const lead = t => t ? '<p class="sn-lead">' + t + '</p>' : '';
    const top = (a, b, t) => '<header>' + h1(a, b) + lead(t) + '</header>';
    const nums = L => { L = L.filter(Boolean).slice(0, 4); return L.length > 1 ? '<dl class="sn-n" style="--n:' + L.length + '">' + L.map(k => '<div><dt>' + k[0] + '</dt><dd class="sn-h">' + k[1] + (k[2] ? '<i>' + k[2] + '</i>' : '') + '</dd><dd>' + (k[3] || '') + '</dd></div>').join('') + '</dl>' : ''; };
    const box = (html, c = '', r = 0) => html ? '<section class="sn-c ' + c + '" style="--r:' + r + 'deg">' + html + '</section>' : '';
    const stick = (t, p, c = '', r = 0) => box(h2(t) + '<p>' + p + '</p>', 'st ' + c, r);
    const pair = (...L) => { L = L.filter(Boolean); return L.length ? '<div class="sn-2">' + L.join('') + '</div>' : ''; };
    const part = (t, s, html) => html ? '<section>' + h2(t, s) + html + '</section>' : '';
    const bar = (p, c = '') => '<div class="sn-b ' + c + '"><i style="width:' + f1(cut(p, 0, 100)) + '%"></i></div>';
    const MARK = { 1: '<svg viewBox="0 0 40 40"><path d="M7 21l9 11L35 5" stroke-width="4.2"/></svg>', .5: '<svg viewBox="0 0 40 40"><path d="M20 7L34 33 6 33Z" stroke-width="3.4"/></svg>', 0: '<svg viewBox="0 0 40 40"><path d="M9 8L31 33M31 8L9 33" stroke-width="4"/></svg>' };

    // ═══ homework ═══ (the list and its marks are worked out in mod-seasonpages.js: seasonHomework, seasonMarks)
    function lastYear(S) {
      const K = H.marks(S); if (!K) return '';
      if (K.why) return box(h2('작년에 적어 둔 숙제') + '<p class="sn-lead">' + K.why + '</p>', 'old tape', .4);
      const M = K.list.filter(x => x.ok != null), good = M.filter(x => x.ok === 1).length;
      return box('<div class="sn-hw"><div>' + h2('작년에 적어 둔 숙제') + '<p class="sm">' + E(K.season) + ' 결산' + (K.pos ? ', 리그 ' + K.pos + '위로 끝난 뒤' : '') + '</p></div>' + (M.length ? '<b class="sn-h">' + M.length + '개 중 ' + good + '개' + (good === M.length ? '!' : '') + '</b>' : '') + '</div><ul>' +
        K.list.slice(0, 4).map(x => '<li><span class="ck" role="img" aria-label="' + (x.ok === 1 ? '해냈어요' : x.ok === .5 ? '절반만 했어요' : x.ok === 0 ? '못 했어요' : '아직 몰라요') + '">' + (MARK[x.ok] || '') + '</span><div><b>' + x.t + '</b><small>그때 ' + x.d + '</small></div><strong>' + x.say + '</strong></li>').join('') + '</ul>', 'old tape', .5);
    }
    function thisYear(S, done) {
      const L = H.homework(S);
      return box(h2(done ? '올여름에 할 숙제' : '올해 적어 두는 숙제') + '<p class="sm">' + (!L.length ? '' : S._rvArchived ? '이 시즌 결산에 적은 숙제예요.' : '내년 결산 첫 장에서 채점해요.') + '</p>' + (L.length ? '<ul>' + L.slice(0, 5).map(x => '<li><span class="ck"></span><div><b>' + x.t + '</b><small>' + x.d + '</small></div><div class="fs">' + (x.L || []).slice(0, 5).map(p => '<span' + person(p) + ' title="' + E(cleanName(p.name)) + '">' + face(p, 42) + '</span>').join('') + '</div></li>').join('') + '</ul>' : '<p class="sn-lead">지금은 급한 숙제가 없어요. 이대로만 가요.</p>'), 'old tape', -.4);
    }

    // ═══ charts ═══
    function track(V, opt) {   // one pen line over the rounds, small = top
      const n = V.length, l = 46, h = opt.h, lo = Math.min(...opt.tick, ...V), hi = Math.max(...opt.tick, ...V), X = i => l + 6 + i / Math.max(1, n - 1) * (W - l - 24), Y = v => 16 + (v - lo) / (hi - lo || 1) * (h - 66);
      const m = opt.marks(V).filter((a, i, L) => L.findIndex(b => b.i === a.i) === i), R = [1, 10, 20, 30, 40].filter(r => r < n - 3).concat(n); let used = [];
      return svg(W, h, (opt.band ? '<rect x="' + l + '" y="2" width="' + f1(W - l) + '" height="' + f1(Y(opt.band) + 12) + '" fill="#ffe469" opacity=".42"/>' : '') + opt.tick.map(v => '<path d="M' + l + ' ' + f1(Y(v)) + 'H' + W + '" stroke="' + LN + '"/>' + T_(0, Y(v) + 5, opt.name(v))).join('') + '<path d="' + line(V.map((v, i) => [X(i), Y(v)]), n > 30 ? 1.6 : 2.4) + '" stroke="' + BLUE + '" stroke-width="3.4"/>' +
        m.map(a => {   // a label goes to the first spot where neither the line, another label nor the edge is in its way
          const x = X(a.i), y = Y(V[a.i]); if (!a.t) return ring(x, y); const tw = len(a.t, 21) + 6; let best = null;
          for (const [dx, dy] of [[22, -10], [22, 16], [-22, -10], [-22, 16], [-tw / 2, 42], [-tw / 2, -24], [22, 44], [-22, 44], [22, 70], [-22, 70]]) {
            const x0 = dx === -22 ? x - 22 - tw : x + dx, y0 = y + dy; if (x0 < l || x0 + tw > W || y0 < 20 || y0 > h - 26) continue;
            let hit = used.some(u => x0 < u[0] + u[2] && x0 + tw > u[0] && Math.abs(u[1] - y0) < 24) ? 50 : 0;
            for (let q = x0 - 2; q <= x0 + tw + 2; q += 4) { const t = cut((q - l - 6) / (W - l - 24) * (n - 1), 0, n - 1), k = Math.min(n - 2, Math.floor(t)), v = Y(V[k] + (V[k + 1] - V[k]) * (t - k)); if (v > y0 - 24 && v < y0 + 9) hit++; }
            if (!best || hit < best[2]) best = [x0, y0, hit]; if (!hit) break;
          }
          if (!best || best[2] > 49) return ring(x, y); used.push([best[0], best[1], tw]); return ring(x, y) + hw(best[0], best[1], a.t).replace('<text', '<text paint-order="stroke" stroke="#fdf9ec" stroke-width="5"'); }).join('') + R.map(r => T_(X(r - 1), h - 4, r + 'R', { a: r === n ? 'end' : 'middle', c: SUB })).join(''));
    }
    function months(G, h) {
      const M = {}; G.forEach(g => (M[g.d.slice(0, 7)] = M[g.d.slice(0, 7)] || []).push(g)); const A = Object.keys(M).sort().map(k => ({ m: +k.slice(5), p: sum(M[k], pts), n: M[k].length })); if (A.length < 3) return null;
      const F = A.filter(a => a.n > 2), B = (F.length ? F : A).slice().sort((a, b) => b.p / b.n - a.p / a.n || b.n - a.n)[0], mx = Math.max(...A.map(a => a.p), 1), s = W / A.length, w = Math.min(54, s * .64), foot = 28;
      return { B, html: svg(W, h, A.map((a, i) => { const x = i * s + (s - w) / 2, k = a.p / mx * (h - foot - 34); return '<g><rect x="' + f1(x) + '" y="' + f1(h - foot - k) + '" width="' + f1(w) + '" height="' + f1(k) + '" fill="url(#snp' + (a === B ? 'r' : 'b') + ')"/>' + hw(x + w / 2, h - foot - k - 7, a.p, { a: 'middle', c: a === B ? RED : INK }) + T_(x + w / 2, h - 7, a.m + '월', { a: 'middle' }) + tip(a.m + '월 ' + a.n + '경기 승점 ' + a.p) + '</g>'; }).join('') + '<path d="M0 ' + (h - foot + 1) + 'H' + W + '" stroke="' + INK + '" stroke-width="2"/>') };
    }
    const streak = (L, f) => { let b = null, s = 0; L.forEach((g, i) => { if (!f(g)) { s = i + 1; return; } const n = i - s + 1; if (!b || n >= b.n) b = { n, a: L[s], z: g }; }); return b || { n: 0 }; };
    const place = (T, me, f, up = 1) => { const V = T.map(f), m = f(me); if (T.length < 4 || !V.every(ok) || !ok(m)) return ''; const r = 1 + V.filter(x => up ? x > m : x < m).length; return (up ? '' : '적은 순서 ') + (V.filter(x => x === m).length > 1 ? '공동 ' : up ? '리그 ' : '') + r + '위'; };

    // ═══ the seven spreads: [left, right] ═══
    function home(c) {
      const { S, me, us, st, done, T, G, F, by, rated } = c, pos = me.pos, pred = Number.isInteger(S.media) && S.media > 0 ? S.media : null, left = st.remaining > 0 ? st.remaining : 0, gap = t => { const g = Math.abs(t.points - me.points); return g ? g + '점' : '승점이 같고'; };
      const up = T.filter(t => t.pos < pos).slice(-2).reverse(), M = G.length > 5 ? months(G, 214) : null, mvp = sqOf(c, ((S.clubAwards || []).find(x => x && x.name === '시즌 MVP') || {}).winner) || rated[0];
      const p = [pos === 1 && T[1] ? '2위 ' + E(T[1].team) + '보다 ' + (me.points - T[1].points ? me.points - T[1].points + '점 앞서 있어요.' : '승점은 같아요.') : up.length ? up.map((t, i) => t.pos + '위 ' + E(t.team) + '까지 ' + gap(t)).join(', ').replace(/점$/, '점이에요.').replace(/같고$/, '같아요.') : '', left ? '남은 리그 경기는 ' + left + '경기예요.' : done ? '시즌을 모두 마쳤어요.' : ''].filter(Boolean).join(' ');
      const w1 = streak(G, g => g.r === 'W'), un = streak(G, g => g.r !== 'L'), cs = G.filter(g => !g.ga).length, big = G.filter(g => g.r === 'W').sort((a, b) => b.gf - b.ga - a.gf + a.ga || b.gf - a.gf)[0], span = s => s.a ? +s.a.d.slice(5, 7) === +s.z.d.slice(5, 7) ? +s.a.d.slice(5, 7) + '월' : +s.a.d.slice(5, 7) + '월부터 ' + +s.z.d.slice(5, 7) + '월' : '';
      const now = done ? '마지막은 ' : '지금 ', zone = T.filter(t => /^(champion|promotion|up)/.test(t.zone || '')).length, hi = F ? Math.min(...F.us) : 0, lo = F ? Math.max(...F.us) : 0, dx = mvp && D && D.numbers(S)(mvp)?.raw?.xg, over = ok(dx) && mvp.goals > 2 ? mvp.goals - dx : null;
      return [[top(!me.played && st.remaining > 0 ? '새 시즌,' : !(pos > 0) ? E(S.club) : pred && pred !== pos ? pred + '위라던 팀,' : pred ? '예상 그대로,' : E(S.club) + ',', !me.played && st.remaining > 0 ? '이제 시작!' : pos > 0 ? now + pos + '위' + (pred && pos < pred ? '!' : '.') : '', me.played ? p : (pred ? '개막 전 예상은 ' + pred + '위예요. ' : '') + (left ? '리그 ' + left + '경기가 기다려요.' : '')),
        me.played ? nums([ok(me.points) ? ['승점', N(me.points), '점', '리그 ' + pos + '위'] : null, ok(me.gf) ? ['득점', N(me.gf), '골', us ? place(T, us, t => t.gf) : ''] : null, ok(me.ga) ? ['실점', N(me.ga), '골', us ? place(T, us, t => t.ga, 0) : ''] : null, ok(me.won) && me.played ? ['승률', f1(100 * me.won / me.played), '%', run(me)] : null]) : coming(c, ahead(S)),
        F && F.n > 3 ? part('순위가 걸어온 길', '', track(F.us, { h: 252, tick: [...new Set([1, Math.round(1 + (lo - 1) / 3), Math.round(1 + (lo - 1) * 2 / 3), Math.max(lo, 3)])], name: v => v + '위', band: zone && zone <= lo ? zone : 0, marks: V => [{ i: V.indexOf(hi), t: V.indexOf(hi) + 1 + 'R 가장 높은 ' + hi + '위', up: hi > 2 }, { i: V.lastIndexOf(lo), t: lo > hi ? V.lastIndexOf(lo) + 1 + 'R 가장 낮은 ' + lo + '위' : '' }, { i: V.length - 1, t: '' }] })) : '',
        M ? part('달마다 딴 승점', M.B.m + '월이 가장 알찼어요', M.html) : ''],
      [lastYear(S), mvp ? '<div class="sn-2 ph">' + photo(mvp, (done ? '올해의 선수' : '지금까지의 선수'), 'g', -2) + box(h2(E(cleanName(mvp.name))) + '<p class="big">' + (mvp.keeper || (mvp.goals || 0) + (mvp.assists || 0) < 3 ? N(mvp.apps) + '경기' : N(mvp.goals || 0) + '골 ' + N(mvp.assists || 0) + '도움') + '</p><p>평점 ' + N(+mvp.rating, '', 2) + (mvp === rated[0] ? '로 팀에서 가장 높아요.' : '이에요.') + '<br>' + N(mvp.apps) + '경기 ' + N(mvp.minutes) + '분을 뛰었어요.</p>' + (over != null && Math.abs(over) >= 1 ? '<p class="sn-h pen">기대보다 <em>' + f1(Math.abs(over)) + '골 ' + (over > 0 ? '더' : '덜') + '</em> 넣음</p>' : ''), 'st', .6) + '</div>' : '',
        G.length > 5 ? part('기억할 숫자', '리그 ' + G.length + '경기에서', nums([w1.n > 1 ? ['가장 긴 연승', w1.n, '연승', span(w1)] : null, un.n > 1 ? ['가장 오래 안 진 때', un.n, '경기', span(un)] : null, cs ? ['무실점', cs, '경기', Math.round(100 * cs / G.length) + '%'] : null, big ? ['가장 크게 이긴 날', big.gf + ':' + big.ga, '', E(clip(big.o, 90, 14)) + ' ' + (big.h ? '홈' : '원정')] : null])) : '']];
    }
    const sqOf = (c, n) => n ? c.sq.find(p => same(p.name, n)) : null;
    const photo = (p, t, c = '', r = 0) => '<figure class="sn-ph tape ' + c + '" style="--r:' + r + 'deg"' + person(p) + '>' + face(p, 0, 'xl') + '<figcaption class="sn-h">' + t + '</figcaption></figure>';

    function table(c) {
      const { S, me, us, st, done, T, G, F, crest } = c, left = st.remaining > 0 ? st.remaining : 0, one = me.pos === 1, g = T.length > 1 && us && me.played ? one ? me.points - T[1].points : T[0].points - me.points : null, hs = G.filter(x => x.h), as = G.filter(x => !x.h), k = us ? T.indexOf(us) : 0, from = cut(k - 4, 0, Math.max(0, T.length - 7)), R = T.length > 7 ? T.slice(k < 7 ? 0 : from, k < 7 ? 7 : from + 7) : T;
      const cell = t => { const own = t === us; return '<tr class="' + (own ? 'me' : '') + '"><td>' + t.pos + '</td><td><span>' + crest(t, 22) + '<b>' + E(t.team) + '</b></span></td>' + [t.won, t.drawn, t.lost, t.gf - t.ga > 0 ? '+' + (t.gf - t.ga) : t.gf - t.ga, t.points].map(v => '<td>' + (ok(v) || typeof v === 'string' ? v : '—') + '</td>').join('') + '</tr>'; };
      let chase = ''; if (F?.cum && us) { const V = F.cum[us.pos].map((v, i) => Math.max(...T.map(t => F.cum[t.pos][i])) - v), m = Math.max(...V); if (m) chase = part('선두를 쫓아간 시즌', '1위와의 승점 차이', track(V, { h: 206, tick: [...new Set([0, Math.round(m / 2), m])], name: v => v ? v + '점' : '선두', marks: () => [{ i: V.indexOf(m), t: '가장 멀었던 ' + m + '점' }, { i: V.length - 1, t: V[V.length - 1] ? V[V.length - 1] + '점!' : '선두!', up: 1 }] })); }
      if (!chase && F && F.n > 3) chase = part('쌓아 온 승점', F.n + '경기에서 ' + F.pts[F.n - 1] + '점', points(F.pts));
      const O = T.filter(t => t !== us).map(t => ({ t, H: G.find(x => x.o === t.team && x.h), A: G.find(x => x.o === t.team && !x.h) })), met = sum(O, a => (a.H ? 1 : 0) + (a.A ? 1 : 0)), full = met && met >= G.length * .9 && O.length < 25, dbl = O.filter(a => a.H && a.A && a.H.r === 'W' && a.A.r === 'W').length;
      const sc = x => x ? '<b class="sn-h r' + x.r + '">' + x.gf + ':' + x.ga + '</b>' : '<small>' + (left ? '남음' : '—') + '</small>', half = Math.ceil(O.length / 2), rowH = cut(Math.floor(528 / half), 36, 48), col = L => '<div><p><span></span><span>홈</span><span>원정</span></p>' + L.map(a => '<div>' + crest(a.t, 24) + '<span>' + E(a.t.team) + '</span><i>' + sc(a.H) + '</i><i>' + sc(a.A) + '</i></div>').join('') + '</div>';
      const n4 = Math.max(4, Math.round(T.length / 4)), hiT = G.filter(x => (T.find(t => t.team === x.o) || {}).pos <= n4), top6 = hiT.length > 2 ? avg(hiT, pts) : null, C = {}; G.forEach(x => { const q = x.gf + ':' + x.ga; C[q] = (C[q] || 0) + 1; }); const Q = Object.keys(C).sort((a, b) => C[b] - C[a]), stay = {}; (F?.us || []).forEach(p => { stay[p] = (stay[p] || 0) + 1; }); const most = Object.keys(stay).sort((a, b) => stay[b] - stay[a])[0], hi = F ? Math.min(...F.us) : 0;
      return [[top(g == null ? E(S.division || '순위') : one ? (done ? '우승,' : '맨 앞에서,') : '1위까지 ' + (g ? g + '점,' : '승점은 같고,'), g == null ? '' : one ? g ? '2위와 ' + g + '점 차!' : '승점은 같다!' : done ? '마지막은 ' + me.pos + '위.' : left ? '아직 ' + left + '경기!' : '지금 ' + me.pos + '위.', !me.played && T.length ? T.length + '팀이 같은 출발선에 서 있어요.' : T.length ? T.length + '팀 가운데 ' + me.pos + '위, ' + run(me) + '예요.' + (left && !done && ok(me.points) ? ' 모두 이기면 승점 ' + (me.points + left * 3) + '점이에요.' : '') : ''),
        R.length > 2 ? box('<table class="sn-t"><thead><tr><th>#</th><th>구단</th><th>승</th><th>무</th><th>패</th><th>득실</th><th>승점</th></tr></thead><tbody>' + R.map(cell).join('') + '</tbody></table>', 'tape b') : '', chase,
        nums([F ? ['가장 높았던 순위', hi, '위', F.us.indexOf(hi) + 1 + 'R에 처음'] : null, most ? ['가장 오래 머문 자리', most, '위', F.n + 'R 중 ' + stay[most] + '번'] : null, hs.length ? ['홈 경기당 승점', avg(hs, pts).toFixed(2), '점', wdl(hs)] : null, as.length ? ['원정 경기당 승점', avg(as, pts).toFixed(2), '점', wdl(as)] : null])],
      [full ? '<section>' + h2(dbl ? '만날 때마다 이긴 팀이 ' + dbl + '팀!' : '만난 팀마다 남긴 점수').replace('sn-h', 'sn-h l') + '<p class="sm">지금 순위 순서예요. 빨간 동그라미가 이긴 경기, 파란 글씨가 비긴 경기예요.</p><div class="sn-g" style="--rh:' + rowH + 'px">' + col(O.slice(0, half)) + col(O.slice(half)) + '</div></section>' : '',
        G.length > 5 ? pair(top6 != null ? stick(top6 >= 1.6 ? '강한 팀에 강했다' : top6 >= 1.2 ? '위쪽 팀과 팽팽했다' : '위쪽 팀에 약했다', '1위부터 ' + n4 + '위 팀을 만나 <b>' + wdl(hiT) + '</b>, 경기당 ' + top6.toFixed(2) + '점이에요.', '', -.7) : '', Q[0] && C[Q[0]] > 1 ? stick('단골 점수는 ' + Q[0], G.length + '경기에서 <b>' + C[Q[0]] + '번</b> 나왔어요.' + (Q[1] && C[Q[1]] > 1 ? ' 그다음은 ' + Q[1] + ', ' + C[Q[1]] + '번이에요.' : ''), 'bl', .8) : '') : '',
        full ? '' : cups(c)]];
    }
    const points = V => { const m = Math.max(3, ...V), h = 206; return svg(W, h, [0, .5, 1].map(k => Math.round(m * k)).map(v => '<path d="M46 ' + f1(16 + (1 - v / m) * (h - 60)) + 'H' + W + '" stroke="' + LN + '"/>' + T_(0, 21 + (1 - v / m) * (h - 60), v + '점')).join('') + '<path d="' + line(V.map((v, i) => [50 + i / Math.max(1, V.length - 1) * (W - 66), 16 + (1 - v / m) * (h - 60)])) + '" stroke="' + BLUE + '" stroke-width="3.4"/>' + T_(50, h - 4, '1R', { c: SUB }) + T_(W, h - 4, V.length + 'R', { a: 'end', c: SUB })); };
    const cups = c => { const L = (c.S.cups || []).filter(x => x && x.name && x.outcome); return L.length ? box(h2('컵 대회') + L.slice(0, 5).map(x => '<div class="sn-kv"><span>' + E(x.name) + '</span><b>' + E(x.outcome) + '</b></div>').join(''), 'tape') : ''; };

    function players(c) {
      const { S, sq, by, rated, me, X, done } = c, st = by('goals')[0] || rated.find(p => !p.keeper) || rated[0]; if (!st) return [[top('선수들의', '시즌.', E(c.info.summary || ''))], []];
      const V = D && D.versus(S, st, X?.base), MM = V ? V.L.filter(m => m.g < 2 || m.k === 'hdc').sort((a, b) => b.p - a.p) : [], show = MM.length > 5 ? MM.slice(0, 4).concat(MM[MM.length - 1]) : MM, GA = sq.map(p => ({ p, v: (+p.goals || 0) + (+p.assists || 0) })).filter(x => x.v).sort((a, b) => b.v - a.v || b.p.goals - a.p.goals), eq = GA[1] && GA[1].v === GA[0].v, mx = GA[0]?.v || 1, xg = V?.raw?.xg, over = ok(xg) ? st.goals - xg : 0;
      const A = sq.filter(p => p.age > 0 && p.minutes > 0), tot = sum(A, p => p.minutes), mean = tot ? sum(A, p => p.age * p.minutes) / tot : 0, yg = tot ? Math.round(100 * sum(A.filter(p => p.age <= 23), p => p.minutes) / tot) : 0, num = D ? D.numbers(S) : null, fin = num ? sq.filter(p => !p.keeper && p.goals > 1).map(p => ({ p, d: p.goals - +num(p)?.raw?.xg })).filter(a => a.d > .5).sort((a, b) => b.d - a.d).slice(0, 3) : [];
      let xi = '', memo = ''; try {
        const R = xiLayout(bestXi(S), s => s), L = R.flat().filter(x => x.it.best); if (L.length > 8) {
          H.askNotes(); const n = R.length, best = L.map(x => x.it.best).sort((a, b) => b.rating - a.rating), h = 536, grade = new Map(); try { H.merit(S)?.live.forEach((sp, mp) => { if (mp?.grade) grade.set(sp, mp.grade); }); } catch (_) { }
          xi = '<section>' + h2(done ? '올해의 베스트 11' : '지금까지의 베스트 11', '시즌 평균 평점으로 고른 ' + R.slice(0, -1).map(r => r.length).reverse().join('-')).replace('sn-h', 'sn-h l') + box('<div class="sn-xi" style="height:' + h + 'px">' + svg(W - 32, h, '<g stroke="' + BLUE + '" stroke-width="2" opacity=".55"><path d="' + line([[4, 4], [W - 38, 6], [W - 39, h - 5], [5, h - 4], [4, 4]], 3) + 'M4 ' + h / 2 + 'H' + (W - 38) + 'M' + f1((W - 32) * .3) + ' 5V74H' + f1((W - 32) * .7) + 'V5M' + f1((W - 32) * .3) + ' ' + (h - 5) + 'V' + (h - 74) + 'H' + f1((W - 32) * .7) + 'V' + (h - 5) + '"/><circle fill="none" cx="' + (W - 32) / 2 + '" cy="' + h / 2 + '" r="58"/></g>') + R.map((r, i) => r.map(x => x.it.best ? '<span' + person(x.it.best) + ' class="' + (best.indexOf(x.it.best) < 3 ? 'on' : '') + '" style="left:' + x.x + '%;top:' + f1(11 + i * 76 / Math.max(1, n - 1)) + '%">' + face(x.it.best, 62) + '<b>' + sn(x.it.best) + '</b><em class="sn-h">' + N(+x.it.best.rating, '', 2) + '</em></span>' : '').join('')).join('') + '</div>', 'tape b') + '</section>';
          // the note is written by mod-xinote.js; one sentence each is enough here, the whole text stands under 베스트 11 평
          const notes = best.map(p => { let q = null; try { q = H.note(S, p); } catch (_) { } return q && q.text ? { p, t: String(q.text).split(/(?<=[요다]\.)\s+/)[0], g: grade.get(p), k: q.tag ? 1 : 0 } : null; }).filter(Boolean).sort((a, b) => b.k - a.k).slice(0, 3);
          memo = notes.length ? part('감독 메모', '', '<ul class="sn-l">' + notes.map(q => '<li' + person(q.p) + '>' + face(q.p, 46) + '<b>' + sn(q.p) + '</b><p>' + E(q.t) + '</p>' + (q.g ? '<em class="sn-h">' + E(q.g) + '</em>' : '') + '</li>').join('') + '</ul>') : '';
        }
      } catch (_) { }
      const cmp = show.length > 3 ? '<section>' + h2(V.league ? '리그 ' + V.who + '과 비교' : V.who + '과 비교', '90분 기준') + show.map(m => '<div class="sn-m"><p><span><b>' + m.l + '</b> ' + m.v + '</span><b>' + (m.p > 50 ? '상위 ' + Math.max(1, 100 - m.p) + '%' : m.rank + '번째') + '</b></p>' + bar(m.p, m.p < 60 ? 'k' : '') + '</div>').join('') + '</section>' : box(h2(E(cleanName(st.name))) + '<p class="big">' + N(st.goals) + '골 ' + N(st.assists) + '도움</p><p>' + N(st.apps) + '경기 ' + N(st.minutes) + '분, 평점 ' + N(+st.rating, '', 2) + '이에요.</p>', 'st', .6);
      return [[top(over >= 1 ? '기대를 넘어선' : sn(st) + ',', N(st.goals) + '골!', GA.length > 1 ? '골과 도움을 합치면 ' + (eq ? E(lastName(GA[0].p.name)) + (jong(lastName(GA[0].p.name)) ? '과 ' : '와 ') + jo(lastName(GA[1].p.name), '이', '가') + ' ' + GA[0].v + '개로 공동 1위예요.' : jo(lastName(GA[0].p.name), '이', '가') + ' ' + GA[0].v + '개로 1위예요.') : ''),
        '<div class="sn-2 ph">' + photo(st, sn(st) + (st.age > 0 ? ', ' + st.age + '세' : ''), '', -1.6) + cmp + '</div>',
        GA.length > 2 ? part('골과 도움', '빨강은 골, 파랑은 도움. 모든 대회', '<div class="sn-ga">' + GA.slice(0, 5).map(x => '<div' + person(x.p) + '>' + face(x.p, 40) + '<b>' + sn(x.p) + '</b><span>' + (x.p.goals ? '<i style="width:' + f1(x.p.goals / mx * 88) + '%">' + x.p.goals + '</i>' : '') + (x.p.assists ? '<u style="width:' + f1(x.p.assists / mx * 88) + '%">' + x.p.assists + '</u>' : '') + '<em class="sn-h">' + x.v + '</em></span></div>').join('') + '</div>') : '',
        pair(A.length > 10 ? stick('평균 나이 ' + f1(mean) + '세', '뛴 시간으로 셈했어요. 23세 이하가 <b>' + yg + '%</b>를 맡았어요.', 'gr', -.6) : '', fin.length > 1 ? stick('기대보다 더 넣은 ' + ['', '', '둘', '셋'][fin.length], fin.map(a => sn(a.p) + ' +' + f1(a.d)).join(', ') + '골이에요.', '', .7) : '')], [xi, memo]];
    }

    function market(c) {
      const { S, sq, T, us, info } = c, m = S.market || {}, A = (m.arrivals || []).filter(a => a && a.player).sort((a, b) => (b.amount || 0) - (a.amount || 0)), O = (m.departures || []).filter(a => a && a.player).sort((a, b) => (b.amount || 0) - (a.amount || 0)), J = A.map(a => sq.find(p => same(p.name, a.player))).filter(p => p && p.apps > 0), net = info.stats[0]?.[1], pc = k => { const t = sum(sq, p => p[k]); return t ? 100 * sum(J, p => p[k]) / t : 0; };
      const fee = a => a.loan ? '임대' : a.fee ? E(a.fee) : a.free ? '자유 이적' : '—', word = p => !p ? '' : p.goals + p.assists > 7 ? N(p.goals) + '골 ' + N(p.assists) + '도움' : p.starts >= c.me.played * .6 ? '바로 주전' : p.apps >= c.me.played * .45 ? '교체로 알차게' : '아직 적응 중';
      const R = ((S.stats && S.stats.transfers) || []).filter(t => t && ok(t.spentRaw) && ok(t.receivedRaw)), mine = R.find(t => t.mine || t.team === S.club), rk = mine && R.length > T.length * .7 && R.filter(t => t.spentRaw - t.receivedRaw).length > R.length / 2 ? 1 + R.filter(t => t.spentRaw - t.receivedRaw > mine.spentRaw - mine.receivedRaw).length : 0;
      const rest = a => a.reduce((n, x) => n + (+x.amount || 0), 0), pays = O.filter(a => a.amount > 0), more = pays.slice(3), va = value(c), w = m.budgetRaw > 0 && m.wagesRaw > 0 ? 100 * m.wagesRaw / m.budgetRaw : null, tb = m.transferBudgetStartRaw > 0 && ok(m.transferBudgetRaw) ? 100 * m.transferBudgetRaw / m.transferBudgetStartRaw : null;
      const slip = m.paid || m.received ? box('<div class="ct">' + h2('영수증') + '<p class="sm">' + E(S.season || '') + ' 시즌</p></div>' + [m.paid && [A.length ? '영입 ' + A.length + '명' : '영입', E(m.paid)]].concat(pays.slice(0, 3).map(a => [E(lastName(cleanName(a.player))) + (a.club ? ', ' + E(a.club) + (jong(a.club) && !/ㄹ/.test(a.club) ? '으로' : '로') : ''), '−' + E(a.fee || '')]), more.length ? [['그 밖에 ' + more.length + '명', '−' + money(S, rest(more))]] : []).filter(Boolean).map(r => '<div class="sn-kv"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>').join('') + (net && net !== '—' ? '<div class="sn-kv sum"><b>합계</b><strong class="sn-h">' + E(net) + '</strong></div>' : ''), 'slip', .5) : '';
      return [[top(net && net !== '—' ? '순지출 ' + E(net) + ',' : '이적과', A.length ? '새 얼굴 ' + A.length + '명!' : net && net !== '—' ? '지갑은 닫혀 있었다.' : '재정.', rk && us ? '최근 이적시장 순지출은 리그 ' + rk + '위, 승점은 ' + us.pos + '위예요.' + (rk > us.pos + 2 ? ' 쓴 돈보다 많이 이겼어요.' : '') : E(info.summary || '')),
        A.length ? box(h2(A.length > 4 ? '이적료가 큰 네 명' : '올해 데려온 선수') + '<ul class="sn-l">' + A.slice(0, 4).map(a => { const p = sq.find(q => same(q.name, a.player)); return '<li' + (p ? person(p) : '') + '>' + face(p || { name: a.player }, 54) + '<div><b>' + E(cleanName(a.player)) + '</b><small>' + (a.club ? E(a.club) + '에서' : '') + '</small></div><i class="sn-h">' + word(p) + '</i><div class="r"><b>' + fee(a) + '</b><small>' + (p && p.rating > 0 && p.apps ? '평점 ' + N(+p.rating, '', 2) : '') + '</small></div></li>'; }).join('') + '</ul>', 'tape', -.4) : '',
        pair(slip, J.length ? box(h2('새 얼굴이 한 일') + [['뛴 시간', pc('minutes'), '', ''], ['넣은 골', pc('goals'), ', ' + sum(J, p => p.goals) + '골', 'r'], ['만든 도움', pc('assists'), ', ' + sum(J, p => p.assists) + '개', '']].map(a => '<p>' + a[0] + ' <b>' + Math.round(a[1]) + '%</b>' + a[2] + '</p>' + bar(a[1], a[3])).join(''), 'st gr', -.7) : '')],
      [va ? '<section>' + h2('주급보다 더 해 준 선수는 ' + sn(va.best)).replace('sn-h', 'sn-h l') + '<p class="sm">점선보다 위에 있으면 받는 주급보다 좋은 평점을 냈어요.</p>' + box(va.html, 'tape b') + '</section>' : '',
        w != null || tb != null ? part('남은 돈', '', [w != null ? ['주급 예산 ' + E(per(m.wageBudget)) + '에서 ' + jo(per(m.wages), '을', '를') + ' 써요', w, 'r'] : null, tb != null ? ['이적 예산 ' + E(m.transferBudgetStart || '') + '에서 ' + E(m.transferBudget || '') + ' 남았어요', tb, ''] : null].filter(Boolean).map(r => '<div class="sn-m"><p><span>' + r[0] + '</span><b>' + Math.round(r[1]) + '%</b></p>' + bar(r[1], r[2]) + '</div>').join('')) : '',
        va && va.two ? stick('여름에 팔지 말 것', va.two.map(sn).join(', ') + ', 주급에 비해 평점이 가장 높은 두 명이에요.' + (va.two.filter(p => H.months(S, p.contract) < 13).map(p => ' ' + sn(p) + '의 계약은 1년 안에 끝나요.').join('')), '', .4) : '']];
    }
    function value(c) {
      const A = c.sq.filter(p => p.wage > 0 && p.rating > 0 && p.apps >= c.min); if (A.length < 8) return null;
      const w = W - 40, h = 366, q = p => Math.sqrt(p.wage), x0 = Math.min(...A.map(q)), x1 = Math.max(...A.map(q)), y0 = Math.min(...A.map(p => p.rating)), y1 = Math.max(...A.map(p => p.rating)), X = v => 62 + (v - x0) / (x1 - x0 || 1) * (w - 92), Y = v => 26 + (y1 - v) / (y1 - y0 || 1) * (h - 92);
      const mx = avg(A, q), my = avg(A, p => p.rating), sx = sum(A, p => (q(p) - mx) ** 2), b = sx ? sum(A, p => (q(p) - mx) * (p.rating - my)) / sx : 0, fit = v => my + b * (v - mx), S1 = A.slice().sort((a, z) => z.rating - fit(q(z)) - a.rating + fit(q(a))), best = S1[0], P = A.map(p => ({ p, x: X(q(p)), y: Y(p.rating) }));
      for (let k = 0; k < 30; k++) P.forEach((a, i) => P.forEach((z, j) => { if (j <= i) return; const dx = z.x - a.x, o = 34 - (Math.hypot(dx, z.y - a.y) || 1); if (o > 0) { const s = dx >= 0 ? 1 : -1; a.x = cut(a.x - s * o / 2, 62, w - 20); z.x = cut(z.x + s * o / 2, 62, w - 20); } }));
      const B = P.map(a => [a.x - 21, a.y - 21, a.x + 21, a.y + 21]), lab = P.map((a, i) => { const t = lastName(a.p.name), l = len(t, 14); for (const [x, y, k] of a.p === best ? [] : [[a.x + 25, a.y + 5, 'start'], [a.x - 25, a.y + 5, 'end'], [a.x, a.y + 36, 'middle'], [a.x, a.y - 25, 'middle']]) { const s = k === 'start' ? x : k === 'end' ? x - l : x - l / 2, r = [s, y - 13, s + l, y + 3]; if (r[0] < 40 || r[2] > w || r[3] > h - 24 || B.some((z, j) => j !== i && r[0] < z[2] && r[2] > z[0] && r[1] < z[3] && r[3] > z[1])) continue; B.push(r); return T_(x, y, E(t), { a: k }); } return ''; });
      const bp = P.find(a => a.p === best), right = bp.x > w / 2, step = y1 - y0 > .8 ? .5 : .2, tk = Array.from({ length: 12 }, (_, i) => Math.ceil(y0 / step) * step + i * step).filter(v => v <= y1);
      return { best, two: S1.slice(0, 2), html: svg(w, h, tk.map(v => '<path d="M44 ' + f1(Y(v)) + 'H' + w + '" stroke="' + LN + '"/>' + T_(2, Y(v) + 5, v.toFixed(1), { c: SUB })).join('') + '<path d="M' + f1(X(x0)) + ' ' + f1(Y(fit(x0))) + 'L' + f1(X(x1)) + ' ' + f1(Y(fit(x1))) + '" stroke="' + GREY + '" stroke-width="2" stroke-dasharray="6 6"/>' + lab.join('') + P.map(a => dot(a.p, a.x, a.y, 38)).join('') + ring(bp.x, bp.y, 25, 24) + hw(right ? bp.x - 34 : bp.x + 34, bp.y + 4, '최고 가성비', { a: right ? 'end' : 'start' }).replace('<text', '<text paint-order="stroke" stroke="#fffefa" stroke-width="6"') + T_(62, h - 6, '주급 ' + money(c.S, x0 * x0), { c: SUB }) + T_(w, h - 6, money(c.S, x1 * x1), { a: 'end', c: SUB })) };
    }

    function honours(c) {
      const { S, sq, info } = c, a = S.achievements || {}, OF = new Set(S.awards || []), L = (S.awards || []).concat(S.clubAwards || []).filter((x, i, Z) => x && x.winner && x.winner !== '—' && Z.findIndex(y => y && y.name === x.name && y.winner === x.winner && y.detail === x.detail) === i), M = L.filter(x => sqOf(c, x.winner)), off = L.filter(x => !sqOf(c, x.winner)), won = L.filter(x => OF.has(x)).length, Y = (S.seasonLines || []).filter(s => s && s.club === S.club && s.played > 0 && ok(s.points)), st = S.status || {};
      if (!Y.some(s => s.season === S.season) && st.played > 0 && ok(c.me.points)) Y.push({ season: S.season, division: S.division, pos: c.me.pos, points: c.me.points, played: c.me.played, won: c.me.won });
      const Z = Y.slice(-6), now = Z.find(s => s.season === S.season), ppg = s => s.points / s.played, old = Z[Z.indexOf(now) - 1], C = (a.categories || []).filter(k => k && k.total > 0).sort((x, y) => y.earned / y.total - x.earned / x.total), cnt = {}; M.forEach(x => { const k = cleanName(x.winner); cnt[k] = (cnt[k] || 0) + 1; });
      const who = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0], COL = ['#f0c14f', '#a9cdf0', '#b4dcab', '#f5b3c0'], H4 = 388, wr = s => s.won / s.played;
      const years = () => { const w = W - 40, mx = Math.max(2, ...Z.map(ppg)), s = w / Z.length, bw = Math.min(110, s * .72); return svg(w, H4, Z.map((q, i) => { const x = i * s + (s - bw) / 2, h = ppg(q) / mx * (H4 - 110), on = q === now; return '<g><rect x="' + f1(x) + '" y="' + f1(H4 - 54 - h) + '" width="' + f1(bw) + '" height="' + f1(h) + '" fill="url(#snp' + (on ? 'r' : 'k') + ')"/>' + hw(x + bw / 2, H4 - 66 - h, ppg(q).toFixed(2), { s: 42, c: on ? RED : INK, a: 'middle' }) + (q.pos && h > 44 ? '<rect x="' + f1(x + bw / 2 - 28) + '" y="' + f1(H4 - 42 - h) + '" width="56" height="28" rx="4" fill="#fffefa"/>' + T_(x + bw / 2, H4 - 22 - h, q.pos + '위', { a: 'middle', w: 800, s: 16 }) : '') + T_(x + bw / 2, H4 - 30, E(q.season), { a: 'middle', w: 700 }) + T_(x + bw / 2, H4 - 9, E(clip(String(q.division || '').replace(/^EFL /, ''), s, 14)), { a: 'middle', c: SUB }) + tip(E(q.season) + ' ' + run(q)) + '</g>'; }).join('') + '<path d="M0 ' + (H4 - 53) + 'H' + w + '" stroke="' + INK + '" stroke-width="2"/>'); };
      const cup = (S.trophies || []).filter(t => t && (t.seasons || []).includes(S.season)), ups = (S.careerSeasons || []).filter(s => s && /승격/.test(s.outcome || '')).length;
      return [[top(cup.length ? E(cup[0].name) : won ? '시상대에' : L.length ? '야고비가 뽑은' : '기록으로 남은', cup.length ? (cup.length > 1 ? '트로피 ' + cup.length + '개!' : '우승!') : won ? won + '번 섰다!' : L.length ? '올해의 이름.' : '시즌.', [who ? jo(who, '이', '가') + ' ' + (cnt[who] > 1 ? cnt[who] + '번 불려 가장 많이 불렸어요.' : '먼저 불렸어요.') : '', L.length > won ? (won ? '게임의 공식 개인상이 ' + won + '번, ' : '') + '야고비가 기록으로 뽑은 이름이 ' + (L.length - won) + '번이에요.' : ''].filter(Boolean).join(' ') || E(info.summary || '')),
        cup.length > 1 ? stick(cup.map(t => E(t.name)).join(', ') + ' 우승!', '올해 진열장에 들어온 트로피예요.', '', -.5) : '',
        M.length ? '<div class="sn-aw">' + M.slice(0, 4).map((x, i) => { const p = sqOf(c, x.winner); return '<figure class="sn-ph tape ' + ['', 'b', 'g', ''][i] + '" style="--r:' + [-1.2, .9, .8, -.9][i] + 'deg"' + person(p) + '>' + face(p, 112) + '<div><span style="background:' + COL[i] + '">' + E(x.name) + '</span><b class="sn-h">' + sn(p) + '</b><small>' + E(x.detail || '') + '</small></div></figure>'; }).join('') + '</div>' : '',
        off.length ? box('<div class="sn-cl">' + c.crest(c.us || { team: S.club }, 62) + '<div>' + h2(E(off[0].name)) + '<p>' + E([cleanName(off[0].winner), off[0].detail].filter(Boolean).join(', ')) + (off.length > 1 ? '<br>' + off.slice(1, 3).map(x => E(x.name + ' ' + cleanName(x.winner))).join(', ') : '') + '</p></div></div>', 'st bl', -.4) : '',
        C.length > 3 ? part('많이 채운 업적', ok(a.codexEarned) && a.codexTotal ? a.codexTotal + '개 가운데 ' + a.codexEarned + '개를 모았어요' : '', C.slice(0, 4).map((k, i) => '<div class="sn-k"><b>' + E(k.label) + '</b>' + bar(100 * k.earned / k.total, i ? '' : 'r') + '<span>' + k.earned + ' / ' + k.total + '</span></div>').join('')) : ''],
      [Z.length > 1 && now ? '<section>' + h2(Z.length + '시즌을 나란히 놓으면', '리그 한 경기에서 딴 평균 승점').replace('sn-h', 'sn-h l') + box(years(), 'tape g') + '</section>' : '',
        now ? pair(old && old.pos && now.pos ? stick(now.pos < old.pos ? '작년 ' + old.pos + '위에서 ' + now.pos + '위로' : now.pos > old.pos ? '작년보다 아래인 ' + now.pos + '위' : '작년과 같은 ' + now.pos + '위', (old.division === now.division ? '같은 대회에서 경기당 ' : '대회가 달라졌고, 경기당 ') + '<b>' + Math.abs(ppg(now) - ppg(old)).toFixed(2) + '점</b>을 ' + (ppg(now) >= ppg(old) ? '더' : '덜') + ' 땄어요.', '', -.6) : '', Z.length > 1 && ok(now.won) ? stick('승률은 ' + Z.length + '시즌 중 ' + (1 + Z.filter(s => wr(s) > wr(now)).length) + '등', '<b>' + Math.round(100 * wr(now)) + '%</b>예요. ' + Y.length + '시즌을 이 팀과 보냈어요.', 'p', .6) : '') : '',
        part('내 감독 인생', '', nums([ok(S.trophyTotal) ? ['커리어 트로피', S.trophyTotal, '개', '모든 구단'] : null, ok(parseInt(a.score, 10)) ? ['업적 점수', parseInt(a.score, 10), '점', '이번 시즌'] : null, ok(a.codexEarned) ? ['모은 업적', a.codexEarned, '개', a.codexTotal ? a.codexTotal + '개 가운데' : ''] : null, ups ? ['승격', ups, '번', '모든 시즌'] : null]))]];
    }

    function club(c) {
      const { S, info, P } = c, q = S.crowd || {}, f = S.fans || {}, x = S.extras || {}, pc = q.capacity > 0 && q.average > 0 && q.average <= q.capacity ? q.average / q.capacity : null, po = (f.posts || []).filter(Boolean).map(t => typeof t === 'string' ? t : t.text || '').filter(t => t && t.length < 60).slice(0, 2), dif = ok(q.average) && ok(q.expected) ? Math.round(q.average - q.expected) : null, bd = H.board(S.board || {}), ai = (S.ai || {}).column, pn = P.find(p => p.t.startsWith('시즌 칼럼') && p.body && p.body.length > 120);
      const paras = ai && ai.title && Array.isArray(ai.paragraphs) ? ai.paragraphs.filter(Boolean) : null, txt = (paras || []).join('').length, cols = paras ? '<p class="hd"><b>시즌 칼럼</b><b>' + E(ai.columnist || '') + '</b></p><h3>' + E(ai.title).replace(/, /, ',<br>') + '</h3><div class="tx' + (txt > 520 ? ' sm' : '') + '">' + paras.slice(0, 5).map(t => '<p>' + E(t) + '</p>').join('') + '</div>' : pn ? '<p class="hd"><b>시즌 칼럼</b><b>' + E(pn.s || '') + '</b></p><div class="da-in">' + pn.body + '</div>' : ''; if (cols && pn) pn.used = 1;
      const seats = () => { const w = W, rows = 7, n = 36, off = Math.round((1 - pc) * rows * n), hole = new Set(); for (let i = 0; i < off; i++) hole.add((i * 97 + 31) % (rows * n)); let k = 0, o = ''; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const a = Math.PI * (1 - i / (n - 1)), v = hole.has(k++); o += '<circle cx="' + f1(w / 2 + Math.cos(a) * (190 + r * 21)) + '" cy="' + f1(194 - Math.sin(a) * (70 + r * 19)) + '" r="6.3" fill="' + (v ? '#fdf9ec' : '#8e1f3b') + '" stroke="#8e1f3b" stroke-width="1.4"/>'; } return svg(w, 202, o + '<rect x="' + f1(w / 2 - 120) + '" y="150" width="240" height="44" fill="#a9d9a0" stroke="#4d7f47" stroke-width="2"/><path d="M' + f1(w / 2) + ' 150V194" stroke="#4d7f47" stroke-width="2"/>'); };
      const B = [['전체 좌석', q.capacity, 'k'], ['평균 관중', q.average, 'r'], ['예상 관중', q.expected, '']].filter(b => b[1] > 0), mx = Math.max(1, ...B.map(b => b[1])), empty = pc == null ? 0 : Math.round(100 * (1 - pc));
      const ax = o => '<div class="sn-ax">' + (o.axes || []).filter(a => a && ok(a.value)).slice(0, 3).map(a => '<div><span class="' + (a.rightWins ? '' : 'on') + '">' + E(a.left) + '</span><i><u style="left:' + cut(a.value * 100, 4, 96) + '%"></u></i><span class="' + (a.rightWins ? 'on' : '') + '">' + E(a.right) + '</span></div>').join('') + '</div>', persona = (o, t) => o && o.name ? '<section>' + h2(t + ' ' + E(o.name)) + '<p>' + E(o.text || '') + '</p>' + ax(o) + '</section>' : '';
      const sup = x.rival && x.rival.played ? x.rival : null;
      return [[top(q.average > 0 ? '경기마다' : '팬과 구단,', q.average > 0 ? N(Math.round(q.average)) + '명!' : '함께한 시즌.', [dif ? '예상보다 ' + N(Math.abs(dif)) + '명이 ' + (dif > 0 ? '더' : '덜') + ' 왔어요.' : '', E(f.text || '')].filter(Boolean).join(' ')),
        q.best > 0 ? '<section class="sn-tk tape" style="--r:-.6deg"><div><small>홈 경기 입장권</small><b class="sn-h">가장 많이 온 날' + (q.bestOpp ? ', ' + E(q.bestOpp) + '전' : '') + '</b><p>' + N(q.best) + '명' + (q.capacity > 0 && q.best >= q.capacity ? ', 빈자리가 하나도 없었어요.' : '이 왔어요.') + '</p></div><div>' + c.crest(c.us || { team: S.club }, 60) + (pc != null ? '<b>평균 ' + Math.round(pc * 100) + '%<br>찬 관중석</b>' : '') + '</div></section>' : '',
        pc != null ? part(empty ? '빈자리는 백 자리에 ' + empty + '자리' : '빈자리가 없었다', '', seats()) : '',
        B.length > 1 ? '<section>' + B.map(b => '<div class="sn-k"><b>' + b[0] + '</b>' + bar(100 * b[1] / mx, b[2]) + '<span>' + N(b[1]) + '</span></div>').join('') + '</section>' : '',
        nums([ok(f.mood) ? ['팬 온도', f.mood, '점', E(f.label || '')] : null, q.full > 0 && q.homeGames ? ['거의 다 찬 날', q.full, '경기', '홈 ' + q.homeGames + '경기 중'] : null, sup ? [E(clip(sup.team || '라이벌', 100, 14)) + ' 상대', sup.won + '-' + sup.drawn + '-' + sup.lost, '', '승, 무, 패'] : null, bd.overall ? ['이사회', '<span class="w">' + E(clip(bd.overall, 150, 31)) + '</span>', '', '시즌 평가'] : null])],
      [cols ? box(cols, 'np tape', .4) : '', S.paper && S.paper.headline ? box(h2(E(clip(S.paper.headline, W - 60, 33))) + '<p>' + E(S.paper.lead || S.paper.subhead || '') + '</p>', 'st bl', -.5) : '', pair(persona(x.style, '우리 축구는'), persona(x.manager, '감독은')),
        pair(...po.map((t, i) => box('<p class="sn-h say">“' + E(t) + '”</p><p class="sm">팬 광장에서</p>', 'st ' + ['p', 'gr'][i], [-1, .9][i])))]];
    }

    const ahead = S => (S.next || []).filter(x => x && x.opp && (!x.date || !S.gameDate || x.date >= S.gameDate));
    function coming({ S, T, crest }, g) {
      return g.length ? '<div class="sn-3">' + g.slice(0, 3).map((x, i) => { const t = T.find(q => q.team === x.opp) || { team: x.opp, logo: x.logo }, m = (x.meetings || [])[0]; return '<section class="sn-c st tape ' + ['', 'bl b', 'bl g'][i] + '" style="--r:' + [-1, .7, -.6][i] + 'deg" data-da-game="' + (S.next || []).indexOf(x) + '" tabindex="0" role="button"><b>' + [day(x.date), x.home == null ? '' : x.home ? '홈' : '원정'].join(' ') + '</b>' + crest(t, 56) + '<strong class="sn-h">' + E(x.opp) + '</strong><small>' + (t.pos ? '지금 ' + t.pos + '위' : E(x.comp || '')) + '</small>' + (m && ok(m.gf) ? '<em class="sn-h r' + m.res + '">지난번 ' + m.gf + ':' + m.ga + ' ' + ({ W: '승', D: '무', L: '패' }[m.res] || '') + '</em>' : '') + '</section>'; }).join('') + '</div>': '';
    }
    function next(c) {
      const { S, T, us, me, st, done, sq } = c, g = ahead(S), g0 = g[0], o = T.find(t => t.team === g0?.opp && t !== us), left = st.remaining > 0 ? st.remaining : 0, form = t => t.form ? sum([...t.form.slice(-5)], x => x === 'W' ? 3 : x === 'D' ? 1 : 0) : null;
      const K = o && us ? [['순위', t => t.pos, 0, '위'], ['승점', t => t.points, 1, '점'], ['경기당 득점', t => (t.gf / t.played).toFixed(2), 1, ''], ['경기당 실점', t => (t.ga / t.played).toFixed(2), 0, ''], ['최근 5경기 승점', form, 1, '점']].filter(k => ok(k[1](us)) && ok(k[1](o))) : [], win = k => { const a = +k[1](us), b = +k[1](o); return a === b ? 0 : (k[2] ? a > b : a < b) ? 1 : -1; }, best = K.filter(k => win(k) > 0).length;
      const inj = (S.injuries || []).filter(x => x && x.player), Ct = sq.filter(p => /^\d{4}/.test(p.contract || '')), YR = [...new Set(Ct.map(p => p.contract.slice(0, 4)))].sort().slice(0, 5), per2 = Math.max(6, Math.floor((W - 92) / 70)), pw = L => Math.min(92, Math.floor((W - 92) / Math.max(1, L)) - 4), ol = Ct.filter(p => p.contract.slice(0, 4) === YR[0]);
      return [[top(g0 ? '다음은 ' + E(g0.opp) + ',' : '다음 시즌을', g0 ? (left && left < 6 ? '꼭 이기자!' : '가 보자!') : '준비하자!', [g0 ? [day(g0.date), g0.home == null ? '' : g0.home ? '홈' : '원정', E(g0.comp || '')].filter(Boolean).join(' ') + ' 경기예요.' : '', left ? '남은 리그 경기는 ' + left + '경기예요.' : ''].filter(Boolean).join(' ')),
        coming(c, g),
        K.length > 2 ? box(h2(E(g0.opp) + (jong(g0.opp) ? '과' : '와') + ' 비교', best ? K.length + '가지 중 ' + best + '가지에서 앞서요' : '앞서는 게 아직 없어요') + '<table class="sn-v"><thead><tr><th>' + E(S.club) + '</th><th></th><th>' + E(g0.opp) + '</th></tr></thead><tbody>' + K.map(k => { const w = win(k); return '<tr><td><span class="' + (w > 0 ? 'hl' : '') + '">' + k[1](us) + k[3] + '</span></td><td>' + k[0] + '</td><td><span class="' + (w < 0 ? 'hl' : '') + '">' + k[1](o) + k[3] + '</span></td></tr>'; }).join('') + '</tbody></table>') : '',
        inj.length ? part('돌아올 선수', inj.length > 4 ? '모두 ' + inj.length + '명' : '', '<div class="sn-in">' + inj.slice(0, 4).map(x => { const p = sqOf(c, x.player); return '<div' + (p ? person(p) : '') + '>' + face(p || { name: x.player }, 50) + '<div><b>' + E(lastName(cleanName(x.player))) + '</b><small>' + E(x.what || '부상') + '</small></div><em class="sn-h">' + E(x.duration || '') + '</em></div>'; }).join('') + '</div>') : ''],
      [thisYear(S, done), YR.length ? '<section>' + h2('계약이 끝나는 해', YR[0] + '년에 ' + ol.length + '명이에요').replace('sn-h', 'sn-h l') + YR.map((y, i) => { const L = Ct.filter(p => p.contract.slice(0, 4) === y).sort((a, b) => (b.minutes || 0) - (a.minutes || 0)), n = L.length > per2 ? per2 - 1 : L.length, w = pw(Math.min(per2, L.length)); return '<div class="sn-y' + (i ? '' : ' on') + '"><b class="sn-h">' + y + '년</b><div>' + L.slice(0, n).map(p => '<span' + person(p) + ' style="width:' + w + 'px">' + face(p, 44) + '<small>' + E(clip(lastName(p.name), w, 14)) + '</small></span>').join('') + (L.length > n ? '<span class="mo">+' + (L.length - n) + '명</span>' : '') + '</div></div>'; }).join('') + '</section>' : '']];
    }
    const CH = { home, table, players, market, honours, club, next }, DROP = { home: ['시즌 흐름', '월별 기록'], table: ['승점 경쟁', '승점 사다리', '상대 순위별'], players: ['공격 포인트', '올해의 선수'], market: ['주급과 평점', '이적료 비교', '예산 현황'], honours: ['수상 명단', '분야별 달성'], club: ['홈 관중', '팬 한마디'], next: ['다가오는 경기', '계약 끝나는 해', '첫 상대와 비교'] };

    // ── the book. One drawing unit is one CSS pixel times --z, so letters and pictures grow with the window together
    const DW = 1600, DH = 1010; let Z = 1, BW = DW, one = false;
    function measure(w) {
      const vw = w || document.documentElement.clientWidth || innerWidth, vh = w ? Math.max(720, innerHeight) : innerHeight; one = vw < 1180;
      Z = one ? cut(vw / 900, .8, 1) : cut(Math.min(vw / DW, vh / DH), .86, 2.2); if (!one && vw / Z < 1360) Z = vw / 1360;
      BW = Math.floor(one ? vw / Z : Math.min(vw / Z, 1860)); W = one ? BW - 118 - 60 : Math.floor((BW - 118 - 142) / 2);
      return Math.floor(vh / Z);
    }
    const ROOMS = [['now', '홈', '#f6c843'], ['matches', '매치센터', '#f08d6a'], ['squad', '선수단', '#8ccf95'], ['insights', '분석실', '#8bb6e8'], ['market', '이적시장', '#c4a4e2'], ['lobby', '기록실', '#f2a7b8'], ['club', '클럽하우스', '#c3c8cf']];
    function page(S, key, info, w) {
      if (!window.YG.mods.recappen) H.load('recappen', () => window.YG.mods.recappen.then(() => { const v = document.querySelector('#view-review:has(>.sn)'); if (v) fit(v); }));   // the handwriting, once
      const vh = measure(w), me = league(S), st = S.status || {}, T = (S.table || []).filter(t => t && t.pos > 0).sort((a, b) => a.pos - b.pos), us = T.find(t => t.mine || t.team === S.club), sq = (S.squad || []).filter(p => p && p.name); seed = 7; uid = 0;
      const G0 = D ? D.games(S) : [], X = D ? D.read(S, key === 'players' && !w) : {}, F = D ? D.flow(S, us || me, T, X) : null, min = Math.max(3, Math.round((me.played || 0) * .3));
      const url = t => t.team === S.club && S.hasCrest && S.club === state.data?.club ? '/img/crest?v=' + encodeURIComponent(S.club) : Number.isSafeInteger(+t.logo) && +t.logo > 0 ? '/img/club/' + +t.logo : '';
      const crest = (t, z) => { const u = url(t); return '<span class="sn-cr" style="width:' + z + 'px;height:' + z + 'px">' + (u ? '<img src="' + E(u) + '" alt="" decoding="async" onerror="this.remove()">' : '') + '</span>'; };
      const bx = document.createElement('template'); bx.innerHTML = info.html;
      const P = [...bx.content.querySelectorAll('.da-box')].filter(b => !b.parentElement.closest('.da-box')).map(el => { const h = el.querySelector(':scope>header'), b = el.querySelector(':scope>.da-in'); return { el, t: (h?.querySelector('b')?.textContent || '').trim(), s: (h?.querySelector('span')?.textContent || '').trim(), body: b ? b.innerHTML : null, c: b ? b.className : '' }; });
      const by = k => sq.filter(p => +p[k] > 0).sort((a, b) => b[k] - a[k] || (b.apps || 0) - (a.apps || 0)), c = { P, S, me, us, st, done: final(S), T, sq, G: G0.length === me.played ? G0 : [], F, X, crest, by, min, info, rated: by('rating').filter(p => (p.apps || 0) >= min) };
      let R; try { R = info.deep ? info.deep({ top, h2, box, part, pair, nums, hw, ring, MARK, person, face, W, E }) : CH[key](c); (DROP[key] || []).forEach(t => P.forEach(p => { if (p.t.startsWith(t)) p.used = 1; })); } catch (e) { console.warn('[note]', key, e); R = [[top(E(S.club), '', E(info.summary || ''))], []]; }
      const side = (L, k) => '<div class="sn-pg ' + k + '">' + L.filter(Boolean).join('') + '</div>', rest = w ? [] : P.filter(p => !p.used && (p.body == null ? p.el.textContent.trim() : p.body !== '—' && !/^<p class="da-msg">/.test(p.body)));
      return '<article class="sn sk-' + key + (one ? ' one' : '') + (w ? ' mini' : '') + '" style="--z:' + Z.toFixed(4) + ';width:' + BW + 'px;--w:' + W + 'px;--h:' + (vh - 66 - 28) + 'px"><svg class="sn-d" width="0" height="0" aria-hidden="true">' + DEFS + '</svg><nav class="sn-rm" aria-label="다른 방으로">' + ROOMS.map(r => (w ? '<b' : '<button type="button" data-rvlive="' + r[0] + '"') + ' class="' + (r[0] === 'lobby' ? 'on' : '') + '" style="--c:' + r[2] + '">' + r[1] + (w ? '</b>' : '</button>')).join('') + '</nav><div class="sn-bk">' + side(R[0], 'l') + '<i class="sn-rg" aria-hidden="true"></i>' + side(R[1], 'r') + '</div>' +
        (rest.length || !w && info.extra ? '<details class="sn-all"' + (state.snOpen ? ' open' : '') + '><summary><h2>모든 기록</h2><span>' + E(rest.map(p => p.t).filter(Boolean).slice(0, 6).join(', ')) + '</span><b></b></summary>' + (info.extra ? '<div class="sn-ex">' + info.extra + '</div>' : '') + '<div>' + rest.map(p => p.body == null ? '<div class="sn-p">' + p.el.outerHTML + '</div>' : '<div class="sn-p' + (/da-roster/.test(p.c) || p.body.length > 9000 ? ' full' : '') + '"><header><h3>' + E(p.t) + '</h3><span>' + E(p.s) + '</span></header><div class="' + p.c + '">' + p.body + '</div></div>').join('') + '</div></details>' : '') + '</article>';
    }

    let tm, sz = '';
    function fit(v) {   // a page with little on it keeps its pieces together, a full one is brought down to one screen where the letters stay readable
      const el = v.querySelector('.sn'); if (!el) return; const nav = v.querySelector('.sn-nav'); v.style.setProperty('--z', Z.toFixed(4)); nav.style.width = BW + 'px';
      // a page left half empty (before the season, after the last game) takes panels from 모든 기록 as long as they fit
      const R = [...el.querySelectorAll('.sn-all .sn-p:not(.full)')], tall = p => sum([...p.children], k => k.offsetHeight) + (p.children.length - 1) * 30;
      if (!one) el.querySelectorAll('.sn-pg').forEach(p => {
        const h0 = el.querySelector('.sn-bk').clientHeight - 40; if (h0 - tall(p) < 250) return;
        for (const q of R.slice()) { const home = q.parentElement, at = q.nextSibling; if (!q.querySelector('header') || /아직 확인된 기록이 없어요/.test(q.textContent)) continue; q.classList.add('sn-c'); p.appendChild(q); if (tall(p) > h0 || q.scrollWidth > q.clientWidth + 2) { q.classList.remove('sn-c'); home.insertBefore(q, at); } else R.splice(R.indexOf(q), 1); }
        if (!p.children.length) p.innerHTML = '<section class="sn-c st tape" style="--r:.6deg">' + h2('아직 빈 쪽이에요') + '<p>경기를 치르면 여기에 기록이 적혀요.</p></section>';
      });
      const all = el.querySelector('.sn-all'); if (all && !all.querySelector('.sn-p,.sn-ex')) all.remove(); else if (all) all.querySelector('summary span').textContent = [...all.querySelectorAll('h3')].map(h => h.textContent).slice(0, 6).join(', ');
      el.querySelectorAll('.sn-pg').forEach(p => { const n = p.children.length, full = sum([...p.children], k => k.offsetHeight) + (n - 1) * 16, room = p.clientHeight - full; const g = n > 1 ? room / (n - 1) + 16 : 0; p.style.gap = Math.floor(Math.max(16, Math.min(86, g))) + 'px'; p.classList.toggle('few', g > 86); });
      if (one) return; const need = (el.querySelector('.sn-bk').offsetHeight + 66 + 28) * Z, k = innerHeight / need;
      if (k < 1 && k > .84 && Z * k >= .86) { const z = Z * k; v.style.setProperty('--z', z.toFixed(4)); el.style.setProperty('--z', z.toFixed(4)); }
    }
    function run2(v) {
      const el = v.querySelector('.sn'); if (!el) return; fit(v); sz = document.documentElement.clientWidth + 'x' + innerHeight;
      window.YG.mods.recappen?.then(() => { if (v.isConnected) fit(v); });
      el.querySelector('.sn-all')?.addEventListener('toggle', e => { state.snOpen = e.target.open; });
      if (!run2.on) { run2.on = 1; window.addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => { if (document.body.classList.contains('sn-on') && sz !== document.documentElement.clientWidth + 'x' + innerHeight) redraw(); }, 220); }); }
    }
    return { page, run: run2, css: CSS };
  };
  const CSS = `#view-review :is(.sn,.sn-nav){--da-bg:#fdf9ec;--da-card:#fffefa;--da-text:#23262d;--da-dim:#62645f;--da-edge:#cbc2a8;--da-gold:#1d3fae;--da-win:#c3262e;--da-loss:#62645f;--da-tint:#f3e9cf;--da-soft:#f7f0dc;--da-size:15px;--sg:30px;color-scheme:light}
body.da-open.sn-on{background:#a5714a!important;background-image:none!important}
body.da-open.sn-on :is(header.top,#v6rooms,#v6bar,aside.side,.v6bar,#rsubs,#v6news,#v6alerts,#v6how,.foot,.rail,.v6crumb){display:none!important}
body.da-open.sn-on :is(.layout,.content,#main){display:block!important;width:100%!important;max-width:none!important;margin:0!important;padding:0!important;background:none!important;border:0!important;min-height:100vh!important;overflow:visible!important}
body.da-open.sn-on .content::before,body.da-open.sn-on .content::after,body.da-open.sn-on::before,body.da-open.sn-on::after,body.da-open.sn-on #main::before,body.da-open.sn-on #main::after{display:none!important}
body.da-open.sn-on #view-review{display:block!important;padding:0!important;height:auto!important;min-height:100vh;overflow:visible!important;background:#a5714a repeating-linear-gradient(0deg,#0000 0 11px,#7d4d2a18 11px 12px,#0000 12px 29px,#ffffff0e 29px 31px)!important}
html body.da-open.sn-on :is(#pt,#pxStage){display:none!important}
.sn,.sn-nav,.sn-end{font-family:YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif;color:#23262d;font-size:15px;line-height:1.45;font-variant-numeric:tabular-nums;letter-spacing:0;word-break:keep-all}
article.sn{position:relative;margin:0 auto;padding:0 96px 28px 22px;zoom:var(--z)}
.sn *,.sn-nav *{box-sizing:border-box}.sn :is(h1,h2,h3,p,dl,dd,dt,ul,ol,figure){margin:0;padding:0}.sn ul{list-style:none}.sn :is(em,i){font-style:normal}
.sn .sn-h{font-family:SnPen,YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif;font-weight:400;letter-spacing:0}
.sn svg{display:block;max-width:100%;overflow:visible}.sn svg path:not([fill]){fill:none}.sn svg path{stroke-linecap:round;stroke-linejoin:round}.sn .sn-d{position:absolute}
.sn [data-pid],.sn [data-da-game]{cursor:pointer}.sn :is([data-pid],[data-da-game],button):focus-visible{outline:3px solid #1d3fae;outline-offset:2px;border-radius:4px}
#view-review .sn-nav{position:relative;z-index:30;zoom:var(--z,1);margin:0 auto;height:66px;padding:18px 122px 0 48px;display:flex;align-items:center;gap:10px;font-size:15px}
#view-review .sn-nav::before{content:"";position:absolute;inset:10px 88px 0 12px;background:#5f2c1b;border-radius:16px 16px 0 0;z-index:-2}#view-review .sn-nav::after{content:"";position:absolute;inset:18px 96px 0 22px;background:#fdf9ec;border-radius:10px 10px 0 0;border-bottom:2px solid #23262d;z-index:-1;clip-path:none}
#view-review .sn-nav button{font:inherit;background:none;border:0;box-shadow:none;color:#4b4e54;cursor:pointer;min-height:0;white-space:nowrap}
.sn-nav>div:first-child{display:flex;gap:12px;align-items:center;white-space:nowrap}.sn-nav strong{font-size:18px;font-weight:800}#view-review .sn-nav .x{color:#1d3fae;font-weight:700;padding:6px 0}
.sn-nav .ch{display:flex;align-self:flex-end;min-width:0}#view-review .sn-nav .ch button{padding:0 12px;height:38px;border-radius:7px 7px 0 0;font-weight:600}#view-review .sn-nav .ch button:hover{background:#efe6cd;color:#23262d}#view-review .sn-nav .ch .on{background:#23262d!important;color:#fff!important}
#view-review .sn-nav .da-tools{min-height:0;margin-left:auto;padding:0;gap:6px;justify-content:flex-end;flex-wrap:nowrap;background:none;border:0}#view-review .sn-nav .da-heading{display:none}
#view-review .sn-nav .da-tools :is(summary,select,.da-look,.da-one){font:inherit;font-weight:600;background:#fffdf5;border:1px solid #cfc7b1;color:#23262d;padding:5px 11px;min-height:0;height:auto;border-radius:7px;letter-spacing:0;box-shadow:none;white-space:nowrap}#view-review .sn-nav select{field-sizing:content;width:auto;max-width:190px}
#view-review .sn-nav :is(.da-tools summary:hover,.da-tools select:hover,.da-look:hover,.da-one:hover){background:#f3e9cf}#view-review .sn-nav .da-tools option{background:#fffdf5;color:#23262d}
#view-review .sn-nav .da-share summary{background:#1d3fae;border-color:#1d3fae;color:#fff}#view-review .sn-nav .da-share summary:hover{background:#17338d}
#view-review .sn-nav .da-tools details>div{background:#fffefa;border:1px solid #cfc7b1;border-radius:9px;padding:6px;box-shadow:0 10px 26px #0003}#view-review .sn-nav .da-tools details button{display:block;width:100%;text-align:left;border-radius:6px;padding:9px 12px;height:auto;color:#23262d}#view-review .sn-nav .da-tools details button:hover{background:#f3e9cf}
.sn-bk{position:relative;min-height:var(--h);display:flex;justify-content:space-between;padding:14px 32px 26px 34px;background:#fdf9ec;border-radius:0 0 10px 10px;box-shadow:3px 3px 0 #ece4cd,6px 6px 0 #e2d8bd}
article.sn::before{content:"";position:absolute;inset:0 88px 18px 12px;background:#5f2c1b;border-radius:0 0 16px 16px}
.sn-bk::before{content:"";position:absolute;left:calc(50% + 1px);top:0;bottom:0;width:70px;margin-left:-35px;background:linear-gradient(90deg,#0000,#3c2a1020 48%,#3c2a1026 52%,#0000)}
.sn-rg{position:absolute;left:calc(50% + 1px);top:18px;bottom:20px;width:34px;margin-left:-17px;background:repeating-linear-gradient(#0000 0 6px,#8b9098 6px 8px,#e9ebee 8px 11px,#9da2aa 11px 14px,#0000 14px 58px)}
.sn-pg{position:relative;width:var(--w);display:flex;flex-direction:column;gap:16px;justify-content:space-between}.sn-pg>*{flex:none}.sn-pg.few{justify-content:flex-start}
.sn-pg.r>:first-child.tape{margin-top:16px}
.sn-rm{position:absolute;right:8px;top:-22px;width:88px;z-index:1}#view-review .sn-rm :is(button,b){display:grid;place-items:center;font:700 14px/1.2 YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif;letter-spacing:0;width:78px;height:74px;margin:0 0 9px;padding:0 4px;border:0;border-radius:0 9px 9px 0;background:var(--c);color:#23262d;box-shadow:2px 2px 4px #0002;cursor:pointer;min-height:0;white-space:nowrap}#view-review .sn-rm :is(.on,button:hover){width:88px}
.sn h1{font-size:66px;line-height:1;color:#23262d}.sn h1 em,.sn .pen em{color:#c3262e}.sn h2{font-size:33px;line-height:1.08;color:#23262d}.sn h2.l{font-size:40px}.sn h2 small{font:500 14px/1.4 YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif;color:#62645f;margin-left:8px}.sn .sm,.sn small{font-size:14px;color:#62645f}.sn-lead{font-size:17px;margin-top:6px!important}
.sn-2{display:flex;gap:18px}.sn-2>*{flex:1;min-width:0}.sn-2.ph>.sn-ph{flex:0 0 252px}.sn-3{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:8px}
.tape{position:relative}.tape::before{content:"";position:absolute;top:-10px;left:50%;margin-left:-42px;width:84px;height:21px;background:#f3a9b5c9;transform:rotate(-2deg);z-index:2}.tape.b::before{background:#9cc4ecc9}.tape.g::before{background:#a9d9a0c9}
.sn-c{background:#fffefa;padding:16px 20px;box-shadow:0 2px 9px #00000022;transform:rotate(var(--r,0deg))}.sn-c.st{background:#ffe469;box-shadow:0 4px 10px #0000001f;font-size:16px}.sn-c.st.bl{background:#cfe4fb}.sn-c.st.gr{background:#d6efcd}.sn-c.st.p{background:#ffd0d8}.sn-c.st>p{margin-top:4px}.sn-c .big{font-size:30px;font-weight:800;line-height:1.3}.sn-c .pen{font-size:27px;margin-top:12px!important}.sn-c .say{font-size:33px;line-height:1.1}
.sn-c.old{background:#f3e9cf repeating-linear-gradient(#0000 0 35px,#cfc09455 35px 36px);border-left:26px solid #e6d8b4}.sn-hw{display:flex;justify-content:space-between;align-items:center;gap:14px}.sn-hw>b{font-size:42px;line-height:1;color:#c3262e;transform:rotate(-5deg);border:3px solid #c3262e;border-radius:50%;padding:13px 22px 9px;white-space:nowrap}
.old li{display:flex;align-items:center;gap:16px;padding:9px 0;border-bottom:1px dashed #cbbf9b}.old li:last-child{border:0}.old li>div:not(.fs){flex:1;min-width:0}.old li b{display:block;font-size:16.5px}.old li small{display:block}.old li strong{max-width:47%;text-align:right;color:#1d3fae;font-weight:700}.old .fs{display:flex;padding-left:9px}.old .fs>span{margin-left:-9px}
.ck{width:27px;height:27px;border:2px solid #23262d;border-radius:5px;position:relative;flex:none}.sn .ck svg{position:absolute;left:-1px;top:-13px;width:40px;height:40px;max-width:none}.ck path{stroke:#c3262e}
.sn-f{position:relative;display:inline-block;flex:none;border-radius:50%;overflow:hidden;background:#e6d8b4;vertical-align:top}.sn-f i{position:absolute;inset:0;display:grid;place-items:center;font-weight:800;color:#62645f}.sn-f img{position:relative;display:block;width:100%;height:100%;object-fit:cover;object-position:50% 0}
.sn-ph{background:#fff;padding:9px 9px 6px;box-shadow:0 4px 11px #0000002b;text-align:center;transform:rotate(var(--r,0deg))}.sn-f.xl{display:block;width:100%;height:224px;border-radius:0;background:#efe3c6}.sn-f.xl i{font-size:90px;color:#c9b98e}.sn-2.ph>.sn-ph{display:flex;flex-direction:column}.sn-2.ph .sn-f.xl{flex:1 0 224px;max-height:270px}.sn-ph figcaption{margin-block:auto!important;font-size:26px;line-height:1.15;margin-top:5px}
.sn-n{display:grid;grid-template-columns:repeat(var(--n),1fr)}.sn-n div{border-left:1px solid #d5ccb3;padding-left:14px;min-width:0}.sn-n div:first-child{border:0;padding:0}.sn-n dt,.sn-n dd:last-child{color:#62645f;font-size:14px;font-weight:500}.sn-n .sn-h{font-size:47px;line-height:1.06;white-space:nowrap}.sn-n .w{font-size:31px}.sn-n .sn-h i{font:600 16px YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif;margin-left:2px}
.sn-b{height:15px;background:#ebe3cc}.sn-b i{display:block;height:100%;background:repeating-linear-gradient(115deg,#1d3fae 0 3px,#4c69c6 3px 6px)}.sn-b.r i{background:repeating-linear-gradient(115deg,#c3262e 0 3px,#db6167 3px 6px)}.sn-b.k i{background:repeating-linear-gradient(115deg,#8f8b7e 0 3px,#b3ae9f 3px 6px)}
.sn-m{margin-top:12px}.sn-m p{display:flex;justify-content:space-between;gap:12px;margin-bottom:4px}.sn-m p span{color:#4b4e54}.sn-m p span b{color:#23262d}.sn-k{display:grid;grid-template-columns:104px 1fr 66px;gap:12px;align-items:center;margin-top:10px}.sn-k span{text-align:right;font-weight:600}
.sn-t{width:100%;border-collapse:collapse}#view-review .sn-t td,#view-review .sn-v td{font-size:16px}#view-review .sn-t th,#view-review .sn-v th{font-size:14px}.sn-t :is(td,th){padding:7px 6px;text-align:right;border-bottom:1px solid #ddd5bd;color:#23262d}.sn-t tr:last-child td{border:0}.sn-t th{font-weight:600;color:#62645f;font-size:14px}.sn-t :is(td,th):nth-child(2){text-align:left}.sn-t td span{display:flex;gap:8px;align-items:center}.sn-t td b{font-weight:500}.sn-t .me :is(td,b){font-weight:800}.sn-t .me b,.sn .hl{background:linear-gradient(#0000 45%,#ffe469 45% 92%,#0000 92%);padding:0 3px;font-weight:800}
.sn-cr{display:inline-grid;place-items:center;flex:none}.sn-cr img{width:100%;height:100%;object-fit:contain}
.sn-g{display:flex;gap:30px;margin-top:10px}.sn-g>div{flex:1;min-width:0}.sn-g>div>p{display:grid;grid-template-columns:1fr 62px 62px;gap:8px;text-align:center;font-size:14px;color:#62645f}.sn-g>div>div{display:grid;grid-template-columns:24px 1fr 62px 62px;gap:8px;align-items:center;height:var(--rh);border-bottom:1px solid #ddd5bd}.sn-g>div>div>span:nth-child(2){overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sn-g i{text-align:center}.sn-g b{font-size:25px;line-height:1;color:#5e5c55}.sn .rW{color:#c3262e}.sn .rD{color:#1d3fae}.sn-g b.rW{border:2px solid #c3262e;border-radius:50%;padding:3px 9px 0;display:inline-block}
.sn-ga>div{display:flex;align-items:center;gap:12px;margin-top:9px}.sn-ga>div>b{width:104px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sn-ga span:last-child{flex:1;display:flex;align-items:center;height:26px;font-weight:800;color:#fff;line-height:26px}.sn-ga :is(i,u):not(.sn-f i){background:#c3262e;padding-left:8px;text-decoration:none;min-width:22px}.sn-ga u{background:#1d3fae!important}.sn-ga em{font-size:30px;color:#23262d;margin-left:10px}
.sn-xi{position:relative}.sn-xi>svg{position:absolute;inset:0}.sn-xi>span{position:absolute;transform:translate(-50%,-46px);width:120px;text-align:center;line-height:1.3}.sn-xi .sn-f{border:3px solid #fff;box-shadow:0 2px 6px #0004}.sn-xi .on .sn-f{border-color:#c3262e}.sn-xi b{display:block}.sn-xi b{background:#fffefa;width:fit-content;margin:0 auto;padding:0 4px}.sn-xi em{display:block;font-size:25px;line-height:.9;color:#1d3fae}.sn-xi .on em{color:#c3262e}.sn-c:has(>.sn-xi){padding:14px 16px;margin-top:14px}section>.sn-c.tape{margin-top:18px}
.sn-l li{display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed #cbc2a8}.sn-l li:last-child{border:0}.sn-l li>b{min-width:78px;font-size:16px}.sn-l li>p{flex:1;font-size:16px}.sn-l li>div:nth-child(2){flex:1;min-width:0}.sn-l li>div b{display:block;font-size:16px}.sn-l small{display:block}.sn-l i.sn-h{font-size:27px;color:#1d3fae}.sn-l em{font-size:38px;line-height:1;color:#c3262e}.sn-l .r{min-width:74px;text-align:right}
.sn-kv{display:flex;justify-content:space-between;gap:12px;padding-top:7px;font-size:16px}.sn-kv.sum{border-top:2px solid #23262d;margin-top:10px;align-items:baseline}.sn-kv.sum strong{font-size:40px;line-height:1.1;color:#c3262e}.sn-c .ct{text-align:center;border-bottom:2px dashed #aaa38f;padding-bottom:8px}.sn-c.st .sn-b{margin:5px 0 0}.sn-c.st.gr>p{margin-top:12px}.sn-2>.slip{align-self:flex-start}
.sn-aw{display:grid;grid-template-columns:1fr 1fr;gap:26px 22px;margin-top:8px}.sn-aw .sn-ph{display:flex;gap:15px;align-items:center;text-align:left;padding:12px}.sn-aw .sn-ph>div{min-width:0}.sn-aw .sn-ph span:not(.sn-f){display:inline-block;font-weight:800;padding:3px 10px;border-radius:12px}.sn-aw b{display:block;font-size:34px;line-height:1.1;margin-top:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sn-aw small{color:#23262d;font-weight:700}.sn-cl{display:flex;gap:20px;align-items:center}
.sn-tk{display:flex;background:#8e1f3b;color:#fff;box-shadow:0 4px 11px #0003;transform:rotate(var(--r))}.sn-tk>div:first-child{flex:1;padding:16px 24px}.sn-tk>div:last-child{width:150px;border-left:3px dashed #ffffff88;display:grid;place-items:center;align-content:center;gap:4px;text-align:center;padding:10px}.sn .sn-tk small{color:#ffd77a;font-weight:700}.sn-tk b.sn-h{display:block;font-size:42px;line-height:1.15}.sn-tk p{font-size:16.5px}
.sn-c.np{background:#f1eee6;padding:24px 30px}.np .hd{display:flex;justify-content:space-between;border-bottom:3px double #23262d;padding-bottom:8px}.np h3{font-size:38px;font-weight:800;line-height:1.25;letter-spacing:-.5px;margin:18px 0}#view-review .np .da-in{font-size:16.5px;line-height:1.75;padding:14px 0 0}#view-review .np .da-in :is(h3,h2,.t,b:first-child){line-height:1.3}.np .tx{column-count:2;column-gap:26px;font-size:17px;line-height:1.7}.np .tx.sm{font-size:15px;line-height:1.6}.np .tx p+p{margin-top:12px}
.sn-ax>div{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;margin-top:12px;color:#62645f}.sn-ax .on{color:#23262d;font-weight:800}.sn-ax i{height:3px;background:#b9b19a;position:relative}.sn-ax u{position:absolute;top:-7px;width:17px;height:17px;margin-left:-8px;border-radius:50%;background:#c3262e}
.sn-3 .sn-c{text-align:center;padding:16px 10px 12px}.sn-3 b,.sn-3 small{display:block}.sn-3 .sn-cr{margin:10px auto 4px;display:grid}.sn-3 strong{display:block;font-size:36px;line-height:1.1}.sn-3 small{color:#23262d!important}.sn-3 em{font-size:26px;color:#5e5c55}
.sn-v{width:100%;border-collapse:collapse;margin-top:6px;font-size:16px}.sn-v :is(td,th){padding:7px 4px;border-bottom:1px solid #ddd5bd;text-align:center;color:#23262d}.sn-v :is(td,th):first-child{text-align:left}.sn-v :is(td,th):last-child{text-align:right}.sn-v th{color:#62645f;font-weight:600;font-size:14px}.sn-v tr:last-child td{border:0}
.sn-in{display:grid;grid-template-columns:1fr 1fr;gap:12px 34px;margin-top:8px}.sn-in>div{display:flex;gap:12px;align-items:center}.sn-in>div>div{flex:1;min-width:0}.sn-in :is(b,small){display:block}.sn-in b{font-size:16px}.sn-in em{font-size:30px;color:#c3262e}
.sn-y{display:flex;gap:14px;align-items:center;border-bottom:1px solid #ddd5bd;padding:9px 0 7px}.sn-y>b{font-size:32px;width:78px;flex:none}.sn-y.on>b{color:#c3262e}.sn-y>div{display:flex;gap:4px;flex:1}.sn-y span:not(.sn-f){width:60px;text-align:center}.sn-y small{display:block;font-size:14px!important;color:#23262d!important;white-space:nowrap}.sn-y .mo{align-self:center;font-weight:700}
.sn.one .sn-bk{flex-direction:column;gap:40px;padding:14px 30px 26px}.sn.one :is(.sn-rg,.sn-bk::before),.one .sn-bk::before{display:none}
.sn-end{background:none;padding:18px 20px 40px;text-align:center;color:#fff}#view-review .sn-end button{font:inherit;font-weight:700;background:none;border:0;box-shadow:none;color:#fff;cursor:pointer;min-height:0;padding:8px 14px}#view-review .sn-end .n{font-size:24px}#view-review .sn-end button:hover{text-decoration:underline}.sn-end p{color:#ffe9c9}
.sn-all{position:relative;margin:26px 0 0;padding:20px 32px 6px 34px;background:#fdf9ec;border-radius:10px}.sn h3{color:#23262d}

@media (max-width:1400px){.sn-nav strong{display:none}#view-review .sn-nav .ch button{padding:0 8px}#view-review .sn-nav{gap:6px}#view-review .sn-nav .da-tools{gap:4px}#view-review .sn-nav .da-tools :is(summary,select,.da-look,.da-one){padding:5px 8px}}
@media (max-width:1179px){#view-review .sn-nav{height:104px;flex-wrap:wrap;row-gap:4px;padding-top:20px}.sn-nav .ch{order:3;width:100%}}
#view-review .sn .sn-c.np .da-in{font-size:17px;line-height:1.75;padding:14px 0 0}

.sn-pg .sn-p{overflow:visible;content-visibility:visible}
.rv-shot.note{background:#a5714a!important;margin:0!important;border-radius:22px!important}.sn.mini{padding-top:22px}.sn.mini .sn-bk{border-radius:10px;padding-top:30px}.sn.mini::before{top:10px;border-radius:16px}.sn.mini .sn-rm{top:46px}
.sn-all{border-top:1px solid #cbc2a8;padding-top:calc(28px*1);content-visibility:auto;contain-intrinsic-size:auto 90px}.sn-all summary{display:flex;align-items:baseline;gap:18px;cursor:pointer;list-style:none;padding-bottom:calc(28px*1)}.sn-all summary::-webkit-details-marker{display:none}.sn-all summary span{color:#62645f;flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.sn-all summary b{font-weight:700;border:1.5px solid #23262d88;border-radius:6px;padding:8px 18px;white-space:nowrap}.sn-all summary b::before{content:"펼치기"}.sn-all[open] summary b::before{content:"접기"}.sn-all summary:hover b{background:#23262d;color:#fdf9ec}.sn-all summary:focus-visible{outline:3px solid #1d3fae}.sn-all>.sn-cols{columns:2;column-gap:var(--sg)}
.sn-p{min-width:0;break-inside:avoid;margin-bottom:calc(40px*1);overflow-x:auto}.sn-p>header{display:flex;align-items:baseline;gap:14px;justify-content:space-between;border-bottom:3px solid #cbc2a8;padding-bottom:9px;margin-bottom:6px}.sn-p h3{font-size:1.2em;font-weight:800;color:#23262d}.sn-p>header span{color:#62645f;text-align:right}
#view-review .sn .da-in :is(small,p,span,em):not(.gf *){font-size:max(14px,1em)}#view-review .sn-ex *{font-size:inherit}#view-review .sn-ex>*{margin:0;background:none;border:0;padding:0}.sn-ex{margin-bottom:calc(28px*1);display:grid;gap:12px}
.sn :is(.da-in,.sn-ex){--ink:#23262d;--sub:#62645f;--ln:#ddd5bd;--blue:#1d3fae;--good:#c3262e;--bad:#62645f;--ga:#c3262e;--gb:#1d3fae;--t:#fdf9ec}
#view-review .sn .da-in{font-size:inherit;color:var(--ink);overflow:visible;max-height:none;padding:0;display:block}
#view-review .sn .da-in table{width:100%;border-collapse:collapse;background:none;border:0;font-size:1em;table-layout:auto}
#view-review .sn .da-in thead,#view-review .sn .da-in thead tr,#view-review .sn .da-in tr{background:none!important}
#view-review .sn .da-in th{position:static;background:none!important;color:var(--sub)!important;font-weight:500;font-size:.94em;text-align:right;padding:.4em .55em;border:0;white-space:nowrap}
#view-review .sn .da-in td{border:0;border-top:1px solid var(--ln);padding:.52em .55em;text-align:right;height:auto;color:var(--ink);background:none!important;font-weight:450;line-height:1.35}
#view-review .sn .da-in :is(th,td):first-child{text-align:left;padding-left:0}
#view-review .sn .da-in :is(th,td):last-child{padding-right:0}
#view-review .sn .da-in th button{all:unset;cursor:pointer;color:inherit}
#view-review .sn .da-in tr:hover td{color:var(--blue)}
#view-review .sn .da-in .mine td{font-weight:680;background:#f3e9cf!important}
#view-review .sn .da-in .mine td:first-child{padding-left:10px}
#view-review .sn .da-in .mine td:last-child{border-radius:0 10px 10px 0;padding-right:10px}
#view-review .sn .da-in .do-people :is(th,td):nth-child(2),#view-review .sn .da-in .do-fixtures :is(th,td):nth-child(2),#view-review .sn .da-in .do-rank :is(th,td):nth-child(2),#view-review .sn .da-in .do-deals :is(th,td):is(:nth-child(2),:nth-child(3)),#view-review .sn .da-in .da-squad :is(th,td):nth-child(2){text-align:left}
#view-review .sn .da-in :is(.do-gold,.do-text,.do-win,.do-loss,.do-dim,strong,b){font-weight:620;background:none}
#view-review .sn .da-in :is(b,strong).do-gold{color:var(--ink)}
#view-review .sn .da-in :is(b,strong).do-text{color:var(--ink)}
#view-review .sn .da-in b.do-win{color:var(--good)}
#view-review .sn .da-in b.do-loss{color:var(--bad)}
#view-review .sn .da-in b.do-dim{color:var(--sub);font-weight:500}
#view-review .sn .da-in :is(.do-kv,.da-pair){display:flex;justify-content:space-between;align-items:center;gap:14px;padding:.62em 0;border:0;border-top:1px solid var(--ln);margin:0;background:none;color:var(--ink)}
#view-review .sn .da-in :is(.do-kv,.da-pair)>span{color:var(--sub)}
#view-review .sn .da-in>:first-child:is(.do-kv,.da-pair){border:0}
#view-review .sn .da-in .do-note{color:var(--sub);font-size:.94em;margin:12px 0 0;padding:0;border:0;background:none}
#view-review .sn .da-in .do-lead{font-size:1.32em;font-weight:660;letter-spacing:-.03em;line-height:1.35;margin:0 0 12px;color:var(--ink);background:none;border:0;padding:0}
#view-review .sn .da-in p{color:#34373d;line-height:1.62;margin:0 0 10px}
#view-review .sn .da-in .do-post{font-size:1.12em;font-weight:550;padding:.6em 0;border:0;border-top:1px solid var(--ln);background:none;color:var(--ink)}
#view-review .sn .da-in .do-game{display:flex;gap:14px;align-items:center;padding:.42em 0;color:var(--ink);background:none;border:0}
#view-review .sn .da-in .do-game>span{color:var(--sub);min-width:3.4em}
#view-review .sn .da-in .do-game>b{margin-left:auto}
#view-review .sn .da-in .do-bar{display:grid;grid-template-columns:minmax(6.5em,1.05fr) 2fr auto auto;gap:14px;align-items:center;padding:.5em 0;border:0;background:none;color:var(--ink)}
#view-review .sn .da-in .do-bar>span{white-space:normal;overflow:visible;line-height:1.25}
#view-review .sn .da-in .do-track{display:block;height:10px;background:#ebe3cc;overflow:hidden;min-width:40px;border:0}
#view-review .sn .da-in .do-track>i{display:block;height:100%;background:#a8a28f}
#view-review .sn .da-in .do-track>i.do-gold{background:linear-gradient(90deg,var(--ga),var(--gb))}
#view-review .sn .da-in .do-track>i.do-win{background:#c3262e}
#view-review .sn .da-in .dp-bar{display:grid;grid-template-columns:minmax(9em,1.3fr) 1.5fr auto;gap:14px;align-items:center;padding:.52em 0;color:var(--ink);margin:0}
#view-review .sn .da-in .dp-bar>i{height:10px;background:#ebe3cc;overflow:hidden;display:block}
#view-review .sn .da-in .dp-bar u{display:block;height:100%;background:#c3262e}
#view-review .sn .da-in .dp-bar.good u{background:#1d3fae}
#view-review .sn .da-in .dp-bar.bad u{background:#c3262e}
#view-review .sn .da-in meter{accent-color:#c3262e;flex:1;max-width:46%;height:12px}
#view-review .sn .da-in button:is(.do-link,[data-rvpage]){background:none;border:0;color:var(--blue);padding:8px 14px 0 0;font-weight:500;min-height:0}
#view-review .sn .da-in .do-form b{display:inline-grid;place-items:center;width:1.55em;height:1.55em;border-radius:50%;font-size:.84em;margin-left:3px;background:#ebe3cc!important;color:#34373d!important}
#view-review .sn .da-in .do-form b.do-win{background:#c3262e!important;color:#fdf9ec!important}
#view-review .sn .da-in .do-form b.do-loss{background:none!important;box-shadow:inset 0 0 0 1.5px #62645f;color:#34373d!important}
#view-review .sn .da-in :is(td,td *){font-size:inherit}
#view-review .sn .da-in td:has(.gf,img):first-child{white-space:nowrap}
#view-review .sn .da-in td button{all:unset;cursor:pointer}
#view-review .sn .da-in :is(th,td).wd{text-align:left}
#view-review .sn .da-in td small{color:var(--sub);font-weight:450}
#view-review .sn .da-in td img{display:inline-block;vertical-align:middle;width:1.7em;height:1.7em;object-fit:contain;margin:0 .55em 0 0;border-radius:0}
#view-review .sn .da-in tr>td:first-child{border-left:0;box-shadow:none}
#view-review .sn .da-in tr{outline:0;box-shadow:none}
#view-review .sn .da-in tr::before{display:none}
#view-review .sn .da-in .do-bar{grid-template-columns:minmax(0,1.1fr) 2fr minmax(3.4em,auto) minmax(2.6em,auto)}
#view-review .sn .da-in .do-bar>b{text-align:right}
#view-review .sn .da-in .dp-bar{grid-template-columns:max-content minmax(60px,1fr) 4.4em}
#view-review .sn .da-in .dp-bar b{text-align:right}
#view-review .sn .da-in .dp-bar>span{min-width:12.6em;color:var(--ink)}
#view-review .sn .da-in :is(.do-link,[data-rvpage]){display:block;text-align:left;margin:0;width:auto;align-self:flex-start;font-size:1em}
#view-review .sn .da-in .dp-scatter{height:clamp(320px,26vw,560px);flex:none;background:linear-gradient(20deg,#c3262e12,#fff0 40%,#1d3fae14);border-left:1px solid #cbc2a8;border-bottom:1px solid #cbc2a8;margin:0 0 14px 3.4em;width:auto;font-size:1em}
#view-review .sn .da-in .dp-scatter :is(em,b){font-size:.94em}
#view-review .sn .da-in .dp-scatter>em{left:-3.6em}
#view-review .sn .da-in .dp-scatter span img{width:34px;height:34px}
#view-review .sn .da-in .dp-scatter :is(.good,.bad) img{width:56px;height:56px}
#view-review .sn .da-in .dp-tops{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--sg)}
#view-review .sn .da-in .dp-tops span{display:block;border:0;border-top:3px solid #cbc2a8;border-radius:0;background:none;padding:14px 0 0;position:relative;min-height:0}
#view-review .sn .da-in .dp-tops .me{border-color:var(--blue)}
#view-review .sn .da-in .dp-tops :is(small,b,em){display:block;font-size:1em;font-style:normal;color:var(--sub);margin:0;padding-right:4.6em;white-space:normal}
#view-review .sn .da-in .dp-tops b{font-size:1.4em;font-weight:660;letter-spacing:-.035em;color:var(--ink);padding-right:3.3em}
#view-review .sn .da-in .dp-tops img{position:absolute;right:0;top:14px;width:4em;height:4em;border-radius:50%;object-fit:cover;object-position:50% 0;background:#f3e9cf}
#view-review .sn .da-in .dp-form{display:flex;gap:4px;height:clamp(34px,2.8vw,58px);margin:4px 0 0}
#view-review .sn .da-in .dp-form i{flex:1;height:100%;background:#c3262e;opacity:1;margin:0}
#view-review .sn .da-in .dp-form .w{background:#c3262e}
#view-review .sn .da-in .dp-form .l{background:#a8a28f;height:58%;align-self:flex-end}
#view-review .sn .da-in .dp-form .d{background:#d3a21d;height:78%;align-self:flex-end}
#view-review .sn .da-in .dp-facts{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:var(--sg);margin-top:26px;height:auto}
#view-review .sn .da-in .dp-facts>*{display:block;text-align:left;border:0;background:none;padding:0;color:var(--sub);font-size:1em;line-height:1.3;height:auto;position:static}
#view-review .sn .da-in .dp-facts b{display:block;width:auto;height:auto;border-radius:0;background:none;font-size:clamp(28px,2.3vw,50px);font-weight:690;letter-spacing:-.05em;color:var(--ink);line-height:1.2;position:static}
#view-review .sn .da-in .dp-cols{display:grid;grid-template-columns:1fr 1fr;gap:clamp(30px,3vw,70px);height:clamp(250px,17vw,360px);width:100%}
#view-review .sn .da-in .dp-cols>div{display:flex;gap:clamp(8px,1vw,22px);align-items:flex-end;height:100%;width:100%;min-width:0;border:0;padding:0;background:none}
#view-review .sn .da-in .dp-cols>div>div{flex:1;min-width:0;height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) 34px auto;justify-items:center;position:relative}
#view-review .sn .da-in .dp-cols i{width:min(100%,74px);align-self:end;background:#c3262e;grid-row:2;position:static}
#view-review .sn .da-in .dp-cols>div:first-child i{background:#1d3fae}
#view-review .sn .da-in .dp-cols .soon i{background:#c3262e!important}
#view-review .sn .da-in .dp-cols b{grid-row:1;font-size:1.35em;font-weight:680;color:var(--ink);position:static;margin-bottom:6px}
#view-review .sn .da-in .dp-cols span{grid-row:3;display:flex;position:static;justify-content:center;align-items:center;height:34px}
#view-review .sn .da-in .dp-cols span img{width:28px;height:28px;border-radius:50%;margin:0 -4px;border:2px solid var(--t);background:#f3e9cf;object-fit:cover}
#view-review .sn .da-in .dp-cols small{grid-row:4;font-size:.96em;color:var(--sub);white-space:nowrap;position:static}
#view-review .sn .da-in .dp-scatter{flex:1 0 clamp(320px,26vw,560px)}
#view-review .sn .da-in .dp-scatter .good img{border-color:#1d3fae}
#view-review .sn .da-in .dp-scatter .bad img{border-color:#a8a28f}
#view-review .sn .da-in .dp-scatter span b{position:absolute;top:calc(100% + 1px);left:50%;transform:translateX(-50%);text-shadow:0 0 4px #fdf9ec,0 0 4px #fdf9ec}
#view-review .sn .da-in .dp-ladder .me :is(b,small,em),#view-review .sn .da-in .dp-ladder .me{color:#23262d}
#view-review .sn .da-in .dp-axis :is(b,small,span){font-size:1em}
#view-review .sn .da-in .do-dim:not(b){font-size:1em;color:var(--sub)}
#view-review .sn-ex .merit-top{display:flex;flex-wrap:wrap;gap:10px 26px;align-items:center;border:0;background:none;padding:0;color:var(--sub)}
#view-review .sn-ex .merit-top button{all:unset;cursor:pointer;display:flex;gap:8px;color:var(--ink);font-weight:600}
#view-review .sn-ex .merit-top button b{color:var(--blue)}
#view-review .sn-ex .merit-top button:focus-visible{outline:3px solid #c3262e;border-radius:6px}
.sn-all{border-top:1px solid #cbc2a8;padding-top:calc(28px*1)}.sn-all summary{display:flex;align-items:baseline;gap:18px;cursor:pointer;list-style:none;padding-bottom:calc(28px*1)}.sn-all summary::-webkit-details-marker{display:none}.sn-all summary span{color:#62645f;flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.sn-all summary b{font-weight:700;border:1.5px solid #23262d88;border-radius:6px;padding:8px 18px;white-space:nowrap}.sn-all summary b::before{content:"펼치기"}.sn-all[open] summary b::before{content:"접기"}.sn-all summary:hover b{background:#23262d;color:#fdf9ec}.sn-all summary:focus-visible{outline:3px solid #1d3fae}.sn-all>div:last-child{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:calc(38px*1) var(--sg);align-items:start}.sn-p{min-width:0;overflow-x:auto;content-visibility:auto;contain-intrinsic-size:auto 300px}.sn-p.full{grid-column:1/-1}.sn-p>header{display:flex;align-items:baseline;gap:14px;justify-content:space-between;border-bottom:3px solid #cbc2a8;padding-bottom:9px;margin-bottom:8px}.sn-p h3{font-size:1.2em;font-weight:800;color:#23262d}.sn-p>header span{color:#62645f;text-align:right}
#view-review .sn .da-in .do-form b{font-size:max(13.5px,.84em)}#view-review .sn .da-in .dp-facts>*{white-space:normal;overflow:visible;text-overflow:clip}
#view-review .sn .da-in em.up{color:#c3262e}`;
})();
