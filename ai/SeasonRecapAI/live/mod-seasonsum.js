/* season-sum-v1 · what the broadcast-style looks of the 시즌 결산 share (mod-seasontile.js, mod-seasoncard.js, mod-seasonair.js, mod-seasonstudio.js):
   the season worked out once as plain figures, the pieces they draw with, the page frame and the '모든 기록' panels.
   The league reads and sums come from mod-seasondata.js. Every tile is designed at one size and drawn as large as its place allows:
   inside a tile write 24u instead of 24px. A figure that is not known leaves its tile out and the others take the room. No chances or odds here. */
(function () {
  'use strict';
  window.YG.mods.seasonsum = function (H) {
    const { esc: E, N, league, person, cleanName, lastName, final, state, redraw } = H, D = H.data;
    const ok = v => v != null && v !== '' && Number.isFinite(+v), sum = (L, f) => L.reduce((n, x) => n + (+f(x) || 0), 0), cut = (v, a, b) => Math.max(a, Math.min(b, v));
    const same = (a, b) => cleanName(a || '') === cleanName(b || ''), pid = p => /^\d+$/.test(String(p?.id ?? '')) ? p.id : null, sn = p => lastName(p?.name || '') || '—';
    const pts = r => r === 'W' ? 3 : r === 'D' ? 1 : 0, KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], num = n => KO[n] || n + '';
    const mon = d => +String(d).slice(5, 7), day = d => d ? mon(d) + '월 ' + +String(d).slice(8, 10) + '일' : '', signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
    const jong = w => { const s = String(w).trim().slice(-1), c = s.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? c % 28 > 0 : /(?:[013678lmnp]|[lmn]e|ng|ck|[aeio]k|tt|bb)$/i.test(String(w).trim()); }, jo = (w, a, b) => w + (jong(w) ? a : b);
    const wdl = r => r ? (r.w ? r.w + '승 ' : '') + (r.d ? r.d + '무 ' : '') + (r.l ? r.l + '패' : '') || '0승' : '', short = t => String(t || '').replace(/^(UEFA|잉글랜드|EFL(?= (?:챔피언십|리그))) /, '').replace(/([가-힣]) (리그|컵)$/, '$1$2'), per = t => String(t || '').replace(/\s*p\/w/i, '');

    // ── sizes: about how wide a line of heavy letters runs, in em
    const em = t => [...String(t)].reduce((n, c) => n + (c > '⿿' ? .86 : /[ .,:'’il|1]/.test(c) ? (c === '1' ? .45 : .26) : /[A-ZmwMW%£€]/.test(c) ? .72 : /[-−–]/.test(c) ? .45 : .59), 0);
    const fit = (t, z, w) => Math.floor(Math.min(z, w / Math.max(.5, em(t)))), clip = (t, w, z) => { t = String(t || ''); z *= 1.06; if (em(t) * z <= w) return t; const all = t; while (t.length > 2 && em(t + '…') * z > w) t = t.slice(0, -1); const at = Math.max(all.slice(0, t.length + 1).search(/ · (?!.* · )/), all.slice(0, t.length + 1).search(/[.!?](?= )(?!.*[.!?] )/) + 1); return at > t.length * .4 ? all.slice(0, at) : t.trim() + '…'; };   // a whole part or sentence that fits reads better than a cut word
    // a name keeps every letter: first smaller, and only past that cut (html, so never inside an svg text)
    const nm = (t, w, z, min = .62) => { t = String(t || ''); const q = w / Math.max(1, (em(t) - .2 * (t.match(/[frtjI]/g) || []).length) * z * 1.02); return q >= 1 ? E(t) : '<bdi style="font-size:' + Math.max(min, q).toFixed(3) + 'em">' + E(q >= min ? t : clip(t, w / min, z)) + '</bdi>'; };
    const U = s => s.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))');

    // ── the season as figures
    function read(S, key, info, w) {
      const me = league(S), st = S.status || {}, T = (S.table || []).filter(t => t && t.pos > 0).sort((a, b) => a.pos - b.pos), us = T.find(t => t.mine || t.team === S.club), sq = (S.squad || []).filter(p => p && p.name);
      const G0 = D ? D.games(S) : [], X = D ? D.read(S, key === 'players' && !w) : {}, F = D ? D.flow(S, us || me, T, X) : null, G = G0.length === me.played ? G0 : [], n = me.played || 0, min = Math.max(3, Math.round(n * .3));
      const by = k => sq.filter(p => +p[k] > 0).sort((a, b) => b[k] - a[k] || (k === 'rating' && window.YG.byRate ? window.YG.byRate(a, b) : 0) || (b.apps || 0) - (a.apps || 0)), rated = by('rating').filter(p => (p.apps || 0) >= min), done = final(S), left = st.remaining > 0 ? st.remaining : 0;
      const own = (S.chart?.rounds || []).filter(r => r && /^[WDL]$/.test(r.res || '')).sort((a, b) => a.round - b.round);
      const R = G.length ? G.map(g => ({ r: g.r, gd: g.gf - g.ga, d: g.d, o: g.o, gf: g.gf, ga: g.ga, h: g.h })) : own.length === n ? own.map(r => ({ r: r.res })) : [];
      if (me.won == null && n && R.length === n && R.every(g => /^[WDL]$/.test(g.r))) {
        me.won = me.drawn = me.lost = 0;
        for (const g of R) me[g.r === 'W' ? 'won' : g.r === 'D' ? 'drawn' : 'lost']++;
      }
      R.forEach((g, i) => { g.i = i; }); const V = F && F.us.length === R.length && F.us.length > 2 && F.us.every(ok) ? F.us : null;
      const months = []; if (G.length) R.forEach(g => { const k = g.d.slice(0, 7); let m = months[months.length - 1]; if (!m || m.k !== k) months.push(m = { k, m: mon(g.d), L: [], a: g.i }); m.L.push(g); m.z = g.i; }); months.forEach(m => { m.p = sum(m.L, g => pts(g.r)); m.pos = V ? V[m.z] : null; });
      const best = months.slice().sort((a, b) => b.p - a.p || a.L.length - b.L.length)[0] || null;
      const run = f => { let b = null, s = 0; R.forEach((g, i) => { if (!f(g)) { s = i + 1; return; } if (!b || i - s + 1 > b.n) b = { n: i - s + 1, a: s, z: i }; }); if (b) { b.L = R.slice(b.a, b.z + 1); const x = b.L[0].d, y = b.L[b.n - 1].d; b.say = x ? mon(x) === mon(y) ? mon(x) + '월' : mon(x) + '월부터 ' + mon(y) + '월까지' : b.a + 1 + 'R부터 ' + (b.z + 1) + 'R까지'; } return b || { n: 0, L: [] }; };
      const W = R.filter(g => g.r === 'W' && g.o).sort((a, b) => b.gd - a.gd || b.gf - a.gf)[0], L = R.filter(g => g.r === 'L' && g.o).sort((a, b) => a.gd - b.gd || b.ga - a.ga)[0];
      // cups: the games themselves where they are known, else only how it ended
      const cups = [], put = nm => { let c = cups.find(x => same(x.name, nm)); if (!c) cups.push(c = { name: nm, short: short(nm), w: 0, d: 0, l: 0, L: [] }); return c; }, add = (c, r, g) => { c[r.toLowerCase()]++; c.L.push(g); };
      (S.cupRuns || []).filter(x => x && x.name).forEach(x => { const c = put(x.name); c.alive = x.status === 'alive'; c.won = x.status === 'winner'; c.out = x.outStage || ''; (x.games || []).filter(g => /^[WDL]$/.test(g.res || '')).forEach(g => add(c, g.res, { gf: g.gf, ga: g.ga, r: g.res, o: g.opp, d: g.date, s: g.stage })); });
      const seen = {}; (S.fixtures || []).forEach(g => { if (!g || g.l || !g.c || !/^[WDL]$/.test(g.r || '') || /친선/.test(g.c)) return; const c = put(g.c); if (seen[c.name] == null) seen[c.name] = !c.L.length; if (seen[c.name]) add(c, g.r, { gf: g.gf, ga: g.ga, r: g.r, o: g.o, d: g.d, s: g.s }); });
      (S.cups || []).filter(x => x && x.name).forEach(x => { const c = put(x.name); c.say = x.outcome || ''; if (x.winner || /우승/.test(c.say) && !/준우승/.test(c.say)) c.won = true; });
      (S.trophies || []).filter(t => t && (t.seasons || []).includes(S.season) && !same(t.name, S.division)).forEach(t => { put(t.name).won = true; });
      cups.forEach(c => { c.n = c.w + c.d + c.l; c.tail = c.won ? '우승' : c.say ? c.say.replace(/ ?탈락$/, ' 탈락') : c.alive ? '진행 중' : c.out ? c.out + ' 탈락' : ''; c.rec = c.n ? c.n + '경기 ' + wdl(c) : ''; const z = c.L.slice().sort((a, b) => String(a.d) < String(b.d) ? 1 : -1)[0]; c.end = c.won && z && /결승/.test(z.s || '결승') && !/준결승/.test(z.s || '') && z.r !== 'L' ? '결승 ' + z.gf + '-' + z.ga : ''; });
      cups.sort((a, b) => !!b.won - !!a.won || !!b.alive - !!a.alive || b.n - a.n);
      const champ = done && me.pos === 1 ? { name: short(S.division), w: me.won, d: me.drawn, l: me.lost, n, won: true, rec: n + '경기 ' + wdl({ w: me.won, d: me.drawn, l: me.lost }), end: me.points + '점' } : cups.find(c => c.won) || null;
      const all = { w: (me.won || 0) + sum(cups, c => c.w), d: (me.drawn || 0) + sum(cups, c => c.d), l: (me.lost || 0) + sum(cups, c => c.l) }; all.n = all.w + all.d + all.l;
      const pred = Number.isInteger(S.media) && S.media > 0 && S.media < 40 ? S.media : null, gap = pred && me.pos ? pred - me.pos : null, m = S.market || {}, big = L => (L || []).filter(a => a && a.player).sort((a, b) => (b.amount || 0) - (a.amount || 0));
      const c = { S, key, info, me, us, st, done, left, T, sq, F, X, V, G, R, n, by, rated, min, months, best, win: run(g => g.r === 'W'), un: run(g => g.r !== 'L'), W, L, cs: G.length ? R.filter(g => !g.ga).length : null, cups, champ, all, pred, gap, pos: n ? me.pos : null, div: short(S.division), club: S.club || '', season: S.season || '' };
      c.hi = V ? Math.min(...V) : null; c.lo = V ? Math.max(...V) : null; c.hiAt = V ? V.indexOf(c.hi) : 0; c.loAt = V ? V.indexOf(c.lo) : 0; c.when = i => R[i]?.d ? mon(R[i].d) + '월' : i + 1 + '라운드';
      c.vs = gap == null ? '' : gap ? '예상보다 ' + num(Math.abs(gap)) + ' 계단 ' + (gap > 0 ? '위' : '아래') : '예상한 순위 그대로'; c.tag = gap == null ? '' : gap ? '예상 ' + pred + '위, ' + num(Math.abs(gap)) + ' 계단 ' + (gap > 0 ? '위' : '아래') : '예상 순위 그대로';
      c.fate = H.fate ? H.fate(S) : null; c.trip = !V || c.hi === c.lo ? '' : c.loAt < c.hiAt ? c.lo + '위에서 ' + c.hi + '위까지' : c.hi + '위에서 ' + c.lo + '위까지'; c.road = !V ? '' : done ? '마지막은 ' + me.pos + '위' : '지금은 ' + me.pos + '위';
      c.goals = by('goals'); c.helps = by('assists'); c.goal = c.goals[0]; c.share = c.goal && H.goalShare ? Math.round(100 * H.goalShare(S, c.goal)) : 0; c.help = c.helps[0];
      c.goalTie = c.goals.length > 1 && +c.goal.goals === +c.goals[1].goals;
      c.helpTie = c.helps.length > 1 && +c.help.assists === +c.helps[1].assists;
      c.who = nm => nm ? sq.find(p => same(p.name, nm)) : null; c.mvp = c.who(((S.clubAwards || []).find(x => x && x.name === '시즌 MVP') || {}).winner); if (!(c.mvp?.apps > 0)) c.mvp = rated[0]; c.stars = c.mvp && rated.length ? [c.mvp].concat(rated.filter(p => p !== c.mvp)).slice(0, 5) : rated.slice(0, 5);
      // money
      const arr = big(m.arrivals), dep = big(m.departures), join = arr.map(a => c.who(a.player)).filter(p => p && p.apps > 0), share = k => { const t = sum(sq, p => p[k]); return t ? Math.round(100 * sum(join, p => p[k]) / t) : 0; }, tr = ((S.stats && S.stats.transfers) || []).filter(t => t && ok(t.spentRaw) && ok(t.receivedRaw)), mine = tr.find(t => t.mine || t.team === S.club), net = t => t.spentRaw - t.receivedRaw, nt = info?.stats?.[0]?.[1];
      const paid = sum(arr, a => a.amount), got = sum(dep, a => a.amount), A = sq.filter(p => p.wage > 0 && p.rating > 0 && p.apps >= min); let deals = [];
      if (A.length > 7) { const q = p => Math.sqrt(p.wage), mx = sum(A, q) / A.length, my = sum(A, p => p.rating) / A.length, sx = sum(A, p => (q(p) - mx) ** 2), b = sx ? sum(A, p => (q(p) - mx) * (p.rating - my)) / sx : 0; deals = A.slice().sort((x, y) => y.rating - b * q(y) - x.rating + b * q(x)).slice(0, 3); }
      const one = s => String(s || '').replace(/ (?=원)/g, '\u00a0');   // an amount and its won stay on one line
      c.money = { arr, dep, paid: one(m.paid), got: one(m.received), paidRaw: paid, gotRaw: got, net: nt && nt !== '—' && /\d/.test(nt) ? one(nt) : '', join, mins: share('minutes'), goals: sum(join, p => p.goals), deals,
        fee: a => a.loan ? '임대' : a.fee ? one(a.fee) : a.free ? '자유 이적' : '', wage: m.budgetRaw > 0 && m.wagesRaw > 0 ? { p: Math.round(100 * m.wagesRaw / m.budgetRaw), a: per(m.wages), b: per(m.wageBudget) } : null, fund: m.transferBudgetStartRaw > 0 && ok(m.transferBudgetRaw) ? { p: Math.round(100 * m.transferBudgetRaw / m.transferBudgetStartRaw), a: m.transferBudget || '', b: m.transferBudgetStart || '' } : null,
        rank: mine && tr.length > T.length * .7 && tr.filter(net).length > tr.length / 2 ? 1 + tr.filter(t => net(t) > net(mine)).length : 0, pay: p => p.wage > 0 ? per(H.money(S, p.wage)) : '' };
      // people and club
      const q = S.crowd || {}, f = S.fans || {}, x = S.extras || {}, ai = (S.ai || {}).column, pp = S.paper || {}, nw = (S.news || []).find(a => a && (a.title || a.headline));
      const post = (f.posts || []).map(t => typeof t === 'string' ? t : t?.text || '').filter(t => t && t.length < 60).slice(0, 3), rv = x.rival && x.rival.played ? x.rival : null;
      c.fan = { avg: q.average > 0 ? Math.round(q.average) : 0, cap: q.capacity > 0 ? q.capacity : 0, fill: q.capacity > 0 && q.average > 0 && q.average <= q.capacity ? Math.round(100 * q.average / q.capacity) : null, best: q.best > 0 ? q.best : 0, bestOpp: q.bestOpp || '', games: q.homeGames || 0, dif: ok(q.average) && ok(q.expected) ? Math.round(q.average - q.expected) : 0, mood: ok(f.mood) && f.mood > 0 ? Math.round(f.mood) : null, label: f.label || '', text: f.text || '', post, rival: rv, board: (H.board(S.board || {}) || {}).overall || '',
        news: pp.headline ? { t: pp.headline, s: pp.subhead || '', b: pp.lead || '', by: '신문 1면' } : nw ? { t: nw.title || nw.headline, s: nw.text || '', b: '', by: '시즌 소식' } : null, column: ai && ai.title ? { t: ai.title, b: (ai.paragraphs || []).filter(Boolean)[0] || '', by: ['시즌 칼럼', ai.columnist].filter(Boolean).join(', ') } : null, style: x.style && x.style.name ? x.style : null, coach: x.manager && x.manager.name ? x.manager : null };
      // awards, years, achievements
      const ac = S.achievements || {}, seenA = [], aw = (S.awards || []).map(a => ({ ...a, off: 1 })).concat(S.clubAwards || []).filter(a => a && a.winner && a.winner !== '—' && !seenA.includes(a.name + a.winner + a.detail) && seenA.push(a.name + a.winner + a.detail)).map(a => ({ name: a.name, who: cleanName(a.winner), p: c.who(a.winner), say: a.detail || '', off: a.off }));
      const Y = (S.seasonLines || []).filter(s => s && s.club === S.club && s.played > 0 && ok(s.points) && s.season !== S.season); if (n > 0 && ok(me.points)) Y.push({ season: S.season, division: S.division, pos: me.pos, points: me.points, played: n, now: 1 });
      c.awards = aw; c.years = Y.slice(-6); c.prev = Y.length > 1 && Y[Y.length - 1].now ? Y[Y.length - 2] : null; c.ach = { got: ac.codexEarned, of: ac.codexTotal, L: (ac.categories || []).filter(k => k && k.total > 0).sort((a, b) => b.earned / b.total - a.earned / a.total) }; c.shelf = ok(S.trophyTotal) ? +S.trophyTotal : null;
      // what comes next
      const go = (S.next || []).map((g, i) => ({ ...g, i })).filter(g => g.opp && (!g.date || !S.gameDate || g.date >= S.gameDate)).slice(0, 5); go.forEach(g => { g.t = T.find(t => t.team === g.opp) || { team: g.opp, logo: g.logo }; g.say = [day(g.date), g.home == null ? '' : g.home ? '홈' : '원정'].filter(Boolean).join(' '); g.comp = short(g.comp); const m0 = (g.meetings || [])[0]; g.last = m0 && ok(m0.gf) ? '지난번 ' + m0.gf + '-' + m0.ga + ' ' + ({ W: '승', D: '무', L: '패' }[m0.res] || '') : ''; });
      const o = go[0] && go[0].t.pos ? go[0].t : null, form = t => t.form ? sum([...String(t.form).slice(-5)], pts) : null, k = (l, fn, up, u) => { const a = +fn(us), b = +fn(o); return ok(fn(us)) && ok(fn(o)) ? { l, a, b, u, w: a === b ? 0 : (up ? a > b : a < b) ? 1 : -1 } : null; };
      const contractDay = String(S.gameDate || '').slice(0, 10);
      const con = sq.filter(p => {
        const end = String(p.contract || '').slice(0, 10);
        if (!/^\d{4}/.test(end)) return false;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(contractDay)) return true;
        return /^\d{4}-\d{2}-\d{2}$/.test(end) ? end >= contractDay : end.slice(0, 4) >= contractDay.slice(0, 4);
      }), yr = [...new Set(con.map(p => p.contract.slice(0, 4)))].sort().slice(0, 5).map(y => ({ y, L: con.filter(p => p.contract.startsWith(y)).sort((a, b) => (b.minutes || 0) - (a.minutes || 0)) }));
      c.next = { go, vs: us && o && o !== us && us.played > 0 && o.played > 0 ? [k('순위', t => t.pos, 0, '위'), k('승점', t => t.points, 1, '점'), k('경기당 득점', t => (t.gf / t.played).toFixed(2), 1, ''), k('경기당 실점', t => (t.ga / t.played).toFixed(2), 0, ''), k('최근 5경기 승점', form, 1, '점')].filter(Boolean) : [], inj: (S.injuries || []).filter(x => x && x.player).map(x => ({ p: c.who(x.player) || { name: x.player }, what: x.what || '부상', say: x.duration || '' })), yr, work: H.homework(S), marks: H.marks(S) };
      // one-rank-line-v1: where the moving rank graph stands above and below this chapter, the look's own line gives its place to the other cards
      if (key === 'table' && !w && V && H.raced && H.raced(S)) { c.V = null; c.raced = true; }
      return c;
    }

    // ── drawing pieces
    const svg = (w, h, b, st) => '<svg viewBox="0 0 ' + w + ' ' + h + '"' + (st ? ' style="' + st + '"' : '') + ' aria-hidden="true">' + b + '</svg>', f1 = v => (+v).toFixed(1);
    const line = P => 'M' + P.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L'), soft = P => P.reduce((d, b, i) => { if (!i) return 'M' + f1(b[0]) + ' ' + f1(b[1]); const a = P[i - 1], m = f1((a[0] + b[0]) / 2); return d + 'C' + m + ' ' + f1(a[1]) + ' ' + m + ' ' + f1(b[1]) + ' ' + f1(b[0]) + ' ' + f1(b[1]); }, '');
    const tx = (x, y, t, z, fill, a = 'middle', w = 700) => '<text x="' + f1(x) + '" y="' + f1(y) + '" font-size="' + z + '" font-weight="' + w + '" fill="' + fill + '" text-anchor="' + a + '">' + t + '</text>';
    const face = (p, z, st = '') => '<span class="zq-fc" style="width:' + z + 'u;height:' + z + 'u;' + st + '"><i style="font-size:' + Math.round(z * .4) + 'u">' + E((sn(p) || '?').slice(0, 1)) + '</i>' + (pid(p) != null ? '<img src="/img/face/' + pid(p) + '" alt="" decoding="async" onerror="this.remove()">' : '') + '</span>';
    const crestUrl = (S, t) => t.team === S.club && S.hasCrest && S.club === state.data?.club ? '/img/crest?v=' + encodeURIComponent(S.club) : Number.isSafeInteger(+t.logo) && +t.logo > 0 ? '/img/club/' + +t.logo : '';
    const crest = (c, t, z, st = '') => { const u = crestUrl(c.S, t || c.us || { team: c.S.club }); return '<span class="zq-cr" style="width:' + z + 'u;height:' + z + 'u;' + st + '"><i style="font-size:' + Math.round(z * .42) + 'u">' + E(String((t || c.us || { team: c.S.club }).team || '?').slice(0, 1)) + '</i>' + (u ? '<img src="' + E(u) + '" alt="" decoding="async" onload="this.previousSibling&&this.previousSibling.remove()" onerror="this.remove()">' : '') + '</span>'; };
    const chips = (L, h, r = 0, g = 6) => '<div class="zq-chip" style="gap:' + g + 'u">' + L.map(c => '<i style="' + (Array.isArray(c) ? 'flex:' + c[1] + ';' : '') + 'height:' + h + 'u;border-radius:' + r + 'u;background:' + (Array.isArray(c) ? c[0] : c) + '"></i>').join('') + '</div>';
    const bar = (p, h, r, a, b) => '<div class="zq-br" style="height:' + h + 'u;border-radius:' + r + 'u;background:' + b + '"><i style="width:' + f1(cut(p, 0, 100)) + '%;border-radius:' + r + 'u;background:' + a + '"></i></div>';
    const spark = (V, k, a, dot, ring) => { const lo = Math.min(...V), hi = Math.max(...V), P = V.map((v, i) => [10 + i / Math.max(1, V.length - 1) * 280, 10 + (v - lo) / (hi - lo || 1) * 34]); return svg(300, 54, '<path d="' + line(P) + '" fill="none" stroke="' + a + '" stroke-width="4" stroke-linejoin="round"/><circle cx="' + f1(P[k][0]) + '" cy="' + f1(P[k][1]) + '" r="8" fill="' + dot + '" stroke="' + ring + '" stroke-width="3"/>', 'width:100%'); };
    const cup = (z, c, st = '') => '<svg viewBox="0 0 40 40" style="width:' + z + 'u;height:' + z + 'u;' + st + '" aria-hidden="true"><path d="M12 8.2H6c0 6.300 2.600 9.800 8 10.600M28 8.200h6c0 6.300-2.600 9.800-8 10.600" fill="none" stroke="' + c + '" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.500 4h19c.5 9.500-1.800 16.300-7.300 18.600V28h3.300a2 2 0 0 1 2 2v1.200h-15V30a2 2 0 0 1 2-2h3.300v-5.400C12.300 20.300 10 13.500 10.500 4z" fill="' + c + '"/><path d="M20 4h9.500c.5 9.500-1.800 16.300-7.300 18.600V28H20z" fill="#000" fill-opacity=".16"/><rect x="9.500" y="32.200" width="21" height="4" rx="1.200" fill="' + c + '"/></svg>';
    // labels under or over a point of a rank line, kept inside the drawing and apart from one another
    // the words on the line of the forecast stand at the end of the chart where our own line is farther away, on its free side
    const predAt = c => { const V = c.V, n = Math.max(2, Math.round(V.length * .17)), A = V.slice(0, n), B = V.slice(-n), d = Z => Math.min(...Z.map(v => Math.abs(v - c.pred))), l = d(A) > d(B), m = sum(l ? A : B, v => v) / n; return { l, dy: m < c.pred ? 26 : -10 }; };
    const marks = (c, X, Y, W, H0) => { const used = [], L = [[c.V.length - 1, c.V[c.V.length - 1]], [c.hiAt, c.hi], [c.loAt, c.lo]].filter((a, i, Z) => !i || a[1] !== Z[0][1] && Z.findIndex(b => b[0] === a[0]) === i); return L.map((a, i) => { const x = cut(X(a[0]), 30, W - 30), hi = a[1] === c.hi, y0 = Y(a[1]); for (const y of i && hi ? [y0 - 20, y0 + 40] : [y0 + 40, y0 - 20]) if (y > 22 && y < H0 - 4 && !used.some(u => Math.abs(u[0] - x) < 62 && Math.abs(u[1] - y) < 32)) { used.push([x, y]); return { i: a[0], v: a[1], x: X(a[0]), y: y0, tx: x, ty: y }; } return { i: a[0], v: a[1], x: X(a[0]), y: y0 }; }); };
    // month names (or rounds) along the foot, thinned out where they would touch
    const foot = (c, X, min = 46) => { const L = c.months.length ? c.months.map(m => [(X(m.a) + X(m.z)) / 2, m.m + '월']) : [1, 10, 20, 30, 40].filter(r => r < c.V.length - 3).concat(c.V.length).map(r => [X(r - 1), r + 'R']); let last = -99; return L.filter(a => a[0] - last >= min && (last = a[0], true)); };

    // ── the frame
    const DW = 1600, DH = 1000;
    // a tile: f = its share of the row, w × h = the size it was designed at (inside its padding), class zq-w = a full line where the page is narrow
    const tile = (f, w, h, html, cls = '', at = '') => html ? '<section class="zq-t ' + cls + '" style="--f:' + f + ';--dh:' + h + '"' + at + '><div class="zq-b" style="--u:min(1.35px,calc(100cqw/' + w + '),calc(100cqh/' + h + '))">' + U(html) + '</div></section>' : '';
    const box = k => (f, ...L) => { L = L.filter(Boolean); return !L.length ? '' : L.length === 1 && !f ? L[0] : '<div class="' + k + '" style="--f:' + f + '">' + L.join('') + '</div>'; }, r = box('zq-r'), col = box('zq-c');
    function frame(win, look, CH) {
      let Z = 1, BW = DW, one = false, tm, sz = '';
      const root = win.document.documentElement;
      function measure(w) {
        const vw = w || root.clientWidth || win.innerWidth, vh = w ? Math.max(720, win.innerHeight) : win.innerHeight; one = vw < 1180;
        Z = one ? cut(vw / 940, .8, 1.25) : cut(Math.min(vw / DW, vh / DH), .8, 2.4); BW = Math.floor(Math.min(vw / Z, one ? 1400 : 2000)); return Math.floor(vh / Z);
      }
      function page(S, key, info, w) {
        const vh = measure(w), c = read(S, key, info, w); let R = '';
        try { R = CH[key](c); } catch (e) { console.warn('[' + look + ']', key, e); }
        const t = document.createElement('template'); t.innerHTML = info.html;
        const P = w ? [] : [...t.content.querySelectorAll('.da-box')].filter(b => !b.parentElement.closest('.da-box')).map(el => { const h = el.querySelector(':scope>header'), b = el.querySelector(':scope>.da-in'); return { el, t: (h?.querySelector('b')?.textContent || '').trim(), s: (h?.querySelector('span')?.textContent || '').trim(), body: b ? b.innerHTML : null, c: b ? b.className : '' }; }).filter(p => p.body == null ? p.el.textContent.trim() : p.body !== '—' && !/^<p class="da-msg">/.test(p.body));
        const few = (R.match(/<section class="zq-t /g) || []).length < 3 || !c.n && key === 'players'; if (!win.YG.mods.recapbold) H.load('recapbold', () => { });
        return '<article class="ss ' + look + ' k-' + key + (one ? ' one' : '') + (w ? ' mini' : '') + '" style="--z:' + Z.toFixed(4) + ';width:' + BW + 'px;--h:' + Math.max(one ? 0 : 780, vh - 72 - 34) + 'px"><div class="ss-g' + (few ? ' few' : '') + '">' + R + '</div>' +
          (P.length || !w && info.extra ? '<details class="ss-all"' + (state.ssOpen || few && !w ? ' open' : '') + '><summary><h2>모든 기록</h2><span>' + E(P.map(p => p.t).filter(Boolean).slice(0, 6).join(', ')) + '</span><b></b></summary>' + (info.extra ? '<div class="ss-ex">' + info.extra + '</div>' : '') + '<div>' + P.map(p => p.body == null ? '<div class="ss-p">' + p.el.outerHTML + '</div>' : '<div class="ss-p' + (/da-roster/.test(p.c) || p.body.length > 9000 ? ' full' : '') + '"><header><h3>' + E(p.t) + '</h3><span>' + E(p.s) + '</span></header><div class="' + p.c + '">' + p.body + '</div></div>').join('') + '</div></details>' : '') + '</article>';
      }
      function run(v) {
        const el = v.querySelector('.ss'); if (!el) return; sz = root.clientWidth + 'x' + win.innerHeight; v.style.setProperty('--z', Z.toFixed(4)); const nav = v.querySelector('.ss-nav'); if (nav) nav.style.width = BW + 'px';
        el.querySelector('.ss-all')?.addEventListener('toggle', e => { state.ssOpen = e.target.open; });
        if (!run.on) { run.on = 1; win.addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => { if (v.isConnected && v.querySelector('.ss.' + look) && sz !== root.clientWidth + 'x' + win.innerHeight) redraw(); }, 220); }); }
      }
      return { page, run };
    }
    // what-if-v1: the final table with the named matches ended the other way round (a win or a draw lost, a loss won, the score turned over). null = the table does not add up with our matches
    function flip(c, L) {
      const us = c.us, W = { W: 'won', D: 'drawn', L: 'lost' }, back = { W: 'L', D: 'D', L: 'W' }; if (!us || !c.done || c.T.length < 4 || c.R.length !== us.played || c.T.some(t => !ok(t.points) || !ok(t.gf) || !ok(t.ga))) return null;
      const T = c.T.map(t => ({ ...t })), me = T.find(t => t.team === us.team);
      for (const g of L) {
        const o = T.find(t => same(t.team, g.o)); if (!o || o === me || !ok(g.gf) || !ok(g.ga)) return null; const [a, b] = g.r === 'D' ? [g.gf, g.ga + 1] : [g.ga, g.gf], r = g.r === 'L' ? 'W' : 'L';
        me.gf += a - g.gf; me.ga += b - g.ga; o.gf += b - g.ga; o.ga += a - g.gf; me.points += pts(r) - pts(g.r); o.points += pts(back[r]) - pts(back[g.r]); me[W[g.r]]--; me[W[r]]++; o[W[back[g.r]]]--; o[W[back[r]]]++;
      }
      T.sort((a, b) => b.points - a.points || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.pos - b.pos);
      const q = T.indexOf(me) + 1; return { T, me, q, say: fell(c, us.pos, q) };
    }
    // what the other place would have meant; '' where the zones are given to clubs, not to places (a play-off winner in fifth)
    const zones = c => { const V = c.T.map(t => { const z = t.zone || ''; return /^(champion|up|promotion)/.test(z) ? 4 : /^playoff/.test(z) ? 3 : /^europe/.test(z) ? 2 : /^(down|relegation)/.test(z) ? 0 : 1; }); return V.some((v, i) => i && v > V[i - 1]) ? null : V; };
    function fell(c, p, q) {
      const V = p === q ? null : zones(c); if (!V) return '';
      const a = V[p - 1], b = V[q - 1]; if (p === 1) return '우승을 놓쳤어요'; if (q === 1) return '우승'; if (a === b) return '';
      return b < a ? b === 0 ? '강등' : a === 4 ? b === 3 ? '바로 승격은 실패' : '승격 실패' : a === 3 ? '승격 도전 끝' : '유럽 대회 탈락' : b === 4 ? '바로 승격' : b === 3 ? '승격 플레이오프' : b === 2 ? '유럽 대회' : '잔류';
    }
    const game = g => ' data-da-game="' + g.i + '" tabindex="0" role="button"', who = p => p && p.id != null || p?.apps != null ? person(p) : '';
    return { E, N, ok, sum, cut, num, sn, em, fit, clip, nm, jo, jong, day, mon, signed, short, wdl, pts, svg, line, soft, tx, face, crest, chips, bar, spark, cup, marks, predAt, foot, tile, r, col, frame, game, who, flip, zones, css: b => CSS.replace(/BODY/g, 'body.da-open.' + b), cleanName, read };
  };
  const CSS = `BODY{background:var(--y-bg)!important;background-image:none!important}
BODY :is(header.top,#v6rooms,#v6bar,aside.side,.v6bar,#rsubs,#v6news,#v6alerts,#v6how,.foot,.rail,.v6crumb){display:none!important}
BODY :is(.layout,.content,#main){display:block!important;width:100%!important;max-width:none!important;margin:0!important;padding:0!important;background:none!important;border:0!important;min-height:100vh!important;overflow:visible!important}
BODY .content::before,BODY .content::after,BODY::before,BODY::after,BODY #main::before,BODY #main::after{display:none!important}
BODY #view-review{display:block!important;padding:0!important;height:auto!important;min-height:100vh;overflow:visible!important;background:var(--y-bg)!important}
html BODY :is(#pt,#pxStage){display:none!important}
.ss,.ss-nav,.ss-end{font-family:YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif;color:var(--y-ink);line-height:1.35;letter-spacing:-.01em;word-break:keep-all;font-variant-numeric:normal}
.ss-g :is(b,h1,.zq-id,.zq-tag,.zq-q,.zq-sy p,.zq-fan p,svg text){font-family:YgHeavy,YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif}
.ss *,.ss-nav *,.ss-end *{box-sizing:border-box}.ss :is(h1,h2,h3,p,ul,li){margin:0;padding:0}.ss ul{list-style:none}.ss :is(i,em){font-style:normal}.ss svg{display:block;overflow:visible;flex:none}.ss svg text{font-family:inherit;letter-spacing:-.02em}
article.ss,.ss-nav{max-width:100%}article.ss{position:relative;margin:0 auto;padding:0 40px 34px;zoom:var(--z)}
.ss-g{display:flex;flex-direction:column;gap:var(--y-gap,16px);height:var(--h)}.ss-g.few{height:min(var(--h),620px)}
.ss :is(.zq-r,.zq-c){display:flex;gap:var(--y-gap,16px);flex:var(--f) 1 0;min-width:0;min-height:0}.ss .zq-c{flex-direction:column}
.ss .zq-t{position:relative;flex:var(--f) 1 0;min-width:0;min-height:0;overflow:hidden;padding:var(--y-pad,26px 30px);container-type:size}.ss .zq-b{height:100%;display:flex;flex-direction:column;font-size:calc(20*var(--u))}
.ss .zq-fc,.ss .zq-cr{position:relative;display:inline-block;flex:none;overflow:hidden}.ss .zq-fc{border-radius:50%;background:var(--y-face)}.ss :is(.zq-fc,.zq-cr) i{position:absolute;inset:0;display:grid;place-items:center;font-weight:800;color:var(--y-sub)}.ss .zq-fc img{position:relative;display:block;width:100%;height:100%;object-fit:cover;object-position:50% 12%}.ss .zq-cr img{position:relative;display:block;width:100%;height:100%;object-fit:contain}
.ss .zq-chip{display:flex}.ss .zq-chip i{flex:1;min-width:0}.ss .zq-br{overflow:hidden}.ss .zq-br i{display:block;height:100%}
.ss [data-pid],.ss [data-da-game]{cursor:pointer}.ss :is([data-pid],[data-da-game],button,summary):focus-visible,.ss-nav :is(button,summary,select):focus-visible{outline:3px solid var(--y-ac);outline-offset:-3px}
.ss.one .ss-g{height:auto;flex-flow:row wrap}.ss.one :is(.zq-r,.zq-c){display:contents}.ss.one .zq-t{height:calc(var(--dh)*1px + 56px);flex:1 1 calc(50% - var(--y-gap,16px))}.ss.one .zq-t.zq-w{flex-basis:100%}.ss.one .zq-t.zq-f5{flex-basis:calc(20% - var(--y-gap,16px))}.ss.one .zq-t.zq-f3{flex-basis:calc(33% - var(--y-gap,16px))}.ss.one .zq-r:has(>.zq-f5)::before{content:"";flex:1 0 100%;margin-top:calc(-1*var(--y-gap,16px))}.ss.one .zq-t.zq-wr{height:auto;aspect-ratio:1.4}.ss.one .zq-wr .zq-b{--u:min(1.35px,calc(100cqw/800))!important}.ss.one .zq-wr .zq-b>:last-child{grid-template-columns:repeat(10,1fr)!important;max-height:none}
#view-review .ss-nav{position:relative;z-index:30;zoom:var(--z,1);margin:0 auto;height:72px;padding:0 40px;display:flex;align-items:center;gap:22px;font-size:16px;color:var(--y-ink)}
#view-review .ss-nav button{font:inherit;background:none;border:0;box-shadow:none;color:inherit;cursor:pointer;min-height:0;white-space:nowrap}
.ss-nav>div:first-child{display:flex;gap:18px;align-items:center;white-space:nowrap}.ss-nav strong{font-weight:800}#view-review .ss-nav .x{font-weight:700;padding:8px 0;color:var(--y-link)}
.ss-nav .ch{display:flex;gap:4px;min-width:0}#view-review .ss-nav .ch button{padding:0 11px;height:40px;font-weight:600;color:var(--y-sub);border-bottom:3px solid #0000;border-top:3px solid #0000}#view-review .ss-nav .ch button:hover{color:var(--y-ink)}#view-review .ss-nav .ch .on{color:var(--y-ink)!important;font-weight:800;border-bottom-color:currentColor!important;background:none!important}
#view-review .ss-nav .da-tools{min-height:0;margin-left:auto;padding:0;gap:4px;justify-content:flex-end;flex-wrap:nowrap;background:none;border:0}#view-review .ss-nav .da-heading{display:none}
#view-review .ss-nav .da-tools :is(summary,select,.da-look,.da-one){font:inherit;font-weight:600;background:var(--y-card);border:1px solid var(--y-ln);color:var(--y-ink);padding:6px 13px;min-height:0;height:auto;border-radius:var(--y-rad);letter-spacing:0;box-shadow:none;white-space:nowrap}#view-review .ss-nav select{field-sizing:content;width:auto;max-width:190px}
#view-review .ss-nav :is(.da-tools summary:hover,.da-tools select:hover,.da-look:hover,.da-one:hover){background:var(--y-tint)}#view-review .ss-nav .da-tools option{background:var(--y-card);color:var(--y-ink)}
#view-review .ss-nav .da-share summary,#view-review .ss-nav .da-share summary:hover{background:var(--y-ac);border-color:var(--y-ac);color:var(--y-on)}
#view-review .ss-nav .da-tools details>div{background:var(--y-card);border:1px solid var(--y-ln);border-radius:12px;padding:6px;box-shadow:0 12px 30px #0005}#view-review .ss-nav .da-tools details button{display:block;width:100%;text-align:left;border-radius:8px;padding:9px 12px;height:auto;color:var(--y-ink)}#view-review .ss-nav .da-tools details button:hover{background:var(--y-tint)}
.ss-end{padding:10px 20px 44px;text-align:center}#view-review .ss-end button{font:inherit;font-weight:700;background:none;border:0;box-shadow:none;color:var(--y-ink);cursor:pointer;min-height:0;padding:8px 14px}#view-review .ss-end .n{font-size:26px;color:var(--y-link)}#view-review .ss-end button:hover{text-decoration:underline}.ss-end p{color:var(--y-sub);margin:0}
.ss.mini{padding-top:40px}
@media (max-width:1350px){#view-review .ss-nav .ch.ch button{padding:0 3px}}@media (max-width:1540px){.ss-nav strong{display:none}#view-review .ss-nav{gap:10px}#view-review .ss-nav .ch{gap:0}#view-review .ss-nav .ch button{padding:0 8px}#view-review .ss-nav .da-tools :is(summary,select,.da-look,.da-one){padding:6px 9px}}
@media (max-width:1179px){#view-review .ss-nav{height:112px;flex-wrap:wrap;row-gap:0;padding-top:10px}.ss-nav .ch{order:3;width:100%}}
.ss-all{margin-top:34px;font-size:16px}
.ss-all{--da-text:var(--y-ink);--da-dim:var(--y-sub);--da-gold:var(--y-gold,#ffd16f);--da-win:var(--y-ac2);--da-loss:var(--y-loss);--da-soft:var(--y-tint);--da-edge:var(--y-ln);--da-card:var(--y-bg);--da-bg:var(--y-bg);--blue:var(--y-link);--good:var(--y-ac2);--bad:var(--y-loss);--ga:var(--y-ac2);--gb:var(--y-ac);--t:var(--y-bg)}.ss h2{font-size:28px;font-weight:800;color:var(--y-ink)}
.ss-all{position:relative;margin:26px 0 0;padding:20px 32px 6px 34px;background:var(--y-bg);border-radius:10px}.ss h3{color:var(--y-ink)}
#view-review .ss .da-in :is(small,p,span,em):not(.gf *){font-size:max(14px,1em)}#view-review .ss-ex *{font-size:inherit}#view-review .ss-ex>*{margin:0;background:none;border:0;padding:0}.ss-ex{margin-bottom:24px;display:grid;gap:12px}
#view-review .ss .da-in{font-size:inherit;color:var(--y-ink);overflow:visible;max-height:none;padding:0;display:block}
#view-review .ss .da-in table{width:100%;border-collapse:collapse;background:none;border:0;font-size:1em;table-layout:auto}
#view-review .ss .da-in thead,#view-review .ss .da-in thead tr,#view-review .ss .da-in tr{background:none!important}
#view-review .ss .da-in th{position:static;background:none!important;color:var(--y-sub)!important;font-weight:500;font-size:.94em;text-align:right;padding:.4em .55em;border:0;white-space:nowrap}
#view-review .ss .da-in td{border:0;border-top:1px solid var(--y-ln);padding:.52em .55em;text-align:right;height:auto;color:var(--y-ink);background:none!important;font-weight:450;line-height:1.35}
#view-review .ss .da-in :is(th,td):first-child{text-align:left;padding-left:0}
#view-review .ss .da-in :is(th,td):last-child{padding-right:0}
#view-review .ss .da-in th button{all:unset;cursor:pointer;color:inherit}
#view-review .ss .da-in tr:hover td{color:var(--blue)}
#view-review .ss .da-in .mine td{font-weight:680;background:var(--y-tint)!important}
#view-review .ss .da-in .mine td:first-child{padding-left:10px}
#view-review .ss .da-in .mine td:last-child{border-radius:0 10px 10px 0;padding-right:10px}
#view-review .ss .da-in .do-people :is(th,td):nth-child(2),#view-review .ss .da-in .do-fixtures :is(th,td):nth-child(2),#view-review .ss .da-in .do-rank :is(th,td):nth-child(2),#view-review .ss .da-in .do-deals :is(th,td):is(:nth-child(2),:nth-child(3)),#view-review .ss .da-in .da-squad :is(th,td):nth-child(2){text-align:left}
#view-review .ss .da-in :is(.do-gold,.do-text,.do-win,.do-loss,.do-dim,strong,b){font-weight:620;background:none}
#view-review .ss .da-in :is(b,strong).do-gold{color:var(--y-ink)}
#view-review .ss .da-in :is(b,strong).do-text{color:var(--y-ink)}
#view-review .ss .da-in b.do-win{color:var(--good)}
#view-review .ss .da-in b.do-loss{color:var(--bad)}
#view-review .ss .da-in b.do-dim{color:var(--y-sub);font-weight:500}
#view-review .ss .da-in :is(.do-kv,.da-pair){display:flex;justify-content:space-between;align-items:center;gap:14px;padding:.62em 0;border:0;border-top:1px solid var(--y-ln);margin:0;background:none;color:var(--y-ink)}
#view-review .ss .da-in :is(.do-kv,.da-pair)>span{color:var(--y-sub)}
#view-review .ss .da-in>:first-child:is(.do-kv,.da-pair){border:0}
#view-review .ss .da-in .do-note{color:var(--y-sub);font-size:.94em;margin:12px 0 0;padding:0;border:0;background:none}
#view-review .ss .da-in .do-lead{font-size:1.32em;font-weight:660;letter-spacing:-.03em;line-height:1.35;margin:0 0 12px;color:var(--y-ink);background:none;border:0;padding:0}
#view-review .ss .da-in p{color:var(--y-ink);line-height:1.62;margin:0 0 10px}
#view-review .ss .da-in .do-post{font-size:1.12em;font-weight:550;padding:.6em 0;border:0;border-top:1px solid var(--y-ln);background:none;color:var(--y-ink)}
#view-review .ss .da-in .do-game{display:flex;gap:14px;align-items:center;padding:.42em 0;color:var(--y-ink);background:none;border:0}
#view-review .ss .da-in .do-game>span{color:var(--y-sub);min-width:3.4em}
#view-review .ss .da-in .do-game>b{margin-left:auto}
#view-review .ss .da-in .do-bar{display:grid;grid-template-columns:minmax(6.5em,1.05fr) 2fr auto auto;gap:14px;align-items:center;padding:.5em 0;border:0;background:none;color:var(--y-ink)}
#view-review .ss .da-in .do-bar>span{white-space:normal;overflow:visible;line-height:1.25}
#view-review .ss .da-in .do-track{display:block;height:10px;background:var(--y-tint);overflow:hidden;min-width:40px;border:0}
#view-review .ss .da-in .do-track>i{display:block;height:100%;background:var(--y-mid)}
#view-review .ss .da-in .do-track>i.do-gold{background:linear-gradient(90deg,var(--ga),var(--gb))}
#view-review .ss .da-in .do-track>i.do-win{background:var(--y-ac2)}
#view-review .ss .da-in .dp-bar{display:grid;grid-template-columns:minmax(9em,1.3fr) 1.5fr auto;gap:14px;align-items:center;padding:.52em 0;color:var(--y-ink);margin:0}
#view-review .ss .da-in .dp-bar>i{height:10px;background:var(--y-tint);overflow:hidden;display:block}
#view-review .ss .da-in .dp-bar u{display:block;height:100%;background:var(--y-ac2)}
#view-review .ss .da-in .dp-bar.good u{background:var(--y-ac)}
#view-review .ss .da-in .dp-bar.bad u{background:var(--y-ac2)}
#view-review .ss .da-in meter{accent-color:var(--y-ac2);flex:1;max-width:46%;height:12px}
#view-review .ss .da-in button:is(.do-link,[data-rvpage]){background:none;border:0;color:var(--blue);padding:8px 14px 0 0;font-weight:500;min-height:0}
#view-review .ss .da-in .do-form b{display:inline-grid;place-items:center;width:1.55em;height:1.55em;border-radius:50%;font-size:.84em;margin-left:3px;background:var(--y-tint)!important;color:var(--y-ink)!important}
#view-review .ss .da-in .do-form b.do-win{background:var(--y-ac2)!important;color:var(--y-bg)!important}
#view-review .ss .da-in .do-form b.do-loss{background:none!important;box-shadow:inset 0 0 0 1.5px var(--y-sub);color:var(--y-ink)!important}
#view-review .ss .da-in :is(td,td *){font-size:inherit}
#view-review .ss .da-in td:has(.gf,img):first-child{white-space:nowrap}
#view-review .ss .da-in td button{all:unset;cursor:pointer}
#view-review .ss .da-in :is(th,td).wd{text-align:left}
#view-review .ss .da-in td small{color:var(--y-sub);font-weight:450}
#view-review .ss .da-in td img{display:inline-block;vertical-align:middle;width:1.7em;height:1.7em;object-fit:contain;margin:0 .55em 0 0;border-radius:0}
#view-review .ss .da-in tr>td:first-child{border-left:0;box-shadow:none}
#view-review .ss .da-in tr{outline:0;box-shadow:none}
#view-review .ss .da-in tr::before{display:none}
#view-review .ss .da-in .do-bar{grid-template-columns:minmax(0,1.1fr) 2fr minmax(3.4em,auto) minmax(2.6em,auto)}
#view-review .ss .da-in .do-bar>b{text-align:right}
#view-review .ss .da-in .dp-bar{grid-template-columns:max-content minmax(60px,1fr) 4.4em}
#view-review .ss .da-in .dp-bar b{text-align:right}
#view-review .ss .da-in .dp-bar>span{min-width:12.6em;color:var(--y-ink)}
#view-review .ss .da-in :is(.do-link,[data-rvpage]){display:block;text-align:left;margin:0;width:auto;align-self:flex-start;font-size:1em}
#view-review .ss .da-in .dp-scatter{height:clamp(320px,26vw,560px);flex:none;background:linear-gradient(20deg,#0000,#fff0 40%,#0000);border-left:1px solid var(--y-ln);border-bottom:1px solid var(--y-ln);margin:0 0 14px 3.4em;width:auto;font-size:1em}
#view-review .ss .da-in .dp-scatter :is(em,b){font-size:.94em}
#view-review .ss .da-in .dp-scatter>em{left:-3.6em}
#view-review .ss .da-in .dp-scatter span img{width:34px;height:34px}
#view-review .ss .da-in .dp-scatter :is(.good,.bad) img{width:56px;height:56px}
#view-review .ss .da-in .dp-tops{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:34px}
#view-review .ss .da-in .dp-tops span{display:block;border:0;border-top:2px solid var(--y-ln);border-radius:0;background:none;padding:14px 0 0;position:relative;min-height:0}
#view-review .ss .da-in .dp-tops .me{border-color:var(--blue)}
#view-review .ss .da-in .dp-tops :is(small,b,em){display:block;font-size:1em;font-style:normal;color:var(--y-sub);margin:0;padding-right:4.6em;white-space:normal}
#view-review .ss .da-in .dp-tops b{font-size:1.4em;font-weight:660;letter-spacing:-.035em;color:var(--y-ink);padding-right:3.3em}
#view-review .ss .da-in .dp-tops img{position:absolute;right:0;top:14px;width:4em;height:4em;border-radius:50%;object-fit:cover;object-position:50% 0;background:var(--y-tint)}
#view-review .ss .da-in .dp-form{display:flex;gap:4px;height:clamp(34px,2.8vw,58px);margin:4px 0 0}
#view-review .ss .da-in .dp-form i{flex:1;height:100%;background:var(--y-ac2);opacity:1;margin:0}
#view-review .ss .da-in .dp-form .w{background:var(--y-ac2)}
#view-review .ss .da-in .dp-form .l{background:var(--y-mid);height:58%;align-self:flex-end}
#view-review .ss .da-in .dp-form .d{background:var(--y-mid);height:78%;align-self:flex-end}
#view-review .ss .da-in .dp-facts{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:34px;margin-top:26px;height:auto}
#view-review .ss .da-in .dp-facts>*{display:block;text-align:left;border:0;background:none;padding:0;color:var(--y-sub);font-size:1em;line-height:1.3;height:auto;position:static}
#view-review .ss .da-in .dp-facts b{display:block;width:auto;height:auto;border-radius:0;background:none;font-size:clamp(28px,2.3vw,50px);font-weight:690;letter-spacing:-.05em;color:var(--y-ink);line-height:1.2;position:static}
#view-review .ss .da-in .dp-cols{display:grid;grid-template-columns:1fr 1fr;gap:clamp(30px,3vw,70px);height:clamp(250px,17vw,360px);width:100%}
#view-review .ss .da-in .dp-cols>div{display:flex;gap:clamp(8px,1vw,22px);align-items:flex-end;height:100%;width:100%;min-width:0;border:0;padding:0;background:none}
#view-review .ss .da-in .dp-cols>div>div{flex:1;min-width:0;height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) 34px auto;justify-items:center;position:relative}
#view-review .ss .da-in .dp-cols i{width:min(100%,74px);align-self:end;background:var(--y-ac2);grid-row:2;position:static}
#view-review .ss .da-in .dp-cols>div:first-child i{background:var(--y-ac)}
#view-review .ss .da-in .dp-cols .soon i{background:var(--y-ac2)!important}
#view-review .ss .da-in .dp-cols b{grid-row:1;font-size:1.35em;font-weight:680;color:var(--y-ink);position:static;margin-bottom:6px}
#view-review .ss .da-in .dp-cols span{grid-row:3;display:flex;position:static;justify-content:center;align-items:center;height:34px}
#view-review .ss .da-in .dp-cols span img{width:28px;height:28px;border-radius:50%;margin:0 -4px;border:2px solid var(--t);background:var(--y-tint);object-fit:cover}
#view-review .ss .da-in .dp-cols small{grid-row:4;font-size:.96em;color:var(--y-sub);white-space:nowrap;position:static}
#view-review .ss .da-in .dp-scatter{flex:1 0 clamp(320px,26vw,560px)}
#view-review .ss .da-in .dp-scatter .good img{border-color:var(--y-ac)}
#view-review .ss .da-in .dp-scatter .bad img{border-color:var(--y-mid)}
#view-review .ss .da-in .dp-scatter span b{position:absolute;top:calc(100% + 1px);left:50%;transform:translateX(-50%);text-shadow:0 0 4px var(--y-bg),0 0 4px var(--y-bg)}
#view-review .ss .da-in .dp-ladder .me :is(b,small,em),#view-review .ss .da-in .dp-ladder .me{color:var(--y-ink)}
#view-review .ss .da-in .dp-axis :is(b,small,span){font-size:1em}
#view-review .ss .da-in .do-dim:not(b){font-size:1em;color:var(--y-sub)}
#view-review .ss-ex .merit-top{display:flex;flex-wrap:wrap;gap:10px 26px;align-items:center;border:0;background:none;padding:0;color:var(--y-sub)}
#view-review .ss-ex .merit-top button{all:unset;cursor:pointer;display:flex;gap:8px;color:var(--y-ink);font-weight:600}
#view-review .ss-ex .merit-top button b{color:var(--blue)}
#view-review .ss-ex .merit-top button:focus-visible{outline:3px solid var(--y-ac2);border-radius:6px}
.ss-all{border-top:1px solid var(--y-ln);padding-top:24px}.ss-all summary{display:flex;align-items:baseline;gap:18px;cursor:pointer;list-style:none;padding-bottom:24px}.ss-all summary::-webkit-details-marker{display:none}.ss-all summary span{color:var(--y-sub);flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.ss-all summary b{font-weight:700;border:1.5px solid var(--y-sub);border-radius:6px;padding:8px 18px;white-space:nowrap}.ss-all summary b::before{content:"펼치기"}.ss-all[open] summary b::before{content:"접기"}.ss-all summary:hover b{background:var(--y-ink);color:var(--y-bg)}.ss-all summary:focus-visible{outline:3px solid var(--y-ac)}.ss-all>div:last-child{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:34px 34px;align-items:start}.ss-all .da-name{display:flex;align-items:center;gap:8px;min-width:0}.ss-all .da-name :is(img,.face){width:26px!important;height:26px!important;flex:none;border-radius:50%;object-fit:cover}.ss-all .da-mvp :is(img,.face){width:56px!important;height:56px!important}.ss-all .da-mvp .da-name{min-height:62px}.ss-all i.da-draw{background:var(--y-tint);color:var(--y-ink)}.ss-all .da-name b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ss-all .da-attack{height:36px;grid-template-columns:minmax(150px,30%) 1fr 2em}.ss-all .dp-ladder span{background:none!important}.ss-p{min-width:0;overflow-x:auto;content-visibility:auto;contain-intrinsic-size:auto 300px}.ss-p.full{grid-column:1/-1}.ss-p>header{display:flex;align-items:baseline;gap:14px;justify-content:space-between;border-bottom:2px solid var(--y-ln);padding-bottom:9px;margin-bottom:8px}.ss-p h3{font-size:1.2em;font-weight:800;color:var(--y-ink)}.ss-p>header span{color:var(--y-sub);text-align:right}
#view-review .ss .da-in .do-form b{font-size:max(13.5px,.84em)}#view-review .ss .da-in .dp-facts>*{white-space:normal;overflow:visible;text-overflow:clip}
#view-review .ss .da-in em.up{color:var(--y-ac2)}`;
})();
