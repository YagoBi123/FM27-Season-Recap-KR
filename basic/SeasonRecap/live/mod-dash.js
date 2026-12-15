/* dpl · Optional dashboard. No timers, observers or FM calls. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || !Y.mods || Y.mods.dash) return;
  // dash-look: own small sheet, loaded once with this module (not at app start).
  try { if (!document.getElementById('dashCss')) { var l = document.createElement('link'); l.id = 'dashCss'; l.rel = 'stylesheet'; l.href = '/v6-dash.css?b=' + encodeURIComponent(window.BUILD_TAG || (Y.state && Y.state.data && Y.state.data.version) || '1'); document.head.appendChild(l); } } catch (e) { }
  function paused(d) {
    var m = d && d.liveMatch && d.liveMatch.match;
    return !d || !!(m && m.live && !m.done) || !!(Y.matchOn && Y.matchOn());
  }
  // Module arrival can follow a tab switch. Fill only the placeholder that requested it.
  var dashSeq = 0;
  function deferPart(d, name, draw) {
    if (paused(d) || !Y.loadMod || typeof document === 'undefined') return '';
    var id = 'dash-slot-' + (++dashSeq);
    Y.loadMod(name, function () {
      var slot = document.getElementById(id);
      if (slot) slot.outerHTML = paused(d) ? '' : draw();
    });
    return '<span id="' + id + '"></span>';
  }
  function ready(done) {
    if (Y.matchOn && Y.matchOn()) return;
    if (!Y.mods.tale) return Y.loadMod('tale', function () { if (Y.mods.tale) ready(done); });
    if (!Y.coHist) return Y.loadMod('cohist', function () { if (Y.coHist) done(); });
    done();
  }
  function marks(d, p) {
    var t = Y.mods.tale, calculator = t && (t.chases || (t._ && t._.chases));
    if (!p || !calculator || paused(d)) return [];
    return calculator(d, p);
  }
  function estimated(d, p, row, gap) {
    var metric = row.id.slice(1), n = Math.ceil(gap * p.apps / p[metric]);
    if (!(gap > 0 && p.apps >= 3 && p[metric] > 0 && n > 0)) return '';
    var start = Date.parse(d.gameDate), days = (d.next || []).filter(function (g) {
      return g && g.date && Date.parse(g.date) > start && !/친선|friendl/i.test(g.comp || '');
    }).map(function (g) { return Date.parse(g.date); }).sort(function (a,b) { return a-b; });
    // Use scheduled dates first. Extrapolate from completed fixtures only for career marks.
    var dates = (d.recent || []).filter(function (g) { return g && g.res && !/친선|friendl/i.test(g.comp || '') && Date.parse(g.date) <= start; })
      .map(function (g) { return Date.parse(g.date); }).sort(function (a,b) { return b-a; }).slice(0, 12);
    var target = days[n - 1], span = +(d.status || {}).played + +(d.status || {}).remaining;
    if (!target && row.id[0] !== 's' && dates.length >= 3) {
      var stride = (dates[0] - dates[dates.length - 1]) / (dates.length - 1);
      if (stride >= 864e5) target = (days[days.length - 1] || start) + (n - days.length) * stride;
    }
    if (!(target > start && target - start <= 365 * 864e5) || (span > 0 && n > span)) return '';
    return ' · 이 페이스면 ' + new Date(target).toISOString().slice(0, 10) + '쯤';
  }
  function chase(d, p) {
    if (paused(d) || !p || !p.name) return '';
    if (!Y.mods.tale) return deferPart(d, 'tale', function () { return Y.mods.tale ? chase(d,p) : ''; });
    var parts = marks(d, p).filter(function (c) { return c.id !== 'capps'; }).map(function (c) {
      var gap = c.rec - c.now, txt;
      if (c.kind === 'own') txt = c.tie ? '공동 선두' : '기록 보유 중';
      else if (c.kind === 'milestone') txt = gap ? gap + c.u + ' 남음' : '달성';
      else if (c.rank) txt = '공동 ' + c.to + '위까지 ' + gap + c.u;
      else txt = gap < 0 ? '기록 경신' : gap === 0 ? '기록 동률' : '동률까지 ' + gap + c.u;
      return '<div data-k="' + c.id + '"><span>' + Y.esc(c.t) + (c.rank ? (c.tie ? ' 공동 ' : ' ') + c.rank + '위' : '') + '</span>'
        + '<meter min="0" max="' + c.rec + '" value="' + Math.min(c.now, c.rec) + '" aria-label="' + Y.esc(c.t) + '"></meter>'
        + '<b>' + c.now + c.u + ' · ' + txt + '</b><small>' + (c.holder && c.kind !== 'own' ? Y.esc(c.holder) + ' ' + c.rec + c.u : '')
        + estimated(d, p, c, gap) + '</small></div>';
    }).join('');
    return parts ? '<section class="dp-chase"><h3>구단 기록까지 <small>야고비에 남은 기록 기준</small></h3>' + parts + '</section>' : '';
  }
  function yearOf(s) { return parseInt(s, 10) || 0; }
  function atRound(d, n) {
    var row = ((d.chart || {}).rounds || []).find(function (g) { return g && +g.round === n; });
    return row && +row.pos > 0 ? +row.pos : null;
  }
  var cmpCache = new WeakMap();
  function comparison(d) {
    if (paused(d) || !Y.coHist || !d.club || !d.season) return null;
    var st = d.status || {}, n = +st.played;
    if (st.played != null && !(n >= 3)) return null;
    var recent = (d.recent || [])[0] || {};
    var key = [d.career, d.club, d.season, d.gameDate, n, st.points, st.goalsFor, st.goalsAgainst,
      st.position, recent.date, recent.res, (d.seasonLines || []).length, !!d.seasonComplete].join('|');
    var cached = cmpCache.get(d); if (cached && cached.key === key) return cached.value;
    // recordMatches can persist a result. For past recaps read the saved log without touching it.
    var archived = Y.state && Y.state.data && Y.state.data !== d;
    var log = archived ? Y.loadJson(Y.careerKey(d, 'matchlog'), []) : Y.recordMatches(d);
    var c = Y.coHist.lastYear(d, log);
    if (c && n && c.n !== n) c = null; // partial history is not a season from round one
    var prev = yearOf(d.season) - 1;
    function prior(x) { return x && x.club === d.club && yearOf(x.season) === prev; }
    var last = (d.seasonLines || []).find(prior), snap;
    // A recap archive may be large. Read it only to fill an actual gap and never retain the snapshot.
    if ((!c && !last) || (c && !c.before.pos && !(last && +last.played === c.n && +last.pos > 0)))
      snap = (Y.loadJson(Y.careerKey(d, 'rvsnaps'), []) || []).find(prior);
    var sd = snap && snap.d, ss = sd && sd.status;
    if (!last && ss) last = { season: snap.season, played: ss.played, points: ss.points, gf: ss.goalsFor, ga: ss.goalsAgainst, pos: ss.position, division: sd.division };
    // With recap-only data, final table totals are comparable ONLY at the same number of matches.
    if ((!c || d.seasonComplete) && last && n >= 3 && +last.played === n && last.points != null && st.points != null)
      c = { n: n, prev: last.season, before: { points: last.points, gf: last.gf, ga: last.ga, pos: last.pos }, now: { points: st.points, gf: st.goalsFor, ga: st.goalsAgainst } };
    if (c) {
      c.now.pos = c.now.pos || atRound(d, c.n) || (n === c.n && +st.position > 0 ? +st.position : null);
      c.before.pos = c.before.pos || (sd && atRound(sd, c.n)) || (last && +last.played === c.n && +last.pos > 0 ? +last.pos : null);
      var a = (last && last.division) || c.before.comp, b = d.division || c.now.comp;
      c.changed = !!(a && b && a !== b);
    }
    cmpCache.set(d, { key: key, value: c });
    return c;
  }
  function lastYear(d) {
    if (paused(d)) return '';
    if (!Y.coHist) return deferPart(d, 'cohist', function () { return Y.coHist ? lastYear(d) : ''; });
    var c = comparison(d); if (!c) return '';
    var items = [['points', '승점'], ['gf', '득점'], ['ga', '실점'], ['pos', '순위']].map(function (item) {
      var k = item[0], a = c.before[k], b = c.now[k], diff = b - a;
      if (a == null || b == null || !isFinite(diff) || (k === 'pos' && !(a > 0 && b > 0))) return '';
      var good = k === 'pos' || k === 'ga' ? diff < 0 : diff > 0, up = k === 'pos' ? diff < 0 : diff > 0;
      return '<span data-k="' + k + '" data-good="' + (diff === 0 ? 'same' : good ? '1' : '0') + '" title="작년 ' + (+a) + '">'
        + item[1] + ' <b>' + (+b) + (k === 'pos' ? '위' : '') + '</b> <em>' + (diff ? (up ? '▲' : '▼') + Math.abs(diff) : '–') + '</em></span>';
    }).join('');
    return items ? '<div class="dy-row"><strong>작년 이맘때와 비교</strong> <small>' + Y.esc(c.prev) + ' · 리그 ' + c.n + '경기 기준' + (c.changed ? ' · 리그 변경' : '') + '</small> ' + items + '</div>' : '';
  }
  function recap(d, fallback) {
    if (paused(d) || !d.club) return [];
    var ly = comparison(d), lines = [];
    if (ly) {
      var diff = ly.now.points - ly.before.points;
      lines.push('작년보다 승점 ' + (diff > 0 ? '+' : '') + diff + ' · 리그 ' + ly.n + '경기 기준' + (ly.changed ? ' · 리그 변경' : ''));
    }
    var award = (d.clubAwards || []).find(function (a) { return a && a.winner && /MVP/i.test(a.name); });
    var p = award ? (d.squad || []).find(function (x) { return x && Y.cleanName(x.name) === Y.cleanName(award.winner); }) : fallback;
    if (p && !p.loanedOut && !p.joinedMid) {
      var best = marks(d, p).filter(function (e) { return e.rank; }).sort(function (a,b) { return a.rank - b.rank; })[0];
      if (best) lines.push('시즌 MVP ' + p.name + ' · 구단 ' + best.t + ' ' + (best.tie ? '공동 ' : '') + best.rank + '위 (' + best.now + best.u + ')');
    }
    return lines;
  }
  function review(d, p) {
    if (paused(d)) return '';
    if (!Y.mods.tale) return deferPart(d, 'tale', function () { return Y.mods.tale ? review(d,p) : ''; });
    if (!Y.coHist) return deferPart(d, 'cohist', function () { return Y.coHist ? review(d,p) : ''; });
    return recap(d,p).map(function (line) { return '<p class="rvx-note dy-recap">' + Y.esc(line) + '</p>'; }).join('');
  }
  // D1 · snapshot.squad is the first team. FM's public strings are valueMax
  // in LiveHub and value (the displayed range) on older snapshots.
  function dpDay(v) {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return NaN;
    var t = Date.parse(v);
    return isFinite(t) && new Date(t).toISOString().slice(0, 10) === v ? t / 86400000 : NaN;
  }
  function dpId(p) {
    if (!p || p.id == null || p.loanedOut || p.firstTeam === false) return '';
    var id = String(p.id);
    return /^[a-z0-9_-]+$/i.test(id) && !(id in Object.prototype) && id !== '0' ? id : '';
  }
  function dpMaxText(p) {
    var range = typeof p.valueMax === 'string' && p.valueMax.trim() ? p.valueMax : p.value;
    if (typeof range !== 'string' || /^\s*[-–—]/.test(range)) return '';
    return range.split(/\s*(?:[-–—~～]|\bto\b)\s*/i).pop().trim();
  }
  function dpHistory(d) {
    var s = Y.loadJson(Y.careerKey(d, 'pval'), {});
    return s && typeof s === 'object' && !Array.isArray(s) ? s : {};
  }
  // Called by the existing FM date tick only. Neither opening a drawer nor
  // rendering a chart may append a sample.
  function valueTick(d) {
    var lm = d && d.liveMatch && d.liveMatch.match;
    if (!d || !d.club || !Array.isArray(d.squad) || !d.squad.length || (lm && lm.live && !lm.done) || (Y.matchOn && Y.matchOn())) return;
    var now = dpDay(d.gameDate);
    if (!isFinite(now)) return;
    var s = dpHistory(d), changed = false;
    d.squad.forEach(function (p) {
      var id = dpId(p); if (!id) return;
      var pts = Array.isArray(s[id]) ? s[id] : [], last = pts[pts.length - 1];
      if (last && now - dpDay(last[0]) < 7) return;
      var str = dpMaxText(p); if (!str) return;
      // Preserve Korean compounds like 1억 5천만 원 in the display unit.
      var v = Y.parseMoney(str.replace(/([0-9.,]+)\s*천\s*만/g, function (_, n) { return (+n.replace(/,/g, '') * 1000) + '만'; }));
      if (!(v > 0 && isFinite(v))) return;
      s[id] = pts.slice(-59).concat([[d.gameDate, v]]);
      changed = true;
    });
    if (changed) Y.saveJson(Y.careerKey(d, 'pval'), s);
  }

  // Same order, weights, missing-attribute treatment and midpoint rounding as
  // PlayerAttributes.FaceStats. Only seasonGrowth's first visible snapshot.
  var dpField = [
    { Acceleration: .45, Pace: .55 }, { Finishing: .45, LongShots: .2, Composure: .2, Movement: .15 },
    { Passing: .5, Vision: .3, Crossing: .2 }, { Dribbling: .35, FirstTouch: .25, Technique: .2, Agility: .1, Balance: .1 },
    { Tackling: .3, Marking: .3, Positioning: .2, Anticipation: .1, Heading: .1 },
    { Strength: .35, Stamina: .3, JumpingReach: .2, Aggression: .15 }
  ];
  var dpKeeper = [
    { Reflexes: .5, Agility: .3, OneOnOnes: .2 }, { Handling: .7, AerialReach: .3 },
    { Kicking: .6, Throwing: .4 }, { Reflexes: .75, OneOnOnes: .25 }, { Acceleration: .5, Pace: .5 },
    { Positioning: .4, CommandOfArea: .35, Decisions: .25 }
  ];
  function dpFirst(attrs, keeper) {
    if (!attrs || Object.keys(attrs).filter(function (k) { return attrs[k] >= 1 && attrs[k] <= 20; }).length < 16) return null;
    return (keeper ? dpKeeper : dpField).map(function (parts) {
      var sum = 0, weights = 0;
      Object.keys(parts).forEach(function (k) {
        if (attrs[k] >= 1 && attrs[k] <= 20) { sum += attrs[k] * parts[k]; weights += parts[k]; }
      });
      var v = Math.max(20, Math.min(97, 25 + (weights ? sum / weights : 10) * 3.6));
      return v % 2 === .5 ? Math.floor(v) : Math.round(v);
    });
  }
  function dpValidStats(s) {
    return Array.isArray(s) && s.length === 6 && s.every(function (v) { return Number.isFinite(v) && v >= 0 && v <= 99; });
  }
  function dpRadar(d, p, squad) {
    if (!dpValidStats(p.stats) || !Y.radarSvg || !Y.statNames) return '';
    var growth = Y.seasonGrowth && Y.seasonGrowth(d, p), first = growth && dpFirst(growth.first, p.keeper);
    var base = first, label = first ? (growth.full ? '시즌 시작' : '처음 기록') + (growth.since ? ' · ' + growth.since : '') : '';
    if (!first) {
      var same = squad.filter(function (x) { return x && dpValidStats(x.stats) && !!x.keeper === !!p.keeper; });
      if (same.length >= 3) {
        base = p.stats.map(function (_, i) { return Math.round(same.reduce(function (sum, x) { return sum + x.stats[i]; }, 0) / same.length); });
        label = '팀 ' + (p.keeper ? '골키퍼' : '필드 선수') + ' 평균';
      }
    }
    return '<section class="dp-radar" data-base="' + (first ? 'first' : base ? 'team' : 'none') + '"><h3>능력치 6갈래'
      + (p.card > 0 ? '<small>카드 OVR ' + Y.esc(p.card) + '</small>' : '') + '</h3>'
      + Y.radarSvg(p.stats, base, p.keeper ? Y.statNames.keeper : Y.statNames.field)
      + '<div class="pd-legend"><span><i class="me"></i>지금</span>' + (base ? '<span><i class="avg"></i>' + Y.esc(label) + '</span>' : '') + '</div></section>';
  }
  function dpHero(d, p, squad, months) {
    var esc = Y.esc, chips = [];
    if (p.injured) chips.push('부상');
    if (p.loanedIn) chips.push('임대' + (p.loanFrom ? ' · ' + p.loanFrom : ''));
    if (months.length) chips.push(+months[0].month.slice(5) + '월 이달의 선수');
    var rated = squad.filter(function (x) { return x && x.apps >= 3 && x.rating > 0; }).sort(function (a, b) { return b.rating - a.rating; });
    var rank = Y.pdRankLabel && Y.pdRankLabel(squad, p, rated.indexOf(p) + 1);
    if (rank && rank !== '시즌 평균 평점') chips.push(rank.replace(' · 시즌 평균 평점', ''));
    var facts = [['나이', p.age > 0 ? p.age + '세' : ''], ['주발', p.foot], ['주급', p.wageText], ['계약', !p.loanedIn && p.contract]];
    var info = facts.filter(function (row) { return row[1]; }).map(function (row) { return '<dt>' + row[0] + '</dt><dd>' + esc(row[1]) + '</dd>'; }).join('');
    return '<section class="dp-hero"><small>' + [d.club, p.pos || p.bestPos].filter(Boolean).map(esc).join(' · ') + '</small>'
      + (p.number != null ? '<strong class="dp-no">#' + esc(p.number) + '</strong>' : '') + '<h2>' + esc(p.name) + '</h2>'
      + chips.map(function (s) { return '<span class="tag">' + esc(s) + '</span>'; }).join('')
      + (Y.faceHtml ? Y.faceHtml(/^\d+$/.test(p.id) ? p.id : null, p.name, 'pd-face', 'me') : '') + (info ? '<dl>' + info + '</dl>' : '')
      + '<button type="button" class="ghost sm cmp-add2" data-cmpadd="' + esc(p.name) + '" title="다른 팀 선수나 우리 선수와 나란히 비교해요">⚖️ 비교에 담기</button></section>';
  }
  function dpKpis(d, p) {
    var rt = p.rating > 0 && p.rating <= 10, cells = '', rings = '';
    [['apps', '출전'], ['goals', '골'], ['assists', '도움'], ['rating', '평균 평점']].forEach(function (row) {
      var key = row[0], v = p[key];
      if (!Number.isFinite(v) || v < 0 || (key === 'rating' && !rt)) return;
      cells += '<div data-k="' + key + '"><span>' + row[1] + '</span><b>' + (key === 'rating' ? Y.rtChip(v, true) : Y.num(v)) + '</b></div>';
    });
    function add(k, label, ratio, text, tip) {
      var pct = Math.round(ratio * 100);
      rings += '<div class="dp-ring" style="--p:' + pct + '" data-k="' + k + '" data-pct="' + pct + '" data-ratio="' + ratio.toFixed(4) + '" title="' + Y.esc(tip) + '">'
        + '<meter min="0" max="100" value="' + pct + '" aria-label="' + label + '">' + pct + '%</meter><b>' + text + '</b><span>' + label + '</span></div>';
    }
    if (p.apps > 0 && Number.isFinite(p.starts) && p.starts >= 0 && p.starts <= p.apps)
      add('start', '선발 비율', p.starts / p.apps, Math.round(p.starts * 100 / p.apps) + '%', p.apps + '경기 중 ' + p.starts + '경기 선발');
    if (rt) add('rt', '평균 평점', p.rating / 10, Y.num(p.rating, 2), '10점 만점');
    // LiveHub exposes joined, not a renewal date. Never present the parent
    // club's contract as remaining loan time.
    var start = dpDay(p.contractStart || p.joined), now = dpDay(d.gameDate), end = dpDay(p.contract);
    if (!p.loanedIn && !p.loanedOut && start <= now && now <= end && end > start)
      add('ctr', p.contractStart ? '계약 남음' : '계약 남음 · 입단일 기준', (end - now) / (end - start), (end - now) + '일', (p.contractStart || p.joined) + ' ~ ' + p.contract);
    return (cells ? '<section class="dp-kpi"><h3>이번 시즌</h3>' + cells + '</section>' : '') + (rings ? '<div class="dp-rings">' + rings + '</div>' : '');
  }
  function dpSame(p, x) {
    if (!x) return false;
    if (p.id != null && x.id != null) return String(p.id) === String(x.id);
    return Y.cleanName(p.name) === Y.cleanName(x.n || x.name || x.player || '');
  }
  function dpGames(d, p) {
    var rows = [];
    ((Y.perfAll && Y.perfAll(d) || {}).games || []).forEach(function (g) {
      if (!g || g.multi || (g.date && d.gameDate && g.date > d.gameDate)) return;
      var x = (g.ps || []).find(function (q) { return dpSame(p, q); });
      if (x) rows.push({ g: g, x: x });
    });
    return rows;
  }
  function dpBars(rows) {
    var recent = rows.slice(0, 12).filter(function (row) {
      return row.x.r > 0 && row.x.r <= 10 && /^[WDL]$/.test(row.g.res) && row.g.opp;
    });
    var bars = recent.reverse().map(function (row) {
      var g = row.g, x = row.x;
      var goals = Number.isFinite(x.g) && x.g > 0 ? x.g : 0, rating = Y.num(x.r, 1);
      var opp = Array.from(String(g.opp).trim()).slice(0, 3).join('').toUpperCase();
      var tip = [g.date, g.opp, { W: '승', D: '무', L: '패' }[g.res], '평점 ' + rating, goals + '골'].filter(Boolean).join(' · ');
      return '<li data-res="' + g.res + '" data-rating="' + (+x.r) + '" data-goals="' + goals + '" title="' + Y.esc(tip) + '"><b>' + rating + '</b>'
        + '<meter min="0" max="10" value="' + (+x.r) + '" aria-label="' + Y.esc(tip) + '">' + rating + '</meter>'
        + (goals ? '<em>' + goals + '골</em>' : '') + '<small>' + Y.esc(opp) + '</small></li>';
    }).join('');
    return bars ? '<section class="dp-bars"><h3>최근 ' + recent.length + '경기 평점</h3><ol>' + bars + '</ol></section>' : '';
  }
  function dpEvents(d, p, rows, months) {
    var events = [];
    function put(day, text) { if (isFinite(day)) events.push({ day: day, text: text }); }
    (d.awards || []).forEach(function (a) {
      if (a && Y.cleanName(a.winner) === Y.cleanName(p.name) && /이달의 선수|player of the month/i.test(a.name)) put(dpDay(a.date), '이달의 선수');
    });
    rows.forEach(function (r) { if (r.x.g >= 3) put(dpDay(r.g.date), '해트트릭'); });
    (d.market && d.market.arrivals || []).forEach(function (t) { if (dpSame(p, t)) put(dpDay(t.date), t.loan ? '임대 합류' : '이적'); });
    months.forEach(function (m) {
      var end = Date.UTC(+m.month.slice(0, 4), +m.month.slice(5), 0) / 86400000;
      put(end, '이달의 선수');
    });
    return events;
  }
  function dpValues(d, p, rows, months) {
    var id = dpId(p), today = dpDay(d.gameDate);
    if (!id || !isFinite(today) || !Y.loadJson || !Y.careerKey) return '';
    var raw = dpHistory(d)[id], pts = Array.isArray(raw) ? raw.filter(function (z) {
      return Array.isArray(z) && dpDay(z[0]) <= today && Number.isFinite(z[1]) && z[1] > 0;
    }).slice(-60) : [];
    if (pts.length < 2) return '<p class="dp-val">이적 시세는 주마다 쌓여요</p>';
    var events = dpEvents(d, p, rows, months), values = pts.map(function (z) { return z[1]; });
    var min = Math.min.apply(null, values), max = Math.max.apply(null, values), start = dpDay(pts[0][0]), last = pts[pts.length - 1];
    var span = dpDay(last[0]) - start; if (span <= 0) return '';
    var unit = (dpMaxText(p).match(/[£€$¥₩원]/) || [''])[0], line = [];
    function amount(v) { return unit === '원' ? Y.num(v) + '원' : unit + Y.num(v); }
    var marks = pts.map(function (z) {
      var day = dpDay(z[0]), x = (10 + 380 * (day - start) / span).toFixed(1), y = max === min ? '54' : (88 - 68 * (z[1] - min) / (max - min)).toFixed(1);
      line.push(x + ',' + y);
      var e = events.find(function (ev) { return day >= ev.day && day - ev.day < 7; });
      var title = z[0] + ' · ' + amount(z[1]) + (e ? ' · ' + e.text : '');
      return '<g data-date="' + z[0] + '" data-value="' + z[1] + '"' + (e ? ' data-event="' + e.text + '"' : '') + '><title>' + Y.esc(title) + '</title>'
        + '<circle cx="' + x + '" cy="' + y + '" r="' + (e ? 4 : 2) + '"/>'
        + (e ? '<text x="' + x + '" y="' + (+y - 7) + '" text-anchor="' + (x < 65 ? 'start' : x > 335 ? 'end' : 'middle') + '">' + e.text + '</text>' : '') + '</g>';
    }).join('');
    return '<section class="dp-val"><h3>이적 시세 변화 <small>공개 범위 상한</small></h3><strong>' + Y.esc(amount(last[1])) + '</strong>'
      + '<svg viewBox="0 0 400 100" role="img" aria-label="주간 이적 시세 상한"><polyline fill="none" stroke="currentColor" points="' + line.join(' ') + '"/>' + marks + '</svg>'
      + '<small>' + pts[0][0] + ' ~ ' + last[0] + '</small></section>';
  }
  function profile(d, p) {
    if (!d || !p || !p.name) return '';
    var squad = (d.squad || []).filter(Boolean), rows = dpGames(d, p);
    var months = (d.months || []).filter(function (m) {
      return m && !m.current && /^\d{4}-(0[1-9]|1[0-2])$/.test(m.month) && m.month < String(d.gameDate || '').slice(0, 7)
        && Y.monthMvp && dpSame(p, Y.monthMvp(m));
    });
    return '<div class="dp-board">' + dpHero(d, p, squad, months) + dpKpis(d, p) + dpRadar(d, p, squad)
      + dpBars(rows) + dpValues(d, p, rows, months) + (chase(d, p) || '') + '</div>';
  }
  // D2 · Everything below is fed by one filed match and the corresponding viz record.
  function daNum(n) { return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null; }
  function daList(a) { return Array.isArray(a) ? a : []; }
  function daEsc(s) { return Y.esc(s == null ? '' : String(s)); }
  function daViz(d, id) {
    if (!id) return {};
    try {
      var v = Y.mods && Y.mods.viz;
      if (v && v.rec) return v.rec(d, id) || {};
      // The analysis tab can open before mod-viz. Do not write a second cache.
      return ((Y.loadJson(Y.careerKey(d, 'viz'), {}) || {}).m || {})[id] || {};
    } catch (e) { return {}; }
  }
  function daPhase(a) {
    return daList(a).filter(function (p) {
      return p && daNum(p[0]) != null && daNum(p[2]) != null && daNum(p[3]) != null && p[2] <= 1 && p[3] <= 1 && p[5] !== 0;
    }).slice(0, 11);
  }
  // ExtrasOf stores positive entries only. A field missing for *all* players is not a measured zero.
  function daExtra(p, k) {
    var x = daNum((p.x || {})[k]);
    if (x != null) return x;
    return daNum(p[{ ProgressivePasses: 'prog', OpenPlayFinalThirdPasses: 'finalThirdPasses', ClearCutChances: 'clearCutChances' }[k]]);
  }
  function daTeam(r, v, us, home) {
    var s = (home ? r.hStats : r.aStats) || {}, name = (home ? r.home : r.away) || (us ? '우리' : '상대');
    var men = daList(home ? r.hMen : r.aMen).filter(function (p) { return p && (p.rating != null || p.passes != null || p.keyPasses != null || p.x || p.tackles != null); });
    var k = us ? 'us' : 'op', pos = us ? (v.pos || {}) : (v.op || {}), t = (v.zones || {})[k];
    var thirds = daList(t).length === 3 && t.every(function (n) { return daNum(n) != null; }) ? t : null;
    var shots = daList((v.shots || {})[k]).filter(function (q) {
      return q && Number.isInteger(q[0]) && q[0] >= 1 && q[0] <= 13 && Number.isInteger(q[1]) && q[1] >= 0;
    });
    var big = daNum(s.ClearCutChances), extra = men.map(function (p) { return daExtra(p, 'ClearCutChances'); }).filter(function (x) { return x != null; });
    if (big == null && extra.length) big = extra.reduce(function (a, b) { return a + b; }, 0);
    var map = daPhase(pos.pas);
    if (!map.length) map = daPhase(us ? pos.all : pos.att);
    return { k: k, name: name, c: us ? '#ffbd26' : '#69b0ff', s: s, men: men, big: big, thirds: thirds, shots: shots,
      flip: us && !!v.my, map: map, links: daList(us ? v.links : pos.links) };
  }
  function daSum(t, fields) {
    if (!t.men.length) return null;
    var n = 0;
    for (var p of t.men) for (var f of fields) {
      var v = daNum(p[f]); if (v == null) return null;
      n += v;
    }
    return n;
  }
  function daPPDA(t, other) {
    var actions = daSum(t, ['tackles', 'interceptions', 'fouls']), passes = daSum(other, ['passes']);
    return actions > 0 && passes != null ? passes / actions : null;
  }
  function daTop(teams) {
    var list = [];
    teams.forEach(function (t) {
      t.men.forEach(function (p) {
        var name = t.k === 'op' && p.no != null ? '#' + p.no : (p.name || (p.no != null ? '#' + p.no : ''));
        if (name && daNum(p.keyPasses) != null) list.push({ t: t, name: name, key: p.keyPasses,
          prog: daExtra(p, 'ProgressivePasses'), final: daExtra(p, 'OpenPlayFinalThirdPasses') });
      });
    });
    var prog = list.some(function (q) { return q.prog != null; });
    var final = !prog && list.some(function (q) { return q.final != null; });
    var label = prog ? '전진 패스 + 키 패스' : final ? '키 패스 + 공격 3분의 1 패스' : '키 패스';
    list.forEach(function (q) {
      q.a = prog ? (q.prog || 0) : q.key;
      q.b = prog ? q.key : final ? (q.final || 0) : null;
      q.total = q.a + (q.b || 0);
    });
    list = list.filter(function (q) { return q.total > 0; }).sort(function (a, b) { return b.total - a.total || b.key - a.key; });
    return { label: label, list: list.slice(0, 10) };
  }
  function daModel(d, r) {
    var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, id = r.id || [r.date, r.home, r.away].join('|');
    var v = daViz(d, id), u = daTeam(r, v, true, mh), o = daTeam(r, v, false, !mh);
    var a = u.s, b = o.s, rows = [], tilt = null, say = '';
    function row(k, label, l, r, digits, suffix) {
      if (daNum(l) == null || daNum(r) == null) return;
      rows.push({ k: k, label: label, l: l.toFixed(digits) + (suffix || ''), r: r.toFixed(digits) + (suffix || '') });
    }
    row('pos', '점유율', a.TotalPossession, b.TotalPossession, 0, '%');
    if (u.thirds && o.thirds && u.thirds[2] + o.thirds[2] > 0) {
      tilt = Math.round(100 * u.thirds[2] / (u.thirds[2] + o.thirds[2]));
      row('tilt', '필드 틸트≈', tilt, 100 - tilt, 0, '%');
      say = '공격 3분의 1 패스 성공은 우리 ' + u.thirds[2] + '회, 상대 ' + o.thirds[2] + '회로 우리 비중은 ' + tilt + '%였어요.';
    }
    row('ppda', 'PPDA≈', daPPDA(u, o), daPPDA(o, u), 1);
    row('target', '유효 슈팅', a.ShotsOnTarget, b.ShotsOnTarget, 0);
    row('big', '큰 찬스', u.big, o.big, 0);
    row('xg', 'xG', a.ExpectedGoals, b.ExpectedGoals, 2);
    var top = daTop([u, o]), lead = top.list[0];
    if (!say && daNum(a.ExpectedGoals) != null && daNum(b.ExpectedGoals) != null)
      say = '기대 득점은 우리 ' + a.ExpectedGoals.toFixed(2) + '골, 상대 ' + b.ExpectedGoals.toFixed(2) + '골이었어요.';
    if (!say && lead) say = lead.t.name + ' ' + lead.name + ' 선수가 ' + top.label + ' ' + lead.total + '회로 가장 많았어요.';
    if (!say && rows.length) say = rows[0].label + ' 기록은 우리 ' + rows[0].l + ', 상대 ' + rows[0].r + '였어요.';
    var flow = '';
    if (daList(r.pts).length >= 3 && Y.mcFlow) {
      try { flow = Y.mcFlow(r, r.pts, mh, r.ev, true) || ''; } catch (e) { flow = ''; }
    }
    var goals = daNum(mh ? r.hs : r.as), conceded = daNum(mh ? r.as : r.hs);
    var score = goals != null && conceded != null ? goals + '–' + conceded : '';
    if (!say && score) say = u.name + ' 기준 ' + score + '로 마쳤어요.';
    if (!say && (u.shots.length || o.shots.length)) {
      var team = u.shots.length ? u : o, peak = team.shots.reduce(function (a, b) { return a[1] >= b[1] ? a : b; });
      if (peak[1]) say = team.name + '의 슈팅이 가장 많았던 구역은 ' + DA_ZONES[peak[0]-1][0] + '(' + peak[1] + '회)였어요.';
    }
    var pos = v.src === 'fm' ? v.pos || {} : {};
    return { id: id, us: u, op: o, rows: rows, top: top, say: say, flow: flow, score: score,
      date: [r.comp, r.date].filter(Boolean).join(' · '), att: daPhase(pos.att), def: daPhase(pos.def) };
  }
  // The same scaled geometry is used on the board and on the downloadable pitch.
  function daText(x, y, size, txt, color, anchor) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="700" text-anchor="' + (anchor || 'middle') + '" fill="' + (color || '#fff') + '">' + daEsc(txt) + '</text>';
  }
  function daGrass() {
    return '<rect width="320" height="200" rx="4" fill="#152f26"/><g fill="none" stroke="#adc9bd" stroke-opacity=".44">'
      + '<rect x="2" y="2" width="316" height="196"/><path d="M160 2V198M2 44H50V156H2M318 44H270V156H318M2 76H18V124H2M318 76H302V124H318"/><circle cx="160" cy="100" r="27"/></g>';
  }
  function daSvg(body, label) {
    return '<svg viewBox="0 0 320 200" role="img" aria-label="' + daEsc(label) + '">' + daGrass() + body + '</svg>';
  }
  function daDraw(t, phase, large) {
    var net = !phase, ps = phase || t.map, by = new Map(), pairs = new Map(), max = 1;
    if (ps.length < 2 || (net && !t.links.length)) return '';
    ps.forEach(function (p) {
      var m = t.men.find(function (q) { return q.no === p[0]; }) || t.men.find(function (q) { return q.name && q.name === p[1]; });
      var n = net && m ? daNum(m.passes) : null;
      var x = p[2], y = t.flip ? 1 - p[3] : p[3];
      if (t.k === 'op') { x = 1 - x; y = 1 - y; }
      var tag = p[1] || (m && m.name) || '';
      by.set(p[0], { no: p[0], name: tag, n: n, x: Math.round((large ? 38 : 14) + x * (large ? 918 : 292)), y: Math.round((large ? 143 : 15) + y * (large ? 343 : 170)) });
      if (n != null) max = Math.max(n, max);
    });
    if (net) t.links.forEach(function (link) {
      if (!link || !by.has(link[0]) || !by.has(link[1]) || link[0] === link[1]) return;
      var k = Math.min(link[0], link[1]) + '-' + Math.max(link[0], link[1]), old = pairs.get(k);
      var size = daNum(link[3]), color = Math.min(1, daNum(link[2]) || 0);
      if (size != null && size > 1) size = null;
      var strength = size == null ? color : size;
      if (strength > 0 && (!old || old.strength < strength))
        pairs.set(k, { a: by.get(link[0]), b: by.get(link[1]), size: size, strength: strength, color: color });
    });
    if (net && !pairs.size) return '';
    var body = Array.from(pairs.values()).sort(function (a, b) { return b.strength - a.strength; }).slice(0, 14).reverse().map(function (e) {
      var w = e.size == null ? 1.7 : .7 + 5 * e.size;
      return '<line class="da-link"' + (e.size != null ? ' data-size="' + e.size + '"' : '') + ' x1="' + e.a.x + '" y1="' + e.a.y + '" x2="' + e.b.x + '" y2="' + e.b.y + '" stroke="' + t.c + '" stroke-width="' + (w * (large ? 2 : 1)).toFixed(2) + '" stroke-opacity="' + (.3 + .6 * e.color).toFixed(2) + '"/>';
    }).join('');
    by.forEach(function (p) {
      var radius = net && p.n != null ? 6.5 + 6 * Math.sqrt(p.n / max) : 8;
      var label = (p.name || '#' + p.no) + (p.n == null ? '' : ' · 패스 시도 ' + p.n + '회');
      body += '<g class="da-node" data-no="' + p.no + '"' + (p.n != null ? ' data-passes="' + p.n + '"' : '') + '><title>' + daEsc(label) + '</title>'
        + '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (radius * (large ? 1.75 : 1)).toFixed(2) + '" fill="#10151b" stroke="' + t.c + '" stroke-width="' + (large ? 3 : 2) + '"/>'
        + daText(p.x, p.y + (large ? 5 : 3.3), large ? 16 : 9, p.no);
      if (large && p.name) body += daText(Math.max(64, p.x), p.y + 35, 13, String((Y.lastName && Y.lastName(p.name)) || p.name).slice(0, 13));
      body += '</g>';
    });
    return body;
  }
  // Zone IDs follow FM's 13 Location* bindings. Cells are schematic, never shot coordinates.
  var DA_ZONES = [
    ['장거리',0,0,25,200], ['박스 밖 왼쪽 중앙',25,44,47,56], ['왼쪽 코너 플래그',92,0,28,44],
    ['박스 밖 오른쪽 중앙',25,100,47,56], ['오른쪽 코너 플래그',92,156,28,44], ['왼쪽 측면',25,0,67,44],
    ['오른쪽 측면',25,156,67,44], ['박스 안 왼쪽 근거리',95,44,25,32], ['박스 안 왼쪽 모서리',72,44,23,32],
    ['페널티 지점',72,76,30,48], ['박스 안 오른쪽 근거리',95,124,25,32], ['박스 안 오른쪽 모서리',72,124,23,32],
    ['골 에어리어',102,76,18,48]
  ];
  function daShots(t) {
    return t.shots.map(function (q) {
      var z = DA_ZONES[q[0]-1], x = 200 + z[1], y = z[2], n = q[1], xg = daNum(q[2]);
      if (t.k === 'op') { x = 320 - x - z[3]; y = 200 - y - z[4]; }
      var title = t.name + ' · ' + z[0] + ' · 슈팅 ' + n + '회' + (xg != null ? ' · xG ' + xg.toFixed(2) : '');
      return '<g class="da-zone" data-side="' + t.k + '" data-zone="' + q[0] + '" data-n="' + n + '"' + (xg == null ? '' : ' data-xg="' + xg + '"') + '><title>' + daEsc(title) + '</title>'
        + '<rect x="' + x + '" y="' + y + '" width="' + z[3] + '" height="' + z[4] + '" fill="' + t.c + '" fill-opacity="' + (n ? Math.min(.56, .13 + n * .07).toFixed(2) : '.03') + '" stroke="' + t.c + '" stroke-opacity=".45"/>'
        + (n ? daText(x + z[3]/2, y + z[4]/2 + 3, 10, n) : '') + '</g>';
    }).join('');
  }
  function daCard(cls, title, body, side) {
    return body ? '<section class="' + cls + '"' + (side ? ' data-side="' + side + '"' : '') + '><h4>' + daEsc(title) + '</h4>' + body + '</section>' : '';
  }
  function board(d, r) {
    if (!d || !r || r.live) return '';
    var m = daModel(d, r), u = m.us, o = m.op;
    function net(t) {
      var body = daDraw(t);
      return body ? daCard('da-net', '패스 연결 · ' + t.name, daSvg(body, t.name + ' 패스 연결'), t.k) : '';
    }
    function phase(p, k, label) {
      var body = daDraw(u, p);
      return body ? daCard(k, label, daSvg(body, label)) : '';
    }
    var shots = daShots(o) + daShots(u);
    var table = m.rows.length ? '<table><thead><tr><th>' + daEsc(u.name) + '</th><th>지표</th><th>' + daEsc(o.name) + '</th></tr></thead><tbody>'
      + m.rows.map(function (x) { return '<tr data-k="' + x.k + '"><td>' + x.l + '</td><th scope="row">' + x.label + '</th><td>' + x.r + '</td></tr>'; }).join('') + '</tbody></table>' : '';
    var top = m.top.list.length ? '<ol>' + m.top.list.map(function (x) {
      return '<li data-side="' + x.t.k + '" data-a="' + x.a + '"' + (x.b != null ? ' data-b="' + x.b + '"' : '') + '><span>' + daEsc(x.name) + '</span> <b>' + x.a + (x.b != null ? ' + ' + x.b : '') + '</b></li>';
    }).join('') + '</ol>' : '';
    var thirds = [u, o].map(function (t) {
      return t.thirds ? '<div data-side="' + t.k + '"><b>' + daEsc(t.name) + '</b>' + t.thirds.map(function (n, i) { return '<span data-third="' + i + '">' + ['수비','중앙','공격'][i] + ' <em>' + n + '</em></span>'; }).join('') + '</div>' : '';
    }).join('');
    var body = net(u) + daCard('da-shot', '슈팅 13구역 · 왼쪽 상대 / 오른쪽 우리', shots ? daSvg(shots, '왼쪽 상대 · 오른쪽 우리 · 구역 위에 커서를 올리면 슈팅 수와 기록된 xG') : '')
      + net(o) + daCard('da-team', '팀 지표', table) + daCard('da-top', m.top.label + ' TOP 10', top)
      + daCard('da-thirds', '지역별 패스 성공', thirds) + phase(m.att, 'da-ip', '우리 팀 공격 때 자리') + phase(m.def, 'da-oop', '우리 팀 수비 때 자리')
      + daCard('da-flow', '경기 흐름 · 위 우리 / 아래 상대', m.flow);
    if (!body && !m.score) return '';
    return '<div class="da-board" data-da-id="' + daEsc(m.id) + '"><header><b>' + daEsc([u.name, m.score || 'vs', o.name].join(' ')) + '</b> ' + daEsc(m.date)
      + (body ? ' <button type="button" data-da="png" data-da-id="' + daEsc(m.id) + '">공유 PNG</button>' : '') + '</header>' + body
      + (m.say ? '<p class="da-say">' + daEsc(m.say) + '</p>' : '') + '</div>';
  }
  // Export variant B. Its fixed pixel coordinates never affect the responsive analysis tab.
  function daSheet(m) {
    var u = m.us, o = m.op, field = daDraw(u, null, true), title = '패스 연결', shots = daShots(u);
    if (!field) { field = daDraw(u, m.att, true); title = '공격 때 평균 위치'; }
    if (!field) { field = daDraw(u, m.def, true); title = '수비 때 평균 위치'; }
    var flow = m.flow.match(/<svg\b[\s\S]*?<\/svg>/);
    function text(x, y, size, s, c, anchor) { return daText(x, y, size, s, c, anchor || 'start'); }
    function fit(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }
    function club(t, x, anchor) {
      var s = fit(t.name, 18), width = Array.from(s).reduce(function (n, c) { return n + (/^[ -~]$/.test(c) ? .64 : 1); }, 0);
      return text(x, 55, Math.min(21, Math.floor(220 / Math.max(1, width))), s, t.c, anchor);
    }
    function bg(x, y, w, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="#0c1519" fill-opacity=".96" stroke="#547065"/>'; }
    function panel(x, y, heading, rows) {
      if (!rows.length) return '';
      return bg(x, y, 292, 110) + text(x+14, y+23, 14, heading, '#c2cfd3') + rows.map(function (z, i) {
        var a = y + 48 + i * 24;
        return text(x+14, a, 15, fit(z.label, 12), z.c || '#f5f9fb') + text(x+200, a, 16, z.l, z.c || u.c, 'end') + text(x+278, a, 16, z.r, z.c ? '#fff' : o.c, 'end');
      }).join('');
    }
    var thirds = [];
    if (u.thirds || o.thirds) ['수비', '중앙', '공격'].forEach(function (s, i) {
      thirds.push({ label:s, l:u.thirds ? u.thirds[i] : '–', r:o.thirds ? o.thirds[i] : '–' });
    });
    var top = m.top.list.slice(0,3).map(function (q) {
      return { label:q.name, c:q.t.c, l:q.a + (q.b != null ? ' + ' + q.b : ''), r:q.total };
    });
    var right = m.rows.filter(function (q) { return ['target','big','xg'].includes(q.k); });
    var left = m.rows.filter(function (q) { return ['pos','tilt','ppda'].includes(q.k); });
    var upperRight = panel(964, 12, '슈팅과 기회', right), on = daNum(u.s.ShotsOnTarget), attempts = daNum(u.s.TotalShots);
    if (on != null && attempts > 0 && on <= attempts) {
      var pct = Math.round(100 * on / attempts);
      upperRight = bg(964, 12, 292, 110) + text(980, 36, 14, '유효 슈팅 ' + on + ' / ' + attempts, '#c2cfd3')
        + '<circle cx="1014" cy="78" r="27" stroke="#29393b" fill="none" stroke-width="7"/><circle cx="1014" cy="78" r="27" fill="none" stroke="' + u.c + '" stroke-width="7" transform="rotate(-90 1014 78)" pathLength="100" stroke-dasharray="' + pct + ' 100"/>'
        + text(1014, 83, 14, pct + '%', '#fff', 'middle')
        + right.filter(function (q) { return q.k !== 'target'; }).map(function (q, i) { return text(1068, 71 + i*24, 14, q.label) + text(1238, 71 + i*24, 16, q.l, u.c, 'end'); }).join('');
    }
    var caption = [m.date, field ? title : '', shots ? '슈팅 구역별 횟수' : ''].filter(Boolean).join(' · ');
    var stage = '<svg viewBox="0 0 1280 640" width="1280" height="640" style="display:block">'
      + '<g transform="scale(4 3.2)">' + daGrass() + '</g>'
      + (shots ? '<g transform="translate(365 142) scale(2.8 1.78)">' + shots + '</g>' : '')
      + (field || text(498, 322, 20, fit(m.say, 44), '#fff', 'middle'))
      + bg(330, 12, 620, 70) + club(u, 348, 'start') + text(640, 58, 30, m.score || 'vs', '#fff', 'middle')
      + club(o, 932, 'end') + text(640, 109, 14, fit(caption, 40), '#cde5dc', 'middle')
      + panel(24, 12, '점유와 압박', left) + upperRight + panel(24, 520, '지역별 패스 성공', thirds)
      + panel(964, 520, m.top.label + ' TOP 3', top) + '</svg>';
    return stage + (flow ? '<div class="da-curve">경기 흐름 · 위 우리 / 아래 상대' + flow[0] + '</div>' : '<div class="da-caption">' + daEsc(field ? m.say : m.date) + '</div>');
  }
  function savePng(d, r) {
    if (!d || !r || r.live || !Y.xb || !Y.xb.pngOf || typeof document === 'undefined') return false;
    var host = document.createElement('div'), sheet = document.createElement('div');
    var css = '.da-sheet{width:1280px;height:720px;background:#0b1119;color:#fff;font:600 14px "Malgun Gothic",sans-serif;overflow:hidden}.da-curve{padding:4px 18px}.da-curve svg{width:100%;height:52px;display:block}.da-curve .ln{fill:none;stroke-width:2}.da-curve .us{stroke:#ffbd26}.da-curve .them{stroke:#69b0ff}.da-curve .su0,.da-curve .su1{stop-color:#ffbd26}.da-curve .st0,.da-curve .st1{stop-color:#69b0ff}.da-curve .su1,.da-curve .st1{stop-opacity:.2}.da-caption{text-align:center;line-height:80px;font-size:18px}';
    function fail() { host.remove(); if (Y.toast) Y.toast('📐', '경기 분석', '이미지를 저장하지 못했어요.'); return false; }
    try {
      host.style.cssText = 'position:fixed;left:-20000px;top:0;pointer-events:none';
      sheet.className = 'da-sheet'; sheet.style.cssText = 'width:1280px;height:720px';
      sheet.innerHTML = daSheet(daModel(d, r)); host.appendChild(sheet); document.body.appendChild(host);
      // Y.xb.pngOf delegates directly to rcPng at scale 1; no extra timers or network fetches.
      Y.xb.pngOf(sheet, css, function (blob) {
        host.remove();
        if (!blob) return fail();
        var reader = new FileReader();
        reader.onerror = fail;
        reader.onload = function () {
          var link = document.createElement('a'); link.href = reader.result;
          link.download = ('Yagobi_분석_' + (d.club || 'club') + '_' + (r.date || '')).replace(/[\\/:*?"<>|]/g, '-') + '.png';
          document.body.appendChild(link); try { link.click(); } finally { link.remove(); }
        };
        reader.readAsDataURL(blob);
      });
      return true;
    } catch (e) { return fail(); }
  }
  Y.dash = Y.mods.dash = {
    profile: function (d, p) { return paused(d) ? '' : profile(d,p); },
    valueTick: valueTick,
    board: function (d, r) { return paused(d) || !r || r.live ? '' : board(d,r); },
    savePng: function (d, r) { return !paused(d) && savePng(d,r); },
    chase: chase, lastYear: lastYear, review: review, recap: recap, ready: ready
  };
})();
