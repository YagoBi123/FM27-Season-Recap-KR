/* 야고비 · 시즌이 한 편의 이야기 (mod-seasontale.js, season-tale-v1; jacob 12-26: 9 엔딩 크레딧 · 13 오프닝 · 14 회차 제목 · 15 떠나는 선수에게)
 *   회차 제목: 공식 경기마다 몇 화인지와 제목 한 줄. 그날 기록(득점 시간, 퇴장, 교체 투입, 연승)으로 정하고 한 시즌 안에서 같은 제목은 다시 쓰지 않는다.
 *   오프닝: 시즌에 한 번, 첫 공식 경기 바로 전. 크레딧: 시즌이 끝난 뒤 결산에서. 떠나는 선수: 세 시즌 이상이거나 100경기 이상 뛴 선수가 완전 이적한 날 한 번.
 * 경기 중에는 아무것도 띄우지 않는다. 기록에 없는 줄은 비워 두고 지어내지 않는다. FM에 보내는 것 없음.
 * 저장: careerKey 'episodes' {"구단|시즌": {"날짜|상대": [제목, 점수 표시]}}, 'opening' "구단|시즌", 'bye' {"선수|날짜": 1}. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || !Y.mods || Y.mods.seasontale) return;
  const e = Y.esc, U = window.YG_COH(), LG = window.YG_LG(), nm = s => Y.cleanName(s || ''), sur = s => Y.lastName(nm(s)), day = s => String(s || '').slice(0, 10);
  const load = (d, k, or) => U.loadJson(U.careerKey(d, k), or) || or, save = (d, k, v) => U.saveJson(U.careerKey(d, k), v);
  const kd = s => (+s.slice(5, 7)) + '월 ' + (+s.slice(8, 10)) + '일', kdy = s => s.slice(0, 4) + '년 ' + kd(s), sid = d => (d.club || '') + '|' + (d.season || '');
  const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 99991; return h; };
  const minOf = v => { const m = /^(\d+)/.exec(String(v && (v.tx || v.t) || '').replace(/<[^>]*>/g, '')); return m ? +m[1] : +(v && v.t) || 0; };
  const recs = d => { try { return Y.mcStore(d).list || []; } catch (_) { return []; } };

  // ── 회차 제목 ─────────────────────────────────────────────────
  // {n} 우리 선수 · {m} 분 · {s} 연속 경기 수. Names stand without a particle after them, so no word depends on the last letter.
  const T = {
    title: ['그날이 왔다', '우리가 해냈다', '역사에 남을 하루'],
    cupout: ['여기까지였다', '컵은 다음 기회에', '짐을 싸는 밤'],
    pkw: ['열한 걸음의 승부', '마지막 킥까지', '골키퍼가 웃는 밤', '심장에 나쁜 저녁'],
    pkl: ['열한 걸음이 멀었다', '공 하나 차이', '골대는 말이 없다'],
    hat: ['{n}, 세 번 웃다', '공은 {n} 집으로 갔다', '{n}의 날', '오늘은 {n} 혼자 다 했다'],
    back2: ['두 골쯤이야', '포기한 사람만 손해', '나간 관중은 못 봤다', '끝난 줄 알았지'],
    back: ['뒤집기 한 판', '먼저 맞고 시작했다', '늦게 시동 걸린 날', '맞고 나서 정신 차렸다', '이런 날도 있어야지', '처음엔 좀 놀랐다'],
    latew: ['{m}분까지 앉아 있길 잘했다', '집에 가려던 순간', '{n}, {m}분의 주인공', '끝나기 전엔 모른다', '시계를 보지 마세요', '마지막에 터진다'],
    lated: ['{m}분에 건진 승점', '지는 줄 알았다', '아직 안 끝났다', '{n}, 모두를 살리다'],
    latel: ['{m}분을 지우고 싶다', '조금만 더 버텼으면', '다 와서 넘어지다', '추가시간이 밉다'],
    tenw: ['열 명으로도 충분했다', '한 명 없이 이긴 날', '열 명의 합창', '빈자리를 나눠 뛰다'],
    ten: ['열 명으로 버틴 {r}분', '빨간 카드 한 장', '한 자리가 비었다', '숫자가 모자란 저녁'],
    subw: ['교체로 들어온 남자', '벤치에서 온 편지', '{n}, 들어오자마자', '감독의 한 수', '몸 풀다 말고 영웅'],
    two: ['{n}, 두 번이면 됐지', '두 번 울린 이름 {n}', '{n} 걱정은 안 해도 된다', '멀티골의 맛'],
    big: ['오늘은 좀 심했다', '골이 넘치는 날', '전광판이 바쁘다', '축제가 열렸다', '봐주는 거 없다'],
    bigl: ['잊어버리자, 제발', '긴 하루였다', '버스 안이 조용했다', '비디오로 안 볼 경기', '내일은 해가 뜬다'],
    goals: ['수비는 어디 갔지', '골키퍼가 제일 바빴다', '난타전', '눈을 못 뗀 90분'],
    early: ['앉기도 전에 골', '{m}분이면 충분했다', '킥오프 하자마자', '늦게 온 사람은 못 봤다'],
    earlyl: ['{m}분 만에 꼬였다', '몸도 풀기 전에', '시작부터 숙제'],
    og: ['고맙다는 말은 못 하겠고', '상대가 넣어 준 골', '남의 발로 웃다'],
    first: ['새 시즌, 첫 장', '다시 잔디 냄새', '여름이 끝난 날'],
    runw: ['{s}연승, 멈추는 법을 잊었다', '이쯤 되면 습관이다', '지는 게 어떤 거였지', '요즘 우리 좀 무섭다', '기세라는 것'],
    stop: ['드디어 이겼다', '긴 터널의 끝', '오랜만에 웃는 저녁', '숨 한번 크게 쉬고'],
    broke: ['연승은 여기까지', '언젠간 질 줄 알았다', '잠깐 쉬어 가기'],
    derbyw: ['동네 주인은 우리', '이 경기만은 안 진다', '내일 출근길이 가볍다'],
    derbyl: ['하필 이 팀에게', '일주일은 놀림감', '이웃이 웃는 밤'],
    onew: ['한 골이면 된다', '아슬아슬하게, 그래도', '1점 차의 미학', '손톱이 남아나질 않는다', '이긴 게 어디야', '짧고 굵게', '한 골 지키기', '숨죽인 90분'],
    cleanw: ['문을 잠갔다', '아무도 못 지나간다', '골문 앞에 벽이 있었다', '깔끔하게 끝냈다', '빈틈없는 하루', '오늘 골키퍼는 심심했다'],
    winh: ['우리 집은 우리가 지킨다', '홈이 최고', '노래가 끊이지 않은 날', '집밥 같은 승리', '안방의 힘', '오늘도 만원 버스는 신났다', '문 앞까지 배웅해 줬다', '잔디가 우리 편', '승점 세 개, 포장이요'],
    wina: ['멀리 와서 배불렀다', '원정 버스가 노래방이 됐다', '남의 집에서 큰소리', '돌아가는 길이 짧다', '조용해진 관중석', '원정석만 시끄러웠다', '승점 싣고 집으로', '낯선 곳, 익숙한 결과', '짐칸에 승점 셋'],
    win: ['할 일을 했다', '계획대로', '이 맛에 본다', '말보다 결과', '어깨를 펴고', '한 걸음 더', '오늘은 푹 자자', '순조로운 하루', '손발이 맞는 날', '표정이 다르다', '승점 셋, 이상 무', '비결은 비밀', '주말이 즐겁다', '기분 좋은 피로'],
    nil: ['아무 일도 없었다', '골대만 바빴다', '골은 다음 시간에', '0이 두 개', '골키퍼들의 밤'],
    drawh: ['안방에서 반만 웃다', '아쉬운 건 우리 쪽', '홈에서 나눠 가진 승점', '보내기 싫은 손님'],
    drawa: ['원정에서 하나면 됐다', '빈손은 아니다', '멀리서 챙긴 1점', '무사히 귀가'],
    draw: ['반반', '승부는 다음에', '누가 이긴 거지', '악수하고 끝', '하나씩 나눠 갖자', '웃지도 울지도', '한 끗이 모자랐다', '비긴 게 맞나'],
    lossh: ['우리 집에서 왜 이래', '일찍 자리 뜬 관중', '안방이 추웠다', '손님이 너무했다', '홈인데 낯설다'],
    lossa: ['먼 길, 빈손', '돌아가는 버스는 길다', '괜히 멀리 왔다', '원정은 역시 원정', '창밖만 봤다'],
    onel: ['한 골이 모자랐다', '딱 한 번의 실수', '거의 다 왔는데', '아깝다는 말', '종이 한 장 차이'],
    loss: ['안 풀리는 날', '다음이 있다', '말수가 줄어든 저녁', '숙제가 생겼다', '이럴 때도 있다', '다시 처음부터', '고개 들고', '오래 남을 90분', '훈련장 불이 늦게 꺼졌다', '쓴 약 한 알']
  };
  function facts(d, g, r, prev) {
    const mh = r && r.mineHome != null ? !!r.mineHome : !!g.home, ev = (r && r.ev || []).filter(v => v && v.k), men = r ? (mh ? r.hMen : r.aMen) || [] : [];
    const G = ev.filter(v => v.k === 'goal' || v.k === 'og').map(v => ({ us: !!v.home === mh, m: minOf(v), who: v.who || '', og: !!(v.og || v.k === 'og'), sc: /^(\d+)\s*[-–:]\s*(\d+)$/.exec(v.sc || '') })).sort((a, b) => a.m - b.m);
    let u = 0, t = 0, down = 0; G.forEach(x => { if (x.us) u++; else t++; x.u = u; x.t = t; down = Math.max(down, t - u); });
    const ok = G.length === g.gf + g.ga, mine = G.filter(x => x.us && !x.og && x.who), by = {}; mine.forEach(x => by[nm(x.who)] = (by[nm(x.who)] || 0) + 1);
    const top = Object.keys(by).sort((a, b) => by[b] - by[a])[0], red = ev.filter(v => v.k === 'red' && !!v.home === mh)[0];
    let sub = null; if (ok && g.res === 'W') { const w = G.find(x => x.us && x.u === g.ga + 1), m = w && !w.og && men.find(p => p && nm(p.name) === nm(w.who)); if (m && +m.on > 0 && +m.on <= w.m) sub = { n: m.name, on: +m.on, m: w.m }; }
    let run = 0, dry = 0; for (let i = prev.length - 1; i >= 0 && prev[i].res === 'W'; i--) run++; for (let i = prev.length - 1; i >= 0 && prev[i].res !== 'W'; i--) dry++;
    return { G, ok, down: ok ? down : 0, top, topN: top ? by[top] : 0, red, redM: red ? minOf(red) : 0, sub, run, dry, mine };
  }
  function groups(d, g, f, no) {   // the most telling thing first
    const L = [], add = (k, v) => L.push([k, v || {}]), W = g.res === 'W', D = g.res === 'D', X = g.res === 'L', diff = Math.abs(g.gf - g.ga), last = f.G[f.G.length - 1], first = f.G[0], rival = d.extras && d.extras.rival && d.extras.rival.team;
    if (/결승(?!골)|^final$/i.test(g.st || '') && !/준|8강|4강|semi|quarter/i.test(g.st || '') && (W || g.pen === 'W')) add('title');
    if (g.pen) add(g.pen === 'W' ? 'pkw' : 'pkl');
    if (f.topN >= 3) add('hat', { n: sur(f.top) });
    if (W && f.down >= 2) add('back2');
    if (f.ok && last && last.m >= 85) { const v = { m: last.m, n: last.who && !last.og ? sur(last.who) : '' }; if (W && last.us && last.u === last.t + 1) add('latew', v); else if (D && last.us) add('lated', v); else if (!last.us && (D || X && diff === 1)) add('latel', v); }
    if (f.red && f.redM && f.redM < 80) add(W ? 'tenw' : 'ten', { r: 90 - f.redM });
    if (rival && nm(rival) === nm(g.opp) && !D) add(W ? 'derbyw' : 'derbyl');
    if (f.sub) add('subw', { n: sur(f.sub.n) });
    if (W && f.down === 1) add('back');
    if (W && diff >= 4) add('big'); if (X && diff >= 3) add('bigl');
    if (no === 1) add('first');
    if (W && f.dry >= 4) add('stop'); if (W && f.run >= 3) add('runw', { s: f.run + 1 }); if (!W && f.run >= 4) add('broke');
    if (g.gf + g.ga >= 6) add('goals');
    if (f.ok && first && first.m <= 5) { if (first.us && W) add('early', { m: first.m }); else if (!first.us && !W) add('earlyl', { m: first.m }); }
    if (f.topN === 2 && W) add('two', { n: sur(f.top) });
    if (W && f.ok && f.G.some(x => x.us && x.og) && diff === 1) add('og');
    if (X && g.lg === false && /컵|cup|trophy|트로피/i.test(g.comp || '') && !/조별|리그 페이즈|group/i.test(g.st || '')) add('cupout');
    const h = hash(g.date + g.opp);
    if (W) { const K = [[diff === 1, 'onew'], [!g.ga, 'cleanw'], [true, g.home ? 'winh' : 'wina'], [true, 'win']].filter(x => x[0]).map(x => x[1]); K.slice(h % K.length).concat(K).forEach(k => add(k)); }
    else if (D) { if (!g.gf) add('nil'); (h % 2 ? ['draw', g.home ? 'drawh' : 'drawa'] : [g.home ? 'drawh' : 'drawa', 'draw']).forEach(k => add(k)); }
    else { const K = [[diff === 1, 'onel'], [true, g.home ? 'lossh' : 'lossa'], [true, 'loss']].filter(x => x[0]).map(x => x[1]); K.slice(h % K.length).concat(K).forEach(k => add(k)); }
    return L;
  }
  function name(d, g, f, no, used) {
    const h = hash(g.date + g.opp + g.gf + g.ga);
    for (const [k, v] of groups(d, g, f, no)) { const P = T[k]; for (let i = 0; i < P.length; i++) { const t = P[(h + i) % P.length]; if (used.has(t) || (t.includes('{n}') && !v.n)) continue; used.add(t); return t.replace(/\{(\w)\}/g, (_, x) => v[x] == null ? '' : v[x]); } }
    return g.opp + '전, 그날';
  }
  function sub(g, f) {   // the plain fact under the title
    const a = g.opp + ' ' + (g.home ? '홈' : '원정'), one = f.mine[f.mine.length - 1];
    if (f.topN >= 2) return a + ', ' + sur(f.top) + ' ' + f.topN + '골';
    if (f.red && f.redM) return a + ', ' + f.redM + '분 퇴장';
    if (g.res !== 'L' && one) return a + ', ' + sur(one.who) + ' ' + one.m + '분 골';
    return a + (g.comp && g.lg === false ? ', ' + g.comp + (g.st ? ' ' + g.st : '') : '');
  }
  let memo = null;
  function episodes(d) {
    const key = [d.career, d.club, d.season, d.gameDate, d.version].join('|'); if (memo && memo.key === key) return memo.L;
    const list = Y.seasonGames(d).filter(g => g && g.date && g.opp && /^[WDL]$/.test(g.res || '') && g.gf != null && !Y.isFriendlyComp(g.comp)).sort((a, b) => day(a.date) < day(b.date) ? -1 : 1);
    const R = new Map(recs(d).filter(r => r && r.hs != null && !r.live).map(r => [day(r.date), r])), all = load(d, 'episodes', {}), mine = all[sid(d)] || {}, used = new Set(), prev = [], L = []; let ch = false;
    const back = {}; Object.values(T).forEach(P => P.forEach(t => back[t] = t));
    Object.values(mine).forEach(x => used.add(x[2] || x[0]));
    list.forEach((g0, i) => {
      const g = { ...g0, date: day(g0.date), gf: +g0.gf, ga: +g0.ga }, r = R.get(g.date), f = facts(d, g, r, prev), k = g.date + '|' + g.opp, sig = g.gf + '-' + g.ga + (f.G.length ? 'e' : ''), old = mine[k];
      let title = old && (old[1] === sig || old[1] === sig + 'e') ? old[0] : '';
      if (!title) { const before = new Set(used); if (old) used.delete(old[2] || old[0]); title = name(d, g, f, i + 1, used); const raw = [...used].find(t => !before.has(t)) || title; mine[k] = [title, sig, raw]; ch = true; }
      prev.push(g); L.push({ no: i + 1, title, sub: sub(g, f), ...g });
    });
    if (ch) { all[sid(d)] = mine; const ks = Object.keys(all); ks.slice(0, Math.max(0, ks.length - 6)).forEach(k => delete all[k]); save(d, 'episodes', all); }
    memo = { key, L }; return L;
  }
  function line(d, when, opp) {
    const x = episodes(d).find(q => q.date === day(when) && (!opp || nm(q.opp) === nm(opp))); if (!x) return '';
    css(); return '<button type="button" class="sty-line" data-stlist title="이번 시즌 회차 목록"><b>' + x.no + '화</b><span>' + e(x.title) + '</span></button>';
  }
  const RES = { W: '승', D: '무', L: '패' };
  function list(d) {
    const L = episodes(d).slice().reverse(), fin = Y.reviewFinal(d);
    open('<div class="sty-box sty-list"><header><b>' + e(d.season || '') + ' 회차 목록</b><span>' + (fin ? '모두 ' + L.length + '화' : L.length ? '오늘까지 ' + L.length + '화' : '') + '</span>' + X() + '</header><div class="sty-acts"><button type="button" data-stopen>오프닝 다시 보기</button>' + (fin ? '<button type="button" data-stcred>엔딩 크레딧</button>' : '') + '</div>'
      + (L.length ? '<ol class="sty-sc">' + L.map(x => '<li class="r-' + x.res + '"><b>' + x.no + '화</b><div><strong>' + e(x.title) + '</strong><small>' + e(kd(x.date) + ' ' + x.sub) + '</small></div><em>' + x.gf + ' : ' + x.ga + ' <i>' + (x.pen ? '승부차기 ' + RES[x.pen] : RES[x.res]) + '</i></em></li>').join('') + '</ol>' : '<p class="sty-none">첫 공식 경기가 끝나면 1화가 생겨요.</p>') + '</div>', '회차 목록');
  }

  // ── 창 하나 ───────────────────────────────────────────────────
  let V = null; const X = () => '<button type="button" class="sty-x" data-stx aria-label="닫기">✕</button>';
  function open(html, label, cls) {
    const from = V ? V.from : document.activeElement; if (V) end(true); css();
    const el = document.createElement('div'); el.className = 'sty-ov ' + (cls || ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label); el.innerHTML = html;
    document.body.appendChild(el); V = { el, from, off: [] }; el.querySelector('[data-stx]').focus({ preventScroll: true }); return V;
  }
  function end(keep) { if (!V) return; const v = V; V = null; v.off.forEach(f => f()); v.el.remove(); if (!keep) { if (v.from && v.from.isConnected) v.from.focus({ preventScroll: true }); if (v.done) v.done(); } }

  // ── 오프닝 ────────────────────────────────────────────────────
  const firstGame = d => (d.next || []).filter(g => g && g.date && g.opp && !Y.isFriendlyComp(g.comp)).sort((a, b) => a.date < b.date ? -1 : 1)[0] || null;
  function lastSeason(d) { const y = parseInt(d.season, 10); return (d.careerSeasons || []).filter(s => s && s.club === d.club && parseInt(s.season, 10) === y - 1)[0] || null; }
  function headline(d, P) {
    const div = d.division || '리그', o = P ? P.outcome || '' : '', pos = P ? parseInt(P.position, 10) : 0, was = (d.careerSeasons || []).some(s => s.club === d.club && s.division === div && parseInt(s.season, 10) < parseInt(d.season, 10) - 1);
    if (!P) return '이야기의 첫 장';
    if (P.division !== div && /승격/.test(o)) return was ? '다시, ' + div : '처음 보는 풍경, ' + div;
    if (P.division !== div && /강등/.test(o)) return '돌아가기 위해';
    if (pos === 1) return '왕관을 지키러'; if (pos <= 4) return '한 걸음만 더'; if (pos <= 12) return '다시, ' + div; return '이번엔 다르게';
  }
  function chase(d) {   // the round number one of ours is closest to
    let best = null; try { LG.lgAll(d).filter(p => p.cur).forEach(p => [['goals', 50, 10, '골'], ['apps', 100, 25, '경기']].forEach(([k, step, near, u]) => { const now = +p[k] || 0, goal = (Math.floor(now / step) + 1) * step, left = goal - now; if (now >= step / 2 && left <= near && (!best || goal * (k === 'goals' ? 3 : 1) > best.w)) best = { n: sur(p.n), goal, left, u, w: goal * (k === 'goals' ? 3 : 1) }; })); } catch (_) { }
    return best;
  }
  function scenes(d) {
    const P = lastSeason(d), S = [{ p: 'tunnel', k: d.club + ' ' + d.season, t: headline(d, P) }], y = String(parseInt(d.season, 10)), M = d.market || {}, played = episodes(d);
    if (P) { const tro = P.trophies ? P.trophies + ' 우승' : ''; S.push({ p: 'stad', k: '지난 시즌', t: (P.division ? P.division + ' ' : '') + (P.position || ''), s: tro || (P.outcome || '').replace(/ · /g, ', ') }); }
    const inn = (M.arrivals || []).filter(x => x.player && !(played.length && x.date > played[0].date)), out = (M.departures || []).filter(x => x.player && !(played.length && x.date > played[0].date));
    if (inn.length) S.push({ p: 'boots', k: '새 얼굴', t: inn.length + '명이 왔다', s: inn.slice(0, 4).map(x => sur(x.player)).join(', ') + (inn.length > 4 ? ' 그리고 ' + (inn.length - 4) + '명' : '') });
    else if (out.length) S.push({ p: 'bench', k: '떠난 얼굴', t: out.length + '명이 떠났다', s: out.slice(0, 4).map(x => sur(x.player)).join(', ') });
    const c = played.length ? null : chase(d); if (c) S.push({ p: 'board', k: '곧 채워질 숫자', t: c.n + ', ' + c.goal + c.u, s: c.left + c.u + ' 남았다' });
    const g = played.length ? played[0] : firstGame(d);
    if (g) S.push({ p: 'day', k: '1화', t: g.opp + ' ' + (g.home ? '홈' : '원정'), s: kd(day(g.date)) + (g.comp ? ', ' + g.comp : '') });
    return S;
  }
  function opening(d, done) {
    const S = scenes(d), v = open('<div class="sty-film">' + S.map((s, i) => '<section style="background-image:url(/np-' + s.p + '.webp)"' + (i ? '' : ' class="on"') + '><div><small>' + e(s.k) + '</small><h2>' + e(s.t) + '</h2>' + (s.s ? '<p>' + e(s.s) + '</p>' : '') + '</div></section>').join('') + '<button type="button" class="sty-skip" data-stx>건너뛰기</button><nav aria-hidden="true">' + S.map((_, i) => '<i' + (i ? '' : ' class="on"') + '></i>').join('') + '</nav></div>', '시즌 오프닝', 'dark');
    v.done = done; let i = 0, t = 0; const box = v.el.firstChild, P = box.querySelectorAll('section'), N = box.querySelectorAll('nav i');
    const go = () => { clearTimeout(t); if (++i >= S.length) return V === v && end(); P.forEach((x, n) => x.classList.toggle('on', n === i)); N.forEach((x, n) => x.classList.toggle('on', n <= i)); t = setTimeout(go, 4200); };
    t = setTimeout(go, 4200); v.off.push(() => clearTimeout(t)); v.next = go;
  }

  // ── 엔딩 크레딧 ───────────────────────────────────────────────
  async function credits(d) {
    const s0 = d.season; let all = []; try { all = LG.lgAll(d).map(p => ({ n: p.n, id: p.id, first: p.first, r: p.rows[s0], age: p.age, pos: p.pos })).filter(p => p.r && p.r[0] > 0); } catch (_) { }
    (d.squad || []).forEach(p => { if (+p.apps > 0 && !all.some(q => nm(q.n) === nm(p.name))) all.push({ n: p.name, id: p.id, first: '', r: [+p.apps, +p.goals || 0, +p.assists || 0], age: p.age, pos: p.pos }); });
    const B = [], add = (k, h) => h && B.push('<div class="b"><small>' + e(k) + '</small>' + h + '</div>'), names = (L, f) => L.length ? '<ul' + (L.length > 6 ? ' class="two"' : '') + '>' + L.map(x => '<li>' + e(sur(x.n)) + (f ? ' <i>' + f(x) + '</i>' : '') + '</li>').join('') + '</ul>' : '', big = t => '<h3>' + e(t) + '</h3>';
    const by = i => (a, b) => b.r[i] - a.r[i] || b.r[0] - a.r[0], E = episodes(d), st = d.status || {}, cs = (d.cupRuns || []).filter(c => c.status === 'winner').map(c => c.name), M = d.market || {};
    let G = [], ph = []; await new Promise(ok => Y.loadMod('goalbook', ok, ok)); if (Y.mods.goalbook) { try { G = await Y.mods.goalbook.ofSeason(d); } catch (_) { } ph = Y.mods.goalbook.photos(d).filter(x => Y.mods.goalbook._.seasonOf(x.d) === s0); }
    await new Promise(ok => Y.loadMod('photocard', ok, ok)); const PC = Y.mods.photocard, one = PC ? PC.credit(d) : '', kept = one ? PC.puzzle(d, s0).n : '';   // puzzle-v1: the season's picture closes the credits, so it is not shown before
    const shot = x => x && B.push('<figure><img src="/img/goal/' + e(x.n) + '" alt="" loading="lazy" onerror="this.parentNode.remove()"><figcaption>' + e(kd(x.d) + (x.w ? ', ' + x.w : '')) + '</figcaption></figure>'), pics = ph.filter(x => x.n !== kept && (!G[0] || x.n !== G[0].pho)).slice().reverse(), step = Math.max(1, Math.floor(pics.length / 3));
    if (st.position) add(d.division || '리그', big(st.position + '위') + (st.points != null ? '<p>승점 ' + st.points + '점</p>' : ''));
    if (cs.length || st.position === 1) add('들어 올린 것', big((st.position === 1 ? [d.division] : []).concat(cs).join(', ')));
    add('골', names(all.filter(p => p.r[1] > 0).sort(by(1)), p => p.r[1])); shot(pics[0]);
    add('도움', names(all.filter(p => p.r[2] > 0).sort(by(2)).slice(0, 8), p => p.r[2]));
    const most = all.slice().sort(by(0)); add('가장 많이 뛴 선수', most.length ? big(sur(most[0].n) + ' ' + most[0].r[0] + '경기') : '');
    add('골문을 지킨 사람', names(all.filter(p => /^GK/i.test(p.pos || '')).sort(by(0)), p => p.r[0] + '경기')); shot(pics[step]);
    add('올해 처음 뛴 어린 선수', names(all.filter(p => p.first === s0 && p.age > 0 && p.age <= 19).sort(by(0)), p => p.r[0] + '경기'));
    if (G[0]) B.push('<div class="b"><small>올해의 골</small>' + big(G[0].who + ' ' + G[0].min + '분') + '<p>' + e(kd(G[0].date) + ' ' + (G[0].side === 'h' ? G[0].a : G[0].h) + '전' + (G[0].why ? ', ' + G[0].why : '')) + '</p>' + (G[0].pho ? '<img class="g" src="/img/goal/' + e(G[0].pho) + '" alt="" onerror="this.remove()">' : '') + '</div>');
    const ep = E.filter(x => x.res === 'W').sort((a, b) => (b.gf - b.ga) - (a.gf - a.ga))[0]; if (E.length) add('모두 ' + E.length + '화', big('첫 화, ' + E[0].title) + (E.length > 1 ? '<p>마지막 화, ' + e(E[E.length - 1].title) + '</p>' : ''));
    shot(pics[step * 2]);
    try { await new Promise(ok => Y.loadMod('saga', ok, ok)); const SG = Y.mods.saga ? Y.mods.saga.season(d, s0) : []; if (SG.length) add('끝난 이야기', '<ul>' + SG.slice(-6).map(x => '<li>' + e(x.t) + ' <i>' + e(kd(x.d) + ' ' + x.o + '전') + '</i></li>').join('') + '</ul>'); } catch (_) { }   // saga-v1
    const L2 = (L, k) => L.filter(x => x.player).map(x => ({ n: x.player, c: x.club, l: x.loan })), came = L2(M.arrivals || []), left = L2(M.departures || []);
    add('새로 온 선수', names(came, x => e(x.c || '')) ); add('떠난 선수', left.length ? names(left, x => e((x.c || '') + (x.l ? ' 임대' : ''))) + '<p>그동안 고마웠어요</p>' : '');
    add('이번 시즌을 함께 뛴 모든 선수', names(most, p => p.r[0]));
    if (one) B.push(one);
    if (d.manager) add('감독', big(d.manager));
    const v = open('<div class="sty-roll" tabindex="0"><div class="in"><div class="b h"><small>' + e(d.club + ' ' + s0) + '</small><h2>함께한 사람들</h2></div>' + B.join('') + '<div class="b h"><h2>다음 시즌에 계속</h2></div></div></div><button type="button" class="sty-skip" data-stx>닫기</button>', '시즌 엔딩 크레딧', 'dark roll');
    const r = v.el.firstChild; let y = 0, was = 0, hold = 0, raf = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const f = t => { if (V !== v) return; const dt = was ? Math.min(60, t - was) : 0; was = t; if (hold > 0) { hold -= dt; y = r.scrollTop; } else if (!v.stop) { y += dt * .062; r.scrollTop = y; } if (r.scrollTop + r.clientHeight < r.scrollHeight - 2) raf = requestAnimationFrame(f); };
    if (!calm) raf = requestAnimationFrame(f); v.off.push(() => cancelAnimationFrame(raf)); r.addEventListener('wheel', () => { hold = 1500; }, { passive: true }); v.next = () => { v.stop = !v.stop; };
  }

  // ── 떠나는 선수에게 ───────────────────────────────────────────
  const byeKey = x => nm(x.player) + '|' + day(x.date), leavers = d => (d.market && d.market.departures || []).filter(x => x && x.player && x.date && !x.loan && day(x.date) <= day(d.gameDate));
  function person(d, x) { try { return LG.lgAll(d).find(p => x.id != null && p.id === x.id || nm(p.n) === nm(x.player)) || null; } catch (_) { return null; } }
  function byeCard(d, x) {
    const p = person(d, x); if (!p || !(p.seasons.length >= 3 || p.apps >= 100)) return '';
    const cs = (d.careerSeasons || []).filter(s => s.club === d.club && p.rows[s.season] && p.rows[s.season][0] >= 5), ups = cs.filter(s => /승격/.test(s.outcome || '')).length, rows = [], num = (v, u) => v > 0 ? '<div><b>' + v + '</b><small>' + u + '</small></div>' : '';
    const f = p.seasons[0], fs = (d.careerSeasons || []).find(s => s.club === d.club && s.season === f), fr = p.rows[f]; rows.push(['첫 시즌', (fs && fs.division ? fs.division + ', ' : '') + fr[0] + '경기' + (fr[1] ? ' ' + fr[1] + '골' : ''), f]);
    const L = recs(d).filter(r => r && r.hs != null && !r.live && !Y.isFriendlyComp(r.comp) && day(r.date) <= day(x.date)).sort((a, b) => day(a.date) < day(b.date) ? 1 : -1), mh = r => r.mineHome != null ? r.mineHome : nm(r.home) === nm(d.club);
    let goal = null; L.forEach(r => { const F = facts(d, { gf: +(mh(r) ? r.hs : r.as), ga: +(mh(r) ? r.as : r.hs), res: '' }, r, []); if (!F.ok) return; const gf = +(mh(r) ? r.hs : r.as), ga = +(mh(r) ? r.as : r.hs); F.mine.filter(q => nm(q.who) === nm(x.player)).forEach(q => { const w = (gf > ga && q.u === ga + 1 ? 4 : q.u === q.t ? 2 : 0) + (q.m >= 80 ? 3 : 0); if (!goal || w > goal.w) goal = { w, m: q.m, r, t: w >= 4 ? q.m + '분 결승골' : q.u === q.t ? q.m + '분 동점골' : q.m + '분 골' }; }); });
    const op = r => mh(r) ? r.away : r.home;
    if (goal) rows.push(['그 골', op(goal.r) + '전 ' + goal.t, kdy(day(goal.r.date))]);
    else { const b = p.seasons.map(s => [s, p.rows[s]]).sort((a, b) => b[1][1] * 3 + b[1][0] / 5 - a[1][1] * 3 - a[1][0] / 5)[0]; if (b[0] !== f) rows.push(['가장 빛난 해', b[1][0] + '경기' + (b[1][1] ? ' ' + b[1][1] + '골' : '') + (b[1][3] ? ' 평점 ' + (+b[1][3]).toFixed(2) : ''), b[0]]); }
    const lr = L.find(r => ((mh(r) ? r.hMen : r.aMen) || []).some(q => q && nm(q.name) === nm(x.player) && +q.rating > 0)); if (lr) rows.push(['마지막 경기', op(lr) + ' ' + (mh(lr) ? '홈' : '원정'), kdy(day(lr.date))]);
    return '<div class="sty-box sty-bye"><header>' + Y.faceHtml(p.id, x.player, 'face', 'me') + '<div><b>잘 가요, ' + e(sur(x.player)) + '</b><span>' + p.seasons.length + '시즌을 함께했어요' + (x.club ? ' · ' + e(x.club) + ' 이적' : '') + '</span></div>' + X() + '</header><div class="n">' + num(p.apps, '경기') + num(p.goals, '골') + (p.goals ? '' : num(p.assists, '도움')) + num(p.trophies.length, '우승') + num(ups, '승격') + '</div><dl>' + rows.map(r => '<div><dt>' + e(r[0]) + '</dt><dd><b>' + e(r[1]) + '</b><small>' + e(r[2]) + '</small></dd></div>').join('') + '</dl></div>';
  }

  // ── 때 맞춰 한 번 ─────────────────────────────────────────────
  let waiting = 0;
  function later(ok, go, n) { clearTimeout(waiting); waiting = setTimeout(() => { if (!ok()) return; if (V || !Y.taleDoor()) { if (n < 900) later(ok, go, n + 1); return; } go(); }, n ? 2000 : 600); }
  function tick(d) {
    const now = () => Y.state.data || d;
    if (Y.popOn('opening') && due(d)) return later(() => due(now()), () => { save(now(), 'opening', sid(now())); opening(now()); }, 0);
    const seen = load(d, 'bye', null), L = leavers(d);
    if (!seen) { const o = {}; L.forEach(x => o[byeKey(x)] = 1); save(d, 'bye', o); return; }   // the first time: men who left before this was here are not looked back on
    const fresh = L.filter(x => !seen[byeKey(x)]); if (!fresh.length) return;
    const mark = () => { const o = load(d, 'bye', {}); fresh.forEach(x => o[byeKey(x)] = 1); const k = Object.keys(o); k.slice(0, Math.max(0, k.length - 200)).forEach(q => delete o[q]); save(d, 'bye', o); };
    const C = Y.popOn('bye') ? fresh.map(x => byeCard(d, x)).filter(Boolean).slice(0, 3) : []; if (!C.length) { mark(); return; }
    later(() => sid(now()) === sid(d), () => { mark(); const next = () => { const h = C.shift(); if (h) open(h, '떠나는 선수에게').done = next; }; next(); }, 0);
  }
  function due(d) {
    if (load(d, 'opening', '') === sid(d) || d.seasonComplete) return false;
    const g = firstGame(d), n = g ? (Date.parse(day(g.date)) - Date.parse(day(d.gameDate))) / 864e5 : 99; return n >= 0 && n <= 3 && !episodes(d).length;
  }

  document.addEventListener('click', ev => {
    const t = ev.target; if (!t || !t.closest) return; const d = Y.data ? Y.data() : Y.state.data;
    if (t.closest('[data-stlist]')) { ev.stopPropagation(); return list(d); }
    if (t.closest('[data-stopen]')) { ev.stopPropagation(); return opening(d); }
    if (t.closest('[data-stcred]')) { ev.stopPropagation(); return void credits(d); }
    if (!V) return; if (t.closest('[data-stx]') || t === V.el && !V.next) return end();
    if (V.next && V.el.contains(t)) V.next();
  }, true);
  document.addEventListener('keydown', ev => {
    if (!V) return; if (ev.key === 'Escape') { ev.stopPropagation(); end(); return; }
    if (V.next && (ev.key === ' ' || ev.key === 'ArrowRight')) { ev.preventDefault(); ev.stopPropagation(); V.next(); }
  }, true);
  let done = false;
  function css() {
    if (done) return; done = true; const s = document.createElement('style'); s.id = 'sty-css';
    s.textContent = `.sty-line{display:flex;align-items:baseline;gap:9px;max-width:100%;font:inherit;color:inherit;background:none;border:0;padding:2px 4px;margin:0 auto 6px;cursor:pointer;min-width:0}.sty-line b{color:var(--gold,var(--acc));font-size:14px;white-space:nowrap}.sty-line span{font-size:18px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sty-line:hover span{text-decoration:underline;text-underline-offset:4px}
.sty-ov{position:fixed;inset:0;z-index:9300;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.66)}.sty-ov.dark{z-index:2147483000;padding:0;background:#07080a;color:#f4f5f7}
.sty-box{width:min(640px,100%);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;background:var(--panel,#1b1d22);color:var(--ink,#eef1f4);border:1px solid var(--line);border-radius:12px;padding:16px 18px}
.sty-box header{display:flex;align-items:center;gap:12px;margin:0 0 12px}.sty-box header b{font-size:20px}.sty-box header span{color:var(--muted);font-size:14px}.sty-x{margin-left:auto}
.sty-x,.sty-acts button{font:inherit;font-size:14px;color:inherit;background:transparent;border:1px solid var(--line);border-radius:7px;padding:5px 11px;cursor:pointer}.sty-acts{display:flex;gap:8px;margin:0 0 10px}
.sty-sc{list-style:none;margin:0;padding:0;overflow:auto;overscroll-behavior:contain}.sty-sc li{display:grid;grid-template-columns:52px minmax(0,1fr) auto;align-items:center;gap:10px;padding:9px 6px 9px 2px;border-top:1px solid var(--line)}.sty-sc li>b{color:var(--gold,var(--acc));font-size:15px}
.sty-sc strong{display:block;font-size:16px;line-height:1.35}.sty-sc small{display:block;color:var(--muted);font-size:13px}.sty-sc em{font-style:normal;font-size:15px;white-space:nowrap}.sty-sc i{font-style:normal;margin-left:4px;color:var(--muted)}.sty-sc .r-W i{color:var(--good,var(--ok,#5fcf8a))}.sty-sc .r-L i{color:var(--bad,#ef7f7f)}.sty-none{color:var(--muted);margin:6px 0}
.sty-bye header .face{width:64px;height:64px;border-radius:50%;flex:none;overflow:hidden}.sty-bye header div{min-width:0}.sty-bye header div b,.sty-bye header div span{display:block}.sty-bye header div b{font-size:24px;line-height:1.25}.sty-bye header .sty-x{align-self:flex-start}
.sty-bye .n{display:flex;gap:36px;flex-wrap:wrap;padding:6px 0 14px}.sty-bye .n b{display:block;font-size:34px;line-height:1.1}.sty-bye .n small{color:var(--muted);font-size:14px}.sty-bye dl{margin:0}.sty-bye dl>div{display:grid;grid-template-columns:96px minmax(0,1fr);align-items:baseline;border-top:1px solid var(--line);padding:9px 0}.sty-bye dt{color:var(--gold,var(--acc));font-weight:700;font-size:14px}.sty-bye dd{margin:0}.sty-bye dd b{display:block;font-size:17px}.sty-bye dd small{color:var(--muted);font-size:13px}
.sty-film{position:absolute;inset:0;overflow:hidden;cursor:pointer}.sty-film section{position:absolute;inset:0;opacity:0;transition:opacity .9s;background-size:cover;background-position:center}.sty-film section.on{opacity:1;animation:stz 6s linear both}.sty-film section:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,6,8,.86),rgba(5,6,8,.45) 60%,rgba(5,6,8,.25))}
@keyframes stz{from{transform:scale(1)}to{transform:scale(1.045)}}.sty-film section>div{position:absolute;left:clamp(24px,8vw,150px);right:24px;bottom:18vh}.sty-film small{color:#ffcf5c;font-size:clamp(16px,1.6vw,26px);font-weight:600}.sty-film h2{margin:6px 0 8px;font-size:clamp(32px,4.8vw,84px);line-height:1.16;font-weight:800;color:#fff;letter-spacing:-.02em;word-break:keep-all}.sty-film p{margin:0;font-size:clamp(17px,1.8vw,30px);color:#e3e6ea;word-break:keep-all}
.sty-skip{position:absolute;right:20px;top:18px;z-index:3;font:inherit;font-size:15px;color:#fff;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.4);border-radius:8px;padding:7px 15px;cursor:pointer}.sty-film nav{position:absolute;left:clamp(24px,8vw,150px);bottom:9vh;display:flex;gap:7px}.sty-film nav i{width:34px;height:3px;border-radius:2px;background:rgba(255,255,255,.28)}.sty-film nav i.on{background:#ffcf5c}
.sty-roll{position:absolute;inset:0;overflow-y:auto;scrollbar-width:none;text-align:center;outline:0;cursor:pointer}.sty-roll::-webkit-scrollbar{display:none}.sty-roll .in{padding:46vh 20px 46vh;max-width:760px;margin:0 auto}.sty-roll .b{margin:0 0 52px}.sty-roll .h{margin-bottom:84px}.sty-roll small{display:block;color:#a9b0ba;font-size:17px;margin:0 0 8px}.sty-roll h2{margin:0;font-size:clamp(34px,4vw,58px);font-weight:800;color:#fff}.sty-roll h3{margin:0;font-size:29px;font-weight:750;color:#fff;word-break:keep-all}.sty-roll p{margin:7px 0 0;font-size:18px;color:#c9cdd4;word-break:keep-all}
.sty-roll ul{list-style:none;margin:0;padding:0;font-size:23px;font-weight:650;line-height:1.62}.sty-roll ul.two{display:grid;grid-template-columns:1fr 1fr;column-gap:34px}.sty-roll li i{font-style:normal;font-weight:500;color:#a9b0ba;font-size:19px;margin-left:5px}.sty-roll figure{margin:0 0 56px}.sty-roll img{display:block;width:min(560px,100%);aspect-ratio:16/9;object-fit:cover;border-radius:6px;margin:0 auto}.sty-roll img.g{margin-top:16px}.sty-roll figcaption{margin-top:8px;color:#a9b0ba;font-size:15px}
@media(prefers-reduced-motion:reduce){.sty-film section.on{animation:none}}@media(min-width:1800px) and (min-height:960px){.sty-roll .in{zoom:1.25}}@media(min-width:2300px) and (min-height:1200px){.sty-roll .in{zoom:1.6}.sty-skip{font-size:19px}}@media(max-width:620px){.sty-roll ul.two{grid-template-columns:1fr}.sty-bye .n{gap:22px}}`;
    document.head.appendChild(s);
  }
  Y.mods.seasontale = { tick, line, list, opening, credits, episodes, _: { T, facts, name, groups, scenes, byeCard, due, leavers } };
})();
