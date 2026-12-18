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
    var p = crossed[0], label = p.no ? p.no + '번' : p.name.replace(/[\x00-\x1f<>]/g, '').slice(0, 48);
    event(out, 'cond', rule, minute, p.value, label + ' 체력 ' + p.value + '%' +
      (crossed.length > 1 ? ' 외 ' + (crossed.length - 1) + '명' : ''), crossed);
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
    var c = enabled(cfg.cond, 1, 100), y = enabled(cfg.yellow, 1, 11), x = enabled(cfg.xg, 0.01, 10);
    if (!(c || y || x) || !m || m.live !== true || m.done || !d.club || !m.home || !m.away ||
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
    if (!events.length) return;
    const text = where => events.filter(e => e.where === where).map(e => e.text).join(' · ');
    const minute = events[0].minute + '분', popup = text('toast'), caption = text('caption');
    if (popup) h.toast('🔔', '조건 알림 · ' + minute, popup, 'game');
    // Keep goals, injuries, replies and the user's mute settings ahead of advisory captions.
    if (!caption || h.coBigEvent(coach) || (coach && coach.reply) || !h.ovAllows('cap') ||
        !h.ovCfg().cap || h.coLevel(h.coachCfg(),'addon',65) === 'off') return;
    const id = h.mcId(d.liveMatch.match), now = Date.now(), last = h.loadJson('yagobi.cofeed',null);
    if (last && last.id === id && last.ev && now - last.at < 6000 && (h.coBigEvent(last.ev) || last.ev.reply)) return;
    const ev = { id:'addon', k:'tip', title:'조건 알림', when:minute, at:now, pr:65, text:h.esc(minute + ' · ' + caption) };
    h.saveJson('yagobi.cofeed',{id,src:h.COACH_SRC,seq:'addon:' + now + ':' + minute,at:now,ev,tip:''});
  };
})();
