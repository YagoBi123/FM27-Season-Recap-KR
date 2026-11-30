f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
JS = r"""
  // ══ Season deck and hall of fame. The deck is eleven of the season's cards on the team's own shape: filled
  // automatically with the best card for each spot, any spot can be swapped by hand. Its score is the cards'
  // average number plus bonuses for combinations ("synergies"), all counted from the cards themselves. When a
  // season ends the deck and the season's signature card are kept in the hall of fame for good.
  function deckKey(d) { return careerKey(d, 'deck'); }
  function deckAll(d) { var D = loadJson(deckKey(d), null); if (!D || typeof D !== 'object') D = {}; D.decks = D.decks || {}; D.hall = Array.isArray(D.hall) ? D.hall : []; return D; }
  function deckId(d) { return (d.club || '') + '|' + (d.season || ''); }
  var DECK_SYN = [
    ['wall', '🧱', '철벽 라인', 2, '수비 자리에 ★3 이상 카드 3장'], ['young', '🌱', '젊은 피', 2, '21세 이하 선수 카드 3장'], ['inform', '🖤', '인폼 트리오', 1, '인폼 카드 3장'],
    ['fit', '🎯', '제 자리', 1, '11명 모두 자기 포지션'], ['vet', '🧓', '베테랑 리더', 1, '31세 이상 선수의 ★3 이상 카드 1장'], ['front', '⚔️', '골든 프런트', 2, '공격 자리가 모두 ★4 이상'],
    ['home', '🏠', '우리 유스', 1, '유스·유망주 카드 3장'], ['special', '✨', '올 스페셜', 1, '기본 카드 없이 11장'], ['rare', '💎', '보물 창고', 2, '★5 이상 카드 2장']];
  function deckBuild(d, CS) {
    CS = CS || cardsAll(d);
    var D = deckAll(d), mine = (D.decks[deckId(d)] || {}).slots || {}, slots = [];
    try { slots = bestXi(d).map(function (sl) { return { line: sl.line, pos: sl.pos, index: sl.index }; }); } catch (e) { slots = []; }
    var age = {}; (d.squad || []).forEach(function (p) { age[cleanName(p.name)] = p.age; });
    var val = function (c) { return (+cardShow(c, CS) || c.ovr || 0); }, rar = function (c) { return (CARD_T[c.t] || CARD_T.base).rar; };
    var pool = (CS.list || []).filter(function (c) { return c && c.club === d.club && c.sea === d.season && CARD_T[c.t] && c.t !== 'shame'; });
    var byKey = {}; pool.forEach(function (c) { byKey[c.k] = c; });
    var used = {}, isKeep = function (sl) { return sl.line === 0 || /GK/.test(posName(sl.pos) || ''); }, grpOf = function (sl) { return isKeep(sl) ? 'G' : cardGroupOf(sl.pos); };
    var okFor = function (sl, c) { return isKeep(sl) ? !!c.kp : !c.kp; };
    // Hand-picked spots first, then the best card left for each spot (keeper, then back to front).
    slots.forEach(function (sl) { var c = byKey[mine[sl.index]]; if (c && !used[c.n] && okFor(sl, c)) { sl.c = c; sl.manual = true; used[c.n] = 1; } });
    var rank = function (sl, c) { return val(c) * 10 + rar(c) + (posName(c.pos) === posName(sl.pos) ? 6 : cardGroupOf(c.pos) === grpOf(sl) ? 3 : 0); };
    slots.slice().sort(function (a, b) { return (isKeep(a) ? -1 : 0) - (isKeep(b) ? -1 : 0); }).forEach(function (sl) {
      if (sl.c) return;
      var want = grpOf(sl), best = null, bs = -1;
      [true, false].forEach(function (strict) {
        if (best) return;
        pool.forEach(function (c) { if (used[c.n] || !okFor(sl, c)) return; if (strict && !c.kp && cardGroupOf(c.pos) !== want) return; var v = rank(sl, c); if (v > bs) { bs = v; best = c; } });
      });
      if (best) { sl.c = best; used[best.n] = 1; }
    });
    var filled = slots.filter(function (sl) { return sl.c; }), cards = filled.map(function (sl) { return sl.c; });
    var ovr = slots.length ? Math.round(slots.reduce(function (t, sl) { return t + (sl.c ? val(sl.c) : 40); }, 0) / slots.length) : 0;
    var cnt = function (fn) { return filled.filter(fn).length; }, atk = slots.filter(function (sl) { return !isKeep(sl) && grpOf(sl) === 'A'; });
    var have = {
      wall: [cnt(function (sl) { return grpOf(sl) === 'D' && rar(sl.c) >= 3; }), 3], young: [cnt(function (sl) { return age[sl.c.n] && age[sl.c.n] <= 21; }), 3],
      inform: [cnt(function (sl) { return sl.c.t === 'inform'; }), 3], fit: [cnt(function (sl) { return posName(sl.c.pos) === posName(sl.pos) || (isKeep(sl) && sl.c.kp); }), slots.length || 11],
      vet: [cnt(function (sl) { return age[sl.c.n] >= 31 && rar(sl.c) >= 3; }), 1], front: [atk.filter(function (sl) { return sl.c && rar(sl.c) >= 4; }).length, atk.length || 3],
      home: [cnt(function (sl) { return /^(academy|future|teen|wonderkid)$/.test(sl.c.t); }), 3], special: [cnt(function (sl) { return sl.c.t !== 'base'; }), slots.length || 11], rare: [cnt(function (sl) { return rar(sl.c) >= 5; }), 2] };
    var syn = DECK_SYN.map(function (y) { var h = have[y[0]] || [0, 1]; return { id: y[0], icon: y[1], name: y[2], pts: y[3], how: y[4], have: h[0], need: h[1], on: h[1] > 0 && h[0] >= h[1] }; });
    var bonus = syn.reduce(function (t, y) { return t + (y.on ? y.pts : 0); }, 0), score = ovr + bonus;
    var grade = score >= 88 ? 'S' : score >= 80 ? 'A' : score >= 72 ? 'B' : score >= 64 ? 'C' : 'D', nextAt = { D: 64, C: 72, B: 80, A: 88 }[grade];
    // Cards left out that would lift a spot.
    var tips = [];
    slots.forEach(function (sl) { pool.forEach(function (c) { if (used[c.n] || !okFor(sl, c)) return; if (!c.kp && cardGroupOf(c.pos) !== grpOf(sl)) return; var gain = val(c) - (sl.c ? val(sl.c) : 40); if (gain > 0) tips.push({ c: c, sl: sl, gain: gain }); }); });
    tips.sort(function (a, b) { return b.gain - a.gain; }); var seenT = {}; tips = tips.filter(function (t) { if (seenT[t.c.n]) return false; seenT[t.c.n] = 1; return true; }).slice(0, 3);
    var rep = pool.slice().sort(function (a, b) { return rar(b) - rar(a) || val(b) - val(a); })[0] || null;
    return { slots: slots, cards: cards, pool: pool, ovr: ovr, syn: syn, bonus: bonus, score: score, grade: grade, nextAt: nextAt, tips: tips, rep: rep, manual: Object.keys(mine).length, okFor: okFor, grpOf: grpOf, val: val, rar: rar, used: used, empty: slots.length - filled.length };
  }
  // The season is over: the deck as it stands and the signature card go into the hall, once per club and season.
  function deckHallTick(d) {
    if (!d || !d.seasonComplete || !d.season || !d.club) return;
    var D = deckAll(d), id = deckId(d); if (D.hall.some(function (h) { return h.id === id; })) return;
    var CS = cardsAll(d), B = deckBuild(d, CS); if (!B.cards.length) return;
    var copy = function (c) { var o = {}; ['k', 't', 'n', 'id', 'pos', 'club', 'sea', 'date', 'ovr', 'st', 'kp', 'note', 'ser', 'shiny', 'stage', 'ed1'].forEach(function (k) { if (c[k] != null) o[k] = c[k]; }); o.ovr = B.val(c); return o; };
    D.hall.push({ id: id, club: d.club, season: d.season, division: d.division || '', pos: (d.status || {}).position || null, ovr: B.ovr, bonus: B.bonus, score: B.score, grade: B.grade, formation: d.formation || '',
      syn: B.syn.filter(function (y) { return y.on; }).map(function (y) { return y.icon + ' ' + y.name; }), rep: B.rep ? copy(B.rep) : null, cards: B.slots.filter(function (sl) { return sl.c; }).map(function (sl) { var o = copy(sl.c); o.slot = posName(sl.pos) || ''; return o; }), when: d.gameDate || '' });
    D.hall = D.hall.slice(-40); saveJson(deckKey(d), D);
    try { toast('🏛️', '명예의 전당에 올랐어요', d.season + ' 시즌 덱(' + B.score + '점)과 대표 카드가 보관됐어요.', 'deck'); } catch (e) { }
  }
  function deckPitchHtml(B, CS, pick) {
    var rows = []; try { rows = xiLayout(B.slots, function (sl) { return sl; }); } catch (e) { rows = []; }
    if (!rows.length) return '';
    return '<div class="pitch cardsmode dk-pitch"><i class="pl-half"></i><i class="pl-circle"></i><i class="pl-box pl-top"></i><i class="pl-box pl-bottom"></i>' + rows.map(function (row) {
      return '<div class="prow xy' + (row.merged ? ' stagger' : '') + '">' + row.map(function (x) {
        var sl = x.it, c = sl.c, st = xiStyle(x), cls = (x.deep ? ' deep' : '') + (pick === sl.index ? ' dk-on' : '');
        if (!c) return '<div class="pp pcard dk-slot dk-empty' + cls + '"' + st + ' data-dkslot="' + sl.index + '"><span class="pc-zoom"><span class="dk-ph"><b>?</b><em>' + esc(posName(sl.pos) || '') + '</em><small>카드 없음</small></span></span></div>';
        var h = ''; try { h = cardHtml(c, CS, {}).replace(/ data-ycard="[^"]*"/, '').replace(/ title="[^"]*"/, ''); } catch (e) { h = ''; }
        return '<div class="pp pcard dk-slot' + cls + '"' + st + ' data-dkslot="' + sl.index + '" title="' + esc(c.n + ' · ' + (CARD_T[c.t] || {}).ko + ' · 누르면 이 자리 카드를 바꿔요') + '"><span class="pc-zoom">' + h + '</span><span class="prt dk-pos' + (sl.manual ? ' hand' : '') + '">' + esc(posName(sl.pos) || '') + (sl.manual ? ' ✋' : '') + '</span></div>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  }
  function hallEntryHtml(h, CS, live, picking) {
    var small = function (c) { var x = ''; try { x = cardHtml(c, CS, { small: true }).replace(/ data-ycard="[^"]*"/, ''); } catch (e) { x = ''; } return x ? '<span data-pid="' + esc(c.n) + '">' + x + '</span>' : ''; };
    var big = ''; try { big = h.rep ? cardHtml(h.rep, CS, {}).replace(/ data-ycard="[^"]*"/, '') : ''; } catch (e) { big = ''; }
    return '<div class="card hl-entry' + (live ? ' live' : '') + '"><h3>' + esc(h.season + ' · ' + h.club) + '<small>' + esc([h.division, h.pos ? h.pos + '위' : '', live ? '진행 중 · 시즌이 끝나면 보관돼요' : ''].filter(Boolean).join(' · ')) + '</small></h3>'
      + '<div class="hl-body"><div class="hl-rep">' + (big ? '<div class="hl-big">' + big + '</div>' : '<div class="dk-ph big"><b>?</b></div>') + '<b>👑 시즌 대표 카드</b>' + (h.rep ? '<span>' + esc(lastName(h.rep.n) + ' · ' + ((CARD_T[h.rep.t] || {}).ko || '')) + '</span>' : '')
      + (!live ? '<button type="button" class="ghost small" data-hlpick="' + esc(h.id) + '">' + (picking ? '닫기' : '대표 카드 바꾸기') + '</button>' : '') + '</div>'
      + '<div class="hl-side"><div class="hl-score"><b>' + (h.score || 0) + '</b><span>덱 점수 · <i class="ygrade g-' + esc(h.grade || 'D') + '">' + esc(h.grade || '') + '</i></span><em>OVR ' + (h.ovr || 0) + ' + 시너지 ' + (h.bonus || 0) + (h.formation ? ' · ' + esc(h.formation) : '') + '</em></div>'
      + ((h.syn || []).length ? '<div class="rvx-tags">' + h.syn.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '')
      + '<div class="hl-cards">' + (h.cards || []).map(small).join('') + '</div></div></div></div>';
  }
  function renderDeck(d) {
    var v = $('view-deck'); if (!v) return;
    var CS = cardsAll(d), D = deckAll(d), B = deckBuild(d, CS), tab = state.deckTab || 'deck', pick = state.deckPick;
    var liveEntry = { id: deckId(d), club: d.club || '', season: d.season || '', division: d.division || '', pos: (d.status || {}).position, ovr: B.ovr, bonus: B.bonus, score: B.score, grade: B.grade, formation: d.formation || '', syn: B.syn.filter(function (y) { return y.on; }).map(function (y) { return y.icon + ' ' + y.name; }), rep: B.rep, cards: B.cards };
    var hall = D.hall.slice().reverse(), stored = hall.some(function (h) { return h.id === liveEntry.id; }), bestHall = hall.slice().sort(function (a, b) { return (b.score || 0) - (a.score || 0); })[0];
    var html = '<div class="rvx-top"><div><b>' + (tab === 'hall' ? '🏛️ 명예의 전당' : '🃏 시즌 덱') + '</b><span>' + (tab === 'hall' ? '시즌이 끝나면 그 시즌 덱과 대표 카드가 보관돼요' : '내 카드로 짜는 베스트 11 · 자동으로 채워지고, 자리를 눌러 직접 바꿀 수 있어요') + '</span></div>'
      + '<div class="rvx-seasons"><button type="button" class="' + (tab === 'deck' ? 'on' : '') + '" data-dktab="deck">🃏 시즌 덱</button><button type="button" class="' + (tab === 'hall' ? 'on' : '') + '" data-dktab="hall">🏛️ 명예의 전당' + (hall.length ? ' ' + hall.length : '') + '</button></div></div>';
    var k = function (a, b, c) { return '<div class="rvx-k"><small>' + a + '</small><b>' + b + '</b><span>' + esc(c || '') + '</span></div>'; };
    if (tab === 'hall') {
      var names = {}; hall.forEach(function (h) { (h.cards || []).forEach(function (c) { names[c.n] = (names[c.n] || 0) + 1; }); });
      var most = Object.keys(names).sort(function (a, b) { return names[b] - names[a]; })[0];
      html += '<div class="rvx-kpis n4">' + k('보관된 시즌', hall.length + '시즌', hall.length ? hall[hall.length - 1].season + '부터' : '아직 없어요') + k('전당 선수', Object.keys(names).length + '명', '시즌 덱에 든 선수') + k('최다 헌액', most ? esc(lastName(most)) : '–', most ? names[most] + '시즌' : '') + k('역대 최고 덱', bestHall ? bestHall.score + '점' : '–', bestHall ? bestHall.season : '') + '</div>';
      var list = (stored || !B.cards.length ? '' : hallEntryHtml(liveEntry, CS, true, false)) + hall.map(function (h) {
        var e = hallEntryHtml(h, CS, false, state.hallPick === h.id);
        if (state.hallPick !== h.id) return e;
        var opts = (CS.list || []).filter(function (c) { return c.club === h.club && c.sea === h.season && CARD_T[c.t] && c.t !== 'shame'; }).sort(function (a, b) { return CARD_T[b.t].rar - CARD_T[a.t].rar || (b.ovr || 0) - (a.ovr || 0); }).slice(0, 24);
        return e + '<div class="card dk-picker"><h3>대표 카드 고르기<small>' + esc(h.season) + ' 카드 · 귀한 순서</small></h3>' + (opts.length ? '<div class="dk-opts">' + opts.map(function (c) { var x = ''; try { x = cardHtml(c, CS, { small: true }).replace(/ data-ycard="[^"]*"/, ''); } catch (er) { x = ''; } return '<button type="button" class="dk-opt" data-hlrep="' + esc(h.id) + '" data-k="' + esc(c.k) + '">' + x + '</button>'; }).join('') + '</div>' : '<p class="empty">이 시즌 카드가 남아 있지 않아요.</p>') + '</div>';
      }).join('');
      html += list || '<div class="card"><p class="empty">아직 보관된 시즌이 없어요. 시즌이 끝나면 그 시즌의 덱 11장과 대표 카드가 여기에 영구 보관돼요.</p></div>';
      html += '<div class="card"><h3>이렇게 쌓여요</h3><ul class="rvx-how"><li><b>시즌 종료</b> 그 시즌 가장 귀한 카드 1장이 대표 카드로 뽑혀요. [대표 카드 바꾸기]로 직접 바꿀 수 있어요</li><li><b>시즌 덱</b> 시즌이 끝날 때의 덱 11장이 함께 보관돼요</li><li><b>결산 연동</b> 시즌 결산 "수상 · 업적 · 카드" 화면에서도 보여요</li><li><b>팀을 옮겨도</b> 같은 세이브 안에서는 그대로 남아요</li></ul></div>';
    } else if (!B.pool.length) {
      html += '<div class="card"><p class="empty">아직 이번 시즌 카드가 없어요. 경기를 치르면 카드가 쌓이고 덱이 자동으로 채워져요.</p></div>';
    } else {
      var onN = B.syn.filter(function (y) { return y.on; }).length;
      html += '<div class="rvx-kpis">' + k('팀 OVR', B.ovr, (B.slots.length - B.empty) + '장 평균' + (B.empty ? ' · 빈 자리 ' + B.empty : '')) + k('시너지', '+' + B.bonus, '발동 ' + onN + '개') + k('덱 점수', B.score, 'OVR ' + B.ovr + ' + 시너지 ' + B.bonus)
        + k('덱 등급', '<i class="ygrade g-' + B.grade + '">' + B.grade + '</i>', B.nextAt ? '다음 등급까지 ' + (B.nextAt - B.score) + '점' : '최고 등급') + k('직접 고른 자리', B.manual + '곳', B.manual ? '나머지는 자동' : '전부 자동') + k('역대 최고 덱', bestHall ? bestHall.score + '점' : '–', bestHall ? bestHall.season : '시즌이 끝나면 기록돼요') + '</div>';
      var side = '';
      if (pick != null && B.slots.some(function (sl) { return sl.index === pick; })) {
        var sl0 = B.slots.filter(function (sl) { return sl.index === pick; })[0];
        var opts2 = B.pool.filter(function (c) { return B.okFor(sl0, c) && (!B.used[c.n] || (sl0.c && sl0.c.n === c.n)); }).sort(function (a, b) { return (cardGroupOf(b.pos) === B.grpOf(sl0) ? 1 : 0) - (cardGroupOf(a.pos) === B.grpOf(sl0) ? 1 : 0) || B.val(b) - B.val(a) || B.rar(b) - B.rar(a); }).slice(0, 30);
        side += '<div class="card dk-picker"><h3>' + esc(posName(sl0.pos) || '') + ' 자리 카드 고르기<small>' + (sl0.manual ? '<button type="button" class="linkbtn" data-dkauto="' + sl0.index + '">이 자리 자동으로</button> · ' : '') + '<button type="button" class="linkbtn" data-dkclose="1">닫기</button></small></h3>'
          + (opts2.length ? '<div class="dk-opts">' + opts2.map(function (c) { var x = ''; try { x = cardHtml(c, CS, { small: true }).replace(/ data-ycard="[^"]*"/, ''); } catch (er) { x = ''; } return '<button type="button" class="dk-opt' + (sl0.c && sl0.c.k === c.k ? ' on' : '') + (cardGroupOf(c.pos) !== B.grpOf(sl0) && !c.kp ? ' off-pos' : '') + '" data-dkset="' + sl0.index + '" data-k="' + esc(c.k) + '">' + x + '</button>'; }).join('') + '</div><p class="rvx-note">이미 다른 자리에 있는 선수는 목록에 없어요. 흐린 카드는 다른 포지션 선수예요.</p>' : '<p class="empty">이 자리에 넣을 수 있는 카드가 없어요.</p>') + '</div>';
      }
      side += '<div class="card"><h3>시너지<small>카드 조합으로 발동 · +' + B.bonus + '점</small></h3><ul class="rvx-todo dk-syn">' + B.syn.slice().sort(function (a, b) { return (b.on ? 1 : 0) - (a.on ? 1 : 0) || (b.have / b.need) - (a.have / a.need); }).map(function (y) {
        return '<li class="' + (y.on ? 'on' : 'off') + '"><i>' + (y.on ? y.icon : '🔒') + '</i><div><b>' + esc(y.name) + ' +' + y.pts + '</b> — ' + esc(y.how) + '<em>' + Math.min(y.have, y.need) + ' / ' + y.need + '</em></div></li>'; }).join('') + '</ul></div>';
      if (B.tips.length) side += '<div class="card"><h3>바꿀 만한 카드<small>넣으면 그 자리 숫자가 올라요</small></h3><div class="dk-tips">' + B.tips.map(function (t) { var x = ''; try { x = cardHtml(t.c, CS, { small: true }).replace(/ data-ycard="[^"]*"/, ''); } catch (er) { x = ''; } return '<button type="button" class="dk-opt" data-dkset="' + t.sl.index + '" data-k="' + esc(t.c.k) + '">' + x + '<em>' + esc(posName(t.sl.pos) || '') + ' 자리 +' + t.gain + '</em></button>'; }).join('') + '</div></div>';
      html += '<div class="rvx-grid g2 dk-grid"><div class="rvx-col"><div class="card"><h3>내 덱' + (d.formation ? ' · ' + esc(d.formation) : '') + '<small>자리를 누르면 카드를 바꿀 수 있어요' + (B.manual ? ' · <button type="button" class="linkbtn" data-dkreset="1">전부 자동으로</button>' : '') + '</small></h3>' + deckPitchHtml(B, CS, pick) + '</div></div><div class="rvx-col">' + side + '</div></div>';
    }
    v.innerHTML = html;
    if (v.dkBound) return; v.dkBound = true;
    v.addEventListener('click', function (e) {
      var d0 = state.data, b, D0; if (!d0) return;
      var again = function () { try { renderDeck(state.data); } catch (er) { } };
      if ((b = e.target.closest('[data-dktab]'))) { state.deckTab = b.getAttribute('data-dktab'); state.deckPick = null; state.hallPick = null; again(); window.scrollTo(0, 0); return; }
      if ((b = e.target.closest('[data-dkset]'))) { D0 = deckAll(d0); var id0 = deckId(d0); D0.decks[id0] = D0.decks[id0] || { slots: {} }; D0.decks[id0].slots = D0.decks[id0].slots || {}; var key = b.getAttribute('data-k'), idx = b.getAttribute('data-dkset'); Object.keys(D0.decks[id0].slots).forEach(function (i) { if (D0.decks[id0].slots[i] === key) delete D0.decks[id0].slots[i]; }); D0.decks[id0].slots[idx] = key; saveJson(deckKey(d0), D0); state.deckPick = null; again(); return; }
      if ((b = e.target.closest('[data-dkauto]'))) { D0 = deckAll(d0); if (D0.decks[deckId(d0)] && D0.decks[deckId(d0)].slots) delete D0.decks[deckId(d0)].slots[b.getAttribute('data-dkauto')]; saveJson(deckKey(d0), D0); state.deckPick = null; again(); return; }
      if (e.target.closest('[data-dkreset]')) { D0 = deckAll(d0); delete D0.decks[deckId(d0)]; saveJson(deckKey(d0), D0); state.deckPick = null; again(); return; }
      if (e.target.closest('[data-dkclose]')) { state.deckPick = null; again(); return; }
      if ((b = e.target.closest('[data-hlrep]'))) { D0 = deckAll(d0); var hid = b.getAttribute('data-hlrep'), ck = b.getAttribute('data-k'), cc = (cardsAll(d0).list || []).filter(function (c) { return c.k === ck; })[0]; D0.hall.forEach(function (h) { if (h.id === hid && cc) { h.rep = JSON.parse(JSON.stringify(cc)); h.repManual = 1; } }); saveJson(deckKey(d0), D0); state.hallPick = null; again(); return; }
      if ((b = e.target.closest('[data-hlpick]'))) { var hp = b.getAttribute('data-hlpick'); state.hallPick = state.hallPick === hp ? null : hp; again(); return; }
      if ((b = e.target.closest('[data-dkslot]'))) { e.stopPropagation(); var n = +b.getAttribute('data-dkslot'); state.deckPick = state.deckPick === n ? null : n; again(); return; }
    }, true);
  }
"""
rep("  function renderCards(d) {\n", JS + "  function renderCards(d) {\n")
rep("['cards', renderCards, '카드를'],", "['cards', renderCards, '카드를'], ['deck', renderDeck, '시즌 덱을'],")
rep("try { rvSnapTick(d); } catch (e) { }", "try { rvSnapTick(d); } catch (e) { } try { deckHallTick(d); } catch (e) { }")
# review honours: hall card
a="        + card('🎴 이번 시즌 카드 하이라이트',"
rep(a, """        + (function () { var hh = ''; try { var DD = deckAll(S), he = DD.hall.filter(function (h) { return h.id === deckId(S); })[0]; if (!he && cur.kind === 'live') { var BB = deckBuild(S, cs); if (BB.cards.length) he = { score: BB.score, grade: BB.grade, ovr: BB.ovr, bonus: BB.bonus, rep: BB.rep, live: 1 }; } if (he) { var rb = he.rep ? cardHtml(he.rep, cs, { small: true }).replace(/ data-ycard="[^"]*"/, '') : ''; hh = '<div class="rvx-hall">' + rb + '<div><b>' + he.score + '점 <i class="ygrade g-' + esc(he.grade || 'D') + '">' + esc(he.grade || '') + '</i></b><span>시즌 덱 · OVR ' + he.ovr + ' + 시너지 ' + he.bonus + '</span><em>' + (he.live ? '시즌이 끝나면 명예의 전당에 보관돼요' : '👑 명예의 전당에 보관됨') + '</em></div></div>'; } } catch (e) { hh = ''; } return hh ? card('🏛️ 시즌 덱 · 대표 카드', go('deck', '시즌 덱'), hh) : ''; })()
"""+a)
open(f,'w',encoding='utf-8').write(s)
f='/home/claude/src_ai/SeasonRecapAI/live/index.html'; h=open(f,encoding='utf-8').read()
a='    <button type="button" class="sub" data-view="cards"><i>🎴</i><span>카드</span><kbd>C</kbd></button>\n'
assert h.count(a)==1; h=h.replace(a,a+'    <button type="button" class="sub" data-view="deck"><i>🃏</i><span>시즌 덱</span><kbd>K</kbd></button>\n')
a='  <section class="view" id="view-cards"></section>\n'
assert h.count(a)==1; h=h.replace(a,a+'  <section class="view" id="view-deck"></section>\n')
open(f,'w',encoding='utf-8').write(h)
