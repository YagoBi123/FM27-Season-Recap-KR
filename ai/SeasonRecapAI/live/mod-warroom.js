/* Yagobi v5.17 — 🗺️ 이적 작전실: one board for the transfer window.
   Money (transfer budget, wage room, spent so far), the window clock, the positions that need help most,
   the targets on the 영입 보드 by deal stage (관찰 · 스카우팅 · 협상 · 완료), and the best fits from the scout
   pool for each weak position. Budget lines are what the game shows; scores are visible attributes only. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  // v5.19: money in the game's own display currency. The *Raw numbers come in the game's base unit (pounds); the
  // value ranges and deal fees are already in what the game shows (원 on a Korean game), so only Raw ones are scaled.
  var WON = false;
  function M(n, won) { n = +n || 0; var a = Math.abs(n); if (won == null ? WON : won) return (n < 0 ? '-' : '') + (a >= 1e8 ? (a / 1e8).toFixed(a >= 1e11 ? 0 : 2).replace(/\.(\d*?)0+$/, function (x, k) { return k ? '.' + k : ''; }) + '억 원' : a >= 1e4 ? Math.round(a / 1e4).toLocaleString('ko-KR') + '만 원' : a > 0 ? Math.round(a) + '원' : '0원'); return (n < 0 ? '-' : '') + (a >= 1e6 ? '£' + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a > 0 ? '£' + Math.round(a / 1e3) + 'K' : '£0'); }
  function midValue(pl) { var r = pl && pl.raw || pl || {}, a = Y.parseMoney(r.valueMin), b = Y.parseMoney(r.valueMax); return a != null && b != null ? (a + b) / 2 : a != null ? a : b; }

  // xai: use the same implied FM rate on both sides of the cart. A zero transfer budget can still have a wage rate.
  function displayRate(mk) {
    if (!/원/.test(String(mk.transferBudget || mk.wageBudget || ''))) return 0;
    var shown = Y.parseMoney(mk.transferBudget), wage = Y.parseMoney(mk.wageBudget);
    return (shown && +mk.transferBudgetRaw ? shown / mk.transferBudgetRaw : 0) || (wage && +mk.budgetRaw ? wage / mk.budgetRaw : 0);
  }
  function displayMoney(raw, rate) {
    if (!rate && raw && Math.abs(raw) < 1e6 && raw % 1000) return (raw < 0 ? '-' : '') + '£' + Math.round(Math.abs(raw)).toLocaleString('en-GB');
    return M(raw * (rate || 1), !!rate);
  }
  // bud2wage-v1: transfer money left while the wage room is tight → where FM moves it (read-only, the player does it in FM).
  // FM spreads a moved sum over about a year of wages (seen on the test save: 13억 → about 0.25억 a week).
  function bud2wage(budget, wageLeft, wageCap, shown) {
    if (!(budget > 0) || !(wageCap > 0) || wageLeft > wageCap * 0.05 || budget < wageCap * 0.5) return '';
    return '<p class="wr-hint">💡 이적 예산이 남아 있어요. <b>FM 재정 › 영입 예산 › 예산 조정</b>에서 이적 예산 일부를 주급 예산으로 옮길 수 있어요 · 남은 ' + shown + ' 전부 옮기면 주급 여유 약 +' + M(budget / 52) + '/주 (정확한 비율은 FM 화면 기준)</p>';
  }
  // bd-same-v1 (swp T3): Y.scTick = the same board as 스카우팅 even before it was opened
  function html(d) {
    var mk = d.market || {}, L = null; try { L = Y.windowLive(d); } catch (e) { L = null; }
    var budget = +mk.transferBudgetRaw || 0, start = +mk.transferBudgetStartRaw || 0, wageLeft = +mk.wageLeftRaw || 0, wageCap = +mk.budgetRaw || 0, wages = +mk.wagesRaw || 0;
    var R = 1;   // win-won-v1: deal amounts (window spent/got) are raw like the budgets, so they take the same rate
    var rate = displayRate(mk); WON = !!rate;
    if (rate) { budget *= rate; start *= rate; wageLeft *= rate; wageCap *= rate; wages *= rate; R = rate; }
    var Mo = null, S = null, slots = []; try { Mo = Y.scModel(d); S = Y.scTick ? Y.scTick(d) : Y.state.scS || Y.scStore(d); slots = Y.scSlots(d) || []; } catch (e) { Mo = null; }
    var by = {}; if (Mo) Mo.all.forEach(function (x) { by[x.key] = x; });
    // the board, by stage, with what each target would cost (the game's value range, middle)
    var board = S && S.board || {}, stages = Y.SC_STAGES.filter(function (s) { return s[0] !== 'drop'; });
    var cost = 0, costN = 0, nEmp = 0, nW = 0, cnt = [];
    var cols = stages.map(function (st) {
      var ks = Object.keys(board).filter(function (k) { return board[k].st === st[0]; }).sort(function (a, b) { return (board[b].pr || 0) - (board[a].pr || 0); });
      if (st[0] === 'talk' || st[0] === 'scout') ks.forEach(function (k) { var v0 = midValue(by[k]); if (v0) { cost += v0; costN++; } });   // sum-all-v1 (GPT swp T2): every target in the stage, not only the 6 shown
      var cards = ks.slice(0, st[0] === 'watch' ? 8 : 6).map(function (k) {
        var b = board[k], pl = by[k], v = midValue(pl);
        var fits = v && budget ? (v <= budget ? 'ok' : v <= budget * 1.3 ? 'tight' : 'over') : '';
        return '<div class="wr-t ' + fits + '"' + (pl ? ' data-wrp="' + esc(k) + '" title="' + esc(b.name + ' · ' + (Y.SC_GKO[pl.groups[0]] || '') + ' · ' + (pl.raw.age || '?') + '세' + (fits === 'over' ? ' · 남은 예산보다 비싸요' : fits === 'tight' ? ' · 예산 빠듯' : '')) + '"' : '') + '>' + (pl ? Y.scFace(pl, 'face xs') : '<i class="wr-in">' + esc((b.name || '?').charAt(0)) + '</i>') + '<span><b>' + esc(b.name || '') + '</b><small>' + (pl ? esc((Y.SC_GKO[pl.groups[0]] || '') + ' · ' + (pl.raw.age || '?') + '세') : '명단에서 빠짐') + '</small></span>' + (v ? '<em>' + M(v) + '</em>' : '') + (b.pr ? '<i class="wr-pr">' + '★★★'.slice(0, b.pr) + '</i>' : '') + '</div>';
      }).join('');
      if (!ks.length && st[0] !== 'watch') nEmp++; if (ks.length && st[0] === 'watch') nW = 1;
      cnt.push('<b class="st-' + st[0] + (ks.length ? '' : ' z') + '">' + st[2] + ' ' + st[1].replace(/ 중$/, '') + ' ' + ks.length + '</b>');
      if (!ks.length) return '';   // bd-one-v1 (swp T3): empty stages are a count in the line above, not an empty column
      return '<div class="wr-col st-' + st[0] + (ks.length ? '' : ' emp') + '"><h4>' + st[2] + ' ' + st[1] + '<small>' + ks.length + '</small></h4>' + (cards ? '<div class="wr-tl">' + cards + '</div>' : '<p class="wr-empty">없음</p>') + (ks.length > (st[0] === 'watch' ? 8 : 6) ? '<p class="wr-more">+' + (ks.length - (st[0] === 'watch' ? 8 : 6)) + '명 · 스카우팅 → 영입 보드에서 전체 보기</p>' : '') + '</div>';
    }).join('');
    // the weakest places and the best fit for each from the scout pool
    // need1-v1 (ideas8 #17): under 야고비 6 the weak spots are one line pointing to 스카우팅 › 오늘의 답, not a second list.
    var ONE = !!(Y.needLine && document.body.classList.contains('v6'));
    var needs = ONE ? '' : slots.slice().sort(function (a, b) { return (a.score || 0) - (b.score || 0); }).slice(0, 4).map(function (sl) {
      var top = []; try { top = Y.scRank(d, sl, 'now').filter(function (r) { return !r.pl.mine; }).slice(0, 2); } catch (e) { top = []; }
      return '<div class="wr-need ' + (sl.lv || '') + '"><b>' + esc(Y.SC_GKO[sl.group] || sl.k) + (Y.SC_GKO[sl.group] && sl.k ? ' <i class="wr-slot">' + esc(sl.k) + '</i>' : '') + '</b><small>' + (sl.lv === 'bad' ? '가장 급해요' : (sl.lv === 'mid' || sl.lv === 'warn') ? '보강하면 좋아요' : '괜찮아요') + '</small>'
        + (top.length ? top.map(function (r) { var vd = Y.scVerdict(r.ev.total), v = midValue(r.pl); return '<span class="wr-fit" data-wrp="' + esc(r.pl.key) + '">' + Y.scFace(r.pl, 'face xs') + '<i>' + esc(r.pl.name) + '</i>' + (Y.scGradeHtml ? Y.scGradeHtml(r.ev.total, 'strong', null, r.pl) : '<strong class="' + vd[1] + '">' + Math.round(r.ev.total) + '</strong>') + (v ? '<em>' + M(v) + '</em>' : '') + '</span>'; }).join('') : '<span class="wr-dim">후보가 없어요 · FM 선수 검색이나 영입 명단으로 찾아 보세요</span>') + '</div>';
    }).join('');
    var spentPct = start ? Math.max(0, Math.min(100, Math.round((start - budget) / start * 100))) : 0;
    var plan = budget ? Math.max(0, Math.min(100, Math.round(cost / budget * 100))) : 0;
    var clock = L ? '<div class="wr-clock ' + (L.days != null && L.days <= 3 ? 'hot' : '') + '"><b>' + (L.days === 0 ? 'D-DAY' : 'D-' + L.days) + '</b><span>' + esc(L.w.name || '') + ' 이적시장 · ' + esc(Y.md(L.w.to)) + ' 마감</span></div>' : (function () { var W = ONE && Y.wrWindow ? Y.wrWindow(d) : null; return W && !W.open && W.left != null ? '<div class="wr-clock off"><b>D-' + W.left + '</b><span>' + esc(String(W.n || '').replace(/\s*이적시장$/, '')) + ' 이적시장 개장까지</span></div>' : '<div class="wr-clock off"><b>닫힘</b><span>이적시장이 열리면 마감 카운트다운이 떠요</span></div>'; })();
    var shown = rate && mk.transferBudgetRaw != null ? displayMoney(mk.transferBudgetRaw, rate) : mk.transferBudget != null && mk.transferBudget !== '' ? esc(mk.transferBudget) : mk.transferBudgetRaw != null ? displayMoney(mk.transferBudgetRaw, rate) : '예산 미확인';   // Fable: same currency as the converted figures beside it
    var money = '<div class="wr-money">'
      + '<div><small>남은 이적 예산</small><b>' + shown + '</b><div class="wr-bar"><em style="width:' + spentPct + '%"></em></div><span>' + (start ? (budget > start ? '시작 ' + M(start) + ' · 판매·조정으로 +' + M(budget - start) : '시작 ' + M(start) + ' 중 ' + spentPct + '% 사용') : '') + '</span></div>'
      + '<div><small>주급 여유</small><b>' + (ONE && mk.wageLeft ? esc(mk.wageLeft) : M(wageLeft)) + '<i>/주</i></b><div class="wr-bar"><em style="width:' + (wageCap ? Math.min(100, Math.round(wages / wageCap * 100)) : 0) + '%"></em></div><span>' + (wageCap ? '한도 ' + M(wageCap) + ' 중 ' + Math.round(wages / wageCap * 100) + '%' : '') + '</span></div>'
      + '<div><small>진행 중인 영입 예상 비용</small><b>' + M(cost) + '</b><div class="wr-bar ' + (cost > budget ? 'over' : '') + '"><em style="width:' + plan + '%"></em></div><span>' + costN + '명 · 몸값 범위의 가운데 값 · ' + (cost > budget ? '예산 초과 ' + M(cost - budget) : '예산 안') + '</span></div>'
      + '<div><small>이번 이적시장</small><b>' + (L && L.r ? '<span class="wr-g">' + esc(L.r.grade[0]) + '</span> ' : '') + M(L && L.r ? L.r.spent * R : 0) + '</b><span>' + (L && L.r ? '영입 ' + (L.r.buys || []).length + ' · 방출 ' + (L.r.sells || []).length + ' · 수입 ' + M(L.r.got * R) : '열려 있을 때 실시간으로 채워져요') + '</span></div></div>';
    return '<div class="card wr"><h3>🗺️ 이적 작전실<small>예산 · 급한 자리 · 영입 보드 진행 상황을 한 판에</small>' + feeLink(mk) + '</h3>'
      + '<div class="wr-top">' + clock + money + '</div>' + bud2wage(budget, wageLeft, wageCap, shown)
      + offersHtml(d)
      + (ONE ? Y.needLine(d, slots) + '<div class="wr-grid wr-one' + (nW && nEmp === stages.length - 1 ? ' bd-lone' : '') + '">'
        : '<div class="wr-grid' + (cols.indexOf('wr-tl') < 0 ? ' bd-empty' : nW && nEmp === stages.length - 1 ? ' bd-lone' : '') + '"><div><h4 class="wr-h">🚨 급한 자리와 추천 후보 <small>보이는 능력치로 계산</small></h4><div class="wr-needs">' + (needs || '<p class="wr-dim">스쿼드 정보가 더 필요해요.</p>') + '</div></div>')
      + '<div class="wr-bd"><h4 class="wr-h">📋 영입 보드 진행 <small>스카우팅 · 영입 보드와 같은 목록</small></h4><p class="wr-cnt">' + cnt.join('') + '<button type="button" class="ghost sm" data-nav="scout@board">영입 보드 →</button></p>' + (cols ? '<div class="wr-cols n' + cols.split('class="wr-col ').length + (nW && nEmp === stages.length - 1 ? ' lone' : '') + '">' + cols + '</div>' : '<p class="wr-dim">보드가 비어 있어요 · 스카우팅에서 후보를 담으면 단계별로 여기에 보여요</p>') + '</div></div>'
      + (function () { try { if (!Y.mods.ai || !Y.mods.ai.warroom) return ''; // v5.18: the AI's war-room memo
          var NX = slots.slice().sort(function (a, b) { return (a.score || 0) - (b.score || 0); }).slice(0, 4).map(function (sl) { var top = []; try { top = Y.scRank(d, sl, 'now').filter(function (r) { return !r.pl.mine; }).slice(0, 2).map(function (r) { var v = midValue(r.pl); return r.pl.name + ' (' + (r.pl.raw.age || '?') + '세' + (v ? ', 몸값 약 ' + M(v) : '') + ', ' + (Y.scGrade ? Y.scGrade(r.ev.total) + ' 등급' : '점수 ' + Math.round(r.ev.total)) + ')'; }); } catch (e) { top = []; } return { pos: Y.SC_GKO[sl.group] || sl.k, lv: sl.lv === 'bad' ? '가장 급함' : sl.lv === 'mid' ? '보강하면 좋음' : '괜찮음', top: top }; });
          var BD = Object.keys(board).filter(function (k) { return board[k].st !== 'drop'; }).slice(0, 12).map(function (k) { var b = board[k], st = Y.SC_STAGES.filter(function (s) { return s[0] === b.st; })[0], v = midValue(by[k]); return b.name + ' · ' + (st ? st[1] : b.st) + (v ? ' · 몸값 약 ' + M(v) : ''); });
          return Y.mods.ai.warroom(d, { L: L, needs: NX, board: BD }); } catch (e) { return ''; } })()
      + '<p class="wr-note">예산과 주급은 게임 화면 값이에요. 협상 단계는 영입 보드에서 ◀ ▶로 옮기면 여기에도 바로 반영돼요. 후보를 누르면 스카우트 리포트가 열려요.</p></div>';
  }
  // 우리 거래 may already be expanded when this lazy module finishes loading.
  var feeSeen = false, feeKey = 'yagobi.feeread.seen', market = document.getElementById('view-market');
  try { feeSeen = localStorage.getItem(feeKey) === '1'; } catch (e) { }
  function mayRead(auto) {
    var s = Y.state, m = s.data && s.data.market;
    return s.view === 'market' && m && (m.arrivals || []).some(function (x) { return x && x.player; })
      && !document.getElementById('wr-fees') && (!auto || (!feeSeen && market.querySelector('[data-mkf="deals"][open]')
        && !document.querySelector('dialog[open]') && !(Y.popBusy && Y.popBusy())));
  }
  function readFees(auto) {
    if (!mayRead(auto)) return;
    Y.esCss('wr-fee-css', 'v6-feeread.css');
    Y.loadMod('feeread', function () {
      if (!mayRead(auto) || !Y.mods.feeread.open(Y.state.data, !feeSeen)) return;
      feeSeen = true;
      try { localStorage.setItem(feeKey, '1'); } catch (e) { }
    });
  }
  function feeLink(mk) {
    if (!market || !(mk.arrivals || []).some(function (t) { return t && t.player; })) return '';
    if (!feeSeen) queueMicrotask(function () { readFees(true); });
    return '<button type="button" class="ghost" style="font-size:13px" data-wr-fees>이적료 읽기</button>';
  }
  if (market) {
    market.addEventListener('toggle', function (e) {
      if (!feeSeen && e.target.open && e.target.matches('[data-mkf="deals"]')) readFees(true);
    }, true);
    market.addEventListener('click', function (e) { if (e.target.closest('[data-wr-fees]')) readFees(false); });
  }
  // offers-v1: bids and loan offers for our players that FM is waiting on (read from FM's inbox; answered in FM).
  function offersHtml(d) {
    var L = []; try { L = Y.offersOf ? Y.offersOf(d) : []; } catch (e) { L = []; } if (!L.length) return '';
    var ln = Y.lastName || function (n) { return n; };
    return '<div class="wr-of"><h4 class="wr-h">📨 들어온 제안 <small>' + L.length + '건 · FM이 답을 기다려요 · 답은 FM에서</small></h4><div class="wr-ofl">' + L.slice(-4).reverse().map(function (o) {
      return '<div class="wr-ofr"><div><b>' + esc(o.team || '다른 구단') + '</b> <span>→ ' + esc(ln(o.p)) + ' ' + (o.loan ? '임대' : '이적') + (o.amt ? ' · <strong>' + esc(o.amt) + '</strong>' : '') + (o.val ? ' <i>(가치 ' + esc(o.val) + ')</i>' : '') + '</span>'
        + '<small>' + esc([o.dl ? '⏰ ' + o.dl : '', o.rec ? 'FM 추천: ' + o.rec : ''].filter(Boolean).join(' · ')) + '</small></div><button type="button" data-wrof="fm">FM에서 답하기</button><button type="button" data-wrof="ib">편지 보기</button></div>';
    }).join('') + '</div>' + ((Y.held && Y.held('offer-guide')) ? '' : '<p class="wr-note">답하는 법: FM 받은 편지함에서 그 편지를 열고 수락 · 거절 · 조건 수정 중 하나를 골라요.' + (L.some(function (o) { return o.loan; }) ? ' 임대 제의는 주급 부담 %와 의무 이적 조건(경기 수 · 금액)을 먼저 보세요.' : '') + '</p>') + '</div>';
  }
  document.addEventListener('click', function (e) { var o = e.target.closest && e.target.closest('[data-wrof]'); if (!o) return; try { if (o.getAttribute('data-wrof') === 'fm') { if (Y.fmFront) Y.fmFront(); else if (window.chrome && window.chrome.webview) window.chrome.webview.postMessage('pop:fm'); } else Y.go('inbox'); } catch (er) { } });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-wrp]'); if (b) { try { Y.scOpen(b.getAttribute('data-wrp')); } catch (er) { } } });
  Y.mods.warroom = { html: html, midValue: midValue, displayRate: displayRate, displayMoney: displayMoney };
})();
