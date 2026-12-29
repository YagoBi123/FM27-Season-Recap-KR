/* Yagobi — 🎟 시즌 트랙 + 이번 주 미션
   A free season pass that is filled by playing: every match gives ⭐ (more for a win), three weekly missions give more,
   and each 업적 adds a little. 40 levels a season; about 85–90% of a normal season reaches Lv.40.
   Rewards: Y코인 on 9 levels (in total ≈1.5 matches' pay a season, scaled to this club's match pay — see
   ideas/eco/sim_ideas.py, the targets hold), and 4 cosmetic items of the season's theme (emote pack, mascot, banner, title).
   A theme item missed in its season can be bought in the shop after that season ends, at 1.5× a normal item.
   Nothing is taken away, nothing costs money; reads only numbers 야고비 already shows. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.track) return;
  var esc = Y.esc, num = Y.num || function (n) { return String(n); };
  var MAXL = 40;
  function cost(l) { return 100 + 3 * l; }   // ⭐ from level l-1 to l · 40 levels = 6,460 ⭐
  var STAR = { match: 40, win: 20, draw: 10, ach: 15 };
  var COIN_LV = { 3: 0.15, 7: 0.15, 12: 0.15, 18: 0.15, 22: 0.15, 28: 0.15, 33: 0.15, 37: 0.15, 40: 0.3 };   // × match pay → 1.5 a season

  // ── season themes: each has its own 4 items (cat, id, name, sale price in Y, icon/list, flag style) ──
  var THEMES = [
    { id: 'kick', ic: '⚽', name: '킥오프', col: '#3fbf7f', items: {
      5: ['emote', 'trk_kick_e', '킥오프 팩', 900, ['⚽ 킥오프', '📣 가즈아 새 시즌', '🧣 첫 경기 머플러']],
      15: ['mascot', 'trk_kick_m', '킥오프 강아지', 1500, '🐶'],
      25: ['flag', 'trk_kick_f', '천 걸개 · 새 시즌 출발', 2400, '{c} 새 시즌 출발', 'cloth'],
      40: ['title', 'trk_kick_t', '킥오프 완주', 6000, '🎟'] } },
    { id: 'storm', ic: '⚡', name: '폭풍의 시즌', col: '#7dd3fc', items: {
      5: ['emote', 'trk_storm_e', '폭풍 팩', 900, ['⚡ 번개 역습', '🌪 전방 압박', '☔ 빗속 승리']],
      15: ['mascot', 'trk_storm_m', '표범', 1500, '🐆'],
      25: ['flag', 'trk_storm_f', 'LED · 폭풍처럼', 2400, '폭풍처럼 {c}', 'led'],
      40: ['title', 'trk_storm_t', '폭풍 완주', 6000, '⚡'] } },
    { id: 'night', ic: '🌙', name: '나이트 리그', col: '#a78bfa', items: {
      5: ['emote', 'trk_night_e', '나이트 팩', 900, ['🌙 야간 경기', '🔦 조명탑', '🦉 밤샘 분석']],
      15: ['mascot', 'trk_night_m', '부엉이', 1500, '🦉'],
      25: ['flag', 'trk_night_f', 'LED · 우리의 밤', 2400, '{c}의 밤은 길다', 'neon'],
      40: ['title', 'trk_night_t', '나이트 완주', 6000, '🌙'] } },
    { id: 'gold', ic: '🏅', name: '골든 시즌', col: '#f2c14e', items: {
      5: ['emote', 'trk_gold_e', '골든 팩', 900, ['🏅 메달 각', '✨ 반짝 골', '🥂 승리의 축배']],
      15: ['mascot', 'trk_gold_m', '공작', 1500, '🦚'],
      25: ['flag', 'trk_gold_f', '황금 · 황금빛 시즌', 2400, '황금빛 {c}', 'gold'],
      40: ['title', 'trk_gold_t', '골든 완주', 6000, '🏅'] } }
  ];
  function themeOf(season) { var y = parseInt(String(season || '').slice(0, 4), 10) || 0; return THEMES[((y % 4) + 4) % 4]; }
  function themeById(id) { return THEMES.filter(function (t) { return t.id === id; })[0]; }

  // ── helpers ──────────────────────────────────────────────
  function key(d) { return Y.careerKey ? Y.careerKey(d, 'track') : 'yagobi.track.' + (d.career || d.club || ''); }
  function load(d) { var s = Y.loadJson(key(d), null); if (!s || typeof s !== 'object') s = {}; s.hist = s.hist || []; s.log = s.log || []; return s; }
  function save(d, s) { Y.saveJson(key(d), s); }
  function perMatch() { var v = 0; try { v = Y.shop && Y.shop.perMatch ? Y.shop.perMatch() : 0; } catch (e) { } return Math.max(300, v || 0); }
  function coinsAt(l) { return Math.max(30, Math.round(perMatch() * COIN_LV[l] / 10) * 10); }
  function mKey(r) { return r ? [r.date, r.opp, r.gf, r.ga].join('|') : ''; }
  function dayN(s) { var m = String(s || '').match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : null; }
  function weekOf(gd) { var n = dayN(gd); return n == null ? null : Math.floor((n + 3) / 7); }   // Monday-based week number
  function weekRange(w) { var a = w * 7 - 3; return [a, a + 6]; }
  function fmtDay(n) { var t = new Date(n * 864e5); return (t.getUTCMonth() + 1) + '.' + t.getUTCDate(); }
  function st(d) { return d.status || {}; }
  function games(d) { var t = st(d), z = +t.size || 20; return t.remaining != null && (+t.played || 0) + (+t.remaining || 0) > 0 ? (+t.played || 0) + (+t.remaining || 0) : Math.max(10, (z - 1) * 2); }
  function codex(d) { return +((d.achievements || {}).codexEarned) || 0; }
  function u21apps(d) { return (d.squad || []).reduce(function (a, p) { return a + (p && p.age && p.age <= 21 ? +p.apps || 0 : 0); }, 0); }
  function boardN(d) { try { var b = Y.scStore(d).board || {}; return Object.keys(b).filter(function (k) { var x = b[k]; return x && x.st && x.st !== 'drop'; }).length; } catch (e) { return 0; } }
  function mood(d) { return +((d.fans || {}).mood) || 0; }
  function levelOf(stars) { var l = 0, need = cost(1), left = stars; while (l < MAXL && left >= need) { left -= need; l++; need = cost(l + 1); } return { l: l, into: left, need: l >= MAXL ? 0 : need }; }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  // ── weekly missions ──────────────────────────────────────
  // m(d, w, ms) → { v, n } where ms = this week's matches, w.b = picture at the start of the week; 'need' = matches this week needed
  var MIS = [
    { id: 'win', ic: '🏆', t: '승리 1번', star: 70, need: 1, m: function (d, w, ms) { return { v: ms.filter(function (r) { return r.res === 'W'; }).length, n: 1 }; } },
    { id: 'win2', ic: '🔥', t: '이번 주 2승', star: 90, need: 2, m: function (d, w, ms) { return { v: ms.filter(function (r) { return r.res === 'W'; }).length, n: 2 }; } },
    { id: 'cs', ic: '🧤', t: '무실점 경기', star: 70, need: 1, m: function (d, w, ms) { return { v: ms.filter(function (r) { return +r.ga === 0; }).length, n: 1 }; } },
    { id: 'g3', ic: '🎯', t: '한 경기 3골 이상', star: 80, need: 1, m: function (d, w, ms) { return { v: Math.max(0, Math.max.apply(null, ms.map(function (r) { return +r.gf || 0; }).concat([0]))), n: 3 }; } },
    { id: 'goals', ic: '⚽', t: '이번 주 4골 이상', star: 70, need: 2, m: function (d, w, ms) { return { v: ms.reduce(function (a, r) { return a + (+r.gf || 0); }, 0), n: 4 }; } },
    { id: 'gd', ic: '➕', t: '주간 득실 +2 이상', star: 70, need: 1, m: function (d, w, ms) { return { v: ms.reduce(function (a, r) { return a + (+r.gf || 0) - (+r.ga || 0); }, 0), n: 2 }; } },
    { id: 'away', ic: '🚌', t: '원정에서 승점 따기', star: 70, need: 1, away: true, m: function (d, w, ms) { return { v: ms.filter(function (r) { return !r.home && r.res !== 'L'; }).length, n: 1 }; } },
    { id: 'unb', ic: '🛡️', t: '이번 주 무패 (경기를 다 마치고)', star: 60, need: 1, end: true, m: function (d, w, ms) { var lost = ms.some(function (r) { return r.res === 'L'; }); return { v: lost ? 0 : ms.length, n: Math.max(1, w.planned || 1), fail: lost }; } },
    { id: 'u21', ic: '🌱', t: 'U21 선수 출전 2번', star: 60, need: 1, m: function (d, w) { return { v: Math.max(0, u21apps(d) - (w.b.u21 || 0)), n: 2 }; } },
    { id: 'ach', ic: '🏅', t: '업적 1개 따기', star: 70, need: 0, m: function (d, w) { return { v: Math.max(0, codex(d) - (w.b.codex || 0)), n: 1 }; } },
    { id: 'mood', ic: '📣', t: '팬 분위기 +4 올리기', star: 60, need: 0, ok: function (d) { return !!d.fans && mood(d) <= 92; }, m: function (d, w) { return { v: Math.max(0, mood(d) - (w.b.mood || 0)), n: 4 }; } },
    { id: 'scout', ic: '🔭', t: '스카우트 보드에 선수 2명 올리기', star: 60, need: 0, ok: function (d) { return !!Y.scStore; }, m: function (d, w) { return { v: Math.max(0, boardN(d) - (w.b.board || 0)), n: 2 }; } }
  ];
  function misDef(id) { return MIS.filter(function (x) { return x.id === id; })[0]; }
  function weekMatches(d, s, w) { var R = weekRange(w.k); return (s.wm || []).filter(function (r) { var n = dayN(r.date); return n != null && n >= R[0] && n <= R[1]; }); }
  function planned(d, w) { var R = weekRange(w.k), gd = dayN(d.gameDate); return (d.next || []).filter(function (f) { var n = dayN(f.date); return n != null && n >= R[0] && n <= R[1] && (gd == null || n >= gd); }).length; }
  function pickMissions(d, w, avoid) {
    var played = w.played0 || 0, can = played + planned(d, w), away = (d.next || []).some(function (f) { var R = weekRange(w.k), n = dayN(f.date); return n >= R[0] && n <= R[1] && !f.home; });
    var pool = MIS.filter(function (m) { return (!m.ok || m.ok(d)) && m.need <= can && (!m.away || away) && (avoid || []).indexOf(m.id) < 0; });
    var seed = hashStr(String(d.career || d.club || '') + ':' + w.k + ':' + (avoid ? avoid.join(',') : '')), out = [];
    // prefer one match mission, one 'your club' mission, then anything
    pool.sort(function (a, b) { return (hashStr(seed + a.id) % 997) - (hashStr(seed + b.id) % 997); });
    var hasMatch = pool.filter(function (m) { return m.need > 0; }), other = pool.filter(function (m) { return m.need === 0 || m.id === 'u21'; });
    if (hasMatch[0]) out.push(hasMatch[0]); if (other[0] && out.indexOf(other[0]) < 0) out.push(other[0]);
    pool.forEach(function (m) { if (out.length < 3 && out.indexOf(m) < 0) out.push(m); });
    return out.slice(0, 3).map(function (m) { return { id: m.id }; });
  }
  function misProg(d, s, w, x) { var M = misDef(x.id); if (!M) return null; var g = M.m(d, w, weekMatches(d, s, w)) || { v: 0, n: 1 }; g.pct = Math.max(0, Math.min(1, g.v / Math.max(1, g.n))); g.done = !!x.done || (!M.end && g.v >= g.n); return g; }

  // ── the season loop ──────────────────────────────────────
  var S = { d: null, s: null };
  function earn(d, s, n, why, ic) {
    if (!(n > 0)) return; var c = s.cur, before = levelOf(c.stars).l; c.stars += n;
    s.log.unshift({ day: d.gameDate, n: n, why: why, ic: ic }); s.log = s.log.slice(0, 30);
    var after = levelOf(c.stars).l; for (var l = before + 1; l <= after; l++) reward(d, s, l);
  }
  function reward(d, s, l) {
    var c = s.cur, T = themeById(c.theme), got = c.got = c.got || {};
    if (got[l]) return; got[l] = {};
    if (COIN_LV[l]) { var y = coinsAt(l); s.owe = (s.owe || 0) + y; got[l].y = y; c.coins = (c.coins || 0) + y; }
    var it = T && T.items[l]; if (it) { var gave = false; try { addItems(); gave = Y.shop && Y.shop.give ? Y.shop.give(it[0], it[1]) : false; } catch (e) { } got[l].item = it[1]; got[l].dup = !gave; }
    (c.ups = c.ups || []).push(l);
    if (Y.toast) Y.toast('🎟', '시즌 트랙 Lv.' + l, (got[l].y ? '+' + num(got[l].y) + ' Y코인' : '') + (it ? (got[l].y ? ' · ' : '') + it[2] + ' 받음' : got[l].y ? '' : '레벨 업!'), 'track');
  }
  function snapB(d) { return { codex: codex(d), u21: u21apps(d), board: boardN(d), pos: +st(d).position || 0, mood: mood(d) }; }
  // The wallet sits in the coin shop's module: what it could not take yet stays owed and is tried again.
  function owed(d, s) {
    if (!(s.owe > 0)) return; if (!(Y.shop && Y.shop.grant)) { if (!owed.ld && Y.loadMod) { owed.ld = 1; Y.loadMod('fanchat', function () { }, function () { owed.ld = 0; }); } return; }
    var n = s.owe; s.owe = 0; if (Y.saveJson(key(d), s) === false || !(Y.shop.grant(n, '시즌 트랙') > 0)) { s.owe = n; Y.saveJson(key(d), s); }
  }
  var year = function (x) { return parseInt(x, 10) || 0; };
  function sync(d) {
    if (!d || !d.club || d.archive) return null;
    if (S.d && (S.d.career || S.d.club) !== (d.career || d.club)) S.s = null;
    var s = S.s || load(d); S.d = d; S.s = s;
    // season change → keep the old track in the history
    if (s.cur && d.season && s.cur.season !== d.season) { var o = s.cur, L = levelOf(o.stars); s.hist.unshift({ season: o.season, theme: o.theme, lv: L.l, stars: o.stars, y: o.coins || 0, club: o.club }); s.hist = s.hist.slice(0, 30); s.cur = null; s.wk = null;
      // an older save was loaded, or the newer one again: that season's own track comes back, so no level is paid twice
      s.past = (s.past || []).filter(function (x) { return x.season !== o.season; }); s.past.unshift(o); s.past = s.past.slice(0, 3);
      var p = s.past.filter(function (x) { return x.season === d.season && x.club === d.club; })[0]; if (p) { s.cur = p; s.past = s.past.filter(function (x) { return x !== p; }); s.hist = s.hist.filter(function (h) { return h.season !== p.season; }); s.seen = (d.recent || []).map(mKey); s.codex = Math.max(s.codex || 0, codex(d)); s.wm = []; } }
    if (!s.cur) {
      s.cur = { season: d.season, theme: themeOf(d.season).id, stars: 0, got: {}, club: d.club, from: d.gameDate, mid: (+st(d).played || 0) > 0 ? 1 : 0 };
      s.seen = (d.recent || []).map(mKey); s.codex = codex(d); s.wm = [];
      save(d, s);
    }
    // new matches since we last looked
    var fresh = (d.recent || []).filter(function (r) { return r && r.date && s.seen.indexOf(mKey(r)) < 0; }).reverse();
    fresh.forEach(function (r) {
      // rb-trk-v1 (idle QA 12-04, QPR 2-2 then 1-0 after a reload): the same fixture with a new score is a replay of a match that
      // was not saved. It takes the place of the first play's result and earns no second set of stars.
      var base = r.date + '|' + r.opp, ix = -1; s.seen.forEach(function (k, i) { if (ix < 0 && String(k).split('|').slice(0, 2).join('|') === base) ix = i; });
      if (ix >= 0) { s.seen[ix] = mKey(r); (s.wm || []).forEach(function (w) { if (w && w.date === r.date && w.opp === r.opp) { w.res = r.res; w.gf = r.gf; w.ga = r.ga; } }); return; }
      s.seen.unshift(mKey(r)); s.wm.unshift({ date: r.date, res: r.res, gf: r.gf, ga: r.ga, home: r.home, opp: r.opp });
      var n = STAR.match + (r.res === 'W' ? STAR.win : r.res === 'D' ? STAR.draw : 0);
      earn(d, s, n, (r.res === 'W' ? '승리' : r.res === 'D' ? '무승부' : '패배') + ' · ' + (r.home ? '' : '@') + (r.opp || '') + ' ' + r.gf + '-' + r.ga, r.res === 'W' ? '✅' : r.res === 'D' ? '➖' : '⚽');
    });
    s.seen = s.seen.slice(0, 40); s.wm = (s.wm || []).slice(0, 20);
    // achievements
    var cx = codex(d); if (cx > (s.codex || 0)) { earn(d, s, (cx - s.codex) * STAR.ach, '업적 ' + (cx - s.codex) + '개', '🏅'); } s.codex = Math.max(s.codex || 0, cx);
    // the week
    var wk = weekOf(d.gameDate);
    if (wk != null && (!s.wk || s.wk.k !== wk)) {
      if (s.wk) { s.wk.list.forEach(function (x) { var M = misDef(x.id); if (!x.done && M && M.end) { var g = misProg(d, s, s.wk, x); if (g && !g.fail && g.v >= 1 && g.v >= g.n) { x.done = 1; earn(d, s, M.star, '주간 미션 · ' + M.t, M.ic); } } }); }
      var w = { k: wk, b: snapB(d), rr: 0 }; w.played0 = weekMatches(d, s, w).length; w.planned = w.played0 + planned(d, w); w.list = pickMissions(d, w); s.wk = w; s.wkDone = (s.wkDone || 0);
    }
    if (s.wk) s.wk.list.forEach(function (x) { if (x.done) return; var M = misDef(x.id), g = misProg(d, s, s.wk, x); if (M && g && !M.end && g.v >= g.n) { x.done = 1; x.at = d.gameDate; s.wkDone = (s.wkDone || 0) + 1; earn(d, s, M.star, '주간 미션 · ' + M.t, M.ic); } });
    owed(d, s);
    if (fresh.length || !s._t || Date.now() - s._t > 60000) { s._t = Date.now(); save(d, s); }
    return s;
  }
  function tick(d) {
    var s = sync(d); if (!s) return;
    addItems(); ensureView(); if (Y.state && Y.state.view === 'track') paint(); briefReg(); findReg();
  }

  // ── shop items (the season themes) ───────────────────────
  var itemsAdded = false;
  function addItems() {
    if (itemsAdded) return; if (!Y.shop || !Y.shop.addReq) { if (!addItems.asked && Y.loadMod) { addItems.asked = 1; Y.loadMod('fanchat', function () { addItems(); }); } return; }
    itemsAdded = true;
    var by = {}; THEMES.forEach(function (T) { Object.keys(T.items).forEach(function (l) { var x = T.items[l]; (by[x[0]] = by[x[0]] || []).push([x[1], x[2], x[3], x[4], 'trk:' + T.id, x[5]]); }); });
    Object.keys(by).forEach(function (c) { Y.shop.addReq(c, by[c]); });
  }
  // a theme item can be bought once a season with that theme has ended in this career
  function sellable(r) { var id = String(r).slice(4), s = S.s; return !!(s && s.hist.some(function (h) { return h.theme === id; })); }
  function reqTxt(r) { var T = themeById(String(r).slice(4)); return '시즌 트랙 “' + (T ? T.name : '') + '” 시즌이 끝난 뒤'; }

  // ── screen ───────────────────────────────────────────────
  function ensureView() {
    var H = Y.hubs; if (H && H.ach && !H.ach.some(function (x) { return x[0] === 'track'; })) { H.ach.push(['track', '🎟 시즌 트랙']); try { Y.hubSync(); } catch (e) { } }
    if (!document.getElementById('view-track')) { var a = document.getElementById('view-pledge') || document.getElementById('view-ach'); if (!a) return; var v = document.createElement('section'); v.className = 'view'; v.id = 'view-track'; a.parentNode.insertBefore(v, a.nextSibling); new MutationObserver(function () { if (v.classList.contains('on')) paint(); }).observe(v, { attributes: true, attributeFilter: ['class'] }); }
    css();
  }
  function itemIcon(it) { if (!it) return ''; if (it[0] === 'emote') return String(it[4][0]).split(' ')[0]; if (it[0] === 'flag') return '🚩'; return it[4]; }
  function catName(c) { return { emote: '응원 이모티콘', mascot: '마스코트', flag: '응원 걸개', title: '감독 칭호' }[c] || c; }
  function rail(d, s) {
    var c = s.cur, T = themeById(c.theme), L = levelOf(c.stars), got = c.got || {}, cells = '';
    for (var l = 1; l <= MAXL; l++) {
      var it = T.items[l], y = COIN_LV[l], done = l <= L.l, now = l === L.l + 1, cls = 'tk-n' + (done ? ' done' : '') + (now ? ' now' : '') + (it ? ' item' : y ? ' coin' : '') + (l % 10 === 0 ? ' ten' : '');
      var tip = 'Lv.' + l + (it ? ' · ' + it[2] + ' (' + catName(it[0]) + ')' : '') + (y ? ' · ' + num(done && got[l] && got[l].y ? got[l].y : coinsAt(l)) + ' Y코인' : '') + (done ? ' · 받음' : ' · ⭐ ' + num(cumTo(l)) + '개에서');
      cells += '<div class="' + cls + '" title="' + esc(tip) + '"><small>' + l + '</small>' + (it ? '<i>' + itemIcon(it) + '</i>' : y ? '<i class="ycn"></i>' : '<u></u>') + (y && it ? '<b class="tk-y">+Y</b>' : '') + (done && (it || y) ? '<em>✓</em>' : '') + '</div>';
    }
    return cells;
  }
  function cumTo(l) { var t = 0; for (var i = 1; i <= l; i++) t += cost(i); return t; }
  function hero(d, s) {
    var c = s.cur, T = themeById(c.theme), L = levelOf(c.stars), g = games(d), pl = +st(d).played || 0, frac = Math.min(1, pl / g);
    var proj = frac > 0.08 && !c.mid ? c.stars / frac : null, projL = proj != null ? levelOf(proj).l : null;
    var next = null; for (var l = L.l + 1; l <= MAXL; l++) if (T.items[l] || COIN_LV[l]) { next = l; break; }
    var nextTxt = next ? 'Lv.' + next + ' ' + (T.items[next] ? T.items[next][2] : '') + (COIN_LV[next] ? (T.items[next] ? ' + ' : '') + num(coinsAt(next)) + ' Y' : '') + ' · ⭐ ' + num(cumTo(next) - c.stars) + ' 남음' : '전부 받았어요';
    return '<div class="card tk-hero" style="--tk:' + T.col + '"><div class="tk-th"><i>' + T.ic + '</i><div><small>' + esc(c.season || '') + ' 시즌 트랙</small><b>' + esc(T.name) + '</b></div></div>'
      + '<div class="tk-lv"><small>레벨</small><b>' + L.l + '<span>/ ' + MAXL + '</span></b></div>'
      + '<div class="tk-pg"><div class="tk-pgh"><span>⭐ <b>' + num(c.stars) + '</b> / ' + num(cumTo(MAXL)) + '</span><span>' + (L.l >= MAXL ? '완주!' : 'Lv.' + (L.l + 1) + '까지 ⭐ ' + num(L.need - L.into)) + '</span></div><div class="tk-bar"><i style="width:' + (L.l >= MAXL ? 100 : Math.round(L.into * 100 / L.need)) + '%"></i></div><small>다음 보상 · ' + esc(nextTxt) + '</small></div>'
      + '<div class="tk-st"><div><small>이번 시즌 받은 코인</small><b><i class="ycn"></i>' + num(c.coins || 0) + '</b></div><div><small>' + (proj != null ? '이 페이스면 시즌 끝에' : '시즌 진행') + '</small><b>' + (proj != null ? 'Lv.' + projL + (projL >= MAXL ? ' 🎉' : '') : Math.round(frac * 100) + '%') + '</b></div><div><small>이번 주 미션</small><b>' + (s.wk ? s.wk.list.filter(function (x) { return x.done; }).length : 0) + ' / 3</b></div></div></div>';
  }
  function missions(d, s) {
    var w = s.wk; if (!w) return '';
    var R = weekRange(w.k), rows = w.list.map(function (x, i) {
      var M = misDef(x.id), g = misProg(d, s, w, x) || {}; if (!M) return '';
      var state = x.done ? 'ok' : g.fail ? 'fail' : '';
      return '<div class="tk-m ' + state + '"><i class="tk-mi">' + M.ic + '</i><div class="tk-mm"><b>' + esc(M.t) + '</b><div class="tk-bar sm"><i style="width:' + Math.round((x.done ? 1 : g.pct || 0) * 100) + '%"></i></div><small>' + (x.done ? '완료' : g.fail ? '이번 주는 놓쳤어요' : num(Math.min(g.v, g.n)) + ' / ' + num(g.n) + (M.end ? ' · 주가 끝나면 판정' : '')) + '</small></div><em>⭐ ' + M.star + '</em>'
        + (!x.done && !w.rr ? '<button type="button" class="tk-rr" data-tkrr="' + i + '" title="이 미션을 다른 걸로 바꾸기 (한 주에 한 번)">↻</button>' : '') + '</div>';
    }).join('');
    var pl = w.planned || 0;
    return '<div class="card tk-card"><h3>📅 이번 주 미션<small>' + fmtDay(R[0]) + ' ~ ' + fmtDay(R[1]) + ' · 이번 주 경기 ' + pl + '번' + (w.rr ? ' · 바꾸기 씀' : ' · ↻ 한 번 바꿀 수 있어요') + '</small></h3>' + rows + '</div>';
  }
  function how() {
    return '<div class="card tk-card"><h3>⭐ 별 모으는 법</h3><div class="tk-how"><div><b>+' + STAR.match + '</b><small>경기마다</small></div><div><b>+' + STAR.win + '</b><small>이기면 더</small></div><div><b>+' + STAR.draw + '</b><small>비기면 더</small></div><div><b>60~90</b><small>주간 미션</small></div><div><b>+' + STAR.ach + '</b><small>업적 하나</small></div></div>'
      + '<small class="tk-note">보통 시즌의 85~90% 지점에서 Lv.40을 찍어요. 코인 보상은 클럽 경기당 수입에 맞춰져서, 시즌 전체로 경기 1.5번 수입쯤이에요. 이번 시즌에 못 받은 테마 아이템은 그 시즌이 끝난 뒤 상점에서 살 수 있어요.</small></div>';
  }
  function logCard(s) {
    var L = s.log.slice(0, 9);
    return '<div class="card tk-card"><h3>🧾 최근 받은 별</h3>' + (L.length ? L.map(function (x) { return '<div class="tk-lg"><i>' + x.ic + '</i><span>' + esc(x.why) + '</span><small>' + esc(String(x.day || '').slice(5).replace('-', '.')) + '</small><b>+' + x.n + '</b></div>'; }).join('') : '<p class="tk-empty">다음 경기가 끝나면 첫 별이 들어와요.</p>') + '</div>';
  }
  function themeCard(d, s) {
    var c = s.cur, T = themeById(c.theme), got = c.got || {};
    var lv = Object.keys(T.items).map(Number).sort(function (a, b) { return a - b; });
    return '<div class="card tk-card"><h3>' + T.ic + ' 이번 시즌 테마 아이템<small>트랙에서만 받아요 · 시즌이 끝나면 상점에서 1.5배 가격</small></h3><div class="tk-its">' + lv.map(function (l) {
      var it = T.items[l], have = false; try { have = Y.shop && Y.shop.owns ? Y.shop.owns(it[0], it[1]) : false; } catch (e) { }
      var prev = it[0] === 'emote' ? it[4].join(' ') : it[0] === 'flag' ? String(it[4]).replace(/\{c\}/g, d.club || '우리 팀') : it[4] + ' ' + it[2];
      return '<div class="tk-it' + (have ? ' own' : '') + '"><i>' + itemIcon(it) + '</i><div><b>' + esc(it[2]) + '</b><small>' + catName(it[0]) + ' · Lv.' + l + '</small><small class="tk-pv">' + esc(prev) + '</small></div><em>' + (have ? '보유' : 'Lv.' + l) + '</em></div>';
    }).join('') + '</div></div>';
  }
  function histCard(s) {
    var H = s.hist;
    return '<div class="card tk-card"><h3>🗂 지난 시즌 트랙</h3>' + (H.length ? H.slice(0, 6).map(function (h) { var T = themeById(h.theme) || THEMES[0]; return '<div class="tk-hr"><i>' + T.ic + '</i><div><b>' + esc(h.season || '') + '</b> <small>' + esc(T.name) + ' · ' + esc(h.club || '') + '</small></div><em>Lv.' + h.lv + (h.lv >= MAXL ? ' 🎉' : '') + '</em><small>+' + num(h.y || 0) + ' Y</small></div>'; }).join('') : '<p class="tk-empty">시즌이 끝나면 여기에 기록이 쌓여요.</p>') + '</div>';
  }
  function paint() {
    var v = document.getElementById('view-track'), d = S.d, s = S.s; if (!v || !d || !s || !s.cur) return;
    var h = hero(d, s) + '<div class="card tk-card tk-railc"><h3>🎟 트랙<small>🪙 Y코인 · 아이콘 = 테마 아이템 · ✓ 받음</small>' + (s.cur.mid ? '<span class="tk-mid">시즌 중간에 시작해서 이번 시즌은 지금부터 모아요</span>' : '') + '</h3><div class="tk-rail">' + rail(d, s) + '</div></div>'
      + '<div class="tk-cols"><div class="tk-side">' + missions(d, s) + themeCard(d, s) + '</div><div class="tk-side">' + logCard(s) + how() + histCard(s) + '</div></div>';
    if (v._h !== h) { v.innerHTML = h; v._h = h; }
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t || !S.d || !S.s) return; var b = t.closest('[data-tkrr]'); if (!b) return;
    var w = S.s.wk, i = +b.getAttribute('data-tkrr'); if (!w || w.rr || !w.list[i] || w.list[i].done) return;
    var nx = pickMissions(S.d, w, w.list.map(function (x) { return x.id; }))[0]; if (!nx) { if (Y.toast) Y.toast('↻', '바꿀 미션이 없어요', '이번 주 경기 일정으로 할 수 있는 미션을 다 골랐어요', false); return; }
    w.list[i] = nx; w.rr = 1; save(S.d, S.s); paint();
  });

  // after-match brief: level-ups and missions done since the last match
  var bDone = false;
  function briefReg() {
    if (bDone || !Y.brief) return; bDone = true;
    Y.brief.add(function (d) {
      var s = sync(d), c = s && s.cur; if (!c) return []; var out = [], T = themeById(c.theme);
      if (c.ups && c.ups.length) { var top = Math.max.apply(null, c.ups), its = c.ups.filter(function (l) { return T.items[l]; }).map(function (l) { return T.items[l][2]; }), y = c.ups.reduce(function (a, l) { return a + ((c.got[l] || {}).y || 0); }, 0);
        out.push({ pr: its.length ? 84 : 70, ic: '🎟', h: '시즌 트랙 <em class="gold">Lv.' + top + '</em>', s: [its.join(' · '), y ? '+' + num(y) + ' Y코인' : ''].filter(Boolean).join(' · ') || '레벨 업', go: 'track' }); c.ups = []; }
      var w = s.wk; if (w) { var dn = w.list.filter(function (x) { return x.done && !x.told; }); if (dn.length) { dn.forEach(function (x) { x.told = 1; }); out.push({ pr: 62, ic: '📅', h: '주간 미션 <em class="ok">' + dn.length + '개 완료</em>', s: dn.map(function (x) { var M = misDef(x.id); return M ? M.t : ''; }).join(' · '), go: 'track' }); } }
      save(d, s); return out;
    });
  }
  // Ctrl+K
  var fDone = false;
  function findReg() {
    if (fDone || !Y.find) return; fDone = true;
    Y.find.add(function (d) { var s = S.s, c = s && s.cur; if (!c) return []; var L = levelOf(c.stars); return [
      { g: '바로 하기', icon: '🎟', t: '시즌 트랙 · Lv.' + L.l, s: '⭐ ' + num(c.stars) + ' · 다음 레벨까지 ' + num(L.need - L.into), k: '시즌 트랙 패스 레벨 별 보상 track', go: function () { Y.navGo('track'); } },
      { g: '바로 하기', icon: '📅', t: '이번 주 미션', s: s.wk ? s.wk.list.map(function (x) { var M = misDef(x.id); return (x.done ? '✓ ' : '') + (M ? M.t : ''); }).join(' · ') : '', k: '주간 미션 이번주 weekly mission', go: function () { Y.navGo('track'); } }]; });
  }

  function css() {
    if (document.getElementById('tk-css')) return;
    var c = document.createElement('style'); c.id = 'tk-css';
    c.textContent = '#view-track{display:none;flex-direction:column;gap:16px}#view-track.on{display:flex}'
      + '.tk-hero{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto;gap:22px;align-items:center;border-top:3px solid var(--tk);background:linear-gradient(100deg,color-mix(in srgb,var(--tk) 14%,var(--panel)),var(--panel) 55%)}'
      + '.tk-th{display:flex;align-items:center;gap:12px}.tk-th>i{font-style:normal;font-size:38px}.tk-th small{display:block;color:var(--muted);font-size:12px}.tk-th b{font-size:20px;font-weight:900}'
      + '.tk-lv{text-align:center;padding:0 18px;border-left:1px solid var(--line);border-right:1px solid var(--line)}.tk-lv small{display:block;color:var(--muted);font-size:12px}.tk-lv b{font-size:34px;font-weight:900;color:var(--tk)}.tk-lv b span{font-size:14px;color:var(--faint);margin-left:4px}'
      + '.tk-pg{min-width:0}.tk-pgh{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:var(--muted)}.tk-pgh b{color:var(--ink);font-size:15px}.tk-pg>small{color:var(--muted);font-size:13px}'
      + '.tk-bar{height:10px;border-radius:6px;background:var(--soft);margin:7px 0 6px;overflow:hidden}.tk-bar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,var(--tk,var(--acc)),var(--uic3_17_1, #f2c14e))}.tk-bar.sm{height:7px;margin:6px 0 4px}'
      + '.tk-st{display:flex;gap:8px}.tk-st div{background:var(--soft);border-radius:9px;padding:8px 12px;min-width:110px}.tk-st small{display:block;color:var(--muted);font-size:12px}.tk-st b{display:flex;align-items:center;gap:5px;font-size:17px}'
      + '.tk-railc h3{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.tk-railc h3 small{font-weight:500}.tk-mid{margin-left:auto;font-size:12px;color:var(--warn);font-weight:600}'
      + '.tk-rail{display:grid;grid-template-columns:repeat(20,minmax(0,1fr));gap:5px;margin-top:10px}'
      + '.tk-n{position:relative;height:56px;border-radius:8px;background:var(--soft);border:1px solid var(--line);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}'
      + '.tk-n small{position:absolute;top:3px;left:5px;font-size:10px;color:var(--faint);font-weight:700}.tk-n i{font-style:normal;font-size:20px}.tk-n u{width:6px;height:6px;border-radius:50%;background:var(--line)}'
      + '.tk-n.coin i.ycn{transform:scale(1.15)}.tk-n.item{background:color-mix(in srgb,var(--tk,var(--uin25, #888)) 10%,var(--soft));border-color:color-mix(in srgb,var(--tk,var(--uin25, #888)) 45%,var(--line))}.tk-n.ten small{color:var(--ink)}'
      + '.tk-n.done{background:color-mix(in srgb,var(--ok) 12%,var(--soft));border-color:color-mix(in srgb,var(--ok) 40%,var(--line))}.tk-n.done u{background:var(--ok)}'
      + '.tk-n.now{outline:2px solid var(--uic3_17_1, #f2c14e);outline-offset:1px}.tk-n em{position:absolute;right:4px;bottom:2px;font-style:normal;font-size:11px;color:var(--ok);font-weight:900}.tk-y{position:absolute;right:4px;top:3px;font-size:9.5px;color:var(--uic3_17_1, #f2c14e)}'
      + '.tk-cols{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(320px,1fr);gap:16px;align-items:start}.tk-side{display:flex;flex-direction:column;gap:16px}'
      + '.tk-card h3{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.tk-card h3 small{font-weight:500}'
      + '.tk-m{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:10px;background:var(--soft);border:1px solid var(--line);margin-top:8px;border-left:4px solid var(--acc)}.tk-m.ok{border-left-color:var(--uic3_17_1, #f2c14e)}.tk-m.fail{border-left-color:var(--bad);opacity:.7}'
      + '.tk-mi{font-style:normal;font-size:24px;width:32px;text-align:center}.tk-mm{flex:1;min-width:0}.tk-mm b{font-size:15px}.tk-mm small{color:var(--muted);font-size:12px}.tk-m.ok .tk-bar i{background:var(--uic3_17_1, #f2c14e)}'
      + '.tk-m>em{font-style:normal;font-weight:800;color:var(--uic3_17_1, #f2c14e);white-space:nowrap}.tk-rr{border:1px solid var(--line);background:var(--panel);color:var(--muted);border-radius:7px;width:30px;height:30px;font-size:15px}.tk-rr:hover{color:var(--ink);border-color:var(--acc)}'
      + '.tk-how{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:8px 0}.tk-how div{background:var(--soft);border-radius:8px;padding:8px 4px;text-align:center}.tk-how b{display:block;font-size:15px;color:var(--uic3_17_1, #f2c14e)}.tk-how small{color:var(--muted);font-size:12px}.tk-note{color:var(--faint);font-size:12px;line-height:1.5}'
      + '.tk-lg{display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--hair)}.tk-lg:last-child{border:0}.tk-lg i{font-style:normal;width:22px;text-align:center}.tk-lg span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tk-lg small{color:var(--faint)}.tk-lg b{color:var(--uic3_17_1, #f2c14e);min-width:40px;text-align:right}'
      + '.tk-its{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}.tk-it{display:flex;align-items:center;gap:10px;padding:10px;border-radius:10px;background:var(--soft);border:1px solid var(--line)}.tk-it>i{font-style:normal;font-size:26px;width:34px;text-align:center}.tk-it>div{flex:1;min-width:0}.tk-it b{display:block}.tk-it small{display:block;color:var(--muted);font-size:12px}.tk-it .tk-pv{color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tk-it em{font-style:normal;font-size:12px;font-weight:800;color:var(--muted)}.tk-it.own{border-color:var(--uic3_17_1, #f2c14e)}.tk-it.own em{color:var(--uic3_17_1, #f2c14e)}'
      + '.tk-hr{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--hair)}.tk-hr:last-child{border:0}.tk-hr>i{font-style:normal;font-size:20px}.tk-hr>div{flex:1;min-width:0}.tk-hr small{color:var(--muted)}.tk-hr em{font-style:normal;font-weight:800}'
      + '.tk-empty{color:var(--muted);text-align:center;padding:14px 6px;margin:0}'
      + '@media (max-width:1280px){.tk-hero{grid-template-columns:auto auto minmax(0,1fr)}.tk-st{grid-column:1/-1}.tk-rail{grid-template-columns:repeat(10,minmax(0,1fr))}}@media (max-width:1100px){.tk-cols{grid-template-columns:1fr}}';
    document.head.appendChild(c);
  }

  // rows for 업적 › 🎯 목표 (merge K): this week's missions. Stars are still paid by the season loop here.
  function goals(d) {
    var s = S.s, w = s && s.wk, out = []; if (!w || !d) return out;
    w.list.forEach(function (x) { var M = misDef(x.id); if (!M) return; var g = null; try { g = misProg(d, s, w, x); } catch (e) { g = null; } g = g || { v: 0, n: 1, pct: 0 };
      out.push({ src: 'track', name: M.t, sub: '시즌 트랙 이번 주 미션', pct: x.done ? 1 : g.pct, txt: (x.done ? '완료' : Math.min(g.v, g.n) + '/' + g.n), rw: '⭐ ' + M.star, scope: 'week', st: x.done ? 'ok' : '', act: !x.done && !w.rr ? null : null }); });
    return out;
  }
  Y.track = { sellable: sellable, reqTxt: reqTxt, state: function () { return S.s; }, themes: THEMES, goals: goals };
  Y.mods.track = { tick: tick, paint: paint };
})();
