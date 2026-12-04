/* Yagobi v5.25 — 🗞 가판대: seven made-up papers write their own front page about the match just played.
   FM 스포츠 데일리 (broadsheet) · 데일리 휘슬 (red-top) · 선데이 라커룸 (locker-room gossip) · 오프사이드 TV (a channel,
   with 야고비's fact check) · 인사이드 피치 (numbers) · {club} 크로니클 (our side only) · 더 테라스 (the fans' zine).
   Every line is built from what the game shows (the result, the match centre's numbers, the ratings, the table, the squad
   list's morale · contract · age). Names of papers and reporters are invented; no real outlets or people. Nothing runs
   during a match: a page is put together only when 가판대 is on screen, and kept for that match. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, num = Y.num || function (x) { return String(x); };
  var LS = 'yagobi.outlets';

  // ── the papers ──
  var OUT = [
    { k: 'daily', name: 'FM 스포츠 데일리', ico: '📰', tone: '정석 일간지', sp: 0 },
    { k: 'whistle', name: '데일리 휘슬', ico: '⚡', tone: '자극적인 타블로이드', sp: 3 },
    { k: 'locker', name: '선데이 라커룸', ico: '🚪', tone: '라커룸 가십', sp: 3 },
    { k: 'offside', name: '오프사이드 TV', ico: '▶', tone: '커뮤니티 렉카 채널', sp: 3 },
    { k: 'pitch', name: '인사이드 피치', ico: '📊', tone: '데이터 분석', sp: 0 },
    { k: 'chron', name: '크로니클', ico: '🔴', tone: '우리 팀 편파 신문', sp: 2 },
    { k: 'terrace', name: '더 테라스', ico: '✎', tone: '찐팬 팬진', sp: 0 }
  ];
  var BY = {}; OUT.forEach(function (o) { BY[o.k] = o; });
  var REP = { daily: ['박정석', '수석 축구기자'], whistle: ['한방울', '휘슬 축구팀'], locker: ['문채린', '라커룸 담당'], offside: ['덕배', '채널 운영자'], pitch: ['정수현', '데이터 분석관'], chron: ['최동구', '편집장 · 시즌권 12년차'], terrace: ['테라스 편집부', '자원봉사'] };

  function prefs() { var p = {}; try { p = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { p = {}; } if (!p.sub) p.sub = {}; OUT.forEach(function (o) { if (p.sub[o.k] == null) p.sub[o.k] = true; }); if (!BY[p.star]) p.star = 'daily'; if (!BY[p.cur]) p.cur = p.star; if (p.mode !== 'rack') p.mode = 'one'; return p; }
  function savePrefs(p) { try { localStorage.setItem(LS, JSON.stringify(p)); } catch (e) { } }
  function clubName(d) { return (d && d.club) || '우리 팀'; }
  function shortClub(n) { n = String(n || ''); var p = n.split(' '); return p.length > 1 && p[p.length - 1].length >= 3 ? p[p.length - 1] : n; }
  function outName(o, d) { return o.k === 'chron' ? shortClub(clubName(d)) + ' 크로니클' : o.name; }
  function sur(n) { try { return Y.lastName(n); } catch (e) { var p = String(n || '').split(' '); return p[p.length - 1]; } }
  function ko(n) { return esc(sur(n)); }
  function jo(w, a, b) { var c = String(w || '').charCodeAt(String(w || '').length - 1); if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 ? a : b; return /(?:[lmn]|ng)$/i.test(String(w || '')) ? a : b; } // English names read as Korean: -l/-m/-n/-ng keep a 받침 (Hill이, Son은), the rest don't (Wood가, Walker는) // 받침 → 이/가 등
  function pct(a, b) { return a + b > 0 ? Math.round(a * 100 / (a + b)) : 50; }

  // ── one match, as facts ──
  function facts(d, idx) {
    var g = (d.recent || [])[idx || 0]; if (!g || g.gf == null) return null;
    var f = { d: d, idx: idx || 0, date: g.date, opp: g.opp, home: !!g.home, gf: +g.gf, ga: +g.ga, res: g.res || (g.gf > g.ga ? 'W' : g.gf < g.ga ? 'L' : 'D'), comp: g.comp || '', club: clubName(d), latest: !(idx > 0) };
    f.gd = f.gf - f.ga; f.seed = Y.seedOf(f.date + f.opp + f.gf + f.ga); f.clean = f.ga === 0; f.big = Math.abs(f.gd) >= 3;
    f.sit = f.res === 'W' ? (f.big ? 'bigwin' : 'win') : f.res === 'L' ? (f.big ? 'bigloss' : 'loss') : 'draw';
    // the match centre's record of the game (numbers · men · scorers), when there is one
    var rec = null; try { rec = Y.mcStore(d).list.filter(function (r) { return r && String(r.date || '').slice(0, 10) === String(f.date).slice(0, 10); })[0] || null; } catch (e) { rec = null; }
    f.rec = rec;
    if (rec) {
      var mh = rec.mineHome != null ? !!rec.mineHome : rec.home === d.club, S1 = (mh ? rec.hStats : rec.aStats) || {}, S2 = (mh ? rec.aStats : rec.hStats) || {};
      var g1 = function (o, k) { var v = o[k]; return v == null || v === '' ? null : +v; };
      f.st = { xg: g1(S1, 'ExpectedGoals'), oxg: g1(S2, 'ExpectedGoals'), sh: g1(S1, 'TotalShots'), osh: g1(S2, 'TotalShots'), sot: g1(S1, 'ShotsOnTarget'), osot: g1(S2, 'ShotsOnTarget'), pos: g1(S1, 'TotalPossession'), opos: g1(S2, 'TotalPossession'), pass: g1(S1, 'PassCompletionPercentage'), opass: g1(S2, 'PassCompletionPercentage'), cc: g1(S1, 'ChancesCreated'), occ: g1(S2, 'ChancesCreated'), cor: g1(S1, 'Corners'), ocor: g1(S2, 'Corners') };
      f.men = (mh ? rec.hMen : rec.aMen) || []; f.omen = (mh ? rec.aMen : rec.hMen) || [];
      f.att = rec.att || null; f.potm = rec.potm || null;
      // "김민수 23, 박지훈 58; Son 40" → our scorers with minutes
      try { var sc = String(rec.scorers || '').split(';'), side = (mh ? sc[0] : sc[1]) || '', oside = (mh ? sc[1] : sc[0]) || '';
        var parse = function (s) { return s.split(',').map(function (x) { var m = String(x).trim().match(/^(.*?)\s+(\d+)(?:\+\d+)?'?\s*(\(.*\))?$/); return m ? { n: m[1].trim(), m: +m[2] } : null; }).filter(function (x) { return x && x.n; }); };
        f.sc = parse(side); f.osc = parse(oside); } catch (e) { f.sc = []; f.osc = []; }
    } else { f.st = {}; f.men = []; f.omen = []; f.sc = []; f.osc = []; }
    // ratings with a line each (the paper's back page uses the same)
    var mr = null; try { mr = Y.matchReview(d, f.date, { opp: f.opp, gf: f.gf, ga: f.ga }); } catch (e) { mr = null; }
    f.rows = mr ? mr.rows.map(function (q) { return { n: q.x.n, pos: q.x.pos || '', r: q.x.r, g: q.x.g || 0, a: q.x.a || 0, line: q.line, deb: q.x.deb }; }) : [];
    if (!f.rows.length && f.men.length) f.rows = f.men.filter(function (m) { return m && m.rating; }).map(function (m) { return { n: Y.cleanName(m.name), pos: m.pos || '', r: +m.rating, g: m.goals || 0, a: m.assists || 0, line: '' }; }).sort(function (a, b) { return b.r - a.r; });
    // scorers from the ratings when the match centre had none
    if (!f.sc.length && f.rows.length) f.rows.forEach(function (x) { for (var i = 0; i < x.g; i++) f.sc.push({ n: x.n, m: null }); });
    var gs = {}; f.sc.forEach(function (s) { gs[s.n] = (gs[s.n] || 0) + 1; });
    f.multi = Object.keys(gs).filter(function (n) { return gs[n] >= 2; }).sort(function (a, b) { return gs[b] - gs[a]; })[0] || null; f.multiN = f.multi ? gs[f.multi] : 0;
    f.star = f.rows[0] || null; f.worst = f.rows.length >= 6 ? f.rows[f.rows.length - 1] : null;
    f.hero = f.multi || (f.sc[0] && f.res !== 'L' ? f.sc[0].n : null) || (f.star && f.star.n) || null;
    f.gk = f.rows.filter(function (x) { return /GK|골키퍼|GOALKEEPER/i.test(x.pos || ''); })[0] || null;
    // season numbers only for the latest match (the table is today's)
    var s = d.status || {}, me = (d.table || []).filter(function (r) { return r.mine; })[0] || null;
    if (f.latest) { f.pos = me ? me.pos : s.position || null; f.pts = me ? me.points : s.points; f.played = me ? me.played : s.played; f.leader = s.leader || null; f.gap = s.gap != null ? s.gap : null; f.winRun = s.winRun || 0; f.unb = s.unbeatenRun || 0; f.next = (d.next || [])[0] || null; }
    // a player's season goals (squad list)
    f.sg = function (n) { var p = (d.squad || []).filter(function (x) { return Y.cleanName(x.name) === Y.cleanName(n) || sur(x.name) === sur(n); })[0]; return p ? p.goals || 0 : 0; };
    f.num = function (n) { var p = (d.squad || []).filter(function (x) { return Y.cleanName(x.name) === Y.cleanName(n) || sur(x.name) === sur(n); })[0]; return p && p.number ? p.number : ''; };
    return f;
  }

  // ── a kit in the club's colours with name and number (no photos of real people) ──
  var KITC = {};
  function kit(name, no, c1, c2) {
    var key = name + '|' + no + '|' + c1 + '|' + c2; if (KITC[key]) return KITC[key];
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130"><path d="M38 6 L22 12 L2 34 L16 52 L28 44 L28 124 L92 124 L92 44 L104 52 L118 34 L98 12 L82 6 C78 16 70 20 60 20 C50 20 42 16 38 6Z" fill="' + c1 + '" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>'
      + '<path d="M38 6 C42 16 50 20 60 20 C70 20 78 16 82 6" fill="none" stroke="' + c2 + '" stroke-width="4"/><path d="M2 34 L16 52 M118 34 L104 52" stroke="' + c2 + '" stroke-width="5"/>'
      + (name ? '<text x="60" y="44" text-anchor="middle" font-family="Pretendard,Arial" font-weight="900" font-size="' + (String(name).length > 9 ? 9 : 11) + '" fill="' + c2 + '" letter-spacing="1">' + esc(String(name).toUpperCase().slice(0, 12)) + '</text>' : '')
      + '<text x="60" y="100" text-anchor="middle" font-family="Pretendard,Arial" font-weight="900" font-size="52" fill="' + c2 + '">' + esc(String(no == null ? '' : no)) + '</text></svg>';
    return (KITC[key] = 'data:image/svg+xml,' + encodeURIComponent(s));
  }
  function clubCol(d) { var c = String(d && d.color || '#b02e1d'); return /^#[0-9a-f]{6}$/i.test(c) ? c : '#b02e1d'; }
  function lightOf(c) { var r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 150; }
  function kitOf(f, n) { var c = clubCol(f.d), t = lightOf(c) ? '#1c1a17' : '#ffffff'; return kit(n ? sur(n) : '', n ? f.num(n) : '', c, t); }
  function gkKit(f, n) { return kit(n ? sur(n) : '', n ? f.num(n) : '1', '#1f2937', '#facc15'); }
  function ini(t, bg) { return '<span class="ol-ini" style="background:' + (bg || '#2a261f') + '">' + esc(String(t).charAt(0)) + '</span>'; }
  function crest(f) { var me = (f.d.table || []).filter(function (r) { return r.mine; })[0]; try { return me && me.logo != null ? Y.clubLogo(me.logo) : ''; } catch (e) { return ''; } }
  function dateKo(s) { var p = String(s || '').split('-'); if (p.length < 3) return esc(s || ''); var dt = new Date(+p[0], +p[1] - 1, +p[2]), w = '일월화수목금토'.charAt(dt.getDay()); return (+p[1]) + '월 ' + (+p[2]) + '일 ' + w + '요일'; }
  function scoreLine(f) { return (f.home ? esc(shortClub(f.club)) + ' ' + f.gf + '–' + f.ga + ' ' + esc(f.opp) : esc(f.opp) + ' ' + f.ga + '–' + f.gf + ' ' + esc(shortClub(f.club))); }
  function scorersTxt(list) { var by = {}, order = []; (list || []).forEach(function (s) { if (!by[s.n]) { by[s.n] = []; order.push(s.n); } if (s.m != null) by[s.n].push(s.m + '′'); }); return order.map(function (n) { return esc(sur(n)) + (by[n].length ? ' ' + by[n].join(' ') : ''); }).join(' · '); }
  function mirror(rows) { return rows.filter(function (r) { return r[1] != null && r[2] != null; }).map(function (r) { var mx = Math.max(r[1], r[2]) || 1; return '<div class="ol-mir"><b>' + (r[3] || num(r[1])) + '</b><i class="l" style="width:' + Math.round(r[1] / mx * 100) + '%"></i><span>' + r[0] + '</span><i class="r" style="width:' + Math.round(r[2] / mx * 100) + '%"></i><b>' + (r[4] || num(r[2])) + '</b></div>'; }).join(''); }
  function foot(f, by) { return '<div class="ol-foot"><span>' + esc(by) + '</span><span>야고비 경기 기록으로 지어낸 가상 기사 · 실제 언론사 · 인물과 관계없어요</span></div>'; }

  // ══ words (no AI). A line can carry conditions before '|': W/D/L (result), big, clean, multi, late (winner after 80′),
  // comeback, home/away, top4/low (table), wrun/lrun (streaks), derby, xgthief (won on less xG), xgrob (lost on more),
  // shots (we outshot them), gk (keeper was the star), crowd. '!' in front negates. The most specific lines win; a line
  // used for this paper in its last 40 issues is skipped; each issue keeps its own picks (so it reads the same tomorrow).
  function tags(f) {
    if (f.tg) return f.tg;
    var t = {}, s = f.st || {}, d = f.d;
    t[f.res] = 1; if (f.big) t.big = 1; if (f.clean) t.clean = 1; if (f.multiN >= 2) t.multi = 1; if (f.multiN >= 3) t.hat = 1; t[f.home ? 'home' : 'away'] = 1;
    var ourMins = f.sc.map(function (x) { return x.m; }).filter(function (m) { return m != null; }), theirMins = f.osc.map(function (x) { return x.m; }).filter(function (m) { return m != null; });
    var lastOur = ourMins.length ? Math.max.apply(null, ourMins) : null;
    if (f.res === 'W' && f.gd === 1 && lastOur != null && lastOur >= 80) { t.late = 1; f.lateMin = lastOur; }
    if (f.res === 'W' && theirMins.length && ourMins.length && Math.min.apply(null, theirMins) < Math.min.apply(null, ourMins)) t.comeback = 1;
    if (f.res === 'L' && theirMins.length && ourMins.length && Math.min.apply(null, ourMins) < Math.min.apply(null, theirMins)) t.blown = 1;
    if (f.latest && f.pos) { if (f.pos <= 4) t.top4 = 1; if (f.pos === 1) t.top = 1; if (f.pos >= 16) t.low = 1; if (f.winRun >= 3) t.wrun = 1; }
    try { var form = String((d.status || {}).form || ''); if (f.latest && /LLL$/.test(form)) t.lrun = 1; } catch (e) { }
    try { var rv = d.extras && d.extras.rival; if (rv && rv.team && (rv.team === f.opp || Y.cleanName(rv.team) === Y.cleanName(f.opp))) t.derby = 1; } catch (e) { }
    if (s.xg != null && s.oxg != null) { t.xg = 1; if (f.res === 'W' && s.xg < s.oxg) t.xgthief = 1; if (f.res === 'L' && s.xg > s.oxg) t.xgrob = 1; }
    if (s.sh != null) { t.st = 1; if (s.sh > s.osh) t.shots = 1; }
    if (f.gk && f.star && f.gk.n === f.star.n) t.gk = 1;
    if (f.att && (d.crowd || {}).average && f.att > d.crowd.average) t.crowd = 1;
    if (f.hero) t.hero = 1;
    return (f.tg = t);
  }
  function okTags(spec, t) { if (!spec) return true; var a = spec.split('+'); for (var i = 0; i < a.length; i++) { var x = a[i], neg = x.charAt(0) === '!'; if (neg) x = x.slice(1); if (!!t[x] === neg) return false; } return true; }
  var MEMK = 'yagobi.outlets.mem', MEM = null;
  function mem() { if (MEM) return MEM; try { MEM = JSON.parse(localStorage.getItem(MEMK) || '{}') || {}; } catch (e) { MEM = {}; } MEM.iss = MEM.iss || {}; MEM.used = MEM.used || {}; return MEM; }
  var memT = 0;
  function memSave() { clearTimeout(memT); memT = setTimeout(function () { try { var M = mem(), ks = Object.keys(M.iss); if (ks.length > 150) ks.sort().slice(0, ks.length - 150).forEach(function (k) { delete M.iss[k]; }); localStorage.setItem(MEMK, JSON.stringify(M)); } catch (e) { } }, 400); }
  function hsh(s) { return Y.seedOf(s).toString(36) + String(s).length.toString(36); }
  var SALT = [null, 'daily', 'whistle', 'locker', 'offside', 'pitch', 'chron', 'terrace'];
  function picker(f, salt) {
    var k = typeof salt === 'number' ? SALT[salt] || ('p' + salt) : salt, n = 0, t = tags(f), M = mem(), id = f.date + '|' + f.opp + '|' + f.gf + '-' + f.ga;
    var iss = M.iss[id] = M.iss[id] || {}, used = M.used[k] = M.used[k] || [];
    var inIssue = {};
    return function (list) {
      var slot = k + n++; if (!list || !list.length) return '';
      var C = list.map(function (x) { var i = x.indexOf('|'), sp = i > 0 && /^[!a-zA-Z0-9+]+$/.test(x.slice(0, i)) ? x.slice(0, i) : '', tx = sp ? x.slice(i + 1) : x; return { sp: sp, n: sp ? sp.split('+').length : 0, t: tx, h: hsh(tx) }; }).filter(function (c) { return okTags(c.sp, t); });
      if (!C.length) C = [{ sp: '', n: 0, t: list[list.length - 1].replace(/^[!a-zA-Z0-9+]+\|/, ''), h: '' }];
      var had = iss[slot]; if (had) { var hit = C.filter(function (c) { return c.h === had; })[0]; if (hit) { inIssue[hit.h] = 1; return hit.t; } }
      // the most specific group first, but never fewer than three to choose from when there are more
      var mx = Math.max.apply(null, C.map(function (c) { return c.n; })), G = C.filter(function (c) { return c.n === mx; });
      for (var lv = mx - 1; G.length < 3 && lv >= 0; lv--) G = G.concat(C.filter(function (c) { return c.n === lv; }));
      var fresh = G.filter(function (c) { return used.indexOf(c.h) < 0 && !inIssue[c.h]; }); if (!fresh.length) fresh = G.filter(function (c) { return !inIssue[c.h]; }); if (!fresh.length) fresh = G;
      var pick = fresh[(f.seed + n * 7 + slot.length) % fresh.length];
      iss[slot] = pick.h; inIssue[pick.h] = 1; used.push(pick.h); if (used.length > 40) used.splice(0, used.length - 40); memSave();
      return pick.t;
    };
  }
  function fill(t, f, x, raw) {
    x = x || {}; var cl = shortClub(f.club), s = f.st || {};
    var V = { opp: f.opp, club: cl, hero: f.hero ? sur(f.hero) : cl, gf: f.gf, ga: f.ga, sc: f.gf + '-' + f.ga, pos: f.pos || '', pts: f.pts || '', gk: f.gk ? sur(f.gk.n) : '골키퍼', next: f.next ? f.next.opp : '다음 상대', n: f.multiN || '', sg: f.hero ? f.sg(f.hero) : '', star: f.star ? sur(f.star.n) : cl, worst: f.worst ? sur(f.worst.n) : '', min: f.lateMin || '', att: f.att ? num(f.att) : '', xg: s.xg != null ? num(s.xg, 2) : '', oxg: s.oxg != null ? num(s.oxg, 2) : '', sh: s.sh != null ? s.sh : '', osh: s.osh != null ? s.osh : '', wrun: f.winRun || '', gap: f.gap != null ? Math.abs(f.gap) : '' };
    return String(t).replace(/\{([a-zA-Z0-9]+)(?::([^/}]*)\/([^}]*))?\}/g, function (m, k, a, b) {
      var v = x[k] != null ? x[k] : V[k]; if (v == null) return m; v = String(v);
      return (raw ? v : esc(v)) + (a != null ? jo(v, a, b) : '');
    });
  }
  function fr(t, f) { return fill(t, f, null, true); }
  // headlines, by paper
  var H = {
    daily: ['W+big|{club}, {opp}에 {sc} 대승', 'W+big|{club} 화력 폭발… {opp} {sc} 완파', 'W+big+multi|{hero} {n}골, {club} {opp} 대파', 'W+big|대량 득점 {club}, {opp} 크게 꺾었다', 'W+hat|{hero} 해트트릭… {club}, {opp} 완파',
      'W+multi|{hero} 멀티골, {club} {opp} 꺾었다', 'W+multi|{hero} 두 방, {club} 승점 3 챙겼다', 'W+late|{min}분 결승골, {club} {opp} 극적으로 꺾었다', 'W+late|막판 한 방… {club}, {opp}전 짜릿한 승리', 'W+comeback|선제골 내주고도… {club}, {opp}에 역전승', 'W+comeback|{club} 뒤집었다, {opp}에 {sc} 역전승',
      'W+clean|{club}, {opp}에 무실점 승리', 'W+clean|{gk} 무실점… {club} {opp} 꺾고 승점 3', 'W+wrun|{club} {wrun}연승 질주, {opp}도 넘었다', 'W+top4|{club}, {opp} 잡고 {pos}위 지켰다', 'W+derby|더비 승자는 {club}… {opp}에 {sc}', 'W+xgthief|밀리고도 이겼다… {club}, {opp}에 {sc}', 'W+away|{club}, {opp} 원정서 승점 3', 'W+home|안방 지킨 {club}, {opp} {sc} 제압',
      'W|{hero:이/가} 갈랐다, {club} {opp}에 {sc} 승', 'W|{club}, {opp} 꺾고 승점 3', 'W|{club} {sc} 승… {opp}전 승리', 'W|{opp} 넘은 {club}, 흐름 이어 갔다', 'W|{hero} 활약 {club}, {opp}에 승리',
      'D+clean|{club}–{opp}, 득점 없이 비겼다', 'D+clean|0-0, {club:과/와} {opp} 승점 1씩', 'D+derby|더비는 무승부… {club}–{opp} {sc}', 'D+xgrob|더 많이 찼지만… {club}, {opp:과/와} {sc}', 'D+away|{club}, {opp} 원정서 승점 1', 'D|{club}, {opp:과/와} {sc} 무승부', 'D|승점 1씩 나눈 {club}–{opp}', 'D|{club}–{opp}, 마지막 한 끗이 모자랐다', 'D|{sc}, 웃지도 울지도 못한 {club}',
      'L+big|{club}, {opp}에 {sc} 완패', 'L+big|무너진 {club}… {opp}에 대패', 'L+blown|앞서다 뒤집혔다… {club}, {opp}에 {sc}', 'L+xgrob|더 많이 두드리고도 졌다… {club}, {opp}에 {sc}', 'L+lrun|{club} 연패 수렁… {opp}에도 졌다', 'L+derby|더비 패배… {club}, {opp}에 {sc}', 'L+home|안방서 고개 숙인 {club}, {opp}에 {sc}', 'L|{club}, {opp}에 {sc} 덜미', 'L|{opp}에 진 {club}, 숙제 남겼다', 'L|{club} 흐름 끊겼다… {opp}에 {sc}', 'L|{club}, {opp} 벽 넘지 못했다'],
    whistle: ['W+hat|{hero} 트리플 크라운!', 'W+hat|공 집에 가져가라, {hero}!', 'W+multi|{hero} 두 번 쐈다!', 'W+multi|{hero:이/가} 다 했다!', 'W+multi|{hero} 미쳤다!', 'W+multi|{hero} 원맨쇼!', 'W+late|{min}분의 기적!', 'W+late|막판에 터졌다!', 'W+late|심장 터질 뻔!', 'W+comeback|뒤집었다!', 'W+comeback|지는 줄 알았지?', 'W+big|{opp} 녹다운!', 'W+big|오늘 밤 {opp} 잠 못 잔다!', 'W+big|이건 경기가 아니라 학살!', 'W+clean|철벽! {opp} 0골', 'W+clean|{gk} 벽 세웠다!', 'W+derby|더비는 우리 거다!', 'W+wrun|{wrun}연승! 멈출 수 없다!', 'W+xgthief|도둑 승리! 그래도 3점!', 'W|{hero:이/가} 해냈다!', 'W|{opp} 수비 정전 사태!', 'W|{hero} 한 방에 끝!', 'W|{hero} 매직!', 'W|이겼다! 일단 이겼다!', 'W|{club} 오늘도 웃었다!',
      'D+clean|0-0… 졸았다', 'D+clean|골은 어디 갔나?', 'D|반반 치킨 같은 경기', 'D|90분 동안 뭐 했냐!', 'D|{opp:과/와} 사이좋게 1점씩', 'D|비겼다… 그게 다다', 'D+xgrob|골대가 미웠다!',
      'L+big|대참사!', 'L+big|{club} 수비 실종 신고!', 'L+big|{sc}… 말을 잃었다', 'L+blown|다 이긴 걸 놓쳤다!', 'L+lrun|또 졌다! 언제까지!', 'L+derby|더비 굴욕!', 'L+xgrob|찼는데 안 들어갔다!', 'L|이게 실화냐!', 'L|{opp}에 당했다!', 'L|{club} 팬들 단체 멘붕', 'L|오늘은 잊자!'],
    offside: ['W+big|{club} 지금 난리남 ㄷㄷ', 'W+big|{opp} 팬들 단체 탈주 중 ㅋㅋ', 'W+multi|{hero} 폼 실화냐 ㄷㄷ', 'W+multi|{hero} 이적료 지금 얼마임??', 'W+late|{min}분 골 ㄷㄷ 현장 반응 미쳤다', 'W+comeback|역전승 ㄷㄷ 다들 포기했던 그 순간', 'W+top4|{club} 진짜 {pos}위 실화?', 'W|{club} 요즘 왜 이렇게 잘함?', 'W|{club} 팬들 지금 축제 중 ㅋㅋ', 'W|{hero} 활약에 댓글 난리남',
      'D|{club} 이거 맞냐…?', 'D|무승부인데 댓글 난리남', 'D|{opp}전 무승부, 팬들 반응 극과 극', 'L+big|{club} 역대급 참사 ㄷㄷ', 'L+big|{sc}?? 이게 프로 경기라고?', 'L+lrun|{club} 이대로 괜찮나… 연패 원인 분석(아님)', 'L|{club} 감독 경질각?? (아님)', 'L|{club} 팬들 폭발한 이유', 'L|{opp}한테 진 거 실화냐'],
    pitch: ['W+xgthief|{xg} 대 {oxg}, 숫자를 이긴 승리', 'W+xgthief|기대 득점은 밀렸다. 결과는 아니었다', 'W+xg+big|{xg} 대 {oxg}, 숫자도 압도적이었다', 'W+xg|{xg} 대 {oxg}, 이긴 이유가 숫자에 있다', 'W+xg|기대 득점 {xg}가 말한 승리', 'W+st|슈팅 {sh} 대 {osh}, 승리의 설계도', 'W+clean+st|상대 유효 슈팅이 말해 주는 무실점', 'W|기록지로 읽는 {club}의 {sc}',
      'D+xgrob|{xg} 대 {oxg}, 더 이길 만했다', 'D+xg|{xg} 대 {oxg}, 무승부가 공정했나', 'D+st|슈팅 {sh} 대 {osh}, 균형의 90분', 'D|숫자로 보면 반반이었다',
      'L+xgrob|{xg} 대 {oxg}, 운이 등을 돌렸다', 'L+xg+big|{xg} 대 {oxg}, 숫자도 변명을 못 한다', 'L+xg|{xg} 대 {oxg}, 진 이유를 숫자로', 'L+st|슈팅 {sh} 대 {osh}, 어디서 밀렸나', 'L|진 경기를 숫자로 다시 읽다'],
    chron: ['W+big|역시 우리 {club}! “그냥 클래스 차이”', 'W+big|{opp}? 상대가 안 됐다', 'W+derby|이 도시의 주인은 {club}이다', 'W+late|끝까지 믿은 사람이 이겼다', 'W+comeback|우리는 포기를 모른다', 'W+clean|우리 골문은 오늘도 닫혀 있었다', 'W+multi|{hero}, 오늘도 우리의 영웅', 'W|역시 우리 {club}!', 'W|이길 팀이 이겼다', 'W|{opp}, 다음엔 더 연습해 와라',
      'D|오늘은 {opp}에 1점 양보했다', 'D|진 건 아니다. 그게 중요하다', 'D|사실상 이긴 경기', 'D+away|원정 승점 1, 이건 승리다',
      'L+big|이 경기는 기록에서 지우자', 'L+big|모두 잔디 탓이다', 'L|심판만 아니었으면…', 'L|오늘은 운이 {opp} 편이었다', 'L|고개 숙이지 마라, {club}', 'L+derby|더비 패배는 잊자. 다음엔 갚는다'],
    terrace: ['W+big|{gf}골! 오늘은 다 같이 목이 쉬었다', 'W+big|이런 날을 위해 시즌권을 샀다', 'W+late|{min}분, 테라스가 무너질 뻔했다', 'W+crowd|{att}명이 함께 부른 그 노래', 'W+away|원정석이 제일 시끄러웠다', 'W|이긴 날의 골목은 시끄럽다', 'W|{hero}의 골, 테라스가 들썩였다', 'W|오늘 집에 가는 길은 짧았다',
      'D|승점 1, 그래도 노래는 멈추지 않았다', 'D|비긴 날도 우리는 끝까지 남았다', 'D+crowd|{att}명, 결과보다 큰 목소리',
      'L|진 날에도 응원가는 끝까지', 'L|오늘은 아팠다. 다음 홈경기에 또 보자', 'L+big|힘든 밤. 그래도 우리는 테라스에 선다', 'L+big|이런 날 남는 사람이 진짜 팬이다', 'L+away|먼 길 가서 졌다. 그래도 또 간다']
  };
  var DEKS = {
    daily: ['W+clean|{hero}의 활약 속에 무실점까지 챙겼다', 'W+multi|{hero:은/는} 혼자 {n}골을 책임졌다', 'W+late|{min}분, 경기장이 한꺼번에 일어섰다', 'W+comeback|먼저 맞고도 흔들리지 않았다', 'W+top4|{pos}위, 승점 {pts}. 흐름이 이어진다', 'W+xgthief|내용에서는 밀렸지만 결정력이 갈랐다', 'W|내용과 결과를 함께 챙긴 경기였다', 'W|필요한 순간에 골이 나왔다', 'W|큰 위기 없이 경기를 닫았다',
      'D+clean|두 골키퍼 모두 바쁜 하루였다', 'D|서로 한 번씩 흐름을 주고받았다', 'D|마지막 한 끗이 모자랐다', 'D+away|원정에서 승점 1은 나쁘지 않다',
      'L+blown|먼저 넣고도 지켜 내지 못했다', 'L+xgrob|더 많은 기회를 만들고도 졌다', 'L+lrun|연패가 길어지고 있다', 'L|내용보다 결과가 아쉬운 하루', 'L|수비 집중력이 끝까지 이어지지 않았다', 'L|다음 경기까지 고칠 게 많다'],
    whistle: ['W|{opp} 수비진, 오늘 밤 악몽 예약', 'W|본지 단독 분석: 그냥 {hero:이/가} 잘함', 'W+multi|{hero} 측 “원래 이 정도는 함”', 'W+late|심장약 챙겨라! {min}분에 터졌다', 'W+clean|{gk} “공이 안 보였다고? 난 다 보였다”', 'W|{club} 팬들 귀갓길 노래 4절까지',
      'D|본지 기자 3명 중 2명 졸았다', 'D|무승부 소식에 동네 치킨집 매출 반토막', 'D|골대만 열심히 일했다',
      'L|{club} 팬들 단체로 한숨… 경기장 기온 2도 올라(목격담)', 'L|본지 긴급 진단: 이대로 괜찮나', 'L+big|감독실 불 꺼지지 않았다(목격자: 없음)', 'L|라커룸 2시간 침묵 (취재원: 청소 아저씨)']
  };
  // other features can hand a paper its lead: localStorage 'yagobi.outlets.leads' = {list:[{date:'YYYY-MM-DD', outlet:'daily'|…|'any', head, src}]}
  // (date = the match date; plain text; the newest one for that match and paper wins). Never needs this module to be loaded.
  function leadFor(f, k) { try { var L = (JSON.parse(localStorage.getItem('yagobi.outlets.leads') || '{}') || {}).list || []; for (var i = L.length - 1; i >= 0; i--) { var x = L[i]; if (x && x.date === f.date && (x.outlet === k || x.outlet === 'any') && x.head) return String(x.head).slice(0, 60); } } catch (e) { } return null; }
  function hl(f, k) {
    var own = leadFor(f, k); if (own) return esc(own);
    var P = picker(f, 'h' + k), list = H[k] || H.daily;
    if (k === 'pitch' && !tags(f).st) list = ['{sc}, 숫자로 다시 본 90분', '기록지로 읽는 {club}의 {sc}', '결과 뒤에 숨은 숫자들'];
    return fill(P(list), f);
  }

  // ══ pages ══
  var P = {};
  P.daily = function (f) {
    var pk = picker(f, 1), cl = shortClub(f.club), R = REP.daily, star = f.star, worst = f.worst;
    var lead = [cl + jo(cl, '이', '가') + ' ' + dateKo(f.date).replace(/ .요일$/, '') + ' ' + (f.home ? '홈' : '원정') + '에서 ' + f.opp + '와 맞붙어 ' + f.gf + '-' + f.ga + (f.res === 'W' ? '로 이겼다.' : f.res === 'L' ? '로 졌다.' : '로 비겼다.')];
    if (f.sc.length) lead.push(scorersTxt(f.sc).replace(/<[^>]+>/g, '') + jo(sur(f.sc[f.sc.length - 1].n), '이', '가') + ' 골망을 흔들었다.');
    if (f.att) lead.push(num(f.att) + '명의 관중이 경기장을 채웠다.');
    var p2 = [];
    if (f.st.sh != null) p2.push(cl + '는 슈팅 ' + f.st.sh + '개로 상대(' + f.st.osh + '개)' + (f.st.sh > f.st.osh ? '보다 많이 때렸다.' : f.st.sh < f.st.osh ? '보다 적게 때렸다.' : '와 같았다.'));
    if (f.st.pos != null) p2.push('점유율은 ' + f.st.pos + '%였다.');
    p2.push(fr(pk(['W|흐름을 내주는 시간이 짧았고, 필요한 순간에 골이 나왔다.', 'W|경기 내내 주도권을 쥐고 있었다.', 'W|상대가 숨 돌릴 틈을 거의 주지 않았다.', 'W|전반에 잡은 리드를 끝까지 지켜 냈다.', 'W+clean|수비 라인은 90분 내내 한 번도 무너지지 않았다.', 'W+clean|{gk:은/는} 바쁘지 않았지만, 필요할 때 자리에 있었다.', 'W+late|경기는 마지막 몇 분에야 갈렸다.', 'W+late|무승부로 끝나는 듯하던 경기가 {min}분에 뒤집혔다.', 'W+comeback|먼저 실점했지만 서두르지 않았다.', 'W+comeback|선제골을 내준 뒤 오히려 경기가 풀렸다.', 'W+big|점수 차가 벌어진 뒤에도 공격의 고삐를 늦추지 않았다.', 'W+xgthief|내용만 보면 쉽지 않은 경기였지만, 결정력에서 앞섰다.', 'W+away|원정의 부담은 경기 초반에 이미 털어 냈다.', 'L|실점 뒤 흔들린 시간이 길었다.', 'L|기회는 있었지만 마무리가 따르지 않았다.', 'L|상대의 압박에 빌드업이 자주 끊겼다.', 'L|후반 들어 간격이 벌어지면서 공간을 내줬다.', 'L+big|한 번 무너진 수비는 끝내 정리되지 않았다.', 'L+big|실점이 이어지자 선수들의 발걸음도 무거워졌다.', 'L+xgrob|더 많은 기회를 만들고도 결과를 가져오지 못했다.', 'L+xgrob|슈팅 숫자에서는 앞섰지만 골문은 열리지 않았다.', 'L+late|버티던 경기가 막판 실점으로 무너졌다.', 'L+blown|앞서던 경기를 지키지 못했다.', 'L+clean|한 골 차, 그 한 골이 끝내 나오지 않았다.', 'D|두 팀 모두 결정적인 한 방이 모자랐다.', 'D|마지막 10분은 서로 조심스러웠다.', 'D|주도권은 여러 번 오갔지만 균형은 깨지지 않았다.', 'D|양 팀 모두 이길 기회와 질 위기를 한 번씩 넘겼다.', 'D+clean|골키퍼 두 명이 주인공인 경기였다.', 'D+clean|0의 균형은 끝내 깨지지 않았다.', 'D+xgrob|기회의 질은 우리 쪽이 더 좋았지만 마무리가 아쉬웠다.', 'D+blown|리드를 잡고도 지켜 내지 못했다.', 'D+comeback|끌려가던 경기를 따라잡은 것은 소득이다.']), f));
    var p3 = [];
    if (star) p3.push(sur(star.n) + jo(sur(star.n), '은', '는') + ' 평점 ' + num(star.r, 1) + '로 이날 가장 높은 점수를 받았다.' + (star.line ? ' ' + star.line : ''));
    if (worst && worst.r < 6.5) p3.push('반면 ' + sur(worst.n) + '(' + num(worst.r, 1) + ')는 아쉬움을 남겼다.');
    if (f.next) p3.push(cl + jo(cl, '은', '는') + ' ' + Y.md(f.next.date) + ' ' + f.next.opp + (f.next.home ? '를 홈으로 불러들인다.' : ' 원정을 떠난다.'));
    var quote = fr(pk(['W|“선수들이 약속한 대로 뛰었다.”', 'W|“오늘 같은 집중력이면 누구와도 해볼 만하다.”', 'W|“준비한 것이 그대로 나왔다. 선수들에게 고맙다.”', 'W|“승점 3을 가져왔다. 오늘은 그걸로 충분하다.”', 'W|“아직 고칠 점이 많다. 그래도 이긴 날은 즐기겠다.”', 'W+clean|“무실점이 가장 기쁘다. 뒤에서 다 함께 막아 냈다.”', 'W+late|“끝까지 믿었다. 선수들도 그랬다.”', 'W+comeback|“먼저 맞고도 흔들리지 않은 게 오늘의 수확이다.”', 'W+big|“점수 차보다 경기 내용이 더 마음에 든다.”', 'W+multi|“{hero}? 오늘은 따로 말이 필요 없다.”', 'W+wrun|“연승은 신경 쓰지 않는다. 다음 경기만 본다.”', 'L|“결과는 받아들인다. 다음 경기가 중요하다.”', 'L|“오늘은 우리가 부족했다.”', 'L|“변명하지 않겠다. 다시 준비하겠다.”', 'L|“선수들 탓이 아니다. 내가 더 잘했어야 했다.”', 'L+big|“팬들에게 미안하다. 이런 경기는 다시 없어야 한다.”', 'L+xgrob|“기회는 충분했다. 넣지 못하면 이길 수 없다.”', 'L+late|“90분을 잘 버텼는데 마지막이 아쉽다.”', 'L+lrun|“지금은 고개를 들어야 할 때다.”', 'D|“승점 1도 소중하다.”', 'D|“이길 수 있었던 경기라 아쉽다.”', 'D|“지지 않은 것에 의미를 두겠다.”', 'D|“두 팀 다 최선을 다했다. 공정한 결과다.”', 'D+clean|“무실점은 좋다. 골은 다음 경기에서 넣으면 된다.”', 'D+blown|“리드를 지키지 못한 건 반성할 부분이다.”', 'D+away|“원정 승점 1, 나쁘지 않다.”']), f);
    var ratings = f.rows.slice(0, 11);
    var ears = '<div class="ol-ear"><small>오늘의 숫자</small><b>' + (f.st.sh != null ? f.st.sh : f.gf) + '</b><span>' + (f.st.sh != null ? '우리 슈팅 수' : '넣은 골') + '</span></div>';
    var earR = f.next ? '<div class="ol-ear r"><small>다음 경기</small><b>' + esc(f.next.opp) + ' (' + (f.next.home ? '홈' : '원정') + ')</b><span>' + esc(Y.md(f.next.date)) + '</span></div>' : '<div class="ol-ear r"><small>경기</small><b>' + esc(f.comp || '') + '</b><span>' + esc(Y.md(f.date)) + '</span></div>';
    var heroN = f.hero, secondN = (f.sc.filter(function (s) { return s.n !== heroN; })[0] || {}).n || (f.rows[1] && f.rows[1].n !== heroN ? f.rows[1].n : null);
    return '<div class="ol-daily">'
      + '<header class="ol-mast">' + ears + '<div class="ol-title"><h1>FM 스포츠 데일리</h1><div class="ol-dl">' + dateKo(f.date) + ' <i>·</i> 축구 전문 일간 <i>·</i> ' + esc(f.comp || '') + '</div></div>' + earR + '</header>'
      + '<div class="ol-secbar"><b>' + esc(f.comp || '축구') + '</b><span>경기 리포트</span><em>' + scoreLine(f) + '</em></div>'
      + '<div class="ol-grid"><article class="ol-lead"><h2>' + hl(f, 'daily') + '</h2><p class="ol-stand">' + fill(pk(DEKS.daily), f) + '</p>'
      + '<div class="ol-by">' + ini(R[0]) + '<span><b>' + R[0] + '</b> ' + R[1] + (f.home ? ' · ' + esc(shortClub(f.club)) + ' 홈구장에서' : '') + '</span></div>'
      + '<figure class="ol-hero"><div class="ol-kit">' + (heroN ? '<img src="' + kitOf(f, heroN) + '" alt="">' : '') + (secondN ? '<img class="b" src="' + kitOf(f, secondN) + '" alt="">' : '') + '</div><div class="ol-heroscore"><small>최종 스코어</small><b>' + f.gf + '–' + f.ga + '</b><span>' + (scorersTxt(f.sc) || '득점 기록 없음') + (f.osc.length ? '<br>' + esc(f.opp) + ' ' + scorersTxt(f.osc) : '') + '</span></div></figure>'
      + (heroN ? '<p class="ol-cap"><b>' + ko(heroN) + '</b> ' + (f.multiN >= 2 ? '이날 ' + f.multiN + '골을 넣었다.' : '이날 팀에서 가장 빛났다.') + (f.sg(heroN) ? ' 시즌 ' + f.sg(heroN) + '골.' : '') + ' <i>그래픽 · 야고비</i></p>' : '')
      + '<div class="ol-body"><p class="ol-dc">' + esc(lead.join(' ')) + '</p><p>' + esc(p2.join(' ')) + '</p><blockquote>' + esc(quote) + '<cite>경기 뒤 감독</cite></blockquote><p>' + esc(p3.join(' ')) + '</p></div></article>'
      + '<aside class="ol-side"><h5>매치 팩트</h5><div class="ol-sc"><b>' + esc(shortClub(f.club)) + '</b><strong>' + f.gf + '–' + f.ga + '</strong><b>' + esc(f.opp) + '</b></div>'
      + mirror([['슈팅', f.st.sh, f.st.osh], ['유효 슈팅', f.st.sot, f.st.osot], ['점유율', f.st.pos, f.st.opos, f.st.pos + '%', f.st.opos + '%'], ['기대 득점', f.st.xg, f.st.oxg, f.st.xg != null ? num(f.st.xg, 2) : '', f.st.oxg != null ? num(f.st.oxg, 2) : '']])
      + (f.att ? '<p class="ol-kv"><span>관중</span><b>' + num(f.att) + '명</b></p>' : '') + (f.latest && f.pos ? '<p class="ol-kv"><span>순위</span><b>' + f.pos + '위 · 승점 ' + f.pts + '</b></p>' : '')
      + (ratings.length ? '<h5 class="ol-rh">선수 평점 <small>10점 만점</small></h5><div class="ol-rate">' + ratings.map(function (x, i) { return '<div' + (i === 0 ? ' class="star"' : '') + '><em>' + Math.round(x.r) + '</em><b>' + ko(x.n) + ' <small>' + esc(x.pos || '') + '</small></b><span>' + esc(x.line || '') + '</span></div>'; }).join('') + '</div>' + (star ? '<p class="ol-sm">★ 스타맨 <b>' + ko(star.n) + '</b></p>' : '') : '<p class="ol-note">평점은 경기 기록이 쌓이면 실려요.</p>')
      + '</aside></div>' + foot(f, '글 · ' + R[0] + ' ' + R[1]) + '</div>';
  };
  // 데일리 휘슬: a red-top back page. Score band across the top, one giant headline over the picture, teasers down the
  // side, a short punchy story, the star man and one-line ratings, a barcode.
  P.whistle = function (f) {
    var pk = picker(f, 2), heroN = f.hero, R = REP.whistle, cl = shortClub(f.club), t = tags(f);
    var h = hl(f, 'whistle'), words = String(h).split(' '), hh = words.length >= 3 ? words.slice(0, Math.ceil(words.length / 2)).join(' ') + '<br><span>' + words.slice(Math.ceil(words.length / 2)).join(' ') + '</span>' : words.length === 2 ? words[0] + '<br><span>' + words[1] + '</span>' : '<span>' + h + '</span>';
    var me = (f.d.table || []).filter(function (r) { return r.mine; })[0], them = (f.d.table || []).filter(function (r) { return r.team === f.opp || Y.cleanName(r.team) === Y.cleanName(f.opp); })[0];
    var logo = function (r) { try { return r && r.logo != null ? Y.clubLogo(r.logo) : ''; } catch (e) { return ''; } };
    var L = [f.home ? [cl, f.gf, logo(me)] : [f.opp, f.ga, logo(them)], f.home ? [f.opp, f.ga, logo(them)] : [cl, f.gf, logo(me)]];
    var story = [];
    story.push(pk(['W+multi|' + (heroN ? sur(heroN) + jo(sur(heroN), '이', '가') + ' 또 터졌다.' : ''), 'W+late|끝날 때까지 끝난 게 아니었다.', 'W+comeback|먼저 얻어맞고도 쓰러지지 않았다.', 'W+clean|' + f.opp + jo(f.opp, '은', '는') + ' 90분 동안 골문 근처에도 못 왔다(거의).', 'W|' + cl + jo(cl, '이', '가') + ' 해냈다.', 'W|오늘 밤 웃는 쪽은 ' + cl + '였다.', 'D|90분이 지나도 큰일은 일어나지 않았다(거의).', 'D|이긴 것도 진 것도 아닌, 애매한 밤이었다.', 'L+big|' + cl + jo(cl, '이', '가') + ' 무너졌다. 완전히.', 'L|' + cl + jo(cl, '이', '가') + ' 고개를 숙였다.', 'L|기대는 컸고, 결과는 작았다.']));
    if (f.sc.length) story.push(scorersTxt(f.sc).replace(/<[^>]+>/g, '') + '. ' + pk(['상대 수비진은 끝내 해답을 찾지 못했다.', '관중석은 그때마다 들썩였다.', '골망이 흔들릴 때마다 원정석은 조용해졌다.', '그 순간 경기장 지붕이 날아갈 뻔했다.']));
    if (t.st) story.push('슈팅 ' + f.st.sh + '개 대 ' + f.st.osh + '개. ' + pk(['W|숫자도 거짓말을 안 했다.', 'L|숫자로는 안 졌는데 왜 졌을까.', 'D|숫자도 결정을 못 내렸다.', '본지 계산기도 놀랐다.']));
    story.push(pk(['W|본지 취재 결과 승리 비결은 경기 전 먹은 김치찌개로 밝혀졌다(취재원: 없음).', 'W|구단 관계자는 “그냥 잘했다”고 말했다(고 본지는 믿는다).', 'W|라커룸에서 노래가 30분 동안 흘러나왔다는 후문(목격자: 매점 아주머니).', 'W|' + f.opp + ' 버스는 경기 끝나고 10분 만에 사라졌다.', 'L|본지는 원인을 잔디, 날씨, 그리고 월요일로 지목한다.', 'L|라커룸에서는 2시간 동안 아무도 말이 없었다는 후문(목격자: 없음).', 'L|감독실 불은 새벽까지 꺼지지 않았다(고 들었다).', 'D|본지 기자는 후반 70분에 졸았다고 고백했다.', 'D|승점 1을 두고 팬들 사이 의견이 정확히 반으로 갈렸다.']));
    if (f.next) story.push(pk(['다음 상대 ' + f.next.opp + ', 떨고 있나?', f.next.opp + jo(f.next.opp, '은', '는') + ' 오늘 경기를 봤을까?', '다음은 ' + f.next.opp + '. 본지는 벌써 제목을 고민 중이다.']));
    var rate = f.rows.slice(0, 2).concat(f.rows.slice(-2)).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var ws = { 10: ['다른 종목 선수', '평점표 고장 남'], 9: ['혼자 다른 종목', '오늘의 주인공', '월드클래스 체험판'], 8: ['밥값 그 이상', '믿고 보는 이름', '오늘 좀 치던데'], 7: ['조용히 다 함', '무난무난', '할 일은 했다'], 6: ['오늘은 패스', '존재감 실종 신고', '있었나?'], 5: ['다음 주 훈련 1등 출근 요망', '어디 있었나', '잊고 싶은 90분'], 4: ['노코멘트', '할 말이 없다'] };
    var side = [];
    if (f.latest && f.pos) side.push(['순위', f.pos + '위 · 승점 ' + f.pts, f.gap != null && f.gap < 0 ? '선두와 ' + Math.abs(f.gap) + '점 차' : f.pos === 1 ? '선두 질주' : '']);
    if (f.next) side.push(['다음 상대', f.next.opp, Y.md(f.next.date) + (f.next.home ? ' · 홈' : ' · 원정')]);
    if (f.worst) side.push(['오늘의 굴욕', sur(f.worst.n), '평점 ' + num(f.worst.r, 1)]);
    if (f.att) side.push(['관중', num(f.att) + '명', f.home ? '홈 응원' : '원정 응원']);
    if (side.length < 4 && f.st.sh != null) side.push(['슈팅', f.st.sh + ' 대 ' + f.st.osh, f.st.sh > f.st.osh ? '많이 찼다' : f.st.sh < f.st.osh ? '덜 찼다' : '똑같이 찼다']);
    if (side.length < 4 && f.st.pos != null) side.push(['점유율', f.st.pos + '%', f.st.pos >= 50 ? '공은 우리 것' : '공은 남의 것']);
    if (side.length < 4 && f.star) side.push(['오늘의 별', sur(f.star.n), '평점 ' + num(f.star.r, 1)]);
    side = side.slice(0, 4);
    return '<div class="ol-whistle"><header><div class="ol-wlogo"><em>데일리</em>휘슬</div><div class="ol-wsec">스포츠</div>'
      + '<div class="ol-wpuff y"><small>INSIDE</small><b>' + esc(pk(['평점 전체 · 4면', '라커룸 엿보기 · 6면', '독자 투표 · 8면'])) + '</b></div><div class="ol-wpuff k"><small>오늘의 한마디</small><b>' + esc(fill(pk(['W|“{hero} 없었으면 어쩔 뻔”', 'W|“이 맛에 축구 본다”', 'L|“다음엔 갚는다”', 'L|“환불 되나요?”', 'D|“애매하다, 정말”', '“사실 확인: 대충”']), f)) + '</b></div>'
      + '<div class="ol-wprice"><b>공짜!</b><small>0 Y코인</small></div></header>'
      + '<div class="ol-wband"><span class="wcmp">' + esc(f.comp || '') + '</span><span class="tm">' + L[0][2] + esc(L[0][0]) + '</span><b>' + L[0][1] + '</b><b>' + L[1][1] + '</b><span class="tm r">' + esc(L[1][0]) + L[1][2] + '</span><span class="cmp r">경기 리포트 · 평점 4·5면</span></div>'
      + '<div class="ol-wmain"><aside class="ol-wside">' + side.map(function (s) { return '<div><small>' + esc(s[0]) + '</small><b>' + esc(s[1]) + '</b>' + (s[2] ? '<span>' + esc(s[2]) + '</span>' : '') + '</div>'; }).join('') + '</aside>'
      + '<div class="ol-wpic">' + (heroN ? '<img src="' + kitOf(f, heroN) + '" alt="">' + (f.sg(heroN) ? '<span class="ol-bur">시즌<br>' + f.sg(heroN) + '골!</span>' : '') : '') + '<div class="ol-wtx"><div class="ol-wex">' + (f.res === 'W' ? '독점' : f.res === 'L' ? '충격' : '현장') + '</div><h2>' + hh + '</h2><p class="ol-wdek">' + fill(pk(DEKS.whistle), f) + '</p></div></div></div>'
      + '<div class="ol-wrow"><div class="ol-wstory"><p class="ol-wby">' + R[0] + ' 기자 · ' + R[1] + '</p><p>' + esc(story.filter(Boolean).join(' ')) + '</p></div>'
      + (f.star ? '<div class="ol-wstar"><small>★ 휘슬 스타맨</small><img src="' + (f.gk && f.gk.n === f.star.n ? gkKit(f, f.star.n) : kitOf(f, f.star.n)) + '" alt=""><b>' + ko(f.star.n) + ' ' + Math.round(f.star.r) + '</b><span>' + esc(pk(ws[Math.max(4, Math.min(10, Math.round(f.star.r)))])) + '</span></div>' : '')
      + (rate.length ? '<div class="ol-wrate"><h5>휘슬 한 줄 평점</h5>' + rate.map(function (x) { var s = Math.max(4, Math.min(10, Math.round(x.r))); return '<div><em>' + Math.round(x.r) + '</em>' + ko(x.n) + ' — ' + esc(pk(ws[s])) + '</div>'; }).join('') + '</div>' : '') + '</div>'
      + '<div class="ol-wfoot"><span>' + esc(pk(['▶ ' + f.opp + ' 라커룸에 무슨 일이 · 2면', '▶ 본지 독자 투표: 오늘 최고는? · 3면', '▶ 감독 인터뷰 (한 줄) · 5면', '▶ 팬 사진 모음 · 7면'])) + '</span><span>' + esc(pk(['▶ 다음 경기 미리 보기 · 9면', '▶ 순위표 전체 · 10면', '▶ 휘슬 낚시 투표 · 11면'])) + '</span><i class="ol-bc"></i></div>'
      + foot(f, '글 · ' + R[0] + ' 기자') + '</div>';
  };
  // 선데이 라커룸: every story starts from something the game shows, and says what it is; the rest is a light invention.
  // Never: love life, family, health, crime, money troubles.
  P.locker = function (f) {
    var pk = picker(f, 3), d = f.d, sq = (d.squad || []).filter(function (p) { return p && p.name; }), R = REP.locker, heroN = f.hero;
    var MO = { Superb: ['최고', 96], 'Very Good': ['아주 좋음', 84], Good: ['좋음', 72], Okay: ['보통', 52], Poor: ['나쁨', 30], 'Very Poor': ['아주 나쁨', 16], Abysmal: ['최악', 8] };
    var heroP = heroN ? sq.filter(function (p) { return sur(p.name) === sur(heroN); })[0] : null, hm = heroP && MO[heroP.morale] ? MO[heroP.morale][0] : null;
    var hw = heroN ? ['득점 ' + (f.multiN || 1), hm ? '기분 ‘' + hm + '’' : null] : [];
    var lead = f.res === 'W' && heroN ? [{ h: '멀티골 다음 날 ' + sur(heroN) + ', <span>새 축구화</span> 샀다?', why: hw, made: '축구화 쇼핑' }, { h: sur(heroN) + ', 훈련장에 <span>노래 부르며</span> 출근?', why: hw, made: '노래' }, { h: sur(heroN) + ', 골 세리머니 <span>거울 앞 연습</span> 포착?', why: hw, made: '거울 연습' }, { h: sur(heroN) + ' 라커에 <span>사인 요청 쪽지</span> 수북?', why: hw, made: '쪽지' }, { h: '동료들 “' + sur(heroN) + ', 오늘 <span>밥값 낸다</span>더라”', why: hw, made: '밥값' }]
      : f.res === 'L' ? [{ h: '패배 다음 날 라커룸, <span>한숨 37번</span>', why: [f.opp + '전 패배'], made: '한숨 횟수' }, { h: '버스 안 2시간, <span>아무도 말이 없었다</span>?', why: [f.opp + '전 패배'], made: '버스 안 분위기' }, { h: '패배 후 훈련장, <span>음악 금지령</span>?', why: [f.opp + '전 패배'], made: '음악 금지령' }, { h: '감독실 <span>새벽 불빛</span>… 영상만 네 번?', why: [f.opp + '전 패배'], made: '영상 횟수' }]
      : [{ h: '무승부 다음 날, 선수단 <span>매점 회의</span>?', why: [f.opp + '전 무승부'], made: '매점 회의' }, { h: '승점 1의 밤, <span>단체 사진</span>은 반만 웃었다?', why: [f.opp + '전 무승부'], made: '사진 표정' }, { h: '무승부 후 라커룸, <span>가위바위보</span>로 선곡?', why: [f.opp + '전 무승부'], made: '가위바위보' }];
    var L = lead[+pk(lead.map(function (x, i) { return String(i); }))] || lead[0];
    // short ones: morale, contract, age, a new arrival, the bench
    var gs = [], mk = function (fact, txt) { gs.push({ f: fact, t: txt }); };
    var gd = String(d.gameDate || '').slice(0, 4);
    sq.slice().sort(function (a, b) { return Y.seedOf(a.name + f.date) - Y.seedOf(b.name + f.date); }).forEach(function (p) {
      if (gs.length >= 6) return; var n = sur(p.name);
      if (p.morale === 'Superb' && gs.length < 6 && !gs.some(function (x) { return x.k === 'mood'; })) { mk('기분 ‘최고’', n + ', 라커 앞에서 콧노래… 동료들 “무슨 좋은 일?”'); gs[gs.length - 1].k = 'mood'; return; }
      if ((p.morale === 'Poor' || p.morale === 'Very Poor') && !gs.some(function (x) { return x.k === 'low'; })) { mk('기분 ‘' + (MO[p.morale] || ['나쁨'])[0] + '’', n + ', 훈련 끝나고 혼자 공 차기 30분… 본지가 셌다'); gs[gs.length - 1].k = 'low'; return; }
      if (p.contract && String(p.contract).slice(0, 4) === gd && !gs.some(function (x) { return x.k === 'con'; })) { mk('계약 ' + String(p.contract).slice(0, 7) + ' 만료', n + ', 사무실 앞을 세 번 지나갔다… 재계약 신호?'); gs[gs.length - 1].k = 'con'; return; }
      if (p.joinedMid && !gs.some(function (x) { return x.k === 'new'; })) { mk('새로 합류', '새 식구 ' + n + ', 첫 회식 메뉴 고르다 20분 고민'); gs[gs.length - 1].k = 'new'; return; }
      if (p.age && p.age <= 19 && !gs.some(function (x) { return x.k === 'kid'; })) { mk(p.age + '세 · 막내', '막내 ' + n + ', 선배들 축구화 정리 담당 자원?'); gs[gs.length - 1].k = 'kid'; return; }
      if (p.age && p.age >= 33 && !gs.some(function (x) { return x.k === 'vet'; })) { mk(p.age + '세 · 최고참', '최고참 ' + n + ', 스트레칭만 40분… “이게 비결”'); gs[gs.length - 1].k = 'vet'; return; }
      if (!p.minutes && p.apps === 0 && !gs.some(function (x) { return x.k === 'bench'; })) { mk('이번 시즌 출전 0분', n + ', 벤치 방석 연구 중… “여기가 제일 편하다”'); gs[gs.length - 1].k = 'bench'; }
    });
    var ktz = gs[4] ? gs[4].t : fr(pk(['다음 호 예고: 훈련장 매점 인기 메뉴 단독 입수', '다음 호 예고: 제일 늦게 출근하는 선수는?', '다음 호 예고: {next}전 앞둔 라커룸 플레이리스트', '다음 호 예고: 라커룸 화이트보드 낙서 공개']), f);
    gs = gs.slice(0, 4);
    var mood = sq.filter(function (p) { return MO[p.morale] && (p.minutes || 0) > 0; }).sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); }).slice(0, 5);
    return '<div class="ol-locker"><header class="ol-kmast"><div class="ol-klogo"><small>SUNDAY</small>라커룸</div><div class="ol-kmtx"><b>선수들이 문 닫고 하는 이야기</b><span>주말판 · ' + dateKo(f.date) + '</span></div>' + '<div class="ol-ktease"><span>' + esc(ktz) + '</span></div>' + '</header>'
      + '<div class="ol-kmain"><div><div class="ol-ktags"><span class="ex">단독 포착</span><span class="made">상상 기사</span></div><h2>' + L.h.replace(/[^<>]+(?=<|$)/g, function (s) { return esc(s); }).replace(/&lt;(\/?)span&gt;/g, '<$1span>') + '</h2>'
      + '<p class="ol-kdek">' + scoreLine(f) + ' · ' + esc(pk(['측근 “원래 저런 사람 아니다”', '구단 “노코멘트”', '동료들 “우리도 궁금하다”', '훈련장 관계자 “처음 보는 모습”', '구단 홍보팀 “확인해 줄 수 없다”', '라커룸 청소 담당 “나는 아무것도 못 봤다”', '본지 “확인 중… 아마도”', '팬들 “그럴 줄 알았다”'])) + '</p>'
      + '<div class="ol-kby">' + ini(R[0], '#b0124f') + '<span><b>' + R[0] + '</b> ' + R[1] + ' · “벽에도 귀가 있다”</span></div>'
      + '<div class="ol-kbody"><p>' + esc(pk(['본지 라커룸 취재팀에 따르면 이 이야기는 아주 작은 단서에서 시작됐다.', '라커룸 문틈으로 들려온 이야기다(본지 상상).', '훈련장 주차장에서 시작된 소문이다(본지 상상).', '구단 매점 아주머니의 한마디에서 이 취재는 시작됐다(본지 상상).', '이 기사는 사실 반, 상상 반이다. 어느 쪽이 반인지는 독자의 몫이다.', '본지 기자는 이번 주에도 훈련장 담장 밖에 있었다.'])) + ' ' + esc(fr(pk(['W|이긴 날의 라커룸은 언제나 시끄럽다. 음악 선곡권을 두고 작은 다툼이 있었다는 후문이다(본지 상상).', 'W|샤워실에서 응원가가 세 번 연속 울려 퍼졌다고 한다(본지 상상).', 'W|누군가 화이트보드에 오늘 스코어를 크게 적어 두었다는 후문이다(본지 상상).', 'W+clean|수비진은 무실점 기념으로 서로 하이파이브를 50번 했다고 한다(본지 상상).', 'W+late|막판 골 장면을 라커룸 TV로 열 번 돌려 봤다는 후문이다(본지 상상).', 'W+multi|{hero}의 라커 앞에는 동료들이 붙인 포스트잇이 가득했다고 한다(본지 상상).', 'L|진 날의 라커룸은 조용했다. 누군가 조용히 음악을 껐다고 한다(본지 상상).', 'L|라커룸 간식 바구니가 하나도 줄지 않았다는 후문이다(본지 상상).', 'L|선수들은 평소보다 10분 일찍 짐을 쌌다고 한다(본지 상상).', 'L+big|감독은 화이트보드 앞에서 한참 동안 서 있었다고 한다(본지 상상).', 'D|비긴 날의 라커룸은 애매했다. 웃어야 할지 말아야 할지 모두 눈치만 봤다(본지 상상).', 'D|음악은 켜졌는데 볼륨은 절반이었다는 후문이다(본지 상상).', 'D+clean|0-0 다음 날, 공격진은 슈팅 연습을 한 시간 더 했다고 한다(본지 상상).']), f)) + '</p></div>'
      + '<div class="ol-why"><b>이 기사의 근거</b>' + L.why.filter(Boolean).map(function (w) { return '<span class="ok">✔ ' + esc(w) + '</span>'; }).join('') + '<span class="no">✎ ' + esc(L.made) + ' = 지어냄</span></div></div>'
      + '<div><figure class="ol-kpic">' + (heroN ? '<img src="' + kitOf(f, heroN) + '" alt="">' : '') + (hm ? '<span class="ol-kstamp">기분<br>' + esc(hm) + '</span>' : '') + '<figcaption>' + (heroN ? '▲ 오늘 라커룸의 주인공 ' + ko(heroN) : '▲ 오늘의 라커룸') + '</figcaption></figure>'
      + (mood.length ? '<div class="ol-mood"><h5>이번 주 라커룸 기분 지도</h5>' + mood.map(function (p) { var m = MO[p.morale]; return '<div><span>' + ko(p.name) + '</span><i class="' + (m[1] < 50 ? 'lo' : '') + '" style="--v:' + m[1] + '%"></i><b>' + esc(m[0]) + '</b></div>'; }).join('') + '<small>구단 기록의 ‘기분’ 그대로</small></div>' : '') + '</div></div>'
      + (gs.length ? '<div class="ol-kstrip"><h5>라커룸 속닥속닥 <small>전부 게임 기록에서 출발한 상상이에요</small></h5><div class="ol-kgs">' + gs.map(function (x, i) { return '<div><em>' + (i + 1) + '</em><div><b>' + esc(x.t) + '</b><span><i>근거</i>' + esc(x.f) + '</span></div></div>'; }).join('') + '</div></div>' : '')
      + '<div class="ol-foot"><span>게임 안 기록(기분 · 계약 · 나이 · 출전)으로 지어낸 가벼운 이야기예요. 연애 · 가족 · 건강 · 사건사고 · 돈 이야기는 쓰지 않아요.</span></div></div>';
  };
  P.offside = function (f) {
    var pk = picker(f, 4), heroN = f.hero, cl = shortClub(f.club), h = hl(f, 'offside');
    var views = 3 + (f.seed % 17), likes = (f.seed % 90 + 10) / 10;
    // claims the channel makes, checked against the record
    var C = [];
    if (heroN && f.multiN >= 2) C.push(['ok', '“' + sur(heroN) + ' 멀티골”', '기록 일치 · ' + f.multiN + '골']);
    else if (f.sc[0]) C.push(['ok', '“' + sur(f.sc[0].n) + ' 득점”', '기록 일치']);
    if (f.latest && f.pos) C.push(f.pos <= 4 ? ['hm', '“이대로면 챔스 간다”', '지금 ' + f.pos + '위 맞음. 다만 시즌은 길다'] : f.pos >= 16 ? ['hm', '“강등 확정 ㄷㄷ”', '지금 ' + f.pos + '위. 확정은 아님'] : ['no', '“우승 각”', '지금 ' + f.pos + '위' + (f.gap != null ? ' · 선두와 ' + Math.abs(f.gap) + '점 차' : '')]);
    if (f.st.sh != null) C.push(f.st.sh >= f.st.osh ? ['ok', '“슈팅 수 압도”', f.st.sh + ' 대 ' + f.st.osh] : ['no', '“완전 압도함”', '슈팅은 ' + f.st.sh + ' 대 ' + f.st.osh + '로 밀렸다']);
    else C.push(['no', '“역대급 경기력”', '기록상 ' + f.gf + '-' + f.ga]);
    C.push(f.res === 'W' ? ['hm', '“' + cl + ' 지금 난리남”', f.gf + '-' + f.ga + ' 승리는 맞음. 난리는 확인 불가'] : f.res === 'L' ? ['no', '“' + cl + ' 큰일 났다”', '한 경기 패배' + (f.latest && f.pos ? ' · 지금 ' + f.pos + '위' : '') + '. 큰일까지는 아님'] : ['hm', '“이게 맞냐”', f.gf + '-' + f.ga + ' 무승부 맞음. 맞냐는 각자 판단']);
    var UN = ['[분석] {hero} 폼, 진짜일까?', '{next}전 선발 예상 (90% 확신, 10% 감)', '[단독] {opp} 감독 표정 프레임 분석', '구독자 Q&A: 왜 맨날 제목이 이래요?', '{club} 이번 시즌 베스트 골 TOP5 (3개만 있음)', '렉카 형 직관 브이로그 (화질 주의)', '[긴급] {club} 다음 경기 이기는 법 3가지', '이 장면 보고 의자에서 떨어졌습니다'];
    var un = [fr(pk(UN), f), fr(pk(UN), f), fr(pk(UN), f)];
    var okN = C.filter(function (c) { return c[0] === 'ok'; }).length, hmN = C.filter(function (c) { return c[0] === 'hm'; }).length, acc = Math.round((okN + hmN * 0.5) / C.length * 100);
    var names = ['@' + cl + '없인못살아', '@렉카감별사', '@원정석토박이', '@전술충', '@치킨먹으며봄', '@3년째시즌권'];
    var cm = [fr(pk(['W|{hero} 폼 미쳤네 ㄹㅇ', 'W|오늘 경기 보고 소리 질렀다', 'W|이 맛에 응원한다', 'W+big|스코어 실화냐 ㅋㅋㅋ', 'W+late|막판에 심장 떨어지는 줄', 'W+clean|수비 오늘 벽이었다', 'L|이건 좀… 할 말이 없다', 'L|다음 경기는 이기자 제발', 'L|오늘은 그냥 잊자', 'L+big|채널 접고 싶어지는 스코어', 'D|이걸 비기네 ㅋㅋ', 'D|무승부도 소중하다', 'D|이길 수 있었는데 아깝다']), f), pk(['제목 또 오바하네 ㅋㅋ', '썸네일 보고 들어왔다가 팩트체크 보고 감', '렉카 형 오늘도 출근 ㅋㅋ', '제목이 경기보다 재밌음']), fr(pk(['{opp} 팬인데 오늘은 인정', '{opp} 원정 가 본 사람?', '{opp} 팬 여기 모여라', 'W|{opp} 팬들 조용하네 ㅋㅋ', 'L|{opp} 팬입니다 꿀잼 ㅎ']), f), pk(['감독님 이거 보고 계시죠?', '전술 분석 영상도 올려 주세요', '하이라이트는 언제 올라옴?', '다음 경기도 라이브 해 주세요', '구독 눌렀습니다'])];
    return '<div class="ol-offside"><header><div class="ol-ologo"><i>▶</i>OFFSIDE<b>TV</b></div><div class="ol-och"><b>오프사이드 TV</b><span>구독자 38.2만명 · “가장 빠른 축구 소식(정확도는 별도)”</span></div><span class="ol-osub">구독중</span></header>'
      + '<div class="ol-omain"><div><div class="ol-thumb">' + (heroN ? '<img src="' + kitOf(f, heroN) + '" alt="">' : '') + '<div class="tt">' + esc(cl) + '<br><span>' + esc(f.res === 'W' ? '지금 난리남' : f.res === 'L' ? '큰일 났다' : '이게 맞냐') + '</span></div><span class="cap">' + f.gf + '-' + f.ga + '<br>실화?</span><span class="dur">' + (6 + f.seed % 6) + ':' + ('0' + (f.seed % 60)).slice(-2) + '</span><div class="prog"><i></i></div></div>'
      + '<h2>[속보] ' + h + ' (' + scoreLine(f) + ' 반응 총정리)</h2><div class="ol-ometa"><span>조회수 ' + views + '.' + (f.seed % 10) + '만회 · 3시간 전</span><span class="b">👍 ' + likes.toFixed(1) + '천</span><span class="b">👎</span><span class="b">공유</span></div>' + '<div class="ol-ocm"><h5>댓글 ' + (100 + f.seed % 600) + '개 <small>인기순</small></h5><div class="g">' + cm.map(function (t, i) { return '<div class="c">' + ini(names[(f.seed + i) % names.length].charAt(1), ['#c8102e', '#475569', '#0f766e', '#7c3aed'][i]) + '<div><b>' + esc(names[(f.seed + i) % names.length]) + (i === 0 ? ' <u>고정</u>' : '') + '</b><p>' + esc(t) + '</p><small>👍 ' + ((f.seed * (i + 3)) % 2000 + 100) + '</small></div></div>'; }).join('') + '</div></div>' + '</div>'
      + '<div><aside class="ol-fact"><h5><span>야고비 팩트체크</span><small>영상 속 주장, 경기 기록이랑 맞나?</small></h5>' + C.map(function (c) { return '<div class="f fc-' + c[0] + '"><em>' + ({ ok: '팩트', hm: '반반', no: '과장' })[c[0]] + '</em><div><b>' + esc(c[1]) + '</b><span>' + esc(c[2]) + '</span></div></div>'; }).join('')
      + '<div class="ol-meter"><span>이 영상 정확도</span><div><i style="width:' + acc + '%"></i></div><b>' + acc + '%</b></div></aside>'
      + '<div class="ol-onext"><h5>다음 동영상</h5>' + un.map(function (t, i) { return '<div><i style="background:' + ['#facc15', '#dc2626', '#1f2937'][i] + '"><s>' + (4 + (f.seed + i * 3) % 9) + ':' + ('0' + ((f.seed * (i + 2)) % 60)).slice(-2) + '</s></i><span><b>' + esc(t) + '</b><small>오프사이드 TV · 조회수 ' + (2 + (f.seed + i * 5) % 30) + '만회</small></span></div>'; }).join('') + '</div></div></div>'
      + '<div class="ol-foot"><span>채널 · 영상 · 댓글은 모두 지어낸 거예요. 팩트체크만 야고비 경기 기록 그대로예요.</span></div></div>';
  };
  P.pitch = function (f) {
    var pk = picker(f, 5), s = f.st, cl = shortClub(f.club), R = REP.pitch;
    var txt = [];
    if (s.xg != null && s.oxg != null) { var dx = f.gf - s.xg; txt.push(cl + '의 기대 득점은 ' + num(s.xg, 2) + ', 실제 골은 ' + f.gf + '. ' + (Math.abs(dx) < 0.4 ? '기대한 만큼 넣었다.' : dx > 0 ? '기대보다 ' + num(dx, 1) + '골 더 넣었다. 결정력이 빛났다.' : '기대보다 ' + num(-dx, 1) + '골 덜 넣었다. 마무리가 숙제다.')); txt.push('상대는 ' + num(s.oxg, 2) + '로 ' + f.ga + '골. ' + (f.ga - s.oxg > 0.6 ? '허용한 골이 기대보다 많았다.' : '수비는 기대만큼 막았다.')); }
    if (s.sh != null) txt.push('슈팅은 ' + s.sh + ' 대 ' + s.osh + (s.sot != null ? ', 유효 슈팅은 ' + s.sot + ' 대 ' + s.osot : '') + '.');
    if (s.pos != null) txt.push('점유율 ' + s.pos + '%' + (s.pass != null ? ', 패스 성공률 ' + s.pass + '%' : '') + '.');
    if (!txt.length) txt.push('이 경기는 세부 기록이 없어 결과와 평점으로만 읽었다.');
    var men = f.men.filter(function (m) { return m && m.name; });
    var xgTop = men.filter(function (m) { return m.xg != null; }).sort(function (a, b) { return (b.xg || 0) - (a.xg || 0); })[0];
    var xgL = men.filter(function (m) { return m.xg > 0.04; }).sort(function (a, b) { return b.xg - a.xg; }).slice(0, 6), xgMax = Math.max.apply(null, xgL.map(function (m) { return m.xg; }).concat([0.5]));
    var tiles = [];
    if (xgTop) tiles.push([sur(xgTop.name) + ' xG → 골', num(xgTop.xg, 2) + ' → ' + (xgTop.goals || 0), (xgTop.goals || 0) - xgTop.xg >= 0 ? '+' + num((xgTop.goals || 0) - xgTop.xg, 2) : num((xgTop.goals || 0) - xgTop.xg, 2)]);
    if (s.oxg != null) tiles.push(['xG 대비 실점', (f.ga - s.oxg >= 0 ? '+' : '') + num(f.ga - s.oxg, 2), f.ga - s.oxg > 0.5 ? '불운' : '안정']);
    if (s.cc != null) tiles.push(['만든 기회', s.cc + ' 대 ' + s.occ, s.cc > s.occ ? '우세' : '열세']);
    if (f.latest && f.pos) tiles.push(['지금 순위', f.pos + '위', '승점 ' + f.pts]);
    var top = f.rows.slice(0, 3);
    return '<div class="ol-pitch"><header><b>인사이드 피치</b><span>숫자로 보는 축구 · ' + esc(Y.md(f.date)) + '</span><nav><span class="on">경기 분석</span><span>선수</span><span>전술</span><span>순위</span></nav></header>'
      + '<div class="ol-pg"><article><div class="k">경기 분석 · ' + scoreLine(f) + '</div><h2>' + hl(f, 'pitch') + '</h2><p class="st">' + esc(pk(['결과 뒤에 숨은 숫자를 하나씩 꺼내 본다.', '스코어만으로는 보이지 않는 90분을 숫자로 다시 그린다.', '기대 득점, 슈팅, 점유율. 숫자는 무엇을 말하나.', '이긴 이유와 진 이유는 대개 숫자 어딘가에 있다.', 'xgthief|기대 득점은 상대가 앞섰다. 그런데 이겼다. 왜일까.', 'xgrob|기대 득점은 우리가 앞섰다. 그런데 결과는 달랐다.'])) + '</p>'
      + '<div class="ol-pby">' + ini(R[0], '#2a261f') + '<b>' + R[0] + '</b><span>' + R[1] + ' · 읽는 데 3분</span></div>'
      + (s.xg != null && s.oxg != null ? '<div class="ol-xgbar"><div class="a" style="flex:' + Math.max(0.15, s.xg) + '"><b>' + num(s.xg, 2) + '</b><span>' + esc(cl) + '</span></div><div class="o" style="flex:' + Math.max(0.15, s.oxg) + '"><b>' + num(s.oxg, 2) + '</b><span>' + esc(f.opp) + '</span></div></div><p class="cap">기대 득점 몫 · 막대 길이 = 기대 득점</p>' : '')
      + '<p class="tx">' + esc(txt.join(' ')) + '</p>'
      + (xgL.length ? '<div class="ol-pxg"><h5>선수별 기대 득점과 실제 골 <small>막대 = xG · 점 = 골</small></h5>' + xgL.map(function (m) { return '<div><span>' + ko(m.name) + '</span><i><u style="width:' + Math.round(m.xg / xgMax * 100) + '%"></u>' + new Array((m.goals || 0) + 1).join('<s></s>') + '</i><b>' + num(m.xg, 2) + '</b><em>' + (m.goals || 0) + '골</em></div>'; }).join('') + '</div>' : '')
      + '</article>'
      + '<aside>' + (s.sh != null ? '<div class="ol-pbx"><h5>' + esc(cl) + ' · ' + esc(f.opp) + '</h5>' + mirror([['기대 득점', s.xg, s.oxg, s.xg != null ? num(s.xg, 2) : '', s.oxg != null ? num(s.oxg, 2) : ''], ['슈팅', s.sh, s.osh], ['유효 슈팅', s.sot, s.osot], ['만든 기회', s.cc, s.occ], ['점유율', s.pos, s.opos, s.pos + '%', s.opos + '%'], ['패스 성공', s.pass, s.opass, s.pass + '%', s.opass + '%'], ['코너킥', s.cor, s.ocor]]) + '</div>' : '')
      + (tiles.length ? '<div class="nums">' + tiles.map(function (t) { return '<div><small>' + esc(t[0]) + '</small><b>' + esc(t[1]) + '</b><em>' + esc(t[2]) + '</em></div>'; }).join('') + '</div>' : '')
      + (top.length ? '<div class="top3"><h5>평점 상위 3</h5>' + top.map(function (x) { return '<div><img src="' + kit('', '', '#3a342b', '#d9cdb0') + '" alt=""><span>' + ko(x.n) + '<small>' + esc(x.pos || '') + (x.g ? ' · ' + x.g + '골' : '') + (x.a ? ' · 도움 ' + x.a : '') + '</small></span><em>' + num(x.r, 1) + '</em></div>'; }).join('') + '</div>' : '') + '</aside></div>'
      + foot(f, '글 · ' + R[0] + ' ' + R[1] + ' · 야고비 경기 통계 기반') + '</div>';
  };
  P.chron = function (f) {
    var pk = picker(f, 6), cl = shortClub(f.club), R = REP.chron, heroN = f.hero || (f.star && f.star.n);
    var body = [fr(pk(['W|{opp}? 솔직히 잘 기억나지 않는다. 우리 {club:은/는} 오늘도 {gf}골을 넣었고, 마음만 먹었으면 더 넣을 수 있었다.', 'W|이게 바로 {club}다. 의심했던 사람들은 오늘 경기를 다시 보길 바란다.', 'W|{sc}. 숫자가 모든 걸 말해 준다. 본지는 덧붙일 말이 별로 없다.', 'W+big|{opp:은/는} 오늘 경기장에 왜 왔을까. 본지는 진심으로 궁금하다.', 'W+late|끝까지 포기하지 않는 팀, 그게 {club}다. {min}분, 그 순간 경기장이 터졌다.', 'W+comeback|먼저 맞았다. 그래서 어쨌다는 건가. 우리는 뒤집는 팀이다.', 'W+clean|{gk:이/가} 지키는 골문은 오늘도 잠겨 있었다.', 'W+derby|더비는 원래 이렇게 이기는 거다. 오늘 밤 이 도시는 우리 색깔이다.', 'L|오늘 결과는 받아들이기 어렵다. 하지만 우리는 안다. 이건 {club}의 진짜 모습이 아니다.', 'L|한 경기 졌다고 세상이 끝나지 않는다. 본지는 흔들리지 않는다.', 'L|결과는 졌다. 하지만 노래는 우리가 이겼다.', 'L+xgrob|기회는 우리가 더 많았다. 축구가 늘 공정한 건 아니다.', 'L+big|오늘은 그냥 없던 일로 하자. 본지는 이 경기를 기록에서 지우기로 했다(못 지운다).', 'D|승점 1. 원정이었다면 값진 결과고, 홈이었다면… 그래도 진 건 아니다.', 'D|{club:은/는} 오늘도 지지 않았다. 그게 중요하다.', 'D+xgrob|더 많이 찼다. 더 많이 원했다. 공이 안 들어갔을 뿐이다.', 'D+clean|무실점 무승부. 수비는 칭찬받아야 한다. 공격은… 다음 주에 이야기하자.']), f), fr(pk(['W|{hero:은/는} 월드클래스다. 이 팀을 의심했던 사람들의 사과를 본지는 정중히 기다린다.', 'W|다음 상대 {next}에게 전한다. 오늘 경기를 꼭 보길 바란다.', 'W|라이벌 팬들은 오늘 밤 조용히 잠들 것이다.', 'W|본지는 이번 주 내내 오늘 경기 이야기만 할 예정이다.', 'W+top4|이 순위, 익숙해지자. 우리 자리다.', 'W+wrun|{wrun}연승. 본지 편집장은 이 숫자를 사무실 벽에 붙였다.', 'L|심판의 휘슬, 미끄러운 잔디, 그리고 {opp}의 운. 다음 경기에서 모두 갚아 주면 된다.', 'L|다음 상대 {next}, 오늘 화풀이는 너희가 받게 될 것이다.', 'L|진짜 팬은 진 날 알 수 있다. 우리는 다음 경기에도 같은 자리에 있다.', 'L+lrun|힘든 시기다. 그래서 본지는 더 크게 응원한다.', 'D|다음 경기에서 승점 2를 더 챙기면 된다. 계산은 간단하다.', 'D|{opp:은/는} 오늘 무승부를 승리처럼 기뻐했다. 그게 우리의 위상이다.', 'D+away|원정에서 지지 않았다. 다음 홈경기에서 마무리하자.']), f)];
    var grv = fr(pk(f.ga > 0 ? ['{ga}실점 장면, 우리 수비수 발이 살짝 미끄러졌다. 명백한 잔디 탓이다.', '실점 장면 직전 파울이 있었다(고 편집장은 믿는다).', '상대 골은 운이었다. 다시 차 보라고 하면 못 넣는다.', '실점 직전 관중석에서 누가 휘슬을 불었다. 본지는 그렇게 믿는다.', '그 골은 오프사이드였다. 각도상 그렇게 보였다(본지 편집장 자리 기준).', 'L|오늘 주심과는 다음에 따로 이야기하고 싶다.', 'L+big|억울함이 너무 많아 이 칸이 모자라다.'] : ['오늘은 억울한 게 없다. 이런 날도 있어야지.', '무실점. 억울함 코너는 오늘 쉽니다.', '억울한 것? 상대가 너무 빨리 포기한 것 정도.', '이번 주 억울함: 없음. 편집장이 어색해한다.']), f);
    var tb = (f.d.table || []).slice(), me = tb.filter(function (r) { return r.mine; })[0], rows = [];
    if (f.latest && me) { var i0 = Math.max(0, Math.min(tb.length - 5, tb.indexOf(me) - 2)); rows = tb.slice(i0, i0 + 5); }
    var vote = f.latest && f.pos ? (f.pos <= 4 ? [['우승', 58], ['챔스권', 33], ['그 외', 9]] : f.pos <= 10 ? [['챔스권', 41], ['유럽 대회', 38], ['그 외', 21]] : [['중위권', 44], ['잔류', 41], ['그 외', 15]]) : [['이번 시즌 기대', 72], ['그냥 응원', 28]];
    var oc = clubCol(f.d); if (lightOf(oc)) oc = '#1c1a17';
    return '<div class="ol-chron" style="--olc:' + oc + '"><header class="ol-hmast">' + crest(f) + '<div><small>' + esc(f.club) + ' 공식 신문 아님 · 그래도 우리 편</small><h1>' + esc(cl) + ' 크로니클</h1></div><div class="iss"><b>' + esc(Y.md(f.date)) + '</b><span>' + (f.home ? '홈 경기' : '원정 경기') + '</span></div></header>'
      + '<div class="ol-hband"><span>' + scoreLine(f) + '</span>' + (f.latest && f.pos ? '<span>리그 ' + f.pos + '위</span>' : '') + (f.latest && f.winRun >= 2 ? '<span>' + f.winRun + '연승</span>' : f.latest && f.unb >= 3 ? '<span>' + f.unb + '경기 무패</span>' : '') + (f.next ? '<span>다음: ' + esc(f.next.opp) + ' ' + esc(Y.md(f.next.date)) + '</span>' : '') + '</div>'
      + '<div class="ol-hmain"><div><span class="kick">' + esc(f.res === 'W' ? '완벽한 밤' : f.res === 'L' ? '억울한 밤' : '아쉬운 밤') + '</span><h2>' + hl(f, 'chron').replace(/“(.*)”/, '<br><span>“$1”</span>') + '</h2>'
      + '<div class="ol-hby">' + ini(R[0], clubCol(f.d)) + '<span><b>' + R[0] + '</b> · ' + R[1] + '</span></div><div class="ol-hbody"><p>' + esc(body[0]) + '</p><p>' + esc(body[1]) + '</p></div>'
      + (rows.length ? '<div class="ol-htab"><h5>이번 주 우리 순위 <small>위 팀은 언젠가 내려온다</small></h5><table>' + rows.map(function (r) { return '<tr' + (r.mine ? ' class="us"' : '') + '><td>' + r.pos + '</td><td>' + esc(r.team) + '</td><td>' + r.points + '</td></tr>'; }).join('') + '</table></div>' : '') + '</div>'
      + '<div>' + (heroN ? '<div class="ol-hhero"><img src="' + kitOf(f, heroN) + '" alt=""><div><small>이번 주 우리 영웅</small><b>' + ko(heroN) + '</b><em>' + [f.multiN && f.multi === heroN ? f.multiN + '골' : '', f.star && f.star.n === heroN ? '평점 ' + num(f.star.r, 1) : '', f.sg(heroN) ? '시즌 ' + f.sg(heroN) + '골' : ''].filter(Boolean).join(' · ') + '</em></div></div>' : '')
      + '<div class="ol-hgr"><b>오늘의 억울함</b>' + esc(grv) + '</div>'
      + '<div class="ol-hvote"><h5>독자 투표 · 이번 시즌 우리 몇 위?</h5>' + vote.map(function (v) { return '<div><span>' + esc(v[0]) + '</span><i style="width:' + v[1] + '%"></i><b>' + v[1] + '%</b></div>'; }).join('') + '<small>참여 ' + num(800 + f.seed % 1500) + '명 · 전원 ' + esc(cl) + ' 팬</small></div>'
      + (f.next ? '<div class="ol-hwhy"><h5>' + esc(f.next.opp) + '전, 우리가 이기는 이유</h5>' + [heroN ? sur(heroN) + ', 멈출 생각이 없다' : '우리 공격, 멈출 생각이 없다', f.gk ? sur(f.gk.n) + jo(sur(f.gk.n), '이', '가') + ' 골문에 있다' : '우리 골문은 든든하다', f.next.home ? '홈이다. 목소리는 우리가 더 크다' : '원정석 목소리는 우리가 더 크다'].map(function (t, i) { return '<p><em>' + (i + 1) + '</em>' + esc(t) + '</p>'; }).join('') + '</div>' : '') + '</div></div>'
      + foot(f, '글 · ' + R[0] + ' ' + R[1]) + '</div>';
  };
  P.terrace = function (f) {
    var pk = picker(f, 7), cl = shortClub(f.club), d = f.d, sq = d.squad || [];
    var kids = sq.filter(function (p) { return p.age && p.age <= 21; }).sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); }).slice(0, 3);
    var y = d.youth && d.youth.players || [];
    var yk = y.filter(function (p) { return !p.firstTeam && (p.goals || p.assists); }).sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); }).slice(0, Math.max(0, 3 - kids.length));
    var crowd = d.crowd || {}, att = f.att;
    var HD = ['W|“오늘 같은 날을 위해 시즌권을 샀어요.”', 'W|“아이가 처음 왔는데 이겼어요. 이제 평생 이 팀이에요.”', 'W|“{hero} 유니폼 하나 더 사야겠어요.”', 'W|“목이 쉬었어요. 내일 출근 어쩌죠.”', 'W|“오늘 산 핫도그가 시즌 최고였어요. 이겨서 그런가.”', 'W+late|“{min}분에 옆 사람이랑 처음 안아 봤어요. 모르는 분이에요.”', 'W+big|“{gf}골이요? 세다가 놓쳤어요.”', 'W+away|“원정 버스 네 시간, 하나도 안 아까워요.”', 'L|“진 날도 끝까지 남는 게 우리예요.”', 'L|“다음 홈경기, 또 같은 자리에 있을 거예요.”', 'L|“오늘은 집에 가서 조용히 잘래요.”', 'L|“그래도 노래는 끝까지 불렀어요.”', 'L|“핫도그는 맛있었어요. 그거 하나 건졌어요.”', 'L+big|“스코어판은 안 봤어요. 노래만 들었어요.”', 'L+away|“원정 버스 네 시간이 오늘따라 길어요.”', 'D|“비겼지만 노래는 우리가 이겼어요.”', 'D|“한 골만 더 들어갔으면…”', 'D|“다음 주엔 이길 거예요. 느낌이 와요.”', 'D|“승점 1이요? 그래도 웃으면서 가요.”', 'D+clean|“골은 없었지만 응원은 꽉 찼어요.”'];
    var heard = [pk(HD), pk(HD), pk(HD)].map(function (t) { return fr(t, f); });
    return '<div class="ol-terrace"><header class="ol-tmast"><h1>더 테라스</h1><div><b>' + esc(cl) + ' 팬이 만드는 팬진</b><span>' + esc(Y.md(f.date)) + ' · 경기장 앞 매점에서 무료 · 복사는 자유</span></div>' + crest(f) + '</header>'
      + '<div class="ol-tmain"><div><h2>' + hl(f, 'terrace') + '</h2><p class="dek">' + scoreLine(f) + (att ? ' · 관중 ' + num(att) + '명' : '') + '</p>'
      + '<div class="ol-tbody"><p>' + esc(f.home ? '킥오프 두 시간 전부터 경기장 앞 골목이 붐볐다. ' : '원정석은 일찍부터 노래로 가득 찼다. ') + esc(f.sc.length ? sur(f.sc[0].n) + '의 골이 들어가자 ' + (f.home ? '스탠드' : '원정석') + '가 들썩였다.' : '골은 없었지만 노래는 끊기지 않았다.') + (att && crowd.average && att > crowd.average ? ' 이번 시즌 평균(' + num(crowd.average) + '명)보다 많은 관중이 왔다.' : '') + '</p><p>' + esc(f.next ? '다음은 ' + f.next.opp + (f.next.home ? ' 홈경기. 같은 자리에서 보자.' : ' 원정. 원정 버스 자리는 금방 찬다.') : '다음 경기에서 또 보자.') + '</p></div>'
      + (kids.length || yk.length ? '<div class="ol-tkids"><h5>우리 아이들 소식 <small>21세 이하 · 유스</small></h5>' + kids.map(function (p) { return '<div><img src="' + kitOf(f, p.name) + '" alt=""><span><b>' + ko(p.name) + ' (' + p.age + ')</b>' + (p.apps ? p.apps + '경기 ' + (p.goals ? p.goals + '골' : '') : '아직 1군 출전 없음') + '</span><em>' + (p.apps >= 5 ? '주전 경쟁' : p.apps ? '기회 받는 중' : '기다리는 중') + '</em></div>'; }).join('') + yk.map(function (p) { return '<div><span class="u">유스</span><span><b>' + ko(p.name) + '</b>유스팀 ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움</span><em>콜업?</em></div>'; }).join('') + '</div>' : '') + '</div>'
      + '<div><div class="ol-tnote"><h5>테라스에서 들은 말</h5>' + heard.map(function (t, i) { return '<p>' + esc(t) + '<small>' + ['북쪽 스탠드', '원정 게시판', '매점 줄에서'][i] + '</small></p>'; }).join('') + '</div>'
      + (f.next ? '<div class="ol-tticket"><small>' + (f.next.home ? '다음 홈경기' : '원정 안내') + '</small><b>' + esc(f.next.opp) + ' (' + (f.next.home ? '홈' : '원정') + ')</b><span>' + esc(Y.md(f.next.date)) + ' · ' + esc(f.next.comp || '') + '</span></div>' : '')
      + '<div class="ol-trec"><h5>이번 주 기록장</h5>' + [f.att ? '관중 ' + num(f.att) + '명' : null, f.star ? sur(f.star.n) + ' 평점 ' + num(f.star.r, 1) : null, f.latest && f.pos ? '리그 ' + f.pos + '위 · 승점 ' + f.pts : null, f.clean ? '무실점' : null].filter(Boolean).slice(0, 3).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div></div></div>'
      + '<div class="ol-foot"><span>만든 사람: 테라스 자원봉사 편집부 · 팬 목소리는 지어낸 거예요</span></div></div>';
  };

  // the one-line front page of a paper (row of cards · rack · 지난 호)
  function front(f, k) { try { return hl(f, k === 'locker' ? 'whistle' : k).replace(/<[^>]+>/g, ''); } catch (e) { return ''; } }
  function frontLocker(f) { var h = f.hero ? sur(f.hero) : shortClub(f.club); return f.res === 'W' ? h + ', 새 축구화 샀다?' : f.res === 'L' ? '패배 다음 날 라커룸, 한숨 37번' : '무승부 다음 날 매점 회의?'; }
  function headline(f, k) { return k === 'locker' ? frontLocker(f) : front(f, k); }

  // ── the screen ──
  var CACHE = {}; // match id + paper → page html (pages are put together once per match)
  function page(f, k) { var id = f.date + '|' + f.opp + '|' + f.gf + '-' + f.ga + '|' + k + '|' + (f.latest ? 1 : 0) + '|' + (leadFor(f, k) || ''); if (CACHE[id]) return CACHE[id]; var h = ''; try { h = P[k](f); } catch (e) { try { Y.diag('outlets ' + k, e); } catch (e2) { } try { console.error('outlets ' + k + ': ' + (e && e.stack || e)); } catch (e3) { } h = '<p class="ol-note">이 지면을 만들지 못했어요.</p>'; } CACHE[id] = h; return h; }
  function sheet(f, k, d) { var o = BY[k]; return '<div class="ol-sheet ol-s-' + k + '"><div class="ol-folio"><span>' + dateKo(f.date) + '</span><span>' + esc(outName(o, d)) + '</span><span>' + (k === 'offside' ? '▶ 영상' : '1면') + '</span></div>' + page(f, k) + '</div>'; }
  var ST = { idx: 0, pull: null };
  function render(d, v) {
    css(); try { Y.loadMod('olfont'); Y.loadMod('olserif'); } catch (e) { }
    var pf = prefs(), list = (d.recent || []).filter(function (g) { return g && g.gf != null; }).slice(0, 8);
    if (!list.length) { v.innerHTML = '<div class="card ol-empty"><h3>🗞 가판대</h3><p class="empty">경기가 끝나면 신문 7곳이 1면을 내요. 첫 경기 뒤에 다시 와 주세요.</p></div>'; return; }
    if (ST.idx >= list.length) ST.idx = 0;
    var f = facts(d, ST.idx); if (!f) return;
    var subs = OUT.filter(function (o) { return pf.sub[o.k]; }); if (!subs.length) subs = [BY.daily];
    if (!pf.sub[pf.cur]) pf.cur = subs[0].k;
    var head = '<div class="ol-vhead"><b>🗞 가판대</b><small>경기가 끝나면 매체 ' + subs.length + '곳이 1면을 내요 · 신문만 보는 화면</small><span class="ol-dates">' + list.map(function (g, i) { return '<button type="button" data-oldate="' + i + '" class="' + (i === ST.idx ? 'on' : '') + '" title="' + esc(g.opp) + ' ' + g.gf + '-' + g.ga + '">' + esc(Y.md(g.date)) + ' <i class="r' + esc(g.res || '') + '">' + esc(g.res === 'W' ? '승' : g.res === 'L' ? '패' : '무') + '</i></button>'; }).join('') + '</span>'
      + '<span class="ol-mode"><button type="button" data-olmode="one" class="' + (pf.mode === 'one' ? 'on' : '') + '">한 곳씩</button><button type="button" data-olmode="rack" class="' + (pf.mode === 'rack' ? 'on' : '') + '">진열대</button></span></div>';
    var row = '<div class="ol-row">' + OUT.map(function (o) { var on = pf.sub[o.k]; return '<div class="ol-card ol-c-' + o.k + (o.k === pf.cur && pf.mode === 'one' ? ' cur' : '') + (on ? '' : ' off') + '" data-olpick="' + o.k + '" role="button" tabindex="0"><div class="nm"><i>' + o.ico + '</i>' + esc(outName(o, d)) + (pf.star === o.k ? '<u title="대표 신문">★</u>' : '') + '</div><div class="hl">' + esc(headline(f, o.k)) + '</div><div class="ft"><span>' + esc(o.tone) + (o.sp ? ' · ' + '🌶'.repeat(o.sp) : '') + '</span><button type="button" data-olsub="' + o.k + '" title="' + (on ? '구독 끄기' : '구독하기') + '">' + (on ? '✓' : '+') + '</button><button type="button" data-olstar="' + o.k + '" title="대표 매체로">★</button></div></div>'; }).join('') + '</div>';
    var body;
    if (pf.mode === 'rack') {
      body = '<div class="ol-rackwrap"><div class="awn"></div><div class="sign"><b>야고비 가판대</b><small>' + dateKo(f.date) + ' · ' + scoreLine(f) + ' · 신문을 눌러 뽑아 보세요</small></div><div class="ol-rack">' + subs.map(function (o) { return '<button type="button" class="ol-np ol-n-' + o.k + '" data-olpull="' + o.k + '"><div class="mh">' + esc(outName(o, d)) + '</div><div class="hd">' + esc(headline(f, o.k)) + '</div>' + (o.k === 'daily' || o.k === 'pitch' || o.k === 'terrace' ? '' : (f.hero ? '<img src="' + kitOf(f, f.hero) + '" alt="">' : '')) + '</button>'; }).join('') + '</div></div>';
    } else body = sheet(f, pf.cur, d);
    v.innerHTML = '<div class="ol-view">' + head + row + body + '</div>';
  }
  function rerender() { var d = Y.data && Y.data(), v = document.getElementById('view-stand'); if (d && v) render(d, v); }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest || !t.closest('#view-stand')) return;
    var b, pf = prefs();
    if ((b = t.closest('[data-olsub]'))) { e.stopPropagation(); var k = b.getAttribute('data-olsub'); pf.sub[k] = !pf.sub[k]; if (!OUT.some(function (o) { return pf.sub[o.k]; })) pf.sub[k] = true; savePrefs(pf); rerender(); return; }
    if ((b = t.closest('[data-olstar]'))) { e.stopPropagation(); pf.star = b.getAttribute('data-olstar'); pf.sub[pf.star] = true; savePrefs(pf); rerender(); return; }
    if ((b = t.closest('[data-olmode]'))) { pf.mode = b.getAttribute('data-olmode'); savePrefs(pf); rerender(); return; }
    if ((b = t.closest('[data-oldate]'))) { ST.idx = +b.getAttribute('data-oldate') || 0; rerender(); return; }
    if ((b = t.closest('[data-olpick]'))) { var k2 = b.getAttribute('data-olpick'); pf.cur = k2; pf.sub[k2] = true; pf.mode = 'one'; savePrefs(pf); rerender(); return; }
    if ((b = t.closest('[data-olpull]'))) { // pulled from the rack: lifts and tilts (transform only), then opens
      var k3 = b.getAttribute('data-olpull'); if (ST.pull) return; b.classList.add('pull'); ST.pull = setTimeout(function () { ST.pull = null; var p2 = prefs(); p2.cur = k3; p2.mode = 'one'; savePrefs(p2); rerender(); try { window.scrollTo(0, 0); } catch (er) { } }, 420); return; }
  });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var v = document.getElementById('view-stand'); if (!v || !v.classList.contains('on')) return; var pf = prefs(); if (pf.mode === 'one') { pf.mode = 'rack'; savePrefs(pf); rerender(); } });

  // ── styles (only while 가판대 has been opened; no new fonts, no images) ──
  function css() {
    if (document.getElementById('ol-css')) return;
    var s = document.createElement('style'); s.id = 'ol-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  var SER = "'Batang','Noto Serif KR',serif", SAN = "Pretendard,'Malgun Gothic',sans-serif";
  var HED = "'Yagobi Paper Serif','Batang','Noto Serif KR',serif", TAB = "'Anton','Black Han Sans'," + "Pretendard,'Malgun Gothic',sans-serif";
  var CSS = [
    '.ol-view{max-width:1320px;margin:0 auto}',
    '.ol-vhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 14px;border-radius:12px;background:var(--card,#1b1f27);margin-bottom:10px}.ol-vhead>b{font-size:17px}.ol-vhead>small{color:var(--muted,#9aa0a6);font-size:12px}',
    '.ol-dates{display:flex;gap:4px;flex-wrap:wrap;margin-left:auto}.ol-dates button,.ol-mode button{font:800 12px ' + SAN + ';padding:4px 8px;border-radius:7px;border:1px solid var(--line,#333a45);background:transparent;color:inherit;cursor:pointer}.ol-dates button.on,.ol-mode button.on{background:#ebe2cd;color:#1c1a17;border-color:#ebe2cd}.ol-dates i{font-style:normal;font-size:10.5px;opacity:.75}.ol-dates i.rW{color:#22c55e}.ol-dates i.rL{color:#ef4444}.ol-dates button.on i.rW{color:#15803d}.ol-dates button.on i.rL{color:#b91c1c}.ol-mode{display:flex;gap:4px}',
    '.ol-row{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;margin-bottom:12px}',
    '.ol-card{container-type:inline-size;position:relative;border-radius:9px;padding:7px 9px 6px;background:#ebe2cd;color:#1c1a17;cursor:pointer;border:2px solid transparent;display:flex;flex-direction:column;gap:3px;min-height:92px;transition:transform .12s}.ol-card:hover{transform:translateY(-2px)}.ol-card.cur{border-color:#f0b429;box-shadow:0 0 0 2px rgba(240,180,41,.35)}.ol-card.off{opacity:.45}',
    '.ol-card .nm{font:900 12.5px ' + SAN + ';display:flex;gap:4px;align-items:center;white-space:nowrap;overflow:hidden}.ol-card .nm i{font-style:normal}.ol-card .nm u{text-decoration:none;margin-left:auto;font-size:10px;background:#1c1a17;color:#f0b429;padding:0 5px;border-radius:3px}',
    '.ol-card .hl{font:800 12.5px/1.3 ' + SAN + ';display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.ol-card .ft{margin-top:auto;display:flex;gap:4px;align-items:center;font:700 10.5px ' + SAN + ';color:#6b6151}.ol-card .ft span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-card .ft button{border:1px solid #b9ab8c;background:transparent;border-radius:4px;font:900 11px ' + SAN + ';width:20px;height:18px;padding:0;cursor:pointer;color:#1c1a17}',
    '.ol-c-daily .nm{font-family:' + SER + '}.ol-c-whistle{background:#c8241c;color:#fff}.ol-c-whistle .ft,.ol-c-whistle .ft button{color:#ffe1dc;border-color:#ff9a8f}.ol-c-locker{background:#2a1520;color:#fff}.ol-c-locker .nm{color:#ff7fb1}.ol-c-locker .ft,.ol-c-locker .ft button{color:#d9b8c6;border-color:#6b3a52}.ol-c-offside{background:#121417;color:#fff}.ol-c-offside .nm{color:#ffd400}.ol-c-offside .ft,.ol-c-offside .ft button{color:#9aa0a6;border-color:#3a3f47}.ol-c-chron .nm{color:#c8102e}.ol-c-terrace{background:#f2efe8}',
    // newsprint sheet
    '.ol-sheet{position:relative;margin:6px auto 0;padding:24px 32px 26px;color:#24211c;background-color:#ebe2cd;background-image:linear-gradient(180deg,transparent 49.2%,rgba(70,50,20,.10) 49.7%,rgba(255,255,255,.35) 50.1%,transparent 50.8%),linear-gradient(90deg,rgba(90,70,40,.10),transparent 4%,transparent 96%,rgba(90,70,40,.12)),radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.35),transparent 60%);box-shadow:0 2px 0 #d9ccb0,0 3px 0 #cbbd9e,0 4px 0 #d9ccb0,0 22px 50px rgba(0,0,0,.5);clip-path:polygon(0 .3%,12% 0,31% .25%,55% 0,78% .2%,100% 0,99.85% 25%,100% 52%,99.8% 78%,100% 100%,70% 99.75%,44% 100%,20% 99.8%,0 100%,.15% 70%,0 40%);font-family:' + SAN + '}',
    '.ol-sheet::after{content:"";position:absolute;right:0;bottom:0;width:40px;height:40px;background:linear-gradient(135deg,transparent 50%,#d3c5a6 50%,#f1e9d6 70%,#c9b994)}',
    '.ol-sheet h1,.ol-sheet h2,.ol-sheet h5{display:block;color:inherit;margin:0;padding:0;border:0;background:none;text-transform:none}.ol-sheet h1::before,.ol-sheet h2::before,.ol-sheet h5::before{display:none}.ol-sheet h2,.ol-sheet h1,.ol-sheet b,.ol-sheet p{text-shadow:0 0 .6px rgba(30,25,15,.4)}.ol-sheet p{margin:0}.ol-sheet img{display:inline-block}',
    '.ol-folio{display:flex;justify-content:space-between;font:700 10.5px ' + SER + ';color:#5a5144;letter-spacing:.08em;border-bottom:1px solid #8f8571;padding-bottom:3px;margin-bottom:8px}',
    '.ol-foot{display:flex;flex-wrap:wrap;gap:4px 14px;justify-content:space-between;margin-top:14px;padding-top:6px;border-top:1px solid #b9ab8c;font:600 11px ' + SAN + ';color:#7a705f}',
    '.ol-ini{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;color:#fff;font:900 13px ' + SER + ';flex:none}',
    '.ol-mir{display:grid;grid-template-columns:44px 1fr 74px 1fr 44px;align-items:center;gap:6px;margin:4px 0;font:800 12.5px ' + SAN + '}.ol-mir span{text-align:center;color:#5a5144;font-size:11.5px}.ol-mir i{height:8px;display:block}.ol-mir i.l{justify-self:end;background:#2b4f9e}.ol-mir i.r{background:#a8322a}.ol-mir b:last-child{text-align:right}',
    '.ol-note{color:#6b6151;font:600 13px ' + SAN + '}',
    // daily (broadsheet)
    '.ol-mast{display:grid;grid-template-columns:180px 1fr 180px;align-items:end;gap:16px;padding-bottom:6px;border-bottom:1px solid #2a261f}.ol-ear{border-top:3px solid #2a261f;padding-top:5px;font-family:' + SER + '}.ol-ear small{display:block;font:900 10.5px ' + SAN + ';color:#8a1c1c;letter-spacing:.1em}.ol-ear b{display:block;font-size:19px;font-weight:900}.ol-ear span{font-size:11.5px;color:#5a5144}.ol-ear.r{text-align:right}',
    '.ol-title{text-align:center}.ol-title h1{font:800 46px/1.05 ' + HED + ';letter-spacing:-.01em}.ol-dl{margin-top:5px;font:700 11.5px ' + SAN + ';color:#4a4338;letter-spacing:.06em}.ol-dl i{font-style:normal;color:#8a1c1c;margin:0 7px}',
    '.ol-secbar{display:flex;align-items:center;gap:12px;margin:6px 0 14px;border-bottom:3px double #2a261f;padding-bottom:6px;font:800 12.5px ' + SAN + '}.ol-secbar b{background:#2a261f;color:#efe7d6;letter-spacing:.08em;padding:3px 10px;text-shadow:none}.ol-secbar span{color:#5a5144}.ol-secbar em{margin-left:auto;font-style:normal;font-weight:900}',
    '.ol-grid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:24px}.ol-lead{border-right:1px solid #b9ab8c;padding-right:24px;min-width:0}',
    '.ol-daily h2{font:800 42px/1.12 ' + HED + ';letter-spacing:-.03em;margin:0 0 10px}.ol-stand{font:500 17px/1.5 ' + SER + ';color:#3d372e;margin:0 0 10px!important}',
    '.ol-by{display:flex;gap:9px;align-items:center;padding:7px 0;border-top:1px solid #b9ab8c;font:600 13px ' + SAN + ';color:#4a4338}.ol-by b{color:#23201b}',
    '.ol-hero{position:relative;margin:4px 0 0;height:230px;overflow:hidden;background:radial-gradient(ellipse at 30% 40%,#3d7a45,#1f4426 75%);display:grid;grid-template-columns:1fr 210px}.ol-hero::after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.25) 1px,transparent 1.4px);background-size:4px 4px;pointer-events:none}',
    '.ol-kit{position:relative}.ol-kit img{position:absolute;left:12%;bottom:-10px;height:210px;transform:rotate(-6deg);filter:drop-shadow(8px 10px 10px rgba(0,0,0,.45))}.ol-kit img.b{left:46%;height:175px;transform:rotate(7deg)}',
    '.ol-heroscore{position:relative;z-index:1;align-self:center;margin-right:16px;background:#23201b;color:#efe7d6;padding:12px 14px}.ol-heroscore small{font:900 10.5px ' + SAN + ';letter-spacing:.12em;color:#d6b46a}.ol-heroscore b{display:block;font:900 48px/1 ' + SER + ';margin:4px 0;text-shadow:none}.ol-heroscore span{font:600 12px/1.5 ' + SAN + ';color:#cfc4ae}',
    '.ol-cap{font:500 12.5px ' + SER + ';color:#4a4338;padding:6px 0 8px;border-bottom:1px solid #b9ab8c}.ol-cap b{color:#8a1c1c;margin-right:4px}.ol-cap i{font:700 10.5px ' + SAN + ';font-style:normal;color:#7a705f;margin-left:6px}',
    '.ol-body{columns:3 230px;column-gap:22px;column-rule:1px solid #cdbf9f;margin-top:10px}.ol-body p{font:500 14.5px/1.66 ' + SER + ';text-align:left;word-break:normal;overflow-wrap:anywhere;margin:0 0 10px!important}.ol-body p.ol-dc::first-letter{float:left;font-size:52px;line-height:.8;padding:6px 8px 0 0;font-weight:900}',
    '.ol-body blockquote{break-inside:avoid;margin:2px 0 12px;padding:8px 0 10px;border:0;border-top:3px solid #8a1c1c;border-bottom:1px solid #b9ab8c;font:800 20px/1.35 ' + HED + ';background:none;color:#23201b}.ol-body blockquote cite{display:block;font:800 11.5px ' + SAN + ';color:#8a1c1c;margin-top:4px;font-style:normal}',
    '.ol-side h5{font:900 13px ' + SAN + ';letter-spacing:.06em;border-top:3px solid #2a261f;padding-top:6px;margin-bottom:6px}.ol-sc{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;margin-bottom:6px;font:800 13px ' + SAN + '}.ol-sc strong{font:900 36px ' + SER + '}',
    '.ol-kv{display:flex;justify-content:space-between;font:700 12.5px ' + SAN + ';padding:3px 0;border-bottom:1px dotted #b9ab8c}.ol-kv span{color:#5a5144}',
    '.ol-rh{margin-top:12px!important}.ol-rh small{font-weight:700;color:#7a705f;margin-left:6px;letter-spacing:0}.ol-rate div{display:grid;grid-template-columns:22px 104px 1fr;gap:6px;align-items:baseline;padding:4px 2px;border-bottom:1px solid #d6c9aa;font:600 12px/1.35 ' + SAN + '}.ol-rate div.star{background:rgba(138,28,28,.1)}.ol-rate em{font:900 17px ' + SER + ';font-style:normal;color:#8a1c1c}.ol-rate b{font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-rate b small{color:#7a705f;font-size:10.5px}.ol-rate span{color:#4a4338}.ol-sm{margin-top:6px!important;font:800 12.5px ' + SAN + '}',
    // whistle (red-top back page)
    '.ol-whistle{color:#1c1a17}.ol-whistle header{display:flex;align-items:stretch;gap:8px;border-bottom:6px solid #1c1a17;padding-bottom:0}.ol-wlogo{background:#d0201a;color:#fff;font:400 56px/1 ' + TAB + ';letter-spacing:-.04em;padding:6px 16px 4px;text-shadow:3px 3px 0 #6e0a05;font-style:italic}.ol-wlogo em{font:900 14px ' + SAN + ';font-style:normal;background:#fff;color:#d0201a;padding:1px 5px;margin-right:8px;vertical-align:18px;text-shadow:none;letter-spacing:0}',
    '.ol-wsec{background:#1c1a17;color:#f0d23a;font:400 30px ' + TAB + ';padding:0 16px;display:grid;place-items:center;margin-left:-8px}.ol-wpuff{align-self:center;padding:6px 12px;max-width:230px;transform:rotate(-1.5deg)}.ol-wpuff small{display:block;font:900 10.5px ' + SAN + ';letter-spacing:.16em}.ol-wpuff b{font:400 17px/1.15 ' + TAB + ';text-shadow:none}.ol-wpuff.y{background:#f0d23a;margin-left:auto}.ol-wpuff.k{background:#1c1a17;color:#fff}.ol-wpuff.k small{color:#f0d23a}',
    '.ol-wprice{margin-left:4px;align-self:center;text-align:center;background:#f0d23a;border:3px solid #111;border-radius:50%;width:66px;height:66px;display:flex;flex-direction:column;justify-content:center;transform:rotate(-10deg);box-shadow:2px 2px 0 #111;flex:none}.ol-wprice b{font:400 16px/1 ' + TAB + '}.ol-wprice small{font:800 9.5px ' + SAN + '}',
    '.ol-wband{display:flex;align-items:center;gap:10px;background:#12203f;color:#fff;margin-top:8px;padding:6px 12px;font:400 26px/1 ' + TAB + ';text-shadow:none}.ol-wband .tm{display:flex;align-items:center;gap:8px;flex:1}.ol-wband .tm.r{justify-content:flex-end}.ol-wband .logo{width:30px;height:30px}.ol-wband b{background:#f0d23a;color:#12203f;font:400 30px/1 ' + TAB + ';padding:2px 10px;min-width:40px;text-align:center}.ol-wband .wcmp{font:800 11px ' + SAN + ';color:#9fb2d9;letter-spacing:.06em;max-width:120px}.ol-wband .wcmp.r{text-align:right}',
    '.ol-wmain{display:grid;grid-template-columns:170px minmax(0,1fr);gap:0;margin-top:8px;border-bottom:5px solid #1c1a17}.ol-wside{background:#1c1a17;color:#fff;padding:8px 10px;display:flex;flex-direction:column;gap:8px}.ol-wside div{border-bottom:1px solid #444;padding-bottom:7px}.ol-wside small{display:block;font:900 10.5px ' + SAN + ';color:#f0d23a;letter-spacing:.1em}.ol-wside b{display:block;font:400 21px/1.1 ' + TAB + ';text-shadow:none}.ol-wside span{font:700 11.5px ' + SAN + ';color:#c9c2b4}',
    '.ol-wpic{position:relative;min-height:420px;overflow:hidden;background:radial-gradient(ellipse at 70% 40%,#4b8a52,#1d3f22 75%)}.ol-wpic::after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.28) 1px,transparent 1.4px);background-size:4px 4px;pointer-events:none}.ol-wpic>img{position:absolute;right:4%;top:6%;height:88%;transform:rotate(7deg);filter:drop-shadow(12px 14px 0 rgba(0,0,0,.28))}',
    '.ol-wtx{position:absolute;z-index:1;left:0;right:0;bottom:0;padding:0 16px 12px;background:linear-gradient(transparent,rgba(0,0,0,.55) 40%)}.ol-wex{display:inline-block;background:#d0201a;color:#fff;font:400 16px ' + TAB + ';padding:3px 12px;transform:skew(-8deg);text-shadow:none}',
    '.ol-whistle h2{max-width:78%;font:400 108px/.9 ' + TAB + ';letter-spacing:-.03em;margin:6px 0 8px;color:#fff!important;text-shadow:4px 4px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000!important;word-break:keep-all}.ol-whistle h2 span{color:#f0d23a}',
    '.ol-wdek{display:inline-block;background:#f0d23a;color:#1c1a17;font:400 21px ' + TAB + ';padding:3px 12px;text-shadow:none!important}',
    '.ol-bur{position:absolute;z-index:1;left:auto;right:30%;top:22px;background:#f0d23a;font:400 22px/1 ' + TAB + ';padding:16px 14px;transform:rotate(-12deg);clip-path:polygon(50% 0,61% 14%,79% 6%,80% 25%,100% 28%,88% 45%,100% 62%,80% 68%,82% 90%,62% 82%,50% 100%,38% 82%,18% 90%,20% 68%,0 62%,12% 45%,0 28%,20% 25%,21% 6%,39% 14%);text-align:center;text-shadow:none}',
    '.ol-wrow{display:grid;grid-template-columns:minmax(0,1.3fr) 200px minmax(0,1fr);gap:20px;margin-top:12px;align-items:start}.ol-wstory p{font:600 15px/1.6 ' + SAN + '}.ol-wby{font:900 11.5px ' + SAN + '!important;color:#d0201a;letter-spacing:.06em;margin-bottom:4px!important}',
    '.ol-wstar{background:#f0d23a;border:3px solid #111;text-align:center;padding:8px}.ol-wstar small{font:900 12px ' + SAN + '}.ol-wstar img{height:100px;display:block;margin:4px auto}.ol-wstar b{display:block;font:400 24px ' + TAB + '}.ol-wstar span{font:800 12px ' + SAN + '}',
    '.ol-wrate h5{background:#111;color:#f0d23a;font:400 17px ' + TAB + ';padding:6px 10px;margin-bottom:4px}.ol-wrate div{display:flex;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid #cdbf9f;font:800 14px ' + SAN + '}.ol-wrate em{font-style:normal;background:#d0201a;color:#fff;width:28px;height:24px;display:grid;place-items:center;font:400 16px ' + TAB + '}',
    '.ol-wfoot{display:flex;align-items:center;gap:0;margin-top:12px;background:#1c1a17;color:#fff;font:800 13px ' + SAN + '}.ol-wfoot span{padding:8px 12px;border-right:1px solid #444;flex:1}.ol-bc{width:110px;height:34px;margin:0 8px;background:#fff repeating-linear-gradient(90deg,#111 0 2px,transparent 2px 4px,#111 4px 5px,transparent 5px 8px,#111 8px 11px,transparent 11px 12px);border:4px solid #fff}',
    // locker
    '.ol-locker{color:#1c1a17}.ol-kmast{display:flex;align-items:stretch;border-bottom:6px solid #1c1a17}.ol-klogo{background:#b0124f;color:#fff;font:400 54px/1 ' + TAB + ';letter-spacing:-.03em;padding:6px 18px 8px;text-shadow:3px 3px 0 #5c0628}.ol-klogo small{display:block;font:900 12px ' + SAN + ';letter-spacing:.42em;color:#ffd1e3;text-shadow:none;margin-bottom:2px}',
    '.ol-kmtx{align-self:center;padding:0 16px}.ol-kmtx b{display:block;font:900 18px ' + SAN + '}.ol-kmtx span{font:700 12px ' + SAN + ';color:#6b6151}.ol-ktease{margin-left:auto;max-width:280px;align-self:center;background:#1c1a17;color:#fff;padding:8px 12px;font:800 13px/1.35 ' + SAN + '}',
    '.ol-kmain{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:24px;margin-top:14px}.ol-ktags{display:flex;gap:6px}.ol-ktags span{font:900 12.5px ' + SAN + ';padding:3px 10px;color:#fff;background:#1c1a17}.ol-ktags .made{background:#b0124f}',
    '.ol-locker h2{font:400 66px/1 ' + TAB + ';letter-spacing:-.03em;margin:10px 0 10px;word-break:keep-all}.ol-locker h2 span{color:#b0124f}.ol-kdek{display:inline-block;background:#ffcf33;font:900 17px ' + SAN + ';padding:3px 10px;margin:0 0 10px!important}',
    '.ol-kby{display:flex;gap:9px;align-items:center;font:600 13px ' + SAN + ';color:#4a4338;padding:6px 0;border-top:2px solid #1c1a17}.ol-kby b{color:#b0124f}.ol-kbody p{font:600 15px/1.62 ' + SAN + '}',
    '.ol-why{margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;border:2px dashed #b0124f;padding:7px 10px;font:800 12.5px ' + SAN + '}.ol-why b{color:#b0124f;margin-right:4px}.ol-why span{padding:2px 8px;border-radius:3px}.ol-why .ok{background:#dfe8d4;color:#2f5d34}.ol-why .no{background:#f6d5e2;color:#8b0f40}',
    '.ol-kpic{position:relative;margin:0;height:260px;background:radial-gradient(ellipse at 50% 35%,#f4c4d6,#c95d86 80%);overflow:hidden}.ol-kpic::after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.22) 1px,transparent 1.4px);background-size:4px 4px;pointer-events:none}.ol-kpic img{position:absolute;left:50%;bottom:26px;height:215px;transform:translateX(-50%) rotate(-5deg);filter:drop-shadow(8px 10px 10px rgba(0,0,0,.4))}',
    '.ol-kstamp{position:absolute;z-index:1;right:14px;top:14px;width:76px;height:76px;border-radius:50%;background:#ffcf33;border:3px solid #1c1a17;display:grid;place-items:center;text-align:center;font:900 15px/1.05 ' + SAN + ';transform:rotate(12deg)}.ol-kpic figcaption{position:absolute;z-index:1;left:0;right:0;bottom:0;background:#1c1a17;color:#fff;font:700 12.5px ' + SAN + ';padding:5px 10px}',
    '.ol-mood{margin-top:12px;border-top:4px solid #1c1a17;padding-top:8px}.ol-mood h5{font:900 14px ' + SAN + ';margin-bottom:4px}.ol-mood div{display:grid;grid-template-columns:74px 1fr 64px;gap:8px;align-items:center;margin:5px 0;font:800 12.5px ' + SAN + '}.ol-mood span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-mood i{height:10px;background:linear-gradient(90deg,#b0124f var(--v),#d8ccb2 var(--v))}.ol-mood i.lo{background:linear-gradient(90deg,#6b6151 var(--v),#d8ccb2 var(--v))}.ol-mood b{text-align:right}.ol-mood small{font:600 11px ' + SAN + ';color:#7a705f}',
    '.ol-kstrip{margin-top:14px;border-top:6px solid #1c1a17;padding-top:10px}.ol-kstrip h5{font:900 17px ' + SAN + ';margin-bottom:8px}.ol-kstrip h5 small{font-size:12px;color:#7a705f;margin-left:8px;font-weight:700}.ol-kgs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.ol-kgs>div{display:flex;gap:10px;padding:0 12px;border-left:1px solid #b9ab8c}.ol-kgs>div:first-child{border-left:0;padding-left:0}',
    '.ol-kgs em{font:900 30px/1 ' + SAN + ';color:#b0124f;font-style:normal}.ol-kgs b{display:block;font:900 14.5px/1.35 ' + SAN + ';margin-bottom:5px}.ol-kgs span{font:700 11.5px ' + SAN + ';color:#4a4338}.ol-kgs i{font-style:normal;background:#dfe8d4;color:#2f5d34;padding:1px 5px;margin-right:5px;font-weight:900}',
    // offside (a screen, not paper)
    '.ol-s-offside{background:#121417!important;background-image:none!important;color:#e8eaed;clip-path:none}.ol-s-offside::after{display:none}.ol-s-offside .ol-folio{color:#7b8088;border-color:#2a2e35}.ol-s-offside *{text-shadow:none!important}.ol-s-offside .ol-foot{color:#7b8088;border-color:#2a2e35}',
    '.ol-offside header{display:flex;align-items:center;gap:14px;padding-bottom:12px;border-bottom:1px solid #2a2e35}.ol-ologo{display:flex;align-items:center;gap:6px;font:900 26px ' + SAN + ';letter-spacing:-.04em}.ol-ologo i{font-style:normal;background:#ffd400;color:#121417;width:36px;height:26px;border-radius:7px;display:grid;place-items:center;font-size:14px}.ol-ologo b{color:#ffd400}',
    '.ol-och b{display:block;font:900 16px ' + SAN + '}.ol-och span{font:600 12px ' + SAN + ';color:#9aa0a6}.ol-osub{margin-left:auto;background:#2a2e35;font:800 12.5px ' + SAN + ';padding:7px 14px;border-radius:18px}',
    '.ol-omain{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:22px;margin-top:14px}.ol-thumb{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:linear-gradient(120deg,#ffd400 0 44%,#d7261e 44%)}.ol-thumb img{position:absolute;right:3%;bottom:-8%;height:96%;transform:rotate(8deg);filter:drop-shadow(10px 10px 0 rgba(0,0,0,.35))}',
    '.ol-thumb .tt{position:absolute;z-index:1;left:4%;top:9%;font:400 60px/1 ' + TAB + ';letter-spacing:-.03em;color:#121417}.ol-thumb .tt span{color:#fff;text-shadow:3px 3px 0 #121417!important}.ol-thumb .cap{position:absolute;z-index:1;left:5%;bottom:12%;background:#121417;color:#ffd400;font:900 26px/1.05 ' + SAN + ';padding:6px 12px;transform:rotate(-4deg)}.ol-thumb .dur{position:absolute;right:10px;bottom:12px;background:rgba(0,0,0,.8);color:#fff;font:800 12px ' + SAN + ';padding:2px 6px;border-radius:4px}.ol-thumb .prog{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.3)}.ol-thumb .prog i{display:block;width:38%;height:100%;background:#d7261e}',
    '.ol-offside h2{font:800 20px/1.35 ' + SAN + ';color:#fff;margin:12px 0 8px}.ol-ometa{display:flex;gap:8px;align-items:center;font:600 12.5px ' + SAN + ';color:#9aa0a6}.ol-ometa>span:first-child{margin-right:auto}.ol-ometa .b{background:#2a2e35;color:#e8eaed;padding:5px 11px;border-radius:15px;font-weight:800}',
    '.ol-fact{background:#f3efe4;color:#1c1a17;border-radius:12px;padding:12px 14px;border-top:6px solid #2f9e44}.ol-fact h5 span{display:block;font:900 19px ' + SAN + '}.ol-fact h5 small{font:700 12px ' + SAN + ';color:#6b6151}.ol-fact .f{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid #d8ccb2}.ol-fact .f em{font:900 12.5px ' + SAN + ';font-style:normal;color:#fff;padding:3px 0;border-radius:4px;flex:none;width:44px;text-align:center;white-space:nowrap}',
    '.ol-fact .f>div{min-width:0;overflow-wrap:anywhere}.ol-fact .fc-ok em{background:#2f9e44}.ol-fact .fc-hm em{background:#e8a400}.ol-fact .fc-no em{background:#d7261e}.ol-fact .f b{display:block;font:900 14.5px ' + SAN + '}.ol-fact .f span{font:600 12.5px ' + SAN + ';color:#5a5144}.ol-meter{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;border-top:2px solid #1c1a17;padding-top:9px;font:800 12.5px ' + SAN + '}.ol-meter div{height:10px;background:#d8ccb2;border-radius:5px;overflow:hidden}.ol-meter i{display:block;height:100%;background:#e8a400}.ol-meter b{font-size:17px}',
    '.ol-ocm{margin-top:16px;border-top:1px solid #2a2e35;padding-top:12px}.ol-ocm h5{font:900 15px ' + SAN + ';color:#fff;margin-bottom:8px}.ol-ocm h5 small{color:#9aa0a6;font-size:12px;margin-left:6px}.ol-ocm .g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ol-ocm .c{display:flex;gap:9px;background:#1d2025;border-radius:10px;padding:9px 11px}.ol-ocm b{font:800 12px ' + SAN + ';color:#c4c7cc}.ol-ocm u{text-decoration:none;background:#3a3f47;color:#fff;font-size:10.5px;padding:1px 5px;border-radius:3px}.ol-ocm p{margin:3px 0!important;font:600 13.5px/1.45 ' + SAN + ';color:#fff}.ol-ocm small{font:600 11.5px ' + SAN + ';color:#9aa0a6}',
    // pitch (data)
    '.ol-pitch header{display:flex;align-items:baseline;gap:14px;border-bottom:1px solid #2a261f;padding-bottom:10px}.ol-pitch header b{font:900 32px ' + SAN + ';letter-spacing:-.05em}.ol-pitch header>span{font:700 12px ' + SAN + ';color:#6b6151}.ol-pitch nav{margin-left:auto;display:flex;gap:16px;font:800 13px ' + SAN + ';color:#5a5144}.ol-pitch nav .on{color:#1c1a17;box-shadow:inset 0 -2px #e2561c}',
    '.ol-pg{display:grid;grid-template-columns:minmax(0,1fr) 350px;gap:26px;margin-top:14px}.ol-pitch .k{font:900 12px ' + SAN + ';color:#e2561c;letter-spacing:.04em}.ol-pitch h2{font:900 40px/1.14 ' + SAN + ';letter-spacing:-.05em;margin:6px 0 10px}.ol-pitch .st{font:500 17px/1.55 ' + SER + ';color:#3d372e;margin-bottom:10px!important}',
    '.ol-pby{display:flex;align-items:center;gap:8px;font:600 13px ' + SAN + ';padding-bottom:10px;border-bottom:1px solid #cdbf9f}.ol-pby span{color:#6b6151}.ol-xgbar{display:flex;gap:4px;margin:14px 0 4px;height:58px}.ol-xgbar div{display:flex;flex-direction:column;justify-content:center;padding:0 12px;color:#fff;min-width:90px}.ol-xgbar .a{background:#e2561c}.ol-xgbar .o{background:#2b4f9e}.ol-xgbar b{font:900 24px ' + SAN + ';text-shadow:none}.ol-xgbar span{font:700 11.5px ' + SAN + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-pitch .cap{font:600 11px ' + SAN + ';color:#7a705f;margin-bottom:10px!important}',
    '.ol-pitch .tx{font:500 15px/1.72 ' + SER + ';color:#23201b}.ol-pitch .ol-pbx{border-top:3px solid #1c1a17;padding-top:8px}.ol-pitch .ol-pbx h5{font:900 13px ' + SAN + ';margin-bottom:4px}.ol-pitch .ol-mir i.l{background:#e2561c}.ol-pitch .ol-mir i.r{background:#2b4f9e}',
    '.ol-pitch .nums{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.ol-pitch .nums div{border:1px solid #b9ab8c;padding:8px 10px}.ol-pitch .nums small{display:block;font:800 11px ' + SAN + ';color:#6b6151}.ol-pitch .nums b{font:900 21px ' + SAN + ';letter-spacing:-.03em}.ol-pitch .nums em{display:block;font:800 11.5px ' + SAN + ';font-style:normal;color:#e2561c}',
    '.ol-pxg{margin-top:14px;border-top:3px solid #1c1a17;padding-top:8px;column-count:2;column-gap:28px}.ol-pxg h5{font:900 13px ' + SAN + ';margin-bottom:6px;column-span:all}.ol-pxg div{break-inside:avoid}.ol-pxg h5 small{font-weight:700;color:#7a705f;margin-left:6px;font-size:11px}.ol-pxg div{display:grid;grid-template-columns:96px 1fr 38px 30px;gap:8px;align-items:center;padding:4px 0;border-bottom:1px solid #cdbf9f;font:800 13px ' + SAN + '}.ol-pxg i{position:relative;height:12px;display:flex;align-items:center;gap:3px}.ol-pxg u{position:absolute;left:0;top:0;bottom:0;background:#e2561c;opacity:.85}.ol-pxg s{position:relative;width:10px;height:10px;border-radius:50%;background:#1c1a17;border:2px solid #f4ecd8;text-decoration:none}.ol-pxg b{text-align:right}.ol-pxg em{font-style:normal;color:#6b6151;font-size:12px}' +
    '.ol-pitch .top3{margin-top:12px;border-top:3px solid #1c1a17;padding-top:8px}.ol-pitch .top3 h5{font:900 13px ' + SAN + ';margin-bottom:4px}.ol-pitch .top3 div{display:flex;align-items:center;gap:10px;padding:5px 0;border-bottom:1px solid #cdbf9f}.ol-pitch .top3 img{width:30px}.ol-pitch .top3 span{flex:1;font:900 14px ' + SAN + '}.ol-pitch .top3 small{display:block;font:600 11.5px ' + SAN + ';color:#6b6151}.ol-pitch .top3 em{font-style:normal;background:#1c1a17;color:#fff;font:900 14px ' + SAN + ';padding:2px 8px}',
    // chronicle (club programme)
    '.ol-hmast{display:flex;align-items:center;gap:14px;background:' + 'var(--olc,#c8102e)' + ';color:#fff;padding:10px 16px;border-bottom:5px solid #1c1a17}.ol-hmast .logo,.ol-hmast img{width:54px;height:54px;background:#fff;border-radius:50%;padding:5px;object-fit:contain}.ol-hmast small{font:800 11px ' + SAN + ';letter-spacing:.04em;opacity:.85}.ol-hmast h1{font:800 42px/1.05 ' + HED + ';letter-spacing:-.02em;color:#fff!important;text-shadow:none!important}.ol-hmast .iss{margin-left:auto;text-align:right;border-left:2px solid rgba(255,255,255,.5);padding-left:14px}.ol-hmast .iss b{display:block;font:900 19px ' + SAN + ';text-shadow:none}.ol-hmast .iss span{font:700 12.5px ' + SAN + ';opacity:.85}',
    '.ol-hband{display:flex;flex-wrap:wrap;background:#1c1a17;color:#fff;font:800 13px ' + SAN + '}.ol-hband span{padding:6px 14px;border-right:1px solid #444}.ol-hband span:first-child{background:#fff;color:var(--olc,#c8102e);font-weight:900}',
    '.ol-hmain{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:24px;margin-top:14px}.ol-chron .kick{font:900 12.5px ' + SAN + ';color:var(--olc,#c8102e);letter-spacing:.14em;border-bottom:3px solid var(--olc,#c8102e);padding-bottom:2px}.ol-chron h2{font:800 48px/1.1 ' + HED + ';letter-spacing:-.04em;margin:10px 0 10px}.ol-chron h2 span{color:var(--olc,#c8102e)}',
    '.ol-hby{display:flex;gap:9px;align-items:center;font:600 13px ' + SAN + ';color:#4a4338;padding:7px 0;border-top:1px solid #b9ab8c;border-bottom:1px solid #b9ab8c}.ol-hbody{column-count:2;column-gap:22px;column-rule:1px solid #cdbf9f;margin-top:10px}.ol-hbody p{font:500 15px/1.66 ' + SER + ';margin:0 0 9px!important;text-align:left;word-break:normal;overflow-wrap:anywhere}',
    '.ol-htab{margin-top:12px;border-top:3px double #1c1a17;padding-top:8px}.ol-htab h5,.ol-hvote h5,.ol-hwhy h5{font:900 14.5px ' + SAN + ';margin-bottom:4px}.ol-htab h5 small{font-weight:700;color:#7a705f;margin-left:6px;font-size:12px}.ol-htab table{width:100%;border-collapse:collapse;font:700 13.5px ' + SAN + '}.ol-htab td{padding:4px 10px;border:0;border-bottom:1px solid #cdbf9f;background:none;color:inherit}.ol-htab td:first-child{width:28px;font-weight:900}.ol-htab td:last-child{text-align:right;font-weight:900;width:56px}.ol-htab tr.us td{background:var(--olc,#c8102e);color:#fff}',
    '.ol-hhero{display:flex;align-items:center;gap:14px;background:var(--olc,#c8102e);color:#fff;padding:10px 14px}.ol-hhero img{height:110px;filter:drop-shadow(4px 6px 6px rgba(0,0,0,.35))}.ol-hhero small{display:block;font:900 11px ' + SAN + ';letter-spacing:.14em;opacity:.85}.ol-hhero b{display:block;font:900 28px ' + SER + ';text-shadow:none}.ol-hhero em{font:800 13.5px ' + SAN + ';font-style:normal;color:#ffe7a3}',
    '.ol-hgr{margin-top:12px;background:#1c1a17;color:#fff;padding:10px 14px;font:600 13.5px/1.5 ' + SAN + '}.ol-hgr b{display:block;color:#ffcf33;font:900 12.5px ' + SAN + ';letter-spacing:.1em;margin-bottom:2px;text-shadow:none}',
    '.ol-hvote{margin-top:12px;border-top:4px solid var(--olc,#c8102e);padding-top:8px}.ol-hvote div{display:grid;grid-template-columns:70px 1fr 40px;gap:8px;align-items:center;margin:5px 0;font:800 12.5px ' + SAN + '}.ol-hvote i{height:12px;background:var(--olc,#c8102e);display:block}.ol-hvote b{text-align:right}.ol-hvote small{font:600 11px ' + SAN + ';color:#7a705f}',
    '.ol-hwhy{margin-top:12px;border-top:3px double #1c1a17;padding-top:8px}.ol-hwhy p{display:flex;gap:10px;align-items:center;padding:5px 0;border-bottom:1px solid #cdbf9f;font:700 13.5px ' + SAN + '}.ol-hwhy em{font-style:normal;width:22px;height:22px;display:grid;place-items:center;background:var(--olc,#c8102e);color:#fff;font:900 12px ' + SAN + ';border-radius:50%;flex:none}',
    // terrace (zine)
    '.ol-s-terrace{background-color:#f2efe8!important}.ol-terrace{color:#1a1a1a}.ol-tmast{display:flex;align-items:center;gap:16px;border:3px solid #1a1a1a;padding:10px 16px;transform:rotate(-.4deg);background:#fff;box-shadow:4px 4px 0 #1a1a1a}.ol-tmast h1{font:400 54px/1 ' + TAB + ';letter-spacing:-.03em;color:#fff!important;background:#1a1a1a;padding:2px 14px 6px;transform:rotate(-2deg);text-shadow:none!important}.ol-tmast b{display:block;font:900 17px ' + SAN + '}.ol-tmast span{font:700 12px "Courier New",monospace;color:#444}.ol-tmast .logo,.ol-tmast img{margin-left:auto;width:52px;height:52px;filter:grayscale(1) contrast(1.4)}',
    '.ol-tmain{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:22px;margin-top:16px}.ol-terrace h2{font:900 34px/1.18 ' + SAN + ';letter-spacing:-.04em;margin:0 0 8px}.ol-terrace .dek{display:inline-block;font:800 13.5px "Courier New",monospace;background:#1a1a1a;color:#fff;padding:3px 8px;margin:0 0 10px!important;text-shadow:none}',
    '.ol-tbody p{font:600 15px/1.7 ' + SAN + ';margin:0 0 9px!important;letter-spacing:-.02em}.ol-tkids{margin-top:10px;background:#fff;border:2px solid #1a1a1a;padding:10px 12px;transform:rotate(.5deg);position:relative}.ol-tkids::before{content:"";position:absolute;top:-10px;left:40%;width:90px;height:20px;background:rgba(230,215,150,.75);transform:rotate(-3deg)}',
    '.ol-tkids h5{font:900 15px ' + SAN + ';margin-bottom:4px}.ol-tkids h5 small{font:700 12px "Courier New",monospace;color:#555;margin-left:6px}.ol-tkids>div{display:flex;align-items:center;gap:10px;padding:5px 0;border-top:1px dashed #888}.ol-tkids img{height:40px}.ol-tkids span b{display:block;font:900 14px ' + SAN + '}.ol-tkids span{font:600 12.5px ' + SAN + ';color:#333}.ol-tkids em{margin-left:auto;font-style:normal;font:900 12px ' + SAN + ';border:2px solid #1a1a1a;padding:2px 8px;color:#1a1a1a;white-space:nowrap}.ol-tkids .u{width:40px;height:40px;display:grid;place-items:center;background:#1a1a1a;color:#fff;font:900 12px ' + SAN + ';flex:none}',
    '.ol-tnote{background:#fff8b8;padding:12px 14px;transform:rotate(-1deg);box-shadow:3px 4px 0 rgba(0,0,0,.18)}.ol-tnote h5{font:900 15px ' + SAN + ';margin-bottom:4px}.ol-tnote p{font:700 14px/1.5 ' + SAN + ';margin:0 0 8px!important}.ol-tnote small{display:block;font:600 11.5px ' + SAN + ';color:#666}',
    '.ol-tticket{margin-top:14px;border:2px dashed #1a1a1a;padding:10px 14px;background:#fff}.ol-tticket small{font:900 11.5px ' + SAN + ';letter-spacing:.14em;color:#c8102e}.ol-tticket b{display:block;font:900 20px ' + SAN + '}.ol-tticket span{font:700 12.5px ' + SAN + '}',
    '.ol-trec{margin-top:14px;border-top:3px solid #1a1a1a;padding-top:8px}.ol-trec h5{font:900 15px ' + SAN + ';margin-bottom:2px}.ol-trec p{padding:5px 0;border-bottom:1px dashed #888;font:700 13.5px ' + SAN + '}.ol-trec p::before{content:"✎ "}',
    // rack (pull-out: transform/opacity only)
    '.ol-rackwrap{position:relative;border-radius:14px;overflow:hidden;background:radial-gradient(ellipse at 50% 0%,#3b2f22 0%,#1a140e 70%);padding:26px 26px 30px;color:#f3ece0}.ol-rackwrap .awn{position:absolute;left:0;right:0;top:0;height:24px;background:repeating-linear-gradient(90deg,#b91c1c 0 46px,#f3ece0 46px 92px);box-shadow:0 6px 12px rgba(0,0,0,.4)}',
    '.ol-rackwrap .sign{text-align:center;margin:14px 0 18px}.ol-rackwrap .sign b{font:900 26px ' + SER + ';letter-spacing:.2em;color:#f3d9a4;text-shadow:0 2px 0 #000}.ol-rackwrap .sign small{display:block;font:700 12px ' + SAN + ';color:#cdbb9a;margin-top:2px}',
    '.ol-rack{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:14px;padding:0 6px;perspective:900px}.ol-rack::after{content:"";position:absolute;left:-10px;right:-10px;bottom:-16px;height:22px;background:linear-gradient(#6b4f33,#3c2b1a);border-radius:3px;box-shadow:0 8px 18px rgba(0,0,0,.6)}',
    '.ol-np{position:relative;height:250px;border:0;border-radius:2px;padding:8px 9px;text-align:left;transform:rotateX(8deg);transform-origin:bottom;box-shadow:0 6px 14px rgba(0,0,0,.55);overflow:hidden;transition:transform .4s cubic-bezier(.2,.8,.2,1),opacity .4s;cursor:pointer;background:#ebe2cd;color:#111}.ol-np:hover{transform:translateY(-14px) rotateX(0)}.ol-np.pull{transform:translateY(-120px) rotate(-6deg) scale(1.12);opacity:.0}',
    '.ol-np .mh{font:900 14px/1.1 ' + SAN + ';padding-bottom:5px;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-np .hd{font:900 17px/1.2 ' + SAN + ';letter-spacing:-.03em}.ol-np img{position:absolute;right:6px;bottom:-6px;width:62%;opacity:.95}',
    '.ol-n-daily .mh{font-family:' + SER + ';border-bottom:3px double #111;text-align:center}.ol-n-daily .hd{font-family:' + SER + '}.ol-n-whistle .mh{background:#c8241c;color:#fff;margin:-8px -9px 6px;padding:7px 9px;font-style:italic;font-size:18px}.ol-n-whistle .hd{font:400 26px/1 ' + TAB + '}.ol-n-locker{background:#2a1520;color:#fff}.ol-n-locker .mh{color:#ff7fb1;border-bottom:2px solid #ff7fb1}.ol-n-offside{background:#121417;color:#fff}.ol-n-offside .mh{color:#ffd400}.ol-n-pitch .mh{border-bottom:1px solid #111}.ol-n-chron .mh{color:#c8102e;border-bottom:3px solid #c8102e}.ol-n-terrace{background:#f2efe8}.ol-n-terrace .mh{border:2px solid #111;padding:3px;text-align:center}',
    // narrow windows
    '@container (max-width:1100px){.ol-row{grid-template-columns:repeat(4,minmax(0,1fr))}}',
    '@media (max-width:1200px){.ol-row{grid-template-columns:repeat(4,minmax(0,1fr))}.ol-grid,.ol-pg{grid-template-columns:1fr}.ol-lead{border-right:0;padding-right:0}.ol-body{column-count:2}.ol-wmain,.ol-kmain,.ol-omain,.ol-hmain,.ol-tmain{grid-template-columns:minmax(0,1fr)}.ol-wrow{grid-template-columns:1fr 200px}.ol-wrate{grid-column:1/-1}.ol-kgs,.ol-ocm .g{grid-template-columns:1fr 1fr}.ol-whistle h2{font-size:70px}.ol-locker h2{font-size:48px}.ol-mast{grid-template-columns:130px 1fr 130px}.ol-title h1{font-size:36px}}',
    '.ol-onext{margin-top:12px}.ol-onext h5{font:900 13.5px ' + SAN + ';color:#f1f5f9;margin-bottom:6px}.ol-onext>div{display:flex;gap:10px;align-items:center;padding:5px 0}.ol-onext i{position:relative;flex:none;width:104px;height:58px;border-radius:6px}.ol-onext s{position:absolute;right:4px;bottom:4px;background:rgba(0,0,0,.8);color:#fff;font:800 10.5px ' + SAN + ';padding:0 4px;border-radius:3px;text-decoration:none}.ol-onext b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font:800 13px/1.3 ' + SAN + ';color:#f1f5f9}.ol-onext small{display:block;font:600 11px ' + SAN + ';color:#94a3b8;margin-top:2px}',
    '@container (max-width:175px){.ol-card .nm{white-space:normal;line-height:1.25}.ol-card .nm i{display:none}.ol-card .ft span{display:none}.ol-card .ft{justify-content:flex-end}}',
    '@media (max-width:760px){.ol-offside header,.ol-ometa{flex-wrap:wrap}.ol-och{min-width:0;flex:1 1 200px}.ol-och span{white-space:normal}.ol-ocm .g{grid-template-columns:1fr}.ol-offside .tt{font-size:40px}.ol-ologo{font-size:22px}.ol-row{grid-template-columns:repeat(2,minmax(0,1fr))}.ol-sheet{padding:16px 14px}.ol-body,.ol-hbody{column-count:1}.ol-mast{grid-template-columns:1fr}.ol-ear{display:none}.ol-wrow{grid-template-columns:1fr}.ol-whistle h2{font-size:52px}.ol-kgs,.ol-ocm .g{grid-template-columns:1fr}}'
  ].join('\n');

  Y.mods.outlets = { render: function (d, v) { render(d, v); }, outlets: OUT, facts: facts, words: { tags: tags, picker: picker, fill: fill, jo: jo }, headline: function (d, k, idx) { var f = facts(d, idx || 0); return f ? headline(f, k) : ''; } };
})();
