/* rec2-v1 (기록실 업그레이드 ④⑤, jacob 12-12 "전부"): 명예의 전당 › 📊 통산 · 비교.
   ④ 클럽 통산 순위: 골 · 출전 · 도움 · 평점, every player this club ever had in the save (lgAll = the same numbers as 레전드관),
      with a 추격 line (the best current player chasing the one above).
   ⑤ 시즌 비교: two seasons side by side (default: the one before vs now), 순위 흐름 chart + rows with ▲▼.
   Loaded the first time the tab opens (modPiece); season data from the club wiki's own list (mod-wiki, loaded with it). Nothing runs in a match. */
(function () {
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.rec2)) return;
  var H = null; function h() { if (!H && window.YG_COH) H = window.YG_COH(); return H; }
  function E(s) { return h().esc(String(s == null ? '' : s)); }
  var UI = (function () { try { return JSON.parse(localStorage.getItem('yagobi.rec2') || '{}') || {}; } catch (e) { return {}; } })();
  function keep() { try { localStorage.setItem('yagobi.rec2', JSON.stringify(UI)); } catch (e) { } }
  var CATS = [['g', '골', 1, '골'], ['a', '출전', 0, '경기'], ['x', '도움', 2, '도움'], ['r', '평점', 3, '']];
  function yy(s) { var m = /^(\d{4})/.exec(String(s || '')); return m ? m[1].slice(2) : String(s || ''); }
  function span(p) { var f = /^(\d{4})/.exec(String(p.first || '')), l = /^(\d{4})/.exec(String(p.last || '')); if (!f) return ''; return p.cur ? f[1] + '~' : f[1] + (l && l[1] !== f[1] ? '~' + l[1] : ''); }   // 2025~ (still here) · 2025~2027
  function num(v, d) { return v == null || isNaN(v) ? '–' : (+v).toFixed(d); }
  function cn(n) { try { return h().cleanName(n); } catch (e) { return String(n || ''); } }
  function rg(to, label, cls) { return '<button type="button" class="rgo' + (cls ? ' ' + cls : '') + '" data-rgo="' + E(to) + '">' + E(label) + '</button>'; }

  // ── ④ 통산 순위 ──
  var MEMO = { k: null, v: null };
  function players(d) {
    // rank-now-v1: the same day can bring a finished match or another save of the same club, so the career and what our men have done count too
    var sum = (d.squad || []).reduce(function (t, p) { return [t[0] + (+p.apps || 0), t[1] + (+p.goals || 0), t[2] + (+p.assists || 0), t[3] + (+p.rating || 0)]; }, [0, 0, 0, 0]), own = ''; try { own = h().careerKey(d, 'rank'); } catch (e) { }
    var key = [own, d.gameDate, d.club, d.season, (d.squad || []).length, sum.join(','), (d.careerSeasons || []).length].join('|'); if (MEMO.k === key && MEMO.v) return MEMO.v;
    var L = []; try { L = h().lgAll(d) || []; } catch (e) { L = []; }
    MEMO.k = key; MEMO.v = L; return L;
  }
  function stat(p, c) { return c === 'g' ? p.goals : c === 'a' ? p.apps : c === 'x' ? p.assists : p.rating; }
  function ranked(d, c) {
    c = c || UI.cat || 'g'; var cat = CATS.filter(function (x) { return x[0] === c; })[0] || CATS[0], L = players(d);
    var minA = L.some(function (p) { return p.apps >= 60; }) ? 40 : 15;
    var list = L.filter(function (p) { return c === 'r' ? p.rating && p.apps >= minA : stat(p, c) > 0; }).sort(function (a, b) { return (stat(b, c) || 0) - (stat(a, c) || 0) || (c === 'a' ? b.goals - a.goals : a.apps - b.apps); });   // goal ties: fewer games first (same as the recap's TOP 5)
    return { c: c, cat: cat, list: list, L: L, ch: chaseOf(list, c) };
  }
  function board(d, only) {
    var R0 = ranked(d, only), c = R0.c, cat = R0.cat, L = R0.L, list = R0.list;
    var n = UI.more ? 25 : 10, top = list.slice(0, n), max = top.length ? stat(top[0], c) || 1 : 1, pre = top.some(function (p) { return p.pre; });
    var seasons = {}; L.forEach(function (p) { (p.seasons || []).forEach(function (s) { seasons[s] = 1; }); });
    var head = only ? '<div class="r2-hd"><h3>통산 ' + E(cat[1]) + '</h3>' + (c === 'r' ? '<small>' + (L.some(function (p) { return p.apps >= 60; }) ? 40 : 15) + '경기 이상</small>' : '') + '</div>' : '<div class="r2-hd"><h3>🏅 클럽 통산 순위</h3><small>' + E(d.club) + ' · 기록된 ' + Object.keys(seasons).length + '시즌' + (pre ? ' · 설치 전 FM 기록 포함' : '') + '</small></div>'
      + '<div class="r2-seg">' + CATS.map(function (x) { return '<button type="button" data-r2cat="' + x[0] + '" class="' + (x[0] === c ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (!top.length) return head + '<p class="r2-empty">아직 순위에 들 선수가 없어요. 경기를 더 치르면 여기 채워져요.</p>';
    // tot-base-v1 (PC 12-24 A19): 도움 · 평점 only exist for the seasons that kept them, so their 경기 column is those games (was the
    //   whole career: '170경기 5도움')
    var base = function (p) { return c === 'x' && p.xa != null ? p.xa : c === 'r' && p.rapps ? p.rapps : p.apps; }, part = top.some(function (p) { return base(p) < p.apps; });
    var rows = top.map(function (p, i) {
      var v = stat(p, c), w = c === 'r' ? Math.max(4, Math.min(100, ((v - 6) / ((max - 6) || 1)) * 100)) : Math.max(3, v / max * 100);
      return '<tr class="' + (p.cur ? 'cur' : '') + '"><td class="r2-rk">' + (i + 1) + '</td><td class="r2-nm">' + rg('pl:' + cn(p.n), cn(p.n)) + (p.cur ? '' : ' <small>떠남</small>') + '</td><td class="r2-sp">' + E(span(p)) + '</td>'
        + (c === 'a' ? '<td class="n">' + p.goals + '</td>' : '<td class="n"' + (base(p) < p.apps ? ' title="통산 ' + p.apps + '경기 중 ' + E(cat[1]) + ' 기록이 남은 경기"' : '') + '>' + base(p) + '</td>') + '<td class="n b">' + (c === 'r' ? num(v, 2) : v) + '</td><td class="r2-bar"><i style="width:' + w.toFixed(0) + '%"></i></td></tr>';
    }).join('');
    var tbl = '<table class="r2-t"><tr class="hd"><td>#</td><td>선수</td><td>기간</td><td class="n">' + (c === 'a' ? '골' : '경기') + '</td><td class="n">' + E(cat[1]) + '</td><td></td></tr>' + rows + '</table>';
    var more = list.length > 10 ? '<button type="button" class="r2-more" data-r2more="1">' + (UI.more ? '10위까지만 보기' : (list.length > 25 ? '25위까지 보기' : list.length + '명 모두 보기')) + '</button>' : '';
    return head + tbl + more + chase(R0.ch, cat) + '<div class="r2-acts"><button type="button" class="r2-more" data-r2png="' + c + '">📸 이미지로 저장</button></div>' + (part ? '<p class="r2-note">' + E(cat[1]) + ' 기록이 남은 시즌만 더했어요. 경기 칸도 그 시즌들의 경기 수예요.</p>' : '') + (pre ? '<p class="r2-note">📼 야고비 연결 전 시즌은 FM의 선수 경력 합계로 채웠어요.</p>' : '');
  }
  function chaseOf(list, c) {
    if (c === 'r') return null;
    for (var i = 1; i < list.length && i < 25; i++) {
      var p = list[i]; if (!p.cur) continue;
      var t = list[i - 1], gap = stat(t, c) - stat(p, c) + 1, per = (p.seasons || []).length ? stat(p, c) / p.seasons.length : 0;
      if (gap <= 0) continue;
      return { p: p, t: t, rank: i + 1, gap: gap, when: per > 0 ? (gap <= per * 0.6 ? '이번 시즌 안에도 가능해요' : '지금 속도면 약 ' + Math.max(1, Math.ceil(gap / per)) + '시즌') : '' };
    }
    return null;
  }
  function chase(x, cat) {
    if (!x) return '';
    return '<div class="r2-chase">🎯 <b>추격 중</b> · ' + E(h().lastName(cn(x.p.n))) + '(' + x.rank + '위) · ' + E(h().lastName(cn(x.t.n))) + ' 추월까지 <b>' + x.gap + E(cat[3]) + '</b>' + (x.when ? ' · ' + x.when : '') + '</div>';
  }

  // ── ⑤ 시즌 비교 ──
  var WTRY = 0;
  function seasonList(d) { var W = Y.mods.wiki; if (!W || !W._ || !W._.seasons) return null; try { return W._.seasons(d) || []; } catch (e) { return []; } }
  function sk(s) { var m = /^(\d{4})/.exec(String(s.s || '')); return m ? +m[1] : 0; }
  function lg(m) { return m.lg != null ? !!m.lg : !/컵|cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|trophy|트로피|플레이오프|play-?off/i.test(m.comp || ''); }
  function sStats(d, s, L) {
    var M = (s.M || []).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }), G = M.filter(lg);
    var w = s.w, dr = s.dr, lo = s.l; if (w == null && G.length) { w = G.filter(function (m) { return m.res === 'W'; }).length; dr = G.filter(function (m) { return m.res === 'D'; }).length; lo = G.length - w - dr; }
    var gp = (w || 0) + (dr || 0) + (lo || 0), pts = s.pts != null ? +s.pts : (w || 0) * 3 + (dr || 0);
    var gf = s.gf != null ? +s.gf : G.reduce(function (a, m) { return a + (+m.gf || 0); }, 0), ga = s.ga != null ? +s.ga : G.reduce(function (a, m) { return a + (+m.ga || 0); }, 0);
    // a table total next to a partial W-D-L (야고비 saw only part of the season): one source only, the league matches it saw
    if (gp && (pts !== (w || 0) * 3 + (dr || 0) || (s.gf != null && gp < G.length))) {
      if (G.length) { w = G.filter(function (m) { return m.res === 'W'; }).length; dr = G.filter(function (m) { return m.res === 'D'; }).length; lo = G.length - w - dr; gp = G.length; pts = w * 3 + dr; gf = G.reduce(function (a, m) { return a + (+m.gf || 0); }, 0); ga = G.reduce(function (a, m) { return a + (+m.ga || 0); }, 0); }
      else { pts = (w || 0) * 3 + (dr || 0); gf = null; ga = null; }
    }
    var run = 0, best = 0; M.forEach(function (m) { run = m.res === 'W' ? run + 1 : 0; if (run > best) best = run; });
    var tg = null, tr = null; L.forEach(function (p) { var v = p.rows && p.rows[s.s]; if (!v) return; if (v[1] > 0 && (!tg || v[1] > tg.v)) tg = { n: p.n, v: v[1] }; if (v[3] && v[0] >= 10 && (!tr || v[3] > tr.v)) tr = { n: p.n, v: v[3] }; });
    if (!tg && s.top && s.top.n) tg = { n: s.top.n, v: +s.top.g || 0 };
    return { s: s, gp: gp, w: w, dr: dr, lo: lo, ppg: gp ? pts / gp : null, gf: gp && gf != null ? gf / gp : null, ga: gp && ga != null ? ga / gp : null, run: M.length ? best : null, tg: tg, tr: tr, tro: s.tro.length, pos: s.pos, teams: s.teams };
  }
  function arrow(a, b, lowGood, dec) {
    if (a == null || b == null) return ''; if (dec) { a = +(+a).toFixed(dec); b = +(+b).toFixed(dec); } var df = b - a; if (Math.abs(df) < (dec ? Math.pow(10, -dec) / 2 : 0.5)) return '<em class="eq">=</em>';
    var good = lowGood ? df < 0 : df > 0; return '<em class="' + (good ? 'up' : 'dn') + '">' + (lowGood === 'rank' ? (good ? '▲' : '▼') : df > 0 ? '▲' : '▼') + (dec ? Math.abs(df).toFixed(dec) : Math.abs(df)) + '</em>';   // a rank: ▲ = climbed
  }
  function cumPts(S) { var t = 0; return (S.s.M || []).filter(lg).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).map(function (m) { t += m.res === 'W' ? 3 : m.res === 'D' ? 1 : 0; return t; }); }
  function chartEnds(A, B) { var pos = A.s.pr && B.s.pr, f = function (S) { var v = pos ? S.s.pr : cumPts(S); return v.length ? (pos ? v[v.length - 1] + '위' : v[v.length - 1] + '점 · ' + v.length + '경기') : ''; }; return [f(A), f(B)]; }
  function chart(A, B) {
    var W = 600, Ht = 132, pad = 6, pa = A.s.pr, pb = B.s.pr, pos = pa && pb, sa, sb, max, inv;
    if (pos) { sa = pa; sb = pb; max = Math.max(A.teams || 0, B.teams || 0, Math.max.apply(null, sa.concat(sb))); inv = true; }
    else {
      var cum = function (S) { var t = 0; return (S.s.M || []).filter(lg).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).map(function (m) { t += m.res === 'W' ? 3 : m.res === 'D' ? 1 : 0; return t; }); };
      sa = cum(A); sb = cum(B); max = Math.max(1, Math.max.apply(null, sa.concat(sb, [1]))); inv = false;
    }
    if (sa.length < 2 && sb.length < 2) return '';
    var n = Math.max(sa.length, sb.length, 2), x = function (i) { return pad + i / (n - 1) * (W - pad - 8); }, y = function (v) { return inv ? 8 + (v - 1) / ((max - 1) || 1) * (Ht - 22) : Ht - 14 - v / max * (Ht - 22); };
    var line = function (S, cls) { return S.length < 2 ? '' : '<polyline class="' + cls + '" points="' + S.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ') + '"/>'; };
    return '<svg class="r2-ch" viewBox="0 0 ' + W + ' ' + Ht + '" preserveAspectRatio="none" role="img" aria-label="' + (inv ? '순위 흐름' : '쌓인 승점') + '">'
      + '<line class="gl" x1="' + pad + '" x2="' + (W - 8) + '" y1="' + y(inv ? 1 : 0).toFixed(1) + '" y2="' + y(inv ? 1 : 0).toFixed(1) + '"/>'
      + line(sa, 'la') + line(sb, 'lb') + '</svg><div class="r2-chk">' + (inv ? '라운드별 리그 순위 · 맨 위 = 1위, 맨 아래 = ' + max + '위' : '리그 경기마다 쌓인 승점 · 0 ~ ' + max + '점') + '</div>';
  }
  function compare(d) {
    var S = seasonList(d);
    if (S == null) { if (!WTRY) { WTRY = 1; Y.loadMod && Y.loadMod('wiki', function () { repaint(); }); setTimeout(function () { if (!(Y.mods.wiki)) { WTRY = 2; repaint(); } }, 8000); } if (WTRY === 2) return '<div class="r2-hd"><h3>⚖️ 시즌 비교</h3></div><p class="r2-empty">시즌 기록을 열지 못했어요. 화면을 다시 열어 주세요.</p>'; return '<div class="r2-hd"><h3>⚖️ 시즌 비교</h3></div><p class="r2-empty">시즌 기록을 여는 중이에요…</p>'; }
    S = S.filter(function (s) { return !s.pre || s.pos; });
    var head = '<div class="r2-hd"><h3>⚖️ 시즌 비교</h3>';
    if (S.length < 2) return head + '</div><p class="r2-empty">두 번째 시즌부터 시즌끼리 나란히 비교할 수 있어요.</p>';
    var key = function (s) { return s.s + '|' + s.club; }, find = function (k) { return S.filter(function (s) { return key(s) === k; })[0]; };
    var mine = S.filter(function (s) { return s.club === d.club; }), b = find(UI.b) || mine[mine.length - 1] || S[S.length - 1], a = find(UI.a);
    if (!a || a === b) { var same = S.filter(function (s) { return s !== b && s.club === b.club && sk(s) < sk(b); }); a = same[same.length - 1] || S.filter(function (s) { return s !== b; }).slice(-1)[0]; }   // default: the season before, same club
    var opt = function (sel, which) { return '<select data-r2s="' + which + '" class="r2-sel ' + which + '">' + S.slice().reverse().map(function (s) { return '<option value="' + E(key(s)) + '"' + (s === sel ? ' selected' : '') + '>' + E(s.s + ' ' + (s.div || s.club)) + (s.cur ? ' (지금)' : '') + '</option>'; }).join('') + '</select>'; };
    head += '<span class="r2-pick">' + opt(a, 'a') + '<i>vs</i>' + opt(b, 'b') + '</span></div>';
    var L = players(d), A = sStats(d, a, L), B = sStats(d, b, L);
    var who = function (x, dec) { return x ? rg('pl:' + cn(x.n), h().lastName(cn(x.n))) + ' ' + (dec ? num(x.v, 2) : x.v) : '–'; };
    var R = [
      ['리그 · 순위', E((a.div || a.club) + (A.pos ? ' ' + A.pos + '위' : '')), E((b.div || b.club) + (B.pos ? ' ' + B.pos + '위' : '') + (b.cur ? ' (지금)' : '')), (A.pos && B.pos && a.div === b.div ? arrow(A.pos, B.pos, 'rank', 0) : '')],
      ['승-무-패', A.gp ? A.w + '-' + A.dr + '-' + A.lo : '–', B.gp ? B.w + '-' + B.dr + '-' + B.lo : '–', ''],
      ['경기당 승점', num(A.ppg, 2), num(B.ppg, 2), arrow(A.ppg, B.ppg, false, 2)],
      ['경기당 골', num(A.gf, 2), num(B.gf, 2), arrow(A.gf, B.gf, false, 2)],
      ['경기당 실점', num(A.ga, 2), num(B.ga, 2), arrow(A.ga, B.ga, true, 2)],
      ['최장 연승', A.run == null ? '–' : A.run, B.run == null ? '–' : B.run, arrow(A.run, B.run, false, 0)],
      ['최다 득점', who(A.tg), who(B.tg), ''],
      ['최고 평점', who(A.tr, 1), who(B.tr, 1), ''],
      ['트로피', A.tro || '–', B.tro || '–', A.tro || B.tro ? arrow(A.tro, B.tro, false, 0) : '']
    ];
    var rows = R.map(function (r) { return '<tr><td class="va">' + r[1] + '</td><td class="k">' + r[0] + '</td><td class="vb">' + r[2] + ' ' + r[3] + '</td></tr>'; }).join('');
    var sum = '';
    if (A.ppg != null && B.ppg != null) {
      var up = B.ppg - A.ppg, dv = a.div && b.div && a.div !== b.div;
      sum = (dv ? '리그가 달라졌어요 · ' : '') + '경기당 승점 ' + (Math.abs(up) < 0.05 ? '거의 같아요' : Math.abs(up).toFixed(2) + (up > 0 ? ' 늘었어요' : ' 줄었어요'))
        + (B.ga != null && A.ga != null && Math.abs(B.ga - A.ga) >= 0.15 ? ' · 실점은 경기당 ' + Math.abs(B.ga - A.ga).toFixed(2) + (B.ga < A.ga ? ' 줄었어요' : ' 늘었어요') : '') + (b.cur ? ' (지금 시즌은 진행 중)' : '');
    }
    var ends = chartEnds(A, B);
    var ch = chart(A, B); return head + (ch ? '<div class="r2-two"><div>' : '') + '<div class="r2-leg"><span class="la">' + E(a.s) + (ends[0] ? ' · <b>' + E(ends[0]) + '</b>' : '') + '</span><span class="lb">' + E(b.s) + (ends[1] ? ' · <b>' + E(ends[1]) + '</b>' : '') + '</span></div>' + ch + (ch ? '</div>' : '') + '<table class="r2-c">' + rows + '</table>' + (ch ? '</div>' : '') + (sum ? '<p class="r2-sum">' + E(sum) + '</p>' : '');
  }

  function inner(d) { return '<div class="r2-grid"><div class="card r2-card">' + board(d) + '</div><div class="card r2-card">' + compare(d) + '</div></div>'; }
  function html(d) { css(); bind(); var s = ''; try { s = inner(d); } catch (e) { try { h().diag('rec2', e); } catch (er) { } s = '<div class="card"><p class="empty">통산 순위를 그리다 멈췄어요.</p></div>'; } return '<div id="r2-wrap">' + s + '</div>'; }
  // rooms-map-v1: under 6 the two cards sit apart: 통산 순위 in 역대 선수, 시즌 비교 under 시즌별 기록.
  function one(kind, d) { css(); bind(); var s = ''; try { s = compare(d); } catch (e) { try { h().diag('rec2', e); } catch (er) { } s = '<p class="empty">기록을 그리다 멈췄어요.</p>'; } return '<div id="r2-wrap" class="r2-one" data-r2k="' + kind + '"><div class="card r2-card">' + s + '</div></div>'; }
  // 통산 순위 shows its four lists side by side, so nothing has to be switched.
  function boards(d) { return CATS.map(function (x) { return '<div class="card r2-card">' + board(d, x[0]) + '</div>'; }).join(''); }
  function rank(d) { css(); bind(); var s = ''; try { s = boards(d); } catch (e) { try { h().diag('rec2', e); } catch (er) { } s = '<div class="card"><p class="empty">통산 순위를 그리다 멈췄어요.</p></div>'; } return '<div id="r2-wrap" class="r2-grid r2-four" data-r2k="rank">' + s + '</div>'; }
  function cmp(d) { return one('cmp', d); }
  function repaint() { var w = document.getElementById('r2-wrap'), d = Y.state && Y.state.data; if (!w || !d) return; var k = w.getAttribute('data-r2k'); try { w.innerHTML = k === 'rank' ? boards(d) : k ? '<div class="card r2-card">' + compare(d) + '</div>' : inner(d); } catch (e) { } }
  var bound = false;
  function bind() {
    if (bound) return; bound = true;
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('#r2-wrap [data-r2cat],#r2-wrap [data-r2more],#r2-wrap [data-r2png]'); if (!t) return;
      if (t.hasAttribute('data-r2png')) { UI.cat = t.getAttribute('data-r2png'); keep(); var d0 = Y.state && Y.state.data; if (d0 && Y.loadMod) Y.loadMod('recshow', function () { try { Y.mods.recshow.card(d0, 'top'); } catch (er) { } }); return; }
      if (t.hasAttribute('data-r2cat')) UI.cat = t.getAttribute('data-r2cat'); else UI.more = !UI.more;
      keep(); repaint();
    });
    document.addEventListener('change', function (e) {
      var t = e.target; if (!t.matches || !t.matches('#r2-wrap select[data-r2s]')) return;
      UI[t.getAttribute('data-r2s')] = t.value; keep(); repaint();
    });
  }
  var CSS = '.r2-one{margin-top:14px}#r2-wrap.r2-four{max-width:none}.r2-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start;max-width:1560px}@media (max-width:1350px){.r2-grid{grid-template-columns:1fr;max-width:860px}}'
    + '.r2-card{padding:14px 16px;min-width:0}.r2-hd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 10px}.r2-hd h3{margin:0;font-size:16px;color:var(--ink)}.r2-hd small{color:var(--muted);font-size:13px}'
    + '.r2-seg{display:flex;gap:6px;margin:0 0 8px;flex-wrap:wrap}.r2-seg button,.r2-more{padding:4px 12px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--muted);font:inherit;font-size:13px;cursor:pointer}.r2-seg button.on{background:rgba(var(--acc-rgb),.16);border-color:rgba(var(--acc-rgb),.55);color:var(--ink);font-weight:700}'
    + '.r2-more{margin:6px 0 0}.r2-acts{display:flex;justify-content:flex-end;margin:8px 0 0}.r2-t{width:100%;border-collapse:collapse;font-size:14px}.r2-t td{padding:6px 6px;border-top:1px solid var(--line);color:var(--ink);white-space:nowrap}.r2-t tr.hd td{border-top:0;font-size:12px;color:var(--muted);padding-top:0}'
    + '.r2-t td.n{text-align:right;font-variant-numeric:tabular-nums}.r2-t td.b{font-weight:800}.r2-rk{color:var(--muted);width:22px}.r2-sp{color:var(--muted);font-size:13px}.r2-nm{max-width:180px;overflow:hidden;text-overflow:ellipsis}.r2-nm small{color:var(--muted);font-size:11px}'
    + '.r2-t tr.cur .r2-rk{color:var(--acc);font-weight:800}.r2-bar{width:28%;min-width:60px}.r2-bar i{display:block;height:7px;border-radius:4px;background:rgba(var(--acc-rgb),.75)}'
    + '.r2-chase{margin:10px 0 0;padding:9px 12px;border-radius:10px;border:1px solid rgba(var(--acc-rgb),.45);background:rgba(var(--acc-rgb),.08);font-size:14px;color:var(--ink)}.r2-note,.r2-chk{margin:8px 0 0;font-size:12px;color:var(--muted)}.r2-chk{margin:0 0 6px;text-align:right}'
    + '.r2-empty{color:var(--muted);font-size:14px;margin:6px 0}.r2-pick{margin-left:auto;display:flex;align-items:center;gap:6px}.r2-pick i{font-style:normal;color:var(--muted);font-size:12px}'
    + '.r2-one .r2-card{container-type:inline-size}@container (min-width:900px){.r2-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;align-items:start}.r2-two .r2-ch{height:270px}}.r2-sel{max-width:260px;min-height:28px;padding:4px 8px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:inherit;font-size:13px}.r2-sel.a{border-color:rgba(150,160,180,.7)}.r2-sel.b{border-color:rgba(var(--acc-rgb),.7)}'
    + '.r2-leg{display:flex;gap:14px;font-size:12px;color:var(--muted);margin:0 0 2px}.r2-leg b{color:var(--ink)}.r2-leg span:before{content:"";display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:5px;vertical-align:middle}.r2-leg .la:before{background:#97a0b3}.r2-leg .lb:before{background:var(--acc)}'
    + '.r2-ch{display:block;width:100%;height:132px}.r2-ch polyline{fill:none;stroke-width:2.4;vector-effect:non-scaling-stroke}.r2-ch .la{stroke:#97a0b3}.r2-ch .lb{stroke:var(--acc)}.r2-ch text{font-size:11px;fill:var(--muted)}.r2-ch .tb{fill:var(--acc);font-weight:800}.r2-ch .gl{stroke:var(--line);stroke-dasharray:3 4}'
    + '.r2-c{width:100%;border-collapse:collapse;font-size:14px}.r2-c td{padding:7px;white-space:normal;overflow-wrap:anywhere;border-top:1px solid var(--line);color:var(--ink)}.r2-c td.va{text-align:right;width:38%;font-weight:700;font-variant-numeric:tabular-nums}.r2-c td.vb{width:38%;font-weight:700;font-variant-numeric:tabular-nums}.r2-c td.k{text-align:center;color:var(--muted);font-size:13px;white-space:nowrap}'
    + '.r2-c em{font-style:normal;font-size:12px;margin-left:4px}.r2-c em.up{color:var(--win,#3fbf7f)}.r2-c em.dn{color:var(--loss,#e5604f)}.r2-c em.eq{color:var(--muted)}.r2-sum{margin:10px 0 0;font-size:14px;color:var(--ink)}';
  function css() { if (document.getElementById('r2-css')) return; var s = document.createElement('style'); s.id = 'r2-css'; s.textContent = CSS; document.head.appendChild(s); }
  Y.mods = Y.mods || {};
  Y.mods.rec2 = { html: html, rank: rank, cmp: cmp, repaint: repaint, ranked: ranked, stat: stat, players: players };
})();
