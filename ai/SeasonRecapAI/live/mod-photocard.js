/* 야고비 · 골 사진 카드 · 사진 한 장 맞추기 (mod-photocard.js, photo-card-v1 · puzzle-v1; jacob 12-26 "넷 다 만들기", sheets 1 and 3)
 *   골 사진 카드: 골 순간 사진(careerKey 'gshot')에서 경기마다 한 장. 결승골, 마지막 동점골, 선제골 순서로 저절로 고른다. 카드 책 오른쪽 쪽에 두 칸으로 꽂힌다.
 *         careerKey 'gcard' [{n 사진, d 날짜, o 상대, H 홈, s 점수, t 분, w 득점자, p 도움, l 이름표, c 대회, i 시즌 몇 호, og, z 무게, sea, cl 구단}] 최근 600장.
 *         카드가 된 사진은 DLL이 오래된 사진을 지울 때 남겨 둔다 (POST /api/goal/keep).
 *   사진 한 장 맞추기: 이번 시즌 가장 큰 골의 사진이 열두 조각. 선발이 가장 많은 열한 명이 저마다 선발 8경기에 한 조각, 감독은 8경기를 치르면 한 조각.
 *         careerKey 'gpuz' {"구단|시즌": {n, t, s, e: [[이름, id, 선발]], g 경기 수, at 게임 날짜, f 끝}}. 카드 책 마지막 장과 엔딩 크레딧에 남는다.
 * 카드 책, 경기 결과 화면, 엔딩 크레딧이 열 때만 불러온다. 타이머 없음, 사진을 더 찍지 않음, FM에 보내는 것 없음. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || !Y.mods || Y.mods.photocard) return;
  const NEED = 8, KEEP = 600, ALT = '/np-stad.webp';
  const e = Y.esc, U = window.YG_COH(), day = s => String(s || '').slice(0, 10), nm = s => Y.cleanName(s || ''), sur = s => Y.lastName(nm(s));
  const load = (d, k, or) => U.loadJson(U.careerKey(d, k), or) || or, save = (d, k, v) => U.saveJson(U.careerKey(d, k), v);
  const src = n => '/img/goal/' + String(n).split('/').map(encodeURIComponent).join('/');
  const kd = s => (+s.slice(5, 7)) + '월 ' + (+s.slice(8, 10)) + '일', G = () => Y.mods.goalbook;
  const shots = d => (Y.goalPhos ? Y.goalPhos(d) : []).length > 0;
  // The photo list is read by 골 사진첩, which also finds out who scored. True = nothing left to load.
  function ready(d, then) { if (!shots(d) || G()) return true; if (then) Y.loadMod('goalbook', then, function () { }); return false; }

  // ── 카드 고르기 ───────────────────────────────────────────────
  // The score after the goal tells what it was worth: no names needed.
  function worth(x, gf, ga) {
    const h = x.side === 'h', us = +(h ? x.hs : x.as), ts = +(h ? x.as : x.hs), m = parseInt(G()._.min(x.t), 10) || 0, late = m >= 85;
    if (gf > ga && us === ga + 1) return { r: 3, m, l: late ? '극장골' : '결승골', z: late ? 9 : 6 };
    if (gf === ga && us === gf && ts === ga) return { r: 2, m, l: late ? '극장 동점골' : '동점골', z: late ? 6 : 3 };
    return us === 1 && !ts ? { r: 1, m, l: '선제골', z: 1 } : { r: 0, m, l: '골', z: 0 };
  }
  // "시즌 9호골", only when the matches on record add up to FM's own number for him.
  function nth(d, x, r, home) {
    const who = nm(x.who), p = (d.squad || []).find(q => nm(q.name) === who); if (!p || !(+p.goals > 0)) return 0;
    let all = 0, before = 0; try { (Y.perfAll(d).games || []).forEach(g => { if (!g || g.multi) return; const q = (g.ps || []).find(y => nm(y.n) === who), n = q && +q.g || 0; all += n; if (day(g.date) < day(r.date)) before += n; }); } catch (_) { return 0; }
    if (all !== +p.goals) return 0;
    return before + (r.ev || []).filter(v => v && v.k === 'goal' && !v.og && !!v.home === home && nm(v.who) === who && (parseInt(v.t, 10) || 0) <= x.m).length;
  }
  function sync(d) {
    let L = load(d, 'gcard', []); if (!Array.isArray(L)) L = [];
    if (!G()) return L;
    const P = G().photos(d); if (!P.length) return L;
    const by = new Map(), key = (dd, o) => dd + '|' + nm(o), from = P[P.length - 1].d, rec = (Y.mcStore(d).list || []), now = day(d.gameDate), old = JSON.stringify(L), rival = d.extras && d.extras.rival && d.extras.rival.team;
    P.forEach(x => { const k = key(x.d, x.side === 'h' ? x.a : x.h); by.has(k) ? by.get(k).push(x) : by.set(k, [x]); });
    // a match played again without a picture gives its card back; anything older than the list stays
    L = L.filter(c => c.d < from || c.d > now || c.cl !== d.club || by.has(key(c.d, c.o)));
    by.forEach((X, k) => {
      const x0 = X[0], home = x0.side === 'h', opp = home ? x0.a : x0.h, r = rec.find(q => q && !q.live && q.hs != null && day(q.date) === x0.d && nm(home ? q.away : q.home) === nm(opp)), i = L.findIndex(c => key(c.d, c.o) === k);
      if (x0.d > now) return;
      if (!r) { if (i >= 0 && !X.some(x => x.n === L[i].n)) L.splice(i, 1); return; }
      if (Y.isFriendlyComp(r.comp)) return;
      const gf = +(home ? r.hs : r.as), ga = +(home ? r.as : r.hs), b = X.filter(x => +(home ? x.hs : x.as) <= gf && +(home ? x.as : x.hs) <= ga).map(x => ({ x, ...worth(x, gf, ga) })).sort((a, c) => c.r - a.r || c.m - a.m)[0];
      if (!b) { if (i >= 0) L.splice(i, 1); return; }
      const ev = G()._.eventOf(r, b.x), og = !!(ev && (ev.og || ev.k === 'og')), st = String(r.stage || r.st || '');
      let z = b.z; if (b.r > 1 && /결승(?!골)|^final$/i.test(st) && !/준|8강|4강|semi|quarter/i.test(st)) z += 5; else if (b.r > 1 && /준결승|4강|semi/i.test(st)) z += 3; if (b.r && rival && nm(rival) === nm(opp)) z += 2;
      const c = { n: b.x.n, d: x0.d, o: opp, H: home ? 1 : 0, s: r.hs + ' : ' + r.as, t: G()._.min(b.x.t), w: og ? '' : b.x.w || (ev && ev.who ? sur(ev.who) : ''), p: b.x.p || '', l: b.l, c: r.comp || '', z, sea: r.season || G()._.seasonOf(x0.d), cl: nm(home ? x0.h : x0.a) === nm(d.club) ? d.club : home ? x0.h : x0.a };
      if (og) c.og = 1; const no = !og && ev && ev.who ? nth(d, { who: ev.who, m: parseInt(ev.t, 10) || b.m }, r, home) : 0, was = i >= 0 ? L[i] : null; if (no) c.i = no; else if (was && was.n === c.n && was.i) c.i = was.i;
      if (was) L[i] = c; else L.push(c);
    });
    L.sort((a, b) => a.d < b.d ? -1 : 1); L = L.slice(-KEEP);
    if (JSON.stringify(L) !== old) { save(d, 'gcard', L); hold(L); }
    return L;
  }
  function hold(L) { try { fetch('/api/goal/keep', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'text/plain' }, body: L.map(c => c.n).join('\n') }).catch(function () { }); } catch (_) { } }
  // Newest first; a game loaded from an older save does not show what it has not played yet.
  const cards = (d, sea) => sync(d).filter(c => c.cl === d.club && c.d <= day(d.gameDate) && (!sea || c.sea === sea)).sort((a, b) => a.d < b.d ? 1 : -1);
  const biggest = L => L.filter(c => c.z > 0).sort((a, b) => b.z - a.z || (a.d < b.d ? -1 : 1))[0] || L[L.length - 1] || null;
  const title = c => (c.og ? '상대 자책골' : c.w || '우리 골') + (c.t ? ' ' + c.t + '′' : ''), game = c => c.o + ' ' + (c.H ? '홈 ' + c.s : '원정 ' + String(c.s || '').replace(/^(\d+)(\s*:\s*)(\d+)$/, '$3$2$1'));
  function card(c, tag) {
    css(); tag = tag || 'button';
    return '<' + tag + (tag === 'button' ? ' type="button" data-pcbig="' + e(c.n) + '" title="크게 보기"' : '') + ' class="pcd"><img src="' + src(c.n) + '" alt="' + e(title(c) + ' 골 순간') + '" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + ALT + '\'"><span><b>' + e(title(c)) + '</b><small>' + e(game(c)) + '</small></span></' + tag + '>';
  }

  // ── 크게 보기 ─────────────────────────────────────────────────
  let V = null;
  function shut() { if (!V) return; const f = V.from; V.el.remove(); V = null; if (f && f.isConnected) f.focus({ preventScroll: true }); }
  function big(d, name) {
    const c = cards(d).find(x => x.n === name); if (!c) return; const from = V ? V.from : document.activeElement; if (V) V.el.remove(); css();
    const r = (Y.mcStore(d).list || []).find(q => q && q.id && day(q.date) === c.d && nm(c.H ? q.away : q.home) === nm(c.o)), el = document.createElement('div');
    el.className = 'pco'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '골 사진 카드');
    el.innerHTML = '<div class="pcb"><button type="button" class="pcx" data-pcx aria-label="닫기">✕</button>' + card(c, 'div') + '<div class="pci"><h3>' + (c.i ? '시즌 ' + c.i + '호골,<br>' : '') + e((c.H ? '홈 ' : '원정 ') + c.l) + '</h3><p>' + (c.p ? '도움 ' + e(c.p) + '<br>' : '') + e(c.d.slice(0, 4) + '년 ' + kd(c.d)) + (c.c ? '<br>' + e(c.c) : '') + '</p>' + (r ? '<button type="button" data-pcgo="' + e(r.id) + '">이 경기 보기</button>' : '') + '</div></div>';
    document.body.appendChild(el); V = { el, from }; el.querySelector('[data-pcx]').focus({ preventScroll: true });
  }
  document.addEventListener('click', ev => {
    const t = ev.target; if (!t.closest) return; let b;
    if ((b = t.closest('[data-pcbig]'))) { ev.stopPropagation(); return big(Y.data(), b.dataset.pcbig); }
    if (!V) return;
    if ((b = t.closest('[data-pcgo]'))) { const st = Y.state; st.mcSel = b.dataset.pcgo; st.mcDirect = true; V.from = null; shut(); return Y.navGo('analysis'); }
    if (t === V.el || t.closest('[data-pcx]')) shut();
  }, true);
  document.addEventListener('keydown', ev => { if (V && ev.key === 'Escape') { ev.stopPropagation(); shut(); } }, true);

  // ── 경기 결과 화면에 한 번 ────────────────────────────────────
  function fresh(d, g) {
    if (!(Y.goalPhos ? Y.goalPhos(d, g.date) : []).length) return '';
    const draw = () => { const c = cards(d).find(x => x.d === day(g.date) && nm(x.o) === nm(g.opp)); return c ? '<em>새 카드</em>' + card(c) + '<p>카드 책 오른쪽 첫 자리에 꽂아 두었어요.</p>' : ''; };
    if (ready(d)) { const h = draw(); return h ? '<div class="pcn mr-pc">' + h + '</div>' : ''; }
    const id = 'pcn' + Date.now().toString(36); ready(d, () => { const el = document.getElementById(id), h = el && draw(); if (h) { el.innerHTML = h; el.hidden = false; } else if (el) el.remove(); });
    return '<div class="pcn mr-pc" id="' + id + '" hidden></div>';
  }

  // ── 사진 한 장 맞추기 ─────────────────────────────────────────
  const played = d => { try { return Y.seasonGames(d).filter(g => g && g.res && !Y.isFriendlyComp(g.comp)).length; } catch (_) { return 0; } };
  // {n, t, s, e: eleven, g, open, f}: written down for the season being played, read back for the ones before it.
  function puzzle(d, sea) {
    const all = load(d, 'gpuz', {}), k = (d.club || '') + '|' + sea; let q = all[k];
    if (sea === d.season) {
      const at = day(d.gameDate), g = Math.max(played(d), ...(d.squad || []).map(p => p && !p.loanedIn && +p.starts || 0)), E = (d.squad || []).filter(p => p && p.name && +p.starts > 0).map(p => [nm(p.name), p.id, +p.starts]);
      if (q && q.at <= at) (q.e || []).forEach(x => { if (!E.some(y => y[0] === x[0]) && !(d.squad || []).some(p => nm(p.name) === x[0])) E.push(x); });   // someone who left keeps his piece
      E.sort((a, b) => b[2] - a[2] || (a[0] < b[0] ? -1 : 1));
      const L = cards(d, sea), c = biggest(L), n = { e: E.slice(0, 11), g }; if (c) { n.n = c.n; n.t = title(c); n.s = game(c); } if (Y.reviewFinal(d)) n.f = 1;
      const same = q && JSON.stringify([q.e, q.g, q.n, q.t, q.s, q.f]) === JSON.stringify([n.e, n.g, n.n, n.t, n.s, n.f]);
      if (!same && (!q || q.at <= at) && (n.e.length || q)) {   /* an older save only looks */ n.at = at; all[k] = n; const K = Object.keys(all); K.slice(0, Math.max(0, K.length - 30)).forEach(x => delete all[x]); save(d, 'gpuz', all); }
      q = n;
    } else if (q) q = { ...q, f: 1 };
    if (!q || !(q.e || []).length) return null;
    return { ...q, open: q.e.filter(x => x[2] >= NEED).length + (q.g >= NEED ? 1 : 0) };
  }
  // The picture and what covers it. Twelve cells, the eleven in the order of their cards, the manager's last.
  function board(d, sea, q) {
    css(); const cell = i => { const x = q.e[i], left = x ? NEED - x[2] : NEED - q.g; if (i < 11 ? x && left <= 0 : left <= 0) return '<i></i>'; return '<i class="c"><b>' + (i === 11 ? '감독' : x ? e(sur(x[0])) : '') + '</b>' + (i === 11 ? '<span>' + left + '경기 남음</span>' : x ? '<span>선발 ' + left + '경기 남음</span>' : '<span>빈자리</span>') + '</i>'; };
    const done = q.open >= 12, end = q.f && done; let h = ''; if (!end) for (let i = 0; i < 12; i++) h += cell(i);
    return '<div class="pzl' + (end ? ' end' : '') + '"' + (end && q.n ? ' data-pcbig="' + e(q.n) + '"' : '') + '><img src="' + (q.n ? src(q.n) : ALT) + '" alt="' + (done ? e(q.t ? q.t + ' 골 순간' : '우리 경기장') : '맞추는 중인 사진') + '" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + ALT + '\'">' + (end ? '<div class="pzt"><b>' + e(sea + ' ' + (d.club || '')) + '</b>' + (q.t ? '<small>' + e(q.t + ', ' + q.s) + '</small>' : '') + '</div>' : '<div class="pzg">' + h + '</div>') + '</div>';
  }
  // The manager's own card in the eleven, on the tactics board.
  const boss = q => '<div class="yfc ykc-bk sm pcm" title="감독 카드"><img src="/np-board.webp" alt=""><b class="ykc-n">감독</b><span class="ykc-k"><span>' + q.g + '경기</span></span></div>';
  // 엔딩 크레딧: the season's picture, finished or as far as it came.
  function credit(d) {
    const q = puzzle(d, d.season); if (!q || q.open < 12 || !q.n) return '';
    css(); return '<div class="b"><small>열한 명이 맞춘 사진</small><div class="pzc">' + board(d, d.season, { ...q, f: 1 }).replace(/ data-pcbig="[^"]*"/, '') + '</div><p>' + e(q.e.map(x => sur(x[0])).join(', ')) + '</p></div>';
  }

  let done = false;
  function css() {
    if (done) return; done = true; const s = document.createElement('style'); s.id = 'pc-css';
    s.textContent = `button.pcd{all:unset;cursor:pointer}.pcd.pcd{box-sizing:border-box;position:relative;display:block;overflow:hidden;border-radius:11px;background:#14251a;box-shadow:0 3px 9px rgba(20,14,8,.42);color:#fff;text-align:left}
button.pcd:focus-visible{outline:3px solid #6cb2ff;outline-offset:2px}.pcd img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;border-radius:0}button.pcd img[src^="/img/goal/"]{object-view-box:inset(8% 19% 30%)}
.pcd::before{content:"";position:absolute;z-index:1;inset:0;background:linear-gradient(transparent 45%,rgba(0,0,0,.82))}.pcd::after{content:"";position:absolute;z-index:1;inset:4px;border:1px solid rgba(246,222,150,.75);border-radius:8px;pointer-events:none}
.pcd>span{position:absolute;z-index:2;left:16px;right:14px;bottom:14px;line-height:1.3;text-shadow:0 1px 3px rgba(0,0,0,.7)}.pcd>span>*{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff}.pcd b{font-size:20px;font-weight:800}.pcd small{font-size:13px;font-weight:600}
.pcn{margin-top:12px;max-width:320px;font-size:15px;line-height:1.5}.pcn[hidden]{display:none}.pcn>em{display:block;margin-bottom:6px;font-style:normal;font-weight:800;font-size:16px;color:var(--gold,var(--acc,#f2c14e))}.pcn>.pcd.pcd{aspect-ratio:16/10;width:100%}.pcn>p{margin:8px 0 0;word-break:keep-all}
.pco{position:fixed;inset:0;z-index:9400;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.72)}
.pcb{position:relative;box-sizing:border-box;width:min(1180px,100%);max-height:100%;overflow:auto;display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:28px;align-items:center;padding:26px;border:1px solid var(--line,#34373e);border-radius:14px;background:var(--panel,#1b1d22);color:var(--ink,#eef1f4)}
.pcb .pcd{aspect-ratio:16/9}.pcb .pcd>span{left:26px;bottom:24px}.pcb .pcd b{font-size:34px}.pcb .pcd small{font-size:18px}
.pci h3{margin:0 0 14px;padding:0;border:0;background:none;font-size:25px;line-height:1.35;font-weight:800;color:inherit;word-break:keep-all}.pci h3::before,.pci h3::after{display:none}.pci p{margin:0;font-size:16px;line-height:1.75;color:var(--sub,var(--muted,#c4c8d0))}
.pcb button:not(.pcd){font:inherit;color:inherit;cursor:pointer;border:1px solid var(--line,#34373e);border-radius:8px;background:var(--panel2,transparent)}.pci button{margin-top:20px;min-height:44px;padding:0 20px;font-size:16px!important;font-weight:700!important}.pcx{position:absolute;right:12px;top:12px;width:36px;height:36px}
.pzl{position:relative;overflow:hidden;border-radius:9px;background:#ddd0b9;box-shadow:0 3px 12px rgba(40,25,15,.38);aspect-ratio:5/6}.pzl.end{cursor:pointer}.pzl.pzl>img{position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;border-radius:0;object-fit:cover}
.pzg{position:absolute;inset:0;display:grid;grid-template:repeat(3,minmax(0,1fr))/repeat(4,minmax(0,1fr))}.pzg i{box-sizing:border-box;min-width:0;font-style:normal;box-shadow:inset 0 0 0 .5px rgba(255,255,255,.5)}.pzg .c{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:4px;background:#ddd0b9;border:1px dashed #9d8c79;box-shadow:none;color:#33291f;text-align:center}.pzg b{max-width:100%;font-size:16px;font-weight:750;overflow:hidden;text-overflow:ellipsis}.pzg span{font-size:13px;line-height:1.35;font-weight:600;color:#54473b;word-break:keep-all}
.pzt{position:absolute;inset:auto 0 0;padding:60px 24px 22px;background:linear-gradient(transparent,rgba(0,0,0,.85));color:#fff;text-align:left;line-height:1.35}.pzt b,.pzt small{display:block;color:#fff}.pzt b{font-size:24px;font-weight:800;word-break:keep-all}.pzl .pzt small{margin-top:3px;font-size:16px;color:#fff}
.pcm.pcm img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.82}.pcm::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(transparent 40%,rgba(0,0,0,.88))}.pcm>.ykc-n,.pcm>.ykc-k{z-index:2}
.pzc{width:min(640px,100%);margin:0 auto}.pzc .pzl{aspect-ratio:16/9;cursor:default}
@media(max-width:820px){.pcb{grid-template-columns:minmax(0,1fr);gap:16px;padding:14px}.pcb>.pcd{margin-top:44px}.pcb .pcd>span{left:18px;bottom:16px}.pcb .pcd b{font-size:22px}.pcb .pcd small{font-size:14px}.pci h3 br{display:none}.pci h3{font-size:21px}.pzg b{font-size:14px}.pzg span{font-size:12px}.pzt{padding:44px 16px 16px}.pzt b{font-size:19px}.pzt small{font-size:14px}}`;
    document.head.appendChild(s);
  }
  Y.mods.photocard = { ready, cards, card, fresh, puzzle, board, boss, credit, big, NEED, _: { worth, sync, biggest } };
})();
