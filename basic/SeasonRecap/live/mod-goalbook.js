/* 야고비 · 골 사진 · 이달의 골 · 올해의 골 (mod-goalbook.js, goal-photo-v1 · goal-month-v1; jacob 12-26 "셋다")
 *   사진: 우리 골 순간 FM 화면 한 장. 파일은 DLL(GoalShot)이 %LOCALAPPDATA%\Yagobi\goals에 두고 /img/goal/<이름>으로 준다. 목록은 careerKey 'gshot'
 *         (mod-goalclip이 새 골 기록과 같이 적는다). 여기서는 경기 리포트의 작은 사진, 기록실의 최근 골 넷, 큰 보기를 그린다.
 *   골 극장 (goal-hall-v1, jacob 12-28): 모아 둔 골 전부는 mod-goalhall.js가 이어서 재생한다.
 *   이달의 골: 모아 둔 골 2D 기록(mod-goalclip)에서 그달 우리 골 셋을 고른다. 패스 수, 슛 거리, 그 골이 경기에 준 의미로 셈한다. 고를 것도 누를 것도 없다.
 *         결과는 careerKey 'gomonth'에 달마다 한 번 적는다 (2D 기록은 최근 150골만 남으므로 뽑힌 골은 지우지 않게 표시한다).
 *   큰 보기 (goal-film-v1, jacob 12-28): 열면 골 장면이 바로 움직인다. FM 화면 영상(mod-goalfilm), 없으면 2D 기록, 둘 다 없으면 사진.
 * 누가 열 때만 불러온다. 타이머 없음, FM에 보내는 것 없음. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || !Y.mods || Y.mods.goalbook) return;
  const e = Y.esc, U = window.YG_COH(), day = s => String(s || '').slice(0, 10), sur = n => Y.lastName(Y.cleanName(n || ''));
  const load = (d, k, or) => U.loadJson(U.careerKey(d, k), or) || or, save = (d, k, v) => U.saveJson(U.careerKey(d, k), v);
  const src = n => '/img/goal/' + String(n).split('/').map(encodeURIComponent).join('/');
  const md = s => (+s.slice(5, 7)) + '월 ' + (+s.slice(8, 10)) + '일';
  const seasonOf = s => { const y = +s.slice(0, 4), a = +s.slice(5, 7) >= 7 ? y : y - 1; return a + '/' + String(a + 1).slice(-2); };
  const min = t => { const m = /^(\d+)(?:\s*\+\s*(\d+)|:\d\d)?/.exec(String(t || '').trim()); return !m ? '' : /:/.test(t) ? String(+m[1] + 1) : m[2] ? m[1] + '+' + m[2] : m[1]; };
  const games = d => { try { return Y.mcStore(d).list || []; } catch (_) { return []; } };
  const nm = s => Y.cleanName(s || '');
  const gameOf = (d, x) => games(d).find(r => day(r.date) === day(x.d || x.date) && nm(r.home) === nm(x.h || x.home) && nm(r.away) === nm(x.a || x.away));
  // The match just followed, until FM's report files it: its goals already have names (jacob 12-28: '15′ 우리 골' three times under the 3-2). Shown, not saved.
  const followed = x => { const K = Y.state && Y.state.mcLiveMem && Y.state.mcLiveMem.L, q = String(K && K.id || '').split('|'); return q.length > 2 && day(q[0]) === day(x.d || x.date) && nm(q[1]) === nm(x.h || x.home) && nm(q[2]) === nm(x.a || x.away) ? K : null; };
  function eventOf(r, x) {
    const L = (r && r.ev || []).filter(v => v && (v.k === 'goal' || v.k === 'og') && !!v.home === (x.side === 'h'));
    const by = L.filter(v => { const s = /^(\d+)\s*[-–:]\s*(\d+)$/.exec(v.sc || ''); return s && +s[1] === +x.hs && +s[2] === +x.as; });
    if (by.length === 1) return by[0];
    const t = parseInt(min(x.t || x.min), 10), near = L.filter(v => Math.abs(parseInt(v.t, 10) - t) <= 1);
    return near.length === 1 ? near[0] : null;
  }
  const mineHome = (d, x) => x.mh != null ? !!x.mh : x.side === 'h';

  // ── photos ───────────────────────────────────────────────────
  // The scorer is not known yet when the picture is filed; it is filled in once, the first time the match is on record.
  // m: the minute as FM's report writes it ("45+3"); the clock at the goal said 48.
  const added = x => { const t = parseInt(min(x.t), 10); return t > 45 && t < 62 || t > 90; };
  const named = (x, v) => ({ ...x, w: sur(v.who), o: v.og ? 1 : 0, p: v.ast ? sur(v.ast) : x.p, m: /\+/.test(v.tx || '') ? min(v.tx) : '' });
  function photos(d) {
    const L = load(d, 'gshot', []); let ch = false;
    if (!Array.isArray(L)) return [];
    L.forEach(x => { if (x.w != null && (x.m != null || !added(x))) return; const v = eventOf(gameOf(d, x), x); if (v && v.who) { Object.assign(x, named(x, v)); ch = true; } });
    if (ch) save(d, 'gshot', L);
    const now = day(d.gameDate);   // an older save was loaded: goals of days that have not come yet stay out
    /* today's match still to be played (the save was opened again before it): its goals have not come either. A match seen live in the last ten minutes has been played, whatever FM's fixture list still says */
    const lm = d.liveMatch && d.liveMatch.match, sl = Y.state && Y.state.mcSeenLive, just = sl && Date.now() - (sl.at || 0) < 600000 ? sl.id : '', ahead = x => x.d === now && !(lm && (lm.live || lm.done)) && String(just).slice(0, 10) !== x.d && (d.next || []).some(g => g && day(g.date) === now && (nm(g.opp) === nm(x.h) || nm(g.opp) === nm(x.a)));
    return L.filter(x => !now || x.d <= now && !ahead(x)).map(x => { if (x.w != null) return x; const v = eventOf(followed(x), x); return v && v.who ? named(x, v) : x; }).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (+b.hs + +b.as) - (+a.hs + +a.as)));
  }
  const line = x => (min(x.m || x.t) ? min(x.m || x.t) + '′ ' : '') + (x.w ? x.w : '우리 골') + (x.o ? ' (자책)' : '');
  const thumb = (x, i, sub) => '<button type="button" class="gb-t" data-gbp="' + e(x.n) + '" title="골 장면 보기"><img src="' + src(x.n) + '" alt="' + e(line(x) + ' 골 순간') + '" loading="lazy" decoding="async"><span><b>' + e(line(x)) + '</b>' + (sub ? '<small>' + e(sub) + '</small>' : '') + '</span></button>';
  const versus = x => { const home = x.side === 'h'; return (home ? x.a : x.h) + ' ' + (home ? x.hs + '-' + x.as : x.as + '-' + x.hs); };
  function thumbs(d, date, r) {
    const L = photos(d).filter(x => x.d === day(date)).reverse().map(x => { const v = x.w ? null : eventOf(r, x); return v && v.who ? named(x, v) : x; }); if (!L.length) return '';
    css(); return '<div class="gb-row gb-rep">' + L.map((x, i) => thumb(x, i, x.hs + '-' + x.as)).join('') + '</div>';
  }
  function album(d) {
    const L = photos(d); if (!L.length) return '';
    css(); const now = L.filter(x => seasonOf(x.d) === d.season).length;
    const id = 'gb' + (++seq); setTimeout(() => Y.loadMod('goalhall', () => { const x = document.getElementById(id); if (x) Y.mods.goalhall.fill(d, x).catch(er => U.diag('goalbook', er)); }, () => { }), 0);
    return '<section id="' + id + '" class="d-panel gb-album' + (L.length < 4 ? ' few' : '') + '"><header><h3>골 극장</h3><span>' + (now ? '이번 시즌 담긴 골 ' + now + '개' : '담긴 골 ' + L.length + '개') + '</span>' + '<button type="button" data-gball>이어 보기 ›</button>' + '</header><div class="gb-row">' + L.slice(0, 4).map((x, i) => thumb(x, i, md(x.d) + ' ' + versus(x))).join('') + '</div></section>';
  }
  let V = null;
  const drop = v => { cancelAnimationFrame(v.raf); v.el.remove(); if (v.url) URL.revokeObjectURL(v.url); };
  function shut() { if (!V) return; drop(V); const t = V.from; V = null; if (t && t.isConnected) t.focus({ preventScroll: true }); }
  function sheet(html, label) {
    const from = V ? V.from : document.activeElement; if (V) drop(V); css();
    const el = document.createElement('div'); el.className = 'gb-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label);
    el.innerHTML = html; document.body.appendChild(el); V = { el, from }; el.querySelector('[data-gbx]').focus({ preventScroll: true }); return el;
  }
  // goal-hall-v1: the whole collection is a player with a list of its own (mod-goalhall.js), read when someone opens it
  function all(d, name) { css(); Y.loadMod('goalhall', () => { if (V) shut(); Y.mods.goalhall.open(d, name); }, () => Y.toast && Y.toast('🎬', '골 극장', '열지 못했어요. 한 번 더 눌러 주세요')); }
  // goal-film-v1: the goal moves as soon as the window opens: FM's own film of it, else the 2D record, else the picture alone.
  const KIND = { film: '영상', flat: '2D', pic: '사진' }; let want = '', speed = 1;
  const lib = n => new Promise(ok => Y.mods[n] ? ok(Y.mods[n]) : Y.loadMod(n, () => ok(Y.mods[n]), () => ok(null)));
  async function clipOf(d, x) {
    const G = await clips(); if (!G) return null;
    const mk = G.mkey(x.h, x.a, x.d), L = G.idx()[mk] ? await G.byMatch(mk, d) : [];
    const c = L.find(z => z.clip && z.clip.pho === x.n) || L.find(z => z.side === x.side && +z.hs === +x.hs && +z.as === +x.as);
    return c && c.clip && c.clip.f && c.clip.f.length > 5 ? c.clip : null;
  }
  function big(d, name) {
    const L = photos(d), i = L.findIndex(x => x.n === name), x = L[i]; if (!x) return;
    const go = (z, t) => '<button type="button" data-gbgo="' + (z ? e(z.n) : '') + '"' + (z ? '' : ' disabled') + '>' + t + '</button>';
    const el = sheet('<div class="gb-box gb-big"><header><b>' + e(line(x)) + (x.w && !x.o ? '의 골' : '') + '</b><span>' + e(md(x.d) + ' · ' + x.h + ' ' + x.hs + '-' + x.as + ' ' + x.a + (x.p ? ' · 도움 ' + x.p : '')) + '</span><button type="button" data-gbx aria-label="닫기">✕</button></header>'
      + '<div class="gb-st"><img src="' + src(x.n) + '" alt="' + e(line(x) + ' 골 순간') + '"></div><footer>' + go(L[i + 1], '‹ 앞선 골') + go(L[i - 1], '다음 골 ›') + '<button type="button" data-gball="' + e(x.n) + '">골 극장</button>'
      + '<span class="gb-kinds" role="group" aria-label="보는 방법" hidden></span><span class="gb-run" hidden><button type="button" data-gbpp></button>' + [.5, 1].map(v => '<button type="button" data-gbsp="' + v + '">' + (v === 1 ? '보통 속도' : '느리게') + '</button>').join('') + '</span><a download></a></footer></div>', '골 장면');
    const me = V; Object.assign(V, { x, has: { pic: true }, st: el.querySelector('.gb-st'), img: el.querySelector('.gb-st img') });
    me.img.onerror = () => { me.has.pic = false; if (me.kind) kinds(me); };
    look(me, 'pic');
    const best = () => { if (V !== me || me.picked) return; const k = me.has[want] ? want : ['film', 'flat', 'pic'].find(z => me.has[z]); if (k !== me.kind) look(me, k); else kinds(me); };
    const film = lib('goalfilm').then(m => m && m.get(x.n)).then(b => { if (b && V === me) { me.has.film = true; me.film = me.url = URL.createObjectURL(b); } }).catch(er => U.diag('goalfilm', er));
    const flat = Promise.all([clipOf(d, x), clips()]).then(([c, G]) => { if (c && V === me) { me.has.flat = true; me.G = G; me.C = G.decode(c); } }).catch(er => U.diag('goalbook', er));
    film.then(best); flat.then(best);
  }
  const saved = film => Y.toast && Y.toast('🎬', film ? '골 영상을 저장했어요' : '골 사진을 저장했어요', '다운로드 폴더를 확인해 주세요.', false);
  function kinds(m) {
    const box = m.el.querySelector('.gb-kinds'), L = Object.keys(KIND).filter(k => m.has[k]), run = m.el.querySelector('.gb-run'), a = m.el.querySelector('footer a');
    box.hidden = L.length < 2; box.innerHTML = L.map(k => '<button type="button" data-gbk2="' + k + '" aria-pressed="' + (k === m.kind) + '">' + KIND[k] + '</button>').join('');
    run.hidden = !m.has.film && !m.has.flat; run.style.visibility = m.kind === 'pic' ? 'hidden' : ''; run.firstChild.textContent = m.stop ? '▶ 재생' : '❚❚ 멈춤';
    run.querySelectorAll('[data-gbsp]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.gbsp === speed));
    const x = m.x, nm2 = 'Yagobi_골_' + x.d + (x.w ? '_' + x.w : ''); a.hidden = !m.has.film && !m.has.pic; a.style.visibility = m.kind === 'flat' || m.kind === 'pic' && !m.has.pic ? 'hidden' : '';   // the buttons keep their places
    a.textContent = m.kind === 'film' ? '영상 저장' : '사진 저장'; a.href = m.kind === 'film' ? m.film : src(x.n); a.download = nm2 + (m.kind === 'film' ? '.mp4' : '.jpg');
  }
  function look(m, k) {
    cancelAnimationFrame(m.raf); m.kind = k; m.stop = false; m.st.querySelectorAll('video,canvas').forEach(z => z.remove()); m.img.hidden = k !== 'pic'; m.vid = null;
    if (k === 'film') {
      const v = m.vid = document.createElement('video'); v.muted = v.loop = v.autoplay = v.playsInline = true; v.poster = src(m.x.n); v.src = m.film; v.onloadeddata = () => { v.playbackRate = speed; };
      v.onerror = () => { if (V !== m || m.vid !== v) return; m.has.film = false; look(m, m.has.flat ? 'flat' : 'pic'); }; m.st.append(v);
    } else if (k === 'flat') {
      const c = document.createElement('canvas'); c.width = 1050; c.height = 680; m.st.append(c);
      const g = c.getContext('2d'), end = m.C.fr[m.C.fr.length - 1].t + 1200; let t = 0, was = 0;
      const step = now => { if (V !== m || m.kind !== 'flat') return; if (was && !m.stop) t += (now - was) * speed; was = now; if (t > end) t = 0; m.G.draw(g, m.C, t); m.raf = requestAnimationFrame(step); };
      m.raf = requestAnimationFrame(step);
    }
    kinds(m);
  }

  // ── 이달의 골 ─────────────────────────────────────────────────
  const metres = (a, b) => Math.hypot(105 * (a.x - b.x), 68 * (a.y - b.y));
  function carrier(f) { let one = 99, two = 99, man = null; const b = { x: f.bx, y: f.by }; f.p.forEach(p => { const n = metres(b, p); if (n < one) { two = one; one = n; man = p; } else if (n < two) two = n; }); return one <= 2.2 && two - one > .25 ? man : null; }
  // How the goal came about, read from the players and the ball only: passes in a row by the scoring side, and how far out the last touch was.
  // The scorer's touch is often one kick between two readings with a defender beside him, so the ball alone points at the man who passed (PC 12-28: both real goals).
  // The match record says who scored and the squad his shirt number: his touch is where the ball last came by that shirt. No number, or the ball never near him: the place is not claimed.
  // Read backwards from the goal, the first time the ball is at him is the shot. The nearest moment of all can be where he took the pass, a whole run earlier (PC 12-28: Haaland and Cherki, "31m" after a run to 16 m).
  const shirt = (d, v) => { const p = v && v.who && !v.og && v.k !== 'og' && (d.squad || []).find(q => q && nm(q.name) === nm(v.who)); return p && +p.number || 0; };
  function shotOf(C, T, g, no) {
    let hit = null, first = 0; const F = C.fr;
    for (let i = g - 1; i >= 0 && F[g].t - F[i].t <= 3500; i--) {
      const a = F[i], b = F[i + 1], p = a.p.find(q => q.k === T.scorer && q.n === no), q = b.p.find(z => z.k === T.scorer && z.n === no) || p; if (!p) continue;
      let near = null; for (let s = 0; s <= 8; s++) { const u = s / 8, z = { x: a.bx + (b.bx - a.bx) * u, y: a.by + (b.by - a.by) * u }, m = metres(z, { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u }); if (!near || m < near.m) near = { m, b: z, i }; }
      if (near.m <= 3) { if (!hit || hit.m > 3) { hit = near; first = a.t; } else if (near.m < hit.m) hit = near; if (hit.m <= 1.5 || first - a.t >= 500) break; } else if (hit && hit.m <= 3) break; else if (near.m <= 5 && (!hit || near.m < hit.m)) hit = near;
    }
    return hit;
  }
  function move(G, c, no) {
    const C = G.decode(c), T = G.teams(C); if (!T || C.fr.length < 6) return null;
    let g = C.fr.findIndex((f, i) => i > 2 && (f.bx <= .012 || f.bx >= .988) && f.by >= .4 && f.by <= .6); if (g < 0) g = C.fr.length - 1;
    const goal = { x: C.fr[g].bx < .5 ? 0 : 1, y: .5 }, shot = no ? shotOf(C, T, g, no) : null; let R = touches(C, T, g);
    if (shot) { R = R.filter(r => r.i <= shot.i); const l = R[R.length - 1]; if (l && l.n === no) { l.b = shot.b; l.j = shot.i; } else R.push({ n: no, a: shot.b, b: shot.b, i: shot.i }); }
    // A ball lying still for a second and a half is a free kick, a corner or a spot kick: the goal starts there, not with the play before it.
    const F = C.fr; let dead = -1;
    for (let j = shot ? shot.i : g - 1; j > 0 && dead < 0; j--) { let k = j; while (k > 0 && metres({ x: F[k - 1].bx, y: F[k - 1].by }, { x: F[j].bx, y: F[j].by }) <= .4) k--; if (F[j].t - F[k].t >= 1500) dead = j; }
    if (dead >= 0) { const b = { x: F[dead].bx, y: F[dead].by }, S = R.filter(r => (r.j || r.i) >= dead - 1); if (S.length) R = S; if (R[0] && metres(R[0].a, b) > 4 && R[0].i <= dead) R[0].a = b; }
    const last = R.length ? R[R.length - 1] : null, fk = !!shot && dead >= 0 && R.length === 1 && metres(last.b, { x: F[dead].bx, y: F[dead].by }) <= 3 && metres(last.b, goal) > 16.5;
    return { passes: Math.max(0, R.length - 1), dist: shot ? Math.round(metres(last.b, goal)) : null, sure: !!shot, fk, t: C.fr[g].t, g, R };
  }
  // Who had the ball on the way to the goal, one entry a man: { n, a: where he got it, b: where he let it go }.
  // A ball that only flies past a man is not his touch, and a defender or keeper takes it away only by keeping it (goal-hall-v1: the keeper beside the shot used to wipe the whole move).
  function touches(C, T, g) {
    let R = [], held = 0; const F = C.fr, who = F.slice(0, g).map(carrier), turned = i => { const p = F[i - 1], c = F[i], n = F[i + 1]; if (!p || !n) return true; const ax = 105 * (c.bx - p.bx), ay = 68 * (c.by - p.by), bx = 105 * (n.bx - c.bx), by = 68 * (n.by - c.by); return Math.hypot(bx - ax, by - ay) > .35 * Math.max(1, Math.hypot(ax, ay), Math.hypot(bx, by)); };
    who.forEach((p, i) => {
      if (!p) return; if (p.k !== T.scorer) { const q = who[i - 1]; held = q && q.k === p.k ? held + 1 : 1; if (held >= 3) R = []; return; } held = 0;
      const same = q => q && q.k === p.k && q.n === p.n, at = { x: F[i].bx, y: F[i].by }, l = R[R.length - 1]; if (!same(who[i - 1]) && !same(who[i + 1]) && !turned(i)) return;
      if (l && l.n === p.n) { l.b = at; l.j = i; } else R.push({ n: p.n, a: at, b: at, i });
    });
    return R;
  }
  function meaning(r, x, v) {   // what the goal did to the match
    const us = x.side === 'h' ? 'hs' : 'as', th = us === 'hs' ? 'as' : 'hs', now = +x[us], ag = +x[th], F = +r[us], A = +r[th], late = (parseInt(min(v && (v.tx || v.t) || x.min), 10) || 0) >= 85;
    if (F > A && now === A + 1) return late ? [4, '경기 막판 결승골'] : [2, '결승골'];
    if (now === ag) return late ? [3, '막판 동점골'] : [1, '동점골'];
    return [0, ''];
  }
  function why(x) {
    if (x.dist >= 25) return x.dist + 'm 밖에서 때린 슛';
    if (x.passes >= 4) return '패스 ' + x.passes + '번 끝에 넣은 골';
    if (x.mean) return x.mean;
    if (x.dist >= 18) return '박스 밖에서 때린 슛';
    if (x.passes >= 2) return '패스 ' + x.passes + '번으로 만든 골';
    return x.with ? x.with + '의 도움' : '';
  }
  const clips = () => new Promise(ok => Y.mods.goalclip ? ok(Y.mods.goalclip._) : Y.loadMod('goalclip', () => ok(Y.mods.goalclip && Y.mods.goalclip._), () => ok(null)));
  async function pick(d, m) {
    const G = await clips(); if (!G) return [];
    const I = G.idx(), L = games(d).filter(r => r && r.hs != null && day(r.date).slice(0, 7) === m && !Y.isFriendlyComp(r.comp)), pics = photos(d), out = [];
    for (const r of L) {
      const mk = G.mkey(r.home, r.away, r.date); if (!I[mk]) continue;
      for (const x of await G.byMatch(mk, d, r)) {
        if (x.mine !== (x.side === 'h') || !x.clip) continue;
        const v = eventOf(r, x); if (!v || !v.who || v.k === 'og' || v.og || v.pen) continue;
        const M = move(G, x.clip, shirt(d, v)); if (!M) continue;
        const [w, mean] = meaning(r, x, v), far = M.dist == null || M.dist > 60 ? 0 : M.dist >= 25 ? 4 + Math.min(3, (M.dist - 25) / 5) : M.dist >= 18 ? 2 : 0;
        const pic = pics.find(p => p.d === day(r.date) && +p.hs === +x.hs && +p.as === +x.as);
        const o = { uid: x.uid, mk, date: day(r.date), h: x.home, a: x.away, hs: +x.hs, as: +x.as, side: x.side, min: min(v.tx || v.t || x.min), who: sur(v.who), full: nm(v.who), with: v.ast ? sur(v.ast) : '', passes: M.passes, dist: far || M.dist < 18 ? M.dist : null, mean, pho: pic ? pic.n : '', pts: Math.round((Math.min(8, M.passes) * .8 + far + w) * 10) / 10 };
        o.why = why(o); out.push(o);
      }
    }
    return out.sort((a, b) => b.pts - a.pts || (a.date < b.date ? -1 : 1)).slice(0, 3);
  }
  const thisMonth = d => day(d.gameDate).slice(0, 7);
  async function month(d, m) {   // written once, when the month is over
    const S = load(d, 'gomonth', {}); if (S[m]) return S[m];
    const L = await pick(d, m); if (!L.length || m >= thisMonth(d)) return L;
    const N = load(d, 'gomonth', {}); N[m] = L; save(d, 'gomonth', N);
    keepClip(L[0]); return L;
  }
  async function keepClip(x) { try { const G = await clips(), c = (await G.byMatch(x.mk)).find(z => z.uid === x.uid); if (c && !c.gom) G.put({ ...c, gom: 1 }); } catch (_) { } }
  async function ofSeason(d) {
    const S0 = String(d.season || ''), G = await clips(); if (!G) return [];
    const ms = new Set(Object.keys(load(d, 'gomonth', {}))); Object.keys(G.idx()).forEach(k => ms.add(k.slice(0, 7)));
    let L = []; for (const m of ms) if (seasonOf(m + '-01') === S0) L = L.concat(await month(d, m));
    return L.sort((a, b) => b.pts - a.pts);
  }
  let seq = 0;
  // A slot that fills itself: nothing is drawn, and no height is taken, when there is no goal to show.
  function slot(cls, job) {
    const id = 'gb' + (++seq); css();
    setTimeout(() => job().then(h => { const x = document.getElementById(id); if (!x) return; if (!h) { x.remove(); return; } x.hidden = false; x.innerHTML = h; stills(x); }).catch(er => { document.getElementById(id)?.remove(); U.diag('goalbook', er); }), 0);
    return '<section id="' + id + '" class="gb-m ' + cls + '" hidden></section>';
  }
  const picture = x => x.pho ? '<img src="' + src(x.pho) + '" alt="" loading="lazy" onerror="this.remove()">' : '<canvas width="1050" height="680" data-gbs="' + e(x.uid) + '" data-gbk="' + e(x.mk) + '"></canvas>';
  const card = (x, i) => '<button type="button" class="gb-g' + (i ? '' : ' one') + '" data-gbg="' + e(x.uid) + '" data-gbk="' + e(x.mk) + '" title="2D로 다시 보기"><div class="gb-p">' + picture(x) + '<em>▶</em></div><span><b>' + (i + 1) + '위 ' + e(x.who) + '</b><small>' + e(md(x.date) + ' ' + (x.side === 'h' ? x.a : x.h) + ' · ' + x.min + '′') + '</small>' + (x.why ? '<strong>' + e(x.why) + '</strong>' : '') + '</span></button>';
  function monthCard(d, m) { return slot('gb-mon mon-sec', async () => { const L = await month(d, m); return L.length ? '<h4>이달의 골 <small>누르면 2D로 다시 봐요</small></h4><div class="gb-3 n' + L.length + '">' + L.map(card).join('') + '</div>' : ''; }); }
  function yearCard(d) {
    return slot('gb-year', async () => {
      const L = await ofSeason(d), x = L[0]; if (!x || L.length < 3) return '';
      return '<h4>올해의 골 <small>누르면 2D로 다시 봐요</small></h4><div class="gb-3 n3">' + L.slice(0, 3).map(card).join('') + '</div>';
    });
  }
  async function stills(box) {
    const G = await clips(); if (!G) return;
    for (const c of box.querySelectorAll('canvas[data-gbs]')) try { const x = (await G.byMatch(c.dataset.gbk)).find(z => z.uid === c.dataset.gbs); if (x) G.still(c, x.clip); else c.remove(); } catch (_) { c.remove(); }
  }
  async function play(b) {
    const G = await clips(), L = G ? await G.byMatch(b.dataset.gbk) : [], x = L.find(z => z.uid === b.dataset.gbg);
    if (!x) { b.title = '이 골의 2D 기록은 지워졌어요'; const s = b.querySelector('small'); if (s) s.textContent = b.title; return; }
    const r = games(Y.data()).find(g => G.mkey(g.home, g.away, g.date) === x.mk);
    Y.mods.goalclip.fromReport(x, r || null, eventOf(r, x) || undefined);
  }
  document.addEventListener('click', ev => {
    const t = ev.target; if (!t || !t.closest) return; let b;
    if ((b = t.closest('[data-gbp]'))) { ev.stopPropagation(); return b.closest('.gb-album') ? all(Y.data(), b.dataset.gbp) : big(Y.data(), b.dataset.gbp); }
    if ((b = t.closest('[data-gball]'))) { ev.stopPropagation(); return all(Y.data(), b.dataset.gball); }
    if ((b = t.closest('[data-gbg]'))) { ev.stopPropagation(); return play(b); }
    if (!V) return;
    if ((b = t.closest('[data-gbgo]'))) return b.dataset.gbgo && big(Y.data(), b.dataset.gbgo);
    if ((b = t.closest('[data-gbk2]'))) { V.picked = true; want = b.dataset.gbk2; return look(V, want); }
    if ((b = t.closest('[data-gbsp]'))) { speed = +b.dataset.gbsp; if (V.vid) V.vid.playbackRate = speed; return kinds(V); }
    if (t.closest('footer a[download]')) return saved(V.kind === 'film');
    if (t.closest('[data-gbpp]')) return pause();
    if (t === V.el || t.closest('[data-gbx]')) shut();
  }, true);
  function pause() { V.stop = !V.stop; if (V.vid) V.stop ? V.vid.pause() : V.vid.play(); kinds(V); }
  document.addEventListener('keydown', ev => {
    if (!V) return;
    if (ev.key === ' ' && V.kind && V.kind !== 'pic' && !ev.target.closest?.('button,a')) { ev.preventDefault(); return pause(); }
    if (ev.key === 'Escape') { ev.stopPropagation(); shut(); return; }
    const i = ev.key === 'ArrowLeft' ? 0 : ev.key === 'ArrowRight' ? 1 : -1; if (i < 0) return;
    const b = V.el.querySelectorAll('[data-gbgo]')[i]; if (b && !b.disabled) { ev.preventDefault(); ev.stopPropagation(); b.click(); }
  }, true);
  let done = false;
  function css() {
    if (done) return; done = true; const s = document.createElement('style'); s.id = 'gb-css';
    s.textContent = `.gb-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
.gb-t,.gb-g{font:inherit;color:inherit;text-align:left;cursor:pointer;padding:0!important;border:1px solid var(--line);border-radius:8px;background:var(--panel2,transparent);overflow:hidden;min-width:0;display:block}
.gb-t:hover,.gb-g:hover,.gb-t:focus-visible,.gb-g:focus-visible{border-color:var(--acc)}
.gb-t img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#1c2a20}
/* goal-near-v1: small pictures come closer, to the upper middle where the ball goes in; the big view keeps the whole picture */
.gb-t img,.gb-g img{object-view-box:inset(8% 19% 30%)}
.gb-t span{display:block;padding:6px 9px 7px;line-height:1.35}.gb-t b,.gb-t small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gb-t b{font-size:14px}.gb-t small{font-size:12.5px;color:inherit;opacity:.78}
.gb-album{margin-bottom:6px}.gb-album>.gb-row{padding:8px 10px 10px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}.gb-album .gb-t{max-width:440px}
/* goal-few-v1: one to three goals lie flat side by side and fill the row, instead of a tall row with gaps */
.gb-album.few>.gb-row{grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}.gb-album.few .gb-t{max-width:none;display:grid!important;grid-template-columns:minmax(0,190px) minmax(0,1fr);align-items:center}.gb-album.few .gb-t>*{min-width:0}
.gb-rep{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));margin-top:8px}
.gb-ov{position:fixed;inset:0;z-index:9400;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:16px}
.gb-box{background:var(--panel,#1b1d22);color:var(--ink,#eef1f4);border:1px solid var(--line);border-radius:12px;padding:12px 14px;max-height:calc(100dvh - 32px);display:flex;flex-direction:column;min-width:0}
.gb-box header{display:flex;align-items:center;gap:10px;margin:0 0 10px}.gb-box header b{font-size:17px;white-space:nowrap}.gb-box header span{color:var(--muted);font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gb-box header [data-gbx]{margin-left:auto}
.gb-box header button,.gb-box footer button,.gb-box footer a{font:inherit;font-size:14px;color:inherit;text-decoration:none;background:transparent;border:1px solid var(--line);border-radius:7px;padding:5px 12px;cursor:pointer}.gb-box footer button:disabled{opacity:.4;cursor:default}
.gb-box footer{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.gb-box footer a{margin-left:auto}
body:has(.gb-ov) #toasts{z-index:9500}.gb-kinds,.gb-run{display:flex;gap:4px}.gb-kinds{margin-left:12px}.gb-kinds[hidden],.gb-run[hidden],.gb-box footer a[hidden],.gb-st [hidden]{display:none!important}.gb-box footer button[aria-pressed=true]{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc);font-weight:700}
.gb-big{width:min(1280px,calc((100dvh - 150px)*16/9),100%)}.gb-st{width:100%;aspect-ratio:16/9;min-height:0;border-radius:8px;overflow:hidden;background:#17351f}.gb-st>*{display:block;width:100%;height:100%;object-fit:contain}
.gb-m[hidden]{display:none}.gb-m h4{display:flex;align-items:baseline;gap:8px;margin:0 0 8px}.gb-m h4 small{font-weight:500;color:var(--muted);font-size:13px}
.gb-mon{margin-bottom:var(--mg,10px)}
.gb-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.gb-3.n2{grid-template-columns:repeat(2,minmax(0,1fr))}.gb-3.n1{grid-template-columns:minmax(0,420px)}
.gb-g{display:grid!important;grid-template-columns:minmax(0,42%) minmax(0,58%);align-items:center}.gb-g>.gb-p{position:relative;display:block;aspect-ratio:16/10;background:#2f7a3d;overflow:hidden}.gb-g img,.gb-g canvas{position:absolute;inset:0;display:block;max-width:none;width:100%;height:100%;object-fit:cover}
.gb-g em{z-index:1;position:absolute;left:6px;bottom:6px;width:24px;height:24px;border-radius:50%;background:rgba(0,0,0,.65);color:#fff;font:700 11px/24px system-ui;text-align:center;padding-left:2px;box-sizing:border-box}
.gb-g span{padding:6px 10px;min-width:0;line-height:1.4}.gb-g b,.gb-g small,.gb-g strong{display:block;overflow:hidden;text-overflow:ellipsis}.gb-g b{font-size:15px;white-space:nowrap}.gb-g small{font-size:12.5px;color:var(--muted);white-space:nowrap}.gb-g strong{font-size:13px;font-weight:600;word-break:keep-all}.gb-g.one{border-color:var(--gold,#d9a441)}
.gb-year{margin:0 0 10px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--panel2,transparent)}
@media(max-width:900px){.gb-3,.gb-3.n2{grid-template-columns:minmax(0,1fr)}.gb-row{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}}`;
    document.head.appendChild(s);
  }
  Y.mods.goalbook = { album, thumbs, month: monthCard, year: yearCard, open: big, ofSeason, photos, src, saved, _: { move, shirt, pick, meaning, why, seasonOf, eventOf, min } };
})();
