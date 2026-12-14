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

  // ── Match cards hook (Task 7: mcard) ──
  function collectMatchCards(d, now, out) {
    void d; void now; void out;
  }

  // ── Short notices hook (Task 8: notice — injuries, transfers/loans, milestones, contract expiry; kind 'notice', place 'bl', ttl 6) ──
  var NT = {
    seededClub: '', injKnown: {}, incKnown: {}, incMid: '', tfKnown: {}, sigKnown: {}, achKnown: {},
    queue: [], active: null, scanAt: 0
  };

  function ntCn(s) { return Y.cleanName ? Y.cleanName(s || '') : String(s || '').trim(); }
  function ntLn(s) { return Y.lastName ? Y.lastName(ntCn(s)) : ntCn(s); }
  function ntJos(w, a, b) { return Y.jos ? Y.jos(w, a, b) : (w + a); }
  function ntDayOf(d) { return String((d && d.gameDate) || '').slice(0, 10) || new Date().toISOString().slice(0, 10); }

  function ntSeenToday(d, key) {
    var day = ntDayOf(d), sk = Y.careerKey ? Y.careerKey(d, 'infm.ntday') : 'yagobi.infm.ntday';
    var st = (Y.loadJson && Y.loadJson(sk, null)) || { day: day, map: {} };
    if (st.day !== day) st = { day: day, map: {} };
    if (st.map[key]) return true;
    st.map[key] = 1;
    if (Y.saveJson) Y.saveJson(sk, st);
    return false;
  }

  function ntEnqueue(d, key, title, line, tone, goalRel, faceId) {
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
    NT.seededClub = ntCn(d.club);
    NT.injKnown = {}; (d.injuries || []).forEach(function (x) { if (x && x.player) NT.injKnown[ntCn(x.player) + '|' + (x.what || '')] = 1; });
    NT.tfKnown = {}; (Y.recentTransfers ? Y.recentTransfers(d, true) : []).forEach(function (e) { if (e && e.x) NT.tfKnown[(e.inbound ? 'in|' : 'out|') + ntCn(e.x.player) + '|' + (e.x.date || '')] = 1; });
    NT.sigKnown = {}; ((Y.loadJson && Y.loadJson('yagobi.fj.sig', [])) || []).forEach(function (s) { if (s && s.id) NT.sigKnown[s.id] = 1; });
    NT.achKnown = {}; (Y.yAchGot ? Y.yAchGot(d) : []).forEach(function (a) { if (a && a.id) NT.achKnown[a.id] = 1; });
  }

  function ntScanSources(d) {
    if (!d || !d.club) return;
    if (NT.seededClub !== ntCn(d.club)) { ntSeedBaseline(d); return; }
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

    // 1b. Training / squad injuries (same phrasing as secretary ccEvents)
    (d.injuries || []).forEach(function (x) {
      if (!x || !x.player) return;
      var ik = ntCn(x.player) + '|' + (x.what || '');
      if (NT.injKnown[ik]) return;
      NT.injKnown[ik] = 1;
      var dur = String(x.duration || '').replace(/(\d)\s+(?=[일주개월])/g, '$1');
      var line = ntJos(ntLn(x.player), '이', '가') + ' ' + (x.what ? x.what + ' 부상으로 ' : '부상으로 ') + (dur ? dur + ' 정도 ' : '한동안 ') + '빠져요.';
      ntEnqueue(d, 'inj|' + ik, '부상 알림', line, 'bad', false, findPid(x.player));
    });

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

    // 4. First imminent contract-expiry notice (<= 6 months, once per player per season; ccEvents phrasing)
    if (d.gameDate) {
      var ck = Y.careerKey ? Y.careerKey(d, 'infm.ct.' + (d.season || '')) : 'yagobi.infm.ct';
      var seenCt = (Y.loadJson && Y.loadJson(ck, null)) || {}, gd = Date.parse(d.gameDate);
      if (!isNaN(gd)) {
        for (var i = 0; i < sq.length; i++) {
          var p = sq[i];
          if (!p || !p.name || p.loanedIn || !p.contract || (+p.apps || 0) < 5) continue;
          var pk = ntCn(p.name);
          if (seenCt[pk]) continue;
          var mos = (Date.parse(p.contract) - gd) / (86400000 * 30.4375);
          if (isNaN(mos) || mos <= 0 || mos > 6) continue;
          seenCt[pk] = 1;
          if (Y.saveJson) Y.saveJson(ck, seenCt);
          ntEnqueue(d, 'ct|' + (d.season || '') + '|' + pk, '계약 만료 임박', ntLn(pk) + ' 계약이 ' + Math.max(1, Math.round(mos)) + '개월밖에 안 남았어요.', 'accent', false, p.id);
          break;
        }
      }
    }
  }

  function collectNotices(d, now, out) {
    if (!hasWord('notice') || !d) { NT.active = null; return; }
    if (now - NT.scanAt >= 1000) { NT.scanAt = now; ntScanSources(d); }

    if (NT.active && now >= NT.active.until) NT.active = null;
    var busy3d = !!liveMatchOf(d) && ntGoalScreenBusy(d, now);
    if (!NT.active && !busy3d && NT.queue.length > 0) {
      var holdGoal = ntSpoilHolding(d), pickIdx = -1;
      for (var i = 0; i < NT.queue.length; i++) {
        if (!NT.queue[i].goalRel || !holdGoal) { pickIdx = i; break; }
      }
      if (pickIdx >= 0) {
        var next = NT.queue.splice(pickIdx, 1)[0];
        NT.active = { key: next.key, item: next.item, until: now + 6200 };
      }
    }
    if (NT.active && !busy3d) out.push(NT.active.item);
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
    return !!(d && d.club);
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
