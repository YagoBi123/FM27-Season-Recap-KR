/* addon-alerts-v1 · lazy. Consume one published match snapshot per main-window tick.
   No polling, markup, game commands or durable player history. Outputs are plain text. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || (Y.mods && Y.mods.addonalerts)) return;
  Y.mods = Y.mods || {};
  var state;

  function reset() { state = null; }
  function clearSamples(s) {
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
      if (prior && prior.get(key) >= rule.n && p.cond < rule.n) {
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
  function playerCards(s, men, minute, rule, out) {
    if (!Array.isArray(men) || !men.length) return;
    var seen = s.pc, now = {}, msg = [];
    men.forEach(function (p) {
      if (!p || !p.name) return;
      var k = (p.no || '') + '|' + p.name, c = p.red ? 2 : p.yellow ? 1 : 0;
      now[k] = Math.max(c, seen && seen[k] || 0);
      if (!seen || c <= (seen[k] || 0)) return;
      msg.push(c === 2 ? '퇴장: ' + who(p) : '경고: ' + who(p) + ' · 한 장 더면 퇴장');
    });
    s.pc = now;
    if (msg.length) event(out, 'card', rule, minute, msg.length, msg.join(' · '));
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
  function tick(d, cfg, h) {
    var out = [], m = d && d.liveMatch && d.liveMatch.match;
    cfg = cfg || {}; h = h || {};
    var c = enabled(cfg.cond, 1, 100), y = enabled(cfg.yellow, 1, 11), x = enabled(cfg.xg, 0.01, 10),
      ij = enabled(cfg.inj, 1, 1), pc = enabled(cfg.card, 1, 1);
    if (!(c || y || x || ij || pc) || !m || m.live !== true || m.done || !d.club || !m.home || !m.away ||
        m.home === m.away || !m.date && !d.gameDate) { reset(); return out; }
    var home = h.mnMineHome ? h.mnMineHome(d, m) : (m.mineHome != null ? m.mineHome : d.club === m.home);
    if (typeof home !== 'boolean' || d.club !== (home ? m.home : m.away)) { reset(); return out; }
    var per = String(m.period || '').trim().toLowerCase();
    var id = JSON.stringify([d.career, d.club, m.date || d.gameDate, m.home, m.away, home]);
    if (!state || state.id !== id) {
      state = { id: id, at: -1, fired: -Infinity };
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
    if (s.targets && s.targets[0] !== targets[0]) s.players = null;
    if (s.targets && s.targets[1] !== targets[1]) { s.cards = null; s.notified = false; }
    if (s.targets && s.targets[2] !== targets[2]) { s.series = []; s.above = false; s.fired = -Infinity; }
    s.targets = targets;
    if (c) stamina(s, home ? m.hMen : m.aMen, minute, cfg.cond, h, out);
    if (y) cards(s, home ? m.hStats : m.aStats, minute, cfg.yellow, out);
    if (x) pressure(s, home ? m.aStats : m.hStats, minute, cfg.xg, out);
    if (ij) injuries(s, home ? m.hInc : m.aInc, minute, cfg.inj, h, out); else s.inj = null;
    if (pc) playerCards(s, home ? m.hMen : m.aMen, minute, cfg.card, out); else s.pc = null;
    return out;
  }
  Y.mods.addonalerts = { tick: tick, reset: reset };
})();

// A single writer publishes into existing, user-controlled Yagobi display channels.
(function () {
  'use strict';
  const engine = window.YG && window.YG.mods && window.YG.mods.addonalerts;
  if (!engine) return;
  engine.run = function (d, rules, coach, h) {
    const events = engine.tick(d, rules, h);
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
      events.forEach(e => put(e.kind + ' ' + e.minute + "' -> " + e.where + ' ' + String(e.text).slice(0, 80)));
    } catch (_) { }
    if (!events.length) return;
    const text = where => events.filter(e => e.where === where).map(e => e.text).join(' · ');
    const minute = events[0].minute + '분', popup = text('toast'), caption = text('caption');
    if (popup) h.toast('🔔', '조건 알림 · ' + minute, popup, 'game');
    // Keep goals, injuries, replies and the user's mute settings ahead of advisory captions.
    if (!caption || h.coBigEvent(coach) || (coach && coach.reply) || !h.ovAllows('cap') ||
        !h.ovCfg().cap || h.coLevel(h.coachCfg(),'addon',65) === 'off') return;
    // Fable S-1: hand the line to the 비서 queue (next coach tick) instead of overwriting the feed,
    // so it keeps the 비서 history, repeat filter and its own pacing.
    // Fable N-3: the 비서 queue has one slot. While the last line still waits (not spoken: no .at), add to it instead of replacing it.
    var q = engine.queued, now = Date.now();
    if (q && !q.ev.at && now - q.t < 9e4 && q.id === h.mcId(d.liveMatch.match)) { q.ev.text += ' · ' + h.esc(caption); q.ev.when = minute; return; }
    var ev = { id:'addon', k:'addon', cls:'bad', title:'조건 알림', when:minute, pr:65, text:h.esc(caption) };
    engine.queued = { ev:ev, t:now, id:h.mcId(d.liveMatch.match) };
    if (h.coQueue) h.coQueue(ev);
  };
})();
