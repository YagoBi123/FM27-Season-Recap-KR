/* 야고비 6.2 · 기록실 › 라이벌 › 🧑‍💼 감독 맞대결 (mod-mgrh2h.js, mgr-h2h-v1; 6.2 확장팩 ⑥, jacob 12-11 "골 2D까지 4개 다")
 * 상대 팀이 아니라 상대 '감독'과의 전적. 감독이 팀을 옮겨도 이어서 센다.
 * 기록: 끝난 경기(d.lastMatch, FM이 보여 주는 홈 · 원정 감독 이름 — DLL mgr-h2h-v1)를 하루 한 번 이하로 한 줄씩 남긴다.
 *   감독 이름이 비어 있으면(대행 · 못 읽음) 건너뛴다. 저장 안 하고 다시 한 경기(FM 마지막 경기보다 뒤 날짜)는 지운다.
 * 화면: 3번 이상 만난 감독만 · 😈 제일 까다로운 / 🍯 만나면 잘 풀린 / ⚔️ 제일 많이 만난 + 표 + 다음 경기 재회 한 줄 (Y.mods.mgrh2h.next).
 * 읽기 · 안내만. 시작할 때 불러오지 않는다: app.js는 '새로 끝난 경기에 감독 이름이 있을 때'만 부른다. 경기 중에는 아무것도 안 한다.
 * 저장 값: careerKey 'mgrh2h' { v:1, list:[{k, date, mgr, opp, home, gf, ga}] } (최대 400경기), careerKey 'mgrh2h.last' (마지막으로 본 경기).
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.mgrh2h) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cn = function (n) { try { return Y.cleanName ? Y.cleanName(n || '') : String(n || '').trim(); } catch (e) { return String(n || ''); } };
  var day = function (s) { return String(s || '').slice(0, 10); };
  var md = function (s) { s = day(s); return s ? (+s.slice(5, 7)) + '.' + (+s.slice(8, 10)) : ''; };
  var MIN = 3;
  function key(d) { return Y.careerKey(d, 'mgrh2h'); }
  function load(d) { var s = null; try { s = Y.loadJson(key(d), null); } catch (e) { } if (!s || !Array.isArray(s.list)) s = { v: 1, list: [] }; return s; }
  function save(d, s) { try { localStorage.setItem(key(d), JSON.stringify(s)); } catch (e) { } }
  function lastKey(lm) { return day(lm.date) + '|' + cn(lm.home) + '|' + cn(lm.away); }
  function mgrName(n) { n = String(n || '').trim(); return n && !/^(-|–|없음|none|vacant)$/i.test(n) ? n : ''; }
  // Record the match FM names as its last played one (once). Called by app.js only when it has a manager name and is new.
  function tick(d) {
    if (!d || !d.club || (Y.matchOn && Y.matchOn())) return false;
    var lm = d.lastMatch; if (!lm || !lm.done || !lm.date) return false;
    var mine = lm.mineHome != null ? !!lm.mineHome : cn(lm.home) === cn(d.club), k = lastKey(lm);
    try { localStorage.setItem(Y.careerKey(d, 'mgrh2h.last'), k); } catch (e) { }
    var S = load(d), ch = false, last = day(lm.date);
    // a match played again without saving: anything after FM's own newest match goes
    var n0 = S.list.length; S.list = S.list.filter(function (r) { return r.date <= last; }); if (S.list.length !== n0) ch = true;
    var mgr = mgrName(mine ? lm.aMgr : lm.hMgr), gf = parseInt(mine ? lm.hs : lm['as'], 10), ga = parseInt(mine ? lm['as'] : lm.hs, 10);
    if (mgr && !isNaN(gf) && !isNaN(ga)) {
      var row = { k: k, date: last, mgr: mgr, opp: cn(mine ? lm.away : lm.home), home: mine, gf: gf, ga: ga, comp: lm.comp || '' };
      var i = -1; S.list.forEach(function (r, j) { if (r.k === k) i = j; });
      if (i < 0) { S.list.push(row); ch = true; } else if (S.list[i].gf !== gf || S.list[i].ga !== ga || S.list[i].mgr !== mgr) { S.list[i] = row; ch = true; }
      if (S.list.length > 400) S.list = S.list.slice(-400);
    }
    if (ch) { S.list.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }); save(d, S); }
    return ch;
  }
  function model(d) {
    var S = load(d), by = {};
    S.list.forEach(function (r) {
      var m = by[r.mgr] || (by[r.mgr] = { mgr: r.mgr, n: 0, w: 0, dr: 0, l: 0, gf: 0, ga: 0, clubs: [], games: [] });
      m.n++; m.gf += r.gf; m.ga += r.ga; if (r.gf > r.ga) m.w++; else if (r.gf < r.ga) m.l++; else m.dr++;
      if (m.clubs[m.clubs.length - 1] !== r.opp) m.clubs.push(r.opp); m.games.push(r);
    });
    var all = Object.keys(by).map(function (k) { var m = by[k]; m.pts = (m.w * 3 + m.dr) / (m.n * 3); m.wr = Math.round(m.w / m.n * 100); return m; });
    return { all: all, big: all.filter(function (m) { return m.n >= MIN; }), total: S.list.length };
  }
  function rec(m) { return m.n + '전 ' + m.w + '승 ' + m.dr + '무 ' + m.l + '패'; }
  function clubs(m) { var c = m.clubs.filter(function (x, i, a) { return a.indexOf(x) === i; }); return c.length > 1 ? c.slice(0, -1).join(' · ') + ' → ' + c[c.length - 1] : c[0] || ''; }
  // next match: the opponent's manager (the one we last met with that club) is someone we've met 2+ times
  function next(d) {
    try {
      var g = (d.next || [])[0]; if (!g || !g.opp) return null; var M = model(d), opp = cn(g.opp), cur = null;
      M.all.forEach(function (m) { var last = m.games[m.games.length - 1]; if (last.opp === opp && (!cur || last.date > cur.games[cur.games.length - 1].date)) cur = m; });
      if (!cur || cur.n < 2) return null;
      var old = cur.clubs.filter(function (c) { return c !== opp; });
      return { g: g, m: cur, text: md(g.date) + ' ' + opp + '전 — ' + (old.length ? old[old.length - 1] + ' 때 만났던 ' : '') + cur.mgr + ' 감독과 다시 만나요. 지금까지 ' + rec(cur) + '.' };
    } catch (e) { return null; }
  }
  function html(d) {
    addCss();
    var M = model(d), L = M.big.slice();
    var nx = next(d), nxH = nx ? '<p class="mh-next">🎬 ' + esc(nx.text) + '</p>' : '';
    var note = '<p class="mh-note">FM이 보여 주는 상대 감독 이름과 우리 경기 결과만 써요. 감독이 없던 경기(대행 등)는 건너뛰어요. 야고비를 켜 두고 치른 경기부터 모여요.</p>';
    if (!L.length) {
      var near = M.all.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 4);
      return '<div class="card mh-card"><h3>🧑‍💼 감독 맞대결<small>' + MIN + '번 이상 만난 감독만 · 감독이 팀을 옮겨도 이어서 셈</small></h3>'
        + '<p class="empty">아직 ' + MIN + '번 넘게 만난 감독이 없어요. 경기를 치를 때마다 상대 감독 이름을 모아요' + (M.total ? ' (지금 ' + M.total + '경기 모음)' : '') + '.</p>'
        + (near.length ? '<p class="mh-sub">곧 채워질 감독: ' + near.map(function (m) { return '<b>' + esc(m.mgr) + '</b> ' + m.n + '번'; }).join(' · ') + '</p>' : '') + nxH + note + '</div>';
    }
    var tough = L.filter(function (m) { return m.l > m.w; }).sort(function (a, b) { return a.pts - b.pts || b.n - a.n; })[0];
    var easy = L.filter(function (m) { return m.w > m.l && m !== tough; }).sort(function (a, b) { return b.pts - a.pts || b.n - a.n; })[0];
    var most = L.filter(function (m) { return m !== tough && m !== easy; }).sort(function (a, b) { return b.n - a.n; })[0] || (!tough && !easy ? L.slice().sort(function (a, b) { return b.n - a.n; })[0] : null);   // never the same man on two tiles
    var tile = function (ic, t, m, sub) { return m ? '<div class="mh-tile"><small>' + ic + ' ' + t + '</small><b>' + esc(m.mgr) + '</b><i>' + rec(m) + ' · ' + esc(sub(m)) + '</i></div>' : ''; };
    var tiles = tile('😈', '제일 까다로운 감독', tough, clubs) + tile('🍯', '만나면 잘 풀린 감독', easy, function (m) { return clubs(m) + ' · 득실 ' + m.gf + '-' + m.ga; }) + tile('⚔️', '제일 많이 만난 감독', most, clubs);
    L.sort(function (a, b) { return b.n - a.n || a.pts - b.pts; });
    var form = function (m) { return m.games.slice(-5).map(function (r) { var c = r.gf > r.ga ? 'w' : r.gf < r.ga ? 'l' : 'd'; return '<i class="mh-f mh-' + c + '" title="' + esc(md(r.date) + ' ' + r.opp + ' ' + r.gf + '-' + r.ga) + '">' + (c === 'w' ? '승' : c === 'l' ? '패' : '무') + '</i>'; }).join(''); };
    var rows = L.slice(0, 20).map(function (m) {
      var wc = m.wr >= 50 ? 'mh-ok' : m.l > m.w ? 'mh-bad' : '';
      return '<tr><td><b>' + esc(m.mgr) + '</b></td><td>' + esc(clubs(m)) + '</td><td class="n">' + m.n + '</td><td class="n">' + m.w + '-' + m.dr + '-' + m.l + '</td><td class="n ' + wc + '">' + m.wr + '%</td><td class="n">' + m.gf + '-' + m.ga + '</td><td>' + form(m) + '</td></tr>';
    }).join('');
    return '<div class="card mh-card"><h3>🧑‍💼 감독 맞대결<small>' + MIN + '번 이상 만난 감독 ' + L.length + '명 · 감독이 팀을 옮겨도 이어서 셈</small></h3>'
      + '<div class="mh-tiles">' + tiles + '</div>'
      + '<table class="mh-t"><thead><tr><th>상대 감독</th><th>거친 팀</th><th class="n">경기</th><th class="n">승-무-패</th><th class="n">우리 승률</th><th class="n">득실</th><th>최근</th></tr></thead><tbody>' + rows + '</tbody></table>'
      + nxH + note + '</div>';
  }
  var css = false;
  function addCss() {
    if (css) return; css = true; var s = document.createElement('style'); s.id = 'mh-css';
    s.textContent = [
      '.mh-card h3 small{margin-left:8px}.mh-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin:0 0 10px}@media (max-width:1000px){.mh-tiles{grid-template-columns:1fr}}',
      '.mh-tile{background:var(--panel2,rgba(var(--uin24r, 127, 127, 127), .06));border:1px solid var(--line);border-radius:8px;padding:8px 10px;min-width:0}.mh-tile small{display:block;color:var(--muted);font-size:12px;font-weight:700}',
      '.mh-tile b{display:block;font-size:16px;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mh-tile i{display:block;font-style:normal;font-size:12.5px;color:var(--muted)}',
      '.mh-t{width:100%;max-width:980px;border-collapse:collapse;font-size:13px}.mh-t th{color:var(--muted);font-size:11.5px;font-weight:700;text-align:left;padding:4px 6px;border-bottom:1px solid var(--line)}.mh-t td{padding:5px 6px;border-bottom:1px solid var(--line)}',
      '.mh-t .n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.mh-ok{color:var(--ok,var(--uic5_14_1, #3fbf7f))}.mh-bad{color:var(--bad,var(--uic1_13_2, #e5604f))}',
      '.mh-f{display:inline-block;width:18px;height:18px;line-height:18px;text-align:center;border-radius:4px;font-style:normal;font-size:11px;font-weight:700;margin-right:2px;color:#fff}.mh-w{background:var(--uic5_12_1, #2f9e62)}.mh-d{background:var(--uin25, #7d8590)}.mh-l{background:var(--uic1_12_2, #c9474a)}',
      '.mh-next{margin:10px 0 0;padding:8px 10px;border-radius:8px;background:var(--panel2,rgba(var(--uin24r, 127, 127, 127), .06));border:1px solid var(--line);font-size:13px}',
      '.mh-sub{font-size:13px;margin:4px 0 0}.mh-note{margin:8px 0 0;font-size:12px;color:var(--muted)}'
    ].join('');
    document.head.appendChild(s);
  }
  Y.mods.mgrh2h = { tick: tick, html: html, model: model, next: next };
})();
