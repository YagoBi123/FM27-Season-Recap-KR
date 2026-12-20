// Scouting display code only. The entry point still owns the shared player model.
(function (Y) {
  'use strict';
  if (!Y || Y.mods.scoutplan) return;
  const { DK_KO, SC_FORM_LIST, SC_GKO, SC_ROLES, SC_SRC, cleanName, clubLogo, esc, lastName, loadMod, md,
      modPiece, needLine, scBestRole, scBlocked, scFace, scFree, scGrade, scGradeHtml,
      scGradeVs, scMoneyText, scNoSale, scPick, scRank, scRoleFit, scShownOrder, scSlotName, scStore,
      scSub, scTop5, scWorldF, state, urgCount, urgList, yic, ymd } = Y;
  function create({ SC_FUT_AGE, SC_PURPOSE, SC_UP, capaSeg, formLabel, lgBonus, matchOnNow, moneyShown, renderScout,
      scAddBtn, scAnsBar, scBoardAge, scBoardOver, scBudget, scChgHtml, scChip, scFitPair, scFormOf,
      scFutAge, scFutLow, scGradeText, scLabCur, scLabX, scLayout, scLeave, scLoanIn, scNewIn, scOld,
      scOver, scRolesFor, scWageOver, scWageText, scWhy }) {
    const api = { today:scTodayRoom, rank:scRankTab, empty:scEmptyHtml };
    Y.mods.scoutplan.pages = api;
    return api;

    function scGradeEst(row, purpose) { var v = scPick(row, purpose), e = row.ev; if (e.estLo == null) return scGradeHtml(v); var a = scGrade(e.estLo), b = scGrade(e.estHi), g = scGrade(v) || 'E';
      var tip = 'FM이 능력치를 범위로만 보여 줘서 등급도 추정이에요 (' + a + (a !== b ? ' ~ ' + b : '') + ') · 스카우트를 더 보내면 좁아져요';
      return '<b class="scg scg-' + g.charAt(0) + (a !== b ? ' est' : '') + '" title="' + esc(tip) + '">' + scGradeText(row, purpose) + '</b><em class="sc-est" title="' + esc(tip) + '">추정</em>'; }

    function scChips(d, pl, ev, max) {
      var out = [], over = scOver(d, pl);
      // sc-wage-v1 (블랙번 6/17: Targett 주급 5,900만 '예산 안' while the wage budget was already over): the fee and the wage are
      // two budgets; '예산 안' only when both fit, and a wage that does not fit says so
      var wOver = scWageOver(d, pl);   // sc-wage-unit-v1 (블랙번 7/28 ㉛ '주급 예산 3449원 넘음'): both sides are raw → moneyRaw (×rate)
      if (pl.moved) out.push(['w', '✈️ 방금 ' + esc(pl.moved.to || pl.raw.club || '') + ' 이적', (pl.moved.from ? esc(pl.moved.from) + '에서 ' : '') + ymd(pl.moved.at) + '쯤 옮긴 선수예요' + (pl.moved.to ? ' (FM 소식)' : '') + '. 이번 이적시장엔 데려오기 어려워서 추천에서 뺐어요']);   // sc-moved-v1 · sc-gone-v1
      if (!pl.mine && scBoardOver(d, pl)) out.push(['r', '⚠ 보드 목표: ' + scBoardAge(d) + '세 이상 영입 금지', 'FM 이사회가 정한 영입 조건이에요. 사면 보드 신뢰가 떨어질 수 있어요.']);   // board-age-v1
      if (pl.agreed) out.push(['g', '🤝 합의됨' + (pl.agreed.due ? ' · ' + md(pl.agreed.due) + ' 합류 예정' : ''), 'FM에서 계약에 합의한 선수예요. 다른 후보와 비교할 필요가 없어요']);   // pend-in-v1
      if (ev && ev.loanWhy) out.push(['g', '✈️ 임대 후보', ev.loanWhy]);   // loan-in-v1: a loan has no fee, so no fee-budget chip
      else if (over) out.push(['r', '이적료 예산 ' + esc(moneyShown(d, over)) + ' 넘음']); else if (pl.value != null && scBudget(d) != null && !wOver) out.push(['g', '예산 안']); else if (pl.value != null && scBudget(d) != null) out.push(['g', '이적료 예산 안']);
      if (scFree(pl)) out.push(['g', '🆓 자유계약', '소속 팀이 없어요 · 이적료 없이 주급·계약금만 맞추면 돼요']);
      if (scNoSale(pl)) out.push(['r', '🚫 매각 불가', '소속 팀이 팔지 않는다고 FM에 나와요']);
      if (wOver && wOver !== 'full') out.push(['r', '주급 예산 ' + esc(Y.xb.moneyRaw(d, wOver)) + '/주 넘음', '주급 ' + scWageText(pl) + ' · FM 재정에서 주급 예산을 확인하세요']);
      if (pl.raw.inj || pl.raw.injured) out.push(['r', yic('inj', '🩹', '부상') + ' 부상' + (pl.raw.injText ? ' · ' + esc(pl.raw.injText) : '') + (pl.raw.injDays > 0 ? ' · 약 ' + pl.raw.injDays + '일' : '')]);   // sc-inj-v1
      if (pl.old && pl.months != null && pl.months <= 12) out.push(['w', '📼 계약 다시 확인', (pl.old !== '?' ? ymd(pl.old) + '에 FM 목록에서 본 계약이에요' : '예전에 본 계약이에요') + ' · 그새 다른 팀과 계약했을 수 있어요']);   // sc-stale-v1
      else if (pl.months != null && pl.months <= 12) out.push(['w', pl.months <= 6 ? '⏳ 계약 ' + Math.max(0, pl.months) + '개월 · 사전 계약' : '⏳ 계약 ' + pl.months + '개월']);
      if (pl.age && pl.age >= 33) out.push(['w', pl.age + '세 · 단기용', '길게 보면 다른 선수가 필요해요']);
      if (pl.age && pl.age <= 21 && pl.attrs) { var sp = Math.max(pl.attrs.Pace || 0, pl.attrs.Acceleration || 0); out.push(['y', '🌱 ' + pl.age + '세' + (sp >= 14 ? ' · 주력 ' + sp : ''), '21세까지는 주력 · 가속도가 성장의 열쇠예요']); }
      if (ev && ev.xhChip) out.unshift(ev.xhChip);   // xai X4 · same priority and +N fold as the other judgements
      var gem0 = ev && ev.under && (ev.flags || []).filter(function (f) { return f[0] === 'gem'; })[0];   // dbuy-gem-v1: one chip — 💎 숨은 보석's reason goes inside 🔍 저평가
      if (ev && ev.dvc) out.unshift(ev.dvc); if (ev && ev.under) out.splice(ev.dvc ? 1 : 0, 0, ['g', '🔍 저평가', (gem0 ? gem0[2] + ' · ' : '') + ev.under]);   // dbuy-v1 💷 가성비 순위 · 🔍 저평가 (reasons in the tooltip)
      (ev && ev.flags || []).forEach(function (f) { if (f[0] === 'near') out.push(['', f[1], f[2]]); if (f[0] === 'side') out.push([/괜찮/.test(f[1]) ? '' : 'w', '↔ ' + f[1], f[2]]); if (f[0] === 'gem' && !gem0) out.push(['g', '💎 ' + f[1], f[2]]); });
      if (!pl.attrs && !ev.wb) out.push(['', '👀 스카우트 전', '능력치를 아직 못 봤어요. 스카우트를 보내면 점수가 정확해지고 몸값 범위도 좁아져요']);
      (SC_SRC || []).forEach(function (s) { if (pl.src && pl.src[s[0]] && s[0] !== 'mem') out.push([s[0] === 'focus' ? 'b' : '', s[1] + ' ' + s[2]]); });
      // sc-chip3-v1 (S4 칩 3개까지): what stops a deal first (red: 예산 넘음 · 매각 불가 · 부상 …), then money (💷 · 예산 안 · 🆓), then the
      // judgement; the rest folds into '+N' (names in its tooltip). One meaning = one chip (💎 inside 🔍, 💷 순위 next to 예산 안).
      var rk = function (c) { var t = c[1] || ''; return c[0] === 'r' || /^✈️/.test(t) ? 0 : /^🤝/.test(t) ? 1 : /^💷|예산 안|^🆓/.test(t) ? 2 : (SC_SRC || []).some(function (s) { return t.indexOf(s[1] + ' ') === 0; }) ? 4 : 3; };
      out = out.map(function (c, i) { return [rk(c), i, c]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
      var dv = out.filter(function (c) { return /^💷/.test(c[1]); })[0], bud = out.filter(function (c) { return /^(이적료 )?예산 안$/.test(c[1]); })[0];
      if (dv && bud) { dv = [dv[0], dv[1] + ' · ' + bud[1], dv[2]]; out = out.map(function (c) { return c[1] === dv[1].split(' · ' + bud[1])[0] ? dv : c; }).filter(function (c) { return c !== bud; }); }
      var cap = Math.min(max || 3, ev && ev.xhChip ? 4 : 3); if (out.length > cap) { var rest = out.slice(cap); out = out.slice(0, cap).concat([['', '+' + rest.length, rest.map(function (c) { return String(c[1]).replace(/<[^>]+>/g, ''); }).join(' · ')]]); }
      return out.map(scChip).join('');
    }

    function scRow(d, row, i, dim, purpose) {
      var pl = row.pl, ev = row.ev, why = scWhy(d, row), fit = ev.fit != null ? Math.round((purpose || 'now') === 'now' ? ev.total : ev.fit) : null, cur = fit != null && row.up != null ? fit - row.up : null, gv = scGradeVs(row.up, cur); if (gv && ev.upIn) { gv.t = '≈ 범위 안'; gv.tip = 'FM 범위로 보면 지금 주전보다 ' + ev.upIn[0] + ' ~ ' + ev.upIn[1] + '점 · 확실히 낫다고 말할 수 없어요'; }
      return '<div class="sc-r2' + (dim ? ' dim' : '') + '" data-scp="' + esc(pl.key) + '"><b class="no">' + (dim ? '–' : i + 1) + '</b>' + scFace(pl, 'face')
        + '<div class="who"><b class="sc-nmb"><span class="sc-nm">' + esc(pl.name) + '</span><button type="button" class="sc-ai" data-scai="' + esc(pl.key) + '"' + (ev.role ? ' data-scrole="' + esc(ev.role) + '"' : '') + ' title="능력치 보기 (마우스 올리기 · 누르면 고정)" aria-label="능력치 보기">ⓘ</button>' + (pl.clubId != null ? clubLogo(pl.clubId) : '') + '</b><button type="button" class="cmp-add" data-cmpadd="' + esc(pl.key) + '" title="⚖️ 비교에 담기" aria-label="비교에 담기">⚖️</button>' + scAddBtn(pl.key) + '<small>' + scSub(pl) + '</small></div>'
        + '<div class="fit" title="' + ((purpose || 'now') === 'now' ? '막대 = 점수 (전술 맞춤 + FM 몸값 · 30세 넘으면 해마다 −2 · 수비 자리에 옆 포지션 선수면 −10) · 흰 줄 = 지금 주전' : '막대 = 전술 맞춤 · 흰 줄 = 지금 주전') + '">' + (fit != null ? '<i class="bar"><u style="width:' + fit + '%"></u>' + (cur != null ? '<s style="left:' + Math.max(0, Math.min(100, cur)) + '%"></s>' : '') + '</i><span class="gd">' + scGradeEst(row, purpose || 'now') + (gv ? '<em class="' + gv.cls + '" title="' + esc(gv.tip) + '">' + esc(gv.t) + '</em>' : '') + '</span>' : (ev.total != null && purpose !== 'future' ? '<span class="gd">' + scGradeHtml(scPick(row, purpose || 'now')) + '<em class="na" title="능력치를 아직 못 봐서 성적 · 몸값으로만 매긴 등급이에요 · FM에서 스카우트를 보내고 영입 명단에 넣어 두면 야고비가 다음에 읽을 때 보이는 능력치로 다시 매겨요">성적만</em></span>' : '<span class="na">능력치 미확인</span>')) + '</div>'
        + '<div class="mo">' + esc(scMoneyText(pl)).split(' ~ ').map(function (s) { return s.replace(/ /g, '&nbsp;'); }).join(' ~ ') + '<small>' + (pl.raw.wageText || pl.wageOdd ? '주급 ' + esc(scWageText(pl)) : '') + '</small></div>'
        + '<div class="chips">' + scChips(d, pl, ev, 5) + '</div>' + (why ? '<p class="why">' + esc(why) + '</p>' : '') + '</div>';
    }

    function lgBase(d) {
      var T = (d.table || []).filter(function (t) { return t && t.team && +t.played > 0; }), me = T.filter(function (t) { return t.mine; })[0];
      if (T.length < 6 || !me || +me.played < 2) return null;
      var air = {}; ((d.stats && d.stats.teams) || []).forEach(function (b) { if (String(b.type) === '35') (b.rows || []).forEach(function (r) { if (r && r.value != null && !isNaN(+r.value)) air[r.team] = +r.value; }); });
      var mk = function (id, lab, fn, hiGood, dec, unit, gap, part) {
        var V = T.map(function (t) { var v = fn(t); return v == null || isNaN(v) ? null : v; }).filter(function (v) { return v != null; }), mv = fn(me);
        if (V.length < 6 || mv == null || isNaN(mv)) return null;
        var avg = V.reduce(function (a, b) { return a + b; }, 0) / V.length, rk = V.filter(function (v) { return hiGood ? v > mv + 1e-9 : v < mv - 1e-9; }).length + 1;
        var worse = hiGood ? avg - mv : mv - avg, bad = worse >= gap && rk > V.length * part;
        return { id: id, lab: lab, v: mv, avg: avg, rk: rk, n: V.length, lo: Math.min.apply(null, V), hi: Math.max.apply(null, V), hiGood: hiGood, dec: dec, unit: unit || '', worse: worse, bad: bad, good: -worse >= gap };
      };
      var R = [mk('def', '경기당 실점', function (t) { return (+t.ga || 0) / t.played; }, false, 2, '', 0.2, 0.5),
        mk('air', '공중볼(헤더) 승률', function (t) { return air[t.team]; }, true, 0, '%', 4, 0.66),
        mk('att', '경기당 득점', function (t) { return (+t.gf || 0) / t.played; }, true, 2, '', 0.2, 0.5)].filter(Boolean);
      if (!R.length) return null;
      var F = R.filter(function (r) { return r.bad; }).map(function (r) { return r.id; });
      return { R: R, F: F, n: +me.played };
    }

    function lgBaseHtml(d, B) {
      if (!B) return '';
      var fmt = function (r, v) { return v.toFixed(r.dec) + r.unit; };
      var row = function (r) {
        var sp = (r.hi - r.lo) || 1, X = function (v) { var x = (v - r.lo) / sp; return Math.round(4 + (r.hiGood ? x : 1 - x) * 92); }, cls = r.bad ? 'bad' : r.good ? 'good' : '';
        return '<div class="lgb-r ' + cls + '" title="' + esc(r.lab + ' · 우리 ' + fmt(r, r.v) + ' · 리그 평균 ' + fmt(r, r.avg) + ' · ' + r.n + '팀 중 ' + r.rk + '위 · 오른쪽일수록 좋아요') + '"><span class="l">' + esc(r.lab) + '</span><i class="bar"><em style="left:' + Math.min(X(r.avg), X(r.v)) + '%;width:' + Math.abs(X(r.v) - X(r.avg)) + '%"></em><u style="left:' + X(r.avg) + '%"></u><b style="left:' + X(r.v) + '%"></b></i><span class="v"><b>' + fmt(r, r.v) + '</b> <small>평균 ' + fmt(r, r.avg) + ' · ' + r.rk + '위</small></span></div>';
      };
      var nm = { def: '실점 줄이는 영입', air: '공중볼 강한 선수', att: '골 넣을 선수' }, gk = { def: '골키퍼 · 센터백 · 풀백 · 수비형 미드', air: '센터백 · 스트라이커', att: '스트라이커 · 윙어 · 공격형 미드' };
      var dR = B.R.filter(function (r) { return r.id === 'def'; })[0], say = B.F.length
        ? '<b>' + nm[B.F[0]] + ' 먼저</b> (' + gk[B.F[0]] + ')' + (B.F[1] ? ' · 그다음 ' + nm[B.F[1]] : '') + (B.F[0] !== 'def' && dR && dR.good ? ' · 실점은 리그 평균보다 적어서 수비는 급하지 않아요' : '')
        : '리그 평균보다 크게 뒤지는 곳이 없어요 · 아래 순서는 전술 적합도 그대로예요';
      return '<div class="lgb"><div class="lgb-h"><b>리그 평균과 비교</b><small>' + esc(d.division || '리그') + ' ' + B.R[0].n + '팀 · 우리 ' + B.n + '경기 · <i class="u"></i>리그 평균 <i class="m"></i>우리 · 오른쪽일수록 좋아요</small></div><div class="lgb-rows">' + B.R.map(row).join('') + '</div><p class="lgb-say">' + say + '</p></div>';
    }

    function scAnswers(d, M, slots, purpose, cache) {
      var LX = scLabX(d), S = state.scS || scStore(d), mineBy = {}, starting = {}, loan = scLoanIn(d), buys = [], own = null, keep = null;
      M.mine.forEach(function (x) { mineBy[x.name] = x; });
      slots.forEach(function (s) { s.st.forEach(function (p) { starting[cleanName(p.name || '')] = 1; }); });
      slots.forEach(function (s) {
        var st = s.st.map(function (p) { return mineBy[cleanName(p.name || '')]; }).filter(Boolean), rk = S.roles[s.k] || (st[0] && st[0].attrs ? (scBestRole(st[0], s.group) || {}).key : null);
        var fitOf = function (x) { var f = LX ? LX.fit(s.k, x) : rk ? scRoleFit(x, rk) : null; if (f && !LX && x.groups.indexOf(s.group) < 0) f = { fit: f.fit - 14, cov: f.cov }; return f && (f.cov == null || f.cov >= 0.4) ? f.fit : null; };
        var weak = null; st.forEach(function (x) { var f = fitOf(x); if (f != null && (!weak || f < weak.f)) weak = { x: x, f: f }; });
        if (!weak && !s.st.length) M.mine.forEach(function (x) { if (!x.attrs || (x.raw && x.raw.injured) || x.groups.indexOf(s.group) < 0) return; var f = fitOf(x); if (f != null && (!weak || f > weak.f)) weak = { x: x, f: f }; });
        if (!weak && s.st.length) return;
        var all = cache[s.k] || (cache[s.k] = scRank(d, s, purpose)), ok = all.filter(function (r) { return !scOld(r.pl) && !scOver(d, r.pl) && !scBlocked(r.pl) && !scBoardOver(d, r.pl) && r.ev.fit != null && !r.pl.agreed && !r.pl.moved; }).sort(function (a, b) { return b.ev.fit - a.ev.fit; }), top = ok[0];
        if (!weak) { if (top) buys.push({ s: s, r: top, vs: { x: { name: '' }, f: 0 }, gain: 99, empty: true }); return; }
        if (top && top.ev.fit - weak.f >= SC_UP) buys.push({ s: s, r: top, vs: weak, gain: top.ev.fit - weak.f });
        M.mine.forEach(function (x) { if (starting[x.name] || x.raw.injured || !x.attrs) return; var f = fitOf(x); if (f != null && f - weak.f >= 3 && (!own || f - weak.f > own.gain)) own = { s: s, x: x, f: f, vs: weak, gain: f - weak.f }; });
        if (s.lv !== 'good' && (!top || top.ev.fit - weak.f < SC_UP) && (!keep || weak.f < keep.vs.f)) keep = { s: s, vs: weak, old: all.filter(function (r) { return scOld(r.pl) && r.ev.fit != null && r.ev.fit > weak.f; })[0], blind: M.list.filter(function (x) { return !x.attrs && x.groups.indexOf(s.group) >= 0; }).slice(0, 2) };
      });
      var LB = null; try { LB = lgBase(d); } catch (e) { LB = null; }   // lg-base-v1: spots where the league comparison hurts go first
      buys.sort(function (a, b) { return lgBonus(LB, b.s.group) - lgBonus(LB, a.s.group) || b.gain - a.gain; });   // '먼저' means first: the spots the league comparison names lead, then the biggest gain
      var seen = {}; buys = buys.filter(function (b) { if (seen[b.r.pl.key]) return false; seen[b.r.pl.key] = 1; return true; });
      // One answer per spot: buying wins only when it is clearly (3+) better than our own player there.
      if (own) { if (buys.some(function (b) { return b.s.k === own.s.k && b.gain >= own.gain + 3; })) own = null; else buys = buys.filter(function (b) { return b.s.k !== own.s.k; }); }
      if (keep && (buys.some(function (b) { return b.s.k === keep.s.k; }) || (own && own.s.k === keep.s.k))) keep = null;
      var lt = function (x) { return esc(lastName(x.name)); }, cards = [], lvTxt = function (x) { var L = scLeave(d, x); return L ? ' ' + lt(x) + '는 계약이 ' + (L.days ? 'D-' + L.days + '에' : '오늘') + ' 끝나요' + (L.no ? ' (FM: 재계약 거부)' : L.cw ? ' (FM: 재계약 생각 없음)' : '') + '.' : ''; };   // sc-leave-v1
      var buy = function (b) {
        var pl = b.r.pl, w = scWhy(d, Object.assign({}, b.r, { vs: null }));
        var p = b.empty ? '이 자리에 뛸 주전이 없어요.' : '지금 주전보다 이 전술에 더 맞아요.'
          + (scNewIn(d)[b.vs.x.name] ? ' ' + lt(b.vs.x) + '는 최근 합류했어요.' : '')
          + (loan[b.vs.x.name] ? ' ' + lt(b.vs.x) + '는 임대 선수예요.' : '') + lvTxt(b.vs.x);
        return { lv: 'bad', k: b.s.k, slot: scSlotName(d, b.s.k), h: lt(pl) + ' 영입 검토', p: p + (w ? ' ' + esc(w) : ''),
          fit: scFitPair(pl, b.r.ev.fit, b.empty ? null : b.vs), chips: scChips(d, pl, b.r.ev, 3), scp: pl.key };
      };
      if (buys[0]) cards.push(buy(buys[0]));
      if (own) cards.push({ lv: 'info', k: own.s.k, slot: scSlotName(d, own.s.k), h: '사지 말고 ' + lt(own.x), p: '선수단 안에 더 맞는 선수가 있어요.' + (own.x.groups.indexOf(own.s.group) < 0 ? ' 원래 ' + esc(SC_GKO[own.x.groups[0]] || '다른 자리') + '라 FM에서 익숙도를 확인하세요.' : ''), fit: scFitPair(own.x, own.f, own.vs), chips: scChip(['bl', '🏠 선수단 안에서 해결']) + scChip(['', '돈 0원']), scp: own.x.key });
      if (buys[1]) cards.push(buy(buys[1]));
      var kL = keep && scLeave(d, keep.vs.x);
      if (keep && cards.length < 3) cards.push({ lv: kL ? 'bad' : 'warn', k: keep.s.k, slot: scSlotName(d, keep.s.k), h: kL ? lt(keep.vs.x) + ' 계약 ' + (kL.days ? 'D-' + kL.days : '오늘 끝') + ' · 대체 찾기' : lt(keep.vs.x) + ' 유지 · 스카우트 더', p: (kL ? lvTxt(keep.vs.x).trim() + ' ' : '') + (keep.old ? lt(keep.old.pl) + '(' + scGrade(keep.old.ev.fit) + ')는 ' + keep.old.pl.age + '세라 단기용이에요. ' : '') + '지금보다 확실히 나은 후보가 아직 없어요.' + (keep.blind.length ? ' ' + keep.blind.map(lt).join(' · ') + '에게 스카우트를 보내 보세요.' : ' FM 선수 검색으로 이 자리를 더 찾아보세요.'), sc: scGrade(keep.vs.f), dl: kL ? '만료' : '유지', chips: keep.blind.length ? scChip(['w', '🔭 스카우트 보낼 ' + keep.blind.length + '명']) : '' });
      if (LB && LB.F.length) cards.forEach(function (c) { var sl = slots.filter(function (x) { return x.k === c.k; })[0]; if (sl && c.lv === 'bad' && lgBonus(LB, sl.group)) c.chips = '<em class="sc-ch b lgb-ch" title="리그 평균과 비교해서 먼저 볼 자리예요">리그 평균 기준 먼저</em>' + (c.chips || ''); });
      if (!cards.length) { var uw = urgList(slots); if (!uw.length) return '<div class="sc-ans0">✅ 급한 자리는 없어요. 지금은 <b>미래 유망주</b> 기준으로 지켜보면 좋아요.</div>';
        var upN = {}, upT = 0; uw.forEach(function (s) { var n = (cache[s.k] || (cache[s.k] = scRank(d, s, purpose))).filter(function (r) { return r.up != null && r.up >= SC_UP && !scOver(d, r.pl) && !scBlocked(r.pl) && !scOld(r.pl); }).length; if (n) { upN[s.k] = n; upT += n; } });
        var g0 = (uw.filter(function (s) { return !upN[s.k]; })[0] || uw[0]).group;
        return '<div class="sc-ans0 warn">🚨 보강이 필요한 자리 ' + uw.slice(0, 4).map(function (s) { return '<button type="button" class="dk-tag ' + (s.lv === 'bad' ? 'bad' : 'warn') + '" data-scslot="' + s.k + '"' + (upN[s.k] ? ' title="주전보다 나은 후보 ' + upN[s.k] + '명"' : '') + '>' + scSlotName(d, s.k) + (upN[s.k] ? ' ▲' + upN[s.k] : '') + '</button>'; }).join('') + (uw.length > 4 ? '<small>+' + (uw.length - 4) + '</small>' : '')
          + (upT ? ' · ▲ 자리엔 주전보다 나은 후보가 있어요. 자리를 누르면 자리별 추천에서 비교해요.' : ' · 지금 후보 중엔 주전보다 확실히 나은 선수가 아직 없어요.') + '<button type="button" class="ghost sm" data-scfind="' + esc(g0) + '">🔎 찾기에서 더 모으기 →</button></div>'; }
      return '<div class="sc-ansg">' + cards.slice(0, 3).map(function (c, i) {
        return '<button type="button" class="sc-ans ' + c.lv + '" data-scslot="' + c.k + '"><i class="n">' + (i + 1) + '</i><span class="b"><small>' + c.slot + '</small><b>' + c.h + '</b>' + (c.fit || '') + '<span class="p">' + c.p + '</span><span class="chips">' + c.chips + '</span></span>'
          + (c.fit ? '' : '<span class="sc"><b class="scg scg-' + String(c.sc).charAt(0) + '">' + c.sc + '</b><em>' + c.dl + '</em></span>') + '</button>';
      }).join('') + '</div>';
    }

    // One candidate per spot and nobody twice: the best pairs are handed out first, so a winger who tops both
    // flanks takes the side that scores higher and the other flank gets the next man.
    function scAssign(d, slots, purpose) {
      var pairs = [], used = {}, out = {};
      slots.forEach(function (s) { out[s.k] = []; scRank(d, s, purpose).filter(function (r) { return !scOld(r.pl) && (purpose === 'loan' || !scOver(d, r.pl)) && !scNoSale(r.pl) && !scBoardOver(d, r.pl) && !r.pl.agreed && !r.pl.moved; }).slice(0, 14).forEach(function (r) { pairs.push({ k: s.k, n: s.n, r: r }); }); });
      pairs.sort(function (a, b) { return scPick(b.r, purpose) - scPick(a.r, purpose); });
      pairs.forEach(function (p) { if (used[p.r.pl.key] || out[p.k].length >= p.n) return; used[p.r.pl.key] = 1; out[p.k].push(p.r); });
      return out;
    }

    function scPitch(d, slots, sel, purpose) {
      var pick = scAssign(d, slots, purpose), html = '', LX = scLabX(d); state.scPick = pick;
      scLayout(slots).forEach(function (o) {
        var s = o.s, best = pick[s.k][o.i], st = s.st[o.i] ? lastName(s.st[o.i].name) : '주전 없음';
        html += '<button type="button" class="sc-slot ' + s.lv + (sel === s.k ? ' on' : '') + (o.w <= 19 ? ' tight4' : o.w <= 23 ? ' tight' : '') + '" data-scslot="' + s.k + '" style="left:' + o.x + '%;top:' + o.y.toFixed(1) + '%" title="' + esc((best ? best.pl.name + ' ' + scGrade(scPick(best, purpose)) + ' 등급' + (best.ev.fit == null ? ' (성적만 · 스카우트 보내고 영입 명단에 넣으면 능력치로 다시 매겨요)' : '') + ' · ' : '') + '지금 주전 ' + st) + '">' + (LX && LX.ab(s.k, o.i) ? '<i class="sx-labi">' + esc(LX.ab(s.k, o.i)) + '</i>' : '<i>' + s.k + '</i>')
          + (best ? (purpose === 'future' && best.ev.fit == null ? '<em class="scg-E" title="성적만 · 스카우트 보내고 영입 명단에 넣으면 능력치로 다시 매겨요">?</em>' : '<em class="scg-' + scGrade(scPick(best, purpose)).charAt(0) + '"' + (best.pl.attrR ? ' title="추정 (FM 범위)"' : '') + '>' + (best.pl.attrR ? '≈' : '') + scGrade(scPick(best, purpose)) + '</em>') + scFace(best.pl, 'face') + '<b>' + esc(lastName(best.pl.name)) + '</b>' : '<span class="sc-none">후보 없음</span>') + '<small>' + esc(st) + '</small></button>';
      });
      return '<div class="sc-pitch">' + html + '</div>';
    }

    function scFunnel(d, M, S, sel, purpose, cache, wN, FO, LC) {
      var rows = sel ? (cache[sel.k] || (cache[sel.k] = scRank(d, sel, purpose))) : [], seen = M.list.filter(function (x) { return x.attrs; }).length, lst = M.list.filter(function (x) { return x.src && x.src.list; }).length;
      var better = rows.filter(function (r) { return r.up != null && r.up >= SC_UP && !scOver(d, r.pl); }).length, B = S.board || {}, talk = 0, act = 0; Object.keys(B).forEach(function (k) { var st = B[k] && B[k].st; if (st === 'talk') talk++; if (st && st !== 'done' && st !== 'drop') act++; });
      var lb = null; try { lb = lgBase(d); } catch (e) { }
      var tipT = 'FM의 영입 명단 · 선수 검색 · 스카우트 보고(' + (M.list.length - wN) + '명)' + (wN ? '와 🌍 전체 선수(' + wN + '명)' : '') + '를 읽어서, ' + (FO === 'lab' && LC ? '전술 연구실의 지금 전술' : '지금 포메이션') + ' 자리마다 누가 더 잘 맞는지 줄 세웠어요. 야고비는 읽기만 하고 FM을 바꾸지 않아요.';
      var st = function (n, l, t, a, cls) { return '<' + (a ? 'button type="button" ' + a : 'span') + ' class="scf-s' + (cls ? ' ' + cls : '') + '" title="' + esc(t) + '"><b>' + n + '</b>' + l + '</' + (a ? 'button' : 'span') + '>'; }, ar = '<i class="scf-a">→</i>';
      return '<div class="scf">' + st(M.list.length, '후보', '야고비가 읽은 후보 전체 · 누르면 후보 전체 목록', 'data-sctab="pool"') + ar
        + st(rows.length, (sel ? esc(DK_KO[sel.k] || sel.k) : '이 자리') + ' 후보', '지금 고른 자리에 맞는 후보', null, 'on') + ar
        + st(better, '주전보다 나음', '지금 주전보다 확실히 나은(▲) 후보 · 이적료 예산 안')
        + '<i class="scf-a">·</i>' + st(seen, '능력치 봄', '후보 전체 중 스카우트를 보냈거나 FM이 능력치를 보여 주는 후보 · 나머지는 기록만으로 점수') + '<i class="scf-a">·</i>'   // Fable R-1: arrows only where the count narrows
        + st(lst, '영입 명단', 'FM 영입 명단(쇼트리스트)에 넣은 후보') + '<i class="scf-a">·</i>'
        + st(act, '보드' + (talk ? ' · 협상 ' + talk : ''), '📋 내 영입 보드에서 진행 중 · 누르면 보드', 'data-sctab="board"')
        + (lb && !lb.F.length ? '<span class="scf-q" title="리그 평균과 비교: 실점 · 공중볼 · 득점 모두 크게 뒤지지 않아요 · 차이가 크면 여기에 비교 카드가 나와요">📏 리그 평균과 큰 차이 없음</span>' : '')
        + '<span class="scf-i" title="' + esc(tipT) + '">ⓘ 어디서 읽나</span></div>';
    }

    // The home tab can help prepare a shortlist before the first scouting report.
    // Keep academy observations and internal options separate from registered targets.
    function scoutContext(d,slots,model) {
      const own=(Array.isArray(d.squad)?d.squad:[]).filter(p=>p&&p.name);
      const list=model?.list||[], youth=d.youth;
      const observed=(!youth?.club||youth.club===d.club)&&Array.isArray(youth?.scouts)?youth.scouts.filter(p=>p?.name):[];
      const options=list.length?list:observed.length?observed:own.filter(p=>p.age>0&&p.age<=21).sort((a,b)=>(b.minutes||0)-(a.minutes||0));
      const parts=[];
      const val=x=>x==null||x===''?'–':esc(String(x));
      function panel(title,go,link,head,rows){
        if (!rows.length)return;
        const line=(a,tag)=>'<tr>'+a.map(s=>'<'+tag+'>'+s+'</'+tag+'>').join('')+'</tr>';
        parts.push('<section class="card sc9"><div><strong>'+title+'</strong><button type="button" class="ghost sm" '+go+'>'+link+' ↗</button></div><div><table><thead>'+line(head,'th')+'</thead><tbody>'+rows.map(r=>line(r,'td')).join('')+'</tbody></table></div></section>');
      }
      const need=urgList(slots), posts=[...need,...slots.filter(s=>s.lv==='good')];
      panel(slots.summer?'다음 시즌 자리별 점검':'포지션별 보강 점검','data-nav="desk@check"','뎁스',['자리','점검','주전 기준','필요'],
        posts.map(s=>[val(DK_KO[s.k]||s.k),s.lv==='bad'?'<b>급함</b>':s.lv==='good'?'탄탄':'주의',
          (s.st||[]).map(p=>val(p.name)).join(' · ')||'–',val(s.n)]));
      const date=d.gameDate||'';
      const exp=own.filter(p=>/^\d{4}-\d\d-\d\d$/.test(p.contract)&&p.contract>=date).sort((a,b)=>a.contract.localeCompare(b.contract));
      const player=p=>'<button type="button" data-pid="'+esc(p.name)+'"'+(p.id!=null?' data-puid="'+val(p.id)+'"':'')+'>'+esc(p.name)+'</button>';
      panel('계약 만료가 가까운 순','data-nav="desk@alert"','계약',['선수','위치','만료일','나이','선발','골','도움'],
        exp.slice(0,9).map(p=>[player(p),val(p.pos),val(p.contract),val(p.age),val(p.starts),val(p.goals),val(p.assists)]));
      if (list.length||observed.length) {
        const first=options.slice(0,8), skills={Dribbling:'드리블',Pace:'주력',Crossing:'크로스',Passing:'패스',Finishing:'결정력',Tackling:'태클',Handling:'볼 처리',Technique:'개인기',Acceleration:'순간 속도'};
        const attr=(p,k)=>{const a=p.attrs||p.raw?.attrs,v=a?.[k];return v>=1&&v<=20&&!p.attrR?.[k]&&!p.raw?.arng?.[k]&&!p.arng?.[k]?val(v):'–'};
        const cols=Object.keys(skills).filter(k=>first.slice(0,2).some(p=>attr(p,k)!=='–')).slice(0,4);
        panel(list.length?(cols.length?'후보 명단 · 확인한 능력치':'영입 후보 명단'):'유소년 관찰 · 후보 명단과 별개',list.length?'data-sctab="pool"':'data-nav="youth"',list.length?'명단':'유스',
          ['선수','소속','위치','나이'],first.map(p=>[val(p.name),val(p.club),val(p.raw?.pos||p.pos||p.group||p.raw?.group||p.groups?.[0]),val(p.age)]));
        if(cols.length){
          const last=parts.pop();
          parts.push(last.replace('</table>','</table><table><thead><tr><th>능력치 / 20</th>'+first.slice(0,2).map(p=>'<th>'+val(p.name)+'</th>').join('')+'</tr></thead><tbody>'+cols.map(k=>'<tr><td>'+skills[k]+'</td>'+first.slice(0,2).map(p=>'<td>'+attr(p,k)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'));
        }
      } else panel('21세 이하 내부 자원','data-nav="squad@mins"','출전',['선수','위치','나이','경기','선발','출전분'],
        options.slice(0,9).map(p=>[player(p),val(p.pos),val(p.age),val(p.apps),val(p.starts),val(p.minutes)]));
      if(!parts.length)return '';
      if(!document.getElementById('sc9style')){
        const style=document.createElement('style');style.id='sc9style';
        style.textContent=`#view-scout .sc9-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));align-items:start;gap:12px;margin-top:12px}
#view-scout .sc9{margin:0;min-width:0;padding:14px 18px;overflow:hidden}
#view-scout .sc9>div:first-child{display:flex;gap:8px;align-items:center;justify-content:space-between}
#view-scout .sc9>div+div{overflow:auto}
#view-scout .sc9 table{width:auto;margin:8px auto 0;table-layout:auto;border-collapse:collapse;color:inherit}
#view-scout .sc9 :is(th,td){white-space:nowrap;text-align:right;color:inherit;font-size:clamp(13px,.76vw,17px);padding:clamp(4px,.62vh,9px) .47em;line-height:1.35;border:0;border-bottom:1px solid var(--line)}
#view-scout .sc9 :is(th,td):first-child{text-align:left}
#view-scout .sc9 td button{background:none;color:var(--acc);border:0;padding:0;font:inherit;cursor:pointer}
#view-scout .sc9 td button:hover{text-decoration:underline}
@media(max-height:1150px){#view-scout .sc9{padding:9px 12px}#view-scout .sc9 :is(th,td){padding-block:3px;font-size:14px;line-height:1.25}}`;
        document.head.append(style);
      }
      return '<div class="sc9-grid">'+parts.join('')+'</div>';
    }

    // v5.16.7: an empty shortlist is not an error: one clear guide instead of a pitch full of "후보 없음".
    function scEmptyHtml(d, slots, today) {
      const intro = !today ? '' : slots.summer ? needLine(d, slots, true) :
        '<button type="button" class="ghost sm n1-go" data-ndplan data-nav="nsp@plan">다음 시즌 기준 보기 →</button>';
      var need = urgList(slots);
      return intro + '<div class="card sc-empty"><div class="sce-ico">🔭</div><h2>영입 후보 명단이 비어 있어요</h2><p>FM <b>선수 검색</b>이나 <b>스카우트 보고</b>가 있으면 자리별로 정리해 드려요.</p>'
        + '<ol class="sce-steps"><li><b>1</b><span>FM <em>선수 검색</em>에서 포지션·나이·몸값으로 걸러 두거나, 선수를 <em>쇼트리스트에 추가</em>해요</span></li><li><b>2</b><span>야고비가 바로 읽어서 <em>자리별 추천 순위</em>를 만들어요</span></li><li><b>3</b><span>스카우트 리포트가 쌓일수록 <em>점수가 정확</em>해져요</span></li></ol>'
        + (need.length && (state.scTab || 'today') !== 'today' ? '<div class="sce-need"><small>먼저 찾아볼 자리 · 스쿼드 진단 기준 · ' + urgCount(need) + '</small><div>' + need.map(function (s) { return '<span class="' + esc(s.lv) + '">' + esc(DK_KO[s.k] || s.k) + '</span>'; }).join('') + '</div></div>' : '')
        + '<p class="sce-note">야고비는 게임의 명단을 읽기만 하고 바꾸지 않아요.</p></div>' + (today?scoutContext(d,slots):'');
    }

    function scWatch(main, shown, more) {
      if (more || (shown.length && shown.every(function (r) { return r.ev.wb; }))) return ''; var w = main.filter(function (r) { return r.ev.wb && shown.indexOf(r) < 0 && !scBlocked(r.pl); }).sort(function (a, b) { return b.ev.total - a.ev.total; }).slice(0, 3);
      if (!w.length) return '';
      return '<div class="sc-watch"><p class="sc-wbh">📝 스카우트 보낼 후보 · 성적은 좋은데 능력치를 몰라 순위 밖이에요 · 스카우트 → 영입 명단에 넣으면 다시 매겨요</p><ul>'
        + w.map(function (r) { var p = r.pl; return '<li><b>' + esc(p.name) + '</b> ' + (p.age || '?') + '세 · ' + esc(p.lg || p.raw.club || '') + ' · 성적 ' + scGradeHtml(r.ev.total) + '</li>'; }).join('') + '</ul></div>';
    }

    function scRankTab(d, M, S, slots, sel, purpose, cache) {
      cache = cache || {};
      if (!window.YG.mods.dbuy) loadMod('dbuy', function () { try { if (state.view === 'scout') renderScout(state.data); } catch (e) { } });   // dbuy-v1 🔍 저평가 · 💷 가성비
      var SQ = window.YG && YG.mods && YG.mods.search, rows = sel ? (cache[sel.k] || (cache[sel.k] = scRank(d, sel, purpose))) : [];
      if (state.scQ && state.scQ.rank) { if (SQ) rows = rows.filter(function (r) { return SQ.passMust(d, r); }); else loadMod('search', function () { renderScout(d); }); }
      var XH = !matchOnNow() && window.YG.mods.xai;
      if (XH) rows = XH.hungryRank(d, sel, rows, purpose);
      var LX = scLabX(d), LC = scLabCur(d), FO = scFormOf(d, S), forms = ['auto'].concat(SC_FORM_LIST);
      var main = scShownOrder(d, rows, purpose), over = purpose === 'loan' ? [] : rows.filter(function (r) { return !scOld(r.pl) && scOver(d, r.pl); }), old = rows.filter(function (r) { return scOld(r.pl); });
      var nUnder = main.filter(function (r) { return r.ev.under; }).length, RP = purpose === 'value' || purpose === 'loan' ? 'now' : purpose;   // dbuy-v1 · loan-in-v1: rows of 💷 가성비 draw like 지금 주전감
      var xhBtn = matchOnNow() ? '' : modPiece('xai', 'hungryButton', [d, XH ? main.filter(function (r) { return r.ev.xhChip; }).length : null]);
      if (state.scUnder) { main = main.filter(function (r) { return r.ev.under; }); over = over.filter(function (r) { return r.ev.under; }); }
      var below = function (r) { return purpose === 'now' && !r.ev.wb && r.up != null && r.up < SC_UP ? 1 : 0; };
      var more = state.scMore, shown = more ? main : scTop5(main, purpose, sel);
      var roleSel = LX && sel ? LX.head(sel.k) : sel ? '<select data-scrole="' + sel.k + '"><option value="">역할: 자동(가장 잘 맞는 역할)</option>' + scRolesFor(sel.group).map(function (k) { return '<option value="' + k + '"' + (S.roles[sel.k] === k ? ' selected' : '') + '>' + esc(SC_ROLES[k][0]) + (SC_ROLES[k][2] === 'oop' ? ' (수비 시)' : '') + '</option>'; }).join('') + '</select>' : '';
      var st = sel && sel.st[0] ? lastName(sel.st[0].name) : null;
      var left = '<div class="card sc-pcard"><h3>🧭 내 전술 자리별 1순위<small>자리를 누르면 그 자리 순위</small></h3><div class="sc-ctl">'
        + '<select data-scform aria-label="점수 기준 전술">' + (LC ? '<option value="lab"' + (FO === 'lab' ? ' selected' : '') + '>🧠 전술 연구실 계획: ' + esc(LC.name || LC.form) + '</option>' : '') + forms.map(function (f) { return '<option value="' + f + '"' + (FO === f ? ' selected' : '') + '>' + (f === 'auto' ? slots.summer ? '보강 계획 기준' : 'FM 지금 전술 · 선발' + (d.formation ? ' (' + esc(formLabel(d.formation, d.lineup)) + ')' : '') : f) + '</option>'; }).join('') + '</select></div>' + scPitch(d, slots, sel ? sel.k : null, purpose)
        + '<p class="rt-key">자리 색: <i class="sc-dot bad"></i>보강 먼저 <i class="sc-dot warn"></i>조금 아쉬움 <i class="sc-dot good"></i>탄탄 · 아래 작은 글씨는 ' + (slots.summer ? '계획한 주전' : '지금 주전') + '</p></div>';
      var list = '<div class="card sc-lcard"><div class="sc-lh"><h3>🏅 ' + (sel ? scSlotName(d, sel.k) + ' 추천 순위' : '추천 순위') + '</h3><div class="seg small">' + SC_PURPOSE.map(function (p) { return '<button type="button" data-scpur="' + p[0] + '" class="' + (purpose === p[0] ? 'on' : '') + '">' + p[1] + '</button>'; }).join('') + '</div>' + (window.YG.mods.dbuy ? '<button type="button" class="ghost sc-undb' + (state.scUnder ? ' on' : '') + '" data-scunder title="실력에 비해 FM 몸값이 싼 후보만 · 이유는 🔍 칩에 마우스를 올리면 보여요">🔍 저평가만 ' + nUnder + '</button>' : '') + xhBtn + capaSeg(d) + '</div>'
        + scAnsBar(d, sel) + (state.scUnder && !main.length && !(XH && state.scHungry && !rows.length) ? '<p class="sc-cmpl">이 자리엔 저평가 후보가 아직 없어요 · 🔍 저평가만을 다시 누르면 전체가 보여요</p>' : '')
        + (SQ ? SQ.rankBanner() : '') + '<div class="sc-ctl">' + roleSel + '</div>'
        + (function () { try { // sc-same-v1: when the pitch shows another name here, say why (one man is placed once, where he scores higher)
            var pk = sel && state.scPick && state.scPick[sel.k] && state.scPick[sel.k][0], t = main[0]; if (!pk || !t || pk.pl.key === t.pl.key || purpose !== 'now') return '';
            var at = null; Object.keys(state.scPick).forEach(function (k) { (state.scPick[k] || []).forEach(function (r) { if (r.pl.key === t.pl.key) at = k; }); });
            return at ? '<p class="sc-cmpl">경기장 그림엔 <b>' + esc(lastName(pk.pl.name)) + '</b> · ' + esc(lastName(t.pl.name)) + '는 <b>' + esc(DK_KO[at] || at) + '</b> 자리에 더 잘 맞아서 그쪽에 놓았어요</p>' : '';
          } catch (e) { return ''; } })()
        + '<p class="sc-cmpl">' + (st ? (slots.summer ? '계획한 주전 ' : '지금 그 자리 ') + '<b>' + esc(st) + '</b> · ' : '') + '등급 <b>S</b> 월드클래스 › A › B › C › D · 막대 = ' + (RP === 'now' ? '점수' : '전술 맞춤') + ', 흰 줄 = ' + (slots.summer ? '계획한 주전' : '지금 주전') + ' · ' + esc(SC_PURPOSE.filter(function (p) { return p[0] === purpose; })[0][1]) + (purpose === 'loan' ? ' 후보 · 23세 이하 · 이번 시즌 덜 뛴 · 사기엔 비싼 선수만 · 순서는 지금 주전감 점수 · 임대는 이적료가 없어서 예산 넘는 선수도 보여요' : purpose === 'value' ? ' 기준 · 점수를 드는 돈 (FM 몸값 + 주급 3년치의 절반)으로 나눈 순 · 지금 주전보다 확실히 낮은 후보는 순위 밖' : purpose === 'now' ? ' 기준 · 전술 맞춤 + FM 몸값 순 (30세 넘으면 해마다 조금씩 낮게 · 수비 자리에 옆 포지션 선수는 10점 낮게)' : ' 기준 · 맞춤 · 성적 · 나이 · 몸값을 섞은 점수 순') + '</p>'
        + (function () { var wf = (d.market || {}).wageLeftRaw; return wf != null && !isNaN(+wf) && +wf <= 0 ? '<p class="sc-cmpl warn">💸 주급 예산이 이미 꽉 찼어요 · 누구를 데려오든 FM 재정에서 주급 예산부터 확인하세요</p>' : ''; })()
        + (purpose === 'now' && sel && st && main.some(function (r) { return !r.ev.wb; }) && !main.some(function (r) { return !r.ev.wb && !scBlocked(r.pl) && (r.up == null || r.up >= SC_UP); }) ? '<p class="sc-cmpl">' + (slots.summer ? '계획한 주전' : '지금 주전') + ' <b>' + esc(st) + '</b>보다 ' + (main.some(function (r) { return !r.ev.wb && !scBlocked(r.pl) && r.up != null && r.up >= 0; }) ? '<b>확실히</b> 나은 후보는 아직 없어요 · ≈ 비슷한 후보는 FM에서 직접 비교해 보세요</p>' : '나은 후보가 아직 없어요 · 아래는 백업 · 미래 자원이에요</p>') : '')
        + (purpose === 'future' && sel && main.length && !main.some(function (r) { return !r.ev.wb && !scBlocked(r.pl) && !scFutLow(r); }) ? '<p class="sc-cmpl">' + (over.length ? '예산 안에선 ' : '이 자리엔 ') + '눈에 띄는 ' + scFutAge(sel.group) + '세 이하 유망주가 아직 없어요 · ' + (over.length ? '아래 예산 넘는 후보도 보세요 · ' : '') + '스카우트를 더 보내 보세요</p>' : '')
        + (shown.filter(function (r) { return r.ev.estLo != null; }).length >= 3 ? '<p class="sc-cmpl">🔍 FM이 능력치를 범위로만 보여 주는 선수가 많아요 · 이런 선수의 등급은 범위로 매긴 추정이에요 (예: C+~B+) · 스카우트를 보내면 좁아져요</p>' : '')
        + (main.length ? shown.map(function (r, i) { var p = i ? shown[i - 1] : null, h = '';
            if (r.ev.wb && (!p || !p.ev.wb)) h = '<p class="sc-wbh">🌍 성적으로 찾은 후보 · 능력치를 아직 몰라요 · FM에서 스카우트를 보내고 영입 명단에 넣으면 능력치로 다시 매겨요</p>';
            else if (!r.ev.wb && scBlocked(r.pl) && (!p || !scBlocked(p.pl))) h = '<p class="sc-wbh">🚫 지금은 데려오기 어려운 후보 (매각 불가 · 한 달 넘는 부상)</p>';
            else if (purpose === 'future' && !r.ev.wb && !scBlocked(r.pl) && scFutLow(r) && p && !p.ev.wb && !scBlocked(p.pl) && !scFutLow(p)) h = '<p class="sc-wbh">↓ 아직 점수 낮은 유망주 · 지켜보기만</p>';
            else if (below(r) && !scBlocked(r.pl) && p && !below(p) && !scBlocked(p.pl)) h = '<p class="sc-wbh">↓ 지금 주전과 비슷하거나 낮은 후보 · 백업용</p>';
            return h + scRow(d, r, i, false, RP); }).join('') + (main.length > shown.length || more ? '<button type="button" class="ghost sc-moreb" data-scmore>' + (more ? '접기 ▴' : '더보기 ▾ (' + (main.length - shown.length) + '명)') + '</button>' : '') + scWatch(main, shown, more) : rows.length ? '<p class="empty">예산 안에서 이 자리에 맞는 후보가 아직 없어요.</p>' : XH && state.scHungry ? '<p class="empty">이 자리엔 출전 기근 조건에 맞는 선수가 없어요. 🍯 출전 기근만을 다시 누르면 조건을 해제해요.</p>' : purpose === 'loan' ? '<p class="empty">이 자리엔 임대로 노려볼 23세 이하 후보가 아직 없어요 · FM 선수 검색에서 나이 23세 이하로 찾아 영입 명단에 넣으면 여기서 골라 드려요</p>' : scNoneHere(d, M, slots, sel, purpose))
        + (over.length ? '<p class="sc-wbh">💸 참고 · 이적료 예산을 넘는 후보</p>' : '') + over.slice(0, 1).map(function (r) { return scRow(d, r, 0, true, RP); }).join('')
        + (old.length || over.length > 1 ? '<p class="sc-hid">' + (old.length ? '🧓 36세 이상 ' + old.length + '명은 단기용으로 따로 모았어요 <button type="button" class="ghost" data-scold>' + (state.scOld ? '숨기기' : '보기') + '</button>' : '') + (over.length > 1 ? (old.length ? ' · ' : '') + '예산 넘는 후보 ' + (over.length - 1) + '명 더' : '') + '</p>' : '')
        + (state.scOld ? old.map(function (r) { return scRow(d, r, 0, true, RP); }).join('') : '') + '</div>';
      var xtra = '<button type="button" class="ghost sc-xtra" data-scxtra>' + (state.scXtra ? '📊 자세한 분석 접기 ▴' : '📊 자세한 분석 더 보기 ▾ <small>1순위 vs 주전 · 사 올까 키울까 · 가성비 지도</small>') + '</button>'
        + (state.scXtra ? '<div class="cols sc-cols"><div class="stack">' + (main[0] || rows[0] ? modPiece('scoutx', 'spot', [d, M, main[0] || rows[0], sel]) : '') + modPiece('scoutx', 'grow', [d, M, slots, purpose]) + '</div><div class="stack">' + modPiece('scoutx', 'right', [d, M, slots, purpose]) + '</div></div>' : '');
      return '<div class="sc-main">' + left + list + '</div>' + xtra;
    }

    function scNoneHere(d, M, slots, sel, purpose) {
      var other = slots.filter(function (s) { return s !== sel; }).map(function (s) { return { s: s, n: scRank(d, s, purpose).length }; }).filter(function (x) { return x.n; });
      var lost = M.list.filter(function (x) { return !x.groups.length; });
      var fa = sel ? scFutAge(sel.group) : SC_FUT_AGE;
      return '<p class="empty">' + (purpose === 'future' && sel ? fa + '세 이하 ' + esc(DK_KO[sel.k] || sel.k) + ' 후보가 아직 없어요. FM 선수 검색에서 ' + esc(DK_KO[sel.k] || sel.k) + ' · ' + fa + '세 이하로 찾아 영입 명단에 넣으면 1분 안에 여기 떠요. 🌍 전체 선수 훑기로 찾아도 돼요.' : '이 자리에 맞는 후보가 아직 없어요. FM에서 이 포지션으로 선수 검색을 하거나 영입 명단에 넣으면 1분 안에 여기 떠요.') + '</p>'
        + (other.length ? '<p class="sc-here">후보가 있는 자리: ' + other.map(function (x) { return '<button type="button" class="ghost" data-scslot="' + x.s.k + '">' + esc(DK_KO[x.s.k]) + ' ' + x.n + '명</button>'; }).join(' ') + '</p>' : '')
        + (lost.length ? '<p class="sc-here">포지션을 못 읽은 선수 ' + lost.length + '명: ' + lost.slice(0, 6).map(function (x) { return '<u data-scp="' + esc(x.key) + '">' + esc(x.name) + '</u>' + (x.pos ? ' (' + esc(x.pos) + ')' : ''); }).join(', ') + (lost.length > 6 ? ' 외' : '') + '. 스카우트 보고가 오면 능력치로 자리를 찾아요.</p>' : '');
    }

    // sc-rooms-v1 ① 오늘 할 일: 오늘의 답 (always 지금 주전감) · 🔄 바뀐 후보 · 이번 주 할 일 · the funnel as a one-line summary at the bottom
    function scTodayRoom(d, M, S, slots, sel, purpose, cache, wN, FO, LC) {
      var c0 = purpose === 'now' ? cache : {};
      var summer = !!slots.summer;
      var ans = '<section class="sc-anss"><h3 class="sc-h">오늘의 답<small>' + (summer ? '보강 계획과 같은 다음 시즌 기준' : '지금 시즌 기준')
        + ' · 누르면 그 자리 추천으로 가요' + (scWorldF(d) ? ' · 🌍 좁힌 후보 기준' : '') + '</small>' + (summer ? '' : '<button type="button" class="ghost sm n1-go" data-ndplan data-nav="nsp@plan">다음 시즌 기준 보기 →</button>') + '</h3>';
      if (summer) ans += needLine(d, slots, true);
      else {
        try { var lb = lgBase(d); if (lb && lb.F.length) ans += lgBaseHtml(d, lb); } catch (e) { }
        ans += scAnswers(d, M, slots, 'now', c0);
      }
      ans += '</section>';
      return ans + '<div class="sc-today2">' + (scChgHtml(d, M) || (window.YG.mods.scchg && '<div class="card sc-chg0"><h3>🔄 지난번 본 뒤 바뀐 후보</h3><p class="empty">아직 바뀐 후보가 없어요. 게임 날짜가 지나면서 몸값 · 부상 · 계약 · 평점이 바뀐 후보가 여기에 떠요.</p></div>') || '') + scTodo(d, M, S, slots, c0) + '</div>'
        + '<div class="sc-sum"><small>한 줄 요약 · 후보가 어떻게 좁혀지나</small>' + scFunnel(d, M, S, sel, purpose, cache, wN, FO, LC) + '</div>' + scoutContext(d,slots,M);
    }

    // 📝 이번 주 할 일: men to scout (good numbers, attributes unknown) for the spots that need help · saved-search hits this week · board in play
    function scTodo(d, M, S, slots, cache) {
      var w = urgList(slots), seen = {}, send = [];
      w.forEach(function (s) { var rows = cache[s.k] || (cache[s.k] = scRank(d, s, 'now')); rows.filter(function (r) { return r.ev.wb && !scBlocked(r.pl) && !scOld(r.pl); }).sort(function (a, b) { return b.ev.total - a.ev.total; }).slice(0, 2).forEach(function (r) { if (!seen[r.pl.key]) { seen[r.pl.key] = 1; send.push(r.pl); } }); });
      var hits = [], P = window.YG.mods.pool; try { var A = P && P.load ? (state.poolA || P.load(d)) : null, t0 = Date.parse(d.gameDate); if (A) Object.keys(A.hits || {}).forEach(function (k) { var t = Date.parse(A.hits[k]); if (!isNaN(t) && !isNaN(t0) && t0 - t <= 7 * 864e5) hits.push(k.split('|')[0]); }); } catch (e) { }
      if (!P) loadMod('pool', function () { try { if (state.view === 'scout') renderScout(state.data); } catch (e) { } });
      var hn = {}; hits.forEach(function (n) { hn[n] = (hn[n] || 0) + 1; });
      var B = S.board || {}, talk = 0, watch = 0, scoutN = 0; Object.keys(B).forEach(function (k) { var st = B[k] && B[k].st; if (st === 'talk') talk++; else if (st && st !== 'done' && st !== 'drop') { watch++; if (st === 'scout') scoutN++; } });   // bd-same-v1 (swp T3): 스카우팅 is its own number
      var row = function (n, h, sub, go, cls) { return '<button type="button" class="sc-td' + (n ? '' : ' zero') + (cls ? ' ' + cls : '') + '" ' + go + '><b>' + n + '</b><span>' + h + '<small title="' + esc(String(sub).replace(/<[^>]+>/g, '')) + '">' + sub + '</small></span><i>→</i></button>'; };
      return '<div class="card sc-todo"><h3>📝 이번 주 할 일</h3>'
        + row(send.length, '스카우트 보낼 후보', send.length ? send.slice(0, 3).map(function (p) { return esc(lastName(p.name)); }).join(' · ') + ' · 성적은 좋은데 능력치를 몰라요' : '급한 자리에 능력치 모르는 후보가 없어요', 'data-sctab="pool"')
        + row(hits.length, '저장한 검색에 새 후보', hits.length ? Object.keys(hn).slice(0, 2).map(function (n) { return '‘' + esc(n) + '’ ' + hn[n] + '명'; }).join(' · ') + ' · 이번 주' : '이번 주엔 없어요 · 찾기에서 검색을 저장해 두면 알려 드려요', 'data-sctab="kw"')
        + row(talk + watch, '영입 보드에서 진행 중', '협상 ' + talk + ' · 스카우팅 ' + scoutN + ' · 관찰 ' + (watch - scoutN), 'data-sctab="board"') + '</div>';
    }
  }
  Y.mods.scoutplan = { create };
})(window.YG);
