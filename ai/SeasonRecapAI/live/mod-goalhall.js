/* 야고비 · 골 극장 (mod-goalhall.js, goal-hall-v1; jacob 12-28 "이거 딱히 의미가없는거같은데 더 업글해바", 시안 1번)
 *   기록실의 '골 극장'을 누를 때만 읽는다. 왼쪽 큰 화면에서 골이 재생되고(FM 영상, 없으면 2D 기록, 없으면 사진) 끝나면 다음 골로 이어진다.
 *   오른쪽은 경기별 목록(골마다 공이 간 길을 그린 작은 경기장), 아래는 그 골의 사실 네 칸과 지금 고른 골들의 자리.
 *   사실은 경기 기록(mcStore)과 2D 기록(mod-goalclip)에서만 읽는다. 모르는 것은 적지 않는다.
 *   공 길은 골마다 한 번만 셈해 careerKey 'gpath4'에 몇십 글자로 남긴다: 2D 기록은 최근 150골만 남지만 그림은 남는다.
 * 움직이는 것은 큰 화면 하나뿐. 창을 닫으면 아무것도 돌지 않는다. FM에 보내는 것 없음. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || !Y.mods || Y.mods.goalhall || !Y.mods.goalbook) return;
  const B = Y.mods.goalbook, H = B._, e = Y.esc, U = window.YG_COH(), nm = s => Y.cleanName(s || ''), sur = s => Y.lastName(nm(s));
  const day = s => String(s || '').slice(0, 10), md = s => (+s.slice(5, 7)) + '월 ' + (+s.slice(8, 10)) + '일', num = t => parseInt(H.min(t), 10) || 0;
  const KEEP = 260, r1 = v => Math.round(v * 10) / 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ── the ball's way to the goal ───────────────────────────────
  // Metres seen from above with the goal we attack at the top: x 0..68 from the left, y = distance from the goal line.
  const up = (goalX, x, y) => goalX ? [y * 68, (1 - x) * 105] : [(1 - y) * 68, x * 105];
  function way(G, clip, no) {
    const C = G.decode(clip), M = H.move(G, clip, no), T = G.teams(C); if (!M || !T) return null;
    const g = M.g, goalX = C.fr[g].bx < .5 ? 0 : 1, runs = M.R.map(r => [up(goalX, r.a.x, r.a.y), up(goalX, r.b.x, r.b.y)]);
    if (!runs.length) return null;
    const P = []; runs.slice(-4).forEach(([a, b]) => { P.push(a); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 4) P.push(b); });
    const shot = P[P.length - 1], end = up(goalX, C.fr[g].bx, C.fr[g].by), dist = Math.hypot(shot[0] - 34, shot[1]); if (dist > 60) return null;
    return { p: P.slice(-5).map(q => q.map(r1)), x: r1(clamp(end[0], 30.6, 37.4)), n: M.passes, m: M.sure ? Math.round(dist) : 0, who: M.sure ? no : 0, ...(M.fk ? { fk: 1 } : {}) };
  }
  const pathKey = g => g.n || g.uid;

  // ── the goals ────────────────────────────────────────────────
  function label(g) {   // [text, does it belong to 기억할 골]
    const r = g.r, v = g.v; if (g.og) return ['상대 자책골', 0]; if (!r) return ['', 0];
    const us = g.side === 'h' ? 'hs' : 'as', th = us === 'hs' ? 'as' : 'hs', now = +g[us], ag = +g[th], F = +r[us], A = +r[th], t = num(g.min), done = r.hs != null;
    const final = /결승|final/i.test(r.stage || '') && !/준결승|semi|quarter/i.test(r.stage || '');
    const mine = v && v.who && !v.og && v.k !== 'og' ? (r.ev || []).filter(x => x && x.k === 'goal' && !x.og && !!x.home === (g.side === 'h') && nm(x.who) === nm(v.who)) : [], nth = mine.indexOf(v) + 1;
    if (g.og) return ['상대 자책골', 0];
    if (done && F === A + 1 && now === F) return [(final ? '결승전 ' : t >= 80 ? H.min(g.min) + '분 ' : '') + '결승골', 1];
    if (nth === 3) return ['해트트릭 완성', 1]; if (nth > 3) return [nth + '골째', 1];
    if (done && F === A && now === ag && t >= 80) return [H.min(g.min) + '분 동점골', 1];
    if (final) return ['결승전 골', 1];
    if (v && v.pen) return ['PK 골', 0];
    if (g.w2 && g.w2.fk && !g.ast) return ['직접 프리킥', 1];
    if (g.w2 && g.w2.m >= 25) return [g.w2.m + 'm 중거리', 1];
    if (now + ag === 1) return [t <= 5 ? t + '분 만에 선제골' : '선제골', 0];
    if (now === ag) return ['동점골', 0];
    if (now === ag + 1) return ['앞서가는 골', 0];
    if (g.w2 && g.w2.m && g.w2.p[g.w2.p.length - 1][1] > 16.5) return ['박스 밖 ' + g.w2.m + 'm', 0];
    if (g.w2 && g.w2.n >= 6) return ['패스 ' + g.w2.n + '번', 0];
    return ['', 0];
  }
  const recs = d => { try { return Y.mcStore(d).list || []; } catch (_) { return []; } };
  const mkey = (h, a, d) => day(d) + '|' + nm(h) + '|' + nm(a);
  const whole = (d, w) => { const L = w ? (d.squad || []).filter(p => p && sur(p.name) === w) : []; return L.length === 1 ? nm(L[0].name) : w || ''; };   // an old goal knows the surname only: the same man must not count twice
  function make(d, x, R, W) {   // x: a kept picture { n, d, side, t, hs, as, h, a, w, p } or a 2D record in the same shape
    const r = R.get(mkey(x.h, x.a, x.d)) || null, v = H.eventOf(r, x), own = x.side === 'h';
    const g = { n: x.n || '', uid: x.uid || '', d: day(x.d), h: x.h, a: x.a, hs: +x.hs, as: +x.as, side: x.side, r, v, min: v && (v.tx || v.t) || x.m || x.t, who: v && v.who ? sur(v.who) + (v.og ? ' (자책)' : '') : x.w ? x.w + (x.o ? ' (자책)' : '') : '', full: v && v.who ? nm(v.who) : whole(d, x.w), ast: v ? v.ast ? sur(v.ast) : '' : x.p || '', opp: own ? x.a : x.h, home: own, comp: r && r.comp || '', season: H.seasonOf(day(x.d)) };
    g.og = v ? !!(v.og || v.k === 'og') : !!x.o; g.mk = mkey(x.h, x.a, x.d); g.key = pathKey(g); g.w2 = W[g.key] && W[g.key].p ? W[g.key] : null; [g.tag, g.top] = label(g); return g;
  }
  const order = L => L.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : a.mk < b.mk ? -1 : a.mk > b.mk ? 1 : a.hs + a.as - b.hs - b.as);
  const score = g => (g.home ? g.hs + '-' + g.as : g.as + '-' + g.hs), full = g => !g.r || g.r.hs == null ? '' : g.home ? g.r.hs + '-' + g.r.as : g.r.as + '-' + g.r.hs;

  // ── small drawings ───────────────────────────────────────────
  const GRASS = '<rect x="-90" y="-3" width="248" height="90" fill="#2c7a40"/><rect x="-90" y="-3" width="248" height="3" fill="#1d5530"/><g fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".32"><path d="M-90 0H158M13.85 0V16.5H54.15V0M24.85 0V5.5H43.15V0M26.7 16.5A9.15 9.15 0 0 0 41.3 16.5M0 0V60M68 0V60"/></g><rect x="30.34" y="-1.8" width="7.32" height="1.8" fill="#fff" fill-opacity=".3" stroke="#fff" stroke-width=".4"/>';
  // The scorer's touch not found (his number is not known any more): only the way of the ball is drawn, no spot is claimed.
  const line = (w, big) => { const P = w.p, z = P[P.length - 1]; if (!w.who) return '<path d="M' + P.concat([[w.x, -.9]]).map(p => p.join(' ')).join('L') + '" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".7" stroke-dasharray="1.6 1.1"/><circle cx="' + w.x + '" cy="-.9" r="1.1" fill="#ffe14a"/>'; return (P.length > 1 ? '<path d="M' + P.map(p => p.join(' ')).join('L') + '" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".6" stroke-dasharray="1.6 1.1"/>' + P.slice(0, -1).map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1" fill="#fff"/>').join('') : '') + '<path d="M' + z.join(' ') + 'L' + w.x + ' -.9" stroke="#ffe14a" stroke-width="1.1" stroke-linecap="round"/><circle cx="' + z[0] + '" cy="' + z[1] + '" r="' + (big ? 2 : 1.7) + '" fill="#ffe14a"/>'; };
  const svg = (h, body, whole) => '<svg viewBox="0 -3 68 ' + (h + 3) + '" preserveAspectRatio="xMidYMin ' + (whole ? 'meet' : 'slice') + '" aria-hidden="true">' + GRASS + body + '</svg>';
  const small = g => g.w2 ? svg(32, line(g.w2)) : g.n ? '<img src="' + B.src(g.n) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : '';
  const face = (g, d) => { const p = (d.squad || []).find(q => q && q.id != null && nm(q.name) === g.full); return '<span class="gh-f">' + e((g.who || '골').slice(0, 2)) + (p ? '<img src="/img/face/' + p.id + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</span>'; };
  const badge = c => c ? '<img class="gh-c" src="/img/complogo/' + encodeURIComponent(c) + '" alt="" title="' + e(c) + '" loading="lazy" onerror="this.remove()">' : '';

  // ── the big 2D: the goal at the top, the view follows the ball ─
  function stage2d(cv, G, clip, g) {
    const C = G.decode(clip), c = cv.getContext('2d'), M = H.move(G, clip), T = G.teams(C), W = cv.width, Hh = cv.height, k = Hh / 42, wide = W / k;
    const f0 = C.fr.find(f => M && f.t === M.t) || C.fr[C.fr.length - 1], goalX = f0.bx < .5 ? 0 : 1, end = C.fr[C.fr.length - 1].t, shotBy = g.w2 && g.w2.who && T ? T.scorer + ':' + g.w2.who : '';
    const depth = t => { const A = C.fr.filter(f => Math.abs(f.t - t) <= 1300); return A.length ? A.reduce((s, f) => s + up(goalX, f.bx, f.by)[1], 0) / A.length : 0; };
    const font = getComputedStyle(cv).fontFamily;
    return { end, draw(t) {
      const top = clamp(depth(Math.min(t, end)) - 23, -3, 66), X = x => (x - 34 + wide / 2) * k, Yy = y => (y - top) * k, P = G.at(C, t), [bx, by] = up(goalX, P.bx, P.by), rect = (x, y, w, h) => c.strokeRect(X(x), Yy(y), w * k, h * k);
      c.fillStyle = '#2c7a40'; c.fillRect(0, 0, W, Hh); c.fillStyle = 'rgba(255,255,255,.045)'; for (let i = 1; i < 20; i += 2) c.fillRect(0, Yy(i * 5.25), W, 5.25 * k);
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; rect(0, 0, 68, 105); rect(13.85, 0, 40.3, 16.5); rect(24.85, 0, 18.3, 5.5); rect(13.85, 88.5, 40.3, 16.5);
      c.beginPath(); c.arc(X(34), Yy(11), 9.15 * k, Math.PI * .205, Math.PI * .795); c.stroke(); c.beginPath(); c.arc(X(34), Yy(52.5), 9.15 * k, 0, 7); c.moveTo(X(0), Yy(52.5)); c.lineTo(X(68), Yy(52.5)); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(X(30.34), Yy(-2), 7.32 * k, 2 * k); rect(30.34, -2, 7.32, 2);
      c.setLineDash([11, 9]); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.7)'; c.beginPath(); let on = false; C.fr.forEach(f => { if (f.t > t || f.t < t - 2500) return; const q = up(goalX, f.bx, f.by); on ? c.lineTo(X(q[0]), Yy(q[1])) : c.moveTo(X(q[0]), Yy(q[1])); on = true; }); if (on) { c.lineTo(X(bx), Yy(by)); c.stroke(); } c.setLineDash([]);
      c.textAlign = 'center'; c.textBaseline = 'middle'; let tagAt = null;
      P.p.forEach(p => { const [x, y] = up(goalX, p.x, p.y), col = C.pal[p.k] || { bg: '#999', fg: '#fff' }; c.beginPath(); c.arc(X(x), Yy(y), 17, 0, 7); c.fillStyle = col.bg; c.fill(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke(); c.fillStyle = col.fg; c.font = '700 16px ' + font; c.fillText(String(p.n || ''), X(x), Yy(y) + 1); if (p.k + ':' + p.n === shotBy) tagAt = [X(x), Yy(y)]; });
      if (tagAt && g.who && g.v && !g.og) { c.font = '700 20px ' + font; const w = c.measureText(g.who).width + 20, x = clamp(tagAt[0], w / 2 + 4, W - w / 2 - 4), y = tagAt[1] > Hh - 60 ? tagAt[1] - 52 : tagAt[1] + 23; c.fillStyle = 'rgba(12,12,16,.85)'; c.fillRect(x - w / 2, y, w, 29); c.fillStyle = '#fff'; c.fillText(g.who, x, y + 15); }
      c.beginPath(); c.arc(X(bx), Yy(by), 9, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#111'; c.stroke();
    } };
  }

  // ── the window ───────────────────────────────────────────────
  const KIND = { film: '영상', flat: '2D', pic: '사진' }; let S = null, want = '', speed = 1, auto = true;
  const lib = n => new Promise(ok => Y.mods[n] ? ok(Y.mods[n]) : Y.loadMod(n, () => ok(Y.mods[n]), () => ok(null)));
  const clipOf = async (d, g) => { const G = S && S.G; if (!G || !G.idx()[g.mk]) return null; const L = await G.byMatch(g.mk, d, g.r || undefined), c = L.find(z => g.n && z.clip && z.clip.pho === g.n) || L.find(z => z.side === g.side && +z.hs === g.hs && +z.as === g.as); return c && c.clip && c.clip.f && c.clip.f.length > 5 ? c.clip : null; };
  const $ = q => S.el.querySelector(q);

  function open(d, name) {
    if (!Y.mods.clubgoal) return Y.loadMod('clubgoal',()=>open(d,name));
    if (S) shut(); css(); const from = document.activeElement, el = document.createElement('div'); el.className = 'gb-ov gh'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '골 극장');
    el.innerHTML = '<div class="gb-box gh-box"><header><b>골 극장</b><span data-ghn></span><div class="gh-fil"></div><button type="button" data-ghx aria-label="닫기">✕</button></header><div class="gh-g"><div class="gh-l"><div class="gh-st"></div><div class="gh-ct"></div><div class="gh-bt"><div class="gh-facts"></div><div class="gh-map"></div></div></div><div class="gh-r" tabindex="0" aria-label="골 목록"></div></div></div>';
    document.body.appendChild(el); const W = U.loadJson(U.careerKey(d, 'gpath4'), {}) || {}, R = new Map(recs(d).filter(Boolean).map(r => [mkey(r.home, r.away, r.date), r]));
    S = { d, el, from, W, R, who: '', comp: '', top: false, all: order(B.photos(d).map(x => make(d, x, R, W))) }; const me = S;
    const now = S.all.filter(g => g.season === d.season).length; S.season = now ? d.season : S.all[0] ? S.all[0].season : '';
    const at = name && S.all.find(g => g.n === name); if (at) S.season = at.season;
    filters(); list(); $('[data-ghx]').focus({ preventScroll: true });
    lib('goalclip').then(m => { if (S !== me) return; S.G = m && m._; play(at || S.show[0]); return scan(me); }).catch(er => U.diag('goalhall', er));
  }
  function shut() { if (!S) return; const s = S; S = null; stopStage(s); s.el.remove(); if (s.from && s.from.isConnected) s.from.focus({ preventScroll: true }); }

  // Reads the 2D records once, a match at a time: the ball's way of each goal, and goals that have a 2D record but no picture.
  async function scan(me) {
    const G = me.G; if (!G) return; const I = G.idx(), had = new Set(me.all.map(g => g.mk + '|' + g.hs + '-' + g.as)), club = nm(me.d.club); let ch = false, seen = 0;
    for (const mk of Object.keys(I).sort().reverse()) {
      const [on, h, a] = mk.split('|'); if (day(me.d.gameDate) && on > day(me.d.gameDate)) continue; if (h !== club && a !== club && !me.all.some(g => g.mk === mk)) continue;
      const mine = me.all.filter(g => g.mk === mk), known = mine.length >= I[mk] && mine.every(g => g.key in me.W); if (known) continue;
      let L = []; try { L = await G.byMatch(mk, me.d, me.R.get(mk)); } catch (_) { } if (S !== me) return;
      for (const x of L) {
        if (x.mine !== (x.side === 'h') || !x.clip) continue;
        let g = mine.find(q => q.side === x.side && q.hs === +x.hs && q.as === +x.as);
        if (!g) { if (had.has(mk + '|' + x.hs + '-' + x.as)) continue; g = make(me.d, { uid: x.uid, d: x.date, side: x.side, t: x.min, hs: x.hs, as: x.as, h: x.home, a: x.away }, me.R, me.W); if (Y.isFriendlyComp && Y.isFriendlyComp(g.comp)) continue; me.all.push(g); ch = true; }
        if (!(g.key in me.W) && !g.w2) { let w = null; try { w = way(G, x.clip, H.shirt(me.d, g.v)); } catch (_) { } if (g.v || !w) me.W[g.key] = w || 0; g.w2 = w; [g.tag, g.top] = label(g); ch = true; }
      }
      if (ch && ++seen % 6 === 0) { refresh(me); await new Promise(r => setTimeout(r, 0)); if (S !== me) return; }
    }
    if (!ch) return; refresh(me); if (!me.cur) play(me.show[0]);
    const live = new Set(me.all.map(g => g.key)), ks = Object.keys(me.W).filter(k => live.has(k)).slice(-KEEP), out = {}; ks.forEach(k => out[k] = me.W[k]); U.saveJson(U.careerKey(me.d, 'gpath4'), out);
    if(!Y.isHelper) Y.loadMod('goalart',()=>Y.mods.goalart.remember(me.d,me.all,out));
  }
  function refresh(me) { order(me.all); if (!me.season && me.all[0]) me.season = me.all[0].season; const r = $('.gh-r'), y = r.scrollTop; filters(); list(); r.scrollTop = y; if (me.cur) facts(me.cur); }

  const inScope = g => (!S.season || g.season === S.season) && (!S.comp || g.comp === S.comp);
  function filters() {
    const f = $('.gh-fil'), had = f.contains(document.activeElement) && document.activeElement.dataset.ghs; if (had && document.activeElement.tagName === 'SELECT') { S.late = true; return; }
    const base = S.all.filter(inScope), by = {}; base.forEach(g => { if (g.full && !g.og) (by[g.full] = by[g.full] || { n: 0, g }).n++; });
    const men = Object.keys(by).sort((a, b) => by[b].n - by[a].n || (a < b ? -1 : 1)), top = men.slice(0, 2), uniq = k => [...new Set(S.all.map(g => g[k]).filter(Boolean))], nTop = base.filter(g => g.top).length;
    const sel = (k, t, L, v) => L.length > (k === 'who' ? 2 : 1) ? '<select data-ghs="' + k + '" aria-label="' + t + '"><option value="">' + (k === 'who' ? '선수' : t + ' 전체') + '</option>' + L.map(x => '<option value="' + e(x) + '"' + (x === v ? ' selected' : '') + '>' + e(k === 'who' ? sur(x) + ' ' + by[x].n : x) + '</option>').join('') + '</select>' : '';
    const but = (k, on, t) => '<button type="button" data-ghb="' + e(k) + '" aria-pressed="' + on + '">' + t + '</button>';
    f.innerHTML = but('all', !S.top && !S.who, '전체') + (nTop ? but('top', S.top, '기억할 골 ' + nTop) : '') + top.map(n => but('@' + n, S.who === n, face(by[n].g, S.d) + e(sur(n)) + ' ' + by[n].n)).join('') + sel('who', '선수', men, S.who) + sel('comp', '대회', uniq('comp'), S.comp) + sel('season', '시즌', uniq('season').sort().reverse(), S.season);
  }
  function list() {
    const cg=Y.mods.clubgoal, z=cg.mark(S.d,S.all);
    S.show = S.all.filter(g => inScope(g) && (!S.top || g.top) && (!S.who || g.full === S.who)); const m = new Map(); S.show.forEach(g => { if (!m.has(g.mk)) m.set(g.mk, []); m.get(g.mk).push(g); });
    $('[data-ghn]').textContent = (S.season ? S.season + ' 시즌, ' : '모든 시즌, ') + '담긴 골 ' + S.show.length + '개';
    $('.gh-r').innerHTML = S.show.length ? [...m.values()].map(L => { const g = L[0]; return '<section><h4>' + badge(g.comp) + '<b>' + e(g.opp) + '</b><small>' + e(md(g.d) + (g.home ? ' 홈' : ' 원정')) + '</small><em>' + full(g) + '</em></h4>' + L.map(row).join('') + '</section>'; }).join('') : '<p class="gh-no">여기에 맞는 골이 아직 없어요.</p>';
    const wall=$('.cg-wall')?.open; $('.gh-r').insertAdjacentHTML('afterbegin',cg.strip(z,S.all)); if(wall)$('.cg-wall').open=true;
    map();
  }
  const row = g => '<button type="button" class="gh-i" data-ghg="' + e(g.key) + '"' + (S.cur && S.cur.key === g.key ? ' aria-current="true"' : '') + '><i class="gh-p">' + small(g) + '</i>' + face(g, S.d) + '<span><b>' + e((H.min(g.min) ? H.min(g.min) + '′ ' : '') + (g.who || '우리 골')) + '</b><small>' + (g.clubNo ? g.clubNo + '호 · ' : '') + e(g.ast ? '도움 ' + g.ast : score(g)) + '</small></span>' + (g.tag ? '<u' + (g.top ? ' class="on"' : '') + '>' + e(g.tag) + '</u>' : '') + '</button>';
  function map() {
    const box = $('.gh-map'), L = S.show.filter(g => g.w2 && g.w2.who), c = S.cur && S.cur.w2 && S.cur.w2.who ? S.cur : null; box.hidden = !L.length; S.el.classList.toggle('gh-low', !S.all.some(g => g.w2 && g.w2.who)); if (box.hidden) return;
    const deep = Math.max(...L.map(g => g.w2.p[g.w2.p.length - 1][1]));
    box.innerHTML = svg(clamp(deep + 3, 24, 48), L.filter(g => g !== c).map(g => { const z = g.w2.p[g.w2.p.length - 1]; return '<g data-ghg="' + e(g.key) + '"><title>' + e((g.who || '우리 골') + ' ' + md(g.d) + ' ' + g.opp) + '</title><circle cx="' + z[0] + '" cy="' + z[1] + '" r="2.2" fill="transparent"/><circle cx="' + z[0] + '" cy="' + z[1] + '" r="1" fill="#fff"/></g>'; }).join('') + (c ? line({ ...c.w2, p: c.w2.p.slice(-1) }, 1) : ''), true) + '<p>골을 넣은 자리 ' + L.length + '곳, 점을 누르면 재생해요</p>';
  }
  function facts(g) {
    const F = []; if (g.clubNo) F.push([g.clubNo+'호','구단 골']); if (g.tag) F.push([g.tag, '어떤 골']); if (g.ast) F.push([g.ast, '도움']); if (g.w2) { if (g.w2.m && !g.tag.includes('m')) F.push([g.w2.m + 'm', '골대까지 거리']); if (g.w2.fk && !g.ast) { if (g.tag !== '직접 프리킥') F.push(['직접 프리킥', '골이 나오기까지']); } else if (g.w2.n && !g.tag.startsWith('패스')) F.push(['패스 ' + g.w2.n + '번', '골이 나오기까지']); }
    if (F.length < 4 && g.r && g.r.stage) F.push([g.r.stage, g.comp]); if (F.length < 4 && full(g)) F.push([full(g), '경기 결과']);
    $('.gh-facts').innerHTML = F.slice(0, 4).map(([a, b]) => '<div><b>' + e(a) + '</b><span>' + e(b) + '</span></div>').join('');
  }

  // ── playing ──────────────────────────────────────────────────
  function stopStage(s) { cancelAnimationFrame(s.raf); clearTimeout(s.wait); s.draw = null; if (s.vid) { s.vid.onended = s.vid.onerror = s.vid.ontimeupdate = null; s.vid.pause(); s.vid = null; } if (s.url) { URL.revokeObjectURL(s.url); s.url = ''; } }
  async function play(g) {
    if (!S || !g) { if (S) $('.gh-st').innerHTML = '<p class="gh-no">아직 남겨 둔 골이 없어요.</p>'; return; }
    const me = S, id = me.id = (me.id || 0) + 1; stopStage(me); me.cur = g; me.has = {}; me.clip = me.film = null; me.stop = false; me.bad = 0;
    me.el.querySelectorAll('.gh-i').forEach(b => b.dataset.ghg === g.key ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    const r = $('.gh-r'), b = r.querySelector('[aria-current]'); if (b) { const y = b.getBoundingClientRect(), z = r.getBoundingClientRect(); if (y.top < z.top + 40 || y.bottom > z.bottom) r.scrollTop += y.top - z.top - z.height / 3; }
    $('.gh-st').innerHTML = (g.n ? '<img src="' + B.src(g.n) + '" alt="">' : '') + '<div class="gh-cap">' + face(g, me.d) + '<div><b>' + e((H.min(g.min) ? H.min(g.min) + '′ ' : '') + (g.who || '우리 골')) + '</b><span>' + e(md(g.d) + ' ' + g.opp + ' ' + score(g)) + '</span></div>' + badge(g.comp) + '</div>';
    const pic = $('.gh-st > img'); if (pic) { me.has.pic = true; pic.onerror = () => { if (S === me && me.id === id) { me.has.pic = false; pic.remove(); if (me.kind === 'pic') ctl(); } }; }
    me.kind = 'pic'; facts(g); map(); ctl();
    const film = !g.n ? null : lib('goalfilm').then(m => m && m.get(g.n)).catch(() => null), clip = clipOf(me.d, g).catch(() => null);
    const [f, c] = await Promise.all([film, clip]); if (S !== me || me.id !== id) return;
    if (f) { me.has.film = true; me.url = URL.createObjectURL(f); } if (c) { me.has.flat = true; me.clip = c; }
    show(me.has[want] ? want : ['film', 'flat', 'pic'].find(k => me.has[k]) || 'pic');
  }
  function show(k) {
    const me = S, st = $('.gh-st'); cancelAnimationFrame(me.raf); clearTimeout(me.wait); if (me.vid) { me.vid.onended = me.vid.onerror = null; me.vid.pause(); } me.vid = me.draw = null; me.kind = k; me.stop = false; st.querySelectorAll('video,canvas').forEach(z => z.remove()); bar(0);
    if (k === 'film') {
      const v = me.vid = document.createElement('video'); v.muted = v.autoplay = v.playsInline = true; v.src = me.url; v.onloadeddata = () => { v.playbackRate = speed; }; v.ontimeupdate = () => bar(v.currentTime / v.duration); v.onended = over;
      v.onerror = () => { if (S !== me || me.vid !== v) return; me.has.film = false; show(me.has.flat ? 'flat' : 'pic'); }; st.prepend(v);
    } else if (k === 'flat') {
      const c = document.createElement('canvas'); c.height = 720; c.width = Math.round(720 * clamp(st.clientWidth / st.clientHeight || 1.78, 1.5, 2.4)); st.prepend(c); const A = stage2d(c, me.G, me.clip, me.cur); let t = 0, was = 0; me.draw = A;
      const step = now => { if (S !== me || me.draw !== A) return; if (was && !me.stop) t += Math.min(100, now - was) * speed; was = now; A.draw(Math.min(t, A.end)); bar(t / (A.end + 900)); if (t >= A.end + 900) return over(); me.raf = requestAnimationFrame(step); };
      A.again = () => { t = was = 0; me.raf = requestAnimationFrame(step); }; me.raf = requestAnimationFrame(step);
    } else if (auto) me.wait = setTimeout(over, 4000);
    ctl();
  }
  const bar = u => { const i = S && $('.gh-bar i'); if (i) i.style.width = clamp(u || 0, 0, 1) * 100 + '%'; };
  function step(n) { const i = S.show.findIndex(g => S.cur && g.key === S.cur.key); return S.show[i + n]; }
  function over() { if (!S) return; const g = auto && step(1); if (g) S.wait = setTimeout(() => play(g), S.kind === 'pic' ? 0 : 700); else { S.stop = true; S.ended = true; ctl(); } }
  function pause() {
    const me = S; if (me.kind === 'pic') return;
    if (me.ended) { me.ended = false; me.stop = false; me.vid ? me.vid.play() : me.draw.again(); } else { me.stop = !me.stop; if (me.vid) me.stop ? me.vid.pause() : me.vid.play(); } ctl();
  }
  function ctl() {
    const m = S, on = document.activeElement, keep = on && on.closest && on.closest('.gh-ct') && on.dataset.ghc, L = Object.keys(KIND).filter(k => m.has[k]), run = m.kind !== 'pic', b = (k, t, x) => '<button type="button" data-ghc="' + k + '"' + (x || '') + '>' + t + '</button>'; if (!m.stop) m.ended = false;
    const x = m.cur, f = m.kind === 'film' ? m.url : m.kind === 'pic' && m.has.pic ? B.src(x.n) : '';
    // Every button keeps its place whatever is on show: what does not apply is greyed, not taken away.
    $('.gh-ct').innerHTML = b('run', m.ended ? '↻ 다시' : m.stop ? '▶ 재생' : '❚❚ 멈춤', run ? '' : ' disabled') + b('prev', '‹ 앞 골', step(-1) ? '' : ' disabled') + b('next', '다음 골 ›', step(1) ? '' : ' disabled') + b('auto', '이어 보기', ' aria-pressed="' + auto + '" title="골이 끝나면 다음 골로 넘어가요"') + '<div class="gh-bar"><i></i></div>'
      + (L.length > 1 ? L.map(k => b('k' + k, KIND[k], ' aria-pressed="' + (k === m.kind) + '"')).join('') : '') + b('slow', '느리게', ' aria-pressed="' + (speed < 1) + '"' + (run ? '' : ' disabled')) + (f ? '<a data-ghc="save" title="' + (m.kind === 'film' ? '영상' : '사진') + '을 내 PC에 저장해요" href="' + e(f) + '" download="' + e('Yagobi_골_' + x.d + (x.who ? '_' + x.who : '') + (m.kind === 'film' ? '.mp4' : '.jpg')) + '">저장</a>' : b('save', '저장', ' disabled title="영상이나 사진을 볼 때 저장할 수 있어요"'));
    if (keep) { const z = m.el.querySelector('[data-ghc="' + keep + '"]'); if (z && !z.disabled) z.focus({ preventScroll: true }); }
  }
  document.addEventListener('click', ev => {
    const t = ev.target; if (!S || !t || !t.closest) return; if (t === S.el || t.closest('[data-ghx]')) return shut(); if (!S.el.contains(t)) return; let b;
    if ((b = t.closest('[data-ghg]'))) return void play(S.all.find(g => g.key === b.dataset.ghg));
    if ((b = t.closest('[data-ghb]'))) { const k = b.dataset.ghb; S.top = k === 'top'; S.who = k[0] === '@' && S.who !== k.slice(1) ? k.slice(1) : ''; return again(k); }
    if (!(b = t.closest('[data-ghc]'))) return; const k = b.dataset.ghc;
    if (k === 'save') B.saved(S.kind === 'film'); else if (k === 'run') pause(); else if (k === 'prev') play(step(-1)); else if (k === 'next') play(step(1)); else if (k === 'auto') { auto = !auto; if (!auto && S.kind === 'pic') clearTimeout(S.wait); else if (auto && (S.ended || S.kind === 'pic')) over(); ctl(); }
    else if (k === 'slow') { speed = speed < 1 ? 1 : .5; if (S.vid) S.vid.playbackRate = speed; ctl(); } else if (k[0] === 'k') { want = k.slice(1); show(want); }
  });
  function again(focus) { filters(); list(); if (focus) { const z = [...S.el.querySelectorAll('[data-ghb]')].find(x => x.dataset.ghb === focus); if (z) z.focus({ preventScroll: true }); } $('.gh-r').scrollTop = 0; if (S.show.length && !S.show.some(g => S.cur && g.key === S.cur.key)) play(S.show[0]); else ctl(); }
  document.addEventListener('change', ev => { const t = ev.target, k = S && t && t.dataset && t.dataset.ghs; if (!k) return; S[k] = t.value; if (k === 'who') S.top = false; else if (S.who && !S.all.some(g => inScope(g) && g.full === S.who)) S.who = ''; t.blur(); again(); const z = S.el.querySelector('select[data-ghs="' + k + '"]'); if (z) z.focus({ preventScroll: true }); });
  document.addEventListener('focusout', ev => { if (S && S.late && ev.target.tagName === 'SELECT') { S.late = false; setTimeout(() => S && filters(), 0); } });
  document.addEventListener('keydown', ev => {
    if (!S) return; const f = ev.target.closest ? ev.target.closest('button,a,select') : null;
    if (ev.key === 'Escape') { ev.stopPropagation(); return shut(); } if (ev.target.tagName === 'SELECT') return;
    if (ev.key === ' ' && !f) { ev.preventDefault(); return pause(); }
    const n = ev.key === 'ArrowLeft' ? -1 : ev.key === 'ArrowRight' ? 1 : 0; if (n) { ev.preventDefault(); ev.stopPropagation(); const g = step(n); if (g) play(g); return; }
    if (ev.key === 'Tab') { const L = [...S.el.querySelectorAll('button:not(:disabled),a[href],select,[tabindex="0"]')], a = L[0], z = L[L.length - 1]; if (ev.shiftKey && document.activeElement === a) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); } }
  }, true);

  let done = false;
  function css() {
    if (done) return; done = true; const s = document.createElement('style'); s.id = 'gh-css';
    s.textContent = `.gh-box{width:min(1900px,100%);height:min(1200px,100%)}.gh{padding:16px}.gh .gb-box header{flex-wrap:wrap;margin-bottom:12px}.gh-fil{display:flex;gap:7px;flex-wrap:wrap;margin-left:auto}.gh .gb-box header [data-ghx]{margin-left:0}
.gh .gb-box header button,.gh select,.gh-ct button,.gh-ct a{font:inherit;font-size:14px;font-weight:600;color:inherit;background:transparent;border:1px solid var(--line);border-radius:7px;padding:5px 11px;min-height:34px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.gh select{max-width:170px;background:var(--panel,#1b1d22)}
.gh .gb-box button[aria-pressed=true]{background:var(--acc);border-color:var(--acc);color:var(--on-acc,#111)}.gh button:disabled{opacity:.4;cursor:default}.gh-fil .gh-f{width:22px;height:22px;font-size:10px}
.gh-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(330px,min(28vw,520px));gap:14px;flex:1;min-height:0}.gh-l{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0}
.gh-st{position:relative;flex:0 1 auto;width:100%;aspect-ratio:16/9;min-height:180px;border-radius:10px;overflow:hidden;background:#2c7a40}.gh-st>img,.gh-st>video,.gh-st>canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}.gh-st>canvas~img,.gh-st>video~img{display:none}
.gh-cap{position:absolute;left:12px;bottom:12px;max-width:calc(100% - 24px);display:flex;align-items:center;gap:11px;background:rgba(12,12,16,.85);color:#fff;border-radius:10px;padding:8px 14px 8px 9px}.gh-cap>div{min-width:0}.gh-cap b{display:block;font-size:21px;line-height:1.2}.gh-cap span:not(.gh-f){font-size:14px;opacity:.85}.gh-cap .gh-f{width:48px;height:48px;font-size:15px}.gh-cap .gh-c{width:40px;height:40px}
.gh-f{position:relative;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;overflow:hidden;flex:none;background:color-mix(in srgb,currentColor 18%,transparent);font-size:12px;font-weight:700}.gh-f img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:var(--panel,#222)}.gh-c{width:26px;height:26px;object-fit:contain;flex:none}
.gh-ct [data-ghc=run]{min-width:84px;justify-content:center}.gh-ct{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.gh-bar{flex:1;min-width:60px;height:6px;border-radius:3px;background:var(--line);overflow:hidden}.gh-bar i{display:block;height:100%;width:0;background:var(--acc)}
.gh-bt{display:grid;grid-template-columns:1fr 1fr;gap:10px;flex:1 1 150px;min-height:128px;max-height:340px}.gh-facts{display:grid;grid-template-columns:1fr 1fr;gap:8px;min-width:0}.gh-facts div{background:var(--panel2,transparent);border:1px solid var(--line);border-radius:8px;padding:6px 12px;display:flex;flex-direction:column;justify-content:center;min-width:0}.gh-facts b{font-size:17px}.gh-facts b,.gh-facts span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gh-facts span{font-size:13px;color:var(--muted)}
.gh-map{position:relative;border-radius:8px;overflow:hidden;background:#2c7a40}.gh-map[hidden]{display:none}.gh-map svg{position:absolute;inset:0;width:100%;height:100%}.gh-map g[data-ghg]{cursor:pointer}.gh-map g[data-ghg]:hover circle+circle{fill:#ffe14a}.gh-map p{position:absolute;left:8px;bottom:7px;margin:0;background:rgba(12,12,16,.8);color:#fff;border-radius:6px;padding:2px 8px;font-size:13px;pointer-events:none}.gh-facts:has(+[hidden]){grid-column:1/-1;grid-template-columns:repeat(4,1fr);align-content:start;grid-auto-rows:72px}.gh-low .gh-box{height:auto;max-height:min(1200px,100%)}.gh-low .gh-bt{flex:none;min-height:0}
.gh-r{overflow:auto;overscroll-behavior:contain;min-height:0;padding-right:4px}.gh-r section{content-visibility:auto;contain-intrinsic-size:auto 220px}.gh-r h4{display:flex;align-items:center;gap:8px;margin:0 0 6px;padding-top:4px;font-size:15px}.gh-r section+section h4{padding-top:12px}.gh-r h4 b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gh-r h4 small{color:var(--muted);font-weight:500;font-size:13px;white-space:nowrap}.gh-r h4 em{margin-left:auto;font-style:normal;font-weight:800;font-size:16px}
.gh .gh-i{font:inherit;color:inherit;text-align:left;cursor:pointer;display:flex;align-items:center;gap:10px;width:100%;margin:0 0 6px;padding:0 10px 0 0;border:1px solid var(--line);border-radius:8px;background:var(--panel2,transparent);overflow:hidden}.gh-i:hover,.gh-i:focus-visible{border-color:var(--acc)}.gh-i[aria-current]{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}
.gh-p{position:relative;flex:none;width:104px;height:56px;background:#2c7a40;overflow:hidden}.gh-p svg,.gh-p img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.gh-p img{object-view-box:inset(8% 19% 30%)}.gh-i>span:not(.gh-f){min-width:0;flex:1}.gh-i b,.gh-i small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gh-i b{font-size:15px}.gh-i small{font-size:13px;color:var(--muted)}
.gh-pn{display:block;aspect-ratio:16/9;background:#2c7a40}.gh-pn svg{display:block;width:100%;height:100%}.gh-pf{position:relative;overflow:hidden}.gh-pf img{display:block;width:100%;height:100%;object-fit:cover;object-view-box:inset(8% 19% 30%)}.gh-pf b{position:absolute;right:8px;bottom:8px;background:rgba(12,12,16,.85);color:#fff;border-radius:6px;padding:2px 8px;font-size:13px;font-style:normal}
.gh-i u{text-decoration:none;flex:none;font-size:13px;font-weight:700;border:1px solid var(--line);border-radius:5px;padding:1px 6px;white-space:nowrap}.gh-i u.on{background:var(--acc);border-color:var(--acc);color:var(--on-acc,#111)}.gh-no{padding:24px;text-align:center;color:var(--muted)}
@media(max-width:1400px) and (min-width:1001px){.gh-i>.gh-f{display:none}.gh-p{width:88px;height:50px}}
@media(max-width:1000px){.gh-box{overflow:auto}.gh-g{grid-template-columns:minmax(0,1fr);flex:none}.gh-l,.gh-r{min-height:auto}.gh-r{overflow:visible}.gh-bt{flex:none;max-height:none}.gh-map{min-height:150px}.gh-fil{margin-left:0;order:3;width:100%}.gh .gb-box header [data-ghx]{margin-left:auto}}
@media(max-width:1130px) and (min-width:1001px){.gh .gh-p{width:66px}.gh .gh-i{gap:8px}}
@media(max-width:620px){.gh-i>.gh-f{display:none}.gh-p{width:84px}.gh-bt{grid-template-columns:1fr}.gh-map{height:150px}.gh-i u{max-width:110px;overflow:hidden;text-overflow:ellipsis}.gh-cap b{font-size:17px}}`;
    document.head.appendChild(s);
  }
  // The four latest goals in the record room: a drawing of the goal in place of the far picture, where the 2D record is there.
  async function fill(d, box) {
    const m = await lib('goalclip'), G = m && m._; if (!G) return; const k = U.careerKey(d, 'gpath4'), W = U.loadJson(k, {}) || {}, R = new Map(recs(d).filter(Boolean).map(r => [mkey(r.home, r.away, r.date), r])), all = B.photos(d); let ch = false; css(); let films = []; try { films = JSON.parse(localStorage.getItem('yagobi.gfilms') || '[]') || []; } catch (_) { }
    for (const b of box.querySelectorAll('[data-gbp]')) {
      const x = all.find(q => q.n === b.dataset.gbp); if (!x) continue; const mk = mkey(x.h, x.a, x.d);
      if (!(x.n in W) && G.idx()[mk]) { const c = (await G.byMatch(mk, d, R.get(mk))).find(z => z.clip && z.clip.pho === x.n || z.side === x.side && +z.hs === +x.hs && +z.as === +x.as); if (c && c.clip) { let w = null; try { w = way(G, c.clip, H.shirt(d, H.eventOf(R.get(mk), x))); } catch (_) { } W[x.n] = w || 0; ch = true; } }
      const g = make(d, x, R, W), film = films.includes(x.n), img = b.querySelector('img'), sm = b.querySelector('small'); if (film && img) img.outerHTML = '<i class="gh-pn gh-pf"><img src="' + B.src(x.n) + '" alt=""><b>▶ 영상</b></i>'; else if (g.w2 && img) img.outerHTML = '<i class="gh-pn">' + svg(35, line(g.w2)) + '</i>'; if (g.tag && sm) sm.textContent = g.tag + ' · ' + sm.textContent;
    }
    if (ch) { const now = U.loadJson(k, {}) || {}; U.saveJson(k, { ...W, ...now }); }
  }
  // after-flow-v1: our goals of one match, first to last, each with what there is to show (2D record, else the photo). For the 골 step of the result window.
  async function of(d, mks, rec) {
    const m = await lib('goalclip'), G = m && m._, W = U.loadJson(U.careerKey(d, 'gpath3'), {}) || {}, R = new Map(recs(d).filter(Boolean).map(r => [mkey(r.home, r.away, r.date), r])), out = [], I = G ? G.idx() : {};
    for (const mk of new Set(mks)) {
      if (rec && !((R.get(mk) || {}).ev || []).length) R.set(mk, rec);
      const mine = B.photos(d).map(x => make(d, x, R, W)).filter(g => g.mk === mk); let L = []; if (G && I[mk]) try { L = await G.byMatch(mk, d, R.get(mk)); } catch (er) { U.diag('goalhall of', er); }
      for (const x of L) {
        if (x.mine !== (x.side === 'h') || !x.clip || !x.clip.f || x.clip.f.length < 6) continue;
        let g = mine.find(q => q.side === x.side && q.hs === +x.hs && q.as === +x.as); if (!g) mine.push(g = make(d, { uid: x.uid, d: x.date, side: x.side, t: x.min, hs: x.hs, as: x.as, h: x.home, a: x.away }, R, W));
        g.clip = x.clip; if (!g.w2) { try { g.w2 = way(G, x.clip, H.shirt(d, g.v)); } catch (_) { } [g.tag, g.top] = label(g); }
      }
      out.push(...mine);
    }
    return out.filter(g => g.clip || g.n).sort((a, b) => a.hs + a.as - b.hs - b.as);
  }
  const film = (cv, g) => stage2d(cv, Y.mods.goalclip._, g.clip, g);
  Y.mods.goalhall = { open, fill, of, film, _: { way, label, make } };
})();
