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

  function fjWanted() { return hasWord('scorer') || hasWord('goal'); }   // fj-goal-v1 (PC kmix8a: 'scorer' left the switch, so the GOAL band lost its name feed)
  function hasWord(w) { return S.words.indexOf(w) >= 0; }

  function readSpoil() {
    try {
      var v = localStorage.getItem('yagobi.spoil');
      if (v === 'ft') return 'ft';
      return v == null || v === '' ? 0 : Math.max(0, Math.min(30, +v || 0));
    } catch (e) { return 0; }
  }

  function liveMatchOf(d, allowReplay) {
    var m = d && d.liveMatch && d.liveMatch.match;
    if (!m || !m.live || m.done || (!allowReplay && (m.replay === 'True' || m.replay === true))) return null;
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
        MC.preUntil = 0;   // merge 12-14: half-time card = C# 'ht' piece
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
        if (false && !spWait) {   // merge 12-14: full-time card = C# 'ft' piece
          if (MC.ftShownId === fid && now < MC.ftUntil) card = MC.ftItem;
          else if (MC.ftShownId !== fid) card = buildFtCard(d, cand, fmh, fid, now);
        }
      }
    }
    MC.cached = card;
    if (card) out.push(card);
  }

  // ── Short notices hook (Task 8: notice — injuries, transfers/loans, milestones, contract expiry; kind 'notice', place 'bl', ttl 6) ──
  var NT = {
    seededKey: '', injKnown: {}, incKnown: {}, incMid: '', tfKnown: {}, sigKnown: {}, achKnown: {},
    queue: [], active: null, scanAt: 0, nextShowAt: 0
  };

  function ntCn(s) { return Y.cleanName ? Y.cleanName(s || '') : String(s || '').trim(); }
  function ntLn(s) { return Y.lastName ? Y.lastName(ntCn(s)) : ntCn(s); }
  function ntJos(w, a, b) { return Y.jos ? Y.jos(w, a, b) : (w + a); }
  function ntDayOf(d) { return String((d && d.gameDate) || '').slice(0, 10) || new Date().toISOString().slice(0, 10); }
  function ntBaseKey(d) { return (Y.careerKey ? Y.careerKey(d, 'infm.ntbase') : String((d && d.career) || '')) + '|' + ntCn(d && d.club); }
  function ntDayStore(d, save) {
    var day = ntDayOf(d), sk = Y.careerKey ? Y.careerKey(d, 'infm.ntday') : ('yagobi.infm.ntday.' + ntCn(d && d.club));
    var st = (Y.loadJson && Y.loadJson(sk, null)) || { day: day, n: 0, map: {} };
    if (st.day !== day) st = { day: day, n: 0, map: {} };
    if (save && Y.saveJson) Y.saveJson(sk, st);
    return { sk: sk, st: st };
  }
  function ntSeenToday(d, key) {
    var ds = ntDayStore(d, false);
    if ((ds.st.n || 0) >= 5 || ds.st.map[key]) return true;
    ds.st.map[key] = 1; if (Y.saveJson) Y.saveJson(ds.sk, ds.st);
    return false;
  }

  function ntEnqueue(d, key, title, line, tone, goalRel, faceId) {
    if (S.cfg && typeof S.cfg.notice === 'string' && S.cfg.notice.indexOf(/^(m?inj)\|/.test(key) ? 'inj' : /^(tf|trf)\|/.test(key) ? 'trf' : /^ct\|/.test(key) ? 'con' : 'rec') < 0) return;
    if (!key || !line || ntSeenToday(d, key)) return;
    for (var i = 0; i < NT.queue.length; i++) if (NT.queue[i].key === key) return;
    if (NT.active && NT.active.key === key) return;
    while (NT.queue.length >= 3) NT.queue.shift();
    NT.queue.push({
      key: key,
      goalRel: !!goalRel,
      item: {
        id: 'notice-' + key.replace(/[^0-9a-zA-Z가-힣_-]/g, '').slice(0, 28),
        kind: 'notice', place: 'bl', ttl: 6, ours: true,
        title: title,
        img: faceId != null ? ('face:' + faceId) : 'none',
        lines: [{ t: line, s: tone || 'text', b: false }]
      }
    });
  }

  function ntGoalScreenBusy(d, now) {
    try {
      var gw = +localStorage.getItem('yagobi.gwon') || 0;
      var fj = +localStorage.getItem('yagobi.fjshow') || 0;
      if (now - gw < 8200 || now - fj < 8200) return true;
      if (Y.ov3 && Y.ov3.gsBusy && Y.ov3.gsBusy(d)) return true;
    } catch (e) { }
    return false;
  }

  function ntSpoilHolding(d) {
    var m = liveMatchOf(d);
    if (!m) return false;
    if (readSpoil() === 'ft') return true;
    try { return !!(Y.spoilSc && Y.spoilSc(m, true).wait); } catch (e) { return false; }
  }

  function ntFormatSig(s) {
    if (!s || !s.k) return null;
    var o = s.o || {}, who = o.name ? ntLn(o.name) : '';
    if (s.k === 'pick') return null;
    if (o.text) return String(o.text);
    if (/hat/i.test(s.k)) return (who ? who + ' ' : '') + '해트트릭 달성!';
    if (/mile|goal|rec|top|lead/i.test(s.k)) return (who ? who + ' · ' : '') + (o.label || o.title || ('새 이정표 달성 (' + s.k + ')'));
    return (o.label || o.title) ? ((who ? who + ' · ' : '') + (o.label || o.title)) : null;
  }

  window.addEventListener('yg:fjsig', function (ev) {
    if (!hasWord('notice') || !S.lastData || !ev || !ev.detail) return;
    var det = ev.detail, txt = ntFormatSig(det);
    if (txt) ntEnqueue(S.lastData, 'sig|' + det.k + '|' + ((det.o && (det.o.key || det.o.name)) || txt), '기록 · 이정표', txt, 'accent', true, null);
  });

  function ntSeedBaseline(d) {
    NT.seededKey = ntBaseKey(d); NT.queue = []; NT.active = null;
    NT.injKnown = {}; (d.injuries || []).forEach(function (x) { if (x && x.player) NT.injKnown[ntCn(x.player) + '|' + (x.what || '')] = 1; });
    NT.tfKnown = {}; (Y.recentTransfers ? Y.recentTransfers(d, true) : []).forEach(function (e) { if (e && e.x) NT.tfKnown[(e.inbound ? 'in|' : 'out|') + ntCn(e.x.player) + '|' + (e.x.date || '')] = 1; });
    NT.sigKnown = {}; ((Y.loadJson && Y.loadJson('yagobi.fj.sig', [])) || []).forEach(function (s) { if (s && s.id) NT.sigKnown[s.id] = 1; });
    NT.achKnown = {}; (Y.yAchGot ? Y.yAchGot(d) : []).forEach(function (a) { if (a && a.id) NT.achKnown[a.id] = 1; });
  }
  function ntSummaryNames(arr) { return arr.slice(0, 3).join(', ') + (arr.length > 3 ? ' …' : ''); }

  function ntScanSources(d) {
    if (!d || !d.club) return;
    if (NT.seededKey !== ntBaseKey(d)) { ntSeedBaseline(d); return; }
    var sq = d.squad || [], findPid = function (nm) { var p = sq.filter(function (q) { return q && ntCn(q.name) === ntCn(nm); })[0]; return p && p.id != null ? p.id : null; };

    // 1a. Live match our-player injuries
    var m = liveMatchOf(d);
    if (m) {
      var mid = [m.date || '', ntCn(m.home), ntCn(m.away)].join('|'), mh = m.mineHome != null ? m.mineHome : ntCn(m.home) === ntCn(d.club);
      var incs = (mh ? m.hInc : m.aInc) || [], firstSee = NT.incMid !== mid;
      if (firstSee) { NT.incMid = mid; NT.incKnown = {}; }
      incs.forEach(function (inc) {
        if (!inc || !inc.p) return;
        var kind = Y.mcIncKind ? Y.mcIncKind(inc.type) : (String(inc.type) === '6' ? 'inj' : '');
        if (kind !== 'inj' && !/injur|부상/i.test(String(inc.type || ''))) return;
        var ik = ntCn(inc.p) + '|' + (inc.time || '');
        if (NT.incKnown[ik]) return;
        NT.incKnown[ik] = 1;
        if (!firstSee) ntEnqueue(d, 'minj|' + mid + '|' + ik, '경기 중 부상', ntJos(ntLn(inc.p), '이', '가') + ' 경기 중 부상 신호예요 (' + minuteLabel({ time: inc.time }) + ').', 'bad', false, findPid(inc.p));
      });
    }

    // 1b. Training / squad injuries (bundled when >=2 arrive together)
    var newInj = [];
    (d.injuries || []).forEach(function (x) {
      if (!x || !x.player) return;
      var ik = ntCn(x.player) + '|' + (x.what || ''); if (NT.injKnown[ik]) return;
      NT.injKnown[ik] = 1; newInj.push({ x: x, ik: ik });
    });
    if (newInj.length === 1) {
      var ix = newInj[0].x, dur = String(ix.duration || '').replace(/(\d)\s+(?=[일주개월])/g, '$1');
      ntEnqueue(d, 'inj|' + newInj[0].ik, '부상 알림', ntJos(ntLn(ix.player), '이', '가') + ' ' + (ix.what ? ix.what + ' 부상으로 ' : '부상으로 ') + (dur ? dur + ' 정도 ' : '한동안 ') + '빠져요.', 'bad', false, findPid(ix.player));
    } else if (newInj.length > 1) {
      ntEnqueue(d, 'inj|grp|' + ntDayOf(d) + '|' + newInj.length, '부상 알림', '부상 선수 ' + newInj.length + '명: ' + ntSummaryNames(newInj.map(function (e) { return ntLn(e.x.player); })), 'bad', false, null);
    }

    // 2. Completed transfers & loans (same phrasing as transferNewsHtml)
    (Y.recentTransfers ? Y.recentTransfers(d, true) : []).forEach(function (e) {
      if (!e || !e.x || e.x.pending || e.days > 1) return;
      var x = e.x, tk = (e.inbound ? 'in|' : 'out|') + ntCn(x.player) + '|' + (x.date || '');
      if (NT.tfKnown[tk]) return;
      NT.tfKnown[tk] = 1;
      var ttl = e.inbound ? (x.loan ? '임대 영입 완료' : '이적 영입 완료') : (x.loan ? '임대 이적 완료' : '이적 완료');
      var msg = e.inbound
        ? ntCn(x.player) + ' · ' + (x.club ? x.club + '에서 ' : '') + (x.loan ? '임대로 합류했어요.' : (x.free || !x.amount ? '자유 계약으로 영입했어요.' : '이적료 ' + (x.fee || '') + '에 영입했어요.'))
        : ntCn(x.player) + ' · ' + (x.club ? x.club + '(으)로 ' : '') + (x.loan ? '임대 떠났어요.' : '이적이 완료됐어요.');
      ntEnqueue(d, 'tf|' + tk, ttl, msg, e.inbound ? 'good' : 'dim', false, findPid(x.player));
    });

    // 3. Milestones & achievements (yagobi.fj.sig + newly earned achievements)
    ((Y.loadJson && Y.loadJson('yagobi.fj.sig', [])) || []).forEach(function (s) {
      if (!s || !s.id || NT.sigKnown[s.id]) return;
      NT.sigKnown[s.id] = 1;
      var txt = ntFormatSig(s);
      if (txt) ntEnqueue(d, 'sig|' + s.id, '기록 · 이정표', txt, 'accent', true, null);
    });
    (Y.yAchGot ? Y.yAchGot(d) : []).forEach(function (a) {
      if (!a || !a.id || NT.achKnown[a.id]) return;
      NT.achKnown[a.id] = 1;
      ntEnqueue(d, 'ach|' + a.id, '업적 달성', a.name + (a.cat ? ' (' + a.cat + ')' : ''), 'accent', !!liveMatchOf(d), null);
    });

    // 4. Imminent contract-expiry notices (<= 6 months, bundled into one card per burst)
    if (d.gameDate) {
      var ck = Y.careerKey ? Y.careerKey(d, 'infm.ct.' + (d.season || '') + '.' + ntCn(d.club)) : ('yagobi.infm.ct.' + ntCn(d.club));
      var seenCt = (Y.loadJson && Y.loadJson(ck, null)) || {}, gd = Date.parse(d.gameDate), ctList = [];
      if (!isNaN(gd)) {
        for (var i = 0; i < sq.length; i++) {
          var p = sq[i]; if (!p || !p.name || p.loanedIn || !p.contract || (+p.apps || 0) < 5) continue;
          var pk = ntCn(p.name); if (seenCt[pk]) continue;
          var mos = (Date.parse(p.contract) - gd) / (86400000 * 30.4375);
          if (isNaN(mos) || mos <= 0 || mos > 6) continue;
          seenCt[pk] = 1; ctList.push({ pk: pk, mos: Math.max(1, Math.round(mos)), id: p.id });
        }
        if (ctList.length) {
          if (Y.saveJson) Y.saveJson(ck, seenCt);
          if (ctList.length === 1) ntEnqueue(d, 'ct|' + (d.season || '') + '|' + ctList[0].pk, '계약 만료 임박', ntLn(ctList[0].pk) + ' 계약이 ' + ctList[0].mos + '개월밖에 안 남았어요.', 'accent', false, ctList[0].id);
          else ntEnqueue(d, 'ct|grp|' + (d.season || '') + '|' + ctList[0].pk + '|' + ctList.length, '계약 만료 임박', '계약 끝나는 선수 ' + ctList.length + '명: ' + ntSummaryNames(ctList.map(function (c) { return ntLn(c.pk); })), 'accent', false, null);
        }
      }
    }
  }

  function collectNotices(d, now, out) {
    if (!hasWord('notice') || !d) { NT.active = null; return; }
    if (now - NT.scanAt >= 1000) { NT.scanAt = now; ntScanSources(d); }

    if (NT.active && now >= NT.active.until) NT.active = null;
    var busy3d = !!liveMatchOf(d) && ntGoalScreenBusy(d, now);
    if (!NT.active && !busy3d && now >= NT.nextShowAt && NT.queue.length > 0) {
      var ds = ntDayStore(d, false);
      if ((ds.st.n || 0) >= 5) { NT.queue = []; }
      else {
        var holdGoal = ntSpoilHolding(d), pickIdx = -1;
        for (var i = 0; i < NT.queue.length; i++) if (!NT.queue[i].goalRel || !holdGoal) { pickIdx = i; break; }
        if (pickIdx >= 0) {
          var next = NT.queue.splice(pickIdx, 1)[0];
          ds.st.n = (ds.st.n || 0) + 1; if (Y.saveJson) Y.saveJson(ds.sk, ds.st);
          NT.active = { key: next.key, item: next.item, until: now + 6200 }; NT.nextShowAt = now + 20000;
        }
      }
    }
    if (NT.active && !busy3d) out.push(NT.active.item);
  }

  // ── Assistant caption hook (Task 12: cap — reads ovCapBeat 'yagobi.ovcapup', zero new phrasing) ──
  var CAP = { mid: '', lastText: '', lastBeatAt: 0, item: null, until: 0, rawPhoto: '', photoId: '', photoJpeg: '', busyRaw: '', sentId: '', sentAt: 0 };
  function capHash(s) {
    var h = 2166136261, st = Math.max(1, (s.length / 4096) | 0);
    for (var i = 0; i < s.length; i += st) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return (h >>> 0).toString(16) + '-' + s.length.toString(36);
  }

  function syncCapPhoto() {
    if (!hasWord('cap')) return false;
    var raw = '';
    try { raw = localStorage.getItem('yagobi.coach.photo') || ''; } catch (e) { raw = ''; }
    if (!/^data:image\/(jpeg|png|webp);base64,/i.test(raw)) {
      CAP.rawPhoto = CAP.photoId = CAP.photoJpeg = CAP.busyRaw = CAP.sentId = ''; CAP.sentAt = 0;
      return false;
    }
    if (raw !== CAP.rawPhoto && raw !== CAP.busyRaw) {
      CAP.busyRaw = raw;
      var id = capHash(raw), im = new Image();
      im.onload = function () {
        if (CAP.busyRaw !== raw) return;
        try {
          var cv = document.createElement('canvas'), side = Math.max(1, Math.min(im.width || 96, im.height || 96));
          cv.width = cv.height = 96;
          var sx = Math.max(0, ((im.width - side) / 2) | 0), sy = Math.max(0, ((im.height - side) / 2) | 0);
          cv.getContext('2d').drawImage(im, sx, sy, side, side, 0, 0, 96, 96);
          var jpg = cv.toDataURL('image/jpeg', 0.8);
          if (jpg && jpg.length <= 48000) { CAP.rawPhoto = raw; CAP.photoId = id; CAP.photoJpeg = jpg; CAP.sentId = ''; S.lastSig = ''; }
        } catch (e) { }
        CAP.busyRaw = '';
      };
      im.onerror = function () { if (CAP.busyRaw === raw) CAP.busyRaw = ''; };
      im.src = raw;
    }
    return !!CAP.photoJpeg;
  }

  function capIsPinned() {
    if (S.cfg && S.cfg.capMode) return S.cfg.capMode === 'pin';
    var ovc = (Y.loadJson && Y.loadJson('yagobi.ovcap', null)) || {};
    return !!ovc.pin;
  }

  // biseourgent-v1. Only the FM copy is short-lived. Read the coach feed even if the
  // web chat has no separate caption window (and consequently no ovcapup heartbeat).
  var ALERT = { seen: '', last: -Infinity, byKey: new Map(), skip: new Map(), item: null, until: 0 };
  function capRiskKey(ev, tip) {
    if (ev.tone && ev.tone !== 'r') return '';
    var k = ev.k || ev.kind || '';
    var id = ev.tipId || ((k === 'tip' || k === 'tired') && tip) || k;
    if (id === 'subtime' && ev.subRisk) id = ev.subRisk;
    var parts = String(id).split(':'), kind = parts.shift().toLowerCase().replace(/[-_]/g, '');
    var player = String(parts.join(':') || ev.playerId || ev.player || ev.who || '').trim().toLowerCase();
    if (/^(inj|injury|injuryrisk|knock|knockrisk)$/.test(kind)) kind = 'inj';
    else if (/^(card|secondyellow|secondyellowrisk|redrisk)$/.test(kind)) kind = 'card';
    else if (/^(oppshape|opptactic|oppshapechange|opptacticchange)$/.test(kind)) kind = 'oppshape';
    else if (kind === 'subneeded' || kind === 'subtime') {
      var fit = ev.cond != null ? ev.cond : ev.fitness;
      if (ev.injured || ev.inj) kind = 'inj';
      else if (ev.redRisk) kind = 'card';
      else if (Number.isFinite(fit) && fit >= 0 && fit <= 65) kind = 'tired';
      else if (ev.tone !== 'r') return '';
    } else if (kind !== 'tired' && kind !== 'tiredmany' && ev.tone !== 'r') return '';
    return capHash((kind || 'red') + ':' + player);
  }

  // A slow overlay can still heartbeat the old caption after the main window saw VAR.
  function obsoleteGoal(tag, m) {
    return tag && (tag.id !== [m.date || '', m.home || '', m.away || ''].join('|') ||
      (Y.cancelledGoal && Y.cancelledGoal(tag)));
  }

  function collectUrgent(m, now, out) {
    ALERT.skip.forEach(function (end, k) { if (now >= end) ALERT.skip.delete(k); });
    var fd = Y.loadJson && Y.loadJson('yagobi.cofeed', null);
    var ev = fd && fd.ev, at = fd && +fd.at;
    if (ev && !obsoleteGoal(ev.goal, m) && fd.id === [m.date || '', m.home || '', m.away || ''].join('|') &&
        Number.isSafeInteger(at) && at > 0 && at <= now && now - at < 60000) {
      var key = capRiskKey(ev, fd.tip), text = typeof ev.text === 'string' ? ev.text.trim() : '';
      var token = at + ':' + key;
      // urgent-hold-v1 (PC kit-089c503e ❌: a 35′ injury opened FM's tactics popup; the 6 s FM caption ran out while FM was stopped
      //   and the in-FM pieces stood aside): while FM is stopped the alert waits (up to 60 s from the 비서 line), then its 6 s start when play resumes
      var stopped = m.playing === 'False' || m.overview === 'True';
      if (key && text && token !== ALERT.seen && stopped) { if (ALERT.hold !== token) { ALERT.hold = token; ALERT.skip.set(text, at + 60000); } }
      else if (key && text && token !== ALERT.seen) {
        if (ALERT.hold === token) at = now;   // held through a stop → stamp the moment play came back
        ALERT.hold = '';
        ALERT.seen = token; // a suppressed event must not queue up for the end of a cooldown
        ALERT.skip.set(text, at + 60000); // do not re-pin via a subsequent plain web heartbeat
        if (CAP.item && CAP.item.sub === text) CAP.item = null;
        ALERT.byKey.forEach(function (end, k) { if (now >= end) ALERT.byKey.delete(k); });
        var nx = typeof ev.nx === 'string' ? ev.nx.trim() : '';
        if (now - at < 6000 && now - ALERT.last >= 45000 && !ALERT.byKey.has(key) &&
            !/승리\s*확률/.test(text + nx)) {
          ALERT.last = now;
          ALERT.byKey.set(key, now + 300000);
          ALERT.until = at + 6000;
          CAP.item = null;
          ALERT.goal = ev.goal;
          ALERT.item = { id: 'cap', goalPin: !!ev.goal, kind: 'caption', place: 'bc', title: (Y.coachName && Y.coachName()) || '비서',
            sub: text, ours: true, urgent: true, urgentAt: at, urgentKey: key };
          if (nx) {
            ALERT.item.nx = nx;
            if (text.indexOf(nx) < 0) ALERT.item.sub += ' · ' + nx;
          }
        }
      }
    }
    if (!ALERT.item || now >= ALERT.until) { ALERT.item = null; return false; }
    ALERT.item.ttl = 6; // stable change signature; calculate actual time left only for a POST
    ALERT.item.img = syncCapPhoto() ? 'face:assistant' : 'none';
    out.push(ALERT.item);
    return true;
  }

  function collectCaption(d, now, out) {
    if (!hasWord('cap') || !d || d.archive) { CAP.item = ALERT.item = null; return; }
    var m = liveMatchOf(d);
    if (!m) { CAP.mid = ''; CAP.lastText = ''; CAP.item = ALERT.item = null; CAP.until = 0; return; }
    var per = String(m.period || '');
    if (/half\s*-?\s*time|^HT$|full\s*-?\s*time|^FT$|종료|하프타임/i.test(per)) { CAP.item = ALERT.item = null; return; }

    var mid = matchKey(m);
    if (CAP.mid !== mid) { CAP.mid = mid; CAP.lastText = ''; CAP.lastBeatAt = 0; CAP.item = ALERT.item = null; CAP.until = 0; }
    if (collectUrgent(m, now, out)) return;

    var hb = Y.loadJson ? Y.loadJson('yagobi.ovcapup', null) : null;
    if (hb && obsoleteGoal(hb.goal, m)) hb = null;
    var beatAt = hb && +hb.at ? +hb.at : 0;
    var txt = hb && typeof hb.t === 'string' ? hb.t.trim() : '';
    var pinned = capIsPinned();

    if (txt && !ALERT.skip.has(txt) && !/승리\s*확률/.test(txt) && now - beatAt < 16000) {
      var isNew = txt !== CAP.lastText || (!pinned && now >= CAP.until && beatAt > CAP.lastBeatAt + 16000);
      CAP.lastBeatAt = beatAt;
      CAP.goal = hb.goal;
      if (isNew) {
        CAP.lastText = txt;
        var hasPhoto = syncCapPhoto();
        var who = (Y.coachName ? Y.coachName() : '') || '비서';
        var it = { id: 'cap', kind: 'caption', place: 'bc', title: who, sub: txt, img: hasPhoto ? 'face:assistant' : 'none', ours: true };
        if (pinned) it.keep = true; else it.ttl = 15;
        CAP.item = it;
        CAP.until = pinned ? (now + 3600000) : (now + 15000);
      } else if (CAP.item && CAP.lastText === txt && pinned !== !!CAP.item.keep) {
        var upd = { id: 'cap', kind: 'caption', place: 'bc', title: CAP.item.title, sub: txt, img: CAP.item.img, ours: true };
        if (pinned) upd.keep = true; else upd.ttl = 15;
        CAP.item = upd;
        CAP.until = pinned ? (now + 3600000) : Math.max(CAP.until, now + 3000);
      }
    }
    var readyPhoto = syncCapPhoto();
    if (CAP.item) {
      if (!pinned && now >= CAP.until) { CAP.item = null; return; }
      var wantImg = readyPhoto ? 'face:assistant' : 'none';
      if (CAP.item.img !== wantImg) CAP.item = { id: 'cap', kind: 'caption', place: 'bc', title: (Y.coachName ? Y.coachName() : '') || CAP.item.title || '비서', sub: CAP.item.sub, img: wantImg, ours: true, keep: CAP.item.keep, ttl: CAP.item.ttl };
      CAP.item.urgent = false;
      CAP.item.goalPin = !!CAP.goal;
      out.push(CAP.item);
    }
  }

  // ── Story cards hook (Task 13: note — forwards the story card chosen by 정보창; zero new calculation, zero win probability) ──
  var PN = { sensitive: false, calcAt: 0, key: '', until: 0, item: null, mid: '' };

  // Use app.js's shared GOAL rollback. A later valid goal can have the same score and name.
  function cancelGoal(m, ours, us, ts) {
    var mid = [m.date || '', m.home || '', m.away || ''].join('|');
    function cut(g) { return g && g.id === mid && g.ours === ours && g.n > (ours ? us : ts); }
    if (cut(CAP.goal)) {
      CAP.item = CAP.goal = null; CAP.until = CAP.lastBeatAt = 0; CAP.lastText = '';
    }
    if (cut(ALERT.goal)) { ALERT.item = ALERT.goal = null; ALERT.until = 0; }
    if (PN.mid === mid) {
      var shownAt = PN.calcAt;
      PN.cutAt = Date.now(); PN.calcAt = 0;
      if (PN.goal && (!Y.cancelledNote || Y.cancelledNote(PN.goal, mid, shownAt))) {
        PN.key = ''; PN.item = PN.goal = null; PN.until = 0;
      }
    }
    // Invalidate outstanding lazy-load/timer tokens before the next fjWatch tick.
    if (ours && FJ && FJ.id === mid && FJ.u > us) {
      fjWhoLog(S.lastData, FJ.cur, 'cancelled');
      FJ.cur = null; FJ.sent = Object.create(null);
    }
    if (S.on && (hasWord('cap') || hasWord('note'))) S.varDirty = true;
  }

  function pnPlain(h) {
    return String(h || '').replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ').trim();
  }

  function pnWinProb(s) { return /확률|승률|probab|win[\s_-]*(?:prob|chance|rate|odds|%)/i.test(String(s || '')); }

  function pnFaceSpec(d, gHtml, pid, fallbackName) {
    var idM = /\/img\/face\/(\d+)/.exec(String(gHtml || '')), id = pid != null ? String(pid) : (idM ? idM[1] : null);
    var tM = /title="([^"]+)"/.exec(String(gHtml || '')), nm = pnPlain(tM ? tM[1] : (fallbackName || ''));
    var sq = (d && d.squad) || [];
    for (var i = 0; i < sq.length; i++) {
      var q = sq[i]; if (!q || !q.name) continue;
      if ((id != null && String(q.id) === id) || (nm && (cn(q.name) === cn(nm) || ln(q.name) === cn(nm)))) return 'face:' + String(q.name).trim();
    }
    return nm ? ('face:' + nm) : 'none';
  }

  // infm-notedata-v1: take the already delayed figures from the chosen note.
  // Reading current match ratings or goals here could give the next goal away.
  function pnHero(d, m, item, l1, l2) {
    var rating = /평점\s*(\d{1,2}(?:\.\d+)?)/.exec(l1);
    if (rating && +rating[1] > 0 && +rating[1] <= 10) item.rt = +rating[1];
    var tiles = [];
    l2.split(/\s*·\s*/).forEach(function (s) {
      if (tiles.length === 3) return;
      var a = /^(\d{1,3})\s*(골|도움)$/.exec(s), b = /^(슈팅|키패스|태클|선방|패스|유효 슈팅)\s*(\d{1,3}%?)$/.exec(s);
      if (a) tiles.push({ l: a[2], v: a[1] });
      else if (b) tiles.push({ l: b[1], v: b[2] });
    });
    if (tiles.length) item.tiles = tiles;
    if (item.rt == null) return;
    var name = item.img.indexOf('face:') === 0 ? cn(item.img.slice(5)) : '';
    if (!name) {
      var short = l1.split(/\s*평점/)[0].trim();
      var matches = (d.squad || []).filter(function (p) { return p && p.name && ln(p.name) === short; });
      if (matches.length === 1) name = cn(matches[0].name);
    }
    var perf = Y.perfAll || (Y.pnoteH && Y.pnoteH.perfAll) || (Y.xb && Y.xb.perfAll);
    if (!name || !perf) return;
    var games = (perf(d) || {}).games || [], form = [item.rt];
    for (var i = 0; i < games.length && form.length < 7; ++i) {
      var game = games[i];
      if (!game || game.multi || (m.date && game.date === m.date) || !Array.isArray(game.ps)) continue;
      var p = game.ps.find(function (x) { return x && x.n && cn(x.n) === name; });
      if (p && +p.r > 0 && +p.r <= 10) form.unshift(+p.r);
    }
    if (form.length === 7) item.gfx = { k: 'form', v: form };
  }

  // fjclub emits a player just above us, a tie, or the next club milestone.
  function pnRecord(item, l1, l2) {
    var cur = /^(.*?)\s+(?:구단\s*통산|시즌|리그|1부)\s*(\d{1,4})골/.exec(l1);
    if (!cur) return;
    var n = +cur[2], target, label;
    var above = /(\d+)위\s+(.+?)\s*\((\d{1,4})골\)/.exec(l2);
    var tied = /^(.+?)와 공동\s*\d+위/.exec(l2);
    var mark = /(구단 통산|구단 기록|1부 최다|시즌 최다)\s*(\d{1,4})골/.exec(l2);
    if (above) { label = ln(above[2]); target = +above[3]; }
    else if (tied) { label = ln(tied[1]); target = n; }
    else if (mark) { label = mark[1] === '구단 통산' ? '이정표' : mark[1]; target = +mark[2]; }
    if (target == null || !label) return;
    var rows = [{ l: Array.from(label).slice(0, 10).join(''), n: target },
      { l: Array.from(ln(cur[1])).slice(0, 10).join('') + ' 지금', n: n, me: 1 }];
    var prev = /(?:작년|지난 시즌)\s*최다\s*(\d{1,4})골/.exec(l2);
    if (prev) rows.push({ l: '작년 최다', n: +prev[1] });
    item.gfx = { k: 'bars', rows: rows };
  }

  // gsLive.race.pts is [minute, our cumulative xG, their cumulative xG], also away.
  function pnRace(item, raw) {
    var pts = raw.race && raw.race.pts;
    if (!Array.isArray(pts) || pts.length < 2) return;
    var a = [], b = [], count = Math.min(12, pts.length);
    for (var i = 0; i < count; ++i) {
      var p = pts[Math.round(i * (pts.length - 1) / (count - 1))];
      if (!Array.isArray(p) || !Number.isFinite(p[1]) || !Number.isFinite(p[2]) || p[1] < 0 || p[2] < 0) return;
      a.push(+p[1].toFixed(2)); b.push(+p[2].toFixed(2));
    }
    var opp = pnPlain(raw.opp);
    item.gfx = { k: 'line', a: a, b: b, al: '우리', bl: !opp || pnWinProb(opp) ? '상대' : Array.from(opp).slice(0, 8).join('') };
    item.big = a[count - 1].toFixed(1) + ' : ' + b[count - 1].toFixed(1);
  }

  function pnFit(item) {
    var enc = new TextEncoder();
    function fits() { return enc.encode(JSON.stringify(item)).length <= 2048; }
    if (fits()) return item;
    delete item.gfx; delete item.tiles;
    if (fits()) return item;
    // Only abnormal oversized legacy text gets shortened. Never split a surrogate pair.
    item.title = Array.from(item.title).slice(0, 60).join('');
    item.sub = Array.from(item.sub).slice(0, 18).join('');
    if (item.img.length > 96) item.img = 'none';
    item.lines.forEach(function (r) { r.t = Array.from(r.t).slice(0, 100).join(''); });
    return fits() ? item : null;
  }

  function pnBlocked(n) {
    return n && (n.kind === 'sit' || /^(race|tally|first|fjsuper|fjdbl)$/.test(n.id || ''));
  }

  function pnBuildItem(d, m, raw) {
    if (!raw) return null;
    var tag = '', t = '', l1 = '', l2 = '', img = 'none', ours = true, accent1 = false;
    if (raw.nk) {
      var N = raw.nk;
      if (pnBlocked(N) && ntSpoilHolding(d)) return null;
      tag = pnPlain(N.tag); t = pnPlain(N.t); l1 = pnPlain(N.l1); l2 = pnPlain(N.l2);
      accent1 = /<(em|b)\b/i.test(String(N.l1 || ''));
      ours = N.id !== 'fjdanger';
      img = ours ? pnFaceSpec(d, N.g, null, '') : 'none';
    } else if (raw.t === 'race' && raw.race) {
      if (ntSpoilHolding(d)) return null;
      tag = 'xG 흐름'; l1 = pnPlain(raw.l1).replace(/^xG 흐름\s*·\s*/i, ''); l2 = pnPlain(raw.l2);
      accent1 = true;
    } else if (raw.rows && raw.rows.length) {
      var R = raw.rows;
      tag = '경고'; t = '한 장 더면 퇴장'; accent1 = true;
      l1 = R.map(function (r) { return r.n + (r.mn != null ? ' (' + r.mn + "')" : ''); }).join(' · ');
      l2 = R.length === 1 ? '거친 태클 조심 · 한 장 더 받으면 퇴장' : ('경고 ' + R.length + '명 관리 필요');
      img = R.length === 1 ? pnFaceSpec(d, '', R[0].id, R[0].n) : 'none';
    }
    if (!l1 || pnWinProb(tag) || pnWinProb(t) || pnWinProb(l1)) return null;
    if (pnWinProb(l2)) l2 = '';
    var head = t ? (tag && t.indexOf(tag) !== 0 ? tag + ' · ' + t : t) : (tag || '중계 노트');
    var lines = [{ t: l1, s: accent1 ? 'accent' : 'text', b: true }];
    if (l2 && l2 !== l1) lines.push({ t: l2, s: 'dim', b: false });
    var item = {
      id: 'note', kind: 'note', place: 'tr', ttl: 12, ours: ours,
      title: head, sub: minuteLabel(m), img: pnWinProb(img) ? 'none' : img, lines: lines, ck: 'other'
    };
    if (pnWinProb(item.sub)) return null;
    if (/^[1-9][0-9]*\/[1-9][0-9]*$/.test(raw.pg || '')) item.pg = raw.pg;
    try {
      if (raw.t === 'race' && raw.race) { item.ck = 'xg'; pnRace(item, raw); }
      else if (N && (/^fjstar[12]$/.test(N.id) || tag === '주인공')) {
        item.ck = 'hero'; pnHero(d, m, item, l1, l2);
      } else if (N && (N.id === 'fjclub' || tag === '구단 기록')) {
        item.ck = 'record'; pnRecord(item, l1, l2);
      }
    } catch (e) { /* The existing note is still useful without an optional graphic. */ }
    return pnFit(item);
  }

  // Single 73 card via the existing note slot. Its title and line are built by
  // the same observer as the web card. Keep the payload stable across polls.
  function collectOtherGoal(d, m, now, out) {
    if (!hasWord('othergoal') || !m || !Y.raceLive || (d.liveMatch && d.liveMatch.infm === false)) { S.race87 = null; return false; }
    var ev = Y.raceLive(S, d, now);
    if (!ev || ntSpoilHolding(d)) return false;
    if (!ev.fm) {
      var item = pnBuildItem(d, m, { nk: ev.nk }); if (!item) return false;
      item.sub = ev.race + ' 경쟁'; item.ttl = 5.5;
      ev.fm = item;
    }
    out.push(ev.fm); return true;
  }

  // Only a producer-issued selection can update a card. Preserve the original
  // image, title, lead, clock and expiry, including across intervening pages.
  function pnEnrich(first, next) {
    if (!first || !next || !first.noteEvent || next.noteEvent !== first.noteEvent ||
        first.noteMatch !== next.noteMatch || first.kind !== next.kind ||
        first.place !== next.place || first.ck !== next.ck) return next;
    var detail = next.lines && next.lines[1];
    if (!detail || !detail.t || detail.t === first.lines[0].t ||
        (first.lines[1] && detail.t === first.lines[1].t)) return first;
    var merged = Object.assign({}, first, { lines: [first.lines[0], detail] });
    return pnFit(merged) || first;
  }

  function collectNotes(d, now, out) {
    try { if (collectOtherGoal(d, liveMatchOf(d), now, out)) return; } catch (e87) { S.race87 = null; }
    if (!hasWord('note') || !d) { PN.item = null; PN.key = ''; return; }
    var m = liveMatchOf(d);
    if (!m || isFtPeriod(m.period) || (Y.mcHalf && Y.mcHalf(m) === 'ht')) { PN.item = null; PN.key = ''; return; }
    var mid = (Y.ov3 && Y.ov3.mcId) ? Y.ov3.mcId(m) : matchKey(m);
    if (PN.mid !== mid) { PN.events = new Map(); PN.mid = mid; PN.key = ''; PN.item = null; PN.until = 0; PN.calcAt = PN.cutAt = 0; PN.goal = null; }

    function expired(nk) {
      return nk && nk.goalMin != null && Y.expiredGoalNote(nk, Y.mcMinute(m));
    }
    // Check the sticky item on every poll, including the gap between page recalculations.
    if (PN.item && expired(PN)) { PN.key = ''; PN.item = PN.goal = null; PN.until = 0; }

    if (now - PN.calcAt >= 950) {
      PN.calcAt = now;
      var picked = null, pKey = '', cur = null, sh = null;
      try {
        if (now - (+localStorage.getItem('yagobi.ovnote.hb') || 0) < 4500) {
          var saved = JSON.parse(localStorage.getItem('yagobi.ovnote.cur') || 'null');
          if (saved && (!saved.mid || saved.mid === mid) && now - (saved.at || 0) < 15000) {
            var revoked = saved.nk && (Y.cancelledNote ? Y.cancelledNote(saved.nk, mid, saved.at) :
              saved.at <= PN.cutAt && Y.goalNote && Y.goalNote(saved.nk));
            if (!revoked) cur = saved;
          }
        }
      } catch (e) { cur = null; }
      // ovnote.cur has no page index and does not carry the xG page.
      try { if (Y.ov3 && Y.ov3.gsLive) sh = Y.ov3.gsLive(d, now, 'infm'); } catch (e) { sh = null; }
      var pages = sh && sh.pages || [], index = sh && sh.i, p = pages[index >= 0 ? index : 0];
      var pg = Number.isInteger(index) && index >= 0 && index < pages.length ? (index + 1) + '/' + pages.length : '';
      if (p && p.t === 'race' && p.race) {
        picked = { t: 'race', race: p.race, l1: p.l1 || p.v, l2: p.l2 || p.s, opp: sh.tm && sh.tm.th || (m.mineHome ? m.away : m.home), pg: pg };
        pKey = 'xg:' + pg;
      } else {
        var key = p && p.nk ? 'nk:' + (p.nk.id || p.nk.t || '') :
          p && p.t === 'card' ? 'card:' + (p.rows || []).map(function (r) { return r.n; }).join(',') : '';
        if (cur && cur.key && !expired(cur.nk)) {
          picked = cur; pKey = cur.key;
          if (key === pKey || (p && p.nk && cur.nk && p.nk.id && p.nk.id === cur.nk.id)) picked.pg = pg;
        } else if (key && !expired(p.nk)) {
          picked = { nk: p.nk, rows: p.rows, pg: pg };
          pKey = key;
        }
      }
      if (picked && picked.nk && picked.nk.pushMatch && picked.nk.pushMatch !== mid) picked = null;
      if (picked && picked.nk && Y.cancelledNote && Y.cancelledNote(picked.nk, mid, picked.at)) picked = null;
      if (picked && pKey) {
        pKey += '|' + (picked.pg || '');
        var sensitive = !!(picked.race || pnBlocked(picked.nk));
        if (sensitive && ntSpoilHolding(d)) { PN.key = ''; PN.item = null; }
        else if (picked.nk && picked.nk.pushMatch === mid && picked.nk.pushEvent) {
          var n = picked.nk, fresh = pnBuildItem(d, m, picked);
          if (fresh) {
            fresh.noteEvent = n.pushEvent;
            fresh.noteMatch = mid;
            if (n.goal) fresh.noteGoal = true;
            fresh = pnFit(fresh);
          }
          if (!fresh) { PN.item = null; PN.key = ''; }
          else {
            var token = JSON.stringify([mid, n.pushEvent, fresh.kind, fresh.ck, fresh.place]);
            var record = PN.events.get(token);
            if (!record) {
              record = { item: fresh, until: now + fresh.ttl * 1000, detail: n.l2 };
              PN.events.set(token, record);
            } else if (record.until > now && n.l2 !== record.detail) {
              record.item = pnEnrich(record.item, fresh);
              record.detail = n.l2;
            }
            PN.sensitive = sensitive; PN.goalMin = n.goalMin; PN.goal = n.goal ? n : null;
            PN.key = token; PN.item = record.item; PN.until = record.until;
          }
        }
        else if (pKey !== PN.key || PN.goalMin !== (picked.nk && picked.nk.goalMin)) {
          PN.key = pKey; PN.sensitive = sensitive;
          PN.goalMin = picked.nk && picked.nk.goalMin;
          PN.goal = picked.nk && Y.goalNote && Y.goalNote(picked.nk) ? picked.nk : null;
          PN.item = pnBuildItem(d, m, picked);
          PN.until = now + 21500;
        }
      } else {
        // A new turn may visit the same page again after a non-note page.
        PN.key = '';
        if (PN.item && PN.sensitive && ntSpoilHolding(d)) PN.item = null;
      }
    }
    if (PN.item && PN.goal && Y.cancelledNote && Y.cancelledNote(PN.goal, mid, PN.calcAt)) {
      PN.key = ''; PN.item = PN.goal = null; PN.until = 0;
    }
    if (PN.item && now < PN.until) out.push(PN.item);
  }

  // Empty slots inherit their switch or set. A missing mirror is not an instruction to
  // erase a user's set= or part.*= choices. After removal send a reset, even on retry.
  var styleSlots = { ovfjc: 'scorer', ovpp: 'pp', ovtop: 'top', ovgoal: 'goal', cap: 'cap', ovother: 'other' };
  function readOvParts() {
    var raw;
    try { raw = localStorage.getItem('yagobi.ovparts'); } catch (e) { return null; }
    if (raw == null && !S.hadParts) return null;
    S.hadParts = true;
    raw = raw || '';
    if (S.partsRaw === raw) return S.parts;
    var out = { goal: '', top: '', scorer: '', pp: '', cap: '', other: '' }, tok = raw.split(/\s+/);
    for (var i = 0; i < tok.length; i++) {
      var m = /^(ovfjc|ovpp|ovtop|ovgoal|cap|ovother)-([a-z0-9]{2,10})$/.exec(tok[i]);
      if (!m) continue;
      var slot = styleSlots[m[1]], id = /^s\d\d$/.test(m[2]) ? 'sea' : m[2];
      if (/^(bcast|sprint|folio|orbit)$/.test(id) ||
          (slot === 'goal' && /^(flood|mosaic|net|sea|smoke)$/.test(id)) ||
          (slot === 'top' && /^(board|bug|dot|flip2|pennant|scarf2|sea|slate3|ticket)$/.test(id))) out[slot] = id;
    }
    S.partsRaw = raw;
    return (S.parts = out);
  }

  function readOvSet() {
    var id;
    try { id = localStorage.getItem('yagobi.ovset'); } catch (e) { return ''; }
    if (id == null && !S.hadSet) return '';
    S.hadSet = true;
    return /^(muk|bcast|sprint|folio|orbit|night|hall|terrace|paper|chalk|led|day)$/.test(id) ? id : 'muk';
  }

  function buildPayload(d, now) {
    var items = [];
    var m = liveMatchOf(d);
    // push-test-off-v1 (jacob 12-16 shot: an empty dark '… 이 경기 FM 안 그리기 켜짐' box): the 8 s link-check card is gone; the log says it
    collectMatchCards(d, now, items);
    collectNotices(d, now, items);
    collectCaption(d, now, items);
    collectNotes(d, now, items);
    // Keep the existing push channel and update cadence. Only the JS-drawn messages are filtered.
    var reduced = Y.ovAllows && !Y.ovAllows('extra');
    if (reduced) items = Y.ovAllows('urgent') ? items.filter(function (it) {
      return it.kind === 'caption' && it.urgent === true;
    }) : [];
    var res = { v: 1, spoil: readSpoil(), items: items };
    if ((!reduced || items.length) && hasWord('cap') && syncCapPhoto() && (CAP.sentId !== CAP.photoId || now - CAP.sentAt >= 60000)) {
      res.assistant = { id: CAP.photoId, img: CAP.photoJpeg };
    }
    if (!reduced && hasWord('coin') && Y.mods.infmcoin) res.coin = Y.mods.infmcoin.data(d, now, S.words);
    if (hasWord('parts')) { var parts = readOvParts(); if (parts) res.parts = parts; }
    if (hasWord('sets')) { var set = readOvSet(); if (set) res.set = set; }
    // The in-match write switch lives only in this window. Never infer permission from the drawing switch.
    if (m && hasWord('subq')) {
      res.subq = false;   // Fable S-1 / NO SUBS (jacob 12-14 21:36 KST): never a sub permit from 야고비, even with an old yagobi.lab.inmatch='1'
    }
    return res;
  }

  function sendIfNeeded(d) {
    if (!S.on || S.pushBusy || !d) return;
    if (S.words.length === 1 && hasWord('scorer')) return;
    var now = Date.now();
    if (now - S.pushAt < (Y.state && Y.state.lightGuard ? 2000 : 1000) && !S.labChanged && !S.varDirty) return;
    S.labChanged = false;
    var bodyObj = buildPayload(d, now);
    var sig = JSON.stringify(bodyObj);
    var keepAlive = bodyObj.items.length > 0 && (now - S.pushAt >= 6000);
    if (!S.varDirty && sig === S.lastSig && !keepAlive && !(bodyObj.subq && now - S.pushAt >= 2000)) return;
    // A falling ttl must not trigger extra POSTs. On other updates never restart the six-second clock.
    var alertSig = ALERT.item && bodyObj.items.indexOf(ALERT.item) >= 0 ? sig : '';
    if (alertSig) { ALERT.item.ttl = (ALERT.until - now) / 1000; sig = JSON.stringify(bodyObj); }
    function tooLarge() { return sig.length > 64000 || (sig.length > 16000 && new TextEncoder().encode(sig).length > 64000); }
    if (tooLarge() && bodyObj.assistant) { delete bodyObj.assistant; sig = JSON.stringify(bodyObj); }
    if (tooLarge()) return;
    if (bodyObj.assistant) { CAP.sentId = bodyObj.assistant.id; CAP.sentAt = now; }

    var flushing = S.varDirty;
    S.varDirty = false;
    S.pushBusy = true;
    S.pushAt = now;
    S.lastSig = alertSig || sig;
    fetch('/api/infm/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: sig
    }).then(function (r) {
      if ((bodyObj.set || bodyObj.parts || flushing || alertSig) && !r.ok) S.lastSig = '';
      if (!bodyObj.coin) return;
      if (r.ok) Y.mods.infmcoin.ack(bodyObj.coin, Date.now()); else S.lastSig = '';
    }).catch(function () { if (bodyObj.set || bodyObj.parts || flushing || bodyObj.coin || alertSig) S.lastSig = ''; }).then(function () {
      S.pushBusy = false;
      if (S.varDirty) sendIfNeeded(S.lastData); // previous snapshot was already in flight
    });
  }

  // Independent of the web card / strip switch. Only a changed score or an unnamed
  // goal needs work. The first score after joining is a baseline, never a replay.
  var FJ = null;
  function fjMean(u, t, behind, min) {
    if (u < t) return '만회골';
    if (u === t) return '동점골';
    if (u === t + 1) return !t ? '선제골' : behind ? '역전골' : '앞서가는 골';
    return u - t >= 3 || (u - t >= 2 && min >= 75) ? '쐐기골' : '달아나는 골';
  }

  // The main lab feed is the sole writer. Report the failed gate once, never once per poll.
  function fjWhoLog(d, c, result) {
    if (!c || c.logged || !S.on || !d || !d.liveMatch || d.liveMatch.infm !== true) return;
    c.logged = true;
    var line = '[goal-diag who] goal #' + c.score + ' ' + (c.incMn || c.minute || '?') +
      ' result=' + result + ' step=' + (c.fjMiss || 'ok') + ' replay=' + (c.sawReplay ? 1 : 0);
    try { fetch('/api/log', { method:'POST', cache:'no-store', body:line }).catch(function () {}); } catch (e) {}
  }

  function fjSend(d, m, mh, g, c, inc, minute) {
    if (!c.who || (Y.ov3 && Y.ov3.fjKnown ? !Y.ov3.fjKnown(c.who) : /[?？]|^unknown$/i.test(c.who))) return;
    var key = JSON.stringify([g.id, c.score, minute, c.who]);
    if (g.sent[key]) return;
    var token = g.sent[key] = {};
    fjWhoLog(d, c, c.fjSource || 'incident');
    function scorer(n) { return n && (cn(n) === c.who || (c.incWho && cn(n) === c.incWho)); }
    var I = { who: c.who, ast: c.ast || '', tdy: Math.max(1, c.today || 0), tdyA: c.ast ? 1 : 0,
      lg: !!(Y.mcLeagueMatch && Y.mcLeagueMatch(d, m)), mn: minute };
    I.opp = mh ? m.away : m.home;
    // Use the raw type only for this exact goal. The previous goal may belong to the same player.
    if (c.giOk || inc.length === c.score) {
      var matching = (c.allGoals || inc).filter(function (i) {
        return scorer(i.p) && Y.mcIncMin(i) === minute;
      });
      if (matching.length === 1) I.goalType = matching[0].type;
    }
    // Same inputs as fjIn: the incident count can lead the player line.
    ((mh ? m.hMen : m.aMen) || []).forEach(function (p) {
      if (!p || !p.name) return;
      var name = cn(p.name);
      if (name === I.who) {
        if (I.faceName) I.ambiguous = true;
        I.faceName = p.name;
        I.tdy = Math.max(I.tdy, p.goals | 0);
        I.xg = p.xg != null ? +p.xg : null; I.sh = p.shots != null ? +p.shots : null; I.r = p.rating > 0 ? +p.rating : null;
      }
      if (I.ast && name === I.ast) I.tdyA = Math.max(I.tdyA, p.assists | 0);
    });
    var n = 0, a = 0;
    inc.forEach(function (i) { if (scorer(i.p)) n++; if (I.ast && cn(i.p2) === I.ast) a++; });
    I.tdy = Math.max(n, I.tdy); I.tdyA = Math.max(a, I.tdyA);
    /* tdy-lag-v1 (PC b642 BIR 4-2 NOR 73′ Priske 2nd goal sent as '오늘 1골': the pop-up name comes 4 s before rows/incidents count it):
       the same man scoring again at a new score = at least one more than we last sent for him. Keyed by score, so a re-send adds nothing. */
    var seenT = (g.tdyBy = g.tdyBy || {})[I.who]; if (seenT && seenT.score !== c.score) I.tdy = Math.max(I.tdy, seenT.n + 1); g.tdyBy[I.who] = { score: c.score, n: I.tdy };
    // Snapshot the spoiler-safe score before waiting for the optional module.
    var view = Y.ov3 || {}, score = c.score, batch = g.u, stamp = Date.now(), timer, sent, ready;
    var sh = { mid:g.id, t:minute, min:minute, mean:c.mean, fjIn:I, side:mh ? 'h' : 'a',
      home:m.home, away:m.away, hs:mh ? score : g.t, as:mh ? g.t : score };
    try {
      if (view.fjHelp) view.fjHelp();
      if (view.mcIncTx && matching && matching.length === 1) sh.min = view.mcIncTx(matching[0]) || minute;
      if (view.gwCtx) sh.cx = view.gwCtx(d, m, mh, I.who, I.ast, I.tdy);
      if (view.ovlRace && score === batch) sh.race = view.ovlRace(d, m);
      if (view.sbxCol && Y.logoSrc) sh.col = view.sbxCol(Y.logoSrc(mh ? m.homeLogo : m.awayLogo, mh ? m.home : m.away));
    } catch (e) { /* the basic feed still works */ }

    function send() {
      if (ready || FJ !== g || g.u !== batch || g.sent[key] !== token || !S.on || !fjWanted() || Date.now() - stamp > 20000) return;
      if (g.replay) { token.resume = send; return; }
      var showCard = !Y.ovAllows || Y.ovAllows('fj');
      if (!showCard && !hasWord('goal')) return;
      var mod = Y.mods.fjcard, cache = {}, body;
      if (mod && mod.data) {
        ready = true;
        if (timer) clearTimeout(timer);
        try {
          body = mod.data(d, sh, cache);
          if (showCard && body && mod.goalModel) {
            var card = mod.goalModel(d, sh, cache);
            if (card) {
              var raw = JSON.stringify(card);
              // A UTF-16 code unit uses at most three UTF-8 bytes. Skip the encoding pass for normal cards.
              if (raw.length <= 5461 || new TextEncoder().encode(raw).length <= 16384) body.card = card;
            }
          }
        } catch (e) { if (Y.diag) Y.diag('fjcard', e); }
      }
      if (sent && !body) return;
      sent = true;
      if (!body) body = {kind:'fj', mid:g.id, t:minute, who:I.who, ast:I.ast};
      body.goalNo = score; if (g.review) body.review = g.review;
      fetch('/api/infm/push', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      }).catch(function () { });
      // shot-refill-v1 (jacob 12-18 '계속 두개밖에안나와'): the card is built at the goal tick, before FM adds the shot/xG
      //   (log: shots= xg=0.00 on every goal) → for 40 s after the send, send the same goal once more when FM's row catches up.
      if (body.card && !(I.sh >= I.tdy && I.xg >= 0.005)) g.fill = { key: key, again: again, at: Date.now() };
    }
    function again(d2) {
      if (!g.fill || g.fill.key !== key) return;
      if (FJ !== g || g.sent[key] !== token || Date.now() - g.fill.at > 40000) { g.fill = null; return; }   // v1b (Fable S-1): from the send, 40 s, so a goal replay does not eat it
      var m2 = liveMatchOf(d2, true), row = null;
      ((m2 && (mh ? m2.hMen : m2.aMen)) || []).forEach(function (p) { if (p && p.name && cn(p.name) === I.who) row = p; });
      var xg = row && row.xg != null ? +row.xg : null, shN = row && row.shots != null ? +row.shots : null;
      if (!(shN >= I.tdy && xg >= 0.005)) return;
      g.fill = null;
      var mod = Y.mods.fjcard;
      if (!mod || !mod.data || !mod.goalModel) return;
      I.xg = xg; I.sh = shN; if (row.rating > 0) I.r = +row.rating;
      try {
        var cache = {}, body2 = mod.data(d2, sh, cache), card2 = body2 && mod.goalModel(d2, sh, cache);
        if (!card2) return;
        var raw = JSON.stringify(card2);
        if (raw.length > 5461 && new TextEncoder().encode(raw).length > 16384) return;
        body2.card = card2; body2.goalNo = score; if (g.review) body2.review = g.review;
        fetch('/api/infm/push', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body2)
        }).catch(function () { });
      } catch (e) { if (Y.diag) Y.diag('fjcard', e); }
    }
    if ((Y.mods.fjcard && Y.mods.fjcard.data) || !Y.loadMod) send();
    else {
      timer = setTimeout(send, 250);
      try { Y.loadMod('fjcard', send); } catch (e) { send(); }
    }
  }

  function fjRemember(g, m, mh) {
    var rows = {};
    ((mh ? m.hMen : m.aMen) || []).forEach(p => { if (p && p.name && p.goals != null) rows[p.name] = p.goals | 0; });
    g.us = Y.ov3 && Y.ov3.fjCounts ? Y.ov3.fjCounts(g.us, rows, g.u) : rows;
  }
  function fjWatch(d) {
    var m = liveMatchOf(d, true);
    if (!S.on || !fjWanted() || !m) { FJ = null; return; }
    // A replay is not a new match. Freeze the last released score, including an unresolved goal.
    // Do not learn a replay score, emit a feed, or extend the 20 s deadline.
    if (m.replay === 'True' || m.replay === true) {
      if (FJ && (FJ.date !== m.date || FJ.home !== m.home || FJ.away !== m.away)) FJ = null;
      if (FJ) {
        FJ.replay = true;
        if (FJ.cur) {
          FJ.cur.sawReplay = true;
          /* replay-fill-v1 (PC kc43 Millar 22′ 'timeout replay=1'): like the core's replay-wait-v2, FM's replay does not count
             toward the 20 s; the cap from the goal is 90 s */
          var rn = Date.now(), cr = FJ.cur; cr.rpHeld = (cr.rpHeld || 0) + (cr.rpTick ? Math.min(1500, rn - cr.rpTick) : 0); cr.rpTick = rn;
          if (rn - cr.at > 90000) { fjWhoLog(d, cr, 'timeout'); FJ.cur = null; }
        }
      }
      return;
    }
    if (FJ && FJ.fill) FJ.fill.again(d);
    if (!/^\d+$/.test(String(m.hs).trim()) || !/^\d+$/.test(String(m.as).trim())) return;
    var mh = m.mineHome != null ? !!m.mineHome : cn(m.home) === cn(d.club);
    var g = FJ, rawU = +(mh ? m.hs : m.as) || 0, rawT = +(mh ? m.as : m.hs) || 0;
    if (!g || g.date !== m.date || g.home !== m.home || g.away !== m.away || g.mh !== mh) {
      if (!isOurFixture(d, m)) { FJ = null; return; }
      g = FJ = { id: [m.date, m.home, m.away].join('|'), date: m.date, home: m.home, away: m.away, mh: mh,
        u: rawU, t: rawT, us: {}, sent: Object.create(null), behind: rawU < rawT };
      fjRemember(g, m, mh);
      return;
    }
    if (g.replay) {
      g.replay = false;
      if (rawU === g.u) Object.keys(g.sent).forEach(function (key) {
        var token = g.sent[key], run = token.resume;
        if (run) { delete token.resume; run(); }
      });
    }
    if (rawU === g.u && rawT === g.t && !g.cur) {
      if (g.voided && Y.ov3 && Y.ov3.fjCut) Y.ov3.fjCut(g, m, mh, rawU);
      fjRemember(g, m, mh);
      return;
    }
    var sp = Y.spoilSc ? Y.spoilSc(m, true) : m;
    var u = +(mh ? sp.hs : sp.as) || 0, t = +(mh ? sp.as : sp.hs) || 0;
    if (u > g.u) {
      var mn = sp.mn != null ? sp.mn : Y.mcMinute(m);
      g.cur = { ours: true, first: g.cur ? g.cur.first : g.u + 1, score: u, minute: mn, at: Date.now(), mean: fjMean(u, t, g.behind, mn) };
    } else if (u < g.u) {
      /* goal-flap-v1 (PC 12-17 Bradford 69′ Swan: the score read dipped twice within 10 s of the goal, the card was cancelled twice and never
         showed): a lower score must hold 5 s before the goal is taken back (a VAR call takes far longer) */
      var dn = Date.now(); if (!g.dropAt) { g.dropAt = dn; try { fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[goal-diag dip] ' + g.u + '→' + u + ' raw ' + m.hs + '-' + m.as + ' replay=' + m.replay }).catch(function () { }); } catch (e) { } } if (dn - g.dropAt < 5000) return;
      g.dropAt = 0;
      fjWhoLog(d, g.cur, 'cancelled');
      g.cur = null; g.sent = Object.create(null); g.us = {}; g.tdyBy = {}; g.review = Date.now();
      if (Y.ov3 && Y.ov3.fjCut) Y.ov3.fjCut(g, m, mh, u);
      g.u = u; fjRemember(g, m, mh);
    }
    g.dropAt = 0;
    g.u = u; g.t = t; if (u < t) g.behind = true;
    var c = g.cur;
    if (!c) return;
    c.rpTick = 0;
    if (Date.now() - c.at - (c.rpHeld || 0) > 20000 || Date.now() - c.at > 90000) { fjWhoLog(d, c, 'timeout'); g.cur = null; return; }
    if (sp.wait || rawU !== u) { c.fjMiss = 'held'; return; }
    // Web resolver: the matching incident wins, otherwise only a single player whose count rose.
    if (Y.ov3 && Y.ov3.gsWho) Y.ov3.gsWho(d, m, mh, g);
    /* ng-web-v1 (PC 12-17 m2 Stansfield 34′: FM's pop-up named him at 0.3 s, the web's incident read only at 4.4 s, so the in-FM card
       sat 4.4 s with the name alone): the core's checked pop-up scorer for this goal number fills c.who when it is one of our players */
    if (!c.who && !c.og) try {
      var nw = String((d.liveMatch && d.liveMatch.ngWho) || S.ngWho || '').split('|');
      if (nw.length >= 6 && [nw[0], nw[1], nw[2]].join('|') === g.id && +nw[3] === c.score) {
        if (nw[4] === '1') c.og = true;
        else {
          var nn = cn(nw.slice(5).join('|')), hit = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && cn(p.name) === nn; });
          if (nn && hit.length === 1) { c.who = nn; c.fjSource = 'fm-popup'; }
        }
      }
    } catch (e) { }
    if (c.og) { fjWhoLog(d, c, 'own-goal'); g.cur = null; return; }
    var inc = ((mh ? m.hInc : m.aInc) || []).filter(function (i) { return i && Y.mcIncKind(i.type) === 'goal'; });
    // Two goals may arrive in one refresh. Only reconstruct earlier goals when
    // every slot has a named, timed incident. Never use the final player line for an earlier goal.
    if (c.first < u && inc.length === u && inc.every(function (i) { return i.p && Y.mcIncMin(i) != null; })) {
      inc.sort(function (a, b) { return Y.mcIncMin(a) - Y.mcIncMin(b); });
      var prior = Object.assign({}, m);
      prior[mh ? 'hMen' : 'aMen'] = [];
      for (var j = c.first; j < u; j++) {
        var item = inc[j - 1], name = cn(item.p), at = Y.mcIncMin(item);
        fjSend(d, prior, mh, g, { score: j, minute: at, who: name, ast: item.p2 && cn(item.p2) !== name ? cn(item.p2) : '',
          mean: fjMean(j, t, g.behind, at), allGoals: inc }, inc.slice(0, j), at);
      }
      c.first = u;
    }
    var ev = null, minute = c.minute;
    inc.forEach(function (i) {
      var mn = Y.mcIncMin(i);
      if (mn != null && (!ev || mn >= Y.mcIncMin(ev))) ev = i;
    });
    if (ev && inc.length === u && ev.p && !c.who && !(Y.ov3 && Y.ov3.gsWho)) {
      c.who = cn(ev.p); c.ast = ev.p2 && cn(ev.p2) !== c.who ? cn(ev.p2) : '';
    }
    if (!c.who) { if (!c.fjMiss) c.fjMiss = 'no-resolver'; return; }
    if (c.incMn != null) minute = c.incMn;
    else if (ev && cn(ev.p) === c.who && (c.giOk || inc.length === u)) minute = Y.mcIncMin(ev);
    if (minute == null) minute = Y.mcMinute(m);
    if (minute == null) { c.fjMiss = 'no-minute'; return; }
    g.cur = null;
    var strip = Y.state && Y.state.gs;
    if (strip && strip.id === g.id && strip.u === c.score && strip.cur && strip.cur.ours && strip.cur.mean)
      c.mean = strip.cur.mean;
    fjSend(d, m, mh, g, c, inc, minute);
  }

  function fjTick(d) {
    try { fjWatch(d); } catch (e) { if (Y.diag) Y.diag('fjfeed', e); }
  }

  function poll(d) {
    var now = Date.now();
    // merge 12-14: with the lab switch off and no live match, ask /api/infm only every 15 s (one tiny GET), not every second
    // Fable 611 FIX-1: 1 s only while the lab channel is on; 30 s otherwise (also in a match); an old DLL (404) stops asking this session
    if (S.dead) return;
    var gap = S.on || (d && d.liveMatch && d.liveMatch.infm === true && liveMatchOf(d)) ? 900 : 30000;
    if (S.pollBusy || now - S.pollAt < gap) { sendIfNeeded(d); return; }
    S.pollBusy = true;
    S.pollAt = now;
    var chatQ = '';   // chat-one-v1: the web fan chat is on screen (stamped by mod-fanchat.js) → FM hides its 비서 caption + 경기 기록
    try { chatQ = Date.now() - (+localStorage.getItem('yagobi.fc.seen') || 0) < 5000 ? '?chat=1' : ''; } catch (e) { }
    var lookStamp = Y.matchSet && Y.matchSet.stamp();
    fetch('/api/infm' + chatQ, { cache: 'no-store' })
      .then(function (r) { if (r.status === 404) S.dead = true; return r.ok ? r.json() : null; })
      .then(function (j) {
        S.pollBusy = false;
        var hadScorer = S.on && hasWord('scorer');
        S.on = !!(j && j.on);
        S.words = (j && Array.isArray(j.words)) ? j.words : [];
        S.cfg = (j && j.cfg) || null;
        S.ngWho = (j && typeof j.ngWho === 'string') ? j.ngWho : '';   // ng-web-v2
        if (j && Y.matchSet) Y.matchSet.accept(S.cfg, lookStamp);
        /* web-aside-v1 (PC be322ae9: at a goal the web GOAL window + web 득점 카드 showed next to the in-FM ones): the pieces drawn in FM,
           for the web windows to step aside (read by app.js ifPc) */
        try {
          var comparing = S.on && j.compare === true;
          // Even in comparison mode the live scorer has exactly one owner. Keep the data feed running.
          var pcs = S.on && !comparing ? ',' + S.words.join(',') + ',' : S.on && hasWord('scorer') ? ',scorer,' : '';
          var changed = pcs !== S.pcs || pcs !== (localStorage.getItem('yagobi.infm.pcs') || '');
          if ((j || S.dead) && now >= (+localStorage.getItem('yagobi.infm.pcsAt') || 0)) {
            localStorage.setItem('yagobi.infm.pcsAt', String(now));
            if (changed) {
              if (pcs) localStorage.setItem('yagobi.infm.pcs', pcs);
              else localStorage.removeItem('yagobi.infm.pcs');
              S.pcs = pcs;
            }
          } else changed = false;
          if (comparing && localStorage.getItem('yagobi.infm.only') === '1') {
            localStorage.setItem('yagobi.infm.only', '0');
            if (Y.state) Y.state.ifoAt = 0;
            changed = true;
          }
          if (changed && Y.ovApply) Y.ovApply();
        } catch (e) { }
        if (S.on && hasWord('coin')) { if (!Y.mods.infmcoin && Y.loadMod) Y.loadMod('infmcoin'); }
        else if (Y.mods.infmcoin) Y.mods.infmcoin.stop();
        if (!S.on || !fjWanted()) FJ = null;
        else if (S.ngWho && FJ && FJ.cur && !FJ.cur.who && S.lastData) fjTick(S.lastData);   // ng-web-v2: a pending goal gets the pop-up name now, not at the next data tick
        else if (!hadScorer) {
          // A late GET must not replay its pre-VAR score over a newer live tick.
          if (!FJ || S.lastData === d) fjTick(d);
          if (S.lastData !== d) fjTick(S.lastData);
        }
        if (!S.on) { S.lastSig = ''; S.race87 = null; }
        else sendIfNeeded(S.lastData || d);
      })
      .catch(function () { S.pollBusy = false; });
  }

  function shouldRun(d) {
    if (liveMatchOf(d)) return true;
    var now = Date.now();
    return !!(MC.liveId && (now - MC.liveEndAt < 45000 || now < MC.ftUntil)) || !!(d && d.club);
  }

  function tick(d) {
    S.lastData = d;
    if (S.on && fjWanted()) fjTick(d);
    if (S.varDirty) sendIfNeeded(d);
    if (!d || !d.liveMatch || !d.liveMatch.match || d.liveMatch.match.done || !d.liveMatch.match.live) S.race87 = null;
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

  function subqSwitch() {
    if (hasWord('subq')) { S.labChanged = true; sendIfNeeded(S.lastData); }
  }
  document.addEventListener('change', function (e) {
    if (e.target && e.target.getAttribute && e.target.getAttribute('data-nslab') === '1') subqSwitch();
  });
  window.addEventListener('storage', function (e) { if (e.key === 'yagobi.lab.inmatch') subqSwitch(); });
  Y.mods.infm = { tick: tick, cancelGoal: cancelGoal, refresh: function () {
    if (S.dead || !S.lastData) return;
    S.pollAt = 0; poll(S.lastData);
  } };
})();
