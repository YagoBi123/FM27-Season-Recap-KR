/* numline-v1 · 등번호 계보. shirtsTick and lgTick continue recording before
   this room has ever opened. Index those records on demand, then update just
   the current squad on the existing shirt tick. No new FM reads or timers. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.numline) return;
  var H = window.YG_NL(), esc = Y.esc, last = '', fold = '', scope = '', expanded = new Set();
  function valid(n) { return Number.isInteger(+n) && +n > 0 && +n < 100; }
  function list(a) { return Array.isArray(a) ? a : []; }
  function key(d) { return Y.careerKey(d, 'numline'); }
  function book(d) {
    var b = Y.loadJson(key(d), null);
    return b && b.v === 1 && b.clubs && typeof b.clubs === 'object' ? b : { v: 1, clubs: {} };
  }
  function bucket(b, k) {
    if (!Object.prototype.hasOwnProperty.call(b, k) || !b[k] || typeof b[k] !== 'object')
      Object.defineProperty(b, k, { value: {}, enumerable: true, writable: true, configurable: true });
    return b[k];
  }
  // Multiple holders can occur in one season. Keep the order from the shirt
  // ledger; a refresh updates the player, it never adds his totals again.
  function put(years, season, num, p, fill) {
    if (!season || !valid(num) || !p || !p.name) return;
    num = +num;
    var row = bucket(years, season), group = row[num] = list(row[num]);
    var entry = group.find(function (x) { return H.same(x, p); });
    if (!entry) { entry = {}; group.push(entry); }
    else if (fill) {
      if (entry.r == null && p.rating > 0 && entry.a === +p.apps) entry.r = +p.rating;
      return;
    }
    // A → B → A during one season: match shirtsTick's latest-stint rule.
    if (entry !== group[group.length - 1]) { group.splice(group.indexOf(entry), 1); group.push(entry); }
    entry.n = Y.cleanName(p.name);
    if (p.id != null) entry.id = p.id;
    entry.a = +p.apps || 0; entry.g = +p.goals || 0; entry.s = +p.assists || 0;
    entry.r = p.rating > 0 ? +p.rating : null;
  }
  function backfill(d, years, C) {
    var legend = H.legend(d).p;
    Object.keys(C).forEach(function (num) {
      list(C[num]).forEach(function (h) {
        if (!h || !h.n) return;
        var player = legend[H.id(h.id, h.n)] || {};
        Object.keys(h.seas || {}).forEach(function (season) {
          var v = h.seas[season], l = (player.s || {})[season];
          if (!v) return;
          // A player can change shirts mid-year. Don't attach a rating from a
          // later spell to an earlier shirt or estimate one from appearances.
          put(years, season, num, { name: h.n, id: h.id, apps: v.a, goals: v.g, assists: v.s,
            rating: v.r || (l && l[0] === v.a && l[1] === v.g && l[2] === v.s ? l[3] : null) }, true);
        });
      });
    });
    function saved(s) {
      if (s && s.club === d.club && s.season) list(s.squad).forEach(function (p) {
        if (p) put(years, s.season, p.number, p, true);
      });
    }
    list(Y.loadJson(H.snapshots(d), [])).forEach(function (x) { saved(x && x.d); });
    list(d.careerSeasons).forEach(saved);
    list(d.legends).forEach(function (l) {
      if (!l || (l.club && l.club !== d.club)) return;
      list(l.list).forEach(function (s) {
        if (s) put(years, s.s, s.number, { name: l.name, id: l.id, apps: s.a, goals: s.g, assists: s.x, rating: s.r }, true);
      });
    });
  }
  function byApps(a, b) { return (+b.apps || 0) - (+a.apps || 0) || (+b.minutes || 0) - (+a.minutes || 0); }
  function holders(d, C) {
    var players = {};
    list(d.squad).forEach(function (p) {
      if (!p || !p.name || !valid(p.number)) return;
      var n = +p.number, hs = list(C[n]), holder = hs[hs.length - 1], old = players[n];
      if (!old || H.same(holder, p) || (!H.same(holder, old) && byApps(p, old) < 0)) players[n] = p;
    });
    return players;
  }
  function update(d, C, full) {
    if (!d || !d.club || !d.season) return null;
    var now = holders(d, C), nums = Object.keys(now), sig = key(d) + '|' + d.club + '|' + d.season + '|' + JSON.stringify(nums.map(function (n) {
      var p = now[n]; return [n, p.id, p.name, p.apps, p.goals, p.assists, p.rating];
    }));
    if (!full && (!nums.length || sig === last)) return null;
    var b = book(d), years = bucket(b.clubs, d.club), before = JSON.stringify(years);
    if (full) backfill(d, years, C);
    nums.forEach(function (n) { put(years, d.season, n, now[n]); });
    if (before === JSON.stringify(years) || Y.saveJson(key(d), b)) last = sig;
    return { now: now, years: years };
  }
  function tick(d, C) {
    if (d && d.phase !== 'review') update(d, C, false);
  }
  function review(d) {
    if (!d || !d.club || !d.season) return '';
    var data = d === Y.state.data ? update(d, (H.shirts(d).clubs || {})[d.club] || {}, true) : null;
    var now = data ? data.now : holders(d, {}), p = now[10] || Object.values(now).sort(byApps)[0];
    if (!p) {
      // A thin snapshot may omit its squad. Use only the chosen club and season.
      var years = data ? data.years : (book(d).clubs[d.club] || {}), season = years[d.season] || {};
      var prior = Object.keys(season).filter(valid).map(function (n) {
        var last = list(season[n]).slice(-1)[0];
        return last && { number: +n, name: last.n, apps: last.a, goals: last.g };
      }).filter(function (x) { return x && x.name; });
      p = prior.find(function (x) { return x.number === 10; }) || prior.sort(byApps)[0];
    }
    if (!p) return '';
    return '<p class="rvx-note nl-review">올해의 ' + (+p.number) + '번: ' + esc(Y.cleanName(p.name)) + ' · ' + (+p.goals || 0) + '골</p>';
  }
  function generations(years, seasons, n) {
    var run = [];
    seasons.forEach(function (year) {
      list(years[year][n]).forEach(function (x) {
        if (!x || !x.n) return;
        var prior = run[run.length - 1];
        if (!prior || !H.same(prior.h, { name: x.n, id: x.id })) {
          prior = { from: year, i: run.length + 1, stats: [] }; run.push(prior);
        }
        prior.to = year; prior.h = x; prior.stats.push({ year: year, p: x });
      });
    });
    return run;
  }
  function lead(now) {
    return now.g > 0 ? +now.g + '골' : now.s > 0 ? +now.s + '도움' : (+now.a || 0) + '경기';
  }
  function row(n, run, wearer, retired) {
    var latest = run.slice(-3), cells = latest.map(function (r, i) {
      var h = r.h, current = i === latest.length - 1 && H.same(h, wearer);
      var tag = current ? '지금' : r.i + '대', span = r.from === r.to ? r.to : r.from.slice(0, 4) + '–' + r.to;
      return '<span class="nl-cell' + (current ? ' nl-active' : '') + '"><span class="nl-period"><b>' + tag + '</b>' + esc(span) + '</span>'
        + '<strong title="' + esc(h.n) + '">' + esc(h.n) + '</strong><span class="nl-stat">' + lead(h) + '</span></span>';
    }).join('<span class="nl-arrow" aria-hidden="true">→</span>');
    var history = run.slice().reverse().map(function (r) {
      return r.stats.slice().reverse().map(function (v) {
        var p = v.p;
        return '<div class="nl-data"><span>' + esc(v.year) + '</span><strong>' + esc(p.n) + '</strong>'
          + '<span>' + (+p.a || 0) + '경기</span><span>' + (+p.g || 0) + '골</span><span>' + (+p.s || 0) + '도움</span>'
          + '<span>평점 ' + (p.r > 0 ? Y.num(p.r, 2) : '–') + '</span></div>';
      }).join('');
    }).join('');
    return '<details class="nl-row" data-nl="' + n + '"' + (expanded.has(n) ? ' open' : '') + '><summary title="시즌별 기록 펼치기">'
      + '<span class="nl-shirt">' + n + '</span><span class="nl-track">' + cells + '</span>'
      + '<span class="nl-extra">' + (retired ? '영구결번' : !wearer ? '공석' : run.length + '명') + '</span></summary>'
      + '<div class="nl-stats">' + history + '</div></details>';
  }
  function card(d) {
    if (!d || !d.club || !d.season) return '';
    var data = update(d, (H.shirts(d).clubs || {})[d.club] || {}, true), now = data.now;
    var years = data.years, seasons = Object.keys(years).sort(function (a, b) { return H.year(a) - H.year(b) || a.localeCompare(b); });
    var nums = {}, retired = H.retired(d);
    seasons.forEach(function (s) { Object.keys(years[s]).forEach(function (n) { if (valid(n)) nums[n] = true; }); });
    var all = Object.keys(nums).map(Number), xi = [];
    if (!all.length) return '';
    function add(p) { if (p && xi.length < 11 && !xi.includes(+p.number)) xi.push(+p.number); }
    var squad = Object.values(now);
    list(d.lineup).forEach(function (x) { if (x) add(squad.find(function (p) { return H.same({ id: x.id, n: Y.cleanName(x.name) }, p); })); });
    squad.sort(byApps).forEach(add);
    var main = [1, 7, 9, 10].concat(xi).filter(function (n, i, a) { return nums[n] && a.indexOf(n) === i; });
    var more = all.filter(function (n) { return !main.includes(n); });
    function rows(numbers) { return numbers.map(function (n) { return row(n, generations(years, seasons, n), now[n], retired[n]); }).join(''); }
    Y.esCss('numline-css', 'v6-numline.css');
    var id = key(d) + '|' + d.club, open = fold === id || !main.length;
    if (scope !== id) { expanded.clear(); scope = id; }
    return '<section class="nl-board" aria-label="등번호 계보"><header><h3><i>👕</i> 등번호 계보</h3><span>' + esc(d.club)
      + ' · ' + seasons.length + '시즌</span><small>최근 3대의 마지막 시즌 · 줄을 누르면 전체 기록</small></header>' + rows(main)
      + (more.length ? '<details class="nl-more" data-nl-fold="' + esc(id) + '"' + (open ? ' open' : '') + '><summary>나머지 등번호 ' + more.length + '개</summary>' + rows(more) + '</details>' : '') + '</section>';
  }
  document.addEventListener('toggle', function (ev) {
    var e = ev.target;
    if (!e || !e.matches || !e.isConnected) return;
    if (e.matches('.nl-more')) fold = e.open ? e.getAttribute('data-nl-fold') : '';
    if (e.matches('.nl-row')) {
      if (e.open) expanded.add(+e.dataset.nl); else expanded.delete(+e.dataset.nl);
    }
  }, true);
  function jump(n) {
    if (!valid(n)) return;
    const archive=document.body.classList.contains('yg5'), key=archive?'trophy':'records';
    (Y.state.dirty||={})[key]=true;
    Y.navGo(archive?'trophy@year':key);
    var line = document.querySelector('#view-'+key+' [data-nl="' + Number(n) + '"]');
    if (!line) return;
    var more = line.closest('.nl-more'); if (more) more.open = true;
    line.open = true;
    var focus = function () {
      if (Y.state.view !== key || !line.isConnected) return;
      line.querySelector('summary').focus({ preventScroll: true });
      line.scrollIntoView({ block: 'center' });
    };
    var css = document.getElementById('numline-css');
    if (css && !css.sheet) css.addEventListener('load', focus, { once: true });
    requestAnimationFrame(focus);
  }
  Y.mods.numline = { card: card, tick: tick, review: review, jump: jump };
})(window.YG);
