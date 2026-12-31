/* 야고비 · 경기 뒤 한 흐름 (mod-ftflow.js, after-flow-v1; jacob 12-28 10:16 "1,4,5,6 ㄱ", 시안 1번)
 *   경기 결과 창 맨 아래에 칸 다섯: 결과 › 골 › 신문 › 라운드 › 다음 경기. '다음'을 누르면 같은 창 안에서 이어진다.
 *   저절로 넘어가지 않는다. 볼 것이 없는 칸은 없다(골 장면이 없거나, 라운드가 덜 끝났거나, 다음 경기가 안 잡혔을 때). 칸을 바로 눌러도 된다. ✕는 어디서든 끝낸다.
 *   결과 칸은 원래 창 그대로다. 골은 mod-goalhall, 신문은 mod-outlets의 1면을 그 칸을 열 때만 부른다.
 *   라운드 칸: mod-roundrev(라운드 리뷰)가 있으면 그 그림을 쓴다 { flow(box, d, g) → true }. 없으면 여기 것.
 * 시계는 창이 떠 있는 동안 4초에 한 번, 자료가 바뀌었을 때만 칸을 다시 센다. FM에 보내는 것 없음. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || !Y.mods || Y.mods.ftflow) return;
  const e = Y.esc, day = s => String(s || '').slice(0, 10), nm = s => Y.cleanName(s || ''), sur = s => Y.lastName(nm(s)), md = s => (+s.slice(5, 7)) + '월 ' + (+s.slice(8, 10)) + '일', jos = (w, a, b) => Y.jos(String(w), a, b);
  const NAME = { res: '결과', goal: '골', paper: '신문', round: Y.fresh7?.() ? '라운드 요약' : '라운드', next: '다음 경기' }, KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  const logo = (id, name) => { const u = Y.logoSrc(id, name); return '<i class="ffl-c">' + (u ? '<img src="' + e(u) + '" alt="" onerror="this.remove()">' : '') + '</i>'; };
  const mods = async L => { for (const n of L) if (!Y.mods[n]) await new Promise((ok, no) => Y.loadMod(n, ok, () => no(new Error(n)))); };
  const diag = (w, er) => { try { window.YG_COH().diag('ftflow ' + w, er); } catch (_) { } };
  const gap = (a, b) => Y.daysBetween(day(a), day(b));

  // ── the round ────────────────────────────────────────────────
  // The league games around ours, nearest day first, as long as no club plays twice (FM gives no round number). Only when every one of them is over and
  // the table already counts them: d.roundFx and d.table are read at different moments.
  function round(d, g) {
    const T = (d.table || []).filter(r => r && r.team), me = T.find(r => r.mine), F = (d.roundFx || []).filter(x => x && x.d && x.h && x.a); if (!g.league || !me || T.length < 6) return null;
    const on = day(g.date), days = {}; F.forEach(x => { const n = gap(on, x.d); if (n != null && Math.abs(n) <= 4) (days[day(x.d)] = days[day(x.d)] || []).push(x); });
    if (!(days[on] || []).some(x => x.h === me.team || x.a === me.team)) return null;
    const used = new Set(), L = []; Object.keys(days).sort((a, b) => Math.abs(gap(on, a)) - Math.abs(gap(on, b)) || (a < b ? 1 : -1)).forEach(k => { const c = days[k].flatMap(x => [x.h, x.a]); if (new Set(c).size < c.length || c.some(t => used.has(t))) return; c.forEach(t => used.add(t)); L.push(...days[k]); });
    if (used.size < T.length * .6 || L.some(x => !x.r || x.lv || x.hs == null || x.as == null)) return null;
    const row = t => T.find(r => r.team === t), end = L.map(x => day(x.d)).sort().pop(); if (L.some(x => !row(x.h) || !row(x.a))) return null;
    if (!d.formAllComps) for (const x of L) for (const s of [0, 1]) { // the last letter of each club's form is its last league game
      const t = s ? x.a : x.h, z = F.filter(q => q.r && (q.h === t || q.a === t)).sort((a, b) => a.d < b.d ? -1 : 1).pop(), u = z.h === t ? z.hs - z.as : z.as - z.hs, f = String(row(t).form || '').slice(-1); if (f && f !== (u > 0 ? 'W' : u < 0 ? 'L' : 'D')) return null; }
    // where everyone stood before it: the table less these games, trusted only if our way of ordering gives today's table too
    const by = (a, b) => b.p - a.p || b.gd - a.gd || b.gf - a.gf, now = T.map(r => ({ t: r.team, p: +r.points, gd: +r.gd, gf: +r.gf })).sort(by), was = T.map(r => { const o = { t: r.team, p: +r.points, gd: +r.gd, gf: +r.gf }; L.filter(x => x.h === r.team || x.a === r.team).forEach(x => { const a = x.h === r.team ? +x.hs : +x.as, b = x.h === r.team ? +x.as : +x.hs; o.p -= a > b ? 3 : a === b ? 1 : 0; o.gd -= a - b; o.gf -= a; }); return o; }).sort(by), sure = now.every((o, i) => o.t === T[i].team) && T.every((r, i) => !i || +r.pos > +T[i - 1].pos);
    return { L, T, me, row, end, before: t => sure ? was.findIndex(o => o.t === t) + 1 : 0 };
  }
  const span = R => { const a = R.L.map(x => day(x.d)).sort(); return a[0] === R.end ? md(a[0]) : a[0].slice(5, 7) === R.end.slice(5, 7) ? md(a[0]) + '~' + (+R.end.slice(8, 10)) + '일' : md(a[0]) + '~' + md(R.end); };
  // Two games worth a picture: a big win, a side far below beating one above, the top three dropping points, a run of losses or wins.
  function tales(R) {
    const n = R.T.length, out = [], add = (v, x, t, s, pic) => out.push({ v, x, t, s, pic });
    R.L.forEach(x => {
      if (x.h === R.me.team || x.a === R.me.team) return; const m = x.hs - x.as, W = m > 0 ? x.h : x.a, L = m > 0 ? x.a : x.h, pw = R.before(W) || +R.row(W).pos, pl = R.before(L) || +R.row(L).pos, run = (t, c) => { const f = String(R.row(t).form || ''), k = f.length - f.replace(new RegExp(c + '+$'), '').length; return k; };
      if (m && Math.abs(m) >= 3) add(50 + Math.abs(m) * 6, x, W, KO[Math.abs(m)] ? KO[Math.abs(m)] + ' 골 차로 이겼어요' : '크게 이겼어요', 'net');
      if (m && pw - pl >= Math.max(5, n / 4)) add(48 + (pw - pl) * 2, x, W, pw + '위가 ' + pl + '위를 이겼어요', 'day');
      if (pl <= 3 && m) add(46 + (4 - pl) * 5, x, L, pl === 1 ? '선두가 졌어요' : pl + '위가 승점을 잃었어요', 'rain');
      if (!m && Math.min(pw, pl) <= 2) add(44, x, pw < pl ? W : L, Math.min(pw, pl) + '위가 비겼어요', 'spot');
      if (m && run(L, 'L') >= 3) add(40 + run(L, 'L') * 2, x, L, (KO[run(L, 'L')] || run(L, 'L')) + ' 경기 내리 졌어요', 'bench');
      if (m && run(W, 'W') >= 3) add(38 + run(W, 'W') * 2, x, W, (KO[run(W, 'W')] || run(W, 'W')) + ' 경기 내리 이겼어요', 'scarf');
      if (x.hs + +x.as >= 5) add(36 + x.hs + +x.as, x, W, '두 팀이 합쳐 ' + (+x.hs + +x.as) + '골을 넣었어요', 'net');
      add(10 + Math.abs(m), x, W, m ? '이기고 승점 3점을 챙겼어요' : '승점 1점씩 나눴어요', m ? 'stad' : 'spot');
    });
    out.sort((a, b) => b.v - a.v); const A = out[0], B = out.find(o => A && o.x !== A.x && o.pic !== A.pic) || out.find(o => A && o.x !== A.x); return [A, B].filter(Boolean);
  }
  function drawRound(st, d, g) {
    const R = round(d, g); if (!R) return false; const X = tales(R), rest = R.L.filter(x => !X.some(o => o.x === x) && x.h !== R.me.team && x.a !== R.me.team), sc = x => x.hs + '-' + x.as;
    const p = +R.me.pos, n = R.T.length, ix = new Set([1]); for (let i = Math.max(1, Math.min(p - 3, n - 7)); ix.size < Math.min(n, 8) && i <= n; i++) ix.add(i);
    const mv = t => { const b = R.before(t), a = +R.row(t).pos; return !b || a === b ? '<em></em>' : '<em class="' + (a < b ? 'up' : 'dn') + '" title="' + b + '위에서">' + (a < b ? '▲' : '▼') + Math.abs(a - b) + '</em>'; };
    const top = R.T[0], sec = R.T[1], pts = r => +r.points, hand = r => +r.played - +R.me.played, say = R.me === top ? '2위 ' + jos(sec.team, '과', '와') + ' ' + (pts(top) - pts(sec) ? (pts(top) - pts(sec)) + '점 차 선두예요.' : '승점이 같은 선두예요.') : '1위 ' + jos(top.team, '과', '와') + ' ' + (pts(top) - pts(R.me)) + '점 차예요.' + (hand(top) > 0 ? ' 우리가 ' + (KO[hand(top)] || hand(top)) + ' 경기 덜 했어요.' : hand(top) < 0 ? ' 우리가 ' + (KO[-hand(top)] || -hand(top)) + ' 경기 더 했어요.' : '');
    st.innerHTML = '<div class="ffl-rd"><section class="ffl-rl"><h3>다른 팀 경기 <small>' + span(R) + '</small></h3><div class="ffl-ph">' + X.map(o => '<figure style="background-image:linear-gradient(rgba(8,9,12,.25),rgba(8,9,12,.1) 40%,rgba(8,9,12,.88)),url(/np-' + o.pic + '.webp)"><div>' + logo(R.row(o.t).logo, o.t) + '<b>' + e(o.t) + '</b></div><figcaption><strong>' + e(o.s) + '</strong><span>' + e(o.x.h) + ' ' + sc(o.x) + ' ' + e(o.x.a) + '</span></figcaption></figure>').join('') + '</div>'
      + '<ul class="ffl-gm">' + rest.map(x => '<li><span>' + e(x.h) + '</span>' + logo(R.row(x.h).logo, x.h) + '<b>' + sc(x) + '</b>' + logo(R.row(x.a).logo, x.a) + '<span>' + e(x.a) + '</span></li>').join('') + '</ul></section>'
      + '<section class="ffl-tb"><h3>라운드가 끝난 순위</h3><ol>' + [...ix].map((i, k, A) => { const r = R.T[i - 1]; return '<li class="' + (r.mine ? 'me' : '') + (k && A[k - 1] < i - 1 ? ' cut' : '') + '"><b>' + r.pos + '</b>' + logo(r.logo, r.team) + '<span>' + e(r.team) + '</span>' + mv(r.team) + '<i>' + r.played + '경기</i><strong>' + r.points + '점</strong></li>'; }).join('') + '</ol><p>' + e(say) + '</p></section></div>';
    return true;
  }

  // ── the next match ───────────────────────────────────────────
  const nextOf = d => { const g = Y.nextAny(d); return g && g.opp && g.date ? g : null; }, compOf = g => g.comp || (g.friendly ? '친선 경기' : ''), place = g => Y.neutralCup && Y.neutralCup(g.comp) ? '중립' : g.home ? '홈' : '원정';
  const until = n => n <= 0 ? '오늘' : n === 1 ? '내일' : n === 2 ? '모레' : n + '일 뒤';
  function tips(d, g, later) {
    const A = [], n2 = later[0], k = n2 ? gap(g.date, n2.date) : null, D = ['', '하루', '이틀', '사흘'];
    if (k > 0 && k <= 3) A.push(g.opp + '전 ' + D[k] + ' 뒤가 ' + n2.opp + ' ' + place(n2) + ' 경기예요. 나눠 뛸 선수를 미리 정해 두면 좋아요.');
    const m = (g.meetings || []).filter(x => x && x.gf != null && x.date).sort((a, b) => a.date < b.date ? 1 : -1)[0]; if (m) A.push('지난 ' + (+m.date.slice(5, 7)) + '월에는 ' + (m.home ? '홈' : '원정') + '에서 ' + m.gf + '-' + m.ga + (/[036]$/.test(m.ga) ? '으' : '') + (m.res === 'W' ? '로 이겼어요.' : m.res === 'L' ? '로 졌어요.' : '로 비겼어요.'));
    const r = g.league && (d.table || []).find(x => x && nm(x.team) === nm(g.opp)); if (r && +r.played > 2) { const f5 = String(r.form || '').slice(-5), w = (f5.match(/W/g) || []).length; A.push(jos(g.opp, '은', '는') + ' 지금 ' + r.pos + '위' + (!/^[WDL]+$/.test(f5) ? '예요.' : ', 최근 ' + KO[f5.length] + ' 경기에서 ' + (w ? w + '번 이겼어요.' : '이기지 못했어요.'))); }
    const h = (d.injuries || []).filter(x => x && x.player); if (h.length) A.push('부상자가 ' + h.length + '명 있어요. ' + h.slice(0, 3).map(x => sur(x.player)).join(', ') + (h.length > 3 ? ' 등이에요.' : ''));
    return A.slice(0, 3);
  }
  // The v1 clubs arrays belong to pre-match notes (including the ink/town legacy fallback).
  // Keep our post-match rows alongside them. A score is always read from the result, never the key.
  const scope = d => JSON.stringify([d?.career, d?.club]);
  const norm = s => typeof s === 'string' ? s.trim().toLowerCase().replace(/\s+/g, ' ') : '';
  const iso = s => {
    const t = day(s);
    return /^\d{4}-\d\d-\d\d$/.test(t) && Number.isFinite(Date.parse(t)) && new Date(t).toISOString().startsWith(t) ? t : '';
  };
  const mine = (d, x) => x && (!x.club || x.club === d.club) && (!x.career || x.career === d.career);
  const same = (x, y) => iso(x.date) === iso(y.date) && norm(x.opp) === norm(y.opp) &&
    x.home === y.home && (x.matchId && y.matchId ? String(x.matchId) === String(y.matchId) : norm(x.comp) === norm(y.comp));
  const final = g => g && !g.fast && iso(g.date) && norm(g.opp) && typeof g.home === 'boolean' &&
    (norm(g.comp) || g.matchId) && [g.gf, g.ga].every(v => /^\d{1,4}$/.test(String(v))) &&
    g.res === (+g.gf > +g.ga ? 'W' : +g.gf < +g.ga ? 'L' : 'D');
  const object = x => x && typeof x === 'object' && !Array.isArray(x);
  function opponentBook(d, F) {
    if (!d?.career || !d.club || d.archive || d.noClub || Y.state?.noClub || Y.state?.mode === 'report' ||
        F.owner !== scope(d) || !iso(d.gameDate)) return;
    const k = Y.careerKey(d, 'oppnotes'), club = F.owner;
    const r = Y.loadJson(k, null);
    if (r === null && k in localStorage) return; // unreadable data must survive
    const book = r === null ? {v:1, clubs:{}} : r;
    if (book.v !== 1 || !object(book.clubs) || ('after' in book && !object(book.after))) return;
    const after = book.after || {}, rows = Object.hasOwn(after, club) ? after[club] : [];
    if (!Array.isArray(rows) || rows.length > 120 || !rows.every(n => mine(d, n) && iso(n.date) && iso(n.written) >= iso(n.date) &&
      norm(n.opp) && typeof n.home === 'boolean' && typeof n.note === 'string' && n.note.length <= 180)) return;
    return {rows, today:iso(d.gameDate), put(next) {
      after[club] = next.slice(-120);
      return Y.saveJson(k, {...book, after});
    }};
  }
  function editable(d, F) {
    const g = F.g;
    if (!final(g) || !mine(d, g) || !Array.isArray(d.recent)) return;
    const hits = d.recent.filter(x => mine(d, x) && same(x, g));
    if (hits.length !== 1 || !final(hits[0]) || +hits[0].gf !== +g.gf || +hits[0].ga !== +g.ga) return;
    const book = opponentBook(d, F);
    if (!book || iso(g.date) > book.today) return;
    const found = book.rows.filter(n => same(n, g));
    if (found.length > 1 || found[0]?.written > book.today) return;
    return {...book, prev:found[0]};
  }
  function noteField(box, F, d) {
    const panel = box.querySelector('.fe-r');
    if (!panel) return;
    const old = panel.querySelector('.ffl-note'), book = editable(d, F);
    if (!book) { old?.remove(); return; }
    if (old) return;
    const form = document.createElement('form'), field = document.createElement('textarea'), status = document.createElement('span');
    form.className = 'ffl-note';
    field.rows = 1; field.wrap = 'soft'; field.maxLength = 180;
    field.placeholder = '다시 만나면 기억할 것';
    field.setAttribute('aria-label', field.placeholder);
    status.setAttribute('role', 'status');
    let expected = book.prev;
    field.textContent = expected?.note || '';
    function save() {
      const text = field.value.replace(/[\r\n]+/g, ' ').trim().slice(0, 180);
      if (text === (expected?.note || '')) { status.textContent = ''; return; }
      try {
        const b = current(box, F) && editable(Y.data(), F), g = F.g;
        if (!b || JSON.stringify(b.prev) !== JSON.stringify(expected)) throw Error();
        const next = b.rows.filter(n => n !== b.prev);
        const row = text ? {date:iso(g.date), opp:g.opp, comp:g.comp || '', home:g.home, matchId:g.matchId, written:b.today, note:text} : undefined;
        if (row) next.push(row);
        if (!b.put(next)) throw Error();
        expected = row;
        status.textContent = row ? '저장했어요' : '지웠어요';
      } catch (_) { status.textContent = '저장하지 못했어요'; }
    }
    field.onbeforeinput = ev => { if (ev.inputType === 'insertLineBreak') ev.preventDefault(); };
    field.oninput = ev => { if (!ev.isComposing) save(); };
    field.oncompositionend = save;
    field.onkeydown = ev => {
      if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); field.blur(); }
      if (ev.key !== 'Escape') ev.stopPropagation();
    };
    field.onblur = () => {
      if (/[\r\n]/.test(field.value)) { field.textContent = field.value.replace(/[\r\n]+/g, ' '); form.reset(); }
    };
    form.onsubmit = ev => ev.preventDefault();
    form.append(field, status); panel.append(form);
  }
  function previousNote(d, g, F) {
    if (!mine(d, g) || g.gf != null || g.res || !norm(g.opp) || iso(g.date) < iso(d.gameDate)) return;
    if (F.nextKey !== JSON.stringify([iso(g.date), norm(g.opp), g.home])) return;
    const book = opponentBook(d, F);
    if (!book) return;
    const before = x => mine(d, x) && norm(x.opp) === norm(g.opp) && iso(x.date) && iso(x.date) < iso(g.date) && iso(x.date) <= book.today;
    const notes = book.rows.filter(n => before(n) && n.written <= book.today).sort((a,b) => b.date.localeCompare(a.date));
    const n = notes[0];
    if (!n || notes[1]?.date === n.date) return;
    const log = Y.loadJson('yagobi.matchlog.' + d.career, []);
    let prior;
    for (const rows of [d.recent, Array.isArray(log) && log.filter(x => x?.club === d.club)]) {
      if (!Array.isArray(rows)) continue;
      const matches = rows.filter(before);
      if (matches.some(x => iso(x.date) > n.date && final(x))) return;
      if (prior) continue; // the recent result has priority over an outdated log score
      const hit = matches.filter(x => iso(x.date) === n.date);
      if (hit.length && (hit.length !== 1 || !same(hit[0], n) || !final(hit[0]))) return;
      prior = hit[0];
    }
    if (prior) return {title:'다시 만나면  ·  ' + n.date + '  ·  ' + prior.gf + '–' + prior.ga, text:n.note};
  }
  function recall(st, d, g, F) {
    const pane = st.querySelector('.ffl-in');
    if (!pane) return;
    const old = pane.querySelector('.ffl-memory'), data = previousNote(d, g, F);
    if (!data) { old?.remove(); return; }
    // The version tick may arrive while someone is reading or selecting the line.
    const block = old || document.createElement('aside');
    if (!old) {
      block.className = 'ffl-memory';
      block.append(document.createElement('strong'), document.createElement('p'));
      pane.prepend(block);
    }
    if (block.firstChild.textContent !== data.title) block.firstChild.textContent = data.title;
    if (block.lastChild.textContent !== data.text) block.lastChild.textContent = data.text;
  }
  function drawNext(st, d, previous, F) {
    const g = nextOf(d); if (!g) return false; const n = gap(d.gameDate, g.date), later = (d.next || []).concat(d.friendlies || []).filter(x => x && x.date && day(x.date) > day(g.date) && x.gf == null).sort((a, b) => a.date < b.date ? -1 : 1).filter((x, i, L) => !i || L[i - 1].date !== x.date).slice(0, 4), five = (d.recent || []).filter(x => x && x.gf != null).slice(0, 5).reverse(), T = tips(d, g, later);
    let story = ''; try { story = Y.mods.saga && Y.mods.saga.line ? Y.mods.saga.line(d, 'next', g) : ''; } catch (er) { diag('saga', er); }
    st.innerHTML = '<div class="ffl-nx"><section class="ffl-big"><p>' + e([compOf(g), g.stage, place(g)].filter(Boolean).join(' · ')) + '</p><h2>' + until(n) + '<br>' + e(g.opp) + '</h2><div>' + logo(null, d.club) + '<b>' + md(day(g.date)) + '</b>' + logo(g.logo, g.opp) + '</div></section><section class="ffl-in">'
      + (five.length ? '<h3>최근 ' + (KO[five.length] || '') + ' 경기</h3><ul class="ffl-5">' + five.map(x => '<li class="r' + e(x.res || '') + '"><b>' + x.gf + '-' + x.ga + '</b><span>' + e(x.opp) + '</span><small>' + ({ W: '승', D: '무', L: '패' }[x.res] || '') + '</small></li>').join('') + '</ul>' : '')
      + (later.length ? '<h3>그다음 경기</h3><ul class="ffl-la">' + later.map(x => '<li>' + logo(x.logo, x.opp) + '<b>' + e(x.opp) + '</b><span>' + place(x) + '</span><small>' + e(md(day(x.date)) + (compOf(x) ? ', ' + compOf(x) : '')) + '</small></li>').join('') + '</ul>' : '')
      + (story ? '<p class="ffl-tip st">' + e(story) + '</p>' : '') + T.slice(0, story ? 2 : 3).map(t => '<p class="ffl-tip">' + e(t) + '</p>').join('') + '</section></div>';
    F.nextKey = JSON.stringify([iso(g.date), norm(g.opp), g.home]);
    try { recall(st, d, g, F); } catch (err) { diag('recall', err); }
    return true;
  }

  // ── the paper ────────────────────────────────────────────────
  function drawPaper(st, d, g, F) {
    const wait = Y.npWant(d, g); st.innerHTML = '<div class="ffl-pp"><p class="ffl-w">' + (wait ? '에펨이 결과를 넘겨주면 신문이 바로 실려요.' : '신문을 펼치는 중이에요.') + '</p></div>'; if (wait) { F.redo = true; return true; } F.redo = false;
    mods(['olcol', 'outlets']).then(() => F.st === st && Y.mods.outlets.kiosk(() => {
      if (F.st !== st || F.at !== 'paper') return; const P = Y.mods.outlets.front1(d, g), box = st.firstChild; if (!P) { box.innerHTML = '<p class="ffl-w">이 경기 기록이 아직 덜 들어왔어요. 잠시 뒤에 다시 열어 주세요.</p>'; F.redo = true; return; }
      
      box.innerHTML = '<header><b>' + e(P.name) + '</b><span>' + P.date + '</span></header><div class="ffl-pg"><div class="ffl-pt"><h2>' + P.head + '</h2>' + (P.dek ? '<p class="dek">' + e(P.dek) + '</p>' : '') + P.p.map(t => '<p>' + e(t) + '</p>').join('') + '</div><aside><figure><img src="' + e(P.src) + '" alt="' + e(P.cap) + '" class="' + (P.real ? '' : 'mono') + '" style="object-position:' + P.at + '"><figcaption>' + P.cap + '</figcaption></figure>'
        + (P.nums.length ? '<dl>' + P.nums.map(r => '<div><dt>' + r[0] + '</dt><dd>' + r[1] + ' : ' + r[2] + '</dd></div>').join('') + '</dl>' : '') + '</aside></div><footer><button type="button" data-ffl-all>긴 기사 전부 읽기</button><span>' + e(P.by) + '</span></footer>';
      const pg = box.querySelector('.ffl-pg'), pt = box.querySelector('.ffl-pt'); while (pg.clientHeight && pt.scrollHeight > pg.clientHeight - 12 && pt.lastElementChild.tagName === 'P' && pt.querySelectorAll('p:not(.dek)').length > 2) pt.lastElementChild.remove();   // as much of the story as the page holds, whole paragraphs
      const im = box.querySelector('img'); im.onerror = () => { im.onerror = null; im.src = P.alt; im.className = 'mono'; };
    })).catch(er => { diag('paper', er); if (F.st === st && st.firstChild) st.firstChild.innerHTML = '<p class="ffl-w">신문을 불러오지 못했어요. 신문 칸을 다시 눌러 주세요.</p>'; });
    return true;
  }

  // ── the goals ────────────────────────────────────────────────
  function stopGoal(F) { cancelAnimationFrame(F.raf); clearTimeout(F.wait); F.raf = 0; F.film = null; }
  function drawGoal(st, d, g, F) {
    if (F.resumeGoal) {
      st.innerHTML = '<p class="ffl-w">골 장면을 확인하고 있어요.</p>';
      return true;
    }
    const L = F.goals; if (!L.length) return false; const i = F.gi = Math.min(F.gi || 0, L.length - 1), x = L[i]; stopGoal(F);
    const H = window.YG.mods.goalbook._, mn = H.min(x.min), p = (d.squad || []).find(q => q && nm(q.name) === x.full), us = x.home ? x.hs : x.as, th = x.home ? x.as : x.hs, rows = [];
    if (p && +p.goals && !x.og) rows.push(['시즌 득점', p.goals + '골']); rows.push(['이 골로', x.hs + '-' + x.as + (us > th ? ' 리드' : us === th ? ' 동점' : ' 추격')]);
    if (x.tag) rows.push(['어떤 골', x.tag]); if (x.w2 && x.w2.m && !String(x.tag).includes('m')) rows.push(['골대까지', x.w2.m + 'm']); if (x.w2 && x.w2.n > 1 && !String(x.tag).startsWith('패스')) rows.push(['골까지 패스', x.w2.n + '번']);
    st.innerHTML = '<div class="ffl-go"><div class="ffl-sc">' + (x.n ? '<img src="' + e(Y.mods.goalbook.src(x.n)) + '" alt="골 순간">' : '') + '<div class="ffl-bar"><i></i></div></div><section><p>골' + (L.length > 1 ? ' ' + (i + 1) + '/' + L.length : '') + '</p><h2>' + e(mn ? mn + "'" : '골') + '</h2><div class="ffl-man">' + Y.faceHtml(p ? p.id : null, x.full || x.who || '골', 'ffl-f', 'me') + '<div><b>' + e(x.who || '우리 골') + '</b>' + (x.ast ? '<span>도움 ' + e(x.ast) + '</span>' : '') + '</div></div><dl>' + rows.slice(0, 4).map(r => '<div><dt>' + r[0] + '</dt><dd>' + e(r[1]) + '</dd></div>').join('') + '</dl>'
      + (L.length > 1 ? '<div class="ffl-gs">' + L.map((q, k) => '<button type="button" data-ffl-g="' + k + '" aria-pressed="' + (k === i) + '" title="' + e(q.who || '우리 골') + '">' + e(H.min(q.min) ? H.min(q.min) + "'" : (k + 1) + '번째') + '</button>').join('') + '</div>' : '') + '<div class="ffl-ctl"><button type="button" data-ffl-again>다시 보기</button>' + (x.clip ? '<button type="button" data-ffl-slow aria-pressed="' + !!F.slow + '">느리게</button>' : '') + '</div></section></div>';
    const sc = st.querySelector('.ffl-sc'), bar = st.querySelector('.ffl-bar i'), over = () => { F.raf = 0; if (i + 1 < L.length && !F.held) F.wait = setTimeout(() => { if (F.st === st && F.at === 'goal') { F.gi = i + 1; drawGoal(st, d, g, F); } }, 900); };
    if (!x.clip) { const im = sc.querySelector('img'); if (im) im.onerror = () => im.remove(); F.wait = setTimeout(over, 4000); bar.parentNode.hidden = true; return true; }
    const c = document.createElement('canvas'), b = sc.getBoundingClientRect(); c.height = 720; c.width = Math.round(720 * Math.max(1.1, Math.min(2.4, b.width / b.height || 1.4))); sc.prepend(c); sc.querySelector('img') && sc.querySelector('img').remove();
    const A = Y.mods.goalhall.film(c, x); let t = 0, was = 0; F.film = A;
    const step = now => { if (F.film !== A || !c.isConnected) return; if (was && !document.hidden) t += Math.min(100, now - was) * (F.slow ? .5 : 1); was = now; A.draw(Math.min(t, A.end)); bar.style.width = Math.min(1, t / (A.end + 700)) * 100 + '%'; if (t >= A.end + 700) return over(); F.raf = requestAnimationFrame(step); };
    F.again = () => { cancelAnimationFrame(F.raf); clearTimeout(F.wait); t = was = 0; F.raf = requestAnimationFrame(step); }; F.raf = requestAnimationFrame(step); return true;
  }
  async function findGoals(F, d) {
    if (F.finding) return; F.finding = true;
    try {
      const g = F.g, on = day(g.date), rc = Y.ftRec(d, g) || {}, r = rc.rec, a = nm(r && r.home || (g.home ? d.club : g.opp)), b = nm(r && r.away || (g.home ? g.opp : d.club)), ks = [on + '|' + a + '|' + b, on + '|' + b + '|' + a];
      let I = {}; try { I = JSON.parse(localStorage.getItem('yagobi.gclip.idx') || '{}') || {}; } catch (_) { } const n = ks.reduce((s, k) => s + (+I[k] || 0), 0) + Y.goalPhos(d, on).length, sig = n + '|' + (r && r.ev ? r.ev.length : 0) + '|' + rc.full;
      if (!n || F.gsig === sig) return;
      await mods(['goalbook', 'goalclip', 'goalhall']);
      if (F.retired) return;
      const L = await Y.mods.goalhall.of(d, ks, r);
      if (F.retired) return;
      F.gsig = sig;
      const men = ((r && (g.home !== false ? r.hMen : r.aMen)) || []).filter(m => m && +m.goals > 0); if (men.length === 1 && +men[0].goals === +g.gf) L.forEach(x => { if (!x.who && !x.og) { x.full = nm(men[0].name); x.who = sur(x.full); } });   // the report names one scorer and no minutes: every goal is his
      if (L.length !== F.goals.length || F.at !== 'goal') F.goals = L.filter(x => (x.home ? x.hs : x.as) <= +g.gf);
    } catch (er) { diag('goals', er); } finally { F.finding = false; }
  }

  // ── the strip ────────────────────────────────────────────────
  const DRAW = { goal: drawGoal, paper: drawPaper, next: drawNext, round: (st, d, g) => { const M = Y.mods.roundrev; try { if (M && M.flow && round(d, g) && M.flow(st, d, g)) return true; } catch (er) { diag('roundrev', er); } return drawRound(st, d, g); } };
  const steps = (F, d) => ['res', F.goals.length && 'goal', (d.recent || []).length && 'paper', round(d, F.g) && 'round', nextOf(d) && 'next'].filter(Boolean);
  const label = (k, F, d) => k === 'goal' ? '다음: 골 ' + F.goals.length + '개 보기' : k === 'round' ? '다음: 라운드 리뷰' : k === 'next' ? '다음: ' + nextOf(d).opp + '전' : '다음: ' + NAME[k];
  const current = (box, F) => box._ffl === F && box._fe?.g === F.g && !F.retired;
  // Invite only when the filed score can still be picked. Never open a
  // neighbouring report from a replay, a quick result or an old result box.
  function pick9(d,F,end=[]) {
    const g=F.g;
    if(F.at!=='res'||!final(g)||!d?.club||!mine(d,g)||F.owner!==scope(d)||
       d.archive||d._rvArchived||d.noClub||Y.state?.noClub||Y.state?.mode==='report'||
       !iso(d.gameDate)||!Y.storyPick||Y.storyPick(d))return;
    const h=g.home, w=iso(g.date), gf=+g.gf, ga=+g.ga;
    const list=(Y.mcStore(d)?.list||[]).filter(r=>r&&day(r.date)===w&&(r.home===d.club||r.away===d.club));
    const r=list[0];
    if(list.length!==1||!r.id||r.live||r.done===false||r.friendly||Y.isFriendlyComp?.(r.comp)||
       (r.season||Y.seasonOfDate(w))!==d.season||(h?r.home:r.away)!==d.club||
       r.mineHome!=null&&!!r.mineHome!==h||g.comp&&norm(g.comp)!==norm(r.comp))return;
    const ref=Y.storyPick(d,{w,o:g.opp,h,c:r.comp||'',gf,ga,id:r.id,at:day(d.gameDate)});
    if(!ref)return;
    const id=String(r.id);
    if(gf-ga>=3||end.some(x=>x.k==='rec'&&(!x.s||x.s===d.season)))return id;
    if(gf>ga&&ga){
      // A tied minute cannot tell us who led first. Check only complete scores.
      const goals=ref.goals.filter(x=>!x.cancelled&&!x.void&&!x.so&&!x.shootout);
      if(goals.length===gf+ga&&goals.every(x=>typeof x.home==='boolean'&&+x.t>0&&Number.isFinite(+x.t))&&
         goals.filter(x=>x.home===h).length===gf){
        let margin=0;
        goals.sort((a,b)=>a.t-b.t);
        for(const [i,x] of goals.entries()){
          margin+=x.home===h?1:-1;
          if(margin<0&&+goals[i+1]?.t!==+x.t)return id;
        }
      }
    }
    const before=gf&&Y.mods.clubgoal?.base(d,r);
    if(before>=0&&before%100+gf>=100)return id;
  }
  function openPick9(d,F,id,box) {
    if(!id||F.owner!==scope(d))return;
    Y.loadMod('match642',()=>{
      const now=Y.data();
      if(!box.isConnected||box.closest('.out')||!current(box,F)||!now||scope(now)!==F.owner)return;
      const end=Y.mods.saga?.ended(now,F.g);
      if(pick9(now,F,end)!==id)return;
      const close=box.closest('.pms')?.querySelector('.pms-ok')||box.querySelector('.cb-x');
      if(close)Y.mods.match642?.openPick9(now,id,()=>close.click());
    });
  }
  // An FM acknowledgement or a visible web board is required. A candidate
  // alone (or a successful push) never creates a shortcut.
  function decision9(d,g) {
    const x=Y.loadJson(Y.careerKey(d,'dcshown'),null);
    if(!x?.id||x.date!==iso(g.date)||x.season!==d.season||x.club!==d.club||
       x.home!==g.home||norm(nm(x.opp))!==norm(nm(g.opp)))return;
    const m=d.liveMatch?.match,run=g.gcRun||g.gcStart||
      (m&&day(m.date)===x.date&&(m.gcRun||m.gcStart));
    if(run&&x.run&&String(run)!==x.run)return;
    return x;
  }
  function route9(d,F,end) {
    F.way=null;
    if(F.at!=='res'||F.owner!==scope(d)||!final(F.g)||!mine(d,F.g)||!Y.way9||
       d.noClub||Y.state.noClub||Y.state.mode==='report')return '';
    try {
      const x=Y.way9('decide','check')&&decision9(d,F.g);
      const id=Y.way9('pick','check')&&pick9(d,F,end);
      if(!x&&!id)return '';
      const k=x?'decide':'pick';
      if(!Y.way9(k,x&&id&&Y.way9('ask','check')?'only':''))return '';
      F.way={k,id:x?x.id:id};
      return '<button type="button" data-way9="'+k+'">'+(x?'결정의 전과 후를 봐요':'‘내 한 경기’로 남겨요')+'&nbsp;→</button>';
    }catch(err){diag('route',err);return '';}
  }
  function jump9(box,F,k) {
    const d=Y.data(),a=F.way;
    if(!d||!a||a.k!==k||!current(box,F)||F.at!=='res'||F.owner!==scope(d))return;
    if(k==='pick')return openPick9(d,F,a.id,box);
    Y.loadDecide(m=>{
      const now=Y.data();
      if(!box.isConnected||box.closest('.out')||!current(box,F)||F.way!==a&&F.way?.id!==a.id||
         F.owner!==scope(now)||d.season!==now.season||decision9(now,F.g)?.id!==a.id)return;
      const close=box.closest('.pms')?.querySelector('.pms-ok')||box.querySelector('.cb-x');
      if(close){ close.click(); m.open(now.season,a.id); }
    });
  }
  function strip(box, F, d) {
    if (!current(box, F)) return;
    const card = box.querySelector('.fe'); if (!card) return; let el = card.querySelector('.ffl'); F.S = steps(F, d); if (!F.S.includes(F.at)) F.S.splice(1, 0, F.at);
    if (!el) { el = document.createElement('div'); el.className = 'ffl'; card.append(el); card.classList.add('has-ffl'); }
    const i = F.S.indexOf(F.at), nx = F.S[i + 1], foc = el.contains(document.activeElement) ? document.activeElement.getAttribute('data-ffl') : null;
    let end = []; try { end = F.at === 'res' && Y.mods.saga ? Y.mods.saga.ended(d, F.g) : []; } catch (er) { diag('saga', er); }
    const html = route9(d,F,end) + (end.length ? '<div class="ffl-end">' + end.map(x => '<p><small>이어 온 이야기</small><b>' + e(x.t) + '</b><i aria-hidden="true">' + [...x.m].map(c => '<u class="' + c + '">' + ({ D: '무', L: '패', O: '0' }[c] || '') + '</u>').join('') + '<u class="y">' + (x.k === 'opp' || x.k === 'away' ? '승' : x.k === 'rec' ? '★' : '골') + '</u></i></p>').join('') + '</div>' : '') + '<nav aria-label="경기 뒤 순서">' + F.S.map((k, j) => '<button type="button" data-ffl="' + k + '" class="' + (j < i ? 'd' : j === i ? 'o' : '') + '"' + (k === 'round' && Y.fresh7?.() ? ' title="닫은 뒤에는 시즌 전망에서 다시 봐요."' : '') + (j === i ? ' aria-current="step"' : '') + '>' + NAME[k] + '</button>').join('') + '</nav>' + (nx || F.at === 'next' ? '<button type="button" class="ffl-go1" data-ffl="' + (nx || 'prep') + '">' + e(nx ? label(nx, F, d) : '경기 준비 열기') + '</button>' : '');
    if (el._h !== html) { el.innerHTML = el._h = html; const b = el.querySelector('.ffl-go1'); if (b) requestAnimationFrame(() => { if (b.isConnected) ink(b); }); if (foc) { const z = el.querySelector('[data-ffl="' + foc + '"]') || b; if (z) z.focus({ preventScroll: true }); } }
  }
  function ink(b) { // black or white words on the button, whichever reads better on the set's own colour
    // Measure once just before paint. A replaced result can no longer force a layout.
    const bg = getComputedStyle(b).backgroundColor;
    const m = (bg.match(/[\d.]+/g) || []).slice(0, 3).map(Number), f = m.map(v => (/^color/.test(bg) ? v : v / 255)).map(v => v <= .04 ? v / 12.9 : ((v + .055) / 1.055) ** 2.4), L = .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; b.style.color = L > .19 ? '#15120b' : '#fff'; }
  function leave(F) {
    stopGoal(F);
    if (!F.st) return;
    const v = F.st.querySelector('.rr');
    if (v && Y.mods.roundrev) Y.mods.roundrev.drop(v);
    F.st.remove();
    F.st = null;
  }
  function go(box, k, pending = false) {
    const F = box._ffl, d = Y.data() || F.d, card = box.querySelector('.fe'); if (!card) return;
    if (k === 'prep') { box.querySelector('.cb-x').click(); Y.prepNext(); return; }
    leave(F); F.held = false;
    if (k !== 'goal' || F.at === 'goal' && !F.resumeGoal) F.gi = 0;
    F.resumeGoal = pending;
    F.at = k;
    const under = card.querySelectorAll('.mra-hero, .fe-r, .fe-ft');
    if (k !== 'res') { const st = document.createElement('div'); st.className = 'ffl-st is-' + k; st.tabIndex = -1; card.insertBefore(st, card.querySelector('.ffl')); F.st = st; let ok = false; try { ok = DRAW[k](st, d, F.g, F); } catch (er) { diag(k, er); } if (!ok) { st.remove(); F.st = null; F.at = 'res'; } }
    under.forEach(x => { x.inert = !!F.st; }); card.classList.toggle('ffl-on', !!F.st); card.classList.toggle('ffl-paper', F.at === 'paper'); strip(box, F, d);
  }
  function click(ev) {
    const box = ev.currentTarget, F = box._ffl, t = ev.target; if (!t.closest || !F) return; let b; const own = t.closest('.ffl, .ffl-st'); if (!own) return;
    if ((b=t.closest('[data-way9]')))jump9(box,F,b.dataset.way9);
    else if ((b = t.closest('[data-ffl]'))) go(box, b.getAttribute('data-ffl')); else if ((b = t.closest('[data-ffl-g]'))) { F.gi = +b.getAttribute('data-ffl-g'); F.held = true; drawGoal(F.st, Y.data() || F.d, F.g, F); }
    else if (t.closest('[data-ffl-again]')) { F.held = true; if (F.again && F.film) F.again(); else drawGoal(F.st, Y.data() || F.d, F.g, F); } else if ((b = t.closest('[data-ffl-slow]'))) { F.slow = !F.slow; b.setAttribute('aria-pressed', F.slow); }
    else if (t.closest('[data-ffl-all]')) Y.openPaper(Y.data() || F.d, F.g); else return;
    ev.stopPropagation();
  }
  function dock(box) {
    const o = box._fe;
    if (!o || !o.g || !box.querySelector('.fe')) return;
    css();
    const d = Y.data() || o.d, old = box._ffl, swap = old && old.g !== o.g;
    // The box owns the listener and clock. Each result owns its pages and pending reads.
    if (!old) {
      box.addEventListener('click', click, true);
      schedule(typeof WeakRef === 'function' ? new WeakRef(box) : { deref: () => box });
    } else if (swap) {
      old.retired = true;
      leave(old);
    }
    if (!old || swap) box._ffl = { owner: scope(o.d), g: o.g, goals: [], at: 'res', gi: 0, shown: old?.shown };
    const F = box._ffl;
    F.d = o.d;
    F.ver = '';
    try { noteField(box, F, d); } catch (err) { diag('note', err); }
    if (!Y.mods.saga) mods(['tale', 'saga']).then(() => { if (box.isConnected) strip(box, F, Y.data() || F.d); }).catch(er => diag('saga', er));
    if (swap) {
      // Keep the selected goal page, with no stale frames while its new list loads.
      if (old.at === 'goal') {
        F.gi = old.gi;
        go(box, 'goal', true);
      } else go(box, steps(F, d).includes(old.at) ? old.at : 'res');
    } else strip(box, F, d);
    findGoals(F, d).then(() => {
      if (!current(box, F) || (!box.isConnected && F.shown)) return;
      if (F.resumeGoal && !F.finding) return go(box, F.goals.length ? 'goal' : 'res');
      strip(box, F, Y.data() || F.d);
    });
  }
  // Waiting cards belong to the queue. The clock must not own a closed card or its data.
  function schedule(ref) { setTimeout(() => tick(ref), 4000); }
  function tick(ref) {
    const box = ref.deref();
    if (!box) return;
    if (box.classList?.contains('out')) { stopGoal(box._ffl); return; }
    const F = box._ffl; if (box.isConnected) F.shown = true; else if (F.shown || (F.n = (F.n || 0) + 1) > 900) { stopGoal(F); return; }   // the card may wait behind another window before it is put on the page
    const d = Y.data() || F.d, v = d.version + '|' + (d.recent || []).length + '|' + localStorage.getItem('yagobi.gclip.idx');
    if (box.isConnected && (v !== F.ver || F.redo) && !document.hidden) {
      if (F.ver !== v) {
        try {
          noteField(box, F, d);
          if (F.at === 'next' && F.st) recall(F.st, d, nextOf(d), F);
        } catch (err) { diag('notes', err); }
      }
      F.ver = v; findGoals(F, d).then(() => { if (!current(box, F)) return; strip(box, F, d); if (F.at === 'paper' && F.redo && !Y.npWant(d, F.g)) go(box, 'paper'); }); }
    schedule(ref);
  }

  let done = false;
  function css() {
    if (done) return; done = true; const s = document.createElement('style'); s.id = 'ffl-css'; s.textContent = `
.fe .ffl-note,.fe .ffl-memory{color:inherit;background:color-mix(in srgb,currentColor 7%,transparent);border:1px solid color-mix(in srgb,currentColor 24%,transparent);border-radius:8px;box-sizing:border-box;min-width:0}
.fe .ffl-note{flex:none;display:flex;gap:6px;align-items:center;margin:10px 0 0;padding:0 12px}
.fe .ffl-note:focus-within{outline:2px solid currentColor;outline-offset:-2px}
.fe .ffl-note textarea{min-width:0;flex:1 1 auto;width:100%;min-height:44px;max-height:116px;field-sizing:content;resize:none;overflow:auto;overflow-wrap:anywhere;white-space:pre-wrap;scrollbar-width:thin;box-sizing:border-box;border:0;box-shadow:none;outline:none;margin:0;padding:10px 0;background:transparent;color:inherit;font-weight:500;font-family:inherit;font-size:16px;line-height:24px}
.fe .ffl-note textarea::placeholder{color:inherit;opacity:.72}
.fe .ffl-note span{font-size:13px;font-weight:600;color:inherit;opacity:.85;white-space:nowrap}
.fe .ffl-memory{border-left:4px solid currentColor;padding:14px 18px;margin:0 100px 20px 0;text-align:left}
.fe .ffl-memory strong{font-size:15px;color:inherit;opacity:.85;line-height:1.5}
.fe .ffl-memory p{margin:4px 0 0!important;font-size:18px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;color:inherit}
@media(max-width:860px){.fe .ffl-memory{margin:0 0 14px;padding:10px 14px}.fe .ffl-memory p{font-size:16px}.fe .is-next .ffl-nx{display:flex;flex-direction:column;gap:14px;padding:20px 16px}.fe .is-next .ffl-in{padding:0;overflow:visible}.fe .is-next .ffl-big{min-height:0;padding:16px}.fe .is-next .ffl-big h2{font-size:26px}.fe .is-next .ffl-big>div{margin-top:10px;gap:16px}.fe .is-next .ffl-big .ffl-c{width:48px;height:48px}}
.fe .is-next .ffl-big{background-color:#30435e}
@media(max-width:860px){html[data-theme=light] .fe .ffl{background:#f6f7fa;color:#15243a}html[data-theme=light] .fe .ffl nav button{color:#33445d}html[data-theme=light] .fe .ffl nav .o{color:#13284a;border-top-color:#2854a4}}
.cb-card.mrcard.fe.has-ffl{grid-template-rows:minmax(0,1fr) auto auto;height:min(96vh,calc(clamp(460px,max(66vh,min(790px,93vh)),920px) + 58px))!important}
.has-ffl>.mra-hero{grid-area:1/1/3/2}.has-ffl>.fe-r{grid-area:1/2}.has-ffl>.fe-ft{grid-area:2/2}
body:has(.matchres .has-ffl) #popAll{display:none!important}
.ffl{grid-column:1/-1;grid-row:3;display:flex;align-items:center;gap:24px;padding:12px 36px 14px;border-top:1px solid var(--fl);background:color-mix(in srgb,currentColor 4%,transparent);min-width:0;z-index:4;position:relative}
.fe .ffl>[data-way9]{flex:1 0 100%;text-align:left;padding:5px 0;background:none;border:0;color:inherit;font-size:14px;font-weight:700;text-decoration:underline;text-underline-offset:4px;word-break:keep-all;cursor:pointer}
.ffl:has(.ffl-end,[data-way9]){flex-wrap:wrap;row-gap:8px}.ffl-end{flex:1 0 100%;display:flex;gap:8px 40px;flex-wrap:wrap}.fe .ffl-end p{margin:0;display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:18px;line-height:1.35}.ffl-end small{font-size:14px;color:var(--fs)}.ffl-end i{display:flex;gap:4px;font-style:normal}.ffl-end u{min-width:24px;height:24px;padding:0 4px;border-radius:5px;display:grid;place-items:center;text-decoration:none;font-size:13px;font-weight:700;background:color-mix(in srgb,currentColor 16%,transparent)}.ffl-end .y{background:#f2b134;color:#1a1408}.ffl nav{flex:1;display:flex;gap:8px;min-width:0}.fe .ffl nav button{flex:1;min-width:0;max-width:240px;padding:9px 0 5px;border:0;border-top:4px solid var(--fl);background:none;color:var(--fs);font-size:15px;font-weight:500;text-align:left;white-space:nowrap}.fe .ffl nav .d{border-color:color-mix(in srgb,var(--fg) 55%,transparent);color:inherit}.fe .ffl nav .o{border-color:var(--fg);color:inherit;font-weight:800}.fe .ffl nav button:hover{color:inherit;border-color:color-mix(in srgb,var(--fg) 75%,transparent)}
.fe .ffl-go1{flex:none;min-height:46px;max-width:44%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 24px;border:0;border-radius:10px;background:var(--fg);font-size:17px;font-weight:800}.fe .ffl-go1:hover{filter:brightness(1.07)}.fe :is(.ffl,.ffl-st) button:focus-visible{outline:3px solid var(--fg);outline-offset:2px}
.ffl-st{grid-column:1/-1;grid-row:1/3;z-index:3;min-width:0;min-height:0;overflow:hidden auto;scrollbar-width:thin;outline:0;background:var(--fbg,var(--b121a26,var(--uin9,#121a26)));color:var(--tpi,var(--ink));font-size:16px;line-height:1.5;word-break:keep-all;display:grid}.ffl-st>div{min-width:0;min-height:0}.ffl-st :is(h2,h3,ul,ol,dl,dd,figure){margin:0;padding:0;list-style:none}.ffl-st h3{font-size:18px;font-weight:800;margin-bottom:12px}.fe .ffl-st h3 small{display:inline;font-size:15px;font-weight:500;color:var(--fs);margin-left:8px}
.fe.ffl-on>:is(.mra-hero,.fe-r,.fe-ft){visibility:hidden}.fe.ffl-paper .cb-x{color:#1b1a17!important;background:#e9e4d8!important;border-color:#bdb5a3!important}
.ffl-c{flex:none;width:28px;height:28px;display:inline-grid;place-items:center}.ffl-c img{width:100%;height:100%;object-fit:contain}
.ffl-go{display:grid;grid-template-columns:minmax(0,1fr) minmax(270px,340px)}.ffl-sc{position:relative;background:#2c7a40;min-height:240px;overflow:hidden}.ffl-sc :is(canvas,img){position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.ffl-sc img{object-fit:contain;background:#101215}.ffl-bar{position:absolute;left:0;right:0;bottom:0;height:5px;background:rgba(0,0,0,.35)}.ffl-bar i{display:block;height:100%;width:0;background:#ffe14a}
.ffl-go>section{padding:54px 28px 24px;display:flex;flex-direction:column;min-height:0;overflow:auto}.ffl-go section>p{color:var(--fs)}.ffl-go h2{font-size:60px;font-weight:900;line-height:1.1;letter-spacing:-.03em}.ffl-man{display:flex;align-items:center;gap:14px;margin:18px 0}.ffl-man .ffl-f{flex:none;width:64px;height:64px;border-radius:50%;overflow:hidden;object-fit:cover;object-position:50% 12%;display:grid;place-items:center;font-size:22px;background:color-mix(in srgb,currentColor 14%,transparent)}.ffl-man b{display:block;font-size:22px;font-weight:800;line-height:1.25;overflow-wrap:anywhere}.ffl-man span{color:var(--fs)}
.ffl-st dl>div{display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-top:1px solid var(--fl)}.ffl-st dt{color:var(--fs)}.ffl-st dd{font-weight:800;text-align:right}.ffl-gs{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.ffl-ctl{display:flex;gap:8px;margin-top:auto;padding-top:18px}.ffl-st :is(.ffl-gs,.ffl-ctl) button{min-height:40px;padding:0 15px;border:1px solid var(--fl);border-radius:8px;background:color-mix(in srgb,currentColor 8%,transparent);color:inherit;font-size:15px;font-weight:700}.ffl-st button[aria-pressed=true]{border-color:var(--fg);box-shadow:inset 0 0 0 1px var(--fg)}
.ffl-pp{background:#efebe1;color:#1b1a17;padding:20px 40px 18px;display:flex;flex-direction:column;font-family:"Yagobi Paper Serif","Batang","Noto Serif KR",serif}.ffl-pp header{display:flex;align-items:baseline;gap:20px;border-bottom:4px double #1b1a17;padding:0 0 8px}.ffl-pp header span{padding-right:88px}.ffl-pp header b{font-size:25px;font-weight:900}.ffl-pp header span{margin-left:auto;font-size:16px}
.ffl-pg{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,36%);gap:36px;padding-top:18px;overflow:hidden auto}.ffl-pt{max-width:760px;align-self:start}.ffl-pt h2{font-size:clamp(32px,3.1vw,46px);font-weight:900;line-height:1.24;letter-spacing:-.03em;margin-bottom:10px;text-wrap:balance}.ffl-pt p{font-size:18px;line-height:1.68;margin-top:12px!important}.ffl-pt .dek{font-weight:700;margin-top:0!important;color:#4b463c}
.ffl-pg img{display:block;width:100%;aspect-ratio:3/2;object-fit:cover}.ffl-pg img.mono{filter:grayscale(1)}.ffl-pg figcaption{font-size:14px;color:#5a5448;margin-top:6px}.ffl-pg dl{margin-top:14px;border-top:2px solid #1b1a17;font-family:inherit}.ffl-pp dl>div{border-color:#cfc8b8;padding:7px 0}.ffl-pp dt{color:#4b463c}.ffl-pp footer{display:flex;align-items:baseline;gap:20px;padding-top:10px}.ffl-pp footer span{margin-left:auto;font-size:15px;color:#5a5448}.ffl-pp footer button{padding:6px 0;border:0;background:none;color:#1b1a17;font-family:inherit;font-size:17px;font-weight:800;text-decoration:underline;text-underline-offset:5px}.ffl-w{margin:auto!important;font-size:19px}
.ffl-rd{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(330px,1fr);gap:36px;padding:26px 36px 20px}.ffl-rd>section{min-width:0;display:flex;flex-direction:column;min-height:0}.ffl-ph{display:grid;grid-template-columns:1fr 1fr;gap:14px;flex:1 1 auto;min-height:210px}.ffl-ph:has(>:only-child){grid-template-columns:1fr}.ffl-ph figure{border-radius:12px;overflow:hidden;background-size:cover;background-position:center;color:#fff;padding:16px;display:flex;flex-direction:column;text-shadow:0 1px 4px rgba(0,0,0,.7)}.ffl-ph figure>div{display:flex;align-items:center;gap:10px;font-size:17px}.ffl-ph .ffl-c{width:36px;height:36px}.ffl-ph figcaption{margin-top:auto}.ffl-ph strong{display:block;font-size:24px;font-weight:800;line-height:1.3;text-wrap:balance}.ffl-ph span{font-size:16px}
.ffl-gm{display:grid;grid-template-columns:1fr 1fr;gap:0 28px;padding-top:12px!important}.ffl-gm li{display:grid;grid-template-columns:minmax(0,1fr) 24px 46px 24px minmax(0,1fr);align-items:center;gap:6px;min-height:38px;border-top:1px solid var(--fl);font-size:15px}.ffl-gm li:nth-child(-n+2){border-top:0}.ffl-gm .ffl-c{width:24px;height:24px}.ffl-gm b{text-align:center;font-weight:800}.ffl-gm span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ffl-gm span:first-child{text-align:right}
.ffl-tb{padding-right:26px}.ffl-tb li{display:grid;grid-template-columns:26px 28px minmax(0,1fr) auto auto 58px;align-items:center;gap:10px;min-height:46px;padding:0 10px;border-top:1px solid var(--fl)}.ffl-tb li.cut{border-top:3px double var(--fl)}.ffl-tb li.me{background:color-mix(in srgb,var(--fg) 17%,transparent);border-radius:8px;font-weight:800}.ffl-tb li>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ffl-tb i:not(.ffl-c){font-style:normal;font-size:14px;color:var(--fs);font-weight:500}.ffl-tb strong{text-align:right}.ffl-tb em{font-style:normal;font-size:14px;font-weight:700}.ffl-tb .up{color:color-mix(in srgb,#22b566 62%,currentColor)}.ffl-tb .dn{color:color-mix(in srgb,#f0564a 62%,currentColor)}.ffl-tb>p{margin-top:16px!important;font-size:17px}
.ffl-nx{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:36px;padding:28px 36px 24px}.ffl-big{border-radius:14px;padding:28px 30px;color:#fff;background:linear-gradient(rgba(10,12,16,.62),rgba(10,12,16,.3) 45%,rgba(10,12,16,.82)),url(/np-stad.webp) center/cover;display:flex;flex-direction:column;min-height:300px;min-width:0}.ffl-big>p{color:#ffd57a;font-size:17px;font-weight:700}.ffl-big h2{font-size:clamp(34px,3.2vw,50px);font-weight:900;line-height:1.2;letter-spacing:-.03em;margin-top:8px;overflow-wrap:anywhere}.ffl-big>div>b{white-space:nowrap}.ffl-big>div{margin-top:auto;display:flex;align-items:center;gap:26px;font-size:22px}.ffl-big .ffl-c{width:92px;height:92px}
.ffl-in{min-width:0;padding-right:26px;overflow:auto;scrollbar-width:thin}.ffl-5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-bottom:26px!important}.ffl-5 li{position:relative;text-align:center;padding:10px 4px 9px;border-radius:8px;background:color-mix(in srgb,currentColor 7%,transparent);border-bottom:4px solid color-mix(in srgb,currentColor 38%,transparent);min-width:0}.ffl-5 .rW{border-color:#2fa36b}.ffl-5 .rL{border-color:#dc5a4c}.ffl-5 b{display:block;font-size:20px;font-weight:800}.ffl-5 span{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fe .ffl-5 small{display:block;margin:2px 0 0;font-size:14px;color:var(--fs)}
.ffl-la{margin-bottom:20px!important}.ffl-la li{display:flex;align-items:center;gap:12px;min-height:46px;border-top:1px solid var(--fl);min-width:0}.ffl-la b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fe .ffl-la small{margin:0 0 0 auto;font-size:15px;color:var(--fs);white-space:nowrap}.ffl-la span{color:var(--fs);white-space:nowrap}.fe .ffl-tip{font-size:17px;line-height:1.55;padding:3px 0}.fe .ffl-tip.st{font-weight:700}
@media(max-height:860px),(max-width:1240px){.ffl{padding:9px 26px 11px;gap:18px}.fe .ffl-go1{min-height:42px;font-size:16px}.ffl-pp{padding:14px 30px 12px}.ffl-pt p{font-size:16.5px;line-height:1.6;margin-top:8px!important}.ffl-pt h2{font-size:clamp(28px,2.8vw,38px)}.ffl-rd,.ffl-nx{padding:20px 26px 16px;gap:26px}.ffl-tb li{min-height:40px}.ffl-gm li{min-height:32px}.ffl-ph{min-height:170px}.ffl-ph strong{font-size:20px}.ffl-go h2{font-size:48px}.ffl-go>section{padding:44px 22px 18px}.ffl-man{margin:12px 0}.ffl-5{margin-bottom:18px!important}.ffl-la li{min-height:40px}.ffl-big .ffl-c{width:72px;height:72px}}
@media(min-height:1200px) and (min-width:1900px){.ffl-st{font-size:18px}.fe .ffl nav button{font-size:17px}.ffl-st h3{font-size:21px}.ffl-pt p{font-size:20px}.ffl-tb li{min-height:58px}.ffl-gm li{min-height:46px;font-size:17px}.ffl-ph strong{font-size:29px}.ffl-la li{min-height:60px}.fe .ffl-tip,.ffl-tb>p{font-size:19px}.ffl-5 b{font-size:24px}.ffl-5 span{font-size:16px}.ffl-tb i:not(.ffl-c),.ffl-tb em{font-size:16px}.fe .ffl-la small{font-size:16px}}
@media(max-width:860px){.cb-card.mrcard.fe.has-ffl{height:auto!important}.ffl{position:sticky;bottom:0;background:var(--fbg,var(--uin9,#121a26));flex-wrap:wrap}.ffl nav{flex-basis:100%}.fe .ffl-go1{max-width:100%;margin-left:auto}.fe.ffl-on>:is(.mra-hero,.fe-r,.fe-ft){display:none}.ffl-go,.ffl-pg,.ffl-rd,.ffl-nx{grid-template-columns:minmax(0,1fr)}.ffl-sc{aspect-ratio:16/11}.ffl-gm{grid-template-columns:1fr}}`;
    document.head.appendChild(s);
  }
  Y.mods.ftflow = { dock, _: { round, tales, tips, go } };
})();
