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
      return { k: 'mdclutch', cls: 'half', title: '⏱ 클러치 타임', text: min + "' 지금이 승부처예요. " + (C.up !== C.now && C.dn !== C.now ? '이대로면 ' + C.now + '위, 한 골 넣으면 ' + C.up + '위' + z + ', 먹히면 ' + C.dn + '위예요.' : C.up !== C.now ? '한 골 넣으면 ' + C.up + '위' + z + '예요. 먹혀도 ' + C.now + '위는 지켜요.' : C.dn !== C.now ? '먹히면 ' + C.dn + '위로 내려가요. 넣어도 ' + C.now + '위 그대로예요.' : '어떻게 끝나도 ' + C.now + '위예요.') }; }   // rank-say-v1: no '한 골 넣으면 1위' when that is already the place
    return null;
  };
  // the report after the match: what today's records came to (used by the coach card / anyone who asks)
  M.report = function (d, m) { try { var L = liveCtx(d, m), S = mst(d, m, L); return (S.recs || []).map(function (r) { return { ic: r.ic, t: r.t, s: recState(r, L, true) }; }); } catch (e) { return []; } };

  // ══ 📜 매치데이 프로그램 ══
  function formChips(f) { return String(f || '').slice(-5).split('').map(function (c) { var k = c === 'W' || c === '승' ? 'w' : c === 'D' || c === '무' ? 'd' : c === 'L' || c === '패' ? 'l' : ''; return k ? '<i class="f' + k + '">' + (k === 'w' ? '승' : k === 'd' ? '무' : '패') + '</i>' : ''; }).join(''); }
  function per(r, k) { return r && r.played ? (r[k] || 0) / r.played : null; }
  // mp-split-v1 (jacob 12-12 '이 표도 좀더 보기쉽게'): one split bar per row on a shared scale, so 2.19 vs 1.62 reads as a real gap;
  // the better side is solid with a bright number, the other side steps back; 실점 says it counts the other way
  function bar(lab, a, b, fmt, lowGood) {
    if (a == null || b == null) return ''; var ea = lowGood ? 1 / Math.max(a, 0.05) : Math.max(a, 0), eb = lowGood ? 1 / Math.max(b, 0.05) : Math.max(b, 0), tot = ea + eb;
    var sh = tot > 0 ? ea / tot * 100 : 50, tie = Math.abs(a - b) < 1e-9, win = tie ? 0 : (lowGood ? a < b : a > b) ? 1 : 2;
    sh = Math.max(8, Math.min(92, sh));
    return '<div class="mp-bar mps' + (tie ? ' mps-t0' : win === 1 ? ' mps-wl' : ' mps-wr') + '"><b class="' + (win !== 2 ? 'hi' : '') + '">' + fmt(a) + '</b>'
      + '<div class="mps-c"><em>' + lab + (lowGood ? '<small>적을수록 좋아요</small>' : '') + '</em><span class="mps-t"><i class="l" style="width:' + sh.toFixed(1) + '%"></i><i class="r"></i></span></div>'
      + '<b class="' + (win !== 1 ? 'hi' : '') + '">' + fmt(b) + '</b></div>';
  }
  function stake(d, g) {
    if (!isLeague(d, g.comp, g) || !me(d) || (+me(d).played || 0) < 6) return null;   // swing-early-v1
    var cur = me(d).pos, w = posIf(d, 3, 1, 1), l = posIf(d, 0, -1, 0), T = d.table || [];
    var above = T.filter(function (r) { return r.pos === w; })[0], my = me(d);
    var so = Y.sameOut ? Y.sameOut(d, [w + '위', l + '위']) : null; if (so) return { txt: '결과와 상관없이 ' + w + '위' + (w === cur ? ' 유지' : ''), sub: so.sure || '오늘 결과로 순위는 안 바뀌어요', same: 1 };   // same-out-v1
    var txt = w < cur ? '이기면 ' + w + '위' + (zoneName(zoneOf(d, w)) && zoneName(zoneOf(d, w)) !== zoneName(zoneOf(d, cur)) ? ' · ' + zoneName(zoneOf(d, w)) : '') : '이기면 ' + w + '위 유지';
    if (above && w !== cur && above.team && !above.mine) { var gap = (above.points || 0) - ((my.points || 0) + 3); if (gap >= 0 && gap <= 3) txt = '이기면 ' + w + '위 ' + esc(above.team) + '와 ' + gap + '점 차'; }
    return { txt: txt, sub: '지면 ' + l + '위까지' + (zoneName(zoneOf(d, l)) === '강등권' ? ' · 강등권' : '') };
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
    var tz = ''; if (P && P.build) { try { var B = P.build(d, g); if (B && B.headline) tz = '<button type="button" class="mp-tz' + (spc ? ' ysk-pspec' : '') + '" data-mppaper="1" title="오늘 신문 펼치기"><span class="mp-th" aria-hidden="true"><i class="mh">' + (spc ? '특별판' : '경기 당일') + '</i><i class="hl">' + esc(tag || '오늘 신문') + '</i><i class="ln"></i><i class="ln"></i><i class="ln s"></i></span><span class="mp-tzt"><small>📰 ' + (spc ? '특별판' : '오늘 신문') + (tag ? ' · ' + esc(tag) : '') + (spc && std ? ' · ' + esc(std) + ' 독자 여러분께' : '') + '</small><b>' + esc(B.headline) + '</b>' + (B.sub ? '<em>' + esc(B.sub) + '</em>' : '') + '</span><span class="mp-go">신문 펼치기 →</span></button>'; } catch (e) { tz = ''; } }
    if (tz && !bm) return tz;
    return (tz ? tz : '') + '<div class="mp-x">' + (bm ? '<span class="mp-big">' + bm.kind[0] + ' <b>' + esc(bm.kind[1]) + '</b> 특집</span><button type="button" class="ghost sm" data-mpbig="1">특집 보기</button>' : '')
      + (P && !tz ? '<span class="mp-np">📰 ' + esc(tag || '오늘 신문') + '</span><button type="button" class="ghost sm" data-mppaper="1">신문 펼치기</button>' : '') + '</div>';
  }
  function progHtml(d, g) {
    var my = me(d), op = row(d, g.opp), st = d.status || {}, R = d.records || {}, H = g.home, mt = g.meetings || [];
    var w = mt.filter(function (x) { return x.res === 'W'; }).length, dr = mt.filter(function (x) { return x.res === 'D'; }).length, l = mt.filter(function (x) { return x.res === 'L'; }).length;
    var odds = null; try { odds = Y.matchOdds(Y.strengths(d), Y.myTeamName(d), g.opp, g.home); } catch (e) { }
    var calls = []; try { calls = Y.punditCalls(d, g) || []; } catch (e) { }
    var sk = stake(d, g), recs = records(d, g), md = my ? (my.played || 0) + 1 : 0;
    var side = function (mine) {
      var r = mine ? my : op, nm = mine ? (d.club || '우리') : g.opp, lg = mine ? (d.hasCrest ? '<img class="logo" src="/img/crest" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="logo"></i>') : Y.clubLogo(g.logo);
      return '<div class="mp-t' + (mine ? '' : ' op') + '">' + lg + '<span><b>' + esc(nm) + '</b><small>' + (r ? r.pos + '위 · ' + r.points + '점 · ' : '') + ((mine ? H : !H) ? '홈' : '원정') + '</small></span><span class="mp-f">' + formChips(r ? r.form : mine ? st.form : '') + '</span></div>';
    };
    var hm = mine2(R, H);
    function mine2(R, H) { var x = H ? R.home : R.away; return x && x.played ? (x.won * 3 + x.drawn) / x.played : null; }
    var cards = [
      ['오늘 걸린 것', sk ? sk.txt : (odds ? '승리 확률 ' + Math.round(odds.win * 100) + '%' : esc(g.comp || '')), sk ? sk.sub : '', 'gold'],
      ['상대 전적', mt.length ? w + '승 ' + dr + '무 ' + l + '패' : '첫 만남', mt.length ? '지난번 ' + (mt[0].home ? '홈 ' : '원정 ') + mt[0].gf + '-' + mt[0].ga : '야고비 기록 기준', ''],
      ['승리 확률', odds ? Math.round(odds.win * 100) + '%' : '–', odds ? '무 ' + Math.round(odds.draw * 100) + '% · 패 ' + Math.round(odds.loss * 100) + '% · 유력 ' + esc(odds.score) : '', ''],
      (function () { var P = null; try { P = Y.pledge && Y.pledge.state && Y.pledge.state(); } catch (e) { } var c = P && P.cur; if (!c || !c.locked || !c.list || !c.list.length) return null;
        var ok = c.list.filter(function (p) { var g = Y.pledge.prog(p); return g && (g.state === 'ok' || g.state === 'on'); }).length; return ['🤝 감독 공약', '순항 · 달성 ' + ok + ' / ' + c.list.length, c.list.map(function (p) { return p.t; }).join(' · '), '']; })() ||
      [(H ? '홈' : '원정') + ' 성적', hm != null ? num(hm, 2) + '점/경기' : '–', (function () { var x = H ? R.home : R.away; return x && x.played ? x.won + '승 ' + x.drawn + '무 ' + x.lost + '패 · 무실점 ' + (x.cleanSheets || 0) : ''; })(), '']
    ];
    var f1 = function (v) { return num(v, 2); }, fp = function (v) { return num(v, 1); };
    var fpts = function (f) { var s = String(f || '').slice(-5), t = 0; for (var i = 0; i < s.length; i++) t += s[i] === 'W' ? 3 : s[i] === 'D' ? 1 : 0; return s.length ? t : null; };
    var bars = bar('경기당 득점', per(my, 'gf'), per(op, 'gf'), f1) + bar('경기당 실점', per(my, 'ga'), per(op, 'ga'), f1, true) + bar('경기당 승점', per(my, 'points'), per(op, 'points'), f1) + bar('최근 5경기 승점', fpts(my && my.form), fpts(op && op.form), fp) + bar('승률', my && my.played ? my.won / my.played * 100 : null, op && op.played ? op.won / op.played * 100 : null, function (v) { return Math.round(v) + '%'; });
    var sq = (d.squad || []).filter(function (p) { return !p.injured && (p.apps || 0) > 0; }), top = function (k) { return sq.slice().sort(function (a, b) { return (b[k] || 0) - (a[k] || 0); })[0]; };
    var tg = top('goals'), ta = top('assists'), tr = sq.filter(function (p) { return (p.apps || 0) >= 3; }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); })[0];
    var who = [[tg, '⚽ 득점', tg && tg.goals + '골'], [ta, '🅰️ 도움', ta && ta.assists + '도움'], [tr, '⭐ 평점', tr && num(tr.rating, 2)]].filter(function (x) { return x[0] && x[2] && !/^0/.test(String(x[2])); });
    var ybs = ''; try { var yf = Y.mods.fanchat; ybs = yf && yf.ybMine ? yf.ybMine(d) : ''; if (!yf && Y.loadMod && !M.fcLd) { M.fcLd = 1; Y.loadMod('fanchat', function () { });   /* md-fc-v2 (PC 225 D4: the first programme closed itself ~3 s after opening): load only, no redraw; the column shows from the next open */ } } catch (e) { ybs = ''; }   // md-fc-v1: the YagoBet column no longer depends on another screen having loaded the coin module first (방송 패널 원래처럼 default)
    return '<div class="mp-ov" id="md-prog" role="dialog" aria-label="매치데이 프로그램"><div class="mp' + (ybs ? ' mp-wy' : '') + '">' + (ybs ? '<div class="mp-l">' : '')
      + '<div class="mp-hd">' + side(true) + '<div class="mp-mid"><small>MATCH DAY' + (md && isLeague(d, g.comp, g) ? ' ' + md : '') + ' · ' + esc(g.comp || '') + '</small><b>' + esc(String(g.date || '').slice(5).replace('-', '.')) + '</b><em>' + (H ? '홈' : '원정') + ' 경기' + (d.crowd && H && d.crowd.average ? ' · 평균 관중 ' + num(d.crowd.average) : '') + '</em></div>' + side(false) + '</div>'
      + kickExtra(d, g)
      + '<div class="mp-cards">' + cards.map(function (c) { return '<div class="' + c[3] + '"><small>' + c[0] + '</small><b>' + c[1] + '</b>' + (c[2] ? '<em>' + c[2] + '</em>' : '') + '</div>'; }).join('') + '</div>'
      + (function () { try { return Y.mods.sched && Y.mods.sched.oneHtml ? Y.mods.sched.oneHtml(d) : ''; } catch (e) { return ''; } })()   // one-sheet-v1: 경기 전 점검 inside this one sheet
      + '<div class="mp-body"><section><h4><span>' + esc(d.club || '우리') + '</span><small>이번 시즌 리그</small><span class="op">' + esc(g.opp) + '</span></h4>' + (bars || '<p class="mp-no">상대 리그 기록이 없어요 (다른 리그 팀)</p>')
      + (mt.length ? '<h5>맞대결 최근 ' + Math.min(5, mt.length) + '번</h5><div class="mp-h2h">' + mt.slice(0, 5).map(function (x) { return '<i class="f' + String(x.res || '').toLowerCase() + '">' + (x.home ? '홈 ' : '원정 ') + x.gf + '-' + x.ga + '</i>'; }).join('') + '</div>' : '') + '</section>'
      + '<section><h4><span>🌟 우리 쪽 주목할 선수</span></h4>' + (who.length ? who.map(function (x) { var p = x[0]; return '<div class="mp-who"><em>' + x[1] + '</em><b>' + esc(clean(p.name)) + '</b><span>' + esc(x[2]) + '</span><small>' + (p.apps || 0) + '경기</small></div>'; }).join('') : '<p class="mp-no">아직 기록이 없어요</p>')
      + (calls.length ? '<h5>해설진 예측</h5><div class="mp-calls">' + calls.slice(0, 4).map(function (c) { return '<i class="' + (c.gf > c.ga ? 'fw' : c.gf === c.ga ? 'fd' : 'fl') + '">' + c.gf + '-' + c.ga + '</i>'; }).join('') + '</div>' : '') + '</section>'
      + '<section><h4><span>🎯 오늘 걸린 기록</span><small>경기 중엔 스코어보드 아래 칩으로</small></h4>' + (recs.length ? recs.map(function (r, i) { return '<div class="mp-rec' + (i ? '' : ' top') + '"><em>' + r.ic + '</em><span><b>' + esc(r.t) + '</b><small>' + esc(r.s) + '</small></span></div>'; }).join('') : '<p class="mp-no">오늘은 걸린 기록이 없어요. 새 기록을 만들 날이에요.</p>') + '</section></div>'
      // yb-md-v1 (jacob 12-12 '내 경기 거는거 · 오른쪽에 새로로'): other games' 미리 걸기 · 스코어 6 stay in 매치센터; our own match goes in the right column
      + '<div class="mp-ft"><small>경기 날 한 번만 떠요 · 진행 템포 \'빠른\'이면 알림 한 줄로 · 설정 › 팝업에서 끌 수 있어요</small><span style="display:flex;gap:8px"><button type="button" class="ghost" data-mpopen="1">🎬 오프닝</button><button type="button" class="primary" data-mpok="1">경기로 <kbd>Space</kbd></button></span></div>'
      + (ybs ? '</div><aside class="mp-ybs ybq">' + ybs + '</aside>' : '') + '</div></div>';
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
    // md-ft-v1 (QA 12-05, two matches in a row: the programme came back after full time, over the post-match summary that
    // then took Esc): it is a pre-match screen only. Once today's match has kicked off or finished it never comes.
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
    + '.mp-hd{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:14px 18px;border-radius:12px;background:linear-gradient(90deg,rgba(var(--uic9_11_2r, 60, 110, 220), .22),rgba(var(--uin7r, 15, 19, 26), .6) 40%,rgba(var(--uin7r, 15, 19, 26), .6) 60%,rgba(var(--uic1_12_2r, 220, 60, 60), .22))}'
    + '.mp-t{display:flex;align-items:center;gap:10px;min-width:0}.mp-t.op{flex-direction:row-reverse;text-align:right}.mp-t .logo{width:44px;height:44px;object-fit:contain;flex:none}.mp-t>span{display:flex;flex-direction:column;min-width:0}.mp-t b{font-size:22px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp-t small{color:var(--uin29, #9aa5b4);font-size:12px}'
    + '.mp-f{display:flex;gap:3px;flex-direction:row!important;margin-left:auto}.mp-t.op .mp-f{margin-left:0;margin-right:auto}'
    + '.mp-f i,.mp-h2h i,.mp-calls i{font-style:normal;font-size:11px;font-weight:800;min-width:20px;height:20px;padding:0 5px;border-radius:5px;display:inline-flex;align-items:center;justify-content:center;color:#fff}.fw{background:var(--uic5_13_1, #22a55a)}.fd{background:var(--uin20, #5b6472)}.fl{background:var(--uic1_12_2, #d9443a)}'
    + '.mp-mid{text-align:center;display:flex;flex-direction:column;gap:2px}.mp-mid small{letter-spacing:3px;font-size:11px;color:var(--uin29, #9aa5b4);font-weight:700}.mp-mid b{font-size:30px;font-weight:900}.mp-mid em{font-style:normal;color:var(--uin29, #9aa5b4);font-size:12px}'
    + '.mp-tz{display:grid;grid-template-columns:104px minmax(0,1fr) auto;gap:16px;align-items:center;width:100%;margin:0 0 10px;padding:11px 16px;border:0;border-radius:10px;background:var(--uin38, #f3eee2);color:var(--uin9, #1f1a14);text-align:left;cursor:pointer;font:inherit}.mp-tz:hover,.mp-tz:focus-visible{box-shadow:0 0 0 2px var(--acc, var(--uic3_16_1, #f2b134));outline:0}.mp-tz .mp-th{display:block;height:70px;background:var(--uin39, #fffaf0);border:1px solid var(--uin32, #c9bfa8);padding:5px 7px;box-shadow:2px 3px 0 rgba(0,0,0,.18);transform:rotate(-2deg)}.mp-tz .mp-th i{display:block;font-style:normal}.mp-tz .mp-th .mh{font:900 9px Georgia,serif;text-align:center;letter-spacing:.06em;border-bottom:1.5px solid var(--uin9, #1f1a14);padding-bottom:2px;color:var(--uin9, #1f1a14)}.mp-tz .mp-th .hl{font:800 9px/1.2 \'Noto Serif KR\',serif;margin:4px 0 3px;color:var(--uin9, #1f1a14);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp-tz .mp-th .ln{height:3px;background:var(--uin34, #d7cfbd);margin:3px 0}.mp-tz .mp-th .ln.s{width:70%}.mp-tz .mp-tzt{min-width:0}.mp-tz small{display:block;font-size:11.5px;font-weight:800;color:var(--uic2_10_1, #8a5300);letter-spacing:.02em}.mp-tz b{display:block;margin:2px 0 3px;font:900 19px/1.3 \'Noto Serif KR\',Georgia,serif;color:var(--uin9, #1f1a14);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mp-tz em{display:block;font-style:normal;font-size:13px;color:var(--uin15, #4a4236);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mp-tz .mp-go{background:var(--uin9, #1f1a14);color:var(--uin38, #f3eee2);font-weight:800;font-size:14px;padding:10px 15px;border-radius:8px;white-space:nowrap}@media (max-width:900px){.mp-tz{grid-template-columns:minmax(0,1fr) auto}.mp-tz .mp-th{display:none}}.mp-x{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin:0 0 10px;padding:8px 12px;border-radius:10px;background:var(--uin9, #151a23);border:1px solid rgba(255,255,255,.07);font-size:13px;color:var(--uin35, #cfd6e0)}.mp-x .mp-big{color:var(--uic3_18_1, #f5d36a)}.mp-x .mp-big b{font-weight:800}.mp-x .mp-big+button{margin-right:auto}.mp-x .mp-np{color:var(--uin35, #cfd6e0)}'
    + '.mp-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.mp-cards>div{padding:10px 14px;border-radius:10px;background:var(--uin9, #151a23);border:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;gap:2px;min-width:0}'
    + '.mp-cards small{color:var(--uin29, #9aa5b4);font-size:11px}.mp-cards b{font-size:16px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp-cards em{font-style:normal;color:var(--uin27, #8b95a3);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp-cards .gold{border-color:rgba(var(--uic3_16_1r, 245, 185, 58), .55);background:linear-gradient(180deg,rgba(var(--uic3_16_1r, 245, 185, 58), .12),var(--uin9, #151a23))}.mp-cards .gold small{color:var(--uic3_18_1, #f5d36a)}'
    + '.mp-body{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:10px}.mp-body section{padding:12px 14px;border-radius:12px;background:var(--uin8, #131820);border:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;gap:7px;min-width:0}'
    + '.mp-body h4{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 0 2px;font-size:13.5px}.mp-body h4 small{color:var(--uin27, #8b95a3);font-weight:500;font-size:11px}.mp-body h4 .op{color:var(--uic1_15_1, #ff8a7a)}.mp-body h5{margin:6px 0 0;font-size:12px;color:var(--uin29, #9aa5b4);font-weight:600}'
    + '.mp-bar{display:grid;grid-template-columns:44px 1fr 98px 1fr 44px;align-items:center;gap:8px;font-size:12.5px}.mp-bar b{font-weight:800;color:var(--uin29, #9aa5b4);font-variant-numeric:tabular-nums}.mp-bar b.hi{color:#fff}.mp-bar b:last-child{text-align:right}.mp-bar em{font-style:normal;text-align:center;color:var(--uin29, #9aa5b4);font-size:11.5px}'
    + '.mp-bar span{height:7px;border-radius:4px;background:rgba(255,255,255,.06);display:flex;overflow:hidden}.mp-bar .l{justify-content:flex-end}.mp-bar .l i{background:var(--uic9_13_2, #4c8dff);border-radius:4px}.mp-bar .r i{background:var(--uic1_13_2, #e5534b);border-radius:4px}'
    + '.mp-bar.mps{grid-template-columns:52px minmax(0,1fr) 52px;gap:12px;font-size:14px;padding:4px 0;align-items:end}.mp-bar.mps b{font-size:15px;line-height:1;transform:translateY(3px)}.mp-bar.mps b.hi{color:var(--uin38, #f3f6fb)}.mp-bar.mps b:not(.hi){color:var(--uin27, #7d8796);font-weight:700}'
    + '.mps-c{display:grid;gap:5px;min-width:0}.mps-c em{text-align:center;font-size:12.5px;color:var(--uin31, #b4bdca);display:flex;justify-content:center;align-items:baseline;gap:6px}.mps-c em small{font-size:12px;color:var(--uin27, #7d8796)}'
    + '.mp-bar .mps-t{height:8px;border-radius:5px;background:none;display:flex;gap:3px;overflow:visible}.mp-bar .mps-t i{display:block;height:100%;border-radius:5px}.mp-bar .mps-t i.r{flex:1 1 0}'
    + '.mps-t i.l{background:var(--uic9_13_2, #4c8dff)}.mps-t i.r{background:var(--uic1_13_2, #e5534b)}.mps-wl .mps-t i.r,.mps-wr .mps-t i.l{opacity:.32}.mps-t0 .mps-t i{opacity:.7}'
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
    // 7.0 매치 프로그램의 어두운 대진표와 밝은 점검표가 서로 다른 글자색을 쓰게 한다.
    + '#md-prog .mp-hd{background:linear-gradient(90deg,#18396b,#101e39 40%,#101e39 60%,#623248)!important;color:#f4f8ff}'
    + '#md-prog .mp-hd :is(small,em){color:#d0def2}'
    + '#md-prog .mp-hd .mp-mid small{letter-spacing:1px}'
    + '#md-prog .mp-t b{white-space:normal;overflow-wrap:anywhere;font-size:clamp(17px,1.3vw,22px)}'
    + '#md-prog .mp-cards>div{background:#16243e;color:#f4f8ff}'
    + '#md-prog .mp-cards .gold{background:linear-gradient(160deg,#49381c,#182338)}'
    + '#md-prog .mp-cards :is(small,em){color:#cbdaf1}'
    + '#md-prog .mp-cards .gold small{color:#ffe092}'
    + '#md-prog :is(.mp-f,.mp-calls,.mp-h2h) i{color:white;background:#52617a;padding-inline:3px}'
    + '#md-prog :is(.mp-f,.mp-calls,.mp-h2h) i.fw{background:#076849}'
    + '#md-prog :is(.mp-f,.mp-calls,.mp-h2h) i.fl{background:#a22440}'
    + '#md-prog .mp :is(.mp-cards,.mp-hd) :is(small,em,i){font-size:13px}'
    + 'html[data-theme=light] #md-prog .mp :is(.ys-one,.ys-cd,.ys-strip,.ys-one h4,.ys-one b,.mp-ft small){color:#182c4c!important}'
    + 'html[data-theme=light] #md-prog .mp :is(.ys-one,.ys-cd){background:#fff!important}'
    + 'html[data-theme=light] #md-prog .mp .ys-one :is(.ys-pos,.ys-sw small,.ys-why,.ys-note){color:#334e70}'
    + 'html[data-theme=light] #md-prog .mp-body section{background:#f1f5fd;color:#192c49;border-color:#ccd7e9}'
    + 'html[data-theme=light] #md-prog .mp-body :is(.mp-bar b,.mp-bar em,h5,small,.mp-no){color:#395273}'
    + 'html[data-theme=light] #md-prog .mp-body h4 .op{color:#9a1c37}'
    + '#md-prog .mp-tzt em{color:#40546c}'
    + 'html:not([data-theme=light]) #md-prog .ys-cd :is(.ys-sec.r,.bd){color:#ff9fa6}'
    + 'html[data-theme=light] #md-prog .mp .mp-ft{background:#f1f5fd;border-radius:8px;padding:8px 12px}'
    + ''
    + '@media (max-width:900px){.mp-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.mp-body{grid-template-columns:1fr}.mp-hd{grid-template-columns:1fr;text-align:center}.mp-t,.mp-t.op{flex-direction:row;text-align:left}}';
  if (!document.getElementById('md-css')) { var st = document.createElement('style'); st.id = 'md-css'; st.textContent = CSS; document.head.appendChild(st); }
})();
