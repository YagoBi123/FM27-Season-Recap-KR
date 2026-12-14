/* Yagobi — infm-push-v1: App -> DLL draw channel (GET /api/infm, POST /api/infm/push).
   Polls switch state at most 1/s; sends JSON only on change (plus 6 s keepalive while cards are up).
   Read-only on FM; zero win probability anywhere. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.infm)) return;
  Y.mods = Y.mods || {};

  var S = {
    pollAt: 0, pollBusy: false, pushAt: 0, pushBusy: false,
    on: false, words: [], lastSig: '', lastData: null, timer: 0
  };

  function hasWord(w) { return S.words.indexOf(w) >= 0; }

  function readSpoil() {
    try {
      var v = localStorage.getItem('yagobi.spoil');
      if (v === 'ft') return 'ft';
      return v == null || v === '' ? 0 : Math.max(0, Math.min(30, +v || 0));
    } catch (e) { return 0; }
  }

  function liveMatchOf(d) {
    var m = d && d.liveMatch && d.liveMatch.match;
    if (!m || !m.live || m.done || m.replay === 'True') return null;
    if (d.club && Y.cleanName && Y.cleanName(m.home) !== Y.cleanName(d.club) && Y.cleanName(m.away) !== Y.cleanName(d.club)) return null;
    return m;
  }

  function minuteLabel(m) {
    var raw = String((m && m.time) || '').trim();
    if (!raw) return "0'";
    return raw.replace(/['′\s]+$/, '') + "'";
  }

  // ── Match cards hook (Task 7: mcard — pre-match, half-time, full-time; zero win probability) ──
  var MC = {
    calcAt: 0, cached: null, liveId: '', liveSnap: null, liveEndAt: 0,
    prePos: null, preShownId: '', preUntil: 0, preItem: null,
    ftShownId: '', ftUntil: 0, ftItem: null
  };

  function cn(s) { return Y.cleanName ? Y.cleanName(s || '') : String(s || '').trim(); }
  function ln(s) { return Y.lastName ? Y.lastName(cn(s)) : cn(s); }
  function matchKey(m) { return [String((m && m.date) || '').slice(0, 10), cn(m && m.home), cn(m && m.away)].join('|'); }
  function isOurFixture(d, m) {
    if (!d || !d.club || !m || !m.home || !m.away) return false;
    var club = cn(d.club);
    return cn(m.home) === club || cn(m.away) === club;
  }
  function isFtPeriod(per) { return /^(FullTime|FT|AfterExtraTime|AfterPenalties)$/i.test(String(per || '').trim()) || /경기\s*종료/.test(String(per || '')); }
  function findRow(tbl, team) {
    var t = cn(team), R = tbl || [];
    for (var i = 0; i < R.length; i++) if (R[i] && (cn(R[i].team) === t || (team === '__mine__' && R[i].mine))) return R[i];
    return null;
  }
  function fmtForm(f) {
    var s = String(f || '').replace(/[^WDL]/gi, '').toUpperCase().slice(-5);
    return s ? s.split('').join('-') : '-';
  }
  function stVal(m, home, k1, k2) {
    var s = home ? m.hStats : m.aStats;
    if (!s) return null;
    if (s[k1] != null && !isNaN(s[k1])) return +s[k1];
    if (k2 && s[k2] != null && !isNaN(s[k2])) return +s[k2];
    return null;
  }

  function buildPreCard(d, m, mh, id, now) {
    if (Y.loadMod && (!Y.mods || !Y.mods.paper)) Y.loadMod('paper');
    var opp = mh ? m.away : m.home, g = (d.next || [])[0];
    if (!g || cn(g.opp) !== cn(opp)) g = { date: m.date || d.gameDate, opp: opp, home: mh, comp: m.comp || '', league: true };
    var P = null;
    try { P = Y.mods && Y.mods.paper && Y.mods.paper.build ? Y.mods.paper.build(d, g) : null; } catch (e) { P = null; }
    var opRow = (P && P.oppInfo && P.oppInfo.row) || findRow(d.table, opp);
    var meRow = findRow(d.table, '__mine__');
    var ourForm = fmtForm((d.status && d.status.form) || (d.recent || []).slice(0, 5).map(function (r) { return r.res; }).reverse().join(''));
    var opForm = opRow && opRow.form ? fmtForm(opRow.form) : '-';
    var rows = [
      ['상대 흐름', (opRow && opRow.pos ? opRow.pos + '위' : '-'), opForm],
      ['우리 흐름', (meRow && meRow.pos ? meRow.pos + '위' : '-'), ourForm]
    ];
    var lines = [];
    var watch = P && P.oppInfo && P.oppInfo.men && P.oppInfo.men[0];
    if (watch && watch.name) {
      lines.push({ t: '주의 인물 · ' + ln(watch.name) + (watch.rating ? ' (지난 맞대결 ' + (+watch.rating).toFixed(1) + ')' : ''), s: 'accent', b: true });
    }
    var pt = (P && P.oppInfo && ((P.oppInfo.weak && P.oppInfo.weak[0]) || (P.oppInfo.strong && P.oppInfo.strong[0]))) || '';
    if (!pt && meRow && opRow && meRow.points != null && opRow.points != null) {
      var gap = (+meRow.points || 0) - (+opRow.points || 0);
      pt = gap === 0 ? '승점 동률 맞대결' : '승점 ' + Math.abs(gap) + '점 차 ' + (gap > 0 ? '우위' : '추격전');
    }
    if (pt && !/확률/.test(pt)) lines.push({ t: pt, s: 'dim', b: false });

    MC.preShownId = id;
    MC.preUntil = now + 20000;
    return (MC.preItem = {
      id: 'mcard-pre-' + id, kind: 'card', place: 'tr', ttl: 20, ours: true,
      title: '킥오프 · vs ' + cn(opp),
      sub: [opRow && opRow.pos ? opRow.pos + '위' : '', m.comp || ''].filter(Boolean).join(' · '),
      rows: rows, lines: lines
    });
  }

  function buildHtCard(d, m, mh, id) {
    if (Y.loadMod && !Y.htPlan) Y.loadMod('htcheck');
    var sp = Y.spoilSc ? Y.spoilSc(m, true) : { hs: +m.hs || 0, as: +m['as'] || 0 };
    var defs = [
      ['TotalShots', 'Shots', '슈팅', 0],
      ['ShotsOnTarget', '', '유효 슈팅', 0],
      ['ExpectedGoals', '', 'xG', 1],
      ['TotalPossession', 'Possession', '점유율', 2]
    ];
    var rows = [];
    for (var i = 0; i < defs.length; i++) {
      var k = defs[i], hv = stVal(m, true, k[0], k[1]), av = stVal(m, false, k[0], k[1]);
      if (hv == null && av == null) continue;
      var fmt = function (v) { return v == null ? '-' : k[3] === 1 ? (+v).toFixed(1) : k[3] === 2 ? Math.round(v) + '%' : String(Math.round(v)); };
      rows.push([k[2], fmt(hv), fmt(av)]);
    }
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name; });
    var rated = men.filter(function (p) { return p.rating != null && +p.rating > 0; }).sort(function (a, b) { return b.rating - a.rating; });
    var best = rated[0] || null;
    var active = men.filter(function (p) { return !p.red && p.gone !== true && p.off == null && (!best || p !== best || men.length === 1); });
    active.sort(function (a, b) { return ((a.cond != null ? a.cond : 100) - (a.yellow ? 25 : 0)) - ((b.cond != null ? b.cond : 100) - (b.yellow ? 25 : 0)); });
    var warn = active[0] || null, lines = [];
    if (best) lines.push({ t: '최고 · ' + ln(best.name) + ' ' + (+best.rating).toFixed(1) + (best.cond != null ? ' · 체력 ' + best.cond + '%' : ''), s: 'accent', b: true });
    if (warn && (warn.yellow || warn.cond != null)) {
      lines.push({ t: '주의 · ' + ln(warn.name) + (warn.yellow ? ' 경고' : '') + (warn.rating ? ' ' + (+warn.rating).toFixed(1) : '') + (warn.cond != null ? ' · 체력 ' + warn.cond + '%' : ''), s: 'bad', b: false });
    }
    var plan = null;
    try { plan = Y.htPlan ? Y.htPlan(d, m, mh) : null; } catch (e) { plan = null; }
    var tip = plan && plan.tac && plan.tac.h ? String(plan.tac.h).replace(/^[^\w가-힣]+/, '') : (plan && plan.sub ? plan.sub : '');
    if (tip && !/확률/.test(tip)) lines.push({ t: '처방 · ' + tip, s: 'text', b: false });

    return {
      id: 'mcard-ht-' + id, kind: 'card', place: 'tr', ttl: 180, keep: true, ours: true,
      title: '하프타임 · ' + cn(m.home) + ' ' + sp.hs + ' - ' + sp.as + ' ' + cn(m.away),
      sub: m.comp || '전반 요약',
      rows: rows, lines: lines
    };
  }

  function buildFtCard(d, m, mh, id, now) {
    var hs = +m.hs || 0, as = +m['as'] || 0, us = mh ? hs : as, them = mh ? as : hs;
    var res = us > them ? '승' : us < them ? '패' : '무';
    var lines = [], goals = [];
    var pushGoals = function (incList) {
      (incList || []).forEach(function (inc) {
        if (!inc || !inc.p) return;
        var k = Y.mcIncKind ? Y.mcIncKind(inc.type) : (String(inc.type) === '1' ? 'goal' : '');
        if (k === 'goal' || k === 'og') goals.push(ln(inc.p) + (k === 'og' ? '(자책)' : '') + (inc.time ? ' ' + String(inc.time).replace(/['′\s]+$/, '') + "'" : ''));
      });
    };
    pushGoals(m.hInc); pushGoals(m.aInc);
    if (goals.length) lines.push({ t: '득점 · ' + goals.slice(0, 5).join(', '), s: 'text', b: false });

    var ours = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && p.rating != null && +p.rating > 0; })
      .sort(function (a, b) { return b.rating - a.rating; });
    var momName = m.potm ? ln(m.potm) : (ours[0] ? ln(ours[0].name) : '');
    var momRt = m.potmRating != null ? (+m.potmRating).toFixed(1) : (ours[0] && (!m.potm || cn(m.potm) === cn(ours[0].name)) ? (+ours[0].rating).toFixed(1) : '');
    if (momName) lines.push({ t: 'MOM · ' + momName + (momRt ? ' (' + momRt + ')' : ''), s: 'accent', b: true });

    var rows = ours.slice(0, 3).map(function (p, i) { return ['TOP ' + (i + 1), ln(p.name), (+p.rating).toFixed(1)]; });
    var liveTbl = (d.liveMatch && d.liveMatch.table && d.liveMatch.table.length) ? d.liveMatch.table : d.table;
    var nowRow = findRow(liveTbl, '__mine__'), nowPos = nowRow && +nowRow.pos;
    if (nowPos) {
      var rkTxt = MC.prePos && MC.prePos !== nowPos
        ? MC.prePos + '위 -> ' + nowPos + '위 (' + (MC.prePos > nowPos ? '▲' + (MC.prePos - nowPos) : '▼' + (nowPos - MC.prePos)) + ')'
        : nowPos + '위 유지';
      lines.push({ t: '순위 · ' + rkTxt, s: MC.prePos && MC.prePos > nowPos ? 'good' : 'dim', b: false });
    }

    MC.ftShownId = id;
    MC.ftUntil = now + 25000;
    return (MC.ftItem = {
      id: 'mcard-ft-' + id, kind: 'card', place: 'tr', ttl: 25, ours: true,
      title: res + ' · ' + cn(m.home) + ' ' + hs + ' - ' + as + ' ' + cn(m.away),
      sub: m.comp || '경기 종료',
      rows: rows, lines: lines
    });
  }

  function collectMatchCards(d, now, out) {
    if (!hasWord('mcard') || !d) { MC.cached = null; return; }
    if (now - MC.calcAt < 950 && MC.cached) { out.push(MC.cached); return; }
    MC.calcAt = now;

    var rawM = d.liveMatch && d.liveMatch.match;
    if (rawM && rawM.replay === 'True') { MC.cached = null; return; }
    var m = (rawM && isOurFixture(d, rawM)) ? rawM : null;
    if (m && m.live && !m.done && !isFtPeriod(m.period)) {
      var lid = matchKey(m);
      if (MC.liveId !== lid) {
        MC.liveId = lid;
        var mr = findRow(d.table, '__mine__');
        MC.prePos = mr && +mr.pos ? +mr.pos : null;
      }
      MC.liveSnap = m;
      MC.liveEndAt = now;
    }

    var card = null;
    if (m && m.live && !m.done && !isFtPeriod(m.period)) {
      var id = matchKey(m), mh = m.mineHome != null ? m.mineHome : cn(m.home) === cn(d.club);
      var half = Y.mcHalf ? Y.mcHalf(m) : '';
      var mn = Y.mcMinute ? Y.mcMinute(m) : null;
      if (half === 'ht') {
        MC.preUntil = 0;
        card = buildHtCard(d, m, mh, id);
      } else if (MC.preShownId === id && now < MC.preUntil && half === '1h') {
        card = MC.preItem;
      } else if (MC.preShownId !== id && half === '1h' && (mn == null || mn <= 1) && (+m.hs || 0) === 0 && (+m['as'] || 0) === 0) {
        card = buildPreCard(d, m, mh, id, now);
      }
    } else {
      var cand = (m && (m.done || !m.live || isFtPeriod(m.period))) ? m
        : (d.lastMatch && d.lastMatch.done && isOurFixture(d, d.lastMatch)) ? d.lastMatch
        : MC.liveSnap;
      if (cand && MC.liveId && matchKey(cand) === MC.liveId) {
        var fid = MC.liveId, fmh = cand.mineHome != null ? cand.mineHome : cn(cand.home) === cn(d.club);
        var spWait = false;
        try { spWait = !!(Y.spoilSc && rawM && rawM.live && !rawM.done && Y.spoilSc(rawM, true).wait); } catch (e) { spWait = false; }
        if (!spWait) {
          if (MC.ftShownId === fid && now < MC.ftUntil) card = MC.ftItem;
          else if (MC.ftShownId !== fid) card = buildFtCard(d, cand, fmh, fid, now);
        }
      }
    }
    MC.cached = card;
    if (card) out.push(card);
  }

  // ── Short notices hook (Task 8: notice) ──
  function collectNotices(d, now, out) {
    void d; void now; void out;
  }

  function buildPayload(d, now) {
    var items = [];
    var m = liveMatchOf(d);
    if (m && hasWord('push')) {
      var per = String(m.period || '');
      if (!/half\s*-?\s*time|^HT$|full\s*-?\s*time|^FT$|종료|하프타임/i.test(per)) {
        items.push({
          id: 'push-test',
          kind: 'note',
          place: 'tc',
          ttl: 10,
          title: '야고비 · FM 안 연결됨',
          sub: minuteLabel(m),
          ours: true
        });
      }
    }
    collectMatchCards(d, now, items);
    collectNotices(d, now, items);
    return { v: 1, spoil: readSpoil(), items: items };
  }

  function sendIfNeeded(d) {
    if (!S.on || S.pushBusy || !d) return;
    var now = Date.now();
    if (now - S.pushAt < 1000) return;
    var bodyObj = buildPayload(d, now);
    var sig = JSON.stringify(bodyObj);
    var keepAlive = bodyObj.items.length > 0 && (now - S.pushAt >= 6000);
    if (sig === S.lastSig && !keepAlive) return;
    if (sig.length > 64000) return;

    S.pushBusy = true;
    S.pushAt = now;
    S.lastSig = sig;
    fetch('/api/infm/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: sig
    }).catch(function () { }).then(function () { S.pushBusy = false; });
  }

  function poll(d) {
    var now = Date.now();
    if (S.pollBusy || now - S.pollAt < 1000) { sendIfNeeded(d); return; }
    S.pollBusy = true;
    S.pollAt = now;
    fetch('/api/infm', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        S.pollBusy = false;
        S.on = !!(j && j.on);
        S.words = (j && Array.isArray(j.words)) ? j.words : [];
        if (!S.on) S.lastSig = '';
        else sendIfNeeded(S.lastData || d);
      })
      .catch(function () { S.pollBusy = false; });
  }

  function shouldRun(d) {
    if (liveMatchOf(d)) return true;
    var now = Date.now();
    return !!(MC.liveId && (now - MC.liveEndAt < 45000 || now < MC.ftUntil));
  }

  function tick(d) {
    S.lastData = d;
    if (!shouldRun(d)) {
      if (S.timer) { clearInterval(S.timer); S.timer = 0; }
      return;
    }
    if (!S.timer) {
      S.timer = setInterval(function () {
        if (!S.lastData || !shouldRun(S.lastData)) { clearInterval(S.timer); S.timer = 0; return; }
        poll(S.lastData);
      }, 1000);
    }
    poll(d);
  }

  Y.mods.infm = { tick: tick };
})();
