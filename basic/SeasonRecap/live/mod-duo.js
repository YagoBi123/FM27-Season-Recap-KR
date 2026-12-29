/* 함께 뛰면 · 선수 지표. The archive is read only on entry or when the saved reports change.
   All interaction (including a season switch and the match list) uses those same rows. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || Y.mods.duo) return;
  const MIN = 300;
  const day = s => String(s || '').slice(0, 10);
  const name = m => String(m.n || m.m?.name || '').trim();
  const id = m => m?.id != null && String(m.id) !== '' && String(m.id) !== '0' ? String(m.id) : '';
  const num = t => t != null && t !== '' && Number.isFinite(+t) && +t >= 0 ? Math.round(+t) : null;
  const empty = () => ({ min: 0, gf: 0, ga: 0 });
  const rate = o => (o.gf - o.ga) * 90 / o.min;
  const time = e => {
    const match = /^\s*(45|90|105|120)\s*\+/.exec(e.tx || '');
    return match ? +match[1] : e.hf === 1 && e.t > 45 ? 45 : num(e.t);
  };
  // Unlabelled clock ticks just after 90 can be stoppage time. A confirmed incident at
  // 90+N is still 90. A shootout alone does not prove that extra time was played.
  function clock(x) {
    const tl = x.timeline || {}, events = tl.events || [];
    const end = tl.extra || tl.last >= 115 || x.men.some(p => p.m?.on >= 100 || p.m?.off >= 100) ||
      events.some(e => e && time(e) > 90 && (e.inc || e.tx || time(e) >= 100)) ||
      !events.length && x.ev.some(e => e.t >= 100) ? 120 : 90;
    const bound = t => t == null ? null : Math.min(end, t);
    const goals = events.length ? events.filter(e => e?.k === 'goal').map(e => ({ t: bound(time(e)), us: !!e.home === x.home })) :
      x.ev.map(e => ({ t: bound(time(e)), us: e.us }));
    if (goals.length !== x.gf + x.ga || goals.some(e => !e.t) || goals.filter(e => e.us).length !== x.gf) return null;
    const red = new Map();
    for (const e of events) {
      if (!e || e.k !== 'red' || (!!e.home !== x.home && e.home != null)) continue;
      let candidates = x.men.filter(p => id(e) ? id(p.m) === id(e) : name(p) === (e.who || '').trim());
      if (!candidates.length) candidates = x.men.filter(p => p.m?.red);
      if (!candidates.length) return null; // unidentified player: his exit cannot safely be attributed
      const marked = candidates.filter(p => p.m?.red);
      if (marked.length === 1) candidates = marked;
      for (const p of candidates) red.set(p, candidates.length === 1 ? bound(time(e)) : null);
    }
    return { x, end, goals, red, spans: new Map(), known: [] };
  }

  function prepare(rows, d, all) {
    const today = day(d.gameDate), season = d.season || rows.at(-1)?.season;
    const names = new Map(), faces = new Map(), by = new Map(), people = [], games = [], team = empty();
    const addId = (map, n, i) => {
      if (!i || !n) return;
      if (!map.has(n)) map.set(n, new Set());
      map.get(n).add(i);
    };
    for (const p of d.squad || []) if (p) addId(faces, String(p.name || '').trim(), id(p));
    let skipped = 0;
    for (const x of rows) {
      if (!x || today && day(x.date) > today || x.club && x.club !== d.club || !all && season && x.season !== season) continue;
      const g = x.men?.length && Array.isArray(x.ev) && clock(x);
      if (!g) { skipped++; continue; }
      games.push(g);
      team.min += g.end; team.gf += x.gf; team.ga += x.ga;
      for (const p of x.men) addId(names, name(p), id(p.m));
    }
    // A name-only row may join a known ID only if the name is unique across this period.
    for (const g of games) {
      for (const p of g.x.men) {
        const m = p.m || {}, n = name(p);
        if (!n) continue;
        const ids = names.get(n), duplicate = ids?.size > 1;
        if (!id(m) && duplicate) {
          for (const i of ids) g.spans.set('i:' + i, null);
          continue;
        }
        const i = id(m) || (ids && ids.values().next().value), key = i ? 'i:' + i : 'n:' + n;
        if (!by.has(key)) {
          const face = faces.get(n);
          const person = { key, i: people.length, n, label: duplicate ? n + ' #' + i : n,
            id: i || (face?.size === 1 ? face.values().next().value : ''), min: 0 };
          by.set(key, person); people.push(person);
        }
        const a = m.on != null ? num(m.on) : p.sub || p.min === null ? null : 0;
        let b = m.off == null ? g.end : num(m.off);
        if (g.red.has(p)) {
          const t = g.red.get(p);
          if (t != null) b = Math.min(t, b ?? g.end);
          else if (m.off == null) b = null;
        } else if ((m.gone || m.red) && m.off == null) b = null;
        // Present with a missing time is different from absent. A duplicate ID is also uncertain.
        if (g.spans.has(key) || a == null || b == null || b < a || a > 130 || b > 130) g.spans.set(key, null);
        else g.spans.set(key, { p: by.get(key), a: Math.min(g.end, a), b: Math.min(g.end, b),
          exit: m.off != null || g.red.has(p) || !!m.red });
      }
      for (const s of g.spans.values()) if (s && s.b > s.a) {
        s.p.min += s.b - s.a;
        g.known.push(s);
      }
      g.known.sort((a, b) => a.p.i - b.p.i);
    }
    const order = people.filter(p => p.min).sort((a, b) => b.min - a.min || a.i - b.i);
    return { games, team, avg: team.min ? rate(team) : 0, order, skipped, people, season };
  }

  // For the overview, intersect known spans directly. Only the shared interval's closing
  // minute can be an ambiguous one inside (start, end]. Remove it once, even for two goals.
  function rank(data, three) {
    const table = new Map(), N = data.people.length;
    function add(g, a, b, c) {
      const start = Math.max(a.a, b.a, c ? c.a : 0);
      let end = Math.min(a.b, b.b, c ? c.b : g.end);
      if (start >= end) return;
      if ((a.exit && a.b === end || b.exit && b.b === end || c?.exit && c.b === end) &&
          g.goals.some(e => e.t === end)) end--;
      if (start >= end) return;
      const k = c ? (a.p.i * N + b.p.i) * N + c.p.i : a.p.i * N + b.p.i;
      let row = table.get(k);
      if (!row) {
        row = { k, men: c ? [a.p, b.p, c.p] : [a.p, b.p], min: 0, gf: 0, ga: 0 };
        table.set(k, row);
      }
      row.min += end - start;
      for (const e of g.goals) if (e.t > start && e.t <= end) e.us ? row.gf++ : row.ga++;
    }
    for (const g of data.games) {
      const m = g.known;
      for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) {
        if (three) for (let k = j + 1; k < m.length; k++) add(g, m[i], m[j], m[k]);
        else add(g, m[i], m[j], null);
      }
    }
    const enough = [];
    let closest;
    for (const row of table.values()) {
      if (!closest || closest.min < row.min) closest = row;
      if (row.min < MIN) continue;
      row.net = rate(row); row.delta = row.net - data.avg;
      enough.push(row);
    }
    const best = enough.filter(r => r.delta > 1e-8).sort((a,b) => b.delta - a.delta || b.min - a.min).slice(0, 3);
    const low = enough.filter(r => r.delta < -1e-8).sort((a,b) => a.delta - b.delta || b.min - a.min).slice(0, 3);
    const find = men => table.get(men.map(p => p.i).sort((a,b) => a-b).reduce((k, n) => k * N + n, 0));
    return { table, enough, closest, best, low, find, three };
  }

  // Split only a selected group at entry and exit boundaries. No per-minute loop.
  function compare(data, men) {
    const both = empty(), one = empty(), matches = [];
    let skipped = data.skipped;
    for (const g of data.games) {
      const spans = men.map(p => g.spans.get(p.key));
      if (spans.includes(null)) { skipped++; continue; }
      const active = spans.filter(Boolean);
      if (!active.length) continue;
      const together = empty(), apart = empty(), cuts = [0, g.end];
      for (const s of active) cuts.push(s.a, s.b);
      cuts.sort((a,b) => a-b);
      for (let j = 1; j < cuts.length; j++) {
        const a = cuts[j-1], b = cuts[j];
        if (a === b) continue;
        const n = active.filter(s => s.a < b && s.b >= b).length;
        const bucket = n === men.length ? together : n === 1 ? apart : null;
        if (!bucket) continue;
        // An incoming substitute also makes that last minute of the preceding interval uncertain.
        const change = active.some(s => s.a === b || s.exit && s.b === b);
        let conflict = false;
        for (const e of g.goals) if (e.t > a && e.t <= b) {
          if (change && e.t === b) conflict = true;
          else e.us ? bucket.gf++ : bucket.ga++;
        }
        bucket.min += b - a - (conflict ? 1 : 0);
      }
      if (!together.min && !apart.min) continue;
      for (const f of ['min', 'gf', 'ga']) { both[f] += together[f]; one[f] += apart[f]; }
      matches.push({ x: g.x, together, apart });
    }
    return { both, one, matches: matches.reverse(), skipped };
  }

  const esc = x => Y.esc(String(x ?? ''));
  const fmt = x => Math.abs(x) < .005 ? '0.00' : (x > 0 ? '+' : '') + x.toFixed(2);
  const title = men => esc(men.map(p => p.label).join(' · '));
  const minutes = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '분';
  function faces(men) {
    return '<span class="duo-faces" aria-hidden="true">' + men.map(p =>
      Y.faceHtml && /^\d+$/.test(p.id) ? Y.faceHtml(p.id, p.n, 'face duo-face') :
      '<span class="duo-face">' + esc(Array.from(p.n)[0]) + '</span>').join('') + '</span>';
  }
  function control(value, label, active) {
    return `<button type="button" data-duo="${value}" aria-pressed="${active}">${label}</button>`;
  }
  function leaders(list, good, chosen) {
    const heading = good ? '잘 맞는 짝' : '아쉬운 짝';
    return `<section class="duo-table duo-${good ? 'good' : 'low'}">
      <div class="duo-line"><h3>${heading}</h3><span>팀 평균보다 ${good ? '높아요' : '낮아요'}</span></div>
      ${list.map((r,i) => `<button type="button" class="duo-rank" data-duo="pick-${r.k}" aria-pressed="${chosen === r}" title="${title(r.men)}">
        <span>${i + 1}</span>${faces(r.men)}<b>${title(r.men)}</b><span>${minutes(r.min)}</span><strong>${fmt(r.delta)}</strong>
      </button>`).join('') || '<p class="duo-none">아직 이쪽에 해당하는 짝이 없어요.</p>'}</section>`;
  }
  function matrix(data, rank, s, chosen) {
    const anchor = rank.three && data.people[s.anchor];
    const order = data.order.filter(p => p !== anchor);
    const count = Math.max(0, s.limit - (anchor ? 1 : 0)), visible = order.slice(0, count);
    // A ranked combination outside the first eight stays in view when picked.
    const picks = chosen?.men || [];
    let pinned = !!anchor && !data.order.slice(0,s.limit).includes(anchor);
    for (const p of picks) if (p !== anchor && !visible.includes(p)) {
      const i = visible.findLastIndex(q => !picks.includes(q));
      if (i >= 0) { visible[i] = p; pinned = true; }
    }
    const label = p => `<span title="${esc(p.label)}">${esc(p.label)}</span>`;
    const cols = visible.length - 1;
    const pivot = rank.three ? `<label class="duo-base">함께할 선수
      <select data-duo-anchor>${data.order.map(p => `<option value="${p.i}"${p === anchor ? ' selected' : ''}>${esc(p.label)}</option>`).join('')}</select></label>` : '';
    const cells = visible.slice(0, -1).map((p,i) => {
      const row = visible.slice(i+1).map(q => {
        const men = anchor ? [anchor, p, q] : [p, q];
        const r = rank.find(men), valid = r?.min >= MIN, names = title(men);
        if (!valid) return `<td><span class="duo-short" title="${names} · 시간 적음">시간 적음</span></td>`;
        const info = names + ' · 90분당 골 차 ' + fmt(r.net) + ' · 팀 평균과의 차이 ' + fmt(r.delta);
        const tint = Math.round(Math.sqrt(Math.min(Math.abs(r.delta) / 1.15, 1)) * 46);
        return `<td><button type="button" class="duo-cell duo-${r.delta >= 0 ? 'good' : 'low'}"
          style="--mix:${tint}%" data-duo="pick-${r.k}" title="${info}" aria-label="${info}" aria-pressed="${r === chosen}">${fmt(r.net)}</button></td>`;
      }).join('');
      return `<tr><th scope="row">${label(p)}</th>${i ? '<td colspan="' + i + '"></td>' : ''}${row}</tr>`;
    }).join('');
    return `<section class="duo-box duo-map">
      <div class="duo-line"><h3>같이 뛴 90분당 골 차</h3>${pivot}<span>${anchor ? visible.length + 1 : visible.length}명 표시</span></div>
      <div class="duo-legend"><span class="duo-low">평균 아래</span><i></i><b>팀 평균 ${fmt(data.avg)}</b><i></i><span class="duo-good">평균 위</span></div>
      <div class="duo-scroll"><table aria-label="${anchor ? esc(anchor.label) + ' 선수를 포함한 세' : '두'} 선수의 90분당 골 차" style="min-width:${104 + cols * 72}px">
        <thead><tr><th></th>${visible.slice(1).map(p => `<th scope="col">${label(p)}</th>`).join('')}</tr></thead>
        <tbody>${cells}</tbody></table></div>
      <div class="duo-line duo-foot"><span>${pinned ? '선택한 짝을 표에 넣었어요.' : '많이 뛴 순서예요.'} 같이 뛴 시간이 300분 미만이면 수치를 숨겨요.</span>
      ${order.length > visible.length ? '<button type="button" data-duo="more">더 보기</button>' : ''}
      ${s.limit > 8 ? '<button type="button" data-duo="less">접기</button>' : ''}</div>
    </section>`;
  }
  function matchList(matches) {
    return `<details class="duo-games"><summary>경기 ${matches.length}개 보기</summary>
      <div><table><thead><tr><th>날짜 · 상대</th><th>같이</th><th>따로</th></tr></thead>
      <tbody>${matches.map(({x, together, apart}) => {
        const part = t => t.min ? `${t.min}분<br>${t.gf}득점 ${t.ga}실점` : '없음';
        const op = esc(x.opp) + ' (' + (x.home ? '홈' : '원정') + ')';
        return `<tr><td>${esc(day(x.date))}<br>${x.id ? '<button type="button" data-mcsel="' + esc(x.id) + '">' + op + '</button>' : op}</td>
          <td>${part(together)}</td><td>${part(apart)}</td></tr>`;
      }).join('')}</tbody></table></div></details>`;
  }
  function details(data, chosen, rank) {
    const {both, one, matches, skipped} = compare(data, chosen.men);
    const line = (field, label) => {
      const a = both[field] * 90 / both.min, b = one.min ? one[field] * 90 / one.min : null;
      const scale = Math.max(a,b,.1);
      const bar = (v, title, o, cl) => `<div class="duo-bar ${cl}"><span>${title}</span>
        <span>${o.min ? o[field] + '골' : ''}</span><i><i style="width:${(100 * v / scale).toFixed(2)}%"></i></i><b>${v == null ? '없음' : v.toFixed(2)}</b></div>`;
      return `<section class="duo-stat"><div class="duo-line"><b>${label}</b><span>90분당</span></div>
        ${bar(a, '같이', both, field === 'gf' ? 'duo-good' : 'duo-low')}${bar(b, '따로', one, '')}</section>`;
    };
    return `<aside class="duo-box duo-detail" aria-live="polite">
      <div class="duo-title">${faces(chosen.men)}<h3>${title(chosen.men)}</h3></div>
      <div class="duo-line duo-min"><b>같이 ${minutes(both.min)}</b><b>따로 ${minutes(one.min)}</b></div>
      <p>기록이 온전한 ${matches.length}경기로 셌어요.${skipped ? ' 불완전한 ' + skipped + '경기는 뺐어요.' : ''}</p>
      ${line('gf','넣은 골')}${line('ga','먹은 골')}
      <p class="duo-note">${one.min ? '따로는 ' + (rank.three ? '셋' : '둘') + ' 중 한 명만 뛴 시간이에요.' : '한 명만 뛴 시간은 아직 없어요.'}
      교체나 퇴장과 골이 겹친 분은 골과 함께 뺐어요.</p>${matchList(matches)}</aside>`;
  }
  const seen = data => (data.games.length ? `지금까지 온전한 경기 ${data.games.length}개를 셌어요.` : '아직 온전한 경기가 없어요.') + (data.skipped ? ` 기록이 빠진 경기 ${data.skipped}개는 뺐어요.` : '');
  function waiting(rank, data) {
    const r = rank.closest, min = r?.min || 0;
    return `<aside class="duo-box duo-wait">
      ${r ? faces(r.men) + '<h3>' + title(r.men) + '</h3>' : ''}
      <strong>${MIN - min}분 더 뛰면 돼요</strong>
      <div class="duo-progress"><i style="width:${(min / MIN * 100).toFixed(2)}%"></i></div>
      <p>${r ? '함께 뛴 시간이 가장 긴 짝이에요.' : '시간을 확인할 수 있는 짝이 아직 없어요.'}
      같이 300분을 채우면 90분당 득점과 실점을 비교할 수 있어요.</p>
      <p>${seen(data)}</p>
    </aside>`;
  }
  function html(d, data, rank, s) {
    const pivot = s.three && data.people[s.anchor];
    const chosen = rank.table.get(s.picked);
    const header = `<div class="duo-head">
      <div class="duo-label"><svg width="36" height="32" viewBox="0 0 36 32" fill="none" aria-hidden="true">
        <circle cx="12" cy="16" r="10" stroke="currentColor" stroke-width="2.5"/>
        <circle cx="24" cy="16" r="10" stroke="currentColor" stroke-width="2.5"/>
        <path d="M18 8Q26 16 18 24Q10 16 18 8" fill="currentColor"/></svg>
        <h2>함께 뛰면</h2><span>${esc(d.club)} · ${s.all ? '전체 시즌' : esc(data.season || '이번 시즌')}</span></div>
      <div class="duo-pills" role="group" aria-label="인원">${control('two','둘씩', !s.three)}${control('three','셋씩',s.three)}</div>
      <div class="duo-pills" role="group" aria-label="기간">${control('this','이번 시즌',!s.all)}${control('all','전체',s.all)}</div>
    </div>`;
    if (data.order.length < (s.three ? 3 : 2)) return header + `<div class="duo-box duo-empty"><h3>같이 뛴 기록을 기다리고 있어요</h3>
      <p>출전 시간과 골 시간이 남은 경기부터 세요. 300분이 모이면 짝을 비교할 수 있어요.</p><p>${seen(data)}</p></div>`;
    const top = rank.enough.length ? `<div class="duo-summary">90분당 골 차가 팀 평균과 얼마나 다른지 보여 줘요.</div>
      <div class="duo-leaders">${leaders(rank.best,true,chosen)}${leaders(rank.low,false,chosen)}</div>` : '';
    const panel = chosen?.min >= MIN ? details(data, chosen, rank) : rank.enough.length ?
      '<aside class="duo-box duo-wait"><h3>표에서 짝을 골라 보세요</h3><p>300분을 함께 뛴 짝을 누르면 같이 뛸 때와 한 명만 뛸 때를 견줘요. ' +
      (pivot ? '함께할 선수를 바꿀 수도 있어요.' : '더 보기로 다른 선수를 볼 수 있어요.') + '</p></aside>' : waiting(rank, data);
    return header + top + `<div class="duo-body">${matrix(data,rank,s,chosen)}${panel}</div>`;
  }
  function choose(s) {
    const { data, rank } = s;
    let picked = rank.table.get(s.picked);
    if (!picked || picked.min < MIN) {
      const first = data.order.slice(0,8);
      if (s.three && s.anchor != null) picked = rank.enough.find(r => r.men.some(p => p.i === s.anchor));
      else picked = rank.enough.reduce((best,r) => r.men.every(p => first.includes(p)) &&
        (!best || r.delta > best.delta || r.delta === best.delta && r.min > best.min) ? r : best, null);
      s.picked = picked?.k;
    }
    if (s.three && (!data.people[s.anchor] || picked && !picked.men.some(p => p.i === s.anchor))) {
      s.anchor = (picked?.men[0] || data.order[0])?.i;
    }
  }
  function draw(box, s, focus) {
    const key = s.all ? 'all' : 'season';
    s.data = s.cache[key] ||= prepare(s.rows, s.d, s.all);
    s.rank = s.data[s.three ? 'triples' : 'pairs'] ||= rank(s.data, s.three);
    choose(s);
    const old = box.querySelector('.duo-scroll'), left = old?.scrollLeft, top = old?.scrollTop;
    box.innerHTML = '<div class="duo-app">' + html(s.d, s.data, s.rank, s) + '</div>';
    const next = box.querySelector('.duo-scroll');
    if (next && left != null && focus) { next.scrollLeft = left; next.scrollTop = top; }
    if (focus) box.querySelector(focus)?.focus({preventScroll:true});
  }
  function render(d, box) {
    const Q = Y.mods.recq, list = Y.state?.mcS?.list, prev = box._duo;
    const club = JSON.stringify([d.career,d.club]);
    const sig = JSON.stringify([club, d.season, day(d.gameDate), list?.length, Q.stamp?.(list?.[0]), d.recent?.[0]]);
    if (prev?.sig === sig && box.querySelector('.duo-app')) { box._yagobiSame = true; return; }
    css();
    const s = { d: { club:d.club, season:d.season, gameDate:d.gameDate, squad:d.squad }, rows: (Q.timed || Q.rows)(d), club, sig, cache: {}, limit: 8, all: prev?.club === club && prev.all,
      three: prev?.club === club && prev.three };
    box._duo = s;
    draw(box, s);
    box.onclick = e => {
      const node = e.target.closest?.('[data-duo]');
      if (!node) return;
      const action = node.dataset.duo;
      if (action.startsWith('pick-')) s.picked = +action.slice(5);
      else if (action === 'more') s.limit += 4;
      else if (action === 'less') s.limit = 8;
      else {
        if (action === 'two' || action === 'three') s.three = action === 'three';
        if (action === 'all' || action === 'this') s.all = action === 'all';
        s.picked = s.anchor = null;
        s.limit = 8;
      }
      draw(box, s, (node.classList.contains('duo-cell') ? '.duo-cell' : '') + '[data-duo="' + action + '"]');
    };
    box.onchange = e => {
      if (!e.target.matches('[data-duo-anchor]')) return;
      s.anchor = +e.target.value; s.picked = null;
      draw(box, s, '[data-duo-anchor]');
    };
  }

  function css() {
    if (document.getElementById('duo-css')) return;
    const st = document.createElement('style');
    st.id = 'duo-css';
    st.textContent = `
.duo-app{--fg:var(--ink);--dim:color-mix(in srgb,var(--muted) 78%,var(--ink));--up:#efb849;--dn:#e57467;--rad:var(--r,12px);
  --key:var(--acc-t,var(--acc));font-size:15px;font-variant-numeric:tabular-nums;color:var(--fg);container-type:inline-size;line-height:1.5}
[data-uiskin=pixel-town] .duo-app{--rad:3px;--up:#56c990;--dn:#ef8576}
.duo-app .duo-good{--tone:var(--up)}.duo-app .duo-low{--tone:var(--dn)}
.duo-app :is(h2,h3,p){margin:0;overflow-wrap:anywhere}.duo-app h2{font-size:25px;letter-spacing:-.03em;line-height:1.25}
.duo-app h3{font-size:17px;color:var(--fg)}.duo-app p,.duo-app .duo-summary,.duo-app .duo-label span{font-size:14px;color:var(--dim)}
.duo-app :is(button,select){font:inherit;line-height:1.35;color:inherit;cursor:pointer;background:transparent;border:0;margin:0}
.duo-app :is(button,select,summary):focus-visible{outline:2px solid var(--key);outline-offset:-2px}
.duo-app :is(.duo-head,.duo-label,.duo-pills,.duo-line,.duo-title,.duo-legend,.duo-base){display:flex;align-items:center;gap:10px}
.duo-app :is(.duo-head,.duo-label,.duo-line){flex-wrap:wrap}.duo-app .duo-label{margin-right:auto}
.duo-app .duo-label svg{color:var(--key)}.duo-app .duo-label span{margin-left:4px}
.duo-app .duo-pills{gap:2px;background:var(--panel);border:1px solid var(--line);border-radius:var(--rad);padding:3px}
.duo-app .duo-pills button{font-size:14px;padding:6px 14px;font-weight:700;border-radius:calc(var(--rad) * .7);color:var(--dim)}
.duo-app .duo-pills button:hover{color:var(--fg)}.duo-app .duo-pills button[aria-pressed=true]{color:var(--on-acc);background:var(--acc)}
.duo-app .duo-summary{margin:4px 0 10px}
.duo-app :is(.duo-leaders,.duo-body){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.duo-app .duo-body{grid-template-columns:minmax(0,1.7fr) minmax(335px,1fr);margin-top:14px;align-items:start}
.duo-app :is(.duo-box,.duo-table){padding:16px 18px;background:var(--panel);border:1px solid var(--line);border-radius:var(--rad);min-width:0}
.duo-app .duo-table{background:linear-gradient(100deg,color-mix(in srgb,var(--tone) 7%,var(--panel)),var(--panel) 80%);padding:12px 16px 9px}
.duo-app .duo-line{justify-content:space-between;font-size:13px;color:var(--dim);gap:6px}
.duo-app .duo-table .duo-line{margin-bottom:5px}.duo-app .duo-table h3:before{content:'';display:inline-block;width:4px;height:16px;background:var(--tone);border-radius:2px;margin-right:9px;vertical-align:-2px}
.duo-app .duo-rank{width:100%;display:grid;grid-template-columns:18px auto minmax(0,1fr) auto 62px;align-items:center;gap:10px;text-align:left;padding:5px 6px;border-radius:7px}
.duo-app .duo-rank>span:not(.duo-faces){color:var(--dim);font-size:13px;text-align:center}
.duo-app .duo-rank>strong{font-size:18px;text-align:right;color:color-mix(in srgb,var(--tone) 74%,var(--fg))}
.duo-app .duo-rank>b,.duo-app .duo-scroll th span{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.duo-app .duo-rank[aria-pressed=true],.duo-app .duo-rank:hover{background:color-mix(in srgb,var(--tone) 14%,var(--panel))}
.duo-app .duo-rank[aria-pressed=true]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tone) 50%,var(--panel))}
.duo-app .duo-faces{display:inline-flex;align-items:center;flex:none;isolation:isolate}
.duo-app .duo-faces .duo-face{display:inline-grid;place-items:center;width:34px;height:34px;object-fit:contain;border-radius:50%;background:var(--soft);color:var(--fg);border:2px solid var(--panel);font-size:14px}
.duo-app .duo-face:not([hidden])~.duo-face:not([hidden]){margin-left:-8px}
.duo-app .duo-title .duo-face,.duo-app .duo-wait .duo-face{width:44px;height:44px;font-size:17px}
.duo-app .duo-legend{justify-content:center;font-size:13px;color:var(--dim);margin:14px 0 8px}
.duo-app .duo-legend i{height:8px;flex:1;max-width:64px;background:linear-gradient(to right,var(--dn),var(--soft))}
.duo-app .duo-legend i:last-of-type{background:linear-gradient(to left,var(--up),var(--soft))}
.duo-app .duo-scroll{overflow:auto;max-height:490px;scrollbar-width:thin}.duo-app table{width:100%;font-size:13px;color:var(--fg)}
.duo-app .duo-scroll table{table-layout:fixed;border-spacing:4px 4px;border-collapse:separate}
.duo-app .duo-scroll :is(th,td){padding:0!important;font-size:13px!important}.duo-app th{font-weight:600;color:var(--dim);text-align:center}
.duo-app .duo-scroll th{height:32px;background:var(--panel);position:sticky;z-index:1;left:0}
.duo-app .duo-scroll th:first-child{width:104px;text-align:right;padding-right:6px!important}
.duo-app .duo-scroll thead th{top:0;left:auto;z-index:2}.duo-app .duo-scroll thead th:first-child{left:0;z-index:3}
.duo-app :is(.duo-cell,.duo-short){width:100%;height:clamp(38px,3.75cqw,50px);display:grid;place-items:center;background:var(--soft);border-radius:calc(var(--rad) * .5);white-space:nowrap;padding:0}
.duo-app .duo-short{color:var(--dim);font-size:13px}.duo-app .duo-cell{font-weight:800;font-size:clamp(15px,1.55cqw,20px);background:color-mix(in srgb,var(--tone) var(--mix),var(--soft))}
.duo-app .duo-cell:is(:hover,[aria-pressed=true]){box-shadow:inset 0 0 0 2px var(--fg)}
.duo-app .duo-cell[aria-pressed=true]{background:var(--tone);color:#151922}
.duo-app .duo-foot{margin-top:14px}.duo-app .duo-foot span{margin-right:auto}.duo-app :is(.duo-foot button,select){border:1px solid var(--line);background:var(--soft);color:var(--fg);padding:6px 10px;border-radius:6px;font-size:14px;max-width:160px}
.duo-app .duo-title h3{font-size:18px}.duo-app .duo-min{font-size:15px;color:var(--fg);justify-content:flex-start;gap:16px;margin:10px 0 3px}
.duo-app .duo-stat{margin-top:13px;border-top:1px solid var(--line);padding-top:10px}
.duo-app .duo-stat b{font-size:15px;color:var(--fg)}.duo-app .duo-bar{display:grid;grid-template-columns:34px 44px 1fr 46px;align-items:center;gap:7px;font-size:13px;margin-top:5px;color:var(--dim);text-align:right}
.duo-app .duo-bar>span:first-child{text-align:left}.duo-app .duo-bar i,.duo-app .duo-progress{display:block;height:10px;background:var(--soft);border-radius:3px}
.duo-app .duo-bar i i,.duo-app .duo-progress i{display:block;height:100%;background:var(--tone,var(--muted));border-radius:inherit}
.duo-app .duo-note{padding:9px 12px;margin-top:12px;background:var(--soft);border-left:3px solid var(--key);font-size:13px;color:var(--fg)}
.duo-app .duo-games{margin-top:12px}.duo-app summary{cursor:pointer;font-size:14px;font-weight:700;color:var(--key)}
.duo-app .duo-games>div{max-height:330px;overflow:auto;margin-top:8px}
.duo-app .duo-games table{border-collapse:collapse}.duo-app .duo-games :is(td,th){padding:5px 4px;text-align:right;white-space:nowrap}
.duo-app .duo-games td{border-top:1px solid var(--line)}.duo-app .duo-games :is(td,th):first-child{text-align:left;white-space:normal;overflow-wrap:anywhere}
.duo-app .duo-games button{padding:0;text-align:left;text-decoration:underline;text-underline-offset:3px}
.duo-app :is(.duo-empty,.duo-wait,.duo-none){padding:42px 24px;text-align:center}
.duo-app .duo-empty{margin-top:16px}.duo-app .duo-wait h3{margin-top:8px}
.duo-app .duo-wait strong{display:block;margin-top:20px;color:var(--key);font-size:22px}
.duo-app .duo-progress{margin:12px auto 18px;max-width:280px;--tone:var(--acc)}
@container (max-width:1040px){.duo-app .duo-body{grid-template-columns:1fr}.duo-app .duo-rank{gap:6px}.duo-app .duo-legend{flex-wrap:wrap}}
@container (max-width:760px){.duo-app .duo-leaders{grid-template-columns:1fr}.duo-app .duo-label{width:100%}.duo-app .duo-summary{margin-top:10px}.duo-app :is(.duo-box,.duo-table){padding:12px}.duo-app .duo-scroll th:first-child{width:78px}}
@container (max-width:430px){.duo-app .duo-rank>span:nth-last-child(2){display:none}.duo-app .duo-rank{grid-template-columns:15px auto minmax(0,1fr) 54px}.duo-app .duo-pills button{padding:6px 9px}}
`;
    document.head.appendChild(st);
  }
  Y.mods.duo = { prepare, rank, compare, render, html };
})();
