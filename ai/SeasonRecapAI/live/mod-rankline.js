/* rank-line-v1 (jacob 12-31 "big6 시즌진행하면서 그래프형식으로 순위변경하눈거", card "A + B 둘 다"): the places of six clubs as lines that race from the first round to now, as the TV broadcasts draw their big six.
   A window of its own, opened by a button only and never during a match. The figures are those of 순위 레이스 (mod-race.js fromReview), nothing is worked out twice.
   While it runs only the clip and the heads move: the lines are drawn once. The small card at half-time is live/mod-bcast.js climb(). */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.rankline) return;
  const E = Y.esc, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const BIG = [/^arsenal|아스[널날]/i, /^man(chester|\.)? ?city|맨체스터 ?시티|^맨 ?시티/i, /^liverpool|리버풀/i, /^chelsea|첼시/i, /^man(chester|\.)? ?u|맨체스터 ?유|^맨 ?유/i, /^tottenham|^spurs|토트넘/i];
  const LOOK = {
    epl: { us: '#00b56c', hot: '#00e58a', bg: '#1d0a2e', head: '#2b0a3d', fx: '<path d="M50 60L120 0H210V60z" fill="#3d1457"/><path d="M110 60L165 0H210V20L172 60z" fill="#00e58a"/><path d="M172 60L210 20V48L198 60z" fill="#ff2d78"/>', c: ['#e6ca53', '#f29bf8', '#15a0ab', '#e4434f', '#9a62ea', '#c9bfd6'] },
    any: { us: '#dd9d16', hot: '#ffc94d', bg: '#200f30', head: '#8a2ba6', fx: '<defs><linearGradient id="yrlq"><stop stop-color="#8a2ba6"/><stop offset="1" stop-color="#d6336c"/></linearGradient></defs><path d="M0 0H210V60H0z" fill="url(#yrlq)"/>', c: ['#34c8fd', '#ee7d8d', '#95e53c', '#4a78f0', '#6a9c2a', '#c9bfd6'] },
  };
  // Which clubs: the big six where all six play (and ours beside them when it is none of them), else ours and the five nearest in the table. Ours first, the others by their place now.
  function pick(T, us) {
    const big = BIG.map(r => T.find(t => r.test(t.team))), full = big.every(Boolean) && new Set(big).size === 6;
    let L = full ? big : null;
    if (!L) { const n = Math.min(6, T.length), a = clamp(T.indexOf(us) - 2, 0, T.length - n); L = T.slice(a, a + n); }
    return { big: full, L: [us, ...L.filter(t => t !== us).sort((a, b) => a.pos - b.pos)] };
  }
  // The moments it stops at: the first round, the lowest or highest place, the first place won and lost, the end.
  function moments(m, R) {
    const u = R[0].at, n = m.n, L = [], top = Math.min(...u), low = Math.max(...u), name = i => { const id = m.frames[i].rows[0].team; return id; };
    L.push({ r: 0, t: '1라운드 뒤 ' + u[0] + '위로 출발했어요' });
    const down = u.indexOf(low); if (down > 0 && down < n - 1 && low - u[0] >= 2) L.push({ r: down, t: (down + 1) + '라운드, ' + low + '위까지 밀렸어요' });
    if (top === 1) for (let i = 1, last = -9; i < n; i++) {
      if (u[i] === 1 && u[i - 1] !== 1) { L.push({ r: i, t: (i + 1) + '라운드, ' + name(i - 1) + ' 제치고 1위', k: 1 }); last = i; }
      else if (u[i] !== 1 && u[i - 1] === 1 && i - last > 1) { L.push({ r: i, t: (i + 1) + '라운드, 1위를 ' + name(i) + '에 내줬어요', k: 1 }); last = i; }
    } else { const up = u.indexOf(top); if (up > 0 && up < n - 1 && u[0] - top >= 2) L.push({ r: up, t: (up + 1) + '라운드, 가장 높은 ' + top + '위' }); }
    const F = m.frames[n - 1], us = u[n - 1], gap = us === 1 ? F.pts - (F.rows[1] ? F.rows[1].pts : 0) : F.rows[0].pts - F.pts, done = n >= (m.T.length - 1) * 2;
    L.push({ r: n - 1, end: 1, win: us === 1 && done, t: n + '라운드까지 ' + us + '위' + (us === 1 ? (gap ? (done ? ', 승점 ' + gap + '점 차 우승' : ', 2위와 ' + gap + '점 차') : '') : gap ? ', 1위와 ' + gap + '점 차' : ', 1위와 승점이 같아요') });
    L.sort((a, b) => a.r - b.r || (a.k || 0) - (b.k || 0));
    const K = L.filter((x, i) => x.end || !L[i + 1] || L[i + 1].r !== x.r);
    // Six stops are enough: of a season with many changes at the top the last ones stay.
    while (K.length > 7) { const i = K.findIndex(x => x.k); if (i < 0) break; K.splice(i, 1); }
    return K;
  }
  // A whole line between two places where names stand side by side at the end; every other step takes a third of the room.
  function scale(R, size, all) {
    const lo = 1; let hi = 1; for (const r of R) hi = Math.max(hi, ...r.at);
    if (all) hi = size; const end = new Set(R.map(r => r.now)), w = r => all || end.has(r) && end.has(r + 1) ? 1 : end.has(r) || end.has(r + 1) ? .6 : .36, sum = [0]; for (let r = lo; r < hi; r++) sum.push(sum[r - lo] + w(r));
    return { hi, named: v => all || end.has(v), total: Math.max(1, sum[hi - lo]), y: r => { const i = Math.floor(r) - lo, q = r - Math.floor(r); return sum[i] + (q ? (sum[i + 1] - sum[i]) * q : 0); } };
  }
  // rank-line-v2 (jacob 12-31 "다 더 다듬어바"): one smooth line through all rounds. A climb over several rounds is one slope, not a stair of small waves, and it never swings past a place (monotone cubic).
  const slope = a => a.map((_, i) => { const p = i ? a[i] - a[i - 1] : 0, q = i < a.length - 1 ? a[i + 1] - a[i] : 0; return p * q > 0 ? 2 * p * q / (p + q) : 0; });
  const at = (a, m, t) => { const i = Math.min(a.length - 1, Math.floor(t)), j = Math.min(a.length - 1, i + 1), q = t - i, u = 1 - q; return (a[i] * (1 + 2 * q) + m[i] * q) * u * u + (a[j] * (3 - 2 * q) - m[j] * u) * q * q; };
  const ZONE = z => z === 'champion' ? '우승' : /^europe/.test(z) ? '유럽' : /^(up|promotion)$/.test(z) ? '승격' : z === 'playoff' ? 'PO' : /^(down|relegation)$/.test(z) ? '강등' : '';
  const ink = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return v[0] * .3 + v[1] * .59 + v[2] * .11 > 125 ? '#120a1a' : '#fff'; };
  const crest = (r, R, src) => src ? '<circle r="' + R + '" fill="#fff" stroke="' + r.c + '" stroke-width="' + (r.i ? 2.5 : 3.5) + '"/><image href="' + E(src) + '" x="' + -R * .7 + '" y="' + -R * .7 + '" width="' + R * 1.4 + '" height="' + R * 1.4 + '"/>' : '<circle r="' + R + '" fill="' + r.c + '" stroke="#fff" stroke-width="' + (r.i ? 1.5 : 2.5) + '"/><text y="' + R * .38 + '" text-anchor="middle" font-size="' + (R * 1.05).toFixed(1) + '" font-weight="800" fill="' + ink(r.c) + '">' + E(r.name.slice(0, 1)) + '</text>';
  // tone-v1: in the season recap the graph wears the chosen look (RV_TONE in mod-seasonpages.js: page, panel, ink, muted, line, soft, accent, on accent, gold, grey, loss).
  const hue = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = Math.max(r, g, b), d = x - Math.min(r, g, b); return !d ? -1 : 60 * (x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4); };
  function toned(look, t) {
    if (!t || t.length < 11) return look; const six = h => h.length === 4 ? '#' + [...h.slice(1)].map(c => c + c).join('') : h, [base, bg, ink, sub, ln, soft, hot, on, , mid] = t.map(six), lum = parseInt(bg.slice(1, 3), 16) * .3 + parseInt(bg.slice(3, 5), 16) * .59 + parseInt(bg.slice(5, 7), 16) * .11, light = lum > 128, a = hue(hot), far = c => { const d = Math.abs(hue(c) - a); return a < 0 || Math.min(d, 360 - d) > 28; };
    const c = light ? ['#a87400', '#b04ec0', '#0e7f8a', '#c9353f', '#6a45c4', '#5f8f1e', '#2f62c9', '#8a5a3c'] : ['#e6ca53', '#f29bf8', '#22b3bd', '#f0616b', '#a67bf0', '#95d84a', '#6a93ff', '#c9bfd6'];
    return { us: hot, hot, bg, head: soft, fx: '', base, ink, hi: ink, sub, ln, soft, on, mid, cs: light ? 'light' : 'dark', c: c.filter(far).concat(c.filter(x => !far(x))) };
  }
  const paint = (box, look) => { for (const k of ['us', 'hot', 'bg']) box.style.setProperty('--' + k, look[k]); for (const k of ['base', 'ink', 'hi', 'sub', 'ln', 'soft', 'on', 'mid', 'cs']) if (look[k]) box.style.setProperty('--r-' + k, look[k]); box.style.setProperty('--hd', look.head); };
  // The clubs of a season as rows: ours is number 0.
  function clubs(m, S, tone) {
    const T = m.T, us = T.find(t => t.mine || t.team === S.club), P = pick(T, us), look = toned(P.big ? LOOK.epl : LOOK.any, tone), of = (t, i) => ({ t, i, now: t.pos, name: t.team.replace(/ (FC|AFC|CF)$/i, ''), at: m.frames.map(f => f.rows.find(r => r.id === t.pos).rank), pts: m.frames.map(f => f.rows.find(r => r.id === t.pos).pts), c: i === 0 ? look.us : look.c[i - 1] || '#8f8799' });
    return { us, big: P.big, look, main: P.L.map(of), rest: T.filter(t => !P.L.includes(t)).map(t => of(t, 9)) };
  }
  // A crest takes its place once it is there; until then, and without one, the first letter.
  const crests = (L, us, put) => L.forEach(r => { const src = r.t.logo != null || r.t === us ? Y.logoSrc && Y.logoSrc(r.t.logo, r.t.team) : ''; if (!src) return; const im = new Image(); im.onload = () => { if (im.naturalWidth) put(r, src); }; im.src = src; });
  const css = () => { if (document.getElementById('yrl-css')) return; const st = document.createElement('style'); st.id = 'yrl-css'; st.textContent = CSS; document.head.appendChild(st); };
  const CSS = `
:is(#yrl,#yrl-in,#yrg){--us:#c98f10;--hot:#ffc94d;--bg:#200f30;--hd:#8a2ba6;border:0;padding:0;background:var(--r-base,#17141c);color:var(--r-ink,#f3f1f6);color-scheme:var(--r-cs,dark);border-radius:10px;font:15px/1.5 "Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;text-align:left}
#yrl{margin:auto;width:min(1600px,calc(100vw - 32px));max-width:none;max-height:calc(100dvh - 24px);overflow:auto}#yrl-in,#yrg{overflow:hidden}
#yrl::backdrop{background:rgba(8,5,14,.72)}:is(#yrl,#yrl-in,#yrg) *{box-sizing:border-box;min-width:0}
:is(#yrl,#yrl-in,#yrg) .hd{display:flex;align-items:center;gap:14px;height:60px;padding:0 10px 0 20px;background:var(--hd);position:relative;overflow:hidden;white-space:nowrap}
:is(#yrl,#yrl-in,#yrg) .hd svg.fx{position:absolute;right:0;top:0;width:210px;height:100%}:is(#yrl,#yrl-in,#yrg) .hd b{font-size:20px;font-weight:800;position:relative;overflow:hidden;text-overflow:ellipsis}:is(#yrl,#yrl-in,#yrg) .hd span{font-size:15px;font-weight:600;position:relative;color:var(--r-hi,#fff)}
:is(#yrl,#yrl-in,#yrg) .hd .rd{margin-left:auto;font-size:20px;font-weight:800;background:var(--bg);padding:3px 12px;border-radius:6px}
:is(#yrl,#yrl-in,#yrg) button{font-family:inherit;font-size:15px;font-weight:700;line-height:1.2;color:var(--r-ink,#f3f1f6);background:var(--r-soft,#2c2833);border:1px solid var(--r-ln,#57505f);border-radius:8px;min-height:42px;padding:0 16px;cursor:pointer;white-space:nowrap;box-shadow:none;text-shadow:none;width:auto}
:is(#yrl,#yrl-in,#yrg) .hd button{position:relative;width:42px;padding:0;font-size:20px;background:var(--bg);border-color:transparent}
:is(#yrl,#yrl-in,#yrg) button:hover{border-color:var(--r-hi,#fff)}:is(#yrl,#yrl-in,#yrg) button:focus-visible,:is(#yrl,#yrl-in,#yrg) input:focus-visible{outline:3px solid var(--r-hi,#fff);outline-offset:2px}
:is(#yrl,#yrl-in,#yrg) .go{background:var(--hot);border-color:var(--hot);color:var(--r-on,#120a1a);min-width:104px}
:is(#yrl,#yrl-in,#yrg) .pl{background:var(--bg)}:is(#yrl,#yrl-in,#yrg) .pl svg{display:block;width:100%;touch-action:pan-y}:is(#yrl,#yrl-in,#yrg) .pl text{font-family:inherit}
:is(#yrl,#yrl-in,#yrg) .cap{min-height:54px;padding:8px 20px 14px;font-size:20px;font-weight:750;line-height:1.4;color:var(--hot);word-break:keep-all;transition:background-color .35s}:is(#yrl,#yrl-in,#yrg) .cap.win{background:var(--hot);color:var(--r-on,#120a1a);padding-top:11px;padding-bottom:11px;font-weight:850}
:is(#yrl,#yrl-in,#yrg) .rg{transform-box:fill-box;transform-origin:center;opacity:0}
:is(#yrl,#yrl-in,#yrg) .ctl,:is(#yrl,#yrl-in,#yrg) .chips{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:14px 20px 0}:is(#yrl,#yrl-in,#yrg) .ctl input{flex:1 1 180px;height:42px;margin:0;accent-color:var(--hot);cursor:pointer}
:is(#yrl,#yrl-in,#yrg) .chips{gap:8px}:is(#yrl,#yrl-in,#yrg) .chips button{display:flex;align-items:center;gap:8px;padding:0 12px;font-size:14px}:is(#yrl,#yrl-in,#yrg) .chips button[aria-pressed=true],:is(#yrl,#yrl-in,#yrg) .all[aria-pressed=true]{background:var(--r-soft,#4b4555);border-color:var(--r-hi,#fff)}
:is(#yrl,#yrl-in,#yrg) .chips i{width:13px;height:13px;border-radius:50%;flex:none}:is(#yrl,#yrl-in,#yrg) .nt{margin:0;padding:12px 20px 16px;color:var(--r-sub,#c6bfce);font-size:13px;word-break:keep-all}:is(#yrl,#yrl-in,#yrg) .wt{padding:56px 24px;text-align:center;font-size:17px;word-break:keep-all}
:is(#yrl,#yrl-in,#yrg) .hdg{transition:opacity .2s}@media(max-width:620px){:is(#yrl,#yrl-in,#yrg) .hd span:not(.rd),:is(#yrl,#yrl-in,#yrg) .hd .fx{display:none}:is(#yrl,#yrl-in,#yrg) .hd{padding-left:14px}:is(#yrl,#yrl-in,#yrg) .hd b,:is(#yrl,#yrl-in,#yrg) .hd .rd,:is(#yrl,#yrl-in,#yrg) .cap{font-size:17px}:is(#yrl,#yrl-in,#yrg) .cap,:is(#yrl,#yrl-in,#yrg) .ctl,:is(#yrl,#yrl-in,#yrg) .chips,:is(#yrl,#yrl-in,#yrg) .nt{padding-left:14px;padding-right:14px}}
@media(prefers-reduced-motion:reduce){:is(#yrl,#yrl-in,#yrg) .hdg{transition:none}}
#yrl-in .ctl,#yrg .ctl{padding-bottom:4px}`;
  const busy = () => { const m = Y.state.data && Y.state.data.liveMatch && Y.state.data.liveMatch.match; return !!(m && m.live && !m.done); };

  function open(S) {
    document.getElementById('yrl')?.close(); if (busy()) return null;
    css();
    const box = document.createElement('dialog'), back = document.activeElement; box.id = 'yrl'; box.setAttribute('aria-label', '순위 변화 그래프');
    let off = () => { }, timer = 0;
    box.addEventListener('close', () => { off(); clearTimeout(timer); box.remove(); if (back && back.isConnected) back.focus({ preventScroll: true }); });
    box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); box.close(); } });
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-x]')) box.close(); });
    const wait = t => { box.innerHTML = '<div class="hd"><b>순위 변화 그래프</b><span class="rd" hidden></span><button type="button" data-x aria-label="닫기" style="margin-left:auto">×</button></div><p class="wt" role="status">' + E(t) + '</p>'; };
    document.body.appendChild(box);
    let shown = false, m = Y.mods.race.fromReview(S);
    const go = () => { if (shown || !box.isConnected) return; m = Y.mods.race.fromReview(S); if (!m.reason) { shown = true; clearTimeout(timer); off = draw(box, m, S); } };
    if (m.reason) {
      wait('리그 전체 기록을 읽고 있어요.');
      // One read, as the recap does. No answer in ten seconds = say why.
      Y.mods.seasondata({ state: Y.state, redraw: go, final: () => false }).read(S, false);
      timer = setTimeout(() => { if (!shown && box.isConnected) wait(m.reason); }, 10000);
    } else go();
    box.showModal(); return box;
  }

  // opt (the recap page): { save: a picture of it }. There nothing starts by itself and the rivals stand back.
  let made = 0;
  function draw(box, m, S, opt) {
    const { us, big, look, main, rest } = clubs(m, S, opt && opt.tone), T = m.T, N = m.n, MO = moments(m, main), cid = 'yrlc' + ++made; let all = false, spot = -1, t = N - 1, on = false, raf = 0, prev = 0, hold = 0, G = null, round = -1, dead = false;
    paint(box, look);
    box.innerHTML = '<div class="hd"><svg class="fx" viewBox="0 0 210 60" preserveAspectRatio="none" aria-hidden="true">' + look.fx.replace(/yrlq/g, cid + 'q') + '</svg><b>' + E(opt ? '순위 변화 그래프' : m.division || '리그') + '</b><span>' + (opt ? E([m.division, m.season].filter(Boolean).join(' ')) : big ? '빅6 순위 변화' : '순위 경쟁 ' + main.length + '팀') + '</span><span class="rd"' + (opt ? ' style="margin-right:10px"' : '') + '></span>' + (opt ? '' : '<button type="button" data-x aria-label="닫기">×</button>') + '</div>' +
      '<div class="pl"><svg role="img"></svg><div class="cap" aria-live="polite"></div></div><div class="ctl"><button type="button" class="go">재생</button><input type="range" min="1" max="' + N + '" step="1" aria-label="라운드 이동">' + (opt ? '<button type="button" class="sv">그림으로 저장</button></div>' : '<button type="button" class="all" aria-pressed="false">나머지 팀도 보기</button></div>' +
      '<div class="chips" role="group" aria-label="한 팀만 밝게 보기">' + main.map(r => '<button type="button" data-i="' + r.i + '" aria-pressed="false"><i style="background:' + r.c + '"></i>' + E(r.name) + '</button>').join('') + '</div>' +
      '<p class="nt">우리 팀 경기일 기준이에요. 중간 순위는 승점, 골 차, 득점 순으로 다시 셌어요.</p>');
    const q = s => box.querySelector(s), svg = q('.pl svg'), cap = q('.cap'), rg = q('.ctl input'), btn = q('.go'), rd = q('.rd'), pics = {};
    if (!opt && !rest.length) q('.all').hidden = true;
    crests(main, us, (r, src) => { if (dead) return; pics[r.i] = src; const e = svg.querySelector('[data-h="' + r.i + '"] .bd'); if (e) e.innerHTML = badge(r); });
    const badge = r => crest(r, G.R + (r.i ? 0 : 2), pics[r.i]);
    function build() {
      const W = Math.round(svg.parentNode.clientWidth); if (!W) return; const s = W < 620, H = Math.round(opt ? clamp(W * .42, 300, 600) : clamp(Math.min(W * .47, innerHeight - (s ? 330 : 310)), 300, 720)), l = s ? 34 : 88, longest = Math.max(...main.map(r => r.name.length * (/[가-힣]/.test(r.name) ? 1 : .6))), r = s ? clamp(longest * 12 + 34, 80, 130) : clamp(longest * 16 + 96, 150, 270), top = 30, b = 32;
      const L = all ? main.concat(rest) : main, sc = scale(L, T.length, all), X = i => l + 16 + i * (W - l - r - 16) / (N - 1), one = (H - top - b - 14) / sc.total, Yy = v => top + sc.y(v) * one, R = clamp(one * .5, s ? 8 : 9, s ? 12 : 16);
      G = { X, Y: Yy, R, l: X(0), w: X(1) - X(0), W, s };
      let o = ''; const zones = []; T.forEach(t => { const n = ZONE(t.zone || ''), z = zones[zones.length - 1]; if (z && z.n === n) z.b = t.pos; else zones.push({ n, a: t.pos, b: t.pos }); });
      for (const z of zones) { if (!z.n || z.a > sc.hi) continue; const y0 = z.a === 1 ? Yy(1) - Math.min(one * .5, 18) : (Yy(z.a) + Yy(z.a - 1)) / 2, e = Math.min(z.b, sc.hi), y1 = e < sc.hi ? (Yy(e) + Yy(e + 1)) / 2 : Yy(e) + Math.min(one * .5, 14); o += '<rect x="' + l + '" y="' + y0.toFixed(1) + '" width="' + (W - l) + '" height="' + (y1 - y0).toFixed(1) + '" fill="' + (look.hi || '#fff') + '" opacity="' + (z.a === 1 ? .1 : .05) + '"/>' + (s || y1 - y0 < 13 ? '' : '<text x="12" y="' + ((y0 + y1) / 2 + 5).toFixed(1) + '" font-size="14" font-weight="700" fill="' + (look.sub || (look.ink || '#e6dcf2')) + '">' + z.n + '</text>'); }
      let last = -99; for (let v = 1; v <= sc.hi; v++) { const y = Yy(v); let next = v + 1; while (next <= sc.hi && !sc.named(next)) next++; if (y - last < 14.5 || !sc.named(v) && next <= sc.hi && Yy(next) - y < 14.5) continue; last = y; o += '<text data-p="' + v + '" x="' + (l - 8) + '" y="' + (y + 5).toFixed(1) + '" text-anchor="end" font-size="14" fill="' + (look.sub || '#cdbfe0') + '">' + v + '</text>'; }
      for (const v of [1, 10, 20, 30, 40, N].filter((v, i, A) => v <= N && A.indexOf(v) === i && (v === N || v < N - (s ? 6 : 4)))) o += '<text x="' + X(v - 1).toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-size="13" fill="' + (look.sub || '#cdbfe0') + '">' + v + (s ? '' : '라운드') + '</text>';
      for (const r of L) { r.y = r.at.map(Yy); r.m = slope(r.y); }
      const line = r => { let d = 'M' + X(0).toFixed(1) + ' ' + r.y[0].toFixed(1), w = X(1) - X(0); for (let i = 1; i < N; i++) d += r.y[i] === r.y[i - 1] ? 'H' + X(i).toFixed(1) : 'C' + (X(i - 1) + w / 3).toFixed(1) + ' ' + (r.y[i - 1] + r.m[i - 1] / 3).toFixed(1) + ' ' + (X(i) - w / 3).toFixed(1) + ' ' + (r.y[i] - r.m[i] / 3).toFixed(1) + ' ' + X(i).toFixed(1) + ' ' + r.y[i].toFixed(1); return d; };
      const dim = r => spot >= 0 && r.i !== spot && r.i, back = r => r.i === spot ? 2 : r.i ? 0 : 1, order = main.slice().reverse().sort((a, b) => back(a) - back(b));
      o += '<defs><clipPath id="' + cid + '"><rect x="0" y="0" height="' + H + '" width="0"/></clipPath></defs><g clip-path="url(#' + cid + ')" fill="none" stroke-linejoin="round" stroke-linecap="round">' + (all ? rest.map(r => '<path d="' + line(r) + '" stroke="' + r.c + '" stroke-width="1.3" opacity=".45"/>').join('') : '') + order.map(r => '<path d="' + line(r) + '" stroke="' + r.c + '" stroke-width="' + (r.i === spot ? 5 : r.i ? (opt ? 2.5 : 3) : 6) + '" opacity="' + (dim(r) ? .25 : opt && r.i ? .5 : 1) + '"/>').join('') + '</g>' +
        order.map(r => '<g data-h="' + r.i + '" class="hdg" opacity="' + (dim(r) ? .4 : 1) + '">' + (r.i ? '' : '<circle class="rg" r="' + (R + 2) + '" fill="none" stroke="' + look.hot + '" stroke-width="3"/>') + '<g class="bd"></g><text x="' + (R + 9) + '" y="5" font-size="' + (s ? 13 : r.i ? 15 : 17) + '" font-weight="' + (r.i ? 650 : 850) + '" fill="' + (r.i ? (look.ink || '#f3f1f6') : look.hot) + '" stroke="' + look.bg + '" stroke-width="4" paint-order="stroke">' + E(r.name) + (s ? '' : ' <tspan font-weight="500" fill="' + (look.sub || '#d9cfe6') + '" font-size="14"></tspan>') + '</text></g>').join('');
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.height = H + 'px'; svg.innerHTML = o; G.clip = svg.querySelector('clipPath rect'); G.heads = main.map(r => svg.querySelector('[data-h="' + r.i + '"]')); G.pts = G.heads.map(h => h.querySelector('tspan')); main.forEach(r => { G.heads[r.i].querySelector('.bd').innerHTML = badge(r); }); G.nums = [...svg.querySelectorAll('[data-p]')]; round = -1; put();
    }
    function put() {
      if (!G) return; const x = G.X(t), i = Math.round(t); G.clip.setAttribute('width', x.toFixed(1)); main.forEach(r => G.heads[r.i].setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + at(r.y, r.m, t).toFixed(1) + ')'));
      let c = null; for (const o of MO) if (o.r <= t + .01) c = o;
      // Long after a moment its words no longer fit the picture: say where we stand instead.
      const F = m.frames[i], w = c && (c.end || i - c.r < 5 || MO.some(o => o.r - i === 1)) ? c.t : i === round ? cap.textContent : (i + 1) + '라운드, ' + (main[0].at[i] === 1 ? '1위를 지키고 있어요' : main[0].at[i] + '위예요. 1위와 ' + (F.rows[0].pts - F.pts ? F.rows[0].pts - F.pts + '점 차' : '승점이 같아요')); if (cap.textContent !== w) cap.textContent = w; cap.classList.toggle('win', !!(c && c.win && t >= N - 1));
      btn.textContent = still.matches ? '한 라운드씩' : on ? '멈추기' : t >= N - 1 ? '재생' : '이어서 재생'; if (i === round) return; round = i;
      main.forEach(r => { if (G.pts[r.i]) G.pts[r.i].textContent = r.pts[i] + '점'; }); G.nums.forEach(e => { const o = +e.dataset.p === main[0].at[i]; e.setAttribute('fill', o ? look.hot : (look.sub || '#cdbfe0')); e.setAttribute('font-weight', o ? 850 : 500); }); rd.textContent = (i + 1) + '라운드'; rg.value = i + 1; rg.setAttribute('aria-valuetext', (i + 1) + '라운드');
      if (!on) svg.setAttribute('aria-label', (i + 1) + '라운드 순위. ' + main.slice().sort((a, b) => a.at[i] - b.at[i]).map(r => r.name + ' ' + r.at[i] + '위').join(', '));
    }
    // A ring round our crest at every stop and at the end.
    const ring = () => { const e = svg.querySelector('.rg'); if (e && e.animate && !still.matches) e.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(2.4)', opacity: 0 }], { duration: 950, easing: 'ease-out' }); };
    const stop = () => { on = false; cancelAnimationFrame(raf); round = -1; if (!dead) put(); }, set = v => { on = false; cancelAnimationFrame(raf); round = -1; t = clamp(v, 0, N - 1); put(); };
    function step(n) {
      if (!on || dead) return; if (document.hidden || opt && !box.getClientRects().length) return stop(); if (busy()) return opt ? stop() : box.close();
      const dt = Math.min(60, n - prev); prev = n;
      if (n >= hold) { const o = t; t = Math.min(N - 1, t + dt / 1000 * N / 15); const h = MO.find(x => x.r > o && x.r <= t && !x.end); if (h) { t = h.r; hold = n + 1300; ring(); } put(); }
      if (t >= N - 1) { stop(); return ring(); } raf = requestAnimationFrame(step);
    }
    function play() { if (still.matches) return set(t >= N - 1 ? 0 : Math.floor(t) + 1); if (t >= N - 1) t = 0; on = true; if (opt) opt.alone(); round = -1; prev = performance.now(); hold = prev + 600; put(); raf = requestAnimationFrame(step); }
    btn.onclick = () => on ? stop() : play(); rg.oninput = () => set(rg.value - 1);
    svg.onpointermove = e => { if (on || !G || e.pointerType === 'touch') return; const b = svg.getBoundingClientRect(), v = Math.round((e.clientX - b.left - G.l) / G.w); if (v >= 0 && v < N && v !== t) set(v); }; svg.onpointerleave = () => { if (!on && t !== N - 1 && document.activeElement !== rg) set(N - 1); };
    if (opt) q('.sv').onclick = e => { stop(); opt.save(box, e.currentTarget, rd.textContent); };
    else {
      q('.chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; spot = spot === +b.dataset.i ? -1 : +b.dataset.i; box.querySelectorAll('.chips button').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.i === spot))); build(); };
      q('.all').onclick = e => { all = !all; e.currentTarget.setAttribute('aria-pressed', String(all)); build(); };
    }
    let w = 0; const see = new ResizeObserver(() => { const k = svg.parentNode.clientWidth * 10000 + innerHeight; if (k !== w) { w = k; build(); } }); see.observe(svg.parentNode); const size = () => { w = 0; build(); }; window.addEventListener('resize', size);
    build(); if (opt) return { stop, off() { dead = true; on = false; cancelAnimationFrame(raf); see.disconnect(); window.removeEventListener('resize', size); } };
    if (!still.matches) play(); setTimeout(() => btn.isConnected && btn.focus({ preventScroll: true }), 0);
    return () => { dead = true; on = false; cancelAnimationFrame(raf); see.disconnect(); window.removeEventListener('resize', size); };
  }
  Y.mods.rankline = { open, draw, css, CSS, clubs, paint, crests, crest, slope, at, busy, zone: ZONE, _t: { pick, moments, scale, at, slope } };
})();
