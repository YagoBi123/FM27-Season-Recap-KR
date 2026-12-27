/* Yagobi · potm-v1. Loaded only by the home, records, player/report or match-note views. */
(function(Y){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
if(!Y || Y.mods.potm)return;
Y.esCss('pm-style','v6-potm.css');
  // Restrict team swatches to the panels, keeping the skin tokens as fallbacks.
  function paint(){
var d = Y.state.data ||{},rules =[];
[d.color,d.color2].forEach(function(x,i){
if(/^#?[0-9a-f]{6}$/i.test(x || ''))rules.push('--pm-kit' + i + ':#' + x.replace(/^#/,''));
});
return rules.length ? ' style="' + rules.join(';')+ '"':'';
}

  // potm-v1 · weeksAll's season log owns the appearances, minutes, goals and ratings.
  // The match centre adds only missing details. A delayed live snapshot never enters the stored results.
  var PM_WEIGHT ={g:0.16,a:0.12,cs:0.14,tk:0.012,it:0.014,fan:0.30};
var PM_FIELDS ={g:'goals',a:'assists',kp:'keyPasses',tk:'tackles',it:'interceptions',sv:'saves',dr:'dribbles',km: 'km', r: 'rating' };
  var PM_LABEL = { g: '골', a: '도움', kp: '키패스', tk: '태클', it: '가로채기', sv: '선방', dr: '드리블', km: '뛴 거리', r: '평점' };
  var pmMemo, pmHistory;
  function pmDate(s) { var t = String(s || '').slice(0, 10); return /^\d{4}-\d\d-\d\d$/.test(t) ? t : ''; }
  function pmRaw(k) { try { return Y.records.get(k); } catch (e) { return null; } }
  function pmRound(n, f) { return Math.round(n * f) / f; }
  function pmName(x) { return Y.cleanName(x.n || x.name || ''); }
  function pmIndex(list) {
    var by = Object.create(null);
    (list || []).forEach(function (x) {
      if (!x) return;
      if (x.id != null) by['#' + x.id] = x;
      if (pmName(x)) by[pmName(x)] = x;
    });
    return function (x) {
      var p = (x.id != null && by['#' + x.id]) || by[pmName(x)];
      return p && (p.id == null || x.id == null || String(p.id) === String(x.id)) ? p : {};
    };
  }

  // Refresh the snapshot on any changed report, including replays.
  function pmData(d) {
    var key = Y.saveKey(d, 'perf'), raw = pmRaw(key), today = pmDate(d.gameDate), C = pmMemo;
    if (C && C.d === d && C.key === key && C.today === today && C.raw === raw) return C;
    C = pmMemo = { d: d, key: key, raw: raw, today: today, squad: pmIndex(d.squad), games: {}, calc: {} };
    pmGroup(C.games, Y.perfAll(d).games, d.season);
    return C;
  }
  function pmGroup(groups, games, season) {
    (games || []).forEach(function (g) {
      var dt = g && pmDate(g.date);
      if (!dt || g.multi || Y.isFriendlyComp(g.comp) || !Array.isArray(g.ps)) return;
      var ym = dt.slice(0, 7), id = dt + '|' + (g.opp || g.id || ''), group = groups[ym] || (groups[ym] = {});
      if (!group[id]) group[id] = { g: g, dt: dt, season: season };
    });
  }
  function pmPast(C) {
    if (C.past) return;
    var prefix = C.key.slice(0, C.key.lastIndexOf('|') + 1);
    if (!pmHistory || pmHistory.key !== C.key) {
      var past = {};
      try {
        for (var keys = Y.store.sjKeys().concat(Y.records.names()), i = 0; i < keys.length; i++) {
          var key = keys[i];
          if (!key || key === C.key || key.indexOf(prefix) !== 0 || key.lastIndexOf('|') !== prefix.length - 1) continue;
          pmGroup(past, (Y.loadJson(key, {}) || {}).games, key.slice(prefix.length));
        }
      } catch (e) { /* storage unavailable: use the current season */ }
      pmHistory = { key: C.key, games: past };
    }
    C.past = pmHistory.games;
  }
  function pmGames(C, ym) {
    if (ym < C.today.slice(0, 7) && !C.games[ym]) pmPast(C);
    var group = C.games[ym] || (C.past && C.past[ym]) || {}, join = pmDate(C.d.clubJoined);
    return Object.keys(group).map(function (k) { return group[k]; }).filter(function (x) {
      return x.dt >= join && (!C.today || x.dt <= C.today) && (!x.g.club || x.g.club === C.d.club);
    }).sort(function (a, b) { return a.dt.localeCompare(b.dt); });
  }
  function months(d) {
    var C = pmData(d); pmPast(C);
    return Object.keys(Object.assign({}, C.past, C.games)).filter(function (ym) { return pmGames(C, ym).length; }).sort();
  }
  function isLast(d, ym, live) {
    if (live && Y.isFriendlyComp(live.comp)) return false;
    var gs = live ? [] : pmGames(pmData(d), ym);
    var date = live ? pmDate(live.date || d.gameDate) : gs.length && gs[gs.length - 1].dt;
    if (!date || date.slice(0, 7) !== ym) return false;
    // potm-x-v1 (PC 12-23 레이턴 12월 상이 12월 10일에 확정): right after a start FM can answer with no next match, no results and no
    // fixtures at all. An empty 'next' only means "nothing left" when the same read also lists the match just played.
    var whole = (d.recent || []).concat(d.fixtures || []).some(function (g) { var t = g && pmDate(g.date || g.d); return t && (live || t === date); });
    var known = (Array.isArray(d.next) && whole) || d.seasonComplete || pmDate(d.gameDate).slice(0, 7) > ym;
    var ahead = (d.next || []).concat(d.fixtures || [], d.recent || [], (d.cupRuns || []).map(function (c) { return c && c.next; }));
    var more = ahead.some(function (g) {
      var t = g && pmDate(g.date || g.d);
      if (!t || t <= date || Y.isFriendlyComp(g.comp || g.c)) return false;
      known = true;
      return t.slice(0, 7) === ym;
    });
    return !more && !!(known || +date.slice(8) === new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5), 0)).getUTCDate());
  }
  // An official match still to play in this month: proof that an award already given out was too early.
  function pmLeft(d, ym) {
    return (d.next || []).concat(d.fixtures || []).some(function (g) {
      var t = g && pmDate(g.date || g.d);
      return t && t.slice(0, 7) === ym && t > day(d) && !g.r && !g.res && !Y.isFriendlyComp(g.comp || g.c);
    });
  }
  function pmHome(d, rec) { return rec.mineHome != null ? !!rec.mineHome : rec.home === d.club; }
  function pmDetail(C, g) {
    if (!C.details) {
      C.details = {};
      (Y.mcStore(C.d).list || []).forEach(function (m) {
        if (!m || !m.date || Y.isFriendlyComp(m.comp)) return;
        var home = pmHome(C.d, m), team = home ? m.home : m.away;
        if (team && C.d.club && Y.cleanName(team) !== Y.cleanName(C.d.club)) return;
        (C.details[pmDate(m.date)] || (C.details[pmDate(m.date)] = [])).push(m);
      });
    }
    return (C.details[pmDate(g.date)] || []).find(function (m) {
      var home = pmHome(C.d, m), opp = home ? m.away : m.home, gf = home ? m.hs : m.as, ga = home ? m.as : m.hs;
      return (!opp || !g.opp || Y.cleanName(opp) === Y.cleanName(g.opp)) &&
        (gf == null || g.gf == null || +gf === +g.gf) && (ga == null || g.ga == null || +ga === +g.ga);
    }) || {};
  }
  function pmWinner(g, rec, home) {
    if (g.ga == null || !(+g.gf > +g.ga)) return '';
    var goals = (rec.ev || []).filter(function (x) { return x && x.k === 'goal' && x.home != null; }).sort(function (a, b) { return a.t - b.t; });
    if (goals.length === +g.gf + +g.ga) {
      var margin = 0, who = '';
      goals.forEach(function (x) { margin += !!x.home === home ? 1 : -1; if (margin === 1 && !!x.home === home) who = x.who || ''; });
      if (margin === +g.gf - +g.ga && who) return Y.cleanName(who);
    }
    // With no timeline, only credit a winner if one player scored all of our goals.
    var scored = g.ps.filter(function (p) { return p && +p.g > 0; });
    return scored.length === 1 && +scored[0].g === +g.gf ? pmName(scored[0]) : '';
  }
  function pmLiveGame(d, live) {
    var home = pmHome(d, live), minute = +live.minute || Y.mcMinute(live) || 0;
    var men = Y.mcMarkCopy((home ? live.hMen : live.aMen) || []);
    var ps = men.filter(function (p) { return p && p.name; }).map(function (p) {
      var off = p.off != null ? +p.off : p._mtOff && p.x ? +p.x.MatchTime : minute;
      var on = Y.mcOnAt(p) || 0;
      var played = p.mins != null ? +p.mins : p.minutes != null ? +p.minutes : Math.min(minute, off) - on;
      return { n: pmName(p), id: p.id, pos: p.pos, m: played, g: p.goals, a: p.assists, r: p.rating };
    });
    return { g: { date: live.date || d.gameDate, ps: ps }, rec: live, dt: pmDate(live.date || d.gameDate), season: d.season };
  }
  function pmCollect(C, item, pool) {
    var g = item.g, rec = item.rec || pmDetail(C, g), home = pmHome(C.d, rec), winner = pmWinner(g, rec, home);
    var man = pmIndex(home ? rec.hMen : rec.aMen);
    var vote = C.votes[C.d.club + '|' + (g.id || g.date + '|' + g.opp)], fan = pmIndex(vote && vote.c);
    var seen = Object.create(null);
    g.ps.forEach(function (x) {
      if (!x || !pmName(x) || !(+x.m > 0)) return;
      var sq = C.squad(x), mm = man(x), id = x.id != null ? x.id : sq.id, name = pmName(x), key = id != null ? '#' + id : name;
      if (seen[key]) return;
      seen[key] = 1;
      var p = pool[key] || (pool[key] = { n: name, id: id, num: mm.no || sq.number || x.num || null,
        pos: Y.posName(x.k ? 'GK' : x.pos || sq.pos || mm.pos || ''), c: 0, wins: 0, m: 0, rs: 0, rated: 0, cs: 0, gw: 0, votes: 0 });
      p.c++; p.m += +x.m;
      if (g.res === 'W' || (!g.res && g.ga != null && +g.gf > +g.ga)) p.wins++;
      var rating = +x.r || +mm.rating;
      if (rating > 0 && rating <= 10) { p.rs += rating; p.rated++; }
      Object.keys(PM_FIELDS).forEach(function (k) {
        if (k === 'r') return;
        var field = PM_FIELDS[k], value = x[k] != null ? x[k] : x[field] != null ? x[field] : mm[field];
        if (value != null && isFinite(value) && +value >= 0) p[k] = (p[k] || 0) + +value;
      });
      if (g.ga != null && +g.ga === 0) p.cs++;
      if ((+x.g > 0 && name === winner) || +x.gw > 0) p.gw++;
      p.votes += (+fan(x).f || 0) + (vote && Y.cleanName(vote.pick) === name ? 1 : 0);
    });
  }
  function pmStat(p) {
    if (p.pos === 'GK') return p.cs ? '무실점 ' + p.cs + '경기' : p.sv ? '선방 ' + p.sv + '회' : '평점 ' + p.r.toFixed(2);
    if (/^(?:CB|DC|LB|RB|DL|DR)$/.test(p.pos) && p.cs) return '무실점 ' + p.cs + '경기';
    if (/^(?:CB|DC|LB|RB|DL|DR|DM|CDM)$/.test(p.pos) && (p.tk || p.it)) return p.tk ? '태클 ' + p.tk + '회' : '가로채기 ' + p.it + '회';
    if (/^(?:CAM|AM|AM[CLR]|[LR]W|[CLR]M)$/.test(p.pos) && (p.a || p.kp)) return p.a ? p.a + '도움' : '키패스 ' + p.kp + '회';
    return p.g ? p.g + '골' : p.a ? p.a + '도움' : '평점 ' + p.r.toFixed(2);
  }
  function pmScore(p) {
    var W = PM_WEIGHT, wall = /^(?:GK|CB|DC|LB|RB|DL|DR)$/.test(p.pos), stop = /^(?:DM|CDM|DC|CB)$/.test(p.pos);
    return p.r + (p.g || 0) * W.g + (p.a || 0) * W.a + (wall ? p.cs * W.cs : 0) +
      (stop ? (p.tk || 0) * W.tk + (p.it || 0) * W.it : 0);
  }
  function pmCalc(d, ym, live) {
    var C = pmData(d), raw = pmRaw(Y.careerKey(d, 'fanvote'));
    if (C.voteRaw !== raw) { C.calc = {}; C.voteRaw = raw; C.votes = null; }
    var cache = C.calc[ym];
    if (cache && cache.live === live) return cache;
    var games = pmGames(C, ym), pool = Object.create(null);
    if (live && !Y.isFriendlyComp(live.comp) && pmDate(live.date || d.gameDate).slice(0, 7) === ym) {
      var now = pmLiveGame(d, live);
      games = games.filter(function (x) { return x.dt < now.dt; }).concat(now);
    }
    if (!C.votes) C.votes = (Y.votesAll(d) || {}).mom || {};
    games.forEach(function (x) { pmCollect(C, x, pool); });
    var all = Object.keys(pool).map(function (k) {
      var p = pool[k]; p.r = p.rated ? pmRound(p.rs / p.rated, 100) : 0;
      delete p.rs; delete p.rated;
      return p;
    });
    var eligible = all.filter(function (p) { return games.length >= 3 && p.c >= 3 && p.m >= 200 && p.r > 0; });
    var high = 0, low = Infinity, best = 0;
    eligible.forEach(function (p) {
      p.base = pmRound(pmScore(p), 1000); high = Math.max(high, p.base); low = Math.min(low, p.base); best = Math.max(best, p.votes);
    });
    eligible.forEach(function (p) {
      // The existing fan poll records percentages (100 votes per match) and the manager's one pick.
      var w = best ? PM_WEIGHT.fan : 0, fan = best ? low + p.votes / best * Math.max(1, high - low) : 0;
      p.score = pmRound((1 - w) * p.base + w * fan, 1000); p.stat = pmStat(p);
    });
    var cand = eligible.sort(function (a, b) { return b.score - a.score || b.gw - a.gw || b.r - a.r || a.n.localeCompare(b.n); }).slice(0, 8);
    var last = games[games.length - 1];
    var result = cand.length ? { ym: ym, games: games.length, win: cand[0], cand: cand, last: last.dt, season: last.season || Y.seasonOfDate(last.dt) } : null;
    return (C.calc[ym] = { live: live, all: all, result: result });
  }
  function month(d, ym, live) { return pmCalc(d, ym, live).result; }
  function leaders(d, ym, live) {
    var calc = pmCalc(d, ym, live);
    if (!calc.leaders) calc.leaders = ['g', 'a', 'kp', 'tk', 'it', 'sv', 'dr', 'km'].map(function (key) {
      var p = calc.all.filter(function (x) { return x[key] > 0; }).sort(function (a, b) { return b[key] - a[key] || b.r - a.r || a.n.localeCompare(b.n); })[0];
      return p && { key: key, label: PM_LABEL[key], n: p.n, id: p.id, value: key === 'km' ? pmRound(p.km, 10) : p[key], unit: key === 'km' ? 'km' : key === 'g' ? '골' : key === 'a' ? '도움' : '회' };
    }).filter(Boolean);
    return calc.leaders;
  }

  // Exact league boards already ranked by FM. A missing category uses only our own squad totals.
  var PM_BOARDS = {
    g: /^(?:g|goals?|goalsscored|득점(?:수|순위)?|골(?:수|순위)?)$/,
    a: /^(?:a|assists?|도움(?:수|순위)?|어시스트)$/,
    kp: /^(?:kp|keypass(?:es)?|키패스(?:수|순위)?|결정적패스)$/,
    tk: /^(?:tk|tkc|tackles?(?:won|completed)?|태클(?:성공|수|순위)?)$/,
    r: /^(?:r|avgrating|(?:average)?ratings?|(?:평균)?평점(?:순위)?)$/
  };
  function pmCategory(s) {
    var tag = String(s || '').toLowerCase().replace(/[\s_.-]/g, '').replace(/^(?:player|리그|최다)/, '');
    return Object.keys(PM_BOARDS).find(function (k) { return PM_BOARDS[k].test(tag); });
  }
  function lgTop(d, stat) {
    var key = pmCategory(stat) || 'g', stats = d.stats && (!d.stats.club || d.stats.club === d.club) ? d.stats : {};
    var board = (stats.league || []).find(function (b) {
      return b && Array.isArray(b.rows) && b.rows.length && !/90|%|기대|성공률|당|per\s*game|expected|팀|team/i.test(b.title || '') &&   // rank-team-v1: never a team board
       
        (pmCategory(b.type) || pmCategory(b.title)) === key;
    });
    var rows = board ? board.rows.map(function (x) {
      if (!x || !x.name) return null;
      var value = parseFloat(String(x.value != null ? x.value : x.text).replace(/,/g, ''));
      return { n: pmName(x), id: x.id, team: x.team || '', us: !!x.mine || !!d.club && d.club === x.team, value: value };
    }).filter(function (x) { return x && isFinite(x.value) && x.value > 0; }) : [];
    var league = rows.length > 0;
    if (!league) {
      var extra = pmIndex(stats.players);
      rows = (d.squad || []).filter(function (x) { return x && x.name; }).map(function (x) {
        var detail = (extra(x).s || {}), value = key === 'kp' ? detail.kp : key === 'tk' ? detail.tkc : x[PM_FIELDS[key]];
        return { n: pmName(x), id: x.id, team: d.club || '', us: true, value: value == null ? NaN : +value };
      }).filter(function (x) { return isFinite(x.value) && x.value > 0; }).sort(function (a, b) { return b.value - a.value || a.n.localeCompare(b.n); });
    }
    rows = rows.slice(0, 10);
    rows.forEach(function (x, i) { x.rank = !league && i > 0 && rows[i - 1].value === x.value ? rows[i - 1].rank : i + 1; });
    return { key: key, label: PM_LABEL[key], title: league ? '리그 Top 10' : '팀 안 순위', league: league, rows: rows };
  }

  // The only new persisted state is the career's {YYYY-MM: award} map.
  var esc = Y.esc, dlg = null, picked = 'kp', scanned = '';
  function storeKey(d) { return Y.careerKey(d, 'potm'); }
  function book(d) {
    var s = Y.loadJson(storeKey(d), {});
    return s && typeof s === 'object' && !Array.isArray(s) ? s : {};
  }
  function day(d) { return String(d.gameDate || '').slice(0, 10); }
  function live(d) { var m = d.liveMatch && d.liveMatch.match; return !!(m && m.live && !m.done) || Y.matchOn(); }
  function usable(d) { return d && d.club && !d.archive && !Y.state.noClub && /^\d{4}-\d\d-\d\d$/.test(day(d)); }
  function published(d, s, allClubs) {
    return Object.keys(s).sort().filter(function (k) {
      var a = s[k];
      return /^\d{4}-\d\d$/.test(k) && a && a.win && a.shown && a.shown.win &&
        (!a.published || !day(d) || a.published <= day(d)) && (allClubs || !a.club || a.club === d.club);
    });
  }
  function samePlayer(x, y) {
    return x.id != null && y.id != null ? String(x.id) === String(y.id) : Y.cleanName(x.n || x.name) === Y.cleanName(y.n || y.name);
  }
  function wins(d, s, p) { return published(d, s, true).filter(function (k) { return samePlayer(s[k].win, p); }).length; }
  function triple(d, s) {
    s = s || book(d);
    var tally = Object.create(null);
    return published(d, s, true).some(function (k) {
      var p = s[k].win, id = p.id == null ? 'n:' + p.n : 'i:' + p.id;
      tally[id] = (tally[id] || 0) + 1; return tally[id] >= 3;
    });
  }
  function saveBook(d, s, added) {
    if (!Y.saveJson(storeKey(d), s)) return false;
    if (added.length) {
      if (Y.state.dirty) Y.state.dirty.records = Y.state.dirty.ach = true;
      try { Y.potmCollect(d, added, triple(d, s)); } catch (e) { Y.diag('potm.album', e); }
    }
    return true;
  }
  function entry(d, r, past) {
    return { ym: r.ym, season: r.season || Y.seasonOfDate(r.ym), club: d.club, last: r.last, games: r.games,
      win: r.win, cand: r.cand, at: past ? r.last : day(d), shown: { cand: true, win: past },
      published: past ? r.last : '' };
  }
  // Backfill quietly. A pending nomination has priority even after a month rollover.
  function sync(d, nominate) {
    var s = book(d);
    if (!usable(d) || live(d)) return s;
    var ym = day(d).slice(0, 7), added = [], dirty = false, k = [storeKey(d), d.club, d.season, ym].join('|');
    // potm-x-v1: an award given out inside its own month, with official matches of ours after it, was too early. This month: taken back
    // and decided again at the real end. An earlier month: decided again quietly from all its matches.
    var early = function (t) { var a = s[t]; return a && a.win && a.club === d.club && a.published && a.published.slice(0, 7) === t; };
    if (early(ym) && pmLeft(d, ym)) { delete s[ym]; dirty = true; }
    if (scanned !== k) {
      months(d).forEach(function (t) {
        if (t >= ym) return;
        var r = !s[t] || early(t) ? month(d, t) : null;
        if (r && s[t] && !(r.last > s[t].last)) r = null;
        if (r) { s[t] = entry(d, r, true); added.push(s[t]); dirty = true; }
      });
      scanned = k;
    }
    if (nominate && isLast(d, ym)) {
      var cur = s[ym], r = month(d, ym);
      if (r && !cur) { s[ym] = entry(d, r, false); dirty = true; }
      // Include a later MOM vote or corrected FT stats until the result is announced.
      else if (r && cur && cur.club === d.club && !cur.shown.win && JSON.stringify(cur.cand) !== JSON.stringify(r.cand)) {
        cur.win = r.win; cur.cand = r.cand; cur.games = r.games;
        if (cur.last !== r.last) { cur.last = r.last; cur.at = day(d); cur.closed = false; }
        dirty = true;
      }
    }
    if (dirty && !saveBook(d, s, added)) { scanned = ''; return book(d); }
    return s;
  }
  function recap(d, owner) {
    var s = book(owner || d);
    var items = published(d, s).filter(function (k) { return (s[k].season || Y.seasonOfDate(k)) === d.season; })
      .map(function (k) { return (+k.slice(5)) + '월 ' + Y.lastName(s[k].win.n); });
    return items.length ? '이달의 선수: ' + items.join(' · ') : '';
  }
  function line(d, owner) {
    sync(owner || d, false);
    var t = recap(d, owner);
    return t ? '<p class="pm-recap">' + esc(t) + '</p>' : '';
  }
  function embed(doc, d) {
    var wrap = doc.querySelector('.wrap'); if (!wrap || !d || wrap.querySelector('.pm-recap')) return;
    var h = line(d); if (h) wrap.insertAdjacentHTML('afterbegin', h);
  }
  function chip(d, p) {
    var n = wins(d, sync(d, false), p);
    return n ? '<span class="pm-chip">이달의 선수 ' + n + '회</span>' : '';
  }
  function blocked(d, asked) {
    return !usable(d) || live(d) || document.hidden || Y.state.mode !== 'live' ||
      !!document.querySelector('dialog[open],#drawer:not([hidden]),[aria-modal="true"]:not([hidden]),.pms-box,.pm-dialog') || Y.popBusy(asked ? 0 : null);   // a press in 기록실 opens it there, only the first showing waits for 홈
  }
  function dismiss(go) {
    if (!dlg) return;
    var old = dlg; dlg = null; old.close(); old.remove();
    if (go && Y.state.data && !live(Y.state.data)) {
      Y.state.dirty = Y.state.dirty || {}; Y.state.dirty.records = true;
      Y.go('records');
      var shelf = document.querySelector('#view-records .pm-cards'); if (shelf) shelf.scrollIntoView({block:'start'});
    }
    Y.potmResume();
  }
  // A photo with its own background (no cut-out) would end in a hard edge on the poster: mark it so the CSS fades its sides.
  function solidPhoto(img) {
    var test = function () {
      try {
        var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 8;
        x.drawImage(img, 0, 0, 8, 8);
        if (x.getImageData(0, 0, 1, 1).data[3] > 200 || x.getImageData(7, 0, 1, 1).data[3] > 200) img.classList.add('pm-solid');
      } catch (e) { /* unreadable picture: leave it as it is */ }
    };
    if (img.complete && img.naturalWidth) test(); else img.addEventListener('load', test, {once:true});
  }
  function openPoster(d, a, asked) {
    if (dlg || blocked(d, asked)) return false;
    var panel = document.createElement('dialog');
    panel.className = 'pm-dialog'; panel.setAttribute('aria-label', (+a.ym.slice(5)) + '월 이달의 선수');
    panel.innerHTML = poster(d, a) + '<button class="pm-x" type="button" aria-label="닫기">×</button>' +
      '<button class="pm-go" type="button">진열장 보기 <span aria-hidden="true">→</span></button>';
    panel.addEventListener('cancel', function (e) { e.preventDefault(); dismiss(false); });
    panel.addEventListener('click', function (e) {
      if (e.target.closest('.pm-go')) dismiss(true);
      else if (e.target === panel || e.target.closest('.pm-x')) dismiss(false);   // potm-x-v1 (jacob 12-23 "X눌러도 진열장으로가져"): closing only closes
    });
    var fig = panel.querySelector('img.pm-post-fig'); if (fig) solidPhoto(fig);
    document.body.appendChild(panel);
    try { panel.showModal(); } catch (e) { panel.remove(); return false; }
    dlg = panel; panel.dataset.pmOwner = storeKey(d) + '|' + d.club;
    return true;
  }
  function screen(d, current) {
    if (dlg && (!usable(d) || live(d) || dlg.dataset.pmOwner !== storeKey(d) + '|' + d.club)) dismiss(false);
    if (dlg || !usable(d) || live(d) || !Y.state || Y.state.data !== d || document.hidden || Y.state.mode !== 'live') return;
    var s = current || book(d), ym = day(d).slice(0, 7);
    var pending = Object.keys(s).sort().find(function (k) {
      var a = s[k];
      return a && a.win && a.club === d.club && a.shown && a.shown.cand && !a.shown.win && a.at < day(d) &&
        (k < ym || (k === ym && isLast(d, k)));
    });
    if (!pending) return;
    var a = s[pending], r = month(d, pending);
    // A match played again after loading a save: the poster shows the numbers that stand now.
    if (r && r.last >= a.last) { a.win = r.win; a.cand = r.cand; a.games = r.games; a.last = r.last; }
    if (openPoster(d, a)) {
      a.shown.win = true; a.published = day(d);
      if (!saveBook(d, s, [a])) dismiss(false);
    }
  }
  function home(d) {
    if (!usable(d) || live(d)) return '';
    var here = Y.state.view === 'now' && Y.state.mode === 'live' && !document.hidden && Y.state.data === d;
    var s = sync(d, here), ym = day(d).slice(0, 7), a = s[ym];
    if (here) screen(d, s);
    var board = a && a.club === d.club && a.at === day(d) && !a.closed && !a.shown.win && isLast(d, ym) ? candidates(a) : '';
    return board ? '<div class="pm-home">' + board + '</div>' : '';
  }
  // pm-lead-v1 (Fable S-1): the month's leaders sit under the match card, folded; open/closed is remembered
  function lead(d) {
    if (!usable(d) || live(d)) return '';
    var s = sync(d, false), ym = day(d).slice(0, 7), stats = leaderHtml(d, ym), at = ym;
    if (!stats) {
      var prev = published(d, s).pop();
      if (prev && prev !== ym && Date.parse(day(d)) - Date.parse(prev + '-01') < 40 * 864e5) { stats = leaderHtml(d, prev); at = prev; }
    }
    if (!stats) return '';
    var open = false; try { open = localStorage.getItem('yagobi.pm.leadOpen') === '1'; } catch (e) { }
    return '<details class="pm-home pm-lead-f"' + (open ? ' open' : '') + '><summary>📊 ' + (+at.slice(5)) + '월 기록 리더</summary>' + stats + '</details>';
  }
  // pm-pair-v1 (jacob 12-16 '이달의선수를 왼쪽끝으로 옮기고 골을 오른쪽으로 … 딱 맞게'): shelf left, ranking right in one row
  function records(d) { var a = shelf(d, sync(d, false)); if (document.body.classList.contains('v6')) return a;   // tabs-49-v1: the league's top ten is 분석실 › 선수 지표 › 리그 TOP
    var b = ranking(d, picked, true); return a && b ? '<div class="pm-pair">' + a + b + '</div>' : a + b; }
  // pm-mvp-v1 (디자인팀 12-22, 2차 19번): a month without an award shows that month's best average rating of ours instead of an
  // empty box (same pick as the 월간 보고: YG.monthMvp). Finished months only; the award trophy keeps its own tile.
  function mvpOf(d, ym) {
    try {
      if (!Y.monthMvp || ym >= day(d).slice(0, 7)) return null;
      var m = (d.months || []).filter(function (x) { return x && x.month === ym; })[0], p = m && Y.monthMvp(m);
      return p && p.rating > 0 ? { n: p.name, id: p.id, r: +p.rating, g: p.goals, a: p.assists, c: p.apps } : null;
    } catch (e) { return null; }
  }
  function ymOf(season, mo) {
    var y = /^\d{4}$/.test(season) ? +season : /^\d{4}/.test(season) ? +season.slice(0, 4) + (mo < 7 ? 1 : 0) : 0;
    return y ? y + '-' + (mo < 10 ? '0' : '') + mo : '';
  }
  document.addEventListener('toggle', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('pm-lead-f')) try { localStorage.setItem('yagobi.pm.leadOpen', e.target.open ? '1' : '0'); } catch (x) { }
  }, true);
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-pm-hide],[data-pm-show],[data-pm-rank]');
    var d = Y.state.data; if (!el || !d) return;
    var s = book(d), k = el.dataset.pmHide || el.dataset.pmShow, a = s[k];
    if (el.dataset.pmRank) {
      picked = el.dataset.pmRank; var lg = el.closest('.pm-lg'); lg.outerHTML = ranking(d, picked);
      var btn = document.querySelector('.pm-lg [aria-pressed="true"]'); if (btn) btn.focus({preventScroll:true});
    } else if (a && a.club === d.club && el.dataset.pmHide) {
      a.closed = true; saveBook(d, s, []); el.closest('.pm-cand').remove();
    } else if (a && a.shown.win && el.dataset.pmShow) openPoster(d, a, true);
  });
  function visible() {
    if (!document.hidden && Y.state.data) {
      Y.state.dirty = Y.state.dirty || {};
      if (Y.state.view === 'now' && !live(Y.state.data)) Y.state.dirty.now = true;
      screen(Y.state.data);
    }
  }
  window.addEventListener('yagobi:view', visible);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden || !Y.state.data) return;
    if (Y.state.view === 'now' && !live(Y.state.data)) Y.rerender();
    else visible();
  });

  var cupId = 0;
  function cup() {
    var n = 'pm-gold-' + (++cupId), gold = 'url(#' + n + ')';
    return '<svg class="pm-cup" width="52" height="112" viewBox="0 0 80 164" role="img" aria-label="YAGOBI 트로피">' +
      '<defs><linearGradient id="' + n + '"><stop stop-color="#905311"/><stop offset=".2" stop-color="#edb446"/><stop offset=".43" stop-color="#fff6bd"/><stop offset=".67" stop-color="#f4c362"/><stop offset="1" stop-color="#925613"/></linearGradient></defs>' +
      '<g fill="' + gold + '"><path d="M33 78H47L45 111L54 119H26L35 111Z"/><path d="M10 8L70 8L61 71Q58 87 40 87Q22 87 19 71Z"/>' +
      '<path d="M17 116H63L67 129H13Z"/><rect x="7" y="127" width="66" height="31" rx="4"/></g>' +
      '<path d="M11 8L39 87L19 71Z M70 8L43 86L60 72Z" fill="#743900" opacity=".25"/><path d="M28 26L40 17L52 26L46 49H34Z" fill="#fffbea" opacity=".78"/>' +
      '<path d="M10 8H70M23 116H57" stroke="#ffeda3" stroke-width="3"/><rect x="10" y="131" width="60" height="23" rx="2" fill="#271a12"/>' +
      '<text x="40" y="146" font-size="11" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" fill="#ffe8a6">YAGOBI</text></svg>';
  }
  function photo(p, cls) {
    return Y.faceHtml(/^\d+$/.test(String(p.id)) ? p.id : null, p.n, cls);
  }
  function short(p) { return esc(Y.lastName(p.n) || p.n); }
  function monthEn(k) { return 'January February March April May June July August September October November December'.split(' ')[+k.slice(5) - 1]; }
  function poster(d, a) {
    var p = a.win, wall = /^(GK|CB|DC|DL|DR|LB|RB)$/.test(p.pos);
    var cells = [wall ? [p.cs, '무실점'] : [p.g || 0, '골'], p.pos === 'GK' && p.sv != null ? [p.sv, '선방'] :
      wall && p.tk != null ? [p.tk, '태클'] : [p.a || 0, '도움'], [(+p.r).toFixed(2), '평균 평점'], [p.c, p.wins == null ? '경기' : '경기 · ' + p.wins + '승']];
    return '<article class="pm-post"' + paint() + '><div class="pm-post-tag"><i aria-hidden="true"></i>Winner</div><div class="pm-post-mo">' + monthEn(a.ym) + ' ' + a.ym.slice(0, 4) + '</div>' +
      '<div class="pm-post-art">' + photo(p, 'pm-post-fig') + '</div><h2 class="pm-post-tt">이달의<br>선수</h2>' +
      '<div class="pm-post-nm"><strong title="' + esc(p.n) + '">' + short(p) + '</strong><small>' +
      [a.club || d.club, p.pos, p.num ? '#' + p.num : ''].filter(Boolean).map(esc).join(' · ') + '</small></div>' +
      '<div class="pm-post-cup">' + cup() + '</div><div class="pm-post-st">' +
      cells.map(function (z) { return '<div><b>' + esc(z[0]) + '</b><small>' + z[1] + '</small></div>'; }).join('') + '</div></article>';
  }
  function candidates(a) {
    var fan = a.cand.some(function (p) { return p.votes > 0; });
    return '<section class="pm-cand"' + paint() + ' aria-label="이달의 선수 후보"><div class="pm-cand-l"><h2>이달의<br>선수<br>후보</h2><strong>' +
      (+a.ym.slice(5)) + '월 · ' + a.cand.length + '명</strong><p>공식 경기 3경기 · 200분 이상<br>평점과 포지션별 활약' +
      (fan ? '<br>팬 투표 30% 반영' : '') + '</p><button type="button" class="pm-hide" data-pm-hide="' + a.ym + '">오늘 닫기 ×</button></div>' +
      '<div class="pm-cand-g">' + a.cand.map(function (p, i) {
        return '<div class="pm-c' + (!i ? ' win' : '') + '"><span class="pm-c-k" title="선정 점수">' +
          (+p.score).toFixed(2) + '</span>' + photo(p, 'pm-c-fig') + '<b class="pm-c-n" title="' + esc(p.n) + '">' + short(p) +
          '</b><small>' + esc([fmtPos642(p.pos), p.stat].filter(Boolean).join(' · ')) + '</small></div>';
      }).join('') + '</div></section>';
  }
  // pm-cards-v1 (방 점검 12-26, jacob "셋 다"): the season is twelve photo cards with what won each month; older seasons keep the trophy row, folded.
  function shelf(d, s) {
    var groups = {}, ids = published(d, s), now = String(d.season || '');
    ids.forEach(function (k) {
      var season = s[k].season || Y.seasonOfDate(k);
      (groups[season] = groups[season] || {})[+k.slice(5)] = k;
    });
    if (now) groups[now] = groups[now] || {};
    var list = Object.keys(groups).sort().reverse(), top = cards(d, s, list[0], groups[list[0]] || {});
    // a season that has just begun has nothing to show yet: the last one with awards goes first
    if (!top && list.length > 1) { list.shift(); top = cards(d, s, list[0], groups[list[0]]); }
    if (!top) return '';
    return '<section class="card pm-cards">' + top + list.slice(1).filter(function (x) { return Object.keys(groups[x]).length; }).map(function (season) {
      var row = groups[season];
      return '<details><summary>' + esc(season) + '<small>' + Object.keys(row).length + '번</small></summary><div class="pm-shelf"' + paint() + '><div class="pm-shelf-row">' + order(season).filter(function (mo) { return row[mo]; }).map(function (mo) {
        var k = row[mo]; return '<button type="button" class="pm-t" data-pm-show="' + k + '" title="' + esc(s[k].win.n + ' 포스터 보기') + '">' + cup() + '<b>' + short(s[k].win) + '</b><small>' + mo + '월</small></button>'; }).join('') + '</div></div></details>';
    }).join('') + '</section>';
  }
  function order(season) { var first = /^\d{4}$/.test(season) ? 1 : 7, out = []; for (var i = 0; i < 12; i++) out.push((first + i - 1) % 12 + 1); return out; }
  function cards(d, s, season, row) {
    var cur = usable(d) && !live(d) ? day(d).slice(0, 7) : '', any = 0, tally = {}, soft = 0;
    var did = function (p) { return p.pos === 'GK' && p.cs ? '무실점 ' + p.cs + '경기' : [p.g ? p.g + '골' : '', p.a ? p.a + '도움' : ''].filter(Boolean).join(' ') || (p.cs ? '무실점 ' + p.cs + '경기' : p.c ? p.c + '경기' : ''); };
    var face = function (mo, p, tag, note, cls) { any++;
      return '<' + tag + ' class="' + cls + '">' + photo(p, 'pm-k-f') + '<em>' + mo + '월</em><span><b title="' + esc(p.n) + '">' + short(p) + '</b><strong>' + (+p.r).toFixed(2) + '</strong><small>' + esc(note) + '</small></span></' + tag.split(' ')[0] + '>'; };
    var h = order(season).map(function (mo) {
      var k = row[mo], ym = ymOf(season, mo), p;
      if (k) { p = s[k].win; var n = pmName(p); (tally[n] = tally[n] || [0, p])[0]++; return face(mo, p, 'button type="button" data-pm-show="' + k + '" title="' + esc(p.n + ' 포스터 보기') + '"', did(p), 'win'); }
      if (ym && ym === cur && (p = (month(d, ym) || {}).win)) return face(mo, p, 'div title="이달 마지막 경기 뒤에 정해져요"', '지금 1위', 'now');
      if (ym && (p = mvpOf(d, ym))) { soft++; return face(mo, p, 'div title="공식 상이 아니라 그달 팀 평점 1위예요"', '그달 평점 1위', 'mvp'); }
      return '<div><em>' + mo + '월</em></div>';
    }).join('');
    if (!any) return '';
    var most = Object.keys(tally).filter(function (n) { return tally[n][0] > 1; }).sort(function (a, b) { return tally[b][0] - tally[a][0]; }), hi = most.length ? tally[most[0]][0] : 0;
    most = most.filter(function (n) { return tally[n][0] === hi; }).map(function (n) { return Y.lastName(n) || n; });
    var line = hi ? most.slice(0, 3).join(', ') + ' ' + hi + '번' + (most.length > 1 ? '씩' : '') + ' 수상' : Object.keys(tally).length ? '' : soft ? '아직 받은 상이 없어서 그달 팀 평점 1위를 보여 드려요' : '아직 받은 상이 없어요';
    return '<h3>이달의 선수<small>' + esc([season, line].filter(Boolean).join(' · ')) + '</small></h3><div class="pm-k">' + h + '</div>';
  }
  function leaderHtml(d, ym) {
    var rows = leaders(d, ym);
    if (!rows.length) return '';
    return '<section class="pm-lead"' + paint() + '><h2>' + (+ym.slice(5)) + '월 기록 리더 <small>' + esc(d.club) + ' · 공식 경기</small></h2>' +
      '<div class="pm-lead-g">' + rows.map(function (p) {
        return '<div class="pm-lc">' + photo(p, 'pm-l-fig') + '<b title="' + esc(p.n) + '">' + short(p) + '</b><small>' +
          p.label + '</small><strong>' + esc(p.value) + (p.key === 'km' ? ' km' : '') + '</strong></div>';
      }).join('') + '</div></section>';
  }
  function ranking(d, stat, auto) {
    var top = lgTop(d, stat), rows = top.rows, keys = ['g', 'a', 'kp', 'tk', 'r'];
    if (!rows.length && auto) { var first = keys.find(function (k) { return lgTop(d, k).rows.length; }); if (first) { top = lgTop(d, first); rows = top.rows; } }   // room-audit-1226: 빈 항목으로 열리지 않게
    if (!rows.length && !keys.some(function (k) { return lgTop(d, k).rows.length; })) return '';
    var hero = rows.find(function (r) { return r.us; }) || rows[0];
    return '<section class="pm-lg"' + paint() + '><div class="pm-lg-h"><h2>' + top.label + ' <small>' + top.title + '</small></h2><span>' +
      esc([d.season, top.league ? d.division : d.club].filter(Boolean).join(' · ')) + '</span></div>' +
      '<div class="pm-tabs" role="group" aria-label="순위 항목">' + keys.map(function (k) {
        return '<button type="button" data-pm-rank="' + k + '" aria-pressed="' + (top.key === k) + '">' + PM_LABEL[k] + '</button>';
      }).join('') + '</div>' + (hero ? '<div class="pm-lg-b"><ol>' + rows.map(function (r) {
        return '<li' + (r.us ? ' class="us"' : '') + '><i>' + ('0' + r.rank).slice(-2) + '</i><b title="' + esc(r.n) + '">' +
          short(r) + '</b><small>' + esc(r.team) + '</small><u>' + (top.key === 'r' ? r.value.toFixed(2) : esc(r.value)) + '</u></li>';
      }).join('') + '</ol><div class="pm-lg-art">' + photo(hero, 'pm-lg-fig') + '<strong>' + short(hero) + '</strong></div></div>' :
        '<p class="pm-no">이 항목의 기록이 아직 없어요.</p>') + '</section>';
  }
  Y.potm = Y.mods.potm = { lead: lead, month: month, leaders: leaders, lgTop: lgTop, isLast: isLast, months: months, cup: cup,
    home: home, records: records, chip: chip, triple: triple, recap: recap, line: line, embed: embed, screen: screen,
    poster: poster, candidates: candidates, shelf: shelf, ranking: ranking, leaderHtml: leaderHtml };
})(window.YG);
