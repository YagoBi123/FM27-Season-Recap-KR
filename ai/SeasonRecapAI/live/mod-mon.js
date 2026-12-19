// Loaded when a report is requested. Only the month rollover check stays in app.js.
(function (Y) {
  'use strict';
  const { state, esc } = Y;
  Y.mods.mon = { open(d, m, onClose, { isFriendlyComp, mcLeagueMatch, compTier, clvSeaStart, lfSeasonOf, addDays, windowsAround,
        md, sqExpiry, mrTable, cleanName, mrMins, monthPrev, num, coachOn, lastName, gnMonthLine,
        coachAv, coachName, v6On, mcStore, faceHtml, yrLabel, mxBlock, el, pfClamp, showView,
        trStore, trPlan, loadJson, yrKey }) {
    openMonthPopup(d, m, onClose);
    // cj-month-v1 (블랙번 2/23: the '2월 정리' mixed Birmingham's and Blackburn's players and matches): in the month a career moved
    // club, only what happened from the join day counts, and only men in the current squad.
    function monJoinFrom(d, m) { var j = String(d && d.clubJoined || ''); return j && j.slice(0, 7) >= m ? j : ''; }
    function monthSummary(d, m) {
      var S = trStore(d), P = trPlan(S), vals = [], days = new Set(), per = {}, jf = monJoinFrom(d, m), inSq = {};
      (d.squad || []).forEach(function (p) { if (p && p.name) inSq[cleanName(p.name)] = 1; });
      var okP = function (n) { return !jf || inSq[cleanName(n)]; }, okD = function (t) { return !jf || String(t).slice(0, 10) >= jf; };
      // mon-v2: one pass at popup time, applying the club join cutoff independently to each month.
      var pm = monthPrev(m), pj = monJoinFrom(d, pm), prev = Object.create(null);
      Object.keys(S.r).forEach(function (n) {
        if (!okP(n) || !Array.isArray(S.r[n])) return;
        var sum = 0, count = 0;
        S.r[n].forEach(function (pt) {
          if (!pt || pt[1] == null || pt[1] === '' || !isFinite(+pt[1])) return;
          var day = String(pt[0]).slice(0, 10), ym = day.slice(0, 7);
          if (ym === m && okD(day)) { vals.push(+pt[1]); (per[n] || (per[n] = [])).push(+pt[1]); }
          else if (ym === pm && (!pj || (day >= pj && inSq[cleanName(n)]))) { sum += +pt[1]; count++; }
        });
        if (count) prev[n] = sum / count;
      });
      var avg = vals.length ? vals.reduce(function (t, x) { return t + x; }, 0) / vals.length : null;
      var kingsN = {}; Object.keys(S.kings).forEach(function (w) { if (String(w).slice(0, 7) === m && okD(w) && okP(S.kings[w].n)) { var n = S.kings[w].n; kingsN[n] = (kingsN[n] || 0) + 1; } });
      var king = Object.keys(kingsN).sort(function (a, b) { return kingsN[b] - kingsN[a]; })[0];
      var avgOf = function (a) { return a.reduce(function (t, x) { return t + x; }, 0) / a.length; };
      var ppl = Object.keys(per).filter(function (n) { return per[n].length >= 2; }).map(function (n) { return { n: n, v: avgOf(per[n]) }; }).sort(function (a, b) { return b.v - a.v; });
      var log = P.log.filter(function (x) { return String(x.d).slice(0, 7) === m && okD(x.d) && okP(x.n); });
      var yr = null; try { yr = (loadJson(yrKey(d), {}) || {})[m] || null; } catch (e) { }
      // mon-v2: a missing previous average stays absent so it cannot create a spurious delta.
      return { avg: avg, prev: prev, king: king, kingN: king ? kingsN[king] : 0, top: ppl.slice(0, 5), low: ppl.length > 5 ? ppl.slice(-Math.min(3, ppl.length - 5)).reverse() : [], log: log, yr: yr };
    }
    // mon-v2: classify archived games without mcLeagueMatch's fallback to today's fixture.
    function monV2League(d, r) {
      if (!r || isFriendlyComp(r.comp) || /플레이\s*오프|play[\s-]?off/i.test(r.stage || r.st || '')) return false;
      var lg = r.league != null ? r.league : r.lg, c = String(r.comp || '').trim();
      if (/^(false|0)$/i.test(String(lg))) return false;
      if (!c) return /^(true|1)$/i.test(String(lg));
      if (!mcLeagueMatch(d, r)) return false;
      if (c === d.division) return true;
      var tier = compTier(c);
      return tier === 'league' || (tier === 'other' && /^(true|1)$/i.test(String(lg))) || /\bChampionship\b/i.test(c) && tier === 'cont' && !/cup|copa/i.test(c);
    }
    // mon-v2: the archive spans clubs and seasons. Only index dates when the season's
    // league count agrees with the chart. A complete fixture list can verify a partial archive.
    function monV2Rank(d, m, all, jf) {
      var c = d.chart || {}, st = d.status || {}, gd = String(d.gameDate || '').slice(0, 10);
      if (!Array.isArray(c.rounds) || !c.rounds.length || !Array.isArray(all)) return null;
      var start = clvSeaStart(d.season || lfSeasonOf(gd || m)), join = String(jf || d.clubJoined || '').slice(0, 10);
      var until = (+start.slice(0, 4) + 1) + start.slice(4);
      if (!start || m < start.slice(0, 7) || m >= until.slice(0, 7)) return null;
      var by = {}, n = 0, bad = false;
      c.rounds.forEach(function (q) {
        if (!q || !(q.pos > 0 || /^[WDL]$/.test(q.res))) return;
        var k = +q.round;
        if (!(k > 0 && k % 1 === 0) || by[k]) { bad = true; return; }
        by[k] = q; n = Math.max(n, k);
      });
      if (bad || !n || (st.played != null && +st.played !== n) || (c.length > 0 && n > +c.length)) return null;
      var days = {};
      all.forEach(function (r) {
        if (!r || r.hs == null || r['as'] == null || !monV2League(d, r)) return;
        var dt = String(r.date || '').slice(0, 10), home = r.mineHome != null ? r.mineHome : r.home === d.club;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dt) || dt < start || dt >= until || dt < join || (gd && dt > gd)) return;
        if ((r.season && d.season && r.season !== d.season) || (d.club && (home ? r.home : r.away) !== d.club)) return;
        var a = +(home ? r.hs : r['as']), b = +(home ? r['as'] : r.hs);
        if (days[dt]) bad = true;
        days[dt] = a > b ? 'W' : a < b ? 'L' : 'D';
      });
      var dates = Object.keys(days).sort();
      if (bad || !dates.length || dates.length > n) return null;
      if (dates.length < n) {
        var f = (d.fixtures || []).filter(function (g) { return g && g.l && g.d >= start && g.d < until && /^[WDL]$/.test(g.r) && !isFriendlyComp(g.c); })
          .map(function (g) { return g.d; }).sort();
        if (f.length !== n || dates.some(function (dt) { return f.indexOf(dt) < 0; })) return null;
        dates = f;
      }
      var end = 0, before = 0, first = 1;
      dates.forEach(function (dt, i) {
        var q = by[i + 1], ym = dt.slice(0, 7);
        if (i && dt === dates[i - 1]) bad = true;
        if (dt < join) { first = i + 2; return; }
        if (days[dt] && q && /^[WDL]$/.test(q.res) && q.res !== days[dt]) bad = true;
        if (ym < m) before = i + 1;
        if (ym === m) { if (!days[dt]) bad = true; end = i + 1; }
      });
      var last = by[end], prev = by[before];
