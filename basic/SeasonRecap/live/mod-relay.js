/* one-story-v2 (jacob 12-26 "29가지 다"): the 정보판, the 비서 and the broadcast graphics (mod-bcast.js) tell one story in turn. This file has what the first
   two add: the 정보판 cards 지금 이 흐름, 이 선수가 뛸 때, 오늘 걸린 기록, 교체 시계, 유망주 출전 시간, 방금 그 선수, 조언한 뒤 and 오늘의 주제, and the 비서's
   lines that belong to them. Read during our match only; the past is worked out once a match. Every figure is one FM has shown or our own record of the
   season; what is not known is not said. No forecast, no win %, nothing hidden, nothing about a league in a cup match. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.relay) return;
  var W = { id: '' }, SEEN = ['tail', 'over', 'sprint', 'dribble', 'open', 'ghost'], N1 = ['', '한', '두', '세', '네'];
  const X = () => window.YG_COH?.() || null;
  function num(v) { return v != null && v !== '' && isFinite(+v) ? +v : 0; }
  function men(m, ours, mh) { return ((ours === !!mh ? m.hMen : m.aMen) || []).filter(p => p?.name); }
  function onP(p) { return p.off == null && !p.red && !p.gone && !p._mtOff; }
  function at(r, t) { return r.G.reduce((n, g) => g.t <= t ? n + (g.us ? 1 : -1) : n, 0); }
  function sgn(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
  function wdl(L) { var w = [0, 0, 0]; for (const r of L) w[1 - sgn(r.us - r.th)]++; return w; }
  function said(w) { return ['승', '무', '패'].map((k, i) => w[i] ? w[i] + k : '').filter(Boolean).join(' '); }
  function jo(w, a, b) { return Y.jos ? Y.jos(w, a, b) : w + a; }
  // shots of both sides at a minute of this match: {u, t}; null when the page was not there yet
  function shots(m, mh, t) {
    var L = Y.state?.mcS?.live, P = L && L.id === W.id && Array.isArray(L.pts) ? L.pts : [], best = null; if (!P.length || +P[0].t > t + 1) return null;
    for (var i = 0; i < P.length && +P[i].t <= t; i++) best = P[i]; best = best || P[0];
    return mh ? { u: num(best.hh), t: num(best.ah) } : { u: num(best.ah), t: num(best.hh) };
  }
  function span(m, mh, a, b) { var p = shots(m, mh, a), q = p && shots(m, mh, b); return q && q.u >= p.u && q.t >= p.t ? { u: q.u - p.u, t: q.t - p.t } : null; }

  // ── the past, once a match ──
  function base(d, m, mh) {
    const x = X(); if (!x) return null;
    const id = x.mcId(m), run = m.gcRun || '', { career, club, season } = d;
    if (W.id === id && W.run === run && W.career === career && W.club === club && W.season === season && W.mh === mh) return W;
    const cn = x.cleanName, date = v => String(v).slice(0, 10), day = date(m.date || d.gameDate || '');
    const B = { id, run, career, club, season, mh, cn, ln: n => x.lastName(cn(n)) || cn(n), foe: cn(mh ? m.away : m.home), R: [], log: [], sq: {} };
    for (const p of d.squad || []) if (p?.name) B.sq[cn(p.name)] = p;
    try {
      B.R = (Y.mcThisSeason?.(d) || []).filter(r => r?.date && date(r.date) < day && r.hs != null && r.as != null).map(r => {
        const h = r.mineHome != null ? !!r.mineHome : cn(r.home) === cn(club), us = num(h ? r.hs : r.as), th = num(h ? r.as : r.hs);
        const G = (Array.isArray(r.ev) ? r.ev : []).filter(e => e?.k === 'goal' && e.t != null && isFinite(+e.t))
          .map(e => ({ t: +e.t, us: !!e.home === h, who: e.who ? cn(e.who) : '', og: !!e.og })).sort((a, b) => a.t - b.t);
        return { day: date(r.date), opp: cn(h ? r.away : r.home), us, th, G, whole: G.length === us + th && G.filter(g => g.us).length === us, men: men(r, true, h) };
      }).sort((a, b) => a.day < b.day ? -1 : 1);
    } catch (e) { x.diag('relay', e); }
    try {
      B.log = (x.recordMatches(d) || []).filter(g => g?.date && /^[WDL]$/.test(g.res) && date(g.date) < day && (!g.club || g.club === club) && !x.isFriendlyComp(g.comp))
        .sort((a, b) => String(a.date) < String(b.date) ? -1 : 1);
    } catch (e) { x.diag('relay', e); }
    B.subs = B.R.map(r => {
      const on = r.men.filter(p => num(p.on) > 0).map(p => +p.on);
      return on.length && r.whole ? { r, t: Math.min(...on) } : null;
    }).filter(Boolean);
    return (W = B);
  }

  // a run of matches, and the longest one so far
  function runs(L, ok) { var now = 0, best = 0; L.forEach(function (g) { now = ok(g) ? now + 1 : 0; best = Math.max(best, now); }); return { now: now, best: best }; }
  function record(B, mh) {
    if (B.rec !== undefined) return B.rec; B.rec = null; if (B.log.length < 15) return null;
    var side = B.log.filter(function (g) { return !!g.home === !!mh; }), here = mh ? '홈 ' : '원정 ', won = function (g) { return g.res === 'W'; }, held = function (g) { return g.res !== 'L'; };
    [[B.log, won, '', '연승', 3, '이기면'], [side, won, here, '연승', 3, '이기면'], [B.log, held, '', '경기 무패', 8, '안 지면'], [side, held, here, '경기 무패', 8, '안 지면']].some(function (k) {
      var r = runs(k[0], k[1]); if (r.now + 1 < k[4] || r.now + 1 < r.best || r.now === k[0].length) return false;
      B.rec = { n: r.now, best: r.best, what: k[2], k: k[3], if: k[5], won: k[1] === won }; return true;
    });
    return B.rec;
  }
  // with and without one of today's eleven; only matches since he first played for us this season
  function withMan(B, m, mh) {
    var ours = men(m, true, mh), xi = ours.filter(function (p) { return p.on == null; }).slice(0, 11), key = xi.map(function (p) { return p.name; }).join('|'); if (B.withKey === key) return B.with; B.withKey = key; B.with = null; if (xi.length < 11) return null;
    var full = B.R.filter(function (r) { return r.men.length >= 11; }), top = 0;
    xi.forEach(function (p) {
      var k = B.cn(p.name), has = function (r) { return r.men.some(function (q) { return B.cn(q.name) === k; }); }, from = full.findIndex(has); if (from < 0) return;
      var yes = [], no = []; full.slice(from).forEach(function (r) { (r.men.some(function (q) { return q.on == null && B.cn(q.name) === k; }) ? yes : has(r) ? [] : no).push(r); });
      if (yes.length < 5 || no.length < 3) return; var a = wdl(yes), b = wdl(no), gap = a[0] / yes.length - b[0] / no.length; if (gap < .25) return;
      var s = gap * Math.min(6, no.length); if (s > top) { top = s; B.with = { p: p, a: a, b: b, na: yes.length, nb: no.length }; }
    });
    return B.with;
  }
  // the man of theirs to watch: their top scorer in the league's list, or one who has scored against us this season
  function theme(d, m, mh, min) {
    var B = W; if (B.theme || min > 15) return B.theme || null; var opp = men(m, false, mh).filter(onP); if (opp.length < 11) return null;
    var got = null, goals = {}, cup = Y.cupDay && Y.cupDay(d, m);
    var L = ((d.stats && d.stats.league) || []).filter(function (b) { return b && /득점|골|goal/i.test(b.title || '') && !/실점|기대|선방|conced|expected/i.test(b.title || ''); })[0];
    (L && L.rows || []).filter(function (r) { return r && r.name && B.cn(r.team) === B.foe && num(r.value) >= 3; }).sort(function (a, b) { return b.value - a.value; }).some(function (r) { var p = opp.filter(function (q) { return B.cn(q.name) === B.cn(r.name); })[0]; if (p) got = { p: p, why: cup ? 'form' : 'top', g: num(r.value) }; return !!p; });
    if (!got) { B.R.forEach(function (r) { if (r.opp === B.foe) r.G.forEach(function (g) { if (!g.us && !g.og && g.who) goals[g.who] = (goals[g.who] || 0) + 1; }); }); opp.forEach(function (p) { var n = goals[B.cn(p.name)]; if (n && (!got || n > got.g)) got = { p: p, why: 'met', g: n }; }); }
    if (!got) return null; var no = num(got.p.no); B.theme = { name: got.p.name, no: no, why: got.why, g: got.g, by: no ? '상대 ' + no + '번' : '상대 ' + B.ln(got.p.name) };
    if (no && Y.castWant) try { Y.castWant('foe', no); } catch (e) { }
    return B.theme;
  }
  // one of ours a goal short of his 10th, 15th or 20th: told before (the board's card), shown on the goal (the graphic), and taken up by the 비서
  function mark(m, mh, min) {
    var B = W; if (B.mark || min > 80) return; var p = men(m, true, mh).filter(function (p) { var q = B.sq[B.cn(p.name)]; return onP(p) && !num(p.goals) && q && [9, 14, 19].indexOf(num(q.goals)) >= 0; }).sort(function (a, b) { return num(B.sq[B.cn(b.name)].goals) - num(B.sq[B.cn(a.name)].goals); })[0]; if (!p) return;
    B.mark = { name: p.name, n: num(B.sq[B.cn(p.name)].goals) + 1 }; if (Y.castWant) try { Y.castWant('mark', '시즌 ' + B.mark.n + '호', p.name); } catch (e) { }
  }
  // the man of the graphic that has just come up
  function scene(m, mh) {
    if (!Y.castUp || !Y.castAgo) return null; var hit = null;
    SEEN.forEach(function (k) { var u = Y.castUp(k), a = u && Y.castAgo(m, k); if (u && a != null && a <= 3 && u.w && u.w[0] && (!hit || u.at > hit.at)) hit = { kind: k, at: u.at, n: String(u.w[0]) }; });
    if (!hit) return null; var L = men(m, true, mh).filter(function (p) { return onP(p) && (W.ln(p.name) === hit.n || W.cn(p.name) === hit.n); }); return L.length === 1 ? { kind: hit.kind, at: hit.at, p: L[0] } : null;
  }

  // ── cards for the 정보판: [{key, tag, main, sub, pic, fmr, more}]; K.man(p, theirs) = his name, shirt and photo as the board draws them ──
  function cards(d, m, mh, min, us, ts, K) {
    var B = base(d, m, mh); if (!B) return []; var out = [], diff = us - ts, ours = men(m, true, mh), S;
    var add = function (key, tag, main, sub, pic, fmr, more) { out.push({ key: key, tag: tag, main: main, sub: sub || '', pic: pic, fmr: fmr, more: more }); };
    var solo = function (p, theirs, v, u, x) { return Object.assign({ t: 'solo' }, K.man(p, theirs), { v: String(v), u: u, x: x.slice(0, 3), o: theirs ? 1 : undefined }); };
    var rows = function (L) { return L.map(function (x, i) { return { a: '', k: x.k, b: String(x.v), on: i ? undefined : true }; }); };
    var play = !(Y.mcHalf && Y.mcHalf(m) === 'ht');
    mark(m, mh, min); theme(d, m, mh, min);
    // 방금 그 선수: his figures of today after the graphic of his moment
    if (play && (S = scene(m, mh))) {
      var p = S.p, F = [], ok = num(p.passes) >= 5 ? Math.round(100 * num(p.passesOk) / num(p.passes)) : 0;
      if (num(p.keyPasses)) F.push({ k: '키패스', v: num(p.keyPasses) }); if (num(p.shots)) F.push({ k: '슈팅', v: num(p.shots) }); if (num(p.dribbles)) F.push({ k: '드리블', v: num(p.dribbles) }); if (ok > 0 && ok <= 100) F.push({ k: '패스 성공', v: ok + '%' }); if (num(p.rating) > 0) F.push({ k: '평점', v: num(p.rating).toFixed(1) });
      var lead = { sprint: '드리블', dribble: '드리블', open: '슈팅', ghost: '슈팅' }[S.kind] || '키패스'; F.sort(function (a, b) { return (b.k === lead) - (a.k === lead); });
      if (F.length >= 2) add('scene', '방금 그 선수', B.ln(p.name) + ' ' + F[0].k + ' ' + F[0].v, '', solo(p, false, F[0].v, F[0].k, F.slice(1)), rows(F.slice(0, 3)));
    }
    // 조언한 뒤: ten minutes before and after what the 비서 asked for
    var A = B.adv; if (play && A && min - A.min >= 10 && min - A.min <= 15 && A.min >= 10) {
      var a0 = span(m, mh, A.min - 10, A.min), a1 = a0 && span(m, mh, A.min, A.min + 10);
      if (a1 && a0.u + a0.t + a1.u + a1.t >= 2) { var x0 = A.back ? a0.t : a0.u, x1 = A.back ? a1.t : a1.u; if (x0 !== x1) add('advice', '비서 조언 뒤', (A.back ? '상대 슈팅 ' : '우리 슈팅 ') + x0 + '개에서 ' + x1 + '개로', A.t, undefined, [{ a: String(a0.u), k: '조언 전 10분', b: String(a0.t) }, { a: String(a1.u), k: '조언 뒤 10분', b: String(a1.t), on: true }], { tw: [{ k: '조언 전 10분', a: a0.u, b: a0.t }, { k: '조언 뒤 10분', a: a1.u, b: a1.t }] }); }
    }
    // 오늘의 주제: how the man to watch is doing
    if (play && B.theme && min >= 12) { var q = men(m, false, mh).filter(function (p) { return p.name === B.theme.name && onP(p); })[0];
      if (q) { var g = num(q.goals), T = (g ? [{ k: '골', v: g }] : []).concat([{ k: '슈팅', v: num(q.shots) }], num(q.rating) > 0 ? [{ k: '평점', v: num(q.rating).toFixed(1) }] : [], num(q.keyPasses) ? [{ k: '키패스', v: num(q.keyPasses) }] : []); add('theme', '오늘 지켜볼 ' + B.theme.by, B.theme.by + ' ' + T[0].k + ' ' + T[0].v, '', solo(q, true, T[0].v, T[0].k, T.slice(1)), rows(T.slice(0, 3))); } }
    // 지금 이 흐름 takes the old sofar slot out of rotation. Only the three checkpoints below can interrupt.
    // 이 선수가 뛸 때
    if (play && min >= 11 && min <= 45) { var V = withMan(B, m, mh), wn = V && B.ln(V.p.name); if (V && onP(V.p)) add('withman', wn + ' 있을 때와 없을 때', '있을 때 ' + said(V.a), '없을 때 ' + said(V.b), { t: 'cells', L: [{ a: '선발 ' + V.na + '경기', v: said(V.a), h: '', on: 1 }, { a: '빠진 ' + V.nb + '경기', v: said(V.b), h: '' }] }, [{ a: '', k: '선발 ' + V.na + '경기', b: said(V.a), on: true }, { a: '', k: '빠진 ' + V.nb + '경기', b: said(V.b) }]); }
    // 오늘 걸린 기록: before the match has a shape, and again when it is coming true
    var Q = record(B, mh); if (play && Q && (min <= 28 || min >= 65 && (Q.won ? diff > 0 : diff >= 0))) { var next = Q.n + 1, nu = next > Q.best, tx = function (n) { return n + Q.k; }, u = Q.won ? '연승' : '경기';
      add('streak', '오늘 걸린 기록, ' + Q.what + (Q.won ? '연승' : '무패'), Q.if + ' ' + Q.what + tx(next), nu ? '이 팀에서 새 최고 기록' : '이 팀 최고 기록과 같아요', { t: 'cells', L: [{ a: '지금', v: String(Q.n), h: u }, { a: '오늘 ' + Q.if, v: String(next), h: u, on: 1 }, { a: '최고', v: String(Q.best), h: u }] }, [{ a: '', k: '지금', b: tx(Q.n) }, { a: '', k: '오늘 ' + Q.if, b: tx(next), on: true }, { a: '', k: '최고', b: tx(Q.best) }]); }
    // 교체 시계
    if (min >= 45 && min <= 75 && B.subs.length >= 5 && !ours.some(function (p) { return num(p.on) > 0; })) { var av = Math.round(B.subs.reduce(function (n, s) { return n + s.t; }, 0) / B.subs.length), ga = B.subs.reduce(function (n, s) { return n + s.r.G.filter(function (g) { return g.us && g.t >= s.t; }).length; }, 0);
      add('subclock', '교체 시계', '첫 교체는 보통 ' + av + '분', '그 뒤 우리 ' + ga + '골, ' + B.subs.length + '경기', { t: 'figs', L: [{ k: '첫 교체 평균', v: String(av), u: '분', hi: 1 }, { k: '그 뒤 우리 골', v: String(ga), u: '골' }] }, [{ a: '', k: '첫 교체 평균', b: av + '분', on: true }, { a: '', k: '그 뒤 우리 골', b: ga + '골' }]); }
    // 유망주 출전 시간
    if (min >= 30) { var kid = ours.map(function (p) { return { p: p, q: B.sq[B.cn(p.name)], t: min - num(p.on) }; }).filter(function (k) { return onP(k.p) && k.q && num(k.q.age) > 0 && num(k.q.age) <= 21 && num(k.q.minutes) >= 90 && k.t >= 10; }).sort(function (a, b) { return num(b.q.minutes) - num(a.q.minutes); }), k = kid.length && kid[Math.floor(min / 30) % kid.length];
      if (k) { var mins = String(Math.round(num(k.q.minutes))).replace(/\B(?=(\d{3})+$)/g, ','); add('kid', num(k.q.age) + '세 유망주, 이번 시즌', B.ln(k.p.name) + ' 이번 시즌 ' + mins + '분', '오늘 ' + k.t + '분', solo(k.p, false, mins, '분', [{ v: String(k.t), k: '오늘 뛴 분' }].concat(num(k.q.apps) ? [{ v: String(num(k.q.apps)), k: '경기' }] : [])), [{ a: '', k: '이번 시즌', b: mins + '분', on: true }, { a: '', k: '오늘', b: k.t + '분' }]); } }
    return out;
  }

  // ── the 비서 ──
  // the advice whose outcome the board shows: ours to shoot more, or theirs to shoot less
  function advised(d, m, mh, t, min) {
    var B = base(d, m, mh), id = String(t.id); if (!B) return;
    var fwd = /^(flank[LR]|sterile|pass|push|chase|weak:|alone:|corner|blocked|long)/.test(id), back = /^(keeper|pinned|star:|ocorner|press)/.test(id); if (/^flank[LR]$/.test(id) && Y.castWant) try { Y.castWant('more', id.slice(-1)); } catch (e) { }
    if ((fwd || back) && !(B.adv && min - B.adv.min < 15)) B.adv = { min: min, back: back, t: min + '분, ' + String(t.title || '').replace(/[^가-힣A-Za-z0-9 ·]/g, '').trim() };
  }
  // what the side loses when this man goes off; '' when nobody would miss anything in particular
  function lose(m, mh, p) {
    var L = men(m, true, mh).filter(onP), best = function (f, least) { var v = f(p), o = L.filter(function (q) { return q !== p && q.name !== p.name; }).reduce(function (n, q) { return Math.max(n, f(q)); }, 0); return v >= least && v > o; };
    if (best(function (q) { return num(q.aerialOk); }, 3)) return '빼면 공중볼이 약해지니 코너킥 수비를 조심해요.';
    if (best(function (q) { return num(q.keyPasses); }, 3)) return '빼면 찬스를 만들 사람이 줄어요. 다른 선수에게 그 역할을 맡겨요.';
    if (best(function (q) { return num(q.tackles) + num(q.interceptions); }, 5)) return '빼면 공을 끊어 줄 사람이 줄어요. 가운데 간격을 좁혀요.';
    if (best(function (q) { return num(q.dribbles); }, 4)) return '빼면 혼자 뚫어 줄 사람이 줄어요. 짧은 패스로 풀어요.';
    return '';
  }
  function swapped(m, mh, min) {   // the man of theirs who came on in the last four minutes, and where he plays
    var L = men(m, false, mh).filter(function (p) { return num(p.on) > 0 && min - p.on >= 0 && min - p.on <= 4 && onP(p); }), p = L[L.length - 1], s = p && Y.mcBitSlot && Y.mcBitSlot(p), ps = s && s.pos || ''; if (!p || !ps) return null;
    var left = /^L/.test(ps), wide = /^(LW|RW|LM|RM)$/.test(ps); return { p: p, k: ps === 'ST' ? 'st' : wide ? 'wing' : /^(CB|SW|LB|RB|LWB|RWB)$/.test(ps) ? 'back' : '', by: left ? '오른쪽' : '왼쪽' };
  }
  function fast(d, B, p) { return [d.scouted, d.scoutSearch, d.scouting].some(function (L) { return (L || []).some(function (q) { return q && q.name && q.club && B.cn(q.name) === B.cn(p.name) && B.cn(q.club) === B.foe && q.attrs && num(q.attrs.Pace) >= 15; }); }); }
  // lines for the 비서's own turn (mod-cohist.js tell: three a match, one kind once): [{kind, key, say, title}], what belongs to this very moment first
  function tells(d, m, mh, min, us, ts, quiet) {
    var B = base(d, m, mh); if (!B) return []; var out = [], late = [], diff = us - ts, ours = men(m, true, mh), S, x = X(), E = x.esc;
    var add = function (kind, key, title, say, last) { (last ? late : out).push({ kind: kind, key: 'relay:' + kind + ':' + key, say: say, title: title }); }, who = function (p) { return E(B.ln(p.name)); };
    var T = theme(d, m, mh, min);
    if (B.mark && !B.mark.done) { var k = ours.filter(function (p) { return p.name === B.mark.name; })[0]; if (k && num(k.goals) && us > 0) { var n = { 10: '열', 15: '열다섯', 20: '스무' }[B.mark.n], ease = onP(k) && (diff >= 2 || min >= 70 && diff > 0);
      add('mark', B.mark.n, '기록 달성', ['드디어 ' + n + ' 골이에요.' + (ease ? ' 남은 시간은 쉬게 해도 돼요.' : ' 오늘 감이 좋으니 공을 더 보내 줘요.'), who(k) + ' 선수가 시즌 ' + n + ' 골을 채웠어요.' + (ease ? ' 이제 아껴 줘도 돼요.' : ' 한 골 더 노려 봐요.'), '기다리던 ' + n + ' 번째 골이 나왔어요.' + (ease ? ' 박수 받으며 나오게 해 줘요.' : ' 이 흐름을 이어 가요.')]); } }
    if ((S = scene(m, mh))) {
      var w = who(S.p), L = { tail: ['뒷공간이 비었어요. 한 번 더 길게 보내요.', '방금처럼 긴 패스가 통해요. ' + w + ' 쪽에서 시작해 봐요.', '길게 넘기니 상대가 늦어요. 앞쪽 선수를 더 일찍 뛰게 해요.'],
        over: ['패스 하나로 여럿을 지웠어요. ' + w + ' 쪽으로 공을 모아 줘요.', '가운데 틈이 보여요. 한 번 더 찔러 봐요.', w + ' 발끝이 좋아요. 앞에서 받을 사람만 늘려 줘요.'],
        sprint: [w + ' 선수가 길게 달렸어요. 다음 공격은 반대쪽으로 돌려요.', '달리니까 길이 열려요. 공간이 보이면 또 뛰게 해요.', w + ' 선수가 숨을 고르게 잠깐 공을 돌려요.'],
        dribble: ['일대일이 통해요. ' + w + ' 쪽으로 공을 더 보내요.', w + ' 앞에 수비가 몰릴 거예요. 옆에 비는 선수를 봐요.', '혼자서도 뚫어요. 가까이 붙지 말고 자리를 비워 줘요.'],
        open: ['아무도 안 붙었어요. 그 자리로 한 번 더 넣어요.', '그쪽이 비어요. 크로스를 더 일찍 올려 봐요.', w + ' 선수를 놓치고 있어요. 상대가 고치기 전에 또 노려요.'],
        ghost: ['저 움직임을 못 따라와요. ' + w + ' 쪽으로 또 찔러 줘요.', '뒤에서 들어가는 걸 놓쳤어요. 한 번 더 같은 길로 가요.', w + ' 선수가 뛸 때 바로 내줘요. 상대가 늦어요.'] }[S.kind];
      add('scene', S.at, '방금 그 장면', L); }
    if (min >= 30 && min <= 88 && (S = swapped(m, mh, min)) && S.k) { var met = B.R.some(function (r) { return r.opp === B.foe && r.G.some(function (g) { return !g.us && !g.og && g.who === B.cn(S.p.name); }); }), v = fast(d, B, S.p), side = S.by;
      add('foesub', B.cn(S.p.name), '상대 교체', S.k === 'wing' ? [(v ? '빠른 측면 선수가 들어왔어요. ' : '상대가 측면 선수를 새로 넣었어요. ') + '우리 ' + side + ' 수비가 쉬지 못해요.', '새로 들어온 선수가 우리 ' + side + '을 노릴 거예요. 한 명 더 도와줘요.', '우리 ' + side + ' 앞이 바빠져요. 풀백을 너무 올리지 말아요.']
        : S.k === 'st' ? [(met ? '지난번에 우리한테 넣은 공격수가 들어왔어요. ' : '상대가 공격수를 새로 넣었어요. ') + '중앙 수비 뒤를 조심해요.', '힘이 남은 공격수가 들어왔어요. 뒷공간부터 막아요.', '상대가 앞을 바꿨어요. 중앙 수비 둘이 떨어지지 않게 해요.']
        : diff < 0 ? ['상대가 수비수를 넣었어요. 잠그려는 거니 폭을 넓게 써요.', '상대가 뒤를 채웠어요. 측면에서 흔들어 봐요.', '이제 내려앉을 거예요. 박스 밖 슈팅도 써 봐요.'] : ['상대가 수비수를 바꿨어요. 아직 몸이 덜 풀렸을 거예요. 그쪽을 노려요.', '새 수비수가 들어왔어요. 자리 잡기 전에 그쪽으로 가요.', '상대 뒤쪽이 바뀌었어요. 지금 빠르게 붙어 봐요.']); }
    if (T && min >= 3 && min <= 14) add('theme', B.cn(T.name), '오늘의 주제', [T.by + '만 막으면 돼요. ' + (T.why === 'met' ? '지난번에 우리한테 넣은 선수예요.' : '그 팀에서 가장 많이 넣은 선수예요.'), '오늘은 ' + jo(T.by, '을', '를') + ' 끝까지 지켜볼게요. ' + (T.why === 'met' ? '전에도 우리한테 넣었어요.' : '골이 가장 많은 선수예요.'), '오늘 할 일은 하나예요. ' + T.by + '에게 공이 편하게 가지 않게 해요.']);
    // the manager's own habit: when his first change came in matches that stood like this
    if (min >= 50 && min <= 72 && !ours.some(function (p) { return num(p.on) > 0; })) { var H = B.subs.filter(function (s) { return sgn(at(s.r, s.t - .5)) === sgn(diff); }), e = H.filter(function (s) { return s.t <= 60; }).length, z = H.filter(function (s) { return s.t >= 70; }).length, st = diff > 0 ? '앞설 때' : diff < 0 ? '지고 있을 때' : '비길 때';
      if (H.length >= 4 && e * 4 >= H.length * 3 && min <= 60) add('habit', st, '감독님 버릇', [st + ' 늘 60분 전에 바꾸셨어요. 오늘도 준비할까요?', '이럴 때 감독님은 일찍 바꾸시죠. 벤치에 몸 풀라고 할까요?', st + ' 첫 교체가 빨랐어요. 오늘은 누구부터 볼까요?'], 1);
      else if (H.length >= 4 && z * 4 >= H.length * 3 && min >= 58) add('habit', st, '감독님 버릇', [st + ' 늘 70분이 넘어서 바꾸셨어요. 오늘은 조금 일찍 어때요?', '이럴 때 감독님은 끝까지 기다리시죠. 오늘은 한 명 먼저 바꿔 봐요.', st + ' 첫 교체가 늦는 편이에요. 지친 선수부터 봐 줘요.'], 1); }
    // the last ten minutes in one sentence, after the 비서 has been quiet for a while
    var C = quiet >= 7 && min >= 20 && min <= 88 && !(min >= 45 && min <= 55) && span(m, mh, min - 10, min), c = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
    if (C && C.u + C.t >= 3 && Math.abs(C.u - C.t) >= 2 && C.u <= 10 && C.t <= 10) { var bad = C.t > C.u, f = c[C.t], o = c[C.u];
      add(min < 46 ? 'catch' : 'catch2', min, '지난 10분', bad ? ['10분 동안 슈팅을 ' + f + ' 번 내줬고, 우리는 ' + (C.u ? o + ' 번 찼어요.' : '못 찼어요.') + ' 한 번 끊어 가요.', '지난 10분은 상대가 ' + f + ' 번 찼어요. 라인을 조금 내려 숨을 골라요.', '잠깐 사이에 슈팅을 ' + f + ' 번 줬어요. 가운데부터 막아요.'] : ['10분 동안 ' + o + ' 번 찼고, 상대는 ' + (C.t ? f + ' 번뿐이에요.' : '한 번도 못 찼어요.') + ' 이대로 밀어요.', '지난 10분은 우리가 ' + o + ' 번 찼어요. 지금 흐름을 놓치지 말아요.', '우리가 계속 두드리고 있어요. 10분에 ' + o + ' 번이에요.'], 1); }
    return out.concat(late);
  }
  // after the whistle: how the man to watch did, and one thing to look at before the next match
  function after(d, m, mh, us, ts) {
    var B = base(d, m, mh); if (!B) return null; var x = X(), out = { good: '', bad: '', next: '' }, p = B.theme && men(m, false, mh).filter(function (p) { return p.name === B.theme.name; })[0];
    if (p) { if (num(p.goals)) out.bad = B.theme.by + '에게 ' + num(p.goals) + '골을 내줬어요'; else out.good = jo(B.theme.by, '을', '를') + ' 끝까지 막았어요'; }
    var L = Y.state?.mcS?.live, G = L && L.id === B.id && Array.isArray(L.ev) ? L.ev.filter(function (e) { return e && e.k === 'goal' && isFinite(+e.t); }).map(function (e) { return { t: +e.t, us: !!e.home === !!mh }; }) : [];
    var whole = G.length === us + ts, last = B.R.filter(function (r) { return r.whole; }).slice(-4), again = function (f) { return whole && G.some(function (g) { return !g.us && f(g); }) && last.some(function (r) { return r.G.some(function (g) { return !g.us && f(g); }); }); };
    var st = (mh ? m.hStats : m.aStats) || {}, sh = num(st.TotalShots), so = num(st.ShotsOnTarget), yel = men(m, true, mh).filter(function (p) { return p.yellow; }).length;
    var how = (d.stats && d.stats.hub && d.stats.hub.a && d.stats.hub.a.ah || []).filter(function (h) { return h && h.k && num(h.v) > 0; }).sort(function (a, b) { return b.v - a.v; })[0];
    out.next = again(function (g) { return g.t >= 80; }) ? '막판에 또 실점했어요. 체력 훈련을 넣어 봐요.' : again(function (g) { return g.t <= 15; }) ? '초반에 또 실점했어요. 시작 전에 수비 자리부터 맞춰요.' : ts >= 2 && how && /코너|세트|프리킥|corner|set/i.test(how.k) ? '우리 실점은 ' + how.k + '에서 가장 많아요. 세트피스 수비를 훈련해요.' : sh >= 12 && so * 4 <= sh ? '많이 찼는데 골문으로 잘 안 갔어요. 마무리 훈련을 넣어 봐요.' : yel >= 3 ? '경고가 많았어요. 다음 경기는 태클을 약하게 두고 시작해요.' : ts >= 3 ? '골을 많이 내줬어요. 수비 간격부터 다시 맞춰요.' : '';
    return out.good || out.bad || out.next ? out : null;
  }
  // 답 7. 누계는 경기 기록을 읽는 창에 한 벌만 둔다. 채팅 전용 창은 확정된 한 건만 읽는다.
  Y.said7 = (function () {
    const reader = typeof location !== 'undefined' && /[?&](overlay|mini)=1/.test(location.search) && !Y._feed;
    const channel = 'yagobi.fcfeed.said7';
    let S, remote;
    const name = s => typeof s === 'string' ? (Y.cleanName ? Y.cleanName(s) : s).trim() : '';
    const short = s => Y.lastName ? Y.lastName(s) : s.split(/\s+/).pop();
    const key = m => [m.date, m.home, m.away, m.gcRun || ''].join('|');
    function value(x, whole = true) {
      if (typeof x !== 'number' && (typeof x !== 'string' || !/^\d+(\.\d+)?$/.test(x.trim()))) return null;
      return Number.isFinite(+x) && +x >= 0 && (!whole || Number.isSafeInteger(+x)) ? +x : null;
    }
    function half(m) {
      const p = String(m.period || '').trim();
      if (/^(KickOff|FirstHalf|1st\s*half|전반)$/i.test(p)) return 1;
      if (/^(HalfTime|HT|하프타임)$/i.test(p)) return 0;
      if (/^(SecondHalf|2nd\s*half|후반)$/i.test(p)) return 2;
      return -1;
    }
    function notify(id) {
      for (const mod of [Y.chatLive, Y.mods.fanchat]) {
        try { if (mod && mod.retract7) mod.retract7(id); } catch (err) { if (Y.diag) Y.diag('said7', err); }
      }
    }
    // 채팅 선도 창이 바뀌어도 이미 쓴 한 줄을 다시 올리지 않는다. 분별 기록은 저장하지 않는다.
    function publish() {
      try {
        if (!S || !S.line) localStorage.removeItem(channel);
        else localStorage.setItem(channel, JSON.stringify({ key:S.key, line:S.line, at:Date.now() }));
      } catch (_) {}
    }
    function read(m) {
      let next = null;
      try { next = JSON.parse(localStorage.getItem(channel)); } catch (_) {}
      if (!m || !next || !next.line || next.key !== key(m)) next = null;
      if (remote && !next && m && key(m) === remote.key) notify(remote.line.id);
      remote = next;
    }
    function retract() {
      if (!S) return;
      S.card = S.jump = S.fired = null;
      S.subs.clear();
      if (S.line) {
        const id = S.line.id;
        S.line = null;
        delete S.ok[id];
        publish();
        notify(id);
      }
    }
    function cancel(m) {
      if (S && m && S.key === key(m)) {
        retract();
        S.points.clear();
        S.used['state-' + checkpoint(m)] = true;
        S.block = S.joined;
      }
    }
    function offer(id, q, fields) {
      if (S.used[id] || S.alert === q.h + ':' + q.t) return;
      S.used[id] = S.ok[id] = true;
      S.line = Object.assign({ id, min:q.t, us:q.u, ts:q.v, half:q.h }, fields);
      S.coach = S.chat = false;
      publish();
    }
    function show(key, id, fields) {
      if (S.used[id] || S.alert === S.prev.h + ':' + S.prev.t) return;
      S.used[id] = true;
      S.card = Object.assign({ key, id, min:S.prev.t }, fields);
    }
    // IncOf는 사건이 없는 쪽에 null을 준다. 득점 수와 일치하는 공식 분만 사용한다.
    function events(m, mh, q) {
      const goals = [], flags = new Set(), sent = new Set(), hurt = new Set();
      let complete = true, voids = 0;
      for (const home of [true, false]) {
        const us = home === mh, list = home ? m.hInc : m.aInc;
        let n = 0;
        for (const i of list || []) {
          if (!i) continue;
          const type = String(i.type), who = name(i.p), k = Y.mcIncKind(type);
          const mt = /^(\d+)(?:\s*\+\s*(\d+))?/.exec(String(i.time || '').trim());
          const t = mt && +mt[1], extra = mt && +mt[2] || 0;
          if (type === '41' || /disallow|cancel|취소/i.test(type)) { voids++; continue; }
          if (k === 'goal' || k === 'og') {
            if (!t || t > q.t || (q.h === 1 && t + extra > q.t)) complete = false;
            n++;
            goals.push({ us, t, at:t + extra / 100, g:who, a:k === 'goal' ? name(i.p2) : '' });
          } else if (k === 'yellow' || k === 'red' || type === '6' || /injur|부상/i.test(type)) {
            if (t && t > q.t) continue;
            flags.add([us, type, who, i.time].join('|'));
            if (k === 'red') sent.add(us + who);
            else if (k !== 'yellow') hurt.add(us + who);
          }
        }
        if (n !== (us ? q.u : q.v)) complete = false;
        for (const p of (home ? m.hMen : m.aMen) || []) {
          if (!p) continue;
          if (p.red || p.yellow || p.inj) flags.add([us, p.name, !!p.red, !!p.yellow, !!p.inj].join('|'));
        }
      }
      goals.sort((a,b) => a.at - b.at);
      return { goals, flags, sent, hurt, complete, voids };
    }
    // 남은 벤치는 별도 목록이다. 최초 선발 명단과 교체로 들어온 사람만 참가자로 센다.
    function lineup(men, us, q, e) {
      const xi = us ? 'ours' : 'theirs', list = new Map(), counts = new Map();
      if (!Array.isArray(men)) return null;
      for (const p of men) {
        const n = name(p && p.name);
        if (!n || list.has(n) || typeof p.red !== 'boolean') return null;
        if (p.on != null && (value(p.on) == null || +p.on > q.t) || p.off != null && value(p.off) == null) return null;
        list.set(n, p);
        counts.set(short(n), (counts.get(short(n)) || 0) + 1);
      }
      if (!S[xi] && q.h === 1) {
        const starters = [...list].filter(([,p]) => !+p.on).map(([n]) => n);
        if (starters.length === 11) S[xi] = new Set(starters);
      }
      if (!S[xi] || [...S[xi]].some(n => !list.has(n))) return null;
      let active = 0, reds = 0;
      const live = new Set();
      for (const [n,p] of list) {
        if (S[xi].has(n) === (+p.on > 0)) return null;
        if (p.red || e.sent.has(us + n)) { reds++; continue; }
        if (p.off != null || p.gone || p._mtOff) continue;
        active++;
        if (counts.get(short(n)) === 1 && !p.inj && !e.hurt.has(us + n)) live.add(n);
      }
      return active + reds === 11 ? { list, live } : null;
    }
    function shooting(team, total) {
      if (!team) return null;
      const shots = new Map();
      let sum = 0;
      for (const [n,p] of team.list) {
        const x = value(p.shots);
        if (x == null) return null;
        shots.set(n, x);
        sum += x;
      }
      return sum === total ? shots : null;
    }
    function goalsNow(q, e, team) {
      const list = e.goals, last = list[list.length - 1], own = list.filter(g => g.us);
      if (S.line && S.line.id === '01' && (S.pair !== JSON.stringify(own.slice(0,2)) || !team ||
          !team.live.has(own[1].g) || !team.live.has(own[1].a))) retract();
      const jump = S.jump;
      if (!jump || !last || !last.us || q.t - jump.t > 1 || last.t < jump.t - 1 || jump.h !== q.h ||
          list.some((g,i) => i && g.at === list[i-1].at)) return;
      if (q.u === 2 && q.v <= 1 && jump.t >= 12 && jump.t <= 84 && team) {
        const f = own[0], b = own[1];
        if (b.t < 12 || b.t > 84) return;
        if ([b.g,b.a].some(n => !team.live.has(n) || +team.list.get(n).on > f.t)) return;
        if (!f.a || !b.a || f.g === f.a || b.g !== f.a || b.a !== f.g) return;
        const pair = { g:short(b.g), a:short(b.a) };
        S.pair = JSON.stringify(own);
        offer('01', q, pair);
        show('pair', 'pair', { ...pair, first:f.t, firstExtra:Math.round((f.at - f.t) * 100), second:b.t });
      }
      if (q.h === 2 && jump.t >= 50 && jump.t <= 88 && last.t >= 50 && last.t <= 88 && q.u === 2 && q.v === 2 &&
          list.every((g,i) => g.us === (i % 2 === 1)) &&
          S.trail.join('|') === '0-1|1-1|1-2|2-2') offer('05', q);
    }
    function four(q, team, goals) {
      const old = S.points.get(q.t - 15);
      if (!old || !old.by || !q.by || S.fired !== q.t || q.sh - old.sh !== 4 ||
          q.u !== old.u || q.v !== old.v || q.v < q.u || q.v > q.u + 1 ||
          !(q.h === 1 ? q.t >= 20 && q.t <= 42 : q.t >= 61 && q.t <= 80) ||
          goals.some(g => g.t > q.t - 15)) return;
      for (const n of team.live) {
        const start = old.by.has(n) ? old.by.get(n) : +team.list.get(n).on > old.t ? 0 : null;
        if (start != null && q.by.get(n) - start === 4) offer('02', q, { p:short(n) });
      }
    }
    function substitute(q, opp, goals) {
      if (q.h !== 2 || !opp || q.u !== q.v + 1) { S.subs.clear(); return; }
      for (const [n,p] of opp.list) {
        const t = +p.on, shots = value(p.onTarget), r = S.subs.get(n);
        if (!(t >= 46 && t <= 75 && t <= q.t && q.t <= t + 8) || shots == null ||
            !opp.live.has(n) || S.first.has(n) || goals.some(g => g.t >= t) ||
            r && (r.on !== t || shots < r.shots)) {
          S.subs.delete(n);
          continue;
        }
        if (t === q.t) {
          if (shots !== 0) { S.badSub.add(n); S.subs.delete(n); }
          if (!S.badSub.has(n)) S.subs.set(n, { on:t, shots });
        } else if (r) {
          if (shots === 2 && r.shots < 2) offer('03', q, { p:short(n) });
          r.shots = shots;
        }
      }
    }
    function possession(q) {
      const start = S.points.get(q.t - 10);
      if (!(q.h === 1 ? q.t >= 25 && q.t <= 42 : q.t >= 56 && q.t <= 75) ||
          q.u || q.v || !(q.pos >= 60 && q.pos <= 100) || !start ||
          [q.pass,q.sh,q.other,start.pass,start.sh,start.other].includes(null)) return;
      const passes = q.pass - start.pass, shots = q.other - start.other;
      if (passes < 60 || q.sh !== start.sh || shots < 2) return;
      offer('09', q);
      show('last10', 'last10-' + q.h, { passes, shots });
    }
    function perShot(q) {
      if (q.t !== (q.h === 1 ? 30 : 65) || !(q.x > 0 && q.y > 0) ||
          Math.min(q.sh, q.other) < 5 || Math.abs(q.sh - q.other) < 3) return;
      const us = q.x / q.sh, them = q.y / q.other, side = q.sh < q.other ? 1 : -1;
      const hi = side === 1 ? us : them, lo = side === 1 ? them : us;
      const eps = Number.EPSILON * Math.max(hi,lo);
      if (hi + eps < lo * 2 || hi - lo + eps < 0.06 || S.edge === side || S.used['xps-' + q.t]) return;
      if (S.card && S.card.min === q.t && S.card.key !== 'xps') return;
      S.edge = side;
      show('xps', 'xps-' + q.t, { us, them });
    }
    function tick(d) {
      const m = d && d.liveMatch && d.liveMatch.match;
      // 비서와 채팅, 방송, 정보판이 같은 입력을 읽어도 한 번만 처리한다.
      if (reader) { read(m && m.live && !m.done ? m : null); return; }
      if (!m || !m.live || m.done || /full.?time|^FT$|shootout|extra.?time|종료|연장/i.test(m.period)) {
        if (S) { S = null; publish(); }
        return;
      }
      if (m.replay === true || m.replay === 'True') return;
      const mh = m.mineHome, h = half(m), t = value(Y.mcMinute(m));
      if (typeof mh !== 'boolean' || !m.home || !m.away || !m.date || d.club && name(mh ? m.home : m.away) !== name(d.club)) {
        if (S) retract();
        return;
      }
      const id = key(m), a = (mh ? m.hStats : m.aStats) || {}, b = (mh ? m.aStats : m.hStats) || {};
      const q = { t, h, u:value(mh ? m.hs : m.as), v:value(mh ? m.as : m.hs), sh:value(a.TotalShots),
        other:value(b.TotalShots), pass:value(a.PassAttempts), pos:value(a.TotalPossession,false),
        x:value(a.ExpectedGoals,false), y:value(b.ExpectedGoals,false) };
      if (!S || S.key !== id || S.career !== d.career || S.club !== d.club || S.mh !== mh) {
        S = { key:id, career:d.career, club:d.club, mh, points:new Map(), subs:new Map(), badSub:new Set(), first:new Set(),
          used:{}, ok:{}, trail:[], joined:false };
        publish();
      }
      if (!S.joined) {
        if (h !== 1 || t == null || t > 1 || q.u !== 0 || q.v !== 0) return;
        S.joined = true;
      }
      if (d.version != null && S.version === d.version && S.match === m && !S.hidden && !S.block) return;
      const vis = Y.spoilSc && Y.spoilSc(m,true);
      if (vis && (vis.wait || vis.ft)) { S.hidden = true; return; }
      S.hidden = false;
      S.match = m; S.version = d.version;
      if (t == null || h < 0 || q.u == null || q.v == null) { retract(); S.points.clear(); return; }
      const mine = mh ? m.hMen : m.aMen, theirs = mh ? m.aMen : m.hMen;
      const fields = men => (men || []).map(p => p && [p.name,p.on,p.off,p.red,p.yellow,p.gone,p.inj,p._mtOff,p.shots,p.onTarget]);
      const sig = JSON.stringify([q,m.hInc,m.aInc,fields(mine),fields(theirs)]);
      if (sig === S.sig && !S.block) return;
      S.sig = sig;
      const prev = S.prev, e = events(m,mh,q);
      const changed = prev && (q.u !== prev.u || q.v !== prev.v);
      const cut = S.block || prev && (q.u < prev.u || q.v < prev.v || e.voids > S.voids);
      const urgent = S.flags && [...e.flags].some(k => !S.flags.has(k));
      S.flags = e.flags; S.voids = e.voids; S.block = false;
      if (h === 1) for (const p of theirs || []) if (p) S.first.add(name(p.name));
      const team = lineup(mine,true,q,e), opp = lineup(theirs,false,q,e);
      q.by = shooting(team,q.sh);
      if (prev && (prev.h !== h || t < prev.t)) {
        S.points.clear(); S.card = S.jump = S.fired = null;
        S.subs.clear();
        if (h === 2 && prev.h === 0) S.points.set(45, { ...prev, t:45 });
      }
      const corrected = prev && (['sh','other','pass','x','y'].some(k => prev[k] != null && q[k] != null && q[k] < prev[k]) ||
        prev.by && q.by && [...prev.by].some(([n,v]) => q.by.get(n) < v));
      if (cut || corrected) { S.points.clear(); retract(); }
      if (cut) S.used['state-' + checkpoint(m)] = true;
      if (changed) {
        // 교차 동점은 관측한 점수 순서와 공식 골 순서가 서로 맞아야 한다.
        const n = q.u + q.v;
        if (n <= 4) {
          S.trail.length = Math.max(0, n - 1);
          if (n) S.trail[n-1] = q.u + '-' + q.v;
        }
        S.card = null;
        S.subs.clear();
        S.jump = q.u === prev.u + 1 && q.v === prev.v ? q : null;
      }
      if (urgent) { S.alert = h + ':' + t; retract(); }
      if (prev && prev.sh != null && q.sh > prev.sh && prev.h === h) S.fired = t;
      S.prev = q;
      if (!h || cut || corrected || !e.complete) {
        if (!e.complete) {
          if (!changed && S.line && S.line.us === q.u && S.line.ts === q.v) retract();
          S.card = null; S.subs.clear();
        }
        return;
      }
      // 확정 후에도 정정되거나 출전 상태가 바뀐 줄은 대기열에서 거둔다.
      const line = S.line;
      if (line && line.half === h && line.us === q.u && line.ts === q.v) {
        const present = side => side && [...side.live].some(n => short(n) === line.p);
        if (line.id === '02' && (!q.by || !present(team)) ||
            line.id === '03' && (!present(opp) || ![...opp.live].some(n => short(n) === line.p && value(opp.list.get(n).onTarget) >= 2)) ||
            line.id === '05' && e.goals.some((g,i) => g.us !== (i % 2 === 1) || i && g.at === e.goals[i-1].at) ||
            line.id === '09' && [q.pos,q.sh,q.pass,q.other].includes(null)) retract();
      }
      if (S.card && (S.card.key === 'xps' && [q.x,q.y,q.sh,q.other].includes(null) ||
          S.card.key === 'last10' && [q.pos,q.sh,q.pass,q.other].includes(null))) S.card = null;
      S.points.set(t, q);
      for (const min of S.points.keys()) if (min < t - 15) S.points.delete(min);
      goalsNow(q,e,team);
      four(q,team,e.goals);
      substitute(q,opp,e.goals);
      possession(q);
      perShot(q);
    }
    function update(d) {
      try { tick(d); }
      catch (err) {
        S = remote = null;
        if (!reader) publish();
        if (Y.diag) Y.diag('said7', err);
      }
    }
    function take(kind,d,m) {
      update(d);
      const a = reader ? remote : S, line = a && a.line;
      if (reader && (!remote || Date.now() - remote.at > 30000 || kind !== 'chat')) return null;
      if (!line || !m || a.hidden || a.key !== key(m) || a[kind] || m.replay === 'True' || m.replay === true ||
          half(m) !== line.half || Y.mcMinute(m) < line.min || Y.mcMinute(m) > line.min + 1 ||
          value(m.mineHome ? m.hs : m.as) !== line.us || value(m.mineHome ? m.as : m.hs) !== line.ts) return null;
      if (kind === 'chat') {
        try {
          const row = JSON.parse(localStorage.getItem(channel));
          if (row && row.key === a.key && row.line.id === line.id) {
            if (row.chat) return null;
            row.chat = true;
            localStorage.setItem(channel, JSON.stringify(row));
          }
        } catch (_) {}
      }
      a[kind] = true;
      return line;
    }
    // 60:00 is the end of minute 60. mcMinute("60:00") is 61, the minute now in play.
    function checkpoint(m) {
      const h = half(m);
      if (h === 0 || h < 0 && Y.mcHalf && Y.mcHalf(m) === 'ht') return 45;
      if (h !== 2) return 0;
      // Between highlights the clock can jump over a whole minute. Up to five minutes later still counts:
      // pastCard drops it when a goal has been scored since.
      const mt = /^\s*(\d+)(?::\d\d|['′]?\s*$)/.exec(m.time || ''), t = mt ? +mt[1] : 0;
      return t >= 60 && t < 65 ? 60 : t >= 80 && t < 85 ? 80 : 0;
    }
    // Windowless OverlayFeed accepts relay but cannot load recq. Use the same, already
    // open, match archive in that case. Never reconstruct a missing goal from a score.
    function pastRows(d) {
      if (Y.mods.recq?.rows) return Y.mods.recq.rows(d);
      const out = [], have = new Set(), club = name(d.club);
      const friendly = Y.isFriendlyComp || (X() || {}).isFriendlyComp || (c => /친선|friendl|프리시즌|pre-?season|테스티모니얼|testimonial/i.test(c || ''));
      for (const r of Y.mcStore?.(d).list || []) {
        if (!r?.date || friendly(r.comp)) continue;
        const home = r.mineHome == null ? name(r.home) === club : !!r.mineHome;
        if (name(home ? r.home : r.away) !== club) continue;
        const date = String(r.date).slice(0,10);
        have.add(date);
        if (!Array.isArray(r.ev)) continue;
        const ev = r.ev.filter(e => e && e.k === 'goal').map(e => ({
          t: /^\s*45\s*\+/.test(e.tx || '') ? 45 : value(e.t),
          us: typeof e.home === 'boolean' ? e.home === home : null
        }));
        out.push({ date, home, gf:value(home ? r.hs : r.as), ga:value(home ? r.as : r.hs), ev, shootout:r.penWin || r.penLoss || r.pen === 'W' || r.pen === 'L' });
      }
      // As in recq.rows, a logged 0:0 is the only score-only line whose goal list is known.
      for (const r of Y.recordMatches?.(d) || []) {
        if (!r?.date || r.club && name(r.club) !== club || friendly(r.comp)) continue;
        const date = String(r.date).slice(0,10);
        if (!have.has(date) && value(r.gf) === 0 && value(r.ga) === 0)
          out.push({ date, home:r.home, gf:0, ga:0, ev:[] });
      }
      return out.sort((a,b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    }
    // One table per match. Each bucket has two series in chronological order.
    function pastTable(d, m) {
      const day = String(m.date).slice(0,10), save = String(d.gameDate || day).slice(0,10);
      const table = new Map(), club = name(d.club);
      if (!club || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return table;
      for (const r of pastRows(d)) {
        if (!r || !Array.isArray(r.ev) || !r.date || r.date >= day || r.date > save ||
            !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || r.club && name(r.club) !== club) continue;
        const parts = String(r.id || '').split('|');
        if (parts.length === 3 && name(parts[r.home ? 1 : 2]) !== club) continue;
        const gf = value(r.gf), ga = value(r.ga);
        if (gf == null || ga == null || r.ev.length !== gf + ga ||
            r.ev.some(e => !e || !value(e.t) || typeof e.us !== 'boolean') ||
            r.ev.filter(e => e.us).length !== gf) continue;
        const penalties = r.shootout || r.pen === 'W' || r.pen === 'L' || r.penWin || r.penLoss;
        const res = penalties || gf === ga ? 'D' : gf > ga ? 'W' : 'L';
        for (const t of [45,60,80]) {
          let diff = 0;
          for (const e of r.ev) if (e.t <= t) diff += e.us ? 1 : -1;
          const k = t + ':' + diff;
          if (!table.has(k)) table.set(k, { all:'', here:'' });
          const bucket = table.get(k);
          bucket.all += res;
          if (r.home === m.mineHome) bucket.here += res;
        }
      }
      return table;
    }
    function pastCard(m, d) {
      const t = checkpoint(m), id = 'state-' + t;
      const old = S.card && S.card.key === 'state' && S.card;
      if (old && (old.id !== id || old.hs !== value(m.hs) || old.as !== value(m.as))) S.card = null;
      if (!t || S.block || m.mineHome == null || !d.club || name(m.mineHome ? m.home : m.away) !== name(d.club)) return;
      // If a save is rolled back under a still-visible match, retire the old table.
      const today = String(d.gameDate || m.date).slice(0,10);
      if (S.pastDay && today < S.pastDay) { if (old) S.card = null; return; }
      if (S.used[id] || S.alert === half(m) + ':' + Y.mcMinute(m) || S.card && S.card.min >= t - 1) return;
      try { if (localStorage.getItem('yagobi.board.card.state') === 'off') return; } catch (_) {}
      const visible = Y.spoilSc ? Y.spoilSc(m, true) : m;
      if (!visible || visible.ft || visible.wait) return;
      const hs = value(visible.hs), as = value(visible.as);
      if (hs == null || as == null || hs !== value(m.hs) || as !== value(m.as)) return;
      // A 61st-minute goal is already on the screen. Don't attribute it to minute 60.
      let goals = 0;
      if ((m.hInc || []).concat(m.aInc || []).some(i => {
        if (!i) return false;
        const kind = Y.mcIncKind(i.type), minute = parseInt(i.time,10);
        if (kind === 'goal' || kind === 'og') { goals++; return t !== 45 && !(minute > 0 && minute <= t); }
        return (kind === 'red' || kind === 'yellow' || String(i.type) === '6' || /injur|부상/i.test(i.type)) && minute >= t;
      })) return;
      // At the whistle or the exact tick the score itself suffices. Later, wait for every
      // goal's minute before using that score. A late incident can still arrive on the next tick.
      if (t !== 45 && String(m.time).trim() !== t + ':00' && goals !== hs + as) return;
      S.used[id] = true;
      if (!S.past) { S.past = pastTable(d, m); S.pastDay = today; }
      const diff = m.mineHome ? hs - as : as - hs, bucket = S.past.get(t + ':' + diff);
      if (!bucket || bucket.all.length < 5) return;
      const here = bucket.here.length >= 8, series = here ? bucket.here : bucket.all;
      // The decision is based on this score margin at this checkpoint, not all home fixtures.
      const place = here ? (m.mineHome ? '홈' : '원정') : '홈·원정 전체';
      const w = series.split('W').length - 1, l = series.split('L').length - 1;
      const main = series.length + '경기 ' + w + '승 ' + (series.length-w-l) + '무 ' + l + '패';
      const same = [diff, place, main].join('|');
      if (!S.pastSeen) S.pastSeen = new Set();
      if (S.pastSeen.has(same)) return;
      S.pastSeen.add(same);
      const margin = Math.abs(diff), by = N1[margin] ? N1[margin] + ' 골' : margin + '골';
      const how = !diff ? '비기고 있던' : by + (diff > 0 ? ' 앞섰던' : ' 뒤졌던');
      S.card = { key:'state', id, min:t, hs, as, tag:'지난 기록', main, form:series.slice(-14),
        sub:(t === 45 ? '전반 종료 때 ' : t + '분에 ') + how + ' ' + place + ' 경기' };
    }
    // Only a filed question can enter the board. The clocks belong to infm.
    function askMatch(d, m, q) {
      return !!q && typeof m.mineHome === 'boolean' && (!q.season || q.season === d.season) &&
        name(m.mineHome ? m.home : m.away) === name(d.club) && String(d.gameDate || m.date).slice(0,10) >= q.date &&
        Y.mods.oneq.matches(q,m);
    }
    function askRun(q, today) {
      const goals = q.kind !== 'first' && q.kind !== 'shots', them = q.kind === 'late' || q.kind === 'mark';
      const decision = q.kind === 'share' || q.kind === 'shots';
      const previous = (q.ev || []).slice(-(decision ? q.n : 8)).slice(-8);
      if (!previous.length) return;
      const rows = today ? previous.concat(today) : previous;
      const cells = rows.map(r => {
        if (q.kind === 'shots') return value(r.shots);
        const gf = value(r.gf), ga = value(r.ga);
        if (q.kind === 'first') return gf == null || ga == null ? null : gf > ga ? '승' : gf < ga ? '패' : '무';
        const n = them ? ga : gf, g = value(r.g);
        return n == null || g == null || g > n || n > 6 ? null : [g,n-g];
      });
      if (cells.includes(null)) return;
      const label = (decision ? q.kind === 'share' ? '영입 뒤 ' : '변경 뒤 ' : '지난 ') + previous.length + '경기';
      return { type:goals ? 'goals' : q.kind, label:label + (today ? '와 오늘' : ''), cells };
    }
    function askCard(d, m, seen, end) {
      const api = Y.mods.oneq;
      if (!api || !m.live || !d.club || d.archive || /^(true|1)$/i.test(m.replay) ||
          (!end && (m.done || half(m) < 1 || !S || S.key !== key(m) || S.block || S.hidden)) ||
          (end ? seen.end : seen.start && seen.play)) return;
      const sc = Y.spoilSc ? Y.spoilSc(m, true) : m;
      if (!sc || sc.wait || sc.ft || value(sc.hs) == null || value(sc.as) == null ||
          value(sc.hs) !== value(m.hs) || value(sc.as) !== value(m.as)) return;
      const mh = m.mineHome, us = value(mh ? sc.hs : sc.as), them = value(mh ? sc.as : sc.hs);
      const min = value(Y.mcMinute(m));
      if (end && Y.mcConfirmedFT && !Y.mcConfirmedFT(d,m) && !/^After(ExtraTime|Penalties)$/i.test(m.period)) return;
      if (!end && !('q' in seen)) seen.q = api.current(d);
      const q = end ? api.result(d,m) : seen.q;
      if (!askMatch(d,m,q)) return;
      function line(phase, main, sub, today) {
        if (!main) return;
        return { key:'ask', id:'ask-' + phase, phase, tag:'오늘의 질문', main, sub, run:askRun(q,today) };
      }
      if (end) {
        if (!q.st || q.st === 'moved' || q.today && (+q.today.gf !== us || +q.today.ga !== them)) return;
        return line('end', api.reply(q), api.question(q), q.today);
      }
      const time = parseInt(m.time,10);
      if (!min || !Number.isFinite(time)) return;
      if (!seen.start && !seen.play && !us && !them && half(m) === 1 && time < 3 && /[1-9]/.test(m.time))
        return line('start', api.question(q), api.reason(q).split(/\.\s+/)[0]);
      if (seen.play) return;
      const subject = s => Y.jos(short(name(s)), '이', '가');
      if (q.kind === 'share' || q.kind === 'streak' || q.kind === 'best' || q.kind === 'mark') {
        const ourGoal = q.kind !== 'mark', count = ourGoal ? us : them;
        if (!count || q.kind === 'share' && count !== 1 || !q.name) return;
        const side = ourGoal ? mh : !mh;
        const incidents = (side ? m.hInc : m.aInc) || [];
        const goals = incidents.filter(i => i && Y.mcIncKind(i.type) === 'goal');
        if (goals.length !== count) return;
        const hit = goals.find(i => !i.og && name(i.p) && (q.kind === 'share' || name(i.p) === name(q.name)));
        if ((m.ev || []).some(i => i && i.k === 'goal' && i.og && i.home === side)) return;
        const at = hit && parseInt(hit.time,10);
        if (!at || at > min || min - at > 5) return;
        const g = name(hit.p) === name(q.name) ? 1 : 0;
        const lead = q.kind === 'share' ? g ? ' 오늘도 먼저 넣었어요' : ' 먼저 답했어요' : ourGoal ? ' 골을 넣었어요' : ' 또 넣었어요';
        return line('play', subject(hit.p) + lead, api.question(q), count === 1 ? { gf:us, ga:them, g } : null);
      }
      if (half(m) !== 2) return;
      const t = { shots:60, late:75, first:80 }[q.kind];
      if (!t || time < t || time >= t + 5) return;
      if (q.kind === 'shots') {
        const shots = value(((mh ? m.hStats : m.aStats) || {}).TotalShots);
        if (shots != null) return line('play', time + '분까지 슈팅 ' + shots + '개예요', api.question(q), {shots});
        return;
      }
      const score = us === them ? '비기고 있어요' : us > them ? '앞서고 있어요' : '뒤지고 있어요';
      return line('play', time + '분 · ' + us + ' 대 ' + them + ' ' + score, api.question(q));
    }
    // The latest confirmed decision only. League points never include a cup result.
    function decisionLine(d, m, day, api) {
      const model = api.read(d, d.season), e = model.events.at(-1);
      // A replay of today's fixture cannot confirm a change or add a result to the count.
      if (!e || !e.date || e.date >= day || e.confirmed >= day) return;
      const asked = Y.mods.oneq?.current(d);
      if (asked?.decision && asked.decision === e.id && askMatch(d,m,asked)) return;
      const games = model.all.filter(g => g.date < day && (g.date > e.date || (e.inclusive && g.date === e.date)));
      const n = games.length, milestone = n === 4 || n === 9;
      const opp = name(m.mineHome ? m.away : m.home);
      const reunion = (e.kind === 'in' || e.kind === 'starter') && opp && name(e.from) === opp;
      if (!milestone && !reunion) {
        // An offered card can be hidden by a goal or a pinned item. Only
        // the native/Web display receipt counts, never the offer here.
        if (n < 10 || !Y.loadJson) return;
        const seen = Y.loadJson(Y.careerKey(d, 'dcshown'), null);
        if (seen?.id && seen.season === d.season && seen.club === d.club &&
            seen.date >= String(d.clubJoined || '').slice(0,10) && seen.date <= day) return;
      }
      const player = name(e.name).replace(/[<>&\x00-\x1f]/g, '');
      const who = Array.from(player).length > 7 ? short(player) : player;
      const label = Array.from(who).length > 9 ? Array.from(who).slice(0, 8).join('') + '…' : who;
      const shape = String(e.to || '').match(/^\d(?:-\d){2,4}$/);
      const change = shape ? shape[0] + (/[036]$/.test(shape[0]) ? '으로' : '로') + ' 바꾸고' : '포메이션 변경 뒤';
      const what = { in:label + ' 영입 뒤', out:label + ' 방출 뒤', starter:label + ' 주전 기용 뒤',
        form:change, tactic:'전술 변경 뒤' }[e.kind];
      if (!what || (!label && ['in','out','starter'].includes(e.kind))) return;
      const tag = '공식전', main = what + ' ' + (n + 1) + '번째 경기';
      if (reunion) return { decision:e.id, tag, main, sub:'오늘 상대는 ' + label + '의 옛 팀이에요' };
      const results = games.map(g => g.shootout || g.gf === g.ga ? 'D' : g.gf > g.ga ? 'W' : 'L');
      const w = results.filter(r => r === 'W').length, draws = results.filter(r => r === 'D').length;
      const league = games.every(g => model.games.includes(g));
      return { decision:e.id, tag, main, sub:league ? '지난 ' + n + '경기 승점 ' + (3*w + draws) + '점' :
        '지난 공식전 ' + n + '경기 ' + w + '승 ' + draws + '무 ' + (n-w-draws) + '패' };
    }
    let lastDecision;
    function decisionCard(m, d) {
      const day = String(m.date).slice(0,10), today = String(d.gameDate || day).slice(0,10);
      const old = S.card && S.card.key === 'decide', h = half(m), t = value(Y.mcMinute(m));
      if (old && (today < day || S.decideSeason !== d.season || checkpoint(m) || h < 1)) S.card = null;
      if (S.used.decide || (lastDecision && lastDecision.match === S.key && lastDecision.career === d.career && lastDecision.club === d.club) ||
          S.card || S.block || h < 1 || t == null || checkpoint(m) || S.alert === h + ':' + t ||
          !d.season || !d.club || today < day || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
          name(m.mineHome ? m.home : m.away) !== name(d.club)) return;
      try { if (localStorage.getItem('yagobi.board.card.decide') === 'off') return; } catch (_) {}
      const visible = Y.spoilSc ? Y.spoilSc(m, true) : m;
      if (!visible || visible.wait || visible.ft || value(m.hs) == null || value(m.as) == null ||
          value(visible.hs) !== value(m.hs) || value(visible.as) !== value(m.as)) return;
      const fixture = !m.comp && (d.next || []).find(g => g && String(g.date).slice(0,10) === day && name(g.opp) === name(m.mineHome ? m.away : m.home));
      const comp = m.comp || fixture && fixture.comp;
      if (!comp || (Y.isFriendlyComp ? Y.isFriendlyComp(comp) : /친선|friendl|프리시즌|pre-?season|testimonial/i.test(comp))) return;
      // Only an active board requests the modules. The next normal tick reads the current match,
      // never a stale callback. The standalone windowless feed cannot load page modules.
      if ((!Y.mods.decide || !Y.mods.recq) && !S.decideAsked && !Y._feed) {
        const own = S;
        own.decideAsked = true;
        // Do not consume a milestone on a slow read or a failed first load.
        const retry = () => { own.decideAsked = false; };
        if (Y.loadDecide) Y.loadDecide(function () {}, retry);
        else if (Y.loadMod) Y.loadMod('recq', () => Y.loadMod('decide', null, retry), retry);
      }
      if (!Y.mods.decide || Y.loadDecide && !Y.mods.recq) return;
      S.used.decide = true;
      const line = decisionLine(d, m, day, Y.mods.decide);
      if (!line) return;
      lastDecision = { match:S.key, career:d.career, club:d.club };
      S.decideSeason = d.season;
      S.card = { key:'decide', id:'decide-' + (m.gcRun || ''), min:t, ...line };
    }
    function card(m, d) {
      if (!S || !m || !m.live || m.done || S.hidden || S.key !== key(m) || m.replay === true || m.replay === 'True') return null;
      if (d) {
        if (S.club !== d.club || S.career !== d.career || S.mh !== m.mineHome) return null;
        try { decisionCard(m, d); } catch (err) { if (Y.diag) Y.diag('decide', err); }
        try { pastCard(m, d); } catch (err) { if (Y.diag) Y.diag('state', err); }
      }
      return S.card || null;
    }
    function valid(id) { return !!(reader ? remote && remote.line.id === id : S && S.ok[id]); }
    return { tick:update, take, card, askCard, valid, cancel };
  })();
  if (Y.state && Y.state.data) Y.said7.tick(Y.state.data);

  Y.relay = { cards: cards, tells: tells, advised: advised, lose: lose, after: after, _b: base, _reset: function () { W = { id: '' }; } };
  (Y.mods = Y.mods || {}).relay = Y.relay;
})();

// said7-coach
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || !Y.said7 || Y.said7.coach7) return;
  // 답 7 · 완성 대사. 없는 말투에는 차분 여섯 줄만 사용한다.
  var CO7 = {
    '01': {
      calm: ['둘이 또 만날 수 있게 가까이 둬요.', '이번엔 건넨 쪽이 어디로 뛰는지 보죠.', '{g}도 내줄 줄 알아요. 옆을 받쳐 주죠.', '둘에게 시선이 쏠리면 반대쪽을 봐요.', '{a}도 마무리할 자리를 남겨 두죠.', '다음엔 둘 중 공 없는 쪽부터 보죠.'],
      fire: ['이번엔 거꾸로 해냈어요! 둘 다 살립시다!', '둘 다 끝낼 줄 알아요! 한 명 더 뛰어들죠!'],
      joker: ['둘이 골 하나씩 주고받고 빚이 없네요.', '득점란이랑 도움란, 이름만 맞바꾸면 되겠어요.'],
      tsun: ['…두 번째 골까지 보니까 둘을 떼긴 아깝네요.', '누가 넣을진 뻔한 줄 알았죠. 저도요.'],
      vet: ['내준 사람이 다시 들어갈 길을 터 주게.', '서로 한 골씩 챙겨 주니 보는 맛이 있구먼.'],
      mz: ['골이랑 도움 자리 바뀐 거 봄? 찰떡이다.', '둘 다 골도 도움도 됨. 다음엔 누가 찰까?'],
      busan: ['아까 받았다고 이번엔 챙겨 주네. 보기 좋다.', '둘이 붙여 놔 봐라. 누가 찰지 우예 알겠노.']
    },
    '02': {
      calm: ['{p} 옆에서 같이 끝낼 사람을 찾아보죠.', '이번엔 반대편에서 누가 들어오는지 봐요.', '{p} 쪽이 막히면 뒤로 내줄 곳이 필요해요.', '슛이 튈 때 한발 먼저 들어갈 동료를 붙이죠.', '슛을 맡길 곳이 하나 더 있으면 든든하겠어요.', '{p} 쪽으로 수비가 따라오면 그 뒤를 노려요.'],
      fire: ['{p} 혼자 다 찼어요! 옆에서도 달려듭시다!', '공이 튀면 다 같이! 골문 앞으로 갑시다!'],
      joker: ['슛 기록 적다가 이름 하나는 다 외웠어요.', '{p} 단독 공연에 듀엣 한 곡 어때요?'],
      tsun: ['…{p} 옆에 한 명 더 있으면 저도 덜 떨겠네요.', '누가 찰지 저까지 맞히면 좀 아쉽잖아요.'],
      vet: ['찰 사람이 둘이면 막는 쪽도 한 번 더 보네.', '{p}한테 몰릴 때 먼 쪽에서 들어가 보세.'],
      mz: ['최근 슛 목록에 {p}만 뜸. 옆자리도 쓰자.', '다음엔 {p}한테 붙으면 뒤에서 한 방 어때?'],
      busan: ['아까부터 혼자 다 찼네. 옆에 하나 붙이자.', '저짝으로 다 쏠리모 이짝서도 함 차 보자.']
    },
    '03': {
      calm: ['{p}에게 첫 패스가 가는 길부터 살펴요.', '새로 들어온 선수, 돌아설 틈을 줄여 보죠.', '{p} 쪽을 누가 맡고 있는지 확인해요.', '다음엔 저 선수가 어느 쪽으로 빠지나 보죠.', '{p} 쪽으로 붙을 때 뒤도 한 명 남겨요.', '다음엔 슛 전에 공 받는 자리부터 봐요.'],
      fire: ['또 골문 안쪽이에요! 차기 전에 붙읍시다!', '{p} 발까지 가는 공, 이번엔 먼저 끊어 봐요!'],
      joker: ['교체 메모에 밑줄을 벌써 두 번 그었네요.', '커피보다 저 선수 슛이 잠 깨는 데 낫네요.'],
      tsun: ['…저 선수 이름, 이렇게 빨리 외울 줄이야.', '슛이 좋긴 하네요. 더 볼 필요는 없겠죠?'],
      vet: ['새로 들어온 선수가 돌아서기 전에 붙어야겠네.', '저 친구한테 공이 어디서 오나 거슬러 보세.'],
      mz: ['들어온 지 얼마나 됐다고 벌써 또 유효야.', '{p} 슛 좀 무섭다. 받기 전부터 보자.'],
      busan: ['금방 들어온 저 선수 또 찼네. 누가 맡노?', '쟈한테 또 가기 전에 중간서 끊어 보자.']
    },
    '05': {
      calm: ['아까 동점 뒤에 내준 장면부터 떠올려 봐요.', '또 따라왔네요. 이번엔 재개 뒤 첫 공을 봐요.', '이제 쫓을 필요는 없어요. 한 번 쉬어 가죠.', '첫 동점 때보다 뒤를 더 챙기고 나가요.', '두 번 쫓아왔네요. 더 뛸 여력부터 살펴요.', '다음 골은 우리가 먼저 넣고 싶네요.'],
      fire: ['또 따라붙었어요! 이젠 우리가 앞설 차례죠!', '두 번 살린 경기예요! 재개부터 꽉 잡읍시다!'],
      joker: ['동점 인사는 오늘 두 번이면 충분하겠죠?', '이번엔 ‘앞서갑니다’도 좀 써 보고 싶어요.'],
      tsun: ['…두 번 다 믿긴 했어요. 두 번째는 좀 떨렸고요.', '동점도 좋죠. 이젠 먼저 웃어 보면 안 돼요?'],
      vet: ['따라갈 때 쓴 힘이 아깝지 않게 뒤를 보세.', '한 번 겪은 동점일세. 이번엔 첫 수비부터야.'],
      mz: ['동점골 또 봄. 이제 앞서는 버전도 보고 싶다.', '또 원점까지 왔다. 이번엔 공부터 챙기자.'],
      busan: ['또 따라왔데이! 인자 우리가 먼저 가 보자.', '아까 동점 되고 우쨌노. 이번엔 뒤도 보재이.']
    },
    '09': {
      calm: ['돌리는 동안 한 명은 수비 뒤로 뛰어 보죠.', '패스를 받을 자리를 골문 쪽에 하나 더 만들죠.', '저쪽만 슛까지 가네요. 공 뺏긴 뒤를 봐요.', '이번 공격은 슛 자리까지 몇 명이 가는지 보죠.', '한쪽에 오래 머물면 반대편을 일찍 써 봐요.', '공은 충분히 잡아요. 마지막 패스 길을 봐요.']
    }
  };
  function coach7(d, m, mh, cur, ev) {
    if (!Y.said7 || !m || !ev && cur.sec - cur.t2At < 120) return null;
    var x = Y.said7.take('coach', d, m, mh);
    if (!x || !CO7[x.id] || x.id === '01' && !(x.g && x.a) || /^(02|03)$/.test(x.id) && !x.p) return null;
    var goal = x.id === '01' || x.id === '05';
    if (goal && ev && !/^(goal|lead2)$/.test(ev.k) || !goal && ev && !/^(press|ontop)$/.test(ev.k)) return null;
    var cfg = Y.loadJson('yagobi.coach', {}) || {}, tone = cfg.tone;
    if (cfg.freq === 'off' || cfg.where && cfg.where.live === false ||
        !goal && (cfg.freq === 'goal' || cfg.mode === 'urgent' || cfg.muteTo > Date.now())) return null;
    if (!goal && cfg.lv && cfg.lv[x.id === '03' ? 'opp' : 'flow'] === 'off') return null;
    if (tone === 'busan') {
      var trial = Y.loadJson('yagobi.tonetrial', null), owned = Y.loadJson('yagobi.tones', []);
      if (!(trial && trial.tone === tone && trial.left > 0) && !(Array.isArray(owned) && owned.includes(tone))) tone = 'calm';
    }
    var bank = CO7[x.id], pool = Object.prototype.hasOwnProperty.call(bank, tone) ? bank[tone] : bank.calm;
    var seed = Array.from(cur.id + '|' + x.id).reduce(function (h, c) { return (h * 31 + c.charCodeAt(0)) >>> 0; }, 7);
    var text = pool[seed % pool.length].replace(/\{([gap])\}/g, function (_, k) { return Y.esc(x[k]); });
    if (!ev) ev = { k: goal ? 'goal' : 'said7', cls: goal ? 'goal' : 'chat' };
    if (!goal) ev.id = x.id === '03' ? 'star:said7' : 'alone:said7';
    ev.said7 = x.id;
    ev.title = { '01': '주고받은 두 골', '02': '혼자 끝낸 네 번', '03': '들어오자마자 두 번', '05': '두 번 따라잡은 날', '09': '공은 우리, 슛은 상대' }[x.id];
    // app.js의 공통 어미 변환, 이모티콘, 축약을 거쳐도 이 한 줄은 표의 문장 그대로 남긴다.
    Object.defineProperty(ev, 'text', { enumerable: true, get: function () { return text; }, set: function () {} });
    return ev;
  }

  function retract7(id) {
    var s = Y.state || {}, cur = s.coPrev, line = '';
    function keep(ev) {
      if (!ev || ev.said7 !== id) return true;
      line = ev.text;
      return false;
    }
    if (cur && cur.log) cur.log = cur.log.filter(keep);
    if (s.ovList) s.ovList = s.ovList.filter(function (row) { return keep(row.ev); });
    ['capEv', 'pinEv', 'ovcEv'].forEach(function (k) { if (!keep(s[k])) s[k] = null; });
    var feed = Y.loadJson('yagobi.cofeed', null);
    if (feed && cur && feed.id === cur.id && !keep(feed.ev)) Y.saveJson('yagobi.cofeed', null);
    if (!line) return;
    if (s.coKeep && String(s.coKeep.h).includes(line)) s.coKeep = null;
    var toast = typeof document !== 'undefined' && document.querySelector && document.querySelector('.co-toast');
    if (toast && toast.innerHTML.includes(line)) toast.remove();
  }

  function recall7(ev, cur) {
    if (ev.said7) return true;
    // 득점 때는 coTick이 불리지 않는다. 기존 골 알림에 한 줄만 넣어 VAR 연결도 유지한다.
    if (Y.said7 && !ev.id && /^(goal|lead2|press|ontop)$/.test(ev.k)) {
      var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match;
      if (m && coach7(d, m, m.mineHome != null ? !!m.mineHome : m.home === d.club, cur, ev)) return true;
    }
    return false;
  }
  Y.said7.coach7 = coach7;
  Y.said7.recall7 = recall7;
  Y.said7.retract7 = retract7;
  // 기본판의 창 없는 OverlayFeed는 chatlive와 matchday를 읽지 못한다. 기존 비서 연결점만 제공한다.
  if (Y._feed && !Y.chatLive) {
    Y.chatLive = {
      coTick: function (d, m, mh, cur) { return coach7(d, m, mh, cur); },
      coRecall: function (ev, cur) { recall7(ev, cur); return null; },
      post3: function () { return null; },
      post3Html: function () { return ''; },
      coach7: coach7,
      retract7: retract7
    };
    if (!Y.mday) Y.mday = { ev: function (d, m, mh) {
      if (Y.state.coPrev && !Y.state.addonEv) return coach7(d, m, mh, Y.state.coPrev);
    } };
  }
})();
