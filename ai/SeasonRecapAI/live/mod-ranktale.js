/* rank-tale-v1 (jacob 12-31, card "1번 + 3번 둘 다"): the season recap's standings chapter opens with the season in a few stops; at its end stand the rank lines and our scorers' race, to run by hand.
   Only one thing moves at a time ("근데 득점왕은 저렇게나오면 정신없는거아닌가?", "아님 두 그래프를 따로놓는건어때"): the lines and our own scorers' race have a card each, and starting one stops the others.
   Figures: mod-race.js fromReview; the goals from the match log 야고비 keeps (perfAll). Drawing of the lines, clubs, crests, colours: mod-rankline.js. Nothing starts by itself, no polling; the league's rounds are read once if they are not there yet. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.ranktale) return;
  const E = Y.esc, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = q => q * q * (3 - 2 * q), still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], games = n => NUM[n] ? NUM[n] + ' 경기' : n + '경기', jo = (w, a, b) => Y.jos ? Y.jos(w, a, b) : w + b;
  const tally = L => { const n = v => L.filter(x => x === v).length; return [[n(3), '승'], [n(1), '무'], [n(0), '패']].filter(x => x[0]).map(x => x.join('')).join(' '); };

  // The stops: the start, up to four turns of the season, the end. Every word comes from the places and points after each round.
  function scenes(m, S, fate, done) {
    const F = m.frames, n = m.n, u = F.map(f => f.rank), size = m.T.length, res = F.map((f, i) => f.pts - (i ? F[i - 1].pts : 0)).map(v => v === 3 || v === 1 || v === 0 ? v : null), zone = Y.mods.rankline.zone;
    if (n < 8) return { L: [], res };
    const C = [], add = (r, w, h, s, from) => { if (r > 4 && r < n - 2) C.push({ r, w, h, s, from: from == null ? r : from }); }, last = n - 1, first = 4;
    const low = Math.max(...u.slice(first)), lowAt = u.indexOf(low, first);
    if (low - u[first] >= 2 && low - u[last] >= 2) add(lowAt, 6 + low - u[first], low + '위까지 밀렸어요', res[lowAt] === 0 ? (lowAt + 1) + '라운드에서 지면서 가장 낮은 자리로 내려갔어요' : (lowAt + 1) + '라운드가 가장 낮은 자리였어요');
    let up = null, down = null;
    for (let a = 1; a < last; a++) for (let b = a + 2; b <= Math.min(last, a + 10); b++) { const g = u[a] - u[b]; if (g >= 3 && (!up || g > up.g || g === up.g && b - a < up.b - up.a)) up = { a, b, g }; if (-g >= 4 && (!down || -g > down.g)) down = { a, b, g: -g }; }
    if (up) { const W = res.slice(up.a + 1, up.b + 1).filter(v => v === 3).length; add(up.b, 7 + up.g, u[up.a] + '위에서 ' + u[up.b] + '위로', W ? games(up.b - up.a) + '에서 ' + W + '승을 거두며 올라왔어요' : games(up.b - up.a) + ' 만에 올라왔어요', up.a + 1); }
    if (down && Math.abs(down.b - lowAt) > 2) add(down.b, 5 + down.g, u[down.a] + '위에서 ' + u[down.b] + '위로', games(down.b - down.a) + ' 만에 ' + down.g + '계단 내려갔어요', down.a + 1);
    const run = ok => { let best = [0, 0], k = 0; res.forEach((v, i) => { k = v != null && ok(v) ? k + 1 : 0; if (k > best[0]) best = [k, i]; }); return best; };
    const [w, wAt] = run(v => v === 3), [d, dAt] = run(v => v !== 3);
    if (w >= 4) add(wAt, 6 + w, w + '연승', (wAt - w + 2) + '라운드부터 ' + (wAt + 1) + '라운드까지 모두 이겼어요', wAt - w + 1);
    if (d >= 5) add(dAt, 3 + d, games(d) + ' 동안 승리 없음', (dAt - d + 2) + '라운드부터 ' + (dAt + 1) + '라운드까지 ' + tally(res.slice(dAt - d + 1, dAt + 1)) + '였어요', dAt - d + 1);
    const over = i => F[i - 1].rows[u[i] - 1].team, reach = ok => { for (let i = 1; i < n; i++) if (ok(u[i]) && !ok(u[i - 1]) && i > 4) return i; return -1; }, keep = ok => { if (!ok(u[last])) return -1; let i = last; while (i > 0 && ok(u[i - 1])) i--; return i; };
    const top = reach(p => p === 1), tk = keep(p => p === 1);
    if (top > 0) { const f = u.indexOf(1) === top; add(top, 13, f ? '처음으로 1위' : '다시 1위', (top + 1) + '라운드에 ' + jo(over(top), '을', '를') + ' 넘어섰어요'); if (tk > top) add(tk, 12, '1위를 되찾았어요', (tk + 1) + '라운드부터 ' + (done ? '끝까지' : '지금까지') + ' 지켰어요'); }
    if (u[last] !== 1) { let i = last; while (i > 0 && u[i - 1] !== 1) i--; if (i > 4) add(i, 9, '1위를 내줬어요', (i + 1) + '라운드에 ' + jo(F[i].rows[0].team, '이', '가') + ' 앞질렀어요'); }
    const seat = p => zone(m.T[p - 1].zone || '');
    for (const [k, h] of [['승격', '승격 자리에 들어섰어요'], ['유럽', '유럽 대회 자리에 들어섰어요'], ['PO', '플레이오프 자리에 들어섰어요']]) { const cut = m.T.reduce((a, t) => seat(t.pos) === k ? Math.max(a, t.pos) : a, 0); if (!cut || u[last] > cut) continue; const i = keep(p => p <= cut); if (i > 4) { add(i, 10, h, (i + 1) + '라운드부터 ' + (done ? '끝까지' : '지금까지') + ' 지켰어요'); break; } }
    const cut = m.T.find(t => seat(t.pos) === '강등'); if (cut) { const i = keep(p => p < cut.pos); if (i > 4) add(i, 11, '강등 자리를 벗어났어요', (i + 1) + '라운드부터 다시 내려가지 않았어요'); }
    C.sort((a, b) => b.w - a.w || a.r - b.r); const room = Math.max(3, Math.round(n / 12)), P = [];
    for (const c of C) if (P.length < 4 && c.r - first >= room && last - c.r >= 2 && P.every(p => Math.abs(p.r - c.r) >= room && (p.r < c.from || p.from > c.r))) P.push(c);
    const pts = F[last].pts, end = done ? fate && fate.k === 'champ' ? (m.division || '리그') + ' 우승' : fate && fate.k === 'up' ? '승격했어요' : fate && fate.k === 'down' ? '강등됐어요' : u[last] + '위로 마쳤어요' : '지금 ' + u[last] + '위';
    const L = [{ r: first, h: u[first] <= size / 4 ? '출발이 좋았어요' : u[first] > size / 2 ? '출발은 무거웠어요' : '차분하게 출발했어요', s: '첫 다섯 경기 ' + tally(res.slice(0, 5)) + ', ' + u[first] + '위였어요' }, ...P.sort((a, b) => a.r - b.r), { r: last, end: 1, win: !!(done && fate && fate.k !== 'down'), h: end, s: done && fate && fate.k === 'champ' && tk > 0 && last - tk < 3 ? (tk + 1) + '라운드에 ' + jo(over(tk), '을', '를') + ' 넘어 승점 ' + pts + '점으로 끝냈어요' : done ? '승점 ' + pts + '점, ' + u[last] + '위로 시즌을 끝냈어요' : n + '라운드까지 승점 ' + pts + '점이에요' }];
    return { L, res };
  }
  // Our league games in the order of the rounds, only when every one is there and says the same as the points. Otherwise no score is shown.
  function scores(m, res, list) {
    const L = (list || []).filter(g => g && (g.lg === true || g.league === true) && g.date && g.opp && g.gf != null && g.ga != null).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return L.length === m.n && L.every((g, i) => res[i] === (+g.gf > +g.ga ? 3 : +g.gf === +g.ga ? 1 : 0)) ? L : null;
  }
  // Our scorers match by match. What somebody had before the first match on file stands there from the start; too little on file = no race.
  function goals(S, log) {
    const nm = Y.cleanName || String, L = (log || []).filter(g => g && g.date && Array.isArray(g.ps)).sort((a, b) => String(a.date).localeCompare(String(b.date))); if (L.length < 6) return null;
    const M = new Map(); L.forEach((g, i) => g.ps.forEach(p => { if (!p || !p.n || !(p.g > 0)) return; const e = M.get(p.n) || { name: p.n, id: p.id, at: new Array(L.length).fill(0) }; for (let k = i; k < L.length; k++) e.at[k] += +p.g; M.set(p.n, e); }));
    let had = 0, all = 0; const squad = new Map((S.squad || []).filter(p => p && p.name).map(p => [nm(p.name), p]));
    for (const [n, p] of squad) { const e = M.get(n), g = +p.goals || 0, on = e ? e.at[L.length - 1] : 0; all += Math.max(g, on); if (g <= on) { if (g < on) return null; continue; } had += g - on; if (e) { e.at = e.at.map(v => v + g - on); e.had = g - on; } else M.set(n, { name: n, id: p.id, at: new Array(L.length).fill(g), had: g }); }
    if (!all || had > all * .4) return null;
    const n = L.length, P = [...M.values()], order = Array.from({ length: n }, (_, i) => P.map((p, k) => k).sort((a, b) => P[b].at[i] - P[a].at[i] || (i ? P[b].at[i - 1] - P[a].at[i - 1] : 0) || P[b].at[n - 1] - P[a].at[n - 1] || a - b)), size = Math.min(5, P.length), keep = new Set(order.flatMap(o => o.slice(0, size)));
    return P.length < 2 ? null : { n, size, had, P: P.map((p, k) => ({ ...p, k, slot: order.map(o => o.indexOf(k)) })).filter(p => keep.has(p.k)), L: L.map(g => ({ date: String(g.date).slice(0, 10), opp: g.opp || '' })) };
  }

  const CSS = `
.race-none[hidden]{display:none}.race-none{flex:none;margin:8px auto 12px;padding:0 20px;font:600 clamp(14px,.85vw,19px)/1.5 "Malgun Gothic",sans-serif;text-align:center;word-break:keep-all}
.rt-slot{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;width:min(100%,1420px);margin:18px auto 24px;flex:none}
#yrt{--us:#c98f10;--hot:#ffc94d;--bg:#200f30;display:grid;grid-template-columns:minmax(300px,35%) minmax(0,1fr);background:var(--bg);color:var(--r-ink,#f3f1f6);color-scheme:var(--r-cs,dark);border-radius:10px;overflow:hidden;font:16px/1.5 "Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;text-align:left;word-break:keep-all}#yrt *{box-sizing:border-box;min-width:0}
#yrt .y-say{display:flex;flex-direction:column;padding:26px 24px 22px 28px;min-height:clamp(380px,29vw,540px)}#yrt .y-say em{font-style:normal;font-size:18px;font-weight:750;color:var(--hot)}#yrt .y-say h3{margin:4px 0 10px;padding:0;border:0;background:none;font-size:clamp(28px,2.7vw,46px);line-height:1.2;font-weight:850;letter-spacing:-.02em;color:var(--r-hi,#fff);text-wrap:balance}#yrt .win h3{color:var(--hot)}#yrt .y-say p{margin:0;font-size:17px;color:var(--r-sub,#d9cfe6);text-wrap:pretty}
#yrt .y-low{margin-top:auto;padding-top:22px}#yrt .y-low small{display:block;font-size:14px;color:var(--r-sub,#cdbfe0);margin-bottom:6px}#yrt .y-pip{display:flex;gap:7px}#yrt .y-pip i{font-size:16px;font-weight:800;line-height:32px;font-style:normal;width:32px;height:32px;border-radius:6px;text-align:center;color:#fff;background:#6b6276}#yrt .y-pip .w{background:#22814b}#yrt .y-pip .l{background:#b8423f}
#yrt .y-gm{margin-top:14px;padding:11px 16px 12px;border-radius:8px;background:var(--r-soft,#3a2450)}#yrt .y-gm small{margin:0}#yrt .y-gm b{display:block;font-size:20px;line-height:1.35;font-weight:800}
#yrt .y-st{position:relative}#yrt .y-st svg{display:block;width:100%;height:100%;position:absolute;inset:0}#yrt .y-st text{font-family:inherit}
#yrt .y-bar{grid-column:1/-1;display:flex;align-items:center;gap:14px;padding:12px 20px;background:var(--r-base,#17141c)}#yrt button{font-family:inherit;font-size:15px;font-weight:700;line-height:1.2;color:var(--r-ink,#f3f1f6);background:none;border:0;border-radius:8px;min-height:42px;padding:0;margin:0;cursor:pointer;box-shadow:none;text-shadow:none;width:auto}#yrt .go{background:var(--hot);color:var(--r-on,#120a1a);min-width:116px;padding:0 16px;flex:none}#yrt button:focus-visible{outline:3px solid var(--r-hi,#fff);outline-offset:2px}
#yrt .y-seg{flex:1;display:flex;gap:8px}#yrt .y-seg button{flex:1;display:flex;align-items:center}#yrt .y-seg span{display:block;width:100%;height:8px;border-radius:4px;background:var(--r-ln,#57505f);overflow:hidden}#yrt .y-seg button:hover span{background:var(--r-mid,#7d7489)}#yrt .y-seg i{display:block;height:100%;background:var(--hot);transform-origin:left;transform:scaleX(0)}
#yrg .y-rows{position:relative;height:calc(var(--n)*66px);margin:14px 20px 4px;overflow:hidden}#yrg .y-rw{position:absolute;left:0;right:0;top:0;height:66px;display:grid;grid-template-columns:52px minmax(0,1fr) 74px;gap:14px;align-items:center;transition:transform .42s cubic-bezier(.4,0,.2,1),opacity .3s}
#yrg .y-fc{width:52px;height:52px}#yrg .y-fc :is(img,.initials){width:52px;height:52px;border-radius:50%;object-fit:cover;object-position:top;background:var(--r-soft,#3a3047);margin:0;border:2px solid var(--r-ln,#6d5f82);display:block}#yrg .y-fc [hidden]{display:none!important}#yrg .y-bd b{display:block;font-size:16px;font-weight:650;line-height:1.35;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#yrg .y-bd span{display:block;height:20px;border-radius:5px;background:var(--r-soft,#33203f);overflow:hidden}#yrg .y-bd i{display:block;height:100%;border-radius:5px;background:var(--r-mid,#7a6a90);transform-origin:left;transition:transform .42s cubic-bezier(.4,0,.2,1),background-color .3s}
#yrg .y-rw strong{font-size:21px;font-weight:800;text-align:right}#yrg .y-top i{background:var(--us)}#yrg .y-top b,#yrg .y-top strong{color:var(--hot);font-weight:850}#yrg .y-top .y-fc :is(img,.initials){border-color:var(--hot)}#yrg .jump *,#yrg .jump .y-rw{transition:none!important}@media(prefers-reduced-motion:reduce){#yrg .y-rw,#yrg .y-bd i{transition:none}}
@media(max-width:900px){#yrt{grid-template-columns:minmax(0,1fr)}#yrt .y-say{padding:20px 18px 14px;min-height:300px}#yrt .y-st{height:320px}#yrt .y-bar{padding:12px 14px}}`;

  function tale(box, m, S, tool) {
    const K = Y.mods.rankline, { us, look, main } = K.clubs(m, S, tool.tone), N = m.n, { L, res } = scenes(m, S, tool.fate, tool.done); if (!L.length) return null;
    const G = scores(m, res, tool.games), month = r => G ? +String(G[r].date).slice(5, 7) + '월, ' + (r + 1) + '라운드' : (r + 1) + '라운드', size = m.T.length, n = L.length, STEP = 4.3, last = main.map(r => ({ r, m: K.slope(r.at) })), pics = {};
    // How far the camera stands back at a stop: the way there has to fit in.
    const cam = L.map(s => { const A = main[0].at.slice(Math.max(0, s.r - 8), s.r + 1), a = Math.min(...A), b = Math.max(...A), t = clamp(b - a + 1.6, 6, 13); return { t, m: clamp((a + b) / 2, main[0].at[s.r] - t / 2 + .6, main[0].at[s.r] + t / 2 - .6) }; });
    K.paint(box, look);
    box.innerHTML = '<div class="y-say" aria-live="polite"><em></em><h3></h3><p></p><div class="y-low"><small></small><div class="y-pip"></div><div class="y-gm"><small></small><b></b></div></div></div><div class="y-st"><svg role="img" aria-label="우리 팀 순위가 움직인 길"></svg></div><div class="y-bar"><button type="button" class="go">재생</button><div class="y-seg">' + L.map((s, i) => '<button type="button" data-i="' + i + '" aria-label="' + E(month(s.r) + ' ' + s.h) + '"><span><i></i></span></button>').join('') + '</div></div>';
    const q = s => box.querySelector(s), svg = q('svg'), go = q('.go'), bars = [...box.querySelectorAll('.y-seg i')], say = q('.y-say'); let u = n, on = false, raf = 0, prev = 0, dead = false, shown = -1, V = null;
    function words(k) {
      if (k === shown) return; shown = k; const s = L[k], g = G && G[s.r], a = Math.max(0, s.r - 4), P = res.slice(a, s.r + 1); say.classList.toggle('win', !!s.win);
      q('.y-say em').textContent = s.end && tool.done ? '시즌 끝' : month(s.r); q('.y-say h3').textContent = s.h; q('.y-say p').textContent = s.s; q('.y-low>small').textContent = '이때까지 ' + games(P.length);
      q('.y-pip').innerHTML = P.map(v => v == null ? '<i>·</i>' : '<i class="' + (v === 3 ? 'w' : v ? '' : 'l') + '">' + (v === 3 ? '승' : v ? '무' : '패') + '</i>').join('');
      const gm = q('.y-gm'); gm.hidden = !(s.end || g); gm.style.display = gm.hidden ? 'none' : ''; gm.firstChild.textContent = s.end ? tool.done ? '한 시즌 성적' : '지금까지 성적' : (s.r + 1) + '라운드, ' + (g && g.home ? '홈' : '원정'); gm.lastChild.textContent = s.end ? tally(res) : g ? g.opp + ' 상대로 ' + g.gf + ' : ' + g.ga : '';
      if (on && say.animate) say.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
    }
    function build() {
      const r = q('.y-st').getBoundingClientRect(), W = Math.round(r.width), H = Math.round(Math.max(r.height, 300)); if (!W) return; const small = W < 560, id = 'yrt-c';
      const path = o => { const y = o.r.at; let d = 'M0 ' + y[0]; for (let i = 1; i < N; i++) d += 'C' + (i - 2 / 3).toFixed(3) + ' ' + (y[i - 1] + o.m[i - 1] / 3).toFixed(3) + ' ' + (i - 1 / 3).toFixed(3) + ' ' + (y[i] - o.m[i] / 3).toFixed(3) + ' ' + i + ' ' + y[i]; return d; };
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.innerHTML = '<defs><clipPath id="' + id + '"><rect x="0" y="0" width="0" height="' + (size + 1) + '"/></clipPath></defs><g class="gr">' + Array.from({ length: size }, (_, i) => { const z = K.zone(m.T[i].zone || ''); return '<g><rect x="44" width="' + W + '" fill="' + (look.hi || '#fff') + '" opacity="' + (z && z !== 'PO' ? .085 : z ? .045 : 0) + '"/><line x1="44" x2="' + W + '" y1="0" y2="0" stroke="' + (look.hi || '#fff') + '" opacity=".1"/><text x="34" y="6" text-anchor="end" font-size="17" fill="' + (look.sub || '#cdbfe0') + '">' + (i + 1) + '</text></g>'; }).join('') + '</g>' +
        '<svg x="44" y="0" width="' + (W - 44) + '" height="' + H + '" overflow="hidden"><g class="ln" fill="none" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#' + id + ')">' + last.slice().reverse().map(o => '<path d="' + path(o) + '" stroke="' + o.r.c + '" vector-effect="non-scaling-stroke" stroke-width="' + (o.r.i ? 3 : small ? 7 : 9) + '" opacity="' + (o.r.i ? .45 : 1) + '"/>').join('') + '</g></g></svg>' +
        last.slice().reverse().map(o => '<g data-h="' + o.r.i + '">' + (o.r.i ? '' : '<circle class="rg" r="26" fill="none" stroke="' + look.hot + '" stroke-width="4" opacity="0" style="transform-box:fill-box;transform-origin:center"/>') + '<g class="bd">' + K.crest(o.r, o.r.i ? 14 : 23, pics[o.r.i]) + '</g><text x="' + (o.r.i ? 23 : 34) + '" y="' + (o.r.i ? 6 : 10) + '" font-size="' + (o.r.i ? 16 : 28) + '" font-weight="' + (o.r.i ? 600 : 850) + '" fill="' + (o.r.i ? (look.ink || '#e6dcf2') : look.hot) + '" stroke="' + look.bg + '" stroke-width="5" paint-order="stroke">' + (o.r.i ? E(o.r.name) : '') + '</text></g>').join('');
      V = { W, H, w: W - 44, small, rows: [...svg.querySelectorAll('.gr>g')].map(e => ({ e, z: e.children[0], t: e.children[2] })), ln: svg.querySelector('.ln'), clip: svg.querySelector('clipPath rect'), head: main.map(r => svg.querySelector('[data-h="' + r.i + '"]')) }; put();
    }
    // The picture at the time u: whole number = a stop reached. The camera walks along our line, the last stop shows the whole season.
    function put() {
      if (!V) return; const k = clamp(Math.ceil(u) - 1, 0, n - 1), p = clamp(u - k, 0, 1), s = L[k], from = k ? L[k - 1].r : 0, f = from + (s.r - from) * ease(clamp(p / .42, 0, 1)), z = s.end ? ease(clamp((p - .4) / .3, 0, 1)) : 0;
      const { W, H, w, small } = V, span = Math.min(12, N - 1), wide = span + (N - 1 - span) * z, room = small ? 110 : 190, sx = (w * (.68 - .68 * z) + (w - room - 16) * z) / (span * .68 * (1 - z) + wide * z || 1), x0 = 18 - Math.max(0, f - span * .68) * sx * (1 - z), X = v => 44 + x0 + v * sx;
      const at = o => K.at(o.r.at, o.m, f), y = at(last[0]), hi = size, e0 = ease(clamp(p / .42, 0, 1)), ca = cam[Math.max(0, k - 1)], cb = cam[k], near = ca.t + (cb.t - ca.t) * e0, tall = near + (Math.min(hi, Math.max(...last.map(o => Math.max(...o.r.at)))) - 1 - near) * z, sy = (H - 76) / Math.max(4, tall), mid = clamp(clamp(ca.m + (cb.m - ca.m) * e0, y - tall / 2 + .4, y + tall / 2 - .4), 1 + tall / 2, Math.max(1 + tall / 2, hi - tall / 2)), y0 = H / 2 - (mid + (1 + tall / 2 - mid) * z) * sy, Yy = v => y0 + v * sy, now = Math.round(y);
      let seen = -99; V.rows.forEach((o, i) => { const v = Yy(i + 1), off = v < -sy || v > H + sy; o.e.setAttribute('visibility', off ? 'hidden' : 'visible'); if (off) return; o.e.setAttribute('transform', 'translate(0 ' + v.toFixed(1) + ')'); o.z.setAttribute('y', (-sy / 2).toFixed(1)); o.z.setAttribute('height', sy.toFixed(1)); const ok = v > 12 && v < H - 8 && v - seen >= 20; o.t.setAttribute('visibility', ok ? 'inherit' : 'hidden'); if (ok) seen = v; });
      V.ln.setAttribute('transform', 'translate(' + x0.toFixed(2) + ' ' + y0.toFixed(2) + ') scale(' + sx.toFixed(3) + ' ' + sy.toFixed(3) + ')'); V.clip.setAttribute('x', '-1'); V.clip.setAttribute('width', (f + 1).toFixed(3));
      last.forEach(o => { const e = V.head[o.r.i], q = 1 - .38 * z; e.setAttribute('transform', 'translate(' + X(f).toFixed(1) + ' ' + Yy(at(o)).toFixed(1) + ') scale(' + (o.r.i ? Math.min(q, sy / 21) : 1 - .3 * z).toFixed(3) + ')'); if (o.r.i) e.lastChild.setAttribute('opacity', ((p < .42 ? .5 : 1) * (1 - z)).toFixed(2)); });
      V.head[0].lastChild.textContent = now + '위'; words(p < .3 && k ? k - 1 : k); say.style.opacity = on && k && p < .3 ? clamp(1 - (p - .02) * 12, 0, 1).toFixed(2) : 1; // the last stop's words go before the line leaves
      bars.forEach((b, i) => { b.style.transform = 'scaleX(' + clamp(u - i, 0, 1).toFixed(3) + ')'; });
      go.textContent = still.matches ? '다음 장면' : on ? '멈추기' : u >= n ? '재생' : '이어서 재생';
    }
    const ring = () => { const e = svg.querySelector('.rg'); if (e && e.animate) e.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(2.3)', opacity: 0 }], { duration: 900, easing: 'ease-out' }); };
    const stop = () => { on = false; cancelAnimationFrame(raf); if (!dead) put(); }, set = v => { on = false; cancelAnimationFrame(raf); u = clamp(v, 0, n); put(); };
    function step(t) {
      if (!on || dead) return; if (document.hidden || !box.getClientRects().length || K.busy()) return stop();
      const o = u; u = Math.min(n, u + Math.min(60, t - prev) / 1000 / STEP); prev = t; const k = Math.floor(o); if (o - k < .42 && u - k >= .42) ring(); put(); if (u >= n) return stop(); raf = requestAnimationFrame(step);
    }
    go.onclick = () => { if (still.matches) return set(u >= n ? 1 : Math.floor(u) + 1); if (on) return stop(); if (u >= n) u = 0; on = true; tool.alone('tale'); prev = performance.now(); put(); raf = requestAnimationFrame(step); };
    q('.y-seg').onclick = e => { const b = e.target.closest('button'); if (b) set(+b.dataset.i + 1); };
    K.crests(main, us, (r, src) => { if (dead) return; pics[r.i] = src; const e = svg.querySelector('[data-h="' + r.i + '"] .bd'); if (e) e.innerHTML = K.crest(r, r.i ? 14 : 23, src); });
    let was = ''; const see = new ResizeObserver(() => { const r = q('.y-st').getBoundingClientRect(), k = Math.round(r.width) + 'x' + Math.round(r.height); if (k !== was) { was = k; build(); } }); see.observe(q('.y-st')); build();
    return { stop, off() { dead = true; on = false; cancelAnimationFrame(raf); see.disconnect(); } };
  }

  function scorers(box, R, m, S, tool) {
    const K = Y.mods.rankline, look = K.clubs(m, S, tool.tone).look, N = R.n, best = Math.max(...R.P.map(p => p.at[N - 1])), nm = p => p.name; let i = N - 1, on = false, timer = 0, dead = false;
    K.paint(box, look); box.style.setProperty('--n', R.size);
    box.innerHTML = '<div class="hd"><b>우리 팀 득점왕 레이스</b><span>모든 대회</span><span class="rd" style="margin-right:10px"></span></div><div class="pl"><div style="height:1px"></div><div class="y-rows" role="list">' + R.P.map(p => '<div class="y-rw" role="listitem"><div class="y-fc">' + tool.face(p.id, p.name, '', null) + '</div><div class="y-bd"><b>' + E(nm(p)) + '</b><span><i></i></span></div><strong></strong></div>').join('') + '</div><div class="cap" aria-live="polite"></div></div><div class="ctl"><button type="button" class="go">재생</button><input type="range" min="1" max="' + N + '" step="1" aria-label="경기 이동"><button type="button" class="sv">그림으로 저장</button></div><p class="nt">' + (R.had ? E(day(R.L[0].date)) + ' 경기부터의 기록이에요. 그 전에 넣은 골은 처음부터 더해져 있어요.' : '골을 넣은 경기 순서대로 쌓여요. 골이 같으면 먼저 넣은 선수가 위예요.') + '</p>';
    const q = s => box.querySelector(s), rows = [...box.querySelectorAll('.y-rw')], go = q('.go'), rg = q('.ctl input'), lead = k => R.P.find(p => p.slot[k] === 0);
    function put(jump) {
      box.querySelector('.y-rows').classList.toggle('jump', !!jump); const top = Math.max(1, ...R.P.map(p => p.at[i]));
      R.P.forEach((p, j) => { const e = rows[j], s = p.slot[i], v = p.at[i], out = s >= R.size; e.style.transform = 'translateY(' + Math.min(s, R.size) * 66 + 'px)'; e.style.opacity = out ? 0 : 1; e.setAttribute('aria-hidden', String(out)); e.classList.toggle('y-top', !s && v > 0); e.querySelector('i').style.transform = 'scaleX(' + (v / Math.max(top, best * .35)).toFixed(4) + ')'; e.lastChild.textContent = v + '골'; });
      const a = lead(i), b = R.P.find(p => p.slot[i] === 1), gap = a.at[i] - (b ? b.at[i] : 0), g = R.L[i]; q('.rd').textContent = day(g.date);
      q('.cap').textContent = !a.at[i] ? '아직 골이 없어요' : i === N - 1 ? (gap ? '득점 1위 ' + nm(a) + ', ' + a.at[i] + '골. 2위와 ' + gap + '골 차예요' : nm(a) + ', ' + nm(b) + ' 공동 1위, ' + a.at[i] + '골') : gap ? nm(a) + ', ' + gap + '골 앞서요' : nm(a) + ', ' + nm(b) + ' ' + a.at[i] + '골로 같아요';
      rg.value = i + 1; rg.setAttribute('aria-valuetext', day(g.date) + ' ' + g.opp); go.textContent = still.matches ? '한 경기씩' : on ? '멈추기' : i >= N - 1 ? '재생' : '이어서 재생';
    }
    const stop = () => { on = false; clearTimeout(timer); if (!dead) put(); }, set = v => { on = false; clearTimeout(timer); i = clamp(v, 0, N - 1); put(true); };
    // Quiet matches pass quickly, a new leader stays a moment.
    function step() {
      if (!on || dead) return; if (document.hidden || !box.getClientRects().length || K.busy()) return stop(); if (i >= N - 1) return stop();
      const was = lead(i); i++; const hit = R.P.some(p => p.slot[i] < R.size && p.at[i] > p.at[i - 1]), turn = lead(i) !== was && lead(i).at[i] > 0; put(); timer = setTimeout(step, turn ? 1100 : hit ? 520 : 170);
    }
    go.onclick = () => { if (still.matches) return set(i >= N - 1 ? 0 : i + 1); if (on) return stop(); if (i >= N - 1) i = 0; on = true; tool.alone('goals'); put(true); timer = setTimeout(step, 700); };
    rg.oninput = () => set(rg.value - 1); q('.sv').onclick = e => { stop(); tool.save(box, e.currentTarget, '득점왕레이스', day(R.L[i].date)); };
    put(true); return { stop, off() { dead = true; on = false; clearTimeout(timer); } };
  }
  const day = s => +s.slice(5, 7) + '월 ' + +s.slice(8, 10) + '일';

  // A picture of the lines. The writer takes one piece of markup, so crests and faces go in as data.
  async function save(box, png, name, btn) {
    const was = btn.textContent, say = t => { btn.textContent = t; setTimeout(() => { if (btn.isConnected) btn.textContent = was; }, 2500); }; btn.disabled = true;
    const host = document.createElement('div'), copy = box.cloneNode(true); host.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + box.offsetWidth + 'px'; copy.querySelectorAll('.ctl,[hidden],[aria-hidden=true].y-rw').forEach(e => e.remove());
    try {
      await Promise.all([...copy.querySelectorAll('img,image')].map(async e => { const a = e.tagName === 'IMG' ? 'src' : 'href'; try { const r = await fetch(e.getAttribute(a)); if (!r.ok) throw 0; const b = await r.blob(); e.setAttribute(a, await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); })); e.removeAttribute('onerror'); e.removeAttribute('loading'); } catch (_) { e.remove(); } }));
    } catch (_) { }
    host.append(copy); document.body.append(host);
    const end = blob => { host.remove(); btn.disabled = false; if (!blob) return say('저장하지 못했어요'); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name.replace(/[\\/:*?"<>|]/g, '-') + '.png'; document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(a.href); say('저장했어요'); };
    try { png(copy, end, 1.5, Y.mods.rankline.CSS + CSS); } catch (_) { end(null); }
  }

  const asked = new Set();
  function mount(slot, S, tool) {
    slot._off?.(); const m = Y.mods.race.fromReview(S);
    if (!document.getElementById('yrt-css')) { const st = document.createElement('style'); st.id = 'yrt-css'; st.textContent = CSS; document.head.appendChild(st); }
    // Most looks of the recap read the league's rounds themselves and draw the chapter anew. Where none has after a moment, they are asked for here, once.
    let wait = false; const id = [S.career, S.club, S.season, S.gameDate].join('|');
    if (m.reason && !S._rvArchived && !asked.has(id)) {
      wait = true; const again = () => { if (slot.isConnected && slot.className === 'race-none') mount(slot, S, tool); };
      setTimeout(() => { if (!slot.isConnected || !Y.mods.race.fromReview(S).reason || asked.has(id)) return again(); asked.add(id); try { Y.mods.seasondata({ state: Y.state, redraw: again, final: () => false }).read(S, false); } catch (_) { } setTimeout(again, 8000); }, 1200);
    }
    if (m.reason) {   // a note, not a card: the colour is the look's own (its menu), the app's is unreadable on light looks
      const nav = slot.parentElement?.querySelector(':scope > nav .ch button:not([aria-current])'); slot.className = 'race-none'; slot.textContent = wait ? '리그 전체 기록을 읽고 있어요.' : '순위 변화: ' + m.reason; if (nav) slot.style.color = getComputedStyle(nav).color; slot.hidden = !wait; return;
    }
    const K = Y.mods.rankline; K.css(); slot.hidden = false; slot.removeAttribute('style'); slot.className = 'rt-slot'; slot.innerHTML = '<div id="yrt" role="group" aria-label="장면으로 보는 시즌"></div>';
    // The story opens the chapter; the two to run by hand stand at its end, so the look's own page is not pushed far down.
    const more = document.createElement('section'), foot = slot.parentElement.querySelector(':scope > footer'); more.className = 'rt-slot'; more.setAttribute('aria-label', '순위와 득점 다시 돌려 보기'); if (foot) foot.before(more); else slot.parentElement.append(more);
    more.innerHTML = '<div id="yrl-in" role="group" aria-label="순위 변화 그래프"></div><div id="yrg" role="group" aria-label="우리 팀 득점왕 레이스"></div>';
    const a = slot.firstChild, [b, c] = more.children, R = goals(S, tool.log), pic = (box, btn, what, r) => save(box, tool.png, 'Yagobi_' + what + '_' + m.club + '_' + m.season + '_' + r, btn), run = {};
    // One thing moves at a time: starting one stops the others.
    const t = { ...tool, save: pic, alone(k) { for (const x in run) if (x !== k) run[x].stop(); } };
    run.tale = tale(a, m, S, t); if (!run.tale) { slot.hidden = true; delete run.tale; }
    run.line = K.draw(b, m, S, { tone: tool.tone, save: (box, btn, r) => pic(box, btn, '순위변화', r), alone: () => t.alone('line') });
    if (R) run.goals = scorers(c, R, m, S, t); else c.remove();
    tool.drawn?.();
    // The page is drawn anew at every turn: nothing may go on for a slot that has left it.
    const gone = new MutationObserver(() => { if (!slot.isConnected) slot._off(); }); slot._off = () => { gone.disconnect(); for (const x in run) run[x].off(); more.remove(); }; if (slot.parentElement) gone.observe(slot.parentElement, { childList: true });
  }
  Y.mods.ranktale = { mount, scenes, scores, goals };
})();
