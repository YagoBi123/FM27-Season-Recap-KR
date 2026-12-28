/* 요즘 왜 이러지 (분석실 › 한눈에): where the points of the last matches went. Read only when that page opens.
   평소 승점 + 상대 + 경기 내용 + 골 결정 = 실제 승점, exactly. Reads the match reports and the small 'xpre' notes app.js keeps before each league match. */
(function (Y) {
  'use strict';
  const H = window.YG_NX(), e = x => H.esc(String(x == null ? '' : x)), list = x => Array.isArray(x) ? x.filter(Boolean) : [];
  const num = v => typeof v === 'number' && isFinite(v) ? v : v != null && v !== '' && isFinite(+v) ? +v : null;
  const D10 = x => String(x || '').slice(0, 10), KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  const cnt = n => KO[n] || String(n), jos = H.jos, last = n => e(H.lastName(H.cleanName(n)));
  const signed = v => { const t = Math.abs(v).toFixed(1); return t === '0.0' ? '0' : (v > 0 ? '+' : '−') + t; };
  let win = 6, more = false, old = false;
  Y.esCss('nsxCss', 'v6-next.css');

  // Expected points of a match from both sides' expected goals.
  function xpts(a, b) {
    const A = H.poissonTable(a), B = H.poissonTable(b); let w = 0, dr = 0, t = 0;
    A.forEach((p, i) => B.forEach((q, j) => { const v = p * q; t += v; if (i > j) w += v; else if (i === j) dr += v; }));
    return (3 * w + dr) / t;
  }
  const pts = (us, them) => us > them ? 3 : us === them ? 1 : 0;
  // One finished league match of ours, from a full report; null when it cannot be used.
  function read(d, r) {
    if (!r || r.live || r.done === false || r.hs == null || r.as == null || !H.mcLeagueMatch(d, r)) return null;
    const mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, s = mh ? r.hStats : r.aStats, o = mh ? r.aStats : r.hStats;
    const us = num(mh ? r.hs : r.as), them = num(mh ? r.as : r.hs), x = num(s && s.ExpectedGoals), y = num(o && o.ExpectedGoals);
    if (us == null || them == null) return null;
    return { date: D10(r.date), opp: mh ? r.away : r.home, mh, us, them, x, y, p: pts(us, them), men: list(mh ? r.hMen : r.aMen), known: x != null && y != null && (x > 0 || y > 0) };
  }
  function model(d) {
    const all = list(Y.mcSeason(d)).map(r => read(d, r)).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date)), g = all.filter(m => m.known);
    const st = d._tableOld ? null : H.strengths(d), notes = (H.loadJson(H.careerKey(d, 'xpre'), {}) || {}).g || {}, pos = {};
    list(d.table).forEach(t => { if (t.team) pos[t.team] = t.pos; });
    const mid = st && st.map[d.club] ? H.usualPts(st, d.club) : null;
    g.forEach(m => {
      const n = notes[m.date + '|' + m.opp + '|' + (m.mh ? 'h' : 'a')], od = !n && st ? H.matchOdds(st, d.club, m.opp, m.mh) : null;
      m.note = !!n; m.e = n ? n[0] : od ? 3 * od.win + od.draw : null; m.u = n ? n[1] : mid; m.pos = n && n[2] || pos[m.opp] || null;
      m.xp = xpts(m.x, m.y);
    });
    return { all, g: g.filter(m => m.e != null && m.u != null) };
  }
  function split(W) {
    const s = f => W.reduce((t, m) => t + f(m), 0), u = s(m => m.u), a = s(m => m.e) - u, b = s(m => m.xp) - s(m => m.e), c = s(m => m.p) - s(m => m.xp);
    return { n: W.length, u, a, b, c, p: s(m => m.p), d: a + b + c, tol: 0.6 * Math.sqrt(W.length), gf: s(m => m.us), ga: s(m => m.them), x: s(m => m.x), y: s(m => m.y), w: W.filter(m => m.p === 3).length, l: W.filter(m => m.p === 0).length };
  }
  // What to say. A tactic is only called fine when the play itself was not worse.
  function verdict(S, before) {
    const N = S.n + '', games = S.n <= 10 ? cnt(S.n) + ' 경기' : N + '경기', won = S.w ? cnt(S.w) + (S.n <= 10 ? ' 번' : S.w > 10 ? '번' : ' 번') + ' 이겼' : '한 번도 못 이겼';
    const bn = before.length, per = (L, k) => L.reduce((t, m) => t + m[k], 0) / L.length;
    const dx = bn >= 3 ? S.x / S.n - per(before, 'x') : null, dy = bn >= 3 ? S.y / S.n - per(before, 'y') : null;
    const made = dx == null ? '' : dx < -0.25 ? '기회가 평소보다 줄었어요.' : dx > 0.25 ? '기회는 평소보다 더 만들고 있어요.' : '기회는 평소만큼 만들고 있어요.';
    const gave = dy == null ? '' : dy > 0.25 ? '내주는 기회가 평소보다 늘었어요.' : dy < -0.25 ? '내주는 기회는 평소보다 줄었어요.' : '';
    if (Math.abs(S.d) < S.tol && Math.abs(S.b) < S.tol) return { k: 'same', t: [`${games}에서 승점 ${S.p}점,`, '딱 평소만큼 하고 있어요.'], h: '바꿀 이유가 없어요', s: made || '우리 힘만큼 승점을 가져오고 있어요.', c: 'ok' };
    if (S.d < 0 || Math.abs(S.d) < S.tol && S.b < 0) {
      if (S.b <= -S.tol) return { k: 'play', t: [`${games}에서 ${won}고,`, '경기 내용도 평소보다 떨어졌어요.'], h: '손볼 때예요', s: gave && dy >= Math.abs(dx || 0) ? gave + ' 수비 쪽부터 보세요.' : made && dx < -0.25 ? made + ' 공격 쪽부터 보세요.' : '이길 만큼 앞서지 못한 경기가 많아요.', c: 'bad' };
      if (S.c <= S.a) return { k: 'luck', t: [`${games}에서 ${won}지만,`, '팀이 나빠진 건 아니에요.'], h: '전술은 그대로 두세요', s: (made || '경기 내용은 괜찮았어요.') + ' 골이 안 따랐을 뿐이에요.', c: 'ok' };
      return { k: 'opp', t: [`${games}에서 ${won}지만,`, '상대가 셌던 때예요.'], h: '전술은 그대로 두세요', s: '우리 힘으로 얻을 만한 승점은 거의 얻었어요.', c: 'ok' };
    }
    if (S.b >= S.tol) return { k: 'good', t: [`${games}에서 승점 ${S.p}점,`, '경기 내용이 좋아진 덕이에요.'], h: '지금 그대로 가세요', s: made || '이길 만해서 이긴 경기가 많아요.', c: 'ok' };
    if (S.c >= S.a) return { k: 'lucky', t: [`${games}에서 승점 ${S.p}점,`, '운도 조금 따랐어요.'], h: '결과만 보고 안심하지 마세요', s: (gave || '내용보다 승점이 많아요.') + ' 같은 내용이면 승점이 곧 줄 수 있어요.', c: 'warn' };
    return { k: 'easy', t: [`${games}에서 승점 ${S.p}점,`, '상대가 수월했던 때예요.'], h: '다음 센 상대를 준비하세요', s: '평소보다 약한 팀을 많이 만났어요.', c: 'warn' };
  }
  function ladder(S) {
    const steps = [S.u, S.u + S.a, S.u + S.a + S.b, S.p], top = Math.max(...steps, 1) * 1.05, low = Math.min(0, ...steps), pc = v => ((v - low) / (top - low) * 100).toFixed(1) + '%';
    const full = (n, v, c) => `<div class="nsx-wr nsx-f"><b>${n}</b><span class="nsx-tr"><i class="${c}" style="left:${pc(0)};width:calc(${pc(v)} - ${pc(0)})"></i></span><em>${(+v.toFixed(1))}점</em></div>`;
    const part = (n, v, at, s) => `<div class="nsx-wr"><b>${n}</b><span class="nsx-tr"><i class="${v < 0 ? 'nsx-dn' : 'nsx-up'}" style="left:${pc(Math.min(at, at + v))};width:max(3px,calc(${pc(Math.abs(v) + low)}))"></i></span><em class="${Math.abs(v) < 0.05 ? '' : v < 0 ? 'nsx-bad' : 'nsx-ok'}">${signed(v)}</em><small>${s}</small></div>`;
    const a = S.a < -0.3 ? '상대가 셌어요' : S.a > 0.3 ? '상대가 수월했어요' : '상대는 보통', b = '경기 내용', c = S.c < -0.3 ? '골이 안 따랐어요' : S.c > 0.3 ? '골이 잘 따랐어요' : '골은 내용만큼';
    return full('평소라면', S.u, 'nsx-base') + part(a, S.a, S.u, '리그 평균 상대와 견주어') + part(b, S.b, S.u + S.a, S.b < -0.3 ? '예상보다 덜 앞섰어요' : S.b > 0.3 ? '예상보다 더 앞섰어요' : '예상한 만큼 했어요') + part(c, S.c, S.u + S.a + S.b, `기대 득점 ${S.x.toFixed(1)}에 ${S.gf}골, 내준 기대 득점 ${S.y.toFixed(1)}에 ${S.ga}실점`) + full('실제 승점', S.p, 'nsx-real');
  }
  function say(m) {
    const g = m.x - m.y;
    if (m.p === 3) return g <= -0.5 ? ['nsx-g', '운이 따랐어요'] : g >= 0.5 ? ['nsx-ok', '이길 만했어요'] : ['', '팽팽했어요'];
    if (m.p === 1) return g >= 0.5 ? ['nsx-bad', '이겼어야 해요'] : g <= -0.5 ? ['nsx-g', '버텨 냈어요'] : ['', '비길 만했어요'];
    return g >= 0.5 ? ['nsx-bad', '지면 안 됐어요'] : g <= -0.5 ? ['', '질 만했어요'] : ['', '팽팽했어요'];
  }
  function games(W) {
    const top = Math.max(1.5, ...W.map(m => Math.max(m.x, m.y))), row = m => { const t = say(m); return `<tr><td><b>${e(m.opp)}</b> <span class="nsx-mu">${m.pos ? m.pos + '위 ' : ''}${m.mh ? '홈' : '원정'}</span></td><td class="nsx-sc">${m.us}–${m.them}</td><td><span class="nsx-xb"><span>${m.x.toFixed(1)}</span><i style="width:${m.x / top * 100}%"></i><span class="nsx-mu">${m.y.toFixed(1)}</span><i class="nsx-o" style="width:${m.y / top * 100}%"></i></span></td><td class="nsx-r ${t[0]}">${t[1]}</td></tr>`; };
    const L = W.slice().reverse(), rest = L.length - 10;
    return `<table class="nsx-t nsx-g4">${(more ? L : L.slice(0, 10)).map(row).join('')}</table>${rest > 0 ? `<button type="button" data-nsxwhy="more">${more ? '최근 열 경기만 보기' : '나머지 ' + rest + '경기도 보기'}</button>` : ''}`;
  }
  // An earlier run of the same length with about the same points, and what the six matches after it brought. Results only, no guess on why.
  function before(d, W, S) {
    const seen = {}, L = list(H.recordMatches(d)).filter(r => r.date && r.gf != null && r.ga != null && (!r.club || r.club === d.club) && r.lg !== false && !H.isFriendlyComp(r.comp) && (r.lg === true || H.mcLeagueMatch(d, r)))
      .map(r => ({ date: D10(r.date), opp: r.opp, p: pts(+r.gf, +r.ga) })).filter(r => { const k = r.date + r.opp; if (seen[k]) return false; seen[k] = 1; return true; }).sort((a, b) => a.date.localeCompare(b.date));
    const n = S.n, from = L.findIndex(r => r.date >= W[0].date), sum = R => R.reduce((t, r) => t + r.p, 0);
    if (from < n + 6) return L.length ? { few: true } : null;
    for (let i = from - n - 6; i >= 0; i--) {
      const R = L.slice(i, i + n), days = (Date.parse(R[n - 1].date) - Date.parse(R[0].date)) / 864e5;
      if (Math.abs(sum(R) - S.p) > 1 || days > n * 16) continue;   // a run cut in two by a summer is not one run
      const A = L.slice(i + n, i + n + 6), t = k => R.filter(r => r.p === k).length;
      return { at: R[n - 1].date, r: [t(3), t(1), t(0)], next: sum(A) };
    }
    return { none: true };
  }
  function past(d, W, S) {
    const b = before(d, W, S), games = cnt(S.n) + ' 경기';
    if (!b || b.few) return '<p class="nsx-l">아직 견줄 만큼 경기가 쌓이지 않았어요</p><p class="nsx-mu">경기가 더 쌓이면 비슷했던 때를 찾아 드려요.</p>';
    if (b.none) return `<p class="nsx-l">${games} 승점 ${S.p}점은 처음이에요</p><p class="nsx-mu">야고비가 기록한 경기에는 비슷한 때가 없어요.</p>`;
    const up = b.next > S.p, r = b.r.map((n, i) => n ? n + ['승', '무', '패'][i] : '').filter(Boolean).join(' ');
    return `<p class="nsx-l">${+b.at.slice(0, 4)}년 ${+b.at.slice(5, 7)}월, ${games} ${r}</p><p class="nsx-mu">그다음 여섯 경기에서는 <b class="${up ? 'nsx-ok' : b.next < S.p ? 'nsx-bad' : ''}">승점 ${b.next}점</b>을 얻었어요.</p>`;
  }
  function people(W, B) {
    const M = {}, add = (L, k) => L.forEach(m => m.men.forEach(p => { const n = H.cleanName(p.name || ''); if (!n) return; const o = M[n] || (M[n] = { n, w: { g: 0, s: 0, a: 0, r: [] }, b: { g: 0, s: 0, a: 0, r: [] } }), t = o[k]; t.g += num(p.goals) || 0; t.s += num(p.shots) || 0; if (num(p.rating) > 0) { t.a++; t.r.push(+p.rating); } }));
    add(W, 'w'); add(B, 'b');
    const avg = r => r.reduce((t, v) => t + v, 0) / r.length; return Object.values(M).map(o => (o.d = o.w.a >= Math.min(4, W.length - 1) && o.b.a >= 4 ? avg(o.w.r) - avg(o.b.r) : null, o.wr = o.w.a ? avg(o.w.r) : null, o.br = o.b.a ? avg(o.b.r) : null, o));
  }
  function one(W, B, S, V) {
    const P = people(W, B), sq = n => `<button type="button" data-pid="${e(n)}">${last(n)} 보기 ›</button>`;
    if (S.d < 0) {
      const f = P.filter(o => o.w.s >= 8 && o.b.s >= 8 && o.b.g && o.w.g / o.w.s < o.b.g / o.b.s * 0.55).sort((a, b) => b.w.s - a.w.s)[0];
      if (f && V.k !== 'play') return ['그래도 하나 본다면', `<p class="nsx-l">${e(jos(H.lastName(f.n), '이', '가'))} 슛 ${f.w.s}번에 ${f.w.g ? cnt(f.w.g) + ' 골이에요' : '골이 없어요'}</p><p class="nsx-mu">그 전에는 슛 ${Math.round(f.b.s / f.b.g)}번에 한 골꼴이었어요.</p>${sq(f.n)}`];
      const r = P.filter(o => o.d != null && o.d <= -0.3).sort((a, b) => a.d - b.d)[0];
      if (r) return [V.k === 'play' ? '먼저 볼 사람' : '그래도 하나 본다면', `<p class="nsx-l">${last(r.n)} 평점이 ${r.br.toFixed(2)}에서 ${r.wr.toFixed(2)}로 내려갔어요</p><p class="nsx-mu">이 기간에 가장 많이 떨어진 선수예요.</p>${sq(r.n)}`];
      return ['그래도 하나 본다면', '<p class="nsx-l">눈에 띄게 떨어진 선수는 없어요</p><p class="nsx-mu">평점과 골 결정 모두 그 전과 비슷해요.</p>'];
    }
    const g = P.filter(o => o.d != null && o.d >= 0.2).sort((a, b) => b.d - a.d)[0] || P.filter(o => o.w.a >= Math.min(4, W.length - 1)).sort((a, b) => b.wr - a.wr)[0];
    return [W.length > 10 ? '이번 시즌 가장 좋은 사람' : '지금 가장 좋은 사람', g ? `<p class="nsx-l">${last(g.n)}, 평점 ${g.wr.toFixed(2)}</p><p class="nsx-mu">${g.d != null && g.d >= 0.2 ? `그 전에는 ${g.br.toFixed(2)}였어요.` : g.w.g ? `${g.w.a}경기에서 ${g.w.g}골을 넣었어요.` : `${g.w.a}경기에 나왔어요.`}</p>${sq(g.n)}` : '<p class="nsx-mu">선수 평점 기록이 아직 없어요.</p>'];
  }
  function fold() { return `<details class="nsx-old" data-nsxold ${old ? 'open' : ''}><summary>숫자로 더 보기</summary><div class="nsx-oldin"></div></details>`; }
  let rest = null;   // draws the earlier page, only when its fold is open
  function fill(box) { const t = box.querySelector('.nsx-oldin'); if (box.open && t && !t.firstChild && rest) try { t.innerHTML = rest(); } catch (er) { Y.diag && Y.diag('why.old', er); } }

  function page(d, overview) {
    rest = overview;
    const M = model(d), need = 5 - M.g.length;
    if (need > 0) return overview() + `<p class="nsx nsx-wait">기대 득점이 담긴 리그 경기가 ${cnt(need)} 번 더 쌓이면, 여기서 승점이 왜 늘고 줄었는지 알려 드려요.</p>`;
    const full = win === 0 || win >= M.g.length, W = full ? M.g : M.g.slice(-win), B = full ? [] : M.g.slice(0, -win), S = split(W), V = verdict(S, B);
    const tabs = [[6, '최근 6경기'], [10, '10경기'], [0, '시즌']].filter(x => !x[0] || M.g.length > x[0]).map(([n, t]) => `<button type="button" data-nsxwhy="${n}" aria-pressed="${n === win || full && !n}">${t}</button>`).join('');
    const seen = M.all.length && M.all[M.all.length - 1] === W[W.length - 1] && M.all.slice(-W.length).every((m, i) => m === W[i]), fresh = W.filter(m => !m.note).length;
    const o = one(W, B, S, V), foot = [seen ? '' : '기대 득점이 남은 경기만 셌어요.', fresh ? (fresh === W.length ? '경기' : fresh + '경기') + ' 전 예상은 지금 순위표로 다시 계산했어요.' : ''].filter(Boolean).join(' ');
    setTimeout(() => { const b = document.querySelector('#view-insights [data-nsxold]'); if (b) fill(b); }, 0);
    return `<div class="nsx nsx-why"><div class="nsx-hd"><h2>${V.t.map(e).join('<br>')}</h2><nav class="nsx-seg" aria-label="기간">${tabs}</nav></div>
      <div class="nsx-big nsx-${V.c}"><b>${e(V.h)}</b><p>${e(V.s)}</p></div>
      <div class="nsx-two"><section><h3>승점은 어디로 갔나 <small>평소와 실제 사이</small></h3>${ladder(S)}</section>
      <section><h3>${S.n <= 10 ? cnt(S.n) + ' 경기 다시 보기' : '경기 다시 보기'} <small><i class="nsx-k"></i>우리 기대 득점 <i class="nsx-k nsx-o"></i>상대</small></h3>${games(W)}</section></div>
      <div class="nsx-two">${S.n <= 10 ? `<section><h3>전에도 이런 적이 있었나</h3>${past(d, W, S)}</section>` : turn(W)}<section><h3>${o[0]}</h3>${o[1]}</section></div>
      ${foot ? `<p class="nsx-foot">${foot}</p>` : ''}</div>${fold()}`;
  }
  // The whole season: the match that gave the most and the one that took the most against its play.
  function turn(W) {
    const L = W.slice().sort((a, b) => (a.p - a.xp) - (b.p - b.xp)), t = m => `${e(m.opp)} ${m.mh ? '홈' : '원정'} ${m.us}–${m.them}`;
    return `<section><h3>운이 갈린 두 경기</h3><p class="nsx-l">가장 아까운 경기, ${t(L[0])}</p><p class="nsx-mu">기대 득점은 ${L[0].x.toFixed(1)} 대 ${L[0].y.toFixed(1)}이었어요.</p><p class="nsx-l">가장 고마운 경기, ${t(L[L.length - 1])}</p><p class="nsx-mu">기대 득점은 ${L[L.length - 1].x.toFixed(1)} 대 ${L[L.length - 1].y.toFixed(1)}이었어요.</p></section>`;
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-nsxwhy]'); if (!b || !Y.state.data) return;
    const v = b.getAttribute('data-nsxwhy'); if (v === 'more') more = !more; else { win = +v; more = false; }
    const m = Y.mods.data642; if (m && Y.state.view === 'insights') { m.render('insights', Y.state.data); const n = document.querySelector(`#view-insights [data-nsxwhy="${v}"]`); if (n) n.focus({ preventScroll: true }); }
  });
  document.addEventListener('toggle', ev => { const b = ev.target; if (b.matches && b.matches('[data-nsxold]')) { old = b.open; fill(b); } }, true);
  Y.mods.why = { page, model, split, verdict };
})(window.YG);
