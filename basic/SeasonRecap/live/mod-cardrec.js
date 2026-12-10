/* Yagobi — 패치 ③ C6 기록 카드 (card-st-v1): cards from the per-player numbers of our own match records (FM's match
   stats as Yagobi keeps them). Loaded only when a record has not been scanned yet; app.js cardsTick calls scan().
   The first run after the update only marks the matches already played, so no old games flood a pack. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  function scan(d, S, c) {
    var club = c.club, sea = c.sea, pre = c.pre, first = c.first, by = c.by, add = c.add, give = c.give, num = c.num, cleanName = c.cleanName;
      var stL = (c.list || []).filter(function (r) { return r && r.id && r.hs != null && (r.hMen || r.aMen); }).slice(0, 60), stNew = !S.st1;
      var since = (function () { var m = String(sea).match(/(\d{4})(\s*[\/-]\s*\d{2,4})?/); return m ? m[1] + (m[2] ? '-07-01' : '-01-01') : ''; })(), sAgg = {};
      stL.forEach(function (r) {
        var mh = r.mineHome != null ? !!r.mineHome : r.home === club, men = (mh ? r.hMen : r.aMen) || [], gk0 = 'st|' + club + '|' + r.id;
        var inSea = !since || String(r.date || '') >= since;
        if (inSea && !(window.YG && YG.isFriendlyComp ? YG.isFriendlyComp(r.comp) : /친선|friendl/i.test(r.comp || ''))) men.forEach(function (x) { var n = cleanName(x.name || ''); if (!n || !(x.rating > 0)) return; var a = sAgg[n] = sAgg[n] || { g: 0, xg: 0, kp: 0, n: 0, nx: 0 }; a.n++; a.g += x.goals || 0; a.kp += x.keyPasses || 0; if (x.xg != null) { a.xg += +x.xg || 0; a.nx++; } });
        if (S.seen[gk0]) return; S.seen[gk0] = 1; if (stNew || first || !inSea) return;
        var us = +(mh ? r.hs : r['as']) || 0, th = +(mh ? r['as'] : r.hs) || 0, vs = (mh ? '홈 ' : '원정 ') + (mh ? r.away : r.home) + ' ' + us + '-' + th;
        men.forEach(function (x) {
          var n = cleanName(x.name || ''), p = by[n]; if (!p || !(x.rating > 0)) return; var k = '|' + club + '|' + r.id + '|' + n;
          if ((x.goals || 0) >= 2 && x.xg != null && +x.xg <= 0.8) add(give(d, S, p, 'xgbeat', 'xgb' + k, vs + ' · xG ' + num(x.xg, 2) + '로 ' + x.goals + '골'));
          if ((x.keyPasses || 0) >= 5) add(give(d, S, p, 'chances', 'kp5' + k, vs + ' · 키패스 ' + x.keyPasses));
          if ((x.passes || 0) >= 70 && x.passesOk != null && x.passesOk / x.passes >= 0.92) add(give(d, S, p, 'metronome', 'mtr' + k, vs + ' · 패스 ' + x.passesOk + '/' + x.passes));
          if ((x.tackles || 0) + (x.interceptions || 0) >= 9) add(give(d, S, p, 'sweeper', 'swp' + k, vs + ' · 태클 ' + (x.tackles || 0) + ' · 가로채기 ' + (x.interceptions || 0)));
          if ((x.dribbles || 0) >= 6) add(give(d, S, p, 'slalom', 'drb' + k, vs + ' · 돌파 ' + x.dribbles));
          if ((x.saves || 0) >= 7) add(give(d, S, p, 'shotstop', 'svp' + k, vs + ' · 선방 ' + x.saves));
        });
      });
      if (!stNew && !first) Object.keys(sAgg).forEach(function (n) { var a = sAgg[n], p = by[n]; if (!p) return;
        if (a.nx >= 10 && a.g - a.xg >= 4) add(give(d, S, p, 'finisher', 'fin|' + pre + n, sea + ' ' + a.g + '골 · xG ' + num(a.xg, 1)));
        if (a.kp >= 40) add(give(d, S, p, 'creator40', 'kp40|' + pre + n, sea + ' 키패스 ' + a.kp + '개'));
      });
      S.st1 = 1;
  }
  Y.mods.cardrec = { scan: scan };
})();
