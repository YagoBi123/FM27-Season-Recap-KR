/* 야고비 dev only — scouting measuring tools, NOT shipped (Fable 3차 #6: moved out of mod-world.js; world_test checks the release file).
   Install on a test PC: copy this file into the live folder next to mod-world.js and set localStorage 'yagobi.dev.worlddev' = '1'
   (mod-world.js then loads it). dev/checks/scout_replay.js injects it by itself.
   Ctrl+Alt+Shift+D in 스카우팅 = ranking dump (stages for scout_grade.py) · Ctrl+Alt+Shift+R = replay pack (raw /api/live + this
   career's yagobi.* stores only). Nothing is sent anywhere; no hidden values. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var S = Y.state;
  // sc-dump-v1 (PC 적중률 시험, jacob 12-09 "추천 5개 중 2-3은 맞아야"): Ctrl+Alt+Shift+D on the scouting room copies the ranking
  // (every spot × 지금 주전감 · 미래 유망주 · 되팔기용, top 10, score parts) to the clipboard as JSON, for the CA/PA answer key.
  // A test tool only: nothing is shown, nothing is sent anywhere, no hidden values (the CA/PA is added by hand from FM's editor).
  function dump(d, n) {
    // sc-dump-v2 (PC 12-09: the dump said 4-2-2-2 while the screen used '내 전술 3-4-3', and its order was scRank's, not the screen's):
    // the spots and the order are exactly the rank tab's; 'basis' is the formation the screen scores by, 'fmForm' FM's own.
    var fo = Y.scFormOf ? Y.scFormOf(d) : null, pitch = [].map.call(document.querySelectorAll('#view-scout .sc-slot[data-scslot]'), function (b) { return b.getAttribute('data-scslot'); });
    var out = { v: 2, at: new Date().toISOString(), date: d.gameDate || null, club: d.club || null, basis: fo, basisName: (document.querySelector('#view-scout [data-scform] option:checked') || {}).textContent || null, fmForm: d.formation || null, pitch: pitch, stages: [], rows: [] };
    var r1 = function (v) { return v == null ? null : Math.round(v * 10) / 10; };
    Y.scSlots(d).forEach(function (s) {
      var st = (s.st || []).map(function (p) { return p.name; }), sn = Y.scSlotName ? String(Y.scSlotName(d, s.k)).replace(/<[^>]+>/g, '') : s.k;
      ['now', 'future', 'resale'].forEach(function (pu) {
        // sc-dump-v3 (GPT 6차 ①): loss per stage — ranked (spot + next door) → shown order (not old / over budget) → TOP 5 on screen
        var rk = Y.scRank(d, s, pu) || [], so = Y.scShownOrder ? Y.scShownOrder(d, rk, pu) : rk;
        out.stages.push({ slot: s.k, purpose: pu, ranked: rk.length, main: so.length, wb: so.filter(function (x) { return x.ev.wb; }).length, attrs: so.filter(function (x) { return !x.ev.wb; }).length, world: so.filter(function (x) { return x.pl.src && x.pl.src.world; }).length, near: so.filter(function (x) { return (x.ev.flags || []).some(function (f) { return f[0] === 'near'; }); }).length,
          // snapshot (GPT 6차 C): FM ids of the starter, of every eligible man (→ age) and of the five on screen, for the offline grader
          starter: (s.st || [])[0] ? (s.st[0].id || (s.st[0].raw && s.st[0].raw.id) || null) : null, starterName: (s.st || [])[0] ? s.st[0].name : null,
          elig: (function () { var o = {}; so.forEach(function (x) { var id = x.pl.raw && x.pl.raw.id; if (id) o[id] = x.pl.age || null; }); return o; })(),
          ord: so.slice(0, 40).map(function (x) { return x.pl.raw && x.pl.raw.id || null; }), sc: so.slice(0, 40).map(function (x) { return [Math.round((x.ev.total || 0) * 10) / 10, x.ev.fit == null ? null : Math.round(x.ev.fit * 10) / 10, x.up == null ? null : Math.round(x.up * 10) / 10, x.ev.wb ? 1 : 0]; }),
          top5: Y.scTop5 ? Y.scTop5(so, pu, s).map(function (x) { return x.pl.raw && x.pl.raw.id || null; }) : so.slice(0, 5).map(function (x) { return x.pl.raw && x.pl.raw.id || null; }) });
        so.slice(0, n || 10).forEach(function (x, i) {
          var p = x.pl, e = x.ev, c = e.comps || {};
          out.rows.push({ slot: s.k, slotName: sn, group: s.group, purpose: pu, rank: i + 1, name: p.name, id: p.raw && p.raw.id || null, age: p.age || null, club: p.raw && p.raw.club || p.club || null, lg: p.lg || null, lvl: p.lvl == null ? null : r1(p.lvl),
            wb: e.wb ? 1 : 0, total: r1(e.total), pre: r1(e.pre), fit: r1(e.fit), comps: { fit: r1(c.fit), perf: r1(c.perf), grow: r1(c.grow), val: r1(c.val), safe: r1(c.safe) }, up: x.up, vs: x.vs ? x.vs.name : null, starters: st,
            src: Object.keys(p.src || {}), rec: p.raw && p.raw.rec || null, stars: p.raw && p.raw.stars || null, best: p.raw && p.raw.scoutBest || null, worst: p.raw && p.raw.scoutWorst || null, attrAvg: Y.scAttrAvg ? r1(Y.scAttrAvg(p)) : null, vsFit: x.vs && x.up != null && e.fit != null ? r1(e.fit - x.up) : null, value: p.value == null ? null : p.value, minutes: p.minutes || 0, rating: p.rating == null ? null : p.rating, near: (e.flags || []).some(function (f) { return f[0] === 'near'; }) ? 1 : 0, world: p.src && p.src.world ? 1 : 0, CA: null, PA: null });
        });
      });
    });
    return out;
  }
  // sc-replay-v1 (dev): Ctrl+Alt+Shift+R copies a replay pack = the raw /api/live answer + this career's yagobi.* browser stores, so the cloud
  // can run the same page on the same data and score any tuning against an offline answer key (nothing is sent anywhere).
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey && e.altKey && e.shiftKey && (e.key === 'R' || e.key === 'r')) || S.view !== 'scout' || !S.data) return;
    e.preventDefault();
    fetch('/api/live', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (live) {
      // this career only (Fable 3차 #6: the pack held every save's stores): keys ending in this career's id, plus global 'yagobi.x' ones
      var cid = '.' + (S.data.career || S.data.club || ''), ls = {}, n = 0; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^yagobi/.test(k) && (k.slice(-cid.length) === cid || k.split('.').length <= 2)) { var v = localStorage.getItem(k); if (v && v.length < 3e6) { ls[k] = v; n += v.length; } } }
      var t = JSON.stringify({ v: 1, at: new Date().toISOString(), live: live, ls: ls, dump: dump(S.data, 10) });
      return navigator.clipboard.writeText(t).then(function () { Y.toast('📦', '재현 묶음을 복사했어요', '시험용 · ' + Math.round(t.length / 1024) + ' KB', 'info'); });
    }).catch(function (er) { Y.toast('📦', '복사하지 못했어요', String(er).slice(0, 80), 'info'); });
  });
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey && e.altKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) || S.view !== 'scout' || !S.data) return;
    e.preventDefault();
    try { var t = JSON.stringify(dump(S.data)); navigator.clipboard.writeText(t).then(function () { Y.toast('📋', '추천 순위를 복사했어요', '시험용 · ' + Math.round(t.length / 1024) + ' KB', 'info'); }, function () { Y.toast('📋', '복사하지 못했어요', '야고비 창을 한 번 누른 뒤 다시 눌러 주세요', 'info'); }); } catch (er) { }
  });

  Y.mods.worlddev = { dump: dump };
})();
