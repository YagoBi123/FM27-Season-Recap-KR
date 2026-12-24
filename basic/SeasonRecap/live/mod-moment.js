/* moment-v1 (jacob 12-22 "나오는 타이밍도 잘 만들어" + "연장이나 승부차기같은 변수도생각하고" + "1,2차전있는경우도생각하고"): WHEN a win, a title or
   promotion and a MOM scene from the coin shop may play, and with which words. The scene itself is drawn inside FM (ReportPanel.InFmMoment.cs).
   Rules: only once the match is truly over; a level cup tie waits for extra time and the shoot-out; a first leg says so; a second leg counts by
   the aggregate; a title counts the moment nobody can catch us, and takes the place of that day's win scene.
   One scene a match (jacob 12-24 "한경기에 하나씩이 좋을거같은데"): title, else win, else MOM if he is ours. One that is not worn or is switched off passes its turn on.
   Anything unknown = no scene. Loaded by app.js only while such an item is worn. Nothing here writes to a save. */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {}; Y.mods = Y.mods || {};
  var LEN = { scarf: 5.2, stamp: 5.2, fire: 5.2, bus: 5.2, flag: 5.2, magnet: 5.4, drum: 5, lift: 6.4, grave: 7.2, table: 6.4, star: 6.4, cast: 6.6, parade: 6.6, peak: 6.6 };
  // A win and an ordinary MOM stay for three seconds (ReportPanel.InFmMomentBand.cs MomentShort); a title plays in full.
  // moment-here-v1 (jacob 12-24 "넘 뜬금없이 늦게나온다"): a scene of a match is decided while FM still shows that match, or not at all.
  var SHORT = 3.2, SETTLE = 650, LATE = 45000, RIVALS = 5000;
  var S = null, busyTill = 0, post = send;
  function day(x) { return String(x || '').slice(0, 10); }
  function num(x) { if (x == null || x === '') return null; var n = parseInt(x, 10); return isNaN(n) ? null : n; }
  function stage(s, m, g) { return [s.fx && s.fx.stage, m && m.stage, g && g.stage].filter(Boolean).join(' '); }

  // ---- pure rules (dev/checks/cases/moment_test.js) ----
  // Is the match over? A match left early hands over an old score, so short of 85' FM's own result is awaited.
  // moment-band-v1: the trophy ceremony lasts some 40 s after the whistle and most matches reach the team talk within 5 s, so a cup that is
  // settled at full time does not wait for FM's 'done' (settled = settledCup below). A level one still does: extra time may follow.
  function over(m, league, min, settled) {
    if (!m) return false;
    var p = String(m.period || ''), late = /full|extra|penalt|shoot|연장|승부|종료/i.test(p);
    if (m.done) return late || min == null || min >= 85;
    return !!(league || settled && (min == null || min >= 85)) && /^\s*full\s*-?\s*time\s*$/i.test(p);   // a cup's full time may only be the 90th minute
  }
  // o: {us, them, leg, agg}. No extra time can follow: a first leg never has it, a second leg goes by the sum, a single tie by the score.
  function settledCup(o) {
    if (o.us == null || o.them == null) return false;
    return o.leg === 1 || (o.leg === 2 ? !!o.agg && o.agg.f !== o.agg.a : o.us !== o.them);
  }
  function leg(fx, st, later) {
    if (fx && fx.leg2 || /2\s*차전|(2nd|second) leg/i.test(st)) return 2;
    if (/1\s*차전|(1st|first) leg/i.test(st) || later) return 1;
    return 0;
  }
  function isFinal(st) { return /결승|\bfinal\b/i.test(st) && !/준결승|준준결승|8강|4강|1\s*\/|semi|quarter|final (stage|phase|round)|결승\s*(토너먼트|라운드|진출)/i.test(st); }
  // null = not known yet. o: {us, them, league, leg, agg:{f,a}, pens:{w,u,t}, extra, said:{win,lost} from FM's own result}
  function verdict(o) {
    var no = { win: false }, pen = o.pens && o.pens.w ? o.pens : null, penTx = pen ? '승부차기' + (pen.u != null && pen.t != null ? ' ' + pen.u + ' - ' + pen.t : '') : '';
    if (o.us == null || o.them == null) return null;
    if (o.league || o.leg === 1) return o.us > o.them ? { win: true, sub: o.leg === 1 ? '1차전' : '' } : no;
    if (o.leg === 2) {
      if (!o.agg) return null;
      var f = o.agg.f, a = o.agg.a, tx = '합계 ' + f + ' - ' + a;
      if (f > a) return { win: true, thru: true, sub: tx };
      if (f < a) return no;
      return !pen ? null : pen.w === 'W' ? { win: true, thru: true, sub: penTx } : no;   // level: extra time or the shoot-out decides
    }
    if (o.us > o.them) return { win: true, sub: o.extra ? '연장전' : '' };
    if (o.us < o.them) return no;
    if (pen) return pen.w === 'W' ? { win: true, sub: penTx } : no;
    return o.drawn ? no : null;   // a level group match is a draw only once FM has written it down
  }
  // The table right after this match, before FM shows it. rows: {mine, team, points, left}. Others may still win everything they have left.
  function clinch(rows, cut, opp, us, them, included, othersLose) {
    var me = rows.filter(function (r) { return r.mine; })[0]; if (!me || me.points == null || rows.length < 4) return '';
    var gain = included ? 0 : us > them ? 3 : us === them ? 1 : 0, mine = me.points + gain, best = 1;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i]; if (r.mine) continue; if (r.points == null || r.left == null) return '';
      var p = r.points, left = r.left;
      if (!included && r.team === opp) { p += us < them ? 3 : us === them ? 1 : 0; left = Math.max(0, left - 1); }
      else if (othersLose) left = Math.max(0, left - 1);
      if (p + 3 * left >= mine) best++;
    }
    return best === 1 ? 'champion' : cut && best <= cut ? 'up' : '';
  }
  function upper(div) {
    var t = /스코틀|scot|아일랜드|ireland/i.test(String(div || '')) ? '' : String(div || ''), L = [[/리그\s*투|league two/i, '리그 원'], [/리그\s*원|league one/i, '챔피언십'], [/챔피언십|championship/i, '프리미어리그'], [/내셔널|national league/i, '리그 투'], [/k\s*리그\s*2|k league 2/i, 'K리그1'], [/2\.\s*분데스|2\.\s*bundes/i, '분데스리가']];
    for (var i = 0; i < L.length; i++) if (L[i][0].test(t)) return L[i][1];
    return '';
  }
  function keepers(men, squad, theirs, clean) {
    var on = (men || []).filter(function (p) { return p && p.name && !p.gone && p.off == null; }), pos = {};
    (squad || []).forEach(function (p) { if (p && p.name && (p.keeper || /(^|[^A-Z])GK([^A-Z]|$)|골키퍼/i.test(String(p.pos || p.position || '')))) pos[clean(p.name)] = 1; });
    var gk = on.filter(function (p) { return pos[clean(p.name)]; }), out = [];
    if (gk.length !== 1) return [];   // unknown or two: never a guess
    var full = clean(gk[0].name), last = full.split(' ').pop();
    out.push(full);
    if (last !== full && last.length > 1 && !on.concat(theirs || []).some(function (p) { return p && p.name && clean(p.name) !== full && clean(p.name).split(' ').pop() === last; })) out.push(last);
    return out;
  }
  function manStats(p) {
    var L = [[p.goals, '', '골'], [p.assists, '', '도움'], [p.saves, '선방 ', ''], [p.keyPasses, '키패스 ', ''], [p.tackles, '태클 ', ''], [p.interceptions, '가로채기 ', ''], [p.onTarget, '유효 슈팅 ', '']];
    return L.filter(function (x) { return x[0] > 0; }).slice(0, 3).map(function (x) { return x[1] + x[0] + x[2]; });
  }

  // ---- what is worn ----
  function wornOf(text) { var w = {}; String(text || '').split(/\s+/).forEach(function (x) { var m = /^(win|cup|mom|save)-([a-z]{2,10})$/.exec(x); if (m) w[m[1]] = m[2]; }); return w; }

  // ---- every read of the live data ----
  function tick(d, worn, X, quiet) {
    if (!d || !d.club) return;
    var who = (d.career || '') + '|' + d.club, w = wornOf(worn), m = d.liveMatch && d.liveMatch.match;
    if (!S || S.who !== who) S = { who: who, first: true, trophies: null };
    if (m && (m.home !== d.club && m.away !== d.club)) m = null;
    saveTick(d, w, m, X);
    if (m) {
      var id = [day(m.date), m.home, m.away, m.gcRun || ''].join('|'), day0 = day(m.date || d.gameDate);
      if (m.live && !m.done && (!S.game || S.game.id !== id)) {
        var opp = X.clean(m.home === d.club ? m.away : m.home), next = (d.nextRaw || d.next || []).filter(function (g) { return g && X.clean(g.opp || '') === opp; });
        var fx = next.filter(function (g) { return day(g.date) === day0; })[0] || null, me = (d.table || []).filter(function (r) { return r.mine; })[0];
        S.game = { id: id, day: day0, opp: opp, fx: fx, played: me ? +me.played || 0 : null,
          later: !!fx && next.some(function (g) { return g.leg2 && g.comp === fx.comp && day(g.date) > day0; }) };
      }
      if (S.game && S.game.id === id) {
        var q = S.game; q.m = m;
        if (!q.over) {
          var lg = q.fx ? !!q.fx.league : false;
          if (over(m, lg, X.minute(m), !lg && settledCup(cupNow(d, m, q, X)))) { q.over = Date.now(); setTimeout(function () { settle(q, X); }, SETTLE + 50); }   // one more read: a goal chalked off at the whistle
        }
      }
    }
    var s = S.game;
    if (s && !s.over && m && m.done) settle(s, X);   // ended from FM's menu before 85': waits for FM's own result
    else if (s && !s.told && !m && s.m) { s.gone = s.gone || Date.now(); if (Date.now() - s.gone > 3000) s.told = true; }   // left (one lost read is not leaving): no scene follows him to another screen
    else if (s && s.over && !s.told) settle(s, X);
    if (s && m) s.gone = 0;
    if (!(s && s.m && !s.told && (m && m.live || s.over))) laterTitle(d, w, X, quiet || S.first);
    S.first = false;
  }

  function cupNow(d, m, q, X) {
    var h = num(m._rawHs != null ? m._rawHs : m.hs), a = num(m._rawAs != null ? m._rawAs : m['as']), mine = m.home === d.club, L = leg(q.fx, stage(q, m, null), q.later), sum = L === 1 ? null : X.agg(d, m);
    return { us: mine ? h : a, them: mine ? a : h, leg: sum ? 2 : L, agg: sum };
  }

  function settle(s, X) {
    var d = X.data(); if (!d || !S || S.game !== s || s.told) return;
    var w = wornOf(X.worn()), m = s.m, mine = m.home === d.club, now = Date.now();
    var g = (d.recent || []).filter(function (r) { return r && day(r.date) === s.day && r.gf != null && r.ga != null && (!r.opp || X.clean(r.opp) === s.opp); })[0] || null;
    if (!s.over && !g) return;
    s.over = s.over || now;
    if (now - s.over < SETTLE) return;
    if (now - s.over > LATE) { s.told = true; return; }
    var hs = num(m._rawHs != null ? m._rawHs : m.hs), as = num(m._rawAs != null ? m._rawAs : m['as']), us = g ? +g.gf : mine ? hs : as, them = g ? +g.ga : mine ? as : hs;
    var league = g ? !!g.league : !!(s.fx && s.fx.league), st = stage(s, m, g), pens = X.pens(d, m), tie = g ? X.tie(d, g) : null, L = league ? 0 : leg(s.fx, st, s.later);
    if (g && (g.penWin || g.penLoss)) pens = { w: g.penWin ? 'W' : 'L', u: pens && pens.u, t: pens && pens.t };
    else if (!league && !pens && us === them && !!m.homeWon !== !!m.awayWon) pens = { w: !!m.homeWon === mine ? 'W' : 'L' };
    if (tie) L = 2;
    var v = verdict({ us: us, them: them, league: league, leg: L, agg: tie || (L === 2 ? X.agg(d, m) : null), pens: pens, extra: /extra|연장/i.test(String(m.period || '')) || (X.minute(m) || 0) > 100, drawn: !!g && L !== 2 && now - s.over > 8000 });
    if (!v) return;
    var kind = '', comp = g && g.comp || m.comp || s.fx && s.fx.comp || '';
    if (league) {
      var me = (d.table || []).filter(function (r) { return r.mine; })[0], inc = !!me && s.played != null && (+me.played || 0) > s.played, sim = X.sane(d, inc ? 0 : 1) ? X.sim(d) || [] : [];
      kind = clinch(sim, X.cut(d), s.opp, us, them, inc);
      if (kind && has(d, kind)) kind = '';
      // It may be settled today by the other results: the win waits for them a little, so the day has one scene, not two.
      if (!kind && w.cup && now - s.over < RIVALS) { var may = clinch(sim, X.cut(d), s.opp, us, them, inc, !inc); if (may && !has(d, may)) return; }
    } else if (v.win && (isFinal(st) || X.final && X.final(d, m)) && L !== 1) {
      var lad = (d.table || []).filter(function (r) { return r.mine; })[0];
      kind = /play-?\s?off|플레이오프/i.test(comp + ' ' + st) && lad && lad.zone === 'playoff' && X.zoneName('playoff') ? 'playoff' : /play-?\s?off|플레이오프/i.test(comp + ' ' + st) ? '' : 'cup';
    }
    s.told = true;
    if (once('m|' + S.who + '|' + s.id)) return;
    var H = { club: d.color, num: { h: mine ? us : them, a: mine ? them : us }, text: { home: m.home, away: m.away, club: d.club, win: d.club + (v.thru ? ' 진출' : ' 승리'), comp: comp, sub: v.sub || '' }, on: v.thru ? ['thru'] : [] };
    var line = us == null || them == null ? '' : m.home + ' ' + H.num.h + ' : ' + H.num.a + ' ' + m.away; H.text.score = line;
    var turns = [], next = function () { var f = turns.shift(); if (f) f(); };   // a scene switched off in FM is refused: the next one has its turn
    if (kind && w.cup) turns.push(function () { title(d, w, X, kind, comp, line, next); });
    else if (kind) mark(d, kind, comp);   // the scene is not worn: do not bring it up later as news
    if (v.win && w.win) turns.push(function () { play('w|' + s.id, w.win, 0, H, { h: X.logo(d, m, 'home'), a: X.logo(d, m, 'away'), u: X.crest(d) }, true, next); });
    if (w.mom) turns.push(function () { mom(d, w, X, s, 0); });
    next();
  }

  // MOM: FM's own man of the match, when he is one of ours. FM may write him down a moment after the whistle.
  function mom(d, w, X, s, tries) {
    if (s.cup) return;   // a cup came in while FM was still choosing him
    var m = s.m, men = (m.home === d.club ? m.hMen : m.aMen) || [], who = X.clean(m.potm || ''), p = who && men.filter(function (q) { return q && X.clean(q.name) === who; })[0];
    if (!who) { if (tries < 5) setTimeout(function () { if (S && S.game === s) mom(X.data() || d, w, X, s, tries + 1); }, 1500); return; }
    var rate = p && (m.potmRating || p.rating); if (!p || !rate) return;
    var words = who.split(' '), last = words.pop(), st = manStats(p), t = { name: who, first: words.join(' '), last: last, shirt: last.toUpperCase(), rate: (+rate).toFixed(1), stats: st.join(' · ') };
    st.forEach(function (x, i) { t['s' + i] = x; });
    var sq = (d.squad || []).filter(function (q) { return q && X.clean(q.name) === who; })[0] || {}, no = num(p.no != null ? p.no : sq.number);
    play('p|' + s.id, w.mom, 2, { club: d.color, num: no == null ? {} : { no: no }, text: t }, { p: sq.id != null ? '/img/face/' + sq.id : '', u: X.crest(d) }, true);
  }

  // ---- titles and promotions ----
  function seenKey(d) { return 'yagobi.momentup.' + (d.career || d.club); }
  function tag(d, kind, comp) { return (d.season || '') + '|' + (kind === 'champion' || kind === 'up' ? kind : kind === 'playoff' ? 'up' : 'cup:' + norm(comp)); }
  function norm(x) { return String(x || '').replace(/\s+/g, '').toLowerCase(); }
  function load(k) { try { var v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v.slice(-60))); } catch (e) { } }
  function has(d, kind, comp) { return load(seenKey(d)).indexOf(tag(d, kind, comp)) >= 0; }
  function mark(d, kind, comp) { var L = load(seenKey(d)), add = kind === 'champion' ? [tag(d, 'champion'), tag(d, 'up')] : [tag(d, kind, comp)]; add.forEach(function (t) { if (L.indexOf(t) < 0) L.push(t); }); store(seenKey(d), L); }
  function once(k) { var L = load('yagobi.momentdone'); if (L.indexOf(k) >= 0) return true; L.push(k); store('yagobi.momentdone', L); return false; }

  function title(d, w, X, kind, comp, score, refused) {
    mark(d, kind, comp);
    var up = kind === 'up' || kind === 'playoff', lg = d.division || '리그', nm = kind === 'cup' ? comp : lg, to = upper(lg), year = String(d.season || ''), t = { club: d.club, comp: nm, year: year, score: score || '' };
    t.upper = up ? to || '상위 리그' : '';
    var what = up ? t.upper + ' 승격' : nm + ' 우승';
    t.line = d.club + ', ' + what; t.line2 = what + (year ? ' · ' + year : '');
    if (kind !== 'cup') (d.table || []).filter(function (r) { return r.team && !r.mine; }).sort(function (a, b) { return (b.points || 0) - (a.points || 0); }).slice(0, 5).forEach(function (r, i) { t['r' + i] = r.team; t['p' + i] = String(r.points == null ? '' : r.points); });
    play('t|' + S.who + '|' + tag(d, kind, comp), w.cup, 0, { club: d.color, on: up ? ['up'] : [], num: {}, text: t }, { u: X.crest(d), t: up ? '' : '/img/trophy/' + encodeURIComponent(nm) }, false, refused);
  }
  // Settled on a day without our match, or a cup the final whistle did not name: once, and never for something older than this visit.
  function laterTitle(d, w, X, quiet) {
    if (S.game && S.game.m && !S.game.told && S.game.over) return;
    var z = X.sane(d, 0) ? X.zone(d) : ''; if (z !== 'champion' && z !== 'up') z = '';
    if (z && !has(d, z)) { if (quiet || !w.cup || d.seasonComplete && !S.game) mark(d, z); else title(d, w, X, z, ''); }
    var T = X.trophies(d); if (!T) return;
    if (!S.trophies) { S.trophies = {}; T.forEach(function (t) { S.trophies[t.key] = 1; }); return; }
    T.forEach(function (t) {
      if (S.trophies[t.key]) return; S.trophies[t.key] = 1;
      var lg = norm(t.name) === norm(d.division), same = load(seenKey(d)).some(function (k) { var c = /\|cup:(.+)$/.exec(k); return c && k.indexOf((d.season || '') + '|') === 0 && (norm(t.name).indexOf(c[1]) >= 0 || c[1].indexOf(norm(t.name)) >= 0); });
      if (quiet || !w.cup || lg || same) return;
      var o = S.game && S.game.m, now = d.liveMatch && d.liveMatch.match;   // only while its match is still on the screen; the score ties it to that match in FM
      if (!o || !now || !(now.live || now.done)) { mark(d, 'cup', t.name); return; }
      S.game.cup = true;
      title(d, w, X, 'cup', t.name, o.home + ' ' + num(o.hs) + ' : ' + num(o['as']) + ' ' + o.away);
    });
  }

  // ---- saves: only who and what; FM's commentary line decides when ----
  function saveTick(d, w, m, X) {
    var on = w.save && m && m.live && !m.done, ours = on && (m.home === d.club ? m.hMen : m.aMen), names = on ? keepers(ours, d.squad, m.home === d.club ? m.aMen : m.hMen, X.clean) : [];
    var k = names.length ? w.save + '|' + names.join('|') + '|' + (d.color || '') : '';
    if (k === (S.save || '') && (!k || Date.now() - S.saveAt < 60000)) return;
    S.save = k; S.saveAt = Date.now();
    post({ save: k ? { id: w.save, gk: names, club: d.color || '' } : null });
  }

  // ---- sending ----
  function picture(src) {
    return new Promise(function (done) {
      if (!src) return done(null);
      var im = new Image(), t = setTimeout(function () { done(null); }, 2000);
      im.onload = function () {
        clearTimeout(t);
        try {
          var q = Math.min(1, 256 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.naturalWidth * q)); c.height = Math.max(1, Math.round(im.naturalHeight * q));
          var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
          done(c.toDataURL('image/png').split(',')[1]);
        } catch (e) { done(null); }
      };
      im.onerror = function () { clearTimeout(t); done(null); };
      im.src = src;
    });
  }
  function play(key, id, order, body, pics, short, refused) {
    var now = Date.now(), len = (short ? SHORT : LEN[id] || 5) * 1000 + 500; busyTill = Math.max(busyTill, now + 1500) + len;
    var names = Object.keys(pics || {}).filter(function (k) { return pics[k]; });
    Promise.all(names.map(function (k) { return picture(pics[k]); })).then(function (got) {
      var img = {}; names.forEach(function (k, i) { if (got[i]) img[k] = got[i]; });
      var num0 = {}, text = {}; Object.keys(body.num || {}).forEach(function (k) { if (body.num[k] != null) num0[k] = String(body.num[k]); });
      Object.keys(body.text || {}).forEach(function (k) { var v = String(body.text[k] == null ? '' : body.text[k]).replace(/[<>\u0000-\u001f]/g, '').trim(); if (v) text[k] = v.slice(0, 80); });
      post({ play: { key: key, id: id, order: order, club: body.club || '', on: body.on || [], num: num0, text: text, img: img } }, function () { busyTill -= len; if (refused) refused(); });   // switched off in FM: nothing to wait for
    });
  }
  function send(o, refused) { try { fetch('/api/moment', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }).then(function (r) { return r.json(); }).then(function (j) { if (refused && j && j.ok === false) refused(); }).catch(function () { }); } catch (e) { } }

  Y.mods.moment = {
    tick: tick,
    // The result window comes after the scenes: how long it still has to wait, 20 s at most.
    wait: function () { return Math.max(0, Math.min(20000, busyTill - Date.now())); },
    off: function () { if (S && S.save) post({ save: null }); S = null; },
    _t: { over: over, settledCup: settledCup, leg: leg, isFinal: isFinal, verdict: verdict, clinch: clinch, keepers: keepers, upper: upper, stats: manStats, hook: function (f) { post = f || send; }, reset: function () { S = null; busyTill = 0; } }
  };
})();
