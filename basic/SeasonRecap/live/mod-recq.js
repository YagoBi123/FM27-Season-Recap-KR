/* 기록 찾기 (jacob 12-24 "1, 3"): one small query → counted here from the match records 야고비 keeps on this PC.
   Used by the 비서 (the AI names the records it needs, the numbers never come from the AI) and by 내 기록표.
   Reads the store only: no request, no timer, no write. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.recq) return;
  const day = x => String(x || '').slice(0, 10), num = x => x == null || x === '' || !isFinite(+x) ? null : +x;
  const list = x => Array.isArray(x) ? x.filter(Boolean) : x ? [x] : [];
  const key = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
  const res = (a, b) => a > b ? 'W' : a < b ? 'L' : 'D';
  const PTS = { W: 3, D: 1, L: 0 }, KO = { W: '승', D: '무', L: '패' };
  // What one man did in one match. [name, field in the record, how the matches add up]
  const P = {
    goals: ['골', 'goals'], assists: ['도움', 'assists'], shots: ['슈팅', 'shots'], onTarget: ['유효 슈팅', 'onTarget'], keyPasses: ['키패스', 'keyPasses'],
    dribbles: ['드리블', 'dribbles'], passes: ['패스', 'passes'], tackles: ['태클', 'tackles'], interceptions: ['가로채기', 'interceptions'],
    lost: ['공 뺏김', 'lost'], fouls: ['파울', 'fouls'], saves: ['선방', 'saves'], minutes: ['뛴 시간', '', '′'], rating: ['평점', 'rating']
  };
  const T = { shots: ['슈팅', 'TotalShots'], onTarget: ['유효 슈팅', 'ShotsOnTarget'], xg: ['xG', 'ExpectedGoals'], possession: ['점유율', 'TotalPossession', '%'], corners: ['코너킥', 'Corners'], passPct: ['패스 성공', 'PassCompletionPercentage', '%'] };

  // "2026/27" seasons turn in July; a one-year season follows the calendar.
  function seasonOf(date, label) {
    const y = +date.slice(0, 4), m = +date.slice(5, 7);
    if (!/\//.test(label || '2026/27')) return String(y);
    const a = m >= 7 ? y : y - 1; return a + '/' + String(a + 1).slice(2);
  }
  function goals(r, home, gf, ga) {
    const ev = list(r.ev).filter(e => e.k === 'goal' && num(e.t) != null).map(e => ({ t: /^\s*45\s*\+/.test(e.tx || '') ? 45 : +e.t, us: !!e.home === home, who: e.who || '', ...(e.og ? {og:true} : {}) })).sort((a, b) => a.t - b.t);
    return ev.filter(e => e.us).length === gf && ev.filter(e => !e.us).length === ga ? ev : null;   // a goal without its minute: unknown, never guessed
  }
  function men(l) {
    // The record lists the first eleven first. A substitute without his minute keeps min = null.
    return list(l).map((m, i) => { const sub = m.on != null || i > 10; return { m, n: m.name, sub, min: sub && m.on == null ? null : Math.max(0, (m.off != null ? +m.off : 90) - (num(m.on) || 0)) }; });
  }
  const shootout = r => !!r && !!(r.penWin || r.penLoss || r.pen === 'W' || r.pen === 'L');
  // Never read r.pts here for every match: a saved chart is fetched from the record store on its first read and stays in memory.
  // A late line-up or a replay can change the minutes without changing the score or array lengths.
  function stamp(r) {
    if (!r) return '';
    const man = p => p && [p.id, p.name, p.on, p.off, p.red, p.gone, p.rating, p.goals, p.assists, p.slot, p._slotIn, p.x?.Position];
    return JSON.stringify([r.id, r.date, r.home, r.away, r.hs, r.as, r.ev, r.form, r.shape, r.hStats?.TotalShots, r.aStats?.TotalShots, r.hStats?.ExpectedGoals, r.aStats?.ExpectedGoals,
      r.hMen?.map(man), r.aMen?.map(man), r.extraTime, r.aet, shootout(r)]);
  }
  function row(d, r, by) {
    const home = r.mineHome != null ? !!r.mineHome : r.home === d.club, gf = num(home ? r.hs : r.as), ga = num(home ? r.as : r.hs);
    if (gf == null || ga == null) return null;
    const x = { id: r.id, date: day(r.date), opp: home ? r.away : r.home, home, comp: r.comp || '', gf, ga, res: res(gf, ga), st: (home ? r.hStats : r.aStats) || null, ot: (home ? r.aStats : r.hStats) || null };
    x.form = r.form || ''; x.shape = r.shape || '';
    x.season = r.season || seasonOf(x.date, d.season); x.ev = goals(r, home, gf, ga); x.men = men(home ? r.hMen : r.aMen);
    // Only the particular opponent in a question needs this lineup.
    const rivals = home ? r.aMen : r.hMen;
    Object.defineProperty(x, 'rivals', {get: () => men(rivals)});
    const g = by[x.date + '|' + key(x.opp)]; x.league = g && g.lg != null ? !!g.lg : null; if (!x.comp && g) x.comp = g.comp || '';
    x.shootout = shootout(r) || shootout(g);
    return x;
  }
  // Every match on record up to today, oldest first: full reports plus older results that kept only the score.
  let memo = { k: '', v: [] };
  function rows(d) {
    const S = Y.mcStore(d).list || [], log = Y.recordMatches(d) || [], gd = day(d.gameDate) || (d.lastMatch?.done ? day(d.lastMatch.date) : '');
    const k = [d.career, d.club, gd, d.season, S.length, log.length, stamp(S[0]), JSON.stringify(log.at(-1))].join('|');
    if (memo.k === k) return memo.v;
    const by = {}, have = {}, out = [];
    log.forEach(m => { if (!m || m.club && m.club !== d.club) return; by[day(m.date) + '|' + key(m.opp)] = m; });
    const fr = c => { try { return Y.isFriendlyComp(c); } catch (e) { return /친선|friendly/i.test(c); } };
    S.forEach(r => {
      if (!r || !r.date || day(r.date) > gd || fr(r.comp)) return;
      if (d.club && (r.mineHome == null ? r.home !== d.club && r.away !== d.club : (r.mineHome ? r.home : r.away) !== d.club)) return;
      const x = row(d, r, by); if (x) { out.push(x); have[x.date] = 1; }
    });
    log.forEach(m => { if (!m || !m.date || have[day(m.date)] || day(m.date) > gd || num(m.gf) == null || num(m.ga) == null || m.club && m.club !== d.club || fr(m.comp)) return;
      out.push({ form: '', shape: '', date: day(m.date), opp: m.opp, home: !!m.home, shootout: shootout(m), comp: m.comp || '', gf: +m.gf, ga: +m.ga, res: m.res || res(+m.gf, +m.ga), season: m.season || seasonOf(day(m.date), d.season), ev: +m.gf + +m.ga ? null : [], men: [], league: m.lg != null ? !!m.lg : null }); });
    out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0); memo = { k, v: out }; return out;
  }
  // The same rows with the original clock labels, dismissals and the final tick. Made on request, not kept by rows().
  // The chart is asked for its last tick only after a shootout: extra time that was won has a goal after 90 minutes.
  function timed(d, skipCharts = false) {
    const by = new Map((Y.mcStore(d).list || []).map(r => [r && r.id, r]));
    return rows(d).map(x => { const r = x.id && by.get(x.id); return r ? { ...x, timeline: { events: r.ev || [], last: !skipCharts && x.shootout ? r.pts?.at(-1)?.t : undefined, extra: !!(r.extraTime || r.aet || +r.duration === 120) } } : x; });
  }
  const league = (d, x) => x.league != null ? x.league : !!d.division && x.comp === d.division;
  const seasons = d => [...new Set(rows(d).map(x => x.season))];

  // Names as the person or the AI wrote them → names in the records. Last names count when only one man has them.
  function who(d, name) {
    const all = [...new Set((d.squad || []).map(p => p.name).concat(rows(d).flatMap(x => x.men.map(m => m.n))))], k = key(name);
    if (!k) return null;
    const hit = all.filter(n => key(n) === k); if (hit.length) return hit[0];
    const part = all.filter(n => key(Y.lastName(n)) === k || key(n).endsWith(k)); return part.length && new Set(part.map(key)).size === 1 ? part[0] : null;
  }
  const same = (a, b) => key(a) === key(b) || key(Y.lastName(a)) === key(Y.lastName(b)) && (key(a).startsWith(key(b).slice(0, 1)) || key(b).startsWith(key(a).slice(0, 1)) || !/\s/.test(a) || !/\s/.test(b));
  const manIn = (x, n) => x.men.find(m => same(m.n, n));
  const played = m => m && (m.min == null ? num(m.m.rating) != null : m.min > 0);
  const enumv = (v, ok) => ok.includes(v) ? v : '';
  const pos = (v, lo, hi) => num(v) == null ? null : Math.max(lo, Math.min(hi, Math.round(+v)));

  // Only what we can count survives. Anything else the AI wrote is dropped and listed in `miss`.
  function clean(d, q) {
    q = q && typeof q === 'object' ? q : {}; const o = {}, miss = [];
    o.season = ['this', 'last', 'all'].includes(q.season) || seasons(d).includes(q.season) ? q.season : 'this';
    o.venue = enumv(q.venue, ['home', 'away']); o.comp = enumv(q.comp, ['league', 'cup']); o.result = [...new Set(String(q.result || '').replace(/[^WDL]/g, ''))].join('');
    if (o.result.length > 2) o.result = '';
    o.first = enumv(q.first, ['us', 'them']); o.margin = pos(q.margin, 0, 9); o.last = pos(q.last, 1, 60) || null; o.head = pos(q.head, 1, 60) || null;
    if (q.opp) { const n = [...new Set(rows(d).map(x => x.opp))].find(x => key(x) === key(q.opp)) || [...new Set(rows(d).map(x => x.opp))].find(x => key(x).includes(key(q.opp))); if (n) o.opp = n; else miss.push(String(q.opp)); }
    ['starters', 'without', 'scorers'].forEach(f => { const v = list(q[f]).slice(0, 4).map(n => { const w = who(d, n); if (!w) miss.push(String(n)); return w; }).filter(Boolean); if (v.length) o[f] = v; });
    if (q.player) { const w = who(d, q.player); if (w) o.player = w; else miss.push(String(q.player)); }
    o.from = pos(q.from, 1, 90); o.to = pos(q.to, 1, 90); if (o.from != null || o.to != null) { o.from = o.from || 1; o.to = o.to || 90; if (o.from > o.to) o.from = o.to = null; }
    o.show = enumv(q.show, ['team', 'player', 'window', 'subs']) || (o.player ? 'player' : o.from != null ? 'window' : 'team');
    if (o.show === 'player' && !o.player || o.show === 'window' && o.from == null) o.show = 'team';
    o.title = String(q.title || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    Object.keys(o).forEach(k => { if (o[k] === '' || o[k] == null) delete o[k]; });
    return { q: o, miss };
  }
  // Everything a condition needs must be on the match's record; a match that cannot be judged is counted in `skip`.
  function test(d, x, q) {
    if (q.venue && (q.venue === 'home') !== x.home) return 0;
    if (q.comp && (q.comp === 'league') !== league(d, x)) return 0;
    if (q.opp && x.opp !== q.opp) return 0;
    if (q.result && !q.result.includes(x.res)) return 0;
    if (q.margin != null && Math.abs(x.gf - x.ga) !== q.margin) return 0;
    if (q.first) { if (!(x.gf + x.ga)) return 0; const us = x.ev ? x.ev[0].us : !x.ga ? true : !x.gf ? false : null; if (us == null) return -1; if (us !== (q.first === 'us')) return 0; }
    const need = q.starters || q.without || q.show === 'player' || q.show === 'subs'; if (need && !x.men.length) return -1;
    if (q.starters && !q.starters.every(n => { const m = manIn(x, n); return m && !m.sub && played(m); })) return 0;
    if (q.without && q.without.some(n => played(manIn(x, n)))) return 0;
    if (q.scorers) { if (!x.gf) return 0; if (!x.ev && !x.men.length) return -1; if (!q.scorers.every(n => { const m = manIn(x, n); return m && num(m.m.goals) > 0 || (x.ev || []).some(e => e.us && e.who && same(e.who, n)); })) return 0; }
    if (q.show === 'player' && !played(manIn(x, q.player))) return 0;
    if (q.show === 'window' && !x.ev) return x.gf + x.ga ? -1 : 1;
    return 1;
  }
  const subGoals = x => x.men.filter(m => m.sub && num(m.m.goals) > 0);
  function run(d, raw) {
    const c = clean(d, raw), q = c.q, all = rows(d), ss = [...new Set(all.map(x => x.season))], cur = d.season || ss[ss.length - 1];
    const sea = q.season === 'this' ? cur : q.season === 'last' ? ss[ss.indexOf(cur) - 1] || (ss.includes(cur) ? '' : ss[ss.length - 1]) : q.season;
    let skip = 0, got = c.miss.length ? [] : all.filter(x => { if (sea !== 'all' && x.season !== sea) return false; const t = test(d, x, q); if (t < 0) skip++; return t > 0; });
    if (q.head) got = got.slice(0, q.head); if (q.last) got = got.slice(-q.last);
    const o = { q, miss: c.miss, skip, n: got.length, W: 0, D: 0, L: 0, gf: 0, ga: 0, pts: 0, games: got, title: q.title || label(d, q) };
    got.forEach(x => { o[x.res]++; o.gf += x.gf; o.ga += x.ga; o.pts += PTS[x.res]; });
    const avg = f => { const v = got.map(f).filter(z => z != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    if (q.show === 'player') {
      o.p = {}; Object.keys(P).forEach(k => { const v = got.map(x => { const m = manIn(x, q.player); return k === 'minutes' ? m.min : num(m.m[P[k][1]]) == null && k !== 'rating' && num(m.m.passes) != null ? 0 : num(m.m[P[k][1]]); }).filter(z => z != null); if (v.length) o.p[k] = { sum: v.reduce((a, b) => a + b, 0), avg: v.reduce((a, b) => a + b, 0) / v.length, n: v.length }; });
    } else {
      o.t = {}; Object.keys(T).forEach(k => { const a = avg(x => num(x.st && x.st[T[k][1]])), b = avg(x => num(x.ot && x.ot[T[k][1]])); if (a != null) o.t[k] = [a, b]; });
      if (q.show === 'window') { o.wf = o.wa = 0; got.forEach(x => (x.ev || []).forEach(e => { if (e.t >= q.from && e.t <= q.to) o[e.us ? 'wf' : 'wa']++; })); }
      if (q.show === 'subs') { o.games = got.filter(x => subGoals(x).length); o.sg = o.games.reduce((s, x) => s + subGoals(x).reduce((a, m) => a + num(m.m.goals), 0), 0); }
    }
    return o;
  }

  // ── words ──
  const L = n => Y.lastName ? Y.lastName(n) : n, f1 = v => v == null ? '–' : (Math.round(v * 10) / 10).toFixed(1), f2 = v => v == null ? '–' : (+v).toFixed(2);
  const md = s => (+s.slice(5, 7)) + '.' + (+s.slice(8, 10));
  function chips(d, q) {
    const c = [q.season === 'last' ? '지난 시즌' : q.season === 'all' ? '모든 시즌' : q.season === 'this' || !q.season ? '이번 시즌' : q.season];
    if (q.comp) c.push(q.comp === 'league' ? '리그' : '컵 대회'); if (q.venue) c.push(q.venue === 'home' ? '홈' : '원정'); if (q.opp) c.push(q.opp + '전');
    if (q.result) c.push(q.result.split('').map(k => ({ W: '이긴', D: '비긴', L: '진' })[k]).join('·') + ' 경기'); if (q.margin != null) c.push(q.margin ? q.margin + '골 차' : '동점');
    if (q.first) c.push(q.first === 'us' ? '우리가 선제골' : '상대가 선제골');
    if (q.starters) c.push(q.starters.map(L).join(', ') + ' 선발'); if (q.without) c.push(q.without.map(L).join(', ') + ' 없이'); if (q.scorers) c.push(q.scorers.map(L).join(', ') + ' 득점');
    if (q.head) c.push('첫 ' + q.head + '경기'); if (q.last) c.push('최근 ' + q.last + '경기');
    if (q.show === 'window') c.push(q.from + '분~' + (q.to === 90 ? '끝' : q.to + '분')); if (q.show === 'subs') c.push('교체 선수의 골'); if (q.show === 'player') c.push(L(q.player) + ' 기록');
    return c;
  }
  function label(d, q) { const c = chips(d, q); return (c.length > 1 && q.season === 'this' ? c.slice(1) : c).join(' ') || '이번 시즌'; }
  // The big figure and the line under it.
  function total(o) {
    const q = o.q, wdl = o.W + '승 ' + o.D + '무 ' + o.L + '패';
    if (q.show === 'player') { const p = o.p, r = p.rating; return [(p.goals ? p.goals.sum : 0) + '골 ' + (p.assists ? p.assists.sum : 0) + '도움', o.n + '경기' + (r ? ' · 평점 ' + f2(r.avg) : '')]; }
    if (q.show === 'window') return [o.wf + '득점 ' + o.wa + '실점', o.n + '경기의 ' + q.from + '분부터 ' + (q.to === 90 ? '끝까지' : q.to + '분까지')];
    if (q.show === 'subs') return [o.sg + '골', o.n + '경기 가운데 ' + o.games.length + '경기에서'];
    return [o.pts + '점', o.n + '경기 ' + wdl + (o.n ? ' · 경기당 ' + f1(o.pts / o.n) + '점' : '')];
  }
  function table(o) {
    const q = o.q, base = x => [md(x.date), x.opp + (x.home ? ' (홈)' : ' (원정)')], sc = x => ({ r: x.res, t: x.gf + '-' + x.ga + ' ' + KO[x.res] });
    const g = o.games.slice().reverse();
    if (q.show === 'player') { const has = k => o.p[k] && k; const ks = ['minutes', 'goals', 'assists', 'shots', 'onTarget', 'keyPasses', 'rating'].filter(has);
      return { h: ['날짜', '상대', '결과'].concat(ks.map(k => k === 'minutes' ? '시간' : k === 'onTarget' ? '유효' : P[k][0])), r: g.map(x => { const m = manIn(x, q.player); return { id: x.id, c: base(x).concat(sc(x), ks.map(k => k === 'minutes' ? (m.min == null ? '–' : m.min + '′') : k === 'rating' ? (num(m.m.rating) == null ? '–' : f1(m.m.rating)) : String(num(m.m[k]) || 0))) }; }) }; }
    if (q.show === 'window') return { h: ['날짜', '상대', '그 시간 득점', '그 시간 실점', '결과'], r: g.map(x => { const w = us => (x.ev || []).filter(e => e.us === us && e.t >= q.from && e.t <= q.to).map(e => e.t + '′').join(', ') || '0'; return { id: x.id, c: base(x).concat(w(true), w(false), sc(x)) }; }) };
    if (q.show === 'subs') return { h: ['날짜', '상대', '넣은 선수', '결과'], r: g.map(x => ({ id: x.id, c: base(x).concat(subGoals(x).map(m => L(m.n) + (num(m.m.goals) > 1 ? ' ' + m.m.goals + '골' : '')).join(', '), sc(x)) })) };
    const f = g.some(x => x.ev && x.ev.length);
    return { h: ['날짜', '상대'].concat(f ? ['첫 골'] : [], '결과', '승점'), r: g.map(x => ({ id: x.id, c: base(x).concat(f ? [x.ev && x.ev[0] ? x.ev[0].t + '′ ' + (x.ev[0].us ? '우리' : '상대') : '–'] : [], sc(x), String(PTS[x.res])) })) };
  }
  // Two or three results side by side: per-match figures only, so different numbers of matches compare fairly.
  function compare(os, want) {
    const pl = os.every(o => o.q.show === 'player'), F = pl ? P : T, out = [];
    let ks = list(want).filter(k => F[k]); if (!ks.length) ks = pl ? ['shots', 'onTarget', 'goals', 'rating'] : ['shots', 'xg'];
    if (!pl) { out.push(['승점', os.map(o => o.n ? f1(o.pts / o.n) : '–')], ['득점', os.map(o => o.n ? f1(o.gf / o.n) : '–')], ['실점', os.map(o => o.n ? f1(o.ga / o.n) : '–')]); }
    const men2 = pl && new Set(os.map(o => o.q.player)).size > 1;
    ks.slice(0, 5).forEach(k => { const v = os.map(o => { const z = pl ? o.p && o.p[k] && o.p[k].avg : o.t && o.t[k] && o.t[k][0]; return z == null ? '–' : (k === 'rating' || k === 'xg' ? f2(z) : f1(z)) + (F[k][2] || ''); }); if (v.some(z => z !== '–')) out.push([F[k][0], v]); });
    return { head: os.map(o => (men2 ? L(o.q.player) + ' ' : '') + short(o)), rows: out };
  }
  const short = o => (o.title.length > 16 ? o.title.slice(0, 15) + '…' : o.title) + ' (' + o.n + ')';
  // The same result as lines for the AI.
  function lines(o) {
    const t = total(o), tb = table(o), out = ['· ' + o.title + ' [' + chips(null, o.q).join(', ') + ']: ' + t[0] + ', ' + t[1]];
    if (o.skip) out.push('  (기록이 모자라 판단하지 못한 경기 ' + o.skip + '개는 뺐음)');
    if (o.miss.length) out.push('  (기록에서 못 찾은 이름: ' + o.miss.join(', ') + ')');
    if (o.p) out.push('  경기당: ' + Object.keys(o.p).map(k => P[k][0] + ' ' + (k === 'rating' ? f2 : f1)(o.p[k].avg)).join(', '));
    if (o.t && o.n) out.push('  경기당 득점 ' + f1(o.gf / o.n) + ', 실점 ' + f1(o.ga / o.n) + Object.keys(o.t).map(k => ', ' + T[k][0] + ' ' + f1(o.t[k][0]) + (o.t[k][1] != null ? ' (상대 ' + f1(o.t[k][1]) + ')' : '')).join(''));
    tb.r.slice(0, 14).forEach(r => out.push('  - ' + tb.h.map((h, i) => { const c = r.c[i]; return (i > 1 ? h + ' ' : '') + (c.t || c); }).join(' | ')));
    return out;
  }
  // The query in words, for the AI (both callers give it the same shape).
  function shape(d) {
    return '{ "title": "짧은 이름", "season": "this|last|all 또는 ' + seasons(d).slice(-6).join('|') + '", "venue": "home|away", "comp": "league|cup", "opp": "상대 팀", "result": "W, D, L 중에서 (여러 개면 붙여서 WD)", "margin": 1, "first": "us|them (누가 첫 골)", "starters": ["함께 선발인 선수"], "without": ["안 뛴 선수"], "scorers": ["골 넣은 선수"], "last": 5, "head": 10, "from": 76, "to": 90, "player": "선수 이름", "show": "team|player|window|subs" }'
      + '\n쓰지 않는 조건은 빼. last=조건에 맞는 최근 N경기, head=시즌 처음 N경기, from·to=분 단위 시간대(show는 window), player=그 선수의 경기별 기록(show는 player), subs=교체로 들어온 선수의 골.';
  }
  // The matches behind a figure. A row with a full report opens it (data-mcsel is the app's own link).
  const cell = c => c && c.t ? '<span class="rqt-' + c.r + '">' + Y.esc(c.t) + '</span>' : Y.esc(c);
  function html(o, max) {
    if (!document.getElementById('rqtCss')) { const e = document.createElement('style'); e.id = 'rqtCss';
      e.textContent = `.rqt-w{overflow-x:auto}.rqt{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}.rqt th{color:var(--muted);font-weight:500;font-size:12px;text-align:right;padding:5px 8px;white-space:nowrap}.rqt td{border-top:1px solid var(--line);padding:7px 8px;text-align:right;white-space:nowrap}
.rqt :is(th,td):nth-child(-n+2){text-align:left}.rqt :is(th,td):first-child{padding-left:0}.rqt :is(th,td):last-child{padding-right:0}.rqt-W{color:var(--ok)}.rqt-L{color:var(--bad)}
.rqt button{all:unset;cursor:pointer;text-decoration:underline;text-decoration-color:var(--muted);text-underline-offset:3px}.rqt button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}`;
      document.head.appendChild(e); }
    const t = o.r ? o : table(o); if (!t.r.length) return '';
    return '<div class="rqt-w"><table class="rqt"><thead><tr>' + t.h.map(h => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>'
      + t.r.slice(0, max || 99).map(r => '<tr>' + r.c.map((c, i) => '<td>' + (i === 1 && r.id ? '<button type="button" data-mcsel="' + Y.esc(r.id) + '" title="이 경기 분석 열기">' + cell(c) + '</button>' : cell(c)) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  // What the 비서 looked up for one answer stays with that answer, as it was counted then (the last 12).
  const LOOKED = d => Y.careerKey(d, 'aipc.look');
  function keep(d, id, os) {
    const s = Y.loadJson(LOOKED(d), {}) || {}, kind = new Set(os.map(o => o.q.show)), c = os.length > 1 && kind.size === 1 && (kind.has('team') || kind.has('player')) ? compare(os) : null;
    s[id] = { t: Date.now(), c, m: os.map(o => { const t = table(o), n = total(o); return { t: o.title, k: chips(d, o.q), n, h: t.h, r: t.r.slice(0, 20), all: t.r.length }; }) };
    Object.keys(s).sort((a, b) => s[b].t - s[a].t).slice(12).forEach(k => delete s[k]);
    Y.saveJson(LOOKED(d), s);
  }
  function shown(d, id) {
    const v = (Y.loadJson(LOOKED(d), {}) || {})[id]; if (!v) return '';
    if (!document.getElementById('rqcCss')) { const e = document.createElement('style'); e.id = 'rqcCss';
      e.textContent = `.rqc{margin:10px 0;padding:10px 12px;border:1px solid var(--line);border-radius:8px}.rqc-t th{white-space:normal!important}.rqc-1{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 14px;font-size:14px}.rqc-1 b{color:var(--acc-t,var(--acc))}.rqc-1 small{flex-basis:100%;color:var(--muted);font-size:12px}
.rqc details{margin-top:10px}.rqc details .rqt :is(th,td){padding-left:4px;padding-right:4px;font-size:13px}.rqc summary{cursor:pointer;font-weight:600;font-size:14px}.rqc h5{margin:12px 0 2px;font-size:13px;color:var(--muted);font-weight:600}`; document.head.appendChild(e); }
    const n = v.m.reduce((a, x) => a + x.all, 0), c = v.c && v.c.rows.length ? '<div class="rqt-w"><table class="rqt rqc-t"><thead><tr><th>경기당</th>' + v.c.head.map(h => '<th scope="col" style="text-align:right">' + Y.esc(h) + '</th>').join('') + '</tr></thead><tbody>' + v.c.rows.map(r => '<tr><td>' + Y.esc(r[0]) + '</td>' + r[1].map(x => '<td style="text-align:right">' + Y.esc(x) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : '';
    return '<div class="rqc">' + (c || v.m.map(x => '<div class="rqc-1"><span>' + Y.esc(x.t) + '</span><b>' + Y.esc(x.n[0]) + '</b><small>' + Y.esc(x.n[1]) + '</small></div>').join(''))
      + (n ? '<details><summary>근거 ' + n + '경기 보기</summary>' + v.m.map(x => x.r.length ? (v.m.length > 1 ? '<h5>' + Y.esc(x.t) + ' · ' + x.k.map(Y.esc).join(', ') + '</h5>' : '') + html(x) + (x.all > x.r.length ? '<h5>나머지 ' + (x.all - x.r.length) + '경기는 줄였어요</h5>' : '') : '').join('') + '</details>' : '') + '</div>';
  }
  document.addEventListener('click', e => { const o = e.target.closest && e.target.closest('.cc-ov [data-mcsel]'); if (o) setTimeout(() => { const v = document.querySelector('.cc-ov'); if (v) v.remove(); }); });
  // A single established shape cannot create a shots question. Use the same
  // XI fallback as decide, once per row, without reading any saved chart.
  const lineShapes = new WeakMap();
  function twoShapes(season) {
    const counts = new Map();
    let found = 0;
    for (const g of season) {
      if (!lineShapes.has(g)) {
        const xi = (g.men || []).filter(p => !p.sub);
        lineShapes.set(g,(xi.length === 11 && Y.startShape?.(xi)) || g.shape || '');
      }
      const shape = lineShapes.get(g);
      if (!shape) continue;
      const n = (counts.get(shape) || 0) + 1;
      if (n === 4 && ++found === 2) return true;
      counts.set(shape,n);
    }
    return false;
  }
  // A negative test only. Keep the ranking, roster and evidence rules in oneq.
  // A score-only match can still unlock a winless series. A past season can
  // supply a rematch. Never discard a pending answer or an older save here.
  function askPlan(d,nx,saved) {
    if (saved && Y.mods.decide) return 1;
    if (!nx || !d.gameDate || d.archive || d._rvArchived) return saved ? 1 : 0;
    const date = day(nx.date), gd = day(d.gameDate);
    if (date < gd) return saved ? 1 : 0;
    const all = rows(d), season = all.filter(r => !r.season || r.season === d.season);
    // decide.read needs at least three results on BOTH sides in one competition.
    // Only an arrival or a confirmed change of shape can supply this question.
    if (season.length >= 6 && (league(d,nx) || nx.comp)) {
      // The decision model can recover a missing division from a marked row.
      const division = d.division || season.find(r => r.league && r.comp)?.comp;
      const games = league(d,nx) ? season.filter(r => r.league ?? (!!division && r.comp === division))
                                 : season.filter(r => r.comp === nx.comp);
      if (games.length >= 6) {
        const between = t => day(t?.date) > games[2].date && day(t.date) < games.at(-3).date &&
          (games.length <= 10 || day(t.date) >= games.at(-11).date);
        if (list(d.market?.arrivals).some(between) ||
            list(Y.loadJson(Y.careerKey(d,'signings'),null)?.list).some(between) ||
            season.length >= 10 && games.filter(r => r.st?.TotalShots != null).length >= 6 &&
            twoShapes(season)) return Y.mods.decide ? 1 : 2;
      }
    }
    if (saved) return 1;
    if (!all.length) return 0;
    // A hat-trick may be enough for a personal record, even in one match.
    if (d.squad?.some(p => p?.goals >= 3) && season.reduce((n,r) => n + Math.max(0,r.gf),0) >= 3 &&
        (season.some(r => r.men?.length) || Y.perfAll(d)?.games?.length)) return 1;
    if (season.length >= 4 && season.filter(r => r.ev?.some(e => !e.us && e.t >= 75)).length >= 2) return 1;
    const name = n => String(Y.cleanName(n || '') || '').trim().normalize('NFC').toLowerCase();
    const opp = name(nx.opp), vs = all.filter(r => name(r.opp) === opp);
    return vs.length >= 3 || vs.some(r => r.ev?.some(e => !e.us && !e.og && e.who)) ? 1 : 0;
  }
  function earlyChange(k) {
    if (!k || /^yagobi\.(matches|matchlog)\./.test(k)) memo.k = '';
  }
  window.addEventListener?.('storage',e => {
    if (!Y.mods.oneq && !Y.mods.decide) earlyChange(e.key);
  });
  Y.mods.recq = { askPlan, earlyChange, invalidate() { memo.k = ''; }, keep, shown, html, rows, timed, stamp, run, clean, chips, total, table, compare, lines, shape, seasons, who, P, T, label };
  Y.mods.recq.lineup = men;   // Pure reader for just one recorded lineup.
})();
