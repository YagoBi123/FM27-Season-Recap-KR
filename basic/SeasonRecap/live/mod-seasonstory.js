/* season-story-v1 (jacob 12-28 "스토리로보기 … 단추하나", "ㅇㅇ ㄱㄱ만들어바"): the season as ten upright cards, one thing on each, from a button on the recap in every look.
   build() writes what each card says as plain data, so FM draws the same cards wide from it (RecapStory.cs). A card whose figures are missing is left out.
   The man of the season stays hidden until the quiz before him. Loaded on the first press; nothing of it runs while it is closed. No chances or odds here. */
(function () {
  'use strict';
  window.YG.mods.seasonstory = function (H) {
    const K = H.sum, { E, ok, sum, sn, em, fit, jo, num, wdl, short } = K, state = H.state, T = window.YG.mods.seasonturn(H, {}), W = 540, HH = 960;
    const same = (a, b) => K.cleanName(a || '') === K.cleanName(b || ''), pid = p => /^\d+$/.test(String(p?.id ?? '')) ? +p.id : 0, day = d => +String(d).slice(5, 7) + '월 ' + +String(d).slice(8, 10) + '일';

    // ── colours: the club's own, dark enough for white letters; gold beside it, or the club's colour itself where that is a light one
    const rgb = h => { const m = /^#?([\da-f]{6})$/i.exec(String(h || '').trim()); return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : null; }, hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    const lum = c => { const f = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
    function paint(S) {
      const INK = [18, 19, 22], GOLD = [255, 181, 46], c = rgb(S.color) || [32, 48, 84], l = lum(c), gray = Math.max(...c) - Math.min(...c) < 34; let m = c, a = GOLD;
      if (l > .36) { m = [27, 30, 37]; a = gray ? GOLD : c; } else { while (lum(m) > .13) m = mix(m, [0, 0, 0], .1); if (lum(m) < .008 || gray) m = mix([30, 33, 41], m, .3); }
      return { m: hex(m), a: hex(a), a2: hex(mix(a, [0, 0, 0], .13)), dk: hex(mix(m, [0, 0, 0], .58)), k: hex(INK) };
    }

    // ── what the cards say
    const TITLE = { home: '시즌 결과', table: '순위·대회', turn: '시즌을 바꾼 경기', players: '선수 기록', market: '이적·재정', club: '팬·구단·신문', say: '올해의 한마디', honours: '수상·기록' };
    const club = (c, name) => { const t = c.T.find(t => t.team === name) || c.T.find(t => same(t.team, name)) || {}; return { n: name, c: +t.logo > 0 ? +t.logo : 0 }; };
    function chosen(S) {
      const match = window.YG.storyPick?.(S);
      if (!match) return;
      const { p, goals } = match;
      const own = goals.filter(e => e.home != null && !!e.home === p.h);
      const names = own.length <= p.gf ? own.filter(e => e.who && !e.og && e.k !== 'og').map(e => e.who) : [];
      const scorers = [...new Set(names)].map(n => {
        const count = names.filter(x => x === n).length;
        return n + (count > 1 ? ' ' + count + '골' : '');
      }).join(' · ');
      return { o:p.o, sc:p.gf+'-'+p.ga, w:p.w, scorers, line:typeof p.line==='string'?p.line.slice(0,60):'' };
    }
    // FM can request its own story while a longer web story is still playing or
    // being saved. Keep the season for the scarf with that deck, off the wire.
    const mineSeason = new WeakMap();
    function build(S, web = false) {
      const c = K.read(S, 'table', null, 0), L = [], add = (k, go, o) => L.push({ k, go, ...o }), n = c.T.length, me = c.me, f = c.fate, Z = K.zones(c), z = Z && c.pos ? Z[c.pos - 1] : null;
      const po = (S.cupRuns || []).find(x => x && /플레이오프|play-?off/i.test(x.name || ''));
      // 1 how it was seen before the season, or what it became
      const T1 = f ? [f.word === '챔피언' ? '챔피언' : f.word, ''] : c.pred && c.pred > c.pos ? [c.pred + '위라던', '우리 팀'] : c.pred && c.pred === c.pos ? ['예상 그대로', c.pos + '위'] : [c.season, '우리 시즌'];
      add('cover', '', { t: T1.filter(Boolean), s: f ? f.say.slice(0, 2) : c.pred && c.pred >= c.pos ? ['언론은 ' + (n ? n + '팀 가운데 ' : '') + c.pred + '위로 봤어요.'] : [c.div ? c.div + ', ' + c.n + '경기' : c.n + '경기'], f: f ? f.k : '' });
      // 2 where it ended
      if (c.pos && ok(me.points)) {
        const end = f ? { champ: '리그 우승', up: '승격', down: '강등' }[f.k] : z === 3 ? po && po.status === 'out' ? '승격 플레이오프에서 멈췄어요' : '승격 플레이오프 진출' : z === 2 ? '유럽 대회 진출' : c.tag || wdl({ w: me.won, d: me.drawn, l: me.lost });
        add('place', 'table', { pos: c.pos, s: ['승점 ' + me.points + '점', end], V: c.V || [], lo: c.V && c.lo !== c.pos ? [c.loAt, c.lo] : null, rec: [[me.won, '승'], [me.drawn, '무'], [me.lost, '패']] });
      }
      // 3 the best month
      const b = c.best; if (b && b.p > 5 && c.months.length > 4) add('month', 'home', { t: [b.m + '월에만', b.p + '점'], s: '가장 많이 벌어들인 달, ' + wdl({ w: b.L.filter(g => g.r === 'W').length, d: b.L.filter(g => g.r === 'D').length, l: b.L.filter(g => g.r === 'L').length }), L: b.L.slice(-8).map(g => ({ ...club(c, g.o), s: g.gf + '-' + g.ga, r: g.r })), m: b.m, p: b.p });
      // 4 the match that turned it
      const Q = T.three(S); if (Q) {
        const q = Q.slice().sort((x, y) => y.s - x.s)[0], g = q.g, m = /^(\S+분) (.+) (?:결승골|동점골)$/.exec(q.why), w = q.why.split(' '), h = Math.ceil(w.length / 2), sh = H.deeper.shotOf(g);
        add('turn', 'turn', { o: club(c, g.o), sc: g.gf + '-' + g.ga, t: m ? [m[1], m[2]] : w.length > 1 ? [w.slice(0, h).join(' '), w.slice(h).join(' ')] : [q.why], w: day(g.d), ask: (g.r === 'L' ? jo(g.o, '을', '를') + ' 이겼' : g.o + '에 졌') + (q.if.q === c.pos ? '어도' : '다면'), q: q.if.q, say: q.if.say || (q.if.q === c.pos ? '순위는 그대로' : ''), up: q.if.q < c.pos ? 1 : 0, ph: sh });
      }
      // 5 the goals, a dot each
      const comps = (S.records?.comps || []).filter(x => x && !x.sep && !/친선/.test(x.name || '')), made = sum(c.sq, p => p.goals), all = comps.length && comps.every(x => ok(x.gf)) ? sum(comps, x => x.gf) : 0, G = c.goals, tot = Math.max(all, made), gr = 1 + c.T.filter(t => t.gf > (c.us?.gf ?? 1e9)).length;
      if (G.length > 3 && tot > 9) { const P = G.slice(0, 3), o = tot - sum(P, p => p.goals), men = G.length - 3; add('goals', 'players', { n: tot, s: c.us && gr < 6 && n > 9 && tot > c.us.gf ? '모든 대회 골. 리그 ' + c.us.gf + '골은 ' + gr + '위예요' : c.us && gr === 1 && n > 5 ? '리그에서 가장 많이 넣은 팀이에요' : c.us && gr < 6 && n > 9 ? '리그 득점 ' + gr + '위 팀이에요' : '모든 대회를 합친 골이에요', P: P.map(p => ({ n: sn(p), g: p.goals })), rest: o > 0 ? '나머지 ' + men + '명이 ' + o + '골' : '', x: all > made ? 1 : 0 }); if (all > made && o > 0) L[L.length - 1].rest = '다른 선수들이 ' + o + '골'; }
      // 6 the best of the men who came
      const low = Math.max(3, Math.round(c.n * .3)), men = c.money.arr.map(a => ({ a, p: c.who(a.player) })).filter(x => x.p && x.p.apps >= low && x.p.rating > 0).sort((x, y) => (y.p === c.mvp ? -1 : 0) - (x.p === c.mvp ? -1 : 0) || y.p.rating - x.p.rating), s1 = men[0];
      if (s1) { const { a, p } = s1, every = p.apps >= c.n && c.n > 20 && p.starts >= c.n, cs = p.keeper && every && c.cs ? c.cs : 0, pos = H.posKo(p.pos), po1 = pos && pos !== '—' ? pos + ' ' : '', how = a.loan ? '임대로' : a.amount > 0 ? '' : '공짜로', fee = c.money.fee(a);
        const N = [[p.apps, '경기'], cs ? [cs, '리그 무실점'] : p.goals > 0 && (p.goals >= (p.assists || 0)) ? [p.goals, '골'] : p.assists > 0 ? [p.assists, '도움'] : null, [(+p.rating).toFixed(2), '평점']].filter(Boolean);
        add('sign', 'market', { t: how ? [how + ' 와서', every ? '전 경기' : p.apps + '경기'] : ['올해 가장', '잘한 영입'], s: (how === '공짜로' ? '이적료 없이 온 ' : a.loan ? (a.club ? a.club + '에서 빌려 온 ' : '빌려 온 ') : fee ? jo(String(fee), '으로', '로').replace(/M으로$/, 'M으로') + ' 데려온 ' : '올해 온 ') + po1 + sn(p), n: sn(p), id: pid(p), N }); }
      // 7 the fans
      const F = T.lines(S), kl = F.L.length > 2 ? [F.on].concat(F.L.filter(q => q !== F.on)).slice(0, 3).map(q => ({ x: q.x, n: q.n, m: q.o.o + '전 ' + q.o.gf + '-' + q.o.ga })) : [];
      if (kl.length) add('fans', 'say', { t: ['팬들이 남긴', '올해의 한마디'], L: kl }); else if (c.fan.post.length > 1) add('fans', 'club', { t: ['시즌이 끝나고', '팬들이 한 말'], L: c.fan.post.map(x => ({ x, n: '', m: '' })) });
      // 8, 9 who was the best, asked first
      const M = c.mvp; if (M && M.apps > 0) {
        const say = p => p === c.goal && p.goals > 2 ? p.goals + '골, 팀에서 가장 많이' : p === c.help && p.assists > 2 ? p.assists + '도움, 팀에서 가장 많이' : p.keeper && c.cs && p.starts >= c.n * .8 ? '골문을 지킨 ' + p.apps + '경기' : p.goals > 4 ? p.goals + '골, ' + p.apps + '경기' : p.assists > 4 ? p.assists + '도움, ' + p.apps + '경기' : p.apps + '경기에 나온 선수';
        const O = [c.goal, c.help, ...c.rated].filter((p, i, Z) => p && p !== M && !same(p.name, M.name) && Z.indexOf(p) === i && p.apps >= c.min).slice(0, 2), h = [...String(c.season + M.name)].reduce((v, x) => (v * 31 + x.charCodeAt(0)) % 9973, 7) % 3;
        if (O.length === 2) { const P = O.slice(); P.splice(h, 0, M); add('quiz', '', { t: ['올해의', '선수는?'], P: P.map(p => ({ n: sn(p), id: pid(p), h: say(p) })), a: h }); }
        const big = M.goals > 4 ? M.goals : M.assists > 4 ? M.assists : M.apps; add('mvp', 'honours', { n: sn(M), id: pid(M), big, N: [[M.apps, '경기'], M.goals > 0 ? [M.goals, '골'] : null, M.assists > 0 ? [M.assists, '도움'] : null, M.rating > 0 ? [(+M.rating).toFixed(2), '평점'] : null].filter(Boolean) });
      }
      if (web) {
        const history=window.YG.mods.realhist?.story(S);
        if(history) add('realhist','table',{body:history});
        const routes=window.YG.mods.goalart?.story(S);
        if(routes) add('goalart','players',{body:routes});
        const clock=window.YG.mods.onematch?.story(S);
        if(clock) add('onematch','table',{body:clock});
      }
      // 10 the season on one card
      add('end', '', { T: [[c.pos + '위', c.pred ? '예상 ' + c.pred + '위' : n + '팀 가운데'], [me.points + '점', wdl({ w: me.won, d: me.drawn, l: me.lost })], c.us ? [c.us.gf + '골', '리그 득점 ' + gr + '위'] : null, b ? [b.m + '월', b.p + '점, 최고의 달'] : null].filter(Boolean), mvp: M && M.apps > 0 ? { n: sn(M), id: pid(M) } : null });
      const mine = chosen(S);
      if (mine) add('mine', '', mine);
      const V = { club: c.club, season: c.season, crest: +c.us?.logo > 0 ? +c.us.logo : 0, own: S.hasCrest && S.club === state.data?.club ? 1 : 0, col: paint(S), cards: L };
      if (mine) mineSeason.set(V, S);
      return V;
    }

    // ── one card as html, 540 wide and 960 high
    const crest = (V, id, h, cls = '') => { const u = id === 'me' ? V.own ? '/img/crest?v=' + encodeURIComponent(V.club) : V.crest ? '/img/club/' + V.crest : '' : id ? '/img/club/' + id : ''; return '<span class="sy-c ' + cls + '" style="width:' + h + 'px;height:' + h + 'px">' + (u ? '<img src="' + E(u) + '" alt="" decoding="async" onerror="this.remove()">' : '') + '</span>'; };
    const face = (id, n, cls) => '<span class="sy-f ' + cls + '"><i>' + E(String(n).slice(0, 1)) + '</i>' + (id ? '<img src="/img/face/' + id + '" alt="" decoding="async" onload="this.previousSibling&&this.previousSibling.remove()" onerror="this.remove()">' : '') + '</span>';
    const big = (L, y, z, d = .2, w = 476) => '<div class="sy-t sy-aup" style="top:' + y + 'px;font-size:' + Math.min(...L.map(t => fit(t, z, w / .97))) + 'px;--d:' + d + 's">' + L.map(E).join('<br>') + '</div>', at = d => 'style="--d:' + d.toFixed(2) + 's"', line = (V, w, h) => { const lo = Math.max(...V), hi = Math.min(...V); return V.map((p, i) => [i / Math.max(1, V.length - 1) * w, lo === hi ? h / 2 : (p - hi) / (lo - hi) * h]); };
    const low = (L, y, z, d = .2) => y + L.length * Math.min(...L.map(t => fit(t, z, 490))) * 1.02;   // where such a title ends
    const actions = o => (o.live ? '<div class="sy-x"><button type="button" class="sy-aup a" data-sy="save" style="--d:1.1s">' + o.n + '장 모두 이미지로 저장</button><button type="button" class="sy-aup" data-sy="close" style="--d:1.2s">방마다 자세히 보기</button></div>' : '');
    const DRAW = {
      mine(k,V,o) {
        const [y,m,d] = k.w.split('-'), title = '내가 고른 한 경기';
        return '<div class="sy-ticket"><div class="sy-notch">★</div><h2>'+title+'</h2><time>'+y+'년 '+ +m+'월 '+ +d+'일</time>'+
          '<strong>'+E(k.sc.replace('-', ' – '))+'</strong><div class="sy-rival" style="font-size:'+fit(k.o,40,434)+'px">'+E(k.o)+'전</div>'+
          (k.scorers ? '<div class="sy-by" style="font-size:'+Math.max(16,fit(k.scorers,22,422))+'px">'+E(k.scorers)+'</div>' : '')+
          '</div><div class="sy-own" dir="auto"></div>'+actions(o);
      },
      realhist: k=>k.body,
      goalart: k=>k.body,
      onematch: k=>k.body,
      cover: (k, V) => '<div class="sy-bg sy-azoom"' + H.pic(k.f ? 'fate-' + k.f : 'story-cover') + '></div><div class="sy-tint"></div><div class="sy-sh"></div>' + big(k.t, 104, k.t.length > 1 ? 112 : 150, .35) + '<div class="sy-s sy-aup" style="top:' + (low(k.t, 104, k.t.length > 1 ? 112 : 150) + 24) + 'px;font-size:28px;--d:.8s">' + k.s.map(E).join('<br>') + '</div>' + (k.f === 'champ' ? '' : ''),
      place(k) {
        const P = k.V.length > 4 ? line(k.V, 466, 150) : null, n = P && P.length - 1, lo = P && k.lo && P[k.lo[0]] ? k.lo : null, lx = lo && Math.min(370, Math.max(0, P[lo[0]][0] - 14));
        return '<div class="sy-t sy-apop" style="top:120px;font-size:' + (k.pos > 9 ? 320 : 400) + 'px;letter-spacing:-.07em;line-height:' + (k.pos > 9 ? 1.19 : .95) + ';--d:.2s;color:var(--a)">' + k.pos + '<span style="font-size:150px;letter-spacing:-.04em;color:#fff">위</span></div><div class="sy-s sy-aup" style="top:516px;font-size:' + fit(k.s.join(', '), 32, 440) + 'px;font-weight:750;--d:.6s">' + E(k.s.join(', ')) + '</div>' + (P ? '<svg style="left:34px;top:' + (lo ? 620 : 640) + 'px" width="466" height="190"><path pathLength="1" d="M' + P.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + '" class="dr"/>' + (lo ? '<g class="sy-afd" ' + at(1) + '><circle cx="' + P[lo[0]][0].toFixed(1) + '" cy="' + P[lo[0]][1].toFixed(1) + '" r="9" fill="#fff"/><text x="' + lx.toFixed(0) + '" y="188" fill="#fff" font-size="23" font-weight="700">' + (lo[0] + 1) + '라운드 ' + lo[1] + '위</text></g>' : '') + '<g class="sy-afd" ' + at(2.1) + '><circle cx="466" cy="' + P[n][1].toFixed(1) + '" r="12" fill="var(--a)"/><text x="466" y="' + (P[n][1] - 24).toFixed(0) + '" fill="var(--a)" font-size="26" font-weight="800" text-anchor="end">마지막 ' + k.pos + '위</text></g></svg>' : '<div class="sy-n sy-aup" style="top:640px;--d:.9s">' + k.rec.map(x => '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>').join('') + '</div>');
      },
      month: k => '<div class="ink">' + big(k.t, 112, 108) + '<div class="sy-s sy-aup" style="top:350px;font-size:26px;--d:.5s">' + E(k.s) + '</div><div style="position:absolute;left:28px;right:28px;top:' + (k.L.length > 6 ? 404 : 424) + 'px">' + k.L.map((g, i) => '<div class="sy-row sy-alf' + (g.r === 'L' ? ' sy-no' : '') + '" style="--d:' + (.7 + i * .12).toFixed(2) + 's;height:' + (k.L.length > 6 ? 52 : 62) + 'px">' + crest(null, g.c, k.L.length > 6 ? 34 : 40) + '<span style="font-size:' + fit(g.n, 27, 320) + 'px">' + E(g.n) + '</span><b>' + g.s + '</b></div>').join('') + '</div></div>',
      turn: (k, V) => (k.ph ? '<img class="sy-bg sy-azoom" src="' + E(k.ph) + '" alt="" style="object-fit:cover">' : '<div class="sy-bg sy-azoom"' + H.pic('story-net') + '></div>') + '<div class="sy-sh deep"></div><div class="sy-vs sy-aup" style="--d:.2s">' + crest(V, 'me', 74) + '<b>' + k.sc + '</b>' + crest(V, k.o.c, 74) + '<small>' + E(k.w) + '</small></div>' + '<div class="sy-lo">' + '<div class="sy-t sy-aup" style="position:static;font-size:' + Math.min(...k.t.map(t => fit(t, 92, 480))) + 'px;--d:.5s">' + k.t.map(E).join('<br>') + '</div><div class="sy-if sy-aup" style="--d:1.5s"><p>' + E(k.ask) + '</p><b style="font-size:' + fit(k.q + '위' + (k.say ? ', ' + k.say : ''), 44, 420) + 'px"><em class="' + (k.up ? 'w' : '') + '">' + k.q + '위</em>' + (k.say ? ', ' + E(k.say) : '') + '</b></div></div>',
      goals(k) {
        const n = Math.min(150, k.n), cols = n > 100 ? 13 : n > 80 ? 11 : 10, w = 480 / cols, d = Math.floor(w * .8), rows = Math.ceil(n / cols), rh = Math.min(w * .94, 340 / rows), P = k.P, b = [P[0].g, P[0].g + P[1].g, P[0].g + P[1].g + P[2].g], fs = fit(P.map(p => p.n + ' ' + p.g).join('   '), 25, 470);
        return '<div class="sy-t sy-apop" style="top:104px;font-size:' + (k.n > 99 ? 190 : 210) + 'px">' + k.n + '<span style="font-size:96px">골</span></div><div class="sy-s sy-aup" style="top:322px;font-size:27px;--d:.4s">' + E(k.s) + '</div><div class="sy-d" style="grid-template-columns:repeat(' + cols + ',1fr);grid-auto-rows:' + rh.toFixed(1) + 'px;--ds:' + Math.min(d, rh * .86).toFixed(1) + 'px">' + Array.from({ length: n }, (_, i) => '<i class="sy-apop ' + (i < b[0] ? 'x' : i < b[1] ? 'y' : i < b[2] ? 'z' : '') + '" ' + at(.5 + i * 1.4 / n) + '></i>').join('') + '</div><div class="sy-k sy-afd" style="--d:2.1s"><p style="font-size:' + (fs < 20 ? 21 : fs) + 'px' + (fs < 20 ? ';white-space:normal' : '') + '"><b class="x">' + E(P[0].n) + ' ' + P[0].g + '</b><b class="y">' + E(P[1].n) + ' ' + P[1].g + '</b><b>' + E(P[2].n) + ' ' + P[2].g + '</b></p>' + (k.rest ? '<p class="r">' + E(k.rest) + '</p>' : '') + '</div>';
      },
      sign: k => big(k.t, 112, 96) + '<div class="sy-s sy-aup" style="top:326px;font-size:' + fit(k.s, 27, 440) + 'px;--d:.5s">' + E(k.s) + '</div>' + face(k.id, k.n, 'l sy-aup') + '<div class="sy-ft"></div><div class="sy-n sy-aup" style="top:716px;--d:.8s">' + k.N.map(x => '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>').join('') + '</div>',
      fans: k => '<div class="sy-bg sy-azoom"' + H.pic('story-stand') + '></div><div class="sy-sh deep"></div>' + big(k.t, 112, 80) + '<div class="sy-b">' + k.L.map((q, i) => '<div class="sy-apop' + (i % 2 ? ' sy-r' : '') + '" ' + at(.6 + i * .6) + '><b style="font-size:' + Math.max(23, fit(q.x, 31, 400)) + 'px">' + E(q.x) + '</b>' + (q.n ? '<small>' + E(q.n) + ', ' + E(q.m) + '</small>' : '') + '</div>').join('') + '</div>',
      quiz: (k, V, o) => big(k.t, 116, 88) + '<div class="sy-q' + (o.got != null ? ' done' : '') + '">' + k.P.map((p, i) => '<button type="button" class="sy-aup' + (o.got != null ? i === k.a ? ' sy-yes' : i === o.got ? ' sy-no' : '' : '') + '" data-sy-q="' + i + '" ' + at(.4 + i * .15) + '>' + face(p.id, p.n, 's') + '<span><b style="font-size:' + fit(p.n, 36, 290) + 'px">' + E(p.n) + '</b><small>' + E(p.h) + '</small></span></button>').join('') + '</div>' + (o.live ? '<p class="sy-h sy-afd" style="--d:.9s">' + (o.got == null ? '한 명을 골라 보세요' : o.got === k.a ? '맞혔어요' : '아쉬워요') + '</p>' : ''),
      mvp: k => '<div class="sy-g">' + k.big + '</div>' + face(k.id, k.n, 'xl sy-aup') + '<div class="sy-ft m"></div><div class="sy-t sy-apop" style="top:' + (720 - fit(k.n, 98, 476)) + 'px;font-size:' + fit(k.n, 98, 476) + 'px;text-shadow:0 3px 0 var(--dk);--d:.6s">' + E(k.n) + '</div><div class="sy-n s sy-aup" style="top:752px;--d:1s">' + k.N.map(x => '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>').join('') + '</div>',
      end: (k, V, o) => big([V.club, V.season].filter(Boolean), 104, 62) + '<div class="sy-e">' + k.T.map((x, i) => '<div class="sy-apop c' + i + '" ' + at(.3 + i * .1) + (i % 2 === 0 && i === k.T.length - 1 ? ' data-w' : '') + '><b style="font-size:' + fit(x[0], 70, 184) + 'px">' + E(x[0]) + '</b><span>' + E(x[1]) + '</span></div>').join('') + '</div>' + (k.mvp ? '<div class="sy-m sy-aup" style="--d:.8s;top:' + (262 + Math.ceil(k.T.length / 2) * 190) + 'px">' + face(k.mvp.id, k.mvp.n, 's') + '<span><small>올해의 선수</small><b style="font-size:' + fit(k.mvp.n, 38, 300) + 'px">' + E(k.mvp.n) + '</b></span></div>' : '') + (o.last ? actions(o) : '')
    };
    const LT = { month: 1, mvp: 1 }, go = k => k.go === 'home' ? ['home', ''] : k.go === 'turn' ? ['table', 1] : k.go === 'say' ? ['club', 1] : [k.go, 0];
    function card(V, i, o = {}) {   // o.live = on the screen: bars, the button to the chapter. A saved picture has neither.
      const k = V.cards[i]; let h = ''; try { h = DRAW[k.k](k, V, { ...o, n: V.cards.length, last:i === V.cards.length - 1 }); } catch (e) { console.warn('[story]', k.k, e); }
      const html = '<article class="sy-card sy-' + k.k + (LT[k.k] ? ' lt' : '') + (o.still ? ' still' : '') + '" style="--m:' + V.col.m + ';--a:' + V.col.a + ';--a2:' + V.col.a2 + ';--dk:' + V.col.dk + '">' + h + (o.live ? '<div class="sy-bars">' + V.cards.map((_, j) => '<i><b style="width:' + (j < i ? 100 : 0) + '%"></b></i>').join('') + '</div>' : '') + '<header' + (o.live ? '' : ' style="top:24px"') + '>' + crest(V, 'me', 38) + '<b style="font-size:' + fit(V.club, 20, 280) + 'px">' + E(V.club) + '</b><span>' + E(V.season) + '</span></header>' + (o.live && k.go ? '<button type="button" class="sy-more" data-sy="go"><span>' + TITLE[k.go] + ' 더 보기</span><i>›</i></button>' : '') + (o.live ? '' : '<footer>야고비</footer>') + '</article>';
      if (k.k !== 'mine') return html;
      const box = document.createElement('div');
      box.innerHTML = html;
      box.querySelector('.sy-own').textContent = k.line;
      if (mineSeason.has(V)) window.YG.mods.scarf?.mini?.(mineSeason.get(V), box.firstElementChild);
      return box.firstElementChild;
    }
    function put(el, body) {
      if (typeof body === 'string') el.innerHTML = body;
      else el.replaceChildren(body);
    }
    function story(S, web) {
      try {
        const V = S && H.final(S) && build(S, web);
        return V && V.cards.length > 5 ? V : null;
      } catch (e) { console.warn('[story]', e); return null; }
    }
    const can = S => !!story(S, false);

    // ── the player: one card on the screen, its neighbours dim beside it. Keys and presses turn it; it goes on by itself until the last card
    let on = null;
    function open(S, o = {}) {
      if (on) on.shut();
      const V = story(S, true); if (!V) return false;
      const n = V.cards.length, was = document.activeElement, slow = window.matchMedia('(prefers-reduced-motion:reduce)').matches; let i = 0, got = null, t = 0, last = 0, hold = false, raf = 0, wait = 0;
      const box = document.createElement('div'); box.className = 'sy-ov'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '스토리로 보는 시즌 결산'); box.tabIndex = -1;
      box.innerHTML = '<div class="sy-side"></div><button type="button" class="sy-ar l" data-sy="prev" aria-label="앞 장">‹</button><div class="sy-main"></div><button type="button" class="sy-ar r" data-sy="next" aria-label="다음 장">›</button><div class="sy-side"></div><div class="sy-top"><button type="button" data-sy="hold" aria-pressed="false">멈춤</button><button type="button" data-sy="close" aria-label="스토리 닫기">닫기</button></div><p class="sy-live" aria-live="polite"></p>'; document.body.appendChild(box);
      const side = box.querySelectorAll('.sy-side'), main = box.querySelector('.sy-main'), live = box.querySelector('.sy-live'), size = () => { const z = Math.min((innerHeight - 40) / HH, (innerWidth - 40) / W); box.style.setProperty('--z', z.toFixed(4)); box.classList.toggle('thin', innerWidth < W * z * 2.3); };
      const len = () => ({ cover: 4, place: 5, month: 5, turn: 6, goals: 5.5, sign: 5, fans: 6, quiz: 9, mvp: 5.5 })[V.cards[i].k] || 5;
      const show = () => {
        const k = V.cards[i]; t = 0; clearTimeout(wait); put(main, card(V, i, { live: 1, got: k.k === 'quiz' ? got : null, still: slow }));
        side[0].innerHTML = i ? card(V, i - 1, { still: 1, got: V.cards[i - 1].k === 'quiz' ? got : null }) : ''; const nx = V.cards[i + 1]; put(side[1], nx && !['mvp','end','mine'].includes(nx.k) ? card(V, i + 1, { still: 1 }) : '');   // the answer and the last card, which names him too, are not given away
        box.querySelector('.l').disabled = !i; box.querySelector('.r').disabled = i === n - 1; live.textContent = i + 1 + ' / ' + n + ', ' + (main.querySelector('.sy-t, .sy-ticket h2, .sy-realhist > div > b, .sy-goalart > div > strong')?.innerText || k.n || '').replace(/\n/g, ' ');
      };
      const turn = d => { const j = i + d; if (j < 0 || j >= n) return; if (V.cards[i].k === 'quiz' && d > 0 && got == null) { answer(-1); return; } i = j; show(); };
      const answer = q => { got = q; const b = main.querySelector('.sy-q'); if (b) { b.classList.add('done'); [...b.children].forEach((x, j) => { x.classList.toggle('sy-yes', j === V.cards[i].a); x.classList.toggle('sy-no', j === q && j !== V.cards[i].a); }); const h = main.querySelector('.sy-h'); if (h) h.textContent = q < 0 ? '올해의 선수예요' : q === V.cards[i].a ? '맞혔어요' : '아쉬워요, 정답은 ' + V.cards[i].P[V.cards[i].a].n; } const on1 = () => { if (!on || V.cards[i].k !== 'quiz') return; if (hold) { wait = setTimeout(on1, 300); return; } i++; show(); }; wait = setTimeout(on1, 1500); };
      const tick = now => { raf = requestAnimationFrame(tick); const d = Math.min(.1, (now - last) / 1000); last = now; if (o.stop?.()) { shut(); return; } if (hold || slow || document.hidden || i === n - 1 || V.cards[i].k === 'quiz' && got != null || busy) return; t += d; const b = main.querySelectorAll('.sy-bars b')[i]; if (b) b.style.width = Math.min(100, t / len() * 100).toFixed(1) + '%'; if (t >= len()) turn(1); };
      const still = v => { hold = v; box.classList.toggle('hold', v); const b = box.querySelector('[data-sy=hold]'); b.textContent = v ? '이어 보기' : '멈춤'; b.setAttribute('aria-pressed', v); }; let busy = false;
      const shut = () => { if (!on) return; on = null; cancelAnimationFrame(raf); clearTimeout(wait); removeEventListener('keydown', key, true); removeEventListener('resize', size); box.remove(); document.documentElement.classList.remove('sy-on'); if (was && was.isConnected) was.focus({ preventScroll: true }); if (o.done) o.done(); };
      const key = e => { const k = e.key; if (k === 'Tab') { const B = [...box.querySelectorAll('button:not(:disabled)')], at = B.indexOf(document.activeElement); e.preventDefault(); e.stopPropagation(); (B[(at + (e.shiftKey ? -1 : 1) + B.length) % B.length] || box).focus(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; if (k === 'Escape') shut(); else if (k === 'ArrowRight') turn(1); else if (k === 'ArrowLeft') turn(-1); else if (k === ' ' && !e.target.closest?.('button')) still(!hold); else if (/^[123]$/.test(k) && V.cards[i].k === 'quiz' && got == null) answer(+k - 1); else if (k === ' ' || k === 'Enter') { e.stopPropagation(); return; } e.preventDefault(); e.stopPropagation(); };
      box.addEventListener('click', e => {
        e.stopPropagation(); const q = e.target.closest('[data-sy-q]'), b = e.target.closest('[data-sy]'); if (q && main.contains(q)) { if (got == null) answer(+q.dataset.syQ); return; }
        if (!b) { const r = main.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && V.cards[i].k !== 'quiz') turn(e.clientX < r.left + r.width / 3 ? -1 : 1); else if (e.target.closest('.sy-side')) turn(e.clientX < innerWidth / 2 ? -1 : 1); return; }
        const a = b.dataset.sy; if (a === 'prev') turn(-1); else if (a === 'next') turn(1); else if (a === 'hold') still(!hold); else if (a === 'close') shut();
        else if (a === 'go') { const [p, tab] = go(V.cards[i]); shut(); o.go?.(p, tab); }
        else if (a === 'save' && !busy && o.save) { busy = true; const say = b.textContent; o.save(V, (j, ok, end) => { if (!end) { b.textContent = j + ' / ' + n + '장 저장 중'; return; } busy = false; b.textContent = ok ? ok === n ? n + '장 모두 저장했어요' : n + '장 가운데 ' + ok + '장 저장했어요' : '저장하지 못했어요'; setTimeout(() => { if (b.isConnected) b.textContent = say; }, 5000); }); }
      });
      on = { shut, box, at: () => i, to: j => { i = j; show(); } }; document.documentElement.classList.add('sy-on'); size(); show(); addEventListener('keydown', key, true); addEventListener('resize', size); last = performance.now(); raf = requestAnimationFrame(tick); box.focus({ preventScroll: true }); return on;
    }

    const css = `
html.sy-on{overflow:hidden!important}.sy-ov{position:fixed;inset:0;z-index:100000;display:grid;grid-template-columns:1fr auto auto auto 1fr;align-items:center;gap:26px;background:#08090bfa;color:#fff;outline:0;overflow:hidden}
.sy-ov button{font-family:inherit;cursor:pointer;min-height:0;box-shadow:none;margin:0}.sy-ov button:focus-visible{outline:3px solid #fff;outline-offset:3px}
.sy-main{zoom:var(--z)}.sy-side{zoom:calc(var(--z)*.62);opacity:.38;cursor:pointer}.sy-side:first-child{justify-self:end}.sy-ov .sy-ar{width:58px;height:58px;padding:0 0 5px;border:0;border-radius:50%;background:#ffffff1f;color:#fff;font-size:36px;line-height:1}.sy-ov .sy-ar:hover{background:#ffffff3d}.sy-ov .sy-ar:disabled{visibility:hidden}
.sy-top{position:absolute;right:22px;top:20px;display:flex;gap:8px}.sy-ov .sy-top button{height:42px;padding:0 18px;border:0;border-radius:11px;background:#ffffff1f;color:#fff;font-size:16px;font-weight:700}.sy-ov .sy-top button:hover{background:#ffffff3d}.sy-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.sy-ov.hold .sy-card *{animation-play-state:paused!important}
.sy-ov.thin{grid-template-columns:1fr;justify-items:center}.sy-ov.thin :is(.sy-side,.sy-ar){display:none}.sy-ov.thin .sy-top{z-index:9;top:5px;right:8px}
.sy-ov,.sy-card{font-family:YgHeavy,YgLatin,"Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif}
.sy-card,.sy-card *{box-sizing:border-box}.sy-card :is(p,b,i,em,small,span){margin:0;padding:0;font-style:normal}.sy-card{position:relative;width:540px;height:960px;overflow:hidden;border-radius:22px;background:var(--m);color:#fff;letter-spacing:-.02em;word-break:keep-all;font-size:24px;line-height:1.35;font-weight:600;text-align:left;font-variant-numeric:normal;--k:#121316}
.sy-card small,.sy-card .sy-s,.sy-card :is(.sy-more,header span,.sy-k,.sy-n span,.sy-e span,.sy-if p,footer){font-family:YgLatin,"Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif}
.sy-goals,.sy-end{background:var(--k)}.sy-sign{background:#17402c}.sy-quiz{background:var(--dk)}.sy-month,.sy-mvp{background:var(--a)}.sy-card .ink{color:var(--k)}
.sy-card>.sy-bg{position:absolute;inset:0;width:100%;height:100%;background:radial-gradient(120% 70% at 50% 100%,color-mix(in srgb,var(--m) 70%,#fff),var(--m) 45%,var(--dk));background-position:50% 50%;background-size:cover}
.sy-cover>.sy-bg[data-mga=story-cover]{background-image:var(--mga-story-cover,none);filter:grayscale(1) contrast(1.06)}.sy-cover>.sy-bg[data-mga=fate-champ]{background-image:var(--mga-fate-champ,none)}.sy-cover>.sy-bg[data-mga=fate-up]{background-image:var(--mga-fate-up,none)}.sy-cover>.sy-bg[data-mga=fate-down]{background-image:var(--mga-fate-down,none)}.sy-cover>.sy-bg[data-mga=story-cover]+.sy-tint{position:absolute;inset:0;background:color-mix(in srgb,var(--m) 78%,#fff);mix-blend-mode:color}
.sy-turn>.sy-bg[data-mga]{background-image:var(--mga-story-net,none)}.sy-fans>.sy-bg[data-mga]{background-image:var(--mga-story-stand,none)}.sy-fans>.sy-bg{filter:brightness(.6)}
.sy-sh{position:absolute;inset:0;background:linear-gradient(#000b,#0006 34%,#0000 58%,#000c 92%)}.sy-sh.deep{background:linear-gradient(#000b,#0000 34%,#0003 45%,#000e 82%)}
.sy-t{position:absolute;left:32px;right:28px;font-weight:900;letter-spacing:-.045em;line-height:1.02;white-space:nowrap}.sy-s{white-space:nowrap;position:absolute;left:33px;right:30px;font-weight:600;line-height:1.38}
/* The goal map belongs between its count and legend, unlike a chart layered on a card. */
.sy-goalart.sy-card svg{position:static;overflow:hidden;flex:none}
.sy-card svg{position:absolute;overflow:visible}.sy-card .dr{fill:none;stroke:#fff;stroke-width:6;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:1;animation:sy-draw 1.5s ease-in-out both .7s}.sy-card svg text{letter-spacing:-.02em}
.sy-c{flex:none;display:inline-grid;place-items:center}.sy-c img{max-width:100%;max-height:100%;object-fit:contain}
.sy-row{display:flex;align-items:center;gap:14px;margin-bottom:7px;border-radius:13px;padding:0 18px;font-weight:750;background:var(--k);color:#fff}.sy-row span:nth-child(2){flex:1;white-space:nowrap}.sy-row b{font-size:32px;font-weight:900}.sy-row.sy-no{background:none;color:var(--k);box-shadow:inset 0 0 0 2.5px var(--k)}
.sy-vs{position:absolute;left:32px;right:28px;top:112px;display:flex;align-items:center;gap:16px}.sy-vs b{font-size:66px;font-weight:900;letter-spacing:-.04em;line-height:1}.sy-vs small{margin-left:auto;font-size:22px;font-weight:650}
.sy-lo{position:absolute;left:28px;right:28px;bottom:104px}.sy-lo .sy-t{padding-left:4px;margin-bottom:20px}.sy-if{background:#fff;color:var(--k);border-radius:18px;padding:16px 22px 18px}.sy-if p{font-size:23px;font-weight:650}.sy-if b{display:block;font-weight:900;letter-spacing:-.04em;line-height:1.2;white-space:nowrap}.sy-if em{color:#c0142e}.sy-if em.w{color:#0f7a4d}
.sy-d{position:absolute;left:32px;width:480px;top:384px;display:grid;align-items:center;justify-items:center}.sy-d i{width:var(--ds);height:var(--ds);border-radius:50%;background:#565a64}.sy-d .x{background:var(--g1,#ffb52e)}.sy-d .y{background:#ff6f89}.sy-d .z{background:#fff}.sy-k{position:absolute;left:32px;right:28px;top:752px}.sy-k p{font-weight:750;line-height:1.5;white-space:nowrap}.sy-k b{display:inline-block;margin-right:16px;font-weight:800}.sy-k .x{color:#ffb52e}.sy-k .y{color:#ff6f89}.sy-k .r{color:#b9bcc4;font-size:23px;font-weight:600}
.sy-f{position:relative;flex:none;display:block;overflow:hidden}.sy-f i{position:absolute;inset:0;display:grid;place-items:center;font-weight:900;color:#ffffff66}.sy-f img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%}.sy-f.l{position:absolute;left:100px;top:380px;width:340px;height:310px}.sy-f.l i{font-size:190px}.sy-f.xl{position:absolute;left:50px;top:262px;width:440px;height:398px}.sy-f.xl i{font-size:240px;color:#0003}.sy-f.s{width:140px;height:100%}.sy-f.s i{font-size:60px}
.sy-ft{position:absolute;left:0;right:0;top:690px;bottom:0;background:#0f2b1d}.sy-ft.m{top:660px;background:var(--m)}.sy-n{position:absolute;left:34px;right:34px;display:flex;justify-content:space-between;gap:12px}.sy-n b{display:block;font-size:62px;font-weight:900;letter-spacing:-.04em;line-height:1.15}.sy-n span{font-size:22px;font-weight:600;opacity:.86}.sy-n.s b{font-size:54px}
.sy-b{position:absolute;left:28px;right:28px;top:322px;display:flex;flex-direction:column;gap:26px;align-items:flex-start}.sy-b>div{max-width:450px;background:#fff;color:var(--k);border-radius:22px;padding:16px 22px 15px}.sy-b>.sy-r{align-self:flex-end;background:var(--a)}.sy-b b{display:block;font-weight:800;line-height:1.28}.sy-b small{display:block;font-size:19px;font-weight:600;margin-top:5px;color:#121316bf}
.sy-q{position:absolute;left:28px;right:28px;top:354px;display:grid;gap:18px}.sy-card .sy-q button{display:flex;align-items:center;gap:14px;width:100%;height:152px;padding:0 18px 0 0;border:0;border-radius:20px;overflow:hidden;background:#ffffff1c;color:#fff;text-align:left;font-size:22px}.sy-card .sy-q:not(.done) button:hover{background:#ffffff33}.sy-q button>span:last-child{display:grid;gap:3px}.sy-q b{font-weight:850;line-height:1.2;white-space:nowrap}.sy-q small{font-size:22px;font-weight:600;opacity:.88}.sy-card .sy-q.done button{opacity:.5}.sy-card .sy-q.done .sy-yes{opacity:1;background:var(--a);color:var(--k)}.sy-card .sy-q.done .sy-no{opacity:.8;box-shadow:inset 0 0 0 3px #ffffff80}.sy-h{position:absolute;left:33px;top:872px;font-size:24px;font-weight:700}
.sy-g{position:absolute;left:0;right:0;top:92px;text-align:center;font-size:400px;font-weight:900;letter-spacing:-.08em;line-height:1;color:var(--a2);padding-right:.08em}
.sy-e>[data-w]{grid-column:1/-1}.sy-e{position:absolute;left:28px;right:28px;top:262px;display:grid;grid-template-columns:1fr 1fr;gap:12px}.sy-e>div{height:178px;border-radius:20px;padding:20px 22px;display:flex;flex-direction:column;justify-content:space-between;background:var(--a);color:var(--k)}.sy-e .c1{background:var(--m);color:#fff}.sy-e .c2{background:#fff}.sy-e .c3{background:#17402c;color:#fff}.sy-e b{font-weight:900;letter-spacing:-.05em;line-height:1;white-space:nowrap}.sy-e span{font-size:23px;font-weight:650}
.sy-m{position:absolute;left:28px;right:28px;height:120px;border-radius:20px;background:#282b32;overflow:hidden;display:flex;align-items:center;gap:14px}.sy-m>span:last-child{display:grid}.sy-m small{font-size:21px;font-weight:600;color:#c3c6ce}.sy-m b{font-weight:850;line-height:1.2}
.sy-card.sy-mine{background:linear-gradient(148deg,var(--m),var(--dk) 78%);text-align:center}
.sy-mine .sy-ticket{position:absolute;left:28px;right:28px;top:131px;height:392px;padding:40px 16px 16px;background:#fff6de;color:#1b202b;border-radius:20px;box-shadow:0 9px 0 #0002}
.sy-mine .sy-ticket:after{content:"";position:absolute;bottom:16px;left:20px;right:20px;border-bottom:3px dashed #b1a88e}
.sy-mine .sy-notch{position:absolute;left:calc(50% - 32px);top:-32px;width:64px;line-height:64px;border-radius:50%;background:var(--a);color:#121316;font-size:38px;box-shadow:0 0 0 6px var(--dk)}
.sy-mine h2{margin:0 0 8px;font-size:36px;font-weight:900;line-height:1.2;letter-spacing:-1px}
.sy-mine time{font-size:22px;font-weight:700;color:#514d43}
.sy-mine .sy-ticket strong{display:block;font:900 114px/1.16 Arial,sans-serif;letter-spacing:-4px}
.sy-mine .sy-rival{font-weight:900;line-height:1.2;white-space:nowrap}
.sy-mine .sy-by{margin:10px auto 0;color:#484337;line-height:1.32;overflow-wrap:anywhere}
.sy-mine .sy-by{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sy-mine .sy-own{position:absolute;inset:544px 38px auto;min-height:172px;display:grid;align-content:center;font-size:28px;line-height:1.38;font-weight:750;overflow-wrap:anywhere;word-break:break-all;white-space:pre-wrap}
.sy-mine .sy-own:not(:empty):before{content:"“";font:900 66px/34px Georgia;color:var(--a)}
.sy-ov.thin .sy-top button{height:33px;font-size:14px;background:#252933}
.sy-x{position:absolute;left:28px;right:28px;bottom:34px;display:grid;gap:12px}.sy-card .sy-x button{height:62px;border:0;border-radius:15px;background:#ffffff2b;color:#fff;font-size:24px;font-weight:750}.sy-card .sy-x .a{background:var(--a);color:var(--k)}.sy-card .sy-x button:hover{filter:brightness(1.12)}
.sy-bars{position:absolute;left:16px;right:16px;top:14px;display:flex;gap:5px}.sy-bars i{flex:1;height:4px;border-radius:3px;background:#ffffff55;overflow:hidden}.sy-bars b{display:block;height:100%;background:#fff}.sy-card header{position:absolute;left:20px;right:20px;top:32px;display:flex;align-items:center;gap:11px;font-size:20px}.sy-card header b{font-weight:750}.sy-card header span:last-child{opacity:.8;font-weight:500}
.sy-card .sy-more{position:absolute;left:28px;right:28px;bottom:26px;height:54px;border:0;border-radius:14px;background:#ffffff2b;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 20px;font-size:20px;font-weight:650;backdrop-filter:blur(6px)}.sy-card .sy-more:hover{background:#ffffff45}.sy-more i{font-size:28px;padding-bottom:4px!important}.sy-card footer{position:absolute;right:28px;bottom:24px;font-size:19px;font-weight:650;opacity:.75}
.lt header,.lt.sy-month :is(.sy-more,footer){color:var(--k)}.lt.sy-month .sy-more{background:#0000001f}.lt.sy-month .sy-more:hover{background:#00000033}.lt .sy-bars i{background:#0003}.lt .sy-bars b{background:var(--k)}
@keyframes sy-up{from{opacity:0;transform:translateY(34px)}}@keyframes sy-pop{0%{opacity:0;transform:scale(.6)}65%{opacity:1;transform:scale(1.05)}}@keyframes sy-zoom{from{transform:scale(1)}to{transform:scale(1.08)}}@keyframes sy-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes sy-fade{from{opacity:0}}@keyframes sy-left{from{opacity:0;transform:translateX(60px)}}
.sy-card .sy-aup{animation:sy-up .5s cubic-bezier(.2,.8,.2,1) both var(--d,.2s)}.sy-card .sy-apop{animation:sy-pop .45s ease-out both var(--d,.3s)}.sy-card .sy-azoom{animation:sy-zoom 7s linear both}.sy-card .sy-afd{animation:sy-fade .4s both var(--d,.2s)}.sy-card .sy-alf{animation:sy-left .45s cubic-bezier(.2,.8,.2,1) both var(--d,.2s)}
.sy-card.still,.sy-card.still *{animation:none!important}`;
    return { can, build, open, card, css, forFm: S => story(S, false), get on() { return on; } };
  };
})();
