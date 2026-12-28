/* Yagobi — 경기 종료 한 장. Mounted only by the main page after a result.
   All text and geometry are painted locally. The preview is the download canvas. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || !Y.mods || Y.mods.ftcard) return;

  function str(x) { return typeof x === 'string' ? x.replace(/\s+/g, ' ').trim() : ''; }
  function name(x) { return str(Y.cleanName ? Y.cleanName(str(x)) : x); }
  function day(x) { return str(x).slice(0, 10); }
  function num(x, integer) {
    if (typeof x !== 'number' && !(typeof x === 'string' && /^\d+(\.\d+)?$/.test(x.trim()))) return null;
    return Number.isFinite(+x) && +x >= 0 && (!integer || Number.isInteger(+x)) ? +x : null;
  }
  function list(x) { return Array.isArray(x) ? x : []; }
  function pick(rows, fn) {
    for (var i = 0; i < rows.length; i++) { var v = fn(rows[i]); if (v != null && v !== '') return v; }
    return null;
  }
  function fixture(d, g, rec) {
    var club = name(d.club), home = rec ? name(rec.home) : g.home === false ? name(g.opp) : club;
    var away = rec ? name(rec.away) : g.home === false ? club : name(g.opp);
    var hs = num(rec ? rec.hs : g.home === false ? g.ga : g.gf, true);
    var as = num(rec ? rec.as : g.home === false ? g.gf : g.ga, true);
    if (!home || !away || hs == null || as == null || (!rec && g.home == null)) return null;
    return { date: day((rec || g).date), home: home, away: away, hs: hs, as: as,
      mine: home === club ? true : away === club ? false : null, comp: str((rec || g).comp) };
  }
  // No cross-match substitutions, even after a rollback or a last-minute score correction.
  function matches(f, r) {
    return r && f.date && day(r.date) === f.date && name(r.home) === f.home && name(r.away) === f.away &&
      num(r._rawHs != null ? r._rawHs : r.hs, true) === f.hs && num(r._rawAs != null ? r._rawAs : r.as, true) === f.as;
  }
  function resultFor(f, g) {
    return g && day(g.date) === f.date && g.home === f.mine && name(g.opp) === (f.mine ? f.away : f.home) &&
      num(g.gf, true) === (f.mine ? f.hs : f.as) && num(g.ga, true) === (f.mine ? f.as : f.hs);
  }
  function position(prev, d, g, f) {
    if (!g || !g.league || g.fast || !f.date || f.mine == null) return null;
    var a = prev && prev.status, b = d.status || {}, last = list(d.recent)[0];
    if (last && !resultFor(f, last)) return null;
    var from = a && num(a.position, true), to = num(b.position, true);
    if (!to) return null;
    if (a && (prev.club && prev.club !== d.club || prev.season && d.season && prev.season !== d.season)) return null;
    if (a && a.played != null && b.played != null && +b.played !== +a.played + 1) return null;
    // Historical reports have no previous snapshot. Only use the last two known rounds
    // for the latest confirmed league result when they line up with the current table.
    if (!from && last && +b.played > 1) {
      var rounds = list(d.chart && d.chart.rounds).filter(function (r) { return r && r.pos > 0; });
      var p = rounds[rounds.length - 2], q = rounds[rounds.length - 1];
      if (p && q && +p.round === +b.played - 1 && +q.round === +b.played && +q.pos === to &&
          q.res === (+g.gf > +g.ga ? 'W' : +g.gf === +g.ga ? 'D' : 'L')) from = num(p.pos, true);
    }
    return from ? { from: from, to: to, delta: from - to } : null;
  }
  function pair(records, key, integer) {
    return pick(records, function (m) {
      var l = num(m.hStats && m.hStats[key], integer), r = num(m.aStats && m.aStats[key], integer);
      return l == null || r == null ? null : [l, r];
    });
  }
  function star(records) {
    var who = pick(records, function (m) { return name(m.potm); }); if (!who) return null;
    var rating = pick(records, function (m) {
      // ft-one-rate-v1: the man's own line first, the same number the rating lists show
      var men = list(m.hMen).concat(list(m.aMen)).filter(function (p) { return p && name(p.name) === who; });
      var r = men.length === 1 ? num(men[0].rating) : null;
      if (r > 0 && r <= 10) return r;
      r = name(m.potm) === who ? num(m.potmRating) : null;
      return r > 0 && r <= 10 ? r : null;
    });
    return rating ? { name: who, rating: rating.toFixed(1) } : null;
  }
  function minute(t, approximate) {
    var m = /(\d{1,3})(?:\s*\+\s*(\d{1,2}))?/.exec(String(t == null ? '' : t));
    return m ? (approximate ? '~' : '') + m[1] + (m[2] ? '+' + m[2] : '') + '′' : '';
  }
  // Raw own goals can appear in either incident list, sometimes in both.
  // Only a unique squad or bench match proves which team conceded.
  function ownGoalSide(records, player) {
    var key = name(player); if (!key) return null;
    function member(roster, bench) {
      return records.some(function (m) {
        return list(m[roster]).concat(list(m[bench])).some(function (p) { return p && name(p.name) === key; });
      });
    }
    var home = member('hMen', 'hBench'), away = member('aMen', 'aBench');
    return home === away ? null : away;
  }
  function incidents(m, records, side) {
    var out = [], seen = new Set();
    [true, false].forEach(function (filed) {
      list(filed ? m.hInc : m.aInc).forEach(function (i) {
        if (!i) return;
        var kind = Y.mcIncKind(i.type), og = kind === 'og';
        if (og) {
          if (ownGoalSide(records, i.p) !== side) return;
          var key = name(i.p) + '|' + minute(i.time);
          if (seen.has(key)) return;
          seen.add(key);
        } else if (kind !== 'goal' || filed !== side) return;
        out.push({ k: 'goal', home: side, who: i.p, t: i.time, inc: 1, og: og, raw: true });
      });
    });
    return out.sort(function (a, b) { return (parseInt(a.t, 10) || 0) - (parseInt(b.t, 10) || 0); });
  }
  function goals(records, live, side, total) {
    if (!total) return [];
    var candidates = [], best = [], quality = -1;
    records.forEach(function (m) {
      candidates.push(list(m.ev));
      if (Y.mcIncKind) candidates.push(incidents(m, records, side));
    });
    candidates.push(list(live));
    candidates.forEach(function (rows) {
      var scored = rows.filter(function (e) {
        if (!e || e.k !== 'goal') return false;
        var countedFor = e.og && !e.raw ? ownGoalSide(records, e.who) : null;
        return (countedFor == null ? e.home : countedFor) === side;
      });
      if (!scored.length || scored.length > total) return;
      var weight = 0, found = [];
      scored.forEach(function (e) {
        var who = name(e.who); if (!who) return;
        var t = minute(e.tx || e.t, !e.tx && !e.inc);
        found.push({ name: who + (e.og ? ' (자책)' : e.pen ? ' (PK)' : ''), minute: t });
        weight += 1000 + (t ? 4 : 0) + (e.inc ? (e.raw ? 1 : 3) : 0) + (e.og || e.pen ? 1 : 0);
      });
      if (weight > quality) { quality = weight; best = found; }
    });
    return best;
  }
  function model(prev, d, g, rec) {
    if (!d || (!g && !rec)) return null;
    var f = fixture(d, g, rec); if (!f) return null;
    var store = {}, lm = d.liveMatch && d.liveMatch.match;
    try { if (Y.mcStore) store = Y.mcStore(d) || {}; } catch (ignore) { /* read-only cache unavailable */ }
    var saved = list(store.list).find(function (r) { return matches(f, r); });
    var records = [rec, d.lastMatch, saved, lm, Y.state && Y.state.mcFinal && Y.state.mcFinal.m].filter(function (r, i, all) {
      if (!r || all.indexOf(r) !== i || r !== rec && !matches(f, r)) return false;
      if (r === lm && !r.done && !/^full\s*-?\s*time$/i.test(str(r.period))) return false;
      return true;
    });
    var recent = list(d.recent).find(function (r) { return resultFor(f, r); });
    g = recent || g || {};
    var live = store.live && records.some(function (r) {
      return store.live.id === [r.date, r.home, r.away].join('|');
    }) ? store.live.ev : null;
    // ft-replay-v1 (PC kit9 12-19: MIL 1-1 BIR popup named Ivanović 64′ / Gray 12′ from an earlier unsaved play of the same fixture, same score;
    //   real Stansfield 10′ / Doughty 17′): when this play's own live goals add up to the score, the archived record of the fixture is an older play
    var liveGoals = list(live).filter(function (e) { return e && e.k === 'goal'; }).length;
    if (saved && liveGoals && liveGoals === f.hs + f.as && saved !== rec) records = records.filter(function (r) { return r !== saved; });
    f.hg = goals(records, live, true, f.hs);
    f.ag = goals(records, live, false, f.as);
    if (f.hg.length + f.ag.length < f.hs + f.as) {
      var summary = pick(records, function (r) { return str(r.scorers); });
      if (summary && ((!f.hg.length && !f.ag.length) || /[′'분]/.test(summary))) {
        f.scorers = summary; f.hg = []; f.ag = [];
      }
    }
    f.star = star(records);
    f.rank = position(prev, d, g, f);
    if (f.rank) {
      var comp = str(f.comp || g.comp).replace(/\s+/g, '').toLowerCase();
      var pending = list(d.liveMatch && d.liveMatch.scores).some(function (r) {
        return r && !r.mine && r.home && r.away && (r.home !== f.home || r.away !== f.away) &&
          comp && str(r.comp || r.competition).replace(/\s+/g, '').toLowerCase() === comp &&
          day(r.date) === f.date && r.live === true && r.done === false;
      });
      f.rank.basis = pending ? '다른 경기 진행 중' : '현재 집계';
    }
    f.xg = pair(records, 'ExpectedGoals', false);
    f.shots = pair(records, 'TotalShots', true);
    f.sot = pair(records, 'ShotsOnTarget', true);   // ft-hero-v1 (jacob '경기 기록 중요한거 한두개 더')
    f.poss = pair(records, 'TotalPossession', true);
    if (f.poss && (f.poss[0] + f.poss[1] < 90 || f.poss[0] + f.poss[1] > 110)) f.poss = null;
    // ft-hero-v1 (jacob 12-16 '이느낌을 메인으로 로고넣고'): both crests on the card, same sources as the popup header.
    try {
      var src = function (id, nm) { return Y.logoSrc ? Y.logoSrc(id, nm) : id != null ? '/img/club/' + id : null; };
      var own = d.hasCrest ? '/img/crest?v=' + encodeURIComponent(str(d.club)) : null;
      var hId = pick(records, function (r) { return r.homeLogo != null ? r.homeLogo : null; });
      var aId = pick(records, function (r) { return r.awayLogo != null ? r.awayLogo : null; });
      if (g.logo != null && f.mine === true && aId == null) aId = g.logo;
      if (g.logo != null && f.mine === false && hId == null) hId = g.logo;
      f.hc = f.mine === true && own || (hId != null ? src(hId, f.home) : null);
      f.ac = f.mine === false && own || (aId != null ? src(aId, f.away) : null);
      if (!f.hc || !f.ac) { f.hc = f.ac = null; }   // Fable: one crest alone looks lopsided → none
    } catch (ignore) { /* no crest, plain card */ }
    var color = /^#?([a-f\d]{6})$/i.exec(str(d.color));
    f.color = color && f.mine != null ? '#' + color[1] : null;
    var win = f.hs !== f.as && (f.hs > f.as) === f.mine;
    f.outcome = f.mine == null ? '' : g.penWin ? '승부차기 승' : g.penLoss ? '승부차기 패' : f.hs === f.as ? '무승부' : win ? '승리' : '패배';
    return f;
  }
  function draw(canvas, f, crest) {
    crest = crest || {};
    canvas.width = 1280; canvas.height = 720;
    var c = canvas.getContext('2d'), paper = '#f7f8fc', gray = '#abb6c9', gold = '#ffbb43';
    function rect(x, y, w, h, color) { c.fillStyle = color; c.fillRect(x, y, w, h); }
    function poly(points, color) {
      c.beginPath(); points.forEach(function (p, i) { if (!i) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); });
      c.closePath(); c.fillStyle = color; c.fill();
    }
    function stripe(x, y, w, h, dx, color) { poly([[x, y], [x+w, y], [x+w-dx, y+h], [x-dx, y+h]], color); }
    function pill(x, y, w, h, r, color) {
      c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = color; c.fill();
    }
    function label(s, x, y, size, color, align, max, weight) {
      if (s == null || s === '') return;
      s = String(s); c.textAlign = align || 'left'; c.textBaseline = 'middle'; c.fillStyle = color;
      function font(n) { c.font = (weight || 700) + ' ' + n + 'px "Segoe UI", YgLatin,"Malgun Gothic", sans-serif'; }
      font(size);
      if (max && c.measureText(s).width > max) {
        font(Math.max(Math.min(19, size), Math.floor(size * max / c.measureText(s).width)));
        if (c.measureText(s).width > max) {
          var chars = Array.from(s).slice(0, 150);
          while (chars.length && c.measureText(chars.join('') + '…').width > max) chars.pop();
          s = chars.join('') + '…';
        }
      }
      c.fillText(s, x, y);
    }
    var cells = [];
    if (f.star) cells.push('star');
    if (f.rank) cells.push('rank');
    if (f.xg || f.shots || f.sot || f.poss) cells.push('stats');
    var filled = cells.length > 0, top = filled ? 0 : 90;
    rect(0, 0, 1280, 720, '#0b101a');
    var shade = c.createLinearGradient(0, 0, 1280, 460);
    shade.addColorStop(0, '#202737'); shade.addColorStop(0.56, '#101622'); shade.addColorStop(1, '#151e2d');
    rect(0, 0, 1280, 720, shade);
    var club = f.color || '#35435d', left = f.mine !== false;
    var glow = c.createRadialGradient(left ? 110 : 1170, 180, 10, left ? 110 : 1170, 180, 650);
    glow.addColorStop(0, club + '77'); glow.addColorStop(1, club + '00');
    rect(0, 0, 1280, 720, glow);
    for (var i = 0; i < 7; i++) stripe((left ? 30 : 1150) + i * 41, 0, 18, 550, 245, '#ffffff06');
    // A centre circle, faint halfway line and flank stripes keep the teams legible on light kits.
    c.strokeStyle = '#ffffff0d'; c.lineWidth = 2;
    c.beginPath(); c.arc(640, 286 + top, 173, 0, Math.PI * 2); c.stroke();
    rect(639, 98, 2, 374 + top * 2, '#ffffff0a');
    rect(0, 0, 1280, 12, club);
    stripe(1124, 0, 167, 12, 8, gold);
    stripe(1109, 0, 7, 12, 8, gold);
    for (i = 0; i < 3; i++) stripe(67 + 12*i, 47, 8, 24, 11, gold);
    label('YAGOBI', 110, 58, 24, paper, 'left', 130, 900);
    rect(232, 47, 1, 25, '#ffffff40');
    label('경기 종료', 256, 58, 21, paper);
    label([f.comp, f.date.replace(/-/g, '.')].filter(Boolean).join('    /    '), 1224, 58, 21, '#d5dce7', 'right', 780, 600);
    rect(56, 99, 1168, 1, '#ffffff25');

    var mid = top + 247, anyGoals = f.hg.length || f.ag.length || f.scorers, logos = !!(crest.h || crest.a);
    if (!anyGoals) mid += 34;
    function badge(img, x, y, box) {
      if (!img || !img.naturalWidth) return;
      var k = Math.min(box / img.naturalWidth, box / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      c.save(); c.shadowColor = '#00000099'; c.shadowBlur = 18; c.shadowOffsetY = 6;
      c.drawImage(img, x - w/2, y - h/2, w, h); c.restore();
    }
    function team(isHome) {
      var x = isHome ? 263 : 1017, mine = f.mine === isHome, players = isHome ? f.hg : f.ag;
      var role = isHome ? 'H O M E' : 'A W A Y', img = isHome ? crest.h : crest.a;
      var has = img && img.naturalWidth;
      if (has && crest.wm !== false) { c.save(); c.globalAlpha = 0.08; badge(img, x, mid + 10, 330); c.restore(); }
      label(role, x, mid-64, 18, mine ? gold : gray, 'center', 340, 800);
      if (has) {
        // Crest beside the name on the outer side (TV score-bug order: crest · home  2-0  away · crest).
        var nm = isHome ? f.home : f.away, size = 53;
        c.font = '800 ' + size + 'px "Segoe UI", YgLatin,"Malgun Gothic", sans-serif';
        var tw = Math.min(c.measureText(nm).width, 300), gw = 64 + 14 + tw, gx = x - gw/2;
        if (isHome) { badge(img, gx + 32, mid, 64); label(nm, gx + 78 + tw/2, mid, size, paper, 'center', 300, 800); }
        else { label(nm, gx + tw/2, mid, size, paper, 'center', 300, 800); badge(img, gx + tw + 14 + 32, mid, 64); }
      } else label(isHome ? f.home : f.away, x, mid, 53, paper, 'center', 425, 800);
      if (mine && f.color) { rect(x-42, mid+49, 84, 6, '#ffffff25'); rect(x-41, mid+50, 82, 4, f.color); }
      if (!players.length) return;
      var rows = players.map(function (p) { return { name: p.name, times: p.minute }; });
      if (rows.length > 3) {
        var grouped = new Map();
        rows.forEach(function (row) {
          if (!grouped.has(row.name)) grouped.set(row.name, row);
          else if (row.times) grouped.get(row.name).times += '  ' + row.times;
        });
        rows = Array.from(grouped.values());
      }
      var dense = rows.length > 4, n = dense ? Math.min(rows.length, 6) : rows.length;
      rows.slice(0, n).forEach(function (p, k) {
        var y = mid + 92 + k * (dense ? 20 : n === 4 ? 27 : 34), font = dense ? 17 : n === 4 ? 21 : 24;
        if (rows.length > n && k === n-1) { label('외 ' + (rows.length-n+1) + '명', x, y, font, gray, 'center'); return; }
        if (!p.times) { label(p.name, x, y, font, '#e9edf5', 'center', 415, 600); return; }
        label(p.name, x-8, y, font, '#e9edf5', 'right', 210, 600);
        label(p.times, x+8, y, font, mine ? gold : '#c2cde0', 'left', 210);
      });
    }
    team(true); team(false);
    label(f.hs, 563, mid-6, 150, paper, 'center', 130, 900);
    label(f.as, 717, mid-6, 150, paper, 'center', 130, 900);
    rect(624, mid+4, 32, 11, '#a6b2c8');
    var outcome = f.outcome && ((f.mine ? '홈 ' : '원정 ') + f.outcome);
    if (outcome) {
      var w = outcome.length > 6 ? 204 : 146;
      pill(640-w/2, mid+94, w, 44, 22, gold);
      label(outcome, 640, mid+115, 22, '#18150e', 'center', w-18, 800);
    }
    if (f.scorers) label(f.scorers, 640, mid+175, 23, '#e9edf5', 'center', 1080, 600);
    var gap = 16, width = (1168 - gap * (cells.length-1)) / Math.max(1, cells.length);
    cells.forEach(function (kind, j) {
      var x = 56 + j * (width+gap), cx = x + width/2;
      pill(x, 481, width, 178, 16, '#ffffff19');
      pill(x+1, 482, width-2, 176, 15, '#101723');
      var title = kind === 'star' ? 'MOM' : kind === 'rank' ? '리그 순위 · ' + f.rank.basis : '경기 기록';
      label(title, x+26, 517, 21, gray);
      if (kind === 'star') {
        var rays = [];
        for (var k = 0; k < 10; k++) {
          var phi = k * Math.PI / 5 - Math.PI/2, rad = k % 2 ? 7 : 15;
          rays.push([x+width-40 + Math.cos(phi)*rad, 519 + Math.sin(phi)*rad]);
        }
        poly(rays, gold);
        label(f.star.name, x+26, 591, 38, paper, 'left', width-152, 800);
        label(f.star.rating, x+width-26, 588, 46, gold, 'right', 96, 800);
      } else if (kind === 'rank') {
        var d = f.rank.delta;
        label(d > 0 ? '▲ ' + d : d < 0 ? '▼ ' + -d : '유지', x+width-26, 517, 21, d > 0 ? '#69e5b1' : d < 0 ? '#ff918d' : gray, 'right');
        label(f.rank.from + '위', cx-37, 591, 36, '#b9c3d3', 'right', 115);
        label('→', cx, 589, 35, gray, 'center');
        label(f.rank.to + '위', cx+37, 589, 44, paper, 'left', 120, 800);
      } else {
        var stats = [];
        if (f.xg) stats.push(['xG', f.xg[0].toFixed(2), f.xg[1].toFixed(2)]);
        if (f.shots) stats.push(['슈팅', f.shots[0], f.shots[1]]);
        if (f.sot) stats.push(['유효 슈팅', f.sot[0], f.sot[1]]);
        if (f.poss) stats.push(['점유율', f.poss[0] + '%', f.poss[1] + '%']);
        // Up to 4 rows: a wide box lays them 2 × 2, a narrow one stacks them smaller.
        var wide = stats.length > 2 && width > 700, per = wide ? Math.ceil(stats.length / 2) : stats.length;
        var tight = !wide && stats.length > 2, step = tight ? 27 : 51, big = tight ? 22 : 29, gapX = tight ? 92 : 100;
        stats.forEach(function (s, k) {
          var col = wide ? Math.floor(k / per) : 0, row = wide ? k % per : k;
          var sx = wide ? x + width * (col ? 0.72 : 0.28) : cx;
          var y = stats.length === 1 ? 590 : (tight ? 550 : 565) + row * step;
          label(s[1], sx-gapX, y, big, f.mine === true ? gold : paper, 'center', 110);
          label(s[0], sx, y, 19, '#bdc7d8', 'center', 96);
          label(s[2], sx+gapX, y, big, f.mine === false ? gold : paper, 'center', 110);
        });
      }
    });
    rect(56, 692, 1168, 2, '#ffffff17'); rect(56, 692, 112, 2, gold);
  }

  function download(canvas, f, button, status) {
    if (button.disabled) return;
    button.disabled = true;
    function fail() { button.disabled = false; status.textContent = '저장 실패 · 다시 눌러 주세요'; }
    try {
      canvas.toBlob(function (blob) {
        if (!blob) { fail(); return; }
        var url, a;
        try {
          url = URL.createObjectURL(blob);
          a = document.createElement('a'); a.href = url;
          a.download = ('Yagobi_' + f.date + '_' + f.home + '_' + f.away).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 145) + '.png';
          document.body.appendChild(a); a.click();
          status.textContent = '1280 × 720  ·  PNG'; button.disabled = false;
        } catch (err) { fail(); }
        finally { if (a) a.remove(); if (url) setTimeout(function () { URL.revokeObjectURL(url); }, 3000); }
      }, 'image/png');
    } catch (err) { fail(); }
  }
  function mount(slot, prev, d, g, rec) {
    var f = model(prev, d, g, rec);
    var host = slot.closest('.mrcard');
    if (!f) { slot.hidden = true; slot.replaceChildren(); if (host) host.classList.remove('ft-hero'); return; }
    var stamp = JSON.stringify(f);
    if (slot.ftStamp === stamp && !slot.hidden) return;
    var canvas = document.createElement('canvas'), crest = {};
    draw(canvas, f, crest);
    // Crests come from the app's own server (same origin: the PNG export stays allowed). Redraw once both settle.
    var wait = [['h', f.hc], ['a', f.ac]].filter(function (x) { return x[1]; }), left = wait.length;
    wait.forEach(function (x) {
      var im = new Image();
      im.onload = im.onerror = function () {
        if (im.naturalWidth) crest[x[0]] = im;
        if (--left === 0 && slot.ftStamp === stamp && crest.h && crest.a) draw(canvas, f, crest);
      };
      im.src = x[1];
    });
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', [f.home, f.hs, '대', f.as, f.away, f.outcome].join(' '));
    canvas.style.cssText = 'display:block;width:100%;height:auto;border-radius:10px';
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:8px';
    var status = document.createElement('span');
    status.style.cssText = 'font:600 12px "Segoe UI",sans-serif;opacity:.8';
    status.setAttribute('role', 'status'); status.textContent = '1280 × 720  ·  PNG';
    var save = document.createElement('button');
    save.type = 'button'; save.textContent = '그림 저장';
    save.style.cssText = 'background:#ffbb43;color:#17140c;font-weight:800;border:0;border-radius:8px;padding:8px 16px;cursor:pointer';
    save.onclick = function (e) {
      e.stopPropagation();
      // A report can arrive after the existing popup has stopped polling.
      // Re-read the same fixture only, and export exactly what the user sees.
      var latest = Y.state && Y.state.data;
      if (!rec && latest && latest.club === d.club && latest.career === d.career && latest.season === d.season &&
          resultFor(f, list(latest.recent)[0])) {
        var next = model(prev, latest, g);
        if (next && JSON.stringify(next) !== stamp) { draw(canvas, next, crest); f = next; stamp = slot.ftStamp = JSON.stringify(next); }
      }
      download(canvas, f, save, status);
    };
    var card = slot.closest('.mrcard');
    if (card) { card.style.maxHeight = '82vh'; card.style.overflowY = 'auto'; }
    slot.style.cssText = slot.closest('.mr-r') ? 'width:100%;margin:0 0 12px;box-sizing:border-box'   // ft-2col-v1: top of the right column, full column width
      : 'width:100%;max-width:' + (rec ? '900px' : '480px') + ';margin:16px auto;box-sizing:border-box';
    row.append(status, save); slot.replaceChildren(canvas, row); slot.ftStamp = stamp; slot.hidden = false;
    if (card && !rec) card.classList.add('ft-hero');   // ft-hero-v1: the card is the popup's main score (only once it is really up)
  }
  Y.mods.ftcard = { mount: mount, model: model, draw: draw };
})();
