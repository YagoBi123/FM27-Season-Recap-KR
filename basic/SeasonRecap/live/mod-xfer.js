/* Transfer hub. Visible attributes only. Actions stay in FM. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.xfer) return;
  var esc = Y.esc, num = Y.num || function (n) { return String(n); };
  var sources = [], UI = { need: null };
  var STG = [['watch', '👀', '관찰 중'], ['scout', '🔎', '스카우팅 중'], ['talk', '🤝', '협상 중'], ['done', '✅', '영입 완료']];
  var LV = { bad: ['급함', 'bad'], warn: ['보강', 'warn'], ok: ['괜찮음', 'ok'], good: ['든든', 'ok'] };

  function M$(n) { return +n > 0 && Y.moneyShown ? Y.moneyShown(+n) : '–'; }   // money-twice-v1: a scouted value is already in the shown currency
  function months(c, today) { var a = Date.parse(c), b = Date.parse(today); return isNaN(a) || isNaN(b) ? 99 : (a - b) / 2629800000; }
  function face(pl, cls) { try { return Y.scFace ? Y.scFace(pl, cls || 'face') : ''; } catch (e) { return ''; } }
  function model(d) { try { return Y.scModel ? Y.scModel(d) : null; } catch (e) { return null; } }
  function store(d) { try { return Y.scStore ? Y.scStore(d) : { board: {} }; } catch (e) { return { board: {} }; } }
  function slots(d) { try { return Y.scSlots ? Y.scSlots(d) : []; } catch (e) { return []; } }

  // ── 스쿼드 구멍: the plan's needs plus what makes them urgent now (injury, contract, age) ──
  // urg-one-v1 (12-11): the level and the reason come from the one 급한 자리 answer (app.js dkRow: injury · contract · age are judged there),
  //   so this card, 상황실, 시장 현황, 스카우팅 and the 보강판 count the same spots.
  function holes(d) {
    return slots(d).map(function (s) {
      var lv = s.lv || 'warn', st = s.st || [], why = (s.why || []).slice();
      if (!why.length) why.push(st.length ? '주전 ' + st.map(function (p) { return Y.lastName ? Y.lastName(p.name || '') : p.name; }).slice(0, 2).join(', ') : '주전감 없음');
      var rank = { bad: 0, warn: 1, ok: 2, good: 3 }[lv];
      return { s: s, k: s.k, group: s.group, lv: lv, why: why.slice(0, 2), r: rank == null ? 2 : rank, score: s.score || 0 };
    }).sort(function (a, b) { return a.r - b.r || a.score - b.score; });
  }
  // ── 추천 후보 for one hole: 추천 순위 engine + any extra sources (AI) ──
  function recs(d, h) {
    var out = [];
    try { out = (Y.scRank ? Y.scRank(d, h.s, (Y.state && Y.state.scPurpose) || 'now') : []).filter(function (r) { return !r.pl.mine; }).slice(0, 5); } catch (e) { out = []; }
    sources.forEach(function (f) { try { (f(d, h) || []).forEach(function (r) { if (r && r.pl && !out.some(function (x) { return x.pl.key === r.pl.key; })) out.push(r); }); } catch (e) { } });
    return out.slice(0, 6);
  }

  // ── this season's signings, graded by rating vs fee ──
  function signings(d) {
    const sq=d.squad||[], LG={}, cnm=n=>{ try { return Y.cleanName ? Y.cleanName(n) : String(n||''); } catch (e) { return String(n||''); } };
    try { (window.YG_LG ? window.YG_LG().byList(d) : []).forEach(x=>{ if (!x || !x.b || !x.j) return; if (x.b.id > 0) LG['i' + (+x.b.id)] = x.j; if (x.b.n) LG['n' + cnm(x.b.n)] = x.j; }); } catch (e) { }
    return (d.market?.arrivals||[]).map(a=>{
      const matches=sq.filter(q=>a.id>0&&q.id>0?+q.id===+a.id:q.name===a.player);
      const p=matches.length===1?matches[0]:{};
      const apps=Number.isInteger(p.apps)&&p.apps>=0?p.apps:null;
      const r=apps>0&&Number.isFinite(p.rating)&&p.rating>0&&p.rating<=10?p.rating:null;
      const g = !r ? ['–','wait',apps===0?'아직 출전 전':'평점 모름'] : r >= 7.2 ? ['A', 'ok', '몸값 이상'] : r >= 6.9 ? ['B', 'ok', '제 몫'] : r >= 6.6 ? ['C', 'warn', '적응 중'] : ['D', 'bad', '아쉬움'];
      // xf-grade-one-v1 (PC 12-23: Bird S in 이적 장부, B here; Lund A/B, Millar S/A, Beadle A/B): one signing, one grade. The 장부's
      //   영입 성적표 grade answers when it has one for this season's signing; the rating-only grade stays for a signing it does not hold.
      let g1 = g; try { const J = LG[String(a.id > 0 ? 'i' + (+a.id) : 'n' + cnm(a.player))]; if (J) g1 = J.gr === 'W' ? ['–', 'wait', '평가 대기'] : [J.gr, J.gr === 'C' ? 'warn' : J.gr === 'D' ? 'bad' : 'ok', J.t || g[2]]; } catch (e) { }
      return { a: a, p: p, g: g1, r: r, apps: apps };
    });
  }
  // ── players we missed: on our board / shortlist, then moved to another club (scouting diary 'move') ──
  function missed(d) {
    var A = Y.loadJson(Y.careerKey(d, 'scpool'), null), S = store(d), out = [], seen = {};
    (A && A.log || []).slice().reverse().forEach(function (l) {
      if (l.k !== 'move' || seen[l.key]) return; var b = S.board[l.key], e = A.p && A.p[l.key];
      if (!b && !(e && e.src && (e.src.list || e.src.scouted))) return; seen[l.key] = 1;
      out.push({ key: l.key, n: l.n, id: l.id, c: l.c, t: l.t, x: l.x, st: b ? b.st : '' });
    });
    Object.keys(S.board).forEach(function (k) { var b = S.board[k]; if (b.st === 'drop' && !seen[k]) { seen[k] = 1; out.push({ key: k, n: b.name, t: b.t2 || b.t, x: '포기', st: 'drop' }); } });
    return out.slice(0, 6);
  }
  function diary(d) {
    var A = Y.loadJson(Y.careerKey(d, 'scpool'), null), K = { 'new': '🆕', up: '📋', rep: '🔭', move: '✈️', val: '💹', free: '⏳', sign: '✍️', drop: '➖', hit: '🔔' };
    return (A && A.log || []).filter(function (l) { return K[l.k]; }).slice(-7).reverse().map(function (l) { return { ic: K[l.k], n: l.n, x: l.x, t: l.t, key: l.key }; });
  }

  // ── screen ───────────────────────────────────────────────
  function ensureView() {
    var H = Y.hubs; if (H && H.market && !H.market.some(function (x) { return x[0] === 'xfer'; })) { H.market.unshift(['xfer', '🎯 영입 센터']); try { Y.hubSync(); } catch (e) { } }
    if (!document.getElementById('view-xfer')) {
      var a = document.getElementById('view-market'); if (!a) return;
      var v = document.createElement('section'); v.className = 'view'; v.id = 'view-xfer'; a.parentNode.insertBefore(v, a);
      new MutationObserver(function () { if (v.classList.contains('on')) paint(); }).observe(v, { attributes: true, attributeFilter: ['class'] });
    }
    css();
  }
  function head(d) {
    var m = d.market || {}, S = store(d), cnt = {}; Object.keys(S.board).forEach(function (k) { var s = S.board[k].st; cnt[s] = (cnt[s] || 0) + 1; });
    var w = null; try { w = Y.windowLive ? Y.windowLive(d) : null; } catch (e) { }
    var cells = [['💷', '이적 예산', m.transferBudget || '–', m.transferBudgetStartRaw ? '시작 ' + (m.transferBudgetStart || '') : ''], ['💰', '주급 여유', m.wageLeft || '–', m.wages ? '지금 ' + m.wages : ''],
      ['🪟', '이적시장', w ? (w.days != null ? 'D-' + w.days : '열림') : '닫힘', w ? '마감까지' : '다음 창을 준비해요'], ['👀', '관찰 · 협상', (cnt.watch || 0) + (cnt.scout || 0) + ' · ' + (cnt.talk || 0), '영입 보드'],
      ['✍️', '이번 시즌 영입', m.arrivals ? m.arrivals.length+(m.arrivals.length===40?'명 이상':'명') : '–', m.arrivalsTotal || '']];
    // xf-r5 (jacob 12-22 시안 R5): the two money numbers big and once; the other three cells become rows of the same card.
    if (UI.r5) return '<div class="card xf-card xf-money"><h3>💷 지금 쓸 수 있는 돈</h3><div class="xf-m2">' + cells.slice(0, 2).map(function (c) { return '<div><small>' + c[1] + '</small><b>' + esc(String(c[2])) + '</b>' + (c[3] ? '<em>' + esc(c[3]) + '</em>' : '') + '</div>'; }).join('') + '</div>'
      + '<div class="xf-ln"><span>이적시장</span><b>' + esc(String(cells[2][2])) + '</b><small>' + esc(cells[2][3]) + '</small><button type="button" class="xf-lnk" data-xfhub="market">이적시장 한눈에 ›</button></div>'
      + '<div class="xf-ln"><span>관찰 · 협상</span><b>' + esc(String(cells[3][2])) + '</b><small></small><button type="button" class="xf-lnk" data-xfgo="board">영입 보드 ›</button></div></div>';
    return '<div class="xf-top">' + cells.map(function (c) { return '<div><i>' + c[0] + '</i><span><small>' + c[1] + '</small><b>' + esc(String(c[2])) + '</b>' + (c[3] ? '<em>' + esc(c[3]) + '</em>' : '') + '</span></div>'; }).join('') + '</div>';
  }
  function holeRow(d, H) {
    if (!H.length) return '<div class="card xf-card"><h3>🧩 급한 자리</h3><p class="xf-empty">뎁스 · 계약에서 포메이션을 정하면 빈자리를 계산해요.</p></div>';
    if (!UI.need || !H.some(function (h) { return h.k === UI.need; })) UI.need = H[0].k;
    return '<div class="card xf-card"><h3>🧩 급한 자리<small>뎁스 · 계약의 필요 포지션 · 부상 · 계약 · 나이로 계산 · 눌러서 후보 보기</small></h3><div class="xf-holes">' + H.slice(0, 7).map(function (h) {
      var L = LV[h.lv] || LV.warn, nm = (Y.SC_GKO && Y.SC_GKO[h.group]) || h.k;
      return '<button type="button" data-xfneed="' + esc(h.k) + '" class="xf-h ' + L[1] + (UI.need === h.k ? ' on' : '') + '"><b>' + esc(h.k) + '</b><em class="' + L[1] + '">' + L[0] + '</em><small>' + esc(nm) + '</small><span>' + h.why.map(esc).join(' · ') + '</span></button>';
    }).join('') + '</div></div>';
  }
  function recCard(d, H) {
    var h = H.filter(function (x) { return x.k === UI.need; })[0];
    if (!h) return '';
    var R = recs(d, h), S = store(d), M = model(d), total = M && M.list ? M.list.length : 0;
    var rows = R.length ? R.map(function (r, i) {
      var pl = r.pl, ev = r.ev || {}, v = Y.scVerdict ? Y.scVerdict(ev.total || 0) : ['', ''], b = S.board[pl.key];
      return '<div class="xf-r" data-xfopen="' + esc(pl.key) + '" title="눌러서 스카우팅 화면에서 자세히"><b class="xf-no">' + (i + 1) + '</b>' + face(pl) + '<div class="xf-who"><b>' + esc(pl.name) + '</b><small>' + [pl.age ? pl.age + '세' : '', pl.pos || '', pl.club || ''].filter(Boolean).map(esc).join(' · ') + '</small></div>'
        + (Y.scSrcBadges ? Y.scSrcBadges(pl) : '') + (r.ai ? '<em class="xf-ai" title="' + esc(r.ai) + '">🤖 AI</em>' : '')
        + '<span class="xf-val">' + M$(pl.value) + '</span><span class="xf-sc ' + v[1] + '"><b' + (Y.scGrade ? ' title="점수 ' + Math.round(ev.total || 0) + '">' + Y.scGrade(ev.total || 0) + (pl && pl.attrR ? ' <small>추정</small>' : '') : '>' + Math.round(ev.total || 0)) + '</b><small>' + esc(v[0]) + '</small></span>'
        + (r.up != null && r.up > 0 ? '<span class="xf-up" title="지금 주전보다 역할 적합도가 이만큼 높아요">▲' + r.up + '</span>' : '<span class="xf-up"></span>')
        + '<span class="xf-act">' + (b ? '<em class="xf-st">' + (STG.filter(function (s) { return s[0] === b.st; })[0] || ['', '📋', '보드'])[1] + ' ' + esc((STG.filter(function (s) { return s[0] === b.st; })[0] || ['', '', '보드'])[2]) + '</em>' : '<button type="button" data-xfadd="' + esc(pl.key) + '" title="영입 보드에 올리기">＋ 관찰</button>') + '</span></div>';
    }).join('') : '<p class="xf-empty">' + (total ? '이 자리에 맞는 후보가 아직 없어요.' : 'FM에서 영입 명단 · 스카우팅 센터 · 선수 검색을 열면 후보가 쌓여요.') + '<small>후보는 영입 명단, 스카우트 보고, FM 선수 검색 결과에서 모여요.</small></p>';
    var nm = (Y.SC_GKO && Y.SC_GKO[h.group]) || h.k;
    return '<div class="card xf-card"><h3>🎯 ' + esc(h.k) + ' 추천 후보<small>' + esc(nm) + ' · 후보 ' + num(total) + '명 중 · 스카우팅 추천 순위와 같은 점수</small><span class="xf-hb"><button type="button" data-xfgo="rank">추천 순위 전체 ›</button><button type="button" data-xfgo="kw">🔑 조건으로 찾기</button></span></h3>'
      + rows + '<div class="xf-ai-slot">' + aiSlot(d, h) + '</div></div>';
  }
  function aiSlot(d, h) {
    if (Y.xferAI && Y.xferAI.button) { try { return Y.xferAI.button(d, h); } catch (e) { } }
    return '<span>🤖 <b>비서에게 물어보기</b> · “' + esc(h.k) + ', 23세 이하, £10M 이하” 처럼 말로 물으면 FM 검색 결과에서 골라 와요</span><em>다음 업데이트</em>';
  }
  /* xf-deal-v1 (브라이튼 테스트: 야고비 stopped at the value range, the bid itself was guesswork in FM): for a man in 협상 중, an opening
     offer and a ceiling from FM's own shown value range, contract length and age. Advice only; nothing is sent to FM. */
  function deal(pl) {
    if ((Y.held && Y.held('xf-deal'))) return '';
    var r = pl.raw || {}, P = Y.parseMoney, F = Y.moneyShown; if (!P || !F) return '';
    var lo = P(r.valueMin), hi = P(r.valueMax); if (lo == null) lo = hi; if (hi == null) hi = lo; if (!(lo > 0)) return '';
    var mo = pl.months; if (mo != null && mo <= 0) return '<em class="xf-deal">🤝 계약이 끝난 선수<small>이적료 없이 계약 조건만 맞추면 돼요</small></em>';
    var short = mo != null && mo <= 12, old = pl.age >= 30;
    var open = lo * (short ? 0.7 : 0.9), cap = hi * (short ? 0.95 : old ? 1 : 1.15);
    var why = short ? '계약 ' + mo + '개월 남음 · 싸게 시작' : old ? '30세 이상 · 몸값 위로는 쓰지 않기' : '몸값 범위 기준';
    return '<em class="xf-deal" title="FM이 보여 주는 몸값 범위로 계산한 참고값이에요. 실제 요구액은 구단·선수마다 달라요.">🤝 ' + esc(F(open)) + '부터 · ' + esc(F(cap)) + ' 넘기지 않기<small>' + esc(why) + '</small></em>';
  }
  function pipe(d) {
    var S = store(d), M = model(d), by = {}; (M && M.pool || M && M.list || []).forEach(function (x) { by[x.key] = x; });
    var cols = STG.map(function (st, i) {
      var ks = Object.keys(S.board).filter(function (k) { return S.board[k].st === st[0]; }).sort(function (a, b) { return (S.board[b].pr || 0) - (S.board[a].pr || 0) || String(S.board[b].t2 || S.board[b].t || '').localeCompare(String(S.board[a].t2 || S.board[a].t || '')); });
      var items = ks.slice(0, 6).map(function (k) {
        var b = S.board[k], pl = by[k], nm = pl ? pl.name : b.name;
        return '<div class="xf-pc"' + (pl ? ' data-xfopen="' + esc(pl.key) + '" title="눌러서 스카우팅 화면에서 자세히" style="cursor:pointer"' : '') + '>' + (pl ? face(pl, 'face sm') : '<i class="xf-nf">' + esc(String(nm || '?').charAt(0)) + '</i>') + '<div><b>' + esc(nm || '') + '</b><small>' + (pl ? [pl.age ? pl.age + '세' : '', pl.pos || '', M$(pl.value)].filter(Boolean).map(esc).join(' · ') : '목록 밖 · ' + esc(String(b.t2 || b.t || '').replace(/-/g, '.'))) + '</small></div>'
          + (st[0] === 'talk' ? (b.deal && b.deal.s ? '<em class="xf-deal xf-step">📨 ' + esc(b.deal.s) + (b.deal.at ? ' <small style="display:inline">' + esc(String(b.deal.at).slice(5).replace(/-/g, '/')) + '</small>' : '') + '</em>' : '') + (pl ? deal(pl) : '') : '')
          + '<span class="xf-mv">' + (i > 0 ? '<button type="button" data-xfmv="' + esc(k) + '" data-to="' + STG[i - 1][0] + '" title="' + window.YG.ro(STG[i - 1][2]) + '">‹</button>' : '') + (i < STG.length - 1 ? '<button type="button" data-xfmv="' + esc(k) + '" data-to="' + STG[i + 1][0] + '" title="' + window.YG.ro(STG[i + 1][2]) + '">›</button>' : '') + '</span></div>';
      }).join('');
      return '<div class="xf-col ' + st[0] + '"><h4>' + st[1] + ' ' + st[2] + '<b>' + ks.length + '</b></h4>' + (items || '<p class="xf-none">' + (i ? '없음' : '추천 후보의 ＋ 관찰로 올려요') + '</p>') + (ks.length > 6 ? '<button type="button" class="xf-more" data-xfgo="board">+' + (ks.length - 6) + '명 더</button>' : '') + '</div>';
    }).join('');
    return '<div class="card xf-card"><h3>📋 영입 진행<small>스카우팅의 영입 보드와 같은 목록 · ‹ › 로 단계 옮기기 · 영입 명단에 넣은 선수는 자동으로 관찰 중</small></h3><div class="xf-pipe">' + cols + '</div></div>';
  }
  // sell-v1 (jacob 12-07): 📉 빠지면 얼마나 약해지나 — the lab's eleven, each taken out once (mod-tactic sellImpact, the lab's own team fit).
  // Ranked by the drop; '대체 먼저' when the drop is big and no scouting/academy man fits that spot. Read only.
  function sellCard(d) {
    var T = Y.mods.tactic; if (!T || !T.sellImpact) { if (Y.loadMod && !UI.tlAsk) { UI.tlAsk = 1; Y.loadMod('tactic', function () { v_h(); paint(); sellAgain(); }); } return ''; }
    var R = null; try { R = T.sellImpact(d); } catch (e) { Y.diag && Y.diag('xfer.sell', e); R = null; } if (!R || !R.list.length) return '';
    var ln = function (n) { return esc(Y.lastName ? Y.lastName(n || '') : n); }, L = R.list.slice(0, UI.sellAll ? 11 : 5), mx = Math.max(1.5, R.list[0].drop);
    var rows = L.map(function (x) {
      var nx = x.nx ? ln(x.nx.n) + ' ' + Math.round(x.nx.f) + (x.nx.off ? ' <small>(원래 자리 아님)</small>' : '') : '<small>원래 자리 선수 없음</small>';
      var tag = !x.nx || x.nx.off ? ' <i class="xf-tg r">비어요</i>' : x.thin ? ' <i class="xf-tg a">얇아짐</i>' : '';
      var rp = x.reps.length ? x.reps.map(function (q) { return (q.from === 'youth' ? '🌱 ' : '🔭 ') + ln(q.n) + ' ' + Math.round(q.f); }).join(' · ') : (x.drop >= 0.6 ? '<small>목록에 없음</small> <button type="button" class="xf-lk" data-xfneed="' + esc(x.dk) + '" data-xfsell="1">🔎 이 자리 후보</button>' : '<small>필요 없음</small>');
      return '<div class="xf-sr' + (x.first ? ' first' : '') + '"><span><b>' + ln(x.n) + '</b> <small>' + esc(x.lab) + (x.mo != null && x.mo <= 6 ? ' · <em class="xf-tg a">계약 ' + Math.max(0, x.mo) + '개월</em>' : '') + '</small></span><span class="xf-sd">−' + x.drop.toFixed(1) + '</span><span class="xf-sb"><i style="width:' + Math.round(Math.min(100, x.drop / mx * 100)) + '%"></i></span><span>' + nx + tag + '</span><span>' + rp + (x.first ? ' <i class="xf-tg r">대체 먼저</i>' : '') + '</span></div>';
    }).join('');
    var F = R.list.filter(function (x) { return x.first; });
    return '<div class="card xf-card xf-sell"><h3>📉 빠지면 얼마나 약해지나<small>연구실 전술 ' + esc(R.form) + ' 기준 · 주전 한 명씩 빼고 11명을 다시 짜 봐요 · 팀 적합도 ' + Math.round(R.team) + '</small></h3>'
      + '<div class="xf-sr h"><span>주전</span><span>팀 적합도</span><span class="xf-sb"></span><span>대신 뛸 우리 선수</span><span>대체 후보 (스카우팅 목록 · 유스)</span></div>' + rows
      + (R.list.length > 5 ? '<button type="button" class="xf-lk" data-xfsellall="1">' + (UI.sellAll ? '접기' : '11명 모두 보기') + '</button>' : '')
      + (F.length ? '<p class="xf-sw">⚠️ ' + F.map(function (x) { return ln(x.n); }).join(' · ') + ': 빠지면 팀 적합도가 크게 떨어지고 대체 후보가 없어요. 팔기 전에 이 자리 후보부터 찾아요.</p>' : '')
      + '<p class="xf-note">능력치(보이는 값)로만 계산해요 · 결정과 협상은 FM에서 · 받은 편지함의 제의 살펴보기에도 같은 숫자가 나와요</p></div>';
  }
  function v_h() { var v = document.getElementById('view-xfer'); if (v) v._h = null; }
  function after(d) {
    var SG = signings(d), MS = missed(d), DY = diary(d);
    var sg = SG.length ? SG.map(function (x) { return '<div class="xf-sg"><b class="xf-g ' + x.g[1] + '">' + x.g[0] + '</b>' + (Y.faceHtml ? Y.faceHtml(x.a.id, x.a.player, 'face sm') : '') + '<div><b>' + esc(x.a.player) + '</b><small>' + esc([x.a.loan ? '임대' : x.a.free ? '자유 이적' : x.a.fee, x.apps ? x.apps + '경기' : '', x.r ? '평점 ' + x.r.toFixed(2) : ''].filter(Boolean).join(' · ')) + '</small></div><em>' + esc(x.g[2]) + '</em></div>'; }).join('') : '<p class="xf-empty">영입 기록이 없어요.</p>';
    var ms = MS.length ? MS.map(function (x) { return '<div class="xf-sg"><b class="xf-g bad">✕</b>' + (Y.faceHtml ? Y.faceHtml(x.id, x.n, 'face sm', x.c) : '') + '<div><b>' + esc(x.n || '') + '</b><small>' + esc(x.x || '') + '</small></div><em>' + esc(String(x.t || '').replace(/-/g, '.')) + '</em></div>'; }).join('') : '<p class="xf-empty">놓친 선수가 없어요.<small>보드 · 영입 명단에 있던 선수가 다른 팀으로 가면 여기 남아요.</small></p>';
    var dy = DY.length ? DY.map(function (x) { return '<div class="xf-dy"><i>' + x.ic + '</i><b>' + esc(x.n || '') + '</b><small>' + esc(x.x || '') + '</small><em>' + esc(String(x.t || '').slice(5).replace('-', '.')) + '</em></div>'; }).join('') : '<p class="xf-empty">후보 풀 기록이 쌓이면 보여요.</p>';
    var top = SG.filter(function (x) { return x.g[0] === 'A' || x.g[0] === 'S'; }).length, mk = d.market || {};
    if (SG.length) sg += '<p class="xf-sum">' + esc(SG.length + '명' + (mk.arrivalsTotal ? ' · 쓴 돈 ' + mk.arrivalsTotal : '') + (top ? ' · ' + top + '명이 A 이상' : '')) + '</p>';
    var quiet = !MS.length && !DY.length && !Object.keys(store(d).board).length;
    if (quiet) return ['<div class="card xf-card xf-hero"><h3>✍️ 이번 시즌 영입 성적<small>이적 장부 등급</small><button type="button" class="xf-lnk" data-xfhub="desk@ledger">이적 장부 ›</button></h3>' + sg + '</div>',
      '<div class="card xf-card"><h3>📋 영입 진행 · 일지<small>기록이 생기면 상자로 펼쳐져요</small></h3>'
      + '<div class="xf-ln"><span>영입 진행</span><small>관찰 0 · 스카우팅 0 · 협상 0 · 완료 0</small><button type="button" class="xf-lnk" data-xfgo="board">영입 보드 ›</button></div>'
      + '<div class="xf-ln"><span>놓친 선수</span><small>아직 없어요. 보드나 영입 명단에 있던 선수가 다른 팀으로 가면 남아요.</small></div>'
      + '<div class="xf-ln"><span>스카우팅 일지</span><small>후보 풀 기록이 쌓이면 보여요.</small><button type="button" class="xf-lnk" data-xfgo="pool">후보 풀 ›</button></div></div>', ''];
    return ['<div class="card xf-card xf-hero"><h3>✍️ 이번 시즌 영입 성적<small>이적 장부 등급</small><button type="button" class="xf-lnk" data-xfhub="desk@ledger">이적 장부 ›</button></h3>' + sg + '</div>',
      '<div class="card xf-card"><h3>❌ 놓친 선수<small>보드 · 명단에 있다가 떠난 선수</small></h3>' + ms + '</div>',
      '<div class="card xf-card"><h3>📒 스카우팅 일지<small>후보 풀의 최근 변화</small><button type="button" class="xf-lnk" data-xfgo="pool">후보 풀 ›</button></h3>' + dy + '</div>'];
  }
  var S0 = { d: null };
  function paint() {
    var v = document.getElementById('view-xfer'), d = S0.d; if (!v || !d) return;
    UI.r5 = 1;
    if (six()) {   // rooms-map-v1: 이적 장부 › 영입 진행 · 일지. Money = 이적시장 한눈에, grades = 장부, empty spots and candidates = 스카우팅, 빠지면 얼마나 = 선수단 › 주급 · 팔 선수.
      var A6 = after(d), h6 = A6[2] ? pipe(d) + '<div class="xf-2c">' + A6[1] + A6[2] + '</div>' : A6[1];
      if (v._h !== h6) { v.innerHTML = h6; v._h = h6; } return;
    }
    var H = holes(d), A = after(d), h = '<div class="xf-heroes">' + A[0] + '<div class="xf-side">' + head(d) + holeRow(d, H) + '</div></div>' + sellCard(d) + recCard(d, H) + (A[2] ? pipe(d) + '<div class="xf-2c">' + A[1] + A[2] + '</div>' : A[1]);
    if (v._h !== h) { v.innerHTML = h; v._h = h; }
  }
  function six() { try { return !!Y.mods.rooms.on(); } catch (e) { return false; } }
  function goNeed(k) { Y.state.scSlot = k; Y.state.scAnsPrev = null; goScout('rank'); }
  // the same card inside 선수단 › 뎁스 · 계약 › 주급 · 팔 선수
  function sell(d) { css(); return '<div class="xf-sellbox">' + sellCard(d) + '</div>'; }
  function sellAgain() { var b = document.querySelector('.xf-sellbox'), d = Y.state && Y.state.data; if (b && d) b.innerHTML = sellCard(d); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('.xf-sellbox [data-xfsellall],.xf-sellbox [data-xfneed]') : null; if (!t) return;
    if (t.hasAttribute('data-xfneed')) { goNeed(t.getAttribute('data-xfneed')); return; }
    UI.sellAll = !UI.sellAll; sellAgain();
  });
  function goScout(tab) { if (Y.state) { Y.state.scTab = tab; Y.state.scMore = false; } Y.navGo('scout'); try { if (Y.renderScout) Y.renderScout(Y.state.data); } catch (e) { } }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t || !S0.d || !t.closest('#view-xfer')) return; var b, d = S0.d;
    if ((b = t.closest('[data-xfsellall]'))) { UI.sellAll = !UI.sellAll; paint(); return; }
    if ((b = t.closest('[data-xfneed]'))) { UI.need = b.getAttribute('data-xfneed'); paint(); if (b.getAttribute('data-xfsell')) { var rc = document.querySelector('#view-xfer .xf-main'); if (rc && rc.scrollIntoView) rc.scrollIntoView({ block: 'start', behavior: 'smooth' }); } return; }
    if ((b = t.closest('[data-xfadd]'))) { var S = store(d), k = b.getAttribute('data-xfadd'), M = model(d), pl = M && (M.pool || M.list || []).filter(function (x) { return x.key === k; })[0]; if (!S.board[k]) { S.board[k] = { st: 'watch', pr: 0, name: pl ? pl.name : k, t: d.gameDate }; try { Y.scSave(d, S); Y.state.scS = S; } catch (er) { } } paint(); return; }
    if ((b = t.closest('[data-xfmv]'))) { try { Y.scMove(b.getAttribute('data-xfmv'), b.getAttribute('data-to')); } catch (er) { } paint(); return; }
    if ((b = t.closest('[data-xfopen]'))) { var key = b.getAttribute('data-xfopen'); goScout('rank'); setTimeout(function () { try { Y.scOpen(key); } catch (er) { } }, 60); return; }
    if ((b = t.closest('[data-xfgo]'))) { goScout(b.getAttribute('data-xfgo')); return; }
    if ((b = t.closest('[data-xfhub]'))) { Y.navGo(b.getAttribute('data-xfhub')); return; }
  });
  function tick(d) { if (!d || !d.club) return; S0.d = d; ensureView(); recLoad(); if (Y.state && Y.state.view === 'xfer') paint(); findReg(); }
  // xfer-lazy-v1 (lightness pass 12-11): 비서 추천 (mod-recruit + mod-search, ~60 KB) loads the first time 이적시장 opens, not at boot.
  function recLoad() { if (S0.rl || !(Y.state && Y.state.view === 'xfer')) return; S0.rl = 1; try { Y.loadMod && Y.loadMod('recruit', function () { if (Y.state && Y.state.view === 'xfer') paint(); }); } catch (e) { } }
  try { window.addEventListener('yagobi:view', recLoad); } catch (e) { }
  var fr = false;
  function findReg() { if (fr || !Y.find) return; fr = true; Y.find.add(function (d) { return holes(d).slice(0, 4).map(function (h) { return { g: '바로 하기', icon: '🎯', t: h.k + ' 추천 후보 보기', s: (six() ? '이적시장 › 스카우팅' : '영입 센터') + ' · ' + h.why.join(' · '), k: '영입 추천 후보 ' + h.k, go: function () { if (six()) return goNeed(h.k); UI.need = h.k; Y.navGo('xfer'); paint(); } }; }); }); }

  function css() {
    if (document.getElementById('xf-css')) return;
    var c = document.createElement('style'); c.id = 'xf-css';
    c.textContent = '#view-xfer{display:none;flex-direction:column;gap:16px}#view-xfer.on{display:flex}'
      + '.xf-heroes{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:16px;align-items:start}.xf-side{display:grid;gap:16px;min-width:0}body.v6 #view-xfer .xf-side .xf-holes{grid-template-columns:repeat(auto-fit,minmax(210px,1fr))}.xf-hero{border-top:3px solid var(--acc);background:linear-gradient(100deg,rgba(var(--acc-rgb),.12),transparent 60%),var(--panel)}.xf-hero .xf-sg b{font-size:15px}.xf-sum{margin:8px 0 0;color:var(--muted);font-size:13px}'
      + '.xf-m2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:6px 0 8px}.xf-m2>div{display:flex;flex-direction:column;min-width:0}.xf-m2 small{color:var(--muted);font-size:12px}.xf-m2 b{font-size:30px;font-weight:900;line-height:1.15;letter-spacing:-.02em;white-space:nowrap}.xf-m2>div:first-child b{color:var(--acc)}.xf-m2 em{font-style:normal;color:var(--faint);font-size:12px}'
      + '.xf-ln{display:grid;grid-template-columns:96px auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--hair);font-size:13px}.xf-ln>span{color:var(--muted)}.xf-ln>small{color:var(--muted);font-size:12px;min-width:0}.xf-ln>span+small{grid-column:2/4}.xf-ln .xf-lnk{margin-left:0;grid-column:4}'
      + '@media(max-width:1100px){.xf-heroes{grid-template-columns:minmax(0,1fr)}}'
      + '.xf-sr{display:grid;grid-template-columns:minmax(120px,1.1fr) 52px minmax(60px,.7fr) minmax(0,1.3fr) minmax(0,1.5fr);gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--hair);font-size:13px}.xf-sr.h{color:var(--faint);font-size:11px;padding:2px 0}.xf-sr small{color:var(--muted);font-size:11px}.xf-sr.first{background:rgba(var(--uic1_13_2r, 229, 83, 61), .06)}.xf-sd{font-weight:800;font-variant-numeric:tabular-nums}.xf-sb{height:7px;border-radius:4px;background:rgba(var(--uin24r, 127, 127, 127), .2);overflow:hidden}.xf-sb i{display:block;height:100%;background:var(--acc,var(--uic1_13_2, #e5533d))}.xf-tg{display:inline-block;font-style:normal;font-size:11px;font-weight:800;padding:1px 6px;border-radius:4px;margin-left:3px}.xf-tg.r{background:var(--uic1_13_2, #e5533d);color:#fff}.xf-tg.a{background:var(--uic3_15_1, #e0a422);color:var(--uin8, #141414)}.xf-lk{border:1px solid var(--line);background:transparent;color:inherit;border-radius:6px;padding:2px 8px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;margin-top:6px}.xf-sr .xf-lk{margin-top:0}.xf-sw{margin:8px 0 0;font-size:13px;color:var(--warn);font-weight:600}.xf-note{margin:6px 0 0;font-size:11px;color:var(--faint)}@media (max-width:1100px){.xf-sr{grid-template-columns:minmax(100px,1fr) 46px minmax(0,1.2fr) minmax(0,1.3fr)}.xf-sr .xf-sb{display:none}}'
      + '.xf-top{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}.xf-top>div{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:var(--r);background:var(--panel);border:1px solid var(--line)}'
      + '.xf-top i{font-style:normal;font-size:22px}.xf-top span{display:flex;flex-direction:column;min-width:0}.xf-top small{color:var(--muted);font-size:12px}.xf-top b{font-size:17px;font-weight:800}.xf-top em{font-style:normal;color:var(--faint);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.xf-card{margin:0}.xf-card h3{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.xf-card h3 small{font-weight:500}.xf-hb{margin-left:auto;display:flex;gap:6px}.xf-hb button,.xf-lnk{border:1px solid var(--line);background:var(--soft);color:var(--muted);font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px}.xf-lnk{margin-left:auto}'
      + '.xf-holes{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px}'
      + '.xf-h{display:grid;grid-template-columns:auto auto 1fr;grid-template-rows:auto auto;column-gap:6px;align-items:center;text-align:left;padding:9px 11px;border-radius:10px;border:1px solid var(--line);border-top:3px solid var(--line);background:var(--soft);color:var(--ink);min-width:0}'
      + '.xf-h b{font-size:16px;font-weight:900}.xf-h small{color:var(--muted);font-size:12px;justify-self:end;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.xf-h span{grid-column:1/-1;color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px}'
      + '.xf-h.bad{border-top-color:var(--bad)}.xf-h.warn{border-top-color:var(--warn)}.xf-h.ok{border-top-color:var(--ok)}.xf-h.on{background:rgba(var(--acc-rgb),.12);border-color:rgba(var(--acc-rgb),.6)}'
      + '.xf-h em,.xf-st{font-style:normal;font-size:11px;font-weight:800;padding:1px 6px;border-radius:5px}.xf-h em.bad{background:rgba(var(--uic1_13_2r, 229, 96, 79), .16);color:var(--bad)}.xf-h em.warn{background:rgba(var(--uic3_16_1r, 240, 178, 60), .15);color:var(--warn)}.xf-h em.ok{background:rgba(var(--uic5_14_1r, 63, 191, 127), .15);color:var(--ok)}'
      + '.xf-main{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px;align-items:stretch}.xf-main>div>.card{height:100%}'
      + '.xf-r{cursor:pointer;display:grid;grid-template-columns:22px 36px minmax(0,1fr) auto auto 64px 74px 40px 92px;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--hair)}'
      + '.xf-r .face{width:36px;height:36px;border-radius:50%;object-fit:cover}.xf-no{color:var(--faint);text-align:center}.xf-who{min-width:0}.xf-who b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.xf-who small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}'
      + '.xf-val{font-weight:700;text-align:right;font-variant-numeric:tabular-nums}.xf-sc{display:flex;flex-direction:column;align-items:center;line-height:1.15}.xf-sc b{font-size:17px;font-weight:900}.xf-sc small{font-size:11px;color:var(--muted)}.xf-sc.good b{color:var(--ok)}.xf-sc.warn b{color:var(--warn)}'
      + '.xf-up{color:var(--ok);font-weight:800;font-size:12px;text-align:center}.xf-ai{font-style:normal;font-size:11px;font-weight:800;color:var(--uic10_14_1, #a78bfa);background:rgba(var(--uic10_14_1r, 167, 139, 250), .14);padding:1px 6px;border-radius:5px}'
      + '.xf-r:hover{background:rgba(255,255,255,.025)}.xf-act{display:flex;gap:4px;justify-content:flex-end}.xf-act button{border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:12px;font-weight:700;padding:4px 8px;border-radius:7px;white-space:nowrap}.xf-act button[data-xfadd]{border-color:rgba(var(--acc-rgb),.5);color:var(--acc)}.xf-st{background:var(--soft);color:var(--muted);white-space:nowrap}'
      + '.xf-ai-slot{display:flex;align-items:center;gap:10px;margin-top:10px;padding:9px 12px;border-radius:9px;border:1px dashed rgba(var(--uic10_14_1r, 167, 139, 250), .45);background:rgba(var(--uic10_14_1r, 167, 139, 250), .06);font-size:13px;color:var(--muted)}.xf-ai-slot b{color:var(--ink)}.xf-ai-slot em{margin-left:auto;font-style:normal;font-size:11px;font-weight:800;color:var(--uic10_14_1, #a78bfa);white-space:nowrap}'
      + '.xf-pipe{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:8px}.xf-col{background:var(--soft);border-radius:10px;padding:8px;min-width:0;border-top:3px solid var(--line)}'
      + '.xf-col.watch{border-top-color:var(--uic8_17_1, #7dd3fc)}.xf-col.scout{border-top-color:var(--uic10_14_1, #a78bfa)}.xf-col.talk{border-top-color:var(--warn)}.xf-deal{flex-basis:100%;order:3;display:block;font-style:normal;font-size:12px;font-weight:700;color:var(--warn);margin-top:3px}.xf-step{color:var(--uic9_14_1, #5b9cf0)}.xf-deal small{display:block;font-weight:600;color:var(--faint);font-size:11px}.xf-col.done{border-top-color:var(--ok)}'
      + '.xf-col h4{margin:0 0 6px;font-size:13px;display:flex;align-items:center;gap:4px}.xf-col h4 b{margin-left:auto;color:var(--muted)}'
      + '.xf-pc{display:flex;flex-wrap:wrap;align-items:center;gap:7px;padding:6px;border-radius:8px;background:var(--panel);margin-bottom:5px;min-width:0}.xf-pc .face{width:28px;height:28px;border-radius:50%;object-fit:cover;flex:none}.xf-pc>div{flex:1;min-width:0}.xf-pc b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.xf-pc small{display:block;font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.xf-nf{width:28px;height:28px;border-radius:50%;background:var(--soft);display:grid;place-items:center;font-style:normal;font-weight:800;flex:none}'
      + '.xf-mv{display:flex;gap:2px;flex:none}.xf-mv button{border:0;background:var(--soft);color:var(--muted);width:20px;height:22px;border-radius:5px;font-weight:900;padding:0}.xf-mv button:hover{color:var(--ink);background:var(--line)}'
      + '.xf-none{color:var(--faint);font-size:12px;text-align:center;margin:10px 0}.xf-more{width:100%;border:0;background:none;color:var(--muted);font-size:12px}'
      + '.xf-2c{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}'
      + '.xf-sg{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--hair)}.xf-sg:last-child{border:0}.xf-sg .face{width:32px;height:32px;border-radius:50%;object-fit:cover;flex:none}.xf-sg>div{flex:1;min-width:0}.xf-sg small{display:block;color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.xf-sg em{font-style:normal;color:var(--muted);font-size:12px;white-space:nowrap}'
      + '.xf-g{width:28px;height:28px;border-radius:7px;display:grid;place-items:center;font-weight:900;flex:none;background:var(--soft)}.xf-g.ok{color:var(--ok)}.xf-g.warn{color:var(--warn)}.xf-g.bad{color:var(--bad)}.xf-g.wait{color:var(--faint)}'
      + '.xf-dy{display:grid;grid-template-columns:22px auto 1fr auto;align-items:baseline;gap:8px;padding:5px 0;border-bottom:1px solid var(--hair)}.xf-dy i{font-style:normal}.xf-dy b{white-space:nowrap;font-size:13px}.xf-dy small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.xf-dy em{font-style:normal;color:var(--faint);font-size:12px}'
      + '.xf-empty{color:var(--muted);text-align:center;padding:14px 6px;margin:0}.xf-empty small{display:block;color:var(--faint);font-size:12px;margin-top:4px}'
      + '@media (max-width:1280px){.xf-main{grid-template-columns:1fr}.xf-top{grid-template-columns:repeat(3,minmax(0,1fr))}.xf-2c{grid-template-columns:1fr}.xf-pipe{grid-template-columns:repeat(2,minmax(0,1fr))}}';
    document.head.appendChild(c);
  }
  Y.xfer = { addSource: function (fn) { if (typeof fn === 'function') sources.push(fn); }, holes: function () { return S0.d ? holes(S0.d) : []; }, focus: function (k) { if (six()) return goNeed(k); UI.need = k; Y.navGo('xfer'); paint(); } };
  // tabs-49-v1: 스카우팅 › 내 명단 closes with who got away and what changed (its stages are the board itself)
  function log(d) { css(); var A = after(d), row = function (h) { return '<div class="xf-log xf-2c">' + h + '</div>'; }; return A[2] ? row(A[1] + A[2]) : ''; }
  Y.mods.xfer = { tick: tick, paint: paint, sell: sell, log: log };
})();
