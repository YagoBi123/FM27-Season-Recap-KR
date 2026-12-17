/* home3 · opt-in home briefing. No poll, background preload or storage writes. */
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.home3) return;
  const esc = Y.esc;
  let key = '', paint;
  let page = 0, records = false;
  let showAll = false, budget = false;
  function identity(d) { return Y.careerKey(d, 'home3') + '|' + d.club; }
  function current() {
    const s = Y.state, d = s.data;
    return d && d.club && !d.seasonComplete && !s.noClub && s.mode === 'live' &&
      s.view === 'now' && !Y.matchOn() && !document.querySelector('html[data-uiskin="pixel-town"]') ? d : null;
  }
  function focus(selector) {
    const el = document.querySelector('#view-now ' + selector);
    if (el) el.focus({preventScroll:true});
  }
  function open(redraw) {
    const d = current();
    if (!d || !document.querySelector('#view-now [data-home3]')) return;
    showAll = budget = false;
    page = 0;
    records = false;
    key = identity(d);
    paint = redraw;
    paint(d);
    focus('[data-h3-close]');
  }
  document.addEventListener('click', function (e) {
    const b = e.target.closest && e.target.closest('#view-now .yh3 button');
    if (!b) return;
    const d = current();
    if (!d || key !== identity(d)) return;
    if (b.hasAttribute('data-h3-budget')) {
      budget = !budget;
      paint(d);
      focus('[data-h3-budget]');
    }
    if (b.hasAttribute('data-h3-records')) {
      records = !records;
      b.setAttribute('aria-expanded', String(records));
      b.textContent = recordLabel();
    }
    if (b.hasAttribute('data-h3-page')) {
      page = +b.dataset.h3Page || 0;
      paint(d);
      focus('[data-h3-page]');
    }
    if (b.hasAttribute('data-h3-switch')) {
      showAll = !showAll;
      paint(d);
      focus('[data-h3-switch]');
    }
    if (b.hasAttribute('data-h3-close')) {
      key = '';
      paint(d);
      focus('[data-home3]');
    }
  });

  const list = a => Array.isArray(a) ? a.filter(x => x && typeof x === 'object') : [];
  function day(s) {
    const iso = String(s || '').slice(0, 10);
    if (!/^\d{4}-\d\d-\d\d$/.test(iso) || iso < '1000-01-01') return '';
    const dt = new Date(iso + 'T00:00:00Z');
    return Number.isFinite(+dt) && dt.toISOString().slice(0,10) === iso ? iso : '';
  }
  const md = s => s.slice(5).replace('-', '.');
  const venue = g => g.home === true ? '홈' : g.home === false ? '원정' : '';
  const done = g => /^(W|D|L)$/.test(g.res) || (g.gf != null && g.ga != null);
  function agenda(d) {
    const today = day(Y.topDate(d)), s = Y.state;
    const pre = /^(pre|preseason)$/.test(d.phase) || (d.status || {}).played === 0;
    const friendly = g => !!g.friendly || /친선|friendly/i.test(g.comp || '');
    const recent = list(d.recent).concat(list(d.friendlies).filter(done));
    function pending(g) {
      const when = day(g.date);
      return g.opp && when && !done(g) && (!today || when >= today) &&
        !(when === today && (s.mdPlayed === today || s.mdDone === today)) &&
        !recent.some(r => day(r.date) === when && Y.cleanName(r.opp) === Y.cleanName(g.opp));
    }
    // d.next can start with the league opener while d.friendlies has earlier dates.
    const fx = pre && today ? list(d.friendlies).filter(pending) : [];
    const next = list(d.next);
    const queue = (d._nxHeld ? fx.concat(next) : next.concat(fx)).filter(pending).sort((a,b) => day(a.date).localeCompare(day(b.date)));
    const opener = pre && queue.find(g => g.league === true && !friendly(g));
    const g = queue[0], date = g ? day(g.date) : '';
    const left = today && date ? Y.daysBetween(today,date) : null;
    const warmup = !!(g && (friendly(g) || fx.includes(g)));
    const held = !!(d._nxHeld && g && !fx.includes(g));
    return {today, g, date, left, pre, opener, warmup, held, direct:!!g && !held && g === (d.next || [])[0]};
  }
  function icon(name) {
    const paths = {
      date:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7M8 15H11',
      list:'M4 6L6 8L10 4M13 6H21M4 16L6 18L10 14M13 16H21',
      arrow:'M4 12H20M14 6L20 12L14 18',
      back:'M9 5L3 11L9 17M3 11H15Q21 11 21 18'
    };
    return '<svg class="h3-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[name] + '"/></svg>';
  }
  function action(label, attr, strong) {
    return '<button type="button" class="h3-link' + (strong ? ' h3-main' : '') + '" ' + attr + '><span>' +
      esc(label) + '</span>' + icon('arrow') + '</button>';
  }
  function trivia(c) {
    const past = list(c.g.meetings).filter(m => m.gf != null && m.ga != null && (!day(m.date) || day(m.date) < c.date))
      .sort((a,b) => day(b.date).localeCompare(day(a.date)))[0];
    return past ? '지난 맞대결　' + venue(past) + ' ' + esc(past.gf) + '–' + esc(past.ga) : '';
  }
  // Distances are calendar days, never a prediction of fatigue or training.
  function interval(d,c) {
    if (!c.date || !c.today || c.pre) return '';
    const recent = list(d.recent).concat(list(d.friendlies)).filter(g => done(g) && day(g.date) &&
      day(g.date) <= c.today && day(g.date) < c.date).sort((a,b) => day(b.date).localeCompare(day(a.date)));
    const from = recent.length && day(recent[0].date);
    const span = from && Y.daysBetween(from,c.date);
    if (!span || span < 1 || span > 30) return '';
    const elapsed = Math.max(0,Math.min(span,span-c.left));
    const at = 4 + 280*elapsed/span;
    let ticks = '';
    for (let i=0; i<=span; i++) {
      ticks += '<circle cx="' + (4+280*i/span) + '" cy="8" r="' + (i===0 || i===span ? 3.5 : 1.8) +
        '" fill="currentColor" opacity="' + (i<=elapsed || i===span ? 1 : .6) + '"/>';
    }
    return '<div class="h3-gap"><div class="h3-scale"><span>직전 ' + md(from) + '</span><b>사이 ' +
      (span-1) + '일</b><span>다음 ' + md(c.date) + '</span></div>' +
      '<svg aria-hidden="true" viewBox="-3 0 294 16" preserveAspectRatio="none"><path d="M4 8H284" stroke="currentColor" opacity=".35" stroke-width="2"/>' +
      '<path d="M4 8H' + at + '" stroke="var(--h-mark)" stroke-width="2"/>' + ticks +
      '<path d="M' + at + ' 1l6 7-6 7-6-7Z" stroke="var(--panel)" fill="var(--h-mark)"/></svg>' +
      '<div class="h3-scale"><span>◆ 오늘 ' + md(c.today) + '</span><span>두 경기일 제외</span></div></div>';
  }
  function opening(c) {
    if (!c.pre || !c.opener || c.opener === c.g) return '';
    const op = c.opener, date = day(op.date);
    const left = c.today && Y.daysBetween(c.today,date);
    return '<div class="h3-op"><b>리그 개막' + (left > 0 ? ' D-' + left : '') +
      '</b><span>' + md(date) + ' ' + venue(op) + ' · ' + esc(op.opp) + '</span></div>';
  }
  function ground() {
    return '<svg class="h3-ground" aria-hidden="true" viewBox="0 0 236 170" fill="none" stroke="currentColor">' +
      '<g transform="rotate(-18 136 80)"><rect x="25" y="12" width="228" height="150" rx="46" stroke-width="8"/>' +
      '<rect x="32" y="19" width="214" height="136" rx="40" stroke-width="4" stroke-dasharray="18 3"/>' +
      '<rect x="38" y="25" width="202" height="124" rx="34" stroke-width="3"/>' +
      '<rect x="43" y="30" width="192" height="114" rx="29" stroke-width="4" stroke-dasharray="13 3"/>' +
      '<path d="M64 39H214V135H64ZM139 39V135M64 61H88V113H64M64 75H73V99H64" stroke-width="1.5"/>' +
      '<circle cx="139" cy="87" r="15" stroke-width="1.5"/></g></svg>';
  }
  function fixture(d,c,big) {
    const g = c.g;
    if (!g) return '<div class="h3-head">' + icon('date') + '구단 일정</div><strong class="h3-team">다음 일정 미정</strong>' +
      '<div class="h3-meta">일정이 잡히면 상대와 날짜가 표시됩니다.</div>';
    const tag = c.left === 0 ? '오늘' : c.left === null ? '다음 경기' : 'D-' + c.left;
    const label = c.warmup ? '친선 경기' : c.opener === g ? '리그 개막전' : '';
    const info = [label,label && label === g.comp ? '' : g.comp,g.stage].filter(Boolean).map(esc).join(' · ');
    return '<div class="h3-head">' + icon('date') + '<span>' + (info || '다음 경기') + '</span>' +
      (c.held ? '<span class="ef-stale">이전 일정 · 갱신 대기</span>' :
        c.direct ? '<span class="h3-fresh" data-ef-opp></span>' : '') +
      (big && c.direct ? '<button type="button" data-bmopen="1">빅매치 특집 ↗</button>' : '') + '</div>' +
      '<div class="h3-match"><div class="h3-dd"><strong>' + tag + '</strong><span>' + md(c.date) + ' ' + venue(g) + '</span></div>' +
      '<div class="h3-opp">' + Y.teamLogo(d,g.opp,'h3-crest') + '<strong class="h3-team">' + esc(g.opp) + '</strong></div></div>' +
      (opening(c) || interval(d,c) || '<div class="h3-meta">' + trivia(c) + '</div>');
  }
  // Use the same yellow/red checks as the pre-match list. Never substitute the
  // season XI or infer fitness. Reject stale names, ambiguous rows and partial XIs.
  function flaggedXI(d) {
    const xi = list((Array.isArray(d.lineup) ? d.lineup : []).slice(0,11)), squad = list(d.squad), chk = Y.state.hhChk;
    if (xi.length !== 11 || !chk || !squad.length) return null;
    const alerts = list(chk.r).concat(list(chk.y)).filter(a => !a.club && a.p && a.p.name);
    const uid = p => +p.id > 0 ? String(p.id) : '';
    const same = (a,b) => Y.cleanName(a.name) === Y.cleanName(b.name) &&
      (!uid(a) || !uid(b) || uid(a) === uid(b));
    const slots = [], seen = new Set();
    for (const x of xi) {
      if (!x.name || x.line == null || !Number.isInteger(+x.line) || +x.line < 0 || +x.line > 6) return null;
      const found = squad.filter(p => p.name && !p.loanedOut && same(x,p));
      if (found.length !== 1 || seen.has(found[0])) return null;
      const p = found[0];
      seen.add(p);
      const a = alerts.find(a => same(a.p,p) && ((uid(a.p) && uid(p)) ||
        squad.filter(q => q.name && same(a.p,q)).length === 1));
      slots.push({x, p, a, bad:!!a && chk.r.indexOf(a) >= 0});
    }
    const lines = [...new Set(slots.map(o => +o.x.line))].sort((a,b) => a-b);
    if (lines.length < 3 || lines.some(n => slots.filter(o => +o.x.line === n).length > 6)) return null;
    const flags = slots.filter(o => o.a).sort((a,b) => alerts.indexOf(a.a)-alerts.indexOf(b.a));
    return flags.length ? {slots, lines, flags} : null;
  }
  function mapXI(xi) {
    const dots = xi.lines.map((n,i) => {
      const row = xi.slots.filter(o => +o.x.line === n).reverse(); // Attack to the right.
      return row.map((o,j) => {
        const x = 17 + i*126/(xi.lines.length-1), y = (j+1)*112/(row.length+1);
        const idx = xi.flags.indexOf(o);
        return '<g transform="translate(' + x + ',' + y + ')"><title>' + esc(o.p.name) + '</title>' +
          (idx < 0 ? '<circle r="4.1" fill="currentColor" opacity=".58"/>' :
          '<circle r="7.6" fill="currentColor" class="' + (o.bad ? 'h3-bad' : 'h3-flag') +
          '"/><text text-anchor="middle" y="3.7" font-size="10.5" font-weight="800" fill="var(--panel)">' +
          (idx+1) + '</text>') + '</g>';
      }).join('');
    }).join('');
    const pitch = '<svg class="h3-pitch" aria-hidden="true" viewBox="0 0 160 112">' +
      '<g stroke="currentColor" opacity=".35" fill="none"><path d="M2 2H158V110H2ZM80 2V110M2 24H27V88H2M158 24H133V88H158M2 40H12V72H2M158 40H148V72H158"/><circle cx="80" cy="56" r="14"/></g>' + dots + '</svg>';
    const pages = Math.ceil(xi.flags.length/3), n = page % pages;
    const next = pages > 1 ? '<button type="button" data-h3-page="' + ((n+1)%pages) +
      '" aria-label="시즌 주전 점검 다음 페이지, 현재 ' + (n+1) + '쪽, 총 ' + pages + '쪽">' + (n+1) + ' / ' + pages + '　다음 ›</button>' : '';
    const players = xi.flags.slice(n*3,n*3+3).map((o,j) => {
      const i = n*3+j;
      const p = o.p, t = String(o.a.t || '').replace(/<[^>]+>/g,'').replace(/^FM 선발 · /,'');
      return '<button type="button" data-pid="' + esc(Y.cleanName(p.name)) + '"' + (+p.id > 0 ? ' data-puid="' + esc(p.id) + '"' : '') +
        '><b class="h3-flag' + (o.bad ? ' h3-bad' : '') + '">' + (i+1) + '</b><span><strong>' +
        esc(p.name) + '</strong><span class="h3-why">' + (o.bad ? '긴급' : '확인') + ' · ' + esc(o.x.pos || p.pos) + ' ' + esc(t) + '</span></span></button>';
    }).join('');
    return '<div class="h3-map"><div>' + pitch + next + '</div><div class="h3-names" aria-live="polite" role="group" aria-label="시즌 주전 점검 대상 ' +
      xi.flags.length + '명">' + players + '</div></div>';
  }
  function checks(d,c) {
    const rows = Y.checkRows(d,8).pre || [];
    const xi = c.pre ? null : flaggedXI(d);
    const mode = xi ? '<button type="button" data-h3-switch aria-pressed="' + !showAll + '">' +
      (showAll ? '주전 점검도' : '우선 점검') + '</button>' : '';
    const head = '<div class="h3-head">' + icon('list') + (xi && !showAll ? '시즌 주전 점검 ' + xi.flags.length + '명' : '우선 점검') +
      mode + '<button type="button" data-bfall="1">전체 보기 ↗</button></div>';
    if (xi && !showAll) return head + mapXI(xi);
    if (!rows.length) return head + '<div class="h3-meta">' +
      (Y.state.hhChk && list(d.squad).length ? '현재 표시된 점검 항목이 없습니다.' : '선수단 점검 자료를 기다리는 중입니다.') + '</div>';
    return head + '<div class="h3-rows">' + rows.slice(0,3).map(r => {
      const bad = r.lv === 'bad', go = /^(squad|desk)$/.test(r.go) ? 'data-go="' + r.go + '"' : 'data-bfall="1"';
      return '<button type="button" class="h3-row" ' + go + '><span class="h3-flag' + (bad ? ' h3-bad' : '') + '">' +
        (bad ? '긴급' : '확인') + '</span><span>' + esc(String(r.t || '').replace(/FM 선발 · /g,'')) + (r.fm ? ' · FM › ' + esc(r.fm) : '') + '</span>' + icon('arrow') + '</button>';
    }).join('') + '</div>';
  }
  function links(d,c) {
    if (c.held) return action('선수단 점검','data-go="squad"',true) + action('일정 · 리포트','data-go="matches"') +
      action('감독 체크리스트','data-bfall="1"');
    if (c.pre && !c.direct) {
      return action('선수단 보기','data-go="squad"',true) + action('훈련 확인','data-go="training"') +
        action('매치센터 열기','data-go="game"');
    }
    const near = c.left != null && c.left <= 1;
    const target = c.direct ? action('경기 전 한 장','data-hhone="1"',near) : action('일정 확인','data-go="game"',false);
    const squad = action('선수단 보기','data-go="squad"',!near || !c.direct);
    return (near && c.direct ? target + squad : squad + target) +
      (c.direct ? action('상대 분석','data-go="game"') : action('체크리스트','data-bfall="1"'));
  }
  // Each bar is remaining funds / its own reference, not transfer spending.
  function balances(m) {
    if (!m) return '';
    const valid = n => typeof n === 'number' && Number.isFinite(n);
    function meter(name,base,display,n,cap) {
      if (!valid(n) || !valid(cap) || cap <= 0) return '';
      const pct = 100*n/cap;
      if (!Number.isFinite(pct)) return '';
      const text = Math.abs(pct)>0 && Math.abs(pct)<.1 ? '0.1% 미만' :
        Number(Math.abs(pct).toFixed(1)).toLocaleString('ko-KR') + '%';
      const amount = typeof display === 'string' && display.trim() ? esc(n<0 ? display.trim().replace(/^[-−]\s*/,'') : display.trim()) : '';
      return '<div class="h3-money' + (n<0 ? ' h3-over' : '') + '"><div class="h3-scale"><b>' +
        name + (n<0 ? ' 초과' : ' 잔여') + '</b><strong>' + amount + '</strong></div>' +
        '<div class="h3-bar" aria-hidden="true"><span style="width:' + Math.min(100,Math.abs(pct)) + '%"></span></div>' +
        '<div class="h3-scale"><span>' + base + ' 대비</span><span>' + text + (n<0 ? ' 초과' : ' 남음') + '</span></div></div>';
    }
    const t = meter('이적료','시즌 시작액',m.transferBudget,m.transferBudgetRaw,m.transferBudgetStartRaw);
    const reported = valid(m.wageLeftRaw);
    const w = meter('주급','주급 한도',reported ? m.wageLeft : '',
      reported ? m.wageLeftRaw : valid(m.wagesRaw) && valid(m.budgetRaw) ? m.budgetRaw-m.wagesRaw : null,m.budgetRaw);
    return (t || w) ? t + w + action('이적시장 열기','data-go="market"') : '';
  }
  function desk(d,c) {
    const money = balances(d.market), opened = !!money && budget;
    const pick = money ? '<button type="button" data-h3-budget aria-pressed="' + opened + '">' +
      (opened ? '바로 가기' : '예산 여유') + ' ⇄</button>' : '';
    return '<div class="h3-head">' + (opened ? '예산 여유' : '바로 가기') + pick +
      '</div><div class="h3-rows">' + (opened ? money : links(d,c)) + '</div>';
  }
  function recordLabel() {
    return '선수 점검·공격 포인트 ' + (records ? '접기 −' : '펼치기 ＋');
  }
  function fold(d) {
    const s = d.status || {};
    if (!Y.mods.gx7 || !(+s.played > 0) || s.points == null || !list(d.squad).some(p => p.name)) return '';
    return '<button type="button" data-h3-records aria-expanded="' + records + '">' + recordLabel() + '</button>';
  }
  function panel(d,big,tips) {
    if (!key || identity(d) !== key || current() !== d) return '';
    const c = agenda(d);
    let line = '';
    try {
      const t = tips(d)[0];
      if (t) line = String(t.short || t.text || '').replace(/<[^>]+>/g,'') + (t.fm ? ' · FM › ' + t.fm : '');
    } catch (_) { /* The assistant may be disabled. */ }
    return '<section class="card hh yh3" aria-label="감독 브리핑">' +
      '<div class="h3-grid"><div class="h3-cell h3-fixture">' + ground() + fixture(d,c,big) + '</div>' +
      '<div class="h3-cell">' + checks(d,c) + '</div><div class="h3-cell">' + desk(d,c) + '</div></div>' +
      '<div class="h3-foot"><button type="button" data-h3-close>' + icon('back') + '기본 홈</button>' + fold(d) +
      '<span>' + (line ? '<b>비서</b> ' + esc(line) : '감독 브리핑') + '</span></div></section>';
  }

  const style = document.createElement('style');
  style.textContent = `
html:not([data-uiskin="pixel-town"]) body.v6 #view-now .card.hh.yh3 {
  display:block; container-type:inline-size; color:var(--ink); background:var(--panel);
  --h-line:color-mix(in srgb,var(--ink) 14%,transparent);
  --h-low:color-mix(in srgb,var(--ink) 76%,var(--panel));
  --h-mark:color-mix(in srgb,var(--acc) 70%,var(--ink));
  --h-tint:color-mix(in srgb,var(--acc) 10%,transparent);
  --h-red:color-mix(in srgb,var(--bad,#eb715c) 65%,var(--ink));
  font-size:14px;line-height:1.42;font-variant-numeric:tabular-nums;
  border-top:2px solid var(--acc);padding:0;overflow:visible;
}
#view-now .yh3 *{box-sizing:border-box;min-width:0;white-space:normal;overflow-wrap:anywhere;word-break:keep-all}
#view-now .yh3 button{font:inherit;color:inherit;display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:left;padding:5px 4px;border:0;border-radius:3px;background:none;cursor:pointer}
#view-now .yh3 button:hover{background:var(--h-tint);color:var(--ink)}
#view-now .yh3 button:focus-visible{outline:2px solid var(--ink);outline-offset:1px}
#view-now .yh3 .h3-icon{width:16px;height:16px;flex:none;display:inline-block}
#view-now .yh3 .h3-grid{display:grid;grid-template-columns:1.05fr 1.12fr .76fr}
#view-now .yh3 .h3-cell{padding:12px clamp(13px,1.24cqw,22px) 15px;display:flex;flex-direction:column;gap:8px}
#view-now .yh3 .h3-cell+.h3-cell{border-inline-start:1px solid var(--h-line)}
#view-now .yh3 .h3-head,#view-now .yh3 .h3-foot{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-weight:700;font-size:14px}
#view-now .yh3 .h3-head{min-height:29px;color:var(--h-mark)}
#view-now .yh3 .h3-head button,#view-now .yh3 .h3-foot button{margin-inline-start:auto;font-size:12px;font-weight:600;color:var(--h-low)}
#view-now .yh3 .h3-fixture{position:relative;isolation:isolate;background:linear-gradient(110deg,var(--h-tint),transparent 85%);justify-content:space-between}
#view-now .yh3 .h3-ground{position:absolute;top:0;right:0;width:57%;height:100%;opacity:.105;color:var(--h-mark);pointer-events:none;z-index:-1;mask-image:linear-gradient(to right,transparent,#000)}
#view-now .yh3 .h3-match,#view-now .yh3 .h3-opp{display:flex;align-items:center;gap:clamp(8px,1cqw,20px)}
#view-now .yh3 .h3-opp{border-inline-start:1px solid var(--h-line);padding-inline-start:clamp(12px,1.3cqw,24px)}
#view-now .yh3 .h3-crest{width:clamp(32px,3cqw,52px);height:clamp(36px,3.4cqw,58px);flex:none;object-fit:contain}
#view-now .yh3 .h3-team{font-size:clamp(19px,1.65cqw,28px);font-weight:800;line-height:1.25;letter-spacing:-.04em}
#view-now .yh3 .h3-dd{flex:none;display:grid;gap:4px;color:var(--h-low);font-weight:600;font-size:13px}
#view-now .yh3 .h3-dd strong{font-size:clamp(26px,2.4cqw,42px);line-height:1.36;color:var(--h-mark);font-weight:850}
#view-now .yh3 .h3-meta{color:var(--h-low);font-size:13px;display:flex;align-items:center;flex-wrap:wrap;gap:6px}
#view-now .yh3 .h3-rows{display:grid;gap:5px;align-content:start}
#view-now .yh3 .h3-link,#view-now .yh3 .h3-row{min-height:36px;padding:7px 10px;font-size:13px;font-weight:600;background:color-mix(in srgb,var(--ink) 5%,transparent);width:100%}
#view-now .yh3 .h3-row{display:grid;grid-template-columns:auto 1fr auto;gap:9px;text-align:left}
#view-now .yh3 .h3-row .h3-icon{color:var(--h-low);width:13px}
#view-now .yh3 .h3-flag{font-size:12px;font-weight:750;color:var(--h-mark)}
#view-now .yh3 .h3-bad{color:var(--h-red)}
#view-now .yh3 .h3-main{background:var(--h-tint);box-shadow:inset 3px 0 var(--acc);font-weight:800}
#view-now .yh3 .h3-link:hover,#view-now .yh3 .h3-row:hover{box-shadow:inset 0 0 0 1px var(--h-mark);background:var(--h-tint)}
#view-now .yh3 .h3-foot{border-top:1px solid var(--h-line);padding:5px clamp(13px,1.24cqw,22px);color:var(--h-low);font-weight:500;font-size:13px}
#view-now .yh3 .h3-foot b{color:var(--h-mark);margin-right:7px}
#view-now .yh3 .h3-foot>span{flex:1 1 240px}
#view-now .yh3 .h3-map{display:grid;grid-template-columns:minmax(106px,38%) minmax(0,1fr);gap:clamp(9px,1cqw,17px);align-items:center;flex:1}
#view-now .yh3 .h3-pitch{width:100%;max-height:142px;color:var(--h-low);background:color-mix(in srgb,var(--good,#75bf93) 7%,transparent)}
#view-now .yh3 [data-h3-page]{font-size:12px;color:var(--h-low);justify-content:center;width:100%;padding:4px}
#view-now .yh3 .h3-names button{width:100%;display:grid;grid-template-columns:18px minmax(0,1fr);padding:4px 2px;gap:3px;line-height:1.32}
#view-now .yh3 .h3-names button+button{border-top:1px solid var(--h-line)}
#view-now .yh3 .h3-names button:focus-visible{outline-offset:-2px}
#view-now .yh3 .h3-names strong{font-size:13px;font-weight:700}
#view-now .yh3 .h3-names .h3-why{display:block;font-size:12px;color:var(--h-low)}
#view-now .yh3 .h3-head button+button{margin-left:0}
#view-now .yh3 .h3-gap{color:var(--h-low);font-size:12px;font-weight:500}
#view-now .yh3 .h3-scale{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px 9px}
#view-now .yh3 .h3-scale b,#view-now .yh3 .h3-scale:last-child span:first-child{color:var(--h-mark)}
#view-now .yh3 .h3-scale b{font-size:14px}
#view-now .yh3 .h3-gap svg{display:block;width:100%;height:16px;margin:2px 0}
#view-now .yh3 .h3-fresh:empty{display:none}
#view-now .yh3 .h3-money{font-size:12px;color:var(--h-low)}
#view-now .yh3 .h3-money strong{font-size:15px;color:var(--ink)}
#view-now .yh3 .h3-money b{font-size:13px;color:var(--ink)}
#view-now .yh3 .h3-bar{height:6px;margin:4px 0;background:var(--h-line)}
#view-now .yh3 .h3-bar span{height:100%;display:block;background:var(--h-mark)}
#view-now .yh3 .h3-over :is(strong,b,span){color:var(--h-red)}
#view-now .yh3 .h3-over .h3-bar span{background:repeating-linear-gradient(120deg,var(--h-red) 0 4px,transparent 4px 6px)}
#view-now .yh3 .h3-op{display:flex;align-items:baseline;gap:5px 14px;flex-wrap:wrap;font-size:13px;border-top:1px solid var(--h-line);padding-top:9px}
#view-now .yh3 .h3-op b{color:var(--h-mark)}
#view-now .yh3 .h3-op span{color:var(--h-low)}
/* Keep gx7's DOM and its own season disclosure intact. The rule expires with the briefing. */
html:not([data-uiskin="pixel-town"]) body.v6 #view-now:has(.yh3 [data-h3-records][aria-expanded="false"]) .gx7-today > .gx7-boards{display:none}
/* Keep both actions clear of transient notifications in the lower right. */
#view-now .yh3 .h3-foot button{margin-inline-start:0}
#view-now .yh3 .h3-foot [data-h3-records]{font-size:13px;color:var(--ink);background:var(--h-tint);padding-inline:10px}
#view-now .yh3 .h3-foot>span{margin-inline-start:8px}
@container(max-width:860px){
  #view-now .yh3 .h3-grid{grid-template-columns:1fr 1fr}
  #view-now .yh3 .h3-cell:last-child{grid-column:1/-1;border-left:0;border-top:1px solid var(--h-line)}
  #view-now .yh3 .h3-cell:last-child .h3-rows{grid-template-columns:repeat(auto-fit,minmax(138px,1fr))}
}
@container(max-width:580px){
  #view-now .yh3 .h3-grid{grid-template-columns:1fr}
  #view-now .yh3 .h3-cell+.h3-cell{border-left:0;border-top:1px solid var(--h-line)}
  #view-now .yh3 .h3-match{flex-wrap:wrap}
}
`;
  document.head.appendChild(style);
  Y.mods.home3 = { open, panel };
})(window.YG);
