/* Player profile, opened on demand. Read the same snapshot and career archives as the match log. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || Y.mods.pw2) return;
  const list = v => Array.isArray(v) ? v : [];
  const esc = s => Y.esc(String(s == null ? '' : s));
  const text = s => Y.cleanName(String(s || '').trim());
  const day = s => String(s || '').slice(0, 10);
  const valid = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s;
  const uid = id => id != null && id !== '' && String(id) !== '0' ? String(id) : '';
  const count = n => Number.isInteger(n) && n >= 0 ? n : null;
  const rating = n => Number.isFinite(n) && n > 0 && n <= 10 ? n : null;
  const empty = s => '<p class="pw2-empty">' + s + '</p>';
  // An explicit ID wins. Only an unambiguous name may inherit an old, unkeyed row.
  function mine(rows, p, shared) {
    const id = uid(p.id);
    if (id) {
      const hit = list(rows).filter(x => x && uid(x.id) === id);
      if (hit.length) return hit.length === 1 ? hit[0] : null;
    }
    if (shared || !text(p.name)) return null;
    const named = list(rows).filter(x => x && text(x.n || x.name) === text(p.name));
    return named.length === 1 && !uid(named[0].id) ? named[0] : null;
  }

  function historyRows(d, p, shared) {
    const cutoff = day(d.gameDate), first = day(d.clubJoined);
    const games = new Map(), seen = new Set(), blocked = new Set(), fixtures = new Map();
    const key = (date, opponent) => day(date) + '|' + text(opponent);
    const eligible = g => g && !g.live && (!g.season || !d.season || g.season === d.season) &&
      (!g.club || g.club === d.club) && valid(day(g.date)) &&
      (!cutoff || day(g.date) <= cutoff) && (!first || day(g.date) >= first);
    const conflict = (a,b) => a && ['gf','ga','home'].some(k =>
      a[k] != null && b[k] != null && +a[k] !== +b[k]);
    // Use the latest fixture result to reject a discarded replay. Perf is scoped
    // to the active career/club/season, whereas the second archive spans seasons.
    for (const g of list(d.fixtures)) {
      if (g && g.d && g.o && /^[WDL]$/.test(g.r))
        fixtures.set(key(g.d,g.o), {gf:g.gf, ga:g.ga, home:g.h});
    }
    for (const g of list(d.recent)) if (eligible(g) && g.opp) fixtures.set(key(g.date,g.opp), g);
    let perf, archive;
    try { perf = Y.perfAll(d); } catch (e) { }
    for (const g of list(perf && perf.games)) {
      if (!eligible(g) || !g.opp) continue;
      const k = key(g.date,g.opp);
      if (seen.has(k)) continue;
      seen.add(k);
      if (g.replay || conflict(fixtures.get(k), g)) { blocked.add(k); continue; }
      fixtures.set(k,g);
      if (g.multi) continue;
      const x = mine(g.ps,p,shared);
      if (!x) continue;
      games.set(k, {date:day(g.date), opp:g.opp, r:rating(x.r), mins:count(x.m), goals:count(x.g)});
    }
    // A report can fill in a missing mark, but has no guaranteed minute count.
    // Never assume 90 minutes, or count the same match in both archives.
    try { archive = Y.mcStore(d); } catch (e) { }
    for (const r of list(archive && archive.list)) {
      if (!eligible(r) || r.hs == null || r.as == null || !d.club) continue;
      const home = r.mineHome == null ? r.home === d.club : !!r.mineHome;
      if ((home ? r.home : r.away) !== d.club) continue;
      const opp = home ? r.away : r.home, k = key(r.date,opp), game = games.get(k);
      if (!opp || blocked.has(k) || (!fixtures.has(k) && !(d.season && r.season === d.season)) ||
          conflict(fixtures.get(k), {home, gf:home?r.hs:r.as, ga:home?r.as:r.hs})) continue;
      blocked.add(k);
      const x = mine(home ? r.hMen : r.aMen,p,shared);
      if (!x || !rating(x.rating) || (game && game.r)) continue;
      if (game) game.r = x.rating;
      else games.set(k, {date:day(r.date), opp, r:x.rating, mins:count(x.minutes), goals:count(x.goals)});
    }
    return [...games.values()].sort((a,b) => a.date.localeCompare(b.date));
  }

  function timeline(rows, p, shared) {
    const rated = rows.filter(x => x.r).slice(-10);
    if (!rated.length) return '<div class="pw2-panel pw2-trend"><h3>경기별 평점</h3>' +
      empty(shared && !uid(p.id) ? '동명이인이 있어 선수 ID가 필요해요.' : '아직 이 선수의 경기별 평점이 기록되지 않았어요.') + '</div>';
    const avg = rated.reduce((a,x) => a + x.r,0) / rated.length;
    const season = rating(p.rating), delta = season ? +(avg - season).toFixed(2) : null;
    const diff = season ? '<span class="pw2-diff">시즌 대비 <b>' + (delta > 0 ? '+' : '') + delta.toFixed(2) + '</b></span>' : '';
    const seasonLine = count(p.apps) == null ? '평점 기록 기준 · 전체 대회' : '시즌 ' + p.apps + '경기' +
      (count(p.starts) != null && p.starts <= p.apps ? ' · 선발 ' + p.starts + '회' : '');
    const chips = rated.map(x => {
      const date = x.date.slice(5).replace('-','.'), mark = x.r.toFixed(2);
      const tip = [x.date,x.opp,'평점 ' + mark,x.mins == null ? '출전 시간 모름' : x.mins + '분',
        x.goals != null && x.goals > 0 ? x.goals + '골' : ''].filter(Boolean).join(' · ');
      const tone = x.r >= 7.5 ? 'high' : x.r >= 7 ? 'good' : x.r < 6.5 ? 'low' : 'base';
      return '<li class="pw2-' + tone + '" title="' + esc(tip) + '" aria-label="' + esc(tip) + '"><time datetime="' + x.date + '">' +
        date + '</time><b>' + mark + '</b><i class="pw2-bar" aria-hidden="true"><i style="width:' + Math.round(Math.max(8,Math.min(100,(x.r - 5.5) * 100 / 3.5))) + '%"></i></i><span>' + (x.mins == null ? '시간 미상' : x.mins + '분') + '</span></li>';
    }).join('');
    return '<div class="pw2-panel pw2-trend"><div class="pw2-head"><h3>최근 ' + rated.length +
      '경기 평점</h3><span class="pw2-avg">평균 <b>' + avg.toFixed(2) + '</b></span>' + diff +
      '</div><ol class="pw2-form" style="--pw-n:' + rated.length + '">' + chips +
      '</ol><div class="pw2-key"><span>' + seasonLine + '</span><span>최근 경기 →</span></div></div>';
  }
  function months(d, p, shared, rows) {
    const table = new Map(), stamp = day(d.gameDate).slice(0,7);
    // A new monthly snapshot replaces that month's partial log. It must never
    // be added to the same appearances again. Preserve older logged months.
    for (const row of rows) {
      const k = row.date.slice(0,7);
      if (!table.has(k)) table.set(k,{apps:0, n:0, sum:0, goals:0, log:true, source:'저장한 경기'});
      const group = table.get(k);
      group.apps++;
      if (row.r) { group.n++; group.sum += row.r; }
      if (row.goals == null) group.goals = null;
      else if (group.goals != null) group.goals += row.goals;
    }
    for (const m of list(d.months)) {
      if (!m || !/^\d{4}-(0[1-9]|1[0-2])$/.test(m.month) || (stamp && m.month > stamp) ||
          (m.season && d.season && m.season !== d.season) || (m.club && m.club !== d.club) ||
          (m.to && d.gameDate && day(m.to) > day(d.gameDate)) ||
          (d.clubJoined && m.month < day(d.clubJoined).slice(0,7))) continue;
      const x = mine(m.players,p,shared);
      if (!x || !count(x.apps)) continue;
      const old = table.get(m.month);
      if (old && (!old.log || old.apps > x.apps)) continue;
      const partial = m.from && day(m.from).slice(0,7) === m.month && +day(m.from).slice(8) > 3;
      table.set(m.month,{apps:x.apps,n:rating(x.rating) ? x.apps : 0,sum:rating(x.rating) ? x.rating * x.apps : 0,
        goals:count(x.goals), source:partial ? day(m.from).slice(5) + '부터 집계' : '월간 기록'});
    }
    const lines = [...table.keys()].sort().slice(-4).map(k => {
      const m = table.get(k), avg = m.n ? (m.sum / m.n).toFixed(2) : '–';
      const prefix = +k.slice(5) + '월';
      const title = k + ' · ' + m.source + ' · ' + m.apps + '경기' + (m.log ? ' · 평점 확인 ' + m.n + '경기' : '');
      return '<div class="pw2-month" title="' + esc(title) + '"><b>' + prefix +
        '</b><span>' + m.apps + '경기</span><strong>' + avg + '</strong><span>' +
        (m.goals == null ? '–' : m.goals + '골') + '</span></div>';
    });
    return '<div class="pw2-panel pw2-season"><div class="pw2-head"><h3>시즌 흐름</h3><span>월별 출전 · 평점 · 골</span></div>' +
      (lines.length ? lines.join('') + '<p class="pw2-note">기록이 있는 최근 네 달까지</p>' :
        empty('월별로 구분할 출전 기록이 없어요.')) + '</div>';
  }
  function ranks(d, p, hero) {
    const squad = list(d.squad).filter(x => x && !x.loanedOut);
    const stats = [['rating','평점'], ['minutes','시간'], ...(p.keeper ?
      [['apps','출전'],['starts','선발']] : [['goals','득점'],['assists','도움']])];
    const bars = [], places = Object.create(null);
    for (const [k,label] of stats) {
      const read = x => k === 'rating' ? (x.apps >= 3 ? rating(x.rating) : null) : count(x[k]);
      const me = read(p), values = squad.map(read).filter(x => x != null);
      if (p.loanedOut || me == null || values.length < 2 || !values.some(v => v > 0)) continue;
      const pos = 1 + values.filter(v => v > me).length;
      const place = (values.filter(x => x === me).length > 1 ? '공동 ' : '') + pos + '위';
      places[label] = place;
      const value = k === 'rating' ? me.toFixed(2) : me.toLocaleString('ko-KR') + (k === 'minutes' ? '분' : '');
      const pct = ((values.length + 1 - pos) * 100 / values.length).toFixed(2);
      const title = label + ' ' + value + ' · ' + values.length + '명 중 ' + place;
      bars.push('<div class="pw2-rank" title="' + esc(title) + '"><span>' + label +
        '</span><b>' + value + '</b><i aria-hidden="true"><i style="width:' + pct +
        '%"></i></i><strong>' + place + '</strong><span>/ ' + values.length + '명</span></div>');
    }
    // dpHero's badge uses list order, which can split a tie. Keep it in sync.
    for (const tag of hero.querySelectorAll('.tag')) {
      const match = /^팀(?: 내)? (평점|득점|도움) \d+위$/.exec(tag.textContent);
      if (!match) continue;
      if (places[match[1]]) tag.textContent = '팀 내 ' + match[1] + ' ' + places[match[1]];
      else if (p.loanedOut) tag.remove();
    }
    return '<div class="pw2-panel pw2-ranks"><div class="pw2-head"><h3>팀 안 순위</h3><span>이번 시즌 · 전체 대회</span></div>' +
      (bars.length ? bars.join('') + '<p class="pw2-note">평점은 3경기 이상 · 1위일수록 긴 막대</p>' :
        empty('비교할 선수단 기록이 부족해요.')) + '</div>';
  }

  // pw-more-v1 (jacob 12-22 시안 3 "추천하는대로 고치고"): strengths and weak spots, rivals for the same line, and how he is now,
  // from the squad snapshot only (six overview values, line, minutes, morale, contract). No role or fitness: FM does not hand them over.
  function more(d, p) {
    const squad = list(d.squad).filter(x => x && !x.loanedOut), out = [];
    const st = list(p.stats).length === 6 && p.stats.every(Number.isFinite) ? p.stats : null;
    const names = (Y.statNames || {})[p.keeper ? 'keeper' : 'field'];
    if (st && names) {
      const pool = squad.filter(x => !!x.keeper === !!p.keeper && list(x.stats).length === 6);
      const avg = pool.length >= 3 ? st.map((_,k) => pool.reduce((a,x) => a + x.stats[k],0) / pool.length) : null;
      const rows = st.map((v,k) => ({ v, name: names[k], gap: avg ? Math.round(v - avg[k]) : null })).sort((a,b) => b.v - a.v);
      const line = (x,cls) => '<div class="pw2-attr pw2-' + cls + '"><span>' + esc(x.name) + '</span><i aria-hidden="true"><i style="width:' +
        Math.max(4,Math.min(100,x.v)) + '%"></i></i><b>' + Math.round(x.v) + '</b><em>' + (x.gap == null ? '' : (x.gap > 0 ? '+' : '') + x.gap) + '</em></div>';
      out.push('<div class="pw2-panel pw2-sw"><div class="pw2-head"><h3>강점 · 약점</h3><span>능력치 개요 여섯 칸' + (avg ? ' · 옆 숫자는 팀 평균과 차이' : '') + '</span></div>' +
        '<h4>강점</h4>' + rows.slice(0,3).map(x => line(x,'up')).join('') + '<h4>약점</h4>' + rows.slice(3).reverse().map(x => line(x,'dn')).join('') + '</div>');
    }
    // same job, not only the same line: a winger is compared with wingers, a holding midfielder with central midfielders
    const JOB = { gk:'골키퍼', fb:'풀백', cb:'중앙 수비', cm:'중앙 미드필더', am:'공격형 미드필더', w:'윙어', st:'공격수' };
    const jobs = x => {
      const out = new Set(); if (x.keeper) { out.add('gk'); return out; }
      String(Y.fm642 ? Y.fm642(x.pos) || x.pos || '' : x.pos || '').toUpperCase().split(/\s*,\s*/).forEach(t => {
        const m = /^([A-Z/]+)\s*(?:\(([A-Z]+)\))?/.exec(t); if (!m) return;
        const side = m[2] || '', mid = /C/.test(side) || !side, wide = /[LR]/.test(side);
        m[1].split('/').forEach(r => {
          if (r === 'GK') out.add('gk'); else if (r === 'ST') out.add('st'); else if (r === 'WB') out.add('fb'); else if (r === 'DM') out.add('cm');
          else if (r === 'D') { if (wide) out.add('fb'); if (mid) out.add('cb'); }
          else if (r === 'M' || r === 'AM') { if (wide) out.add('w'); if (mid) out.add(r === 'M' ? 'cm' : 'am'); }
        });
      });
      return out;
    };
    const zone = n => n === 0 ? 0 : n === 1 ? 1 : n >= 2 && n <= 4 ? 2 : n === 5 ? 3 : null, mine = zone(p.line);
    if (mine != null) {
      const job = jobs(p), same = squad.filter(x => x === p || [...jobs(x)].some(j => job.has(j))), exact = job.size && same.length >= 2;
      const rivals = (exact ? same : squad.filter(x => zone(x.line) === mine)).sort((a,b) => (count(b.minutes) || 0) - (count(a.minutes) || 0));
      const at = rivals.indexOf(p), from = Math.max(0,Math.min(at - 2,rivals.length - 5)), shown = rivals.slice(from,from + 5);
      if (rivals.length >= 2 && at >= 0) out.push('<div class="pw2-panel pw2-rivals"><div class="pw2-head"><h3>같은 자리 경쟁</h3><span>' +
        (exact ? [...job].map(j => JOB[j]).join(' · ') : ['골키퍼','수비','미드필더','공격'][mine]) + ' ' + rivals.length + '명 · 출전 시간 순</span></div>' +
        '<div class="pw2-rv pw2-rvh"><span>#</span><span>선수</span><span>나이</span><span>경기</span><span>시간</span><span>평점</span></div>' +
        shown.map((x,i) => '<div class="pw2-rv' + (x === p ? ' me' : '') + '"><span>' + (from + i + 1) + '</span><span><b>' + esc(text(x.name)) + '</b><small>' +
          esc(Y.fm642 ? Y.fm642(x.pos) || '' : x.pos || '') + '</small></span><span>' + (x.age || '') + '</span><span>' + (count(x.apps) ?? '–') + '</span><span>' +
          (count(x.minutes) == null ? '–' : x.minutes.toLocaleString('ko-KR')) + '</span><span>' + (x.apps >= 3 && rating(x.rating) ? x.rating.toFixed(2) : '–') + '</span></div>').join('') + '</div>');
    }
    const rows = [], mor = { superb:['최상','up'], 'very good':['매우 좋음','up'], good:['좋음','up'], okay:['보통',''], poor:['낮음','dn'], 'very poor':['낮음','dn'], abysmal:['낮음','dn'] }[String(p.morale || '').toLowerCase()];
    rows.push(['몸 상태', p.injured ? '<b class="dn">부상 중</b>' : '<b>뛸 수 있어요</b>']);
    if (mor) rows.push(['사기', '<b class="' + mor[1] + '">' + mor[0] + '</b>']);
    const team = Math.max(0,...squad.map(x => count(x.apps) || 0)), mins = count(p.minutes);
    if (mins != null && team >= 3) rows.push(['출전 비중', '<b>' + Math.min(100,Math.round(mins * 100 / (team * 90))) + '%</b> <small>팀 최다 출전 ' + team + '경기 기준</small>']);
    const end = day(p.contract), now = day(d.gameDate);
    if (valid(end) && valid(now)) { const mo = Math.round((Date.parse(end) - Date.parse(now)) / 2629800000);
      rows.push(['계약', '<b class="' + (mo <= 6 ? 'dn' : '') + '">' + (mo >= 12 ? Math.floor(mo / 12) + '년 ' + (mo % 12 ? mo % 12 + '개월 ' : '') : Math.max(0,mo) + '개월 ') + '남음</b>']); }
    if (rows.length > 1) out.push('<div class="pw2-panel pw2-now"><div class="pw2-head"><h3>지금 상태</h3></div>' + rows.map(r => '<div class="pw2-st"><span>' + r[0] + '</span><p>' + r[1] + '</p></div>').join('') + '</div>');
    return out.length ? '<div class="pw2-more3" style="--pw-m:' + out.length + '">' + out.join('') + '</div>' : '';
  }

  function fold(node, key, title, desc, memory) {
    const details = document.createElement('details');
    details.className = 'pw2-fold pw2-' + key;
    details.innerHTML = '<summary><b>' + title + '</b><span>' + desc + '</span></summary>';
    details.open = !!memory[key];
    details.addEventListener('toggle', function () { memory[key] = details.open; });
    node.before(details);
    details.appendChild(node);
  }

  function mount(card, d, p, shared, memory) {
    const board = card.querySelector(':scope > .dp-board, :scope > .pd-one > .dp-board');
    const hero = board && board.querySelector(':scope > .dp-hero');
    if (!hero || card.querySelector('.pw2')) return;
    const matches = historyRows(d, p, shared);
    const view = document.createElement('section');
    view.className = 'pw2';
    view.setAttribute('aria-label', p.name + ' 경기 기록');
    view.innerHTML = '<div class="pw2-stats">' + (timeline(matches, p, shared) + months(d, p, shared, matches) + ranks(d, p, hero)) + '</div>';
    // Move the real controls instead of cloning the face, compare button or memo input.
    const contract = board.nextElementSibling;
    const memo = card.querySelector(':scope > .pd-memo, :scope > .pd-one > .pd-memo');
    board.before(view);
    view.prepend(hero);
    try { view.insertAdjacentHTML('afterend', more(d, p)); } catch (e) { }
    fold(board, 'more', '상세 기록', '능력치 · 경기별 추이 · 이적 시세', memory);
    if (contract && contract.matches('.pd-sec:not(.pd-memo)'))
      fold(contract, 'contract', '계약과 성장', '주급 · 계약 만료 · 구단 경력', memory);
    if (memo && !memo.querySelector('.nt-list') && !memo.contains(document.activeElement))
      fold(memo, 'memo', '감독 메모', '메모 남기기', memory);
  }

  const style = document.createElement('style');
  style.id = 'pw2-style';
  style.textContent = `
  #drawerCard .pw2,#drawerCard .pw2-fold{--pw-fs:13px;--pw-sm:12px;--pw-h:16px;--pw-num:18px;--pw-gap:12px;--pw-pad:16px;font-size:var(--pw-fs);color:var(--ink);font-variant-numeric:tabular-nums}
  @media(min-width:2200px){#drawerCard .pw2,#drawerCard .pw2-fold{--pw-fs:15px;--pw-sm:14px;--pw-h:18px;--pw-num:20px;--pw-gap:14px;--pw-pad:18px}}
  #drawerCard .pw2{display:grid;grid-template-columns:minmax(240px,.85fr) minmax(0,2.7fr);grid-template-areas:"hero stats";gap:var(--pw-gap);margin-top:10px}
  #drawerCard .pw2 .dp-hero,#drawerCard .pw2-panel,#drawerCard .pw2-fold{border:1px solid var(--line);border-radius:6px;background:var(--panel,var(--bg2));min-width:0}
  #drawerCard .pw2 .dp-hero,#drawerCard .pw2-panel{padding:var(--pw-pad)}
  #drawerCard .pw2 .dp-hero{grid-area:hero;display:flex;flex-direction:column;align-items:flex-start;min-height:0;overflow-wrap:anywhere;border-top:3px solid var(--acc);gap:5px}
  #drawerCard .pw2 .dp-hero h2{max-width:calc(100% - 42px);font-size:21px;line-height:1.18;margin:0}
  #drawerCard .pw2 .dp-hero .dp-no{font-size:34px;top:8px}
  #drawerCard .pw2 .dp-hero>small{max-width:calc(100% - 44px)}
  #drawerCard .pw2 .dp-hero :is(.pd-face,img){width:104px;height:104px;object-fit:contain;margin:auto;border-radius:6px}
  #drawerCard .pw2 .dp-hero dl{grid-template-columns:auto minmax(0,1fr);margin:6px 0}
  #drawerCard .pw2 .dp-hero :is(dt,dd){padding-top:4px;border-top:1px solid var(--line)}
  #drawerCard .pw2 .dp-hero .cmp-add2{width:100%;height:auto;min-height:34px}
  #drawerCard .pw2-stats{display:grid;grid-area:stats;gap:var(--pw-gap);min-width:0;container-type:inline-size;container-name:pw2stats}
  #drawerCard .pw2-panel{box-sizing:border-box;align-self:stretch}
  #drawerCard .pw2-trend{grid-column:1/-1}
  /* pw-dup-v1 (PC k634 2560): the gfx61 profile block repeats the same 10 ratings and the squad goal bars → one view */
  #drawerCard:has(.pw2-trend) .g61.g61-player{display:none}
  #drawerCard .pw2-head,#drawerCard .pw2-key{display:flex;align-items:baseline;gap:6px 12px;flex-wrap:wrap;justify-content:space-between;color:var(--muted);font-size:var(--pw-sm)}
  #drawerCard .pw2 h3{margin:0;color:var(--ink);font-size:var(--pw-h);line-height:1.25;letter-spacing:-.03em;font-weight:800}
  #drawerCard .pw2-avg{margin-left:auto}
  #drawerCard .pw2-avg b{font-size:var(--pw-num);color:var(--ink);margin-left:4px}
  #drawerCard .pw2-diff b{font-size:var(--pw-fs);color:var(--acc)}
  #drawerCard .pw2-form{display:grid;list-style:none;max-width:calc(var(--pw-n) * 100px);margin:12px 0 8px;padding:0;gap:5px;grid-template-columns:repeat(var(--pw-n),minmax(0,1fr))}
  #drawerCard .pw2-form li{--pw-color:var(--muted);display:grid;justify-items:center;align-content:center;gap:3px;min-width:0;padding:8px 0 10px;border-radius:4px;border-bottom:3px solid var(--pw-color);background:var(--soft);background:color-mix(in srgb,var(--pw-color) 12%,var(--panel,var(--bg2)));font-size:var(--pw-sm)}
  #drawerCard .pw2-form li:last-child{outline:1px solid var(--acc);outline-offset:1px}
  #drawerCard .pw2-form .pw2-high{--pw-color:var(--good,var(--win,#39b98b))}
  #drawerCard .pw2-form .pw2-good{--pw-color:var(--info,#679cde)}
  #drawerCard .pw2-form .pw2-low{--pw-color:var(--bad,#d87068)}
  #drawerCard .pw2-form b{font-size:var(--pw-num);line-height:1.25;letter-spacing:-.025em;font-weight:800}
  #drawerCard .pw2-form time,#drawerCard .pw2-key,#drawerCard .pw2-note,#drawerCard .pw2-empty{color:var(--muted)}
  #drawerCard .pw2-empty{margin:14px 0 4px;font-size:var(--pw-fs);line-height:1.6}
  #drawerCard .pw2-note{margin:9px 0 0;font-size:var(--pw-sm)}
  /* Keep the original close control beside the sticky tabs while reading a long fold. */
  #drawer.dp-wide #drawerCard:has(>.pw2)>#drawerClose{position:sticky;float:right;top:0;right:0;z-index:4;margin-left:-34px}
  #drawer.dp-wide #drawerCard:has(>.pw2)>.pd-tabs{box-shadow:0 -8px 0 15px var(--bg2),46px -8px 0 15px var(--bg2)}
  #drawerCard .pw2-fold{margin-top:10px;scroll-margin-top:72px}
  #drawer.dp-wide #drawerCard.drawer-card .pw2-fold:not([open])>:not(summary){display:none!important}
  #drawerCard .pw2-fold>summary{display:flex;align-items:center;gap:6px 13px;list-style:none;padding:13px var(--pw-pad);cursor:pointer}
  #drawerCard .pw2-fold>summary:hover{background:var(--soft)}
  #drawerCard .pw2-fold>summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
  #drawerCard .pw2-fold>summary::after{content:"";margin-left:auto;margin-right:4px;width:7px;height:7px;flex:none;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg)}
  #drawerCard .pw2-fold[open]>summary::after{transform:rotate(225deg)}
  #drawerCard .pw2-fold>summary b{white-space:nowrap}
  #drawerCard .pw2-fold>summary span{font-size:var(--pw-sm);color:var(--muted)}
  #drawerCard .pw2-fold>.pd-sec{margin:0;border:0;border-top:1px solid var(--line)}
  body #drawer.dp-wide #drawerCard.drawer-card .pw2-more[open] .dp-board{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:none;grid-template-areas:none;align-items:start;margin:0;padding:10px}
  body #drawer.dp-wide #drawerCard.drawer-card .pw2-more .dp-board>*{grid-area:auto}
  body #drawer.dp-wide #drawerCard.drawer-card .pw2-more .dp-board>.dp-bars{grid-column:1/-1}
  @container pw2stats (max-width:680px){#drawerCard .pw2-form{grid-template-columns:repeat(min(5,var(--pw-n)),minmax(0,1fr))}}
  @container pw2stats (max-width:340px){#drawerCard .pw2-form{grid-template-columns:repeat(auto-fit,minmax(min(100%,52px),1fr))}}
  @media(max-width:920px){
    #drawerCard .pw2{grid-template-columns:minmax(0,1fr);grid-template-areas:"hero" "stats"}
    #drawerCard .pw2 .dp-hero{display:block}
    #drawerCard .pw2 .dp-hero :is(.pd-face,img){float:right;margin:0 0 8px 12px;width:72px;height:72px}
    #drawerCard .pw2 .dp-hero dl{width:auto}
    #drawerCard .pw2 .dp-hero .cmp-add2{width:auto;clear:both}
    body #drawer.dp-wide #drawerCard.drawer-card .pw2-more[open] .dp-board{grid-template-columns:minmax(0,1fr)}
    #drawerCard .pw2-more .dp-bars ol{grid-template-columns:repeat(6,minmax(0,1fr))}
  }
  #drawerCard .pw2-season .pw2-head{margin-bottom:9px}
  #drawerCard .pw2-month{display:grid;align-items:center;grid-template-columns:1fr 1.3fr 1fr 1fr;gap:5px;min-height:2.4em;border-top:1px solid var(--line);text-align:right}
  #drawerCard .pw2-month b{text-align:left}
  #drawerCard .pw2-month strong{color:var(--acc)}
  #drawerCard .pw2-month span:first-of-type{color:var(--muted)}
  #drawerCard .pw2-stats{grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);grid-template-rows:auto 1fr}
  #drawerCard .pw2-ranks .pw2-head{margin-bottom:9px}
  #drawerCard .pw2-rank{display:grid;grid-template-columns:2.2em 4.7em minmax(26px,1fr) 4.7em 3.7em;align-items:center;text-align:right;gap:7px;min-height:2.4em;border-top:1px solid var(--line)}
  #drawerCard .pw2-rank>span:first-child{text-align:left}
  #drawerCard .pw2-rank>span:last-child{font-size:var(--pw-sm);color:var(--muted)}
  #drawerCard .pw2-rank>i,#drawerCard .pw2-rank>i>i{display:block;height:7px;background:var(--line);border-radius:2px}
  #drawerCard .pw2-rank>i>i{background:var(--acc)}
  @container pw2stats (max-width:680px){#drawerCard .pw2-stats>.pw2-panel{grid-column:1/-1}}
  @container pw2stats (max-width:355px){
    #drawerCard .pw2-rank{grid-template-columns:1fr 1fr 1fr 1fr;gap:4px;padding:7px 0}
    #drawerCard .pw2-rank>i{grid-row:2;grid-column:1/-1}
  }
  #drawerCard .pw2-form .pw2-bar,#drawerCard .pw2-form .pw2-bar>i{display:block;height:5px;border-radius:2px}
  #drawerCard .pw2-form .pw2-bar{width:72%;background:var(--line)}
  #drawerCard .pw2-form .pw2-bar>i{background:var(--pw-color)}
  #drawerCard .pw2-more3{--pw-fs:13px;--pw-sm:12px;--pw-h:16px;--pw-pad:16px;display:grid;grid-template-columns:repeat(var(--pw-m),minmax(0,1fr));gap:12px;margin-top:12px;font-size:var(--pw-fs);color:var(--ink);font-variant-numeric:tabular-nums}
  #drawerCard .pw2-more3 .pw2-rivals{flex:1.35}
  #drawerCard .pw2-more3 h3{margin:0;color:var(--ink);font-size:var(--pw-h);font-weight:800;letter-spacing:-.03em}
  #drawerCard .pw2-more3 h4{margin:10px 0 2px;font-size:var(--pw-sm);color:var(--muted);font-weight:700}
  #drawerCard .pw2-more3 .pw2-head{margin-bottom:6px}
  #drawerCard .pw2-attr{display:grid;grid-template-columns:4.6em minmax(30px,1fr) 2em 2.4em;align-items:center;gap:8px;min-height:2em}
  #drawerCard .pw2-attr>i,#drawerCard .pw2-attr>i>i{display:block;height:7px;border-radius:2px;background:var(--line)}
  #drawerCard .pw2-attr.pw2-up>i>i{background:var(--good,var(--win,#39b98b))}
  #drawerCard .pw2-attr.pw2-dn>i>i{background:var(--bad,#d87068)}
  #drawerCard .pw2-attr b{text-align:right}
  #drawerCard .pw2-attr em{font-style:normal;text-align:right;color:var(--muted);font-size:var(--pw-sm)}
  #drawerCard .pw2-rv{display:grid;grid-template-columns:1.4em minmax(0,1fr) 2.4em 2.6em 3.6em 3em;gap:8px;align-items:center;min-height:2.3em;border-top:1px solid var(--line);text-align:right}
  #drawerCard .pw2-rv>span:nth-child(2){text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #drawerCard .pw2-rv small{margin-left:6px;color:var(--muted);font-size:var(--pw-sm)}
  #drawerCard .pw2-rvh{border-top:0;color:var(--muted);font-size:var(--pw-sm);min-height:1.6em}
  #drawerCard .pw2-rv.me{background:color-mix(in srgb,var(--acc) 14%,transparent);box-shadow:inset 3px 0 0 var(--acc)}
  #drawerCard .pw2-rv.me>span:first-child{padding-left:4px}
  #drawerCard .pw2-st{display:grid;grid-template-columns:5em minmax(0,1fr);gap:8px;align-items:baseline;min-height:2.3em;padding-top:6px;border-top:1px solid var(--line)}
  #drawerCard .pw2-st span{color:var(--muted)}
  #drawerCard .pw2-st p{margin:0}
  #drawerCard .pw2-st small{color:var(--muted);font-size:var(--pw-sm)}
  #drawerCard .pw2-more3 b.up{color:var(--good,var(--win,#39b98b))}
  #drawerCard .pw2-more3 b.dn{color:var(--bad,#d87068)}
  @media(min-width:2200px){#drawerCard .pw2-more3{--pw-fs:15px;--pw-sm:14px;--pw-h:18px;--pw-pad:18px}}
  @media(max-width:1500px){#drawerCard .pw2-more3{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:920px){#drawerCard .pw2-more3{grid-template-columns:minmax(0,1fr)}}
  `;
  if (!document.getElementById(style.id)) document.head.appendChild(style);
  Y.mods.pw2 = { mount };
})();
