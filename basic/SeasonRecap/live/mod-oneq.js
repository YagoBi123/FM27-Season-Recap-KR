/* One fixture, one saved question. Only the home card may choose it. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.oneq) return;
  const day = x => String(x || '').slice(0,10), clean = n => String(Y.cleanName(n || '') || '').trim();
  const last = n => Y.lastName(clean(n)), key = n => clean(n).normalize('NFC').toLowerCase();
  const E = Y.esc, jos = (n,a,b) => Y.jos ? Y.jos(n,a,b) : n + b;
  const count = n => n != null && n !== '' && Number.isInteger(+n) && +n >= 0 && +n < 1000 ? +n : null;
  const sum = (a,f) => a.reduce((n,x) => n + f(x),0);
  const friendly = x => x.friendly || (Y.isFriendlyComp ? Y.isFriendlyComp(x.comp) : /친선|friendly/i.test(x.comp));
  const league = (d,x) => x.league != null ? x.league : !!d.division && d.division === x.comp;
  const next = d => d._nxHeld ? null : (Y.nextAny ? Y.nextAny(d) : d.next?.[0]);
  function fixtureSeason(d,nx) {
    if (nx.season) return nx.season;
    if (!/^\d{4}(\/\d\d)?$/.test(d.season)) return d.season;
    if (!d.season.includes('/')) return nx.date.slice(0,4);
    const y = +nx.date.slice(0,4) - (nx.date.slice(5,7) < '07' ? 1 : 0);
    return y + '/' + String(y+1).slice(-2);
  }
  const score = x => x.gf > x.ga ? '승' : x.gf < x.ga ? '패' : '무';
  const KEY = d => Y.careerKey(d,'oneq');
  function matches(q,g) {
    if (!q || !g || day(g.date) !== q.date) return false;
    const h = typeof g.home === 'boolean' ? g.home : g.mineHome ?? q.home;
    // A match for the national side may have the same opponent and date.
    if (q.club && typeof g.home === 'string' && typeof h === 'boolean' &&
        key(h ? g.home : g.away) !== key(q.club)) return false;
    const opp = g.opp || (h ? g.away : g.home);
    return !!opp && key(q.opp) === key(opp) && (h == null || q.home == null || h === q.home)
      && (!g.comp || !q.comp || key(g.comp) === key(q.comp));
  }
  function same(p,x) {
    const a = p.pid || p.id, b = x.id ?? x.m?.id;
    return a && b ? String(a) === String(b) : !!p.name && key(p.name) === key(x.name || x.n);
  }
  let checklist;
  function unavailable(d) {
    if (checklist?.data !== d || checklist.date !== d.gameDate) {
      const names = new Set();
      const status = Y.sched?.amOf?.(d) || {};
      for (const n of Object.keys(status)) if (status[n]?.sus || status[n]?.ill) names.add(key(n));
      for (const t of d.training?.players || []) if (t?.injured) names.add(key(t.name));
      checklist = {data:d,date:d.gameDate,names};
    }
    return checklist.names;
  }
  function available(d,p) {
    if (!p || !p.name || p.injured || p.banned || p.suspended || p.sold || p.gone || p.loanedOut || unavailable(d).has(key(p.name))) return false;
    if ((d.injuries || []).some(x => x && key(x.player || x.name) === key(p.name))) return false;
    return !(d.market?.departures || []).some(x => x && !x.pending && x.date && day(x.date) <= day(d.gameDate)
      && same(p,{id:x.id,name:x.player || x.name}) && !(d.market.arrivals || []).some(t =>
        t && day(t.date) >= day(x.date) && day(t.date) <= day(d.gameDate) && same(p,{id:t.id,name:t.player})));
  }
  function roster(d,p) {
    const found = (d.squad || []).filter(x => x && same(p,x));
    return found.length === 1 && available(d,found[0]) ? found[0] : null;
  }
  // Index the season ledger once. Multi-match deltas never identify an appearance.
  function ledger(games) {
    const by = new Map();
    for (const g of games || []) if (g?.date && !g.multi && g.ps?.length && !by.has(day(g.date))) by.set(day(g.date),g);
    return by;
  }
  function lines(x,by) {
    const g = by.get(x.date);
    return g && (!g.opp || key(g.opp) === key(x.opp)) && (g.gf == null || +g.gf === +x.gf) && (g.ga == null || +g.ga === +x.ga) ? g : null;
  }
  const lite = x => ({date:x.date,opp:x.opp,home:x.home,id:x.id,gf:x.gf,ga:x.ga});
  function appearance(x,p,by,rival) {
    const report = rival ? x.rivals : x.men;
    const complete = report?.length >= 11 && report.some(m => same(p,m) && count((m.m || m).goals) != null);
    const log = !rival && !complete && lines(x,by), list = log ? log.ps : report;
    if (!list?.length) return null;
    const hit = list.filter(m => same(p,m));
    if (!hit.length) {
      if (log && report?.some(m => same(p,m))) return appearance(x,p,new Map(),false);
      if (list.some(m => key(m.name || m.n) === key(p.name))) return null;
      return log || list.length >= 11 || !rival && list.every(m => m.m?.rating > 0 && m.m?.goals != null) ? 'absent' : null;
    }
    if (hit.length !== 1) return null;
    const m = hit[0], raw = m.m || m;
    if (!log && !(m.min > 0 || raw.on != null || +raw.rating > 0 || (!m.sub && m.min == null))) return 'absent';
    const n = count(log ? m.g : raw.goals);
    if (n != null) return n <= (rival ? x.ga : x.gf) ? n : null;
    const ev = scorers(x,!rival);
    return ev && ev.filter(e => key(e.who) === key(p.name)).length;
  }
  function scorers(x,us) {
    const n = us ? x.gf : x.ga;
    if (!n) return [];
    const ev = x.ev?.filter(e => e.us === us);
    return ev?.length === n && ev.every(e => !e.og && clean(e.who)) ? ev : null;
  }
  function fact(x,p,by) {
    const g = appearance(x,p,by,false);
    return {...lite(x),g:typeof g === 'number' ? g : 0,st:g == null ? 'unknown' : g === 'absent' ? g : g ? 'goal' : 'blank'};
  }
  function facts(d,p,rows,games) {
    const by = ledger(games);
    return rows.filter(x => x && !friendly(x) && league(d,x) && (!x.season || x.season === d.season))
      .map(x => fact(x,p,by)).sort((a,b) => a.date.localeCompare(b.date));
  }
  function streak(F,upto) {
    const out = [];
    for (let i = F.length - 1; i >= 0; --i) {
      const f = F[i]; if (upto && f.date > upto || f.st === 'absent') continue;
      if (f.st !== 'goal') break;
      out.unshift(f);
    }
    return out;
  }
  function late(x) {
    if (x.ga === 0) return [];
    const ev = x.ev?.filter(e => !e.us);
    return ev?.length === x.ga && ev.every(e => count(e.t) > 0) ? ev.filter(e => e.t >= 75).map(e => +e.t) : null;
  }
  function split(q) { return q.kind === 'share' || q.kind === 'shots'; }
  const identity = p => ({name:clean(p.name),pid:String(p.id ?? '')});
  const average = a => +(sum(a,x => x.shots)/a.length).toFixed(1);
  function decisions(d,nx,rows,by,add) {
    if (!Y.mods.decide || !league(d,nx) && !nx.comp || rows.length < 6) return;
    const cup = league(d,nx) ? '' : nx.comp;
    const model = Y.mods.decide.read(d,d.season,cup);
    if (cup && model.cup !== cup) return;
    for (const e of model.events || []) {
      if (!['in','form'].includes(e.kind) || e.after.length > 10 || e.confirmed > day(d.gameDate)) continue;
      const n = Math.min(8,e.before.length,e.after.length); if (n < 3) continue;
      const a = e.before.slice(-n), b = e.after.slice(0,n), all = a.concat(b);
      if (all.some(x => x.date >= day(nx.date))) continue;
      const base = {n,decision:e.id};
      if (e.kind === 'form') {
        if (!e.to || b.at(-1).shape && b.at(-1).shape !== e.to || e.after.at(-1).shape && e.after.at(-1).shape !== e.to) continue;
        const ev = all.map(x => ({...lite(x),shots:count(x.st?.TotalShots)}));
        if (ev.some(x => x.shots == null)) continue;
        const before = average(ev.slice(0,n)), after = average(ev.slice(n));
        add(54 + n + Math.min(12,Math.abs(after-before)*2),{...base,kind:'shots',form:e.to,before,after,ev});
      } else {
        const p = roster(d,{name:e.name,pid:/^i/.test(e.pid) ? e.pid.slice(1) : ''});
        if (!p) continue;
        const players = [new Set(),new Set()], ev = [];
        for (const x of all) {
          const side = ev.length < n ? 0 : 1, goals = scorers(x,true), log = lines(x,by);
          const men = log ? log.ps : (x.men || []).map(m => ({n:m.n,id:m.m?.id,g:m.m?.goals}));
          let g = 0;
          if (men.length && men.every(m => !m.g || m.n && count(m.g) != null) && sum(men,m => +m.g || 0) === x.gf) {
            for (const m of men) if (+m.g) { players[side].add(key(m.n)); if (same(p,m)) g += +m.g; }
          } else if (goals) {
            for (const t of goals) { players[side].add(key(t.who)); if (key(t.who) === key(p.name)) g++; }
          } else break;
          ev.push({...lite(x),g});
        }
        if (ev.length !== 2*n || ev.slice(0,n).some(x => x.g)) continue;
        const ours = sum(b,x => x.gf), mine = sum(ev,x => x.g);
        if (mine < 3 || mine*2 < ours || players[0].size < 2) continue;
        add(60 + n + 16*mine/ours + Math.min(6,players[0].size),{...base,...identity(p),kind:'share',ev,people:players.map(s => s.size)});
      }
    }
  }
  function pick(d,rows=[],games=[],log=[]) {
    const nx = next(d), gd = day(d.gameDate);
    if (!nx?.date || !nx.opp || d.season && fixtureSeason(d,nx) !== d.season || nx.res || friendly(nx) || day(nx.date) < gd) return null;
    const date = day(nx.date), real = rows.filter(x => x?.date && x.date < date && (!gd || x.date <= gd) && x.gf != null && x.ga != null && !friendly(x));
    if (!real.length || rows.some(x => matches({...nx,date},x) && x.gf != null)) return null;
    const by = ledger(games), recent = real.slice(-4), recentLog = log.filter(a => recent.some(x => matches(a,x)));
    const season = real.filter(x => !x.season || x.season === d.season), lg = season.filter(x => league(d,x));
    let best = null, top = 0;
    function add(points,q) {
      if (points < 60) return;
      points -= 5*recentLog.filter(a => a.kind === q.kind).length;   // a fresh kind goes first, a repeat is still better than none
      if (best && points <= top) return;
      if (recent.length >= 2 && recent.slice(-2).every(x => recentLog.some(a => a.kind === q.kind && matches(a,x)))) return;
      if (q.name && recentLog.filter(a => a.name && (q.kind === 'mark') === (a.kind === 'mark') && same(q,{id:a.pid,name:a.name})).length >= 2) return;
      best = {...q,date,opp:nx.opp,home:nx.home,comp:nx.comp || '',season:d.season,club:d.club,at:gd};
      top = points;
    }
    const vs = real.filter(x => key(x.opp) === key(nx.opp));
    const previous = vs.at(-1);
    if (previous) {
      const away = vs.filter(x => x.home === false);
      const never = a => a.length >= 3 && a.every(x => x.gf <= x.ga && !x.shootout);
      const series = never(vs) ? vs : nx.home === false && never(away) ? away : null;
      if (series) add(64 + Math.min(series.length,8)*2,{kind:'first',away:series !== vs,n:series.length,ev:series.slice(-8).map(lite)});
      const seen = new Set();
      for (const e of scorers(previous,false) || []) {
        const name = clean(e.who); if (seen.has(name)) continue; seen.add(name);
        const hit = (previous.rivals || []).filter(m => key(m.n || m.name) === key(name));
        if (hit.length > 1 || previous.rivals?.length && !hit.length) continue;
        const pid = String(hit[0]?.m?.id ?? hit[0]?.id ?? '');
        const g = previous.ev.filter(t => !t.us && !t.og && key(t.who) === key(name)).length;
        // Rest a single-goal rematch if another scorer was just featured.
        if (g === 1 && recentLog.some(a => a.kind === 'mark' && recent.slice(-2).some(r => matches(a,r)))) continue;
        add(58 + Math.min(3,g)*5 + (pid ? 4 : 0),{kind:'mark',pid,name,n:g,ev:[{...lite(previous),g}]});
      }
    }
    const run = season.slice(-6), times = run.map(late);
    if (run.length >= 4 && times.every(Boolean)) {
      const n = sum(times,t => t.length), bad = times.filter(t => t.length).length;
      if (bad >= 2 && times.slice(-4).some(t => t.length)) add(59 + bad*2 + Math.min(5,n),{kind:'late',n,ev:run.map((x,i) => ({...lite(x),g:times[i].length,mins:times[i]}))});
    }
    if (league(d,nx) && lg.length >= 3) {
      for (const p of d.squad || []) {
        if (!(p?.goals >= 3) || !available(d,p)) continue;
        const ev = [];
        for (let i=lg.length-1; i>=0; i--) {
          const f = fact(lg[i],p,by); if (f.st === 'absent') continue;
          if (!f.g) break;
          ev.unshift(f);
        }
        if (ev.length >= 3) add(58 + Math.min(7,ev.length)*4,{kind:'streak',...identity(p),n:ev.length,ev:ev.slice(-8)});
      }
    }
    const leader = (d.squad || []).reduce((p,x) => +x?.goals > (+p?.goals || 0) ? x : p,null);
    if (leader?.goals >= 3 && available(d,leader) && Y.mods.tale?.chases) {
      const rec = Y.mods.tale.chases(d,leader).find(c => c.kind === 'p' && c.id === 'sgoals' && key(c.by) === key(leader.name));
      if (rec && count(rec.rec) && +rec.now === +leader.goals && [1,2].includes(rec.rec-rec.now)) {
        const F = season.map(x => fact(x,leader,by));
        if (sum(F,f => f.g) === +rec.now && !F.some(f => f.st === 'unknown')) {
          add(92 - (rec.rec-rec.now)*4,{kind:'best',...identity(leader),n:+rec.now,target:+rec.rec,ev:F.filter(f => f.st !== 'absent').slice(-8)});
        }
      }
    }
    decisions(d,nx,real,by,add);
    return best;
  }

  // Keep the original facts intact on every correction.
  function original(q) {
    const {st,today,order,was,fix,shown,opened,change,g,shootout,...rest} = q;
    return {...rest,n:was ?? q.n};
  }
  function answer(d,q,rows=[],games=[],by=ledger(games)) {
    const gd = day(d.gameDate), x = rows.find(t => matches(q,t) && t.gf != null && t.ga != null);
    const a = {...original(q),was:q.was ?? q.n,change:0};
    const missing = () => gd > q.date ? {...a,st:'missing'} : null;
    if (!x) {
      if (matches(q,next(d))) return null;
      if (matches(q,d.recent?.[0]) || d.lastMatch?.done && day(d.lastMatch.date) === q.date) return missing();
      if (gd === q.date && day(next(d)?.date) > gd && key(next(d)?.opp) !== key(q.opp)) return null;
      if ((d.next || []).some(t => t && day(t.date) > q.date && key(t.opp) === key(q.opp)
        && (q.home == null || t.home == null || q.home === t.home) && (!t.comp || !q.comp || t.comp === q.comp))
        || gd < q.date && next(d)) return {...a,st:'moved'};
      return missing();
    }
    const today = lite(x);
    if (a.name) {
      const n = appearance(x,a,by,a.kind === 'mark');
      if (n === 'absent') return {...a,today,st:'absent'};
      if (n == null) return missing();
      today.g = a.g = n;
    }
    switch (a.kind) {
      case 'streak':
        a.st = a.g ? 'on' : 'end'; if (a.g) a.n++;
        a.change = a.g ? 1 : a.was; break;
      case 'best':
        a.st = a.n+a.g > a.target ? 'over' : a.n+a.g === a.target ? 'equal' : 'below';
        a.change = a.g*2; break;
      case 'mark':
        a.st = a.g ? 'again' : 'held'; a.change = Math.abs(a.n-a.g); break;
      case 'first':
        if (x.shootout) a.shootout = true;
        a.st = x.gf > x.ga ? 'win' : x.gf < x.ga ? 'loss' : 'draw';
        a.change = a.st === 'win' ? a.n : 0; break;
      case 'late': {
        const t = late(x); if (!t) return missing();
        today.mins = t; a.g = today.g = t.length; a.st = t.length ? 'conceded' : 'safe';
        a.change = t.length ? 0 : a.n; break;
      }
      case 'shots': {
        const s = count(x.st?.TotalShots); if (s == null) return missing();
        today.shots = s; a.st = 'shots'; a.change = +Math.abs(a.after-a.before).toFixed(1); break;
      }
      case 'share': {
        const goals = scorers(x,true);
        if (!goals || goals.filter(t => key(t.who) === key(a.name)).length !== a.g) return missing();
        a.order = goals.map(t => last(t.who));
        a.st = !x.gf ? 'none' : x.gf === a.g ? 'alone' : 'shared';
        a.change = Math.abs(a.people[1]-a.people[0]); break;
      }
      default: return null;
    }
    return {...a,today};
  }

  // Evidence tuples store the date and counts. Report IDs are resolved only for links.
  const encoder = typeof TextEncoder !== 'undefined' && new TextEncoder();
  const bytes = s => encoder ? encoder.encode(JSON.stringify(s)).length : encodeURIComponent(JSON.stringify(s)).replace(/%../g,'x').length;
  function pack(q) {
    if (!q) return null;
    const tuple = x => [+x.date.replace(/-/g,''),x.home == null ? 2 : +x.home,x.gf,x.ga,x.shots ?? x.g ?? 0,...(x.mins || [])];
    const out = {...q,ev:q.ev.map(tuple),today:q.today && tuple(q.today),teams:q.ev.map(x => x.opp)};
    if (bytes(out) >= 1024) {
      delete out.teams;
      // Keep every count and the scoring order even for unusually long names.
      if (bytes(out) >= 1024 && out.order) out.order = out.order.map(n => Array.from(n).slice(0,12).join(''));
      if (bytes(out) >= 1024 && out.decision && out.st) delete out.decision;
      if (bytes(out) >= 1024) {
        out.ev = out.ev.map(t => t.map(x => x.toString(36)).join('.')).join(',');
        if (out.order && bytes(out) >= 1024) out.order = out.order.map(n => Array.from(n).slice(0,5).join(''));
      }
    }
    return out;
  }
  function unpack(q) {
    if (!q) return null;
    const read = (t,opp) => {
      const [ymd,h,gf,ga,v,...mins] = t, date = String(ymd).replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3');
      return {date,opp,home:h === 2 ? undefined : !!h,gf,ga,...(q.kind === 'shots' ? {shots:v} : {g:v}),...(q.kind === 'late' ? {mins} : {})};
    };
    const {teams,...rest} = q;
    const ev = typeof q.ev === 'string' ? q.ev.split(',').map(t => t.split('.').map(x => parseInt(x,36))) : q.ev;
    return {...rest,ev:ev.map((t,i) => read(t,teams?.[i])),today:q.today && read(q.today,q.opp)};
  }
  function migrate(d,v) {
    function old(p) {
      if (!p?.date || !p.opp || !p.name) return null;
      const yr = +p.date.slice(0,4) - (p.date.slice(5,7) < '07' ? 1 : 0);
      const season = String(d.season).includes('/') ? yr + '/' + String(yr+1).slice(-2) : p.date.slice(0,4);
      // Do not relabel an older notebook just because its first read is at a new club.
      const club = p.club || v.club || (d.clubJoined && p.date <= day(d.clubJoined) ? '' : d.club);
      const q = {kind:'streak',date:p.date,opp:p.opp,home:p.home,season,club,pid:p.pid,name:p.name,n:p.n,ev:(p.qev || p.ev || []).slice(-8)};
      if (!p.st) return q;
      const today = p.gf == null ? undefined : {date:p.date,opp:p.opp,home:p.home,id:p.id,gf:p.gf,ga:p.ga,g:p.g || 0};
      return {...q,st:p.st,was:p.was ?? (p.st === 'on' ? p.n-1 : p.n),g:p.g,fix:p.fix,shown:p.shown,opened:p.opened,change:0,today};
    }
    const a = old(v.a), log = (v.log || []).map(old).filter(Boolean);
    if (a && a.st !== 'moved') {
      const i = log.findIndex(x => x.club === a.club && matches(a,x)); if (i >= 0) a.opened ||= log.splice(i,1)[0].opened;
      log.unshift(a);
    }
    return {q:old(v.q),a,log,migrated:true};
  }
  // Keep filing late evidence to its own season. Only the current club and
  // season may occupy the home card or block a new question.
  const here = (d,q) => q?.club === d.club && q?.season === d.season;
  const latest = (d,log) => log.find(a => here(d,a)) || null;
  const idle = d => !d?.club || d.noClub || Y.state?.noClub;
  function safeRead(q) {
    try { return unpack(q); } catch (err) { Y.diag?.('oneq',err); return null; }
  }
  function load(d) {
    const v = Y.loadJson(KEY(d),null);
    if (!v) return {log:[]};
    if (v.v !== 2) return migrate(d,v);
    // Show good entries but never overwrite a partially unreadable notebook.
    const rows = Array.isArray(v.log) ? v.log : [];
    const q = safeRead(v.q), log = rows.map(safeRead).filter(Boolean);
    const blocked = rows !== v.log || log.length !== rows.length || (!!v.q && !q);
    return {gd:v.gd,q,log,a:latest(d,log),blocked};
  }
  function save(d,s) {
    return !s.blocked && Y.saveJson(KEY(d),{v:2,gd:s.gd,q:pack(s.q),log:s.log.map(pack)}) !== false;
  }
  // The existing reload hook also knows about an unplayed same-day fixture.
  function rewind(d,late,gd) {
    const s = load(d);
    if (s.gd && s.gd < gd && !s.log.some(a => late(a.date)) && !s.q) return;
    if (s.q && late(s.q.date)) s.q = null;
    s.log = s.log.filter(a => !late(a.date));
    for (const a of s.log) if (a.shown && late(a.shown)) delete a.shown;
    s.gd = gd;
    save(d,s);
  }
  function attach(q,rows) {
    if (!q) return q;
    for (const f of q.ev.concat(q.today || [])) {
      const x = rows.find(x => x.date === f.date && (!f.opp || key(x.opp) === key(f.opp)) && x.home === f.home);
      if (x) { f.opp = x.opp; f.id = x.id; }
    }
    return q;
  }
  function step(d,s,rows=[],games=[],choose=true) {
    const gd = day(d.gameDate), nx = next(d), by = ledger(games);
    if (!gd || d._rvArchived || d.archive) return false;
    let dirty = !!s.migrated; delete s.migrated;
    s.log ||= [];
    const rewind = !!(s.gd && gd < s.gd);
    if (rewind || s.log.some(a => a.date > gd)) {
      s.log = s.log.filter(a => a.date <= gd && !(a.date === gd && matches(a,nx) && !rows.some(x => matches(a,x))));
      s.a = latest(d,s.log);
      if (s.a?.shown > gd) delete s.a.shown;
      if (s.q?.date > gd || s.q?.at > gd) s.q = null;
      dirty = true;
    }
    if (s.q && (s.q.club !== d.club || s.q.season !== d.season && gd <= s.q.date && !rows.some(x => matches(s.q,x)))) { s.q = null; dirty = true; }
    if (s.a && !here(d,s.a)) s.a = latest(d,s.log);
    // Recheck saved answers against their own rows, including late and same-score reports.
    const index = new Map(rows.map(r => [r.date,r]));
    for (let i=0; i<s.log.length; i++) {
      const prev = s.log[i], row = index.get(prev.date);
      if (prev.club !== d.club || !row || !matches(prev,row) || prev.season !== d.season && i !== 0) continue;
      const a = answer(d,prev,[row],games,by);
      if (!a || a.st === 'moved' || prev.st !== 'missing' && a.st === 'missing' && prev.today?.gf === row.gf && prev.today?.ga === row.ga && !lines(row,by)?.replay) continue;
      if (a.st === prev.st && a.shootout === prev.shootout && a.g === prev.g && a.today?.gf === prev.today?.gf && a.today?.ga === prev.today?.ga
        && a.today?.shots === prev.today?.shots && String(a.order) === String(prev.order) && String(a.today?.mins) === String(prev.today?.mins)) continue;
      a.fix = prev.st !== 'missing' || prev.fix; a.opened = prev.opened; a.shown = prev.shown;
      if (prev === s.a) s.a = a;
      s.log[i] = a; dirty = true;
    }
    if (s.q) {
      const q = s.q, a = answer(d,q,rows,games,by);
      if (a) {
        s.q = null; dirty = true;
        if (a.st !== 'moved') {
          if (here(d,a)) s.a = a;
          s.log = [a,...s.log.filter(t => t.club !== d.club || !matches(q,t))];
        }
      } else if (choose && gd <= q.date && !index.has(q.date) &&
        (nx && !matches(q,nx) && (gd < q.date || day(nx.date) === gd) || matches(q,nx) && q.name && q.kind !== 'mark' && d.squad?.length && !roster(d,q))) {
        s.q = null; dirty = true;
      }
    }
    if (choose && !s.q && nx && (!s.a || s.a.shown && gd > s.a.shown || gd === day(nx.date) && gd > s.a.date)) {
      const q = pick(d,rows,games,s.log.filter(a => a.club === d.club));
      if (q && !s.log.some(a => a.club === d.club && matches(a,q))) { s.q = q; dirty = true; }
    }
    if (!nx && s.a?.shown && gd > s.a.shown && rows.some(x => x.date > s.a.date && x.gf != null)) s.a = null;
    if (s.q && s.gd !== gd && gd === s.q.date) dirty = true;
    s.gd = gd;
    return dirty;
  }
  let memo, perfStamp;
  function changed(k,v) {
    // The home view can stay mounted behind the book. Drop its hint on a visit or a same-day collision.
    if (k === 'yagobi.way9' && (v ? v.ask || v.only && v.only !== 'ask' : !Y.way9?.('ask','check'))) {
      memo = null;
      document.querySelector('#view-now [data-way9="ask"]')?.remove();
    }
    if (!k || k.startsWith('yagobi.availmail.')) { checklist = null; memo = null; }
    if (k?.startsWith('yagobi.perf.') && v?.games) {
      const g = v.games[0], stamp = JSON.stringify([k,v.games.length,g?.date,g?.gf,g?.ga,g?.replay,g?.multi,g?.ps?.map(p => [p.id,p.n,p.g])]);
      if (stamp === perfStamp) return;
      perfStamp = stamp;
    }
    if (!Y.mods.decide && /^yagobi\.(matches|matchlog)\./.test(k)) Y.mods.recq?.invalidate?.();
    if (!k || /^yagobi\.(oneq|matches|matchlog|perf|signings|tactic|legend)\./.test(k)) { memo = null; filing = null; }
  }
  window.addEventListener?.('storage',e => changed(e.key));
  // Read the lock without touching any match data, even in another window.
  function current(d) {
    if (idle(d)) return null;
    const v = Y.loadJson(KEY(d),null);
    if (!v?.q || v.gd > day(d.gameDate) && d.gameDate) return null;
    const q = v.v === 2 ? safeRead(v.q) : migrate(d,v).q;
    return here(d,q) ? q : null;
  }
  function history(d,season=d.season) {
    const gd = day(d.gameDate);
    return load(d).log.filter(a => a.club === d.club && a.season === season && (!gd || a.date <= gd)
      && a.st !== 'missing' && a.st !== 'moved').reverse();
  }
  // The match may be filed while both result surfaces are disabled.
  let filing;
  function filed(d) {
    const m = d.recent?.[0];
    if (!m?.date || m.gf == null || d.archive || d._rvArchived || !Y.mods.recq || Y.matchOn?.()) return;
    const sig = [KEY(d),d.club,day(d.gameDate),m.date,m.opp,m.gf,m.ga].join('|');
    if (filing === sig) return;
    filing = sig;
    const v = Y.loadJson(KEY(d),null);
    if (v && (matches(v.q,m) || matches(v.log?.[0],m))) result(d,m,true);
  }
  function result(d,m,background=false) {
    if (idle(d) || !m?.date || m.fast || day(m.date) > day(d.gameDate)) return null;
    const s = load(d), find = () => s.log.find(a => here(d,a) && matches(a,m));
    if (!matches(s.q,m) && !find()) return null;
    if (!Y.mods.recq || d.archive || d._rvArchived) return find() || null;
    const rows = Y.mods.recq.rows(d);
    let dirty = step(d,s,rows,Y.perfAll(d)?.games || [],false);
    const a = find();
    if (a && !a.shown && !background) { a.shown = day(d.gameDate); dirty = true; }
    if (dirty && !save(d,s)) filing = null;
    return attach(find(),rows) || null;
  }
  function offerYear() {
    return Y.state?.mode === 'live' && Y.state.view === 'now' && !Y.state.rvShot && !!Y.reviewOpen && !!Y.way9?.('ask');
  }
  function card(d) {
    if (idle(d) || !Y.mods.recq || d._rvArchived || d.archive || Y.matchOn?.()) return '';
    const nx = next(d), gd = day(d.gameDate), m = d.lastMatch;
    const sig = JSON.stringify([KEY(d),d.club,d.season,gd,nx?.date,nx?.opp,nx?.home,nx?.comp,nx?.league,d._nxHeld,
      m?.date,m?.hs,m?.as,m?.done,d.injuries?.map(x => x?.player || x?.name),d.market?.departures?.map(t => [t?.date,t?.id,t?.player]),
      d.training?.players?.filter(t => t?.injured).map(t => t.name),!!Y.sched?.amOf,
      d.squad?.map(p => [p?.id,p?.name,p?.goals,!!(p?.injured || p?.suspended || p?.banned || p?.sold || p?.gone || p?.loanedOut)])]);
    if (memo?.sig === sig && (!memo.year || memo.hint === offerYear())) return memo.html;
    checklist = null;
    const s = load(d), rows = Y.mods.recq.rows(d);
    let dirty = step(d,s,rows,Y.perfAll(d)?.games || []);
    if (!s.q && s.a && !s.a.shown) { s.a.shown = gd; dirty = true; }
    if (dirty && !save(d,s)) return '';
    const q = attach(here(d,s.q) ? s.q : s.a,rows);
    // Only a filed answer that will appear on this season's page can claim the daily hint.
    const year = q?.st && q.st !== 'missing' && q.st !== 'moved' && q.club === d.club &&
      d.season && q.season === d.season && /^\d{4}-\d{2}-\d{2}$/.test(q.date) && q.date <= gd && s.log.includes(q);
    const hint = !!year && offerYear();
    const html = q ? box(q,!!q.st,hint) : '';
    memo = {sig,html,year,hint};
    return html;
  }

  function question(q) {
    const p = last(q.name), n = q.was ?? q.n;
    switch (q.kind) {
      case 'share': return '오늘은 ' + p + ' 말고 누가 넣을까?';
      case 'shots': return (/[178]$/.test(q.form) ? q.form+'로' : jos(q.form,'으로','로')) + ' 바꾸고 슈팅이 늘었을까?';
      case 'streak': return p + ', 리그 ' + (n+1) + '경기 연속 골이 나올까?';
      case 'late': return '오늘은 75분부터 끝까지 버틸까?';
      case 'best': return jos(p,'이','가') + ' 오늘 시즌 최다 골 기록과 나란히 설까?';
      case 'first': return clean(q.opp) + (q.away ? ' 원정' : ' 상대') + ', 오늘은 처음 이길까?';
      case 'mark': return '지난번에 골을 넣은 ' + jos(p,'을','를') + ' 이번엔 막을까?';
      default: return '';
    }
  }
  function reason(q) {
    const p = last(q.name), n = q.was ?? q.n, ev = q.ev;
    switch (q.kind) {
      case 'share': {
        const ours = sum(ev.slice(n),x => x.gf), mine = sum(ev.slice(n),x => x.g);
        return jos(p,'이','가') + ' 온 뒤 ' + n + '경기에서 우리 ' + ours + '골 중 ' + mine + '골을 넣었어요. 오기 전에는 ' + q.people[0] + '명이 골을 나눠 넣었어요.';
      }
      case 'shots': return '바꾸기 전 ' + n + '경기에서 슈팅은 경기당 ' + q.before + '개, 바꾼 뒤 ' + n + '경기에서는 ' + q.after + '개였어요.';
      case 'streak': return '최근 출전한 리그 ' + n + '경기에서 모두 골을 넣었어요.';
      case 'late': return '최근 ' + ev.length + '경기에서 내준 ' + sum(ev,x => x.ga) + '골 중 ' + n + '골이 75분 이후에 나왔어요.';
      case 'best': return '이번 시즌 ' + n + '골이에요. ' + (q.target-n) + '골을 더 넣으면 야고비에 남은 구단 한 시즌 최다 ' + q.target + '골과 같아져요.';
      case 'first': return '기록에 남은 ' + (q.away ? '원정 ' : '') + '맞대결 ' + n + '경기에서 아직 이기지 못했어요.';
      case 'mark': return '지난 ' + clean(q.opp) + '전에서 ' + p + '에게 ' + n + '골을 내줬어요.';
      default: return '';
    }
  }
  // Who scored, in the order of their first goals.
  function told(order) {
    const men = new Map(); order.forEach(n => men.set(n,(men.get(n) || 0)+1));
    const L = [...men], first = L[0][0];
    if (L.length === 1) return jos(first,'이','가') + (L[0][1] > 1 ? ' 혼자 ' + L[0][1] + '골을' : '') + ' 넣었어요.';
    if (order.length === 2) return jos(first,'이','가') + ' 먼저, ' + jos(L[1][0],'이','가') + ' 한 골 더 넣었어요.';
    return L.map(([n,c]) => n + ' ' + c + '골').join(', ') + '. 첫 골은 ' + jos(first,'이에요','예요') + '.';
  }
  function reply(a) {
    const p = last(a.name), t = a.today;
    if (a.st === 'absent' && a.kind === 'streak') return '미출전 · 연속 골 기록은 그대로 ' + a.was + '경기예요.';
    if (a.st === 'absent') return '미출전 · ' + jos(p,'은','는') + ' 이번 경기에 뛰지 않았어요.';
    if (a.st === 'missing') return '확인 불가 · 경기 기록이 부족해요.';
    if (a.st === 'moved') return '경기가 미뤄졌어요.';
    switch (a.kind) {
      case 'share': return a.st === 'none' ? '오늘은 골이 없었어요.' : a.st === 'alone' ? '오늘도 ' + p + '만 넣었어요. 모두 ' + a.g + '골이에요.' :
        told(a.order);
      case 'shots': return '오늘 슈팅은 ' + t.shots + '개예요. 바꾸기 전에는 경기당 ' + a.before + '개였어요.';
      case 'streak': return a.g ? clean(a.opp) + '전 ' + a.g + '골 · ' + a.n + '경기 연속 득점이에요.' :
        '무득점 · ' + a.was + '경기에서 마감했어요.';
      case 'late': return a.g ? t.mins.map(n => n + '분').join(', ') + '에 골을 내줬어요.' : '75분부터 끝까지 한 골도 내주지 않았어요.';
      case 'first': return (a.shootout ? '승부차기 전 ' : '') + t.gf + ' 대 ' + t.ga + ', ' + ({win:'처음 이겼어요.',loss:'졌어요.',draw:'비겼어요.'})[a.st];
      case 'best': return '시즌 ' + (a.n+a.g) + '골, ' + ({equal:'기록과 같아졌어요.',over:'기록을 넘었어요.',below:a.g ? '기록까지 한 골 남았어요.' : '기록은 그대로예요.'})[a.st];
      case 'mark': return a.g ? jos(p,'이','가') + ' 또 ' + a.g + '골을 넣었어요.' : p + '에게 골을 내주지 않았어요.';
      default: return '';
    }
  }
  function groups(q) {
    const title = q.kind === 'share' ? ['오기 전','온 뒤'] : ['바꾸기 전','바꾼 뒤'];
    const n = q.was ?? q.n;
    if (split(q)) return title.map((s,i) => {
      const ev = q.ev.slice(i*n,(i+1)*n);
      return {ev,title:s+' '+ev.length+'경기',sub:q.kind === 'shots' ? '경기당 '+average(ev)+'개' : sum(ev,x => x.gf)+'골, 넣은 선수 '+q.people[i]+'명'};
    });
    return [{ev:q.ev,title:({first:'지난 맞대결',mark:'지난 맞대결',late:'최근 실점',best:'최근 출전',streak:'최근 리그 출전'})[q.kind]+' '+q.ev.length+'경기'}];
  }
  function label(q,x) {
    if (x === q.today && q.st === 'absent') return '미출전';
    if (q.kind === 'first') return score(x);
    if (q.kind === 'shots') return '슈팅 ' + x.shots + '개';
    if (q.kind === 'late') return x.mins?.length ? x.mins.map(t => t+'분').join(', ')+' 실점' : '75분 이후 무실점';
    return last(q.name) + ' ' + (x.g || 0) + '골';
  }
  function graph(q,part) {
    css();
    let sections = groups(q);
    if (part === 'after' && !split(q)) sections = [{ev:q.today ? [q.today] : [],title:'이번 경기'}];
    else if (part) sections = [sections[part === 'before' ? 0 : sections.length-1]];
    const dots = !['first','shots'].includes(q.kind), all = q.ev.concat(q.today || []);
    const total = t => q.kind === 'late' || q.kind === 'mark' ? t.ga : t.gf;
    const max = Math.max(1,...all.map(t => q.kind === 'shots' ? t.shots : total(t)));
    const dot = Math.max(5,Math.min(23,Math.floor(100/max)));
    const protagonist = q.kind === 'late' ? '75분 이후' : last(q.name);
    const legend = dots ? '<span><i></i>'+ E(protagonist) +'</span><span><i></i>' + (q.kind === 'late' ? '75분 전' : '다른 선수') + '</span>' : '';
    const cells = ev => ev.map(t => {
      let value = '';
      if (q.kind === 'first') value = score(t);
      else if (q.kind === 'shots') value = '<b>'+ E(t.shots) +'</b><i style="height:'+ Math.round(48*t.shots/max) +'px"></i>';
      else for (let i=0; i<Math.min(100,total(t)); i++) value += '<i'+ (i<t.g ? ' class="oq-gold"' : '') +'></i>';
      const hint = E([t.date,clean(t.opp),label(q,t)].join(' '));
      return '<span role="img" aria-label="'+hint+'" title="'+hint+'">'+(value || '<em></em>')+'</span>';
    }).join('');
    return '<div class="oq-graph'+ (part === 'after' ? ' oq-after' : '') +'" style="grid-template-columns:repeat('+sections.length+',minmax(0,1fr));--oq-dot:'+dot+'px">' + sections.map(s =>
      '<div class="oq-bank">'+ (part ? '' : '<b>'+E(s.title)+'</b>') + (s.sub && !part ? '<small>'+E(s.sub)+'</small>' : '') +
      '<div class="oq-cells'+(dots ? ' oq-dots' : q.kind === 'shots' ? ' oq-bars' : '')+'">'+cells(s.ev)+'</div></div>').join('') +
      '<div class="oq-key">'+legend+'<span>한 칸이 한 경기'+(dots ? ', 동그라미 하나가 한 골' : '')+'</span></div></div>';
  }
  // The scorers of one match, our man first; null when the report has no complete list.
  function names(q,x,rows) {
    if (q.kind !== 'share') return null;
    const r = rows.find(r => r.date === x.date && key(r.opp) === key(x.opp)), L = r && scorers(r,true); if (!L) return null;
    if (!L.length) return '<em>골 없음</em>';
    const men = new Map(); L.forEach(g => { const n = last(g.who); men.set(n,(men.get(n) || 0)+1); });
    const me = last(q.name);
    return [...men].sort((a,b) => (b[0] === me)-(a[0] === me)).map(([n,c]) => '<i'+(n === me ? ' class="oq-me"' : '')+'>'+E(n)+(c > 1 ? ' '+c : '')+'</i>').join(', ');
  }
  function evidence(q) {
    css();
    const d = Y.state?.data, rows = d && q.club === d.club && Y.mods.recq?.rows ? Y.mods.recq.rows(d) : [];
    if (q.ev.some(x => !x.id)) attach(q,rows);
    const sections = groups(q);
    if (q.today) sections.push({title:'이번 경기',ev:[q.today]});
    return '<div class="oq-lists"><div'+(split(q) ? ' class="oq-two"' : '')+'>' + sections.map(s => '<div class="oq-list"><b>'+E(s.title)+'</b>'+(s.sub ? '<small>'+E(s.sub)+'</small>' : '')+s.ev.map(x => {
      const tag = x.id ? 'button' : 'div', hint = x.id ? ' type="button" data-mcsel="'+E(x.id)+'" title="경기 분석 열기"' : '';
      return '<'+tag+hint+' class="oq-row"><span>'+E((split(q) ? x.date.slice(5) : x.date).replace(/-/g,'.'))+'</span><b>'+ (x.home == null ? '' : x.home ? '홈 ' : '원정 ') +
        E(clean(x.opp))+'</b><span>'+E(x.gf)+' 대 '+E(x.ga)+'</span><strong>'+(names(q,x,rows) ?? E(label(q,x)))+'</strong></'+tag+'>';
    }).join('')+'</div>').join('') + '</div></div>';
  }
  function box(q,answered,hint) {
    css();
    const n = q.ev.length + (q.today ? 1 : 0);
    const note = q.st === 'missing' ? '기록 부족 · 답 유보' : q.kind === 'streak' && q.st === 'absent' ? '결장 · 기록은 그대로 '+q.was+'경기' : q.kind === 'streak' && !answered ? last(q.name) + ', 리그 ' + (q.n+1) + '경기 연속 골에 도전' : '';
    return '<article class="oq"'+(note ? ' title="'+E(note)+'"' : '')+' data-oq="'+(answered ? 'a' : 'q')+'"><div class="oq-main"><div class="oq-copy"><div><strong>'+
      (answered ? '지난 질문의 답' : '오늘의 질문')+'</strong> '+(q.fix ? '정정 · ' : '')+E(clean(q.opp))+'전</div>'+
      (answered ? '<p>'+E(question(q))+'</p>' : '')+'<h3>'+E(answered ? reply(q) : question(q))+'</h3>'+
      (hint ? '<button type="button" data-way9="ask">올해의 질문들 보기 <span aria-hidden="true">→</span></button>' : '')+
      (answered ? '' : '<p>'+E(reason(q))+'</p>')+'</div>'+graph(q)+'</div>'+
      '<details'+(answered ? ' data-oqopen' : '')+'><summary aria-label="근거 '+n+'경기 보기">'+n+'경기 모두 보기</summary>'+evidence(q)+'</details></article>';
  }
  const qHtml = q => box(q,false), aHtml = a => box(a,true);
  const graphCss = `
.oq-graph,.oq{--oq-ac:#f1bd4b;--oq-other:#a9b9ce;--oq-hi:#f1bd4b;box-sizing:border-box;color:var(--ink,#f5f2e9);line-height:1.45;overflow-wrap:anywhere;font-weight:500;word-break:keep-all}
html:is([data-theme=light],[data-uiskin=claude-note],[data-uiskin=claude-white],[data-uiskin=claude-epl]) :is(.oq,.oq-graph){--oq-hi:#845100;--oq-other:#7489a5;--oq-ac:#e3a01c}
.oq-graph{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:14px 6%;font-size:clamp(15px,.86vw,20px);min-width:0;align-items:stretch}
.oq-graph .oq-bank{display:flex;flex-direction:column;grid-row:1;min-width:0}
.oq-graph .oq-bank>b{font-size:1.07em;font-weight:750}
.oq-graph .oq-bank:nth-child(2)>b{color:var(--oq-hi)}
.oq-graph .oq-bank>small{font-size:1em;margin:4px 0 7px;color:var(--muted,currentColor)}
.oq-graph .oq-cells{display:flex;align-items:flex-end;min-height:3.3em;padding:8px 0 5px;flex:auto;gap:4%;border-bottom:2px solid color-mix(in srgb,currentColor 38%,transparent)}
.oq-graph .oq-cells span{display:flex;flex-direction:column-reverse;align-items:center;gap:3px;min-width:0;flex:1;max-width:3.2em;font-weight:750;font-size:1.15em}
.oq-graph .oq-dots i,.oq-graph .oq-key i{display:block;background:var(--oq-other);width:min(100%,var(--oq-dot));aspect-ratio:1;border-radius:50%}
.oq-graph .oq-dots i.oq-gold,.oq-graph .oq-key span:first-child i{background:var(--oq-ac)}
.oq-graph .oq-cells em{width:50%;height:2px;background:currentColor;opacity:.55;margin-bottom:3px}
.oq-graph .oq-bars span{flex-direction:column;font-size:max(13px,.88em)}
.oq-graph .oq-bars i{display:block;width:min(100%,20px);background:var(--oq-other);border-radius:3px 3px 0 0}
.oq-graph.oq-after .oq-bars i,.oq-graph .oq-bank:nth-child(2) .oq-bars i{background:var(--oq-ac)}
.oq-graph .oq-key{grid-column:1/-1;grid-row:2;display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;font-size:max(.92em,13px);color:var(--muted,currentColor)}
.oq-graph .oq-key span{display:flex;align-items:center;gap:6px;min-width:0}
.oq-graph .oq-key i{width:.82em;flex:none}
.oq-graph .oq-key span:last-child{margin-left:auto}
.oq-list{margin-top:14px;overflow-wrap:anywhere;font-size:15px;color:var(--ink,inherit)}
.oq-list>b{display:block;margin:6px 0}
.oq-list .oq-row{all:unset;box-sizing:border-box;font:inherit;color:inherit;display:grid;grid-template-columns:6em minmax(0,1fr) auto minmax(7em,30%);align-items:center;width:100%;gap:8px;padding:8px 2px;border-top:1px solid var(--line,#85858555);overflow-wrap:anywhere}
.oq-list button.oq-row{cursor:pointer}
.oq-list button.oq-row:is(:hover,:focus-visible){background:var(--soft,#8882);outline:1px solid currentColor}
.oq-row strong{text-align:right;font-weight:600}
.oq-row strong :is(i,em){font-style:normal}.oq-row strong em{font-size:inherit;font-weight:400;color:var(--muted,inherit)}
html .oq-row strong i.oq-me{color:var(--oq-hi)}
.oq-list>small{display:block;margin:-2px 0 6px;font-size:max(14px,.92em);color:var(--muted,currentColor)}
.oq-lists{container-type:inline-size;--oq-hi:#f1bd4b}
html:is([data-theme=light],[data-uiskin=claude-note],[data-uiskin=claude-white],[data-uiskin=claude-epl]) .oq-lists{--oq-hi:#845100}
@container(min-width:640px){.oq-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 34px}.oq-two .oq-list:nth-child(3){grid-column:1/-1}.oq-two .oq-list:nth-child(2)>b{color:var(--oq-hi)}
.oq-two .oq-list .oq-row{grid-template-columns:3.2em minmax(0,1fr) auto minmax(0,1.15fr)}}
@media(max-width:1050px){.oq-list .oq-row{grid-template-columns:6em 1fr auto}.oq-row strong{grid-column:2/-1;text-align:left}}
`;
  function css() {
    if (typeof document === 'undefined' || !document.createElement || document.getElementById('oqCss')) return;
    const el = document.createElement('style'); el.id = 'oqCss';
    el.textContent = graphCss + `
.oq{container-type:inline-size;display:block;min-width:0;max-width:100%;margin:0 0 14px;padding:clamp(16px,1.5vw,36px);border:1px solid var(--line,#8885);border-top:2px solid var(--oq-ac);border-radius:0 0 10px 10px;background:var(--panel,#211f1b);background:color-mix(in srgb,var(--panel,#211f1b) 94%,var(--oq-ac));font-size:clamp(15px,.88vw,21px)}
#view-now .ha-top>.oq{grid-column:1/-1;margin:calc(-1 * var(--oq-gap,12px)) 0 0;order:1}
#view-now .ha-top:has(>.oq)>.ha-hero{border-bottom-left-radius:0;border-bottom-right-radius:0}
@media(max-width:2420px){#view-now .ha-top:has(>.oq)>:is(.ha-ks,.ha-fx){order:2}}
.oq .oq-main{display:grid;grid-template-columns:minmax(0,.94fr) minmax(0,1.06fr);align-items:center;gap:5%}
.oq .oq-copy>div{font-size:max(15px,.92em);color:var(--muted,inherit)}
.oq .oq-copy>div strong{display:inline-block;color:#251b05;background:var(--oq-ac);font-size:inherit;padding:.22em .65em;border-radius:5px;margin-right:8px}
.oq .oq-copy h3{font-size:clamp(21px,2.48cqw,38px);line-height:1.32;font-weight:800;color:inherit;letter-spacing:-.04em;display:block;margin:12px 0;border:none;padding:0;white-space:normal;overflow:visible}
.oq .oq-copy p{margin:10px 0 0;color:var(--muted,inherit);line-height:1.65;font-size:inherit}
.oq [data-way9="ask"]{background:none;border:0;padding:4px 0;color:var(--oq-hi);font:inherit;font-weight:700;cursor:pointer;text-decoration:underline;text-underline-offset:.23em}
.oq details{margin-top:16px}
.oq summary{font-size:inherit;cursor:pointer;color:inherit;font-weight:650;list-style:none;width:fit-content;border:1px solid color-mix(in srgb,currentColor 40%,transparent);border-radius:6px;padding:.48em 1em}
.oq details[open] summary,.oq summary:hover{border-color:var(--oq-ac);color:var(--oq-hi)}
@container(max-width:730px){.oq .oq-main{grid-template-columns:100%;gap:16px}.oq .oq-copy h3{margin:8px 0}.oq .oq-graph{gap:9px 4%}.oq .oq-row{grid-template-columns:6em 1fr auto}.oq .oq-row strong{grid-column:2/-1;text-align:left}}
@container(max-width:400px){.oq .oq-graph{display:flex;flex-direction:column}}
`;
    document.head.appendChild(el);
  }
  document.addEventListener('click',e => {
    if (!e.target.closest?.('#view-now [data-way9="ask"]')) return;
    const d = Y.state?.data;
    if (!d?.club || Y.matchOn?.() || !Y.way9?.('ask','check') || !history(d).length) return;
    Y.state.rvPick = false;
    Y.reviewOpen('ask','live');
  });
  document.addEventListener('toggle',e => {
    if (!e.target?.open || !e.target.matches?.('details[data-oqopen]')) return;
    const d = Y.state?.data; if (!d?.club || d.archive || d._rvArchived) return;
    const s = load(d); if (s.a && !s.a.opened) { s.a.opened = 1; save(d,s); }
  },true);
  // Never select a question here. A quick score only reserves its space.
  function feAsk(d, g) {
    try {
      const M = Y.mods, Q = M.oneq;
      if (!Q || Y.state.feSample || !g || !d || !g.date || String(d.gameDate || '').slice(0,10) < String(g.date).slice(0,10)) return null;
      const a = !g.fast && M.recq && Q.result(d,g), q = a || Q.current(d);
      if (!q || q.st === 'moved' || !Q.matches(q,g)) return null;
      return {Q, q, title: Q.question(q), text: a ? Q.reply(a) : '경기 기록을 기다리고 있어요.'};
    } catch (e) { return null; }
  }
  function feAskHead(item) {
    if (!item) return '';
    return '<div class="fe-ask"><div class="fe-ask-copy"><div><b>오늘의 질문</b> <span>' + E(item.title) + '</span></div>'
      + '<strong aria-live="polite">' + E(item.text) + '</strong></div>'
      + '<button type="button" data-fe-ask aria-expanded="false">근거 보기</button></div>';
  }
  function feAskFill(box, d) {
    const F = box._fe, card = box.querySelector('.fe');
    if (!card || !F || !F.d || !d || d.club !== F.d.club || d.career !== F.d.career) return;
    const item = feAsk(d,F.g), head = card.querySelector('.fe-ask');
    if (!item) return;
    if (!head) card.querySelector('.mra-hero').insertAdjacentHTML('beforebegin',feAskHead(item));
    else {
      const answer = head.querySelector('strong');
      if (answer.textContent !== item.text) answer.textContent = item.text;
    }
    return item;
  }
  function feAskPage(box, card, feShow) {
    const F = box._fe || {}, d = Y.state.data || F.d;
    if (!d || !F.d || d.club !== F.d.club || d.career !== F.d.career) return;
    const item = feAsk(d,F.g);
    if (!item) return;
    const {Q,q} = item;
    const lists = /^(share|shots)$/.test(q.kind);   // both sides already stand next to each other there
    const content = (lists ? '' : Q.graph(q)) + Q.evidence(q)
      + '<p class="fe-ask-note">한 경기만 보고 달라졌다고 말하기는 일러요.</p>'
      + '<div class="fe-ask-actions"><button type="button" class="mr-paper">경기 신문 읽기</button>'
      + '<button type="button" data-fe-back>' + (card.querySelector('[data-fe-p="rate"]') ? '선수 평점으로' : '결과로 돌아가기') + '</button></div>';
    let page = card.querySelector('.fe-ask-page');
    if (!page) {
      page = document.createElement('div');
      page.className = 'fe-p fe-ask-page'; page.setAttribute('data-fe-pg','ask');
      page.setAttribute('role','region'); page.setAttribute('aria-label','오늘의 질문 근거');
      card.querySelector('.fe-body').appendChild(page);
    }
    page.innerHTML = content;
    page.scrollTop = 0;
    card._feBack = card._feP || card.querySelector('[data-fe-pg]:not([hidden])')?.getAttribute('data-fe-pg');
    feShow(card,'ask');
  }
  function feAskClick(box,e,card,q,feMenu,feShow) {
    if (q('[data-fe-ask]') || q('[data-fe-back]')) {
      feMenu(card,false);
      if (card._feP === 'ask') {
        feShow(card, q('[data-fe-back]') ? 'rate' : card._feBack || 'rate');
        card.querySelector('[data-fe-ask]').focus();
      } else try { feAskPage(box,card,feShow); } catch (err) { Y.diag?.('oneq',err); }
      return true;
    }
    if (q('.fe-ask-page [data-mcsel]')) {
      const owner = box._fe?.d, d = Y.state.data || owner;
      if (!owner || owner.club !== d.club || owner.career !== d.career || !feAsk(d,box._fe.g)) { e.stopPropagation(); return true; }
      (box.closest('.pms')?.querySelector('.pms-ok') || box.querySelector('.cb-x'))?.click();
      return true;
    }
  }
  Y.mods.oneq = {feAskHead,feAsk,feAskFill,feAskClick,pick,facts,streak,answer,step,card,qHtml,aHtml,current,result,history,question,reason,reply,graph,evidence,graphCss,matches,changed,filed,rewind};
})();
