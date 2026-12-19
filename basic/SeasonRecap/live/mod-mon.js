// Loaded when a report is requested. Only the month rollover check stays in app.js.
(function (Y) {
  'use strict';
  const { state, esc } = Y;
  // Compare MonthBook entries only. The report's separate match table can be
  // incomplete, and its name-based aggregation cannot establish identity.
  function monthPairs(d, m, pm) {
    const months = Array.isArray(d.months) ? d.months : [];
    function read(key) {
      const hits = months.filter(x => x && x.month === key);
      const mo = hits[0], today = String(d.gameDate || '').slice(0, 10);
      if (hits.length !== 1 || !Array.isArray(mo.players) || (mo.club && mo.club !== d.club) ||
          (mo.season && mo.season !== d.season) || (d.clubJoined && (mo.from || key + '-01') < d.clubJoined) ||
          (today && (key > today.slice(0, 7) || String(mo.to || '').slice(0, 10) > today))) return null;
      const by = new Map();
      for (const p of mo.players) {
        if (!p || !/^[1-9]\d*$/.test(p.id) || !Number.isSafeInteger(+p.id)) continue;
        by.set(+p.id, by.has(+p.id) ? null : p);
      }
      return { mo, by };
    }
    const a = read(pm), b = read(m), rows = [];
    if (!a || !b || a.mo.source !== b.mo.source || b.mo.source === 'season' ||
        (a.mo.to && String(a.mo.to).slice(0,7) > m)) return rows;
    const eligible = p => p && typeof p.name === 'string' && p.name.trim() && Number.isInteger(+p.apps) &&
      +p.apps >= 2 && p.source !== 'season' && p.rating > 0 && p.rating <= 10;
    for (const [id, now] of b.by) {
      const prev = a.by.get(id);
      if (!eligible(now) || !eligible(prev) || prev.name !== now.name || prev.source !== now.source) continue;
      const delta = (Math.round(now.rating * 100) - Math.round(prev.rating * 100)) / 100;
      rows.push({ now, prev, delta });
    }
    return rows.sort((x, y) => y.now.rating - x.now.rating).slice(0, 6);
  }

  Y.mods.mon = { monthPairs, open(d, m, onClose, { isFriendlyComp, mcLeagueMatch, compTier, clvSeaStart, lfSeasonOf, addDays, windowsAround,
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
      if (bad || !last || !(last.pos > 0) || !isFinite(+last.pos)) return null;
      var rows = [], prior = prev && prev.pos > 0 && isFinite(+prev.pos) ? +prev.pos : null;
      for (var i = Math.max(first, end - 9); i <= end; i++) {
        var q = by[i];
        if (q && q.pos > 0 && isFinite(+q.pos)) rows.push({ round: i, pos: +q.pos, points: q.points != null && isFinite(+q.points) ? +q.points : null });
      }
      if (prior && before < rows[0].round) rows.splice(0, rows.length === 10 ? 1 : 0, { round: before, pos: prior, points: prev.points });
      var final = end === n && (end === +c.length || !!d.seasonComplete || (st.remaining != null && +st.remaining === 0 && +st.played === n));
      return { pos: +last.pos, points: rows[rows.length - 1].points, prev: prior, rows: rows, prevRound: prior ? before : null, final: final };
    }
    // mon-v2: use the transfer desk's calendar for the report's next month, including Dec → Jan.
    function monV2Next(d, m) {
      var ym = addDays(m + '-01', 32).slice(0, 7), market = '';
      var games = (d.next || []).filter(function (g) { return g && g.opp && String(g.date || '').slice(0, 7) === ym && !isFriendlyComp(g.comp); })
        .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).slice(0, 2);
      var ref = Object.create(d); ref.gameDate = ym + '-01';
      if (d.gameDate) windowsAround(ref).forEach(function (w) {
        if (w.from && w.from.slice(0, 7) === ym) market = '이적시장 개장 ' + md(w.from);
        if (w.to && w.to.slice(0, 7) === ym) market = '이적시장 마감 ' + md(w.to);
      });
      var contracts = (d.squad || []).filter(function (p) {
        var end = String(p && (p.contractEnd || p.contract) || '').replace(/[./]/g, '-');
        return end.slice(0, 7) === ym && sqExpiry({ contract: end, loanedIn: p.loanedIn }, ref.gameDate);
      }).length;
      return { games: games, market: market, contracts: contracts };
    }

    // mon-v2: use the same squad and minutes cut as bxiData, but rank FM ratings even without an XI.
    function monV2Players(d, m, G, jf) {
      var by = Object.create(null), rows = [];
      function count(v) { return v != null && v !== '' && isFinite(+v) && +v >= 0 ? +v : null; }
      function add(total, v) { var x = count(v); return total == null || x == null ? null : total + x; }
      G.forEach(function (r) {
        var T; try { T = mrTable(d, r); } catch (e) { return; }
        T.forEach(function (e) {
          var p = e.m, k = cleanName(p.name);
          if (!k) return;
          var b = by[k] || (by[k] = { name: k, apps: 0, minutes: 0, goals: 0, assists: 0, total: 0, rated: 0 });
          b.apps++;
          b.minutes = add(b.minutes, p.mins != null ? p.mins : mrMins(p));
          b.goals = add(b.goals, p.goals);
          b.assists = add(b.assists, p.assists);
          if (p.rating > 0 && p.rating <= 10) { b.total += +p.rating; b.rated++; }
        });
      });
      Object.keys(by).forEach(function (k) {
        var b = by[k];
        if (b.rated) rows.push({ name: k, minutes: b.minutes, goals: b.goals, assists: b.assists, rating: b.total / b.rated, apps: b.apps });
      });
      // mon-v2: do not mix match and month totals, or attribute a whole pre-join period to the new club.
      if (!rows.length) {
        var mo = (d.months || []).find(function (x) { return x && x.month === m && Array.isArray(x.players); });
        if (!mo || (jf && (jf.slice(0, 7) > m || String(mo.from || m + '-01').slice(0, 10) < jf))) return [];
        var squad = Object.create(null);
        if (jf) (d.squad || []).forEach(function (p) { if (p && p.name) squad[cleanName(p.name)] = true; });
        mo.players.forEach(function (p) {
          if (!p || !p.name || !(p.rating > 0 && p.rating <= 10) || (p.apps != null && !(p.apps > 0))) return;
          var k = cleanName(p.name);
          if (!k || (jf && !squad[k])) return;
          rows.push({ name: k, minutes: count(p.minutes), goals: count(p.goals), assists: count(p.assists), rating: +p.rating, apps: count(p.apps) });
        });
      }
      return rows.sort(function (a, b) { return b.rating - a.rating || b.minutes - a.minutes || b.apps - a.apps; }).slice(0, 6);
    }

    // mon-v2: keep the native mxBlock placement proportional on resize and formation changes.
    function monV2Pitch(host) {
      var pitch = host.querySelector('.mx-pitch'), h = pitch && parseFloat(pitch.style.height);
      if (!h) return;
      pitch.style.setProperty('--mon-floor', Math.ceil(h * 0.71) + 'px');
      [].forEach.call(pitch.querySelectorAll('.mx-p'), function (p) {
        p.style.top = (100 * parseFloat(p.style.top) / h).toFixed(3) + '%';
      });
    }

    // mon-v2 (jacob 12-19 'GPT-1 + A 섞기'): one archive snapshot feeds the score, the list and both player views.
    function monV2Results(d, games) {
      var s = { w: 0, dr: 0, l: 0, gf: 0, ga: 0, pts: 0, league: 0, rows: [] };
      games.forEach(function (r) {
        var home = r.mineHome != null ? r.mineHome : r.home === d.club;
        var us = +(home ? r.hs : r['as']), them = +(home ? r['as'] : r.hs);
        var res = us > them ? 'w' : us < them ? 'l' : 'dr';
        s[res]++; s.gf += us; s.ga += them;
        if (monV2League(d, r)) { s.league++; s.pts += res === 'w' ? 3 : res === 'dr' ? 1 : 0; }
        s.rows.push({ date: r.date, comp: r.comp, home: home, opp: home ? r.away : r.home, us: us, them: them, res: res });
      });
      s.rows.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
      return s;
    }

    // mon-v2: the labels sit outside the scalable plot. Never stretch a one-round sample into a trend.
    function monV2Graph(rank, m) {
      var a = rank.rows, n = a.length;
      if (n < 2) return '';
      var pos = a.map(r => +r.pos), hi = Math.min(...pos), lo = Math.max(...pos);
      var coords = a.map(function (r, i) {
        var y = hi === lo ? 42 : 10 + Math.round(64 * (r.pos - hi) / (lo - hi));
        return [8 + Math.round(344 * i / (n - 1)), y];
      });
      var path = coords.join(' '), prev = '', dots = '';
      coords.forEach(function (p, i) {
        var end = i === n - 1, mark = a[i].round === rank.prevRound;
        if (mark) {
          prev = '<span>● ' + (+monthPrev(m).slice(5)) + '월 말 ' + num(rank.prev) + '위</span>';
          dots += '<path d="M' + p[0] + ' ' + p[1] + 'V83" stroke="currentColor" opacity=".5" stroke-dasharray="3 4"/>';
        }
        dots += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (end ? 5 : mark ? 4.5 : 2.7) + '" fill="' + (mark ? 'currentColor' : 'var(--mon-gold)') + '"/>';
      });
      var desc = a.map(r => r.round + 'R ' + r.pos + '위').join(' · ');
      return '<figure class="mon-plot" role="img" title="' + esc(desc) + '" aria-label="리그 순위 ' + esc(desc) + '">'
        + '<figcaption>최근 ' + n + '라운드' + prev + '</figcaption>'
        + '<svg viewBox="0 0 360 84" preserveAspectRatio="none" aria-hidden="true">'
        + '<path d="M8 10H352 M8 42H352 M8 74H352" stroke="currentColor" opacity=".18" stroke-dasharray="3 4"/>'
        + '<polygon points="8,84 ' + path + ' 352,84" fill="var(--mon-gold)" opacity=".11"/>'
        + '<polyline points="' + path + '" fill="none" stroke="var(--mon-gold)" stroke-width="3" stroke-linejoin="round"/>' + dots + '</svg>'
        + '<div><span>' + num(a[0].round) + 'R · ' + num(a[0].pos) + '위</span><b>' + num(a[n - 1].round) + 'R · ' + num(rank.pos) + '위</b></div></figure>';
    }

    // mon-v2: league points belong to league fixtures only. A cup win still counts in the monthly record.
    function monV2Hero(s, rank, m) {
      var n = s.rows.length, graph = rank ? monV2Graph(rank, m) : '', place = '';
      if (!n && !rank) return '';
      var score = function (v, k) { return v ? '<span><b>' + v + '</b>' + k + '</span>' : ''; };
      var summary = (s.league ? '<span>리그 승점 <b' + (s.pts ? ' class="mon-ok"' : '') + '>+' + s.pts + '</b></span>' : '')
        + '<span><b>' + s.gf + '</b> 득점</span><span><b>' + s.ga + '</b> 실점</span>';
      if (rank) {
        var change = rank.prev == null ? null : rank.prev - rank.pos;
        var badge = change == null ? '' : '<i class="' + (change > 0 ? 'mon-ok' : change < 0 ? 'mon-drop' : '') + '">'
          + (change > 0 ? '▲ ' + change : change < 0 ? '▼ ' + (-change) : '유지') + '</i>';
        place = '<div class="mon-rank"><strong>리그 ' + (rank.final ? '최종 ' : '월말 ') + '순위</strong>'
          + '<div class="mon-count">' + score(rank.pos, '위') + badge + '</div>'
          + (rank.points == null ? '' : '<div class="mon-nums">승점 <b>' + num(rank.points) + '</b></div>') + '</div>';
      }
      return '<div class="mon-hero' + (rank ? graph ? '' : ' no-plot' : ' solo') + '">'
        + '<svg class="mon-field" viewBox="0 0 470 260" fill="none" stroke="currentColor" aria-hidden="true"><path d="M5 9H465V251H5Z M235 9V251 M5 56H76V204H5 M465 56H394V204H465 M5 95H33V165H5 M465 95H437V165H465"/><circle cx="235" cy="130" r="43"/><circle cx="235" cy="130" r="2"/></svg>'
        + '<div class="mon-total"><strong>' + (n ? '공식전 ' + n + '경기' : '경기 기록 대기') + '</strong>'
        + (n ? '<div class="mon-count">' + score(s.w, '승') + score(s.dr, '무') + score(s.l, '패') + '</div><div class="mon-nums">' + summary + '</div>'
          : '<p>결과 미수신</p>') + '</div>' + place + graph + '</div>';
    }

    // mon-v2: suppress a decline if there is no baseline or the difference rounds to zero.
    function monV2Drop(M, x) {
      var v = M.prev[x.n];
      return v == null ? 0 : Math.max(0, Math.round((v - x.v) * 100) / 100);
    }
    function monV2Brief(d, m, M, s, rank) {
      var on = coachOn('app'), n = s.rows.length, lines = [], text;
      if (!n) text = M.avg != null ? '이번 달 팀 훈련 평균은 ' + num(M.avg, 2) + '점이에요.' : '기록이 쌓이면 한 달의 활약을 정리해 드릴게요.';
      else {
        var delta = rank && rank.prev != null ? rank.prev - rank.pos : null;
        text = !s.ga ? (n === 2 ? '두 경기 모두' : n + '경기') + ' 무실점' : !s.l ? n + '경기 무패' : n + '경기 ' + s.w + '승 ' + s.dr + '무 ' + s.l + '패';
        if (delta) text += ' · 지난달보다 ' + (Math.abs(delta) === 1 ? '한 ' : Math.abs(delta)) + '계단 ' + (delta > 0 ? '오른 ' : '내려간 ') + rank.pos + '위로 ' + (rank.final ? '시즌' : '이달') + '을 마쳤어요.';
        else if (rank) text += ' · 리그 ' + rank.pos + '위' + (delta === 0 ? '를 지켰어요.' : '로 ' + (rank.final ? '시즌' : '이달') + '을 마쳤어요.');
        else text += (!s.ga ? '으로' : '로') + ' 이달을 마쳤어요.';
      }
      var down = M.low.find(x => monV2Drop(M, x) > 0);
      if (down) lines.push('⚠️ ' + esc(lastName(cleanName(down.n))) + ' 훈련 평점 하락 · 면담 고려');
      try { var gl = gnMonthLine(d, m); if (gl) lines.push('💼 ' + gl); } catch (e) { }
      if (M.king) lines.push('👑 훈련왕 ' + esc(lastName(cleanName(M.king))) + ' · 주간 1위 ' + M.kingN + '회');
      return '<div class="mon-coach">' + (on ? coachAv() : '<span class="initials">비서</span>')
        + '<div><div class="mon-lead">' + (on ? '<b>' + esc(coachName()) + '</b>' : '') + '<strong>' + esc(text) + '</strong></div>'
        + (lines.length ? '<ul><li>' + lines.join('</li><li>') + '</li></ul>' : '') + '</div></div>';
    }

    // mon-v2: the schedule is independent of the best XI, including when only the score was saved.
    function monV2Schedule(d, s, next) {
      var n = s.rows.length, injuries = (d.injuries || []).filter(i => i?.player);
      var games = s.rows.slice(0, 6).map(function (r) {
        return '<div class="mon-g"><em class="is-' + r.res + '">' + ({w:'승', dr:'무', l:'패'})[r.res] + '</em>'
          + '<time>' + esc(md(String(r.date).slice(0, 10))) + '</time><b title="' + esc(r.opp) + '">' + esc(r.opp) + '</b>'
          + '<small>' + (r.home ? '홈' : '원정') + '</small><span title="' + esc(r.comp) + '">' + esc(r.comp) + '</span><strong>' + r.us + ' – ' + r.them + '</strong></div>';
      }).join('');
      var html = '<section class="mon-sec mon-games"><h4>📋 이달 경기 <small>' + (n > 6 ? '최근 6경기 · <span class="mon-more">외 ' + (n - 6) + '경기</span>' : n ? '공식전 ' + n + '경기' : '기록 대기') + '</small></h4>'
        + (games || '<p class="mon-empty">저장한 결과가 없어요. 월간 평점은 별도 집계예요.</p>') + '</section>';
      if (injuries.length) html += '<section class="mon-sec"><h4>🩹 부상 현황 <small>지금 ' + injuries.length + '명</small></h4>'
        + injuries.map(function (x) { return '<div class="mon-info"><b title="' + esc(x.player) + '">' + esc(x.player) + '</b><span title="' + esc(x.what) + '">' + esc(x.what) + '</span><strong class="mon-warn">' + esc(x.duration) + '</strong></div>'; }).join('') + '</section>';
      var soon = next.games.map(function (g) {
        return '<div class="mon-info"><b>' + esc(md(String(g.date).slice(0, 10))) + '　' + esc(g.opp) + '</b><span>' + esc(g.comp) + '</span><strong>' + (g.home == null ? '' : g.home ? '홈' : '원정') + '</strong></div>';
      }).join('');
      if (next.market) soon += '<div class="mon-info"><b>' + esc(next.market) + '</b><span>예정</span></div>';
      if (next.contracts) soon += '<div class="mon-info"><b>계약 만료</b><strong class="mon-warn">' + num(next.contracts) + '명</strong></div>';
      return '<div class="mon-side">' + html + (soon ? '<section class="mon-sec"><h4>🗓️ 다음 달 미리</h4>' + soon + '</section>' : '') + '</div>';
    }

    // mon-v2: show only the available columns. Player ratings never depend on a complete formation.
    function monV2Ratings(players, player) {
      if (!players.length) return '';
      return '<section class="mon-sec mon-rated"><h4>⭐ 경기 평점 <small>상위 ' + players.length + '명</small>'
        + '<button type="button" data-moncmp>월간 평점 비교</button></h4>'
        + '<table class="mon-table"><thead><tr><th>선수</th><th>출전 시간</th><th>골</th><th>도움</th><th>평점</th></tr></thead><tbody>'
        + players.map(function (p) {
          return '<tr data-pid="' + esc(p.name) + '"><th scope="row">' + player(p.name) + '</th><td>' + (p.minutes == null ? '–' : num(p.minutes) + '분')
            + '</td><td>' + num(p.goals) + '</td><td>' + num(p.assists) + '</td><td><b>' + num(p.rating, 2) + '</b></td></tr>';
        }).join('') + '</tbody></table></section>';
    }

    function comparison() {
      const pm = monthPrev(m), rows = monthPairs(d, m, pm);
      const last = +pm.slice(5) + '월', cur = +m.slice(5) + '월';
      const name = p => esc(cleanName(p.name));
      const time = p => num(p.apps) + '경기 · ' + (p.minutes != null && p.minutes !== '' &&
        Number.isInteger(+p.minutes) && +p.minutes >= 0 ? num(p.minutes) + '분' : '시간 미상');
      const diff = x => '<b class="' + (x > 0 ? 'mc-up' : x < 0 ? 'mc-down' : '') + '">' + (x > 0 ? '+' : '') + num(x, 2) + '</b>';
      const safety = '두 달 모두 2경기 이상 뛴 같은 선수의 월간 평점만 비교해요. 시즌 평균은 빼요.';
      const body = rows.length ? '<div class="mc-stats" aria-live="polite"></div><div class="mc-scroll">'
        + '<table aria-label="월간 평점 비교"><thead><tr><th>선수</th><th>' + last + ' 출전</th><th>평점</th><th>' + cur + ' 출전</th><th>평점</th><th>차이</th></tr></thead><tbody>'
        + rows.map(({now, prev, delta}, i) => '<tr data-monrow="' + i + '"><td><button type="button" title="' + name(now) + '">' + name(now)
          + '</button></td><td>' + time(prev) + '</td><td>' + num(prev.rating, 2) + '</td><td>' + time(now)
          + '</td><td><b>' + num(now.rating, 2) + '</b></td><td>' + diff(delta) + '</td></tr>').join('')
        + '</tbody></table></div>' : '<p>' + last + '과 ' + cur + '의 월간 기록에서 비교할 선수를 찾지 못했어요.</p>';
      const cmp = el('<section class="mon-cmp"><div class="mc-title"><div>월간 보고　/　' + esc(yrLabel(m)) + ' 집계분'
        + '<h2 id="mon-cmp-title">지난달보다 평점이 얼마나 달라졌나요?</h2></div>'
        + (rows.length ? '<span>비교 대상 상위 ' + rows.length + '명</span>' : '')
        + '<button type="button" data-monreturn aria-label="월간 평점 비교 닫기">×</button></div>' + body
        + '<div class="mc-help">' + safety + (rows.length ? '<span>선택한 선수를 위에 보여요.</span>' : '') + '</div></section>').firstChild;
      function select(i) {
        const { now, prev, delta } = rows[i];
        cmp.querySelectorAll('[data-monrow]').forEach((tr, j) => {
          tr.classList.toggle('mc-active', i === j);
          tr.querySelector('button').setAttribute('aria-pressed', String(i === j));
        });
        cmp.querySelector('.mc-stats').innerHTML = '<div>' + cur + ' 평점순　·　' + (i + 1) + '위<strong title="' + name(now) + '">' + name(now)
          + '</strong></div><div>' + last + ' 평점<strong>' + num(prev.rating, 2) + '</strong></div><div>' + cur + ' 평점<strong>'
          + num(now.rating, 2) + '</strong></div><div>평점 차이<strong>' + diff(delta) + '</strong></div>';
      }
      if (rows.length) select(0);
      cmp.onclick = e => {
        const row = e.target.closest('[data-monrow]');
        if (row) select(+row.dataset.monrow);
      };
      return cmp;
    }

    // mon-v2: the weekly winner can miss the monthly cut. In that case the coach still credits them.
    function monV2Training(M, player) {
      if (M.avg == null && !M.top.length && !M.low.length && !M.log.length) return '';
      function group(a, low) {
        if (!a.length) return '';
        return '<div class="mon-group' + (low ? ' low' : '') + '"><h5>' + (low ? '하위 ' : '상위 ') + a.length + '명</h5>'
          + a.map(function (x, i) {
            var diff = low ? monV2Drop(M, x) : 0;
            return '<div class="mon-r" data-pid="' + esc(x.n) + '"><em>' + (i + 1) + '</em>' + player(x.n)
              + (x.n === M.king ? '<span class="mon-king" title="주간 훈련 1위 ' + M.kingN + '회">👑 ' + M.kingN + '회</span>' : '')
              + (diff ? '<span class="mon-drop" title="지난달 평균 ' + num(M.prev[x.n], 2) + '">▼ ' + num(diff, 2) + '</span>' : '')
              + '<strong>' + num(x.v, 2) + '</strong></div>';
          }).join('') + '</div>';
      }
      var log = M.log.length ? '<details class="mon-log"><summary>개인 훈련 변경 · ' + M.log.length + '건</summary>'
        + M.log.slice().reverse().map(function (x) {
          return '<div data-pid="' + esc(x.n) + '"><div>' + player(x.n) + '<small>' + esc(md(x.d)) + (x.auto ? ' · 나이 규칙' : ' · 직접') + '</small></div>'
            + '<p><s>' + esc(x.from) + '</s> → ' + esc(x.to) + '</p></div>';
        }).join('') + '</details>' : '';
      return '<section class="mon-sec mon-training"><h4>🏋️ 훈련 평점' + (M.avg != null ? '<small>팀 평균 <b>' + num(M.avg, 2) + '</b></small>' : '') + '</h4>'
        + group(M.top, false) + group(M.low, true) + log + '</section>';
    }

    // mon-v2 (jacob 12-19 'GPT-1 + A 섞기'): all computation is local to opening the monthly report.
    function openMonthPopup(d, m, onClose) {
      if (!d || !m) return;
      var old = document.querySelector('.mon-ov');
      if (old) old.monDetach ? old.monDetach() : old.remove();
      var big = false;
      try { big = v6On() && localStorage.getItem('yagobi.v6.monbig') !== '0'; } catch (e) { }
      var M = monthSummary(d, m), jf = monJoinFrom(d, m), all = [], rank = null, next = { games: [] };
      // mon-v2: read mcTick's archive without invoking its refresh or save paths.
      try { all = (state.mcS || mcStore(d)).list || []; } catch (e) { }
      var G = all.filter(function (r) {
        if (!r || r.hs == null || r['as'] == null || isFriendlyComp(r.comp)) return false;
        var day = String(r.date || '').slice(0, 10);
        return day.slice(0, 7) === m && (!jf || day >= jf) && isFinite(+r.hs) && isFinite(+r['as']);
      });
      var s = monV2Results(d, G);
      try { rank = monV2Rank(d, m, all, jf); } catch (e) { }
      try { next = monV2Next(d, m); } catch (e) { }
      var sq = Object.create(null);
      (d.squad || []).forEach(function (p) { if (p && p.name) sq[cleanName(p.name)] = p; });
      function player(name) {
        var n = cleanName(name), p = sq[n] || {};
        return '<span class="mon-player">' + faceHtml(p.id, name, 'face xs', 'me') + '<b title="' + esc(n) + '">' + esc(n) + '</b></span>';
      }
      var sections = [monV2Schedule(d, s, next), monV2Ratings(monV2Players(d, m, G, jf), player), monV2Training(M, player)].filter(Boolean);
      var label = esc(yrLabel(m)), title = '⭐ ' + label + ' 베스트 11', xi = '';
      try { if (G.length) xi = mxBlock(d, G, title, 0.4, 'month'); } catch (e) { }
      var subtitle = [d.club, d.division, rank && rank.final ? '시즌 마지막 달' : ''].filter(Boolean).join(' · ');
      var yr = M.yr && Array.isArray(M.yr.head) ? M.yr.head.slice(0, 2).join(' ') : '';
      var html = '<div class="tw-ov mon-ov"><div class="tw-box mon-box cols-' + sections.length + (G.length >= 5 ? ' mon-full' : '') + (big ? ' big' : '') + '" role="dialog" aria-modal="true" aria-labelledby="mon-title">'
        + '<div class="mon-head"><span class="mon-kick">📅 월간 보고</span><h2 id="mon-title">' + label + ' 정리</h2><span class="mon-sub" title="' + esc(subtitle) + '">' + esc(subtitle) + '</span>'
        + (v6On() ? '<button type="button" class="ghost mon-sz" data-monbig="1">' + (big ? '보통 크기' : '크게 보기') + '</button>' : '')
        + '<button type="button" class="tw-x" aria-label="닫기">✕</button></div>'
        + monV2Hero(s, rank, m) + monV2Brief(d, m, M, s, rank)
        + '<div class="mon-scroll" tabindex="0" aria-label="월간 보고 상세"><div class="mon-main">' + sections.join('') + '</div>'
        + (yr ? '<div class="mon-yr"><b>유소년 총괄 보고</b><span title="' + esc(yr) + '">' + esc(yr) + '</span><button type="button" class="ghost" data-mongo="youth">📬 전체 보고</button></div>' : '') + '</div>'
        + '<div class="mon-go"><button type="button" class="primary" data-mongo="training">🏋️ 훈련 화면</button>'
        + '<button type="button" class="ghost" data-mongo="matches">🗂️ 지난 경기</button>'
        + (xi ? '<button type="button" class="ghost" data-monxi aria-expanded="false" aria-controls="mon-sheet">⭐ 이달 베스트 11</button>' : '')
        + '<small>⚙ 비서 설정 → 월간 보고에서 끌 수 있어요</small></div>'
        + (xi ? '<div class="mon-shade" id="mon-sheet" hidden><div class="mon-pop"><button type="button" data-monback aria-label="베스트 11 닫기">✕</button><div class="mon-xi"></div></div></div>' : '')
        + '</div></div>';
      var ov = el(html).firstChild, box = ov.querySelector('.mon-box'), panel = ov.querySelector('.mon-shade'), opener = ov.querySelector('[data-monxi]');
      [].forEach.call(ov.querySelectorAll('.mon-coach li'), function (item) { item.title = item.textContent; });
      // mon-v2: keep the existing formation selector and player drill-down, without laying out a hidden pitch.
      if (panel) panel.querySelector('.mon-xi').monDraw = function () {
        this.innerHTML = mxBlock(d, G, title, 0.4, 'month');
        monV2Pitch(this);
      };
      function sheet(open) {
        var inner = panel.querySelector('.mon-xi');
        if (open && !inner.firstChild) { inner.innerHTML = xi; monV2Pitch(inner); }
        panel.hidden = !open;
        opener.setAttribute('aria-expanded', open ? 'true' : 'false');
        [].forEach.call(box.children, function (node) { if (node !== panel) node.inert = open; });
        (open ? panel.querySelector('[data-monback]') : opener).focus({ preventScroll: true });
      }
      function detach() {
        document.removeEventListener('keydown', monKey);
        ov.remove();
      }
      function done() {
        if (!ov.isConnected) return;
        detach();
        try { if (onClose) onClose(); } catch (e) { }
      }
      var escSheet = 0, cmp = null;
      function showCompare(open) {
        if (open) {
          cmp = comparison();
          box.prepend(cmp);
        } else { cmp.remove(); cmp = null; }
        box.classList.toggle('mon-comparing', open);
        box.setAttribute('aria-labelledby', open ? 'mon-cmp-title' : 'mon-title');
        if (box.style.translate) {
          const [x, y] = box.style.translate.split(/\s+/);
          pfClamp(box, parseFloat(x) || 0, parseFloat(y) || 0);
        }
        box.querySelector(open ? '[data-monreturn]' : '[data-moncmp]').focus({ preventScroll: true });
      }
      function monKey(e) {
        if (panel && !panel.hidden && e.key === 'Tab') {
          var first = panel.querySelector('[data-monback]'), last = panel.querySelector('select') || first;
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          return;
        }
        if (e.key !== 'Escape' || e.defaultPrevented) return;
        // mon-v2 fix: overlay removed from outside → drop this listener instead of eating every Esc
        if (!ov.isConnected) { document.removeEventListener('keydown', monKey); return; }
        e.preventDefault();
        // mon-v2 fix: the global Esc→.tw-x click (window capture) must not close the report after closing the XI sheet
        if (cmp) { showCompare(false); escSheet = Date.now(); }
        else if (panel && !panel.hidden) { sheet(false); escSheet = Date.now(); }
        else if (Date.now() - escSheet >= 120) done();
      }
      // mon-v2: expanding a log after dragging must not push the controls off the screen.
      var log = ov.querySelector('.mon-log');
      if (log) log.addEventListener('toggle', function () {
        if (!ov.isConnected || !box.style.translate) return;
        var tr = box.style.translate.split(/\s+/);
        pfClamp(box, parseFloat(tr[0]) || 0, parseFloat(tr[1]) || 0);
      });
      ov.monDetach = detach;
      ov.addEventListener('click', function (e) {
        var g = e.target.closest('[data-mongo]');
        if (cmp) {
          if (e.target === ov || e.target.closest('[data-monreturn],.tw-x')) { showCompare(false); escSheet = Date.now(); }
          return;
        }
        if (e.target.closest('[data-moncmp]')) { showCompare(true); return; }
        if (e.target.closest('[data-monxi]')) { sheet(true); return; }
        if (e.target === panel || e.target.closest('[data-monback]')) { sheet(false); return; }
        if (e.target.closest('[data-monbig]')) {
          try { localStorage.setItem('yagobi.v6.monbig', big ? '0' : '1'); } catch (er) { }
          detach(); openMonthPopup(d, m, onClose); return;
        }
        if (g) {
          var to = g.getAttribute('data-mongo');
          done();
          if (to === 'youth') { state.youthTab = 'report'; state.yrMonth = m; }
          try { showView(to); } catch (er) { }
          return;
        }
        if (e.target === ov || e.target.closest('.tw-x')) { if (Date.now() - escSheet < 120) return; done(); }
        else if (e.target.closest('[data-pid]')) setTimeout(done, 0);
      });
      document.addEventListener('keydown', monKey);
      document.body.appendChild(ov);
    }
  } };
})(window.YG);
