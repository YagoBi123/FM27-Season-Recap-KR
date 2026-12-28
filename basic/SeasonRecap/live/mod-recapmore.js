/* recap-more-v1 (jacob 12-27 "결산에 추가하면 좋을 정보나 기록들 더 구해바", "일곱 개 전부"): more records for the 시즌 결산, in every look.
   calc() works them out once from figures the app already has (nothing new is read from FM); draw() prints ordinary .da-box panels, so each look
   lists them with its own records. A finished season keeps the worked-out figures (app.js rvSnapTick, d.more), because its raw figures are not kept.
   A record without its data is left out. Two records only know the matches Yagobi watched and say so. No chances or odds here. */
(function () {
  'use strict';
  window.YG.mods.recapmore = function (H) {
    const { E, money, clean, last, final } = H, fin = Number.isFinite, num = v => v != null && v !== '' && fin(+v), sum = (L, f) => L.reduce((n, x) => n + (+(f ? f(x) : x) || 0), 0), N = v => Math.round(v).toLocaleString('ko-KR');
    const T = iso => { const t = Date.parse(String(iso || '').slice(0, 10)); return fin(t) ? t / 864e5 : null; }, big = (L, i = 1) => L.slice().sort((a, b) => b[i] - a[i]);
    const span = S => { const F = (S.fixtures || []).map(g => T(g?.d)).filter(v => v != null), y = /^(\d{4})/.exec(S.season || ''), b = T(S.gameDate), a = F.length ? Math.min(...F) : y ? T(y[1] + '-07-01') : null; return a != null && b != null && b > a ? [a, b] : null; };

    // ── the figures
    const side = x => {
      if (!x) return null; const z = x.z?.length === 13 ? x.z.map(v => +v || 0) : null, t = x.t?.length === 7 ? x.t.map(v => +v || 0) : null, kinds = L => big((L || []).filter(q => q && q.k && q.v > 0).map(q => [String(q.k), +q.v])).slice(0, 4);
      const n = t ? sum(t) : z ? sum(z) : 0; return n > 0 ? { n, t, z: z && [z[0], z[1], z[2] + z[4], z[3] + z[5], z[6] + z[7] + z[8], z[9] + z[11], z[10] + z[12]], how: kinds(x.how), ah: kinds(x.ah) } : null;
    };
    const goals = S => { const h = S.stats?.hub, f = side(h?.f), a = side(h?.a); return f || a ? { f, a } : null; };
    const LESS = /(?<!무)실점|경고|퇴장|반칙|파울|카드|오프사이드|실책|실수|conced|yellow|red|foul/i;
    function ranks(S) {
      const tb = (S.table || []).filter(t => t && t.team && t.played > 0), size = Math.max(tb.length, +S.status?.size || 0), out = []; if (size < 6) return null;
      const add = (name, R, less) => {
        R = R.filter(r => r.team && fin(r.v)); const me = R.find(r => r.mine); if (!me || R.length < size * .8 || R.every(r => r.v === me.v)) return;
        const o = R.slice().sort((a, b) => less ? a.v - b.v : b.v - a.v), first = o.find(r => r.v === o[0].v && r.mine) || o[0];
        out.push([name, me.text, 1 + R.filter(r => less ? r.v < me.v : r.v > me.v).length, R.length, first.mine ? '' : first.team, first.mine ? '' : first.text, less ? 1 : 0]);
      };
      const col = (k, u) => tb.map(t => ({ team: t.team, mine: !!t.mine, v: num(t[k]) ? +t[k] : NaN, text: N(t[k]) + u }));
      if (tb.length === size) { add('골', col('gf', '골')); add('실점', col('ga', '골'), 1); }
      (S.stats?.teams || []).forEach(b => { const t = String(b?.title || '').trim(); if (!t || out.some(r => r[0] === t) || /^(골|득점|실점|총 ?득점|총 ?실점)$/.test(t)) return; add(t, (b.rows || []).map(r => ({ team: r.team, mine: !!r.mine, v: num(r.value) ? +r.value : NaN, text: String(r.text ?? r.value) })), LESS.test(t)); });
      return out.length > 2 ? out.sort((a, b) => a[2] / a[3] - b[2] / b[3]).slice(0, 8) : null;
    }
    function hurt(S) {
      const w = span(S), L = (S.medical?.log || []).filter(x => x && x.player && T(x.date) != null); if (!w || !L.length) return null;
      const M = new Map(); let q = 0, unk = 0;
      L.forEach(x => {
        const a = T(x.date), k = x.id != null ? 'i' + x.id : clean(x.player); if (a < w[0] - 45 || a > w[1]) return; q++;
        if (!M.has(k)) M.set(k, { n: x.player, what: [], s: [] }); const p = M.get(k), t = String(x.what || '').trim(); if (t && !p.what.includes(t)) p.what.push(t);
        if (!(x.days > 0) && !x.active) { unk++; return; } p.s.push([a, Math.min(w[1], x.days > 0 ? a + +x.days : w[1])]);
      });
      const P = [...M.values()].map(p => { const s = []; p.s.sort((a, b) => a[0] - b[0]).forEach(r => { const z = s[s.length - 1]; if (z && r[0] <= z[1]) z[1] = Math.max(z[1], r[1]); else s.push(r.slice()); }); return [p.n, p.what.length > 1 ? p.what[0] + ' 외 ' + (p.what.length - 1) : p.what[0] || '', s, sum(s, r => r[1] - r[0])]; }).filter(p => p[3] > 0).sort((a, b) => b[3] - a[3]);
      if (!P.length) return null; const mo = [], d = new Date(w[0] * 864e5); d.setUTCDate(1);
      for (; d / 864e5 <= w[1] && mo.length < 13; d.setUTCMonth(d.getUTCMonth() + 1)) { const a = d / 864e5, e = new Date(d); e.setUTCMonth(e.getUTCMonth() + 1); const b = e / 864e5; mo.push([d.getUTCMonth() + 1, a, P.filter(p => p[2].some(r => r[0] < b && r[1] > a)).length]); }
      return { men: M.size, q, unk, all: sum(P, p => p[3]), a: mo[0][1], b: Math.max(w[1], mo[mo.length - 1][1] + 28), mo, P: P.slice(0, 8) };
    }
    // the elevens Yagobi saw: points with a man in the first eleven and without him, and how old the eleven was
    function elevens(S, matches) {
      const w = span(S); if (!w || S.status?.played === 0) return null; const M = new Map(), age = new Map(); let n = 0, pts = 0, as = 0, an = 0; (S.squad || []).forEach(p => { if (p?.name) age.set(clean(p.name), +p.age || 0); });
      (matches || []).forEach(m => {
        const t = T(m?.date); if (t == null || t < w[0] || t > w[1] || m.restored || /친선|friendly/i.test(m.comp || '') || !num(m.hs) || !num(m.as)) return;
        const h = m.mineHome == null ? clean(m.home || '') === clean(S.club || '') : m.mineHome, X = ((h ? m.hMen : m.aMen) || []).filter(p => p && p.name && p.on == null).slice(0, 11); if (X.length < 11) return;
        const d = h ? m.hs - m.as : m.as - m.hs, g = d > 0 ? 3 : d < 0 ? 0 : 1; n++; pts += g;
        X.forEach(p => { const k = clean(p.name), q = M.get(k) || { n: p.name, g: 0, p: 0 }; q.g++; q.p += g; M.set(k, q); if (age.get(k)) { as += age.get(k); an++; } });
      });
      if (n < 10) return null; const min = Math.max(5, Math.round(n * .15));
      const R = [...M.values()].filter(q => q.g >= min && n - q.g >= min && age.has(clean(q.n))).map(q => [q.n, q.p / q.g, q.g, (pts - q.p) / (n - q.g), n - q.g]).sort((a, b) => (b[1] - b[3]) - (a[1] - a[3]));
      return { n, age: an > n * 8 ? as / an : null, R: R.length > 6 ? R.slice(0, 4).concat(R.slice(-3)) : R, min };
    }
    function purse(S) {
      const f = S.finance || {}, L = x => big((x || []).filter(r => r && r[0] && +r[1]).map(r => [String(r[0]), Math.abs(+r[1])])), I = L(f.incs), O = L(f.exps); if (I.length + O.length < 3 || !(f.inc > 0 || f.exp > 0)) return null;
      const top = (R, all) => { const a = R.slice(0, 6), v = q => sum(q, x => x[1]), rest = Math.max(v(R), all || 0) - v(a); return rest > v(a) * .01 ? a.concat([['그 밖에', rest]]) : a; };
      const w = span(S), B = {}; (f.hist || []).forEach(r => { const t = T(r?.[0]); if (t != null && num(r[1]) && w && t >= w[0] - 45 && t <= w[1]) B[String(r[0]).slice(0, 7)] = +r[1]; }); const b = Object.keys(B).sort().map(k => [+k.slice(5), B[k]]);
      if (num(f.bal) && b.length) b[b.length - 1][1] = +f.bal;
      return { inc: +f.inc || sum(I, x => x[1]), exp: +f.exp || sum(O, x => x[1]), I: top(I, +f.inc), O: top(O, +f.exp), b: b.length > 2 ? b : null, from: num(f.balStart) ? +f.balStart : null, to: num(f.bal) ? +f.bal : null };
    }
    const STEP = { a: [50, 100, 150, 200, 250, 300, 400, 500], g: [10, 25, 50, 75, 100, 150, 200], x: [10, 25, 50, 75, 100, 150] }, WORD = { a: '경기', g: '골', x: '도움' }, NEAR = { a: 10, g: 3, x: 3 };
    function career(S) {
      const L = (S.legends || []).filter(p => p && p.name && p.list?.length).map(p => { const q = p.list.find(s => s && s.s === S.season) || {}; return { n: p.name, cur: !!p.current, a: +p.apps || 0, g: +p.goals || 0, x: +p.assists || 0, now: { a: +q.a || 0, g: +q.g || 0, x: +q.x || 0 } }; });
      const old = new Set(L.length ? S.legends.flatMap(p => (p?.list || []).map(s => s?.s)).filter(Boolean) : []); if (old.size < 2) return null;
      const past = [], near = [];
      L.forEach(p => ['g', 'a', 'x'].forEach(k => { const v = p[k], z = STEP[k].filter(s => s <= v).pop(); if (z && v - p.now[k] < z) past.push([p.n, '통산 ' + z + WORD[k], z / STEP[k][3] * (k === 'g' ? 1.2 : 1)]); const nx = STEP[k].find(s => s > v); if (p.cur && nx && v >= nx * .7 && nx - v <= NEAR[k]) near.push([p.n, '통산 ' + nx + WORD[k] + '까지 ' + (nx - v) + WORD[k], (nx - v) / NEAR[k]]); }));
      const mine = (S.seasonLines || []).filter(l => l && l.won >= 0), w = sum(mine, l => l.won), now = mine.find(l => l.season === S.season)?.won ?? null, z = [50, 100, 150, 200, 300, 400, 500].filter(s => s <= w).pop(); if (now != null && z && w - now < z) past.push(['감독', '리그 통산 ' + z + '승', 9]);
      const top = L.filter(p => p.g > 0).sort((a, b) => b.g - a.g || a.a - b.a).slice(0, 7).map(p => [p.n, p.g - p.now.g, p.now.g]);
      return top.length > 2 ? { top, past: big(past, 2).slice(0, 5).map(r => r.slice(0, 2)), near: big(near, 2).reverse().slice(0, 3).map(r => r.slice(0, 2)), from: [...old].sort()[0], n: old.size } : null;
    }
    function little(S) {
      const o = {}, st = S.status || {}, R = (S.chart?.rounds || []).filter(r => r && r.pos > 0), C = {}; R.forEach(r => { C[r.pos] = (C[r.pos] || 0) + 1; });
      const P = Object.keys(C).map(k => [+k, C[k]]).sort((a, b) => b[1] - a[1] || a[0] - b[0]); if (R.length > 7) o.pos = P;
      const V = {}; (S.fixtures || []).filter(g => g && g.l && g.r && g.o).forEach(g => { (V[g.o] = V[g.o] || []).push(g.r); });
      const two = Object.keys(V).filter(k => V[k].length > 1); if (two.length > 5) o.dbl = [two.filter(k => V[k].every(r => r === 'W')), two.filter(k => !V[k].includes('W')).length];
      const me = (S.table || []).find(t => t && t.mine), pts = +me?.points; if (S.market?.wagesRaw > 0 && pts > 0 && me.played > 9) o.wpp = [S.market.wagesRaw * (final(S) ? 52 : me.played / Math.max(me.played, +S.chart?.length || 38) * 52) / pts, S.market.wagesRaw, pts];
      const Q = (S.squad || []).filter(p => p && p.minutes > 0), own = Q.filter(p => p.homeGrown && /클럽|팀에서|club/i.test(p.homeGrown)), all = sum(Q, p => p.minutes); if (all > 9000 && own.length) o.own = [Math.round(sum(own, p => p.minutes) / all * 100), own.length, sum(own, p => p.minutes)];
      const gk = Q.filter(p => p.keeper && p.minutes > 890).map(p => [p.name, (S.stats?.players || []).find(x => x && (p.id != null ? x.id === p.id : x.name === p.name))?.s?.xgp]).filter(r => num(r[1])).sort((a, b) => b[1] - a[1])[0]; if (gk) o.gk = [gk[0], +gk[1]];
      return o;
    }
    const safe = f => { try { return f() || null; } catch (e) { console.warn('[recapmore]', e); return null; } };
    let memo = {};
    function calc(S, matches) {
      if (S.more) return S.more; const L = matches || [], k = [S.club, S.season, S.gameDate, S.updated, L.length, !!S.stats?.hub, S.stats?.teams?.length].join('|'); if (memo.k === k) return memo.v;
      memo = { k, v: { v: 1, h: safe(() => goals(S)), t: safe(() => ranks(S)), m: safe(() => hurt(S)), w: safe(() => elevens(S, L)), f: safe(() => purse(S)), l: safe(() => career(S)), o: safe(() => little(S)) || {} } }; return memo.v;
    }

    // ── the panels
    const box = (t, s, b, c = '') => '<section class="da-box rm-b ' + c + '"><header><b>' + E(t) + '</b><span>' + E(s || '') + '</span></header><div class="da-in"><div class="rm">' + b + '</div></div></section>';
    const lead = t => '<p class="rm-lead">' + t + '</p>', foot = t => '<p class="rm-ft">' + t + '</p>', nm = n => '<b class="nm" title="' + E(n) + '">' + E(last(n)) + '</b>';
    const bars = (L, u, cls = '') => { const mx = Math.max(1, ...L.map(r => r[1])); return '<div class="rm-bars ' + cls + '">' + L.map(([n, v], i) => '<div' + (i ? '' : ' class="hot"') + '><span title="' + E(n) + '">' + E(n) + '</span><i><u style="width:' + Math.max(2, v / mx * 100).toFixed(1) + '%"></u></i><b>' + u(v) + '</b></div>').join('') + '</div>'; };
    const BAND = ['1', '16', '31', '46', '61', '76', '90+'], CELL = ['six', 'spot', 'bl', 'br', 'out', 'wl', 'wr'], SPOT = ['골문 바로 앞', '박스 가운데', '박스 왼쪽', '박스 오른쪽', '박스 바깥 가운데', '먼 왼쪽', '먼 오른쪽'];
    const pitch = (z, c) => { const mx = Math.max(1, ...z); return '<div class="rm-p ' + c + '" role="img" aria-label="' + E(z.map((v, i) => SPOT[i] + ' ' + v + '골').join(', ')) + '">' + z.map((v, i) => '<i class="' + CELL[i] + '" style="--a:' + (v ? Math.round(10 + 40 * Math.sqrt(v / mx)) : 0) + '%" title="' + SPOT[i] + '">' + v + '</i>').join('') + '</div>'; };
    const bands = (t, c) => { const mx = Math.max(1, ...t); return '<div class="rm-t ' + c + '">' + t.map((v, i) => '<div' + (v === mx ? ' class="hot"' : '') + '><b>' + v + '</b><i style="height:' + (v / mx * 46).toFixed(0) + 'px"></i><span>' + BAND[i] + '</span></div>').join('') + '</div>'; };
    const D = {
      goals(h, S) {
        const f = h.f, a = h.a, near = f?.z && f.z[0] + f.z[1], one = (x, t, c) => x ? '<div><h4>' + t + ' <strong class="' + c + '">' + x.n + '</strong></h4>' + (x.z ? pitch(x.z, c) : '') + (x.t ? '<h5>몇 분에</h5>' + bands(x.t, c) : '') + '</div>' : '';
        return box('골이 나온 길', '모든 대회', (near ? lead(f.n + '골 가운데 <em>' + near + '골</em>이 골문 앞 가운데에서 나왔어요') : '') + '<div class="rm-2">' + one(f, '넣은 골', 'ru') + one(a, '먹은 골', 'rd') + '</div>' + foot('위쪽이 골문이에요. FM이 세어 둔 숫자예요.')) +
          (f && f.how.length + f.ah.length > 1 ? box('어떻게 넣었나', '넣은 골', '<div class="rm-2">' + (f.how.length ? '<div><h4>어떤 슛</h4>' + bars(f.how, N) + '</div>' : '') + (f.ah.length ? '<div><h4>어떤 도움</h4>' + bars(f.ah, N) + '</div>' : '') + '</div>' + (a && a.how.length ? '<div class="rm-2">' + '<div><h4>먹은 골은 어떤 슛</h4>' + bars(a.how, N, 'rd') + '</div>' + (a.ah.length ? '<div><h4>먹은 골은 어떤 도움</h4>' + bars(a.ah, N, 'rd') + '</div>' : '') + '</div>' : '')) : '');
      },
      ranks(L) {
        const b = L[0], n = Math.max(...L.map(r => r[3]));
        return box('리그에서 우리는 몇 등', '왼쪽이 1등', lead(b[2] <= n / 2 ? '<em>' + E(b[0]) + '</em>' + (b[6] ? ' 적은 순으로' : '') + ' 리그 ' + b[2] + '등이에요' : '가장 높은 건 <em>' + E(b[0]) + '</em> ' + b[2] + '등이에요') +
          '<div class="rm-r">' + L.map(([t, v, k, m, top, tv, less]) => '<div><span><b>' + E(t) + '</b><small>' + (less ? '적은 순 · ' : '') + E(v) + '</small></span><i role="img" aria-label="' + m + '팀 가운데 ' + k + '등">' + Array.from({ length: m }, (_, i) => i + 1 === k ? '<u class="' + (k <= Math.ceil(m * .2) ? 'ru' : k > m - Math.ceil(m * .25) ? 'rd' : '') + '">' + k + '</u>' : '<s></s>').join('') + '</i><small class="to">' + (top ? '1등 ' + E(top) + ' ' + E(tv) : '우리가 1등') + '</small></div>').join('') + '</div>', 'rm-w1');
      },
      hurt(m) {
        const W = m.b - m.a, x = v => ((v - m.a) / W * 100).toFixed(2), mx = Math.max(...m.mo.map(q => q[2]));
        return box('부상으로 잃은 날', m.men + '명, ' + m.q + '번', lead('부상으로 모두 <em>' + N(m.all) + '일</em>을 쉬었어요') +
          '<div class="rm-h"><div class="mo"><span></span><i>' + m.mo.map(q => '<s style="left:' + x(q[1]) + '%">' + q[0] + '월</s>').join('') + '</i><b></b></div>' +
          m.P.map((p, i) => '<div' + (i ? '' : ' class="hot"') + '><span>' + nm(p[0]) + '<small title="' + E(p[1]) + '">' + E(p[1]) + '</small></span><i>' + m.mo.slice(1).map(q => '<s style="left:' + x(q[1]) + '%"></s>').join('') + p[2].map(r => '<u style="left:' + x(Math.max(m.a, r[0])) + '%;width:' + Math.max(.8, (r[1] - Math.max(m.a, r[0])) / W * 100).toFixed(2) + '%"></u>').join('') + '</i><b>' + p[3] + '일</b></div>').join('') +
          '<div class="cn"><span>그달에 쉰 선수</span><i>' + m.mo.map(q => '<s style="left:' + x(q[1]) + '%"' + (q[2] === mx ? ' class="mx"' : '') + '>' + q[2] + '</s>').join('') + '</i><b>명</b></div></div>' + (m.unk ? foot('쉰 날을 모르는 부상 ' + m.unk + '번은 날수에서 뺐어요.') : ''));
      },
      pairs(w) {
        const b = w.R[0], X = v => (v / 3 * 100).toFixed(1);
        return box('이 선수가 뛰면', '야고비를 켜 둔 ' + w.n + '경기', lead(b[1] > b[3] ? '<em>' + E(last(b[0])) + '</em>' + ' 선발 경기는 승점을 평균 ' + b[1].toFixed(2) + '점 땄어요' : '선발일 때와 아닐 때의 평균 승점이에요') +
          '<p class="rm-key"><i class="a"></i>선발인 경기<i class="b"></i>선발이 아닌 경기</p><div class="rm-w">' + w.R.map(([n, a, A, c, C]) => { const up = a >= c; return '<div class="' + (up ? 'ru' : 'rd') + '"><span>' + nm(n) + '<small>' + A + ' / ' + C + '경기</small></span><em>' + a.toFixed(2) + '</em><i><s style="left:' + X(Math.min(a, c)) + '%;width:' + X(Math.abs(a - c)) + '%"></s><u class="b" style="left:' + X(c) + '%"></u><u class="a" style="left:' + X(a) + '%"></u></i><small class="to">' + c.toFixed(2) + '</small></div>'; }).join('') + '</div>' + foot('재미로 보는 숫자예요. 상대와 다른 선수 영향도 섞여 있어요. 양쪽 다 ' + w.min + '경기가 넘는 선수만 나와요.'));
      },
      purse(f, S, w) {
        const d = f.from != null && f.to != null ? f.to - f.from : f.inc - f.exp, M = v => money(S, v), done = final(S);
        let g = ''; if (f.b) { const V = f.b.map(q => q[1]), lo = Math.min(0, ...V), hi = Math.max(1, ...V), n = V.length; const at = v => f.b.find(q => q[1] === v), top = Math.max(...V), low = Math.min(...V);
          // bal-line-v1: the amounts stand in one line of their own; over a narrow bar a long one ('-497.73억') went under the next bar
          g = '<h4>달마다 통장 잔액</h4><p class="rm-sd">' + (top > low ? '<span>가장 많을 때 ' + at(top)[0] + '월 <b>' + M(top) + '</b></span> <span>가장 적을 때 ' + at(low)[0] + '월 <b>' + M(low) + '</b></span> ' : '') + '<span>' + (done ? '시즌 끝' : '지금') + ' <b>' + M(V[n - 1]) + '</b></span></p><div class="rm-bal">' + f.b.map((q, i) => '<div class="' + (i === n - 1 ? 'hot' : '') + (q[1] < 0 ? ' neg' : '') + '"><i style="height:' + 'calc(var(--z,1)*' + Math.max(3, Math.abs(q[1]) / (hi - lo) * 74).toFixed(0) + 'px)"></i><span>' + q[0] + '월</span></div>').join('') + '</div>'; }
        return box('한 해 살림', done ? '시즌 전체' : '지금까지', lead(d >= 0 ? '통장이 <em>' + M(d) + '</em> 늘었어요' : '통장이 <em class="rd">' + M(-d) + '</em> 줄었어요') + (w ? '<p class="rm-sd">승점 1점에 주급 <b>' + M(w[0]) + '</b>씩 들었어요. 한 주 ' + M(w[1]) + ', 승점 ' + w[2] + '점으로 셌어요.</p>' : '') + '<div class="rm-2 rm-3"><div><h4>번 돈 <strong class="ru">' + M(f.inc) + '</strong></h4>' + bars(f.I, M) + '</div><div><h4>쓴 돈 <strong class="rd">' + M(f.exp) + '</strong></h4>' + bars(f.O, M, 'rd') + '</div>' + (g ? '<div class="bal">' + g + '</div>' : '') + '</div>', 'rm-w1');
      },
      career(l) {
        const mx = Math.max(...l.top.map(r => r[1] + r[2])), row = r => '<div>' + nm(r[0]) + '<span>' + E(r[1]) + '</span></div>';
        return box('구단 통산 득점', l.from + '부터 ' + l.n + '시즌', '<div class="rm-c">' + l.top.map((r, i) => '<div><small>' + (i + 1) + '</small>' + nm(r[0]) + '<i><u class="was" style="width:' + (r[1] / mx * 100).toFixed(1) + '%"></u><u style="width:' + (r[2] / mx * 100).toFixed(1) + '%"></u></i><em>' + (r[2] ? '+' + r[2] : '') + '</em><b>' + (r[1] + r[2]) + '</b></div>').join('') + '</div>' + foot('밝은 부분이 이번 시즌 골이에요. 야고비가 적어 둔 시즌부터 세요.')) +
          (l.past.length + l.near.length ? box('이번 시즌에 넘은 숫자', '구단 통산', '<div class="rm-ms">' + l.past.map(row).join('') + '</div>' + (l.near.length ? '<h4>다음 시즌에 가까운 숫자</h4><div class="rm-ms nx">' + l.near.map(row).join('') + '</div>' : '')) : '');
      },
      little(t, L) { L = L.filter(Boolean); return L.length ? box(t, '', '<div class="rm-l">' + L.map(([h, b, s]) => '<div><h4>' + h + '</h4><strong>' + b + '</strong><p>' + s + '</p></div>').join('') + '</div>', 'rm-w1') : ''; },
    };
    const longest = P => {
      if (!P?.length) return null;
      const same = P.filter(p => p[1] === P[0][1]), next = P[same.length];
      return ['가장 오래 머문 순위', same.map(p => +p[0] + '위').join('·') + ', ' + (same.length > 1 ? '각 ' : '') + (+P[0][1]) + '라운드', next ? '그다음은 ' + (+next[0]) + '위로 ' + (+next[1]) + '라운드였어요.' : same.length > 1 ? '머문 라운드 수가 같아요.' : '기록된 순위는 하나예요.'];
    };
    const PAGE = {
      home: (R, S) => R.h ? D.goals(R.h, S) : '',
      table: (R, S) => (R.t ? D.ranks(R.t) : '') + D.little('순위와 상대', [longest(R.o.pos), R.o.dbl && ['두 번 다 이긴 팀', R.o.dbl[0].length ? R.o.dbl[0].length + '팀' : '없어요', E(R.o.dbl[0].slice(0, 6).join(', ') + (R.o.dbl[0].length > 6 ? ' 등' : '')) + (R.o.dbl[0].length ? '. ' : '') + (R.o.dbl[1] ? '한 번도 못 이긴 팀은 ' + R.o.dbl[1] + '팀이에요.' : '못 이긴 팀은 없어요.')]]),
      players: (R, S) => (R.m ? D.hurt(R.m) : '') + (R.w && R.w.R.length > 2 ? D.pairs(R.w) : '') + D.little('선수단 숫자', [R.w && R.w.age && ['선발 평균 나이', R.w.age.toFixed(1) + '세', '야고비를 켜 둔 ' + R.w.n + '경기의 선발 열한 명이에요.'], R.o.own && ['우리 팀에서 자란 선수', '뛴 시간의 ' + R.o.own[0] + '%', R.o.own[1] + '명이 ' + N(R.o.own[2]) + '분을 뛰었어요.'], R.o.gk && [R.o.gk[1] >= 0 ? '골키퍼가 더 막은 골' : '골키퍼가 더 먹은 골', Math.abs(R.o.gk[1]).toFixed(1) + '골', E(last(R.o.gk[0])) + ' 기록이에요. 받은 슈팅의 질과 견준 숫자예요.']]),
      market: (R, S) => R.f ? D.purse(R.f, S, R.o.wpp) : D.little('승점과 주급', [R.o.wpp && ['승점 1점에 든 주급', money(S, R.o.wpp[0]), '한 주 ' + money(S, R.o.wpp[1]) + ', 승점 ' + R.o.wpp[2] + '점으로 셌어요.']]),
      honours: R => R.l ? D.career(R.l) : '',
    };
    const CSS = `.rm-more{content-visibility:auto;contain-intrinsic-size:auto 620px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));gap:var(--do-gap,14px);margin-top:var(--do-gap,14px);align-items:stretch}
#view-review .da-book .rm-more .da-box.rm-b,.rm-more .rm-b{max-height:none;min-height:0}.rm-more .rm-w1{grid-column:1/-1}
.rm{--u:var(--da-gold,#c98a00);--d:var(--da-loss,#d9543f);--k:var(--da-dim,#74767e);--i:var(--da-text,#17181c);--l:color-mix(in srgb,var(--i) 13%,transparent);container-type:inline-size;padding:16px 18px;font-size:15px;line-height:1.4;color:var(--i);word-break:keep-all}
.rm h4,.rm h5,.rm p{margin:0;padding:0;border:0;background:none;color:inherit;font-family:inherit}.rm h4{font-size:15px;font-weight:700;margin-bottom:8px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}.rm h4 strong{font-size:20px;font-weight:800}.rm h5{font-size:13px;font-weight:600;color:var(--k);margin:12px 0 2px}
.rm i,.rm em{font-style:normal}.rm u,.rm s{text-decoration:none}.rm small{font-size:13px;color:var(--k);font-weight:500}.rm h4 .ru{color:var(--u)}.rm h4 .rd{color:var(--d)}
.rm.rm .rm-lead{color:var(--i);font-size:19px;font-weight:750;line-height:1.35;letter-spacing:-.02em;margin-bottom:14px}.rm-lead em{color:var(--u)}.rm-lead em.rd{color:var(--d)}.rm.rm .rm-sd{margin:-8px 0 16px;font-size:14px;color:var(--k)}.rm-sd b{color:var(--i)}.rm-sd span{display:inline-block;white-space:nowrap;margin-right:12px}.rm.rm .rm-ft{font-size:13px;color:var(--k);margin-top:12px}
.rm.rm-wait{min-height:260px;box-sizing:border-box}
.rm-2{display:grid;grid-template-columns:1fr 1fr;gap:18px 26px}.rm-2+.rm-2{margin-top:20px}.rm-2>div{min-width:0}.rm .nm{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;display:block}
.rm-p{position:relative;aspect-ratio:36/25;border:1.5px solid var(--l);border-top:4px solid var(--k);border-radius:3px;overflow:hidden}.rm-p i{--c:var(--u);position:absolute;display:grid;place-items:center;font-size:19px;font-weight:750;background:color-mix(in srgb,var(--c) var(--a),transparent);border:1px solid var(--l);box-sizing:border-box}.rm-p.rd i{--c:var(--d);color:var(--i)}.rm-p i{color:var(--i)}
.rm-p .six{left:34%;top:0;width:32%;height:26%}.rm-p .spot{left:34%;top:26%;width:32%;height:34%}.rm-p .bl{left:14%;top:0;width:20%;height:60%}.rm-p .br{left:66%;top:0;width:20%;height:60%}.rm-p .wl{left:0;top:0;width:14%;height:100%}.rm-p .wr{left:86%;top:0;width:14%;height:100%}.rm-p .out{left:14%;top:60%;width:72%;height:40%}
.rm-t,.rm-bal{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px;align-items:end;text-align:center}.rm-t b{display:block;font-size:13px;font-weight:700;color:var(--i)}.rm-t i,.rm-bal i{display:block;background:color-mix(in srgb,var(--i) 26%,transparent);border-radius:3px 3px 0 0;min-height:2px}.rm-t .hot i{background:var(--u)}.rm-t.rd .hot i{background:var(--d)}.rm-t span,.rm-bal span{display:block;font-size:13px;color:var(--k);padding-top:3px;white-space:nowrap}
.rm-bal{gap:7px}.rm-bal i{background:color-mix(in srgb,var(--u) 45%,transparent)}.rm-bal .hot i{background:var(--u)}.rm-bal .neg i{background:var(--d)}.rm-3 .bal{grid-column:1/-1}@container (min-width:860px){.rm-3{grid-template-columns:1fr 1fr 1.15fr}.rm-3 .bal{grid-column:auto}.rm-3 .rm-bal{height:196px}.rm-3 .rm-bal i{--z:2}}
.rm-bars>div{display:grid;grid-template-columns:minmax(0,6.8em) minmax(20px,1fr) auto;gap:10px;align-items:center;min-height:29px}.rm-bars span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rm-bars i{height:11px;border-radius:3px;background:var(--l);overflow:hidden}.rm-bars u{display:block;height:100%;background:color-mix(in srgb,var(--i) 42%,transparent)}.rm-bars .hot u{background:var(--u)}.rm-bars.rd .hot u{background:var(--d)}.rm-bars b{font-weight:700;text-align:right;white-space:nowrap}
.rm-r>div{display:grid;grid-template-columns:minmax(0,10em) minmax(0,1fr) minmax(0,10em);gap:14px;align-items:center;min-height:44px;border-top:1px solid var(--l)}.rm-r>div:first-child{border-top:0}.rm-r span b{display:block;font-weight:700}.rm-r span small,.rm-r .to{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}.rm .to{text-align:right}.rm-r i{display:flex;align-items:center;justify-content:space-between;height:30px}.rm-r s{width:5px;height:5px;border-radius:50%;background:color-mix(in srgb,var(--i) 24%,transparent);flex:none}.rm-r u{flex:none;min-width:27px;height:27px;border-radius:14px;display:grid;place-items:center;font-size:15px;font-weight:800;background:var(--i);color:var(--da-card,#fff)}.rm-r u.ru{background:var(--u);color:var(--da-card,#fff)}.rm-r u.rd{background:var(--d);color:var(--da-card,#fff)}
.rm-h>div{display:grid;grid-template-columns:minmax(0,9.5em) minmax(0,1fr) 3.4em;gap:12px;align-items:center;min-height:42px;border-top:1px solid var(--l)}.rm-h>.mo{border-top:0;min-height:24px}.rm-h span{min-width:0}.rm-h span small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rm-h i{position:relative;align-self:stretch}.rm-h i s{position:absolute;top:0;bottom:0;border-left:1px solid var(--l)}.rm-h .mo s,.rm-h .cn s{border:0;font-size:13px;color:var(--k);display:flex;align-items:center;white-space:nowrap}.rm-h .cn s{font-size:16px;font-weight:700;color:var(--i)}.rm-h .cn s.mx{color:var(--d)}.rm-h u{position:absolute;top:50%;height:16px;margin-top:-8px;border-radius:4px;background:color-mix(in srgb,var(--i) 50%,transparent)}.rm-h .hot u{background:var(--d)}.rm-h>div>b{text-align:right;font-weight:750;white-space:nowrap}
.rm.rm .rm-key{font-size:13px;color:var(--k);display:flex;align-items:center;gap:7px;margin-bottom:6px}.rm-key .b{margin-left:12px}.rm-key i,.rm-w u{width:13px;height:13px;border-radius:50%;box-sizing:border-box;background:var(--u);flex:none}.rm-key .b,.rm-w u.b{background:var(--da-card,#fff);border:3px solid var(--k)}
.rm-w>div{display:grid;grid-template-columns:minmax(0,8em) 2.6em minmax(0,1fr) 2.6em;gap:14px;align-items:center;min-height:42px;border-top:1px solid var(--l)}.rm-w>div:first-child{border-top:0}.rm-w span small{display:block}.rm-w em{font-size:17px;font-weight:800;color:var(--u);text-align:right}.rm-w .rd em{color:var(--d)}.rm-w i{position:relative;height:16px}.rm-w i:before{content:'';position:absolute;left:0;right:0;top:7px;height:2px;background:var(--l)}.rm-w s{position:absolute;top:5px;height:6px;background:color-mix(in srgb,var(--u) 60%,transparent)}.rm-w .rd s{background:color-mix(in srgb,var(--d) 60%,transparent)}.rm-w u{position:absolute;top:0;width:16px;height:16px;margin-left:-8px}.rm-w .rd u.a{background:var(--d)}
.rm-c>div{display:grid;grid-template-columns:1.1em minmax(0,7em) minmax(0,1fr) 2.4em 2.2em;gap:10px;align-items:center;min-height:38px;border-top:1px solid var(--l)}.rm-c>div:first-child{border-top:0}.rm-c i{display:flex;height:16px;border-radius:3px;overflow:hidden}.rm-c u{background:var(--u)}.rm-c u.was{background:color-mix(in srgb,var(--i) 38%,transparent)}.rm-c em{color:var(--u);font-weight:700;text-align:right}.rm-c>div>b:last-child{font-size:18px;font-weight:800;text-align:right}
.rm-ms>div{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:38px;border-top:1px solid var(--l)}.rm-ms>div:first-child{border-top:0}.rm-ms span{font-weight:800;font-size:17px;color:var(--u);white-space:nowrap}.rm-ms.nx span{color:var(--i);font-size:15px;font-weight:600}.rm-ms+h4{margin-top:18px}
.rm-l{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:18px 26px}.rm .rm-l h4{color:var(--k);font-weight:600;margin-bottom:2px}.rm-l strong{display:block;font-size:26px;font-weight:800;letter-spacing:-.03em;line-height:1.25;color:var(--u)}.rm.rm .rm-l p{font-size:14px;margin-top:4px}
@container (max-width:600px){.rm-h .mo s:nth-child(even){display:none}}
@container (max-width:470px){.rm-2{gap:16px 16px}.rm-r .to{display:none}.rm-r>div{grid-template-columns:minmax(0,8em) minmax(0,1fr)}.rm-r s{width:4px;height:4px}.rm-h>div{grid-template-columns:minmax(0,6.6em) minmax(0,1fr) 3.2em;gap:8px}.rm-p i{font-size:16px}}`;
    let styled = 0, drawn = {};
    return {
      calc,
      draw(S, page, matches) {
        if (!PAGE[page]) return ''; if (!styled) { styled = 1; const c = document.createElement('style'); c.id = 'rmCss'; c.textContent = CSS; document.head.appendChild(c); }
        const R = calc(S, matches()), k = page + '|' + S.club + S.season; if (drawn.R !== R) drawn = { R }; if (drawn[k] == null) drawn[k] = safe(() => PAGE[page](R, S)) || ''; return drawn[k] && '<div class="rm-more">' + drawn[k] + '</div>';
      },
    };
  };
})();
