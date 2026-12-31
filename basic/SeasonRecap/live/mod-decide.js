/* 결정의 전과 후. One model for the lab, season review, board and season records.
   No writes, clock or network. All dates are the career's calendar dates. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.decide) return;
  const rules = Object.freeze({
    formN: 5, formMin: 4, starterN: 8, priorMax: 2, nextMin: 6,
    outMin: 5, recentSigning: 8, window: 8, show: 5, close: .25, xClose: .15, rankClose: 2, colors: 5
  });
  const list = v => Array.isArray(v) ? v : [];
  const day = v => String(v || '').slice(0, 10);
  const valid = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
  const key = v => String(Y.cleanName ? Y.cleanName(v) || '' : v || '').trim().toLowerCase().normalize('NFC');
  const pts = g => g.shootout ? 1 : g.gf > g.ga ? 3 : g.gf === g.ga ? 1 : 0;
  const load = (d, k) => Y.loadJson?.(Y.careerKey(d, k), null) || {};
  function seasonOf(date, season) {
    if (!String(season).includes('/')) return date.slice(0,4);
    const y = +date.slice(0,4) - (date.slice(5,7) < '07' ? 1 : 0);
    return y + '/' + String(y + 1).slice(-2);
  }
  const xg = st => {
    const v = st?.ExpectedGoals;
    return (typeof v === 'number' || typeof v === 'string' && v.trim()) && Number.isFinite(+v) && +v >= 0 ? +v : null;
  };
  const cmp = (x,y) => x < y ? -1 : x > y ? 1 : 0;
  const num = v => v.toFixed(2);
  const signed = v => (v > 0 ? '+' : '') + (+v.toFixed(2));

  // Invalidate only the small session cache. No decisions are ever persisted.
  let book;
  function changed(k) {
    if (!k || /^yagobi\.(matches|matchlog)\./.test(k)) {
      Y.mods.recq?.invalidate?.();
      book = null;
    } else if (/^yagobi\.(signings|tactic|injlog|tblsnap|rvsnaps|legend|lgbook)\./.test(k)) book = null;
  }
  window.addEventListener?.('storage', e => changed(e.key));
  function source(d) {
    const gd = day(d.gameDate || (d.lastMatch?.done ? d.lastMatch.date : ''));
    const m = d.lastMatch || {}, head = Y.state?.mcS?.list;
    const moves = a => list(a).map(p => [p?.id,p?.date,p?.club,p?.player || p?.name,p?.loan]);
    const sig = JSON.stringify([d.career,d.club,d.season,d.clubJoined,d.division,!!d._rvArchived,
      m.date,m.done,m.hs,m.as,head?.length,head?.[0]?.id,
      list(d.recent).map(g => [g?.date,g?.opp,g?.gf,g?.ga,g?.league]),
      moves(d.market?.departures),moves(d.market?.arrivals),moves(d.gone),list(d.youth?.players).map(p => [p?.id,p?.name,p?.firstTeam]),list(d.table).map(p => [p?.team,p?.pos])]);
    // In the app, writes, imports and cross-window changes wake this cache. A new
    // game day alone need not rebuild seven seasons. A rewind always does.
    if (book && book.sig === sig && Y.records && gd >= book.gd && gd < book.next) {
      book.gd = gd;
      return book;
    }
    const rows = Y.mods.recq.rows(d);
    if (book && book.sig === sig && book.rows === rows && book.gd === gd) return book;
    const all = rows.filter(g => g.date && g.date <= gd);
    const signings = list(load(d,'signings').list).filter(t => t && t.club === d.club && t.n && valid(day(t.date)));
    // Older manual marks have no club. A change on the day the manager
    // switched clubs needs an explicit owner (as in the tactic card).
    const manual = list(load(d,'tactic').chg).filter(t => t && valid(day(t.d)) &&
      (t.club ? t.club === d.club : !d.clubJoined || day(t.d) > day(d.clubJoined)));
    // A season with only a manual mark must remain selectable even if
    // its match reports are gone. Do not reveal changes after a rewind.
    const marked = manual.filter(t => day(t.d) <= gd && (!t.season || t.season === seasonOf(day(t.d),d.season)))
      .map(t => seasonOf(day(t.d),d.season));
    const years = [...new Set([d.season, ...all.map(g => g.season), ...marked].filter(Boolean))].sort().reverse();
    const gone = [...list(d.gone), ...Object.values(load(d,'legend.' + d.club).g || {})];
    const next = [...list(head), ...signings, ...manual, ...gone, ...list(d.market?.departures), ...list(d.market?.arrivals)]
      .map(t => day(t?.date || t?.d)).filter(t => t > gd).sort()[0] || '9999-12-31';
    book = { sig, gd, next, rows, all, years, signings, manual, gone, bySeason:new Map() };
    return book;
  }
  function seasons(d) { return source(d).years.slice(); }

  // Only neutral, dated evidence is used. A missing XI is never eleven benchings.
  function detect(d, B, season, all, snapshot) {
    const R = rules, events = [], folded = [], seen = new Set();
    const nms = new Map(), ambiguous = new Set(), checked = new Map();
    function identify(name,id) {
      if (id == null || id === '' || !name || checked.get(id) === name) return;
      checked.set(id,name);
      const n = key(name);
      if (!n) return;
      if (nms.has(n) && nms.get(n) !== String(id)) ambiguous.add(n);
      nms.set(n, String(id));
    }
    for (const g of all) for (const p of list(g.men)) identify(p.n,p.m?.id);
    for (const t of B.signings) if (day(t.date) <= B.gd) identify(t.n,t.pid);
    for (const a of [snapshot?.market?.arrivals, snapshot?.market?.departures, B.gone]) {
      for (const t of list(a)) if (t?.date && day(t.date) <= B.gd) identify(t.player || t.name || t.n,t.id);
    }
    function player(n, id) {
      if (id != null && id !== '') return 'i' + id;
      const k = key(n);
      if (!k || ambiguous.has(k)) return '';
      return nms.has(k) ? 'i' + nms.get(k) : 'n' + k;
    }
    const games = all.map(g => {
      const men = list(g.men), xi = men.filter(p => !p.sub), start = new Map(), played = new Set();
      for (const p of men) {
        const id = player(p.n, p.m?.id);
        if (!id) continue;
        if (!p.sub) start.set(id,p);
        if (!p.sub || p.min > 0 || (p.min == null && p.m?.rating > 0)) played.add(id);
      }
      const shape = (xi.length === 11 && Y.startShape?.(xi)) || g.shape || '';
      return { date:g.date, start, played, full:start.size === 11, shape };
    });
    const sameSeason = date => valid(date) && date <= B.gd && seasonOf(date,season) === season;
    function add(e, fold) {
      const id = [e.kind,e.date,e.pid || e.title].join('|');
      if (seen.has(id)) return;
      seen.add(id);
      const item = { id, inclusive:false, confirmed:e.date, ...e };
      if (fold) folded.push({ ...item, reason:fold }); else events.push(item);
    }
    const youth = new Set(list(snapshot?.youth?.players).filter(p => p && !p.firstTeam).map(p => player(p.name,p.id)));
    const joined = new Map(), former = new Map();
    const arrivals = [...B.signings, ...list(snapshot?.market?.arrivals).filter(t => t?.player)
      .map(t => ({ n:t.player, pid:t.id, from:t.club, date:t.date, loan:t.loan, youth:t.youth }))];
    // Some ledgers have a season but no date. Never invent a day from a transfer window.
    for (const t of arrivals) {
      const date = day(t.date), id = player(t.n,t.pid);
      if (!id || !valid(date) || date > B.gd) continue;
      if (t.from && (!former.has(id) || former.get(id).date < date)) former.set(id,{date,from:t.from});
      if (!sameSeason(date)) continue;
      const seenPlay = games.some(g => g.date >= date && g.played.has(id));
      const fold = t.youth || youth.has(id) ? '유스 선수예요.' : !seenPlay ? '1군 출전 기록이 없어요.' : '';
      if (!fold) { if (!joined.has(id)) joined.set(id,[]); joined.get(id).push(date); }
      add({kind:'in',date,pid:id,name:t.n,from:t.from || '',loan:!!t.loan,title:t.n + (t.loan ? ' 임대 영입' : ' 영입')},fold);
    }
    const outs = [...list(snapshot?.market?.departures), ...B.gone];
    for (const t of outs) {
      const date = day(t?.date), name = t?.player || t?.name || t?.n;
      // goneFree can manufacture a June 30 date on first use. Prefer dated transfer history.
      if (!name || !sameSeason(date) || t.pending || t.expired) continue;
      const id = player(name,t.id);
      if (!id) continue;
      const starts = games.filter(g => g.date < date && g.start.has(id)).length;
      add({kind:'out',date,pid:id,name,to:t.to || t.club || '',title:name + (t.loan ? ' 임대 보냄' : ' 방출')},
        starts < R.outMin ? '떠나기 전 선발 ' + starts + '경기예요.' : '');
    }
    for (const t of B.manual) {
      const date = day(t.d);
      if (!sameSeason(date) || t.season && t.season !== season) continue;
      const label = [t.w,t.to].filter(Boolean).join(' · ') || t.txt || t.name;
      add({kind:'tactic',date,mark:label || '',title:label ? '전술 변경 · ' + label : '직접 표시한 전술 변경'});
    }
    const tally = (a,id) => a.reduce((n,g) => n + Number(g.start.has(id)),0);
    const injuries = B.injuries ||= load(d,'injlog');
    const inj = [...list(injuries.list), ...Object.entries(injuries.open || {}).map(([p,o]) => ({p,...o}))];
    function injuryBefore(a,b,p) {
      // Mark only when a regular in the same recorded position disappeared
      // and his recorded absence spans this match. Do not infer the coach's intent.
      const pos = p.m?.x?.Position;
      if (!pos) return false;
      return inj.some(h => {
        const start = day(h?.start), id = player(h?.p);
        if (!id || !valid(start) || start < a[0].date || start >= b[0].date || (h.end && day(h.end) <= b[0].date)) return false;
        if (h.season && h.season !== season || b[0].played.has(id)) return false;
        return tally(a,id) >= R.nextMin && tally(b,id) <= R.priorMax &&
          a.some(g => g.start.get(id)?.m?.x?.Position === pos);
      });
    }
    const last = new Map();
    let previousChange;
    for (let i = 0; i < games.length; i++) {
      const {date,shape,start} = games[i], f = R.formN, n = R.starterN;
      if (shape && i >= f && i + f <= games.length && shape !== games[i-1].shape) {
        const a = games.slice(i-f,i), b = games.slice(i,i+f);
        const from = a.find(g => g.shape && g.shape !== shape && a.filter(x => x.shape === g.shape).length >= R.formMin)?.shape;
        // A single exception in the new five must not start the same transition twice.
        if (from && !(previousChange?.shape === shape && i - previousChange.i < f) && b.filter(g => g.shape === shape).length >= R.formMin) {
          previousChange = {shape,i};
          add({kind:'form',date,inclusive:true,confirmed:b.at(-1).date,from,to:shape,title:shape + (/[036]$/.test(shape) ? '으로 변경' : '로 변경')});
        }
      }
      if (i < n || i + n > games.length) continue;
      const a = games.slice(i-n,i), b = games.slice(i,i+n);
      for (const [id,p] of start) {
        if (!p.n || i - (last.get(id) ?? -n) < n) continue;
        let prior = 0;
        for (const g of a) if ((!g.full || g.start.has(id)) && ++prior > R.priorMax) break;
        if (prior > R.priorMax || tally(b,id) < R.nextMin) continue;
        last.set(id,i);
        if (joined.get(id)?.some(t => t <= date && a.filter(g => g.date >= t).length < R.recentSigning)) continue;
        const old = former.get(id), hurt = injuryBefore(a,b,p);
        add({kind:'starter',date,pid:id,name:p.n,inclusive:true,confirmed:b.at(-1).date,
          from:old && old.date <= date ? old.from : '', title:p.n + ' 새 주전' + (hurt ? ' · 부상 뒤' : '')});
      }
    }
    const time = (a,b) => cmp(a.date,b.date);
    return {events:events.sort(time), folded:folded.sort(time),
      shapes:games.filter(g => g.shape).length, forms:all.filter(g => g.form).length};
  }

  // tblsnap stores [played, won, drawn, lost, gf, ga, pts], not an official rank.
  function rankings(d, season, division, table, current) {
    const snaps = table.season === season && (!table.div || table.div === division) ?
      Object.values(table.m || {}).filter(s => s?.t && valid(day(s.d))).sort((a,b) => cmp(day(b.d),day(a.d))) : [];
    const now = new Map(), cache = new Map();
    if (current) for (const r of list(d.table)) if (r?.team && +r.pos > 0) now.set(key(r.team),+r.pos);
    function rankMap(s) {
      if (cache.has(s)) return cache.get(s);
      const rows = Object.entries(s.t).filter(([,r]) => Array.isArray(r) && r[6] != null && r[0] > 0)
        .map(([team,r]) => ({team:key(team),p:+r[6],gd:r[4]-r[5],gf:+r[4]}));
      const compare = (a,b) => b.p-a.p || b.gd-a.gd || b.gf-a.gf;
      rows.sort(compare);
      let pos = 1;
      const positions = new Map();
      rows.forEach((r,i) => {
        if (i && compare(r,rows[i-1])) pos = i+1;
        positions.set(r.team,pos);
      });
      cache.set(s,positions);
      return positions;
    }
    const opponents = new Map();
    return g => {
      if (!opponents.has(g)) {
        const opp = key(g.opp), s = snaps.find(s => day(s.d) < g.date);
        const pos = s && rankMap(s).get(opp);
        opponents.set(g, pos ? {pos} : now.has(opp) ? {pos:now.get(opp),now:true} : null);
      }
      return opponents.get(g);
    };
  }
  function stats(games, rank) {
    const n = games.length, points = games.reduce((v,g) => v+pts(g),0);
    const r = games.map(rank).filter(Boolean);
    const summary = {n,points,ppg:n ? points/n : null,home:games.filter(g => g.home).length,
      rank:n && r.length === n ? r.reduce((v,x) => v+x.pos,0)/n : null,now:r.filter(x => x.now).length};
    for (const [k,side] of [['xg','st'],['xga','ot']]) {
      const values = games.map(g => xg(g[side])).filter(v => v != null);
      summary[k+'N'] = values.length;
      summary[k] = values.length >= rules.show ? values.reduce((x,y) => x+y,0)/values.length : null;
    }
    return summary;
  }
  function compare(event,events,games,rank,competition) {
    const {date,inclusive} = event;
    const before = games.filter(g => g.date < date), after = games.filter(g => g.date > date || inclusive && g.date === date);
    const n = Math.min(before.length,after.length,rules.window), ready = n === rules.window;
    const left = before.slice(before.length-n), right = after.slice(0,n);
    const a = stats(left,rank), b = stats(right,rank), delta = n >= rules.show ? (b.points-a.points)/n : null;
    const start = left[0]?.date || date, end = right.at(-1)?.date || date;
    const others = events.filter(x => x !== event && x.date >= start && x.date <= end)
      .map(x => ({id:x.id,title:x.title,date:x.date}));
    // Before the first match there is nothing to compare with, and there never will be.
    const reason = ready ? '' : event.kind === 'tactic' ?
      (!games.length ? competition : competition + ' 경기가 변경 전 ' + before.length + '번, 뒤 ' + after.length +
        '번이에요. 앞뒤 ' + rules.window + '경기씩 있어야 차이를 판단해요.') :
      !before.length ? '시즌 첫 경기 전이라 견줄 앞 경기가 없어요.' : (before.length <= after.length ? '앞선 경기' : '그 뒤의 경기') +
      (n ? '가 ' + n + '번뿐이라 아직 몰라요.' : '가 없어서 아직 몰라요.');
    const known = a.rank != null && b.rank != null;
    // A place or two is not a different kind of opponent. Harder opponents are said as plainly as easier ones.
    const gap = known ? b.rank - a.rank : 0;
    const clause = Math.abs(gap) < rules.rankClose ? '' : ' 만난 상대는 평균 순위가 더 ' + (gap > 0 ? '낮았' : '높았') + '어요' + (a.now || b.now ? ' (지금 순위로)' : '') + '.';
    const near = Math.abs(delta) < rules.close;
    const sentence = !ready ? reason : '그 뒤에 경기당 승점' +
      (near ? '은 거의 같아요.' : '이 ' + num(Math.abs(delta)) + '점 ' + (delta > 0 ? '늘었어요.' : '줄었어요.')) + clause;
    const line = [0];
    if (ready) right.forEach(g => line.push(line.at(-1) + pts(g) - a.ppg));
    return {...event,before,after,a,b,delta,ready,reason,sentence,others,line,known,
      skipped:!inclusive && games.some(g => g.date === date)};
  }
  function read(d, season = d.season, cup = '') {
    const B = source(d);
    if (!B.bySeason.has(season)) {
      const all = B.all.filter(g => g.season === season);
      const live = season === d.season;
      const snapshot = live ? d : (B.archive ||= list(load(d,'rvsnaps'))).find(s => s?.club === d.club && s.season === season && day(s.at) <= B.gd)?.d;
      const past = !live && !snapshot?.division && (B.leagues ||= list(load(d,'lgbook').S)).find(s => s?.club === d.club && s.s === season);
      const division = snapshot?.division || past?.div || all.find(g => g.league && g.comp)?.comp || '';
      const league = g => g.league != null ? g.league : !!division && g.comp === division;
      const cups = [...new Set(all.filter(g => !league(g) && g.comp).map(g => g.comp))];
      const detected = detect(d,B,season,all,snapshot);
      const rank = rankings(d,season,division,(B.table ||= load(d,'tblsnap')),live && !d._rvArchived);
      B.bySeason.set(season,{all,division,cups,league,rank,detected,views:new Map()});
    }
    const {all,division,cups,league,rank,detected,views} = B.bySeason.get(season);
    if (!cups.includes(cup)) cup = '';
    if (!views.has(cup)) {
      const games = cup ? all.filter(g => !league(g) && g.comp === cup) : all.filter(league);
      const competition = games.length ? (cup ? '이 대회' : '리그') :
        cups.length && all.every(g => cups.includes(g.comp)) ? '컵 경기만 있어 리그 성적을 견줄 수 없어요.' : '이 시즌에 확인된 리그 경기가 없어요.';
      const events = detected.events.map(e => compare(e,detected.events,games,cup ? () => null : rank,competition));
      views.set(cup,{ ...detected,season,all,division,cup,cups,games,events });
    }
    return views.get(cup);
  }

  const E = Y.esc, filters = {all:'모두',trade:'영입과 방출',tactics:'전술',starter:'새 주전'};
  const days = s => +s.slice(5,7) + '월 ' + +s.slice(8,10) + '일';
  const label = {in:'영입',out:'방출',tactic:'전술 변경',form:'포메이션',starter:'새 주전'};
  const focus = (a,b) => Number(b.ready)-Number(a.ready) ||
    (a.ready ? Math.abs(b.delta)-Math.abs(a.delta) : b.a.n-a.a.n) || cmp(b.date,a.date);
  const button = (attr,text,on) => '<button type="button" ' + attr + (on == null ? '' : ' aria-pressed="' + on + '"') + '>' + text + '</button>';
  const jump = (e,text,on) => button('data-dc-id="' + E(e.id) + '"',text,on);
  const options = (set,value) => set.map(([v,name]) => '<option value="' + E(v) + '"' + (v === value ? ' selected' : '') + '>' + E(name) + '</option>').join('');
  // The surname, cut with an ellipsis when it is long: initials say nobody's name. The full
  // title is always in the comparison, the picker, the race, the tooltip and the accessible label.
  function tiny(s,limit) {
    const last = Array.from(String(s).trim().split(/\s+/).at(-1));
    return last.length <= limit ? last.join('') : last.slice(0,limit-1).join('') + '…';
  }
  function pinName(e,w) {
    // Reserve the action even for a long surname. Full title in the picker and accessible label.
    const limit = Math.max(2, Math.min(9, Math.floor((w-16)/16) - (e.kind === 'starter' ? 4 : 3)));
    if (e.kind === 'form') return w<154 ? e.to : e.title;
    if (e.kind === 'in' && e.loan) return tiny(e.name,limit) + ' 임대';
    if (e.kind === 'tactic') return '전술 변경';
    return tiny(e.name,limit) + ' ' + label[e.kind];
  }
  function timeline(model,items,sel,width,ui) {
    const G = model.games, n = G.length;
    const hasX = G.some(g => xg(g.st) != null && xg(g.ot) != null), useX = hasX && !ui.score;
    const gaps = G.map(g => !useX ? g.gf-g.ga : xg(g.st) == null || xg(g.ot) == null ? null : xg(g.st)-xg(g.ot));
    const max = Math.max(1,...gaps.map(v => Math.abs(v)));
    const groups = [], end = [-1,-1], w = Math.min(190,width);
    // Fit two tracks, then group only adjacent marks. The picker keeps every full name.
    for (const e of items) {
      const x = e.before.length / (n || 1) * width;
      const l = Math.min(width-w,Math.max(0,x-w/2)), row = end.findIndex(p => p <= l);
      if (row < 0) { groups.at(-1).items.push(e); continue; }
      groups.push({l,row,items:[e]}); end[row] = l+w+8;
    }
    const tracks = groups.some(g => g.row) ? 2 : 1;
    const pins = groups.map(g => {
      const active = g.items.includes(sel), e = active ? sel : g.items[0];
      const x = e.before.length/(n||1)*100;
      const text = g.items.length === 1 ? pinName(e,w) : '결정 ' + g.items.length + (w<154 ? '건' : '건 보기');
      const attr = g.items.length === 1 ? 'data-dc-id="' + E(e.id) + '"' : 'data-dc-group="' + items.indexOf(g.items[0]) + ',' + g.items.length + '"';
      return '<i class="dc-vertical' + (active ? ' dc-hot' : '') + '" style="left:' + Math.min(99.9,x) + '%;top:' + (g.row*41+32) + 'px"></i>' +
        button(attr + ' aria-label="' + E(g.items.length > 1 ? text : e.title) + '" title="' + E(g.items.map(x => x.title).join(' · ')) + '" class="dc-pin" style="left:' + 100*g.l/width + '%;width:' + 100*w/width + '%;top:' + g.row*41 + 'px"',E(text),active);
    }).join('');
    const picks = ui.group ? items.slice(ui.group[0],ui.group[0]+ui.group[1]) : [];
    const few = sel && !sel.ready, boundary = sel?.before.length, after = n - (sel?.after.length || 0), count = sel?.a.n || 0;
    function band(i,k) {
      return count ? '<div class="dc-band dc-' + k + '" style="left:' + (100*i/n) + '%;width:' + (100*count/n) + '%"></div>' : '';
    }
    const bars = G.map((g,i) => {
      const v = gaps[i], inside = i >= boundary-count && i < boundary || i >= after && i < after+count;
      const tip = [days(g.date),g.home ? '홈' : '원정',g.opp,g.gf+' 대 '+g.ga, useX ? v == null ? '기대 득점 기록 없음' : '기대 득점 차이 '+signed(v) : ''].join(' · ');
      return '<div class="dc-slot' + (inside || !sel ? '' : ' dc-quiet') + '" title="' + E(tip) + '"><i class="' +
        (v == null ? 'dc-miss' : v === 0 ? 'dc-zero' : v > 0 ? 'dc-pos' : 'dc-neg') +
        '" style="height:' + Math.max(2,Math.abs(v)*45/max) + '%"></i></div>';
    }).join('');
    const marks = [0,.25,.5,.75,1].map(t => Math.round(t*(n-1))).filter((i,j,a) => n && (j === 0 || i !== a[j-1]));
    const bottom = marks.map(i => '<span>' + (i+1) + '경기</span>').join('');
    const legend = sel ? '<div class="dc-key"><span>결정 전 ' + count + '경기</span><span>그 뒤 ' + count + '경기</span></div>' : '';
    return '<section class="dc-sheet dc-season' + (few ? ' dc-wait' : '') + '"><div class="dc-lineup"><strong>시즌 흐름</strong>' +
      '<div class="dc-filter">' + Object.entries(filters).map(([k,v]) => button('data-dc-filter="'+k+'"',v,k===ui.filter)).join('') + '</div>' +
      (n ? '<div class="dc-switch">' + (hasX ? button('data-dc-score=""',useX ? '기대 득점 차이' : '득실 차이') : '득실 차이') +
        ' · 한 칸이 한 경기예요.</div>' : '') + '</div>' +
      (!n ? '<p class="dc-none">아직 이 대회의 경기 기록이 없어요.</p>' :
      '<div class="dc-plot" style="--pad:' + (items.length ? tracks*41+6 : 0) + 'px">' + pins +
      '<div class="dc-track">' + band(boundary-count,'prior') + band(after,'post') + bars + '</div></div><div class="dc-dates">' + bottom + '</div>') +
      (picks.length ? '<div class="dc-picks">' + picks.map(e => jump(e,days(e.date)+' · '+E(e.title),sel===e)).join('') + '</div>' : '') +
      (sel && !n ? '' : sel ? '<div class="dc-lineup dc-foot">' + legend + '<span>' + (useX ? '우리 기대 득점에서 상대 기대 득점을 뺐어요.' +
        (gaps.includes(null) ? ' 빈 동그라미는 기록이 없어요.' : '') : '득점에서 실점을 뺐어요.') + '</span></div>' :
        '<p class="dc-none">' + (model.events.length ? '이 종류의 결정은 없어요.' : '이 시즌에는 확인할 수 있는 결정이 없어요.') + '</p>') + '</section>';
  }

  function detail(e,items) {
    const {a,b,ready,others} = e;
    const fields = [['ppg','경기당 승점'],['xg','경기당 기대 득점'],['xga','경기당 내준 기대 득점']];
    const none = e.delta == null;
    const body = fields.map(([k,name]) => {
      if (none || a[k] == null || b[k] == null) return '';
      const cap = Math.max(3,a[k],b[k]), diff = (b[k]-a[k])*(k === 'xga' ? -1 : 1);
      const color = !ready || Math.abs(diff) < (k === 'ppg' ? rules.close : rules.xClose) ? '' : diff > 0 ? ' dc-plus' : ' dc-minus';
      const bar = (t,c) => '<span class="dc-gauge' + c + '"><i><u style="width:' + 100*t[k]/cap + '%"></u></i><b>' + num(t[k]) + '</b></span>';
      const count = k !== 'ppg' && (a[k+'N']!==a.n || b[k+'N']!==b.n) ? '<small>앞 ' + a[k+'N'] + '경기 · 뒤 ' + b[k+'N'] + '경기</small>' : '';
      return '<div class="dc-stat"><span>' + name + count + '</span>' + bar(a,'') + bar(b,color) + '</div>';
    }).join('');
    const ranks = e.known ? '<div><span>상대 평균 순위</span><b>' + a.rank.toFixed(1) + '위에서 ' + b.rank.toFixed(1) + '위</b>' +
      '<small>' + (a.now || b.now ? '지금 순위로 ' + (a.now+b.now) + '경기' : '경기 전 월별 기록 기준') + '</small></div>' : '';
    const home = !none ? '<div><span>홈 경기</span><b>' + a.home + '번에서 ' + b.home + '번</b><small>앞뒤 각 ' + a.n + '경기</small></div>' : '';
    const overlap = '<div><span>겹친 결정</span><b>' + others.length + '건</b><small>' + (others.length ? '같은 기간에 있었어요.' : '같은 기간에 없어요.') + '</small></div>';
    return '<section class="dc-sheet dc-detail' + (ready ? '' : ' dc-wait') + '"><div class="dc-lineup"><strong>앞뒤 비교</strong>' +
      '<select aria-label="결정 선택" data-dc-select="id">' + options(items.map(t => [t.id,days(t.date)+' · '+t.title]),e.id) + '</select></div>' +
      '<div class="dc-kicker">' + E(days(e.date)) + ' · ' + E(e.title) + '</div><div class="dc-sentence" aria-live="polite">' + E(e.sentence) + '</div>' +
      '<p>' + (e.kind === 'form' ? E(e.from) + '에서 ' + E(e.to) + (/[036]$/.test(e.to) ? '으로' : '로') + ' 바꿨어요. ' : '') +
      (e.inclusive ? '바뀐 경기부터 뒤로 세요.' : e.skipped ? '같은 날 경기는 순서를 몰라 뺐어요.' : '결정 다음 날부터 뒤로 세요.') + '</p>' +
      (!none ? '<div class="dc-stat dc-columns"><span>경기당 기록</span><b>결정 전</b><b>그 뒤</b></div>' + body : '<p>앞뒤로 ' + rules.show + '경기씩 있어야 숫자를 보여 드려요.</p>') +
      '<div class="dc-fair">' + (!none ? ranks : '') + home + overlap + '</div>' +
      (others.length ? '<div class="dc-picks">' + others.map(o => jump(o,E(days(o.date)+' · '+o.title))).join('') + '</div>' : '') + '</section>';
  }

  function race(items,sel) {
    const full = items.filter(e => e.ready).sort(focus);
    const bright = [sel,...full.filter(e => e !== sel)].filter(e => e.ready).slice(0,rules.colors);
    const limit = Math.max(2,Math.ceil(Math.max(0,...full.flatMap(e => e.line.map(Math.abs)))/2)*2);
    const axis = [limit,limit/2,0,-limit/2,-limit];
    const tone = e => bright.includes(e) ? 'var(--dc-c' + bright.indexOf(e) + ')' : 'var(--muted)';
    const lines = full.slice().sort((a,b) => Number(bright.includes(a))-Number(bright.includes(b)) || Number(a===sel)-Number(b===sel))
      .map(e => {
        const points = e.line.map((v,i) => (i*100/rules.window) + ',' + (50-v*49/limit)).join(' ');
        return '<polyline points="' + points + '" stroke="' + tone(e) + '" stroke-width="' + (sel===e ? 3.7 : 2.4) +
          '" opacity="' + (bright.includes(e) ? 1 : .28) + '" fill="none" vector-effect="non-scaling-stroke" stroke-linejoin="round"><title>' + E(e.title) + '</title></polyline>';
      }).join('');
    const dots = bright.slice().reverse().map(e => '<i aria-hidden="true" class="dc-dot" style="top:' + (50-49*e.line.at(-1)/limit) + '%;background:' + tone(e) + '"></i>').join('');
    const chart = '<div class="dc-race"><div class="dc-axis">' + axis.map(x => '<span>' + signed(x) + '</span>').join('') +
      '</div><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="결정 전 경기당 승점과 비교한 누적 승점 차이">' +
      axis.map((v,i) => '<path d="M0 ' + (1+i*24.5) + 'h100" vector-effect="non-scaling-stroke" stroke="' + (v ? 'var(--line)' : 'var(--muted)') + '" stroke-width="1"/>').join('') +
      lines + '</svg><div class="dc-dots">' + dots + '</div><div class="dc-dates">' + ['출발','2경기','4경기','6경기','8경기'].map(t => '<span>' + t + '</span>').join('') + '</div></div>';
    const note = full.length ? '앞선 8경기와 같은 속도로 승점을 쌓으면 0이에요.' : '앞뒤 8경기씩 쌓인 결정부터 선으로 이어요.';
    const list = [...full,...items.filter(e => !e.ready && (e.a.n || e === sel))].map(e => jump(e,
      '<i style="background:' + tone(e) + '"></i><span>' + E(e.title) + '</span><b>' + (e.ready ? signed(e.line.at(-1))+'점' : '각 '+e.a.n+'경기') + '</b>',e===sel)).join('');
    return '<section class="dc-sheet"><div class="dc-lineup"><strong>결정 경주</strong><span>누적 승점 차이 · ' + full.length + '건</span></div><p>' + note + '</p>' +
      (full.length ? chart : '') + '<div class="dc-results">' + list + '</div></section>';
  }

  let ui = {}, target;
  function open(season,id) {
    target = {season,id};
    Y.navGo('lab@decide');
  }
  function mount(root,d) {
    style();
    const identity = JSON.stringify([d.career,d.club,d.season]);
    const years = seasons(d);
    if (target || ui.identity !== identity || !years.includes(ui.season))
      ui = {identity,season:target?.season || d.season,id:target?.id,filter:'all',cup:''};
    target = null;
    let watch;
    function draw() {
      watch?.disconnect();
      const model = read(d,ui.season,ui.cup);
      ui.cup = model.cup;
      const visible = model.events.filter(e => ui.filter === 'all' ||
        (ui.filter === 'trade' ? ['in','out'] : ui.filter === 'tactics' ? ['form','tactic'] : ['starter']).includes(e.kind));
      const active = visible.find(e => e.id === ui.id) || visible.slice().sort(focus)[0];
      const menus = '<div class="dc-tools"><select aria-label="시즌 선택" data-dc-select="season">' +
        options(years.map(y => [y,y + ' 시즌']),ui.season) + '</select><select aria-label="대회 선택" data-dc-select="cup">' +
        options([['','리그'], ...model.cups.map(c => [c,c])],ui.cup) + '</select></div>';
      const legend = '<details class="dc-notes"><summary>어떻게 셌나요? · 접어 둔 이적 ' + model.folded.length + '건</summary>' +
        '<p>공식전에서 변화를 찾고, 선택한 대회에서 앞뒤 최대 8경기씩 비교해요. 한쪽이 8경기보다 적으면 차이를 판단하지 않아요. 컵 승점은 정규 시간과 연장 결과에 승 3점, 무 1점, 패 0점을 줘요.</p>' +
        '<p>공식전 ' + model.all.length + '경기 중 ' + model.shapes + '경기에 선발 위치나 경기별 모양이 남아 있어요. 포메이션은 앞뒤 5경기 중 각각 4번 이상 쓴 모양이 달라져야 해요. 새 주전은 앞 8경기 선발 2번 이하, 뒤 8경기 6번 이상이에요.</p>' +
        '<p>월별 순위는 경기 전 마지막 표에서 승점과 골 차이, 득점 순으로 다시 셌어요. 순위가 비면 이번 시즌만 지금 순위를 써요. 기대 득점은 각 구간에 5경기 이상 기록이 남은 항목만 보여 줘요.</p>' +
        model.folded.map(t => '<div><b>' + E(t.date+' · '+t.title) + '</b> ' + E(t.reason) + '</div>').join('') + '</details>';
      let width = Math.max(100,root.clientWidth-64);
      root.innerHTML = '<div class="dc"><div class="dc-head"><div><div class="dc-topline">' +
        E([d.club,model.cup || model.division || '리그',model.games.length+'경기'].filter(Boolean).join(' · ')) +
        '</div><h2>결정의 전과 후</h2></div>' + menus + '</div>' +
        (ui.season===d.season ? '<p>정보판 카드는 최근 결정 뒤 공식전 5·10번째와 영입 선수나 새 주전의 옛 팀을 만날 때 떠요. 이번 시즌에 한 번도 못 봤다면 결정 뒤 11번째부터 보는 경기에서 한 번 더 알려요.</p>' : '') +
        timeline(model,visible,active,width,ui) +
        (active ? '<div class="dc-duo">' + detail(active,visible) + race(visible,active) + '</div>' : '') + legend + '</div>';
      // Percent positions from a wide view squeeze the marks after resizing.
      // Reuse the model and keep the other controls, notes and chart intact.
      if (typeof ResizeObserver === 'function') {
        const pane = root.firstElementChild;
        watch = new ResizeObserver((_,obs) => {
          if (!pane.isConnected) return obs.disconnect();
          const plot = pane.querySelector('.dc-plot');
          if (!plot?.clientWidth || width === plot.clientWidth) return;
          width = plot.clientWidth;
          const season = pane.querySelector('.dc-season');
          season.outerHTML = timeline(model,visible,active,width,ui);
        });
        watch.observe(pane);
      }
      root.onclick = ev => {
        const el = ev.target.closest('button');
        if (!el || !root.contains(el)) return;
        const {dcId,dcGroup,dcScore,dcFilter} = el.dataset;
        if (dcGroup) { ui.group = ui.group?.join(',') === dcGroup ? null : dcGroup.split(',').map(Number); }
        else {
          ui.group = null;
          if (dcFilter) { ui.filter = dcFilter; ui.id = null; }
          else if (dcId) { ui.id = dcId; if (!visible.some(e => e.id === dcId)) ui.filter = 'all'; }
          else if (dcScore != null) ui.score = !ui.score;
          else return;
        }
        const parent = el.closest('.dc-results') ? '.dc-results ' : '';
        draw();
        const k = ['dcId','dcGroup','dcScore','dcFilter'].find(k => el.dataset[k] != null);
        [...root.querySelectorAll(parent+'button')].find(b => b.dataset[k] === el.dataset[k])?.focus({preventScroll:true});
      };
    }
    root.onchange = ev => {
      const k = ev.target.dataset.dcSelect;
      if (!['season','cup','id'].includes(k)) return;
      if (k === 'season') { ui.cup = ''; ui.filter = 'all'; ui.id = null; }
      ui.group = null; ui[k] = ev.target.value; draw();
      root.querySelector('[data-dc-select="'+k+'"]')?.focus({preventScroll:true});
    };
    draw();
    if (root.isConnected && Y.state?.view === 'lab' && Y.state.labTab === 'decide') Y.way9?.('decide','visit');
  }
  Y.mods.decide = { rules, read, seasons, open, mount, changed };
  function style() {
    if (document.getElementById('dc-style')) return;
    const s = document.createElement('style'); s.id = 'dc-style'; s.textContent = `
[data-decision-view]{container-type:inline-size;min-width:0}
.dc{--gold:var(--acc-t,var(--acc,#f5c660));--up:#55cdac;--dn:#ff8b77;--fg:var(--ink,#f2f5f6);--sub:var(--muted,#b3bfca);--edge:var(--line,#35414c);--bgdc:var(--panel,#141c24);--tint:var(--soft,#202b35);--old:#91a2b4;
 --dc-c0:var(--gold);--dc-c1:#64b9fe;--dc-c2:#f58c84;--dc-c3:#70d8bd;--dc-c4:#cb9af6;
 color:var(--fg);line-height:1.55;font-size:15px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;word-break:keep-all}
html[data-theme="light"] .dc{--up:#077c60;--dn:#be4535;--old:#778897;--dc-c1:#1977bd;--dc-c2:#c54943;--dc-c3:#078872;--dc-c4:#9150b5}
.dc *{box-sizing:border-box;min-width:0}
.dc :is(button,select){color:var(--fg);background:var(--tint);border:1px solid var(--edge);border-radius:8px;font:inherit;font-size:14px;cursor:pointer;padding:6px 12px;line-height:1.45;height:auto;max-width:100%;white-space:normal;overflow-wrap:anywhere;box-shadow:none}
.dc select{max-width:min(100%,330px);font-weight:650;padding-right:26px;white-space:nowrap;text-overflow:ellipsis}
.dc button[aria-pressed=true]{color:var(--on-acc,#201e15);background:var(--acc,#f5c660);border-color:var(--acc,#f5c660);font-weight:800}
.dc :is(button,select):hover{border-color:var(--gold)}
.dc :is(button,select,summary):focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.dc :is(.dc-head,.dc-tools,.dc-lineup,.dc-filter,.dc-key,.dc-picks){display:flex;align-items:center;flex-wrap:wrap;gap:10px}
.dc .dc-head{padding:10px 2px 17px;justify-content:space-between}
.dc .dc-topline,.dc .dc-kicker{font-size:15px;color:var(--gold);font-weight:750}
.dc .dc-topline{color:var(--sub)}
.dc .dc-head h2{color:var(--ink);font-size:clamp(25px,2.5cqw,34px);margin:3px 0 0;line-height:1.28;letter-spacing:-.04em}
.dc .dc-sheet{background:var(--bgdc);border-radius:16px;border:1px solid var(--edge);padding:clamp(18px,1.65cqw,30px)}
.dc .dc-lineup{gap:10px 18px;justify-content:space-between;font-size:14px;color:var(--sub)}
.dc .dc-lineup strong{font-size:20px;letter-spacing:-.035em;line-height:1.3;color:var(--fg);font-weight:800}
.dc .dc-filter{gap:5px;margin-right:auto}
.dc .dc-filter button{border-radius:22px;padding:5px 13px}
.dc .dc-switch button{font-weight:700;padding:3px 0;border:none;border-bottom:1px dotted var(--sub);border-radius:0;background:none}
.dc .dc-plot{position:relative;padding-top:var(--pad);margin:22px 3px 0}
.dc .dc-vertical{border-left:1px dashed var(--sub);position:absolute;bottom:0;pointer-events:none;opacity:.6}
.dc .dc-hot{border-left:2px solid var(--gold);opacity:1;z-index:1}
.dc button.dc-pin{position:absolute;z-index:2;padding:4px 5px;font-size:14px!important;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;font-weight:700;background:var(--tint);border-color:var(--old);color:var(--fg)}
.dc .dc-pin[aria-pressed=true]{background:var(--acc,#f5c660);color:var(--on-acc,#171e24);border-color:var(--acc,#f5c660)}
.dc .dc-track{display:flex;height:clamp(132px,11cqw,195px);position:relative;isolation:isolate}
.dc .dc-track:before{content:"";position:absolute;left:0;right:0;top:50%;height:1px;background:var(--old)}
.dc .dc-band{position:absolute;inset-block:0;border-radius:8px;z-index:-1;background:color-mix(in srgb,var(--old) 18%,transparent)}
.dc .dc-post{background:color-mix(in srgb,var(--gold) 15%,transparent)}
.dc .dc-slot{flex:1;position:relative}
.dc .dc-slot:hover{background:color-mix(in srgb,var(--old) 17%,transparent)}
.dc .dc-slot i{position:absolute;left:50%;transform:translateX(-50%);width:min(60%,38px);background:var(--up);bottom:50%;border-radius:4px 4px 0 0}
.dc .dc-slot .dc-neg{background:var(--dn);top:50%;bottom:auto;border-radius:0 0 4px 4px}
.dc .dc-slot .dc-zero{background:var(--old);border-radius:4px;top:49%}
.dc .dc-slot .dc-miss{background:none;border:1.5px solid var(--old);height:9px!important;top:calc(50% - 4px);width:9px;border-radius:50%}
.dc .dc-quiet i{opacity:.43}
.dc .dc-dates{display:flex;justify-content:space-between;font-size:13px;margin-top:5px;color:var(--sub)}
.dc .dc-foot{margin-top:16px;border-top:1px solid var(--edge);padding-top:13px}
.dc .dc-key{gap:20px}
.dc .dc-key span:before{content:"";display:inline-block;width:10px;height:10px;background:var(--old);margin-right:7px;border-radius:2px}
.dc .dc-key span+span:before{background:var(--gold)}
.dc .dc-duo{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:16px;margin-top:16px}
.dc .dc-kicker{margin-top:21px}
.dc .dc-sentence{font-weight:800;font-size:clamp(19px,1.55cqw,25px);line-height:1.43;letter-spacing:-.025em;margin-top:5px;text-wrap:pretty}
.dc p,.dc .dc-notes{font-size:14px;color:var(--sub);margin:8px 0 0}
.dc .dc-none{padding:24px 0;text-align:center;font-size:16px}
.dc .dc-stat{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:6%;align-items:center;font-size:14px;padding:13px 0;border-top:1px solid var(--edge)}
.dc .dc-stat small,.dc .dc-fair small{display:block;color:var(--sub);font-size:13px!important;font-weight:500}
.dc .dc-stat b{font-size:16px;text-align:right}
.dc .dc-columns{border:none;color:var(--sub);margin-top:10px;padding-bottom:6px}
.dc .dc-columns b{font-size:14px}
.dc .dc-columns b:last-child{color:var(--gold)}
.dc .dc-gauge{display:flex;align-items:center;gap:10px;color:var(--old)}
.dc .dc-gauge i{background:var(--tint);border-radius:20px;flex:1;height:10px}
.dc .dc-gauge u{display:block;background:currentColor;height:100%;border-radius:inherit}
.dc .dc-gauge b{min-width:40px}
.dc .dc-gauge:not(.dc-plus,.dc-minus) b{color:var(--sub)}
.dc .dc-plus{color:var(--up)}
.dc .dc-minus{color:var(--dn)}
.dc .dc-fair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr));gap:9px;margin-top:11px}
.dc .dc-fair>div{background:var(--tint);border-radius:10px;padding:14px}
.dc .dc-fair span{color:var(--sub);font-size:14px}
.dc .dc-fair b{display:block;font-size:17px;margin:3px 0}
.dc .dc-picks{margin-top:14px;gap:7px}
.dc .dc-picks button{font-size:13px;padding:5px 9px;text-align:left}
.dc .dc-wait{--gold:var(--old);--up:var(--old);--dn:var(--old)}
.dc .dc-wait .dc-sentence{color:var(--sub)}
.dc .dc-wait .dc-pin[aria-pressed=true]{background:var(--old);border-color:var(--old)}
.dc .dc-race{position:relative;padding-right:6px;margin:28px 8px 16px 38px;--ht:clamp(180px,14cqw,245px)}
.dc .dc-race svg{display:block;width:100%;height:var(--ht);overflow:visible;--line:var(--edge);--muted:var(--old)}
.dc .dc-dots{position:absolute;right:6px;top:0;height:var(--ht)}
.dc .dc-dot{position:absolute;right:-5px;width:10px;height:10px;transform:translateY(-50%);border-radius:50%;box-shadow:0 0 0 2px var(--bgdc)}
.dc .dc-axis{position:absolute;right:calc(100% + 9px);top:-8px;height:calc(var(--ht) + 16px);white-space:nowrap;width:36px;display:flex;flex-direction:column;justify-content:space-between;font-size:13px;color:var(--sub);text-align:right}
.dc .dc-race .dc-dates{margin-top:10px}
.dc .dc-results{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:7px;margin-top:16px;--muted:var(--old)}
.dc .dc-results button{display:flex;align-items:center;gap:10px;text-align:left;padding:8px 10px}
.dc .dc-results i{flex:none;width:10px;height:10px;border-radius:50%}
.dc .dc-results b{margin-left:auto;flex:none;white-space:nowrap}
.dc .dc-results button[aria-pressed=true]{background:var(--tint);color:var(--fg);border-color:var(--gold)}
.dc .dc-notes{margin:15px 0 25px;padding:12px 16px;border-radius:12px;background:var(--bgdc)}
.dc .dc-notes summary{cursor:pointer;font-weight:700}
.dc .dc-notes div{padding-top:8px}
@container(max-width:350px){
 .dc .dc-results button{display:grid;grid-template-columns:10px minmax(0,1fr);gap:4px 7px}
 .dc .dc-results b{grid-column:2}
 .dc .dc-dates span:nth-child(even):not(:last-child){display:none}
 .dc .dc-sheet{padding:12px}
}
@container(max-width:1100px){.dc .dc-duo{grid-template-columns:100%}.dc .dc-race{--ht:225px}}
@container(max-width:550px){.dc .dc-stat{gap:4%}.dc .dc-gauge i{display:none}.dc .dc-gauge{justify-content:flex-end}.dc .dc-lineup{gap:8px}.dc .dc-filter button{padding:5px 8px}.dc .dc-fair{grid-template-columns:100%}}
`; document.head.appendChild(s);
  }
})(window.YG);
