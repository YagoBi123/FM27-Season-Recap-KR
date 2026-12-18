/* addon-alerts-v1 · lazy. Consume one published match snapshot per main-window tick.
   No polling, markup, game commands or durable player history. Outputs are plain text. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || (Y.mods && Y.mods.addonalerts)) return;
  Y.mods = Y.mods || {};
  var state;

  function reset() {
    state = null;
    const engine = Y.mods.addonalerts;
    if (engine) engine.queued = engine.lastBooking = engine.lastHint = undefined;
  }
  function clearSamples(s) {
    if (s.extra) Object.values(s.extra).forEach(mem => { mem.frame=null; mem.prev=null; });
    s.previousGoals=s.previousAgainst=undefined;
    s.players = null;
    s.cards = null;
    s.series = [];
    s.above = false;
  }
  function enabled(rule, min, max) {
    return rule && rule.on === true && (rule.where === 'toast' || rule.where === 'caption') &&
      Number.isFinite(rule.n) && rule.n >= min && rule.n <= max &&
      (min === 1 ? Number.isInteger(rule.n) : Math.abs(rule.n * 100 - Math.round(rule.n * 100)) < 1e-7);
  }
  function event(out, kind, rule, minute, value, text, players) {
    var e = { kind: kind, where: rule.where, minute: minute, value: value, text: text };
    if (players) e.players = players;
    out.push(e);
  }
  function stamina(s, raw, minute, rule, h, out) {
    var prior = s.players, now = s.players = new Map();
    if (!Array.isArray(raw) || !raw.length) return;
    // mcMarkCopy recognises paired MatchTime substitutions and pending Quick Subs
    // without marking any of the shared player rows in place.
    var marked = h.mcMarkCopy ? h.mcMarkCopy(raw) : raw;
    var active = marked.filter(function (p) {
      return p && p.name && !p.red && !p.gone && !p._gone && !p._mtOff && p.off == null &&
        (p.on == null || (Number.isInteger(p.on) && p.on <= minute));
    });
    if (active.length > 11) return; // an incomplete substitution pair
    var names = new Map(), shirts = new Map(), crossed = [];
    active.forEach(function (p) {
      names.set(p.name, (names.get(p.name) || 0) + 1);
      if (p.no != null) shirts.set(p.no, (shirts.get(p.no) || 0) + 1);
    });
    active.forEach(function (p) {
      if (!Number.isInteger(p.cond) || p.cond < 0 || p.cond > 100 || typeof p.name !== 'string' || !p.name.trim()) return;
      var no = Number.isInteger(p.no) && p.no > 0 && shirts.get(p.no) === 1 ? p.no : null;
      if (no == null && names.get(p.name) !== 1) return;
      var key = (no || '') + '|' + p.name;
      now.set(key, p.cond);
      if (prior && prior.get(key) >= rule.n && p.cond < rule.n && !s.said[key]) {
        s.said[key] = 1;   // cond-once-v1 (PC kit8: 58 → 59 % after half-time re-armed): one alert per player per match
        crossed.push({ name: p.name, no: no, value: p.cond });
      }
    });
    if (!crossed.length) return;
    crossed.sort(function (a, b) { return a.value - b.value; });
    var p = crossed[0], label = who(p);
    event(out, 'cond', rule, minute, p.value, label + ' 체력 ' + p.value + '%' +
      (crossed.length > 1 ? ' 외 ' + (crossed.length - 1) + '명' : ''), crossed);
  }
  function who(p) {
    var nm = String(p && p.name || '').replace(/[\x00-\x1f<>]/g, '').slice(0, 48);
    return (Number.isInteger(p && p.no) && p.no > 0 ? p.no + '번 ' : '') + nm;
  }
  // addon-inj-card-v1 (jacob 12-18 '부상, 체력, 카드'): new injury incidents and new cards for our side.
  // Seeded on the first sample of a match (never reports what was there before the rule saw it);
  // kept through replays/holds, so a card shown during a hold is reported once play resumes.
  function injuries(s, inc, minute, rule, h, out) {
    if (!Array.isArray(inc)) return;
    var seen = s.inj, now = {}, fresh = [];
    inc.forEach(function (i) {
      if (!i || !i.p) return;
      var raw = h.mcIncRaw ? h.mcIncRaw(i.type) : '';
      if (raw !== 'inj' && !/injur|부상/i.test(String(i.type))) return;
      var k = String(i.p) + '|' + String(i.time || '');
      now[k] = 1;
      if (seen && !seen[k]) fresh.push(i.p);
    });
    s.inj = seen ? Object.assign(seen, now) : now;
    if (!fresh.length) return;
    event(out, 'inj', rule, minute, fresh.length, '부상: ' + fresh.map(function (n) { return who({ name: n }); }).join(', ') +
      ' · 교체는 FM에서 직접 해 주세요');
  }
  function playerCards(s, men, minute, rule, out, inc, h) {
    if (!Array.isArray(men) || !men.length) return;
    var seen = s.pc, now = {}, msg = [], red = [], at = null;
    men.forEach(function (p) {
      if (!p || !p.name) return;
      var k = (p.no || '') + '|' + p.name, c = p.red ? 2 : p.yellow ? 1 : 0;
      now[k] = Math.max(c, seen && seen[k] || 0);
      if (!seen || c <= (seen[k] || 0)) return;
      // card-min-v1 (PC kit8: rule said 5′, FM 7′): the minute FM wrote for this card when it is there
      (Array.isArray(inc) ? inc : []).forEach(function (i) {
        var raw = i && i.p === p.name && h.mcIncRaw ? h.mcIncRaw(i.type) : '';
        if (raw === 'yellow' || i && i.p === p.name && /yellow|red|card|경고|퇴장/i.test(String(i.type))) at = incAt(i);
      });
      if (c === 2) red.push('퇴장: ' + who(p));
      msg.push(c === 2 ? '퇴장: ' + who(p) : '경고: ' + who(p) + ' · 한 장 더면 퇴장');
    });
    s.pc = now;
    if (msg.length) {
      event(out, 'card', rule, at != null && at > 0 && at <= minute + 1 ? at : minute, msg.length, msg.join(' · '));
      out[out.length-1].hasYellow = red.length < msg.length;
      out[out.length-1].redText = red.join(' · ');
    }
  }
  function cards(s, own, minute, rule, out) {
    // Only the team's actual match total. Neither season yc nor a sum of
    // player flags is a reliable competition/suspension counter.
    var n = own && own.YellowCards, last = s.cards;
    s.cards = Number.isInteger(n) && n >= 0 && n <= 40 ? n : null;
    if (last != null && last < rule.n && s.cards >= rule.n && !s.notified) {
      s.notified = true;
      event(out, 'yellow', rule, minute, n, '이번 경기 우리 팀 경고 누적 ' + n + '장');
    }
  }
  function pressure(s, opp, minute, rule, out) {
    // StatsOf publishes hundredths. Use integer differences so 0.86 - 0.36
    // meets 0.50. Never fill a missing minute with zero or interpolate a gap.
    var x = opp && opp.ExpectedGoals, a = s.series, tail = a[a.length - 1];
    if (!Number.isFinite(x) || x < 0 || x > 100) { s.series = []; s.above = false; return; }
    var n = Math.round(x * 100);
    if (tail && (n < tail.v || minute - tail.t > 1)) { a.length = 0; s.above = false; }
    if (a.length && tail.t === minute) tail.v = n;
    else a.push({ t: minute, v: n });
    if (a.length > 11) a.shift();
    if (a.length !== 11) return;
    var delta = n - a[0].v, above = delta >= Math.round(rule.n * 100);
    if (!s.above && above && minute - s.fired >= 10) {
      s.fired = minute;
      event(out, 'xg', rule, minute, delta / 100, '최근 10분 상대 xG +' + (delta / 100).toFixed(2));
    }
    s.above = above;
  }

  // GPT-142. Only the enabled rules retain samples, all scoped to this fixture.
  const bounds = {
    foul:[1,3,1], loss:[2,8,1], air:[10,50,5], dry:[5,25,5], chance:[2,6,1], blank:[.5,3,.1],
    keypass:[2,6,1], multi:[2,5,1], impact:[5,20,5], lead:[2,6,1], adv:[5,20,5], level:[70,85,5]
  };
  const ids = Object.keys(bounds);
  const count = v => Number.isSafeInteger(v) && v >= 0 && v < 100000;
  function selected(cfg, id) {
    const r = cfg[id], [min,max,step] = bounds[id];
    return enabled(r,min,max) && Math.abs((r.n-min)/step - Math.round((r.n-min)/step)) < 1e-7;
  }
  function windowDelta(mem, minute, v, span) {
    if (!count(v)) { mem.list = []; return null; }
    const list = mem.list || (mem.list = []), tail = list[list.length-1];
    if (tail && (v < tail.v || minute < tail.t || minute > tail.t+1)) list.length = 0;
    if (list.length && tail.t === minute) tail.v = v;
    else list.push({t:minute,v});
    if (list.length > span+1) list.shift();
    return list.length === span+1 ? v-list[0].v : null;
  }
  function rising(mem, ok, minute, wait, limit) {
    const before = mem.above;
    mem.above = ok;
    if (!ok || before || (mem.times || 0) >= limit || minute - mem.last < wait) return false;
    mem.last = minute;
    mem.times = (mem.times || 0)+1;
    return true;
  }
  function incAt(inc) {
    const m = /^(\d{1,3})(?:\s*\+\s*(\d+)|:\d\d)?/.exec(String(inc.time == null ? '' : inc.time).trim());
    return m ? +m[1]+ +(m[2] || 0) : null;
  }
  function incident(list, p, minute, kind, h) {
    return Array.isArray(list) && list.some(i => {
      if (!i || (i.p !== p.name && i.p2 !== p.name) || incAt(i) !== minute) return false;
      const raw = h.mcIncRaw && h.mcIncRaw(i.type);
      return raw === kind || (kind === 'sub' ? /substitut|^sub$|교체/i : /yellow|경고/i).test(String(i.type));
    });
  }
  function lineup(raw, minute, h) {
    if (!Array.isArray(raw) || !raw.length) return null;
    const rows = h.mcMarkCopy ? h.mcMarkCopy(raw) : raw;
    const on = new Map(), reds = new Set(), subs = new Set();
    for (const p of rows) {
      if (!p || typeof p.name !== 'string' || !p.name.trim()) return null;
      const key = (p.no || '')+'|'+p.name;
      if (p.red) reds.add(key);
      if (count(p.off)) subs.add(p.off);
      if (p.red || p.gone || p._gone || p._mtOff || p.off != null) continue;
      // mcMarkCopy pairs an incoming player with the outgoing one on its copy.
      const entry = p.on != null ? p.on : p._cameOn && p.x ? p.x.MatchTime : null;
      if (entry != null && (!count(entry) || entry > minute)) continue;
      if (p._cameOn && !entry) continue;
      if (on.has(key)) return null;
      on.set(key,{p,entry});
    }
    return on.size && on.size <= 11 ? {on,reds,subs} : null;
  }
  function observePlayers(id, r, mem, side, inc, t, h, out) {
    const prior = mem.frame, next = new Map(), hits = [];
    mem.frame = side ? next : null;
    if (!side) { mem.prev=null; return; }
    const history = mem.history || (mem.history = new Map());
    const entries = [];
    for (const [key,{p,entry}] of side.on) {
      const last = prior && prior.get(key), now = {};
      next.set(key,now);
      if (!history.has(key)) history.set(key,{});
      const guard = history.get(key);
      const other = id === 'keypass' || id === 'impact';
      const label = other ? '상대 '+(p.no ? p.no+'번' : who(p)) : who(p);
      function hit(value, text) {
        if (guard.done) return;
        if (id !== 'loss') guard.done = true;
        hits.push({value,text:label+' · '+text});
      }
      if (id === 'foul') {
        if (!count(p.fouls) || p.yellow == null) continue;
        now.booked = !!p.yellow;
        now.fouls = p.fouls;
        if (!now.booked || !last || !count(last.fouls) || p.fouls < last.fouls) continue;
        if (last.booked === false) {
          // The card flag itself is an observed edge. An incident with an older
          // time may be a delayed correction; do not infer fouls from it.
          const dated = Array.isArray(inc) && inc.some(i=>i && i.p === p.name &&
            ((h.mcIncRaw && h.mcIncRaw(i.type)==='yellow') || /yellow|경고/i.test(String(i.type))));
          if (dated && !incident(inc,p,t,'yellow',h)) continue;
          now.book = t;
        } else now.book = last.book;
        if (now.book == null) continue;
        now.base = now.book === t ? p.fouls : last.base;
        const v = p.fouls-now.base;
        if (t > now.book && v >= r.n && last.fouls-now.base < r.n) hit(v,'경고 뒤 파울 '+v+'회');
      } else if (id === 'loss') {
        now.list = last && last.list;
        const v = windowDelta(now,t,p.lost,10);
        if (v != null && rising(guard,v >= r.n,t,10,2)) hit(v,'10분간 소유권 상실 '+v+'회');
      } else if (id === 'air') {
        const extras = p.aerial == null && p.aerialOk == null && p.x;
        const all = extras ? extras.AerialDuelsAttempted : p.aerial;
        const won = extras ? extras.AerialDuelsCompleted : p.aerialOk;
        if (!count(all) || !count(won) || won > all) continue;
        now.all = all; now.won = won;
        now.low = all >= 5 && 100*won <= r.n*all;
        if (!last || !now.low) continue;
        // The attempt and its result sometimes arrive in separate snapshots.
        if (last.pending && last.all === all && last.won === won)
          hit(100*won/all,'공중볼 '+all+'회 중 '+won+'회 승리');
        else if ((last.low === false || last.pending) && all >= last.all && won >= last.won)
          now.pending = true;
      } else if (id === 'keypass') {
        if (!count(p.keyPasses)) continue;
        now.passes = p.keyPasses;
        if (last && last.passes < r.n && now.passes >= r.n) hit(now.passes,'이번 경기 키패스 '+now.passes+'회');
      } else {
        if (!entry || entry > t) continue;
        now.arrived = last && last.arrived;
        now.fresh = !!prior && (!last || last.entry == null || last.fresh);
        if (now.fresh && !now.arrived && entry === t &&
            (incident(inc,p,entry,'sub',h) || p._for || side.subs.has(entry))) now.arrived = entry;
        now.entry = entry;
        if (now.arrived !== entry) continue;
        if (id === 'multi' && t === entry) entries.push([key,p.no]);
        if (id === 'impact' && count(p.onTarget)) {
          now.shots = p.onTarget;
          if (last && last.shots === 0 && now.shots > 0 && t-entry <= r.n)
            hit(now.shots, (t === entry ? '투입 직후' : '투입 '+(t-entry)+'분 만에')+' 유효슛');
        }
      }
    }
    if (id === 'multi') {
      entries.sort((a,b)=>a[0].localeCompare(b[0]));
      const sig = JSON.stringify(entries), n = entries.length;
      if (n >= r.n && mem.prev === sig && mem.sent !== t) {
        mem.sent = t;
        const names = n === 2 && entries.every(e=>e[1]) ? ' · '+entries.map(e=>e[1]+'번').join(', ')+' 투입' : '';
        event(out,id,r,t,n,'상대 '+n+'명 교체'+names);
      }
      mem.prev = sig;
    }
    if (hits.length) event(out,id,r,t,hits[0].value,hits[0].text+(hits.length > 1 ? ' 외 '+(hits.length-1)+'명' : ''));
  }
  function advantage(mem, r, d, out) {
    const {ours,theirs,own,opp,us,t} = d, prev = mem.frame;
    mem.frame = null;
    if (!ours || !theirs || !count(own.RedCards) || !count(opp.RedCards) || !count(us)) return;
    const a = ours.on.size, b = theirs.on.size, diff = a-b;
    // Prevent incomplete substitution pairs and dismissals on the bench from
    // starting a clock. Only a player observed on the pitch can create the edge.
    if (diff !== opp.RedCards-own.RedCards || a+own.RedCards !== 11 || b+opp.RedCards !== 11) return;
    const frame = mem.frame = {diff,goals:us,reds:opp.RedCards,players:new Set(theirs.on.keys())};
    if (!prev || diff <= 0 || prev.goals !== us) return;
    if (prev.diff <= 0 && opp.RedCards > prev.reds && [...theirs.reds].some(k=>prev.players.has(k))) frame.since=t;
    else frame.since=prev.since;
    if (frame.since != null && t-frame.since >= r.n) {
      event(out,'adv',r,t,r.n,'수적 우세 이후 '+r.n+'분째 무득점');
      frame.since=null;
    }
  }
  function teamRule(id, r, mem, d, out) {
    const {own,opp,us,them,t,period} = d, n = r.n;
    const f = mem.frame || (mem.frame={});
    const emit = (v,text) => event(out,id,r,t,v,text);
    if (id === 'dry') {
      const shots = own.TotalShots;
      if (!count(shots)) { mem.frame=null; return; }
      if (shots !== f.shots) {
        if (shots > f.shots) mem.sent=false;
        f.shots=shots; f.start=t;
      }
      if (!mem.sent && t-f.start >= n) {
        mem.sent=true;
        emit(n,'우리 팀, '+n+'분째 슈팅이 없어요');
      }
    } else if (id === 'chance') {
      const v = windowDelta(f,t,own.ChancesCreated,10);
      if (v != null && rising(mem,v>=n,t,15,2)) emit(v,'우리 팀 · 10분간 기회 '+v+'회 창출');
    } else if (id === 'blank') {
      const x = own.ExpectedGoals;
      if (us !== 0 || !Number.isFinite(x) || x < 0 || x > 100) { mem.frame=null; return; }
      const cents = Math.round(x*100), cut = Math.round(n*100);
      if (!mem.sent && f.cents < cut && cents >= cut) {
        mem.sent=true;
        emit(cents/100,'우리 팀 xG '+(cents/100).toFixed(2)+' · 아직 무득점');
      }
      f.cents=cents;
    } else if (id === 'lead') {
      if (!count(us) || !count(them) || us-them !== 1) {
        mem.frame=null;
        if (count(us) && count(them)) mem.above=false;
        return;
      }
      const v = windowDelta(f,t,opp.TotalShots,5);
      if (v != null && rising(mem,v>=n,t,10,Infinity)) emit(v,'한 골 차 리드 · 5분간 슈팅 '+v+'회 허용');
    } else if (id === 'level') {
      const mine = windowDelta(f.mine || (f.mine={}),t,own.TotalShots,10);
      const theirs = windowDelta(f.theirs || (f.theirs={}),t,opp.TotalShots,10);
      if (t !== n || mem.checked) return;
      mem.checked=true;
      if (mine != null && theirs != null && count(us) && us===them &&
          /^(?:second[\s_-]*half|second|2h|h2|half2|후반|2nd[\s_-]*half)$/.test(period))
        emit(t,'동점 · 10분간 슈팅 우리 '+mine+'회, 상대 '+theirs+'회');
    }
  }
  // LiveMatch.Detail publishes hs/as as decimal strings. Missing scores must
  // never parse as 0, including the empty string and null.
  function score(v) {
    if (typeof v==='string' && /^\d{1,3}$/.test(v.trim())) v=Number(v);
    return count(v) ? v : undefined;
  }
  function extras(s, m, cfg, home, t, h, out) {
    const enabledRules = s.extra || (s.extra={});
    const left = home ? 'h' : 'a', right = home ? 'a' : 'h';
    const d = { t,period:s.period,own:m[left+'Stats']||{},opp:m[right+'Stats']||{},
      us:score(home?m.hs:m.as),them:score(home?m.as:m.hs) };
    const getSide = k => m._menOld != null ? null : lineup(m[k+'Men'],t,h);
    const start = out.length;
    for (const id of ids) {
      if (!selected(cfg,id)) { delete enabledRules[id]; continue; }
      const r=cfg[id];
      let mem=enabledRules[id];
      if (!mem || mem.threshold!==r.n) mem=enabledRules[id]={threshold:r.n};
      if (t > mem.at+1) { mem.frame=null; mem.prev=null; }
      mem.at=t;
      const own = id==='foul' || id==='loss' || id==='air';
      const other = id==='keypass' || id==='multi' || id==='impact';
      if ((own || id==='adv') && d.ours===undefined) d.ours=getSide(left);
      if ((other || id==='adv') && d.theirs===undefined) d.theirs=getSide(right);
      if (id==='adv') advantage(mem,r,d,out);
      else if (own || other) observePlayers(id,r,mem,own?d.ours:d.theirs,m[(own?left:right)+'Inc'],t,h,out);
      else teamRule(id,r,mem,d,out);
    }
    // Evaluate all edges even when a goal wins. Do not queue stale thresholds afterwards.
    if (d.us > s.previousGoals || d.them > s.previousAgainst) out.length=start;
    s.previousGoals=count(d.us)?d.us:undefined;
    s.previousAgainst=count(d.them)?d.them:undefined;
  }
  function tick(d, cfg, h) {
    var out = [], m = d && d.liveMatch && d.liveMatch.match;
    cfg = cfg || {}; h = h || {};
    var c = enabled(cfg.cond, 1, 100), y = enabled(cfg.yellow, 1, 11), x = enabled(cfg.xg, 0.01, 10),
      ij = enabled(cfg.inj, 1, 1), pc = enabled(cfg.card, 1, 1);
    const extra = ids.some(id => selected(cfg,id));
    if (!(c || y || x || ij || pc || extra) || !m || m.live !== true || m.done || !d.club || !m.home || !m.away ||
        m.home === m.away || !m.date && !d.gameDate) { reset(); return out; }
    var home = h.mnMineHome ? h.mnMineHome(d, m) : (m.mineHome != null ? m.mineHome : d.club === m.home);
    if (typeof home !== 'boolean' || d.club !== (home ? m.home : m.away)) { reset(); return out; }
    var per = String(m.period || '').trim().toLowerCase();
    var id = JSON.stringify([d.career, d.club, m.date || d.gameDate, m.home, m.away, home]);
    if (!state || state.id !== id) {
      reset();
      state = { id: id, at: -1, fired: -Infinity, said: {} };
      clearSamples(state);
    }
    var s = state, time = String(m.time == null ? '' : m.time).trim();
    var z = /^(\d{1,3})(?::([0-5]\d)|\s*\+\s*(\d{1,2}))?\s*(?:['’′분])?$/.exec(time);
    var hold = /^(true|1)$/i.test(String(m.replay).trim()) || /^(false|0)$/i.test(String(m.playing).trim()) ||
      /^(ht|ft|pk)$|half[\s-]*time|full[\s-]*time|firsthalfend|endoffirsthalf|teamtalk|dressingroom|shoot|penalt|break|interval|kickoff|pregame|prematch|전반 종료|경기 종료|하프타임|승부차기/.test(per);
    if (!hold && h.spoilSc) {
      var gate = h.spoilSc(m, true);
      hold = !!(gate && (gate.wait || gate.ft));
    }
    if (!z || hold) { clearSamples(s); return out; }
    var minute = h.mcMinute ? h.mcMinute(m) : +z[1] + (z[2] ? 1 : +(z[3] || 0));
    if (!Number.isInteger(minute) || minute < 0 || minute > 130 || +z[1] > 130) { clearSamples(s); return out; }
    var period = per || (minute <= 45 ? '1h' : minute <= 90 ? '2h' : minute <= 105 ? 'et1' : 'et2');
    if (s.period !== period) {
      clearSamples(s);
      s.period = period; s.at = -1;
    }
    // A rewind is not a new crossing. Wait for the real clock to catch up,
    // then use its first sample only as a new baseline.
    var at = minute * 60 + +(z[2] || 0);
    if (at < s.at) { clearSamples(s); return out; }
    s.at = at;
    var targets = [c && cfg.cond.n, y && cfg.yellow.n, x && cfg.xg.n];
    if (s.targets && s.targets[0] !== targets[0]) { s.players = null; s.said = {}; }
    if (s.targets && s.targets[1] !== targets[1]) { s.cards = null; s.notified = false; }
    if (s.targets && s.targets[2] !== targets[2]) { s.series = []; s.above = false; s.fired = -Infinity; }
    s.targets = targets;
    if (c) stamina(s, home ? m.hMen : m.aMen, minute, cfg.cond, h, out);
    if (y) cards(s, home ? m.hStats : m.aStats, minute, cfg.yellow, out);
    if (x) pressure(s, home ? m.aStats : m.hStats, minute, cfg.xg, out);
    if (ij) injuries(s, home ? m.hInc : m.aInc, minute, cfg.inj, h, out); else s.inj = null;
    if (pc) playerCards(s, home ? m.hMen : m.aMen, minute, cfg.card, out, home ? m.hInc : m.aInc, h); else s.pc = null;
    if (extra) extras(s,m,cfg,home,minute,h,out);
    else s.extra=null;
    // add-min-v1 (PC kit9: 'loss 49′' at 45+4): added time reads as FM writes it
    var addLab = /first|1st/.test(per) && !/extra/.test(per) && minute > 45 ? '45+' + (minute - 45) : /second|2nd/.test(per) && !/extra/.test(per) && minute > 90 ? '90+' + (minute - 90) : null;
    if (addLab) out.forEach(function (e) { if (e && e.minute === minute) e.label = addLab; });
    return out;
  }
  Y.mods.addonalerts = { tick: tick, reset: reset };
})();

// A single writer publishes into existing, user-controlled Yagobi display channels.
(function () {
  'use strict';
  const engine = window.YG && window.YG.mods && window.YG.mods.addonalerts;
  if (!engine) return;
  const rank = ['inj','card','yellow','cond','xg','foul','dry','lead','keypass','multi','loss','air','chance','blank','impact','adv','level'];
  // Preserve all detector edges for tests, but dispatch through a single destination.
  // The player and team card counters can arrive one snapshot apart.
  function merge(events, now, total) {
    const ordered = events.slice().sort((a,b)=>rank.indexOf(a.kind)-rank.indexOf(b.kind));
    const byKind = k => ordered.find(e=>e.kind===k);
    const caution = byKind('card') && byKind('card').hasYellow;
    const tally = byKind('yellow');
    const old = engine.lastBooking;
    const pair = old && now-old.time < 8000 && Math.abs(events[0].minute-old.minute)<=1;
    if (caution && tally) engine.lastBooking=null;
    else if (caution || tally) {
      const same = pair && ((caution && old.team && old.total===total) ||
        (tally && !old.team && old.total+1===tally.value));
      if (same) {
        const duplicate = tally || byKind('card');
        if (duplicate.redText) duplicate.text=duplicate.redText;
        else ordered.splice(ordered.indexOf(duplicate),1);
        engine.lastBooking=null;
      } else engine.lastBooking={team:!!tally,time:now,total,minute:events[0].minute};
    }
    const card = byKind('card'), team = byKind('yellow');
    if (!ordered.length) return null;
    const first = ordered[0];
    let text = first.text;
    if (first.kind==='inj' && card) text=text.split(' · 교체는')[0]+' · '+card.text;
    else if (first.kind==='card' && team) text+=' · 팀 누적 '+team.value+'장';
    else if (!card && !team && first.kind==='cond' && byKind('xg')) text+=' · '+byKind('xg').text;
    else if (first.kind==='yellow' && byKind('cond')) text+=' · '+byKind('cond').text;
    // Fable S-1 (addon2): every important kind of this tick (rank 0–4) stays in the line; the newest advisory left out gets one retry.
    const lead = rank.indexOf(first.kind) < 5;
    ordered.slice(1).forEach(e => {
      if (text.includes(e.text) || (e === team && first === card)) return;
      if (lead && rank.indexOf(e.kind) < 5) text += ' · ' + e.text;
      else if (rank.indexOf(e.kind) >= 5) engine.retry = { e:e, t:now };
    });
    return { ...first, text:text.replace(/[\r\n\u2028\u2029]+/g,' ') };
  }
  const reset0 = engine.reset;
  engine.reset = function () { engine.retry = null; reset0(); };
  engine.run = function (d, rules, coach, h) {
    let events = engine.tick(d, rules, h);
    const capOn = !!(h.ovAllows('cap') && h.ovCfg().cap && h.coLevel(h.coachCfg(),'addon',65)!=='off');
    // card-dup-v1 (PC kit8: one yellow said 3×): while the 비서 caption is live it already speaks of yellows → keep only reds
    const coCard = capOn && h.coLevel(h.coachCfg(),'card:x',70)!=='off';   // Fable S-1: the 비서's own card lines must be on too
    events.forEach(e => { if (e.kind === 'card' && coCard) { if (e.redText) { e.text = e.redText; e.hasYellow = false; } else e.skip = 1; } });
    // addon-log-v1 (PC kit7 12-18: a 68′ yellow under the 카드 rule left no trace): events.log gets one 'watch' line per match
    // (rules on, our side, men/yellow/red counts) and one line per alert with where it went; at most 30 per match.
    try {
      const mm = d && d.liveMatch && d.liveMatch.match, fx = mm ? h.mcId(mm) : '', L = engine.log || (engine.log = {});
      if (fx !== L.fx) { L.fx = fx; L.n = 0; L.w = 0; }
      const put = t => { if (fx && L.n++ < 30) fetch('/api/log', { method:'POST', cache:'no-store', body:'[addon] ' + t }).catch(() => {}); };
      if (fx && !L.w && mm.live && !mm.done) {
        L.w = 1;
        const home = h.mnMineHome ? h.mnMineHome(d, mm) : mm.mineHome, men = (home ? mm.hMen : mm.aMen) || [];
        put('watch ' + (home ? 'home' : 'away') + ' rules=' + Object.keys(rules || {}).filter(k => rules[k] && rules[k].on).map(k => k + ':' + rules[k].where).join(',') +
          ' men=' + men.length + ' y=' + men.filter(p => p && p.yellow).length + ' r=' + men.filter(p => p && p.red).length);
      }
      events.forEach(e => put(e.kind + ' ' + (e.label || e.minute) + "' " + (e.skip ? 'skip (비서가 말함)' : e.where === 'caption' && !capOn ? 'muted (비서 자막 꺼짐)' : 'fired (' + e.where + ')') + ' ' + String(e.text).slice(0, 80)));   // Fable N-2 + log-mute-v1
    } catch (_) { }
    events = events.filter(e => !e.skip);
    const rt = engine.retry;
    if (!events.length && rt && Date.now() - rt.t < 6e4 && rt.id === h.mcId(d.liveMatch.match) && !h.coBigEvent(coach) && !(coach && coach.reply) && !(Date.now() - engine.lastHint < 8000)) { events = [rt.e]; engine.retry = null; }
    if (!events.length) return;
    const match=d.liveMatch.match;
    const stats=((h.mnMineHome ? h.mnMineHome(d, match) : match.home===d.club) ? match.hStats : match.aStats);   // Fable N-1
    const now=Date.now(), selected=merge(events,now,stats && stats.YellowCards);
    if (engine.retry && !engine.retry.id) engine.retry.id = h.mcId(match);
    if (!selected) return;
    const advisory=rank.indexOf(selected.kind)>=5;
    const busy=h.coBigEvent(coach) || (coach && coach.reply);
    if (advisory && (busy || now-engine.lastHint<8000)) { engine.retry = { e:selected, t:now, id:h.mcId(match) }; return; }
    if (advisory) engine.lastHint=now;
    const minute=(selected.label || selected.minute)+'분', caption=selected.text;
    if (selected.where==='toast') {
      h.toast('🔔','조건 알림 · '+minute,caption,'game');
      return;
    }
    if (busy || !h.ovAllows('cap') || !h.ovCfg().cap ||
        h.coLevel(h.coachCfg(),'addon',65)==='off') return;
    // Fable N-3: retain the single pending caption instead of replacing the queue slot.
    const q=engine.queued, id=h.mcId(d.liveMatch.match);
    // coTalkPass remembers identical wording for a whole match. A distinct
    // minute lets a later, genuinely rearmed crossing be spoken too.
    const safe=h.esc(advisory ? minute+' · '+caption : caption);
    if (q && !q.ev.at && now-q.t<9e4 && q.id===id) {
      if (!q.ev.text.includes(safe)) q.ev.text+=' · '+safe;
      q.ev.when=minute;
      return;
    }
    const ev={id:'addon', k:'addon', cls:'bad', title:'조건 알림', when:minute, pr:65, text:safe};
    engine.queued={ev,t:now,id};
    if (h.coQueue) h.coQueue(ev);
  };
})();
