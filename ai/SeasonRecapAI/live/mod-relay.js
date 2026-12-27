/* one-story-v2 (jacob 12-26 "29가지 다"): the 정보판, the 비서 and the broadcast graphics (mod-bcast.js) tell one story in turn. This file has what the first
   two add: the 정보판 cards 이 점수면 보통, 이 선수가 뛸 때, 오늘 걸린 기록, 교체 시계, 유망주 출전 시간, 방금 그 선수, 조언한 뒤 and 오늘의 주제, and the 비서's
   lines that belong to them. Read during our match only; the past is worked out once a match. Every figure is one FM has shown or our own record of the
   season; what is not known is not said. No forecast, no win %, nothing hidden, nothing about a league in a cup match. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.relay) return;
  var W = { id: '' }, SEEN = ['tail', 'over', 'sprint', 'dribble', 'open', 'ghost'], N1 = ['', '한', '두', '세', '네'];
  function X() { return window.YG_COH ? window.YG_COH() : null; }
  function num(v) { return v != null && v !== '' && isFinite(+v) ? +v : 0; }
  function men(m, ours, mh) { return ((ours === !!mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name; }); }
  function onP(p) { return p.off == null && !p.red && !p.gone && !p._mtOff; }
  function at(r, t) { return r.G.reduce(function (n, g) { return g.t <= t ? n + (g.us ? 1 : -1) : n; }, 0); }
  function sgn(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
  function wdl(L) { var w = [0, 0, 0]; L.forEach(function (r) { w[1 - sgn(r.us - r.th)]++; }); return w; }
  function said(w) { return ['승', '무', '패'].map(function (k, i) { return w[i] ? w[i] + k : ''; }).filter(Boolean).join(' '); }
  function jo(w, a, b) { return Y.jos ? Y.jos(w, a, b) : w + a; }
  // shots of both sides at a minute of this match: {u, t}; null when the page was not there yet
  function shots(m, mh, t) {
    var L = Y.state && Y.state.mcS && Y.state.mcS.live, P = L && L.id === W.id && Array.isArray(L.pts) ? L.pts : [], best = null; if (!P.length || +P[0].t > t + 1) return null;
    for (var i = 0; i < P.length && +P[i].t <= t; i++) best = P[i]; best = best || P[0];
    return mh ? { u: num(best.hh), t: num(best.ah) } : { u: num(best.ah), t: num(best.hh) };
  }
  function span(m, mh, a, b) { var p = shots(m, mh, a), q = p && shots(m, mh, b); return q && q.u >= p.u && q.t >= p.t ? { u: q.u - p.u, t: q.t - p.t } : null; }

  // ── the past, once a match ──
  function base(d, m, mh) {
    var x = X(); if (!x) return null; var id = x.mcId(m), run = m.gcRun || ''; if (W.id === id && W.run === run) return W;
    var cn = x.cleanName, day = String(m.date || d.gameDate || '').slice(0, 10), B = { id: id, run: run, cn: cn, ln: function (n) { return x.lastName(cn(n)) || cn(n); }, foe: cn(mh ? m.away : m.home), R: [], log: [], sq: {} };
    (d.squad || []).forEach(function (p) { if (p && p.name) B.sq[cn(p.name)] = p; });
    try {
      B.R = ((Y.mcThisSeason && Y.mcThisSeason(d)) || []).filter(function (r) { return r && r.date && String(r.date).slice(0, 10) < day && r.hs != null; }).map(function (r) {
        var h = r.mineHome != null ? !!r.mineHome : cn(r.home) === cn(d.club), us = num(h ? r.hs : r.as), th = num(h ? r.as : r.hs);
        var G = (Array.isArray(r.ev) ? r.ev : []).filter(function (e) { return e && e.k === 'goal' && e.t != null && isFinite(+e.t); }).map(function (e) { return { t: +e.t, us: !!e.home === h, who: e.who ? cn(e.who) : '', og: !!e.og }; }).sort(function (a, b) { return a.t - b.t; });
        return { day: String(r.date).slice(0, 10), opp: cn(h ? r.away : r.home), us: us, th: th, G: G, whole: G.length === us + th && G.filter(function (g) { return g.us; }).length === us, men: ((h ? r.hMen : r.aMen) || []).filter(function (p) { return p && p.name; }) };
      }).sort(function (a, b) { return a.day < b.day ? -1 : 1; });
    } catch (e) { x.diag('relay', e); }
    try { B.log = (x.recordMatches(d) || []).filter(function (g) { return g && /^[WDL]$/.test(g.res) && g.date && String(g.date).slice(0, 10) < day && (!g.club || g.club === d.club) && !x.isFriendlyComp(g.comp); }).sort(function (a, b) { return String(a.date) < String(b.date) ? -1 : 1; }); } catch (e) { x.diag('relay', e); }
    B.subs = B.R.map(function (r) { var on = r.men.filter(function (p) { return num(p.on) > 0; }).map(function (p) { return +p.on; }); return on.length && r.whole ? { r: r, t: Math.min.apply(null, on) } : null; }).filter(Boolean);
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
    // 이 점수면 보통: how this season's matches ended that stood like this at this minute
    if (play && min >= 20 && min <= 88 && Math.abs(diff) <= 3) {
      var P = B.R.filter(function (r) { return r.whole && at(r, min) === diff; }), w = wdl(P), how = diff ? N1[Math.abs(diff)] + ' 골 ' + (diff > 0 ? '앞선' : '뒤진') : '비기던';
      if (P.length >= 5) { var top = Math.max.apply(null, w); add('sofar', '이번 시즌 ' + min + '분에 ' + how + ' ' + P.length + '경기', said(w), '이 점수면 보통 이렇게 끝났어요', { t: 'cells', L: [['이겼어요', 0], ['비겼어요', 1], ['졌어요', 2]].map(function (k) { return { a: k[0], v: String(w[k[1]]), h: '경기', on: w[k[1]] === top ? 1 : undefined }; }) }, [{ a: '', k: '이긴 경기', b: String(w[0]), on: true }, { a: '', k: '비긴 경기', b: String(w[1]) }, { a: '', k: '진 경기', b: String(w[2]) }]); }
    }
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
    var L = Y.state && Y.state.mcS && Y.state.mcS.live, G = L && L.id === B.id && Array.isArray(L.ev) ? L.ev.filter(function (e) { return e && e.k === 'goal' && isFinite(+e.t); }).map(function (e) { return { t: +e.t, us: !!e.home === !!mh }; }) : [];
    var whole = G.length === us + ts, last = B.R.filter(function (r) { return r.whole; }).slice(-4), again = function (f) { return whole && G.some(function (g) { return !g.us && f(g); }) && last.some(function (r) { return r.G.some(function (g) { return !g.us && f(g); }); }); };
    var st = (mh ? m.hStats : m.aStats) || {}, sh = num(st.TotalShots), so = num(st.ShotsOnTarget), yel = men(m, true, mh).filter(function (p) { return p.yellow; }).length;
    var how = (d.stats && d.stats.hub && d.stats.hub.a && d.stats.hub.a.ah || []).filter(function (h) { return h && h.k && num(h.v) > 0; }).sort(function (a, b) { return b.v - a.v; })[0];
    out.next = again(function (g) { return g.t >= 80; }) ? '막판에 또 실점했어요. 체력 훈련을 넣어 봐요.' : again(function (g) { return g.t <= 15; }) ? '초반에 또 실점했어요. 시작 전에 수비 자리부터 맞춰요.' : ts >= 2 && how && /코너|세트|프리킥|corner|set/i.test(how.k) ? '우리 실점은 ' + how.k + '에서 가장 많아요. 세트피스 수비를 훈련해요.' : sh >= 12 && so * 4 <= sh ? '많이 찼는데 골문으로 잘 안 갔어요. 마무리 훈련을 넣어 봐요.' : yel >= 3 ? '경고가 많았어요. 다음 경기는 태클을 약하게 두고 시작해요.' : ts >= 3 ? '골을 많이 내줬어요. 수비 간격부터 다시 맞춰요.' : '';
    return out.good || out.bad || out.next ? out : null;
  }
  Y.relay = { cards: cards, tells: tells, advised: advised, lose: lose, after: after, _b: base, _reset: function () { W = { id: '' }; } };
  (Y.mods = Y.mods || {}).relay = Y.relay;
})();
