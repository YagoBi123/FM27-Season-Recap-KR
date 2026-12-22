/* Yagobi — v5.22 경기 몰입 (jacob 2026-12-03 "조타조아", 시안 v3)
   📜 매치데이 프로그램 : 경기 날 (킥오프 전) 한 장. 두 팀 순위·폼·경기당 숫자, 오늘 걸린 것, 맞대결, 걸린 기록, 해설진 예측. Space/Esc로 닫기.
   🎯 걸린 기록 라이브 : 경기마다 오늘 깰 수 있는 기록 3개를 고르고, 경기 중 스코어보드 아래 칩 + 깨지는 순간 비서 자막 한 줄.
   ⏱ 클러치 타임      : 80분 이후 1점 차 이하 + 리그 순위가 걸렸으면 스코어보드 테두리가 바뀌고 "이대로 / 넣으면 / 먹히면" 순위 한 줄.
   📢 관중 분위기 미터 : 스코어·시간·최근 골로 5단계 (조용 → 폭발). 팬 채팅 속도가 따라와요 (YG.mday.crowd()).
   Frames: nothing runs on its own. Everything is worked out when the scoreboard is drawn (it already is, every data tick),
   from numbers 야고비 already has (table, status, records, squad, the live match). No loops in CSS: a level change fades once.
   Only what FM shows on screen; no hidden attributes. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mday) return;
  var esc = Y.esc, OV = /[?&]overlay=1/.test(location.search);
  var M = Y.mday = {}; Y.mods = Y.mods || {}; Y.mods.matchday = M;
  function dat() { return Y.state && Y.state.data; }
  function num(v, d) { var p = Math.pow(10, d || 0); return (Math.round((+v || 0) * p) / p).toLocaleString('ko-KR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function clean(n) { try { return Y.cleanName ? Y.cleanName(n) : String(n || ''); } catch (e) { return String(n || ''); } }
  function last(n) { n = clean(n).trim(); var p = n.split(/\s+/); return p.length > 1 ? p[p.length - 1] : n; }
  function same(a, b) { a = String(a || '').trim(); b = String(b || '').trim(); return !!a && !!b && (a === b || a.indexOf(b) === 0 || b.indexOf(a) === 0); }
  function row(d, team) { return (d.table || []).filter(function (r) { return same(r.team, team); })[0] || null; }
  function me(d) { return (d.table || []).filter(function (r) { return r.mine; })[0] || null; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { try { if (window.YG && YG.saveJson) YG.saveJson(k, JSON.parse(v)); } catch (e2) { } } }   /* pr122-k: storage recovery */
  function isLeague(d, comp, g) { if (g && g.league != null) return !!g.league; var c = String(comp || ''), dv = String(d.division || ''); return !!c && (c === dv || same(c, dv) || /리그$|league$/i.test(c) && !/컵|cup|챔피언스|유로파|컨퍼런스|trophy|트로피/i.test(c)); }

  // ── where we would stand: our points + add, everybody else as the table has them now ──
  function posIf(d, addPts, addGd, addGf) {
    var T = d.table || [], my = me(d); if (!my || T.length < 4) return 0;
    var mp = (my.points || 0) + addPts, mg = (my.gd != null ? my.gd : (my.gf || 0) - (my.ga || 0)) + addGd, mf = (my.gf || 0) + addGf, p = 1;
    T.forEach(function (r) { if (r.mine) return; var g = r.gd != null ? r.gd : (r.gf || 0) - (r.ga || 0); if (r.points > mp || r.points === mp && (g > mg || g === mg && (r.gf || 0) > mf)) p++; });
    return p;
  }
  function zoneOf(d, p) { var T = d.table || [], r = T.filter(function (x) { return x.pos === p; })[0]; return r && r.zone ? String(r.zone) : ''; }
  var ZONE = { champion: '우승권', promotion: '자동 승격', promoted: '자동 승격', playoff: '플레이오프', playoffs: '플레이오프', europe: '유럽', ucl: 'UCL', uel: 'UEL', uecl: 'UECL', relegation: '강등권', relegated: '강등권' };
  function zoneName(z) { z = String(z || '').toLowerCase(); for (var k in ZONE) if (z.indexOf(k) >= 0) return ZONE[k]; return ''; }

  // ══ 🎯 오늘 걸린 기록: up to 3 that this match can actually reach ══
  // kinds: t (team, judged at the final whistle on the result) · p (a player, judged on his goals in this match)
  function records(d, g) {
    var st = d.status || {}, R = d.records || {}, out = [], lg = isLeague(d, g && g.comp, g);
    var wr = +st.winRun || 0, ur = +st.unbeatenRun || 0, lw = +R.longestWin || 0, lu = +R.longestUnbeaten || 0, cs = +R.cleanSheets || 0;
    if (wr >= 1 && wr + 1 > lw && wr + 1 >= 3) out.push({ k: 't', need: 'w', pr: 9, ic: '🔥', t: '시즌 최다 ' + (wr + 1) + '연승', s: '이기면 달성 · 지금까지 ' + lw + '연승' });
    else if (wr >= 2) out.push({ k: 't', need: 'w', pr: 6, ic: '🔥', t: (wr + 1) + '연승', s: '이기면 달성' });
    if (ur >= 3 && ur + 1 > lu) out.push({ k: 't', need: 'u', pr: 8, ic: '🛡️', t: '시즌 최장 ' + (ur + 1) + '경기 무패', s: '비겨도 달성 · 지금까지 ' + lu + '경기' });
    var csN = [5, 10, 15, 20, 25].filter(function (n) { return n === cs + 1; })[0]; if (csN) out.push({ k: 't', need: 'cs', pr: 5, ic: '🧤', t: '시즌 ' + csN + '번째 무실점', s: '무실점이면 달성' });
    if (lg) { var pts = +st.points || 0, pm = [40, 50, 60, 70, 80, 90, 100].filter(function (n) { return pts < n && pts + 3 >= n; })[0]; if (pm) out.push({ k: 't', need: pts + 1 >= pm ? 'u' : 'w', pr: 4, ic: '📈', t: '리그 승점 ' + pm, s: pts + 1 >= pm ? '비겨도 달성' : '이기면 달성' }); }
    var gf = +st.goalsFor || 0, gm = [25, 50, 75, 100].filter(function (n) { return gf < n && gf + 2 >= n; })[0]; if (gm && lg) out.push({ k: 'g', need: gm - gf, pr: 3, ic: '⚽', t: '리그 ' + gm + '골', s: (gm - gf) + '골 더 넣으면 달성' });
    // players: one goal short of a round season number (10/15/20/25/30), or the first goal for a regular starter
    (d.squad || []).forEach(function (p) {
      if (!p || p.injured) return; var gl = +p.goals || 0, n = [10, 15, 20, 25, 30, 40].filter(function (x) { return gl < x && gl + 2 >= x; })[0];
      if (n) out.push({ k: 'p', who: p.name, need: n - gl, base: gl, pr: n >= 20 ? 8 : 7, ic: '⚽', t: last(p.name) + ' 시즌 ' + n + '골', s: (n - gl) + '골이면 달성 · 지금 ' + gl + '골' });
      var as = +p.assists || 0, na = [5, 10, 15, 20].filter(function (x) { return as + 1 === x; })[0];
      if (na && !n) out.push({ k: 'pa', who: p.name, need: 1, base: as, pr: 4, ic: '🅰️', t: last(p.name) + ' 시즌 ' + na + '도움', s: '도움 하나면 달성' });
    });
    out.sort(function (a, b) { return b.pr - a.pr; });
    var seen = {}, pick = [];
    out.forEach(function (r) { var key = r.k === 'p' || r.k === 'pa' ? 'p|' + r.who : r.k + r.need; if (seen[key] || pick.length >= 3) return; if ((r.k === 'p' || r.k === 'pa') && pick.filter(function (x) { return x.k === 'p' || x.k === 'pa'; }).length >= 2) return; seen[key] = 1; pick.push(r); });
    return pick;
  }

  // ── the live match we are in ──
  function liveCtx(d, m) {
    var mh = m.mineHome != null ? !!m.mineHome : same(m.home, d.club), us = +(mh ? m.hs : m['as']) || 0, ts = +(mh ? m['as'] : m.hs) || 0, min = 0;
    try { min = Y.mcMinute ? Y.mcMinute(m) || 0 : parseInt(m.time, 10) || 0; } catch (e) { }
    return { mh: mh, us: us, ts: ts, min: min, id: [m.date, m.home, m.away].join('|'), men: (mh ? m.hMen : m.aMen) || [] };
  }
  function menOf(L, who) { var w = clean(who), l = last(who); return L.men.filter(function (p) { var n = clean(p.name); return n === w || last(n) === l && l.length > 2; })[0]; }
  // per match: the chosen records (fixed at kick-off), crowd history, said captions
  var ST = {};
  function mst(d, m, L) {
    var S = ST[L.id]; if (S) return S;
    // md-cid-v1 (버밍엄 FMTU 링컨 원정 10/31: 85' '시즌 최다 4연승' after four draws): the record list was kept per date|home|away only, so an
    // older career with the same fixture (옛 버밍엄 세이브) handed over its own list. Now per career.
    var key = (Y.careerKey ? Y.careerKey(d, 'md') + '.' : 'yagobi.md.') + L.id, sv = null; try { sv = JSON.parse(lsGet(key) || 'null'); } catch (e) { }
    var g = { comp: m.comp, league: (d.next && d.next[0] && same(d.next[0].opp, L.mh ? m.away : m.home)) ? d.next[0].league : undefined };
    S = ST[L.id] = sv && sv.recs ? sv : { recs: records(d, g), said: {}, cr: [], key: key };
    S.key = key; S.said = S.said || {}; S.cr = S.cr || [];
    return S;
  }
  function mSave(S) { lsSet(S.key, JSON.stringify({ recs: S.recs, said: S.said, cr: S.cr.slice(-60), lv: S.lv })); }
  // a record's state right now: 'ok' reached, 'on' on course (team ones until the whistle), 'no' gone, '' still open
  function recState(r, L, over) {
    if (r.k === 't') { var res = L.us > L.ts ? 'w' : L.us === L.ts ? 'd' : 'l', ok = r.need === 'w' ? res === 'w' : r.need === 'u' ? res !== 'l' : L.ts === 0; return ok ? (over ? 'ok' : 'on') : over ? 'no' : ''; }
    if (r.k === 'g') return L.us >= r.need ? 'ok' : '';
    var p = menOf(L, r.who); if (!p) return '';
    var got = r.k === 'p' ? +p.goals || 0 : +p.assists || 0; return got >= r.need ? 'ok' : '';
  }

  // ══ 📢 관중 분위기: 1 조용 · 2 웅성 · 3 응원 · 4 열광 · 5 폭발 ══
  var CR = [null, ['😶', '조용'], ['🗣️', '웅성'], ['👏', '응원'], ['🔥', '열광'], ['💥', '폭발']];
  var CRF = [1, 0.6, 0.8, 1, 1.3, 1.8];
  function crowdLv(S, L) {
    var now = Date.now(), d0 = L.us - L.ts;
    if (S.pu == null) { S.pu = L.us; S.pt = L.ts; }
    if (L.us > S.pu) S.gAt = now, S.gK = d0 === 0 ? 'eq' : d0 === 1 ? 'lead' : 'goal';
    if (L.ts > S.pt) S.cAt = now;
    S.pu = L.us; S.pt = L.ts;
    var lv = 2 + (d0 > 0 ? 1 : 0) + (d0 >= 2 ? 1 : 0) - (d0 <= -2 ? 1 : 0);
    if (L.min >= 75 && Math.abs(d0) <= 1) lv++;
    if (S.cAt && now - S.cAt < 120000) lv = Math.min(lv, 1);
    if (S.gAt && now - S.gAt < 150000) lv = S.gK === 'goal' ? Math.max(lv, 4) : 5;
    lv = Math.max(1, Math.min(5, lv));
    if (S.lv !== lv) { S.lv = lv; S.lvAt = now; S.cr.push([L.min, lv]); mSave(S); }
    return lv;
  }
  M.crowd = function () { try { var d = dat(), m = d && d.liveMatch && d.liveMatch.match; if (!m || !m.live || m.done) return { lv: 0, f: 1 }; var L = liveCtx(d, m), S = mst(d, m, L), lv = crowdLv(S, L); return { lv: lv, f: CRF[lv], name: CR[lv][1], home: L.mh }; } catch (e) { return { lv: 0, f: 1 }; } };

  // ══ ⏱ 클러치: 80'+, one goal or less, league, and the result moves us ══
  function clutch(d, m, L) {
    if (!L.min || L.min < 80 || Math.abs(L.us - L.ts) > 1 || !isLeague(d, m.comp) || !me(d)) return null;
    var res = function (u, t) { return u > t ? 3 : u === t ? 1 : 0; }, gd0 = L.us - L.ts;
    var now = posIf(d, res(L.us, L.ts), gd0, L.us), up = posIf(d, res(L.us + 1, L.ts), gd0 + 1, L.us + 1), dn = posIf(d, res(L.us, L.ts + 1), gd0 - 1, L.us), cur = (me(d) || {}).pos || now;
    if (!now || up === dn) return null;
    return { now: now, up: up, dn: dn, cur: cur, zn: zoneName(zoneOf(d, now)), zu: zoneName(zoneOf(d, up)), zd: zoneName(zoneOf(d, dn)) };
  }
  function arrow(p, cur) { return p < cur ? '<u class="up">▲' + (cur - p) + '</u>' : p > cur ? '<u class="dn">▼' + (p - cur) + '</u>' : ''; }

  // ── the scoreboard hook (app.js mcScore): a class for the board and one strip under it ──
  M.sb = function (m, live, ev) {
    if (!live || !m || m.done) return null; var d = dat(); if (!d) return null;
    var L = liveCtx(d, m), S = mst(d, m, L), lv = crowdLv(S, L), C = clutch(d, m, L), cls = 'md-on md-cr' + lv + (C ? ' md-clutch' : '');
    if (S.gAt && Date.now() - S.gAt < 2400) cls += ' md-sw';   // the engraving's gold pass (mod-shopx), once, on our goal
    var recs = S.recs || [], okN = 0, chips = recs.map(function (r) { var s = recState(r, L, false); if (s === 'ok') okN++; return '<i class="' + (s || 'op') + '" title="' + esc(r.t + ' · ' + r.s) + '">' + r.ic + '</i>'; }).join('');
    var h = '<div class="md-strip" aria-hidden="false">'
      + '<span class="md-cr"><span class="bars">' + [1, 2, 3, 4, 5].map(function (i) { return '<i' + (i <= lv ? ' class="on"' : '') + '></i>'; }).join('') + '</span><b>' + CR[lv][0] + ' ' + CR[lv][1] + '</b><small>' + (L.mh ? '홈 관중' : '원정석') + '</small></span>'
      + (recs.length ? '<span class="md-rc' + (okN ? ' got' : '') + '" title="오늘 걸린 기록 · ' + esc(recs.map(function (r) { return r.t; }).join(' · ')) + '">🎯 <b>' + okN + '</b>/' + recs.length + chips + '</span>' : '')
      + (C ? '<span class="md-cl"><em>CLUTCH</em><span>📡 이대로 <b>' + C.now + '위</b>' + arrow(C.now, C.cur) + '</span>'
        + (L.us <= L.ts || C.up !== C.now ? '<span>⚽ 넣으면 <b class="g">' + C.up + '위</b>' + arrow(C.up, C.cur) + '</span>' : '')
        + '<span>😱 먹히면 <b class="r">' + C.dn + '위</b>' + arrow(C.dn, C.cur) + '</span></span>' : '')
      + '</div>';
    return { cls: cls, html: h };
  };

  // ── the 비서 caption hook (app.js coachMatchTick): a record just reached, or the clutch line once ──
  M.ev = function (d, m, mh, min, us, ts) {
    var L = liveCtx(d, m), S = mst(d, m, L), recs = S.recs || [];
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i], s = recState(r, L, false), k = 'r' + i;
      if (s === 'ok' && !S.said[k]) { S.said[k] = min; mSave(S); return { k: 'mdrec', cls: 'goal', title: '🎯 걸린 기록', text: min + "' " + r.t + ' 달성! ' + (r.k === 'p' ? '오늘 경기 기록에 남겨 둘게요 📌' : '이 기록, 리포트에 새겨 둘게요 ✨') };
      }
      if (s === 'on' && r.k === 't' && min >= 85 && !S.said[k + 'n']) { S.said[k + 'n'] = min; mSave(S); return { k: 'mdrec', cls: 'good', title: '🎯 걸린 기록', text: '이대로 끝나면 ' + r.t + '예요. ' + (r.need === 'w' ? '끝까지 지켜요!' : '한 골도 내주지 말아요!') }; }
    }
    var C = clutch(d, m, L);
    if (C && !S.said.cl) { S.said.cl = min; mSave(S); var z = C.zu && C.zu !== C.zn ? ' · ' + C.zu : '';
      return { k: 'mdclutch', cls: 'half', title: '⏱ 클러치 타임', text: '지금이 승부처예요. ' + (C.up !== C.now && C.dn !== C.now ? '이대로면 ' + C.now + '위, 한 골 넣으면 ' + C.up + '위' + z + ', 먹히면 ' + C.dn + '위예요.' : C.up !== C.now ? '한 골 넣으면 ' + C.up + '위' + z + '예요. 먹혀도 ' + C.now + '위는 지켜요.' : C.dn !== C.now ? '먹히면 ' + C.dn + '위로 내려가요. 넣어도 ' + C.now + '위 그대로예요.' : '어떻게 끝나도 ' + C.now + '위예요.') }; }   // rank-say-v1: no '한 골 넣으면 1위' when that is already the place
    return null;
  };
  // the report after the match: what today's records came to (used by the coach card / anyone who asks)
  M.report = function (d, m) { try { var L = liveCtx(d, m), S = mst(d, m, L); return (S.recs || []).map(function (r) { return { ic: r.ic, t: r.t, s: recState(r, L, true) }; }); } catch (e) { return []; } };

  // ══ 📜 매치데이 프로그램 ══
  function formChips(f) { return String(f || '').slice(-5).split('').map(function (c) { var k = c === 'W' || c === '승' ? 'w' : c === 'D' || c === '무' ? 'd' : c === 'L' || c === '패' ? 'l' : ''; return k ? '<i class="f' + k + '">' + (k === 'w' ? '승' : k === 'd' ? '무' : '패') + '</i>' : ''; }).join(''); }
  // stake-rivals-v1 (jacob 12-22 MATCH DAY photo: '지면 6위까지' with two clubs one point behind): the lose line is the WORST place
  // after this round, so it counts today's opponent taking 3 points and every rival who still has this round's game to play
  // (d.roundFx: an unfinished league game from match day to 3 days on; with no round list, a rival who has not played more than us).
  function loseIf(d, g) {
    var T = d.table || [], my = me(d); if (!my || T.length < 4) return { pos: 0, may: 0, who: [] };
    var gdOf = function (r) { return r.gd != null ? r.gd : (r.gf || 0) - (r.ga || 0); }, mp = my.points || 0, mg = gdOf(my) - 1, p = 1, may = 0, who = [];
    var day = String(g.date || d.gameDate || '').slice(0, 10), t0 = Date.parse(day), fx = (d.roundFx || []).filter(function (f) { return f && f.h && f.a && f.d; });
    var owes = function (r) {
      if (!fx.length || isNaN(t0)) return (+r.played || 0) <= (+my.played || 0);
      return fx.some(function (f) { var t = Date.parse(String(f.d).slice(0, 10)); return !f.r && t >= t0 && t <= t0 + 3 * 864e5 && (same(f.h, r.team) || same(f.a, r.team)); });
    };
    T.forEach(function (r) {
      if (r.mine) return; var rp = r.points || 0, rg = gdOf(r);
      if (rp > mp || rp === mp && rg > mg) { p++; return; }
      var opp = same(r.team, g.opp), can = opp || owes(r);
      if (can && (rp + 3 > mp || rp + 3 === mp && rg + 1 >= mg)) { p++; if (!opp) { may++; who.push(r.team); } }
    });
    return { pos: p, may: may, who: who };
  }
  function stake(d, g) {
    if (!isLeague(d, g.comp, g) || !me(d) || (+me(d).played || 0) < 6) return null;   // swing-early-v1
    var cur = me(d).pos, w = posIf(d, 3, 1, 1), LI = loseIf(d, g), l = LI.pos || posIf(d, 0, -1, 0), T = d.table || [];
    var above = T.filter(function (r) { return r.pos === w; })[0], my = me(d);
    var so = Y.sameOut ? Y.sameOut(d, [w + '위', l + '위']) : null; if (so) return { txt: '결과와 상관없이 ' + w + '위' + (w === cur ? ' 유지' : ''), sub: so.sure || '오늘 결과로 순위는 안 바뀌어요', same: 1 };   // same-out-v1
    var txt = w < cur ? '이기면 ' + w + '위' + (zoneName(zoneOf(d, w)) && zoneName(zoneOf(d, w)) !== zoneName(zoneOf(d, cur)) ? ' · ' + zoneName(zoneOf(d, w)) : '') : '이기면 ' + w + '위 유지';
    if (above && w !== cur && above.team && !above.mine) { var gap = (above.points || 0) - ((my.points || 0) + 3); if (gap >= 0 && gap <= 3) txt = '이기면 ' + w + '위 ' + esc(above.team) + '와 ' + gap + '점 차'; }
    return { txt: txt, sub: '지면 ' + (LI.may ? '최대 ' : '') + l + '위까지' + (LI.may ? ' · 경쟁 ' + LI.may + '팀 결과에 따라' : '') + (zoneName(zoneOf(d, l)) === '강등권' ? ' · 강등권' : '') };
  }
  // kickoff-one-v1 (jacob 12-05 17:29 KST '같이 보면 좋은 건 한 번에'): 킥오프 전 한 장 = this programme + today's big-match banner + today's paper
  function kickExtra(d, g) {
    var bm = null; try { bm = Y.bigMatchOf ? Y.bigMatchOf(d) : null; } catch (e) { } if (bm && bm.days !== 0) bm = null;
    var P = Y.mods && Y.mods.paper, tag = ''; try { if (P && P.editionOf && P.EDITIONS) tag = (P.EDITIONS[P.editionOf(d, g)] || {}).tag || ''; } catch (e) { }
    if (!bm && !P) return '';
    /* np-tz-v1 (jacob 12-11 '신문펼치기가 너무 작아서 사람들이 이용하기 어려울 거 같아'): the paper is a cream 1면 preview strip (thumb · headline ·
       sub line); the whole strip opens it. The big-match 특집 line stays above it when there is one. */
    // sh3-v1 📰 신문 1면 특별판 (코인샵 한 번 쓰기): the paper of the next match day is a gold-framed 특별판; used once that day (YG.fcUse)
    var spk = 'p:' + String((g && (g.date || g.day)) || d.gameDate || '').slice(0, 10) + '|' + String((g && (g.opp || g.opponent || g.vs)) || ''), spc = false, std = '';
    try { if (window.YG && YG.fcHas && YG.fcHas('paper', spk)) spc = !!(YG.fcUse && YG.fcUse('paper', spk)); std = (YG.sh3 && YG.sh3().stand) || ''; } catch (e) { spc = false; }
    var tz = ''; if (P && P.build) { try { var B = P.build(d, g); if (B && B.headline) tz = '<button type="button" class="mp-tz' + (spc ? ' ysk-pspec' : '') + '" data-mppaper="1" title="오늘 신문 펼치기"><span class="mp-th" aria-hidden="true"><i class="mh">' + (spc ? '특별판' : 'MATCH DAY') + '</i><i class="hl">' + esc(tag || '오늘 신문') + '</i><i class="ln"></i><i class="ln"></i><i class="ln s"></i></span><span class="mp-tzt"><small>📰 ' + (spc ? '특별판' : '오늘 신문') + (tag ? ' · ' + esc(tag) : '') + (spc && std ? ' · ' + esc(std) + ' 독자 여러분께' : '') + '</small><b>' + esc(B.headline) + '</b>' + (B.sub ? '<em>' + esc(B.sub) + '</em>' : '') + '</span><span class="mp-go">신문 펼치기 →</span></button>'; } catch (e) { tz = ''; } }
    if (tz && !bm) return tz;
    return (tz ? tz : '') + '<div class="mp-x">' + (bm ? '<span class="mp-big">' + bm.kind[0] + ' <b>' + esc(bm.kind[1]) + '</b> 특집</span><button type="button" class="ghost sm" data-mpbig="1">특집 보기</button>' : '')
      + (P && !tz ? '<span class="mp-np">📰 ' + esc(tag || '오늘 신문') + '</span><button type="button" class="ghost sm" data-mppaper="1">신문 펼치기</button>' : '') + '</div>';
  }
  // ══ kick-poster-v1 (jacob 12-22 pick 'A 킥오프 포스터'): the match-day sheet leads with the two clubs (crests, club colours, form),
  // then only today's own story: result-by-result places, rivals playing this round, men to watch (faces, the opponent's danger man when
  // FM lists one), what the manager must check (loud only when there is something), records on the line. Boxes with nothing to say are
  // gone (예상 스코어, 해설진 예측, 포지션별 힘, 빈 '아낄 선수'); the season bars live on the 경기 전 screen. '경기로' sits under YagoBet.
  function gdOf(r) { return r.gd != null ? r.gd : (r.gf || 0) - (r.ga || 0); }
  function placeIf(d, g, mine, theirs) {   // our place when we take `mine` points and today's opponent takes `theirs`
    var T = d.table || [], my = me(d); if (!my || T.length < 4) return 0;
    var sw = mine > theirs ? 1 : mine < theirs ? -1 : 0, mp = (my.points || 0) + mine, mg = gdOf(my) + sw, p = 1;
    T.forEach(function (r) { if (r.mine) return; var o = same(r.team, g.opp), rp = (r.points || 0) + (o ? theirs : 0), rg = gdOf(r) - (o ? sw : 0); if (rp > mp || rp === mp && rg > mg) p++; });
    return p;
  }
  function zChip(d, p) { var z = zoneName(zoneOf(d, p)); return z ? '<i class="mpk-z' + (z === '강등권' ? ' bad' : '') + '">' + esc(z) + '</i>' : ''; }
  function ladder(d, g) {
    if (!isLeague(d, g.comp, g) || !me(d) || (+me(d).played || 0) < 6) return '';
    var my = me(d), cur = my.pos, w = placeIf(d, g, 3, 0), dr = placeIf(d, g, 1, 1), LI = loseIf(d, g), l = LI.pos || cur, pts = my.points || 0;
    var op = row(d, g.opp), over = op && op.pos < cur && op.pos >= w;
    var line = function (cls, lab, pos, txt) { return '<div class="' + cls + '"><em>' + lab + '</em><b>' + pos + '<small>위</small></b><span>' + txt + '</span></div>'; };
    return '<div class="mpk-lad">'
      + line('w', '이기면', w, (over ? '<u>' + esc(g.opp) + '를 넘어서요</u> · ' : w < cur ? '<u>' + (cur - w) + '계단 위로</u> · ' : '<u>자리 지킴</u> · ') + (pts + 3) + '점' + zChip(d, w))
      + line('', '비기면', dr, (dr === cur ? '자리 그대로' : dr < cur ? (cur - dr) + '계단 위로' : (dr - cur) + '계단 아래로') + ' · ' + (pts + 1) + '점')
      + line('l', '지면', l, (LI.may ? '<u>최대 ' + l + '위까지</u> · ' + esc(LI.who.slice(0, 2).join('·')) + (LI.who.length > 2 ? ' 등' : '') + ' 결과에 따라' : l === cur ? '<u>자리 그대로</u> · ' + pts + '점' : '<u>' + (l - cur) + '계단 아래로</u> · ' + pts + '점') + (zoneName(zoneOf(d, l)) === '강등권' ? zChip(d, l) : ''))
      + '</div>';
  }
  function cupPanel(d, g) {   // a cup tie: what a win means + the road here (d.cupRuns)
    var st = String(g.stage || ''), fin = /결승|final/i.test(st + ' ' + (g.comp || '')) && !/준결승|semi/i.test(st + ' ' + (g.comp || ''));
    var run = (d.cupRuns || []).filter(function (c) { return c && same(c.name, g.comp); })[0], gs = run && run.games || [];
    var h = '<div class="mpk-lad"><div class="w c2"><em>이기면</em><span><u>' + (fin ? esc(g.comp || '') + ' 우승' : '다음 라운드로') + '</u>' + (fin ? ' · 진열장에 새 트로피' : st ? ' · 지금 ' + esc(st) : '') + '</span></div>'
      + '<div class="c2"><em>지면</em><span>' + (fin ? '준우승' : '이 대회는 여기까지') + '</span></div></div>';
    if (gs.length) h += '<p class="mpk-sub">여기까지 온 길</p><div class="mpk-run">' + gs.slice(-5).map(function (x) { return '<div><b>' + esc(x.stage || '') + '</b><small>' + esc(x.opp || '') + ' ' + x.gf + '–' + x.ga + (x.penWin ? ' (승부차기)' : '') + '</small></div>'; }).join('') + '<div class="now"><b>' + esc(st || '오늘') + '</b><small>' + esc(g.opp) + '</small></div></div>';
    return { html: h, fin: fin };
  }
  function nextStrip(S) {
    var up = S && S.up || []; if (up.length < 2) return '';
    var dn = function (s) { return Math.round(Date.parse(String(s).slice(0, 10)) / 864e5); };
    return '<p class="mpk-sub">다음 일정 · 경기 사이 쉬는 날</p><div class="mpk-run">' + up.map(function (f, i) {
      var gap = i ? dn(f.d) - dn(up[i - 1].d) - 1 : null;
      return (gap != null ? '<i' + (gap <= 2 ? ' class="hot"' : '') + '>' + gap + '일 쉼</i>' : '') + '<div' + (i ? '' : ' class="now"') + '><b>' + (i ? esc(String(f.d).slice(5).replace('-', '.')) : '오늘') + ' · ' + (f.h ? '홈' : '원정') + '</b><small>' + esc(f.o || '') + '</small></div>';
    }).join('') + '</div>';
  }
  function rivalsPanel(d, g) {
    var my = me(d), T = d.table || []; if (!my || !isLeague(d, g.comp, g)) return null;
    var day = String(g.date || d.gameDate || '').slice(0, 10), t0 = Date.parse(day), near = function (r) { return r && !r.mine && !same(r.team, g.opp) && (Math.abs((r.points || 0) - (my.points || 0)) <= 3 || Math.abs(r.pos - my.pos) <= 1); };
    var tr = function (n) { return T.filter(function (r) { return same(r.team, n); })[0]; };
    var fx = (d.roundFx || []).filter(function (f) { if (!f || !f.h || !f.a || !f.d) return false; var t = Date.parse(String(f.d).slice(0, 10)); return t >= t0 - 864e5 && t <= t0 + 3 * 864e5 && (near(tr(f.h)) || near(tr(f.a))); }).slice(0, 4);
    if (fx.length) {
      var sd = function (n, right) { var r = tr(n), k = near(r), s = '<b' + (k ? ' class="k"' : '') + '>' + esc(n) + '</b>', m = r ? '<small>' + r.pos + '위' + (k ? ' ' + r.points + '점' : '') + '</small>' : ''; return '<span>' + (right ? m + s : s + m) + '</span>'; };
      return { t: '같은 날 경쟁팀', s: '이번 라운드', html: '<div class="mpk-fx">' + fx.map(function (f) { var dd = String(f.d).slice(0, 10); return '<div>' + sd(f.h) + '<i>' + (f.r ? f.hs + '–' + f.as : f.lv ? '진행 중' : dd === day ? '오늘' : esc(dd.slice(5).replace('-', '.'))) + '</i>' + sd(f.a, 1) + '</div>'; }).join('') + '</div><p class="mpk-note">우리와 승점 3점 안쪽인 팀의 경기예요.</p>' };
    }
    var rows = T.filter(function (r) { return Math.abs(r.pos - my.pos) <= 2; }); if (rows.length < 3) return null;
    return { t: '주변 순위', s: '승점 차', html: '<div class="mpk-tb">' + rows.map(function (r) { var df = (r.points || 0) - (my.points || 0); return '<div class="' + (r.mine ? 'me' : same(r.team, g.opp) ? 'op' : '') + '"><em>' + r.pos + '</em><b>' + esc(r.team) + (same(r.team, g.opp) ? '<small>오늘 상대</small>' : '') + '</b><span>' + r.points + '점</span><i>' + (r.mine ? '우리' : (df > 0 ? '+' : '') + df) + '</i></div>'; }).join('') + '</div>' };
  }
  function oppMan(d, g, paper) {   // the opponent's danger man: a league top-10 list first, then the best-rated man of our last meeting
    var best = null; (((d.stats || {}).league) || []).forEach(function (L) { (L && L.rows || []).forEach(function (r, i) { if (r && !r.mine && same(r.team, g.opp) && (!best || i < best.i)) best = { i: i, name: r.name, id: r.id, lab: '리그 ' + String(L.title || '').replace(/^리그\s*/, '') + ' ' + (i + 1) + '위', val: r.text != null ? r.text : r.value }; }); });
    if (best) return best;
    var o = paper && paper.oppStar; if (o && o.name) return { name: o.name, id: o.id, lab: '지난 맞대결 평점 1위', val: o.rating != null ? num(o.rating, 1) : '' };
    return null;
  }
  function faceOf(p, cls) { try { return Y.faceHtml(p.id, p.name, 'mpk-face' + (cls ? ' ' + cls : ''), p.mine === false ? '' : 'me'); } catch (e) { return '<i class="mpk-face' + (cls ? ' ' + cls : '') + '"></i>'; } }
  function duelPanel(d, g, paper) {
    var sq = (d.squad || []).filter(function (p) { return p && !p.injured && (p.apps || 0) > 0; }), top = function (k, min) { return sq.filter(function (p) { return (p.apps || 0) >= (min || 1); }).sort(function (a, b) { return (b[k] || 0) - (a[k] || 0); })[0]; };
    var tg = top('goals'), ta = top('assists'), tr = top('rating', 3), om = oppMan(d, g, paper);
    var L = [[tg, '득점 1위', tg && tg.goals, '골'], [ta, '도움 1위', ta && ta.assists, '도움'], [tr, '평점 1위', tr && num(tr.rating, 2), '']].filter(function (x) { return x[0] && x[2] && !/^0(\.0+)?$/.test(String(x[2])); });
    if (L.length > 1 && L[0][0] === L[1][0] && L[0][1] === '득점 1위') { L[0] = [tg, '득점·도움 1위', tg.goals, '골 · ' + ta.assists + '도움']; L.splice(1, 1); }   // one man leading both lists gets one card
    if (!L.length && !om) return '<p class="mpk-no">아직 기록이 없어요</p>';
    var big = function (p, lab, val, unit, op) { return '<div class="mpk-man' + (op ? ' op' : '') + '">' + faceOf(op ? { id: p.id, name: p.name, mine: false } : p) + '<small>' + (op ? '상대 · ' : '우리 · ') + esc(lab) + '</small><b>' + esc(clean(p.name)) + '</b><em>' + esc(String(val)) + (unit ? '<i>' + unit + '</i>' : '') + '</em></div>'; };
    var sm = function (x) { return '<div class="mpk-man sm">' + faceOf(x[0], 's') + '<span><small>' + x[1] + '</small><b>' + esc(last(x[0].name)) + ' · ' + esc(String(x[2])) + x[3] + '</b></span></div>'; };
    var bigs = [], rest = L.slice();
    if (rest.length) { var a = rest.shift(); bigs.push(big(a[0], a[1], a[2], a[3])); }
    if (om) bigs.push(big(om, om.lab, om.val, '', 1)); else if (rest.length) { var b = rest.shift(); bigs.push(big(b[0], b[1], b[2], b[3])); }
    return '<div class="mpk-duel">' + bigs.join('') + '</div>' + (rest.length ? '<div class="mpk-duel">' + rest.map(sm).join('') + '</div>' : '');
  }
  function flowPanel(d, g, my, op) {
    var mt = g.meetings || [], R = d.records || {}, H = g.home, h = '';
    var w = mt.filter(function (x) { return x.res === 'W'; }).length, dr = mt.filter(function (x) { return x.res === 'D'; }).length, l = mt.filter(function (x) { return x.res === 'L'; }).length;
    if (mt.length) { var m = mt[0]; h += '<div class="mpk-lad"><div class="' + (m.res === 'W' ? 'w' : m.res === 'L' ? 'l' : '') + ' c3"><em>지난번</em><b>' + m.gf + '–' + m.ga + '</b><span><u>' + (m.home ? '홈' : '원정') + '에서 ' + (m.res === 'W' ? '승' : m.res === 'L' ? '패' : '무') + '</u>' + (m.res === 'L' ? ' · 되갚을 기회' : '') + (mt.length > 1 ? ' · 통산 ' + w + '승 ' + dr + '무 ' + l + '패' : '') + '</span></div></div>'; }
    else h += '<p class="mpk-no">야고비 기록으로는 첫 만남이에요</p>';
    var fpts = function (f) { var s = String(f || '').slice(-5), t = 0; for (var i = 0; i < s.length; i++) t += s[i] === 'W' ? 3 : s[i] === 'D' ? 1 : 0; return s.length ? t : null; }, a = fpts(my && my.form), b = fpts(op && op.form);
    var x = H ? R.home : R.away, cells = [];
    if (a != null) cells.push('<div><b>우리 5경기</b><small>승점 ' + a + '</small></div>');
    if (b != null) cells.push('<div><b>상대 5경기</b><small>승점 ' + b + '</small></div>');
    if (x && x.played) cells.push('<div><b>우리 ' + (H ? '홈' : '원정') + '</b><small>' + x.won + '승 ' + x.drawn + '무 ' + x.lost + '패</small></div>');
    return h + (cells.length ? '<div class="mpk-run eq">' + cells.join('') + '</div>' : '');
  }
  function alertsPanel(d, S) {
    var chk = S && S.chk; if (!chk) return { n: 0, html: '<p class="mpk-no">점검표를 아직 못 읽었어요</p>' };
    var all = chk.r.map(function (x) { return { x: x, r: 1 }; }).concat(chk.y.map(function (x) { return { x: x }; })), yc = all.filter(function (o) { return /^경고 쌓임/.test(o.x.t || ''); }), rows = all.filter(function (o) { return yc.indexOf(o) < 0; });
    var tag = function (r) { return '<i class="mpk-c ' + (r ? 'r' : 'y') + '">' + (r ? '긴급' : '확인') + '</i>'; }, h = '';
    rows.slice(0, 4).forEach(function (o) { var x = o.x; h += '<div>' + tag(o.r) + (x.club ? '' : faceOf(x.p, 's')) + '<b>' + esc(x.club ? '구단' : last(x.p.name)) + '</b><span>' + esc(x.t) + '</span><em>' + x.v + '</em></div>'; });
    if (yc.length) h += '<div>' + tag(0) + '<b>경고가 쌓인 선수</b><span>한 장 더 받으면 정지일 수 있어요</span><em>' + yc.length + '명</em></div><div class="who">' + yc.slice(0, 4).map(function (o) { return faceOf(o.x.p, 's') + '<b>' + esc(last(o.x.p.name)) + '</b><span>' + String(o.x.v).replace(/<[^>]+>/g, '').replace(/[^\d장]/g, '') + '</span>'; }).join('') + '</div>';
    if (rows.length > 4) h += '<div class="more"><span>그 밖에 ' + (rows.length - 4) + '건 · 홈의 경기 전 점검에서 볼 수 있어요</span></div>';
    (S.sw || []).slice(0, 1).forEach(function (s) { h += '<div><i class="mpk-c g">쉬게</i><b>' + esc(last(s.a.name)) + '</b><span>→ 대신 ' + esc(last(s.b.name)) + '</span></div>'; });
    var low = (S.pw || []).filter(function (x) { return x[1] < 88; }); if (low.length) h += '<div><i class="mpk-c y">체력</i><b>' + low.map(function (x) { return x[0] + ' ' + x[1]; }).join(' · ') + '</b><span>주전 평균 컨디션이 낮아요</span></div>';
    var ok = chk.g.map(function (x) { return String(x.t).replace(/<[^>]+>/g, ''); }); if (!low.length && (S.pw || []).length) ok.push('체력 이상 없음');
    try { var P = Y.pledge && Y.pledge.state && Y.pledge.state(), c = P && P.cur; if (c && c.locked && c.list && c.list.length) ok.push('감독 공약 ' + c.list.filter(function (p) { var q = Y.pledge.prog(p); return q && (q.state === 'ok' || q.state === 'on'); }).length + '/' + c.list.length + ' 순항'); } catch (e) { }
    var C = S.cfg || {};
    return { n: all.length, r: chk.r.length, html: (h ? '<div class="mpk-al">' + h + '</div>' : '<p class="mpk-allok">긴급·확인할 것이 없어요</p>') + (ok.length ? '<p class="mpk-ok">' + (h ? '그 밖은 이상 없어요 · ' : '') + esc(ok.join(' · ')) + '</p>' : '')
      + '<details class="mpk-cfg"><summary>점검 기준</summary><label><input type="checkbox" data-yscfg="friendly"' + (C.friendly ? ' checked' : '') + '> 친선 경기에도</label><label>컨디션 기준 <select data-yscfg="cond">' + [70, 75, 80, 85].map(function (v) { return '<option' + (v === C.cond ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select>%</label></details>' };
  }
  function recTiles(d, recs) {
    if (!recs.length) return '<p class="mpk-no">오늘은 걸린 기록이 없어요. 새 기록을 만들 날이에요.</p>';
    return '<div class="mpk-rec n' + recs.length + '">' + recs.map(function (r, i) {
      var m = /(\d+)\s*(연승|경기 무패|번째 무실점|골|도움)?/.exec(r.t.replace(/^.*?(시즌|리그)\s*/, '')), p = r.who ? (d.squad || []).filter(function (q) { return q.name === r.who; })[0] : null;
      var pct = r.base != null && r.need ? Math.round(r.base / (r.base + r.need) * 100) : null;
      return '<div class="' + (i ? '' : 'top') + '">' + (p ? faceOf(p) : '') + (m ? '<em>' + m[1] + (m[2] ? '<i>' + m[2].replace('경기 ', '').replace('번째 ', '') + '</i>' : '') + '</em>' : '') + '<b>' + esc(r.t) + '</b><small>' + esc(r.s) + '</small>' + (pct != null ? '<u><i style="width:' + pct + '%"></i></u>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function progHtml(d, g) {
    var my = me(d), op = row(d, g.opp), st = d.status || {}, H = g.home, lg = isLeague(d, g.comp, g);
    var recs = records(d, g), md = my ? (my.played || 0) + 1 : 0, S = null, paper = null, bm = null;
    try { S = Y.mods.sched && Y.mods.sched.oneData ? Y.mods.sched.oneData(d) : null; } catch (e) { S = null; }
    try { paper = Y.mods.paper && Y.mods.paper.build ? Y.mods.paper.build(d, g) : null; } catch (e) { paper = null; }
    try { bm = Y.bigMatchOf ? Y.bigMatchOf(d) : null; } catch (e) { } if (bm && bm.days !== 0) bm = null;
    var runOf = function (f) { var s = String(f || ''), c = s.slice(-1), n = 0; for (var i = s.length - 1; i >= 0 && s[i] === c; i--) n++; return n >= 2 && /[WL]/.test(c) ? n + (c === 'W' ? '연승' : '연패') : ''; };
    var side = function (mine) {
      var r = mine ? my : op, nm = mine ? (d.club || '우리') : g.opp, f = r ? r.form : mine ? st.form : '', lgo = mine ? (d.hasCrest ? '<img class="logo" src="/img/crest" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="logo"></i>') : Y.clubLogo(g.logo);
      return '<div class="mpk-side' + (mine ? '' : ' op') + '"><span class="mpk-crest">' + lgo + '</span><div><h2>' + esc(nm) + '</h2><p>' + (r ? '<b>' + r.pos + '</b>위 · ' + r.points + '점 · ' : '') + ((mine ? H : !H) ? '홈' : '원정') + '</p><div class="mp-f">' + formChips(f) + (runOf(f) ? '<span>' + runOf(f) + '</span>' : '') + '</div></div></div>';
    };
    var cup = lg ? null : cupPanel(d, g), kind = cup && cup.fin ? 'final' : bm ? (bm.kind[1] === '더비 매치' || bm.kind[1] === '라이벌전' ? 'derby' : 'big') : '';
    var w = lg && my ? placeIf(d, g, 3, 0) : 0, gap = my && op ? Math.abs((my.points || 0) - (op.points || 0)) : null;
    var line = cup && cup.fin ? '이기면 우승' : bm ? esc(bm.kind[1]) : lg && my && op ? '승점 ' + gap + '점 차' + (op.pos < my.pos && w <= op.pos ? ' · 이기면 자리가 바뀌어요' : op.pos > my.pos && gap <= 3 ? (gap === 3 ? ' · 지면 승점이 같아져요' : ' · 지면 뒤집혀요') : '') : esc(g.stage || '');
    var mid = '<div class="mpk-mid"><span class="mpk-tag"><i>' + (lg && md ? 'MATCH DAY ' + md + ' · ' : '') + esc(g.comp || '') + '</i></span>'
      + (lg && my && op ? '<div class="mpk-vs">' + (H ? my.pos : op.pos) + '위<small>VS</small>' + (H ? op.pos : my.pos) + '위</div>' : '<div class="mpk-vs">' + (kind === 'final' ? '<span class="mpk-cupi" aria-hidden="true">🏆</span>' : esc(String(g.date || '').slice(5).replace('-', '.'))) + '</div>')
      + (line ? '<b class="mpk-hl">' + line + '</b>' : '')
      + '<em>' + esc(String(g.date || '').slice(5).replace('-', '.')) + ' · ' + (H ? '홈' : '원정') + (lg && st.remaining != null ? ' · 남은 리그 ' + st.remaining + '경기' : '') + (d.crowd && H && d.crowd.average ? ' · 평균 관중 ' + num(d.crowd.average) : '') + '</em></div>';
    var stakeHtml = lg ? ladder(d, g) : cup.html, AL = alertsPanel(d, S), RV = rivalsPanel(d, g);
    var P = function (t, s, body, cls) { return '<section class="mpk-p' + (cls ? ' ' + cls : '') + '"><h3>' + t + (s ? '<small>' + s + '</small>' : '') + '</h3>' + body + '</section>'; };
    var ybs = ''; try { var yf = Y.mods.fanchat; ybs = yf && yf.ybMine ? yf.ybMine(d) : ''; if (!yf && Y.loadMod && !M.fcLd) { M.fcLd = 1; Y.loadMod('fanchat', function () { });   /* md-fc-v2 (PC 225 D4: the first programme closed itself ~3 s after opening): load only, no redraw; the column shows from the next open */ } } catch (e) { ybs = ''; }   // md-fc-v1: the YagoBet column no longer depends on another screen having loaded the coin module first (방송 패널 원래처럼 default)
    var go = '<div class="mpk-go"><button type="button" class="primary" data-mpok="1">경기로 <kbd>Space</kbd></button><button type="button" class="ghost" data-mpopen="1">🎬 오프닝 보기</button></div>';
    return '<div class="mp-ov" id="md-prog" role="dialog" aria-label="매치데이 프로그램"><div class="mp mpk' + (ybs ? ' mp-wy' : '') + (kind ? ' mpk-' + kind : '') + '"><div class="mp-l">'
      + '<div class="mpk-hero">' + (H ? side(true) + mid + side(false) : side(false) + mid + side(true)) + '</div>'
      + kickExtra(d, g)
      + '<div class="mpk-row a">' + P('오늘 걸린 것', lg ? '결과별 순위' : esc(g.stage || ''), (stakeHtml || '<p class="mpk-no">' + esc(g.comp || '') + '</p>') + nextStrip(S), 'hot')
      + '<div class="mpk-col">' + (RV ? P(RV.t, RV.s, RV.html) : '') + P('맞대결과 흐름', '', flowPanel(d, g, my, op)) + '</div>'
      + P('주목할 선수', '', duelPanel(d, g, paper)) + '</div>'
      + '<div class="mpk-row b">' + P('감독이 볼 것', AL.n ? (AL.r ? '긴급 ' + AL.r + ' · ' : '') + '확인 ' + (AL.n - (AL.r || 0)) : '선발은 FM에서', AL.html, AL.r ? 'alert' : '')
      + P('오늘 걸린 기록', '경기 중엔 스코어보드 아래 칩으로', recTiles(d, recs)) + '</div>'
      + '<div class="mp-ft"><small>경기 날 한 번만 떠요 · 진행 템포 \'빠른\'이면 알림 한 줄로 · 설정 › 팝업에서 끌 수 있어요</small>' + (ybs ? '' : go) + '</div>'
      + '</div>' + (ybs ? '<aside class="mpk-r"><div class="mp-ybs ybq">' + ybs + '</div>' + go + '</aside>' : '') + '</div></div>';
  }
  function progClose() { var el = document.getElementById('md-prog'); if (el) el.remove(); document.removeEventListener('keydown', progKey, true); }
  function progKey(e) { var o8 = document.querySelector('#md-prog .d8o'); if (o8) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); o8.remove(); } return; }   // desk8-v1: the opening takes keys first (Enter/Space press its buttons, Esc closes it)
    if (e.key !== 'Escape' && e.target && e.target.closest && e.target.closest('[data-ysmore]')) return;
    if (e.key === ' ' || e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); progClose(); } }
  M.program = function (d) {
    d = d || dat(); var g = d && (d.next || [])[0]; if (!g) return false; progClose();
    var w = document.createElement('div'); w.innerHTML = progHtml(d, g); var el = w.firstChild; document.body.appendChild(el); el.dataset.day = String(g.date || '').slice(0, 10); el.dataset.gd = String(d.gameDate || '').slice(0, 10);   /* md-day-v1: the FM day it was opened on */
    el.addEventListener('click', function (e) { if (e.target.closest('[data-mpopen]')) { Y.loadMod('desk8', function () { try { Y.mods.desk8.openingMount(dat() || d, g, el.querySelector('.mp')); } catch (er) { } }); return; } if (e.target.closest('.d8o')) return; if (e.target.closest('[data-mpbig]')) { progClose(); try { Y.openBigMatch(dat() || d); } catch (er) { } return; } if (e.target.closest('[data-mppaper]')) { progClose(); try { Y.mods.paper.open(dat() || d); } catch (er) { } return; } if (e.target.closest('[data-mpok]')) { progClose(); try { Y.go('game'); } catch (er) { } } else if (e.target === el) progClose(); });   // mp-go-v1: '경기로' goes to 경기 중
    document.addEventListener('keydown', progKey, true); return true;
  };
  // once per match, on match day before kick-off, when nothing else is up. The big-match card already covers big matches.
  function tempoFast() { return lsGet('yagobi.tempo') === 'fast'; }
  // md-prog-stale-v1: the programme is a pre-match screen. Close it once kick-off came, the day moved on, or another overlay (card pack etc.) is up.
  function progStale(d) {
    var el = document.getElementById('md-prog'); if (!el || !d) return;
    var lm = d.liveMatch && d.liveMatch.match, day = String(d.gameDate || '').slice(0, 10);
    if ((lm && (lm.live || lm.done) && el.dataset.day === day) || (day && (el.dataset.gd || el.dataset.day) && day !== (el.dataset.gd || el.dataset.day)) || document.querySelector('.tw-ov, .celebrate, .diag-ov, #ysk-settle, .wn-ov, .bmp, #pl-ov, .packpop, .pms, .celebrate .pm-bar, #ysk-settle .pm-bar')) progClose();
  }
  M.tick = function (d) {
    try { progStale(d); } catch (e) { }
    if (OV || !d || !d.next || !d.next[0]) return; var g = d.next[0], day = String(d.gameDate || '').slice(0, 10);
    if (!day || String(g.date || '').slice(0, 10) !== day) return;
    var lm = d.liveMatch && d.liveMatch.match, key = (Y.careerKey ? Y.careerKey(d, 'mdp') + '.' : 'yagobi.mdp.' + (d.club || '') + '|') + g.date + '|' + g.opp; if (lsGet(key)) return;
    // Never open a pregame programme after kickoff.
    var lmd = d.lastMatch, ours = function (m) { return !!m && (String(m.date || '').slice(0, 10) === day || ((m.home === g.opp || m.away === g.opp) && !m.date)); },
      played = (lm && (lm.live || ((lm.done || (lm.minute || 0) > 0) && ours(lm)))) || (lmd && lmd.done && String(lmd.date || '').slice(0, 10) === day);
    if (played) { lsSet(key, 'ko'); return; }
    if (navigator.webdriver && !/[?&]md=1/.test(location.search)) return;
    var big = null; try { big = Y.bigMatchOf ? Y.bigMatchOf(d) : null; } catch (e) { }
    if (big && big.days > 0) big = null;   // kickoff-one-v1: a big match TODAY rides on the programme as a banner (the 특집 card itself came D-n)
    if (Y.pledge && Y.pledge.pending && Y.pledge.pending(d)) return;   // 개막전: the pledge press conference comes first (mod-pledge)
    if ((Y.popBusy && Y.popBusy()) || document.querySelector('.tw-ov, .celebrate, .modal.on, .diag-ov, #ysk-settle, .wn-ov, .bmp, #md-prog, #pl-ov, .pms, .celebrate .pm-bar, #ysk-settle .pm-bar')) return;   // try again next tick · pop-gate-v1
    lsSet(key, '1');
    var on = Y.popOn ? Y.popOn('program') : true;
    if(on && !tempoFast() && !Y.autoPop(d))return Y.noteOut('📜','오늘 경기',g.opp+'전 · 매치센터에서 보기','game');
    if (!on || tempoFast()) { var sk = stake(d, g), n = records(d, g).length; try { Y.toast('📜', '오늘 경기 · vs ' + g.opp + (sk ? ' · ' + sk.txt : ''), n ? '🎯 걸린 기록 ' + n + '개' : '', false); } catch (e) { } return; }
    if (big) try { localStorage.setItem('yagobi.bm.' + (d.club || '') + '|' + big.g.date + '|' + big.g.opp, '1'); } catch (e) { }
    M.program(d);
  };
  setInterval(function () { if (document.hidden) return; try { M.tick(dat()); } catch (e) { } }, 4000);   /* cons-tick-v1 */

  // ── styles (no loops: a level change fades once; the clutch frame is still) ──
  var CSS = ''
    + '.md-strip{grid-column:1/-1;justify-self:center;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px;position:relative;z-index:2;font-size:12px}'
    + '.md-strip>span{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;background:rgba(0,0,0,.34);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);color:var(--uin38, #e6ebf2);white-space:nowrap}'
    + '.md-cr .bars{display:inline-flex;align-items:flex-end;gap:2px;height:12px}.md-cr .bars i{width:4px;border-radius:1px;background:rgba(255,255,255,.16);transition:background .3s}'
    + '.md-cr .bars i:nth-child(1){height:3px}.md-cr .bars i:nth-child(2){height:5px}.md-cr .bars i:nth-child(3){height:7px}.md-cr .bars i:nth-child(4){height:9px}.md-cr .bars i:nth-child(5){height:12px}'
    + '.md-cr1 .md-cr .bars i.on{background:var(--uin25, #7d8796)}.md-cr2 .md-cr .bars i.on{background:var(--uic9_14_1, #6aa0ff)}.md-cr3 .md-cr .bars i.on{background:var(--uic3_16_1, #f5b93a)}.md-cr4 .md-cr .bars i.on{background:var(--uic1_15_2, #ff7a3c)}.md-cr5 .md-cr .bars i.on{background:var(--uic1_13_2, #ff3d3d)}'
    + '.md-cr small{color:var(--uin27, #8b95a3);font-size:11px}.md-cr5 .md-cr b{color:var(--uic1_15_1, #ff8a7a)}.md-cr4 .md-cr b{color:var(--uic2_17_1, #ffb27a)}'
    + '.md-rc b{color:var(--uic3_18_1, #f5d36a)}.md-rc i{font-style:normal;font-size:11px;opacity:.38;filter:grayscale(1)}.md-rc i.on{opacity:.8;filter:none}.md-rc i.ok{opacity:1;filter:none;text-shadow:0 0 6px rgba(var(--uic3_18_1r, 245, 211, 106), .8)}.md-rc.got{box-shadow:inset 0 0 0 1px rgba(var(--uic3_18_1r, 245, 211, 106), .55)!important}'
    + '.md-cl{gap:10px!important;box-shadow:inset 0 0 0 1px rgba(var(--uic3_16_1r, 245, 185, 58), .6)!important;background:rgba(var(--uin9r, 40, 28, 4), .6)!important}.md-cl em{font-style:normal;font-weight:900;font-size:10px;letter-spacing:1.6px;color:var(--uin7, #1a1200);background:var(--uic3_16_1, #f5b93a);border-radius:4px;padding:1px 6px}'
    + '.md-cl b{font-weight:800}.md-cl b.g{color:var(--uic5_16_2, #5ee08a)}.md-cl b.r{color:var(--uic1_15_2, #ff7a6e)}.md-cl u{text-decoration:none;font-size:10px;margin-left:2px}.md-cl u.up{color:var(--uic5_16_2, #5ee08a)}.md-cl u.dn{color:var(--uic1_15_2, #ff7a6e)}'
    + '.mtc-sb.md-clutch .bx{box-shadow:0 0 0 2px #f5b93a,0 0 18px rgba(245,185,58,.35)!important;transition:box-shadow .6s}'
    // the programme
    + '.mp-ov{position:fixed;inset:0;z-index:9000;background:rgba(var(--uin5r, 5, 7, 11), .72);display:flex;align-items:center;justify-content:center;padding:16px}'
    + '.mp{width:min(1180px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--uin7, #0f131a);border:1px solid rgba(255,255,255,.08);border-radius:16px;box-shadow:0 30px 80px rgba(0,0,0,.6);color:var(--uin38, #e6ebf2);padding:16px;display:flex;flex-direction:column;gap:12px;animation:mpIn .25s ease-out}'
    + '@keyframes mpIn{from{opacity:0;transform:translateY(8px)}}'
    + '.mp-f{display:flex;gap:3px;flex-direction:row!important;margin-left:auto}.mp-t.op .mp-f{margin-left:0;margin-right:auto}'
    + '.mp-f i,.mp-h2h i,.mp-calls i{font-style:normal;font-size:11px;font-weight:800;min-width:20px;height:20px;padding:0 5px;border-radius:5px;display:inline-flex;align-items:center;justify-content:center;color:#fff}.fw{background:var(--uic5_13_1, #22a55a)}.fd{background:var(--uin20, #5b6472)}.fl{background:var(--uic1_12_2, #d9443a)}'
    + '.mp-tz{display:grid;grid-template-columns:104px minmax(0,1fr) auto;gap:16px;align-items:center;width:100%;margin:0 0 10px;padding:11px 16px;border:0;border-radius:10px;background:var(--uin38, #f3eee2);color:var(--uin9, #1f1a14);text-align:left;cursor:pointer;font:inherit}.mp-tz:hover,.mp-tz:focus-visible{box-shadow:0 0 0 2px var(--acc, var(--uic3_16_1, #f2b134));outline:0}.mp-tz .mp-th{display:block;height:70px;background:var(--uin39, #fffaf0);border:1px solid var(--uin32, #c9bfa8);padding:5px 7px;box-shadow:2px 3px 0 rgba(0,0,0,.18);transform:rotate(-2deg)}.mp-tz .mp-th i{display:block;font-style:normal}.mp-tz .mp-th .mh{font:900 9px Georgia,serif;text-align:center;letter-spacing:.06em;border-bottom:1.5px solid var(--uin9, #1f1a14);padding-bottom:2px;color:var(--uin9, #1f1a14)}.mp-tz .mp-th .hl{font:800 9px/1.2 \'Noto Serif KR\',serif;margin:4px 0 3px;color:var(--uin9, #1f1a14);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp-tz .mp-th .ln{height:3px;background:var(--uin34, #d7cfbd);margin:3px 0}.mp-tz .mp-th .ln.s{width:70%}.mp-tz .mp-tzt{min-width:0}.mp-tz small{display:block;font-size:11.5px;font-weight:800;color:var(--uic2_10_1, #8a5300);letter-spacing:.02em}.mp-tz b{display:block;margin:2px 0 3px;font:900 19px/1.3 \'Noto Serif KR\',Georgia,serif;color:var(--uin9, #1f1a14);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mp-tz em{display:block;font-style:normal;font-size:13px;color:var(--uin15, #4a4236);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mp-tz .mp-go{background:var(--uin9, #1f1a14);color:var(--uin38, #f3eee2);font-weight:800;font-size:14px;padding:10px 15px;border-radius:8px;white-space:nowrap}@media (max-width:900px){.mp-tz{grid-template-columns:minmax(0,1fr) auto}.mp-tz .mp-th{display:none}}.mp-x{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin:0 0 10px;padding:8px 12px;border-radius:10px;background:var(--uin9, #151a23);border:1px solid rgba(255,255,255,.07);font-size:13px;color:var(--uin35, #cfd6e0)}.mp-x .mp-big{color:var(--uic3_18_1, #f5d36a)}.mp-x .mp-big b{font-weight:800}.mp-x .mp-big+button{margin-right:auto}.mp-x .mp-np{color:var(--uin35, #cfd6e0)}'
    + '.mp-h2h,.mp-calls{display:flex;gap:5px;flex-wrap:wrap}.mp-who{display:grid;grid-template-columns:62px 1fr auto auto;align-items:center;gap:8px;padding:7px 10px;border-radius:9px;background:rgba(255,255,255,.03);font-size:13px}.mp-who em{font-style:normal;color:var(--uin29, #9aa5b4);font-size:11.5px}.mp-who b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp-who span{font-weight:800;color:var(--uic3_18_1, #f5d36a)}.mp-who small{color:var(--uin23, #6d7684);font-size:11px}'
    + '.mp-rec{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06)}.mp-rec.top{border-color:rgba(var(--uic3_16_1r, 245, 185, 58), .5);background:linear-gradient(90deg,rgba(var(--uic3_16_1r, 245, 185, 58), .1),transparent)}.mp-rec em{font-style:normal;font-size:18px}.mp-rec span{display:flex;flex-direction:column;align-items:flex-start;text-align:left;flex:1;min-width:0}.mp-rec b{font-size:13.5px}.mp-rec small{color:var(--uin27, #8b95a3);font-size:11.5px}'
    + '.mp.mp-wy{width:min(1500px,100%);flex-direction:row;align-items:flex-start}.mp-l{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:12px}.mp-ybs{flex:0 0 300px;box-sizing:border-box;position:sticky;top:0;padding:12px 13px!important;border-radius:12px;border:1.5px solid rgba(46,204,113,.5);background:linear-gradient(180deg,rgba(46,204,113,.07),var(--uin8, #131820) 40%)}.mp-ybs .fpt-box{margin:0!important;padding:0!important;border:0!important;background:none!important}.mp-ybs .fpt-box+.fpt-box{margin-top:12px!important;padding-top:12px!important;border-top:1px solid rgba(255,255,255,.08)!important}.mp-ybs .fpt-hd small{font-size:14px!important;font-weight:800;color:var(--uin38, #e6ebf2)!important}.mp-ybs .ybx-6r{margin:2px 0 8px!important;line-height:1.45}.mp-ybs .fpt-fx{padding:6px 0!important}.ybx-mdl{margin-top:10px;font-size:11px;color:var(--uin27, #8b95a3);text-align:center}@media (max-width:1250px){.mp.mp-wy{flex-direction:column;align-items:stretch}.mp-ybs{flex:none;position:static}}'
    + '.mp-no{color:var(--uin23, #6d7684);font-size:12px;margin:4px 0}.mp-ft{display:flex;justify-content:space-between;align-items:center;gap:10px}.mp-ft small{color:var(--uin23, #6d7684);font-size:11.5px}.mp-ft kbd{margin-left:6px;font:700 10.5px inherit;padding:1px 6px;border-radius:4px;background:rgba(0,0,0,.3)}'
    // the 비서 score bet: own score with − / + (app.js ccBetHtml)
    + '.cc-bet .cb-own{display:flex;align-items:center;gap:8px;margin-top:6px}.cc-bet .cb-own small{color:var(--muted,var(--uin27, #8b95a3));font-size:11.5px}'
    + '.cc-bet .cb-step{display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:999px;border:1px solid var(--line,rgba(255,255,255,.12));cursor:pointer}.cc-bet .cb-step.on{border-color:var(--acc,var(--uic3_17_1, #f2c14e));box-shadow:0 0 0 1px var(--acc,var(--uic3_17_1, #f2c14e)) inset}'
    + '.cc-bet .cb-step button{font:inherit;font-size:14px;font-weight:800;width:24px;height:24px;border-radius:50%;border:0;background:rgba(255,255,255,.06);color:var(--ink,var(--uin38, #e6ebf2));cursor:pointer;line-height:1}.cc-bet .cb-step button:hover{background:rgba(255,255,255,.14)}'
    + '.cc-bet .cb-step b{min-width:18px;text-align:center;font-size:15px;font-weight:900;font-variant-numeric:tabular-nums}.cc-bet .cb-step i{font-style:normal;color:var(--muted,var(--uin27, #8b95a3));font-weight:800}'
    // the dashboard's match-day card: fold button + the folded line (app.js matchdayCard)
    + '.mday .md-foldb{margin-left:auto;flex:none;font-size:11.5px;padding:3px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:var(--uin34, #c9d1db);cursor:pointer}.mday .md-foldb:hover{background:rgba(255,255,255,.09)}'
    + '.mday.md-folded{padding-bottom:10px}.md-fl{display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:13px;color:var(--uin34, #c9d1db);margin-top:4px}.md-fl b{font-weight:800}'
    + '.md-fif{display:inline-flex;gap:6px}.md-fif b{padding:2px 8px;border-radius:6px;font-size:12px}.md-fif .w{background:rgba(var(--uic5_13_1r, 34, 165, 90), .18);color:var(--uic5_16_2, #5ee08a)}.md-fif .d{background:rgba(255,255,255,.07);color:var(--uin34, #c9d1db)}.md-fif .l{background:rgba(var(--uic1_12_2r, 217, 68, 58), .18);color:var(--uic1_15_1, #ff8a7a)}'
    + '@media (max-width:900px){.mp-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.mp-body{grid-template-columns:1fr}.mp-hd{grid-template-columns:1fr;text-align:center}.mp-t,.mp-t.op{flex-direction:row;text-align:left}}';
  // kick-poster-v1: the match-day sheet's own look (all under .mp.mpk)
  CSS += ".mp.mpk{--mk-us:var(--club-acc,#d9443a);--mk-op:#3f7fe0;--mk-gold:var(--uic3_16_1,#f5b93a);--mk-card:var(--uin9,#151a23);--mk-in:rgba(255,255,255,.045);--mk-dim:var(--uin29,#9aa5b4);--mk-good:var(--uic5_16_2,#5ee08a);--mk-bad:var(--uic1_15_2,#ff7a6e)}.mp.mpk.mp-wy{align-items:stretch}.mp.mpk:not(.mp-wy)>.mp-l{width:100%}.mpk i,.mpk em{font-style:normal}.mpk-hero{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;min-height:188px;border-radius:12px;overflow:hidden;border-top:3px solid var(--mk-gold);background:linear-gradient(100deg,color-mix(in srgb,var(--mk-a) 58%,#101116),color-mix(in srgb,var(--mk-a) 10%,#101116) 36%,#101116 50%,color-mix(in srgb,var(--mk-b) 10%,#101116) 64%,color-mix(in srgb,var(--mk-b) 56%,#101116));--mk-a:var(--mk-us);--mk-b:var(--mk-op)}.mpk-hero:has(>.mpk-side.op:first-child){--mk-a:var(--mk-op);--mk-b:var(--mk-us)}.mpk-hero:before{content:\"\";position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 34px,rgba(255,255,255,.022) 34px 68px);pointer-events:none}.mpk-side{position:relative;display:flex;align-items:center;gap:18px;padding:18px 26px;min-width:0;color:#fff}.mpk-side:last-child{flex-direction:row-reverse;text-align:right}.mpk-crest{flex:none;width:104px;height:104px;border-radius:18px;display:grid;place-items:center;background:rgba(0,0,0,.28);box-shadow:0 10px 28px rgba(0,0,0,.45),inset 0 0 0 1.5px rgba(255,255,255,.16)}.mpk-crest .logo{width:78px;height:78px;object-fit:contain}.mpk-side>div{min-width:0}.mpk-side h2{margin:0;font-size:32px;font-weight:900;letter-spacing:-.03em;line-height:1.08;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mpk-side p{margin:5px 0 9px;font-size:14.5px;font-weight:600;color:#dcd9d0}.mpk-side p b{font-size:21px;font-weight:900;color:#fff}.mpk-side .mp-f{margin:0;gap:4px;align-items:center}.mpk-side:last-child .mp-f{justify-content:flex-end}.mpk-side .mp-f i{min-width:23px;height:23px;font-size:12px}.mpk-side .mp-f span{font-size:12.5px;font-weight:700;color:#e9e6de;margin:0 4px 0 6px;white-space:nowrap}.mpk-mid{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;padding:12px 8px;color:#fff}.mpk-tag{background:var(--mk-gold);color:#17130a;font-weight:900;padding:4px 16px;transform:skewX(-12deg);font-size:12.5px;letter-spacing:.06em;white-space:nowrap}.mpk-tag i{display:block;transform:skewX(12deg)}.mpk-vs{font-size:44px;font-weight:900;letter-spacing:-.02em;line-height:1.05;white-space:nowrap}#md-prog .mpk .mpk-vs small{font-size:16px;color:var(--mk-gold);font-weight:800;margin:0 12px;vertical-align:8px}.mpk-hl{font-size:18px;font-weight:800}#md-prog .mpk .mpk-mid em{font-size:12.5px;color:#c9c5ba}.mpk-final .mpk-hero{border-top-width:5px;background:radial-gradient(ellipse at 50% -20%,rgba(245,185,58,.5),transparent 55%),linear-gradient(100deg,color-mix(in srgb,var(--mk-a) 58%,#101116),#15120a 45%,#15120a 55%,color-mix(in srgb,var(--mk-b) 56%,#101116))}.mpk-cupi{filter:drop-shadow(0 0 16px rgba(245,185,58,.8))}.mpk-derby .mpk-tag,.mpk-big .mpk-hl{color:var(--mk-gold)}.mpk-derby .mpk-hl{color:#ff8d7e}.mpk .mp-tz{margin:0;padding:8px 14px;grid-template-columns:auto minmax(0,1fr) auto}.mpk .mp-tz .mp-th{height:46px;width:74px;padding:4px 6px}.mpk .mp-tz .mp-th .ln{display:none}.mpk .mp-tz em{display:none}.mpk-row{display:grid;gap:12px}.mpk-row.a{grid-template-columns:1.1fr 1fr 1.05fr}.mpk-row.b{grid-template-columns:1fr 1.5fr}.mpk-col{display:grid;gap:12px;grid-template-rows:auto 1fr;min-width:0}.mpk-col>:only-child{grid-row:1/-1}.mpk-p{min-width:0;padding:0 14px 13px;border-radius:10px;background:var(--mk-card);border:1px solid rgba(255,255,255,.08)}.mpk-p>h3{display:flex;align-items:baseline;gap:8px;margin:0 -14px 11px;padding:9px 14px;font-size:14px;font-weight:800;border-left:4px solid var(--mk-gold);border-radius:10px 10px 0 0;background:linear-gradient(90deg,rgba(245,185,58,.16),transparent 70%);color:var(--uin38,#e6ebf2)}#md-prog .mpk .mpk-p>h3 small{margin-left:auto;font-size:12px;font-weight:500;color:var(--mk-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mpk-p.hot{border-color:rgba(245,185,58,.4);background:linear-gradient(180deg,rgba(245,185,58,.09),var(--mk-card) 60%)}.mpk-p.alert{border-color:rgba(255,122,110,.5)}.mpk-p.alert>h3{border-left-color:var(--mk-bad);background:linear-gradient(90deg,rgba(255,122,110,.2),transparent 70%)}.mpk-lad{display:grid;gap:6px}.mpk-lad>div{display:grid;grid-template-columns:50px 66px minmax(0,1fr);align-items:center;gap:10px;padding:8px 10px;border-radius:8px;background:var(--mk-in)}.mpk-lad>div.c2{grid-template-columns:50px minmax(0,1fr)}.mpk-lad>div.c3 b{font-size:22px}#md-prog .mpk .mpk-lad em{font-size:13px;font-weight:700;color:var(--mk-dim)}.mpk-lad b{font-size:26px;font-weight:900;line-height:1;white-space:nowrap}#md-prog .mpk .mpk-lad b small{font-size:13px;font-weight:700}.mpk-lad span{font-size:12.5px;line-height:1.4;color:var(--mk-dim)}.mpk-lad u{text-decoration:none;font-weight:800;color:var(--uin38,#e6ebf2)}.mpk-lad .w{background:linear-gradient(90deg,rgba(94,224,138,.2),var(--mk-in) 70%)}.mpk-lad .w b{color:var(--mk-good)}.mpk-lad .l{background:linear-gradient(90deg,rgba(255,122,110,.18),var(--mk-in) 70%)}.mpk-lad .l b{color:var(--mk-bad)}.mpk-z{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:4px;font-size:11px;font-weight:800;background:var(--mk-gold);color:#17130a;white-space:nowrap}.mpk-z.bad{background:var(--mk-bad)}.mpk-sub{margin:11px 0 6px;font-size:12px;font-weight:700;color:var(--mk-dim)}.mpk-note{margin:8px 0 0;font-size:12px;color:var(--mk-dim)}.mpk-no{margin:0;padding:10px;border-radius:8px;background:var(--mk-in);font-size:13px;color:var(--mk-dim)}.mpk-run{display:flex;gap:6px;align-items:center}.mpk-run.eq{margin-top:8px}.mpk-run>div{flex:1 1 0;min-width:0;padding:6px 9px;border-radius:8px;background:var(--mk-in)}.mpk-run b{display:block;font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#md-prog .mpk .mpk-run small{display:block;font-size:11.5px;color:var(--mk-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mpk-run>div.now{box-shadow:inset 0 0 0 1.5px var(--mk-gold)}.mpk-run>i{flex:none;font-size:11px;color:var(--mk-dim)}.mpk-run>i.hot{color:var(--mk-bad);font-weight:800}.mpk-fx{display:grid;gap:6px}.mpk-fx>div{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center;padding:7px 10px;border-radius:8px;background:var(--mk-in);font-size:13px}.mpk-fx span{display:flex;gap:6px;align-items:baseline;min-width:0}.mpk-fx span:last-child{justify-content:flex-end}.mpk-fx b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mpk-fx b.k{font-weight:800;color:var(--mk-gold)}#md-prog .mpk .mpk-fx small{flex:none;font-size:11.5px;color:var(--mk-dim)}.mpk-fx>div>i{font-size:11.5px;font-weight:800;color:var(--mk-dim)}.mpk-tb{display:grid;gap:4px}.mpk-tb>div{display:grid;grid-template-columns:26px minmax(0,1fr) auto 38px;gap:8px;align-items:center;padding:6px 10px;border-radius:8px;background:var(--mk-in);font-size:13px}#md-prog .mpk .mpk-tb em{font-weight:800;color:var(--mk-dim)}.mpk-tb b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#md-prog .mpk .mpk-tb b small{margin-left:6px;font-size:11px;font-weight:700;color:var(--mk-gold)}.mpk-tb span{font-weight:700}.mpk-tb i{text-align:right;font-size:12px;color:var(--mk-dim)}.mpk-tb .me{box-shadow:inset 0 0 0 1.5px var(--mk-gold)}.mpk-tb .me b{font-weight:800}.mpk-duel{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mpk-duel+.mpk-duel{margin-top:8px}.mpk-duel>:only-child{grid-column:1/-1}.mpk-man{--c:var(--mk-us);min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:1px;padding:13px;border-radius:9px;border-left:3px solid var(--c);background:linear-gradient(120deg,color-mix(in srgb,var(--c) 30%,transparent),var(--mk-in) 75%)}.mpk-man.op{--c:var(--mk-op)}#md-prog .mpk .mpk-man small{font-size:11.5px;font-weight:600;color:var(--mk-dim)}.mpk-man b{max-width:100%;font-size:16px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#md-prog .mpk .mpk-man em{font-size:30px;font-weight:900;line-height:1.1}.mpk-man em i{margin-left:4px;font-size:13px;font-weight:600;color:var(--mk-dim)}.mpk-man.sm{flex-direction:row;align-items:center;gap:9px;padding:8px 10px}.mpk-man.sm span{min-width:0}.mpk-man.sm b{display:block;font-size:13.5px}.mpk .mpk-face{flex:none;width:78px;height:78px;margin-bottom:7px;border-radius:50%;object-fit:cover;background:rgba(255,255,255,.08);box-shadow:0 0 0 2px var(--c,rgba(255,255,255,.25));overflow:hidden;display:inline-grid;place-items:center;font-weight:800;font-size:22px}.mpk .mpk-face.s{width:30px;height:30px;margin:0;font-size:11px;box-shadow:0 0 0 1.5px rgba(255,255,255,.22)}.mpk-al{display:grid;gap:6px}.mpk-al>div{display:flex;align-items:center;gap:9px;min-width:0;padding:7px 10px;border-radius:8px;background:var(--mk-in);font-size:13px}.mpk-al b{flex:none;font-weight:800;white-space:nowrap}.mpk-al span{min-width:0;color:var(--mk-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#md-prog .mpk .mpk-al em{margin-left:auto;flex:none;display:inline-flex;align-items:center;gap:6px;font-weight:800;white-space:nowrap}.mpk-al .who{flex-wrap:wrap;gap:6px 8px;padding-left:14px}.mpk-al .who span{margin-right:8px}.mpk-al .ys-mb{display:inline-block;width:54px;height:5px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}.mpk-al .ys-mb i{display:block;height:100%}.mpk-al .bd{color:var(--mk-bad)}.mpk-al .yc{color:var(--mk-gold)}.mpk-c{flex:none;padding:2px 8px;border-radius:5px;font-size:11.5px;font-weight:800}.mpk-c.r{background:rgba(255,122,110,.22);color:var(--mk-bad)}.mpk-c.y{background:rgba(245,185,58,.2);color:var(--mk-gold)}.mpk-c.g{background:rgba(94,224,138,.18);color:var(--mk-good)}.mpk-ok,.mpk-allok{margin:8px 0 0;padding:7px 10px;border-radius:8px;background:rgba(94,224,138,.09);border:1px dashed rgba(94,224,138,.35);color:var(--mk-good);font-size:12.5px;font-weight:600}.mpk-allok{margin:0;padding:14px 12px;font-size:15px;font-weight:800;border-style:solid}.mpk-cfg{margin-top:8px;font-size:12px;color:var(--mk-dim)}.mpk-cfg summary{cursor:pointer;width:max-content}.mpk-cfg label{display:inline-flex;align-items:center;gap:5px;margin:6px 14px 0 0}.mpk-rec{display:grid;gap:8px;grid-template-columns:repeat(3,minmax(0,1fr));height:calc(100% - 50px);min-height:120px}.mpk-rec.n1{grid-template-columns:1fr}.mpk-rec.n2{grid-template-columns:1fr 1fr}.mpk-rec>div{--c:var(--mk-gold);min-width:0;display:flex;flex-direction:column;justify-content:center;gap:2px;padding:12px 14px;border-radius:9px;background:var(--mk-in)}.mpk-rec>div.top{box-shadow:inset 0 0 0 1.5px rgba(245,185,58,.5);background:linear-gradient(120deg,rgba(245,185,58,.16),var(--mk-in) 70%)}#md-prog .mpk .mpk-rec em{font-size:40px;font-weight:900;line-height:1;color:var(--mk-gold)}.mpk-rec em i{margin-left:5px;font-size:14px;font-weight:700;color:var(--mk-dim)}.mpk-rec .mpk-face{width:46px;height:46px;margin-bottom:4px}#md-prog .mpk .mpk-rec .mpk-face+em{font-size:28px}.mpk-rec b{font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#md-prog .mpk .mpk-rec small{font-size:12px;color:var(--mk-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mpk-rec u{display:block;height:5px;margin-top:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}.mpk-rec u i{display:block;height:100%;background:var(--mk-gold)}.mpk-r{flex:0 0 300px;display:flex;flex-direction:column;gap:12px;min-width:0}.mpk-r .mp-ybs{flex:none;position:static}.mpk-go{display:grid;gap:8px;margin-top:auto}.mpk-go .primary{padding:18px 12px;font-size:19px;font-weight:900}.mpk-go .ghost{padding:10px}.mpk .mp-ft .mpk-go{display:flex;margin:0}.mpk .mp-ft .mpk-go .primary{padding:12px 24px;font-size:16px}@container (max-width:980px){.mpk-side{padding:14px 16px;gap:12px}.mpk-row.a{grid-template-columns:1fr 1fr}.mpk-row.a>.mpk-p:last-child{grid-column:1/-1}.mpk-side h2{font-size:22px}.mpk-crest{width:76px;height:76px}.mpk-crest .logo{width:58px;height:58px}.mpk-vs{font-size:34px}.mpk-hero{min-height:150px}}@media (max-width:1250px){.mpk-r{flex:none}}@container (max-width:700px){.mpk-row.a,.mpk-row.b{grid-template-columns:1fr}.mpk-side{padding:12px;gap:10px}.mpk-side h2{font-size:19px}.mpk-crest{width:54px;height:54px;border-radius:10px}.mpk-crest .logo{width:42px;height:42px}.mpk-vs{font-size:26px}#md-prog .mpk .mpk-vs small{margin:0 6px}.mpk-hl{font-size:14px}.mpk-rec{height:auto}}#md-prog .mp.mpk{height:auto!important}.mpk-p{display:flex;flex-direction:column}.mpk-p>.mpk-lad:first-of-type,.mpk-p>.mpk-duel:first-of-type,.mpk-p>.mpk-rec{flex:1 1 auto}.mpk-p.hot>.mpk-lad{grid-auto-rows:1fr}.mpk-rec{height:auto}.mpk-duel:first-of-type .mpk-man:not(.sm){justify-content:center}@container (max-width:980px){.mpk-row.a>.mpk-p:last-child .mpk-man:not(.sm){flex-direction:row;align-items:center;gap:12px;flex-wrap:wrap}.mpk-row.a>.mpk-p:last-child .mpk-face:not(.s){width:56px;height:56px;margin:0}}@media (max-height:1100px){.mp.mpk{padding:12px;gap:10px}.mp.mpk .mp-l{gap:10px}.mpk-row,.mpk-col{gap:10px}.mpk-hero{min-height:150px}.mpk-crest{width:84px;height:84px}.mpk-crest .logo{width:64px;height:64px}.mpk-side h2{font-size:28px}.mpk-vs{font-size:38px}.mpk-al{gap:4px}.mpk-al>div{padding:4px 10px}.mpk .mpk-face.s{width:26px;height:26px}.mpk-p>h3{margin-bottom:9px;padding:7px 14px}.mpk-p{padding-bottom:11px}.mpk .mpk-face{width:64px;height:64px}.mpk-rec{min-height:100px}.mpk-rec>div{padding:8px 14px}.mpk-rec .mpk-face{width:38px;height:38px}#md-prog .mpk .mpk-rec em{font-size:32px}}.mp.mpk>.mp-l{container-type:inline-size}.mpk-go{position:sticky;bottom:0;padding-top:8px;background:linear-gradient(transparent,var(--uin7,#0f131a) 30%)}.mpk .mp-ft .mpk-go{position:static;padding:0;background:none}";
  if (!document.getElementById('md-css')) { var st = document.createElement('style'); st.id = 'md-css'; st.textContent = CSS; document.head.appendChild(st); }
})();
