// yu5-form-v1: loaded on demand only. Shared per-snapshot rating index, no polling.
(function () {
  'use strict';
  const Y = window.YG, esc = Y.esc;
  const styles = [];
  function css(text) { styles.push(text); }
  function empty(text) { return '<p class="yu5-empty">' + esc(text) + '</p>'; }
  function early(d) {
    return !(d?.status?.played >= 3 || d?.recent?.length >= 3 ||
      (d?.fixtures || []).filter(f => f && /^[WDL]$/.test(f.r)).length >= 3);
  }
  function tone(r) {
    return !(r > 0) ? 'yu5-na' : r >= 7.5 ? 'yu5-high' : r >= 7 ? 'yu5-good' : r >= 6.6 ? 'yu5-mid' : 'yu5-low';
  }
  const displayRating = r => r.toFixed(tone(+r.toFixed(1)) === tone(r) ? 1 : 2);
  const validId = id => id != null && id !== '' && String(id) !== '0';
  const keyOf = p => validId(p.id) ? String(p.id) : '@' + Y.cleanName(p.name);
  const snapshots = new WeakMap();
  function ratings(d) {
    const stamp = [d.version, d.gameDate, d.career, d.club, d.season].join('|');
    const prev = snapshots.get(d);
    if (prev && prev.stamp === stamp) return prev;
    const byId = new Map(), rows = new Map(), ids = new Map(), names = new Map(), sched = new Map();
    const dict = () => Object.create(null);
    const form = dict(), formG = dict(), mom = dict(), cs = dict(), A = dict(), subOn = dict();
    const day = s => String(s || '').slice(0, 10);
    const clean = s => Y.cleanName(s || '');
    for (const p of d.squad || []) {
      const n = clean(p.name);
      names.set(n, names.has(n) ? null : p);
      if (validId(p.id)) ids.set(String(p.id), p);
    }
    function identify(id, name) {
      if (!validId(id)) return names.get(clean(name));
      const p = ids.get(String(id)), other = names.get(clean(name));
      return p || (other && !validId(other.id) ? other : null);
    }
    // Keep a column even if nobody received a rating. Never backfill a missing
    // team match with an older appearance. A replay must match the new result.
    function slot(g) {
      const date = day(g.date), opp = clean(g.opp);
      if (!date || !opp || (d.gameDate && date > day(d.gameDate)) || (d.clubJoined && date < day(d.clubJoined))) return;
      const k = date + '|' + opp;
      let t = sched.get(k);
      if (t && ['gf','ga','home'].some(f => t[f] != null && g[f] != null && +t[f] !== +g[f])) return;
      if (!t) sched.set(k, t = { date, opp, home:g.home, gf:g.gf, ga:g.ga, comp:g.comp, league:g.league ?? g.lg, line:new Map() });
      else if (t.home == null) t.home = g.home;
      return t;
    }
    for (const g of Y.seasonGames(d) || []) if (g && /^[WDL]$/.test(g.res)) slot(g);
    // sideBoards' original perf deltas win. Multi-match deltas cannot be assigned.
    for (const g of Y.perfAll(d)?.games || []) {
      if (!g || g.multi) continue;
      const t = slot(g);
      if (!t || t.perf) continue;
      t.perf = true;
      let best;
      for (const x of g.ps || []) {
        if (!x) continue;
        const p = identify(x.id, x.n), n = clean(x.n);
        if (p) {
          const k = keyOf(p);
          if (!rows.has(k)) rows.set(k, []);
          rows.get(k).push({ g, x });
          if (x.r > 0 && x.r <= 10) t.line.set(k, { r:+x.r, m:x.m || 0 });
          if (+g.ga === 0 && x.m >= 60 && (p.keeper || p.line === 1)) cs[n] = (cs[n] || 0) + 1;
        }
        if (x.r > 0 && (!best || x.r > best.r)) best = x;
      }
      if (best) mom[best.n] = (mom[best.n] || 0) + 1;
    }
    // The archive is career-wide. Restrict undated-season records to known fixtures.
    for (const r of Y.mcStore(d)?.list || []) {
      if (!r || !r.date || r.live || (r.season && d.season && r.season !== d.season)) continue;
      const mh = r.mineHome != null ? !!r.mineHome : r.home === d.club;
      if ((mh ? r.home : r.away) !== d.club) continue;
      const opp = mh ? r.away : r.home, date = day(r.date);
      if (!sched.has(date + '|' + clean(opp)) && !(d.season && d.season === r.season && r.hs != null && r.as != null)) continue;
      const t = slot({date, opp, home:mh, gf:mh ? r.hs : r.as, ga:mh ? r.as : r.hs, comp:r.comp});
      if (!t || t.filed) continue;
      t.filed = true;
      for (const m of (mh ? r.hMen : r.aMen) || []) {
        if (!m || !m.name) continue;
        const n = clean(m.name), p = identify(m.id, n);
        if (p && m.rating > 0 && m.rating <= 10 && !t.line.has(keyOf(p))) t.line.set(keyOf(p), { r:+m.rating, m:0 });
        if (!t.perf) continue;
        const a = A[n] || (A[n] = { kp:0, tk:0, ps:0, ok:0, xg:0, g:0, xn:0 });
        a.kp += +m.keyPasses || 0; a.tk += (+m.tackles || 0) + (+m.interceptions || 0);
        a.ps += +m.passes || 0; a.ok += +m.passesOk || 0;
        if (m.xg != null) { a.xg += +m.xg || 0; a.g += +m.goals || 0; a.xn++; }
        (subOn[date] || (subOn[date] = dict()))[n] = m.on != null && !isNaN(m.on) ? 1 : 0;
      }
    }
    const matches = Array.from(sched.values()).sort((a,b) => a.date.localeCompare(b.date));
    for (let i = matches.length - 1; i >= 0; --i) {
      const t = matches[i];
      const lg = t.league !== false && !/컵|cup|trophy|shield|챔피언스|유로파|컨퍼런스|champions|europa|conference/i.test(t.comp || '');
      for (const [k,x] of t.line) {
        if (!byId.has(k)) byId.set(k, new Array(matches.length));
        byId.get(k)[i] = x.r;
        (form[k] || (form[k] = [])).push(x.r);
        (formG[k] || (formG[k] = [])).push({d:t.date, lg, m:x.m});
      }
      delete t.line;
    }
    const result = { stamp, matches, byId, rows, form, formG, mom, cs, A, subOn, keyOf };
    snapshots.set(d, result);
    return result;
  }
  function leaders(d, players, render, fallback) {
    return render(d, players, ratings(d)) || fallback(players, ['rating','goals','assists','ga','mins','p90']);
  }
  function short(opp) {
    const s = opp.trim().replace(/^(FC|AFC)\s+/i,'').replace(/\s+/g,'');
    const letters = Array.from(s);
    if (/^맨체스터/.test(s)) return /시티/.test(s) ? '맨시티' : /유나이티드/.test(s) ? '맨유' : '맨체스터';
    return letters.slice(0, /[가-힣]/.test(s) ? 4 : 3).join('').toUpperCase();
  }
  let collapsed = false, expanded = false;
  function grid(d) {
    if (Y.matchOn?.()) return empty('경기 후에 최근 폼을 확인할 수 있어요.');
    const {matches,byId} = ratings(d), recent = matches.slice(-8);
    if (recent.length < 3) return empty('3경기를 치르면 선수별 폼을 볼 수 있어요.');
    const list = (d.squad || []).filter(p => byId.get(keyOf(p))?.slice(-8).some(Number.isFinite))
      .sort((a,b) => (b.minutes || 0) - (a.minutes || 0));
    if (!list.length) return empty('아직 최근 경기의 선수 평점이 없어요.');
    const title = m => esc([m.date,m.opp,m.home == null ? '' : m.home ? '홈' : '원정'].filter(Boolean).join(' · '));
    const head = recent.map(m => '<div role="columnheader" title="' + title(m) + '">' + esc(short(m.opp))
      + '<small>' + (m.home == null ? '' : m.home ? 'H' : 'A') + '</small></div>').join('');
    function row(p) {
      const line = byId.get(keyOf(p)).slice(-8);
      let total = 0, n = 0;
      const cells = recent.map((m,i) => {
        const r = line[i];
        if (r) { total += r; n++; }
        return '<span role="cell" class="' + tone(r) + '" title="' + title(m) + (r ? ' · ' + r.toFixed(2) : ' · 평점 없음') + '">'
          + (r ? displayRating(r) : '') + '</span>';
      }).join('');
      return '<div class="yu5-frow" role="row"><div role="rowheader"><button type="button" data-pid="' + esc(p.name) + '"'
        + (validId(p.id) ? ' data-puid="' + esc(p.id) + '"' : '') + '>' + esc(p.name) + '</button>'
        + '<small>' + (p.minutes != null ? esc(p.minutes) + '분' : '') + '</small></div>' + cells
        + '<b role="cell" title="' + n + '경기 평균">' + (total / n).toFixed(2) + '</b></div>';
    }
    const more = list.length - 16;
    return '<details class="card yu5-form"' + (collapsed ? '' : ' open') + '><summary><b>최근 ' + recent.length + '경기 폼</b>'
      + '<small>이전 → 최근 · H 홈 / A 원정</small><span class="yu5-fkey"><i class="yu5-high"></i>7.5 이상<i class="yu5-good"></i>7.0 이상<i class="yu5-mid"></i>6.6 이상<i class="yu5-low"></i>6.6 미만</span></summary>'
      + '<div role="table" aria-label="선수별 최근 경기 평점" style="--yu5-count:' + recent.length + '">'
      + '<div role="row" class="yu5-frow yu5-fhead"><div role="columnheader">선수<small>시즌 출전 ↓</small></div>' + head + '<b role="columnheader">평균</b></div>'
      + list.slice(0,16).map(row).join('') + (more > 0 ? '<div role="rowgroup"' + (expanded ? '' : ' hidden') + '>' + list.slice(16).map(row).join('') + '</div>' : '')
      + '</div>' + (more > 0 ? '<button type="button" class="yu5-fmore" aria-expanded="' + expanded + '" data-label="더 보기 · ' + more + '명">' + (expanded ? '접기' : '더 보기 · ' + more + '명') + '</button>' : '') + '</details>';
  }
  document.addEventListener('toggle', ev => {
    if (ev.target.matches?.('.yu5-form') && ev.target.isConnected) collapsed = !ev.target.open;
  }, true);
  document.addEventListener('click', ev => {
    const btn = ev.target.closest?.('.yu5-form .yu5-fmore');
    if (!btn) return;
    const group = btn.closest('.yu5-form').querySelector('[role=rowgroup]');
    expanded = group.hidden;
    group.hidden = !expanded;
    btn.setAttribute('aria-expanded', String(expanded));
    btn.textContent = expanded ? '접기' : btn.dataset.label;
  });
  css(`
    .yu5-empty{margin:6px 0 10px;color:var(--muted);font-size:13px;line-height:1.5}
    .yu5-form{font-variant-numeric:tabular-nums;min-width:0;margin-bottom:12px}
    .yu5-form summary,.yu5-form .yu5-fkey{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .yu5-form summary{list-style:none;cursor:pointer;font-size:15px}
    .yu5-form summary::-webkit-details-marker{display:none}
    .yu5-form summary:before{content:"";height:14px;width:3px;background:var(--acc)}
    .yu5-form summary:after{content:"펼치기 ▾";font-size:12px;color:var(--muted)}
    .yu5-form[open] summary:after{content:"접기 ▴"}
    .yu5-form small,.yu5-form .yu5-fkey{font-size:12px;font-weight:500;color:var(--muted)}
    .yu5-form .yu5-fkey{gap:5px;margin-left:auto;margin-right:10px}
    .yu5-form .yu5-fkey i{height:9px;width:9px;border-radius:2px;margin-left:6px}
    .yu5-form .yu5-frow{display:grid;grid-template-columns:minmax(237px,2.75fr) repeat(var(--yu5-count),minmax(0,1fr)) minmax(58px,.9fr);gap:4px;align-items:center;margin-top:3px;text-align:center;font-size:13px}
    .yu5-form .yu5-frow>div:first-child{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-right:10px;text-align:left}
    .yu5-form .yu5-frow small{white-space:nowrap;margin-left:4px;font-size:11px}
    .yu5-form .yu5-fhead{font-size:12px;font-weight:700;margin:8px 0 4px;color:var(--muted)}
    .yu5-form .yu5-frow button,.yu5-form .yu5-fmore{padding:0;background:none;border:none;color:var(--ink);font:inherit;font-weight:600;cursor:pointer;overflow-wrap:anywhere;text-align:left}
    .yu5-form .yu5-frow button:hover,.yu5-form .yu5-fmore:hover{text-decoration:underline}
    .yu5-form .yu5-frow [role=cell]{line-height:clamp(21px,2.35vh,26px);border-radius:4px;font-weight:750}
    .yu5-form .yu5-frow .yu5-na{min-height:clamp(21px,2.35vh,26px);box-shadow:inset 0 0 0 1px var(--line)}
    .yu5-form .yu5-frow b[role=cell]{background:var(--soft);color:var(--ink)}
    .yu5-form .yu5-fmore{display:block;margin:8px auto 0;color:var(--muted);font-size:12px}
    :is(.yu5-form,.yu5-player) .yu5-high{background:color-mix(in srgb,var(--ok) 86%,white);color:#08180e}
    :is(.yu5-form,.yu5-player) .yu5-good{background:color-mix(in srgb,var(--ok) 44%,#e3fa81);color:#10200d}
    :is(.yu5-form,.yu5-player) .yu5-mid{background:color-mix(in srgb,var(--warn) 49%,#f5ea79);color:#221d08}
    :is(.yu5-form,.yu5-player) .yu5-low{background:color-mix(in srgb,var(--bad) 84%,white);color:#2a0b08}
    :is(.yu5-form,.yu5-player) .yu5-na{background:var(--bg)}
  `);

  // yu5-matches-v1: LiveHub sends recent newest first, upcoming earliest first.
  function matches(d, rankBand) {
    const past = (d.recent || []).filter(g => g && g.opp && g.gf != null && g.ga != null && /^[WDL]$/.test(g.res)).slice(0, 6).reverse();
    if (early(d) || past.length < 3) return '<div class="yu5-matches">' + empty('공식전을 3경기 치르면 결과와 일정이 보여요.') + '</div>';
    const next = (d.next || []).filter(g => g && g.opp).slice(0, 5), table = d.table || [];
    const count = { W: 0, D: 0, L: 0 };
    function tile(g, played) {
      const day = Y.md(g.date), venue = g.home ? '홈' : '원정', name = Y.cleanName(g.opp);
      const club = '<span class="yu5-mclub">' + Y.teamLogo(d, g.opp, 'yu5-mcrest') + '<b>' + esc(name) + '</b></span>';
      let tone, value, detail = g.comp;
      if (played) {
        count[g.res]++;
        tone = g.res;
        const score = g.home ? [g.gf, g.ga] : [g.ga, g.gf];
        const result = g.penWin ? '승부차기 승' : g.penLoss ? '승부차기 패' : Y.resKo(g);
        value = '<strong>' + esc(score.join(' – ')) + '</strong><span>' + result + '</span>';
      } else {
        // yu5-matches-v1: share nextThree's position/venue band. Never rate a cup opponent by its league place.
        const league = g.league !== false && !g.friendly && (g.comp ? Y.mcLeagueMatch(d, g) : g.league);
        const row = league && table.find(r => r && r.team === g.opp);
        const ranked = row && row.played !== 0 && table.length >= 6 && row.pos > 0 && row.pos <= table.length;
        const band = ranked ? rankBand(row.pos, table.length, g.home) : null;
        tone = band ? band[0] : 'na';
        value = band ? esc(row.pos) + '위 · ' + band[1] : league ? '순위 미정' : esc(g.comp || '기타 대회');
        if (!league) detail = '';
      }
      const meta = [day, venue, detail].filter(Boolean).join(' · ');
      const title = [g.date, venue, name, g.comp, g.stage].filter(Boolean).join(' · ');
      return '<li class="yu5-mtile yu5-m' + tone + '" title="' + esc(title) + '"><div class="yu5-mbody">' + club
        + '<span class="yu5-mvalue">' + value + '</span><small>' + esc(meta) + '</small></div></li>';
    }
    function strip(heading, sub, items, kind) {
      return '<div class="yu5-mrow"><h4>' + heading + '<small>' + sub + '</small></h4>'
        + '<ol class="yu5-m' + kind + '">' + items + '</ol></div>';
    }
    const results = past.map(g => tile(g, true)).join('');
    return '<section class="card yu5-matches" aria-label="일정과 결과">'
      + strip('지난 ' + past.length + '경기', count.W + '승 ' + count.D + '무 ' + count.L + '패<br>홈 점수 먼저', results, 'past')
      + (next.length ? strip('다음 ' + next.length + '경기 난이도', '상대 순위 · 홈과 원정', next.map(g => tile(g, false)).join(''), 'next')
        : empty('다음 경기 일정이 아직 없어요.')) + '</section>';
  }
  css(`
    .yu5-matches{order:-1;min-width:0;margin-bottom:12px;font-variant-numeric:tabular-nums}
    .yu5-matches.card{display:grid;gap:8px;padding:10px 12px}
    .yu5-matches .yu5-mrow{display:grid;grid-template-columns:124px minmax(0,1fr);align-items:center;gap:8px;min-width:0}
    .yu5-matches .yu5-mrow h4{margin:0;border-left:3px solid var(--acc);padding-left:9px;font-size:13px;line-height:1.4}
    .yu5-matches .yu5-mrow small{display:block;font-size:11px;font-weight:500;color:var(--muted)}
    .yu5-matches .yu5-mrow ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(126px,100%),1fr));gap:7px;padding:0;margin:0;list-style:none}
    .yu5-matches .yu5-mtile{--yu5-mbar:var(--draw);container-type:inline-size;display:grid;min-width:0;background:var(--soft);color:var(--ink);border-radius:var(--r)}
    .yu5-matches .yu5-mpast .yu5-mtile{border-top:3px solid var(--yu5-mbar)}
    .yu5-matches .yu5-mnext .yu5-mtile{border-bottom:4px solid var(--yu5-mbar)}
    .yu5-matches .yu5-mW,.yu5-matches .yu5-me{--yu5-mbar:var(--win)}
    .yu5-matches .yu5-mL,.yu5-matches .yu5-mh{--yu5-mbar:var(--loss)}
    .yu5-matches .yu5-mm{--yu5-mbar:var(--warn)}
    .yu5-matches .yu5-mbody{display:grid;grid-template-columns:minmax(0,1fr);align-content:center;gap:2px 8px;padding:6px 8px;text-align:center;line-height:1.3;overflow-wrap:anywhere}
    .yu5-matches .yu5-mclub,.yu5-matches .yu5-mvalue{display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px}
    .yu5-matches .yu5-mcrest{flex:none;width:19px;height:19px;object-fit:contain}
    .yu5-matches .yu5-mvalue{font-size:12px;font-weight:700}
    .yu5-matches .yu5-mvalue strong{font-size:18px;white-space:nowrap}
    .yu5-matches .yu5-mvalue span{font-size:11px;padding:1px 5px;background:color-mix(in srgb,var(--yu5-mbar) 22%,var(--panel));border-radius:4px}
    @container (max-width:158px){
      .yu5-matches .yu5-mbody{padding-inline:3px}
      .yu5-matches .yu5-mbody small{font-size:10.5px;letter-spacing:-.035em;text-wrap:balance;word-break:keep-all}
    }
    @container (min-width:222px){
      .yu5-matches .yu5-mbody{grid-template-columns:minmax(0,1fr) auto;align-items:center;padding:8px 12px;text-align:left}
      .yu5-matches .yu5-mclub{justify-content:start}
      .yu5-matches .yu5-mvalue{grid-area:1/2/3/3;flex-wrap:wrap;max-width:132px}
      .yu5-matches .yu5-mvalue strong{font-size:20px}
    }
    @media (max-width:1199px){
      .yu5-matches .yu5-mrow{grid-template-columns:minmax(0,1fr)}
      .yu5-matches .yu5-mrow h4,.yu5-matches .yu5-mrow h4 small{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
      .yu5-matches .yu5-mrow h4 br{display:none}
    }
  `);

  // yu5-player-v1: the same season and identity index as the squad grid; no second archive pass.
  function playerTrend(d, p) {
    const { matches, byId } = ratings(d), points = [];
    (byId.get(keyOf(p)) || []).forEach((r, i) => {
      const m = matches[i];
      if (!m || !Number.isFinite(r) || r <= 0 || r > 10) return;
      const where = m.home == null ? '' : m.home ? '홈' : '원정';
      points.push({ r, tip: esc([m.date, m.opp, where, '평점 ' + r.toFixed(2)].filter(Boolean).join(' · ')) });
    });
    if (points.length < 3) return '';
    const recent = points.slice(-8), values = points.map(x => x.r);
    const avg = values.reduce((a, b) => a + b, 0) / points.length;
    const lo = Math.min(...values, avg - .5), hi = Math.max(...values, avg + .5);
    const y = v => (41 - 36 * (v - lo) / (hi - lo)).toFixed(1);
    const line = [], dots = points.map((pt, i) => {
      const x = (5 + i * 390 / (points.length - 1)).toFixed(1), cy = y(pt.r);
      line.push(x + ',' + cy);
      return '<circle cx="' + x + '" cy="' + cy + '" r="' + (i === points.length - 1 ? 3.6 : 1.8) + '"><title>' + pt.tip + '</title></circle>';
    });
    const summary = '기록 ' + points.length + '경기 평균 ' + avg.toFixed(2);
    return '<h3>최근 ' + recent.length + '경기 평점<small>이전 → 최근</small></h3>'
      + '<div class="yu5-p-chips">' + recent.map(pt => '<b class="' + tone(pt.r) + '" title="' + pt.tip + '" aria-label="' + pt.tip + '">' + displayRating(pt.r) + '</b>').join('') + '</div>'
      + '<div class="yu5-p-key"><span>시즌 흐름</span><span>' + summary + '</span></div>'
      + '<svg class="yu5-p-line" viewBox="0 0 400 46" role="img" aria-label="시즌 평점 흐름 · ' + summary + '">'
      + '<path d="M5 ' + y(avg) + 'h390" stroke="var(--muted)" opacity=".6" stroke-dasharray="4 4"/>'
      + '<polyline points="' + line.join(' ') + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>'
      + '<g fill="currentColor">' + dots.join('') + '</g></svg>';
  }

  // yu5-player-v1: use Stats room columns, sample gates, per-90 and % conversions.
  // Keep this team-only block independent of any future league comparison.
  function playerRanks(d, p, cats, value, format) {
    const keeper = q => Y.dkKey(q) === 'GK';
    const gk = keeper(p), squad = (d.squad || []).filter(q => q && q.name);
    const byKey = new Map(), names = new Map(), cols = new Map();
    squad.forEach(q => {
      const name = Y.cleanName(q.name);
      names.set(name, (names.get(name) || 0) + 1);
    });
    ((d.stats && d.stats.players) || []).forEach(row => {
      if (!row || !row.s) return;
      const k = keyOf(row);
      byKey.set(k, byKey.has(k) ? null : row.s);
    });
    const rows = squad.filter(q => keeper(q) === gk && !q.loanedOut && q.minutes >= 90).map(q => {
      const k = keyOf(q), name = Y.cleanName(q.name), unique = names.get(name) === 1;
      const s = byKey.has(k) && (unique || k[0] !== '@') ? byKey.get(k) : unique && byKey.get('@' + name);
      return { q, s: s || {}, mins: q.minutes, goals: q.goals, assists: q.assists, rating: q.rating, starts: q.starts };
    });
    const me = rows.find(r => r.q === p);
    if (!me || rows.length < 2) return '';
    cats.forEach(c => c.cols.forEach(col => cols.set(col.k, col)));
    cols.set('rating', { k: 'rating', t: '평균 평점', sq: 1, d: 2 });
    cols.set('starts', { k: 'starts', t: '선발', sq: 1 });
    const picks = {
      ST: ['goals', 'sotp', 'hdp'], CB: ['tkc', 'int', 'hdp'], GK: ['svp', 'sv', 'cs'],
      FB: ['crc', 'tkc', 'int'], DM: ['int', 'tkc', 'pcp'], CM: ['pcp', 'kp', 'prog'],
      AM: ['kp', 'cc', 'assists'], W: ['assists', 'drb', 'kp']
    };
    const pos = Y.dkKey(p), group = gk ? 'GK' : (picks[p.group] && p.group) || ({ LB: 'FB', RB: 'FB', CDM: 'DM', CAM: 'AM', RW: 'W', LW: 'W' }[pos] || pos);
    const keys = new Set([...(picks[group] || picks.CM), 'rating', 'mins', 'starts']);
    const bars = [];
    for (const k of keys) {
      const c = cols.get(k), per90 = k === 'goals' || k === 'assists' || k === 'sv';
      const get = r => {
        if (c.minN && !(r.s[c.minN[0]] >= c.minN[1])) return null;
        if ((k === 'sotp' && r.s.sot == null) || (k === 'hdp' && r.s.hdc == null)) return null;
        const v = value(r, c, per90);
        return Number.isFinite(v) && v >= 0 && !(c.pct && v > 100) && !(k === 'rating' && (!v || v > 10)) ? v : null;
      };
      const mine = get(me);
      if (mine == null) continue;
      const vals = rows.map(get).filter(v => v != null);
      if (vals.length < 2) continue;
      const rank = 1 + vals.filter(v => v > mine).length, tied = vals.filter(v => v === mine).length > 1;
      const pct = 100 * (vals.length - rank + 1) / vals.length;
      const label = (k === 'sotp' ? '슈팅 정확도' : c.t) + (per90 ? '/90' : '');
      const tip = [c.t, c.minN && (c.minN[2] + ' ' + c.minN[1] + '회 이상'), vals.length + '명 중 ' + (tied ? '공동 ' : '') + rank + '위'].filter(Boolean).join(' · ');
      bars.push('<div class="yu5-p-row" title="' + esc(tip) + '"><span>' + esc(label) + '</span>'
        + '<div class="yu5-p-track" aria-hidden="true"><i style="width:' + pct.toFixed(2) + '%"></i></div>'
        + '<span>' + esc(format(mine, c, per90)) + '</span><b>' + rank + '위 <small>/ ' + vals.length + '명</small></b></div>');
      if (bars.length === 3) break;
    }
    return bars.length ? '<div class="yu5-p-ranks"><h3>팀 안 순위<small>' + (gk ? '골키퍼' : '필드 선수') + ' · 90분 이상</small></h3>' + bars.join('') + '</div>' : '';
  }

  function player(d, p, cats, value, format) {
    if (!p || !d || (Y.matchOn && Y.matchOn())) return '';
    const trend = playerTrend(d, p);
    const bars = (trend || (!early(d) && p.apps >= 3)) && playerRanks(d, p, cats, value, format);
    return '<section class="yu5-player">' + (trend || empty('평점이 3경기 쌓이면 흐름을 보여요.'))
      + (bars || (trend ? empty('비교할 동료의 기록이 더 필요해요.') : '')) + '</section>';
  }

  css(`
  #drawer.dp-wide #drawerCard.drawer-card .dp-board:has(>.yu5-player){
    grid-template-columns:minmax(250px,.75fr) repeat(2,minmax(0,1fr));
    grid-template-areas:"hero kpi rings" "hero radar player" "val radar chase" "bars bars bars";
    grid-template-rows:auto auto 1fr auto
  }
  .yu5-player{grid-area:player;min-width:0;font-variant-numeric:tabular-nums;color:var(--ink)}
  .yu5-player h3{flex-wrap:wrap;justify-content:space-between;line-height:1.35}
  .yu5-player .yu5-p-chips{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}
  .yu5-player .yu5-p-chips b{font-size:13px;line-height:25px;text-align:center;border-radius:4px}
  .yu5-player .yu5-p-key{display:flex;justify-content:space-between;gap:4px;flex-wrap:wrap;margin-top:8px;font-size:11.5px;color:var(--muted)}
  .yu5-player .yu5-p-line{display:block;width:100%;max-width:400px;height:auto;max-height:46px;margin:auto;color:var(--acc)}
  .yu5-player .yu5-p-ranks{border-top:1px solid var(--line);margin-top:6px;padding-top:8px}
  .yu5-player .yu5-p-ranks h3{margin-bottom:3px}
  .yu5-player .yu5-p-row{display:grid;grid-template-columns:6em minmax(0,1fr) 3.8em 5.4em;gap:7px;font-size:12px;align-items:center;line-height:1.8;text-align:right}
  .yu5-player .yu5-p-row>span:first-child{text-align:left}
  .yu5-player .yu5-p-row small{font-size:11px;color:var(--muted);font-weight:500}
  .yu5-player .yu5-p-track{background:var(--line);height:6px;border-radius:3px}
  .yu5-player .yu5-p-track i{display:block;height:100%;border-radius:inherit;background:var(--acc)}
  @media(max-width:1080px){
    #drawer.dp-wide #drawerCard.drawer-card .dp-board:has(>.yu5-player){grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"hero kpi" "hero rings" "radar player" "radar chase" "val val" "bars bars";grid-template-rows:none}
  }
  @media(max-width:860px){
    #drawer.dp-wide #drawerCard.drawer-card .dp-board:has(>.yu5-player){grid-template-columns:minmax(0,1fr);grid-template-areas:"hero" "kpi" "rings" "radar" "player" "val" "chase" "bars"}
  }`);

  // yu5-training-v1: one view-only week. Relative bar heights are not measured workload.
  function training(d) {
    const week = (d.training?.week || []).slice(0, 7);
    const text = x => /^\d+$/.test(String(x?.session || '').trim()) ? '' : String(x?.session || '').trim();
    const base = Date.parse(String(d.gameDate || '').slice(0, 10));
    const day = 86400000, days = '일월화수목금토';
    const fixtures = new Map();
    for (const g of [...(d.next || []), ...(d.recent || [])]) {
      const at = Date.parse(String(g?.date || '').slice(0, 10));
      if (Number.isFinite(at)) fixtures.set(at, g);
    }
    // FM often gives numeric session IDs only. Keep the existing rolling seven-day forecast then.
    const named = week.some(x => text(x) || x?.intensity != null);
    const scheduled = named || week.some(x => x?.opponent);
    if (!scheduled && (!Number.isFinite(base) || !fixtures.size)) return '<div class="yu5-training">' + empty('이번 주 훈련 일정이 아직 없어요.') + '</div>';
    let today = scheduled ? week.findIndex(x => x?.today) : 0;
    if (today < 0 && Number.isFinite(base)) {
      const wd = new Date(base).getUTCDay();
      today = week.findIndex(x => String(x?.day || '').startsWith(days[wd]));
      if (today < 0) today = week.some(x => x?.past) ? week.filter(x => x?.past).length : (wd + 6) % 7;
    }
    function load(x, s) {
      if (/휴식|휴무|\brest\b|day off/i.test(s)) return [8, 'rest', '완전 휴식'];
      if (/준비|대비|prep/i.test(s)) return [35, 'low', '경기 준비'];
      if (/회복|recover/i.test(s)) return [30, 'low', '회복'];
      const level = String(x.intensity ?? s).trim();
      let h = 60;
      if (/^\d+(?:\.\d+)?%?$/.test(level)) {
        const n = parseFloat(level);
        h = Math.max(8, Math.min(95, Math.round(n <= 1 && !level.endsWith('%') ? n * 100 : n)));
      } else if (/고강도|높|강함|강훈련|(?:^|\s)강$|high|heavy|intense/i.test(level)) h = 82;
      else if (/저강도|낮|약함|가벼|(?:^|\s)약$|light|low/i.test(level)) h = 38;
      const label = h > 70 ? '강' : h < 45 ? '약' : '보통';
      return [h, h > 70 ? 'high' : h < 45 ? 'low' : 'mid', s && s.length <= 6 && s !== '훈련' && /[가-힣]/.test(s) ? s : '훈련 ' + label];
    }
    let games = 0, rests = 0;
    const waiting = early(d);
    const cells = Array.from({ length: 7 }, (_, i) => {
      const x = scheduled && week[i] || {}, at = base + (i - today) * day;
      const dt = new Date(at), date = Number.isFinite(at) ? days[dt.getUTCDay()] + ' ' + dt.getUTCDate() : x.day || '–';
      const g = fixtures.get(at), s = text(x);
      const match = !!(g || x.opponent || /^(경기|경기일|match(?: day)?)$/i.test(s));
      const opp = String(g?.opp || x.opponent || '경기');
      const home = g?.home ?? x.home;
      const side = home === true ? 'H' : home === false ? 'A' : '?';
      const after = fixtures.has(at - day) || (scheduled && week[i - 1]?.opponent);
      const before = fixtures.has(at + day) || (scheduled && week[i + 1]?.opponent);
      const session = s || (x.intensity != null ? '훈련' : after ? '완전 휴식' : before ? '경기 준비' : '훈련');
      const [height, kind, label] = match ? [100, 'game', opp] : load(x, session);
      if (match) games++;
      if (kind === 'rest') rests++;
      const info = match ? [opp, {H:'홈', A:'원정', '?':'장소 미정'}[side], g?.comp, s] : [label, s !== label && s, x.intensity];
      const title = [date, i === today && '오늘', ...info].filter(Boolean).join(' · ');
      return '<div role="listitem" class="yu5-tday yu5-t' + kind + (x.past ? ' yu5-tpast' : '') + '"' +
        (i === today ? ' aria-current="date"' : '') + ' title="' + esc(title) + '" aria-label="' + esc(title) + '">' +
        (waiting ? '' : '<div class="yu5-ttrack" aria-hidden="true"><i style="height:' + height + '%"></i></div>') +
        '<b>' + esc(date) + (i === today ? ' 오늘' : '') + '</b><span>' + esc(label) +
        (match ? ' <strong>' + side + '</strong>' : '') + '</span></div>';
    }).join('');
    const strip = '<div class="yu5-tweek" role="list" aria-label="이번 주 일정">' + cells + '</div>';
    if (waiting) return '<details class="yu5-training"><summary>3경기 후 강도 표시 · 이번 주 일정 보기</summary>' + strip + '</details>';
    return '<div class="yu5-training"><h3>이번 주 훈련 강도<small>' + (named ? '게임 훈련 일정' : '경기 일정으로 추정') +
      ' · 경기 ' + games + ' · 완전 휴식 ' + rests + '</small></h3>' + strip + '</div>';
  }
  css(`
    .yu5-training > h3 { flex-wrap:wrap; row-gap:3px }
    .yu5-training > summary { color:var(--muted); cursor:pointer; font-size:13px }
    .yu5-training .yu5-tweek { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:4px; margin-top:7px }
    .yu5-training .yu5-tday { min-width:0; padding:6px 2px; border-radius:var(--r); text-align:center; overflow-wrap:anywhere; font-variant-numeric:tabular-nums; --yu5-load:var(--uic3_17_1,#d9c45a) }
    .yu5-training .yu5-tgame { --yu5-load:var(--warn) }
    .yu5-training .yu5-tlow { --yu5-load:var(--uic9_13_1,#5b8def) }
    .yu5-training .yu5-thigh { --yu5-load:var(--bad) }
    .yu5-training .yu5-trest { --yu5-load:var(--ok) }
    .yu5-training .yu5-tpast .yu5-ttrack { opacity:.55 }
    .yu5-training .yu5-tday[aria-current] { box-shadow:inset 0 0 0 1.5px var(--acc); background:rgba(var(--acc-rgb),.065) }
    .yu5-training .yu5-ttrack { display:flex; justify-content:center; align-items:flex-end; height:clamp(60px,8vh,88px); margin-bottom:5px; border-bottom:1px solid var(--line); background:linear-gradient(var(--hair) 1px,transparent 1px) 0 0 / 100% 25% }
    .yu5-training .yu5-ttrack i { width:68%; max-width:96px; background:var(--yu5-load); border-radius:4px 4px 0 0 }
    .yu5-training .yu5-tday b { display:block; font-size:12px; color:var(--muted) }
    .yu5-training .yu5-tday[aria-current] b { color:var(--acc-t,var(--ink)) }
    .yu5-training .yu5-tday span { color:var(--ink); font-weight:650; font-size:12.5px; line-height:1.4 }
    .yu5-training .yu5-tday strong { display:inline-block; min-width:17px; font-size:11px; border-radius:3px; background:var(--soft); border:1px solid var(--line) }
  `);

  // yu5-ach-v1: goalsAll already orders by progress, followed by unrated and settled goals.
  function ach(d, list, sources) {
    if (!list || !list.length) return empty('이 기간에 걸린 목표가 없어요.');
    const cards = list.map(g => {
      const ok = g.st === 'ok', fail = g.st === 'fail', settled = ok || fail;
      const pc = ok ? 100 : Number.isFinite(g.pct) ? Math.round(Math.min(1, Math.max(0, g.pct)) * 100) : null;
      const color = fail || g.st === 'risk' ? 'bad' : pc >= 75 ? 'ok' : pc >= 50 ? 'warn' : 'acc';
      // A rank, a countdown or a choice has no denominator. Do not invent a percentage.
      const label = ok ? '✓' : fail ? '×' : pc != null ? pc + '%' : g.idle ? '+' : g.src === 'chk' ? '!' : '–';
      const type = (sources[g.src] || [null, '목표'])[1];
      const name = g.src === 'mile' && g.html ? g.name : esc(g.name);
      const detail = [g.sub, g.note].filter(Boolean).join(' · ');
      const text = g.src === 'ach' && g.sub ? g.sub : g.txt || (g.src === 'chk' ? '지금 챙길 일' : '');
      const status = ok ? '달성' : fail ? '실패' : '';
      const meta = [text, type, status && !/달성|완료|실패/.test(text) ? status : ''].filter(Boolean).map(esc);
      if (g.rw && g.rw !== '—' && g.src !== 'ach') {
        // Only the coin marker in pledge rewards is markup.
        const coin = '<i class="ycn"></i>';
        meta.push(g.src === 'pledge' && g.rw.startsWith(coin) ? coin + esc(g.rw.slice(coin.length)) : esc(g.rw));
      }
      const lines = '<span class="yu5-aname">' + name + '</span><small>' + meta.join(' · ') + '</small>';
      const info = detail && detail !== text && !g.pid
        ? '<details class="yu5-acopy"><summary>' + lines + '</summary><div>' + esc(detail) + '</div></details>'
        : '<span class="yu5-acopy">' + lines + '</span>';
      // Keep the delegated actions and player navigation. All controls are keyboard operable.
      const action = g.act && /^data-[a-z]+="[\w-]+"$/.test(g.act[1])
        ? '<button type="button" class="ghost" ' + g.act[1] + '>' + esc(g.act[0]) + '</button>' : '';
      const link = g.pid && !action;
      return '<div role="listitem">' + (link ? '<button type="button" data-pid="' + esc(g.pid) + '"' + (validId(g.puid) ? ' data-puid="' + esc(g.puid) + '"' : '') : '<div')
        + ' class="yu5-acard' + (settled ? ' yu5-aend' : '') + '">'
        + '<span class="yu5-aring" style="--yu5-ac:var(--' + color + ');--yu5-ap:' + (pc || 0) + '%"><span>' + label + '</span></span>'
        + info + action + (link ? '</button>' : '</div>') + '</div>';
    });
    const panel = '<div class="yu5-ach" role="list" aria-label="목표 · 달성 임박순">' + cards.join('') + '</div>';
    return early(d) ? '<details class="yu5-aearly"><summary>3경기 전 · 목표와 공약 보기</summary>' + panel + '</details>' : panel;
  }
  css(`
    /* yu5-ach-v1: a narrow season summary beside this grid should wrap the grade counts. */
    #view-ach .gl-row:has(.yu5-ach) .ach-sum>h3{flex-wrap:wrap;row-gap:3px;height:auto}
    #view-ach .gl-row:has(.yu5-ach) .ach-sum>h3>small{white-space:normal;overflow:visible;max-width:100%;text-wrap:balance}
    .yu5-aearly>summary{color:var(--muted);font-size:13px;cursor:pointer;margin-bottom:6px}
    .yu5-ach{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;font-variant-numeric:tabular-nums}
    @media (max-width:1279.98px){#view-ach .glcard:has(.yu5-ach){order:-1}}
    @media (max-width:1299.98px){.yu5-ach{grid-template-columns:repeat(2,minmax(0,1fr))}}
    .yu5-ach .yu5-acard{display:flex;align-items:center;gap:9px;width:100%;height:100%;padding:10px;min-width:0;text-align:left;border:1px solid var(--line);border-radius:8px;background:var(--soft);color:var(--ink)}
    .yu5-ach button.yu5-acard:hover,.yu5-ach .yu5-acard:focus-within{border-color:var(--acc)}
    .yu5-ach summary:hover .yu5-aname{color:var(--acc-t,var(--acc))}
    .yu5-ach .yu5-aring{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:50%;background:conic-gradient(var(--yu5-ac) var(--yu5-ap),var(--line) 0)}
    .yu5-ach .yu5-aring>span{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--soft);font-size:11px;font-weight:800;letter-spacing:-.02em}
    .yu5-ach .yu5-acopy{flex:1;min-width:0;line-height:1.4;overflow-wrap:anywhere}
    .yu5-ach .yu5-aname{display:block;font-size:14px;font-weight:800}
    .yu5-ach .yu5-aname em{color:var(--acc-t,var(--acc));font-style:normal}
    .yu5-ach .yu5-acopy small,.yu5-ach details>div{display:block;color:var(--muted);font-size:12px;margin-top:2px}
    .yu5-ach summary{cursor:pointer;list-style:none}
    .yu5-ach summary::-webkit-details-marker{display:none}
    .yu5-ach summary .yu5-aname::after{content:'⌄';display:inline-block;margin-left:5px;color:var(--muted);font-size:12px}
    .yu5-ach details[open] .yu5-aname::after{transform:rotate(180deg)}
    .yu5-ach details>div{border-top:1px solid var(--line);padding-top:5px;margin-top:5px}
    .yu5-ach .yu5-acard .ghost{flex:none;padding:4px 8px;font-size:12px;white-space:nowrap}
    .yu5-ach .yu5-aend{color:var(--muted);background:var(--panel)}
    .yu5-ach .yu5-aend .yu5-aring{opacity:.78}
    .yu5-ach .yu5-aend .yu5-aring>span{background:var(--panel);font-size:17px}
    @container (max-width:790px){.yu5-ach .yu5-acard{padding:8px;gap:7px}.yu5-ach .yu5-aname{font-size:13px}}
  `);
  const sheet = document.createElement('style');
  sheet.id = 'yu5-style';
  sheet.textContent = styles.join('\n');
  if (!document.getElementById(sheet.id)) document.head.appendChild(sheet);
  Y.mods.yu5 = { grid, leaders, matches, player, playerRows: (d, p) => ratings(d).rows.get(keyOf(p)) || [], training, ach };
})();
