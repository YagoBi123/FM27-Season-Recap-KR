/* Yagobi — infm-push-v1: App -> DLL draw channel (GET /api/infm, POST /api/infm/push).
   Polls switch state at most 1/s; sends JSON only on change (plus 6 s keepalive while cards are up).
   Read-only on FM; zero win probability anywhere. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.infm)) return;
  Y.mods = Y.mods || {};

  var S = {
    pollAt: 0, pollBusy: false, pushAt: 0, pushBusy: false,
    on: false, words: [], acceptedBoard: '', lastSig: '', lastData: null, timer: 0
  };

  function fjWanted() { return hasWord('scorer') || hasWord('goal') || hasWord('scorerchat'); }   // fj-goal-v1 (PC kmix8a: 'scorer' left the switch, so the GOAL band lost its name feed)
  function hasWord(w) { return S.words.indexOf(w) >= 0; }
  // board-web-v1: 'boardchat' = the 정보판 is drawn by the chat window. The deck is built the same way, only its destination differs.
  function boardWord() { return hasWord('board') || hasWord('boardchat'); }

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

  // min-added-v1 (jacob PC 12-22: a 45+1' goal read 46' on the 정보판, 45' in the 비서 strip, 45+1' on the goal card): the web pieces say
  // added time the way FM does. Which half it is comes from FM's period (mcHalf), never from the minute alone.
  function minuteShown(m) {
    var raw = minuteLabel(m), c = /^(\d{1,3}):(\d{2})/.exec(raw);
    try { if (Y.mcHalf && Y.mcHalf(m) === 'ht') return '하프타임'; } catch (_) {}
    if (!c) return raw;
    var mins = Math.max(1, +c[1] + (+c[2] > 0 ? 1 : 0)), half = '';
    try { half = Y.mcHalf ? Y.mcHalf(m) : ''; } catch (_) { half = ''; }
    if (half === '1h' && mins > 45) return '45+' + (mins - 45) + "'";
    if (half === '2h' && mins > 90 && mins <= 105 && !/extra|pen/i.test(String(m.period || ''))) return '90+' + (mins - 90) + "'";
    return raw;
  }
  // Only kick-off travels through this channel. The break and final reports stay in the app.
  var MC = { calcAt: 0, cached: null, preShownId: '', preUntil: 0, preItem: null };

  function cn(s) { return Y.cleanName ? Y.cleanName(s || '') : String(s || '').trim(); }
  function ln(s) { return Y.lastName ? Y.lastName(cn(s)) : cn(s); }
  // sub-face-v1 (jacob PC 12-22, 82': O'Neill and Adams came on without a face): FM's live list has names but no player ids, so the
  // photo is found through our squad by name. The table is made once per squad; two men with one name get no photo rather than the wrong one.
  var MEN = { of:null, by:{} };
  function squadMan(d, name) {
    var L = d && d.squad; if (!Array.isArray(L)) return null;
    if (MEN.of !== L) { MEN = { of:L, by:{} }; L.forEach(function (q) { if (q && q.name) { var k = cn(q.name); MEN.by[k] = k in MEN.by ? null : q; } }); }
    return Object.prototype.hasOwnProperty.call(MEN.by, cn(name)) ? MEN.by[cn(name)] : null;
  }
  function faceOf(d, p) {
    var id = p && p.id; if (!/^\d+$/.test(String(id))) id = p && p.name ? (squadMan(d, p.name) || {}).id : null;
    return /^\d+$/.test(String(id)) ? '/img/face/' + id : undefined;
  }
  // board-set-v1: one man as the board draws him: short name, full name (the in-FM card finds the photo by it), shirt, photo. An opponent comes with
  // the ID his photo has in the face packs (pair-face-v1), or with his shirt alone.
  function picMan(d, p, theirs) {
    var q = !theirs && squadMan(d, p.name), n = +p.no || +p.number || +(q && q.number) || 0;
    return { n:boardText(ln(p.name),16), w:theirs ? (p.pf ? '#' + p.pf : undefined) : boardText(p.name,60), no:n > 0 && n < 100 ? n : undefined, f:theirs ? (p.pf ? '/img/pface/' + p.pf : undefined) : faceOf(d, p) };
  }
  //   solo: his face at the left, his name over one large figure (hot = orange), up to three more figures at the right
  function picSolo(d, p, v, u, x, more) { return Object.assign({ t:'solo' }, picMan(d, p), { v:String(v), u:u, x:(x || []).filter(function (r) { return r && r.v != null && r.v !== ''; }).slice(0,3) }, more); }
  function matchKey(m) { return [String((m && m.date) || '').slice(0, 10), cn(m && m.home), cn(m && m.away)].join('|'); }
  function isOurFixture(d, m) {
    if (!d || !d.club || !m || !m.home || !m.away) return false;
    var club = cn(d.club);
    return cn(m.home) === club || cn(m.away) === club;
  }
  function isFtPeriod(per) { return /^(FullTime|FT|AfterExtraTime|AfterPenalties)$/i.test(String(per || '').trim()) || /경기\s*종료/.test(String(per || '')); }
  // crest-url-v1 (jacob PC 12-23, 실시간 순위: letters in circles where the home table shows crests): a table row carries the club's
  // picture as a number, and the board needs the address the rest of the app makes from it (own club → /img/crest).
  function logoUrl(logo, team) {
    if (logo == null || logo === '') return undefined;
    if (typeof logo === 'string' && /^(\/|data:image\/)/.test(logo)) return logo;
    try { return (Y.logoSrc ? Y.logoSrc(logo, team) : '/img/club/' + logo) || undefined; } catch (e) { return undefined; }
  }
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

  // under-v1 (jacob 12-25 00:33 KST "B로 전부"): the small second row of a thin line. Parts between '|', *strong*; a part that is not known is left out.
  function lowRow(parts) { return parts.filter(Boolean).join('|'); }
  function preUnder(d, m, mh, g, P) {
    var win = null, met = null;
    try { win = Y.ftPlace && Y.ftPlace(d, m, mh, 1, 0); } catch (e) { win = null; }
    var all = (g && g.meetings && g.meetings.length ? g.meetings : []).filter(function (x) { return x && x.gf != null && x.ga != null; });
    met = all.slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); })[0];
    var rec = !met && P && P.oppInfo && P.oppInfo.rec;
    if (rec && rec.hs != null && rec['as'] != null) { var ours = rec.mineHome != null ? rec.mineHome : cn(rec.home) === cn(d.club); met = { gf: ours ? rec.hs : rec['as'], ga: ours ? rec['as'] : rec.hs }; }
    return lowRow([win && +win.pos > 0 ? '오늘 이기면 *' + win.pos + '위*' : '', met ? '지난 맞대결 *' + (+met.gf) + ':' + (+met.ga) + '*' : '']);
  }
  // Another man for the same place: fit, not on the pitch already, the best season rating. `from` = only these names.
  function standIn(d, name, from, busy) {
    var him = squadMan(d, name), pos = him && String(him.pos || him.position || '').trim(); if (!pos) return '';
    var ok = from && from.map(function (p) { return cn(p && p.name); });
    var L = (d.squad || []).filter(function (p) { return p && p.name && p !== him && String(p.pos || p.position || '').trim() === pos && !p.injured && !p.loanedOut && +p.rating > 0 && (+p.apps || 0) >= 3 && (!ok || ok.indexOf(cn(p.name)) >= 0) && !(busy && busy[cn(p.name)]); })
      .sort(function (a, b) { return b.rating - a.rating; });
    return L[0] ? (from ? '벤치 ' : '같은 자리 ') + '*' + ln(L[0].name) + '* 시즌 *' + (+L[0].rating).toFixed(2) + '*' : '';
  }
  // How many of our fixtures lie inside the days he is out. Only when the days and the fixtures are known.
  function missed(d, x) {
    var days = +x.days, from = Date.parse(String(d.gameDate || '').slice(0, 10)); if (!(days > 0) || isNaN(from)) return '';
    var F = Array.isArray(d.fixtures) && d.fixtures.length ? d.fixtures.filter(function (g) { return g && !g.r && g.gf == null; }).map(function (g) { return g.d; }) : [];
    if (!F.length) return '';
    var n = F.filter(function (t) { var at = Date.parse(String(t || '').slice(0, 10)); return at > from && at < from + days * 864e5; }).length;
    return n ? '*' + n + '경기* 결장' : '';
  }
  function buildPreCard(d, m, mh, id, now) {
    if (Y.loadMod && (!Y.mods || !Y.mods.paper)) Y.loadMod('paper');
    var opp = mh ? m.away : m.home, g = (d.next || [])[0];
    if (!g || cn(g.opp) !== cn(opp)) g = { date: m.date || d.gameDate, opp: opp, home: mh, comp: m.comp || '', league: true };
    var cup = cupOf(d, m), P = null;
    try { P = Y.mods && Y.mods.paper && Y.mods.paper.build ? Y.mods.paper.build(d, g) : null; } catch (e) { P = null; }
    var opRow = cup ? null : (P && P.oppInfo && P.oppInfo.row) || findRow(d.table, opp);   // cup-talk-v1: no league places before a cup match
    var meRow = cup ? null : findRow(d.table, '__mine__');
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
    if (cup && Y.lgTalk(pt, cup.name)) pt = '';
    if (pt && !/확률/.test(pt)) lines.push({ t: pt, s: 'dim', b: false });

    // The board opens a match with both places and both forms: this card then brings only what the board does not say.
    var said = boardWord(); if (said || cup) rows = [];
    // line-v1: the pieces of the thin line inside FM
    var bits = { place: said || !(opRow && opRow.pos) ? '' : opRow.pos + '위', form: said || opForm === '-' ? '' : opForm.replace(/-/g, ''),
      watch: watch && watch.name ? ln(watch.name) + (watch.rating ? ' ' + (+watch.rating).toFixed(1) : '') : '', note: pt && !/확률/.test(pt) ? pt : '', under: preUnder(d, m, mh, g, P) };
    MC.preShownId = id;
    if (!rows.length && !lines.length) { MC.preUntil = 0; return (MC.preItem = null); }
    MC.preUntil = now + 20000;
    return (MC.preItem = {
      id: 'mcard-pre-' + id, kind: 'card', place: 'tr', ttl: ovTime('mcard', 20, 8, 40), ours: true,
      title: '킥오프 · vs ' + cn(opp),
      sub: [opRow && opRow.pos ? opRow.pos + '위' : '', m.comp || ''].filter(Boolean).join(' · '),
      rows: rows, lines: lines, line: bits
    });
  }
  function collectMatchCards(d, now, out) {
    if (!hasWord('mcard') || !d) { MC.cached = null; return; }
    if (now - MC.calcAt < 950 && MC.cached) { out.push(MC.cached); return; }
    MC.calcAt = now;

    var rawM = d.liveMatch && d.liveMatch.match;
    if (rawM && rawM.replay === 'True') { MC.cached = null; return; }
    var m = (rawM && isOurFixture(d, rawM)) ? rawM : null;
    var card = null;
    if (m && m.live && !m.done && !isFtPeriod(m.period)) {
      var id = matchKey(m), mh = m.mineHome ?? (cn(m.home) === cn(d.club));
      var half = Y.mcHalf ? Y.mcHalf(m) : '';
      var mn = Y.mcMinute ? Y.mcMinute(m) : null;
      if (half === 'ht') {
        MC.preUntil = 0;
      } else if (MC.preShownId === id && now < MC.preUntil && half === '1h') {
        card = MC.preItem;
      } else if (MC.preShownId !== id && half === '1h' && (mn == null || mn <= 1) && (+m.hs || 0) === 0 && (+m['as'] || 0) === 0) {
        card = buildPreCard(d, m, mh, id, now);
      }
    }
    MC.cached = card;
    if (card) out.push(card);
  }

  // Short notices
  var NT = {
    seededKey: '', injKnown: {}, incKnown: {}, incMid: '', tfKnown: {}, sigKnown: {}, achKnown: {},
    queue: [], active: null, scanAt: 0, nextShowAt: 0
  };

  function ntLn(s) { return Y.lastName ? Y.lastName(cn(s)) : cn(s); }
  function ntJos(w, a, b) { return Y.jos ? Y.jos(w, a, b) : (w + a); }
  function ntDayOf(d) { return String((d && d.gameDate) || '').slice(0, 10) || new Date().toISOString().slice(0, 10); }
  function ntBaseKey(d) { return (Y.careerKey ? Y.careerKey(d, 'infm.ntbase') : String((d && d.career) || '')) + '|' + cn(d && d.club); }
  function ntDayStore(d, save) {
    var day = ntDayOf(d), sk = Y.careerKey ? Y.careerKey(d, 'infm.ntday') : ('yagobi.infm.ntday.' + cn(d && d.club));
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

  // line-v1 (jacob 12-24 "C. 얇은 한 줄"): bits = the pieces of the thin line inside FM (tab, name, note, warn); title and line stay for the older card
  function ntEnqueue(d, key, title, line, tone, goalRel, faceId, bits) {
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
        kind: 'notice', place: 'bl', ttl: ovTime('notice', bits && bits.under ? 8 : 6, 3, 20), ours: true,
        title: title,
        img: faceId != null ? ('face:' + faceId) : 'none',
        lines: [{ t: line, s: tone || 'text', b: false }],
        line: bits || undefined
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
    if (txt) ntEnqueue(S.lastData, 'sig|' + det.k + '|' + ((det.o && (det.o.key || det.o.name)) || txt), '기록 · 이정표', txt, 'accent', true, null, ntRecord(det, txt));
  });

  // 'Stansfield · 시즌 20골' → the man and the record apart
  function ntRecord(s, txt) {
    var who = s && s.o && s.o.name ? ntLn(s.o.name) : '', cut = who && txt.indexOf(who) === 0 ? txt.slice(who.length).replace(/^[\s·]+/, '') : '';
    return cut ? { tab: '기록', name: who, note: cut } : { tab: '기록', name: '', note: txt };
  }

  function ntSeedBaseline(d) {
    NT.seededKey = ntBaseKey(d); NT.queue = []; NT.active = null;
    NT.injKnown = {}; (d.injuries || []).forEach(function (x) { if (x && x.player) NT.injKnown[cn(x.player) + '|' + (x.what || '')] = 1; });
    NT.tfKnown = {}; (Y.recentTransfers ? Y.recentTransfers(d, true) : []).forEach(function (e) { if (e && e.x) NT.tfKnown[(e.inbound ? 'in|' : 'out|') + cn(e.x.player) + '|' + (e.x.date || '')] = 1; });
    NT.sigKnown = {}; ((Y.loadJson && Y.loadJson('yagobi.fj.sig', [])) || []).forEach(function (s) { if (s && s.id) NT.sigKnown[s.id] = 1; });
    NT.achKnown = {}; (Y.yAchGot ? Y.yAchGot(d) : []).forEach(function (a) { if (a && a.id) NT.achKnown[a.id] = 1; });
  }
  function onNow(men) { var on = {}; (men || []).forEach(function (p) { if (p && p.name) on[cn(p.name)] = 1; }); return on; }
  function manUnder(d, name) { var p = squadMan(d, name); return p ? lowRow([+p.age > 0 ? '*' + p.age + '세*' : '', p.pos ? '*' + boardText(p.pos, 12) + '*' : '']) : ''; }
  function seasonUnder(d, name) { var p = squadMan(d, name); return p ? lowRow(['이번 시즌 *' + (+p.apps || 0) + '경기*', +p.goals > 0 ? '*' + p.goals + '골*' : '', +p.rating > 0 ? '평점 *' + (+p.rating).toFixed(2) + '*' : '']) : ''; }

  // Two notices of the match itself. They do not use up the five of the day, wait for nothing older and are dropped once they are late.
  function ntLive(d, key, title, line, until, bits, goalRel) {
    if (S.cfg && typeof S.cfg.notice === 'string' && S.cfg.notice.indexOf('rec') < 0) return;
    NT.queue.unshift({ key: key, live: until, goalRel: goalRel, item: { id: 'notice-' + key.replace(/[^0-9a-zA-Z가-힣_-]/g, '').slice(0, 28), kind: 'notice', place: 'bl', ttl: ovTime('notice', 8, 3, 20), ours: true, title: title, img: 'none', lines: [{ t: line, s: 'text', b: false }], line: bits } });
  }
  // Ten minutes after our man came on: his rating, and the shots of both sides since then beside the ten minutes before.
  function ntAfterSub(d, m, mh, now) {
    var min = Y.mcMinute ? Math.floor(+Y.mcMinute(m)) : NaN, mid = matchKey(m); if (!Number.isFinite(min)) return;
    if (NT.subMid !== mid) { NT.subMid = mid; NT.subDone = {}; NT.subN = 0; }
    var came = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && +p.on >= 10 && min - p.on >= 10 && min - p.on <= 12 && p.off == null && !p.gone && !p.red && !NT.subDone[+p.on]; });
    if (!came.length || (Y.mcHalf && Y.mcHalf(m) === 'ht')) return;
    var on = Math.min.apply(null, came.map(function (p) { return +p.on; })); came = came.filter(function (p) { return +p.on === on; }).sort(function (a, b) { return (+b.rating || 0) - (+a.rating || 0); });
    NT.subDone[on] = 1; if (NT.subN >= 3) return;
    var p0 = boardPoint(m, on - 10), p1 = p0 && boardPoint(m, on), p2 = p1 && boardPoint(m, on + 10); if (!p2) return;
    var a = mh ? 'h' : 'a', b = mh ? 'a' : 'h', bu = p1[a] - p0[a], bt = p1[b] - p0[b], u = p2[a] - p1[a], t = p2[b] - p1[b]; if (Math.min(bu, bt, u, t) < 0 || u + t + bu + bt < 2) return;
    NT.subN++; var man = came[0], rated = +man.rating > 0 ? ' ' + (+man.rating).toFixed(1) : '', who = ln(man.name) + (came.length > 1 ? ' 외 ' + (came.length - 1) + '명' : '');
    ntLive(d, 'sfx|' + mid + '|' + on, '교체 10분 뒤', who + ' 투입 10분' + rated + ', 슈팅 ' + u + ':' + t, now + 45000, { tab: min + '′', name: who, note: '투입 10분' + (came.length > 1 ? '' : rated), under: '투입 뒤 슈팅 *' + u + ':' + t + '*|그 전 10분 ' + bu + ':' + bt });
  }
  // A goal at another ground that moves our place. The board tells it itself, so this speaks only where no board stands.
  function ntOtherGoal(d, now) {
    if (boardWord() || !Y.raceLive) { NT.race = null; return; }
    var ev = Y.raceLive(NT.race || (NT.race = {}), d, now); if (!ev || NT.raceKey === ev.key) return; NT.raceKey = ev.key;
    var rows = ev.nk && ev.nk.pic && ev.nk.pic.rows || [], i = rows.findIndex(function (r) { return r.me; }), me = rows[i], near = me && (+me.pos === 1 ? rows[i + 1] : rows[i - 1]), move = String(ev.rank || '').replace(/^→\s*우리\s*/, '').replace(/^(\d+위)/, '*$1*');
    ntLive(d, 'oth|' + ev.key, '다른 구장 골', ev.title, now + 15000, { tab: '타구장', name: ev.title, note: '', under: lowRow([move ? '이대로면 ' + move : '', near ? near.pos + '위와 *' + (near.pts === me.pts ? '승점 같음*' : Math.abs(near.pts - me.pts) + '점* 차') : '']) }, true);
  }
  function ntSummaryNames(arr) { return arr.slice(0, 3).join(', ') + (arr.length > 3 ? ' …' : ''); }

  function ntScanSources(d) {
    if (!d || !d.club) return;
    if (NT.seededKey !== ntBaseKey(d)) { ntSeedBaseline(d); return; }
    var sq = d.squad || [], findPid = function (nm) { var p = sq.filter(function (q) { return q && cn(q.name) === cn(nm); })[0]; return p && p.id != null ? p.id : null; };

    // 1a. Live match our-player injuries
    var m = liveMatchOf(d);
    if (m) {
      var mid = [m.date || '', cn(m.home), cn(m.away)].join('|'), mh = m.mineHome ?? (cn(m.home) === cn(d.club));
      var incs = (mh ? m.hInc : m.aInc) || [], firstSee = NT.incMid !== mid;
      if (firstSee) { NT.incMid = mid; NT.incKnown = {}; }
      incs.forEach(function (inc) {
        if (!inc || !inc.p) return;
        var kind = Y.mcIncKind ? Y.mcIncKind(inc.type) : (String(inc.type) === '6' ? 'inj' : '');
        if (kind !== 'inj' && !/injur|부상/i.test(String(inc.type || ''))) return;
        var ik = cn(inc.p) + '|' + (inc.time || '');
        if (NT.incKnown[ik]) return;
        NT.incKnown[ik] = 1;
        if (!firstSee) ntEnqueue(d, 'minj|' + mid + '|' + ik, '경기 중 부상', ntJos(ntLn(inc.p), '이', '가') + ' 경기 중 부상 신호예요 (' + minuteLabel({ time: inc.time }) + ').', 'bad', false, findPid(inc.p), { tab: '부상', warn: true, name: ntLn(inc.p), note: [minuteLabel({ time: inc.time }), '경기 중 부상 신호'].filter(Boolean).join(' '), under: standIn(d, inc.p, ((mh ? m.hBench : m.aBench) || []), onNow((mh ? m.hMen : m.aMen))) });
      });
    }

    if (m && !ntSpoilHolding(d)) { try { ntAfterSub(d, m, mh, Date.now()); } catch (e1) { } try { ntOtherGoal(d, Date.now()); } catch (e2) { NT.race = null; } }

    // 1b. Training / squad injuries (bundled when >=2 arrive together)
    var newInj = [];
    (d.injuries || []).forEach(function (x) {
      if (!x || !x.player) return;
      var ik = cn(x.player) + '|' + (x.what || ''); if (NT.injKnown[ik]) return;
      NT.injKnown[ik] = 1; newInj.push({ x: x, ik: ik });
    });
    if (newInj.length === 1) {
      var ix = newInj[0].x, dur = String(ix.duration || '').replace(/(\d)\s+(?=[일주개월])/g, '$1');
      ntEnqueue(d, 'inj|' + newInj[0].ik, '부상 알림', ntJos(ntLn(ix.player), '이', '가') + ' ' + (ix.what ? ix.what + ' 부상으로 ' : '부상으로 ') + (dur ? dur + ' 정도 ' : '한동안 ') + '빠져요.', 'bad', false, findPid(ix.player), { tab: '부상', warn: true, name: ntLn(ix.player), note: [ix.what || '', dur ? dur + ' 결장' : '한동안 결장'].filter(Boolean).join(', '), under: lowRow([missed(d, ix), standIn(d, ix.player)]) });
    } else if (newInj.length > 1) {
      ntEnqueue(d, 'inj|grp|' + ntDayOf(d) + '|' + newInj.length, '부상 알림', '부상 선수 ' + newInj.length + '명: ' + ntSummaryNames(newInj.map(function (e) { return ntLn(e.x.player); })), 'bad', false, null, { tab: '부상', warn: true, name: newInj.length + '명', note: ntSummaryNames(newInj.map(function (e) { return ntLn(e.x.player); })) });
    }

    // 2. Completed transfers & loans (same phrasing as transferNewsHtml)
    (Y.recentTransfers ? Y.recentTransfers(d, true) : []).forEach(function (e) {
      if (!e || !e.x || e.x.pending || e.days > 1) return;
      var x = e.x, tk = (e.inbound ? 'in|' : 'out|') + cn(x.player) + '|' + (x.date || '');
      if (NT.tfKnown[tk]) return;
      NT.tfKnown[tk] = 1;
      var ttl = e.inbound ? (x.loan ? '임대 영입 완료' : '이적 영입 완료') : (x.loan ? '임대 이적 완료' : '이적 완료');
      var msg = e.inbound
        ? cn(x.player) + ' · ' + (x.club ? x.club + '에서 ' : '') + (x.loan ? '임대로 합류했어요.' : (x.free || !x.amount ? '자유 계약으로 영입했어요.' : '이적료 ' + (Y.moneyText ? Y.moneyText(d, x.fee, x.amount) : x.fee || '') + '에 영입했어요.'))
        : cn(x.player) + ' · ' + (x.club ? window.YG.ro(x.club) + ' ' : '') + (x.loan ? '임대 떠났어요.' : '이적이 완료됐어요.');
      ntEnqueue(d, 'tf|' + tk, ttl, msg, e.inbound ? 'good' : 'dim', false, findPid(x.player), { tab: e.inbound ? '영입' : x.loan ? '임대' : '이적', name: cn(x.player),
        note: e.inbound ? [x.club ? x.club + '에서' : '', x.loan ? '임대로 합류' : x.free || !x.amount ? '자유 계약으로 합류' : (Y.moneyText ? Y.moneyText(d, x.fee, x.amount) : x.fee || '') + '에 영입'].filter(Boolean).join(' ')
          : [x.club ? window.YG.ro(x.club) : '', x.loan ? '임대 떠남' : '이적'].filter(Boolean).join(' '),
        under: e.inbound ? manUnder(d, x.player) : '' });
    });

    // 3. Milestones & achievements (yagobi.fj.sig + newly earned achievements)
    ((Y.loadJson && Y.loadJson('yagobi.fj.sig', [])) || []).forEach(function (s) {
      if (!s || !s.id || NT.sigKnown[s.id]) return;
      NT.sigKnown[s.id] = 1;
      var txt = ntFormatSig(s);
      if (txt) ntEnqueue(d, 'sig|' + s.id, '기록 · 이정표', txt, 'accent', true, null, ntRecord(s, txt));
    });
    (Y.yAchGot ? Y.yAchGot(d) : []).forEach(function (a) {
      if (!a || !a.id || NT.achKnown[a.id]) return;
      NT.achKnown[a.id] = 1;
      ntEnqueue(d, 'ach|' + a.id, '업적 달성', a.name + (a.cat ? ' (' + a.cat + ')' : ''), 'accent', !!liveMatchOf(d), null, { tab: '업적', name: a.name, note: a.cat || '' });
    });

    // 4. Imminent contract-expiry notices (<= 6 months, bundled into one card per burst)
    if (d.gameDate) {
      var ck = Y.careerKey ? Y.careerKey(d, 'infm.ct.' + (d.season || '') + '.' + cn(d.club)) : ('yagobi.infm.ct.' + cn(d.club));
      var seenCt = (Y.loadJson && Y.loadJson(ck, null)) || {}, gd = Date.parse(d.gameDate), ctList = [];
      if (!isNaN(gd)) {
        for (var i = 0; i < sq.length; i++) {
          var p = sq[i]; if (!p || !p.name || p.loanedIn || !p.contract || (+p.apps || 0) < 5) continue;
          var pk = cn(p.name); if (seenCt[pk]) continue;
          var mos = (Date.parse(p.contract) - gd) / (86400000 * 30.4375);
          if (isNaN(mos) || mos <= 0 || mos > 6) continue;
          seenCt[pk] = 1; ctList.push({ pk: pk, mos: Math.max(1, Math.round(mos)), id: p.id });
        }
        if (ctList.length) {
          if (Y.saveJson) Y.saveJson(ck, seenCt);
          if (ctList.length === 1) ntEnqueue(d, 'ct|' + (d.season || '') + '|' + ctList[0].pk, '계약 만료 임박', ntLn(ctList[0].pk) + ' 계약이 ' + ctList[0].mos + '개월밖에 안 남았어요.', 'accent', false, ctList[0].id, { tab: '계약', name: ntLn(ctList[0].pk), note: '끝나기까지 ' + ctList[0].mos + '개월', under: seasonUnder(d, ctList[0].pk) });
          else ntEnqueue(d, 'ct|grp|' + (d.season || '') + '|' + ctList[0].pk + '|' + ctList.length, '계약 만료 임박', '계약 끝나는 선수 ' + ctList.length + '명: ' + ntSummaryNames(ctList.map(function (c) { return ntLn(c.pk); })), 'accent', false, null, { tab: '계약', name: ctList.length + '명', note: '곧 끝나요: ' + ntSummaryNames(ctList.map(function (c) { return ntLn(c.pk); })) });
        }
      }
    }
  }

  // pause-keep-v1: while the user has stopped FM, what is on show keeps the time it had left, and nothing new takes its place.
  var HOLD = { ms: null, on: false };
  function holdPieces(now) {
    var V = Y.ov3, ms = V && V.ovHeld ? V.ovHeld(now) : 0, dt = HOLD.ms == null ? 0 : ms - HOLD.ms;
    HOLD.ms = ms; HOLD.on = !!(V && V.ovPaused && V.ovPaused(now));
    if (!(dt > 0)) return;
    if (NT.active) NT.active.until += dt; NT.nextShowAt += dt;
    if (CAP.item) { CAP.until += dt; CAP.shownAt += dt; CAP.slack = (CAP.slack || 0) + dt; } if (CAP.waitSince) CAP.waitSince += dt;
    if (ALERT.item) ALERT.until += dt;
    if (PN.item) PN.until += dt; if (PN.events) PN.events.forEach(function (r) { if (r.until > now - dt) r.until += dt; });
    if (SCORER_UP.until > now - dt) SCORER_UP.until += dt;
    if (scorerLease) try {
      var v = JSON.parse(localStorage.getItem(SCORER_KEY) || 'null');
      if (v && v.until > now - dt) { v.until += dt; localStorage.setItem(SCORER_KEY, JSON.stringify(v)); }
    } catch (_) {}
  }

  function collectNotices(d, now, out) {
    if (!hasWord('notice') || !d) { NT.active = null; return; }
    if (now - NT.scanAt >= 1000) { NT.scanAt = now; ntScanSources(d); }

    if (NT.active && now >= NT.active.until) NT.active = null;
    if (NT.queue.some(function (q) { return q.live && q.live < now; })) NT.queue = NT.queue.filter(function (q) { return !(q.live && q.live < now); });
    var busy3d = !!liveMatchOf(d) && ntGoalScreenBusy(d, now);
    if (!NT.active && !busy3d && NT.queue.length > 0 && (now >= NT.nextShowAt || NT.queue[0].live)) {
      var ds = ntDayStore(d, false);
      if ((ds.st.n || 0) >= 5) NT.queue = NT.queue.filter(function (q) { return q.live; });
      if (NT.queue.length) {
        var holdGoal = ntSpoilHolding(d), pickIdx = -1;
        for (var i = 0; i < NT.queue.length; i++) if (!NT.queue[i].goalRel || !holdGoal) { pickIdx = i; break; }
        if (pickIdx >= 0) {
          var next = NT.queue.splice(pickIdx, 1)[0];
          if (!next.live) ds.st.n = (ds.st.n || 0) + 1; if (Y.saveJson) Y.saveJson(ds.sk, ds.st);
          NT.active = { key: next.key, item: next.item, until: now + (next.item.line && next.item.line.under ? 8200 : 6200) }; NT.nextShowAt = now + 20000;
        }
      }
    }
    if (NT.active && !busy3d) out.push(NT.active.item);
  }

  // The main coach feed owns the caption. No overlay WebView or heartbeat is needed.
  var CAP = { mid: '', lastText: '', lastBeatAt: 0, item: null, until: 0, rawPhoto: '', photoId: '', photoJpeg: '', busyRaw: '', sentId: '', sentAt: 0 };
  function capHash(s) {
    var h = 2166136261, st = Math.max(1, (s.length / 4096) | 0);
    for (var i = 0; i < s.length; i += st) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return (h >>> 0).toString(16) + '-' + s.length.toString(36);
  }

  function syncCapPhoto() {
    if (!hasWord('cap')) return false;
    var raw = '';
    try { raw = Y.records.get('yagobi.coach.photo') || ''; } catch (e) { raw = ''; }
    if (!/^data:image\/(jpeg|png|webp);base64,/i.test(raw)) {
      CAP.rawPhoto = CAP.photoId = CAP.photoJpeg = CAP.busyRaw = CAP.sentId = ''; CAP.sentAt = 0;
      return false;
    }
    // cap-crop-v1 (PC 12-23: FM showed the whole figure, not the face): the zoom and place set in 비서 설정, as on the web (coachPhStyle)
    var co = (Y.loadJson && Y.loadJson('yagobi.coach', null)) || {}, cn1 = function (v, lo, hi, def) { return v != null && Number.isFinite(+v) ? Math.max(lo, Math.min(hi, +v)) : def; };
    var cz = cn1(co.pz, 1, 4, 1), cx = cn1(co.px, 0, 100, 50), cy = co.py === 't' ? 8 : co.py === 'b' ? 92 : cn1(co.py, 0, 100, 50), ca = cn1(co.pa, 0.2, 5, 1);
    var crop = [cz, cx, cy, ca].join('/'), old = raw;
    if (raw !== CAP.rawPhoto || crop !== CAP.crop) old = '';
    if (!old && raw + crop !== CAP.busyRaw) {
      var busy = CAP.busyRaw = raw + crop;
      var id = capHash(raw) + '-' + capHash(crop), im = new Image();
      im.onload = function () {
        if (CAP.busyRaw !== busy) return;
        try {
          var cv = document.createElement('canvas'), g = cv.getContext('2d');
          cv.width = cv.height = 192;   // voice-d-v1: the picture is 74 wide now, twice that on a large screen
          var ph = 192 * cz, pw = ph * im.width / im.height;
          if ((co.pa == null ? im.width / im.height : ca) < 1) { pw = 192 * cz; ph = pw * im.height / im.width; }
          g.fillStyle = '#7a2a9a'; g.fillRect(0, 0, 192, 192);
          var cur = im, qw = im.width, qh = im.height;   // halved step by step, or a 1000 px photo comes out grainy
          while (pw / qw < 0.5 && qw > 8 && qh > 8) { var c2 = document.createElement('canvas'); c2.width = Math.round(qw / 2); c2.height = Math.round(qh / 2); c2.getContext('2d').drawImage(cur, 0, 0, c2.width, c2.height); cur = c2; qw = c2.width; qh = c2.height; }
          g.drawImage(cur, (192 - pw) * cx / 100, (192 - ph) * cy / 100, pw, ph);
          var jpg = '';
          for (var qy = 0.8; qy > 0.35; qy -= 0.1) { jpg = cv.toDataURL('image/jpeg', qy); if (jpg.length <= 30000) break; }   // it has to fit beside a full board, or it was left out of the post
          if (jpg && jpg.length <= 48000) { CAP.rawPhoto = raw; CAP.crop = crop; CAP.photoId = id; CAP.photoJpeg = jpg; CAP.sentId = ''; S.lastSig = ''; }
        } catch (e) { }
        CAP.busyRaw = '';
      };
      im.onerror = function () { if (CAP.busyRaw === busy) CAP.busyRaw = ''; };
      im.src = raw;
    }
    return !!CAP.photoJpeg;
  }
  // cap-face-early-v1 (jacob 12-26 "사진이안나와", "이제야나옴": 7.3.1 showed the letters for the first 80 s of a match): the picture went once, beside the first line of the
  // match, and a post FM did not get to read was repeated a minute later. FM now says which picture it holds (`face` in /api/infm): it gets ours as soon as it
  // answers, before any match, and again within seconds until it has it. An FM side that does not say so keeps the old rule.
  function photoDue(now, m, items) {
    if (!hasWord('cap')) return false;
    if (S.fmFace == null) return !!(m && items && items.some(function (it) { return it.id === 'cap'; }) && syncCapPhoto() && (CAP.sentId !== CAP.photoId || now - CAP.sentAt >= 60000));
    if (CAP.photoId && S.fmFace === CAP.photoId) { CAP.tries = 0; return false; }
    if (!CAP.photoJpeg && !CAP.busyRaw && now - (CAP.lookAt || 0) < 5000) return false;   // none chosen: looked at now and then
    CAP.lookAt = now;
    if (!syncCapPhoto() || S.fmFace === CAP.photoId) return false;
    if (CAP.sentId !== CAP.photoId) { CAP.tries = 0; return true; }
    return now - CAP.sentAt >= Math.min(60000, 3000 * Math.pow(2, CAP.tries || 0));
  }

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
      // Wait for FM to resume before expiring the caption.
      var stopped = m.playing === 'False' || m.overview === 'True';
      if (key && text && token !== ALERT.seen && stopped) { if (ALERT.hold !== token) { ALERT.hold = token; ALERT.skip.set(text, at + 60000); } }
      else if (key && text && token !== ALERT.seen) {
        if (ALERT.hold === token) at = now;   // held through a stop → stamp the moment play came back
        ALERT.hold = '';
        ALERT.seen = token; // a suppressed event must not queue up for the end of a cooldown
        // cap-urgent-keep-v1 (director FINAL 3 '누락 0'): only a line that IS pinned leaves the ordinary caption. Before, a 급한 말 that the
        // 45 s gap or its 5-minute key gap did not pin was struck from the ordinary caption too, so the most pressing lines (a second
        // injury, a second card risk) were shown nowhere.
        ALERT.skip.delete(text);
        if (CAP.item && CAP.item.sub === text) CAP.item = null;
        ALERT.byKey.forEach(function (end, k) { if (now >= end) ALERT.byKey.delete(k); });
        var nx = typeof ev.nx === 'string' ? ev.nx.trim() : '';
        if (now - at < 6000 && now - ALERT.last >= 45000 && !ALERT.byKey.has(key) &&
            !/승리\s*확률/.test(text + nx)) {
          ALERT.last = now;
          ALERT.skip.set(text, at + 60000); // do not re-pin via a subsequent plain web heartbeat
          ALERT.byKey.set(key, now + 300000);
          ALERT.until = at + 6000;
          CAP.item = null;
          ALERT.goal = ev.goal;
          ALERT.item = { id: 'cap', goalPin: !!ev.goal, kind: 'caption', title: (Y.coachName && Y.coachName()) || '비서',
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

  function capHalf(html) {
    var cells = [], h = String(html || '');
    h.replace(/<span class="ht-k"><i>([^<]{1,8})<\/i>\s*<b>([^<]{1,8})<\/b>(?:<u>:<\/u><b>([^<]{1,8})<\/b>)?<\/span>/g, function (_, k, a, b) { if (cells.length < 3) cells.push(b != null ? { k:k, a:a, b:b } : { k:k, a:a }); return ''; });
    // cap-half-two-v1 (PC 12-23 F10: the pages ended on a side row, '…조심하면 돼.' stayed on screen): over FM the half-time line is her
    //   headline and the plan; the side rows (cards, stamina, the danger man) stay in 야고비's own panel and the 하프타임 리포트.
    h = h.replace(/<span class="ht-pt">[\s\S]*?<\/span>\s*<\/span>/g, ' ');
    var plan = /<span class="ht-pl">([\s\S]*?)<\/span>\s*$/.exec(h);   // the plan is the point of the half-time line: it goes second, not last where the paging cut it
    if (plan) h = h.replace(plan[0], '').replace(/(<span class="ht-hd">[\s\S]*?<\/span>)/, '$1' + plan[0]);
    var body = h.replace(/<span class="ht-st">[\s\S]*?<\/span>\s*<\/span>/, ' ').replace(/([.!?…]?)\s*((?:<\/\w+>\s*)+)(<span class="ht-pl">)<i>후반 계획:?<\/i>/, function (_, p, t, o, at, all) { return (p || (/[.!?…][^가-힣A-Za-z0-9.!?…]*$/.test(all.slice(0, at).replace(/<[^>]*>/g, '')) ? '' : '.')) + t + o + ' 후반 계획: '; }).replace(/<i>후반 계획:?<\/i>/, ' 후반 계획: ').replace(/<em class="ht-ic">[\s\S]*?<\/em>/g, ' ').replace(/<br\s*\/?>/gi, ' ');
    if (cells.length) body = body.replace(/<span class="ht-k">[\s\S]*?<\/span>/g, ' ');
    return { text: pnPlain(body).replace(/(\s+[^\s가-힣A-Za-z0-9.!?…,'"()%:+\/-]+)\.(?= 후반 계획)/, '.$1').replace(/\s+([.!?…])(?=\s|$)/g, '$1'),   /* FM drops the picture at the end of her words: the mark goes before it */ cells: cells.length ? cells : null };
  }
  // cap-read-v1 (jacob 12-23 14:22 KST "무슨 말 하면 1초 정도는 안 바뀌게 · 읽기도 전에 다음 이야기로 넘어가"): a line on show keeps
  // its place until it has been read: 4 s for a short line (up to 24 letters), 6 s for a longer one, 5 s a page when it turns
  // pages. Any line, an urgent one too, lets the one before it have 1.2 s. One line waits at most (the feed holds one); a
  // line that waited more than 6 s is dropped, never shown late.
  function capRead(t) { var n = String(t || '').replace(/\s/g, '').length, len = String(t || '').length; return len <= 46 ? (n <= 24 ? 4000 : 6000) : Math.min(5, Math.ceil(len / 40)) * 5000; }
  function capBusy(now, ms) { return !!(CAP.item && CAP.local !== 'full' && CAP.shownAt && now - CAP.shownAt >= 0 && now - CAP.shownAt < ms); }
  // void-replay-v1 (PC 맨시티 1-3 파리 12-28: FM showed the goal that did not count once more, and the 비서 only said '경기를 보고 있어요'): nothing is said during a replay, so
  // the line about the cancelled goal never came up, or went at once. That one line stays while FM shows the scene again. It carries its own score, nothing is read from the replay.
  var VOID = { mid:'', at:0, end:0, txt:'' };
  function voidLine(d, now, out) {
    var m = liveMatchOf(d, true); if (!m || ntSpoilHolding(d)) return false;
    var mid = [m.date || '', m.home || '', m.away || ''].join('|'), fd = Y.loadJson && Y.loadJson('yagobi.cofeed', null), ev = fd && fd.ev, at = fd && +fd.at;
    if (ev && fd.id === mid && /^(varus|varthem)$/.test(ev.k) && typeof ev.text === 'string' && ev.text.trim() && at !== VOID.at && at <= now && now - at < 60000) VOID = { mid:mid, at:at, end:at + 90000, txt:ev.text.trim() };
    if (VOID.mid !== mid || !(VOID.end > now)) return false;
    if (CAP.mid !== matchKey(m) || CAP.lastText !== VOID.txt || !CAP.item) {
      CAP.mid = matchKey(m); CAP.lastText = VOID.txt; CAP.lastBeatAt = VOID.at; CAP.shownAt = now; CAP.goal = null; CAP.cells = null; CAP.local = ''; CAP.slack = CAP.waitAt = CAP.dropAt = 0; ALERT.item = null;
      CAP.item = { id:'cap', kind:'caption', title:(Y.coachName && Y.coachName()) || '비서', sub:VOID.txt, ours:true, ttl:ovTime('cap', 15, 5, 30), goalPin:false, urgent:false };
    }
    if (CAP.until !== VOID.end) { CAP.until = VOID.end; if (S.on) S.varDirty = true; }   // the same words again, with their longer time
    CAP.item.img = syncCapPhoto() ? 'face:assistant' : 'none'; out.push(CAP.item);
    return true;
  }
  function collectCaption(d, now, out) {
    if ((!hasWord('cap') && !hasWord('capchat')) || !d || d.archive) { CAP.item = ALERT.item = null; return; }
    var m = liveMatchOf(d);
    if (!m && voidLine(d, now, out)) return;
    if (!m) { CAP.mid = ''; CAP.lastText = ''; CAP.item = ALERT.item = null; CAP.until = 0; return; }
    var per = String(m.period || '');
    // cap-more-v1: the web caption (word capchat) also says the half-time line the 비서 already makes, and one closing line.
    // voice-d-v1: FM draws them too now.
    var brk = /half\s*-?\s*time|^HT$|하프타임/i.test(per), over = /full\s*-?\s*time|^FT$|종료|^After(ExtraTime|Penalties)$/i.test(per);
    if (over) { ALERT.item = null; collectFull(d, m, now, out); return; }

    var mid = matchKey(m);
    if (FULL.mid === mid && Y.mcMinute && Y.mcMinute(m) > 0 && Y.mcMinute(m) < 85) FULL.mid = '';   // full-again-v1 (PC 12-27): the save was loaded again and the same match is being played: its end gets its own line
    if (CAP.mid !== mid) { CAP.mid = mid; CAP.lastText = ''; CAP.lastBeatAt = 0; CAP.item = ALERT.item = null; CAP.until = 0; CAP.shownAt = 0; CAP.waitAt = 0; CAP.dropAt = 0; }
    // dip-talk-v1: the score has just gone back, so a line about the lead it gave leaves at once, read or not
    var gs = Y.state && Y.state.gs, off = gs && (gs.dip || gs.cut), stale = function (t, w) { return !!off && w <= off.at && off.at - w < 120000 && Y.ov3 && Y.ov3.scoreTalk && Y.ov3.scoreTalk(t); };
    // A retraction outranks the read timer. Never let the same feed item reclaim the empty slot.
    if (CAP.waitAt && off && CAP.waitAt <= off.at && off.at <= now && now - off.at < 120000) {
      CAP.dropAt = CAP.waitAt;
      CAP.waitSince = CAP.waitAt = 0;
    }
    if (CAP.item && !CAP.goal && !CAP.retraction && stale(CAP.lastText, CAP.lastBeatAt)) { CAP.item = null; CAP.until = CAP.shownAt = 0; }
    // 화면을 읽을 시간을 보장하더라도 이미 정정된 대사를 붙들지 않는다.
    if (CAP.item && CAP.said7 && CAP.said7.item === CAP.item && (!Y.said7 || !Y.said7.valid(CAP.said7.id))) {
      CAP.item = CAP.said7 = null;
      CAP.until = CAP.shownAt = 0;
    }
    var hold12 = !brk && !ALERT.item && capBusy(now, 1200);   // cap-read-v1: an urgent line waits out the first 1.2 s of the line on show
    if (!brk && !hold12 && collectUrgent(m, now, out)) return;
    var fd = Y.loadJson && Y.loadJson('yagobi.cofeed', null), ev = fd && fd.ev;
    if (ev && ev.said7 && (!Y.said7 || !Y.said7.valid(ev.said7))) ev = null;
    if (brk && !(ev && ev.k === 'half')) { CAP.item = ALERT.item = null; return; }
    var at = fd && +fd.at, txt = ev && typeof ev.text === 'string' ? ev.text.trim() : '';
    /* cap-plain-v1 (jacob PC 12-22 46': the half-time summary stayed in the feed after the restart, the strip above only ran during the
       break, and the caption printed '</span><span class="ht-st">…' as letters): markup never reaches the caption, whatever the period.
       The half-time figures go as cells (xG, 슈팅, 점유), the words as plain sentences. */
    var cells = null;
    if (txt && /<[a-z\/!]/i.test(txt)) {
      var hx = capHalf(txt); txt = hx.text; cells = hx.cells;
    }
    if (txt && /&(?:amp;)?(?:#\d+|#x[0-9a-f]+|[a-z]+);/i.test(txt)) txt = pnPlain(pnPlain(txt)).replace(/&#(\d+);/g, function (_, n) { return +n === 39 ? "'" : +n === 34 ? '"' : ' '; });   // O&#39;Neill, also when escaped twice
    if (txt) txt = txt.replace(/&lt;|&gt;|<|>/g, ' ').replace(/\s+/g, ' ').trim();
    if (txt) txt = txt.replace(/^\d{1,3}(?:\+\d+)?['′]\s*,?\s*(?=\S)/, '');   // the caption's own label already says the minute
    // cap-read-v1: the line on show is still being read: it stays, whatever the feed now holds
    var retraction = !!ev && /^(varus|varthem)$/.test(ev.k);
    if (txt && !retraction && stale(txt, at)) { CAP.dropAt = at; txt = ''; }
    var same = at === CAP.lastBeatAt && txt === CAP.lastText;
    var spent = now - at >= 15000 + (same ? CAP.slack || 0 : 0);
    if ((capBusy(now, capRead(CAP.lastText)) && (!same || spent)) || (HOLD.on && CAP.item && !same)) {
      if (!same && txt && CAP.waitAt !== at) { CAP.waitAt = at; CAP.waitSince = now; }
      CAP.until = Math.max(CAP.until, CAP.shownAt + capRead(CAP.lastText));
      CAP.item.img = syncCapPhoto() ? 'face:assistant' : 'none';
      out.push(CAP.item);
      return;
    }
    if (!same && txt && CAP.waitAt === at && now - CAP.waitSince > 6000) CAP.dropAt = at;   // waited too long: its moment has passed
    if (txt && CAP.dropAt === at && !same && !retraction) txt = '';
    if (!txt || fd.id !== [m.date || '', m.home || '', m.away || ''].join('|') ||
        obsoleteGoal(ev.goal, m) || ALERT.skip.has(txt) || !Number.isSafeInteger(at) ||
        at > now || spent || /승리\s*확률/.test(txt)) {
      CAP.item = null;
      return;
    }
    if (!CAP.item || at !== CAP.lastBeatAt || txt !== CAP.lastText) {
      CAP.lastBeatAt = at; CAP.lastText = txt; CAP.goal = ev.goal; CAP.until = Math.max(at + ovTime('cap', 15, 5, 30) * 1000, now + capRead(txt)); CAP.local = ''; CAP.cells = cells; CAP.shownAt = now; CAP.slack = 0;
      CAP.retraction = retraction;
      CAP.item = { id: 'cap', kind: 'caption', title: (Y.coachName && Y.coachName()) || '비서',
        sub: txt, ours: true, ttl: ovTime('cap', 15, 5, 30), goalPin: !!ev.goal, urgent: false };
      CAP.said7 = ev.said7 ? { id: ev.said7, item: CAP.item } : null;
    }
    CAP.item.img = syncCapPhoto() ? 'face:assistant' : 'none';
    out.push(CAP.item);
  }

  // cap-more-v1 경기 끝 한 줄: once per match, 15 s from the whistle. Result, our best-rated man, the next fixture.
  // Built here from the same match rows (no 비서 event exists for full time).
  var FULL = { mid:'', at:0, item:null, more:null, n:0 };
  function fullLine(text) {
    try { if (Y.coachVoice) text = Y.coachVoice(text); } catch (_) {}   // full-voice-v1 (PC 12-24: '번리전이에요' at full time from the 비서 who says 반말)
    return { id:'cap', kind:'caption', title:(Y.coachName && Y.coachName()) || '비서', sub:text, ours:true, ttl:ovTime('cap', 15, 5, 30), goalPin:false, urgent:false, img:'none' };
  }
  function collectFull(d, m, now, out) {
    var mid = matchKey(m);
    // cup-day-v1: a level cup match may only be at its 90th minute: nothing is said until extra time or the shoot-out has decided it
    if (FULL.mid !== mid && String(m.hs) === String(m.as) && Y.mcLeagueMatch && !Y.mcLeagueMatch(d, m) && !cupEnd(d, m)) { CAP.item = null; return; }
    if (FULL.mid !== mid) {
      FULL.mid = mid; FULL.at = now; FULL.item = null; FULL.more = null; FULL.n = 0;
      var mh = m.mineHome ?? (cn(m.home) === cn(d.club)), us = +(mh ? m.hs : m.as), th = +(mh ? m.as : m.hs);
      if (Number.isFinite(us) && Number.isFinite(th) && !ntSpoilHolding(d)) {
        var best = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && Number.isFinite(+p.rating) && +p.rating >= 7; })
          .sort(function (a, b) { return b.rating - a.rating; })[0];
        var from = Date.parse(m.date || d.gameDate || ''), nx = isNaN(from) ? null : (d.next || []).filter(function (f) { return f && f.date && f.opp && Date.parse(f.date) > from; })[0];
        var dd = nx ? Math.round((Date.parse(nx.date) - from) / 864e5) : 0;
        var text = us + '-' + th + (us > th ? ' 승리로 끝났어요.' : us < th ? ' 패배로 끝났어요.' : ' 무승부로 끝났어요.') +
          (best ? ' 가장 좋았던 선수는 ' + ln(best.name) + '(' + (+best.rating).toFixed(1) + ')예요.' : '') +
          (nx && dd >= 1 && dd <= 30 ? ' 다음은 ' + dd + '일 뒤 ' + cn(nx.opp) + '전이에요.' : '');
        FULL.item = fullLine(text);
      }
    }
    // cup-day-v1: a cup won or lost, a tie decided: said as that, in place of the plain result, and after a title up to two more lines while the
    // cup is lifted (the way here, the scorer, the records on file). The competition's file may arrive a moment after the whistle.
    if (FULL.item && !FULL.more && now - FULL.at < 60000) {
      var cr = cupEnd(d, m), cs = cr && Y.cup.say(d, m, cr), hm = m.mineHome ?? (cn(m.home) === cn(d.club)), cd = cr || !Y.clinchDay ? null : Y.clinchDay(d, m, +(hm ? m.hs : m.as), +(hm ? m.as : m.hs));
      if (cd) cs = cd.say;   // title-day-v1: the title or the promotion first, and no next match that day
      if (cs && cs.length && !ntSpoilHolding(d)) { FULL.more = cs; FULL.n = 0; FULL.at = now; FULL.item = fullLine(cs[0]); }
    }
    if (FULL.item && FULL.more && FULL.n + 1 < FULL.more.length && now - FULL.at >= 17000) { FULL.n++; FULL.at = now; FULL.item = fullLine(FULL.more[FULL.n]); }
    if (!FULL.item || now - FULL.at >= 15000) { CAP.item = null; return; }
    FULL.item.img = syncCapPhoto() ? 'face:assistant' : 'none';
    CAP.item = FULL.item; CAP.lastBeatAt = FULL.at; CAP.until = FULL.at + ovTime('cap', 15, 5, 30) * 1000; CAP.lastText = FULL.item.sub; CAP.local = 'full';
    out.push(CAP.item);
  }
  // cap-more-v1 할 일 딱지: what to do about the line, in a few words. The 비서's own next step (ev.nx) when it has one,
  // else the advice each tip already gives in its sentence (table by tip id; no new judgement).
  var CAP_TODO = { pinned:'라인 내리고 역습', sterile:'템포 올리기', pass:'짧게 · 천천히', air:'짧게 풀어 가기', tackle:'서서 수비', flankL:'왼쪽 쓰기', flankR:'오른쪽 쓰기',
    keeper:'압박 올리기', cross:'낮은 크로스로', offside:'발밑 패스로', corner:'짧은 코너로', ocorner:'세트피스 수비 보강', 'red-us':'라인 내리고 역습', 'red-them':'넓게 · 템포 올리기',
    fresh:'압박 올리기', chase0:'공격 교체 준비', lead60:'75분까지 그대로', calm:'템포 낮추기', save:'주전 일찍 빼기', rest:'주전 빼기', weak:'그쪽 집중 공략', booked:'그쪽으로 돌파',
    star:'밀착 마크', tiredmany:'지친 선수부터 교체' };
  function capTodo(ev, tip) {
    var nx = typeof ev.nx === 'string' ? ev.nx.replace(/<[^>]+>/g, ' ').replace(/\s*\(남은 교체 \d+\)\s*$/, '').replace(/^[^0-9A-Za-z가-힣]+/, '').replace(/\s+/g, ' ').trim() : '';
    // todo-own-v1 (jacob PC 12-23 55': the tag said '주전 일찍 빼기' over a line about dribbling): the table guessed the advice from the tip's
    // name while the sentence had its own; only the 비서's own next step (ev.nx) is shown now.
    return nx.length > 22 ? '' : nx;
  }

  // Only the main window sees the authoritative words. The chat WebView
  // discards expired leases independently, even if this page is suspended.
  // cap-up-v1 (jacob 12-22 14:12 KST '다 가능한거 넣어줘'): what the web caption draws beside the words. Nothing new is read:
  // the kind comes from the 비서's own event, the player from our line-up when his name is in the line.
  //   cat = fit | flow | plan | goal, from/end = when the line began and when it really ends (the lease itself is short),
  //   names = our men named in the line, pl = the first of them (id for his face, cond for a tired line)
  // cap-idle-v1: what the resting box says, in the 비서's own tone (the web caption and the in-FM one both read it from here)
  var CAP_IDLE = { calm:'경기를 보고 있어요', fire:'눈 떼지 않고 보고 있어요!', mentor:'옆에서 같이 보고 있어요', short:'관전 중.', cheer:'같이 보고 있어~', joker:'눈 크게 뜨고 보는 중이에요',
    tsun:'보고는 있어.', vet:'지켜보고 있네.', fm:'보는 중임', mz:'지켜보는 중!', caster:'경기를 지켜보고 있습니다', busan:'내 보고 있다', cold:'관찰 중입니다.', butler:'지켜보고 있사옵니다', idol:'같이 보고 있어요', sage:'지켜보고 있노라',
    chung:'찬찬히 보고 있어유', jeol:'나가 보고 있응께 걱정 말어', mom:'엄마도 옆에서 보고 있어', army:'경기 감시 중입니다!', dj:'이 밤, 함께 듣고 있어요', sleuth:'현장을 주시하는 중입니다', robot:'관측 모드 작동 중', cat:'창가에서 보고 있다냥', host:'지금 생방송 중입니다!', rookie:'저, 저도 열심히 보고 있어요!' };   // tone10-v1
  function capIdle() { var c = Y.loadJson && Y.loadJson('yagobi.coach', null); return CAP_IDLE[c && c.tone] || CAP_IDLE.calm; }
  function capMore(d, m, item) {
    var more = { idle: capIdle() };
    try {
      if (item === CAP.item && CAP.local === 'full') { more.cat = 'end'; more.from = CAP.lastBeatAt; more.end = CAP.until; }
      else if (item === CAP.item) {
        var fd = Y.loadJson && Y.loadJson('yagobi.cofeed', null), ev = fd && fd.ev || {}, tip = String(ev.tipId || fd && fd.tip || ''), id = String(tip || ev.id || ''), k = String(ev.k || '');
        more.cat = /^res:/.test(String(ev.id || '')) ? 'res' : k === 'half' ? 'half' : /^(weak|booked|star|oppshape):/.test(tip) ? 'opp'
          : /^(save|rest|fresh|tired)/.test(id) || k === 'tired' ? 'fit' : /^(goal|lead2|conceded)$/.test(k) ? 'goal'
          : k === 'press' || k === 'early' || k === 'ontop' ? 'flow' : /^(protect|hold|chase|lead60|push85|plan|kick)/.test(id) || k === 'kickoff' ? 'plan' : '';
        var todo = capTodo(ev, tip); if (todo) more.todo = todo;
        more.from = CAP.lastBeatAt; more.end = CAP.until;
        // The board shows the first-half figures itself; the 비서 then keeps to what to do (jacob 12-23: the two must not say the same).
        if (CAP.cells && !boardWord()) more.cells = CAP.cells;
      } else { more.end = ALERT.until; more.from = ALERT.until - 6000; }
      var mh = m.mineHome ?? (cn(m.home) === cn(d.club)), text = String(item.sub || ''), names = [], pl = null, said = [];
      var fid = function (p) {   // face-id-v1 (PC 12-22 '김' instead of 김민수's photo): the match row may carry no id, the squad row does
        if (/^\d+$/.test(String(p.id))) return String(p.id);
        var q = (d.squad || []).filter(function (x) { return x && x.name && cn(x.name) === cn(p.name); });
        return q.length === 1 && /^\d+$/.test(String(q[0].id)) ? String(q[0].id) : '';
      }, shirt = function (p) { return +p.no > 0 ? +p.no : +(squadMan(d, p.name) || {}).number || 0; };   // cap-shirt-v1: a man without a photo stands in his shirt
      ((mh ? m.hMen : m.aMen) || []).forEach(function (p) {
        var n = p && p.name ? ln(p.name) : '';
        if (n.length < 2 || names.indexOf(n) >= 0 || text.indexOf(n) < 0 || names.length >= 4) return;
        names.push(n); said.push({ n:n, id:fid(p), cond:Number.isFinite(+p.cond) && +p.cond > 0 ? Math.round(p.cond) : 0, no:shirt(p), row:p });
        if (!pl) pl = { n:n, id:fid(p), cond:Number.isFinite(+p.cond) && +p.cond > 0 ? Math.round(p.cond) : 0, no:shirt(p) };
      });
      ((mh ? m.aMen : m.hMen) || []).forEach(function (p) {   // theirs: the name is marked, and his face shows when the line is about him
        var n = p && p.name ? ln(p.name) : '';
        if (n.length < 2 || names.indexOf(n) >= 0 || text.indexOf(n) < 0 || names.length >= 4) return;
        names.push(n); said.push({ n:n, id:/^\d+$/.test(String(p.id)) ? String(p.id) : '', cond:0, no:+p.no > 0 ? +p.no : 0, op:1, row:p });
        if (!pl && more.cat === 'opp') pl = { n:n, id:/^\d+$/.test(String(p.id)) ? String(p.id) : '', cond:0, no:+p.no > 0 ? +p.no : 0, op:1 };
      });
      var bench = null;   // voice-d-v1: a man from our bench named beside one on the pitch = the change is drawn
      ((mh ? m.hBench : m.aBench) || []).forEach(function (p) {
        var n = p && p.name ? ln(p.name) : '';
        if (n.length < 2 || names.indexOf(n) >= 0 || text.indexOf(n) < 0 || names.length >= 4) return;
        names.push(n); said.push({ n:n, id:fid(p), cond:0, no:shirt(p), row:p }); if (!bench) bench = { n:n, nm:p.name, id:fid(p), no:shirt(p) };
      });
      if (names.length) { more.names = names; if (pl) more.pl = pl; }
      more.pg = capPages(text);
      if (more.cat === 'half') more.mn = '전반 끝';
      if (more.cat === 'end') { var us = +(mh ? m.hs : m.as), th = +(mh ? m.as : m.hs); more.mn = us + ' : ' + th + (us > th ? ' 승' : us < th ? ' 패' : ' 무'); }
      var vz = capPicture(more, text, (mh ? m.hMen : m.aMen) || [], (mh ? m.aMen : m.hMen) || [], bench); if (vz) more.vz = vz;
      // cap-men-v1 (jacob PC 12-23, half-time: a line about two players kept the first one's face): one picture for every man named, so a page can show its own.
      if (said.length > 1) more.men = said.map(function (p) { return capMan(more.cat, p, p.row); });
    } catch (_) {}
    return more;
  }
  function capMan(cat, pl, row) {
    var num = v => Number.isFinite(+v) ? +v : 0, some = function (v, k) { return num(v) > 0 ? [String(num(v)), k] : null; };
    var rt = num(row.rating) > 0 ? [num(row.rating).toFixed(1), '평점'] : null;
    var st = (cat === 'fit' ? [pl.cond ? [pl.cond + '%', '체력'] : null, rt] : [rt, some(row.goals, '골'), some(row.assists, '도움'), some(row.shots, '슈팅')]).filter(Boolean).slice(0, 3);
    return { t:'man', n:pl.n, nm:row.name, id:pl.id, no:pl.no, op:pl.op, st:st };
  }
  // voice-d-v1 (jacob 12-23 13:13 KST picked D '얼굴 크게 말풍선'): one picture at the right of the words, the same on every page of a line.
  // Only figures the match already holds: half-time figures, a change, the man the line is about, a share. None of them = no picture.
  function capPicture(more, text, men, foes, bench) {
    if (more.cat === 'half' && Array.isArray(more.cells)) {
      var c = more.cells.slice(0, 3).map(function (x) {
        var a = parseFloat(x.a), b = x.b != null ? parseFloat(x.b) : /%$/.test(x.a) ? 100 - a : NaN;
        return Number.isFinite(a) && Number.isFinite(b) && a + b > 0 ? [x.k === 'xG' ? '기대 득점' : x.k, String(x.a).replace('%', ''), x.b != null ? x.b : String(b), Math.round(100 * a / (a + b))] : null;
      }).filter(Boolean);
      if (c.length) return { t:'cells', c:c };
    }
    var pl = more.pl, row = pl && men.concat(foes).filter(function (p) { return p && p.name && ln(p.name) === pl.n; })[0];
    if (pl && row && bench && pl.cond) return { t:'swap', a:{ n:pl.n, nm:row.name, id:pl.id, cond:pl.cond, no:pl.no }, b:bench };
    if (pl && row) return capMan(more.cat, pl, row);
    var pct = /(\d{1,3})%/.exec(text);
    if (pct && +pct[1] <= 100 && !(more.cat === 'half' && boardWord())) {
      var head = text.slice(0, pct.index), k = /(패스|크로스|태클|슈팅)[^.]{0,14}(성공률|정확도)\D{0,3}$/.exec(head) || /(점유|체력|성공률|정확도)\D{0,3}$/.exec(head) || (/성공률\D{0,3}$/.test(head) ? ['', '성공률'] : null);
      return { t:'ring', v:+pct[1], k:k ? k[1] : /패스/.test(head.slice(-30)) ? '패스' : '' };
    }
    return null;
  }
  // voice-d-v1: the line ready to draw inside FM: pages with names (1) and figures (2) marked, kind, what to do, picture (capPicture).
  // The web box takes the same fields from capMore: pg, mn, vz, names, todo.
  var CAP_KIND = { fit:'체력', flow:'흐름', plan:'전술', goal:'골', res:'결과', opp:'상대', half:'하프타임', end:'경기 종료' };
  function capPages(text) {
    var word = /[\p{L}\p{N}]/u, out = [], cur = '', last = function () { if (cur.trim()) out.push(cur.trim()); cur = ''; };
    text.split(/(?<=[.!?。])\s+|(?<=[다요죠자게네어아야지해돼줘래려와여까냐봐]\s*[\u2600-\u27bf\u2b50\u2b55\u{1f000}-\u{1faff}]\ufe0f?)\s+/u).filter(Boolean).forEach(function (s) {
      if (cur && (cur + ' ' + s).length > 46) last();
      if (s.length <= 46) { cur = cur ? cur + ' ' + s : s; return; }
      var n = Math.ceil(s.length / 42), size = Math.ceil(s.length / n) + 3;   // a sentence longer than a page turns at a space, in even pieces
      // cap-paren-v2 (PC 12-24 62' '지친 선수가 3명이야(Stansfield,'): a long list in brackets is one piece and starts its own page
      var ws = []; s.replace(/(\S)(\([^)]{12,}\))/g, '$1 $2').split(' ').forEach(function (w) { var p = ws[ws.length - 1]; if (p != null && p.lastIndexOf('(') > p.lastIndexOf(')')) ws[ws.length - 1] = p + ' ' + w; else ws.push(w); });
      ws.forEach(function (w) { if (cur && (cur + ' ' + w).length > size) last(); cur = cur ? cur + ' ' + w : w; });
    });
    last();
    for (var i = out.length - 1; i > 0; i--) if (!word.test(out[i])) { out[i - 1] += ' ' + out[i]; out.splice(i, 1); }
    if (out.length > 3) out.splice(2, out.length - 2, out.slice(2).join(' '));
    return out.length ? out.map(function (x) { return x.replace(/^\(([^()]+)\)[.!]?$/, '$1'); }) : [text];
  }
  // cap-stop-v1 (jacob 12-26 '내가 끝까지 응원할게 반대편으로 한 번 돌려 보자'): in FM a picture between two sentences is taken out, so where it was the only end of the first one a full stop takes its place. Only after a syllable that ends a sentence: '그때 ⚡ 따라갈 때로' goes on
  function capStop(t) { return t.replace(/([다요죠자게네어아야지해돼줘래려와여까냐봐])\s*(?:[\u2600-\u27bf\u2b50\u2b55\u{1f000}-\u{1faff}][\ufe0f\u200d]*)+\s+(?=[\p{L}\p{N}])/gu, '$1. '); }
  function capRuns(text, names) {
    var out = [], put = function (s, k) { s = s.replace(/\p{Extended_Pictographic}|[\uFE0F\u200D]/gu, ''); if (s) out.push([s, k]); };   // FM's letters have no colour pictures
    var nm = names.filter(function (n) { return n.length >= 2; }).map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
    var re = new RegExp((nm.length ? '(' + nm.join('|') + ')|' : '()') + '(\\d+(?:\\.\\d+)?%|\\d+(?:\\.\\d+)?(?=골|도움|분|명|위|점|장|번|개|회|경기))', 'g'), at = 0, x;
    while ((x = re.exec(text))) { if (!x[0]) { re.lastIndex++; continue; } put(text.slice(at, x.index), 0); put(x[0], x[1] ? 1 : 2); at = x.index + x[0].length; }
    put(text.slice(at), 0);
    return out;
  }
  function capSay(d, m, item) {
    var c = capMore(d, m, item), say = { g:item.urgent ? '지금 할 일' : CAP_KIND[c.cat] || '' };
    if (item.urgent) say.u = 1;
    if (c.mn) say.mn = c.mn;
    if (!item.urgent && typeof c.todo === 'string' && c.todo && c.todo.length <= 22) say.td = c.todo;
    say.p = (c.pg || capPages(String(item.sub))).map(function (t) { return capRuns(capStop(t), (c.names || []).slice(0, 4)); });
    if (c.vz) say.z = c.vz;
    if (c.men) say.w = c.men;
    return say;
  }
  var CHAT_KEY = 'yagobi.capchat.v1', chatValue;
  function clearChatCaption() {
    if (chatValue === '') return;
    try { localStorage.removeItem(CHAT_KEY); chatValue = ''; } catch (_) {}
  }
  function relayChatCaption(d, lease) {
    // cap-on-v1 (jacob PC 12-23: the web box rested on screen while the 비서 line was set to the FM look, two 비서 at once): the lease
    // is removed between lines, so the window cannot tell 'no line now' from 'not mine'. This stamp says the line belongs to the web.
    try {
      var capWeb = !!(S.on && hasWord('capchat') && !hasWord('cap')), t = Date.now();
      var fld = S.capField === false ? '0' : '1';
      if (capWeb) { if (t - (S.capOnAt || 0) > 3000 || fld !== S.capFld) { S.capOnAt = t; S.capFld = fld; localStorage.setItem('yagobi.capchat.on', t + '|' + capIdle() + '|' + fld); } }
      else if (S.capOnAt !== 0) { S.capOnAt = 0; localStorage.removeItem('yagobi.capchat.on'); }
    } catch (_) {}
    if (!S.on || !hasWord('capchat') || hasWord('cap')) { clearChatCaption(); return; }
    var now = Date.now(), m = liveMatchOf(d, true), out = [];   // void-replay-v1: a replay too, collectCaption decides
    if (!m || !Number.isSafeInteger(lease) || lease <= now || ntSpoilHolding(d)) {
      clearChatCaption(); return;
    }
    collectCaption(d,now,out);
    var item = out[0], until = Math.min(lease, item === ALERT.item ? ALERT.until : CAP.until);
    if (!item || !item.sub || !(until > now)) { clearChatCaption(); return; }
    var value = JSON.stringify(Object.assign({mid:[m.date || '',m.home || '',m.away || ''].join('|'),
      text:item.sub, urgent:!!item.urgent, gl:item.goalPin ? 1 : undefined, until:until, minute:minuteShown(m)}, capMore(d, m, item)));
    if (value !== chatValue) try { localStorage.setItem(CHAT_KEY,value); chatValue = value; } catch (_) {}
  }

  // board-web-v1: the chat window draws the 정보판 from this lease. It carries a fresh time stamp, so a
  // suspended main window cannot leave a stale board on screen (the reader drops it after 6.5 s).
  // sce3-glass-v1: 득점 카드 자리 = 채팅 창 (word "scorerchat"). The card is handed to the chat window as markup
  // with its own end time; FM draws no scorer card then. Same match id as the board lease.
  // ov-time-v1 (jacob 12-23 "팝업글 유지 시간이나 정보창 바뀌는 시간이나 그런거 다 정할수있게"): how long each piece stays, in whole seconds.
  // The values live in yagobi-infm.json (pieces.board.rot, pieces.<id>.hold) so the in-FM pieces read the same ones; the core sends
  // them back as cfg.times when it knows how, and the settings panel mirrors them in yagobi.ovtime for the web windows and older cores.
  var OVT_KEY = 'yagobi.ovtime', ovtRaw = null, ovtMap = {};
  function ovTime(k, def, lo, hi) {
    var v = S.cfg && S.cfg.times && +S.cfg.times[k];
    if (!(v > 0)) {
      var raw = ''; try { raw = localStorage.getItem(OVT_KEY) || ''; } catch (e) { }
      if (raw !== ovtRaw) { ovtRaw = raw; try { ovtMap = JSON.parse(raw || '{}') || {}; } catch (e) { ovtMap = {}; } }
      v = +ovtMap[k];
    }
    return v > 0 ? Math.max(lo, Math.min(hi, Math.round(v))) : def;
  }
  function ovTimeMirror(t) {   // the core's values win: hand them to the web windows (the board turns in another window)
    if (!t || typeof t !== 'object') return;
    try { var raw = JSON.stringify(t); if (raw !== localStorage.getItem(OVT_KEY)) localStorage.setItem(OVT_KEY, raw); } catch (e) { }
  }
  var SCORER_KEY = 'yagobi.fjchat.v1', scorerLease = false;
  function scorerMs() { return ovTime('scorer', 15, 5, 30) * 1000; }
  function relayScorerChat(m, html, st) {
    try {
      if (!m || !html) { if (scorerLease) { localStorage.removeItem(SCORER_KEY); scorerLease = false; } return; }
      var now = Date.now();
      localStorage.setItem(SCORER_KEY, JSON.stringify({ mid:[m.date || '', m.home || '', m.away || ''].join('|'), at:now, until:now + scorerMs(), html:html, st:st || undefined }));
      scorerLease = true;
    } catch (_) {}
  }
  // one-story-v1 (first real match 12-22: the 정보판 told Ugalde's story beside Ugalde's own goal card): while the scorer card is up,
  // web or FM, the board leaves out what names him and shows the rest of its turn. Never an empty board because of this.
  var SCORER_UP = { who:'', until:0 };
  function scorerUp(who) { SCORER_UP = { who:cn(who || ''), until:Date.now() + scorerMs() }; }
  function scorerSame(c, now) { var n = SCORER_UP.until > now && ln(SCORER_UP.who); return !!(n && n.length > 1 && c && JSON.stringify(c).indexOf(n) >= 0); }
  function scorerCut(cards, now) { var keep = Array.isArray(cards) ? cards.filter(function (c) { return !scorerSame(c, now); }) : []; return keep.length ? keep : cards; }
  function scorerChatLook() { try { return localStorage.getItem('yagobi.boardchat.look') === 'w2' ? 'w2' : 'w1'; } catch (_) { return 'w1'; } }
  // board-up-v1 (jacob 12-22 14:06 KST picked '지금 가능한 것 전부'): two cards only the web board draws (the in-FM deck is
  // untouched), both from the line-up and score this page already holds.
  //   star = our best-rated man on the pitch (from 20′, rating 7.3+): rating, goals, assists, condition
  //   late = from 80′ with at most one goal between the sides: what is at stake and how many legs are gone
  function boardWebCards(m, deck) {
    var out = [], d = S.lastData || {}, mh = m.mineHome ?? (cn(m.home) === cn(d.club));
    var min = Y.mcMinute ? +Y.mcMinute(m) : NaN, first = deck.cards[0] || {}, c1 = first.c1, c2 = first.c2;
    if (!Number.isFinite(min)) return out;
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) {
      return p && p.name && !p.gone && p._mtOff !== true && !(p.off != null && !isNaN(p.off)) && !p.red;
    });
    if (min >= 20) {
      var best = men.filter(function (p) { return Number.isFinite(+p.rating) && +p.rating >= 7.3; })
        .sort(function (a, b) { return b.rating - a.rating; })[0];
      if (best) {
        var g = +best.goals || 0, as = +best.assists || 0, today = [g ? g + '골' : '', as ? as + '도움' : ''].filter(Boolean).join(' · ');
        var stats = [{v:(+best.rating).toFixed(1), k:'평점', hi:true}, {v:String(g), k:'골'}, {v:String(as), k:'도움'}];
        if (Number.isFinite(+best.cond) && +best.cond > 0) stats.push({v:Math.round(best.cond) + '%', k:'체력'});
        out.push({ k:'star', key:'star', tag:'MOM', top:'', main:boardText(ln(best.name),40), sub:today ? '오늘 ' + today : '지금 우리 팀 최고 평점',
          c1:c1, c2:c2, stats:stats, face:faceOf(d, best), pic:picSolo(d, best, (+best.rating).toFixed(1), '평점', [g && {v:String(g), k:'골'}, as && {v:String(as), k:'도움'}, stats[3]]) });
      }
    }
    var us = +(mh ? m.hs : m.as), th = +(mh ? m.as : m.hs);
    if (min >= 80 && min <= 130 && Number.isFinite(us) && Number.isFinite(th) && Math.abs(us - th) <= 1) {
      var tired = men.filter(function (p) { return Number.isFinite(+p.cond) && +p.cond > 0 && +p.cond <= 65; }).length;
      var rank = deck.cards.find(function (c) { return c && c.k === 'rank'; });
      out.push({ k:'late', key:'late', tag:'막판 주의', urgent:true, top:'',
        main:(us > th ? '1골 차 리드' : us < th ? '1골 차로 뒤짐' : '동점') + (min < 90 ? ' · 남은 ' + (90 - Math.floor(min)) + '분 + 추가 시간' : ' · 추가 시간'),
        sub:rank ? boardText(String(rank.main || '').replace(/\s{2,}/g, ' '),60) : '', c1:c1, c2:c2,
        stats:tired ? [{v:tired + '명', k:'체력 65%↓', hi:true}] : undefined,
        pic:{ t:'late', v:min < 90 ? (90 - Math.floor(min)) + '분' : '90+', u:min < 90 ? '+ 추가 시간' : '추가 시간', h:us > th ? '1골 차 리드' : us < th ? '1골 차로 뒤짐' : '동점',
          s:tired ? '체력 65% 아래 ' + tired + '명' : '', sc:mh ? [us, th] : [th, us] } });
    }
    try { boardMoreCards(m, d, mh, min, c1, c2, men, out); } catch (_) {}
    return out;
  }
  // board-more-v1 (jacob 12-22 14:27 KST picked '지금 가능한 것 전부' of the second list): more web-only cards, all from
  // figures this page already holds (line-up rows, team stats, bench, league table). Shown by match time so the turn stays short:
  //   kick 0–10′ · threat 25′+ · pass 20′+ · def 30′+ when they shoot · subs 60′+ · half 43′–50′
  var HALF = { mid:'', card:null };
  function boardMoreCards(m, d, mh, min, c1, c2, men, out) {
    var c2x = BT.c2 || boardColour(mh ? m.acol : m.hcol) || c2, usN = BT.us || (mh ? m.home : m.away), thN = BT.th || (mh ? m.away : m.home), top = usN + ' / ' + thN;
    var num = v => Number.isFinite(+v) ? +v : 0;
    var on = function (L) { return (L || []).filter(function (p) { return p && p.name; }); };
    var mine = on(mh ? m.hMen : m.aMen), opp = on(mh ? m.aMen : m.hMen);
    var st = function (ours, k) { return stVal(m, ours ? mh : !mh, k); };
    var ht = !!(Y.mcHalf && Y.mcHalf(m) === 'ht'), mid = [m.date || '', m.home || '', m.away || ''].join('|');
    var us = num(mh ? m.hs : m.as), th = num(mh ? m.as : m.hs);
    var face = function (p) { return faceOf(d, p); };
    var rot = [];   // the two "who is doing what" cards take turns, so the deck does not grow past what one look can follow

    // kick: both sides' league place and last five, first ten minutes of a league match
    if (min <= 10 && !ht) {
      var me = findRow(d.table, '__mine__'), op = findRow(d.table, mh ? m.away : m.home);
      var f5 = function (f) { return String(f || '').replace(/[^WDL]/gi, '').toUpperCase().slice(-5); };
      var mf = f5((d.status && d.status.form) || (me && me.form)), of = f5(op && op.form);
      if (me && op && me.pos && op.pos) out.push({ k:'duo', key:'kick', tag:'오늘 경기', top:top, a:me.pos + '위', b:op.pos + '위', c1:c1, c2:c2x,
        la:me.points != null ? '승점 ' + me.points : '', lb:op.points != null ? '승점 ' + op.points : '', fa:mf || undefined, fb:of || undefined });
    }
    // threat: the man with the most expected goals, theirs and ours in turn
    if (min >= 25 && !ht) {
      // board-set-v1: the three of theirs who shoot most, side by side; one of theirs alone only when there are no three. Ours takes turns with it.
      var hot = function (L) { return L.filter(function (p) { return num(p.xg) >= 0.15 || num(p.shots) >= 2; }).sort(function (x, y) { return num(y.xg) - num(x.xg) || num(y.shots) - num(x.shots); })[0]; };
      var three = opp.filter(function (p) { return !p.gone && p.off == null && !p.red && num(p.shots) > 0; }).sort(function (x, y) { return num(y.shots) - num(x.shots) || num(y.xg) - num(x.xg); }).slice(0,3);
      if (three.length < 3 || num(three[0].shots) < 2) three = null;
      var ho = three ? null : hot(opp), hm = hot(mine), who = ho && hm ? (Math.floor(min / 6) % 2 ? hm : ho) : ho || hm;
      if (three) out.push({ k:'info', key:'opp', tag:'상대에서 조심할 셋', top:'', main:boardText(ln(three[0].name),16) + ' 슈팅 ' + num(three[0].shots) + '개', sub:'', c1:c1, c2:c2x,
        pic:{ t:'trio', o:1, L:three.map(function (p) { return Object.assign(picMan(d, p, true), { v:String(num(p.shots)), u:'슈팅' }); }) }, fmr:three.map(function (p) { return { a:'', k:boardText(ln(p.name),16), b:num(p.shots) + '개' }; }) });
      if (who) {
        var ours = who === hm, team = ours ? mine : opp, all = team.reduce(function (n, p) { return n + num(p.shots); }, 0);
        rot.push({ k:'star', key:'threat', tag:ours ? '우리 공격' : '상대 위협', top:'', main:boardText(ln(who.name),40),
          sub:all > 0 && num(who.shots) > 0 ? (ours ? '우리' : '상대') + ' 슈팅 ' + all + '개 중 ' + num(who.shots) + '개' : '', c1:ours ? c1 : c2x, c2:ours ? c2 : c2x,
          stats:[{v:num(who.xg).toFixed(2), k:'기대 득점', hi:true}, {v:String(num(who.shots)), k:'슈팅'}, {v:String(num(who.onTarget)), k:'유효'}], face:face(who),
          pic:picSolo(d, who, num(who.xg).toFixed(2), '기대 득점', [{v:String(num(who.shots)), k:'슈팅'}, {v:String(num(who.onTarget)), k:'유효'}], ours ? null : Object.assign(picMan(d, who, true), { o:1 })) });
      }
    }
    // pass: completion of both sides and each side's top key passer
    if (min >= 20 && !ht) {
      var pc = function (ours) {
        var v = st(ours, 'PassCompletionPercentage'); if (v != null && v > 0 && v <= 100) return Math.round(v);
        var L = ours ? mine : opp, t = L.reduce(function (n, p) { return n + num(p.passes); }, 0), k = L.reduce(function (n, p) { return n + num(p.passesOk); }, 0);
        return t >= 30 && k <= t ? Math.round(100 * k / t) : null;
      };
      var kpp = function (L) { var p = L.slice().sort(function (x, y) { return num(y.keyPasses) - num(x.keyPasses); })[0]; return p && num(p.keyPasses) > 0 ? p : null; }, kp = function (L) { var p = kpp(L); return p ? '키패스 ' + boardText(ln(p.name),14) + ' ' + num(p.keyPasses) : ''; }, kf = function (L) { var p = kpp(L); return p ? face(p) : undefined; };
      var pa = pc(true), pb = pc(false);
      if (pa != null && pb != null) rot.push({ k:'duo', key:'pass', tag:'패스 성공률', top:top, a:pa + '%', b:pb + '%', c1:c1, c2:c2x, la:kp(mine), lb:kp(opp), ia:kf(mine), ib:kf(opp), p:Math.round(100 * pa / (pa + pb)) });
    }
    // def: only while they are shooting; the keeper's saves, then the best tacklers and interceptors
    var osot = st(false, 'ShotsOnTarget'), osh = st(false, 'TotalShots'), ush = st(true, 'TotalShots');
    if (min >= 30 && !ht && ((osot != null && osot >= 3) || (osh != null && ush != null && osh - ush >= 4))) {
      var gk = mine.slice().sort(function (x, y) { return num(y.saves) - num(x.saves); })[0], sv = gk ? num(gk.saves) : 0;
      var wall = mine.filter(function (p) { return p !== gk || !sv; }).map(function (p) { return { n:boardText(ln(p.name),18), f:face(p), tk:num(p.tackles), ic:num(p.interceptions), cl:num(p.x && p.x.Clearances) }; })
        .map(function (p) { p.s = p.tk + p.ic + p.cl; return p; }).filter(function (p) { return p.s >= 2; }).sort(function (x, y) { return y.s - x.s; }).slice(0, 3);
      var guard = [];
      if (sv >= 2) guard.push({ k:'def', key:'keep', tag:'골키퍼', top:'', main:boardText(ln(gk.name),30) + ' 선방 ' + sv + '개', sub:osot != null ? '상대 유효 슛 ' + osot + '개' : '', c1:c1, c2:c2, n:boardText(ln(gk.name),18), f:face(gk), sv:sv, sot:osot });
      if (wall[0] && wall[0].s >= 3) guard.push({ k:'def', key:'def', tag:'수비', top:'', main:wall[0].n + ' 수비 ' + wall[0].s + '번', sub:osh != null ? '상대 슈팅 ' + osh + '개' : '', c1:c1, c2:c2, men:wall });
      if (guard.length) out.push(guard[Math.floor(min / 3) % guard.length]);
    }
    // subs: how many are made and the freshest three on the bench
    if (min >= 60 && min <= 120 && !ht) {
      var used = Math.max(0, mine.length - 11), onN = {}; mine.forEach(function (p) { onN[cn(p.name)] = 1; });
      var bench = on(mh ? m.hBench : m.aBench).filter(function (p) { return !onN[cn(p.name)] && num(p.cond) > 0; }).sort(function (x, y) { return num(y.cond) - num(x.cond); });
      if (bench.length) out.push({ k:'subs', key:'subs', tag:'교체', top:'', main:used ? '교체 ' + used + '명 사용' : '아직 교체 없음', sub:'벤치 ' + bench.length + '명 대기', c1:c1, c2:c2,
        cond:bench.slice(0, 3).map(function (p) { return { k:boardText(ln(p.name),14), b:Math.round(p.cond) + '%', f:face(p) }; }) });
    }
    // half: the first half in three figures, kept for the first minutes of the second half
    if (HALF.mid !== mid) { HALF.mid = mid; HALF.card = null; }
    var ux = st(true, 'ExpectedGoals'), tx = st(false, 'ExpectedGoals'), po = st(true, 'TotalPossession');
    if ((ht || (min >= 43 && min <= 45)) && ush != null && osh != null) {
      var hs = [];
      // half-home-v1 (jacob PC 12-22, away at Arsenal: '1 – 4' with us first while FM's scoreboard said 4 – 1): score, figures and
      // colours go home first; the headline says how the half went instead of repeating the score
      var hx = function (a, b) { return mh ? a + '–' + b : b + '–' + a; };
      if (ux != null && tx != null) hs.push({v:hx(ux.toFixed(2), tx.toFixed(2)), k:'기대 득점'});
      hs.push({v:hx(ush, osh), k:'슈팅'});
      var say = th >= 3 && th > us ? '전반에 ' + th + '골을 내줬어요' : us >= 3 && us > th ? '전반에만 ' + us + '골을 넣었어요' : us > th ? '앞선 채 마친 전반' :
        us < th ? '뒤진 채 마친 전반' : us ? '주고받으며 맞선 전반' : '득점 없이 끝난 전반';
      if (po != null && po > 0 && po <= 100) hs.push({v:Math.round(po) + '%', k:'점유'});
      HALF.card = { k:'half1', key:'half1', tag:'전반 요약', top:'', main:say, sc:[num(m.hs), num(m.as)], mh:mh, sub:ht ? '하프타임' : '전반 기록', c1:mh ? c1 : c2x, c2:mh ? c2x : c1, stats:hs };
    }
    if (HALF.card && (ht || (min >= 43 && min <= 50))) out.push(HALF.card);
    if (rot.length) out.push(rot[Math.floor(min / 3) % rot.length]);
  }
  var BOARD_KEY = 'yagobi.boardchat.v1', boardValue = '', boardAt = 0;
  // web-host-v1: the web look is the default only where a Yagobi window can draw it. No host (plain browser) = FM look.
  // An old exe has the host but no stage window: if the board was handed to the web for 30 s and the stage window
  // never once reported a drawn piece, fall back to the FM look for this run. A window that was alive once is never failed
  // (a hidden WebView2 slows its timers, that is not a missing window).
  var WH = { since: 0, seen: false, fail: false };
  function webHostOk(now) {
    if (!(window.chrome && window.chrome.webview)) return false;
    if (WH.fail) return false;
    try {
      // per-piece-v2: the stage may hold only the 비서 line or only the scorer card, and those leases come and go. So the watchdog
      // counts the seconds in which something was due to be drawn (a board lease, a live line, a live card), not wall time:
      // 30 such seconds with nothing drawn fail the web look; a run where nothing was due never fails.
      if (!WH.seen && localStorage.getItem('yagobi.stage.where') !== 'chat') {
        var due = boardValue !== '' || stageDue('yagobi.capchat.v1', now) || stageDue('yagobi.fjchat.v1', now);
        var at = +localStorage.getItem('yagobi.stage.at'), gap = WH.last ? Math.min(3000, Math.max(0, now - WH.last)) : 0;
        WH.last = now;
        // web-host-v2: alive is not enough, the stage page must have drawn a piece ('N box · show', st-seen-v1)
        if (at > now - 8000 && at <= now + 2000 && /^[1-9]\d* box · show/.test(localStorage.getItem('yagobi.stage.dbg') || '')) WH.seen = true;
        else if (due && (WH.since += gap) > 30000) { WH.fail = true; return false; }
      }
    } catch (_) {}
    return true;
  }
  // start-fm-v1: two places are kept on this page and not in FM's config: the 비서 line on top of the fan chat and the board in the
  // chat window. Whoever picked one keeps it, also when the pieces start inside FM.
  function pagePicks() {
    try { return (localStorage.getItem('yagobi.stage.cap') === 'chat' ? '&capc=1' : '') + (localStorage.getItem('yagobi.stage.where') === 'chat' ? '&bdc=1' : ''); } catch (_) { return ''; }
  }
  function stageDue(key, now) {
    try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return !!(v && Number.isFinite(v.until) && v.until > now && v.until <= now + 15000); } catch (_) { return false; }
  }
  // per-piece-v2: the stage window must be up before a goal (the scorer lease lives ~10 s), so the main page asks for it from the
  // words, not from the board lease: this flag is fresh while any web piece is switched on in a live match. app.js reads it.
  function stageWant(m, now) {
    var want = !!(m && S.on && (hasWord('boardchat') || hasWord('capchat') || hasWord('scorerchat')));
    try {
      if (!want) { if (S.stWant) { S.stWant = 0; localStorage.removeItem('yagobi.stage.want'); } }
      else {
        // st-ht-v1: '|ht' while FM shows its half-time or full-time screen (the stage moves its top pieces out of FM's top bar)
        var ht = (Y.mcHalf && Y.mcHalf(m) === 'ht') || isFtPeriod(m.period) ? '|ht' : '';
        if (hasWord('goal')) ht = '|g' + ht;   // dodge-v1: FM's own GOAL scene is on, so the stage keeps the middle free after a goal
        if (now - (S.stWant || 0) > 3000 || ht !== S.stHt) { S.stWant = now; S.stHt = ht; localStorage.setItem('yagobi.stage.want', now + ht); }
      }
    } catch (_) {}
  }
  // lab-look-v1: what the web board draws around its cards: the score, the goals and red cards with their minutes, the first shots one by one,
  // who is booked, the man with the most expected goals and the next opponent. All read from what this page already holds.
  var SHL = { id:'', u:0, t:0, l:null };
  function boardMatch(m, d, mh, min) {
    var o = { h:mh ? 1 : 0, sc:[+(mh ? m.hs : m.as) || 0, +(mh ? m.as : m.hs) || 0] }, men = (mh ? m.hMen : m.aMen) || [], foes = (mh ? m.aMen : m.hMen) || [];
    var sq = function (n) { var L = (d.squad || []).filter(function (p) { return p && p.name && cn(p.name) === cn(n); }); return L.length === 1 ? L[0] : null; };
    var face = function (n, id) { var q = /^\d+$/.test(String(id)) ? { id:id } : sq(n); return q && /^\d+$/.test(String(q.id)) ? '/img/face/' + q.id : undefined; };
    o.ev = (m.ev || []).filter(function (e) { return e && (e.k === 'goal' || e.k === 'red') && Number.isFinite(+e.t); }).slice(-12).map(function (e) {
      var ours = !!e.home === !!mh; return { t:+e.t, o:ours ? 1 : 0, k:e.k === 'red' ? 'r' : 'g', f:ours && !e.og && e.who ? face(e.who) : undefined }; });
    var id = matchKey(m), su = +stVal(m, mh, 'TotalShots') || 0, st = +stVal(m, !mh, 'TotalShots') || 0;
    if (SHL.id !== id) { SHL.id = id; SHL.u = su; SHL.t = st; SHL.l = su + st === 0 ? [] : null; }   // first seen mid-match: the minutes of the earlier shots are not known
    if (SHL.l && (su !== SHL.u || st !== SHL.t)) {
      if (su < SHL.u || st < SHL.t) SHL.l = null;
      else { for (var i = SHL.u; i < su && SHL.l.length < 40; i++) SHL.l.push([min, 1]); for (i = SHL.t; i < st && SHL.l.length < 40; i++) SHL.l.push([min, 0]); }
      SHL.u = su; SHL.t = st;
    }
    if (SHL.l && SHL.l.length && min <= 25) o.sh = SHL.l;
    var bk = [];
    [[men, mh, 0], [foes, !mh, 1]].forEach(function (s) { s[0].forEach(function (p) {
      if (!p || !p.name || !p.yellow || p.red || p.off != null || bk.length >= 8) return;
      var e = (m.ev || []).find(function (x) { return x && x.k === 'yellow' && !!x.home === !!s[1] && cn(x.who || '') === cn(p.name); });
      bk.push({ n:ln(p.name), t:e && Number.isFinite(+e.t) ? +e.t : undefined, o:s[2] || undefined, f:s[2] ? undefined : face(p.name, p.id) });
    }); });
    if (bk.length) o.bk = bk;
    // xg-ours-v1 (jacob PC 12-23: the right side of the 기대 득점 card went to the opponent whenever their man led): always our best man
    var top = null; [[men, 1]].forEach(function (s) { s[0].forEach(function (p) { if (p && p.name && +p.xg >= 0.15 && (!top || +p.xg > top.x)) top = { x:+p.xg, p:p, o:s[1] }; }); });
    if (top && top.o) o.top = { n:ln(top.p.name), v:top.x.toFixed(2), o:1, f:face(top.p.name, top.p.id) };
    if (min >= 70 && Array.isArray(d.next)) {
      var nx = d.next.find(function (n) { return n && n.opp && n.date && String(n.date).slice(0,10) > String(m.date || '').slice(0,10); }), cupN = cupOf(d, m), days = nx ? Math.round((Date.parse(String(nx.date).slice(0,10)) - Date.parse(String(m.date).slice(0,10))) / 864e5) : NaN;
      if (nx && cupN && nx.comp !== (cupN.comp || m.comp)) nx = null;   // cup-talk-v1: on a cup night only the next match of that cup
      if (nx && days >= 1 && days <= 30) {
        var f5 = function (f) { return String(f || '').replace(/[^WDL]/gi, '').toUpperCase().slice(-5); }, me = cupN ? null : findRow(d.table, '__mine__'), op = cupN ? null : findRow(d.table, nx.opp);
        var met = (nx.meetings || []).filter(function (x) { return x && x.gf != null && x.ga != null; }).sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); })[0];
        var tired = men.filter(function (p) { return p && p.name && p.off == null && !p.red && +p.cond > 0 && +p.cond <= 62; }).sort(function (a, b) { return a.cond - b.cond; })[0], out = men.filter(function (p) { return p && p.name && p.red; })[0];
        o.nx = { opp:boardText(nx.opp, 24), logo:logoUrl(nx.logo != null ? nx.logo : op && op.logo, nx.opp), c:boardColour(nx.color || (op && op.color)) || undefined, home:nx.home === true, comp:boardText(nx.comp || '', 16), days:days,
          me:me && +me.pos || undefined, pos:op && +op.pos || undefined, fa:f5(me && me.form) || undefined, fb:f5(op && op.form) || undefined, last:met ? met.gf + ' 대 ' + met.ga : undefined,
          men:out ? [{ n:ln(out.name), v:'퇴장, 못 나와요', f:face(out.name, out.id) }] : tired ? [{ n:ln(tired.name), v:'체력 ' + Math.round(tired.cond) + '%', f:face(tired.name, tired.id) }] : undefined };
      }
    }
    return o;
  }
  // boot-race-v1: the league scorers' race for the web 정보판. The rows are the ones the scorer card just checked (FM's own league
  // board; mod-fjcard r7Board), so the card appears only after a goal of ours in a league match, for four match minutes.
  var BOOT = null, BOOTQ = null;
  function bootKeep(card, m) {
    try {
      var g = card && card.rank && !card.rank.cup && card.rank.race && card.rank.race.g, min = Y.mcMinute ? +Y.mcMinute(m) : NaN;
      if (!Array.isArray(g) || g.length < 3 || !g.some(function (r) { return r && r.me; }) || !Number.isFinite(min)) return;
      var sd = String((S.lastData && S.lastData.stats && S.lastData.stats.date) || '').slice(0, 10), md = String(m.date || '').slice(0, 10);
      try { var meR = g.filter(function (r) { return r && r.me; })[0]; fetch('/api/log', { method:'POST', cache:'no-store', body:'[boot-race] ' + meR.n + ' board=' + meR.v + ' rk=' + meR.rk + ' stats=' + sd + ' match=' + md + ' min=' + min }).catch(function () {}); } catch (_) {}
      BOOT = { mid:[m.date || '', m.home || '', m.away || ''].join('|'), min:min, g:g, lg:card.rank.league || '', pre:/^\d{4}-\d\d-\d\d$/.test(sd) && /^\d{4}-\d\d-\d\d$/.test(md) && sd < md };
    } catch (_) {}
  }
  function leadOn() { try { return /(^|,)lead(,|$)/.test(localStorage.getItem('yagobi.cast.on') || ''); } catch (_) { return false; } }
  function bootCard(d, m, c1, c2) {
    if (cupOf(d, m) || leadOn()) return null;   // cup-talk-v1; cast-lead-v1: the graphic after our goal tells it
    var mid = [m.date || '', m.home || '', m.away || ''].join('|'), min = Y.mcMinute ? +Y.mcMinute(m) : NaN, src = null;
    if (!Number.isFinite(min)) return null;
    if (BOOT && BOOT.mid === mid && min >= BOOT.min && min - BOOT.min <= 4) src = BOOT;
    else if (min >= 14 && min < 19) {
      // boot-race-v2: once in a quiet spell (14'–18') the board as FM has it, read one time per match; nothing when it cannot be read
      if (!BOOTQ || BOOTQ.mid !== mid) { var rr = null; try { rr = Y.mods && Y.mods.fjcard && Y.mods.fjcard.race ? Y.mods.fjcard.race(d, m) : null; } catch (_) { rr = null; }
        BOOTQ = { mid:mid, g:rr && rr.g, lg:rr && rr.league || '', pre:!!(rr && rr.pre) }; }
      if (BOOTQ.g) src = BOOTQ;
    }
    if (!src) return null;
    var mh = m.mineHome ?? (cn(m.home) === cn(d.club)), men = (mh ? m.hMen : m.aMen) || [], top = +src.g[0].v;
    var rows = src.g.slice(0, 6).map(function (r) {
      var o = { rk:r.rk, n:boardText(r.n, 24), v:r.v, gap:Math.max(0, top - r.v), team:boardText(r.team, 12) };
      if (r.me) { o.me = true; if (r.out) o.out = true;
        var p = men.filter(function (x) { return x && x.name && cn(x.name) === cn(r.n); });
        if (p.length === 1 && (+p[0].goals || 0) > 0) o.today = +p[0].goals;   // shown as 'scored today' also when the board already counts it
        // race-face-v1: by his number first, for FM's board can write his name shorter than the squad list does
        var q = (d.squad || []).filter(function (x) { return x && x.name && r.id != null && String(x.id) === String(r.id); });
        if (q.length !== 1) q = (d.squad || []).filter(function (x) { return x && x.name && cn(x.name) === cn(r.n); });
        if (q.length === 1) { o.w = q[0].name; if (/^\d+$/.test(String(q[0].id))) o.f = '/img/face/' + q[0].id; }
      }
      else if (/^[1-9]\d*$/.test(String(r.id))) o.f = '/img/pface/' + r.id;   // another club: the picture the face packs have, else the plain figure
      if (/^[1-9]\d*$/.test(String(r.id))) o.id = +r.id;
      return o;
    });
    // boot-race-v4: today's goals go on top only when the board is dated before this fixture (src.pre). A board read today may already
    // hold them (the photos cannot tell: 17 then 18 fits both), so it is shown as read and nothing is counted twice.
    var both = (m.hMen || []).concat(m.aMen || []);
    rows.forEach(function (r, i) { r.i = i; var tp = both.filter(function (x) { return x && x.name && cn(x.name) === cn(r.n); });
      if (src.pre && tp.length === 1 && (+tp[0].goals || 0) > 0 && +tp[0].goals < 10) { r.v += +tp[0].goals; r.today = +tp[0].goals; r.add = 1; } });
    rows.sort(function (a, b) { return b.v - a.v || a.i - b.i; });
    rows.forEach(function (r) { r.rk = 1 + rows.findIndex(function (x) { return x.v === r.v; }); r.gap = rows[0].v - r.v; delete r.i; });
    var me = rows.filter(function (r) { return r.me; })[0];
    return { k:'boot', key:'boot', tag:(src.lg ? src.lg + ' ' : '리그 ') + '득점왕 레이스', top:'', unit:'골', pre:src.pre ? true : undefined, added:rows.some(function (r) { return r.add; }) || undefined, boot:rows, c1:c1, c2:c2,
      main:me ? boardText(ln(me.n) + ' ' + me.v + '골 · ' + me.rk + '위', 40) : boardText(ln(rows[0].n) + ' ' + rows[0].v + '골로 선두', 40), sub:!me ? '리그 득점 순위' : me.gap > 0 ? '1위와 ' + me.gap + '골 차' : '득점 선두',
      rows:rows.slice(0, 3).map(function (r) { return { a:String(r.rk), k:ln(r.n), b:String(r.v), on:!!r.me }; }) };
  }
  // cup-talk-v1 (jacob 12-26 "정보창에서 리그관련이야기하는데 · 챔스에서는 챔스관련 · 특정컵에서는 그 컵에관련한 이야기하게"): in a cup match every card about our league
  // (table, scorers' race, rivals, next league match, league history) stays out; mod-cupday.js brings this competition's own cards.
  function cupOf(d, m) { return Y.cupDay ? Y.cupDay(d, m) : null; }
  function cupCut(cards, cup) {
    return cup ? cards.filter(function (c) {
      if (!c || /^(rank|other|xrank|way|year|flast|frank|fround|fnext|clinch|line|lastyr|boot|career|kick)$/.test(String(c.key || c.k))) return false;
      return !Y.lgTalk([c.tag, c.top, c.main, c.sub, c.la, c.lb].concat((c.rows || []).map(function (r) { return r ? [r.a, r.k, r.b].join(' ') : ''; })).join(' '), cup.name);
    }) : cards;
  }
  function relayBoardChat(m, now, eventCard) {
    var deck = m && S.on && hasWord('boardchat') && PN.deck;
    if (!deck) {
      if (boardValue !== '') try { localStorage.removeItem(BOARD_KEY); boardValue = ''; } catch (_) {}
      return;
    }
    var note = PN.item && PN.item.kind === 'note' && PN.until > now && PN.item.lines && PN.item.lines[0] ? {
      k:'note', nkey:PN.item.nid || PN.item.ck || undefined, major:PN.item.major ? true : undefined, tag:PN.item.tag || '이야기', top:PN.item.title || '', main:PN.item.lines[0].t || '',
      sub:PN.item.lines[1] ? PN.item.lines[1].t || '' : '',
      rows:PN.item.tiles && PN.item.tiles.length ? PN.item.tiles.slice(0,3).map(function (v) { return { a:'', k:boardText(v.l,20), b:boardText(v.v,20) }; }) : undefined } : null;
    if (note && PN.item.gx) note.gx = PN.item.gx;
    // note-goal-v1 (jacob PC 12-22: the goal note was two short lines in a 600 px card): a goal note about one of our players on the
    // pitch carries his photo and today's figures; the name must match exactly one player, otherwise the note stays as it was
    try {
      if (note && PN.item.ours !== false && /득점|골/.test(note.tag) && !/실점|상대/.test(note.tag) && note.sub) {
        var dn = S.lastData || {}, mhn = m.mineHome ?? (cn(m.home) === cn(dn.club)), nm = cn(String(note.sub).split('·')[0]);
        var hit = ((mhn ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && (cn(p.name) === nm || ln(p.name) === nm); });
        if (hit.length === 1 && (+hit[0].goals || 0) > 0) {
          var hp = hit[0], st = [{ v:m.hs + '–' + m.as, k:'스코어', hi:true }, { v:String(+hp.goals || 0), k:'오늘 골' }];   // home first, like the scoreboard
          if (Number.isFinite(+hp.rating) && +hp.rating > 0) st.push({ v:(+hp.rating).toFixed(1), k:'평점' });
          var sq = (dn.squad || []).filter(function (q) { return q && q.name && cn(q.name) === cn(hp.name); });
          if (sq.length === 1 && Number.isFinite(+sq[0].goals)) st.push({ v:String((+sq[0].goals || 0) + (+hp.goals || 0)), k:'시즌 골' });
          // one-voice-v2: while the web 득점 카드 is on screen it shows these same figures, so the note keeps only the face and its words
          if (!scorerLease) note.stats = st;
          note.major = true; if (faceOf(dn, hp)) note.face = faceOf(dn, hp);
        }
      }
    } catch (_) {}
    try {
      if (note && PN.item.sf) {
        var ds = S.lastData || {}, mhs = m.mineHome ?? (cn(m.home) === cn(ds.club)), ms = (mhs ? m.hMen : m.aMen) || [];
        note.sf = PN.item.sf.slice(0, 2).map(function (r) {
          var p = ms.filter(function (q) { return q && q.name === r.name; });
          return { n:boardText(r.label || ln(r.name), 24), on:+r.on || 0, el:+r.elapsed || 0, it:(r.items || []).slice(0, 3).map(function (v) { return [boardText(v[0], 8), boardText(v[1], 10)]; }), tone:r.tone || '', f:p.length === 1 ? faceOf(ds, p[0]) : undefined };
        });
      }
    } catch (_) {}
    var cards = deck.cards;
    try { var more = boardWebCards(m, deck); if (more.length) cards = cards.concat(more); } catch (_) {}
    // board-web-v2: when the deck builders of board-order-v1 are in this file (art thread: boardNewCards, boardDeepCards, boardFmTurn),
    // the web board carries the same new cards in the same order of at most five a turn. Without them nothing changes here.
    try {
      if (typeof boardFmTurn === 'function') {
        var d2 = S.lastData || {}, mh2 = m.mineHome ?? (cn(m.home) === cn(d2.club)), min2 = Y.mcMinute ? Math.floor(+Y.mcMinute(m)) : NaN, extra = [];
        if (Number.isFinite(min2)) {
          if (typeof boardNewCards === 'function') try { extra = extra.concat(boardNewCards(m, d2, mh2, min2, BT)); } catch (_) {}
          if (typeof boardDeepCards === 'function') try { extra = extra.concat(boardDeepCards(m, d2, mh2, min2, BT)); } catch (_) {}
          if (typeof boardPlusCards === 'function') try { extra = extra.concat(boardPlusCards(m, d2, mh2, min2, BT)); } catch (_) {}
          try { extra = extra.concat(boardFarCards(m, d2, mh2, min2, BT)); } catch (_) {}
          extra = extra.filter(function (c) { return c && c.k && !pnWinProb(String(c.top || '') + String(c.main || '') + String(c.sub || '')); });
          var turn = boardRest(cards.concat(extra), min2, m, mh2, 'web');
          if (!hasWord('board')) clubLine(turn,d2,m,mh2,BT);
          if (Array.isArray(turn) && turn.length) cards = turn.slice(0, 12);
        }
      }
    } catch (_) {}
    // polish-v3: the stage draws names and photos the deck does not carry: both club names, and on a player-state card each player's
    // photo and (for a single player) the figures FM shows for him now. A name must match exactly one player on our side.
    var tmx = deck.tm;
    try {
      var d3 = S.lastData || {}, mh3 = m.mineHome ?? (cn(m.home) === cn(d3.club)), ours3 = (mh3 ? m.hMen : m.aMen) || [];
      tmx = Object.assign({}, deck.tm, { nu:boardText(mh3 ? m.home : m.away, 40), nt:boardText(mh3 ? m.away : m.home, 40) });
      // shirt numbers of our men on the pitch: a man without a photo shows his shirt
      tmx.no = {}; ours3.forEach(function (p) { var q = p && p.name && squadMan(d3, p.name); if (q && +q.number > 0) tmx.no[boardText(ln(p.name), 24)] = +q.number; });
      try { Object.assign(tmx, boardMatch(m, d3, mh3, Y.mcMinute ? Math.floor(+Y.mcMinute(m)) || 0 : 0)); } catch (_) {}
      var fid3 = function (p) { return faceOf(d3, p); };
      var bc = bootCard(d3, m, (cards[0] || {}).c1, (cards[0] || {}).c2); if (bc) cards = [bc].concat(cards).slice(0, 12);
      cards = cards.map(function (c) {
        // card-row-v1: a booking row carries the minute it shows as a number, and the player's photo when the name is one of ours
        if (c && c.k === 'card' && c.rows) return Object.assign({}, c, { rows:c.rows.map(function (r) {
          var nm4 = cn(r.k || ''), h4 = ours3.filter(function (p) { return p && p.name && (cn(p.name) === nm4 || ln(p.name) === nm4); }), mn4 = /^(\d{1,3})/.exec(String(r.b || ''));
          var o4 = Object.assign({}, r); if (mn4) o4.mn = +mn4[1]; if (h4.length === 1) o4.f = fid3(h4[0]); else if (!h4.length) o4.opp = true; return o4; }) });
        // rank-gap-v1: each row of the live table says how far it is from ours
        if (c && c.k === 'rank' && c.rows) { var me4 = c.rows.filter(function (r) { return r && r.on; })[0], pm = me4 && parseInt(me4.b, 10);
          var oth = (cards.filter(function (x) { return x && x.k === 'other' && x.rows; })[0] || {}).rows || [];
          if (Number.isFinite(pm)) return Object.assign({}, c, { rows:c.rows.map(function (r) {
            var pv = parseInt(r.b, 10), tr = findRow(d3.table, r.on ? '__mine__' : r.k), o5 = Object.assign({}, r), lv = r.on ? null : oth.filter(function (x) { return x && (cn(x.a) === cn(r.k) || cn(x.b) === cn(r.k)); })[0], gs = lv && /(\d+)\s*[–-]\s*(\d+)/.exec(String(lv.k || ''));
            if (tr && tr.logo != null) o5.logo = logoUrl(tr.logo, tr.team); if (tr && tr.color) o5.c = boardColour(tr.color) || undefined;
            if (gs) o5.live = cn(lv.a) === cn(r.k) ? gs[1] + '-' + gs[2] : gs[2] + '-' + gs[1];
            if (Number.isFinite(pv)) { o5.pos = parseInt(r.a, 10) || undefined; o5.gap = pv - pm; } return o5; }) }); }
        if (!c || c.key !== 'tired' || !c.rows || !c.rows.length) return c;
        var rows = c.rows.map(function (r) {
          var nm3 = cn(String(r.k || '').replace(/^벤치\s*/, '')), hit3 = ours3.filter(function (p) { return p && p.name && (cn(p.name) === nm3 || ln(p.name) === nm3); });
          if (hit3.length !== 1) return r;
          var p3 = hit3[0], x = [];
          if (Number.isFinite(+p3.cond) && +p3.cond > 0 && !/%/.test(r.b || '')) x.push({ v:Math.round(p3.cond) + '%', k:'체력' });
          if (Number.isFinite(+p3.rating) && +p3.rating > 0) x.push({ v:(+p3.rating).toFixed(1), k:'평점' });
          if ((+p3.goals || 0) > 0) x.push({ v:String(+p3.goals), k:'골' });
          if (p3.yellow && !/경고/.test(r.b || '')) x.push({ v:'1장', k:'경고' });
          if (Number.isFinite(+p3.on) && +p3.on > 0) x.push({ v:Math.round(+p3.on) + '′', k:'투입' });
          return Object.assign({}, r, { f:fid3(p3), x:x, pos:typeof p3.pos === 'string' && p3.pos.length <= 8 ? p3.pos : undefined });
        });
        return Object.assign({}, c, { rows:rows });
      });
      // bare-card-v1 (jacob PC 12-22 "이런것들 너무 밋밋해": '리드를 지켜낼 수 있을까 / 경기 초반 · 1골 앞' was two lines in an empty card):
      // a card or note that carries words only gets the match's two live comparisons (기대 득점, 슈팅), once there is a shot to compare
      var sv = function (ours, k) { var v = stVal(m, ours ? mh3 : !mh3, k); return v != null && Number.isFinite(+v) && +v >= 0 ? +v : null; };
      var su = sv(true, 'TotalShots'), sth = sv(false, 'TotalShots'), xu = sv(true, 'ExpectedGoals'), xth = sv(false, 'ExpectedGoals'), tw3 = [];
      if (xu != null && xth != null && xu + xth > 0) tw3.push({ k:'기대 득점', a:xu.toFixed(2), b:xth.toFixed(2) });
      if (su != null && sth != null && su + sth > 0) tw3.push({ k:'슈팅', a:String(Math.round(su)), b:String(Math.round(sth)) });
      var bare = function (c) { return c && !c.a && !c.b && !c.pic && !c.face && !c.faces && !c.big && !c.ring && !c.scene && !c.tw && !c.zones && !c.bars && !(c.gx && (c.gx.sv || c.gx.a || c.gx.pie || c.gx.wdl || c.gx.bar != null || c.gx.top || c.gx.line)) && !(c.rows && c.rows.length) && !(c.stats && c.stats.length) && !(c.cond && c.cond.length); };
      if (tw3.length) {
        cards = cards.map(function (c) { return bare(c) && c.k !== 'rank' ? Object.assign({}, c, { tw:tw3 }) : c; });
        if (note && bare(note)) note.tw = tw3;
      }
    } catch (_) {}
    try { cards = voiceCut(cards, m, now); if (note && voiceNoteOff(note, m, now)) note = null; } catch (_) {}
    try { cards = scorerCut(cards, now); if (note && cards.length && scorerSame(note, now)) note = null; } catch (_) {}
    // early-note-v1 (jacob PC 12-22, 2' at Arsenal: the board said only '첫 골을 기다리는 두 팀 / 경기 초반 · 동점'): in the first ten minutes a
    // goalless words-only note gives way to the cards that have something to show (league places, last meeting, what a win does)
    try {
      var emn = Y.mcMinute ? +Y.mcMinute(m) : NaN;
      if (note && !note.major && !note.stats && !note.face && emn <= 10 && !(+m.hs || 0) && !(+m.as || 0) &&
          cards.some(function (c) { return c && /^(kick|h2h|rank|stake)$/.test(String(c.key || c.k)); })) note = null;
    } catch (_) {}
    // season-zero-v1 (jacob PC 12-22, first league match: '16위 · 승점 0'): before anyone has played, league places say nothing, so the
    // place cards and the opponent's table note stay out
    try {
      var tb0 = (S.lastData && S.lastData.table) || [], zero = tb0.length >= 4 && tb0.every(function (r) { return r && !(+r.played) && !(+r.points); });
      if (zero) {
        var c0 = cards.filter(function (c) { return c && !/^(rank|xrank|kick|stake|way)$/.test(String(c.key || c.k)); });
        if (c0.length) cards = c0;
        if (note && /상대팀|순위/.test(String(note.tag || ''))) note = null;
      }
    } catch (_) {}
    // season-early-v1 (jacob 12-22, second round of a new season: the board had little to say): while we have played three league games
    // or fewer, three cards from values this page already holds join the deck in their own minutes
    try { var se = seasonEarlyCards(S.lastData || {}, m); if (se.length) cards = cards.concat(se); } catch (_) {}
    try { var sc = situationCards(S.lastData || {}, m); if (sc.length) cards = sc.concat(cards.filter(function (c) { return c && !(c.key === 'agg' && sc.some(function (x) { return x.key === 'agg'; })) && !(sc.some(function (x) { return x.key === 'injout' || x.key === 'subin'; }) && /^(subs|subfx)$/.test(String(c.key || ''))); })); } catch (_) {}   // sit-cards-v1: the moment's card first; the plain 교체 cards rest while a substitute or an injury has its own
    try { cards = cupCut(cards, cupOf(S.lastData || {}, m)); } catch (_) {}
    // same-again-v1 (jacob PC 12-22: the same card came back six minutes later with the same figures): a card that left the deck and
    // returns unchanged within ten minutes waits, as long as two other cards remain
    try {
      var bmid = [m.date || '', m.home || '', m.away || ''].join('|'), sg = BSEEN.mid === bmid ? BSEEN : (BSEEN = { mid:bmid, by:{}, last:{} });
      var sigs = cards.map(function (c) { return JSON.stringify(c); }), keys = cards.map(function (c) { return String(c && (c.key || c.k) || ''); });
      var wait = cards.map(function (c, i) { var e = sg.by[keys[i]]; return !!(e && !sg.last[keys[i]] && e.sig === sigs[i] && now - e.at < 600000); });
      if (cards.length - wait.filter(Boolean).length < 2) wait = wait.map(function () { return false; });
      var inNow = {};
      cards = cards.filter(function (c, i) { if (wait[i]) return false; sg.by[keys[i]] = { sig:sigs[i], at:now }; inNow[keys[i]] = 1; return true; });
      sg.last = inNow;
    } catch (_) {}
    try { if (isFtPeriod(m.period) && !ntSpoilHolding(S.lastData)) { var ec = boardEndCard(m, S.lastData || {}); if (ec) { cards = [ec]; note = null; } } } catch (_) {}
    var show = { cards:cards, tm:tmx, lead:deck.lead || '', note:note, min:minuteShown(m) };
    // Only the web lease needs the local record. FM already gets the lead token.
    if (eventCard?.key === 'decide' && S.dc?.row?.at === eventCard.saidAt) show.dc = S.dc;
    var body = JSON.stringify(eventCard ? said7Deck(show, eventCard) : show);
    if (body === boardValue && now - boardAt < 2500) return;
    try {
      localStorage.setItem(BOARD_KEY, '{"mid":' + JSON.stringify([m.date || '', m.home || '', m.away || ''].join('|')) +
        ',"at":' + now + ',' + body.slice(1));
      boardValue = body; boardAt = now;
    } catch (_) {}
  }

  // Reuse the existing story producer and its delayed match snapshot.
  var PN = { sensitive: false, calcAt: 0, key: '', until: 0, item: null, mid: '' };

  // Use app.js's shared GOAL rollback. A later valid goal can have the same score and name.
  function cancelGoal(m, ours, us, ts) {
    if (Y.said7) Y.said7.cancel(m);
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
    if (hasWord('capchat')) clearChatCaption();
    if (S.on && (hasWord('cap') || boardWord())) S.varDirty = true;
  }

  function pnPlain(h) {
    // ent-plain-v1 (jacob PC 12-22 84' "O&amp;#39;Neill" in the 비서 strip): a name escaped once or twice on its way here comes out as the
    // name. Every text of the board, the notes and the caption passes through this (boardText, collectCaption).
    var s = String(h || '').replace(/<[^>]+>/g, ' ');
    for (var i = 0; i < 3 && /&(?:amp|lt|gt|quot|apos|nbsp|#\d{1,5}|#x[0-9a-f]{1,4});/i.test(s); i++) {
      s = s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&(?:#0*39|#x0*27|apos);/gi, "'")
        .replace(/&#(\d{1,5});/g, function (_, n) { return +n >= 32 && +n !== 60 && +n !== 62 ? String.fromCharCode(+n) : ' '; }).replace(/&amp;/g, '&');
    }
    return s.replace(/\s+/g, ' ').trim();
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

  // note-pic-v1 (coordinator 12-22: 'Araki 선방 7개' and the season notes had an empty middle on the web board): the note's own small picture
  // is HTML for the old overlay. Its values are read out here, as plain figures and texts, so the web board can draw them its own way.
  // Kept off the item's JSON: the FM ribbon gets exactly what it got before.
  function notePic(d, N, img) {
    var g = String(N && N.g || ''), o = {}, m, L;
    if (!g) return null;
    if (/^face:/.test(img || '')) o.f = faceOf(d, { name:img.slice(5) });
    if (N.id === 'gk') { m = /선방\s*(\d+)/.exec(pnPlain(N.l1)); L = /(\d+)개 중/.exec(pnPlain(N.l2)); if (m) { o.sv = +m[1]; if (L) o.sot = +L[1]; o.n = boardText(pnPlain(N.l1).replace(/\s*선방.*$/, ''), 24); return o; } }
    L = []; g.replace(/class="nx-big"[^>]*>([^<]{1,8})<\/b>/g, function (x, v) { L.push(v.trim()); });
    m = /<p><i style="width:(\d{1,3})%/.exec(g);
    if (L.length === 2 && m) { o.a = L[0]; o.b = L[1]; o.p = +m[1]; o.k = boardText(pnPlain(N.t), 20); return o; }
    L = []; g.replace(/conic-gradient\([^%]* 0 (\d{1,3})%[\s\S]*?<span>([^<]{0,8})<\/span>/g, function (x, p, t) { L.push({ p:+p, t:t }); });
    if (L.length) o.pie = L.slice(0, 2);
    else if (/nx-dots/.test(g)) { L = (pnPlain(g).match(/[승무패]/g) || []).slice(-5); if (L.length >= 2) o.wdl = L.map(function (r) { return r === '승' ? 'W' : r === '무' ? 'D' : 'L'; }).join(''); }
    else if (/nx-gauge/.test(g)) { m = /<i style="width:(\d{1,3})%/.exec(g); if (m) o.bar = +m[1]; m = /<u style="left:(\d{1,3})%/.exec(g); if (m) o.mark = +m[1]; }
    else if (/nx-rk/.test(g)) { L = []; g.replace(/<div class="(me)?"><b>([^<]*)<\/b><span>([^<]*)<\/span><u[^>]*><\/u><i>([^<]*)<\/i>/g, function (x, me, n, k, v) { L.push({ n:boardText(n, 4), k:boardText(k, 20), v:boardText(v, 10), me:me ? 1 : undefined }); }); if (L.length) o.top = L.slice(0, 3); }
    else if (m = /<polyline[^>]*points="([\d., -]{8,400})"/.exec(g)) o.line = m[1];
    else if (!o.f && (m = /nx-ic">([^<&]{1,8})</.exec(g))) o.ic = m[1];
    return Object.keys(o).some(function (k) { return o[k] != null; }) ? o : null;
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
    }
    if (!l1 && N && N.g) l1 = pnPlain(N.g);
    if (!l1 || pnWinProb(tag) || pnWinProb(t) || pnWinProb(l1)) return null;
    if (pnWinProb(l2)) l2 = '';
    var head = t ? (tag && t.indexOf(tag) !== 0 ? tag + ' · ' + t : t) : (tag || '중계 노트');
    var lines = [{ t: l1, s: accent1 ? 'accent' : 'text', b: true }];
    if (l2 && l2 !== l1) lines.push({ t: l2, s: 'dim', b: false });
    var item = {
      id: 'note', kind: 'note', place: 'tc', ttl: 12, ours: ours, tag:boardText(tag,20),
      c1:boardColour(cn(m.home)===cn(d.club) ? m.hcol : m.acol),
      c2:boardColour(cn(m.home)===cn(d.club) ? m.acol : m.hcol),
      title: head, sub: minuteLabel(m), img: pnWinProb(img) ? 'none' : img, lines: lines, ck: 'other'
    };
    if ((N && /^(goal|red|sub|against|othergoal)/.test(N.id || N.kind || ''))) item.major = true;
    if (N && Array.isArray(N.sf)) item.sf = N.sf;   // who came on and what he has done, for the web board
    if (N && N.id) item.nid = boardText(String(N.id).split('@')[0], 24);   // the note's kind, for the stage's per-kind picture
    if (pnWinProb(item.sub)) return null;
    if (/^[1-9][0-9]*\/[1-9][0-9]*$/.test(raw.pg || '')) item.pg = raw.pg;
    try {
      if (N && (/^fjstar[12]$/.test(N.id) || tag === '주인공')) {
        item.ck = 'hero'; pnHero(d, m, item, l1, l2);
      } else if (N && (N.id === 'fjclub' || tag === '구단 기록')) {
        item.ck = 'record'; pnRecord(item, l1, l2);
      } else if (N && N.id === 'form' && N.g) {
        // form-wdl-v1 (jacob 12-22 16:5x KST shot: '최근 5경기 · 승점 9 /15' with the right half empty): the note already carries the
        // five results as a picture the ribbon cannot draw; they go out as the card's two side rows (oldest first), no C# change.
        var res = (pnPlain(N.g).match(/[승무패]/g) || []).slice(-5);
        if (res.length >= 3) {
          var cnt = function (k) { return res.filter(function (r) { return r === k; }).length; };
          item.tiles = [{ l:'옛 → 최근', v:res.join(' ') }, { l:'합계', v:cnt('승') + '승 ' + cnt('무') + '무 ' + cnt('패') + '패' }];
          if (item.lines && item.lines[0] && item.lines[0].t) item.lines[0].t = String(item.lines[0].t).replace(/\s*\/\s*(\d)/, ' / $1');
        }
      }
    } catch (e) { /* The existing note is still useful without an optional graphic. */ }
    var out = pnFit(item);
    try { if (out && N && ours) { var gx = notePic(d, N, img); if (gx) Object.defineProperty(out, 'gx', { value:gx, enumerable:false }); } } catch (e) { }
    return out;
  }

  // The top ribbon receives typed display values, never HTML, images or the
  // whole match object. The match centre already computes these pages for
  // mod-pnote, including standings scenarios, highlights and delayed scores.
  function boardColour(c) {
    var value = String(c || '').trim(), rgb;
    if (/^#?[0-9a-f]{6}$/i.test(value)) return '#' + value.slice(-6).toLowerCase();
    rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(value);
    if (rgb && rgb.slice(1).every(function (n) { return +n < 256; }))
      return '#' + rgb.slice(1).map(function (n) { return (+n).toString(16).padStart(2,'0'); }).join('');
  }
  function boardText(value, max) {
    if (value == null) return '';
    var s = String(value);
    if (/[<&]|\s{2}/.test(s)) s = pnPlain(s);
    else s = s.trim();
    return s.length <= max ? s : Array.from(s).slice(0, max).join('');
  }
  function boardCard(d, p, teams) {
    var k = p.t, top = teams.us + ' / ' + teams.th, tag, main, sub, a, b, bars, img;
    var rows = [], list = (p.rows || []).slice(0,3), chips = p.chips || p.tri || [];
    function row(left, title, right, active) {
      var r = {a:boardText(left,26), k:boardText(title,34), b:boardText(right,26)};
      if (active) r.on = true;
      rows.push(r);
      return r;
    }
    function pair(v) {
      var n = boardText(v,24).replace(/^(슈팅|기대 득점)\s*/,'');
      return n || '–';
    }
    switch (k) {
      case 'stat':
        var x = p.mid;
        if (!x || x.a == null || x.b == null || !Number.isFinite(+x.a) || !Number.isFinite(+x.b)) return;
        tag = '경기 기록'; main = x.k || '기대 득점'; a = (+x.a).toFixed(2); b = (+x.b).toFixed(2);
        (x.cells || []).slice(0,3).sort(function (l,r) {
          var order = {점유:0,슈팅:1,유효:2};
          return order[l.k] - order[r.k];
        }).forEach(function (cell) {
          var units = cell.u || '', left = cell.a, right = cell.b;
          if (left == null || right == null) return;
          var r = row(left + units, cell.k === '점유' ? '점유율' : cell.k === '유효' ? '유효 슛' : cell.k, right + units);
          if (+left >= 0 && +right >= 0 && +left + +right > 0) r.p = Math.round(100 * left / (+left + +right));
        });
        break;
      case 'rank':
        if (!list.length && !chips.length) return;
        tag = '실시간 순위';
        top = p.l1 || '지금 순위';
        var active = chips.find(function (v) { return v.on; }) || chips[0];
        main = active ? active.k + '  ' + active.v : p.l1;
        sub = chips.filter(function (v) { return v !== active; }).map(function (v) {return v.k+' '+v.v;}).join(' · ') || p.l2;
        list.forEach(function (r) { row(r.pos, r.team, r.pts, r.me); });
        break;
      case 'flow':
      case 'half':
        if (!p.bar) return;
        tag = k === 'half' ? '후반 흐름' : '경기 흐름';
        top = p.bar.k || p.l1;
        main = /슈팅/.test(p.bar.a) ? '슈팅' : '기대 득점';
        a = pair(p.bar.a); b = pair(p.bar.b);
        var bins = (p.mo || []).slice(-18), peak = Math.max.apply(null,[.05].concat(bins.map(Math.abs)));
        if (bins.length) bars = bins.map(function (n) {return Math.round(100*(+n || 0)/peak);});
        else {
          var v = p.bar.seg || [], total = +v[0] + +v[2], split = row(a, main, b);
          if (total > 0) split.p = Math.round(100 * v[0] / total);
        }
        break;
      case 'race':
        if (!p.race || !Array.isArray(p.race.pts) || p.race.pts.length < 2) return;
        tag = 'xG 흐름'; top = p.s || top; main = p.v || p.l1;
        var pts = p.race.pts.slice(-18);
        bars = pts.map(function (v) {
          return Math.round(100 * (v[1]-v[2]) / Math.max(.1, v[1]+v[2]));
        });
        break;
      case 'other':
        if (!list.length) return;
        tag = '타구장'; top = p.ck || '다른 경기장';
        var first = list[0];
        main = first.h+' '+first.hs+' – '+first.as+' '+first.a;
        var league = (d.table || []).filter(function (r) { return r && r.team; });
        sub = [first.tm, first.ph && first.pa ? first.ph+'위 / '+first.pa+'위' : ''].filter(Boolean).join(' · ');
        list.forEach(function (other) {
          var r = row(other.h, other.hs+' – '+other.as, other.a, other.near <= 3);
          r.c1 = boardColour(other.hcol); r.c2 = boardColour(other.acol);
          r.s = boardClub(league, other.h) + '|' + boardClub(league, other.a);   // far-short-v1: what the drawn card writes; a and b stay whole for the badges
        });
        break;
      case 'card':
        if (!list.length) return;
        tag = '경고'; top = p.ck || '한 장 더면 퇴장'; main = p.l1 || list[0].n;
        img = pnFaceSpec(d, '', list[0].id, list[0].n);
        sub = p.rows.length > 3 ? p.rows.slice(3).map(function (v) {return v.n;}).join(' · ') : p.talk3;
        list.forEach(function (v) { row(v.pos,v.n,v.mn != null ? v.mn+'′' : ''); });
        break;
      case 'stake':
        if (!chips.length) return;
        tag = '오늘 기록'; top = '오늘 걸린 기록';
        var lit = chips.find(function (v) {return v.on;}) || chips[0];
        main = lit.k + '  ' + lit.v;
        chips.slice(0,3).forEach(function (v) { row('',v.k,v.v,v.on); });
        break;
      default: return;
    }
    return { k:k, tag:tag, top:boardText(top,72), main:boardText(main,86), sub:boardText(sub,88),
      a:a, b:b, c1:teams.c1, c2:teams.c2, rows:rows.length ? rows : undefined,
      bars:bars, goals:bars && teams.goals && teams.goals.length ? teams.goals : undefined, img:img && img !== 'none' ? boardText(img,96) : undefined,
      major:k === 'card' && list.some(function (v) { return v.mn != null && Math.abs(teams.min - v.mn) < 2; }) || undefined };
  }
  // board-cast-v1 (jacob 12-22 picked 상황 연출 · 새 카드 '체력 낮은 선수'): up to three of ours still on the pitch with
  // the lowest condition. Read from the line-up this page already holds, so nothing new is sampled.
  function boardTired(m, mh, teams) {
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) {
      return p && p.name && !p.gone && p._mtOff !== true && !(p.off != null && !isNaN(p.off)) && !p.red &&
        Number.isFinite(+p.cond) && +p.cond > 0 && +p.cond <= (teams.min >= 55 ? 70 : 65);
    }).sort(function (a, b) { return a.cond - b.cond; }).slice(0, 3);
    if (!men.length) return null;
    var rows = men.map(function (p) { return {a:'', k:boardText(ln(p.name),34), b:Math.round(p.cond) + '%'}; });
    return { k:'stake', key:'tired', tag:'체력', top:'체력 낮은 선수',
      main:boardText(rows.map(function (r) { return r.k + ' ' + r.b; }).join(' · '),86), sub:'',
      c1:teams.c1, c2:teams.c2, rows:rows };
  }
  // The 비서's line and the board show the same moment: when the 비서 speaks, the card that holds its
  // numbers comes up next (once per line). The board itself still decides whether that card exists.
  /* one-voice-v1 (jacob PC 12-22 32': 정보판 '두 번째 경고 주의 · Agba' while the 비서 said 'Crama, 경고가 있어' — "둘이 같은말한다",
     "비서가말하면 위에는 없어도될듯"): while the 비서's caption is on and for four match minutes after a line, the 정보판 leaves out the
     cards and notes of that line's subject (bookings, fitness, table, match figures) and shows its other cards. A goal note stays (the
     big moment belongs to both). With the caption switched off nothing is left out. Subjects are held per match. */
  var VOICE = { mid:'', at:0, hold:{} };
  /* one-voice-v2 (jacob 12-23 13:14 KST "비서 말이랑 정보창이랑 겹치는 내용이 있나": counted on two practice matches, 18 lines about
     figures or a man's state, the board carried the same subject while or within three minutes after 6 times):
     1. a line about one man's form ('Happe ... 평점 5.8', '오늘 Wood 움직임이 살아 있어요') holds that man's own board card (MOM, 안 풀리는
        선수, 우리 공격 ...); other men's cards stay.
     2. a subject stays away for 45 s and until three match minutes have passed (never longer than 150 s), so a quick stretch of the
        match does not bring the same card straight back.
     3. when the cut would leave fewer than two cards, only as many come back as the board needs to keep turning (it was all of them). */
  function voiceManLine(ev) {
    var id = String(ev.tipId || ev.id || ''), x = String(ev.text || '').replace(/<[^>]+>/g, ' ');
    return /^(poor|heavy):/.test(id) || id === 'heavy' || /평점|움직임|몸놀림|컨디션|몸이 (가벼|무거)|펄펄|안 풀려|부진/.test(x) ? x : '';
  }
  function voiceManCard(c) {
    if (!c || !/^(MOM|안 풀리는 선수|우리 공격|상대 위협|수비|골키퍼)$/.test(String(c.tag || ''))) return '';
    var nm = String(c.main || '').replace(/<[^>]+>/g, ' ').trim().split(/\s+/)[0] || '';
    return nm.length >= 2 ? nm : '';
  }
  function voiceGroupOfLine(ev) {
    var id = String(ev.tipId || ev.id || ''), k = String(ev.k || ''), x = String(ev.text || '').replace(/<[^>]+>/g, ' ');
    if (/^(goal|lead2|conceded)$/.test(k)) return 'score';   // the 비서 has just said who leads: a board note that says the same steps aside (the scorer's own note stays)
    if (/^(varus|varthem)$/.test(k)) return '';
    if (/^oppshape:/.test(id)) return 'oshape';
    if (/^(subfx:|et-)/.test(id)) return 'fit';   // sit-lines-v1: the new lines and the new cards share subjects
    if (/^agg:/.test(id)) return 'rank';
    if (/^(rout-rec|damage|derby-heat)/.test(id)) return 'stat';
    // one-voice-v3 (night 12-23, counted on the practice match: at 76' the 비서 read out the tired men and the 선수 상태 card stayed up beside it):
    //   'red' was found inside 'tired' (and 'scored', 'covered'), so a fitness line was filed under bookings and the wrong cards stepped aside.
    //   The words now have to start the id or follow a non-letter.
    if (/(^|[^a-z])(yel|booked|card|sentoff|red)/i.test(id) || /(^|[^a-z])(yel|booked|card|sentoff|red)/i.test(k) || /경고|퇴장|옐로|레드카드/.test(x)) return 'card';
    if (/^(save|rest|fresh|tired)/.test(id) || k === 'tired' || /체력|지쳤|지쳐|교체 카드/.test(x)) return 'fit';
    if (/^(protect|hold|chase|lead60|push85)/.test(id) || /^md(clutch|rec)$/.test(k) || /\d+위|순위|승점/.test(x)) return 'rank';
    if (/^(press|early|ontop)$/.test(k) || /^(halfshots|long|blocked|farshots|aim|xg|sterile|poss|quiet|pass|cross|air|corner|offside|tackle|fouls|keeper|gk)/.test(id) ||
        /기대 득점|xG|슈팅|점유|패스|크로스|공중볼|태클|코너|오프사이드/.test(x)) return 'stat';
    return '';
  }
  function voiceGroupOfCard(c) {
    var key = String(c.key || c.k || ''), tag = String(c.tag || '') + ' ' + String(c.title || '');
    if (/^(f(deal|exc|last|rank|round|next|win|back|due)|cup[a-z]+)$/.test(key)) return '';   // board-far-v1: figures only; the 비서 says what to do about them
    if (c.kind === 'note' || c.k === 'note') {
      if (/골|득점/.test(tag)) return '';
      var w = [c.main, c.lines && c.lines[0] && c.lines[0].t].join(' ');
      if (/리드|앞서|동점|추격|뒤집|따라[붙잡]|균형/.test(w + ' ' + tag)) return 'score';
    }
    if (key === 'card' || /경고|퇴장/.test(tag)) return 'card';
    if (/^(legs)$/.test(key)) return 'fit';
    if (/^(air|after|tac|usual|ballwin)$/.test(key)) return 'stat';
    if (key === 'oshape') return 'oshape';   // one-voice-v2: 상대 전술 card and the 비서's 'oppshape:' line come from the same change
    if (/^(red10|redopp)$/.test(key)) return 'card';   // sit-cards-v1
    if (/^(injout|subin|etfit|pkorder)$/.test(key)) return 'fit';
    if (/^(line|agg)$/.test(key)) return 'rank';
    if (/^(h2only|rout|derby)$/.test(key)) return 'stat';
    if (/^(tired|subs|cond)$/.test(key) || /체력|선수 상태|교체/.test(tag)) return 'fit';
    if (/^(rank|other|late)$/.test(key) || /순위|타구장/.test(tag)) return 'rank';
    if (/^(stat|flow|half|race|pass|tackle|def|threat|corner|half1)$/.test(key) || /기대 득점|경기 흐름|슈팅|점유|패스|태클|코너/.test(tag)) return 'stat';
    return '';
  }
  var BSEEN = { mid:'', by:{}, last:{} };
  function seasonEarlyCards(d, m) {
    var out = [], min = Y.mcMinute ? +Y.mcMinute(m) : NaN, me = findRow(d.table, '__mine__');
    if (!Number.isFinite(min) || !me || !(+me.played <= 3) || (Y.mcHalf && Y.mcHalf(m) === 'ht')) return out;
    var mh = m.mineHome ?? (cn(m.home) === cn(d.club)), men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name; });
    var c1 = boardColour(mh ? m.hcol : m.acol) || undefined, c2 = boardColour(mh ? m.acol : m.hcol) || undefined;
    var sq = function (p) { var L = (d.squad || []).filter(function (q) { return q && q.name && cn(q.name) === cn(p.name); }); return L.length === 1 ? L[0] : null; };
    var face = function (p) { return faceOf(d, p); };
    // 지난 시즌: our own last finished season at this club, with the places of the seasons before it as a small line
    if ((min >= 3 && min < 12) || (min >= 50 && min < 56)) {
      var L = (d.careerSeasons || []).filter(function (x) { return x && x.club && cn(x.club) === cn(d.club) && x.season && x.season !== d.season && /^\d+위$/.test(String(x.position || '')); });
      var last = L[L.length - 1];
      if (last) {
        var pos = parseInt(last.position, 10), path = L.map(function (x) { return parseInt(x.position, 10); });
        out.push({ k:'info', key:'lastyr', tag:'지난 시즌', top:'', main:last.outcome ? boardText(last.outcome, 14) + '한 지난 시즌' : '지난 시즌 최종 순위',   // the place is the big figure already
          sub:boardText(last.division || '', 24) + (d.division && last.division && cn(d.division) !== cn(last.division) ? ' → 올 시즌 ' + boardText(d.division, 24) : ''),
          c1:c1, c2:c2, big:{ v:pos, u:'위' }, path:path.length >= 4 ? path : undefined });
      }
    }
    // 오늘 선발: the average age of the eleven who started, and the youngest of them with his photo
    if (min >= 14 && min < 22 && men.length >= 11) {
      var xi = men.slice(0, 11).map(function (p) { var q = sq(p); return q && +q.age >= 15 && +q.age <= 45 ? { p:p, a:+q.age } : null; }).filter(Boolean);
      if (xi.length >= 9) {
        var avg = xi.reduce(function (t, x) { return t + x.a; }, 0) / xi.length, by = xi.slice().sort(function (a, b) { return a.a - b.a; }), yo = by[0], ol = by[by.length - 1];
        out.push({ k:'star', key:'xiage', tag:'오늘 선발', top:'', main:'선발 평균 ' + avg.toFixed(1) + '세', sub:'가장 어린 선수 ' + boardText(ln(yo.p.name), 20) + ' · ' + yo.a + '세',
          c1:c1, c2:c2, face:face(yo.p), stats:[{ v:avg.toFixed(1), k:'평균 나이', hi:true }, { v:String(yo.a), k:'최연소' }, { v:String(ol.a), k:'최고령' }] });
      }
    }
    // 시즌 첫 출전: someone on the pitch who had not played this season before today (not in the very first game, when that is everyone)
    if (+me.played >= 1 && ((min >= 24 && min < 32) || (min >= 62 && min < 68))) {
      var nw = men.filter(function (p) { var q = sq(p); return q && +q.apps === 0 && !p.gone && !p.red; });
      if (nw.length >= 1 && nw.length <= 3) {
        var who = nw.slice().sort(function (a, b) { return (+b.rating || 0) - (+a.rating || 0); })[0], st = [];
        if (+who.rating > 0) st.push({ v:(+who.rating).toFixed(1), k:'평점', hi:true });
        if (+who.goals > 0) st.push({ v:String(+who.goals), k:'골' });
        if (+who.assists > 0) st.push({ v:String(+who.assists), k:'도움' });
        var q2 = sq(who); if (q2 && +q2.age > 0) st.push({ v:q2.age + '세', k:'나이' });
        out.push({ k:'star', key:'debut', tag:'시즌 첫 출전', top:'', main:boardText(ln(who.name), 40), sub:(+who.goals > 0 ? '첫 출전에 ' + (+who.goals) + '골' : '올 시즌 처음 나온 경기') + (nw.length > 1 ? ' · 외 ' + (nw.length - 1) + '명' : ''),
          c1:c1, c2:c2, face:face(who), stats:st });
      }
    }
    return out;
  }
  // sit-cards-v1 (jacob 12-23 "상황에 맞는 것들 더 추가해바 다양성을 늘리게"): cards for moments the deck had nothing for (a sending-off, an
  // injury, a fresh substitute, extra time, a shoot-out, a second leg, the drop or promotion line, a derby, a rout either way). Each one
  // is worked out only while its moment is on, from figures the match and the season data already carry, in shapes the board already draws.
  var SIT = { mid:'' };
  function situationCards(d, m) {
    var out = [], min = Y.mcMinute ? +Y.mcMinute(m) : NaN, half = Y.mcHalf ? Y.mcHalf(m) : '';
    if (!d || !m || !Number.isFinite(min) || m.done || half === 'ht') return out;
    var mid = [m.date || '', m.home || '', m.away || ''].join('|');
    if (SIT.mid !== mid) SIT = { mid:mid, red:{}, inj:{}, ht:null };
    var mh = m.mineHome ?? (cn(m.home) === cn(d.club));
    var on = function (L) { return (L || []).filter(function (p) { return p && p.name; }); };
    var mine = on(mh ? m.hMen : m.aMen), opp = on(mh ? m.aMen : m.hMen);
    var c1 = boardColour(mh ? m.hcol : m.acol) || undefined, c2 = boardColour(mh ? m.acol : m.hcol) || undefined;
    var num = v => Number.isFinite(+v) ? +v : 0, st = function (ours, k) { var v = stVal(m, ours ? mh : !mh, k); return v == null ? null : +v; };
    var us = num(mh ? m.hs : m.as), th = num(mh ? m.as : m.hs), per = String(m.period || '');
    var sq = function (p) { var L = (d.squad || []).filter(function (q) { return q && q.name && cn(q.name) === cn(p.name); }); return L.length === 1 ? L[0] : null; };
    var face = function (p) { return faceOf(d, p); }, nm = function (p) { return boardText(ln(p.name), 24); };
    var shots = { a:st(true, 'TotalShots'), b:st(false, 'TotalShots') }, xg = { a:st(true, 'ExpectedGoals'), b:st(false, 'ExpectedGoals') };
    var et = /^ExtraTime/i.test(per), pk = /^Penalt/i.test(per), oppName = mh ? m.away : m.home;
    var used = mine.filter(function (p) { return p.on != null; }).length;

    // ① ⑫ a man down or a man up: what has happened since the card
    var ru = mine.filter(function (p) { return p.red; }), rt = opp.filter(function (p) { return p.red; });
    [['us', ru], ['th', rt]].forEach(function (x) {
      if (x[1].length && !SIT.red[x[0]] && shots.a != null && shots.b != null) SIT.red[x[0]] = { min:min, a:shots.a, b:shots.b, xa:xg.a, xb:xg.b };
    });
    if (ru.length > rt.length && SIT.red.us && min - SIT.red.us.min >= 6 && min - SIT.red.us.min <= 40) {
      var r0 = SIT.red.us, sa = Math.max(0, shots.a - r0.a), sb = Math.max(0, shots.b - r0.b), xs = function (now, was) { return now != null && was != null ? ' · 기대 득점 ' + Math.max(0, now - was).toFixed(2) : ''; };
      out.push({ k:'duo', key:'red10', tag:(11 - ru.length) + '명 대 ' + (11 - rt.length) + '명', top:'퇴장 뒤 ' + Math.round(min - r0.min) + '분', a:String(sa), b:String(sb),
        la:'슈팅' + xs(xg.a, r0.xa), lb:'슈팅' + xs(xg.b, r0.xb), p:sa + sb > 0 ? Math.round(100 * sa / (sa + sb)) : 50, c1:c1, c2:c2 });
    }
    if (rt.length > ru.length && SIT.red.th && min - SIT.red.th.min >= 3 && min - SIT.red.th.min <= 25) {
      var r1 = SIT.red.th, off = rt[rt.length - 1], sa1 = Math.max(0, shots.a - r1.a), left = 90 - min, s1 = [];
      if (left >= 1 && !et) s1.push({ v:Math.round(left) + '분', k:'남은 시간', hi:true });
      s1.push({ v:String(sa1), k:'퇴장 뒤 슈팅', hi:!s1.length }); if (+off.rating > 0) s1.push({ v:(+off.rating).toFixed(1), k:'평점' });
      out.push({ k:'star', key:'redopp', tag:'상대 퇴장', top:'', main:nm(off) + ' 퇴장', sub:'' + (11 - rt.length) + '명 · ' + Math.max(1, Math.round(min - r1.min)) + '분째', c1:c2, c2:c2, face:face(off), stats:s1 });
    }

    // ② an injury: who it is and what it costs (shown for eight minutes from when it is first seen)
    var hurt = mine.filter(function (p) { return p.inj; });
    hurt.forEach(function (p) { var k = cn(p.name); if (SIT.inj[k] == null) SIT.inj[k] = min; });
    var hp = hurt.filter(function (p) { return min - SIT.inj[cn(p.name)] <= 8; })[0];
    if (hp) {
      var hq = sq(hp), s2 = [];
      if (+hp.rating > 0) s2.push({ v:(+hp.rating).toFixed(1), k:'오늘 평점', hi:true });
      if (hp.off != null) s2.push({ v:Math.round(+hp.off) + '분', k:'출전' });
      if (hq && +hq.apps > 0) s2.push({ v:String(+hq.apps), k:'시즌 출전' });
      out.push({ k:'star', key:'injout', tag:hp.off != null ? '부상 교체' : '부상', top:'', main:nm(hp), sub:(hp.off != null ? Math.round(+hp.off) + '분 부상으로 나감' : '부상을 안고 뛰는 중') + ' · 교체 ' + used + '명 사용',
        c1:c1, c2:c2, face:face(hp), stats:s2 });
    }

    // ③ the man who has just come on (one to five minutes after), with his season from the bench
    var fresh = mine.filter(function (p) { return p.on != null && !p.off && !p.red && min - +p.on >= 1 && min - +p.on <= 5; }).sort(function (a, b) { return +b.on - +a.on; })[0];
    if (fresh && !hp) {
      var fq = sq(fresh), sub = fq ? Math.max(0, num(fq.apps) - num(fq.starts)) : 0, s3 = [];
      if (fq) { s3.push({ v:String(num(fq.goals)), k:'시즌 골', hi:true }); if (sub > 0) s3.push({ v:String(sub), k:'교체 출전' }); }
      if (Number.isFinite(+fresh.cond) && +fresh.cond > 0) s3.push({ v:Math.round(+fresh.cond) + '%', k:'체력', hi:!s3.length });
      if (s3.length) out.push({ k:'star', key:'subin', tag:'방금 들어온 선수', top:'', main:nm(fresh), sub:Math.round(+fresh.on) + '분 투입' + (fq && +fq.assists > 0 ? ' · 시즌 도움 ' + (+fq.assists) : ''), c1:c1, c2:c2, face:face(fresh), stats:s3,
        pic:picSolo(d, fresh, Math.round(+fresh.on) + '′', '투입', s3) });
    }

    // ④ extra time: the legs that are left · ⑤ before the shoot-out: who is still on and how fresh
    var legs = function (L) { var v = L.filter(function (p) { return !p.off && !p.red && Number.isFinite(+p.cond) && +p.cond > 0; }); return v.length >= 8 ? { n:Math.round(v.reduce(function (t, p) { return t + +p.cond; }, 0) / v.length), low:v.slice().sort(function (a, b) { return a.cond - b.cond; })[0] } : null; };
    if (et || pk) {
      var la = legs(mine), lb = legs(opp), late = pk || (/SecondHalf/i.test(per) && min >= 114);
      if (late && la) {
        var takers = mine.filter(function (p) { return !p.off && !p.red; }).map(function (p) { var q = sq(p); return { p:p, g:q ? num(q.goals) : 0, pt:q && q.attrs && Number.isFinite(+q.attrs.PenaltyTaking) ? +q.attrs.PenaltyTaking : -1 }; })
          .sort(function (a, b) { return b.pt - a.pt || b.g - a.g; }).slice(0, 3);
        if (takers.length === 3) out.push({ k:'subs', key:'pkorder', tag:'승부차기', top:'', main:'키커 후보', sub:'지금 뛰는 선수 · 남은 체력', c1:c1, c2:c2,
          cond:takers.map(function (x) { return { k:nm(x.p), b:(Number.isFinite(+x.p.cond) && +x.p.cond > 0 ? Math.round(+x.p.cond) : 0) + '%', f:face(x.p) }; }).filter(function (r) { return r.b !== '0%'; }) });
      } else if (la && lb) out.push({ k:'duo', key:'etfit', tag:'연장전', top:'남은 체력', a:la.n + '%', b:lb.n + '%', la:'가장 지친 선수 ' + Math.round(la.low.cond) + '%', lb:'가장 지친 선수 ' + Math.round(lb.low.cond) + '%', p:Math.round(100 * la.n / (la.n + lb.n)), c1:c1, c2:c2 });
      else if (la) out.push({ k:'info', key:'etfit', tag:'연장전', top:'', main:'평균 체력', sub:'최저 ' + nm(la.low), c1:c1, c2:c2, big:{ v:la.n, u:'%' }, pair:[{ k:'평균', v:la.n }, { k:'최저', v:Math.round(la.low.cond) }] });
    }

    // ⑥ second leg: the tie as it stands with the first game (same cup, same opponent, inside a month)
    if (m.league === false || (m.comp && d.division && cn(m.comp) !== cn(d.division))) {
      var t0 = Date.parse(m.date || d.gameDate || ''), leg = (d.recent || []).filter(function (g) {
        return g && g.league === false && g.comp === m.comp && cn(g.opp) === cn(oppName) && Number.isFinite(+g.gf) && Number.isFinite(+g.ga) && !g.penWin && !g.penLoss && Date.parse(g.date) < t0 && t0 - Date.parse(g.date) < 31 * 864e5; }).slice(-1)[0];
      if (leg && !pk && ((min >= 8 && min < 16) || (min >= 52 && min < 60) || min >= 75)) {
        var af = +leg.gf + us, aa = +leg.ga + th, gap = af - aa;
        out.push({ k:'info', key:'agg', tag:'2차전 합계', top:'', main:'합계 ' + af + ' – ' + aa, sub:gap < 0 ? (gap === -1 ? '한 골이면 동률' : -gap + '골이 필요해요') : gap > 0 ? '합계에서 앞서는 중' : '합계 동률',
          c1:c1, c2:c2, big:gap === 0 ? { v:af, u:'골' } : { v:Math.abs(gap), u:gap < 0 ? '골 뒤짐' : '골 앞섬' }, legs:[{ k:'1차전', a:+leg.gf, b:+leg.ga }, { k:'오늘', a:us, b:th }] });
      }
    }

    // ⑦ the line: how far the drop (or the promotion places) is with today's result as it stands, last eight league games
    if (m.league !== false && min >= 55) {
      var T = (d.table || []).filter(function (r) { return r && r.team && r.played != null && r.points != null; }), me = T.find(function (r) { return r.mine === true || cn(r.team) === cn(d.club); });
      var rounds = (T.length - 1) * 2, togo = me ? rounds - num(me.played) - 1 : -1;
      if (me && T.length >= 10 && togo >= 0 && togo <= 8) {
        var pts = num(me.points) + (us > th ? 3 : us === th ? 1 : 0), dn = function (r) { return r.zone === 'down' || r.zone === 'relegation'; }, up = function (r) { return r.zone === 'champion' || r.zone === 'up' || r.zone === 'promotion'; };
        var drop = T.filter(dn)[0], prom = T.filter(up).slice(-1)[0];
        if (drop && !dn(me) && pts - num(drop.points) >= 0 && pts - num(drop.points) <= 8 && num(me.pos) > T.length / 2)
          out.push({ k:'info', key:'line', tag:'강등권과의 거리', top:'', main:'지금 결과대로면', sub:num(drop.pos) + '위 ' + boardText(cn(drop.team), 14), c1:c1, c2:c2, big:{ v:pts - num(drop.points), u:'점 차' }, pair:[{ k:num(drop.pos) + '위', v:num(drop.points) }, { k:'우리', v:pts }] });
        else if (prom && !up(me) && T.some(function (r) { return r.zone === 'up' || r.zone === 'promotion'; }) && num(prom.points) - pts >= 0 && num(prom.points) - pts <= 8 && num(me.pos) <= T.length / 2)
          out.push({ k:'info', key:'line', tag:'승격권과의 거리', top:'', main:'지금 결과대로면', sub:num(prom.pos) + '위 ' + boardText(cn(prom.team), 14), c1:c1, c2:c2, big:{ v:num(prom.points) - pts, u:'점 차' }, pair:[{ k:num(prom.pos) + '위', v:num(prom.points) }, { k:'우리', v:pts }] });
      }
    }

    // ⑧ a derby: how heated it has become (bookings and fouls on both sides), once there is something to show
    var rival = function (L) { return Array.isArray(L) && L.some(function (r) { return cn(r && r.name ? r.name : r) === cn(oppName); }); };
    if (rival(d.rivalsFierce) || rival(d.rivals)) {
      var ya = mine.filter(function (p) { return p.yellow; }).length, yb = opp.filter(function (p) { return p.yellow; }).length, fa = st(true, 'FoulsMade'), fb = st(false, 'FoulsMade');
      if (ya + yb >= 2 && min >= 20) out.push({ k:'duo', key:'derby', tag:'라이벌전', top:'오늘 경고', a:ya + '장', b:yb + '장', la:fa != null ? '파울 ' + fa : '', lb:fb != null ? '파울 ' + fb : '', p:ya + yb > 0 ? Math.round(100 * ya / (ya + yb)) : 50, c1:c1, c2:c2 });
    }

    // ⑨ far ahead: against the season's biggest win · ⑩ far behind: the second half taken alone
    if (half === '2h' && !SIT.ht && min <= 50 && shots.a != null && shots.b != null) SIT.ht = { us:us, th:th, a:shots.a, b:shots.b };   // read at the restart, before a second-half goal
    var bw = d.records && d.records.biggestWin, big = bw && Number.isFinite(+bw.gf) && Number.isFinite(+bw.ga) ? +bw.gf - +bw.ga : 0;
    if (us - th >= 3 && min >= 50) {
      var df = us - th;
      out.push({ k:'info', key:'rout', tag:'큰 점수 차', top:'', main:big >= 2 && df > big ? '시즌 최다 점수 차' : big >= 2 && df === big ? '시즌 최다와 같아요' : big >= 2 && df === big - 1 ? '시즌 최다까지 1골' : '크게 앞서는 중',
        sub:big >= 2 ? '지금까지 최다 ' + big + '골 차' : '', c1:c1, c2:c2, big:{ v:df, u:'골 차' }, pair:big >= 2 ? [{ k:'최다', v:big }, { k:'오늘', v:df }] : undefined });
    }
    if (th - us >= 3 && half === '2h' && min >= 60 && SIT.ht && (us - SIT.ht.us) + (th - SIT.ht.th) + (shots.a - SIT.ht.a) > 0) {
      var ha = Math.max(0, shots.a - SIT.ht.a), hb = Math.max(0, shots.b - SIT.ht.b);
      out.push({ k:'duo', key:'h2only', tag:'후반만 보면', top:'후반 ' + Math.max(1, Math.round(min - 45)) + '분', a:String(us - SIT.ht.us), b:String(th - SIT.ht.th), la:'슈팅 ' + ha, lb:'슈팅 ' + hb, p:ha + hb > 0 ? Math.round(100 * ha / (ha + hb)) : 50, c1:c1, c2:c2 });
    }
    return out;
  }
  function voiceHeld(m, now) {
    var mid = [m.date || '', m.home || '', m.away || ''].join('|'), min = Y.mcMinute ? +Y.mcMinute(m) : NaN;
    if (VOICE.mid !== mid) VOICE = { mid:mid, at:0, hold:{} };
    if (!S.on || !(hasWord('cap') || hasWord('capchat')) || !Number.isFinite(min)) return null;
    try {
      var fd = Y.loadJson && Y.loadJson('yagobi.cofeed', null), ev = fd && fd.ev, at = fd && +fd.at;
      if (ev && fd.id === mid && Number.isSafeInteger(at) && at <= now && now - at < 15000 && at !== VOICE.at) {
        VOICE.at = at; var g = voiceGroupOfLine(ev), man = voiceManLine(ev);
        // board-turn-v1: while the line is up and a little after; one-voice-v2: and until three match minutes have gone by
        var h = { from:now, until:now + 45000, min:min + 3, cap:now + 150000 };
        if (g) VOICE.hold[g] = h;
        if (man) VOICE.hold.man = Object.assign({ text:man }, h);
      }
    } catch (_) {}
    var on = {}; Object.keys(VOICE.hold).forEach(function (g) {
      var h = VOICE.hold[g]; if (!h || now < h.from - 1000) return;
      if (now < h.until || (min < h.min && now < h.cap)) on[g] = g === 'man' ? h.text : 1;
    });
    return Object.keys(on).length ? on : null;
  }
  function voiceCut(cards, m, now) {
    var on = voiceHeld(m, now); if (!on || !Array.isArray(cards)) return cards;
    var keep = cards.filter(function (c) {
      if (!c) return false; var g = voiceGroupOfCard(c);
      // 선수 상태 mixes fitness and bookings: it goes when either subject is the 비서's
      if (c.key === 'tired' && on.card && (c.rows || []).some(function (r) { return /경고/.test(String(r && r.b || '')); })) return false;
      var nm = on.man ? voiceManCard(c) : ''; if (nm && String(on.man).indexOf(nm) >= 0) return false;
      return !(g && on[g]);
    });
    // board-turn-v1 (jacob PC 12-22 "바뀌긴 하는데 전보다 늦는듯": the cut left one card for 35 s): the board keeps turning, so a deck of
    // two or more never drops to one because of this rule
    if (keep.length >= Math.min(2, cards.length)) return keep;
    // one-voice-v2: top up to two in the board's own order (it gave every card back, so a deck of 경기 기록 and one more never stepped aside)
    var need = Math.min(2, cards.length) - keep.length, back = cards.filter(function (c) { return c && keep.indexOf(c) < 0 && need-- > 0; });
    return cards.filter(function (c) { return keep.indexOf(c) >= 0 || back.indexOf(c) >= 0; });
  }
  function voiceNoteOff(item, m, now) { var on = voiceHeld(m, now), g = on && item ? voiceGroupOfCard(item) : ''; return !!(g && on[g]); }
  function boardLead(m, now) {
    if (S.on && (hasWord('cap') || hasWord('capchat'))) return '';   // one-voice-v1: the board no longer jumps to the 비서's subject, it steps aside
    var fd = Y.loadJson && Y.loadJson('yagobi.cofeed', null), ev = fd && fd.ev, at = fd && +fd.at;
    if (!ev || !Number.isSafeInteger(at) || at > now || now - at >= 15000 ||
        fd.id !== [m.date || '', m.home || '', m.away || ''].join('|')) return '';
    var id = String(ev.tipId || ev.id || ''), k = String(ev.k || '');
    var key = /^(save|rest|fresh|tired)/.test(id) || k === 'tired' ? 'tired'
      : k === 'press' ? 'flow'
      : k === 'conceded' || /^(protect|hold|chase|lead60|push85)/.test(id) ? 'rank'
      : k === 'early' || k === 'ontop' ? 'stat' : '';
    return key ? key + '|' + at : '';
  }
  // late-figures-v1 (jacob's first real match: 0–1 with 슈팅 0 · xG 0.00): FM fills shots and xG some seconds after the
  // goal. While a side has more goals than shots, or a goal and no xG, those figures wait. Own goals don't count.
  function boardLate(m) {
    var L = m.ev || [];
    return [true,false].some(function (h) {
      var goals = (+(h ? m.hs : m.as) || 0) - L.filter(function (e) { return e && e.k === 'goal' && e.og && !!e.home === h; }).length;
      var sh = stVal(m, h, 'TotalShots'), xg = stVal(m, h, 'ExpectedGoals');
      return goals > 0 && ((sh != null && sh < goals) || (xg != null && xg <= 0));
    });
  }
  // Possession is right at any time, so it stands in and the board never goes empty.
  function boardHold(c) {
    if (c.k !== 'stat') return c;
    var p = (c.rows || []).find(function (r) { return r.k === '점유율'; });
    return p ? Object.assign({}, c, { main:'점유율', a:p.a, b:p.b, rows:[p] }) : null;
  }
  // half-fresh-v1 (jacob PC 12-23: 1.52 and 9 shots beside 전반 요약's 1.54 and 10): the pages are made once a match minute and stop at the
  // break, so a shot in the last minute never reached the 기대 득점 card. At half time that card takes the match's figures as they stand.
  function boardHalfFresh(deck, m, mh) {
    var st = function (ours, k) { return stVal(m, ours ? mh : !mh, k); }, xu = st(true, 'ExpectedGoals'), xt = st(false, 'ExpectedGoals');
    if (xu == null || xt == null || boardLate(m)) return deck;
    var same = true, cards = deck.cards.map(function (c) {
      if (c.k !== 'stat') return c;
      var rows = [['점유율','TotalPossession','%'],['슈팅','TotalShots',''],['유효 슛','ShotsOnTarget','']].map(function (r) {
        var a = st(true, r[1]), b = st(false, r[1]); if (a == null || b == null) return null;
        a = Math.round(a); b = Math.round(b);
        var o = { a:a + r[2], k:r[0], b:b + r[2] }; if (a + b > 0) o.p = Math.round(100 * a / (a + b));
        return o;
      }).filter(Boolean);
      var n = Object.assign({}, c, { main:'기대 득점', a:xu.toFixed(2), b:xt.toFixed(2), rows:rows });
      if (JSON.stringify(n) === JSON.stringify(c)) return c;
      same = false; return n;
    });
    return same ? deck : Object.assign({}, deck, { cards:cards });
  }
  var BT = {};
  function clubLine(cards,d,m,mh,teams) {
    if (!Y.mods.clubgoal || !d || !m || !m.live || m.done || !cards || boardLate(m) || ntSpoilHolding(d) || m.hs==null || m.as==null) return;
    var id=Y.careerKey(d,'cg')+matchKey(m);
    if (PN.cgMid===id) return;
    var cg=Y.mods.clubgoal.close(d,m,mh?m.hs:m.as);
    if (cg) {
      PN.cgMid=id;
      cards.unshift({k:'stake',key:'clubgoal',tag:'구단 기록',top:'',main:cg.target+'호 골까지 '+cg.left+'골 남았어요',sub:'',c1:teams.c1,c2:teams.c2,rows:[]});
    }
  }
  function boardDeck(d,m,sh,mid) {
    var pages = sh && sh.pages;
    if (!pages || ntSpoilHolding(d)) return null;
    var tm = sh.tm || {}, mh = m.mineHome ?? (cn(m.home) === cn(d.club));
    var teams = {min:Y.mcMinute ? Y.mcMinute(m) : NaN, us:tm.us || (mh ? m.home : m.away), th:tm.th || (mh ? m.away : m.home),
      c1:boardColour(tm.cu || (mh ? m.hcol : m.acol)), c2:boardColour(tm.ct || (mh ? m.acol : m.hcol))};
    BT = teams;
    // fm-flow-v1: the goals where they fell, for the drawn flow card inside FM: [minute, ours, scorer]; own goals bring no face
    teams.goals = (m.ev || []).filter(function (e) { return e && e.k === 'goal' && Number.isFinite(+e.t); }).slice(-7).map(function (e) {
      var ours = !!e.home === !!mh, g = [+e.t, ours ? 1 : 0]; if (ours && !e.og && e.who) g.push(boardText(e.who,60)); return g; });
    var cards = [], late = boardLate(m);
    for (var i = 0; i < pages.length && cards.length < 12; i++) {
      try {
        var card = boardCard(d,pages[i],teams);
        if (card && late) card = boardHold(card);
        if (card && !pnWinProb(card.top+card.main+card.sub)) cards.push(card);
      } catch (_) { /* an incomplete row must not suppress the other turns */ }
    }
    try { var tired = cards.length && cards.length < 12 && boardTired(m, mh, teams); if (tired) cards.push(tired); } catch (_) { }
    return cards.length ? { id:'board', kind:'board', mid:mid, cards:cards, tm:{ lu:boardText(tm.lu,160), lt:boardText(tm.lt,160) } } : null;
  }

  // board-fm-v1 (jacob 12-22 17:25 KST picked '전부'): the in-FM board gets the cards only the web board had, a short turn
  // by match time (the core cards plus one or two that take turns, five at most) and three merges: one flow card,
  // one 선수 상태 card from 60′ (lowest condition + a booked man + the freshest on the bench), rank with the other ground.
  // New cards from figures this page already holds: 결정력 (goals against expected goals), 교체 효과 (a substitute's
  // first 10–25 minutes), 다음 경기 (from 80′ when two or more ahead). The FM panel draws 'stat' and 'stake', so every
  // card is handed over in one of those two shapes; the web board keeps reading PN.deck and is not touched here.
  var FMD = { src:null, min:-1, deck:null };
  function fmForm(f) { return String(f || '').replace(/W/g,'승').replace(/D/g,'무').replace(/L/g,'패'); }
  // '61%' of condition becomes a bar: red up to 65, orange up to 75, green above.
  function fmCond(r) {
    var n = /^(\d+)%$/.exec(String(r.b || ''));
    return n ? Object.assign({}, r, { p:+n[1], c1:+n[1] <= 65 ? '#ff5d6c' : +n[1] <= 75 ? '#ffa23c' : '#3ddc84' }) : r;
  }
  // board-plus-fm-v1: the picture of a card in the few words the in-FM drawing reads (BoardPic in ReportPanel.InFmBoardPics.cs)
  function fmPic(c) {
    var q = c.pic || {}, big = c.big ? { big:String(c.big.v), bu:String(c.big.u || '') } : {}, two = function (L) { return (L || []).map(function (r) { return { k:r.k, a:+r.a, b:+r.b }; }); };
    var man = function (r) { return { n:r.n, w:r.w, no:r.no, v:String(r.v), u:r.u || '', p:r.p }; }, p = null;
    var solo = function (r) { return Object.assign(man(r), { x:r.x, g:r.goal, h:r.hot, o:r.o }); };
    if (q.t === 'solo') p = { t:'solo', L:[solo(q)].concat(q.two ? [solo(q.two)] : []) };
    else if (q.t === 'trio') p = { t:'trio', L:q.L.map(function (r) { return Object.assign(man(r), { me:r.on, o:q.o }); }) };
    else if (q.t === 'cells') p = { t:'cells', five:q.five, L:q.L };
    else if (q.t === 'figs') p = { t:'figs', foe:q.foe, L:q.L.map(function (r) { return Object.assign({}, r, { hi:r.hi ? 1 : 0 }); }), x:q.x, tail:q.tail };
    else if (q.t === 'sides' || q.t === 'ways') p = { t:q.t, L:q.L };
    else if (q.t === 'fouls') p = { t:'fouls', a:q.a, b:q.b };
    else if (q.t === 'late') p = { t:'late', v:q.v, u:q.u, h:q.h, s:q.s, sc:q.sc.map(String) };
    else if (q.t === 'crew' || q.t === 'tally') p = { t:q.t, L:q.L.map(man) };
    else if (q.t === 'man') p = { t:'man', L:[man(q)] };
    else if (q.t === 'ace') p = { t:'ace', L:[{ n:c.la, w:q.wa, no:q.na || undefined }, { n:c.lb, w:q.wb, no:q.nb || undefined }], tw:two(q.rows) };
    else if (q.t === 'mo') p = { t:'mo', v:q.v, at:q.at, k:q.k };
    else if (q.t === 'pitch') p = { t:'pitch', a:q.a, b:q.b };
    else if (q.t === 'avg') p = { t:'avg', L:q.L.map(function (r) { return { k:r.k, v:String(r.v), is:+r.v, m:+r.m }; }) };
    else if (q.t === 'same') p = { t:'same', now:q.now, L:q.L };
    else if (q.t === 'boot') p = { t:'boot', L:q.L };
    else if (q.t === 'cost') p = { t:'cost', a:q.a, b:q.b, ta:q.ta, tb:q.tb };
    else if (c.tw) p = { t:'tw', tw:two(c.tw) };
    return p ? Object.assign(p, big) : undefined;
  }
  function fmCard(d, c, teams) {
    if (c.k === 'duo') {
      var rows = [{ a:boardText([c.la, fmForm(c.fa)].filter(Boolean).join(' · '),26), k:'줄', b:boardText([c.lb, fmForm(c.fb)].filter(Boolean).join(' · '),26) }];
      if (c.p != null) rows.push({ a:'', k:'비율', b:'', p:c.p });
      return { k:'stat', key:c.key, tag:c.tag, top:teams.us + ' / ' + teams.th, main:c.tag, a:c.a, b:c.b, c1:c.c1, c2:c.c2, rows:rows, pic:fmPic(c) };
    }
    // half-fm-v1: the half-time card travels as pairs, home side first, so FM draws the same two-sided bars as the web board
    if (c.key === 'half1' && Array.isArray(c.sc)) {
      var pairs = (c.stats || []).map(function (s) {
        var p = /^([\d.]+)–([\d.]+)$/.exec(s.v), q = /^(\d{1,3})%$/.exec(s.v), our = q && +q[1];
        return p ? { a:p[1], k:s.k, b:p[2] } : q ? { a:String(c.mh ? our : 100 - our), k:s.k, b:String(c.mh ? 100 - our : our) } : null;
      }).filter(Boolean).slice(0,3);
      return { k:'stake', key:c.key, tag:c.tag, top:'', main:c.main, sub:'', c1:c.c1, c2:c.c2, rows:pairs, sc:c.sc, away:c.mh ? undefined : true };
    }
    // boot-fm-v1: the scorers' race inside FM: the leader, the man just ahead of ours, and ours (the web card lists six)
    if (c.key === 'boot' && Array.isArray(c.boot)) {
      var at = c.boot.findIndex(function (r) { return r.me; }), pick = at < 3 ? [0,1,2] : [0,at - 1,at], who = c.boot[Math.max(0,at)];
      return { k:'stake', key:'boot', tag:c.tag + (c.added ? ' · 오늘 골 포함' : c.pre ? ' · 경기 전 순위' : ''), top:'', main:c.main, sub:at < 0 ? '리그 득점 선두' : who.rk > 1 ? who.rk + '위 · ' + c.sub : c.boot.filter(function (r) { return +r.v === +who.v; }).length > 1 ? '공동 1위' : c.sub, c1:c.c1, c2:c.c2, rows:c.rows,
        pic:fmPic({ pic:{ t:'boot', L:pick.map(function (i) { var r = c.boot[i]; return r && { n:boardText(ln(r.n),16), w:r.w || r.n, id:r.id, rk:+r.rk, v:+r.v, td:c.added && r.add ? r.today : 0, me:r.me ? 1 : 0 }; }).filter(Boolean) } }) };
    }
    var list = (c.rows || c.fmr || (c.stats || []).map(function (s) { return { a:'', k:s.k, b:s.v, on:s.hi || undefined }; })
      .concat((c.cond || []).map(function (s) { return fmCond({ a:'', k:s.k, b:s.b }); }))).slice(0,3);
    var id = c.face && /(\d+)$/.exec(c.face), img = c.face ? pnFaceSpec(d, '', id ? id[1] : null, c.main) : '';
    return { k:'stake', key:c.key, tag:c.tag, top:c.top || '', main:c.main, sub:c.sub || '', c1:c.c1, c2:c.c2,
      rows:list.length ? list : undefined, pic:fmPic(c), tiles:!c.rows && !c.fmr && c.stats && c.stats.length || c.big && !(c.pic && c.pic.t) ? true : undefined, img:img && img !== 'none' ? boardText(img,96) : undefined, major:c.urgent || undefined };
  }
  function boardNewCards(m, d, mh, min, teams) {
    var out = [], num = v => Number.isFinite(+v) ? +v : 0;
    var us = num(mh ? m.hs : m.as), th = num(mh ? m.as : m.hs);
    var ux = stVal(m, mh, 'ExpectedGoals'), tx = stVal(m, !mh, 'ExpectedGoals');
    var sign = function (v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1); };
    if (min >= 46 && ux != null && tx != null && Math.max(Math.abs(us - ux), Math.abs(th - tx)) >= 0.7)
      out.push({ k:'duo', key:'fin', tag:'결정력', a:sign(us - ux), b:sign(th - tx), c1:teams.c1, c2:teams.c2,
        la:us + '골 / 기대 ' + ux.toFixed(2), lb:th + '골 / 기대 ' + tx.toFixed(2) });
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) {
      return p && p.name && p.on != null && Number.isFinite(+p.on) && min - p.on >= 10 && min - p.on <= 25 && Number.isFinite(+p.rating) && +p.rating > 0;
    }).sort(function (a, b) { return b.rating - a.rating; });
    if (men[0]) out.push({ k:'star', key:'subfx', tag:'교체 효과', top:'', main:boardText(ln(men[0].name),40), sub:'들어온 지 ' + Math.floor(min - men[0].on) + '분',
      c1:teams.c1, c2:teams.c2, face:faceOf(d, men[0]),
      stats:[{ v:(+men[0].rating).toFixed(1), k:'평점', hi:true }, { v:String(num(men[0].shots)), k:'슈팅' }, { v:String(num(men[0].keyPasses)), k:'키패스' }] });
    // 상대 전적 and 세트피스 only when FM really hands the figures over during a match.
    if (min <= 28 && Array.isArray(d.next)) {
      var foe = cn(mh ? m.away : m.home), fx = d.next.find(function (n) { return n && cn(n.opp) === foe && Array.isArray(n.meetings); });
      var met = fx ? fx.meetings.filter(function (x) { return x && x.res; }).sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); }) : [];
      if (met.length) {
        var won = met.filter(function (x) { return x.res === 'W'; }).length, lost = met.filter(function (x) { return x.res === 'L'; }).length, last = met[0], draw = met.length - won - lost;
        out.push({ k:'duo', key:'h2h', tag:'상대 전적', a:won + '승', b:lost + '승', c1:teams.c1, c2:teams.c2,
          la:last.gf != null && last.ga != null ? '지난 대결 ' + last.gf + '–' + last.ga : '', lb:draw ? draw + '무' : '' });
      }
    }
    var cu = stVal(m, mh, 'Corners'), ct = stVal(m, !mh, 'Corners'), ou = stVal(m, mh, 'Offsides'), ot = stVal(m, !mh, 'Offsides');
    var kx = stVal(m, mh, 'CrossAttempts'), ky = stVal(m, !mh, 'CrossAttempts');
    if (min >= 30 && cu != null && ct != null && cu + ct >= 3 && (Math.abs(cu - ct) >= 2 || (kx != null && ky != null && Math.abs(kx - ky) >= 6))) out.push({ k:'duo', key:'setp', tag:'코너킥', a:String(cu), b:String(ct), c1:teams.c1, c2:teams.c2,
      la:ou ? '오프사이드 ' + ou : '', lb:ot ? '오프사이드 ' + ot : '', p:Math.round(100 * cu / (cu + ct)), web:'세트피스',
      rows:[{ k:'코너킥', a:cu, b:ct }].concat(ou != null && ot != null && ou + ot ? [{ k:'오프사이드', a:ou, b:ot }] : [], kx != null && ky != null && kx + ky ? [{ k:'크로스', a:kx, b:ky }] : []) });
    if (min >= 80 && us - th >= 2 && Array.isArray(d.next)) {
      var nx = d.next.find(function (n) { return n && n.opp && n.date && String(n.date) > String(m.date || ''); });
      var days = nx ? Math.round((Date.parse(nx.date) - Date.parse(m.date)) / 864e5) : NaN;
      var cup = cupOf(d, m); if (nx && days >= 1 && days <= 30 && (!cup || nx.comp === (cup.comp || m.comp))) out.push({ k:'star', key:'next', tag:'다음 경기', top:'', main:days + '일 뒤 ' + boardText(nx.opp,20) + (nx.home === false ? ' 원정' : nx.home === true ? ' 홈' : ''),
        sub:boardText(nx.comp || '',30), c1:teams.c1, c2:teams.c2 });
    }
    return out;
  }
  // board-deep-v1 (jacob 12-22 17:40 KST '정보시안들 다 좋다 · 다 하고 더 만들어바', more-info/NEW-INFO.md ㉓~㊱): each card
  // speaks only when its figure exists and says something. The season part (filed matches, results) is worked out once a match.
  // ㊲ 상대 모양 waits: what FM's numbers in stats.hub.faced mean is not confirmed yet.
  var DEEP = { id:'', s:null };
  function boardSeason(d, m, mh) {
    var id = matchKey(m); if (DEEP.id === id && DEEP.s) return DEEP.s;
    var s = { first:null, clean:null, best:null, venue:null, games:null }, today = String(m.date || '').slice(0,10);
    var R = (d.recent || []).filter(function (r) { return r && r.res && r.date && String(r.date).slice(0,10) < today && !/친선|friendly/i.test(String(r.comp || '')); })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var filed = {};
    try {
      var F = [[0,0,0],[0,0,0]];
      (Y.mcThisSeason ? Y.mcThisSeason(d) : []).forEach(function (r) {
        var h = r.mineHome != null ? !!r.mineHome : cn(r.home) === cn(d.club), us = +(h ? r.hs : r.as), th = +(h ? r.as : r.hs);
        var G = (r.ev || []).filter(function (e) { return e && e.k === 'goal' && Number.isFinite(+e.t); }).sort(function (a, b) { return a.t - b.t; });
        if (String(r.date).slice(0,10) >= today || G.length !== us + th) return;   // a goal without its minute: not counted
        filed[String(r.date).slice(0,10)] = G.filter(function (e) { return !!e.home !== h; }).map(function (e) { return Math.min(90, Math.max(1, +e.t)); });
        if (G.length) F[!!G[0].home === h ? 0 : 1][us > th ? 0 : us === th ? 1 : 2]++;
      });
      s.first = F;
    } catch (_) { }
    // minutes without conceding, newest match backwards; a conceded goal whose minute is unknown ends the count as unknown
    var run = 0, n = 0, best = 0, sure = true, open = true;
    R.forEach(function (r) {
      var ga = +r.ga, L = filed[String(r.date).slice(0,10)];
      if (ga === 0) { run += 90; if (open) n++; return; }
      if (!L || L.length !== ga) { if (open) { open = false; s.clean = null; } sure = false; run = 0; return; }
      run += 90 - L[L.length - 1];
      if (open) { open = false; s.clean = { min:run, n:n }; }
      best = Math.max(best, run); run = L[0];
      for (var i = 1; i < L.length; i++) best = Math.max(best, L[i] - L[i - 1]);
    });
    if (sure && R.length) s.best = Math.max(best, run);
    var V = [[0,0,0],[0,0,0]], streak = 0, going = true;
    R.forEach(function (r) {
      if (r.home == null) return;
      V[!!r.home === mh ? 0 : 1][r.res === 'W' ? 0 : r.res === 'D' ? 1 : 2]++;
      if (!!r.home === mh && going) { if (r.res === 'L') going = false; else streak++; }
    });
    s.venue = { here:V[0], there:V[1], streak:streak };
    // whole-season claims (이 구장 성적, 최장 무실점) only when no league match is missing from the list
    var whole = !(d.status && +d.status.played > R.filter(function (r) { return r.league; }).length);
    if (!whole) { s.best = null; s.venue = null; }
    // 13 more (jacob 12-22 17:45 KST '다 넣고 확인 필요한것들은 나중에 테스트하면서확인해'), the parts that need the filed matches
    try {
      var log = (Y.mcThisSeason ? Y.mcThisSeason(d) : []).filter(function (r) { return String(r.date).slice(0,10) < today; }).slice().reverse().map(function (r) {
        var h = r.mineHome != null ? !!r.mineHome : cn(r.home) === cn(d.club), men = ((h ? r.hMen : r.aMen) || []).filter(function (p) { return p && p.name; });
        var goals = (r.ev || []).filter(function (e) { return e && e.k === 'goal'; });
        return { full:goals.length === +r.hs + +r.as, by:goals.filter(function (e) { return !!e.home === h && !e.og && e.who; }).map(function (e) { return cn(e.who); }),
          xi:men.filter(function (p) { return p.on == null; }).map(function (p) { return cn(p.name); }), played:men.filter(function (p) { return p.on == null || +p.rating > 0; }).map(function (p) { return cn(p.name); }) };
      });
      // board-plus-v1: what a match of ours usually looks like, the goals of men who came on, and the earlier meetings
      var A = {}, B = {}, U = (Y.mcThisSeason ? Y.mcThisSeason(d) : []).filter(function (r) { return r && String(r.date).slice(0,10) < today; }), side = function (r) { return r.mineHome != null ? !!r.mineHome : cn(r.home) === cn(d.club); };
      U.forEach(function (r) {
        var h = side(r), q = (h ? r.hStats : r.aStats) || {};
        ['TotalShots','ShotsOnTarget','Corners'].forEach(function (k) { if (q[k] != null && Number.isFinite(+q[k])) (A[k] = A[k] || []).push(+q[k]); });
        ((h ? r.hMen : r.aMen) || []).forEach(function (p) { if (p && p.name && p.on != null && +p.goals > 0) B[cn(p.name)] = (B[cn(p.name)] || 0) + +p.goals; });
      });
      s.usual = {}; Object.keys(A).forEach(function (k) { if (A[k].length >= 5) s.usual[k] = A[k].reduce(function (x, y) { return x + y; }, 0) / A[k].length; });
      var BL = Object.keys(B).map(function (k) { return [k, B[k]]; }).sort(function (x, y) { return y[1] - x[1]; });
      s.bench = { n:BL.reduce(function (n, x) { return n + x[1]; }, 0), L:BL.slice(0,3) };
      s.met = function (foe) {
        var r = U.filter(function (r) { return cn(side(r) ? r.away : r.home) === foe && (r.league !== false || !!(m.comp && r.comp)) && (!m.comp || !r.comp || cn(r.comp) === cn(m.comp)); }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0]; if (!r) return null;
        var h = side(r), g = (r.ev || []).filter(function (e) { return e && e.k === 'goal' && Number.isFinite(+e.t); }).map(function (e) { return [+e.t, !!e.home === h ? 1 : 0]; }), u = +(h ? r.hs : r.as), t = +(h ? r.as : r.hs);
        return g.length === u + t && g.filter(function (x) { return x[1]; }).length === u ? { us:u, th:t, g:g } : null;
      };
      s.lastXi = log[0] && log[0].xi.length === 11 ? log[0].xi : null;
      s.dry = function (name) {   // matches played since the last goal; null when one of them is not fully known
        for (var i = 0, n = 0; i < log.length; i++) {
          if (log[i].played.indexOf(name) < 0) { if (!log[i].played.length) return null; continue; }
          if (log[i].by.indexOf(name) >= 0) return n;
          if (!log[i].full) return null;
          n++;
        }
        return null;
      };
    } catch (_) { }
    try {
      var past = Y.coHist && Y.coHist.lastYear && window.YG_COH && Y.coHist.lastYear(d, window.YG_COH().recordMatches(d) || []);
      if (past && past.same && past.before && past.now && past.before.points != null && past.now.points != null) s.year = past;
    } catch (_) { }
    var played = 0, now = false;
    (d.seasonLines || []).forEach(function (l) { played += +l.played || 0; if (l.season === d.season && l.club === d.club) now = true; });
    if (!now) played += +(d.status && d.status.played) || 0;
    s.games = m.league === false ? null : played;
    DEEP.id = id; DEEP.s = s; return s;
  }
  function boardDeepCards(m, d, mh, min, teams) {
    var out = [], num = v => Number.isFinite(+v) ? +v : 0, sum = function (a) { return a.reduce(function (x, y) { return x + num(y); }, 0); };
    var us = num(mh ? m.hs : m.as), th = num(mh ? m.as : m.hs), S = boardSeason(d, m, mh), hub = d.stats && d.stats.hub;
    var st = function (ours, k) { return stVal(m, ours ? mh : !mh, k); };
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name; });
    var face = function (p) { return faceOf(d, p); };
    var star = function (key, tag, main, sub, stats, p, pic) { out.push(Object.assign({ k:'star', key:key, tag:tag, top:'', main:boardText(main,60), sub:boardText(sub,60), c1:teams.c1, c2:teams.c2, stats:stats, face:p && face(p) }, pic)); };
    var duo = function (key, tag, a, b, la, lb, p) { out.push({ k:'duo', key:key, tag:tag, a:a, b:b, la:la || '', lb:lb || '', p:p, c1:teams.c1, c2:teams.c2 }); };
    var wdl = function (a) { return a[0] + '승 ' + a[1] + '무 ' + a[2] + '패'; };
    var tiles = function (a) { return [{ v:String(a[0]), k:'승', hi:true }, { v:String(a[1]), k:'무' }, { v:String(a[2]), k:'패' }]; };

    // ㉓ the quarter of an hour that just began, when it is one of our two busiest for goals scored or let in
    var slot = [16,31,46,61,76].findIndex(function (t) { return min >= t && min < t + 4; }) + 1;
    if (slot > 0 && hub) {
      var name = ['','16~30','31~45','46~60','61~75','76~90'][slot], pick = null;
      [['a','잘 먹는 때','실점'],['f','잘 넣는 때','득점']].forEach(function (v) {
        var t = hub[v[0]] && hub[v[0]].t; if (pick || !t || t.length !== 7) return;
        var all = sum(t), here = num(t[slot]), other = hub[v[0] === 'a' ? 'f' : 'a'], away = other && other.t && other.t.length === 7 ? num(other.t[slot]) : 0;
        if (away > here || (v[0] === 'a' && away === here)) return;
        if (all >= 15 && here >= 3 && t.slice(0,6).filter(function (x) { return num(x) > here; }).length <= 1) pick = { say:v[1], w:v[2], here:here, all:all };
      });
      if (pick) star('zone', '이 시간대', name + '′ ' + pick.say, '최근 ' + pick.w + ' ' + pick.all + '골 중 ' + pick.here + '골',
        [['f','득점'],['a','실점']].filter(function (v) { return hub[v[0]] && hub[v[0]].t && hub[v[0]].t.length === 7; }).map(function (v) { return { v:String(num(hub[v[0]].t[slot])), k:v[1], hi:v[1] === pick.w }; }), null, hub.f && hub.a && hub.f.t && hub.a.t && hub.f.t.length === 7 && hub.a.t.length === 7 ? { zones:{ v:hub.f.t.slice(0,6), b:hub.a.t.slice(0,6), on:slot } } : null);
    }
    // ㉔ right after the first goal: how such matches ended this season (filed matches only)
    if (us + th === 1 && S.first) {
      var g1 = (m.ev || []).find(function (e) { return e && e.k === 'goal' && Number.isFinite(+e.t); }), mine = us === 1, A = S.first[mine ? 0 : 1], B = S.first[mine ? 1 : 0];
      if (g1 && min - g1.t <= 8 && sum(A) >= 3) star('first', mine ? '선제골 뒤' : '먼저 먹은 뒤', (mine ? '먼저 넣은 ' : '먼저 먹은 ') + sum(A) + '경기 ' + A[0] + '승',
        sum(B) ? (mine ? '먼저 먹은 ' : '먼저 넣은 ') + sum(B) + '경기 ' + wdl(B) : '', tiles(A));
    }
    // ㉕ minutes without conceding, today included
    if (th === 0 && S.clean && min >= 10) {
      var clock = S.clean.min + Math.min(90, min);
      if (S.clean.n >= 2 || (S.best && clock >= S.best - 10 && clock >= 180)) star('clean', '무실점', '실점 없이 ' + clock + '분째', S.best ? (clock > S.best ? '이번 시즌 최장 기록' : '시즌 최장 ' + S.best + '분') : '',
        [{ v:String(clock), k:'분', hi:true }].concat(S.best && clock <= S.best ? [{ v:String(S.best - clock), k:'최장까지' }] : []));
    }
    // ㉖ the man making the chances
    if (min >= 30) {
      var kp = men.filter(function (p) { return num(p.keyPasses) >= 3; }).sort(function (a, b) { return num(b.keyPasses) - num(a.keyPasses); })[0];
      if (kp) star('maker', '찬스 메이커', ln(kp.name), '', [{ v:String(num(kp.keyPasses)), k:'키패스', hi:true }].concat(num(kp.xa) > 0 ? [{ v:num(kp.xa).toFixed(2), k:'기대 도움' }] : [],
        num(kp.passes) >= 10 && num(kp.passesOk) <= num(kp.passes) ? [{ v:Math.round(100 * num(kp.passesOk) / num(kp.passes)) + '%', k:'패스' }] : []), kp,
        { pic:picSolo(d, kp, num(kp.keyPasses), '키패스', [num(kp.xa) > 0 && { v:num(kp.xa).toFixed(2), k:'기대 도움' }, num(kp.passes) >= 10 && num(kp.passesOk) <= num(kp.passes) && { v:Math.round(100 * num(kp.passesOk) / num(kp.passes)) + '%', k:'패스' }]) });
    }
    // ㉗ woodwork and blocked shots
    var wood = st(true,'ShotHitWoodwork'), ux = st(true,'ExpectedGoals'), blk = st(false,'ShotsBlockedDefending'), sot = st(true,'ShotsOnTarget');
    if (wood != null && (wood >= 2 || (wood >= 1 && min >= 60 && ux != null && ux - us >= 1))) star('luck', '운이 없어요', '골대만 ' + wood + '번', ux != null ? '기대 득점 ' + ux.toFixed(2) + ' · ' + us + '골' : '',
      [{ v:String(wood), k:'골대', hi:true }].concat(blk != null ? [{ v:String(blk), k:'막힘' }] : [], sot != null ? [{ v:String(sot), k:'유효' }] : []), null, { scene:'post' });
    // ㉘ where the ball is
    var fu = st(true,'FinalThirdPasses'), ft = st(false,'FinalThirdPasses'), pu = st(true,'ProgressivePasses'), pt = st(false,'ProgressivePasses');
    if (min >= 25 && fu != null && ft != null && fu + ft >= 20) {
      var tilt = Math.round(100 * fu / (fu + ft));
      if (tilt >= 65 || tilt <= 35) duo('tilt', '상대 진영 패스', tilt + '%', (100 - tilt) + '%', pu ? '전진 패스 ' + pu : '', pt ? '전진 패스 ' + pt : '', tilt);
    }
    // ㉙ how this side scores · ㊳ how goals are let in (board-set-v1: the three commonest ways, each with its own share of the goals)
    var ways = function (key, tag, L, goals) {
      L = (L || []).filter(function (x) { return x && x.k && num(x.v) > 0; }); var n = sum(L.map(function (x) { return x.v; })), T = L.slice().sort(function (a, b) { return b.v - a.v; }).slice(0,3); if (n < 15 || T.length < 3) return;
      var row = T.map(function (x) { return { k:boardText(x.k,8), p:Math.round(100 * x.v / n) }; });
      star(key, tag, row[0].k + ' ' + row[0].p + '%', '최근 ' + goals + ' ' + n + '골 기준', row.map(function (r, i) { return { v:r.p + '%', k:r.k, hi:!i }; }), null, { pic:{ t:'ways', L:row } });
    };
    if (min <= 28 && hub && hub.f) ways('formula', '우리가 넣는 법', hub.f.ah, '득점');
    if (min <= 28 && hub && hub.a) ways('leak', '우리가 내주는 법', hub.a.ah, '실점');
    // ㉚ a round number of league matches in charge
    if (min <= 10 && S.games != null && S.games > 0 && (S.games + 1) % 50 === 0) star('career', '통산 기록', '감독 통산 리그 경기', '', undefined, null, { big:{ v:S.games + 1, u:'번째' }, pic:{ t:'' } });
    // ㉛ this ground
    if (min <= 28 && S.venue && sum(S.venue.here) >= 4) {
      var h = S.venue.here, o = S.venue.there, ppg = function (a) { return sum(a) ? (3 * a[0] + a[1]) / sum(a) : 0; }, word = mh ? '홈' : '원정';
      if (S.venue.streak >= 4 || (sum(o) >= 4 && Math.abs(ppg(h) - ppg(o)) >= 0.7)) star('venue', word + ' 성적', S.venue.streak >= 4 ? word + ' ' + S.venue.streak + '경기 무패' : word + ' ' + wdl(h),
        sum(o) ? (mh ? '원정 ' : '홈 ') + wdl(o) : '', tiles(h));
    }
    // ㉜ crosses
    var cu = st(true,'CrossAttempts'), co = st(true,'CrossesCompleted'), tu = st(false,'CrossAttempts'), to = st(false,'CrossesCompleted');
    if (min >= 40 && cu != null && co != null && cu >= 10 && co <= cu && (co / cu <= .2 || co / cu >= .4)) star('cross', '크로스 성공', '크로스 ' + cu + '개 중 ' + co + '개', co / cu <= .2 ? '잘 안 맞고 있어요' : '잘 통하고 있어요',
      [{ v:Math.round(100 * co / cu) + '%', k:'우리', hi:true }].concat(tu > 0 && to != null && to <= tu ? [{ v:Math.round(100 * to / tu) + '%', k:'상대' }] : []), null,
      { pic:{ t:'sides', L:[[cu, co], tu > 0 && to != null && to <= tu ? [tu, to] : null].filter(Boolean).map(function (r) { return { p:Math.round(100 * r[1] / r[0]), a:Math.round(100 * r[1] / r[0]) + '%', b:r[0] + '개 중 ' + r[1] + '개' }; }) } });
    // ㉝ shooting only from far
    var far = st(true,'LongShots'), sh = st(true,'TotalShots'), far2 = st(false,'LongShots'), sh2 = st(false,'TotalShots'), spot = function (all, out) { return { p:Math.round(100 * (all - out) / all), a:'박스 안 ' + (all - out), b:'박스 밖 ' + out, whole:1 }; };
    if (min >= 35 && far != null && sh != null && sh >= 5 && far <= sh && far * 2 > sh) star('far', '슈팅 위치', '슈팅 ' + sh + '개 중 ' + far + '개가 밖', '박스 안까지 못 들어가고 있어요', [{ v:String(far), k:'박스 밖', hi:true }, { v:String(sh - far), k:'박스 안' }], null,
      { pic:{ t:'sides', L:[spot(sh, far)].concat(sh2 > 0 && far2 != null && far2 <= sh2 ? [spot(sh2, far2)] : []) } });
    // ㉞ distance covered (metres or kilometres, whichever FM hands over)
    var km = function (v) { v = v == null ? null : v > 1000 ? v / 1000 : v; return v >= 20 && v <= 200 ? v : null; }, du = km(st(true,'DistanceRan')), dt = km(st(false,'DistanceRan'));
    if (((min >= 46 && min <= 50) || min >= 75) && du && dt && Math.abs(du - dt) >= 3) duo('run', '뛴 거리 km', du.toFixed(1), dt.toFixed(1), '', '', Math.round(100 * du / (du + dt)));
    // ㉟ who loses it most
    if (min >= 50) {
      var tot = sum(men.map(function (p) { return p.lost; })), lo = men.slice().sort(function (a, b) { return num(b.lost) - num(a.lost); })[0];
      if (lo && num(lo.lost) >= 8 && num(lo.lost) * 4 >= tot) star('lost', '공 잃음', ln(lo.name) + ' ' + num(lo.lost) + '번', '팀 전체 ' + tot + '번 중', [{ v:Math.round(100 * num(lo.lost) / tot) + '%', k:'팀에서', hi:true }], lo);
    }
    // ㊱ fouls and bookings
    var ou = st(true,'FoulsMade'), ot = st(false,'FoulsMade'), yu = st(true,'YellowCards'), yt = st(false,'YellowCards');
    if (min >= 30 && ou != null && ot != null && Math.max(ou, ot) >= 8) { duo('rough', '파울', String(ou), String(ot), yu ? '경고 ' + yu : '', yt ? '경고 ' + yt : ''); if (yu != null && yt != null) out[out.length - 1].pic = { t:'fouls', a:num(yu), b:num(yt) }; }
    // ── second batch ㊳~㊿ ──
    var band = function (v, from, to) { return sum(v.slice(from, to)); }, top = function (L) { L = (L || []).filter(function (x) { return x && x.k && num(x.v) > 0; }); var n = sum(L.map(function (x) { return x.v; })), b = L.slice().sort(function (p, q) { return q.v - p.v; })[0]; return b && n >= 15 ? { k:String(b.k), v:num(b.v), n:n, p:Math.round(100 * b.v / n) } : null; };
    // ㊴ first-half side or second-half side
    if (min >= 46 && min <= 50 && hub && hub.f && hub.a && hub.f.t && hub.a.t && hub.f.t.length === 7 && hub.a.t.length === 7) {
      var f1 = band(hub.f.t,0,3), f2 = band(hub.f.t,3,7), a1 = band(hub.a.t,0,3), a2 = band(hub.a.t,3,7), swing = (f2 - a2) - (f1 - a1);
      if (f1 + f2 + a1 + a2 >= 40 && Math.abs(swing) >= 6) star('halves', '전반과 후반', swing > 0 ? '후반에 더 강한 팀' : '후반에 약해지는 팀', '최근 득점–실점', [{ v:f1 + '–' + a1, k:'전반' }, { v:f2 + '–' + a2, k:'후반', hi:true }], null, { zones:{ v:hub.f.t.slice(0,6), b:hub.a.t.slice(0,6), on:[3,4,5] } });
    }
    // ㊵ the table by expected goals against the real one
    if (min >= 11 && min <= 25) {
      var xr = ((d.stats && d.stats.xg) || []).find(function (r) { return r && (r.mine === true || cn(r.team) === cn(d.club) || cn(r.team) === cn(mh ? m.home : m.away)); });
      if (xr && num(xr.pos) > 0 && num(xr.xpos) > 0 && Math.abs(xr.pos - xr.xpos) >= 3) star('xrank', '실력 순위', '내용은 ' + num(xr.xpos) + '위, 순위는 ' + num(xr.pos) + '위', xr.xpos < xr.pos ? '내용보다 순위가 낮아요' : '내용보다 순위가 높아요', [], null, { scale:{ n:Math.max(num(xr.pos), num(xr.xpos), (d.table || []).length), a:num(xr.xpos), b:num(xr.pos), ka:'내용', kb:'순위' } });
      // ㊶ the way here
      var way = ((d.chart && d.chart.rounds) || []).filter(function (r) { return r && num(r.round) >= 3 && num(r.pos) > 0; }).sort(function (a, b) { return a.round - b.round; });
      if (way.length >= 8) {
        var now = num(way[way.length - 1].pos), low = Math.max.apply(null, way.map(function (r) { return num(r.pos); })), high = Math.min.apply(null, way.map(function (r) { return num(r.pos); }));
        var rise = low - now >= now - high;
        if (Math.max(low - now, now - high) >= 5) star('way', '순위 여정', (rise ? low : high) + '위에서 ' + now + '위까지', '', [{ v:high + '위', k:'최고' }, { v:low + '위', k:'최저' }, { v:now + '위', k:'지금', hi:true }], null, { path:way.map(function (r) { return num(r.pos); }) });
      }
      // ㊽ this point last season
      if (S.year) {
        var gain = S.year.now.points - S.year.before.points;
        if (Math.abs(gain) >= 3) star('year', '작년 이맘때', '작년보다 승점 ' + (gain > 0 ? '+' : '−') + Math.abs(gain), '리그 ' + S.year.n + '경기 기준', [{ v:String(S.year.before.points), k:'작년' }, { v:String(S.year.now.points), k:'올해', hi:true }], null, { pair:[{ k:'작년', v:S.year.before.points }, { k:'올해', v:S.year.now.points }] });
      }
    }
    // ㊷ points still needed. Counts the best every other side can still reach, so it never promises too early.
    if (min >= 60 && m.league !== false && us >= th) {
      var T = (d.table || []).filter(function (r) { return r && r.team && r.played != null && r.points != null; }), me = T.find(function (r) { return r.mine === true || cn(r.team) === cn(d.club); });
      var rounds = (T.length - 1) * 2, left = me ? rounds - num(me.played) - 1 : -1;
      if (me && T.length >= 10 && left >= 0 && left <= 8 && T.every(function (r) { return num(r.played) <= rounds; })) {
        var mine2 = num(me.points) + (us > th ? 3 : 1), reach = T.filter(function (r) { return r !== me; }).map(function (r) { return num(r.points) + 3 * (rounds - num(r.played)); }).sort(function (a, b) { return b - a; });
        var ups = T.filter(function (r) { return r.zone === 'champion' || r.zone === 'up' || r.zone === 'promotion'; }).length, downs = T.filter(function (r) { return r.zone === 'down' || r.zone === 'relegation'; }).length;
        var goal = [[1,'우승']].concat(T.some(function (r) { return r.zone === 'up' || r.zone === 'promotion'; }) && ups > 1 ? [[ups,'승격']] : [], downs ? [[T.length - downs,'잔류']] : [])
          .map(function (g) { return { w:g[1], need:reach[g[0] - 1] + 1 - mine2 }; }).find(function (g) { return g.need <= Math.min(9, 3 * left); });
        if (goal && goal.need + (us > th ? 3 : 1) > 0 && (goal.need > 0 || goal.w !== '잔류' || num(me.pos) > T.length / 2)) star('clinch', '남은 승점', goal.need > 0 ? goal.w + ' 확정까지 승점 ' + goal.need : '이대로면 ' + goal.w + ' 확정', us > th ? '지금 이기는 승점까지 더해서' : '지금 비기는 승점까지 더해서',
          [{ v:String(mine2), k:'승점', hi:true }, { v:String(left), k:'남은 경기' }], null, { ring:{ p:Math.round(100 * mine2 / Math.max(1, mine2 + Math.max(0, goal.need))), t:String(mine2) } });
      }
    }
    var squad = d.squad || [], inSquad = function (n) { n = cn(n); return squad.find(function (p) { return p && cn(p.name) === n; }); };
    // ㊸ the man it is not working for, and who could come on in his line
    if (min >= 55 && men.filter(function (p) { return p.on != null; }).length < 5) {
      var poor = men.filter(function (p) { return num(p.rating) > 0 && num(p.rating) <= 6.2 && p.off == null && !p.red && !p.gone; }).sort(function (a, b) { return a.rating - b.rating; })[0], role = poor && inSquad(poor.name);
      var spare = role && role.line != null ? ((mh ? m.hBench : m.aBench) || []).filter(function (p) { return p && p.name && !men.some(function (q) { return cn(q.name) === cn(p.name); }); })
        .map(function (p) { return inSquad(p.name); }).filter(function (p) { return p && p.line === role.line && !p.injured; }).sort(function (a, b) { return num(b.rating) - num(a.rating); })[0] : null;
      if (poor) star('slump', '안 풀리는 선수', ln(poor.name) + ' 평점 ' + num(poor.rating).toFixed(1), spare ? '벤치 ' + ln(spare.name) + (num(spare.rating) > 0 ? ' 시즌 ' + num(spare.rating).toFixed(2) : '') : '', [{ v:num(poor.rating).toFixed(1), k:'평점', hi:true }, { v:String(num(poor.lost)), k:'공 잃음' }], poor,
        { pic:picSolo(d, poor, num(poor.rating).toFixed(1), '오늘 평점', spare ? [] : [{ v:String(num(poor.lost)), k:'공 잃음' }], { hot:1, two:spare ? Object.assign(picMan(d, spare), { n:'벤치 ' + boardText(ln(spare.name),13), v:num(spare.rating) > 0 ? num(spare.rating).toFixed(2) : String(num(spare.goals)), u:num(spare.rating) > 0 ? '시즌' : '시즌 골' }) : undefined }) });
    }
    var goalsNow = (m.ev || []).filter(function (e) { return e && e.k === 'goal' && Number.isFinite(+e.t); }).sort(function (a, b) { return a.t - b.t; }), latest = goalsNow[goalsNow.length - 1];
    // ㊹ right after his goal: his share of the side's goals this season
    if (latest && !!latest.home === !!mh && !latest.og && latest.who && min - latest.t >= 0 && min - latest.t <= 4) {
      var man = inSquad(latest.who), team = sum(squad.map(function (p) { return p && p.goals; })), hand = man ? num(man.goals) + num(man.assists) : 0;
      if (man && team >= 15 && hand * 4 >= team && hand <= team) star('share', '득점 관여', '팀 골의 ' + Math.round(100 * hand / team) + '%에 ' + ln(man.name), '오늘 골은 빼고', [{ v:String(num(man.goals)), k:'골', hi:true }, { v:String(num(man.assists)), k:'도움' }], man);
    }
    // ㊺ a scorer who has gone quiet
    if (min >= 20 && min <= 34 && S.dry) {
      var quiet = men.filter(function (p) { return p.on == null && !(num(p.goals) > 0); }).map(function (p) { return inSquad(p.name); }).filter(function (p) { return p && num(p.goals) >= 3 && /ST|CF|FC|FW|AM|LW|RW|^W/.test(String(p.pos || '').toUpperCase()); })
        .map(function (p) { return { p:p, n:S.dry(cn(p.name)) }; }).filter(function (x) { return x.n >= 4; }).sort(function (a, b) { return b.n - a.n; })[0];
      if (quiet) star('dry', '골 가뭄', ln(quiet.p.name) + ' ' + quiet.n + '경기째 무득점', '', [{ v:String(num(quiet.p.goals)), k:'시즌 골' }, { v:String(quiet.n), k:'경기째', hi:true }], quiet.p,
        { pic:picSolo(d, quiet.p, quiet.n, '경기째 무득점', [{ v:String(num(quiet.p.goals)), k:'시즌 골' }]) });
    }
    // ㊻ who scores for us: the three with the most goals this season (board-set-v1: men instead of a share of the goals)
    if (min >= 35) {
      var scorers = squad.filter(function (p) { return p && p.name && num(p.goals) >= 2; }).sort(function (a, b) { return num(b.goals) - num(a.goals); }).slice(0,3);
      if (scorers.length === 3) star('source', '우리 골잡이 셋', ln(scorers[0].name) + ' ' + num(scorers[0].goals) + '골', '이번 시즌', scorers.map(function (p, i) { return { v:num(p.goals) + '골', k:boardText(ln(p.name),16), hi:!i }; }), null,
        { pic:{ t:'trio', L:scorers.map(function (p, i) { return Object.assign(picMan(d, p), { v:String(num(p.goals)), u:'골', on:i ? undefined : 1 }); }) } });
    }
    // one goal short of the season's 10th, 15th or 20th (d.squad may count today's goal late: a man who has scored today is left out)
    if (min >= 11 && min <= 60) {
      var close = men.filter(function (p) { return p.off == null && !p.red && !p.gone && !num(p.goals); }).map(function (p) { return inSquad(p.name); }).filter(function (p) { return p && [9,14,19].indexOf(num(p.goals)) >= 0; }).sort(function (a, b) { return num(b.goals) - num(a.goals); })[0];
      if (close) star('near', '한 골 남은 선수', ln(close.name) + ' 시즌 ' + num(close.goals) + '골', (num(close.goals) + 1) + '호 골까지 1골', [{ v:String(num(close.goals)), k:'시즌 골', hi:true }], close, { pic:picSolo(d, close, num(close.goals), '시즌 골', [], { goal:num(close.goals) + 1 }) });
    }
    // ㊼ today's eleven against the last one
    if (min <= 28 && S.lastXi && us === 0 && th === 0) {
      var xi = men.filter(function (p) { return p.on == null; }).map(function (p) { return cn(p.name); }), fresh = xi.filter(function (n) { return S.lastXi.indexOf(n) < 0; });
      if (xi.length === 11) star('xi', '오늘 선발', fresh.length ? '지난 경기에서 ' + fresh.length + '명 바뀜' : '지난 경기와 같은 11명', fresh.length ? boardText(fresh.slice(0,3).map(ln).join(', ') + (fresh.length > 3 ? ' 외' : ''),40) : '', [], null, { pips:{ n:11, on:11 - fresh.length } });
    }
    // ㊾ tackles won
    var au = st(true,'TackleAttempts'), wu = st(true,'TackleCompleted'), at2 = st(false,'TackleAttempts'), wt = st(false,'TackleCompleted');
    if (min >= 35 && au >= 6 && at2 >= 6 && wu != null && wt != null && wu <= au && wt <= at2 && Math.abs(wu / au - wt / at2) >= .2)
      duo('tackle', '태클 성공', String(wu), String(wt), Math.round(100 * wu / au) + '% 성공', Math.round(100 * wt / at2) + '% 성공', wu + wt ? Math.round(100 * wu / (wu + wt)) : undefined);
    // ㊿ FM's own body-language words, right after a goal or at the restart
    if ((latest && min - latest.t >= 0 && min - latest.t <= 4) || (min >= 46 && min <= 50)) {
      var low2 = /nervous|complacen|lack|distract|unmotiv|angry|frustrat|annoy|anxious|subdued|disappoint|긴장|안일|산만|의욕\s*없|화가|짜증|불안|실망|위축|자신감\s*부족/i, up2 = /focus|motivat|fired|confiden|determin|happy|delight|집중|의욕|자신|결의|만족|기뻐/i;
      var play = men.filter(function (p) { return p.body && p.off == null && !p.red; }), bad = play.filter(function (p) { return low2.test(p.body); }), good = play.filter(function (p) { return !low2.test(p.body) && up2.test(p.body); });
      if (play.length >= 8 && Math.max(bad.length, good.length) >= 3) star('mood', '선수 분위기', bad.length >= good.length ? '흔들리는 선수 ' + bad.length + '명' : '자신감 있는 선수 ' + good.length + '명', boardText((bad.length >= good.length ? bad : good).slice(0,3).map(function (p) { return ln(p.name); }).join(', '),40),
        [{ v:String(good.length), k:'좋음', hi:good.length > bad.length }, { v:String(bad.length), k:'흔들림', hi:bad.length >= good.length }]);
      if (out.length && out[out.length - 1].key === 'mood') out[out.length - 1].faces = (bad.length >= good.length ? bad : good).slice(0,3).map(face).filter(Boolean);   // polish-v3: the players' photos, not a letter
    }
    return out;
  }
  // board-plus-v1 (jacob 12-23 13:01 KST picked '24가지 다 넣기'): twelve more cards. Each one speaks only when its own figures are known and say
  // something; `pic` is what the web board draws (mod-chatboard picOf), `fmr` the same figures as plain rows for the board inside FM.
  var MIND = ['verydefensive','defensive','cautious','balanced','positive','attacking','veryattacking'], MINDK = ['극단적 수비형','수비형','신중형','일반형','지배형','공격형','극단적 공격형'];
  function boardPoint(m, t) {   // shots of both sides up to minute t, from the minute series of this match
    var L = Y.state && Y.state.mcS && Y.state.mcS.live, P = L && Array.isArray(L.pts) && (!Y.ov3 || !Y.ov3.mcId || L.id === Y.ov3.mcId(m)) ? L.pts : [], at = null;
    if (!P.length || +P[0].t > t + 1) return null;
    for (var i = 0; i < P.length && +P[i].t <= t; i++) at = P[i];
    at = at || P[0]; return { h:+at.hh || 0, a:+at.ah || 0, hx:+at.hx || 0, ax:+at.ax || 0 };
  }
  function boardShape(v) { var g = /[3-5](?:-[1-6]){1,4}(?!\d)/.exec(String(v || '').replace(/\s*[-–]\s*/g, '-')); return g && g[0].split('-').reduce(function (n, x) { return n + +x; }, 0) === 10 ? g[0] : ''; }
  function boardRo(v) { return v + (/[36]$/.test(v) ? '으로' : '로'); }
  function boardPlusCards(m, d, mh, min, teams) {
    var out = [], num = v => Number.isFinite(+v) ? +v : 0, us = num(mh ? m.hs : m.as), th = num(mh ? m.as : m.hs);
    var st = function (ours, k) { return stVal(m, ours ? mh : !mh, k); }, S = boardSeason(d, m, mh), face = function (p) { return faceOf(d, p); };
    var who = function (p) { return boardText(p.name,60); }, no = function (p) { var q = num(p.no) ? null : squadMan(d, p.name); return num(p.no) || num(q && q.number) || undefined; };   // full name and shirt: the in-FM card finds the photo by them
    var on = function (L) { return (L || []).filter(function (p) { return p && p.name && !p.gone && p.off == null && !p.red; }); }, mine = on(mh ? m.hMen : m.aMen), opp = on(mh ? m.aMen : m.hMen);
    var nm = function (p) { return boardText(ln(p.name),16); }, add = function (key, tag, main, sub, pic, fmr, more) { out.push(Object.assign({ k:'info', key:key, tag:tag, top:'', main:boardText(main,60), sub:boardText(sub,60), c1:teams.c1, c2:teams.c2, pic:pic, fmr:fmr }, more)); };
    var tryIt = function (f) { try { f(); } catch (_) { } };
    // three men and one figure each
    var crew = function (key, tag, val, unit, least, show) {
      var L = mine.map(function (p) { return { p:p, v:val(p) }; }).filter(function (x) { return x.v >= least; }).sort(function (a, b) { return b.v - a.v; }).slice(0,3); if (L.length < 3) return;
      add(key, tag, nm(L[0].p) + ' ' + show(L[0].v) + unit, '', { t:'crew', L:L.map(function (x) { return { n:nm(x.p), w:who(x.p), no:no(x.p), f:face(x.p), v:show(x.v), u:unit, p:Math.round(100 * x.v / L[0].v) }; }) }, L.map(function (x) { return { a:'', k:nm(x.p), b:show(x.v) + unit }; }));
    };
    // ① the best rated man of each side
    if (min >= 25) tryIt(function () {
      var keeper = function (p) { var q = squadMan(d, p.name) || {}; return num(p.saves) > 0 || /GK/i.test([p.pos, p.position, q.pos, q.position, q.group].join(' ')) || !(num(p.shots) + num(p.keyPasses) + num(p.dribbles)); };   // a duel of attackers: no man whose three figures are all 0
      var best = function (L) { return L.filter(function (p) { return num(p.rating) > 0 && !keeper(p); }).sort(function (a, b) { return b.rating - a.rating; })[0]; }, a = best(mine), b = best(opp); if (!a || !b) return;
      var R = [['슈팅','shots'],['키패스','keyPasses'],['드리블','dribbles']].map(function (r) { return { k:r[0], a:num(a[r[1]]), b:num(b[r[1]]) }; }).filter(function (r) { return r.a + r.b; }); if (R.length < 2) return;
      out.push({ k:'duo', key:'ace', tag:'에이스 대결', a:(+a.rating).toFixed(1), b:(+b.rating).toFixed(1), la:nm(a), lb:nm(b), c1:teams.c1, c2:teams.c2, pic:{ t:'ace', fa:face(a), wa:who(a), na:num(no(a)), fb:picMan(d, b, true).f, wb:picMan(d, b, true).w, nb:num(b.no), rows:R } });
    });
    // ② balls in the air, when one side wins them
    if (min >= 30) tryIt(function () {
      var sum = function (k) { return mine.reduce(function (n, p) { return n + num(p[k]); }, 0); }, all = sum('aerial'), won = sum('aerialOk'), p = Math.round(100 * won / all); if (all < 10 || won > all || (p < 60 && p > 40)) return;
      var man = mine.filter(function (q) { return num(q.aerial) >= 3 && num(q.aerialOk) <= num(q.aerial); }).sort(function (x, y) { return num(y.aerialOk) - num(x.aerialOk); })[0];
      add('air', '공중볼', p >= 60 ? '공중볼을 따내요' : '공중볼에서 밀려요', all + '번 중 ' + won + '번', man && num(man.aerialOk) ? { t:'man', n:nm(man), w:who(man), no:no(man), f:face(man), v:num(man.aerialOk), u:'/' + num(man.aerial) } : { t:'' }, [{ a:'', k:'따낸 비율', b:p + '%', on:true }].concat(man && num(man.aerialOk) ? [{ a:'', k:nm(man), b:num(man.aerialOk) + '/' + num(man.aerial) }] : []), { big:{ v:p, u:'%' } });
    });
    // ③ the same stretch before and after the last goal
    tryIt(function () {
      var G = (m.ev || []).filter(function (e) { return e && e.k === 'goal' && Number.isFinite(+e.t); }).sort(function (a, b) { return a.t - b.t; }), g = G[G.length - 1], gap = g ? min - g.t : 0; if (!g || G.length !== us + th || gap < 10 || gap > 20) return;
      var w = Math.floor(Math.min(15, gap, +g.t)), p0 = w >= 10 && boardPoint(m, g.t - w), p1 = p0 && boardPoint(m, g.t), p2 = p1 && boardPoint(m, min); if (!p2 || (G.length > 1 && G[G.length - 2].t > g.t - w)) return;
      var a = mh ? 'h' : 'a', b = mh ? 'a' : 'h', bu = p1[a] - p0[a], bt = p1[b] - p0[b], au = p2[a] - p1[a], at = p2[b] - p1[b], ours = !!g.home === !!mh; if (Math.min(bu, bt, au, at) < 0) return;
      var say = at - au >= 2 ? (ours ? '골 넣고 밀려요' : '먹은 뒤 더 밀려요') : au - at >= 2 ? (ours ? '골 넣고 더 몰아쳐요' : '먹은 뒤 살아났어요') : ''; if (!say) return;
      add('after', ours ? '골 넣은 뒤' : '골 먹은 뒤', say, '슈팅으로 봤어요', undefined, [{ a:String(bu), k:'골 전 ' + w + '분', b:String(bt) }, { a:String(au), k:'골 뒤 ' + w + '분', b:String(at), on:true }], { tw:[{ k:'골 전 ' + w + '분', a:bu, b:bt }, { k:'골 뒤 ' + w + '분', a:au, b:at }] });
    });
    // ④ what our own change of tactics did · ⑤ the other side changed its shape
    var live = Y.state && Y.state.mcS && Y.state.mcS.live, T = (Array.isArray(m.tacTl) ? m.tacTl : live && Array.isArray(live.tacTl) && Y.ov3 && Y.ov3.mcId && live.id === Y.ov3.mcId(m) ? live.tacTl : []).filter(function (c) { return c && num(c.min) > 0 && c.min <= min; });
    tryIt(function () {
      var ours = T.filter(function (c) { return /^(men|shape|slot|ti)$/.test(c.kind); }), at = ours.length ? +ours[ours.length - 1].min : 0, gap = min - at; if (!at || gap < 8 || gap > 20) return;
      var near = ours.filter(function (c) { return at - c.min <= 2; }), men = near.filter(function (c) { return c.kind === 'men'; }).pop(), sh = near.filter(function (c) { return c.kind === 'shape' && boardShape(c.to) && !/^공 없을/.test(c.to); }).pop(), what = near.some(function (c) { return c.kind === 'slot'; }) ? '전술 교체' : '팀 지침 변경';
      var lv = function (v) { v = String(v || ''); var i = MIND.indexOf(v.replace(/\s/g, '').toLowerCase()); return i < 0 ? MINDK.indexOf(v.trim()) : i; };
      if (men && lv(men.from) >= 0 && lv(men.to) >= 0 && lv(men.from) !== lv(men.to)) what = lv(men.to) > lv(men.from) ? '더 공격적으로' : '더 수비적으로'; else if (sh) what = boardRo(boardShape(sh.to));
      var p1 = boardPoint(m, at), p2 = p1 && boardPoint(m, min); if (!p2) return;
      var a = mh ? 'h' : 'a', b = mh ? 'a' : 'h', u = p2[a] - p1[a], t = p2[b] - p1[b]; if (u < 0 || t < 0 || u + t < 2) return;
      var from = Math.max(0, at - 24), V = [], mk = 0; for (var x = from; x < min; x += 3) { var q0 = boardPoint(m, x), q1 = boardPoint(m, Math.min(min, x + 3)); if (!q0 || !q1) { V = []; mk = 0; continue; } if (x < at) mk++; V.push(+(q1[a] - q0[a] - q1[b] + q0[b] + 3 * (q1[a + 'x'] - q0[a + 'x'] - q1[b + 'x'] + q0[b + 'x'])).toFixed(2)); }
      add('tac', '전술 바꾼 뒤', u - t >= 2 ? '효과가 있어요' : t - u >= 2 ? '아직 안 통해요' : '아직 비슷해요', at + '′ ' + what + ' · 슈팅 ' + u + ' 대 ' + t, V.length >= 5 && mk ? { t:'mo', v:V, at:mk, k:at + '′' } : { t:'' }, [{ a:String(u), k:'바꾼 뒤 슈팅', b:String(t), on:true }], V.length >= 5 && mk ? undefined : { tw:[{ k:'슈팅', a:u, b:t }] });
    });
    tryIt(function () {
      var c = T.filter(function (x) { return x.kind === 'opshape'; }).pop(), tip = Y.state && Y.state.oppSh, a = c && boardShape(c.from), b = c && boardShape(c.to), at = c && +c.min;
      if ((!a || !b || min - at > 3) && tip && tip.tip && (!Y.ov3 || !Y.ov3.mcId || tip.id === Y.ov3.mcId(m))) { a = boardShape(tip.tip.from); b = boardShape(tip.tip.to); at = +tip.tipMin; }
      if (a && b && a !== b && min - at >= 0 && min - at <= 3) add('oshape', '상대 전술', '상대가 ' + boardRo(b), a + '에서 바꿨어요', { t:'pitch', a:a, b:b, opp:1 }, [{ a:'', k:'전', b:a }, { a:'', k:'지금', b:b, on:true }]);
    });
    // ⑥ who wins the ball back, when they have more of it · ⑦ who has run the most
    if (min >= 35 && ((num(st(true,'TotalPossession')) > 0 && num(st(true,'TotalPossession')) < 50) || num(st(false,'TotalShots')) - num(st(true,'TotalShots')) >= 3)) tryIt(function () { crew('ballwin', '공을 되찾은 선수', function (p) { return num(p.x && p.x.PossessionWon); }, '번', 3, String); });
    if ((min >= 46 && min <= 52) || min >= 75) tryIt(function () { crew('legs', '많이 뛴 선수', function (p) { var k = num(p.km); return k <= 20 ? k : 0; }, 'km', 3, function (v) { return v.toFixed(1); }); });
    // ⑧ far from what this side usually does (today's match is not in the average)
    if (min >= 70 && S.usual) tryIt(function () {
      var R = [['슈팅','TotalShots'],['유효','ShotsOnTarget'],['코너킥','Corners']].map(function (r) { return { k:r[0], v:st(true, r[1]), m:S.usual[r[1]] }; }).filter(function (r) { return r.v != null && r.m != null; }), s = R[0]; if (!s || s.k !== '슈팅' || R.length < 2) return;
      var df = Math.round(s.v - s.m); if (!(df >= 4 || (df <= -4 && min >= 80))) return;
      add('usual', '평소와 비교', df > 0 ? '슈팅이 많아요' : '슈팅이 적어요', '한 경기 평균 ' + Math.round(s.m) + '개', { t:'avg', L:R }, R.map(function (r) { return { a:'', k:r.k + ' (평균 ' + Math.round(r.m) + ')', b:String(r.v) }; }), { big:{ v:(df > 0 ? '+' : '−') + Math.abs(df), u:'' } });
    });
    // ⑨ the first meeting of this season at this very minute
    if (S.met && ((min >= 28 && min <= 34) || (min >= 58 && min <= 65))) tryIt(function () {
      var P = S.met(cn(mh ? m.away : m.home)); if (!P) return;
      var then = P.g.filter(function (g) { return g[0] <= min; }), a = then.filter(function (g) { return g[1]; }).length, b = then.length - a, now = us - th, was = a - b;
      var today = (m.ev || []).filter(function (e) { return e && e.k === 'goal' && Number.isFinite(+e.t); }).map(function (e) { return [+e.t, !!e.home === !!mh ? 1 : 0]; }); if (today.length !== us + th) return;
      add('same', '지난 맞대결 이맘때', now > was ? (now > 0 ? '이번엔 앞서요' : '지난번보다 나아요') : now < was ? '지난번만 못해요' : '지난번이랑 같아요', '그날 결과 ' + P.us + '-' + P.th + (P.us > P.th ? ' 승리' : P.us < P.th ? ' 패배' : ' 무승부'), { t:'same', now:min, L:[{ k:'지난번', sc:a + '-' + b, g:then }, { k:'오늘', sc:us + '-' + th, g:today }] }, [{ a:'', k:'지난번 ' + min + '분', b:a + '-' + b }, { a:'', k:'오늘', b:us + '-' + th, on:true }]);
    });
    // ⑩ goals from the bench this season, while the changes are being made
    if (min >= 55 && min <= 70 && S.bench && S.bench.n >= 3) add('bench', '벤치에서 나온 골', '교체 선수가 넣었어요', '이번 시즌, 오늘 빼고', { t:'tally', L:S.bench.L.map(function (x) { var p = squadMan(d, x[0]); return { n:boardText(ln(x[0]),16), w:boardText(x[0],60), no:p && +p.number || undefined, v:x[1], f:p ? face(p) : undefined }; }) }, S.bench.L.map(function (x) { return { a:'', k:boardText(ln(x[0]),16), b:x[1] + '골' }; }), { big:{ v:S.bench.n, u:'골' } });
    // ⑪ what the two elevens are worth
    if (min <= 28 && Y.money) tryIt(function () {
      var a = num(mh ? m.hXIVal : m.aXIVal), b = num(mh ? m.aXIVal : m.hXIVal), r = Math.max(a, b) / Math.min(a, b); if (!(a > 0 && b > 0) || r < 1.5) return;
      var ta = boardText(Y.money(a, d),10), tb = boardText(Y.money(b, d),10), x = Math.round(r) >= 2 ? '약 ' + Math.round(r) + '배' : '더';
      add('cost', '선발 11명 몸값', a > b ? '우리가 ' + x + ' 비싸요' : x + ' 비싼 상대', '선발 11명을 더한 값', { t:'cost', a:Math.max(3, Math.round(100 * a / Math.max(a, b))), b:Math.max(3, Math.round(100 * b / Math.max(a, b))), ta:ta, tb:tb }, [{ a:'', k:'우리', b:ta, on:true }, { a:'', k:'상대', b:tb }]);
    });
    // one-story-v2: what follows from the 비서 and the broadcast graphics, and what this season's own matches say (mod-relay.js)
    if (!Y.relay && !S.relayAsk && Y.loadMod) { S.relayAsk = 1; try { Y.loadMod('relay'); } catch (_) { } }
    if (Y.relay) tryIt(function () { Y.relay.cards(d, m, mh, min, us, th, { man:function (p, theirs) { return picMan(d, p, theirs); } }).forEach(function (c) { add(c.key, c.tag, c.main, c.sub, c.pic, c.fmr, c.more); }); });
    if (out.some(function (c) { return c.key === 'tac'; })) out = out.filter(function (c) { return c.key !== 'advice'; });   // the same ten minutes, told by the change itself
    return out;
  }
  // a club in a small cell: the first word of a club of our league, unless another one there starts with the same word;
  // then the second word gives its first letter (셰필드 유, 셰필드 웬), but for the two everybody calls by a short name
  function boardClub(T, n) {
    n = boardText(cn(n),24); var W = n.split(' '), w = W[0]; if (n.length <= 5 || w.length < 2 || !T.some(function (r) { return cn(r.team) === n; })) return n;
    if (!T.some(function (r) { var x = cn(r.team); return x !== n && x.split(' ')[0] === w; })) return w;
    return /^맨체스터 유/.test(n) ? '맨유' : /^맨체스터 시/.test(n) ? '맨시티' : n.length > 7 && W[1] ? w + ' ' + W[1].charAt(0) : n;
  }
  // board-far-v1 (jacob 12-25 '둘 다 만들기'): nine cards that look away from the ball: the opponent's transfers, form and league ranks, a man facing his old club,
  // whom the sides around us meet, our next three, the transfer deadline, who is coming back and whose contract runs out. Read from what this page already holds;
  // league lists know only our own league, so in a cup against another league those cards stay out.
  function boardFarCards(m, d, mh, min, teams) {
    var out = [], num = v => Number.isFinite(+v) ? +v : 0, day = String(m.date || d.gameDate || '').slice(0,10), t0 = Date.parse(day), T = (d.table || []).filter(function (r) { return r && r.team; });
    var foe = mh ? m.away : m.home, is = function (a, b) { return !!a && cn(a) === cn(b); }, row = function (n) { return T.find(function (r) { return is(r.team, n); }); }, me = findRow(T, '__mine__') || row(d.club), it = row(foe);
    var tn = function (n) { return boardClub(T, n); };
    var place = function (n) { var r = row(n); return r && num(r.pos) > 0 && T.some(function (x) { return num(x.played) >= 3; }) ? num(r.pos) + '위' : ''; };
    var away = function (iso) { return Math.round((Date.parse(String(iso).slice(0,10)) - t0) / 864e5); };
    // '£42.7M' as the figure and its small unit (money-text-v1: a bare 10808305 is written short first)
    var fee1 = function (s, raw) { return Y.moneyText ? Y.moneyText(d, s, raw) : s; };
    var cash = function (s, raw) { var g = /^(.*\d)\s*([^\d.,]*)$/.exec(boardText(fee1(s, raw),14).replace(/\d{3,}\.\d+/, function (n) { return String(Math.round(+n)); })); return g ? { v:g[1], u:g[2] } : null; };
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && !p.gone && p.off == null && !p.red; }), ht = !!(Y.mcHalf && Y.mcHalf(m) === 'ht');
    var add = function (key, tag, main, sub, pic, fmr) { out.push({ k:'info', key:key, tag:boardText(tag,40), top:'', main:boardText(main,60), sub:boardText(sub,60), c1:teams.c1, c2:teams.c2, pic:pic, fmr:fmr }); };
    var cells = function (key, tag, main, L, more) { add(key, tag, main, '', Object.assign({ t:'cells', L:L }, more), L.slice(0,3).map(function (c) { return { a:'', k:c.a || c.v, b:c.a ? [c.v, c.h].filter(Boolean).join(' ') : c.h || '', on:c.on ? true : undefined }; })); };
    var tryIt = function (f) { try { f(); } catch (_) { } };
    if (!t0 || !foe) return out;
    // ① what the opponent spent and earned in the transfer window
    if (min >= 11 && min <= 45 && !ht) tryIt(function () {
      var r = ((d.stats && d.stats.transfers) || []).find(function (x) { return x && is(x.team, foe); }), a = r && cash(r.spent, r.spentRaw), b = r && cash(r.received, r.receivedRaw); if (!a || !b || !(num(r.spentRaw) + num(r.receivedRaw) > 0)) return;
      var f1 = num(r.topSigningRaw) > 0 && r.topSigning && cash(r.topSigningFee, r.topSigningRaw), big = f1 ? { v:boardText(ln(r.topSigning),16), k:'최고 영입 ' + f1.v + f1.u } : undefined;
      add('fdeal', '상대 이적시장', '쓴 돈 ' + a.v + a.u + ', 번 돈 ' + b.v + b.u, big ? big.v + ', ' + big.k : '', { t:'figs', foe:1, L:[{ k:'쓴 돈', v:a.v, u:a.u, hi:1 }, { k:'번 돈', v:b.v, u:b.u }], tail:big }, [{ a:'', k:'쓴 돈', b:a.v + a.u, on:true }, { a:'', k:'번 돈', b:b.v + b.u }].concat(big ? [{ a:'', k:big.v, b:big.k }] : []));
    });
    // ② one of ours against the club he came from
    if (min <= 20) tryIt(function () {
      var x = ((d.market && d.market.arrivals) || []).filter(function (a) { return a && a.player && !a.loan && is(a.club, foe) && String(a.date || '') <= day; }).map(function (a) { return { a:a, p:men.find(function (p) { return is(p.name, a.player); }) }; }).filter(function (x) { return x.p; }).sort(function (a, b) { return num(b.a.amount) - num(a.a.amount); })[0]; if (!x) return;
      var q = squadMan(d, x.p.name) || {}, fee = !x.a.free && num(x.a.amount) > 0 && cash(x.a.fee, x.a.amount), g = num(q.goals), n = num(q.apps), from = tn(foe) + '에서 ';
      if (!fee && !n) return;
      add('fexc', '친정팀 상대', ln(x.p.name), fee ? from + fee.v + fee.u : from + '왔어요', picSolo(d, x.p, fee ? fee.v + fee.u : n, fee ? from + '영입' : '경기, ' + from + '온 선수', [fee && n ? { v:String(n), k:'경기' } : null, g ? { v:String(g), k:'골' } : null, !g && num(q.assists) ? { v:String(num(q.assists)), k:'도움' } : null].filter(Boolean)),
        [fee ? { a:'', k:'이적료', b:fee.v + fee.u, on:true } : null, n ? { a:'', k:'경기', b:String(n) } : null, g ? { a:'', k:'골', b:String(g) } : null].filter(Boolean));
    });
    // ③ the opponent's last five in the league, whom and how
    if (min >= 11 && min <= 45 && !ht) tryIt(function () {
      var L = (d.formFx || []).filter(function (x) { return x && x.d && !x.lv && x.hs != null && x.as != null && String(x.d).slice(0,10) < day && (is(x.h, foe) || is(x.a, foe)); }).sort(function (a, b) { return String(a.d).localeCompare(String(b.d)); }).slice(-5); if (L.length < 3) return;
      var C = L.map(function (x) { var h = is(x.h, foe), a = num(h ? x.hs : x.as), b = num(h ? x.as : x.hs); return { v:a + '-' + b, a:tn(h ? x.a : x.h), c:a > b ? 'w' : a < b ? 'l' : 'd' }; }), w = C.filter(function (c) { return c.c === 'w'; }).length, l = C.filter(function (c) { return c.c === 'l'; }).length;
      add('flast', tn(foe) + '의 최근 리그 ' + (C.length === 5 ? '다섯' : C.length === 4 ? '네' : '세') + ' 경기', w + '승 ' + (C.length - w - l) + '무 ' + l + '패', '', { t:'cells', five:1, L:C }, C.slice(-3).map(function (c) { return { a:'', k:c.a, b:c.v }; }));
    });
    // ④ what the opponent is best and worst at in the league: goals for and against come from the table, possession from the league's own list
    if (min >= 11 && min <= 45 && !ht && it && num(it.played) >= 5) tryIt(function () {
      var n = T.length, R = [], rank = function (k, sign) { if (!T.every(function (r) { return r[k] != null; })) return 0; return 1 + T.filter(function (r) { return sign * (num(r[k]) - num(it[k])) > 0; }).length; };
      var gf = rank('gf', 1), ga = rank('ga', -1), po = ((d.stats && d.stats.teams) || []).find(function (b) { return b && /점유|possession/i.test(String(b.title || '')); }), pr = po && (po.rows || []).find(function (r) { return r && is(r.team, foe); });
      if (gf) R.push({ k:'득점', n:gf }); if (ga) R.push({ k:'수비', n:ga }); if (R.length < 2 || n < 8) return;
      var up = R.concat(pr && num(pr.pos) > 0 ? [{ k:'점유율', n:num(pr.pos) }] : []).sort(function (a, b) { return a.n - b.n; })[0], low = R.filter(function (r) { return r.k !== up.k; }).sort(function (a, b) { return b.n - a.n; })[0];
      if (up.n > n * .35 || low.n < n * .6) return;
      cells('frank', tn(foe) + '의 리그 순위', up.k + ' ' + up.n + '위, ' + low.k + ' ' + low.n + '위', [{ a:'잘하는 것', v:up.k, h:up.n + '위', on:1 }, { a:'못하는 것', v:low.k, h:low.n + '위' }]);
    });
    // ⑤ whom the sides just above and below us meet in this round
    if (min >= 20 && min < 80 && !ht && m.league !== false && me && it && num(me.played) >= 3) tryIt(function () {
      var by = T.slice().sort(function (a, b) { return num(a.pos) - num(b.pos); }), at = by.indexOf(me), who = at < 1 ? [0,1,2] : at === by.length - 1 ? [at - 2, at - 1, at] : [at - 1, at, at + 1];
      var C = who.map(function (i) { return by[i]; }).filter(Boolean).map(function (r) {
        if (r === me) return { a:num(r.pos) + '위 우리', v:tn(foe), h:place(foe), on:1 };
        var g = (d.roundFx || []).filter(function (x) { return x && x.d && (is(x.h, r.team) || is(x.a, r.team)) && Math.abs(away(x.d)) <= 3; }).sort(function (a, b) { return Math.abs(away(a.d)) - Math.abs(away(b.d)); })[0], o = is(r.team, foe) ? null : g && (is(g.h, r.team) ? g.a : g.h);
        return is(r.team, foe) ? { a:num(r.pos) + '위 ' + tn(r.team), v:'우리', h:place(me.team) } : o ? { a:num(r.pos) + '위 ' + tn(r.team), v:tn(o), h:place(o) } : null;
      }).filter(Boolean);
      if (C.length >= 2 && C.some(function (c) { return !c.on && c.v !== '우리'; })) cells('fround', '순위 경쟁 팀의 이번 상대', C.map(function (c) { return c.a + ' ' + c.v; }).join(', '), C);
    });
    // ⑥ our next three matches; at the break only (today-first-v1: another day's match is no news while the ball is in play)
    if (ht) tryIt(function () {
      var L = (d.next || []).filter(function (f) { return f && f.date && f.opp && away(f.date) > 0 && away(f.date) <= 45; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).slice(0,3); if (L.length < 2) return;
      cells('fnext', '앞으로 ' + (L.length === 3 ? '세' : '두') + ' 경기', L.map(function (f) { return tn(f.opp); }).join(', '), L.map(function (f, i) { return { a:away(f.date) + '일 뒤 ' + (f.home ? '홈' : '원정'), v:tn(f.opp), h:place(f.opp), on:i ? undefined : 1 }; }));
    });
    // ⑦ the last two weeks before the transfer window closes (Y.dealsLeft: about = FM has not told the day yet)
    if (min <= 28 && Y.dealsLeft) tryIt(function () {
      var w = Y.dealsLeft(d), b = w && d.market && cash(d.market.transferBudget, d.market.transferBudgetRaw); if (!w || w.days < 0 || w.days > 14) return;
      var L = [w.days ? { k:w.about ? '남은 날(약)' : '남은 날', v:String(w.days), u:'일', hi:1 } : { k:'마감', v:'오늘', u:'', hi:1 }].concat(b ? [{ k:'쓸 수 있는 돈', v:b.v, u:b.u }] : []);
      add('fwin', '이적 마감', w.days ? '이적시장 마감까지 ' + (w.about ? '약 ' : '') + w.days + '일' : '이적시장이 오늘 마감', b ? '쓸 수 있는 돈 ' + b.v + b.u : '', { t:'figs', L:L, x:[{ v:String(w.in), k:'영입' }, { v:String(w.out), k:'방출' }] }, [{ a:'', k:'영입', b:w.in + '명', on:true }, { a:'', k:'방출', b:w.out + '명' }]);   // the plain card tells the day and the money at the left already, and an amount was cut at the right (jacob 12-27)
    });
    // ⑧ men on their way back from injury. FM tells a span ('2~3주'), so that is what the card says; the days only when there is no span
    if (ht) tryIt(function () {
      var L = (d.injuries || []).filter(function (x) { return x && x.player && num(x.days) > 0 && num(x.days) <= 16 && squadMan(d, x.player) && !men.some(function (p) { return is(p.name, x.player); }); }).sort(function (a, b) { return a.days - b.days; }).slice(0,3).map(function (x, i, all) {
        var g = /^\s*(\d+(?:\s*[~\-–]\s*\d+)?)\s*(일|주)/.exec(String(x.duration || '')), p = squadMan(d, x.player); return Object.assign(picMan(d, p), { v:g ? g[1].replace(/\s*[\-–~]\s*/, '~') : String(num(x.days)), u:(g ? g[2] : '일') + (all.length < 3 ? ' 뒤' : '') }); });
      if (L.length) add('fback', '곧 돌아오는 선수', L[0].n + ' ' + L[0].v + L[0].u, '', L.length > 1 ? { t:'trio', L:L } : Object.assign({ t:'solo', x:[] }, L[0]), L.map(function (r) { return { a:'', k:r.n, b:r.v + r.u }; }));
    });
    // ⑨ the man on the pitch whose contract runs out within the year
    if (ht) tryIt(function () {
      var x = men.map(function (p) { var q = squadMan(d, p.name), left = q && q.contract && !q.loanedIn ? (Date.parse(q.contract) - t0) / 2629800000 : 99; return { p:p, q:q, n:left }; }).filter(function (x) { return x.n > 0 && x.n < 12 && num(x.q.apps) > 0; }).sort(function (a, b) { return Math.ceil(a.n) - Math.ceil(b.n) || num(b.q.apps) - num(a.q.apps); })[0]; if (!x) return;
      var k = Math.floor(x.n), v = k ? String(k) : String(Math.max(1, Math.round(x.n * 30.4))), u = k ? '개월 남음' : '일 남음', r = num(x.q.rating);
      add('fdue', '계약이 끝나 가는 선수', ln(x.p.name) + ' ' + v + u, '', picSolo(d, x.p, v, u, [{ v:String(num(x.q.apps)), k:'경기' }, r > 0 ? { v:r.toFixed(2), k:'시즌 평점' } : null].filter(Boolean)), [{ a:'', k:'남은 계약', b:v + u.replace(' 남음', ''), on:true }, { a:'', k:'경기', b:String(num(x.q.apps)) }].concat(r > 0 ? [{ a:'', k:'시즌 평점', b:r.toFixed(2) }] : []));
    });
    try { if (cupOf(d, m) && Y.cup) out = out.concat(Y.cup.cards(d, m, teams, { text:boardText, ln:ln, man:picMan, solo:picSolo })); } catch (_) { }   // cup-talk-v1
    return out;
  }
  // ⑫ after the whistle, until FM leaves the match: the score, the way our league place moved and the man of the match
  // cup-day-v1: a cup match is told as a cup match (mod-cupday.js, read only on such a day): 우승, 준우승, 진출, 탈락; never a league place.
  function cupEnd(d, m) {
    try { if (Y.cup) return Y.cup.result(d, m); if (Y.loadMod && Y.mcLeagueMatch && !Y.mcLeagueMatch(d, m)) Y.loadMod('cupday'); } catch (_) { }
    return null;
  }
  function boardEndCard(m, d) {
    var mh = m.mineHome ?? (cn(m.home) === cn(d.club)), us = +(mh ? m.hs : m.as), th = +(mh ? m.as : m.hs); if (!Number.isFinite(us) || !Number.isFinite(th)) return null;
    var cup = cupEnd(d, m), cw = cup && Y.cup.board(cup), cl = Y.clinchDay ? Y.clinchDay(d, m, us, th) : null, pl = cup ? null : Y.ftPlace && Y.ftPlace(d, m, mh, us, th), me = findRow(d.table, '__mine__'), a = pl && me ? +me.pos : 0, b = pl ? +pl.pos : 0;
    // end-draw-v1 (PC 12-24, league 2-2): a level cup tie may still have extra time to come; a level league match is over. Without this the
    // board went on turning the cards of the last minutes (체력, 실시간 순위) after the whistle.
    var lg = false; try { lg = !!(Y.mcLeagueMatch && Y.mcLeagueMatch(d, m));   /* end-draw-v2 (PC 12-24, 1-1 away): both were asked of Y.ov3, which has neither */ } catch (_) { lg = false; }
    if (!pl && us === th && !lg && !cw && !/After/i.test(m.period)) return null;
    var men = ((mh ? m.hMen : m.aMen) || []).concat((mh ? m.aMen : m.hMen) || []).filter(function (p) { return p && p.name; }), mom = m.potm ? men.filter(function (p) { return cn(p.name) === cn(m.potm); })[0] : null, S = [];
    if (a > 0 && b > 0 && a !== b) for (var i = Math.min(3, Math.abs(a - b)); i >= 0; i--) S.push(b + (a > b ? i : -i));
    var ours = mom && squadMan(d, mom.name);
    // title-day-v1: the day the league is won or the promotion is sure, that is the result
    if (cl) return { k:'info', key:'end', tag:'경기 결과', top:'', main:cl.word, sub:boardText([cl.gap ? '2위와 ' + cl.gap + '점 차' : '', cl.left ? '남은 경기 ' + cl.left : ''].filter(Boolean).join(' · '),60), c1:BT.c1, c2:BT.c2, pic:{ t:'end', S:[] } };
    return { k:'info', key:'end', tag:'경기 결과', top:'', main:cw ? cw.main : a > b && b > 0 ? b + '위로 올라가요' : b > a && a > 0 ? b + '위로 내려가요' : b > 0 ? b + '위 그대로예요' : us > th ? '이겼어요' : us < th ? '졌어요' : '비겼어요',
      sub:mom ? (cw && cw.sub ? cw.sub + ' · ' : '') + 'MOM ' + boardText(ln(mom.name),16) + (+mom.rating > 0 ? ' ' + (+mom.rating).toFixed(1) : '') : cw ? cw.sub || boardText(m.comp || '',30) : m.league === false ? boardText(m.comp || '',30) : '', c1:BT.c1, c2:BT.c2, pic:{ t:'end', S:S }, face:ours ? faceOf(d, mom) : undefined };
  }
  // title-day-v1 (jacob 12-26: FM's result window has possession, shots and xG in large, and our card said them again): the card inside FM says what
  // that window does not: what is won, how far the next side is, the run we are on.
  function boardEndFigs(m, d, c, mh) {
    var us = +(mh ? m.hs : m.as), th = +(mh ? m.as : m.hs), cl = Y.clinchDay ? Y.clinchDay(d, m, us, th) : null, L = [], x = [], day = String(m.date || d.gameDate || '').slice(0,10);
    if (cl) { L.push({ k:boardText(cl.comp,16), v:cl.word, hi:1 }); if (cl.gap) L.push({ k:'2위와', v:String(cl.gap), u:'점 차' }); if (cl.left) x.push({ v:String(cl.left), k:'남은 경기' }); return { t:'figs', L:L, x:x }; }
    var o = cupOf(d, m), pl = !o && Y.ftPlace ? Y.ftPlace(d, m, mh, us, th) : null;
    if (o) {
      L.push({ k:boardText(o.name || m.comp,16), v:boardText(c.main.replace(/(했|이)어요!?$|이에요$/, function (w) { return w === '이에요' || /^했/.test(w) ? '' : w; }),14), hi:1 });
      var P = o.prev || [], f = P.reduce(function (n, g) { return n + +g.gf; }, us); if (P.length) x = [{ v:String(P.length + 1), k:'대회 경기' }, { v:String(f), k:'대회 득점' }];
      return { t:'figs', L:L, x:x };
    }
    if (pl && +pl.pos > 0) {
      L.push({ k:'리그 순위', v:String(pl.pos), u:'위', hi:1 });
      if (+pl.gap >= 0) L.push({ k:pl.lead ? '2위와' : '바로 위와', v:+pl.gap ? String(pl.gap) : '승점 같음', u:+pl.gap ? '점 차' : '' });
    } else L.push({ k:boardText(m.comp || '오늘 경기',16), v:us > th ? '승리' : us < th ? '패배' : '무승부', hi:1 });
    try {
      var R = (window.YG_COH().recordMatches(d) || []).filter(function (g) { return g && g.date && g.res && String(g.date).slice(0,10) < day; }), n = us > th ? 1 : 0, u = us >= th ? 1 : 0, i;
      for (i = R.length - 1; n && i >= 0 && R[i].res === 'W'; i--) n++;
      for (i = R.length - 1; u && i >= 0 && R[i].res !== 'L'; i--) u++;
      if (n >= 2) x.push({ v:String(n), k:'연승' }); if (u >= 3 && u > n) x.push({ v:String(u), k:'경기 무패' });
    } catch (_) { }
    return { t:'figs', L:L, x:x };
  }
  function boardFmEnd(m, d) {
    var mh = m.mineHome != null ? !!m.mineHome : cn(m.home) === cn(d.club), c = boardEndCard(m, d);
    if (!c) return null;
    var pic = boardEndFigs(m, d, c, mh), rank = pic.L[0].u === '위';
    var c1 = boardColour(mh ? m.hcol : m.acol) || '#c8102e', c2 = boardColour(mh ? m.acol : m.hcol) || '#5b6472', mid = (Y.ov3 && Y.ov3.mcId) ? Y.ov3.mcId(m) : matchKey(m);
    return { id:'board', kind:'board', mid:mid, base:true, cards:[{ k:'stake', key:'end', tag:rank ? c.tag + ' · ' + c.main : c.tag, top:'', main:c.main, sub:c.sub || '', c1:c1, c2:c2, pic:pic, sc:[+m.hs, +m.as], away:mh ? undefined : true }],
      tm:KEEP.mid === mid && KEEP.tm ? KEEP.tm : { lu:'', lt:'' } };
  }
  // board-order-v1: about fifty cards, never more than five a turn. A turn = what is always worth a look (고정)
  // + one that just happened (방금) + cards from the groups below. Look-alikes share a group and take turns inside it,
  // so 골 공식 and 실점 공식, or two passing cards, never meet. The groups move on every three minutes.
  function boardGroups(by, groups, room, at) {
    var live = groups.map(function (g) { return g.filter(function (k) { return k && by[k]; }); }).filter(function (g) { return g.length; }), out = [];
    for (var i = 0; i < live.length && out.length < room; i++) {
      var g = live[(at + i) % live.length];
      out.push(by[g[Math.floor((at + i) / live.length) % g.length]]);
    }
    return out;
  }
  // card-rest-v1: what is known before kick-off fills the first half hour too, when the match itself has few figures (to 28 minutes)
  function boardFmTurn(cards, min, m, mh) {
    var cup = m ? cupOf(S.lastData || {}, m) : null; if (cup) cards = cupCut(cards, cup);
    var by = {}; cards.forEach(function (c) { var k = c.key || c.k; if (!by[k]) by[k] = c; });
    // half-side-v1 (H48): away from home the half-time 경기 기록 page follows the 전반 요약 page's sides (home first) on the web board
    if (by.half1 && by.stat && mh === false) by.stat = Object.assign({}, by.stat, { hf: true });
    // cup-talk-v1: up to two cards of this competition a turn, half the list apart so that look-alikes do not meet; the tie's sum stays from 75'
    var CU = cup ? (min <= 10 ? ['cupstake','cupleg','cuprun','agg','cuproad','cupman','cupobj','cupmet','cuproom','cuphome'] : ['cuprun','cupleg','cupman','cuproad','cupstake','cupmet','cupform','agg','cupgoals','cuphome','cuproom','cupobj']).filter(function (k) { return by[k]; }) : [];
    var cupAt = function (i) { return by.agg && min >= 75 && !i ? 'agg' : CU[(Math.floor(min / 3) + (i ? Math.ceil(CU.length / 2) : 0)) % CU.length]; };
    if (by.half1) {   // the break is long enough for five: the first half, the cards that look past today, and what is left of the old ones
      var two = [by.fback, by.fdue]; if (+String(m && m.date || '').slice(8, 10) % 2) two.reverse();   // when there is room for one only, they take turns from match to match
      var rest = [by.half1, by.stat, CU.length ? by[by.agg ? 'agg' : cupAt(0)] : null, by.rank, by.fnext].concat(two).filter(Boolean).slice(0, 5); if (rest.length < 4 && by.star) rest.push(by.star); return rest.concat(boardGroups(by, [['halves'],['mood'],['run','legs']], Math.min(2, 5 - rest.length), Math.floor(min / 2)));
    }
    if (min >= 60 && (by.tired || by.card || by.subs)) {
      var rows = [], t = by.tired && by.tired.rows && by.tired.rows[0], b = by.card && by.card.rows && by.card.rows[0], s = by.subs && by.subs.rows && by.subs.rows[0];
      if (t) rows.push(fmCond({ a:'', k:t.k, b:t.b, on:true }));
      // tired-three-v1 (jacob PC 12-23 85': one man and a bar filled a whole card): every tired man the card knows (up to three) comes first,
      // then the booked man and the freshest man on the bench while there is room
      (by.tired && by.tired.rows || []).slice(1, 3).forEach(function (r) { rows.push(fmCond({ a:'', k:r.k, b:r.b, on:true })); });
      if (b && rows.length < 3) rows.push({ a:'', k:b.k, b:'경고' + (b.b ? ' ' + b.b : '') });
      if (s && rows.length < 3) rows.push(fmCond({ a:'', k:'벤치 ' + s.k, b:s.b }));
      var lead = by.tired || by.card || by.subs;
      by.tired = { k:'stake', key:'tired', tag:'선수 상태', top:'', main:t ? t.k + ' ' + t.b : b ? b.k + ' 경고' : lead.main, sub:by.subs ? by.subs.main : '',
        c1:lead.c1, c2:lead.c2, rows:rows, img:by.card && !t ? by.card.img : undefined };
      if (by.card && !by.card.major) delete by.card;
      delete by.subs;
    }
    else if (by.tired && by.tired.rows) by.tired = Object.assign({}, by.tired, { main:'낮은 선수 ' + by.tired.rows.length + '명', top:'', rows:by.tired.rows.map(fmCond) });
    if (min >= 46 && by.rank && by.other) {
      by.rank = Object.assign({}, by.rank, { sub:boardText('타구장 ' + String(by.other.main || '').replace(/\s{2,}/g,' '),88) });
      delete by.other;
    }
    if (by.flow || by.half) delete by.race;
    var near = by.other && (by.other.rows || []).some(function (r) { return r.on; });
    var first = function () { for (var i = 0; i < arguments.length; i++) if (by[arguments[i]]) return arguments[i]; return ''; };
    var beat = Math.floor(min / 3), turn = function (a, b) { return by[a] && by[b] ? (beat % 2 ? b : a) : by[a] ? a : b; };
    // goal-mood-v1 (PC 12-24: we scored at 6' and the board said '실점 공식'): how we concede is not the news while we have just scored
    if (by.leak && (m && m.ev || []).some(function (g) { return g && g.k === 'goal' && !!g.home === !!mh && min - g.t <= 5; })) delete by.leak;
    var core, groups, moment = '', major = by.card && by.card.major ? 'card' : '', run = by.flow ? 'flow' : by.half ? 'half' : 'race';
    // what has just happened comes first; several at once take turns
    var fresh = ['oshape','tac','advice','after','same','mood','zone'].filter(function (k) { return by[k]; }), lately = function () { return first('scene','boot','first','share') || fresh[beat % fresh.length] || ''; };
    if (min <= 10) {
      core = ['kick','h2h','stat']; moment = first('boot','career'); beat = Math.floor(min / 2);
      groups = [['fwin','fexc'],['formula','leak'],['xi'],['cost'],['venue','career'],['stake','rank']];
    } else if (min < 46) {
      core = ['stat', run, turn('rank', first(['xrank','way','year'][beat % 3],'xrank','way','year'))]; moment = lately();
      groups = [['withman'],['streak'],['theme'],['kid'],['fdeal','frank'],['fexc'],['near','dry','source'],['flast','fround'],['clean'],['star','ace','maker'],['tilt','far','cross'],['tackle','air','ballwin','rough','setp'],['luck','def','keep'],['threat','opp','pass'],['tired'],[major, near ? 'other' : '']];
      if (min <= 28) [['h2h'],['cost'],['formula','leak'],['venue'],['xi'],['fwin']].forEach(function (g, i) { groups.splice(i * 2, 0, g); });
    } else if (min < 80) {
      core = ['stat', run, min >= 70 ? turn('clinch','rank') : 'rank', turn('tired','slump')]; moment = lately();
      groups = [['halves', by.flow ? 'half' : ''],['clean'],['subfx','bench','subclock'],['theme'],['kid','streak'],['star','ace','maker','source','near'],['fin','luck','def','keep'],['run','legs','lost'],['tilt','usual','far','cross'],['tackle','air','ballwin','rough','setp'],['opp','threat','pass'],['card'],[near ? 'other' : '','clinch'],['fround'],['stake']];
    } else {
      core = ['late', turn('clinch','rank'),'tired','stat']; moment = lately();
      groups = [['next'],['clean'],['streak'],['subfx','slump'],['theme'],['luck','usual','fin'],['run','legs'],['ace'],['stake']];
    }
    if (CU.length) {
      core = core.filter(function (k) { return by[k]; });
      if (min <= 10) core = [cupAt(0), CU.length > 1 ? cupAt(1) : ''].concat(core); else { core.splice(2, 0, cupAt(0)); if (CU.length > 1 && beat % 2 === 0) groups.unshift([cupAt(1)]); }
      core = core.filter(function (k, i) { return k && core.indexOf(k) === i; });
    }
    var out = core.map(function (k) { return by[k]; }).filter(Boolean);
    if (moment) { out = out.slice(0,4); out.push(by[moment]); }
    var used = {}; out.forEach(function (c) { used[c.key || c.k] = 1; });
    out = out.concat(boardGroups(by, groups.map(function (g) { return g.filter(function (k) { return !used[k]; }); }), 5 - out.length, beat));
    return out.length ? out : cards;
  }
  // board-keep-v1 (jacob 12-22 "상단 정보는 계속 켜있는 모드도 만들어주고"): with 'yagobi.board.keep' = 'on' the board never goes away during
  // a match. When there is no card to show, one plain card with the match figures (possession, shots, on target) stands in. It is
  // not built while a goal is being held back from the screen, and FM's own hiding (menus) is untouched: only the deck is filled.
  var KEEP = { mid:'', tm:null };
  function boardKeep() { try { return localStorage.getItem('yagobi.board.keep') === 'on'; } catch (_) { return false; } }
  function keepDeck(d, m, mid) {
    try {
      var mh = m.mineHome ?? (cn(m.home) === cn(d.club)), n = function (k) { var a = stVal(m, mh, k), b = stVal(m, !mh, k); return a != null && b != null ? [a, b] : null; };
      var po = n('TotalPossession'), sh = n('TotalShots'), so = n('ShotsOnTarget'), rows = [];
      if (sh) rows.push({ k:'슈팅', a:String(sh[0]), b:String(sh[1]) });
      if (so) rows.push({ k:'유효 슛', a:String(so[0]), b:String(so[1]) });
      var c1 = boardColour(mh ? m.hcol : m.acol) || '#c8102e', c2 = boardColour(mh ? m.acol : m.hcol) || '#5b6472';
      var top = boardText(mh ? m.home : m.away, 40) + ' / ' + boardText(mh ? m.away : m.home, 40), card;
      if (po && po[0] > 0 && po[0] <= 100) card = { k:'stat', key:'base', tag:'경기 숫자', top:top, main:'점유율', a:Math.round(po[0]) + '%', b:(100 - Math.round(po[0])) + '%', c1:c1, c2:c2, rows:rows };
      else if (sh) card = { k:'stat', key:'base', tag:'경기 숫자', top:top, main:'슈팅', a:String(sh[0]), b:String(sh[1]), c1:c1, c2:c2, rows:rows.slice(1) };
      else return null;
      return { id:'board', kind:'board', mid:mid, base:true, cards:[card], tm:KEEP.mid === mid && KEEP.tm ? KEEP.tm : { lu:'', lt:'' } };
    } catch (_) { return null; }
  }
  // fm-board-v2: the drawn cards inside FM find a player's photo by his full name; the rows carry the short one.
  // tired-three-v1 in FM: one man alone brings his place and today's figures, as on the web card
  function boardOne(m, o) {
    var us = (m.hMen || []).concat(m.aMen || []).filter(function (p) { return p && p.name && cn(p.name) === cn(o.n); }), p = us.length === 1 ? us[0] : null, x = [];
    if (!p) return;
    if (+p.rating > 0) x.push({ v:(+p.rating).toFixed(1), k:'평점' });
    if (+p.goals > 0) x.push({ v:String(+p.goals), k:'골' });
    if (p.yellow && !/경고/.test(o.b || '')) x.push({ v:'1장', k:'경고' });
    if (+p.on > 0) x.push({ v:Math.round(+p.on) + '′', k:'투입' });
    o.x = x.slice(0,3); if (typeof p.pos === 'string' && p.pos && p.pos.length <= 8) o.pos = p.pos;
  }
  function boardWho(d, c, m) {
    if (!c.rows || !/^(tired|cond|subs|card|pkorder|etfit)$/.test(c.key || c.k)) return c;
    return Object.assign({}, c, { rows:c.rows.map(function (r) {
      var short = cn(String(r.k || '').replace(/^벤치 /, '')), hit = (d.squad || []).filter(function (p) { return p && p.name && (cn(p.name) === short || ln(p.name) === short); });
      if (hit.length !== 1) return r;
      var o = Object.assign({}, r, { n:boardText(hit[0].name,60), no:+hit[0].number || undefined });
      if (c.key === 'tired' && c.rows.length === 1) boardOne(m, o);
      return o;
    }) });
  }
  // card-rest-v1 (PC 12-26, 12' to 28': the same '실시간 순위 14위' and '타구장' three times): a card has one turn of three match minutes, then
  // rests for fifteen unless what it says has changed. The cards that move with the match stay; a deck never falls under three.
  // The web board and the one in FM word their cards differently, so each keeps its own memory.
  var REST = {};
  // one-story-v1: what a broadcast graphic has just told, the board leaves out for a while. Only for one that came up (Y.castAgo), never for its switch.
  function castCut(cards, m) {
    if (!Y.castAgo) return cards;
    var off = {}, up = function (kind, n, keys) { var a = Y.castAgo(m, kind); if (a != null && a < n) keys.forEach(function (k) { off[k] = 1; }); };
    up('turn', 6, ['oshape']); up('after', 15, ['tac']); up('duel', 999, ['kick']); up('tower', 3, ['rank']); up('run', 999, ['cuproad']); up('point', 3, ['rank','clinch']);
    var left = cards.filter(function (c) { return !off[c.key || c.k]; }); return left.length ? left : cards;
  }
  function boardRest(cards, min, m, mh, at) {
    var mid = matchKey(m), R = REST[at], key = function (c) { return c.key || c.k; };
    if (!R || R.mid !== mid || min < R.last - 2) R = REST[at] = { mid:mid, last:min, seen:{} };   // another match, or this one loaded again
    R.last = min; cards = castCut(cards, m);
    if (cards.some(function (c) { return key(c) === 'half1'; })) return boardFmTurn(cards, min, m, mh);
    var live = /^(stat|flow|half|late|tired|card|agg|oshape|tac|after|same|mood|zone|boot|first|scene|advice)$/;
    var sig = function (c) { return /^(rank|kid)$/.test(key(c)) ? String(c.main) : key(c) === 'theme' ? c.tag : [c.main, c.sub, (c.rows || []).map(function (r) { return [r.a, r.k, r.b].join(' '); }).join('/')].join('|'); };
    var out = [], idle = [], on = cards.filter(function (c) {
      var s = R.seen[key(c)]; if (!s || live.test(key(c)) || s.sig !== sig(c) || min - s.from < 3 || min - s.end >= 15) return true;
      idle.push(c); return false;
    });
    out = boardFmTurn(on, min, m, mh);
    if (out.length < 3) out = out.concat(idle.sort(function (a, b) { var t = /^(rank|other)$/; return t.test(key(a)) - t.test(key(b)) || R.seen[key(a)].end - R.seen[key(b)].end; }).slice(0, 3 - out.length));
    out.forEach(function (c) {
      var k = key(c), s = R.seen[k], g = sig(c);
      if (!s || s.sig !== g || min - s.from >= 3) R.seen[k] = { sig:g, from:min, end:min }; else s.end = min;
    });
    return out;
  }
  function boardFmDeck(d, m, deck) {
    var min = Y.mcMinute ? Math.floor(+Y.mcMinute(m)) : NaN;
    if (!Number.isFinite(min)) return deck;
    if (FMD.src !== deck || FMD.min !== min) {
      FMD.src = deck; FMD.min = min; FMD.deck = null;
      try {
        var mh = m.mineHome ?? (cn(m.home) === cn(d.club)), teams = BT, cards = deck.cards.slice();
        var deep = []; try { deep = boardDeepCards(m, d, mh, min, teams); } catch (_) { } try { deep = deep.concat(boardPlusCards(m, d, mh, min, teams)); } catch (_) { } try { deep = deep.concat(boardFarCards(m, d, mh, min, teams)); } catch (_) { }
        try { var boot = bootCard(d, m, (cards[0] || {}).c1, (cards[0] || {}).c2); if (boot) deep.push(boot); } catch (_) { }
        var late = boardLate(m);
        if (late) cards = cards.map(function (c) { return c.k === 'stat' && c.rows && c.rows.length === 1 ? Object.assign({}, c, { rows:[{ a:'', k:'줄', b:'' }, { a:'', k:'비율', b:'', p:c.rows[0].p }] }) : c; });
        boardWebCards(m, deck).concat(boardNewCards(m, d, mh, min, teams), deep).forEach(function (c) {
          if (late && /^(fin|luck|half1)$/.test(c.key || '')) return;
          var fm = fmCard(d, c, teams); if (fm && !pnWinProb(String(fm.top || '') + fm.main + (fm.sub || ''))) cards.push(fm);
        });
        cards = boardRest(cards, min, m, mh, 'fm');
        clubLine(cards,d,m,mh,teams);
        // title-day-v1: FM's half-time window has the match figures in large, so what it does not have comes first and the figures last
        var hf = cards.filter(function (c) { return c.key === 'half1'; }), oth = cards.filter(function (c) { return c.key !== 'half1' && (c.key || c.k) !== 'stat'; });
        if (hf.length) cards = oth.concat(hf, cards.filter(function (c) { return oth.indexOf(c) < 0 && hf.indexOf(c) < 0; }));
        // 선수 상태 reads the bench from the subs card's rows
        FMD.deck = Object.assign({}, deck, { cards:cards.slice(0,12).map(function (c) { return boardWho(d, c, m); }) });
      } catch (_) { FMD.deck = null; }
    }
    if (!FMD.deck) return deck;
    if (deck.lead) FMD.deck.lead = deck.lead; else delete FMD.deck.lead;
    return FMD.deck;
  }

  // A goal elsewhere takes precedence over a routine story.
  function collectOtherGoal(d, m, now, out) {
    if (!boardWord() || !m || !Y.raceLive || (d.liveMatch && d.liveMatch.infm === false)) { S.race87 = null; return false; }
    var ev = Y.raceLive(S, d, now);
    if (!ev || ntSpoilHolding(d)) return false;
    if (!ev.fm) {
      var item = pnBuildItem(d, m, { nk: ev.nk }); if (!item) return false;
      item.sub = ev.race + ' 경쟁'; item.ttl = 5.5;
      item.major = true; ev.fm = item;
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

  // Reuse the settled score and red-card trackers. Joining a match never replays old incidents.
  function collectStrip(d, m, now, out) {
    if (!boardWord() || !m || !Y.ov3 || !Y.ov3.gsTrack || !Y.ov3.gxTrack ||
        isFtPeriod(m.period) || (Y.mcHalf && Y.mcHalf(m) === 'ht')) return;
    var g = Y.ov3.gsTrack(d), x = Y.ov3.gxTrack(d);
    if (ntSpoilHolding(d) || /^(true|1)$/i.test(m.replay)) return;
    var c = x && (!g || g.old || x.at > g.at) ? x : g;
    if (!c || c.old || now < c.at || now - c.at >= 6000) return;
    var red = c.kind === 'red', minute = String(c.min || '').replace(/['’]/g, '′');
    var what = red ? (c.ours ? '우리' : '상대') + ' 퇴장 · ' + ln(c.who) + ' · ' + c.n + '명' :
      (c.var ? '득점 취소' :   // the score went back: FM does not say if it was the flag or VAR
        c.mean || (c.ours ? '득점' : '실점')) + '  ' + c.hs + ' – ' + c.as;
    var now2 = red ? (Y.spoilSc ? Y.spoilSc(m, true) : m) : c;
    out.push({ id: 'strip', kind: 'strip', at: c.at, key: [matchKey(m), c.at, red ? 'red' : what].join('|'),
      sub: (minute + '  ' + what).trim(), goalPin: !red && !c.var, ttl: 6,
      // line-v1: the same in pieces, for the thin line of the quiet board
      line: { tab: red ? '퇴장' : c.var ? '취소' : c.ours ? '골' : '실점', warn: !!(red || c.var), name: red ? ln(c.who) : c.var || !c.who || /[?？]/.test(c.who) ? '' : ln(c.who), min: minute,
        note: red ? (c.ours ? '우리 ' : '상대 ') + c.n + '명' : c.var ? '득점 취소' : c.mean || '', score: now2.hs + ':' + now2.as, home: cn(m.home), away: cn(m.away) } });
  }

  // break-back-v1: the last deck of this match when it is still true (same score, at most five minutes old), else the plain match figures
  function breakDeck(d, m) {
    if (ntSpoilHolding(d)) return null;
    var mid = (Y.ov3 && Y.ov3.mcId) ? Y.ov3.mcId(m) : matchKey(m);
    if (PN.mid !== mid) return null;
    if (KEEP.mid === mid && KEEP.deck && KEEP.sc === m.hs + '-' + m.as && Math.abs(Y.mcMinute(m) - KEEP.min) <= 5) return KEEP.deck;
    return keepDeck(d, m, mid);
  }
  function askTurn(d, m, deck, now, clock) {
    if (!S.on || !boardWord() || !Y.said7 || !Y.said7.askCard || !deck || !m || !m.live || d.archive ||
        /^(1|true)$/i.test(m.replay) || readSpoil() === 'ft' || ntSpoilHolding(d)) return;
    var app = Y.state || {}, end = isFtPeriod(m.period), flags = app.fmFl;
    if (app.fmTcAt && now - app.fmTcAt < 1500 || flags && now - app.fmFlAt < 4000 && flags.r === 1 ||
        !end && (S.capField === false || m.done || deck.base)) return;
    if (localStorage.getItem('yagobi.board.card.ask') === 'off') return;
    var mid = [d.career, d.club, d.season, matchKey(m)].join('|'), a = PN.ask, r = PN.said;
    if (!a || a.mid !== mid || a.run && m.gcRun && a.run !== m.gcRun)
      a = PN.ask = { mid:mid, seen:{}, run:m.gcRun };
    if (m.gcRun) a.run = m.gcRun;
    if (!Y.mods.oneq) {
      if (!a.loaded && !Y._feed && Y.loadMod && Y.loadJson && Y.careerKey) {
        a.loaded = true;
        if (Y.loadJson(Y.careerKey(d,'oneq'),null)?.q) {
          // A filed question can refer to the very same decision. Wait for
          // this match's reader before spending the board's single slot.
          a.waiting = true;
          Y.loadMod('oneq', function () { a.waiting = false; },
            function () { a.waiting = a.loaded = false; });
        }
      }
      if (a.waiting) return a;
      return;
    }
    if (end && 'q' in a.seen && !a.seen.q) return;
    if (end && !Y.mods.recq && !a.recq && !Y._feed && Y.loadMod && (a.seen.q || Y.mods.oneq.current(d))) {
      a.recq = true; Y.loadMod('recq');
    }
    if (r && r.card && r.key === 'ask' && r === a.turn && clock < r.end && (r.x.phase === 'end') === end &&
        a.score === m.hs + '-' + m.as && m.period === a.period && String(d.gameDate || m.date).slice(0,10) >= String(m.date).slice(0,10))
      return r.x;
    return Y.said7.askCard(d, m, a.seen, end);
  }
  // A single event slot for both boards. Never store the insert in a cached deck:
  // even a correction in the same minute must remove it on the next update.
  function said7Turn(d, m, deck, now, busy) {
    var x, r = PN.said, clock = now - (HOLD.ms || 0);
    try { x = askTurn(d,m,deck,now,clock); } catch (err) { if (Y.diag) Y.diag('ask', err); }
    if (x && x === PN.ask) return null;
    if (!x && Y.said7) x = Y.said7.card(m,d);
    if (!x || !deck) { if (r) { r.end = clock; r.card = null; } return null; }
    if (!r || r.mid !== deck.mid || r.id !== x.id || r.key !== x.key || x.key === 'ask' && PN.ask.turn !== r)
      r = PN.said = { mid:deck.mid, id:x.id, key:x.key, since:clock };
    if (r.end != null && clock >= r.end) { r.card = null; return null; }
    try { if (localStorage.getItem('yagobi.board.card.' + x.key) === 'off') { r.end = clock; return null; } } catch (_) {}
    if (PN.item && PN.until > now && (PN.goal || PN.item.major)) { if (r.card) r.end = clock; return null; }
    if (x.key === 'state' || x.key === 'decide' || x.key === 'ask') {
      var tracker = Y.state && Y.state.gs, last = tracker && tracker.id === deck.mid && tracker.cur;
      var banner = hasWord('goal') && last && last.at && now - last.at < ovTime('goal', 7, 3, 20) * 1000;
      if (busy || banner || SCORER_UP.until > now || ntSpoilHolding(d) || ntGoalScreenBusy(d, now)) {
        if (r.card) r.end = clock;
        return null;
      }
    }
    if (r.card) return r.card;
    if (HOLD.on || ntGoalScreenBusy(d, now)) return null;
    var first = deck.cards[0] || {}, c = { k:'stake', key:x.key, c1:first.c1, c2:first.c2, saidAt:now, saidMs:5000 };
    if (x.key === 'pair') {
      // The existing GOAL band, scorer and strip finish before the two names return.
      var gs = Y.state && Y.state.gs, goal = gs && gs.id === deck.mid && gs.cur;
      if (SCORER_UP.until > now || (hasWord('goal') && (goal && goal.at ? now - goal.at : clock - r.since) < ovTime('goal', 7, 3, 20) * 1000)) return null;
      var g = boardText(x.g, 16), a = boardText(x.a, 16);
      if (!g || !a || g === a || !(x.first > 0 && x.second > x.first)) return null;
      c.tag = '합작'; c.main = '서로 한 골씩 도왔다'; c.saidMs = 6000;
      var firstMinute = x.first + (x.firstExtra > 0 ? '+' + x.firstExtra : '');
      c.sub = firstMinute + '′ ' + g + ' → ' + a + '　' + x.second + '′ ' + a + ' → ' + g;
    } else if (x.key === 'xps' && Number.isFinite(x.us) && Number.isFinite(x.them)) {
      c.tag = '슈팅'; c.main = '슛 한 번당 기대 득점';
      c.sub = '우리 ' + x.us.toFixed(2) + '　상대 ' + x.them.toFixed(2);
    } else if (x.key === 'last10' && Number.isInteger(x.passes) && Number.isInteger(x.shots)) {
      c.tag = '패스와 슛'; c.main = '최근 10분 · 우리 패스 ' + x.passes + '회';
      c.sub = '슈팅　우리 0　상대 ' + x.shots;
    } else if (x.key === 'ask') {
      var plain = function (v) { return String(v || '').replace(/[<>\x00-\x1f]/g,''); };
      c.tag = x.tag; c.main = plain(x.main); c.sub = plain(x.sub); c.saidMs = 6000;
      c.run = x.run; c.atEnd = x.phase === 'end';
      PN.ask.seen[x.phase] = true;
      PN.ask.score = m.hs + '-' + m.as; PN.ask.period = m.period;
      PN.ask.turn = r; r.x = x;
    } else if (x.key === 'decide') {
      // This is still a candidate. A goal, a pin or a hidden board can prevent display.
      if (x.decision) {
        var dcHome = m.mineHome == null ? cn(m.home) === cn(d.club) : !!m.mineHome;
        S.dc = { career:d.career || d.club, row:{ id:x.decision, at:now, season:d.season, club:d.club,
          date:String(m.date).slice(0,10), opp:dcHome ? m.away : m.home, home:dcHome, run:String(m.gcRun || m.gcStart || '') } };
      } else S.dc = null;
      c.tag = x.tag; c.main = x.main; c.sub = x.sub; c.saidMs = 6000;
    } else if (x.key === 'state') {
      c.tag = x.tag; c.main = x.main; c.sub = x.sub; c.form = x.form; c.saidMs = 6000;
      if (x.min === 45) c.atHalf = true;
    } else return null;
    r.end = clock + c.saidMs; r.card = c;
    return c;
  }
  function said7Deck(deck, card) {
    // The native reader has a single rotation interval. On a shorter interval
    // keep this one slot until the producer withdraws it. No extra timer.
    var room = deck.id === 'board' && ovTime('board', 8, 4, 30) * 1000 < card.saidMs ? 0 : 4;
    var next = deck.cards;
    // The native half-time board stays visible only while a score card is in the deck.
    if (card.atHalf && deck.id === 'board') {
      var half = next.filter(function (c) { return c.key === 'half1'; });
      next = half.concat(next.filter(function (c) { return c.key !== 'half1'; }));
      room = Math.max(room, half.length);
    }
    // FM's final board requires an end card with a score, even on short turns.
    if (card.atEnd && deck.id === 'board') room = Math.max(room,1);
    var cards = [card].concat(next.slice(0, room));
    return Object.assign({}, deck, { cards:cards, lead:card.key + '|' + card.saidAt, note:null });
  }
  // Some reports keep the pitch session open with both live and done set.
  function finalBoard(d, now) {
    var m = d && d.liveMatch && d.liveMatch.match, a = PN.ask;
    if (!a || !a.seen.q || !boardWord() || !m || !m.live || !m.done || !isFtPeriod(m.period) ||
        /^(1|true)$/i.test(m.replay) || a.mid !== [d.career,d.club,d.season,matchKey(m)].join('|') ||
        a.run && m.gcRun && a.run !== m.gcRun || readSpoil() === 'ft') return null;
    if (!a.doneAt) a.doneAt = now;
    return now - a.doneAt < 15000 && (!a.seen.end || PN.said && PN.said.card && PN.said.end > now - (HOLD.ms || 0)) ? m : null;
  }
  function collectNotes(d, now, out) {
    if (!boardWord() || !d) { PN.item = null; PN.key = ''; return; }
    var m = liveMatchOf(d) || finalBoard(d, now);
    if (m && Y.clinchDay && !isFtPeriod(m.period)) Y.clinchDay(d, m);   // title-day-v1: the table before this match
    var ht = !!(m && Y.mcHalf && Y.mcHalf(m) === 'ht');
    if (!m || isFtPeriod(m.period) || ht) {
      if (!ht) { if (!m || !PN.said || PN.said.key !== 'ask') PN.said = null; }
      else if (PN.said && PN.said.key !== 'state') PN.said.end = 0;
      PN.item = null; PN.key = '';
      // break-back-v1 (PC 12-24, two matches: no board and no 비서 for the whole break): FM puts its report up a moment before the period
      // says so, which reads as 'a screen without the pitch' and empties both; nothing fills them again until the second half
      if (m) { S.capField = true; if (!PN.deck) PN.deck = breakDeck(d, m); }
      if (ht && PN.deck && !PN.deck.base) try { PN.deck = boardHalfFresh(PN.deck, m, m.mineHome ?? (cn(m.home) === cn(d.club))); } catch (_) { }
      // half-fm-v1: the break keeps the board of the 45th minute, as the web board does; FM draws it only while it holds 전반 요약
      if (ht && PN.deck && !ntSpoilHolding(d) && PN.mid === ((Y.ov3 && Y.ov3.mcId) ? Y.ov3.mcId(m) : matchKey(m))) {
        var atHalf = Y.said7 && said7Turn(d, m, PN.deck, now);
        if (atHalf && !atHalf.atHalf) atHalf = null;
        if (hasWord('board')) {
          var rest = boardFmDeck(d, m, PN.deck);
          if (rest.cards.some(function (c) { return c.key === 'half1'; })) out.push(atHalf ? said7Deck(rest, atHalf) : rest);
        }
        return atHalf;
      }
      // end-fm-v1 (PC 12-24: no board inside FM after the whistle, the web one says how it ended): the same card, with the score and the figures home first
      if (m && isFtPeriod(m.period) && !ntSpoilHolding(d)) try {
        var fin = hasWord('board') && boardFmEnd(m,d);
        var answer = said7Turn(d, m, fin || PN.deck, now, out.some(function (v) { return v.major || v.kind === 'strip'; }));
        if (!answer || !answer.atEnd) answer = null;
        if (fin) out.push(answer ? said7Deck(fin, answer) : fin);
        return answer;
      } catch (_) { }
      return;
    }
    var mid = (Y.ov3 && Y.ov3.mcId) ? Y.ov3.mcId(m) : matchKey(m);
    if (PN.mid !== mid) { PN.deck = PN.source = null; PN.events = new Map(); PN.mid = mid; PN.key = ''; PN.item = null; PN.until = 0; PN.calcAt = PN.cutAt = 0; PN.goal = null; }

    function expired(nk) {
      return nk && nk.goalMin != null && Y.expiredGoalNote(nk, Y.mcMinute(m));
    }
    // Check the sticky item on every poll, including the gap between page recalculations.
    if (PN.item && expired(PN)) { PN.key = ''; PN.item = PN.goal = null; PN.until = 0; }

    if (now - PN.calcAt >= 950) {
      PN.calcAt = now;
      var picked = null, pKey = '', sh = null;
      try { if (Y.ov3 && Y.ov3.gsLive) sh = Y.ov3.gsLive(d, now, 'infm'); } catch (e) { sh = null; }
      S.capField = !!sh;   // cap-field-v1: no pages = FM shows a screen without the pitch (tactics, stats); the board leaves then, and so does the web 비서 box
      // gsLive reuses the same pages until a real change. The selected page
      // can advance independently of the deck. An interrupt must not evict it.
      if (ntSpoilHolding(d)) {
        PN.deck = PN.source = null;
      } else if (sh && sh.pages && sh.pages !== PN.source) {
        var deck = boardDeck(d, m, sh, mid);
        if (deck || !sh.pages.some(function (v) { return v && v.nk; })) PN.deck = deck;
        PN.source = sh.pages;
      } else if (!sh) { PN.deck = PN.source = null; }
      var pages = sh && sh.pages || [], index = sh && sh.i, p = pages[index >= 0 ? index : 0];
      var pg = Number.isInteger(index) && index >= 0 && index < pages.length ? (index + 1) + '/' + pages.length : '';
      // The chart and booking rows already travel as typed cards. Only a story
      // has its own image, event identity and expiry outside the rotation.
      if (p && p.nk && !expired(p.nk)) {
        picked = { nk:p.nk, pg:pg };
        pKey = 'nk:' + (p.nk.id || p.nk.t || '');
      }
      if (picked && picked.nk && picked.nk.pushMatch && picked.nk.pushMatch !== mid) picked = null;
      if (picked && picked.nk && Y.cancelledNote && Y.cancelledNote(picked.nk, mid, picked.at)) picked = null;
      if (picked && pKey) {
        var sensitive = !!pnBlocked(picked.nk);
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
          // note-once-v1 (PC log 12-22: the '상대팀' note stood for 44 s+): the page number is no longer part of the key (a deck that grew
          // gave the same note a new 21.5 s each time), a plain note stays 14 s, and one that was up in the last three minutes is not
          // pinned again (goal notes keep their own time)
          PN.seen = PN.seenMid === mid ? PN.seen || {} : {}; PN.seenMid = mid;
          var plain = !PN.goal && !(picked.nk && picked.nk.goalMin != null);
          if (plain && PN.seen[pKey] && now - PN.seen[pKey] < 180000) { PN.item = null; PN.until = 0; }
          else { PN.until = now + (plain ? 14000 : 21500); PN.seen[pKey] = now; }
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
    if (PN.deck && !PN.deck.base && PN.deck.tm) { KEEP.mid = mid; KEEP.tm = PN.deck.tm; KEEP.deck = PN.deck; KEEP.min = Y.mcMinute(m); KEEP.sc = m.hs + '-' + m.as; }
    if ((!PN.deck || PN.deck.base) && !ntSpoilHolding(d)) PN.deck = boardKeep() ? keepDeck(d, m, mid) : null;
    if (PN.deck && !ntSpoilHolding(d)) {
      try { var lead = boardLead(m, now); if (lead) PN.deck.lead = lead; else delete PN.deck.lead; } catch (_) { delete PN.deck.lead; }
      var turn = said7Turn(d, m, PN.deck, now, out.some(function (v) { return v.major || v.kind === 'strip'; })), other = false;
      if (turn && (turn.key === 'state' || turn.key === 'decide' || turn.key === 'ask')) {
        try { other = collectOtherGoal(d, m, now, out); } catch (_) { S.race87 = null; }
        if (other) { PN.said.end = 0; turn = null; }
      }
      // Use the board producer's settled goals, tactical overlay and replay gates.
      // One object goes through both said7Deck calls, with no second scheduler.
      try {
        if (Y.mods.faceoff && S.on && !Y.isHelper) {
          const app=Y.state || {}, gs=app.gs?.id===mid && app.gs.cur;
          const blocked=PN.deck.base || !S.capField || HOLD.on || other || readSpoil()==='ft' ||
            out.some(v=>v.major || v.kind==='strip' || v.id==='goal') || SCORER_UP.until>now ||
            gs?.at && now-gs.at<ovTime('goal',7,3,20)*1000 || ntGoalScreenBusy(d,now) ||
            PN.item && PN.until>now && (PN.goal || PN.item.major) ||
            app.fmTcAt && now-app.fmTcAt<1500 || app.fmFl && now-app.fmFlAt<4000 && app.fmFl.r===1;
          const face=Y.mods.faceoff.turn(d,m,now,now-(HOLD.ms||0),blocked,turn?.key,PN.deck.cards[0],
            ()=>other=!!collectOtherGoal(d,m,now,out));
          if (!turn && face) turn=face;
        }
      } catch (_) {}
      if (hasWord('board')) {
        var fmDeck = boardFmDeck(d, m, PN.deck);
        try { var vc = scorerCut(voiceCut(fmDeck.cards, m, now), now); if (vc !== fmDeck.cards && vc.length !== fmDeck.cards.length) fmDeck = Object.assign({}, fmDeck, { cards:vc }); } catch (_) {}
        out.push(turn ? said7Deck(fmDeck, turn) : fmDeck);
      }
      if (turn || other) return turn;
    }
    try { if (collectOtherGoal(d, m, now, out)) return; } catch (e87) { S.race87 = null; }
    if (PN.item && now < PN.until && !(PN.item.kind === 'note' && voiceNoteOff(PN.item, m, now))) out.push(PN.item);
  }

  // Empty slots inherit their switch or set. A missing mirror is not an instruction to
  // erase a user's set= or part.*= choices. After removal send a reset, even on retry.
  var styleSlots = { ovfjc: 'scorer', ovpp: 'pp', ovtop: 'top', ovgoal: 'goal', cap: 'cap', ovother: 'other' };
  function readOvParts() {
    var raw, deco = '', one = Y.single || function () { return ''; };   // singles-v1: a single piece goes to FM under its own word; the 비서 frame goes along
    try { raw = localStorage.getItem('yagobi.ovparts'); deco = one('frame', localStorage.getItem('yagobi.coframe')); } catch (e) { return null; }
    if (raw == null && !deco && !S.hadParts) return null;
    S.hadParts = true;
    raw = raw || '';
    if (S.partsRaw === raw + '|' + deco) return S.parts;
    var out = { goal: '', top: '', scorer: '', pp: '', cap: '', other: '', frame: deco }, tok = raw.split(/\s+/);
    for (var i = 0; i < tok.length; i++) {
      var m = /^(ovfjc|ovpp|ovtop|ovgoal|cap|ovother)-([a-z0-9]{2,10})$/.exec(tok[i]);
      if (!m) continue;
      if (m[1] === 'ovgoal' && m[2] === 'sea' && /^s\d\d$/.test(out.goal)) continue;   // CSS alias must not erase the season on the goal ribbon
      var slot = styleSlots[m[1]], own = one(m[1], m[2]); if (own) { out[slot] = own; continue; }
      var id = slot !== 'goal' && /^s\d\d$/.test(m[2]) ? 'sea' : m[2];   // the goal scene writes its season on the ribbon
      if (/^(bcast|sprint|folio|orbit|manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(id) ||
          (slot === 'goal' && /^(flood|mosaic|net|sea|smoke|shutter|chant|wcup|kleague|news|arena|gift|variety|dragon|space|trophy|marquee|dancheong|wave|stained|origami|scratch|thunder|blossom|cake|s\d\d|glass|grass|block|pulse|brush)$/.test(id)) ||
          (slot === 'top' && /^(board|bug|dot|flip2|pennant|scarf2|sea|slate3|ticket)$/.test(id))) out[slot] = id;
    }
    S.partsRaw = raw + '|' + deco;
    return (S.parts = out);
  }

  function readOvSet() {
    var id;
    try { id = localStorage.getItem('yagobi.ovset'); } catch (e) { return ''; }
    if (id == null && !S.hadSet) return '';
    S.hadSet = true;
    return /^(muk|bcast|sprint|folio|orbit|manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick|night|hall|terrace|paper|chalk|led|day)$/.test(id) ? id : 'muk';
  }

  function buildPayload(d, now) {
    var items = [];
    var m = liveMatchOf(d);
    // push-test-off-v1 (jacob 12-16 shot: an empty dark '… 이 경기 FM 안 그리기 켜짐' box): the 8 s link-check card is gone; the log says it
    collectMatchCards(d, now, items);
    collectNotices(d, now, items);
    if (!hasWord('capchat')) collectCaption(d, now, items);
    var cm = m || liveMatchOf(d, true); if (cm) items.forEach(function (it) { if (it.id === 'cap') try { it.say = capSay(d, cm, it); } catch (_) { delete it.say; } });
    var boardMatch = m || finalBoard(d, now);
    stageWant(boardMatch, now);
    if (boardMatch && boardWord()) {
      if (m) collectStrip(d, m, now, items);
      var turn = collectNotes(d, now, items);
      relayBoardChat(boardMatch, now, turn);
    } else {
      relayBoardChat(null, now);
      if (!liveMatchOf(d, true)) PN.said = null;
      PN.item = PN.deck = PN.source = null; PN.key = ''; PN.calcAt = 0; S.race87 = null;
    }
    var res = { v: 1, spoil: readSpoil(), items: items };
    if (photoDue(now, m, items)) {
      res.assistant = { id: CAP.photoId, img: CAP.photoJpeg };
    }
    if (hasWord('parts')) { var parts = readOvParts(); if (parts) res.parts = parts; }
    if (hasWord('sets')) { var set = readOvSet(); if (set) res.set = set; }
    return res;
  }

  // arrange-v1: '배치 바꾸기' opened or closed inside FM; the web pieces and the fan chat follow (and the other way round, see mod-ovck.js)
  // Only the page that owns this layout answers the existing poll. The basic
  // edition also runs this producer without a DOM and can still edit frequency.
  var ARR = 'yagobi.arrange', WEB = ARR + '.web', COACH = 'yagobi.coach';
  function settings(key) { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) { return {}; } }
  function easyQuery(host) {
    if (!S.arr) return S.needAck ? String(S.ack) : '';
    var freq = settings(COACH).freq, chat = host && Y.ovCfg ? (Y.ovCfg().on ? 1 : 0) : -1;
    if (!/^(off|goal|normal|often|chatty)$/.test(freq)) freq = 'unset';
    var fc = settings('yagobi.fanchat'), rec = chat === 1 ? (fc.rec !== false ? 1 : 0) + (fc.pp !== false ? 2 : 0) : 0;
    return [S.ack || 0, freq, chat, S.webChange || 0, S.webFocus || 0, rec, S.webAt || ''].join(',');
  }
  function webEvent(e) {
    if (!e.newValue) return;
    if (e.key === ARR + '.at') S.webAt = /^[\d.-]{7,160}$/.test(e.newValue) ? e.newValue : '';   // where the chat stands: FM keeps its own menu clear of it
    else if (e.key === ARR + '.focus') S.webFocus = +e.newValue;
    else if (e.key === ARR + '.change') { S.webChange = +e.newValue; S.chatBefore = null; }
    else return;
    // A press can arrive just before Undo. Don't wait for another live match event.
    if (!S.pollBusy && S.lastData) Y.mods.infm.refresh();
  }
  function refreshSettings() {
    var page = Y.mods.ovck;
    if (page && page.isOpen()) page.core.reload();
  }
  // The tray may need to wake the stage before there is any chat to click.
  function wakeChat() {
    var ov = 'yagobi.overlay', fc = 'yagobi.fanchat', before = [];
    [ov, fc].forEach(function (key) {
      var item = settings(key), old = {};
      (key === ov ? ['on'] : ['on', 'ov']).forEach(function (k) {
        if (item[k] === false) { old[k] = item[k]; item[k] = true; }
      });
      if (Object.keys(old).length) { before.push([key, old]); localStorage.setItem(key, JSON.stringify(item)); }
    });
    S.chatBefore = before;
  }
  function arrangeSeen(j, host) {
    if (!host && j.easyHost) return;
    var on = j.arrange === true, match = host && on && j.arrangeMatch !== false, feed = typeof __http === 'function';
    try {
      if (on && !S.arr) {
        S.arr = true;
        if (Date.now() - (+localStorage.getItem(ARR) || 0) >= 300000) localStorage.setItem(ARR, String(Date.now()));
      }
      if (match && !S.stage) {
        S.stage = { at: Date.now() };
        localStorage.removeItem(ARR + '.at'); S.webAt = '';
        window.addEventListener('storage', webEvent);
      }
      var w = S.stage;
      // Both marks run out after five minutes; FM itself closes only when nobody touches it for that long.
      if (match && Date.now() - (w.seen || w.at) >= 60000) { w.seen = Date.now(); localStorage.setItem(ARR, String(w.seen)); }
      if (w) w.fm = typeof j.arrangeAt === 'string' ? j.arrangeAt : '';
      if (w) w.pieces = S.words.filter(function (k) { return /^(board|cap|scorer)chat$/.test(k); }).map(function (k) { return k.slice(0, -4); });
      if (Array.isArray(j.easy)) j.easy.forEach(function (cmd) {
        if (!cmd || !(cmd.n > (S.ack || 0))) return;
        var value = cmd.value;
        if (cmd.key === 'freq' && /^(off|goal|normal|often|chatty|unset)$/.test(value)) {
          var c = settings(COACH);
          if (value === 'unset') delete c.freq; else c.freq = value;
          if (Object.keys(c).length) localStorage.setItem(COACH, JSON.stringify(c)); else localStorage.removeItem(COACH);
          refreshSettings();
        } else if (cmd.key === 'details' && !feed && Y.loadMod) {
          Y.loadMod('ovck', function () {
            var page = Y.mods.ovck; if (page && !page.isOpen()) page.toggleMc();
            if (host && page) window.chrome.webview.postMessage('ov:details');
          });
        } else if (cmd.key === 'refresh') {
          if (w) w.reload = cmd.n;
          refreshSettings();
        } else if (cmd.key === 'chat' && host) {
          if (value === 'on') { wakeChat(); refreshSettings(); }
          if (value === 'undo' && S.chatBefore) {
            S.chatBefore.forEach(function (row) { localStorage.setItem(row[0], JSON.stringify(Object.assign(settings(row[0]), row[1]))); });
            S.chatBefore = null; value = 'blur'; refreshSettings();
          }
          if (w) { w.select = value; w.n = cmd.n; }
        }
        S.ack = cmd.n; S.needAck = true;
      });
      if (w) {
        var msg = JSON.stringify(w);
        if (S.webMsg !== msg) { localStorage.setItem(WEB, msg); if (!S.webMsg && Y.arrangeChat) Y.arrangeChat(true); S.webMsg = msg; }
        if (!match) {
          window.removeEventListener('storage', webEvent);
          localStorage.removeItem(WEB); localStorage.removeItem(ARR + '.reload'); localStorage.removeItem(ARR + '.change'); localStorage.removeItem(ARR + '.focus'); localStorage.removeItem(ARR + '.at');
          S.webFocus = S.webChange = 0; S.stage = S.webMsg = S.chatBefore = null;
          if (Y.arrangeChat) Y.arrangeChat(false);
        }
      }
      if (!on && S.arr) { S.arr = false; localStorage.removeItem(ARR); refreshSettings(); }
    } catch (e) { if (Y.diag) Y.diag('arrange', e); }
  }
  // rec-out-v1: 경기 기록 or 선수 기록 was switched on in '모든 오버레이 설정' inside FM, so it leaves the chat (what recSet of mod-ovck.js does for '따로'); false = back,
  // but only what was taken out here. One turn is said on several polls.
  function recSeen(r) {
    if (!r || typeof r !== 'object' || r.n === S.recN) return;
    S.recN = r.n; S.recTook = S.recTook || {};
    try {
      var c = JSON.parse(localStorage.getItem('yagobi.fanchat') || '{}') || {}, put = false;
      [['pp', 'pp'], ['info', 'rec']].forEach(function (p) {
        var apart = r[p[0]], inChat = c[p[1]] !== false;
        if (apart === true && inChat) { c[p[1]] = false; S.recTook[p[0]] = put = true; }
        else if (apart === false && !inChat && S.recTook[p[0]]) { c[p[1]] = true; S.recTook[p[0]] = false; put = true; }
      });
      if (put) localStorage.setItem('yagobi.fanchat', JSON.stringify(c));
    } catch (e) { }
  }
  function sendIfNeeded(d) {
    if (!S.on || S.pushBusy || !d) return;
    if (S.words.length === 1 && hasWord('scorer')) return;
    if (!S.varDirty && !liveMatchOf(d) && !S.lastSig && (S.fmFace == null || !photoDue(Date.now())) &&
        S.words.every(function (w) { return w === 'board' || w === 'capchat' || w === 'cap' || w === 'goal' || w === 'scorer'; })) return;
    var now = Date.now();
    if (now - S.pushAt < (Y.state && Y.state.lightGuard ? 2000 : 1000) && !S.varDirty) return;
    var bodyObj = buildPayload(d, now);
    // Keep just one stable signature for the rotation. Compare it independently
    // of short-lived announcements and serialize its payload only on change.
    var i = bodyObj.items.findIndex(function (v) { return v.id === 'board'; });
    var deck = i < 0 ? null : bodyObj.items.splice(i,1)[0];
    var deckSig = deck ? (deck === S.lastDeck ? S.lastBoardSig : JSON.stringify(deck)) : '';
    S.lastDeck = deck; S.lastBoardSig = deckSig;
    var sig = JSON.stringify(bodyObj);
    // Only timed notification slots require renewal. Stories, strips and speech
    // carry their own deadlines and must never be replayed by a heartbeat.
    var keepAlive = now - S.pushAt >= 6000 && bodyObj.items.some(function (it) {
      return it.id !== 'board' && it.id !== 'strip' && it.id !== 'note' && it.id !== 'cap';
    });
    if (!S.varDirty && sig === S.lastSig && deckSig === S.acceptedBoard && !keepAlive && !bodyObj.assistant) return;
    var wire = Object.assign({}, bodyObj);
    wire.items = bodyObj.items.map(function (v) {
      var until = v === ALERT.item ? ALERT.until : v === CAP.item ? CAP.until :
        v.id === 'strip' ? v.at + 6000 : 0;
      return until ? Object.assign({}, v, { ttl: Math.max(.001, (until - now) / 1000) }) : v;
    });
    if (deck) {
      if (deckSig === S.acceptedBoard && !S.varDirty) wire.boardSame = true;
      else wire.items.splice(i,0,deck);
    }
    var stable = sig;
    sig = JSON.stringify(wire);
    function tooLarge() { return sig.length > 64000 || (sig.length > 16000 && new TextEncoder().encode(sig).length > 64000); }
    if (tooLarge() && bodyObj.assistant) {
      delete wire.assistant;
      delete bodyObj.assistant;
      sig = JSON.stringify(wire);
      stable = JSON.stringify(bodyObj);
    }
    if (tooLarge()) return;
    if (bodyObj.assistant) { if (CAP.sentId === bodyObj.assistant.id) CAP.tries = (CAP.tries || 0) + 1; CAP.sentId = bodyObj.assistant.id; CAP.sentAt = now; }

    S.varDirty = false;
    S.pushBusy = true;
    S.pushAt = now;
    S.lastSig = stable;
    fetch('/api/infm/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: sig
    }).then(function (r) {
      if (!r.ok) throw 0;
      S.acceptedBoard = deckSig;
    }).catch(function () { S.lastSig = S.acceptedBoard = ''; if (bodyObj.assistant) CAP.sentId = ''; }).then(function () {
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
            var card = mod.goalModel(d, sh, cache); bootKeep(card, m); if (card) scorerUp(I.who);
            if (card && hasWord('scorerchat')) { if (mod.glassLease) relayScorerChat(m, mod.glassLease(card, scorerChatLook(), d, sh), mod.labLease && scorerChatLook() === 'w1' ? mod.labLease(card, d, sh) : ''); }
            else if (card) {
              var raw = JSON.stringify(card);
              // A UTF-16 code unit uses at most three UTF-8 bytes. Skip the encoding pass for normal cards.
              if (raw.length <= 5461 || new TextEncoder().encode(raw).length <= 16384) body.card = card;
              if (body.card && mod.labModel) { var story = mod.labModel(card, d, sh); if (story) body.story = story; }   // scorer-fm-v1: the web card's figures, for the one drawn in FM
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
      // rate-refill-v1 (jacob PC 12-23: 5.8 for the man who had just scored): FM's rating moves some seconds after the goal too, so the same 40 s watch it
      if (body.card) g.fill = { key: key, again: again, at: Date.now(), full: I.sh >= I.tdy && I.xg >= 0.005, r: I.r || 0 };
    }
    function again(d2) {
      if (!g.fill || g.fill.key !== key) return;
      if (FJ !== g || g.sent[key] !== token || Date.now() - g.fill.at > 40000) { g.fill = null; return; }   // v1b (Fable S-1): from the send, 40 s, so a goal replay does not eat it
      var m2 = liveMatchOf(d2, true), row = null;
      ((m2 && (mh ? m2.hMen : m2.aMen)) || []).forEach(function (p) { if (p && p.name && cn(p.name) === I.who) row = p; });
      var xg = row && row.xg != null ? +row.xg : null, shN = row && row.shots != null ? +row.shots : null;
      var full = shN >= I.tdy && xg >= 0.005, hit = I.ast ? [] : ((m2 && (mh ? m2.hInc : m2.aInc)) || []).filter(function (i) { return i && i.p2 && scorer(i.p) && Y.mcIncMin && Y.mcIncMin(i) === minute; });
      var late = hit.length === 1 && !/[?？]|^unknown$/i.test(hit[0].p2) && cn(hit[0].p2) !== I.who && (!(m2 && +(mh ? m2.hs : m2.as) < score)) ? cn(hit[0].p2) : '';
      var rose = !!(row && g.fill.r > 0 && +row.rating >= g.fill.r + 0.2 && +row.rating <= 10);
      if (!late && !rose && (!full || g.fill.full)) return;
      if (late) { I.ast = late; I.tdyA = 1; }
      if (rose) g.fill.r = 0;
      if (full && I.ast && !(g.fill.r > 0)) g.fill = null; else g.fill.full = full;
      var mod = Y.mods.fjcard;
      if (!mod || !mod.data || !mod.goalModel) return;
      if (full) { I.xg = xg; I.sh = shN; } if (row && row.rating > 0) { if (I.r > 0) I.r0 = +I.r; I.r = +row.rating; }
      try {
        var cache = {}, body2 = mod.data(d2, sh, cache), card2 = body2 && mod.goalModel(d2, sh, cache); bootKeep(card2, m2 || m); if (card2) scorerUp(I.who);
        if (!card2) return;
        if (hasWord('scorerchat')) { if (mod.glassLease) relayScorerChat(m2 || m, mod.glassLease(card2, scorerChatLook(), d2, sh), mod.labLease && scorerChatLook() === 'w1' ? mod.labLease(card2, d2, sh, true) : ''); return; }
        var raw = JSON.stringify(card2);
        if (raw.length > 5461 && new TextEncoder().encode(raw).length > 16384) return;
        body2.card = card2; if (mod.labModel) { var story2 = mod.labModel(card2, d2, sh); if (story2) body2.story = story2; } body2.goalNo = score; if (g.review) body2.review = g.review;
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
      relayScorerChat(); SCORER_UP = { who:'', until:0 };   // goal-stay-v4: a goal taken back takes its web card with it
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
    /* who-agree-v1 (jacob PC 12-22 Burnley 1-4: 38' Agba shown as 4' Atcheson, 88' Fadera as 72' Naujoks; FM's pop-up had the right
       name both times): when the pop-up for this goal number names one of our players and the record names someone else, the pop-up
       wins and the record's minute and assist are dropped */
    if (!c.og) try {
      var nw = String((d.liveMatch && d.liveMatch.ngWho) || S.ngWho || '').split('|');
      if (nw.length >= 6 && [nw[0], nw[1], nw[2]].join('|') === g.id && +nw[3] === c.score) {
        if (nw[4] === '1') { if (!c.who) c.og = true; }
        else {
          var nn = cn(nw.slice(5).join('|')), hit = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && cn(p.name) === nn; });
          if (nn && hit.length === 1 && (!c.who || (cn(c.who) !== nn && ln(c.who) !== ln(nn)))) {
            if (c.who) { c.incMn = null; c.incWho = ''; c.giOk = 0; c.ast = ''; c.today = 0; c.n = 0; c.fjk = null; c.fjMiss = 'popup-over-record'; }
            c.who = nn; c.fjSource = 'fm-popup';
          }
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

  // pp-once-v1 (jacob 12-23 "경기 시작하고 채팅창 시작할 때 그 전에 있던 선수기록이 떴다가 변하던"; PC logs: at every kick-off the board in FM stood
  // for about 2 s, then 'pp: off'): the word used to follow the strip's first beat, so FM drew its own 선수 기록 판 until the chat window was
  // up, again after half time and at the end. With the strip chosen (채팅 위) the word is now said from before the kick-off. The board in FM
  // still steps in when the strip really does not come: after 10 s of running clock without a beat, until the next beat.
  function cppWant(d, now) {
    if (now - (+localStorage.getItem('yagobi.chatpp.at') || 0) < 6000) { S.ppRun = 0; return true; }
    var m = liveMatchOf(d, true), fc = JSON.parse(localStorage.getItem('yagobi.fanchat') || '{}') || {}, ov = JSON.parse(localStorage.getItem('yagobi.overlay') || '{}') || {};
    if (!m || fc.pp === false || fc.on === false || fc.ov === false || !(ov.on == null || ov.on === true) || !(window.chrome && window.chrome.webview)) { S.ppRun = 0; return false; }
    var id = [m.date || '', m.home || '', m.away || ''].join('|');
    if (id !== S.ppId) { S.ppId = id; S.ppRun = 0; S.ppTime = m.time; }
    if (m.time !== S.ppTime && m.overview !== 'True') S.ppRun += Math.min(3000, Math.max(0, now - (S.ppAt || now)));
    S.ppTime = m.time; S.ppAt = now;
    return S.ppRun < 10000;
  }

  function decisionVisible(token) {
    var a = S.dc;
    if (a && token === 'decide|' + a.row.at && Y.saveJson && Y.saveJson('yagobi.dcshown.' + a.career, a.row) !== false) S.dc = null;
  }
  function poll(d) {
    var now = Date.now();
    // merge 12-14: with the lab switch off and no live match, ask /api/infm only every 15 s (one tiny GET), not every second
    // Fable 611 FIX-1: 1 s only while the lab channel is on; 30 s otherwise (also in a match); an old DLL (404) stops asking this session
    if (S.dead) return;
    holdPieces(now);
    var gap = S.on || (d && d.liveMatch && d.liveMatch.infm === true && liveMatchOf(d)) ? 900 : 30000;
    // chat-pp-v1: while the chat window shows its 선수 기록 strip (a beat every 2 s) the poll says so, and FM leaves its own board out.
    // The word must keep arriving (the core forgets it after 8 s), so the slow poll comes down to 3 s meanwhile; one last poll says it stopped.
    var cpp = false; try { cpp = cppWant(d, now); } catch (e) { }
    if (cpp || S.cpp) gap = Math.min(gap, cpp ? 3000 : 0);
    try { if (Date.now() - (+localStorage.getItem('yagobi.arrange') || 0) < 300000) gap = Math.min(gap, 900); } catch (e) { }   // arrange-v1: '다 됐어요' in FM ends the web side at once
    if (S.needAck) gap = Math.min(gap, 900);
    if (S.pollBusy || now - S.pollAt < gap) { sendIfNeeded(d); return; }
    S.cpp = cpp;
    S.pollBusy = true;
    S.pollAt = now;
    var lookStamp = Y.matchSet && Y.matchSet.stamp();
    // one-host-v1 (jacob PC 12-23 "왔다갔다한다": a second page opened in a plain browser said web=0 every second and the looks flipped
    // between web and in-FM): only a page inside Yagobi's own window may say which look is on; any other page leaves the word out.
    var inHost = !!(window.chrome && window.chrome.webview);
    var query = inHost ? '?web=' + (webHostOk(now) ? 1 : 0) + pagePicks() + '&cpp=' + (cpp ? 1 : 0) : '';
    var easy = easyQuery(inHost);
    if (easy) query += (query ? '&' : '?') + 'easy=' + easy;
    fetch('/api/infm' + query, { cache: 'no-store' })
      .then(function (r) { if (r.status === 404) S.dead = true; return r.ok ? r.json() : null; })
      .then(function (j) {
        S.pollBusy = false;
        var hadBoard = S.on && boardWord(), hadScorer = S.on && hasWord('scorer');
        S.on = !!(j && j.on);
        if (j?.dcSeen) decisionVisible(j.dcSeen);
        S.words = (j && Array.isArray(j.words)) ? j.words : [];
        if (hadBoard !== (S.on && boardWord())) {
          S.lastSig = S.acceptedBoard = '';
          PN.deck = PN.source = null; PN.calcAt = 0;
        }
        relayChatCaption(S.lastData || d, j && j.capChatUntil);
        if (j && inHost && !S.firstArrange) {
          S.firstArrange = true;
          if (!j.arrange && localStorage.getItem(WEB)) {
            localStorage.removeItem(WEB); localStorage.removeItem(ARR);
          }
        }
        if (j) S.okAt = Date.now();
        if (j && easy) S.needAck = false;
        if (j && (S.arr || j.arrange || j.easy)) arrangeSeen(j, inHost);
        if (inHost && j) recSeen(j.rec);
        S.fmFace = j && typeof j.face === 'string' ? j.face : null;
        S.cfg = (j && j.cfg) || null;
        if (S.cfg) ovTimeMirror(S.cfg.times);
        S.ngWho = (j && typeof j.ngWho === 'string') ? j.ngWho : '';   // ng-web-v2
        if (j && Y.matchSet) Y.matchSet.accept(S.cfg, lookStamp);
        // Publish the active FM pieces to the main-window settings and chat.
        try {
          var pcs = S.on ? ',' + S.words.join(',') + ',' : '';
          var changed = pcs !== S.pcs || pcs !== (localStorage.getItem('yagobi.infm.pcs') || '');
          if ((j || S.dead) && now >= (+localStorage.getItem('yagobi.infm.pcsAt') || 0)) {
            localStorage.setItem('yagobi.infm.pcsAt', String(now));
            if (changed) {
              if (pcs) localStorage.setItem('yagobi.infm.pcs', pcs);
              else localStorage.removeItem('yagobi.infm.pcs');
              S.pcs = pcs;
            }
          } else changed = false;
          if (changed && Y.ovApply) Y.ovApply();
        } catch (e) { }
        if (!S.on || !fjWanted()) FJ = null;
        else if (S.ngWho && FJ && FJ.cur && !FJ.cur.who && S.lastData) fjTick(S.lastData);   // ng-web-v2: a pending goal gets the pop-up name now, not at the next data tick
        else if (!hadScorer) {
          // A late GET must not replay its pre-VAR score over a newer live tick.
          if (!FJ || S.lastData === d) fjTick(d);
          if (S.lastData !== d) fjTick(S.lastData);
        }
        if (!S.on) { S.lastSig = S.acceptedBoard = ''; S.race87 = null; }
        else sendIfNeeded(S.lastData || d);
      })
      .catch(function () {
        S.pollBusy = false;
        // FM closed in the middle of it: ten seconds without an answer give the chat its own window back.
        if (S.stage && Date.now() - S.okAt > 10000) arrangeSeen({ arrange: false }, true);
      });
  }

  function shouldRun(d) {
    if (liveMatchOf(d)) return true;
    return !!(d && d.club);
  }

  function tick(d) {
    if (Y.said7) Y.said7.tick(d);
    S.lastData = d;
    if (chatValue && !liveMatchOf(d, true)) clearChatCaption();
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

  Y.mods.infm = { tick: tick, cancelGoal: cancelGoal, refresh: function () {
    if (S.dead || !S.lastData) return;
    S.pollAt = 0; poll(S.lastData);
  } };
})();
