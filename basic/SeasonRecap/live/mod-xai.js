/* 영입 AI · xai. Read-only views, requested with modPiece. No background work. */
(function () {
  'use strict';
  // xav: Gemini's look, loaded once on first draw (no startup weight)
  function xaiCss() { if (document.getElementById('xaiCss')) return; var l = document.createElement('link'); l.id = 'xaiCss'; l.rel = 'stylesheet'; l.href = '/v6-xai.css?b=' + encodeURIComponent(window.BUILD_TAG || (Y.state && Y.state.data && Y.state.data.version) || '1'); document.head.appendChild(l); }
  var Y = window.YG;
  if (!Y || !Y.mods || Y.mods.xai) return;
  var api = {}, esc = Y.esc;
  function busy(d) {
    var m = d && d.liveMatch && d.liveMatch.match;
    return !d || !!(m && m.live && !m.done) || !!(Y.matchOn && Y.matchOn());
  }

  // X1 · Only active selections live in xcart. The existing scouting record keeps
  // the first plan date even after a signing is auto-removed or the board is cleared.
  var XC_MAX = 5, xcNotice = null;
  function xcRead(d) {
    var c = Y.loadJson(Y.careerKey(d, 'xcart'), {}) || {};
    return { buy: Array.isArray(c.buy) ? c.buy : [], sell: Array.isArray(c.sell) ? c.sell : [] };
  }
  function xcRemember(d, S, keys, by) {
    var plans = Array.isArray(S.xplans) ? S.xplans : [], changed = false;
    keys.forEach(function (k) {
      if (typeof k !== 'string' || !k || plans.some(function (x) { return x.k === k && x.c === d.club && x.s === d.season; })) return;
      var b = by[k] || S.board[k];
      plans.push({ k: k, n: b && b.name || (k.charAt(0) === 'n' ? k.slice(1) : ''), c: d.club, s: d.season, at: by[k] ? d.gameDate : '' });
      changed = true;
    });
    if (changed) { S.xplans = plans.slice(-400); Y.scSave(d, S); }
  }
  function xcRecap(d) {
    if (busy(d)) return '';
    var arr = (d.market || {}).arrivals || [];
    if (!arr.length) return '';
    var S = Y.scStore(d), all = Array.isArray(S.xplans) ? S.xplans : [];
    var plans = all.filter(function (p) { return p.s === d.season && p.c === d.club; });
    xcRead(d).buy.forEach(function (k) {
      if (typeof k !== 'string' || all.some(function (p) { return p.k === k; })) return;
      plans.push({ k: k, n: (S.board[k] || {}).name || (k.charAt(0) === 'n' ? k.slice(1) : '') });
    });
    var hits = new Set();
    arr.forEach(function (t) {
      if (!t || !t.player || (d.gameDate && t.date && t.date.slice(0, 10) > d.gameDate.slice(0, 10))) return;
      var name = Y.cleanName(t.player), id = t.id != null ? 'i' + t.id : '';
      var found = plans.find(function (p) {
        if (p.at && t.date && t.date.slice(0, 10) < p.at.slice(0, 10)) return false;
        return id && p.k.charAt(0) === 'i' ? id === p.k : name && name === Y.cleanName(p.n);
      });
      if (found) hits.add(found.k);
    });
    return hits.size ? '<span class="xc-recap">장바구니로 계획했던 영입 중 성사 ' + hits.size + '명</span>' : '';
  }
  api.recap = xcRecap;

  function xcLevel(used, cap, partial) {
    if (cap == null) return 'tight';
    if (used > cap) return used <= cap * 1.2 ? 'tight' : 'over';
    return partial ? 'tight' : 'ok';
  }
  function xcModel(d, action) {
    if (busy(d)) return null;
    var W = Y.mods.warroom, DB = Y.mods.dbuy, kit = Y.mods.kit, m = d.market || {};
    var M = Y.scModel(d), S = Y.scTick(d), board = S.board, key = Y.careerKey(d, 'xcart');
    var candidates = Object.create(null), own = Object.create(null), depth = Object.create(null), stages = Object.create(null);
    var by = { buy: Object.create(null), sell: Object.create(null) }, changed = [], dropped = [];
    Y.SC_STAGES.forEach(function (s) { if (/^(watch|scout|talk)$/.test(s[0])) stages[s[0]] = s[1]; });
    function group(pl) { return (pl.raw || {}).keeper ? 'GK' : (pl.groups || [])[0] || ''; }
    var out = Object.create(null);
    (m.departures || []).forEach(function (t) {
      if (t && t.player && !t.pending && (!t.date || !d.gameDate || t.date <= d.gameDate)) out[Y.scId({ id: t.id, name: t.player })] = t.date || '1';
    });
    (m.arrivals || []).forEach(function (t) {
      if (!t || !t.player || (t.date && d.gameDate && t.date > d.gameDate)) return;
      var k = Y.scId({ id: t.id, name: t.player });
      if (out[k] && t.date && t.date > out[k]) delete out[k];
      own[Y.cleanName(t.player)] = 1;
    });
    M.mine.forEach(function (pl) {
      var name = pl.raw.name, g = group(pl);
      own[pl.name] = 1;
      if (out[pl.key] || out['n' + pl.name]) return;
      if (g) depth[g] = (depth[g] || 0) + 1;
      if (pl.raw.loanedIn) return;
      // The save format identifies sales by name. Never deduct two namesakes.
      by.sell[name] = name in by.sell ? null : pl;
    });
    M.pool.forEach(function (pl) { if (!pl.mine && board[pl.key]) candidates[pl.key] = pl; });
    Object.keys(board).forEach(function (k) {
      var b = board[k], pl = candidates[k];
      if (!b || !stages[b.st] || own[Y.cleanName(b.name)] || (pl && own[pl.name])) return;
      // A board target may briefly disappear from FM's search results.
      by.buy[k] = pl || { key: k, name: b.name || k, groups: [], raw: {}, pending: true };
    });
    var prev = xcRead(d), cart = { buy: [], sell: [] };
    if (!Array.isArray(d.squad) && prev.sell.length) return { error: '스쿼드를 다시 읽으면 저장한 장바구니가 보여요.' };
    ['buy', 'sell'].forEach(function (side) {
      var list = cart[side];
      prev[side].forEach(function (k) {
        if (typeof k === 'string' && by[side][k] && list.length < XC_MAX && list.indexOf(k) < 0) list.push(k);
        else dropped.push(side === 'buy' ? (board[k] || {}).name || '영입 후보' : String(k));
      });
      if (!action || action.side !== side) return;
      var k = action.key, at = list.indexOf(k);
      if (action.remove && at >= 0) list.splice(at, 1);
      if (!action.remove && by[side][k] && at < 0 && list.length < XC_MAX) list.push(k);
    });
    if (dropped.length || (action && (cart.buy.length !== prev.buy.length || cart.sell.length !== prev.sell.length))) {
      if (Y.saveJson(key, cart) === false) return { error: '장바구니를 저장하지 못했어요. 저장 공간을 확인해 주세요.' };
      xcRemember(d, S, prev.buy.concat(cart.buy), by.buy);
      xcNotice = dropped.length ? { key: key, date: d.gameDate, text: '이적했거나 보드에서 빠진 선수를 장바구니에서 뺐어요 · ' + dropped.join(', ') } : null;
    }
    var rate = W.displayRate(m), fee = 0, addWage = 0, feeMissing = 0, wageMissing = 0, posMissing = 0;
    var items = { buy: [], sell: [] };
    ['buy', 'sell'].forEach(function (side) {
      var buy = side === 'buy';
      cart[side].forEach(function (k) {
        var pl = by[side][k], raw = pl.raw, g = group(pl), mid = W.midValue(pl);
        // FM value text is in display currency. Budgets and weekly wages are raw.
        var value = mid == null ? null : mid / (rate || 1);
        if (!rate && /[억만원₩]/.test(String(raw.valueMin || raw.valueMax || ''))) value = null;
        var wage = !pl.wageOdd && +raw.wage > 0 && isFinite(+raw.wage) ? +raw.wage : null;
        var p = DB.cost({ mine: !buy, raw: raw, value: value, wage: wage }, 'parts');
        if (pl.pending) p.fee = null;
        if (p.fee == null) feeMissing++; else fee += buy ? p.fee : -p.fee;
        if (p.wage == null) wageMissing++; else if (buy) addWage += p.wage;
        if (g) {
          if (changed.indexOf(g) < 0) changed.push(g);
          depth[g] = (depth[g] || 0) + (buy ? 1 : -1);
        } else posMissing++;
        items[side].push({ key: k, name: pl.name, group: g, fee: p.fee, wage: p.wage });
      });
    });
    var cap = m.transferBudgetRaw != null ? +m.transferBudgetRaw : null;
    var f = kit.fin(d, addWage, cart.sell), hasW = m.budgetRaw != null && m.wagesRaw != null;
    var room = m.wageLeftRaw != null ? +m.wageLeftRaw + f.now - f.after : hasW ? f.room : null;   // Fable: same 주급 여유 as 작전실 (FM's wageLeft)
    var wageLv = hasW ? xcLevel(f.after, f.wb, wageMissing) : xcLevel(f.after - f.now, m.wageLeftRaw, wageMissing);
    var depLv = changed.some(function (g) { return depth[g] <= 0; }) ? 'over' : posMissing ? 'tight' : 'ok';
    return { cart: cart, by: by, board: board, stages: stages, items: items, rate: rate,
      fee: { left: cap == null ? null : cap - fee, missing: feeMissing, lv: xcLevel(fee, cap, feeMissing) },
      wage: { left: room, missing: wageMissing, lv: wageLv },
      depth: { counts: depth, groups: changed, missing: posMissing, lv: depLv },
      notice: xcNotice && xcNotice.key === key && xcNotice.date === d.gameDate ? xcNotice.text : '' };
  }
  api.cartModel = xcModel;

  function xcHtml(d, R) {
    if (!R) return '';
    if (R.error) return '<div class="xc" role="status">' + esc(R.error) + '</div>';
    function money(v) { return esc(Y.mods.warroom.displayMoney(v, R.rate)); }
    function pos(g) { return esc(Y.SC_GKO[g] || g || '자리 미확인'); }
    function column(side) {
      var buy = side === 'buy', label = buy ? '사기' : '팔기', list = R.cart[side];
      var full = list.length >= XC_MAX, options = Object.keys(R.by[side]).filter(function (k) { return R.by[side][k] && list.indexOf(k) < 0; });
      var disabled = full || !options.length ? ' disabled' : '';
      var prompt = full ? '5명까지 담을 수 있어요' : options.length ? '' : buy ? '보드에 더 담을 선수가 없어요' : '더 담을 선수가 없어요';
      return '<div class="xc-col" data-side="' + side + '"><div class="xc-hd">' + label + ' <small>' + list.length + '/' + XC_MAX + '</small></div>'
        + R.items[side].map(function (p) {
          return '<div class="xc-it"><span class="xc-nm">' + esc(p.name) + '</span><span class="xc-meta">' + pos(p.group) + '</span>'
            + '<span class="xc-amt" data-amt>' + (p.fee == null ? '시세 모름' : (buy ? '' : '+') + money(p.fee)) + '<small> · ' + (p.wage == null ? '주급 모름' : (buy ? '주급 ' : '비는 주급 ') + money(p.wage) + '/주') + '</small></span>'
            + '<button type="button" data-rm data-xcremove="' + esc(p.key) + '" aria-label="' + esc(p.name) + ' 빼기">✕</button></div>';
        }).join('')
        + '<div class="xc-pick"><select data-xcpick aria-label="' + label + ' 선수 선택"' + disabled + '>' + (prompt ? '<option value="">' + prompt + '</option>' : options.map(function (k) {
          var p = R.by[side][k];
          return '<option value="' + esc(k) + '">' + esc(p.name) + ' · ' + pos((p.groups || [])[0]) + (buy ? ' · ' + esc(R.stages[R.board[k].st]) : '') + '</option>';
        }).join('')) + '</select><button class="xc-add" type="button" data-xcadd aria-label="' + label + ' 담기"' + disabled + '>＋ 담기</button></div></div>';
    }
    function row(k, label, text) {
      var data = R[k];
      return '<div class="xc-r" data-k="' + k + '" data-lv="' + data.lv + '"><em>' + label + (data.missing ? ' · 미확인 ' + data.missing + '명 제외' : '') + '</em><b class="xc-val">' + text + '</b></div>';
    }
    function left(x) { return x.left == null ? '예산 미확인' : money(x.left); }
    xaiCss();
    return '<div class="xc' + (R.items.buy.length || R.items.sell.length ? '' : ' empty') + '" data-xcsave="' + esc(Y.careerKey(d, 'xcart')) + '">'
      + (R.notice ? '<p role="status">' + esc(R.notice) + '</p>' : '') + column('buy') + column('sell')
      + '<div class="xc-res" aria-live="polite">' + row('fee', '남은 이적 예산', left(R.fee)) + row('wage', '주급 여유(주)', left(R.wage))
      + row('depth', '자리 두께', R.depth.groups.slice().sort(function (a, b) { return R.depth.counts[a] - R.depth.counts[b]; }).map(function (g) { return pos(g) + ' ' + R.depth.counts[g] + '명'; }).join(' · ') || '변동 없음')
      + '</div></div>';
  }
  api.cart = function (d) {
    if (busy(d)) return '';
    var wait = false;
    ['warroom', 'dbuy'].forEach(function (name) {
      if (Y.mods[name]) return;
      wait = true;
      Y.loadMod(name, function () {
        if (Y.mods.warroom && Y.mods.dbuy && Y.mods.kit && Y.state.view === 'market' && !busy(Y.state.data)) Y.mods.kit.finPaint();
      });
    });
    return wait ? '' : xcHtml(d, xcModel(d));
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-xcadd],[data-xcremove]');
    if (!b || b.disabled) return;
    var d = Y.state.data, root = b.closest('.xc'), col = b.closest('.xc-col');
    if (!col || !root || busy(d) || root.getAttribute('data-xcsave') !== Y.careerKey(d, 'xcart')) return;
    var remove = b.hasAttribute('data-xcremove');
    var action = { side: col.getAttribute('data-side'), remove: remove, key: remove ? b.getAttribute('data-xcremove') : col.querySelector('[data-xcpick]').value };
    root.outerHTML = xcHtml(d, xcModel(d, action));
  });

  // X2 · One sorted pool per position and one read-only sell review per contract card.
  // The original squad objects also identify the player, including namesakes.
  function xwPeers(d) {
    var byPlayer = new Map(), groups = Object.create(null), renew = new Set();
    (d.squad || []).forEach(function (p) {
      if (!p || p.loanedIn || p.mine === false) return;
      var pos = p.pos && Y.dkPos(p.pos), g = p.keeper ? 'GK' : p.group || (Y.SC_DK2G ? Y.SC_DK2G[pos] : pos);
      byPlayer.set(p, g);
      if (g && +p.wage > 0 && isFinite(+p.wage)) (groups[g] || (groups[g] = [])).push(p);
    });
    Object.keys(groups).forEach(function (g) { groups[g].sort(function (a, b) { return a.wage - b.wage; }); });
    var db = Y.mods.dbuy;
    if (db && db.sellRows) db.sellRows(d, true).rows.forEach(function (r) { if (r.lab[0] === 'renew') renew.add(r.p); });
    return { byPlayer: byPlayer, groups: groups, renew: renew };
  }
  function xwChip(d, p, pool) {
    if (!(+p.wage > 0) || !isFinite(+p.wage)) return '';
    var peers = (pool.groups[pool.byPlayer.get(p)] || []).filter(function (q) { return q !== p; });
    if (peers.length < 3) return '';
    var near = peers.filter(function (q) { return p.rating > 0 && q.rating > 0 && Math.abs(p.rating - q.rating) <= 0.3 + 1e-9; });
    var list = near.length >= 3 ? near : peers;
    function pct(k) {
      var x = k * (list.length - 1), i = Math.floor(x);
      return +list[i].wage + (list[Math.ceil(x)].wage - list[i].wage) * (x - i);
    }
    function pay(v) {
      var s = Y.money ? Y.money(v, d) : Y.moneyRawD(v);
      return /^£/.test(s) && v % 1000 ? '£' + Math.round(v).toLocaleString('en-GB') : s;
    }
    var lo = pct(0.25), hi = pct(0.75), lv = p.wage < lo ? 'low' : p.wage > hi ? 'high' : 'fair';
    var tip = '우리 팀 같은 자리 ' + (list === near ? '평점 ±0.3 이내 ' : '전체 ') + list.length + '명 · 주급 25~75% · 현재 ' + pay(+p.wage);
    xaiCss();
    var a0 = Math.min(lo, +p.wage) * 0.8, a1 = Math.max(hi, +p.wage) * 1.1, at = function (v) { return a1 > a0 ? Math.round((v - a0) / (a1 - a0) * 100) : 50; };
    return '<span class="xw-band" data-lv="' + lv + '" title="' + esc(tip) + '"><i class="xw-bar" style="--lo:' + at(lo) + '%;--hi:' + at(hi) + '%;--now:' + at(+p.wage) + '%"><i class="xw-rng"></i><i class="xw-dot"></i></i><em>적정 주급 ' + esc(pay(lo)) + ' ~ ' + esc(pay(hi))
      + (lv === 'low' ? ' · 올려 줘야 할 수도' : lv === 'high' ? ' · 줄일 여지' : '') + (p.age >= 31 ? ' · 짧은 계약 권장' : '') + '</em></span>';
  }
  api.band = function (d, p, cache, hint, warning) {
    if (busy(d) || !p || p.loanedIn) return '';
    var days = Y.daysBetween(d.gameDate, p.contract);
    if (days == null || days < 0 || days > 365) return '';
    if (!Y.mods.dbuy && Y.modPiece) return Y.modPiece('dbuy', 'contractHint', [d, p, cache, hint, warning]);
    cache = cache || {};
    var pool = cache.pool || (cache.pool = xwPeers(d));
    if (!pool.byPlayer.has(p)) return '';
    var chip = xwChip(d, p, pool);
    if (pool.renew.has(p)) {
      if (!warning) hint = '재계약 먼저';
      else if (!warning.no) hint = '⚠️ FM: 계약 끝나면 떠날 생각 · 재계약 먼저';
      else hint += ' · 팔 때 체크 기준은 재계약 먼저';
    } else if (chip && !warning && p.age >= 31) hint = '';
    // Fable: .dc-row .dc-hint is hidden under 야고비 6 (mod-deep) → the band sits next to it in its own row
    var go = /^[1-9]\d{0,18}$/.test(p.id) && days>0 ? '<button class="ghost sm" type="button" data-slp-keep="' + p.id + '" data-slp-owner="' + esc(JSON.stringify([d.career,d.club,d.season,d.gameDate])) + '">매각 손익분기 ▸</button>' : '';
    return chip || go ? '<span class="xw-row">' + chip + (hint ? '<small>' + esc(hint) + '</small>' : '') + go + '</span>' : hint ? '<span class="dc-hint">' + esc(hint) + '</span>' : '';
  };

  document.addEventListener('click',function(e){
    const b=e.target.closest?.('[data-slp-keep]'); if(!b)return;
    e.preventDefault();e.stopImmediatePropagation();
    const d=Y.state.data;
    if(busy(d)||Y.state.noClub||b.dataset.slpOwner!==JSON.stringify([d.career,d.club,d.season,d.gameDate]))return;
    const p=(d.squad||[]).find(x=>String(x?.id)===b.dataset.slpKeep); if(!p)return;
    Y.state.slpKeep=[b.dataset.slpOwner,String(p.id),p.keeper?'GK':p.pos&&Y.dkPos(p.pos)];
    Y.navGo('scout@evidence');
  },true);

  // X3. One record per career, shared by 홈, 시장 현황 and the existing daily desk tick.
  // The window name is stable even if an FM inbox message corrects its closing date.
  var xdFallback = null;
  function xdSave(a) {
    // A full localStorage must not send a fresh note on every repaint.
    xdFallback = Y.saveJson(a.k, a.s) === false ? a : null;
  }
  function xdWindow(d) {
    if (!d || !d.gameDate || d.archive || (Y.state && Y.state.noClub) || busy(d)) return null;
    var w = Y.wrWindow(d);
    if (!w || !w.open || (w.left !== 1 && w.left !== 0)) return null;
    var id = String(w.from || w.to || d.gameDate).slice(0, 4) + '|' + (w.n || w.to);
    var k = Y.careerKey(d, 'xdl'), s = Y.loadJson(k, null);
    if (xdFallback && xdFallback.k === k) s = xdFallback.s;
    if (!s || s.win !== id || !Array.isArray(s.days)) s = { win: id, days: [] };
    return { k: k, s: s, day: String(d.gameDate).slice(0, 10), label: w.left ? 'D-1' : 'D-DAY' };
  }
  function xdSummary(d) {
    // scTick promotes a target already in our squad to done. Match that rule without
    // assembling the entire scout pool, or modifying any board entries from 홈.
    var mine = Object.create(null), board = Y.scStore(d).board || {}, m = d.market || {};
    (d.squad || []).forEach(function (p) { if (p && p.name) mine[Y.cleanName(p.name)] = true; });
    (m.arrivals || []).forEach(function (t) { if (t && t.player && (!t.date || t.date <= d.gameDate)) mine[Y.cleanName(t.player)] = true; });
    var talks = Object.keys(board).filter(function (k) { var b = board[k]; return b && b.st === 'talk' && !mine[Y.cleanName(b.name)]; }).length;
    var budget = m.transferBudget || (m.transferBudgetRaw != null ? Y.money(m.transferBudgetRaw, d) : '미확인');
    return '협상 중 ' + talks + '명 · 들어온 제안 ' + Y.offersOf(d).length + '건 · 남은 예산 ' + budget;
  }
  function xdShow(d, draw) {
    var a = xdWindow(d); if (!a) return '';
    var fresh = a.s.days.indexOf(a.day) < 0;
    if (!fresh && (!draw || a.s.closed)) return '';
    var summary = xdSummary(d);
    if (fresh) {
      a.s.days.push(a.day);
      xdSave(a);
      Y.noteOut('⏰', '이적시장 마감 ' + a.label, summary, 'market');
    }
    if (!draw || a.s.closed) return '';
    xaiCss();
    return '<div class="xd-strip" data-d="' + (/DAY/.test(a.label) ? 0 : 1) + '"><b class="xd-d">마감 ' + a.label + '</b><span class="xd-mid"><span class="xd-facts">' + summary.split(' · ').map(function (f) { return '<span class="xd-f">' + esc(f) + '</span>'; }).join('<span class="xd-sep"> · </span>') + '</span></span>'
      + '<button type="button" class="xd-go" data-xdgo>이적 작전실 →</button>'
      + '<button type="button" class="xd-x" data-xdclose="' + esc(a.s.win) + '" aria-label="이번 이적시장 동안 마감 띠 닫기">✕</button></div>';
  }
  function xdDismiss(d, id) {
    var a = xdWindow(d); if (!a || (id && a.s.win !== id)) return false;
    a.s.closed = true;
    xdSave(a);
    return true;
  }
  api.strip = function (d) { return xdShow(d, true); };
  api.deadline = function (d) { return xdShow(d, false); };
  api.dismiss = xdDismiss;
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-xdclose],[data-xdgo]');
    if (!b || busy(Y.state.data)) return;
    if (b.hasAttribute('data-xdclose')) {
      if (xdDismiss(Y.state.data, b.getAttribute('data-xdclose'))) {
        [].forEach.call(document.querySelectorAll('.xd-strip'), function (el) { el.remove(); });
      }
      return;
    }
    Y.navGo('market');
    Y.loadMod('warroom', function () {
      if (Y.state.view !== 'market' || busy(Y.state.data)) return;
      var box = document.querySelector('#view-market .wr');
      if (box) box.scrollIntoView({ block: 'start' });
    });
  });

  // X4. Only the selected slot's ranking adds chips. Do not change the shared ranks, percentiles or pitch.
  function xhCount(n) { return (typeof n === 'number' || typeof n === 'string' && n.trim()) && isFinite(+n) && +n >= 0 ? +n : null; }
  function xhPlayed(d, raw, club, id) {
    var n = xhCount(raw.clubPlayed != null ? raw.clubPlayed : raw.leaguePlayed);
    if (n != null) return n;
    var T = d.table || [], byName = null;
    for (var i = 0; i < T.length; i++) {
      var t = T[i]; if (!t) continue;
      var tid = t.clubId != null ? t.clubId : t.logo;
      if (id > 0 && tid > 0) { if (String(tid) === String(id)) return xhCount(t.played); }
      else if (club && t.team === club) byName = xhCount(t.played);
    }
    return byName;
  }
  function xhWhy(d, r, world) {
    var pl = r && r.pl, raw = pl && pl.raw;
    if (!raw || pl.mine || xhCount(r.up) == null) return '';
    var club = raw.club || pl.club, id = raw.clubId || pl.clubId;
    if ((!club && !(id > 0)) || /팀\s*없음|무소속|free\s*agent|자유\s*계약/i.test(club || '')) return '';
    // scMk defaults missing minutes to 0. Only trust the source, including an overlapping 🌍 row at this club.
    if (world && world[pl.key]) {
      var w = world[pl.key];
      if (id && w.clubId ? String(id) === String(w.clubId) : club && w.club === club) {
        if (raw.minutes == null) raw = w;
        else if (raw.clubPlayed == null && raw.leaguePlayed == null && w.clubPlayed != null) raw = Object.assign({}, raw, { clubPlayed: w.clubPlayed });
      }
    }
    var mins = xhCount(raw.minutes); if (mins == null) return '';
    var date = raw.world && Y.scWorldMeta ? (Y.scWorldMeta(d) || {}).date : pl.old;
    if (date && date !== '?' && d.season && Y.lfSeasonOf && Y.lfSeasonOf(date) !== d.season) return '';
    var played = xhPlayed(d, raw, club, id);
    if (played != null) return played > 0 && mins < played * 90 * 0.30 ? '소속팀 리그 ' + played + '경기 · ' + mins + '분 출전 (가능 시간의 30% 미만)' : '';
    var s = d.status || {}, p = xhCount(s.played), left = xhCount(s.remaining), apps = xhCount(raw.apps);
    var half = p != null && left != null ? p > 0 && p >= left : !!d.seasonComplete;
    return half && apps != null && apps <= 5 ? '소속팀 경기 수 미확인 · 시즌 절반 경과 · ' + apps + '경기 ' + mins + '분 출전' : '';
  }
  api.hungry = function (d, r) { return !busy(d) && !!xhWhy(d, r); };
  api.hungryRank = function (d, slot, rows, purpose) {
    if (busy(d) || !slot || !rows.length) return rows;
    var now = null, world = null, out = [];
    // 가성비 and 임대 already carry the 'now' comparison. A prospect's future score is never a starter comparison.
    if (purpose === 'future' || purpose === 'resale') {
      now = Object.create(null);
      Y.scRank(d, slot, 'now').forEach(function (r) { now[r.pl.key] = r; });
    }
    rows.forEach(function (r) {
      var pl = r.pl;
      if (!world && pl.src && pl.src.world && pl.raw && !pl.raw.world && Y.scWorldRows && Y.scId) {
        world = Object.create(null);
        (Y.scWorldRows(d) || []).forEach(function (w) { world[Y.scId(w)] = w; });
      }
      var why = xhWhy(d, now ? now[pl.key] : r, world);
      if (why) out.push(Object.assign({}, r, { ev: Object.assign({}, r.ev, { xhChip: ['xh-chip', '🍯 출전 기근', why + ' · 지금 주전감 점수가 이 자리 주전 이상'] }) }));
      else if (!Y.state.scHungry) out.push(r);
    });
    return out;
  };
  api.hungryButton = function (d, n) {
    if (busy(d)) return '';
    // On a cold load the initial list has already painted without chips. Redraw once via modPiece's onload.
    if (n == null) { if (Y.state.view === 'scout' && Y.state.scTab === 'rank') Y.renderScout(); return ''; }
    var on = !!Y.state.scHungry;
    return '<button type="button" class="ghost sc-undb' + (on ? ' on' : '') + '" data-xhonly aria-pressed="' + on + '" title="소속팀에서 적게 뛰면서 지금 주전감 점수가 이 자리 주전 이상인 선수">🍯 출전 기근만 ' + n + '</button>';
  };
  api.hungryWorld = function (d) {
    return busy(d) ? '' : '<button type="button" class="ghost" data-xhonly="world">🍯 출전 기근만 자리별로 보기 →</button>';
  };
  api.hungryToggle = function (d, origin) {
    if (busy(d)) return;
    var s = Y.state;
    if (origin === 'world') {
      s.scTab = 'rank'; s.scPurpose = 'now'; s.scUnder = false; if (s.scQ) s.scQ.rank = false;
      s.scHungry = true; s.scAnsPrev = null;
    } else s.scHungry = !s.scHungry;
    s.scMore = false;
  };

  Y.mods.xai = api;
})();
