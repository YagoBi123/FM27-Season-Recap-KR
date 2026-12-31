/* 야고비 — 우리 리그의 역사 (lgbook-v1, jacob 12-24 큰 버전 ③): 리그 연감 · 팀마다 한 줄 이야기 · 다음 상대를 만날 때 꺼내는 한 줄.
   What it reads:
   - careerKey 'lgbook' .S: the last full table of every finished season (app.js tableCache moves 'tablelast' here when the season turns),
     .H: the league's roll of honour as FM has it (mod-prs pv → /api/preview hist), kept per division so a promotion does not lose it.
   - Titles, top scorers and places are shown only when read; an unread box says '기록 없음'. A table that was not finished when 야고비 last
     saw it is marked with its number of games and never names a champion or a relegated club.
   - One story maker for every place (비서 대화 · 경기 날 · 신문 · 팬 채팅), so the four never disagree. No story = no line.
   - Reads only; nothing is sent to FM. Loaded when the page opens, or by the screen that wants the line. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.lgbook) return;
  var esc = Y.esc, SHOW = 6, UI = { div: '', y: 0, team: '', all: false }, ASK = { k: '', n: 0, t: 0 };

  function cn(t) { return Y.cleanName ? Y.cleanName(t || '') : String(t || ''); }
  function same(a, b) { return !!a && !!b && cn(a) === cn(b); }
  function yearOf(s) { var m = String(s || '').match(/\d{4}/); return m ? +m[0] : 0; }
  // Keep calendar leagues on one year, including FM's roll before we have a table.
  function seasonLabel(y, format, short) {
    if (/^\d{4}$/.test(String(format))) return String(y);
    return (short ? String(y % 100).padStart(2, '0') : String(y)) + '/' + String((y + 1) % 100).padStart(2, '0');
  }
  function live(d) { var m = d && d.liveMatch && d.liveMatch.match; return !!(m && m.live); }
  function clubLast(t) { return Y.jos(t, '과', '와'); }

  // ── the book ──
  function scope(d) { return d && JSON.stringify([d.career, d.club, d.season, d.division]); }
  var MEMO = { d: null, b: null };
  function book(d) {
    if (MEMO.d === d && MEMO.b) return MEMO.b;
    var o = Y.loadJson(Y.careerKey(d, 'lgbook'), null) || {}, b = { S: Array.isArray(o.S) ? o.S : [], H: o.H || {} };
    // the season FM itself still has from before 야고비 (2nd season on): only for the division we are in
    var P = Y.mods.prs && Y.mods.prs._ && Y.mods.prs._.PV, J = P && P.j;
    if (J && !d.archive && J.y === yearOf(d.season) && (!J.div || J.div === d.division) && P.k === (d.career || d.club || '') + '|' + J.y) {
      var div = d.division || '', ch = false;
      if (J.hist && J.hist.length && div && !(b.H[div] && b.H[div].length >= J.hist.length && b.H[div][0][0] >= J.hist[0].y)) {
        b.H[div] = J.hist.map(function (h) { return [h.y, h.win, h.second || '']; }).sort(function (x, z) { return z[0] - x[0]; }).slice(0, 100); ch = true;
      }
      if (J.last && J.last.length >= 4 && !find(b, J.y - 1, J.div || div)) {
        b.S.push({ s: seasonLabel(J.y - 1, d.season), y: J.y - 1, div: J.div || div, club: '', fm: 1, T: J.last.map(function (r) { return [r.team, r.pos, r.p, r.w, r.d, r.l, r.gf, r.ga, r.pts, r.zone || '', 0]; }), top: [] }); ch = true;
      }
      if (ch) { b.S.sort(function (x, z) { return x.y - z.y; }); if (b.S.length > 40) b.S = b.S.slice(-40); try { Y.saveJson(Y.careerKey(d, 'lgbook'), { v: 1, S: b.S, H: b.H }); } catch (e) { } }
    }
    MEMO.d = d; MEMO.b = b; return b;
  }
  function find(b, y, div) { return b.S.find(s => s.y === y && s.div === div) || null; }
  // every club played the same, full number of games (some leagues play each other 3 or 4 times: any equal count from one full round on)
  function done(s) { if (s.partial) return false; var n = s.T.length, p = s.T.map(function (r) { return +r[2] || 0; }), lo = Math.min.apply(null, p), hi = Math.max.apply(null, p); return s.fm === 1 || (n >= 4 && lo === hi && lo >= n - 1 && lo % (n - 1) === 0) || (n >= 4 && lo === hi && lo >= 2 * (n - 1)); }
  function games(s) { return Math.max.apply(null, s.T.map(function (r) { return +r[2] || 0; })); }
  function champ(b, y, div) {
    var h = (b.H[div] || []).find(x => x[0] === y); if (h) return h[1];
    var s = find(b, y, div); if (!s || !done(s)) return '';
    var r = s.T.find(x => x[1] === 1); return r ? r[0] : '';
  }

  // The roll of honour is read by the season preview's reader: only while our page or a story asks, never in a match, a few tries at most.
  function ask(d) {
    if (!d || live(d) || d.archive) return;
    var k = scope(d); if (ASK.k !== k) { ASK.k = k; ASK.n = 0; clearTimeout(ASK.t); ASK.t = 0; }
    var H = book(d).H[d.division || '']; if (H && H.length && H[0][0] >= yearOf(d.season) - 1) return;
    if (ASK.t || ASK.n >= 12) return;
    function failed() { if (ASK.k === k) { ASK.n = 12; repaint(); } }
    Y.loadMod('prs', function () {
      var K = Y.mods.prs && Y.mods.prs._, cur = Y.data ? Y.data() : d;
      if (ASK.t || ASK.k !== k || scope(cur) !== k || live(cur) || cur.archive) return;
      if (!K || !K.pv) return failed();
      try { K.pv(cur); } catch (e) { return failed(); }
      ASK.n++; ASK.t = setTimeout(function () {
        ASK.t = 0; if (ASK.k !== k) return;
        var now = Y.data ? Y.data() : d;
        if (scope(now) !== k || live(now) || now.archive) return;
        if (K.PV && K.PV.j) { MEMO.d = null; book(now); ASK.n = 12; keep(now); repaint(); }
        else if (ASK.n >= 12 || K.PV && K.PV.gave) failed();
        else ask(now);
      }, ASK.n < 3 ? 1500 : 10000);
    }, failed);
  }

  // ── one club, season by season ──
  function clubYears(d, team) {
    var b = book(d), Yn = yearOf(d.season), out = {};
    Object.keys(b.H).forEach(function (div) { b.H[div].forEach(function (h) { if (h[0] < Yn && same(h[1], team)) out[h[0]] = { y: h[0], pos: 1, div: div, win: true, n: 0, zone: 'champion' }; else if (h[0] < Yn && same(h[2], team)) out[h[0]] = { y: h[0], pos: 2, div: div, n: 0, zone: '' }; }); });
    b.S.forEach(function (s) {
      if (s.y >= Yn) return; var r = s.T.find(x => same(x[0], team)); if (!r) return;
      var full = done(s), win = same(champ(b, s.y, s.div), team); if (full || !out[s.y]) out[s.y] = { y: s.y, season: s.s, pos: r[1], div: s.div, win: win, n: s.T.length, zone: full ? r[9] : '', part: full ? 0 : games(s) };
    });
    return Object.keys(out).map(function (y) { return out[y]; }).sort(function (a, z) { return a.y - z.y; });
  }
  function nowRow(d, team) { return (d.table || []).find(r => same(r?.team, team)) || null; }
  function h2h(d, team) {
    var o = [0, 0, 0]; try { Y.recordMatches(d).forEach(function (m) { if (same(m.opp, team) && (!m.club || m.club === d.club) && /^[WDL]$/.test(m.res)) o[m.res === 'W' ? 0 : m.res === 'D' ? 1 : 2]++; }); } catch (e) { } return o;
  }
  function h2hText(d, team) { var o = h2h(d, team); return o[0] + o[1] + o[2] ? clubLast(cn(d.club) || '우리') + '는 ' + [o[0] ? o[0] + '승' : '', o[1] ? o[1] + '무' : '', o[2] ? o[2] + '패' : ''].filter(Boolean).join(' ') + '예요.' : ''; }

  // ── the story: {say 비서, fan 채팅}. The strongest true thing first; null when nothing stands out. ──
  function story(d, team) {
    if (!d || !team || same(team, d.club)) return null;
    var Yn = yearOf(d.season), div = d.division || '', b = book(d), L = clubYears(d, team), r = nowRow(d, team), early = !r || (+r.played || 0) < 6;
    if (!Yn || !L.length && !r) return null;
    var ago = function (y) { return y === Yn - 1 ? '지난 시즌' : (Yn - y) + '년 전'; }, last = L.find(x => x.y === Yn - 1 && !x.part) || null;
    var W = L.filter(function (x) { return x.win && x.div === div; }), w = W[W.length - 1], pos = r && !early ? r.pos : 0, n = (d.table || []).length, low = pos && (r.zone === 'down'), up = W.length > 1;
    if (w && w.y >= Yn - 5) {
      if (low) return { k: 'fall', say: ago(w.y) + ' 챔피언이 지금은 강등권이에요.', fan: ago(w.y) + ' 챔피언이 강등권이라니 ㄷㄷ' };
      if (w.y === Yn - 1) return pos === 1 ? { k: 'champ', say: '지난 시즌 챔피언이고, 지금도 1위예요.', fan: '지난 시즌 챔피언인데 지금도 1위네 빡세다' } : { k: 'champ', say: '지난 시즌 챔피언이에요.' + (pos ? ' 지금은 ' + pos + '위예요.' : ''), fan: '상대가 지난 시즌 챔피언임' };
      if (pos && pos > 6) return { k: 'fade', say: ago(w.y) + ' 챔피언인데 지금은 ' + pos + '위예요.', fan: ago(w.y) + ' 챔피언이 지금 ' + pos + '위 ㅋㅋ 세월 무상' };
    }
    if (last && last.div === div && pos && n >= 8) {
      var df = pos - last.pos, big = Math.max(6, Math.round(n * 0.35));
      if (df >= big) return { k: 'drop', say: '지난 시즌 ' + last.pos + '위였는데 지금은 ' + pos + '위예요.', fan: '작년 ' + last.pos + '위 팀이 지금 ' + pos + '위네' };
      if (-df >= big) return { k: 'rise', say: '지난 시즌 ' + last.pos + '위였는데 지금은 ' + pos + '위까지 올라왔어요.', fan: '작년 ' + last.pos + '위였던 팀이 ' + pos + '위라니 방심 ㄴㄴ' };
    }
    if (last && last.div !== div) return { k: 'new', say: '지난 시즌에는 ' + last.div + '에서 ' + (last.win ? '우승했어요.' : last.pos + '위였어요.'), fan: '작년엔 ' + last.div + '에 있던 팀임' };
    var s = find(b, Yn - 1, div);
    if (s && done(s) && !s.T.some(function (x) { return same(x[0], team); }) && r) return { k: 'new', say: '이번 시즌에 우리 리그로 새로 온 팀이에요.', fan: '이번 시즌 새로 온 팀이라 정보가 별로 없네' };
    if (w && w.y < Yn - 5) return { k: 'old', say: '리그 우승이 ' + (up ? W.length + '번 있고, 마지막은 ' : '한 번 있는데, ') + seasonLabel(w.y, w.season || d.season) + ' 시즌이에요.', fan: '저기 마지막 우승이 ' + (Yn - w.y) + '년 전이래' };
    var se = L.find(x => x.pos === 2 && !x.part && x.y === Yn - 1 && x.div === div); if (se) return { k: 'second', say: '지난 시즌 준우승 팀이에요.' + (pos ? ' 지금은 ' + pos + '위예요.' : ''), fan: '작년 준우승 팀임 쉽지 않다' };
    return null;
  }
  function line(d, team) { try { var s = story(d, team); return s ? s.say : ''; } catch (e) { return ''; } }
  function full(d, team) { var t = line(d, team); return t ? Y.jos(cn(team), '은', '는') + ' ' + t : ''; }   // the same line where the club's name does not stand next to it
  function fan(d, team) { try { var s = story(d, team); return s ? s.fan : ''; } catch (e) { return ''; } }
  function keep(d) {   // match day: one line for the fan chat, which lives in another window
    var g = d && (d.next || [])[0]; if (!g || !g.opp || live(d) || d.archive) return;
    var k = Y.careerKey(d, 'lgline'), t = fan(d, g.opp), o = Y.loadJson(k, null); if (o && o.o === g.opp && o.t === t && o.s === (d.season || '')) return;
    Y.saveJson(k, { o: g.opp, s: d.season || '', t: t });
  }
  // the club card's sentence: what happened over the seasons on the card
  function path(d, team, L, shown) {
    var P = L.filter(function (x) { return !x.part; }), a = P[P.length - 2], z = P[P.length - 1], t = '';
    var consec = a && z && z.y === a.y + 1 && a.div === z.div;
    if (consec && a.win && z.win) t = '두 시즌 연속 우승했어요.';
    else if (consec && a.win && z.pos > 3) t = '우승하고 한 시즌 만에 ' + z.pos + '위까지 내려왔어요.';
    else if (consec && z.win) t = a.pos + '위에서 한 시즌 만에 우승까지 갔어요.';
    else if (consec && Math.abs(z.pos - a.pos) >= 5) t = a.pos + '위에서 ' + z.pos + '위' + (z.pos > a.pos ? '로 내려왔어요.' : '로 올라왔어요.');
    else if (a && z && z.y === a.y + 1 && a.div !== z.div) t = a.div + '에서 ' + z.div + '로 옮겨 ' + (z.win ? '우승했어요.' : z.pos + '위를 했어요.');
    else { var s = same(team, d.club) || shown ? null : story(d, team); t = s ? s.say : ''; }
    var hh = same(team, d.club) ? '' : h2hText(d, team); return [t, hh].filter(Boolean).join(' ');
  }

  // ── screens ──
  function zoneText(z, top) { return z === 'champion' ? '우승' : z === 'up' ? '승격' : z === 'playoff' ? '플레이오프' : z === 'down' ? '강등' : /^europe/.test(z || '') ? '유럽 대항전' : ''; }
  function divs(d) {
    const b = book(d), y = yearOf(d.season), last = new Map();
    function add(n, yr) { if (n) last.set(n, Math.max(yr, last.get(n) || 0)); }
    add(d.division, 9999);
    for (const s of b.S) if (s.y < y) add(s.div, s.y);
    for (const k of Object.keys(b.H)) if (b.H[k].some(h => h[0] < y)) add(k, 0);
    return [...last].map(([n,y]) => ({n,y})).sort((a,b) => b.y - a.y);
  }
  function ourPlace(d, b, y, div) {
    const s = find(b, y, div), r = s?.T.find(x => x[10]);
    const club = name => same(name, d.club) ? '' : cn(name);
    if (r?.[1] > 0) return { t: r[1] + '위', part: !done(s), club: club(s.club) };
    // A transfer may leave two rows in one year. '-' is the report's missing rank.
    const rows = (d.careerSeasons || []).filter(x => yearOf(x?.season) === y);
    const c = rows.findLast(x => x.division === div);
    const pos = /^(\d+)(?:위|st|nd|rd|th)?$/.exec(String(c?.position).trim());
    if (+pos?.[1]) return { t: +pos[1] + '위', club: club(c.club) };
    const other = { t: '다른 리그', dim: 1 };
    if (!c && rows.length && rows.every(x => x.division)) return other;
    const p = (!d.past?.club || same(d.past.club, d.club)) && d.past?.league?.find(x => +x?.y === y);
    if (p?.comp === div && p.pos) return { t: p.pos + '위' };
    return p?.comp && p.comp !== div ? other : { t: '기록 없음', dim: 1 };
  }
  function scorer(s) { var t = s && s.top && s.top[0]; if (!t || !done(s)) return '<span class="lgk-dim">기록 없음</span>'; var tie = s.top.filter(function (x) { return x[1] === t[1]; }); return '<span class="' + (t[3] ? 'lgk-us' : '') + '">' + esc(Y.lastName(cn(t[0]))) + ' ' + t[1] + '골' + (tie.length > 1 ? ' <small>공동 ' + tie.length + '명</small>' : '') + '</span>'; }
  function who(t, cls) { return '<button type="button" class="lgk-t' + (cls || '') + '" data-lgbteam="' + esc(t) + '">' + esc(cn(t)) + '</button>'; }
  function detail(d, s) {
    if (!s) return '<p class="lgk-n">이 시즌 순위표는 야고비가 보기 전이라 남아 있지 않아요.</p>';
    var full = done(s), g = function (z) { return s.T.filter(function (r) { return r[9] === z; }); }, isUp = g('up').length > 0, list = function (L) { return L.map(function (r) { return who(r[0]); }).join(''); };
    var upL = isUp ? g('champion').concat(g('up')) : [], pl = g('playoff'), dn = g('down');
    var h = full ? (upL.length ? '<div><i>승격</i>' + list(upL) + '</div>' : '') + (pl.length ? '<div><i>플레이오프</i>' + list(pl) + '</div>' : '') + (dn.length ? '<div><i>강등</i>' + list(dn) + '</div>' : '') : '<p class="lgk-n">시즌이 끝나기 전, ' + games(s) + '경기까지 본 순위표예요.</p>';
    return (h ? '<div class="lgk-z">' + h + '</div>' : '') + '<div class="lgk-tw"><table class="lgk-tb"><thead><tr><th>순위</th><th>팀</th><th class="r">승</th><th class="r">무</th><th class="r">패</th><th class="r">득실</th><th class="r">승점</th></tr></thead><tbody>'
      + s.T.map(function (r) { var gd = (+r[6] || 0) - (+r[7] || 0); return '<tr class="' + (r[10] ? 'lgk-me ' : '') + (full ? 'lz-' + (r[9] || 'n') : '') + '"' + (full && zoneText(r[9]) ? ' title="' + zoneText(r[9]) + '"' : '') + '><td>' + r[1] + '</td><td>' + who(r[0]) + '</td><td class="r">' + r[3] + '</td><td class="r">' + r[4] + '</td><td class="r">' + r[5] + '</td><td class="r">' + (gd > 0 ? '+' : '') + gd + '</td><td class="r"><b>' + r[8] + '</b></td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function rowsOf(d, div) {
    var b = book(d), Yn = yearOf(d.season), ys = {}; (b.H[div] || []).forEach(function (h) { if (h[0] < Yn) ys[h[0]] = 1; }); b.S.forEach(function (s) { if (s.div === div && s.y < Yn) ys[s.y] = 1; });
    return Object.keys(ys).map(Number).sort(function (a, z) { return z - a; }).map(function (y) { var w = champ(b, y, div), us = ourPlace(d, b, y, div); return { y: y, win: w, s: find(b, y, div), us: us.dim && w && same(w, d.club) ? { t: '1위' } : us }; });
  }
  function club(d, team, shown) {
    var all = clubYears(d, team), Yn = yearOf(d.season), L = all.filter(x => x.y >= Yn - 3), r = nowRow(d, team);
    if (!all.length) return '<p class="lgk-n">' + esc(cn(team)) + '의 지난 시즌 기록은 아직 없어요.' + (r && r.played ? ' 지금은 ' + r.pos + '위예요.' : '') + ' ' + esc(same(team, d.club) ? '' : h2hText(d, team)) + '</p>';
    var W = all.filter(x => x.win), tx = path(d, team, L.length > 1 ? L : all.slice(-3), shown), cell = x => {
      const label = seasonLabel(x.y, x.season || d.season, true);
      return x.none ? '<div class="none"><i>' + label + '</i><span>기록 없음</span></div>' : '<div class="' + (x.win ? 'win' : x.zone === 'down' ? 'down' : '') + '"><i>' + label + '</i><b>' + (x.win ? '우승' : x.pos === 2 && !x.n ? '준우승' : x.pos + '위') + '</b>' + (x.part ? '<small>' + x.part + '경기까지</small>' : x.div !== d.division ? '<small>' + esc(x.div) + '</small>' : '') + '</div>'; };
    var show = L.length ? [Yn - 3, Yn - 2, Yn - 1].map(y => L.find(x => x.y === y) || { y, none: 1 }) : all.slice(-3);
    return '<div class="lgk-c3">' + show.map(cell).join('') + (r && r.played ? '<div class="' + (r.zone === 'down' ? 'down' : '') + ' cur"><i>지금</i><b>' + r.pos + '위</b><small>' + r.played + '경기</small></div>' : '') + '</div>'
      + (tx || W.length > 1 ? '<p class="lgk-s">' + esc(tx) + (W.length > 1 ? (tx ? ' ' : '') + '기록에 남은 리그 우승은 ' + W.length + '번이에요.' : '') + '</p>' : '');
  }
  function body(d) {
    var key = scope(d);
    if (UI.key !== key) UI = { key: key, div: '', y: 0, team: '', all: false };
    var D = divs(d), div = D.some(x => x.n === UI.div) ? UI.div : d.division || D[0]?.n || '', R = rowsOf(d, div), g = d.next?.[0], us = cn(d.club) || '우리 팀';
    var opp = g?.opp || '', team = UI.team || opp || R[0]?.win || '', sel = R.find(r => r.y === UI.y), own = R.some(r => r.s), cut = UI.all ? R : R.slice(0, SHOW);
    var tabs = D.length > 1 ? '<div class="segs lgk-seg">' + D.map(function (x) { return '<button type="button" data-lgbdiv="' + esc(x.n) + '" class="' + (x.n === div ? 'on' : '') + '">' + (x.n === d.division ? '지금 리그' : esc(x.n)) + '</button>'; }).join('') + '</div>' : '';
    var wait = !R.length && !d.archive && (ASK.k !== key || ASK.n < 12) && div === d.division && !live(d);
    var tab = R.length ? '<table class="lgk-y"><thead><tr><th>시즌</th><th>우승</th><th>득점왕</th><th>' + esc(us) + '</th></tr></thead><tbody>' + cut.map(function (r) {
      var on = sel === r, label = seasonLabel(r.y, r.s?.s || d.season, true);
      return '<tr class="' + (on ? 'on' : '') + (r.s ? '' : ' thin') + '"><td>' + (r.s ? '<button type="button" class="lgk-sea" data-lgby="' + r.y + '" aria-expanded="' + on + '">' + label + '<i aria-hidden="true">' + (on ? '⌃' : '⌄') + '</i></button>' : '<span class="lgk-sea">' + label + '</span>') + '</td><td><small class="lgk-label">우승</small>' + (r.win ? who(r.win, same(r.win, d.club) ? ' us' : '') : '<span class="lgk-dim">기록 없음</span>') + '</td><td><small class="lgk-label">득점왕</small>' + scorer(r.s) + '</td><td class="' + (r.us.dim ? 'lgk-dim' : 'lgk-p') + '"><small class="lgk-label">우리 팀</small>' + esc(r.us.t) + (r.us.club ? ' <small>' + esc(r.us.club) + '</small>' : '') + (r.us.part ? ' <small>시즌 중</small>' : '') + '</td></tr>'
        + (on ? '<tr class="lgk-d"><td colspan="4">' + detail(d, r.s) + '</td></tr>' : '');
    }).join('') + '</tbody></table>' : '';
    var foot = R.length ? '<div class="lgk-f"><span>' + (own ? '시즌을 누르면 그때의 순위표가 열려요.' : '우승팀은 FM에 남은 목록이에요. 순위표와 득점왕은 이번 시즌부터 쌓여요.') + '</span>' + (R.length > SHOW ? '<button type="button" class="ghost sm" data-lgball="1">' + (UI.all ? '최근만 보기' : '전체 ' + R.length + '시즌 보기') + '</button>' : '') + '</div>' : '';
    var say = opp ? line(d, opp) : '', names = [...new Set((d.table || []).map(r => r?.team).filter(Boolean))];
    if (team && !names.includes(team)) names.unshift(team);
    var right = (team ? '<div class="card lgk-card"><h3>팀 이야기<small>지난 3시즌</small></h3>' + (names.length > 1 ? '<label class="lgk-pick"><span>팀</span><select data-lgbsel="1">' + names.map(function (n) { return '<option value="' + esc(n) + '"' + (n === team ? ' selected' : '') + '>' + esc(cn(n)) + (same(n, opp) ? ' (다음 상대)' : '') + '</option>'; }).join('') + '</select></label>' : '') + club(d, team, say && same(team, opp)) + '</div>' : '')
      + (say ? '<div class="card lgk-card"><h3>다음 경기<small>' + esc(cn(opp)) + ' ' + (g.home ? '홈' : '원정') + '</small></h3><div class="lgk-say"><b>비서</b><p>' + esc(say) + '<small>경기 날 화면과 신문, 채팅에서도 볼 수 있어요.</small>' + '</p></div></div>' : '');
    if (!R.length) return '<div class="lgk-e">' + tabs + (wait ? '<p class="lgk-n" role="status">FM에서 지난 우승팀 목록을 읽고 있어요. 잠시 뒤에 채워져요.</p>' : '') + Y.modPiece('empty', 'page', ['league', d]) + '</div>' + (right ? '<div class="lgk-r lgk-e2">' + right + '</div>' : '');
    return '<div class="lgk-l"><div class="card lgk-card"><h3>리그 연감<small>' + esc(div) + '</small></h3>' + tabs + tab + foot + '</div></div><div class="lgk-r">' + right + '</div>';
  }
  function html(d) { css(); setTimeout(function () { ask(d); }, 0); return '<div class="lgk-w"><div class="lgk" id="lgk-root">' + body(d) + '</div></div>'; }
  function repaint() { var el = document.getElementById('lgk-root'), d = Y.data ? Y.data() : null; if (el && d) el.innerHTML = body(d); }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-lgbdiv],[data-lgby],[data-lgbteam],[data-lgball]') : null; if (!t || !t.closest('#lgk-root')) return;
    if (t.hasAttribute('data-lgbdiv')) { UI.div = t.getAttribute('data-lgbdiv'); UI.y = 0; UI.all = false; }
    else if (t.hasAttribute('data-lgby')) { var y = +t.getAttribute('data-lgby'); UI.y = UI.y === y ? 0 : y; }
    else if (t.hasAttribute('data-lgbteam')) UI.team = t.getAttribute('data-lgbteam');
    else { UI.all = !UI.all; UI.y = 0; }
    repaint();
    if (t.hasAttribute('data-lgbteam')) { var c = document.querySelector('#lgk-root .lgk-r'); if (c && c.getBoundingClientRect().top > innerHeight - 80) c.scrollIntoView({ block: 'nearest' }); }
  });
  document.addEventListener('change', function (e) { if (e.target.matches && e.target.matches('#lgk-root [data-lgbsel]')) { UI.team = e.target.value; repaint(); } });

  function css() {
    if (document.getElementById('lgk-css')) return; var s = document.createElement('style'); s.id = 'lgk-css';
    s.textContent = '.lgk-w{container-type:inline-size;max-width:1360px;margin-inline:auto}.lgk .lgk-y .lgk-label{display:none}.lgk{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(300px,1fr);gap:14px;align-items:start}.lgk-e,.lgk-e2{grid-column:1/-1}.lgk .lgk-e2{grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))}.lgk-r{min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:14px}.lgk .lgk-card{min-width:0;overflow-wrap:anywhere}.lgk .lgk-y td{white-space:normal;word-break:keep-all;overflow-wrap:anywhere}.lgk .lgk-card{margin:0}'
      + '.lgk-seg{margin:0 0 8px;flex-wrap:wrap}.lgk-y{width:100%;border-collapse:collapse;font-size:14px;table-layout:fixed}.lgk-y th{white-space:normal;font-size:12px;font-weight:600;color:var(--muted);text-align:left;padding:6px 8px;border-bottom:1px solid var(--line)}.lgk-y th:first-child{width:92px}.lgk-y th:last-child{width:22%}'
      + '.lgk-y td{padding:0 8px;height:40px;border-bottom:1px solid var(--line);color:var(--ink);overflow-wrap:anywhere}.lgk-y td small{font-size:12px;color:var(--muted);font-weight:500}.lgk-y tr.on>td{background:var(--soft)}.lgk-y .lgk-p{font-weight:750}.lgk-dim{color:var(--muted)}.lgk-us,.lgk-t.us{color:var(--uic2_15_1,#f0a142)!important;font-weight:700}'
      + '.lgk-sea{font:inherit;font-weight:750;color:var(--ink);background:none;border:0;padding:8px 0;min-height:36px;display:inline-flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums}button.lgk-sea{cursor:pointer}.lgk-sea i{font-style:normal;font-size:12px;color:var(--muted)}.lgk-y .thin .lgk-sea{font-weight:600;color:var(--muted)}'
      + '.lgk-t{font:inherit;white-space:normal;color:inherit;background:none;border:0;padding:4px 0;text-align:left;cursor:pointer}.lgk-t:hover{text-decoration:underline}.lgk :is(button,select):focus-visible{outline:2px solid var(--acc);outline-offset:2px}'
      + '.lgk-y tr.lgk-d>td{height:auto;padding:10px 12px 12px;background:var(--soft)}.lgk-z{display:grid;gap:4px;margin:0 0 8px;font-size:13px}.lgk-z div{display:flex;flex-wrap:wrap;gap:2px 12px;align-items:baseline}.lgk-z i{font-style:normal;color:var(--muted);min-width:64px}'
      + '.lgk-tb{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}.lgk .lgk-tb :is(th,td){height:30px;padding:0 6px;border-bottom:1px solid var(--line);width:auto;background:none}#lgk-root .lgk-tb thead th{color:var(--ink)!important;white-space:nowrap}.lgk .lgk-tb th:first-child{width:44px}.lgk .lgk-tb .r{text-align:right;width:46px}.lgk-tb td:first-child{box-shadow:inset 3px 0 0 var(--lz,transparent);padding-left:10px!important}.lgk-tb .lgk-me td{font-weight:750;color:var(--uic2_15_1,#f0a142)}'
      + '.lgk-tb :is(.lz-champion,.lz-up){--lz:var(--uic5_14_1,#3fbf7f)}.lgk-tb .lz-playoff{--lz:var(--uic2_15_1,#f0a142)}.lgk-tb .lz-down{--lz:var(--uic1_15_1,#ff8f88)}.lgk-tb :is(.lz-europe,.lz-europe2,.lz-europe3){--lz:var(--muted)}'
      + '.lgk-f{display:flex;gap:10px;align-items:center;justify-content:space-between;margin-top:10px;font-size:13px;color:var(--muted)}.lgk-f button{flex:none}.lgk-n{margin:4px 0;font-size:14px;line-height:1.55;color:var(--muted)}'
      + '.lgk-pick{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:13px;color:var(--muted)}.lgk-pick select{font:inherit;font-size:14px;flex:1;min-width:0;min-height:36px;padding:4px 8px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--ink)}'
      + '.lgk-c3{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:8px}.lgk-c3>div{background:var(--soft);border-radius:9px;padding:9px 11px;min-width:0}.lgk-c3 i{display:block;font-style:normal;font-size:12px;color:var(--muted)}.lgk-c3 b{display:block;font-size:20px;font-weight:800;line-height:1.3;color:var(--ink)}.lgk-c3 small{display:block;font-size:12px;color:var(--muted);overflow-wrap:anywhere}.lgk-c3 .win b{color:var(--uic2_15_1,#f0a142)}.lgk-c3 .down b{color:var(--uic1_15_1,#ff8f88)}.lgk-c3 .none span{display:block;font-size:13px;line-height:26px;color:var(--muted)}.lgk-in{margin-top:10px}.lgk-in .lgk-c3>div{background:var(--panel)}.lgk-c3 .cur{background:none;box-shadow:inset 0 0 0 1px var(--line)}'
      + '.lgk-s{margin:10px 0 0;font-size:14px;line-height:1.55;color:var(--ink)}.lgk-say{display:flex;gap:12px;align-items:flex-start}.lgk-say>b{flex:none;font-size:12px;padding:5px 9px;border-radius:999px;background:var(--soft);color:var(--ink)}.lgk-say p{margin:0;font-size:15px;font-weight:650;line-height:1.5;color:var(--ink)}.lgk-say small{display:block;margin-top:3px;font-size:12px;font-weight:500;color:var(--muted)}'
      + 'html[data-theme="light"] :is(.lgk-us,.lgk-t.us,.lgk-tb .lgk-me td,.lgk-c3 .win b){color:var(--uic2_10_1,#8a4b00)!important}html[data-theme="light"] .lgk-c3 .down b{color:var(--uic1_10_2,#b3261e)}'
      + '@container (max-width:820px){.lgk{grid-template-columns:minmax(0,1fr)}}@container (max-width:460px){.lgk-y{font-size:13px}.lgk-y :is(th,td){padding-inline:5px}.lgk-y th:first-child{width:70px}.lgk-tb tr>*:nth-child(6){display:none}.lgk .lgk-tb .r{width:32px}.lgk-y td small{display:block}.lgk .lgk-tb :is(th,td){padding-inline:3px}}';
    s.textContent += '@container(max-width:460px){.lgk .lgk-y>thead{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}.lgk .lgk-y,.lgk .lgk-y>tbody{display:block}.lgk .lgk-y>tbody>tr:not(.lgk-d){display:grid;grid-template-columns:58px minmax(0,1fr);padding:7px 0;border-bottom:1px solid var(--line)}'
      + '.lgk .lgk-y>tbody>tr:not(.lgk-d)>td{display:flex;align-items:baseline;width:auto;min-width:0;padding:2px 3px!important;gap:7px;border:0!important;height:auto!important;min-height:0;line-height:1.45;text-align:left}.lgk .lgk-y>tbody>tr:not(.lgk-d)>td:first-child{grid-row:1/4;align-items:center}.lgk .lgk-y .lgk-sea{letter-spacing:0;gap:2px;font-size:12px}.lgk .lgk-y .lgk-label{display:inline;flex:0 0 42px;font-size:12px;color:var(--muted)}'
      + '.lgk .lgk-y .lgk-t{padding:0;overflow-wrap:anywhere}.lgk .lgk-d,.lgk .lgk-d>td{display:block;width:100%;padding:4px 0}.lgk .lgk-tb :is(td,th){font-size:12px;white-space:normal}.lgk .lgk-tb .r{width:26px;white-space:nowrap}.lgk .lgk-tb th:first-child{width:36px;white-space:nowrap}.lgk .lgk-c3{grid-template-columns:repeat(2,minmax(0,1fr))}.lgk .lgk-f{flex-wrap:wrap}}';
    document.head.appendChild(s);
  }
  // the opponent page (상대 전적): the same club card, without the page around it
  function card(d, team) { css(); ask(d); var h = clubYears(d, team).length ? club(d, team) : ''; return h ? '<div class="in-box lgk-in"><h4>📖 리그에서 지난 3시즌</h4>' + h + '</div>' : ''; }

  Y.mods.lgbook = { html: html, line: line, full: full, fan: fan, card: card, ask: ask, keep: keep, _: { book: book, story: story, done: done, clubYears: clubYears, rowsOf: rowsOf, path: path, reset: function () { MEMO.d = null; } } };
})();
