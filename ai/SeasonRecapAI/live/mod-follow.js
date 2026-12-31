/* Yagobi next major — ★ 팔로우 소식 (follow players and clubs, like FM24's Follow).
   - Follow any player the scouting pool knows (영입 명단 · 스카우트 보고 · FM 검색 · 지난 기록 · 떠난 선수 · our squad) and any
     club of our league table. Nothing is read for this alone: each game day the module compares what the dashboard data
     already holds for the followed ones with the day before (cheap: at most 30 players and 10 clubs, once per game day).
   - What changed becomes a feed item: a game (apps / goals / rating moved), a move (another club), an injury and the return,
     a value jump, a contract running down, a season milestone; for clubs a result, a climb or a drop, a streak; FM inbox news
     that names them (when 받은 편지함 is on).
   - Alerts go through ONE channel, the 3줄 브리핑 after our match (no follow toasts of its own): the big things (a move, a long
     injury, a hat-trick, a contract at 6 months or less, a streak) become briefing lines, and the month's summary is the
     briefing's monthly edition. Per followed one, like FM24's amount setting: 최소 / 보통 (default) / 많이 (every item).
   - 이적 장부 can auto-follow the candidates we did not buy for a year (YG.follow.auto: at most 10, inside the 30-player cap).
   - Visible values only (what FM shows on the player's profile). Hidden attributes never. Store: careerKey 'follow'. */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y)return;
var esc = Y.esc,S = Y.state;
var MAXP = 30,MAXC = 10,MAXAUTO = 10,MAXLOG = 300,MAXDG = 12,MAXPEND = 12,LOST_DAYS = 30;
var LV =[['min','최소','피드에도 큰일만'],['norm','보통','큰일은 브리핑 · 나머지는 월간 요약'],['max','많이','모든 소식을 브리핑에']];
  // kind → icon, filter group, Korean label
  var K ={
match:['⚽','match','경기'],mile:['🎯','match','기록'],res:['🏟️','match','경기 결과'],rank:['📈','match','순위'],streak:['🔥','match','흐름'],
move:['🔁','move','이적'],inj:['🩹','inj','부상'],back:['💪','inj','복귀'],
val:['💰','money','몸값'],free:['📝','money','계약'],ext:['✍️','money','재계약'], news: ['📰', 'news', 'FM 뉴스'], lost: ['👀', 'info', '안내'], start: ['★', 'info', '팔로우']
  };
  var FILTERS = [['all', '전체'], ['big', '⭐ 큰 소식'], ['match', '⚽ 경기'], ['move', '🔁 이적'], ['inj', '🩹 부상'], ['money', '💰 몸값·계약'], ['news', '📰 FM 뉴스'], ['digest', '📬 월간 요약']];

  function key(d) { return Y.careerKey(d, 'follow'); }
  function load(d) {
    var F = Y.loadJson(key(d), null);
    if (!F || typeof F !== 'object' || !F.p) F = { v: 1, p: {}, c: {}, last: { p: {}, c: {} }, log: [], dg: [], nw: {}, mb: null, mon: null, day: null };
    F.c = F.c || {}; F.last = F.last || { p: {}, c: {} }; F.last.p = F.last.p || {}; F.last.c = F.last.c || {}; F.log = F.log || []; F.dg = F.dg || []; F.nw = F.nw || {}; F.pend = F.pend || [];
    return F;
  }
  function save(d, F) { Y.saveJson(key(d), F); S.fwF = F; }
  function get(d) { return S.fwF && S.fwD === key(d) ? S.fwF : (S.fwD = key(d), S.fwF = load(d)); }
  function month(t) { return String(t || '').slice(0, 7); }
  function days(a, b) { return Y.lfDays ? Y.lfDays(a, b) : Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
  function M$(n) { n = +n || 0; if (!(n > 0)) return '–'; if (Y.moneyShown) return Y.moneyShown(n); return n >= 1e6 ? '£' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n > 0 ? '£' + Math.round(n / 1e3) + 'K' : '–'; }
  function r1(x) { return Math.round(x * 10) / 10; }
  function liveNow(d) { var m = d && d.liveMatch && d.liveMatch.match; return !!(m && m.live && !m.done) || !!(d && d.liveMatch && (d.liveMatch.scores || []).some(function (x) { return x.mine && x.live && !x.done; })); }

  // ── where a followed player is today: every source the dashboard already has, best first ──
  function rowsByKey(d) {
    var out = {}, M = Y.scModel(d);
    (M.all || []).forEach(function (x) {
      var stale = x.src && x.src.mem && Object.keys(x.src).length === 1;
      out[x.key] = { name: x.name, id: x.raw && x.raw.id, club: x.club, clubId: x.clubId, age: x.age, pos: x.pos, apps: x.raw.apps || 0, goals: x.raw.goals || 0, assists: x.raw.assists || 0,
        rating: x.rating, value: x.value, months: x.months, pre: Y.scPreNow(d, x), inj: x.raw.inj === true ? (x.raw.injDays != null ? x.raw.injDays : 0) : x.raw.inj === false ? -1 : null, injText: x.raw.injText || null, stale: stale, mine: !!x.mine, raw: x.raw };
    });
    // players who left us: where they are now (read by the mod for the 떠난 선수 cards)
    (d.gone || []).forEach(function (g) {
      if (!g || !g.name) return; var k = Y.scId({ id: g.id, name: g.name }); if (out[k] && !out[k].stale) return;
      out[k] = { name: Y.cleanName(g.name), id: g.id, club: g.nowClub || g.to, clubId: g.nowClubId, age: g.nowAge, pos: g.nowPos, apps: g.nowApps || 0, goals: g.nowGoals || 0, assists: g.nowAssists || 0,
        rating: g.nowRating || null, value: g.nowVmin || g.nowVmax ? mid(Y.parseMoney(g.nowVmin), Y.parseMoney(g.nowVmax)) : null, months: null, inj: null, stale: false, gone: true, raw: g };
    });
    return out;
  }
  function mid(a, b) { a = +a || 0; b = +b || 0; return a && b ? (a + b) / 2 : a || b || null; }
  function tableRow(d, name) { return (d.table || []).filter(function (r) { return r.team === name; })[0] || null; }

  // ── follow / unfollow ──
  function follow(d, kind, k, info, auto) {
    var F = get(d), box = kind === 'c' ? F.c : F.p;
    if (box[k]) { if (!auto && box[k].auto) { delete box[k].auto; save(d, F); } return F; }
    if (Object.keys(box).length >= (kind === 'c' ? MAXC : MAXP)) { if (!auto) Y.toast('★', '팔로우가 꽉 찼어요', kind === 'c' ? '구단은 ' + MAXC + '개까지 팔로우해요' : '선수는 ' + MAXP + '명까지 팔로우해요', false); return null; }
    if (auto && Object.keys(F.p).filter(function (x) { return F.p[x].auto; }).length >= MAXAUTO) return null;
    box[k] = { n: info.name, lvl: 'norm', t0: d.gameDate };
    if (auto) { box[k].auto = auto.until || plusDays(d.gameDate, 365); box[k].why = auto.why || '안 산 후보'; }
    if (kind === 'p') { box[k].id = info.id != null ? info.id : null; box[k].c = info.club || ''; box[k].cid = info.clubId != null ? info.clubId : null; if (info.pos) box[k].pos = info.pos; }
    F.log.push({ t: d.gameDate, k: 'start', w: kind, key: k, n: info.name, x: auto ? '이적 장부가 자동으로 팔로우해요 (' + box[k].why + ' · ' + Y.ymd(box[k].auto) + '까지)' : '팔로우를 시작했어요', big: 0 });
    save(d, F); tick(d, true); return F;
  }
  function plusDays(t, n) { var x = Date.parse(t); return isNaN(x) ? t : new Date(x + n * 864e5).toISOString().slice(0, 10); }
  // 이적 장부: the candidates we did not buy, followed for a year (or until the person follows them by hand).
  function auto(d, k, info, opt) { opt = opt || {}; return !!follow(d, 'p', k, info, { until: opt.until, why: opt.why }); }
  function unfollow(d, kind, k) { var F = get(d); delete (kind === 'c' ? F.c : F.p)[k]; delete (kind === 'c' ? F.last.c : F.last.p)[k]; save(d, F); }
  function isOn(d, kind, k) { var F = get(d); return !!(kind === 'c' ? F.c : F.p)[k]; }

  // ── the daily compare ──
  function add(F, d, w, k, n, kind, x, big, extra) {
    var e = { t: d.gameDate, k: kind, w: w, key: k, n: n, x: x, big: big ? 1 : 0 };
    if (extra) for (var f in extra) e[f] = extra[f];
    F.log.push(e); return e;
  }
  function playerDiff(F, d, k, f, now, L, out) {
    var n = f.n;
    if (now.club && L.club && now.club !== L.club && !(now.clubId != null && L.clubId != null && now.clubId === L.clubId)) {
      out.push(add(F, d, 'p', k, n, 'move', L.club + ' → ' + now.club, true, { v: now.value || null })); f.c = now.club; f.cid = now.clubId;
    }
    var seasonReset = now.apps < L.apps;
    if (!seasonReset && now.apps > L.apps) {
      var g = now.apps - L.apps, dg = Math.max(0, now.goals - L.goals), da = Math.max(0, now.assists - L.assists), rt = null;
      if (now.rating && L.rating != null && L.apps > 0) rt = (now.rating * now.apps - L.rating * L.apps) / g; else if (now.rating && !L.apps) rt = now.rating;
      if (rt != null && (rt < 3 || rt > 10)) rt = null;
      var parts = [];
      if (dg) parts.push(dg + '골'); if (da) parts.push(da + '도움');
      var hat = g === 1 && dg >= 3, star = g === 1 && rt != null && rt >= 9;
      var x = (g > 1 ? g + '경기 ' : '') + (parts.length ? parts.join(' ') : '출전') + (rt != null ? ' · 평점 ' + r1(rt).toFixed(1) : '');
      out.push(add(F, d, 'p', k, n, 'match', x + (hat ? ' · 해트트릭!' : ''), hat || star, { g: dg, a: da, r: rt != null ? r1(rt) : null, gp: g, low: !dg && !da && !(rt >= 8) ? 1 : 0 }));
      [10, 20, 30].forEach(function (m) { if (L.goals < m && now.goals >= m) out.push(add(F, d, 'p', k, n, 'mile', '시즌 ' + m + '호 골', m >= 20)); });
      if (L.goals === 0 && now.goals > 0 && now.goals < 10) out.push(add(F, d, 'p', k, n, 'mile', '시즌 첫 골', false));
    }
    if (now.value && L.value) {
      var ch = now.value / L.value - 1;
      if (Math.abs(ch) >= 0.15) out.push(add(F, d, 'p', k, n, 'val', (ch > 0 ? '+' : '') + Math.round(ch * 100) + '% · ' + M$(L.value) + ' → ' + M$(now.value), Math.abs(ch) >= 0.4, { up: ch > 0 ? 1 : 0 }));
    }
    if (L.months != null && L.months >= 0 && now.months != null && now.months - L.months >= 6) { f.free = null; out.push(add(F, d, 'p', k, n, 'ext', '새 계약 · ' + now.months + '개월 남음', true)); }   // freeag-v1: he signed again
    if (now.pre && L.pre === false && !f.free) { f.free = d.gameDate; out.push(add(F, d, 'p', k, n, 'free', '계약 ' + now.months + '개월 남음 · 사전 계약 가능', true)); }
    if (now.inj != null && L.inj != null) {
      if (now.inj >= 0 && L.inj < 0) out.push(add(F, d, 'p', k, n, 'inj', (now.injText || '부상') + (now.inj > 0 ? ' · 복귀까지 약 ' + (now.inj >= 14 ? Math.round(now.inj / 7) + '주' : now.inj + '일') : ''), now.inj >= 21));
      else if (now.inj < 0 && L.inj >= 0) out.push(add(F, d, 'p', k, n, 'back', '부상에서 돌아왔어요', false));
    }
  }
  function clubDiff(F, d, k, f, row, L, out) {
    var n = f.n;
    if (row.played > L.pl) {
      var last = String(row.form || '').slice(-1), nm = { W: '승', D: '무', L: '패' }[last];
      out.push(add(F, d, 'c', k, n, 'res', (nm ? nm + ' · ' : '') + '리그 ' + row.pos + '위 · ' + row.points + '점', false, { o: last || null, low: 1 }));
      var f5 = String(row.form || '').slice(-5);
      if (f5 === 'WWWWW' && L.form.slice(-5) !== 'WWWWW') out.push(add(F, d, 'c', k, n, 'streak', '5연승 중', true));
      if (f5 === 'LLLLL' && L.form.slice(-5) !== 'LLLLL') out.push(add(F, d, 'c', k, n, 'streak', '5연패 중', true));
    }
    if (row.pos !== L.pos && row.played >= 3) {
      var up = row.pos < L.pos;
      if (row.pos === 1) out.push(add(F, d, 'c', k, n, 'rank', '리그 선두로 올라섰어요', true, { up: 1 }));
      else if (row.zone === 'down' && L.zone !== 'down') out.push(add(F, d, 'c', k, n, 'rank', '강등권(' + row.pos + '위)으로 떨어졌어요', true, { up: 0 }));
      else if (Math.abs(row.pos - L.pos) >= 3) out.push(add(F, d, 'c', k, n, 'rank', L.pos + '위 → ' + row.pos + '위', false, { up: up ? 1 : 0 }));
    }
  }
  function snapP(now) { return { club: now.club || '', clubId: now.clubId != null ? now.clubId : null, apps: now.apps || 0, goals: now.goals || 0, assists: now.assists || 0, rating: now.rating || null, value: now.value || null, months: now.months, pre: now.months == null ? null : !!now.pre, inj: now.inj }; }
  function snapC(row) { return { pos: row.pos, pl: row.played, pts: row.points, form: String(row.form || ''), zone: row.zone || '' }; }

  // FM inbox items that name a followed one (only when 받은 편지함 already read them; nothing is asked of FM for this).
  function newsScan(F, d, out) {
    var ib = Y.mods.inbox && Y.mods.inbox._state && Y.mods.inbox._state.st, items = ib && ib.items; if (!items || !items.length) return;
    var who = [];
    Object.keys(F.p).forEach(function (k) { var n = Y.cleanName(F.p[k].n), ln = Y.lastName(n); who.push(['p', k, F.p[k].n, [n].concat(ln && ln.length >= 3 && ln !== n ? [ln] : [])]); });
    Object.keys(F.c).forEach(function (k) { who.push(['c', k, F.c[k].n, [F.c[k].n]]); });
    items.slice(0, 80).forEach(function (it) {
      var id = it.id || it.title; if (!id || F.nw[id]) return;
      var txt = (it.title || '') + ' ' + (it.body || '');
      who.forEach(function (w) {
        if (F.nw[id]) return;
        if (w[3].some(function (s) { return s && txt.indexOf(s) >= 0; })) { F.nw[id] = d.gameDate; out.push(add(F, d, w[0], w[1], w[2], 'news', '"' + String(it.title || '').slice(0, 60) + '"', false, { nid: String(id) })); }
      });
    });
    var ks = Object.keys(F.nw); if (ks.length > 400) ks.sort(function (a, b) { return String(F.nw[a]).localeCompare(String(F.nw[b])); }).slice(0, ks.length - 400).forEach(function (k) { delete F.nw[k]; });
  }

  // The month that just ended, per followed one: games, goals, rating, value and table moves (from the month's first snapshot).
  function digest(F, d, mon) {
    var lines = [], base = F.mb || { p: {}, c: {} };
    Object.keys(F.p).forEach(function (k) {
      var a = base.p[k], b = F.last.p[k], f = F.p[k]; if (!a || !b) return;
      var gp = b.apps >= a.apps ? b.apps - a.apps : b.apps, gl = b.goals >= a.goals ? b.goals - a.goals : b.goals, as = b.assists >= a.assists ? b.assists - a.assists : b.assists;
      var rt = gp > 0 && b.rating && a.rating != null && b.apps >= a.apps && a.apps ? (b.rating * b.apps - a.rating * a.apps) / gp : gp > 0 ? b.rating : null;
      var vc = a.value && b.value ? b.value / a.value - 1 : null, ev = F.log.filter(function (e) { return e.key === k && month(e.t) === mon && e.big; }).map(function (e) { return K[e.k] ? K[e.k][0] + ' ' + e.x : e.x; });
      lines.push({ w: 'p', key: k, n: f.n, gp: gp, g: gl, a: as, r: rt != null && rt > 3 && rt <= 10 ? r1(rt) : null, vc: vc != null ? Math.round(vc * 100) : null, club: b.club, ev: ev.slice(0, 2) });
    });
    Object.keys(F.c).forEach(function (k) {
      var a = base.c[k], b = F.last.c[k]; if (!a || !b) return;
      var gp = b.pl >= a.pl ? b.pl - a.pl : b.pl, pts = b.pts >= a.pts ? b.pts - a.pts : b.pts, fm = gp > 0 ? b.form.slice(-Math.min(gp, 8)) : '';
      lines.push({ w: 'c', key: k, n: F.c[k].n, gp: gp, pts: pts, pos: b.pos, dpos: a.pos - b.pos, form: fm });
    });
    if (!lines.length) return null;
    var dg = { m: mon, t: d.gameDate, lines: lines };
    F.dg.push(dg); if (F.dg.length > MAXDG) F.dg = F.dg.slice(-MAXDG);
    return dg;
  }

  function tick(d, force) {
    if (!d || !d.gameDate || !d.club) return;
    briefHook();
    var F = get(d), np = Object.keys(F.p).length, nc = Object.keys(F.c).length;
    if (!np && !nc) return;
    if (!force && F.day === d.gameDate) return;
    if (liveNow(d) && !force) return; // values settle after the match; the next answer catches up
    var rows = np ? rowsByKey(d) : {}, out = [], firstDay = F.day == null;
    // A new month: sum up the one that ended (from its first snapshot), then start a new one.
    var mon = month(d.gameDate), dgNew = null;
    if (F.mon && F.mon !== mon && !force) dgNew = digest(F, d, F.mon);
    Object.keys(F.p).forEach(function (k) { var f = F.p[k]; if (f.auto && String(f.auto) <= String(d.gameDate)) { delete F.p[k]; delete F.last.p[k]; } });
    Object.keys(F.p).forEach(function (k) {
      var f = F.p[k], now = rows[k];
      if (!now && f.id != null) now = rows['i' + f.id];
      if (!now || now.stale) {
        var seen = f.seen || f.t0;
        if (!f.lost && seen && days(seen, d.gameDate) >= LOST_DAYS) { f.lost = d.gameDate; out.push(add(F, d, 'p', k, f.n, 'lost', 'FM 목록에서 ' + LOST_DAYS + '일 넘게 안 보여요 · FM 영입 명단에 넣어 두면 계속 따라가요', false)); }
        return;
      }
      f.seen = d.gameDate; if (f.lost) delete f.lost;
      if (now.club && !f.c) f.c = now.club;
      var L = F.last.p[k];
      if (L) playerDiff(F, d, k, f, now, L, out);
      F.last.p[k] = snapP(now);
    });
    Object.keys(F.c).forEach(function (k) {
      var row = tableRow(d, F.c[k].n); if (!row) return;
      var L = F.last.c[k];
      if (L) clubDiff(F, d, k, F.c[k], row, L, out);
      F.last.c[k] = snapC(row);
    });
    newsScan(F, d, out);
    if (!F.mon || F.mon !== mon || !F.mb) { F.mon = mon; F.mb = { p: JSON.parse(JSON.stringify(F.last.p)), c: JSON.parse(JSON.stringify(F.last.c)) }; }
    else { Object.keys(F.last.p).forEach(function (k) { if (!F.mb.p[k]) F.mb.p[k] = F.last.p[k]; }); Object.keys(F.last.c).forEach(function (k) { if (!F.mb.c[k]) F.mb.c[k] = F.last.c[k]; }); }
    if (F.log.length > MAXLOG) F.log = F.log.slice(-MAXLOG);
    F.day = d.gameDate;
    save(d, F);
    if (!firstDay && !force) alert(d, F, out, dgNew);
    S.fwNew = (S.fwNew || 0) + out.filter(function (e) { return want(F, e, 'feed'); }).length;
  }

  // Which items the person sees: in the feed (최소 = only the big ones) and as a notice now.
  function lvlOf(F, e) { var f = (e.w === 'c' ? F.c : F.p)[e.key]; return f ? f.lvl || 'norm' : 'norm'; }
  function want(F, e, where) {
    var lv = lvlOf(F, e);
    if (e.k === 'start') return where === 'feed';
    // plain days (a game without a goal, an ordinary result) only for 많이: they still count in the monthly summary
    if (where === 'feed') return e.big || (e.low ? lv === 'max' : lv !== 'min');
    return e.big || lv === 'max';
  }
  // No toasts of its own: what should reach the person waits for the next 3줄 브리핑 (after our match).
  function alert(d, F, out, dg) {
    out.filter(function (e) { return want(F, e, 'now'); }).forEach(function (e) { F.pend.push({ t: e.t, k: e.k, n: e.n, x: e.x, big: e.big, w: e.w, key: e.key }); });
    if (dg) F.pend = F.pend.filter(function (e) { return e.k !== 'digest'; }); // only the newest month waits
    if (dg) F.pend.push({ t: d.gameDate, k: 'digest', n: Number(dg.m.slice(5)) + '월 팔로우 요약', x: dg.lines.length + '명·팀의 한 달', big: 1 });
    if (F.pend.length > MAXPEND) { var bigs = F.pend.filter(function (e) { return e.big; }); F.pend = (bigs.length ? bigs : F.pend).slice(-MAXPEND); }
    save(d, F); briefHook();
  }
  // The briefing asks every provider once per match; the follow items it gets are then taken off the queue.
  var hooked = false;
  function briefLines(d) {
    var F = get(d); if (!F.pend || !F.pend.length) return [];
    var items = F.pend.splice(0); save(d, F);
    var dgs = items.filter(function (e) { return e.k === 'digest'; }), rest = items.filter(function (e) { return e.k !== 'digest'; });
    var list = rest.map(function (e) {
      var f = (e.w === 'c' ? F.c : F.p)[e.key] || {}, ic = (K[e.k] || ['★'])[0];
      return { pr: e.big ? (e.k === 'move' || e.k === 'inj' ? 66 : 62) : 30, ic: '★', h: '<b>' + esc(e.n) + '</b> ' + esc((K[e.k] || ['', '', '소식'])[2]) + (ic !== '★' ? ' ' + ic : ''), s: esc(e.x), go: 'scout@follow',
        face: e.w === 'p' && f.id != null ? { id: f.id, name: e.n } : null };
    });
    // the briefing shows one line per icon: the most important follow line, with how many more wait under "더 보기"
    if (list.length > 1) { list.sort(function (a, b) { return b.pr - a.pr; }); list[0].h += ' <em>외 ' + (list.length - 1) + '개</em>'; }
    dgs.forEach(function (e) { list.push({ pr: 54, ic: '📬', h: esc(e.n), s: esc(e.x) + ' · 스카우팅 › ★ 팔로우', go: 'scout@follow' }); });
    return list;
  }
  function briefHook() { if (hooked || !Y.brief || !Y.brief.add) return; hooked = true; Y.brief.add(briefLines); }

  // ── the screen: scouting › ★ 팔로우 ──
  function css() {
    if (document.getElementById('fw-css')) return;
    var c = document.createElement('style'); c.id = 'fw-css';
    c.textContent = [
      '.fw-cols{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:14px;align-items:start}',
      '@media (max-width:1180px){.fw-cols{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}}',
      '@media (max-width:960px){.fw-cols{grid-template-columns:minmax(0,1fr)}}',
      '.fw-kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0 0 10px}',
      '.fw-kp div{padding:7px 6px 6px;border-radius:10px;background:var(--soft);text-align:center}.fw-kp b{display:block;font-size:18px;font-weight:900;line-height:1.1}.fw-kp small{font-size:11px;color:var(--muted);font-weight:700}',
      '.fw-f{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 8px}.fw-f button{height:26px;padding:0 10px;border-radius:999px;border:1px solid var(--line);background:none;color:var(--muted);font:inherit;font-size:12px;font-weight:800;cursor:pointer}',
      '.fw-f button.on{color:var(--ink);border-color:var(--acc);background:rgba(var(--acc-rgb,229 96 79)/.14)}.fw-f button em{font-style:normal;opacity:.7;margin-left:4px}',
      '.fw-day{font-size:12px;font-weight:800;color:var(--muted);margin:12px 0 6px;display:flex;gap:8px;align-items:center}.fw-day:first-child{margin-top:2px}.fw-day:after{content:"";flex:1;border-top:1px solid var(--line)}',
      '.fw-ev{display:grid;grid-template-columns:26px 26px minmax(0,1fr) auto;gap:2px 8px;align-items:center;padding:5px 10px;border-radius:10px;background:var(--soft);margin:0 0 5px;border-left:3px solid transparent}',
      '.fw-ev.big{border-left-color:var(--acc)}.fw-ev>i{width:26px;height:26px;border-radius:7px;display:grid;place-items:center;font-style:normal;font-size:15px;background:rgba(var(--ov,255,255,255),.06)}',
      '.fw-ev .fw-t{min-width:0}.fw-ev .fw-t b{font-size:13px;font-weight:800}.fw-ev .fw-t span{font-size:13px;color:var(--ink2,var(--ink));margin-left:6px}.fw-ev .fw-t small{display:block;font-size:11px;color:var(--muted);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.fw-ev em{font-style:normal;font-size:11px;font-weight:800;padding:2px 7px;border-radius:5px;background:rgba(var(--ov,255,255,255),.07);color:var(--muted);white-space:nowrap}.fw-ev em.hot{background:rgba(var(--acc-rgb,229 96 79)/.16);color:var(--acc)}',
      '.fw-ev .face,.fw-ev .fw-cl{width:26px;height:26px}.fw-cl{display:grid;place-items:center;border-radius:7px;background:rgba(var(--ov,255,255,255),.08);font-size:10px;font-weight:900;color:var(--muted)}',
      '.fw-feed{max-height:760px;overflow:auto;padding-right:2px}',
      '.fw-pr{display:grid;grid-template-columns:30px minmax(0,1fr) 56px 50px 22px;gap:8px;align-items:center;padding:6px 2px;border-bottom:1px solid var(--line)}.fw-pr:last-child{border-bottom:0}',
      '.fw-cl img.logo{width:22px;height:22px;object-fit:contain}.fw-pr .face{width:30px;height:30px}.fw-pr b{font-size:13px;font-weight:800;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fw-pr small{font-size:11px;color:var(--muted);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.fw-pr .fw-v{font-size:12px;font-weight:800;text-align:right}.fw-x{border:0;background:none;color:var(--muted);cursor:pointer;font-size:13px;padding:0}.fw-x:hover{color:var(--acc)}',
      '.fw-sp{display:flex;gap:2px;align-items:flex-end;height:22px}.fw-sp i{width:7px;border-radius:2px;display:block;background:var(--line)}.fw-sp i.g{background:var(--uic5_14_1, #33c27f)}.fw-sp i.b{background:var(--uic9_13_2, #4f8ff7)}.fw-sp i.r{background:var(--uic1_13_2, #e5534b)}.fw-sp i.n{background:rgba(var(--ov,255,255,255),.25)}',
      '.fw-wdl{display:flex;gap:2px}.fw-wdl i{width:14px;height:14px;border-radius:3px;font-size:9px;font-weight:900;font-style:normal;display:grid;place-items:center;color:var(--uin7, #0d1016)}.fw-wdl .W{background:var(--uic5_14_1, #33c27f)}.fw-wdl .D{background:var(--uin27, #8b95a3)}.fw-wdl .L{background:var(--uic1_13_2, #e5534b)}',
      '.fw-tag{font-style:normal;font-size:10px;font-weight:800;padding:1px 5px;border-radius:4px;margin-left:4px;vertical-align:1px}.fw-tag.r{background:rgba(var(--uic1_13_2r, 229, 83, 75), .16);color:var(--uic1_13_2, #e5534b)}.fw-tag.y{background:rgba(var(--uic3_17_1r, 242, 193, 78), .16);color:var(--uic3_15_1, #d9a521)}.fw-tag.b{background:rgba(var(--uic9_13_2r, 79, 143, 247), .16);color:var(--uic9_13_2, #4f8ff7)}',
      '.fw-lv{display:inline-flex;border:1px solid var(--line);border-radius:7px;overflow:hidden}.fw-lv button{border:0;background:none;color:var(--muted);font:inherit;font-size:11px;font-weight:800;padding:3px 7px;cursor:pointer}.fw-lv button.on{background:var(--acc);color:#fff}',
      '.fw-set{display:grid;grid-template-columns:minmax(0,1fr) auto 22px;gap:6px;align-items:center;padding:5px 0;border-bottom:1px solid var(--line);font-size:12px}.fw-set:last-child{border-bottom:0}.fw-set b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.fw-add input{width:100%;height:32px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);padding:0 10px;font:inherit;font-size:13px;margin:0 0 6px}',
      '.fw-cand{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:8px;align-items:center;padding:4px 2px;font-size:13px}.fw-cand .face{width:24px;height:24px}.fw-cand small{color:var(--muted);font-size:11px;margin-left:5px}',
      '.fw-star{border:1px solid var(--line);background:none;color:var(--muted);border-radius:7px;font:inherit;font-size:12px;font-weight:800;padding:3px 8px;cursor:pointer;white-space:nowrap}.fw-star.on{color:var(--uic3_15_1, #d9a521);border-color:rgba(var(--uic3_17_1r, 242, 193, 78), .5);background:rgba(var(--uic3_17_1r, 242, 193, 78), .1)}',
      '.fw-dg{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:0 0 6px}.fw-dg h5{margin:0 0 5px;font-size:13px;font-weight:900}.fw-dg p{margin:2px 0;font-size:12px;display:flex;gap:6px;align-items:center}.fw-dg p b{min-width:0;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fw-dg p span{color:var(--muted);white-space:nowrap}',
      '.fw-empty{text-align:center;padding:22px 12px}.fw-empty .ico{font-size:30px}.fw-empty h2{font-size:17px;margin:6px 0}.fw-empty p{color:var(--muted);font-size:13px;margin:0 auto 12px;max-width:520px}',
      '.fw-hint{font-size:12px;color:var(--muted);margin:6px 0 0}',
      '.sc-dt-id .fw-star{margin-left:8px;vertical-align:1px}',
      '.fw-mk{font-style:normal;color:var(--uic3_15_1, #d9a521);margin-left:4px;font-size:.9em}.cd-tabs .fw-n{font-style:normal;font-size:10px;font-weight:900;background:var(--acc);color:#fff;border-radius:9px;padding:1px 6px;margin-left:4px}'
    ].join('\n');
    document.head.appendChild(c);
  }

  function face(d, f, k) {
    var id = f.id != null ? f.id : (k && k.charAt(0) === 'i' ? k.slice(1) : null);
    return Y.faceHtml(id != null ? id : null, f.n, 'face', f.cid != null ? f.cid : null);
  }
  function clubBadge(n) { var d = S.data, r = d ? tableRow(d, n) : null, s = String(n || '').replace(/\s+/g, ''); return '<span class="fw-cl">' + (r && r.logo != null ? Y.clubLogo(r.logo) : esc(s.slice(0, 2))) + '</span>'; }
  function dayLabel(d, t) { var ago = days(t, d.gameDate); return Y.ymd(t) + (ago === 0 ? ' · 오늘' : ago === 1 ? ' · 어제' : ''); }

  function feedHtml(d, F) {
    var flt = S.fwFlt || 'all';
    if (flt === 'digest') return digestList(d, F, 6);
    var L = F.log.filter(function (e) { return want(F, e, 'feed') && (F.p[e.key] || F.c[e.key] || e.k === 'start') && (flt === 'all' || (flt === 'big' ? e.big : K[e.k] && K[e.k][1] === flt)); }).slice(-80).reverse();
    if (!L.length) return '<p class="empty">' + (flt === 'all' ? '아직 소식이 없어요. 게임 날짜가 지나면 경기 · 이적 · 부상 · 몸값 변화가 여기에 쌓여요.' : '이 종류의 소식은 아직 없어요.') + '</p>';
    var out = '', last = null;
    L.forEach(function (e) {
      if (e.t !== last) { out += '<div class="fw-day">' + esc(dayLabel(d, e.t)) + '</div>'; last = e.t; }
      var f = (e.w === 'c' ? F.c : F.p)[e.key] || { n: e.n }, k = K[e.k] || ['•', 'info', ''];
      var sub = e.w === 'c' ? '구단 · 같은 리그' : [f.c, f.pos].filter(Boolean).join(' · ');
      var tag = e.big ? '<em class="hot">' + (e.k === 'match' ? '맹활약' : e.k === 'free' ? '영입 기회' : '큰 소식') + '</em>' : '<span></span>';
      out += '<div class="fw-ev' + (e.big ? ' big' : '') + '"' + (e.w === 'p' && Y.state.scM && byKeyIn(e.key) ? ' data-scp="' + esc(e.key) + '"' : '') + '><i>' + k[0] + '</i>' + (e.w === 'c' ? clubBadge(e.n) : face(d, f, e.key)) + '<div class="fw-t"><b>' + esc(e.n) + '</b><span>' + esc(e.x) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>' + tag + '</div>';
    });
    return '<div class="fw-feed">' + out + '</div>';
  }
  function byKeyIn(k) { var M = Y.state.scM; return M && (M.all || []).some(function (x) { return x.key === k; }); }

  function digestList(d, F, n) {
    var L = F.dg.slice(-n).reverse();
    if (!L.length) return '<p class="empty">달이 바뀌면 지난 한 달을 모아 여기에 남겨요. 첫 요약은 ' + (Number(month(d.gameDate).slice(5)) % 12 + 1) + '월 1일에 와요.</p>';
    return L.map(function (g) {
      return '<div class="fw-dg"><h5>📬 ' + esc(g.m.slice(0, 4)) + '년 ' + Number(g.m.slice(5)) + '월</h5>' + g.lines.map(function (l) {
        if (l.w === 'c') return '<p><b>🏟️ ' + esc(l.n) + '</b><span>' + l.gp + '경기 ' + l.pts + '점 · ' + l.pos + '위' + (l.dpos ? (l.dpos > 0 ? ' ▲' + l.dpos : ' ▼' + (-l.dpos)) : '') + '</span>' + (l.form ? wdl(l.form.slice(-5)) : '') + '</p>';
        var bits = [l.gp + '경기'];
        if (l.g || l.a) bits.push(l.g + '골 ' + l.a + '도움'); if (l.r) bits.push('평점 ' + l.r.toFixed(1)); if (l.vc) bits.push('몸값 ' + (l.vc > 0 ? '+' : '') + l.vc + '%');
        return '<p><b>' + esc(l.n) + '</b><span>' + esc(bits.join(' · ')) + '</span></p>' + (l.ev && l.ev.length ? '<p style="padding-left:10px"><span>' + esc(l.ev.join(' · ')) + '</span></p>' : '');
      }).join('') + '</div>';
    }).join('');
  }
  function wdl(f) { return '<span class="fw-wdl">' + String(f || '').split('').map(function (c) { return '<i class="' + c + '">' + c + '</i>'; }).join('') + '</span>'; }
  function spark(F, k) {
    var r = F.log.filter(function (e) { return e.key === k && e.k === 'match' && e.r; }).slice(-5).map(function (e) { return e.r; });
    while (r.length < 5) r.unshift(null);
    return '<span class="fw-sp" title="최근 경기 평점">' + r.map(function (v) { return v == null ? '<i class="n" style="height:3px"></i>' : '<i class="' + (v >= 8 ? 'g' : v >= 6.8 ? 'b' : 'r') + '" style="height:' + Math.max(4, Math.min(22, Math.round((v - 5) * 5.5))) + 'px"></i>'; }).join('') + '</span>';
  }
  function playersCard(d, F) {
    var ks = Object.keys(F.p); if (!ks.length) return '';
    var rows = rowsByKey(d), more = S.fwMore, shown = more ? ks : ks.slice(0, 6);
    return '<div class="card"><h3>★ 팔로우 선수<small>' + ks.length + '/' + MAXP + ' · 최근 경기 평점</small></h3>' + shown.map(function (k) {
      var f = F.p[k], now = rows[k] || (f.id != null ? rows['i' + f.id] : null), L = F.last.p[k] || {};
      var tags = (L.inj != null && L.inj >= 0 ? '<i class="fw-tag r">부상</i>' : '') + (L.months != null && L.months <= 6 && L.months >= 0 ? '<i class="fw-tag y">' + L.months + '개월</i>' : '') + (f.lost ? '<i class="fw-tag b">안 보임</i>' : '') + (f.auto ? '<i class="fw-tag b" title="' + esc((f.why || '안 산 후보') + ' · ' + Y.ymd(f.auto) + '까지 자동 팔로우') + '">자동</i>' : '');
      var line = [f.c || L.club, (L.apps || 0) + '경기 ' + (L.goals || 0) + '골', L.rating ? '평균 ' + Number(L.rating).toFixed(2) : ''].filter(Boolean).join(' · ');
      return '<div class="fw-pr"' + (now && !now.gone ? ' data-scp="' + esc(k) + '"' : '') + '>' + face(d, f, k) + '<div style="min-width:0"><b>' + esc(f.n) + tags + '</b><small>' + esc(line) + '</small></div>' + spark(F, k) + '<span class="fw-v">' + (L.value ? M$(L.value) : '–') + '</span><button type="button" class="fw-x" data-fwoff="p" data-fwk="' + esc(k) + '" title="팔로우 끊기">✕</button></div>';
    }).join('') + (ks.length > 6 ? '<button type="button" class="ghost sc-moreb" data-fwmore>' + (more ? '접기 ▴' : '더보기 ▾ (' + (ks.length - 6) + '명)') + '</button>' : '') + '</div>';
  }
  function clubsCard(d, F) {
    var ks = Object.keys(F.c); if (!ks.length) return '';
    return '<div class="card"><h3>🏟️ 팔로우 구단<small>순위 · 최근 5</small></h3>' + ks.map(function (k) {
      var row = tableRow(d, F.c[k].n) || {};
      return '<div class="fw-pr" style="grid-template-columns:30px minmax(0,1fr) auto 22px">' + clubBadge(F.c[k].n) + '<div style="min-width:0"><b>' + esc(F.c[k].n) + '</b><small>' + (row.pos ? row.pos + '위 · ' + row.points + '점 · 득실 ' + (row.gd > 0 ? '+' : '') + row.gd : '리그 표에서 안 보여요') + '</small></div>' + wdl(String(row.form || '').slice(-5)) + '<button type="button" class="fw-x" data-fwoff="c" data-fwk="' + esc(k) + '" title="팔로우 끊기">✕</button></div>';
    }).join('') + '</div>';
  }
  function levelsCard(d, F) {
    var all = Object.keys(F.p).map(function (k) { return ['p', k, F.p[k]]; }).concat(Object.keys(F.c).map(function (k) { return ['c', k, F.c[k]]; }));
    if (!all.length) return '';
    var open = S.fwSet;
    return '<div class="card"><h3>🔔 소식 양<small>FM처럼 대상마다</small></h3><p class="fw-hint" style="margin:-6px 0 6px">' + LV.map(function (l) { return '<b>' + l[1] + '</b> ' + l[2]; }).join(' · ') + '</p>'
      + (open ? all.map(function (x) { var lv = x[2].lvl || 'norm'; return '<div class="fw-set"><b>' + (x[0] === 'c' ? '🏟️ ' : '') + esc(x[2].n) + '</b><span class="fw-lv">' + LV.map(function (l) { return '<button type="button" data-fwlv="' + l[0] + '" data-fww="' + x[0] + '" data-fwk="' + esc(x[1]) + '" class="' + (lv === l[0] ? 'on' : '') + '">' + l[1] + '</button>'; }).join('') + '</span><span></span></div>'; }).join('') : '')
      + '<button type="button" class="ghost sc-moreb" data-fwset>' + (open ? '접기 ▴' : '대상별로 바꾸기 ▾') + '</button>'
      + '<p class="fw-hint">따로 뜨는 알림은 없어요. 경기 뒤 <b>3줄 브리핑</b>에 한 줄로 들어가고, 달이 바뀌면 브리핑에 월간 요약이 와요. 브리핑 팝업은 진행 템포 설정을 따라요.</p></div>';
  }
  function addCard(d, F) {
    return '<div class="card fw-add"><h3>＋ 팔로우 추가<small>선수 ' + Object.keys(F.p).length + '/' + MAXP + ' · 구단 ' + Object.keys(F.c).length + '/' + MAXC + '</small></h3><input type="search" placeholder="선수나 구단 이름" data-fwq value="' + esc(S.fwQ || '') + '"><div data-fwlist>' + candHtml(d, F) + '</div>'
      + '<p class="fw-hint">FM 영입 명단 · 스카우트 보고 · FM 검색에 있는 선수와 같은 리그 구단을 팔로우할 수 있어요. 선수 상세 화면의 ☆ 버튼으로도 돼요.</p></div>';
  }
  function candHtml(d, F) {
    var q = Y.cleanName(S.fwQ || '').toLowerCase(), M = Y.scModel(d), out = [];
    var pl = (M.pool || []).concat(M.mine || []).filter(function (x) { return !F.p[x.key] && (!q || x.name.toLowerCase().indexOf(q) >= 0 || String(x.club || '').toLowerCase().indexOf(q) >= 0); });
    if (!q) pl = pl.filter(function (x) { return !x.mine && !(x.src && x.src.mem); }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });
    pl.slice(0, q ? 6 : 3).forEach(function (x) { out.push('<div class="fw-cand">' + Y.scFace(x, 'face') + '<span style="min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b>' + esc(x.name) + '</b><small>' + esc([x.club, fmtPos642(x.pos)].filter(Boolean).join(' · ')) + '</small></span><button type="button" class="fw-star" data-fwon="p" data-fwk="' + esc(x.key) + '">☆ 팔로우</button></div>'); });
    var cl = (d.table || []).filter(function (r) { return !r.mine && !F.c[r.team] && (!q || r.team.toLowerCase().indexOf(q) >= 0); });
    cl.slice(0, q ? 4 : 2).forEach(function (r) { out.push('<div class="fw-cand">' + clubBadge(r.team) + '<span><b>' + esc(r.team) + '</b><small>' + r.pos + '위 · ' + r.points + '점</small></span><button type="button" class="fw-star" data-fwon="c" data-fwk="' + esc(r.team) + '">☆ 팔로우</button></div>'); });
    return out.join('') || '<p class="fw-hint">맞는 선수·구단이 없어요. FM에서 그 선수를 영입 명단에 넣으면 여기 나와요.</p>';
  }

  function tab(d, M) {
    css();
    var F = get(d), np = Object.keys(F.p).length, nc = Object.keys(F.c).length; S.fwNew = 0;
    if (!np && !nc) return '<div class="fw-cols"><div class="card fw-empty"><div class="ico">★</div><h2>선수와 구단을 팔로우해 보세요</h2><p>FM24의 팔로우처럼, 관심 있는 선수·구단의 경기 · 이적 · 부상 · 몸값 변화를 모아 드려요. 평소엔 <b>한 달에 한 번 요약</b>, 이적이나 큰 부상 같은 <b>특별한 일만</b> 경기 뒤 3줄 브리핑에 넣어 드려요.</p></div><div class="stack">' + addCard(d, F) + '</div></div>';
    var mon = month(d.gameDate), thisM = F.log.filter(function (e) { return month(e.t) === mon && e.k !== 'start' && want(F, e, 'feed'); });
    var kp = '<div class="fw-kp"><div><b>' + np + '</b><small>선수</small></div><div><b>' + nc + '</b><small>구단</small></div><div><b>' + thisM.length + '</b><small>이번 달 소식</small></div><div><b>' + thisM.filter(function (e) { return e.big; }).length + '</b><small>큰 소식</small></div></div>';
    var cnt = {}; F.log.forEach(function (e) { if (want(F, e, 'feed') && K[e.k]) cnt[K[e.k][1]] = (cnt[K[e.k][1]] || 0) + 1; }); cnt.all = F.log.filter(function (e) { return want(F, e, 'feed'); }).length; cnt.big = F.log.filter(function (e) { return e.big && want(F, e, 'feed'); }).length; cnt.digest = F.dg.length;
    var flt = S.fwFlt || 'all';
    var left = '<div class="card"><h3>★ 팔로우 소식<small>하루 한 번 확인 · 알림은 3줄 브리핑으로</small></h3>' + kp
      + '<div class="fw-f">' + FILTERS.map(function (x) { return '<button type="button" data-fwflt="' + x[0] + '" class="' + (flt === x[0] ? 'on' : '') + '">' + x[1] + (cnt[x[0]] ? '<em>' + cnt[x[0]] + '</em>' : '') + '</button>'; }).join('') + '</div>' + feedHtml(d, F) + '</div>';
    var right = playersCard(d, F) + clubsCard(d, F) + (F.dg.length && flt !== 'digest' ? '<div class="card"><h3>📬 지난달 요약<small>' + F.dg.length + '개</small></h3>' + digestList(d, F, 1) + '</div>' : '') + levelsCard(d, F) + addCard(d, F);
    return '<div class="fw-cols"><div class="stack">' + left + '</div><div class="stack">' + right + '</div></div>';
  }

  // The ☆ on a player's detail (scouting) — one button, follows or unfollows.
  function star(k) { css(); var d = S.data; if (!d) return ''; var on = isOn(d, 'p', k); return '<button type="button" class="fw-star' + (on ? ' on' : '') + '" data-fwtoggle="' + esc(k) + '">' + (on ? '★ 팔로우 중' : '☆ 팔로우') + '</button>'; }

  function infoOf(d, k) { var M = Y.scModel(d), x = (M.all || []).filter(function (y) { return y.key === k; })[0]; return x ? { name: x.name, id: x.raw && x.raw.id, club: x.club, clubId: x.clubId, pos: x.pos } : null; }
  function redraw() { if (S.data && S.scTab === 'follow') Y.renderScout(S.data); }
  document.addEventListener('click', function (e) {
    var d = S.data; if (!d || !e.target.closest) return;
    var b = e.target.closest('[data-fwtoggle]');
    if (b) { e.stopPropagation(); var k = b.getAttribute('data-fwtoggle'); if (isOn(d, 'p', k)) unfollow(d, 'p', k); else { var inf = infoOf(d, k); if (inf) follow(d, 'p', k, inf); } var on = isOn(d, 'p', k); b.classList.toggle('on', on); b.textContent = on ? '★ 팔로우 중' : '☆ 팔로우'; redraw(); return; }
    var v = document.getElementById('view-scout'); if (!v || !v.contains(e.target) || S.scTab !== 'follow') return;
    if ((b = e.target.closest('[data-fwflt]'))) { e.stopPropagation(); S.fwFlt = b.getAttribute('data-fwflt'); redraw(); return; }
    if ((b = e.target.closest('[data-fwmore]'))) { e.stopPropagation(); S.fwMore = !S.fwMore; redraw(); return; }
    if ((b = e.target.closest('[data-fwset]'))) { e.stopPropagation(); S.fwSet = !S.fwSet; redraw(); return; }
    if ((b = e.target.closest('[data-fwoff]'))) { e.stopPropagation(); unfollow(d, b.getAttribute('data-fwoff'), b.getAttribute('data-fwk')); redraw(); return; }
    if ((b = e.target.closest('[data-fwlv]'))) { e.stopPropagation(); var F = get(d), box = b.getAttribute('data-fww') === 'c' ? F.c : F.p, f = box[b.getAttribute('data-fwk')]; if (f) { f.lvl = b.getAttribute('data-fwlv'); save(d, F); } redraw(); return; }
    if ((b = e.target.closest('[data-fwon]'))) {
      e.stopPropagation(); var w = b.getAttribute('data-fwon'), kk = b.getAttribute('data-fwk');
      if (w === 'c') follow(d, 'c', kk, { name: kk }); else { var i2 = infoOf(d, kk); if (i2) follow(d, 'p', kk, i2); }
      redraw(); return;
    }
  }, true);
  document.addEventListener('input', function (e) {
    if (!e.target || !e.target.hasAttribute || !e.target.hasAttribute('data-fwq') || !S.data) return;
    S.fwQ = e.target.value; var box = e.target.parentNode.querySelector('[data-fwlist]'); if (box) box.innerHTML = candHtml(S.data, get(S.data));
  });

  css();
  Y.mods.follow = { tick: tick, tab: tab, star: star, follow: follow, unfollow: unfollow, isOn: isOn, auto: auto, load: load, _get: get, _want: want, _brief: briefLines };
  Y.follow = { auto: auto, isOn: isOn, MAXAUTO: MAXAUTO };
})();
