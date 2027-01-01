/* Yagobi 📤 커뮤니티에 올리기 (recappost-v1, 6.0.1 · jacob 12-07 "원터치로 바로 다운받아서 올릴 수 있게")
   The season in four portrait pictures the way community season posts look (결과 → 올해의 선수들 → 선수 스탯 ×2),
   a one-line summary and a post body to copy. Loaded only when the button is pressed; the previews are drawn small,
   one at a time, and the full-size picture is drawn only for a copy or a save and dropped right after.
   No crests, faces or official logos; CA/PA and the manager's name are never drawn. AI판: the AI only rewrites the words
   from a fact list with number placeholders; any digit in its answer keeps the built-in sentence. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, num = Y.num || function (v, n) { return (+v || 0).toFixed(n || 0); };
  var FONT = 'YgLatin,"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  var W = 1080, H = 1350, PREV = 0.3;
  var C = { bg: '#0d1424', card: '#172238', card2: '#1d2a44', ink: '#eef2fa', sub: '#a9b5cc', dim: '#7d8aa5', line: '#2a3858', win: '#34c98a', draw: '#9aa6bd', loss: '#f06464', gold: '#ffcf4a' };
  var ST = null;   // the open window: { d, el, pick: [id3, id4], ai }

  // ── facts ──
  function cn(n) { return Y.cleanName ? Y.cleanName(n || '') : String(n || ''); }
  function ln(n) { return Y.lastName ? Y.lastName(n) : cn(n).split(' ').pop(); }
  function grade(r) { return r && Y.seasonGrade ? Y.seasonGrade(r) : r && Y.rateGrade ? Y.rateGrade(r) : '–'; }
  function season(d) { return String(d.season || '').replace('/', '-'); }
  function games(d) { var g = []; try { g = (Y.seasonGames(d) || []).filter(function (x) { return x && /^[WDL]$/.test(x.res) && x.date; }); } catch (e) { g = []; } return g.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }); }
  function zoneKo(z) { z = String(z || ''); return /champ/.test(z) ? '우승' : /promo/.test(z) ? '승격' : /playoff/.test(z) ? 'PO' : /euro/.test(z) ? '유럽' : /releg|down/.test(z) ? '강등' : ''; }
  function posCode(p) { return Y.posName ? Y.posName(p.pos) || '' : String(p.pos || ''); }
  function posKo(p) { const pos = p.pos || p.poss; return pos ? Y.fm642 ? Y.fm642(pos) : posCode(p) : p.keeper ? 'GK' : '포지션 미상'; }
  function grp(p) {
    if (p.keeper) return 'G';
    const pos = p.pos || p.poss;
    // Use the same order as the FM position labels. Missing roles are never strikers.
    const group = 'GDDDDDMMMMAMAA'[Y.fmRank642(pos)];
    return group || ({ SW: 'D', AM: 'M', FW: 'A', CF: 'A' })[String(pos || '').trim().toUpperCase()] || 'X';
  }
  const known = Number.isFinite;
  const withUnit = (n,unit) => known(n) ? n+unit : '';
  const wdl = r => [withUnit(r.won,'승'),withUnit(r.drawn,'무'),withUnit(r.lost,'패')].filter(Boolean).join(' ');
  const attack = s => [withUnit(s.goalsFor,'득'),withUnit(s.goalsAgainst,'실')].filter(Boolean).join(' ');
  const leagueLine = (d,s,details) => [(d.division || '리그') + (s.position>0?' '+s.position+'위':''), wdl(s), details && attack(s), known(s.points)?'승점 '+s.points:''].filter(Boolean).join(' · ');
  const breakdown = p => known(p.starts) && known(p.apps) && p.starts>=0 && p.starts<=p.apps;
  const apps = p => breakdown(p) ? p.starts+'('+(p.apps-p.starts)+')' : withUnit(p.apps,'경기');
  const namedDeal = t => t && t.player;
  const feeLabel = (t,d) => t.loan ? '임대' : t.free ? '자유' : t.fee || (t.amount>0 && Y.xb?.moneyRaw ? Y.xb.moneyRaw(d,t.amount) : '비공개');
  function facts(d) {
    var s = d.status || {}, sq = (d.squad || []).filter(function (p) { return p && p.name && !p.loanedOut; }), r = d.records || {};
    var minApps = Math.max(3, Math.round((s.played || 0) * 0.3));
    var rated = sq.filter(function (p) { return p.rating && (p.apps || 0) >= minApps; }).sort(window.YG.byRate || function (a, b) { return b.rating - a.rating; });
    var by = function (k) { return sq.filter(function (p) { return (p[k] || 0) > 0; }).sort(function (a, b) { return (b[k] || 0) - (a[k] || 0) || (b.rating || 0) - (a.rating || 0); })[0] || null; };
    var mvp = Y.seasonMvpOf ? Y.seasonMvpOf(d, rated[0]) : rated[0] || null, topG = by('goals'), topA = by('assists');
    var young = rated.filter(function (p) { return p.age && p.age <= 21; })[0] || null, iron = by('minutes');
    var G = games(d), j = d.clubJoined && d.clubJoinSea ? String(d.clubJoined).slice(0, 10) : '';
    var wdl = { W: 0, D: 0, L: 0 }; G.forEach(function (g) { wdl[g.res] = (wdl[g.res] || 0) + 1; });
    return { s: s, sq: sq, r: r, rated: rated, mvp: mvp, topG: topG, topA: topA, young: young, iron: iron, G: G, joined: j, wdl: wdl, done: !!d.seasonComplete };
  }
  // The four people of the season: one card each, the same player only once where another fits.
  function people(F) {
    var used = {}, out = [], add = function (lab, p, big, unit) { if (!p) return; out.push({ lab: lab, p: p, big: big, unit: unit }); used[cn(p.name)] = 1; };
    add('올해의 선수', F.mvp, F.mvp ? num(F.mvp.rating, 2) : '', '평점');
    add('득점왕', F.topG, F.topG ? F.topG.goals : '', '골');
    add('도움왕', F.topA, F.topA ? F.topA.assists : '', '도움');
    var y = F.young && !used[cn(F.young.name)] ? F.young : null;
    if (y) add('영플레이어', y, num(y.rating, 2), '평점 · ' + y.age + '세');
    else if (F.iron) add('철인', F.iron, Math.round(F.iron.minutes), '분 출전');
    return out.slice(0, 4);
  }
  function defaultPicks(F) {
    var a = F.mvp || F.topG || F.rated[0], b = [F.topG, F.topA, F.rated[1], F.rated[2]].filter(function (p) { return p && (!a || cn(p.name) !== cn(a.name)); })[0];
    return [a ? cn(a.name) : '', b ? cn(b.name) : ''];
  }
  function playerOf(F, name) { return F.sq.filter(function (p) { return cn(p.name) === name; })[0] || null; }
  function headline(d, F) {
    var s = F.s, pos = s.position, size = s.size || d.table?.length, z = '';
    (d.table || []).forEach(function (t) { if (t && t.mine) z = zoneKo(t.zone); });
    if (F.joined && F.G.length) return [ymdKo(F.joined) + '에 맡아서, ' + (z === '강등' ? '버티지 못했다' : z ? z : pos ? pos + '위' : '시즌 끝'), ymdKo(F.joined) + ' 부임 → ' + F.G.length + '경기 ' + F.wdl.W + '승 ' + F.wdl.D + '무 ' + F.wdl.L + '패 → ' + (pos || '–') + '위'];
    var h = pos === 1 && F.done ? '맨 위에서 끝낸 시즌' : z === '승격' ? '승격의 시즌' : z === '강등' ? '버티지 못한 시즌' : z === 'PO' ? '플레이오프까지' : pos && pos <= 4 ? '상위권에서 보낸 시즌' : pos && size && pos > Y.objTarget('강등', size, d.table) ? '살아남아야 했던 시즌' : '한 시즌의 기록';
    return [h, leagueLine(d,s,false)];
  }
  function ymdKo(v) { var m = String(v || '').match(/^\d{4}-(\d\d)-(\d\d)/); return m ? (+m[1]) + '/' + (+m[2]) : ''; }
  function whenLabel(d, F) { return F.done ? (d.season || '') + ' 시즌 결산' : (d.season || '') + (known(F.s.played) ? ' · ' + F.s.played + 'R까지' : ' 시즌 진행 중'); }

  // ── canvas helpers ──
  function rr(x, c, X, Yy, w, h, r) { x.beginPath(); x.moveTo(X + r, Yy); x.arcTo(X + w, Yy, X + w, Yy + h, r); x.arcTo(X + w, Yy + h, X, Yy + h, r); x.arcTo(X, Yy + h, X, Yy, r); x.arcTo(X, Yy, X + w, Yy, r); x.closePath(); x.fillStyle = c; x.fill(); }
  function tx(x, s, X, Yy, size, wt, col, al, maxW) {
    s = String(s == null ? '' : s); x.textAlign = al || 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = col || C.ink;
    var f = size; x.font = (wt || 400) + ' ' + f + 'px ' + FONT;
    if (maxW) { while (f > 12 && x.measureText(s).width > maxW) { f -= 1; x.font = (wt || 400) + ' ' + f + 'px ' + FONT; } }
    x.fillText(s, X, Yy); return x.measureText(s).width;
  }
  function hex(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.replace(/(.)/g, '$1$1'); return /^[0-9a-f]{6}$/i.test(h) ? h : 'f28c28'; }
  function accent(d) { var h = hex(d.color), n = parseInt(h, 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255, l = (r * 299 + g * 587 + b * 114) / 1000; if (l < 80) { r = Math.round(r + (255 - r) * 0.45); g = Math.round(g + (255 - g) * 0.45); b = Math.round(b + (255 - b) * 0.45); } return 'rgb(' + r + ',' + g + ',' + b + ')'; }
  function frame(x, d, F, title, no) {
    x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
    x.fillStyle = accent(d); x.fillRect(0, 0, W, 10);
    tx(x, (cn(d.club) + ' · ' + whenLabel(d, F)).toUpperCase(), 60, 72, 24, 800, C.gold, 'left', 760);
    tx(x, no + ' / 4  ' + title, W - 60, 72, 22, 700, C.dim, 'right');
    x.fillStyle = C.line; x.fillRect(60, H - 70, W - 120, 2);
    tx(x, (d.gameDate ? String(d.gameDate).slice(0, 10).replace(/-/g, '.') + ' 기준' : '') + (F.joined ? ' · 부임 뒤 기록은 야고비가 본 경기' : ''), 60, H - 32, 20, 500, C.dim);
    tx(x, 'Made with Yagobi', W - 60, H - 32, 20, 700, C.dim, 'right');
  }
  function tile(x, X, Yy, w, h, lab, big, sub, subCol) {
    rr(x, C.card, X, Yy, w, h, 18);
    tx(x, lab, X + 26, Yy + 44, 24, 600, C.sub, 'left', w - 52);
    var bw = tx(x, big, X + 24, Yy + h - 34, Math.min(92, h - 70), 900, C.ink, 'left', w - 48);
    if (sub) tx(x, sub, X + 24 + bw + 14, Yy + h - 38, 24, 800, subCol || C.win, 'left', Math.max(60, w - bw - 66));
  }

  // ── page 1: 결과 ──
  function pageResult(x, d, F) {
    frame(x, d, F, '결과', 1);
    var hl = headline(d, F), s = F.s;
    tx(x, hl[0], 60, 160, 64, 900, C.ink, 'left', W - 120);
    tx(x, hl[1], 60, 210, 28, 500, C.sub, 'left', W - 120);
    var z = ''; (d.table || []).forEach(function (t) { if (t && t.mine) z = zoneKo(t.zone); });
    var gd = known(s.goalsFor) && known(s.goalsAgainst) ? s.goalsFor - s.goalsAgainst : null;
    tile(x, 60, 240, 470, 170, (d.division || '리그') + (F.done ? ' 최종' : ' 현재'), (s.position || '–') + '위', z ? z + ' ✓' : (s.size ? s.size + '팀 중' : ''), z === '강등' ? C.loss : C.win);
    tile(x, 550, 240, 470, 170, known(s.played) ? '리그 ' + s.played + '경기 · 승점' : '리그 승점', s.points != null ? String(s.points) : '–', s.ppg != null ? '경기당 ' + num(s.ppg, 2) : '');
    if (F.joined && F.G.length) tile(x, 60, 430, 470, 170, '부임 뒤 ' + F.G.length + '경기', F.wdl.W + '승 ' + F.wdl.D + '무 ' + F.wdl.L + '패', '');
    else if (wdl(s)) tile(x, 60, 430, 470, 170, '리그 승 · 무 · 패', wdl(s), '');
    if (attack(s)) tile(x, 550, 430, 470, 170, '리그 득점 · 실점', gd == null ? attack(s) : s.goalsFor + ':' + s.goalsAgainst, gd == null ? '' : (gd > 0 ? '+' : '') + gd, gd < 0 ? C.loss : C.win);
    // table: 1st, then ours and three either side, then the bottom label
    var T = (d.table || []).filter(function (t) { return t && t.team; }).slice().sort(function (a, b) { return a.pos - b.pos; }), mi = -1;
    T.forEach(function (t, i) { if (t.mine) mi = i; });
    rr(x, C.card, 60, 620, W - 120, 420, 18);
    tx(x, '순위표 · 1위 + 우리 위아래 3팀', 86, 662, 24, 700, C.sub);
    var rows = [];
    if (T.length) {
      var lo = Math.max(0, mi - 3), hi = Math.min(T.length - 1, mi + 3); if (mi < 0) { lo = 0; hi = Math.min(T.length - 1, 6); }
      if (lo > 0) rows.push(T[0]); if (lo > 1) rows.push('gap');
      for (var i = lo; i <= hi; i++) rows.push(T[i]);
      var rel = T.filter(function (t, k) { return k > hi && /releg|down/.test(t.zone || ''); });
      if (rel.length) { rows.push('gap'); rows.push({ pos: rel[0].pos, team: rel.map(function (t) { return cn(t.team); }).join(' · '), zone: 'releg', points: '', many: 1 }); }
    }
    var yy = 700, rh = Math.min(40, Math.floor(320 / Math.max(1, rows.length)));
    tx(x, '경기', 760, yy - 4, 20, 600, C.dim, 'right'); tx(x, '득실', 860, yy - 4, 20, 600, C.dim, 'right'); tx(x, '승점', 990, yy - 4, 20, 600, C.dim, 'right');
    yy += 8;
    rows.forEach(function (t) {
      if (t === 'gap') { tx(x, '⋯', W / 2, yy + rh * 0.7, 20, 700, C.dim, 'center'); yy += rh * 0.8; return; }
      if (t.mine) rr(x, 'rgba(255,207,74,.14)', 76, yy, W - 152, rh, 8);
      var col = t.mine ? C.gold : C.ink, zk = zoneKo(t.zone);
      tx(x, t.pos, 96, yy + rh * 0.72, 26, 800, col);
      var nw = tx(x, cn(t.team), 150, yy + rh * 0.72, 26, t.mine ? 900 : 500, col, 'left', t.many ? 560 : 520);
      if (zk) { x.font = '800 18px ' + FONT; var zw = x.measureText(zk).width + 16; rr(x, zk === '강등' ? C.loss : C.win, 160 + nw, yy + rh * 0.2, zw, rh * 0.6, 6); tx(x, zk, 168 + nw, yy + rh * 0.62, 18, 800, '#0d1424'); }
      if (!t.many) { var g = known(t.gd) ? t.gd : known(t.gf) && known(t.ga) ? t.gf - t.ga : null; tx(x, t.played, 760, yy + rh * 0.72, 24, 500, C.sub, 'right'); tx(x, g == null ? '' : (g > 0 ? '+' : '') + g, 860, yy + rh * 0.72, 24, 500, C.sub, 'right'); tx(x, t.points, 990, yy + rh * 0.72, 26, 900, col, 'right'); }
      yy += rh;
    });
    if (!rows.length) tx(x, '리그 순위표를 읽으면 여기에 나와요.', 86, 720, 24, 500, C.dim);
    // results strip
    rr(x, C.card, 60, 1060, W - 120, 110, 18);
    var G = F.G.slice(-46), n = Math.max(G.length, 1), cw = Math.min(40, (W - 172) / n);
    tx(x, G.length ? (F.joined ? '부임 뒤 ' : '시즌 ') + G.length + '경기 · 초록 승 · 회색 무 · 빨강 패' : '아직 확인된 경기 기록이 없습니다.', 86, 1098, 22, 600, C.sub);
    G.forEach(function (g, k) { rr(x, g.res === 'W' ? C.win : g.res === 'L' ? C.loss : C.draw, 86 + k * cw, 1116, Math.max(3, cw - 3), 36, 3); });
    // three small records
    var h = F.r.home || {};
    [[60, '전체 대회 홈', h.played ? wdl(h) : ''], [377, '전체 대회 무실점', withUnit(F.r.cleanSheets,'경기')], [694, '전체 대회 최다 연승', withUnit(F.r.longestWin,'연승')]].forEach(function (q) {
      if (!q[2]) return;
      rr(x, C.card, q[0], 1190, 307, 70, 14); tx(x, q[1], q[0] + 22, 1234, 22, 600, C.sub, 'left', q[0] === 60 ? 90 : 163); tx(x, q[2], q[0] + 287, 1238, 30, 900, C.ink, 'right', q[0] === 60 ? 165 : 92);
    });
  }

  // ── page 2: 올해의 선수들 ──
  function pagePeople(x, d, F) {
    frame(x, d, F, '올해의 선수들', 2);
    tx(x, '올해의 선수들', 60, 160, 64, 900, C.ink);
    tx(x, (F.done ? '시즌 끝 기준' : known(F.s.played) ? F.s.played + '경기 시점' : '시즌 진행 중') + ' · 평점은 ' + Math.max(3, Math.round((F.s.played || 0) * 0.3)) + '경기 이상 뛴 선수', 60, 210, 26, 500, C.sub);
    var P = people(F);
    P.forEach(function (c, i) {
      var X = 60 + (i % 2) * 490, Yy = 250 + Math.floor(i / 2) * 520, w = 470, h = 500, p = c.p;
      rr(x, C.card, X, Yy, w, h, 22);
      x.fillStyle = accent(d); x.fillRect(X, Yy + 24, 6, 60);
      tx(x, c.lab, X + 30, Yy + 66, 30, 900, C.gold);
      tx(x, cn(p.name), X + 30, Yy + 130, 42, 900, C.ink, 'left', w - 60);
      tx(x, [posKo(p), p.age ? p.age + '세' : ''].filter(Boolean).join(' · '), X + 30, Yy + 172, 24, 500, C.sub);
      var bw = tx(x, c.big, X + 28, Yy + 310, 120, 900, C.ink, 'left', w - 160);
      tx(x, c.unit, X + 36 + bw, Yy + 306, 28, 700, C.sub, 'left', w - bw - 70);
      x.fillStyle = C.line; x.fillRect(X + 30, Yy + 350, w - 60, 2);
      tx(x, [withUnit(p.apps,'경기'), withUnit(p.goals,'골'), withUnit(p.assists,'도움')].filter(Boolean).join(' · '), X + 30, Yy + 400, 28, 700, C.ink, 'left', w - 140);
      tx(x, p.rating ? '평점 ' + num(p.rating, 2) : '', X + 30, Yy + 446, 26, 500, C.sub);
      var gr = grade(p.rating); rr(x, C.card2, X + w - 110, Yy + 382, 80, 80, 16); tx(x, gr, X + w - 70, Yy + 438, 40, 900, /^(S|A)/.test(gr) ? C.gold : /^B/.test(gr) ? C.win : C.ink, 'center');
    });
    if (!P.length) tx(x, '경기를 조금 더 치르면 올해의 선수들이 나와요.', 60, 320, 30, 600, C.sub);
  }

  // ── page 3 / 4: 선수 스탯 ──
  var TECH = ['Corners', 'Crossing', 'Dribbling', 'Finishing', 'FirstTouch', 'FreeKicks', 'Heading', 'LongShots', 'LongThrows', 'Marking', 'Passing', 'Penalties', 'PenaltyTaking', 'Tackling', 'Technique'];
  var GKA = ['AerialReach', 'CommandOfArea', 'Communication', 'Handling', 'Kicking', 'OneOnOnes', 'Punching', 'Reflexes', 'RushingOut', 'Throwing', 'FirstTouch', 'Passing'];
  var MEN = ['Aggression', 'Anticipation', 'Bravery', 'Composure', 'Concentration', 'Decisions', 'Determination', 'Flair', 'Leadership', 'Movement', 'OffTheBall', 'Positioning', 'Teamwork', 'Vision', 'WorkRate'];
  var PHY = ['Acceleration', 'Agility', 'Balance', 'JumpingReach', 'NaturalFitness', 'Pace', 'Stamina', 'Strength'];
  var KEY = { G: ['Reflexes', 'Handling', 'OneOnOnes', 'CommandOfArea'], D: ['Tackling', 'Marking', 'Positioning', 'Heading', 'Anticipation'], M: ['Passing', 'Vision', 'Decisions', 'Teamwork', 'FirstTouch'], A: ['Finishing', 'Composure', 'Dribbling', 'Movement', 'OffTheBall', 'Acceleration'] };
  function attrCol(v) { return v >= 16 ? C.win : v >= 13 ? '#9bd86b' : v >= 10 ? C.ink : v >= 7 ? '#f0b45a' : C.loss; }
  function pageStat(x, d, F, p, no) {
    frame(x, d, F, '선수 스탯', no);
    if (!p) { tx(x, '고를 선수가 없어요.', 60, 200, 34, 700, C.sub); return; }
    var lab = people(F).filter(function (c) { return cn(c.p.name) === cn(p.name); }).map(function (c) { return c.lab; }).join(' · ');
    tx(x, cn(p.name), 60, 160, 64, 900, C.ink, 'left', 760);
    tx(x, [posKo(p), p.age ? p.age + '세' : '', p.loanedIn ? '임대' : ''].filter(Boolean).join(' · ') + (lab ? '  ★ ' + lab : ''), 60, 208, 26, 600, lab ? C.gold : C.sub, 'left', 760);
    var gr = grade(p.rating); rr(x, C.card2, W - 230, 100, 170, 130, 20);
    tx(x, gr, W - 145, 190, 72, 900, /^(S|A)/.test(gr) ? C.gold : /^B/.test(gr) ? C.win : C.ink, 'center'); tx(x, '시즌 등급', W - 145, 222, 20, 600, C.sub, 'center');
    var g90 = p.minutes >= 270 && known(p.goals) && known(p.assists) ? (p.goals+p.assists)*90/p.minutes : null;
    var T6 = [['경기', apps(p), breakdown(p) ? '선발(교체)' : ''], ['골', p.goals, ''], ['도움', p.assists, ''],
      ['평점', p.rating ? num(p.rating, 2) : null, ''], ['출전 시간', known(p.minutes) ? Math.round(p.minutes) : null, '분'], ['90분당 공격포인트', known(g90) ? num(g90, 2) : null, '']].filter(t=>t[1]!=null&&t[1]!=='');
    T6.forEach(function (t, i) { var X = 60 + (i % 3) * 330, Yy = 260 + Math.floor(i / 3) * 150; rr(x, C.card, X, Yy, 310, 134, 16); tx(x, t[0], X + 22, Yy + 38, 22, 600, C.sub, 'left', 270); var bw = tx(x, t[1], X + 20, Yy + 112, 56, 900, C.ink, 'left', t[2]==='선발(교체)'?160:240); if (t[2]) tx(x, t[2], X + 28 + bw, Yy + 108, 20, 600, C.dim); });
    // attributes, three columns, with this season's ▲▼
    var a = p.attrs && typeof p.attrs === 'object' ? p.attrs : null, g = null; try { g = Y.seasonGrowth ? Y.seasonGrowth(d, p) : null; } catch (e) { g = null; }
    var ch = {}; if (g) { (g.ups || []).forEach(function (q) { ch[q[0]] = q[1]; }); (g.downs || []).forEach(function (q) { ch[q[0]] = q[1]; }); }
    var top = 580, key = {}; (KEY[grp(p)] || []).forEach(function (k) { key[k] = 1; });
    if (a && Object.keys(a).length >= 8) {
      var gk = grp(p) === 'G' && GKA.filter(function (k) { return a[k] != null; }).length >= 5, cols = [[gk ? '골키퍼' : '기술', gk ? GKA : TECH], ['정신', MEN], ['신체', PHY]];
      rr(x, C.card, 60, top, W - 120, 560, 18);
      cols.forEach(function (c, ci) {
        var X = 84 + ci * 316, yy = top + 46, list = c[1].filter(function (k) { return a[k] != null; });
        tx(x, c[0], X, yy, 24, 800, C.gold); yy += 14;
        var rh = Math.min(34, Math.floor(480 / Math.max(list.length, 8)));
        list.forEach(function (k) {
          yy += rh; var v = +a[k] || 0;
          if (key[k]) rr(x, 'rgba(255,207,74,.12)', X - 8, yy - rh + 6, 296, rh - 2, 6);
          tx(x, Y.attrKo ? Y.attrKo(k) : k, X, yy - 4, 22, key[k] ? 800 : 500, key[k] ? C.ink : C.sub, 'left', 190);
          tx(x, v, X + 248, yy - 3, 24, 900, attrCol(v), 'right');
          if (ch[k]) tx(x, (ch[k] > 0 ? '▲' : '▼') + Math.abs(ch[k]), X + 284, yy - 4, 18, 800, ch[k] > 0 ? C.win : C.loss, 'right');
        });
      });
      top += 580;
    } else {
      rr(x, C.card, 60, top, W - 120, 150, 18);
      tx(x, '능력치는 FM에서 이 선수 화면을 한 번 열면 기록돼요', 86, top + 64, 26, 700, C.sub, 'left', W - 172);
      tx(x, '그 뒤로 시즌 동안 오르고 내린 것(▲▼)도 같이 나와요', 86, top + 108, 22, 500, C.dim, 'left', W - 172);
      top += 170;
    }
    // one line: growth and the team rank
    var rk = function (k) { var L = F.sq.filter(function (q) { return (q[k] || 0) > 0; }).sort(function (u, v) { return (v[k] || 0) - (u[k] || 0); }); for (var i = 0; i < L.length; i++) if (cn(L[i].name) === cn(p.name)) return i + 1; return 0; };
    var rr0 = 0; F.rated.forEach(function (q, i) { if (!rr0 && cn(q.name) === cn(p.name)) rr0 = i + 1; });
    // team-internal ranks: always four tiles (fills the sheet when FM attributes aren't recorded yet)
    var RK = [['팀 득점', rk('goals')], ['팀 도움', rk('assists')], ['팀 평점', rr0], ['팀 출전 시간', rk('minutes')]];
    if (top < H - 260) {
      var th = a && Object.keys(a).length >= 8 ? 110 : 190, tw = (W - 120 - 3 * 20) / 4;
      tx(x, '팀 안 순위', 60, top + 30, 24, 800, C.gold); top += 46;
      RK.forEach(function (t, i) { var X = 60 + i * (tw + 20); rr(x, i === 0 || t[1] === 1 ? C.card2 : C.card, X, top, tw, th, 16); tx(x, t[0], X + 20, top + 36, 21, 600, C.sub, 'left', tw - 40);
        tx(x, t[1] ? t[1] + '위' : '–', X + 20, top + th - 26, th > 150 ? 66 : 46, 900, t[1] === 1 ? C.gold : C.ink, 'left', tw - 40); });
      top += th + 20; RK = [];
    }
    var bits = RK.filter(function (t) { return t[1] && t[1] <= 3; }).map(function (t) { return t[0] + ' ' + t[1] + '위'; });
    if (g && g.sum) bits.push('보이는 능력치 합 ' + (g.sum > 0 ? '+' : '') + g.sum + (g.full ? '' : ' (시즌 중간부터)'));
    if (bits.length && top < H - 160) { rr(x, C.card2, 60, top, W - 120, 74, 16); tx(x, bits.join(' · '), 86, top + 48, 26, 700, C.ink, 'left', W - 172); }
  }

  // ── pages, previews and files ──
  var PAGES = [['결과', function (x, d, F) { pageResult(x, d, F); }], ['올해의 선수들', function (x, d, F) { pagePeople(x, d, F); }],
    ['선수 스탯 1', function (x, d, F) { pageStat(x, d, F, playerOf(F, ST.pick[0]), 3); }], ['선수 스탯 2', function (x, d, F) { pageStat(x, d, F, playerOf(F, ST.pick[1]), 4); }]];
  function draw(i, scale, cv) {
    cv = cv || document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
    var x = cv.getContext('2d'); x.setTransform(scale, 0, 0, scale, 0, 0);
    try { PAGES[i][1](x, ST.d, ST.F); } catch (e) { Y.diag && Y.diag('recappost.draw', e); }
    return cv;
  }
  function blobOf(i, cb) { var cv = draw(i, 1); cv.toBlob(function (b) { cv.width = cv.height = 0; cb(b); }, 'image/png'); }
  function fileName(i) { var club = cn(ST.d.club || 'club').replace(/[\\/:*?"<>|_]+/g, ' ').trim() || 'club'; return 'Yagobi_리캡_' + club + '_' + season(ST.d) + ' 커뮤니티_0' + (i + 1) + ' ' + PAGES[i][0] + '.png'; }
  function folderName() { return cn(ST.d.club || 'club').replace(/[\\/:*?"<>|_]+/g, ' ').trim() + ' ' + season(ST.d) + ' 커뮤니티 리캡'; }
  function saveOne(i, done) { blobOf(i, function (b) { if (!b) return done(false); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fileName(i); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); done(true); }); }
  function copyImg(i) {
    blobOf(i, function (b) {
      var ok = b && navigator.clipboard && window.ClipboardItem;
      if (!ok) return msg('이 창에서는 그림 복사가 안 돼요. 💾 저장을 눌러 주세요.');
      navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(function () { msg('📋 ' + (i + 1) + '번 그림을 복사했어요. 글쓰기 창에 Ctrl+V 하세요.'); }, function () { msg('그림 복사가 막혔어요. 💾 저장을 눌러 주세요.'); });
    });
  }
  function copyText(t, what) {
    var done = function () { msg('📋 ' + window.YG.jos(what, '을', '를') + ' 복사했어요.'); };
    try { navigator.clipboard.writeText(t).then(done, function () { fallback(); }); } catch (e) { fallback(); }
    function fallback() { var ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { msg('복사하지 못했어요.'); } ta.remove(); }
  }
  function msg(t) { var m = ST && ST.el && ST.el.querySelector('.rp-msg'); if (m) m.textContent = t; }

  // ── words: one line and the post body (built-in), the AI only rewrites words ──
  function oneLine(d, F) {
    var s = F.s, z = ''; (d.table || []).forEach(function (t) { if (t && t.mine) z = zoneKo(t.zone); });
    var P = people(F).slice(0, 2).map(function (c) { return c.lab + ' ' + cn(c.p.name) + ' ' + c.big + (c.unit === '평점' ? '' : c.unit); });
    return '[' + cn(d.club) + '] ' + whenLabel(d, F) + ' — ' + (d.division || '리그') + ' ' + (s.position || '–') + '위 · 승점 ' + (s.points != null ? s.points : '–') + (z ? ' · ' + z : '') + (P.length ? ' | ' + P.join(' · ') : '');
  }
  function aiOut() { var a = ST && ST.ai; if (!a) return null; var m = Y.mods && Y.mods.ai, r = m && m.get ? m.get(ST.d, a) : null; return r && r.o ? r.o : null; }
  function clean(t) { t = String(t || '').trim(); return t && !/\d/.test(t) && t.length < 220 ? t : ''; }   // an AI line with a number in it is not used
  function remark(p, F) {
    var o = aiOut(), c = o && o.lines && clean(o.lines[cn(p.name)]); if (c) return c;
    var r = p.rating || 0, ap = p.apps || 0;
    if (F.topG && cn(F.topG.name) === cn(p.name) && p.goals) return '팀 득점왕';
    if (F.topA && cn(F.topA.name) === cn(p.name) && p.assists) return '팀 도움왕';
    if (F.mvp && cn(F.mvp.name) === cn(p.name)) return '올해의 선수';
    if (p.age && p.age <= 21 && ap >= 10) return '어린 나이에 자리 잡음';
    var hsh = 0; String(p.name || '').split('').forEach(function (ch) { hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0; });
    var pick = function (L) { return L[hsh % L.length]; };
    if (r >= 7.2) return pick(['꾸준히 제 몫 이상', '믿고 쓰는 카드', '기대만큼 해 줬다', '팀의 기둥']);
    if (r && r < 6.6 && ap >= 10) return pick(['아쉬움이 남은 시즌', '다음 시즌엔 반등을', '기복이 컸다']);
    if (ap && breakdown(p) && p.starts <= ap / 3) return pick(['교체로 힘을 보탬', '벤치에서 힘이 됐다', '짧은 시간에 제 몫']);
    if (r >= 6.95) return pick(['무난했다', '제 자리를 지켰다', '로테이션의 한 축']);
    return '';
  }
  // post-pick-v1 (jacob 12-23 "빈 곳만 채우기"): the parts of the post, each can be left out. The choice is remembered.
  var PARTS = [['cups', '대회'], ['venue', '홈·원정'], ['moves', '이적'], ['best', '올해의 선수'], ['squad', '선수별 한 줄'], ['note', '감독 한마디'], ['next', '다음 시즌']];
  function partsOff() { try { var a = JSON.parse(localStorage.getItem('yagobi.postoff') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function noteOf(d) { try { var n = (JSON.parse(localStorage.getItem('yagobi.wknote.' + (d.career || d.club || '')) || '{}') || {})[d.season + '|' + d.club]; return n && n.t ? String(n.t) : ''; } catch (e) { return ''; } }   // written in 클럽 위키
  function body(d, F) {
    var s = F.s, o = aiOut(), L = [], hl = headline(d, F), m = d.market || {}, off = partsOff(), has = function (k) { return off.indexOf(k) < 0; }, say = has('note') && noteOf(d);
    L.push('제목: ' + oneLine(d, F).split(' | ')[0]); L.push('');
    L.push(clean(o && o.summary) || hl[0] + ' · ' + hl[1]); if (say) L.push('감독 한마디: ' + say); L.push('');
    L.push('[사진 1] 결과'); L.push('■ ' + leagueLine(d,s,true));
    if (F.joined && F.G.length) L.push('■ 부임 ' + ymdKo(F.joined) + ' 뒤 ' + F.G.length + '경기 ' + F.wdl.W + '승 ' + F.wdl.D + '무 ' + F.wdl.L + '패');
    if (has('cups')) (d.cupRuns || []).forEach(function (c) { if (!c || !c.name) return; var st = c.status === 'won' || c.status === 'winner' ? '우승' : c.status === 'out' ? (c.outStage ? c.outStage + ' 탈락' : '탈락') : c.next && c.next.stage ? c.next.stage + ' 진출' : '진행 중'; L.push('■ ' + c.name + ' — ' + st); });
    const sides = [['홈',F.r.home],['원정',F.r.away]].filter(([,side])=>side?.played && wdl(side));
    if (has('venue') && sides.length) L.push('■ ' + sides.map(([label,side])=>label+' '+wdl(side)).join(' / '));
    var inn = (m.arrivals || []).filter(namedDeal).slice(0, 6), out = (m.departures || []).filter(namedDeal).slice(0, 6);
    if (has('moves') && (inn.length || out.length)) { L.push(''); L.push('이적'); if (inn.length) L.push('IN: ' + inn.map(function (t) { return cn(t.player) + ' (' + feeLabel(t,d) + ')'; }).join(', ')); if (out.length) L.push('OUT: ' + out.map(function (t) { return cn(t.player) + ' (' + feeLabel(t,d) + ')'; }).join(', ')); }
    L.push(''); L.push('[사진 2] 올해의 선수들'); if (has('best')) people(F).forEach(function (c) { var rest = c.unit.replace(/^평점( · )?/, ''); L.push('■ ' + c.lab + ' — ' + cn(c.p.name) + ' ' + (/^평점/.test(c.unit) ? '평점 ' + c.big + (rest ? ' (' + rest + ')' : '') : c.big + c.unit)); });
    if (has('squad')) { L.push(''); L.push('선수 (선발(교체) / 골 / 도움 / 평점 · 등급)'); }
    var G = { G: 'GK', D: '수비', M: '미드필더', A: '공격', X: '포지션 미상' };
    if (has('squad')) Object.keys(G).forEach(function (k) {
      var ps = F.sq.filter(function (p) { return (p.apps || 0) > 0 && grp(p) === k; }).sort(function (u, v) { return (v.minutes || 0) - (u.minutes || 0); }).slice(0, k === 'G' ? 2 : 7);
      if (!ps.length) return; L.push('[' + G[k] + ']');
      ps.forEach(function (p) {
        var rm = remark(p, F), stats = [apps(p), known(p.goals) ? p.goals : '–', known(p.assists) ? p.assists : '–', p.rating ? num(p.rating, 2) + ' · ' + grade(p.rating) : '–'];
        L.push(cn(p.name) + ' ' + stats.join(' / ') + (rm ? ' — ' + rm : ''));
      });
    });
    L.push(''); L.push('[사진 3] ' + (ST.pick[0] || '') + ' 스탯'); L.push('[사진 4] ' + (ST.pick[1] || '') + ' 스탯');
    if (has('next')) { L.push(''); L.push(clean(o && o.next) || '다음 시즌 목표: '); }
    return L.join('\n');
  }
  function askAi() {
    var m = Y.mods && Y.mods.ai, d = ST.d, F = ST.F; if (!m || !m.ask) return;
    var id = 'recappost.' + season(d) + '.' + (F.s.played || 0);
    var men = F.sq.filter(function (p) { return (p.apps || 0) > 0; }).sort(function (u, v) { return (v.minutes || 0) - (u.minutes || 0); }).slice(0, 18);
    var lv = function (r) { return !r ? '기록 없음' : r >= 7.3 ? '아주 좋음' : r >= 7 ? '좋음' : r >= 6.7 ? '보통' : '아쉬움'; };
    var facts = ['클럽: ' + cn(d.club), '결과: ' + headline(d, F)[0], '순위: {순위}', '선수들 (이름 — 포지션 · 평점 수준 · 역할):']
      .concat(men.map(function (p) { var tags = []; if (F.topG && cn(F.topG.name) === cn(p.name)) tags.push('팀 득점왕'); if (F.topA && cn(F.topA.name) === cn(p.name)) tags.push('팀 도움왕'); if (F.mvp && cn(F.mvp.name) === cn(p.name)) tags.push('올해의 선수'); if (p.age && p.age <= 21) tags.push('어린 선수'); if (p.apps && breakdown(p) && p.starts <= p.apps / 3) tags.push('주로 교체'); return '- ' + cn(p.name) + ' — ' + posKo(p) + ' · ' + lv(p.rating) + (tags.length ? ' · ' + tags.join(', ') : ''); }));
    var task = 'FM 커뮤니티(펨코) 시즌 결산 글의 문장만 써. 숫자는 절대 쓰지 마(숫자는 야고비가 넣어). JSON으로만 답해: {"summary":"한 줄 요약 (40자 안팎)","lines":{"선수 이름":"그 선수 한마디 (20자 안팎, 커뮤니티 말투, 과장·비하 없이)"},"next":"다음 시즌 한 줄"}. lines 의 이름은 주어진 이름 그대로.';
    ST.ai = id; m.ask(d, id, task, facts.join('\n'), '커뮤니티 결산 글');
    msg('🤖 AI가 문장을 다듬는 중이에요. 다 되면 글 본문 복사에 바로 들어가요.');
  }

  // ── the window ──
  var CSS = '#yg-rpost{position:fixed;inset:0;z-index:9000;background:rgba(var(--uin6r, 5, 9, 18), .72);display:flex;align-items:center;justify-content:center;padding:18px}'
    + '#yg-rpost .rp{background:var(--panel,var(--uin9, #121a2c));color:var(--ink,var(--uin38, #eef2fa));border:1px solid var(--line,var(--uin14, #2a3858));border-radius:14px;width:min(1180px,100%);max-height:100%;overflow:auto;padding:16px 18px;box-shadow:0 18px 60px rgba(0,0,0,.5)}'
    + '#yg-rpost .rp-h{display:flex;align-items:center;gap:10px;margin-bottom:4px}#yg-rpost .rp-h b{font-size:18px}#yg-rpost .rp-h span{font-size:13px;opacity:.75}#yg-rpost .rp-x{margin-left:auto;min-width:40px;height:34px;border-radius:8px;font-size:18px;font-weight:900}'
    + '#yg-rpost .rp-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:10px 0}#yg-rpost .rp-c{min-width:0;display:flex;flex-direction:column;gap:6px}'
    + '#yg-rpost canvas{width:100%;height:auto;aspect-ratio:4/5;border-radius:8px;background:var(--uin8, #0d1424);display:block}#yg-rpost .rp-c em{font-style:normal;font-size:13px;font-weight:700}'
    + '#yg-rpost .rp-b{display:flex;gap:6px;flex-wrap:wrap}#yg-rpost .rp-b button,#yg-rpost select{font-size:12.5px;padding:5px 8px;border-radius:7px}#yg-rpost select{max-width:100%;min-width:0}'
    + '#yg-rpost .rp-l{display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line,var(--uin14, #2a3858));padding-top:10px}#yg-rpost .rp-l input,#yg-rpost select{background:var(--soft);color:var(--ink);border:1px solid var(--line)}#yg-rpost .rp-l input{flex:1 1 380px;min-width:0;font-size:13px;padding:6px 8px;border-radius:7px}'
    + '#yg-rpost .rp-p{display:flex;gap:6px 14px;align-items:center;flex-wrap:wrap;padding:10px 0 0;font-size:13px}#yg-rpost .rp-p b{font-size:13px}#yg-rpost .rp-p label{display:inline-flex;gap:6px;align-items:center;cursor:pointer;min-height:26px}#yg-rpost .rp-p input{width:16px;height:16px;margin:0;accent-color:var(--acc)}#yg-rpost .rp-p label.no{opacity:.55;cursor:default}'
    + '#yg-rpost .rp-msg{font-size:13px;min-height:18px;margin:8px 0 0;opacity:.9}#yg-rpost .rp-n{font-size:12px;opacity:.7;margin-top:6px}'
    + '@media (max-width:900px){#yg-rpost .rp-g{grid-template-columns:repeat(2,minmax(0,1fr))}}';
  function close() {
    if (!ST) return; [].forEach.call(ST.el.querySelectorAll('canvas'), function (c) { c.width = c.height = 0; });
    var focus = ST.focus; ST.el.remove(); document.removeEventListener('keydown', onKey, true); clearInterval(ST.poll); ST = null;
    if (focus && focus.isConnected) focus.focus({ preventScroll: true });
  }
  function onKey(e) {
    if (!ST) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    if (e.key !== 'Tab') return;
    var nodes = ST.el.querySelectorAll('button:not(:disabled):not([hidden]),select,input:not(:disabled)');
    var first = nodes[0], last = nodes[nodes.length - 1];
    if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
      e.preventDefault(); (e.shiftKey ? last : first).focus();
    }
  }
  function previews(from) {   // drawn one at a time so the window opens at once
    var i = from || 0; if (!ST || i >= PAGES.length) return;
    var cv = ST.el.querySelector('canvas[data-i="' + i + '"]'); if (cv) draw(i, PREV, cv);
    setTimeout(function () { previews(i + 1); }, 30);
  }
  function opts(F, sel) { return F.sq.filter(function (p) { return (p.apps || 0) > 0; }).sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); }).map(function (p) { var n = cn(p.name); return '<option value="' + esc(n) + '"' + (n === sel ? ' selected' : '') + '>' + esc(n) + ' · ' + esc(posKo(p) || '') + '</option>'; }).join(''); }
  function open(d) {
    if (!d || !d.club) return;
    if (Y.state && Y.state.noClub) { Y.toast && Y.toast('🧳', '맡은 클럽이 없어요', '새 클럽을 맡으면 그 시즌으로 만들 수 있어요.'); return; }
    if (ST) close();
    var F = facts(d); ST = { d: d, F: F, pick: defaultPicks(F), ai: null, focus: document.activeElement };
    if (!document.getElementById('yg-rpost-css')) { var st = document.createElement('style'); st.id = 'yg-rpost-css'; st.textContent = CSS; document.head.appendChild(st); }
    var aiOk = !!(Y.mods && Y.mods.ai && Y.mods.ai.on && Y.mods.ai.on(d));
    var el = document.createElement('div'); el.id = 'yg-rpost'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '커뮤니티에 올리기');
    el.innerHTML = '<div class="rp"><div class="rp-h"><b>📤 커뮤니티에 올리기</b><span>' + esc(whenLabel(d, F)) + ' · 간단판 4장 · 결과 → 올해의 선수들 → 선수 스탯 ×2</span><button type="button" class="ghost rp-x" data-rp="x" title="닫기 (Esc)">✕</button></div>'
      + '<div class="rp-g">' + PAGES.map(function (p, i) {
        return '<div class="rp-c"><canvas data-i="' + i + '" width="' + Math.round(W * PREV) + '" height="' + Math.round(H * PREV) + '"></canvas><em>' + (i + 1) + ' ' + esc(p[0]) + '</em>'
          + (i >= 2 ? '<select data-rppick="' + (i - 2) + '" aria-label="선수 고르기">' + opts(F, ST.pick[i - 2]) + '</select>' : '')
          + '<div class="rp-b"><button type="button" class="ghost" data-rp="copy" data-i="' + i + '">📋 복사</button><button type="button" class="ghost" data-rp="one" data-i="' + i + '">💾 저장</button></div></div>';
      }).join('') + '</div>'
      + '<div class="rp-l"><input type="text" readonly value="' + esc(oneLine(d, F)) + '" aria-label="한 줄 요약"><button type="button" class="ghost" data-rp="line">📋 한 줄 복사</button><button type="button" class="ghost" data-rp="body" title="펨코식 결산 글: 결과 · 대회 · 이적 · 포지션별 선수 한 줄 · [사진 N] 자리">📝 글 본문 복사</button>'
      + (aiOk ? '<button type="button" class="ghost" data-rp="ai" title="AI는 문장만 다듬고, 숫자는 야고비가 넣어요">🤖 AI로 문장 다듬기</button>' : '')
      + '<button type="button" class="primary" data-rp="all">💾 4장 모두 저장</button>' + (window.__yagobiRcOpen ? '<button type="button" class="ghost" data-rp="dir" hidden>📂 폴더 열기</button>' : '') + '</div>'
      + '<div class="rp-p" role="group" aria-label="글 본문에 넣을 항목"><b>글 본문에 넣을 항목</b>' + PARTS.map(function (p) { var none = p[0] === 'note' && !noteOf(d); return '<label' + (none ? ' class="no" title="기록실 구단 위키에서 이 시즌 한마디를 남기면 넣을 수 있어요"' : '') + '><input type="checkbox" data-rppart="' + p[0] + '"' + (none ? ' disabled' : partsOff().indexOf(p[0]) < 0 ? ' checked' : '') + '>' + p[1] + '</label>'; }).join('') + '</div>'
      + '<p class="rp-msg" aria-live="polite"></p><p class="rp-n">감독 이름 · CA/PA · 구단 로고 · 선수 얼굴은 넣지 않아요. 등급은 야고비 시즌 결산과 같은 계산이에요.' + (F.done || !known(F.s.played) ? '' : ' 시즌 중간이라 ' + F.s.played + 'R까지의 기록이에요.') + '</p></div>';
    document.body.appendChild(el); ST.el = el; el.querySelector('.rp-x').focus({ preventScroll: true });
    document.addEventListener('keydown', onKey, true);
    el.addEventListener('click', function (e) {
      if (e.target === el) return close();
      var b = e.target.closest('[data-rp]'); if (!b || !ST) return; var k = b.getAttribute('data-rp'), i = +b.getAttribute('data-i');
      if (k === 'x') return close();
      if (k === 'copy') return copyImg(i);
      if (k === 'one') return saveOne(i, function (ok) { msg(ok ? '💾 ' + (i + 1) + '번을 저장했어요' + (window.__yagobiShell ? ' (다운로드 › ' + folderName() + ')' : '') : '저장하지 못했어요.'); showDir(ok); });
      if (k === 'line') return copyText(oneLine(ST.d, ST.F), '한 줄 요약');
      if (k === 'body') return copyText(body(ST.d, ST.F), '글 본문');
      if (k === 'ai') return askAi();
      if (k === 'dir') { try { Y.hostMessage && Y.hostMessage('rc:open'); } catch (er) { } return; }
      if (k === 'all') {
        if (ST.busy) return; ST.busy = 1; var todo = [0, 1, 2, 3], ok = 0; msg('그림을 만드는 중…');
        (function run() { if (!ST) return; if (!todo.length) { ST.busy = 0; msg(ok ? '✅ ' + ok + '장을 저장했어요' + (window.__yagobiShell ? ' · 다운로드 › ' + folderName() : ' · 다운로드 폴더') : '저장하지 못했어요. 화면 캡처(Win+Shift+S)를 써 주세요.'); showDir(ok > 0); return; }
          saveOne(todo.shift(), function (g) { if (g) ok++; setTimeout(run, 350); }); })();
      }
    });
    el.addEventListener('change', function (e) {
      var c = e.target.closest('[data-rppart]'); if (!c) return; var k = c.getAttribute('data-rppart'), off = partsOff().filter(function (x) { return x !== k; }); if (!c.checked) off.push(k);
      try { localStorage.setItem('yagobi.postoff', JSON.stringify(off)); } catch (er) { msg('고른 항목을 기억하지 못했어요. 저장 공간이 가득 찼어요.'); }
    });
    el.addEventListener('change', function (e) { var s = e.target.closest('[data-rppick]'); if (!s || !ST) return; var k = +s.getAttribute('data-rppick'); ST.pick[k] = s.value; var cv = el.querySelector('canvas[data-i="' + (k + 2) + '"]'); if (cv) draw(k + 2, PREV, cv); });
    function showDir(on) { var b = el.querySelector('[data-rp="dir"]'); if (b && on) b.hidden = false; }
    ST.poll = setInterval(function () { if (ST && ST.ai && aiOut()) { msg('🤖 AI 문장이 들어왔어요. 📝 글 본문 복사를 눌러 주세요.'); ST.ai = ST.ai; clearInterval(ST.poll); } }, 3000);
    var x0 = el.querySelector('[data-rp="x"]'); if (x0) try { x0.focus(); } catch (e) { }
    previews(0);
  }
  Y.mods.recappost = { open: open, close: close, _facts: facts, _body: function (d) { var F = facts(d), was = ST; ST = { d: d, F: F, pick: defaultPicks(F) }; var t = body(d, F) + '\n---\n' + oneLine(d, F); ST = was; return t; } };
})();
