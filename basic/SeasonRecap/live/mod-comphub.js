/* 야고비 6 · 매치센터 › 참가 대회 (comp-hub-v1, 2026-12-10, jacob: FM 포털 › 대회처럼 "참여하는 대회 나오는 창 하나")
 * Every competition this club plays this season on one screen: the league (compact table with zones and form, board target,
 * next game), each cup (the rounds played, the next round, the board target), and per competition the men of ours who did best
 * in it (rating · goals · assists · clean sheets, from the season's per-game lines YG.perfAll — same numbers as 선수 기록).
 * Three layouts, picked at the top right (jacob 12-10 "다 좋은데" → LAYOUT PICKER RULE): A 대회 판 나란히 (default, FM-like),
 * B 목록 + 큰 판, C 한 줄씩 + 펼치기. The choice is remembered (localStorage yagobi.comphub.lay).
 * Read only: nothing is sent to FM. Data: d.table, d.cupRuns, d.cups, d.records.comps, d.next, d.leagueObjective (already read).
 * Weight: loaded only when the tab opens (app.js renderComps); no timers, no observers; redraws only when its html changes.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.comphub) return;
  var esc = Y.esc, LK = 'yagobi.comphub.lay';
  var UI = { sel: null, open: null, full: {} };
  var S0 = { d: null };
  var LAYS = [['a', '대회 판'], ['b', '목록 + 큰 판'], ['c', '한 줄씩']];

  function lay() { var v = ''; try { v = localStorage.getItem(LK) || ''; } catch (e) { } return /^[abc]$/.test(v) ? v : 'a'; }
  function setLay(v) { try { localStorage.setItem(LK, v); } catch (e) { } }
  function cn(n) { return Y.cleanName ? Y.cleanName(n || '') : String(n || '').trim(); }
  function nm(n) { return String(n || '').replace(/\s+/g, ' ').trim(); }
  function md(s) { try { return Y.md ? Y.md(s) : String(s || '').slice(5, 10).replace('-', '/'); } catch (e) { return ''; } }
  function num(v, dp) { try { return Y.num ? Y.num(v, dp) : (+v).toFixed(dp || 0); } catch (e) { return String(v); } }
  function logo(id, team) { try { var s = Y.logoSrc ? Y.logoSrc(id, team) : ''; return s ? '<img class="ch-cr" src="' + s + '" alt="" onerror="this.remove()">' : '<i class="ch-cr ch-cr0"></i>'; } catch (e) { return '<i class="ch-cr ch-cr0"></i>'; } }

  // ── one colour family per kind of competition (same kinds as the scoreboard, YG.sbxKind) ──
  var KC = { pl: '#5b3f9e', champ: '#b0892f', l1: '#3c6bb0', l2: '#a8433c', facup: '#a83a3a', eflcup: '#2f8a5a', vt: '#1f8585', shield: '#7d6a3a',
    ucl: '#24407a', uel: '#c76a1d', uecl: '#2f8f5b', usc: '#55627a', intl: '#2c6a8f', gen: '#55627a' };
  function kindOf(name, league) {
    var k = { k: 'gen', v: '' }; try { k = Y.sbxKind ? Y.sbxKind(name) : k; } catch (e) { }
    var key = k.v && KC[k.v] ? k.v : k.k; if (!KC[key]) key = league ? 'l1' : 'gen';
    if (league && key === 'gen') key = 'l1';
    return key;
  }
  function short(name) {   // two short lines for the drawn badge
    var s = nm(name).replace(/^UEFA\s*/i, '').replace(/^EFL\s*/i, 'EFL ').replace(/\s*(리그|League)$/i, function (m) { return m; });
    var w = s.split(' ').filter(Boolean); if (!w.length) return '대회';
    if (w.length === 1) return esc(w[0].slice(0, 5));
    return esc(w[0].slice(0, 5)) + '<br>' + esc(w.slice(1).join(' ').slice(0, 5));
  }
  function badge(c, small) {
    var b = '<span class="ch-bd' + (small ? ' s' : '') + '" style="--chk:' + KC[c.kc] + '"><u>' + short(c.name) + '</u>';
    if (c.img) b += '<img src="' + c.img + '" alt="" onerror="this.remove()">';
    return b + '</span>';
  }

  // ── the competitions ────────────────────────────────────
  function isLg(d, g) { return g && (g.comp && d.division ? g.comp === d.division : g.league === true || g.lg === true); }
  function upcoming(d,g) { return !!g && (!g.date || !d.gameDate || String(g.date).slice(0,10)>=String(d.gameDate).slice(0,10)); }
  function perfGames(d) { var P = { games: [] }; try { P = Y.perfAll(d) || P; } catch (e) { } return (P.games || []).filter(function (g) { return g && !(Y.isFriendlyComp && Y.isFriendlyComp(g.comp)); }); }
  function leaders(d, games) {
    var A = {}, keep = {}; (d.squad || []).forEach(function (p) { if (p && p.keeper) keep[cn(p.name)] = 1; });
    games.forEach(function (g) {
      (g.ps || []).forEach(function (x) {
        if (!x || !x.n) return; var a = A[x.n] = A[x.n] || { n: x.n, id: x.id, g: 0, a: 0, rs: 0, rn: 0, cs: 0, k: x.k || keep[x.n] };
        a.g += +x.g || 0; a.a += +x.a || 0; if (x.r > 0) { a.rs += +x.r; a.rn++; }
        if (+g.ga === 0 && (+x.m || 0) >= 60 && (x.k || keep[x.n])) a.cs++;
      });
    });
    var L = Object.keys(A).map(function (k) { return A[k]; }), n = games.length, minR = n >= 6 ? Math.ceil(n * 0.4) : Math.max(1, Math.ceil(n / 2));
    var top = function (f, ok) { return L.filter(ok || function (a) { return f(a) > 0; }).sort(function (a, b) { return f(b) - f(a) || b.rn - a.rn; })[0] || null; };
    var r = top(function (a) { return a.rn ? a.rs / a.rn : 0; }, function (a) { return a.rn >= minR; });
    var out = [];
    if (r) out.push({ t: '최고 평점', n: r.n, v: num(r.rs / r.rn, 2), tip: r.rn + '경기 평균' });
    var gl = top(function (a) { return a.g; }); if (gl) out.push({ t: '최다 득점', n: gl.n, v: gl.g });
    var as = top(function (a) { return a.a; }); if (as) out.push({ t: '최다 도움', n: as.n, v: as.a });
    var cs = top(function (a) { return a.cs; }); if (cs && out.length < 4) out.push({ t: '무실점', n: cs.n, v: cs.cs, tip: '60분 이상 뛴 골키퍼' });
    return out.slice(0, 3);
  }
  // ch-lg-v1 (PC 207 Venezia: '최다 득점 Akor Adams 2' while he has 9 league goals): 야고비 sees only the games played since it was on, so
  //   when it missed league games, goals · assists come from FM's season totals minus what it saw in the cups (rating stays per game seen)
  function lgLeaders(d, pg, me) {
    var lg = pg.filter(function (g) { return isLg(d, g); }), out = leaders(d, lg);
    if (!me || !(me.played > lg.length)) return out;
    var cup = {}; pg.filter(function (g) { return !isLg(d, g); }).forEach(function (g) { (g.ps || []).forEach(function (x) { if (!x || !x.n) return; var c = cup[x.n] = cup[x.n] || { g: 0, a: 0 }; c.g += +x.g || 0; c.a += +x.a || 0; }); });
    var S = (d.squad || []).filter(function (p) { return p && p.name; }).map(function (p) { var n = cn(p.name), c = cup[n] || { g: 0, a: 0 }; return { n: n, id: p.id, g: Math.max(0, (+p.goals || 0) - c.g), a: Math.max(0, (+p.assists || 0) - c.a) }; });
    var best = function (k) { return S.filter(function (x) { return x[k] > 0; }).sort(function (x, y) { return y[k] - x[k]; })[0] || null; };
    var g = best('g'), a = best('a'), tip = '이번 시즌 FM 기록 (컵 경기 골은 뺌)';
    out = out.filter(function (o) { return o.t !== '최다 득점' && o.t !== '최다 도움'; });
    var at = out.length && out[0].t === '최고 평점' ? 1 : 0;
    if (a) out.splice(at, 0, { t: '최다 도움', n: a.n, v: a.a, tip: tip });
    if (g) out.splice(at, 0, { t: '최다 득점', n: g.n, v: g.g, tip: tip });
    return out.slice(0, 3);
  }
  function recOf(d, name, league) { var r = d.records && d.records.comps || []; return r.filter(function (c) { return c && (c.name === name || (league && c.league)); })[0] || null; }
  function list(d) {
    var out = [], pg = perfGames(d), tb = (d.table || []).filter(function (t) { return t && t.team; });
    if (tb.length || d.division) {
      var me = tb.filter(function (t) { return t.mine; })[0] || null, nx = (d.next || []).find(function (g) { return upcoming(d,g) && isLg(d, g); }) || null;
      var played = (d.recent || []).filter(function (g) { return isLg(d,g) && g.res; });
      out.push({ lg: 1, name: d.division || '리그', kc: kindOf(d.division, 1), img: d.hasLeagueLogo ? '/img/league' : '', table: tb, me: me, obj: d.leagueObjective || '', next: nx,
        rec: recOf(d, d.division, 1), played: played, pl: lgLeaders(d, pg, me), st: d.seasonComplete ? 'done' : me ? 'alive' : 'pre' });
    }
    var seen = {};
    (d.cupRuns || []).forEach(function (r) {
      if (!r || !r.name || seen[r.name]) return; seen[r.name] = 1;
      var run = Object.assign({},r,{games:(r.games || []).filter(Boolean)});
      var ended = r.status === 'winner' || r.status === 'out';
      var next = ended ? null : upcoming(d,r.next) ? r.next : (d.next || []).find(g=>upcoming(d,g) && g.comp === r.name);
      var pending = !ended && !next && r.next && !run.games.concat(d.recent||[]).some(g=>g && (!g.comp || g.comp===r.name) && g.date===r.next.date && g.opp===r.next.opp);
      var st = r.status === 'winner' ? 'win' : r.status === 'out' ? 'out' : pending ? 'pending' : run.games.length ? (next ? 'alive' : 'wait') : 'pre';
      out.push({ name: r.name, kc: kindOf(r.name, 0), img: r.hasLogo ? '/img/comp/' + encodeURIComponent(r.name) : '', run: run, obj: r.objective || '', next: next || null, st: st,
        rec: recOf(d, r.name, 0), pl: leaders(d, pg.filter(function (g) { return g.comp === r.name; })) });
    });
    // cups FM still lists for the season but with no run read (finished before Yagobi or not drawn yet): one quiet line
    (d.cups || []).forEach(function (c) { if (!c || !c.name || seen[c.name]) return; seen[c.name] = 1; out.push({ name: c.name, kc: kindOf(c.name, 0), img: '', run: null, obj: '', next: null, st: c.winner ? 'win' : 'old', outcome: c.outcome || '', rec: recOf(d, c.name, 0), pl: [] }); });
    var rank = { alive: 0, wait: 1, pending: 1, win: 2, pre: 3, old: 4, out: 5, done: 0 };
    var lg = out.filter(function (c) { return c.lg; }), cups = out.filter(function (c) { return !c.lg; }).sort(function (a, b) { return rank[a.st] - rank[b.st]; });
    return lg.concat(cups);
  }
  function slimOf(c) { return !c.lg && (c.st === 'out' || c.st === 'pre' || c.st === 'old' || (c.st === 'pending' && !c.run.games.length)); }

  // ── small pieces ────────────────────────────────────────
  function pill(c) {
    if (c.lg) { if (!c.me) return '<span class="ch-pl pre">시작 전</span>'; var z = zoneName(c.me.zone); return '<span class="ch-pl ' + (c.me.zone === 'down' ? 'out' : 'al') + '">' + c.me.pos + '위' + (z ? ' · ' + esc(z) : '') + '</span>'; }
    var r = c.run || {};
    if (c.st === 'win') return '<span class="ch-pl win">🏆 우승</span>';
    if (c.st === 'out') return '<span class="ch-pl out">탈락' + (r.outStage ? ' · ' + esc(r.outStage) : '') + '</span>';
    if (c.st === 'pre') return '<span class="ch-pl pre">시작 전</span>';
    if (c.st === 'pending') return '<span class="ch-pl wait">결과 대기</span>';
    if (c.st === 'old') return '<span class="ch-pl pre">' + esc(c.outcome || '끝남') + '</span>';
    var last = (r.games || [])[r.games.length - 1];
    if (c.st === 'wait') return '<span class="ch-pl wait">' + esc(last && last.stage ? (grp(last.stage) ? '조별 리그 진행 중' : stg(last.stage) + ' 통과') : '진행 중') + '</span>';
    return '<span class="ch-pl al">' + esc(c.next && c.next.stage ? stg(c.next.stage) + ' 진출' : '진행 중') + '</span>';
  }
  function grp(s) { return /조별|group|리그 페이즈|league phase/i.test(String(s || '')); }
  function stg(s) { return String(s || '').split(' · ')[0]; }
  function zoneName(z) { return { champion: '우승권', europe: '유럽 대항전', europe2: '유럽 대항전', europe3: '유럽 대항전', up: '승격권', playoff: '플레이오프권', down: '강등권' }[z] || ''; }
  function sub(c, sh) {
    if (c.lg && sh && c.me) return '승점 ' + (c.me.points != null ? c.me.points : '–') + ' · ' + c.me.won + '승 ' + c.me.drawn + '무 ' + c.me.lost + '패';
    if (c.lg) { var r = c.rec, m = c.me; if (!m) return '첫 경기 전'; return m.played + '경기 ' + m.won + '승 ' + m.drawn + '무 ' + m.lost + '패 · 승점 ' + (m.points != null ? m.points : '–') + ' · ' + m.gf + '득 ' + m.ga + '실'; }
    var r2 = c.run || {}, g = r2.games || [];
    if (c.st === 'pending') return md(r2.next.date) + ' · ' + esc(r2.next.opp || '상대 미정') + ' · 결과를 아직 받지 못했어요';
    if (c.st === 'out') return (r2.outBy ? esc(r2.outBy) + '에 ' : '') + esc(r2.outScore || '') + (/승부차기/.test(r2.outScore || '') ? '' : ' 패배');
    if (c.st === 'pre') return c.next ? '첫 경기 ' + md(c.next.date) + (c.next.opp ? ' · ' + esc(c.next.opp) : '') : '대진이 나오면 여기 채워져요';
    if (c.st === 'old') return '이번 시즌 기록만 있어요';
    var w = g.filter(function (x) { return x.res === 'W' || x.penWin; }).length;
    var lst = g[g.length - 1];
    return g.length + '경기 ' + w + '승' + (c.st === 'wait' ? (lst && grp(lst.stage) ? ' · 다음 조별 경기 날짜 전' : ' · 다음 대진 기다리는 중') : '');
  }
  function waitTxt(c) { var g = ((c.run || {}).games || []).slice(-1)[0]; return g && grp(g.stage) ? '일정 나오기 전' : '대진 발표 전'; }
  function scoreText(g) { return /^\d+$/.test(g.gf) && /^\d+$/.test(g.ga) && Number.isSafeInteger(+g.gf) && Number.isSafeInteger(+g.ga) ? g.gf + '-' + g.ga : '–'; }
  function venue(g) { return g.home===true?'홈':g.home===false?'원정':'장소 미정'; }
  function nextTxt(g) { if (!g) return ''; return md(g.date) + ' ' + venue(g) + (g.opp ? ' · ' + esc(g.opp) : ''); }
  function kv(c) {
    var it = [];
    it.push(['이사회 목표', c.obj ? esc(c.obj) + (c.lg ? '' : objDone(c) ? ' <em class="ch-ok">✓ 달성</em>' : '') : '없음']);
    if (c.lg && c.me) { it.push(['득실', goalDiff(c.me)]); }
    it.push(['다음', c.next ? (c.lg ? '' : esc(stg(c.next.stage) || '') + ' · ') + nextTxt(c.next) : c.st === 'wait' ? waitTxt(c) : c.st === 'pre' ? '아직 없음' : '–']);
    return '<div class="ch-kv">' + it.map(function (x) { return '<div><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div>';
  }
  function objDone(c) { var o = String(c.obj || ''), g = (c.run && c.run.games) || [], r = o.match(/(\d+)\s*라운드/); if (c.st === 'win') return true; if (!r || !g.length) return false;
    var need = +r[1], reach = 0; g.concat(c.next ? [c.next] : []).forEach(function (x) { var m = String(x.stage || '').match(/(\d+)\s*라운드/); if (m) reach = Math.max(reach, +m[1]); else if (/16강|8강|4강|준결승|결승|quarter|semi|final/i.test(x.stage || '')) reach = 99; }); return reach >= need; }
  function plHtml(c, d) {
    if (!c.pl || !c.pl.length) return '<div class="ch-pls"><h4>이 대회에서 잘한 우리 선수</h4><p class="ch-empty">' + (c.st === 'pre' ? '경기를 치르면 나와요' : '이 대회의 선수별 기록은 아직 없어요') + '</p></div>';
    return '<div class="ch-pls"><h4>이 대회에서 잘한 우리 선수</h4><div class="ch-plg">' + c.pl.map(function (p) {
      var sq = (d.squad || []).filter(function (x) { return x && cn(x.name) === p.n; })[0], face = '';
      try { face = Y.faceHtml ? Y.faceHtml(sq && sq.id != null ? sq.id : p.id, p.n, 'ch-face') : ''; } catch (e) { face = ''; }   // ch-face-v1 (PC 207: a 'c' instead of the photo): faceHtml(id, name, cls)
      if (!face) face = '<span class="ch-face ch-ini">' + esc(p.n.split(' ').map(function (w) { return w[0] || ''; }).join('').slice(0, 2)) + '</span>';
      return '<button type="button" class="ch-pc" data-chpl="' + esc(p.n) + '"' + (p.tip ? ' title="' + esc(p.tip) + '"' : '') + '>' + face + '<span><small>' + p.t + '</small><b>' + esc(p.n) + '</b></span><em>' + p.v + '</em></button>';
    }).join('') + '</div></div>';
  }
  function fm(s) { return '<span class="ch-fm">' + String(s || '').slice(-5).split('').map(function (x) { return '<i class="' + x + '">' + (x === 'W' ? '승' : x === 'D' ? '무' : x === 'L' ? '패' : '') + '</i>'; }).join('') + '</span>'; }
  function zc(z) { return z === 'champion' || z === 'up' ? 'chz-up' : /^europe/.test(z) ? 'chz-eu' : z === 'playoff' ? 'chz-po' : z === 'down' ? 'chz-dn' : ''; }
  function rowsOf(c, full) {
    var T = c.table, i = c.me ? T.indexOf(c.me) : 0, n = T.length;
    if (full || n <= 10) return { rows: T, gap: [] };
    var keep = {}; [0, 1].forEach(function (k) { keep[k] = 1; });
    for (var k = Math.max(0, i - 3); k <= Math.min(n - 1, i + 3); k++) keep[k] = 1;
    var idx = Object.keys(keep).map(Number).sort(function (a, b) { return a - b; });
    while (idx.length < 8) { var lo = idx[idx.length - 1] + 1; if (lo < n) idx.push(lo); else break; }
    return { rows: idx.map(function (k) { return T[k]; }), idx: idx };
  }
  function goalDiff(t) {
    var known = [t.gf,t.ga].every(function (x) { return Number.isInteger(x) && x >= 0; });
    var gd = Number.isInteger(t.gd) ? t.gd : known ? t.gf-t.ga : null;
    return gd == null ? '–' : (gd>0?'+':'') + gd + (known && gd!==t.gf-t.ga ? ' (확인)' : '');
  }
  function table(c, full) {
    if (!c.table.length) return '<p class="ch-empty">순위표는 리그 첫 경기 뒤에 나와요</p>';
    var R = rowsOf(c, full), last = -1, h = '<table class="ch-tb"><thead><tr><th>#</th><th>팀</th><th>경기</th><th>승</th><th>무</th><th>패</th><th>득실</th><th>승점</th><th class="ch-fmh">최근</th></tr></thead><tbody>';
    R.rows.forEach(function (t, j) {
      var at = R.idx ? R.idx[j] : j; if (R.idx && last >= 0 && at > last + 1) h += '<tr class="ch-gap"><td colspan="9">· · · ' + (last + 2) + '–' + at + '위 · · ·</td></tr>'; last = at;
      var gd = goalDiff(t);
      h += '<tr class="' + zc(t.zone) + (t.mine ? ' me' : '') + '"><td class="ps">' + (t.pos || at + 1) + '</td><td class="tm">' + logo(t.logo, t.team) + '<span>' + esc(t.team) + '</span></td><td>' + (t.played | 0) + '</td><td>' + (t.won | 0) + '</td><td>' + (t.drawn | 0) + '</td><td>' + (t.lost | 0) + '</td><td>' + gd + '</td><td class="pt">' + (t.points != null ? t.points : '') + '</td><td class="ch-fmh">' + fm(t.form) + '</td></tr>';
    });
    if (R.idx && last < c.table.length - 1) h += '<tr class="ch-gap"><td colspan="9">· · · ' + (last + 2) + '–' + c.table.length + '위 · · ·</td></tr>';
    h += '</tbody></table>';
    var zs = {}; c.table.forEach(function (t, k) { var z = zc(t.zone); if (z) (zs[z] = zs[z] || []).push(k + 1); });
    var zn = { 'chz-up': c.table[0] && c.table[0].zone === 'champion' ? '우승 · 승격' : '승격', 'chz-eu': '유럽 대항전', 'chz-po': '플레이오프', 'chz-dn': '강등' };
    var leg = Object.keys(zs).map(function (z) { var l = zs[z]; return '<span class="' + z + '"><i></i>' + zn[z] + ' ' + l[0] + (l.length > 1 ? '–' + l[l.length - 1] : '') + '</span>'; }).join('');
    var more = c.table.length > 10 ? '<button type="button" class="ch-lnk" data-chfull="' + esc(c.name) + '">' + (full ? '접기' : '전체 ' + c.table.length + '팀 펼치기') + '</button>' : '';
    return h + '<div class="ch-zl">' + leg + more + '</div>';
  }
  function path(c, d) {
    var r = c.run || {}, g = r.games || [], h = '';
    g.forEach(function (x) {
      var res = x.penWin ? 'W' : x.penLoss ? 'L' : x.res;
      h += '<button type="button" class="ch-rd" data-chresult ' + resultAttrs(c,x) + '><span class="r">' + (x.stage ? esc(x.stage) : '<i class="dt">' + md(x.date) + '</i>') + '</span><span class="o"><span class="ch-ha' + (x.home ? ' h' : '') + '">' + venue(x) + '</span>' + logo(x.logo, x.opp) + '<span class="on">' + esc(x.opp || '') + '</span></span><span class="sc ' + esc(res || '') + '">' + scoreText(x) + (x.penWin ? ' PK승' : x.penLoss ? ' PK패' : '') + '</span></button>';
    });
    if (c.next) h += '<div class="ch-rd nx"><span class="r">' + esc(stg(c.next.stage) || '다음') + '</span><span class="o">' + (c.next.opp ? '<span class="ch-ha' + (c.next.home ? ' h' : '') + '">' + venue(c.next) + '</span>' + logo(c.next.logo, c.next.opp) + '<span class="on">' + esc(c.next.opp) + '</span>' : '대진 기다리는 중') + '</span><span class="sc nx">' + md(c.next.date) + '</span></div>';
    else if (c.st === 'wait') { var lw = g[g.length - 1], gp = lw && grp(lw.stage); h += '<div class="ch-rd nx"><span class="r">' + (gp ? '다음 조별 경기' : '다음 라운드') + '</span><span class="o">' + (gp ? 'FM에 일정이 나오면 채워져요' : '대진 발표 기다리는 중') + '</span><span></span></div>'; }
    if (c.st === 'out' && r.outBy) h += '<div class="ch-rd out"><span class="r">탈락</span><span class="o">' + esc(r.outBy) + '에 ' + esc(r.outStage || '') + ' ' + esc(r.outScore || '') + '</span><span></span></div>';
    return '<div class="ch-path">' + (h || '<p class="ch-empty">아직 치른 경기가 없어요</p>') + '</div>';
  }
  function head(c) {
    return '<div class="ch-ph" style="--chk:' + KC[c.kc] + '">' + badge(c) + '<div class="ch-nm"><b>' + esc(c.name) + '</b><small>' + sub(c) + '</small></div><div class="ch-st">' + pill(c) + '</div></div>';
  }
  function resultAttrs(c,g) {
    return 'data-chcomp="' + esc(c.name) + '" data-chopp="' + esc(g.opp || '') + '" data-chday="' + esc(g.date || '') + '" data-chhome="' + (g.home == null ? '' : g.home ? '1' : '0') + '"';
  }
  function goBtn(c) {
    var rows = Y.mods.matchlinks && Y.mods.matchlinks.select(S0.games, {comp:c.name});
    if (rows && !rows.length) return '<span class="ch-guide">받은 경기가 없어요</span>';
    var label = !rows ? '일정 · 결과' : rows.some(function(g){ return g.id; }) ? '경기 리포트' : rows.some(function(g){ return !g.fixture; }) ? '경기 결과' : '일정 보기';
    return '<button type="button" class="ch-btn" data-chgo="matches" data-chcomp="' + esc(c.name) + '">' + label + '</button>';
  }
  function btns(c) {
    var b = c.lg ? '<button type="button" class="ch-btn" data-chgo="predict">전체 순위 · 시즌 전망</button>' : '';
    return '<div class="ch-btns">' + b + goBtn(c) + '</div>';
  }
  function panel(c, d) {
    return '<div class="ch-pan' + (c.lg ? ' lg' : '') + '" data-chc="' + esc(c.name) + '">' + head(c) + kv(c) + (c.lg ? table(c, UI.full[c.name]) : path(c, d)) + plHtml(c, d) + btns(c) + '</div>';
  }
  function slim(c) {
    return '<div class="ch-slim" style="--chk:' + KC[c.kc] + '">' + badge(c, 1) + '<div class="ch-nm"><b>' + esc(c.name) + '</b><small>' + sub(c) + '</small></div>' + pill(c) + goBtn(c) + '</div>';
  }
  function sumRow(d, L) {
    var rc = (d.records && d.records.comps || []).filter(function (x) { return x && !(Y.isFriendlyComp && Y.isFriendlyComp(x.name)); }), P = 0, W = 0, D = 0, Lo = 0;
    // ch-sum-v1 (PC 207 Venezia: header 38 · 7승 vs cards 36 + 1): the total is the sum of the panels shown (league row + cup results), records only as a fallback
    var T = { P: 0, W: 0, D: 0, L: 0 }; L.forEach(function (c) { if (c.lg) { var m = c.me; if (m) { T.P += m.played | 0; T.W += m.won | 0; T.D += m.drawn | 0; T.L += m.lost | 0; } return; }
      ((c.run && c.run.games) || []).forEach(function (x) { if (!x || scoreText(x)==='–') return; T.P++; if (+x.gf > +x.ga) T.W++; else if (+x.gf < +x.ga) T.L++; else T.D++; }); });
    if (T.P) { P = T.P; W = T.W; D = T.D; Lo = T.L; } else rc.forEach(function (x) { P += x.played | 0; W += x.won | 0; D += x.drawn | 0; Lo += x.lost | 0; });
    var on = L.filter(function (c) { return c.st === 'alive' || c.st === 'wait'; }).length, pending = L.filter(c=>c.st==='pending').length, pre = L.filter(function (c) { return c.st === 'pre'; }).length,
      out = L.filter(function (c) { return c.st === 'out'; }).length, win = L.filter(function (c) { return c.st === 'win'; }).length;
    var nx = (d.next || []).find(function (g) { return upcoming(d,g) && !(Y.isFriendlyComp && Y.isFriendlyComp(g.comp)); });
    var h = '<div class="ch-sum"><span class="ch-chip">참가 대회 <b>' + L.length + '</b></span><span class="ch-chip">' + (on ? '<span class="ch-pl al">진행 중 ' + on + '</span>' : '') + (pending ? '<span class="ch-pl wait">결과 대기 ' + pending + '</span>' : '') + (pre ? '<span class="ch-pl pre">시작 전 ' + pre + '</span>' : '') + (win ? '<span class="ch-pl win">우승 ' + win + '</span>' : '') + (out ? '<span class="ch-pl out">탈락 ' + out + '</span>' : '') + '</span>';
    if (P) h += '<span class="ch-chip">이번 시즌 공식 경기 <b>' + P + '</b> · ' + W + '승 ' + D + '무 ' + Lo + '패</span>';
    if (nx) h += '<span class="ch-chip">다음 <b>' + md(nx.date) + ' ' + esc(nx.comp || '') + ' · ' + venue(nx) + ' ' + esc(nx.opp || '') + '</b></span>';
    return h + '</div>';
  }
  function picker() { var l = lay(); return '<div class="ch-lay" role="group" aria-label="보기 모양">' + LAYS.map(function (x) { return '<button type="button" data-chlay="' + x[0] + '" class="' + (x[0] === l ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>'; }

  // ── the three layouts ───────────────────────────────────
  function layA(d, L) {
    var lg = L.filter(function (c) { return c.lg; }), big = L.filter(function (c) { return !c.lg && !slimOf(c); }), sl = L.filter(slimOf);
    var right = big.map(function (c) { return panel(c, d); }).join('') + sl.map(slim).join('');
    if (!lg.length) return '<div class="ch-a one">' + right + '</div>';
    if (!right) return '<div class="ch-a one">' + panel(lg[0], d) + '</div>';
    return '<div class="ch-a"><div class="ch-col">' + panel(lg[0], d) + '</div><div class="ch-col">' + right + '</div></div>';
  }
  function layB(d, L) {
    var sel = L.filter(function (c) { return c.name === UI.sel; })[0] || L[0];
    var li = L.map(function (c) {
      var ln2 = c.lg ? (c.next ? '다음 <b>' + nextTxt(c.next) + '</b>' : '') : (c.run && c.run.games && c.run.games.length ? (function (g) { return '지난 <b>' + esc(g.opp || '') + ' ' + scoreText(g) + '</b>'; })(c.run.games[c.run.games.length - 1]) : c.next ? '다음 <b>' + nextTxt(c.next) + '</b>' : '');
      return '<button type="button" class="ch-li' + (c === sel ? ' on' : '') + (slimOf(c) ? ' dim' : '') + '" data-chsel="' + esc(c.name) + '" style="--chk:' + KC[c.kc] + '">' + badge(c) + '<span class="t"><b>' + esc(c.name) + '</b>' + pill(c) + '</span>' + (ln2 ? '<span class="s2">' + ln2 + '</span>' : '') + '</button>';
    }).join('');
    var det;
    if (sel.lg) {
      var ms = sel.played.slice(0, 8).map(function (g) { return '<button type="button" class="ch-rd" data-chresult ' + resultAttrs(sel,g) + '><span class="r">' + md(g.date) + '</span><span class="o"><span class="ch-ha' + (g.home ? ' h' : '') + '">' + venue(g) + '</span>' + logo(g.logo, g.opp) + '<span class="on">' + esc(g.opp || '') + '</span></span><span class="sc ' + esc(g.res || '') + '">' + scoreText(g) + '</span></button>'; }).join('');
      det = '<div class="ch-pan lg">' + head(sel) + kv(sel) + '</div><div class="ch-bdet"><div class="ch-box">' + table(sel, UI.full[sel.name] !== false) + '</div><div class="ch-bside"><div class="ch-box"><h3>최근 리그 경기</h3><div class="ch-path">' + (ms || '<p class="ch-empty">아직 치른 경기가 없어요</p>') + '</div></div><div class="ch-box">' + plHtml(sel, d) + '</div>' + btns(sel) + '</div></div>';
    } else det = panel(sel, d);
    return '<div class="ch-b"><div class="ch-list">' + li + '</div><div class="ch-det">' + det + '</div></div>';
  }
  function track(c) {
    if (c.lg) {
      var n = c.table.length || 1, p = c.me ? c.me.pos : 0, cuts = {};
      c.table.forEach(function (t, k) { var z = zc(t.zone); if (z) { cuts[z] = cuts[z] || [k, k]; cuts[z][1] = k; } });
      var bands = Object.keys(cuts).map(function (z) { var a = cuts[z]; return '<i class="' + z + '" style="left:' + (a[0] / n * 100) + '%;width:' + ((a[1] - a[0] + 1) / n * 100) + '%"></i>'; }).join('');
      return '<div class="ch-lad"><div class="bar">' + bands + '</div>' + (p ? '<span class="me" style="left:' + ((p - 0.5) / n * 100) + '%"><b>' + p + '위</b></span>' : '') + '<span class="tk" style="left:0">1</span><span class="tk" style="left:100%">' + n + '</span></div>';
    }
    var g = (c.run && c.run.games) || [], st = [];
    g.forEach(function (x) { var w = x.res === 'W' || x.penWin; st.push({ c: w ? 'ok' : x.res === 'D' ? 'dr' : 'ko', t: stg(x.stage) || md(x.date), e: esc(x.opp || '') + ' ' + scoreText(x) }); });
    if (c.st === 'alive' || c.st === 'wait' || c.st === 'pre') st.push({ c: 'now', t: c.next ? stg(c.next.stage) || '다음' : '다음', e: c.next ? md(c.next.date) : '대진 전' });
    if (c.st !== 'out' && c.st !== 'win') st.push({ c: '', t: '…', e: '' }, { c: '', t: '결승', e: '' });
    if (c.st === 'win') st.push({ c: 'ok', t: '🏆', e: '우승' });
    return '<div class="ch-trk">' + st.slice(-7).map(function (s) { return '<div class="stp ' + s.c + '"><span class="dot"></span><small>' + esc(s.t) + '</small><em>' + (s.e || '&nbsp;') + '</em></div>'; }).join('') + '</div>';
  }
  function layC(d, L) {
    var op = UI.open === undefined ? null : UI.open; if (op === null && L[0] && UI.open !== '') op = L[0].name;
    return '<div class="ch-c">' + L.map(function (c) {
      var p = c.pl[0], on = c.name === op;
      var row = '<button type="button" class="ch-row' + (on ? ' on' : '') + (slimOf(c) ? ' dim' : '') + '" data-chopen="' + esc(c.name) + '" style="--chk:' + KC[c.kc] + '"><span class="hd">' + badge(c) + '<span><b>' + esc(c.name) + '</b><small>' + sub(c, 1) + '</small></span></span>' + track(c)
        + '<span class="kp">' + (p ? '<small>' + p.t + '</small><b>' + esc(p.n) + ' · ' + p.v + '</b>' : '') + '</span><span class="nx"><small>다음</small><b>' + (c.next ? (c.lg ? '' : esc(stg(c.next.stage)) + ' · ') + nextTxt(c.next) : c.st === 'wait' ? waitTxt(c) : '–') + '</b></span><span class="ch-cv">' + (on ? '▴' : '▾') + '</span></button>';
      if (!on) return row;
      return row + '<div class="ch-exp">' + (c.lg ? '<div class="ch-box">' + table(c, UI.full[c.name]) + '</div>' : '<div class="ch-box">' + kv(c) + path(c, d) + '</div>') + '<div class="ch-bside">' + (c.lg ? '<div class="ch-box">' + kv(c) + '</div>' : '') + '<div class="ch-box">' + plHtml(c, d) + '</div>' + btns(c) + '</div></div>';
    }).join('') + '</div>';
  }

  function html(d) {
    S0.games = Y.mods.matchlinks ? Y.mods.matchlinks.rows(d) : [];
    var L = list(d), l = lay();
    if (!L.length) return '<div class="ch-wrap"><div class="ch-top"><span></span>' + picker() + '</div><div class="card"><p class="empty">이번 시즌 대회 정보를 아직 읽지 못했어요. FM에서 시즌이 시작된 뒤 다시 확인하세요.</p></div></div>';
    return '<div class="ch-wrap ch-l' + l + '"><div class="ch-top">' + sumRow(d, L) + picker() + '</div>' + (l === 'b' ? layB(d, L) : l === 'c' ? layC(d, L) : layA(d, L)) + '</div>';
  }
  function paint(d) {
    d = d || S0.d || (Y.state && Y.state.data); if (!d) return; S0.d = d; css();
    if (!Y.mods.matchlinks && !S0.pending) {
      S0.pending = true;
      Y.loadMod('matchlinks', function () {
        S0.pending = false;
        if (Y.mods.matchlinks && Y.state.view === 'comps') paint(Y.state.data);
      }, function () { S0.pending = false; });
    }
    var v = document.getElementById('view-comps'); if (!v) return;
    var h = ''; try { h = html(d); } catch (e) { if (Y.diag) Y.diag('comphub', e); h = '<div class="card"><p>참가 대회 화면을 그리지 못했어요. 🐞 오류 신고로 알려 주세요.</p></div>'; }
    if (v._chh !== h) { v.innerHTML = h; v._chh = h; v._yagobiHtml = null; }
  }
  // 홈 keeps one short line that leads here (the old cup cards moved into this screen)
  function homeLine(d) {
    var L = list(d); if (!L.length) return '';
    var bits = L.slice(0, 5).map(function (c) { return '<span class="ch-hl" style="--chk:' + KC[c.kc] + '">' + badge(c, 1) + '<b>' + esc(c.name) + '</b>' + pill(c) + '</span>'; }).join('');
    return '<button type="button" class="card ch-home" data-chgo="comps"><span class="ch-ht">참가 대회 ' + L.length + '</span>' + bits + '<span class="ch-hgo">한눈에 보기 ›</span></button>';
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return; var b;
    if ((b = t.closest('[data-chcomp]'))) {
      var z = b.dataset, query = {comp:z.chcomp, opp:z.chopp, date:z.chday, home:z.chhome ? z.chhome === '1' : null};
      var from=Y.state.data;
      Y.loadMod('matchlinks', function () {
        var cur=Y.state.data;
        if(Y.state.view!=='comps' || !cur || !from || cur.club!==from.club || cur.career!==from.career || cur.season!==from.season || !!cur.archive!==!!from.archive)return;
        if(Y.mods.matchlinks?.open)Y.mods.matchlinks.open(query);
        else Y.toast?.('⚠','경기 기록을 불러오지 못했어요');
      }, function () { Y.toast?.('⚠','경기 기록을 불러오지 못했어요','잠시 뒤 다시 열어 주세요.'); });
      return;
    }
    if ((b = t.closest('[data-chgo]'))) { try { Y.navGo(b.getAttribute('data-chgo')); } catch (er) { } return; }
    if (!t.closest('#view-comps')) return; var d = S0.d; if (!d) return;
    if ((b = t.closest('[data-chlay]'))) { setLay(b.getAttribute('data-chlay')); paint(d); return; }
    if ((b = t.closest('[data-chsel]'))) { UI.sel = b.getAttribute('data-chsel'); paint(d); return; }
    if ((b = t.closest('[data-chopen]'))) { var o = b.getAttribute('data-chopen'), cur = UI.open === null ? (list(d)[0] || {}).name : UI.open; UI.open = cur === o ? '' : o; paint(d); return; }
    if ((b = t.closest('[data-chfull]'))) { var n = b.getAttribute('data-chfull'), l = lay(); UI.full[n] = l === 'b' ? UI.full[n] === false : !UI.full[n]; paint(d); return; }
    if ((b = t.closest('[data-chpl]'))) { try { Y.openPlayer(b.getAttribute('data-chpl')); } catch (er) { } return; }
  });

  function css() {
    if (document.getElementById('ch-css')) return;
    var c = document.createElement('style'); c.id = 'ch-css';
    c.textContent = '#view-comps{container-type:inline-size;container-name:comps}'
      + '.ch-wrap{display:flex;flex-direction:column;gap:12px}'
      + '.ch-top{display:flex;align-items:center;gap:12px;justify-content:space-between}.ch-top .ch-sum{flex:1 1 auto;min-width:0}.ch-guide{margin:0;color:var(--muted);font-size:12.5px}.ch-guide b{color:var(--ink);margin-right:6px}'
      + '.ch-lay{display:flex;width:auto;margin-left:auto;gap:2px;padding:2px;border:1px solid var(--line);border-radius:8px;flex:none}.ch-lay button{border:0;background:transparent;color:var(--muted);font-size:12px;font-weight:700;padding:5px 11px;border-radius:6px}.ch-lay button.on{background:var(--soft);color:var(--ink);box-shadow:inset 0 -2px var(--acc)}'
      + '.ch-sum{display:flex;gap:8px;flex-wrap:wrap}.ch-chip{display:flex;gap:6px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:6px 11px;font-size:12.5px;color:var(--muted)}.ch-chip b{color:var(--ink);font-size:13.5px}'
      + '.ch-pl{display:inline-block;border-radius:20px;padding:2px 9px;font-size:12px;font-weight:750;white-space:nowrap}.ch-pl.al{background:rgba(var(--uic5_14_1r,63,191,127),.16);color:var(--ok)}.ch-pl.wait{background:rgba(var(--acc-rgb),.16);color:var(--acc)}.ch-pl.pre{background:var(--hair);color:var(--muted)}.ch-pl.out{background:rgba(var(--uic1_13_2r,229,96,79),.15);color:var(--bad)}.ch-pl.win{background:rgba(var(--acc-rgb),.22);color:var(--acc)}'
      + '.ch-bd{--s:36px;position:relative;width:var(--s);height:var(--s);border-radius:50%;flex:none;display:grid;place-items:center;background:linear-gradient(135deg,var(--chk),color-mix(in srgb,var(--chk) 55%,#000));border:2px solid rgba(255,255,255,.18);box-shadow:0 1px 3px rgba(0,0,0,.4);overflow:hidden}'
      + '.ch-bd u{text-decoration:none;color:#fff;font-weight:800;font-size:10.5px;line-height:1.05;text-align:center;letter-spacing:-.3px}.ch-bd img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:var(--panel)}.ch-bd.s{--s:26px}.ch-bd.s u{font-size:8px}'
      + '.ch-pan{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);overflow:hidden;display:flex;flex-direction:column}'
      + '.ch-ph{display:flex;gap:10px;align-items:center;padding:10px 12px;background:linear-gradient(90deg,color-mix(in srgb,var(--chk) 32%,transparent),transparent 80%)}.ch-nm{min-width:0}.ch-nm b{display:block;font-size:15px}.ch-nm small{display:block;color:var(--muted);font-size:12px}.ch-st{margin-left:auto}'
      + '.ch-kv{display:flex;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}.ch-kv div{flex:1;padding:6px 12px;border-right:1px solid var(--line);min-width:0}.ch-kv div:last-child{border:0}.ch-kv span{display:block;color:var(--faint);font-size:11px}.ch-kv b{font-size:13px}.ch-ok{font-style:normal;color:var(--ok);font-size:11.5px}'
      + '.ch-tb{width:100%;border-collapse:collapse;font-size:12.5px}#view-comps .ch-tb th{font-size:11px!important}.ch-tb th{color:var(--faint);font-weight:600;font-size:11px;text-align:right;padding:5px 6px}.ch-tb th:nth-child(-n+2){text-align:left}'
      + '.ch-tb td{padding:4px 6px;text-align:right;border-top:1px solid var(--hair);font-variant-numeric:tabular-nums}.ch-tb td.ps{text-align:left;width:30px;color:var(--muted);font-weight:700;box-shadow:inset 3px 0 transparent;padding-left:9px}.ch-tb td.tm{text-align:left;max-width:0;width:40%}.ch-tb td.tm span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:inline-block;max-width:calc(100% - 24px);vertical-align:middle}'
      + '.ch-tb tr.chz-up td.ps{box-shadow:inset 3px 0 var(--ok)}.ch-tb tr.chz-eu td.ps{box-shadow:inset 3px 0 var(--uic7_14_1,#4f8fd8)}.ch-tb tr.chz-po td.ps{box-shadow:inset 3px 0 var(--uic7_14_1,#4f8fd8)}.ch-tb tr.chz-dn td.ps{box-shadow:inset 3px 0 var(--bad)}'
      + '.ch-tb tr.me td{background:rgba(var(--acc-rgb),.12);font-weight:750}.ch-tb tr.me td.tm{color:var(--acc)}.ch-tb td.pt{font-weight:800}.ch-gap td{text-align:center!important;color:var(--faint);font-size:11px;padding:1px}'
      + '.ch-cr{width:16px;height:16px;object-fit:contain;display:inline-block;vertical-align:middle;margin-right:6px}.ch-cr0{border-radius:50%;background:var(--soft)}'
      + '.ch-fm{display:inline-flex;gap:2px}.ch-fm i{width:18px;height:18px;border-radius:4px;font-style:normal;font-size:11px;line-height:18px;text-align:center;color:#fff;font-weight:800}.ch-fm .W{background:var(--win)}.ch-fm .D{background:var(--draw)}.ch-fm .L{background:var(--loss)}'
      + '.ch-zl{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:6px 12px;color:var(--muted);font-size:11.5px;border-top:1px solid var(--line)}.ch-zl i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px}.ch-zl .chz-up i{background:var(--ok)}.ch-zl .chz-eu i,.ch-zl .chz-po i{background:var(--uic7_14_1,#4f8fd8)}.ch-zl .chz-dn i{background:var(--bad)}'
      + '.ch-lnk{margin-left:auto;border:0;background:none;color:var(--acc);font-size:12px;font-weight:700;padding:0}'
      + '.ch-slim .ch-btn{flex:none}.ch-slim .ch-nm{min-width:0;overflow-wrap:anywhere}.ch-guide{color:var(--muted);font-size:12px}#view-comps button.ch-rd{border:0;color:var(--ink);width:100%;text-align:left;cursor:pointer}#view-comps button.ch-rd:hover,#view-comps button.ch-rd:focus-visible{outline:2px solid var(--acc)}'
      + '.ch-path{padding:8px 12px;display:flex;flex-direction:column;gap:5px}.ch-rd{display:grid;grid-template-columns:minmax(64px,auto) 1fr auto;gap:8px;align-items:center;background:var(--soft);border-radius:7px;padding:6px 9px;font-size:13px}.ch-rd .r{color:var(--muted);font-size:12px;font-weight:600}.ch-rd .r .dt{font-style:normal;font-weight:500;color:var(--faint)}.ch-rd .o{display:flex;align-items:center;gap:6px;min-width:0}.ch-rd .on{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ch-ha{font-size:11px;border-radius:3px;padding:0 4px;background:var(--hair);color:var(--muted);flex:none;display:inline-block;min-width:32px;box-sizing:border-box;text-align:center}.ch-ha.h{background:rgba(var(--acc-rgb),.18);color:var(--acc)}'
      + '.ch-rd .sc{font-weight:800;border-radius:5px;padding:1px 7px;font-variant-numeric:tabular-nums;white-space:nowrap}.ch-rd .sc.W{background:rgba(var(--uic5_14_1r,63,191,127),.2);color:var(--ok)}.ch-rd .sc.L{background:rgba(var(--uic1_13_2r,229,96,79),.2);color:var(--bad)}.ch-rd .sc.D{background:var(--hair)}.ch-rd .sc.nx{color:var(--acc);font-weight:700}'
      + '.ch-rd.nx{background:transparent;border:1px dashed rgba(var(--acc-rgb),.5)}.ch-rd.nx .o{color:var(--acc);font-weight:650}.ch-rd.out{background:transparent;border:1px dashed var(--line);color:var(--muted)}'
      + '.ch-pls{border-top:1px solid var(--line);padding:8px 12px 10px;margin-top:auto}.ch-pls h4{margin:0 0 6px;font-size:12px;color:var(--muted);font-weight:600}.ch-plg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px}'
      + '.ch-pc{display:flex;gap:8px;align-items:center;min-width:0;background:var(--soft);border:0;border-radius:7px;padding:6px 8px;text-align:left}.ch-pc:hover{box-shadow:inset 0 0 0 1px var(--line)}.ch-pc span{min-width:0}.ch-pc small{display:block;color:var(--faint);font-size:11px}.ch-pc b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ch-pc em{margin-left:auto;font-style:normal;font-weight:800;font-size:15px;color:var(--acc)}'
      + '.ch-face{width:28px;height:28px;border-radius:50%;flex:none;object-fit:cover}.ch-ini{display:grid;place-items:center;background:var(--hair);color:var(--muted);font-size:10px;font-weight:700}'
      + '.ch-empty{margin:0;color:var(--muted);font-size:12.5px;padding:4px 0}'
      + '.ch-btns{display:flex;gap:6px;padding:0 12px 10px;justify-content:flex-end;flex-wrap:wrap}.ch-btn{border:1px solid var(--line);background:var(--soft);border-radius:7px;padding:5px 10px;font-size:12px;font-weight:650}.ch-btn:after{content:" ›";color:var(--muted)}'
      + '.ch-slim{display:flex;align-items:center;gap:10px;background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:8px 12px}.ch-slim .ch-nm b{font-size:13.5px;display:inline}.ch-slim .ch-nm small{display:inline;margin-left:8px}.ch-slim .ch-pl{margin-left:auto}'
      + '.ch-a{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:12px;align-items:start}.ch-a.one{grid-template-columns:repeat(auto-fit,minmax(420px,1fr))}.ch-col{display:flex;flex-direction:column;gap:12px;min-width:0}'
      + '.ch-b{display:grid;grid-template-columns:minmax(250px,320px) minmax(0,1fr);gap:12px;align-items:start}.ch-list{display:flex;flex-direction:column;gap:6px}'
      + '.ch-li{display:grid;grid-template-columns:36px 1fr;gap:4px 10px;align-items:center;text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:9px 11px}.ch-li .t{display:flex;flex-direction:column;gap:3px;align-items:flex-start;min-width:0}.ch-li .t b{font-size:14px}'
      + '.ch-li .s2{grid-column:1/-1;font-size:12px;color:var(--muted);border-top:1px solid var(--line);padding-top:5px;margin-top:3px}.ch-li .s2 b{color:var(--ink)}.ch-li.on{border-color:rgba(var(--acc-rgb),.6);box-shadow:inset 3px 0 var(--acc)}.ch-li.dim{opacity:.72}'
      + '.ch-det{display:flex;flex-direction:column;gap:12px;min-width:0}.ch-bdet{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:12px;align-items:start}.ch-bside{display:flex;flex-direction:column;gap:12px;min-width:0}.ch-bside .ch-btns{padding:0}.ch-bside .ch-plg{grid-template-columns:1fr}.ch-b .ch-bside .ch-plg{grid-template-columns:1fr}.ch-c .ch-bside .ch-plg{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}'
      + '.ch-box{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);overflow:hidden}.ch-box h3{margin:0;padding:8px 12px;font-size:13px;border-bottom:1px solid var(--line)}.ch-box .ch-pls{border:0;margin:0}'
      + '.ch-row{display:grid;grid-template-columns:minmax(200px,240px) minmax(0,1fr) minmax(150px,200px) minmax(130px,170px) 16px;gap:14px;align-items:center;width:100%;text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:10px 14px}'
      + '.ch-row.on{border-color:rgba(var(--acc-rgb),.6)}.ch-row.dim{opacity:.75}.ch-row .hd{display:flex;gap:10px;align-items:center;min-width:0}.ch-row .hd b{display:block;font-size:14px}.ch-row .hd small{display:block;color:var(--muted);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ch-row .hd>span:last-child{min-width:0}'
      + '.ch-row .kp small,.ch-row .nx small{display:block;color:var(--faint);font-size:11px}.ch-row .kp b,.ch-row .nx b{font-size:12.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ch-cv{color:var(--muted)}'
      + '.ch-exp{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:12px;margin:-4px 0 2px;align-items:start}.ch-c{display:flex;flex-direction:column;gap:8px}'
      + '.ch-trk{display:flex;align-items:flex-start;min-width:0;overflow:hidden;max-width:720px}.ch-lad{max-width:720px}.ch-trk .stp{flex:1;min-width:60px;max-width:100px;display:flex;flex-direction:column;align-items:center;gap:2px;position:relative}'
      + '.ch-trk .dot{width:15px;height:15px;border-radius:50%;border:2px solid var(--line);background:var(--bg);z-index:1}.ch-trk .ok .dot{background:var(--ok);border-color:var(--ok)}.ch-trk .ko .dot{background:var(--bad);border-color:var(--bad)}.ch-trk .dr .dot{background:var(--draw);border-color:var(--draw)}.ch-trk .now .dot{border-color:var(--acc);box-shadow:0 0 0 3px rgba(var(--acc-rgb),.25)}'
      + '.ch-trk small{font-size:11px;color:var(--muted)}.ch-trk em{font-style:normal;font-size:11.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.ch-trk .stp:not(:last-child):after{content:"";position:absolute;top:7px;left:50%;width:100%;height:2px;background:var(--line)}.ch-trk .ok:not(:last-child):after{background:var(--ok)}'
      + '.ch-lad{position:relative;height:36px;margin:0 8px}.ch-lad .bar{position:absolute;left:0;right:0;top:14px;height:8px;border-radius:4px;background:var(--soft);overflow:hidden}.ch-lad .bar i{position:absolute;top:0;bottom:0}.ch-lad .chz-up{background:var(--ok)}.ch-lad .chz-eu,.ch-lad .chz-po{background:var(--uic7_14_1,#4f8fd8)}.ch-lad .chz-dn{background:var(--bad)}'
      + '.ch-lad .me{position:absolute;top:3px;transform:translateX(-50%)}.ch-lad .me b{display:block;background:var(--acc);color:var(--on-acc);border-radius:4px;padding:0 5px;font-size:11.5px}.ch-lad .tk{position:absolute;top:24px;font-size:11px;color:var(--faint);white-space:nowrap}.ch-lad .tk.end{transform:translateX(-100%)}'
      + '.ch-home{display:flex;align-items:center;gap:12px;flex-wrap:wrap;width:100%;text-align:left;padding:10px 14px}.ch-ht{font-weight:800;font-size:13.5px}.ch-hl{display:inline-flex;align-items:center;gap:6px;font-size:12.5px}.ch-hgo{margin-left:auto;color:var(--acc);font-weight:700;font-size:12.5px}'
      + '@container comps (max-width:1100px){.ch-bside .ch-plg{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))!important}.ch-a{grid-template-columns:minmax(0,1fr)}.ch-b{grid-template-columns:minmax(0,1fr)}.ch-list{flex-direction:row;flex-wrap:wrap}.ch-li{flex:1 1 220px}.ch-bdet,.ch-exp{grid-template-columns:minmax(0,1fr)}.ch-row{grid-template-columns:minmax(180px,220px) minmax(0,1fr) 16px}.ch-row .kp,.ch-row .nx{display:none}}'
      + '@container comps (max-width:760px){.ch-tb .ch-fmh{display:none}.ch-top{flex-wrap:wrap}}';
    document.head.appendChild(c);
  }

  Y.mods.comphub = { paint: paint, html: function (d) { S0.d = d; css(); return html(d); }, homeLine: function (d) { css(); try { return homeLine(d); } catch (e) { return ''; } }, list: list, leaders: leaders, ui: UI };
})();
