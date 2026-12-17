/* 0901 · Selected-season review only. Keep the separately sized PNG export intact. */
(function (Y) {
  'use strict';
  var api = Y.mods.ideas3 = Y.mods.ideas3 || {}, esc = Y.esc;
  function key(name) { return String(name || '').replace(/\s+/g, '').toLowerCase(); }
  function styles() {
    if (document.getElementById('i3-season-css')) return;
    var css = document.createElement('style');
    css.id = 'i3-season-css';
    css.textContent = [
      '.rvx-rc .i3-rank.rc-lt{grid-auto-rows:minmax(30px,auto);font-variant-numeric:tabular-nums}',
      '.rvx-rc .i3-rank .rc-lr{grid-template-columns:2em minmax(0,1fr) 2.6em repeat(3,2em) 2.7em 2.7em var(--i3-gap,3.8em);gap:2px;padding:5px 4px;font-size:clamp(13px,1.05vw,16px)}',
      '.rvx-rc .i3-rank .rc-lr>span{white-space:normal;overflow:visible;overflow-wrap:anywhere;line-height:1.4}',
      '.rvx-rc .i3-rank .rc-lr.me{border-left-color:#e2b44d;border-radius:0;background:rgba(226,180,77,.13);color:var(--ink);font-weight:800}',
      '.rvx-rc .i3-rank .rc-lr.me span{color:inherit}.rvx-rc .i3-gap{text-align:right;padding-right:3px;color:var(--muted)}',
      '.rvx-rc .i3-base{font-size:13px;color:var(--muted);margin-bottom:7px;line-height:1.5}',
      '.rvx-rc .i3-contest{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 10px;padding:11px 0;border-bottom:1px solid var(--hair);overflow-wrap:anywhere;font-size:clamp(14px,1vw,16px);line-height:1.5;color:var(--ink);font-variant-numeric:tabular-nums}',
      '.rvx-rc .i3-contest:last-child{border:0}.rvx-rc .i3-contest strong{text-align:right}.rvx-rc .i3-contest i{font-size:.85em;font-style:normal;margin-right:6px;color:var(--muted)}',
      '.rvx-rc .i3-contest i.out{color:var(--bad)}.rvx-rc .i3-contest i.won{color:var(--warn)}.rvx-rc .i3-contest i.next{color:var(--ok)}',
      '.rvx-rc .i3-contest small{grid-column:1/-1;color:var(--muted);font-size:13px}',
      '.rvx-rc .i3-honours .rc-tph{flex-wrap:wrap;gap:8px}.rvx-rc .i3-honours .rc-tph h1{font-size:clamp(22px,2vw,30px);line-height:1.35;overflow-wrap:anywhere}',
      '.rvx-rc .i3-honours .rc-tag{font-size:14px;overflow-wrap:anywhere}.rvx-rc .i3-honours .rc-tros:not(.none){grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));min-height:0}',
      '.rvx-rc .i3-honours .rc-tros .rc-troc{padding:15px 12px;gap:12px}.rvx-rc .i3-honours .rc-troc b,.rvx-rc .i3-honours .rc-eng span,.rvx-rc .i3-honours .rc-rr i{white-space:normal;overflow-wrap:anywhere;overflow:visible}',
      '.rvx-rc .i3-honours .rc-troc b{font-size:20px}.rvx-rc .i3-honours .rc-recs .rc-h{display:block;color:var(--ink)}',
      '.rvx-rc .i3-prior{border-top:1px solid var(--hair);padding-top:12px;color:var(--ink);font-size:14px}',
      '.rvx-rc .i3-prior>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:8px;margin-top:9px}',
      '.rvx-rc .i3-prior span{display:grid;padding:8px 10px;gap:3px;background:var(--panel);border-left:2px solid var(--muted);overflow-wrap:anywhere}',
      '.rvx-rc .i3-prior small{font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}',
      '.rvx-rc .i3-prior details{margin-top:8px}.rvx-rc .i3-prior summary{cursor:pointer;color:var(--muted)}'
    ].join('\n');
    document.head.appendChild(css);
  }
  function standings(v, S) {
    var grid = v.querySelector('.tablefill .rc-lt');
    if (!grid || grid.classList.contains('i3-rank')) return;
    var table = ((S.table || []).length >= 4 ? S.table : S._tableShow || S.table || []).filter(function (x) { return x && x.team; });
    var mine = table.filter(function (x) { return x.mine; }), rows = grid.querySelectorAll('.rc-lr');
    if (rows.length !== table.length + 1) return;
    grid.classList.add('i3-rank');
    var base = mine.length === 1 ? mine[0].points : null;
    if (!Number.isFinite(base)) {
      grid.style.setProperty('--i3-gap', '0px');
      rows.forEach(function (row, i) { if (i && !Number.isFinite(table[i - 1].points)) row.querySelector('.pt').textContent = '–'; });
      return;
    }
    grid.insertAdjacentHTML('beforebegin', '<p class="i3-base">우리 팀 승점 ' + base + '점 기준 · 앞선 팀은 +, 뒤진 팀은 −</p>');
    rows.forEach(function (row, i) {
      var cell = document.createElement('span'), x = table[i - 1];
      cell.className = 'i3-gap';
      if (!i) cell.textContent = '승점 차';
      else if (!Number.isFinite(x.points)) {
        row.querySelector('.pt').textContent = '–';
        cell.textContent = '–';
      } else {
        var gap = x.points - base;
        cell.textContent = x.mine ? '기준' : (gap > 0 ? '+' : '') + gap;
      }
      row.appendChild(cell);
    });
  }
  function competitions(v, S, page, md) {
    var target = v.querySelector(page === 'table' ? '.rvx-rc .rc-comps' : '.rvx-rc .rc-kv');
    if (!target) return;
    var rows = new Map(), s = S.status || {}, done = !!S.seasonComplete;
    function add(name, kind, data) {
      var id = key(name);
      if (!id) return;
      if (!rows.has(id)) rows.set(id, { name: name });
      rows.get(id)[kind] = data;
    }
    if (S.division) add(S.division, 'league', true);
    ((S.records || {}).comps || []).forEach(function (c) {
      if (c && (!c.league || !S.division || key(c.name) === key(S.division))) add(c.name, 'record', c);
    });
    (S.cups || []).forEach(function (c) { if (c) add(c.name, 'cup', c); });
    (S.cupRuns || []).forEach(function (c) { if (c) add(c.name, 'run', c); });
    if (!rows.size) return;
    var html = '';
    rows.forEach(function (row) {
      var rec = row.record, cup = row.cup || {}, run = row.run || {}, next = run.next;
      var outcome = cup.outcome || run.outcome, type = '', label = outcome || '결과 미확인', extra = [];
      if (row.league || (rec && rec.league)) {
        type = done && s.position === 1 ? 'won' : '';
        label = (s.position ? s.position + '위 · ' : '') + (done ? '최종' : s.played ? '진행 중' : '시작 전');
      } else if (cup.winner || run.status === 'winner' || run.status === 'won') {
        type = 'won'; label = '우승';
      } else if (run.status === 'out' || /탈락/.test(outcome || '')) {
        var last = (run.games || []).slice(-1)[0] || {}, stage = run.outStage || last.stage;
        type = 'out'; label = stage ? stage + ' 탈락' : /탈락/.test(outcome || '') ? outcome : '탈락';
        extra = [last.date && md(last.date), run.outBy || last.opp, run.outScore || (last.gf != null && last.ga != null ? last.gf + '-' + last.ga : '')];
      } else if (!done && next && next.date && (!S.gameDate || String(next.date).slice(0, 10) >= String(S.gameDate).slice(0, 10))) {
        type = 'next'; label = (next.stage ? next.stage + ' ' : '') + '예정';
        extra = [md(next.date), next.opp];
      } else if (!done && !outcome && run.status === 'alive') label = '진행 중';
      else if (!done && !outcome && run.status === 'waiting') label = '일정 대기';
      var score = rec ? [
        Number.isFinite(rec.played) ? rec.played + '경기' : '',
        [rec.won, rec.drawn, rec.lost].every(Number.isFinite) ? rec.won + '승 ' + rec.drawn + '무 ' + rec.lost + '패' : '',
        [rec.gf, rec.ga].every(Number.isFinite) ? rec.gf + '득 ' + rec.ga + '실' : ''
      ].filter(Boolean).join(' · ') : '';
      var detail = [score, extra.filter(Boolean).join(' ')].filter(Boolean).join(' · ');
      html += '<div class="i3-contest"><b>' + esc(row.name) + '</b><strong><i aria-hidden="true" class="' + type + '">' +
        ({ won: '★', out: '■', next: '▶' }[type] || '●') + '</i>' + esc(label) + '</strong>' +
        (detail ? '<small>' + esc(detail) + '</small>' : '') + '</div>';
    });
    target.outerHTML = '<div class="i3-contests">' + html + '</div>';
  }
  function honours(v, S, seasonSortKey) {
    var shelf = v.querySelector('.rvx-rc.trophy .rc-tpl');
    if (!shelf || shelf.classList.contains('i3-honours')) return;
    shelf.classList.add('i3-honours');
    var mixed = shelf.querySelector('.rc-shelf');
    if (mixed) mixed.remove();
    var years = new Map(), current = seasonSortKey(S.season);
    (S.trophies || []).forEach(function (t) {
      if (!t || !key(t.name)) return;
      (Array.isArray(t.seasons) ? t.seasons : []).forEach(function (year) {
        var n = seasonSortKey(year);
        if (!n || n >= current) return;
        years.set(n + '|' + key(t.name), { name: t.name, year: year, n: n });
      });
    });
    if (!years.size) return;
    var wins = Array.from(years.values()).sort(function (a, b) { return b.n - a.n; });
    function item(t) { return '<span><small>' + esc(t.year) + '</small><b>' + esc(t.name) + '</b></span>'; }
    var more = wins.length > 3 ? '<details><summary>우승 ' + (wins.length - 3) + '개 더 보기</summary>' + wins.slice(3).map(item).join('') + '</details>' : '';
    var prior = '<section class="i3-prior"><b>이전 시즌 · 우승 ' + wins.length + '회</b><div>' + wins.slice(0, 3).map(item).join('') + '</div>' + more + '</section>';
    var group = shelf.querySelector('.rc-glw');
    if (group) group.insertAdjacentHTML('afterbegin', prior);
    else shelf.insertAdjacentHTML('beforeend', prior);
  }
  api.seasonReview = function (view, selected, page, seasonSortKey, md) {
    styles();
    if (page === 'table') standings(view, selected);
    else if (page === 'honours') honours(view, selected, seasonSortKey);
    competitions(view, selected, page, md);
    return '';
  };
})(window.YG);
