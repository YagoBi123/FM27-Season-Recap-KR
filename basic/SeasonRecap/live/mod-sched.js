/* Yagobi — 🧾 경기 전 점검표 · 🗓 시즌 달력 (mod-sched.js), next major. Loaded by mod-qol.js the day before / the day of a
   match, or when 훈련 · 일정 opens. Both share one fixture list (the mod's season list d.fixtures; before the mod update:
   our match archive + recent + next) and one "how tight is the schedule" count.
   🧾 점검표 : a band on top of 대시보드 on match day (and the day before): our side's problems, red → yellow → green
              (injured starters, low condition, yellow cards piling up, low match sharpness, unhappy players), the next
              matches with rest days and who could rest → who could play (same position, fresher). Yagobi never picks the
              team: the line-up stays FM's.
   🗓 달력   : on 훈련 · 일정, a season strip (one square per match, coloured by result) and a month calendar with the
              competition of every match, tight spells, international breaks (guessed from gaps) and dates to watch.
   Only numbers FM shows on screen; nothing is sent to FM; nothing runs during a live match. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.sched) return;
  var esc = Y.esc, S = { d: null, mon: null, fil: 'all', open: null };
  function lget(k, f) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } }
  function lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function live() { try { return Y.matchOn ? Y.matchOn() : false; } catch (e) { return false; } }
  function day(s) { return String(s || '').slice(0, 10); }
  function dnum(s) { var t = Date.parse(day(s)); return isNaN(t) ? null : Math.round(t / 864e5); }
  function md(s) { var m = String(s || '').match(/\d{4}-(\d\d)-(\d\d)/); return m ? (+m[1]) + '.' + (+m[2]) : '';   /* cons-date-v1 */ }
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function wd(s) { var t = Date.parse(day(s)); return isNaN(t) ? '' : WD[new Date(t).getUTCDay()]; }
  function ln(n) { return Y.lastName ? Y.lastName(n) : n; }
  function cfg() { var c = lget('yagobi.qol.check', null) || {}; return { auto: c.auto !== false, friendly: !!c.friendly, cond: +c.cond || 75 }; }
  function setCfg(k, v) { var c = lget('yagobi.qol.check', null) || {}; c[k] = v; lset('yagobi.qol.check', c); }

  // ── competitions ─────────────────────────────────────────
  function compKind(c) {
    c = String(c || '');
    if (/친선|friendl|프리시즌|pre-?season|테스티모니얼|testimonial/i.test(c)) return 'fr';
    if (/트로피|trophy|vertu/i.test(c)) return 'tr';
    if (/EFL ?컵|리그 ?컵|카라바오|carabao|league cup|코파 델 레이|DFB|쿠프 드|coppa/i.test(c)) return 'lc';
    if (/FA ?컵|FA cup|[실쉴]드|슈퍼컵|shield/i.test(c)) return 'fa';
    if (/챔피언스 ?리그|유로파|컨퍼런스|UEFA|champions league|europa|conference/i.test(c)) return 'eu';
    if (/플레이오프|play-?off/i.test(c)) return 'po';
    return 'lg';
  }
  var CK = { lg: ['리그', '#4f8ff7'], fa: ['FA컵', '#f2c14e'], lc: ['리그컵', '#33c27f'], tr: ['트로피', '#2dbeb4'], eu: ['유럽', '#a77bf3'], po: ['플레이오프', '#e8a33d'], fr: ['친선', '#8a93a0'] };
  function compShort(c) { return Y.qol && Y.qol.compShort ? Y.qol.compShort(c) : String(c || '').slice(0, 12); }
  function stageTxt(f) { var s = String(f.s || ''); if (!s) return compShort(f.c); return (compShort(f.c) + ' ' + s.replace(/라운드/, 'R')).slice(0, 18); }

  // ── one fixture list ─────────────────────────────────────
  function calTeam(name) { return String(Y.cleanName ? Y.cleanName(name || '') : name || '').replace(/\s+/g, '').toLowerCase(); }
  function calKey(date, opponent, home) {
    var o = calTeam(opponent);
    return o && home != null && /^\d{4}-\d\d-\d\d$/.test(day(date)) ? day(date) + (home ? '|H|' : '|A|') + o : '';
  }
  function fixtures(d, wantFr, reports) {
    var out = [], seen = {};
    function add(f) { if (!f || !f.d) return; var k = day(f.d) + '|' + String(f.o || '').replace(/\s/g, ''); if (seen[k]) { var o = seen[k]; if (!o.r && f.r) { o.r = f.r; o.gf = f.gf; o.ga = f.ga; } if (!o.s && f.s) o.s = f.s; return; } seen[k] = f; out.push(f); }
    (d.fixtures || []).forEach(function (f) { add({ d: day(f.d), c: f.c, s: f.s, o: f.o, h: f.h == null ? null : !!f.h, l: !!f.l, r: f.r && /^[WDL]$/.test(f.r) ? f.r : '', gf: f.gf, ga: f.ga }); });
    (d.recent || []).forEach(function (g) { add({ d: day(g.date), c: g.comp, s: g.stage, o: g.opp, h: g.home == null ? null : !!g.home, l: !!g.league, r: g.res || '', gf: g.gf, ga: g.ga }); });
    (d.next || []).forEach(function (g) { add({ d: day(g.date), c: g.comp, s: g.stage, o: g.opp, h: g.home == null ? null : !!g.home, l: !!g.league, r: '' }); });
    try {
      var club = Y.cleanName ? Y.cleanName(d.club) : d.club;
      (Y.mcStore(d).list || []).forEach(function (r) {
        if (!r || !r.date || r.hs == null) return; var mh = r.mineHome != null ? r.mineHome : (Y.cleanName ? Y.cleanName(r.home) : r.home) === club, gf = +(mh ? r.hs : r['as']), ga = +(mh ? r['as'] : r.hs);
        if (reports) {
          var ours = calTeam(d.club), h = calTeam(r.home), a = calTeam(r.away);
          if (!ours || (h === ours) === (a === ours) || r['as'] == null) return;
          var atHome = h === ours;
          if (r.mineHome != null && !!r.mineHome !== atHome) return;
          var key = calKey(r.date, atHome ? r.away : r.home, atHome);
          if (key) reports[key] = reports[key] === undefined && !r.restored && r.id ? r.id : null;
          mh = atHome; gf = +(mh ? r.hs : r['as']); ga = +(mh ? r['as'] : r.hs);
        }
        add({ d: day(r.date), c: r.comp, o: mh ? r.away : r.home, h: !!mh, l: compKind(r.comp) === 'lg', r: gf > ga ? 'W' : gf < ga ? 'L' : 'D', gf: gf, ga: ga });
      });
    } catch (e) { }
    /* cal-fr-v1 (브라이튼 7/30: the July calendar had 1 of 3 friendlies): the month grid also shows FM's friendlies (played + to come) */
    if (wantFr && !(Y.held && Y.held('cal-fr'))) (d.friendlies || []).forEach(function (g) { add({ d: day(g.date), c: g.comp || '친선 경기', o: g.opp, h: g.home == null ? null : !!g.home, l: false, r: g.res || '', gf: g.gf, ga: g.ga, fr: 1 }); });
    return out.filter(function (f) { return wantFr || compKind(f.c) !== 'fr'; }).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
  }
  // tight spells: n matches inside a window of days
  function tight(F, from) {
    var up = F.filter(function (f) { return !from || f.d >= from; }), out = [];
    for (var i = 0; i < up.length; i++) {
      var best = null;
      [[3, 2], [7, 3], [10, 4]].forEach(function (w) { var j = i + w[1] - 1; if (j < up.length && dnum(up[j].d) - dnum(up[i].d) < w[0] + (w[1] > 2 ? 1 : 0)) best = { a: i, b: j, days: dnum(up[j].d) - dnum(up[i].d) + 1, n: w[1] }; });
      if (best && !out.some(function (o) { return best.a <= o.b; })) out.push(best);
    }
    return out.map(function (o) { return { from: up[o.a].d, to: up[o.b].d, n: o.n, days: o.days, list: up.slice(o.a, o.b + 1) }; });
  }
  function gaps(F) {   // a league gap of 12+ days in the season = an international break (guess)
    var L = F.filter(function (f) { return compKind(f.c) === 'lg'; }), out = [];
    for (var i = 1; i < L.length; i++) { var g = dnum(L[i].d) - dnum(L[i - 1].d); if (g >= 12 && g <= 20) out.push([dnum(L[i - 1].d) + 2, dnum(L[i].d) - 2]); }
    return out;
  }

  // date-sync-v3: FM's own date when the 진행 watcher has it ahead of the dashboard's last read (app topDate).
  function gd(d) { try { return Y.topDate ? Y.topDate(d) : d.gameDate; } catch (e) { return d && d.gameDate; } }
  // ══ 🧾 경기 전 점검표 ══════════════════════════════════════
  function lastXI(d) {
    try {
      var club = Y.cleanName ? Y.cleanName(d.club) : d.club, cn = function (x) { return String(Y.cleanName ? Y.cleanName(x || '') : x || '').replace(/\s+/g, ''); }, c0 = cn(d.club), same = function (x) { var a = cn(x); return !!a && !!c0 && (a === c0 || a.indexOf(c0) >= 0 || c0.indexOf(a) >= 0); };
      var L = (Y.mcStore(d).list || []).filter(function (r) { return r && r.hs != null && (r.hMen || r.aMen) && (same(r.home) || same(r.away)); }), r = L[L.length - 1]; if (!r) return [];   /* cid-move-v1: the last XI of THIS club (a manager who moved keeps his old club's matches) */
      var mh = r.mineHome != null ? r.mineHome : (Y.cleanName ? Y.cleanName(r.home) : r.home) === club;
      return ((mh ? r.hMen : r.aMen) || []).slice(0, 11).map(function (m) { return Y.cleanName ? Y.cleanName(m && m.name || '') : m && m.name; }).filter(Boolean);
    } catch (e) { return []; }
  }
  function grp(p) { var g = String(p.group || p.pos || '').toUpperCase(); if (p.keeper || /^GK/.test(g)) return 'GK'; if (/^D|CB|FB|WB|RB|LB|SW/.test(g)) return /CB|DC|SW/.test(g) || g === 'DF' || g === 'D' ? 'CB' : 'FB'; if (/^M|DM|AM|CM/.test(g)) return 'MF'; if (/^F|ST|CF|W/.test(g)) return 'FW'; return 'MF'; }
  // grp-best-v1 (버밍엄 QPR전: Solis, DM/M(C), was shown as FB and Buchanan D/WB(L) offered for him): the DLL's position group (from FM's
  // best position) decides first; the raw position text only when there is no group
  var GRP_OF = { GK: 'GK', CB: 'CB', FB: 'FB', DM: 'MF', CM: 'MF', AM: 'MF', MF: 'MF', W: 'FW', ST: 'FW', FW: 'FW' };
  function grpOf(p) { var g = String(p.group || '').toUpperCase(), ps = String(p.pos || '').toUpperCase(); if (p.keeper) return 'GK'; if (GRP_OF[g]) return GRP_OF[g]; if (p.keeper || g === 'GK' || /^GK/.test(ps)) return 'GK'; if (/D\s*\(?[RL]|WB|FB|RB|LB/.test(ps)) return 'FB'; if (/^D|CB|DC/.test(ps) || g === 'DF' || g === 'DEF') return 'CB'; if (/ST|CF|FW|^F/.test(ps) || g === 'FW' || g === 'ATT') return 'FW'; return grp(p) === 'GK' ? 'GK' : grp(p); }
  var GN = { GK: 'GK', CB: 'CB', FB: 'FB', MF: 'MF', FW: 'FW' };
  function ycOf(d) { var o = {}; ((d.stats && d.stats.players) || []).forEach(function (x) { if (x && x.s && x.s.yc) o[x.id != null ? 'i' + x.id : 'n' + x.name] = +x.s.yc; }); return function (p) { return o[p.id != null ? 'i' + p.id : 'n' + p.name] || o['n' + p.name] || 0; }; }
  function mor(p) { try { return Y.moraleLevel ? Y.moraleLevel(p.morale) : 3; } catch (e) { return 3; } }
  function nameKey(n) { return Y.cleanName ? Y.cleanName(n || '') : n; }
  // intl-v1 (QA 1/10 애크링턴: FM's 로테이션 put 백승호, away with his country, on the bench and 경기로 이동 stopped): a player FM marks with
  // a return date from international duty (training read, InternationalReturnDate) is away until then.
  function pDate(t) { t = String(t || '').trim(); if (!t) return ''; var pk = t.match(/Data1\s*=\s*(\d+)/); if (pk) { var n = +pk[1], yr = Math.floor(n / 131072), doy = Math.floor((n % 131072) / 256); if (yr < 1900 || yr > 2200 || doy < 1 || doy > 366) return '?'; var dt = new Date(Date.UTC(yr, 0, doy)); return dt.toISOString().slice(0, 10); }   /* intret-v1: FM's packed date (year << 17 | day of year << 8), as GameText.TryParseGameDate */ var m = t.match(/(\d{4})\D{1,3}(\d{1,2})\D{1,3}(\d{1,2})/); if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
    m = t.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/); if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); var x = Date.parse(t); return isNaN(x) ? '?' : new Date(x).toISOString().slice(0, 10); }
  function intlOf(d) { var o = {}, today = day(gd(d)), nx = null; try { nx = fixtures(d).filter(function (f) { return f.d >= today; })[0]; } catch (e) { } today = nx ? day(nx.d) : today; /* away on the day of the next match */ (((d.training || {}).players) || []).forEach(function (t) { if (!t || !t.name || !t.intReturn) return; var r = pDate(t.intReturn); if (r === '?') { var km = String(t.intReturn).match(/(\d{1,2})\s*월\s*(\d{1,2})/); if (km && /^\d{4}/.test(today)) { var yy = +today.slice(0, 4), mm = +km[1]; if (mm < +today.slice(5, 7) - 6) yy++; r = yy + '-' + ('0' + mm).slice(-2) + '-' + ('0' + km[2]).slice(-2); } } if (r && r !== '?' && r >= today) o[nameKey(t.name)] = r;   /* intl-v2 (버밍엄 QPR전: Gray · Solis were '차출 중' while FM had them fit and they started): only a readable return date on/after match day counts */ }); return o; }
  // avail-mail-v1 (버밍엄 QPR전 1/16: 백승호 away at the Asian Cup was offered as Bird's stand-in and Gardner-Hickman, out with a cold
  // ('Gardner-Hickman, 병에 걸리다'), was on no list): FM's own inbox news about OUR players (ill, suspended, called up, asking for a talk
  // or a move) is kept per career with the day it came, and the 점검표 reads it next to the injury list. Read only; ends by itself.
  var AM_ILL = /병에\s*걸|감기|독감|장염|몸살|바이러스|\billness\b|\bill\b|virus/i, AM_SUS = /출장\s*정지|징계|제재\s*한도|suspen|ban\b/i, AM_BACK = /회복|완쾌|나았|복귀|돌아왔|recover|return/i,
    AM_INTL = /(대표팀|국가대표|아시안컵|네이션스컵|네이션스 컵|월드컵|유로\s*20\d\d|코파|A매치|U-?\d\d)[^.\n]{0,40}(소집|차출|발탁|명단|합류)|(소집|차출|발탁)[^.\n]{0,30}(대표|아시안컵|네이션스|월드컵)|international\s+(call|duty)|called up/i,
    AM_TALK = /면담|불만|(임대|이적)\s*(을|를)?\s*(요청|원해|원함|원한)|떠나고\s*싶|wants? (a )?(loan|move|transfer)|unhappy/i;
  function amKey(d) { return Y.careerKey ? Y.careerKey(d, 'availmail') : 'yagobi.availmail.' + (d.career || d.club); }
  function amAgo(it, g) {   // the mail's game day: FM's 'time'/'age' text when readable, else the day we first saw it
    var t = String((it && (it.time || '')) || '') + ' ' + String((it && it.age) || ''), r = pDate(it && it.time); if (r && r !== '?') return r;
    var n = /오늘|today/i.test(t) ? 0 : /어제|yesterday/i.test(t) ? 1 : (function () { var m = t.match(/(\d+)\s*(일|day)/i); if (m) return +m[1]; m = t.match(/(\d+)\s*(주|week)/i); return m ? 7 * m[1] : null; })();
    if (n == null || !/^\d{4}-\d\d-\d\d$/.test(g)) return null; return new Date(Date.parse(g) - n * 864e5).toISOString().slice(0, 10);
  }
  // am-rewind-v1 (버밍엄: the 5/1 board-meeting mail stayed in 할 일 after an older save, 4/26, was loaded): mail news from after the
  // game's day belongs to the other play, so it goes, and so do the ids first seen then (the same mail may come again)
  function amTrim(M, g) {
    if (!M || !M.P || !/^\d{4}-\d\d-\d\d$/.test(g)) return false; var ch = false;
    Object.keys(M.P).forEach(function (n) { var P = M.P[n] || {}; Object.keys(P).forEach(function (k) { if (P[k] && P[k].at > g) { delete P[k]; ch = true; } }); });
    Object.keys(M.ids || {}).forEach(function (k) { if (M.ids[k] > g) { delete M.ids[k]; ch = true; } });
    return ch;
  }
  function amLearn(j) {
    try {
      var d = S.d || (Y.state && Y.state.data); if (!d || !d.club || !j || !j.items || !j.items.length) return;
      var g = day(j.date || gd(d)); if (!/^\d{4}-\d\d-\d\d$/.test(g)) return;
      var K = amKey(d), M = lget(K, null) || {}, first = !M.seeded, ch = !M.seeded; M.seeded = 1; M.ids = M.ids || {}; M.P = M.P || {}; if (amTrim(M, g)) ch = true;
      var names = (d.squad || []).filter(function (p) { return p && p.name && !p.loanedOut; }).map(function (p) { var n = nameKey(p.name), l = ln(n); return [n, l && l.length > 3 && l !== n ? l : '']; });
      j.items.forEach(function (it) {
        if (!it) return; var id = String(it.id || it.title || ''); if (!id || M.ids[id]) return; M.ids[id] = g; ch = true;
        var t = String(it.title || ''), b = String(it.body || '').slice(0, 300), at = amAgo(it, g); if (!at && first) return; at = at || g;
        if (at > g || (Date.parse(g) - Date.parse(at)) / 864e5 > 40) return;
        var who = function (s) { return names.filter(function (n) { return s.indexOf(n[0]) >= 0 || (n[1] && s.indexOf(n[1]) >= 0); }).map(function (n) { return n[0]; }); };
        var kind = AM_SUS.test(t) ? 'sus' : AM_INTL.test(t) || AM_INTL.test(b) && /대표|소집|차출|international/i.test(t) ? 'intl' : AM_ILL.test(t) ? 'ill' : AM_TALK.test(t) ? 'talk' : '';
        // board-mail-v1 (버밍엄 1/16 운영진 '한 달 유예' = 경질 경고, 야고비는 조용함): the board's warning is kept as a club line
        if (/운영진|이사회|보드|최후\s*통첩|경질|유예|board|ultimatum/i.test(t) && /회의|경고|유예|통첩|신뢰|불만|meeting|warning|confidence/i.test(t + ' ' + b)) { var C0 = M.P._club = M.P._club || {}; if (!C0.board || C0.board.at <= at) C0.board = { at: at, t: t.slice(0, 60) }; return; }
        if ((!kind && !/대표팀\s*요약|international\s+summary/i.test(t)) || /은퇴|retire/i.test(t)) return;
        // FM27 KR titles (버밍엄 12-06): '경고 횟수 제재 한도 도달' (name in the body) · 'Bellingham, Lund를 징계하다' (press) · '대표팀 요약' (scout:
        // one sentence per player, only a sentence that says called up / joined counts)
        var W = who(t); if (!W.length && (kind === 'intl' || kind === 'sus')) W = who(b);
        if (/대표팀\s*요약|international\s+summary/i.test(t)) { kind = 'intl'; W = []; String(it.body || '').slice(0, 2000).split(/[.\n!?]+/).forEach(function (sen) { if (/소집|차출|합류|발탁|명단에\s*(포함|들)|called up/i.test(sen) && !/복귀|돌아/.test(sen)) who(sen).forEach(function (n) { if (W.indexOf(n) < 0) W.push(n); }); }); }
        if (!W.length || W.length > 6) return;
        var back = AM_BACK.test(t) && kind !== 'sus' && kind !== 'talk', nm = kind === 'sus' ? +((t + ' ' + b).match(/(\d+)\s*경기/) || [0, 1])[1] || 1 : 0;
        W.forEach(function (n) { var P = M.P[n] = M.P[n] || {}; if (back) { if (P[kind] && P[kind].at <= at) { delete P[kind]; } return; }
          // talk-note-v1 (season-end list A3 선수 불만 미리 알림: Klarer 면담, Duksch 임대 요구): a new talk / unhappy mail is one quiet 알림함 line
          if (kind === 'talk' && !first && (!P.talk || P.talk.at < at) && Y.onNote) { try { Y.onNote('💬', ln(n) + ' · ' + (t.split(n).join('').split(ln(n)).join('').replace(/^[\s,·:]+/, '') || '면담 요청').slice(0, 40), 'FM 편지 · 선수단 › 스쿼드의 \'불만\' 필터에서 같이 봐요', 'squad'); } catch (e2) { } }
          if (!P[kind] || P[kind].at <= at) P[kind] = { at: at, t: t.slice(0, 60), n: nm || undefined }; });
      });
      var ks = Object.keys(M.ids); if (ks.length > 400) ks.sort(function (a, b) { return M.ids[a] < M.ids[b] ? -1 : 1; }).slice(0, ks.length - 300).forEach(function (k) { delete M.ids[k]; });
      if (ch) lset(K, M);
    } catch (e) { }
  }
  var amAt = 0;
  function amPull() {   // one read of FM's inbox on the match day card, at most every 10 minutes, never in a match
    if (live() || Date.now() - amAt < 600000) return; amAt = Date.now();
    try { fetch('/api/inbox', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.items) { amLearn(j); S.amSeen = Date.now(); try { if (Y.state && Y.state.view === 'now') bandPaint(); } catch (e) { } } }).catch(function () { }); } catch (e) { }
  }
  function amOf(d) {   // { name: {ill|sus|intl|talk: {at,t,n}} } still in force on match day
    var M = lget(amKey(d), null), out = {}; if (!M || !M.P) return out; amTrim(M, day(gd(d)));
    var F = fixtures(d), today = day(gd(d)), nx = F.filter(function (f) { return f.d >= today && !f.r; })[0], md0 = nx ? nx.d : today;
    var played = function (at) { return F.filter(function (f) { return f.r && f.d > at && f.d <= today; }).length; };
    var appeared = function (n, at) { try { var club = Y.cleanName ? Y.cleanName(d.club) : d.club; return (Y.mcStore(d).list || []).some(function (r) { if (!r || !r.date || day(r.date) <= at) return false; var mh = r.mineHome != null ? r.mineHome : (Y.cleanName ? Y.cleanName(r.home) : r.home) === club; return ((mh ? r.hMen : r.aMen) || []).some(function (m) { return m && nameKey(m.name) === n; }); }); } catch (e) { return false; } };
    var TR = {}; (((d.training || {}).players) || []).forEach(function (t) { if (t && t.name) TR[nameKey(t.name)] = t; });
    Object.keys(M.P).forEach(function (n) {
      var P = M.P[n], o = {}, age = function (x) { return (Date.parse(md0) - Date.parse(x.at)) / 864e5; };
      if (P.ill && age(P.ill) <= 6 && !appeared(n, P.ill.at) && !(TR[n] && TR[n].injured === false && age(P.ill) > 2)) o.ill = P.ill;
      if (P.sus && played(P.sus.at) < (P.sus.n || 1) && age(P.sus) <= 60) o.sus = P.sus;
      if (P.intl && age(P.intl) <= 45 && !appeared(n, P.intl.at)) { var rt = TR[n] && TR[n].intReturn ? pDate(TR[n].intReturn) : ''; if (!(rt && rt !== '?' && rt < md0) && !(TR[n] && (!TR[n].intReturn || rt === '?') && age(P.intl) >= 2) && !(age(P.intl) > 14 && !(rt && rt !== '?' && rt >= md0))) o.intl = P.intl; }   /* intl-back-v2 (PC 12-09 10/23: 3 men still '차출'): a break lasts under two weeks; older call-ups need FM's return date on/after match day */   /* intl-back-v1 (PC 12-09 울브스전: 4 men still '대표팀 차출' after the break): FM's training list has him with no return date = back */
      if (P.talk && age(P.talk) <= 10) o.talk = P.talk;
      if (P.board && age(P.board) <= 35) o.board = P.board;
      if (Object.keys(o).length) out[n] = o;
    });
    return out;
  }
  function check(d) {
    var C = cfg(), sq = (d.squad || []).filter(function (p) { return p && p.name && !p.loanedOut; }), xi = lastXI(d), yc = ycOf(d), out = { r: [], y: [], g: [] };
    var noInjury = !(d.injuries || []).length;
    var noMore = !(d.next || []).length && (d.seasonComplete || (d.status && d.status.remaining === 0));   // no-match-v1 (PC 12-24): after the last match, condition, sharpness and cards are not things to do before a match
    var inj = {}; (d.injuries || []).forEach(function (x) { inj[nameKey(x.player)] = x; });
    // pre-inj-v1 (PC 12-05: an injured keeper on FM's bench stopped the kick-off): once FM has the match-day squad (선발 + 후보), an injured man in it is a red line.
    var PICK = {}; try { var lm0 = d.liveMatch && d.liveMatch.match; if (lm0 && !lm0.done) { var mh0 = lm0.mineHome != null ? !!lm0.mineHome : lm0.home === d.club; ((mh0 ? lm0.hMen : lm0.aMen) || []).concat((mh0 ? lm0.hBench : lm0.aBench) || []).forEach(function (q) { if (q && q.name) PICK[nameKey(q.name)] = 1; }); } } catch (e) { }
    var INT = intlOf(d), md = function (r) { return r && r !== '?' ? +r.slice(5, 7) + '.' + +r.slice(8, 10) : ''; };
    var regular = sq.slice().sort(function (a, b) { return (b.starts || 0) - (a.starts || 0) || (b.minutes || 0) - (a.minutes || 0); }).slice(0, 14).map(function (p) { return p.name; });
    // avail-mail-v1: FM's current eleven (팀 선택) first, then the last match's, then the regulars
    // fm-xi-v1 (PC 12-24: 'Gray · FM 선발' while FM's tactics screen had Millar there): d.lineup is the season's most used eleven; only xiNow's 'fm' is FM's pick
    var XN = Y.xiNow ? Y.xiNow(d) : null, FMXI = (XN && XN.xiSrc === 'fm' ? XN.lineup : []).map(function (x) { return x && x.name ? nameKey(x.name) : ''; }).filter(Boolean).slice(0, 11);
    var starters = FMXI.length >= 9 ? FMXI : xi.length >= 9 ? xi : regular.map(nameKey), sLbl = FMXI.length >= 9 ? 'FM 선발' : xi.length >= 9 ? '지난 경기 선발' : '주전';
    var AM = amOf(d), TRI = {}; (((d.training || {}).players) || []).forEach(function (t) { if (t && t.name && t.injured) TRI[nameKey(t.name)] = t; });
    sq.forEach(function (p) {
      var k = nameKey(p.name), start = starters.indexOf(k) >= 0, reg = regular.indexOf(p.name) >= 0, ij = inj[k], am = AM[k] || {}, imp = start || reg || PICK[k];
      if (p.injured || TRI[k] || am.ill) noInjury = false;
      if (INT[k]) (reg || start ? out.r : out.y).push({ p: p, t: '국가대표 차출 · FM에서 복귀일 확인', v: '<b class="bd">🌍 ' + (md(INT[k]) ? md(INT[k]) + ' 복귀' : '차출 중') + '</b>', sc: reg || start ? 95 : 45 });
      else if (am.intl) (imp ? out.r : out.y).push({ p: p, t: 'FM 소식: 대표팀 차출 · 복귀일 확인', v: '<b class="bd">🌍 차출 중</b>', sc: imp ? 95 : 45, off: 1 });
      if (am.sus) (imp ? out.r : out.y).push({ p: p, t: 'FM 소식: 출장 정지' + (am.sus.n > 1 ? ' ' + am.sus.n + '경기' : '') + ' · 적용 대회 확인', v: '<b class="bd">🟥 정지</b>', sc: imp ? 120 : 50, off: 1 });
      var ill = !ij && (am.ill || TRI[k] || p.injured);
      if (ill) { (imp ? out.r : out.y).push({ p: p, t: (am.ill ? 'FM 소식: 병 · 아픔' : 'FM 부상 표시') + (PICK[k] ? ' · FM 명단 확인' : ' · 출전 여부 확인'), v: '<b class="bd">🤒 ' + esc(String((TRI[k] && TRI[k].injury) || (am.ill ? '병' : '부상')).slice(0, 8)) + '</b>', sc: (PICK[k] ? 150 : imp ? 100 : 40), off: 1 }); return; }
      if (!ij && (INT[k] || am.intl || am.sus)) return;
      if (am.talk && (reg || start)) out.y.push({ p: p, t: 'FM 소식: ' + (am.talk.t.split(p.name).join('').split(ln(p.name)).join('').replace(/^[\s,·:]+/, '') || '면담 요청').slice(0, 30), v: '<b class="yc">💬 면담·요청</b>', sc: 38 });
      if (ij && (start || PICK[k])) out.r.push({ p: p, t: PICK[k] ? 'FM 명단에 있음 · 부상 상태 확인' : sLbl + ' · 지금 부상', v: '<b class="bd">🩹 ' + esc(ij.duration || '') + '</b>', sc: (PICK[k] ? 150 : 100) + (ij.days || 0) });
      else if (!ij && !noMore && (reg || start) && p.cond != null && p.cond < C.cond) out.r.push({ p: p, t: (start && FMXI.length >= 9 ? 'FM 선발' : '선발 후보') + ' · 컨디션 낮음', v: '<i class="ys-mb"><i style="width:' + p.cond + '%;background:var(--bad)"></i></i><b class="bd">' + Math.round(p.cond) + '%</b>', sc: 80 - p.cond / 10, low: 1 });
      var y = yc(p); if (y >= 4 && !ij && !noMore) out.y.push({ p: p, t: '경고 쌓임 · 출전 정지 기준은 대회마다 달라요', v: '<b class="yc">🟨 ' + y + '장</b>', sc: 50 + y });
      if (!ij && !noMore && (reg || start) && p.sharp != null && p.sharp < 70) out.y.push({ p: p, t: (start && FMXI.length >= 9 ? 'FM 선발 · ' : '') + '실전 감각 낮음', v: '<i class="ys-mb"><i style="width:' + p.sharp + '%;background:var(--warn)"></i></i><b>' + Math.round(p.sharp) + '%</b>', sc: 40 - p.sharp / 10 });
      if (reg && p.morale && mor(p) <= 1) out.y.push({ p: p, t: '기분 나쁨', v: '<b class="yc">😠 ' + esc(Y.moraleLevel && Y.moraleLevel(p.morale) != null ? ['낮음', '낮음', '보통', '좋음', '매우 좋음', '최상'][Y.moraleLevel(p.morale)] : String(p.morale).slice(0, 8)) + '</b>', sc: 35 });
    });
    try { var CB = (AM._club || {}).board; if (CB) out.y.unshift({ p: { name: d.club || '구단' }, club: 1, t: 'FM 소식: ' + CB.t.slice(0, 40) + ' · 이번 경기 결과가 중요해요', v: '<b class="yc">🏛 운영진</b>', sc: 60 }); } catch (e) { }   // board-mail-v1
    var good = sq.filter(function (p) { return p.morale && mor(p) >= 3; }).length;
    if (good && sq.length) out.g.push({ ic: '😊', t: '기분 좋음 이상 <b>' + good + ' / ' + sq.length + '</b>명', v: good >= sq.length * 0.7 ? '팀 분위기 좋음' : '' });
    if (noInjury) out.g.push({ ic: '💪', t: '부상 기록 없음', v: '' });
    try { var kx = Y.mods && Y.mods.kit && Y.mods.kit.checkExtra ? Y.mods.kit.checkExtra(d, sq, nameKey) : []; kx.forEach(function (x) { if (out[x.lv]) out[x.lv].push(x); }); } catch (e) { }   // kit-v1: 지난 경기 퇴장 · 임대 원소속팀 상대
    out.r.sort(function (a, b) { return b.sc - a.sc; }); out.y.sort(function (a, b) { return b.sc - a.sc; });
    return out;
  }
  function swaps(d, chk, F) {
    var C = cfg(), sq = (d.squad || []).filter(function (p) { return p && p.name && !p.loanedOut; }), inj = {}; (d.injuries || []).forEach(function (x) { inj[nameKey(x.player)] = 1; });
    var INT = intlOf(d); Object.keys(INT).forEach(function (k) { inj[k] = 1; });   // intl-v1: away players are not offered as a swap
    var AM = amOf(d); Object.keys(AM).forEach(function (k) { if (AM[k].ill || AM[k].sus || AM[k].intl) inj[k] = 1; }); (((d.training || {}).players) || []).forEach(function (t) { if (t && t.name && t.injured) inj[nameKey(t.name)] = 1; });   // avail-mail-v1
    // swap-xi-v1 (버밍엄 스토크전: Neumann → 'Klarer 100%', who already starts at CB): a man in FM's current eleven (or the last XI) is never the swap
    var XI = {}, XN = Y.xiNow ? Y.xiNow(d) : null; (XN && XN.xiSrc === 'fm' ? XN.lineup : []).forEach(function (x) { if (x && x.name) XI[nameKey(x.name)] = 1; }); if (!Object.keys(XI).length) lastXI(d).forEach(function (n) { XI[n] = 1; });
    var tired = chk.r.map(function (x) { return x.p; }).slice(0, 4), used = {}, out = [];
    tired.forEach(function (p) {
      var g = grpOf(p), alt = sq.filter(function (q) { return q.name !== p.name && !inj[nameKey(q.name)] && !XI[nameKey(q.name)] && grpOf(q) === g && !used[q.name] && (q.cond == null || q.cond >= C.cond); })
        .sort(function (a, b) { return ((b.cond || 0) - (a.cond || 0)) || ((b.rating || 0) - (a.rating || 0)); })[0];
      if (!alt) return; used[alt.name] = 1;
      var isInj = inj[nameKey(p.name)], when = isInj ? (INT[nameKey(p.name)] || (AM[nameKey(p.name)] || {}).intl ? '차출 · 대체' : (AM[nameKey(p.name)] || {}).sus ? '정지 · 대체' : '대체 필요') : F.length > 1 && dnum(F[1].d) - dnum(F[0].d) <= 3 ? wd(F[0].d) + ' 쉬게' : '로테이션';
      out.push({ g: GN[g] || g, a: p, b: alt, inj: isInj, when: when });
    });
    return out;
  }
  function power(d) {
    var sq = (d.squad || []).filter(function (p) { return p && !p.loanedOut && p.cond != null; }), inj = {}; (d.injuries || []).forEach(function (x) { inj[nameKey(x.player)] = 1; });
    var by = {}; sq.filter(function (p) { return !inj[nameKey(p.name)]; }).forEach(function (p) { var g = grpOf(p); (by[g] = by[g] || []).push(p); });
    var need = { GK: 1, CB: 2, FB: 2, MF: 3, FW: 2 };
    return ['GK', 'CB', 'FB', 'MF', 'FW'].map(function (g) { var L = (by[g] || []).sort(function (a, b) { return (b.starts || 0) - (a.starts || 0); }).slice(0, need[g]); if (!L.length) return null; return [g, Math.round(L.reduce(function (s, p) { return s + (+p.cond || 0); }, 0) / L.length)]; }).filter(Boolean);
  }
  function face(p) { try { return Y.faceHtml(p.id, p.name, 'ys-face'); } catch (e) { return '<i class="ys-face"></i>'; } }
  function row(x) { return '<div class="ys-row">' + (x.club ? '<i class="ys-ic">🏛</i>' : face(x.p) + '<i class="ys-pos">' + esc(GN[grpOf(x.p)] || '') + '</i>') + '<span><b>' + esc(ln(x.p.name)) + '</b><small>' + esc(x.t) + '</small></span><em>' + x.v + '</em></div>'; }
  // one-sheet-v1 (jacob 12-08 15:21 KST '다른 것들이랑 합쳐서 팝업으로'): under 야고비 6 the 홈 band is ONE line; the full check rides
  // inside the match-day programme (mod-matchday '킥오프 전 한 장') — one pop-up, no second one. Without the programme: old fold/unfold.
  function oneOn() { return !!(document.body && document.body.classList.contains('v6') && Y.mday && Y.mday.program); }
  // r2g H5. The home band and the open programme can coexist. Keep their original
  // check results separate and build only the extra rows when the user asks for them.
  var checkLists = {}, checkLevels = { r: ['🔴 긴급', 5], y: ['🟡 확인', 4], g: ['🟢 좋은 소식'] };
  function checkCounts(chk, plain) {
    return ['r', 'y', 'g'].map(function (key) {
      var text = checkLevels[key][0] + ' ' + chk[key].length;
      return plain ? text : '<span class="ys-n ' + key + '">' + text + '</span>';
    }).join(plain ? ' · ' : '');
  }
  function checkLabel(key, n, open) {
    var level = checkLevels[key], shown = open ? n : Math.min(level[1], n);
    return level[0] + ' ' + shown + '/' + n + (n > level[1] ? ' · ' + (open ? '접기' : (n - shown) + '건 더 보기') : '');
  }
  function checkGroup(chk, key) {
    var list = chk[key], n = list.length, limit = checkLevels[key][1];
    if (!n) return '';
    var text = checkLabel(key, n, false);
    if (n <= limit) return '<div class="ys-sec ' + key + '">' + text + '</div>' + list.map(row).join('');
    return '<div class="ys-part"><button type="button" class="ys-btn ys-sec ' + key + '" data-ysmore="' + key + '" aria-expanded="false">' + text + '</button>'
      + list.slice(0, limit).map(row).join('') + '<div data-ystail hidden></div></div>';
  }
  function toggleCheckRows(b) {
    var chk = checkLists[b.closest('.ys-one') ? 'one' : 'band'], key = b.getAttribute('data-ysmore');
    var list = chk && chk[key], tail = b.parentNode.querySelector('[data-ystail]');
    if (!list || !tail) return;
    var open = tail.hidden;
    if (open && !tail.firstChild) tail.innerHTML = list.slice(checkLevels[key][1]).map(row).join('');
    tail.hidden = !open;
    b.setAttribute('aria-expanded', String(open));
    b.textContent = checkLabel(key, list.length, open);
  }
  function checkHtml(d, one) {
    // chk-done-v1 (버밍엄 볼턴전: after full time the card still said '오늘 · 볼턴'): a match with a result (or FM's finished live match) is over
    var lmD = d.liveMatch && d.liveMatch.match, lmDay = lmD && (lmD.done || /^FullTime$/i.test(String(lmD.period || ''))) ? day(lmD.date || gd(d)) : '';
    var F = fixtures(d), today = day(gd(d)), up = F.filter(function (f) { return f.d >= today && !f.r && f.d !== lmDay; }), nx = up[0]; if (!nx) return '';
    var C = cfg(); if (!C.friendly && compKind(nx.c) === 'fr') return '';
    var chk = check(d), dd = dnum(nx.d) - dnum(today);
    var open = one ? true : oneOn() ? false : S.open != null ? S.open : (C.auto && dd === 0);
    var head = '<div class="ys-hd"><b>🧾 경기 전 점검</b><span class="ys-sub">' + (dd === 0 ? '오늘' : '내일') + ' · ' + (nx.h ? '🏠 홈' : '✈ 원정') + ' · ' + esc(nx.o || '') + ' <i class="ys-cp" style="--c:' + CK[compKind(nx.c)][1] + '">' + esc(stageTxt(nx)) + '</i></span>'
      + checkCounts(chk) + '<span class="ys-sp"></span><small class="ys-why">선발은 FM에서 · 이건 확인용</small>'
      + (oneOn() ? '<small class="ys-ok1">' + (chk.r.length ? '지금 해결할 것 ' + chk.r.length + '개' : chk.y.length ? '확인할 것 ' + chk.y.length + '개' : '긴급·확인 내역 없음') + '</small><button type="button" class="ys-btn" data-ysone>경기 전 한 장 열기 ›</button>' : '<button type="button" class="ys-btn" data-ysopen>' + (open ? '접기 ▴' : '펼치기 ▾') + '</button>') + '</div>';
    if (one) head = '<div class="ys-hd"><b>우리 쪽 점검</b>' + checkCounts(chk) + '<span class="ys-sp"></span><small class="ys-why">선발은 FM에서 · 이건 확인용</small></div>';
    if (!open) return '<div class="ys-band ys-fold">' + head + '</div>';
    checkLists[one ? 'one' : 'band'] = chk;
    var sw = swaps(d, chk, up), pw = power(d);
    var c1 = '<div class="ys-cd"><h4>🚦 우리 쪽 점검 <small>급한 것부터</small></h4>'
      + checkGroup(chk, 'r') + checkGroup(chk, 'y')
      + (chk.g.length ? '<div class="ys-sec g">🟢 좋은 소식</div>' + chk.g.map(function (g) { return '<div class="ys-row"><i class="ys-ic">' + g.ic + '</i><span><b>' + g.t + '</b></span><em class="mu">' + esc(g.v || '') + '</em></div>'; }).join('') : '')
      + (!chk.r.length && !chk.y.length ? '<p class="ys-ok">긴급·확인 내역이 없어요.</p>' : '') + '</div>';
    var nxt = up.slice(0, 3), strip = nxt.map(function (f, i) {
      var gap = i ? dnum(f.d) - dnum(nxt[i - 1].d) - 1 : null;
      return (gap != null ? '<div class="ys-gap' + (gap <= 2 ? ' hot' : '') + '"><b>' + gap + '일</b>쉼</div>' : '') + '<div class="ys-m"><small class="ys-wd">' + wd(f.d) + ' · ' + (f.h ? '🏠 홈' : '✈ 원정') + '</small><b class="ys-op" title="' + esc(f.o || '') + '">' + esc(f.o || '') + '</b><i class="ys-cp" style="--c:' + CK[compKind(f.c)][1] + '">' + esc(stageTxt(f)) + '</i></div>';
    }).join(''), span = nxt.length > 1 ? dnum(nxt[nxt.length - 1].d) - dnum(nxt[0].d) + 1 : 0;
    var c2 = '<div class="ys-col"><div class="ys-cd"><h4>🗓 ' + (span ? span + '일에 ' + nxt.length + '경기' : '다음 경기') + ' <small>경기 사이 쉬는 날</small></h4><div class="ys-strip">' + strip + '</div></div>'
      + '<div class="ys-cd"><h4>🔄 아낄 선수 → 대신 뛸 선수 <small>같은 포지션 · 컨디션 높은 순</small></h4>' + (sw.length ? sw.map(function (s) { return '<div class="ys-sw"><i class="ys-pos">' + esc(s.g) + '</i><b>' + esc(ln(s.a.name)) + ' ' + (s.inj ? '🩹' : s.a.cond != null ? Math.round(s.a.cond) + '%' : '') + '</b><span>→</span><b>' + esc(ln(s.b.name)) + (s.b.cond != null ? ' ' + Math.round(s.b.cond) + '%' : '') + '</b><em class="' + (s.inj ? 'r' : '') + '">' + esc(s.when) + '</em></div>'; }).join('') : '<p class="ys-ok">바꿀 만한 선수가 없어요.</p>')
      + '<p class="ys-note">야고비는 고르지 않아요. 선발은 FM에서 직접. ' + (window.YG.fmGo ? window.YG.fmGo('screen', 'tactics', 'FM 전술 열기') : '') + '</p></div></div>';
    var c3 = '<div class="ys-col"><div class="ys-cd"><h4>🔋 포지션별 힘 <small>주전 평균 컨디션</small></h4>' + (pw.length ? pw.map(function (x) { var c = x[1] < 78 ? 'var(--bad)' : x[1] < 88 ? 'var(--warn)' : 'var(--ok)'; return '<div class="ys-pw"><b>' + x[0] + '</b><i class="ys-mb w"><i style="width:' + x[1] + '%;background:' + c + '"></i></i><em' + (x[1] < 78 ? ' class="bd"' : '') + '>' + x[1] + '</em></div>'; }).join('') : '<p class="ys-ok">컨디션 숫자를 아직 못 읽었어요.</p>') + '</div>'
      + '<div class="ys-cd"><h4>⚙️ 점검표</h4>' + (one ? '' : '<label class="ys-ck"><input type="checkbox" data-yscfg="auto"' + (C.auto ? ' checked' : '') + '> 경기 날 저절로 펼치기</label>') + '<label class="ys-ck"><input type="checkbox" data-yscfg="friendly"' + (C.friendly ? ' checked' : '') + '> 친선 경기에도</label>'
      + '<label class="ys-ck">컨디션 기준 <select data-yscfg="cond">' + [70, 75, 80, 85].map(function (v) { return '<option' + (v === C.cond ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select>%</label></div></div>';
    return '<div class="ys-band' + (one ? ' ys-one' : '') + '">' + head + '<div class="ys-grid">' + c1 + c2 + c3 + '</div></div>';
  }
  var bandObs = null;
  function bandPaint() {
    var d = S.d, v = document.getElementById('view-now'); if (!d || !v || live()) return; css();   /* css-heal-v2 (PC 12-06: back from 예전 메뉴로 the 점검표 showed with no styles; F5 fixed it) */
    var nx = (d.next || [])[0], dd = nx && gd(d) ? dnum(nx.date) - dnum(gd(d)) : 9, el = document.getElementById('ys-check');
    if (!(dd === 0 || dd === 1)) { if (el) el.remove(); return; }
    var h = checkHtml(d); if (!h) { if (el) el.remove(); return; }
    amPull();   // avail-mail-v1
    if (!el) { el = document.createElement('div'); el.id = 'ys-check'; }
    var top = document.getElementById('yq-top'), brief = document.getElementById('yb-wrap'), after = top && top.parentNode === v ? top : brief && brief.parentNode === v ? brief : null;
    if (el.parentNode !== v || (after && after.nextSibling !== el)) v.insertBefore(el, after ? after.nextSibling : v.firstChild);
    if (el._h !== h) { el.innerHTML = h; el._h = h; }
    if (!bandObs) { bandObs = new MutationObserver(function () { if (Y.matchOn && Y.matchOn()) return; if (!document.getElementById('ys-check') || document.getElementById('ys-check').parentNode !== v) { bandObs.disconnect(); bandPaint(); bandObs.observe(v, { childList: true }); } }); bandObs.observe(v, { childList: true }); }
  }

  // ══ 🗓 시즌 달력 ═══════════════════════════════════════════
  function monthKey(s) { return String(s).slice(0, 7); }
  function calHtml(d) {
    var reports = Object.create(null), all = fixtures(d, 1, reports), today = day(gd(d)); if (!all.length) return '';
    var F = all.filter(function (f) { return compKind(f.c) !== 'fr'; });
    var fil = S.fil, FF = fil === 'all' ? all : F.filter(function (f) { return compKind(f.c) === fil; });
    var months = []; all.forEach(function (f) { var m = monthKey(f.d); if (months.indexOf(m) < 0) months.push(m); });
    var mon = S.mon && months.indexOf(S.mon) >= 0 ? S.mon : (months.indexOf(monthKey(today)) >= 0 ? monthKey(today) : months[months.length - 1]);
    var T = tight(F, ''), G = gaps(F), hotDay = {}; T.forEach(function (t) { t.list.forEach(function (f) { hotDay[f.d] = t.n + '경기 / ' + t.days + '일'; }); });
    var kinds = []; F.forEach(function (f) { var k = compKind(f.c); if (kinds.indexOf(k) < 0) kinds.push(k); });
    var kname = {}; F.forEach(function (f) { var k = compKind(f.c); if (!kname[k]) kname[k] = compShort(f.c); });
    // season strip
    var strip = '<div class="ys-sstrip">' + months.map(function (m) {
      var L = FF.filter(function (f) { return monthKey(f.d) === m; }), hot = L.some(function (f) { return hotDay[f.d]; });
      return '<button type="button" class="ys-mo' + (m === mon ? ' on' : '') + '" data-ysmon="' + m + '"><span>' + (+m.slice(5)) + '월' + (hot ? ' 🔥' : '') + '</span><span class="ys-dots">' + L.map(function (f) { return '<i class="' + (f.r || 'N') + '" style="--c:' + CK[compKind(f.c)][1] + '" title="' + esc(md(f.d) + ' ' + f.o + ' · ' + stageTxt(f)) + '"></i>'; }).join('') + '</span></button>';
    }).join('') + '</div>';
    var chips = '<span class="ys-fil"><button type="button" data-ysfil="all" class="' + (fil === 'all' ? 'on' : '') + '">전체</button>' + kinds.filter(function (k) { return k !== 'fr'; }).map(function (k) { return '<button type="button" data-ysfil="' + k + '" class="' + (fil === k ? 'on' : '') + '"><i style="background:' + CK[k][1] + '"></i>' + esc(kname[k] || CK[k][0]) + '</button>'; }).join('') + '</span>';
    // month grid (Mon-first)
    var y = +mon.slice(0, 4), m0 = +mon.slice(5) - 1, first = Date.UTC(y, m0, 1), dow = (new Date(first).getUTCDay() + 6) % 7, start = first - dow * 864e5, byDay = {};
    FF.forEach(function (f) { (byDay[f.d] = byDay[f.d] || []).push(f); });
    var cells = '', mGames = FF.filter(function (f) { return monthKey(f.d) === mon; });
    for (var i = 0; i < 42; i++) {
      var t = start + i * 864e5, ds = new Date(t).toISOString().slice(0, 10), inM = ds.slice(0, 7) === mon, dn = Math.round(t / 864e5), L = byDay[ds] || [];
      if (i >= 35 && !inM && ds.slice(0, 7) > mon) break;
      var br = G.some(function (g) { return dn >= g[0] && dn <= g[1]; }) && !L.length, f = L[0], cls = 'ys-d' + (inM ? '' : ' x') + (f ? ' m' : '') + (br ? ' br' : '') + (f && hotDay[ds] ? ' hot' : '') + (ds === today ? ' tdy' : '');
      var inner = '<span class="ys-dn">' + (+ds.slice(8)) + '</span>';
      if (f) {
        inner += (f.r ? '<span class="ys-res ' + f.r + '">' + f.gf + '-' + f.ga + '</span>' : '') + '<i class="ys-cp" style="--c:' + CK[compKind(f.c)][1] + '">' + esc(stageTxt(f)) + '</i><b>' + (f.h ? '🏠 ' : '✈ ') + esc(f.o || '') + '</b>';
        var ev = ds === today ? ['오늘', 'acc'] : !f.r && ds > today ? ['D-' + (dnum(ds) - dnum(today)), hotDay[ds] ? 'bad' : 'mu'] : hotDay[ds] ? [hotDay[ds], 'bad'] : null;
        if (ev) inner += '<span class="ys-ev ' + ev[1] + '">' + esc(ev[0]) + '</span>';
      } else if (br && inM) inner += '<b class="mu">A매치 휴식</b>';
      var report = f && f.r && reports[calKey(f.d, f.o, f.h)];
      if (f && f.r) inner += '<small>' + (report ? '리포트 보기' : '결과만') + '</small>';
      cells += (report ? '<button type="button" data-ysreport data-mcsel="' + esc(report) + '"' : '<div')
        + ' class="' + cls + '" style="' + (f ? '--c:' + CK[compKind(f.c)][1] : '') + '">' + inner + (report ? '</button>' : '</div>');
    }
    var mAll = mGames; mGames = mGames.filter(function (f) { return compKind(f.c) !== 'fr'; });
    var w = mGames.filter(function (f) { return f.r === 'W'; }).length, dr = mGames.filter(function (f) { return f.r === 'D'; }).length, l = mGames.filter(function (f) { return f.r === 'L'; }).length, left = mGames.filter(function (f) { return !f.r; }).length;
    var gf = 0, ga = 0, pts = 0; mGames.forEach(function (f) { if (!f.r) return; gf += +f.gf || 0; ga += +f.ga || 0; if (f.l) pts += f.r === 'W' ? 3 : f.r === 'D' ? 1 : 0; });
    var mi = months.indexOf(mon);
    var cal = '<div class="ys-cd ys-cal"><h4>🗓 ' + mon.slice(0, 4) + '년 ' + (+mon.slice(5)) + '월 <small>' + mAll.length + '경기' + (function () { var nf = mAll.filter(function (f) { return compKind(f.c) === 'fr'; }).length; return nf ? ' (친선 ' + nf + ')' : ''; })() + (w + dr + l ? ' · ' + w + '승 ' + dr + '무 ' + l + '패' : '') + (left ? ' · 남은 ' + left : '') + '</small><span class="ys-sp"></span><button type="button" class="ys-btn" data-ysmon="' + (months[mi - 1] || '') + '"' + (mi > 0 ? '' : ' disabled') + '>◀</button><button type="button" class="ys-btn" data-ysmon="' + (months[mi + 1] || '') + '"' + (mi < months.length - 1 ? '' : ' disabled') + '>▶</button></h4>'
      + '<div class="ys-grid7">' + ['월', '화', '수', '목', '금', '토', '일'].map(function (x) { return '<div class="ys-wh">' + x + '</div>'; }).join('') + cells + '</div>'
      + '<div class="ys-leg">' + kinds.filter(function (k) { return k !== 'fr'; }).map(function (k) { return '<span><i style="background:' + CK[k][1] + '"></i>' + esc(kname[k] || CK[k][0]) + '</span>'; }).join('') + '<span><i class="hot"></i>짧은 기간 여러 경기</span><span><i class="br"></i>A매치 휴식 (리그 빈 기간으로 추정)</span><span>칸 오른쪽 위 = 결과</span></div></div>';
    // side
    var upT = T.filter(function (t) { return t.to >= today; }).slice(0, 4);
    var side = '<div class="ys-col"><div class="ys-cd"><h4>📈 ' + (+mon.slice(5)) + '월 성적</h4><div class="ys-kp"><div><small>승점 (리그)</small><b>' + pts + '</b></div><div><small>득실</small><b>' + (gf - ga >= 0 ? '+' : '') + (gf - ga) + '</b></div><div><small>경기</small><b>' + (w + dr + l) + '<em>/' + mGames.length + '</em></b></div></div></div>'
      + '<div class="ys-cd"><h4>🔥 빡빡한 구간 <small>남은 시즌</small></h4>' + (upT.length ? upT.map(function (t) { var cs = {}; t.list.forEach(function (f) { var k = kname[compKind(f.c)] || compShort(f.c); cs[k] = (cs[k] || 0) + 1; }); return '<div class="ys-li"><i class="ys-tag ' + (t.days <= 7 ? 'r' : 'y') + '">' + t.days + '일 ' + t.n + '경기</i><span><b>' + t.list.map(function (f) { return md(f.d); }).join(' → ') + '</b><small>' + Object.keys(cs).map(function (k) { return esc(k) + ' ' + cs[k]; }).join(' · ') + ' · 원정 ' + t.list.filter(function (f) { return !f.h; }).length + '</small></span></div>'; }).join('') : '<p class="ys-ok">남은 일정에 몰린 구간이 없어요.</p>') + '</div>'
      + '<div class="ys-cd"><h4>⏳ 다가오는 날</h4>' + dates(d, F, today) + '</div></div>';
    var head = '<div class="ys-cd ys-shd"><h4>📅 시즌 한 줄 <small>네모 1개 = 경기 1개 · 색 = 결과 · 테두리 = 남은 경기</small><span class="ys-sp"></span>' + chips + '</h4>' + strip + '</div>';
    return '<div class="ys-calwrap">' + head + '<div class="ys-calg">' + cal + side + '</div></div>';
  }
  function dates(d, F, today) {
    var out = [], td = dnum(today);
    try { var wl = Y.windowLive ? Y.windowLive(d) : null; if (wl && wl.days != null) out.push([wl.days, '이적시장 마감', '지금 열려 있어요', 'bl']); } catch (e) { }
    var t = Date.parse(today);
    (d.squad || []).forEach(function (p) { var c = Date.parse(p && p.contract || ''); if (isNaN(c) || isNaN(t)) return; var dd = Math.round((c - t) / 864e5); if (dd > 0 && dd <= 200 && (p.starts || 0) >= 3) out.push([dd, ln(p.name) + ' 계약 만료', p.contract.slice(0, 10).replace(/-/g, '.'), 'y']); });
    var seen = {}; F.filter(function (f) { return f.d > today && compKind(f.c) !== 'lg'; }).forEach(function (f) { var k = compKind(f.c); if (seen[k]) return; seen[k] = 1; out.push([dnum(f.d) - td, compShort(f.c) + (f.s ? ' ' + f.s : ''), (f.h ? '🏠 ' : '✈ ') + (f.o || ''), 'g']); });
    var lastL = F.filter(function (f) { return compKind(f.c) === 'lg'; }).pop(); if (lastL && lastL.d > today) out.push([dnum(lastL.d) - td, '리그 마지막 경기', md(lastL.d) + ' · ' + (lastL.o || ''), 'gr']);
    out.sort(function (a, b) { return a[0] - b[0]; });
    return out.length ? out.slice(0, 5).map(function (x) { return '<div class="ys-li"><i class="ys-tag ' + x[3] + '">D-' + x[0] + '</i><span><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></span></div>'; }).join('') : '<p class="ys-ok">다가오는 큰 날이 없어요.</p>';
  }
  // sched-one-v1 (ideas8 #8): under 야고비 6 the season calendar is not on top of 훈련 anymore. It lives in 매치센터 ›
  //   일정 · 리포트 as the second look of the same fixtures: [📋 표] = FM-order upcoming table + past results (as before),
  //   [🗓 달력] = this calendar. So the schedule is in one place and 훈련 starts with training.
  var calObs = null, calOn = null;
  function v6() { return !!(document.body && document.body.classList.contains('v6')); }
  function swMode() { return lget('yagobi.sched.sw', 'tbl') === 'cal' ? 'cal' : 'tbl'; }
  function calPaint() {
    var d = S.d, six = v6(), v = document.getElementById(six ? 'view-matches' : 'view-training'); if (!d || !v || live()) return; css();
    var old = document.getElementById('ys-cal'); if (old && old.parentNode !== v) old.remove();
    if (!six) { var vm = document.getElementById('view-matches'); if (vm) vm.classList.remove('ys-calon'); }
    var cal = !six || swMode() === 'cal', h = cal ? calHtml(d) : '', el = document.getElementById('ys-cal');
    if (six) {
      var F = fixtures(d);
      h = F.length ? '<div class="ys-sw"><b>📅 일정 · 결과</b><span class="seg small"><button type="button" data-yssw="tbl" class="' + (cal ? '' : 'on') + '">📋 표</button><button type="button" data-yssw="cal" class="' + (cal ? 'on' : '') + '">🗓 달력</button></span><small>' + (cal ? '네모를 누르면 그 달 · 리포트가 있는 날짜를 누르면 경기 기록' : '다가오는 경기 · 지난 결과') + '</small></div>' + h : '';
      v.classList.toggle('ys-calon', !!(h && cal));
    }
    if (!h) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'ys-cal'; }
    var news = six ? document.getElementById('v6news') : null, after = news && news.parentNode === v ? news : null;
    if (el.parentNode !== v || (six && (after ? after.nextSibling !== el : v.firstChild !== el))) v.insertBefore(el, after ? after.nextSibling : v.firstChild);
    if (el._h !== h) { el.innerHTML = h; el._h = h; }
    if (calOn !== v) { if (calObs) calObs.disconnect(); calObs = null; calOn = v; }
    if (!calObs) { calObs = new MutationObserver(function () { if (Y.matchOn && Y.matchOn()) return; var e2 = document.getElementById('ys-cal'); if (!e2 || e2.parentNode !== v || (six && v.firstChild !== e2 && !(after && e2.previousSibling === after))) { calObs.disconnect(); calPaint(); if (calObs) calObs.observe(v, { childList: true }); } }); calObs.observe(v, { childList: true }); }
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return; var b;
    if ((b = t.closest('[data-ysmore]'))) { toggleCheckRows(b); return; }
    if (!S.d) return;
    if (t.closest('[data-ysone]')) { try { Y.mday.program(S.d); } catch (er) { } return; }
    if (t.closest('[data-ysopen]')) { var o = document.querySelector('#ys-check .ys-grid'); S.open = !o; bandPaint(); return; }
    if ((b = t.closest('[data-ysmon]'))) { var m = b.getAttribute('data-ysmon'); if (m) { S.mon = m; calPaint(); } return; }
    if ((b = t.closest('[data-ysfil]'))) { S.fil = b.getAttribute('data-ysfil'); calPaint(); return; }
    if ((b = t.closest('[data-yssw]'))) { lset('yagobi.sched.sw', b.getAttribute('data-yssw')); calPaint(); return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.getAttribute || !t.getAttribute('data-yscfg')) return;
    var k = t.getAttribute('data-yscfg'); setCfg(k, t.type === 'checkbox' ? t.checked : +t.value); bandPaint();
  });

  function css() {
    /* css-heal-v1 (브라이튼 7/30: the 훈련 calendar showed with no styles at all): a style tag that lost its rules is made again */
    var old0 = document.getElementById('ys-css'); if (old0) { var ok0 = true; try { ok0 = !!(old0.sheet && old0.sheet.cssRules.length); } catch (e) { } if (ok0 && old0.parentNode) return; old0.remove(); }
    var c = document.createElement('style'); c.id = 'ys-css';
    c.textContent = ''
      + '#ys-check{margin:0 0 14px}#ys-cal{margin:0 0 14px}'
      + '.ys-band{border:1px solid rgba(var(--uic1_13_2r, 229, 83, 75), .45);border-radius:var(--r,12px);background:linear-gradient(90deg,rgba(var(--uic1_13_2r, 229, 83, 75), .08),var(--panel) 40%);padding:9px 12px 12px}.ys-fold{padding-bottom:9px}'
      + '.ys-hd{display:flex;align-items:center;gap:8px;min-width:0}.ys-hd>b{font-size:14px;white-space:nowrap}.ys-sub{color:var(--muted);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}'
      + '.ys-n{font-size:12px;font-weight:800;border-radius:6px;padding:1px 7px;white-space:nowrap}.ys-n.r{background:rgba(var(--uic1_13_2r, 229, 83, 75), .15);color:var(--bad)}.ys-n.y{background:rgba(var(--uic3_17_1r, 242, 193, 78), .15);color:var(--warn,var(--uic3_16_1, #f0b23c))}.ys-n.g{background:rgba(var(--uic5_14_1r, 51, 194, 127), .15);color:var(--ok)}'
      + '.ys-sp{flex:1}.ys-why{color:var(--faint);font-size:12px;white-space:nowrap}'
      + '.ys-btn{border:1px solid var(--line);background:var(--soft);color:var(--muted);font-size:12px;font-weight:700;padding:3px 10px;border-radius:7px;cursor:pointer;white-space:nowrap}.ys-btn:hover{color:var(--ink)}.ys-btn:disabled{opacity:.35}'
      + '.ys-grid{display:grid;grid-template-columns:1.25fr 1fr 290px;gap:10px;margin-top:10px}.ys-col{display:flex;flex-direction:column;gap:10px;min-width:0}'
      + '.ys-cd{border:1px solid var(--line);background:var(--panel);border-radius:12px;padding:10px 12px;min-width:0}.ys-cd h4{display:flex;align-items:center;gap:6px;font-size:13px;margin:0 0 7px;min-width:0}.ys-cd h4 small{font-weight:500;color:var(--faint);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ys-sec{font-size:12px;font-weight:800;margin:7px 0 2px}.ys-sec.r{color:var(--bad)}.ys-sec.y{color:var(--warn,var(--uic3_16_1, #f0b23c))}.ys-sec.g{color:var(--ok)}'
      + '.ys-row{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--hair);font-size:13px;min-width:0}.ys-row>span{display:flex;flex-direction:column;min-width:0;flex:1}.ys-row b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ys-row small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ys-row>em{font-style:normal;display:flex;align-items:center;gap:6px;white-space:nowrap;font-size:12px}.ys-row>em.mu{color:var(--muted);font-size:12px}.ys-row b.bd,.ys-pw em.bd{color:var(--bad)}.ys-row b.yc{color:var(--warn,var(--uic3_16_1, #f0b23c))}'
      + '.ys-face{width:28px;height:28px;border-radius:50%;object-fit:cover;flex:none;background:var(--soft);display:inline-block}.ys-row :is(img,span).ys-face{width:28px!important;height:28px!important;min-width:28px;max-width:28px;font-size:11px!important;line-height:1;padding:0!important;border:0!important;box-sizing:border-box}.ys-ic{font-style:normal;width:28px;text-align:center;flex:none}'
      + '.ys-pos{font-style:normal;font-size:10px;font-weight:800;background:var(--soft);color:var(--muted);border-radius:4px;padding:1px 0;flex:none;min-width:26px;text-align:center}'
      + '.ys-mb{display:inline-block;width:64px;height:6px;border-radius:3px;background:var(--soft);overflow:hidden;font-style:normal}.ys-mb>i{display:block;height:100%}.ys-mb.w{flex:1;width:auto}'
      + '.ys-ok{color:var(--muted);font-size:13px;margin:4px 0}.ys-note{color:var(--faint);font-size:11px;margin:6px 0 0}'
      + '.ys-strip{display:flex;align-items:stretch}.ys-m{flex:1;min-width:0;background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:6px 8px;font-size:12px;display:flex;flex-direction:column;gap:2px}.ys-m b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ys-m b.ys-op{white-space:normal;word-break:keep-all;overflow-wrap:anywhere;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.ys-m small{color:var(--muted)}'
      + '.ys-gap{flex:none;width:32px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;color:var(--faint)}.ys-gap b{font-size:13px;color:var(--muted)}.ys-gap.hot b{color:var(--bad)}'
      + '.ys-cp{font-style:normal;display:inline-block;max-width:100%;font-size:11px;font-weight:800;border-radius:4px;padding:0 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--c);background:color-mix(in srgb,var(--c) 18%,transparent);vertical-align:1px}'
      + '.ys-sw{display:flex;align-items:center;gap:7px;font-size:13px;padding:5px 0;border-bottom:1px solid var(--hair);min-width:0}.ys-sw b{white-space:nowrap}.ys-sw>span{color:var(--faint)}.ys-sw em{margin-left:auto;font-style:normal;font-size:11px;font-weight:800;border-radius:5px;padding:1px 6px;background:rgba(var(--uic9_13_2r, 79, 143, 247), .15);color:var(--uic9_16_1, #8fb6ff);white-space:nowrap}.ys-sw em.r{background:rgba(var(--uic1_13_2r, 229, 83, 75), .15);color:var(--bad)}'
      + '.ys-pw{display:flex;align-items:center;gap:8px;font-size:13px;padding:4px 0}.ys-pw b{width:26px}.ys-pw em{font-style:normal;font-weight:800;width:24px;text-align:right}'
      + '.ys-ck{display:flex;align-items:center;gap:7px;font-size:13px;color:var(--muted);padding:4px 0}.ys-ck select{background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:1px 4px}'
      + '.ys-shd h4{margin-bottom:6px}.ys-fil{display:flex;gap:4px;flex-wrap:wrap}.ys-fil button{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line);background:var(--soft);color:var(--muted);font-size:12px;font-weight:700;padding:3px 9px;border-radius:7px;cursor:pointer}.ys-fil button.on{border-color:rgba(var(--acc-rgb),.8);color:var(--ink);background:rgba(var(--acc-rgb),.12)}.ys-fil i{width:8px;height:8px;border-radius:2px;display:inline-block}'
      + '.ys-sstrip{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:5px}.ys-mo{border:1px solid var(--line);background:var(--soft);border-radius:8px;padding:5px 7px;text-align:left;color:var(--muted);font-size:12px;cursor:pointer;min-width:0}.ys-mo.on{border-color:rgba(var(--acc-rgb),.9);color:var(--ink)}'
      + '.ys-dots{display:flex;gap:2px;flex-wrap:wrap;margin-top:4px}.ys-dots i{width:8px;height:8px;border-radius:2px;background:var(--uin16, #3a4558);box-shadow:inset 0 -2px 0 var(--c)}.ys-dots i.W{background:var(--ok)}.ys-dots i.D{background:var(--uin26, #8a93a0)}.ys-dots i.L{background:var(--bad)}.ys-dots i.N{background:transparent;outline:1px solid var(--uin20, #56627a);outline-offset:-1px}'
      + '.ys-sw{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}.ys-sw>b{font-size:14px}.ys-sw>small{font-size:12px;color:var(--muted)}#view-matches.ys-calon>:not(#ys-cal):not(#v6news){display:none!important}#view-matches #ys-cal{margin-bottom:12px}.ys-calwrap{display:flex;flex-direction:column;gap:10px}.ys-calg{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:10px}'
      + '.ys-grid7{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.ys-wh{font-size:11px;color:var(--faint);text-align:center}'
      + '.ys-d{position:relative;min-height:74px;border-radius:7px;background:var(--soft);border:1px solid var(--hair);padding:4px 6px;font-size:11px;color:var(--faint);display:flex;flex-direction:column;gap:2px;min-width:0}.ys-d.x{background:transparent;border-style:dashed}.ys-d.x .ys-dn{color:var(--muted)}'
      + '.ys-d.m{border-color:var(--line);border-left:3px solid var(--c);background:var(--panel)}.ys-d.hot{box-shadow:inset 0 0 0 1px rgba(var(--uic1_13_2r, 229, 83, 75), .55)}.ys-d.tdy{box-shadow:inset 0 0 0 1px rgba(var(--acc-rgb),.9)}'
      + '.ys-d.br{background:repeating-linear-gradient(135deg,var(--soft),var(--soft) 6px,var(--panel) 6px,var(--panel) 12px)}'
      + '.ys-d b{color:var(--ink);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ys-d b.mu{color:var(--muted);font-weight:600}'
      + '.ys-res{position:absolute;right:5px;top:4px;font-size:11px;font-weight:800;border-radius:4px;padding:0 4px;color:var(--uin7, #06110b);background:var(--uin26, #8a93a0)}.ys-res.W{background:var(--ok)}.ys-res.L{background:var(--bad);color:#fff}'
      + '.ys-ev{font-size:11px;font-weight:800;margin-top:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ys-ev.bad{color:var(--bad)}.ys-ev.acc{color:var(--acc)}.ys-ev.mu{color:var(--muted)}'
      + '.ys-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11px;color:var(--muted);margin-top:7px}.ys-leg span{display:inline-flex;align-items:center;gap:4px}.ys-leg i{width:9px;height:9px;border-radius:2px;display:inline-block}.ys-leg i.hot{box-shadow:inset 0 0 0 1px var(--bad)}.ys-leg i.br{background:repeating-linear-gradient(135deg,var(--uin20, #56627a),var(--uin20, #56627a) 2px,transparent 2px,transparent 4px)}'
      + '.ys-kp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.ys-kp>div{background:var(--soft);border-radius:9px;padding:6px 9px}.ys-kp small{display:block;font-size:11px;color:var(--faint)}.ys-kp b{font-size:18px;font-weight:850}.ys-kp em{font-style:normal;font-size:12px;color:var(--faint)}'
      + '.ys-li{display:flex;align-items:center;gap:9px;padding:6px 0;border-bottom:1px solid var(--hair);min-width:0}.ys-li:last-child{border-bottom:0}.ys-li span{display:flex;flex-direction:column;min-width:0}.ys-li b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ys-li small{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ys-tag{font-style:normal;font-size:11px;font-weight:800;border-radius:5px;padding:1px 6px;white-space:nowrap;flex:none}.ys-tag.r{background:rgba(var(--uic1_13_2r, 229, 83, 75), .15);color:var(--bad)}.ys-tag.y{background:rgba(var(--uic3_17_1r, 242, 193, 78), .15);color:var(--warn,var(--uic3_16_1, #f0b23c))}.ys-tag.bl{background:rgba(var(--uic9_13_2r, 79, 143, 247), .15);color:var(--uic9_16_1, #8fb6ff)}.ys-tag.g{background:rgba(var(--uic5_14_1r, 51, 194, 127), .15);color:var(--ok)}.ys-tag.gr{background:var(--soft);color:var(--muted)}'
      + '@media (max-width:1400px){.ys-grid{grid-template-columns:1fr 1fr}.ys-grid>.ys-col:last-child{grid-column:1/3;flex-direction:row}.ys-grid>.ys-col:last-child>.ys-cd{flex:1}}'
      + '@media (max-width:1180px){.ys-calg{grid-template-columns:1fr}.ys-why{display:none}}'
      + '@media (max-width:900px){.ys-grid{grid-template-columns:1fr}.ys-grid>.ys-col:last-child{grid-column:auto;flex-direction:column}.ys-d{min-height:60px}.ys-d b{font-size:11px}}';
    document.head.appendChild(c);
  }
  function tick(d) {
    if (!d || !d.club) return; S.d = d; css();
    if (live()) return;
    var v = Y.state && Y.state.view;
    if (v === 'now') bandPaint(); else { var el = document.getElementById('ys-check'); if (el && !document.getElementById('view-now')) el.remove(); }
    if (v === (v6() ? 'matches' : 'training') || document.getElementById('ys-cal')) calPaint();
  }
  Y.sched = { fixtures: fixtures, tight: tight, compKind: compKind, compShort: compShort, amLearn: amLearn, amAgo: amAgo, amOf: amOf, intlOf: intlOf, check: check, checkCounts: checkCounts, swaps: swaps };   // intlOf: pre-check-v1 (매치센터 ✅ 경기 전 확인)
  function openTable() {
    if (!v6()) return;
    lset('yagobi.sched.sw', 'tbl');
    var v = document.getElementById('view-matches'); if (v) v.classList.remove('ys-calon');
  }
  Y.mods.sched = { tick: tick, openTable: openTable,
    // kick-poster-v1: the same check as oneHtml, as data, for the match-day sheet's own compact 감독이 볼 것 box
    oneData: function (d) { try { d = d || S.d; var F = fixtures(d), today = day(gd(d)), up = F.filter(function (f) { return f.d >= today && !f.r; }); if (!up.length) return null; var chk = check(d); return { chk: chk, sw: swaps(d, chk, up), pw: power(d), up: up.slice(0, 3), cfg: cfg() }; } catch (e) { return null; } },
    oneHtml: function (d) { try { css(); return checkHtml(d || S.d, true) || ''; } catch (e) { return ''; } } };
})();
