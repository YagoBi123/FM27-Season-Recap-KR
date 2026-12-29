/* 야고비 · 지난 줄거리 (mod-prevfilm.js, prevfilm-v1; jacob 12-28 10:16 "1,4,5,6 ㄱ", 시안 6번)
 *   14일 넘게 쉬었다 켠 날, 홈 맨 위 한 장의 '줄거리로 읽기'를 누르면 드라마 앞부분처럼 다섯 장면을 넘겨 본다. 저절로 틀지 않는다.
 *   지나온 흐름 → 큰 순간 하나 → 마지막 경기 → 지금 순위 → 다음 경기. 한 장면 6초, 누르면 바로 다음, 마지막 장면은 '이어서 하기'를 누를 때까지 멈춰 있다.
 *   사진은 신문이 쓰는 /np-*.webp를 같이 쓴다(새 그림 없음). 글과 점수는 경기 기록에서 그때그때 쓰고, 기록에 없는 장면은 빠진다.
 * 저장하는 것 없음. FM에 보내는 것 없음. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || !Y.mods || Y.mods.prevfilm) return;
  const e = Y.esc, nm = s => Y.cleanName(s || ''), sur = s => Y.lastName(nm(s)), day = s => String(s || '').slice(0, 10), SEC = 6;
  const jo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return w + (c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? a : b) : /[lmnr]$/i.test(w) ? a : b); };
  const ro = n => n + (/[036]$/.test(String(n)) ? '으로' : '로'), KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], ko = n => KO[n] || String(n);
  const kd = s => +s.slice(5, 7) + '월 ' + +s.slice(8, 10) + '일', part = s => { const n = +s.slice(8, 10); return +s.slice(5, 7) + '월 ' + (n <= 10 ? '초' : n <= 20 ? '중순' : '말'); };
  const comp = c => /champions league/i.test(c || '') ? '챔피언스 리그' : /europa league/i.test(c || '') ? '유로파 리그' : /conference league/i.test(c || '') ? '콘퍼런스 리그' : nm(c);
  const res = g => g.penWin || g.pen === 'W' ? 'W' : g.penLoss || g.pen === 'L' ? 'L' : g.res, sc = g => g.gf + '-' + g.ga, num = x => x != null && x !== '' && isFinite(+x);
  const gapDays = (a, b) => Math.round((Date.parse(day(b)) - Date.parse(day(a))) / 864e5);

  function games(d) {   // this season's real matches, newest first
    const R = {}; (d.recent || []).forEach(g => { if (g && g.date) R[day(g.date) + '|' + g.opp] = g; });
    return Y.seasonGames(d).filter(g => g && g.date && g.opp && /^[WDL]$/.test(g.res || '') && num(g.gf) && num(g.ga) && !g.friendly && !Y.isFriendlyComp(g.comp)).map(g => Object.assign({}, g, R[day(g.date) + '|' + g.opp] || {})).sort((a, b) => day(a.date) < day(b.date) ? 1 : -1);
  }
  // 1. the run we are on, and the match it began after
  function flow(L) {
    const run = ok => { let n = 0; while (n < L.length && ok(res(L[n]))) n++; return n; }, W = run(r => r === 'W'), U = run(r => r !== 'L'), B = run(r => r === 'L'), X = run(r => r !== 'W');
    const [n, t, mood] = U >= 3 && U >= W + 2 ? [U, ko(U) + ' 경기를 지지 않았어요', 1] : W >= 3 ? [W, ko(W) + ' 경기를 모두 이겼어요', 1] : U >= 3 ? [U, ko(U) + ' 경기를 지지 않았어요', 1] : B >= 2 ? [B, ko(B) + ' 경기를 내리 졌어요', -1] : X >= 3 ? [X, ko(X) + ' 경기째 이기지 못했어요', -1] : [0, '', 0];
    if (n) {
      const p = L[n]; if (!p) return { a: '시즌을 시작하고', b: t + '.', mood, from: L[n - 1] };
      const r = res(p), pen = p.res === 'D' && r !== 'D', o = nm(p.opp);
      return { a: part(day(p.date)) + ', ' + (pen ? o + '전 승부차기에서 ' + (r === 'W' ? '이긴' : '진') : r === 'L' ? o + '에 ' + ro(sc(p)) + ' 진' : r === 'W' ? jo(o, '을', '를') + ' ' + ro(sc(p)) + ' 이긴' : jo(o, '과', '와') + ' ' + ro(sc(p)) + ' 비긴') + ' 뒤', b: t + '.', mood, from: p };
    }
    const F = L.slice(0, 5), c = k => F.filter(g => g.res === k).length; if (F.length < 2) return null;
    return { a: '최근 ' + ko(F.length) + ' 경기는', b: [c('W') + '승', c('D') + '무', c('L') + '패'].join(' ') + '예요.', mood: 0 };
  }
  // 2. one big moment of the last weeks, never the last match itself. A trophy, a tie won or lost, a story that ended, a big win, then the man who carried us.
  function moment(d, L) {
    const now = day(d.gameDate) || day(L[0].date), near = g => gapDays(g.date, now) <= 60, cups = (d.cupRuns || []).filter(c => c && c.name), last = L[0], C = L.slice(1, 12).filter(near);
    const wonCup = cups.filter(c => c.status === 'winner' && (c.games || []).length).map(c => ({ c, g: c.games.slice().sort((a, b) => a.date < b.date ? 1 : -1)[0] })).filter(x => near(x.g) && day(x.g.date) !== day(last.date))[0];
    if (wonCup) return { a: comp(wonCup.c.name), b: '우승', s: '결승에서 ' + jo(nm(wonCup.g.opp), '을', '를') + ' ' + (wonCup.g.penWin ? '승부차기로' : ro(sc(wonCup.g))) + ' 이겼어요.', p: ['scarf', 'stad'] };
    const tie = C.find(g => num(g.aggF) && num(g.aggA) && (+g.aggF !== +g.aggA || g.penWin || g.penLoss));
    if (tie) {
      const ok = +tie.aggF > +tie.aggA || tie.penWin, on = cups.find(c => c.name === tie.comp), next = (d.next || []).find(g => g && g.comp === tie.comp), agg = '1, 2차전 합계 ' + tie.aggF + '-' + tie.aggA + (tie.penWin || tie.penLoss ? ', 승부차기까지 갔어요.' : jos(tie.aggA) + '.');
      if (ok && (!on || on.status !== 'out')) return { a: jo(nm(tie.opp), '을', '를') + ' 넘고', b: comp(tie.comp) + (next && next.stage && !/^\d+$/.test(next.stage) ? ' ' + next.stage : ' 다음 라운드로'), s: agg + (next && next.opp ? ' 이제 ' + nm(next.opp) + '전이 기다려요.' : ''), p: ['scarf', 'stad'] };
      if (!ok) return { a: comp(tie.comp), b: '여기까지였어요', s: nm(tie.opp) + '전 ' + agg, p: ['bench', 'rain'] };
    }
    const S = Y.mods.saga && Y.mods.saga.season ? Y.mods.saga.season(d, d.season).filter(x => x && x.t && x.d && near({ date: x.d }) && day(x.d) !== day(last.date)).slice(-1)[0] : null; if (S) return { a: '이어 온 이야기의 끝', b: S.t, s: kd(day(S.d)) + (S.o ? ', ' + nm(S.o) + '전' : ''), p: ['scarf', 'net'] };
    const out = C.find(g => !(g.lg || g.league) && cups.some(c => c.name === g.comp && c.status === 'out' && nm(c.outBy) === nm(g.opp)) && res(g) === 'L'); if (out) return { a: comp(out.comp), b: '여기까지였어요', s: nm(out.opp) + '전 ' + sc(out) + (out.penLoss ? ', 승부차기에서 졌어요.' : jos(out.ga, 1) + '.'), p: ['bench', 'rain'] };
    const T = d.table || [], pos = g => (T.find(r => r && nm(r.team) === nm(g.opp)) || {}).pos || 99, big = C.filter(g => res(g) === 'W' && (g.gf - g.ga >= 3 || pos(g) <= 4)).sort((a, b) => (b.gf - b.ga) + (pos(b) <= 4 ? 2 : 0) - (a.gf - a.ga) - (pos(a) <= 4 ? 2 : 0))[0];
    if (big) return { a: nm(big.opp) + ' ' + (big.home ? '홈' : '원정'), b: sc(big) + ' 대승', w: big.gf - big.ga < 3, s: kd(day(big.date)) + ', ' + (pos(big) <= 4 ? '지금 리그 ' + pos(big) + '위인 팀을 이겼어요.' : comp(big.comp)), p: ['scarf', 'stad'] };
    const m = (d.squad || []).filter(p => p && p.name && +p.goals >= 3).sort((a, b) => b.goals - a.goals)[0]; return m ? { a: '우리 팀 최다 득점', b: sur(m.name) + ' ' + m.goals + '골', s: (+m.apps ? m.apps + '경기에서 넣었어요' : '') + (+m.assists ? ', 도움도 ' + m.assists + '개예요.' : +m.apps ? '.' : ''), p: ['boots', 'spot'] } : null;
  }
  const jos = (n, lost) => /[036]$/.test(String(n)) ? (lost ? '으로 졌어요' : '이에요') : /[178]$/.test(String(n)) ? (lost ? '로 졌어요' : '이에요') : (lost ? '로 졌어요' : '예요');
  // 3. the last match, with the man who decided it
  function match(d, g) {
    const r = res(g), pen = g.res === 'D' && r !== 'D', nil = !+g.gf && !+g.ga; let men = [];
    try { const q = Y.ftRec(d, { ...g, opp: g.opp }) || {}, rec = q.rec; men = ((rec && (g.home !== false ? rec.hMen : rec.aMen)) || []).filter(m => m && +m.goals > 0).sort((a, b) => b.goals - a.goals); } catch (_) { }
    const m = men[0], p = m && (d.squad || []).find(x => x && nm(x.name) === nm(m.name)), n = m ? sur(m.name) : '';
    const s = m ? +m.goals >= 3 ? jo(n, '이', '가') + ' 해트트릭을 했어요.' : +m.goals === 2 ? jo(n, '이', '가') + ' 두 골을 넣었어요.' : p && +p.goals > 1 ? n + '의 시즌 ' + p.goals + '번째 골이에요.' : jo(n, '이', '가') + ' 골을 넣었어요.' : comp(g.comp);
    return { k: '마지막 경기, ' + kd(day(g.date)), a: nm(g.opp) + ' ' + (g.home ? '홈' : '원정'), b: sc(g) + ' ' + (pen ? '승부차기 ' : '') + { W: '승리', D: '무승부', L: '패배' }[r], s, p: r === 'W' && +g.gf ? ['net', 'spot'] : nil ? ['glove', 'spot'] : r === 'L' ? ['rain', 'bench'] : ['spot', 'glove'] };
  }
  // 4. where that leaves us
  function place(d) {
    const T = (d.table || []).filter(r => r && r.team && r.pos).sort((a, b) => a.pos - b.pos), i = T.findIndex(r => r.mine), me = T[i]; if (!me || !num(me.points)) return null;
    const left = (d.status || {}).remaining, down = T.find(r => r.zone === 'down'), o = me.pos === 1 ? T[1] : down && me.pos < down.pos && me.points - down.points <= 9 && me.pos > T.length / 2 ? down : me.zone === 'down' ? T[T.indexOf(down) - 1] : T[0]; if (!o || o === me) return null;
    const g = Math.abs(o.points - me.points), who = o === down ? '강등권' : me.zone === 'down' ? '안전한 순위' : o.pos + '위', md = num(o.played) && num(me.played) ? o.played - me.played : 0;
    return { k: nm(d.division) || '리그', a: g ? jo(who, '과', '와') + ' ' + g + '점 차' : jo(who, '과', '와') + ' 같은 승점', b: '리그 ' + me.pos + '위', s: md && o !== down ? ko(Math.abs(md)) + ' 경기를 ' + (md > 0 ? '덜 했어요.' : '더 했어요.') + (left > 0 ? ' 이제 ' + left + '경기 남았어요.' : '') : left > 0 ? '리그 ' + left + '경기 남았어요.' : '승점 ' + me.points + '점이에요.', p: ['board', 'spot'] };
  }
  // 5. what waits
  function ahead(d) {
    const g = Y.nextAny ? Y.nextAny(d) : (d.next || [])[0]; if (!g || !g.opp) return { a: '이제', b: '다음 이야기를 쓸 차례', s: '', p: ['tunnel', 'stad'] };
    const neu = !g.friendly && Y.neutralCup && Y.neutralCup(g.comp), t = (d.table || []).find(r => r && nm(r.team) === nm(g.opp)), m = (g.meetings || []).filter(x => x && x.res && num(x.gf)).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    return { a: '이제,', b: nm(g.opp), s: (comp(g.comp) + ' ' + (neu || g.home == null ? '' : g.home ? '홈경기' : '원정 경기')).trim() + (g.date ? ', ' + kd(day(g.date)) : '') + (m ? '. 지난번엔 ' + ro(sc(m)) + ' ' + { W: '이겼어요.', D: '비겼어요.', L: '졌어요.' }[m.res] : t && g.league ? '. 지금 ' + t.pos + '위예요.' : ''), p: g.home ? ['stad', 'day'] : ['tunnel', 'day'] };
  }
  function scenes(d) {
    const L = games(d); if (!L.length) return []; const f = flow(L), used = new Set(), A = [];
    const safe = fn => { try { return fn(); } catch (_) { return null; } };
    if (f) A.push({ t: 1, a: '지난 이야기', s: f.a, s2: f.b, p: f.mood > 0 && f.from && res(f.from) === 'L' ? ['rain', 'tunnel'] : f.mood > 0 ? ['day', 'tunnel'] : f.mood < 0 ? ['bench', 'rain'] : ['tunnel', 'day'] });
    const m = safe(() => moment(d, L)); if (m) { if (m.w) m.b = m.b.replace(' 대승', ' 승리'); A.push(m); }
    A.push(safe(() => match(d, L[0])), safe(() => place(d)), safe(() => ahead(d)));
    const S = A.filter(Boolean), end = S[S.length - 1], ALL = ['day', 'spot', 'boots', 'glove', 'stad', 'tunnel', 'board', 'scarf'];
    [end, ...S.filter(x => x !== end)].forEach(x => { x.p = x.p.concat(ALL).find(q => !used.has(q)); used.add(x.p); });   // the last scene picks first; no photo twice
    return S;
  }

  // ── the window ────────────────────────────────────────────────
  function css() {
    if (document.getElementById('pvfCss')) return; const s = document.createElement('style'); s.id = 'pvfCss';
    s.textContent = `.pvf{position:relative;box-sizing:border-box;width:min(1560px,94vw,150vh);aspect-ratio:2/1;border-radius:12px;overflow:hidden;background:#07090c;color:#fff;text-align:left;word-break:keep-all;cursor:pointer;user-select:none;box-shadow:0 24px 80px rgba(0,0,0,.55);font-size:clamp(15px,min(1.25vw,2.1vh),27px)}.pvf *{box-sizing:border-box}
.pvf section{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:0 3em 2.6em;opacity:0;visibility:hidden;transition:opacity .6s,visibility 0s .6s}.pvf section.on{opacity:1;visibility:visible;transition:opacity .6s}
.pvf .ph{position:absolute;inset:0;background-size:cover;background-position:center}.pvf .on .ph{animation:pvfz ${SEC + 1}s linear both}.pvf section:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,7,10,.62),rgba(5,7,10,0) 58%),linear-gradient(180deg,rgba(5,7,10,.62),rgba(5,7,10,.12) 26%,rgba(5,7,10,.3) 48%,rgba(5,7,10,.9))}
.pvf .tx{position:relative;z-index:1;max-width:min(38em,100%)}.pvf .tx small{display:block;margin-bottom:.35em;font-size:1em;font-weight:700;color:#ffcf5c}.pvf h2{margin:0;color:#fff;font-size:3.1em;font-weight:900;line-height:1.16;letter-spacing:-.025em;text-wrap:balance}.pvf .t1 h2{font-size:3.9em}.pvf h2 span{display:block}.pvf p{margin:.55em 0 0;color:#f0f2f4;font-size:1.3em;line-height:1.45;text-wrap:pretty}
.pvf-top{position:absolute;z-index:2;left:3em;right:3em;top:1.5em}.pvf-seg{display:flex;gap:7px}.pvf-seg i{position:relative;flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.34);overflow:hidden}.pvf-seg i:after{content:"";position:absolute;inset:0;background:#fff;transform:scaleX(0);transform-origin:left}.pvf-seg i.d:after{transform:none}.pvf-seg i.c:after{animation:pvfp ${SEC}s linear both}
.pvf-h{display:flex;align-items:center;gap:.65em;margin-top:.95em;font-size:1em}.pvf-h img{width:1.9em;height:1.9em;object-fit:contain}.pvf-h b{font-weight:800}.pvf-h span{color:#e2e5e9}.pvf button{font:inherit;cursor:pointer;color:#fff}.pvf-x{margin-left:auto;padding:.45em 1.05em;border:1px solid rgba(255,255,255,.5);border-radius:7px;background:rgba(0,0,0,.6);font-weight:700}
.pvf .pvf-go{margin-top:1em;padding:.75em 2.2em;border:0;border-radius:8px;background:#f5b335;color:#17130a;font-size:1.1em;font-weight:800}.pvf button:hover{filter:brightness(1.12)}.pvf button:focus-visible{outline:3px solid #ffcf5c;outline-offset:3px}
@keyframes pvfz{from{transform:scale(1)}to{transform:scale(1.05)}}@keyframes pvfp{from{transform:scaleX(0)}to{transform:none}}@media(prefers-reduced-motion:reduce){.pvf .on .ph{animation:none}.pvf section{transition:none}}@media(max-width:760px){.pvf{aspect-ratio:auto;height:min(80vh,620px)}.pvf .t1 h2,.pvf h2{font-size:2.3em}}`;
    document.head.appendChild(s);
  }
  let V = null;
  function show(d, gap, done) {
    const S = scenes(d); if (S.length < 3 || V) return false; css();
    const was = document.activeElement, el = document.createElement('div'); el.className = 'celebrate pvf-ov';
    el.innerHTML = '<div class="pvf" role="dialog" aria-modal="true" aria-label="지난 줄거리"><div class="pvf-top"><div class="pvf-seg" aria-hidden="true">' + S.map(() => '<i></i>').join('') + '</div><div class="pvf-h">' + (d.hasCrest ? '<img src="/img/crest?v=' + encodeURIComponent(d.club || '') + '" alt="" onerror="this.remove()">' : '') + '<b>' + e(nm(d.club)) + '</b><span>' + (gap ? gap + '일 만이에요' : '') + '</span><button type="button" class="pvf-x">건너뛰기</button></div></div>'
      + S.map((x, i) => '<section' + (x.t ? ' class="t1"' : '') + '><div class="ph" style="background-image:url(/np-' + x.p + '.webp)"></div><div class="tx">' + (x.k ? '<small>' + e(x.k) + '</small>' : '') + '<h2><span>' + e(x.a) + '</span>' + (x.b ? '<span>' + e(x.b) + '</span>' : '') + '</h2>' + (x.s ? '<p>' + e(x.s) + (x.s2 ? '<br>' + e(x.s2) : '') + '</p>' : '') + (i === S.length - 1 ? '<button type="button" class="pvf-go">이어서 하기</button>' : '') + '</div></section>').join('') + '</div>';
    document.body.appendChild(el); const P = [...el.querySelectorAll('section')], N = [...el.querySelectorAll('.pvf-seg i')], X = el.querySelector('.pvf-x'), G = el.querySelector('.pvf-go'); let i = -1, t = 0;
    const go = n => { if (n < 0 || n >= S.length) return; clearTimeout(t); i = n; const end = i === S.length - 1; P.forEach((x, k) => { x.classList.toggle('on', k === i); x.setAttribute('aria-hidden', k !== i); }); N.forEach((x, k) => { x.className = k < i || end ? 'd' : k === i ? 'c' : ''; }); X.hidden = end; if (end) G.focus({ preventScroll: true }); else t = setTimeout(() => go(i + 1), SEC * 1000); };
    const close = () => { if (!V) return; V = null; clearTimeout(t); document.removeEventListener('keydown', key, true); el.remove(); if (was && was.isConnected) was.focus({ preventScroll: true }); if (done) done(); };
    const key = v => { const k = v.key; if (k === 'Escape') close(); else if (k === 'ArrowRight' || (k === ' ' || k === 'Enter') && document.activeElement !== X && document.activeElement !== G) go(i + 1); else if (k === 'ArrowLeft') go(i - 1); else return; v.preventDefault(); v.stopPropagation(); };
    el.addEventListener('click', v => { if (v.target === el || v.target.closest('.pvf-x,.pvf-go')) return close(); go(i + 1); }); document.addEventListener('keydown', key, true);
    V = { el, go, close }; go(0); X.focus({ preventScroll: true }); return true;
  }
  Y.mods.prevfilm = { show, close: () => V && V.close(), _: { scenes, flow, moment, match, place, ahead, go: n => V && V.go(n) } };
})();
