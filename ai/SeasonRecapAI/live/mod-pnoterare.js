// W-3. Factories only. The live match and the seen cards belong to mod-pnote.
(function () {
  'use strict';
  var Y = window.YG = window.YG || {};
  Y.mods = Y.mods || {};
  Y.mods.pnoterare = function ({
    S, E, appBest, bars, bgist, buildFacts, dots, esc, f1, f2, face, fji, gMin, games, gauge, goalsT, icon, lead, left, ln, myRow, nextGame, num, pair, pct, pie, proj, rank, recs, sd, spark, sq, stat
  }) {
    var H = Y.pnoteH;
    function chips(f, oppName) {
      var c = [];
      if (f.chase) c.push('📒 <b>' + chaseTxt(f) + '</b> = 시즌 ' + f.chase.M + '호' + (f.chase.first ? ', 팀에서 처음' : ''));
      if (f.streak >= 2) c.push('🔥 ' + f.streak + '경기 연속 골');
      if (f.h2h) c.push('⚔ ' + esc(oppName) + '전 ' + f.h2h.n + '경기 ' + (f.h2h.g ? f.h2h.g + '골' : f.h2h.a ? f.h2h.a + '도움' : '평균 ' + (f.h2h.r ? num(f.h2h.r).toFixed(1) : '-')));
      return c;
    }
    function chaseTxt(f) { return f.chase ? f.chase.left + f.chase.w + ' 더' : ''; }
    function sayLine(f, oppName, cond) {
      var nm = f.name.split(' ').slice(-1)[0], J = H.jos;
      if (f.h2h && f.h2h.g >= 2) return esc(oppName) + '만 만나면 터지네요. ' + (cond != null && cond < 65 ? '체력이 걱정이지만 조금 더 볼까요?' : '오늘도 믿어 봐요.');
      if (f.chase) return esc(nm) + ', 시즌 ' + f.chase.M + '호까지 ' + chaseTxt(f) + '예요. ' + (f.off && cond != null && cond < 70 ? '보통 ' + f.off + '분쯤 빼는데, 조금 더 둘까요?' : '찬스 오면 이 선수 쪽으로요.');
      if (f.streak >= 2) return esc(J(nm, '이', '가')) + ' ' + f.streak + '경기 연속 골 중이에요. 기록 이어 가 봐요.';
      if (cond != null && cond < 62 && f.off) return esc(nm) + ' 체력이 ' + cond + '%예요. 보통 ' + f.off + '분쯤 바꿔 왔어요.';
      return esc(nm) + ' 오늘 흐름 괜찮아요. 계속 지켜볼게요.';
    }
    function view(f, now, cond, oppName) {
      var d = now != null && f.avg ? now - f.avg : null;
      return { f: f, now: now, cond: cond, d: d, chips: chips(f, oppName), say: sayLine(f, oppName, cond), opp: oppName };
    }
    function sample() { var t = Date.now(), old = null; for (var i = 0; i < S.buf.length; i++) { if (t - S.buf[i].t >= 15000) old = S.buf[i]; } return old || S.buf[0] || null; }
    function pick(d, m, mh, min) {
      if (!S.facts || S.factsFor !== S.id) { S.facts = buildFacts(d, m, mh); S.factsFor = S.id; }
      var men = (mh ? m.hMen : m.aMen) || [], old = sample(), held = {};
      if (old) men.forEach(function (p) { if (p && p.name && (p.goals | 0) > ((old.g[p.name]) | 0)) held[p.name] = 1; });   // a goal FM has not shown yet: not this player
      var oppName = H.cleanName(mh ? m.away : m.home);
      var c = men.filter(function (p) { return p && p.name && !p.red && !held[p.name] && !S.shown[H.cleanName(p.name)] && S.facts[H.cleanName(p.name)] && !S.facts[H.cleanName(p.name)].keeper; })
        .map(function (p) { var f = S.facts[H.cleanName(p.name)], r = old && old.r[p.name] != null ? old.r[p.name] : null; return { p: p, f: f, r: r, s: f.score + (r != null && f.avg && r - f.avg >= 0.6 ? 1.5 : 0) + (p.cond != null && p.cond < 66 && f.off ? 1 : 0) }; })
        .filter(function (o) { return o.s >= 1.5 || (o.r != null && o.f.avg && o.r - o.f.avg >= 0.8); })
        .sort(function (a, b) { return b.s - a.s || (b.r || 0) - (a.r || 0); })[0];
      if (!c) return null;
      S.shown[c.f.k] = 1;
      var cond = old && old.c[c.p.name] != null ? old.c[c.p.name] : (c.p.cond != null ? Math.round(c.p.cond) : null);
      return view(c.f, c.r, cond, oppName);
    }
    var JX = [
      [/승리 다음|after a win/i, 'afterwin', '이긴 다음 경기', '이기면 계속 이겨요', '이기면 방심해요'],
      [/패배 다음|after a loss|after a defeat/i, 'afterloss', '진 다음 경기', '지면 바로 반등해요', '지면 연패 조심'],
      [/휴식 후|쉬고|break|rest/i, 'afterbreak', '10일 넘게 쉬고 온 날', '쉬고 오면 강해요', '쉬고 오면 무거워요'],
      [/3일 안에|빡빡한|tight|congest/i, 'tight', '3일 안에 또 뛰는 날', '빡빡해도 강해요', '빡빡하면 지쳐요'],
      [/컵 경기|cup/i, 'aftercup', '컵 경기 다음 리그', '컵 다음엔 더 강해요', '컵 다음엔 무거워요'],
      [/주중|midweek/i, 'midweek', '주중 경기', '주중 경기 강자', '주중엔 무거워요'],
      [/주말|weekend/i, 'weekend', '주말 경기', '주말의 지배자', '주말 징크스']];
    var JDAY = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    function jinxOne(s) {
      s = String(s || ''); if (s.indexOf('—') < 0) return s ? { raw: s, k: 'raw', head: s, lab: '', ppg: null } : null;   /* an older/odd line: shown as it is */
      var pg = /([\d]+(?:\.\d+)?)\s*(?:\(|points|$)/.exec(s.replace(/.*승점\s*/, '')), r = /\((\d+)-(\d+)-(\d+)\)/.exec(s), bad = /징크스|무거|방심|연패|후유증|바닥|조심|jinx|complacent|heavy|tired|hangover/i.test(s), k = null, lab = '', head = '';
      for (var i = 0; i < JX.length; i++) if (JX[i][0].test(s)) { k = JX[i]; break; }
      if (k) { lab = k[2]; head = k[bad ? 4 : 3]; }
      else { var dy = JDAY.filter(function (d) { return s.indexOf(d) >= 0; })[0]; if (!dy) return null; lab = dy + ' 경기'; head = dy + (bad ? ' 징크스' : ' 강자'); k = [0, 'day' + JDAY.indexOf(dy)]; }
      return { k: k[1], lab: lab, head: head, bad: bad, ppg: pg ? Math.round(+pg[1] * 10) / 10 : null, n: r ? +r[1] + +r[2] + +r[3] : 0 };
    }
    function jinxToday(c) {
      var today = Date.parse(c.m.date || c.d.gameDate || ''), on = {}; if (isNaN(today)) return on;
      var dw = new Date(today).getUTCDay(); on['day' + dw] = 1; if (dw === 0 || dw === 6) on.weekend = 1; else if (dw >= 2 && dw <= 4) on.midweek = 1;
      var p = (c.d.recent || []).filter(function (g) { return g && g.date && Date.parse(g.date) < today; })[0];
      if (p) { if (p.res === 'W') on.afterwin = 1; if (p.res === 'L') on.afterloss = 1; var gap = Math.round((today - Date.parse(p.date)) / 864e5); if (gap >= 10) on.afterbreak = 1; if (gap >= 1 && gap <= 3) on.tight = 1; if (p.league === false) on.aftercup = 1; }
      return on;
    }
    function jinxCard(c) {
      var J = (c.d.extras || {}).jinx; if (!J || !J.length) return null;
      var F = J.map(jinxOne).filter(Boolean); if (!F.length) return null;
      var on = jinxToday(c), hit = F.filter(function (f) { return on[f.k]; }), f = hit[0] || F[0];
      var R = c.d.records || {}, h = R.home || {}, a = R.away || {}, P = (h.played || 0) + (a.played || 0), avg = P >= 5 ? Math.round(((h.won || 0) * 3 + (h.drawn || 0) + (a.won || 0) * 3 + (a.drawn || 0)) / P * 10) / 10 : null;
      return { tag: '징크스', t: hit.length ? '오늘이 딱 그날' : '이 팀의 징크스', g: icon(f.bad ? '🔮' : '🍀'),
        l1: '<em' + (f.bad ? ' class="bad"' : '') + '>' + E(f.head) + '</em>',
        l2: f.raw ? '' : E(f.lab) + (f.ppg != null ? ' 평균 승점 ' + f.ppg.toFixed(1) : '') + (avg != null && f.ppg != null ? ' · 평소 ' + avg.toFixed(1) : '') };
    }
    function memCard(c) { var Y0 = window.YG; if (!Y0.coHist) { if (!S.chAsk && window.YG_FM) { S.chAsk = 1; try { window.YG_FM().loadMod('cohist'); } catch (e) { } } return null; } try { return Y0.coHist.strip(c.d, c.m, c.mh, icon); } catch (e) { return null; } }
    function tmc(c, us, right) { var t = us ? c.U : c.T; return '<div class="nx-tm">' + (right ? E(t.s) + '<i style="background:' + t.col + '"></i>' : '<i style="background:' + t.col + '"></i>' + E(t.s)) + '</div>'; }
    function vs(c, a, b, lb, fa, fb) { return tmc(c, 1) + '<b class="nx-big">' + (fa != null ? fa : a) + '</b><div class="nx-bar"><div>' + lb + '</div><p><i style="width:' + pct(a, b).toFixed(0) + '%;background:' + c.U.col + '"></i><i style="flex:1;background:' + c.T.col + '"></i></p></div><b class="nx-big">' + (fb != null ? fb : b) + '</b>' + tmc(c, 0, 1); }
    function lgBoard(c, re) { var B = ((c.d.stats || {}).league || []).filter(function (b) { return b && re.test(String(b.title || '')) && !/평균|기대|90|당|xG|%/i.test(String(b.title || '')); })[0]; return B && Array.isArray(B.rows) && B.rows.length ? B : null; }
    function preCar(c) { var pre = H.loadJson('yagobi.fj.pre', {}) || {}; return pre.car && H.cleanName(pre.club || '') === H.cleanName(c.d.club || '') ? pre.car : null; }
    function fjStar(c, half) {   // PLAYER FOCUS 대신: ≥10 min on the pitch with a rating of 7.0+, or a goal / assist; numbers ≥15 s old; once a half
      var old = sample(); if (!old) return null; var men = (c.mh ? c.m.hMen : c.m.aMen) || [], pk = H.pick ? H.pick() : null, best = null;
      men.forEach(function (p) { if (!p || !p.name || p.red || S.shown['fjs:' + p.name]) return; var r = (old.r || {})[p.name], g = (old.g || {})[p.name] | 0, held = (p.goals | 0) > g, a = held ? 0 : p.assists | 0;
        if (r == null || (p.min != null && p.min < 10)) return; if (!(r >= 7.0 || g + a > 0)) return; var sc = r + g * 0.8 + a * 0.5 + (pk && H.cleanName(pk.name) === H.cleanName(p.name) ? 0.15 : 0); if (!best || sc > best.sc) best = { p: p, r: r, g: g, a: a, sc: sc }; });
      if (!best) return null; var p = best.p, sp = sq(c, p.name) || {}, avg = sp.rating > 0 ? +sp.rating : null, d = avg ? best.r - avg : null; S.shown['fjs:' + p.name] = 1;
      var f = (S.facts || {})[H.cleanName(p.name)], form = f && f.form ? f.form.slice(-4) : [], isPk = pk && H.cleanName(pk.name) === H.cleanName(p.name);
      var st = [best.g ? best.g + '골' : '', best.a ? best.a + '도움' : '', p.shots > 0 ? '슈팅 ' + p.shots : '', p.keyPasses > 0 ? '키패스 ' + p.keyPasses : '', p.tackles > 0 ? '태클 ' + p.tackles : '', p.saves > 0 ? '선방 ' + p.saves : '', p.passes >= 10 && p.passesOk != null ? '패스 ' + Math.round(p.passesOk / p.passes * 100) + '%' : ''].filter(Boolean).slice(0, 4);
      return { tag: '주인공', t: half + ' 주인공' + (isPk ? ' · ★ 내가 찍은 선수' : ''), g: face(c, p.name, sp.id) + (form.length >= 2 ? spark(form.concat([best.r])) : ''),
        l1: '<em>' + E(ln(p.name)) + '</em> 평점 ' + f1(best.r) + (d != null && Math.abs(d) >= 0.2 ? ' · 시즌 평균 ' + f1(avg) + ' <span class="nx-up' + (d < 0 ? ' dn' : '') + '">' + (d > 0 ? '▲' : '▼') + f1(Math.abs(d)) + '</span>' : ''), l2: st.join(' · ') };
    }
    function oneOf(c, n) { var k = H.cleanName(n); return (c.d.table || []).filter(function (r) { return r && H.cleanName(r.team) === k; })[0] || null; }
    function winp(G) { return G.length ? Math.round(G.filter(function (g) { return g.res === 'W'; }).length / G.length * 100) : null; }
    var RATE = { PassCompletionPercentage: 1, TotalPossession: 1, AverageRatingFloat: 1 };
    function usual(c, k) {
      var T = H.loadJson('yagobi.pnote.ts', {}) || {}, v = []; Object.keys(T).forEach(function (id) { var g = T[id]; if (id !== S.id && g && g.s && g.s[k] != null && g.min >= 80) v.push(RATE[k] ? g.s[k] : g.s[k] * 90 / g.min); });
      if (v.length < 3) return null; var a = v.reduce(function (t, x) { return t + x; }, 0) / v.length; return { a: a, n: v.length };
    }
    function vsUsual(c, k, lb, unit, dp) {
      var u = usual(c, k), x = stat(c, k, 1); if (!u || x == null || c.min < 15) return null; var exp = RATE[k] ? u.a : u.a * c.min / 90, fm = function (v) { return dp ? v.toFixed(dp) : Math.round(v); };
      var d = x - exp, big = Math.abs(d) >= (RATE[k] ? 3 : Math.max(1, exp * 0.15));
      if (+fm(Math.abs(d)) === 0) return sd('평소 대비', '평소만큼', (RATE[k] ? '평소 ' : '이 시간 평소 ') + fm(exp) + (unit || ''));
      return sd('평소 대비', (d >= 0 ? '+' : '−') + fm(Math.abs(d)) + (unit || ''), (RATE[k] ? '평소 ' : '이 시간 평소 ') + fm(exp) + (unit || '') + (big ? '' : ' · 비슷해요'));
    }
    function alt(c, k, lb, fm) { var p = pair(c, k); return p ? sd(lb, (fm ? fm(p[0]) : p[0]) + ' : ' + (fm ? fm(p[1]) : p[1]), '우리 : 상대') : null; }
    function vsNum(k, lb, unit, dp, ak, al, af) { return function (c) { return vsUsual(c, k, lb, unit, dp) || (ak ? alt(c, ak, al, af) : null); }; }
    function delayedStats(c) {
      var o = c.old, age = o && Date.now() - o.t;
      return Y.pn4On() && o && !c.scoreHeld && o.t >= S.goalAt && age >= 15000 && age <= 40000 && o.min != null && o.min <= c.min &&
        o.mh === c.mh && o.usGoals === c.sc.us && o.theirGoals === c.sc.th ? o : null;
    }
    function comparison(c, lab, ko) {
      var s = delayedStats(c), pair = s && (lab === 'PASS' ? s.pass : s.duels);
      if (!pair || !pair.every(Number.isFinite)) return null;
      var [a, b] = pair, diff = Math.round(a) - Math.round(b);
      var big = Math.round(a) + '%', em = '상대 ' + Math.round(b) + '%';
      var cap = diff ? (diff > 0 ? '+' : '') + diff + '%p' : '동률';
      return {tag:'경기 숫자', t:ko, l1:'<em>' + big + '</em> · ' + em,
        op4:{lab, ko, ctx:c.U.n + ' vs ' + c.T.n, big, em},
        pic:{type:'bar', exact:1, a, b, la:c.U.s, lb:c.T.s, cap} };
    }
    var make = {
      rival: function (c) {
        var r = (c.d.extras || {}).rival; if (!r || H.cleanName(r.team) !== H.cleanName(c.oppName) || !r.played) return null;
        return { tag: '라이벌', t: E(r.subtitle || r.title || '라이벌전'), g: '<div class="nx-pie" style="background:conic-gradient(var(--uic5_17_1, #6fe3a0) 0 ' + pct(r.won, r.played - r.won) + '%,#c9d2e3 0 ' + pct(r.won + r.drawn, r.lost) + '%,#ff6b6b 0)"><span>' + r.played + '</span></div>', l1: '<em>' + r.won + '승 ' + r.drawn + '무 ' + r.lost + '패</em>', l2: E(r.verdict || '') + (r.gf != null ? ' · 득실 ' + r.gf + ':' + r.ga : '') };
      },
      half: function (c) {
        var x = pair(c, 'ExpectedGoals'), s = pair(c, 'TotalShots'), p = pair(c, 'TotalPossession'); if (!x || !s) return null;
        return { tag: '전반', t: '전반 요약', g: vs(c, x[0], x[1], '슈팅 ' + s[0] + ' : ' + s[1] + (p ? ' · 점유 ' + Math.round(p[0]) + '%' : ''), f2(x[0]), f2(x[1])), l1: 'xG <em>' + f2(x[0]) + '</em> : ' + f2(x[1]), l2: '슈팅 ' + s[0] + ' : ' + s[1] };
      },
      now: function (c) {
        if (!Y.pnNow || c.scoreHeld || c.min - Math.max(c.changed || 0, S.goalMin || 0) <= 2 ||
            (S.goalAt && Date.now() - S.goalAt < 25000)) return null;
        return Y.pnNow(c, function () {
          var valid = recs(c).filter(r => (!r.date || r.date < c.m.date) &&
            r.ev.every(e => !e || e.k !== 'goal' || typeof e.home === 'boolean' && gMin(e)));
          return goalsT({ d:c.d, _r:valid }, 1);
        }, S.shown);
      },
      goalobj: function (c) {
        var ms = (c.d.missions || []).filter(function (x) { return x && x.category === '순위' && x.state !== 1; })[0], me = myRow(c); if (!ms || !me) return null; var P = proj(c);
        return { tag: '시즌 목표', t: E(ms.name), g: icon('🎯'), l1: '지금 <em>' + (P ? P.to : me.pos) + '위</em>' + (P && P.from != null && P.to !== me.pos ? ' (경기 전 ' + me.pos + '위)' : ''), l2: E(ms.status || '') + (ms.how ? ' · ' + E(ms.how) : '') };
      },
      tired: function (c) {
        var o = c.old; if (!o) return null; var low = null; Object.keys(o.c).forEach(function (n) { var v = o.c[n]; if (v != null && v < 70 && !c.gone[n] && (!low || v < low.v)) low = { n: n, v: v }; }); if (!low) return null;
        var f = c.facts && c.facts[H.cleanName(low.n)];
        return { tag: '체력', t: '가장 지친 선수', g: face(c, low.n) + gauge(low.v, f && f.off ? 100 * f.off / 90 : null, low.v < 62 ? '#ff6b6b' : '#ff9b6a'), l1: '<em>' + E(ln(low.n)) + '</em> ' + low.v + '%', l2: f && f.off ? '평소 ' + f.off + '분쯤 교체' : '교체 고민할 때예요' };
      },
      onegoal: function (c) {
        if (c.sc.us - c.sc.th !== 1) return null; var G = games(c), one = G.filter(function (g) { return g.res === 'W' && g.gf - g.ga === 1; }).length; if (G.length < 4) return null;
        return { tag: '기록', t: '한 골 차 리드', g: icon('🛡'), l1: '이번 시즌 1골 차 승리 <em>' + one + '번</em>', l2: '조금만 버티면 돼요' };
      },
      next: function (c) {
        var n = nextGame(c); if (!n) return null; var days = c.d.gameDate && n.date ? Math.round((Date.parse(n.date) - Date.parse(c.d.gameDate)) / 864e5) : null; if (days != null && (days < 0 || days > 60)) days = null; var o = (c.d.table || []).filter(function (r) { return H.cleanName(r.team) === H.cleanName(n.opp); })[0];
        return { tag: '다음 경기', t: days != null ? days + '일 뒤' : E(n.comp || ''), g: o && o.form ? dots(String(o.form).split('').slice(-5)) : icon('📅'), l1: '<em>' + (n.home ? '홈' : '원정') + ' · ' + E(H.cleanName(n.opp)) + '</em>', l2: E(n.comp || '') + (o ? ' · 상대 ' + o.pos + '위' : '') };
      },
      fjstar1: function (c) { return fjStar(c, '전반'); },
      fjstar2: function (c) { return fjStar(c, '후반'); },
      fjdanger: function (c) {
        var b = lgBoard(c, /득점|골|goal/i); if (!b) return null; var at = -1; b.rows.some(function (r, i) { if (r && H.cleanName(r.team || '') === H.cleanName(c.oppName)) { at = i; return true; } return false; }); if (at < 0) return null;
        var r = b.rows[at], om = ((c.mh ? c.m.aMen : c.m.hMen) || []).filter(function (p) { return p && H.cleanName(p.name) === H.cleanName(r.name); })[0] ;
        var td = om && om.shots > 0 ? '슈팅 ' + om.shots + (om.onTarget > 0 ? ' (유효 ' + om.onTarget + ')' : '') : '';
        return { tag: '상대 경계', t: E(c.oppName) + ' 공격의 핵심', g: fji('g04'), l1: '<em>' + E(ln(r.name)) + '</em> 리그 ' + E(r.value) + '골 · 득점 ' + (at + 1) + '위', l2: om ? (td ? '오늘 ' + td : '오늘 선발로 뛰는 중') : '오늘은 벤치 또는 결장' };
      },
      fjclub: function (c) {
        var car = preCar(c); if (!car) return null; var best = null, ls = S.lastSc && Date.now() - S.lastSc.at < 150000 ? S.lastSc.n : '';   // fj-dedup-v1: the goal card just showed the scorer's 구단 통산 (방송 패널 rule: one story, once)
        Object.keys(car).forEach(function (k) { var v = car[k], nm = c.onPitch[k]; if (!nm || !v || !(v[1] >= 5) || best || (ls && H.cleanName(nm) === H.cleanName(ls))) return; var g = v[1], rk = v[2], up = rk > 1 ? Object.keys(car).filter(function (x) { return car[x][2] === rk - 1; })[0] : null, ug = up ? car[up][1] : null, ns = (Math.floor(g / 25) + 1) * 25;
          if (up && ug - g <= 2 && ug - g >= 0) best = { n: nm, g: g, rk: rk, l2: (ug === g ? '<em>' + E(ln(up)) + '</em>와 공동 ' + (rk - 1) + '위 · 한 골이면 단독' : (rk - 1) + '위 ' + E(ln(up)) + ' (' + ug + '골)까지 ' + (ug - g) + '골'), w: rk <= 3 ? '구단 레전드 도전' : '구단 기록 도전' };
          else if (g >= 20 && ns - g <= 2) best = { n: nm, g: g, rk: rk, l2: '구단 통산 ' + ns + '골까지 ' + (ns - g) + '골', w: '구단 이정표' }; });
        if (!best) return null;
        return { tag: '구단 기록', t: best.w, g: face(c, best.n) + fji('g11'), l1: '<em>' + E(ln(best.n)) + '</em> 구단 통산 ' + best.g + '골' + (best.rk ? ' · 역대 ' + best.rk + '위' : ''), l2: best.l2 };
      },
      fjapps: function (c) {
        var car = preCar(c), hit = car && appBest(c,car);
        if (!hit) return null;
        S.shown['apps:'+H.cleanName(hit.n)+':'+hit.a] = 1;
        return { tag: '이정표', t: '구단 ' + hit.a + '번째 경기', g: face(c, hit.n) + fji('a07'), l1: '<em>' + E(ln(hit.n)) + '</em> 오늘 구단 ' + hit.a + '경기째', l2: (hit.g > 0 ? '구단 통산 ' + hit.g + '골' + (hit.rk ? ' · 역대 ' + hit.rk + '위' : '') + ' · ' : '') + '야고비 기록 기준' };
      },
      fjback: function (c) {
        var G = games(c); if (G.length < 5) return null; var pick = null;
        Object.keys(c.onPitch).some(function (k) { var idx = -1; for (var i = 0; i < Math.min(G.length, 20); i++) { if ((G[i].ps || []).some(function (q) { return q && H.cleanName(q.n) === k && (q.m || 0) > 0; })) { idx = i; break; } } if (idx >= 3) { var x = (G[idx].ps || []).filter(function (q) { return H.cleanName(q.n) === k; })[0]; pick = { n: c.onPitch[k], gap: idx, r: x && x.r }; return true; } return false; });
        if (!pick) return null; var inj = (c.d.injuries || []).some(function (i) { return i && H.cleanName(i.player) === H.cleanName(pick.n); });
        return { tag: '복귀', t: '돌아온 선수', g: face(c, pick.n), l1: '<em>' + E(ln(pick.n)) + '</em> ' + pick.gap + '경기 만에 출전', l2: pick.r ? '마지막 출전 평점 ' + f1(pick.r) + (inj ? ' · 부상 기록 있음' : '') : '오랜만에 그라운드로' };
      },
      fjsign: function (c) {
        var A = ((c.d.market || {}).arrivals || []).filter(function (x) { return x && x.player && c.onPitch[H.cleanName(x.player)]; }); if (!A.length) return null;
        var o = A.map(function (x) { var p = sq(c, x.player); return p ? { x: x, p: p, s: (p.goals || 0) * 2 + (p.assists || 0) + (p.rating || 0) } : null; }).filter(function (o) { return o && (o.p.apps || 0) >= 2; }).sort(function (a, b) { return b.s - a.s; })[0]; if (!o) return null;
        var p = o.p, fee = o.x.fee || o.x.feeText || '';
        return { tag: '영입', t: '이번 시즌 영입', g: face(c, p.name), l1: '<em>' + E(ln(p.name)) + '</em> 우리 팀에서 ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움', l2: (p.rating > 0 ? '평균 평점 ' + f2(p.rating) : '') + (fee && typeof fee === 'string' ? (p.rating > 0 ? ' · ' : '') + E(fee) : '') };
      },
      fjlast: function (c) {
        var pre = H.loadJson('yagobi.fj.pre', {}) || {}, L = pre.last, me = myRow(c); if (!L || !L.pos || !me || H.cleanName(pre.club || '') !== H.cleanName(c.d.club || '')) return null;
        var up = L.pos - (+me.pos || 0), same = !L.div || /championship|챔피언십/i.test(L.div) === /championship|챔피언십/i.test(c.d.division || L.div);
        return { tag: '지난 시즌', t: '지난 시즌 최종 순위와 비교', g: '<b class="nx-big" style="color:var(--uin27, #8b97ab)">' + L.pos + '</b><span class="nx-up ' + (up >= 0 ? '' : 'dn') + '">' + (up > 0 ? '▲' + up : up < 0 ? '▼' + (-up) : '–') + '</span><b class="nx-big" style="color:var(--uic3_17_1, #ffcf4a)">' + me.pos + '위</b>', l1: '지난 시즌 <em>' + L.pos + '위</em>' + (L.div && !same ? ' (' + E(L.div) + ')' : '') + ' → 지금 <em>' + me.pos + '위</em>', l2: L.out ? E(String(L.out).slice(0, 40)) : (up > 0 ? '작년보다 높은 곳에 있어요' : up < 0 ? '작년보다 아래예요' : '작년과 같은 자리') };
      },
      fjhatw: function (c) { var old = sample(); if (!old) return null; var n = Object.keys(old.g || {}).filter(function (k) { return old.g[k] === 2 && !c.gone[k]; })[0]; if (!n) return null; return { tag: '이벤트', t: '해트트릭 도전', g: face(c, n) + fji('g05'), l1: '<em>' + E(ln(n)) + '</em> 오늘 2골 · 한 골 더면 해트트릭', l2: '남은 시간 ' + Math.max(1, 90 - c.min) + '분' }; },
      fjsaves: function (c) { var k = ((c.mh ? c.m.hMen : c.m.aMen) || []).filter(function (p) { return p && p.saves >= 5 && !p.red; })[0]; if (!k) return null; return { tag: '이벤트', t: '선방 쇼', g: face(c, k.name) + fji('g07'), l1: '<em>' + E(ln(k.name)) + '</em> 오늘 선방 ' + k.saves + '회', l2: c.sc.th === 0 ? '아직 무실점' : '실점 ' + c.sc.th + ' · 막아낸 게 더 많아요' }; },
      fjplay: function (c) { var old = sample(), held = 0; ((c.mh ? c.m.hMen : c.m.aMen) || []).forEach(function (p) { if (p && old && (p.goals | 0) > ((old.g || {})[p.name] | 0)) held = 1; }); if (held) return null; var k = ((c.mh ? c.m.hMen : c.m.aMen) || []).filter(function (p) { return p && p.assists >= 2; })[0]; if (!k) return null; return { tag: '이벤트', t: '플레이메이커', g: face(c, k.name) + icon('🎯'), l1: '<em>' + E(ln(k.name)) + '</em> 오늘 ' + k.assists + '도움', l2: k.keyPasses > 0 ? '키패스 ' + k.keyPasses + '회' : '' }; },
      pass: function (c) {
        if (Y.pn4On()) return comparison(c, 'PASS', '패스 성공률');
        var p = pair(c, 'PassCompletionPercentage'), n = pair(c, 'PassCompleted'); if (!p) return null; return { tag: '경기 숫자', t: '패스 성공률', g: vs(c, p[0], p[1], n ? '패스 ' + n[0] + ' : ' + n[1] : '', Math.round(p[0]) + '%', Math.round(p[1]) + '%'), l1: '패스 <em>' + Math.round(p[0]) + '%</em> : ' + Math.round(p[1]) + '%', l2: n ? '패스 ' + n[0] + ' : ' + n[1] : '' }; },
      duels: c => comparison(c, 'DUELS', '공중 경합 승률'),
      keeper: function (c) {
        var s = delayedStats(c), p = s && s.keeper;
        if (!p) return null;
        var big = p.saves + '회', x = f2(p.xgp);
        return { tag:'경기 숫자', t:E(p.name), l1:'선방 <em>' + big + '</em>', l2:'막은 xG ' + x,
          op4:{lab:'KEEPER', ko:'골키퍼', ctx:p.name, big:big, em:'선방'},
          pic:{type:'kv', k:'막은 xG', v:x} };
      },
      prog: function (c) { var p = pair(c, 'ProgressivePasses'); if (!p || p[0] + p[1] < 4) return null; return { tag: '경기 숫자', t: '전진 패스', g: vs(c, p[0], p[1], '앞으로 나간 패스'), l1: '전진 패스 <em>' + p[0] + '</em> : ' + p[1], l2: '앞으로 나간 패스' }; },
      final3: function (c) { var p = pair(c, 'FinalThirdPasses'); if (!p || p[0] + p[1] < 4) return null; return { tag: '경기 숫자', t: '상대 진영 패스', g: vs(c, p[0], p[1], '공격 3분의 1 지역'), l1: '상대 진영 패스 <em>' + p[0] + '</em> : ' + p[1], l2: '공격 3분의 1 지역' }; },
      dist: function (c) { var p = pair(c, 'DistanceRan'); if (!p || p[0] <= 0) return null; var k = function (v) { return v > 500 ? v / 1000 : v; }; return { tag: '경기 숫자', t: '뛴 거리 · 팀 합계', g: vs(c, k(p[0]), k(p[1]), k(p[0]) >= k(p[1]) ? '오늘 더 많이 뛰었어요' : '상대가 더 많이 뛰었어요', f1(k(p[0])), f1(k(p[1]))), l1: '뛴 거리 <em>' + f1(k(p[0])) + 'km</em> : ' + f1(k(p[1])) + 'km', l2: '팀 합계' }; },
      avgr: function (c) { var p = pair(c, 'AverageRatingFloat'); if (!p || p[0] <= 0) return null; return { tag: '경기 숫자', t: '팀 평균 평점', g: vs(c, p[0], p[1], '', f2(p[0]), f2(p[1])), l1: '팀 평균 평점 <em>' + f2(p[0]) + '</em> : ' + f2(p[1]), l2: '' }; },
      cc: function (c) { var p = pair(c, 'ChancesCreated'); if (!p || p[0] + p[1] < 2) return null; return { tag: '경기 숫자', t: '만든 찬스', g: vs(c, p[0], p[1], '슈팅으로 이어진 패스'), l1: '만든 찬스 <em>' + p[0] + '</em> : ' + p[1], l2: '슈팅으로 이어진 패스' }; },
      corner: function (c) { var p = pair(c, 'Corners'), x = pair(c, 'CrossesCompleted'), y = pair(c, 'CrossAttempts'); if (!p || p[0] + p[1] < 2) return null; return { tag: '경기 숫자', t: '코너 · 크로스', g: vs(c, p[0], p[1], p[0] >= p[1] + 3 ? '세트피스 기회 우세' : p[1] >= p[0] + 3 ? '상대 세트피스 많음 · 박스 안 집중' : x && y ? '크로스 성공 ' + x[0] + '/' + y[0] : '코너킥'), l1: '코너킥 <em>' + p[0] + '</em> : ' + p[1], l2: x && y ? '크로스 성공 ' + x[0] + '/' + y[0] + ' · 상대 ' + x[1] + '/' + y[1] : '' }; },
      long: function (c) { var p = pair(c, 'LongShots'); if (!p || p[0] + p[1] < 2) return null; return { tag: '경기 숫자', t: '중거리 슈팅', g: vs(c, p[0], p[1], '박스 밖 슈팅'), l1: '중거리 슈팅 <em>' + p[0] + '</em> : ' + p[1], l2: '박스 밖 슈팅' }; },
      block: function (c) { var v = stat(c, 'ShotsBlockedDefending', 1); if (!v) return null; return { tag: '경기 숫자', t: '막아낸 슈팅', g: icon('🧱'), l1: '몸으로 막은 슈팅 <em>' + v + '</em>개', l2: E(c.oppName) + ' 슈팅을 막아냈어요' }; },
      wood: function (c) { var p = pair(c, 'ShotHitWoodwork'); if (!p || p[0] + p[1] < 1) return null; return { tag: '경기 숫자', t: '골대 맞힘', g: icon('🥅'), l1: '골대 <em>' + p[0] + '</em> : ' + p[1], l2: p[0] > p[1] ? '오늘 운이 없네요' : '운이 따랐어요' }; },
      tackle: function (c) { var a = pair(c, 'TackleCompleted'), b = pair(c, 'TackleAttempts'); if (!a || !b || !b[0]) return null; var p0 = a[0] / b[0] * 100, p1 = b[1] ? a[1] / b[1] * 100 : 0; return { tag: '경기 숫자', t: '태클 성공', g: pie(p0, '#ffcf4a', Math.round(p0) + '%') + pie(p1, c.T.col, Math.round(p1) + '%'), l1: '태클 <em>' + a[0] + '/' + b[0] + '</em> (' + Math.round(p0) + '%)', l2: '상대 ' + Math.round(p1) + '%' }; },
      foul: function (c) { var p = pair(c, 'FoulsMade'), y = pair(c, 'YellowCards'); if (!p || p[0] + p[1] < 4) return null; return { tag: '경기 숫자', t: '파울 · 경고', g: vs(c, p[0], p[1], y ? '경고 ' + y[0] + ' : ' + y[1] : '파울'), l1: '파울 <em>' + p[0] + '</em> : ' + p[1], l2: y ? '경고 ' + y[0] + ' : ' + y[1] : '' }; },
      offside: function (c) { var p = pair(c, 'Offsides'); if (!p || p[0] + p[1] < 2) return null; return { tag: '경기 숫자', t: '오프사이드', g: vs(c, p[0], p[1], p[1] > p[0] ? '상대가 자꾸 걸려요' : '침투 타이밍 조심'), l1: '오프사이드 <em>' + p[0] + '</em> : ' + p[1], l2: '' }; },
      flow: function (c) {
        var a = c.flowAt(c.min - 15), o = c.old; if (!a || !o) return null; var s0 = (o.us.TotalShots || 0) - (a.us.TotalShots || 0), s1 = (o.th.TotalShots || 0) - (a.th.TotalShots || 0), x0 = (o.us.ExpectedGoals || 0) - (a.us.ExpectedGoals || 0), x1 = (o.th.ExpectedGoals || 0) - (a.th.ExpectedGoals || 0); if (s0 + s1 < 2) return null;
        var per = c.flowBins(); return { tag: '흐름', t: '최근 15분', g: (per ? bars(per[0], c.U.col) + bars(per[1], c.T.col) : ''), l1: '최근 15분 슈팅 <em>' + s0 + ' : ' + s1 + '</em>', l2: 'xG ' + f2(x0) + ' : ' + f2(x1) + (s0 >= s1 + 3 ? ' · ' + H.jos(c.U.n, '이', '가') + ' 밀어붙여요' : s1 >= s0 + 3 ? ' · 상대가 밀어붙여요' : '') };
      },
      sotr: function (c) { var s = pair(c, 'TotalShots'), t = pair(c, 'ShotsOnTarget'); if (!s || !t || s[0] < 4) return null; var p0 = t[0] / s[0] * 100, p1 = s[1] ? t[1] / s[1] * 100 : 0; return { tag: '경기 숫자', t: '유효슈팅 비율', g: pie(p0, '#ffcf4a', Math.round(p0) + '%') + pie(p1, c.T.col, Math.round(p1) + '%'), l1: '유효슈팅 비율 <em>' + Math.round(p0) + '%</em>', l2: '슈팅 ' + s[0] + '개 중 ' + t[0] + '개 · 상대 ' + Math.round(p1) + '%' }; },
      xgg: function (c) { var x = stat(c, 'ExpectedGoals', 1); if (x == null || x < 0.6) return null; var g = c.sc.us, d = g - x; return { tag: '경기 숫자', t: 'xG와 실제 골', g: pie(Math.min(100, g / Math.max(x, 0.01) * 100), '#ffcf4a', g + '골'), l1: 'xG <em>' + f2(x) + '</em> · ' + g + '골', l2: Math.abs(d) < 0.3 ? '기대만큼 넣고 있어요' : d < 0 ? '기대보다 ' + f1(-d) + '골 덜 넣었어요' : '기대보다 ' + f1(d) + '골 더 넣었어요' }; },
      basic: function (c) { var x = pair(c, 'ExpectedGoals'), s = pair(c, 'TotalShots'), p = pair(c, 'TotalPossession'); if (!x || !s) return null; return { tag: '경기 숫자', t: 'xG · 슈팅', g: vs(c, x[0], x[1], '슈팅 ' + s[0] + ' : ' + s[1] + (p ? ' · 점유 ' + Math.round(p[0]) + '%' : ''), f2(x[0]), f2(x[1])), l1: 'xG <em>' + f2(x[0]) + '</em> : ' + f2(x[1]), l2: '슈팅 ' + s[0] + ' : ' + s[1] + (p ? ' · 점유 ' + Math.round(p[0]) + '%' : '') }; },
      topg: function (c) { var s = (c.d.squad || []).slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); }), p = s[0]; if (!p || (p.goals || 0) < 2) return null; return { tag: '시즌', t: '팀 득점 1위', g: face(c, p.name, p.id) + rank(s.slice(0, 3).map(function (q, i) { return { n: i + 1, name: ln(q.name), v: q.goals || 0, me: !i }; })), l1: '', l2: '' }; },
      teamrace: function (c) { var T = (c.d.table || []).slice().sort(function (a, b) { return (b.gf || 0) - (a.gf || 0); }), at = -1; T.forEach(function (r, i) { if (r.mine && at < 0) at = i; }); if (at < 0 || T.length < 4) return null; var R = T.slice(0, 2).map(function (r, i) { return { n: i + 1, name: r.mine ? c.U.n : H.cleanName(r.team), v: r.gf, me: r.mine }; }); if (at > 1) R.push({ n: at + 1, name: c.U.n, v: T[at].gf, me: 1 }); else R.push({ n: 3, name: H.cleanName(T[2].team), v: T[2].gf }); return { tag: '리그', t: '팀 득점 순위', g: rank(R), l1: '', l2: '' }; },
      injury: function (c) { var I = (c.d.injuries || []).filter(function (x) { return x && x.player; }); if (!I.length) return null; var s = I.slice().sort(function (a, b) { return (a.days || 99) - (b.days || 99); })[0]; return { tag: '선수단', t: '부상자 ' + I.length + '명', g: face(c, s.player), l1: '복귀 가장 빠른 <em>' + E(ln(s.player)) + '</em>', l2: E(s.what || '') + (s.duration ? ' · ' + E(s.duration) : '') }; },
      career: function (c) { var S0 = (c.d.careerSeasons || []).filter(function (s) { return s && H.cleanName(s.club) === H.cleanName(c.d.club); }); if (!S0.length) return null; var up = S0.filter(function (s) { return s.tone === 'up'; }).length, tr = S0.filter(function (s) { return s.trophies; }).length; return { tag: '감독', t: E(c.d.club) + '에서', g: icon('🧢'), l1: '<em>' + (S0.length + 1) + '번째 시즌</em>', l2: (up ? '승격 ' + up + '번' : '') + (tr ? (up ? ' · ' : '') + '우승 있는 시즌 ' + tr : '') }; },
      xgtop: function (c) { var P = ((c.d.stats || {}).players || []).filter(function (p) { return p && p.s && p.s.xg > 0; }).sort(function (a, b) { return b.s.xg - a.s.xg; })[0]; if (!P) return null; var p = sq(c, P.name) || {}; return { tag: '시즌', t: '시즌 xG 1위', g: face(c, P.name, P.id), l1: '<em>' + E(ln(P.name)) + '</em> xG ' + f1(P.s.xg), l2: p.goals != null ? '실제 ' + p.goals + '골 · ' + (p.goals >= P.s.xg ? '기대보다 잘 넣어요' : '기대보다 덜 넣었어요') : '' }; },
      month: function (c) { var M = (c.d.months || []).filter(function (x) { return x && x.current; })[0]; if (!M || !(M.players || []).length) return null; var p = M.players.slice().sort(function (a, b) { return (b.goals * 2 + b.assists) - (a.goals * 2 + a.assists) || (b.rating || 0) - (a.rating || 0); })[0]; return { tag: '이달의 선수', t: '이번 달 팀 안', g: face(c, p.name, p.id), l1: '<em>' + E(ln(p.name)) + '</em> ' + p.apps + '경기 ' + p.goals + '골 ' + p.assists + '도움', l2: p.rating ? '평점 ' + f2(p.rating) : '' }; },
      mvp: function (c) { var M = (c.d.extras || {}).mvp; if (!M || M.length < 2) return null; return { tag: 'MVP 레이스', t: E((c.d.extras || {}).mvpTitle || '시즌 MVP'), g: rank(M.slice(0, 3).map(function (p, i) { return { n: i + 1, name: ln(p.name), v: p.share, t: p.share + '%', me: !i }; })), l1: '', l2: '' }; },
      jinx: jinxCard,
      mission: function (c) { var ms = (c.d.missions || []).filter(function (x) { return x && x.state !== 1 && /^\s*\d+\s*\/\s*\d+\s*$/.test(x.status || ''); }); ms = ms.filter(function (x) { var q0 = x.status.split('/').map(function (v) { return +v; }); return q0[1] > 0 && q0[0] / q0[1] >= 0.75; });   /* card-trim-v1 (audit 12-09): '0 / 2' says nothing mid-match, only a mission that is nearly done */ if (!ms.length) return null; var x = ms[Math.floor(Math.random() * ms.length)], q = x.status.split('/').map(function (v) { return +v; }); return { tag: '미션', t: E(x.name), g: gauge(q[0] / q[1] * 100), l1: '<em>' + q[0] + ' / ' + q[1] + '</em>', l2: E(x.category || '') + ' 미션 · ' + E(x.goal || '') }; },
      level: function (c) { var L = c.d.level; if (!L || !L.levelText || !((L.progress || 0) >= 0.85)) return null;   /* card-trim-v1: only close to the next level */ return { tag: '감독', t: E(L.levelText + ' ' + (L.title || '')), g: gauge((L.progress || 0) * 100), l1: E(L.next || ''), l2: E(L.gained || '') }; },
      promise: function (c) { var P = (c.d.promises || []).filter(function (x) { return x && x.ongoing && x.target && c.onPitch[H.cleanName(x.target)]; })[0]; if (!P) return null; return { tag: '약속', t: E(ln(P.target)) + '에게', g: face(c, P.target) + gauge(P.pct || 0), l1: E(P.title) + ' <em>' + (P.pct || 0) + '%</em>', l2: (P.daysLeft != null ? P.daysLeft + '일 남음 · ' : '') + '오늘 뛰고 있어요' }; },
      issue: function (c) { var I = (c.d.issues || []).filter(function (x) { return x && x.player; })[0]; if (!I) return null; return { tag: '분위기', t: '선수단 불만', g: face(c, I.player), l1: '<em>' + E(ln(I.player)) + '</em> · ' + E(I.text || ''), l2: c.onPitch[H.cleanName(I.player)] ? '오늘 뛰고 있으니 풀릴 수도' : '교체로 넣으면 풀릴 수도' }; },
      arrive: function (c) { var A = ((c.d.market || {}).arrivals || []).filter(function (x) { return x && x.player; }); if (!A.length) return null; var on = A.filter(function (x) { return c.onPitch[H.cleanName(x.player)]; }), g = A.reduce(function (t, x) { var p = sq(c, x.player); return t + (p ? p.goals || 0 : 0); }, 0); if (!on.length) return null;   /* card-trim-v1: '0명 출전 중' is no news */ return { tag: '영입', t: '이번 시즌 영입생', g: '<div class="nx-dots">' + A.slice(0, 11).map(function (x) { return '<i class="' + (c.onPitch[H.cleanName(x.player)] ? 'y' : 'o') + '"></i>'; }).join('') + '</div>', l1: '<em>' + on.length + '명</em> 출전 중', l2: '영입생 합계 ' + g + '골' }; },
      mem1: memCard,
      mem2: memCard,
      board: function (c) { var B = c.d.board; if (!B || !B.overall) return null; var o = bgist(B.overall), m = bgist(B.matches); return { tag: '보드', t: '보드 평가', g: icon('🏛'), l1: '전체 <em>' + E(o) + '</em>' + (m && m !== o ? ' · 경기 <em>' + E(m) + '</em>' : ''), l2: '' }; },
      cup: function (c) { var C = (c.d.cupRuns || []).filter(function (x) { return x && x.status === 'alive' && x.next && H.cleanName(x.next.opp) !== H.cleanName(c.oppName); })[0]; if (!C) return null; var n = C.next, days = c.d.gameDate && n.date ? Math.round((Date.parse(n.date) - Date.parse(c.d.gameDate)) / 864e5) : null; return { tag: '컵', t: E(C.name + (n.stage ? ' ' + n.stage : '')), g: icon('🏆'), l1: '<em>' + (n.home ? '홈' : '원정') + ' · ' + E(H.cleanName(n.opp)) + '</em>', l2: (days != null && days >= 0 && days <= 60 ? days + '일 뒤 · ' : '') + (C.objective ? '목표 ' + E(C.objective) : '') }; },
      style: function (c) { var St = (c.d.extras || {}).style, p = stat(c, 'TotalPossession', 1); if (!St || !St.axes || !St.axes[0] || p == null) return null; var ax = St.axes[0], v = Math.round((ax.rightWins ? 1 - ax.value : ax.value) * 100); return { tag: '스타일', t: E(St.name || ''), g: gauge(v, p), l1: '평소 ' + E(ax.left) + ' 성향 <em>' + (v >= 60 ? '강한 편' : v <= 40 ? '약한 편' : '보통') + '</em>', l2: '오늘 점유 ' + Math.round(p) + '%' + (v <= 40 && p >= 55 ? ' · 평소보다 더 쥐었어요' : v >= 60 && p <= 45 ? ' · 평소보다 덜 쥐었어요' : '') }; },
      nextg: function (c) { if (c.min >= 76) return null;   /* the 'next' card owns the last minutes */ var from = Date.parse(c.m.date || c.d.gameDate || ''); if (isNaN(from)) return null; var n = (c.d.next || []).filter(function (x) { return x && x.date && x.opp && Date.parse(x.date) > from; })[0]; if (!n) return null; var dd = Math.round((Date.parse(n.date) - from) / 864e5); if (!(dd >= 1 && dd <= 14)) return null; return { tag: '일정', t: '다음 경기', g: icon('📅'), l1: '<em>' + dd + '일 뒤</em> · ' + E(H.cleanName(n.opp)) + (n.home === true ? ' 홈' : n.home === false ? ' 원정' : ''), l2: dd <= 4 ? '쉴 날이 짧아요 · 많이 뛴 주전은 일찍 쉬게' : dd >= 6 ? '쉴 날이 넉넉해요 · 오늘 다 쏟아도 돼요' : E(n.comp || '') }; },
      paper: function (c) { var P = c.d.paper; if (!P || !P.headline) return null; return { tag: '신문', t: E(P.masthead || '신문'), g: icon('📰'), l1: '<em>' + E(P.headline) + '</em>', l2: E(P.subhead || '') }; },
      crowd: function (c) { var C0 = c.d.crowd; if (!C0 || !C0.average) return null; return { tag: '관중', t: '시즌 홈 관중', g: icon('🏟'), l1: '평균 <em>' + Math.round(C0.average).toLocaleString() + '</em>명', l2: C0.best ? '최다 ' + Math.round(C0.best).toLocaleString() + '명' + (C0.bestOpp ? ' (' + E(H.cleanName(C0.bestOpp)) + '전)' : '') : '' }; },
      pnote: function (c) { var v = pick(c.d, c.m, c.mh, c.min); if (!v) return null; var f = v.f; return { tag: '선수 노트', t: E(ln(f.name)) + ' · ' + E(f.pos || ''), g: face(c, f.name, f.id) + (f.form.length >= 2 ? bars(f.form.concat(v.now != null ? [v.now - 5] : []).map(function (r) { return Math.max(0.3, r - 5); }), '#3a4e78', v.now != null ? f.form.length : -1) : ''), l1: [v.now != null ? '지금 <em>' + v.now.toFixed(1) + '</em>' : '', f.avg ? '시즌 ' + f.avg.toFixed(1) : ''].filter(Boolean).join(' · '), l2: v.chips.slice(0, 2).map(function (x) { return x.replace(/<[^>]+>/g, ''); }).join(' · ') || (f.off ? '보통 ' + f.off + '분쯤 교체' : '') }; },
      with: function (c) {
        var G = games(c); if (G.length < 8) return null; var best = null;
        Object.keys(c.onPitch).forEach(function (k) { var w = G.filter(function (g) { return (g.ps || []).some(function (q) { return H.cleanName(q.n) === k && q.m >= 45; }); }), wo = G.filter(function (g) { return !(g.ps || []).some(function (q) { return H.cleanName(q.n) === k && q.m > 0; }); }); if (w.length < 4 || wo.length < 3) return; var a = w.filter(function (g) { return g.res === 'W'; }).length / w.length, b = wo.filter(function (g) { return g.res === 'W'; }).length / wo.length; if (!best || a - b > best.d) best = { k: k, d: a - b, a: a, b: b, w: w, wo: wo }; });
        if (!best || best.d < 0.15) return null; var nm = c.onPitch[best.k];
        return { tag: '선수 효과', t: E(H.jos(ln(nm), '이', '가')) + ' 뛸 때', g: face(c, nm) + pie(best.a * 100, '#ffcf4a', Math.round(best.a * 100) + '%') + pie(best.b * 100, '#8b97ab', Math.round(best.b * 100) + '%'), l1: '뛸 때 승률 <em>' + Math.round(best.a * 100) + '%</em> · 안 뛸 때 ' + Math.round(best.b * 100) + '%', l2: '뛴 ' + best.w.length + '경기 · 못 뛴 ' + best.wo.length + '경기' };
      }
    };
    var side = {
      rival: function (c) { var g = ((c.d.extras || {}).rival || {}).games; if (!g || !g[0]) return null; var p = String(g[0]).split('|')[0].split(' · '); return sd('지난 맞대결', p[2] || '', (p[1] || '') + ' · ' + (p[0] || '')); },
      half: function (c) { return alt(c, 'PassCompletionPercentage', '패스 성공률', function (v) { return Math.round(v) + '%'; }) || alt(c, 'ShotsOnTarget', '유효슈팅'); },
      goalobj: function (c) { var n = left(c); return n == null ? null : sd('남은 리그 경기', n + '경기', '오늘 포함'); },
      tired: function (c) { var o = c.old; if (!o || !o.c) return null; var v = Object.keys(o.c).filter(function (n) { return !c.gone[n] && o.c[n] != null; }).map(function (n) { return o.c[n]; }); if (v.length < 6) return null; return sd('팀 평균 체력', Math.round(v.reduce(function (t, x) { return t + x; }, 0) / v.length) + '%', '70% 밑 ' + v.filter(function (x) { return x < 70; }).length + '명'); },
      onegoal: function (c) { var r = c.d.records || {}; return c.sc.th === 0 && r.cleanSheets != null ? sd('이대로 끝나면', '무실점 ' + (r.cleanSheets + 1) + '번째', '이번 시즌') : sd('시즌 승률', winp(games(c)) + '%', games(c).length + '경기'); },
      next: function (c) { var n = nextGame(c), m2 = n && (c.d.next || []).filter(function (g) { return g && g.date > n.date; })[0]; return m2 ? sd('그다음', (m2.home ? '홈 · ' : '원정 · ') + H.cleanName(m2.opp), (m2.comp || '')) : null; },
      pass: vsNum('PassCompletionPercentage', '패스 성공률', '%', 0, 'TotalPossession', '점유율', function (v) { return Math.round(v) + '%'; }),
      prog: vsNum('ProgressivePasses', '전진 패스', '', 0, 'FinalThirdPasses', '상대 진영 패스'),
      final3: vsNum('FinalThirdPasses', '상대 진영 패스', '', 0, 'ChancesCreated', '만든 찬스'),
      dist: function (c) { var p = pair(c, 'DistanceRan'), u = usual(c, 'DistanceRan'); if (!p || !u || c.min < 15) return null; var k = function (v) { return v > 500 ? v / 1000 : v; }, e = k(u.a) * c.min / 90; return sd('평소 대비', (k(p[0]) >= e ? '+' : '−') + f1(Math.abs(k(p[0]) - e)) + 'km', '이 시간 평소 ' + f1(e) + 'km'); },
      avgr: vsNum('AverageRatingFloat', '평균 평점', '', 2),
      cc: vsNum('ChancesCreated', '만든 찬스', '', 0, 'ShotsOnTarget', '유효슈팅'),
      corner: vsNum('Corners', '코너킥', '', 0, 'CrossesCompleted', '크로스 성공'),
      long: vsNum('LongShots', '중거리 슈팅', '', 0, 'TotalShots', '전체 슈팅'),
      block: function (c) { var s = stat(c, 'TotalShots', 0); return s == null ? null : sd('상대 슈팅', s, '그중 유효 ' + (stat(c, 'ShotsOnTarget', 0) || 0)); },
      wood: function (c) { return alt(c, 'ShotsOnTarget', '유효슈팅'); },
      tackle: vsNum('TackleCompleted', '태클 성공', '', 0, 'FoulsMade', '파울'),
      foul: vsNum('FoulsMade', '파울', '', 0, 'TackleCompleted', '태클 성공'),
      offside: function (c) { return alt(c, 'FinalThirdPasses', '상대 진영 패스'); },
      flow: function (c) { var a = c.flowAt(c.min - 15), o = c.old; if (!a || !o) return null; var k0 = (o.us.Corners || 0) - (a.us.Corners || 0), k1 = (o.th.Corners || 0) - (a.th.Corners || 0); return sd('최근 15분 코너', k0 + ' : ' + k1, '우리 : 상대'); },
      sotr: function (c) { var x = stat(c, 'ExpectedGoals', 1), s = stat(c, 'TotalShots', 1); return x != null && s ? sd('슈팅당 xG', f2(x / s), s >= 1 && x / s >= 0.12 ? '좋은 자리에서 찼어요' : '먼 거리 슈팅이 많아요') : null; },
      xgg: function (c) { var x = stat(c, 'ExpectedGoals', 0); return x == null ? null : sd('상대 xG', f2(x), '실점 ' + c.sc.th); },
      basic: function (c) { return alt(c, 'ShotsOnTarget', '유효슈팅'); },
      topg: function (c) { var s = (c.d.squad || []).slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); }), L = s[0] && lead(c, s[0].name); return L ? sd('리그 득점', L.at + 1 + '위', ln(s[0].name) + ' ' + L.v + '골') : s[0] && s[0].apps ? sd('경기당 골', f2((s[0].goals || 0) / s[0].apps), ln(s[0].name) + ' · ' + s[0].apps + '경기') : null; },
      teamrace: function (c) { var me = myRow(c); return me && +me.played ? sd('경기당 득점', f1(me.gf / me.played), me.gf + '골 · ' + me.played + '경기') : null; },
      injury: function (c) { var I = (c.d.injuries || []).filter(function (x) { return x && x.player; }).sort(function (a, b) { return (b.days || 0) - (a.days || 0); })[0]; return I ? sd('가장 오래', ln(I.player), I.duration || (I.days ? I.days + '일' : '')) : null; },
      career: function (c) { var S0 = (c.d.careerSeasons || []).filter(function (s) { return s && H.cleanName(s.club) === H.cleanName(c.d.club); }), L = S0[S0.length - 1]; return L ? sd('지난 시즌', L.position || '', (L.division || '') + (L.outcome ? ' · ' + L.outcome : '')) : null; },
      xgtop: function (c) { var P = ((c.d.stats || {}).players || []).filter(function (p) { return p && p.s && p.s.xg > 0; }), x = P.reduce(function (t, p) { return t + p.s.xg; }, 0), me = myRow(c); return x > 0 && me ? sd('팀 xG 합계', f1(x), '실제 ' + me.gf + '골') : null; },
      month: function (c) { var M = (c.d.months || []).filter(function (x) { return x && x.current; })[0], m0 = M && M.from, G = m0 ? games(c).filter(function (g) { return g.date >= m0; }) : []; return G.length ? sd('이번 달 팀', G.filter(function (g) { return g.res === 'W'; }).length + '승 ' + G.filter(function (g) { return g.res === 'D'; }).length + '무 ' + G.filter(function (g) { return g.res === 'L'; }).length + '패', G.length + '경기') : null; },
      mvp: function (c) { var M = (c.d.extras || {}).mvp; return M && M[1] ? sd('1·2위 차이', (M[0].share - M[1].share) + '%p', ln(M[1].name) + ' 추격 중') : null; },
      jinx: function (c) { var r = (c.d.records || {})[c.mh ? 'home' : 'away']; return r && r.played ? sd((c.mh ? '홈' : '원정') + ' 승률', Math.round(r.won / r.played * 100) + '%', r.played + '경기') : null; },
      mission: function (c) { var ms = (c.d.missions || []).filter(Boolean); return ms.length ? sd('미션 완료', ms.filter(function (x) { return x.state === 1; }).length + ' / ' + ms.length, '이번 시즌') : null; },
      level: function (c) { var L = c.d.level; return L && L.progress != null ? sd('다음 레벨까지', Math.round((1 - L.progress) * 100) + '%', (L.specialty || '')) : null; },
      promise: function (c) { var P = (c.d.promises || []).filter(function (x) { return x && x.ongoing; }); return P.length > 1 ? sd('진행 중 약속', P.length + '개', '') : null; },
      issue: function (c) { var F = c.d.fans; return F && F.mood != null ? sd('팬 분위기', F.mood, (F.label || '')) : null; },
      arrive: function (c) { var M0 = c.d.market || {}; return M0.paid ? sd('이적료 지출', (M0.paid), M0.net ? '이적 수지 ' + (Y.tfNet ? Y.tfNet(c.d, M0.netRaw).v : M0.net) : '') : null; },
      board: function (c) { var F = c.d.fans; return F && F.mood != null ? sd('팬 분위기', F.mood, (F.label || '')) : null; },
      cup: function (c) { var C = (c.d.cupRuns || []).filter(Boolean); return C.length ? sd('컵 대회', C.filter(function (x) { return x.status === 'alive'; }).length + '개 남음', '전체 ' + C.length + '개') : null; },
      style: function (c) { return alt(c, 'PassCompletionPercentage', '패스 성공률', function (v) { return Math.round(v) + '%'; }); },
      paper: function (c) { var me = myRow(c); return me ? sd('리그 순위', me.pos + '위', '승점 ' + me.points) : null; },
      crowd: function (c) { var C0 = c.d.crowd; return C0 && C0.last ? sd('지난 홈경기', Math.round(C0.last).toLocaleString() + '명', C0.expected ? '예상 ' + Math.round(C0.expected).toLocaleString() : '') : null; },
      pnote: function (c) { var v = pick(c.d, c.m, c.mh, c.min), p = v && sq(c, v.f.name); return p ? sd('시즌', (p.goals || 0) + '골 ' + (p.assists || 0) + '도움', (p.apps || 0) + '경기') : null; },
      with: function (c) { var G = games(c); return G.length ? sd('팀 시즌 승률', winp(G) + '%', G.length + '경기') : null; }
    };
    return { make: make, side: side };
  };
})();
