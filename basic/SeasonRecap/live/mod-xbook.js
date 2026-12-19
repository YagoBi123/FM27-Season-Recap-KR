/* Yagobi 📒 이적 장부 in the season recap (xbook-v1, jacob 12-12 "전부 넣기").
   Why: an FM코리아 season post (Brentford, 12-12) used 기록실 › 시즌 결산 but posted FM's own in/out transfer screens, because our
   page was eight tall cards and name-only lists (2,240 px, no dates out, no profit, image pages cut at "그 밖에 N명").
   This module draws, from what 야고비 already reads (d.market, the squad, the per-game lines, past deals), and nothing new from FM:
   · the 이적 · 재정 review page: 4 numbers → 이적 장부 (영입/방출 tables like FM's, grouped by window) → 최고의 한 수 + 한 줄 넷
     → the old 영입 성적표 cards and the money card folded
   · '📷 장부 한 장으로 저장': the whole ledger as one 1280-wide PNG (no scrolling, no cut rows)
   · the recap image pages for 영입 and 방출 (each its own page, a long list continues on the next page)
   Loaded on the market page or when recap pages are built; nothing runs in a match. Max-with-clauses fees show only when the
   deal carries maxFee (the DLL fills it once FM's field is confirmed on the PC). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.xb) return;
  var X = Y.xb, esc = Y.esc, num = X.num;
  var PER_PAGE = 12;   // one-line rows (with window headers) that fit a 1600×900 / 1280×720 image page; the first 영입 page 10 (money strip)

  function cn(n) { return X.cleanName(n || ''); }
  function money(S, v) { return v == null || !isFinite(v) ? '' : X.moneyRaw(S, v); }
  function day(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? (+p[1]) + '월 ' + (+p[2]) + '일' : ''; }
  function slash(S) { return /\//.test(String(S.season || '')); }
  // Which transfer window a date belongs to. 2028/29-type seasons: Dec–Apr = 겨울, else 여름; one-year seasons (K리그 etc.): Dec–Apr = 겨울·봄.
  function win(S, t) { var m = +String(t.date || '').slice(5, 7); if (!m) return 's'; return m <= 4 || m === 12 ? 'w' : 's'; }
  function winName(S, w) { return w === 'w' ? (slash(S) ? '❄️ 겨울 이적시장' : '❄️ 겨울 · 봄 이적시장') : '☀️ 여름 이적시장'; }
  function seasonRange(S) {
    var s = String(S.season || ''), y = parseInt(s, 10); if (!y) return null;
    return slash(S) ? [y + '-07-01', (y + 1) + '-06-30'] : [y + '-01-01', y + '-12-31'];
  }
  function games(S) {
    var g = []; try { g = (X.perfAll(S).games || []).slice(); } catch (e) { g = []; }
    var R = seasonRange(S), gd = String(S.gameDate || '').slice(0, 10);
    return g.filter(function (x) { if (!x || !x.date || x.multi) return false; var t = String(x.date).slice(0, 10); return (!R || (t >= R[0] && t <= R[1])) && (!gd || t <= gd); })
      .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
  }
  // What we paid for a player we sold: his latest arrival before the sale, from this season's list, older recap snapshots and the
  // game's past deals. null = not known (he came before 야고비 had his deal); 0 = came free or from the academy.
  function same(t, x) {
    return x && cn(x.player || x.name || x.n) === cn(t.player)
      && (t.id == null || x.id == null || String(x.id) === String(t.id));
  }
  function buyPrice(S, t, ctx) {
    var before = String(t.date || '9999'), best = null;
    var see = function (x, amt, loan, date) {
      if (loan || !same(t,x) || amt == null && !x.free) return;
      var dt = String(date || ''); if (dt && dt >= before) return;
      if (!best || dt > best.dt) best = { dt: dt, amt: +amt > 0 ? +amt : 0 };
    };
    (ctx.pastIns || []).forEach(function (x) { see(x, x.amount, x.loan, x.date || (x.y ? x.y + '-07-01' : '')); });
    (ctx.snapIns || []).forEach(function (x) { see(x, x.amount, x.loan, x.date); });
    ((S.market || {}).arrivals || []).forEach(function (x) { see(x, x.amount, x.loan, x.date); });
    if (best) return best.amt;
    return null;
  }
  function ctxOf(S) {
    var c = { pastIns: [], snapIns: [] };
    try { var P = !S.pastOff && X.pastOf(S); if (P) { c.pastIns = (P.deals || []).filter(function (x) { return x && x.arrival; }); } } catch (e) { }
    try { (X.snaps(S) || []).forEach(function (s) {
      if (!s?.d || !S.club || (s.club || s.d.club) !== S.club || s.d.club && s.d.club !== S.club ||
          s.d.career && S.career && s.d.career !== S.career || s.season && S.season && s.season > S.season) return;
      (s.d.market?.arrivals || []).forEach(x => c.snapIns.push(x));
    }); } catch (e) { }
    return c;
  }

  // ── the rows ──
  // r3: only join a paid player's record if the name and available ID agree.
  function recapRating(t, p) {
    if (+t.apps > 0 && +t.rating > 0 && +t.rating <= 10) return +t.rating;
    if (!p || !(p.apps > 0) || !(p.rating > 0 && p.rating <= 10)) return null;
    if (t.id != null && p.id != null && String(t.id) !== String(p.id)) return null;
    return cn(p.name).trim().toLowerCase() === cn(t.player).trim().toLowerCase() ? +p.rating : null;
  }
  function build(S) {
    var m = S.market || {}, G = games(S), grades = new Map();
    try { (X.gradeSignings(S) || []).forEach(x => grades.set(x.t,x)); } catch (e) { }
    var ctx = ctxOf(S);
    var ins = (m.arrivals || []).filter(function (t) { return t && t.player; }).map(function (t) {
      var found = (S.squad || []).filter(function (p) { return p && p.name && cn(p.name) === cn(t.player) &&
        (p.id == null || t.id == null || String(t.id) === String(p.id)); });
      var p = found.length === 1 ? found[0] : null;
      return { t: t, p: p, n: found.length, g: grades.get(t) || null, w: win(S, t) };
    });
    var outs = (m.departures || []).filter(function (t) { return t && t.player; }).map(function (t) {
      // His games for us this season, from the per-game lines before he left.
      var a = 0, gl = 0, rs = 0, rn = 0, cut = String(t.date || '9999');
      G.forEach(function (g) { if (String(g.date) > cut) return; (g.ps || []).forEach(function (x) { if (same(t,x)) { a++; gl += x.g || 0; if (x.r) { rs += x.r; rn++; } } }); });
      var buy = t.loan || t.comp ? undefined : buyPrice(S, t, ctx);
      return { t: t, w: win(S, t), our: a ? { a: a, g: gl, r: rn ? rs / rn : 0 } : null, buy: buy };
    });
    var byDate = function (a, b) { return String(a.t.date || '').localeCompare(String(b.t.date || '')); };
    ins.sort(byDate); outs.sort(byDate);
    var sum = function (L, k) { return L.reduce(function (s, x) { var t = x.t; return s + (t.loan ? 0 : (k === 'max' ? +(t.maxFee || t.amount) || 0 : +t.amount || 0)); }, 0); };
    var anyMax = function (L) { return L.some(function (x) { return x.t.maxFee && x.t.maxFee > (x.t.amount || 0); }); };
    var anyOur = outs.some(function (x) { return x.our; }); outs.forEach(function (x) { x.noOur = !anyOur; });
    return { anyOur: anyOur, ins: ins, outs: outs, paid: sum(ins), rec: sum(outs), paidMax: anyMax(ins) ? sum(ins, 'max') : null, recMax: anyMax(outs) ? sum(outs, 'max') : null, G: G };
  }

  // ── cells ──
  function rt(r) { return r > 0 && r <= 10 ? '<u class="xb-rt ' + (r >= 7.2 ? 'g' : r >= 6.9 ? 'o' : 'b') + '">' + num(r, 2) + '</u>' : '<small class="xb-mu">평점 없음</small>'; }
  function crest(t) { return t.clubId != null ? X.rcLogo('club', t.clubId) : '<i class="xb-cr0"></i>'; }
  function face(id) { return id != null ? '<i class="rc-lg xb-fc" data-img="/img/face/' + id + '"></i>' : '<i class="xb-fc0"></i>'; }
  function fee(S, t) {
    if (t.loan) return '<span class="xb-mu">임대</span>';
    if (t.comp) return '<b>' + esc(t.fee || money(S, t.amount)) + '</b> <small>보상금</small>';
    if (!(t.amount > 0)) return '<span class="xb-mu">' + (t.free ? '자유 이적' : esc(t.fee || '금액 미확인')) + '</span>';
    return '<b>' + esc(t.fee || money(S, t.amount)) + '</b>' + (t.maxFee > t.amount ? ' <small>(' + esc(money(S, t.maxFee)) + '*)</small>' : '');
  }
  // the app's own bands (SG_BAND: ok / mid / bad), so the chips, the 성공·본전·실패 count and 아쉬운 영입 agree
  function band(g) { return (g && X.band && X.band[g.key]) || 'wait'; }
  var GRADE_CLS = function (g) { var b = band(g); return b === 'ok' ? 'a' : b === 'mid' ? 'b' : b === 'bad' ? 'e' : 'w'; };
  function chip(g) {
    if (!g) return ''; if (g.key === 'wait') return '<u class="xb-sg w">평가 대기</u>'; if (g.key === 'gone') return '';
    var gi = X.gradeInfo[g.key]; return gi ? '<u class="xb-sg ' + GRADE_CLS(g) + '">' + gi[0] + ' ' + esc(gi[1]) + '</u>' : '';
  }
  function inRow(S, x) {
    var t = x.t, p = x.p || {}, pa = [X.posName(p.pos) || '', p.age ? p.age + '세' : ''].filter(Boolean).join(' · ');
    return '<tr><td class="xb-dt">' + day(t.date) + '</td><td><span class="xb-pl">' + face(t.id != null ? t.id : p.id) + '<span><b>' + esc(cn(t.player)) + '</b>' + (t.loan ? '<em class="xb-tag">임대</em>' : '') + (pa ? '<small class="xb-pa">' + esc(pa) + '</small>' : '') + '</span></span></td>'
      + '<td class="xb-cl">' + crest(t) + esc(t.club || '–') + '</td><td class="r">' + fee(S, t) + '</td>'
      + (x.p ? '<td class="n">' + (p.apps || 0) + '</td><td class="n">' + (p.keeper ? '–' : (p.goals || 0)) + '</td><td class="n">' + (p.keeper ? '–' : (p.assists || 0)) + '</td><td class="n">' + rt(recapRating(t,p)) + '</td>'
        : '<td class="n" colspan="4"><span class="xb-mu">' + (x.n > 1 ? '선수 기록 미확인' : t.loan ? '임대 끝 · 돌아감' : '떠났어요') + '</span></td>')
      + '<td>' + chip(x.g) + '</td></tr>';
  }
  function outRow(S, x) {
    var t = x.t, pr = '<span class="xb-mu">–</span>';
    if (!t.loan && !t.comp && t.amount > 0) pr = x.buy == null ? '<span class="xb-mu">–†</span>' : '<b class="' + (t.amount - x.buy >= 0 ? 'up' : 'dn') + '">' + (t.amount - x.buy >= 0 ? '+' : '−') + esc(money(S, Math.abs(t.amount - x.buy))) + '</b> <small>' + (x.buy > 0 ? '(산 값 ' + esc(money(S, x.buy)) + ')' : '(유스·자유 영입)') + '</small>';
    var ours = x.our ? x.our.a + '경기 ' + x.our.g + '골 ' + rt(x.our.r) : '<span class="xb-mu">–</span>';
    var now = t.apps != null && (t.nowClub || t.club) ? t.apps + '경기 ' + (t.goals || 0) + '골 ' + rt(t.apps > 0 ? t.rating : null) : '<span class="xb-mu">–</span>';
    return '<tr><td class="xb-dt">' + day(t.date) + '</td><td><span class="xb-pl"><span><b>' + esc(cn(t.player)) + '</b>' + (t.loan ? '<em class="xb-tag">임대</em>' : '') + '</span></span></td>'
      + '<td class="xb-cl">' + crest(t) + esc(t.club || '–') + '</td><td class="r">' + fee(S, t) + '</td><td class="r xb-pr">' + pr + '</td>' + (x.noOur ? '' : '<td>' + ours + '</td>') + '<td>' + now + '</td></tr>';
  }
  function groupRows(S, L, side, cols) {
    var out = [];
    (slash(S) ? ['s', 'w'] : ['w', 's']).forEach(function (w) {   // K리그-type seasons open with the winter/spring window
      var l = L.filter(function (x) { return x.w === w; }); if (!l.length) return;
      var tot = l.reduce(function (s, x) { return s + (x.t.loan ? 0 : +x.t.amount || 0); }, 0);
      out.push({ head: true, html: '<tr class="xb-wh"><td colspan="' + cols + '"><b>' + winName(S, w) + '</b><span>' + l.length + '명' + (tot > 0 ? ' · ' + esc(money(S, tot)) : '') + '</span></td></tr>' });
      l.forEach(function (x) { out.push({ html: side === 'in' ? inRow(S, x) : outRow(S, x) }); });
    });
    return out;
  }
  function feeTh(mx) { return '<th class="c4 r">' + (mx ? '이적료 (최대*)' : '이적료') + '</th>'; }
  var IN_HEAD = '<thead><tr><th class="c1">날짜</th><th class="c2">선수</th><th class="c3">이전 구단</th>' + '{FEE}' + '<th class="n">경기</th><th class="n">골</th><th class="n">도움</th><th class="n c8">평점</th><th>평가</th></tr></thead>';
  // 우리 팀에서 is left out when no sold player has per-game lines (a first season with 야고비): an empty column helps nobody
  function outHead(B) { return '<thead><tr><th class="c1">날짜</th><th class="c2">선수</th><th class="c3">새 구단</th>' + feeTh(B.recMax) + '<th class="c5 r">남긴 돈</th>' + (B.anyOur ? '<th>우리 팀에서</th>' : '') + '<th>새 팀에서</th></tr></thead>'; }
  function h4(S, side, B, n) {
    var tot = side === 'in' ? B.paid : B.rec, mx = side === 'in' ? B.paidMax : B.recMax;
    return '<h4 class="xb-h4 ' + side + '">' + (side === 'in' ? '영입' : '방출') + ' <b>' + n + '</b><span>' + (tot > 0 ? '총 ' + esc(money(S, tot)) : '이적료 없음') + (mx ? ' · 최대 ' + esc(money(S, mx)) + '*' : '') + '</span></h4>';
  }
  function foot(sides, B) {
    var t = [];
    if (B.paidMax || B.recMax) t.push('* 최대 = 출전·우승 같은 추가 조항을 다 채웠을 때 금액 (FM 이적 화면의 괄호 값)');
    if (sides.indexOf('out') >= 0) t.push('남긴 돈 = 판 값 − 우리가 산 값', '† 우리 구단의 영입가 미확인');
    t.push('경기·골·평점은 모든 대회');
    return '<p class="xb-fn">' + t.join(' · ') + '</p>';
  }
  function table(S, side, rows, B) { return '<table class="xb-t ' + side + '">' + (side === 'in' ? IN_HEAD.replace('{FEE}', feeTh(B.paidMax)) : outHead(B)) + '<tbody>' + rows.map(function (r) { return r.html; }).join('') + '</tbody></table>'; }

  // The whole ledger (screen and one-image save).
  function ledger(S, mode, B) {
    B = B || build(S);
    var head = '<div class="xb-lh"><div><h3>이적 장부</h3><span>' + esc((S.club || '') + ' · ' + (S.season || '') + ' 시즌 · 영입 ' + B.ins.length + '명 · 방출 ' + B.outs.length + '명') + '</span></div>'
      + (mode === 'shot' ? '<b class="xb-wm">야고비 시즌 결산 · ' + esc(String(S.gameDate || '').slice(0, 10).replace(/-/g, '.')) + '</b>'
        : '<div class="xb-seg" role="group" aria-label="이적시장 고르기"><button type="button" class="on" data-xbwin="all">전부</button><button type="button" data-xbwin="s">☀️ 여름</button><button type="button" data-xbwin="w">❄️ 겨울</button></div><button type="button" class="primary xb-save" data-xbsave="1" title="영입·방출 전부를 1280 폭 이미지 한 장으로 저장해요">📷 장부 한 장으로 저장</button>') + '</div>';
    var ks = mode === 'shot' ? kstrip(S, B) : '';
    var body = (B.ins.length ? h4(S, 'in', B, B.ins.length) + table(S, 'in', groupRows(S, B.ins, 'in', 9), B) : '<h4 class="xb-h4 in">영입 <b>0</b><span>이번 시즌 영입이 없어요</span></h4>')
      + (B.outs.length ? h4(S, 'out', B, B.outs.length) + table(S, 'out', groupRows(S, B.outs, 'out', B.anyOur ? 7 : 6), B) : '<h4 class="xb-h4 out">방출 <b>0</b><span>이번 시즌 방출이 없어요</span></h4>');
    return '<div class="card xb-ledger' + (mode === 'shot' ? ' shot' : '') + '">' + head + ks + body + foot(['in', 'out'], B) + '</div>';
  }
  function verdict(S) {
    var rows = []; try { rows = X.gradeSignings(S) || []; } catch (e) { rows = []; }
    var j = rows.filter(function (x) { return x.key !== 'wait' && x.key !== 'gone'; }), avg = j.length ? j.reduce(function (s, x) { return s + x.score; }, 0) / j.length : null;
    var g = avg == null ? ['–', '아직 평가 전'] : avg >= 4 ? ['S', '이적시장의 신'] : avg >= 3 ? ['A', '협상의 달인'] : avg >= 2 ? ['B', '무난한 단장'] : avg >= 1 ? ['C', '반반 단장'] : avg >= 0 ? ['D', '영수증 확인 필요'] : ['F', '이적시장 흑역사'];
    var ok = j.filter(function (x) { return band(x) === 'ok'; }).length, bad = j.filter(function (x) { return band(x) === 'bad'; }).length;
    return { g: g, sub: j.length ? '성공 ' + ok + ' · 본전 ' + (j.length - ok - bad) + ' · 실패 ' + bad : '4경기 이상 뛴 영입부터 평가' };
  }
  function kstrip(S, B) {
    var v = verdict(S), best = bestBuy(S, B), net = B.paid - B.rec;
    return '<div class="xb-ks"><div><small>영입 ' + B.ins.length + '명</small><b>' + esc(money(S, B.paid) || '0') + '</b></div><div><small>방출 ' + B.outs.length + '명</small><b>' + esc(money(S, B.rec) || '0') + '</b></div>'
      + '<div><small>이적 수지</small><b class="' + (net > 0 ? 'dn' : net < 0 ? 'up' : '') + '">' + (net > 0 ? '−' : net < 0 ? '+' : '') + esc(money(S, Math.abs(net)) || '0') + '</b></div>'
      + '<div><small>단장 평가</small><b>' + esc(v.g[0] + ' · ' + v.g[1]) + '</b></div>' + (best ? '<div><small>최고의 한 수</small><b>' + esc(cn(best.x.t.player)) + '</b></div>' : '') + '</div>';
  }

  // ── 최고의 한 수: the signing who gave most for his fee (5+ games), and what changed with him in the side ──
  function bestBuy(S, B) {
    var c = B.ins.filter(function (x) { return x.p && (x.p.apps || 0) >= 5 && x.p.rating; }), top = null;
    c.forEach(function (x) {
      var fee = x.t.loan || !(x.t.amount > 0) ? 0 : x.t.amount, all = Math.max(1, B.paid);
      // rating above an ordinary 6.8, weighted by games, and cheaper is better (a free hit beats a dear one of the same level)
      var s = (x.p.rating - 6.8) * Math.min(1, (x.p.apps || 0) / 20) * 10 - (fee / all) * 2 + (x.g && x.g.score > 0 ? x.g.score * 0.4 : 0);
      if (!top || s > top.s) top = { x: x, s: s };
    });
    return top && top.s > 0.5 ? top : null;
  }
  // Goals per game with and without him (his games vs the season's games before he arrived). Defenders and keepers: conceded;
  // others: scored. Shown only with 5+ games on each side.
  function effect(S, B, x) {
    var t = x.t, p = x.p || {}, from = String(t.date || '');
    var def = p.keeper || /^(GK|D|DC|DL|DR|WB|CB|LB|RB|SW)/.test(String(p.pos || '').toUpperCase());
    var w = [], o = [];
    B.G.forEach(function (g) {
      var in_ = (g.ps || []).some(function (q) { return same(t,q) && (p.id == null || q.id == null || String(p.id) === String(q.id)); });
      if (in_) w.push(g); else if (String(g.date) < from) o.push(g);
    });
    if (w.length < 5 || o.length < 5) return null;
    var k = def ? 'ga' : 'gf', avg = function (L) { return L.reduce(function (s, g) { return s + (+g[k] || 0); }, 0) / L.length; }, a = avg(o), b = avg(w);
    var better = def ? b < a : b > a; if (!better || Math.abs(a - b) < 0.15) return null;
    return { def: def, before: a, with_: b, nb: o.length, nw: w.length };
  }
  function spot(S, B) {
    var top = bestBuy(S, B); if (!top) return '';
    var x = top.x, t = x.t, p = x.p, E = effect(S, B, x), rank = (S.squad || []).filter(function (q) { return q.rating && (q.apps || 0) >= 5 && q.rating > p.rating; }).length + 1;
    var bars = '';
    if (E) {
      var mx = Math.max(E.before, E.with_, 0.1), pc = function (v) { return Math.round(v * 100 / mx); }, dlt = Math.abs(E.before - E.with_);
      bars = '<div class="xb-eff"><small>합류 효과 · 경기당 ' + (E.def ? '실점 (낮을수록 좋아요)' : '득점 (높을수록 좋아요)') + '</small>'
        + '<div class="xb-br"><span>오기 전 ' + E.nb + '경기</span><i><u style="width:' + pc(E.before) + '%"></u></i><b>' + num(E.before, 2) + '</b></div>'
        + '<div class="xb-br g"><span>뛴 ' + E.nw + '경기</span><i><u style="width:' + pc(E.with_) + '%"></u></i><b>' + num(E.with_, 2) + ' <em>' + (E.def ? '▼' : '▲') + num(dlt, 2) + '</em></b></div>'
        + '<p>' + esc(X.lastName(t.player)) + (E.def ? '이(가) 뛴 경기에서 실점이 경기당 ' : '이(가) 뛴 경기에서 득점이 경기당 ') + num(dlt, 1) + '골 ' + (E.def ? '줄었어요.' : '늘었어요.') + '</p></div>';
    }
    return '<div class="card xb-spot"><span class="xb-kick">💎 이번 시즌 최고의 한 수</span><div class="xb-sb">' + face(t.id != null ? t.id : p.id).replace('xb-fc', 'xb-fcL')
      + '<div class="xb-si"><b>' + esc(cn(t.player)) + '</b><span>' + esc([X.posName(p.pos), p.age ? p.age + '세' : '', day(t.date) + ' ' + (t.club ? t.club + '에서' : '')].filter(Boolean).join(' · ')) + '</span>'
      + '<div class="xb-sn"><div><small>이적료</small><b>' + (t.loan ? '임대' : t.amount > 0 ? esc(t.fee || money(S, t.amount)) : '자유') + '</b>' + (t.maxFee > t.amount ? '<em>최대 ' + esc(money(S, t.maxFee)) + '</em>' : '') + '</div>'
      + '<div><small>출전</small><b>' + (p.apps || 0) + '</b><em>경기' + (p.keeper ? '' : ' · ' + (p.goals || 0) + '골') + '</em></div><div><small>평점</small><b class="g">' + num(p.rating, 2) + '</b><em>팀 ' + rank + '위</em></div></div></div></div>' + bars + '</div>';
  }
  function oneLines(S, B, top, raw) {
    var L = [], mini = function (ic, k, n, s, cls) { return '<div class="xb-mi ' + (cls || '') + '"><i>' + ic + '</i><div><small>' + k + '</small><b>' + esc(n) + '</b><span>' + s + '</span></div></div>'; };
    var topN = top ? cn(top.x.t.player) : '';
    var loanHit = B.ins.filter(function (x) { return x.t.loan && x.p && (x.p.apps || 0) >= 5 && x.p.rating >= 6.95 && cn(x.t.player) !== topN; }).sort(function (a, b) { return b.p.rating - a.p.rating; })[0];
    if (loanHit) L.push(mini('🤝', '임대 대박', cn(loanHit.t.player), '이적료 없이 ' + loanHit.p.apps + '경기' + (loanHit.p.keeper ? '' : ' ' + (loanHit.p.goals || 0) + '골') + ' · 평점 ' + num(loanHit.p.rating, 2)));
    var sale = B.outs.filter(function (x) { return x.buy != null && x.t.amount > 0 && x.t.amount - x.buy > 0; }).sort(function (a, b) { return (b.t.amount - b.buy) - (a.t.amount - a.buy); })[0];
    if (sale) L.push(mini('💰', '가장 남긴 판매', cn(sale.t.player), esc(money(S, sale.t.amount)) + '에 팔아 +' + esc(money(S, sale.t.amount - sale.buy)) + (sale.t.apps > 0 && sale.t.rating > 0 && sale.t.rating <= 10 ? ' · 새 팀 평점 ' + num(sale.t.rating, 2) : ''), 'up'));
    var miss = B.outs.filter(function (x) { return x.our && x.our.a >= 8 && x.w === 'w'; }).sort(function (a, b) { return (b.our.r || 0) - (a.our.r || 0); })[0];
    if (miss) L.push(mini('🤔', '시즌 중에 보낸 선수', cn(miss.t.player), '우리 팀 ' + miss.our.a + '경기 ' + miss.our.g + '골 → ' + day(miss.t.date) + ' ' + esc(miss.t.club || '') + (miss.t.loan ? ' 임대' : '')));
    var flop = B.ins.filter(function (x) { return x.g && band(x.g) === 'bad' && x.t.amount > 0; }).sort(function (a, b) { return b.t.amount - a.t.amount; })[0];
    if (flop) L.push(mini('📉', '아쉬운 영입', cn(flop.t.player), esc(money(S, flop.t.amount)) + ' · ' + ((flop.p && flop.p.apps) || 0) + '경기' + (flop.p && flop.p.rating ? ' 평점 ' + num(flop.p.rating, 2) : ''), 'dn'));
    if (raw) return L;
    return L.length ? '<div class="card xb-side"><h3>한 줄로 보는 이적시장</h3>' + L.join('') + '</div>' : '';
  }

  // ── the review page (기록실 › 시즌 결산 › 이적 · 재정) ──
  function page(S, k) {
    var B = build(S), m = S.market || {}, v = verdict(S), net = B.paid - B.rec, top = bestBuy(S, B);
    var lo = B.ins.filter(function (x) { return x.t.loan; }).length, lo2 = B.outs.filter(function (x) { return x.t.loan; }).length;
    var kp = '<div class="rvx-kpis n4 xb-k">'
      + '<div class="rvx-k"><small>영입 ' + B.ins.length + '명</small><b>' + esc(money(S, B.paid) || '0') + '</b><span>' + (B.paidMax ? '최대 ' + esc(money(S, B.paidMax)) + ' · 조항 포함' : lo ? '임대 ' + lo + '명 포함' : '이적료 합계') + '</span></div>'
      + '<div class="rvx-k"><small>방출 ' + B.outs.length + '명</small><b>' + esc(money(S, B.rec) || '0') + '</b><span>' + (B.recMax ? '최대 ' + esc(money(S, B.recMax)) + ' · 조항 포함' : lo2 ? '임대 ' + lo2 + '명 포함' : '이적료 합계') + '</span></div>'
      + '<div class="rvx-k"><small>이적 수지</small><b class="' + (net > 0 ? 'dn' : net < 0 ? 'up' : '') + '">' + (net > 0 ? '−' : net < 0 ? '+' : '') + esc(money(S, Math.abs(net)) || '0') + '</b><span>' + (net > 0 ? '쓴 돈이 더 많음' : net < 0 ? '번 돈이 더 많음' : '쓴 돈 = 번 돈') + (m.wages ? ' · 주급 ' + esc(m.wages) : '') + '</span></div>'
      + '<div class="rvx-k"><small>단장 평가</small><b>' + esc(v.g[0]) + ' <em>' + esc(v.g[1]) + '</em></b><span>' + esc(v.sub) + '</span></div></div>';
    var sp = spot(S, B), L = oneLines(S, B, top, true), sd = '';
    // no 합류 효과 bars (no per-game lines) and two lines or fewer: one card, not a half-empty pair
    if (sp && !/xb-eff/.test(sp) && L.length <= 2) { if (L.length) sp = sp.replace(/<\/div>$/, '<div class="xb-in">' + L.join('') + '</div></div>'); }
    else sd = L.length ? '<div class="card xb-side"><h3>한 줄로 보는 이적시장</h3>' + L.join('') + '</div>' : '';
    var row = sp || sd ? '<div class="xb-row' + (sp && sd ? '' : ' one') + '">' + sp + sd + '</div>' : '';
    var cards = ''; try { cards = X.signingReportCard(S) || ''; } catch (e) { cards = ''; }
    return kp + ledger(S, 'page', B) + row
      + (cards ? '<details class="card xb-more"><summary>🧾 영입 성적표 카드로 자세히 <small>' + B.ins.length + '명 · 등급 · 한 줄 평</small></summary><div class="xb-more-b">' + cards + '</div></details>' : '');
  }

  // ── recap image pages: 영입 and 방출 each on their own page(s) ──
  function pages(S) {
    var B = build(S), P = [];
    [['in', B.ins, 9, '영입'], ['out', B.outs, B.anyOur ? 7 : 6, '방출']].forEach(function (z) {
      var side = z[0], rows = groupRows(S, z[1], side, z[2]);
      if (!rows.length) { if (side === 'out' && !P.length) P.push(['이적시장', '<div class="rc-body xb-rcp">' + kstrip(S, B) + '<p class="rc-none">이번 시즌 영입도 방출도 아직 없어요.</p></div>', 'transfer']); return; }   // an empty side gets no page of its own
      // even pages: 14 rows → 7 + 7, not 12 + 2 (the first 영입 page also carries the money strip)
      var first = side === 'in' ? PER_PAGE - 2 : PER_PAGE, nP = rows.length <= first ? 1 : 1 + Math.ceil((rows.length - first) / PER_PAGE), even = Math.ceil((rows.length + (nP - 1) + (side === 'in' ? 2 : 0)) / nP);   // + the window line repeated at the top of each later page
      var chunks = [], cur = [], cap = function () { return Math.min(side === 'in' && !chunks.length ? first : PER_PAGE, side === 'in' && !chunks.length ? even - 2 : even); };
      rows.forEach(function (r, i) {
        if (cur.length >= cap() || (r.head && cur.length >= cap() - 1)) { chunks.push(cur); cur = []; }
        if (!cur.length && !r.head) { for (var j = i - 1; j >= 0; j--) if (rows[j].head) { cur.push({ head: true, html: rows[j].html.replace('</span></td>', ' · 이어서</span></td>') }); break; } }
        cur.push(r);
      });
      if (cur.length) chunks.push(cur);
      chunks.forEach(function (c, i) {
        var nm = z[3] + ' · ' + z[1].length + '명' + (chunks.length > 1 ? ' (' + (i + 1) + '/' + chunks.length + ')' : '');
        P.push([nm, '<div class="rc-body xb-rcp">' + (side === 'in' && !i ? kstrip(S, B) : '') + h4(S, side, B, z[1].length) + table(S, side, c, B) + (i === chunks.length - 1 ? foot([side], B) : '') + '</div>', 'transfer']);
      });
    });
    return P;
  }

  // ── saving the ledger as one picture (same SVG → canvas way as the recap pages) ──
  function saveLedger(S, btn) {
    if (!btn || btn.xbBusy) return; btn.xbBusy = true;
    var holder = document.createElement('div'); holder.style.cssText = 'position:fixed;left:-99999px;top:0;width:1280px';
    holder.innerHTML = '<div class="xb-shot">' + ledger(S, 'shot') + '</div>'; document.body.appendChild(holder);
    var el = holder.firstChild, n = (btn.xbN = (btn.xbN || 0) + 1), say = function (t, end) { btn.textContent = t; if (end) { btn.xbBusy = false; setTimeout(function () { if (btn.xbN === n) btn.textContent = '📷 장부 한 장으로 저장'; }, 6000); } };
    say('이미지를 만드는 중…');
    X.rcLoadImages(el, function () {
      X.pngOf(el, css() + X.baseCss() + '.xb-shot{min-height:' + el.offsetHeight + 'px}', function (blob) {
        holder.remove(); if (!blob) return say('저장하지 못했어요', true);
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Yagobi_리캡_' + String(S.club || 'club').replace(/[\\/:*?"<>|]/g, '') + '_' + String(S.season || '').replace('/', '-') + '_이적장부.png';   // 야고비 창: lands in the season's 리캡 folder
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
        say(window.__yagobiShell ? '✅ 다운로드 › 리캡 폴더에 저장' : '✅ 다운로드 폴더에 저장했어요', true);
      });
    });
  }

  var CSS_ON = false;
  function css() {
    return '.xb-k .rvx-k b.dn,.xb-t .dn,.xb-ks .dn{color:#ff7a6b}.xb-k .rvx-k b.up,.xb-t .up,.xb-ks .up{color:#5fd38a}.xb-k .rvx-k b em{font-style:normal;font-size:14px;color:var(--muted);margin-left:6px}'
      + '.xb-ledger{padding:14px 16px;margin-bottom:12px}.xb-lh{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:4px}.xb-lh>div:first-child{flex:1;min-width:240px}.xb-lh h3{margin:0;font-size:17px;display:inline}.xb-lh span{color:var(--muted);font-size:13px;margin-left:8px}'
      + '.xb-seg{display:flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.xb-seg button{background:none;border:0;color:var(--muted);padding:5px 10px;font:inherit;font-size:12.5px;cursor:pointer}.xb-seg .on{background:rgba(127,127,127,.18);color:var(--ink);font-weight:800}.xb-wm{font-size:12px;color:var(--muted)}'
      + '.xb-h4{display:flex;align-items:baseline;gap:8px;margin:14px 0 4px;font-size:15px}.xb-h4 b{font-size:15px}.xb-h4 span{color:var(--muted);font-size:12.5px;font-weight:600}.xb-h4.in:before{content:"⬇";color:#5fd38a}.xb-h4.out:before{content:"⬆";color:#ff7a6b}'
      + '.xb-t{width:100%;border-collapse:collapse;font-size:13.5px;table-layout:fixed}.xb-t th{text-align:left;color:var(--muted);font-weight:700;font-size:11.5px;padding:6px 8px;border-bottom:1px solid var(--line)}'
      + '.xb-t td{padding:6px 8px;border-bottom:1px solid rgba(127,127,127,.12);vertical-align:middle;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.xb-t tbody tr:nth-child(even):not(.xb-wh){background:rgba(127,127,127,.06)}'
      + '.xb-t .c1{width:72px}.xb-t .c2{width:200px}.xb-t .c3{width:190px}.xb-t .c4{width:170px}.xb-t.in .n{width:46px}.xb-t.in .c8{width:64px}.xb-t.out .c2{width:150px}.xb-t.out .c3{width:120px}.xb-t.out .c4{width:130px}.xb-t.out .c5{width:140px}.xb-pr small{display:block;line-height:1.2}'
      + '.xb-t .n{text-align:center}.xb-t .r{text-align:right}.xb-dt{color:var(--muted)}.xb-wh td{background:rgba(127,127,127,.12);padding:5px 8px;font-size:12.5px}.xb-wh span{color:var(--muted);margin-left:8px}'
      + '.xb-pl{display:inline-flex;align-items:center;gap:8px;max-width:100%}.xb-pl>span{display:inline-block;line-height:1.25;overflow:hidden;text-overflow:ellipsis}.xb-pl b{font-weight:800}.xb-pa{display:block;color:var(--muted);font-size:11.5px;font-weight:600}'
      + '.xb-fc,.xb-fc0{display:inline-block;flex:none;width:26px;height:26px;border-radius:50%;background:rgba(127,127,127,.2) center/cover no-repeat}.xb-t .rc-lg{display:inline-block;width:18px;height:18px;vertical-align:-4px;margin-right:6px;background:center/contain no-repeat}.xb-t .xb-fc{width:26px;height:26px;margin:0;background-size:cover}.xb-cr0{display:inline-block;width:18px;margin-right:6px}'
      + '.xb-t td b{font-weight:800}.xb-t td small{color:var(--muted);font-size:11.5px}.xb-mu{color:var(--muted)}.xb-tag{font-style:normal;font-size:10.5px;font-weight:800;padding:1px 5px;border-radius:4px;background:rgba(120,170,255,.16);color:#7fa8f0;margin-left:5px}'
      + '.xb-rt{text-decoration:none;font-weight:800;padding:1px 6px;border-radius:4px;font-size:12.5px}.xb-rt.g{background:rgba(95,211,138,.18);color:#3fbf73}.xb-rt.o{background:rgba(255,190,70,.16);color:#d99a1e}.xb-rt.b{background:rgba(127,127,127,.15)}'
      + '.xb-sg{text-decoration:none;font-size:12px;font-weight:800;padding:2px 7px;border-radius:10px;background:rgba(127,127,127,.14)}.xb-sg.a{color:#3fbf73}.xb-sg.b{color:#5f93e6}.xb-sg.e{color:#e06a5c}.xb-sg.w{color:var(--muted)}'
      + '.xb-fn{margin:10px 0 0;color:var(--muted);font-size:12px;white-space:normal}'
      + '.xb-ks{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:10px 0 4px}.xb-ks div{background:rgba(127,127,127,.1);border-radius:8px;padding:7px 12px}.xb-ks small{display:block;color:var(--muted);font-size:12px}.xb-ks b{font-size:18px;font-weight:900}'
      + '.xb-row{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:12px;margin-bottom:12px;align-items:start}.xb-row.one{grid-template-columns:minmax(0,1fr)}.xb-spot,.xb-side{margin:0;padding:14px 16px}'
      + '.xb-kick{font-size:12.5px;font-weight:800;color:var(--accent);letter-spacing:.02em}.xb-sb{display:flex;gap:14px;align-items:center;margin:8px 0 10px}.xb-fcL,.xb-spot .rc-lg.xb-fcL{display:inline-block;flex:none;width:64px;height:64px;margin:0;border-radius:50%;background:rgba(127,127,127,.2) center/cover no-repeat}'
      + '.xb-si>b{font-size:20px;font-weight:900;display:block}.xb-si>span{color:var(--muted);font-size:13px}.xb-sn{display:flex;gap:22px;margin-top:8px;flex-wrap:wrap}.xb-sn small{display:block;color:var(--muted);font-size:11.5px}.xb-sn b{font-size:20px;font-weight:900}.xb-sn b.g{color:#3fbf73}.xb-sn em{font-style:normal;color:var(--muted);font-size:12px;margin-left:4px}'
      + '.xb-eff{border-top:1px solid var(--line);padding-top:10px}.xb-eff>small{color:var(--muted);font-size:12px;font-weight:700}.xb-br{display:grid;grid-template-columns:110px 1fr 100px;gap:10px;align-items:center;margin-top:6px;font-size:13px}.xb-br span{color:var(--muted)}'
      + '.xb-br i{height:10px;background:rgba(127,127,127,.15);border-radius:5px;overflow:hidden}.xb-br u{display:block;height:100%;background:#8a8f99}.xb-br.g u{background:#3fbf73}.xb-br b{text-align:right}.xb-br b em{font-style:normal;font-size:11.5px;color:#3fbf73;margin-left:4px}.xb-eff p{margin:8px 0 0;font-size:13px}'
      + '.xb-in{margin-top:8px;border-top:1px solid var(--line)}.xb-side h3{margin:0 0 8px;font-size:15px}.xb-mi{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--line)}.xb-mi:first-of-type{border-top:0}.xb-mi i{font-style:normal;font-size:18px;width:24px;text-align:center}'
      + '.xb-mi small{display:block;color:var(--muted);font-size:11.5px}.xb-mi b{font-size:14.5px}.xb-mi span{display:block;font-size:12.5px;color:var(--muted)}.xb-mi.up b{color:#3fbf73}.xb-mi.dn b{color:#e06a5c}'
      + '.xb-more{padding:10px 16px;margin-top:10px}.xb-more summary{cursor:pointer;font-weight:800}.xb-more summary small{color:var(--muted);font-weight:600;margin-left:8px}.xb-more-b{margin-top:10px}'
      + '.xb-ledger.f-s tr[data-w="w"],.xb-ledger.f-w tr[data-w="s"]{display:none}'
      // the one-picture save: fixed dark colours (no page variables inside the picture)
      + '.xb-shot{width:1280px;box-sizing:border-box;padding:16px;background:#14171c;color:#e9ecf1;font-family:Pretendard,"Malgun Gothic",sans-serif;--muted:#9aa3ad;--line:#2b3138;--ink:#fff;--accent:#e9b44c}.xb-shot .xb-ledger{background:#1b1f25;border:1px solid #2b3138;border-radius:12px;margin:0}'
      // image pages
      + '.xb-rcp{display:block;padding:4px 0 0;--muted:var(--mut);--accent:var(--ct)}.xb-rcp .xb-ks{margin:0 0 12px}.xb-rcp .xb-ks div{background:var(--panel)}.xb-rcp .xb-ks small{font-size:15px}.xb-rcp .xb-ks b{font-size:24px}.xb-rcp .xb-t{font-size:20px}.xb-rcp .xb-t th{font-size:15px;padding:8px 10px}.xb-rcp .xb-t td{padding:9px 10px}.xb-rcp .xb-h4{font-size:24px;margin:0 0 8px}.xb-rcp .xb-h4 b{font-size:24px}.xb-rcp .xb-h4 span{font-size:16px}'
      + '.xb-rcp .xb-t td small,.xb-rcp .xb-pa{font-size:15px}.xb-rcp .xb-fn{font-size:15px}.xb-rcp .xb-pr small{display:inline}.xb-rcp .xb-wh td{font-size:16px}.xb-rcp .xb-rt,.xb-rcp .xb-sg{font-size:16px}.xb-rcp .xb-fc{width:30px;height:30px}.xb-rcp .rc-lg{width:22px;height:22px}'
      + '.xb-rcp .xb-t .c1{width:122px}.xb-rcp .xb-t .c2{width:340px}.xb-rcp .xb-t .c3{width:250px}.xb-rcp .xb-pa{display:inline;margin-left:8px}.xb-rcp .xb-pl>span{white-space:nowrap}.xb-rcp .xb-t td{padding:7px 10px}.xb-rcp .xb-t .xb-fc{width:30px;height:30px}.xb-rcp .xb-t .c4{width:200px}.xb-rcp .xb-t.in .n{width:66px}.xb-rcp .xb-t.in .c8{width:90px}.xb-rcp .xb-t.out .c2{width:230px}.xb-rcp .xb-t.out .c3{width:190px}.xb-rcp .xb-t.out .c4{width:210px}.xb-rcp .xb-t.out .c5{width:270px}'
      + '@media (max-width:1200px){.xb-row{grid-template-columns:minmax(0,1fr)}}';
  }
  function ensureCss() { if (CSS_ON) return; CSS_ON = true; var s = document.createElement('style'); s.id = 'xb-css'; s.textContent = css() + '#view-review .xb-ledger :is(th,small,.xb-tag,.xb-pa){font-size:12px}#view-review .xb-ledger :is(.xb-pl>span,.xb-cl){white-space:normal;overflow-wrap:anywhere}'; document.head.appendChild(s); }

  // window filter (전부 · 여름 · 겨울): rows carry their window; headers too
  function wire(root) {
    if (!root || root.xbWired) return; root.xbWired = true;
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-xbwin]');
      if (b) { var L = b.closest('.xb-ledger'), w = b.getAttribute('data-xbwin'); if (!L) return; L.classList.remove('f-s', 'f-w'); if (w !== 'all') L.classList.add('f-' + w); [].forEach.call(L.querySelectorAll('[data-xbwin]'), function (x) { x.classList.toggle('on', x === b); }); return; }
      if ((b = e.target.closest('[data-xbsave]'))) { var S = root.xbS; if (S) saveLedger(S, b); }
    });
  }
  // rows know their window for the filter
  var _gr = groupRows; groupRows = function (S, L, side, cols) { var cur = 's'; return _gr(S, L, side, cols).map(function (r) { if (r.head) cur = /❄️/.test(r.html) ? 'w' : 's'; r.html = r.html.replace('<tr', '<tr data-w="' + cur + '"'); return r; }); };

  Y.mods = Y.mods || {};
  Y.mods.xbook = {
    page: function (S, root, k) { ensureCss(); if (root) { root.xbS = S; wire(root); } return page(S, k); },
    pages: function (S) { ensureCss(); return pages(S); },
    ledger: function (S) { ensureCss(); return ledger(S, 'page'); },
    css: css, build: build, recapRating: recapRating
  };
})();
