/* mvp-clip-v1 (jacob 12-27 "Mvp는 영상형식도좋을듯?" + "포지션마다 보여주는걸 다르게"): the short film before the season MVP is shown in 수상·기록.
   No video file: it is drawn live from the season's own records on one canvas. Three hints, two scenes that fit his position, then the ceremony's stage.
   goalkeeper = saves, clean sheets · defender = tackles, interceptions and clearances, clean sheets · midfielder = his best assist, goals and assists · forward = his best goal, all goals.
   make() works the whole film out as one small plain object. The page plays it, and the same object goes to FM (/api/recap/mvp), so both show the same film.
   Scenes with goals need the 2D clips 야고비 kept (mod-goalclip.js). Without them: the matches he scored in, then his best season numbers. Nothing is ever shown as '0골'. */
(function () {
  'use strict';
  window.YG.mods.mvpclip = function (H) {
    const K = H.sum, DP = H.deeper, { ok, sum, sn, jo, mon } = K, same = (a, b) => K.cleanName(a || '') === K.cleanName(b || ''), D36 = '0123456789abcdefghijklmnopqrstuvwxyz';
    const cut = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), r3 = v => Math.round(v * 1000) / 1000;
    const KIND = p => window.YG.mvpKind(p), enc = v => { const n = Math.round(cut(v, -.09, 1.19) * 1000 + 100); return D36[Math.floor(n / 36)] + D36[n % 36]; };

    // ── one 2D goal, turned so that it goes in on the right, our men as kit 0 and theirs as kit 1
    function turn(G, clip, who, ast) {
      const C = G.decode(clip), T = G.teams(C), F = C.fr; if (!T || F.length < 6) return null;
      const end = F[F.length - 1], left = end.bx < .5, X = v => left ? 1 - v : v, Y = v => left ? 1 - v : v, of = k => k === T.scorer ? 0 : k === T.conceder ? 1 : 2;
      let z = F.findIndex((f, i) => i > 2 && X(f.bx) > .985); if (z < 0) z = F.length - 1; z = Math.min(F.length - 1, z + 1);
      const near = (f, k) => f.p.filter(p => p.k === T.scorer && (k == null || p.n === k)).map(p => ({ p, d: Math.hypot((p.x - f.bx) * 1.54, p.y - f.by) })).sort((a, b) => a.d - b.d)[0];
      // where he struck it: the last time the ball was at a man of ours before it went in
      const hit = n => { for (let i = z; i > 1; i--) { const q = near(F[i], n); if (q && q.d < .04) return i; } return -1; }; let s = who > 0 ? hit(who) : -1; const his = s >= 0; if (!his) s = hit(null);
      if (s < 0) s = Math.max(1, z - 4); const from = [r3(X(F[s].bx)), r3(Y(F[s].by))], to = cut(Y(F[z].by), .455, .545), men = n => n > 0 && F[s].p.some(p => p.k === T.scorer && p.n === n) ? n : 0;
      return { from, to: r3(to), play: () => { const t0 = Math.max(0, F[z].t - 9000), L = F.slice(0, z + 1).filter(f => f.t >= t0); return { f: L.map(f => [f.t - L[0].t, enc(X(f.bx)) + enc(Y(f.by)) + f.p.map(p => D36[of(p.k)] + D36[Math.floor(p.n / 36)] + D36[p.n % 36] + enc(X(p.x)) + enc(Y(p.y))).join('')]), pal: [T.scorer, T.conceder].map(k => (C.pal[k] || { bg: '#888888', fg: '#ffffff' })).map(q => [q.bg, q.fg]), me: his && men(who) || (near(F[s]) || { p: { n: 0 } }).p.n, by: men(ast) }; } };
    }

    // ── the film of one man as plain data
    async function make(c, p) {
      const S = c.S, kind = KIND(p), st = window.YG.mvpStats(S, p) || {}, no = +p.number > 0 ? +p.number : 0, D = DP.dig(c), mf = kind === 'mf', me = e => e.us && !e.og && same(e.who, p.name), he = e => e.us && !e.og && e.ast && same(e.ast, p.name);
      const nat = String(p.nation || ''), hint = [nat ? ['국적', nat] : p.age ? ['나이', p.age + '세'] : null, ['포지션', window.YG.mvpPos(p)], no ? ['등번호', String(no)] : p.age && nat ? ['나이', p.age + '세'] : null].filter(q => q && q[1]);
      const sc = [], done = () => ({ v: 1, club: S.club || '', season: S.season || '', id: p.id != null ? String(p.id) : '', name: sn(p), full: p.name || '', kind, color: /^#[0-9a-f]{6}$/i.test(S.color || '') ? S.color : '#7d1f2c', hint, sc: sc.slice(0, 2), line: window.YG.mvpLine(S, p) });
      const count = (R, t, s) => { R = R.filter(q => q[0] > 0).slice(0, 3); if (R.length) sc.push({ k: 'count', R, t, s }); return R.length; };
      if (kind === 'gk' || kind === 'df') {
        if (kind === 'gk') count([[+st.sv || 0, '선방']], '막아 낸 슛', st.svp > 0 ? '골문으로 온 슛의 ' + Math.round(st.svp <= 1 ? st.svp * 100 : st.svp) + '%' : '시즌 전체');
        else count([[+st.tkc || 0, '태클 성공'], [+st.int || 0, '가로채기'], [+st.clr || 0, '걷어내기'], [+st.blk || 0, '막은 슛']], '공을 빼앗고 끊어 낸 횟수', '시즌 전체');
        // a square per league match he played, the number is what we let in
        const seen = D.R.filter(g => g.men && g.men.length > 10), in1 = g => g.men.some(q => q.id != null && p.id != null ? String(q.id) === String(p.id) : same(q.name, p.name)), L = seen.length >= c.R.length * .7 ? seen.filter(in1) : p.apps >= c.R.length ? c.R : [], G = L.filter(g => ok(g.ga)).map(g => +g.ga), z = G.filter(x => !x).length;
        if (z > 1 && G.length > 4) sc.push({ k: 'clean', L: G, n: z, t: '골을 안 준 경기', s: '칸 하나가 리그 한 경기, 숫자는 내준 골' });
        if (sc.length < 2 && p.goals > 1) await goals();
      } else await goals();
      async function goals() {
        const ev = D.all.flatMap(g => g.ev.filter(e => me(e) || mf && he(e)).map(e => ({ g, e, as: !me(e) }))), box = window.YG.mods.goalclip?._, I = box ? box.idx() : {}, L = [];
        for (const g of new Set(ev.map(q => q.g))) {
          const mk = box && g.m ? box.mkey(g.m.home, g.m.away, g.m.date) : ''; if (!mk || !I[mk]) continue;
          let R = []; try { R = (await box.byMatch(mk, null, g.m)).filter(x => x.clip?.f?.length > 5 && x.mine === (x.side === 'h')); } catch (e) { continue; }
          ev.filter(q => q.g === g).forEach(q => { const x = R.find(x => (x.mine ? +x.hs : +x.as) === q.e.a && (x.mine ? +x.as : +x.hs) === q.e.b) || R.find(x => Math.abs(parseInt(x.min, 10) - q.e.t) < 2); if (!x) return; const w = c.who(q.e.who), a = c.who(q.e.ast), v = turn(box, x.clip, w ? +w.number : 0, a ? +a.number : 0); if (v) L.push({ ...q, v }); });
        }
        // the one worth the most: it won the match, it came late, it was against a good side
        const T = c.T, worth = q => (q.g.r === 'W' && q.e.a === q.g.ga + 1 ? 40 : 0) + (q.g.r === 'D' && q.e.a === q.e.b ? 18 : 0) + q.e.t / 4 + (q.e.pen ? -25 : 0) + (mf && !q.as ? -30 : 0) + (12 - ((T.find(t => same(t.team, q.g.o)) || {}).pos || 12)), best = L.slice().sort((a, b) => worth(b) - worth(a))[0];
        if (best) { const { g, e, as } = best, sco = e.a + '-' + e.b, d = String(g.d); sc.push({ k: 'play', ...best.v.play(), as: as ? 1 : 0, cry: as ? '도움!' : '골!', t: mon(d) + '월 ' + +d.slice(8, 10) + '일 ' + g.o + '전', s: e.at + '분, ' + jo(sco, '을', '를') + ' 만든 ' + (as ? '패스' : '골') }); }
        const all = (+p.goals || 0) + (mf ? +p.assists || 0 : 0), word = mf ? '골·도움' : '골';
        if (L.length > 2 && L.length >= all * .4) sc.push({ k: 'goals', L: L.map(q => [q.v.from[0], q.v.from[1], q.v.to, q.as ? 1 : 0]), n: L.length, w: word, t: mf ? '넣은 골과 도운 골' : '이번 시즌에 넣은 골', s: (mf ? '흰 점이 도움' : '점이 슛을 한 자리') + (L.length < all ? ', 장면이 남은 ' + L.length + '개' : '') });
        else if (ev.length > 1) { const G = D.R.filter(g => g.ev.length || g.m).map(g => g.ev.filter(e => me(e) || mf && he(e)).length); if (G.some(Boolean)) sc.push({ k: 'games', L: G, n: sum(G, x => x), w: word, t: mf ? '골과 도움이 나온 경기' : '골을 넣은 경기', s: '칸 하나가 리그 한 경기' }); }
        const more = [[+st.cc || 0, '기회 창출'], [+st.kp || 0, '키패스'], [mf ? 0 : +st.sot || 0, '유효 슈팅'], [+st.tkc || 0, '태클 성공'], [+st.int || 0, '가로채기']];
        if (sc.length < 2) count(sc.length || !(all > 1) ? more : [[+p.goals || 0, '골'], [+p.assists || 0, '도움']].concat(more), '이번 시즌에 해낸 것', '시즌 전체');
      }
      return done();
    }

    // ── the film on a canvas, 1920 × 1080. draw(g, P, t) is one still at t seconds; FM paints the same with its own pen (BoardArt.RecapFilm.cs)
    const GOLD = '#f3d27a', out = x => 1 - Math.pow(1 - x, 3), back = x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2), at = (t, a, b) => cut((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
    const LEN = { play: 2.8, count: 2.8, goals: 4.2, clean: 3.8, games: 3.8 }, HINT = 2.7, FONT = 'YgHeavy,YgLatin,"Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif';
    const plan = P => { let t = HINT; const L = P.sc.map(s => { const a = t; t += LEN[s.k]; return { s, a, z: t }; }); return { L, end: t }; };
    const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), q = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(q).join(',') + ')'; };
    function text(g, s, x, y, z, o = {}) { g.font = (o.w || 900) + ' ' + z + 'px ' + FONT; g.textAlign = o.a || 'left'; g.textBaseline = 'alphabetic'; const w = g.measureText(s).width; if (o.max && w > o.max) { g.font = (o.w || 900) + ' ' + z * o.max / w + 'px ' + FONT; } g.fillStyle = o.c || '#fff'; g.fillText(s, x, y); return Math.min(w, o.max || w); }
    const plate = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    function rays(g, P, t) {
      const b = g.createLinearGradient(0, 0, 0, 1080); b.addColorStop(0, shade(P.color, -.32)); b.addColorStop(1, shade(P.color, -.86)); g.fillStyle = b; g.fillRect(0, 0, 1920, 1080);
      g.save(); g.translate(960, 560); g.rotate(t * .035); g.fillStyle = '#ffffff0d'; for (let i = 0; i < 14; i++) { g.rotate(Math.PI / 7); g.beginPath(); g.moveTo(0, 0); g.lineTo(-150, -1300); g.lineTo(150, -1300); g.fill(); } g.restore();
      const l = g.createRadialGradient(960, 470, 40, 960, 470, 620); l.addColorStop(0, '#ffffff38'); l.addColorStop(1, '#ffffff00'); g.fillStyle = l; g.fillRect(0, 0, 1920, 1080);
    }
    let MAN; const man = () => MAN = MAN || new Path2D('M100 18c-27 0-43 20-43 47 0 13 3 24 8 33 4 8 8 13 9 21 1 9-3 14-15 19-24 9-41 20-47 62h176c-6-42-23-53-47-62-12-5-16-10-15-19 1-8 5-13 9-21 5-9 8-20 8-33 0-27-16-47-43-47z');
    function hints(g, P, t) {
      rays(g, P, t); const e = out(at(t, 0, .45)), n = P.hint.length, w = 400, gap = 36, x0 = 960 - (n * w + (n - 1) * gap) / 2, z = 3.05 + .1 * at(t, 1.9, HINT);
      g.save(); g.translate(960, 780); g.scale(z, z); g.translate(-100, -200); g.fillStyle = '#0a0708'; g.shadowColor = '#000a'; g.shadowBlur = 40; g.fill(man()); g.restore(); text(g, '?', 960, 560, 230, { a: 'center', c: GOLD });
      g.globalAlpha = e; text(g, '올해의 선수는 누구일까요?', 960, 128, 68, { a: 'center' }); g.globalAlpha = 1;
      P.hint.forEach((h, i) => {
        const k = at(t, .5 + i * .6, .8 + i * .6), x = x0 + i * (w + gap), s = k ? mix(1.35, 1, back(k)) : 1; g.save(); g.translate(x + w / 2, 890); g.scale(s, s); plate(g, -w / 2, -105, w, 210, 14); g.fillStyle = k ? '#17120d' : '#17120d99'; g.fill(); g.lineWidth = 6; g.strokeStyle = k ? '#d9a63c' : '#ffffff30'; g.stroke();
        text(g, h[0], 0, -48, 32, { a: 'center', w: 750, c: k ? '#d8cfc6' : '#ffffff55' }); if (k) { g.globalAlpha = Math.min(1, k * 3); text(g, h[1], 0, 62, i === 0 ? 76 : 104, { a: 'center', c: i === 1 ? GOLD : '#fff', max: w - 50 }); } g.restore();
      });
    }
    let cam = 0; const X = x => cam ? x * 2000 - 200 : 120 + x * 1680, Y = y => 120 + y * 820;   // cam 1 = only the half they score in, on the right
    function lawn(g, P, lines) {
      cam = lines === 2 ? 1 : 0; g.fillStyle = shade(P.color, -.76); g.fillRect(0, 0, 1920, 1080); if (!lines) return;
      if (cam) { g.fillStyle = '#ffffff08'; for (let i = 4; i < 8; i += 2) g.fillRect(X(i / 8), Y(0), 250, 820); g.strokeStyle = '#ffffff66'; g.lineWidth = 4; g.strokeRect(X(.5), Y(0), 1000, 820); [[.843, .2, .157, .6], [.948, .365, .052, .27]].forEach(b => g.strokeRect(X(b[0]), Y(b[1]), b[2] * 2000, b[3] * 820)); g.beginPath(); g.arc(X(.5), Y(.5), 120, -Math.PI / 2, Math.PI / 2); g.stroke(); g.fillStyle = '#ffffff30'; g.fillRect(X(1), Y(.446), 36, .108 * 820); g.strokeRect(X(1), Y(.446), 36, .108 * 820); return; }
       g.fillStyle = '#ffffff08'; for (let i = 0; i < 8; i += 2) g.fillRect(X(i / 8), Y(0), 210, 820); g.strokeStyle = '#ffffff66'; g.lineWidth = 4; g.strokeRect(X(0), Y(0), 1680, 820);
      [[.843, .2, .157, .6], [.948, .365, .052, .27], [0, .2, .157, .6], [0, .365, .052, .27]].forEach(b => g.strokeRect(X(b[0]), Y(b[1]), b[2] * 1680, b[3] * 820)); g.beginPath(); g.moveTo(X(.5), Y(0)); g.lineTo(X(.5), Y(1)); g.stroke(); g.beginPath(); g.arc(X(.5), Y(.5), 110, 0, 7); g.stroke(); g.fillStyle = '#ffffff30'; g.fillRect(X(1), Y(.446), 34, .108 * 820); g.strokeRect(X(1), Y(.446), 34, .108 * 820);
    }
    const dot = (g, x, y, r, f, s, w = 5) => { g.beginPath(); g.arc(X(x), Y(y), r, 0, 7); g.fillStyle = f; g.fill(); if (s) { g.lineWidth = w; g.strokeStyle = s; g.stroke(); } };
    const say = (g, t, s, k) => { g.globalAlpha = k; const w = text(g, t, 120, mix(1050, 1022, out(k)), 56, { max: 1100 }); text(g, s, 120 + w + 28, mix(1050, 1022, out(k)), 35, { w: 650, c: '#dcd5c8', max: 1920 - 268 - w }); g.globalAlpha = 1; };
    const dig = (s, i) => D36.indexOf(s[i]) * 36 + D36.indexOf(s[i + 1]), num = (s, i) => (dig(s, i) - 100) / 1000;
    const frames = sc => sc.F || Object.defineProperty(sc, 'F', { value: sc.f.map(([t, s]) => { const p = []; for (let i = 4; i + 7 <= s.length; i += 7) p.push([D36.indexOf(s[i]), dig(s, i + 1), num(s, i + 3), num(s, i + 5)]); return { t, x: num(s, 0), y: num(s, 2), p }; }) }).F;
    function play(g, P, sc, t, d) {
      const F = frames(sc), end = F[F.length - 1].t, k = cut(t / (d - .55)), T = end * (1 - Math.pow(1 - k, 1.35) * 1) , i = Math.max(0, F.findIndex((f, j) => j === F.length - 1 || F[j + 1].t > T)), a = F[i], b = F[Math.min(F.length - 1, i + 1)], u = b.t > a.t ? cut((T - a.t) / (b.t - a.t)) : 0, bx = mix(a.x, b.x, u), by = mix(a.y, b.y, u);
      lawn(g, P, 1); g.lineCap = 'round'; g.strokeStyle = '#fff'; const tr = F.filter(f => f.t <= T && f.t > T - 1300).map(f => [f.x, f.y]).concat([[bx, by]]); for (let j = 1; j < tr.length; j++) { g.globalAlpha = .6 * j / tr.length; g.lineWidth = 3 + 9 * j / tr.length; g.beginPath(); g.moveTo(X(tr[j - 1][0]), Y(tr[j - 1][1])); g.lineTo(X(tr[j][0]), Y(tr[j][1])); g.stroke(); } g.globalAlpha = 1;
      const last = []; a.p.forEach(p => { const q = b.p.find(q => q[0] === p[0] && q[1] === p[1]) || p, x = mix(p[2], q[2], u), y = mix(p[3], q[3], u), mine = !p[0] && p[1] === sc.me, by = !p[0] && p[1] === sc.by && sc.by; if (mine || by) last.push([x, y, p[1], sc.as ? !!by : mine]); else dot(g, x, y, 19, p[0] === 0 ? sc.pal[0][0] : p[0] === 1 ? sc.pal[1][0] : '#c9d3da', p[0] === 0 ? sc.pal[0][1] : p[0] === 1 ? sc.pal[1][1] : '#3b4650', 4); });
      last.sort((x, y) => x[3] - y[3]).forEach(([x, y, n, star]) => { dot(g, x, y, star ? 33 : 26, star ? GOLD : '#fff', star ? '#fff' : GOLD); text(g, String(n), X(x), Y(y) + 12, star ? 34 : 28, { a: 'center', c: '#1b1200' }); });
      dot(g, bx, by, 12, '#fff', '#222'); const w = at(t, d - .6, d - .1); if (w > 0) { g.globalAlpha = 1 - w * .85; g.lineWidth = 9; g.strokeStyle = GOLD; g.beginPath(); g.arc(X(bx), Y(by), 30 + out(w) * 190, 0, 7); g.stroke(); g.globalAlpha = 1; text(g, sc.cry, 960, 470, mix(300, 220, out(w)), { a: 'center', c: GOLD }); }
      say(g, sc.t, sc.s, at(t, .05, .35));
    }
    function goals(g, P, sc, t, d) {
      lawn(g, P, 2); const n = sc.L.length, w = 2.5, k = at(t, .15, d - .75) * (n + w); let done = 0;
      sc.L.forEach((s, i) => { const a = cut((k - i) / w); if (a <= 0) return; if (a >= 1) done++; const e = out(a), x = mix(s[0], 1.004, e), y = mix(s[1], s[2], e), c = s[3] ? '#ffffff' : GOLD; g.globalAlpha = a < 1 ? .95 : .5; g.lineCap = 'round'; g.strokeStyle = c; g.lineWidth = a < 1 ? 7 : 4; g.beginPath(); g.moveTo(X(s[0]), Y(s[1])); g.lineTo(X(x), Y(y)); g.stroke(); g.globalAlpha = 1; dot(g, s[0], s[1], 15, c, '#1b1200'); if (a < 1) dot(g, x, y, 11, '#fff', '#222', 4); });
      text(g, String(done), 112, 560, 360, { c: GOLD, max: 640 }); text(g, sc.w, 120, 690, 88); say(g, sc.t, sc.s, at(t, 0, .3));
    }
    const dots = (g, x, y, n, cols, z, gap, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(x + (i % cols) * (z + gap) + z / 2, y + Math.floor(i / cols) * (z + gap) + z / 2, z / 2, 0, 7); g.fill(); } };
    function count(g, P, sc, t) {
      lawn(g, P); const one = sc.R.length === 1;
      sc.R.forEach(([v, w], i) => { const e = out(at(t, .1 + i * .3, 1.7 + i * .3)), n = Math.round(v * e), c = i ? '#ffffff' : GOLD; g.globalAlpha = Math.min(1, e * 4);
        if (one) { text(g, String(n), 112, 560, 360, { c, max: 740 }); text(g, w, 120, 690, 88); const cols = v > 180 ? 22 : 14, z = 860 / cols - 12; dots(g, 940, Math.max(130, 500 - Math.ceil(v / cols) * (z + 12) / 2), Math.min(n, cols * 16), cols, z, 12, c); }
        else { const x = 120 + i * (sc.R.length === 2 ? 860 : 580); text(g, String(n), x - 6, 340, 220, { c }); text(g, w, x, 425, 54); dots(g, x, 480, Math.min(n, 132), 12, 27, 12, i ? '#ffffffb0' : GOLD); } g.globalAlpha = 1; });
      say(g, sc.t, sc.s, at(t, .05, .35));
    }
    function squares(g, P, sc, t, d) {   // clean: gold where nothing was let in. games: gold where he scored, the number is how many
      lawn(g, P); const n = sc.L.length, k = at(t, .15, d - .8) * n, hit = v => sc.k === 'clean' ? !v : v > 0, L = sc.L.slice(0, Math.floor(k)), sofar = sc.k === 'clean' ? L.filter(hit).length : sum(L, v => v), cols = n > 48 ? 10 : 8, rows = Math.ceil(n / cols), w = 980 / cols, h = Math.min(110, 780 / rows);
      text(g, String(sofar), 112, 560, 360, { c: GOLD, max: 640 }); text(g, sc.k === 'clean' ? '무실점' : sc.w, 120, 690, 88);
      sc.L.forEach((v, i) => { const on = i < k, z = on && hit(v), s = z ? 1 + .18 * (1 - cut((k - i) / 3)) : 1, x = 820 + (i % cols) * w + w / 2, y = 530 - rows * h / 2 + Math.floor(i / cols) * h + h / 2; g.save(); g.translate(x, y); g.scale(s, s); plate(g, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 10); g.fillStyle = z ? GOLD : '#ffffff17'; g.fill(); if (on && (sc.k === 'clean' || v)) text(g, String(v), 0, h * .15, h * .42, { a: 'center', c: z ? '#1b1200' : '#ffffff80' }); g.restore(); });
      say(g, sc.t, sc.s, at(t, .05, .35));
    }
    function draw(g, P, t) {
      const Q = plan(P), q = Q.L.find(q => t < q.z) || Q.L[Q.L.length - 1]; g.globalAlpha = 1;
      if (t < HINT || !q) hints(g, P, t); else { const u = t - q.a, d = q.z - q.a; (q.s.k === 'play' ? play : q.s.k === 'goals' ? goals : q.s.k === 'count' ? count : squares)(g, P, q.s, u, d); }
      const f = Math.max(...Q.L.map(q => 1 - Math.abs(t - q.a) / .16), 1 - (Q.end - t) / .3, 0); if (f > 0) { g.fillStyle = 'rgba(255,244,214,' + Math.min(1, f) * .95 + ')'; g.fillRect(0, 0, 1920, 1080); }   // a flash between the chapters, and into the stage
    }

    // ── the player: over the whole window, a press or a key goes straight to the stage
    let up = null;
    function show(P, done) {
      if (up) return; const Q = plan(P), el = document.createElement('div'), cv = document.createElement('canvas'), from = document.activeElement, calm = window.matchMedia?.('(prefers-reduced-motion:reduce)').matches; if (calm) { done(); return; }
      el.className = 'mv-ov'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '시즌 MVP 영상'); el.style.cssText = 'position:fixed;inset:0;z-index:9600;background:#070506;display:grid;place-items:center;cursor:pointer;outline:0';
      const size = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080), dpr = Math.min(1.5, (window.devicePixelRatio || 1) * k); cv.width = Math.round(1920 * dpr); cv.height = Math.round(1080 * dpr); cv.style.cssText = 'display:block;width:' + 1920 * k + 'px;height:' + 1080 * k + 'px'; tip.style.fontSize = Math.max(13, 24 * k) + 'px'; };
      const tip = document.createElement('span'); tip.textContent = '누르면 건너뛰어요'; tip.style.cssText = 'position:absolute;right:2.4%;top:3%;color:#fff;opacity:.72;font-weight:650;text-shadow:0 1px 4px #000'; el.append(cv, tip); size(); document.body.append(el); el.focus({ preventScroll: true });
      const g = cv.getContext('2d', { alpha: false }); let raf = 0, t0 = 0, last = 0, T = 0;
      const stop = () => { if (!up) return; up = null; el.hidden = true;   /* closed for the app's Esc rule (cons-esc-v1), still seen while it fades */ cancelAnimationFrame(raf); removeEventListener('resize', size); window.removeEventListener('keydown', key, true); done(); el.animate?.([{ opacity: 1 }, { opacity: 0 }], 220); setTimeout(() => el.remove(), 200); if (from && from.isConnected) from.focus?.({ preventScroll: true }); };
      const key = e => { if (e.key === 'Tab' || /^(Shift|Control|Alt|Meta)$/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); stop(); };
      const step = now => { if (up !== stop) return; if (H.state.data?.liveMatch?.match?.live && !H.state.data.liveMatch.match.done) return stop(); if (last) T += Math.min(.1, (now - last) / 1000); last = now; if (T >= Q.end) return stop(); g.setTransform(cv.width / 1920, 0, 0, cv.height / 1080, 0, 0); draw(g, P, T); raf = requestAnimationFrame(step); };
      up = stop; addEventListener('resize', size); window.addEventListener('keydown', key, true); el.addEventListener('click', e => { e.stopPropagation(); stop(); }); const go = () => { raf = requestAnimationFrame(step); }; document.fonts?.load ? Promise.race([document.fonts.load('900 40px YgHeavy'), new Promise(q => setTimeout(q, 300))]).then(go, go) : go();
    }
    let kept = null;
    // the film is worked out once per season and man
    const film = (S, p) => { const id = [S.career, S.club, S.season, S.gameDate, p.name].join('|'); if (!kept || kept.id !== id) kept = { id, P: make(K.read(S, 'award', { html: '' }), p).catch(e => { console.warn('[mvp]', e); return null; }) }; return kept.P; };
    return { film, make, draw, plan, show, scene: { turn, play, squares, count, rays, text, plate, GOLD } };
  };
})();
