/* Yagobi — 🆓 자유계약 (freeag-v1, jacob 12-31 "지금 자계나 곧 자계될 애들 · 보스만 룰까지"): one page in 스카우팅 for men who cost no fee.
   Four groups by the one rule in app.js (scPre): 소속 팀 없음 · 지금 사전 계약 · 곧 열려요 (abroad, six months) · 같은 나라 구단 (England, last month).
   추천도 = 실력 40 + 필요한 자리 25 + 올 가능성 20 + 돈 15, from numbers the scouting screens already work out (scBest, scReach, wages);
   a man whose attributes FM has not shown gets a provisional (잠정) score. Reads only what is already here: nothing new is asked of FM,
   nothing runs on the live tick, and 야고비 only shows: signing is done in FM. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.freeag) return;
  var S = Y.state, esc = Y.esc, DAY = 864e5, CAP = { free: 4, pre: 4, soon: 4, dom: 3, unk: 2 }, HORIZON = 365;
  var U = { career: '', pos: 'ALL', sort: 'score', sel: null, all: {} };
  var G = {
    free: ['지금 자유계약', '소속 팀이 없어서 오늘 계약하면 바로 합류', 'g'],
    pre: ['지금 사전 계약', '오늘 합의하고, 계약이 끝나면 이적료 없이 합류', 'b'],
    soon: ['곧 열려요', '계약이 끝나기 6개월 전부터', 'y'],
    dom: ['같은 나라 구단', '잉글랜드 안에서는 마지막 한 달부터', 's'],
    unk: ['구단 나라 모름', '해외 구단이면 6개월 전, 잉글랜드 구단이면 한 달 전부터', 's']
  }, ORDER = ['free', 'pre', 'soon', 'dom', 'unk'];
  var POS = [['ALL', '전체'], ['GK', 'GK'], ['CB', '센터백'], ['FB', '풀백'], ['DM,CM,AM', '중앙 미드'], ['W', '윙'], ['ST', '공격수']];
  var PARTS = [['실력', 40], ['필요한 자리', 25], ['올 가능성', 20], ['돈', 15]];

  function css() {
    if (document.getElementById('freeag-css')) return;
    var l = document.createElement('link'); l.id = 'freeag-css'; l.rel = 'stylesheet';
    l.href = '/v6-freeag.css?' + VER; document.head.appendChild(l);
  }
  var VER = (document.currentScript && document.currentScript.src.split('?')[1]) || '';
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function day(t, now) { var x = new Date(t), y = x.getUTCFullYear(); return (now != null && new Date(now).getUTCFullYear() !== y ? y + '년 ' : '') + (x.getUTCMonth() + 1) + '월 ' + x.getUTCDate() + '일'; }
  function today(d) { return Date.parse(String(d.gameDate || '').slice(0, 10) + 'T00:00:00Z'); }
  function num(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  // ── 추천도 ──
  function level(v) { return v >= 85 ? ['꼭 잡기', 'g'] : v >= 70 ? ['추천', 'b'] : v >= 55 ? ['볼 만함', 'y'] : ['뒤로', 's']; }
  // A possible agreement under scPre is evaluated at the existing free
  // transfer date. Only a fee-paying move calls for a second budget check.
  function transferBudget(d) {
    const m = d.market || {}, shown = Y.parseMoney(m.transferBudget);
    if (Number.isFinite(shown)) return Math.max(0, shown);
    if (m.transferBudgetRaw == null || !Number.isFinite(+m.transferBudgetRaw)) return null;
    const factor = Y.moneyRate?.(d);
    if (factor > 0) return Math.max(0, m.transferBudgetRaw * factor);
    // Do not mix unconverted raw money with displayed player values.
    return +m.transferBudgetRaw <= 0 ? 0 : null;
  }
  function moneyPoints(amount,left) {
    if (!(amount > 0) || left == null || !Number.isFinite(+left)) return 9;
    return amount <= left * .5 ? 15 : amount <= +left ? 12 : 4;
  }
  // Our one-year warning uses the end of the current contract.
  // The separate pre-contract clock below still starts on the opening day.
  function endsThisYear(d,p) {
    if (!p?.contract || p.loanedIn) return false;
    const left = Date.parse(p.contract) - Date.parse(d.gameDate);
    return left >= 0 && left <= HORIZON * DAY;
  }
  function score(d, pl, pre, best, slot, reach = Y.scReach(d,pl), budget = pre ? null : transferBudget(d)) {
    const ev = best.ev, tmp = !pl.attrs || !!ev.wb || ev.fit == null;
    const t = ev.wb && ev.pre != null ? ev.pre : ev.total;
    const skill = 40 * clamp((t - 30) / 50, 0, 1);
    const ends = (slot?.st || []).some(p => endsThisYear(d,p));
    const need = (slot?.lv === 'bad' ? 15 : slot?.lv === 'warn' ? 10 : 4) +
      (ends ? 5 : 0) + (best.up >= 5 ? 5 : best.up > 0 ? 3 : 0);
    const come = (!reach || reach.unk ? 11 : [18, 10, 3][reach.lv]) + (pre?.k === 'free' ? 2 : 0);
    const pay = moneyPoints(pl.wage, d.market?.wageLeftRaw);
    const cash = pre ? pay - (pre.comp ? 3 : 0) : (pay + moneyPoints(pl.value,budget)) / 2;
    const c = [skill, Math.min(25, need), Math.min(20, come), Math.max(0, cash)].map(Math.round);
    return { c, v: c[0] + c[1] + c[2] + c[3], tmp, ends };
  }

  // One score per player for every list and both views. No row is written
  // to the save. A new club, scan or season supplies a fresh scModel.
  const cache = new WeakMap();
  function near(dd) { return dd <= 0 ? 0 : dd <= 31 ? 1 : 2; }
  function model(d, M, slots) {
    const prefs = S.scS || Y.scStore(d), lab = prefs.form === 'lab' && Y.mods.scoutx?.lab(d);
    const sig = JSON.stringify([d.gameDate, d.club, prefs.form, prefs.roles, d.market?.wageLeftRaw,
      d.market?.transferBudget, d.market?.transferBudgetRaw, slots.map(s =>
        [s.k, s.n, s.lv, s.st.map(p => [p?.id || p?.name, p?.contract, p?.loanedIn])])]);
    const old = cache.get(M);
    if (old && old.sig === sig && old.lab === lab) return old.result;
    // scBest's key already covers purpose and selected roles, but not a
    // formation change on the very same FM day.
    if (old && S.scBestC?.M === M) S.scBestC = null;
    const best = Y.scBest(d,'now') || {}, by = new Map(), index = new Map(), budget = transferBudget(d);
    for (const slot of slots) if (!by.has(slot.k)) by.set(slot.k,slot);
    function row(pl) {
      if (!pl || pl.mine) return null;
      if (index.has(pl.key)) return index.get(pl.key);
      let pre = !pl.moved && !pl.agreed && !pl.old && Y.scPre(d,pl) || null;
      if (pre && pre.k !== 'free' && pre.dd > HORIZON) pre = null;
      let b = best[pl.key];
      if (!b) {
        // A blind player never fills an adjacent position. When our current
        // shape omits his group, show him without inventing a starter or gap.
        const slot = slots.find(s => pl.groups.includes(s.group)), group = slot?.group || pl.groups[0];
        const key = slot?.k || ({DM:'CDM',AM:'CAM'})[group] || group;
        const rk = (lab && lab.ip(key)) || prefs.roles?.[key];
        const ev = group ? Y.scEval(d,M,pl,group,rk,'now') : {total:0,fit:null,flags:[]};
        b = { ev, group, slot:key || '', up:null };
      }
      const slot = by.get(b.slot) || null, rch = Y.scReach(d,pl);
      const r = { pl, b, slot, pre, s:score(d,pl,pre,b,slot,rch,budget), rch };
      index.set(pl.key,r);
      return r;
    }
    const rows = M.list.map(row).filter(Boolean).sort((a,b) =>
      b.s.v - a.s.v || Number(a.s.tmp) - Number(b.s.tmp) || b.b.ev.total - a.b.ev.total);
    const now = today(d), own = M.mine.map(function (x) {
      if (!endsThisYear(d,x.raw)) return null;
      const end = Date.parse(String(x.raw.contract).slice(0,10) + 'T00:00:00Z');
      var p = Y.scPre(d, { raw: { contract: x.raw.contract, club: '-', division: '-' }, age: x.age });   // '-' = any club abroad: the first who may come
      return p ? { x, dd: p.dd, open: p.open, end } : null;
    }).filter(Boolean).sort(function (a, b) { return near(a.dd) - near(b.dd) || (b.x.minutes || 0) - (a.x.minutes || 0); });
    // scBest already indexes eligible positions, including the adjacent
    // ones. Reuse the same fit on the tactics board, without scoring again.
    const result = { rows, free:rows.filter(r => r.pre), own, now, row,
      forGroup:(pl,group)=>best[pl.key+'|'+group] };
    cache.set(M,{sig,lab,result});
    return result;
  }
  function build(d,M,slots) {
    const D = model(d,M,slots);
    return {rows:D.free, own:D.own};
  }

  // The ranking may already use a role fit, but a public FM interval
  // must never become an exact number in the player's file or change log.
  const valid = n => Number.isInteger(n) && n >= 1 && n <= 20;
  function interval(pl,key) {
    if (!pl) return null;
    const raw = pl.raw || pl;
    for (const ranges of [pl.attrR,raw.attrR,raw.arng]) {
      if (!ranges || !Object.hasOwn(ranges,key)) continue;
      const r = ranges[key];
      return Array.isArray(r) && r.length === 2 && valid(r[0]) && valid(r[1]) && r[0] <= r[1] ? r : null;
    }
    const v = pl.attrs?.[key] ?? raw.attrs?.[key];
    return valid(v) ? [v,v] : null;
  }
  function verdict(a,b) {
    if (a && b) {
      if (a[0] > b[1]) return '앞섬';
      if (a[1] < b[0]) return '뒤짐';
      if (a[0] === a[1] && b[0] === b[1] && a[0] === b[0]) return '같음';
    }
    return '아직 몰라요';
  }
  function attributes(d,pl,slot,starter = slot?.st?.[0],as) {
    if (!pl) return [];
    const prefs = S.scS || Y.scStore(d), group = slot?.group || pl.groups?.[0];
    const lab = prefs.form === 'lab' && Y.mods.scoutx?.lab(d);
    const role = as || (lab && lab.ip(slot?.k)) || prefs.roles?.[slot?.k] ||
      Y.scBestRole(pl,group)?.key || (starter && Y.scBestRole(starter,group)?.key);
    const core = Y.SC_ROLES[role]?.[3];
    if (!Array.isArray(core)) return [];
    return core.map(key => {
      const a = interval(pl,key), b = interval(starter,key);
      const label = Y.attrKo(key), result = verdict(a,b);
      const hint = result === '아직 몰라요' && a && b && b[1] < 20 && a[1] > b[1]
        ? Y.jos(label,'이','가') + ' ' + (b[1]+1) + ' 이상이면 주전보다 좋아요.' : '';
      return {key,label,role,candidate:a,starter:b,verdict:result,hint};
    });
  }
  function rangeText(r) {
    return r ? r[0] === r[1] ? String(r[0]) : r.join('~') : '모름';
  }
  function attrStyle() {
    if (document.getElementById('sm-attr-style')) return;
    const st = document.createElement('style'); st.id = 'sm-attr-style';
    st.textContent =
      '.sm-attr{font-size:13px;color:var(--sm-text);line-height:1.5;overflow-wrap:anywhere}' +
      '.sm-attr .sm-attr-h{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 10px;margin-bottom:5px;font-size:14px}' +
      '.sm-attr .sm-attr-h span,.sm-attr .sm-attr-note{font-size:13px;color:var(--sm-muted)}' +
      '.sm-attr .sm-attr-hint{border-left:3px solid var(--sm-accent);background:var(--sm-soft);padding:6px 9px;margin:6px 0}' +
      '.sm-attr-row{margin:10px 0;display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:4px 10px;font-variant-numeric:tabular-nums}' +
      '.sm-attr-row .sm-attr-result{min-width:5.5em;text-align:right;font-weight:650}' +
      '.sm-attr-meter{display:block;position:relative;grid-column:1/-1;height:8px;background:var(--sm-soft);border-radius:4px;box-shadow:inset 0 0 0 1px var(--sm-line);margin-inline:2px}' +
      '.sm-attr-meter>i{position:absolute;top:0;height:100%;background:var(--sm-accent);border-radius:3px 0 0 3px}' +
      '.sm-attr-meter>i.sm-attr-band{border-radius:0 3px 3px 0;background:repeating-linear-gradient(120deg,var(--sm-accent) 0 2px,transparent 2px 5px)}' +
      '.sm-attr-meter>i.sm-attr-ref{box-sizing:border-box;border:1px solid #27364a;top:-2px;height:12px;border-radius:2px;background:#ffffffb8;box-shadow:inset 1px 0 #fff,inset -1px 0 #fff}';
    document.head.appendChild(st);
  }
  function attrHtml(d,pl,slot,starter = slot?.st?.[0]) {
    const data = attributes(d,pl,slot,starter);
    if (!data.length) return '<div class="sm-attr">역할을 고르면 핵심 능력치를 견줄 수 있어요.</div>';
    attrStyle();
    const hint = data.find(x => x.hint);
    return '<section class="sm-attr"><div class="sm-attr-h"><strong>핵심 능력치</strong><span>' +
      esc(Y.SC_ROLES[data[0].role][0]) + '</span></div>' +
      (hint ? '<div class="sm-attr-hint">' + esc(hint.hint) + '</div>' : '') +
      '<div class="sm-attr-note">' + (starter ? '후보 / 주전 ' + esc(starter.name || '') + ' · 빗금은 후보 범위, 흰색은 주전이에요.' :
        '이 자리의 주전은 아직 몰라요. 빗금은 후보의 공개 범위예요.') + '</div>' +
      data.map(x => {
        const a = x.candidate, b = x.starter;
        const bar = a ? '<i style="left:0;width:' + a[0]*5 + '%"></i>' +
          (a[1] > a[0] ? '<i class="sm-attr-band" style="left:' + a[0]*5 + '%;width:' + (a[1]-a[0])*5 + '%"></i>' : '') : '';
        const ref = b ? '<i class="sm-attr-ref" style="left:calc(' + b[0]*5 + '% - 2px);width:calc(' + (b[1]-b[0])*5 + '% + 4px)"></i>' : '';
        return '<div class="sm-attr-row"><span>' + esc(x.label) + '</span><span>' + rangeText(a) + ' / ' + rangeText(b) +
          '</span><span class="sm-attr-result">' + x.verdict + '</span>' +
          (bar || ref ? '<div class="sm-attr-meter" aria-hidden="true">' + bar + ref + '</div>' : '') + '</div>';
      }).join('') + '</section>';
  }

  // ── pieces ──
  function posKo(k) { return Y.DK_KO[k] || k; }
  function when(r, now) {
    var p = r.pre;
    if (p.k === 'free') return ['오늘 계약', '바로 합류'];
    if (p.k === 'pre') return ['오늘 합의', day(p.join, now) + ' 합류'];
    if (p.k === 'unk' && p.dd <= 0) return ['FM에서 확인', '늦어도 ' + day(p.home1, now) + '부터'];
    return ['D-' + p.dd, day(p.open, now) + '부터'];
  }
  function badge(r) { var l = level(r.s.v); return '<span class="fa-sc ' + l[1] + (r.s.tmp ? ' tmp' : '') + '"><b>' + r.s.v + '</b><small>' + (r.s.tmp ? '잠정' : l[0]) + '</small></span>'; }
  function wage(pl) { var t = pl.wageOdd ? '' : Y.scWageText(pl); return t && !/^[–—-]$/.test(t) ? t.replace(/\s*p\/w$/i, '') : ''; }
  function sub(r) { var pl = r.pl; return [pl.age ? pl.age + '세' : '', posKo(r.b.slot), r.pre.k === 'free' ? '소속 팀 없음' : pl.club || ''].filter(Boolean).map(esc).join(' · '); }
  function why(r) {
    var w = [posKo(r.b.slot)];
    if (r.s.ends) w.push('주전 계약이 끝나는 자리'); else if (r.slot && r.slot.lv === 'bad') w.push('급한 자리'); else if (r.b.up >= 5) w.push('주전보다 좋음'); else if (r.slot && r.slot.lv === 'warn') w.push('보강하면 좋은 자리'); else w.push(r.s.tmp ? '성적으로 찾음' : '백업 후보');
    return w.join(' · ');
  }
  function top3(L, now) {
    if (!L.length) return '';
    return '<div class="fa-top">' + L.slice(0, 3).map(function (r, i) {
      var w = when(r, now);
      return '<button type="button" class="fa-c' + (i ? '' : ' one') + '" data-fasel="' + esc(r.pl.key) + '"><em>' + (i + 1) + '</em>' + badge(r) + '<span class="x"><b>' + esc(r.pl.name) + '</b><small>' + esc(why(r)) + '</small></span><span class="fa-w ' + G[r.pre.k][2] + '"><b>' + w[0] + '</b><small>' + w[1] + '</small></span></button>';
    }).join('') + '</div>';
  }
  function tiles(by, own) {
    var near = function (L) { var f = L.slice().sort(function (a, b) { return a.pre.dd - b.pre.dd; })[0]; return f ? '가장 빠른 날 D-' + Math.max(0, f.pre.dd) : ''; };
    var t = function (k, sub) { var L = by[k] || []; return '<div class="fa-tile ' + G[k][2] + '"><strong>' + L.length + '</strong><div><b>' + G[k][0] + '</b><small>' + (L.length ? sub(L) : '지금은 없어요') + '</small></div></div>'; };
    var hot = own.filter(function (o) { return o.dd <= 31; }), live = hot.some(function (o) { return o.dd <= 0; });
    return '<div class="fa-tiles">' + t('free', function () { return '이적시장이 닫혀도 가능'; }) + t('pre', function () { return '합의는 오늘, 합류는 나중'; }) + t('soon', near) + (by.eng ? t('dom', near) : '')
      + '<div class="fa-tile r"><strong>' + hot.length + '</strong><div><b>뺏길 위험 선수</b><small>' + (!hot.length ? '한 달 안에는 없어요' : live ? '해외 구단이 연락 가능' : 'D-' + Math.min.apply(null, hot.map(function (o) { return o.dd; })) + '부터 해외에 열림') + '</small></div></div></div>';
  }
  function first(L) { return L.filter(function (r) { return (r.pre.k === 'free' || r.pre.k === 'pre') && r.s.v >= 70 && !r.s.tmp; })[0]; }
  function lead(L, own, now) {
    var a = first(L);
    if (a) {
      var v = Y.scMoneyText(a.pl), has = /\d/.test(v);
      return box('오늘 할 일', esc(posKo(a.b.slot)) + ' ' + esc(a.pl.name) + ' 선수에게 먼저 연락해 보세요', a.pre.k === 'free' ? '소속 팀이 없어서 이적료 없이 바로 데려올 수 있어요.' : (has ? '지금 사면 ' + esc(v) + ', ' : '') + '오늘 합의하면 이적료 없이 ' + day(a.pre.join, now) + '에 와요.', '<button type="button" class="ez-primary" data-fasel="' + esc(a.pl.key) + '">이유 보기</button>');
    }
    var N = L.filter(function (r) { return r.pre.k === 'soon' || r.pre.k === 'dom'; }).sort(function (x, y) { return x.pre.dd - y.pre.dd; })[0];
    if (N) {
      var same = L.filter(function (r) { return r.pre.k === N.pre.k && r.pre.open === N.pre.open; }), o = own.filter(function (x) { return x.open === N.pre.open; })[0];
      return box('가장 가까운 날 · D-' + N.pre.dd, day(N.pre.open, now) + ', ' + (N.pre.k === 'dom' ? '같은 나라' : '다른 나라') + ' 구단 선수 ' + same.length + '명에게 연락할 수 있어요', o ? '같은 날 우리 ' + esc(o.x.name) + ' 선수도 해외 구단에 열려요. 그 전에 재계약부터 정해 주세요.' : '가장 추천하는 선수는 ' + esc(same[0].pl.name) + ' 선수예요.', '<button type="button" class="ez-primary" data-fasel="' + esc(same[0].pl.key) + '">추천 1위 보기</button>');
    }
    return box('오늘 할 일', L.length ? '오늘 서두를 선수는 없어요' : '이적료 없이 데려올 후보가 아직 없어요', L.length ? '아래 명단에서 추천도가 높은 선수부터 보세요.' : '전체 선수를 훑으면 계약이 곧 끝나는 선수를 찾아 줘요.', L.length ? '' : '<button type="button" class="ez-primary" data-sctab="world">전체 선수 훑기</button>');
  }
  function box(a, b, c, btn) { return '<div class="fa-lead"><div><small>' + a + '</small><b>' + b + '</b><span>' + c + '</span></div>' + btn + '</div>'; }
  function filt(hid) {
    return '<div class="fa-filt"><div class="fa-seg" role="group" aria-label="포지션">' + POS.map(function (p) { return '<button type="button" data-fapos="' + p[0] + '"' + (U.pos === p[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + p[1] + '</button>'; }).join('') + '</div>'
      + '<button type="button" class="fa-chip' + (Y.scReachOn() ? ' on' : '') + '" data-screach aria-pressed="' + Y.scReachOn() + '" title="몸값 · 주급 · 리그 수준으로 보아 우리 팀에 오기 어려운 선수를 빼요 (추정)">올 만한 선수만' + (hid ? ' · ' + hid + '명 숨김' : '') + '</button>'
      + '<button type="button" class="fa-chip" data-fasort title="누르면 순서가 바뀌어요">' + (U.sort === 'score' ? '추천순' : '열리는 날짜순') + ' ⇅</button></div>';
  }
  function row(d, r, now, on) {
    var w = when(r, now), pay = wage(r.pl);
    return '<button type="button" class="fa-r' + (on ? ' on' : '') + '" data-fasel="' + esc(r.pl.key) + '" aria-pressed="' + on + '">' + badge(r) + Y.scFace(r.pl, 'face')
      + '<span class="fa-n"><b>' + esc(r.pl.name) + '</b>' + Y.scReachTag(d, r.pl) + '<small>' + sub(r) + '</small></span>'
      + '<span class="fa-w ' + G[r.pre.k][2] + '"><b>' + w[0] + '</b><small>' + w[1] + '</small></span>'
      + '<span class="fa-m"><b>' + (r.pre.comp ? '보상금 가능' : '이적료 0') + '</b><small>' + (pay ? '주급 ' + esc(pay) : '주급 모름') + '</small></span></button>';
  }
  function list(d, by, now, sel) {
    var h = ORDER.map(function (k) {
      var L = by[k] || []; if (!L.length) return '';
      if (U.sort === 'date') L = L.slice().sort(function (a, b) { return a.pre.dd - b.pre.dd || b.s.v - a.s.v; });
      var T = U.all[k] ? L.slice(0, 60) : L.slice(0, CAP[k]); if (sel && sel.pre.k === k && T.indexOf(sel) < 0) T[T.length - 1] = sel;
      return '<div class="fa-gh ' + G[k][2] + '"><b>' + G[k][0] + ' ' + L.length + '</b><small>' + G[k][1] + '</small>' + (L.length > CAP[k] ? '<button type="button" data-faall="' + k + '">' + (U.all[k] ? '접기' : (L.length - CAP[k]) + '명 더 보기') + '</button>' : '') + '</div>' + T.map(function (r) { return row(d, r, now, r === sel); }).join('')
        + (U.all[k] && L.length > 60 ? '<p class="fa-none">추천도가 높은 60명까지 보여요. 포지션을 고르면 더 좁힐 수 있어요.</p>' : '');
    }).join('');
    var no = !(by.free || []).length ? '<p class="fa-none">소속 팀이 없는 선수는 FM의 영입 명단이나 선수 검색에 보이는 선수만 여기에 나와요.</p>' : '';
    return '<div class="fa-c fa-list">' + (h || '<p class="fa-none">이 조건에 맞는 선수가 없어요.</p>') + no + '</div>';
  }
  function line(r, now) {
    var p = r.pre; if (p.k === 'free') return '';
    var op = clamp((p.open - now) / (p.join - now || 1) * 100, 0, 100), mid = op > 0 && p.k !== 'unk';
    return '<div class="fa-line"><div class="fa-bar"><i style="left:' + op + '%;width:' + (100 - op) + '%"></i><u style="left:0"></u>' + (mid ? '<u class="o" style="left:' + op + '%"></u>' : '') + '<u class="j" style="left:100%"></u></div><div class="lb"><span><b>오늘</b>' + day(now) + '</span>'
      + (mid ? '<span class="m" style="left:' + clamp(op, 22, 74) + '%"><b>합의 열림</b>' + day(p.open, now) + '</span>' : '') + '<span class="r"><b>합류</b>' + day(p.join, now) + '</span></div></div>';
  }
  function say(r, now) {
    var p = r.pre;
    if (p.k === 'free') return ['오늘 바로 계약할 수 있어요', '소속 팀이 없어서 이적료도 기다림도 없어요.'];
    if (p.k === 'pre') return ['오늘 바로 합의할 수 있어요', p.home === true ? '같은 잉글랜드 구단이고 계약이 한 달 안에 끝나요.' : p.eng ? (p.home === false ? '다른 나라 구단이고 계약이 6개월 안에 끝나요.' : '계약이 한 달 안에 끝나요.') : '계약이 6개월 안에 끝나요.'];
    if (p.k === 'dom') return [day(p.open, now) + '까지 기다려야 해요', '같은 잉글랜드 구단이라 마지막 한 달부터 연락할 수 있어요.'];
    if (p.k === 'unk') return ['구단 나라를 아직 몰라요', '해외 구단이면 ' + (p.dd <= 0 ? '지금' : day(p.open, now) + '부터') + ', 잉글랜드 구단이면 ' + day(p.home1, now) + '부터예요.'];
    return [day(p.open, now) + '까지 기다려야 해요', (p.eng ? '다른 나라 구단이라 ' : '') + '계약이 끝나기 6개월 전부터 연락할 수 있어요.'];
  }
  function detail(d, r, now) {
    var pl = r.pl, p = r.pre, w = say(r, now), k = esc(pl.key), v = Y.scMoneyText(pl), has = /\d/.test(v), kv = [], left = (d.market || {}).wageLeftRaw, pay = wage(pl), b = Y.scStore(d).board[pl.key];
    var add = function (a, t, c) { kv.push('<div><small>' + a + '</small><b class="' + (c || '') + '">' + t + '</b></div>'); };
    if (pl.minutes) add('이번 시즌', num(pl.minutes) + '분' + (pl.rating ? ' · 평균 평점 ' + pl.rating.toFixed(2) : ''));
    var over = pl.wage > 0 && left != null && pl.wage > +left;
    add('지금 주급', pay ? esc(pay) + (left != null ? over ? ' · 남은 주급을 넘어요' : ' · 남은 주급 안' : '') : '스카우트를 보내면 나와요', pay ? over ? 'bd' : 'ok' : 'wn');
    if (p.k !== 'free' && p.eng) add('보상금', p.comp ? '24세 전이라 붙을 수 있어요' : p.home === true ? '없음 (24세 이상)' : p.home === false ? '없음 (해외 구단)' : 'FM에서 확인', p.comp ? 'wn' : p.home == null ? 'wn' : 'ok');
    if (p.eng && p.home !== true) add('취업 허가', 'FM에서 확인 필요', 'wn');
    if (p.k !== 'free') add('위험', p.k === 'dom' ? '해외 구단은 ' + (now >= mback(p.join) ? '지금도' : day(mback(p.join), now) + '부터') + ' 먼저 합의 가능' : '재계약하거나 다른 팀과 먼저 합의할 수 있음', p.k === 'dom' ? 'bd' : 'wn');
    var fw = !!(Y.mods.follow && Y.mods.follow.isOn(d, 'p', pl.key));
    return '<div class="fa-c fa-det"><div class="fa-dh">' + Y.scFace(pl, 'face') + '<div><b>' + esc(pl.name) + '</b><small>' + [pl.age ? pl.age + '세' : '', posKo(r.b.slot), p.k === 'free' ? '소속 팀 없음' : pl.club || ''].filter(Boolean).map(esc).join(' · ') + '</small></div>' + badge(r) + '</div>'
      + '<div class="fa-say ' + G[p.k][2] + '"><b>' + w[0] + '</b><span>' + w[1] + '</span></div>' + line(r, now)
      + (p.k === 'free' ? '' : '<div class="fa-two"><div><small>지금 사면</small><b>' + (has ? esc(v) : '몸값 모름') + '</b><span>FM이 보여 주는 몸값</span></div><div class="best"><small>' + (p.k === 'pre' ? '오늘 합의하면' : '기다리면') + '</small><b>' + (p.comp ? '보상금만' : '이적료 0') + '</b><span>' + day(p.join, now) + ' 합류</span></div></div>')
      + '<div class="fa-why"><div class="wh"><b>추천도 ' + r.s.v + '</b><small>' + (r.s.tmp ? '능력치를 아직 못 봐서 잠정 점수예요' : '왜 이 점수인지') + '</small></div>' + PARTS.map(function (t, i) { return '<div class="wr"><span>' + t[0] + '</span><i><u style="width:' + r.s.c[i] / t[1] * 100 + '%"></u></i><b>' + r.s.c[i] + '<small>/' + t[1] + '</small></b></div>'; }).join('') + '</div>'
      + '<div class="fa-kv">' + kv.join('') + '</div>'
      + '<div class="fa-btns"><button type="button" class="' + (b ? 'o' : 'ez-primary') + '" data-scadd="' + k + '">' + (b ? '✓ 명단에 있음' : '명단에 담기') + '</button><button type="button" class="o" data-fawatch="' + k + '" aria-pressed="' + fw + '" title="★ 계속 지켜보기에 넣어요. 합의할 수 있는 날이 오거나 재계약하면 알려 줘요">' + (fw ? '✓ 소식 받는 중' : '소식 받기') + '</button><button type="button" class="o" data-scp="' + k + '">선수 창</button></div></div>';
  }
  function mback(join) { var x = new Date(join); return Date.UTC(x.getUTCFullYear(), x.getUTCMonth() - 6, Math.min(x.getUTCDate(), 28)); }
  function months(L, now) {
    var a = new Date(now), y = a.getUTCFullYear(), m = a.getUTCMonth(), n = []; for (var i = 0; i < 12; i++) n.push(0);
    L.forEach(function (r) { if (r.pre.k === 'free' || r.pre.k === 'pre' || r.pre.dd <= 0) return; var o = new Date(r.pre.open), i = (o.getUTCFullYear() - y) * 12 + o.getUTCMonth() - m; if (i >= 0 && i < 12) n[i]++; });
    var mx = Math.max.apply(null, n.concat([1]));
    return '<div class="fa-c"><h4>언제 몰려서 열리나<small>새로 연락할 수 있게 되는 선수 수</small></h4>' + (!n.some(Boolean) ? '<p class="fa-none">1년 안에 새로 열리는 선수가 아직 없어요.</p></div>' : '<div class="fa-mini">' + n.map(function (c, i) { return '<div><b>' + (c || '') + '</b><i class="' + (c ? '' : 'z') + '" style="height:' + (c ? 10 + c / mx * 46 : 3) + 'px"></i><span>' + ((m + i) % 12 + 1) + (c || !i ? '월' : '') + '</span></div>'; }).join('') + '</div></div>');
  }
  function risk(own) {
    return '<div class="fa-c"><h4>뺏길 위험 선수<small>계약이 끝나 가는 우리 선수</small></h4>' + (own.length ? own.slice(0, 4).map(function (o) {
      return '<div class="fa-own">' + Y.scFace(o.x, 'face') + '<div><b>' + esc(o.x.name) + '</b><small>' + [o.x.minutes ? num(o.x.minutes) + '분 출전' : '', day(o.end) + '까지'].filter(Boolean).join(' · ') + '</small></div><span' + (o.dd > 31 ? ' class="far"' : '') + '>' + (o.dd <= 0 ? '지금 위험' : 'D-' + o.dd) + '</span></div>';
    }).join('') + (own.length > 4 ? '<p class="fa-none">그 밖에 ' + (own.length - 4) + '명 · 선수단에서 계약을 볼 수 있어요.</p>' : '') : '<p class="fa-none">계약이 1년 안에 끝나는 선수가 없어요.</p>') + '</div>';
  }
  function rules(eng) {
    var r = [['소속 팀 없음', '언제든']].concat(eng ? [['다른 나라 구단', '끝나기 6개월 전부터'], ['같은 나라 구단', '마지막 한 달부터'], ['같은 나라 · 24세 미만', '보상금이 붙을 수 있음']] : [['계약이 끝나는 선수', '끝나기 6개월 전부터']]);
    return '<div class="fa-c"><h4>보스만 규칙<small>' + (eng ? '우리가 잉글랜드 구단일 때' : '우리 리그 기준') + ' · 추정</small></h4><table class="fa-rule">' + r.map(function (x) { return '<tr><td>' + x[0] + '</td><td><b>' + x[1] + '</b></td></tr>'; }).join('') + '</table><p class="fa-none">실제 협상 가능 여부는 FM 선수 화면에서 확인해 주세요.</p></div>';
  }

  function page(d, M, slots) {
    css();
    var now = today(d), ck = Y.careerKey(d, 'fa'); if (U.career !== ck) U = { career: ck, pos: 'ALL', sort: 'score', sel: null, all: {} };
    if (isNaN(now)) return '<p class="empty">FM 날짜를 읽으면 자유계약 명단이 나와요.</p>';
    var D = build(d, M, slots), RO = Y.scReachOn(), all = D.rows.filter(function (r) { return !RO || !Y.scDream(d, r.pl); }), hid = D.rows.length - all.length;
    var pos = U.pos === 'ALL' ? null : U.pos.split(','), L = pos ? all.filter(function (r) { return r.pl.groups.some(function (g) { return pos.indexOf(g) >= 0; }); }) : all;
    var by = { eng: Y.scEngland(d) }; L.forEach(function (r) { (by[r.pre.k] = by[r.pre.k] || []).push(r); });
    var sel = L.filter(function (r) { return r.pl.key === U.sel; })[0] || first(L) || L[0] || null;   // opens on the man the first line names
    return '<div class="ez fa" data-fa>' + lead(L, D.own, now) + top3(L, now) + tiles(by, D.own) + filt(hid)
      + '<div class="fa-main' + (sel ? '' : ' solo') + '">' + list(d, by, now, sel) + (sel ? detail(d, sel, now) : '') + '</div>'
      + '<div class="fa-three">' + months(L, now) + risk(D.own) + rules(by.eng) + '</div></div>';
  }

  function redraw() { if (S.view === 'scout' && S.scTab === 'timing' && S.data) Y.renderScout(S.data); }
  document.addEventListener('click', function (e) {
    var root = e.target.closest && e.target.closest('[data-fa]'), b; if (!root) return;
    if ((b = e.target.closest('[data-fasel]'))) {
      U.sel = b.getAttribute('data-fasel'); redraw();
      if (!b.classList.contains('fa-r') || window.innerWidth <= 1180) { var t = document.querySelector('[data-fa] .fa-det'); if (t) { var q = t.getBoundingClientRect(); if (q.top < 60 || q.top > window.innerHeight * 0.6) t.scrollIntoView({ block: 'nearest' }); } }
      return;
    }
    if ((b = e.target.closest('[data-fapos]'))) { U.pos = b.getAttribute('data-fapos'); U.sel = null; U.all = {}; redraw(); return; }
    if (e.target.closest('[data-fasort]')) { U.sort = U.sort === 'score' ? 'date' : 'score'; redraw(); return; }
    if ((b = e.target.closest('[data-faall]'))) { var k = b.getAttribute('data-faall'); U.all[k] = !U.all[k]; redraw(); return; }
    if ((b = e.target.closest('[data-fawatch]'))) {
      var key = b.getAttribute('data-fawatch'), d = S.data;
      Y.loadMod('follow', function () {
        var F = Y.mods.follow, x = d && Y.scModel(d).all.filter(function (y) { return y.key === key; })[0]; if (!F || !x) return;
        if (F.isOn(d, 'p', key)) F.unfollow(d, 'p', key); else F.follow(d, 'p', key, { name: x.name, id: x.raw && x.raw.id, club: x.club, clubId: x.clubId, pos: x.pos });
        redraw();
      });
    }
  });

  Y.mods.freeag = {
    badge(d,M,p){
      const r=model(d,M,Y.scSlots(d)).row(p);
      return r?'<b class="sm-score">'+r.s.v+'</b>'+(r.s.tmp?' 잠정':''):'–';
    },
    model, score, groups:G, order:ORDER, parts:PARTS, when, say,
    attributes, verdict, attrHtml, rangeText,
    page: function (d, M, slots) { try { return page(d, M, slots || []); } catch (e) { try { Y.diag('freeag', e); } catch (x) { } return '<p class="empty">자유계약 명단을 만들지 못했어요. 다른 탭을 눌렀다가 다시 열어 주세요.</p>'; } }, _build: build, _score: score };
})();
