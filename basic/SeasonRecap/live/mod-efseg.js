// EF-8b. Loaded by the match-centre buttons only. No saved choice, game reads or timers.
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods?.efseg) return;
  var segBook = { id: null, mode: 'all', rows: [] };
  function select(id, mode) {
    if (segBook.id !== id) segBook = { id: id, rows: [] };
    segBook.mode = /^(last|prev)$/.test(mode) ? mode : 'all';
  }
  function segNum(v) { return v != null && v !== '' && isFinite(+v) && +v >= 0 ? +v : null; }
  function first(s, keys) {
    for (var i = 0; s && i < keys.length; i++) { var n = segNum(s[keys[i]]); if (n != null) return n; }
    return null;
  }
  var PRESS = ['Pressures', 'PressingAttempts', 'PressureAttempts', 'PressuresAttempted', 'Pressing', 'pressures', 'pressing'];
  var FIELDS = ['TotalShots', 'ShotsOnTarget', 'ExpectedGoals', 'ChancesCreated', 'Corners', 'FoulsMade', 'Offsides', 'TackleCompleted'];
  function totals(s) {
    var q = { passes: first(s, ['PassAttempts', 'TotalPasses', 'PassesAttempted']),
      ok: first(s, ['PassCompleted', 'PassesCompleted']), press: first(s, PRESS) };
    FIELDS.forEach(k => q[k] = segNum(s?.[k]));
    return q;
  }
  function key(p) { return p.id != null ? '#' + p.id : p.name + '|' + (p.no == null ? '' : p.no); }
  function sample(rows, t, m, home, stale) {
    var row = { t: t, h: totals(m.hStats), a: totals(m.aStats), men: Object.create(null) };
    var men = home ? m.hMen : m.aMen;
    if (!stale && Array.isArray(men)) men.forEach(function (p) {
      if (!p || !p.name) return;
      var k = key(p), press = first(p, PRESS);
      row.men[k] = k in row.men ? null : { rating: segNum(p.rating), shots: segNum(p.shots),
        passes: segNum(p.passes), ok: segNum(p.passesOk), press: press == null ? first(p.x, PRESS) : press };
    });
    // The clock may move back from first-half added time. Keep only one reading per minute.
    while (rows.length && rows[rows.length - 1].t >= t) rows.pop();
    rows.push(row);
    while (rows.length > 23 || rows[0].t < t - 22) rows.shift();
    return row;
  }
  function at(rows, t) {
    for (var i = rows.length - 1; i >= 0; --i) if (rows[i].t === t) return rows[i];
    return null;
  }
  function segDelta(b, a) { return b == null || a == null || b < a ? null : +(b - a).toFixed(3); }
  function difference(b, a) {
    var q = {};
    if (a && b) Object.keys(b).forEach(function (k) { if (k !== 'rating') q[k] = segDelta(b[k], a[k]); });
    return q;
  }
  // (lo, hi]. Flow points already cover shots and xG before the first click.
  function team(side, a, b, x, y, now, all) {
    var q = all ? now[side] : difference(b && b[side], a && a[side]);
    if (!all && (!a || !b)) {
      function fromFlow(field, suffix, bit) {
        function value(row, point) {
          if (point && point.tv != null && !(point.tv & bit)) return null;
          if (row) return row[side][field];
          // Earlier flow points substitute 0 for a missing reading. Only a validity bit proves a zero.
          var v = point && segNum(point[side + suffix]);
          return point && (point.tv != null || v > 0) ? v : null;
        }
        q[field] = segDelta(value(b, y), value(a, x));
      }
      var mask = side === 'h' ? 1 : 2;
      fromFlow('TotalShots', 'h', mask); fromFlow('ExpectedGoals', 'x', mask * 4);
    }
    if (q.ShotsOnTarget > q.TotalShots) q.ShotsOnTarget = null;
    if (q.passes && q.ok != null && q.ok <= q.passes) q.PassCompletionPercentage = Math.round(100 * q.ok / q.passes);
    return q;
  }
  // Both bar renderers treat a missing side as zero. Feed them only comparable pairs.
  function stats(m, h, a) {
    var home = {}, away = {};
    FIELDS.concat('PassCompletionPercentage').forEach(function (k) {
      if (h[k] != null && a[k] != null) { home[k] = h[k]; away[k] = a[k]; }
    });
    return Object.keys(home).length ? {...m,hStats:home,aStats:away} : null;
  }
  function players(a, b, all) {
    var by = Object.create(null), start = 0, end = 0, n = 0;
    if (b) Object.keys(b.men).forEach(function (k) {
      var p = b.men[k], old = a && a.men[k]; if (!p || (!all && !old)) return;
      var q = difference(p, old);
      if (p.rating > 0 && (all || old.rating > 0)) {
        end += p.rating; n++;
        if (!all) { start += old.rating; q.trend = old.rating.toFixed(1) + ' → ' + p.rating.toFixed(1); }
      }
      if (q.trend || q.shots != null || q.passes != null || q.press != null) by[k] = q;
    });
    return { by: by, mean: n ? (end / n).toFixed(2) : '', delta: !all && n ? +((end - start) / n).toFixed(2) : null };
  }
  // Replace only player stat chips. Live fitness, FM ratings and the scoring model stay untouched.
  function chips(q) {
    if (!q) return '';
    var bits = [];
    if (q.trend) bits.push('평점 ' + q.trend);
    if (q.shots != null) bits.push('슈팅 ' + q.shots);
    if (q.passes != null) bits.push('패스 ' + (q.ok != null && q.ok <= q.passes ? q.ok + '/' : '') + q.passes);
    if (q.press != null) bits.push('압박 ' + q.press);
    return '<i class="mkc ef-seg-player" title="' + bits.join(' · ') + '">' + bits.slice(0, 2).join(' · ') + '</i>';
  }
  function tiles(q, men) {
    var out = '';
    function add(label, value, extra) {
      out += '<div class="ef-p5-kpi"><div class="ef-p5-klbl">' + label + '</div><div class="ef-p5-kval">'
        + value + (extra ? '<small>' + extra + '</small>' : '') + '</div></div>';
    }
    var delta = men.delta;
    if (men.mean) add(delta == null ? '평균 평점' : '평점 흐름', men.mean, delta == null ? '' : (delta > 0 ? '+' : '') + delta.toFixed(2));
    if (q.TotalShots != null) add(q.ShotsOnTarget == null ? '슈팅' : '슈팅 (유효)', q.TotalShots, q.ShotsOnTarget == null ? '' : '(' + q.ShotsOnTarget + ')');
    if (q.PassCompletionPercentage != null) add('패스 성공', q.PassCompletionPercentage + '%', q.ok + '/' + q.passes);
    if (q.press != null) add('압박', q.press, '회');
    else if (q.ExpectedGoals != null) add('기대 득점', q.ExpectedGoals.toFixed(2), 'xG');
    return out ? '<div class="ef-p5-kpis ef-seg-grid">' + out + '</div>' : '';
  }
  function segmentDesk(id, t, m, home, pts, stale, collectOnly) {
    var rows = segBook.rows, last = rows.at(-1), mode = segBook.mode;
    if (segBook.id !== id || (last && t != null && t <= 5 && last.t > t && !+m.hs && !+m['as'])) {
      if (segBook.id != null) select(null, 'all');
      return {};
    }
    const now = t == null ? null : sample(rows, t, m, home, stale);
    if (collectOnly) return;
    var view = { mode }, all = mode === 'all';
    if (t != null) {
      var hi = t - (mode === 'prev' ? 10 : 0), lo = Math.max(0, hi - 10);
      if (all || hi > lo) {
        var a = all ? null : at(rows, lo), b = all ? now : at(rows, hi);
        var x = all ? null : at(pts || [], lo), y = all ? null : at(pts || [], hi);
        var h = team('h', a, b, x, y, now, all), z = team('a', a, b, x, y, now, all), men = players(a, b, all);
        view.tiles = tiles(home ? h : z, men);
        if (all) view.caption = view.tiles ? '우리 팀 · 전체' : '';
        else {
          view.lo = lo; view.hi = hi; view.range = lo + '–' + hi + '분';
          view.stats = stats(m, h, z);
          if (Object.keys(men.by).length) view.chips = p => chips(men.by[key(p)]);
          if (view.tiles || view.stats || view.chips)
            view.caption = (view.tiles ? '우리 팀 · ' : '') + view.range + (view.stats ? '' : ' · 경기 기록은 전체 기준이에요');
        }
      }
    }
    if (!all && !view.caption) { view.wait = true; view.caption = '구간 기록을 모으는 중 · 전체 기록을 보여요'; }   // gpt-see-v1: the button that is lit names what the numbers are
    return view;
  }
  Y.mods = Y.mods || {}; Y.mods.efseg = { select: select, segmentDesk: segmentDesk };
})();
