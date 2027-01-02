/* season-half-v1 (jacob 01-02 "ㅇㅋ ㄱㄱ 우선 만들어바"): the 몇 명이면 될까 look of the 시즌 결산. The season is a question you answer by hand: press a player and his
   goals fall into the net. Goals and assists are those of the squad list (every competition), so an opponent's own goal is not among them.
   시즌 전체 and every chapter asked by name are the map of mod-seasonzoom.js. Loaded only when this look is chosen (RV_LOOKS in mod-seasonpages.js). */
(function () {
  'use strict';
  window.YG.mods.seasonhalf = function (H) {
    const Z = window.YG.mods.seasonzoom(H), { know, dims, frame, settle, face, h2, bar } = Z.kit, K = H.sum, { E, sum, num, sn, nm, jo } = K, state = H.state;
    const PAL = ['#ffd23f', '#ff8a5c', '#7cc4ff', '#b6f09c', '#f5a3d7', '#c9b6ff', '#ffe9b0', '#8fe3d6', '#e7b48b', '#d6dde8', '#fff', '#ffb02e', '#6fd08c', '#ff6f91', '#9db7ff', '#d9f26b'], f1 = v => (+v).toFixed(1), PART = { .5: '절반', .75: '4분의 3', 1: '전부' };
    let last = null;

    // who stands on the pitch: the season's best eleven in its own shape; everybody else who scored or helped sits on the bench
    function men(c) {
      let R = []; try { R = H.xiLayout((H.bestXi(c.S) || []).filter(s => s && s.best), s => s); } catch (_) { }
      const xi = R.flatMap((L, r) => L.map(q => ({ p: q.it.best, x: q.x, y: R.length > 1 ? 9 + r * 80 / (R.length - 1) + (q.deep ? 3 : 0) : 50 }))), on = new Set(xi.map(m => m.p));
      const rest = c.sq.filter(p => !on.has(p) && (p.goals > 0 || p.assists > 0)).sort((a, b) => (b.goals || 0) - (a.goals || 0) || (b.assists || 0) - (a.assists || 0));
      return { xi, rest, all: xi.map(m => m.p).concat(rest) };
    }
    const val = (p, k) => +p[k] || 0;
    function few(M, k, part) { const t = sum(M.all, p => val(p, k)), need = Math.ceil(t * part), o = []; let s = 0; for (const p of M.all.slice().sort((a, b) => val(b, k) - val(a, k))) { if (s >= need || !val(p, k)) break; o.push(p.name); s += val(p, k); } return o; }
    function memo(c, M) { const s = c.season + c.club; if (!state.hf || state.hf.s !== s) { const k = sum(M.all, p => val(p, 'goals')) ? 'goals' : 'assists'; state.hf = { s, k, part: .5, on: few(M, k, .5) }; } return state.hf; }

    function pitch(c, M, q, w, h) {
      const n = M.rest.length, cl = Math.max(1, Math.min(n, Math.floor((w - 40) / 104))), rw = n ? Math.ceil(n / cl) : 0, bh = n ? 44 + rw * 76 : 0, ph = h - bh - (n ? 14 : 0), z = Math.min(88, ph * .115), fx = w - 40;
      const man = (p, st, z2) => { const i = q.on.indexOf(p.name), v = val(p, q.k); return '<button type="button" data-hf="' + E(p.name) + '" aria-pressed="' + (i >= 0) + '" class="' + (i >= 0 ? 'on' : '') + '" aria-label="' + E(p.name + ' ' + v + (q.k === 'goals' ? '골' : '도움')) + '" style="' + st + ';--k:' + PAL[Math.max(0, i) % PAL.length] + '">' + face(p, z2, '#6f9a82', '#dff0e6') + '<span>' + nm(sn(p), 116, 18, .8) + ' <b>' + v + '</b></span></button>'; };
      return '<div class="hP" style="height:' + f1(ph) + 'px"><svg viewBox="0 0 800 800" preserveAspectRatio="none" aria-hidden="true"><path d="M2 2h796v796H2zM2 400h796M220 2v118h360V2M220 798V680h360v118" vector-effect="non-scaling-stroke"/></svg><i></i>' + M.xi.map(m => man(m.p, 'left:' + f1(m.x) + '%;top:' + f1(m.y) + '%', z)).join('') + '</div>' + (n ? '<div class="hB" style="height:' + bh + 'px"><p>교체로 나온 선수와 나머지</p><div style="grid-template-columns:repeat(' + cl + ',1fr)">' + M.rest.map(p => man(p, '', 44)).join('') + '</div></div>' : '');
    }
    function panel(c, M, q, w, h, drop) {
      const u = q.k === 'goals' ? '골' : '도움', t = sum(M.all, p => val(p, q.k)), P = q.on.map(n => M.all.find(p => p.name === n)).filter(Boolean), s = sum(P, p => val(p, q.k)), need = Math.ceil(t * q.part), W = PART[q.part], seg = (a, L) => '<div class="hS" role="group">' + L.map(x => '<button type="button" data-' + a + '="' + x[0] + '" aria-pressed="' + (q[a === 'hk' ? 'k' : 'part'] === x[0]) + '">' + x[1] + '</button>').join('') + '</div>';
      const top = '<div class="zr" style="justify-content:space-between;gap:12px;flex-wrap:wrap">' + seg('hk', [['goals', '골'], ['assists', '도움']]) + seg('hp', [[.5, '절반'], [.75, '4분의 3'], [1, '전부']]) + '</div>';
      if (!t) return top + '<h1>아직 ' + (q.k === 'goals' ? '골이' : '도움이') + ' 없어요</h1><p class="hE">' + (q.k === 'goals' ? '첫 골이 나오면 골대가 채워지기 시작해요.' : '첫 도움이 나오면 골대가 채워지기 시작해요.') + '</p>';
      const who = P.length === 1 ? jo(sn(P[0]), '이', '가') + ' 혼자' : P.length + '명이', say = s >= need ? [who + ' 팀 ' + u + '의', q.part === 1 ? '전부를 만들었어요' : s === t * q.part ? jo(W, '을', '를') + ' 만들었어요' : W + ' 넘게 만들었어요'] : [W + '까지', need - s + u + (s ? ' 더' : '') + ' 필요해요'];
      const B = []; P.forEach((p, i) => { for (let n = 0; n < val(p, q.k); n++) B.push([PAL[i % PAL.length], p.name]); });
      const ih = h - 48 - 128 - 92 - 84 - 64 - 30, iw = w - 20; let z = 58, cl = 1; for (; z > 13; z--) { cl = Math.floor(iw / z); if (Math.ceil(t / cl) * z <= ih) break; } cl = Math.min(cl, t); const g = Math.max(3, z * .14); let k = 0;
      const N1 = P.map(p => c.money.arr.find(a => c.who(a.player) === p)).filter(Boolean), fee = sum(N1, a => +a.amount || 0), leg = P.filter(p => val(p, q.k)), lz = 12;
      return top + '<h1>' + say.map(x => E(x)).join('<br>') + '</h1><div class="hN" style="height:' + f1(Math.ceil(t / cl) * z + 20) + 'px"><div style="grid-template-columns:repeat(' + cl + ',1fr)">' + Array.from({ length: t }, (_, i) => '<i class="' + (i === need - 1 && q.part < 1 ? 'hf ' : '') + (B[i] && B[i][1] === drop ? 'dr' : '') + '" style="height:' + f1(z - g) + 'px;width:' + f1(z - g) + 'px;margin:' + f1(g / 2) + 'px auto' + (B[i] ? ';background:' + B[i][0] + ';border-color:' + B[i][0] + (B[i][1] === drop ? ';animation-delay:' + Math.min(k++ * 28, 600) + 'ms' : '') : '') + '"></i>').join('') + '</div></div>' +
        '<div class="zr hT"><p><b>' + s + '</b>/' + t + u + '</p><p><b>' + Math.round(100 * s / t) + '%</b></p><p class="sm">' + (N1.length ? '새로 온 선수 ' + N1.length + '명' + (fee > 0 ? '<br>이적료 ' + E(H.money(c.S, fee)) : '') : '새로 온 선수 없이') + '</p></div>' +
        '<div class="hL">' + (leg.length ? leg.slice(0, lz).map((p, i) => '<span><i style="background:' + PAL[P.indexOf(p) % PAL.length] + '"></i>' + E(sn(p)) + ' ' + val(p, q.k) + '</span>').join('') + (leg.length > lz ? '<span>그 밖에 ' + (leg.length - lz) + '명</span>' : '') : '<span>왼쪽에서 선수를 눌러 보세요</span>') + '</div>' +
        '<div class="zr hG"><button type="button" class="go" data-hf-few>가장 적은 인원 찾기</button>' + (c.money.join.length ? '<button type="button" data-hf-new>새로 온 선수만</button>' : '') + '<button type="button" data-hf-no>비우기</button></div>' + (q.k === 'goals' && c.me.gf > 0 ? '<p class="hE s">선수들이 모든 대회에서 넣은 골이에요. 상대 자책골은 빠져요.</p>' : '<p class="hE s">모든 대회의 도움이에요.</p>');
    }
    function parts(c, D, drop) {
      const M = men(c), q = memo(c, M), lw = Math.round(D.W * .53), rw = D.W - lw - 88;
      return { M, q, lw, rw, l: () => pitch(c, M, q, lw - 44, D.H - 44), r: d => panel(c, M, q, rw, D.H - 72, d) };
    }
    function page(S, key, info, w) {
      if (key !== 'home') return Z.page(S, key, info, w);
      const D = dims(w, bar()), c = know(S, 'home'); if (!window.YG.mods.recapbold) H.load('recapbold', () => { });
      if (!c.sq.length || !(c.n > 0) && !c.played) return frame(D, 'ss-half', '<div class="hZ">' + h2('아직 골이 나오기 전이에요', D.W - 200, 54) + '<p>시즌이 시작되면 몇 명이 팀의 골을 만들었는지 여기에서 골라 볼 수 있어요.</p></div>', w);
      const X = parts(c, D); if (!w) last = { S, c, D, X };
      return frame(D, 'ss-half', '<div class="hA" style="width:' + (X.lw - 44) + 'px">' + X.l() + '</div><div class="hR" style="width:' + X.rw + 'px">' + X.r() + '</div>', w);
    }
    function run(v, mode) {
      const box = v.querySelector('.zs.ss-half'); if (!box) return Z.run(v, mode); if (!last || mode === 'shot') return;
      const { S, D } = last; if (!settle(v, D, () => { const t = document.createElement('template'); t.innerHTML = page(S, 'home', {}); box.replaceWith(t.content.firstChild); run(v); })) return;
      if (!box.querySelector('.hR')) return; const { c, X } = last, { M, q } = X; let job = 0;
      const draw = (drop, focus) => {
        const r = box.querySelector('.hR'), f = focus && document.activeElement && r.contains(document.activeElement) ? [...document.activeElement.attributes].find(a => /^data-h/.test(a.name)) : null; r.innerHTML = X.r(drop);
        box.querySelectorAll('[data-hf]').forEach(b => { const i = q.on.indexOf(b.dataset.hf), p = M.all.find(p => p.name === b.dataset.hf); b.classList.toggle('on', i >= 0); b.setAttribute('aria-pressed', i >= 0); b.style.setProperty('--k', PAL[Math.max(0, i) % PAL.length]); b.querySelector('span:last-child b').textContent = val(p, q.k); b.setAttribute('aria-label', p.name + ' ' + val(p, q.k) + (q.k === 'goals' ? '골' : '도움')); });
        if (f) r.querySelector('[' + f.name + (f.value ? '="' + f.value + '"' : '') + ']')?.focus();
      };
      const fill = L => { const id = ++job; q.on = []; if (matchMedia('(prefers-reduced-motion:reduce)').matches) { q.on = L; draw('', 1); return; } draw('', 1); L.forEach((n, i) => setTimeout(() => { if (id !== job || !box.isConnected) return; q.on = L.slice(0, i + 1); draw(n, 1); }, 240 * (i + 1))); };
      box.onclick = e => {
        const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const d = b.dataset;
        if (d.hf != null) { job++; const on = q.on.includes(d.hf); q.on = on ? q.on.filter(n => n !== d.hf) : q.on.concat(d.hf); draw(on ? '' : d.hf); }
        else if (d.hk) { job++; q.k = d.hk; draw('', 1); } else if (d.hp) { job++; q.part = +d.hp; draw('', 1); }
        else if (d.hfFew != null) fill(few(M, q.k, q.part)); else if (d.hfNew != null) fill(c.money.join.filter(p => M.all.includes(p)).map(p => p.name)); else if (d.hfNo != null) { job++; q.on = []; draw('', 1); }
      };
    }
    return { page, run, css: K.css('hf-on') + Z.base + CSS };
  };
  const CSS = `
article.ss-half.zs{background:#0d3a2a;color:#fff}.ss-half .hA{position:absolute;left:22px;top:22px;bottom:22px}.ss-half .hP{position:relative;background:repeating-linear-gradient(#1b5c43 0 12.5%,#1f664b 12.5% 25%);border-radius:16px;overflow:hidden}.ss-half .hP>svg{position:absolute;inset:18px;width:calc(100% - 36px);height:calc(100% - 36px)}.ss-half .hP>svg path{fill:none;stroke:#ffffff59;stroke-width:3}.ss-half .hP>i{position:absolute;left:50%;top:50%;width:170px;height:170px;margin:-85px;border:3px solid #ffffff59;border-radius:50%}
#view-review .zs.ss-half button,.rv-shot .ss-half button{all:unset;box-sizing:border-box;cursor:pointer;white-space:nowrap}#view-review .zs.ss-half button:focus-visible{outline:3px solid #ffd23f;outline-offset:3px;border-radius:12px}
#view-review .zs.ss-half .hP button,.rv-shot .ss-half .hP button{position:absolute;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:5px}.ss-half [data-hf] .zf{transition:transform .2s;box-shadow:0 0 0 3px #ffffff80}.ss-half [data-hf]:hover .zf{transform:scale(1.07)}.ss-half [data-hf].on .zf{box-shadow:0 0 0 6px var(--k)}.ss-half [data-hf]>span:last-child{background:#0b2a1f;color:#fff;border-radius:8px;padding:2px 10px;font-size:18px;font-weight:600}.ss-half [data-hf] b{font-weight:800}.ss-half [data-hf].on>span:last-child{background:var(--k);color:#10231b;font-weight:700}
.ss-half .hB{margin-top:14px;background:#0a2d21;border-radius:16px;padding:12px 20px}.ss-half .hB p{font-size:18px;font-weight:600;line-height:1.3;color:#cfe3d9}.ss-half .hB>div{display:grid;margin-top:6px}#view-review .zs.ss-half .hB button,.rv-shot .ss-half .hB button{display:flex;flex-direction:column;align-items:center;gap:4px;height:76px;min-width:0}.ss-half .hB .on .zf{box-shadow:0 0 0 4px var(--k)}.ss-half .hB [data-hf]>span:last-child{font-size:16px;padding:1px 7px}
.ss-half .hR{position:absolute;right:44px;top:36px;bottom:36px;display:flex;flex-direction:column}.ss-half .hS{display:flex;gap:4px;background:#0a2d21;border-radius:14px;padding:4px}#view-review .zs.ss-half .hS button,.rv-shot .ss-half .hS button{height:40px;line-height:40px;padding:0 16px;border-radius:10px;font-size:18px;font-weight:600;color:#dbeae3}#view-review .zs.ss-half .hS [aria-pressed=true],.rv-shot .ss-half .hS [aria-pressed=true]{background:#fff;color:#10231b;font-weight:800}
.ss-half.zs h1{font-size:45px;margin-top:18px}.ss-half .hN{margin-top:18px;border:6px solid #fff;border-bottom:0;border-radius:6px 6px 0 0;padding:10px 4px 0;background:repeating-linear-gradient(45deg,#ffffff12 0 2px,#0000 2px 13px),repeating-linear-gradient(-45deg,#ffffff12 0 2px,#0000 2px 13px)}.ss-half .hN>div{display:grid}.ss-half .hN i{display:block;border:2px solid #ffffff66;border-radius:50%;box-sizing:border-box}.ss-half .hN i.hf{outline:4px solid #fff;outline-offset:2px}.ss-half .hN i.dr{animation:hfin .42s cubic-bezier(.2,1.3,.4,1) both}@keyframes hfin{from{transform:translateY(-90px);opacity:0}}
.ss-half .hT{justify-content:space-between;margin-top:14px;font-size:22px;font-weight:600;white-space:nowrap}.ss-half .hT b{font-size:50px;letter-spacing:-.04em;line-height:1.1}.ss-half .hT .sm{font-size:18px;text-align:right;line-height:1.35}.ss-half .hL{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:10px;font-size:18px;font-weight:600}.ss-half .hL span{display:flex;align-items:center;gap:7px;white-space:nowrap}.ss-half .hL i{width:16px;height:16px;border-radius:50%}
.ss-half .hG{gap:10px;margin-top:auto;padding-top:14px;flex-wrap:wrap}#view-review .zs.ss-half .hG button,.rv-shot .ss-half .hG button{height:48px;line-height:48px;padding:0 20px;border-radius:12px;background:#1b5c43;color:#fff;font-size:18px;font-weight:700}#view-review .zs.ss-half .hG button:hover{background:#26775a}#view-review .zs.ss-half .hG .go,.rv-shot .ss-half .hG .go{background:#ffd23f;color:#1b1500}#view-review .zs.ss-half .hG .go:hover{background:#ffe17d}.ss-half .hE{font-size:21px;margin-top:14px;color:#dbeae3}.ss-half .hE.s{font-size:17px;margin-top:10px}
.ss-half .hZ{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:18px;font-size:24px}@media(prefers-reduced-motion:reduce){.ss-half *{animation:none!important;transition:none!important}}
`;
})();
