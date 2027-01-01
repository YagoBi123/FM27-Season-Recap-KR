/* 기록실 › 구단 역사 › 기록 계보. One club, only the matches this career has seen.
   The snapshot passed to build() is read-only, so it is also the fixture boundary for tests. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || Y.mods.reclin) return;
  const specs = [
    ['goals', '리그 골', '한 시즌 리그 최다 골', '골'],
    ['assists', '도움', '한 시즌 최다 도움', '도움'],
    ['margin', '골 차', '한 경기 최다 골 차 승리', '골 차'],
    ['wins', '연승', '최다 연승', '연승'],
    ['unbeaten', '무패', '최장 무패', '경기 무패'],
    ['crowd', '관중', '한 경기 최다 관중', '명']
  ];
  const esc = v => Y.esc(String(v == null ? '' : v));
  const day = v => String(v || '').slice(0, 10);
  const firstYear = v => parseInt(v, 10) || 0;
  const short = s => String(s || '').replace(/^\d{2}(\d{2}\/)/, '$1');
  const valid = v => v != null && v !== '' && Number.isSafeInteger(+v) && +v >= 0;
  const end = a => a[a.length - 1];
  const list = a => Array.isArray(a) ? a : [];
  const numeral = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const ident = (id, n) => id != null ? 'p' + id : 'n' + n;
  const when = x => day(x.date).replace(/-/g, '.');
  const face = x => x && x.player ? '<span class="rln-portrait">' + (Y.faceHtml
    ? Y.faceHtml(/^\d+$/.test(String(x.id)) ? x.id : null, x.n, 'rln-face')
    : esc(Array.from(x.n)[0])) + '</span>' : '';
  const validDay = v => /^\d{4}-\d\d-\d\d$/.test(day(v));
  function official(d, s, book) {
    const line = list(d.seasonLines).find(r => r && r.club === d.club && r.season === s);
    const old = list(book.S).find(r => r && r.club === d.club && r.s === s && !r.fm &&
      (!line || !line.division || line.division === r.div));
    const table = list(old && old.T), row = table.find(r => r && r[0] === d.club);
    const complete = row && !old.partial && table.length >= 4 && row[2] >= 2 * (table.length - 1) && table.every(r => r && +r[2] === +row[2]);
    const current = s === d.season;
    const m = current && list(d.table).find(r => r && (r.team === d.club || r.mine && !r.team));
    const stat = current && d.status;
    const played = current ? m?.played ?? stat?.played ?? line?.played : line?.played ?? (complete ? row[2] : null);
    const gf = current ? m?.gf ?? stat?.goalsFor ?? line?.gf : line?.gf ?? (complete ? row[6] : null);
    const division = (current && d.division) || line?.division || old?.div;
    // In a three- or four-round league even equal counts after two rounds can be provisional.
    const partial = !current && old?.partial && !valid(line?.played);
    return { played, gf, division, partial, old: !current && row && !old.partial && valid(played) && +row[2] === +played &&
      (!valid(gf) || +row[6] === +gf) && (complete || line) ? old : null };
  }

  // A listed club scorer on the league's ranked board is sufficient for a maximum.
  // d.legends and d.past.players[].s[].g include cup goals. Neither supplies a league total.
  function backup(d, season, official, lastGame) {
    let ranked = [], source = '';
    if (season === d.season) {
      const a = d.stats;
      if (!a || a.club !== d.club || !validDay(a.date) || day(a.date) > day(d.gameDate)) return [];
      const b = list(a.league).find(v => v && /^(골|득점|goals)$/i.test(v.title));
      if (!b || day(b.kept || a.date) < lastGame || day(b.kept || a.date) > day(d.gameDate)) return [];
      ranked = list(b.rows).filter(r => r && (r.team === d.club || r.mine && !r.team))
        .map(r => ({ n:r.name, id:r.id, v:valid(r.text) ? +r.text : r.value }));
      source = 'FM 리그 득점표';
    } else if (official.old) {
      ranked = list(official.old.top).filter(r => r && (r[2] === d.club || !r[2] && r[3]))
        .map(r => ({ n:r[0], v:r[1] }));
      source = '보관한 리그 득점표';
    }
    const leaders = ranked.filter(r => r.n && valid(r.v) && +r.v > 0 && (!valid(official.gf) || +r.v <= +official.gf))
      .sort((a,b) => +b.v - +a.v);
    return leaders.filter(r => +r.v === +leaders[0].v).map(r => ({
      key:ident(r.id, r.n), n:r.n, id:r.id, v:+r.v, season, player:true, source
    }));
  }

  // A score-only fixture, omitted starter, unknown statistic or unexplained missing goal
  // invalidates this player's category for the entire season. Zero is not a missing stat.
  function seasonBest(games, field) {
    if (!games.length) return null;
    const players = new Map();
    for (const g of games) {
      const men = list(g.men), seen = new Set();
      if (men.length < 11) return null;
      let total = 0;
      for (const item of men) {
        const m = item?.m, n = item?.n || m?.name;
        if (!n || !valid(m?.[field])) return null;
        const key = ident(m.id, n);
        if (seen.has(key)) return null;
        seen.add(key);
        const count = +m[field];
        if (count === 0) continue;
        total += count;
        let p = players.get(key);
        if (!p) {
          p = { key, n, id:m.id, player:true, season:g.season, v:0 };
          players.set(key, p);
        }
        p.v += count;
        p.date = g.date;
        p.minute = null;
        if (field === 'goals' && g.ev) {
          const last = end(g.ev.filter(e => e.us && e.who === n));
          if (last && valid(last.t)) p.minute = +last.t;
        }
      }
      if (total > g.gf || field === 'goals' && total !== +g.gf) return null;
    }
    const ordered = [...players.values()].sort((a,b) => b.v - a.v || a.date.localeCompare(b.date) ||
      (a.minute ?? 999) - (b.minute ?? 999));
    return ordered.filter(p => p.v === ordered[0].v);
  }
  function match(g, v) {
    return { key:'m' + g.date + '|' + g.opp, n:(g.opp || '상대 미상') + '전', v, date:g.date,
      season:g.season, detail:when(g) + ' · ' + g.gf + ':' + g.ga };
  }
  // Record the run (not a new owner for every extra win). It may cross a season boundary.
  function runs(games, field, breaks) {
    const out = [];
    let run = null, prev = '';
    for (const g of games) {
      if (run && prev !== g.season) {
        // A streak in progress at the summer break also held the record that season.
        run = {...run};
      }
      if (prev && (firstYear(g.season) > firstYear(prev) + 1 || prev !== g.season && breaks.has(prev))) run = null;
      prev = g.season;
      if (breaks.has(g.season) || +g.gf < +g.ga || field === 'wins' && +g.gf === +g.ga) { run = null; continue; }
      if (!run) {
        run = { key:'r' + g.date, n:when(g) + '부터', start:g.date, v:0, dates:[] };
      }
      if (end(out) !== run) out.push(run);
      run.dates.push(g.date);
      run.v++;
      run.season = g.season;
      run.date = g.date;
      run.detail = when(g) + ' ' + (g.opp || '') + '전까지';
    }
    return out;
  }
  function trace(spec, years, entries, gaps, today) {
    const [key,label,title,unit] = spec;
    const owners = [], events = [], columns = [];
    let best = null;
    for (const y of years) {
      const c = { season:y.season, live:y.live, gap:gaps.has(y.season) };
      for (const p of entries.get(y.season) || []) {
        if (!c.lead || c.lead.v < p.v) c.lead = p;
        if (best && p.v < best.v) continue;
        const tie = !!best && p.v === best.v;
        if (!tie) {
          if (best?.key !== p.key) owners.push({ from:y.season, since:p.dates?.[best?.v || 0] || p.date, count:0 });
          best = p;
          end(owners).best = p;
          c.newBest = true;
        }
        const event = { p, tie, before:events.length && !tie ? events[events.length - 1].best : null, best };
        events.push(event);
        if (tie) (c.ties ||= []).push(p);
      }
      if (best && !c.gap) {
        const holder = end(owners);
        holder.count++;
        holder.to = y.season;
        c.best = best;
        c.held = holder.count;
        c.index = owners.length - 1;
      }
      columns.push(c);
    }
    owners.forEach((o,i) => {
      if (!o.best.player && validDay(o.since)) {
        const until = owners[i+1]?.since || today;
        o.days = Math.max(0,Math.floor((Date.parse(until) - Date.parse(o.since)) / 86400000));
      }
    });
    return {key,label,title,unit,owners,events,columns,best,changes:Math.max(0,owners.length-1)};
  }

  // Reuse the exact league season boundary, completeness check and record of the lineage.
  // Sparse changes only. In particular, do not retain raw reports or lineup objects.
  function series(games,season){
    const people=new Map();
    for(const [i,g] of games.entries()){
      for(const {n,m} of g.men){
        const name=n||m.name,key=ident(m.id,name);
        if(!people.has(key))people.set(key,{name,id:m.id,key,season,total:0,events:[]});
        const p=people.get(key);
        if(+m.goals){p.total+=+m.goals;p.events.push([i+1,p.total]);}
      }
    }
    const sorted=[...people.values()].sort((a,b)=>b.total-a.total);
    return {season,n:games.length,people:sorted.filter((p,i)=>i<2||p.total>0)};
  }
  function brief(d){
    if(!Y.mods.recq){
      Y.loadMod('recq',()=>{
        const e=document.getElementById('imgr-load');
        if(e&&Y.mods.recq)e.outerHTML=brief(Y.data?.()||d);
      });
      return '<div id="imgr-load"></div>';
    }
    const z=snapshot(d),now=z.tracks.find(t=>t.season===d.season)?.league;
    if(!now?.people[0]?.total)return '';
    const p=now.people[0],prior=z.tracks.filter(t=>t.season!==d.season&&t.league?.people[0]?.total)
      .map(t=>t.league).sort((a,b)=>b.people[0].total-a.people[0].total)[0];
    const rival=prior?.people[0]||now.people[1];if(!rival)return '';
    const n=Math.min(now.n,prior?.n??now.n),at=p=>p.events.filter(x=>x[0]<=n).at(-1)?.[1]||0;
    const gap=at(p)-at(rival);
    return '<button type="button" class="imgr-brief" data-nav="trophy@reclin" style="display:block;width:100%;white-space:normal;margin:10px 0;padding:12px 16px;font-size:15px;text-align:left;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-left:4px solid var(--acc);border-radius:12px">골 경주 · '+
      esc(p.name)+' · '+n+'경기째 '+(prior?esc(prior.season)+' 시즌 최고 득점자':'팀 내 2위')+'와 비교해 '+(gap?Math.abs(gap)+'골 '+(gap>0?'앞서요':'뒤져요'):'동점이에요')+'</button>';
  }
  function build(d, rows, book = {}, reports = []) {
    const today = day(d.gameDate), club = d.club;
    const raw = new Map();
    for (const r of reports) if (r && r.date) raw.set(r.id || day(r.date) + '|' + ((r.mineHome ?? r.home === club) ? r.away : r.home), r);
    const games = [], groups = new Map(), seen = new Set();
    for (const g of rows) {
      if (!g || !club || g.club && g.club !== club || !g.season || !validDay(g.date) || !validDay(today) ||
          day(g.date) > today || !valid(g.gf) || !valid(g.ga) || firstYear(g.season) > firstYear(d.season || today)) continue;
      const id = g.id || day(g.date) + '|' + g.opp;
      if (seen.has(id)) continue;
      const r = raw.get(id);
      if (r && (r.club && r.club !== club || (g.home ? r.home : r.away) !== club)) continue;
      seen.add(id);
      games.push(g);
      if (!groups.has(g.season)) groups.set(g.season, []);
      groups.get(g.season).push(g);
    }
    const years = [...groups.keys()].map(season => ({season, live:season === d.season && !d.seasonComplete &&
      !(d.status?.remaining === 0 && +d.status?.played > 0)}));
    const entries = {}, gaps = {}, tracks = [];
    for (const [key] of specs) { entries[key] = new Map(); gaps[key] = new Set(); }
    function add(k, x) {
      const a = entries[k];
      if (!a.has(x.season)) a.set(x.season, []);
      a.get(x.season).push(x);
    }
    let noAtt = 0;
    for (const g of games) {
      if (+g.gf > +g.ga) add('margin',match(g,+g.gf - +g.ga));
      const seasonCrowd = g.home && g.season === d.season && day(d.crowd?.bestDate) === g.date && d.crowd?.bestOpp === g.opp
        ? d.crowd.best : null;
      const att = g.att ?? raw.get(g.id || day(g.date) + '|' + g.opp)?.att ?? seasonCrowd;
      if (valid(att) && +att > 0) add('crowd',match(g,+att));
      else noAtt++;
    }
    for (const y of years) {
      const s = y.season, all = groups.get(s), info = official(d,s,book);
      const lg = all.filter(g => g.league != null ? g.league : info.division && g.comp === info.division);
      const incomplete = info.partial || valid(info.played) && +info.played !== lg.length || valid(info.gf) && +info.gf !== lg.reduce((n,g) => n + +g.gf,0);
      if (incomplete) {
        gaps.wins.add(s);
        gaps.unbeaten.add(s);
        gaps.assists.add(s);
      }
      let leaders = !incomplete && valid(info.played) ? seasonBest(lg,'goals') : null;
      const league=leaders?series(lg,s):null;
      const cup=!incomplete&&valid(info.played)&&seasonBest(all,'goals')?series(all,s):null;
      tracks.push({season:s,league,cup});
      if (!leaders) {
        leaders = backup(d,s,info,end(lg)?.date || end(all).date);
        if (!leaders.length) gaps.goals.add(s);
      }
      const assists = incomplete ? null : seasonBest(all,'assists');
      if (!assists) gaps.assists.add(s);
      for (const p of leaders) add('goals',p);
      for (const p of assists || []) add('assists',p);
      if (!entries.crowd.has(s)) gaps.crowd.add(s);
    }
    for (const k of ['wins','unbeaten']) for (const p of runs(games,k,gaps[k])) add(k,p);
    const all = specs.map(spec => trace(spec, years, entries[spec[0]], gaps[spec[0]], today));
    const records = all.filter(r => r.best);
    const longest = records.flatMap(r => r.owners.filter(o => o.count).map(o => ({r,o}))).sort((a,b) => b.o.count - a.o.count).slice(0,3);
    const often = records.filter(r => r.changes).sort((a,b) => b.changes - a.changes).slice(0,3);
    return { club, years, tracks, records, longest, often, noAtt, n:games.length, season:d.season,
      omitted:all.filter(r => !r.best).map(r => r.label), gaps };
  }

  function value(r, x) { return numeral(x.v) + r.unit; }
  function pill(k,t,selected) {
    return '<button type="button" data-rln="' + k + '" aria-pressed="' + (selected === k) + '">' + t + '</button>';
  }
  function chart(r) {
    const last = r.best.v, lo = r.columns.find(c => c.best)?.best.v || last;
    const height = v => lo === last ? 164 : Math.round(78 + (v-lo) * 132 / (last-lo));
    const brief = x => x.player ? x.n : x.start ? x.n : x.n + ' ' + (x.detail || '').split(' · ')[1];
    const h = r.columns.map(c => {
      const p = c.best, top = c.lead, changed = p && c.newBest;
      const label = '<span class="rln-season">' + esc(short(c.season)) + (c.live ? '<em>진행 중</em>' : '') + '</span>';
      if (!p) return '<div class="rln-column"><span class="rln-missing">' + (c.gap ? '자료 부족' : '기록 전') + '</span>' + label + '</div>';
      const desc = esc(brief(p));
      const dot = !changed && top ? ' style="bottom:' +
        Math.max(0,Math.min(height(p.v)-3,height(top.v)-3)-34) + 'px"' : '';
      const note = changed ? (c.ties?.some(x => x.v === p.v) ? '나란히 · ' +
        esc(c.ties.filter(x => x.v === p.v).map(x => x.n).join(', ')) : esc(p.source || p.detail || '')) :
        top ? (top.v === p.v ? '나란히 · ' : '') + esc(brief(top)) + ' ' + value(r,top) : '';
      return '<div class="rln-column" title="' + esc(c.season + ' · ' + p.n + ' ' + value(r,p)) + '">' +
        '<div class="rln-bar ' + (c.index === r.owners.length - 1 ? 'rln-gold' : c.index%2 ? 'rln-sea' : '') +
        '" style="--dh:' + height(p.v) + 'px">' +
        '<div class="rln-tag">' + (changed ? face(p) + '<div><strong>' + value(r,p) + '</strong><b>' + desc + '</b></div>' :
          '<span>' + c.held + '시즌째</span>') + '</div>' +
        (note ? '<div class="rln-dot"' + dot + ' title="' + note + '">' + (changed ? '' : '<i></i>') + '<span>' + note + '</span></div>' : '') +
        '</div>' + label + '</div>';
    }).join('');
    return '<div class="rln-plot" role="group" aria-label="' + r.title + ' 계보" tabindex="0">' + h + '</div>';
  }
  function tenure(o) {
    return o.count > 0 ? o.count + '시즌' : o.days ? numeral(o.days) + '일' : '당일';
  }
  function history(r) {
    const trail = r.owners.map(o => '<div>' + face(o.best) + '<div><b>' + esc(o.best.n) +
      ' <span>' + value(r,o.best) + '</span></b><small>' + esc(short(o.from)) +
      (o.to && o.to !== o.from ? ' ~ ' + esc(short(o.to)) : '') + ' · ' + tenure(o) +
      (o.count && o.days != null ? ' (' + numeral(o.days) + '일)' : '') + '</small></div></div>').join('');
    const rows = r.events.map((e,i) => '<li><span>' + esc(e.p.player ? e.p.season : when(e.p)) + '</span><b>' +
      esc(e.p.n) + '</b><span>' + value(r,e.p) + '</span><span>' +
      (e.tie ? '나란히' : !i ? '첫 기록' : e.before?.key === e.p.key ? '자기 기록 경신' : '새 주인') +
      '</span><span>' + esc(e.p.source || e.p.detail || '') + '</span></li>').join('');
    return '<details class="rln-log"><summary>기록을 지킨 기간과 나란히 선 기록</summary><div class="rln-trail">' +
      trail + '</div><ul>' + rows + '</ul></details>';
  }
  function leaders(z) {
    return '<div class="rln-initial"><h2>첫 기록이 세워지고 있어요</h2><p>이번에 확인한 기록마다 지금 1위를 모았어요.</p></div>' +
      '<div class="rln-grid">' + z.records.map(r => {
        const x = r.best, ties = r.events.filter(e => e.tie && e.p.v === x.v).map(e => e.p.n);
        return '<section class="card"><h3>' + r.title + '</h3><div class="rln-line">' + face(x) +
          '<b>' + esc(x.n) + '</b><strong>' + value(r,x) + '</strong></div>' +
          (x.detail || x.source ? '<small>' + esc(x.detail || x.source) + '</small>' : '') +
          (ties.length ? '<small>나란히 · ' + esc(ties.join(', ')) + '</small>' : '') + '</section>';
      }).join('') + '</div>';
  }
  function ranking(z) {
    const row = (r, x, title, score) => '<button type="button" class="rln-line" data-rln="' + r.key + '">' +
      face(x) + '<span><b>' + esc(title) + '</b><small>' + esc(x.n) + ' · ' + value(r,x) + '</small></span><strong>' +
      score + '</strong></button>';
    return '<div class="rln-grid"><section class="card"><h3>가장 오래 지킨 기록</h3>' +
      z.longest.map(({r,o}) => row(r,o.best,r.title,tenure(o))).join('') +
      '</section><section class="card"><h3>주인이 자주 바뀐 기록</h3>' +
      (z.often.length ? z.often.map(r => row(r,r.best,r.title,r.changes + '번')).join('') :
        '<p>아직 첫 주인이 모두 지키고 있어요.</p>') + '</section></div>';
  }
  function notes(z) {
    const t = [], skip = z.omitted;
    if (skip.length) t.push('확인한 기록이 없어 ' + skip.join(', ') + ' 항목은 뺐어요.');
    const missing = (k, n, why) => {
      const ss = [...z.gaps[k]];
      if (ss.length) t.push(ss.map(short).join(', ') + ' 시즌은 ' + why + ' ' + n + ' 기록을 비워 뒀어요.');
    };
    missing('goals','리그 골','리그 경기나 선수 합계가 부족해');
    missing('assists','도움','선수 기록이 부족해');
    missing('wins','연승과 무패','리그 기록이 덜 모였거나 점수가 맞지 않아');
    if (z.noAtt && z.noAtt < z.n) t.push('관중 수가 없는 ' + z.noAtt + '경기는 관중 기록에서 뺐어요.');
    return t.length ? '<div class="rln-notes">' + t.map(x => '<p>' + esc(x) + '</p>').join('') + '</div>' : '';
  }
  function render(z, selected) {
    const r = z.records.find(x => x.key === selected) || z.records[0];
    const head = '<header><div><h2>기록 계보</h2><span>' + esc(z.club) +
      (z.years.length ? ' · 야고비가 본 ' + esc(z.years[0].season) + '부터 · ' + z.n + '경기' +
        (end(z.years).live ? ' · ' + esc(end(z.years).season) + ' 진행 중' : '') : z.season ? ' · 야고비가 본 ' + esc(z.season) + '부터' : '') + '</span></div>' +
      (r && z.years.length > 1 ? '<nav aria-label="기록 선택">' +
        z.records.map(x => pill(x.key,x.label,r.key)).join('') + '</nav>' : '') + '</header>';
    let body;
    if (!z.n) body = Y.modPiece('empty', 'page', ['reclin', Y.data?.()]);
    else if (!r) body = '<section class="card"><h3>기록을 확인할 자료가 더 필요해요</h3></section>' + notes(z);
    else if (z.years.length === 1) body = leaders(z) + notes(z);
    else {
      const scope = r.key === 'goals' ? '리그만' : r.key === 'crowd' ? '관중이 기록된 공식 경기' : '공식 경기 전체';
      const sources = [...new Set(r.events.map(e => e.p.source).filter(Boolean))];
      body = '<section class="card rln-main"><div class="rln-row"><div><h3>' + r.title +
        '</h3><span>' + scope + (sources.length ? ' · ' + sources.join(', ') + ' 포함' : '') + '</span></div>' +
        '<div class="rln-owner">' + face(r.best) + '<div><small>지금 주인 · ' + tenure(end(r.owners)) +
        '</small><b>' + esc(r.best.n) + ' <strong>' + value(r,r.best) + '</strong></b></div></div></div>' +
        chart(r) + '<div class="rln-guide"><span>굵은 선은 기록을 지킨 기간이에요.</span>' +
        '<span>점은 그 시즌의 최고 기록이에요. 같은 수치는 첫 주인이 지켜요.</span></div>' +
        history(r) + '</section>' + ranking(z) + notes(z);
    }
    return '<div class="rln">' + head + body + '</div>';
  }

  function style() {
    if (document.getElementById("rln-style")) return;
    const e = document.createElement("style");
    e.id = "rln-style";
    e.textContent = `
.rln{font-size:15px;line-height:1.45;display:grid;gap:14px;grid-template-columns:minmax(0,1fr);color:var(--ink);--rl-a:var(--acc-t,var(--acc));--rl-b:var(--uic7_15_1,#71b4ec);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.rln header,.rln .rln-row,.rln .rln-line,.rln .rln-owner,.rln .rln-tag,.rln .rln-trail>div{display:flex;align-items:center;gap:12px}
.rln header,.rln .rln-row{justify-content:space-between;flex-wrap:wrap}
.rln header{margin:4px 0 2px}
.rln h2,.rln h3,.rln p{margin:0}
.rln h2{font-size:26px;font-weight:850;letter-spacing:-.03em}
.rln small,.rln header span,.rln p,.rln-row>div>span,.rln-guide,.rln-log li span{color:var(--muted);font-size:14px}
.rln small{display:block;font-size:13px}
.rln nav{display:flex;flex-wrap:wrap;gap:6px}
.rln button{appearance:none;color:var(--ink);cursor:pointer;font:inherit;background:none;border:0}
.rln nav button{padding:7px 16px;border-radius:var(--r);font-size:14px;border:1px solid var(--line);font-weight:700;background:var(--panel)}
.rln nav button[aria-pressed=true]{background:var(--acc);color:var(--on-acc);border-color:var(--acc)}
.rln button:hover,.rln summary:hover{border-color:var(--acc);text-decoration:underline;text-underline-offset:4px}
.rln :is(button,summary,.rln-plot):focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.rln .rln-main{padding:20px clamp(14px,2vw,32px) 14px}
.rln .rln-row h3{font-size:20px;margin-bottom:2px}
.rln .rln-owner b{font-size:17px}
.rln .rln-owner strong,.rln .rln-line strong{color:var(--rl-a);font-size:19px;margin-left:auto;white-space:nowrap}
.rln .rln-owner strong{margin-left:6px}
.rln .rln-portrait{display:grid;place-items:center;width:41px;height:41px;flex:none;isolation:isolate;border-radius:50%;background:var(--soft);box-shadow:0 0 0 1px var(--line);overflow:hidden}
.rln .rln-face,.rln .rln-portrait>.initials,.rln .rln-portrait svg{width:100%;height:100%;object-fit:contain}
.rln .rln-plot{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(152px,1fr);overflow:auto;overscroll-behavior-x:contain;margin:12px 0 0}
.rln .rln-column{position:relative;height:338px;min-width:0;border-left:1px solid var(--line);background:repeating-linear-gradient(to top,transparent 0 55px,var(--hair) 55px 56px) no-repeat 0 0 / 100% calc(100% - 42px)}
.rln .rln-column:last-child{border-right:1px solid var(--line)}
.rln .rln-season,.rln .rln-missing{position:absolute;bottom:0;left:0;right:0;height:42px;display:flex;justify-content:center;align-items:center;gap:6px;border-top:1px solid var(--line);font-size:14px;color:var(--muted)}
.rln .rln-season em{font-style:normal;color:var(--rl-a);font-size:13px;font-weight:700}
.rln .rln-missing{bottom:42px;height:calc(100% - 42px);border:0;background:repeating-linear-gradient(135deg,var(--hair) 0 1px,transparent 1px 9px)}
.rln .rln-bar{position:absolute;bottom:42px;left:0;right:-1px;height:var(--dh);--tone:var(--rl-b);border-top:5px solid var(--tone);background:linear-gradient(to bottom,color-mix(in srgb,var(--tone) 21%,transparent),color-mix(in srgb,var(--tone) 6%,transparent))}
.rln .rln-gold{--tone:var(--acc)}
.rln .rln-sea{--tone:var(--ok)}
.rln .rln-tag{position:absolute;bottom:calc(100% + 12px);left:12px;right:7px;gap:8px;align-items:flex-end}
.rln .rln-tag div{min-width:0}
.rln .rln-tag b,.rln .rln-dot span{display:block;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
.rln .rln-tag strong{display:block;font-size:21px;color:var(--ink);line-height:1.35}
.rln .rln-tag b{font-size:15px}
.rln .rln-tag>span{font-size:14px;color:var(--muted)}
.rln .rln-dot{position:absolute;left:10px;right:10px;bottom:14px;text-align:center;font-size:14px}
.rln .rln-dot i{display:block;width:9px;height:9px;border-radius:50%;background:var(--ink);box-shadow:0 0 0 2px var(--panel);margin:0 auto 5px}
.rln .rln-guide{display:flex;flex-wrap:wrap;gap:4px 20px;padding:5px 0 15px;border-bottom:1px solid var(--line);font-size:13px}
.rln .rln-guide span::before{content:'';display:inline-block;width:16px;height:4px;background:var(--acc);vertical-align:middle;margin-right:8px}
.rln .rln-guide span+span::before{width:7px;height:7px;border-radius:50%;background:var(--ink)}
.rln .rln-log summary{cursor:pointer;font-size:14px;padding-top:12px}
.rln .rln-log ul{margin:10px 0 0;padding:0;max-height:320px;overflow:auto}
.rln .rln-log li{display:grid;grid-template-columns:1fr 1.7fr 1fr 1fr 2fr;gap:10px;border-top:1px solid var(--line);padding:8px 0}
.rln .rln-trail{display:flex;flex-wrap:wrap;gap:14px 22px;padding:16px 0 4px}
.rln .rln-trail b span{color:var(--rl-a)}
.rln .rln-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,410px),1fr));gap:14px}
.rln .rln-grid h3{font-size:16px;margin:0 0 7px}
.rln .rln-grid .rln-line{padding:8px 0;width:100%;text-align:left;min-height:56px}
.rln .rln-line+.rln-line{border-top:1px solid var(--line)}
.rln .rln-initial{padding:24px;border-left:4px solid var(--acc);background:linear-gradient(105deg,color-mix(in srgb,var(--acc) 16%,var(--panel)),var(--panel))}
.rln .rln-initial h2{font-size:22px;margin-bottom:4px}
.rln .rln-notes p{font-size:13px}
@media(max-width:720px){.rln .rln-log li{grid-template-columns:repeat(2,minmax(0,1fr))}.rln .rln-log li span:last-child{grid-column:1/-1}.rln nav button{padding:6px 11px}}
`;
    document.head.appendChild(e);
  }

  let memo, selected = '';
  const revisions = new WeakMap();
  let revision = 0;
  function stamp(d) {
    const row = Y.records?.legacy?.get?.(Y.careerKey(d,'matches'));
    if (row && !revisions.has(row)) revisions.set(row, ++revision);
    const m = d.lastMatch || {};
    return JSON.stringify([d.career,d.club,d.gameDate,d.season,d.division,d.seasonComplete,d.status?.played,d.status?.goalsFor,
      d.status?.remaining,d.stats?.date,m.date,m.done,m.hs,m.as,d.recent?.length,row && revisions.get(row),
      list(d.table).find(r => r?.mine)?.played,list(d.seasonLines).length]);
  }
  function html(d) {
    style();
    if (!Y.mods.recq) {
      Y.loadMod('recq', () => {
        const node = document.getElementById('rln-load');
        if (node && Y.mods.recq) node.outerHTML = html(Y.data?.() || d);
      }, () => {
        const node = document.getElementById('rln-load');
        if (node) node.textContent = '경기 기록을 불러오지 못했어요. 다시 열어 주세요.';
      });
      return '<div class="card" id="rln-load">경기 기록을 확인하고 있어요.</div>';
    }
    const z=snapshot(d);
    const race=Y.modPiece&&(Y.loadMod||Y.mods.goalrace)?Y.modPiece('goalrace','html',[d,z]):'';
    return race+render(z,selected);
  }
  function snapshot(d) {
    const k = stamp(d);
    if (memo?.k !== k) {
      if (d.club !== memo?.z.club || d.career !== memo?.career) selected = '';
      const rows = Y.mods.recq.rows(d);
      // mcStore is shared with recq within this draw. The rows omit attendance and club.
      const raw = Y.mcStore(d)?.list || [];
      const bookKey = JSON.stringify([d.career,d.club,d.season]);
      const book = memo?.bookKey === bookKey ? memo.book :
        Y.loadJson && Y.careerKey ? Y.loadJson(Y.careerKey(d,'lgbook'), null) : null;
      memo = { k:stamp(d), career:d.career, bookKey, book, z:build(d, rows, book || {}, raw) };
    }
    return memo.z;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.rln [data-rln]');
    if (!b || !memo) return;
    const root = b.closest('.rln');
    const key = b.getAttribute('data-rln');
    if (!memo.z.records.some(r => r.key === key)) return;
    selected = key;
    const node = document.createElement('div');
    node.innerHTML = render(memo.z, key);
    const next = node.firstElementChild;
    root.replaceWith(next);
    next.querySelector('nav [aria-pressed=true]')?.focus({preventScroll:true});
    if (next.getBoundingClientRect().top < 0) next.scrollIntoView({block:'start'});
  });
  Y.mods.reclin = {build,render,html,brief};
})();
