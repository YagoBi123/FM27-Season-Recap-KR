/* season-fun-v1 (jacob 12-27 "네 가지 다 만들기"): the playful pages of a finished season, the same in every look of the 시즌 결산.
   선수 기록 → 올해의 팀 (the season's eleven as cards, joined by the goals two men made together) and 티어표 (every man by his season score, cards can be dragged);
   수상·기록 → 감독 카드 (the six scores of the 감독 성적표 on a card, and the cards of earlier seasons on a shelf).
   What the chapter showed before is the last tab, '선수 기록' or '기록'. Loaded only when one of these pages is opened, never during a match.
   Scores are the app's own (season-merit, mod-mgrcard.js); goals two men made come from the match archive, so only from matches 야고비 saw. */
(function () {
  'use strict';
  window.YG.mods.seasonfun = function (H) {
    const K = H.sum, DP = H.deeper, A = H.fun, { E, N, ok, sum, cut, sn, em, face, r, col, tile, jo } = K, state = H.state, cleanName = K.cleanName;
    const same = (a, b) => cleanName(a || '') === cleanName(b || ''), KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], ALL = ['', '한 명이', '둘이', '셋이', '넷이', '다섯이', '여섯이'];
    const all = n => ALL[n] || n + '명이', men = n => (KO[n] || n) + ' 명';
    const sel = state.fun = state.fun || {};   // who is pressed on the board: kept while the app is open

    // ── the card: cut corners, a pointed foot and a metal rim. f = one unit of a card 172 wide
    const PC = p => window.YG.mvpPos(p);
    const pic = p => /^\d+$/.test(String(p.id ?? '')) ? '<img src="/img/face/' + p.id + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : '';
    const size = (t, w, z) => Math.min(z, w / Math.max(1, em(t))).toFixed(1);
    const card = (p, no, o = {}) => { const n = sn(p) || '—'; return '<span class="fn-cd m-' + (o.m || 'g') + '"><i class="fn-im"><u>' + E(n.slice(0, 1)) + '</u>' + pic(p) + '</i><b style="font-size:calc(var(--f)*' + size(no, 62, 46) + ')">' + E(no) + '</b><em>' + E(o.pos || PC(p)) + '</em><strong style="' + (n.length > 14 ? 'letter-spacing:-.06em;' : '') + 'font-size:calc(var(--f)*' + size(n, n.length > 14 ? 158 : 146, 33) + ')">' + E(n) + '</strong></span>'; };

    // ── the numbers on the cards: the season score where the app has it, else the average rating
    function marks(S) {
      const M = A.merit(S), of = p => { const q = M && M.find(p); return q && ok(q.score) && !q.loan ? q : null; };
      return { on: !!M, of, no: p => { const q = of(p); return q ? String(q.score) : !M && p.rating > 0 ? (+p.rating).toFixed(1) : '–'; } };
    }
    // ── the eleven, and who made goals with whom
    let kept = null;
    function gather(c) {
      if (kept && kept.S === c.S && kept.n === c.n && kept.m === A.merit(c.S)) return kept;
      const Q = { S: c.S, n: c.n, m: A.merit(c.S), mk: marks(c.S), xi: [], rows: [], pairs: [], known: 0 };
      try {
        const v = Q.mk.on ? p => { const q = Q.mk.of(p); return q ? q.score : 0; } : null, B = (H.bestXi(c.S, false, false, v) || []).filter(s => s && s.best); if (B.length === 11) { Q.rows = H.xiLayout(B, s => s).map(L => L.slice().sort((a, b) => a.x - b.x).map(q => ({ p: q.it.best, slot: q.it }))); Q.xi = Q.rows.flat(); }
        const T = {}, G = DP.dig(c).all.flatMap(g => g.ev).filter(e => e.us && !e.og && e.who); Q.known = G.length;
        G.forEach(e => { if (!e.ast || same(e.ast, e.who)) return; const a = c.who(e.ast), b = c.who(e.who); if (!a || !b || a === b) return; const k = [a.name, b.name].sort().join('|'), t = T[k] = T[k] || { n: 0, by: {}, a, b }; t.n++; t.by[a.name] = (t.by[a.name] || 0) + 1; });
        // first the man who passed more often
        Q.pairs = Object.values(T).map(t => (t.by[t.a.name] || 0) >= (t.by[t.b.name] || 0) ? t : { ...t, a: t.b, b: t.a }).sort((x, y) => y.n - x.n || (y.b.goals || 0) - (x.b.goals || 0));
      } catch (e) { console.warn('[fun]', e); }
      return kept = Q;
    }
    const has = c => { const Q = gather(c); return { xi: Q.xi.length === 11, tier: tiers(c, Q).some(t => t.L.length) }; };

    // ── sizes: the page of the recap (the same as the ceremony's)
    let one = false, IW = 1520, IH = 860;
    function room(w) { const e = document.documentElement, vw = w || e.clientWidth || innerWidth, vh = innerHeight, z = (one = vw < 1180) ? cut(vw / 940, .8, 1.25) : cut(Math.min(vw / 1600, vh / 1000), .7, 2.4); IW = Math.floor(Math.min(vw / z, one ? 1400 : 2000)) - 80; IH = Math.max(780, Math.floor(vh / z) - 106); }
    const T = (w, h, b, cls = '', at = '', px = 0, py = 0) => tile(w, w - px, h - py, b, cls, at);
    const head = (t, sub, seg) => '<header class="fn-hh"><h1>' + t + '</h1><p>' + sub + '</p>' + seg + '</header>';

    // ═══ 올해의 팀
    function squad(c, Q, h, seg) {
      const XI = Q.xi, on = XI.find(q => q.p.name === sel.p)?.p, inXi = p => XI.some(q => q.p === p), strong = Q.pairs.filter(t => t.n > 1), top = strong[0], who = p => H.person(p);
      const list = (on ? Q.pairs.filter(t => t.a === on || t.b === on) : strong).slice(0, 4), lines = list.filter(t => inXi(t.a) && inXi(t.b)), side = one || strong.length > 0, W = one || !side ? IW : IW - 420 - 16;
      // the attack goes to the right: a column per line of the shape, evenly spread
      const cols = Q.rows.slice().reverse(), n = cols.length, most = Math.max(...cols.map(L => L.length)), cw = Math.min(136, (h - 36) / most / 1.27, W / n * .82), ch = cw * 1.24, at = new Map();
      cols.forEach((L, i) => L.forEach((q, j) => { const x = n > 1 ? cw / 2 + 22 + i / (n - 1) * (W - cw - 44) : W / 2, step = L.length > 3 ? (h - 24) / L.length : Math.min((h - 24) / Math.max(L.length, 1), h * .335); at.set(q.p, [x, h / 2 + (j - (L.length - 1) / 2) * step]); }));
      // a line bends round a card that is not its own, and the number stands where it covers no card
      const chips = lines.map(t => {
        const a = at.get(t.a), b = at.get(t.b), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, on2 = (u, k) => { const c = [(a[0] + b[0]) / 2 + nx * u * 2, (a[1] + b[1]) / 2 + ny * u * 2]; return [0, 1].map(i => (1 - k) * (1 - k) * a[i] + 2 * k * (1 - k) * c[i] + k * k * b[i]); };
        const over = u => { let s = Math.abs(u) / 60; for (let k = .05; k < 1; k += .05) { const [x, y] = on2(u, k); if (y < 8 || y > h - 8) s += 20; at.forEach((q, p) => { if (p !== t.a && p !== t.b && Math.abs(x - q[0]) < cw / 2 + 6 && Math.abs(y - q[1]) < ch / 2 + 6) s += 4; }); } return s; };
        const u = [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150].map(u => [u, over(u)]).sort((x, y) => x[1] - y[1])[0][0], hit = (x, y) => [...at].reduce((s, [p, q]) => { const o = p === t.a || p === t.b, dx = Math.max(0, Math.abs(x - q[0]) - cw / 2), dy = Math.max(0, Math.abs(y - q[1]) - ch / 2), d = Math.hypot(dx, dy); return s + Math.max(0, 24 - d) * (o ? 1 : 1.2); }, 0);
        const k = [.5, .45, .55, .4, .6, .35, .65, .3, .7].map(k => ({ k, s: hit(...on2(u, k)) + Math.abs(k - .5) * 4 })).sort((x, y) => x.s - y.s)[0].k, [x, y] = on2(u, k); return { t, x, y, d: 'M' + a.map(v => v.toFixed(1)).join(' ') + 'Q' + [(a[0] + b[0]) / 2 + nx * u * 2, (a[1] + b[1]) / 2 + ny * u * 2].concat(b).map(v => v.toFixed(1)).join(' ') };
      });
      const mx = Math.max(1, ...lines.map(t => t.n)), H1 = h - 28;
      const lawn = '<svg viewBox="0 0 ' + W + ' ' + h + '" aria-hidden="true"><g class="fn-lawn"><rect x="14" y="14" width="' + (W - 28) + '" height="' + H1 + '"/><path d="M' + W / 2 + ' 14V' + (h - 14) + 'M14 ' + h * .24 + 'H' + (14 + W * .13) + 'V' + h * .76 + 'H14M' + (W - 14) + ' ' + h * .24 + 'H' + (W - 14 - W * .13) + 'V' + h * .76 + 'H' + (W - 14) + '"/><circle cx="' + W / 2 + '" cy="' + h / 2 + '" r="' + h * .13 + '"/></g><g class="fn-ln">' + chips.map(k => '<path d="' + k.d + '" stroke-width="' + (3 + 9 * k.t.n / mx).toFixed(1) + '"/>').join('') + '</g></svg>';
      const board = T(W, h, '<div class="fn-pt">' + lawn + XI.map(q => { const [x, y] = at.get(q.p), dim = on && q.p !== on && !list.some(t => t.a === q.p || t.b === q.p); return '<button type="button" class="fn-m' + (q.p === on ? ' on' : '') + (dim ? ' dim' : '') + '" data-fn-p="' + E(q.p.name) + '" aria-pressed="' + (q.p === on) + '" aria-label="' + E(cleanName(q.p.name) + ' ' + (q.slot.pos || '')) + '" style="left:' + x.toFixed(1) + 'u;top:' + y.toFixed(1) + 'u;--f:calc(' + (cw / 172).toFixed(4) + '*var(--u))">' + card(q.p, Q.mk.no(q.p), { pos: PC({ pos: q.slot.pos || q.p.pos }) }) + '</button>'; }).join('') + chips.map(k => '<b class="fn-n" style="left:' + k.x.toFixed(1) + 'u;top:' + k.y.toFixed(1) + 'u">' + k.t.n + '</b>').join('') + '</div>', 'zq-w fn-board');
      let panel = '';
      if (side && (top || on)) {
        const two = (t, z) => '<span' + who(t.a) + '>' + face(t.a, z) + '</span><span' + who(t.b) + '>' + face(t.b, z) + '</span>', say = t => { const x = t.by[t.a.name] || 0, y = t.by[t.b.name] || 0; return y ? E(sn(t.a)) + ' ' + x + '도움, ' + E(sn(t.b)) + ' ' + y + '도움' : E(sn(t.a)) + ' 패스, ' + E(sn(t.b)) + ' 마무리'; };
        const t = list[0], rest = list.slice(1), hh = one ? 300 : Math.round((h - 16) * (rest.length ? .5 : 1)), line = t ? say(t) : '';
        const big = T(one ? IW : 420, hh, '<div class="fn-top">' + (t ? '<div class="fn-two">' + two(t, 128) + '</div><b>' + t.n + '골</b><p style="font-size:' + size(line, 372, 24) + 'u">' + line + '</p>' : '<span' + who(on) + '>' + face(on, 128) + '</span><b style="font-size:' + size(sn(on), 372, 52) + 'u">' + E(sn(on)) + '</b><p>' + (on.goals + on.assists ? '함께 만든 골이 남아 있지 않아요' : '골과 도움 없이 뛰었어요') + '</p>') + '</div>', 'zq-w fn-st');
        const low = rest.length ? T(one ? IW : 420, h - 16 - hh, '<ul class="fn-li">' + rest.map(t => '<li><div class="fn-two">' + two(t, 62) + '</div><p style="font-size:' + size(sn(t.a).length > sn(t.b).length ? sn(t.a) : sn(t.b), 170, 23) + 'u">' + E(sn(t.a)) + '<br>' + E(sn(t.b)) + '</p><b>' + t.n + '골</b></li>').join('') + '</ul>', 'zq-w') : '';
        panel = col(420, big, low);
      }
      const goals = sum(c.sq, p => p.goals), part = Q.known < goals ? '골 ' + goals + '개 가운데 야고비가 본 ' + Q.known + '개로 셌어요.' : '', nm = on && sn(on);
      const t = on ? list.length ? '<em>' + E(nm) + '</em>' + (list.length > 1 ? '의 골 단짝들' : '의 골 단짝') : '<em>' + E(nm) + '</em>' : top ? '가장 잘 맞은 두 사람은 <em>' + E(jo(sn(top.a), '과', '와')) + ' ' + E(sn(top.b)) + '</em>' : '올해의 열한 명';
      return head(t, on ? '카드를 한 번 더 누르면 모두 보여요.' : top ? '선 위의 숫자는 둘이 함께 만든 골이에요. ' + part : (Q.mk.on ? '카드의 숫자는 시즌 점수예요.' : '카드의 숫자는 시즌 평점이에요.'), seg) + r(h, board, panel);
    }

    // ═══ 티어표: the app's season score decides the row; a card dragged to another row stays there
    const ROW = [['S', 'g', 90], ['A', 's', 80], ['B', 'b', 70], ['C', 'i', -1]];
    const own = S => { const x = A.load(S, 'rvtier'); return (x[S.season + '|' + S.club] || {}).m || {}; };
    function put(S, k, to, base) { const x = A.load(S, 'rvtier'), id = S.season + '|' + S.club, m = { ...((x[id] || {}).m || {}) }; if (to === base) delete m[k]; else m[k] = to; if (Object.keys(m).length) x[id] = { m }; else delete x[id]; const L = Object.keys(x); if (L.length > 24) delete x[L[0]]; A.save(S, 'rvtier', x); }
    const pk = p => p.id != null ? '#' + p.id : cleanName(p.name);
    function tiers(c, Q) {
      if (!Q.mk.on) return ROW.map(() => ({ L: [] })); const low = Math.max(3, Math.round(c.n * .15)), M = own(c.S);
      const L = c.sq.filter(p => p.apps >= low).map(p => ({ p, q: Q.mk.of(p) })).filter(x => x.q).sort((a, b) => b.q.score - a.q.score || b.p.minutes - a.p.minutes).map(x => { const base = ROW.find(t => x.q.score >= t[2])[0], to = M[pk(x.p)]; return { ...x, base, k: ROW.some(t => t[0] === to) ? to : base }; });
      return ROW.map(t => ({ k: t[0], m: t[1], L: L.filter(x => x.k === t[0]) }));
    }
    const SAY = { S: ['팀을 끌고 간 선수', '팀을 끌고 간 두 사람', '팀을 끌고 간 선수들'], A: ['매주 믿고 썼어요', '매주 믿고 썼어요', '매주 믿고 썼어요'], B: ['제 몫을 했어요', '제 몫을 했어요', '제 몫을 했어요'], C: ['다음 시즌이 중요해요', '다음 시즌이 중요해요', '다음 시즌이 중요해요'] };
    const fact = (k, L) => { const P = L.map(x => x.p), n = P.length, ga = sum(P, p => p.goals + p.assists), ap = sum(P, p => p.apps), g = P.slice().sort((a, b) => b.goals - a.goals)[0]; return k === 'S' && ga > 4 ? n > 1 ? '골과 도움을 더해 ' + ga + '개' : '골과 도움 ' + ga + '개' : k === 'B' && g.goals > 4 ? jo(sn(g), '은', '는') + ' ' + g.goals + '골' : k === 'C' || n === 1 ? (n > 1 ? all(n) + ' 합쳐 ' : '') + ap + '경기' : all(n) + ' 평균 ' + Math.round(ap / n) + '경기'; };
    function tier(c, Q, h, seg) {
      const TT = tiers(c, Q), moved = Object.keys(own(c.S)).length, first = TT.find(t => t.L.length), rh = one ? 196 : Math.floor((h - 36) / 4), word = one ? 0 : 330, W = IW;
      const rows = TT.map(t => {
        const n = t.L.length, room = W - 124 - 32 - (word || 0), cw = Math.min((rh - 30) / 1.27, n ? (room - (n - 1) * 10) / n : 999, 142), w2 = Math.max(cw, 66), gap = n > 1 ? Math.min(12, (room - n * w2) / (n - 1)) : 0, s = n && SAY[t.k][Math.min(2, n - 1)], f = n ? fact(t.k, t.L) : '';
        return T(W, rh, '<div class="fn-tr m-' + t.m + '" data-fn-row="' + t.k + '"><b class="fn-tk">' + t.k + '</b><div class="fn-tl" style="gap:' + gap.toFixed(1) + 'u">' + t.L.map(x => '<button type="button" class="fn-m" data-fn-drag="' + E(pk(x.p)) + '" data-base="' + x.base + '" data-name="' + E(x.p.name) + '" aria-label="' + E(sn(x.p) + ' ' + x.q.score + '점, ' + t.k) + '" style="--f:calc(' + (w2 / 172).toFixed(4) + '*var(--u))">' + card(x.p, String(x.q.score), { m: t.m }) + '</button>').join('') + '</div>' + (word ? '<div class="fn-tw">' + (n ? '<b style="font-size:' + size(s, 300, 28) + 'u">' + s + '</b><p style="font-size:' + size(f, 300, 21) + 'u">' + E(f) + '</p>' : '<p style="font-size:21u">이 줄은 비어 있어요</p>') + '</div>' : '') + '</div>', 'zq-w fn-row' + (t.k === 'S' ? ' fn-st' : ''));
      });
      const n = first ? first.L.length : 0, title = moved ? '내가 정한 티어표' : first.k === 'S' ? '올해 <em>S</em>는 ' + men(n) + '이에요' : '올해 가장 높은 줄은 <em>' + first.k + '</em>, ' + men(n) + '이에요';
      return head(title, (state.rvShot ? '' : '카드를 끌어 다른 줄로 옮기면 그대로 저장돼요. ') + '숫자는 시즌 점수예요.', (moved && !state.rvShot ? '<button type="button" class="fn-re" data-fn-reset>처음대로</button>' : '') + seg) + rows.join('');
    }

    // ═══ 감독 카드
    const metal = t => t >= 78 ? 'g' : t >= 66 ? 's' : t >= 48 ? 'b' : 'i', SUB = [['result', '성적'], ['buy', '영입'], ['money', '살림'], ['grow', '키우기'], ['rot', '기회'], ['loan', '임대']];
    const plain = t => String(t || '').replace(/\s*\([^)]*\)/g, '').split(' · ')[0];
    function boss(c) {
      const S = c.S, st = (A.load(S, 'mgrcard') || {}).s || {}, id = S.season + '|' + S.club, old = S._rvArchived && st[id]; let R = null; try { R = A.subjects(S); } catch (e) { }
      const v = k => old && old.p ? old.p[k] ?? null : R && R.S[k] ? R.S[k].v : null, t = old && old.t != null ? old.t : R && R.t; if (t == null) return null;
      const past = Object.keys(st).filter(k => k !== id && st[k] && st[k].t != null).map(k => ({ s: k.split('|')[0], c: k.split('|')[1], t: st[k].t })).filter(x => A.key(x.s) < A.key(S.season)).sort((a, b) => A.key(a.s) - A.key(b.s));
      const line = x => (S.seasonLines || []).concat(S.careerSeasons || []).find(q => q && q.season === x.s && q.club === x.c), pos = x => { const q = line(x), p = q && (q.pos || parseInt(q.position, 10)); return p > 0 ? p + '위' : ''; };
      return { t, P: SUB.map(([k, n]) => ({ k, n, v: v(k), why: R && R.S[k] && (!old || !old.p || R.S[k].v === old.p[k]) ? plain(R.S[k].why) : '' })).filter(x => x.v != null), past: past.map(x => ({ ...x, pos: pos(x) })), prev: past[past.length - 1] };
    }
    const shape = (cls, w, h, m, b, tag = 'div', at = '') => '<' + tag + ' class="fn-cd ' + cls + ' m-' + m + '"' + at + ' style="--w:' + w + 'u;--h:' + h + 'u">' + b + '</' + tag + '>';
    function manager(c, h, seg) {
      const B = boss(c), S = c.S, m = metal(B.t), cwT = one ? IW : 520, th = one ? 720 : h, ch = Math.min(th - 74, 700), cw = Math.min(ch * .58, cwT - 60), k = ch / 610, d = B.prev ? B.t - B.prev.t : null, name = S.manager || S.club || '', ln = [S.season, c.pos ? c.div + ' ' + c.pos + '위' : c.div].filter(Boolean).join(' ');
      const big = T(cwT, th, '<div class="fn-mg">' + shape('fn-big', cw, ch, m, '<b style="font-size:' + (112 * k).toFixed(0) + 'u;left:' + 28 * k + 'u;top:' + 26 * k + 'u">' + B.t + '</b><em style="font-size:' + (28 * k).toFixed(0) + 'u;left:' + 34 * k + 'u;top:' + 146 * k + 'u">감독</em><span class="fn-cr" style="right:' + 26 * k + 'u;top:' + 34 * k + 'u">' + K.crest(c, null, Math.round(142 * k)) + '</span><div class="fn-nm" style="top:' + 200 * k + 'u;padding:' + 8 * k + 'u 0"><strong style="font-size:' + size(name, cw - 70, 38 * k) + 'u">' + E(name) + '</strong><span style="font-size:' + size(ln, cw - 70, 21 * k) + 'u">' + E(ln) + '</span></div><div class="fn-six" style="top:' + 312 * k + 'u;row-gap:' + 14 * k + 'u">' + B.P.map(x => '<div><b style="font-size:' + (46 * k).toFixed(0) + 'u">' + x.v + '</b><span style="font-size:' + (21 * k).toFixed(0) + 'u">' + x.n + '</span></div>').join('') + '</div><p style="font-size:' + (20 * k).toFixed(0) + 'u;bottom:' + 58 * k + 'u">' + (d == null ? '첫 감독 카드예요' : d ? '작년보다 ' + Math.abs(d) + '점 ' + (d > 0 ? '올랐어요' : '내려갔어요') : '작년과 같은 점수예요') + '</p>') + '</div>', 'zq-w fn-st fn-stage');
      const W = one ? IW : IW - cwT - 16, sh = 216, rh = one ? 76 * B.P.length + 20 : h - 16 - sh, hi = Math.max(...B.P.map(x => x.v)), each = Math.min(104, (rh - 20) / B.P.length);
      const rows = T(W, rh, '<ul class="fn-sc" style="--rh:' + each.toFixed(1) + 'u">' + B.P.map(x => '<li' + (x.v === hi ? ' class="hi"' : '') + '><span>' + x.n + '</span><b>' + x.v + '</b><i><u style="width:' + x.v + '%"></u></i><p style="font-size:' + size(x.why, W - 470, 24) + 'u">' + E(x.why) + '</p></li>').join('') + '</ul>', 'zq-w', '', 60, 20);
      const P = B.past.slice(-Math.max(1, Math.floor((W - 330) / 134) - 1)).concat({ s: S.season, c: S.club, t: B.t, pos: c.pos ? c.pos + '위' : '', now: 1 });
      const shelf = T(W, sh, '<div class="fn-sf"><div>' + P.map(x => { const go = !x.now && !state.rvShot && A.season(x.s, x.c); return shape('fn-sm', 118, 152, metal(x.t), '<b>' + x.t + '</b><span>' + (x.pos || '') + '</span><em>' + E(x.s) + '</em>', go ? 'button' : 'div', go ? ' type="button" data-rvseason="' + E(go) + '" aria-label="' + E(x.s + ' 결산 보기') + '"' : ''); }).join('') + '</div><p><b>모은 감독 카드 ' + (KO[P.length] || P.length) + ' 장</b>' + (P.length > 1 ? '누르면 그 시즌 결산이 열려요' : '시즌마다 한 장씩 늘어나요') + '</p></div>', 'zq-w fn-st');
      const g = c.gap, title = c.pos === 1 ? '<em>우승</em>을 이끈 감독' : g > 0 ? c.pred + '위 예상을 <em>' + c.pos + '위</em>로 끝낸 감독' : g === 0 ? '예상한 순위를 지킨 감독' : '이번 시즌 감독 점수는 <em>' + B.t + '점</em>';
      return head(title, '점수는 감독 성적표와 같아요.' + (B.P.length < 6 ? ' 매길 수 없는 점수는 뺐어요.' : ''), seg) + r(h, big, col(W, rows, shelf));
    }

    // ── the page
    const LOOK = { now: 'ss-now', graph: 'ss-gd', clean: 'ss-kn', note: 'ss-sn', tile: 'ss-tile', card: 'ss-card', air: 'ss-air', studio: 'ss-studio', rise: 'ss-rise', wiki: 'ss-wiki', series: 'ss-series', night: 'ss-night', wave: 'ss-wave' }, F = {};
    const seg = (L, on) => '<div class="fn-seg" role="group" aria-label="보기 고르기">' + L.map(t => '<button type="button" data-fn-tab="' + t[0] + '" aria-pressed="' + (t[0] === on) + '">' + t[1] + '</button>').join('') + '</div>';
    const tabs = c => { const x = has(c); return [x.xi && ['team', '올해의 팀'], x.tier && ['tier', '티어표'], ['rec', '선수 기록']].filter(Boolean); };
    let last = null;
    function draw(c, key) {
      const h = IH - 60 - 16; if (key === 'mgr') return manager(c, h, state.rvShot ? '' : A.seg(c.S, 'mgr'));
      const L = tabs(c), on = (L.find(t => t[0] === state.fnTab && t[0] !== 'rec') || L[0])[0], Q = gather(c), s = state.rvShot ? '' : seg(L, on); return on === 'tier' ? tier(c, Q, h, s) : squad(c, Q, h, s);
    }
    const club = S => /^#[0-9a-f]{6}$/i.test(S.color || '') ? S.color : '#7d1f2c';
    function page(S, look, info, w, key = 'team') {
      F[look] = F[look] || K.frame(window, LOOK[look], { fun: c => { room(w); last = { c, look, key: F.key }; return draw(c, F.key); } }); F.key = key;
      return F[look].page(S, 'fun', { html: '' }, w).replace('style="', 'style="--n-us:' + club(S) + ';').replace('ss-g few', 'ss-g');
    }
    // is there anything to show? players: the eleven or the tiers. mgr: a manager score
    const read = S => K.read(S, 'fun', { html: '' }), can = (S, key) => { try { const c = read(S); return key === 'mgr' ? !!boss(c) : tabs(c).length > 1; } catch (e) { console.warn('[fun]', e); return false; } };

    // a press or a drop draws only the page itself again
    function run(v, look) {
      F[look].run(v); if (look === 'note' && !window.YG.mods.recappen) H.load('recappen', () => { }); const el = v.querySelector('.ss.k-fun'), G = () => el.querySelector('.ss-g'); if (!el || el.fnOn) return; el.fnOn = 1;
      const again = q => { const x = document.createElement('template'); x.innerHTML = draw(last.c, last.key); G().replaceChildren(x.content); window.YG.pface?.(); if (q) el.querySelector(q)?.focus({ preventScroll: true }); };
      const move = (b, to) => { const k = b.dataset.fnDrag; put(last.c.S, k, to, b.dataset.base); again('[data-fn-drag="' + CSS_(k) + '"]'); };
      let D = null, skip = 0;
      el.addEventListener('click', e => {
        const t = e.target.closest('[data-aw-tab],[data-fn-tab],[data-fn-p],[data-fn-reset],[data-fn-drag]'); if (!t || !el.contains(t)) return; if (t.dataset.awTab) { e.stopPropagation(); if (t.dataset.awTab !== state.awTab) { state.awTab = t.dataset.awTab; H.redraw(); } return; } if (t.dataset.fnDrag && !skip) { t.dataset.pid = t.dataset.name; return; } e.stopPropagation(); e.preventDefault(); if (skip) { skip = 0; return; }
        if (t.dataset.fnTab) { if (t.dataset.fnTab === state.fnTab) return; state.fnTab = t.dataset.fnTab; if (state.fnTab === 'rec') return H.redraw(); again('[data-fn-tab="' + state.fnTab + '"]'); }
        else if (t.dataset.fnP) { sel.p = sel.p === t.dataset.fnP ? '' : t.dataset.fnP; again('[data-fn-p="' + CSS_(t.dataset.fnP) + '"]'); }
        else { const x = A.load(last.c.S, 'rvtier'); delete x[last.c.S.season + '|' + last.c.S.club]; A.save(last.c.S, 'rvtier', x); again('[data-fn-tab="tier"]'); }
      }, true);
      el.addEventListener('keydown', e => { const b = e.target.closest?.('[data-fn-drag]'), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!b || !d) return; e.preventDefault(); const i = ROW.findIndex(t => t[0] === b.closest('[data-fn-row]').dataset.fnRow) + d; if (ROW[i]) move(b, ROW[i][0]); });
      const rowAt = (x, y) => document.elementsFromPoint(x, y).filter(n => !D || !D.b.contains(n)).map(n => n.closest?.('[data-fn-row]')).find(Boolean);
      const end = drop => { if (!D) return; const { b, on } = D; b.style.translate = ''; b.classList.remove('go'); el.querySelectorAll('.fn-tr.at').forEach(n => n.classList.remove('at')); const to = D.to; D = null; if (!on) return; skip = 1; setTimeout(() => { skip = 0; }, 0); if (drop && to && to !== b.closest('[data-fn-row]').dataset.fnRow) move(b, to); };
      el.addEventListener('pointerdown', e => { const b = e.target.closest('[data-fn-drag]'); if (!b || e.button) return; D = { b, x: e.clientX, y: e.clientY, z: b.getBoundingClientRect().width / (b.offsetWidth || 1) }; });
      el.addEventListener('dragstart', e => { if (e.target.closest('[data-fn-drag]')) e.preventDefault(); });
      el.addEventListener('pointermove', e => { if (!D) return; const dx = e.clientX - D.x, dy = e.clientY - D.y; if (!D.on) { if (Math.hypot(dx, dy) < 6) return; D.on = 1; D.b.classList.add('go'); try { D.b.setPointerCapture(e.pointerId); } catch (_) { } } D.b.style.translate = dx / D.z + 'px ' + dy / D.z + 'px'; const row = rowAt(e.clientX, e.clientY); D.to = row ? row.dataset.fnRow : ''; el.querySelectorAll('.fn-tr').forEach(n => n.classList.toggle('at', n === row)); });
      el.addEventListener('pointerup', () => end(true)); el.addEventListener('pointercancel', () => end(false));
      window.YG.pface?.();
    }
    const CSS_ = s => window.CSS && CSS.escape ? CSS.escape(s) : s;
    // the way back from the chapter's own records
    const strip = (S, look) => '<div class="ss ' + LOOK[look] + ' k-fun fn-bk">' + seg(tabs(read(S)), 'rec') + '</div>';
    function back(v) { v.querySelector('.fn-bk')?.addEventListener('click', e => { const t = e.target.closest('[data-fn-tab]'); if (!t || t.dataset.fnTab === 'rec') return; e.stopPropagation(); state.fnTab = t.dataset.fnTab; H.redraw(); }); }
    // for the recap inside FM (POST /api/recap/fun): what FM itself does not know of these pages, in short
    const forFm = S => {
      const c = read(S), Q = gather(c), B = boss(c);
      return { mgr: S.manager || '', pairs: Q.pairs.filter(t => t.n > 1).slice(0, 12).map(t => ({ a: t.a.name, b: t.b.name, n: t.n, x: t.by[t.a.name] || 0, y: t.by[t.b.name] || 0 })), past: B ? B.past.slice(-12).map(x => ({ s: x.s, t: x.t, p: x.pos })) : [], moved: own(S) };
    };
    return { page, run, strip, back, can, forFm, css: K.css('sg-any') + H.grow.vars('k-fun') + STYLE };
  };
  const V = (s, v) => '.ss.' + s + '.k-fun{' + v + '}';
  const STYLE = `
.ss.k-fun{--n-pt:linear-gradient(90deg,#12281d,#1d4130);--n-ln:#fff;--n-line:#eccb7b;--n-chip:#111113;--n-chipt:#ffd166;--n-st:linear-gradient(color-mix(in srgb,var(--n-us) 52%,#0b0b0d),#100b0c 94%);--n-sti:#fff;--n-sts:#d8cfc6;--n-sth:#ffd166;--n-sh:linear-gradient(#8b5526,#4a2a10)}
`   + V('ss-gd', '--n-pt:linear-gradient(90deg,#2a1545,#40226a);--n-line:#ff7686;--n-chip:#150d1f;--n-chipt:#ff9aa7;--n-st:linear-gradient(#5b2d57,#241334);--n-sth:#ff9aa7;--n-sh:#ff4f64')
    + V('ss-kn', '--n-pt:linear-gradient(90deg,#dfeee4,#cfe5d6);--n-ln:#1d4130;--n-line:#c03d08;--n-chip:#fff;--n-chipt:#c03d08;--n-st:linear-gradient(#ececf1,#dcdce3);--n-sti:#1d1d1f;--n-sts:#55555b;--n-sth:#c03d08;--n-sh:#b9b9c2')
    + V('ss-sn', '--n-pt:linear-gradient(90deg,#e6edd6,#dae5c6);--n-ln:#40603a;--n-line:#1d3fae;--n-chip:#fffdf5;--n-chipt:#1d3fae;--n-st:#efe6c8;--n-sti:#23262b;--n-sts:#55574f;--n-sth:#c3262e;--n-sh:#a87a48')
    + V('ss-tile', '--n-pt:linear-gradient(90deg,#d9ecff,#c3e0ff);--n-ln:#003a75;--n-line:#0064c8;--n-chip:#fff;--n-chipt:#0064c8;--n-st:#1d1d1f;--n-sts:#c2c2c8;--n-sth:#5cb1ff;--n-sh:#2997ff')
    + V('ss-card', '--n-line:#7dffb9;--n-chip:#0a1712;--n-chipt:#7dffb9;--n-st:linear-gradient(#1b5a3b,#0a1712);--n-sth:#7dffb9;--n-sh:#0b7a41')
    + V('ss-air', '--n-pt:linear-gradient(90deg,#4a1552,#6a2275);--n-line:#00ff85;--n-chip:#33083a;--n-chipt:#00ff85;--n-st:linear-gradient(#7b2a86,#33083a);--n-sts:#eed9f1;--n-sth:#00ff85;--n-sh:#00c868')
    + V('ss-studio', '--n-pt:linear-gradient(90deg,#0e2a52,#1a4480);--n-line:#ffe08a;--n-chip:#071426;--n-chipt:#ffe08a;--n-st:linear-gradient(#1f4c93,#071426);--n-sts:#cddcf6;--n-sth:#ffe08a;--n-sh:#5b8fe8')
    + V('ss-rise', '--n-pt:linear-gradient(90deg,#e3f0e6,#cfe6d6);--n-ln:#1d4130;--n-line:#e2401a;--n-chip:#fff;--n-chipt:#c93510;--n-st:linear-gradient(#ff7b4d,#d23a14);--n-sts:#ffe9e1;--n-sth:#fff;--n-sh:#8e2408')
    + V('ss-wiki', '--n-pt:linear-gradient(90deg,#e4f1ea,#d3e8dc);--n-ln:#1d4130;--n-line:#0b7a6c;--n-chip:#fff;--n-chipt:#0b6a5e;--n-st:#e9ecef;--n-sti:#212529;--n-sts:#5a6168;--n-sth:#0b6a5e;--n-sh:#adb5bd') + V('ss-series', '--n-pt:linear-gradient(90deg,#17171d,#26262f);--n-line:#ff4757;--n-chip:#0c0c0f;--n-chipt:#ff8d97;--n-st:linear-gradient(#5a1f2a,#141419);--n-sth:#ff8d97;--n-sh:#e5303f') + V('ss-night', '--n-pt:linear-gradient(90deg,#122a8c,#2242c4);--n-line:#7fdcff;--n-chip:#060b2e;--n-chipt:#7fdcff;--n-st:linear-gradient(#2f55e0,#0c1653);--n-sts:#d3defc;--n-sth:#7fdcff;--n-sh:#5f86ff') + V('ss-wave', '--n-pt:linear-gradient(90deg,#1b1745,#3a2460);--n-line:#a98cff;--n-chip:#0d0a20;--n-chipt:#bba5ff;--n-st:linear-gradient(#4b3a80,#130f2a);--n-sts:#ded6fb;--n-sth:#bba5ff;--n-sh:#8a6cf0') + `
.ss.k-fun:not(.one) :is(.zq-t,.zq-c,.zq-r){flex:var(--f) 1 calc(var(--f)*1px)}.ss.k-fun:not(.one) .zq-t.fn-row{flex:1 1 0}.ss.k-fun .ss-g:has(.fn-row){gap:12px}.ss.k-fun:not(.one) .zq-c>.zq-t{flex:var(--dh) 1 0}
.ss.k-fun .zq-t{background:var(--g-bg);border:0;border-radius:var(--g-r);padding:0}.ss.ss-now.k-fun .zq-t{border:1px solid var(--y-ln)}.ss.ss-gd.k-fun .zq-t{background:#241635}.ss.ss-air.k-fun .zq-t{border-radius:4px}.ss.ss-sn.k-fun .zq-t{box-shadow:0 2px 7px #5a431f2e}.ss.k-fun .zq-t.fn-st,.ss.ss-gd.k-fun .zq-t.fn-st{background:var(--n-st);color:var(--n-sti)}.ss.k-fun .zq-t.fn-board{background:var(--n-pt)}
.ss.k-fun .fn-hh{flex:none;height:60px;display:flex;align-items:center;gap:16px}.ss.k-fun .fn-hh h1{font-size:40px;font-weight:850;letter-spacing:-.045em;line-height:1.1;white-space:nowrap}.ss.k-fun .fn-hh h1 em{color:var(--g-hott)}.ss.k-fun .fn-hh p{flex:1;min-width:0;font-size:17px;line-height:1.3;color:var(--y-sub);text-wrap:balance}
.ss.k-fun .fn-seg,.fn-hh .aw-seg{flex:none;display:flex;border:1.5px solid var(--y-ln);border-radius:9px;overflow:hidden;background:var(--y-bg)}
#view-review .ss.k-fun :is(.fn-seg button,.aw-seg button,button.fn-re){font:700 17px/1 YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",sans-serif;color:var(--y-sub);background:none;border:0;border-radius:0;box-shadow:none;height:40px;min-height:0;padding:0 17px;margin:0;cursor:pointer;white-space:nowrap}
#view-review .ss.k-fun :is(.fn-seg,.aw-seg) button:hover{color:var(--y-ink)}#view-review .ss.k-fun :is(.fn-seg,.aw-seg) button[aria-pressed=true]{background:var(--y-ink);color:var(--y-bg)}#view-review .ss.k-fun button.fn-re{color:var(--g-hott);padding:0 6px;text-decoration:underline;text-underline-offset:4px}
.ss.k-fun :is(.fn-seg button,.aw-seg button,.fn-re):focus-visible{outline:3px solid var(--g-hot);outline-offset:-3px}
.ss.k-fun .fn-cd{--m0:#fff0b8;--m1:#d9a63c;--m2:#8a5d15;--m3:#f3d27a;position:relative;display:block;width:calc(var(--f)*172);height:calc(var(--f)*213);line-height:1;color:#fff;text-align:center;filter:drop-shadow(0 4px 6px #0007)}.ss.k-fun .fn-cd.m-s{--m0:#fff;--m1:#b9bec6;--m2:#666c76;--m3:#e9edf2}.ss.k-fun .fn-cd.m-b{--m0:#ffd9bb;--m1:#b97545;--m2:#6b3a1b;--m3:#e8ab7f}.ss.k-fun .fn-cd.m-i{--m0:#c3c8ce;--m1:#7a8087;--m2:#3d4248;--m3:#b7bdc6}
.ss.k-fun .fn-cd::before,.ss.k-fun .fn-cd::after{content:"";position:absolute;inset:0;z-index:0;clip-path:polygon(10% 0,90% 0,100% 7%,100% 90%,50% 100%,0 90%,0 7%);background:linear-gradient(155deg,var(--m0),var(--m1) 22%,var(--m2) 46%,var(--m3) 64%,var(--m1) 80%,var(--m2))}.ss.k-fun .fn-cd::after{inset:calc(var(--f)*7);background:radial-gradient(circle at 66% 26%,color-mix(in srgb,var(--m1) 60%,#0000),#0000 56%),linear-gradient(#2b241a,#0d0b08)}
.ss.k-fun .fn-cd>*{position:absolute;z-index:1}.ss.k-fun .fn-cd>b{left:calc(var(--f)*13);top:calc(var(--f)*19);width:calc(var(--f)*62);z-index:2;font-weight:900;letter-spacing:-.05em;color:var(--m3);text-shadow:0 1px 4px #000,0 0 3px #000}.ss.k-fun .fn-cd>em{left:calc(var(--f)*13);top:calc(var(--f)*68);width:calc(var(--f)*62);z-index:2;font-size:calc(var(--f)*25);font-weight:850;color:var(--m3);text-shadow:0 1px 4px #000,0 0 3px #000}
.ss.k-fun .fn-im{right:calc(var(--f)*8);top:calc(var(--f)*15);width:calc(var(--f)*126);height:calc(var(--f)*134);overflow:hidden;-webkit-mask:linear-gradient(#000 82%,#0000),linear-gradient(90deg,#0000 8%,#000 40%);-webkit-mask-composite:source-in;mask:linear-gradient(#000 82%,#0000) intersect,linear-gradient(90deg,#0000 8%,#000 40%)}.ss.k-fun .fn-im img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0}.ss.k-fun .fn-im u{position:absolute;inset:0;display:grid;place-items:center;text-decoration:none;font-size:calc(var(--f)*70);font-weight:900;color:#ffffff24}.ss.k-fun .fn-im:has(img) u{opacity:.01}
.ss.k-fun .fn-cd>strong{left:0;right:0;top:calc(var(--f)*150);height:calc(var(--f)*40);line-height:calc(var(--f)*40);font-weight:850;letter-spacing:-.03em;white-space:nowrap}
#view-review .ss.k-fun button.fn-m{all:unset;box-sizing:border-box;display:block;flex:none;cursor:pointer;touch-action:none}#view-review .ss.k-fun button.fn-m:focus-visible{outline:3px solid var(--n-line);outline-offset:3px;border-radius:6px}
.ss.k-fun .fn-pt{position:relative;height:100%}.ss.k-fun .fn-pt>svg{position:absolute;inset:0;width:100%;height:100%}.ss.k-fun .fn-lawn{fill:none;stroke:var(--n-ln);stroke-opacity:.17;stroke-width:2.5}.ss.k-fun .fn-ln{fill:none;stroke:var(--n-line);stroke-linecap:round}
#view-review .ss.k-fun .fn-pt button.fn-m{position:absolute;translate:-50% -50%;transition:opacity .2s,scale .2s}.ss.k-fun .fn-pt .fn-m:hover{scale:1.05;z-index:3}.ss.k-fun .fn-pt .fn-m.on{scale:1.1;z-index:3}.ss.k-fun .fn-pt .fn-m.dim{opacity:.38}
.ss.k-fun .fn-n{position:absolute;z-index:4;translate:-50% -50%;width:46u;height:46u;display:grid;place-items:center;border-radius:50%;background:var(--n-chip);color:var(--n-chipt);border:2.500u solid var(--n-line);font-size:26u;font-weight:900;pointer-events:none}
.ss.k-fun .fn-top{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10u}.ss.k-fun .fn-top>b{font-size:78u;font-weight:900;line-height:1.05;letter-spacing:-.04em;color:var(--n-sth)}.ss.k-fun .fn-top p{color:var(--n-sts);white-space:nowrap;line-height:1.35}.ss.k-fun .fn-two{display:flex;flex:none}.ss.k-fun .fn-top .fn-two{gap:12u}.ss.k-fun .fn-li .fn-two>span+span{margin-left:-14u}.ss.k-fun .fn-two>span{border-radius:50%;line-height:0}
.ss.k-fun .fn-li{height:100%;display:flex;flex-direction:column;padding:0 24u}.ss.k-fun .fn-li li{flex:1;max-height:33.400%;display:flex;align-items:center;gap:16u;border-top:1.500px solid var(--y-ln)}.ss.k-fun .fn-li li:first-child{border:0}.ss.k-fun .fn-li p{flex:1;min-width:0;line-height:1.35;font-weight:650;white-space:nowrap}.ss.k-fun .fn-li b{font-size:36u;font-weight:900;color:var(--g-hott)}
.ss.k-fun .fn-tr{height:100%;display:flex;align-items:stretch}.ss.k-fun .fn-tk{flex:none;width:112u;display:grid;place-items:center;font-size:96u;font-weight:900;color:#241703;background:linear-gradient(165deg,#f3d485,#b98a32)}.ss.k-fun .fn-tr.m-s .fn-tk{color:#15181c;background:linear-gradient(165deg,#e8ebef,#8f98a3)}.ss.k-fun .fn-tr.m-b .fn-tk{color:#1f0f05;background:linear-gradient(165deg,#d99a6c,#8a4d28)}.ss.k-fun .fn-tr.m-i .fn-tk{color:#fff;background:linear-gradient(165deg,#6d7480,#3b404a)}
.ss.k-fun .fn-tl{flex:1;min-width:0;display:flex;align-items:center;padding:0 16u}.ss.k-fun .fn-tw{flex:none;width:330u;padding-right:20u;display:flex;flex-direction:column;justify-content:center;gap:4u}.ss.k-fun .fn-tw b{font-weight:800;letter-spacing:-.03em;white-space:nowrap;line-height:1.3}.ss.k-fun .fn-tw p{color:var(--y-sub);white-space:nowrap;line-height:1.35}.ss.k-fun .fn-st .fn-tw p{color:var(--n-sts)}
.ss.k-fun .fn-tl .fn-m{transition:scale .15s}.ss.k-fun .fn-tl .fn-m:hover{scale:1.05;position:relative;z-index:2}#view-review .ss.k-fun .fn-tl button.fn-m{cursor:grab}#view-review .ss.k-fun .fn-tl button.fn-m.go{cursor:grabbing;position:relative;z-index:9;scale:1.08;transition:none}.ss.k-fun .fn-row:has(.go){overflow:visible;container-type:normal;z-index:9}.ss.k-fun .fn-tr.at{box-shadow:inset 0 0 0 4px var(--g-hot);border-radius:var(--g-r)}
.ss.k-fun .fn-stage{position:relative}.ss.k-fun .fn-stage::before{content:"";position:absolute;left:0;right:0;bottom:0;height:5%;background:var(--n-sh)}.ss.k-fun .fn-mg{height:100%;display:grid;place-items:center;position:relative}.ss.k-fun .fn-mg::before{content:"";position:absolute;inset:0;background:radial-gradient(closest-side,#ffffff2e,#0000)}
.ss.k-fun :is(.fn-big,.fn-sm){width:var(--w);height:var(--h);font:inherit}.ss.k-fun .fn-big::after{inset:9u}.ss.k-fun .fn-big>*{width:auto!important}.ss.k-fun .fn-big .fn-nm{left:8%;right:8%;border-block:2px solid var(--m1);display:grid;gap:3u;justify-items:center;white-space:nowrap}.ss.k-fun .fn-nm strong{font-weight:900;line-height:1.2}.ss.k-fun .fn-nm span{font-weight:700;line-height:1.3}
.ss.k-fun .fn-six{left:8%;right:8%;display:flex;flex-wrap:wrap;justify-content:center}.ss.k-fun .fn-six>div{width:33.300%}.ss.k-fun .fn-six b{display:block;font-weight:900;line-height:1.05}.ss.k-fun .fn-six span{color:#d8d0c2;line-height:1.3}.ss.k-fun .fn-big>p{left:0;right:0;font-weight:750;color:var(--m3);line-height:1.3}
.ss.k-fun .fn-sc{height:100%;display:flex;flex-direction:column;justify-content:center;padding:10u 30u}.ss.k-fun .fn-sc li{height:var(--rh);display:flex;align-items:center;border-top:1.500px solid var(--y-ln)}.ss.k-fun .fn-sc li:first-child{border:0}.ss.k-fun .fn-sc span{width:96u;font-size:25u;color:var(--y-sub)}.ss.k-fun .fn-sc b{width:98u;font-size:42u;font-weight:900;letter-spacing:-.04em}.ss.k-fun .fn-sc i{width:190u;height:12u;border-radius:6u;background:var(--y-ln);overflow:hidden;margin-right:34u}.ss.k-fun .fn-sc u{display:block;height:100%;border-radius:6u;background:var(--y-sub)}.ss.k-fun .fn-sc p{flex:1;white-space:nowrap;line-height:1.3}.ss.k-fun .fn-sc .hi b{color:var(--g-hott)}.ss.k-fun .fn-sc .hi u{background:var(--g-hot)}
.ss.k-fun .fn-sf{height:100%;position:relative;display:flex;align-items:flex-end;gap:28u;padding:0 28u}.ss.k-fun .fn-sf::before{content:"";position:absolute;left:0;right:0;bottom:16u;height:20u;background:var(--n-sh)}.ss.k-fun .fn-sf>div{display:flex;gap:16u;padding-bottom:26u;position:relative}.ss.k-fun .fn-sf>p{align-self:center;padding-bottom:20u;font-size:21u;line-height:1.45;color:var(--n-sts)}.ss.k-fun .fn-sf>p b{display:block;font-size:26u;font-weight:800;color:var(--n-sti)}
#view-review .ss.k-fun button.fn-sm{border:0;background:none;padding:0;min-height:0;box-shadow:none;cursor:pointer;transition:translate .15s}#view-review .ss.k-fun button.fn-sm:hover{translate:0 -5px}#view-review .ss.k-fun button.fn-sm:focus-visible{outline:3px solid var(--n-sth);outline-offset:3px}
.ss.k-fun .fn-sm{--f:calc(.68*var(--u))}.ss.k-fun .fn-sm>*{left:0!important;right:0;width:auto!important}.ss.k-fun .fn-sm>b{top:20u;font-size:50u}.ss.k-fun .fn-sm>span{top:74u;font-size:19u}.ss.k-fun .fn-sm>em{top:102u;font-size:19u}
.ss.ss-sn.k-fun :is(.fn-hh h1,.fn-tw b,.fn-sf>p b,.fn-top>b,.fn-li b,.fn-sc b){font-family:SnPen,YgLatin,"Malgun Gothic",sans-serif;letter-spacing:-.01em;font-weight:500}.ss.ss-sn.k-fun .fn-hh h1{color:#1d3fae;font-size:50px}.ss.ss-sn.k-fun :is(.fn-tw b,.fn-sf>p b){zoom:1.25;line-height:1.1}
.fn-bk{background:none!important;padding:14px 40px 0!important;display:flex;justify-content:flex-end;max-width:1600px!important}
.ss.k-fun.one .fn-hh{height:auto;flex:1 0 100%;flex-wrap:wrap}.ss.k-fun.one .fn-hh h1{flex:1 0 100%;white-space:normal}.ss.k-fun.one .fn-hh p{flex:1 0 100%}.ss.k-fun.one :is(.fn-seg,.aw-seg){flex:1 0 100%}#view-review .ss.k-fun.one :is(.fn-seg,.aw-seg) button{flex:1}.ss.k-fun.one .zq-t{height:auto;aspect-ratio:var(--ar,auto);height:calc(var(--dh)*1px)}
@media(prefers-reduced-motion:reduce){.ss.k-fun *{transition:none!important}}`.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))');
})();
