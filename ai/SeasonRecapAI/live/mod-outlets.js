/* 가판대 · Fictional publications using only game data. */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y)return;
var esc = Y.esc,num = Y.num || function(x){return String(x);};
var LS = 'yagobi.outlets';
  // ── the papers ──
  var OUT =[
{k:'daily',name:'FM 스포츠 데일리',ico:'📰',tone:'정석 일간지',sp:0},
{k:'whistle',name:'데일리 휘슬',ico:'⚡',tone:'자극적인 타블로이드',sp:3},
{k:'locker',name:'선데이 라커룸',ico:'🚪',tone:'라커룸 가십',sp:3},
{k:'offside',name:'오프사이드 TV',ico:'▶',tone:'커뮤니티 렉카 채널',sp:3},
{k:'pitch',name:'인사이드 피치',ico:'📊',tone:'데이터 분석',sp:0},
{k:'chron',name:'크로니클',ico:'🔴',tone:'우리 팀 편파 신문',sp:2},
{k: 'terrace', name: '더 테라스', ico: '✎', tone: '찐팬 팬진', sp: 0 }
  ];
  // board-one-v1 (jacob 12-11 card '빼지 말고 8곳으로'): the 8th medium is a fan community board (mod-olboard.js), not a paper —
  //   the 7-paper tables (같은 장면 7개의 시선, 기자 적중판, ads) keep OUT; the card row, order, subscriptions and rack use ALL
  var BOARD = { k: 'board', name: '백 오브 더 넷', ico: '⚽', tone: '팬 커뮤니티 게시판', sp: 2 }, ALL = OUT.concat([BOARD]);
  var BY = {}; ALL.forEach(function (o) { BY[o.k] = o; });
  var REP = { daily: ['박정석', '수석 축구기자'], whistle: ['한방울', '휘슬 축구팀'], locker: ['문채린', '라커룸 담당'], offside: ['덕배', '채널 운영자'], pitch: ['정수현', '데이터 분석관'], chron: ['최동구', '편집장 · 시즌권 12년차'], terrace: ['테라스 편집부', '자원봉사'] };

  function prefs() { var p = {}; try { p = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { p = {}; } if (!p.sub) p.sub = {}; ALL.forEach(function (o) { if (p.sub[o.k] == null) p.sub[o.k] = true; }); if (!BY[p.star]) p.star = 'daily'; if (!BY[p.cur]) p.cur = p.star; if (p.mode !== 'rack') p.mode = 'one'; if (p.en == null) p.en = true; var o = (Array.isArray(p.order) ? p.order : []).filter(function (k, i, a) { return BY[k] && a.indexOf(k) === i; }); ALL.forEach(function (x) { if (o.indexOf(x.k) < 0) o.push(x.k); }); p.order = o; return p; }
  function ordered(p) { return p.order.map(function (k) { return BY[k]; }); }
  function savePrefs(p) { try { localStorage.setItem(LS, JSON.stringify(p)); } catch (e) { } }
  function clubName(d) { return (d && d.club) || '우리 팀'; }
  function shortClub(n) { n = String(n || ''); var p = n.split(' '); return p.length > 1 && p[p.length - 1].length >= 3 ? p[p.length - 1] : n; }
  function outName(o, d) { if (EN) return ENM[o.k] || o.name; return o.k === 'chron' ? shortClub(clubName(d)) + ' 크로니클' : o.name; }
  function sur(n) { try { return Y.lastName(n); } catch (e) { var p = String(n || '').split(' '); return p[p.length - 1]; } }
  function ko(n) { return esc(sur(n)); }
  function jo(w, a, b) { var t = String(w || ''), c = t.charCodeAt(t.length - 1); if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 ? a : b; if (/\d$/.test(t)) return /[013678]$/.test(t) ? a : b; return /(?:[lmn]|ng|[^aeiou][aeiou](?:tt?|ck|p))$/i.test(t) ? a : b; } // English names read as Korean: -l/-m/-n/-ng and short -et/-ck/-ip keep a 받침 (Hill이, Scarlett이, Jack이), the rest don't (Wood가, Walker는); digits by their Korean reading (8.3이, 1.10은)
  function ro(w) { var t = String(w || ''), c = t.charCodeAt(t.length - 1); if (c >= 0xAC00 && c <= 0xD7A3) { var j = (c - 0xAC00) % 28; return !j || j === 8 ? '로' : '으로'; } if (/\d$/.test(t)) return /[036]$/.test(t) ? '으로' : '로'; return /(?:[mn]|ng|[^aeiou][aeiou](?:tt?|ck|p))$/i.test(t) ? '으로' : '로'; } // 로/으로 (ㄹ takes 로)
  function wa(w) { return jo(w, '과', '와'); }
  function goalsKo(f) { var by = {}, order = []; goalsLine(f).filter(function (e) { return e.us; }).forEach(function (e) { var n = sur(e.n) + (e.og ? ' 자책골' : ''); if (!by[n]) { by[n] = []; order.push(n); } if (e.m != null) by[n].push(e.m + '분'); }); return order.map(function (n) { return n + (by[n].length ? '(' + by[n].join('·') + ')' : ''); }); }
  function pct(a, b) { return a + b > 0 ? Math.round(a * 100 / (a + b)) : 50; }

  // ── one match, as facts ──
  // flow-fix-v1 (PC 12-22 b2121d8a: a first win after a loss and draws printed '흐름 이어 갔다'): streak words follow the results list itself.
  //   f.rs = this match and the ones before it in the same competition (newest first); a 연승/무패 number from the status never outruns that list,
  //   f.wless = matches without a win before today's win (0 when the list does not reach the last win), f.prevRes = the match before.
  function flowFix(f, d) { try {
    var all = (d.recent || []).filter(function (g) { return g && g.gf != null; }).slice(f.idx || 0), same = all.filter(function (g, i) { return i === 0 || !f.comp || !g.comp || g.comp === f.comp; });
    var rs = same.map(function (g) { return g.res || (+g.gf > +g.ga ? 'W' : +g.gf < +g.ga ? 'L' : 'D'); }); rs[0] = f.res; f.rs = rs; f.prevRes = rs[1] || '';
    var lead = function (ok) { var n = 0; while (n < rs.length && ok(rs[n])) n++; return n; }, cw = lead(function (r) { return r === 'W'; }), cu = lead(function (r) { return r !== 'L'; }), cl = lead(function (r) { return r === 'L'; });
    if (cw < rs.length) f.winRun = Math.min(f.winRun || 0, cw); else f.winRun = Math.max(cw > 1 ? cw : 0, f.winRun || 0); if (f.res !== 'W') f.winRun = 0;
    if (cu < rs.length) f.unb = Math.min(f.unb || 0, cu); if (f.res === 'L') f.unb = 0;
    f.loseRun = cl; f.wless = 0; f.wlessOpen = false;
    if (f.res === 'W' && rs.length > 1 && rs[1] !== 'W') { var n = 0; while (1 + n < rs.length && rs[1 + n] !== 'W') n++; f.wless = n; f.wlessOpen = 1 + n >= rs.length; }
    f.unbEnded = 0; if (f.res === 'L') { var m = 0; while (1 + m < rs.length && rs[1 + m] !== 'L') m++; f.unbEnded = m; }
  } catch (e) { } }
  function facts(d, idx, g0) { // scrap-open-v1: g0 = a scrapped game that has left d.recent (8 games)
    var g = g0 || (d.recent || [])[idx || 0]; if (!g || g.gf == null) return null;
    var f = { d: d, idx: idx || 0, date: g.date, opp: g.opp, home: !!g.home, gf: +g.gf, ga: +g.ga, res: g.res || (g.gf > g.ga ? 'W' : g.gf < g.ga ? 'L' : 'D'), comp: g.comp || '', club: clubName(d), latest: !g0 && !(idx > 0), fz: g0 || null };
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
        var parse = function (s) { var out = [], last = null; s.split(',').forEach(function (x) { x = String(x).trim(); if (!x) return; var og = /\(\s*(o\.?\s?g\.?|own goal|자책골?)\s*\)|\b(o\.g\.|og)\b|own goal|자책/i.test(x); x = x.replace(/\(\s*(o\.?\s?g\.?|own goal|자책골?|pen\.?|p|penalty|페널티킥|pk)\s*\)/ig, ' ').replace(/(^|\s)(페널티킥|페널티|penalty)(?=[\s\d]|$)/ig, ' ').replace(/\b(o\.g\.|og)\b|own goal|자책골?/ig, ' ').replace(/\s+/g, ' ').trim(); if (!x) return; var m = x.match(/^(.*?)\s*(\d+)\s*['′]?\s*(?:[+\-]\s*(\d{1,2})\s*['′]?)?\s*(\(.*\))?$/), nm = m ? m[1].trim() : ''; if (m && nm) { last = nm; out.push({ n: nm, m: +m[2], x: m[3] ? +m[3] : 0, og: og }); } else if (m && last) out.push({ n: last, m: +m[2], x: m[3] ? +m[3] : 0, og: og }); else if (!m && !/\d/.test(x)) { last = x; out.push({ n: x, m: null, x: 0, og: og }); } }); return out; }; // "Wood 17', 48'" · "Kim 90+4'" · "Lee 23 (pen)" · "Turnbull 45+1' (og)"
        f.sc = parse(side); f.osc = parse(oside); } catch (e) { f.sc = []; f.osc = []; }
      var ogs = f.sc.filter(function (x) { return x.og; }).map(function (x) { x.us = 1; return x; }).concat(f.osc.filter(function (x) { return x.og; })); f.sc = f.sc.filter(function (x) { return !x.og; }); f.osc = f.osc.filter(function (x) { return !x.og; }); f.og = []; f.oog = []; f.scSig = String(rec.scorers || '');
      try { // a replayed match can leave scorers on the wrong side: put each one with the team he played for
        var ours = {}; ((mh ? rec.hMen : rec.aMen) || []).concat(d.squad || []).forEach(function (p) { if (p && p.name) ours[sur(Y.cleanName(p.name))] = 1; });
        if (Object.keys(ours).length > 5) { var mv = f.osc.filter(function (x) { return ours[sur(x.n)]; }); if (mv.length) { f.osc = f.osc.filter(function (x) { return !ours[sur(x.n)]; }); f.sc = f.sc.concat(mv); } var bk = f.sc.filter(function (x) { return !ours[sur(x.n)]; }); if (bk.length && ((mh ? rec.hMen : rec.aMen) || []).length) { f.sc = f.sc.filter(function (x) { return ours[sur(x.n)]; }); f.osc = f.osc.concat(bk); } } var kn = Object.keys(ours).length > 5; ogs.forEach(function (x) { (kn ? (ours[sur(x.n)] ? f.oog : f.og) : (x.us ? f.og : f.oog)).push(x); }); } catch (e) { }
      try { // pen-name-v1 (PC 12-24, Stansfield's penalty: the paper gave the other side a goal by '페널티킥' and lost Engels 15'): a scorer
        // who is in neither line-up is a note of FM's goal line, not a man; the live record below then names the goal
        var hm = rec.hMen || [], am = rec.aMen || [];
        if (hm.length >= 11 && am.length >= 11) { var all = {}; hm.concat(am, d.squad || []).forEach(function (p) { if (p && p.name) all[sur(Y.cleanName(p.name))] = 1; }); var evw = {}; (rec.ev || []).forEach(function (e) { if (e && e.who) evw[sur(Y.cleanName(e.who))] = 1; });
          ['sc', 'osc'].forEach(function (k) { f[k] = f[k].filter(function (x) { return all[sur(x.n)] || evw[sur(x.n)]; }); }); } } catch (e) { }
      try { // opp-time-v1 (PC 6.0.8 O11: Hearts' 45+2' and Odgaard 81' missing): FM's result line can leave out one side's scorers; the live record of the match (goal incidents with minute + name) fills the gap
        var evg = (rec.ev || []).filter(function (e) { return e && e.k === 'goal' && e.t != null && e.who && !e.og; });
        if (evg.length) [[1, 'sc', f.gf, 'og'], [0, 'osc', f.ga, 'oog']].forEach(function (x) {
          var L = f[x[1]], have = L.length + (f[x[3]] || []).length, side = evg.filter(function (e) { return !!e.home === (x[0] ? mh : !mh); }), used = {};
          L.forEach(function (s) { if (s.m != null) return; for (var q = 0; q < side.length; q++) if (!used[q] && sur(Y.cleanName(side[q].who)) === sur(s.n)) { s.m = +side[q].t; used[q] = 1; break; } });   // gmin-v1 (PC 12-22: 골 장면 '–' for 김민수)
          if (have >= x[2]) return;
          evg.filter(function (e) { return !!e.home === (x[0] ? mh : !mh); }).forEach(function (e) { if (have >= x[2] || L.some(function (s) { return s.m === +e.t && sur(s.n) === sur(Y.cleanName(e.who)); })) return; L.push({ n: Y.cleanName(e.who), m: +e.t, x: 0, og: false }); have++; });
        });
      } catch (e) { }
    } else { f.st = {}; f.men = []; f.omen = []; f.sc = []; f.osc = []; f.og = []; f.oog = []; }
    // ratings with a line each (the paper's back page uses the same)
    var mr = null; try { mr = Y.matchReview(d, f.date, { opp: f.opp, gf: f.gf, ga: f.ga }); } catch (e) { mr = null; }
    f.rows = mr ? mr.rows.map(function (q) { return { n: q.x.n, pos: q.x.pos || '', m: q.x.m, r: q.x.r, g: q.x.g || 0, a: q.x.a || 0, line: q.line, deb: q.x.deb }; }) : [];
    // rate-pos-v1 (jacob 12-11 '포지션순으로 GK가 맨 위로가게'): 2면 전원 평점 in the game's order (GK → 수비 → 미드 → 공격, each sub under the man he replaced),
    // starters as the app's 선수 평점표 orders them, then the subs in their own group (jacob '선발 11 놓고 그밑에 후보 적어줘'); f.rows stays rating-sorted
    f.rowsPos = null; if (mr && Y.rateOrder) { try { f.rowsPos = Y.rateOrder(mr).map(function (q) { return { n: q.x.n, pos: q.x.pos || '', m: q.x.m, r: q.x.r, g: q.x.g || 0, a: q.x.a || 0, line: q.line, deb: q.x.deb, on: q.on, sb: q.on != null }; }); f.rowsPos = f.rowsPos.filter(function (x) { return x.on == null; }).concat(f.rowsPos.filter(function (x) { return x.on != null; }).sort(function (p, q) { return (p.on || 99) - (q.on || 99); })); } catch (e) { f.rowsPos = null; } }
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
    if (f.latest) { f.pos = me ? me.pos : s.position || null; f.pts = me ? me.points : s.points; f.played = me ? me.played : s.played; f.leader = s.leader || null; f.gap = s.gap != null ? s.gap : null; f.winRun = s.winRun || 0; f.unb = s.unbeatenRun || 0; f.next = (d.next || [])[0] || null; flowFix(f, d); } else { var nl = (d.recent || []).filter(function (g2) { return g2 && g2.gf != null; }), ng = nl[idx - 1]; f.next = ng ? { opp: ng.opp, date: ng.date, home: !!ng.home, comp: ng.comp || '', past: true } : null; }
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
  function ini(t, bg) { return '<span class="ol-ini" style="background:' + (bg || 'var(--uin11, #2a261f)') + '">' + esc(String(t).charAt(0)) + '</span>'; }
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
    try { var form = String((d.status || {}).form || ''); if (f.latest && f.res === 'L' && (f.rs && f.rs.length >= 3 ? f.loseRun >= 3 : /LLL$/.test(form))) t.lrun = 1; } catch (e) { }
    if (f.latest && f.rs) { if (f.res === 'W' && f.prevRes === 'W') t.cont = 1; if (f.res === 'W' && f.wless >= 3) { t.snap = 1; if (!f.wlessOpen) t.snapn = 1; } if (f.res === 'W' && f.prevRes === 'L') t.bounce = 1; if (f.res === 'L' && f.unbEnded >= 3) { t.ended = 1; if (1 + f.unbEnded < f.rs.length) t.endedn = 1; } if (f.res === 'L' && f.loseRun === 2) t.l2 = 1; }
    try { var rv = d.extras && d.extras.rival; if (rv && rv.team && (rv.team === f.opp || Y.cleanName(rv.team) === Y.cleanName(f.opp))) t.derby = 1; } catch (e) { }
    if (s.xg != null && s.oxg != null) { t.xg = 1; if (f.res === 'W' && s.xg < s.oxg) t.xgthief = 1; if (f.res === 'L' && s.xg > s.oxg) t.xgrob = 1; }
    if (s.sh != null) { t.st = 1; if (s.sh > s.osh) t.shots = 1; }
    if (f.gk && f.star && f.gk.n === f.star.n) t.gk = 1;
    if (f.home && f.att && (d.crowd || {}).average && f.att > d.crowd.average) t.crowd = 1;
    if (f.hero) t.hero = 1; if ((f.rows || []).some(function (x) { return x && x.sb; })) t.sub = 1;
    return (f.tg = t);
  }
  function okTags(spec, t) { if (!spec) return true; var a = spec.split('+'); for (var i = 0; i < a.length; i++) { var x = a[i], neg = x.charAt(0) === '!'; if (neg) x = x.slice(1); if (!!t[x] === neg) return false; } return true; }
  var MEMK = 'yagobi.outlets.mem', MEM = null;
  function mem() { if(!MEM){MEM=jget(MEMK,{});MEM.iss||={};MEM.used||={};}return MEM; }
  var memT=0;
  function memSave(){memT=1;}
  function hsh(s) { return Y.seedOf(s).toString(36) + String(s).length.toString(36); }
  var SALT = [null, 'daily', 'whistle', 'locker', 'offside', 'pitch', 'chron', 'terrace'];
  // body-more-v1 (jacob 12-23 '칼럼이나 신문내용들도 … 다양성을 늘리게'): more lines for the papers' body pools, keyed by a pool's first line and
  //   added to it inside picker() (before the pool's last line, which stays the fallback). Every added line is tagged, so it prints only in its situation.
  var MOREP = {
   "W|이긴 날의 라커룸은 언제나 시끄럽다. 음악 선곡권을 두고 작은 다툼이 있었다는 후문이다(본지 상상).": [
    "W+snap|오랜만에 이긴 날의 라커룸은 평소보다 조용했다고 한다. 다들 소리를 지르는 법을 잠깐 잊은 듯했다는 후문이다(본지 상상).",
    "W+bounce|지난 경기 뒤 굳어 있던 얼굴들이 오늘은 풀렸다. 장비 담당이 “수건 던지는 소리부터 달랐다”고 했다는 이야기가 돈다(확인 불가).",
    "W+derby|더비를 이긴 날에는 누구도 먼저 샤워하러 가지 않는다는 말이 있다. 오늘도 라커룸 불이 가장 늦게 꺼졌다고 한다(본지 추정).",
    "W+away|원정 라커룸은 좁고 낯설다. 그래도 이긴 날에는 그 좁은 방이 제일 좋은 방이 된다. 돌아가는 버스 간식이 평소의 두 배였다는 소문이다.",
    "W+hat+hero|{hero}의 자리 앞에 경기구가 놓여 있었다고 한다. 누가 먼저 사인했는지를 두고 작은 실랑이가 있었다는 것이 본지의 상상이다.",
    "W+comeback|하프타임 라커룸에서 무슨 말이 오갔는지 본지는 모른다. 다만 후반에 나온 선수들의 걸음이 달랐다는 것만은 기록지가 말해 준다.",
    "D+derby|더비 무승부 뒤의 라커룸은 이긴 것도 진 것도 아닌 표정으로 가득했다고 한다. 음악을 틀지 말지를 두고 눈치만 봤다는 후문이다.",
    "D+away|원정에서 승점 1을 들고 나오는 길, 버스 안은 조용했지만 무겁지는 않았다고 한다. 누군가 과자 봉지를 뜯는 소리가 제일 컸다는 이야기다.",
    "L+derby|더비에서 진 날은 라커룸 문이 오래 닫혀 있다. 오늘도 그랬다고 한다. 본지 기자는 복도에서 자판기 커피만 두 잔 마셨다.",
    "L+lrun|연패가 길어지면 라커룸 음악부터 사라진다. 오늘은 스피커 주인이 가방에서 그것을 꺼내지도 않았다는 소문이 돈다(확인 불가).",
    "L+blown|앞서다 진 날에는 누구도 먼저 입을 열지 않는다. 오늘 라커룸에서 가장 먼저 난 소리는 축구화 끈 푸는 소리였다고 한다(본지 상상).",
    "L+home|안방에서 진 날, 선수들은 주차장으로 가는 길이 유난히 길다고 한다. 오늘은 사인을 기다리던 아이들 앞에서 걸음이 더 느려졌다는 후문이다.",
    "L+ended|좋은 흐름이 끊긴 날이다. 라커룸 화이트보드에 적혀 있던 숫자를 누가 지웠는지는 아무도 말하지 않았다고 한다(본지 상상)."
   ],
   "W|{hero} 폼 미쳤네 ㄹㅇ": [
    "W+snap|드디어 이겼다 ㅠㅠ 캡처해 둠",
    "W+snap|이기는 법 안 까먹었네 ㅋㅋ",
    "W+derby|더비 승리는 2주 동안 유효함",
    "W+comeback|지고 있을 때 끈 사람들 손 ㅋㅋ",
    "W+away|원정 직관 간 사람들 부럽다",
    "W+hat|해트트릭 직관한 사람이 승자",
    "W+wrun|요즘 주말이 기다려짐",
    "W+bounce|바로 반등하는 거 보소",
    "L+derby|오늘은 인터넷 안 함",
    "L+blown|이기고 있을 때 치킨 시켰는데…",
    "L+lrun|연패 언제 끊냐 진짜",
    "L+home|직관 갔다 왔는데 말 걸지 마라",
    "L+l2|두 번은 실수가 아닌데",
    "D+derby|더비 무승부 ㅋㅋ 둘 다 진 느낌",
    "D+clean|0-0 하이라이트 몇 초임?",
    "D+away|원정 무승부면 이득 아님?"
   ],
   "W|{opp}? 솔직히 잘 기억나지 않는다. 우리 {club:은/는} 오늘도 {gf}골을 넣었고, 마음만 먹었으면 더 넣을 수 있었다.": [
    "W+snap|이 승리를 오래 기다렸다고? 본지는 아니다. 올 것이 조금 늦게 왔을 뿐이다. {sc}, 이것이 원래 {club}의 모습이다.",
    "W+bounce|한 번 졌다고 호들갑을 떨던 사람들은 오늘 어디에 있나. {club:은/는} 바로 다음 경기에서 {sc:으로/로} 답했다. 이것이 큰 팀의 방식이다.",
    "W+away|남의 구장이라고 달라질 것은 없었다. {club:은/는} 가는 곳마다 그곳을 자기 집으로 만든다. {opp} 원정 {sc}, 당연한 결과다.",
    "W+hat+hero|{hero}에게 경기구를 주는 것으로는 모자라다. 동상을 세울 자리를 미리 봐 둬야 한다. 본지는 진지하다.",
    "D+derby|더비는 무승부로 끝났다고들 한다. 본지가 본 경기는 달랐다. 내용에서 이긴 쪽은 {club:이었다/였다}. 점수판이 따라오지 못했을 뿐이다.",
    "D+home|안방에서 비겼다. 상대가 골문 앞에 열한 명을 세워 놓고 축구를 하지 않은 탓이다. {club:은/는} 할 만큼 했다.",
    "L+derby|더비 패배다. 본지는 이 결과를 받아들이되 기억하지는 않기로 했다. 다음 맞대결 날짜만 기억한다.",
    "L+blown|먼저 넣은 쪽은 {club:이었다/였다}. 본지는 그 시간까지의 경기만 놓고 평가하겠다. 그 뒤의 일은 운의 영역이다.",
    "L+l2|두 경기 연속 패배라고 한다. 본지의 계산은 다르다. 좋은 팀도 한 달에 이틀은 쉰다. 그 이틀이 붙어 있었을 뿐이다.",
    "L+ended|무패가 끝났다. 끝나지 않는 기록은 없다. 본지는 내일부터 새 기록을 세기 시작한다. 지금은 0경기다."
   ],
   "W|{hero:은/는} 월드클래스다. 이 팀을 의심했던 사람들의 사과를 본지는 정중히 기다린다.": [
    "W+snap|이 승리 하나로 분위기는 완전히 돌아섰다고 본지는 단언한다. 근거는 없지만 확신은 있다.",
    "W+derby|도시의 색깔은 오늘 다시 정해졌다. 다음 더비까지 이 동네 사람들은 고개를 들고 다녀도 된다.",
    "W+top|순위표 맨 위에 {club}의 이름이 있다. 본지는 이 순위표를 오려서 편집국 벽에 붙였다.",
    "W+away|원정 팬들은 오늘 돌아오는 길 내내 노래를 불렀을 것이다. 그럴 자격이 있다.",
    "L+low|순위는 {pos}위다. 본지는 순위표를 거꾸로 들고 보는 방법을 독자 여러분께 권한다.",
    "L+derby|더비 결과에 대해 본지에 항의 전화를 하지 말아 주시길 바란다. 본지도 같은 마음이다.",
    "L+home|안방 패배에 대해서는 잔디 상태를 먼저 조사해야 한다는 것이 본지의 입장이다.",
    "D+derby|더비에서 지지 않았다. 이 도시에서는 그것만으로도 절반의 승리다.",
    "D+top4|{pos}위는 그대로다. 비기고도 자리를 지키는 것이 강팀이다."
   ],
   "W|“{star} 유니폼, 오늘 하나 더 샀다.”": [
    "W+derby|“더비 이긴 날은 회사 가는 길도 즐겁다.”",
    "W+snap|“이기는 걸 직접 본 게 얼마 만인지 모르겠다.”",
    "W+big|“골이 너무 많이 나와서 화장실을 못 갔다.”",
    "W+late|“막판에 넣을 거면 처음부터 넣지 그랬나. 심장 값 내놔라.”",
    "W+away|“원정까지 간 보람이 있다. 휴게소 우동도 맛있었다.”",
    "L+derby|“더비에서 지고 동네 슈퍼도 못 가겠다.”",
    "L+big|“중간에 나왔다. 후회는 없다.”",
    "L+lrun|“연패 끊는 날 다시 연락 달라.”",
    "L+home|“표 값은 됐고 주차비라도 돌려 달라.”",
    "D+clean|“골 없는 경기에 핫도그만 두 개 먹었다.”",
    "D+derby|“더비가 비기면 누구를 놀려야 하나.”"
   ],
   "W|“{opp} 팬들, 집에 가는 길이 조용했다.”": [
    "W+away|“{opp} 구장 앞 택시가 유난히 빨리 잡혔다.”",
    "W+derby|“{opp} 쪽 동네는 오늘 일찍 불이 꺼졌다.”",
    "L+home|“오늘은 손님들이 말이 없어서 라디오만 틀었다.”",
    "L+away|“돌아오는 고속도로가 그렇게 길 수가 없었다.”",
    "D+away|“원정 팬들이 나쁘지 않은 얼굴로 탔다.”"
   ],
   "W|솔직히 말하겠다. 오늘 같은 경기를 보려고 우리는 일주일을 버틴다. {sc}, 이 숫자를 액자에 걸고 싶다.": [
    "W+derby|더비는 실력으로 이기는 경기가 아니다. 마음으로 이기는 경기다. 오늘 {sc:이/가} 그 증거다. 본지는 이 점수를 액자에 넣을 생각이다.",
    "W+snap|오래 기다렸다고들 한다. 본지는 기다린 적이 없다. 이길 줄 알았기 때문이다. {sc}, 예정된 일이 예정보다 조금 늦게 일어났다.",
    "W+late|끝까지 포기하지 않는 것, 그것이 이 구단의 이름이다. 마지막 순간에 터진 골을 보고 본지 편집국의 의자 두 개가 부서졌다.",
    "W+comeback|먼저 한 골을 내준 것은 상대에게 희망을 주기 위한 배려였다고 본지는 해석한다. 그 뒤의 일은 모두가 아는 대로다.",
    "L+big|오늘의 점수를 본지는 싣지 않으려 했다. 인쇄소에서 빈칸은 안 된다고 해서 실었을 뿐이다.",
    "L+derby|더비에서 졌다. 본지는 이 문장을 쓰는 데 한 시간이 걸렸다. 다음 문장은 다음 더비 뒤에 쓰겠다.",
    "L+lrun|연패라는 단어를 본지는 쓰지 않는다. 승리가 잠시 길을 잃었을 뿐이다. 곧 돌아온다.",
    "D+derby|더비 무승부. 본지의 판정으로는 {club}의 판정승이다. 공식 기록과 다른 점은 양해를 구한다.",
    "D+clean|한 골도 내주지 않았다는 것이 오늘의 머리기사다. 넣지 못한 것은 작은 글씨로 싣는다."
   ],
   "W|“오늘 같은 날을 위해 시즌권을 샀어요.”": [
    "W+derby|“더비 이긴 날은 집에 걸어가요. 오래 걷고 싶어서요.”",
    "W+snap|“이긴 걸 본 게 언제였는지 기억이 안 나서 더 좋았어요.”",
    "W+comeback|“지고 있을 때 나가려던 옆자리 분, 다시 앉으셨어요.”",
    "W+clean|“골문 뒤에서 봤는데 우리 골키퍼 등이 그렇게 넓어 보일 수가 없었어요.”",
    "W+hat|“세 번째 골 때는 목소리가 안 나왔어요.”",
    "W+home|“집에 가는 길에 모르는 사람이랑 세 번 하이파이브했어요.”",
    "W+bounce|“지난주에 다시는 안 온다고 했는데 또 왔고, 오길 잘했어요.”",
    "L+derby|“더비 진 날은 목도리를 가방에 넣고 가요. 내일 다시 꺼낼 거예요.”",
    "L+lrun|“연패여도 제 자리는 제가 지켜요.”",
    "L+home|“안방에서 지면 계단이 두 배로 길어요.”",
    "L+away|“버스에서 다들 말이 없었는데, 휴게소에서 누가 응원가를 틀었어요.”",
    "L+blown|“먼저 넣었을 때 너무 좋아한 게 미안해졌어요.”",
    "D+derby|“더비가 비기면 양쪽 다 조용히 집에 가요. 그것도 나름 평화예요.”",
    "D+away|“멀리 가서 1점, 휴게소 호두과자 값은 했어요.”",
    "D+clean|“골은 못 봤지만 노래는 끝까지 불렀어요.”",
    "D+home|“비겼는데 박수 치고 나왔어요. 열심히는 뛰었거든요.”"
   ]
  };
  function picker(f, salt) {
    var k = typeof salt === 'number' ? SALT[salt] || ('p' + salt) : salt, n = 0, t = tags(f), M = mem(), id = f.date + '|' + f.opp + '|' + f.gf + '-' + f.ga;
    var iss = M.iss[id] || {}, used = M.used[k] = M.used[k] || [];
    // iss-lru-v1 (PC 12-24: the 휘슬, 오프사이드 and 테라스 headlines of one match changed from visit to visit): the oldest DATES were dropped past 150
    // issues, so a career that stands earlier than another one lost its words at once; now the issues not opened for longest go
    delete M.iss[id]; M.iss[id] = iss;
    var inIssue = {};
    return function (list) {
      var slot = k + n++; if (!list || !list.length) return '';
      var ex = MOREP[list[0]]; if (ex) list = list.slice(0, -1).concat(ex, list.slice(-1));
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
    var V = { opp: f.opp, club: cl, hero: f.hero ? sur(f.hero) : cl, gf: f.gf, ga: f.ga, sc: f.gf + '-' + f.ga, pos: f.pos || '', pts: f.pts || '', gk: f.gk ? sur(f.gk.n) : '골키퍼', next: f.next ? f.next.opp : '다음 상대', n: f.multiN || '', sg: f.hero ? f.sg(f.hero) : '', star: f.star ? sur(f.star.n) : cl, worst: f.worst ? sur(f.worst.n) : '', min: f.lateMin || '', wless: f.wless ? f.wless + 1 : '', unbEnded: f.unbEnded || '', att: f.att ? num(f.att) : '', xg: s.xg != null ? num(s.xg, 2) : '', oxg: s.oxg != null ? num(s.oxg, 2) : '', sh: s.sh != null ? s.sh : '', osh: s.osh != null ? s.osh : '', wrun: f.winRun || '', gap: f.gap != null ? Math.abs(f.gap) : '' };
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
      'W|{hero:이/가} 갈랐다, {club} {opp}에 {sc} 승', 'W|{club}, {opp} 꺾고 승점 3', 'W|{club} {sc} 승… {opp}전 승리', 'W+cont|{opp} 넘은 {club}, 흐름 이어 갔다', 'W+snapn|{club} {wless}경기 만의 승리, {opp} 넘었다', 'W+snap|{club}, {opp} 꺾고 긴 무승 끊었다', 'W+bounce|{club}, {opp} 잡고 분위기 바꿨다', 'W|{opp} 넘은 {club}, 승점 3 챙겼다', 'W|{hero} 활약 {club}, {opp}에 승리',
      'D+clean|{club}–{opp}, 득점 없이 비겼다', 'D+clean|0-0, {club:과/와} {opp} 승점 1씩', 'D+derby|더비는 무승부… {club}–{opp} {sc}', 'D+xgrob|더 많이 찼지만… {club}, {opp:과/와} {sc}', 'D+away|{club}, {opp} 원정서 승점 1', 'D|{club}, {opp:과/와} {sc} 무승부', 'D|승점 1씩 나눈 {club}–{opp}', 'D|{club}–{opp}, 마지막 한 끗이 모자랐다', 'D|{sc}, 웃지도 울지도 못한 {club}',
      'L+big|{club}, {opp}에 {sc} 완패', 'L+big|무너진 {club}… {opp}에 대패', 'L+blown|앞서다 뒤집혔다… {club}, {opp}에 {sc}', 'L+xgrob|더 많이 두드리고도 졌다… {club}, {opp}에 {sc}', 'L+lrun|{club} 연패 수렁… {opp}에도 졌다', 'L+derby|더비 패배… {club}, {opp}에 {sc}', 'L+home|안방서 고개 숙인 {club}, {opp}에 {sc}', 'L|{club}, {opp}에 {sc} 덜미', 'L|{opp}에 진 {club}, 숙제 남겼다', 'L+ended|{club} 흐름 끊겼다… {opp}에 {sc}', 'L|{club}, {opp}에 {sc} 패배', 'L|{club}, {opp} 벽 넘지 못했다'],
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
    daily: ['W+clean|{hero}의 활약 속에 무실점까지 챙겼다', 'W+multi|{hero:은/는} 혼자 {n}골을 책임졌다', 'W+late|{min}분, 경기장이 한꺼번에 일어섰다', 'W+comeback|먼저 맞고도 흔들리지 않았다', 'W+top4+cont|{pos}위, 승점 {pts}. 흐름이 이어진다', 'W+snapn|{wless}경기 만에 승점 3을 챙겼다', 'W+snap|오래 기다린 승리였다', 'W+bounce|지난 경기의 패배를 바로 털어 냈다', 'W+xgthief|내용에서는 밀렸지만 결정력이 갈랐다', 'W|내용과 결과를 함께 챙긴 경기였다', 'W|필요한 순간에 골이 나왔다', 'W|큰 위기 없이 경기를 닫았다',
      'D+clean|두 골키퍼 모두 바쁜 하루였다', 'D|서로 한 번씩 흐름을 주고받았다', 'D|마지막 한 끗이 모자랐다', 'D+away|원정에서 승점 1은 나쁘지 않다',
      'L+blown|먼저 넣고도 지켜 내지 못했다', 'L+xgrob|더 많은 기회를 만들고도 졌다', 'L+lrun|연패가 길어지고 있다', 'L+endedn|{unbEnded}경기 이어지던 무패가 멈췄다', 'L|내용보다 결과가 아쉬운 하루', 'L|수비 집중력이 끝까지 이어지지 않았다', 'L|다음 경기까지 고칠 게 많다'],
    whistle: ['W|{opp} 수비진, 오늘 밤 악몽 예약', 'W|본지 단독 분석: 그냥 {hero:이/가} 잘함', 'W+multi|{hero} 측 “원래 이 정도는 함”', 'W+late|심장약 챙겨라! {min}분에 터졌다', 'W+clean|{gk} “공이 안 보였다고? 난 다 보였다”', 'W|{club} 팬들 귀갓길 노래 4절까지',
      'D|본지 기자 3명 중 2명 졸았다', 'D|무승부 소식에 동네 치킨집 매출 반토막', 'D|골대만 열심히 일했다',
      'L|{club} 팬들 단체로 한숨… 경기장 기온 2도 올라(목격담)', 'L|본지 긴급 진단: 이대로 괜찮나', 'L+big|감독실 불 꺼지지 않았다(목격자: 없음)', 'L|라커룸 2시간 침묵 (취재원: 청소 아저씨)']
  };
  // heads-more-v1 (jacob 12-23 '칼럼이나 신문내용들도 … 다양성을 늘리게'): the other papers get headlines for the situations they had none for
  //   (first win in a while, win after a loss, run ended, derby, away day, clean sheet, hat-trick, blown lead, losing run, table spots), each in its own voice.
  (function () {
    var more = {
      daily: ['W+hat+hero|{hero} 세 골, {club} {opp} 눌렀다', 'W+gk|{gk} 선방쇼… {club}, {opp}에 {sc}', 'W+low|{club}, {opp} 잡고 한숨 돌렸다', 'W+top|선두 {club}, {opp}도 넘었다', 'W+away+clean|{club}, {opp} 원정서 무실점 승리', 'W+home+big|안방서 {gf}골… {club}, {opp} 완파', 'W+shots|몰아붙인 {club}, {opp}에 {sc} 승',
        'D+home|{club}, 안방서 {opp:과/와} 승점 1', 'D+low|{club}, {opp:과/와} 비겨 귀한 1점', 'D+top4|{club} {sc} 무승부, {pos}위는 지켰다',
        'L+l2|{club} 2연패… {opp}에 {sc}', 'L+away|{club}, {opp} 원정서 {sc} 패배', 'L+low|{club} {opp}에 패배, {pos}위 머물렀다', 'L+endedn|{unbEnded}경기 무패 멈췄다… {club}, {opp}에 {sc}'],
      whistle: ['W+snap|드디어 이겼다!', 'W+snap|이게 얼마 만이냐!', 'W+bounce|한 번 졌다고 울 줄 알았나!', 'W+away|남의 집 털었다!', 'W+top4|{pos}위! 꿈 아니다!', 'W+top|1등! 1등! 1등!', 'W+gk|{gk} 손이 열 개!', 'W+cont|또 이겼다! 또!', 'W+home|안방은 못 내준다!', 'W+low|살았다! 일단 살았다!',
        'D+derby|더비가 이게 뭐냐!', 'D+away|원정 1점, 받아 간다!', 'D+home|안방에서 비기다니!', 'D+low|1점도 금쪽같다!',
        'L+ended|좋은 날은 끝났다!', 'L+home|안방에서 망신!', 'L+away|먼 길 가서 빈손!', 'L+l2|두 번 연속! 정신 차려라!', 'L+low|바닥이 보인다!'],
      offside: ['W+snap|{club} 드디어 이김 ㄷㄷ 얼마 만이냐', 'W+bounce|{club} 바로 반등함 ㅋㅋ 멘탈 뭐임', 'W+derby|더비 이김 ㅋㅋㅋ {opp} 팬들 로그아웃', 'W+clean|{opp} 유효슛 몇 개였냐 ㅋㅋ 무실점', 'W+hat+hero|{hero} 해트트릭 실화냐 ㄷㄷ', 'W+away|원정 가서 이기고 옴 ㄷㄷ', 'W+wrun|{club} {wrun}연승 ㄷㄷ 누가 막냐', 'W+xgthief|솔직히 운 좋았다 (근데 이김)', 'W+gk|{gk} 오늘 뭐 먹었냐 ㄷㄷ', 'W+top|{club} 1위 실화냐??', 'W+low|{club} 아직 안 죽었다 ㅋㅋ',
        'D+clean|0-0 풀영상 볼 사람? (없음)', 'D+derby|더비 무승부 ㅋㅋ 둘 다 화남', 'D+away|원정 무승부, 이득임 손해임?', 'D+xgrob|이걸 못 이기네… 골대 뭐함',
        'L+blown|이기다가 졌다 ㄷㄷ 무슨 일', 'L+derby|더비 짐… 오늘 댓글창 닫습니다', 'L+ended|{club} 좋은 흐름 여기까지?', 'L+home|홈에서 졌다 ㄷㄷ 환불 되냐', 'L+l2|{club} 2연패, 슬슬 불안한 사람?', 'L+xgrob|슈팅 그렇게 하고 졌다고??', 'L+low|{club} {pos}위 실화냐…'],
      pitch: ['W+late|{min}분의 한 골, 그 전까지의 숫자', 'W+comeback|선제 실점 뒤의 기록지를 읽다', 'W+away+st|원정에서 슈팅 {sh} 대 {osh}', 'W+shots+st|슈팅 {sh}개, 밀어붙인 승리', 'W+multi+hero|{hero}의 {n}골을 숫자로 풀다', 'W+snap|긴 무승을 끊은 날의 기록',
        'D+clean+st|0-0, 슈팅 {sh} 대 {osh}의 속사정', 'D+away+st|원정 무승부, 슈팅은 {sh} 대 {osh}',
        'L+blown|앞서던 경기, 숫자는 언제 꺾였나', 'L+big+st|슈팅 {sh} 대 {osh}, 점수만큼 벌어졌나', 'L+home+st|안방 패배의 기록지', 'L+lrun|연패 구간의 숫자를 모아 보다'],
      chron: ['W+snap|기다린 보람이 있다, 우리 {club}', 'W+bounce|한 번 넘어졌을 뿐이다', 'W+wrun|{wrun}연승, 누가 우리를 막나', 'W+away|원정도 우리 집이다', 'W+home|이곳은 아무도 못 넘는다', 'W+hat+hero|{hero}, 공은 네 것이다', 'W+xgthief|이기는 법을 아는 팀', 'W+top|순위표 맨 위, 원래 우리 자리', 'W+gk|{gk}가 있는 한 걱정 없다', 'W+top4|{pos}위? 아직 올라갈 곳이 남았다',
        'D+clean|무실점, 수비는 오늘도 완벽했다', 'D+derby|더비 무승부, 사실상 우리가 앞섰다', 'D+home|상대가 버스를 세웠을 뿐이다', 'D+xgrob|골대만 아니었으면 대승이었다',
        'L+lrun|바닥을 쳤다. 이제 오를 일만 남았다', 'L+blown|90분 중 절반은 우리가 이겼다', 'L+xgrob|내용은 우리 것이었다', 'L+away|원정 잔디가 문제였다', 'L+home|하루쯤은 이런 날도 있다', 'L+ended|무패는 끝나도 우리는 안 끝났다', 'L+l2|두 번 졌다고 달라지는 건 없다'],
      terrace: ['W+derby|오늘 밤 이 동네는 우리 색이다', 'W+comeback|끌려갈 때도 노래는 안 멈췄다', 'W+clean|골문 뒤에서 본 무실점', 'W+multi+hero|{hero} 이름을 몇 번 불렀는지 모른다', 'W+hat+hero|{hero} 노래, 오늘 세 번 불렀다', 'W+snap|얼마 만에 웃으며 계단을 내려왔나', 'W+wrun|{wrun}연승, 다음 원정 버스가 벌써 찼다', 'W+home|안방 계단이 흔들린 날', 'W+bounce|지난주의 침묵을 오늘 갚았다',
        'D+derby|더비 무승부, 목만 쉬었다', 'D+away|먼 길 가서 1점 들고 왔다', 'D+clean|골은 없었고 노래는 있었다', 'D+home|안방 무승부, 계단에 오래 서 있었다',
        'L+derby|더비에 진 밤은 길다', 'L+lrun|연패에도 자리를 지킨 사람들', 'L+home|안방에서 졌다. 그래도 끝까지 남았다', 'L+blown|먼저 뛰었던 만큼 더 아팠다', 'L+l2|두 번 졌다. 세 번째도 우리는 간다', 'L+ended|좋았던 날들에 박수를 보낸다']
    };
    Object.keys(more).forEach(function (k) { if (H[k]) H[k] = H[k].concat(more[k]); });
    var dk = {
      daily: ['W+away|원정에서 승점 3을 들고 돌아왔다', 'W+home|안방 관중 앞에서 승점 3을 챙겼다', 'W+big|일찌감치 승부가 기울었다', 'W+gk|{gk}의 손끝이 승점을 지켰다', 'W+cont|지난 경기의 기세를 그대로 가져왔다', 'W+derby|라이벌전 승리, 승점 3 이상의 하루',
        'D+home|안방에서 승점 2를 놓쳤다', 'D+xgrob|더 많이 두드렸지만 문은 한 번만 열렸다', 'D+derby|라이벌전은 승부를 가리지 못했다',
        'L+big|일찍 기운 승부를 되돌리지 못했다', 'L+away|원정에서 빈손으로 돌아왔다', 'L+home|안방 관중 앞에서 고개를 숙였다', 'L+l2|두 경기 연속 승점을 얻지 못했다', 'L+derby|라이벌전 패배, 상처가 오래갈 듯하다'],
      whistle: ['W+snap|본지 기자도 울었다 (진짜임)', 'W+bounce|지난주 기사 쓴 사람 나와라', 'W+away|원정 버스에서 노래방 열렸다', 'W+big|{opp} 골키퍼, 공 줍다 퇴근', 'W+derby|{opp} 팬들, 오늘은 뒷문으로', 'W+comeback|지는 줄 알고 기사 미리 썼다가 지웠다', 'W+hat+hero|{hero}, 공에 사인해 달라는 줄 섰다',
        'D|본지 기자, 하품하다 턱 빠질 뻔', 'D+clean|골 본 사람 제보 바람', 'D+derby|더비인데 악수하고 헤어졌다',
        'L|감독 표정, 본지가 대신 전한다: “…”', 'L+home|관중석 탈출 행렬, 80분부터 시작', 'L+lrun|본지 운세 코너도 손 들었다', 'L+blown|이기는 기사 써 놨는데 어쩔 거냐', 'L+derby|내일 출근길이 두렵다']
    };
    Object.keys(dk).forEach(function (k) { if (DEKS[k]) DEKS[k] = DEKS[k].concat(dk[k]); });
  })();

  function leadFor(f, k) { try { var L = jget(LEADS,{}).list || []; for (var i = L.length - 1; i >= 0; i--) { var x = L[i]; if (x && x.date === f.date && (x.outlet === k || x.outlet === 'any') && x.head) return String(x.head).slice(0, 60); } } catch (e) { } return null; }
  function hl(f, k) {
    var own = leadFor(f, k), reading = k === 'daily' && pagesOf(f, k).length === 6;
    if (reading && own) {
      // Preserve an editor's headline. Only remove this fixture's score.
      own = own.replace(/(^|[^\d-])(\d+)\s*[-–:대]\s*(\d+)(?![\d-])(?:으?로)?/g, function (all, pre, a, b) {
        return (+a === f.gf && +b === f.ga || +a === f.ga && +b === f.gf) ? pre : all;
      }).replace(/^\s*[,·…]\s*|\s*[,·…]\s*$/g, '').replace(/\s+/g, ' ').trim();
    }
    if (own) return esc(own);
    var P = picker(f, 'h' + k), list = H[k] || H.daily;
    if (reading) list = list.filter(function (x) { return !/\{sc\}|\d-\d/.test(x); });
    if (k === 'pitch' && !tags(f).st) list = ['{sc}, 숫자로 다시 본 90분', '기록지로 읽는 {club}의 {sc}', '결과 뒤에 숨은 숫자들'];
    return fill(P(list), f);
  }

  // ══ pages ══
  var P = {};
  function dailyLead(f, cl) {
    var lead = [cl + jo(cl, '이', '가') + ' ' + dateKo(f.date).replace(/ .요일$/, '') + ' ' + (f.home ? '홈' : '원정') + '에서 ' + f.opp + wa(f.opp) + ' 맞붙어 ' + f.gf + '-' + f.ga + ro(String(f.ga)) + (f.res === 'W' ? ' 이겼다.' : f.res === 'L' ? ' 졌다.' : ' 비겼다.')];
    var gk2 = goalsKo(f); if (gk2.length) lead.push(gk2.join(', ') + jo(gk2[gk2.length - 1].replace(/\(.*\)$/, ''), '이', '가') + (gk2.length > 1 ? ' 차례로' : '') + ' 골망을 흔들었다.');
    if (f.att) lead.push(num(f.att) + '명의 관중이 경기장을 채웠다.');
    return lead;
  }
  BY.daily.kioskLead = function (d, idx) {
    var f = facts(d, idx);
    return f ? dailyLead(f, shortClub(f.club))[1] || '' : '';
  };
  // The score and all comparisons read from home to away. The recap follows our club.
  function dailyResult(f) {
    var cl = shortClub(f.club), home = f.home ? cl : f.opp, away = f.home ? f.opp : cl;
    var ev = goalsLine(f), star = f.star, nx = f.next;
    var where = f.home ? '홈에서 ' : '원정에서 ', opp = esc(f.opp);
    var result = where + opp + (f.res === 'W' ? jo(f.opp, '을', '를') + ' 꺾었다.' : f.res === 'L' ? '에 졌다.' : wa(f.opp) + ' 비겼다.');
    var ours = ev.filter(function (e) { return e.us; }).map(function (e) {
      return ko(e.n) + (e.m != null ? ' ' + e.m + '′' : '') + (e.og ? ' (상대 자책골)' : '');
    });
    var goals = ours.length ? ours.join(', ') + ' 득점.' : f.gf ? '우리 팀은 ' + f.gf + '골을 넣었다.' : f.ga ? '우리 팀은 득점하지 못했다.' : '두 팀 모두 골을 넣지 못했다.';
    if (star && star.r) goals += ' 팀 최고 평점은 ' + ko(star.n) + '(' + num(star.r, 1) + '점).';
    var next = f.pos ? '현재 리그 ' + esc(f.pos) + '위.' : '';
    if (nx && nx.opp && !nx.past) next += (next ? ' ' : '') + '다음은 ' + (nx.date ? esc(Y.md(nx.date)) + ' ' : '') + esc(nx.opp) + (nx.home == null ? '전.' : nx.home ? wa(nx.opp) + '의 홈 경기.' : ' 원정 경기.');
    if (!next) next = esc(f.comp || '경기') + ' · ' + dateKo(f.date) + '.';
    var note = !ev.ok ? (ev.length ? '일부 득점 기록만 남아 있다.' : '득점 기록이 남아 있지 않다.') : '';
    if (!ev.ok && f.ga) {
      var untimed = f.osc.filter(function (s) { return s.m == null; });
      if (untimed.length) note = opp + ' 득점 · ' + scorersTxt(untimed) + ' (시간 미상)';
    }
    return '<div class="ol-resultbar" aria-label="최종 점수 · 홈 팀 먼저"><span>' + esc(home) + '</span><strong>' + (f.home ? f.gf + ' – ' + f.ga : f.ga + ' – ' + f.gf) + '</strong><span>' + esc(away) + '</span></div>'
      + (note ? '<small class="ol-goalnote">' + note + '</small>' : '')
      + '<section class="ol-recap"><h3>세 줄 요약</h3><ol><li>' + result + '</li><li>' + goals + '</li><li>' + next + '</li></ol></section>';
  }
  // real-art-v1 (jacob 12-22 '내용이 너무없고 가짜같아' + '진짜 기사같았으면'): the 1면 story is the whole match report. Besides the
  //   story's own sections it says what this match's record holds and nothing else: how each goal came, the keeper's evening,
  //   the changes from the bench, the ratings behind the best man, the crowd and the run. No fact, no sentence.
  function dailyMore(f) {
    var pk = picker(f, 'dmore'), cl = shortClub(f.club), s = f.st || {}, X = { goal: [], def: [], men: [], tb: [] };
    var P = function (w, a, b) { return w + jo(w, a, b); }, r1 = function (v) { return num(v, 1); };
    var rows = f.rowsPos || f.rows || [], isDef = function (ps) { return /^(D\b|CB|LB|RB|SW|WB|LWB|RWB|DC|DL|DR)/i.test(String(ps || '')); };
    var posOf = function (n) { var x = rows.filter(function (y) { return sur(y.n) === sur(n); })[0]; return x ? x.pos : ''; };
    try { // how the goals came
      var ev = goalsLine(f), ours = ev.filter(function (e) { return e.us && !e.og && e.m != null; }), as = rows.filter(function (x) { return x.a > 0; });
      if (ours.length === 1 && f.gf === 1) {
        var g = ours[0], gn = sur(g.n), m = parseInt(g.m, 10), t = [];
        // goal-turn-v1 (PC 12-24 웨스트햄 2-1, ours at 70' from two down: '팽팽하던 경기는 70분 Iwata의 골로 기울었다'): what one goal did depends on the score before it
        var was = ev.filter(function (e) { return !e.us && e.m != null && parseInt(e.m, 10) < m; }).length, sure = f.ga === 0 || ev.filter(function (e) { return !e.us && e.m != null; }).length === f.ga;
        t.push(f.ga > 0 && (!sure || was > 0 || (f.res !== 'W' && m > 45)) ? (was === 1 && sure ? pk(['{m}분, {n} 골로 경기는 다시 원점이 됐다.', '{m}분 {n} 골이 균형을 맞췄다.'])
            : was > 1 && sure ? pk(['{m}분 {n} 골로 한 걸음 따라붙었다.', '{m}분, {n} 골이 추격의 불씨가 됐다.']) : pk(['{m}분 {n} 골이 나왔다.', '골은 {m}분에 나왔다. 주인공은 {n2}.']))
          : m <= 15 ? pk(['경기가 채 자리를 잡기도 전인 {m}분, {n} 골이 나왔다.', '휘슬이 울린 지 {m}분 만에 {n} 발끝에서 골이 터졌다.'])
          : m <= 45 ? pk(['전반 {m}분, {n} 골이 균형을 깼다.', '골은 전반 {m}분에 나왔다. 주인공은 {n2}.'])
          : m < 80 ? pk(['후반 들어 {m}분, {n} 골이 터졌다.', '팽팽하던 경기는 {m}분 {n} 골로 기울었다.'])
          : pk(['끝나 가던 {m}분, {n} 골이 승부를 갈랐다.', '{m}분, 모두가 무승부를 떠올릴 때 {n} 골이 나왔다.']));
        t[0] = t[0].replace('{m}', m).replace('{n2}', P(gn, '이었다', '였다').replace(/\.$/, '')).replace('{n}', gn + '의');
        if (isDef(posOf(g.n))) t.push(pk(['공격수가 아니라 수비수가 해결했다는 점이 눈에 띈다.', '수비수의 골이었다. 세트피스 한 번이 경기를 바꿨다.', '뒤를 지키던 선수가 앞에서 일을 냈다.']));
        if (as.length === 1 && sur(as[0].n) !== gn) t.push(pk(['도움은 {a}의 몫이었다.', '{a2} 마지막 패스를 넣어 줬다.']).replace('{a}', sur(as[0].n)).replace('{a2}', P(sur(as[0].n), '이', '가')));
        if (f.ga === 0 && f.res === 'W') t.push(m < 60 ? pk(['그 뒤 ' + (90 - m) + '분 남짓을 한 골로 버텼다.', '남은 시간은 길었고, ' + P(cl, '은', '는') + ' 그 한 골을 끝까지 들고 갔다.']) : pk(['남은 시간은 그 골을 지키는 데 썼다.']));
        X.goal.push(t.join(' '));
      } else if (ours.length >= 2) {
        var first = ours[0], last = ours[ours.length - 1], gap = parseInt(last.m, 10) - parseInt(first.m, 10);
        X.goal.push(P(cl, '은', '는') + ' ' + parseInt(first.m, 10) + '분 ' + sur(first.n) + '의 골로 문을 열었고, ' + parseInt(last.m, 10) + '분 ' + sur(last.n) + '의 골로 마침표를 찍었다.' + (gap <= 10 ? ' 두 골 사이는 ' + gap + '분에 불과했다.' : '')
          + (as.length ? ' 도움은 ' + as.slice(0, 3).map(function (x) { return sur(x.n) + (x.a > 1 ? ' ' + x.a + '개' : ''); }).join(', ') + '.' : ''));
      }
    } catch (e) { }
    try { // the other end
      var gk0 = rows.filter(function (x) { return !x.sb && /GK|골키퍼|GOALKEEPER/i.test(x.pos || ''); })[0] || f.gk;   // the keeper who started
      if (s.osh != null && s.osot != null && gk0) {
        var gkn = sur(gk0.n), saved = Math.max(0, s.osot - f.ga);
        if (f.ga === 0 && s.osot >= 2) X.def.push(pk(['{opp} 슈팅 {osh}개 가운데 골문으로 향한 것은 {osot}개였고, {gk} 그 전부를 막아 냈다.', '{opp2} {osh}번 슈팅했다. 골문 안으로 온 {osot}개는 모두 {gk3} 손에 걸렸다.'])
          .replace('{opp}', f.opp + '의').replace('{opp2}', P(f.opp, '은', '는')).replace('{osh}', s.osh).replace('{osot}', s.osot).replace('{gk}', P(gkn, '이', '가')).replace('{gk3}', gkn + '의')
          + (gk0.r ? ' ' + gkn + '의 평점은 ' + r1(gk0.r) + '.' : ''));
        else if (f.ga === 0) X.def.push(P(f.opp, '은', '는') + ' 슈팅 ' + s.osh + '개를 기록했지만 골문 안으로 향한 것은 ' + s.osot + '개뿐이었다. 수비진이 슈팅 자리를 내주지 않았다.');
        else if (saved >= 3) X.def.push(P(gkn, '은', '는') + ' 유효 슈팅 ' + s.osot + '개 가운데 ' + saved + '개를 막았다. ' + pk(['점수 차가 더 벌어지지 않은 이유다.', '골키퍼가 아니었다면 스코어는 달라졌을 것이다.']));
        if (s.sh != null && f.res === 'W' && s.osh >= s.sh + 5) X.def.push(pk(['슈팅 수만 보면 진 경기였다. 축구는 가끔 그렇게 끝난다.', '더 많이 두드린 쪽은 상대였다. 이긴 쪽은 ' + cl + '였다.', '숫자는 상대 편이었고 점수는 ' + cl + ' 편이었다.']));
        if (s.sh != null && f.res === 'L' && s.sh >= s.osh + 5) X.def.push(pk(['더 많이 두드리고도 졌다. 마무리가 문제였다.', '슈팅은 넉넉했다. 모자란 건 골뿐이었다.']));
      }
    } catch (e) { }
    try { // the bench
      var subs = rows.filter(function (x) { return x.sb && x.on != null; }).sort(function (a, b) { return a.on - b.on; });
      if (subs.length) {
        var by = {}, ord = []; subs.forEach(function (x) { var k = Math.round(x.on); if (!by[k]) { by[k] = []; ord.push(k); } by[k].push(sur(x.n)); });
        var cnt = ['', '한', '두', '세', '네', '다섯'], parts = ord.map(function (k, i) { var L = by[k];
          return L.length >= 3 ? k + '분에는 ' + L.join(', ') + ' ' + (cnt[L.length] || L.length) + ' 명이 한꺼번에 투입됐' : k + '분 ' + P(L.join(wa(L[0]) + ' '), '이', '가') + (i ? ' 들어갔' : ' 먼저 들어갔'); });
        var txt = parts.length > 1 ? parts.slice(0, -1).map(function (x) { return x + '고'; }).join(', ') + ', ' + parts[parts.length - 1] + '다.' : parts[0] + '다.';
        var lead = f.res === 'W' && f.gd === 1 ? pk(['벤치는 리드를 지키는 쪽으로 움직였다.', '교체 카드는 뒷문을 잠그는 데 쓰였다.', '감독은 교체로 시간을 벌었다.']) : f.res === 'L' ? pk(['벤치는 흐름을 바꾸려 했다.', '교체 카드를 일찍 꺼냈지만 점수는 움직이지 않았다.']) : pk(['교체는 ' + subs.length + '장을 썼다.', '벤치도 바쁘게 움직였다.']);
        var bs = subs.filter(function (x) { return x.m >= 10 && x.r; }).sort(function (a, b) { return b.r - a.r; })[0];
        X.men.push(lead + ' ' + txt + (bs && bs.r >= 7 ? ' 그중 ' + P(sur(bs.n), '이', '가') + ' 평점 ' + r1(bs.r) + ro(r1(bs.r)) + ' 가장 좋았다.' : ''));
      }
    } catch (e) { }
    try { // behind the best man
      var st = rows.filter(function (x) { return !x.sb && x.r; }).sort(function (a, b) { return b.r - a.r; });
      if (st.length >= 6) {
        var nx2 = st.slice(1, 3), low = st[st.length - 1], avg = st.reduce(function (a, x) { return a + x.r; }, 0) / st.length;
        X.men.push(sur(st[0].n) + ' 뒤로는 ' + nx2.map(function (x) { return sur(x.n) + '(' + r1(x.r) + ')'; }).join(', ') + jo(sur(nx2[nx2.length - 1].n), '이', '가') + ' 평점표 위쪽에 이름을 올렸다. 선발 11명의 평균 평점은 ' + r1(avg) + '.'
          + (low && low.r <= 6.5 ? ' ' + P(sur(low.n), '은', '는') + ' ' + r1(low.r) + '점으로 가장 낮았다.' : ''));
      }
    } catch (e) { }
    try { // the crowd and the run
      var t2 = [], rec = (f.d.recent || []).slice(f.idx, f.idx + 6).filter(function (g) { return g && g.res; });
      if (f.att) t2.push(f.home ? pk(['이날 홈구장에는 {a}명이 들어왔다.', '관중석에는 {a}명이 자리했다.', '{a}명의 홈 관중이 끝까지 자리를 지켰다.']).replace('{a}', num(f.att)) : '원정 경기에는 ' + num(f.att) + '명의 관중이 들어왔다.');
      if (rec.length >= 4) { var w = 0, dr = 0, l = 0; rec.forEach(function (g) { if (g.res === 'W') w++; else if (g.res === 'L') l++; else dr++; });
        t2.push('최근 ' + rec.length + '경기 성적은 ' + w + '승 ' + dr + '무 ' + l + '패' + (f.latest && f.winRun >= 2 ? ', 지금은 ' + f.winRun + '연승 중이다.' : f.latest && f.unb >= 4 ? ', ' + f.unb + '경기째 지지 않았다.' : '다.')); }
      if (f.latest && f.pos) { var or = (f.d.table || []).filter(function (r) { return r && r.team && Y.cleanName(r.team) === Y.cleanName(f.opp); })[0];
        if (or && +or.pos > 0 && f.res === 'W' && +or.pos <= f.pos - 3) t2.push('순위표에서 ' + (f.pos - or.pos) + '계단 위에 있던 ' + P(f.opp, '을', '를') + ' 잡은 승리다.');
        else if (or && +or.pos > 0 && f.res === 'L' && +or.pos >= f.pos + 3) t2.push('순위표에서 ' + (or.pos - f.pos) + '계단 아래 팀에 내준 승점이라 더 아프다.'); }
      if (t2.length) X.tb.push(t2.join(' '));
    } catch (e) { }
    return X;
  }
  function dailyStory(f, sto) {
    // A saved story can contain just the first four paragraphs of an AI article.
    // If the lead matches, print the complete piece without repeating those paragraphs.
    var ai = aiPiece(f);
    var X = dailyMore(f), goalX = X.goal.slice(), add = { flow: X.goal, num: X.def, pl: X.men, tb: X.tb }, HD = { num: '숫자로 본 90분', pl: '선수들', tb: '순위와 다음 경기' };
    var S = sto.sections.filter(function (x) { return /^(lead|flow|turn|num|pl|tb)$/.test(x.k) && x.p && x.p.some(function (q) { return String(q || '').trim(); }); }).map(function (x) { return add[x.k] && add[x.k].length ? { k: x.k, h: x.h, p: x.p.concat(add[x.k].splice(0)), o: x.p } : x; });
    ['num', 'pl', 'tb'].forEach(function (k) { if (add[k].length) S.push({ k: k, h: HD[k], p: add[k] }); });   // a fact with no section of its own still gets printed
    return S.map(function (x) {
      if (x.k === 'flow' && ai && ai.text) {
        var full = Y.aiParas ? Y.aiParas(ai.text) : String(ai.text).split(/\n+/);
        var prior = (x.o || x.p).join(' ').replace(/\s+/g, ' ').trim();
        if (String(ai.text).replace(/\s+/g, ' ').trim().indexOf(prior) === 0) return secHtml({ h: x.h, p: full.concat(goalX) });
        return secHtml(x) + secHtml({ h: ai.title || 'AI 기자의 시선', p: full });
      }
      return secHtml(x);
    }).join('');
  }
  P.daily = function (f) {
    var pk = picker(f, 1), cl = shortClub(f.club), R = REP.daily, star = f.star, worst = f.worst;
    var lead = dailyLead(f, cl);
    var p2 = [];
    if (f.st.sh != null) p2.push(cl + jo(cl, '은', '는') + ' 슈팅 ' + f.st.sh + '개로 상대(' + f.st.osh + '개)' + (f.st.sh > f.st.osh ? '보다 많이 때렸다.' : f.st.sh < f.st.osh ? '보다 적게 때렸다.' : '와 같았다.'));
    if (f.st.pos != null) p2.push('점유율은 ' + f.st.pos + '%였다.');
    p2.push(fr(pk(['W|흐름을 내주는 시간이 짧았고, 필요한 순간에 골이 나왔다.', 'W|경기 내내 주도권을 쥐고 있었다.', 'W|상대가 숨 돌릴 틈을 거의 주지 않았다.', 'W|전반에 잡은 리드를 끝까지 지켜 냈다.', 'W+clean|수비 라인은 90분 내내 한 번도 무너지지 않았다.', 'W+clean|{gk:은/는} 바쁘지 않았지만, 필요할 때 자리에 있었다.', 'W+late|경기는 마지막 몇 분에야 갈렸다.', 'W+late|무승부로 끝나는 듯하던 경기가 {min}분에 뒤집혔다.', 'W+comeback|먼저 실점했지만 서두르지 않았다.', 'W+comeback|선제골을 내준 뒤 오히려 경기가 풀렸다.', 'W+big|점수 차가 벌어진 뒤에도 공격의 고삐를 늦추지 않았다.', 'W+xgthief|내용만 보면 쉽지 않은 경기였지만, 결정력에서 앞섰다.', 'W+away|원정의 부담은 경기 초반에 이미 털어 냈다.', 'L|실점 뒤 흔들린 시간이 길었다.', 'L|기회는 있었지만 마무리가 따르지 않았다.', 'L|상대의 압박에 빌드업이 자주 끊겼다.', 'L|후반 들어 간격이 벌어지면서 공간을 내줬다.', 'L+big|한 번 무너진 수비는 끝내 정리되지 않았다.', 'L+big|실점이 이어지자 선수들의 발걸음도 무거워졌다.', 'L+xgrob|더 많은 기회를 만들고도 결과를 가져오지 못했다.', 'L+xgrob|슈팅 숫자에서는 앞섰지만 골문은 열리지 않았다.', 'L+late|버티던 경기가 막판 실점으로 무너졌다.', 'L+blown|앞서던 경기를 지키지 못했다.', 'L+clean|한 골 차, 그 한 골이 끝내 나오지 않았다.', 'D|두 팀 모두 결정적인 한 방이 모자랐다.', 'D|마지막 10분은 서로 조심스러웠다.', 'D|주도권은 여러 번 오갔지만 균형은 깨지지 않았다.', 'D|양 팀 모두 이길 기회와 질 위기를 한 번씩 넘겼다.', 'D+clean|골키퍼 두 명이 주인공인 경기였다.', 'D+clean|0의 균형은 끝내 깨지지 않았다.', 'D+xgrob|기회의 질은 우리 쪽이 더 좋았지만 마무리가 아쉬웠다.', 'D+blown|리드를 잡고도 지켜 내지 못했다.', 'D+comeback|끌려가던 경기를 따라잡은 것은 소득이다.']), f));
    var p3 = [];
    if (star) p3.push(sur(star.n) + jo(sur(star.n), '은', '는') + ' 평점 ' + num(star.r, 1) + ro(num(star.r, 1)) + ' 이날 가장 높은 점수를 받았다.' + (star.line ? ' ' + star.line : ''));
    if (worst && worst.r < 6.5) p3.push('반면 ' + sur(worst.n) + '(' + num(worst.r, 1) + ')' + jo(sur(worst.n), '은', '는') + ' 아쉬움을 남겼다.');
    if (f.next) p3.push(cl + jo(cl, '은', '는') + ' ' + (f.next.past ? '이어 ' : '') + Y.md(f.next.date) + ' ' + f.next.opp + (f.next.past ? (f.next.home ? jo(f.next.opp, '을', '를') + ' 홈에서 만났다.' : ' 원정을 떠났다.') : f.next.home ? jo(f.next.opp, '을', '를') + ' 홈으로 불러들인다.' : ' 원정을 떠난다.'));
    var quote = fr(pk(['W|“선수들이 약속한 대로 뛰었다.”', 'W|“오늘 같은 집중력이면 누구와도 해볼 만하다.”', 'W|“준비한 것이 그대로 나왔다. 선수들에게 고맙다.”', 'W|“승점 3을 가져왔다. 오늘은 그걸로 충분하다.”', 'W|“아직 고칠 점이 많다. 그래도 이긴 날은 즐기겠다.”', 'W+clean|“무실점이 가장 기쁘다. 뒤에서 다 함께 막아 냈다.”', 'W+late|“끝까지 믿었다. 선수들도 그랬다.”', 'W+comeback|“먼저 맞고도 흔들리지 않은 게 오늘의 수확이다.”', 'W+big|“점수 차보다 경기 내용이 더 마음에 든다.”', 'W+multi|“{hero}? 오늘은 따로 말이 필요 없다.”', 'W+wrun|“연승은 신경 쓰지 않는다. 다음 경기만 본다.”', 'L|“결과는 받아들인다. 다음 경기가 중요하다.”', 'L|“오늘은 우리가 부족했다.”', 'L|“변명하지 않겠다. 다시 준비하겠다.”', 'L|“선수들 탓이 아니다. 내가 더 잘했어야 했다.”', 'L+big|“팬들에게 미안하다. 이런 경기는 다시 없어야 한다.”', 'L+xgrob|“기회는 충분했다. 넣지 못하면 이길 수 없다.”', 'L+late|“90분을 잘 버텼는데 마지막이 아쉽다.”', 'L+lrun|“지금은 고개를 들어야 할 때다.”', 'D|“승점 1도 소중하다.”', 'D|“이길 수 있었던 경기라 아쉽다.”', 'D|“지지 않은 것에 의미를 두겠다.”', 'D|“두 팀 다 최선을 다했다. 공정한 결과다.”', 'D+clean|“무실점은 좋다. 골은 다음 경기에서 넣으면 된다.”', 'D+blown|“리드를 지키지 못한 건 반성할 부분이다.”', 'D+away|“원정 승점 1, 나쁘지 않다.”']), f);
    var read = pagesOf(f, 'daily').length === 6;
    var aq = aiQuote(f, read); if (aq) quote = '“' + aq + '”'; var pq = pressQuote(f, read); if (pq) quote = '“' + pq + '”';
    var ratings = f.rows.slice(0, 11), sto = f.latest || !f.fz ? storyOf(f) : null;
    var ears = '<div class="ol-ear"><small>오늘의 숫자</small><b>' + (f.st.sh != null ? f.st.sh : f.gf) + '</b><span>' + (f.st.sh != null ? '우리 슈팅 수' : '넣은 골') + '</span></div>';
    var earR = f.next ? '<div class="ol-ear r"><small>다음 경기</small><b>' + esc(f.next.opp) + ' (' + (f.next.home ? '홈' : '원정') + ')</b><span>' + esc(Y.md(f.next.date)) + '</span></div>' : '<div class="ol-ear r"><small>경기</small><b>' + esc(f.comp || '') + '</b><span>' + esc(Y.md(f.date)) + '</span></div>';
    var heroN = f.hero, sameN = function (n) { return !n || !heroN || n === heroN || sur(n) === sur(heroN); }, secondN = (f.sc.filter(function (s) { return !sameN(s.n); })[0] || {}).n || ((f.rows.filter(function (r) { return !sameN(r.n); })[0] || {}).n) || null;   // kit-two-v1 (PC: two 'ADAMS 45' shirts when scorer = star under another name form)
    if (read) {
      var article = sto ? dailyStory(f, sto) : secHtml({ p: [lead, p2, p3].map(function (a) { return a.join(' '); }).filter(Boolean) }) + (function (X) { return secHtml({ p: X.goal.concat(X.def, X.men, X.tb) }); })(dailyMore(f));
      // thin-1-v1 (PC 12-22 웨스트햄 0-1: a two-sentence story left ~60% of 1면 empty): a short story reads in one column,
      //   with the uniforms and the match numbers under it; the side keeps the score, 세 줄 요약 and the quote.
      var fig = (heroN ? '<figure class="ol-uniforms">' + olStamp(f) + '<img src="' + kitOf(f, heroN) + '" alt="' + ko(heroN) + ' 유니폼">'
        + (secondN ? '<img src="' + kitOf(f, secondN) + '" alt="' + ko(secondN) + ' 유니폼">' : '')
        + '<figcaption class="ol-cap"><b>' + ko(heroN) + '</b> ' + (f.multiN >= 2 ? '이날 ' + f.multiN + '골' : '이날 팀에서 가장 빛난 선수') + '.'
        + (f.sg(heroN) ? ' 시즌 ' + f.sg(heroN) + '골.' : '') + ' <i>그래픽 · 야고비</i></figcaption></figure>' : '');
      var short = String(article).replace(/<[^>]+>/g, '').replace(/\s+/g, '').length < 420;
      return '<article class="ol-daily ol-result ol-v2">' + heroV2(f, hl(f, 'daily'), fill(pk(DEKS.daily), f), heroN)
        + '<div class="ol-npg' + (short ? ' ol-short' : '') + '"><div class="ol-npm">'   // news-cols-v1 (jacob 12-22 '1면 2면 신문처럼'): text column + side column
        + '<div class="ol-by"><span><b>' + R[0] + '</b> ' + R[1] + (f.home ? ' · ' + esc(cl) + ' 홈구장에서' : '') + '</span></div>'
        + '<div class="ol-body ol-rep">' + article + '</div>' + (short ? fig + dailyStats(f, '숫자로 본 90분') : '') + '</div><div class="ol-nps">' + dailyResult(f)
        + '<blockquote class="ol-npq">' + esc(quote) + '<cite>' + (pq ? '경기 뒤 기자회견 · 감독' : '경기 뒤 감독') + '</cite></blockquote>'
        + goalTlV2(f) + (short ? '' : fig) + '</div></div>' + rateStripV2(f)
        + foot(f, '글 · ' + R[0] + ' ' + R[1]) + '</article>';
    }
    return '<div class="ol-daily">'
      + '<header class="ol-mast">' + ears + '<div class="ol-title"><h1>' + (EN ? 'FM Sports Daily' : 'FM 스포츠 데일리') + '</h1><div class="ol-dl">' + dateKo(f.date) + ' <i>·</i> 축구 전문 일간 <i>·</i> ' + esc(f.comp || '') + '</div></div>' + earR + '</header>'
      + '<div class="ol-secbar"><b>' + esc(f.comp || '축구') + '</b><span>경기 리포트</span><em>' + scoreLine(f) + '</em></div>'
      + '<div class="ol-grid"><article class="ol-lead"><h2>' + hl(f, 'daily') + '</h2><p class="ol-stand">' + fill(pk(DEKS.daily), f) + '</p>'
      + '<div class="ol-by">' + ini(R[0]) + '<span><b>' + R[0] + '</b> ' + R[1] + (f.home ? ' · ' + esc(shortClub(f.club)) + ' 홈구장에서' : '') + '</span></div>'
      + '<figure class="ol-hero">' + olStamp(f) + '<div class="ol-kit">' + (heroN ? '<img src="' + kitOf(f, heroN) + '" alt="">' : '') + (secondN ? '<img class="b" src="' + kitOf(f, secondN) + '" alt="">' : '') + '</div><div class="ol-heroscore"><small>최종 스코어 · 홈 먼저</small>' + hsRows(f) + '<span>' + (scorersTxt(f.sc) || '득점 기록 없음') + (f.osc.length ? '<br>' + esc(f.opp) + ' ' + scorersTxt(f.osc) : '') + '</span></div></figure>'
      + (heroN ? '<p class="ol-cap"><b>' + ko(heroN) + '</b> ' + (f.multiN >= 2 ? '이날 ' + f.multiN + '골' : '이날 팀에서 가장 빛난 선수') + '.' + (f.sg(heroN) ? ' 시즌 ' + f.sg(heroN) + '골.' : '') + ' <i>그래픽 · 야고비</i></p>' : '')
      + (sto ? '<div class="ol-body ol-rep">' + sto.sections.filter(function (x) { return /^(lead|flow|turn)$/.test(x.k); }).map(function (x) { return x.k === 'lead' ? '<p class="ol-dc">' + esc(x.p.join(' ')) + '</p>' : secHtml(x); }).join('')
          + '<blockquote>' + esc(quote) + '<cite>' + (pq ? '경기 뒤 기자회견 · 감독' : '경기 뒤 감독') + '</cite></blockquote>'
          + (sto.sections.some(function (x) { return /^(num|pl|tb)$/.test(x.k); }) ? '<p class="ol-jump">숫자 · 선수 · 순위는 2면에 이어집니다 ▶</p>' : '') + '</div></article>'
        : '<div class="ol-body"><p class="ol-dc">' + esc(lead.join(' ')) + '</p><p>' + esc(p2.join(' ')) + '</p><blockquote>' + esc(quote) + '<cite>' + (pq ? '경기 뒤 기자회견 · 감독' : '경기 뒤 감독') + '</cite></blockquote><p>' + esc(p3.join(' ')) + '</p></div></article>')
      + dailySide(f, ratings)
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
    if (f.sc.length) story.push(goalsKo(f).join(', ') + '. ' + pk(['상대 수비진은 끝내 해답을 찾지 못했다.', '관중석은 그때마다 들썩였다.', '골망이 흔들릴 때마다 원정석은 조용해졌다.', '그 순간 경기장 지붕이 날아갈 뻔했다.']));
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
    return '<div class="ol-whistle"><header><div class="ol-wlogo' + (EN ? ' en' : '') + '">' + (EN ? '<em>Daily</em>WHISTLE' : '<em>데일리</em>휘슬') + '</div><div class="ol-wsec">' + (EN ? 'SPORT' : '스포츠') + '</div>'
      + '<div class="ol-wpuff y"><small>INSIDE</small><b>' + esc(pk(['영웅과 역적 · 2면', '독자 투표 · 3면', '휘슬 말말말 · 3면'])) + '</b></div><div class="ol-wpuff k"><small>오늘의 한마디</small><b>' + esc(fill(pk(['W|“{hero} 없었으면 어쩔 뻔”', 'W|“이 맛에 축구 본다”', 'L|“다음엔 갚는다”', 'L|“환불 되나요?”', 'D|“애매하다, 정말”', '“사실 확인: 대충”']), f)) + '</b></div>'
      + '<div class="ol-wprice"><b>공짜!</b><small>0 Y코인</small></div></header>'
      + '<div class="ol-wband"><span class="wcmp">' + esc(f.comp || '') + '</span><span class="tm">' + L[0][2] + esc(L[0][0]) + '</span><b>' + L[0][1] + '</b><b>' + L[1][1] + '</b><span class="tm r">' + esc(L[1][0]) + L[1][2] + '</span><span class="wcmp r">전원 평점 · 2면</span></div>'
      + '<div class="ol-wmain"><aside class="ol-wside">' + side.map(function (s) { return '<div><small>' + esc(s[0]) + '</small><b>' + esc(s[1]) + '</b>' + (s[2] ? '<span>' + esc(s[2]) + '</span>' : '') + '</div>'; }).join('') + '</aside>'
      + '<div class="ol-wpic">' + (heroN ? '<img src="' + kitOf(f, heroN) + '" alt="">' + (f.sg(heroN) ? '<span class="ol-bur">시즌<br>' + f.sg(heroN) + '골!</span>' : '') : '') + '<div class="ol-wtx"><div class="ol-wex">' + (f.res === 'W' ? '독점' : f.res === 'L' ? '충격' : '현장') + '</div><h2>' + hh + '</h2><p class="ol-wdek">' + fill(pk(DEKS.whistle), f) + '</p></div></div></div>'
      + '<div class="ol-wrow"><div class="ol-wstory"><p class="ol-wby">' + R[0] + ' 기자 · ' + R[1] + '</p><p>' + esc(story.filter(Boolean).join(' ')) + '</p></div>'
      + (f.star ? '<div class="ol-wstar"><small>★ 휘슬 스타맨</small><img src="' + (f.gk && f.gk.n === f.star.n ? gkKit(f, f.star.n) : kitOf(f, f.star.n)) + '" alt=""><b>' + ko(f.star.n) + ' ' + num(f.star.r, 1) + '</b><span>' + esc(pk(ws[Math.max(4, Math.min(10, Math.round(f.star.r)))])) + '</span></div>' : '')
      + '<div class="ol-wjump">휘슬 전원 평점 · 영웅과 역적 ▶ <b>2면</b></div></div>'
      + '<div class="ol-wfoot"><span>' + esc(pk(['▶ 오늘의 영웅과 역적 · 2면', '▶ 골! 골! 골! 다시 보기 · 2면'])) + '</span><span>' + esc(pk(['▶ 독자 투표: 오늘 최고는? · 3면', '▶ 휘슬 낚시 투표 · 3면', '▶ 휘슬 말말말 · 3면'])) + '</span><i class="ol-bc"></i></div>'
      + foot(f, '글 · ' + R[0] + ' 기자') + '</div>';
  };
  // 선데이 라커룸: every story starts from something the game shows, and says what it is; the rest is a light invention.
  // Never: love life, family, health, crime, money troubles.
  P.locker = function (f) {
    var pk = picker(f, 3), d = f.d, sq = (d.squad || []).filter(function (p) { return p && p.name; }), R = REP.locker, heroN = f.hero;
    var MO = { Superb: ['최고', 96], 'Very Good': ['아주 좋음', 84], Good: ['좋음', 72], Okay: ['보통', 52], Poor: ['나쁨', 30], 'Very Poor': ['아주 나쁨', 16], Abysmal: ['최악', 8] };
    var heroP = heroN ? sq.filter(function (p) { return sur(p.name) === sur(heroN); })[0] : null, hm = heroP && MO[heroP.morale] ? MO[heroP.morale][0] : null;
    var hw = heroN ? ['득점 ' + (f.multiN || 1), hm ? '기분 ‘' + hm + '’' : null] : [];
    var lead = f.res === 'W' && heroN ? [{ h: (f.multi ? '멀티골' : f.sc.some(function (x) { return sur(x.n) === sur(heroN); }) ? '골 넣은' : '승리') + ' 다음 날 ' + sur(heroN) + ', <span>새 축구화</span> 샀다?', why: hw, made: '축구화 쇼핑' }, { h: sur(heroN) + ', 훈련장에 <span>노래 부르며</span> 출근?', why: hw, made: '노래' }, { h: sur(heroN) + ', 골 세리머니 <span>거울 앞 연습</span> 포착?', why: hw, made: '거울 연습' }, { h: sur(heroN) + ' 라커에 <span>사인 요청 쪽지</span> 수북?', why: hw, made: '쪽지' }, { h: '동료들 “' + sur(heroN) + ', 오늘 <span>밥값 낸다</span>더라”', why: hw, made: '밥값' }]
      : f.res === 'L' ? [{ h: '패배 다음 날 라커룸, <span>한숨 37번</span>', why: [f.opp + '전 패배'], made: '한숨 횟수' }, { h: '버스 안 2시간, <span>아무도 말이 없었다</span>?', why: [f.opp + '전 패배'], made: '버스 안 분위기' }, { h: '패배 후 훈련장, <span>음악 금지령</span>?', why: [f.opp + '전 패배'], made: '음악 금지령' }, { h: '감독실 <span>새벽 불빛</span>… 영상만 네 번?', why: [f.opp + '전 패배'], made: '영상 횟수' }]
      : [{ h: '무승부 다음 날, 선수단 <span>매점 회의</span>?', why: [f.opp + '전 무승부'], made: '매점 회의' }, { h: '승점 1의 밤, <span>단체 사진</span>은 반만 웃었다?', why: [f.opp + '전 무승부'], made: '사진 표정' }, { h: '무승부 후 라커룸, <span>가위바위보</span>로 선곡?', why: [f.opp + '전 무승부'], made: '가위바위보' }];
    var L = lead[+pk(lead.map(function (x, i) { return String(i); }))] || lead[0];
    // short ones: morale, contract, age, a new arrival, the bench
    var gs = gossipItems(f).slice(0, 4).map(function (x) { return { f: x.why, t: x.t }; });
    var ktz = fr(pk(['다음 호 예고: 훈련장 매점 인기 메뉴 단독 입수', '다음 호 예고: 제일 늦게 출근하는 선수는?', '다음 호 예고: {next}전 앞둔 라커룸 플레이리스트', '다음 호 예고: 라커룸 화이트보드 낙서 공개']), f);

    var mood = sq.filter(function (p) { return MO[p.morale] && (p.minutes || 0) > 0; }).sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); }).slice(0, 5);
    return '<div class="ol-locker"><header class="ol-kmast"><div class="ol-klogo' + (EN ? ' en' : '') + '"><small>' + (EN ? 'THE SUNDAY' : 'SUNDAY') + '</small>' + (EN ? 'LOCKER ROOM' : '라커룸') + '</div><div class="ol-kmtx"><b>선수들이 문 닫고 하는 이야기</b><span>' + (/[토일]요일$/.test(dateKo(f.date)) ? '주말판' : '주중 특별판') + ' · ' + dateKo(f.date) + '</span></div>' + '<div class="ol-ktease"><span>' + esc(ktz) + '</span></div>' + '</header>'
      + '<div class="ol-kmain"><div><div class="ol-ktags"><span class="ex">단독 포착</span><span class="made">상상 기사</span></div><h2>' + L.h.replace(/[^<>]+(?=<|$)/g, function (s) { return esc(s); }).replace(/&lt;(\/?)span&gt;/g, '<$1span>') + '</h2>'
      + '<p class="ol-kdek">' + scoreLine(f) + ' · ' + esc(pk(['측근 “원래 저런 사람 아니다”', '구단 “노코멘트”', '동료들 “우리도 궁금하다”', '훈련장 관계자 “처음 보는 모습”', '구단 홍보팀 “확인해 줄 수 없다”', '라커룸 청소 담당 “나는 아무것도 못 봤다”', '본지 “확인 중… 아마도”', '팬들 “그럴 줄 알았다”'])) + '</p>'
      + '<div class="ol-kby">' + ini(R[0], '#b0124f') + '<span><b>' + R[0] + '</b> ' + R[1] + ' · “벽에도 귀가 있다”</span></div>'
      + '<div class="ol-kbody"><p>' + esc(pk(['본지 라커룸 취재팀에 따르면 이 이야기는 아주 작은 단서에서 시작됐다.', '라커룸 문틈으로 들려온 이야기다(본지 상상).', '훈련장 주차장에서 시작된 소문이다(본지 상상).', '구단 매점 아주머니의 한마디에서 이 취재는 시작됐다(본지 상상).', '이 기사는 사실 반, 상상 반이다. 어느 쪽이 반인지는 독자의 몫이다.', '본지 기자는 이번 주에도 훈련장 담장 밖에 있었다.'])) + ' ' + esc(fr(pk(['W|이긴 날의 라커룸은 언제나 시끄럽다. 음악 선곡권을 두고 작은 다툼이 있었다는 후문이다(본지 상상).', 'W|샤워실에서 응원가가 세 번 연속 울려 퍼졌다고 한다(본지 상상).', 'W|누군가 화이트보드에 오늘 스코어를 크게 적어 두었다는 후문이다(본지 상상).', 'W+clean|수비진은 무실점 기념으로 서로 하이파이브를 50번 했다고 한다(본지 상상).', 'W+late|막판 골 장면을 라커룸 TV로 열 번 돌려 봤다는 후문이다(본지 상상).', 'W+multi|{hero}의 라커 앞에는 동료들이 붙인 포스트잇이 가득했다고 한다(본지 상상).', 'L|진 날의 라커룸은 조용했다. 누군가 조용히 음악을 껐다고 한다(본지 상상).', 'L|라커룸 간식 바구니가 하나도 줄지 않았다는 후문이다(본지 상상).', 'L|선수들은 평소보다 10분 일찍 짐을 쌌다고 한다(본지 상상).', 'L+big|감독은 화이트보드 앞에서 한참 동안 서 있었다고 한다(본지 상상).', 'D|비긴 날의 라커룸은 애매했다. 웃어야 할지 말아야 할지 모두 눈치만 봤다(본지 상상).', 'D|음악은 켜졌는데 볼륨은 절반이었다는 후문이다(본지 상상).', 'D+clean|0-0 다음 날, 공격진은 슈팅 연습을 한 시간 더 했다고 한다(본지 상상).']), f)) + '</p></div>'
      + '<div class="ol-why"><b>이 기사의 근거</b>' + L.why.filter(Boolean).map(function (w) { return '<span class="ok">✔ ' + esc(w) + '</span>'; }).join('') + '<span class="no">✎ ' + esc(L.made) + ' = 지어냄</span></div></div>'
      + '<div><figure class="ol-kpic">' + (heroN ? '<img src="' + kitOf(f, heroN) + '" alt="">' : '') + (hm ? '<span class="ol-kstamp">기분<br>' + esc(hm) + '</span>' : '') + '<figcaption>' + (heroN ? '▲ 오늘 라커룸의 주인공 ' + ko(heroN) : '▲ 오늘의 라커룸') + '</figcaption></figure>'
      + '</div></div>'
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
    var okN = C.filter(function (c) { return c[0] === 'ok'; }).length, hmN = C.filter(function (c) { return c[0] === 'hm'; }).length, acc = Math.round((okN + hmN * 0.5) / C.length * 100);
    var names = ['@' + cl + '없인못살아', '@렉카감별사', '@원정석토박이', '@전술충', '@치킨먹으며봄', '@3년째시즌권'];
    var cm = [fr(pk(['W|{hero} 폼 미쳤네 ㄹㅇ', 'W|오늘 경기 보고 소리 질렀다', 'W|이 맛에 응원한다', 'W+big|스코어 실화냐 ㅋㅋㅋ', 'W+late|막판에 심장 떨어지는 줄', 'W+clean|수비 오늘 벽이었다', 'L|이건 좀… 할 말이 없다', 'L|다음 경기는 이기자 제발', 'L|오늘은 그냥 잊자', 'L+big|채널 접고 싶어지는 스코어', 'D|이걸 비기네 ㅋㅋ', 'D|무승부도 소중하다', 'D|이길 수 있었는데 아깝다']), f), pk(['제목 또 오바하네 ㅋㅋ', '썸네일 보고 들어왔다가 팩트체크 보고 감', '렉카 형 오늘도 출근 ㅋㅋ', '제목이 경기보다 재밌음']), fr(pk(['{opp} 팬인데 오늘은 인정', '{opp} 원정 가 본 사람?', '{opp} 팬 여기 모여라', 'W|{opp} 팬들 조용하네 ㅋㅋ', 'L|{opp} 팬입니다 꿀잼 ㅎ']), f), pk(['감독님 이거 보고 계시죠?', '전술 분석 영상도 올려 주세요', '하이라이트는 언제 올라옴?', '다음 경기도 라이브 해 주세요', '구독 눌렀습니다'])];
    return '<div class="ol-offside"><header><div class="ol-ologo"><i>▶</i>OFFSIDE<b>TV</b></div><div class="ol-och"><b>오프사이드 TV</b><span>구독자 38.2만명 · “가장 빠른 축구 소식(정확도는 별도)”</span></div><span class="ol-osub">구독중</span></header>'
      + '<div class="ol-omain"><div><div class="ol-thumb">' + (heroN ? '<img src="' + kitOf(f, heroN) + '" alt="">' : '') + '<div class="tt">' + esc(cl) + '<br><span>' + esc(f.res === 'W' ? '지금 난리남' : f.res === 'L' ? '큰일 났다' : '이게 맞냐') + '</span></div><span class="cap">' + f.gf + '-' + f.ga + '<br>실화?</span><span class="dur">' + (6 + f.seed % 6) + ':' + ('0' + (f.seed % 60)).slice(-2) + '</span><div class="prog"><i></i></div></div>'
      + '<h2>[속보] ' + h + ' (' + scoreLine(f) + ' 반응 총정리)</h2><div class="ol-ometa"><span>조회수 ' + views + '.' + (f.seed % 10) + '만회 · 3시간 전</span><span class="b">👍 ' + likes.toFixed(1) + '천</span><span class="b">👎</span><span class="b">공유</span></div>' + '<div class="ol-ocm"><h5>댓글 ' + (100 + f.seed % 600) + '개 <small>인기순</small></h5><div class="g">' + cm.map(function (t, i) { return '<div class="c">' + ini(names[(f.seed + i) % names.length].charAt(1), ['#c8102e', '#475569', '#0f766e', '#7c3aed'][i]) + '<div><b>' + esc(names[(f.seed + i) % names.length]) + (i === 0 ? ' <u>고정</u>' : '') + '</b><p>' + esc(t) + '</p><small>👍 ' + ((f.seed * (i + 3)) % 2000 + 100) + '</small></div></div>'; }).join('') + '</div></div>' + '</div>'
      + '<div><aside class="ol-fact"><h5><span>야고비 팩트체크</span><small>영상 속 주장, 경기 기록이랑 맞나?</small></h5>' + C.map(function (c) { return '<div class="f fc-' + c[0] + '"><em>' + ({ ok: '팩트', hm: '반반', no: '과장' })[c[0]] + '</em><div><b>' + esc(c[1]) + '</b><span>' + esc(c[2]) + '</span></div></div>'; }).join('')
      + '<div class="ol-meter"><span>이 영상 정확도</span><div><i style="width:' + acc + '%"></i></div><b>' + acc + '%</b></div></aside>'
      + '</div></div>'
      + '<div class="ol-foot"><span>채널 · 영상 · 댓글은 모두 지어낸 거예요. 팩트체크만 야고비 경기 기록 그대로예요.</span></div></div>';
  };
  P.pitch = function (f) {
    var pk = picker(f, 5), s = f.st, cl = shortClub(f.club), R = REP.pitch;
    var txt = [];
    if (s.xg != null && s.oxg != null) { var dx = f.gf - s.xg; txt.push(cl + '의 기대 득점은 ' + num(s.xg, 2) + ', 실제 골은 ' + f.gf + '. ' + (Math.abs(dx) < 0.4 ? '기대한 만큼 넣었다.' : dx > 0 ? '기대보다 ' + num(dx, 1) + '골 더 넣었다. 결정력이 빛났다.' : '기대보다 ' + num(-dx, 1) + '골 덜 넣었다. 마무리가 숙제다.')); txt.push('상대의 기대 득점은 ' + num(s.oxg, 2) + ', 실제 골은 ' + f.ga + '. ' + (f.ga - s.oxg > 0.6 ? '허용한 골이 기대보다 많았다.' : s.oxg - f.ga > 0.6 ? '수비가 기대 이상으로 막았다.' : '수비는 기대만큼 막았다.')); }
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
    return '<div class="ol-pitch"><header><b' + (EN ? ' class="en"' : '') + '>' + (EN ? 'INSIDE PITCH' : '인사이드 피치') + '</b><span>숫자로 보는 축구 · ' + esc(Y.md(f.date)) + '</span><nav><span class="on">경기 분석</span><span>선수</span><span>전술</span><span>순위</span></nav></header>'
      + '<div class="ol-pg"><article><div class="k">경기 분석 · ' + scoreLine(f) + '</div><h2>' + hl(f, 'pitch') + '</h2><p class="st">' + esc(pk(['결과 뒤에 숨은 숫자를 하나씩 꺼내 본다.', '스코어만으로는 보이지 않는 90분을 숫자로 다시 그린다.', '기대 득점, 슈팅, 점유율. 숫자는 무엇을 말하나.', '이긴 이유와 진 이유는 대개 숫자 어딘가에 있다.', 'xgthief|기대 득점은 상대가 앞섰다. 그런데 이겼다. 왜일까.', 'xgrob|기대 득점은 우리가 앞섰다. 그런데 결과는 달랐다.'])) + '</p>'
      + '<div class="ol-pby">' + ini(R[0], '#2a261f') + '<b>' + R[0] + '</b><span>' + R[1] + ' · 읽는 데 3분</span></div>'
      + (s.xg != null && s.oxg != null ? '<div class="ol-xgbar"><div class="a" style="flex:' + Math.max(0.15, s.xg) + '"><b>' + num(s.xg, 2) + '</b><span>' + esc(cl) + '</span></div><div class="o" style="flex:' + Math.max(0.15, s.oxg) + '"><b>' + num(s.oxg, 2) + '</b><span>' + esc(f.opp) + '</span></div></div><p class="cap">기대 득점 몫 · 막대 길이 = 기대 득점</p>' : '')
      + '<p class="tx">' + esc(txt.join(' ')) + '</p>'
      + '<p class="ol-pjump">선수별 기대 득점 · 전원 기록 ▶ <b>2면</b></p>'
      + '</article>'
      + '<aside>' + (s.sh != null ? '<div class="ol-pbx"><h5>' + esc(cl) + ' · ' + esc(f.opp) + '</h5>' + mirror([['기대 득점', s.xg, s.oxg, s.xg != null ? num(s.xg, 2) : '', s.oxg != null ? num(s.oxg, 2) : ''], ['슈팅', s.sh, s.osh], ['유효 슈팅', s.sot, s.osot], ['만든 기회', s.cc, s.occ], ['점유율', s.pos, s.opos, s.pos + '%', s.opos + '%'], ['패스 성공', s.pass, s.opass, s.pass + '%', s.opass + '%'], ['코너킥', s.cor, s.ocor]]) + '</div>' : '')
      + (tiles.length ? '<div class="nums">' + tiles.map(function (t) { return '<div><small>' + esc(t[0]) + '</small><b>' + esc(t[1]) + '</b><em>' + esc(t[2]) + '</em></div>'; }).join('') + '</div>' : '')
      + (false ? '<div class="top3"><h5>평점 상위 3</h5>' + top.map(function (x) { return '<div><img src="' + kit('', '', '#3a342b', '#d9cdb0') + '" alt=""><span>' + ko(x.n) + '<small>' + esc(fmtPos642(x.pos) || '') + (x.g ? ' · ' + x.g + '골' : '') + (x.a ? ' · 도움 ' + x.a : '') + '</small></span><em>' + num(x.r, 1) + '</em></div>'; }).join('') + '</div>' : '') + '</aside></div>'
      + foot(f, '글 · ' + R[0] + ' ' + R[1] + ' · 야고비 경기 통계 기반') + '</div>';
  };
  P.chron = function (f) {
    var pk = picker(f, 6), cl = shortClub(f.club), R = REP.chron, heroN = f.hero || (f.star && f.star.n);
    var body = [fr(pk(['W|{opp}? 솔직히 잘 기억나지 않는다. 우리 {club:은/는} 오늘도 {gf}골을 넣었고, 마음만 먹었으면 더 넣을 수 있었다.', 'W|이게 바로 {club}다. 의심했던 사람들은 오늘 경기를 다시 보길 바란다.', 'W|{sc}. 숫자가 모든 걸 말해 준다. 본지는 덧붙일 말이 별로 없다.', 'W+big|{opp:은/는} 오늘 경기장에 왜 왔을까. 본지는 진심으로 궁금하다.', 'W+late|끝까지 포기하지 않는 팀, 그게 {club}다. {min}분, 그 순간 경기장이 터졌다.', 'W+comeback|먼저 맞았다. 그래서 어쨌다는 건가. 우리는 뒤집는 팀이다.', 'W+clean|{gk:이/가} 지키는 골문은 오늘도 잠겨 있었다.', 'W+derby|더비는 원래 이렇게 이기는 거다. 오늘 밤 이 도시는 우리 색깔이다.', 'L|오늘 결과는 받아들이기 어렵다. 하지만 우리는 안다. 이건 {club}의 진짜 모습이 아니다.', 'L|한 경기 졌다고 세상이 끝나지 않는다. 본지는 흔들리지 않는다.', 'L|결과는 졌다. 하지만 노래는 우리가 이겼다.', 'L+xgrob|기회는 우리가 더 많았다. 축구가 늘 공정한 건 아니다.', 'L+big|오늘은 그냥 없던 일로 하자. 본지는 이 경기를 기록에서 지우기로 했다(못 지운다).', 'D+away|승점 1. 원정에서 가져온 값진 결과다.', 'D+!away|승점 1. 안방이라 아쉽지만, 그래도 진 건 아니다.', 'D|{club:은/는} 오늘도 지지 않았다. 그게 중요하다.', 'D+xgrob|더 많이 찼다. 더 많이 원했다. 공이 안 들어갔을 뿐이다.', 'D+clean|무실점 무승부. 수비는 칭찬받아야 한다. 공격은… 다음 주에 이야기하자.']), f), fr(pk(['W|{hero:은/는} 월드클래스다. 이 팀을 의심했던 사람들의 사과를 본지는 정중히 기다린다.', 'W|다음 상대 {next}에게 전한다. 오늘 경기를 꼭 보길 바란다.', 'W|라이벌 팬들은 오늘 밤 조용히 잠들 것이다.', 'W|본지는 이번 주 내내 오늘 경기 이야기만 할 예정이다.', 'W+top4|이 순위, 익숙해지자. 우리 자리다.', 'W+wrun|{wrun}연승. 본지 편집장은 이 숫자를 사무실 벽에 붙였다.', 'L|심판의 휘슬, 미끄러운 잔디, 그리고 {opp}의 운. 다음 경기에서 모두 갚아 주면 된다.', 'L|다음 상대 {next}, 오늘 화풀이는 너희가 받게 될 것이다.', 'L|진짜 팬은 진 날 알 수 있다. 우리는 다음 경기에도 같은 자리에 있다.', 'L+lrun|힘든 시기다. 그래서 본지는 더 크게 응원한다.', 'D|다음 경기에서 승점 2를 더 챙기면 된다. 계산은 간단하다.', 'D|{opp:은/는} 오늘 무승부를 승리처럼 기뻐했다. 그게 우리의 위상이다.', 'D+away|원정에서 지지 않았다. 다음 홈경기에서 마무리하자.']), f)];
    var grv = fr(pk(f.ga > 0 ? ['{ga}실점 장면, 우리 수비수 발이 살짝 미끄러졌다. 명백한 잔디 탓이다.', '실점 장면 직전 파울이 있었다(고 편집장은 믿는다).', '상대 골은 운이었다. 다시 차 보라고 하면 못 넣는다.', '실점 직전 관중석에서 누가 휘슬을 불었다. 본지는 그렇게 믿는다.', '그 골은 오프사이드였다. 각도상 그렇게 보였다(본지 편집장 자리 기준).', 'L|오늘 주심과는 다음에 따로 이야기하고 싶다.', 'L+big|억울함이 너무 많아 이 칸이 모자라다.'] : ['오늘은 억울한 게 없다. 이런 날도 있어야지.', '무실점. 억울함 코너는 오늘 쉽니다.', '억울한 것? 상대가 너무 빨리 포기한 것 정도.', '이번 주 억울함: 없음. 편집장이 어색해한다.']), f);
    var tb = (f.d.table || []).slice(), me = tb.filter(function (r) { return r.mine; })[0], rows = [];
    if (f.latest && me) { var i0 = Math.max(0, Math.min(tb.length - 5, tb.indexOf(me) - 2)); rows = tb.slice(i0, i0 + 5); }
    var vote = f.latest && f.pos ? (f.pos <= 4 ? [['우승', 58], ['챔스권', 33], ['그 외', 9]] : f.pos <= 10 ? [['챔스권', 41], ['유럽 대회', 38], ['그 외', 21]] : [['중위권', 44], ['잔류', 41], ['그 외', 15]]) : [['이번 시즌 기대', 72], ['그냥 응원', 28]];
    var oc = clubCol(f.d); if (lightOf(oc)) oc = '#1c1a17';
    return '<div class="ol-chron" style="--olc:' + oc + '"><header class="ol-hmast">' + crest(f) + '<div><small>' + esc(f.club) + ' 공식 신문 아님 · 그래도 우리 편</small><h1' + (EN ? ' class="en"' : '') + '>' + (EN ? 'The Chronicle' : esc(cl) + ' 크로니클') + '</h1></div><div class="iss"><b>' + esc(Y.md(f.date)) + '</b><span>' + (f.home ? '홈 경기' : '원정 경기') + '</span></div></header>'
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
    return '<div class="ol-terrace"><header class="ol-tmast"><h1' + (EN ? ' class="en"' : '') + '>' + (EN ? 'THE TERRACE' : '더 테라스') + '</h1><div><b>' + esc(cl) + ' 팬이 만드는 팬진</b><span>' + esc(Y.md(f.date)) + ' · 경기장 앞 매점에서 무료 · 복사는 자유</span></div>' + crest(f) + '</header>'
      + '<div class="ol-tmain"><div><h2>' + hl(f, 'terrace') + '</h2><p class="dek">' + scoreLine(f) + (att ? ' · 관중 ' + num(att) + '명' : '') + '</p>'
      + '<div class="ol-tbody"><p>' + esc(f.home ? '킥오프 두 시간 전부터 경기장 앞 골목이 붐볐다. ' : '원정석은 일찍부터 노래로 가득 찼다. ') + esc(f.sc.length ? sur(f.sc[0].n) + '의 골이 들어가자 ' + (f.home ? '스탠드' : '원정석') + '가 들썩였다.' : '골은 없었지만 노래는 끊기지 않았다.') + (f.home && att && crowd.average && att > crowd.average ? ' 이번 시즌 평균(' + num(crowd.average) + '명)보다 많은 관중이 왔다.' : '') + '</p><p>' + esc(f.next ? '다음은 ' + f.next.opp + (f.next.home ? ' 홈경기. 같은 자리에서 보자.' : ' 원정. 원정 버스 자리는 금방 찬다.') : '다음 경기에서 또 보자.') + '</p></div>'
      + (kids.length || yk.length ? '<div class="ol-tkids"><h5>우리 아이들 소식 <small>21세 이하 · 유스</small></h5>' + kids.map(function (p) { return '<div><img src="' + kitOf(f, p.name) + '" alt=""><span><b>' + ko(p.name) + ' (' + p.age + ')</b>' + (p.apps ? p.apps + '경기 ' + (p.goals ? p.goals + '골' : '') : '아직 1군 출전 없음') + '</span><em>' + (p.apps >= 10 ? '주전 자리 굳히기' : p.apps >= 5 ? '주전 경쟁' : p.apps ? '기회 받는 중' : '기다리는 중') + '</em></div>'; }).join('') + yk.map(function (p) { return '<div><span class="u">유스</span><span><b>' + ko(p.name) + '</b>유스팀 ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움</span><em>콜업?</em></div>'; }).join('') + '</div>' : '') + '</div>'
      + '<div><div class="ol-tnote"><h5>테라스에서 들은 말</h5>' + heard.map(function (t, i) { return '<p>' + esc(t) + '<small>' + ['북쪽 스탠드', '원정 게시판', '매점 줄에서'][i] + '</small></p>'; }).join('') + '</div>'
      + (f.next ? '<div class="ol-tticket"><small>' + (f.next.home ? '다음 홈경기' : '원정 안내') + '</small><b>' + esc(f.next.opp) + ' (' + (f.next.home ? '홈' : '원정') + ')</b><span>' + esc(Y.md(f.next.date)) + ' · ' + esc(f.next.comp || '') + '</span></div>' : '')
      + '<div class="ol-trec"><h5>이번 주 기록장</h5>' + [f.att ? '관중 ' + num(f.att) + '명' : null, f.star ? sur(f.star.n) + ' 평점 ' + num(f.star.r, 1) : null, f.latest && f.pos ? '리그 ' + f.pos + '위 · 승점 ' + f.pts : null, f.clean ? '무실점' : null].filter(Boolean).slice(0, 3).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div></div></div>'
      + '<div class="ol-foot"><span>만든 사람: 테라스 자원봉사 편집부 · 팬 목소리는 지어낸 거예요</span></div></div>';
  };

  // ══ inner pages (2면 · 3면 · 4면): every paper has its own subjects, all from the game's own records ══
  var P2 = {}, P3 = {};
  function IH(t, s) { return '<h4 class="ol-ih"><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</h4>'; }
  function seedPct(f, salt, n) { // n shares that add up to 100, stable per match
    var a = [], t = 0; for (var i = 0; i < n; i++) { var v = 10 + (Y.seedOf(f.date + salt + i) % 50) + (n - i) * 12; a.push(v); t += v; }
    var out = a.map(function (v) { return Math.round(v / t * 100); }); out[0] += 100 - out.reduce(function (x, y) { return x + y; }, 0); return out;
  }
  function goalsLine(f) { // our goals and theirs in minute order, with the running score (only when the record adds up)
    if (f._gl) return f._gl;
    var pick = function (l, n) { l = l.slice(); if (l.length <= n) return l; var w = l.filter(function (x) { return x.m != null; }); return (w.length >= n ? w : w.concat(l.filter(function (x) { return x.m == null; }))).slice(0, n); };
    var sc = pick(f.sc.concat(f.og || []), f.gf), osc = pick(f.osc.concat(f.oog || []), f.ga), ok = sc.length === f.gf && osc.length === f.ga && sc.concat(osc).every(function (x) { return x.m != null; });
    var ev = sc.map(function (s) { return { us: 1, n: s.n, m: s.m, x: s.x || 0, og: !!s.og }; }).concat(osc.map(function (s) { return { us: 0, n: s.n, m: s.m, x: s.x || 0, og: !!s.og }; }));
    if (!ok) ev = ev.filter(function (e) { return e.m != null || e.us; }); // a mixed-up record (replayed match…): keep what we can trust, no running score
    ev.sort(function (a, b) { return (a.m == null ? 999 : a.m + a.x / 100) - (b.m == null ? 999 : b.m + b.x / 100); });
    var u = 0, t = 0; ev.forEach(function (e) { if (e.us) u++; else t++; e.s = ok ? (f.home ? u + '-' + t : t + '-' + u) : ''; if (e.m != null && e.x) e.m = e.m + '+' + e.x; }); ev.ok = ok; return (f._gl = ev);
  }
  function menOf(f) { return (f.men || []).filter(function (m) { return m && m.name; }); }
  function sq(f) { return (f.d.squad || []).filter(function (p) { return p && p.name; }); }
  function tableRows(f, n) { var tb = (f.d.table || []).slice(), me = tb.filter(function (r) { return r.mine; })[0]; if (!me) return tb.slice(0, n); var i = tb.indexOf(me), a = Math.max(0, Math.min(tb.length - n, i - Math.floor(n / 2))); return tb.slice(a, a + n); }
  function tableHtml(rows, cls) { return rows.length ? '<table class="ol-it ' + (cls || '') + '"><tr><th>#</th><th>팀</th><th>경기</th><th>득실</th><th>승점</th></tr>' + rows.map(function (r) { return '<tr' + (r.mine ? ' class="us"' : '') + '><td>' + r.pos + '</td><td>' + esc(r.team) + '</td><td>' + (r.played != null ? r.played : '') + '</td><td>' + (r.gd != null ? (r.gd > 0 ? '+' : '') + r.gd : '') + '</td><td><b>' + r.points + '</b></td></tr>'; }).join('') + '</table>' : ''; }
  function formStrip(f, n) { return (f.fz ? [f.fz] : (f.d.recent || []).slice(f.idx, f.idx + n)).map(function (g) { return '<span class="r' + esc(g.res || '') + '"><b>' + esc(g.res === 'W' ? '승' : g.res === 'L' ? '패' : '무') + '</b><small>' + esc(String(g.opp).slice(0, 6)) + '<br>' + g.gf + '-' + g.ga + '</small></span>'; }).join(''); }
  function wrapIn(k, f, h) { return '<div class="ol-in ol-in-' + k + '"' + (k === 'chron' ? ' style="--olc:' + (lightOf(clubCol(f.d)) ? '#1c1a17' : clubCol(f.d)) + '"' : '') + '>' + h + '</div>'; }
  function roles(f) { // who really is the oldest, the youngest… (one answer for every page)
    if (f._roles) return f._roles; var s2 = sq(f), by = function (fn) { return s2.slice().sort(fn)[0] || null; }, pl = {};
    f.rows.forEach(function (x) { pl[sur(x.n)] = 1; });
    return (f._roles = { old: by(function (a, b) { return (b.age || 0) - (a.age || 0); }), kid: by(function (a, b) { return (a.age || 99) - (b.age || 99); }), mins: by(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); }), gol: by(function (a, b) { return (b.goals || 0) - (a.goals || 0); }), nw: s2.filter(function (p) { return p.joinedMid; })[0] || null, played: function (n) { return !!pl[sur(n)]; } });
  }
  var GOS = {
    mood: ['{n}, 라커 앞에서 콧노래… 동료들 “무슨 좋은 일?”', '{n}, 훈련장에 제일 먼저 와서 음악 선곡까지?', '{n}, 오늘 하이파이브만 스무 번(본지가 셌다)'],
    low: ['{n}, 훈련 끝나고 혼자 공 차기 30분… 본지가 셌다', '{n}, 이어폰 끼고 조용히 퇴근… “생각할 게 많다”(본지 상상)', '{n}, 코치와 영상 보며 30분 면담?'],
    con: ['{n}, 구단 사무실 앞을 세 번 지나갔다… 재계약 신호?', '{n}, 사무실 커피 머신 앞에서 자주 목격?', '{n}, “계약 얘기는 에이전트에게”(본지 상상)'],
    new: ['새 식구 {n}, 첫 회식 메뉴 고르다 20분 고민', '새 식구 {n}, 아직 훈련장 식당 위치가 헷갈린다?', '{n}, 동료 이름 외우기 단어장을 만들었다?'],
    kid: ['막내 {n}, 선배들 축구화 정리 담당 자원?', '막내 {n}, 단체 사진에서는 늘 맨 끝자리?', '막내 {n}, 원정 버스 음악 담당이 됐다?'],
    young: ['유망주 {n}, 1군 훈련이 끝나도 남아서 슈팅 연습?', '{n}, 선배 유니폼에 사인 받으러 줄 섰다?'],
    vet: ['최고참 {n}, 스트레칭만 40분… “이게 비결”', '최고참 {n}, 후배들에게 “나 때는…” 금지령?', '최고참 {n}, 라커룸 온도 조절기는 내 담당?'],
    bench: ['{n}, 벤치 방석 연구 중… “여기가 제일 편하다”', '{n}, 훈련장 미니게임에서는 득점왕?'],
    gol: ['{n}, 골 세리머니 아이디어 노트가 따로 있다?', '{n}, 슈팅 연습이 끝나면 골대에 인사?', '{n}, 득점 공 모으는 선반을 하나 더 샀다?'],
    ast: ['{n}, “패스 받고 고맙다는 말 들으면 기분 좋다”(본지 상상)', '{n}, 동료가 골 넣으면 본인이 더 기뻐한다?'] };
  function gossipItems(f) { // light, made-up stories, each starting from something the game shows; one player, one story
    if (f._gos) return f._gos;
    var out = [], gd = String(f.d.gameDate || '').slice(0, 4), seen = {}, who = {}, R2 = roles(f), pk = picker(f, 'gossip');
    sq(f).slice().sort(function (a, b) { return Y.seedOf(a.name + f.date + 'g') - Y.seedOf(b.name + f.date + 'g'); }).forEach(function (p) {
      var n = sur(p.name), add = function (k, why) { if (seen[k] || who[n] || out.length >= 8) return false; seen[k] = 1; who[n] = 1; out.push({ k: k, n: p.name, why: why, t: pk(GOS[k]).replace(/\{n\}/g, n) }); return true; };
      if (p === R2.old && p.age >= 30 && add('vet', p.age + '세 · 최고참')) return;
      if (p === R2.kid && p.age && p.age <= 21 && add('kid', p.age + '세 · 막내')) return;
      if (p.morale === 'Superb' && add('mood', '기분 ‘최고’')) return;
      if ((p.morale === 'Poor' || p.morale === 'Very Poor') && add('low', '기분 낮음')) return;
      if (p.contract && String(p.contract).slice(0, 4) === gd && add('con', '계약 ' + String(p.contract).slice(0, 7) + ' 만료')) return;
      if (p.joinedMid && add('new', '시즌 중 합류')) return;
      if (p.age && p.age <= 20 && add('young', p.age + '세')) return;
      if (p.goals >= 5 && add('gol', '시즌 ' + p.goals + '골')) return;
      if (p.assists >= 3 && add('ast', '시즌 도움 ' + p.assists)) return;
      if (!p.minutes && p.apps === 0 && !R2.played(p.name)) add('bench', '시즌 출전 0분');
    });
    return (f._gos = out);
  }

  // ── upgrades: follow-ups, spats, reader votes, 호외, scrapbook, AI quotes ──
  var LSV = 'yagobi.outlets.votes', LSS = 'yagobi.outlets.scrap', EN = false;
  const BD=LS+'.bdvote', LEADS=LS+'.leads';
  const archiveKey=d=>Y.careerKey?Y.careerKey(d,'outlets.full'):LS+'.full.'+(d.career||d.club||'');
  let turn, queue=Promise.resolve(), ticket=0;
  function stored(k) {
    return turn?turn.data[k]:Y.records?Y.records.get(k):localStorage.getItem(k);
  }
  function put(k,raw) {
    if(!turn)return false;
    if(turn.data[k]===undefined){turn.failed=true;return false;}
    if(turn.data[k]!==raw){turn.data[k]=raw;turn.dirty.add(k);}
    return true;
  }
  function jget(k,dflt) {
    const raw=stored(k);
    if(raw==null)return dflt;
    try {const v=JSON.parse(raw); if(v&&typeof v==='object')return v;}catch(_){}
    if(turn)turn.data[k]=undefined;
    return dflt;
  }
  function jset(k,v){return put(k,JSON.stringify(v));}
  const warnStore=()=>Y.toast?.('신문','저장하지 못했습니다. 기존 보관함을 확인해 주세요.');
  // One synchronous draw per turn. Release decoded articles before awaiting persistence.
  function withRecords(keys,fn) {
    return queue=queue.then(async()=>{
      const r=Y.records, data=Object.create(null), dirty=new Set();
      const job={data,dirty};
      await Promise.all(keys.map(async k=>{
        try {data[k]=r?await r.read(k):localStorage.getItem(k);}
        catch(_){job.failed=true;}
      }));
      if(job.failed)return warnStore();
      const before={...data};
      turn=job;
      try {
        fn();
        if(memT){
          const ks=Object.keys(MEM.iss);
          ks.slice(0,Math.max(0,ks.length-150)).forEach(k=>delete MEM.iss[k]);
          jset(MEMK,MEM);
        }
        if(cmT&&CM)jset(CMK,CM);
      } finally {turn=job.book=MEM=CM=null;memT=cmT=0;}
      for(const k of dirty) {
        if(!r)localStorage.setItem(k,data[k]);
        else if(!r.write(k,data[k],before[k]))job.failed=true;
      }
      if(r&&dirty.size)await r.flush();
      if(job.failed)warnStore();
      else job.done?.();
    }).catch(warnStore);
  }
  function frontKeys(){return OB()?[MEMK,LSC,LEADS,CMK]:[MEMK,LSC,LEADS];}
  function news(d,fn,screen) {
    const keys=[MEMK,LSC,LEADS,CMK,LSS,LSP],pf=prefs();
    if(screen!==STS||pf.mode!=='rack'){
      keys.push(archiveKey(d),LS+'.toon4.'+d.career);
      if(!screen||screen.ofLink?.k==='board'||screen===STS&&(pf.cur==='board'||!pf.sub[pf.cur]))keys.push(BD);
      if(!screen||screen===STP||screen.ofLink||!pf.sub[pf.cur]||pf.cur==='daily')keys.push(LST);
      keys.push(LSV,LSF);
    }
    return withRecords(keys,()=>{if(seasonKey(Y.data?.()||d)===seasonKey(d))fn();});
  }
  function insert(k,draw) {
    if(stored(k)!==undefined)return draw();
    const id=++ticket;
    withRecords([k],()=>document.querySelectorAll('[data-olwait="'+id+'"]').forEach(el=>el.outerHTML=draw()));
    return '<span hidden data-olwait="'+id+'"></span>';
  }
  function mid(f) { return f.date + '|' + f.opp; }
  function myVote(f) { return f ? (jget(LSV, {})[mid(f)] || '') : ''; }
  function VA(f, n) { return ' data-olvote="' + esc(n) + '" title="눌러서 투표" class="ol-v' + (myVote(f) === n ? ' mine' : '') + '"'; }
  function MV(f, n) { return myVote(f) === n ? ' <u class="ol-mv">✓ 내 표</u>' : ''; }
  function prevF(f) { if (f._prev !== undefined) return f._prev; var nl = (f.d.recent || []).filter(function (g) { return g && g.gf != null; }), p = null; if (f.idx + 1 < nl.length) { try { p = facts(f.d, f.idx + 1); } catch (e) { p = null; } } return (f._prev = p); }
  function extra(f) { // 호외: a night the papers print a special edition
    var t = tags(f);
    if (f.multiN >= 3) return sur(f.multi) + ' 해트트릭!';
    if (f.latest && f.res === 'W' && f.winRun >= 5) return f.winRun + '연승 행진!';
    if (t.derby) return f.res === 'W' ? '더비 승리!' : f.res === 'L' ? '더비 패배' : '더비 무승부';
    if (f.gd >= 4) return f.gf + '골 대승!';
    if (f.gd <= -4) return f.ga + '실점 대참사';
    if (t.comeback && f.res === 'W') return '대역전승!';
    return '';
  }
  function predOf(f, k) { var sd = f.seed, h = (sd >> 3) % 7; return k === 'chron' ? [2 + sd % 2, sd % 2] : k === 'offside' ? [3 + sd % 3, 0] : k === 'daily' ? [1 + h % 2, h % 3 === 0 ? 1 : 0] : k === 'whistle' ? [h % 4, (h >> 1) % 3] : k === 'locker' ? [1 + h % 2, 1] : k === 'pitch' ? [h % 5 === 0 ? 1 : 2, h % 2] : [2 + h % 2, (h >> 2) % 2]; } // what the paper "predicted" for the match after f (fixed per issue)
  function grade(p, g) { return p[0] === g.gf && p[1] === g.ga ? ['ok', '정확히 적중!'] : (p[0] > p[1]) === (g.gf > g.ga) && g.gf !== g.ga ? ['hm', '승패만 적중'] : ['no', '빗나감']; }
  function followPred(f, k) { // 지난 호 예측 채점
    var pv = prevF(f); if (!pv) return '';
    var p = predOf(pv, k), gr = grade(p, f), who = k === 'chron' ? '지난 호 편집장 예상' : '지난 영상 렉카 형 예측';
    return '<div class="ol-fol ' + gr[0] + '"><small>' + who + '</small><b>' + esc(f.opp) + '전 ' + p[0] + '-' + p[1] + '</b><span>결과 ' + f.gf + '-' + f.ga + ' · <em>' + gr[1] + '</em></span></div>';
  }
  function spat(f, from, to) { // 신문사끼리 설전: quote another paper's front page and talk back
    var pk = picker(f, 'spat' + from), h = headline(f, to); if (!h) return '';
    var RT = { chron: ['본지 반박: 저 신문은 오늘도 목소리만 크다.', '본지 반박: 우리 팀 이야기는 우리가 제일 잘 안다.', '본지 반박: 읽을 가치는 없지만 일단 읽었다.'],
      whistle: ['휘슬 반박: 숫자 좋아하는 분들, 골은 숫자로 안 들어갑니다.', '휘슬 반박: 표 그리느라 경기를 못 보셨나 봐요.', '휘슬 반박: 제목은 우리가 더 잘 뽑습니다.'],
      offside: ['렉카 형: 데일리 형님들은 오늘도 진지하시네 ㅋㅋ', '렉카 형: 이 제목으로는 조회수 안 나옵니다', '렉카 형: 우리가 3시간 먼저 올림'] };
    return '<div class="ol-spat"><small>다른 신문은 이렇게 썼다</small><q>' + esc(h) + '</q><cite>— ' + esc(outName(BY[to], f.d)) + '</cite><p>' + esc(pk(RT[from] || RT.chron)) + '</p></div>';
  }
  function aiOk(f) { try { return f.latest && Y.aiOn && Y.aiOn(f.d) && (!Y.aiFeat || Y.aiFeat('news', f.d) !== false || Y.aiFeat('paper', f.d) !== false); } catch (e) { return false; } }   // ai-paper-v2: FM Sports Daily is 오늘 신문 now (ps-one-v1), so the 'paper' switch counts too (at 보통 'news' is off)
  function aiQuote(f, full) { if (!aiOk(f)) return ''; var l = (f.d.ai && f.d.ai.interview) || []; for (var i = 0; i < l.length; i++) { var a = String(l[i].a || '').trim(); if (a.length > 12) return !full && a.length > 90 ? a.slice(0, 88).replace(/\s\S*$/, '') + '…' : a; } return ''; }
  function aiPiece(f) { if (!aiOk(f)) return null; var a = f.d.ai || {}, lm = a.lastMatch, o = String((lm && lm.about) || '').replace(/\s+/g, ''), b = String(f.opp).replace(/\s+/g, ''); if (lm && o && (o.indexOf(b) >= 0 || b.indexOf(o) >= 0)) return Y.aiScoreOk && !Y.aiScoreOk(lm, { gf: f.gf, ga: f.ga }) ? null : lm; /* ai-sc-v1: not the article of an earlier run of this match */ try { var r0 = (f.d.recent || [])[0]; return r0 && r0.opp === f.opp && Y.aiFor ? Y.aiFor(f.d, 'last') : null; } catch (e) { return null; } }   // ai-match-v1
  // col-one-v1: FM Sports Daily's own words (mod-olcol.js, loaded by app.js before this module). One memory per career
  // ('yagobi.outlets.colmem'), so sentences, column angles and shapes don't come back for weeks; a match keeps its words.
  var CMK = 'yagobi.outlets.colmem', CM = null, cmT = 0;
  function OC() { return ((window.YG || {}).mods || {}).olcol || null; }
  function colMem(d) { var k = (d.career || '') + '|' + (d.club || ''); if (!CM || CM.key !== k) { CM = jget(CMK, null); if (!CM || CM.key !== k) CM = { key: k, m: {} }; } return CM.m; }
  function colSave(){cmT=1;}
  function colCtx(f) {
    if (f._cc) return f._cc; var d = f.d, s = d.status || {}, ev = goalsLine(f), sqd = sq(f), rec = (d.recent || []).filter(function (g) { return g && g.gf != null; });
    var age = function (n) { var p = sqd.filter(function (x) { return sur(x.name) === sur(n); })[0]; return p ? p.age : null; };
    var c = { id: mid(f) + '|' + f.gf + '-' + f.ga, md: Y.md(f.date), club: shortClub(f.club), opp: f.opp, home: !!f.home, gf: f.gf, ga: f.ga, res: f.res, comp: f.comp || '',
      goals: ev.map(function (e) { return { m: e.m != null ? parseInt(e.m, 10) : null, us: !!e.us, n: sur(e.n), og: !!e.og }; }).filter(function (e) { return ev.ok || e.m != null; }),   // opp-time-v1: goals with a minute go in even when the record is not complete (the column says only what it knows)
      st: f.st || {}, att: f.att || null,
      rows: (f.rows || []).map(function (x) { return { n: sur(x.n), r: x.r, pos: x.pos, m: x.m }; }),
      star: f.star ? { n: sur(f.star.n), r: f.star.r, pos: f.star.pos } : null, worst: f.worst ? { n: sur(f.worst.n), r: f.worst.r } : null, gk: f.gk ? { n: sur(f.gk.n), r: f.gk.r, sv: (function () { try { var m = (f.men || []).filter(function (x) { return x && x.name && sur(Y.cleanName(x.name)) === sur(f.gk.n); })[0]; return m && m.saves != null && !isNaN(+m.saves) ? +m.saves : null; } catch (e) { return null; } })() } : null,   // gk-saves-v1: the keeper's own saves from the match record (what the match centre shows)
     
      scorers: f.sc.filter(function (x, i, a) { return !x.og && a.map(function (y) { return sur(y.n); }).indexOf(sur(x.n)) === i; }).map(function (x) { return { n: sur(x.n), season: f.sg(x.n) }; }),
      winRun: f.winRun || 0, unb: f.unb || 0, wless: f.wless >= 3 ? (f.wlessOpen ? -1 : f.wless + 1) : 0, recent: rec.slice(f.idx).map(function (g) { return { date: g.date, opp: g.opp, gf: g.gf, ga: g.ga, res: g.res, home: !!g.home }; }),
      squad: sqd.map(function (p) { return { name: sur(p.name), goals: p.goals || 0, age: p.age, apps: p.apps || 0 }; }),
      cal: ((jget(LSC, {}) || {}).list || []).filter(function (x) { return x && x.id !== mid(f); }).map(function (x) {   // ai-sc-v1: an earlier run of this same match is not 'an earlier 1면'
 return { id: x.id + '|' + x.sc, md: Y.md(x.date), opp: x.opp, head: x.head }; }), ai: aiPiece(f) };
    var kid = (f.rows || []).filter(function (x) { var a = age(x.n); return a && a <= 21 && x.r >= 7.3 && (x.m == null || x.m >= 45) && !(f.star && sur(f.star.n) === sur(x.n)); })[0];   // kid-star-v1 (PC 12-22: 'Araki(8.3)… 어린 Araki(21세)의 활약(8.3)도') if (kid) c.kid = { n: sur(kid.n), age: age(kid.n), r: kid.r };
    var sub = (f.rows || []).filter(function (x) { return x.m != null && x.m >= 5 && x.m < 45 && x.r >= 6.8; })[0];   // sub0-v1 (PC 12-22: 'Morita는 교체로 0분을 뛰었다') if (sub) c.sub = { n: sur(sub.n), m: sub.m, r: sub.r };
    if (f.latest && f.pos) { c.table = { pos: f.pos, pts: f.pts, played: f.played || s.played, size: s.size || (d.table || []).length, won: s.won, drawn: s.drawn, lost: s.lost, gf: s.goalsFor, ga: s.goalsAgainst, ppg: s.ppg, pace: s.pace };
      if (f.pos > 1 && s.leader) { c.table.leader = s.leader; c.table.gap = s.gap; }
      var or = (d.table || []).filter(function (r) { return Y.cleanName(r.team) === Y.cleanName(f.opp); })[0]; if (or) c.oppPos = or.pos; }
    if (f.next && !f.next.past) { var np = (d.table || []).filter(function (r) { return Y.cleanName(r.team) === Y.cleanName(f.next.opp); })[0]; c.next = { opp: f.next.opp, home: !!f.next.home, md: Y.md(f.next.date), pos: np ? np.pos : null }; }
    try { c.x = colExtra(f, sqd); } catch (e) { c.x = {}; }
    return (f._cc = c);
  }
  // col-more-v1: what else the save holds about this match day, for the 편집부 칼럼's subjects (mod-olcol EDS2). Every value is read from the data as it is;
  //   a subject whose value is missing is simply not offered.
  function colExtra(f, sqd) {
    var d = f.d, s = d.status || {}, x = {}, T = Date.parse(String(f.date).slice(0, 10)), cl = function (n) { return Y.cleanName(n || ''); }, inRow = function (n) { return (f.rows || []).filter(function (r) { return sur(r.n) === sur(cl(n)); })[0] || null; };
    if (f.latest) {
      var inj = (d.injuries || []).map(function (i) { var p = sqd.filter(function (q) { return cl(q.name) === cl(i.player); })[0]; return i && i.player && i.what && i.duration && p && !inRow(i.player) ? { n: sur(cl(i.player)), what: String(i.what).slice(0, 14), dur: String(i.duration).slice(0, 10), apps: p.apps || 0 } : null; }).filter(Boolean).sort(function (a, b) { return b.apps - a.apps; })[0];
      if (inj) x.inj = inj;
      if (f.comp && d.division && f.comp === d.division && s.remaining != null && !isNaN(+s.remaining)) x.rem = +s.remaining;
      if (d.leagueObjective && typeof d.leagueObjective === 'string' && d.leagueObjective.length <= 16 && f.comp === d.division) x.obj = d.leagueObjective;
      var bw = (d.records || {}).biggestWin; if (bw && String(bw.date).slice(0, 10) === String(f.date).slice(0, 10) && +bw.gf === f.gf && +bw.ga === f.ga && (s.played || 0) >= 5) x.best = 1;
    }
    if (!isNaN(T)) {
      var ar = (((d.market || {}).arrivals) || []).map(function (a) { var t = Date.parse(a && a.date), r = a && inRow(a.player); return a && a.player && a.club && !isNaN(t) && t <= T && T - t <= 45 * 864e5 && r && r.r && (r.m == null || r.m >= 20) ? { n: sur(cl(a.player)), from: a.club, days: Math.max(1, Math.round((T - t) / 864e5)), r: r.r } : null; }).filter(Boolean).sort(function (a, b) { return a.days - b.days; })[0];
      if (ar) x.sign = ar;
      var aw = (d.awards || []).map(function (a) { var t = Date.parse(a && a.date), r = a && inRow(a.winner); return a && a.winner && /선수/.test(a.name || '') && !isNaN(t) && t <= T && T - t <= 35 * 864e5 && r && r.r ? { n: sur(cl(a.winner)), t: a.name, r: r.r } : null; }).filter(Boolean)[0];
      if (aw) x.award = aw;
    }
    if (f.comp && d.division && f.comp !== d.division && !/친선|friendly/i.test(f.comp)) x.cup = { name: f.comp };
    var av = (d.crowd || {}).average; if (f.home && f.att && av > 0 && (d.crowd.homeGames || 0) >= 4) x.avg = av;
    var db = (f.rows || []).filter(function (r) { return r.deb && r.r && (r.m == null || r.m >= 20); })[0]; if (db) x.deb = { n: sur(db.n), r: db.r };
    try { if (tags(f).derby) x.derby = 1; } catch (e) { }
    return x;
  }
  function storyOf(f) { var E = OC(); if (!E) return null; if (f._sto !== undefined) return f._sto; try { f._sto = E.story(colCtx(f), colMem(f.d)); colSave(); } catch (e) { f._sto = null; } return f._sto; }
  function columnOf(f) { var E = OC(); if (!E) return null; if (f._col !== undefined) return f._col; try { f._col = E.column(colCtx(f), colMem(f.d)); colAi(f); colSave(); } catch (e) { f._col = null; } return f._col; }
  // col-ai-v1 (jacob 12-22 card 'AI판은 AI가, 일반판은 써 둔 글'): when the AI's paper for THIS match holds a column, it prints as 승부의 이면; the written column stays underneath as the fallback
  function colAi(f) { try { var A = ((window.YG || {}).mods || {}).ai, a = A && A.paperColumn && A.paperColumn(f.d), c = f._col; if (!a || !c || c.ai || a.opp !== f.opp || +a.gf !== +f.gf || +a.ga !== +f.ga) return; c.ai = 1; if (a.title) c.title = a.title; if (a.dek) c.dek = c.thesis = a.dek; c.paras = a.paras;
    c.pull = String(a.paras[1] || '').split(/(?<=[.?!])\s+/).filter(function (x) { return x.length >= 14 && x.length <= 46; })[0] || a.dek || ''; c.kick = (c.kick || '칼럼') + ' · AI'; } catch (e) { } }
  function columnSeen(f) { if (!OC()) return null; var M = colMem(f.d), c = colCtx(f); return (M.done || {})['c|' + c.id] || null; }  // a back issue shows the column it had, never a new one
  // toon-two-v1: the 6면 cartoon (mod-oltoon.js): drawing + headline + match tag + punchline, no repeats in a season
  function toonOf(f, P) { var T = ((window.YG || {}).mods || {}).oltoon; if (!T) return ''; try { var c = colCtx(f), X = P.toonX || null, t = T.pick(c, X, colMem(f.d)); colSave(); return T.html(t, { ai: X && X.ai, when: c.md + ' ' + c.opp + '전' }); } catch (e) { return ''; } }
  function secHtml(x) { return (x.h ? '<h4 class="ol-rh">' + esc(x.h) + '</h4>' : '') + x.p.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join(''); }
  function columnHtml6(f, cc, inPaper) {
    var ps = cc.paras, mid2 = Math.min(2, ps.length - 1);
    var pullAt = mid2 - 1; try { var pj = -1, pt = String(cc.pull || '').replace(/[“”"]/g, '').slice(0, 12); ps.forEach(function (p, i) { if (pj < 0 && pt && String(p).indexOf(pt) >= 0) pj = i; }); if (pj >= 0 && Math.abs(pullAt + 1 - pj) < 1) pullAt = Math.min(ps.length - 1, pj + 1); } catch (e) { }   // cpull-gap-v1
    return '<div class="ol-col6"><small class="ol-ck">' + esc(cc.kick) + '</small><h2>' + esc(cc.title) + '</h2><p class="ol-cdek">' + esc(cc.dek) + '</p>'
      + (function () { var t = (colCtx(f).table) || {}; return !inPaper && t.played ? '<p class="ol-cst">' + t.played + '경기 ' + (t.won || 0) + '승 ' + (t.drawn || 0) + '무 ' + (t.lost || 0) + '패 · 승점 ' + t.pts + (t.gf != null ? ' · ' + t.gf + '득점 ' + t.ga + '실점' : '') + ' · ' + t.pos + '위</p>' : ''; })()
      + '<div class="ol-cby">' + ini('한도윤') + '<span><b>한도윤</b> FM 스포츠 데일리 칼럼니스트</span></div>'
      + '<div class="ol-cbody">' + ps.map(function (p, i) { return '<p' + (i === 0 ? ' class="ol-dc"' : '') + '>' + esc(p) + '</p>' + (i === pullAt ? '<blockquote class="ol-cpull">' + esc(cc.pull) + '</blockquote>' : ''); }).join('') + '</div>'
      + (inPaper ? colSideV2(f, cc) : '')
      + '<p class="ol-cnote">칼럼은 경기 기록과 이번 시즌 흐름으로 쓴 가상의 글이에요. 같은 주제와 문장이 몇 주 동안 다시 나오지 않아요.</p></div>';
  }
  // paper-v2 5면 (jacob 12-22 2판 시안 5): under the column, three small cards from the record only: the columnist's count, the team's temperature
  //   (points from the last five), and what the last column argued with what happened since. No timers, markup only.
  function colSideV2(f, cc) { try {
    var M = colMem(f.d), c = colCtx(f), H = (M.hist || []), at = -1; H.forEach(function (h, i) { if (h.id === c.id) at = i; }); if (at < 0) at = H.length - 1;
    /* prev-col-v1 (PC 12-24: '지난 칼럼 · 4.28 웨스트햄전 뒤에 쓴 글 · 그 뒤 웨스트햄전 1-3 패'): a column on this same match from an earlier play, or on a later date, is not 'the last one' */
    var day = function (h) { return String((h || {}).id || '').split('|').slice(0, 2).join('|'); }, own = day(c), past = {}, prev = null;
    H.forEach(function (h) { var k = day(h); if (k !== own && k < own) { past[k] = 1; prev = !prev || day(prev) <= k ? h : prev; } }); at = Object.keys(past).length;
    var rec = (f.d.recent || []).slice(f.idx, f.idx + 5), pts = 0; rec.forEach(function (g) { pts += g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0; });
    var deg = rec.length ? Math.round(pts * 100 / (rec.length * 3)) : null, word = deg == null ? '' : deg >= 80 ? '뜨겁다' : deg >= 55 ? '따뜻하다' : deg >= 35 ? '미지근하다' : '차갑다';
    var rs = f.res === 'W' ? '승' : f.res === 'L' ? '패' : '무';
    return '<div class="ol-c5x"><div><small>칼럼니스트</small><b>한도윤</b><span>이번 시즌 ' + (at + 1) + '번째 「승부의 이면」' + (cc.ai ? ' · AI가 쓴 글' : '') + '</span></div>'
      + (deg != null ? '<div><small>팀 온도 · 최근 ' + rec.length + '경기</small><b>' + deg + '° ' + word + '</b><i class="ol-c5t"><em style="width:' + Math.max(4, deg) + '%"></em></i><span>' + rec.map(function (g) { return g.res === 'W' ? '승' : g.res === 'L' ? '패' : '무'; }).join(' · ') + ' (왼쪽이 최근) · 승점 ' + pts + '/' + rec.length * 3 + '</span></div>' : '')
      + (prev && prev.th ? '<div><small>지난 칼럼은 뭐라 했나</small><b>“' + esc(prev.th) + '”</b><span>' + esc((prev.md ? prev.md + ' ' : '') + (prev.opp || '') + '전 뒤에 쓴 글 · 그 뒤 ' + f.opp + '전 ' + f.gf + '-' + f.ga + ' ' + rs) + '</span></div>' : '')
      + '</div>'; } catch (e) { return ''; } }
  var ENM = { daily: 'FM Sports Daily', whistle: 'Daily Whistle', locker: 'Sunday Locker Room', offside: 'Offside TV', pitch: 'Inside Pitch', chron: 'The Chronicle', terrace: 'The Terrace' , board: 'Back of the Net' };

  // ── FM 스포츠 데일리: 2면 경기 분석 · 평점, 3면 리그 · 칼럼 ──
  function dailyStats(f, heading) {
    var s = f.st, chips = [], cl = shortClub(f.club);
    var valid = function (x) { return Number.isFinite(x) && x >= 0; };
    function pair(label, a, b, format) {
      if (!valid(a) || !valid(b)) return;
      format = format || function (v) { return num(v); };
      var us = format(a, true), them = format(b, false);
      chips.push('<div><small>' + label + '</small><strong>' + (f.home ? us : them) + ' <i>:</i> ' + (f.home ? them : us) + '</strong></div>');
    }
    var target = valid(s.sot) && valid(s.osot);
    if (valid(s.sh) && valid(s.osh)) {
      pair(target ? '슈팅 (유효)' : '슈팅', s.sh, s.osh, function (v, us) { return num(v) + (target ? ' (' + num(us ? s.sot : s.osot) + ')' : ''); });
    } else pair('유효 슈팅', s.sot, s.osot);
    pair('기대 득점', s.xg, s.oxg, function (v) { return num(v, 2); });
    var percent = function (v) { return v + '%'; };
    pair('점유율', s.pos, s.opos, percent);
    pair('패스 성공', s.pass, s.opass, percent);
    pair('코너킥', s.cor, s.ocor);
    pair('기회 창출', s.cc, s.occ);
    if (!chips.length) return '';
    var teams = f.home ? [cl, f.opp] : [f.opp, cl];
    return IH(esc(heading && heading !== '숫자' ? heading : '경기 기록'), esc(teams[0]) + ' (홈) · ' + esc(teams[1]) + ' (원정)') + '<div class="ol-stat-chips">' + chips.join('') + '</div>';
  }
  P2.daily = function (f) {
    var pk = picker(f, 'daily2'), s = f.st, cl = shortClub(f.club), ev = goalsLine(f);
    var hd = esc(fr(pk(['W|{club}, 무엇이 달랐나', 'W|{opp}전 승리, 세 장면으로 읽다', 'W+xgthief|{club}, 적게 만들고 많이 넣었다', 'W+clean|{club} 수비, 실점 없는 90분의 기록', 'W+comeback|끌려가던 {club}, 흐름을 바꾼 순간', 'L|{club}, 어디서 엇갈렸나', 'L|{opp}전 패배, 놓친 장면들', 'L+xgrob|기회는 {club} 쪽이 더 많았다', 'D|{sc}, 승부를 가르지 못한 장면들', 'D|{club}–{opp}, 숫자로 본 무승부']), f));
    var p = [];
    if (ev.length) { var ga = 0, gb = 0; p.push(ev.map(function (e, i) { var pa = ga, pb = gb; if (e.us) ga++; else gb++; var who = sur(e.n), m = e.m != null ? e.m + '분 ' : '', last = i === ev.length - 1, k; if (e.og) return m + (e.us ? f.opp + '의 ' + who + jo(who, '이', '가') + ' 자책골을 기록했다' : who + jo(who, '이', '가') + ' 자책골을 넣고 말았다') + (e.s ? '(' + e.s + ')' : '') + '.';
      if (e.us) { k = !pa && !pb ? '선제골' : ga === gb ? '동점골' : pa < pb ? '추격골' : pa === pb ? '다시 앞서 가는 골' : last && ga - gb >= 2 ? '쐐기골' : '추가골'; if (!ev.ok) k = '골'; return m + who + jo(who, '이', '가') + ' ' + k + '을 넣었다' + (e.s ? '(' + e.s + ')' : '') + '.'; }
      k = !pa && !pb ? '선제골' : ga === gb ? '동점골' : pb < pa ? '만회골' : pa === pb ? '다시 앞서 가는 골' : '추가골'; if (!ev.ok) k = '골'; return m + f.opp + '의 ' + who + '에게 ' + k + '을 내줬다' + (e.s ? '(' + e.s + ')' : '') + '.'; }).join(' ')); }
    else if (!f.gf && !f.ga) p.push('양 팀 모두 골문을 열지 못했다.');
    else p.push(cl + jo(cl, '은', '는') + ' ' + f.opp + wa(f.opp) + ' ' + (f.home ? f.gf + '-' + f.ga : f.ga + '-' + f.gf) + (f.home ? '로 홈에서 ' : '로 원정에서 ') + (f.res === 'W' ? '이겼다' : f.res === 'L' ? '졌다' : '비겼다') + '. 이 경기의 골 장면 기록은 남아 있지 않다.');
    if (!ev.length && s.pos == null && !f.rows.length) { try { var fm = (f.d.recent || []).slice(f.idx, f.idx + 5).map(function (g) { return g.res || ''; }).join(''); if (fm.length >= 3) p.push('최근 ' + fm.length + '경기 흐름은 ' + fm.split('').map(function (r) { return r === 'W' ? '승' : r === 'L' ? '패' : '무'; }).join('·') + '.'); } catch (e) { } }
    if (s.pos != null) p.push(cl + jo(cl, '은', '는') + ' 점유율 ' + s.pos + '%' + (s.pass != null ? ', 패스 성공률 ' + s.pass + '%' : '') + '를 기록했다. ' + (s.pos >= 55 ? '공을 오래 쥐고 경기를 이끌었다.' : s.pos <= 45 ? '공을 내주고 역습을 노렸다.' : s.pos > 50 ? '공 소유는 조금 앞섰다.' : s.pos < 50 ? '공 소유는 조금 밀렸다.' : '공 소유는 반반이었다.') + (s.sh != null ? ' 슈팅은 ' + s.sh + '개' + (s.sot != null ? ', 그중 ' + s.sot + '개가 골문으로 향했다.' : '였다.') : ''));
    if (s.xg != null && s.oxg != null) p.push('기대 득점은 ' + num(s.xg, 2) + ' 대 ' + num(s.oxg, 2) + '. ' + (f.gf - s.xg >= 0.8 ? '만든 기회보다 많이 넣었다. 결정력이 빛났다.' : s.xg - f.gf >= 0.8 ? '넣었어야 할 골을 놓쳤다.' : '만든 만큼은 넣었다.') + (f.res === 'W' && s.xg - s.oxg < -0.3 ? ' 기회는 상대가 더 좋았지만 결과는 우리 편이었다.' : f.res === 'L' && s.xg - s.oxg > 0.3 ? ' 기회의 질은 앞섰기에 더 아쉬운 패배다.' : f.res === 'L' && s.xg - s.oxg < -0.3 ? ' 기회의 질에서도 밀렸다.' : f.res === 'D' && Math.abs(s.xg - s.oxg) <= 0.3 ? ' 기회도 결과도 비슷했다.' : ''));
    if (f.star) p.push(sur(f.star.n) + '(' + num(f.star.r, 1) + ')' + jo(sur(f.star.n), '이', '가') + ' 가장 빛났다.' + (f.gk && f.gk.n !== f.star.n ? ' 골문은 ' + sur(f.gk.n) + '(' + num(f.gk.r, 1) + ')' + jo(sur(f.gk.n), '이', '가') + ' 지켰다.' : ''));
    var read = pagesOf(f, 'daily').length === 6, rows = f.rowsPos || posSorted(f.rows), sto = storyOf(f), rest = sto ? sto.sections.filter(function (x) { return /^(num|pl|tb)$/.test(x.k); }) : [];
    if (!read) rows = rows.slice(0, 16);
    else if (f.rowsPos && !f.men.length) {
      // With no match-centre line-up, order by position and keep known subs together.
      rows = posSorted(rows.filter(function (r) { return !r.sb; })).concat(rows.filter(function (r) { return r.sb; }));
      var keeper = rows.findIndex(function (r) { return !r.sb && /GK|골키퍼|GOALKEEPER/i.test(r.pos); });
      if (keeper > 0) rows.unshift(rows.splice(keeper, 1)[0]);
    }
    if (read) rest = [];   // real-art-v1: in the six-page Daily the whole story prints on 1면; 2면 is the analysis page (numbers, goals, ratings)
    var section = rest.filter(function (x) { return x.k === 'num'; })[0], stats = read ? dailyStats(f, section && section.h) : '';
    var pitch = read ? '' : xiOf(f);
    return wrapIn('daily', f, (read ? '' : '<div class="ol-ikick">경기 분석 · ' + scoreLine(f) + '</div>') + '<h2 class="ol-ihd">' + hd + '</h2>'
      + '<div class="ol-iby">글 · ' + REP.daily[0] + ' 수석 축구기자' + (read && rest.length ? ' · 1면에서 이어짐' : '') + '</div>'
      + (section ? '' : stats)
      + (rest.length ? '<div class="ol-rep ol-rep2">' + (read ? '' : '<p class="ol-cont">1면에서 이어짐</p>')
          + rest.map(function (x) { return x === section && stats ? stats + secHtml({ p: x.p }) : secHtml(x); }).join('') + (sto.pq ? '<blockquote class="ol-pq2">' + esc(sto.pq.t) + '<cite>' + ko(sto.pq.by) + ' · 가상 인터뷰</cite></blockquote>' : '') + '</div>'
        : '<div class="ol-ip2' + (/^\d/.test(p[0] || '') ? ' nodc' : '') + '">' + p.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div>' + (read && sto && sto.pq ? '<blockquote class="ol-pq2">' + esc(sto.pq.t) + '<cite>' + ko(sto.pq.by) + ' · 가상 인터뷰</cite></blockquote>' : ''))
      + (pitch ? '<div class="ol-gx"><div class="ol-gxl">' : '') + (ev.length ? IH('골 장면', read ? (ev.ok ? '득점 시간 · 선수 · 팀 · 점수 (홈 먼저)' : '확인된 득점만 표시') : '분 · 스코어') + '<div class="ol-igl">' + ev.map(function (e) { return '<div class="' + (e.us ? 'us' : 'th') + '"><em>' + (e.m != null ? e.m + '′' : '–') + '</em><b>' + ko(e.n) + (e.og ? ' <small>자책</small>' : '') + '</b><span>' + esc(e.us ? cl : f.opp) + '</span><i>' + e.s + '</i></div>'; }).join('') + '</div>' : '')
      + (!read && s.sh != null ? IH('경기 기록', f.home ? esc(cl) + ' · ' + esc(f.opp) + ' (홈 먼저)' : esc(f.opp) + ' · ' + esc(cl) + ' (홈 먼저)') + '<div class="ol-imir">' + mirror(homeFirst(f, [['슈팅', s.sh, s.osh], ['유효 슈팅', s.sot, s.osot], ['기대 득점', s.xg, s.oxg, s.xg != null ? num(s.xg, 2) : '', s.oxg != null ? num(s.oxg, 2) : ''], ['점유율', s.pos, s.opos, s.pos + '%', s.opos + '%'], ['패스 성공', s.pass, s.opass, s.pass + '%', s.opass + '%'], ['코너킥', s.cor, s.ocor]])) + '</div>' : '')
      + (pitch ? '</div>' + pitch + '</div>' : '')   // rate-wide-v1 (jacob 12-11 '이거 가로 줄이고 그 옆에 포메이션넣을까'): the pitch stands beside 골 장면 · 경기 기록
      + (rows.length ? IH(read || pitch ? '전원 평점' : '전원 평점 · 포메이션', '10점 만점 · 뛴 시간 · 본지 기준') + '<div class="ol-rx ol-rxw"><div class="ol-rxl">' + (read || pitch ? '' : shapeOf(f))
          + '<table class="ol-it ol-irt ol-irt4">' + (read ? '<thead><tr><th scope="col" class="p">포지션</th><th scope="col" class="n">이름</th><th scope="col" class="r">평점</th><th scope="col" class="l">한 줄 평</th></tr></thead>' : '')
          + (function (t) { if (!read || t.length < 9) return t.join(''); var h = Math.ceil(t.length / 2); return t.slice(0, h).join('') + '</table><table class="ol-it ol-irt ol-irt4 ol-irtb">' + '<thead><tr><th scope="col" class="p">포지션</th><th scope="col" class="n">이름</th><th scope="col" class="r">평점</th><th scope="col" class="l">한 줄 평</th></tr></thead>' + t.slice(h).join(''); })(rows.map(function (x, i) { var isSb = function (y) { return y.sb != null ? y.sb : y.m != null && y.m < 45; }, sb = isSb(x), sb0 = i > 0 && isSb(rows[i - 1]); /* rate-cols-v1 (jacob 12-22 '순서를 포지션 이름 평점 이렇게'): 포지션 · 이름 · 평점 · 한 줄 평 */ return (sb && !sb0 ? '<tr class="ol-subh"><td colspan="4">교체로 들어온 선수</td></tr>' : '') + '<tr' + (sb ? ' class="ol-sub"' : '') + '><td class="p">' + esc(fmtPos642(x.pos) || '–') + '</td><td class="n">' + ko(x.n) + (x.m != null && (sb || x.m < 90) ? ' <small>' + (x.on != null ? x.on + '′ 투입' : sb ? (x.m >= 1 ? x.m + '분 출전' : '막판 투입') : x.m + '′') + '</small>' : '') + (x.g ? ' <i class="g">' + new Array(x.g + 1).join('⚽') + '</i>' : '') + (x.a ? ' <i>도움 ' + x.a + '</i>' : '') + '</td><td class="r"><b>' + (x.r ? num(x.r, 1) : '–') + '</b></td><td class="l">' + esc(x.line || '') + '</td></tr>'; })) + '</table></div></div>' : '')
      + (function () { var ap = sto ? null : aiPiece(f); return ap ? '<div class="ol-aip"><small>AI 기자의 시선</small><b>' + esc(ap.title || '') + '</b>' + (Y.aiParas ? Y.aiParas(ap.text) : [ap.text || '']).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + (f.pages > 4 ? '<button type="button" class="ol-golink" data-olpage="2">전문 · 다음 경기 프리뷰는 3면 ›</button>' : '') + '</div>' : ''; })()
      + (read ? '<p class="ol-sm ol-coljump"><button type="button" class="ol-golink" data-olpage="4">칼럼 「승부의 이면」 ▶ <b>5면</b></button></p>' : '')   // col-in-v1 (jacob 12-22 A안): the 별책 column now lives on 5면
      + foot(f, '2면 · 경기 분석'));
  };
  P3.daily = function (f, columnOnly) {
    var pk = picker(f, 'daily3'), d = f.d, st = d.status || {}, cl = shortClub(f.club), b = d.board || {}, fan = d.fans || {}, inj = f.latest ? (d.injuries || []).slice(0, 4) : [], arr = f.latest ? ((d.market || {}).arrivals || []).slice(-3).reverse() : [];
    var col = [];
    col.push(fr(pk(['top4|리그 {pos}위. 숫자만 보면 기대 이상이다. 다만 시즌은 길고, 지금 순위가 끝까지 간다는 보장은 없다.', 'top4|{pos}위라는 자리는 칭찬이자 숙제다. 위에서 버티는 법을 배워야 한다.', 'low|순위표 아래쪽은 늘 조급함을 부른다. 지금 필요한 건 한 경기씩의 침착함이다.', 'W|이긴 날일수록 냉정해야 한다. 오늘 승리에도 고칠 장면은 분명히 있었다.', 'L|진 날의 칼럼은 쓰기 어렵다. 그래도 한 경기로 시즌을 판단할 수는 없다.', 'D|무승부는 해석하기 나름이다. 본지는 절반의 성공으로 본다.', '이번 주 {club}를 한 문장으로 정리하면 이렇다. 아직 완성되지 않았지만, 방향은 보인다.']), f));
    if (f.latest && st.played) col.push(cl + jo(cl, '은', '는') + ' ' + st.played + '경기에서 ' + (st.won || 0) + '승 ' + (st.drawn || 0) + '무 ' + (st.lost || 0) + '패, ' + (st.goalsFor != null ? st.goalsFor + '득점 ' + st.goalsAgainst + '실점' : '') + '을 기록 중이다.' + (st.ppg ? ' 경기당 승점은 ' + num(st.ppg, 1) + '.' : '') + (st.gap != null && st.leader ? ' 선두 ' + st.leader + jo(st.leader, '과', '와') + '는 ' + Math.abs(st.gap) + '점 차.' : ''));
    if (f.latest && (b.overall || fan.label)) col.push((b.overall ? '이사회 평가는 ‘' + b.overall + '’' : '') + (b.overall && fan.label ? ', ' : '') + (fan.label ? '팬 분위기는 ‘' + fan.label + '’' : '') + '이다. ' + pk(['기대가 커질수록 부담도 커진다.', '다음 몇 경기가 이 분위기를 결정할 것이다.', '분위기는 결과를 따라간다. 결국 이겨야 한다.']));
    if (f.latest && (f.d.seasonComplete || st.remaining === 0)) col.push(pk(['시즌은 끝났다. 이제 여름이 답을 줄 차례다.', '마지막 휘슬은 울렸다. 이 시즌의 성적표는 이미 나왔다.', '한 시즌이 이렇게 닫혔다. 다음 장은 여름 이적시장에서 시작된다.']));   // season-over-v1
    else col.push(fr(pk(['다음 상대 {next}전은 이번 주의 진짜 시험이다.', '{next}전에서 오늘의 숙제를 얼마나 풀었는지 보게 될 것이다.', '본지는 {next}전을 이번 달의 분수령으로 본다.']), f));
    if (columnOnly) return '<div class="ol-icol"><div class="ol-icolhd"><span>축구 노트</span><b>' + REP.daily[0] + '</b></div>'
      + col.filter(Boolean).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div>'
      + (arr.length ? IH('이적 소식', '이번 시즌 영입') + '<div class="ol-ilist">' + arr.map(function (x) { return '<div><b>' + ko(x.player) + '</b><span>' + esc(x.club || '') + '에서</span><em>' + esc(x.loan ? '임대' : x.free ? '자유 이적' : x.fee || '') + '</em></div>'; }).join('') + '</div>' : '');
    var rows = tableRows(f, 10), cc = f.latest ? columnOf(f) : columnSeen(f);
    if (cc) return wrapIn('daily', f, '<div class="ol-ikick">칼럼 · 리그</div>' + columnHtml6(f, cc) + '<div class="ol-lg6"><div>' + IH('리그 순위', f.latest ? '오늘 기준' : '지금 기준') + tableHtml(rows) + IH('최근 흐름', '이 경기부터 6경기') + '<div class="ol-iform">' + formStrip(f, 6) + '</div></div></div>'
      + (inj.length ? IH('부상자 명단', '구단 발표') + '<div class="ol-ilist">' + inj.map(function (x) { return '<div><b>' + ko(x.player) + '</b><span>' + esc(x.what || '') + '</span><em>' + esc(x.duration || '') + '</em></div>'; }).join('') + '</div>' : '')
      + foot(f, '3면 · 칼럼 · 리그'));
    return wrapIn('daily', f, '<div class="ol-ikick">리그 · 칼럼</div>'
      + '<div class="ol-icols"><div>' + IH('리그 순위', f.latest ? '오늘 기준' : '지금 기준') + tableHtml(rows) + IH('최근 흐름', '이 경기부터 6경기') + '<div class="ol-iform">' + formStrip(f, 6) + '</div></div>'
      + '<div class="ol-icol"><div class="ol-icolhd"><span>축구 노트</span><b>' + REP.daily[0] + '</b></div>' + col.filter(Boolean).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div></div>'
      + (inj.length ? IH('부상자 명단', '구단 발표') + '<div class="ol-ilist">' + inj.map(function (x) { return '<div><b>' + ko(x.player) + '</b><span>' + esc(x.what || '') + '</span><em>' + esc(x.duration || '') + '</em></div>'; }).join('') + '</div>' : '')
      + (arr.length ? IH('이적 소식', '이번 시즌 영입') + '<div class="ol-ilist">' + arr.map(function (x) { return '<div><b>' + ko(x.player) + '</b><span>' + esc(x.club || '') + '에서</span><em>' + esc(x.loan ? '임대' : x.free ? '자유 이적' : x.fee || '') + '</em></div>'; }).join('') + '</div>' : '')
      + foot(f, '3면 · 리그 · 칼럼'));
  };

  // ── 데일리 휘슬: 2면 영웅과 역적, 3면 독자 투표 · 말말말 ──
  var WS = { 10: ['다른 종목 선수', '평점표 고장 남', '오늘 경기 그 자체'], 9: ['혼자 다른 종목', '오늘의 주인공', '월드클래스 체험판', '상대 팀 악몽'], 8: ['밥값 그 이상', '믿고 보는 이름', '오늘 좀 치던데', '감독이 웃었다', '돈 주고 볼 만했다', '팬들 박수 받음'], 7: ['조용히 다 함', '무난무난', '할 일은 했다', '딱 평균', '실수 없음', '나쁘지 않았다', '성실 그 자체'], 6: ['오늘은 패스', '존재감 실종 신고', '있었나?', '분발 요망', '물음표 한 개', '공이 안 붙었다'], 5: ['다음 주 훈련 1등 출근 요망', '어디 있었나', '잊고 싶은 90분', '오늘은 노코멘트'], 4: ['노코멘트', '할 말이 없다', '집에서 다시 보지 말 것'] };
  function wsLine(sc, used) { var l = WS[sc] || WS[6], c = l.filter(function (x) { return !used[x]; }); if (!c.length) c = (WS[sc + 1] || []).concat(WS[sc - 1] || []).filter(function (x) { return !used[x]; }); var t = c.length ? c[(used.__n = (used.__n || 0) + 7) % c.length] : l[0]; used[t] = 1; return t; }
  // ── paper-v2 pieces (read-mode 1면): record only, no timers, plain markup + CSS ──
  // paper-v2 결과별 특별판 (jacob 12-22 2판 시안 3 '판 자체가 달라져요'): the night decides the edition. Gold 호외 on a night the papers already call an extra and we
  //   did not lose; 흑백판 after a heavy defeat or three straight defeats; 더비 특별판 against the rival. Class + one ribbon on the 1면 head and on the kiosk: CSS only.
  function editionV2(f) { try { var t = tags(f), x = extra(f);
    if (t.derby) return { k: 'derby', label: '더비 특별판', sub: x || '라이벌전' };
    if (f.res === 'L' && (t.lrun || t.big || f.gd <= -3)) return { k: 'mono', label: '흑백판', sub: t.lrun ? '연패가 이어진 날, 사진 없이 글만' : f.gf + '-' + f.ga + ' 패배, 사진 없이 글만' };
    if (x && f.res !== 'L') return { k: 'gold', label: '호외', sub: x };
    if (f.res === 'W' && f.gd >= 3) return { k: 'gold', label: '호외', sub: f.gd + '골 차 대승!' };
  } catch (e) { } return null; }
  function heroV2(f, head, dek, heroN) {
    var cl = shortClub(f.club), home = f.home ? cl : f.opp, away = f.home ? f.opp : cl, hs = f.home ? f.gf : f.ga, as = f.home ? f.ga : f.gf, ev = goalsLine(f);
    var us = ev.filter(function (e) { return e.us; }).map(function (e) { return ko(sur(e.n)) + (e.m != null ? ' ' + e.m + '′' : '') + (e.og ? ' (자책)' : ''); }), th = ev.filter(function (e) { return !e.us; }).map(function (e) { return ko(sur(e.n)) + (e.m != null ? ' ' + e.m + '′' : '') + (e.og ? ' (자책)' : ''); });
    var ed = editionV2(f);
    return '<header class="ol-hero2 r' + f.res + (ed ? ' x' + ed.k : '') + '">' + (ed && !extra(f) ? '<i class="h2x"><b>' + esc(ed.label) + '</b>' + esc(ed.sub) + '</i>' : '') + '<div class="h2l"><span class="k">' + esc(f.comp || '축구') + ' · 경기 리포트 · ' + (f.home ? '홈' : '원정') + '</span><h2>' + head + '</h2><p>' + dek + '</p></div>'
      + (heroN ? '<img class="h2k" src="' + kitOf(f, heroN) + '" alt="">' : '')
      + '<div class="h2s" aria-label="최종 점수 · 홈 팀 먼저"><em>경기 종료</em><div' + ((f.home ? f.res === 'W' : f.res === 'L') ? ' class="w"' : '') + '><span>' + esc(home) + '</span><b>' + hs + '</b></div><div' + ((f.home ? f.res === 'L' : f.res === 'W') ? ' class="w"' : '') + '><span>' + esc(away) + '</span><b>' + as + '</b></div>'
      + (us.length || th.length ? '<small>' + (us.length ? '<i>' + esc(cl) + '</i> ' + us.join(' · ') : '') + (us.length && th.length ? '<br>' : '') + (th.length ? '<i>' + esc(f.opp) + '</i> ' + th.join(' · ') : '') + '</small>' : '')
      + (f.att ? '<small class="att">관중 ' + num(f.att) + '명</small>' : '') + '</div></header>';
  }
  function goalTlV2(f) {
    var ev = goalsLine(f).filter(function (e) { return e.m != null; }); if (!ev.length) return '';
    var mx = Math.max(90, Math.max.apply(null, ev.map(function (e) { return +e.m || 0; })));
    // tl-step-v1 (PC 12-24: 22′ Piroe and 27′ Alysson printed over each other): a goal close to the last one of the same side steps one row out, name and all
    // tl-step-v2 (PC 12-24: 'Austbø' 44′ ran into 'Alysson' 60′, 61′ stood on the key line): the room a name needs comes from its letters, up to three rows a side
    var ends = { u: [], t: [] }, deep = { u: 0, t: 0 }, lo = function (e, x) { var k = e.us ? 'u' : 't', w = Math.max(9, String(sur(e.n) || '').length * 2.1), a = x < 12 ? x - 4 : x > 88 ? x + 4 - w * 2 : x - w, z = a + w * 2, r = 0; while (r < 2 && ends[k][r] != null && a < ends[k][r] + 1) r++; ends[k][r] = Math.max(z, ends[k][r] || 0); deep[k] = Math.max(deep[k], r); return r ? ' lo' + (r > 1 ? ' l3' : '') : ''; };
    var bar = ev.map(function (e, i) { var x = Math.max(3, Math.min(97, Math.round(parseInt(e.m, 10) / mx * 100))); return '<i class="' + (e.us ? 'us' : 'th') + lo(e, x) + (x < 12 ? ' tl' : x > 88 ? ' tr' : '') + '" style="left:' + x + '%"><b>' + e.m + '′</b><span>' + ko(sur(e.n)) + '</span></i>'; }).join('');
    return '<section class="ol-tl2"><h3>골 시간표</h3><div class="bar" style="margin-top:' + deep.u * 26 + 'px;margin-bottom:' + deep.t * 26 + 'px"><u></u>' + bar + '</div><small>전반 · 후반 · 위 = ' + esc(shortClub(f.club)) + ', 아래 = ' + esc(f.opp) + '</small></section>';
  }
  function rateStripV2(f) {
    var rows = (f.rowsPos || f.rows || []).filter(function (x) { return x && x.r && !x.sb; }).slice(0, 11); if (rows.length < 7) return '';
    var top = rows.slice().sort(function (a, b) { return b.r - a.r; })[0];
    return '<section class="ol-rs2" aria-label="선발 평점"><h3>선발 평점 <small>한 줄 평은 2면</small></h3><div>' + rows.map(function (x) { return '<span class="' + (x === top ? 'mom' : x.r >= 8 ? 'hi' : x.r < 6.5 ? 'lo' : '') + '"><small>' + esc(fmtPos642(x.pos || '') || '') + '</small><b>' + num(x.r, 1) + '</b><em>' + ko(sur(x.n)) + '</em></span>'; }).join('') + '</div></section>';
  }
  // paper-v2 재미 면 (jacob 12-22 2판 시안 3 '읽고 끝이 아니라 누르고 모으는 신문'): on 6면 under the cartoon: a three-question quiz from this match's record,
  //   the readers' vote (the existing vote, shown as bars), a sticker album that gains the day's best player when the issue is read, a stamp card of issues
  //   read, and a football fortune picked by the match. One small localStorage record (yagobi.outlets.fun); clicks only, no timers. No coins are given or taken.
  var LSF = 'yagobi.outlets.fun';
  function funGet() { var v = jget(LSF, {}); if (!v.q) v.q = {}; if (!Array.isArray(v.st)) v.st = []; if (!Array.isArray(v.rd)) v.rd = []; return v; }
  function funQuiz(f) { var ev = goalsLine(f).filter(function (e) { return e.m != null; }), h = Y.seedOf(mid(f) + f.gf + f.ga), Q = [], rot = function (a, n) { n = n % a.length; return a.slice(n).concat(a.slice(0, n)); };
    if (ev[0]) { var m0 = ev[0].m, o1 = m0 > 12 ? m0 - 10 : m0 + 20, o2 = m0 < 78 ? m0 + 10 : m0 - 20; Q.push({ q: '이 경기 첫 골은 몇 분에 나왔을까요?', a: m0 + '분', o: rot([m0 + '분', o1 + '분', o2 + '분'], h) }); }
    else Q.push({ q: '이 경기 최종 점수는?', a: f.gf + '-' + f.ga, o: rot([f.gf + '-' + f.ga, (f.gf + 1) + '-' + f.ga, f.gf + '-' + (f.ga + 1)], h) });
    var rs = (f.rows || []).filter(function (r) { return r && r.n && r.r; }).slice().sort(function (x, y) { return y.r - x.r; });
    if (rs.length >= 3) Q.push({ q: '오늘 평점이 가장 높았던 선수는?', a: sur(rs[0].n), o: rot([sur(rs[0].n), sur(rs[1].n), sur(rs[2].n)], h >> 2) });
    var s = f.st || {}; if (s.sh != null && s.osh != null) Q.push({ q: shortClub(f.club) + '의 슈팅은 몇 개였을까요?', a: s.sh + '개', o: rot([s.sh + '개', (s.sh + 4) + '개', Math.max(0, s.sh - 3) + '개'], h >> 4) });
    else if (f.next && f.next.opp) { var ops = (f.d.recent || []).map(function (g) { return g.opp; }).filter(function (o, i, a2) { return o && o !== f.next.opp && a2.indexOf(o) === i; }).slice(0, 2); if (ops.length === 2) Q.push({ q: '다음 상대는 어느 팀일까요?', a: f.next.opp, o: rot([f.next.opp].concat(ops), h >> 4) }); }
    return Q.filter(function (x) { return x.o.filter(function (v, i, a3) { return a3.indexOf(v) === i; }).length === 3; }); }
  function funV2(f) { try {
    var F = funGet(), id = mid(f), ch = false, Q = funQuiz(f), ans = F.q[id] || {};
    if (f.latest && !f.fz) { if (F.rd.indexOf(id) < 0) { F.rd.push(id); if (F.rd.length > 80) F.rd = F.rd.slice(-80); ch = true; }
      if (f.star && f.star.n && !F.st.some(function (x) { return x.n === f.star.n; })) { F.st.push({ n: f.star.n, d: f.date, r: f.star.r }); if (F.st.length > 40) F.st = F.st.slice(-40); ch = true; } }
    if (ch) jset(LSF, F);
    var quiz = Q.length ? '<div class="fn-b fn-quiz"><h5>눌러 푸는 퀴즈 <small>' + Q.length + '문제 · 이 경기 기록에서 냈어요</small></h5>' + Q.map(function (x, i) { var my = ans[i]; return '<p>Q' + (i + 1) + '. ' + esc(x.q) + '</p><div>' + x.o.map(function (o) { var cls = my == null ? '' : o === x.a ? ' ok' : o === my ? ' no' : ' off'; return '<button type="button" data-olquiz="' + i + ':' + esc(o) + '" class="' + cls + '"' + (my != null ? ' disabled' : '') + '>' + esc(o) + (my != null && o === x.a ? ' ✔' : '') + '</button>'; }).join('') + '</div>'; }).join('')
      + (Object.keys(ans).length === Q.length ? '<small class="fn-res">' + Q.filter(function (x, i) { return ans[i] === x.a; }).length + ' / ' + Q.length + ' 맞혔어요</small>' : '') + '</div>' : '';
    var top = (f.rows || []).filter(function (r) { return r && r.n && r.r; }).slice().sort(function (x, y) { return y.r - x.r; }).slice(0, 3), mv = myVote(f), w = top.map(function (r, i) { return Math.pow(Math.max(1, r.r - 5), 3) + (r.n === mv ? 6 : 0) + (Y.seedOf(id + r.n) % 5); }), tw = w.reduce(function (x, y) { return x + y; }, 0) || 1;
    var vote = top.length === 3 ? '<div class="fn-b fn-vote"><h5>독자 투표 · 오늘의 선수 <small>눌러서 참여 · 가상 독자 집계</small></h5>' + top.map(function (r, i) { var pc = Math.round(w[i] * 100 / tw); return '<button type="button"' + VA(f, r.n).replace('class="ol-v', 'class="fn-v ol-v') + '><i style="width:' + pc + '%"></i><img src="' + kitOf(f, r.n) + '" alt=""><b>' + esc(sur(r.n)) + '</b><em>' + pc + '%</em></button>'; }).join('') + (mv ? '<small class="fn-res">' + esc(sur(mv)) + '에게 한 표를 냈어요.</small>' : '') + '</div>' : '';
    var slots = Math.max(8, Math.ceil(F.st.length / 4) * 4), st = F.st.slice(-slots), alb = '<div class="fn-b fn-alb"><h5>선수 스티커 앨범 <small>신문을 읽은 날의 최고 평점 선수 한 장 · ' + F.st.length + '장</small></h5><div>';
    for (var i2 = 0; i2 < slots; i2++) { var x2 = st[i2]; alb += x2 ? '<span class="got' + (f.star && x2.n === f.star.n && x2.d === f.date ? ' new' : '') + '"><img src="' + kitOf(f, x2.n) + '" alt=""><b>' + esc(sur(x2.n)) + '</b></span>' : '<span>?</span>'; }
    alb += '</div></div>';
    var n8 = F.rd.length % 8, full = Math.floor(F.rd.length / 8), stamp = '<div class="fn-b fn-stamp' + (full ? ' gold' : '') + '"><h5>구독 도장판 <small>신문을 읽은 경기마다 한 칸 · 지금까지 ' + F.rd.length + '호' + (full ? ' · ' + full + '판 채움' : '') + '</small></h5><div>';
    for (var j = 0; j < 8; j++) stamp += '<i class="' + (j < n8 || (!n8 && full && F.rd.length) ? 'on' : '') + '">' + (j < n8 || (!n8 && full && F.rd.length) ? '읽음' : j + 1) + '</i>';
    stamp += '</div></div>';
    var h2 = Y.seedOf(id + 'luck'), nm = f.star ? sur(f.star.n) : shortClub(f.club), nx = f.next && f.next.opp ? f.next.opp + '전' : '다음 경기';
    var L1 = ['감독님: 교체 카드가 잘 맞는 날이 와요. ' + nx + ' 후반을 기억하세요.', '감독님: 먼저 넣는 쪽에 복이 있어요. ' + nx + ' 초반이 중요해요.', '감독님: 서두르면 놓쳐요. ' + nx + '은 기다리는 쪽이 웃어요.', '감독님: 벤치에 귀인이 앉아 있어요. 명단을 한 번 더 보세요.', '감독님: 세트피스에 길이 있어요. 코너킥을 아끼지 마세요.', '감독님: 수비 숫자가 행운의 숫자예요. 뒤가 든든하면 앞이 풀려요.'];
    var L2 = [nm + ': 오른발보다 왼발에 운이 있어요.', nm + ': 첫 번째 슈팅이 가장 좋은 슈팅이에요.', nm + ': 동료에게 준 공이 돌아와요.', nm + ': 골대 근처에서 좋은 소식이 있어요.', nm + ': 오늘 쉰 만큼 다음 경기에 뛰어요.'];
    var luck = '<div class="fn-b fn-luck"><h5>🔮 오늘의 축구 운세</h5><p>' + esc(L1[h2 % L1.length]) + '</p><p>' + esc(L2[(h2 >> 3) % L2.length]) + '</p><small>재미로 보는 가상 운세예요.</small></div>';
    // 이름 퍼즐: three names from this match with letters hidden; <details> opens the answer (no script)
    var cl = [], evs = goalsLine(f).filter(function (e) { return e.us && !e.og && e.n; }), rws = (f.rows || []).filter(function (r) { return r && r.n && r.r; }).slice().sort(function (x, y) { return y.r - x.r; });
    if (evs[0]) cl.push([sur(evs[0].n), (evs[0].m != null ? evs[0].m + '분에 ' : '') + '골을 넣은 선수']);
    if (rws[0] && !cl.some(function (c2) { return c2[0] === sur(rws[0].n); })) cl.push([sur(rws[0].n), '평점 ' + num(rws[0].r, 1) + '로 오늘 가장 높았던 선수']);
    if (f.gk && f.gk.n && !cl.some(function (c2) { return c2[0] === sur(f.gk.n); })) cl.push([sur(f.gk.n), '오늘 골문을 지킨 선수']);
    if (rws[1] && cl.length < 3 && !cl.some(function (c2) { return c2[0] === sur(rws[1].n); })) cl.push([sur(rws[1].n), '평점 ' + num(rws[1].r, 1) + '로 둘째였던 선수']);
    cl = cl.filter(function (c2) { return c2[0] && c2[0].length >= 3 && c2[0].length <= 12; }).slice(0, 3);
    var boxes = function (w, open) { return '<span class="fn-w">' + w.split('').map(function (ch2, i) { return '<i' + (open || i === 0 || (i % 3 === 2) ? '' : ' class="b"') + '>' + (open || i === 0 || (i % 3 === 2) ? esc(ch2.toUpperCase()) : '') + '</i>'; }).join('') + '</span>'; };
    var puz = cl.length >= 2 ? '<div class="fn-b fn-puz"><h5>이름 퍼즐 <small>빈칸을 채워 보세요 · 누르면 정답</small></h5>' + cl.map(function (c2, i) { return '<details><summary><b>' + (i + 1) + '.</b> ' + esc(c2[1]) + boxes(c2[0], false) + '</summary>' + boxes(c2[0], true) + '</details>'; }).join('') + '</div>' : '';
    var Tr = []; try { Tr = predTally(f.d) || []; } catch (e3) { }
    var rivals = Tr.length >= 2 && Tr[0].n >= 2 ? (function () { var a2 = Tr[0], z = Tr[Tr.length - 1], ra = REP[a2.k] || [''], rz = REP[z.k] || ['']; return '<div class="fn-b fn-riv"><h5>기자 라이벌전 <small>다음 경기 예상 적중 · ' + a2.n + '경기</small></h5><p><b>1위 ' + esc(ra[0]) + '</b> ' + esc(outName(BY[a2.k], f.d)) + ' · ' + a2.hm + ' / ' + a2.n + (a2.ok ? ' · 스코어까지 ' + a2.ok + '번' : '') + '</p><p><b>꼴찌 ' + esc(rz[0]) + '</b> ' + esc(outName(BY[z.k], f.d)) + ' · ' + z.hm + ' / ' + z.n + '</p><small>' + (a2.hm - z.hm >= 2 ? '격차가 ' + (a2.hm - z.hm) + '경기로 벌어졌어요. 꼴찌 기자는 다음 호에 사과문 한 줄.' : '아직 한 경기 차이예요. 다음 호에서 뒤집힐 수 있어요.') + '</small></div>'; })() : '';
    var nxg = f.next && f.next.opp ? f.next : null, bus = nxg ? '<div class="fn-b fn-ad"><small>가상 광고</small><b>' + esc(nxg.home ? nxg.opp + '전, 홈에서 같이 봐요' : nxg.opp + ' 원정 응원 버스 모집') + '</b><span>' + esc((nxg.date ? Y.md(nxg.date) + ' · ' : '') + (nxg.home ? '경기 두 시간 전 정문 앞 집합' : '새벽 출발 · 자리 ' + (20 + Y.seedOf(id + 'bus') % 25) + '석 남음') + ' · ' + shortClub(f.club) + ' 서포터스') + '</span></div>' : '';
    // keepsake-v1b: once the manager has given this season's own award (덱 기록실), the fun page carries it as a club notice
    try { var kS = Y.loadJson(Y.careerKey(f.d, 'keepsake'), null), kA = ((kS && kS.awards) || []).filter(function (x) { return x.club === (f.d.club || '') && x.sea === (f.d.season || ''); })[0]; if (kA) bus += '<div class="fn-b fn-ad"><small>구단 소식</small><b>🏅 ' + esc(kA.sea + ' 감독이 주는 상 · ' + kA.title) + '</b><span>' + esc(sur(kA.n) + ' 선수가 받았어요. 감독이 직접 이름 붙여 준 상이에요.') + '</span></div>'; } catch (e4) { }
    return '<div class="ol-fun"><div class="ol-ikick">재미 면 · 누르고 모으는 신문</div><div class="fn-g">' + quiz + vote + alb + stamp + puz + rivals + luck + bus + '</div></div>';
  } catch (e) { return ''; } }
  // paper-v2 가판대 (jacob 12-22 2판 시안 1 '경기 날 밤, 경기장 앞 가판대'): the 진열대 becomes a kiosk: lit sign under an awning, eight covers that each
  //   look like their paper (score block, burst, whisper note, play tile, real shot bars, crest, diary note, thread lines), side boards built from what the
  //   stand already keeps (적중판, 지난 호, 스크랩북, 오늘의 숫자), the owner's one line by result, and a still ticker. Markup + CSS only: no timers, no animation.
  function kioskV2(f, d, subs, list) { try {
    var cl = shortClub(f.club), sc = f.gf + ' : ' + f.ga, ev = goalsLine(f).filter(function (e) { return e.us && !e.og; }), s = f.st || {};
    var hash = Y.seedOf(String(f.date) + f.opp + f.gf + f.ga), pick = function (a) { return a[hash % a.length]; };
    var say = f.res === 'W' ? pick([f.gf + '대' + f.ga + '이면 오늘은 금방 동나겠어. 한 부 줄까?', '이긴 날은 장사가 쉬워. 다들 웃으면서 집어 가거든.', '오늘 신문은 넉넉히 받아 놨지. 이런 날은 두 부씩 사 가.', cl + ' 이긴 날엔 거스름돈도 기분 좋게 세지.'])
      : f.res === 'L' ? pick(['오늘은 조용히 한 부만 가져가. 읽고 털어 버려.', '진 날 신문이 더 꼼꼼해. 뭐가 문제였는지 다 적혀 있어.', '이런 날도 있는 거지. 다음 주엔 웃으면서 보자고.', '오늘 1면은 접어서 줄게. 집에 가서 펴 봐.'])
      : pick(['비긴 날은 신문마다 말이 달라. 골라 읽는 재미가 있지.', '한 점이 아쉬운지 고마운지는 읽어 보고 정해.', '오늘은 다들 고개를 갸웃하면서 사 가더라고.']);
    var cover = function (o) { var k = o.k, x = '';
      if (k === 'daily') x = '<div class="k2-sb r' + f.res + '"><b>' + sc + '</b><span>' + esc(ev.slice(0, 3).map(function (e) { return sur(e.n) + (e.m != null ? ' ' + e.m + '′' : ''); }).join(' · ')) + '</span><small>경기 리포트 · 전원 평점 · 칼럼</small></div>';
      else if (k === 'whistle') x = (f.hero ? '<img src="' + kitOf(f, f.hero) + '" alt="">' : '') + '<i class="k2-burst">' + (f.res === 'W' ? '이겼다!' : f.res === 'L' ? '충격!' : '아깝다!') + '</i>';
      else if (k === 'locker') x = '<div class="k2-note">🔑 라커룸에서 들린 말<br>' + esc((scene(f).match(/ol-c-locker"><i>[^<]*<\/i><span>([^<]*)</) || [])[1] || '') + '</div><i class="k2-st">단독</i>';
      else if (k === 'offside') x = '<div class="k2-tv"><u>LIVE</u><i>▶</i><small>' + esc(cl + ' ' + f.gf + '-' + f.ga + ' ' + f.opp) + '</small></div>';
      else if (k === 'pitch') { var mx = Math.max(1, s.sh || 0, s.osh || 0); x = s.sh != null ? '<div class="k2-bars"><u style="height:' + Math.round((s.sh || 0) * 100 / mx) + '%"><em>' + s.sh + '</em></u><u class="o" style="height:' + Math.round((s.osh || 0) * 100 / mx) + '%"><em>' + s.osh + '</em></u><u style="height:' + Math.round((s.sot || 0) * 100 / mx) + '%"><em>' + (s.sot || 0) + '</em></u><u class="o" style="height:' + Math.round((s.osot || 0) * 100 / mx) + '%"><em>' + (s.osot || 0) + '</em></u></div><small class="k2-cap">슈팅 · 유효 슈팅 (붉은색 ' + esc(cl) + ')</small>' + (s.xg != null ? '<i class="k2-xg">xG<br>' + num(s.xg, 2) + '</i>' : '') : rackArt(f, k); }
      else if (k === 'chron') { var cr = crest(f); x = (cr ? '<span class="cr">' + cr + '</span>' : '') + '<i class="k2-st w">편파 보증</i>'; }
      else if (k === 'terrace') x = '<div class="k2-diary">✎ 직관 일기<br>' + esc((scene(f).match(/ol-c-terrace"><i>[^<]*<\/i><span>([^<]*)</) || [])[1] || '') + '</div>';
      else if (k === 'board') x = '<div class="k2-th"><p>ㄴ ' + esc(f.res === 'W' ? '오늘은 다 잘했다 인정' : f.res === 'L' ? '뭐가 문제인지 말해 보자' : '이걸 못 이기네') + '</p><p>ㄴ ' + esc(f.star ? sur(f.star.n) + ' 평점 ' + num(f.star.r, 1) + ' 실화냐' : '평점 스레드 열림') + '</p>' + (f.next ? '<p>ㄴ 다음 ' + esc(f.next.opp || '') + '전도 가자</p>' : '') + '</div>';
      return '<button type="button" class="ol-np k2 ol-n-' + k + '" data-olpull="' + k + '"><div class="mh"' + (k === 'chron' ? ' style="color:#fff!important"' : k === 'board' ? ' style="color:#7fe0a8!important"' : '') + '>' + esc(outName(o, d)) + '</div><div class="hd">' + esc(headline(f, k)) + '</div>' + x + '</button>'; };
    var T = []; try { T = predTally(d) || []; } catch (e1) { }
    var pb = T.length && T[0].n ? T.slice(0, 3).map(function (t, i) { var r = REP[t.k] || ['']; return '<p><span>' + (i + 1) + ' ' + esc(r[0]) + '</span><b>' + t.hm + ' / ' + t.n + '</b></p>'; }).join('') : '<p class="e">두 경기를 치르면 첫 채점이 나와요.</p>';
    var old = (list || []).slice(1, 4).map(function (g, i) { return '<button type="button" data-oldate="' + (i + 1) + '"><span>' + esc(g.opp) + '전</span><i class="r' + esc(g.res || '') + '">' + esc(Y.md(g.date)) + ' ' + g.gf + '-' + g.ga + '</i></button>'; }).join('');
    var sl = []; try { sl = scraps().list.slice(-3).reverse(); } catch (e2) { }
    var nums = [['점수', cl + ' ' + f.gf + ' : ' + f.ga + ' ' + f.opp]]; if (s.sh != null) nums.push(['슈팅', s.sh + ' : ' + s.osh]); if (s.xg != null && s.oxg != null) nums.push(['기대 득점', num(s.xg, 2) + ' : ' + num(s.oxg, 2)]); if (s.pos != null) nums.push(['점유율', s.pos + '%']); if (f.star) nums.push(['최고 평점', sur(f.star.n) + ' ' + num(f.star.r, 1)]);
    var tick = [cl + ' ' + sc + ' ' + f.opp]; if (ev[0]) tick.push(sur(ev[0].n) + (ev[0].m != null ? ' ' + ev[0].m + '분 골' : ' 골')); if (f.pos) tick.push('리그 ' + f.pos + '위'); if (f.next && f.next.opp) tick.push('다음 호 ' + (f.next.date ? Y.md(f.next.date) + ' ' : '') + f.next.opp + (f.next.home ? ' 홈' : ' 원정')); tick.push('신문 ' + subs.length + '부 나왔어요');
    var ed = editionV2(f);
    return '<div class="ol-k2 r' + f.res + (ed ? ' x' + ed.k : '') + '"><div class="awn"></div><div class="k2-sign">' + (ed ? '<i class="k2-x">' + esc(ed.label) + ' · ' + esc(ed.sub) + '</i>' : '') + '<b>야고비 가판대</b><small>' + dateKo(f.date) + ' · ' + scoreLine(f) + ' · 신문을 눌러 뽑아 보세요</small></div>'
      + '<div class="k2-g"><div class="k2-side"><div class="k2-bd chalk"><h5>🏅 기자 적중판</h5>' + pb + '<button type="button" data-olpb="t">전체 보기</button></div>'
      + (old ? '<div class="k2-bd"><h5>지난 호 걸이</h5><div class="k2-old">' + old + '</div></div>' : '')
      + '<div class="k2-bd say"><h5>📣 가판대 아저씨</h5><p>“' + esc(say) + '”</p></div></div>'
      + '<div class="k2-covers">' + subs.map(cover).join('') + '</div>'
      + '<div class="k2-side"><div class="k2-bd cork"><h5>📌 스크랩북 벽</h5>' + (sl.length ? sl.map(function (x2) { return '<p class="pin">' + esc((x2.hl || x2.t || x2.k || '') + '') + '</p>'; }).join('') : '<p class="e">1면의 ☆ 스크랩을 누르면 여기에 붙어요.</p>') + '<button type="button" data-olbook="t">스크랩북 열기</button></div>'
      + '<div class="k2-bd"><h5>오늘의 숫자</h5>' + nums.map(function (n2) { return '<p><span>' + esc(n2[0]) + '</span><b>' + esc(n2[1]) + '</b></p>'; }).join('') + '</div></div></div>'
      + '<div class="k2-tick">' + tick.map(function (t2) { return '<span>● ' + esc(t2) + '</span>'; }).join('') + '</div></div>';
  } catch (e) { return ''; } }
  function rackArt(f, k) { try { if (k === 'whistle' && f.hero) return '<img src="' + kitOf(f, f.hero) + '" alt="">'; if (k === 'locker') { var n2 = f.star && f.star.n && f.star.n !== f.hero ? f.star.n : f.hero; return n2 ? '<img src="' + kitOf(f, n2) + '" alt="">' : ''; } if (k === 'chron') { var cr = crest(f); return cr ? '<span class="cr">' + cr + '</span>' : (f.hero ? '<img src="' + kitOf(f, f.hero) + '" alt="">' : ''); } if (k === 'offside') return '<i class="pl">▶</i>'; if (k === 'pitch') return '<i class="bars"><u style="height:38%"></u><u style="height:72%"></u><u style="height:54%"></u><u style="height:90%"></u></i>'; } catch (e) { } return ''; }   // rack-art-v1: one picture per paper, not the same shirt five times
  function p2Fill(f) { var a = '', b2 = ''; try { a = dailyStats(f, '경기 기록') || ''; } catch (e) { } try { b2 = readNumbers(f) || ''; } catch (e2) { } return (a || b2) ? '<div class="ol-p2fill">' + a + b2 + '</div>' : ''; }   // p2-fill-v1
  P2.whistle = function (f) {
    var pk = picker(f, 'whistle2'), hero = f.star, zero = f.worst, ev = goalsLine(f), cl = shortClub(f.club);
    var hl1 = hero ? esc(fr(pk(['{star}, 오늘 밤 이 동네 왕', '{star} 없었으면 어쩔 뻔', '{star}, 평점표를 찢었다', 'W|{star}가 다 했다(진짜로)', 'L|진 날에도 {star}만은 빛났다', 'D|{star}, 혼자 이기려고 했다']), f)) : '';
    var hl2 = zero ? esc(fr(pk(['{worst}, 오늘은 집에 일찍 가자', '{worst}, 공이랑 싸웠나', '{worst}, 다음 주엔 다르겠지(제발)', '{worst}, 경기장에 있었다는 증거 찾습니다']), f)) : '';
    var all = f.rows.slice(0, 14), UW = { __n: f.seed % 5 }, UL = { __n: f.seed % 3 };
    return wrapIn('whistle', f, '<div class="ol-wpt"><span>휘슬 2면</span><b>영웅과 역적</b><em>' + scoreLine(f) + '</em></div>'
      + (!hero && !zero && !f.rows.length ? '<p class="ol-ip">이 경기는 선수별 기록이 없어 영웅도 역적도 못 뽑았다. 본지도 억울하다.</p>' + p2Fill(f) : '')
      + '<div class="ol-hz">' + (hero ? '<div class="h"><small>오늘의 영웅</small><img src="' + kitOf(f, hero.n) + '" alt=""><h3>' + hl1 + '</h3><p><b>' + num(hero.r, 1) + '</b>/10 · ' + esc(wsLine(Math.max(4, Math.min(10, Math.round(hero.r))), UW)) + '</p></div>' : '')
      + (zero ? '<div class="z"><small>오늘의 역적</small><img src="' + kitOf(f, zero.n) + '" alt=""><h3>' + hl2 + '</h3><p><b>' + num(zero.r, 1) + '</b>/10 · ' + esc(wsLine(Math.max(4, Math.min(10, Math.round(zero.r))), UW)) + '</p></div>' : '') + '</div>'
      + (ev.length ? '<div class="ol-wgl"><h5>골! 골! 골!</h5>' + ev.map(function (e) { return '<div class="' + (e.us ? 'us' : 'th') + '"><em>' + (e.m != null ? e.m + '′' : '–') + '</em><b>' + ko(e.n) + (e.og ? ' <small>자책</small>' : '') + '</b><span>' + (e.us ? esc(pk(['터졌다!', '꽂았다!', '들어갔다!', '그물이 울었다!'])) : esc(pk(['아…', '하필…', '왜…', '먹혔다'])) ) + '</span><i>' + e.s + '</i></div>'; }).join('') + '</div>' : '')
      + (all.length ? '<div class="ol-wall"><h5>휘슬 전원 평점 <small>10점 만점 · 반박 시 독자 투표로</small></h5>' + all.map(function (x) { var sc = Math.max(4, Math.min(10, Math.round(x.r))); return '<div><em>' + sc + '</em><b>' + ko(x.n) + '</b><span>' + esc(wsLine(sc, UL)) + '</span></div>'; }).join('') + '</div>' : '')
      + (function () { var pv = prevF(f), w = pv && pv.worst; if (!w) return ''; var now = f.rows.filter(function (x) { return sur(x.n) === sur(w.n); })[0], v = !now ? ['', '이번 경기 결장. 휘슬은 기다린다.'] : now.r >= 7 ? ['ok', '명예 회복! 평점 ' + num(now.r, 1) + '. 본지가 사과한다(조금).'] : now.r < 6.3 ? ['no', '또 역적 후보. 평점 ' + num(now.r, 1) + '. 본지는 지켜보고 있다.'] : ['hm', '본전. 평점 ' + num(now.r, 1) + '. 다음 주가 진짜 시험.']; return '<div class="ol-fol ' + v[0] + '"><small>지난 호 역적, 이번 주는?</small><b>' + ko(w.n) + ' <i>지난 경기 ' + num(w.r, 1) + '</i></b><span>' + esc(v[1]) + '</span></div>'; })()
      + foot(f, '2면 · 글 ' + REP.whistle[0] + ' 기자'));
  };
  P3.whistle = function (f) {
    var pk = picker(f, 'whistle3'), top = f.rows.slice(0, 3), pct = seedPct(f, 'mom', top.length || 1), s = f.st, cl = shortClub(f.club);
    var mm = [f.star ? [fr(pk(['W|“{star} 유니폼, 오늘 하나 더 샀다.”', 'W|“{star} 보려고 표 샀는데 본전 뽑았다.”', 'W|“{star}? 오늘은 그냥 다른 사람이었다.”', 'L|“{star} 혼자 뛰는 줄 알았다.”', 'L|“{star}한테 미안한 경기.”', 'D|“{star} 말고는 기억이 잘 안 난다.”', 'D|“{star:이/가} 한 골만 더 넣었으면…”']), f), pk(['북쪽 스탠드 독자', '휘슬 제보 전화', '매점 줄 독자'])] : null,
      f.worst ? [fr(pk(['“{worst}? 오늘 경기장에 왔었나요?”', '“{worst}, 다음 경기는 꼭 보여 주세요.”', '“{worst} 대신 우리 동네 조기축구 에이스를 추천합니다.”', '“{worst} 평점 보고 내 눈을 의심했다.”']), f), pk(['휘슬 독자 게시판', '익명 제보', '원정석 독자'])] : null,
      [fr(pk(['W|“{opp} 팬들, 집에 가는 길이 조용했다.”', 'W|“{opp} 감독 표정 봤어? 그게 오늘의 하이라이트.”', 'L|“{opp}한테 지다니, 저녁이 안 넘어간다.”', 'L|“{opp} 팬들 노래가 아직도 귀에 맴돈다.”', 'D|“{opp:이랑/랑} 비긴 건… 음, 모르겠다.”', 'D|“승점 1, 반은 웃고 반은 운다.”']), f), pk(['택시 기사님', '경기장 앞 분식집 사장님', '휘슬 독자'])]].filter(Boolean);
    var q = fr(pk(['오늘 {opp} 수비진, 몇 점?|10점 만점에 2점|그래도 3점|노코멘트', '{club} 다음 경기 스코어는?|3-0 이상|1-0 짠물|생각하기 싫다', 'W|오늘 승리 공은 누구에게?|감독|{star}|매점 핫도그', 'L|오늘 패배, 누구 탓?|잔디|날씨|월요일', 'D|이 무승부, 승점 1인가 2를 잃은 건가?|1을 얻었다|2를 잃었다|모르겠다']), f).split('|');
    var qp = seedPct(f, 'q', 3);
    return wrapIn('whistle', f, '<div class="ol-wpt"><span>휘슬 3면</span><b>독자 투표 · 말말말</b><em>' + esc(Y.md(f.date)) + '</em></div>'
      + (top.length ? '<div class="ol-wvote"><h5>독자 투표: 오늘 최고는? <small>눌러서 내 표</small></h5>' + top.map(function (x, i) { return '<div' + VA(f, x.n) + '><img src="' + kitOf(f, x.n) + '" alt=""><b>' + ko(x.n) + MV(f, x.n) + '</b><i style="width:' + pct[i] + '%"></i><em>' + pct[i] + '%</em></div>'; }).join('') + '<small>휘슬 독자 ' + num(1200 + f.seed % 4000) + '명 참여 · 중복 투표 가능(죄송)</small></div>' : '')
      + '<div class="ol-wfish"><h5>휘슬 낚시 투표</h5><b>' + esc(q[0]) + '</b>' + q.slice(1).map(function (o, i) { return '<div><span>' + esc(o) + '</span><i style="width:' + qp[i] + '%"></i><em>' + qp[i] + '%</em></div>'; }).join('') + '</div>'
      + (mm.length ? '<div class="ol-wpeek"><h5>휘슬 말말말 <small>독자 목소리 · 지어낸 거예요</small></h5>' + mm.map(function (x) { return '<p><b>' + esc(x[0]) + '</b><span>— ' + esc(x[1]) + '</span></p>'; }).join('') + '</div>' : '')
      + '<div class="ol-wnums">' + [[s.sh != null ? s.sh : f.gf, s.sh != null ? '우리 슈팅' : '넣은 골'], [f.att ? num(f.att) : '–', '관중'], [s.pos != null ? s.pos + '%' : f.ga, s.pos != null ? '점유율' : '실점']].map(function (x) { return '<div><b>' + esc(String(x[0])) + '</b><small>' + x[1] + '</small></div>'; }).join('') + '</div>'
      + (function () { var pv = prevF(f), mv = myVote(pv); if (!pv || !mv) return ''; var now = f.rows.filter(function (x) { return sur(x.n) === sur(mv); })[0]; return '<div class="ol-fol hm"><small>지난 호 독자 투표</small><b>당신의 표: ' + ko(mv) + '</b><span>' + esc(now ? '이번 경기 평점 ' + num(now.r, 1) + (now.r >= 7.5 ? '. 보는 눈이 있으시네요.' : now.r < 6.5 ? '. 이번 주는 조용했어요.' : '.') : '이번 경기는 쉬었어요.') + '</span></div>'; })()
      + spat(f, 'whistle', 'pitch')
      + foot(f, '3면 · 휘슬 독자부'));
  };

  // ── 선데이 라커룸: 2면 이적 가십, 3면 라커룸 생활 ──
  P2.locker = function (f) {
    var pk = picker(f, 'locker2'), RO = roles(f), d = f.d, gd = +String(d.gameDate || '').slice(0, 4), m = d.market || {}, list = [], cap = { con: 0, gol: 0, bench: 0, new: 0, kid: 0 };
    var T = { con: ['{pn}, 재계약 테이블에 커피만 세 잔?', '{pn} 에이전트, 구단 주차장에서 목격?', '{pn}, 계약서 읽다가 안경을 새로 맞췄다?', '{pn} “아직 아무 말도 못 들었다”(본지 상상)'],
      gol: ['{pn} 경기에 낯선 정장 두 명 포착… 빅클럽 스카우트?', '{pn}, 해외 리그 중계를 부쩍 자주 본다?', '{pn} 몸값, 본지 계산기로는 측정 불가', '{pn} 영입전, 세 구단이 눈치 싸움?'],
      bench: ['{pn}, 출전 시간 찾아 임대 고민 중?', '{pn}, 벤치에서 몸 푸는 시간만 시즌 최다?', '{pn}, 감독실 문을 두드릴까 말까 고민 중?'],
      new: ['새 식구 {pn}, 벌써 동네 맛집 지도 완성?', '{pn}, 이적 첫 달 적응 점수는 본지 기준 8점'],
      kid: ['{pn}, 1군 라커 자리 하나 비면 바로 입성?', '유망주 {pn}, 다른 구단 유스 담당자들이 이름을 적어 갔다?'] };
    var add = function (k, p, why, h) { if (list.length >= 7 || cap[k] >= 2) return; cap[k]++; list.push({ n: p.name, why: why, t: fr(pk(T[k]), f).replace(/\{pn\}/g, sur(p.name)), heat: h }); };
    sq(f).slice().sort(function (a2, b2) { return Y.seedOf(a2.name + f.date + 't') - Y.seedOf(b2.name + f.date + 't'); }).forEach(function (p) {
      var cy = p.contract ? +String(p.contract).slice(0, 4) : 0;
      if ((p.goals || 0) >= 4) add('gol', p, '시즌 ' + p.goals + '골', 55 + Y.seedOf(p.name + 'g') % 40);
      else if (cy && cy <= gd + 1) add('con', p, '계약 ' + String(p.contract).slice(0, 7) + ' 만료', 35 + Y.seedOf(p.name + 'c') % 50);
      else if (p.joinedMid) add('new', p, '시즌 중 합류', 20 + Y.seedOf(p.name + 'n') % 30);
      else if (p.age && p.age <= 20 && !RO.played(p.name)) add('kid', p, p.age + '세', 30 + Y.seedOf(p.name + 'k') % 40);
      else if (p.apps != null && p.apps <= 2 && p.age && p.age >= 21 && !RO.played(p.name)) add('bench', p, '출전 ' + (p.apps || 0) + '경기', 20 + Y.seedOf(p.name + 'b') % 50);
    });
    list = list.sort(function (x, y) { return y.heat - x.heat; });
    var arr = (m.arrivals || []).slice(-3).reverse(), dep = (m.departures || []).slice(-3).reverse();
    return wrapIn('locker', f, '<div class="ol-kpt"><span>SUNDAY 라커룸 2면</span><b>이적 가십</b><em>온도는 본지 상상 · 근거는 게임 기록</em></div>'
      + (list.length ? '<div class="ol-kheat">' + list.map(function (x) { return '<div><img src="' + kitOf(f, x.n) + '" alt=""><div><b>' + esc(x.t) + '</b><span><i>근거</i>' + esc(x.why) + '</span></div><div class="th"><u style="height:' + x.heat + '%"></u></div><em>' + x.heat + '°</em></div>'; }).join('') + '</div>' : '<p class="ol-ip">이번 주는 이적설이 조용해요.</p>')
      + (m.paid || arr.length ? '<div class="ol-kbook"><h5>구단 이적 장부 <small>실제 기록</small>' + (Y.yic && arr.some(function (x) { return x.free && !x.loan; }) ? Y.yic('p-free', '', '자유 이적 영입') : '') + '</h5>' + (m.paid ? '<div class="n"><span>쓴 돈<b>' + esc(m.paid) + '</b></span><span>번 돈<b>' + esc(m.received || '-') + '</b></span><span>남은 이적 예산<b>' + esc(m.transferBudget || m.net || '-') + '</b></span></div>' : '')
        + '<div class="io"><div><h6>들어온 선수</h6>' + arr.map(function (x) { return '<p><b>' + ko(x.player) + '</b> ← ' + esc(x.club || '') + ' <em>' + esc(x.loan ? '임대' : x.free ? '자유 이적' : x.fee || '') + '</em></p>'; }).join('') + '</div><div><h6>나간 선수</h6>' + (dep.length ? dep.map(function (x) { return '<p><b>' + ko(x.player) + '</b> → ' + esc(x.club || '') + ' <em>' + esc(x.loan ? '임대' : x.free ? '자유 이적' : x.fee || '') + '</em></p>'; }).join('') : '<p>없음</p>') + '</div></div>'
        + (m.wages ? '<p class="w">주급 ' + esc(m.wages) + ' / 예산 ' + esc(m.wageBudget || '-') + '</p>' : '') + '</div>' : '')
      + '<div class="ol-foot"><span>이적 온도는 지어낸 숫자예요. 실제 협상 · 제안과는 관계없어요.</span></div>');
  };
  P3.locker = function (f) {
    var MO = { Superb: ['최고', 96], 'Very Good': ['아주 좋음', 84], Good: ['좋음', 72], Okay: ['보통', 52], Poor: ['나쁨', 30], 'Very Poor': ['아주 나쁨', 16], Abysmal: ['최악', 8] };
    var s = sq(f), mood = s.filter(function (p) { return MO[p.morale]; }).sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); }).slice(0, 12);
    var RO = roles(f), old = RO.old, kid = RO.kid, mins = RO.mins, gol = RO.gol, nw = RO.nw;
    var plates = [old && ['최고참', old.name, old.age + '세'], kid && ['막내', kid.name, kid.age + '세'], mins && ['철인', mins.name, num(mins.minutes || 0) + '분'], gol && gol.goals && ['골잡이', gol.name, gol.goals + '골'], nw && ['새 식구', nw.name, '시즌 중 합류']].filter(Boolean);
    var gs = gossipItems(f).slice(4, 8);
    return wrapIn('locker', f, '<div class="ol-kpt"><span>SUNDAY 라커룸 3면</span><b>라커룸 생활</b><em>' + dateKo(f.date) + '</em></div>'
      + (plates.length ? '<div class="ol-kplate">' + plates.map(function (x) { return '<div><small>' + x[0] + '</small><img src="' + kitOf(f, x[1]) + '" alt=""><b>' + ko(x[1]) + '</b><span>' + esc(x[2]) + '</span></div>'; }).join('') + '</div>' : '')
      + (mood.length ? '<div class="ol-mood ol-mood2"><h5>라커룸 기분 지도 <small>구단 기록의 ‘기분’ 그대로</small></h5>' + mood.map(function (p) { var mm = MO[p.morale]; return '<div><span>' + ko(p.name) + '</span><i class="' + (mm[1] < 50 ? 'lo' : '') + '" style="--v:' + mm[1] + '%"></i><b>' + esc(mm[0]) + '</b></div>'; }).join('') + '</div>' : '')
      + (gs.length ? '<div class="ol-kstrip"><h5>속닥속닥 더 <small>상상 기사</small></h5><div class="ol-kgs">' + gs.map(function (x, i) { return '<div><em>' + (i + 1) + '</em><div><b>' + esc(x.t) + '</b><span><i>근거</i>' + esc(x.why) + '</span></div></div>'; }).join('') + '</div></div>' : '')
      + '<div class="ol-foot"><span>연애 · 가족 · 건강 · 사건사고 · 돈 이야기는 쓰지 않아요.</span></div>');
  };

  // ── 오프사이드 TV: 커뮤니티, 채널 정보 ──
  P2.offside = function (f) {
    var pk = picker(f, 'offside2'), ev = goalsLine(f), cl = shortClub(f.club), top = f.rows.slice(0, 4), pct = seedPct(f, 'om', top.length || 1), fan = f.d.fans || {};
    var UN = ['[분석] {hero} 폼, 진짜일까?', '{next}전 선발 예상 (90% 확신, 10% 감)', '[단독] {opp} 감독 표정 프레임 분석', '구독자 Q&A: 왜 맨날 제목이 이래요?', '{club} 이번 시즌 베스트 골 TOP5 (3개만 있음)', '렉카 형 직관 브이로그 (화질 주의)', '[긴급] {club} 다음 경기 이기는 법 3가지', '이 장면 보고 의자에서 떨어졌습니다'];
    var un = [fr(pk(UN), f), fr(pk(UN), f), fr(pk(UN), f)];
    var chat = [['1′', '킥오프 ㄱㄱ ' + pk(['오늘 이긴다', '떨린다', '치킨 도착']), 0]];
    ev.forEach(function (e) { chat.push([e.m != null ? e.m + '′' : '–', e.us ? sur(e.n) + (e.og ? ' 자책골' : '') + ' ' + pk(['골!!!!!!!', '미쳤다 ㅋㅋㅋㅋ', '이거지!!!', '들어갔다 ㄷㄷ']) + (e.s ? ' (' + e.s + ')' : '') : pk(['아 실점…', '수비 뭐함', '하… ' + sur(e.n), '이건 막아야지']) + (e.s ? ' (' + e.s + ')' : ''), e.us ? 1 : 2]); });
    chat.push(['90′', f.res === 'W' ? pk(['승리 ㅋㅋㅋ 오늘 잠 다 잤다', '이 맛에 산다', '렉카 형 오늘 썸네일 기대함']) : f.res === 'L' ? pk(['접는다(다음 주에 옴)', '오늘은 리뷰 안 볼래', '할 말 없음']) : pk(['비겼네…', '승점 1 감사합니다', '애매하다 진짜']), 0]);
    return wrapIn('offside', f, '<div class="ol-opt"><b>커뮤니티</b><span>오프사이드 TV · ' + esc(Y.md(f.date)) + '</span></div>'
      + (top.length ? '<div class="ol-opoll"><h5>📊 투표 · 오늘의 MOM은? <small>눌러서 내 표</small></h5>' + top.map(function (x, i) { return '<div' + VA(f, x.n) + '><span>' + ko(x.n) + MV(f, x.n) + '</span><i style="width:' + pct[i] + '%"></i><em>' + pct[i] + '%</em></div>'; }).join('') + '<small>투표 ' + num(3000 + f.seed % 9000) + '회 · 실제 평점 1위는 ' + (f.star ? ko(f.star.n) + ' ' + num(f.star.r, 1) : '-') + '</small></div>' : '')
      + '<div class="ol-ochat"><h5>💬 라이브 채팅 다시 보기 <small>골 시간은 실제 기록</small></h5>' + chat.map(function (c, i) { return '<div class="c' + c[2] + '"><em>' + esc(c[0]) + '</em><b>' + esc(['@치킨먹으며봄', '@렉카감별사', '@원정석토박이', '@전술충', '@3년째시즌권'][(f.seed + i) % 5]) + '</b><span>' + esc(c[1]) + '</span></div>'; }).join('') + '</div>'
      + (f.latest && (fan.mood != null || (fan.trends || []).length) ? '<div class="ol-otrend"><h5>🔥 팬 분위기</h5>' + (fan.mood != null ? '<div class="m"><i style="width:' + Math.max(4, Math.min(100, fan.mood)) + '%"></i><b>' + esc(fan.label || '') + ' ' + fan.mood + '</b></div>' : '') + (fan.trends || []).slice(0, 4).map(function (t) { return '<span>#' + esc(String(t).replace(/^#+/, '')) + '</span>'; }).join('') + '</div>' : '')
      + '<div class="ol-onext"><h5>다음 동영상</h5>' + un.map(function (t, i) { return '<div><i style="background:' + ['var(--uic3_17_2, #facc15)', 'var(--uic1_12_2, #dc2626)', 'var(--uin11, #1f2937)'][i] + '"><s>' + (4 + (f.seed + i * 3) % 9) + ':' + ('0' + ((f.seed * (i + 2)) % 60)).slice(-2) + '</s></i><span><b>' + esc(t) + '</b><small>오프사이드 TV · 조회수 ' + (2 + (f.seed + i * 5) % 30) + '만회</small></span></div>'; }).join('') + '</div>'
      + '<div class="ol-foot"><span>채팅 · 투표는 지어낸 거예요. 골 시간 · 평점은 경기 기록 그대로예요.</span></div>');
  };
  P3.offside = function (f) {
    var d = f.d, past = (d.recent || []).slice(f.idx + 1, f.idx + 6), cl = shortClub(f.club);
    var vids = past.map(function (g, i) { var acc = 35 + Y.seedOf(g.date + g.opp + 'acc') % 60; return { t: (g.res === 'W' ? '[속보] ' + cl + ' 지금 난리남' : g.res === 'L' ? '[긴급] ' + cl + ' 큰일 났다' : cl + ' 이게 맞냐') + ' (' + g.opp + '전 ' + g.gf + '-' + g.ga + ')', acc: acc, v: 2 + Y.seedOf(g.date + 'v') % 40, date: g.date }; });
    var avg = vids.length ? Math.round(vids.reduce(function (a, b) { return a + b.acc; }, 0) / vids.length) : 0;
    var pred = f.next ? cl + ' ' + (3 + f.seed % 3) + '-0 승' : null;
    return wrapIn('offside', f, '<div class="ol-opt"><b>채널 정보</b><span>오프사이드 TV · 구독자 38.2만명</span></div>'
      + '<div class="ol-ostat"><div><b>' + avg + '%</b><small>최근 영상 평균 정확도<br>(야고비 팩트체크)</small></div><div><b>' + vids.length + '</b><small>최근 경기 영상</small></div><div><b>' + num(12 + f.seed % 30) + '%</b><small>스코어 예측 적중률</small></div></div>'
      + (vids.length ? '<div class="ol-ovids"><h5>지난 영상</h5>' + vids.map(function (v, i) { return '<div><i style="background:' + ['var(--uic3_17_2, #facc15)', 'var(--uic1_12_2, #dc2626)', 'var(--uin11, #1f2937)', 'var(--uic9_11_2, #2563eb)', 'var(--uic5_13_2, #16a34a)', 'var(--uic10_11_2, #7c3aed)'][i % 6] + '"></i><span><b>' + esc(v.t) + '</b><small>조회수 ' + v.v + '만회 · ' + esc(Y.md(v.date)) + '</small></span><em class="' + (v.acc >= 70 ? 'ok' : v.acc >= 50 ? 'hm' : 'no') + '">정확도 ' + v.acc + '%</em></div>'; }).join('') + '</div>' : '')
      + (pred ? '<div class="ol-opred"><small>렉카 형의 다음 경기 예측</small><b>' + esc(f.next.opp) + '전: ' + esc(pred) + '</b><span>야고비 메모: 이 채널의 스코어 예측은 대부분 빗나가요.</span></div>' : '')
      + followPred(f, 'offside') + spat(f, 'offside', 'daily')
      + '<div class="ol-foot"><span>채널 · 영상은 지어낸 거예요. 스코어는 경기 기록 그대로예요.</span></div>');
  };

  // ── 인사이드 피치: 2면 선수 데이터, 3면 순위 · 흐름 ──
  P2.pitch = function (f) {
    var m = menOf(f), cl = shortClub(f.club), has = function (k) { return m.some(function (x) { return x[k] != null && x[k] !== 0; }); };
    var cols = [['rating', '평점', 1], ['goals', '골', 0], ['assists', '도움', 0], ['xg', 'xG', 2], ['shots', '슈팅', 0], ['keyPasses', '키패스', 0], ['tackles', '태클', 0], ['interceptions', '가로채기', 0], ['saves', '선방', 0]].filter(function (c) { return has(c[0]); });
    var rows = m.slice().sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });
    var xgL = m.filter(function (x) { return x.xg > 0.04; }).sort(function (a2, b2) { return b2.xg - a2.xg; }).slice(0, 8), xgMax = Math.max.apply(null, xgL.map(function (x) { return x.xg; }).concat([0.5]));
    var G = { 수비: /GK|CB|RB|LB|WB|D/, 미드필더: /DM|CM|AM|M/, 공격: /ST|F|W|S/ }, grp = [];
    ['수비', '미드필더', '공격'].forEach(function (g) { var r = f.rows.filter(function (x) { var p = String(x.pos || ''); return g === '수비' ? /^(GK|CB|RB|LB|RWB|LWB|D)/.test(p) : g === '미드필더' ? /^(CDM|DM|CM|CAM|AM|LM|RM|M)/.test(p) : /^(ST|CF|LW|RW|F|S)/.test(p); }); if (r.length) grp.push([g, r.reduce(function (a2, b2) { return a2 + b2.r; }, 0) / r.length, r.length]); });
    var best = function (k) { return m.slice().sort(function (a, b) { return (b[k] || 0) - (a[k] || 0); })[0]; };
    var tiles = [['xg', '가장 위협적', 'xG'], ['keyPasses', '가장 창의적', '키패스'], ['tackles', '가장 부지런한 수비', '태클'], ['km', '가장 많이 뛴', 'km']].filter(function (t) { return has(t[0]); }).slice(0, 3).map(function (t) { var b = best(t[0]); return [t[1], sur(b.name), (t[0] === 'xg' ? num(b[t[0]], 2) : b[t[0]]) + ' ' + t[2]]; });
    var fin = m.filter(function (x) { return x.xg != null && (x.goals || 0) > 0; }).sort(function (a2, b2) { return ((b2.goals || 0) - b2.xg) - ((a2.goals || 0) - a2.xg); })[0];
    if (tiles.length < 3 && fin) tiles.push(['가장 효율적', sur(fin.name), (fin.goals || 0) + '골 / ' + num(fin.xg, 2) + ' xG']);
    if (tiles.length < 3 && f.star) tiles.push(['평점 1위', sur(f.star.n), num(f.star.r, 1) + '점']);
    if (tiles.length < 3 && grp.length) { var gb = grp.slice().sort(function (a2, b2) { return b2[1] - a2[1]; })[0]; tiles.push(['가장 좋았던 라인', gb[0], '평균 ' + num(gb[1], 2) + '점']); }
    if (!rows.length) return wrapIn('pitch', f, '<div class="ol-ppt"><b>선수 데이터</b></div><p class="ol-ip">이 경기는 선수별 기록이 없어요. 경기 중 야고비를 켜 두면 다음 경기부터 채워져요.</p>' + p2Fill(f));
    return wrapIn('pitch', f, '<div class="ol-ppt"><b>선수 데이터</b><span>' + scoreLine(f) + ' · ' + esc(cl) + ' 선수 ' + rows.length + '명</span></div>'
      + (tiles.length ? '<div class="ol-ptiles">' + tiles.map(function (t) { return '<div><small>' + esc(t[0]) + '</small><b>' + esc(t[1]) + '</b><em>' + esc(String(t[2])) + '</em></div>'; }).join('') + '</div>' : '')
      + (xgL.length ? '<div class="ol-pxg"><h5>선수별 기대 득점과 실제 골 <small>막대 = xG · 점 = 골</small></h5>' + xgL.map(function (m) { return '<div><span>' + ko(m.name) + '</span><i><u style="width:' + Math.round(m.xg / xgMax * 100) + '%"></u>' + new Array((m.goals || 0) + 1).join('<s></s>') + '</i><b>' + num(m.xg, 2) + '</b><em>' + (m.goals || 0) + '골</em></div>'; }).join('') + '</div>' : '')
      + (grp.length ? '<div class="ol-pgrp"><h5>포지션별 평균 평점</h5>' + grp.map(function (g) { return '<div><span>' + g[0] + '</span><i style="width:' + Math.round((g[1] - 5) / 4 * 100) + '%"></i><b>' + num(g[1], 2) + '</b><small>' + g[2] + '명</small></div>'; }).join('') + '</div>' : '')
      + '<div class="ol-pwrap"><table class="ol-it ol-ptab"><tr><th>선수</th>' + cols.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '</tr>' + rows.map(function (x) { return '<tr><td>' + ko(x.name) + '</td>' + cols.map(function (c) { var v = x[c[0]]; return '<td>' + (v == null ? '–' : c[2] ? num(v, c[2]) : v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>'
      + '<div class="ol-foot"><span>야고비가 경기 중에 모은 기록 그대로예요.</span></div>');
  };
  P3.pitch = function (f) {
    var d = f.d, tb = (d.table || []).slice(0, 20), mx = Math.max.apply(null, tb.map(function (r) { return r.points || 0; }).concat([1])), rec = (f.fz ? [f.fz] : (d.recent || []).slice(f.idx, f.idx + 8)).reverse(), R = d.records || {}, st = d.status || {};
    var sc = sq(f).filter(function (p) { return p.goals; }).sort(function (a, b) { return b.goals - a.goals; }).slice(0, 5), gmx = sc.length ? sc[0].goals : 1;
    var gm = Math.max.apply(null, rec.map(function (g) { return Math.max(g.gf, g.ga); }).concat([1]));
    return wrapIn('pitch', f, '<div class="ol-ppt"><b>순위 · 흐름</b><span>' + esc(f.comp || '리그') + '</span></div>'
      + (tb.length ? '<div class="ol-ptbl"><h5>승점 막대</h5>' + tb.map(function (r) { return '<div class="' + (r.mine ? 'us' : '') + '"><em>' + r.pos + '</em><span>' + esc(r.team) + '</span><i style="width:' + Math.round((r.points || 0) / mx * 100) + '%"></i><b>' + r.points + '</b></div>'; }).join('') + '</div>' : '')
      + (rec.length ? '<div class="ol-pflow"><h5>최근 ' + rec.length + '경기 득실 <small>위 = 넣은 골 · 아래 = 먹은 골</small></h5><div class="g">' + rec.map(function (g) { return '<div><i class="f" style="height:' + Math.round(g.gf / gm * 100) + '%"></i><i class="a" style="height:' + Math.round(g.ga / gm * 100) + '%"></i><small>' + esc(String(g.opp)) + '</small></div>'; }).join('') + '</div></div>' : '')
      + '<div class="ol-pcols">' + (sc.length ? '<div class="ol-pgol"><h5>팀 득점 순위</h5>' + sc.map(function (p) { return '<div><span>' + ko(p.name) + '</span><i style="width:' + Math.round(p.goals / gmx * 100) + '%"></i><b>' + p.goals + '</b></div>'; }).join('') + '</div>' : '')
      + '<div class="ol-prec"><h5>시즌 기록</h5>' + [st.ppg ? ['경기당 승점', num(st.ppg, 1)] : null, R.cleanSheets != null ? ['무실점 경기', R.cleanSheets] : null, R.longestWin ? ['최다 연승', R.longestWin] : null, R.biggestWin ? ['최다 점수 차 승', R.biggestWin.gf + '-' + R.biggestWin.ga + ' ' + R.biggestWin.opp] : null].filter(Boolean).map(function (x) { return '<p><span>' + x[0] + '</span><b>' + esc(String(x[1])) + '</b></p>'; }).join('') + '</div></div>'
      + '<div class="ol-foot"><span>순위표 · 기록은 지금 기준이에요.</span></div>');
  };

  // ── {클럽} 크로니클: 2면 칼럼 · 독자 편지, 3면 라이벌 · 다음 상대 ──
  P2.chron = function (f) {
    var pk = picker(f, 'chron2'), cl = shortClub(f.club), b11 = f.rows.slice(0, 11);
    var L = ['W|우리 아이가 오늘 처음 경기장에 왔어요. 이겼어요. 이제 이 아이는 평생 {club} 팬입니다.', 'W|{hero}, 우리 집 강아지 이름을 바꿀까 고민 중입니다.', 'W|30년째 시즌권. 오늘 같은 날이 있어서 계속 삽니다.', 'L|오늘 졌지만 다음 주에도 갑니다. 그게 팬이니까요.', 'L|편집장님, 오늘 칼럼 기대합니다. 위로가 필요해요.', 'L|버스에서 아무도 말을 안 했어요. 그래도 내리면서 다 같이 노래했어요.', 'D|비긴 날의 맥주는 반만 시원합니다.', 'D|한 골만 더… 일주일 내내 생각날 것 같아요.', '매점 핫도그 가격 좀 그대로 두세요. 부탁입니다.', '원정석 자리 좀 더 늘려 주세요. 다 같이 가고 싶어요.'];
    var who = ['북쪽 스탠드 박○○ 씨', '시즌권 30년 차 김○○ 씨', '원정 버스 단골 이○○ 씨', '초등학생 팬 정○○ 군'];
    var c = [fr(pk(['W|솔직히 말하겠다. 오늘 같은 경기를 보려고 우리는 일주일을 버틴다. {sc}, 이 숫자를 액자에 걸고 싶다.', 'W|{opp} 팬들에게 위로를 전한다. 진심은 아니다.', 'W+big|{gf}골. 상대가 불쌍할 정도였다. 본지는 자비가 없다.', 'L|오늘은 운이 없었다. 축구는 원래 공정하지 않다. 그래도 우리는 {club}다.', 'L|패배는 아프다. 하지만 이 팀은 지난 시즌보다 분명히 나아졌다. 그걸 잊지 말자.', 'D|이길 수 있었다. 아니, 이겼어야 했다. 승점 1은 받아들이되, 만족하지는 말자.', 'D|무승부. 이기지 못한 밤은 늘 길다. 그래도 내일 해는 뜬다.']), f),
      fr(pk(['{hero}에 대해 한마디 하자. 본지는 그를 시즌 초부터 믿었다. 다른 신문들은 몰랐다.', 'sub|감독의 교체 타이밍은 오늘도 완벽했다(본지 편집장은 감독 편이다).', '이번 주 본지 편집실 화이트보드에는 {hero}의 이름이 크게 적혀 있다.', '{star}의 평점을 보라. 숫자는 거짓말을 하지 않는다. 가끔만 한다.']), f),
      fr(pk(['다음은 {next}. 본지는 이미 예상 스코어를 정해 두었다. 우리 쪽 숫자가 더 크다.', '!L|{next}전에서 오늘의 기세를 이어 가자. 경기장은 우리 노래로 가득할 것이다.', '마지막으로, 다른 신문들이 뭐라고 하든 신경 쓰지 말자. 우리에겐 크로니클이 있다.']), f)];
    return wrapIn('chron', f, '<div class="ol-cpt"><b>편집장 칼럼</b><span>' + esc(cl) + ' 크로니클 · 2면</span></div>'
      + '<div class="ol-ccol"><div class="ol-ccolhd">' + ini(REP.chron[0], 'var(--olc,#c8102e)') + '<div><b>' + REP.chron[0] + ' 편집장</b><small>' + REP.chron[1] + ' · “우리는 중립이 아니다”</small></div></div><h3>' + esc(fr(pk(['W|이게 {club}다', 'W|의심한 사람, 손 들어 보자', 'L|고개 숙이지 마라', 'L|한 경기로 우리를 판단하지 마라', 'D|절반의 기쁨, 절반의 다짐']), f)) + '</h3>' + c.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div>'
      + (b11.length ? '<div class="ol-cb11"><h5>이번 주 우리 베스트 ' + b11.length + ' <small>평점 순</small></h5><div>' + b11.map(function (x) { return '<span><b>' + num(x.r, 1) + '</b>' + ko(x.n) + '<small>' + esc(fmtPos642(x.pos) || '') + '</small></span>'; }).join('') + '</div></div>' : '')
      + '<div class="ol-cref"><b>본지 심판 평점</b><em>' + (f.res === 'L' ? 2 : f.res === 'D' ? 4 : 6) + '/10</em><span>' + esc(f.res === 'W' ? '오늘은 봐준다.' : f.res === 'L' ? '할 말이 많지만 지면이 부족하다.' : '애매했다. 우리 쪽으로 애매했어야 했다.') + '</span></div>'
      + '<div class="ol-clet"><h5>독자 편지</h5>' + [0, 1, 2].map(function (i) { return '<p>“' + esc(fr(pk(L), f)) + '”<small>— ' + who[(f.seed + i) % who.length] + '</small></p>'; }).join('') + '</div>'
      + foot(f, '2면 · 편집장 칼럼 · 독자부'));
  };
  P3.chron = function (f) {
    var pk = picker(f, 'chron3'), d = f.d, cl = shortClub(f.club), rv = d.extras && d.extras.rival, b = d.board || {}, sp = d.supporters || {}, nx = f.next, ot = nx ? (d.table || []).filter(function (r) { return r.team === nx.opp; })[0] : null;
    return wrapIn('chron', f, '<div class="ol-cpt"><b>라이벌 · 다음 상대</b><span>' + esc(cl) + ' 크로니클 · 3면</span></div>'
      + (rv && rv.team ? '<div class="ol-criv"><h5>라이벌 코너 · ' + esc(rv.team) + ' <small>' + esc(rv.subtitle || '') + '</small></h5><div class="n"><span>' + (rv.won || 0) + '<small>승</small></span><span>' + (rv.drawn || 0) + '<small>무</small></span><span>' + (rv.lost || 0) + '<small>패</small></span><span>' + (rv.gf || 0) + '-' + (rv.ga || 0) + '<small>득실</small></span></div><p>' + esc(rv.verdict ? rv.verdict + '. ' : '') + esc(pk(['본지는 다음 맞대결 날짜를 달력에 빨갛게 칠해 두었다.', '그들의 소식? 본지는 관심 없다. 아주 조금만 있다.', '이 기록이 쌓일수록 그들의 밤은 길어진다.'])) + '</p></div>' : '')
      + (nx ? '<div class="ol-cnext"><h5>다음 상대 ' + esc(nx.opp) + ' 분석 <small>크로니클식</small></h5><p>' + esc((ot ? '리그 ' + ot.pos + '위, 승점 ' + ot.points + '. ' + (ot.form ? '최근 ' + ot.form.split('').slice(-5).join('') + '. ' : '') : '') + pk(['약점: 우리를 만난다는 것.', '강점: 딱히 떠오르지 않는다.', '전망: 우리가 이긴다. 근거는 다음 호에.'])) + '</p></div>' : '')
      + (f.latest && (b.overall || sp.overall) ? '<div class="ol-cmood"><span>이사회<b>' + esc(b.overall || '-') + '</b></span><span>서포터<b>' + esc(sp.overall || '-') + '</b></span></div>' : '')
      + followPred(f, 'chron') + spat(f, 'chron', 'whistle')
      + foot(f, '3면 · 독자부'));
  };

  // ── 더 테라스: 2면 원정 일기, 3면 응원가 · 매점 ──
  P2.terrace = function (f) {
    var top = f.rows.slice(0, 3), tp = seedPct(f, 'tmvp', top.length || 1), RR = f.d.records || {}, HA = [['홈', RR.home], ['원정', RR.away]].filter(function (r) { return r[1] && r[1].played; });
    var pk = picker(f, 'terrace2'), ev = goalsLine(f), cl = shortClub(f.club), crowd = f.d.crowd || {}, fan = f.d.fans || {};
    var log = [[f.home ? '오후 1:00' : '오전 9:30', f.home ? '경기장 앞 펍에 모였다. ' + pk(['오늘은 이긴다는 사람이 셋, 모르겠다는 사람이 둘.', '누군가 행운의 목도리를 두고 와서 분위기가 잠깐 싸해졌다.', '킥오프 두 시간 전인데 이미 노래가 시작됐다.']) : '원정 버스 출발. ' + pk(['뒷자리에서 벌써 응원가가 나온다.', '간식 봉지가 다섯 개째 열렸다.', '기사님이 우리 노래를 따라 부르기 시작했다.'])],
      ['킥오프', pk(['스탠드가 꽉 찼다.', '목이 벌써 아프다.', '오늘따라 잔디가 초록색이다(원래 초록색이다).'])]];
    ev.forEach(function (e) { log.push([(e.m != null ? e.m + '분' : '그리고'), e.us ? (e.og ? f.opp + ' ' + sur(e.n) + '의 자책골' : sur(e.n)) + '! ' + pk(['옆 사람이랑 안았다. 모르는 사람이다.', '맥주가 하늘로 날아갔다(내 거였다).', '목소리가 사라졌다.', '스탠드 전체가 흔들렸다.']) + (e.s ? ' (' + e.s + ')' : '') : (e.og ? sur(e.n) + '의 자책골. ' : f.opp + ' 골. ') + pk(['잠깐 조용해졌다.', '누군가 한숨을 크게 쉬었다.', '괜찮다, 아직 시간 있다.']) + (e.s ? ' (' + e.s + ')' : '')]); });
    log.push(['종료 휘슬', f.res === 'W' ? pk(['다 같이 끝까지 남아서 박수.', '오늘 집에 가는 길은 짧을 것 같다.']) : f.res === 'L' ? pk(['그래도 박수는 쳤다.', '조용히 목도리를 풀었다.']) : pk(['애매한 박수.', '반쯤 웃으면서 나왔다.'])]);
    return wrapIn('terrace', f, '<div class="ol-tpt"><b>' + (f.home ? '홈경기 일기' : '원정 일기') + '</b><span>' + scoreLine(f) + '</span></div>'
      + '<div class="ol-tlog">' + log.map(function (x) { return '<div><em>' + esc(x[0]) + '</em><p>' + esc(x[1]) + '</p></div>'; }).join('') + '</div>'
      + '<div class="ol-tbox">' + (f.att ? '<div><small>오늘 관중</small><b>' + num(f.att) + '명</b>' + (f.home && crowd.average ? '<span>시즌 평균 ' + num(crowd.average) + '명 ' + (f.att > crowd.average ? '▲' : '▼') + '</span>' : '') + '</div>' : '') + (f.latest && fan.label ? '<div><small>팬 분위기</small><b>' + esc(fan.label) + '</b><span>' + esc(fan.text || '') + '</span></div>' : '') + '</div>'
      + (top.length ? '<div class="ol-tvote"><h5>테라스 MVP 투표 <small>스탠드 손 들기 집계 · 눌러서 내 손도</small></h5>' + top.map(function (x, i) { return '<div' + VA(f, x.n) + '><span>' + ko(x.n) + MV(f, x.n) + '</span><i style="width:' + tp[i] + '%"></i><b>' + tp[i] + '%</b></div>'; }).join('') + '</div>' : '')
      + (HA.length ? '<div class="ol-tha">' + HA.map(function (r) { return '<div><small>' + r[0] + ' 성적</small><b>' + r[1].won + '승 ' + r[1].drawn + '무 ' + r[1].lost + '패</b><span>' + r[1].gf + '득점 ' + r[1].ga + '실점 · 무실점 ' + (r[1].cleanSheets || 0) + '번</span></div>'; }).join('') + '</div>' : '')
      + '<div class="ol-foot"><span>일기는 팬 시선으로 지어낸 거예요. 골 시간 · 관중은 기록 그대로예요.</span></div>');
  };
  P3.terrace = function (f) {
    var pk = picker(f, 'terrace3'), cl = shortClub(f.club), h = f.hero ? sur(f.hero) : cl, no = f.hero ? f.num(f.hero) : '', fan = f.d.fans || {}, y = (f.d.youth && f.d.youth.players || []).filter(function (p) { return p && p.name; }).sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); }).slice(0, 3);
    var song = [h + ', ' + h + ', ' + (no ? no + '번 ' : '') + h + '!', pk(['공만 잡으면 우리는 일어나', '그가 달리면 스탠드가 흔들려', '오늘도 내일도 우리 편']), pk(['오~ ' + cl + ', 끝까지 함께', '라라라 ' + cl + ', 우리의 자랑', '노래는 멈추지 않아, ' + cl])];
    var menu = [['테라스 핫도그', 4500], ['감자튀김', 3500], ['따뜻한 보리차', 1500], ['응원 목도리', 18000]], off = f.res === 'W' ? 0.9 : 1;
    return wrapIn('terrace', f, '<div class="ol-tpt"><b>응원가 · 매점</b><span>더 테라스 3면</span></div>'
      + '<div class="ol-tsong"><small>이번 주 새 응원가 <i>(' + (aiOk(f) && f.d.ai.chant ? 'AI 작사' : '테라스 편집부 작사') + ')</i></small>' + (aiOk(f) && f.d.ai.chant ? String(f.d.ai.chant).split(/\n+/).slice(0, 6) : song).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '<span>♪ 다 같이, 70분쯤에</span></div>'
      + '<div class="ol-tmenu"><h5>매점 메뉴판' + (off < 1 ? ' <u>이긴 다음 경기 10% 할인</u>' : '') + '</h5>' + menu.map(function (m) { return '<p><span>' + esc(m[0]) + '</span><i></i><b>' + num(Math.round(m[1] * off / 100) * 100) + '원</b></p>'; }).join('') + '<small>가격은 테라스 상상 · 실제 매점과 관계없어요</small></div>'
      + ((fan.posts || []).length && f.latest ? '<div class="ol-tposts"><h5>팬 게시판에서</h5>' + fan.posts.slice(0, 3).map(function (p) { return '<p>“' + esc(p) + '”</p>'; }).join('') + '</div>' : '')
      + (y.length ? '<div class="ol-tyouth"><h5>유스 소식 <small>우리 아이들</small></h5>' + y.map(function (p) { return '<p><b>' + ko(p.name) + '</b> ' + (p.age ? p.age + '세 · ' : '') + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움</p>'; }).join('') + '</div>' : '')
      + '<div class="ol-foot"><span>만든 사람: 테라스 자원봉사 편집부</span></div>');
  };

  // ── 4면 (모든 신문): 광고 · 다음 호 예고 · 퀴즈. 광고는 전부 지어낸 것 ──
  function P4(f, k, noAds) {
    var pk = picker(f, k + '4'), cl = shortClub(f.club), s = sq(f), top = s.slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0];
    var ads = [['Y코인 상점', '새 스킨 입고! 이번 주만 특가', '야고비 안에서만 쓰는 코인이에요'], ['전술 연구실', '“이 전술, 정말 통할까?”', '무료 상담 · 단축키 J'], ['테라스 매점', '핫도그 2+1', '킥오프 전 30분 한정'], [cl + ' 시즌권', '남은 자리 얼마 없어요', '구단 매표소(가상)'], ['스카우팅 센터', '숨은 보석을 찾습니다', '단축키 S'], ['야고비 비서', '“감독님, 오늘 일정은요…”', '비서에게 물어보세요']];
    var own = { daily: [['FM 스포츠 데일리 정기 구독', '매 경기 다음 날 아침, 문 앞에', '1면부터 4면까지'], ['축구 전문 서점', '전술 책 신간 입고', '본지 독자 10% 할인(가상)']], whistle: [['휘슬 전화 투표', '오늘의 역적, 당신이 뽑는다!', '통화료는 상상으로만'], ['기적의 축구화', '신으면 골이 들어간다(고 함)', '효과는 개인차 · 사실 없음']], locker: [['라커룸 향수', '“승리의 냄새”', '선데이 라커룸 단독 판매(가상)'], ['선수 사인 엽서', '이번 주 주인공 버전', '한정 수량(가상)']], offside: [['구독 · 좋아요 · 알림 설정', '렉카 형이 부탁합니다', '누르면 기분이 좋아져요'], ['오프사이드 굿즈', '“정확도는 별도” 머그컵', '품절 임박(늘 임박)']], pitch: [['데이터 랩', '숫자로 보는 우리 팀', '야고비 기록 · 데이터 랩'], ['인사이드 피치 프리미엄', '스프레드시트 무제한', '실은 무료']], chron: [[cl + ' 팬 모임', '이번 주 원정 버스 좌석 모집', '크로니클 독자 우선(가상)'], [cl + ' 머플러', '우리 색, 우리 목에', '구단 매장(가상)']], terrace: [['테라스 깃발 만들기', '천 · 물감 · 열정 준비', '토요일 오전 매점 앞'], ['원정 버스 좌석', '선착순 40명', '자리 맡기 금지(진짜)']] };
    var ki = OUT.map(function (o) { return o.k; }).indexOf(k), base = (f.seed + ki * 2) % ads.length, ow = own[k] || [];
    var a = noAds ? [] : [ow[f.seed % Math.max(1, ow.length)], ads[base], ads[(base + 1) % ads.length]].filter(Boolean);
    var R2 = roles(f), fg = goalsLine(f).filter(function (e) { return e.us && e.m != null; })[0];
    var QP = [top && top.goals ? ['이번 시즌 ' + cl + ' 최다 득점자는?', sur(top.name) + ' (' + top.goals + '골)'] : null, f.att ? ['이 경기 관중 수는? (천 명 단위)', '약 ' + Math.round(f.att / 1000) + '천 명'] : null, f.star ? ['이 경기 평점 1위는?', sur(f.star.n) + ' ' + num(f.star.r, 1)] : null,
      fg ? ['이 경기 우리 팀 첫 골은 몇 분?', fg.m + '분 · ' + sur(fg.n)] : null, f.st.sh != null ? ['이 경기 우리 팀 슈팅 수는?', f.st.sh + '개'] : null, f.st.pos != null ? ['이 경기 우리 팀 점유율은?', f.st.pos + '%'] : null,
      R2.old && R2.old.age ? ['우리 팀 최고참은 누구?', sur(R2.old.name) + ' (' + R2.old.age + '세)'] : null, R2.kid && R2.kid.age ? ['우리 팀 막내는 누구?', sur(R2.kid.name) + ' (' + R2.kid.age + '세)'] : null, R2.mins && R2.mins.minutes ? ['이번 시즌 가장 많이 뛴 선수는?', sur(R2.mins.name) + ' (' + num(R2.mins.minutes) + '분)'] : null,
      f.latest && f.pos ? ['지금 ' + cl + '의 리그 순위는?', f.pos + '위'] : null].filter(Boolean);
    var qz = QP.map(function (q) { return { q: q, o: Y.seedOf(q[0] + k + f.date) }; }).sort(function (x, y) { return x.o - y.o; }).slice(0, 3).map(function (x) { return x.q; });
    var TZ = { daily: ['다음 호 1면: {next}전, 본지 기자 현장 출동', '다음 호: {next}전 예상 선발 11명', '다음 호: 순위표, 이번엔 어디로?'], whistle: ['다음 호: {next}전, 휘슬이 미리 쓴 제목 공개', '다음 호: 이번 주 역적, 명예 회복할까?', '다음 호: 독자 투표 결과 대공개'],
      locker: ['다음 호: {next}전 앞둔 라커룸 플레이리스트', '다음 호: 제일 늦게 출근하는 선수는?', '다음 호: 라커룸 화이트보드 낙서 공개'], offside: ['다음 영상: [긴급] {next}전 이기는 법 3가지', '다음 영상: 렉카 형 {next}전 직관 브이로그', '다음 영상: 구독자 Q&A (제목은 아직 고민 중)'],
      pitch: ['다음 호: {next}전 데이터 프리뷰', '다음 호: 슈팅 지도로 본 {club}', '다음 호: 기대 득점, 시즌 절반 결산'], chron: ['다음 호: {next}전, 본지 편집장 예상 스코어', '다음 호: 독자 편지 특집', '다음 호: 라이벌 소식(좋은 소식 아님)'], terrace: ['다음 호: {next}전 원정 버스 좌석표', '다음 호: 새 응원가 가사 공모', '다음 호: 매점 신메뉴 시식기'] };
    var nx = f.next;
    if (noAds && !nx && !qz.length) return wrapIn(k, f, foot(f, '6면 · 만평 · 독자'));
    return wrapIn(k, f, '<div class="ol-adpt"><b>' + (k === 'offside' ? '채널 후원 · 광고' : noAds ? '다음 호' : '광고 · 다음 호') + '</b><span>' + esc(outName(BY[k], f.d)) + '</span></div>'
      + '<div class="ol-ads">' + a.map(function (x, i) { return '<div class="ad a' + i + '"><small>광고</small><b>' + esc(x[0]) + '</b><p>' + esc(x[1]) + '</p><span>' + esc(x[2]) + '</span></div>'; }).join('') + '</div>'
      + (nx ? '<div class="ol-nexti"><small>' + (k === 'offside' ? '다음 영상 예고' : '다음 호 예고') + '</small><b>' + esc(nx.opp) + ' (' + (nx.home ? '홈' : '원정') + ')</b><span>' + esc(Y.md(nx.date)) + ' · ' + esc(nx.comp || '') + '</span><p>' + esc(fr(pk(TZ[k] || TZ.daily), f)) + '</p>' + (function () { var pr = predOf(f, k); return '<p class="ol-guess">' + esc(REP[k] ? REP[k][0] : '본지') + ' 예상 <b>' + esc(shortClub(f.club)) + ' ' + pr[0] + '-' + pr[1] + '</b> <small>맞히면 가판대 🏅 적중판에 올라가요</small></p>'; })() + '</div>' : '')
      + (qz.length ? '<div class="ol-quiz"><h5>오늘의 퀴즈 <small>정답은 거꾸로</small></h5>' + qz.map(function (q, i) { return '<div><b>Q' + (i + 1) + '. ' + esc(q[0]) + '</b><span>' + esc(q[1]) + '</span></div>'; }).join('') + '</div>' : '')
      + (noAds ? foot(f, '6면 · 만평 · 독자 · 다음 호') : '<div class="ol-foot"><span>광고는 전부 지어낸 거예요. 야고비 기능 안내만 진짜예요.</span></div>'));
  }

  // the one-line front page of a paper (row of cards · rack · 지난 호)
  function front(f, k) { try { return hl(f, k === 'locker' ? 'whistle' : k).replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); } catch (e) { return ''; } }   // hl-text-v1 (PC: card showed '감독 &quot;볼로냐'): plain text, callers escape
  function frontLocker(f) { var h = f.hero ? sur(f.hero) : shortClub(f.club); return f.res === 'W' ? h + ', 새 축구화 샀다?' : f.res === 'L' ? '패배 다음 날 라커룸, 한숨 37번' : '무승부 다음 날 매점 회의?'; }
  function headline(f, k) { return k === 'board' ? boardHead(f) : k === 'locker' ? frontLocker(f) : front(f, k); }
  // board-one-v1: the community board for a match (mod-olboard, loaded with the stand); its card headline = the top 골망글
  var POSR = { GK: 0, SW: 1, RB: 2, RWB: 2, CB: 3, LB: 4, LWB: 4, CDM: 5, DM: 5, RM: 6, CM: 7, LM: 8, CAM: 9, AM: 9, RW: 10, LW: 11, CF: 12, ST: 12 };
  function posSorted(rows) { var k = function (x) { var p = String(x.pos || '').toUpperCase().split(/[\s,/]/)[0]; return POSR[p] != null ? POSR[p] : 13; }; return rows.slice().sort(function (a, b) { return ((a.m != null && a.m < 45) - (b.m != null && b.m < 45)) || k(a) - k(b) || b.r - a.r; }); }
  function OB() { return ((window.YG || {}).mods || {}).olboard || null; }
  function boardOf(f) { var E = OB(); if (!E) return null; if (f._bd !== undefined) return f._bd; try { var d = f.d, m = d.market || {}, fan = d.fans || {}, X = null; if (f.latest && Y.paperParts) { try { X = (Y.paperParts(d) || {}).toonX || null; } catch (e) { X = null; } }
      var B = { inj: f.latest ? (d.injuries || []).slice(0, 3).map(function (x) { return { n: sur(x.player), what: x.what || '', dur: x.duration || '' }; }) : [], arr: f.latest ? (m.arrivals || []).slice(-2).reverse().map(function (x) { return { n: sur(x.player), from: x.club || '', fee: x.loan ? '임대' : x.free ? '자유 이적' : x.fee || '' }; }) : [],
        budget: f.latest && m.transferBudget ? m.transferBudget : null, mood: f.latest && fan.mood != null ? +fan.mood : null, label: f.latest ? fan.label || '' : '', trends: f.latest && Array.isArray(fan.trends) ? fan.trends : [] };
      // board-pre-v1 (jacob 12-11 'ㅋㅇㅋ'): a day after our match the board also opens the next match's 경기 전 스레드 (papers stay post-match)
      if (f.latest && f.next && !f.next.past && f.next.date && d.gameDate) { var dd = function (a, b) { return Math.round((Date.parse(String(b).slice(0, 10)) - Date.parse(String(a).slice(0, 10))) / 864e5); }, since = dd(f.date, d.gameDate), left = dd(d.gameDate, f.next.date);
        if (since >= 1 && left >= 0) { var mt = (f.next.meetings || []).filter(function (x) { return x && x.gf != null; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0]; B.pre = { days: left, since: since, last: mt ? { res: mt.res || (mt.gf > mt.ga ? 'W' : mt.gf < mt.ga ? 'L' : 'D'), gf: mt.gf, ga: mt.ga } : null }; } }
      f._bd = E.build(colCtx(f), X, B, colMem(d)); colSave(); } catch (e) { f._bd = null; if (Y.diag) Y.diag('olboard', e); } return f._bd; }
  function boardHead(f) { var bd = boardOf(f); return bd && bd.top ? bd.top.t : f.opp + '전 경기 후 스레드 · ' + scoreLine(f); }
  function boardBody(f) { var E = OB(), bd = E && boardOf(f); if (!bd) { try { Y.loadMod('olboard', rerender); } catch (e) { } return '<div class="card"><p class="empty">게시판을 여는 중이에요…</p></div>'; } return E.html(bd, { latest: f.latest }); }

  // Latest Daily has six pages. Back issues have four.
  function homeFirst(f, rows) { return f.home ? rows : rows.map(function (r) { return [r[0], r[2], r[1], r[4], r[3]]; }); }
  function hsRows(f) { var us = esc(shortClub(f.club)), th = esc(f.opp), a = f.home ? [us, f.gf, 1] : [th, f.ga, 0], b = f.home ? [th, f.ga, 0] : [us, f.gf, 1];
    return '<div class="ol-hs">' + [a, b].map(function (x) { return '<p' + (x[2] ? ' class="us"' : '') + '><span>' + x[0] + '</span><b>' + x[1] + '</b></p>'; }).join('') + '</div>'; }
  function pressQuote(f, full) { // the answer picked in this match's 기자회견 (2 days around the match, same opponent)
    try { if (!Y.pressAll) return ''; var t0 = Date.parse(f.date), e = Y.pressAll(f.d).list.filter(function (x) { return x && x.club === f.d.club && x.qs && x.date && Math.abs(Date.parse(String(x.date).slice(0, 10)) - t0) <= 2 * 864e5 && (!x.opp || Y.cleanName(x.opp) === Y.cleanName(f.opp)); }).slice(-1)[0];
      var q = e && e.qs.filter(function (x) { return x.pick >= 0 && x.o && x.o[x.pick] && x.o[x.pick].t; })[0]; var answer = q ? String(q.o[q.pick].t) : ''; return full ? answer : answer.slice(0, 80); } catch (e2) { return ''; }
  }
  function xiOf(f) { if (f._xi !== undefined) return f._xi; f._xi = ''; try { if (f.rec && Y.mcShapeHtml) { var mh = f.rec.mineHome != null ? !!f.rec.mineHome : f.rec.home === f.d.club, h = Y.mcShapeHtml(f.d, f.rec, mh); if (h) f._xi = '<div class="ol-xi ol-xi2">' + h.replace('우리 포메이션 · 지금 평점', '우리 포메이션 · 평점') + '</div>'; } } catch (e) { } return f._xi; }
  function shapeOf(f) { try { if (!f.rec || !Y.mcShapeHtml) return ''; var mh = f.rec.mineHome != null ? !!f.rec.mineHome : f.rec.home === f.d.club, h = Y.mcShapeHtml(f.d, f.rec, mh); return h ? '<div class="ol-shape">' + h + '</div>' : ''; } catch (e) { return ''; } }
  function seasonDays(f) { // 최고의 날 / 잊고 싶은 날 among this season's results we have
    var r = (f.d.records || {}), bw = r.biggestWin, hd = r.heaviestDefeat, L = (f.d.recent || []).filter(function (g) { return g && g.gf != null; });
    if (!bw) L.forEach(function (g) { if (g.gf > g.ga && (!bw || g.gf - g.ga > bw.gf - bw.ga)) bw = g; });
    if (!hd) L.forEach(function (g) { if (g.gf < g.ga && (!hd || g.ga - g.gf > hd.ga - hd.gf)) hd = g; });
    var t = function (g) { return g ? (g.home ? '홈 ' : '원정 ') + g.opp + ' ' + g.gf + '-' + g.ga : '없음'; }; return [t(bw), t(hd)];
  }
  // Keep the match centre's line-up, substitutions, player links and markings.
  // Turn its percentage coordinates into grid cells so long names can grow a row.
  function readPitch(f) {
    var html = xiOf(f), spots = [], rows = {}, row = 0;
    var coords = /(<div class="mx-p(?: [^"]+)?" )style="left:([\d.]+)%;top:([\d.]+)%"/g;
    html.replace(coords, function (all, start, x, y) {
      var spot = { x: +x };
      spots.push(spot); (rows[y] || (rows[y] = [])).push(spot);
      return all;
    });
    if (!spots.length) return html;
    Object.keys(rows).sort(function (a, b) { return a - b; }).forEach(function (y) {
      var line = rows[y].sort(function (a, b) { return a.x - b.x; });
      // Unknown positions can all be assigned to the same line by the match centre.
      for (var i = 0; i < line.length; i += 5) {
        var group = line.slice(i, i + 5), span = group.length === 5 ? 8 : 10, next = 0;
        row++;
        group.forEach(function (p, j) {
          var col = Math.max(next, Math.min(40 - span * (group.length - j), Math.round(p.x * .4 - span / 2)));
          p.cell = 'grid-row:' + row + ';grid-column:' + (1 + col) + '/span ' + span;
          next = col + span;
        });
      }
    });
    var i = 0;
    return html.replace('class="mx-pitch ', 'class="mx-pitch ol-field ').replace(coords, function (_, start) {
      return start + 'style="' + spots[i++].cell + '"';
    });
  }
  function readNumbers(f) {
    var d = f.d, st = d.status || {}, table = d.table || [], nx = f.next, star = f.star;
    var me = table.find(function (r) { return r && r.mine; }) || {};
    function value(a, b) {
      var v = a == null || a === '' ? b : a;
      return (typeof v === 'number' || typeof v === 'string') && String(v).trim() && Number.isFinite(+v) ? +v : null;
    }
    function item(label, content) {
      return '<div class="ol-nrow"><span>' + esc(label) + '</span><b>' + content + '</b></div>';
    }
    var pos = value(f.pos, st.position), pts = value(f.pts, st.points), games = value(f.played, st.played);
    var target = pos === 1 ? 2 : 1, other = table.find(function (r) { return r && +r.pos === target; });
    var gap = pts != null && other && value(other.points) != null ? pts - other.points : value(f.gap);
    var ranking = [pos > 0 ? pos + '위' : '', pts != null ? '승점 ' + pts : ''].filter(Boolean);
    var h = ranking.length ? item('리그 순위', ranking.join(' · ')) : '';
    var wdl = [value(me.won, st.won), value(me.drawn, st.drawn), value(me.lost, st.lost)];
    var gf = value(me.gf, st.goalsFor), ga = value(me.ga, st.goalsAgainst);
    var record = [];
    if (games > 0 && wdl.every(function (n) { return n != null; }) && wdl[0] + wdl[1] + wdl[2] === games)
      record.push(wdl[0] + '승 ' + wdl[1] + '무 ' + wdl[2] + '패');
    if (gf != null && ga != null && games !== 0) record.push(gf + '득점 ' + ga + '실점');
    if (record.length) h += item(games > 0 ? '리그 ' + games + '경기' : '리그 기록', record.join(' · '));
    var ppg = games > 0 && pts != null ? pts / games : games !== 0 ? value(st.ppg) : null;
    if (ppg != null) h += item('경기당 승점', num(ppg, 2) + '점');
    if (pos > 0 && gap != null) h += item(target + '위와 차이', Math.abs(gap) + '점');
    // Recent games are newest first. The newspaper reads from left to right.
    var recent = (d.recent || []).filter(function (g) {
      return g && value(g.gf) != null && value(g.ga) != null && (!g.season || g.season === d.season) && (!g.club || g.club === d.club);
    }).slice(0, 6).reverse();
    var form = recent.map(function (g) { return /^[WDL]$/.test(g.res) ? g.res : +g.gf > +g.ga ? 'W' : +g.gf < +g.ga ? 'L' : 'D'; }).join('');
    var league = String(st.form || me.form || '').slice(-6);
    if (/^[WDL]+$/.test(league) && league.length > form.length && league.endsWith(form) && (games == null || league.length <= games) &&
        recent.every(function (g) { return g.league !== false && (!g.comp || g.comp === d.division); })) form = league;
    if (form) h += item('최근 ' + form.length + '경기', '<span class="ol-nform" title="오른쪽이 최근 경기">' +
      form.split('').map(function (r, j) {
        var g = recent[j + recent.length - form.length], tip = g ? [Y.md(g.date), g.opp, g.gf + '–' + g.ga].filter(Boolean).join(' · ') : '';
        return '<i class="r' + r + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + ({ W: '승', D: '무', L: '패' })[r] + '</i>';
      }).join('') + '</span>');
    if (value(f.att) > 0) h += item('관중', num(f.att) + '명');
    var today = (f.home ? '홈 ' : '원정 ') + f.opp + ' ' + f.gf + '-' + f.ga;
    seasonDays(f).forEach(function (text, i) {
      if (text !== '없음' && !/undefined|null/.test(text)) h += item(i ? '잊고 싶은 날' : '최고의 날', text === today ? '이번 경기' : esc(text));
    });
    if (nx && nx.opp && !nx.past) {
      var np = table.find(function (r) { return r && r.team && Y.cleanName(r.team) === Y.cleanName(nx.opp); });
      var when = [Y.md(nx.date), nx.home == null ? '' : nx.home ? '홈' : '원정'].filter(Boolean).join(' ');
      h += '<h4>다음 경기</h4>' + item(when || nx.comp || '상대', esc(nx.opp) + (np && value(np.pos) > 0 ? ' (' + (+np.pos) + '위)' : ''));
    }
    if (star && star.n && value(star.r) > 0) h += '<h4>오늘의 선수</h4>' +
      item([sur(star.n), fmtPos642(star.pos || '')].filter(Boolean).join(' · '), num(star.r, 1));
    var pitch = readPitch(f);
    if (!h && !pitch) return '';
    return '<aside class="ol-numbers" aria-label="오늘의 숫자"><div class="ol-nbody' + (pitch ? ' with-pitch' : '') + '">' +
      '<div class="ol-nfacts"><h3>오늘의 숫자</h3>' + h + '</div>' +
      pitch + '</div></aside>';
  }
  function dailySide(f, ratings) {
    var st = f.d.status || {}, cl = shortClub(f.club), star = f.star, nx = f.next, h = '';
    if (f.latest && st.played) {
      var form = String(st.form || '').slice(-5).split('').filter(Boolean), dd = seasonDays(f);
      h += '<h5>숫자로 보는 ' + esc(cl) + '</h5><div class="ol-kpi"><div><b>' + (f.pos || '–') + '위</b><span>승점 ' + (f.pts != null ? f.pts : '–') + (st.gap != null && f.pos === 1 ? ' · ' + Math.abs(st.gap) + '점 앞섬' : '') + '</span></div>'
        + '<div><b>' + (f.winRun >= 2 ? f.winRun + '연승' : f.unb >= 2 ? f.unb + '경기 무패' : (st.won || 0) + '승') + '</b><span>' + (st.played || 0) + '경기 ' + (st.won || 0) + '승 ' + (st.drawn || 0) + '무 ' + (st.lost || 0) + '패</span></div></div>'
        + (form.length ? '<div class="ol-frm">' + form.map(function (c) { return '<i class="r' + c + '">' + (c === 'W' ? '승' : c === 'L' ? '패' : '무') + '</i>'; }).join('') + '<small>최근 ' + form.length + '경기</small></div>' : '')
        + '<p class="ol-kv"><span>득점 / 실점</span><b>' + (st.goalsFor || 0) + ' / ' + (st.goalsAgainst || 0) + '</b></p>'
        + (f.att ? '<p class="ol-kv"><span>관중</span><b>' + num(f.att) + '명</b></p>' : '')
        + '<p class="ol-kv"><span>최고의 날</span><b>' + esc(dd[0]) + '</b></p><p class="ol-kv"><span>잊고 싶은 날</span><b>' + esc(dd[1]) + '</b></p>';
    } else {
      var mf0 = mirror(homeFirst(f, [['슈팅', f.st.sh, f.st.osh], ['점유율', f.st.pos, f.st.opos, f.st.pos + '%', f.st.opos + '%']])) + (f.att ? '<p class="ol-kv"><span>관중</span><b>' + num(f.att) + '명</b></p>' : ''); if (mf0) h += '<h5>매치 팩트</h5>' + mf0;   // fact-empty-v1
    }
    if (nx) { var np = (f.d.table || []).filter(function (r) { return Y.cleanName(r.team) === Y.cleanName(nx.opp); })[0];
      h += '<div class="ol-nextm"><small>' + (nx.past ? '그다음 경기' : 'NEXT MATCH') + '</small><b>' + esc(Y.md(nx.date)) + ' ' + (nx.home ? '홈' : '원정') + ' · ' + esc(nx.opp) + '</b><span>' + (np ? np.pos + '위 · 최근 ' + esc(String(np.form || '').slice(-3).split('').map(function (c) { return c === 'W' ? '승' : c === 'L' ? '패' : '무'; }).join('')) : esc(nx.comp || '')) + '</span></div>'; }
    if (star) h += '<div class="ol-potd"><small>오늘의 선수</small><b>' + ko(star.n) + ' <i>' + esc(fmtPos642(star.pos) || '') + '</i></b><em>' + num(star.r, 1) + '</em></div>';
    else h += '<p class="ol-note">평점은 경기 기록이 쌓이면 실려요.</p>';
    if (ratings.length) h += '<p class="ol-sm">골 장면 · 경기 기록 · 전원 평점 · 포메이션 ▶ <b>2면</b></p>';
    return '<aside class="ol-side">' + h + '</aside>';
  }
  // 3–6면 of the latest daily: what the old 오늘 신문 book carried, in the spread's own type
  var PPC = { k: '', v: null };
  function parts(f) { var k = JSON.stringify([f.d.career,f.d.club,f.d.season,f.comp,f.home,f.opp,f.gf,f.ga]) + '|' + (f.d.gameDate || '') + '|' + f.date + '|' + (f.d.version || '') + '|' + ((f.d.ai || {}).writtenAt || ''); if (PPC.k !== k) { PPC.k = k; PPC.v = null; try { PPC.v = Y.paperParts ? Y.paperParts(f.d) : null; } catch (e) { PPC.v = null; } } return PPC.v || {}; }
  function noMast(h) { return String(h || '').replace(/<div class="pp-mast">[\s\S]*?<\/div>/, ''); }
  function colSplit(h) { var i = h.indexOf('<aside class="pp-box">'); return i < 0 ? h : h.slice(0, i) + '</div>'; }
  function injBox(f) { var inj = (f.d.injuries || []).filter(function (x) { return x && x.player; }); return inj.length ? IH('부상자 명단', '구단 발표') + '<div class="ol-ilist">' + inj.map(function (x) { return '<div><b>' + ko(x.player) + '</b><span>' + esc(x.what || '') + '</span><em>' + esc(x.duration || '') + '</em></div>'; }).join('') + '</div>' : ''; }
  function nextBox(f) { // 다음 경기 미리 보기 without AI: where they stand, their form, the last time we met
    var nx = f.next; if (!nx || nx.past) return ''; var d = f.d, np = (d.table || []).filter(function (r) { return Y.cleanName(r.team) === Y.cleanName(nx.opp); })[0];
    var meet = (((d.next || [])[0] || {}).opp === nx.opp && d.next[0].meetings || []).filter(function (m) { return m && m.res && m.gf != null; }).sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); })[0];   // meet-first-v1 (PC 12-24): the last eight games did not reach back to 11.25 0-0
    var last = (d.recent || []).filter(function (g) { return g && g.gf != null && Y.cleanName(g.opp) === Y.cleanName(nx.opp); })[0], fm = np ? String(np.form || '').slice(-5).split('').filter(Boolean) : [];
    var rows = [];
    if (np && np.gf != null) rows.push(['득점 / 실점', np.gf + ' / ' + np.ga + (np.played ? ' <small>' + np.played + '경기</small>' : '')]);
    if (fm.length) rows.push(['최근 흐름', '<span class="ol-nfm">' + fm.map(function (c) { return '<i class="r' + esc(c) + '">' + (c === 'W' ? '승' : c === 'L' ? '패' : '무') + '</i>'; }).join('') + '</span>']);
    rows.push(['지난 맞대결', last ? esc(Y.md(last.date)) + ' ' + (last.home ? '홈' : '원정') + ' ' + last.gf + '-' + last.ga + ' ' + (last.res === 'W' ? '승' : last.res === 'L' ? '패' : '무') : meet && meet.res ? esc(Y.md(meet.date)) + ' ' + (meet.home ? '홈' : '원정') + ' ' + meet.gf + '-' + meet.ga + ' ' + (meet.res === 'W' ? '승' : meet.res === 'L' ? '패' : '무') : '이번 시즌 첫 맞대결']);
    return IH('다음 경기 미리 보기', esc(Y.md(nx.date)) + ' · ' + (nx.home ? '홈' : '원정') + ' · ' + esc(nx.opp)) + '<div class="ol-nbox">' + rows.map(function (r) { return '<p><span>' + r[0] + '</span><b>' + r[1] + '</b></p>'; }).join('') + '</div>';
  }
  var D = {
    ai: function (f) { var P = parts(f), aiIn1 = !!(storyOf(f) && aiPiece(f)), ccA = P.ai ? columnOf(f) : null, body = P.ai ? (aiIn1 || (ccA && ccA.ai && ccA.title && String(P.aiLast || '').indexOf(esc(ccA.title)) >= 0) ? '' : P.aiLast || '') + (P.aiNext || '') : '', b = (P.trn || '') + (P.rum || '') + (P.news || '');
      return wrapIn('daily', f, '<div class="ol-ikick">경기 기사 · 이적 · 루머</div>'
        + (body ? '<div class="ol-pp paper ol-ppai">' + body + '</div>' : aiIn1 || P.ai ? '' : '<p class="ol-note">AI를 켜면 1면 경기 기사를 AI 기자가 쓰고, 이 자리에 다음 경기 프리뷰가 실려요 · ⚙ 설정 › AI</p>')
        + (P.aiNext ? '' : nextBox(f)) + injBox(f)
        + (b ? '<div class="ol-pp paper">' + b + '</div>' : '<p class="ol-note">이번 주 이적 시장은 조용해요. 오피셜이나 루머가 생기면 이 면에 실려요.</p>')
        + '<p class="ol-sm">영입 후보는 <button type="button" class="ol-golink" data-v6tab="scout">이적시장 › 스카우팅</button></p>' + foot(f, '3면 · 경기 기사 · 이적 · 루머')); },
    tr: function (f) { var P = parts(f);
      return wrapIn('daily', f, '<div class="ol-ikick">스튜디오' + (P.aiCol ? ' · AI 칼럼' : '') + '</div>'
        + (P.studio ? '<div class="ol-pp paper">' + noMast(P.studio) + '</div>' : '<p class="ol-note">경기를 치르면 해설진 세 명이 한마디씩 해요.</p>')
        + (P.aiCol ? IH('AI 칼럼', '') + '<div class="ol-pp paper ol-ppcolai">' + P.aiCol + '</div>' : '')
        + '<div data-olleague></div>' + foot(f, P.aiCol ? '4면 · 스튜디오 · AI 칼럼' : '4면 · 스튜디오')); },
    col: function (f) {
      var P = parts(f), cc = columnOf(f), rows = tableRows(f, 10);
      // Keep both columns intact. Only the separate statistical subheading and repeated sidebar go.
      var copy = cc ? columnHtml6(f, cc, true) : P.col ? '<div class="ol-pp paper ol-ppcol">' +
        colSplit(noMast(P.col)).replace(/<p class="pp-sub">[0-9]+경기 [^<]*승점 [^<]*<\/p>/, '') + '</div>' : P3.daily(f, true);
      var league = rows.length ? '<div class="ol-lg6">' + IH('리그 순위', '오늘 기준') + tableHtml(rows) + '</div>' : '';
      return wrapIn('daily', f, '<div data-olcol>' + copy + '</div>' + league + foot(f, '5면 · 칼럼 · 리그'));
    },
    back: function (f) { var P = parts(f), ch = P.chant, tn = toonOf(f, P);
      // The optional drawing pack can be absent. Keep the original cartoon's words and
      // show the paper's self-contained second cartoon only after the existing failure signal.
      if (tn && P.toon && !(P.toonX && P.toonX.ai)) {
        tn = tn.replace(/<\/div>$/, function () { return '<div class="ol-alt-toon paper">' + P.toon.replace('오늘의 만평', '한 컷 더') + '</div></div>'; });
      }
      return wrapIn('daily', f, '<div class="ol-ikick">만평 · 독자 · 다음 호</div>' + (tn ? '<div class="ol-two ol-two6"><div class="ol-pp">' + tn + '</div>' : '<div class="ol-two"><div class="ol-pp paper">' + (P.toon || '') + '</div>') + '<div class="ol-pp paper">' + (P.letters || '') + '</div></div>'
        + (ch ? '<div class="ol-chant"><small>🎶 이번 주 응원가 <i>AI 작사</i></small>' + ch.split(/\n+/).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>' : '')
        + funV2(f)
        + P4(f, 'daily', true).replace(/^<div class="ol-in ol-in-daily"[^>]*>|<\/div>$/g, '')); }
  };
  function pagesOf(f, k) { if (k === 'daily' && f.latest && !f.fz && Y.paperParts) return ['P', 'P2', 'ai', 'tr', 'col', 'back']; return ['P', 'P2', 'P3', 'P4']; }
  var PNAME6 = ['결과', '분석·평점', '기사·이적', '스튜디오', '칼럼', '만평·독자'];
  function pnames(f, k) { return pagesOf(f, k).length === 6 ? PNAME6 : PNAME[k] || PNAME.daily; }

  // ── ① 같은 장면, 7개의 시선: one moment (our first goal, else theirs, else the final whistle), one line per paper ──
  function scene(f) {
    var ev = goalsLine(f), e = ev.filter(function (x) { return x.us && !x.og; })[0] || ev[0] || null, cl = shortClub(f.club), pk = picker(f, 'scene');
    var who = e ? sur(e.n) : '', m = e && e.m != null ? e.m + '분' : '', us = !!(e && e.us), no = e && us ? f.num(e.n) : '';
    // facts() coerces null/blank goals to zero. Check the original fixture, including saved issues.
    var g = f.fz || (f.d.recent || [])[f.idx] || f;
    var scored = [g.gf, g.ga].every(function (n) { return (typeof n === 'number' || typeof n === 'string') && /^\d+$/.test(String(n).trim()) && Number.isSafeInteger(+n); });
    var incomplete = !scored || !ev.ok;
    var L = incomplete && !m ? {
      daily: cl + wa(cl) + ' ' + f.opp + '의 경기가 끝났다.',
      whistle: scored ? '종료 휘슬! 오늘 경기를 한마디로 평한다면?' : '종료 휘슬! 공식 기록을 기다린다.',
      locker: '경기 뒤 라커룸, 감독의 첫마디는 무엇이었을까?',
      offside: '경기 끝! 오늘 가장 기억에 남는 장면은?',
      pitch: scored ? '두 팀 합계 ' + (f.gf + f.ga) + '골. 득점 시각은 더 확인해야 한다.' : '결과가 들어오면 득실 차를 짚어 본다.',
      chron: !scored ? '우리 팀의 경기 기록을 기다린다.' : f.gf > f.ga ? '우리가 이겼다. 이 맛에 축구를 본다.' : f.gf < f.ga ? '오늘은 졌다. 다음 경기를 기약한다.' : '승부를 가리지 못했다. 아쉬움이 남는다.',
      terrace: '휘슬이 울려도 응원은 끝나지 않는다.'
    } : e ? {
      daily: m + (m ? ', ' : '') + who + jo(who, '이', '가') + ' ' + (us ? cl + '의 ' : f.opp + '의 ') + (ev.ok && ev.indexOf(e) === 0 ? '첫 골' : '골') + '을 넣었다.',
      whistle: us ? pk(['한 방! ' + who + jo(who, '이', '가') + ' ' + f.opp + ' 골문을 찢었다!', who + ', 이 골 하나로 오늘의 영웅 확정!', '“' + who + '!” 원정석이 뒤집혔다!']) : pk([who + '에게 당했다! 수비는 어디에?', '악몽의 ' + m + ', ' + who]),
      locker: us ? who + ', 골 넣고 제일 먼저 벤치로 달려갔다(본지 상상)' : '라커룸 소문: ' + m + ' 실점 뒤 주장이 박수를 세 번 쳤다(상상)',
      offside: '[' + m + '] ' + who + ' ' + (us ? '골 장면 이거 실화냐 ㅋㅋ' : '이 골 먹히는 거 맞음?'),
      pitch: (f.st.sh != null ? (us ? cl + ' 슈팅 ' + f.st.sh + '개 중 하나' : f.opp + ' 슈팅 ' + f.st.osh + '개 중 하나') + '가 ' + m + '에 들어갔다.' : m + ' 득점, 이날 경기의 균형을 깬 숫자.') + (f.st.xg != null && us ? ' 이날 기대 득점 ' + num(f.st.xg, 2) + '.' : ''),
      chron: us ? '우리 ' + (no ? no + '번 ' : '') + who + jo(who, '이', '가') + ' 해냈다. ' + (f.home ? '홈 관중이' : '원정석이') + ' 일어섰다.' : '아픈 ' + m + '. 그래도 우리는 고개를 들었다.',
      terrace: us ? m + ', 옆자리 모르는 아저씨랑 끌어안았다.' : m + ', 매점 줄에서 실점 소식을 들었다.'
    } : { daily: '두 팀 모두 골문을 열지 못한 채 종료 휘슬이 울렸다.', whistle: '90분 동안 골은 없었다. 환불 요청 쇄도?', locker: '0-0 뒤 라커룸, 아무도 먼저 말을 꺼내지 않았다(상상).', offside: '0-0 실화? 하이라이트 3분이면 충분', pitch: '슈팅 ' + (f.st.sh != null ? f.st.sh + '-' + f.st.osh : '?') + ', 골은 0-0.', chron: '지지 않았다. 오늘은 그걸로 됐다.', terrace: '골은 없었지만 노래는 90분 내내.' };
    var title = e ? (m ? m + ' ' : '') + who + ' ' + (e.og ? '자책골' : '골') : '종료 휘슬';
    var detail = incomplete ? ' · ' + (scored ? scoreLine(f) : '경기 결과가 아직 없어요') : '';
    return '<div class="ol-scene"><h4><b>같은 장면, 7개의 시선</b><small>' + esc(title) + detail + ' · 신문마다 이렇게 썼어요</small></h4><div>' + OUT.map(function (o) { return '<p class="ol-c-' + o.k + '"><i>' + esc(outName(o, f.d)) + '</i><span>' + esc(L[o.k] || '') + '</span></p>'; }).join('') + '</div></div>';
  }
  // ── ② 기자 적중판: each paper prints a score guess for the next match; the next issue grades it. Kept per club · season ──
  var LSP = 'yagobi.outlets.pred';
  function seasonKey(d) { return (d.career || '') + '|' + (d.club || '') + '|' + (d.season || ''); }
  function predTally(d) {
    var P = jget(LSP, {}); if (P.key !== seasonKey(d)) P = { key: seasonKey(d), g: {} };
    var L = (d.recent || []).filter(function (g) { return g && g.gf != null; }).slice(0, 8), ch = false;
    for (var i = 1; i < L.length; i++) { var pv = L[i], g = L[i - 1], id = g.date + '|' + g.opp; if (P.g[id]) continue; var f0 = { seed: Y.seedOf(pv.date + pv.opp + pv.gf + pv.ga) }, r = {}; OUT.forEach(function (o) { r[o.k] = grade(predOf(f0, o.k), g)[0]; }); P.g[id] = r; ch = true; }
    var ids = Object.keys(P.g); if (ids.length > 70) { ids.sort().slice(0, ids.length - 70).forEach(function (x) { delete P.g[x]; }); ch = true; }
    if (ch) jset(LSP, P);
    var T = OUT.map(function (o) { var t = { k: o.k, ok: 0, hm: 0, n: 0 }; Object.keys(P.g).forEach(function (id) { var x = P.g[id][o.k]; if (!x) return; t.n++; if (x === 'ok') t.ok++; if (x === 'ok' || x === 'hm') t.hm++; }); return t; });
    return T.sort(function (a, b) { return (b.hm + b.ok * 0.5) - (a.hm + a.ok * 0.5) || a.k.localeCompare(b.k); });
  }
  function predBoard(d) {
    var T = predTally(d), n = T.length && T[0].n;
    return '<div class="ol-book ol-pb"><div class="bh"><b>🏅 기자 적중판</b><small>신문마다 다음 경기 스코어를 미리 적어요(다음 호 예고). 승패를 맞히면 적중, 스코어까지 맞히면 정확 · 이번 시즌 ' + (n || 0) + '경기</small><button type="button" data-olpb="t">닫기</button></div>'
      + (n ? '<div class="pb-l">' + T.map(function (t, i) { var r = REP[t.k] || ['', '']; return '<div class="ol-c-' + t.k + (i === T.length - 1 && n >= 3 ? ' last' : '') + '"><em>' + (i + 1) + '</em><b>' + esc(r[0]) + ' <small>' + esc(outName(BY[t.k], d)) + '</small></b><span class="bar"><i style="width:' + Math.round(t.hm / Math.max(1, t.n) * 100) + '%"></i></span><strong>' + t.hm + ' / ' + t.n + '</strong><small>정확 ' + t.ok + '</small></div>'; }).join('') + '</div>'
        + (n >= 3 ? '<p class="pb-f">꼴찌 기자는 다음 호 1면 귀퉁이에 사과문 한 줄을 실어요.</p>' : '') : '<p class="empty">두 경기를 치르면 첫 채점이 나와요.</p>') + '</div>';
  }
  function apology(f, k) { if (!f.latest) return ''; try { var T = predTally(f.d), w = T[T.length - 1]; if (!w || w.k !== k || w.n < 3) return ''; return '<div class="ol-sorry"><b>사과문</b> 본지 ' + esc((REP[k] || ['기자'])[0]) + ' 기자의 스코어 예상이 이번 시즌 ' + w.n + '경기 중 ' + (w.n - w.hm) + '경기 빗나갔습니다. 독자 여러분께 사과드립니다.</div>'; } catch (e) { return ''; } }
  // ── ③ 1면 달력: each match's front page of the star paper, kept for the season; ★ = 올해의 1면 (same as the scrapbook's) ──
  var LSC = 'yagobi.outlets.cal';
  function calNote(f) { try { if (f.fz) return; var d = f.d, C = jget(LSC, {}); if (C.key !== seasonKey(d)) C = { key: seasonKey(d), list: [] }; var id = mid(f); if (C.list.some(function (x) { return x.id === id; })) return; var k = prefs().star;
      C.list.push({ id: id, date: f.date, opp: f.opp, sc: f.gf + '-' + f.ga, res: f.res, home: f.home, k: k, head: headline(f, k), g: { date: f.date, opp: f.opp, home: f.home, gf: f.gf, ga: f.ga, res: f.res, comp: f.comp } }); C.list.sort(function (a, b) { return a.date < b.date ? -1 : 1; }); if (C.list.length > 70) C.list.shift(); jset(LSC, C); } catch (e) { } }
  function calHtml(d, list) {
    var C = jget(LSC, {}), L = C.key === seasonKey(d) ? C.list || [] : [], sv = scraps(); if (!L.length) return '<p class="empty">경기가 끝날 때마다 대표 신문의 1면이 한 칸씩 쌓여요.</p>';
    var by = {}; L.forEach(function (x) { var m = String(x.date).slice(0, 7); (by[m] = by[m] || []).push(x); });
    return Object.keys(by).sort().map(function (m) { return '<div class="cal-m"><h5>' + (+m.slice(5)) + '월</h5><div class="cal-g">' + by[m].map(function (x) { var sid = x.id + '|' + x.k, best = sv.best === sid, i = list.map(function (g) { return g.date + '|' + g.opp; }).indexOf(x.id);
      return '<div class="cal-c r' + esc(x.res) + (best ? ' best' : '') + '"><small>' + esc(Y.md(x.date)) + ' · ' + esc(x.opp) + ' ' + esc(x.sc) + '</small><b>' + esc(x.head) + '</b><span>' + (i >= 0 || x.g ? '<button type="button" data-olcal="' + esc(x.id) + '">펼치기</button>' : '') + '<button type="button" data-olcalbest="' + esc(sid) + '" title="올해의 1면으로">' + (best ? '★ 올해의 1면' : '☆') + '</button></span></div>'; }).join('') + '</div></div>'; }).join('');
  }
  // ── ④ 특별판: first time top of the league, a 4+ match winning run at the top, a derby win → the daily's front page in gold ──
  var LST = 'yagobi.outlets.top';
  function special(f) {
    if (!f.latest || f.res !== 'W') return '';
    var t = tags(f), d = f.d, T = jget(LST, {}); if (T.key !== seasonKey(d)) T = { key: seasonKey(d), first: '' };
    if (f.pos === 1 && !T.first) { T.first = f.date; jset(LST, T); }
    if (f.pos === 1 && T.first === f.date) return '첫 리그 1위';
    if (f.pos === 1 && f.winRun >= 4) return '1위 질주 · ' + f.winRun + '연승';
    if (t.derby) return '더비 승리';
    if (f.winRun >= 4) return f.winRun + '연승';
    return '';
  }
  // ── the other papers' front pages for the same match (the strip under 오늘 신문 1면, links into 가판대) ──
  function othersStrip(f, d) { var pf = prefs(), O = ordered(pf).filter(function (o) { return o.k !== 'daily' && pf.sub[o.k]; }).slice(0, 6); if (!O.length) return '';
    return '<div class="ol-oth"><h5><b>같은 경기, 다른 신문 1면</b><button type="button" data-olgo="rack">가판대에서 전부 보기 ›</button></h5><div>' + O.map(function (o) { return '<button type="button" data-olgo="' + o.k + '" class="ol-c-' + o.k + '"><i>' + esc(outName(o, d)) + '</i><span>' + esc(headline(f, o.k)) + '</span></button>'; }).join('') + '</div></div>'; }

  // ── the screen ──
  var CACHE = {}; // match id + paper → page html (pages are put together once per match)
  function page(f, k, n) { n = n || 0; var PG = pagesOf(f, k); f.pages = PG.length; var id = JSON.stringify([f.d.career,f.d.club,f.d.season,f.comp,f.home]) + '|' + f.date + '|' + f.opp + '|' + f.gf + '-' + f.ga + '|' + (f.scSig || '') + '|' + k + '|' + n + '|' + (f.latest ? 1 : 0) + '|' + PG.length + '|' + (leadFor(f, k) || '') + '|' + (EN ? 'en' : '') + '|' + (stored(LSV) || '') + '|' + PPC.k; if (CACHE[id]) return CACHE[id]; var h = ''; try { var w = PG[n]; h = w === 'P' ? P[k](f) : w === 'P4' ? P4(f, k) : w === 'P2' ? P2[k](f) : w === 'P3' ? P3[k](f) : D[w] ? D[w](f) : ''; } catch (e) { try { Y.diag('outlets ' + k, e); } catch (e2) { } try { console.error('outlets ' + k + ': ' + (e && e.stack || e)); } catch (e3) { } h = '<p class="ol-note">이 지면을 만들지 못했어요.</p>'; } CACHE[id] = h; return h; }
  function sheet(f, k, d, n) { n = n || 0; var o = BY[k], sp = n === 0 && k === 'daily' ? special(f) : '', nm = pnames(f, k);
    return '<div class="ol-sheet ol-s-' + k + ' ol-pg' + n + '"><div class="ol-folio"><span>' + (n % 2 ? esc(outName(o, d)) : dateKo(f.date)) + '</span><span>' + (n % 2 ? dateKo(f.date) : esc(outName(o, d))) + '</span><span>' + (k === 'offside' ? ['▶ 영상', '커뮤니티', '채널 정보', '광고'][n] : (n + 1) + '면' + (n || ST.read ? ' · ' + esc(nm[n] || '') : '')) + (n === 0 ? scrapBtn(f, k) : '') + '</span></div>'
      + (sp ? '<div class="ol-extra ol-gold"><b>특별판</b><span>' + esc(sp) + '</span><i>' + dateKo(f.date) + '</i></div>' : n === 0 && extra(f) ? '<div class="ol-extra"><b>' + (EN ? 'EXTRA' : '호외') + '</b><span>' + esc(extra(f)) + '</span><i>' + (EN ? '號外 · 특별판' : '號外 · 특별판') + '</i></div>' : '')
      + (n === 0 && k !== 'offside' && k !== 'daily' ? olStamp(f) : '')   // stamp-ear-v1: the daily's stamps sit on the photo (they covered the 다음 경기 ear)
       + page(f, k, n) + (n === 0 ? apology(f, k) : '') + (n === 0 && k === 'daily' && ST.pm ? othersStrip(f, d) : '')
       + (ST.read && ST.pair ? readEnd(n) : '') + '</div>'; }
  // yic-v1 (jacob 12-11 에셋 팩): 1면 오른쪽 위에 결과 고무 도장 (데일리는 stamp-ear-v1부터 사진 왼쪽 위) (승 · 무 · 패) + 라이벌전이면 '더비 데이'. 그림을 못 읽으면 아무것도 안 보여요.
  function olStamp(f) { if (!Y.yic || !f || !f.res) return ''; var t = {}; try { t = tags(f) || {}; } catch (e) { } var r = f.res === 'W' ? ['swin', '승리'] : f.res === 'L' ? ['sloss', '패배'] : ['sdraw', '무승부']; var sp = olSpecial(f, t); return '<div class="ol-stamps" aria-hidden="true">' + Y.yic(r[0], '', r[1]) + (sp ? Y.yic(sp[0], '', sp[1]) : '') + '</div>'; }
  function olSpecial(f, t) {
    var d = f.d || {}, st = d.status || {}, me = (d.table || []).filter(function (r) { return r.mine; })[0] || null, L = f.latest, done = L && st.remaining === 0;
    if (done && me && me.pos === 1) return ['p-champ', '우승'];
    if (done && me && /^(up|promo|auto)/i.test(me.zone || '')) return ['p-up', '승격'];
    if (/결승|final/i.test(f.comp || '') && !/준결승|semi/i.test(f.comp || '')) return ['p-final', '결승전'];
    if (t.derby) return ['sderby', '더비 데이'];
    if (t.lrun) return ['p-crisis', '위기 · 3연패'];
    if (L && me && me.zone === 'down') return ['p-rel', '강등권 싸움'];
    if (L && /불만|격분|분노/.test(String((d.board || {}).overall || ''))) return ['p-hot', '감독 자리 흔들'];
    if (L && f.res !== 'L' && f.pos && f.pos <= 2 && (t.top || (f.gap != null && Math.abs(f.gap) <= 3))) return ['p-race', '우승 경쟁'];
    if (L && f.unb >= 6) return ['p-unb', '무패 행진 ' + f.unb + '경기'];
    if (f.res === 'W' && f.star && +f.star.r >= 9) return ['p-ten', '오늘의 별 평점 ' + f.star.r];
    if (f.res === 'W' && t.big) return ['p-xi', '대승 · 베스트 11'];
    if (t.blown || (f.res === 'L' && t.big)) return ['p-flop', '최악의 경기'];
    if (L && Y.deadlineOf && Y.deadlineOf(d)) return ['p-dead', '이적 마감 임박'];
    return null;
  }
  function scraps() { var v = jget(LSS, {}); if (!Array.isArray(v.list)) v.list = []; return v; }
  function scrapId(f, k) { return mid(f) + '|' + k; }
  function scrapBtn(f, k) { var on = scraps().list.some(function (x) { return x.id === scrapId(f, k); }); return ' <button type="button" class="ol-scrapb' + (on ? ' on' : '') + '" data-olscrap="' + k + '" title="스크랩북에 모으기">' + (on ? '★ 스크랩됨' : '☆ 스크랩') + '</button>'; }
  var PNAME = { daily: ['1면', '경기 분석 · 평점', '리그 · 칼럼', '광고 · 다음 호'], whistle: ['1면', '영웅과 역적', '독자 투표 · 말말말', '광고 · 다음 호'], locker: ['1면', '이적 가십', '라커룸 생활', '광고 · 다음 호'], offside: ['영상', '커뮤니티', '채널 정보', '광고'], pitch: ['1면', '선수 데이터', '순위 · 흐름', '광고 · 다음 호'], chron: ['1면', '칼럼 · 독자 편지', '라이벌 · 다음 상대', '광고 · 다음 호'], terrace: ['1면', '원정 일기', '응원가 · 매점', '광고 · 다음 호'] };
  var ST = { idx: 0, pull: null, sp: 0, key: '', fz: null };
  // scrap-open-v1: a scrap keeps its game line (g); older scraps rebuild it from the match centre record of that day
  function scrapGame(d, it) { if (it.g && it.g.gf != null) return it.g; try { var day = String(it.date || '').slice(0, 10), r = Y.mcStore(d).list.filter(function (x) { return x && String(x.date || '').slice(0, 10) === day && x.hs != null && x['as'] != null; })[0]; if (!r) return null; var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, gf = +(mh ? r.hs : r['as']), ga = +(mh ? r['as'] : r.hs); return { date: it.date || r.date, opp: it.opp || (mh ? r.away : r.home), home: mh, gf: gf, ga: ga, res: gf > ga ? 'W' : gf < ga ? 'L' : 'D', comp: r.comp || '' }; } catch (e) { return null; } }
  function curF(d) { return ST.fz ? facts(d, 99, ST.fz) : facts(d, ST.idx); }
  function bookPanel(d, list) { if (!ST.book) return ''; var cal = ST.bt === 'cal';
    return '<div class="ol-book"><div class="bh"><b>' + (cal ? '📅 1면 달력' : '📌 스크랩북') + '</b><span class="ol-bt"><button type="button" data-olbt="scrap" class="' + (cal ? '' : 'on') + '">📌 스크랩 ' + scraps().list.length + '</button><button type="button" data-olbt="cal" class="' + (cal ? 'on' : '') + '">📅 1면 달력</button></span><small>' + (cal ? '경기마다 대표 신문 1면이 한 칸씩 · ☆ 하나를 \'올해의 1면\'으로' : '1면의 ☆ 스크랩을 누르면 여기 모여요 · ★ 하나를 \'올해의 1면\'으로') + '</small><button type="button" data-olbook="t">닫기</button></div>'
      + (cal ? calHtml(d, list) : (function () { var sv = scraps(), L2 = sv.list.slice().reverse(); return (L2.length ? '<div class="g">' + L2.map(function (x) { var i = list.map(function (g) { return g.date + '|' + g.opp; }).indexOf(x.date + '|' + x.opp), best = sv.best === x.id; return '<div class="it ol-c-' + x.k + (best ? ' best' : '') + '">' + (best ? '<em>올해의 1면</em>' : '') + '<small>' + esc(outName(BY[x.k] || BY.daily, d)) + ' · ' + esc(Y.md(x.date)) + ' · ' + esc(x.sc || '') + '</small><b>' + esc(x.head || '') + '</b><span>' + (i >= 0 || scrapGame(d, x) ? '<button type="button" data-olopen="' + esc(x.id) + '">펼쳐 보기</button>' : '<i title="그날 경기 기록이 남아 있지 않아요 · 제목만 보관">제목만 보관</i>') + '<button type="button" data-olbest="' + esc(x.id) + '"' + (best ? ' class="on"' : '') + '>★</button><button type="button" data-olunscrap="' + esc(x.id) + '" title="빼기">✕</button></span></div>'; }).join('') + '</div>' : '<p class="e">아직 모은 1면이 없어요. 마음에 드는 1면에서 ☆ 스크랩을 눌러 보세요.</p>'); })()) + '</div>';
  }
  var STS = ST, STP = { idx: 0, pull: null, sp: 0, key: '', fz: null, pm: 1 }, HOST = { stand: null, paper: null };
  function useST(pm) { ST = pm ? STP : STS; }
  // Only the current six-page Daily uses single leaves. A spread keeps its original pair index.
  function readNav(first) {
    return '<nav class="ol-tabs" aria-label="신문 지면">' + PNAME6.map(function (title, i) {
      var here = i === first || ST.pair && i === first + 1;
      return '<button type="button" data-olpage="' + i + '"' + (here ? ' class="on"' : '') +
        (i === ST.leaf ? ' aria-current="page"' : '') + '><b>' + (i + 1) + '면</b> <span>' + title + '</span></button>';
    }).join('') + '<div class="ol-reading-mode"><button type="button" data-olpair title="보기 방식 바꾸기"><i aria-hidden="true"></i>' +
      (ST.pair ? '한 면씩 보기' : '두 면 펼쳐 보기') + '</button><small>← → 키로 넘기기</small></div></nav>';
  }
  function readEnd(n) {
    var i = (n + 1) % PNAME6.length;
    var label = i ? (i + 1) + '면 · ' + PNAME6[i] + ' ▶' : '1면 · 결과로 돌아가기';
    return '<div class="ol-end"><button type="button" data-olpage="' + i + '">' + label + '</button></div>';
  }
  // pair-def-v1 (jacob 12-22 '한번에 2면씩나오게'): two pages side by side by default; the choice is kept; narrow windows open one page.
  function pairPref() { var v = null; try { v = localStorage.getItem('yagobi.olpair'); } catch (e) { } return v == null ? (window.innerWidth || 0) >= 1400 : v === '1'; }
  function readPaper(f, d, pm) {
    if (ST.pair == null) ST.pair = pairPref();
    var step = ST.pair ? 2 : 1;
    ST.nsp = PNAME6.length / step;
    ST.sp = Math.min(ST.nsp - 1, Math.max(0, ST.sp));
    var first = ST.sp * step;
    if (!ST.pair || ST.leaf !== first + 1) ST.leaf = first;
    var pages = sheet(f, 'daily', d, first) + (ST.pair ? sheet(f, 'daily', d, first + 1) : '');
    var rail = readNumbers(f);
    return readNav(first) + '<div class="ol-spread' + (rail ? ' ol-with-numbers' : '') + (!ST.pair && first < 2 ? ' ol-wide' : '') + '">' + pages + rail + (ST.pair ? '' : readEnd(first)) + '</div>' +
      (pm || first ? '' : scene(f));
  }
  function goLeaf(n, pair, viaKey) {
    ST.leaf = Math.max(0, Math.min(PNAME6.length - 1, n));
    ST.pair = !!pair;
    ST.sp = ST.pair ? Math.floor(ST.leaf / 2) : ST.leaf;
    rerender();
    var host = ST === STP ? HOST.paper : HOST.stand;
    if (!host) return;
    var tabs = host.querySelector('.ol-tabs'), box = host.closest('.pp-box-ov');
    if (!tabs) return;
    if (box) box.scrollTop = 0;
    else if (tabs.getBoundingClientRect().top < 0) tabs.scrollIntoView({block:'start'});
    if (ST.pair && ST.leaf % 2) {
      var other = host.querySelector('.ol-pg' + ST.leaf), before = host.querySelector('.ol-pg' + (ST.leaf - 1));
      if (other && before && other.offsetTop > before.offsetTop) other.scrollIntoView({block:'start'});
    }
    if (viaKey) tabs.querySelector('[aria-current]').focus({preventScroll:true});
  }

  function render(d, v, mode) {
    if(!turn)v._olwait=++ticket;
    if(!turn&&d.recent?.length){
      const id=v._olwait;
      if(!v.firstChild)v.innerHTML='<p class="empty">신문을 펼치는 중이에요…</p>';
      return news(d,()=>{if(id===v._olwait&&v.isConnected!==false)render(d,v,mode);},mode==='paper'?STP:STS);
    }
    var pm = mode === 'paper'; useST(pm); HOST[pm ? 'paper' : 'stand'] = v;
    css(); try { Y.loadMod('olfont'); Y.loadMod('olserif'); } catch (e) { }
    var pf = prefs(), list = (d.recent || []).filter(function (g) { return g && g.gf != null; }).slice(0, 8); EN = !!pf.en;
    if (pm && list.length) { pf.cur = 'daily'; pf.mode = 'one'; pf.sub.daily = true; }
    if (!list.length) { if (pm) { v.innerHTML = ''; return; } v.innerHTML = Y.modPiece('empty', 'page', ['stand', d]); return; }
    if (ST.idx >= list.length) ST.idx = 0;
    var f = curF(d); if (!f && ST.fz) { ST.fz = null; f = facts(d, ST.idx); } if (!f) return; if (f.latest) calNote(f);
    if (ST.ofLink) {
      var link = ST.ofLink, game = (d.recent || [])[ST.idx];
      if (link.host === v && game && ofReader().same(link,d,game) && pf.sub[link.k]) {
        pf.cur = link.k; pf.mode = 'one';
      } else { ST.ofLink = null; ST.ofTrail = []; }
    }
    var ORD = ordered(pf), subs = ORD.filter(function (o) { return pf.sub[o.k]; }); if (!subs.length) subs = [BY.daily];
    if (!pf.sub[pf.cur]) pf.cur = subs[0].k;
    var dates = list.map(function (g, i) { return '<button type="button" data-oldate="' + i + '" class="' + (!ST.fz && i === ST.idx ? 'on' : '') + '" title="' + esc(g.opp) + ' ' + g.gf + '-' + g.ga + '">' + esc(Y.md(g.date)) + ' <i class="r' + esc(g.res || '') + '">' + esc(g.res === 'W' ? '승' : g.res === 'L' ? '패' : '무') + '</i></button>'; }).join('');
    var bookBtn = '<button type="button" class="ol-ordb' + (ST.book ? ' on' : '') + '" data-olbook="t">📌 스크랩북 · 1면 달력</button>';
    var head = pm ? '<div class="ol-vhead ol-phd">%%PNAV%%<span class="ol-dates"><small>지난 호</small>' + dates + (ST.fz ? '<button type="button" class="on" data-oldate="0">📌 ' + esc(Y.md(ST.fz.date)) + '</button>' : '') + '</span>' + bookBtn + '<button type="button" class="ol-ordb ol-go" data-olgo="stand">🗞 가판대 · 다른 신문 ' + (OUT.length - 1) + '곳 ›</button></div>' + bookPanel(d, list) : null;
    if (!head) head = '<div class="ol-vhead"><b>🗞 가판대</b><small>경기가 끝나면 매체 ' + subs.length + '곳이 1면을 내요</small><span class="ol-dates">' + dates + (ST.fz ? '<button type="button" class="on" data-oldate="0" title="스크랩북에서 연 지난 신문 · 누르면 최신 경기로">📌 ' + esc(Y.md(ST.fz.date)) + ' <i class="r' + esc(ST.fz.res || '') + '">' + esc(ST.fz.res === 'W' ? '승' : ST.fz.res === 'L' ? '패' : '무') + '</i></button>' : '') + '</span>'
      + '<span class="ol-mode"><button type="button" data-olmode="one" class="' + (pf.mode === 'one' ? 'on' : '') + '">한 곳씩</button><button type="button" data-olmode="rack" class="' + (pf.mode === 'rack' ? 'on' : '') + '">진열대</button></span><button type="button" class="ol-ordb' + (ST.ord ? ' on' : '') + '" data-olord="t" title="신문사 순서 바꾸기">⇅ 순서</button><button type="button" class="ol-ordb' + (EN ? ' on' : '') + '" data-olen="t" title="신문 이름(제호)을 영어로">' + (EN ? 'Aa 영어 제호' : '가 한글 제호') + '</button><button type="button" class="ol-ordb' + (ST.pb ? ' on' : '') + '" data-olpb="t">🏅 적중판</button>' + bookBtn + '</div>'
      + bookPanel(d, list) + (ST.pb ? predBoard(d) : '')
      + (ST.ord ? '<div class="ol-ord"><b>신문사 순서</b><small>끌어서 옮기거나 ◀ ▶ 로 바꿔요 · 저장돼요</small><div class="l">' + ORD.map(function (o, i) { return '<span data-oldrag="' + o.k + '"><em>' + (i + 1) + '</em>' + o.ico + ' ' + esc(outName(o, d)) + '<button type="button" data-olmv="' + o.k + ':-1"' + (i ? '' : ' disabled') + ' title="앞으로">◀</button><button type="button" data-olmv="' + o.k + ':1"' + (i < ORD.length - 1 ? '' : ' disabled') + ' title="뒤로">▶</button></span>'; }).join('') + '</div><button type="button" data-olord="reset">기본 순서</button><button type="button" data-olord="t" class="ok">완료</button></div>' : '');
    var row = '<div class="ol-row">' + ORD.map(function (o) { var on = pf.sub[o.k]; return '<div data-oldrag="' + o.k + '" class="ol-card ol-c-' + o.k + (o.k === pf.cur && pf.mode === 'one' ? ' cur' : '') + (on ? '' : ' off') + '" data-olpick="' + o.k + '" role="button" tabindex="0"><div class="nm"><i>' + o.ico + '</i><b class="t">' + esc(outName(o, d)) + '</b>' + (pf.star === o.k ? '<u title="대표 신문">★</u>' : '') + (extra(f) ? '<s class="ol-xb">호외</s>' : '') + '</div><div class="hl">' + esc(headline(f, o.k)) + '</div><div class="ft"><span>' + esc(o.tone) + (o.sp ? ' · ' + '🌶'.repeat(o.sp) : '') + '</span><button type="button" data-olsub="' + o.k + '" title="' + (on ? '구독 끄기' : '구독하기') + '">' + (on ? '✓' : '+') + '</button><button type="button" data-olstar="' + o.k + '" title="대표 매체로">★</button></div></div>'; }).join('') + '</div>';
    var body;
    ST.read = pf.mode === 'one' && pagesOf(f, pf.cur).length === 6;
    if (pf.mode === 'rack') {
      body = kioskV2(f, d, subs, list); if (!body) body = '<div class="ol-rackwrap"><div class="awn"></div><div class="sign"><b>야고비 가판대</b><small>' + dateKo(f.date) + ' · ' + scoreLine(f) + ' · 신문을 눌러 뽑아 보세요</small></div><div class="ol-rack">' + subs.map(function (o) { return '<button type="button" class="ol-np ol-n-' + o.k + '" data-olpull="' + o.k + '"><div class="mh">' + esc(outName(o, d)) + '</div><div class="hd">' + esc(headline(f, o.k)) + '</div>' + rackArt(f, o.k) + '</button>'; }).join('') + '</div></div>';
    } else {
      var kk = pf.cur + '|' + (ST.fz ? 'z' + ST.fz.date : ST.idx); if (ST.key !== kk) { ST.key = kk; ST.sp = 0; ST.leaf = 0; }
      if (pf.cur === 'board') { ST.nsp = 1; ST.sp = 0; v.innerHTML = '<div class="ol-view' + (pm ? ' ol-pmode' : '') + '">' + head.replace('%%PNAV%%', '') + (pm ? '' : row) + boardBody(f) + '</div>'; addFolio(v,d,f,'board',pm); var T0 = ((window.YG || {}).mods || {}).oltoon; if (T0 && T0.paint) T0.paint(); return; }
      if (ST.read) {
        body = readPaper(f, d, pm);
      } else {
        var nm = pnames(f, pf.cur), nsp = Math.ceil(pagesOf(f, pf.cur).length / 2); if (ST.sp >= nsp) ST.sp = nsp - 1; var a = ST.sp * 2; ST.nsp = nsp;
        var pnav = '<div class="ol-pnav"' + (pm ? ' title="← → 키로도 넘겨요"' : '') + '><button type="button" data-olsp="-1"' + (ST.sp ? '' : ' disabled') + ' aria-label="앞 면">◀</button>' + Array.apply(null, Array(nsp)).map(function (x, i) { return '<button type="button" data-olsp="=' + i + '" class="' + (ST.sp === i ? 'on' : '') + '"><b>' + (i * 2 + 1) + '–' + (i * 2 + 2) + '면</b><small>' + esc(nm[i * 2] + ' · ' + nm[i * 2 + 1]) + '</small></button>'; }).join('') + '<button type="button" data-olsp="1"' + (ST.sp < nsp - 1 ? '' : ' disabled') + ' aria-label="다음 면">▶</button><span>← → 로 넘기기' + (pm ? '' : ' · Esc 진열대') + '</span></div>';
        body = (pm ? '' : pnav) + '<div class="ol-spread">' + sheet(f, pf.cur, d, a) + sheet(f, pf.cur, d, a + 1) + '</div>' + pnav.replace('ol-pnav', 'ol-pnav bot')
          + (pm || ST.sp ? '' : scene(f));
      }
    }
    head = head.replace('%%PNAV%%', pm && pf.mode !== 'rack' && typeof pnav === 'string' ? pnav : '');
    v.innerHTML = '<div class="ol-view' + (pm ? ' ol-pmode' : '') + (ST.read ? ' ol-read' + (ST.pair ? ' ol-pair' : ' ol-single') : '') + '">' + head + (pm ? '' : row) + body + '</div>';
    if (pm) { var wb = v.closest('.pp-box-ov'); if (wb) wb.classList.toggle('ol-wide2', !!(ST.read && ST.pair)); }   // pair-pop-v1 (jacob 12-22 '여기도 2면씩보이게')
    if (pf.mode === 'one') addFolio(v,d,f,pf.cur,pm);
  }
  function rerender() { var d = Y.data && Y.data(), pm = ST === STP, v = pm ? HOST.paper : document.getElementById('view-stand'); if (d && v && v.isConnected) render(d, v, pm ? 'paper' : ''); }
  document.addEventListener('click', function click(e) {
    var t = e.target, entry = t && t.closest && t.closest('[data-ol4]');
    if (entry) { e.preventDefault(); comicDesk().open(entry); return; }
    if (!t || !t.closest || !t.closest('#view-stand, .ol-ph')) return; var ph0 = t.closest('.ol-ph'); if (ph0) HOST.paper = ph0; useST(!!ph0); if (ST.nopick) { e.preventDefault(); return; }
    if(!turn&&t.closest('[data-olcal],[data-olcalbest],[data-olvote],[data-olquiz],[data-olscrap],[data-olbest],[data-olunscrap],[data-olopen]')){
      const d=Y.data();if(d)news(d,()=>{if(t.isConnected)click(e);});return;
    }
    var b, pf = prefs();
    if (t.closest('[data-olgo],[data-olcal],[data-olopen],[data-olmode],[data-olpick],[data-olpull],[data-oldate],[data-olsub]')) {
      ST.ofLink = null; ST.ofTrail = [];
    }
    if ((b = t.closest('[data-olgo]'))) {
      var g = b.getAttribute('data-olgo');
      STS.idx = ST.idx; STS.fz = ST.fz; STS.sp = 0; STS.key = '';
      if (g === 'rack') STS.book = STS.pb = STS.ord = false;
      else if (g !== 'stand') { pf.cur = g; pf.sub[g] = true; }
      pf.mode = g === 'rack' ? 'rack' : 'one'; savePrefs(pf);
      var ov = b.closest('.pp-ov'); if (ov) ov.remove();
      var stand = document.getElementById('view-stand');
      if (stand) stand._ols = null;
      if (Y.state) { Y.state.dirty = Y.state.dirty || {}; Y.state.dirty.stand = true; }
      goTab('stand'); return;
    }
    if ((b = t.closest('[data-olpb]'))) { ST.pb = !ST.pb; rerender(); return; }
    if ((b = t.closest('[data-olbt]'))) { ST.bt = b.getAttribute('data-olbt'); rerender(); return; }
    if ((b = t.closest('[data-olcal]'))) { var d1 = Y.data(), C1 = jget(LSC, {}), it1 = (C1.list || []).filter(function (x) { return x.id === b.getAttribute('data-olcal'); })[0]; if (it1 && d1) { var l1 = (d1.recent || []).filter(function (g2) { return g2 && g2.gf != null; }).slice(0, 8), i1 = l1.map(function (g2) { return g2.date + '|' + g2.opp; }).indexOf(it1.id); ST.idx = i1 >= 0 ? i1 : 0; ST.fz = i1 >= 0 ? null : it1.g; ST.book = false; if (ST !== STP) { pf.cur = it1.k; pf.mode = 'one'; savePrefs(pf); } rerender(); } return; }
    if ((b = t.closest('[data-olcalbest]'))) { var d2 = Y.data(), id2 = b.getAttribute('data-olcalbest'), sv2 = scraps(), C2 = jget(LSC, {}), it2 = (C2.list || []).filter(function (x) { return x.id + '|' + x.k === id2; })[0]; if (sv2.best === id2) sv2.best = ''; else { if (it2 && !sv2.list.some(function (x) { return x.id === id2; })) sv2.list.push({ id: id2, k: it2.k, date: it2.date, opp: it2.opp, sc: it2.sc, head: it2.head, g: it2.g }); sv2.best = id2; } jset(LSS, sv2); rerender(); return; }
    if ((b = t.closest('[data-olsub]'))) { e.stopPropagation(); var k = b.getAttribute('data-olsub'); pf.sub[k] = !pf.sub[k]; if (!ALL.some(function (o) { return pf.sub[o.k]; })) pf.sub[k] = true; savePrefs(pf); rerender(); return; }
    if ((b = t.closest('[data-olstar]'))) { e.stopPropagation(); pf.star = b.getAttribute('data-olstar'); pf.sub[pf.star] = true; savePrefs(pf); rerender(); return; }
    if ((b = t.closest('[data-olquiz]'))) { var dq = Y.data(), fq = dq && curF(dq); if (fq) { var Fq = funGet(), pq = b.getAttribute('data-olquiz'), iq = pq.indexOf(':'), idq = mid(fq); Fq.q[idq] = Fq.q[idq] || {}; if (Fq.q[idq][pq.slice(0, iq)] == null) { Fq.q[idq][pq.slice(0, iq)] = pq.slice(iq + 1); var kq = Object.keys(Fq.q); if (kq.length > 60) delete Fq.q[kq[0]]; jset(LSF, Fq); rerender(); } } return; }
    if ((b = t.closest('[data-olvote]'))) { var d5 = Y.data(), f5 = d5 && curF(d5); if (f5) { var vv = jget(LSV, {}), nm5 = b.getAttribute('data-olvote'), id5 = mid(f5); if (vv[id5] === nm5) delete vv[id5]; else vv[id5] = nm5; var ks = Object.keys(vv); if (ks.length > 60) delete vv[ks[0]]; jset(LSV, vv); rerender(); } return; }
    if ((b = t.closest('[data-olscrap]'))) { var d6 = Y.data(), f6 = d6 && curF(d6); if (f6) { var k6 = b.getAttribute('data-olscrap'), sv = scraps(), id6 = scrapId(f6, k6), at = sv.list.map(function (x) { return x.id; }).indexOf(id6); if (at >= 0) sv.list.splice(at, 1); else { sv.list.push({ id: id6, k: k6, date: f6.date, opp: f6.opp, sc: scoreLine(f6), head: headline(f6, k6), g: { date: f6.date, opp: f6.opp, home: f6.home, gf: f6.gf, ga: f6.ga, res: f6.res, comp: f6.comp } }); if (sv.list.length > 120) sv.list.shift(); } jset(LSS, sv); rerender(); } return; }
    if ((b = t.closest('[data-olen]'))) { pf.en = !pf.en; savePrefs(pf); rerender(); return; }
    if ((b = t.closest('[data-olbook]'))) { ST.book = !ST.book; rerender(); return; }
    if ((b = t.closest('[data-olbest]'))) { var s7 = scraps(), id7 = b.getAttribute('data-olbest'); s7.best = s7.best === id7 ? '' : id7; jset(LSS, s7); rerender(); return; }
    if ((b = t.closest('[data-olunscrap]'))) { var s8 = scraps(), id8 = b.getAttribute('data-olunscrap'); s8.list = s8.list.filter(function (x) { return x.id !== id8; }); if (s8.best === id8) s8.best = ''; jset(LSS, s8); rerender(); return; }
    if ((b = t.closest('[data-olopen]'))) { var s9 = scraps(), it = s9.list.filter(function (x) { return x.id === b.getAttribute('data-olopen'); })[0], d9 = Y.data(); if (it && it.k !== 'daily' && ST === STP) { STS.book = false; useST(false); var ov9 = b.closest('.pp-ov'); if (ov9) ov9.remove(); goTab('stand'); } if (it && d9) { var l9 = (d9.recent || []).filter(function (g) { return g && g.gf != null; }).slice(0, 8), i9 = l9.map(function (g) { return g.date + '|' + g.opp; }).indexOf(it.date + '|' + it.opp); var g9 = i9 >= 0 ? null : scrapGame(d9, it); if (i9 >= 0 || g9) { ST.idx = i9 >= 0 ? i9 : 0; ST.fz = g9; ST.book = false; pf.cur = it.k; pf.sub[it.k] = true; pf.mode = 'one'; savePrefs(pf); rerender(); try { window.scrollTo(0, 0); } catch (er) { } } else { try { Y.toast && Y.toast('그날 경기 기록이 남아 있지 않아 다시 열 수 없어요 · 제목은 스크랩북에 그대로 있어요'); } catch (er) { } } } return; }
    if ((b = t.closest('[data-olord]'))) { if (b.getAttribute('data-olord') === 'reset') { pf.order = []; savePrefs(pf); } else ST.ord = !ST.ord; rerender(); return; }
    if ((b = t.closest('[data-olmv]'))) { var mv = b.getAttribute('data-olmv').split(':'), oi = pf.order.indexOf(mv[0]), ni = oi + (+mv[1]); if (oi >= 0 && ni >= 0 && ni < pf.order.length) { pf.order.splice(oi, 1); pf.order.splice(ni, 0, mv[0]); savePrefs(pf); rerender(); } return; }
    if ((b = t.closest('[data-olmode]'))) { pf.mode = b.getAttribute('data-olmode'); savePrefs(pf); rerender(); return; }
    if (ST.read && (b = t.closest('[data-olpair],[data-olpage]'))) {
      var toggle = b.hasAttribute('data-olpair');
      if (toggle) try { localStorage.setItem('yagobi.olpair', ST.pair ? '0' : '1'); } catch (er) { }
      goLeaf(toggle ? ST.leaf : +b.dataset.olpage, toggle ? !ST.pair : ST.pair, e.detail === 0);
      return;
    }
    if ((b = t.closest('[data-olsp]'))) { var a2 = b.getAttribute('data-olsp'); ST.sp = a2.charAt(0) === '=' ? +a2.slice(1) : Math.max(0, Math.min((ST.nsp || 2) - 1, ST.sp + (+a2))); rerender(); try { var hs = ST === STP ? HOST.paper : document.getElementById('view-stand'), sp0 = hs.querySelector('.ol-pnav'); if (sp0 && sp0.getBoundingClientRect().top < 0) sp0.scrollIntoView({ block: 'start' }); } catch (er) { } return; }
    if ((b = t.closest('[data-oldate]'))) { ST.idx = +b.getAttribute('data-oldate') || 0; ST.fz = null; rerender(); return; }
    if ((b = t.closest('[data-olpick]'))) { var k2 = b.getAttribute('data-olpick'); pf.cur = k2; pf.sub[k2] = true; pf.mode = 'one'; savePrefs(pf); rerender(); return; }
    if ((b = t.closest('[data-olpull]'))) { // pulled from the rack: lifts and tilts (transform only), then opens
      var k3 = b.getAttribute('data-olpull'); if (ST.pull) return; b.classList.add('pull'); ST.pull = setTimeout(function () { ST.pull = null; var p2 = prefs(); p2.cur = k3; p2.mode = 'one'; savePrefs(p2); rerender(); try { window.scrollTo(0, 0); } catch (er) { } }, 420); return; }
  });
  // drag to reorder (cards row and the 순서 panel); saved in prefs.order
  var DRG = null; // pointer drag (works with mouse, pen, touch and in every WebView), saved in prefs.order
  document.addEventListener('pointerdown', function (e) { if (e.button) return; var t = e.target; if (!t || !t.closest || t.closest('button')) return; var b = t.closest('#view-stand [data-oldrag]'); if (b) useST(false); if (b) DRG = { k: b.getAttribute('data-oldrag'), x: e.clientX, y: e.clientY, moved: false, el: b }; });
  document.addEventListener('pointermove', function (e) { if (!DRG || DRG.moved) return; if (Math.abs(e.clientX - DRG.x) + Math.abs(e.clientY - DRG.y) > 8) { DRG.moved = true; DRG.el.classList.add('drg'); try { document.getElementById('view-stand').classList.add('ol-dragging'); } catch (er) { } } });
  document.addEventListener('pointerup', function (e) {
    if (!DRG) return; var d = DRG; DRG = null; d.el.classList.remove('drg'); try { document.getElementById('view-stand').classList.remove('ol-dragging'); } catch (er) { }
    if (!d.moved) return; ST.nopick = true; setTimeout(function () { ST.nopick = false; }, 0);
    var o = document.elementFromPoint(e.clientX, e.clientY), b = o && o.closest && o.closest('#view-stand [data-oldrag]'); if (!b) return;
    var to = b.getAttribute('data-oldrag'), pf = prefs(); if (to === d.k) return; var ti = pf.order.indexOf(to); pf.order.splice(pf.order.indexOf(d.k), 1); pf.order.splice(ti, 0, d.k); savePrefs(pf); rerender();
  });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' || document.getElementById('yg-toon4')) return; var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA') return;
    var ph = HOST.paper; if (!ph || !ph.isConnected) { ph = document.querySelector('.pp-ov .ol-ph') || document.querySelector('#view-story.on .ol-ph'); if (ph) HOST.paper = ph; }
    var phOn = ph && ph.isConnected && ph.offsetParent && (ph.closest('.pp-ov') || (document.getElementById('view-story') || {}).classList && document.getElementById('view-story').classList.contains('on'));
    if (phOn) { if (e.key === 'Escape') return; useST(true); var ns0 = Math.max(0, Math.min((ST.nsp || 1) - 1, ST.sp + (e.key === 'ArrowLeft' ? -1 : 1))); if (ns0 !== ST.sp) { if (ST.read) goLeaf(ns0 * (ST.pair ? 2 : 1), ST.pair, true); else { ST.sp = ns0; rerender(); } } e.preventDefault(); return; }
    var v = document.getElementById('view-stand'); if (!v || !v.classList.contains('on')) return; useST(false); var pf = prefs(); if (e.key !== 'Escape') { if (pf.mode !== 'one') return; var ns = Math.max(0, Math.min((ST.nsp || 2) - 1, ST.sp + (e.key === 'ArrowLeft' ? -1 : 1))); if (ns !== ST.sp) { if (ST.read) goLeaf(ns * (ST.pair ? 2 : 1), ST.pair, true); else { ST.sp = ns; rerender(); } } e.preventDefault(); return; } if (pf.mode === 'one') { ST.ofLink = null; ST.ofTrail = []; pf.mode = 'rack'; savePrefs(pf); rerender(); } });
  function goTab(v) { try { var b = document.createElement('button'); b.setAttribute('data-v6tab', v); b.style.display = 'none'; document.body.appendChild(b); b.click(); b.remove(); } catch (e) { } }

  // ── styles (only while 가판대 has been opened; no new fonts, no images) ──
  function css() {
    if (document.getElementById('ol-css')) return;
    var s = document.createElement('style'); s.id = 'ol-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  var SER = "'Batang','Noto Serif KR',serif", SAN = "Pretendard,'Malgun Gothic',sans-serif";
  var HED = "'Yagobi Paper Serif','Batang','Noto Serif KR',serif", TAB = "'Anton','Black Han Sans'," + "Pretendard,'Malgun Gothic',sans-serif";
  var CSS = [
    '.ol-view{max-width:1320px;margin:0 auto}',
    '.ol-vhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 14px;border-radius:12px;background:var(--panel,var(--card,var(--uin10, #1b1f27)));color:var(--ink,inherit);border:1px solid var(--line,transparent);margin-bottom:10px}.ol-vhead>b{font-size:17px}.ol-vhead>small{color:var(--muted,var(--uin28, #9aa0a6));font-size:12px}',
    '.ol-dates{display:flex;gap:4px;flex-wrap:wrap;margin-left:auto}.ol-dates button,.ol-mode button{font:800 12px ' + SAN + ';padding:4px 8px;border-radius:7px;border:1px solid var(--line,var(--uin14, #333a45));background:transparent;color:inherit;cursor:pointer}.ol-dates button.on,.ol-mode button.on{background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);border-color:var(--uin37, #ebe2cd)}.ol-dates i{font-style:normal;font-size:10.5px;opacity:.75}.ol-dates i.rW{color:var(--uic5_14_2, #22c55e)}.ol-dates i.rL{color:var(--uic1_13_2, #ef4444)}.ol-dates button.on i.rW{color:var(--uic5_11_1, #15803d)}.ol-dates button.on i.rL{color:var(--uic1_10_2, #b91c1c)}.ol-mode{display:flex;gap:4px}',
    '.ol-ordb{font:800 12px ' + SAN + ';padding:4px 8px;border-radius:7px;border:1px solid var(--line,var(--uin14, #333a45));background:transparent;color:inherit;cursor:pointer}.ol-ordb.on{background:var(--uic3_16_1, #f0b429);color:var(--uin9, #1c1a17);border-color:var(--uic3_16_1, #f0b429)}.ol-card.drg,.ol-ord .drg{opacity:.35}.ol-row,.ol-ord .l{user-select:none;-webkit-user-select:none}.ol-dragging,.ol-dragging *{cursor:grabbing!important}',
    '.ol-ord{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:-4px 0 10px;padding:8px 10px;border:1px solid var(--line,var(--uin14, #333a45));border-radius:9px;font:700 12px ' + SAN + '}.ol-ord>b{font-weight:900}.ol-ord>small{opacity:.65;font-weight:600}.ol-ord .l{display:flex;flex-wrap:wrap;gap:5px;flex-basis:100%}.ol-ord .l span{display:inline-flex;align-items:center;gap:4px;padding:3px 4px 3px 8px;border-radius:7px;background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);cursor:grab;white-space:nowrap}.ol-ord .l em{font-style:normal;font-weight:900;color:var(--uic2_11_1, #b45309)}.ol-ord .l button{border:0;background:rgba(0,0,0,.08);border-radius:5px;width:20px;height:20px;cursor:pointer;font-size:10px;color:var(--uin9, #1c1a17)}.ol-ord .l button:disabled{opacity:.25;cursor:default}.ol-ord>button{font:800 12px ' + SAN + ';padding:4px 10px;border-radius:7px;border:1px solid var(--line,var(--uin14, #333a45));background:transparent;color:inherit;cursor:pointer}.ol-ord>button.ok{background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);border-color:var(--uin37, #ebe2cd)}',
    '.ol-v{cursor:pointer;border-radius:4px}.ol-v:hover{background:rgba(var(--uin24r, 127, 127, 127), .12)}.ol-v.mine{outline:2px solid var(--uic3_16_1, #f0b429);outline-offset:1px}.ol-mv{text-decoration:none;font:800 10.5px ' + SAN + ';background:var(--uic3_16_1, #f0b429);color:var(--uin9, #1c1a17);border-radius:4px;padding:0 4px;margin-left:4px;white-space:nowrap}',
    '.ol-fol{margin-top:12px;border:2px solid currentColor;border-left-width:6px;padding:8px 12px;display:grid;gap:2px}.ol-fol small{font:800 11px ' + SAN + ';letter-spacing:.06em;opacity:.75}.ol-fol b{font:900 17px ' + SAN + '}.ol-fol b i{font:700 12px ' + SAN + ';font-style:normal;opacity:.7;margin-left:6px}.ol-fol span{font:600 13.5px/1.5 ' + SAN + '}.ol-fol em{font-style:normal;font-weight:900}.ol-fol.ok em,.ol-fol.ok b{color:var(--uic5_11_1, #15803d)}.ol-fol.no em{color:var(--uic1_10_2, #b91c1c)}.ol-fol.hm em{color:var(--uic2_11_1, #b45309)}',
    '.ol-spat{margin-top:12px;background:rgba(0,0,0,.05);padding:10px 12px;border-top:3px double currentColor}.ol-spat small{display:block;font:800 11px ' + SAN + ';letter-spacing:.08em;opacity:.7}.ol-spat q{display:block;font:800 17px/1.35 ' + SER + ';margin:4px 0 2px}.ol-spat cite{font:700 12px ' + SAN + ';font-style:normal;opacity:.75}.ol-spat p{font:700 13.5px/1.5 ' + SAN + ';margin:6px 0 0!important}.ol-offside .ol-spat,.ol-in-offside .ol-spat{background:rgba(255,255,255,.06)}',
    '.ol-extra{display:flex;align-items:center;gap:10px;background:var(--uic1_11_2, #c8102e);color:#fff;padding:6px 12px;margin:0 0 10px;transform:rotate(-.4deg);box-shadow:0 2px 0 rgba(0,0,0,.25)}.ol-extra b{font:400 30px/1 ' + TAB + ';letter-spacing:.02em}.ol-extra span{font:900 18px ' + SAN + ';flex:1;min-width:0}.ol-extra i{font:700 11px ' + SAN + ';font-style:normal;opacity:.85;white-space:nowrap}',
    '.ol-scrapb{margin-left:8px;font:800 10.5px ' + SAN + ';padding:1px 7px;border-radius:9px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer;letter-spacing:0}.ol-scrapb.on{background:var(--uic3_16_1, #f0b429);color:var(--uin9, #1c1a17);border-color:var(--uic3_16_1, #f0b429)}',
    '.ol-xb{position:absolute;top:-7px;right:8px;text-decoration:none;font:900 10px/16px ' + SAN + ';background:var(--uic1_11_2, #c8102e);color:#fff;border-radius:4px;padding:0 5px;box-shadow:0 1px 2px rgba(0,0,0,.4)}',
    '.ol-book{margin:-4px 0 12px;padding:10px 12px;border:1px solid var(--line,var(--uin14, #333a45));border-radius:10px}.ol-book .bh{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}.ol-book .bh b{font:900 15px ' + SAN + '}.ol-book .bh small{font:600 12px ' + SAN + ';opacity:.7;flex:1;min-width:200px}.ol-book button{font:800 12px ' + SAN + ';padding:3px 9px;border-radius:7px;border:1px solid var(--line,var(--uin14, #333a45));background:transparent;color:inherit;cursor:pointer}.ol-book button.on{background:var(--uic3_16_1, #f0b429);color:var(--uin9, #1c1a17);border-color:var(--uic3_16_1, #f0b429)}',
    '.ol-book .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}.ol-book .it{position:relative;background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:4px;border:2px solid transparent}.ol-book .it.best{border-color:var(--uic3_16_1, #f0b429)}.ol-book .it em{position:absolute;top:-9px;right:8px;font:900 10.5px ' + SAN + ';font-style:normal;background:var(--uic3_16_1, #f0b429);padding:1px 6px;border-radius:5px}.ol-book .it small{font:700 11px ' + SAN + ';opacity:.7}.ol-book .it b{font:900 14.5px/1.3 ' + SAN + '}.ol-book .it span{display:flex;gap:5px;align-items:center;margin-top:auto}.ol-book .it span button{border-color:rgba(0,0,0,.25)}.ol-book .it span i{font:600 11px ' + SAN + ';font-style:normal;opacity:.6;flex:1}.ol-book .e{font:600 13px ' + SAN + ';opacity:.75;margin:4px 0}',
    '.ol-aip{margin-top:12px;border:1px solid var(--uin25, #8f8571);padding:10px 12px;background:rgba(255,255,255,.35)}.ol-aip small{font:900 11px ' + SAN + ';color:var(--uic10_11_2, #7c3aed);letter-spacing:.06em}.ol-aip b{display:block;font:800 17px/1.35 ' + HED + ';margin:3px 0}.ol-aip p{font:500 14.5px/1.75 ' + SER + ';margin:0!important;max-width:42em}.ol-aip p+p{margin-top:.8em!important}',
    '.ol-wlogo.en{font-size:44px;letter-spacing:0}.ol-wlogo.en em{font-size:.5em;display:block;letter-spacing:.12em}.ol-klogo.en{font-size:34px!important;letter-spacing:.01em}.ol-pitch header b.en{font:400 32px ' + TAB + ';letter-spacing:.02em}.ol-hmast h1.en{font-style:italic}.ol-tmast h1.en{letter-spacing:.02em}',
    '.ol-row{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px;margin-bottom:12px}',
    '.ol-card{container-type:inline-size;position:relative;border-radius:9px;padding:7px 9px 6px;background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);cursor:pointer;border:2px solid transparent;display:flex;flex-direction:column;gap:3px;min-height:92px;transition:transform .12s}.ol-card:hover{transform:translateY(-2px)}.ol-card.cur{border-color:var(--uic3_16_1, #f0b429);box-shadow:0 0 0 2px rgba(var(--uic3_16_1r, 240, 180, 41), .35)}.ol-card.off{opacity:.45}',
    '.ol-card .nm{font:900 12.5px ' + SAN + ';display:flex;gap:4px;align-items:center;white-space:nowrap;overflow:hidden}.ol-card .nm i{font-style:normal}.ol-card .nm .t{font:inherit;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ol-card .nm u{flex:none}.ol-card .nm u{text-decoration:none;margin-left:auto;font-size:10px;background:var(--uin9, #1c1a17);color:var(--uic3_16_1, #f0b429);padding:0 5px;border-radius:3px}',
    '.ol-card .hl{font:800 12.5px/1.3 ' + SAN + ';display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.ol-card .ft{margin-top:auto;display:flex;gap:4px;align-items:center;font:700 10.5px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-card .ft span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-card .ft button{border:1px solid var(--uin30, #b9ab8c);background:transparent;border-radius:4px;font:900 11px ' + SAN + ';width:20px;height:18px;padding:0;cursor:pointer;color:var(--uin9, #1c1a17)}',
    '.ol-c-board{background:var(--uin10, #20252b);color:var(--uin38, #e8f2e0);box-shadow:inset 0 0 0 1px #8fd16a55}.ol-c-board .nm b,.ol-c-board .nm i{color:var(--uic5_16_1, #8fd16a)}.ol-c-board .ft,.ol-c-board .ft button{color:var(--uic5_16_0, #a9c79a);border-color:var(--uic5_11_1, #5d7f4c)}.ol-n-board{background:var(--uin10, #20252b);color:var(--uin38, #e8f2e0)}.ol-n-board .mh{color:var(--uic5_16_1, #8fd16a);font-family:Anton,sans-serif;letter-spacing:.04em}' +
    '.ol-c-daily .nm{font-family:' + SER + '}.ol-c-whistle{background:var(--uic1_11_2, #c8241c);color:#fff}.ol-c-whistle .ft,.ol-c-whistle .ft button{color:var(--uin37, #ffe1dc);border-color:var(--uic1_16_1, #ff9a8f)}.ol-c-locker{background:var(--uin9, #2a1520);color:#fff}.ol-c-locker .nm{color:var(--uic0_15_2, #ff7fb1)}.ol-c-locker .ft,.ol-c-locker .ft button{color:var(--uin33, #d9b8c6);border-color:var(--uic0_8_0, #6b3a52)}.ol-c-offside{background:var(--uin8, #121417);color:#fff}.ol-c-offside .nm{color:var(--uic3_18_2, #ffd400)}.ol-c-offside .ft,.ol-c-offside .ft button{color:var(--uin28, #9aa0a6);border-color:var(--uin15, #3a3f47)}.ol-c-chron .nm{color:var(--uic1_11_2, #c8102e)}.ol-c-terrace{background:var(--uin38, #f2efe8)}',
    // newsprint sheet
    '.ol-sheet{container:olp/inline-size;position:relative;margin:6px auto 0;padding:24px 32px 26px;color:var(--uin10, #24211c);background-color:var(--uin37, #ebe2cd);background-image:linear-gradient(180deg,transparent 49.2%,rgba(var(--uin13r, 70, 50, 20), .10) 49.7%,rgba(255,255,255,.35) 50.1%,transparent 50.8%),linear-gradient(90deg,rgba(var(--uin16r, 90, 70, 40), .10),transparent 4%,transparent 96%,rgba(var(--uin16r, 90, 70, 40), .12)),radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.35),transparent 60%);box-shadow:0 2px 0 var(--uin34, #d9ccb0),0 3px 0 var(--uin32, #cbbd9e),0 4px 0 var(--uin34, #d9ccb0),0 22px 50px rgba(0,0,0,.5);clip-path:polygon(0 .3%,12% 0,31% .25%,55% 0,78% .2%,100% 0,99.85% 25%,100% 52%,99.8% 78%,100% 100%,70% 99.75%,44% 100%,20% 99.8%,0 100%,.15% 70%,0 40%);font-family:' + SAN + '}',
    '.ol-sheet::after{content:"";position:absolute;right:0;bottom:0;width:40px;height:40px;background:linear-gradient(135deg,transparent 50%,var(--uin33, #d3c5a6) 50%,var(--uin37, #f1e9d6) 70%,var(--uin32, #c9b994))}',
    '.ol-sheet h1,.ol-sheet h2,.ol-sheet h5{display:block;color:inherit;margin:0;padding:0;border:0;background:none;text-transform:none}.ol-sheet h1::before,.ol-sheet h2::before,.ol-sheet h5::before{display:none}.ol-sheet h2,.ol-sheet h1,.ol-sheet b,.ol-sheet p{text-shadow:0 0 .6px rgba(var(--uin9r, 30, 25, 15), .4)}.ol-sheet p{margin:0}.ol-sheet img{display:inline-block}',
    '.ol-folio{display:flex;justify-content:space-between;font:700 10.5px ' + SER + ';color:var(--uin18, #5a5144);letter-spacing:.08em;border-bottom:1px solid var(--uin25, #8f8571);padding-bottom:3px;margin-bottom:8px}',
    '.ol-foot{display:flex;flex-wrap:wrap;gap:4px 14px;justify-content:space-between;margin-top:14px;padding-top:6px;border-top:1px solid var(--uin30, #b9ab8c);font:600 11px ' + SAN + ';color:var(--uin22, #7a705f)}',
    '.ol-ini{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;color:#fff;font:900 13px ' + SER + ';flex:none}',
    '.ol-mir{display:grid;grid-template-columns:44px 1fr 74px 1fr 44px;align-items:center;gap:6px;margin:4px 0;font:800 12.5px ' + SAN + '}.ol-mir span{text-align:center;color:var(--uin18, #5a5144);font-size:11.5px}.ol-mir i{height:8px;display:block}.ol-mir i.l{justify-self:end;background:var(--uic9_9_1, #2b4f9e)}.ol-mir i.r{background:var(--uic1_10_1, #a8322a)}.ol-mir b:last-child{text-align:right}',
    '.ol-note{color:var(--uin20, #6b6151);font:600 13px ' + SAN + '}',
    // daily (broadsheet)
    '.ol-mast{display:grid;grid-template-columns:180px 1fr 180px;align-items:end;gap:16px;padding-bottom:6px;border-bottom:1px solid var(--uin11, #2a261f)}.ol-ear{border-top:3px solid var(--uin11, #2a261f);padding-top:5px;font-family:' + SER + '}.ol-ear small{display:block;font:900 10.5px ' + SAN + ';color:var(--uic1_8_1, #8a1c1c);letter-spacing:.1em}.ol-ear b{display:block;font-size:19px;font-weight:900}.ol-ear span{font-size:11.5px;color:var(--uin18, #5a5144)}.ol-ear.r{text-align:right}',
    '.ol-title{text-align:center}.ol-title h1{font:800 46px/1.05 ' + HED + ';letter-spacing:-.01em}.ol-dl{margin-top:5px;font:700 11.5px ' + SAN + ';color:var(--uin15, #4a4338);letter-spacing:.06em}.ol-dl i{font-style:normal;color:var(--uic1_8_1, #8a1c1c);margin:0 7px}',
    '.ol-secbar{display:flex;align-items:center;gap:12px;margin:6px 0 14px;border-bottom:3px double var(--uin11, #2a261f);padding-bottom:6px;font:800 12.5px ' + SAN + '}.ol-secbar b{background:var(--uin11, #2a261f);color:var(--uin37, #efe7d6);letter-spacing:.08em;padding:3px 10px;text-shadow:none}.ol-secbar span{color:var(--uin18, #5a5144)}.ol-secbar em{margin-left:auto;font-style:normal;font-weight:900}',
    '.ol-grid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:24px}.ol-lead{border-right:1px solid var(--uin30, #b9ab8c);padding-right:24px;min-width:0}',
    '.ol-daily h2{font:800 42px/1.12 ' + HED + ';letter-spacing:-.03em;margin:0 0 10px}.ol-stand{font:500 17px/1.5 ' + SER + ';color:var(--uin14, #3d372e);margin:0 0 10px!important}',
    '.ol-by{display:flex;gap:9px;align-items:center;padding:7px 0;border-top:1px solid var(--uin30, #b9ab8c);font:600 13px ' + SAN + ';color:var(--uin15, #4a4338)}.ol-by b{color:var(--uin10, #23201b)}',
    '.ol-hero{position:relative;margin:4px 0 0;height:230px;overflow:hidden;background:radial-gradient(ellipse at 30% 40%,var(--uic5_10_1, #3d7a45),var(--uic5_7_0, #1f4426) 75%);display:grid;grid-template-columns:1fr 210px}.ol-hero::after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.25) 1px,transparent 1.4px);background-size:4px 4px;pointer-events:none}',
    '.ol-kit{position:relative}.ol-kit img{position:absolute;left:12%;bottom:-10px;height:210px;transform:rotate(-6deg);filter:drop-shadow(8px 10px 10px rgba(0,0,0,.45))}.ol-kit img.b{left:46%;height:175px;transform:rotate(7deg)}',
    '.ol-heroscore{position:relative;z-index:1;align-self:center;margin-right:16px;background:var(--uin10, #23201b);color:var(--uin37, #efe7d6);padding:12px 14px}.ol-heroscore small{font:900 10.5px ' + SAN + ';letter-spacing:.12em;color:var(--uic3_16_1, #d6b46a)}.ol-heroscore b{display:block;font:900 48px/1 ' + SER + ';margin:4px 0;text-shadow:none}.ol-heroscore span{font:600 12px/1.5 ' + SAN + ';color:var(--uin33, #cfc4ae)}',
    '.ol-cap{font:500 12.5px ' + SER + ';color:var(--uin15, #4a4338);padding:6px 0 8px;border-bottom:1px solid var(--uin30, #b9ab8c)}.ol-cap b{color:var(--uic1_8_1, #8a1c1c);margin-right:4px}.ol-cap i{font:700 10.5px ' + SAN + ';font-style:normal;color:var(--uin22, #7a705f);margin-left:6px}',
    '.ol-body{columns:3 230px;column-gap:22px;column-rule:1px solid var(--uin32, #cdbf9f);margin-top:10px}.ol-body p{font:500 14.5px/1.66 ' + SER + ';text-align:left;word-break:normal;overflow-wrap:anywhere;margin:0 0 10px!important}.ol-body p.ol-dc::first-letter{float:left;font-size:52px;line-height:.8;padding:6px 8px 0 0;font-weight:900}',
    '.ol-body blockquote{break-inside:avoid;margin:2px 0 12px;padding:8px 0 10px;border:0;border-top:3px solid var(--uic1_8_1, #8a1c1c);border-bottom:1px solid var(--uin30, #b9ab8c);font:800 20px/1.35 ' + HED + ';background:none;color:var(--uin10, #23201b)}.ol-body blockquote cite{display:block;font:800 11.5px ' + SAN + ';color:var(--uic1_8_1, #8a1c1c);margin-top:4px;font-style:normal}',
    '.ol-side h5{font:900 13px ' + SAN + ';letter-spacing:.06em;border-top:3px solid var(--uin11, #2a261f);padding-top:6px;margin-bottom:6px}.ol-sc{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;margin-bottom:6px;font:800 13px ' + SAN + '}.ol-sc strong{font:900 36px ' + SER + '}',
    '.ol-kv{display:flex;justify-content:space-between;font:700 12.5px ' + SAN + ';padding:3px 0;border-bottom:1px dotted var(--uin30, #b9ab8c)}.ol-kv span{color:var(--uin18, #5a5144)}',
    '.ol-rh{margin-top:12px!important}.ol-rh small{font-weight:700;color:var(--uin22, #7a705f);margin-left:6px;letter-spacing:0}.ol-rate div{display:grid;grid-template-columns:max-content 104px 1fr;gap:6px;align-items:baseline;padding:4px 2px;border-bottom:1px solid var(--uin34, #d6c9aa);font:600 12px/1.35 ' + SAN + '}.ol-rate div.star{background:rgba(var(--uic1_8_1r, 138, 28, 28), .1)}.ol-rate em{font:900 17px ' + SER + ';font-style:normal;white-space:nowrap;min-width:30px;color:var(--uic1_8_1, #8a1c1c)}.ol-rate b{font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-rate b small{color:var(--uin22, #7a705f);font-size:10.5px}.ol-rate span{color:var(--uin15, #4a4338)}.ol-sm{margin-top:6px!important;font:800 12.5px ' + SAN + '}',
    /* xi-box-v2 */ '.ol-xi{margin-top:12px;padding-top:8px;border-top:2px solid currentColor}.ol-xi .shp6{display:flex;flex-direction:column;gap:6px}.ol-xi .mxg-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 8px}.ol-xi .mxg-h b{font-size:13px;font-weight:900}.ol-xi .mxg-h small{font-size:11.5px;opacity:.75;white-space:nowrap}.ol-xi .mx-pitch{height:330px!important;min-height:0;border-radius:4px}.ol-xi .mx-p{width:60px;transform:translate(-50%,-50%);gap:2px}.ol-xi .mx-p .mx-f{width:auto;height:auto;margin:0}.ol-xi .mx-p .mx-f .face,.ol-xi .mx-p .mx-f .initials,.ol-xi .mx-p .mx-f img{display:none}.ol-xi .mx-p .mx-r{position:static;transform:none;display:inline-block;font-size:11.5px;padding:2px 6px;white-space:nowrap}.ol-xi .mx-p .mx-r.t-o{background:var(--uin18, #475569)}.ol-xi .mx-p .mx-t{max-width:60px;padding:1px 3px}.ol-xi .mx-p .mx-t b{display:block;max-width:56px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px}.ol-xi .mx-p .mx-t small{display:none}.ol-xi .mx-p .mx-pos{display:none}.ol-xi .mx-p .mx-t{background:rgba(var(--uin6r, 10, 14, 12), .62);border-radius:3px}.ol-xi .mx-p .mx-t b{color:#fff}.ol-xi .mxg-h{display:block!important}.ol-xi .mxg-h b,.ol-xi .mxg-h small{display:block!important;white-space:normal!important}.ol-xi .mx-p[data-on]::after{content:\'↺ \' attr(data-on);font-size:10.5px;font-weight:700;color:#fff;line-height:1;text-shadow:0 1px 2px rgba(0,0,0,.7);white-space:nowrap}',
    /* rate-one-v1: rating numbers never break onto two lines (PC serif is wider than the mock's) */ '.ol-rate em,.ol-cb11 span b,.ol-irt td:first-child b,.ol-hz p b,.ol-wstar b{white-space:nowrap}.ol-cb11 span b{flex:none}',
    // whistle (red-top back page)
    '.ol-whistle{color:var(--uin9, #1c1a17)}.ol-whistle header{display:flex;align-items:stretch;gap:8px;border-bottom:6px solid var(--uin9, #1c1a17);padding-bottom:0}.ol-wlogo{background:var(--uic1_11_2, #d0201a);color:#fff;font:400 56px/1 ' + TAB + ';letter-spacing:-.04em;padding:6px 16px 4px;text-shadow:3px 3px 0 var(--uic1_7_1, #6e0a05);font-style:italic}.ol-wlogo em{font:900 14px ' + SAN + ';font-style:normal;background:#fff;color:var(--uic1_11_2, #d0201a);padding:1px 5px;margin-right:8px;vertical-align:18px;text-shadow:none;letter-spacing:0}',
    '.ol-wsec{background:var(--uin9, #1c1a17);color:var(--uic3_17_2, #f0d23a);font:400 30px ' + TAB + ';padding:0 16px;display:grid;place-items:center;margin-left:-8px}.ol-wpuff{align-self:center;padding:6px 12px;max-width:230px;transform:rotate(-1.5deg)}.ol-wpuff small{display:block;font:900 10.5px ' + SAN + ';letter-spacing:.16em}.ol-wpuff b{font:400 17px/1.15 ' + TAB + ';text-shadow:none}.ol-wpuff.y{background:var(--uic3_17_2, #f0d23a);margin-left:auto}.ol-wpuff.k{background:var(--uin9, #1c1a17);color:#fff}.ol-wpuff.k small{color:var(--uic3_17_2, #f0d23a)}',
    '.ol-wprice{margin-left:4px;align-self:center;text-align:center;background:var(--uic3_17_2, #f0d23a);border:3px solid var(--uin7, #111);border-radius:50%;width:66px;height:66px;display:flex;flex-direction:column;justify-content:center;transform:rotate(-10deg);box-shadow:2px 2px 0 var(--uin7, #111);flex:none}.ol-wprice b{font:400 16px/1 ' + TAB + '}.ol-wprice small{font:800 9.5px ' + SAN + '}',
    '.ol-wband{display:flex;align-items:center;gap:10px;background:var(--uic9_5_0, #12203f);color:#fff;margin-top:8px;padding:6px 12px;font:400 26px/1 ' + TAB + ';text-shadow:none}.ol-wband .tm{display:flex;align-items:center;gap:8px;flex:1}.ol-wband .tm.r{justify-content:flex-end}.ol-wband .logo{width:30px;height:30px}.ol-wband b{background:var(--uic3_17_2, #f0d23a);color:var(--uic9_5_0, #12203f);font:400 30px/1 ' + TAB + ';padding:2px 10px;min-width:40px;text-align:center}.ol-wband .wcmp{font:800 11px ' + SAN + ';color:var(--uic9_15_0, #9fb2d9);letter-spacing:.06em;max-width:120px}.ol-wband .wcmp.r{text-align:right}',
    '.ol-wmain{display:grid;grid-template-columns:170px minmax(0,1fr);gap:0;margin-top:8px;border-bottom:5px solid var(--uin9, #1c1a17)}.ol-wside{background:var(--uin9, #1c1a17);color:#fff;padding:8px 10px;display:flex;flex-direction:column;gap:8px}.ol-wside div{border-bottom:1px solid var(--uin15, #444);padding-bottom:7px}.ol-wside small{display:block;font:900 10.5px ' + SAN + ';color:var(--uic3_17_2, #f0d23a);letter-spacing:.1em}.ol-wside b{display:block;font:400 21px/1.1 ' + TAB + ';text-shadow:none}.ol-wside span{font:700 11.5px ' + SAN + ';color:var(--uin33, #c9c2b4)}',
    '.ol-wpic{position:relative;min-height:420px;overflow:hidden;background:radial-gradient(ellipse at 70% 40%,var(--uic5_12_1, #4b8a52),var(--uic5_7_0, #1d3f22) 75%)}.ol-wpic::after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.28) 1px,transparent 1.4px);background-size:4px 4px;pointer-events:none}.ol-wpic>img{position:absolute;right:4%;top:6%;height:88%;transform:rotate(7deg);filter:drop-shadow(12px 14px 0 rgba(0,0,0,.28))}',
    '.ol-wtx{position:absolute;z-index:1;left:0;right:0;bottom:0;padding:0 16px 12px;background:linear-gradient(transparent,rgba(0,0,0,.55) 40%)}.ol-wex{display:inline-block;background:var(--uic1_11_2, #d0201a);color:#fff;font:400 16px ' + TAB + ';padding:3px 12px;transform:skew(-8deg);text-shadow:none}',
    '.ol-whistle h2{max-width:78%;font:400 108px/.9 ' + TAB + ';letter-spacing:-.03em;margin:6px 0 8px;color:#fff!important;text-shadow:4px 4px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000!important;word-break:keep-all}.ol-whistle h2 span{color:var(--uic3_17_2, #f0d23a)}',
    '.ol-wdek{display:inline-block;background:var(--uic3_17_2, #f0d23a);color:var(--uin9, #1c1a17);font:400 21px ' + TAB + ';padding:3px 12px;text-shadow:none!important}',
    '.ol-bur{position:absolute;z-index:1;left:auto;right:30%;top:22px;background:var(--uic3_17_2, #f0d23a);font:400 22px/1 ' + TAB + ';padding:16px 14px;transform:rotate(-12deg);clip-path:polygon(50% 0,61% 14%,79% 6%,80% 25%,100% 28%,88% 45%,100% 62%,80% 68%,82% 90%,62% 82%,50% 100%,38% 82%,18% 90%,20% 68%,0 62%,12% 45%,0 28%,20% 25%,21% 6%,39% 14%);text-align:center;text-shadow:none}',
    '.ol-wrow{display:grid;grid-template-columns:minmax(0,1.3fr) 200px minmax(0,1fr);gap:20px;margin-top:12px;align-items:start}.ol-wstory p{font:600 15px/1.6 ' + SAN + '}.ol-wby{font:900 11.5px ' + SAN + '!important;color:var(--uic1_11_2, #d0201a);letter-spacing:.06em;margin-bottom:4px!important}',
    '.ol-wstar{background:var(--uic3_17_2, #f0d23a);border:3px solid var(--uin7, #111);text-align:center;padding:8px}.ol-wstar small{font:900 12px ' + SAN + '}.ol-wstar img{height:100px;display:block;margin:4px auto}.ol-wstar b{display:block;font:400 24px ' + TAB + '}.ol-wstar span{font:800 12px ' + SAN + '}',
    '.ol-wrate h5{background:var(--uin7, #111);color:var(--uic3_17_2, #f0d23a);font:400 17px ' + TAB + ';padding:6px 10px;margin-bottom:4px}.ol-wrate div{display:flex;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--uin32, #cdbf9f);font:800 14px ' + SAN + '}.ol-wrate em{font-style:normal;background:var(--uic1_11_2, #d0201a);color:#fff;width:28px;height:24px;display:grid;place-items:center;font:400 16px ' + TAB + '}',
    '.ol-wfoot{display:flex;align-items:center;gap:0;margin-top:12px;background:var(--uin9, #1c1a17);color:#fff;font:800 13px ' + SAN + '}.ol-wfoot span{padding:8px 12px;border-right:1px solid var(--uin15, #444);flex:1}.ol-bc{width:110px;height:34px;margin:0 8px;background:#fff repeating-linear-gradient(90deg,var(--uin7, #111) 0 2px,transparent 2px 4px,var(--uin7, #111) 4px 5px,transparent 5px 8px,var(--uin7, #111) 8px 11px,transparent 11px 12px);border:4px solid #fff}',
    // locker
    '.ol-locker{color:var(--uin9, #1c1a17)}.ol-kmast{display:flex;align-items:stretch;border-bottom:6px solid var(--uin9, #1c1a17)}.ol-klogo{background:var(--uic0_10_2, #b0124f);color:#fff;font:400 54px/1 ' + TAB + ';letter-spacing:-.03em;padding:6px 18px 8px;text-shadow:3px 3px 0 var(--uic0_6_1, #5c0628)}.ol-klogo small{display:block;font:900 12px ' + SAN + ';letter-spacing:.42em;color:var(--uin36, #ffd1e3);text-shadow:none;margin-bottom:2px}',
    '.ol-kmtx{align-self:center;padding:0 16px}.ol-kmtx b{display:block;font:900 18px ' + SAN + '}.ol-kmtx span{font:700 12px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-ktease{margin-left:auto;max-width:280px;align-self:center;background:var(--uin9, #1c1a17);color:#fff;padding:8px 12px;font:800 13px/1.35 ' + SAN + '}',
    '.ol-kmain{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:24px;margin-top:14px}.ol-ktags{display:flex;gap:6px}.ol-ktags span{font:900 12.5px ' + SAN + ';padding:3px 10px;color:#fff;background:var(--uin9, #1c1a17)}.ol-ktags .made{background:var(--uic0_10_2, #b0124f)}',
    '.ol-locker h2{font:400 66px/1 ' + TAB + ';letter-spacing:-.03em;margin:10px 0 10px;word-break:keep-all}.ol-locker h2 span{color:var(--uic0_10_2, #b0124f)}.ol-kdek{display:inline-block;background:var(--uic3_17_2, #ffcf33);font:900 17px ' + SAN + ';padding:3px 10px;margin:0 0 10px!important}',
    '.ol-kby{display:flex;gap:9px;align-items:center;font:600 13px ' + SAN + ';color:var(--uin15, #4a4338);padding:6px 0;border-top:2px solid var(--uin9, #1c1a17)}.ol-kby b{color:var(--uic0_10_2, #b0124f)}.ol-kbody p{font:600 15px/1.62 ' + SAN + '}',
    '.ol-why{margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;border:2px dashed var(--uic0_10_2, #b0124f);padding:7px 10px;font:800 12.5px ' + SAN + '}.ol-why b{color:var(--uic0_10_2, #b0124f);margin-right:4px}.ol-why span{padding:2px 8px;border-radius:3px}.ol-why .ok{background:var(--uin37, #dfe8d4);color:var(--uic5_9_1, #2f5d34)}.ol-why .no{background:var(--uin36, #f6d5e2);color:var(--uic0_8_1, #8b0f40)}',
    '.ol-kpic{position:relative;margin:0;height:260px;background:radial-gradient(ellipse at 50% 35%,var(--uin35, #f4c4d6),var(--uic0_12_1, #c95d86) 80%);overflow:hidden}.ol-kpic::after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.22) 1px,transparent 1.4px);background-size:4px 4px;pointer-events:none}.ol-kpic img{position:absolute;left:50%;bottom:26px;height:215px;transform:translateX(-50%) rotate(-5deg);filter:drop-shadow(8px 10px 10px rgba(0,0,0,.4))}',
    '.ol-kstamp{position:absolute;z-index:1;right:14px;top:14px;width:76px;height:76px;border-radius:50%;background:var(--uic3_17_2, #ffcf33);border:3px solid var(--uin9, #1c1a17);display:grid;place-items:center;text-align:center;font:900 15px/1.05 ' + SAN + ';transform:rotate(12deg)}.ol-kpic figcaption{position:absolute;z-index:1;left:0;right:0;bottom:0;background:var(--uin9, #1c1a17);color:#fff;font:700 12.5px ' + SAN + ';padding:5px 10px}',
    '.ol-mood{margin-top:12px;border-top:4px solid var(--uin9, #1c1a17);padding-top:8px}.ol-mood h5{font:900 14px ' + SAN + ';margin-bottom:4px}.ol-mood div{display:grid;grid-template-columns:74px 1fr 64px;gap:8px;align-items:center;margin:5px 0;font:800 12.5px ' + SAN + '}.ol-mood span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-mood i{height:10px;background:linear-gradient(90deg,var(--uic0_10_2, #b0124f) var(--v),var(--uin34, #d8ccb2) var(--v))}.ol-mood i.lo{background:linear-gradient(90deg,var(--uin20, #6b6151) var(--v),var(--uin34, #d8ccb2) var(--v))}.ol-mood b{text-align:right}.ol-mood small{font:600 11px ' + SAN + ';color:var(--uin22, #7a705f)}',
    '.ol-kstrip{margin-top:14px;border-top:6px solid var(--uin9, #1c1a17);padding-top:10px}.ol-kstrip h5{font:900 17px ' + SAN + ';margin-bottom:8px}.ol-kstrip h5 small{font-size:12px;color:var(--uin22, #7a705f);margin-left:8px;font-weight:700}.ol-kgs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.ol-kgs>div{display:flex;gap:10px;padding:0 12px;border-left:1px solid var(--uin30, #b9ab8c)}.ol-kgs>div:first-child{border-left:0;padding-left:0}',
    '.ol-kgs em{font:900 30px/1 ' + SAN + ';color:var(--uic0_10_2, #b0124f);font-style:normal}.ol-kgs b{display:block;font:900 14.5px/1.35 ' + SAN + ';margin-bottom:5px}.ol-kgs span{font:700 11.5px ' + SAN + ';color:var(--uin15, #4a4338)}.ol-kgs i{font-style:normal;background:var(--uin37, #dfe8d4);color:var(--uic5_9_1, #2f5d34);padding:1px 5px;margin-right:5px;font-weight:900}',
    // offside (a screen, not paper)
    '.ol-s-offside{background:var(--uin8, #121417)!important;background-image:none!important;color:var(--uin37, #e8eaed);clip-path:none}.ol-s-offside::after{display:none}.ol-s-offside .ol-folio{color:var(--uin24, #7b8088);border-color:var(--uin12, #2a2e35)}.ol-s-offside *{text-shadow:none!important}.ol-s-offside .ol-foot{color:var(--uin24, #7b8088);border-color:var(--uin12, #2a2e35)}',
    '.ol-offside header{display:flex;align-items:center;gap:14px;padding-bottom:12px;border-bottom:1px solid var(--uin12, #2a2e35)}.ol-ologo{display:flex;align-items:center;gap:6px;font:900 26px ' + SAN + ';letter-spacing:-.04em}.ol-ologo i{font-style:normal;background:var(--uic3_18_2, #ffd400);color:var(--uin8, #121417);width:36px;height:26px;border-radius:7px;display:grid;place-items:center;font-size:14px}.ol-ologo b{color:var(--uic3_18_2, #ffd400)}',
    '.ol-och b{display:block;font:900 16px ' + SAN + '}.ol-och span{font:600 12px ' + SAN + ';color:var(--uin28, #9aa0a6)}.ol-osub{margin-left:auto;background:var(--uin12, #2a2e35);font:800 12.5px ' + SAN + ';padding:7px 14px;border-radius:18px}',
    '.ol-omain{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:22px;margin-top:14px}.ol-thumb{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:linear-gradient(120deg,var(--uic3_18_2, #ffd400) 0 44%,var(--uic1_11_2, #d7261e) 44%)}.ol-thumb img{position:absolute;right:3%;bottom:-8%;height:96%;transform:rotate(8deg);filter:drop-shadow(10px 10px 0 rgba(0,0,0,.35))}',
    '.ol-thumb .tt{position:absolute;z-index:1;left:4%;top:9%;font:400 60px/1 ' + TAB + ';letter-spacing:-.03em;color:var(--uin8, #121417)}.ol-thumb .tt span{color:#fff;text-shadow:3px 3px 0 var(--uin8, #121417)!important}.ol-thumb .cap{position:absolute;z-index:1;left:5%;bottom:12%;background:var(--uin8, #121417);color:var(--uic3_18_2, #ffd400);font:900 26px/1.05 ' + SAN + ';padding:6px 12px;transform:rotate(-4deg)}.ol-thumb .dur{position:absolute;right:10px;bottom:12px;background:rgba(0,0,0,.8);color:#fff;font:800 12px ' + SAN + ';padding:2px 6px;border-radius:4px}.ol-thumb .prog{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.3)}.ol-thumb .prog i{display:block;width:38%;height:100%;background:var(--uic1_11_2, #d7261e)}',
    '.ol-offside h2{font:800 20px/1.35 ' + SAN + ';color:#fff;margin:12px 0 8px}.ol-ometa{display:flex;gap:8px;align-items:center;font:600 12.5px ' + SAN + ';color:var(--uin28, #9aa0a6)}.ol-ometa>span:first-child{margin-right:auto}.ol-ometa .b{background:var(--uin12, #2a2e35);color:var(--uin37, #e8eaed);padding:5px 11px;border-radius:15px;font-weight:800}',
    '.ol-fact{background:var(--uin38, #f3efe4);color:var(--uin9, #1c1a17);border-radius:12px;padding:12px 14px;border-top:6px solid var(--uic5_12_2, #2f9e44)}.ol-fact h5 span{display:block;font:900 19px ' + SAN + '}.ol-fact h5 small{font:700 12px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-fact .f{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--uin34, #d8ccb2)}.ol-fact .f em{font:900 12.5px ' + SAN + ';font-style:normal;color:#fff;padding:3px 0;border-radius:4px;flex:none;width:44px;text-align:center;white-space:nowrap}',
    '.ol-fact .f>div{min-width:0;overflow-wrap:anywhere}.ol-fact .fc-ok em{background:var(--uic5_12_2, #2f9e44)}.ol-fact .fc-hm em{background:var(--uic3_15_1, #e8a400)}.ol-fact .fc-no em{background:var(--uic1_11_2, #d7261e)}.ol-fact .f b{display:block;font:900 14.5px ' + SAN + '}.ol-fact .f span{font:600 12.5px ' + SAN + ';color:var(--uin18, #5a5144)}.ol-meter{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;border-top:2px solid var(--uin9, #1c1a17);padding-top:9px;font:800 12.5px ' + SAN + '}.ol-meter div{height:10px;background:var(--uin34, #d8ccb2);border-radius:5px;overflow:hidden}.ol-meter i{display:block;height:100%;background:var(--uic3_15_1, #e8a400)}.ol-meter b{font-size:17px}',
    '.ol-ocm{margin-top:16px;border-top:1px solid var(--uin12, #2a2e35);padding-top:12px}.ol-ocm h5{font:900 15px ' + SAN + ';color:#fff;margin-bottom:8px}.ol-ocm h5 small{color:var(--uin28, #9aa0a6);font-size:12px;margin-left:6px}.ol-ocm .g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ol-ocm .c{display:flex;gap:9px;background:var(--uin10, #1d2025);border-radius:10px;padding:9px 11px}.ol-ocm b{font:800 12px ' + SAN + ';color:var(--uin33, #c4c7cc)}.ol-ocm u{text-decoration:none;background:var(--uin15, #3a3f47);color:#fff;font-size:10.5px;padding:1px 5px;border-radius:3px}.ol-ocm p{margin:3px 0!important;font:600 13.5px/1.45 ' + SAN + ';color:#fff}.ol-ocm small{font:600 11.5px ' + SAN + ';color:var(--uin28, #9aa0a6)}',
    // pitch (data)
    '.ol-pitch header{display:flex;align-items:baseline;gap:14px;border-bottom:1px solid var(--uin11, #2a261f);padding-bottom:10px}.ol-pitch header b{font:900 32px ' + SAN + ';letter-spacing:-.05em}.ol-pitch header>span{font:700 12px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-pitch nav{margin-left:auto;display:flex;gap:16px;font:800 13px ' + SAN + ';color:var(--uin18, #5a5144)}.ol-pitch nav .on{color:var(--uin9, #1c1a17);box-shadow:inset 0 -2px var(--uic1_13_2, #e2561c)}',
    '.ol-pg{display:grid;grid-template-columns:minmax(0,1fr) 350px;gap:26px;margin-top:14px}.ol-pitch .k{font:900 12px ' + SAN + ';color:var(--uic1_13_2, #e2561c);letter-spacing:.04em}.ol-pitch h2{font:900 40px/1.14 ' + SAN + ';letter-spacing:-.05em;margin:6px 0 10px}.ol-pitch .st{font:500 17px/1.55 ' + SER + ';color:var(--uin14, #3d372e);margin-bottom:10px!important}',
    '.ol-pby{display:flex;align-items:center;gap:8px;font:600 13px ' + SAN + ';padding-bottom:10px;border-bottom:1px solid var(--uin32, #cdbf9f)}.ol-pby span{color:var(--uin20, #6b6151)}.ol-xgbar{display:flex;gap:4px;margin:14px 0 4px;height:58px}.ol-xgbar div{display:flex;flex-direction:column;justify-content:center;padding:0 12px;color:#fff;min-width:90px}.ol-xgbar .a{background:var(--uic1_13_2, #e2561c)}.ol-xgbar .o{background:var(--uic9_9_1, #2b4f9e)}.ol-xgbar b{font:900 24px ' + SAN + ';text-shadow:none}.ol-xgbar span{font:700 11.5px ' + SAN + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-pitch .cap{font:600 11px ' + SAN + ';color:var(--uin22, #7a705f);margin-bottom:10px!important}',
    '.ol-pitch .tx{font:500 15px/1.72 ' + SER + ';color:var(--uin10, #23201b)}.ol-pitch .ol-pbx{border-top:3px solid var(--uin9, #1c1a17);padding-top:8px}.ol-pitch .ol-pbx h5{font:900 13px ' + SAN + ';margin-bottom:4px}.ol-pitch .ol-mir i.l{background:var(--uic1_13_2, #e2561c)}.ol-pitch .ol-mir i.r{background:var(--uic9_9_1, #2b4f9e)}',
    '.ol-pitch .nums{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.ol-pitch .nums div{border:1px solid var(--uin30, #b9ab8c);padding:8px 10px}.ol-pitch .nums small{display:block;font:800 11px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-pitch .nums b{font:900 21px ' + SAN + ';letter-spacing:-.03em}.ol-pitch .nums em{display:block;font:800 11.5px ' + SAN + ';font-style:normal;color:var(--uic1_13_2, #e2561c)}',
    '.ol-pxg{margin-top:14px;border-top:3px solid var(--uin9, #1c1a17);padding-top:8px;column-count:2;column-gap:28px}.ol-pxg h5{font:900 13px ' + SAN + ';margin-bottom:6px;column-span:all}.ol-pxg div{break-inside:avoid}.ol-pxg h5 small{font-weight:700;color:var(--uin22, #7a705f);margin-left:6px;font-size:11px}.ol-pxg div{display:grid;grid-template-columns:96px 1fr 38px 30px;gap:8px;align-items:center;padding:4px 0;border-bottom:1px solid var(--uin32, #cdbf9f);font:800 13px ' + SAN + '}.ol-pxg i{position:relative;height:12px;display:flex;align-items:center;gap:3px}.ol-pxg u{position:absolute;left:0;top:0;bottom:0;background:var(--uic1_13_2, #e2561c);opacity:.85}.ol-pxg s{position:relative;width:10px;height:10px;border-radius:50%;background:var(--uin9, #1c1a17);border:2px solid var(--uin38, #f4ecd8);text-decoration:none}.ol-pxg b{text-align:right}.ol-pxg em{font-style:normal;color:var(--uin20, #6b6151);font-size:12px}' +
    '.ol-pitch .top3{margin-top:12px;border-top:3px solid var(--uin9, #1c1a17);padding-top:8px}.ol-pitch .top3 h5{font:900 13px ' + SAN + ';margin-bottom:4px}.ol-pitch .top3 div{display:flex;align-items:center;gap:10px;padding:5px 0;border-bottom:1px solid var(--uin32, #cdbf9f)}.ol-pitch .top3 img{width:30px}.ol-pitch .top3 span{flex:1;font:900 14px ' + SAN + '}.ol-pitch .top3 small{display:block;font:600 11.5px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-pitch .top3 em{font-style:normal;background:var(--uin9, #1c1a17);color:#fff;font:900 14px ' + SAN + ';padding:2px 8px}',
    // chronicle (club programme)
    '.ol-hmast{display:flex;align-items:center;gap:14px;background:' + 'var(--olc,#c8102e)' + ';color:#fff;padding:10px 16px;border-bottom:5px solid var(--uin9, #1c1a17)}.ol-hmast .logo,.ol-hmast img{width:54px;height:54px;background:#fff;border-radius:50%;padding:5px;object-fit:contain}.ol-hmast small{font:800 11px ' + SAN + ';letter-spacing:.04em;opacity:.85}.ol-hmast h1{font:800 42px/1.05 ' + HED + ';letter-spacing:-.02em;color:#fff!important;text-shadow:none!important}.ol-hmast .iss{margin-left:auto;text-align:right;border-left:2px solid rgba(255,255,255,.5);padding-left:14px}.ol-hmast .iss b{display:block;font:900 19px ' + SAN + ';text-shadow:none}.ol-hmast .iss span{font:700 12.5px ' + SAN + ';opacity:.85}',
    '.ol-hband{display:flex;flex-wrap:wrap;background:var(--uin9, #1c1a17);color:#fff;font:800 13px ' + SAN + '}.ol-hband span{padding:6px 14px;border-right:1px solid var(--uin15, #444)}.ol-hband span:first-child{background:#fff;color:var(--olc,var(--uic1_11_2, #c8102e));font-weight:900}',
    '.ol-hmain{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:24px;margin-top:14px}.ol-chron .kick{font:900 12.5px ' + SAN + ';color:var(--olc,var(--uic1_11_2, #c8102e));letter-spacing:.14em;border-bottom:3px solid var(--olc,var(--uic1_11_2, #c8102e));padding-bottom:2px}.ol-chron h2{font:800 48px/1.1 ' + HED + ';letter-spacing:-.04em;margin:10px 0 10px}.ol-chron h2 span{color:var(--olc,var(--uic1_11_2, #c8102e))}',
    '.ol-hby{display:flex;gap:9px;align-items:center;font:600 13px ' + SAN + ';color:var(--uin15, #4a4338);padding:7px 0;border-top:1px solid var(--uin30, #b9ab8c);border-bottom:1px solid var(--uin30, #b9ab8c)}.ol-hbody{column-count:2;column-gap:22px;column-rule:1px solid var(--uin32, #cdbf9f);margin-top:10px}.ol-hbody p{font:500 15px/1.66 ' + SER + ';margin:0 0 9px!important;text-align:left;word-break:normal;overflow-wrap:anywhere}',
    '.ol-htab{margin-top:12px;border-top:3px double var(--uin9, #1c1a17);padding-top:8px}.ol-htab h5,.ol-hvote h5,.ol-hwhy h5{font:900 14.5px ' + SAN + ';margin-bottom:4px}.ol-htab h5 small{font-weight:700;color:var(--uin22, #7a705f);margin-left:6px;font-size:12px}.ol-htab table{width:100%;border-collapse:collapse;font:700 13.5px ' + SAN + '}.ol-htab td{padding:4px 10px;border:0;border-bottom:1px solid var(--uin32, #cdbf9f);background:none;color:inherit}.ol-htab td:first-child{width:28px;font-weight:900}.ol-htab td:last-child{text-align:right;font-weight:900;width:56px}.ol-htab tr.us td{background:var(--olc,var(--uic1_11_2, #c8102e));color:#fff}',
    '.ol-hhero{display:flex;align-items:center;gap:14px;background:var(--olc,var(--uic1_11_2, #c8102e));color:#fff;padding:10px 14px}.ol-hhero img{height:110px;filter:drop-shadow(4px 6px 6px rgba(0,0,0,.35))}.ol-hhero small{display:block;font:900 11px ' + SAN + ';letter-spacing:.14em;opacity:.85}.ol-hhero b{display:block;font:900 28px ' + SER + ';text-shadow:none}.ol-hhero em{font:800 13.5px ' + SAN + ';font-style:normal;color:var(--uic3_19_1, #ffe7a3)}',
    '.ol-hgr{margin-top:12px;background:var(--uin9, #1c1a17);color:#fff;padding:10px 14px;font:600 13.5px/1.5 ' + SAN + '}.ol-hgr b{display:block;color:var(--uic3_17_2, #ffcf33);font:900 12.5px ' + SAN + ';letter-spacing:.1em;margin-bottom:2px;text-shadow:none}',
    '.ol-hvote{margin-top:12px;border-top:4px solid var(--olc,var(--uic1_11_2, #c8102e));padding-top:8px}.ol-hvote div{display:grid;grid-template-columns:70px 1fr 40px;gap:8px;align-items:center;margin:5px 0;font:800 12.5px ' + SAN + '}.ol-hvote i{height:12px;background:var(--olc,var(--uic1_11_2, #c8102e));display:block}.ol-hvote b{text-align:right}.ol-hvote small{font:600 11px ' + SAN + ';color:var(--uin22, #7a705f)}',
    '.ol-hwhy{margin-top:12px;border-top:3px double var(--uin9, #1c1a17);padding-top:8px}.ol-hwhy p{display:flex;gap:10px;align-items:center;padding:5px 0;border-bottom:1px solid var(--uin32, #cdbf9f);font:700 13.5px ' + SAN + '}.ol-hwhy em{font-style:normal;width:22px;height:22px;display:grid;place-items:center;background:var(--olc,var(--uic1_11_2, #c8102e));color:#fff;font:900 12px ' + SAN + ';border-radius:50%;flex:none}',
    // terrace (zine)
    '.ol-s-terrace{background-color:var(--uin38, #f2efe8)!important}.ol-terrace{color:var(--uin9, #1a1a1a)}.ol-tmast{display:flex;align-items:center;gap:16px;border:3px solid var(--uin9, #1a1a1a);padding:10px 16px;transform:rotate(-.4deg);background:#fff;box-shadow:4px 4px 0 var(--uin9, #1a1a1a)}.ol-tmast h1{font:400 54px/1 ' + TAB + ';letter-spacing:-.03em;color:#fff!important;background:var(--uin9, #1a1a1a);padding:2px 14px 6px;transform:rotate(-2deg);text-shadow:none!important}.ol-tmast b{display:block;font:900 17px ' + SAN + '}.ol-tmast span{font:700 12px "Courier New",monospace;color:var(--uin15, #444)}.ol-tmast .logo,.ol-tmast img{margin-left:auto;width:52px;height:52px;filter:grayscale(1) contrast(1.4)}',
    '.ol-tmain{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:22px;margin-top:16px}.ol-terrace h2{font:900 34px/1.18 ' + SAN + ';letter-spacing:-.04em;margin:0 0 8px}.ol-terrace .dek{display:inline-block;font:800 13.5px "Courier New",monospace;background:var(--uin9, #1a1a1a);color:#fff;padding:3px 8px;margin:0 0 10px!important;text-shadow:none}',
    '.ol-tbody p{font:600 15px/1.7 ' + SAN + ';margin:0 0 9px!important;letter-spacing:-.02em}.ol-tkids{margin-top:10px;background:#fff;border:2px solid var(--uin9, #1a1a1a);padding:10px 12px;transform:rotate(.5deg);position:relative}.ol-tkids::before{content:"";position:absolute;top:-10px;left:40%;width:90px;height:20px;background:rgba(var(--uic3_18_1r, 230, 215, 150), .75);transform:rotate(-3deg)}',
    '.ol-tkids h5{font:900 15px ' + SAN + ';margin-bottom:4px}.ol-tkids h5 small{font:700 12px "Courier New",monospace;color:var(--uin18, #555);margin-left:6px}.ol-tkids>div{display:flex;align-items:center;gap:10px;padding:5px 0;border-top:1px dashed var(--uin25, #888)}.ol-tkids img{height:40px}.ol-tkids span b{display:block;font:900 14px ' + SAN + '}.ol-tkids span{font:600 12.5px ' + SAN + ';color:var(--uin13, #333)}.ol-tkids em{margin-left:auto;font-style:normal;font:900 12px ' + SAN + ';border:2px solid var(--uin9, #1a1a1a);padding:2px 8px;color:var(--uin9, #1a1a1a);white-space:nowrap}.ol-tkids .u{width:40px;height:40px;display:grid;place-items:center;background:var(--uin9, #1a1a1a);color:#fff;font:900 12px ' + SAN + ';flex:none}',
    '.ol-tnote{background:var(--uic3_19_1, #fff8b8);padding:12px 14px;transform:rotate(-1deg);box-shadow:3px 4px 0 rgba(0,0,0,.18)}.ol-tnote h5{font:900 15px ' + SAN + ';margin-bottom:4px}.ol-tnote p{font:700 14px/1.5 ' + SAN + ';margin:0 0 8px!important}.ol-tnote small{display:block;font:600 11.5px ' + SAN + ';color:var(--uin20, #666)}',
    '.ol-tticket{margin-top:14px;border:2px dashed var(--uin9, #1a1a1a);padding:10px 14px;background:#fff}.ol-tticket small{font:900 11.5px ' + SAN + ';letter-spacing:.14em;color:var(--uic1_11_2, #c8102e)}.ol-tticket b{display:block;font:900 20px ' + SAN + '}.ol-tticket span{font:700 12.5px ' + SAN + '}',
    '.ol-trec{margin-top:14px;border-top:3px solid var(--uin9, #1a1a1a);padding-top:8px}.ol-trec h5{font:900 15px ' + SAN + ';margin-bottom:2px}.ol-trec p{padding:5px 0;border-bottom:1px dashed var(--uin25, #888);font:700 13.5px ' + SAN + '}.ol-trec p::before{content:"✎ "}',
    // rack (pull-out: transform/opacity only)
    '.ol-rackwrap{position:relative;border-radius:14px;overflow:hidden;background:radial-gradient(ellipse at 50% 0%,var(--uin13, #3b2f22) 0%,var(--uin8, #1a140e) 70%);padding:26px 26px 30px;color:var(--uin38, #f3ece0)}.ol-rackwrap .awn{position:absolute;left:0;right:0;top:0;height:24px;background:repeating-linear-gradient(90deg,var(--uic1_10_2, #b91c1c) 0 46px,var(--uin38, #f3ece0) 46px 92px);box-shadow:0 6px 12px rgba(0,0,0,.4)}',
    '.ol-rackwrap .sign{text-align:center;margin:14px 0 18px}.ol-rackwrap .sign b{font:900 26px ' + SER + ';letter-spacing:.2em;color:var(--uic3_18_0, #f3d9a4);text-shadow:0 2px 0 #000}.ol-rackwrap .sign small{display:block;font:700 12px ' + SAN + ';color:var(--uin32, #cdbb9a);margin-top:2px}',
    '.ol-k2{position:relative;border-radius:14px;overflow:hidden;padding:34px 22px 0;color:#f3ece0;background:radial-gradient(ellipse 30% 40% at 8% 0,rgba(255,244,190,.22),transparent 70%),radial-gradient(ellipse 30% 40% at 92% 0,rgba(255,244,190,.22),transparent 70%),linear-gradient(#0f1a33 0,#16223f 34%,#1c1612 34.2%,#15100c 100%)}.ol-k2.rL{background:radial-gradient(ellipse 30% 40% at 8% 0,rgba(200,210,230,.14),transparent 70%),radial-gradient(ellipse 30% 40% at 92% 0,rgba(200,210,230,.14),transparent 70%),linear-gradient(#11151c 0,#1a1f29 34%,#191512 34.2%,#12100d 100%)}',
    '.ol-k2 .awn{position:absolute;left:0;right:0;top:0;height:26px;background:repeating-linear-gradient(90deg,#b91c1c 0 46px,#f3ece0 46px 92px);box-shadow:0 6px 12px rgba(0,0,0,.45)}.k2-sign{width:max-content;max-width:100%;margin:8px auto 18px;padding:8px 26px 9px;text-align:center;background:#0b0b0b;border:3px solid #f2c230;border-radius:8px;box-shadow:0 0 0 3px #0b0b0b,0 0 22px rgba(242,194,48,.45)}.k2-sign b{display:block;font:900 26px ' + SER + ';letter-spacing:.2em;color:#f6cf4a}.k2-sign small{display:block;font:700 12.5px ' + SAN + ';color:#f3ece0;margin-top:2px}',
    '.k2-g{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;background:#3a2a1c;border:6px solid #2a1d12;border-radius:6px;padding:16px;box-shadow:inset 0 0 40px rgba(0,0,0,.45)}.k2-covers{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;align-content:start}.k2-side{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;align-content:start}@container olv (min-width:1500px){.k2-g{grid-template-columns:250px minmax(0,1fr) 250px}.k2-side{grid-template-columns:1fr}}@container olv (max-width:760px){.k2-covers{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '.ol-np.k2{height:330px;transform:none;padding:10px 11px;box-shadow:0 8px 16px rgba(0,0,0,.55)}.ol-np.k2:hover{transform:translateY(-8px) rotate(-.6deg)}.ol-np.k2:nth-child(even){rotate:.5deg}.ol-np.k2:nth-child(odd){rotate:-.4deg}.ol-np.k2 .mh{font-size:15px}.ol-np.k2 .hd{font-size:19px;line-height:1.22}.ol-np.k2 img{width:62%;right:8px;bottom:-10px}.ol-np.k2.ol-n-whistle{background:#ffd814}.ol-np.k2.ol-n-chron{background:#b3201a;color:#fff}.ol-np.k2.ol-n-chron .mh{color:#fff!important;border-color:#fff!important;font-style:italic;font-family:' + SER + '}.ol-np.k2.ol-n-chron .cr{position:absolute;left:50%;bottom:54px;translate:-50% 0;width:96px;height:96px;display:grid;place-items:center}.ol-np.k2.ol-n-chron .cr img{position:static;width:100%}.ol-np.k2.ol-n-board{background:#0f2b22;color:#e9f4ee}.ol-np.k2.ol-n-board .mh{color:#7fe0a8!important}',
    '.k2-sb{margin-top:auto;flex:1;display:flex;flex-direction:column;justify-content:center;margin-top:12px;background:#0f5a3c;color:#fff;text-align:center;padding:14px 6px 10px;background-image:radial-gradient(rgba(255,255,255,.08) 1px,transparent 1px);background-size:6px 6px}.k2-sb.rL{background-color:#3a3f48}.k2-sb.rD{background-color:#5a4a1a}.k2-sb b{display:block;font:900 54px/1 ' + SER + '}.k2-sb span{display:block;font:700 12.5px/1.35 ' + SER + ';margin-top:8px;min-height:17px}.k2-sb small{display:block;font:600 11px ' + SAN + ';opacity:.8;margin-top:6px}.k2-burst{position:absolute;left:8px;bottom:26px;z-index:2;display:grid;place-items:center;width:96px;height:96px;background:#c8241c;color:#fff;font:900 17px ' + SAN + ';font-style:normal;rotate:-12deg;clip-path:polygon(50% 0,61% 14%,79% 7%,80% 26%,98% 30%,88% 46%,100% 62%,82% 68%,84% 88%,65% 84%,54% 100%,42% 85%,23% 92%,22% 72%,3% 66%,13% 49%,0 33%,19% 28%,18% 8%,38% 15%)}',
    '.k2-note{margin-top:10px;border:2px dashed #ff7fb1;padding:10px;font:600 14px/1.6 ' + SAN + ';color:#fde8f0;flex:1}.k2-st{position:absolute;left:10px;bottom:12px;border:2px solid #ff7fb1;color:#ff7fb1;font:900 13px ' + SAN + ';font-style:normal;padding:2px 8px;rotate:-10deg;border-radius:3px}.k2-st.w{left:auto;right:10px;border-color:#fff;color:#fff}.k2-tv{position:relative;flex:1;margin-top:10px;display:grid;place-items:center;background:radial-gradient(circle at 50% 40%,#3a0c10,#050505 75%);border-radius:4px}.k2-tv u{position:absolute;left:8px;top:8px;background:#e11d2a;color:#fff;font:900 11px ' + SAN + ';text-decoration:none;padding:1px 6px}.k2-tv i{font:400 46px/1 ' + SAN + ';color:#ff2e3d;font-style:normal}.k2-tv small{position:absolute;right:8px;bottom:8px;font:700 11px ' + SAN + ';color:#fff;background:rgba(0,0,0,.6);padding:1px 6px}',
    '.k2-bars{flex:1;display:flex;align-items:flex-end;gap:9px;margin-top:10px;padding:0 4px;border-bottom:2px solid #111;min-height:120px}.k2-bars u{flex:1;position:relative;background:#c8241c;text-decoration:none;min-height:4px}.k2-bars u.o{background:#1f5fae}.k2-bars em{position:absolute;left:0;right:0;top:-18px;text-align:center;font:800 13px ' + SAN + ';font-style:normal;color:#111}.k2-cap{display:block;font:600 11px ' + SAN + ';color:#444;margin-top:4px}.k2-xg{position:absolute;right:8px;top:74px;width:46px;height:46px;border-radius:50%;background:#1f5fae;color:#fff;display:grid;place-items:center;text-align:center;font:800 11px/1.15 ' + SAN + ';font-style:normal}.k2-diary{flex:1;margin-top:10px;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25);padding:10px;font:500 14px/1.65 ' + SER + ';color:#222;rotate:.6deg}.k2-th{margin-top:auto;display:grid;gap:6px}.k2-th p{margin:0;background:rgba(255,255,255,.08);border-radius:6px;padding:7px 9px;font:600 13px/1.4 ' + SAN + '}',
    '.k2-bd{background:#231a12;border:4px solid #6b4a2b;border-radius:4px;padding:10px 12px;min-width:0}.k2-bd h5{margin:0 0 6px;font:800 15px ' + SAN + ';color:#f2c230}.k2-bd p{margin:0;display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.16);font:600 13px/1.45 ' + SAN + ';color:#f3ece0}.k2-bd p b{white-space:nowrap}.k2-bd p.e{display:block;border:0;color:#cdbb9a;font-weight:500}.k2-bd button{margin-top:8px;border:1px solid #6b4a2b;background:transparent;color:#f2c230;font:700 12px ' + SAN + ';padding:4px 10px;border-radius:4px;cursor:pointer}.k2-bd.chalk{background:#1d2b22}.k2-bd.cork{background:#b98b55;border-color:#6b4a2b}.k2-bd.cork h5{color:#2a1d12}.k2-bd.cork p.pin{display:block;background:#fff;color:#222;border:0;padding:6px 8px;margin:0 0 6px;box-shadow:0 2px 4px rgba(0,0,0,.3);font-family:' + SER + '}.k2-bd.cork p.pin:nth-of-type(even){background:#ffe14a;rotate:.8deg}.k2-bd.cork p.e{color:#2a1d12}.k2-bd.cork button{background:#2a1d12;border-color:#2a1d12}.k2-bd.say p{display:block;border:0;font:600 14px/1.55 ' + SER + '}',
    '.k2-old{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.k2-old button{margin:0;background:#efe6d2;border:0;border-radius:2px;padding:6px 6px 5px;text-align:left;color:#111;font:800 12px/1.3 ' + SER + ';min-height:58px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 2px 4px rgba(0,0,0,.4)}.k2-old i{font:700 10.5px ' + SAN + ';font-style:normal;color:#555}.k2-old i.rW{color:#0f6b3f}.k2-old i.rL{color:#b3201a}.k2-tick{margin:16px -22px 0;background:#0a0a0a;border-top:2px solid #3a2a1c;padding:8px 22px;display:flex;flex-wrap:wrap;gap:4px 22px;font:800 14px ' + SER + ';letter-spacing:.06em;color:#f2b21c}',
    '.ol-fun{margin:18px 0 20px;border-top:4px solid var(--uin9, #1c1a17);padding-top:10px}.fn-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin-top:8px}.fn-b{min-width:0;border:2px solid #111;background:#fbf6ea;padding:11px 13px;color:#111}.fn-b h5{margin:0 0 8px;font:900 17px ' + SER + ';color:#111}.fn-b h5 small{font:600 11.5px ' + SAN + ';color:#555;margin-left:6px}.fn-res{display:block;margin-top:8px;font:700 12.5px ' + SAN + ';color:#8f2a22}',
    '.fn-quiz{background:#111;color:#fff}.fn-quiz h5{color:#ffd814}.fn-quiz h5 small{color:#cfc7b4}.fn-quiz p{margin:8px 0 5px;font:800 14px ' + SAN + ';color:#ffd814}.fn-quiz div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.fn-quiz button{border:2px solid #fff;background:#111;color:#fff;font:800 13.5px ' + SAN + ';padding:7px 4px;cursor:pointer;min-width:0}.fn-quiz button:hover{background:#333}.fn-quiz button.ok{background:#1f8a55;border-color:#7fe0a8}.fn-quiz button.no{background:#8f2a22;border-color:#ff9a8f}.fn-quiz button.off{opacity:.55}.fn-quiz .fn-res{color:#ffd814}',
    '.fn-v{position:relative;display:flex;align-items:center;gap:10px;width:100%;margin:0 0 7px;border:2px solid #111;background:#fff;padding:5px 10px;cursor:pointer;overflow:hidden;color:#111}.fn-v i{position:absolute;left:0;top:0;bottom:0;background:#ffe14a;z-index:0}.fn-v img{position:relative;z-index:1;width:30px;height:30px;object-fit:contain}.fn-v b{position:relative;z-index:1;font:800 15px ' + SER + ';flex:1;text-align:left}.fn-v em{position:relative;z-index:1;font:800 14px ' + SAN + ';font-style:normal}.fn-v.mine{box-shadow:4px 4px 0 #111}',
    '.fn-alb>div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.fn-alb span{aspect-ratio:3/4;display:grid;place-items:center;border:2px dashed #a79a80;color:#a79a80;font:700 14px ' + SAN + ';border-radius:8px;min-width:0}.fn-alb span.got{border:2px solid #111;background:linear-gradient(135deg,#b9f5c8,#ffe9a8 35%,#ffb3d9 65%,#a8d8ff);box-shadow:3px 3px 0 #111;align-content:center;gap:2px;padding:4px}.fn-alb span.got img{width:62%}.fn-alb span.got b{font:800 11.5px ' + SAN + ';color:#111;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fn-alb span.new{rotate:-3deg;outline:3px solid #c8241c}',
    '.fn-stamp>div{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px}.fn-stamp i{aspect-ratio:1;display:grid;place-items:center;border:2px dashed #a79a80;border-radius:50%;font:700 11px ' + SAN + ';font-style:normal;color:#a79a80}.fn-stamp i.on{border:3px solid #c8241c;color:#c8241c;rotate:-8deg;font-weight:900}.fn-stamp.gold{background:#fff3c4}.fn-luck{background:#241a3d;color:#fff;border-color:#241a3d}.fn-luck h5{color:#ffd814}.fn-luck p{margin:4px 0;font:600 14px/1.55 ' + SAN + '}.fn-luck small{font:500 11.5px ' + SAN + ';color:#b9add6}',
    '.ol-hero2{position:relative}.h2x{position:absolute;left:0;top:0;z-index:3;display:flex;align-items:center;gap:8px;padding:4px 12px 4px 10px;font:800 12.5px ' + SAN + ';font-style:normal;color:#111;background:#ffd814;box-shadow:2px 2px 0 rgba(0,0,0,.4)}.h2x b{font:900 15px ' + SER + ';background:#111;color:#ffd814;padding:1px 8px}.h2x+.h2l{padding-top:36px}',
    '.ol-hero2.xgold{background:repeating-conic-gradient(from 0deg at 78% 50%,#f6c21a 0 9deg,#ffd94d 9deg 18deg)!important;color:#111!important;outline:4px solid #111}.ol-hero2.xgold h2,.ol-hero2.xgold p,.ol-hero2.xgold .k{color:#111!important;text-shadow:none!important}.ol-hero2.xgold .k{background:#111!important;color:#ffd814!important}',
    '.ol-hero2.xmono{background:#1b1b1b!important;filter:grayscale(1)}.ol-hero2.xmono .h2k{display:none}.ol-hero2.xmono .h2x{background:#fff}.ol-hero2.xmono .h2x b{background:#111;color:#fff}.ol-hero2.xmono~* img{filter:grayscale(1)}',
    '.ol-hero2.xderby{background:linear-gradient(105deg,#8f1d18 0 49.6%,#111 49.6% 50.4%,#1d3f8f 50.4% 100%)!important}.ol-hero2.xderby .h2x{background:#fff}.ol-hero2.xderby .h2x b{background:#8f1d18;color:#fff}',
    '.k2-x{display:block;font:900 12px ' + SAN + ';font-style:normal;letter-spacing:.06em;color:#111;background:#ffd814;padding:1px 10px;margin:-2px auto 4px;width:max-content;max-width:100%}.ol-k2.xgold .k2-sign{box-shadow:0 0 0 3px #0b0b0b,0 0 34px rgba(255,216,20,.85)}.ol-k2.xgold .awn{background:repeating-linear-gradient(90deg,#e0a800 0 46px,#fff3c4 46px 92px)}.ol-k2.xmono{filter:grayscale(1)}.ol-k2.xmono .k2-x{background:#fff}.ol-k2.xderby .awn{background:repeating-linear-gradient(90deg,#8f1d18 0 46px,#1d3f8f 46px 92px)}',
    '.fn-puz details{margin:0 0 8px}.fn-puz summary{list-style:none;cursor:pointer;font:600 13.5px/1.5 ' + SAN + ';color:#111}.fn-puz summary::-webkit-details-marker{display:none}.fn-puz details[open] summary .fn-w{display:none}.fn-w{display:flex;flex-wrap:wrap;gap:3px;margin-top:5px}.fn-w i{width:25px;height:27px;display:grid;place-items:center;border:2px solid #111;background:#fff;font:900 14px ' + SER + ';font-style:normal;color:#111}.fn-w i.b{background:#ffe14a}.fn-puz details[open] .fn-w i{background:#c9f0d6}.fn-riv p{margin:3px 0;font:600 13.5px/1.5 ' + SAN + ';color:#111}.fn-riv p b{font-family:' + SER + ';font-size:15px}.fn-riv small{display:block;margin-top:6px;font:600 12px ' + SAN + ';color:#8f2a22}.fn-ad{background:#fde6e0;border-style:double;border-width:5px;text-align:center;align-content:center}.fn-ad small{display:block;font:700 10.5px ' + SAN + ';color:#8f2a22;letter-spacing:.1em}.fn-ad b{display:block;font:900 19px/1.3 ' + SER + ';margin:4px 0;color:#111}.fn-ad span{display:block;font:600 12.5px ' + SAN + ';color:#444}',
    '.ol-rack{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:14px;padding:0 6px;perspective:900px}.ol-rack::after{content:"";position:absolute;left:-10px;right:-10px;bottom:-16px;height:22px;background:linear-gradient(var(--uin18, #6b4f33),var(--uin12, #3c2b1a));border-radius:3px;box-shadow:0 8px 18px rgba(0,0,0,.6)}',
    '.ol-np{position:relative;height:250px;border:0;border-radius:2px;padding:8px 9px;text-align:left;transform:rotateX(8deg);transform-origin:bottom;box-shadow:0 6px 14px rgba(0,0,0,.55);overflow:hidden;transition:transform .4s cubic-bezier(.2,.8,.2,1),opacity .4s;cursor:pointer;background:var(--uin37, #ebe2cd);color:var(--uin7, #111)}.ol-np:hover{transform:translateY(-14px) rotateX(0)}.ol-np.pull{transform:translateY(-120px) rotate(-6deg) scale(1.12);opacity:.0}',
    '.ol-np{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch}.ol-np .hd{position:relative;z-index:1}.ol-np img{z-index:0}' + '.ol-np .mh{font:900 14px/1.1 ' + SAN + ';padding-bottom:5px;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-np .hd{font:900 17px/1.2 ' + SAN + ';letter-spacing:-.03em}.ol-np img{position:absolute;right:6px;bottom:-6px;width:50%;opacity:.95}',
    '.ol-n-daily .mh{font-family:' + SER + ';border-bottom:3px double var(--uin7, #111);text-align:center}.ol-n-daily .hd{font-family:' + SER + '}.ol-n-whistle .mh{background:var(--uic1_11_2, #c8241c);color:#fff;margin:-8px -9px 6px;padding:7px 9px;font-style:italic;font-size:18px}.ol-n-whistle .hd{font:400 26px/1 ' + TAB + '}.ol-n-locker{background:var(--uin9, #2a1520);color:#fff}.ol-n-locker .mh{color:var(--uic0_15_2, #ff7fb1);border-bottom:2px solid var(--uic0_15_2, #ff7fb1)}.ol-n-offside{background:var(--uin8, #121417);color:#fff}.ol-n-offside .mh{color:var(--uic3_18_2, #ffd400)}.ol-n-pitch .mh{border-bottom:1px solid var(--uin7, #111)}.ol-n-chron .mh{color:var(--uic1_11_2, #c8102e);border-bottom:3px solid var(--uic1_11_2, #c8102e)}.ol-n-terrace{background:var(--uin38, #f2efe8)}.ol-n-terrace .mh{border:2px solid var(--uin7, #111);padding:3px;text-align:center}',
    // narrow windows
    '@container (max-width:1100px){.ol-row{grid-template-columns:repeat(4,minmax(0,1fr))}}',
    '.ol-spread{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0;align-items:stretch;margin-top:6px}.ol-spread>.ol-sheet{margin:0;min-width:0}.ol-spread>.ol-sheet:first-child{box-shadow:inset -18px 0 24px -18px rgba(var(--uin12r, 60, 40, 10), .35),0 22px 50px rgba(0,0,0,.5)}.ol-spread>.ol-sheet+.ol-sheet{box-shadow:inset 18px 0 24px -18px rgba(var(--uin12r, 60, 40, 10), .35),0 22px 50px rgba(0,0,0,.5)}.ol-view{container:olv/inline-size}@container olv (max-width:1180px){.ol-spread{grid-template-columns:minmax(0,1fr);gap:14px}}',
    /* spread-side-v1 (jacob 12-12: 1면·2면이 위아래로 나옴): v6's body.v6 .pp-box-ov{width:min(1040px)} capped the paper popup below the 1180px spread breakpoint, so the pages always stacked;
       the paper popup gets its own width back, and between 900 and 1180px the two pages stay side by side, slightly scaled like a real spread */
    '.ol-hero>.ol-stamps{top:10px!important;left:12px!important;right:auto!important}.ol-hero>.ol-stamps y-i.yic{width:62px!important;height:62px!important;border-radius:50%;background-color:rgba(var(--uin37r, 235, 226, 205), .82)}body.v6 .ol-ppov .pp-box-ov{width:min(1360px,100%)}@container olv (min-width:900px) and (max-width:1180px){.ol-spread{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0}.ol-spread>.ol-sheet{zoom:.86}}',
    '.ol-pnav{display:flex;align-items:center;gap:6px;justify-content:center;margin:12px 0 4px;flex-wrap:wrap}.ol-pnav button{border:1px solid var(--uin15, #3a3f47);background:var(--uin10, #1d2025);color:var(--uin37, #e8eaed);border-radius:8px;padding:6px 12px;cursor:pointer;font:800 12.5px ' + SAN + '}.ol-pnav button.on{background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);border-color:var(--uin37, #ebe2cd)}.ol-pnav button[disabled]{opacity:.35;cursor:default}.ol-pnav button small{display:block;font-weight:600;font-size:10.5px;opacity:.75}.ol-pnav>span{font:600 11.5px ' + SAN + ';color:var(--uin28, #9aa0a6);margin-left:6px}',
    '.ol-in{--a:var(--uic1_8_1, #8b1a1a);--hf:' + HED + ';--rule:var(--uin9, #1c1a17);font-family:' + SAN + '}.ol-in-whistle{--a:var(--uic1_11_2, #d7261e);--hf:' + TAB + '}.ol-in-locker{--a:var(--uic0_10_2, #b0124f);--hf:' + TAB + '}.ol-in-offside{--a:var(--uic3_17_2, #facc15);--hf:' + SAN + ';--rule:var(--uin12, #2a2e35);color:var(--uin37, #e8eaed)}.ol-in-pitch{--a:var(--uic1_13_2, #e2561c);--hf:' + SAN + '}.ol-in-chron{--a:var(--olc,var(--uic1_11_2, #c8102e));--hf:' + HED + '}.ol-in-terrace{--a:var(--uin9, #1a1a1a);--hf:' + TAB + '}',
    '.ol-ih{display:flex;align-items:baseline;gap:8px;margin:14px 0 6px;border-top:3px solid var(--rule);padding-top:6px}.ol-ih b{font:900 15px ' + SAN + '}.ol-ih small{font:700 11.5px ' + SAN + ';color:var(--uin22, #7a705f)}',
    '.ol-ikick{font:900 12px ' + SAN + ';color:var(--a);letter-spacing:.06em;border-bottom:2px solid var(--a);display:inline-block;padding-bottom:2px}.ol-ihd{font:800 34px/1.15 var(--hf);letter-spacing:-.03em;margin:8px 0 6px}.ol-iby{font:700 12px ' + SAN + ';color:var(--uin18, #5a5144);border-top:1px solid var(--uin30, #b9ab8c);border-bottom:1px solid var(--uin30, #b9ab8c);padding:5px 0;margin-bottom:8px}',
    '.ol-ip2 p,.ol-ip{font:500 15px/1.78 ' + SER + ';margin:0 0 12px!important;max-width:42em;word-break:keep-all;overflow-wrap:anywhere}.ol-ip2 p:first-child::first-letter{font:800 44px/1 ' + HED + ';float:left;margin:4px 6px 0 0;color:var(--a)}',
    '.ol-igl>div{display:grid;grid-template-columns:44px minmax(0,1fr) auto 44px;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--uin32, #cdbf9f);font:800 13.5px ' + SAN + '}.ol-igl em{font-style:normal;font-weight:900;color:var(--a)}.ol-igl span{font-size:12px;color:var(--uin18, #5a5144)}.ol-igl i{font-style:normal;text-align:right;font-weight:900}.ol-igl .th b{color:var(--uin18, #5a5144)}',
    '.ol-it{width:100%;border-collapse:collapse;font:700 13px ' + SAN + '}.ol-it th{font:800 11px ' + SAN + ';color:var(--uin22, #7a705f);text-align:left;padding:4px 6px;border-bottom:2px solid var(--rule);background:none}.ol-it td{padding:4px 6px;border:0;border-bottom:1px solid var(--uin32, #cdbf9f);background:none;color:inherit;vertical-align:top}.ol-it tr.us td{background:var(--a);color:#fff}.ol-it td:last-child,.ol-it th:last-child{text-align:right}',
    '.ol-irt td:first-child b{font:900 16px ' + SAN + ';color:var(--a)}.ol-irt td:nth-child(2){white-space:nowrap}.ol-irt td:nth-child(2) small{color:var(--uin22, #7a705f);font-size:10.5px}.ol-irt td:nth-child(2) i{font-style:normal;font-size:11px;color:var(--uin18, #5a5144)}.ol-irt td:last-child{text-align:left;font-weight:600;font-size:12.5px;color:var(--uin14, #3d372e)}',
    '.ol-icols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px}.ol-icol{border-left:1px solid var(--uin30, #b9ab8c);padding-left:14px;margin-top:14px}.ol-icolhd{display:flex;justify-content:space-between;align-items:baseline;border-top:3px solid var(--rule);padding-top:6px;margin-bottom:6px}.ol-icolhd span{font:800 22px ' + HED + '}.ol-icolhd b{font:800 12px ' + SAN + ';color:var(--a)}.ol-icol p{font:500 14.5px/1.7 ' + SER + ';margin:0 0 8px!important}',
    '.ol-iform{display:flex;gap:4px}.ol-iform span{flex:1;text-align:center;border:1px solid var(--uin30, #b9ab8c);padding:4px 2px}.ol-iform b{display:block;font:900 15px ' + SAN + '}.ol-iform .rW b{color:var(--uic5_10_1, #2f7a3a)}.ol-iform .rL b{color:var(--uic1_10_1, #a8322a)}.ol-iform small{font:700 10px/1.25 ' + SAN + ';color:var(--uin18, #5a5144)}',
    '.ol-ilist>div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:8px;padding:5px 0;border-bottom:1px solid var(--uin32, #cdbf9f);font:700 13px ' + SAN + '}.ol-ilist span{color:var(--uin18, #5a5144)}.ol-ilist em{font-style:normal;font-weight:900;color:var(--a)}',
    '.ol-wpt,.ol-kpt,.ol-opt,.ol-ppt,.ol-cpt,.ol-tpt,.ol-adpt{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}.ol-wpt span{background:var(--uic1_11_2, #d7261e);color:#fff;font:400 15px ' + TAB + ';padding:3px 10px}.ol-wpt b{font:400 34px/1 ' + TAB + '}.ol-wpt em{margin-left:auto;font:800 12px ' + SAN + ';font-style:normal;color:var(--uin18, #5a5144)}',
    '.ol-hz{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}.ol-hz>div{padding:12px;text-align:center;color:#fff}.ol-hz .h{background:var(--uic5_10_1, #1f6f3a)}.ol-hz .z{background:var(--uin9, #1c1a17)}.ol-hz small{font:400 15px ' + TAB + ';letter-spacing:.08em;color:var(--uic3_18_2, #ffd400)}.ol-hz img{height:110px;display:block;margin:6px auto}.ol-hz h3{font:400 26px/1.1 ' + TAB + ';color:#fff;margin:4px 0}.ol-hz p{font:800 13px ' + SAN + ';margin:0!important}.ol-hz p b{font:400 30px ' + TAB + ';color:var(--uic3_18_2, #ffd400)}',
    '.ol-wgl{margin-top:12px;background:var(--uic3_18_2, #ffd400);padding:10px 12px}.ol-wgl h5{font:400 26px ' + TAB + ';margin-bottom:4px}.ol-wgl>div{display:grid;grid-template-columns:48px minmax(0,1fr) auto 40px;gap:8px;align-items:center;font:800 14px ' + SAN + ';padding:3px 0;border-top:1px dashed rgba(0,0,0,.3)}.ol-wgl em{font:400 22px ' + TAB + ';font-style:normal}.ol-wgl .th{opacity:.6}.ol-wgl i{font-style:normal;font:400 20px ' + TAB + ';text-align:right}',
    '.ol-wall{margin-top:12px}.ol-wall h5,.ol-wvote h5,.ol-wfish h5,.ol-wpeek h5{background:var(--uin9, #1c1a17);color:#fff;font:400 20px ' + TAB + ';padding:4px 10px;margin-bottom:6px}.ol-wall h5 small,.ol-wpeek h5 small{font:700 11px ' + SAN + ';color:var(--uic3_18_2, #ffd400);margin-left:6px}.ol-wall>div{display:grid;grid-template-columns:30px 96px minmax(0,1fr);gap:8px;align-items:center;padding:3px 0;border-bottom:1px solid var(--uin32, #cdbf9f);font:800 13px ' + SAN + '}.ol-wall em{background:var(--uic1_11_2, #d7261e);color:#fff;font:400 17px ' + TAB + ';font-style:normal;text-align:center}.ol-wall b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ol-wvote>div,.ol-wfish>div{display:grid;grid-template-columns:34px 100px minmax(0,1fr) 42px;gap:8px;align-items:center;margin:4px 0;font:800 13.5px ' + SAN + '}.ol-wfish>div{grid-template-columns:130px minmax(0,1fr) 42px}.ol-wvote img{width:34px}.ol-wvote i,.ol-wfish i{height:14px;background:var(--uic1_11_2, #d7261e);display:block}.ol-wvote em,.ol-wfish em{font:400 18px ' + TAB + ';font-style:normal;text-align:right}.ol-wvote small{font:600 11px ' + SAN + ';color:var(--uin18, #5a5144)}.ol-wfish{margin-top:12px}.ol-wfish>b{display:block;font:400 22px/1.2 ' + TAB + ';margin:4px 0}',
    '.ol-wpeek{margin-top:12px}.ol-wpeek p{margin:0 0 6px!important;padding-bottom:6px;border-bottom:1px solid var(--uin32, #cdbf9f)}.ol-wpeek p b{display:block;font:800 14.5px/1.35 ' + SAN + '}.ol-wpeek p span{font:700 11.5px ' + SAN + ';color:var(--uic5_9_1, #2f5d34)}',
    '.ol-wnums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}.ol-wnums div{background:var(--uin9, #1c1a17);color:#fff;text-align:center;padding:8px}.ol-wnums b{display:block;font:400 34px/1 ' + TAB + ';color:var(--uic3_18_2, #ffd400)}.ol-wnums small{font:800 11.5px ' + SAN + '}',
    '.ol-kpt span{background:var(--uic0_10_2, #b0124f);color:#fff;font:900 11px ' + SAN + ';letter-spacing:.1em;padding:4px 8px}.ol-kpt b{font:400 34px/1 ' + TAB + '}.ol-kpt em{margin-left:auto;font:700 11.5px ' + SAN + ';font-style:normal;color:var(--uin22, #7a705f)}',
    '.ol-kheat>div{display:grid;grid-template-columns:46px minmax(0,1fr) 14px 40px;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--uin32, #cdbf9f)}.ol-kheat img{width:46px}.ol-kheat b{display:block;font:800 14.5px/1.35 ' + SAN + '}.ol-kheat span{font:700 11.5px ' + SAN + ';color:var(--uin15, #4a4338)}.ol-kheat span i{font-style:normal;background:var(--uin37, #dfe8d4);color:var(--uic5_9_1, #2f5d34);padding:1px 5px;margin-right:5px;font-weight:900}.ol-kheat .th{height:44px;background:var(--uin36, #e6dcc4);border-radius:7px;position:relative;overflow:hidden}.ol-kheat .th u{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(0deg,var(--uic0_10_2, #b0124f),var(--uic0_14_2, #ff6b9a))}.ol-kheat em{font:400 20px ' + TAB + ';font-style:normal;color:var(--uic0_10_2, #b0124f);text-align:right}',
    '.ol-kbook{margin-top:14px;border:2px solid var(--uin9, #1c1a17);padding:10px 12px}.ol-kbook h5{font:900 14px ' + SAN + ';margin-bottom:6px}.ol-kbook h5 small{color:var(--uic5_9_1, #2f5d34);font-size:11px;margin-left:6px}.ol-kbook .n{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:6px}.ol-kbook .n span{font:700 11px ' + SAN + ';color:var(--uin18, #5a5144)}.ol-kbook .n b{display:block;font:900 18px ' + SAN + ';color:var(--uin9, #1c1a17)}.ol-kbook p{font:700 13px ' + SAN + ';margin:3px 0!important}.ol-kbook em{font-style:normal;color:var(--uic0_10_2, #b0124f);font-weight:900}',
    '.ol-kbook .io{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ol-kbook h6{font:900 12px ' + SAN + ';color:var(--uic0_10_2, #b0124f);margin:4px 0 2px}.ol-kbook .w{font:700 12px ' + SAN + ';color:var(--uin18, #5a5144);border-top:1px solid var(--uin32, #cdbf9f);padding-top:5px;margin-top:6px!important}@container olp (max-width:640px){.ol-klogo{font-size:44px!important;white-space:nowrap}.ol-kgs>div{padding:6px 0;border-left:0;border-bottom:1px solid var(--uin32, #cdbf9f)}}',
    '.ol-kplate{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:8px}.ol-kplate>div{background:var(--uin9, #1c1a17);color:#fff;text-align:center;padding:8px 6px}.ol-kplate small{font:900 11px ' + SAN + ';color:var(--uic0_14_2, #ff6b9a);letter-spacing:.06em}.ol-kplate img{height:56px;display:block;margin:4px auto}.ol-kplate b{display:block;font:900 13.5px ' + SAN + '}.ol-kplate span{font:700 11px ' + SAN + ';color:var(--uin33, #cfc6b4)}.ol-mood2 div{grid-template-columns:90px minmax(0,1fr) 64px}',
    '.ol-opt b{font:900 24px ' + SAN + ';color:#fff}.ol-opt span{font:700 12px ' + SAN + ';color:var(--uin28, #9aa0a6)}.ol-opoll,.ol-ochat,.ol-otrend,.ol-ovids,.ol-opred{background:var(--uin10, #1d2025);border-radius:12px;padding:12px 14px;margin-bottom:10px}.ol-in-offside h5{font:900 14px ' + SAN + ';color:#fff;margin-bottom:8px}.ol-in-offside h5 small{color:var(--uin28, #9aa0a6);font-size:11px;margin-left:6px}',
    '.ol-opoll>div{display:grid;grid-template-columns:96px minmax(0,1fr) 42px;gap:8px;align-items:center;margin:5px 0;font:800 13px ' + SAN + '}.ol-opoll i{height:12px;background:var(--uic3_17_2, #facc15);border-radius:6px;display:block}.ol-opoll em{font-style:normal;text-align:right}.ol-opoll small{font:600 11.5px ' + SAN + ';color:var(--uin28, #9aa0a6)}',
    '.ol-ochat>div{display:grid;grid-template-columns:38px 116px minmax(0,1fr);gap:8px;padding:4px 0;font:700 13px ' + SAN + ';align-items:baseline}.ol-ochat em{font-style:normal;color:var(--uin28, #9aa0a6);font-size:11.5px}.ol-ochat b{color:var(--uic9_15_1, #8ab4f8);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-ochat .c1 span{color:var(--uic3_17_2, #facc15);font-weight:900}.ol-ochat .c2 span{color:var(--uic1_15_1, #f28b82)}',
    '.ol-otrend .m{height:16px;background:var(--uin12, #2a2e35);border-radius:8px;position:relative;margin-bottom:8px}.ol-otrend .m i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,var(--uic2_15_2, #f59e0b),var(--uic1_13_2, #ef4444));border-radius:8px}.ol-otrend .m b{position:absolute;right:8px;top:-1px;font:900 12px ' + SAN + ';color:#fff}.ol-otrend span{display:inline-block;background:var(--uin12, #2a2e35);color:var(--uic9_15_1, #8ab4f8);font:800 12px ' + SAN + ';padding:3px 8px;border-radius:12px;margin:0 4px 4px 0}',
    '.ol-ostat{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:10px}.ol-ostat div{background:var(--uin10, #1d2025);border-radius:12px;padding:10px;text-align:center}.ol-ostat b{display:block;font:900 26px ' + SAN + ';color:var(--uic3_17_2, #facc15)}.ol-ostat small{font:700 11px/1.3 ' + SAN + ';color:var(--uin28, #9aa0a6)}',
    '.ol-ovids>div{display:flex;gap:10px;align-items:center;padding:5px 0}.ol-ovids i{flex:none;width:86px;height:48px;border-radius:6px}.ol-ovids span{flex:1;min-width:0}.ol-ovids b{display:block;font:800 13px/1.3 ' + SAN + ';color:var(--uin39, #f1f5f9)}.ol-ovids small{font:600 11px ' + SAN + ';color:var(--uin28, #94a3b8)}.ol-ovids em{flex:none;font:900 11.5px ' + SAN + ';font-style:normal;padding:3px 7px;border-radius:5px;color:#fff}.ol-ovids em.ok{background:var(--uic5_12_2, #2f9e44)}.ol-ovids em.hm{background:var(--uic2_13_1, #b7791f)}.ol-ovids em.no{background:var(--uic1_11_2, #d7261e)}',
    '.ol-opred small{display:block;font:800 11.5px ' + SAN + ';color:var(--uin28, #9aa0a6)}.ol-opred b{display:block;font:900 20px ' + SAN + ';color:var(--uic3_17_2, #facc15);margin:2px 0}.ol-opred span{font:700 12px ' + SAN + ';color:var(--uic5_12_2, #2f9e44)}',
    '.ol-ppt b{font:900 26px ' + SAN + ';letter-spacing:-.04em}.ol-ppt span{font:700 12px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-ptiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:10px}.ol-ptiles div{border:1px solid var(--uin30, #b9ab8c);padding:8px 10px}.ol-ptiles small{display:block;font:800 11px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-ptiles b{font:900 18px ' + SAN + '}.ol-ptiles em{display:block;font:800 12px ' + SAN + ';font-style:normal;color:var(--uic1_13_2, #e2561c)}',
    '.ol-ptab{font-size:12.5px}.ol-ptab td,.ol-ptab th{text-align:right;padding:4px 5px;white-space:nowrap}.ol-ptab td:first-child,.ol-ptab th:first-child{text-align:left}.ol-ptab tr:nth-child(2) td{font-weight:900}.ol-pwrap{overflow-x:auto;margin-top:12px}.ol-pjump{font:800 12.5px ' + SAN + ';margin-top:10px!important;border-top:3px solid var(--uin9, #1c1a17);padding-top:6px}.ol-pjump b{color:var(--uic1_13_2, #e2561c)}.ol-pgrp{margin-top:12px}.ol-pgrp h5{font:900 13px ' + SAN + ';border-top:3px solid var(--uin9, #1c1a17);padding-top:6px;margin-bottom:6px}.ol-pgrp>div{display:grid;grid-template-columns:70px minmax(0,1fr) 40px 34px;gap:8px;align-items:center;font:800 12.5px ' + SAN + ';margin:4px 0}.ol-pgrp i{height:12px;background:var(--uic1_13_2, #e2561c);display:block}.ol-pgrp b{text-align:right}.ol-pgrp small{color:var(--uin22, #7a705f);font-size:11px}',
    '.ol-ptbl h5,.ol-pflow h5,.ol-pgol h5,.ol-prec h5{font:900 13px ' + SAN + ';border-top:3px solid var(--uin9, #1c1a17);padding-top:6px;margin:12px 0 6px}.ol-pflow h5 small{font-weight:700;color:var(--uin22, #7a705f);font-size:11px;margin-left:6px}.ol-ptbl>div{display:grid;grid-template-columns:22px 110px minmax(0,1fr) 30px;gap:6px;align-items:center;font:700 12px ' + SAN + ';padding:1px 0}.ol-ptbl span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-ptbl i{height:9px;background:var(--uin32, #cdbf9f);display:block}.ol-ptbl .us{font-weight:900}.ol-ptbl .us i{background:var(--uic1_13_2, #e2561c)}.ol-ptbl b{text-align:right}',
    '.ol-pflow .g{display:flex;gap:6px;height:120px}.ol-pflow .g>div{flex:1;display:grid;grid-template-rows:1fr 1fr 14px;gap:1px}.ol-pflow .f{align-self:end;background:var(--uic1_13_2, #e2561c);display:block}.ol-pflow .a{align-self:start;background:var(--uic9_9_1, #2b4f9e);display:block}.ol-pflow small{font:700 10px ' + SAN + ';text-align:center;color:var(--uin18, #5a5144);white-space:nowrap;overflow:hidden}',
    '.ol-pcols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}.ol-pgol>div{display:grid;grid-template-columns:80px minmax(0,1fr) 26px;gap:6px;align-items:center;font:800 12.5px ' + SAN + ';margin:3px 0}.ol-pgol i{height:10px;background:var(--uic1_13_2, #e2561c);display:block}.ol-pgol b{text-align:right}.ol-prec p{display:flex;justify-content:space-between;gap:8px;font:700 12.5px ' + SAN + ';border-bottom:1px solid var(--uin32, #cdbf9f);padding:4px 0;margin:0!important}.ol-prec span{color:var(--uin18, #5a5144)}',
    '.ol-cpt{background:var(--olc,var(--uic1_11_2, #c8102e));color:#fff;padding:8px 12px}.ol-cpt b{font:800 24px ' + HED + '}.ol-cpt span{margin-left:auto;font:700 12px ' + SAN + ';opacity:.85}.ol-ccolhd{display:flex;gap:10px;align-items:center;border-bottom:1px solid var(--uin30, #b9ab8c);padding-bottom:6px}.ol-ccolhd b{display:block;font:900 14px ' + SAN + '}.ol-ccolhd small{font:700 11.5px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-ccol h3{font:800 32px/1.15 ' + HED + ';color:var(--olc,var(--uic1_11_2, #c8102e));margin:10px 0 8px}.ol-ccol p{font:500 15px/1.72 ' + SER + ';margin:0 0 8px!important}',
    '.ol-cb11{margin-top:12px;border-top:4px solid var(--olc,var(--uic1_11_2, #c8102e));padding-top:6px}.ol-cb11 h5,.ol-clet h5,.ol-criv h5,.ol-cnext h5{font:900 14px ' + SAN + ';margin-bottom:6px}.ol-cb11 h5 small,.ol-criv h5 small,.ol-cnext h5 small{font-weight:700;color:var(--uin22, #7a705f);font-size:11px;margin-left:6px}.ol-cb11>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:4px 10px}.ol-cb11 span{font:800 13px ' + SAN + ';display:flex;gap:6px;align-items:baseline}.ol-cb11 span b{color:var(--olc,var(--uic1_11_2, #c8102e));font-weight:900}.ol-cb11 span small{font-size:10.5px;color:var(--uin22, #7a705f)}',
    '.ol-cref{display:flex;gap:10px;align-items:center;background:var(--uin9, #1c1a17);color:#fff;padding:8px 12px;margin-top:12px;font:700 12.5px ' + SAN + '}.ol-cref b{font-weight:900}.ol-cref em{font:900 22px ' + SAN + ';font-style:normal;color:var(--uic3_18_2, #ffd400)}',
    '.ol-clet{margin-top:16px}.ol-clet p{font:500 15px/1.6 ' + SER + ';margin:0 0 10px!important;padding-left:12px;border-left:4px solid var(--olc,var(--uic1_11_2, #c8102e))}.ol-clet small{display:block;font:700 11.5px ' + SAN + ';color:var(--uin20, #6b6151);margin-top:3px}.ol-criv{margin-top:12px;border:2px solid var(--olc,var(--uic1_11_2, #c8102e));padding:10px 12px}.ol-criv .n{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));text-align:center;margin-bottom:6px}.ol-criv .n span{font:900 26px ' + SAN + ';color:var(--olc,var(--uic1_11_2, #c8102e))}.ol-criv .n small{display:block;font:700 11px ' + SAN + ';color:var(--uin18, #5a5144)}.ol-criv p,.ol-cnext p{font:600 13.5px/1.6 ' + SAN + ';margin:0!important}.ol-cnext{margin-top:12px}',
    '.ol-cmood{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.ol-cmood span{background:var(--olc,var(--uic1_11_2, #c8102e));color:#fff;padding:8px 10px;font:700 11.5px ' + SAN + '}.ol-cmood b{display:block;font:900 18px ' + SAN + '}',
    '.ol-tpt b{font:400 32px/1 ' + TAB + ';background:var(--uin9, #1a1a1a);color:#fff;padding:3px 12px 5px;transform:rotate(-1.5deg)}.ol-tpt span{font:700 12.5px ' + SAN + '}.ol-tlog>div{display:grid;grid-template-columns:82px minmax(0,1fr);gap:10px;padding:6px 0;border-bottom:1px dashed var(--uin25, #888)}.ol-tlog em{font:400 17px ' + TAB + ';font-style:normal}.ol-tlog p{font:600 14px/1.55 ' + SAN + ';margin:0!important}',
    '.ol-tbox{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-top:12px}.ol-tbox>div{border:3px solid var(--uin9, #1a1a1a);padding:8px 10px;background:var(--uin39, #fff8d6)}.ol-tbox small{font:800 11px ' + SAN + '}.ol-tbox b{display:block;font:400 26px ' + TAB + '}.ol-tbox span{font:700 12px ' + SAN + ';color:var(--uin15, #444)}',
    '.ol-tvote,.ol-tha{margin-top:12px}.ol-tvote h5{font:900 14px ' + SAN + ';margin-bottom:6px}.ol-tvote h5 small{font-weight:700;font-size:11px;color:var(--uin20, #666);margin-left:6px}.ol-tvote>div{display:grid;grid-template-columns:100px minmax(0,1fr) 42px;gap:8px;align-items:center;font:800 13px ' + SAN + ';margin:4px 0}.ol-tvote i{height:14px;background:var(--uin9, #1a1a1a);display:block}.ol-tvote b{text-align:right;font:400 18px ' + TAB + '}.ol-tha{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ol-tha>div{border:3px solid var(--uin9, #1a1a1a);padding:8px 10px}.ol-tha small{font:800 11px ' + SAN + '}.ol-tha b{display:block;font:400 24px ' + TAB + '}.ol-tha span{font:700 12px ' + SAN + ';color:var(--uin15, #444)}@container olp (max-width:640px){.ol-tmast h1{font-size:40px;white-space:nowrap}}',
    '.ol-tsong{background:var(--uin9, #1a1a1a);color:#fff;padding:14px 16px;transform:rotate(-.6deg)}.ol-tsong small{font:800 11.5px ' + SAN + ';color:var(--uic3_18_2, #ffd400)}.ol-tsong small i{font-style:normal;color:var(--uin30, #aaa)}.ol-tsong p{font:400 24px/1.3 ' + TAB + ';margin:6px 0!important;color:#fff}.ol-tsong span{font:700 12px ' + SAN + ';color:var(--uic3_18_2, #ffd400)}',
    '.ol-tmenu{margin-top:14px;border:3px double var(--uin9, #1a1a1a);padding:10px 14px;background:#fff}.ol-tmenu h5{font:400 22px ' + TAB + ';margin-bottom:6px}.ol-tmenu h5 u{text-decoration:none;font:900 11px ' + SAN + ';background:var(--uic1_11_2, #d7261e);color:#fff;padding:2px 6px;margin-left:6px;vertical-align:middle}.ol-tmenu p{display:flex;align-items:baseline;gap:6px;font:800 14px ' + SAN + ';margin:4px 0!important}.ol-tmenu p i{flex:1;border-bottom:2px dotted var(--uin25, #888)}.ol-tmenu small{font:600 10.5px ' + SAN + ';color:var(--uin23, #777)}',
    '.ol-tposts,.ol-tyouth{margin-top:12px}.ol-tposts h5,.ol-tyouth h5{font:900 14px ' + SAN + ';margin-bottom:6px}.ol-tyouth h5 small{font-weight:700;font-size:11px;color:var(--uin20, #666);margin-left:6px}.ol-tposts p{font:700 14px ' + SAN + ';margin:0 0 4px!important}.ol-tyouth p{font:600 13px ' + SAN + ';margin:3px 0!important}',
    '.ol-adpt b{font:900 20px var(--hf)}.ol-adpt span{font:700 12px ' + SAN + ';color:var(--uin20, #6b6151);margin-left:auto}.ol-ads{display:grid;grid-template-columns:1.3fr 1fr;grid-auto-rows:minmax(110px,auto);gap:8px}.ol-ads .ad{border:2px solid var(--uin9, #1c1a17);padding:10px 12px;position:relative;background:var(--uin40, #fffdf5);color:var(--uin9, #1c1a17)}.ol-ads .a0{grid-row:span 2;background:var(--uin9, #1c1a17);color:#fff}.ol-ads .a0 b{color:var(--uic3_18_2, #ffd400)}.ol-ads small{position:absolute;right:8px;top:6px;font:800 9.5px ' + SAN + ';opacity:.6}.ol-ads b{display:block;font:900 22px/1.15 var(--hf)}.ol-ads .a0 b{font-size:30px}.ol-ads p{font:800 14px/1.35 ' + SAN + ';margin:6px 0!important}.ol-ads span{font:600 11.5px ' + SAN + ';opacity:.75}',
    '.ol-nexti{margin-top:12px;border-top:4px solid var(--rule);padding-top:8px}.ol-nexti small{font:900 11px ' + SAN + ';color:var(--a);letter-spacing:.08em}.ol-nexti b{display:block;font:800 26px var(--hf)}.ol-nexti span{font:700 12px ' + SAN + ';color:var(--uin18, #5a5144)}.ol-nexti p{font:700 14px ' + SAN + ';margin:6px 0 0!important}.ol-quiz{margin-top:12px;border:2px dashed var(--uin22, #7a705f);padding:10px 12px}.ol-quiz h5{font:900 14px ' + SAN + ';margin-bottom:6px}.ol-quiz h5 small{font-weight:700;font-size:11px;color:var(--uin22, #7a705f);margin-left:6px}.ol-quiz>div{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:4px 0;font:700 13px ' + SAN + '}.ol-quiz span{transform:rotate(180deg);font-size:12px;color:var(--uin22, #7a705f);white-space:nowrap}',
    '.ol-in-offside .ol-ads .ad{background:var(--uin10, #1d2025);color:var(--uin37, #e8eaed);border-color:var(--uin12, #2a2e35)}.ol-in-offside .ol-ads .a0{background:var(--uic3_17_2, #facc15);color:var(--uin7, #111)}.ol-in-offside .ol-ads .a0 b{color:var(--uin7, #111)}.ol-in-offside .ol-nexti span,.ol-in-offside .ol-adpt span{color:var(--uin28, #9aa0a6)}.ol-in-offside .ol-quiz{border-color:var(--uin15, #3a3f47)}',
    '.ol-wjump{margin-top:10px;background:var(--uin9, #1c1a17);color:#fff;font:800 13px ' + SAN + ';padding:7px 10px}.ol-wjump b{color:var(--uic3_18_2, #ffd400)}@container olp (max-width:640px){.ol-wlogo{font-size:40px;white-space:nowrap;padding:6px 10px 4px}.ol-wlogo em{vertical-align:10px}.ol-wsec{font-size:22px;white-space:nowrap;padding:0 10px}.ol-wband{font-size:18px;gap:6px}.ol-wband .tm{white-space:nowrap;overflow:hidden;min-width:0}.ol-wband .wcmp{display:none}.ol-wband b{font-size:22px;min-width:28px;padding:2px 6px}}',
    '@container olp (max-width:600px){.ol-icols,.ol-pcols,.ol-hz{grid-template-columns:minmax(0,1fr)}.ol-icol{border-left:0;padding-left:0}.ol-ihd{font-size:28px}.ol-ads{grid-template-columns:1fr}.ol-ads .a0{grid-row:auto}}@container olp (max-width:440px){.ol-ochat>div{grid-template-columns:34px minmax(0,1fr)}.ol-ochat b{display:none}.ol-irt td:last-child{display:none}}',
    /* ol-css-brace-v1: the 880px and 600px container blocks were never closed, so every rule after them only worked on narrow pages */ '@media (max-width:1200px){.ol-row{grid-template-columns:repeat(4,minmax(0,1fr))}}@container olp (max-width:880px){.ol-grid,.ol-pg{grid-template-columns:1fr}.ol-wside{display:grid;grid-template-columns:1fr 1fr;column-gap:14px}.ol-wside>div{min-width:0}.ol-bur{right:auto;left:18px;top:18px}.ol-wpuff b{font-size:15px}.ol-lead{border-right:0;padding-right:0}.ol-body{column-count:2}.ol-wmain,.ol-kmain,.ol-omain,.ol-hmain,.ol-tmain{grid-template-columns:minmax(0,1fr)}.ol-wrow{grid-template-columns:1fr 200px}.ol-wrate{grid-column:1/-1}.ol-kgs,.ol-ocm .g{grid-template-columns:1fr 1fr}.ol-whistle h2{font-size:70px}.ol-locker h2{font-size:48px}.ol-mast{grid-template-columns:130px 1fr 130px}.ol-title h1{font-size:36px}}',
    '.ol-onext{margin-top:12px}.ol-onext h5{font:900 13.5px ' + SAN + ';color:var(--uin39, #f1f5f9);margin-bottom:6px}.ol-onext>div{display:flex;gap:10px;align-items:center;padding:5px 0}.ol-onext i{position:relative;flex:none;width:104px;height:58px;border-radius:6px}.ol-onext s{position:absolute;right:4px;bottom:4px;background:rgba(0,0,0,.8);color:#fff;font:800 10.5px ' + SAN + ';padding:0 4px;border-radius:3px;text-decoration:none}.ol-onext b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font:800 13px/1.3 ' + SAN + ';color:var(--uin39, #f1f5f9)}.ol-onext small{display:block;font:600 11px ' + SAN + ';color:var(--uin28, #94a3b8);margin-top:2px}',
    '@container (max-width:175px){.ol-card .nm{white-space:normal;line-height:1.25}.ol-card .nm i{display:none}.ol-card .ft span{display:none}.ol-card .ft{justify-content:flex-end}}',
    '@media (max-width:760px){.ol-row{grid-template-columns:repeat(2,minmax(0,1fr))}.ol-sheet{padding:16px 14px}}@container olp (max-width:600px){.ol-offside header,.ol-ometa{flex-wrap:wrap}.ol-och{min-width:0;flex:1 1 200px}.ol-och span{white-space:normal}.ol-ocm .g{grid-template-columns:1fr}.ol-offside .tt{font-size:40px}.ol-ologo{font-size:22px}.ol-body,.ol-hbody{column-count:1}.ol-mast{grid-template-columns:1fr}.ol-ear{display:none}.ol-wrow{grid-template-columns:1fr}.ol-whistle h2{font-size:52px}.ol-kgs,.ol-ocm .g{grid-template-columns:1fr}}',
    /* ps-one-v1: 오늘 신문 = the daily spread (paper mode, popup, 6면) + 가판대 upgrades ①–④ */
    '.ch6-pp.olp{grid-template-columns:minmax(0,1fr)}.ch6-pp.olp>.ch6-rail{position:static;flex-direction:row;flex-wrap:wrap}.ch6-pp.olp>.ch6-rail>*{flex:1 1 240px}.ol-ph{min-width:0}',
    '.ol-phd{gap:6px 10px;padding:6px 10px}.ol-phd .ol-pnav{margin:0;justify-content:flex-start;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin}.ol-phd .ol-pnav button{padding:4px 9px;white-space:nowrap}.ol-phd .ol-pnav button small{display:inline;margin-left:4px}.ol-phd .ol-dates{margin-left:auto}.ol-phd .ol-dates small{font:700 11px ' + SAN + ';opacity:.65;align-self:center;margin-right:2px}.ol-go{white-space:nowrap}',
    '.ol-phd .ol-pnav>span{display:none}.ol-phd .ol-pnav button:not(.on) small{display:none}.ol-pmode .ol-pnav.bot{margin-top:10px}@container olv (max-width:1180px){.ol-phd .ol-pnav{order:3;flex:1 1 100%}}',
    '.ol-ppov .pp-box-ov{width:min(1360px,100%);max-height:calc(100vh - 24px);padding:10px 12px 14px;background:var(--panel,#121a26);border:1px solid var(--line,#333a45);border-radius:14px}.ol-ppov .tw-x{top:8px;right:8px;background:rgba(0,0,0,.55);color:#fff}.ol-ppov .ol-phd{padding-right:52px}',
    '.ol-hs{display:grid;gap:2px;margin:2px 0 4px}.ol-hs p{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:0!important;padding:2px 0;border-bottom:1px solid var(--uin32, #cdbf9f)}.ol-hs p span{font:800 14px ' + SAN + ';min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ol-hs p b{font:900 30px/1 var(--hf,' + SER + ')}.ol-hs p.us span{color:var(--a,var(--uic1_8_1, #8b1a1a))}.ol-heroscore .ol-hs p.us span{color:var(--uic3_17_1, #f0c36a)}',
    '.ol-kpi{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;margin-bottom:6px}.ol-kpi>div{background:rgba(var(--uin11r, 42, 38, 31), .07);border-radius:6px;padding:6px 8px;min-width:0}.ol-kpi b{display:block;font:900 20px/1.1 var(--hf,' + SER + ');color:var(--uin9, #1c1a17)}.ol-kpi span{display:block;font:700 11px ' + SAN + ';color:var(--uin18, #5a5144);margin-top:2px}',
    '.ol-frm{display:flex;align-items:center;gap:3px;margin:2px 0 6px}.ol-frm i{font:900 11px/22px ' + SAN + ';font-style:normal;width:22px;text-align:center;border-radius:4px;color:#fff;background:var(--uin24, #8a8170)}.ol-frm i.rW{background:var(--uic5_10_1, #1f7a3a)}.ol-frm i.rL{background:var(--uic1_10_2, #b3261e)}.ol-frm small{font:700 11px ' + SAN + ';color:var(--uin18, #5a5144);margin-left:6px}',
    '.ol-nextm,.ol-potd{margin-top:10px;padding:8px 10px;border-radius:6px;background:var(--uin9, #1c1a17);color:var(--uin38, #f3eee2)}.ol-nextm small,.ol-potd small{display:block;font:900 10.5px ' + SAN + ';letter-spacing:.1em;color:var(--uic3_16_1, #f0b429)}.ol-nextm b{display:block;font:800 14px ' + SAN + ';margin-top:2px}.ol-nextm span{display:block;font:600 12px ' + SAN + ';opacity:.8}',
    '.ol-potd{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);border:2px solid var(--uin9, #1c1a17)}.ol-potd small{grid-column:1/-1;color:var(--a,var(--uic1_8_1, #8b1a1a))}.ol-potd b{font:900 15px ' + SAN + ';min-width:0}.ol-potd b i{font:700 11px ' + SAN + ';font-style:normal;color:var(--uin18, #5a5144)}.ol-potd em{font:900 26px/1 var(--hf,' + SER + ');font-style:normal;color:var(--a,var(--uic1_8_1, #8b1a1a))}',
    '.ol-extra.ol-gold{background:linear-gradient(90deg,var(--uic3_13_1, #b8860b),var(--uic3_17_1, #f0c75e) 55%,var(--uic3_13_1, #b8860b));color:var(--uin9, #1c1a17)}.ol-extra.ol-gold b{color:var(--uin9, #1c1a17)}',
    '.ol-ip2.nodc p:first-child::first-letter{font:inherit;float:none;margin:0;padding:0}',
    '.ol-irt tr.ol-sub td:first-child b{opacity:.8}.ch6-pp.olp .ch6-go{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.ch6-pp.olp .ch6-go>*{margin:0!important}@media (max-width:1100px){.ch6-pp.olp .ch6-go{grid-template-columns:repeat(2,minmax(0,1fr))}}@container olp (min-width:520px) and (max-width:880px){.ol-s-daily .ol-side{column-count:2;column-gap:20px}.ol-s-daily .ol-side>*{break-inside:avoid}.ol-s-daily .ol-side>h5{margin-top:0}}.ol-irt td small{font-weight:600;color:var(--uin20, #6b6151)}',
    '.ol-shape{margin:10px 0 4px;font:600 12.5px ' + SAN + ';color:var(--uin11, #2b241c)}.ol-shape *{max-width:100%}',
    '.ol-golink{border:0;background:none;padding:0;font:inherit;color:var(--a,var(--uic1_8_1, #8b1a1a));text-decoration:underline;cursor:pointer}',
    '.ol-guess{margin:8px 0 0!important;font:700 13px ' + SAN + '}.ol-guess b{color:var(--a,var(--uic1_8_1, #8b1a1a))}.ol-guess small{display:block;font:600 11px ' + SAN + ';color:var(--uin20, #6b6151)}',
    '.ol-sorry{margin-top:10px;padding:6px 10px;border:1px dashed var(--uin20, #6b6151);font:600 12px/1.5 ' + SAN + ';color:var(--uin13, #3c342a)}.ol-sorry b{background:var(--uin9, #1c1a17);color:#fff;padding:0 6px;margin-right:6px}',
    '.ol-oth{margin-top:14px;border-top:4px double var(--uin9, #1c1a17);padding-top:8px}.ol-oth h5{display:flex;align-items:center;gap:10px;margin-bottom:6px}.ol-oth h5 b{font:900 13px ' + SAN + ';letter-spacing:.04em;flex:1}.ol-oth h5 button{border:0;background:none;font:800 12px ' + SAN + ';color:var(--a,var(--uic1_8_1, #8b1a1a));cursor:pointer}',
    '.ol-oth>div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.ol-oth>div>button{text-align:left;border:0;border-radius:6px;padding:6px 8px;cursor:pointer;min-width:0;min-height:58px}.ol-oth>div>button i{display:block;font:900 10.5px ' + SAN + ';font-style:normal;letter-spacing:.06em;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-oth>div>button span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font:800 12.5px/1.35 ' + SAN + '}.ol-oth>div>button:hover{filter:brightness(1.06);outline:2px solid var(--uin9, #1c1a17)}',
    '@container olp (max-width:600px){.ol-oth>div{grid-template-columns:repeat(2,minmax(0,1fr))}.ol-kpi{grid-template-columns:1fr 1fr}}',
    '.ol-sheet .ol-ppcol .pp-cols{display:block;column-count:1}.ol-sheet .ol-ppcol .pp-body{column-count:2;column-gap:22px;column-rule:1px solid #cdbf9f}.ol-sheet .ol-ppcol .pp-body blockquote{break-inside:avoid}@container olp (max-width:600px){.ol-sheet .ol-ppcol .pp-body{column-count:1}}'+
    '.ol-sheet .ol-pp .card.aicolumn{background:var(--uin38, #f6f0e1)!important;color:var(--uin10, #24211c)!important;border:1px solid var(--uin32, #cdbf9f)!important;box-shadow:none!important;margin:0}.ol-sheet .ol-pp .card.aicolumn h3{color:var(--uin9, #1c1a17)!important;background:none!important;border:0!important;box-shadow:none!important;padding-left:0!important;padding-right:0!important;font-family:' + SER + '}.ol-sheet .ol-pp .card.aicolumn h3 small{color:var(--uin20, #6b6151);margin-left:8px;font:600 12px ' + SAN + '}.ol-sheet .ol-pp .card.aicolumn p,.ol-sheet .ol-pp .card.aicolumn blockquote{color:var(--uin11, #2b241c)}.ol-sheet .ol-pp .ai-piece{margin-bottom:12px}.ol-sheet .ol-pp .ai-piece>span{color:var(--a,var(--uic1_8_1, #8b1a1a))!important;font:800 11.5px ' + SAN + ';opacity:1}.ol-sheet .ol-pp .ai-piece>em{color:var(--uic3_9_1, #6b4e00)!important;font:800 12px ' + SAN + ';font-style:normal}.ol-sheet .ol-pp .ai-piece>b{color:var(--uin9, #1c1a17)}.ol-sheet .ol-pp .ai-piece>p{color:var(--uin11, #2b241c)}.ol-pp .ai-piece>p{font-size:15px;line-height:1.78;max-width:40em;margin:0 0 .85em;word-break:keep-all;overflow-wrap:anywhere}.ol-pp .ai-piece>p:last-of-type{margin-bottom:0}.ol-pp .ai-piece>b{max-width:40em}.ol-sheet .ol-pp.paper{background:none;border:0;box-shadow:none;padding:0;margin:0 0 10px;zoom:1;color:#24211c}.ol-sheet .ol-pp.paper p{font-size:14px}.ol-sheet .ol-pp.paper h2{font-family:' + SER + '}.ol-sheet .ol-pp .pp-mast{display:none}',
    '.ol-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}.ol-two>.ol-pp+.ol-pp{border-left:1px solid var(--uin30, #b9ab8c);padding-left:14px}@container olp (max-width:600px){.ol-two{grid-template-columns:1fr}.ol-two>.ol-pp+.ol-pp{border-left:0;padding-left:0}}',
    '.ol-chant{margin:10px 0;padding:10px 14px;background:var(--uin9, #1c1a17);color:var(--uin38, #f3eee2);border-radius:6px}.ol-chant small{display:block;font:900 11px ' + SAN + ';color:var(--uic3_16_1, #f0b429);margin-bottom:4px}.ol-chant small i{font-style:normal;opacity:.7;margin-left:6px}.ol-chant p{margin:0!important;font:600 14px/1.6 ' + SER + ';color:var(--uin38, #f3eee2)!important}',
    '.ol-scene{margin:14px 0 4px;padding:12px 14px;border-radius:12px;background:var(--panel,var(--uin10, #1b1f27));color:var(--ink,var(--uin37, #e8eaed));border:1px solid var(--line,var(--uin14, #333a45))}.ol-scene h4{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 8px}.ol-scene h4 b{font:900 15px ' + SAN + '}.ol-scene h4 small{font:600 12px ' + SAN + ';opacity:.7}',
    ':where(.ol-scene>div>p),:where(.ol-oth>div>button){background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17)}.ol-s-daily .ol-side .ol-nextm{break-before:column}.ol-scene>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px}.ol-scene p{margin:0;padding:7px 10px;border-radius:7px;min-width:0}.ol-scene p i{display:block;font:900 12px ' + SAN + ';font-style:normal;letter-spacing:.06em;opacity:.8}.ol-scene p span{display:block;font:700 13px/1.4 ' + SAN + '}',
    '.ol-pb .pb-l{display:grid;gap:4px;max-width:900px}:where(.ol-pb .pb-l>div){background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17)}.ol-pb .pb-l>div{display:grid;grid-template-columns:24px minmax(0,1.3fr) minmax(80px,1fr) auto auto;align-items:center;gap:10px;padding:5px 10px;border-radius:7px}.ol-pb .pb-l em{font:900 14px ' + SAN + ';font-style:normal}.ol-pb .pb-l b{font:800 13px ' + SAN + ';min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ol-pb .pb-l b small{font-weight:600;opacity:.75}',
    '.ol-pb .bar{height:8px;border-radius:4px;background:rgba(0,0,0,.18);overflow:hidden}.ol-pb .bar i{display:block;height:100%;background:currentColor;opacity:.8}.ol-pb strong{font:900 13px ' + SAN + ';white-space:nowrap}.ol-pb .pb-l small{font:700 11px ' + SAN + ';opacity:.75;white-space:nowrap}.ol-pb .pb-l{max-width:900px}.ol-pb .pb-l>div.last{outline:2px dashed currentColor;outline-offset:-2px}.ol-pb .pb-f,.ol-book .empty{font:600 12px ' + SAN + ';opacity:.75;margin:6px 0 0}',
    '.ol-bt{display:flex;gap:4px}.ol-bt button.on{background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);border-color:var(--uin37, #ebe2cd)}',
    '.cal-m{margin-top:6px}.cal-m h5{font:900 12px ' + SAN + ';opacity:.7;margin:0 0 4px}.cal-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px}.cal-c{display:flex;flex-direction:column;gap:3px;padding:7px 9px;border-radius:7px;background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);border-left:5px solid var(--uin24, #8a8170);min-width:0}.cal-c.rW{border-left-color:var(--uic5_10_1, #1f7a3a)}.cal-c.rL{border-left-color:var(--uic1_10_2, #b3261e)}.cal-c.best{box-shadow:0 0 0 2px var(--uic3_16_1, #f0b429)}',
    '.cal-c small{font:700 11px ' + SAN + ';color:var(--uin18, #5a5144)}.cal-c b{font:900 13.5px/1.3 ' + SER + ';display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.cal-c span{display:flex;gap:4px;margin-top:auto}.cal-c span button{font:800 11px ' + SAN + ';padding:2px 7px;border-radius:5px;border:1px solid var(--uin30, #b9ab8c);background:transparent;color:var(--uin9, #1c1a17);cursor:pointer}',
    // col-one-v1: the 1면 report with subheads, its jump to 2면, the 5면 column; fable-608 fixes
    '.ol-rep h4.ol-rh{break-after:avoid;margin:12px 0 4px;padding-top:6px;border-top:1px solid var(--uin32, #cdbf9f);font:900 12.5px ' + SAN + ';letter-spacing:.04em;color:var(--a,var(--uic1_8_1, #8b1a1a))}',
    '.ol-rep>p,.ol-rep2>p{margin:0 0 8px;font:500 15px/1.72 ' + SER + ';color:var(--uin10, #24211c);word-break:keep-all}',
    '.ol-body.ol-rep>p.ol-dc{font-size:15.5px}',
    '.ol-rep p.ol-jump{break-inside:avoid;margin:10px 0 0;padding:6px 0 0;border-top:2px solid var(--uin9, #1c1a17);font:800 12px ' + SAN + ';color:var(--uic3_9_1, #6b4e00);text-align:right}',
    '.ol-rep2{margin:4px 0 14px;columns:2 340px;column-gap:28px;column-rule:1px solid var(--uin34, #d9ccae)}',
    '.ol-rep2 p.ol-cont{margin:0 0 2px;font:800 11px ' + SAN + ';letter-spacing:.08em;color:var(--uin24, #8a7b60);text-align:left}',
    '.ol-rep2 h4.ol-rh:first-of-type{border-top:0;margin-top:2px;padding-top:0}',
    '.ol-pq2{break-inside:avoid;margin:10px 0 6px;padding:10px 12px;border-left:4px solid var(--a,var(--uic1_8_1, #8b1a1a));background:var(--uin37, #efe5cf);font:700 15.5px/1.5 ' + SER + ';color:var(--uin9, #1c1a17)}.ol-pq2 cite{display:block;margin-top:4px;font:700 11.5px ' + SAN + ';font-style:normal;color:var(--uin20, #6b6151)}',
    '.ol-col6{min-width:0}.ol-col6 .ol-ck{display:inline-block;font:900 11px ' + SAN + ';letter-spacing:.1em;color:var(--uin37, #efe7d6);background:var(--uin9, #1c1a17);padding:3px 8px}',
    '.ol-col6 h2{margin:8px 0 4px;font:900 27px/1.25 ' + SER + ';color:var(--uin9, #1c1a17);word-break:keep-all}',
    '.ol-col6 .ol-cdek{margin:0 0 10px;font:600 15.5px/1.5 ' + SER + ';font-style:italic;color:var(--uin15, #4a4033)}',
    '.ol-c5x{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin:14px 0 4px}.ol-c5x>div{border:1px solid var(--uin9, #1c1a17);border-top-width:3px;padding:9px 11px;background:rgba(255,255,255,.35);min-width:0}.ol-c5x small{display:block;font:700 11px ' + SAN + ';letter-spacing:.04em;color:var(--uin12, #8f2a22);margin-bottom:3px}.ol-c5x b{display:block;font:700 15px/1.4 ' + SER + ';color:var(--uin9, #1c1a17)}.ol-c5x span{display:block;font:500 12px/1.5 ' + SAN + ';color:var(--uin15, #4a4036);margin-top:3px}.ol-c5t{display:block;height:7px;background:rgba(0,0,0,.12);margin:6px 0 2px}.ol-c5t em{display:block;height:100%;background:linear-gradient(90deg,#3b6ea5,#d9a441,#b3372b)}',
    '.ol-col6 .ol-cby{display:flex;align-items:center;gap:8px;margin:0 0 12px;padding-bottom:8px;border-bottom:2px solid var(--uin9, #1c1a17);font:600 12.5px ' + SAN + ';color:var(--uin15, #4a4033)}.ol-col6 .ol-cby b{color:var(--uin9, #1c1a17);margin-right:4px}',
    '.ol-cbody{columns:2 230px;column-gap:24px;column-rule:1px solid var(--uin34, #d9ccae)}',
    '.ol-cbody p{margin:0 0 10px;font:500 15px/1.75 ' + SER + ';color:var(--uin10, #24211c);word-break:keep-all}',
    '.ol-rx{display:flex;flex-wrap:wrap;align-items:flex-start;gap:14px 20px}.ol-gx{display:flex;flex-wrap:wrap;align-items:flex-start;gap:14px 22px}.ol-gxl{flex:1 1 260px;min-width:0}.ol-gx .ol-xi2{flex:0 1 250px;min-width:220px;margin-top:6px;padding-top:0;border-top:0}.ol-rx.ol-rxw .ol-rxl{flex:1 1 100%}.ol-rx.ol-rxw .ol-irt td:nth-child(1){width:44px}.ol-rx.ol-rxw .ol-irt td:nth-child(2){width:210px;white-space:nowrap;text-overflow:ellipsis}.ol-rx.ol-rxw .ol-irt td:nth-child(3){font-size:13px;line-height:1.45;padding-left:10px}.ol-rx.ol-rxw .ol-irt tr.ol-subh td{font:800 11.5px/1.2 ' + SAN + ';color:var(--uin20, #6b6151);letter-spacing:.04em;padding:12px 4px 5px;border-bottom:1px solid var(--uin30, #b9ad97);text-align:left;display:table-cell}.ol-rxl{flex:1 1 300px;min-width:0}.ol-rx .ol-xi2{flex:0 1 250px;min-width:220px;margin-top:0;padding-top:0;border-top:0}.ol-rxl .ol-irt{table-layout:fixed;width:100%}.ol-rxl .ol-irt td{white-space:normal;overflow:hidden;vertical-align:top}.ol-rxl .ol-irt td:nth-child(1){width:40px}.ol-rxl .ol-irt td:nth-child(2){width:48%}.ol-rxl .ol-irt td:nth-child(3){font-size:12.5px;line-height:1.35}',
    '.ol-col6 .ol-cst{margin:-4px 0 10px;font:800 12.5px ' + SAN + ';color:var(--uin9, #1c1a17);letter-spacing:.02em}',
    '.ol-rxl .ol-irt.ol-irt4 td.p{width:50px;font:800 11.5px ' + SAN + ';color:var(--uin20, #6b6151);letter-spacing:.02em;white-space:nowrap}.ol-rx.ol-rxw .ol-irt.ol-irt4 td.n,.ol-rxl .ol-irt.ol-irt4 td.n{width:32%;font-size:13.5px;line-height:1.35;padding-left:0;white-space:nowrap;text-overflow:ellipsis}.ol-rx.ol-rxw .ol-irt.ol-irt4 td.r,.ol-rxl .ol-irt.ol-irt4 td.r{width:48px;text-align:right;padding:5px 12px 5px 4px;font-size:13px}.ol-irt.ol-irt4 td.r b{font:900 16px ' + SAN + ';color:var(--a);white-space:nowrap}.ol-irt.ol-irt4 tr.ol-sub td.r b{opacity:.8}.ol-rx.ol-rxw .ol-irt.ol-irt4 td.l,.ol-rxl .ol-irt.ol-irt4 td.l{text-align:left;font-weight:600;font-size:12.5px;line-height:1.4;color:var(--uin14, #3d372e);padding-left:0}.ol-coljump{text-align:right;margin:10px 0 0}',
    '.ofplus.ofin{margin:0 0 6px;max-width:none;color:inherit}.ofplus.ofin .p3d{max-width:none;padding:0 4px;background:transparent}.ofplus.ofin .of-warn{margin:6px 0 0}',
    '.ol-lg6{margin-top:16px;padding-top:4px;border-top:3px double var(--uin9, #1c1a17)}.ol-lg6 .ol-it{font-size:13px}',
    '.ol-cbody p.ol-dc::first-letter{float:left;font:900 46px/.9 ' + SER + ';margin:4px 6px 0 0;color:var(--a,var(--uic1_8_1, #8b1a1a))}',
    '.ol-cpull{break-inside:avoid;margin:6px 0 14px;padding:10px 0;border-top:3px solid var(--uin9, #1c1a17);border-bottom:1px solid var(--uin9, #1c1a17);font:800 19px/1.4 ' + SER + ';color:var(--uin9, #1c1a17);text-align:center}',
    '.ol-col6 .ol-cnote{margin:6px 0 0;font:500 11.5px/1.5 ' + SAN + ';color:var(--uin22, #7a6d57)}',
    '.ol-nbox{display:grid;gap:0;margin:0 0 14px}.ol-nbox p{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0;padding:6px 0;border-bottom:1px solid var(--uin34, #d9ccae);font:600 13.5px ' + SAN + ';color:var(--uin15, #4a4033)}.ol-nbox b{color:var(--uin9, #1c1a17);font-weight:800}.ol-nbox small{color:var(--uin22, #7a6d57);font-weight:600}',
    '.ol-nfm{display:inline-flex;gap:3px}.ol-nfm i{display:inline-grid;place-items:center;width:20px;height:20px;font:800 11px ' + SAN + ';font-style:normal;color:#fff;background:var(--uin24, #8a8172)}.ol-nfm i.rW{background:var(--uic5_10_1, #2f7a43)}.ol-nfm i.rL{background:var(--uic1_10_1, #a8322a)}',
    '.ol-heroscore .ol-hs p.us span{color:var(--uic3_17_1, #f2c35b)}.ol-heroscore .ol-hs p span{color:var(--uin37, #efe7d6)}',
    '.ol-sheet .ol-pp .card.aicolumn h3{background:none!important;background-image:none!important;color:var(--uin9, #1c1a17)!important;border:0!important;box-shadow:none!important;padding:0 0 6px!important;margin:0 0 8px!important;font:900 19px/1.35 ' + SER + '!important;text-shadow:none!important}.ol-sheet .ol-pp .card.aicolumn h3::before,.ol-sheet .ol-pp .card.aicolumn h3::after{display:none!important}.ol-sheet .ol-pp .card.aicolumn h3 small{display:block;margin:2px 0 0!important;color:var(--uin20, #6b6151)!important}',
    '.ol-two.ol-two6{grid-template-columns:minmax(0,3fr) minmax(0,2fr)}@container olp (max-width:760px){.ol-two.ol-two6{grid-template-columns:1fr}}',
    '.ol-toon2 .ol-tkick{font:800 11px ' + SAN + ';letter-spacing:.14em;color:var(--a,var(--uic1_8_1, #8b1a1a));text-transform:uppercase}.ol-toon2 .ol-tkick i{font-style:normal;padding:0 5px;border:1px solid currentColor;border-radius:3px;font-size:10px;letter-spacing:0}',
    '.ol-toon2 h3{margin:2px 0 8px;font:900 22px/1.25 ' + SER + ';color:var(--uin9, #1c1a17)}',
    '.ol-tfig{position:relative;margin:0;aspect-ratio:560/313;background:var(--uin37, #efe6d2) repeating-linear-gradient(135deg,transparent 0 9px,rgba(var(--uin13r, 60, 48, 30), .05) 9px 10px);border:2px solid var(--uin9, #1c1a17);box-shadow:3px 3px 0 rgba(var(--uin9r, 28, 26, 23), .18);overflow:hidden}',
    '.ol-tfig img{display:block;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .25s}.ol-tfig.on img{opacity:1}.ol-tfig.no{display:none}',
    '.ol-ttag{position:absolute;left:10px;top:10px;max-width:60%;padding:4px 9px 3px;background:var(--uin39, #fbf6ea);border:1.5px solid var(--uin9, #1c1a17);box-shadow:2px 2px 0 var(--uic1_8_1, #8b1a1a);font:800 13px/1.2 ' + SER + ';color:var(--uin9, #1c1a17);transform:rotate(-2deg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ol-tcap{margin:10px 2px 4px;font:600 15px/1.55 ' + SER + ';color:var(--uin11, #2a241b);text-align:center}.ol-tcap span{display:block;color:var(--uin17, #5a4e3c)}.ol-tcap b{display:block;margin-top:2px;font-weight:900;color:var(--uin9, #1c1a17)}.ol-tcap.ol-tai{font-weight:700}',
    '.ol-tby{display:block;text-align:right;font:500 11px ' + SAN + ';color:var(--uin22, #7a6d57)}',
    // One readable page for the six-page Daily. All rules stay inside .ol-read.
    ".ol-view.ol-read{--paper:#eee8d9;--inkprint:#201d18;--subprint:#554b3d;--redprint:#942e28;--ruleprint:#cfc3ab;--newsfont:\"Yagobi Paper Serif\",Batang,\"Noto Serif KR\",serif;--readfont:Pretendard,\"Malgun Gothic\",sans-serif;max-width:1240px;margin-inline:auto}",
    ".ol-view.ol-read .ol-phd{display:flex;justify-content:center;gap:6px 10px;background:transparent;border:0;padding-block:3px;margin:0 auto 10px}",
    ".ol-view.ol-read .ol-phd .ol-dates{margin:0;align-items:center;justify-content:center}",
    ".ol-read .ol-phd :is(button,small),.ol-read .ol-phd .ol-dates i{font-size:13px;opacity:1}",
    ".ol-read .ol-phd .ol-dates i.rW{color:#8fdfa4}.ol-read .ol-phd .ol-dates i.rL{color:#ffaba4}.ol-read .ol-phd .ol-dates button.on i.rL{color:#92231b}.ol-read .ol-phd .ol-dates button.on i.rW{color:#125628}",
    ".ol-read .ol-tabs,.ol-read .ol-spread{width:min(100%,792px);margin:0 auto;min-width:0}",
    ".ol-read .ol-tabs{display:grid;grid-template-columns:repeat(6,minmax(0,1fr)) auto;align-items:stretch;gap:6px;margin-block:8px 12px;scroll-margin-top:12px}",
    ".ol-read .ol-tabs button{display:grid;gap:1px;align-content:center;text-align:center;font:800 16px/1.35 var(--readfont);color:#fff9ec;background:#302c26;border:1px solid #494339;border-radius:6px;padding:7px 6px;cursor:pointer;min-width:0}",
    ".ol-read .ol-tabs button span{font-size:14px;font-weight:600;white-space:normal;word-break:keep-all;color:#e3dbca}",
    ".ol-read .ol-tabs button.on{background:var(--paper);border-color:var(--paper);color:var(--inkprint);box-shadow:inset 0 -4px var(--redprint)}",
    ".ol-read .ol-tabs button.on span{font-weight:800;color:var(--redprint)}",
    ".ol-read .ol-tabs button:hover{border-color:#fcdfaa}.ol-read .ol-tabs button:focus-visible{outline:2px solid #eabb61;outline-offset:2px}",
    ".ol-read .ol-reading-mode{display:grid;gap:3px;align-content:center;text-align:center;margin-left:10px}",
    ".ol-read .ol-reading-mode button{display:flex;justify-content:center;align-items:center;gap:7px;font-size:14px;line-height:1.4;padding:6px 11px}",
    ".ol-read .ol-reading-mode button i{width:16px;height:13px;border:1.5px solid;border-radius:2px;display:inline-grid;justify-content:center}",
    ".ol-read.ol-single .ol-reading-mode i::before{content:\"\";border-left:1px solid}",
    ".ol-read .ol-reading-mode small{font:600 13px/1.4 var(--readfont);color:#dfd6c4}",
    ".ol-read .ol-spread{grid-template-columns:minmax(0,1fr);gap:16px;align-items:start}",
    ".ol-read.ol-pair .ol-spread,.ol-read.ol-pair .ol-tabs{width:100%}",
    ".ol-read.ol-pair .ol-spread{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}",
    ".ol-read.ol-pair .ol-numbers{grid-column:1/-1;width:min(100%,792px);margin:auto}",
    ".ol-read .ol-spread>.ol-sheet,.ol-read .ol-numbers{box-sizing:border-box;min-width:0;margin:0;zoom:1;padding:24px 34px 22px;clip-path:none;background:var(--paper);color:var(--inkprint);box-shadow:none!important;word-break:keep-all;overflow-wrap:anywhere;letter-spacing:0}",
    ".ol-read .ol-spread>.ol-sheet{font:500 17px/1.78 var(--readfont);--a:var(--redprint);--rule:var(--inkprint);--uin22:var(--subprint);--uin20:var(--subprint);--uin9:var(--inkprint);--uin10:var(--inkprint);--uin11:var(--inkprint);--uin18:var(--subprint)}",
    ".ol-read .ol-sheet::after{display:none}",
    ".ol-read.ol-pair .ol-sheet{padding-inline:clamp(16px,2cqw,30px)}",
    ".ol-read .ol-spread>.ol-numbers{padding:20px 22px 22px}",
    ".ol-read .ol-spread>.ol-sheet:only-child{grid-column:1/-1;width:min(100%,792px);justify-self:center}",
    "@media (min-width:1500px){@container olv (min-width:1040px){.ol-single .ol-tabs,.ol-single .ol-spread{width:100%}.ol-single .ol-spread.ol-with-numbers{grid-template-columns:minmax(0,792px) minmax(340px,1fr);gap:24px}.ol-single .ol-spread>.ol-numbers{position:sticky;top:10px;max-height:calc(100vh - 78px);overflow-y:auto;scrollbar-width:thin;scrollbar-color:#9e9079 transparent}}}",
    "@container olv (max-width:948px){.ol-read.ol-pair .ol-spread{grid-template-columns:minmax(0,1fr);max-width:792px}}",
    "@container olv (max-width:730px){.ol-read .ol-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}.ol-read .ol-reading-mode{grid-column:1/-1;display:flex;align-items:center;justify-content:flex-end;gap:12px}.ol-read .ol-spread>.ol-sheet{padding:20px 4cqw}.ol-read .ol-spread>.ol-numbers{padding:18px 3cqw}}",
    ".ol-read .ol-sheet .ol-in,.ol-read .ol-sheet .ol-daily{--a:var(--redprint);--rule:var(--inkprint);--hf:var(--newsfont);color:var(--inkprint)}",
    ".ol-read .ol-sheet :is(h1,h2,b,p){text-shadow:none}",
    ".ol-read .ol-sheet .ol-folio{display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px;color:var(--subprint);font:600 13px/1.5 var(--readfont);letter-spacing:0;border-bottom:1px solid #ac9d83;padding:0 0 8px;margin-bottom:15px}",
    ".ol-read .ol-sheet .ol-folio span:last-child{font-weight:800;color:var(--redprint)}",
    ".ol-read .ol-sheet .ol-folio button{color:var(--redprint);font:700 13px/1.45 var(--readfont)}",
    ".ol-read .ol-sheet .ol-foot{font:500 13px/1.65 var(--readfont);color:var(--subprint);padding-top:9px;margin-top:22px;border-color:var(--ruleprint)}",
    ".ol-read .ol-sheet .ol-end{display:flex;justify-content:flex-end;margin-top:14px}",
    ".ol-read .ol-end button{font:800 16px/1.5 var(--readfont);color:var(--redprint);background:transparent;border:0;padding:7px 0 7px 10px;cursor:pointer}",
    ".ol-read .ol-end button:hover,.ol-read .ol-end button:focus-visible{text-decoration:underline;text-underline-offset:4px}",
    ".ol-read .ol-sheet :is(.ol-ih,.ol-rh,.paper .pp-h){display:flex;gap:2px 10px;align-items:baseline;flex-wrap:wrap;margin:24px 0 9px;padding:9px 0 0;border-top:2px solid var(--inkprint);letter-spacing:0;color:var(--inkprint);font:900 19px/1.45 var(--readfont)}",
    ".ol-read .ol-sheet :is(.ol-ih,.ol-rh) b{font:900 19px/1.45 var(--readfont);color:var(--inkprint)}",
    ".ol-read .ol-sheet :is(.ol-ih,.ol-rh,.paper .pp-h) small{margin:0;font:600 13px/1.55 var(--readfont);color:var(--subprint);opacity:1;letter-spacing:0}",
    ".ol-read .ol-sheet :is(.ol-ikick,.ol-iby,.ol-kicker,.ol-ck,.ol-tkick,.ol-tby,.ol-sm,.ol-note,.ol-sorry,.ol-cby,.ol-cnote,.pp-kick,.pp-by,.ol-guess small,.ol-quiz h5 small,.ol-extra i,.ol-adpt span,.ol-nexti small,.ol-nexti span){font-size:13.5px;line-height:1.6;opacity:1}",
    ".ol-read .ol-sheet .ol-ikick{font:800 14px/1.45 var(--readfont);letter-spacing:0;border:0;margin:0 0 8px}",
    ".ol-read .ol-sheet :is(.ol-ip2,.ol-body,.ol-rep,.ol-rep2,.ol-aip,.ol-pp.paper,.ol-icol,.ol-cbody,.ofplus.ofin,.ol-chant) p,.ol-read .ol-sheet :is(.ol-ip,.ol-tcap){font:500 17px/1.78 var(--newsfont);letter-spacing:0;max-width:none;margin:0 0 14px;color:var(--inkprint);word-break:keep-all;overflow-wrap:anywhere;text-align:start}",
    ".ol-read .ol-sheet :is(.ol-pp.paper,.ol-cbody,.ofplus.ofin) p:last-child{margin-bottom:0}",
    ".ol-read .ol-sheet :is(.pp-body .pp-lead,.pp-body .pp-end,.ol-cbody .ol-dc,.p3d-column p:first-child){font-weight:700}",
    ".ol-read .ol-sheet .ol-it th{font-size:13px;color:var(--subprint)}",
    ".ol-read .ol-oth h5 b{font-size:18px}.ol-read .ol-oth h5 button{font-size:13px}",
    ".ol-read .ol-oth>div>button{background:#e6decd;color:var(--inkprint);border:1px solid #d4c7ad;border-radius:2px;padding:9px;letter-spacing:0}",
    ".ol-read .ol-oth>div>button :is(i,span){display:block;white-space:normal;overflow:visible;font-size:14px;line-height:1.55;opacity:1;text-overflow:clip;overflow-wrap:anywhere}",
    ".ol-read .ol-oth>div>button i{font-size:13px;color:var(--redprint);letter-spacing:0}",
    ".ol-read .ol-sheet .ol-note{color:var(--subprint)}",
    ".ol-read .ol-sheet .ol-ilist>div{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;font-size:15px;line-height:1.6;padding:7px 0}",
    ".ol-read .ol-sheet .ol-ilist>div :is(b,span,em){white-space:normal;overflow:visible;font-size:15px;word-break:keep-all}",
    ".ol-read .ol-sheet .ol-nfm i{background:#645c4e;font-size:13px}.ol-read .ol-sheet .ol-nfm .rW{background:#245b3c}.ol-read .ol-sheet .ol-nfm .rL{background:var(--redprint)}",
    ".ol-read .ol-nbox :is(p,small){font-size:14px}",
    ".ol-read .ol-sheet .ol-pp.paper{color:var(--inkprint);letter-spacing:0;overflow:visible;line-height:1.55}",
    ".ol-read .ol-sheet .ol-pp .ai-piece{margin:8px 0 20px;line-height:1.6}",
    ".ol-read .ol-sheet .ol-pp .ai-piece>:is(span,em){font-size:14px;color:var(--redprint)!important}",
    ".ol-read .ol-sheet .ol-pp .ai-piece>b,.ol-read .ol-sheet .ol-pp .pp-tr h3{display:block;font:900 24px/1.45 var(--newsfont);color:var(--inkprint);margin:3px 0 10px;max-width:none}",
    ".ol-read .ol-sheet .paper :is(.pp-rumors,.pp-news,.pp-votes){display:block;columns:1}",
    ".ol-read .ol-sheet .paper :is(.pp-rumors,.pp-news,.pp-letters,.pp-votes)>div,.ol-read .ol-sheet .paper .pp-pundit{padding:13px 0;margin:0;background:none;border:none;border-bottom:1px solid var(--ruleprint);border-radius:0}",
    ".ol-read .ol-sheet .paper :is(.pp-rumors,.pp-news)>div :is(span,em){font:700 13px/1.5 var(--readfont);color:var(--redprint)}",
    ".ol-read .ol-sheet .paper :is(.pp-rumors,.pp-news)>div>b{display:block;font:800 19px/1.55 var(--readfont);margin:3px 0}",
    ".ol-read .ol-sheet .paper .pp-rumors .rel u{color:#786d59}",
    ".ol-read .ol-sheet .paper .pp-rumors em{color:var(--subprint)}",
    ".ol-read .ol-sheet .paper .pp-letters b,.ol-read .ol-sheet .paper .pp-letters em{font:600 15px/1.65 var(--readfont)}",
    ".ol-read .ol-sheet .paper .pp-letters em{color:var(--redprint)}",
    ".ol-read .ol-sheet .paper .pp-letters p{margin-bottom:6px}",
    ".ol-read .ol-sheet .paper .pp-studio{padding-top:0;margin-top:0}.ol-read .ol-sheet .pp-studio>.pp-h:first-child{margin-top:6px}",
    ".ol-read .ol-sheet .paper .pp-pundit{grid-template-columns:auto minmax(0,1fr)}",
    ".ol-read .ol-sheet .paper .pp-pundit b{font:800 17px/1.5 var(--readfont)}",
    ".ol-read .ol-sheet .paper .pp-pundit b em{font:600 13px/1.55 var(--readfont);color:var(--subprint)}",
    ".ol-read .ol-sheet .paper .pp-votes>div{padding-block:9px;font:500 17px/1.75 var(--newsfont)}",
    ".ol-read .ol-sheet .paper .pp-votes span b{font:800 15px/1.6 var(--readfont)}",
    ".ol-read .ol-sheet .paper :is(.pp-calls,.pp-grades) :is(span,small){font-size:13px;line-height:1.5;color:#493e32;white-space:normal;overflow:visible}",
    ".ol-read .ol-sheet .paper .pp-grades .gA b{color:#14592e}",
    ".ol-read .ol-sheet .paper .pp-grades :is(.gD,.gF) b{color:#8a2520}",
    ".ol-read .ol-sheet .ol-pp .card.aicolumn{padding:0!important;border:0!important;background:none!important}",
    ".ol-read .ol-sheet .ol-pp .card.aicolumn h3{font-size:23px!important;line-height:1.45!important}",
    ".ol-read .ol-sheet .ol-pp .card.aicolumn h3 small{font-size:14px!important;line-height:1.6}",
    ".ol-read .ol-sheet :is(.ol-cpull,.ol-pp blockquote){margin:14px 0 18px;padding:5px 16px;border:0;border-left:3px solid var(--redprint);font:700 19px/1.65 var(--newsfont);color:var(--inkprint);text-align:left}",
    ".ol-read .ol-sheet blockquote cite{font:600 14px/1.6 var(--readfont);color:var(--subprint)}",
    ".ol-read .ol-sheet :is(.ol-col6,.ol-ppcol,.ol-icol){margin:16px 0 0;padding:22px 0 0;border:0;border-top:3px double var(--inkprint)}",
    ".ol-read .ol-sheet .ol-col6 .ol-cdek{font:600 17px/1.75 var(--newsfont)}",
    ".ol-read .ol-sheet .ol-lg6{border:0;margin:0;padding:0}",
    ".ol-read .ol-sheet .ol-lg6 .ol-it{font-size:15px;line-height:1.5;font-variant-numeric:tabular-nums}",
    ".ol-read .ol-sheet .ol-lg6 .ol-it :is(td,th){padding:7px 8px;white-space:normal}",
    ".ol-read .ol-sheet .ol-lg6 .ol-it :is(td,th):nth-child(n+3){text-align:right}",
    ".ol-read .ol-sheet .ol-lg6 .ol-it tr.us td{background:var(--redprint);color:white}",
    ".ol-read .ol-sheet .ol-cbody,.ol-read .ol-sheet .ol-pp.paper .pp-cols .pp-body{display:block;columns:1}",
    ".ol-read .ol-sheet .ofplus.ofin,.ol-read .ol-sheet .ofplus.ofin :is(.p3d,.p3lg){background:none;padding:0;color:var(--inkprint);margin:0;font-size:17px}",
    ".ol-read .ol-sheet .ofplus.ofin .p3d-body{display:block;padding:16px 0 8px}",
    ".ol-read .ol-sheet .ofplus.ofin .p3d-body aside{border:none;padding:0}",
    ".ol-read .ol-sheet .ofplus.ofin .p3d-body figure{margin:20px auto 8px;width:min(100%,490px)}",
    ".ol-read .ol-sheet .ofplus.ofin .p3d-body figcaption{font:500 13px/1.5 var(--readfont);color:var(--subprint)}",
    ".ol-read .ol-sheet .ofplus.ofin .p3d-mast{padding-top:2px;font-size:13px}",
    ".ol-read .ol-sheet .ofplus.ofin .p3d-label{font-size:14px;color:var(--redprint)}",
    ".ol-read .ol-sheet .ofplus.ofin .p3lg header{margin:24px 0 12px;border:0;border-top:2px solid var(--inkprint);padding:10px 0 0}",
    ".ol-read .ol-sheet .ofplus.ofin .p3lg header b,.ol-read .ol-sheet .ofplus.ofin .p3lg h3{font:900 19px/1.4 var(--readfont);color:var(--inkprint)}",
    ".ol-read .ol-sheet .ofplus.ofin .p3lg-grid{padding:0}",
    ".ol-read .ol-sheet .ofplus.ofin :is(.of-links,.p3-brief,.p3-ai,.of-alert){background:none;padding:12px 0;font-size:14px;color:var(--subprint);border:0}",
    ".ol-read .ol-sheet .ofplus.ofin .of-links b{color:var(--inkprint)}",
    ".ol-read .ol-sheet .ofplus.ofin .s2-btn{font-size:14px;background:none;border:1px solid #a19783;color:var(--redprint);padding:5px 8px}",
    ".ol-read .ol-sheet .ofplus.ofin .s2-btn:hover{background:#fff9e9}",
    ".ol-read .ol-sheet .ol-two{display:block}.ol-read .ol-sheet .ol-two>.ol-pp+.ol-pp{border:0;padding:0}",
    ".ol-read .ol-sheet .ol-tfig .ol-ttag{white-space:normal;overflow:visible;max-width:90%;font-size:14px}",
    ".ol-read .ol-sheet .ol-tcap{text-align:center}.ol-read .ol-sheet .ol-chant{background:#25231f;color:#fff9ec;margin:20px 0;padding:16px 22px;border-radius:2px}",
    ".ol-read .ol-sheet .ol-chant :is(small,i){font-size:14px;color:#f6d393;opacity:1}",
    ".ol-read .ol-sheet .ol-chant p{font-size:17px;line-height:1.75;color:#fffaf0!important}",
    ".ol-read .ol-sheet .ol-quiz>div{font-size:15px;gap:6px 12px;flex-wrap:wrap}",
    ".ol-read .ol-sheet .ol-quiz>div span{font-size:14px;color:var(--subprint);opacity:1}",
    ".ol-read .ol-sheet .ol-quiz h5{font-size:18px}",
    ".ol-read .ol-sheet .ol-nexti p{font:600 17px/1.75 var(--newsfont)}",
    ".ol-read .ol-sheet .ol-nexti .ol-guess b{font-size:23px}",
    "@container olp (max-width:520px){.ol-read .ol-sheet .paper .pp-grades{grid-template-columns:repeat(2,minmax(0,1fr))}.ol-read .ol-sheet .paper .pp-calls{grid-template-columns:repeat(auto-fit,minmax(80px,1fr))}.ol-read .ol-oth>div{grid-template-columns:1fr}.ol-read .ol-sheet .ol-lg6 .ol-it :is(th,td){padding-inline:4px}}",
    ".ol-read .ol-spread>.ol-end{grid-column:1;display:flex;justify-content:flex-end;align-items:center;padding:8px 34px 18px;background:var(--paper);margin-top:-16px}",
    ".ol-read.ol-single .ol-sheet{padding-bottom:18px}",
    ".ol-read.ol-single .ol-spread:not(.ol-with-numbers){max-width:792px}",
    ".ol-read.ol-single .ol-numbers{margin-bottom:0}",
    "@media (min-width:1500px){@container olv (min-width:1040px){.ol-single .ol-spread.ol-with-numbers{row-gap:0;grid-template-rows:1fr max-content}.ol-single .ol-spread>.ol-numbers{grid-column:2;grid-row:1/3}.ol-single .ol-spread>.ol-sheet{align-self:stretch;padding-bottom:8px}.ol-single .ol-spread.ol-with-numbers>.ol-end{margin-top:0}}}",
    "@media (min-width:1500px) and (max-height:980px){.ol-single .ol-spread>.ol-numbers{padding-block:15px}.ol-single.ol-read .ol-numbers .ol-nrow{padding-block:2px}.ol-single.ol-read .ol-numbers .ol-nfacts h4{margin-top:10px}.ol-single.ol-read .ol-numbers .ol-field{padding-block:12px 10px;row-gap:4px}}",
    ".ol-read .ol-sheet .ol-tfig:not(.on),.ol-read .ol-alt-toon{display:none}",
    ".ol-read .ol-sheet .ol-tfig.on{display:block}.ol-read .ol-sheet .ol-tfig img{object-fit:contain}",
    ".ol-read .ol-sheet .ol-tfig.no:not(.on)~.ol-alt-toon{display:block;margin-top:16px;padding:0;background:none;box-shadow:none;border:0}",
    ".ol-read .ol-sheet .ol-alt-toon .pp-toon{max-width:560px;margin:12px auto 0}",
    ".ol-read .ol-sheet .ol-alt-toon .pp-toon p{text-align:center;font-size:17px;font-weight:600;line-height:1.78}",
    ".ol-read .ol-sheet .ol-alt-toon .pp-toon svg{display:block;max-width:100%;height:auto}",
    ".ol-read .ol-sheet .ol-toon2 :is(.ol-tkick,.ol-tkick i){font-size:14px}",
    ".ol-read .ol-sheet .ol-toon2 .ol-tcap{padding:12px 10px;background:#f7f1e5;border-left:3px solid var(--redprint);margin:12px 0}",
    ".ol-read .ol-sheet :is(.ol-body,.ol-rep2,.ol-pp.paper,.ol-cbody,.ofin) p,.ol-read .ol-sheet .ol-stand{text-shadow:.2px 0 currentColor}",
    ".ol-read .ol-sheet .ol-stand{font-family:var(--readfont);font-weight:600}",
    ".ol-read .ol-sheet .ol-folio .ol-scrapb.on{color:#291f12;background:#f4c974}",
    ".ol-read .ol-sheet .ol-pp.paper .pp-rumors .rel u{color:#665b4e}",
    ".ol-read .ol-sheet .ol-rxl .ol-irt4 th.l{text-align:left}",
    ".ol-read .ol-sheet .ol-ih,.ol-read .ol-sheet .ol-rh{font-size:19px}",
    ".ol-read .ol-row .ol-card :is(.nm,.nm .t,.hl,.ft,.ft span){min-width:0;height:auto;overflow:visible;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;font-size:13px;line-height:1.4;text-overflow:clip}",
    ".ol-read .ol-row .ol-card .hl{display:block;-webkit-line-clamp:unset}",
    ".ol-read .ol-row .ol-card .nm{flex-wrap:wrap;align-items:start}",
    ".ol-read .ol-row .ol-card .nm .t{flex:1}",
    ".ol-read .ol-row .ol-card :is(.nm u,.ft button),.ol-read .ol-vhead :is(small,button),.ol-read .ol-scene :is(small,i){font-size:13px;opacity:1}",
    ".ol-read .ol-vhead .ol-dates i{font-size:13px;opacity:1}",
    ".ol-read .ol-row .ol-card .ft button{height:22px;width:22px}",
    ".ol-read .ol-vhead :is(.ol-mode button,.ol-ordb,.ol-dates button){padding-inline:7px}",
    ".ol-read .ol-row .ol-c-chron .nm{color:#902c25}",
    ".ol-read .ol-row .ol-card .nm i{font-size:13px}",
    ".ol-read .ol-row .ol-card .nm i:empty{display:none}",
    ".ol-read .ol-row .ol-c-terrace .ft button,.ol-read .ol-row .ol-c-daily .ft button,.ol-read .ol-row .ol-c-chron .ft button{color:#291f12}",
    ".ol-read .ol-row .ol-card .nm .ol-xb{white-space:nowrap}",
    ".ol-read .ol-sheet .ol-extra{transform:none}",
    ".ol-read .ol-sheet .ol-pp .ai-piece>p{font:500 17px/1.78 var(--newsfont)}",
    ".ol-read .ol-vhead:not(.ol-phd){gap:6px 8px;padding:8px 10px}",
    ".ol-read .ol-vhead:not(.ol-phd) :is(.ol-ordb,.ol-dates button,.ol-mode button){padding-inline:5px}",
    ".ol-read .ol-vhead:not(.ol-phd) .ol-dates{gap:3px}",
    ".ol-read .ol-sheet .ol-ikick+.ol-pp>.pp-studio:first-child>.pp-h:first-child{margin-top:4px}",
    ".ol-read .ol-sheet .ol-pp.paper .pp-letters>div>em{font-weight:500}",
    ".ol-read .ol-sheet .ol-pp.paper .pp-letters>div>b{display:block}",
    ".ol-read .ol-sheet .ol-pp.paper .pp-trs h5{font-size:18px}",
    ".ol-read .ol-sheet .ol-pp.paper .pp-trs h5 small{font-size:13px}",
    ".ol-read .ol-sheet .ol-ads:empty{display:none}",
    ".ol-read .ol-sheet .ol-quiz>div>span{overflow-wrap:anywhere;white-space:normal}",
    ".ol-read .ol-sheet .ol-folio>span:first-child{min-width:0}",
    "@media (min-width:1500px) and (max-height:930px){.ol-read.ol-single .ol-numbers .ol-nrow{font-size:14px;line-height:1.4}.ol-read.ol-single .ol-numbers .ol-nfacts h4{margin-top:7px}.ol-read.ol-single .ol-numbers .ol-xi{margin-top:9px}.ol-read.ol-single .ol-numbers .ol-nfacts :is(h3,h4){padding-bottom:4px}}",
    ".ol-read .ol-result .ol-kicker{font-size:14px;line-height:1.45;font-weight:850;color:var(--redprint);letter-spacing:.015em;margin:0 0 6px}",
    ".ol-read .ol-result h2,.ol-read .ol-pg1 h2.ol-ihd{font-size:clamp(27px,4.8cqw,35px);line-height:1.32;letter-spacing:-.036em;text-wrap:balance;overflow-wrap:anywhere;word-break:keep-all;margin:0 0 8px}",
    ".ol-read .ol-pg1 h2.ol-ihd{font-size:clamp(25px,4.2cqw,30px)}",
    ".ol-read .ol-result .ol-stand{margin:0 0 15px!important;color:var(--subprint);font-size:17px;line-height:1.65;word-break:keep-all;overflow-wrap:anywhere}",
    ".ol-read .ol-resultbar{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:12px;padding:13px clamp(12px,3cqw,22px);background:#201c18;color:#fffdf5;font-size:17px;font-weight:800;line-height:1.45;word-break:keep-all;overflow-wrap:anywhere}",
    ".ol-read .ol-resultbar span:last-child{text-align:right}",
    ".ol-read .ol-resultbar strong{font-size:clamp(26px,4.8cqw,35px);font-weight:900;line-height:1.2;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".ol-read .ol-result .ol-goalnote{display:block;color:var(--subprint);font-size:13px;line-height:1.5;margin-top:5px}",
    ".ol-read .ol-recap{margin:14px 0;padding:13px 18px 15px;border-left:4px solid var(--redprint);background:#f7f1e5;color:var(--inkprint)}",
    ".ol-read .ol-recap h3{padding:0;margin:0 0 6px;background:none;border:0;box-shadow:none;font-weight:850;font-size:15px;line-height:1.5;font-family:inherit;color:var(--redprint);letter-spacing:0}",
    ".ol-read .ol-recap h3::before,.ol-read .ol-recap h3::after{display:none}",
    ".ol-read .ol-recap ol{list-style:decimal;margin:0;padding:0 0 0 1.55em;font-size:16.5px;font-weight:600;line-height:1.78;word-break:keep-all;overflow-wrap:anywhere}",
    ".ol-read .ol-recap li{padding-left:.12em}",
    ".ol-read .ol-recap li::marker{font-weight:850;color:var(--redprint)}",
    ".ol-read .ol-result .ol-by,.ol-read .ol-pg1 .ol-iby{font-size:13.5px;line-height:1.55;color:var(--subprint);border:0;padding:0;margin:0 0 10px}",
    ".ol-read .ol-result .ol-body,.ol-read .ol-pg1 .ol-rep2{columns:auto;column-rule:0}",
    ".ol-read .ol-result .ol-body p,.ol-read .ol-pg1 :is(.ol-ip2,.ol-rep2,.ol-aip) p{margin:0 0 14px!important}",
    ".ol-read .ol-pg1 .ol-ip2 p:first-child::first-letter{float:none;font:inherit;color:inherit;padding:0;margin:0}",
    ".ol-read .ol-result .ol-body blockquote,.ol-read .ol-pg1 .ol-pq2{font-size:18px;line-height:1.7;font-weight:700;background:transparent;margin:20px 0;padding:10px 0 10px 18px;border:0;border-left:3px solid var(--redprint);word-break:keep-all;overflow-wrap:anywhere}",
    ".ol-read .ol-result .ol-body blockquote cite,.ol-read .ol-pg1 .ol-pq2 cite,.ol-read .ol-pg1 .ol-aip small{font-size:13.5px;line-height:1.5;color:var(--redprint)}",
    ".ol-read .ol-uniforms{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin:15px 0 0;padding:14px 16px;border-top:1px solid #c0b49b;background:#f4eddf}",
    ".ol-read .ol-uniforms .ol-stamps{position:static!important;display:flex;flex-wrap:wrap;gap:6px;transform:none!important}",
    ".ol-read .ol-uniforms .ol-stamps y-i.yic{width:52px!important;height:52px!important;transform:none!important}",
    ".ol-read .ol-uniforms img{width:76px;max-width:36%;height:auto}",
    ".ol-read .ol-uniforms .ol-cap{flex:1 1 205px;min-width:0;border:0;padding:0;font-size:15px;line-height:1.65;color:var(--inkprint);overflow-wrap:anywhere}",
    ".ol-read .ol-uniforms .ol-cap i{display:block;font-size:13px;line-height:1.5;color:var(--subprint);margin:4px 0 0}",
    ".ol-read .ol-stat-chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 16px;font-variant-numeric:tabular-nums}",
    ".ol-read .ol-stat-chips>div{flex:1 1 max(184px,calc((100% - 17px)/3));box-sizing:border-box;min-width:0;padding:10px 12px;background:#f7f1e5}",
    ".ol-read .ol-stat-chips small{display:block;font-size:13.5px;line-height:1.45;font-weight:700;color:var(--subprint)}",
    ".ol-read .ol-stat-chips strong{display:block;font-size:clamp(18px,3cqw,21px);line-height:1.45;font-weight:900;color:var(--inkprint);overflow-wrap:anywhere}",
    ".ol-read .ol-stat-chips i{font-style:normal;color:var(--redprint)}",
    ".ol-read .ol-igl>div{grid-template-columns:62px minmax(0,1fr) minmax(0,1fr) 44px;font-size:16px;line-height:1.5;padding:7px 0;word-break:keep-all;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}",
    ".ol-read .ol-igl em{color:var(--redprint)}",
    ".ol-read .ol-igl span,.ol-read .ol-igl small{color:var(--subprint);font-size:14px;font-weight:600}",
    ".ol-read .ol-igl .th b{color:var(--inkprint)}",
    ".ol-read .ol-pg1 .ol-coljump .ol-golink{font-size:15px;font-weight:700;line-height:1.5;text-underline-offset:3px;color:var(--redprint)}",
    ".ol-read .ol-pg1 .ol-irt4{table-layout:fixed;width:100%;font-variant-numeric:tabular-nums}",
    ".ol-read .ol-pg1 .ol-irt4 th{font-size:13.5px;line-height:1.45;padding:6px 5px;text-align:left;color:var(--subprint);word-break:keep-all;overflow-wrap:anywhere}",
    ".ol-read .ol-pg1 .ol-irt4 th.p{width:62px}",
    ".ol-read .ol-pg1 .ol-irt4 th.n{width:26%;padding-left:0}",
    ".ol-read .ol-pg1 .ol-irt4 th.r{width:60px;text-align:center}",
    ".ol-read .ol-pg1 .ol-irt4 th.l{padding-left:6px}",
    ".ol-read .ol-pg1 .ol-rxl .ol-irt4 tr td{display:table-cell;vertical-align:middle;padding:8px 5px;white-space:normal;overflow:visible;word-break:keep-all;overflow-wrap:anywhere;text-overflow:clip;line-height:1.55}",
    ".ol-read .ol-pg1 .ol-rxl .ol-irt4 td.p{color:var(--subprint);font-size:13.5px}",
    ".ol-read .ol-pg1 .ol-rxl .ol-irt4 td.n{padding-left:0;font-size:15.5px;color:var(--inkprint);font-weight:800}",
    ".ol-read .ol-pg1 .ol-rxl .ol-irt4 td.n small,.ol-read .ol-pg1 .ol-rxl .ol-irt4 td.n i{display:inline-block;font-size:13px;color:var(--subprint);max-width:100%;overflow-wrap:anywhere}",
    ".ol-read .ol-pg1 .ol-rxl .ol-irt4 td.r{text-align:center}",
    ".ol-read .ol-pg1 .ol-rxl .ol-irt4 td.r b{font-size:17px;line-height:1.4;color:var(--redprint);opacity:1}",
    ".ol-read .ol-pg1 .ol-rxl .ol-irt4 td.l{font-weight:500;font-size:15.5px;color:var(--inkprint);text-align:left}",
    ".ol-read .ol-pg1 .ol-rxl .ol-irt4 tr.ol-subh td{font-size:14px;line-height:1.5;color:var(--subprint);font-weight:800;padding:16px 5px 6px;border-bottom:2px solid #302922}",
    "@container olp (max-width:450px){.ol-read .ol-pg1 .ol-irt4 th.p{width:51px}.ol-read .ol-pg1 .ol-irt4 th.r{width:49px}.ol-read .ol-pg1 .ol-rxl .ol-irt4 tr td{padding-inline:3px}.ol-read .ol-recap{padding:12px}.ol-read .ol-igl>div{gap:5px;grid-template-columns:56px minmax(0,1fr) minmax(0,1fr) 38px}}",
    ".ol-read .ol-numbers{container:olnumbers/inline-size;font:500 15px/1.45 Pretendard,\"Malgun Gothic\",sans-serif;color:#211d18;font-variant-numeric:tabular-nums;word-break:keep-all;overflow-wrap:anywhere}",
    ".ol-read .ol-numbers .ol-nbody,.ol-read .ol-numbers .ol-nfacts{min-width:0}",
    ".ol-read .ol-numbers .ol-nfacts h3,.ol-read .ol-numbers .ol-nfacts h4{font:900 18px/1.3 Pretendard,\"Malgun Gothic\",sans-serif;color:#211d18;margin:0 0 2px;padding:0 0 5px;border-bottom:2px solid currentColor;letter-spacing:-.03em}",
    ".ol-read .ol-numbers .ol-nfacts h4{margin-top:13px}",
    ".ol-read .ol-numbers .ol-nrow{display:flex;align-items:baseline;justify-content:space-between;gap:4px 8px;flex-wrap:wrap;padding:4px 0;border-bottom:1px dotted #aa9d88}",
    ".ol-read .ol-numbers .ol-nrow>span{color:#4e4538;font-weight:600}",
    ".ol-read .ol-numbers .ol-nrow>b{margin-left:auto;text-align:right;font-weight:800}",
    ".ol-read .ol-numbers .ol-nform{display:inline-flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}",
    ".ol-read .ol-numbers .ol-nform i{width:23px;text-align:center;border-radius:3px;font:800 14px/23px Pretendard,\"Malgun Gothic\",sans-serif;color:#3f372b;background:#ded5c2}",
    ".ol-read .ol-numbers .ol-nform i.rW{color:#104932;background:#d0e1d2}",
    ".ol-read .ol-numbers .ol-nform i.rL{color:#85271f;background:#f1d6cb}",
    ".ol-read .ol-numbers .ol-xi{margin-top:14px;padding:0;border:0;min-width:0;align-self:start}",
    ".ol-read .ol-numbers .ol-xi .mxg-h{display:flex!important;align-items:baseline;flex-wrap:wrap;gap:2px 8px;justify-content:space-between}",
    ".ol-read .ol-numbers .ol-xi .mxg-h b{font-size:15px;line-height:1.35;color:#211d18}",
    ".ol-read .ol-numbers .ol-xi .mxg-h small{font:600 13px/1.45 Pretendard,\"Malgun Gothic\",sans-serif;color:#524737;opacity:1}",
    ".ol-read .ol-numbers .ol-field{display:grid;grid-template-columns:repeat(40,minmax(0,1fr));grid-auto-rows:minmax(44px,auto);align-items:center;align-content:space-between;row-gap:6px;height:auto!important;min-height:278px;padding:30px 5px 12px;background:repeating-linear-gradient(180deg,#28593e 0 10%,#24543a 10% 20%);border:1px solid #183d2c;border-radius:2px}",
    ".ol-read .ol-numbers .ol-field .mx-p{position:relative;transform:none;width:auto;min-width:0;grid-template-columns:minmax(0,1fr);padding:0 2px;line-height:1}",
    ".ol-read .ol-numbers .ol-field .mx-p .mx-r{font-size:13px;line-height:16px;border-radius:10px;padding:1px 6px;color:#182623!important;background:#f1ecdb!important;box-shadow:none}",
    ".ol-read .ol-numbers .ol-field .mx-p .mx-r.t-g{background:#cdedd4!important;color:#103b2c!important}",
    ":is(#view-story,#view-stand) .ol-read .ol-numbers .ol-field .mx-p .mx-r.t-g{background:#cdedd4!important;color:#103b2c!important}:is(#view-story,#view-stand) .ol-read .ol-numbers .ol-field .mx-p .mx-r.t-o{background:#ffe6c2!important;color:#5c2f00!important}:is(#view-story,#view-stand) .ol-read .ol-numbers .ol-field .mx-p .mx-r.t-r{background:#ffe0d8!important;color:#7a1f19!important}",   // read-pitch-v1: the 테마 rule for #view-stand painted these chips dark green under dark text
    ".ol-read .ol-numbers .ol-field .mx-p .mx-r.t-r{background:#ffe0d8!important;color:#7a1f19!important}",
    ".ol-read .ol-numbers .ol-field .mx-p .mx-r.t-star{background:#ffda7a!important;color:#2d2005!important}",
    ".ol-read .ol-numbers .ol-field .mx-p .mx-t{max-width:100%;min-width:0;grid-template-columns:minmax(0,1fr);padding:2px 4px;background:#102e21;box-shadow:none}",
    ".ol-read .ol-numbers .ol-field .mx-p .mx-t b{max-width:100%;white-space:normal;overflow:visible;overflow-wrap:anywhere;color:#fff;font:700 13px/1.25 Pretendard,\"Malgun Gothic\",sans-serif;text-shadow:none}",
    ".ol-read .ol-numbers .ol-field .mx-p[data-on]::after{font-size:13px;line-height:1.2;background:#1a432e;border-radius:2px;padding:0 2px}",
    "@container olnumbers (min-width:640px){.ol-read .ol-numbers .ol-nbody.with-pitch{display:grid;grid-template-columns:1fr 1fr;gap:20px}.ol-read .ol-numbers .ol-xi{margin-top:0}.ol-read .ol-numbers .ol-field{min-height:340px}}",
    // news-cols-v1 (jacob 12-22 '기사들을 세로로 길게 빼지말고 1면 2면 신문처럼' + '오늘의 숫자 옆에 작게'): 1·2면 use the width in newspaper columns,
    // 오늘의 숫자 · 포메이션 sit in a small rail on the right. Same words, only placement changes.
    ".ol-view.ol-read.ol-single{max-width:1780px}",
    ".ol-read .ol-result .ol-npq{font:700 18px/1.7 var(--newsfont);color:var(--inkprint);background:transparent;margin:16px 0;padding:8px 0 8px 16px;border:0;border-left:3px solid var(--redprint);word-break:keep-all;overflow-wrap:anywhere}",
    ".ol-read .ol-result .ol-npq cite{display:block;font:600 13.5px/1.5 var(--readfont);color:var(--redprint);margin-top:4px}",
    ".ol-read .ol-nps .ol-recap{margin-bottom:0}",
    ".ol-read .ol-pg1 .ol-irtb thead{visibility:collapse}",
    "@container olv (min-width:980px){.ol-view.ol-read.ol-single .ol-tabs,.ol-view.ol-read.ol-single .ol-spread{width:100%;max-width:none}.ol-view.ol-read.ol-single .ol-spread.ol-with-numbers{grid-template-columns:minmax(0,1fr) 264px;grid-template-rows:1fr max-content;gap:0 14px}.ol-view.ol-read.ol-single .ol-spread.ol-with-numbers:not(.ol-wide){max-width:1200px;margin-inline:auto}.ol-view.ol-read.ol-single .ol-spread.ol-with-numbers>.ol-sheet{grid-column:1;grid-row:1;width:auto;justify-self:stretch;align-self:stretch;padding:24px clamp(24px,2.4cqw,40px) 16px}.ol-view.ol-read.ol-single .ol-spread.ol-with-numbers>.ol-numbers{grid-column:2;grid-row:1/3;position:sticky;top:10px;align-self:start;max-height:calc(100vh - 20px);overflow-y:auto;scrollbar-width:thin;scrollbar-color:#9e9079 transparent;padding:16px 15px 16px}.ol-view.ol-read.ol-single .ol-spread.ol-with-numbers>.ol-end{grid-column:1;grid-row:2;margin-top:0}"
    + ".ol-view.ol-read .ol-with-numbers .ol-numbers{font-size:14px;line-height:1.4}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nfacts :is(h3,h4){font-size:15.5px;padding-bottom:4px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nfacts h4{margin-top:10px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nrow{padding:3px 0;gap:2px 6px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nform{gap:3px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nform i{width:20px;font-size:12.5px;line-height:20px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nbody.with-pitch{display:block}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-xi{margin-top:12px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-xi .mxg-h b{font-size:14px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-field{min-height:250px;padding:18px 2px 8px;grid-auto-rows:minmax(36px,auto);row-gap:3px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-field .mx-p .mx-r{font-size:12px;line-height:15px;padding:0 5px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-field .mx-p .mx-t{padding:1px 2px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-field .mx-p .mx-t{max-width:none;justify-self:center}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-field .mx-p .mx-t b{font-size:12px;line-height:1.2;white-space:nowrap;overflow-wrap:normal;letter-spacing:-.02em}}",
    "@container olp (min-width:760px){.ol-read .ol-npg{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,33%);gap:0;align-items:start;margin-top:14px}.ol-read .ol-npm{min-width:0;padding-right:26px;border-right:1px solid var(--ruleprint)}.ol-read .ol-nps{min-width:0;padding-left:26px}.ol-read .ol-nps .ol-resultbar{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);font-size:15.5px;padding:12px 14px}.ol-read .ol-nps .ol-resultbar strong{font-size:30px}.ol-read .ol-nps .ol-recap ol{font-size:16px}.ol-read .ol-nps .ol-uniforms{margin-top:14px}}",
    "body.v6 .tw-box .ol-read .ol-sheet h2:not(.ol-ihd){font-size:26px;letter-spacing:-.03em}",
    "body.v6 .tw-box .ol-read .ol-sheet .ol-result h2{font-size:clamp(27px,4.8cqw,35px);letter-spacing:-.036em}",   // pop-h2-v1: v6's popup rule (.tw-box h2 19px) shrank the 1면 headline
    ".ol-read .ol-v2 .ol-hero2{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(250px,34%);gap:0;margin:0 0 16px;overflow:hidden;color:#fff;background:radial-gradient(rgba(255,255,255,.12) 1.2px,transparent 1.7px) 0 0/8px 8px,linear-gradient(120deg,#0b3222,#145238 60%,#0b3222)}.ol-read .ol-v2 .ol-hero2.rL{background:radial-gradient(rgba(255,255,255,.1) 1.2px,transparent 1.7px) 0 0/8px 8px,linear-gradient(120deg,#26282c,#3a3d42 60%,#26282c)}.ol-read .ol-v2 .ol-hero2.rD{background:radial-gradient(rgba(255,255,255,.1) 1.2px,transparent 1.7px) 0 0/8px 8px,linear-gradient(120deg,#1d2f45,#2c4a6b 60%,#1d2f45)}",
    ".ol-read .ol-v2 .ol-hero2 .h2l{position:relative;z-index:2;padding:20px 22px 22px;min-width:0}.ol-read .ol-v2 .ol-hero2 .k{display:inline-block;background:#ffd400;color:#111;font:900 13px/1.2 var(--uifont, sans-serif);padding:3px 9px}.ol-read .ol-v2 .ol-hero2 h2,body.v6 .tw-box .ol-read .ol-sheet .ol-v2 .ol-hero2 h2{margin:10px 0 8px;color:#fff;font-size:clamp(28px,5cqw,46px);line-height:1.18;letter-spacing:-.04em;text-wrap:balance;word-break:keep-all}.ol-read .ol-v2 .ol-hero2 p{margin:0;font:600 16px/1.5 var(--newsfont, serif);color:rgba(255,255,255,.88)}",
    ".ol-read .ol-v2 .ol-hero2 .h2k{position:absolute;right:calc(34% - 8px);bottom:-18px;width:clamp(86px,14cqw,150px);transform:rotate(-8deg);opacity:.96;z-index:1;pointer-events:none}",
    ".ol-read .ol-v2 .ol-hero2 .h2s{position:relative;z-index:2;margin:16px;background:#0a0a0c;border:3px solid #ffd400;padding:10px 14px;align-self:center}.ol-read .ol-v2 .ol-hero2 .h2s em{position:absolute;right:-3px;top:-13px;background:#c2261c;color:#fff;font:900 11px/1 var(--uifont, sans-serif);font-style:normal;letter-spacing:.06em;padding:4px 8px}.ol-read .ol-v2 .ol-hero2 .h2s div{display:flex;justify-content:space-between;align-items:center;gap:10px;font:800 clamp(17px,2.6cqw,24px)/1.5 var(--uifont, sans-serif);color:#fff}.ol-read .ol-v2 .ol-hero2 .h2s div b{font:900 clamp(30px,4.6cqw,46px)/1.15 var(--uifont, sans-serif);color:#fff}.ol-read .ol-v2 .ol-hero2 .h2s div.w b{color:#ffd400}.ol-read .ol-v2 .ol-hero2 .h2s small{display:block;margin-top:6px;padding-top:6px;border-top:1px solid #333;font:600 13px/1.55 var(--uifont, sans-serif);color:#cfcfcf}.ol-read .ol-v2 .ol-hero2 .h2s small i{font-style:normal;color:#ffd400;font-weight:800}.ol-read .ol-v2 .ol-hero2 .h2s small.att{border:0;padding:0;margin-top:2px;color:#9a9a9a}",
    "@container olp (max-width:620px){.ol-read .ol-v2 .ol-hero2{grid-template-columns:1fr}.ol-read .ol-v2 .ol-hero2 .h2k{display:none}}",
    ".ol-read .ol-v2 .ol-nps .ol-resultbar{display:none}",
    ".ol-read .ol-tl2{margin:14px 0 0;padding:12px 14px 10px;background:#fff;border:2px solid var(--inkprint, #1c1a17)}.ol-read .ol-tl2 h3,.ol-read .ol-rs2 h3{display:inline-block;margin:0 0 6px;padding:2px 9px;background:var(--inkprint, #1c1a17);color:#ffd400;font:900 14px/1.4 var(--uifont, sans-serif)}.ol-read .ol-tl2 .bar{position:relative;height:84px;margin:0 10px;overflow:visible;background:none}.ol-read .ol-tl2 .bar u{position:absolute;left:0;right:0;top:41px;height:3px;background:var(--inkprint, #1c1a17)}.ol-read .ol-tl2 .bar u:after{content:'';position:absolute;left:50%;top:-6px;width:2px;height:15px;background:var(--inkprint, #1c1a17)}",
    ".ol-read .ol-tl2 .bar i{position:absolute;top:34px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:#b3261e;border:2px solid #fff;font-style:normal}.ol-read .ol-tl2 .bar i.tl{padding:0}.ol-read .ol-tl2 .bar i.th{background:#3a3d42}.ol-read .ol-tl2 .bar i b,.ol-read .ol-tl2 .bar i span{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap;font:800 12px/1.1 var(--uifont, sans-serif);color:var(--inkprint, #1c1a17)}.ol-read .ol-tl2 .bar i.us b{bottom:30px}.ol-read .ol-tl2 .bar i.us span{bottom:17px}.ol-read .ol-tl2 .bar i.us.lo b{bottom:56px}.ol-read .ol-tl2 .bar i.us.lo span{bottom:43px}.ol-read .ol-tl2 .bar i.th.lo b{top:44px}.ol-read .ol-tl2 .bar i.th.lo span{top:57px}.ol-read .ol-tl2 .bar i.us.l3 b{bottom:82px}.ol-read .ol-tl2 .bar i.us.l3 span{bottom:69px}.ol-read .ol-tl2 .bar i.th.l3 b{top:70px}.ol-read .ol-tl2 .bar i.th.l3 span{top:83px}.ol-read .ol-tl2 .bar i.th b{top:18px}.ol-read .ol-tl2 .bar i.tl b,.ol-read .ol-tl2 .bar i.tl span{left:-8px;transform:none}.ol-read .ol-tl2 .bar i.tr b,.ol-read .ol-tl2 .bar i.tr span{left:auto;right:-8px;transform:none}.ol-read .ol-tl2 .bar i.th span{top:31px}.ol-read .ol-tl2 small{display:block;font:600 12px/1.3 var(--uifont, sans-serif);color:var(--softprint, #6a6257)}",
    ".ol-read .ol-rs2{margin:16px 0 0;padding-top:10px;border-top:4px solid var(--inkprint, #1c1a17)}.ol-read .ol-rs2 h3 small{color:#fff;font-weight:600;margin-left:6px}.ol-read .ol-rs2>div{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:5px}.ol-read .ol-rs2 span{display:block;min-width:0;background:#fff;border:2px solid var(--inkprint, #1c1a17);text-align:center;padding:5px 2px}.ol-read .ol-rs2 span small{display:block;font:700 11.5px/1.2 var(--uifont, sans-serif);color:var(--softprint, #6a6257)}.ol-read .ol-rs2 span b{display:block;font:900 21px/1.15 var(--uifont, sans-serif);color:#b98a12}.ol-read .ol-rs2 span.hi b{color:#1f7a4d}.ol-read .ol-rs2 span.lo b{color:#b3261e}.ol-read .ol-rs2 span.mom{background:#ffd400}.ol-read .ol-rs2 span.mom b{color:#111}.ol-read .ol-rs2 span em{display:block;font:700 12px/1.2 var(--uifont, sans-serif);font-style:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--inkprint, #1c1a17)}",
    "@container olp (max-width:700px){.ol-read .ol-rs2>div{grid-template-columns:repeat(6,minmax(0,1fr))}}",
    ".ol-buys2{columns:2;column-gap:30px}.ol-buys2>*{break-inside:avoid}.ol-np span.cr{position:absolute;right:12px;bottom:12px;width:74px;height:74px;display:block}.ol-np span.cr img,.ol-np span.cr svg{position:static;width:100%;height:100%;object-fit:contain}.ol-np i.pl{position:absolute;right:14px;bottom:14px;font:900 54px/1 sans-serif;font-style:normal;color:#ffd400;opacity:.9}.ol-np i.bars{position:absolute;left:12px;right:12px;bottom:10px;height:84px;display:flex;align-items:flex-end;gap:8px}.ol-np i.bars u{flex:1;background:currentColor;opacity:.28;text-decoration:none}",
    "@container olv (min-width:1500px){.ol-pb .pb-l{max-width:none;grid-template-columns:1fr 1fr;column-gap:16px}}",
    ".ol-p2fill{margin-top:14px;display:grid;gap:14px}.ol-p2fill .ol-numbers{position:static;width:auto;max-width:520px}.ol-p2fill .ol-nrow{display:flex;justify-content:space-between;gap:14px;padding:5px 0;border-bottom:1px dotted rgba(0,0,0,.25);font-size:14px}.ol-p2fill h3,.ol-p2fill h4{margin:10px 0 4px;font-size:16px}",
    "body.v6 .ol-ppov .pp-box-ov.ol-wide2,.ol-ppov .pp-box-ov.ol-wide2{width:min(1960px,100%)}",
    "body.v6 :is(#view-story,#view-stand) .ol-view.ol-read.ol-pair,.ol-view.ol-read.ol-pair{max-width:1980px}",
    "@container olv (min-width:1300px){.ol-view.ol-read.ol-pair .ol-spread.ol-with-numbers{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 250px;grid-template-rows:auto;gap:0 12px}.ol-view.ol-read.ol-pair .ol-spread.ol-with-numbers>.ol-sheet{grid-row:1;align-self:stretch;padding:22px clamp(20px,1.8cqw,32px) 14px}.ol-view.ol-read.ol-pair .ol-spread.ol-with-numbers>.ol-numbers{grid-column:3;grid-row:1;width:auto;margin:0;position:sticky;top:10px;align-self:start;max-height:calc(100vh - 20px);overflow-y:auto;scrollbar-width:thin;scrollbar-color:#9e9079 transparent;padding:16px 14px}.ol-view.ol-read.ol-pair .ol-spread.ol-with-numbers>.ol-end{grid-column:1/3;grid-row:2;margin-top:0}}",
    "@container olp (min-width:1150px){.ol-read .ol-result .ol-npm .ol-body{column-count:2;column-gap:30px;column-rule:1px solid var(--ruleprint)}.ol-read .ol-result .ol-npm .ol-body :is(h3,h4,h5,.ol-ih){break-after:avoid}.ol-read .ol-result .ol-npm .ol-body blockquote{break-inside:avoid}}",
    ".ol-read .ol-npg.ol-short .ol-npm .ol-uniforms{margin-top:18px}.ol-read .ol-npg.ol-short .ol-npm .ol-stat-chips{margin-bottom:0}",
    "@container olp (min-width:1150px){.ol-read .ol-result .ol-npg.ol-short .ol-npm .ol-body{column-count:1;column-rule:0}}",
    "@container olp (min-width:1000px){.ol-read .ol-pg1 :is(.ol-ip2,.ol-rep2,.ol-aip){column-count:2;column-gap:30px;column-rule:1px solid var(--ruleprint)}.ol-read .ol-pg1 :is(.ol-ip2,.ol-rep2,.ol-aip) :is(h3,h4,h5,.ol-ih,small,b){break-after:avoid}.ol-read .ol-pg1 :is(.ol-stat-chips,blockquote,.ol-pq2){break-inside:avoid}.ol-read .ol-pg1 .ol-aip>:is(small,b){column-span:all;display:block}.ol-read .ol-pg1 .ol-stat-chips>div{flex:1 1 140px}.ol-read .ol-pg1 .ol-igl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 30px}}",
    "@container olp (min-width:860px){.ol-read .ol-pg1 .ol-rxl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 26px;align-items:start}.ol-read .ol-pg1 .ol-irtb thead{visibility:visible}.ol-read .ol-pg1 .ol-irt4 th.p{width:56px}.ol-read .ol-pg1 .ol-irt4 th.n{width:30%}.ol-read .ol-pg1 .ol-irt4 th.r{width:48px}}"
  ].join('\n');

  // Full editions. The reader is created only after the original spread is on screen.
  let fullReader;
  // Only the entry and the next issue's small local clipping live on the newspaper.
  // Reuse the paper click delegate. Do not fetch the reader, art, IDB or an estimate here.
  var toonDesk;
  function comicDesk() {
    if (toonDesk) return toonDesk;
    const entries=new WeakMap(), target={daily:'offside',whistle:'locker',pitch:'board',terrace:'chron',
      offside:'pitch',locker:'terrace',board:'daily',chron:'whistle'};
    const day=x=>String(x||'').slice(0,10);
    const date=x=>/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
    const scope=d=>[d?.career,d?.club,d?.season].every(x=>typeof x==='string'&&x.trim())&&date(day(d.gameDate));
    const same=(c,d)=>scope(d)&&d.career===c.career&&d.club===c.club&&d.season===c.season;
    const makeable=d=>!!(d?.ai?.edition&&Y.toon4Ready&&Y.aiOn?.(d)&&Y.aiFeat?.('toon',d)&&
      navigator.onLine!==false&&!Y.matchOn?.()&&!(d.liveMatch?.match?.live&&!d.liveMatch.match.done));
    const key=c=>LS+'.toon4.'+c.career;
    function index(c,raw=stored(key(c))) {
      try {
        const db=JSON.parse(raw||'null');
        if(db?.v===1&&Array.isArray(db.rows))return db;
      } catch(_) {}
      return null;
    }
    const replay=(c,db)=>db?.rows.some(r=>r?.club===c.club&&r.season===c.season&&r.issue===c.issue&&
      r.outlet===c.outlet&&r.article===c.article&&r.revision===c.revision&&r.target===c.target);
    const issueOf=g=>JSON.stringify([day(g.date),g.opp,g.comp||'',g.home,g.fixtureId||g.matchId||'']);
    // Also recomputed by the host. The immutable source is the result line, never the
    // last match by default, a date-only mcStore hit, a news paragraph or an AI quote.
    function revision(d,k,a,g,season=d.season) {
      const st=d.status||{};
      const values=g?[day(g.date),g.opp,g.comp||'',g.home?'H':'A',g.gf,g.ga]:
        ['end',st.played,st.won,st.drawn,st.lost,st.points];
      const t=['toon4-v1',d.career,d.club,season,k,a,...values].join('\u001f');
      let h=2166136261;
      for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);
      return (h>>>0).toString(16).padStart(8,'0');
    }
    function valid(d,g,frozen=false) {
      return g&&date(day(g.date))&&day(g.date)<=day(d.gameDate)&&typeof g.opp==='string'&&g.opp.trim()&&
        typeof g.home==='boolean'&&[g.gf,g.ga].every(n=>Number.isSafeInteger(n)&&n>=0)&&
        !g.cancelled&&!g.postponed&&!g.abandoned&&g.done!==false&&(!g.live||g.done)&&
        (!g.club||g.club===d.club)&&(!g.career||g.career===d.career)&&(frozen||!g.season||g.season===d.season);
    }
    // Older clippings have no season field. Recover the original edition only
    // when one stored season matches the full result, career, club and outlet.
    function archive(c,d,g,db) {
      const editions=new Set();
      for(const r of db?.rows||[]) {
        if(r?.club!==c.club||r.outlet!==c.outlet||r.article!==c.article||r.issue!==c.issue||
          r.target!==c.target||!r.season||g.season&&g.season!==r.season)continue;
        if(r.revision===revision(d,c.outlet,c.article,g,r.season))editions.add(r.season);
      }
      if(editions.size!==1)return null;
      const [season]=editions;
      return {...c,season,revision:revision(d,c.outlet,c.article,g,season)};
    }
    const seasonDay=d=>day(d.recent?.find(x=>valid(d,x))?.date||d.gameDate);
    function source(d,g,k,a,frozen) {
      if(!d?.ai?.edition||!scope(d)||!target[k]||(g?!valid(d,g,frozen):!d.seasonComplete||!(d.status?.played>0)))return;
      const today=day(d.gameDate), manager=d.manager, article=a, v=revision(d,k,a,g), issue=g?issueOf(g):JSON.stringify([seasonDay(d),'season',d.season]);
      const c={career:d.career,club:d.club,season:d.season,issue,outlet:k,article,revision:v,today,target:target[k],
        team:d.club,color:/^#[a-f\d]{6}$/i.test(d.color)?d.color:'#384b60',source:BY[k].name,targetName:BY[target[k]].name,
        game:g?{date:day(g.date),opp:g.opp,comp:g.comp||'',home:g.home,gf:g.gf,ga:g.ga}:null};
      c.headline=g?[day(g.date),g.comp,g.opp+'전',g.gf+'–'+g.ga].filter(Boolean).join(' · '):d.season+' 시즌 결산';
      c.current=()=>{
        const now=Y.data?.();
        if(!same(c,now)||now.manager!==manager)return false;
        if(!g)return now.seasonComplete&&JSON.stringify([seasonDay(now),'season',now.season])===issue&&revision(now,k,a,null)===v;
        if(frozen)return true; // Replay only. A historic scrap cannot authorize new charges.
        const rows=(now.recent||[]).filter(x=>x&&issueOf(x)===issue);
        return rows.length===1&&valid(now,rows[0])&&revision(now,k,a,rows[0])===v;
      };
      c.enabled=()=>{
        if(frozen||!c.current())return false;
        const now=Y.data();
        if(!makeable(now))return false;
        if(!g){const st=now.status;return st.played===st.won+st.drawn+st.lost&&Number.isSafeInteger(st.points);}
        // The host verifies the same compact calendar independently. Do not
        // charge against a missing or ambiguous fixture, even if the score fits.
        const m=c.game, result=m.gf===m.ga?'D':m.gf>m.ga?'W':'L';
        const fixtures=now.fixtures?.filter(x=>x?.d===m.date&&x.o===m.opp&&(x.c||'')===m.comp&&x.h===m.home);
        return fixtures?.length===1&&fixtures[0].r===result&&fixtures[0].gf===m.gf&&fixtures[0].ga===m.ga;
      };
      return c;
    }
    const label=(c,db)=>replay(c,db)?'다시 보기 · 0토큰':c.enabled()?'AI 네 컷 만들기':'';
    function link(c,db) {
      if(!c)return '';
      const text=label(c,db);
      if(!text)return c.current()&&!Y.aiOn?.(Y.data?.())?'<small style="display:block;margin-top:8px">네 컷 · AI 연결 시 사용</small>':'';
      return '<button type="button" data-ol4="'+c.article+'" data-ol4-rev="'+c.revision+'" aria-haspopup="dialog" '+
        'style="display:block;max-width:100%;margin:10px 0 2px;padding:5px 9px;cursor:pointer;font:700 14px/1.5 Malgun Gothic,sans-serif;'+
        'border:1px solid #634638;border-radius:3px;color:#542236;background:#fff7e4">'+text+'</button>';
    }
    function open(btn) {
      const a=btn.dataset.ol4, d=Y.data?.();
      const c=entries.get(btn)||(/^season-\d{1,2}$/.test(a)&&source(d,null,'daily',a,false));
      const fail=()=>{btn.removeAttribute('aria-busy');Y.toast?.('네 컷','신문을 다시 열어 주세요.');};
      if(btn.hasAttribute('aria-busy')||document.getElementById('yg-toon4'))return;
      if(!turn&&c)return withRecords([key(c)],()=>{if(btn.isConnected)open(btn);});
      if(!c||c.revision!==btn.dataset.ol4Rev||!c.current()||Y.matchOn?.()||!label(c,index(c)))return fail();
      const fresh=c.current;
      const ctx={...c,today:day(d.gameDate),canMake:c.enabled(),current:()=>btn.isConnected&&fresh(),enabled:()=>btn.isConnected&&c.enabled(),
        refresh:()=>withRecords([key(c)],()=>{if(btn.isConnected&&fresh()&&!btn.textContent.includes('다시 보기')){const text=label(c,index(c));if(text)btn.textContent=text;}})};
      btn.setAttribute('aria-busy','true');
      Y.loadMod('oltoon4',()=>{
        btn.removeAttribute('aria-busy');
        if(!ctx.current()||!Y.toon4?.open||Y.matchOn?.())return fail();
        Y.toon4.open(ctx,btn);
      },fail);
    }
    // Mark only after the real, subscribed target issue was printed. One slot per
    // source article across all editions. No nested link or subscription changes.
    function clipping(c,root,printed) {
      const validHost=()=>root.isConnected&&prefs().sub[c.outlet]&&c.current()&&!Y.matchOn?.();
      if(!validHost())return;
      const run=async()=>{
        const r=Y.records,k=key(c),raw=r?await r.read(k,true):stored(k);
        if(!validHost())return;
        const db=index(c,raw), selected=new Map();
        for(const r of db?.rows||[]) {
          const f=r?.follow;
          if(r?.club!==c.club||r.target!==c.outlet||target[r.outlet]!==r.target||!f||
            typeof f.headline!=='string'||typeof f.text!=='string')continue;
          const id=JSON.stringify([r.issue,r.outlet,r.article]);
          let at;try{at=JSON.parse(r.issue)?.[0];}catch(_){continue;}
          if(!date(at)||!date(f.after)||c.game.date<=at||c.game.date<=f.after)continue;
          const old=selected.get(id);
          if(!old||(!old.follow.published&&(f.published||r.serial>old.serial)))selected.set(id,r);
        }
        if(!selected.size)return;
        let changed=false;
        const box=document.createElement('aside');
        box.style.cssText='background:#fff7e4;color:#422a25;border-left:4px solid #993e49;padding:10px 14px;margin:10px auto;max-width:960px;font:15px/1.6 Malgun Gothic,sans-serif;overflow-wrap:anywhere';
        for(const r of selected.values()) {
          if(!r.follow.published&&printed&&navigator.locks){r.follow.published=c.issue;changed=true;}
          if(r.follow.published!==c.issue)continue;
          const title=document.createElement('b'), text=document.createElement('div');
          title.textContent='에펨툰 속 감독 답변 · '+r.follow.headline.slice(0,160);
          text.textContent=r.follow.text.slice(0,320);
          box.append(title,text);
        }
        if(changed){
          if(!r)localStorage.setItem(k,JSON.stringify(db));
          else if(r.write(k,JSON.stringify(db),raw))await r.flush();else return warnStore();
        }
        if(validHost()&&box.childElementCount)root.before(box);
      };
      try {
        (navigator.locks?navigator.locks.request(key(c),run):run()).catch(warnStore);
      } catch(_) {} // Storage failures must never replace a newspaper.
    }
    function paint(root,panel,d,g,k,s,printed) {
      const board=k==='board', leaves=board?[root.querySelector('.bd')]:[...root.querySelectorAll('.ol-spread>.ol-sheet')];
      if(!leaves[0])return;
      const first=source(d,g,k,'paper-0',s.frozen);
      if(!first)return;
      const db=index(first);
      const attach=(leaf,n,extra=false)=>{
        let c=n?source(d,g,k,'paper-'+n,s.frozen):first;
        if(s.frozen)c=archive(c,d,g,db);
        if(!c||extra&&!replay(c,db))return;
        if(extra)c.enabled=()=>false;
        if(k!=='board')c.headline=(n+1)+'면 · '+c.headline;
        const wrap=document.createElement('div');
        wrap.innerHTML=link(c,db);
        if(!wrap.firstChild)return;
        const btn=wrap.querySelector('[data-ol4]');
        if(btn){
          entries.set(btn,c);
          if(extra)btn.textContent=(n+1)+'면 · '+btn.textContent;
        }
        if(board)leaf.after(wrap.firstChild);else leaf.insertBefore(wrap.firstChild,leaf.querySelector('.ol-end'));
      };
      leaves.forEach((leaf,j)=>attach(leaf,board?0:s.first+j));
      // Historical Daily pages shrink to four in the original reader. Keep
      // editions from pages 5–6 available at the foot of the historic front.
      if(k==='daily'&&!s.spread&&db&&(s.frozen||d.recent?.[0]&&issueOf(d.recent[0])!==first.issue)){
        attach(leaves[0],4,true);attach(leaves[0],5,true);
      }
      if(panel&&db?.rows.some(r=>r?.follow&&r.target===k))clipping(first,panel,printed&&!s.frozen);
    }
    function end(d,n) {
      const c=source(d,null,'daily','season-'+n,false);
      return c?link(c,index(c)):'';
    }
    return toonDesk={open,paint,end};
  }

  function ofJournal(d) { return ofReader().journal(d); }
  function ofLetter(i) { return ofReader().letter(i); }
  function ofReader() {
    if (fullReader) return fullReader;
    const str=x=>x==null?'':String(x), e=x=>esc(str(x)), list=x=>Array.isArray(x)?x.filter(Boolean):[];
    const natural=x=>(typeof x==='number'||typeof x==='string'&&/^\d+$/.test(x))&&Number.isSafeInteger(+x)&&+x>=0;
    const bytes=x=>new TextEncoder().encode(JSON.stringify(x)).length;
    const day=g=>str(g?.date).slice(0,10), valid=t=>/^\d{4}-\d\d-\d\d$/.test(t)&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString().slice(0,10)===t;
    const name=(k,d)=>outName(BY[k],d), styles=[], api={}, sessions=new WeakMap();
    const score=g=>g.gf+'–'+g.ga, result=g=>+g.gf>+g.ga?'승':+g.gf===+g.ga?'무':'패';
    const caption=(d,g)=>[day(g),g.comp,g.opp+'전',score(g)].filter(Boolean).join(' · ');
    const art=(v,body)=>'<svg viewBox="0 0 '+v+'" aria-hidden="true" focusable="false">'+body+'</svg>';
    const button=(act,label,value='',on=false)=>'<button type="button" class="s2-btn'+(on==='p3c-book'?' p3c-book':on==='p3t-on'?' p3t-on is-on':on?' is-on':'')+'" data-ofact="'+e(act)+'" data-ofval="'+e(value)+'"'+
      (act==='page'?' aria-pressed="'+!!on+'"':'')+'>'+e(label)+'</button>';
    const gameId=(d,g)=>JSON.stringify([day(g),g.opp,g.comp||'',g.home??null]);
    const version=(d,g)=>gameId(d,g)+'/'+score(g);
    const scope=d=>JSON.stringify([d.career||'',d.club||'',d.season||'',d.division||'']);
    const games=d=>list(d.recent).filter(x=>valid(day(x))&&x.opp&&natural(x.gf)&&natural(x.ga)&&
      (!d.gameDate||day(x)<=day({date:d.gameDate}))&&!(x.live&&!x.done)&&x.done!==false&&!x.cancelled&&!x.postponed&&!x.abandoned&&
      (!x.club||x.club===d.club)&&(!x.season||x.season===d.season)&&(!x.career||x.career===d.career))
      .sort((x,y)=>day(y).localeCompare(day(x))).slice(0,8);
    const unique=(a,fn)=>{const rows=list(a).filter(fn);return rows.length===1?rows[0]:null;};
    const eq=(a,b)=>str(a).trim().normalize('NFC').toLowerCase()===str(b).trim().normalize('NFC').toLowerCase();
    api.squadPlayer=(d,x)=>{
      const obj=x&&typeof x==='object', id=obj?x.id:natural(x)?x:null, n=obj?x.name:x;
      if(!id||id==='0')return n?unique(d.squad,p=>eq(p.name,n)):null;
      const p=unique(d.squad,y=>eq(y.id,id));
      return p&&(!obj||!n||eq(p.name,n))?p:null;
    };
    function library(d) {
      const k=archiveKey(d),raw=stored(k);
      if(turn?.book?.key===k)return turn.book;
      let value;
      try {value=raw===null?{v:1,groups:[]}:JSON.parse(raw);}catch(_){}
      const ok=value?.v===1&&Array.isArray(value.groups)&&value.groups.every(x=>
        typeof x?.scope==='string'&&Array.isArray(x.issues)&&x.issues.every(i=>
          i?.v3&&i.articles&&i.printed&&valid(i.date)&&typeof i.id==='string'));
      const book={key:k,data:ok?value:{v:1,groups:[]},ok};
      if(turn)turn.book=book;
      return book;
    }
    function ofJournal(d) {
      return library(d).data.groups.find(x=>x.scope===scope(d)) || {scope:scope(d),issues:[]};
    }
    function save(d,b) {
      const store=library(d),root=store.data;
      if(!store.ok)return false;
      if(!root.groups.includes(b))root.groups.unshift(b);
      return jset(store.key,root);
    }
    function validated(d,g,k,ai) {
      const f={current:true,lead:g.opp+'전 '+score(g)+' '+result(g),stats:[],scorers:[],ratings:[],news:[],
        league:!!d.division&&g.comp===d.division&&g.league!==false&&!g.aet&&!g.pens&&!g.shootout&&!g.extraTime};
      let records;
      try {records=Y.mcStore(d)?.list;}catch(_) {}
      const r=typeof g.home==='boolean'&&g.comp&&unique(records,x=>{
        const hs=x.hs??x.hg??x.hGoals, as=x.as??x.ag??x.aGoals;
        return day(x)===day(g)&&x.comp===g.comp&&(!x.season||x.season===d.season)&&(!x.club||x.club===d.club)&&
          (!x.career||x.career===d.career)&&(x.mineHome==null||x.mineHome===g.home)&&
          eq(x.home,g.home?d.club:g.opp)&&eq(x.away,g.home?g.opp:d.club)&&
          natural(hs)&&natural(as)&&+hs===+(g.home?g.gf:g.ga)&&+as===+(g.home?g.ga:g.gf)&&
          ['fixtureId','matchId'].every(a=>x[a]==null||g[a]==null||eq(x[a],g[a]));
      });
      if(r) {
        f.record=true;
        const us=g.home?r.hStats:r.aStats, them=g.home?r.aStats:r.hStats;
        for(const [field,label] of [['TotalShots','슈팅'],['ShotsOnTarget','유효 슈팅'],['ExpectedGoals','기대 득점'],['TotalPossession','점유율']]){
          const a=us?.[field],b=them?.[field], pct=field==='TotalPossession';
          const ok=x=>field==='ExpectedGoals'?/^\d+(\.\d+)?$/.test(str(x))&&Number.isFinite(+x):natural(x)&&(!pct||+x<=100);
          if(ok(a)&&ok(b))f.stats.push({label,us:+a,them:+b,unit:pct?'%':''});
        }
        const men=list(g.home?r.hMen:r.aMen);
        f.ratings=men.filter(p=>p.name&&+p.rating>0&&+p.rating<=10).map(p=>({name:p.name,rating:+p.rating}));
        const xi=men.filter(p=>p.starter===true&&p.name);
        if(xi.length===11&&new Set(xi.map(p=>p.name)).size===11)f.xi=xi;
      }
      if(ai&&k!=='board')try {
        const a=aiOk({latest:true,d})&&(Y.aiFor?Y.aiFor(d,'last'):d.ai?.lastMatch);
        const t=day({date:a?.writtenAt||d.ai?.writtenAt});
        if(a&&typeof a.text==='string'&&a.text.length<=1500&&a.about===g.opp&&valid(t)&&t>=day(g)&&t<=day({date:d.gameDate})&&
          (!a.matchDate||day({date:a.matchDate})===day(g))&&(!a.outlet||a.outlet===k)&&(!a.comp||a.comp===g.comp)&&
          (!a.season||a.season===d.season)&&(!a.club||a.club===d.club)&&
          ['home','fixtureId','matchId','gf','ga'].every(z=>a[z]==null||eq(a[z],g[z]))){
          f.draft=a.text.trim();
          const exact=[f.lead,d.club+' '+score(g)+' '+result(g),g.opp+'전 '+score(g)+' '+result(g)];
          if(exact.includes(f.draft.replace(/[.]$/,'').replace(/[-:]/g,'–')))f.ai=f.draft;
        }
      }catch(_) {}
      return f;
    }
    const fails=items=>items.length>0 && [2,3].some(w=>2*items.filter(t=>t.hit>=0 && t.hit<w).length>=items.length);
    api.pressMask=mask;
      function mask(names) {
        const words = [...new Set(list(names).map(s => String(s).normalize('NFKC')))].sort((a,b) => b.length - a.length);
        const rx = words.length ? new RegExp(words.map(s => s.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&')).join('|'), 'gi') : null;
        return t => {
          let s = String(t).normalize('NFKC');
          if (rx) s = s.replace(rx, '@');
          return s.toLowerCase().replace(/\d+(?:[.,:/+–-]\d+)*/g, '#').replace(/[^\p{L}#@]/gu, '');
        };
      }
    const vPress=Object.create(null), vStamp=Object.create(null);
    function pressData(d) {
      const accept=x=>x && (!x.season || x.season===d.season) && (!x.club || x.club===d.club)
        && (!x.career || x.career===d.career);
      const league=x=>accept(x) && (!x.division || x.division===d.division) &&
        (!x.asOf || !d.gameDate || str(x.asOf).slice(0,10)===str(d.gameDate).slice(0,10));
      const safeRows=(rows,test)=>Array.isArray(rows)?rows.filter(test):[];
      const player=x=>league(x) && (!x.team || x.team===d.club);
      const base=league(d.stats)?d.stats:{};
      // A transfer's club is the other party. Check the report and transaction date instead.
      function deal(x) {
        const at=day(x), when=day({date:d.gameDate});
        if(!x || !x.player || x.expired || x.season && x.season!==d.season ||
           !when || at>when || !/^\d{4}-\d\d-\d\d$/.test(at) ||
           !Number.isFinite(Date.parse(at)) || new Date(at).toISOString().slice(0,10)!==at) return false;
        const y=+at.slice(0,4), start=+at.slice(5,7)>=7 ? y : y-1;
        return d.season===str(y) || [str(start+1),str(start+1).slice(2)].some(end=>d.season===start+'/'+end);
      }
      return {...d,status:league(d.status)?d.status:{},recent:safeRows(d.recent,accept),
        squad:safeRows(d.squad,p=>player(p) && typeof p.name==='string' && p.name.trim()),
        youth:{players:safeRows(d.youth?.players,league)},
        stats:{...base,players:safeRows(base.players,player),league:safeRows(base.league,league)},
        market:accept(d.market)?{...d.market,arrivals:safeRows(d.market.arrivals,deal),
          departures:safeRows(d.market.departures,deal)}:{}};
    }
    function priorIssues(d,b,i) {
      const identity=x=>x.date?x.key:x.id, seen=new Set([identity(i)]), n=Number(i.v3?.n ?? (d.status||{}).played);
      return b.issues.filter(x=>x.id!==i.id && identity(x)!==identity(i) && !x.rebuilt &&
        (x.date && i.date ? x.date<i.date : natural(x.v3?.n) && +x.v3.n<n))
        .sort((x,y)=>x.date && y.date ? y.date.localeCompare(x.date) : (y.v3?.n||0)-(x.v3?.n||0))
        .filter(x=>!seen.has(identity(x)) && seen.add(identity(x)));
    }
    function stampPress(d,g,f,b,i) {
      if(!f.current || i.v3 || i.rebuilt) return false;
      const n=(d.status||{}).played;
      i.v3={n:natural(n)?+n:null};
      const prev=priorIssues(d,b,i), phase=((prev[0]?.v3?.p ?? -1)+1)%4;
      i.v3.p=phase;
      for(const k of Object.keys(vStamp)){
        const value=vStamp[k]({d,g,f,b,i,phase,prev});
        if(value!=null) i.v3[k]=value;
      }
      return true;
    }

    // One set of trigrams per sentence. Store 60 occupancy bits and a size, never
    // a second copy of the prose. Collisions can only overestimate intersection.
    // A warm reader additionally retains exact sets, scoped to the issue object.
    const vWarm=new WeakMap(), alphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
    function fingerprint(text) {
      const grams=new Set();
      if(text.length<3) grams.add(text);
      else for(let j=0;j<=text.length-3;j++) grams.add(text.slice(j,j+3));
      const cells=Array(10).fill(0), bits=[];
      for(const t of grams){
        let h=2166136261;
        for(let j=0;j<t.length;j++) h=Math.imul(h^t.charCodeAt(j),16777619);
        const bit=((h^(h>>>16))>>>0)%60;
        cells[bit/6|0]|=1<<(bit%6); bits.push(bit);
      }
      return {grams,bits,key:alphabet[Math.min(63,grams.size)]+cells.map(x=>alphabet[x]).join('')};
    }
    function similarPrint(x,y,known) {
      if(known){
        let shared=0;
        x.grams.forEach(t=>{if(known.has(t))shared++;});
        return shared*9>=4*(x.grams.size+known.size);
      }
      const m=alphabet.indexOf(y[0]), n=x.grams.size;
      if(n*5<4*m || (m<63 && 5*m<4*n)) return false;
      let possible=0;
      for(const bit of x.bits) if(alphabet.indexOf(y[1+(bit/6|0)]) & 1<<(bit%6)) possible++;
      return 9*possible>=4*(n+m) && 5*possible>=4*n;
    }
    function proofDesk(d,g,f,b,i,k) {
      const prev=priorIssues(d,b,i), earlier=prev.filter(x=>x.printed?.[k]).slice(0,3);
      const names=[d.club,i.opp,...earlier.map(x=>x.opp),...(Array.isArray(d.table)?d.table:[]).map(x=>x?.team),...(d.squad||[]).map(p=>p?.name),
        ...f.scorers.map(p=>p.name),...f.ratings.map(p=>p.name),...earlier.map(x=>x.articles[k]?.by)].filter(Boolean);
      const norm=api.pressMask(names.concat(names.map(n=>str(n).split(/\s+/).pop()).filter(n=>n.length>1)));
      const parts=t=>str(t).split(/(?<=[.!?。！？”])\s+|\n+/u).map(t=>t.trim()).filter(Boolean);
      const prints=t=>parts(t).map(t=>fingerprint(norm(t)));
      const recent=earlier.map(x=>{
        const packed=(x.v3?.ink?.[k]||'')+(x.v3?.original?.[k]||'');
        if(packed){
          const warm=vWarm.get(x)?.[k];
          return (packed.match(/.{11}/g)||[]).map(key=>({key,grams:warm?.get(key)}));
        }
        const a=x.articles[k];
        return a ? [...(a.lines||[]),a.q].flatMap(prints) : [];
      });
      const used=p=>recent.findIndex(set=>set.some(y=>similarPrint(p,y.key,y.grams)));
      const rows=[];
      const say=(text,tag='p',cls='')=>{
        if(!str(text).trim()) return '';
        const n=rows.push({tag,cls,text:str(text)})-1;
        return '<!--press:'+n+'-->';
      };
      // A topic that was printed three issues ago must not slide past a two-issue check.
      // Count the union, not the mean of the three percentages. Ties fail.

      // AI has no access to personal notes. A rewrite may change the Korean register of
      // one complete paragraph, never its subject, quantities, order, scope or attribution.
      function revision(html){
        const source=f.draft;
        if(!source || f.desk && f.desk!==k) return '';
        const polite=t=>t.replace(/(이다|였다|했다|한다|된다|있다|없다|됐다|준다|같다|남았다|보인다|세운다)\.(?=\s|$)/gu,(_,end)=>
          ({이다:'입니다',였다:'였습니다',했다:'했습니다',한다:'합니다',된다:'됩니다',있다:'있습니다',없다:'없습니다',
            됐다:'됐습니다',준다:'줍니다',같다:'같습니다',남았다:'남았습니다',보인다:'보입니다',세운다:'세웁니다'})[end]+'.');
        for(const [n,r] of rows.entries()){
          const token='<!--press:'+n+'-->';
          if(!html.includes(token) || r.text===source || polite(r.text)!==source) continue;
          if(fails(prints(source).map(p=>({hit:used(p)})))) return '';
          return html.replace(token,say(source,r.tag,r.cls));
        }
        return '';
      }
      function proof(html,ai) {
        const chunks=[], raw=[], lead=[];
        const page=html;
        html=html.replace(/<!--press:(\d+)-->/g,(_,n,offset)=>{
          const prefix=page.slice(0,offset);
          const visible=prefix.lastIndexOf('<details')<=prefix.lastIndexOf('</details>') ||
            /^<details\s+open/.test(prefix.slice(prefix.lastIndexOf('<details')));
          const row=rows[n], tokens=parts(row.text).map(text=>{
            const p=fingerprint(norm(text));
            return {p,hit:used(p),text};
          });
          raw.push(...tokens); if(visible) lead.push(...tokens);
          return '<!--copy:'+(chunks.push({...row,tokens})-1)+'-->';
        });
        const restrict=fails(raw) || fails(lead);
        const approved=[];
        const body=html.replace(/<!--copy:(\d+)-->/g,(_,n)=>{
          const {tag,cls,tokens}=chunks[n], safe=restrict?tokens.filter(t=>t.hit<0):tokens;
          if(!safe.length) return '';
          approved.push(...safe.map(t=>t.p));
          return '<'+tag+' data-prose'+(cls?' class="'+e(cls)+'"':'')+'>'+e(safe.map(t=>t.text).join(' '))+'</'+tag+'>';
        });
        const checked=prints(ai);
        const aiOK=checked.length && !fails(checked.map(p=>({hit:used(p)})));
        return {body,approved,checked:aiOK?checked:[],short:!!raw.length && !approved.length};
      }
      function retain(accepted) {
        if(!accepted.length || !b.issues.includes(i) || !i.v3) return;
        const ink=i.v3.ink||(i.v3.ink={}), saved=ink[k]||'';
        const set=new Set(saved.match(/.{11}/g)||[]);
        if(!vWarm.has(i)) vWarm.set(i,{});
        const warm=vWarm.get(i), map=warm[k]||(warm[k]=new Map());
        for(const p of accepted){
          if(!set.has(p.key)) map.set(p.key,p.grams);
          else if(map.has(p.key) && (map.get(p.key).size!==p.grams.size || [...p.grams].some(t=>!map.get(p.key).has(t)))) map.delete(p.key);
          set.add(p.key);
        }
        const value=[...set].join('');
        if(saved!==value) {ink[k]=value;return true;}
        return false;
      }
      function legacy(nodes,accepted,safeSpread) {
        if(!nodes.length)return false;
        // Keep every original node, sentence, link and paragraph. If the first line of
        // an item is a repeat, an inline clause can put it in this match's context.
        // Never add a sentence to improve the denominator. Quotes stay verbatim.
        const classify=t=>parts(t).filter(x=>x.length>=7).map(x=>{
          const p=fingerprint(norm(x));return {p,hit:used(p)};
        });
        const records=nodes.map(el=>({el,items:classify(el.textContent)}));
        const lead=accepted.map(p=>({p,hit:used(p)}));
        const raw=()=>records.flatMap(x=>x.items);
        const repeats=()=>fails(raw().concat(lead));
        const point=day(g).split('-'), md=+point[1]+'월 '+(+point[2])+'일';
        const venue=g.home===true?'홈':g.home===false?'원정':'이번';
        const diff=Math.abs(+g.gf- +g.ga), margin=diff?diff+'골 차 '+(g.gf>g.ga?'승리':'패배'):'무승부';
        const label=g.opp+'전';
        const headers=[
          md+' '+venue+' 경기에서 '+margin+'를 기록한 뒤, ',
          g.opp+jo(g.opp,'을','를')+' 상대한 경기의 결말을 놓고 보면, ',
          '두 팀이 합쳐 '+(+g.gf+ +g.ga)+'골을 기록한 날, ',
          '우리 팀의 득점을 먼저 적어 '+score(g)+ro(score(g))+' 끝난 경기에서, ',
          '이번 '+label+'의 득실을 먼저 짚어 보면, ',
          '득점과 실점을 나란히 적은 '+venue+' 경기 기록을 펼치면, '
        ];
        const pitches=[
          '한 경기의 슈팅 수를 시즌 누계에서 역산할 수는 없기에 ',
          '선수별 리그 합계와 경기 당일의 기록을 섞지 않기 위해 ',
          '기회마다 득점 가능성이 같다고 가정하지 않고 ',
          '확인되지 않은 점유율로 경기 양상을 추측하는 대신 ',
          '동점이나 역전이 나온 시각을 최종 점수에서 읽어낼 수 없어 '
        ];
        const fiction=[
          '가상 편집부가 '+label+'의 결과를 받아 들고 적은 첫 문구는 이렇다 — ',
          md+' 경기를 놓고 꾸며 본 한마디, ',
          '이번 '+margin+'에 상상력을 보탠다면 이런 목소리도 있을 법하다 — ',
          '최종 점수 '+score(g)+'에 붙이는 가상의 논평 한 줄, ',
          '기록지 밖의 이야기를 상상으로 그려 보면, '
        ];
        const annotations=i.v3.notes||(i.v3.notes={});
        const slot=k+'/'+str(safeSpread);
        const saved=annotations[slot]||{};
        const choices={};
        let cursor=0;
        for(const [index,r] of records.entries()) {
          if(r.el.querySelector('[data-of-context]'))continue;
          if(!r.items.length||r.el.closest('.bd, .ol-chant, .ol-pp, .ol-tai, [data-ai]'))continue;
          if(saved[index]==null&&(!repeats()||r.items[0].hit<0))continue;
          const t=r.el.textContent.trim();
          const options=t.includes('이 경기는 세부 기록이 없어')?pitches:
            /^(“|「)/u.test(t)||k==='locker'||k==='terrace'||k==='whistle'&&r.el.matches('.ol-wdek')?fiction:headers;
          for(let j=0;j<options.length;j++){
            const at=saved[index]??((i.v3.p+cursor+j)%options.length), clause=options[at];
            if(!clause)break;
            const items=classify(clause+t);
            if(saved[index]==null&&(items.length!==r.items.length||items[0]?.hit>=0))continue;
            const intro=document.createElement('span');
            intro.setAttribute('data-of-context','');
            intro.textContent=clause;
            r.el.prepend(intro);r.items=items;
            choices[index]=at;cursor++;break;
          }
        }
        // In a detailed match report several independent claims can share a paragraph.
        // Extend only the matching claim with its own comparison or source. Preserve the
        // unedited text nodes so removing the inline annotations recovers the original.
        function context(t) {
          if(k==='chron')return [
            '우리 팀을 응원하는 입장에서 보면, ',
            '이번 '+margin+'를 두고 구단지 식으로 말하자면, ',
            '팬의 마음을 담아 한마디 덧붙이자면, ',
            '편집부가 '+label+'을 되짚으며 품은 생각은 이렇다 — '
          ];
          if(t.startsWith('상대의 기대 득점'))return [
            '같은 기준으로 반대편 골문을 살펴보면 ',
            '이번에는 실점과 맞춰 볼 차례로, ',
            '우리 수비가 마주한 기회를 합산하면 ',
            '상대가 만든 기회와 그 결말을 비교하면 '
          ];
          if(t.startsWith('슈팅은 '))return [
            '우리 팀을 먼저 적고 시도 횟수부터 비교하면 ',
            '두 팀의 마무리 기회를 횟수로 세어 보니 ',
            '득점과 별도로 매치센터의 시도 기록을 읽으면 ',
            '골문을 향한 시도까지 두 팀을 나란히 놓으면 '
          ];
          if(t.startsWith('점유율 '))return [
            '볼을 소유한 비중을 우리 팀 기준으로 읽으면 ',
            '공을 가진 시간의 몫을 따로 표시하면 ',
            '슈팅 기록과 구분해 볼 소유를 살펴보면 ',
            '경기 전체를 기준으로 우리 쪽 비중을 적으면 '
          ];
          if(/수비|허용한 골/.test(t))return [
            '실제 실점을 상대 기대 득점에 비춰 보면 ',
            '우리 골문 앞 장면을 기댓값으로만 평가하면 ',
            '상대가 골로 연결한 횟수에 초점을 두면 ',
            '실점의 많고 적음을 이번 경기 안에서만 따지면 '
          ];
          return [
            '이번 경기의 마무리만 놓고 보면 ',
            '득점을 기댓값과 대조한 결과로는 ',
            '시즌 평균 대신 이번 경기만 따지면 ',
            '공격에서 얻은 기회를 기준으로 보면 '
          ];
        }
        for(const [index,r] of records.entries()){
          if(!r.el.matches('.ol-pitch .tx,.ol-hbody p')||!(k==='chron'||f.record))continue;
          const node=r.el.lastChild;
          if(!node||r.el.querySelector('[data-of-context*="."]')||node.nodeType!==3||node.parentNode!==r.el)continue;
          const chunks=[...node.data.matchAll(/(^|(?<=[.!?。！？”])\s+)(\S[\s\S]*?)(?=(?<=[.!?。！？”])\s+|$)/gu)];
          const insert=[];
          for(const [j,match] of chunks.entries()){
            if(!j||match[2].length<7)continue;
            const code=index+'.'+j, line=match[2];
            if(r.el.querySelector('[data-of-context="'+code+'"]'))continue;
            if(saved[code]==null&&(!repeats()||used(fingerprint(norm(line)))<0))continue;
            const pool=context(line);
            for(let a=0;a<pool.length;a++){
              const n=saved[code]??((i.v3.p+a)%pool.length), intro=pool[n];
              if(!intro||saved[code]==null&&used(fingerprint(norm(intro+line)))>=0)continue;
              insert.push({offset:match.index+match[1].length,code,intro});
              const item=r.items.find(q=>q.p.key===fingerprint(norm(line)).key);
              if(item){item.p=fingerprint(norm(intro+line));item.hit=used(item.p);}
              choices[code]=n;cursor++;break;
            }
          }
          for(const change of insert.reverse()){
            const span=document.createElement('span');
            span.setAttribute('data-of-context',change.code);span.textContent=change.intro;
            r.el.insertBefore(span,node.splitText(change.offset));
          }
          if(insert.length)r.items=classify(r.el.textContent);
        }
        if(cursor)annotations[slot]={...saved,...choices};
        const map=i.v3.original||(i.v3.original={});
        const all=raw().map(t=>t.p);
        map[k]=Array.from(new Set([...(map[k]?.match(/.{11}/g)||[]),...all.map(t=>t.key)])).join('');
        return repeats();
      }
      return {prev,say,proof,retain,revision,legacy};
    }
    // A compact edition when no verified player, contract or league table is available.
    function pressBrief({d,g,k,a,f,pick,say}) {
      const question={
        daily:['다음 경기에서 확인할 숫자는 무엇일까?','이 결과를 어떤 경기와 나란히 놓을 수 있을까?','한 경기 뒤에도 같은 판단을 내릴 수 있을까?','이번 시즌을 돌아볼 때 이 경기를 어떻게 기억할까?'],
        whistle:['다음 승부의 첫 골은 어느 쪽에서 나올까?','한 골이 더 들어갔다면 결과가 바뀌었을까?','다음 표지에는 누구의 이름을 올리게 될까?','다시 만난다면 몇 골까지 기대해 볼까?'],
        locker:['다음 명단에서 확인하고 싶은 이름이 있나요?','선발에 변화를 준다면 어떤 자리를 먼저 볼까요?','다음 경기까지 누구의 출전 시간을 살펴볼까요?','다가오는 일정에는 어떤 조합을 기대하나요?'],
        offside:['결과를 먼저 볼까요, 슈팅 기록부터 볼까요?','같은 팀을 다시 만난다면 무엇을 바꿀까요?','다음 방송에서는 어떤 기록을 더 들여다볼까요?','이 한 경기로 평가하기 어려운 대목은 무엇일까요?'],
        pitch:['골 차와 기회 수는 같은 방향을 가리킬까?','두 팀의 유효 슈팅을 비교하면 무엇이 보일까?','승부를 읽는 데 필요한 다음 수치는 무엇일까?','한 경기의 득실과 장기 평균은 얼마나 다를까?'],
        chron:['다음 구단 일지에는 어떤 기록이 더해질까?','올 시즌 달력에 이 경기를 어떻게 적을까?','다음 소식의 주인공은 누가 될까?','같은 상대를 다시 만나면 어떤 결과를 남길까?'],
        terrace:['다음에 함께 부르고 싶은 이름이 있나요?','오늘의 기억을 편지로 쓴다면 어떻게 시작할까요?','응원석에 걸고 싶은 문구를 한 줄만 고른다면요?','다음 경기에는 어떤 장면을 제일 보고 싶나요?'],
        board:['다음에 먼저 바꾸고 싶은 자리는?','이번 결과를 놓고 한마디 한다면?','선발을 그대로 유지해도 될까요?','어떤 기록을 더 보고 결정할까요?']
      };
      const fact=g ? pick(g.opp+'전에서 '+g.gf+'골을 넣고 '+g.ga+'골을 내줬다.',
        '두 팀의 골 차는 '+Math.abs(+g.gf- +g.ga)+'골이었다.',
        '이번 경기에 기록된 득점은 양쪽을 합쳐 '+(+g.gf+ +g.ga)+'골이다.',
        '우리 팀을 앞에 놓고 읽은 최종 점수는 '+g.gf+'–'+g.ga+'이다.') : f.lead;
      return '<article class="p3-brief"><div class="s2-between"><b>'+e(name(k,d))+'</b><small>'+e(caption(d,g))+'</small></div>'+
        '<h2>'+e(a.title)+'</h2>'+say(fact)+say(pick(...question[k]))+
        (f.stats.length?'<div class="s2-row">'+f.stats.map(x=>'<b>'+e(x.label+'　'+x.us+(x.unit||'')+' / '+x.them+(x.unit||''))+'</b>').join('')+'</div>':'')+
        '<small>출처　·　경기 결과와 매치센터</small>'+'</article>';
    }
        // Papers 02 — league windows belong to the current edition, never to an older match.
    (function(){
      const wins=t=>[...'WDL'].map(x=>[...t].filter(r=>r===x).length);
      const points=t=>{const [w,d]=wins(t);return 3*w+d;};
      const formText=arr=>arr.map((n,j)=>n+['승','무','패'][j]).join(' ');
      const resultText=t=>[...t].map(x=>({W:'승',D:'무',L:'패'}[x])).join(' · ');
      // The rightmost symbol is latest (as in app.js). Only extend a short form
      // string from dated results if the two series agree on their entire overlap.
      function record(d,g,f) {
        const st=d.status||{}, n=+st.played, p=+st.points, wdl=[st.won,st.drawn,st.lost];
        if(!f.current || !d.club || !d.division || g && (!f.league || g.league===false || g.comp && g.comp!==d.division) ||
          [st.comp,st.div,st.division].some(x=>x && x!==d.division) || st.season && st.season!==d.season ||
          !natural(st.played) || !n || !natural(st.points) ||
          !wdl.every(natural) || wdl.reduce((v,x)=>v+ +x,0)!==n || 3*wdl[0]+ +wdl[1]!==p) return null;
        const vals=games(d).filter(x=>x.league!==false && (x.league===true || x.comp===d.division) &&
          (!x.comp || x.comp===d.division) && (!x.season || x.season===d.season) && (!x.club || x.club===d.club)).slice(0,6);
        const raw=str(st.form), recent=vals.every(x=>!x.aet && !x.pens && !x.shootout && !x.extraTime) &&
          new Set(vals.map(day)).size===vals.length ?
          vals.reverse().map(x=>+x.gf>+x.ga?'W':+x.gf===+x.ga?'D':'L').join(''):'';
        let seq=/^[WDL]+$/.test(raw) && raw.length<=n ? raw.slice(-6) : '';
        if(recent.endsWith(seq)) seq=recent;
        if(!seq.endsWith(recent) || seq.length>n || wins(seq).some((x,j)=>x>wdl[j])) seq='';
        return {n,p,wdl:wdl.map(Number),seq};
      }
      vStamp.daily=({d,g,f})=>{
        const r=record(d,g,f);
        if(r && r.seq.length===6 && d.division && bytes([r.n,r.p,r.seq,d.division])<=60) return [r.n,r.p,r.seq,d.division];
      };
      function column(d,r,phase) {
        const {n,p,wdl,seq}=r, st=d.status, team=d.club, [w,dr,l]=wdl.map(Number);
        const tail=seq.slice(-3), left=seq.slice(0,3), recent=points(tail), before=p-recent, earlier=points(left), all=earlier+recent;
        const mean=(x,y)=>(x/y).toFixed(2), full=mean(p,n), short=mean(all,6);
        const goals=natural(st.goalsFor)&&natural(st.goalsAgainst)?'리그 성적표에는 '+st.goalsFor+'득점과 '+st.goalsAgainst+'실점이 남았다. ':'';
        const end=d.seasonComplete || natural(st.remaining) && +st.remaining<6;
        const along=end ? '시즌을 결산할 때는 서로 겹치지 않는 세 경기씩 묶어 첫 구간과 마지막 구간을 비교하고 싶다.' :
          '다음 여섯 경기를 모두 치른 날, 그때 새로 얻은 승점과 지금의 '+all+'점을 견줘 보자.';
        if(seq.length!==6) return null;
        if(phase===0) return ['세 경기의 무게',
            `${team}의 시즌을 돌아보며 먼저 동그라미를 친 곳은 성적표 맨 오른쪽 세 칸이다. ${resultText(tail)}. 이 세 경기에서 얻은 승점은 ${recent}점이다. ${n}경기의 평균만 읽고 지나쳤다면 그 안에 어떤 결과가 나란히 놓였는지 눈에 잘 들어오지 않았을 것이다.`,
            `지난 세 경기를 떼어 내면 ${n-3}경기에서 모은 승점 ${before}점이 남는다. 앞선 이 구간의 경기당 승점은 ${mean(before,n-3)}점이다. 마지막 세 경기만 놓고 보면 경기당 ${mean(recent,3)}점이 된다. 서로 한 경기도 겹치지 않게 나눈 두 구간이다. 다만 한쪽은 단 한 번의 승리로도 평균이 한 점씩 움직일 만큼 짧다. 한쪽 평균만 보고 나머지 경기의 의미를 지우고 싶지는 않다.`,
            `이번에는 바로 앞 세 경기만 따로 펼쳐 보자. ${resultText(left)} 순으로 승점 ${earlier}점을 쌓았다. 그 뒤의 세 경기와 길이를 맞추니 승점 차는 ${Math.abs(earlier-recent)}점이다. ${earlier===recent?'두 구간이 만들어 낸 승점의 크기는 같았다.':earlier<recent?'뒤의 세 경기가 승점표에 더 큰 몫을 보탰다.':'앞의 세 경기에서 더 많은 승점을 챙겼다.'} 이 여섯 경기에서 모은 승점은 모두 ${all}점이다.`,
            `이 셈법에 의문을 제기할 수도 있다. ${goals}한 골 차로 끝난 경기와 큰 점수 차가 난 경기는 같은 승패 표시 뒤에 숨는다. 승점이 얼마나 쌓였는지를 보고 공격이나 수비의 변화까지 짐작했다가는 순서를 거꾸로 짚을 수 있다. 각 경기에서 넣고 내준 골을 살펴봐야 할 대목이다.`,
            `${along} 같은 길이의 두 구간을 펼쳐 본 다음에는 꼭 이 질문을 남겨 두고 싶다. 승리를 거둔 날이 늘었을까, 비겨서 한 점을 챙긴 날이 늘었을까. 그 답을 듣기 전에는 세 경기로 시즌 전체를 평가하기 이르다.`];
        if(phase===1) return ['승점표에서 무승부를 읽는 법',
            `${team}의 승점 ${p}점을 승리와 무승부 두 칸으로 나눠 보자. 리그 ${w}승이 ${w*3}점, ${dr}무가 ${dr}점을 만들었다. 대개 성적을 이야기할 때는 몇 번 이겼는지를 먼저 묻는다. 오늘은 거꾸로 한 점을 챙기며 끝낸 날에 눈길을 주고 싶다.`,
            `리그 ${n}경기를 돌아보면서 무승부를 두고 어느 쪽도 웃지 못한 날이라고 써도 될까. 먼저 내주고 따라잡은 날과 마지막까지 앞서다가 동점을 허용한 날의 느낌은 사뭇 다를 것이다. 여기서는 확인되는 결과만 세자. 결과표 위에 승과 패를 따로 표시했더니 승부가 갈린 경기는 모두 ${w+l}경기였다.`,
            `바로 전 여섯 경기에 한해 그 구별을 다시 해 봤다. 처음 세 경기는 ${formText(wins(left))}, 뒤의 세 경기는 ${formText(wins(tail))}였다. 이 가운데 무승부로 쌓은 승점은 ${wins(seq)[1]}점이다. 나머지 ${wins(seq)[0]*3}점은 이긴 경기에서 나왔다. 한 칸에 다 적으면 ${all}점이다.`,
            `다만 모든 무승부를 승리 하나에 두 점씩 모자란 경기로 치는 셈법에는 동의하기 어렵다. 승점표의 한 칸은 뒤진 팀이 끝까지 노렸을 보상일 수도 있다. 패배를 한 점으로 바꾼 경기였을 가능성도 있기 때문이다. 어느 쪽에 더 가까웠는지는 승부가 결정된 시각과 실제 득점 순서에 달려 있다. 누적 성적으로 판별할 수 있는 범위를 넘어선다.`,
            `${along} 그때도 승리에서 생긴 승점과 무승부로 얻은 몫을 구분해 두겠다. ${short}점이라는 최근 경기당 평균에서 한 걸음 더 나아가, 실제로 어떤 상황에서 한 점을 더 얻을 수 있는지 이야기할 자료도 기다려 본다.`];
        if(phase===2) return ['평균이 가린 경기들',
            `경기당 ${full}점. ${team}의 리그 ${n}경기를 한 줄로 줄이면 이렇게 된다. ${p}점을 경기 수로 나눈 값이다. 편리한 숫자지만 여기에 가장 최근에 치른 경기의 자리는 따로 없다. 시즌 첫 경기에서 얻은 결과나 바로 전 경기에서 얻은 결과나 한 번씩만 들어간다. 이 숫자에서 잠시 눈을 떼고 달력의 끝을 뒤집어 보자.`,
            `최근 기록을 날짜 순으로 읽어 보니 ${resultText(seq)} 순이었다. 이 여섯 경기에서 얻은 승점은 전부 ${all}점, 경기당 ${short}점이다. 처음 세 경기에서 ${earlier}점을, 나중 세 경기에서 ${recent}점을 건졌다. 짧게 자르면 한 경기씩 결과를 확인할 자리가 생긴다.`,
            `이 둘을 함께 쓰려면 딱 한 가지를 기억해야 한다. 최근 여섯 경기는 이미 시즌 성적에 들어 있다. ${n>6?'양쪽 평균을 절반씩 섞으면 특정 경기의 비중만 커진다.':'두 쪽의 평균이 일치하는 데에는 이유가 있다.'} ${n>6?'최근 구간을 완전히 빼고 보니 '+(n-6)+'경기에서 '+(p-all)+'점이 남는다. 그때의 경기당 승점은 '+mean(p-all,n-6)+'점이다.':'지금은 이 여섯 경기가 시즌 기록의 전부다. 아직 별도의 앞 구간이 생기지 않았다.'}`,
            `경기의 난도까지 같았을까. 상대의 순위와 경기 장소를 하나씩 확인하지 않은 채 평균만으로 일정을 평가하기는 어렵다. ${goals}득실을 경기마다 나눠 보면 큰 점수 차로 끝난 하루가 얼마나 영향을 줬는지도 따져 볼 수 있을 것이다. 그래서 지금은 어느 쪽이 제 실력에 가까운지 판단을 미룬다.`,
            `${along} 비교할 때는 승점을 먼저 적고 각 상대의 이름과 경기 장소를 아래에 쓰겠다. 일정의 성격을 한눈에 파악한 뒤에야, 평균 한 줄의 움직임을 두고 우리가 얼마나 기대하거나 걱정해도 될지 이야기를 이어 갈 수 있겠다.`];
        return ['패하지 않은 날들의 몫',
            `승리만 남기고 리그 달력을 접으면 ${team}의 ${n}경기 가운데 ${n-w}경기가 사라진다. 그중 ${dr}경기는 한 점을 얻은 무승부였다. 이번에는 패하지 않은 날을 모두 모아 봤다. ${w}승을 더하면 ${w+dr}경기다. 이 숫자만으로는 승점 ${p}점을 모은 과정이 온전히 보이지 않는다.`,
            `빠진 것은 순서다. 최근 여섯 경기를 왼쪽부터 차례로 적으면 ${resultText(seq)}다. 이 짧은 달력에서 승점이 쌓이지 않은 날은 ${wins(seq)[2]}번이었다. 반대로 적어도 한 점을 올린 날은 ${6-wins(seq)[2]}번이다. 그날들을 통틀어 리그 표에 ${all}점이 더해졌다.`,
            `가운데에 선을 긋고 양쪽을 다시 세어 본다. 앞쪽은 ${earlier}점, 뒤쪽은 ${recent}점이다. 이긴 날은 승점 세 점, 비긴 날은 한 점이다. 패하지 않은 날을 한데 묶어 버리면 승리의 몫을 짐작하기 어렵다. 그래서 두 구간의 승리 횟수도 함께 살폈다. 앞쪽에서 ${wins(left)[0]}번, 뒤쪽에서 ${wins(tail)[0]}번 이겼다.`,
            `패배를 잘 피했다는 말이 곧 수비가 좋았다는 뜻일까. ${goals}공격이 실점 부담을 덜어 줬는지, 반대로 골을 넣기 어려운 날 수비가 버텼는지 알려면 먼저 매 경기 득실을 펼쳐야 한다. 한 골도 넣지 못한 경기와 한 골도 내주지 않은 경기를 따로 세어 보고 싶다.`,
            `${along} 그때는 패하지 않은 경기 수 옆에 승리를 거둔 횟수도 꼭 함께 적어 두자. 무승부로 쌓은 승점이 어느 정도였는지도 다시 세어 보겠다. 두 숫자가 나란히 늘었는지, 한쪽만 움직였는지에 따라 그 기간을 돌아볼 때 가장 먼저 생각나는 한 경기도 달라질 것이다.`];
      }
      function drawArt(){
        const tower=(x,y,s,r)=>`<g transform="translate(${x} ${y}) scale(${s}) rotate(${r})" fill="#291c2a">
          <path d="M-21 149L-3 10H3L20 149H11L0 38 -10 149Z"/><rect x="-44" y="-18" width="88" height="42"/>
          ${Array.from({length:21},(_,i)=>'<circle cx="'+(i%7*12-36)+'" cy="'+(Math.floor(i/7)*12-10)+'" r="4.2" fill="#ffecbf"/>').join('')}
          <path d="M-6 46l13 17h-15M-8 67l17 17h-19M-10 88l21 17h-23" fill="none" stroke="#291c2a" stroke-width="2"/></g>`;
        let city='';
        for(let j=0;j<31;j++){
          const x=23*j, top=80+(j*41)%51;
          city+=`<path d="M${x} ${top}l14-11 14 11v100h-28z" fill="#b9513b"/><path d="M${x+4} ${top+7}h5m6 0h6m-17 12h5" stroke="#edac47" stroke-width="6"/>`;
        }
        return '<svg viewBox="0 0 700 230" aria-hidden="true">'+'<path d="M0 0h700v230H0z" fill="#f5d69b"/><circle cx="480" cy="96" r="79" fill="#eda443"/>'+
          '<path d="M180 35h45m-86 17h72m164 5h88m-42-34h47" stroke="#ffecbf"/><path d="M295 47q9-2 14 8q4-9 18-10m-70 16q9-2 14 8q4-9 18-10" fill="none" stroke="#711d37"/>'+
          city+'<path fill="#7f213e" d="M206 111V47h11v65h28V68h15v48L700 90v140H0V127z"/>'+tower(111,57,1,-7)+tower(605,73,.79,6)+
          '<path fill="#2c1d2b" d="M0 64l280 80 18-16 83 22 32-15 48 18 239-32v109H0z"/><path stroke="#e38c49" stroke-width="3" d="M0 69l238 73M0 92l226 60M6 116l205 45M0 150l192 14M40 184l620-46M140 189l560-42M204 197l496-39M290 204l410-33M437 207l263-23M530 211l170-15"/></svg>';
      }
      // col-house-v1: the 편집부 칼럼 takes its drawing from its subject (five small still drawings beside the old sunset stand; no script, no animation)
      const ART_CAP={stand:'해 질 무렵의 관중석',clock:'전광판의 시계',net:'흔들린 그물',note:'기록원의 수첩',road:'원정 가는 길',glove:'골키퍼의 장갑',cupart:'진열장의 컵'};
      function drawArt2(kind){
        const sky='<path d="M0 0h700v230H0z" fill="#f5d69b"/>';
        if(kind==='cupart') return '<svg viewBox="0 0 700 230" aria-hidden="true">'+sky+'<circle cx="350" cy="96" r="88" fill="#eda443"/><path d="M0 196h700v34H0z" fill="#7f213e"/>'+
          '<path d="M288 40h124v46q0 56-62 62q-62-6-62-62z" fill="#ffecbf" stroke="#2c1d2b" stroke-width="6" stroke-linejoin="round"/><path d="M288 54h-30q-4 44 40 52M412 54h30q4 44-40 52" fill="none" stroke="#2c1d2b" stroke-width="6"/>'+
          '<path d="M338 148h24v26h-24z" fill="#2c1d2b"/><path d="M304 174h92v22h-92z" fill="#b9513b" stroke="#2c1d2b" stroke-width="5"/><path d="M318 64q4 40 30 54" fill="none" stroke="#e38c49" stroke-width="5" stroke-linecap="round"/></svg>';
        if(kind==='clock') return '<svg viewBox="0 0 700 230" aria-hidden="true">'+sky+'<circle cx="560" cy="70" r="46" fill="#eda443"/>'+
          '<path fill="#2c1d2b" d="M120 40h360v130H120z"/><path fill="#7f213e" d="M132 52h336v106H132z"/><path fill="#2c1d2b" d="M286 170h28v60h-28z"/>'+
          '<circle cx="300" cy="105" r="42" fill="#ffecbf"/><path d="M300 105V72M300 105l24 14" stroke="#2c1d2b" stroke-width="6" stroke-linecap="round" fill="none"/>'+
          Array.from({length:12},(_,i)=>'<circle cx="'+(300+35*Math.sin(i*Math.PI/6)).toFixed(1)+'" cy="'+(105-35*Math.cos(i*Math.PI/6)).toFixed(1)+'" r="2.4" fill="#711d37"/>').join('')+
          '<path fill="#ffecbf" d="M160 82h62v46h-62zM378 82h62v46h-62z"/><path stroke="#e38c49" stroke-width="3" d="M0 200h700M0 214h700"/></svg>';
        if(kind==='net') { let n=''; for(let i=0;i<=14;i++) n+='<path d="M'+(150+i*28)+' 50v140"/>'; for(let j=0;j<=5;j++) n+='<path d="M150 '+(50+j*28)+'h392"/>';
          return '<svg viewBox="0 0 700 230" aria-hidden="true">'+sky+'<circle cx="110" cy="64" r="40" fill="#eda443"/><path d="M0 190h700v40H0z" fill="#7f213e"/>'+
          '<g stroke="#b9513b" stroke-width="1.6" fill="none">'+n+'</g><path d="M142 196V42h408v154" fill="none" stroke="#2c1d2b" stroke-width="12" stroke-linejoin="round"/>'+
          '<path d="M410 92q42 18 30 62" fill="none" stroke="#711d37" stroke-width="3" stroke-dasharray="7 7"/><circle cx="436" cy="160" r="21" fill="#ffecbf" stroke="#2c1d2b" stroke-width="4"/><path d="M436 148l11 8-4 13h-14l-4-13z" fill="#2c1d2b"/></svg>'; }
        if(kind==='note') { let l=''; for(let j=0;j<7;j++) l+='<path d="M196 '+(62+j*20)+'h'+(250-(j*37)%90)+'"/>';
          return '<svg viewBox="0 0 700 230" aria-hidden="true">'+sky+'<path d="M0 176h700v54H0z" fill="#b9513b"/><path fill="#2c1d2b" d="M150 26h370v186H150z"/><path fill="#ffecbf" d="M164 36h342v166H164z"/>'+
          '<g stroke="#7f213e" stroke-width="4" stroke-linecap="round">'+l+'</g><g fill="#2c1d2b">'+Array.from({length:8},(_,i)=>'<circle cx="178" cy="'+(52+i*19)+'" r="4"/>').join('')+'</g>'+
          '<path d="M560 40l26 12-70 150-30 16 4-34z" fill="#eda443" stroke="#2c1d2b" stroke-width="4" stroke-linejoin="round"/><path d="M486 218l4-34 26 18z" fill="#2c1d2b"/></svg>'; }
        if(kind==='road') { let h=''; for(let j=0;j<12;j++){const x=j*62, t=96+(j*29)%34; h+='<path d="M'+x+' '+t+'l22-14 22 14v60h-44z" fill="#b9513b"/>';}
          return '<svg viewBox="0 0 700 230" aria-hidden="true">'+sky+'<circle cx="350" cy="92" r="62" fill="#eda443"/>'+h+'<path d="M0 150h700v80H0z" fill="#2c1d2b"/>'+
          '<path d="M300 150h100l180 80H120z" fill="#7f213e"/><path d="M350 156v14m0 14v18m0 14v14" stroke="#ffecbf" stroke-width="5"/>'+
          '<path fill="#ffecbf" d="M84 164h150v44H84z"/><path fill="#2c1d2b" d="M96 172h24v16H96zM126 172h24v16h-24zM156 172h24v16h-24zM186 172h36v16h-36z"/><circle cx="118" cy="210" r="11" fill="#eda443" stroke="#2c1d2b" stroke-width="4"/><circle cx="202" cy="210" r="11" fill="#eda443" stroke="#2c1d2b" stroke-width="4"/></svg>'; }
        if(kind==='glove') { const gl=(x,r)=>'<g transform="translate('+x+' 128) rotate('+r+')"><path d="M-44 60V-8q0-14 12-14t12 14v-34q0-14 12-14t12 14v-8q0-14 12-14t12 14v14q0-13 11-13t11 13V60q0 22-22 22h-50q-22 0-22-22z" fill="#ffecbf" stroke="#2c1d2b" stroke-width="5" stroke-linejoin="round"/><path d="M-44 44h82" stroke="#b9513b" stroke-width="9"/><path d="M-60 -6q0-13 11-13t11 13v40h-22z" fill="#ffecbf" stroke="#2c1d2b" stroke-width="5" stroke-linejoin="round"/></g>';
          return '<svg viewBox="0 0 700 230" aria-hidden="true">'+sky+'<circle cx="350" cy="40" r="52" fill="#eda443"/><path d="M0 196h700v34H0z" fill="#7f213e"/>'+
          '<path d="M40 230V30h620v200" fill="none" stroke="#2c1d2b" stroke-width="12"/>'+gl(240,-12)+gl(470,12)+'</svg>'; }
        return drawArt();
      }
      function houseCol(g,pts){
        try {
          const E=OC(); if(!E||!E.house||!g) return null;
          const D=Y.data(); if(!D) return null;
          const i=(D.recent||[]).findIndex(x=>x&&x.opp===g.opp&&+x.gf===+g.gf&&+x.ga===+g.ga); if(i<0) return null;
          const f2=facts(D,i); if(!f2) return null;
          try{columnOf(f2);}catch(_){}
          const h=E.house(colCtx(f2),colMem(D),{points:!!pts}); colSave(); return h||null;
        } catch(_) { return null; }
      }
      const pair=(l,r)=>'<div class="p3d-stat"><span>'+e(l)+'</span><b>'+e(r)+'</b></div>';
      function side(r,st) {
        const {n,p,seq,wdl}=r, [w,dr]=wdl, tail=seq.slice(-3);
        let html=pair('리그 '+n+'경기','승점 '+p+'점')+
          '<div class="p3d-pos">'+(natural(st.position)&&+st.position?'<b>'+e(st.position)+'<small>위</small></b>':'')+
          '<strong>'+formText(wdl)+([st.goalsFor,st.goalsAgainst].every(natural)?'<br>'+e(st.goalsFor)+'득점 · '+e(st.goalsAgainst)+'실점':'')+'</strong></div>'+
          '<div class="p3d-bar" aria-hidden="true">'+wdl.map((v,k)=>'<i class="p3d-'+['W','D','L'][k]+'" style="flex:'+v+'"></i>').join('')+'</div>';
        if(seq) html+='<h3>최근 '+seq.length+'경기</h3><div class="p3d-results">'+[...seq].map(x=>'<b class="p3d-'+x+'">'+resultText(x)+'</b>').join('')+'</div>'+
          pair('이전 → 최근',formText(wins(seq)));
        html+='<div class="p3d-pull">';
        if(seq.length>=3) {
          const [lw,ld]=wins(tail), sum=points(tail);
          html+='<strong>최근 세 경기 승점</strong>'+pair(resultText(tail),lw+' × 3 + '+ld+' = '+sum+'점');
          if(n>3) html+=pair('앞선 '+(n-3)+'경기',p+' − '+sum+' = '+(p-sum)+'점');
        } else html+='<strong>승점 계산</strong>'+pair('시즌 누계',w+' × 3 + '+dr+' = '+p+'점');
        return html+'</div><h3>경기당 승점</h3>'+pair('시즌 전체',(p/n).toFixed(2))+
          (seq?pair('최근 '+seq.length+'경기',(points(seq)/seq.length).toFixed(2))+'<small>최근 '+seq.length+'경기는 시즌 전체에 포함</small>':'');
      }
      vPress.daily=({d,g,f,phase,prev,say,pick,inPaper})=>{
        if(!f.current) return '';
        const r=record(d,g,f), st=d.status||{};
        let title='', body='', why='';
        // col-house-v1 (jacob 12-22 '이 칼럼 너무 맨날 똑같아'): the 편집부 칼럼 is written about one thing that happened in THIS match (mod-olcol house()),
        //   a subject not used in the last ten issues; the four 승점 pieces stay as one subject among them ('points').
        const hz=houseCol(g,!!(r&&r.seq.length===6)), own=!!(hz&&!hz.points&&hz.paras&&hz.paras.length);
        if(own) {
          title=hz.title; body=hz.paras.map(t=>say(t)).join('');
          if(!inPaper) why=r?side(r,st):pair(d.club+' · '+g.opp,g.gf+' – '+g.ga);
        } else if(r) {
          const {n,p,seq,wdl}=r, all=points(seq), full=column(d,r,phase);
          if(full) {
            const old=prev.map(x=>x.v3?.daily).find(x=>Array.isArray(x) && x[0]===n-6 && x[1]===p-all && x[3]===d.division && /^[WDL]{6}$/.test(x[2]));
            if(old) {
              const then=points(old[2]);
              why='<div class="p3d-check"><b>지난 질문 · 여섯 경기씩</b>'+pair('이전 여섯 경기',then+'점')+pair('이후 여섯 경기',all+'점')+'</div>';
            }
            title=full[0];
            body=full.slice(1).map(t=>say(t)).join('');
          } else {
            title='승점 '+p+'점을 만든 '+n+'경기';
            body=say(pick('리그 '+n+'경기에서 '+formText(wdl)+'를 기록했다. 승리로 모은 승점은 '+wdl[0]*3+'점이다.',
              '한 번 이길 때마다 승점 세 점을 더했다. 여기에 '+wdl[1]+'번의 무승부로 얻은 '+wdl[1]+'점을 보탰다.',
              '지금까지 리그에서 얻은 승점을 경기 수로 나누면 '+(p/n).toFixed(2)+'점이다.',
              '한 점 이상을 가져간 날을 세어 봤다. 리그 '+n+'경기 가운데 '+(wdl[0]+wdl[1])+'번이었다.'));
          }
          if(!inPaper)why+=side(r,st);
        } else if(g && natural(g.gf) && natural(g.ga) && g.opp) {
          // A cup score can support match analysis, never a league-points calculation.
          title=g.opp+'전 · 점수표 밖의 질문';
          const stats=f.stats.filter(x=>x && x.label && x.us!=null && x.them!=null);
          body=say(pick('이날 두 팀의 득점 차는 '+Math.abs(g.gf-g.ga)+'골이다. 공격 기회의 차이도 이만큼이었을까?',
            '이번 경기에서 두 팀은 모두 '+(+g.gf+ +g.ga)+'골을 넣었다. 득점 기회가 어느 쪽에 더 많았을지 기록을 더 읽어 보고 싶다.',
            d.club+'의 '+g.gf+'득점과 '+g.ga+'실점. 다음에 같은 상대를 만나면 어떤 숫자를 먼저 들여다볼까?',
            '최종 점수만 보고 경기 내내 어느 쪽이 주도권을 쥐었는지 짚기는 어렵다. 시간대별 슈팅 기록까지 살펴보고 싶다.'));
          if(!inPaper)why=pair(d.club+' · '+g.opp,g.gf+' – '+g.ga)+stats.slice(0,4).map(x=>pair(x.label,x.us+(x.unit||'')+' / '+x.them+(x.unit||''))).join('');
        } else return '';
        return '<article class="p3d"><header class="p3d-mast"><span>'+e(d.club)+'</span><b>승부의 이면</b><span>'+
          e([d.season,g?day(g):d.gameDate].filter(Boolean).join('　·　'))+'</span></header>'+
          '<div class="p3d-body"><div><span class="p3d-label">'+e([r?d.division:g&&g.comp,own||r&&r.seq.length===6?'편집부 칼럼':'편집부 단신','가상 기고'].filter(Boolean).join('　/　'))+
          '</span><h2>'+e(title)+'</h2><div class="p3d-column">'+body+'</div></div><aside>'+why+
          '<figure>'+drawArt2(own?hz.art:'stand')+'<figcaption>'+e(ART_CAP[own&&ART_CAP[hz.art]?hz.art:'stand'])+'　·　편집부 삽화</figcaption></figure></aside></div></article>';
      };
      styles.push(`
  .s2 .p3d{background:#f6f0de;color:#241f1e;padding:0 clamp(15px,2.2cqw,33px);font-size:clamp(16px,1.4cqw,18px);margin:auto;max-width:1280px;border-radius:3px;overflow-wrap:anywhere}
  .s2 .p3d-mast{display:grid;align-items:center;grid-template-columns:1fr 1.45fr 1fr;gap:12px;padding:14px 0;border-bottom:4px double #362f26;font:bold 14px/1.5 Arial,"Malgun Gothic",sans-serif}
  .s2 .p3d-mast b{font:900 clamp(30px,4.7cqw,48px)/1.1 var(--ser);letter-spacing:-.06em;text-align:center}
  .s2 .p3d-mast span:last-child,.s2 .p3d-pos strong,.s2 .p3d-stat b{text-align:right}
  .s2 .p3d-body{display:grid;grid-template-columns:minmax(0,64fr) minmax(0,36fr);gap:clamp(14px,2cqw,28px);padding:22px 0}
  .s2 .p3d-body aside{border-left:1px solid #bbad96;padding-left:clamp(12px,2cqw,28px);line-height:1.55;font-variant-numeric:tabular-nums}
  .s2 .p3d-body h2{font:800 clamp(26px,3.25cqw,33px)/1.42 var(--ser);letter-spacing:-.045em;color:inherit;margin:3px 0 10px}
  .s2 .p3d-body h3{font:800 1.15em/1.5 var(--ser);margin:16px 0 6px;color:inherit}
  .s2 .p3d-column p{max-width:43em;margin:.9em 0;font:500 1em/1.85 var(--ser);letter-spacing:-.02em;color:inherit;word-break:keep-all;overflow-wrap:anywhere}
  .s2 .p3d-column p:first-child{font-weight:700}
  .s2 .p3d-body figure{margin:18px 0 5px}
  .s2 .p3d-body svg{display:block;width:100%;height:auto}
  .s2 .p3d-body small,.s2 .p3d-body figcaption{font:normal 13px/1.55 Arial,"Malgun Gothic",sans-serif;color:#5f5548}
  .s2 .p3d-body figcaption{text-align:right;padding-top:5px}
  .s2 .p3d-label{color:#802039;font-size:14px;font-weight:bold}
  .s2 .p3d-stat,.s2 .p3d-pos{display:flex;align-items:center;justify-content:space-between;gap:10px}
  .s2 .p3d-stat{font-size:.94em;margin-top:4px}
  .s2 .p3d-pos{margin:8px 0 0;padding-top:8px;border-top:1px solid #39342e}
  .s2 .p3d-pos>b{font:900 3.5em/1.1 var(--fat);letter-spacing:-.055em;color:#802039}
  .s2 .p3d-pos>b small{font:800 .39em var(--ser);color:inherit}
  .s2 .p3d-bar{display:flex;height:8px;margin-top:9px}
  .s2 .p3d-results{display:flex;gap:5px;margin:5px 0}
  .s2 .p3d-results b{flex:1;text-align:center;padding:5px 0;color:#fff;border-radius:2px}
  .s2 .p3d-W{background:#236756}.s2 .p3d-D{background:#5e564f}.s2 .p3d-L{background:#902f42}
  .s2 .p3d-check,.s2 .p3d-pull{margin:15px 0 10px;padding:11px 14px;color:#63213a;background:#ece2ce;border-left:4px solid #8d283d}
  .s2 .p3d-check{margin-top:0;color:#174b43;background:#dce4d6;border-color:#236756}
  @container stand2 (max-width:899px){
    .s2 .p3d-body{display:block}
    .s2 .p3d-body aside{border:0;border-top:1px solid #bbad96;padding:15px 0 0;margin-top:14px}
    .s2 .p3d-mast{grid-template-columns:1fr 1fr;gap:8px}
    .s2 .p3d-mast b{grid-column:1/-1;grid-row:1}
    .s2 .p3d-body figure{max-width:460px;margin-inline:auto}
  }
  `);
    })();
    // Inside Pitch. Never join two event counts from different populations into one ratio.
    const p3Rows = v => Array.isArray(v) ? v.filter(Boolean) : [];
    const p3Same = (x,y) => str(x).trim().normalize('NFC').toLowerCase() === str(y).trim().normalize('NFC').toLowerCase();
    function p3Scope(d,r) {
      return !!r && (!r.season || p3Same(r.season,d.season)) && (!r.team || p3Same(r.team,d.club)) &&
        (!r.club || p3Same(r.club,d.club)) && (!r.division || p3Same(r.division,d.division));
    }
    function p3Detail(d,p) {
      if (!p || !p.id || !p3Scope(d,d.stats) || !api.squadPlayer(d,p)) return {};
      const rows=p3Rows(d.stats.players).filter(t=>p3Same(t.id,p.id));
      const r=rows.length===1 && rows[0];
      return r && p3Scope(d,r) && (!r.name || p3Same(p.name,r.name)) && r.s || {};
    }
    function p3Folio(s,labels) {
      s.pages=labels.length;
      return '<div class="p3-folio s2-row">'+labels.map((t,n)=>button('page',(n+1)+'면　'+t,str(n),s.page===n?'is-on':'')).join('')+'</div>';
    }
    (function () {
      function league(d,type) {
        if (!p3Scope(d,d.stats)) return [];
        const found=p3Rows(d.stats.league).filter(t=>+t.type===type);
        if (found.length!==1 || !p3Scope(d,found[0]) || found[0].comp && !p3Same(found[0].comp,d.division)) return [];
        const rows=p3Rows(found[0].rows), ids=new Set(), amb=new Set();
        for (const r of rows) {
          const key=str(r.id);
          if (ids.has(key)) amb.add(key);
          ids.add(key);
        }
        return rows.filter(r=>r.mine===true && r.id && !amb.has(str(r.id)) && r.name && p3Scope(d,r) &&
          api.squadPlayer(d,r) && (type!==30 ? natural(r.value) :
            (typeof r.value==='number'||/^\d+(\.\d+)?$/.test(r.value)) && +r.value>=0 && +r.value<=100))
          .map(r=>({id:r.id,name:r.name,val:type===30 ? +(+r.value).toFixed(1) : +r.value,
            pos:natural(r.pos) && +r.pos>0 ? +r.pos : null, tied:r.pos==='='}))
          .sort((x,y)=>y.val-x.val);
      }
      const rank=r=>r && r.pos ? r.pos+'위' : r && r.tied ? '공동' : '순위 미표시';
      function dots(n,won,shot=false) {
        const pct=+(100*won/n).toFixed(1);
        const marks=n<=150?'<div class="p3p-dots" aria-hidden="true">'+Array.from({length:n},(_,i)=>'<i'+(i<won?' class="hit"':'')+'></i>').join('')+'</div>':'';
        return '<div class="p3p-math"><b>'+won+'</b> / '+n+'<span>'+(won*100===pct*n?'=':'≈')+'</span><b>'+pct+'%</b></div>'+
          marks+'<div class="s2-between"><b>'+(shot?'유효 ':'성공 ')+won+'회</b><span>'+(shot?'그 외 ':'실패 ')+(n-won)+'회</span></div>'+
          '<div class="p3p-bar" aria-hidden="true"><i style="width:'+pct+'%"></i></div>';
      }
      const line=(l,r)=>'<div class="s2-between p3p-line"><span>'+e(l)+'</span><b>'+e(r)+'</b></div>';
      const pair=(l,r)=>'<div class="p3p-grid"><div>'+l+'</div><div>'+r+'</div></div>';
      const measured=(x,y)=>natural(x) && natural(y) && +y>0 && +x<=+y;
      function track(label,r,unit) {
        if(!r) return '';
        return line(label+'　'+r.val+unit,rank(r))+(r.pos && r.pos<=15 ?
          '<div class="p3p-track" aria-hidden="true">'+Array.from({length:15},(_,n)=>'<i'+(n+1===r.pos?' class="hit"':'')+'></i>').join('')+'</div>':'');
      }
      function projection(d) {
        const totals=league(d,52), rates=league(d,30), recover=league(d,67);
        const heads=totals.map(row=>{
          const detail=p3Detail(d,row), ok=measured(detail.hdc,detail.hda);
          return {row,rate:rates.find(r=>p3Same(r.id,row.id)),ok,won:ok?+detail.hdc:null,n:ok?+detail.hda:null};
        });
        return {heads,recover};
      }
      vPress.pitch=({d,g,f,s,phase,say,pick})=>{
        if(!f.current) return '';
        const {heads,recover}=projection(d), top=heads[0], other=heads.find(t=>t.ok && t.row.val!==t.won);
        const shot=f.stats.find(r=>r.label==='슈팅'), on=f.stats.find(r=>r.label==='유효 슈팅');
        const match=g && shot && on && measured(on.us,shot.us) && measured(on.them,shot.them);
        const page=s.page||0, extra=page>0;
        let head='', tag='', body='', labels;
        if (match && (!top || phase===2)) {
          labels=['슈팅','산식','두 팀 비교','출처'];
          head=['어느 팀의 슈팅이 더 자주 골문으로 향했나?', '유효 슈팅 비율의 분모','골과 유효 슈팅을 나눠 읽기','매치센터에서 확인한 범위'][page];
          tag=[g.comp,g.date,'경기 상세'].filter(Boolean).join('　/　');
          body=pair(...['us','them'].map((k,j)=>'<b>'+e(j?g.opp:d.club)+'</b>　·　유효 슈팅 / 슈팅'+
            dots(+shot[k],+on[k],true) + (page===2 ? line('득점',(j?g.ga:g.gf)+'골') : '')));
          body+=say([
            pick('같은 수의 슈팅을 가정하기 전에 두 팀이 몇 번씩 찼는지부터 살핀다.','첫 줄의 수는 골문 안쪽으로 향한 슛이다. 골 수가 아니다.','점수판을 잠시 덮고 양 팀의 슈팅이 어디까지 갔는지 보자.','슛이 많아도 그중 골문을 향한 비율은 낮을 수 있다.'),
            pick('유효 슈팅을 전체 슈팅으로 나눈 뒤 백분율로 바꿨다.','양쪽 모두 해당 팀이 시도한 슈팅만을 분모로 삼았다.','팀마다 전체 시도 수가 다를 수 있어 두 열을 따로 계산한다.','한 팀의 유효 슈팅을 두 팀의 시도 합계로 나누지는 않는다.'),
            pick('유효 슈팅도 골키퍼에게 막힐 수 있다.','슈팅이 골문으로 향했다는 기록만으로는 득점 장면을 가릴 수 없다.','득점과 유효 슈팅의 차이를 전부 선방으로 해석할 수는 없다.','골로 이어진 슈팅을 알려면 장면을 하나씩 확인해야 한다.'),
            pick('두 팀의 전체 슈팅과 유효 슈팅을 모두 확인한 경기다.','시즌 누적치는 이번 경기의 계산에 넣지 않았다.','기록은 경기 단위다. 슈팅 위치를 추정해 그리지 않았다.','어떤 거리에서 찼는지는 이 두 수치에 담겨 있지 않다.')
          ][page]);
        } else if (top) {
          const {row,rate,ok,won,n}=top, player=api.squadPlayer(d,row);
          const pct=ok ? +(100*won/n).toFixed(1) : null;
          const differing=!!(row.pos && rate && rate.pos && row.pos!==rate.pos);
          const comparison=recover.slice(0,2).map(r=>'<b>'+e(r.name)+'　'+r.val+'회 · '+rank(r)+'</b>').join('');
          const rowLine=t=>line(t.row.name+'　·　리그 '+t.row.val+'회',t.ok?'상세 '+t.won+' / '+t.n:'상세 시도 미확인');
          tag='선수 분석　/　'+row.name+(natural(player.number) && +player.number?'　·　'+player.number+'번':'');
          labels=['오늘의 질문','산식','비교','출처'];
          head=[differing ? '헤더 성공 '+rank(row)+', 성공률은 왜 '+rank(rate)+'일까?' : '헤더 성공 횟수와 성공률은 어떻게 다를까?',
            '헤더 한 번의 무게','같은 팀, 두 가지 집계','순위표와 선수 상세 읽는 법'][page];
          if (!extra || page===1) {
            const left=ok ? '<div class="s2-between"><b>선수 상세</b><span>헤더 '+n+'회 시도</span></div>'+dots(n,won)+
              (n<=150 ? '<small>점 하나당 헤더 한 번　·　민트색은 성공</small>' : '') : '<b>선수 상세</b>'+line('헤더 시도','유효한 분모 없음');
            const right='<div class="s2-between"><b>리그 순위표</b><span>눈금　1–15위</span></div>'+
              track('성공 횟수',row,'회')+track('성공률',rate,'%')+
              say(!rate && !extra ? pick('리그 성공률이 없어 성공 횟수만 확인했다.','리그에서 성공률까지 비교하려면 별도 표가 필요하다.','성공한 횟수만으로 성공률의 순위를 알 수는 없다.','시도 횟수에 해당하는 리그 분모는 확인되지 않았다.') : !extra ? pick('첫 표는 성공한 횟수로, 둘째 표는 전체 시도 중 성공한 비율로 줄을 세운다.','공중볼을 따낸 수와 경합에 성공한 비율은 다른 질문의 답이다.','시도가 많을수록 성공 횟수가 늘 기회도 많다. 성공률은 그 기회까지 따진다.','얼마나 자주 따냈는지와 몇 번 만에 따냈는지를 나눴다.') :
                pick('리그 순위는 리그가 매긴 숫자 그대로다. 상세 기록으로 순위를 다시 계산하지 않았다.','분모는 같은 선수의 상세 통계 안에서만 찾는다.','같은 이름 아래 두 숫자가 보여도 표가 다르면 나눗셈을 멈춘다.','리그 순위와 별개로 상세 통계만 떼어 검산한 결과다.'));
            body=pair(left,right);
            if (!extra && recover.length>=2) body+='<div class="p3p-compare s2-between"><span>같은 팀 비교　/　리그 소유권 획득</span>'+comparison+'</div>';
            if (extra && ok) body+=say(pick(row.name+'의 선수 상세에는 헤더 시도 '+n+'회와 성공 '+won+'회가 적혀 있다. 나머지 '+(n-won)+'회는 성공으로 잡히지 않았다. 성공 횟수를 전체 시도로 나눈 결과는 '+pct+'%다.',
              '분모는 '+n+'회다. 여기에는 공을 따내지 못한 '+(n-won)+'회도 들어 있다. 성공한 시도만 남겨 놓고 비교하면 어느 선수나 같은 비율이 된다.',
              '성공률 '+pct+'%의 출처는 선수 상세다. 성공한 '+won+'회와 그 밖의 '+(n-won)+'회를 더하면 전체 시도 횟수를 다시 확인할 수 있다.',
              '선수 상세에서 '+won+'회라는 성공 횟수만 떼어 놓으면 도전한 양이 가려진다. 전체 '+n+'회를 나란히 놓으면 성공 비중을 읽을 수 있다.'));
          } else if(page===2) {
            const recoveries=recover.map(r=>{const x=p3Detail(d,r).pwon;return line(r.name+'　·　리그 '+r.val+'회',natural(x)?'상세 '+x+'회':'상세 미확인');}).join('');
            body=pair('<b>헤더 성공　/　상세는 성공·시도</b>'+heads.map(rowLine).join(''),
              recoveries?'<b>소유권 획득</b>'+recoveries:'<b>헤더 성공률　/　리그</b>'+heads.filter(x=>x.rate).map(t=>line(t.row.name,t.rate.val+'%')).join(''));
            if(other) body+=say(pick(other.row.name+'의 리그 헤더 성공은 '+other.row.val+'회지만 선수 상세의 성공은 '+other.won+'회다. 시도 '+other.n+'회와 짝을 이루는 쪽은 상세 수치다.',
              '두 표에서 성공 횟수가 다른 선수가 있다. '+other.row.name+'의 선수 상세에 실린 시도 수는 리그 판정에 쓰지 않았다.',
              '숫자가 어긋난다고 어느 한쪽을 곧바로 오류로 볼 수는 없다. '+other.row.name+'의 두 기록을 출처별로 표시했다.',
              other.row.name+'의 헤더 성공은 순위표와 개인 기록에서 다르게 집계됐다. 소속이 같다는 이유로 통계를 합치지 않는다.'));
            if(recover.length>1) body+=say(pick('소유권 획득을 보자. 리그 표에서 상단 두 선수의 차이는 '+(recover[0].val-recover[1].val)+'회다. 이 차이를 구할 때도 다른 표의 수치는 쓰지 않았다.',
              '소유권 획득은 횟수다. 이 표로는 한 번 도전했을 때 공을 되찾을 가능성을 알 수 없다.',
              '공을 되찾은 수는 출전 시간에 따라서도 달라질 수 있다. 이 순서가 곧 수비 능력의 순서는 아니다.',
              '같은 종목을 두 곳에서 찾을 때는 리그 표끼리, 상세 기록끼리 읽어야 기준이 흐려지지 않는다.'));
          } else {
            body=pair('<b>리그 기록</b>'+line('대회',d.division||'리그')+line('헤더 성공',row.val+'회 · '+rank(row))+
              (rate ? line('헤더 성공률',rate.val+'% · '+rank(rate)) : ''),'<b>선수 상세</b>'+line('선수',row.name)+
              (ok ? line('성공 / 시도',won+' / '+n)+line('계산 결과',pct+'%') : line('성공률','계산 보류')));
            body+=say(pick('비율은 소수 첫째 자리까지 표시한다. 동률 기호만 있는 곳은 등수를 채우지 않는다. 순위표에 오른 선수만 보고 리그 전체에서 몇 퍼센트 안에 드는지도 알 수 없다.',
              '시도 수가 다르면 같은 성공 횟수에서도 비율이 갈린다. 출전 시간이나 포지션을 고려한 평가는 별도로 해야 한다.',
              '성공 횟수가 같아도 전체 경합이 다르면 성공률은 달라진다. 표에 들지 않은 선수의 순위는 비워 둔다.',
              '리그 기록은 순서에, 선수 상세는 분수에 쓰였다. 한 선수의 표본이 리그 전체를 대표하지는 않는다.'));
          }
        } else return '';
        return '<article class="p3p"><div class="p3p-mast s2-between"><b><i></i>'+e(name('pitch',d))+'</b><span>데이터 데스크　/　'+e(d.division||d.club)+'</span></div>'+
          '<div class="p3p-top s2-between"><b>'+e(tag)+'</b><span>'+e(d.club)+'</span></div><h2>'+e(head)+'</h2>'+body+p3Folio(s,labels)+'</article>';
      };
    })();
    styles.push(`
  .s2 .p3-folio{border-top:1px solid #75888d88;margin-top:14px;padding:10px 0;gap:5px}
  .s2 .p3-folio .s2-btn{background:none;color:inherit;border-color:transparent;font-size:14px}
  .s2 .p3-folio .s2-btn:is(:hover,.is-on){background:none;color:inherit;border-color:currentColor}
  .s2 .p3p{padding:0 clamp(16px,2.25cqw,32px);color:#edf5f4;background:#182126;--mint:#6ce3c6;border:1px solid #37464c}
  .s2 .p3p .p3p-mast{border-bottom:1px solid #445257;padding:10px 0;color:#c2d1d1}
  .s2 .p3p-mast b{font-size:clamp(24px,3cqw,32px);color:#f8faf7;letter-spacing:-.045em}
  .s2 .p3p-mast i{display:inline-block;width:31px;height:23px;transform:skewX(-16deg);background:linear-gradient(90deg,var(--mint) 0 23%,transparent 23% 35%,var(--mint) 35% 58%,transparent 58% 70%,var(--mint) 70%);margin-right:10px}
  .s2 .p3p-top{padding-top:14px;font-size:14px}.s2 .p3p-top b,.s2 .p3p-line b,.s2 .p3p .p3-folio .is-on{color:var(--mint)}
  .s2 .p3p h2{font-size:clamp(24px,3.2cqw,37px);line-height:1.28;margin:6px 0 16px;letter-spacing:-.05em}
  .s2 .p3p-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}
  .s2 .p3p-grid>div{padding:16px 20px;background:#202e34;border:1px solid #3a4b52;border-radius:5px}
  .s2 .p3p-line{padding-block:10px}.s2 .p3p-line b{font-size:18px}
  .s2 .p3p-math{display:flex;align-items:baseline;font:clamp(22px,2.6cqw,34px)/1.55 var(--fat);gap:10px;color:#c3d3d5;flex-wrap:wrap}
  .s2 .p3p-math b{font:clamp(28px,3.8cqw,43px)/1.55 var(--fat);color:#f5faf9}.s2 .p3p-math b:last-child{color:var(--mint)}
  .s2 .p3p-math span{margin-left:auto}.s2 .p3p-dots,.s2 .p3p-track{display:grid;grid-template-columns:repeat(25,1fr);gap:4px;max-width:368px;margin:3px auto 10px}
  .s2 .p3p-track{grid-template-columns:repeat(15,1fr);max-width:none}.s2 .p3p-track i,.s2 .p3p-dots i{background:#4e626a;aspect-ratio:1}.s2 .p3p-dots i{border-radius:50%}
  .s2 .p3p .hit,.s2 .p3p-bar i{background:var(--mint)}.s2 .p3p-bar{background:#4e626a;height:12px;margin:10px 0}.s2 .p3p-bar i{display:block;height:100%}
  .s2 .p3p p{font-size:16px;line-height:1.65;color:#dfedee;margin:12px 0 0}.s2 .p3p small{color:#c5d6d9;font-size:13px}
  .s2 .p3p-compare{margin-top:16px}.s2 .p3p-compare span{color:#9bdece}
  @container stand2 (max-width:750px){.s2 .p3p-grid{grid-template-columns:1fr}}
  `);
    // The locker and the red top share an original two-colour kit, never a player image.
    function p3Jersey(p,light) {
      const [dark,mid,lit,ink]=light ? ['#c87a21','#f7af29','#ffd770','#701b38'] : ['#55132c','#932143','#b83a53','#fff2d1'];
      const word=str(p.name).trim().split(/\s+/).pop().toUpperCase();
      const num=natural(p.number) && +p.number>0 && +p.number<1000 ? +p.number : '';
      return '<path d="M-28 3Q-1 16 28 3L69 17 104 67 74 86 61 68 65 189Q0 201 -65 189L-61 68 -74 86 -104 67 -69 17Z" fill="'+mid+'" stroke="#fff0c9" stroke-width="3"/>'+
        '<path d="M-61 68l6 -40 4 75 9 83 -22 2ZM61 67l-6 -40 -6 74 -7 86 21 1ZM-57 100L-28 162 -43 148 -51 151ZM54 119l-26 44 17 -13 6 2Z" fill="'+dark+'"/>'+
        '<path d="M-70 17l40 -14 6 10 -41 18 -35 36 -4 -1ZM70 17L30 3l-6 10 41 18 35 36 4 -1Z" fill="'+lit+'"/>'+
        '<path d="M-100 61l30 18M100 61L70 79M-64 182Q0 192 64 182M-66 19l34 -12M66 19L32 7" fill="none" stroke="'+ink+'" stroke-width="4"/>'+
        '<path d="M-28 3Q0 11 28 3Q0 39 -28 3Z" fill="'+dark+'" stroke="'+ink+'" stroke-width="3"/>'+
        '<g text-anchor="middle" fill="'+ink+'"><text y="'+(num?49:100)+'" font-size="'+Math.min(14,96/Math.max(1,word.length))+'" font-weight="900" font-family="Arial">'+e(word)+'</text>'+
        '<text y="154" font-size="'+(num>=100?58:91)+'" font-family="Anton,Arial">'+num+'</text></g>';
    }
    (function () {
      const iso=v=>{
        const t=str(v).slice(0,10);
        return /^\d{4}-\d\d-\d\d$/.test(t) && Number.isFinite(Date.parse(t)) && new Date(t).toISOString().slice(0,10)===t ? t : '';
      };
      const stamp=t=>t.slice(0,4)+'년 '+Number(t.slice(5,7))+'월 '+Number(t.slice(8,10))+'일';
      function roster(d) {
        const today=iso(d.gameDate), squad=p3Rows(d.squad).filter(p=>p.name && p3Scope(d,p));
        const con=squad.filter(p=>iso(p.contract) && (!today || iso(p.contract)>=today)).sort((p,q)=>iso(p.contract).localeCompare(iso(q.contract)));
        const end=con.length ? iso(con[0].contract) : '';
        return {today,squad,end,group:con.filter(p=>iso(p.contract)===end)};
      }
      vStamp.locker=({d,f})=>{
        if(!f.current) return null;
        const {squad,end,group}=roster(d), injured=squad.filter(p=>p.injured===true);
        const id=p=>natural(p.id) && +p.id>0 && +p.id<=4294967295 && api.squadPlayer(d,p);
        const ids=a=>a.filter(id).map(p=>+p.id);
        return [end,ids(group),injured.length<=3 && injured.every(id) && squad.every(p=>typeof p.injured==='boolean')?ids(injured):null];
      };
      function cabinets(group) {
        const rows=group.slice(0,2);
        return '<svg viewBox="0 0 '+(rows.length===1?184:360)+' 256" aria-hidden="true">'+rows.map((p,j)=>{
          const word=str(p.name).trim().split(/\s+/).pop().toUpperCase();
          return '<g transform="translate('+(8+j*176)+' 0)"><rect y="7" width="169" height="242" fill="#644960"/><rect x="4" y="10" width="161" height="237" fill="#39273f"/>'+
            '<path d="M10 14v200m15 0V14m15 0v200m15 0V14m15 0v200m15 0V14m15 0v200m15 0V14m15 0v200m15 0V14m15 0v200" stroke="#533b56"/>'+
            '<path d="M8 30h151" stroke="#bd95a4" stroke-width="5"/><path d="M82 54v-7c0 -7 13 -4 10 -14s-15 -4 -15 1M82 49l-54 27h108z" stroke="#ffdad1" fill="none" stroke-width="2"/>'+
            '<g transform="translate(83 58) scale(.75)">'+p3Jersey(p,j===1)+'</g><rect x="5" y="214" width="159" height="30" fill="#211827"/>'+
            '<rect x="27" y="219" width="114" height="19" fill="#f3d7ba"/><text x="84" y="233" font-family="Arial" font-weight="800" font-size="'+Math.min(12,109/Math.max(1,word.length))+'" text-anchor="middle" fill="#29192a">'+e(word)+'</text></g>';
        }).join('')+'</svg>';
      }
      const present=(p,t)=>natural(p[t]) && !(t==='starts' && natural(p.apps) && +p.starts>+p.apps);
      const field=(p,t,u='')=>present(p,t) ? +p[t]+u : '—';
      const sheet=group=>'<div class="p3l-table"><div><span>선수단 누적</span><span>출전</span><span>선발</span><span>시간</span></div>'+
        group.map(p=>'<div><b>'+e(p.name)+'</b><span>'+field(p,'apps')+'</span><span>'+field(p,'starts')+'</span><span>'+field(p,'minutes','분')+'</span></div>').join('')+'</div>';
      const note=(h,t)=>'<div class="p3l-note"><b>'+e(h)+'</b>'+t+'</div>';
      const entry=(l,r)=>'<div class="s2-between p3l-row"><b>'+e(l)+'</b><span>'+e(r)+'</span></div>';
      vPress.locker=({d,f,s,prev,pick,say})=>{
        if(!f.current) return '';
        const {today,squad,end,group}=roster(d), prior=prev[0] && prev[0].v3 && prev[0].v3.locker;
        const page=s.page||0, changed=[], updates=[];
        if (Array.isArray(prior) && iso(prior[0])) {
          for(const id of p3Rows(prior[1])) {
            const p=api.squadPlayer(d,id);
            if (p && p.name && p3Scope(d,p) && iso(p.contract) && iso(p.contract)!==prior[0])
              changed.push(entry(p.name,prior[0]+' → '+iso(p.contract)));
          }
        }
        if(prior && Array.isArray(prior[2])) for(const p of squad) {
          if(!p.id || typeof p.injured!=='boolean' || !api.squadPlayer(d,p)) continue;
          const old=prior[2].includes(+p.id);
          if (old!==p.injured && (old || p3Rows(prior[1]).includes(+p.id)))
            updates.push(entry(p.name,p.injured?'선수단 부상 표시 추가':'선수단 부상 표시 해제'));
        }
        const moves=[];
        for(const [key,verb] of [['arrivals','합류'],['departures','이탈']]) {
          for(const r of p3Rows((d.market||{})[key])) {
            const date=iso(r.date);
            if (!r.player || !date || !today || date>today || r.season && !p3Same(r.season,d.season)) continue;
            moves.push(entry(r.player,[date,r.loan?'임대':'',verb].filter(Boolean).join(' · ')));
          }
        }
        const injured=[...new Set([...squad.filter(p=>p.injured===true).map(p=>p.name),...p3Rows(d.injuries).map(x=>x.player).filter(Boolean)])];
        const n=group.length, [one,two]=group;
        const pair=n===2 && group.every(p=>['apps','starts','minutes'].every(t=>present(p,t)));
        let html='';
        if (!n) {
          if (!moves.length && !injured.length && !changed.length) return '';
          html='<h2>선수단 소식</h2>'+moves.join('')+changed.join('')+injured.map(x=>entry(x,'부상 명단')).join('')+
            say(pick('부상 명단만으로 복귀 날짜를 짚기는 어렵다.','선수 이동과 다음 경기의 선발 명단은 별개다.','다음에 확인할 기록은 공식 경기 출전이다.','선수단에 이름을 올린 뒤 첫 출전까지 얼마나 걸릴까?'));
          s.pages=1;
        } else if(!page) {
          const names=group.slice(0,2).map(p=>p.name).join(' · ');
          const same=pair && +one.starts===+two.starts;
          html='<div class="p3l-spread"><div><div class="p3l-slip">계약서에 적힌 날짜<b>'+end.replace(/-/g,'.')+'</b></div>'+
            '<div class="p3l-art">'+cabinets(group)+'</div><small>선수단 등록 정보　·　사물함 삽화</small></div><div><b class="p3l-kicker">계약 만료 예정　/　'+n+'명</b>'+
            '<h2>'+(n>1?'같은 날 끝나는 계약,<br>'+(n===2?'두':n)+' 자리는 어떻게 될까?':'계약 만료일, 그다음은?')+'</h2>'+
            (changed.length ? note('지난 호와 달라진 만료일',changed.join('')) : '')+
            say(pick((n<=2?names+'의 계약 만료일은 ':n+'명의 계약서에 적힌 만료일은 ')+stamp(end)+'이다.'+(same?' 두 선수 모두 이번 시즌 선발은 '+one.starts+'회였다.':''),
              '기용 기록부터 펼쳐 보자. '+stamp(end)+'에 계약이 끝나는 선수는 '+n+'명이다.',
              '구단이 등록한 계약을 만료일 순으로 놓으면 '+stamp(end)+'이 첫 줄에 온다.',
              '달력에 표시해 둘 날은 '+stamp(end)+'이다. 이날 만료되는 계약을 한데 모았다.'))+
            sheet(group)+note('편집부가 확인한 범위',say(pick('만료일과 출전 기록까지다. 재계약을 논의 중인지, 팀을 떠날지는 아직 알 수 없다.',
              '출전이 많고 적은 것으로 다음 계약의 조건을 가늠할 수는 없다.',
              '계약서의 날짜는 협상 진행 상황까지 알려 주지 않는다.',
              '정해진 건 현재 계약의 기한이다. 선수의 의중은 계약서만으로 알 수 없다.')))+'</div></div>';
        } else if(page===1) {
          html='<h2>출전 수 옆에 선발 횟수를 놓다</h2>'+sheet(group);
          if(pair) html+=say(pick(one.name+'의 '+one.apps+'경기와 '+two.name+'의 '+two.apps+'경기. 출전 수만 비교하면 두 선수가 얼마나 오래 뛰었는지 알기 어렵다. 시간으로 옮겨 적으면 각각 '+one.minutes+'분과 '+two.minutes+'분이다.',
            '두 사람의 누적 출전 시간 차이는 '+Math.abs(one.minutes-two.minutes)+'분이다. 교체 출전 때 몇 분씩 뛰었는지는 개인별 경기 기록을 열어야 보인다.',
            '경기 수부터 보면 두 선수는 '+Math.abs(one.apps-two.apps)+'경기 차이다. 선발 횟수까지 더해 읽으면 감독이 처음부터 맡긴 기회가 얼마나 되는지도 보인다.',
            '두 이름 옆에 선발 기록을 다시 적었다. '+one.name+' '+one.starts+'회, '+two.name+' '+two.starts+'회다. 출전 한 번의 길이는 누구에게나 같지 않다.'));
          html+=say(pick('시즌 전체를 더한 수치로는 최근 몇 경기의 선택을 따로 볼 수 없다. 선발 명단이 바뀌었는지는 경기별로 대조할 일이다.',
            '선발과 교체를 나누는 것만으로는 그날 맡은 역할까지 특정하기 어렵다.',
            '계약이 끝나는 날과 경기장에 나간 횟수 사이에 인과관계가 있다고 보기는 이르다.',
            '당장 출전 기록이 바뀌더라도 그 이유가 계약 때문이라는 근거는 없다.'));
        } else if(page===2) {
          html='<h2>이동과 부상</h2>'+note('날짜가 확인된 이동',moves.join('')||entry('확인된 내역','—'))+
            note('선수단 부상 명단',injured.map(x=>entry(x,'부상 표시')).join('')||entry('명단에서 확인한 이름','—'))+updates.join('')+
            say(pick('이동은 실제 날짜가 지난 거래만 적었다. 부상 표시가 사라져도 그날 경기에 나갔다는 뜻은 아니다.',
              '부상 소식과 실전 출전은 따로 확인해야 한다. 등록 정보에 없는 복귀일은 비워 둔다.',
              '입단이나 이탈을 앞둔 거래는 이 명단에서 뺐다. 실제로 유니폼을 입은 시점은 출전표에서 확인한다.',
              '거래일은 경기 출전일이 아니다. 마찬가지로 부상 표시만 보고 현장에 나설 날을 정할 수 없다.'));
        } else {
          html='<h2>다음 호에서 대조할 두 가지</h2>'+note('지난 호와 달라진 만료일',changed.join('')||entry('선수 ID로 확인한 날짜 변경','—'))+
            say(pick('같은 선수의 계약 종료일이 달라지면 이전 날짜와 새 날짜를 나란히 싣는다. 명단에서 이름이 빠진 것만으로는 다른 구단으로 옮겼다고 쓸 수 없다.',
            '선수의 이름이 같아도 등록 번호가 일치하지 않으면 이전 계약과 이어 붙이지 않는다. 날짜 변경과 새 계약의 조건은 따로 살필 문제다.',
            '다음 기용의 실마리는 경기 기록에 있다. 실제 선발 출전이 추가될지, 계약 날짜가 달라질지 두 항목을 따로 살핀다.',
            '먼저 바뀔 기록은 출전 시간일까, 계약 종료일일까? 다음 명단을 받을 때까지 판단은 미룬다.'))+sheet(group);
        }
        return '<article class="p3l"><div class="p3l-mast s2-between"><b>'+e(name('locker',d))+'</b><span>구단 취재 수첩　/　'+(n?'계약편':'선수단')+'</span></div>'+
          html+(n?p3Folio(s,['계약','기용','이동과 부상','후속 확인']):'')+'</article>';
      };
    })();
    styles.push(`
  .s2 .p3l{background:#f8eee6;color:#332436;padding:0 clamp(16px,2.3cqw,34px)}
  .s2 .p3l-mast{padding:16px 0;border-bottom:1px solid #644960;font-weight:bold;color:#713f69}
  .s2 .p3l-mast b{font:italic 800 clamp(27px,4cqw,42px)/1.23 var(--ser);letter-spacing:-.055em;color:#332436}
  .s2 .p3l-spread{display:grid;grid-template-columns:minmax(0,40%) 1fr;gap:clamp(18px,2.5cqw,48px);padding-top:20px}
  .s2 .p3l-slip{padding:14px 18px;background:#432d4e;color:#f6d2b6;font-weight:bold}
  .s2 .p3l-slip b{display:block;font:clamp(30px,4.3cqw,48px)/1.3 var(--fat);color:#fff2dc;letter-spacing:.035em}
  .s2 .p3l-art{background:#24192f}.s2 .p3l-art svg{width:100%;height:auto;max-height:260px;display:block}
  .s2 .p3l small{display:block;color:#725a65;font-size:13px;margin-top:7px}
  .s2 .p3l h2{font:800 clamp(23px,3.15cqw,34px)/1.32 var(--ser);margin:9px 0;letter-spacing:-.05em}
  .s2 .p3l p{font-size:16px;line-height:1.62;margin:8px 0;color:inherit}
  .s2 .p3l-table{border-block:1px solid #775c73;margin:12px 0}
  .s2 .p3l-table>div{display:grid;grid-template-columns:1fr 52px 52px 69px;gap:5px;padding:7px 0;text-align:right}
  .s2 .p3l-table>div>*:first-child{text-align:left}.s2 .p3l-table>div:first-child{font-size:14px;color:#73516a}
  .s2 .p3l-table>div+div,.s2 .p3l-row{border-top:1px solid #b69dab;padding:7px 0}
  .s2 .p3l-note{padding:10px 14px;border-left:3px solid #783954;background:#ebdadb;margin:10px 0}
  .s2 .p3l-kicker,.s2 .p3l-note>b,.s2 .p3l .p3-folio .is-on{color:#762947}
  .s2 .p3l-note p{font-size:15px;margin:4px 0}
  @container stand2 (max-width:730px){.s2 .p3l-spread{grid-template-columns:1fr}.s2 .p3l-table>div{grid-template-columns:1fr 36px 36px 56px}}
  `);
    // Chronicle. Follow both marks by ID. Totals never tell us the order of two events.
    (function () {
      const rows=x=>Array.isArray(x)?x.filter(Boolean):[];
      const count=x=>natural(x)?+x:null;
      const ident=p=>p && p.id!=null && str(p.id).trim() && str(p.id)!=='0'?str(p.id):null;
      const match=(d,p)=>p && p.name && count(p.apps)>0 && api.squadPlayer(d,p)===p;
      const role=p=>p.keeper===true || p.pos==='GK'?'g':+p.line===1 || /^(CB|RB|LB|FB|RWB|LWB)$/.test(p.pos)?'d':'a';
      const eligible=p=>ident(p) && count(p.goals)!=null && count(p.assists)!=null;
      const tied=p=>eligible(p) && +p.goals>0 && +p.goals===+p.assists;
      // [tracked ID, name, two milestones, previous G/A, current G/A, subject ID].
      vStamp.chron=({d,f,i,prev,phase})=>{
        if(!f.current) return;
        const team=rows(d.squad).filter(p=>match(d,p));
        if(!team.length) return;
        const history=prev.filter(x=>Array.isArray(x.v3?.chron));
        const old=history[0]?.v3.chron, lastID=old && old[0];
        const prior=lastID && team.find(p=>ident(p)===lastID && p.name===old[1] && eligible(p));
        const active=prior && old.slice(2,8).every(natural) && (old[6]<old[2] || old[7]<old[3]) &&
          +prior.goals>=old[6] && +prior.assists>=old[7];
        const changed=active && (old[6]<old[2] && prior.goals>=old[2] || old[7]<old[3] && prior.assists>=old[3]);
        const used=new Set(history.slice(0,3).map(x=>x.articles?.chron?.by));
        const pool=team.filter(p=>!used.has(p.name) && !(active && p===prior));
        const score=p=>phase===1&&role(p)==='d'?5000 + +p.apps:phase===2&&role(p)==='g'?5000 + +p.apps:
          phase===3 ? (count(p.assists)||0)*50+ +p.apps : tied(p)?3000 + +p.goals:
            (count(p.goals)||0)+(count(p.assists)||0)+ +p.apps/1000;
        const subject=changed?prior:(pool.length?pool:team).slice().sort((p,q)=>score(q)-score(p))[0];
        const follow=active?prior:(eligible(subject)&&role(subject)==='a'?subject:null);
        const v=follow?[ident(follow),follow.name,active?old[2]:+follow.goals+1,active?old[3]:+follow.assists+1,
          active?old[6]:+follow.goals,active?old[7]:+follow.assists,+follow.goals,+follow.assists,ident(subject)]:
          [null,'',null,null,null,null,null,null,ident(subject)];
        const by=subject.name, title=by+(changed?'의 질문에 답하다':tied(subject)?'의 다음 한 칸은?':
          role(subject)==='g'?'의 골문':role(subject)==='d'?'의 수비 기록':'의 시즌 카드');
        i.articles.chron={title,by,lines:[[subject.apps+'경기',natural(subject.goals)?subject.goals+'골':'',
          natural(subject.assists)?subject.assists+'도움':''].filter(Boolean).join(' · ')]};
        return v;
      };
      function update(v) {
        if(!v?.[0] || !v.slice(2,8).every(natural)) return '';
        const [id,n,t,u,g,a,G,A]=v, goal=g<t&&G>=t, assist=a<u&&A>=u;
        return goal&&assist?n+'의 '+t+'호 골과 '+u+'번째 도움을 함께 확인했다. 어느 쪽이 먼저였는지는 누적 기록만으로 알 수 없다.':
          goal?n+'의 시즌 '+t+'호 골이 확인됐다.':assist?n+'의 시즌 '+u+'번째 도움이 기록됐다.':'';
      }
      const marks=v=>v?.[0]?[v[6]<v[2]?v[2]+'호 골':'',v[7]<v[3]?v[3]+'번째 도움':''].filter(Boolean).join(' · '):'';
      function youth(d) {
        const players=rows(d.youth?.players).filter(p=>p.name && !p.left && !p.borrowed && !p.track?.left);
        const first=players.filter(p=>p.firstTeam===true && !p.loan && !p.onLoan && p.track?.team!=='loan' && count(p.apps)>0 &&
          players.filter(q=>ident(p)?ident(q)===ident(p):q.name===p.name).length===1 &&
          !rows(d.squad).some(q=>ident(p)?ident(p)===ident(q) && (q.name!==p.name || count(q.apps)===0):q.name===p.name && count(q.apps)===0));
        const loan=players.filter(p=>p.track?.team==='loan' && !p.firstTeam);
        return [...first.map(p=>[p.name,'이번 시즌 1군 출전 · '+p.apps+'경기']),...loan.map(p=>[p.name,'임대 중'])];
      }
      function shirt(p) {
        const no=count(p.number), label=p.name.split(/\s+/).pop();
        if(!no || no>999) return '<div class="p3c-plaque">'+e(p.name)+'<small>시즌 기록 카드</small></div>';
        return art('290 342','<rect width="290" height="342" fill="#67172e"/><circle cx="145" cy="151" r="115" fill="#f4c771" stroke="#ebb259" stroke-width="10"/>'+
          '<path d="M3 3H287V339H3ZM7 7H283V335H7Z" fill="none" stroke="#dca455"/>'+
          '<g transform="translate(145 47) scale(1.16) rotate(-5)"><path d="M-28 3Q-1 16 28 3L69 17 104 67 74 86 61 68 65 189Q0 201 -65 189L-61 68 -74 86 -104 67 -69 17Z" fill="#932143" stroke="#fff0c9" stroke-width="3"/>'+
          '<path d="M-61 68l6 -40 4 75 9 83 -22 2ZM61 67l-6 -40 -6 74 -7 86 21 1ZM-57 100L-28 162 -43 148 -51 151ZM54 119l-26 44 17 -13 6 2Z" fill="#55132c"/>'+
          '<path d="M-70 17l40 -14 6 10 -41 18 -35 36 -4 -1ZM70 17L30 3l-6 10 41 18 35 36 4 -1Z" fill="#b83a53"/>'+
          '<path d="M-100 61l30 18M100 61L70 79M-64 182Q0 192 64 182M-66 19l34 -12M66 19L32 7" fill="none" stroke="#fff2d1" stroke-width="4"/>'+
          '<path d="M-28 3Q0 11 28 3Q0 39 -28 3Z" fill="#55132c" stroke="#fff2d1" stroke-width="3"/>'+
          (label.length<=11?'<text x="0" y="49" font-family="Arial" font-weight="900" fill="#fff2d1" font-size="14" text-anchor="middle">'+e(label)+'</text>':'')+
          '<text y="158" font-family="Anton,Arial" fill="#fff2d1" font-size="'+(no>99?63:94)+'" text-anchor="middle">'+no+'</text></g>'+
          '<text x="145" y="310" font-family="Georgia" font-weight="bold" fill="#ffe3a4" font-size="17" letter-spacing="2" text-anchor="middle">CITY ARCHIVE</text><path d="M30 304h32m164 0h34" stroke="#e9b15b" stroke-width="2"/>');
      }
      vPress.chron=({d,g,f,s,i,a,prev,say,pick})=>{
        const v=i.v3?.chron;
        if(!f.current || !Array.isArray(v) || !a.by) return '';
        const p=api.squadPlayer(d,{id:v[8],name:a.by});
        if(!match(d,p) || ident(p)!==v[8]) return '';
        const current=v[0] && v[0]===ident(p);
        if(current && (+p.goals!==v[6] || +p.assists!==v[7])) return '';
        const n=p.name, G=count(p.goals), A=count(p.assists), starts=count(p.starts), apps=+p.apps, mins=count(p.minutes);
        const no=count(p.number), num=no?'등번호 '+no+'번　':'';
        const startsOK=starts!=null && starts<=apps, duration=mins>0?mins.toLocaleString('ko-KR')+'분':'';
        const detail=rows(d.stats?.players).filter(x=>ident(p)&&ident(x)===ident(p));
        const m=detail.length===1 && (!detail[0].name || detail[0].name===n) && detail[0].s || {};
        const kind=role(p);
        const stats=(kind==='d' && natural(m.hdc)&&natural(m.hda) && +m.hdc<=+m.hda?
          [['헤더 성공',m.hdc],['헤더 시도',m.hda]]:kind==='g'?[['선방',m.sv],['무실점 경기',m.cs]]:
          [['슈팅',m.shots],['키패스',m.kp]]).filter(([,value])=>natural(value));
        const ans=update(v), ask=marks(v);
        const who=prev.filter(x=>x.v3?.chron?.[0] && x.v3.chron[0]===ident(p) && x.v3.chron[1]===n);
        const old=who[0]?.v3.chron;
        const youthList=youth(d), page=s.page===2&&!youthList.length?0:Number(s.page)||0;
        const badge=art('60 60','<path d="M30 4 53 15V35Q51 49 30 57Q9 49 7 35V15Z" fill="#832340"/><path d="M14 32H46M17 26V19L27 25V18L37 25V14H41V30M21 39H39M26 45H34" fill="none" stroke="#f8d585" stroke-width="3"/>');
        const label=(k,v)=>'<div class="p3c-line"><span>'+e(k)+'</span><b>'+e(v)+'</b></div>';
        const card=(g,a)=>[natural(g)?g+'골':'',natural(a)?a+'도움':''].filter(Boolean).join(' · ');
        const mast='<header>'+badge+'<b>'+e(name('chron',d))+'</b><span>'+e(d.club)+' 구단지<br>'+e(d.season)+'　·　인물 연재</span></header>';
        const nav=['인물','기록 카드',youthList.length?'유스 소식':'','연재 수첩'].map((t,j)=>t?button('page',(j+1)+'면　'+t,''+j,page===j?'is-on':''):'').join('');
        let body='',more='';
        if(page===1) {
          body='<h2>'+e(n)+'의 시즌 카드</h2>'+label('선수단 누적',apps+'경기'+(startsOK?' · 선발 '+starts+'회':'')+(duration?' · '+duration:''))+
            (old?label('지난 기록',card(old[6],old[7])):'')+(card(G,A)?label('이번 기록',card(G,A)):'')+
            stats.map(([k,z])=>label('선수 상세 · '+k,z+'회')).join('')+(ans?say(ans):'')+(ask?label(v[1]+' · 확인할 기록',ask):'');
        } else if(page===2) {
          body='<h2>유스 소식</h2>'+youthList.map(([x,y])=>label(x,y)).join('');
        } else if(page===3) {
          const prior=prev.filter(x=>x.printed?.chron && x.articles?.chron && !x.rebuilt);
          body='<h2>연재 수첩</h2>'+(ans?say(ans):'')+(ask?label(v[1]+' · 계속 확인',ask):label('이번 인물',n))+
            [...new Set([...who.filter(x=>prior.includes(x)),...prior])].slice(0,6).map(x=>{
              const t=x.v3?.chron;
              return button('open-issue',[x.date||'시즌 중간판',x.articles.chron.title,
                t?.[0]?t[1]+' · '+card(t[6],t[7]):''].filter(Boolean).join('　')+'　↗',x.id,'p3c-book');
            }).join('');
        } else {
          const intro=pick(
            startsOK?apps+'경기 중 '+starts+'경기에 선발로 나섰다.':n+'의 시즌 출전은 '+apps+'경기다.',
            n+'의 이름이 이번 시즌 출전 기록에 '+apps+'번 올랐다.'+(startsOK?' 처음부터 뛴 경기는 '+starts+'번이다.':''),
            '출전한 경기부터 세어 보자. '+n+'의 선수단 기록에는 '+apps+'경기가 적혔다.',
            n+'의 시즌을 따라가면 지금까지 '+apps+'경기를 만난다.'+(startsOK?' 그중 선발은 '+starts+'번이었다.':''));
          const tally=G!=null && A!=null?pick('직접 넣은 골은 '+G+'개, 동료의 골을 도운 횟수는 '+A+'번이다.',
            '기록지에 남긴 공격 포인트는 '+G+'골과 '+A+'도움이다.','도움 칸에는 '+A+'개, 득점 칸에는 '+G+'개가 찍혔다.',
            '마무리로 '+G+'골을 보탰고 마지막 패스로 '+A+'도움을 올렸다.'):G!=null?pick(
            '득점 기록에는 '+G+'골이 남았다.','골을 넣은 횟수는 '+G+'번이다.','시즌 누적 득점은 '+G+'골로 집계됐다.','이번 시즌의 득점란에 적힌 숫자는 '+G+'다.'):'';
          const metric=stats.map(([k,z])=>k+' '+z+'회').join(', ');
          const detailLine=metric?pick('선수 상세에는 '+metric+'가 남아 있다.','좀 더 들여다볼 기록은 '+metric+'다.',
            '상세 기록에서 눈에 들어오는 건 '+metric+'다.','개인 기록을 한 줄 더 읽자. '+metric+'다.'):'';
          const dual=stats.length===2;
          const point=kind==='g'?'한 차례의 선방과 한 경기 전체의 무실점은 단위가 다르다.':
            kind==='d'&&stats[0]?.[0]==='헤더 성공'?'공중에서 겨룬 횟수와 거기서 이긴 횟수를 나눠 읽는다.':
            pick('두 수치만으로 다음 선택을 단정할 수 없다.','기회를 만든 횟수가 곧 득점으로 이어진 횟수는 아니다.',
              '슛을 택한 장면과 패스한 장면의 조건은 기록지에서 보이지 않는다.','어느 장면에서 누가 비어 있었는지는 이 표에 나오지 않는다.');
          const dots=(key,n)=>n==null?'':'<span>'+key+'　<b>'+n+'</b>　'+
            (n<=8?'<i aria-hidden="true">'+'● '.repeat(n)+'○</i>':'')+'</span>';
          const title=ans?'지난 호의 질문, '+n+'의 답':tied(p)?G+'골, '+A+'도움.<br>'+e(n)+'의 다음 한 칸은?':e(a.title);
          const closing=ask?v[1]+'　'+ask:current?'두 기록 모두 확인':n+'　'+apps+'경기 출전';
          body='<div class="p3c-grid"><div class="p3c-card">'+shirt(p)+'<small>선수단 기록 카드　/　'+e(n)+'</small></div>'+
            '<div><strong>우리 팀의 얼굴　　'+e(num+n)+'</strong><h2>'+title+'</h2>'+
            (ans?say(ans):'')+say(intro+' '+tally)+
            ((G!=null || A!=null)?'<div class="p3c-dots">'+dots('득점',G)+dots('도움',A)+'</div>':'')+
            label('선수단 누적'+(duration?'　·　'+duration+' 출전':''),G!=null&&A!=null&&Math.max(G,A)<=8?'○ 다음 기록':'')+
            (metric?say(detailLine+(dual?' '+point:'')):'')+
            '<div class="p3c-follow">'+(ask?'다음에 확인할 것':'이번 기록')+'　　<b>'+e(closing)+'</b></div></div></div>';
          const usage=duration?pick('그라운드에서 보낸 시간은 '+duration+'이다.','경기마다 주어진 시간이 달라도 모두 더하면 '+duration+'이다.',
            '기록지의 출전 시간을 합치면 '+duration+'에 이른다.','이번 시즌 뛰어온 시간을 분으로 적으면 '+duration+'이다.'):'';
          const onField=pick('한 선수가 뛰어온 시간을 먼저 살핀 건 골이나 도움을 기록하지 못한 순간까지 그의 시즌에 담고 싶어서다. 경기 뒤의 짧은 득점 명단에서는 찾기 어려운 대목이다.',
            '어떤 경기는 초반부터, 또 어떤 경기는 마지막 장면부터 기억에 남는다. 출전 횟수 하나에 그 모든 순간을 같은 무게로 담기는 어렵다.',
            '명단에 든 날을 모두 출전으로 세지 않았다. 이 카드의 첫 줄은 실제로 경기에 나선 날을 모아서 쓴 것이다.',
            '공 한 번 잡지 못하는 동안에도 경기의 시계는 간다. 하이라이트에서 빠진 시간까지 더해야 이 선수가 보낸 계절이 보인다.');
          const minutesNote=startsOK?pick(
            '이번 시즌 '+apps+'경기 가운데 선발 명단에 오른 날은 '+starts+'번이다.',
            '출전한 '+apps+'경기와 선발 '+starts+'경기를 구분해 기록했다.',
            '경기에 나선 횟수는 '+apps+'회다. 그 가운데 '+starts+'경기는 시작부터 함께했다.',
            '최초 명단에 올라 경기 시작부터 나선 횟수는 '+starts+'번, 전체 출전은 '+apps+'번이었다.'):'';
          const columns=[current&&ask?pick(n+'의 카드에 자리를 남겨 뒀다. '+ask+' 기록을 기다리는 자리다. 다음 호를 펼치면 다시 이 줄부터 읽을 생각이다.',
            '이번에 눈여겨볼 기록은 '+ask+'이다. '+n+'의 지난 기록을 옆에 놓고 어느 줄에 새 숫자가 찍힐지 살펴본다.',
            '수첩 한쪽에 '+n+'의 이름을 적었다. 다음으로 확인할 항목은 '+ask+'이다. 지금 적어 둔 숫자가 다음 호의 출발점이다.',
            '연재는 아직 끝나지 않았다. '+n+'에게 남은 질문은 '+ask+'이다. 답이 들어오면 앞서 쓴 대목부터 다시 들춰보려 한다.'):
            pick(n+'의 이름 옆에는 출전한 날부터 적었다.','구단지의 이번 인물은 '+n+'이다.','오늘은 '+n+'의 한 시즌을 돌아본다.',n+'의 자리를 기록지에서 찾았다.'),
            [minutesNote,usage,onField].filter(Boolean).join(' ')];
          if(dual) {
            if(kind==='g') columns.push('선방은 골문을 향한 시도 하나를 막을 때마다 센다. 한 경기에서도 여러 번 늘 수 있는 기록이다. 반면 무실점은 경기 한 편을 다 보고 나서야 적을 수 있다. 선방이 많았던 날 실점도 있었는지 궁금하다면 경기별 기록을 펼쳐야 한다.');
            else if(kind==='d' && stats[0][0]==='헤더 성공') columns.push('머리에 닿은 공이 어느 쪽으로 향했을까. 헤더 시도와 성공의 차이는 한 가지 대답을 준다. 하지만 공격 지역과 수비 지역을 구분해 주지 않는 표에서 실점을 막은 장면을 골라낼 수는 없다.');
            else columns.push(pick('슈팅은 직접 마무리를 시도한 횟수다. 키패스는 동료가 슈팅으로 이어 간 패스를 센다. 득점자 명단에 이름이 없어도, 도움 칸에 표시가 남지 않아도 다른 선수에게 골문을 두드릴 기회를 건넨 장면이 여기 들어 있다.',
              '공격을 끝내려는 발과 다음 사람에게 기회를 넘기는 발. 슈팅과 키패스를 따로 펼쳐 보니 기록지에 한 사람의 두 가지 역할이 남는다. 모든 패스가 곧바로 슛이 되는 건 아니다.',
              '키패스를 받았다고 매번 골이 나는 건 아니다. 동료가 그 공을 슛으로 마무리하면 패스가 기록에 남는다. 본인이 시도한 슈팅과는 다른 방식으로 골문에 닿았다는 뜻이다.',
              '누가 마지막에 공을 찼을까. 본인이었다면 슈팅에 표시가 남는다. 패스를 받은 동료가 슛을 했다면 앞선 패스에 눈길이 간다. 그래서 이 지면에는 두 칸이 모두 필요하다.'));
          }
          if(kind==='a' && dual) columns.push(pick('선수가 슛을 더 좋아할까, 동료를 찾는 편일까. 두 횟수의 차이가 작더라도 매번 슈팅과 패스 가운데 하나를 고를 수 있었다고 볼 수는 없다. 골문까지의 거리도 수비수의 위치도 순간마다 다르다.',
            '결정을 평가하려면 그때의 경기 장면이 필요하다. 기록표에서 읽을 수 있는 건 각 선택 뒤에 남은 횟수까지다. 다음 기회가 왔을 때 무엇을 고를지는 다시 지켜봐야 한다.',
            '한 장의 카드에는 공을 받기 전 움직임도, 상대가 열어 둔 공간도 담기지 않는다. 이 숫자는 다음 경기를 볼 때 무엇을 눈여겨볼지 알려 주는 단서다.',
            '그날 몇 번의 슈팅이 있었는지와 그중 어떤 슛이 가장 좋은 기회였는지는 다른 질문이다. 한 시즌의 합계만으로 그날의 장면을 새로 쓰지는 않겠다.'));
          columns.push(current&&ask?pick('두 칸이 다음 확인 때 함께 채워질 수도 있다. 그때는 두 기록을 모두 적겠다. 어느 쪽이 먼저였는지를 말하려면 각각의 시각이 찍힌 경기 기록이 더 필요하다.',
            '한 번에 여러 기록이 달라져도 변화한 수치만 차례로 적겠다. 기록을 펼친 순서가 경기에서 일어난 순서는 아니기 때문이다.',
            '다음에 숫자가 바뀌면 옛 카드와 나란히 놓겠다. 두 값이 같이 올랐다면 그사이 벌어진 일의 순서는 남겨 두기로 한다.',
            '누적 기록은 시계가 아니다. 다음 호에 두 답이 한꺼번에 도착해도 선수의 어느 발끝에서 먼저 시작됐는지 단정하지 않겠다.'):
            pick('다음 출전 기록이 들어오면 오늘 남긴 카드와 다시 나란히 놓아 보자.',
            '같은 자리에 다시 이름이 오르면 그때까지 얼마나 많은 경기를 더 뛰었는지 세어 보겠다.',
            '이후에 채울 칸은 다음 출전이다. 그때의 기록을 기다리며 여기서 수첩을 덮는다.',
            '다음에는 이 기록을 어디까지 늘려 갈까. 구단지는 오늘의 출전 수를 기준으로 남긴다.'));
          more='<details><summary>인물 칼럼 읽기　↗</summary><div>'+columns.map(t=>say(t)).join('')+'</div></details>';
        }
        return '<article class="p3c-paper">'+mast+body+'<footer>'+nav+'</footer>'+more+'</article>';
      };
      styles.push(`
  .s2 .p3c-paper{background:#f4ecda;color:#2a2220;padding:0 clamp(17px,2.3cqw,34px) 14px;border-radius:4px;container:p3c/inline-size}
  .s2 .p3c-paper header,.s2 .p3c-line,.s2 .p3c-paper footer,.s2 .p3c-dots{display:flex;align-items:center;flex-wrap:wrap;gap:7px 18px}
  .s2 .p3c-paper header{color:#751a36;padding:13px 0;border-bottom:4px double}
  .s2 .p3c-paper header svg{width:48px}.s2 .p3c-paper header b{font:900 clamp(27px,5cqw,53px)/1.15 var(--ser);letter-spacing:-.065em}
  .s2 .p3c-paper header span{font-weight:bold;font-size:14px;text-align:end;margin-left:auto}
  .s2 .p3c-grid{display:grid;grid-template-columns:minmax(0,31%) minmax(0,1fr);align-items:center;gap:3.5%;padding:19px 0}
  .s2 .p3c-card{transform:rotate(-1.65deg);background:#fffbeb;padding:8px;box-shadow:1px 4px 8px #63331a40;text-align:center;margin:4px auto;width:min(96%,308px)}
  .s2 .p3c-card svg{display:block;width:100%}.s2 .p3c-card small{display:block;color:#694739;font-size:13px;margin:6px}
  .s2 .p3c-plaque{background:#67172e;color:#ffd99b;font:900 28px/1.4 var(--ser);padding:42px 15px;border:6px double #ebb259}
  .s2 .p3c-plaque small{color:#fff8da}.s2 .p3c-paper strong{color:#83213e}
  .s2 .p3c-paper h2{font:900 clamp(25px,3.4cqw,38px)/1.23 var(--ser);letter-spacing:-.05em;margin:8px 0 11px}
  .s2 .p3c-paper p{font:750 clamp(16px,1.55cqw,18px)/1.65 var(--ser);max-width:43em;margin:9px 0;color:#382b26}
  .s2 .p3c-dots{gap:7px 30px;border-top:1px solid #beac91;padding-top:9px;font-size:17px;font-weight:700}
  .s2 .p3c-dots i{font-style:normal;color:#87233a;font-size:15px}
  .s2 .p3c-line{justify-content:space-between;padding:8px 0;border-bottom:1px solid #beac91;color:#615243}
  .s2 .p3c-follow{background:#eadbc0;color:#6b1d34;padding:10px 14px;margin-top:12px;border-left:4px solid #8d2c44}
  .s2 .p3c-paper footer{border-top:1px solid #705349;padding-top:7px;margin-top:12px;gap:6px}
  .s2 .p3c-paper button.s2-btn{color:#302319;background:transparent;border-color:transparent}
  .s2 .p3c-paper button:is(.is-on,:hover){color:#fff7e3;background:#7d2038}
  .s2 .p3c-paper button.p3c-book{display:block;border-color:#b99979;margin:9px 0;text-align:left}
  .s2 .p3c-paper summary{cursor:pointer;color:#821a39;font-size:16px;font-weight:bold;padding:9px 0}
  .s2 .p3c-paper details>div{margin:8px auto;max-width:44em}.s2 .p3c-paper details p{line-height:1.9}
  @container p3c (width<750px){.s2 .p3c-grid{grid-template-columns:1fr;gap:16px}.s2 .p3c-card{max-width:210px}}
  `);
    })();
    // Offside TV. Keep one league checkpoint until six *new* matches can answer it.
    (function () {
      const sum=form=>Array.from(form).reduce((n,c)=>n+(c==='W'?3:c==='D'?1:0),0);
      const gd=n=>n>0?'+'+n:String(n);
      function run(d) {
        const t=d.status||{}, n=+t.played;
        if(!natural(t.played) || !n || ![t.goalsFor,t.goalsAgainst].every(natural)) return;
        const pts=natural(t.points)&&+t.points<=n*3?+t.points:null;
        const wdl=[t.won,t.drawn,t.lost];
        const clean=wdl.every(natural) && wdl.reduce((a,b)=>a+ +b,0)===n && +t.won*3+ +t.drawn===pts;
        const league=games(d).filter(x=>x.league!==false && x.comp && x.comp===d.division && (!x.season || x.season===d.season) &&
          !x.aet && !x.pens && !x.shootout && !x.extraTime);
        const recent=new Set(league.map(g=>gameId(d,g))).size===league.length?
          league.map(x=>+x.gf>+x.ga?'W':+x.gf===+x.ga?'D':'L').reverse().join(''):'';
        const supplied=/^[WDL]+$/.test(t.form)?t.form:'';
        const all=supplied && recent && !supplied.endsWith(recent) && !recent.endsWith(supplied)?'':supplied||recent;
        const span=all.slice(-6);
        const form=span.length===6 && all.length<=n && clean && ['W','D','L'].every((k,j)=>span.split(k).length-1<=+wdl[j])?span:'';
        return {n,pts,form,all,gf:+t.goalsFor,ga:+t.goalsAgainst};
      }
      const open=(d,n)=>d.division && !d.seasonComplete && (!natural(d.status?.remaining) || d.status.remaining>=6);
      // [division, checkpoint game, target, latest game, latest six points, previous target, answer].
      vStamp.offside=({d,f,i,prev})=>{
        const t=f.current && run(d);
        if(!t) return;
        const {n,form,gf,ga,all}=t, now=form?sum(form):null;
        const last=prev.find(x=>Array.isArray(x.v3?.offside))?.v3.offside;
        const pending=d.division && last && last[0]===d.division && natural(last[1]) && natural(last[2]) &&
          natural(last[3]) && last[3]<=n && last[1]<=last[3] && last[2]<=18;
        let base=now!=null && open(d,n)?n:null, target=base!=null?now:null, past=null, answer=null;
        if(pending) {
          const elapsed=n-last[1];
          if(elapsed<6){base=last[1];target=last[2];}
          else if(form && elapsed<=all.length) {
            const block=all.slice(-elapsed).slice(0,6);
            if(block.length===6) {past=last[2];answer=sum(block);}
          }
        }
        i.articles.offside={title:past!=null?'지난 방송의 질문 · '+past+'점을 넘었을까?':
          '득실 차 '+gd(gf-ga)+', '+(now!=null?'승점 흐름은?':'무엇을 볼까?'),
          lines:['리그 '+n+'경기 · '+gf+'득점 '+ga+'실점']};
        return [str(d.division),base,target,n,now,past,answer];
      };
      vPress.offside=({d,g,f,b,i,s,say,pick})=>{
        const v=i.v3?.offside, t=f.current && run(d);
        if(!t || !Array.isArray(v) || v[0]!==str(d.division) || v[3]!==t.n) return '';
        const {n,pts,form,gf,ga}=t, diff=gd(gf-ga), points=form?sum(form):null;
        if(v[4]!==points) return '';
        const split=form && sum(form.slice(0,3)), ppg=form && (points/6).toFixed(2), avg=pts!=null?(pts/n).toFixed(2):'';
        const final=natural(v[5]) && natural(v[6]), pending=natural(v[1]) && natural(v[2]);
        const checkpoint=final?'지난 방송에서 정한 '+v[5]+'점'+(v[6]>v[5]?'을 넘었습니다.':v[6]===v[5]?'과 똑같았습니다.':'에 미치지 못했습니다.')+
          ' 이후 리그 여섯 경기의 승점은 '+v[6]+'점입니다.':'';
        const next=pending?(n===v[1]?'다음 6경기에서 승점 '+v[2]+'점을 넘을까?':'리그 '+(v[1]+1)+'–'+(v[1]+6)+'번째 경기에서 '+v[2]+'점을 넘을까?'):
          d.seasonComplete?'시즌 결산　·　리그 기록':'다음 기록　·　리그 누적';
        const stats=f.record?f.stats:[], get=k=>stats.find(x=>x.label===k);
        const shots=get('슈팅'), on=get('유효 슈팅'), xg=get('기대 득점');
        const both=shots && on && on.us<=shots.us && on.them<=shots.them;
        const face=g && games(d).find(x=>day(x)<day(g) && x.opp===g.opp && x.comp && x.comp===g.comp && (!x.season || x.season===d.season));
        const press=name('offside',d), mast='<header><b>'+e(press.replace(/\s*TV$/,''))+' <em>TV</em></b><strong>스튜디오　/　기록 토론</strong><span>가상 해설　·　'+e(d.season)+'</span></header>';
        const board='<div class="p3o-score"><div>득점<b>'+gf+'</b></div><div><strong>'+e(d.club)+'</strong><b>득실 차 '+diff+
          '</b><span>'+e(d.division||'리그')+'　·　'+n+'경기</span></div><div><b>'+ga+'</b>실점</div></div>';
        const theme=form?pick('득실 차 '+diff+', 승점 흐름은?', '최근 6경기, 어느 쪽에 무게를 둘까?', '경기당 승점은 무엇을 말해 줄까?', '승점 '+points+'점, 다음 방송의 기준은?'):
          pick('득실 차 '+diff+', 두 기록의 의미는?', '한 경기의 무게는?', '골문 앞에서 본 두 가지 숫자', '평균이 보여 주지 않는 것은?');
        const strip='<div class="p3o-strip"><b>오늘의 논점</b><h2>'+e(final?'지난 방송의 답　·　'+v[6]+'점':theme)+'</h2></div>';
        const goals=(gf/n).toFixed(2), against=(ga/n).toFixed(2);
        const aLine=form?pick(
          '최근 6경기는 '+(form.split('W').length-1)+'승 '+(form.split('D').length-1)+'무 '+(form.split('L').length-1)+'패, 승점 '+points+'점입니다. 경기당 '+ppg+'점을 얻었죠.',
          '여섯 경기 가운데 앞의 세 경기에서 '+split+'점, 뒤의 세 경기에서 '+(points-split)+'점을 모았습니다. 경기당 '+ppg+'점이네요.',
          '리그 최근 여섯 경기만 따로 떼면 합계가 '+points+'점입니다. 경기 수로 나눠 보면 '+ppg+'점이죠.',
          '지금 보고 있는 구간은 마지막 6경기입니다. 이 기간에 쌓은 승점 '+points+'점은 한 경기 평균 '+ppg+'점입니다.'):
          pick('리그 '+n+'경기에서 '+gf+'골을 넣었습니다. 경기당 득점은 '+goals+'골이죠.',
            '득점부터 볼까요. 지금까지 한 경기 평균 '+goals+'골을 기록했습니다.',
            '골문을 연 횟수는 '+gf+'번입니다. 경기 수로 나누면 '+goals+'골입니다.',
            '한 경기당 '+goals+'골을 넣은 셈입니다. 어느 경기에서 골이 나왔는지도 궁금하네요.');
        const bLine=form?pick(
          '전체 '+n+'경기는 승점 '+pts+'점, 경기당 '+avg+'점입니다. 최근 여섯 경기가 이 안에 포함된다는 점도 봐야죠.',
          '시즌 '+n+'경기 속에 방금 그 여섯 경기도 들어 있습니다. 같은 경기를 포함해 낸 리그 평균은 '+avg+'점이에요.',
          '시즌 평균 '+avg+'점을 별도 기간의 성적처럼 읽으면 안 됩니다. 비교에 쓴 기간이 6경기만큼 겹치거든요.',
          '처음부터 '+n+'경기까지의 평균은 '+avg+'점이죠. 이 계산에는 마지막 6경기의 승점도 이미 더했습니다.'):
          pick('같은 기간에 내준 골은 '+ga+'골입니다. 평균 실점은 경기당 '+against+'골이죠.',
            '반대쪽 골문도 보죠. '+ga+'실점이면 한 경기마다 평균 '+against+'골을 내준 겁니다.',
            '경기당 실점은 '+against+'골입니다. 득점만 보고 경기를 평가하기는 어렵습니다.',
            '리그 '+n+'경기에서 '+ga+'골을 허용했어요. 경기마다 '+against+'골씩 내준 꼴이죠.');
        const display=(key,topic,line,body)=>'<section><b>해설 '+key+'　/　'+e(topic)+'</b>'+say(line,'h3')+say(body)+'</section>';
        const views=()=>'<div class="p3o-views">'+display('A',form?'최근 흐름':'공격',form?pick('최근 여섯 경기에 주목하죠.','절반씩 나눠 봅시다.','마지막 구간만 따로 볼까요?','경기 수를 맞춰 보겠습니다.'):pick('득점부터 보겠습니다.','한 경기 평균 몇 골인가요?','공격 쪽은 어땠을까요?','먼저 골문을 연 횟수부터 짚죠.'),aLine)+
          display('B',form?'시즌 전체':'수비',form?pick('기간도 함께 봐야 합니다.','평균을 낸 범위는 어디까지죠?','그 경기들이 여기에도 있죠.','사실 두 구간은 겹칩니다.'):pick('실점과 나란히 놓아 볼까요?','다른 골문에선 어땠죠?','수비 기록도 궁금하군요.','실점 평균도 빼놓을 수 없죠.'),bLine)+'</div>';
        const text=(speaker,line)=>'<div class="p3o-talk"><b>'+speaker+'</b>'+say(line)+'</div>';
        const row=(k,v)=>'<div class="p3o-stat"><span>'+e(k)+'</span><b>'+e(v)+'</b></div>';
        const proof=()=>'<div class="p3o-panel"><h3>리그 누적　/　'+e(d.division||'이번 시즌')+'</h3>'+
          (avg?row('시즌 경기당 승점',pts+'점 ÷ '+n+'경기 = '+avg+'점'):'')+
          row('경기당 득점 · 실점',goals+'골 · '+against+'골')+
          (form?row('최근 여섯 경기 · 이전 → 최근',Array.from(form,c=>({W:'승',D:'무',L:'패'})[c]).join('　'))+
            row('최근 경기당 승점',points+'점 ÷ 6경기 = '+ppg+'점'):'')+
          (g?'<h3>'+e([g.comp,g.opp+'전',score(g)].filter(Boolean).join('　·　'))+'</h3>'+
            (both?row('우리 팀 · 슈팅 / 유효 슈팅',shots.us+'회 / '+on.us+'회')+row('상대 · 슈팅 / 유효 슈팅',shots.them+'회 / '+on.them+'회'):'')+
            (xg?row('우리 팀 · 득점 / 기대 득점',g.gf+' / '+xg.us)+row('상대 · 득점 / 기대 득점',g.ga+' / '+xg.them):'')+
            (face?row('같은 대회 직전 맞대결',day(face)+'　'+score(face)):'')+'':'')+'</div>';
        const decision=form?pick('오늘은 득실 차 하나로 최근 승점을 설명할 수 없다는 데까지 의견을 모았습니다. 기록을 보실 때 두 구간의 시작과 끝을 꼭 함께 확인해 주세요.',
          '승점이 움직인 속도는 확인했습니다. 왜 그런 결과가 났는지 알아보려면 각 경기의 내용까지 펼쳐 봐야 한다는 점에는 두 분 다 동의하셨습니다.',
          '이번 비교는 어느 한쪽이 더 강했다는 증거가 아닙니다. 두 평균 모두 같은 팀의 경기에서 나온 숫자라는 데 뜻을 모았네요.',
          '여섯 경기에서 얻은 점수는 확인했습니다. 앞선 경기를 포함한 시즌 전체와 나란히 놓을 때는 겹치는 구간을 빼놓지 말아야겠네요.'):
          pick('오늘은 넣은 골과 내준 골을 같은 경기 수로 나눴습니다. 두 숫자의 차이만으로는 승점이 쌓인 순서를 알기 어렵겠네요.',
            '한 경기의 득점과 시즌 평균은 다를 수 있습니다. 매번 같은 골 차가 났다고 읽어서는 안 되겠죠.',
            '득점과 실점을 함께 놓고도 무승부 횟수를 셀 수는 없겠네요. 경기마다 얻은 결과는 따로 봐야 합니다.',
            '시즌 전체를 보는 두 가지 기준을 살펴봤습니다. 합계와 평균을 읽고 나면 개별 경기의 내용이 남습니다.');
        const script=()=>text('진행',pick(echo()+' 득실 차와 승점 중 어떤 기록부터 볼까요?', '지금의 흐름을 읽으려면 어느 대목을 먼저 펼쳐야 할까요?',
          '골문 앞에서 나온 기록을 경기 수로 나누면 무엇이 보일까요?', '이번에는 경기당 평균이 가리고 있는 장면을 짚어 봅시다.'))+
          text('해설 A',aLine)+text('해설 B',bLine)+
          (form?text('해설 A',pick('여섯 경기를 절반씩 나눠 볼까요. 앞의 세 경기에서 '+split+'점, 그 뒤 세 경기에서 '+(points-split)+'점을 땄습니다. 두 구간을 더하면 그 '+points+'점이 나옵니다.',
            '그렇다면 경기 수를 똑같이 맞춰 봅시다. 길이가 다른 구간끼리 비교할 때보다 한 경기의 무게를 가늠하기가 쉽겠죠.',
            '기간이 겹치지 않게 비교하는 방법도 있습니다. 이번 구간의 마지막 경기를 기준으로 끊고, 그 뒤의 경기를 별도로 세는 겁니다.',
            '평균이 같아도 승리와 무승부가 나온 순서가 같다는 뜻은 아닙니다. 전반부와 후반부의 결과도 따로 짚어 보고 싶습니다.')):'')+
          (both?text('해설 B','이 경기에서 우리 팀은 슈팅 '+shots.us+'회 중 '+on.us+'회를 유효 슈팅으로 기록했습니다. 슈팅 수와 골문으로 향한 횟수는 나눠 봅시다.'):'')+
          (form&&pending?text('해설 B',pick(
            '그렇다면 리그 '+(v[1]+1)+'번째 경기부터 '+(v[1]+6)+'번째 경기까지 따로 묶어 봅시다. 앞서 쌓은 '+v[2]+'점을 넘었는지 확인하는 거죠.',
            '저라면 다음 결과를 보기 전에 기준부터 정하겠습니다. 이번에 저희가 수첩에 적어 둔 목표는 승점 '+v[2]+'점 초과입니다.',
            '그 비교도 시작점이 중요하겠군요. 저희가 정한 범위는 리그 '+(v[1]+1)+'번째 경기부터 '+(v[1]+6)+'번째 경기까지입니다.',
            '기록이 더 쌓이면 저희가 남겨 놓은 질문으로 돌아올까요? 여섯 경기 안에 '+v[2]+'점보다 많이 얻을 수 있는지 지켜봅시다.')):'')+
          text('진행',decision);
        function echo(){return d.club+'의 리그 기록은 '+gf+'득점 '+ga+'실점입니다.';}
        const page=Number(s.page)||0;
        const band='<div class="p3o-band"><b>가상 해설</b>'+(pending?say(next,'span'):'<span>'+e(next)+'</span>')+'</div>';
        const nav=['오프닝','양쪽 해설','기록 대조','다음 방송'].map((x,j)=>button('page','0'+(j+1)+'　'+x,''+j,page===j?'is-on':'')).join('');
        const body=page===1?strip+'<div class="p3o-panel">'+script()+'</div>':page===2?proof():
          page===3?'<div class="p3o-panel"><h3>방송 수첩</h3>'+(checkpoint?text('결과',checkpoint):'')+
          (pending?row('다음 비교 구간 · 리그', (v[1]+1)+'–'+(v[1]+6)+'번째 경기')+row('기준 승점',v[2]+'점')+row('진행', (n-v[1])+' / 6경기'):'')+
          text('진행',decision)+'</div>'+band:
          board+strip+(checkpoint?text('진행',checkpoint):'')+views()+band;
        return '<article class="p3o-paper">'+mast+body+'<footer>'+nav+'</footer>'+
          (page===0?'<details><summary>해설 전문　↗</summary><div class="p3o-panel">'+script()+'</div></details>':'')+'</article>';
      };
      styles.push(`
  .s2 .p3o-paper{background:#121d32;border:1px solid #364964;color:#f4f8ff;container:p3o/inline-size}
  .s2 .p3o-paper header,.s2 .p3o-paper footer,.s2 .p3o-band,.s2 .p3o-stat{display:flex;flex-wrap:wrap;align-items:center;gap:8px 22px;padding:12px 26px}
  .s2 .p3o-paper header b{transform:skewX(-10deg);font:34px/1.25 var(--fat)}
  .s2 .p3o-paper header em{background:#dafa4a;color:#101a30;font-style:normal;padding:0 7px}
  .s2 .p3o-paper header span{margin-left:auto;color:#c0ccdc}
  .s2 .p3o-score{display:grid;grid-template-columns:1fr 1.15fr 1fr;align-items:center;padding:20px 3%;font-size:18px;font-weight:bold;gap:2%;background:repeating-linear-gradient(119deg,transparent 0 48px,#87cfff0c 49px 50px),linear-gradient(106deg,#193959,#2654b1 40%,#244799 60%,#152749)}
  .s2 .p3o-score>div{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:9px 18px}
  .s2 .p3o-score>div>b{font:clamp(50px,11cqw,114px)/1.08 var(--fat);color:white;text-shadow:4px 6px #172e60}
  .s2 .p3o-score>div:nth-child(2){display:grid;text-align:center;border-inline:1px solid #ffffff4d;font-size:16px;padding-inline:10px}
  .s2 .p3o-score>div:nth-child(2)>b{color:#dafa4a;text-shadow:none;font-size:clamp(24px,3.3cqw,36px);line-height:1.3}
  .s2 .p3o-strip{display:flex;background:#f2f5fa;color:#10192d;align-items:center;gap:2%}
  .s2 .p3o-strip>b{align-self:stretch;display:grid;place-items:center;background:#dafa4a;clip-path:polygon(0 0,100% 0,85% 100%,0 100%);padding:12px 34px 12px 16px;font-size:17px;flex:0 0 155px}
  .s2 .p3o-strip h2{font:clamp(23px,3cqw,31px)/1.32 var(--fat);letter-spacing:-.025em;margin:10px}
  .s2 .p3o-views{display:grid;grid-template-columns:1fr 1fr;gap:26px;padding:20px 26px}
  .s2 .p3o-views section+section{border-left:1px solid #526070;padding-left:24px}
  .s2 .p3o-views section>b,.s2 .p3o-talk>b{color:#a1d8ff}
  .s2 .p3o-views section+section>b,.s2 .p3o-band b,.s2 .p3o-paper summary{color:#dbfb60}
  .s2 .p3o-paper h3{font-weight:800;font-size:clamp(18px,1.9cqw,24px);margin:5px 0}
  .s2 .p3o-paper p{font-size:clamp(16px,1.45cqw,18px);color:#e2ebf7;line-height:1.65;max-width:43em;margin:0}
  .s2 .p3o-band{background:#202f46;padding-block:10px}
  .s2 .p3o-panel{max-width:900px;margin:0 auto;padding:16px 24px}
  .s2 .p3o-talk{display:grid;grid-template-columns:66px minmax(0,1fr);padding:10px 20px;border-bottom:1px solid #334561;align-items:baseline}
  .s2 .p3o-stat{justify-content:space-between;padding:10px 0;border-top:1px solid #394659;color:#bacbe3}
  .s2 .p3o-stat b{color:white}
  .s2 .p3o-paper footer{gap:6px;padding:8px 17px;border-top:1px solid #354866}
  .s2 .p3o-paper button.s2-btn{background:none;border-color:transparent;color:#e1ecff}
  .s2 .p3o-paper button:is(.is-on,:hover){background:#dafa4a;color:#0f1a2e}
  .s2 .p3o-paper summary{cursor:pointer;font-weight:bold;padding:6px 26px 13px}
  @container p3o (width<720px){.s2 .p3o-views{grid-template-columns:1fr;gap:16px}.s2 .p3o-views section+section{padding:16px 0 0;border-left:none;border-top:1px solid #526070}.s2 .p3o-strip>b{flex-basis:95px;font-size:15px;padding-right:19px}.s2 .p3o-score>div{flex-direction:column}.s2 .p3o-score>div:nth-child(3){flex-direction:column-reverse}.s2 .p3o-talk{grid-template-columns:1fr}}
  `);
    })();
    // Daily Whistle. A snapshot can establish that a target was met, not
    // the order of two breakthroughs between snapshots.
    (function () {
      function scorers(d) {
        return p3Rows(d.squad).filter(p=>p.name && p3Scope(d,p) && natural(p.goals) &&
          !(natural(p.apps) && !+p.apps && +p.goals) && api.squadPlayer(d,p))
          .sort((x,y)=>+y.goals- +x.goals);
      }
      function race(d,prev,rows) {
        const last=prev[0]?.v3?.whistle;
        if(!Array.isArray(last) || last.length!==5 || !last.every(natural)) return null;
        const [l,r,u,v,target]=last, pair=[l,r].map(id=>rows.find(p=>p3Same(p.id,id)));
        if(!l || !r || l===r || u>=target || v>=target || !pair[0] || !pair[1] ||
            +pair[0].goals<u || +pair[1].goals<v) return null;
        return {pair,target,over:pair.filter(p=>+p.goals>=target)};
      }
      vStamp.whistle=({d,prev,f})=>{
        if(!f.current) return null;
        const rows=scorers(d), before=race(d,prev,rows);
        const [a,b]=rows;
        if(!a || !b || !+a.goals || ![a.id,b.id].every(x=>natural(x) && +x>0)) return null;
        const target=before && !before.over.length && before.pair.includes(a) && before.pair.includes(b) ?
          before.target : +a.goals+1;
        return [+a.id,+b.id,+a.goals,+b.goals,target];
      };
      const svg=(left,right)=>'<svg viewBox="0 0 446 271" aria-hidden="true"><path d="M0 202L446 33 446 88 0 243Z" fill="#86192d"/>'+
        '<g transform="translate(320 44) scale(1.05) rotate(10)">'+p3Jersey(right,true)+'</g>'+
        '<g transform="translate(118 23) scale(1.15) rotate(-9)">'+p3Jersey(left,false)+'</g></svg>';
      const fields=(p,items)=>items.filter(([k])=>natural(p[k])).map(([k,u])=>+p[k]+u).join('　·　');
      const tile=p=>'<div><h3>'+e(p.name)+'</h3>'+e(fields(p,[['apps','경기'],['assists','도움']]))+'</div>';
      const row=(l,r)=>'<div class="p3w-line s2-between"><b>'+e(l)+'</b><span>'+e(r)+'</span></div>';
      vPress.whistle=({d,f,s,prev,pick,say})=>{
        if(!f.current) return '';
        const rows=scorers(d), [x,y]=rows;
        if(!x || !y || !+x.goals) return '';
        const a=+x.goals, b=+y.goals, gap=a-b, target=a+1, page=s.page||0;
        const left=p3Detail(d,x).shots, right=p3Detail(d,y).shots, shots=natural(left) && natural(right);
        const shirt=gap===1?'딱 한 골!':gap ? gap+'골 차!' : '나란히 '+a+'골!';
        const strip='<div class="p3w-strip">'+tile(x)+'<b>'+a+'<small>골</small></b><em>VS</em><b>'+b+'<small>골</small></b>'+tile(y)+'</div>';
        const before=race(d,prev,rows), met=before && before.over;
        const report=()=>{
          if(!met || !met.length) return '';
          const done=met.map(p=>p.name+' '+p.goals+'골').join('　·　');
          return '<div class="p3w-report">'+row('지난 호의 질문　/　'+before.target+'골',done)+
            say(met.length===2 ? pick('두 선수 모두 목표에 닿았다. 이번 집계로는 누가 앞섰는지 가릴 수 없다.',
              '지난 호의 목표를 둘 다 채웠다. 도달 순서는 확인되지 않았다.',
              '둘 다 기준을 넘겼거나 채웠다. 그 사이의 골 순서는 판정하지 않는다.',
              '이번에 확인한 이름은 둘이다. 두 호 사이의 순서를 보여 주는 기록은 없다.') :
            pick('두 사람 중 한 명이 목표를 채웠다.','지난 호에 정한 기준에 닿은 선수는 한 사람이다.','기준선을 넘거나 채운 쪽은 한 명뿐이다.','한 사람은 아직 기록을 향해 달리고 있다.'))+'</div>';
        };
        const compare='<div class="p3w-box">'+[x,y].map((p,j)=>{
          const n=[left,right][j];
          return '<div><h3>'+e(p.name)+'</h3>'+row('누적 득점',+p.goals+'골')+
            (natural(p.apps)?row('출전',+p.apps+'경기'):'')+(natural(p.minutes)?row('출전 시간',+p.minutes+'분'):'')+
            (natural(n)?row('선수 상세 · 슈팅',+n+'회'):'')+'</div>';
        }).join('')+'</div>';
        let body='';
        if(!page) {
          const cover='<div class="p3w-cover"><div><b>선수단 누적　·　득점 비교</b><h2>둘 사이,<br><span>'+shirt+'</span></h2></div>'+svg(x,y)+'</div>';
          const summary=pick(x.name+'에게는 '+(target-a)+'골, '+y.name+'에게는 '+(target-b)+'골이 남았다.',
            '한 골이 더해지면 표지의 숫자도 달라진다. 두 선수의 격차는 어떻게 바뀔까?',
            '선수단 득점표에 두 이름이 걸렸다. 다음 표지의 기준은 '+target+'골이다.',
            '같은 유니폼을 입은 두 선수, 이번 목표는 '+target+'골이다. '+y.name+'에게 필요한 득점은 '+(target-b)+'골이다.');
          body=cover+strip+'<div class="p3w-copy">'+report()+'<h3>누가 '+target+'골에 닿을까?</h3>'+
            say(summary+(shots ? pick(' 선수 상세의 슈팅은 각각 '+left+'회와 '+right+'회다.',
              ' 슈팅 횟수만 놓고 보면 둘의 차이는 '+Math.abs(left-right)+'회다.',
              ' 두 선수가 슈팅한 횟수는 '+left+'회, '+right+'회로 기록돼 있다.',
              ' 득점표 옆에 슈팅 기록도 펼쳤다. '+x.name+' '+left+'회, '+y.name+' '+right+'회다.') : ''))+
            '<small>득점·출전·도움은 선수단 누적'+(shots?'　/　슈팅은 선수 상세 기준':'')+'</small></div>';
        } else if(page===1) {
          body=strip+'<div class="p3w-copy"><h2>'+(shots?'슈팅까지 놓고 보면?':'출전 기록을 펼치다')+'</h2>'+compare+
            (shots?say(pick('득점 차이는 '+gap+'골, 슈팅 차이는 '+Math.abs(left-right)+'회다. '+x.name+'의 '+left+'회와 '+y.name+'의 '+right+'회는 선수 상세에 찍혀 있다.',
              '슈팅이 골로 바뀐 비율을 따져 보고 싶다. 그런데 선수단 득점과 선수 상세의 슈팅이 어디까지 같은 경기를 담고 있을까?',
              '두 선수의 슈팅 수는 '+Math.abs(left-right)+'회 차이다. 전체 슈팅에서 골문 안쪽으로 향한 수를 한 번 더 나눠 볼 만하다.',
              '선수단 표에서는 골을, 개인 상세에서는 슈팅을 찾았다. 두 선수 모두 같은 항목끼리 비교했다.')):'')+
            (natural(x.apps) && natural(y.apps)?say(pick('출전은 '+x.apps+'경기와 '+y.apps+'경기다. 같은 한 경기로 적혀 있어도 뛴 시간이 같다는 뜻은 아니다.',
              '경기 수의 차이는 '+Math.abs(x.apps-y.apps)+'경기다. 선발이었는지 후반에 투입됐는지도 눈여겨볼 대목이다.',
              '출전 시간의 영향을 보려면 경기 수만 세는 데서 한 걸음 더 나가야 한다.',
              '얼마나 자주 나섰을까? 앞쪽 이름 옆에는 '+x.apps+'경기, 뒤쪽에는 '+y.apps+'경기가 적혀 있다.')):'')+
            '<details><summary>선수단 득점 전체　·　'+rows.length+'명</summary>'+rows.map(p=>row(p.name,p.goals+'골')).join('')+'</details></div>';
        } else if(page===2) {
          body=strip+'<div class="p3w-copy"><h2>득점표가 말해 주지 않는 것</h2>'+compare+
            say(pick('득점 한 줄로 결정력을 판정할 수 있을까? 골문 바로 앞에서 받은 공과 먼 거리에서 때린 공은 슈팅 하나로 똑같이 적힌다. 어느 선수가 더 좋은 기회를 잡았는지까지 이 표에 나오진 않는다.',
              '몇 경기에서 몇 골을 넣었는지가 전부일까? 출전 시간과 슛을 시도한 위치가 다르면 같은 득점 수도 전혀 다른 이야기다.',
              '한 경기에서 여러 골을 넣어도 골은 그만큼 늘어난다. 득점한 경기 수는 누적 득점과 별개다. 어느 쪽이 꾸준했는지는 날짜를 펼쳐 봐야 한다.',
              '골을 마무리하는 능력과 기회를 맞는 횟수는 다르다. 득점 숫자 하나에 선발 자리까지 걸 수 없는 이유다.'))+
            say(pick('집계한 경기의 범위가 맞는다는 근거 없이 서로 다른 표에서 전환율을 뽑지는 않았다.',
              '선수단 누적 득점은 리그 득점왕 순위가 아니다.',
              '비교는 확인한 선수단 안에서만 가능하다. 다른 구단의 공격수는 이 표에 없다.',
              '두 표에 같은 선수가 등장해도 대회와 기간까지 같은지는 별도 확인이 필요하다.'))+'</div>';
        } else {
          body=strip+'<div class="p3w-copy"><h2>다음 표지의 조건　·　'+target+'골</h2>'+report()+
            [x,y].map(p=>row(p.name,'남은 득점　'+(target-p.goals)+'골')).join('')+
            say(pick('다음 호에는 누가 이 숫자에 닿았는지부터 확인한다. 두 사람 모두 목표에 도착했다면 누가 앞섰는지는 득점 순서가 필요하다.',
              '이번에 적은 두 선수의 기록을 다음 득점표와 맞춰 보자. 둘의 숫자가 한꺼번에 바뀔 수도 있다.',
              '먼저 살필 건 두 사람의 누적 득점이다. 골을 넣은 시각이 없다면 한 경기 안의 순서를 따지지 않는다.',
              '표지를 차지할 이름은 아직 빈칸이다. 같은 시즌의 선수단 누적 기록으로 다음 호에 다시 겨룬다.'))+'</div>';
        }
        return '<article class="p3w"><div class="p3w-mast s2-between"><b>'+e(name('whistle',d))+'</b><span>득점 경쟁 특집　/　'+e(d.club)+'</span></div>'+
          body+p3Folio(s,['맞대결',shots?'슈팅 비교':'출전 비교','반론','다음 기록'])+'</article>';
      };
    })();
    styles.push(`
  .s2 .p3w{color:#fff8e8;background:#211a21}
  .s2 .p3w-mast{font-weight:bold;padding:10px clamp(16px,2.4cqw,34px)}
  .s2 .p3w-mast b{font:italic 400 clamp(30px,3.7cqw,42px)/1.25 var(--fat);letter-spacing:.01em}
  .s2 .p3w-cover{display:grid;grid-template-columns:51fr 49fr;align-items:center;gap:12px;padding:0 2.6cqw;background:repeating-linear-gradient(115deg,#d32b22 0 25px,#cf2821 25px 27px)}
  .s2 .p3w-cover>div{padding:20px 0;transform:rotate(-3deg)}
  .s2 .p3w-cover b{display:inline-block;background:#220f19;padding:4px 10px}
  .s2 .p3w-cover h2{font:400 clamp(46px,7.6cqw,82px)/1.1 var(--fat);letter-spacing:-.045em;text-shadow:3px 5px #701826;margin:12px 0 0}
  .s2 .p3w-cover h2 span{color:#ffdf66}.s2 .p3w-cover svg{display:block;width:100%;max-height:267px}
  .s2 .p3w-strip{display:grid;grid-template-columns:1fr auto auto auto 1fr;align-items:center;gap:clamp(8px,1.9cqw,24px);padding:10px clamp(13px,2.6cqw,34px);background:#ffdc60;color:#281920;border-block:4px solid #2b1721;font-size:14px;font-weight:bold}
  .s2 .p3w-strip h3,.s2 .p3w-copy h3{font:400 clamp(21px,2.6cqw,30px)/1.22 var(--fat);margin:0 0 4px;letter-spacing:0}
  .s2 .p3w-strip div:last-child{text-align:right}.s2 .p3w-strip b{font:400 clamp(33px,5.2cqw,58px)/1 var(--fat)}.s2 .p3w-strip small{font-size:.43em}
  .s2 .p3w-strip em{font:italic 400 23px var(--fat);color:#a11424}
  .s2 .p3w-copy{background:#fff6df;color:#271f21;padding:16px clamp(16px,2.6cqw,34px)}
  .s2 .p3w-copy p{font-size:16px;line-height:1.6;margin:6px 0}.s2 .p3w-copy small{color:#6f4b4a;font-size:13px}
  .s2 .p3w-copy h2{font:400 clamp(23px,3.3cqw,38px)/1.25 var(--fat);margin:0 0 16px}
  .s2 .p3w-copy summary{cursor:pointer;font-weight:bold;padding:10px 0}.s2 .p3w-box{display:grid;grid-template-columns:1fr 1fr;gap:25px;margin-bottom:10px}
  .s2 .p3w-line{border-top:1px solid #997b60;padding:7px 0}.s2 .p3w-report{border-left:4px solid #b42126;padding:5px 12px;margin-bottom:12px;background:#f4e4c8}
  .s2 .p3w-report .p3w-line{border-top:none}.s2 .p3w .p3-folio{margin:0;padding-inline:2cqw;color:#ffdf6b}
  @container stand2 (max-width:650px){.s2 .p3w-cover,.s2 .p3w-box{grid-template-columns:1fr}.s2 .p3w-cover>div{transform:none}.s2 .p3w-strip{grid-template-columns:1fr 1fr}.s2 .p3w-strip em{display:none}.s2 .p3w-strip div:last-child{grid-area:1/2}.s2 .p3w-strip b:last-of-type{text-align:right}}
  `);
    // 0708. Keep the public evidence separate from the reader's local choices.
    (function boardThread() {
      const entries=x=>Array.isArray(x)?x:[];
      const uniqId=x=>x!=null && str(x).trim() && str(x)!=='0'?str(x):null;
      const labels={p:['선발 기회','판단 유보'],g:['공격 먼저','수비 먼저']};
      vStamp.board=({d,f})=>{
        if(!f.current) return;
        let best;
        for(const p of entries(d.squad)){
          if(!p?.name || p.injured || p.keeper || p.pos==='GK' ||
             ![p.apps,p.starts,p.minutes,p.goals].every(natural) || p.apps<4 || +p.starts<1 ||
             2*p.starts>=p.apps || p.minutes<180 || +p.goals<1 ||
             api.squadPlayer(d,p)!==p || api.squadPlayer(d,p.name)!==p) continue;
          if(!best || p.goals*best.minutes>best.goals*p.minutes) best=p;
        }
        if(best) return [best.name,natural(best.number) && +best.number>0?+best.number:null,
          +best.apps,+best.starts,+best.minutes,+best.goals,uniqId(best.id),natural(best.assists)?+best.assists:null];
      };
      const subject=i=>{
        const p=i?.v3?.board;
        return Array.isArray(p) && p.length===8 && typeof p[0]==='string' && p[0].trim() &&
          (p[1]==null || natural(p[1])) && p.slice(2,6).every(x=>Number.isSafeInteger(x) && x>0) && p[3]<=p[2]?p:null;
      };
      const iso=t=>{
        const x=str(t).slice(0,10);
        return /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x)) &&
          new Date(x).toISOString().slice(0,10)===x?x:'';
      };
      const same=(r,i)=>r && i && iso(r.date) && iso(r.date)===iso(i.date) && r.opp===i.opp &&
        r.comp===i.comp && typeof r.home==='boolean' && r.home===i.home;
      function target(d,i){
        const n=entries(d.next)[0], last=entries(d.recent)[0], today=iso(d.gameDate);
        if(!n || !today || !same(last,i) || today<iso(i.date) || iso(n.date)<today || iso(n.date)<=iso(i.date) ||
           !n.opp || !n.comp || typeof n.home!=='boolean' || n.done || n.live || n.past || n.cancelled ||
           n.postponed || n.abandoned || n.gf!=null || n.ga!=null || (n.season && n.season!==d.season) ||
           (n.career && n.career!==d.career) || (n.club && n.club!==d.club) ||
           entries(d.recent).some(g=>same(g,n))) return null;
        return {date:iso(n.date),opp:n.opp,comp:n.comp,home:n.home};
      }
      const saved=(x,k)=>Array.isArray(x?.voice?.[k])?x.voice[k]:null;
      function previous(b,i,k){
        const past=b.issues.filter(x=>iso(x.date) && iso(x.date)<iso(i.date) && x.id!==i.id &&
          saved(x,k) && (k==='g' || subject(x)));
        // A named target never follows a reschedule, another competition or the reverse fixture.
        const exact=past.find(x=>same(saved(x,k)[2],i));
        if(exact) return exact;
        const last=b.issues.find(x=>iso(x.date) && iso(x.date)<iso(i.date));
        return last && past.includes(last) && !saved(last,k)[2]?last:null;
      }
      function editor(s,i,x,k,prior=false){
        const slot=(prior?'old-':'')+k, row=saved(x,k), ui=s.reader?.issue===i.id?s.reader:{};
        const active=ui.edit===slot && ui.id===x.id, pick=row?.[0]||0;
        if(!active && !row) return '<div class="p3b-write"><b>내 판단</b><div class="s2-row">'+
          labels[k].map((v,n)=>button('ofb-pick',v,k+(n+1))).join('')+
          '</div><small>이 기기에서만 볼 수 있어요.</small></div>';
        if(!active){
          const post='<div class="p3b-write"><div><b>'+e(labels[k][pick-1]||'내 메모')+'</b>'+
            (row[1]?'<p>'+e(str(row[1]))+'</p>':'')+(row[3]?'<small>수정한 판단</small>':'')+'</div><div class="s2-row">'+
            (prior?button('ofb-keep','판단 유지',slot):'')+button('ofb-edit','수정',slot)+button('ofb-drop','삭제',slot)+'</div></div>';
          return prior?post:'<details class="p3b-review"><summary>내 판단 · 나만 보기</summary>'+post+'</details>';
        }
        const selected=ui.choice || pick || 1;
        return '<div data-ofb-editor="'+slot+'" class="p3b-write"><label>내 판단　<select aria-label="내 판단">'+
          labels[k].map((v,n)=>'<option value="'+(n+1)+'"'+(n+1===selected?' selected':'')+'>'+e(v)+'</option>').join('')+
          '</select></label><textarea maxlength="75" rows="2" aria-label="내 메모" placeholder="이 기기에 남길 메모 · 최대 75자">'+
          e(str(row?.[1]||''))+'</textarea><div class="s2-row">'+button('ofb-save','저장',slot)+button('ofb-close','취소',slot)+'</div></div>';
      }
      api.boardAction=(act,val,d,b,s,i,host)=>{
        if(!act.startsWith('ofb-') || !i || typeof val!=='string') return false;
        const prior=val.startsWith('old-'), k=val.replace(/^old-/,'')[0];
        if(k!=='p' && k!=='g') return false;
        const owner=b.issues.find(x=>x.id===i.id), x=prior?previous(b,i,k):owner;
        if(!owner || !x || (k==='p' && !subject(x))) return false;
        const slot=(prior?'old-':'')+k, row=saved(x,k);
        const old=s.reader?.issue===i.id?s.reader:{}, ui={issue:i.id,tab:prior?old.tab:k};
        if(act==='ofb-pick' && /^[pg][12]$/.test(val)) Object.assign(ui,{edit:slot,id:x.id,choice:+val[1]});
        else if(act==='ofb-edit' && row) Object.assign(ui,{edit:slot,id:x.id});
        else if(act==='ofb-drop' && row){
          delete x.voice[k];
          if(!x.voice.p && !x.voice.g) delete x.voice;
        } else if(act==='ofb-save' && old.edit===slot && old.id===x.id){
          const box=host.querySelector('[data-ofb-editor="'+slot+'"]'), vote=box?.querySelector('select')?.value;
          if(!/^[12]$/.test(vote)) return false;
          const memo=str(box.querySelector('textarea')?.value || '').replace(/[\u0000-\u001f]/g,' ')
            .trim().slice(0,75).replace(/[\uD800-\uDBFF]$/,'');
          (x.voice||(x.voice={}))[k]=[+vote,memo,row?row[2]||null:target(d,x),row?1:0];
        } else if(!['ofb-keep','ofb-close','ofb-tab'].includes(act)) return false;
        s.reader=ui;
        return true;
      };
      function changes(d,f,p){
        const who=p[6] && api.squadPlayer(d,{id:p[6],name:p[0]});
        if(!who || api.squadPlayer(d,p[0])!==who) return '';
        let html='';
        // Only the parent's verified, complete, final match-centre side can establish a start.
        const xi=entries(f.xi);
        if(xi.length>=11 && xi.every((m,j)=>m?.name && (j>=11 || (!m._cameOn && m.on==null))) &&
           new Set(xi.map(m=>m.name)).size===xi.length &&
           xi.slice(0,11).some(m=>m.name===p[0] && (!uniqId(m.id) || uniqId(m.id)===p[6])))
          html+='<div>이번 경기 명단 · 선발 출전</div>';
        if([who.starts,who.apps].every(natural) && +who.apps>=p[2] && +who.starts>=p[3] &&
           +who.starts<=+who.apps && who.starts-p[3]<=who.apps-p[2])
          html+='<div>선수단 누적 선발 · '+p[3]+'회 → '+(+who.starts)+'회</div>';
        return html;
      }
      function follow(d,b,f,s,i){
        return ['p','g'].map(k=>{
          const x=previous(b,i,k); if(!x) return '';
          const p=k==='p'?subject(x):null, match=same(saved(x,k)[2],i);
          const ui=s.reader, active=ui?.issue===i.id && ui.edit==='old-'+k && ui.id===x.id;
          return '<details class="p3b-review"'+(active?' open':'')+'><summary>'+(match?'경기 전':'지난 호')+
            ' 내 판단 다시 보기 · '+(p?'선수':'경기')+' · 나만 보기</summary><b>'+e(p?p[0]:x.opp+'전')+'</b>　'+
            (match?e(i.opp)+'전':e(x.date)+' 기록')+(p?(changes(d,f,p)||'<div>기용 기록 확인 전</div>'):'')+
            editor(s,i,x,k,true)+'</details>';
        }).join('');
      }
      api.vHistorical=(d,s,i,b)=>{
        const x=b.issues.find(v=>v.id===i.id);
        if(!x) return '';
        const items=['p','g'].filter(k=>saved(x,k)).map(k=>'<b>'+e(k==='p'?subject(x)?.[0]||'선수 이야기':'경기 이야기')+'</b>'+
          editor(s,i,x,k)).join('');
        return items?'<div class="p3b">'+items+'</div>':'';
      };
      function proof(d,g,p,f) {
        if (!p) {
          const lead=g?g.opp+'전 · '+score(g):f.lead||d.club;
          return '<aside class="p3b-proof"><b>기록 확인　/　'+(g?'경기 결과':'구단')+'</b><h3>'+e(lead)+'</h3>'+
            (f.stats||[]).slice(0,3).map(x=>'<div class="s2-between">'+e(x.label)+'<b>'+e(x.us)+e(x.unit)+' / '+e(x.them)+e(x.unit)+'</b></div>').join('')+
            (f.stats.length?'<small>우리 팀 / 상대 팀 순</small>':'')+'</aside>';
        }
        const bars=p[2]<=60?Array.from({length:p[2]},(_,j)=>j<p[3]?'<i></i>':'<s></s>').join(''):
          '<i style="flex:'+p[3]+'"></i><s style="flex:'+(p[2]-p[3])+'"></s>';
        const rows=[[p[4],'분'],[p[5],'골'],[p[7],'도움']].filter(x=>natural(x[0]));
        return '<aside class="p3b-proof"><b>기록 확인　/　선수단 누적</b><h3>'+e(p[0])+'</h3>'+
          '<div class="s2-between">출전 '+p[2]+'경기<b>선발 '+p[3]+'경기</b></div><div class="p3b-bars" aria-hidden="true">'+bars+'</div>'+
          '<small>선발 비중 · 경기 순서와 무관</small><div class="p3b-nums">'+rows.map(([n,l])=>'<div><b>'+n+'</b> '+l+'</div>').join('')+'</div>'+
          '<strong>구분할 수 없는 기록</strong><div>선발·교체 출전별 득점 수</div></aside>';
      }

      function playerThread(p,pick) {
        const [,no,apps,starts,minutes,goals]=p, tag=no?no+'번':p[0];
        return pick([
          minutes+'분에 '+goals+'골, 다음엔 '+tag+' 선발로 어때요?',
          ['선발 기회를 한 번 더 줬으면 해요.',apps+'경기를 뛰었는데 선발은 '+starts+'번이네요. 처음부터 동료들과 어떻게 맞춰 갈지 궁금해요.'],
          ['저는 득점 기록을 조금 더 보고 싶어요.',goals+'골 중 몇 골이 선발로 뛸 때 나왔을까요? 출전 시간만 갖고 고르기는 어려워요.'],
          ['그 질문에는 답하기 어렵네요.','지금 보고 있는 건 출전 방식이 섞인 누적 기록이거든요. 어느 쪽에서 더 잘한다고 말하기엔 근거가 부족해요.'],
          ['다음에 볼 칸을 정해 두면 어떨까요?','제안하신 대로 기회가 늘었는지 보려면 득점보다 선발 수부터 다시 보죠. '+starts+'회에서 달라지는지요.'],
          ['좋아요, 경기 명단도 챙겨 볼게요.','그사이 여러 경기를 치를 수도 있잖아요. 숫자만 보고 어느 날 처음부터 뛰었는지 짐작하지는 않을게요.']
        ],[
          tag+'의 다음 시간, 경기 초반에 줄까요?',
          ['저라면 이른 시간부터 맡겨 볼래요.',minutes+'분을 뛰면서 올린 '+goals+'골을 보면 욕심이 나요. 상대 수비가 힘이 있을 때도 골문까지 갈 수 있을까요?'],
          ['좋은 상대일수록 더 기다려야죠.','골이 나온 시각도 모르는 걸요. 동료들이 이미 자리를 잡았을 때 들어가는 편이 편할 수도 있잖아요.'],
          ['편한 시간을 우리가 알 수는 없죠.','맞아요. 그래서 직접 보고 싶어요. 동료가 공을 받는 순간에 어느 쪽으로 먼저 뛰는지가 궁금하거든요.'],
          ['그럼 두 가지를 나눠 봐요.','처음부터 뛰었는지는 명단으로 확인하고, 얼마나 오래 기다렸다가 공을 받는지는 각자 지켜봐요.'],
          ['출전 횟수도 곁에 적어 둘게요.','지금은 '+apps+'경기 중 '+starts+'경기만 선발이네요. 다음 기록에서도 출전과 선발을 함께 보고 제 생각을 남길게요.']
        ],[
          '선발 '+starts+'회, 득점보다 호흡을 먼저 볼까요?',
          ['저는 한 번 더 길게 보고 싶어요.',tag+' 옆에 누가 서면 좋을까요? 골을 기대하는 마음과 별개로, 짝을 바꿔 가며 뛰는 모습을 보고 싶거든요.'],
          ['동료를 바꾸면 비교가 쉽지 않겠죠.','출전한 '+apps+'경기에서 같은 조합이 몇 번 있었는지도 모르는데요. 기록만으로 궁합을 말하기엔 좀 일러요.'],
          ['그건 제가 앞서갔네요.','다만 '+goals+'골이 전부는 아니잖아요. 한 번이라도 선발로 같이 나선다면 공을 받기 전에 누가 먼저 고개를 드는지 보려고요.'],
          ['명단에서 이름을 찾아보는 게 먼저겠네요.','둘이 함께 선발이었다고 해도 그라운드에서 얼마나 가까이 뛸지는 또 다른 얘기일 거예요.'],
          ['저는 조금 더 기다리는 쪽입니다.','다음 명단이 나온 뒤 다시 얘기해 봐요. 같이 보고 싶은 동료를 그때 하나씩 골라 보는 것도 좋겠어요.']
        ],[
          '다음 선발을 고른다면 '+tag+'에게 무엇을 맡길까요?',
          ['첫 수비부터 보고 싶습니다.','제 선택은 선발이에요. 공격 기회가 오기 전에 공을 잃었을 때 어느 길로 돌아갈지 한 번 눈여겨보려고요.'],
          ['기대와 기록 사이에 빈칸이 있네요.',minutes+'분과 '+goals+'골로는 수비 얘기까지 가기 힘들 것 같아요. 저는 아직 판단을 미뤄 두겠습니다.'],
          ['그 빈칸 때문에 기회를 주자는 쪽이에요.','처음부터 뛸 때와 중간에 들어갈 때의 주문이 같을까요? 어느 역할에서 더 나을지는 저도 모르겠어요.'],
          ['두 분 다 다음 경기를 기다리는군요.','당장은 선발로 나선 '+starts+'경기만 적어 두죠. 다음에 이 숫자가 늘었더라도 득점을 누구 몫으로 돌릴 수는 없고요.'],
          ['일단 기록부터 다시 확인하겠습니다.','이름이 명단에 보이면 공을 갖고 있지 않을 때도 따라가 볼게요. 그다음에 제 선택을 다시 꺼내 보죠.']
        ]);
      }

      function teamThread(g,pick) {
        const prefix=g?g.opp+'전 '+score(g)+' · ':'';
        return pick([
          prefix+'다음 경기, 측면부터 열어 볼까요?',
          ['저라면 공을 바깥으로 먼저 보내겠어요.','상대 선수들이 한쪽에 몰린다면 건너편에서 동료가 달려갈 길이 생기지 않을까요? 모처럼 넓게 쓰는 공격을 기다리고 있어요.'],
          ['반대로 공을 빼앗긴 다음이 걱정돼요.','양쪽을 다 벌려 놨는데 패스가 끊기면 누가 가운데로 돌아오죠? 제 관심은 오히려 안쪽에 있는 선수예요.'],
          ['한쪽만 올라가는 방법은 어떨까요?','비워 둔 길을 어떻게 지킬지도 같이 생각해 봐야겠네요. 길게 차 달라는 얘기만 하려던 건 아니에요.'],
          ['같은 장면에서 볼 게 둘이네요.','공을 받으러 나가는 사람과 혹시 모를 역습에 대비하는 사람을 나눠서 따라가 보는 건 어때요?'],
          ['그럼 저는 가운데를 볼게요.','다음 경기엔 공이 멀리 갔을 때 남은 선수들 간격을 먼저 보려고요. 그때 여기 다시 모여서 얘기하죠.']
        ],[
          prefix+'압박을 시작할 곳은 어디일까요?',
          ['앞에서 기다리는 건 제 취향이 아니에요.','상대가 짧게 패스할 때 따라붙어 공을 잡을 기회를 얻는다면 곧장 골문을 볼 수도 있잖아요.'],
          ['그렇게 뛰다 놓치는 상대는요?','한 사람이 쫓아가면 등 뒤로 빠져나갈 길도 생길 텐데요. 차라리 센터 서클 가까이서 함께 막았으면 좋겠어요.'],
          ['누가 따라 나오느냐에 달렸겠네요.','무작정 달리자는 건 아니에요. 뒤에 있는 동료까지 한꺼번에 올라올 수 있는 순간을 보고 싶습니다.'],
          ['그 순간을 어떻게 찾을까요?','저라면 상대 골키퍼가 공을 잡았을 때부터 보겠어요. 가장 먼저 움직일 사람을 미리 골라 두는 것도 재미있겠죠.'],
          ['한 번 더 생각해 볼게요.','다음에는 쫓아간 횟수보다 다 같이 멈춘 위치에 눈이 갈 것 같아요. 제 선택은 일단 수비 쪽에 남겨 둘게요.']
        ],[
          prefix+'두 번째 공은 누가 챙길까요?',
          ['골문 앞에 한 명 더 있었으면 좋겠어요.','슛이 막힌 뒤 우리 선수 앞에 공이 떨어진다면 다시 찰 기회가 생기잖아요. 그런 장면을 기다리고 있습니다.'],
          ['저는 조금 멀리서 보는 쪽이에요.','반대편으로 길게 튈 수도 있는데 다들 앞으로 뛰면 그 공은 누가 받을까요? 가운데 한 명은 남았으면 해요.'],
          ['꼭 여럿이 들어갈 필요는 없겠군요.','다음에 슛을 날리면 차는 사람 말고 주변을 먼저 보겠습니다. 공을 다시 받으러 뛰는 사람을 찾으려고요.'],
          ['결과를 보기 전에 하나만 더요.','우리 쪽으로 공이 안 왔을 때 어떻게 자리를 다시 잡는지도 볼까요? 같은 시도를 다르게 기억할 수도 있잖아요.'],
          ['좋습니다. 저는 그 뒤를 맡죠.','먼저 달려갈 사람과 뒤에 남을 사람을 동시에 볼 수는 없으니까, 다음에는 각자 본 쪽부터 적어 봐요.']
        ],[
          prefix+'교체로 흐름을 바꾼다면?',
          ['새로 들어올 공격수를 먼저 떠올렸어요.','앞쪽으로 뛰어갈 힘이 남은 선수가 있다면 과감하게 맡겨 봤으면 합니다. 시작할 때부터 기다리는 역할도 있잖아요.'],
          ['중간에서 연결해 줄 사람은요?','공이 안 가면 아무리 좋은 공격수라도 기회를 잡기 어렵죠. 저는 먼저 뒤에서 패스를 건넬 선수를 찾겠어요.'],
          ['결국 짝이 잘 맞아야겠네요.','누가 들어오는지만 적어 두려고 했는데, 누구와 함께 뛰게 되는지도 봐야겠어요. 둘 다 바꾸는 방법도 있겠죠.'],
          ['시간에 따라 선택도 다를 거예요.','다음에 교체 신호가 나오면 그때 점수와 남은 시간도 같이 봐요. 이름만 갖고 판단하는 것보다 나을 것 같아요.'],
          ['제 의견은 잠시 보류할게요.','새로 나온 선수의 첫 패스를 따라가 보겠습니다. 누구에게 연결하는지 보고 나면 생각이 조금 달라질 수도 있겠어요.']
        ]);
      }
      vPress.board=({d,g,f,b,s,i,say,pick})=>{
        const p=subject(i);
        const targetPlayer=p && !(s.reader?.issue===i.id && s.reader.tab==='g')?p:null, k=targetPlayer?'p':'g';
        const [title,...posts]=targetPlayer?playerThread(targetPlayer,pick):teamThread(g,pick);
        const tabs=p?button('ofb-tab','선수 이야기','p',!!targetPlayer)+button('ofb-tab','경기 이야기','g',!targetPlayer):'';
        const handles=['홈경기파','원정길','홈경기파','기록을 펴는 사람','원정길'];
        const thread=posts.map(([head,body],j)=>{
          const who=handles[j];
          return '<div class="p3b-post'+(j?' p3b-reply':'')+'"><i aria-hidden="true">'+who[0]+'</i><div><b>'+who+
            '</b>　<small>가상 팬 · '+(j?'답글 '+j:'원글')+'</small>'+say(head,'h3')+say(body)+'</div></div>';
        });
        const owner=b.issues.find(x=>x.id===i.id), next=target(d,i);
        return '<article class="p3b"><div class="s2-between p3b-head"><strong><i>#</i> '+e(name('board',d))+
          '</strong><small>'+e(d.club)+'　/　가상 팬 게시판 · 미채점</small><div class="s2-row">'+tabs+'</div></div>'+
          '<div class="s2v-question">'+e(title)+'</div>'+follow(d,b,f,s,i)+
          '<div class="p3b-grid">'+thread[0]+proof(d,g,targetPlayer,f)+'<div>'+thread.slice(1,3).join('')+
          '<details><summary>답글 '+(thread.length-3)+'개 더 읽기</summary>'+thread.slice(3).join('')+'</details></div></div>'+
          (owner?(next && !saved(owner,k)?'<small>다음 경기　'+e(next.date+' · '+next.opp+'전 · '+next.comp)+'</small>':'')+
            editor(s,i,owner,k):'')+'</article>';
      };
    }());
    styles.push(`
  .s2 .p3b{padding:clamp(14px,2cqw,29px);color:#f5faf4;background:#162524;border:1px solid #37554d;border-radius:6px}
  .s2 .p3b-head{padding-bottom:12px;border-bottom:1px solid #456158}
  .s2 .p3b-head strong{font-size:clamp(23px,2.5cqw,30px);letter-spacing:-.05em;line-height:1.2}
  .s2 .p3b-head i{font-style:normal;color:#a2eac6}.s2 .p3b small{color:#b9d1c8;font-size:13px}
  .s2 .p3b .s2v-on{background:#31594d;color:#eafff4;border-color:#80b59d}
  .s2 .p3b .s2v-question{font-size:clamp(21px,2.75cqw,31px);margin:15px 0}
  .s2 .p3b-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(275px,30%);column-gap:20px}
  .s2 .p3b-post{position:relative;padding:13px 16px;background:#213533;display:flex;align-items:flex-start;gap:14px;border-radius:6px;--p3b-tone:#a2eac6}
  .s2 .p3b-post>i{flex:none;width:34px;height:34px;display:grid;place-items:center;font:bold 16px Arial,"Malgun Gothic",sans-serif;color:#16362e;background:var(--p3b-tone);border-radius:50%}
  .s2 .p3b-post b{font-size:14px;color:var(--p3b-tone)}
  .s2 .p3b-post h3{font-size:17px;line-height:1.5;margin:3px 0 5px;letter-spacing:-.035em}
  .s2 .p3b-post p{color:#dae9e0;font-size:clamp(15px,1.35cqw,17px);line-height:1.65;margin:0;max-width:47em}
  .s2 .p3b-reply{margin:10px 0 0 26px}
  .s2 .p3b-reply:first-child{--p3b-tone:#ffcd88}
  .s2 .p3b-reply::before{content:"";position:absolute;width:14px;height:42px;left:-15px;top:-16px;border:solid #648778;border-width:0 0 2px 2px;border-bottom-left-radius:9px}
  .s2 .p3b summary{cursor:pointer;color:#aae6c7;font-weight:bold;padding:12px 0}
  .s2 .p3b .p3b-proof{grid-column:2;grid-row:1 / span 2;padding:18px 20px;color:#162c26;background:#deeee3;border-radius:6px;align-self:start}
  .s2 .p3b-proof small,.s2 .p3b-proof>b{color:#356357;font-size:14px}
  .s2 .p3b-proof h3{font-size:clamp(20px,1.95cqw,25px);letter-spacing:-.04em;margin:8px 0 16px;line-height:1.35}
  .s2 .p3b-bars{display:flex;gap:2px;margin:6px 0}.s2 .p3b-bars>*{flex:1;height:17px;border-radius:1px;background:#adc8bf}.s2 .p3b-bars i{background:#11664e}
  .s2 .p3b-nums{display:flex;flex-wrap:wrap;gap:6px 17px;padding:12px 0;border-bottom:1px solid #89aa9b;margin:6px 0 15px}
  .s2 .p3b-nums b{font:26px var(--fat,sans-serif)}
  .s2 .p3b-write{display:flex;gap:10px 22px;align-items:flex-start;flex-wrap:wrap;border-top:1px solid #456158;padding-top:14px}
  .s2 .p3b-write textarea,.s2 .p3b-write select{font:inherit;color:#eef7f2;background:#132b25;border:1px solid #72998d;border-radius:4px;padding:7px}.s2 .p3b-write textarea{flex:1 1 260px;min-width:0;resize:vertical}.s2 .p3b-write select{cursor:pointer}
  .s2 .p3b .p3b-write p{overflow-wrap:anywhere;margin:6px 0;color:#dae9e0}.s2 .p3b :is(h3,b,strong){color:inherit}.s2 .p3b :is(.p3b-grid,.p3b-post)>*{min-width:0;overflow-wrap:anywhere}
  .s2 .p3b-review{margin:0 0 14px;padding:0 16px;background:#223938;border-radius:6px}
  .s2 .p3b-review .p3b-write{padding:12px 0;margin-top:10px}
  @container stand2 (max-width:899px){.s2 .p3b-grid{grid-template-columns:minmax(0,1fr)}.s2 .p3b .p3b-proof{grid-column:auto;grid-row:auto;margin:12px 0}.s2 .p3b-reply{margin-left:16px}}
  `);
    // 0709. Save the public subject and the question slot, not the letter or artwork.
    (function terraceLetters() {
      const stamp = x => x && x.v3 && Array.isArray(x.v3.terrace) && x.v3.terrace;
      const authors=['창가의 머플러','왼쪽 끝자리','접은 프로그램','연필 한 자루'];
      const questions=[
        ['공이 떠난 뒤에도 누구를 조금 더 지켜보고 싶나요?', '저는 패스를 받은 쪽을 따라갈래요. 같은 순간을 서로 다르게 봐야 편지를 주고받을 얘기가 남을 테니까요. 다음에는 공을 받기 직전의 발걸음부터 적어 볼게요.'],
        ['다음 득점 옆에 이름을 하나 더 쓴다면 누구일까요?', '저라면 동료를 위해 한쪽으로 비켜 주는 사람을 찾겠어요. 그런 움직임이 보일 때만 제 수첩에 조그맣게 이름을 남겨 두려고요.'],
        ['기다리던 장면을 못 본 날에는 무엇을 남길까요?', '비워 두는 건 어때요? 전부 채워야 한다고 생각하면 원래 궁금했던 걸 잊을 것 같아요. 저라면 빈칸 옆에 다음에 볼 장면 하나만 써 둘 거예요.'],
        ['경기가 끝나고 가장 늦게 꺼내 볼 기록은 뭔가요?', '제게는 득점 명단이 그래요. 공을 건넨 사람부터 천천히 떠올려 본 뒤에 맨 마지막으로 골을 넣은 이름까지 맞춰 보고 싶어요.']
      ];
      api.vLetter = i => {
        const row=stamp(i), pair=row && questions[row[4]];
        return pair ? {q:pair[0],reply:pair[1]} : null;
      };
      function person(d,row) {
        return row && row[1] && api.squadPlayer(d,{id:row[0],name:row[1]});
      }
      function eligible(d,p) {
        return p && typeof p.name==='string' && p.name.trim() && natural(p.apps) && p.apps>0 &&
          natural(p.assists) && p.assists>0 && api.squadPlayer(d,p)===p;
      }
      vStamp.terrace=({d,phase,prev})=>{
        const last=stamp(prev[0]), who=person(d,last);
        const answered=last && last[0] && eligible(d,who) && +who.apps>=last[2] && +who.assists>last[3];
        const p=answered?who:(Array.isArray(d.squad)?d.squad:[]).filter(x=>eligible(d,x)).sort((a,b)=>b.assists-a.assists)[0];
        return p?[p.id||null,p.name,+p.apps,+p.assists,phase]:[null,'',null,null,phase];
      };
      function detail(d,p) {
        const all=(d.stats||{}).players;
        if (!p || !Array.isArray(all)) return {};
        const rows=all.filter(x=>x && api.squadPlayer(d,x)===p);
        return rows.length===1 && rows[0].s || {};
      }
      function print(no,who,phase) {
        const word=(who||'').trim().split(/\s+/).pop().toUpperCase();
        const label=word && [...word].length<24?word:'THE TERRACE';
        const fill=['#efc454','#e9b477','#ecc77d','#f2c662'][phase];
        const stands=(y,color)=>Array.from({length:15},(_,j)=>{
          const x=28*j, h=y-((j*13+phase*5)%29);
          return '<circle cx="'+x+'" cy="'+h+'" r="13"/><rect x="'+(x-16)+'" y="'+(h+10)+'" width="32" height="78"/>'+
            (j%3===2?'<path d="M'+x+' '+(h+20)+'l-19 -23 -13 -33m32 56 19 -23 14 -32" fill="none" stroke="'+color+'" stroke-width="10"/>':'');
        }).join('');
        const center=no?'<text x="190" y="258" font-family="Anton,Arial,sans-serif" font-size="222" text-anchor="middle" fill="#88233b">'+e(no)+'</text>':
          '<circle cx="190" cy="181" r="82" fill="none" stroke="#88233b" stroke-width="9"/><path fill="#88233b" d="M190 149l34 24-13 40h-42l-13-40z"/><path d="M190 149v-49M224 173l42-17M211 213l28 33M169 213l-28 33M156 173l-42-17" stroke="#88233b" stroke-width="7"/>';
        const fringe=Array.from({length:10},(_,j)=>'<path d="M0 '+j*6+'h-13M355 '+j*6+'h12" stroke="#7e1933" stroke-width="3"/>').join('');
        return art('380 390','<rect width="380" height="390" fill="'+fill+'"/><circle cx="201" cy="181" r="150" fill="#fdedb5"/>'+
          '<path d="'+Array.from({length:65},(_,y)=>'M0 '+y*6+'h380').join('')+'" stroke="#ca6334" stroke-dasharray="1 5" opacity=".85"/>'+
          center+'<g fill="#91263a">'+stands(300,'#91263a')+'</g><g fill="#211e25">'+stands(350,'#211e25')+'</g>'+
          '<path d="M86 390L104 289 65 136 76 118 111 127 163 282 171 390M267 390L247 296 283 112 310 106 331 125 306 292 344 390Z" fill="#241c24"/>'+
          '<g transform="translate(8 103) rotate(-6)"><rect width="355" height="55" fill="#821936"/><path d="M0 3H355M0 51H355" stroke="#fff0b7" stroke-width="4"/>'+
          '<path d="M16 0v55M33 0v55M322 0v55M339 0v55" stroke="#ffbe38" stroke-width="8"/>'+fringe+
          '<text x="178" y="28" dominant-baseline="middle" font-family="Anton,Arial,sans-serif" fill="#ffe8ae" font-size="'+Math.min(35,Math.floor(238/[...label].length))+
          '" text-anchor="middle" letter-spacing=".04em">'+e(label)+'</text></g><path d="M0 372l52-5 52 6 69-11 58 7 54-7 57 7 38-4V390H0Z" fill="#fbefce"/>');
      }
      function letter(row,no,stat,pick) {
        const who=row[1], n=row[3], tag=no?no+'번':who;
        return pick([
          '공이 떠난 뒤에도 나는 '+(no?no+'번을':'그 선수를')+' 본다',
          '나는 골이 들어가면 마지막으로 공을 찬 사람부터 찾는다. 바로 전의 패스를 떠올리려 하면 벌써 시선은 다른 곳에 가 있다. 그래서 다음 경기에는 작은 숙제를 하나 정했다. 공을 내준 뒤에도 '+tag+' 쪽에 잠시 더 눈을 두는 일이다.',
          '그렇게 정한 건 '+who+'의 기록 옆에서 한참을 보낸 탓이다. '+row[2]+'경기, '+n+'도움. 축구를 보고 집으로 돌아가는 길에 누가 골을 넣었느냐는 질문을 받는다면, 이번엔 그 옆에 이름을 하나 더 붙여 대답하고 싶다.',
          (natural(stat.kp)?'키패스 '+stat.kp+'회라는 숫자를 읽고 나니':'지난 기록을 들여다보다 보니')+' 다른 장면도 궁금해졌다. 동료의 슈팅이 골문을 빗나간 뒤에는 어디로 움직일까. 다시 공을 받을 자리를 찾을까, 한발 물러나 다음 공격을 기다릴까.',
          '기록표는 그런 질문에 답해 주지 않는다. 나는 그게 좋다. 숫자를 다 읽고 나서도 한 경기를 더 보고 싶은 이유가 남아 있으니까.',
          '다음 편지를 쓸 때쯤이면 도움 칸이 '+(n+1)+'로 바뀌어 있을지도 모른다. 그대로여도 괜찮다. 그날은 공을 놓치고도 한동안 따라간 선수 이야기를 먼저 하고 싶다.'
        ],[
          '이름 하나를 더 쓸 자리',
          '공책을 펴고 한 줄을 두 칸으로 나눴다. 한쪽에는 골을 넣는 선수, 옆에는 공을 이어 주는 선수. 이대로 잠깐 바라보고 있으니 줄을 하나 더 그어야 하나 싶다. 그 앞에는 언제나 궁금한 자리가 하나 더 있다.',
          '오늘은 '+who+'의 도움 칸에서 한참을 멈췄다. 출전은 '+row[2]+'경기, 도움은 '+n+'개다. 이 선수에게 공이 가기 전에 누가 고개를 들었을까. 공이 오지 않아도 뒤쪽으로 돌아 뛰며 길을 열어 줄 사람이 있었을까.',
          '문득 내 공책이 너무 좁게 느껴졌다. 화살표 하나로 적어 두기엔 패스를 보낼 수도, 접을 수도 있는 짧은 순간이 아깝다. 그때 잠깐 보였을 빈자리를 따로 그려 두고 싶다.',
          '다음 경기에는 '+tag+' 쪽만 따라가는 대신 그 주변도 한꺼번에 보려 한다. 공을 받지 못한 사람의 이름을 찾으면 따로 동그라미를 그릴 작정이다.',
          '물론 그 칸을 비워 둬야 하는 날도 있겠다. 내가 본 것과 나중에 상상으로 채워 넣은 것을 구별하고 싶어 처음으로 연필 끝에 지우개를 달았다.'
        ],[
          '비어 있는 줄에도 쓸 말은 있다',
          '나는 마음에 둔 장면이 하나 생기면 그걸 보겠다고 다른 것들을 놓치곤 한다. 이번에는 공을 앞으로 연결한 선수가 잠깐 멈추지 않고 다시 달려가는 모습을 하나만 찾고 싶다. 벌써부터 다른 쪽이 걱정이다.',
          '선수단 기록에서 눈에 들어온 건 '+who+' 옆에 찍힌 '+n+'도움이다. 다음 한 개를 세어 볼까 하는 생각이 들었다. 하지만 그렇게 목표를 정하면 마음에 드는 패스를 보고도 골이 날 때까지 기뻐하지 못할 것 같다.',
          '그래서 줄 하나를 비워 놓기로 했다. 슛이 나오지 않더라도, 공이 동료에게 닿지 않더라도, 시도하기 어려웠겠다 싶은 장면을 만난다면 내가 먼저 거기다 표시를 하고 싶다.',
          '그 빈칸을 채울 사람이 꼭 '+tag+'일 필요도 없다. 한 사람을 잘 보겠다고 펼친 공책에 생각지도 못한 다른 이름이 들어오면 그건 그것대로 반가운 일이다.',
          '경기가 끝나고 아무것도 쓰지 못했다면 그대로 집에 가져올 생각이다. 얼마나 기다렸는지, 그러다 내가 어디에 눈길을 빼앗겼는지는 그 밑에 작은 글씨로 덧붙이면 된다.'
        ],[
          '경기 뒤에 천천히 읽는 순서',
          '오늘은 순서를 바꿔 봤다. 골을 넣은 선수부터 찾는 대신 누가 마지막에 공을 건넸을지 먼저 떠올려 보는 것이다. 답을 알고 나면 쉬운 문제라도 막상 거꾸로 생각해 보려니 의외로 머뭇거리게 된다.',
          '그렇게 펼쳐 본 명단에서 '+who+'의 '+n+'도움을 다시 읽었다. 언젠가는 이 숫자 옆에 짧은 낱말을 하나씩 붙일 수 있었으면 한다. 내가 직접 보고도 오래 잊지 못할 만한 말이면 좋겠다.',
          '빠르게, 가볍게, 혹은 뜻밖에. 어떤 말을 적게 될지는 모른다. 받는 사람이 한 걸음 덜 뛰어도 되는 패스를 만나면 그때는 편하게, 라고 작게 덧붙이고 싶다.',
          '한 경기의 마지막 장면이 그 앞에 있던 일을 모두 덮어 버리는 날도 있을 것이다. 그럴수록 기록을 펼치기 전에 마음속으로 공이 온 길을 천천히 되짚어 볼 생각이다.',
          '이 편지를 접으면 이번에는 반대로 첫 패스를 기다릴 차례다. '+tag+' 쪽으로 공이 가는 첫 순간에 나는 어떤 말을 고를까. 답을 미리 적지 않으려고 연필은 아직 주머니 안에 넣어 뒀다.'
        ]);
      }

      function plainLetter(g,pick) {
        const opener=g?g.opp+'전, 우리 팀 기준 '+g.gf+' 대 '+g.ga+'. ':'';
        return pick([
          '종이에 적은 점수 너머로',opener+'경기 한 편을 오래 기억하는 데 필요한 건 뭘까. 나는 늘 작은 종이를 꺼내 가운데에 줄을 하나 긋는다. 왼쪽에 우리 팀을 쓰고 오른쪽에 상대 팀을 써 놓으면 바로 그 사이에 공이 굴러갈 자리가 생긴다.',
          '다음에는 그 빈 곳을 작은 화살표로 채워 보고 싶다. 공이 가는 길을 따라가다가 마음에 드는 패스를 만나면 잠깐 멈추고 싶다. 공을 내준 사람이 잠시 뒤 어디에 서게 될지도 궁금하다.',
          '이름까지 다 써 넣을 수는 없을 것이다. 등번호를 기억해 두는 것만 해도 내게는 꽤 어려운 일이다. 그래도 눈앞의 작은 조각들을 모으다 보면 한 줄로는 적을 수 없던 이야기가 남을 것 같다.',
          '일단은 종이 양쪽을 비워 놓았다. 나란히 앉을 사람이 있다면 어느 쪽을 먼저 채울지 물어보고 싶다. 두 사람이 같은 곳에 표시를 할지, 서로 처음 듣는 이름을 알려 줄지도 궁금하다.',
          '다음 편지는 내가 그은 화살표의 끝에서 시작해 볼까 한다. 어디로 향했든 종이를 펼쳐 봐야 다시 알 수 있는 길이면 좋겠다.'
        ],[
          '한 사람만 더 기억한다면',opener+'오늘은 문장을 쓰는 대신 명단의 여백에 작은 동그라미를 그려 보려 한다. 경기에서 가장 오랫동안 이름이 불리지 않을 것 같은 사람을 미리 골라 표시해 둘 생각이다.',
          '골문 앞에서 공을 기다리는 선수를 보고 있으면 그 뒤를 따라오는 사람이 궁금해진다. 먼저 가서 기다릴 수도 있고, 내내 제자리를 지킬 수도 있겠다. 나는 그런 망설임을 오래 보고 싶다.',
          '물론 멀리서 한 사람을 내내 찾아다니는 일은 내 생각만큼 쉽지 않을 것이다. 눈을 감았다 뜨는 사이에 공은 방향을 바꿀 수 있고 어느 쪽을 따라갈지 나도 금방 마음을 바꿀 수 있으니까.',
          '그래도 다음 경기가 끝나면 딱 한 이름만 더 꺼내 보고 싶다. 잘했는지 못했는지 줄을 세우는 대신, 그 사람에게 공이 오기 직전에 내가 어떤 생각을 했는지 짧게 쓰려고 한다.',
          '내가 고른 이름과 당신이 적은 이름이 다르면 좋겠다. 돌아오는 길에 서로 한 명씩 새로 알아 갈 수 있으면 그날은 꽤 오래 기억하게 될 것 같다.'
        ],[
          '기다리는 쪽을 응원하는 날',opener+'내가 오늘 마음에 새겨 두려는 건 기회를 기다릴 선수다. 경기가 시작될 때 함께 뛰지 못해도, 준비를 마치고 나가는 짧은 순간에 그 사람의 이름을 한 번은 제대로 기억해 보고 싶다.',
          '공이 멀리 있는 동안에는 누굴 봐야 하나 생각하다가 자꾸만 명단 아래쪽으로 시선이 간다. 다음에 빈자리가 나면 누가 그쪽으로 갈까. 그 이름을 부르게 될 순간은 얼마나 멀리 있을까.',
          '아무도 부르지 않는 날도 있을 것이다. 그때의 기분을 내가 짐작해서 쓰는 일은 삼가려고 한다. 내가 아는 기다림은 내 쪽에서 보낸 시간뿐이라는 생각이 든다.',
          '다음번에는 후보 명단에서 떠올린 이름 하나를 종이 귀퉁이에 적어 둘 작정이다. 시간이 지나도 그 이름을 굳이 지우고 다른 이름으로 바꿔 쓰지는 않으려고 한다.',
          '바라던 장면을 만나면 좋은 일이다. 만나지 못하더라도 그다음 경기를 보러 갈 때 종이를 한 번 더 펼쳐 볼 핑계가 생기는 셈이다.'
        ],[
          '마지막에 펼치는 기록 한 장',opener+'나는 경기를 다 보고 나면 가끔 아무것도 읽지 않은 채 잠깐 앉아 있고 싶다. 제일 먼저 떠오르는 것이 무엇인지 궁금해서다. 미리 답을 알게 되면 내 기억이 슬며시 바뀔 것 같다.',
          '다음에는 첫 번째로 떠오른 장면을 마음속으로 거꾸로 돌려 보려고 한다. 그 자리에 오기 전의 공은 어디에 있었을까. 그 바로 앞에는 누구의 발끝을 떠났을까.',
          '정확히 맞힐 자신은 없다. 누구의 이름도 생각나지 않을 때는 방향만 그려 둘 생각이다. 왼쪽인지 오른쪽인지, 멀리 갔는지 짧게 돌아왔는지 나중에 다시 떠올릴 단서가 있으면 된다.',
          '기록을 펼칠 때가 되면 그제야 내가 오래 쳐다보던 사람과 이름이 남은 선수를 나란히 놓아 볼 것이다. 둘이 전혀 다르다면 그 이유를 이야기하는 편지가 한 통 더 생길지도 모른다.',
          '이런 얘기를 쓰다 보니 오늘은 오히려 다음 경기가 더 궁금해졌다. 또 어떤 이름이 내 수첩의 마지막 줄까지 따라올까.'
        ]);
      }
      vPress.terrace=({d,g,f,i,s,phase,prev,pick,say})=>{
        const row=stamp(i);
        if (!row || !api.vLetter(i)) return '';
        const p=person(d,row);
        if (row[1] && (!eligible(d,p) || +p.apps!==row[2] || +p.assists!==row[3])) return '';
        const detailRow=detail(d,p), no=p && natural(p.number) && p.number>0 && p.number<=99 ? +p.number : 0;
        const last=stamp(prev[0]), prior=api.vLetter(prev[0]), {q,reply}=api.vLetter(i);
        const answered=p && last && row[0] && str(row[0])===str(last[0]) && row[1]===last[1] &&
          row[2]>=last[2] && row[3]>last[3];
        const page=[1,2,3].includes(s.page)?s.page:0;
        const labels=['편지','기록 메모','한 컷','답장'];
        const tabs=labels.map((x,j)=>button('page',(j+1)+'면　'+x,''+j,page===j?'p3t-on':'')).join('');
        const fig=()=>'<div class="p3t-print">'+print(no,p?p.name:'',phase)+'<b>'+
          e((no?no+'　/　':'')+(p?p.name:d.club))+'</b></div>';
        const stats=p?[row[2]+'경기',natural(p.goals)?+p.goals+'골':'',row[3]+'도움'].filter(Boolean).join(' · '):
          g?g.opp+'전 '+score(g):f.lead||d.club;
        const detailStats=['kp','cc'].map((key,j)=>natural(detailRow[key])?['키패스 ','기회 창출 '][j]+detailRow[key]+'회':'').filter(Boolean);
        const panel='<div class="p3t-stats"><b>기록 메모</b>　'+(p?'선수단 누적':g?'경기 결과':'구단')+'　'+e(stats)+
          (detailStats.length?'<br><b>선수 상세</b>　'+e(detailStats.join(' · ')):'')+'</div>';
        const frame=body=>'<article class="p3t"><div class="s2-between p3t-mast"><strong>'+e(name('terrace',d))+
          '</strong><b>'+e(d.club)+'　/　팬진</b><em>가상 독자 편지</em></div><div class="s2-row p3t-nav">'+tabs+'</div>'+
          '<div class="p3t-grid">'+body+'</div></article>';
        if (page===1) {
          return frame('<div><span>2면　/　편집부</span><h2>'+e(p?p.name:d.club)+'</h2>'+panel+
            '<details open><summary>기록을 읽는 범위</summary>'+say(p?
              pick('선수단 전체 누적에서 출전과 도움을 확인했다.','이번 편지의 수치는 한 경기의 기록과 따로 읽어야 한다.',
                '선수별 기록에는 서로 다른 대회가 함께 들어갈 수 있다.','도움 한 줄로 당시 패스의 방향까지 알 수는 없다.'):
              pick('이름을 확인하지 못한 장면은 감상으로만 남겨 둔다.','경기마다 명단을 확인한 뒤 선수 이야기를 잇는다.',
                '선발과 대기 명단은 각각 확인이 필요하다.','팀 기록과 필자의 기억은 나눠 읽는다.'))+'</details></div>'+fig());
        }
        if (page===2) {
          return frame(fig()+'<div><span>3면　/　편집부 삽화</span><h2>'+e(pick('머플러 너머로','다음 이름을 기다리며','빈칸을 들고','한 줄씩 거꾸로'))+'</h2>'+
            say(pick('머플러를 내려놓으면 그 너머로 무엇이 가장 먼저 보일까?',
              '등을 맞댄 두 사람의 수첩에 서로 다른 이름을 적어 보면 어떨까?',
              '기다리다 목이 길어질까 봐, 오늘은 머플러를 한 바퀴 더 감아 본다.',
              '글씨를 따라 오른쪽에서 왼쪽으로, 이번엔 공이 지나온 길을 상상해 본다.'))+
            '<div class="p3t-sign">편집부 창작 삽화</div></div>');
        }
        if (page===3) return frame('<div><span>4면　/　이번 편지의 물음</span>'+say(q,'h2')+
          '<div class="p3t-sign">'+authors[phase]+'　/　가상 필자</div></div><div><span>독자의 답장</span>'+
          say(reply)+'<div class="p3t-sign">'+authors[(phase+1)%4]+'　/　가상 독자</div></div>');
        const [title,...paragraphs]=p?letter(row,no,detailRow,pick):plainLetter(g,pick);
        const lead=answered?say('지난 편지에 적은 '+row[1]+'의 도움이 '+last[3]+'개에서 '+row[3]+'개로 늘었다.','p','p3t-note'):
          prior?'<span>지난 편지의 물음</span>'+say(prior.q,'p','p3t-note'):'';
        return frame('<div>'+fig()+panel+'</div><div><span>응원석에서 보내는 편지　/　'+authors[phase]+'</span><h2>'+e(title)+'</h2>'+
          lead+paragraphs.map(x=>say(x)).join('')+say(q,'p','p3t-note')+
          '<div class="p3t-sign">가상 필자　/　'+authors[phase]+'</div></div>');
      };
    }());
    styles.push(`
  .s2 .p3t{background:#fbefce;color:#241b21;padding:clamp(16px,2.2cqw,32px);border-radius:4px}
  .s2 .p3t-mast{gap:16px;border-bottom:4px solid #2b2123;padding-bottom:12px}
  .s2 .p3t-mast strong{font:clamp(32px,4.7cqw,54px)/1.2 var(--fat);letter-spacing:-.02em;transform:skew(-6deg);text-transform:uppercase}
  .s2 .p3t-mast em{border:2px solid #87243b;color:#87243b;padding:5px 12px;transform:rotate(-3deg);font-size:15px;font-weight:bold;font-style:normal;margin-left:auto}
  .s2 .p3t-nav{padding:10px 0;border-bottom:1px solid #aa9161}
  .s2 .p3t-nav .s2-btn{color:#3d2423;background:transparent;border-color:transparent}
  .s2 .p3t-nav .s2-btn:hover,.s2 .p3t-nav .p3t-on{color:#ffefc8;background:#812039}
  .s2 .p3t-grid{display:grid;grid-template-columns:minmax(0,39fr) minmax(0,61fr);align-items:start;gap:clamp(20px,3cqw,42px);max-width:1180px;margin:22px auto 8px}
  .s2 .p3t-print{display:grid;justify-items:start}
  .s2 .p3t-print svg{width:100%;height:auto;display:block}
  .s2 .p3t-print b{position:relative;transform:rotate(-3deg);max-width:88%;margin:-13% 0 3px 6%;padding:6px 14px;background:#ffca50;font:clamp(18px,2cqw,25px) var(--fat);text-transform:uppercase;letter-spacing:.035em}
  .s2 .p3t-grid>div>span,.s2 .p3t-grid summary,.s2 .p3t-stats b,.s2 .p3t-sign{font-size:14px;font-weight:700;color:#87243b}
  .s2 .p3t-sign{text-align:right}.s2 .p3t-grid summary{cursor:pointer}
  .s2 .p3t-grid h2{font:clamp(30px,3.8cqw,45px)/1.2 var(--fat);letter-spacing:-.035em;text-wrap:balance;margin:9px 0 17px;color:#241b21}
  .s2 .p3t-grid p{font:700 clamp(16px,1.5cqw,19px)/1.85 var(--ser);margin:13px 0;letter-spacing:-.021em;max-width:41em}
  .s2 .p3t-grid p.p3t-note{color:#812039}
  .s2 .p3t-stats{padding:12px 0;border-block:1px dashed #a08b63;margin:16px 0;font-size:15px;color:#453627;line-height:1.85}
  @container stand2 (max-width:899px){.s2 .p3t-grid{grid-template-columns:minmax(0,1fr)}.s2 .p3t-grid .p3t-print{max-width:380px;margin:auto}.s2 .p3t-nav{gap:4px}.s2 .p3t-nav .s2-btn{padding-inline:8px}}
  `);
    // Daily page four. The saved month holds points and games, never past ranks.
    vPress.league=({d,g,f,say,pick,inPaper})=>{
      if(!f.current || !d.club || !d.division || !d.season || d._tableOld ||
          g && (!f.league || g.league===false || g.comp && g.comp!==d.division)) return '';
      const dateOf=x=>{
        const t=day({date:x});
        return /^\d{4}-\d\d-\d\d$/.test(t) && Number.isFinite(Date.parse(t)) && new Date(t).toISOString().slice(0,10)===t?t:'';
      };
      const st=d.status||{}, today=dateOf(d.gameDate), list=a=>Array.isArray(a)?a.filter(Boolean):[];
      const scope=r=>[r.div,r.division,r.comp].every(t=>!t || t===d.division) &&
        (!r.season || r.season===d.season) && (!r.club || r.club===d.club) && (!r.career || r.career===d.career);
      const current=r=>scope(r) && [r.date,r.asOf].every(v=>!v || dateOf(v)===today);
      if(!today || !current(st) || d.tableDate && dateOf(d.tableDate)!==today) return '';
      const table=list(d.table), own=table.filter(r=>r.mine===true);
      const me=own.length===1?own[0]:!own.length?table.find(r=>r.team===d.club):null;
      const usable=r=>r && r.team && current(r) && [r.pos,r.played,r.points].every(natural) && +r.pos>0 &&
        table.filter(x=>x.team===r.team).length===1 && table.filter(x=>+x.pos===+r.pos).length===1;
      const adj=usable(me) && me.team===d.club && (!natural(st.played)||+me.played===+st.played) &&
        (!natural(st.position)||+me.pos===+st.position) && (!natural(st.points)||+me.points===+st.points) ?
        table.filter(r=>Math.abs(r.pos-me.pos)===1 && usable(r) && !r.mine && r.team!==d.club):[];
      const line=(l,r)=>'<div class="p3lg-line"><span>'+e(l)+'</span><b>'+e(r)+'</b></div>';
      const head=t=>'<h3>'+e(t)+'</h3>';
      let lead='', graphic='', detail='';
      if(adj.length) {
        const rows=adj.concat(me).sort((a,b)=>a.pos-b.pos);
        const near=adj.slice().sort((a,b)=>Math.abs(a.points-me.points)-Math.abs(b.points-me.points)||a.pos-b.pos)[0];
        const gap=Math.abs(near.points-me.points), side=+near.pos<+me.pos?'위':'아래';
        lead='<h2>한 계단의 차이</h2>'+say(pick(
          '한 계단 '+side+'의 '+near.team+'. 우리 팀과의 승점 차는 '+gap+'점이다.',
          '현재 바로 '+side+' 순위의 팀과 승점 '+gap+'점 차이다. 두 팀이 치른 경기 수도 함께 보자.',
          '바로 '+side+' 구단의 승점은 '+near.points+'점이다. 우리 팀과는 '+gap+'점 차이다.',
          '오늘 순위표에서 우리 팀 바로 '+side+'를 살펴봤다. '+near.team+' 쪽과는 승점 차가 '+gap+'점이다.'));
        if(!inPaper)graphic='<table><caption>리그 순위표 · 우리 팀과의 승점 차</caption>'+
          '<thead><tr><th>순위</th><th>구단</th><th>경기</th><th>승점</th><th>차이</th></tr></thead><tbody>'+
          rows.map(r=>'<tr'+(r===me?' class="p3lg-us"':'')+'><td>'+e(r.pos)+'위</td><th scope="row">'+e(r.team)+
            '</th><td>'+e(r.played)+'</td><td>'+e(r.points)+'점</td><td>'+(r===me?'—':Math.abs(me.points-r.points)+'점')+'</td></tr>').join('')+
          '</tbody></table>';
        let old;
        try { old=Y.loadJson(Y.careerKey(d,'tblsnap'),null); } catch (_) {}
        if(old && old.season===d.season && old.div===d.division && scope(old)) {
          for(const month of Object.keys(old.m||{}).sort().reverse()) {
            const hit=old.m[month], date=dateOf(hit&&hit.d);
            if(!date || date>=today || date.slice(0,7)!==month || !hit.t || !scope(hit)) continue;
            const delta=r=>{
              const q=hit.t[r.team];
              if(!Array.isArray(q) || !natural(q[0]) || !natural(q[6])) return '';
              const n=+r.played-q[0], p=+r.points-q[6];
              return n>0 && p>=0 && p<=3*n ? n+'경기 · +'+p+'점' : '';
            };
            const comparable=rows.filter(delta);
            if(!comparable.includes(me) || comparable.length<2) continue;
            detail+=head(date+' 이후 승점 변화')+comparable.map(r=>line(r.team,delta(r))).join('');
            break;
          }
        }
      }
      const stats=d.stats||{}, transfers=list(stats.transfers);
      const buys=current(stats)?transfers.filter(r=>current(r) && r.team && !r.mine && r.team!==d.club &&
        natural(r.inCount) && +r.inCount>0 && transfers.filter(x=>x.team===r.team).length===1 &&
        table.some(x=>x.team===r.team && usable(x))):[];
      if(buys.length) {
        const title='다른 구단의 리그 영입 집계', items=buys.map(r=>line(r.team,r.inCount+'명')).join('');
        detail+=inPaper?head(title)+'<div class="ol-buys2">'+items+'</div>':'<details><summary>'+title+'</summary>'+items+'</details>';
      }
      const rival=d.extras?.rival;
      if(g && g.opp && g.comp===d.division && rival && rival.team===g.opp && scope(rival) && dateOf(g.date)) {
        const prev=games(d).filter(x=>x.opp===g.opp && x.comp===g.comp && dateOf(x.date) && day(x)<day(g) &&
          x.league!==false && scope(x) && !x.aet && !x.pens && !x.shootout && !x.extraTime);
        if(prev.length && (!prev[1] || day(prev[0])!==day(prev[1])) && !g.aet && !g.pens && !g.shootout && !g.extraTime) {
          detail+=head('라이벌전 · '+g.opp)+[prev[0],g].map(x=>line(day(x)+(x.home===true?' 홈':x.home===false?' 원정':''),score(x))).join('');
        }
      }
      if(!lead && !detail) return '';
      return '<article class="p3lg"><header><b>4면　/　리그와 다른 구단</b><span>'+e([d.division,today].join('　·　'))+
        '</span></header><div class="p3lg-grid'+(graphic?'':' p3lg-only')+'"><div><small>FM 스포츠 데일리　·　가상 편집부</small>'+lead+
        detail+'</div>'+graphic+'</div></article>';
    };
    styles.push(`
  .s2 .p3lg{max-width:1220px;margin:auto;background:#f6f0de;color:#282219;padding:18px clamp(16px,2.4cqw,36px);font-size:clamp(16px,1.4cqw,18px);overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
  .s2 .p3lg header{display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px 15px;align-items:center;border-bottom:4px double #443c30;padding:0 0 10px}
  .s2 .p3lg header b,.s2 .p3lg summary{font-weight:800;color:#81283d}
  .s2 .p3lg header span,.s2 .p3lg small{font-size:14px;color:#645342}
  .s2 .p3lg-grid{display:grid;grid-template-columns:minmax(0,45fr) minmax(0,55fr);align-items:start;gap:clamp(18px,3cqw,42px);padding:18px 0 12px}
  .s2 .p3lg h2{font:900 clamp(26px,3.2cqw,33px)/1.35 var(--ser);letter-spacing:-.05em;margin:8px 0;color:inherit}
  .s2 .p3lg h3{font:800 1em/1.6 var(--ser);margin:15px 0 4px;color:inherit}
  .s2 .p3lg p{font:500 1em/1.75 var(--ser);margin:5px 0 10px;color:inherit}
  .s2 .p3lg table{width:100%;border-collapse:collapse;color:inherit;background:transparent;font-size:1em;line-height:1.5}
  .s2 .p3lg caption{text-align:left;font-size:14px;color:#594c3f;padding-bottom:7px}
  .s2 .p3lg th,.s2 .p3lg td{padding:10px 6px;text-align:right;border:0;border-bottom:1px solid #c6b999;color:inherit;background:transparent;white-space:normal}
  .s2 .p3lg tr>:nth-child(2){text-align:left;width:44%}
  .s2 .p3lg thead{border-top:2px solid #39332c;font-size:.88em}
  .s2 .p3lg .p3lg-us{background:#79233a;color:#fff}
  .s2 .p3lg-line{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #c6b999;padding:6px 0;font-size:.94em}
  .s2 .p3lg summary{cursor:pointer;margin:14px 0 6px;font-size:.92em}
  .s2 .p3lg-only{display:block;max-width:44em;margin:auto}
  @container stand2 (max-width:899px){
    .s2 .p3lg-grid{grid-template-columns:minmax(0,1fr)}
    .s2 .p3lg th,.s2 .p3lg td{padding:9px 3px;font-size:15px}
    .s2 .p3lg tr>:nth-child(2){width:36%}
  }
  `);

    const label={daily:'독립 칼럼',whistle:'득점 맞대결',locker:'취재 수첩',pitch:'분모와 순위',chron:'인물 연재',
      offside:'해설과 후속 방송',terrace:'독자 편지와 답장',board:'원글과 내 판단'};
    const spreadLabel=(k,spread)=>k==='daily'&&spread===1?'4면 부록 · 리그와 다른 구단':label[k];
    const warn='<p class="of-warn" role="status">기존 보관함을 읽지 못해 덮어쓰지 않았습니다.</p>';
    function oldExtra(d,g,k,i,b,s) {
      // Historical issues never consult the current squad or standings.
      const a=i?.printed?.[k]&&i.articles[k], letter=k==='terrace'&&i?.printed?.[k]&&api.vLetter?.(i);
      return '<article class="p3-brief"><small>'+e(caption(d,g))+'　·　'+(a?'보관한 요약':'당시 경기 기록으로 재구성')+'</small>'+
        '<h2>'+e(a?.title||d.club+' '+score(g)+' '+g.opp)+'</h2>'+
        list(a?.lines).map(t=>'<p>'+e(t)+'</p>').join('')+(letter?'<p>가상 독자　'+e(letter.q)+'</p><p>답장　'+e(letter.reply)+'</p>':'')+
        (k==='board'&&i&&api.vHistorical?api.vHistorical(d,s,i,b):'')+'</article>';
    }
    function issue(d,g,f,b) {
      const id=version(d,g), k=gameId(d,g);
      let i=b.issues.find(x=>x.id===id);
      if(!i&&f.current){
        i={id,key:k,date:day(g),opp:g.opp,home:g.home,comp:g.comp||'',articles:{},printed:{}};
        stampPress(d,g,f,b,i);
        b.issues.unshift(i);
      }
      return i;
    }
    function renderExtra(input,g,k,page=0,spread=0,ai=false,session,original=[]) {
      if(!input||!g||!BY[k]||!valid(day(g))||!natural(g.gf)||!natural(g.ga)||!g.opp)return '';
      const d=pressData(input), latest=games(d)[0], s=session||{page}, b=ofJournal(d);
      const current=latest&&version(d,latest)===version(d,g)&&!s.frozen;
      const f=current?validated(d,g,k,ai):{current:false};
      const i=issue(d,g,f,b);
      if(!current)return oldExtra(d,g,k,i,b,s);
      const a=i.articles[k]||{title:caption(d,g)}, phase=i.v3.p, desk=proofDesk(d,g,f,b,i,k);
      const ctx={d,g,s,i,b,f,k,a,phase,inPaper:!!s.inPaper,prev:desk.prev,say:desk.say,pick:(...arr)=>arr[phase%arr.length]};
      const league=k==='daily'&&spread===1;
      let source=league?vPress.league?.(ctx):vPress[k]?.(ctx);
      if(!source && league && s.inPaper)return '';
      if(!source) {
        source=pressBrief(ctx);
        if(league)source='<article class="p3-brief"><b>4면 부록　·　'+e(g.comp||g.opp)+'</b><p>'+
          (f.league?'같은 시점의 인접 구단 기록이 더 필요합니다.':'이 경기에는 리그 순위표를 붙이지 않습니다.')+'</p></article>';
      }
      const alternate=desk.revision(source);
      const checked=desk.proof(alternate||source,alternate?'':f.ai);
      let {body,approved,short}=checked;
      if(short)body='<article class="p3-brief" data-brief><b>단신　·　'+e(caption(d,g))+'</b>'+
        '<div class="s2-between"><span>'+e(d.club)+'</span><b>'+e(score(g))+'</b><span>'+e(g.opp)+'</span></div></article>';
      const showAI=!short&&(alternate||checked.checked.length);
      if(showAI)body='<div class="p3-ai">'+(alternate?'AI 기자 · 문체 대조 완료':'AI 기자 · 경기 기록 대조 완료<p data-prose>'+e(f.ai)+'</p>')+'</div>'+body;
      const checkedLegacy=desk.legacy(original,approved.concat(checked.checked),spread);
      if(checkedLegacy&&s.inPaper)body='<p class="of-alert">이전 호와 겹치는 문장이 있습니다. 원래 지면은 전문을 보존했습니다.</p>'+body;
      else if(checkedLegacy)body='<details class="of-alert"><summary>이전 호와 겹치는 문장이 있습니다</summary>원래 지면은 전문을 보존했습니다. 별책은 대조를 통과한 새 문장만 싣습니다.</details>'+body;
      const first=!i.printed[k];
      if(first){
        i.printed[k]=true;
        if(!i.articles[k])i.articles[k]={title:caption(d,g),lines:[]};
        if(k==='whistle'&&i.v3.whistle){
          i.articles[k].lines=i.v3.whistle.slice(0,2).map((id,j)=>{const p=api.squadPlayer(d,id);return p?p.name+' '+i.v3.whistle[j+2]+'골':'';}).filter(Boolean);
        }
        if(k==='locker'&&i.v3.locker?.[0])i.articles[k].lines=[i.v3.locker[0]+' 만료 예정'];
      }
      desk.retain(approved.concat(checked.checked));
      if(!save(d,b))body+=warn;
      return body;
    }
    // OF_TEST_HOOK
    // Cross-reading is local to the current host. Subscription, favourite and rack settings never change.
    const targets={daily:['offside','chron'],whistle:['pitch','daily'],locker:['chron','terrace'],
      offside:['daily','pitch'],pitch:['whistle','offside'],chron:['terrace','locker'],terrace:['chron','board'],board:['terrace','locker']};
    function locationOf(d,g,k) {
      const matching=list(d.recent).slice(0,8).filter(x=>version(d,x)===version(d,g));
      if(matching.length!==1)return -1;
      const idx=d.recent.indexOf(matching[0]);
      if(idx>0&&!ofJournal(d).issues.find(x=>x.id===version(d,g))?.printed?.[k])return -1;
      return idx;
    }
    function usable(d,g,k) {
      return BY[k]&&prefs().sub[k]&&(k!=='board'||OB())&&locationOf(d,g,k)>=0;
    }
    api.links=(panel,s)=>{
      const {d,g,k}=s;
      const back=ST.ofTrail?.length?button('back','← 읽던 곳으로'):'';
      panel.querySelector('[data-ofnav]').innerHTML='<nav class="of-links"><b>같은 호 이어 읽기</b>'+
        targets[k].map(t=>usable(d,g,t)?button('related',name(t,d)+' ↗',t):
          '<span>'+e(name(t,d))+' · '+(!prefs().sub[t]?'구독 꺼짐':'같은 호를 열 수 없습니다')+'</span>').join('')+back+'</nav>';
      if(back)panel.querySelector('.of-head')?.insertAdjacentHTML('afterbegin',back);
    };
    function scrollMark(host) {
      const marks=[];
      for(let el=host;el;el=el.parentElement)if(el.scrollHeight>el.clientHeight||el.scrollTop)marks.push([el,el.scrollLeft,el.scrollTop]);
      return {x:window.scrollX,y:window.scrollY,marks,
        expanded:Array.from(host.querySelectorAll('details'),el=>el.open)};
    }
    api.follow=(act,val,s,host,status)=>{
      if(!['related','back','open-issue'].includes(act))return false;
      const d=Y.data?.()||s.d, chain=ST.ofTrail||[], back=act==='back', entry=back?chain[chain.length-1]:null;
      if(back&&!entry)return true;
      const k=back?entry.state.k:act==='open-issue'?'chron':val;
      const prior=act==='open-issue'?ofJournal(d).issues.find(x=>x.id===val):null;
      const g=back?entry.state.g:prior?list(d.recent).find(x=>version(d,x)===prior.id):s.g;
      const fail=msg=>{status(msg);return true;};
      if(act==='open-issue'&&(!prior||!g))return fail(prior?
        ['요약 보관',prior.date,prior.articles.chron?.title,...list(prior.articles.chron?.lines)].filter(Boolean).join(' · '):'보관한 호를 찾지 못했습니다.');
      if(!g||!usable(d,g,k)||back&&scope(entry.state.d)!==scope(d))
        return fail('같은 구단과 시즌의 발행본을 확인할 수 없습니다. 현재 지면을 유지합니다.');
      const idx=locationOf(d,g,k);
      if(back) chain.pop();
      else {
        chain.push({state:s,mark:scrollMark(host)});
        if(chain.length>12)chain.shift();
      }
      ST.ofTrail=chain;
      ST.ofLink=chain.length?{k,host,scope:scope(d),id:version(d,g)}:null;
      ST.idx=idx; ST.fz=null; ST.sp=back?entry.state.position:0;
      ST.key=k+'|'+idx;
      if(back)sessions.set(host,entry.state);
      else sessions.delete(host);
      render(d,host,s.pm?'paper':'');
      const next=host.querySelector('.ofplus[data-ofkey]');
      if(back){
        const {marks,x,y,expanded}=entry.mark;
        Array.from(host.querySelectorAll('details')).forEach((v,j)=>{if(j<expanded.length)v.open=expanded[j];});
        const restore=()=>{
          if(!host.isConnected||sessions.get(host)!==entry.state)return;
          marks.forEach(([el,left,top])=>{el.scrollLeft=left;el.scrollTop=top;});
          window.scrollTo({left:x,top:y,behavior:'instant'});
        };
        restore();requestAnimationFrame(restore);
      } else if(next) {
        next.focus({preventScroll:true});
        next.scrollIntoView({block:'start',behavior:'instant'});
      }
      return true;
    };
    styles.push(`
.ofplus{container:ofreader / inline-size;display:block;max-width:1160px;min-width:0;margin:20px auto 12px;color:#edf2f0;letter-spacing:-.015em;overflow-wrap:anywhere;word-break:keep-all;font:16px/1.65 Pretendard,"Malgun Gothic",sans-serif;--gold:#f9ce75;--ser:"Yagobi Paper Serif",Batang,serif;--fat:Anton,"Black Han Sans",Pretendard,"Malgun Gothic",sans-serif;--sans:Pretendard,"Malgun Gothic",sans-serif;scroll-margin-top:15px}
.ofplus *{box-sizing:border-box;min-width:0}.ofplus:focus{outline:none}.ofplus svg{display:block;width:100%;max-width:100%;height:auto}.ofplus h2,.ofplus h3,.ofplus p,.ofplus footer{color:inherit;text-align:start}.ofplus h2,.ofplus h3{line-height:1.32;margin:.6em 0}.ofplus p{margin:.5em 0;font-size:16px;line-height:1.75}.ofplus article{overflow-wrap:anywhere}.ofplus summary{cursor:pointer}.ofplus small{font-size:14px}
.ofplus .s2-between,.ofplus .s2-row,.ofplus .of-head,.ofplus .of-links,.ofjump{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px}.ofplus .s2-between{justify-content:space-between}
.ofplus .s2-btn{background:#253442;border:1px solid #526473;border-radius:5px;box-shadow:none;min-height:36px;padding:6px 12px;color:#e9f4fa;cursor:pointer;font:700 15px/1.4 Pretendard,"Malgun Gothic",sans-serif;white-space:normal;overflow-wrap:anywhere}.ofplus .s2-btn:is(:hover,:focus-visible,.is-on){background:#fadd94;border-color:#fadd94;color:#1c2530}.ofplus .s2-btn:focus-visible{outline:3px solid #6fbbff;outline-offset:2px}.ofplus .of-head,.ofplus .of-links,.ofjump{padding:11px 16px;background:#1c2731;color:#ecf0f1}.ofplus .of-head b,.ofjump .s2-btn,.ofplus .of-links b{color:var(--gold)}.ofplus .of-head span,.ofjump span{color:#ced9df;font-size:14px}.ofplus .of-head .s2-btn{margin-left:auto}.ofjump{justify-content:space-between;margin:10px auto;max-width:1320px;padding:7px 12px}.ofplus .of-status:not(:empty),.ofplus .of-alert,.ofplus .of-warn{background:#342c21;padding:10px 16px;color:#ffdfa9}.ofplus .of-alert{font-size:14px}.ofplus .p3-brief{background:#21272c;padding:clamp(18px,3cqw,42px);border-top:4px solid var(--gold)}.ofplus .p3-brief h2{font:700 clamp(24px,3cqw,36px)/1.35 var(--ser)}.ofplus .p3-brief .s2-row{padding:16px 0;color:#8ee1ce;gap:24px}.ofplus .p3-ai{padding:12px 18px;background:#212b32;border-left:3px solid var(--gold)}
@container ofreader (max-width:899px){.ofplus .p3p-grid,.ofplus .p3l-spread,.ofplus .p3c-grid,.ofplus .p3o-views,.ofplus .p3t-grid,.ofplus .p3w-cover{grid-template-columns:minmax(0,1fr)}}
`);
    function paint(host,d,f,k,pm) {
      const g=f.fz||(d.recent||[])[f.idx];
      if(!g||!host||!host.querySelector)return;
      const root=host.querySelector('.ol-view');
      if(!root)return;
      if(!document.getElementById('of-style')) {
        const style=document.createElement('style');style.id='of-style';
        style.textContent=styles.join('\n').replace(/\.s2(?=[\s.{:#>])/g,'.ofplus').replace(/@container stand2/g,'@container ofreader');
        document.head.appendChild(style);
      }
      // col-in-v1 (jacob 12-22 '여기에 2번 칼럼을 추가', A안): in the six-page daily the 독립 칼럼 is a page of the paper (5면), not a 별책 below it
      const six=k==='daily'&&pagesOf(f,'daily').length===6;
      const league=six&&root.querySelector('[data-olleague]');
      const slot=league||(six&&root.querySelector('[data-olcol]'));
      const first=six&&!ST.pair?ST.sp:ST.sp*2;
      if(six&&!slot){
        if(first>=2)comicDesk().paint(root,null,d,g,k,{first,spread:Math.floor(first/2)},false);
        return;
      }
      // Page identity and the old supplement index are distinct (4면 = 1, 5면 = 0).
      const spread=six?(league?1:0):ST.sp;
      const sig=scope(d)+version(d,g)+'|'+k+'|'+spread+'|'+!!f.fz+'|'+six;
      let s=sessions.get(host);
      if(!s||s.sig!==sig) { s={sig,page:0,k,spread,frozen:!!f.fz};sessions.set(host,s); }
      Object.assign(s,{g,d,k,pm,first,inPaper:six,position:ST.sp});
      const original=collect(root,k);
      const panel=document.createElement('section');
      panel.className='ofplus';panel.dataset.ofkey=k;panel.setAttribute('aria-label',slot?(league?'리그와 다른 구단':'승부의 이면'):name(k,d)+' 별책');
      panel.tabIndex=-1;
      if(slot){panel.classList.add('ofin');slot.insertBefore(panel,slot.firstChild);} else root.appendChild(panel);
      const anchor=root.querySelector(k==='board'?'.ol-row':'.ol-spread');
      const jump=document.createElement('div');
      jump.className='ofplus ofjump';
      if(!slot)jump.innerHTML=button('jump','별책　·　'+spreadLabel(k,ST.sp)+'　↓')+'<span>'+e(day(g))+'　'+e(g.opp)+'전</span>';
      if(anchor&&!slot)anchor.insertAdjacentElement(k==='board'?'afterend':'beforebegin',jump);
      function repage(scroll) {
        const copy=renderExtra(d,g,k,s.page,s.spread,true,s,original);
        // of-empty-v1 (Fable 4 S-1): a 별책 with no article (only the 단신 score line) stays hidden, strip and box both
        const rest=String(copy||'').replace(/<article class="p3-brief" data-brief>[\s\S]*?<\/article>/g,'').replace(/<[^>]+>/g,'').replace(/\s+/g,'');
        panel.style.display=jump.style.display=rest.length<24?'none':'';
        if(slot){ // PAPERS FULL: the paper's own column stays below; the 독립 칼럼 leads the page
          panel.innerHTML='<div data-ofbody>'+copy+'</div>'+(league?'<div data-ofnav></div>':'')+'<div role="status" class="of-status"></div>';
          if(league&&api.links)api.links(panel,s);
          if(scroll){panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'});}
          return;
        }
        panel.innerHTML='<div class="of-head"><b>별책　/　'+e(spreadLabel(k,s.spread))+'</b><span>'+e(caption(d,g))+'</span>'+
          button('up','본지로 ↑')+'</div><div data-ofbody>'+copy+'</div><div data-ofnav></div><div role="status" class="of-status"></div>';
        if(api.links)api.links(panel,s);
        if(scroll){panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'});}
      }
      const status=t=>{panel.querySelector('.of-status').textContent=t;};
      function action(ev) {
        const el=ev.target.closest('[data-ofact]');
        if(!el)return;
        const act=el.dataset.ofact,val=el.dataset.ofval;
        ev.preventDefault();ev.stopPropagation();
        if(act==='jump'){panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'});return;}
        if(act==='up'){(anchor||root).scrollIntoView({block:'start'});return;}
        if(!turn)return news(d,()=>{if(panel.isConnected)action(ev);});
        const now=Y.data?.()||d;
        if(sessions.get(host)!==s||scope(now)!==scope(d)||(!s.frozen&&version(now,now.recent?.[f.idx]||{})!==version(d,g))){
          status('경기 기록이 바뀌었습니다. 지난 호에서 같은 경기를 다시 열어 주세요.');return;
        }
        useST(pm);
        if(act==='page'&&/^[0-3]$/.test(val)){s.page=+val;repage(true);return;}
        const b=ofJournal(d),i=b.issues.find(x=>x.id===version(d,g));
        if(k==='board'&&api.boardAction?.(act,val,d,b,s,i,panel)) {
          const ok=save(d,b);repage(false);
          if(!ok)status('저장 공간이 부족해 변경 내용을 저장하지 못했습니다.');
          else if(act==='ofb-save')turn.done=()=>status('내 판단을 이 기기에 저장했습니다.');
          return;
        }
        if(api.follow?.(act,val,s,host,status))return;
        if(act==='open-issue'){
          const prior=b.issues.find(x=>x.id===val);
          if(prior)status([prior.date,prior.articles.chron?.title,...list(prior.articles.chron?.lines)].filter(Boolean).join('　·　'));
        }
      }
      repage(false);
      panel.addEventListener('click',action);
      jump.addEventListener('click',action);
      comicDesk().paint(root,panel,d,g,k,s,!!ofJournal(d).issues.find(i=>i.id===version(d,g))?.printed?.[k]);
    }
    // The immutable pages are measured separately. Exclude headings, toolbars, raw tables and navigation.
    function collect(root,k) {
      const selector=k==='board'?'.bd-tx p,.bd-cm p':
        '.ol-sheet p,.ol-sheet blockquote,.ol-sheet .ol-tcap,.ol-sheet .ol-quote,.ol-sheet .ol-deck';
      const rows=Array.from(root.querySelectorAll(selector)).filter(x=>!x.closest('table,nav,button,summary,.ol-foot,.ol-folio,.ofplus,.ol-jump,.ol-pjump,.ol-cont,.ol-kv,.ol-note,.ol-trec,.ol-wby,.ol-ads,.ol-ip,.ol-dby'));
      return rows.filter(x=>!rows.some(t=>t!==x&&t.contains(x))).filter(x=>x.textContent.trim().length>=7);
    }
    return fullReader={paint,same:(l,d,g)=>scope(d)===l.scope&&version(d,g)===l.id,journal:ofJournal,letter:i=>api.vLetter?.(i)};
  }
  function addFolio(v,d,f,k,pm) {
    // A malformed optional source must never take the existing newspaper off screen.
    try { ofReader().paint(v,d,f,k,pm); } catch(err) { try { Y.diag('outlets.full',err); } catch(_) {} }
  }

  // 0712 · Only paperCard's finished-season branch supplies this book. Its original pages stay intact.
  function ofSeason(d, book) {
    const rows = xs => Array.isArray(xs) ? xs.filter(x => x && typeof x === 'object') : [];
    const nat = x => /^(0|[1-9]\d*)$/.test(String(x)) && Number.isSafeInteger(+x);
    const text = x => typeof x === 'string' && !!x.trim();
    const date = x => {
      const t = String(x || '').slice(0, 10);
      return /^\d{4}-\d\d-\d\d$/.test(t) && isFinite(Date.parse(t)) && new Date(t).toISOString().slice(0, 10) === t ? t : '';
    };
    const same = x => x && (!x.career || x.career === d.career) && (!x.club || x.club === d.club) &&
      (!x.season || x.season === d.season) && (!x.division || x.division === d.division);
    const st = d && d.status;
    if (!d || !d.seasonComplete || !same(st) || !nat(st.played) || +st.played < 1 || typeof book !== 'function') return '';
    const end = date(d.gameDate), n = +st.played, squad = rows(d.squad).filter(p => same(p) && (!p.team || p.team === d.club) && text(p.name));
    const lookup = (id, name) => {
      if (id == null || !String(id).trim() || String(id) === '0') return null;
      const list = squad.filter(p => p.id != null && String(p.id) === String(id));
      return list.length === 1 && (!name || name === list[0].name) ? list[0] : null;
    };
    // Use only the requested snapshot, its division and issued public slots. No new issue or private board entry.
    let history = [];
    if (end && d.club && d.season && d.division) try {
      history = rows(ofJournal(d).issues).filter(i => same(i) && !i.rebuilt && date(i.date) && date(i.date) <= end &&
        (!nat(i.v3?.n) || +i.v3.n <= n)).reverse();
    } catch (_) {}
    const entries = k => history.filter(i => i.printed?.[k] && Array.isArray(i.v3?.[k])).map(i => ({issue:i, t:i.v3[k], when:date(i.date)}));
    const section = (title, lines, visual = '') => {
      const body = lines.filter(Boolean).map(x => '<p>' + esc(x) + '</p>').join('');
      return body ? '<div class="ofs-column"><b>' + esc(title) + '</b>' + body + visual + '</div>' : '';
    };
    const pages = [];
    const leaf = (index, label, title, body) => {
      if (body) pages.push({tab:index + '면 · ' + label, html:'<div class="ofs-title">' + esc(title) + '</div><div class="ofs-pair">' + body + '</div>' + comicDesk().end(d,50+index)});
    };

    const pts = x => [...x].reduce((v,c) => v + (c === 'W' ? 3 : c === 'D' ? 1 : 0), 0);
    const form = [st.won, st.drawn, st.lost], validForm = form.every(nat) && form.reduce((v,x) => v + +x, 0) === n;
    const points = /^-?\d+$/.test(String(st.points)) && Number.isSafeInteger(+st.points);
    const table = [n + '경기', nat(st.position) && +st.position && (!nat(st.size) || +st.position <= +st.size) ? st.position + '위' : '',
      points ? '승점 ' + st.points + '점' : ''].filter(Boolean).join(' · ');
    const bar = validForm ? '<div class="ofs-form" aria-hidden="true">' + form.map(x => '<i style="flex:' + (+x) + '"></i>').join('') + '</div>' : '';
    const record = [validForm ? st.won + '승 ' + st.drawn + '무 ' + st.lost + '패' : table,
      points ? '경기당 승점 ' + (st.points / n).toFixed(2) + '점' : ''];
    const runs = entries('daily').map(x => x.t).filter(t => t[3] === d.division && nat(t[0]) && +t[0] >= 6 && +t[0] <= n &&
        nat(t[1]) && /^[WDL]{6}$/.test(t[2]) && +t[1] >= pts(t[2]));
    for (const a of runs) {
      const b = runs.find(z => +z[0] === +a[0] + 6 && +z[1] - a[1] === pts(z[2]));
      if (!b) continue;
      record.push('리그 ' + (a[0] - 5) + '–' + a[0] + '경기에서 ' + pts(a[2]) + '점, 이어진 여섯 경기에서 ' + pts(b[2]) + '점을 얻었다.');
      break;
    }
    const race = [];
    for (const {t,when} of entries('whistle')) {
      if (t.length < 5 || !t.slice(2,5).every(nat) || +t[4] <= Math.max(+t[2],+t[3])) continue;
      const pair = [lookup(t[0]),lookup(t[1])];
      if (pair[0] === pair[1] || !pair.every((p,j) => p && nat(p.goals) && +p.goals >= +t[j+2])) continue;
      race.push(when + ' 발행 · ' + t[4] + '골에 닿은 선수는?', ...pair.map((p,j) => p.name + '　' + t[j+2] + '골 → ' + p.goals + '골'));
      const achieved = pair.filter(p => +p.goals >= +t[4]).map(p => p.name);
      race.push(achieved.length ? '달성 · ' + achieved.join(' / ') : '두 선수 모두 목표에 미치지 못했다.');
      break;
    }
    if (!race.length) race.push(...squad.filter(p => nat(p.goals) && +p.goals).sort((a,b) => b.goals - a.goals).slice(0,2).map(p => p.name + ' · ' + p.goals + '골'));
    leaf(1, '성적', table, section('FM 스포츠 데일리 · 리그', record, bar) + section('데일리 휘슬 · 선수단 누적', race));

    const serial = [];
    for (const {t,when} of entries('chron')) {
      if (t.length < 8 || !text(t[1]) || !t.slice(2,8).every(nat) || +t[2] <= +t[6] || +t[3] <= +t[7]) continue;
      const p = lookup(t[0], t[1]);
      if (!p || ![p.goals,p.assists].every(nat) || +p.goals < +t[6] || +p.assists < +t[7]) continue;
      serial.push(when + ' 발행 · ' + p.name + '의 ' + t[2] + '호 골과 ' + t[3] + '번째 도움, 어느 쪽이 먼저일까?',
        '당시 ' + t[6] + '골 ' + t[7] + '도움 → 결산 ' + p.goals + '골 ' + p.assists + '도움');
      const goal = +p.goals >= +t[2], assist = +p.assists >= +t[3];
      serial.push(goal && assist ? '둘 다 달성했다. 누적 기록만으로는 순서를 알 수 없다.' :
        goal ? '골 기록만 달성했다.' : assist ? '도움 기록만 달성했다.' : '두 칸 모두 다음 시즌을 기약한다.');
      break;
    }
    const rated = squad.filter(p => nat(p.apps) && +p.apps && /^\d+(\.\d+)?$/.test(String(p.rating)) && +p.rating > 0 && +p.rating <= 10)
      .sort((a,b) => b.rating - a.rating).slice(0,3).map(p => p.name + ' · ' + p.apps + '경기 · 평점 ' + (+p.rating).toFixed(2));
    if (!serial.length) {
      const regular = squad.filter(p => nat(p.minutes) && +p.minutes).sort((a,b) => b.minutes - a.minutes)[0];
      if (regular) serial.push(regular.name + ' · ' + regular.minutes + '분 출전', [nat(regular.goals) ? regular.goals + '골' : '',
        nat(regular.assists) ? regular.assists + '도움' : ''].filter(Boolean).join(' · '));
    }
    leaf(2, '인물 연재', '한 선수의 시즌을 따라가다', section('크로니클 · 선수단 누적', serial) + section('출전과 평점', rated));

    const pitch = [], studio = [];
    if (nat(st.goalsFor) && nat(st.goalsAgainst)) {
      const diff = st.goalsFor - st.goalsAgainst;
      pitch.push('리그 ' + st.goalsFor + '득점 · ' + st.goalsAgainst + '실점 · 득실 차 ' + (diff > 0 ? '+' : '') + diff + '골',
        '경기당 ' + (st.goalsFor/n).toFixed(2) + '득점 · ' + (st.goalsAgainst/n).toFixed(2) + '실점');
      studio.push('다음 시즌에는 득점을 늘리는 일과 실점을 줄이는 일 중 어디에 먼저 힘을 쏟을까?');
    }
    const details = same(d.stats) ? rows(d.stats.players) : [];
    for (const row of details) {
      const s = row.s, p = lookup(row.id, row.name);
      if (!p || !same(row) || row.team && row.team !== d.club || !s || !nat(s.hdc) || !nat(s.hda) || +s.hda === 0 ||
        +s.hdc > +s.hda || details.filter(x => String(x.id) === String(row.id)).length !== 1) continue;
      pitch.push('선수 상세 · ' + p.name + '의 헤더 성공 ' + s.hdc + '/' + s.hda + '회 (' + +(100*s.hdc/s.hda).toFixed(1) + '%)');
      break;
    }
    const follow = entries('offside').find(({t}) => t[0] === d.division && nat(t[3]) && +t[3] >= 12 && +t[3] <= n &&
      t.length >= 7 && t.slice(5,7).every(x => nat(x) && +x <= 18));
    if (follow) {
      const t = follow.t;
      studio.unshift(follow.when + ' 후속 방송 · 앞선 여섯 경기 승점 ' + t[5] + '점, 다음 여섯 경기 ' + t[6] + '점.',
        +t[6] === +t[5] ? '두 구간의 승점은 같다.' : '승점이 ' + Math.abs(t[6]-t[5]) + '점 ' + (+t[6] > +t[5] ? '늘었다.' : '줄었다.'));
    }
    leaf(3, '분석', '공격과 수비, 두 가지 질문', section('인사이드 피치 · 기록 분석', pitch) + section('오프사이드 TV · 가상 해설', studio));

    const market = same(d.market) ? d.market : {};
    const season = /^(\d{4})(?:[/-](\d{2}|\d{4}))?$/.exec(String(d.season || ''));
    function confirmed(x) {
      const day = date(x.date);
      if (!day || !end || day > end || !text(x.player) || x.expired || x.pending || x.season && x.season !== d.season ||
        x.career && x.career !== d.career || !season) return false;
      const year = +season[1];
      return !season[2] ? +day.slice(0,4) === year :
        [String(year + 1),String(year + 1).slice(2)].includes(season[2]) && day >= year + '-07-01' && day < (year + 1) + '-07-01';
    }
    const moves = ['arrivals','departures'].flatMap((key,j) => rows(market[key]).filter(confirmed)
      .map(x => (j ? '이탈' : '합류') + ' · ' + x.player + (x.loan ? ' (임대)' : '') + ' · ' + date(x.date)));
    const expiring = squad.filter(p => !p.loanIn && !p.loanedIn && end && date(p.contract) && date(p.contract) >= end &&
      Date.parse(date(p.contract)) - Date.parse(end) <= 365 * 86400000).sort((a,b) => date(a.contract).localeCompare(date(b.contract)))
      .map(p => p.name + ' · ' + date(p.contract));
    const log = (title,list) => section(title, list.slice(0,4), list.length <= 4 ? '' :
      '<details><summary>나머지 ' + (list.length-4) + '건 보기</summary>' + list.slice(4).map(x => '<p>' + esc(x) + '</p>').join('') + '</details>');
    leaf(4, '이적·계약', '선데이 라커룸의 시즌 장부', log('이번 시즌 이동', moves) + log('365일 이내 계약 만료 예정 · 임대 합류 제외', expiring));

    const letter = [], thread = [];
    for (const {issue,when} of entries('terrace')) {
      const pair = ofLetter(issue);
      if (text(pair?.q) && text(pair?.reply)) {
        letter.push(when + ' 발행 · ' + pair.q, pair.reply);
        break;
      }
    }
    for (const {t,when} of entries('board')) {
      if (!text(t[0]) || ![t[2],t[3]].every(nat) || +t[3] > +t[2]) continue;
      const p = lookup(t[6], t[0]);
      thread.push(when + ' 토론 · ' + t[0] + '에게 선발 기회를 더 줄까?', '당시 ' + t[2] + '경기 · 선발 ' + t[3] + '회');
      if (p && [p.apps,p.starts].every(nat) && +p.starts <= +p.apps && +p.starts >= +t[3] && p.apps - t[2] >= p.starts - t[3])
        thread.push('결산 ' + p.apps + '경기 · 선발 ' + p.starts + '회');
      break;
    }
    const voices = section('더 테라스 · 가상 편지와 답장 재구성', letter) + section('백 오브 더 넷 · 가상 토론 재구성', thread);
    leaf(5, '독자 글', voices ? '독자와 나눈 질문' : '독자에게 보내는 편지', voices ||
      section('더 테라스 · 가상 편집부', ['이번 시즌 리그 ' + n + '경기에서 한 경기만 골라 다시 볼 수 있다면, 어떤 날로 돌아가고 싶으신가요?',
        '그날 가장 오래 지켜보고 싶은 선수와 그 이유를 들려주세요.']));

    if (!document.getElementById('ofs-css')) {
      const sheet = document.createElement('style');
      sheet.id = 'ofs-css';
      sheet.textContent = `
.paper .ofs{max-width:960px;margin:26px auto 0;padding:18px 0 0;color:#241e22;border-top:4px double #4d3c38;container:ofs/inline-size;overflow-wrap:anywhere;word-break:keep-all}
.paper .ofs .ofs-flag{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 20px;background:#542236;color:#fff7df;padding:12px 16px;font:700 15px/1.6 "Malgun Gothic",sans-serif}
.paper .ofs .ofs-flag b{font:900 20px/1.45 Batang,serif;color:#ffdb9f}
.paper .ofs .book .bk-tabs{margin:14px 0 12px;padding:0;gap:6px}
.paper .ofs .book .bk-tabs button,.paper .ofs .book .bk-nav button{border-radius:3px;font-size:14px;color:#542236;padding:7px 10px}
.paper .ofs .book .bk-tabs button.on{background:#762840;color:#fffaf1;border-color:#762840}
.paper .ofs .ofs-title{font:900 clamp(23px,4cqw,33px)/1.4 Batang,serif;letter-spacing:-.035em;padding:7px 0 13px}
.paper .ofs .ofs-pair{display:grid;gap:16px 24px;grid-template-columns:minmax(0,1fr)}
.paper .ofs .ofs-column{border-top:2px solid #513831;padding:10px 0 0;min-width:0}
.paper .ofs .ofs-column>b,.paper .ofs summary{font:800 15px/1.55 "Malgun Gothic",sans-serif;color:#812043}
.paper .ofs .ofs-column p{margin:7px 0 0;font:500 16px/1.7 "Malgun Gothic",sans-serif;color:#30272a;max-width:43em}
.paper .ofs .ofs-column details{margin:10px 0 0;padding:0;border:none;background:none}
.paper .ofs summary{cursor:pointer}
.paper .ofs .ofs-form{height:8px;display:flex;gap:2px;margin:14px 0 4px}
.paper .ofs .ofs-form i{background:#256759}
.paper .ofs .ofs-form i:nth-child(2){background:#ae8a50}
.paper .ofs .ofs-form i:last-child{background:#8e2541}
@container ofs (min-width:650px){.paper .ofs .ofs-pair:has(>:nth-child(2)){grid-template-columns:repeat(2,minmax(0,1fr))}}`;
      document.head.appendChild(sheet);
    }
    return '<section class="ofs" aria-label="시즌 신문 별책"><div class="ofs-flag"><b>시즌 신문 별책</b><span>' +
      esc([d.season,d.club,d.division].filter(Boolean).join(' · ')) + '</span></div>' + book('paper-season', pages) + '</section>';
  }

  Y.mods.outlets = { kiosk:fn=>withRecords(frontKeys(),fn), board:fn=>withRecords([BD],fn), vote:v=>v?jset(BD,v):jget(BD,{}),
    toonEnd:(d,n)=>insert(LS+'.toon4.'+d.career,()=>comicDesk().end(d,n)), season:(d,b)=>d?.seasonComplete?insert(archiveKey(d),()=>ofSeason(d,b)):'', render: function (d, v) { render(d, v); }, paper: function (d, v) { if (v && v.closest && v.closest('.pp-ov')) { STP.sp = 0; STP.idx = 0; STP.fz = null; STP.key = ''; } render(d, v, 'paper'); }, best: function (d) { var sv = scraps(), b = sv.list.filter(function (x) { return x.id === sv.best; })[0]; return b || null; }, outlets: OUT, facts: facts, words: { tags: tags, picker: picker, fill: fill, jo: jo }, headline: function (d, k, idx) { var f = facts(d, idx || 0); if (f && !idx) calNote(f); return f ? headline(f, k) : ''; } };
})();
