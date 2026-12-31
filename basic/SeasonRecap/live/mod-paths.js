/* 살까, 그냥 갈까, 키울까 (이적시장 › 스카우팅 › 추천 후보 › 자리 선택): one position, three ways side by side, and later whether the chosen way worked.
   A choice is written only in 야고비's own store ('paths'); nothing goes to FM. The scout map supplies its current position and candidate. */
(function (Y) {
  'use strict';
  const H = window.YG_NX(), e = x => H.esc(String(x == null ? '' : x)), st = Y.state, list = x => Array.isArray(x) ? x.filter(Boolean) : [];
  const clean = n => H.cleanName(n || ''), last = n => e(H.lastName(clean(n))), jos = (n, a, b) => e(H.jos(H.lastName(clean(n)), a, b)), clamp = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)));
  const WAY = { buy: ['산다', '사기로'], stay: ['그대로 간다', '그대로 가기로'], grow: ['키운다', '키우기로'] };
  Y.esCss('nsxCss', 'v6-next.css');

  const key = d => H.careerKey(d, 'paths');
  function store(d) { const s = H.loadJson(key(d), null); return s && Array.isArray(s.list) ? s : { v: 1, list: [] }; }
  const nextSeason = s => String(s || '').replace(/\d+/g, n => n.length > 2 ? String(+n + 1) : ('0' + (+n + 1) % 100).slice(-2));
  // The season a choice made today is for, and the transfer window it belongs to.
  function when(d) {
    const s = d.status || {}, all = (s.played || 0) + (s.remaining || 0), late = !!d.seasonComplete || d.phase === 'review' || all > 0 && s.remaining / all < 0.35;
    const y = +String(d.gameDate || '').slice(0, 4), m = +String(d.gameDate || '').slice(5, 7);
    return { season: late ? nextSeason(d.season) : d.season || '', next: late, win: m >= 3 && m <= 9 ? y + '년 여름' : (m >= 10 ? y + 1 : y) + '년 1월' };
  }
  // How a past choice went: from that season's own squad only. A finished season's answer is written down once.
  function judge(d, x) {
    if (x.done) return x.done;
    const cmp = H.seasonSortKey(d.season) - H.seasonSortKey(x.season); if (cmp < 0) return { v: '', t: x.season + ' 시즌에 알려 드릴게요' };
    let S = cmp === 0 && x.club === d.club ? d : null;
    if (!S) { const r = list(H.loadJson(H.rvSnapKey(d), [])).filter(s => s.season === x.season && (!s.club || s.club === x.club))[0]; S = r && r.d; }
    const over = cmp > 0 || !!d.seasonComplete;
    if (!S) return over ? { v: '', t: '그 시즌 기록이 없어요', end: true } : { v: '', t: '아직 알 수 없어요' };
    const p = list(S.squad).filter(q => clean(q.name) === x.who)[0];
    if (!p) return x.way === 'buy' ? (over ? { v: 'mid', w: '데려오지 못했어요', t: x.who + ', 우리 팀 기록 없음', end: true } : { v: '', t: '아직 우리 선수가 아니에요' }) : (over ? { v: 'mid', w: '팀을 떠났어요', t: '', end: true } : { v: '', t: '1군 기록이 아직 없어요' });
    const a = +p.apps || 0, r = +p.rating || 0, half = (S.status && S.status.played || 0) >= 20, t = a ? a + '경기' + (r ? ' 평점 ' + r.toFixed(2) : '') + (p.goals ? ' ' + p.goals + '골' : '') : '출전 기록 없음';
    const good = a >= 10 && r >= 6.9, poor = (over || half) && (a < 5 || a >= 10 && r > 0 && r < 6.6);
    if (over) return { v: good ? 'ok' : poor ? 'bad' : 'mid', w: good ? '잘 골랐어요' : poor ? '아쉬웠어요' : '무난했어요', t, end: true };
    return { v: good ? 'ok' : poor ? 'bad' : 'mid', w: good ? '지금까지는 좋아요' : poor ? '지금까지는 아쉬워요' : '아직 지켜보는 중', t };
  }
  function history(d, now) {
    const s = store(d), old = s.list.filter(x => !(x.win === now.win && x.club === d.club)).slice(-3).reverse(); if (!old.length) return '';
    let ch = false; const rows = old.map(x => { const j = judge(d, x); if (j.end && !x.done && !H.compatHeld()) { x.done = { v: j.v, w: j.w || '', t: j.t }; ch = true; }
      const w = j.w || (j.v === 'ok' ? '잘 골랐어요' : j.v === 'bad' ? '아쉬웠어요' : '');
      return `<tr><td class="nsx-mu">${e(x.win)}</td><td><b>${e(x.name)}</b><br><span class="nsx-mu">${WAY[x.way][0]}, ${last(x.who)}</span></td><td class="nsx-r">${w ? `<b class="nsx-${j.v}">${w}</b><br>` : ''}<span class="nsx-mu">${e(j.t)}</span></td></tr>`; }).join('');
    if (ch) H.saveJson(key(d), s);
    return `<table class="nsx-t">${rows}</table>`;
  }

  // Everything the three cards need for the selected position.
  function read(c, k) {
    const { d, sel, site, M } = c, games = Math.max(2, (list(d.table).length - 1) * 2 || 38), spot = Y.scSlotName(d, sel.k), roles = c.S && c.S.roles || {}, role = roles[sel.k] || '';
    const mine = site.mine, base = site.score, pick = c.pick, others = list(c.inside);
    const total = p => { try { return Y.scEval(d, M, p, sel.group, role, 'now').total; } catch (er) { return null; } };
    const young = others.filter(x => !x.loan && x.p.age && x.p.age <= 21 && x.tag.indexOf('주전') < 0 && (!mine || x.p.name !== mine.name))[0] || null;
    const second = others.filter(x => !x.loan && x !== young && x.tag.indexOf('주전') < 0 && (!mine || x.p.name !== mine.name))[0] || null;
    let ys = null; if (young && mine && base != null && (young.p.attrs || young.p.minutes >= 450)) { const a = total(young.p), b = total(mine); if (a != null && b != null) ys = Math.round(base + a - b); }
    const f = pick ? k.ranges(c, pick.pl) : null, bs = pick && !pick.ev.wb ? Math.round(pick.ev.total) : null, gap = bs != null && pick.vs === mine && pick.up != null ? pick.up : null;
    const afford = !f || !f.known || f.lo <= f.cap, ok = !!pick && !pick.pl.moved && !pick.pl.agreed && !Y.scBlocked(pick.pl);
    const fits = young && !young.p.raw.injured && (!Y.dkPos(young.pos) || Y.dkPos(young.pos) === sel.k), proven = young && (young.p.minutes >= 450 || +young.p.raw.apps >= 10),   // a youth player with no first-team minutes has only his attributes to go by: shown, never recommended over a regular
      ready = fits && proven && ys != null && ys >= base && (bs == null || ys >= bs - 3);   // our own young man is as good as the one we would buy
    let rec = 'stay'; if (ready) rec = 'grow'; else if (ok && afford && (!mine || gap != null && gap >= (sel.lv === 'good' ? 12 : c.SC_UP))) rec = 'buy'; else if (fits && (!mine || proven && ys != null && base != null && ys >= base - 3 && sel.lv !== 'bad')) rec = 'grow';
    return { d, games, spot, mine, base, pick: ok ? pick : null, bs, gap, f, afford, young, proven, ys, second, rec, sel };
  }
  const bars = (rows, games) => `<div class="nsx-mb">${rows.filter(r => r[0] && r[1] > 0).map(([n, v, cl]) => `<span>${last(n)}</span><i class="nsx-${cl}" style="width:${v / games * 100}%"></i><b>${v}</b>`).join('')}</div>`;
  const until = (k, p) => { const m = /^(\d{4})-(\d\d)/.exec(p.raw && p.raw.contract || ''); return m && !(p.months < 0) ? `${m[1]}년 ${+m[2]}월까지` : k.term(p); };
  const apps = p => p && p.raw && +p.raw.apps || 0;
  function rank(M, p) { const w = p && p.wage; if (!(w > 0)) return ''; const L = list(M.mine).filter(q => q.wage > 0); return L.length < 11 ? '' : `, 팀에서 ${1 + L.filter(q => q.wage > w).length}번째`; }
  function worry(c, X) {
    const p = X.mine, all = c.slots.map(s => s.st[0]).filter(q => q && q.rating > 0 && q.apps >= 5), low = all.slice().sort((a, b) => a.rating - b.rating)[0];
    if (p.raw.injured) return ['부상 중이에요', 'bad'];
    if (p.months != null && p.months <= 12) return [p.months <= 0 ? '계약이 끝나요' : `계약이 ${p.months}개월 남았어요`, 'bad'];
    if (p.age >= (X.sel.k === 'GK' ? 35 : 31)) return [`${p.age}세예요. 뒤를 이을 사람이 있어야 해요`, 'bad'];
    if (low && all.length > 5 && clean(low.name) === p.name) return [`평점 ${(+low.rating).toFixed(2)}, 주전 중 가장 낮아요`, 'bad'];
    return ['눈에 띄는 걱정은 없어요', ''];
  }
  function card(way, X, on, chosen, o) {
    return `<section class="nsx-way ${on ? 'nsx-on' : ''}"><div><span class="nsx-wt">${WAY[way][0]}${on ? '<i>추천</i>' : ''}</span><b class="nsx-wn">${o.who ? e(o.who.name) : o.none}</b><span class="nsx-sm">${o.sub || ''}</span></div>
      ${o.who ? `<div class="nsx-pt"><span>${o.note}</span></div><p class="nsx-lb">${X.when.next ? '다음 시즌' : '이번 시즌'} 리그 ${X.games}경기 예상</p>${bars(o.split, X.games)}
      <dl>${o.rows.map(r => `<dt>${r[0]}</dt><dd class="${r[2] ? 'nsx-' + r[2] : ''}">${r[1]}</dd>`).join('')}</dl>
      <button type="button" class="nsx-b ${on && !chosen || chosen === way ? 'nsx-b1' : ''}" data-nsxway="${way}" aria-pressed="${chosen === way}">${chosen === way ? '정했어요. 누르면 취소' : WAY[way][1] + ' 정하기'}</button>` : `<p class="nsx-mu nsx-no">${o.why}</p>`}</section>`;
  }
  function cards(c, X, k, chosen) {
    const { d, M } = c, G = X.games, mk = d.market || {}, bud = mk.transferBudget && !/^[–—-]$/.test(mk.transferBudget) ? e(mk.transferBudget) : '', me = X.mine, y = X.young, s2 = X.second;
    const p = X.pick && X.pick.pl, gap = X.gap == null ? 8 : X.gap, buyN = p ? clamp(G * 0.57 + gap * 0.3, G * 0.52, G * 0.78) : 0, left = G - buyN, restMine = me ? clamp(left * (y ? 0.64 : 1), 0, left) : 0;
    const now = apps(me), stayN = me ? clamp(now > G * 0.35 ? now : G * 0.65, G * 0.5, G * 0.85) : 0, stay2 = s2 ? clamp((G - stayN) * (y ? 0.6 : 1), 0, G - stayN) : 0;
    const diff = X.ys != null && X.base != null ? X.base - X.ys : 6, growN = y ? clamp(G * 0.56 - diff * 0.5, G * 0.3, G * 0.65) : 0, growM = me ? clamp((G - growN) * (s2 ? 0.8 : 1), 0, G - growN) : 0;
    const f = X.f, other = list(c.urgent).filter(s => s !== c.sel)[0];
    const bfit = !f || !f.known ? ['몸값이나 이적 예산을 아직 몰라요', ''] : f.hi <= f.cap ? ['예산 안이에요', 'ok'] : f.lo <= f.cap ? [`위쪽 값이면 ${e(Y.moneyShown(f.hi - f.cap))} 모자라요`, 'bad'] : [`${e(Y.moneyShown(f.lo - f.cap))} 모자라요`, 'bad'];
    const w = me && worry(c, X), g = q => [q.raw.goals ? q.raw.goals + '골' : '', q.raw.assists ? q.raw.assists + '도움' : ''].filter(Boolean).join(' ');
    return card('buy', X, X.rec === 'buy', chosen, p ? { who: p, sub: [p.age ? p.age + '세' : '', e(p.club || '')].filter(Boolean).join(', '), note: c.rec ? '추천도 ' + c.rec.v + (c.rec.tmp ? ' · 잠정' : '') : '추천도 미확인',
      split: [[p.name, buyN, 'cg'], [me && me.name, restMine, 'cn'], [y && y.p.name, left - restMine, 'cy']], rows: [['돈', k.money(p)], ['예산', ...bfit], ['주급', k.wage(c, p) + rank(M, p)], me ? ['밀리는 사람', now > restMine ? `${last(me.name)}, ${now}경기에서 ${restMine}경기로` : `${jos(me.name, '과', '와')} 나눠 뛰어요`, now > restMine ? 'bad' : ''] : ['지금 주전', '정해진 사람이 없어요']] } : { none: '후보 없음', why: '조건에 맞는 후보가 아직 없어요. 추천 후보에서 범위를 넓혀 보세요.' })
    + card('stay', X, X.rec === 'stay', chosen, me ? { who: me, sub: [me.age ? me.age + '세' : '', '지금 주전'].filter(Boolean).join(', '), note: g(me) ? '이번 시즌 ' + g(me) : now ? '이번 시즌 ' + now + '경기' : '',
      split: [[me.name, stayN, 'cg'], [s2 && s2.p.name, stay2, 'cn'], [y && y.p.name, G - stayN - stay2, 'cy']], rows: [['돈', '더 드는 돈 없음', 'ok'], ['예산', !bud ? '그대로 남아요' : other ? `${bud}, ${e(Y.scSlotName(d, other.k))}에 쓸 수 있어요` : `${bud}, 그대로 남아요`, 'ok'], ['계약', until(k, me)], ['걱정', w[0], w[1]]] } : { none: '주전 없음', why: '이 자리에 정해진 주전이 없어요.' })
    + card('grow', X, X.rec === 'grow', chosen, y ? { who: y.p, sub: [y.p.age + '세', y.academy ? '우리 유스' : '우리 팀'].join(', '), note: !X.proven ? '1군 경험이 적어요' : X.ys == null ? '기록이 더 필요해요' : X.ys >= X.base ? '벌써 주전만큼 해요' : '아직 주전보다 부족해요',
      split: [[y.p.name, growN, 'cy'], [me && me.name, growM, 'cn'], [s2 && s2.p.name, G - growN - growM, 'cx']], rows: [['돈', '더 드는 돈 없음', 'ok'], ['지금', apps(y.p) ? `${apps(y.p)}경기${y.p.rating ? ', 평점 ' + y.p.rating.toFixed(2) : ''}` : '1군 경기 기록 없음'], ['계약', until(k, y.p)], ['걱정', ...(y.p.raw.injured ? ['부상 중이에요', 'bad'] : Y.dkPos(y.pos) && Y.dkPos(y.pos) !== c.sel.k ? ['본래 자리가 달라요', 'bad'] : apps(y.p) < 10 ? ['1군 경험이 적어요', 'bad'] : ['기복이 있을 나이예요', ''])]] } : { none: '아직 없음', why: '이 자리를 볼 수 있는 21세 이하 선수가 없어요.' });
  }
  function head(X) {
    const s = e(H.jos(X.spot, '은', '는')), p = X.pick && X.pick.pl;
    if (X.rec === 'buy') return [`${s} 사는 쪽이 나아요.`, X.mine ? `대신 ${jos(X.mine.name, '이', '가')} 벤치로 가요.` : '맡길 사람이 아직 없어요.'];
    if (X.rec === 'grow') return [`${s} 키워 볼 만해요.`, `${jos(X.young.p.name, '이', '가')} 주전 자리를 두드리고 있어요.`];
    if (!X.mine) return [`${s} 맡길 사람부터 찾아야 해요.`, '후보와 유스가 아직 없어요.'];
    return [`${s} 그대로 가도 돼요.`, p && X.gap > 0 && !X.afford ? `${jos(p.name, '이', '가')} 더 낫지만 지금 예산으로는 모자라요.` : X.sel.lv === 'good' ? '지금 주전으로 충분해요.' : '크게 나은 후보가 아직 없어요.'];
  }
  function then(c, X, way, chosen) {
    const w = Y.wrWindow(c.d), wt = w && w.left != null ? `${e(w.n)} ${w.open ? '마감' : '개장'}까지 ${w.left}일 남았어요.` : '', p = X.pick && X.pick.pl, y = X.young && X.young.p, me = X.mine;
    const go = (q, t) => q && q.raw && q.raw.id != null ? Y.fmGo('player', q.raw.id, `FM에서 ${H.lastName(clean(q.name))} 열기`) : t || '';
    let t = '', s = wt, b = '';
    if (way === 'buy' && p) { const near = !p.attrs || X.pick.ev.wb || list(X.pick.ev.flags).some(f => f[0] === 'near'); t = near ? `${last(p.name)} 스카우트 보고서부터 받으세요` : w && w.open ? `${last(p.name)}에게 제안을 넣을 때예요` : `${last(p.name)} 예상 이적료를 먼저 물어보세요`; s = [near ? e(X.spot) + ' 적응도를 아직 몰라요.' : '', wt].filter(Boolean).join(' '); b = go(p); }
    else if (way === 'grow' && y) { t = `${last(y.name)}에게 남은 경기부터 맡겨 보세요`; s = '다음 시즌 전에 열 경기쯤 뛰면 비교하기가 더 쉬워져요.'; b = go(y); }
    else if (me) { t = me.months != null && me.months <= 18 ? `${last(me.name)} 재계약부터 챙기세요` : '돈은 다른 자리에 쓰면 돼요'; s = me.months != null && me.months <= 18 ? `계약이 ${Math.max(0, me.months)}개월 남았어요.` : wt; b = go(me); }
    return t ? `<section><h3>${chosen ? WAY[way][1] + ' 했으니, 다음은' : WAY[way][0] + '면, 다음은'}</h3><p class="nsx-l">${t}</p><p class="nsx-mu">${s}</p>${b ? `<p class="nsx-go">${b}</p>` : ''}</section>` : '';
  }
  // No retained player or career objects in the document listener.
  function today(c, k) {
    const X = read(c, k), now = X.when = when(c.d), saved = store(c.d).list.filter(x => x.slot === c.sel.k && x.win === now.win && x.club === c.d.club)[0], target = {buy:X.pick?.pl.name, stay:X.mine?.name, grow:X.young?.p.name},
      chosen = saved && saved.who === clean(target[saved.way]) ? saved.way : '',  way = chosen || X.rec, h = head(X), old = history(c.d, now);
    today.x = { id: key(c.d), club: c.d.club, now, name: X.spot, slot: c.sel.k,
      who: target };
    const chips = list(c.urgent).slice(0, 8).map(s => k.action('slot', e(Y.scSlotName(c.d, s.k)), s.k + ':0', '', `aria-pressed="${s === c.sel}" title="${e((s.why || []).join(' · '))}"`)).join('') + (list(c.urgent).indexOf(c.sel) < 0 ? k.action('slot', e(X.spot), c.sel.k + ':0', '', 'aria-pressed="true"') : '');
    return `<div class="nsx nsx-paths"><nav class="nsx-ps" aria-label="보강 순서"><span>${list(c.urgent).length ? '보강 순서' : '보는 자리'}</span>${chips}${k.tabBtn('rank', '다른 후보 ' + c.site.main.length + '명 ›')}</nav>
      <div class="nsx-hd"><div><h2>${h.join('<br>')}</h2><p>셋 중 하나를 고르면, 시즌이 끝날 때 어땠는지 알려 드려요.</p></div></div>
      <div class="nsx-c3">${cards(c, X, k, chosen)}</div>
      <div class="nsx-two">${then(c, X, way, chosen)}${old ? `<section><h3>전에 고른 길은 어땠나</h3>${old}</section>` : ''}</div></div>`;
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-nsxway]'); if (!b || !today.x || !st.data || st.view !== 'scout' || H.compatHeld()) return;
    const d = st.data, { id, club, now, slot, name, who } = today.x, way = b.getAttribute('data-nsxway');
    if (!who[way] || id !== key(d) || club !== d.club || now.win !== when(d).win || now.season !== when(d).season) return;
    const s = store(d), same = x => x.slot === slot && x.win === now.win && x.club === d.club, had = s.list.find(x => same(x) && x.who === clean(who[way]));
    s.list = s.list.filter(x => !same(x)); if (!had || had.way !== way) s.list.push({ slot, name, way, who: clean(who[way]), at: String(d.gameDate || '').slice(0, 10), win: now.win, season: now.season, club: d.club });
    s.list = s.list.slice(-40); H.saveJson(key(d), s); Y.renderScout(d);
    const n = document.querySelector(`#view-scout [data-nsxway="${way}"]`); if (n) n.focus({ preventScroll: true });
  });
  // Only compare men in the visible candidate set. Use the same
  // current-role comparison as before, never show its internal scale.
  function panel(c) {
    const {d, M, sel, ui} = c, chosen = ui.view === 'pitch' && c.H.scLayout(c.slots)[ui.place];
    const i = chosen && chosen.s.k === sel.k ? chosen.i : 0;
    const one = sel.n > 1 ? {...sel, st:sel.st.slice(i, i+1)} : sel;
    const mine = c.starter(sel, i);
    const all = c.purpose === 'now' && one === sel && c.mask ? c.mask : new Map(Y.scRank(d, one, 'now').map(r=>[r.pl.key,r]));
    const row = c.active, pick = row && all.get(row.pl.key);
    const vs = mine && (pick?.vs === mine && pick.up != null ? pick :
      [...all.values()].find(r=>r.vs === mine && r.up != null));
    const site = {mine, score:vs ? Math.round(vs.ev.total - vs.up) : null, main:c.rows};
    const starting = new Set(c.slots.flatMap(s=>s.st.map(p=>clean(p.name))));
    const inside = [], seen = new Set(starting);
    function add(raw, p, academy) {
      if(!raw?.name || seen.has(clean(raw.name)))return;
      if(raw.group !== sel.group && !p?.groups?.includes(sel.group) && Y.dkPos(raw.pos) !== sel.k)return;
      seen.add(clean(raw.name));
      p = p || Y.scMk(d, {...raw}, true);
      if(!p)return;
      const loan = raw.path === 'onloan' || raw.loanedOut || raw.loanClub;
      inside.push({p, pos:raw.pos || p.pos, academy, tag:academy?'유스':'1군 후보', loan});
    }
    M.mine.forEach(p=>add(p.raw,p,false));
    list(d.youth?.players).forEach(p=>add(p,null,true));
    inside.sort((a,b)=>Number(!!a.p.raw.injured)-Number(!!b.p.raw.injured) || Number(b.academy)-Number(a.academy) || b.p.minutes-a.p.minutes);
    const helpers = {
      money:c.money, wage:(_,p)=>p.wageOdd?'미확인':e(Y.scWageText(p).replace(/\s*p\/w$/i,'')) || '미확인',
      term:p=>p.months == null?'기간 미확인':p.months>0?p.months+'개월 남음':'계약 만료',
      ranges:(_,p)=>{
        const cap=c.H.scBudget(d), lo=Y.scFree(p)?0:Y.parseMoney(p.raw.valueMin), hi=Y.scFree(p)?0:Y.parseMoney(p.raw.valueMax);
        return {lo, hi, cap, known:lo!=null && hi!=null && cap!=null && hi>=lo};
      },
      action:(_,t,id,cls,attr)=>`<button type="button" data-sm-slot="${e(id.split(':')[0])}" ${attr}>${t}</button>`,
      tabBtn:(_,t)=>`<button type="button" data-sm-paths>${t}</button>`
    };
    return today({d, M, S:c.S, sel, slots:c.slots, site, pick, inside, urgent:Y.urgList(c.slots), SC_UP:12, rec:row?.s}, helpers);
  }
  Y.mods.paths = { today, panel, judge, when, nextSeason };
})(window.YG);
