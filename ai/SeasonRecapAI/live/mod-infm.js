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
    return !!liveMatchOf(d);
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
