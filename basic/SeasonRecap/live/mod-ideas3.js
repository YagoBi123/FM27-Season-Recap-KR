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
    if (!grid || grid.matches('.i3-rank')) return;
    var table = ((S.table || []).length >= 4 ? S.table : S._tableShow || S.table || []).filter(x => x?.team);
    var mine = table.filter(x => x.mine), rows = grid.querySelectorAll('.rc-lr');
    if (rows.length !== table.length + 1) return;
    grid.classList.add('i3-rank');
    var base = mine.length===1 && mine[0].points;
    if (!Number.isFinite(base)) {
      grid.style.setProperty('--i3-gap', '0px');
      rows.forEach((row, i) => { if (i && !Number.isFinite(table[i-1].points)) row.querySelector('.pt').textContent = '–'; });
      return;
    }
    grid.insertAdjacentHTML('beforebegin', '<p class="i3-base">우리 팀 승점 ' + base + '점 기준 · 앞선 팀은 +, 뒤진 팀은 −</p>');
    rows.forEach((row, i) => {
      var cell = document.createElement(row.cells ? (i ? 'td' : 'th') : 'span'), x = table[i - 1];
      cell.className = 'i3-gap';
      if (!i) { cell.tabIndex = 0; cell.textContent = '승점 차'; }
      else if (!Number.isFinite(x.points)) {
        row.querySelector('.pt').textContent = '–';
        cell.textContent = '–';
      } else {
        var gap = x.points - base; cell.dataset.sort = gap;
        cell.textContent = x.mine ? '기준' : (gap > 0 ? '+' : '') + gap;
      }
      row.append(cell);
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
      var outcome = cup.outcome || run.outcome, type = '', label = outcome || '결과 모름', extra = [];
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

// 0902 · One expandable row per game day. The calendar never changes the stored diary.
(function (Y) {
  'use strict';
  var api = Y.mods.ideas3 = Y.mods.ideas3 || {}, esc = Y.esc;
  function style() {
    if (document.getElementById('i3dy-style')) return;
    var sheet = document.createElement('style');
    sheet.id = 'i3dy-style';
    sheet.textContent = `
.i3dy{--dy-line:var(--hair,var(--line));--dy-date:5.25em;min-width:0;font:inherit;font-size:14px;line-height:1.5;font-variant-numeric:tabular-nums;color:var(--ink);word-break:keep-all;overflow-wrap:anywhere}
.i3dy .dy-mhead{flex-wrap:wrap;gap:4px 12px;padding:9px 2px;margin:0}
.i3dy .dy-mhead span,.i3dy .i3dy-date,.i3dy .i3dy-aux{font-size:13px;color:var(--muted);font-weight:600}
.i3dy-plan{padding:0 10px 2px;background:var(--soft);border-radius:8px;margin-bottom:10px}
.i3dy-plan .dy-mhead b{color:var(--acc-t,var(--acc))}
.i3dy-day{margin:0;padding:0;border:0;border-bottom:1px solid var(--dy-line);min-width:0}
.i3dy .i3dy-line{padding:10px 2px;display:grid;grid-template-columns:var(--dy-date) minmax(0,1fr) 14px;align-items:baseline;gap:6px;list-style:none}
.i3dy .i3dy-line::-webkit-details-marker{display:none}
.i3dy summary{cursor:pointer}
.i3dy summary:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}
.i3dy summary:hover,.i3dy details[open]>.i3dy-line{background:var(--soft)}
.i3dy summary.i3dy-line::after{content:"";display:block;width:6px;height:6px;align-self:center;border-right:1.5px solid var(--muted);border-bottom:1.5px solid var(--muted);transform:rotate(45deg)}
.i3dy details[open]>summary.i3dy-line::after{transform:rotate(225deg)}
.i3dy .i3dy-events{min-width:0;display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 12px;font-weight:650}
.i3dy .i3dy-events>span{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}
.i3dy .i3dy-events>span+span{border-left:1px solid var(--dy-line);padding-left:12px}
.i3dy .i3dy-events .i3dy-result{border-left:3px solid var(--draw,#929292);padding-left:8px}
.i3dy .i3dy-events .i3dy-W{border-color:var(--win,#40a878)}
.i3dy .i3dy-events .i3dy-L{border-color:var(--loss,#db675d)}
.i3dy .i3dy-detail{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;margin:7px 2px 9px calc(var(--dy-date) + 8px);font-size:13px}
.i3dy .i3dy-detail>*{min-width:0;max-width:100%;overflow-wrap:anywhere;white-space:normal}
.i3dy .i3dy-detail .face,.i3dy .i3dy-detail .i3dy-logo{align-self:center;width:20px;height:20px;object-fit:contain}
.i3dy .i3dy-detail .nt-btn{opacity:1;color:var(--ink);background:var(--soft);width:auto;min-width:40px;padding:3px 8px;font-size:12px}
.i3dy .i3dy-more{padding:7px 2px;font-weight:650;font-size:13px;color:var(--muted)}
`;
    document.head.appendChild(sheet);
  }
  function day(value) {
    var s = String(value || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
    var t = Date.parse(s);
    return isFinite(t) && new Date(t).toISOString().slice(0, 10) === s ? s : '';
  }
  function detail(d, e) {
    var pic = '';
    if (e.kind === 'transfer' && /^\d+$/.test(e.pid)) {
      pic = Y.faceHtml(e.pid, String(e.title || '').replace(/ (영입|이적)$/, ''), 'face');
    } else if (e.kind === 'match') {
      pic = e.logo != null ? '<img class="i3dy-logo" loading="lazy" src="' + esc(Y.logoSrc(e.logo)) + '" alt="" onerror="this.remove()">' : Y.teamLogo(d, e.opp, 'i3dy-logo');
    }
    return '<div class="i3dy-detail">' + pic + '<b>' + esc(e.title) + '</b>' +
      (e.text ? '<span class="i3dy-aux">' + esc(e.text) + '</span>' : '') +
      (e.kind === 'own' ? '<button type="button" class="nt-btn" data-ddel="' + esc(e.id) + '" aria-label="이 일기 삭제">삭제</button>' : '') + '</div>';
  }
  function weight(e) {
    return e.kind === 'match' ? 0 : e.kind === 'transfer' || e.kind === 'injury' ? 1 : e.kind === 'ach' ? 3 : 2;
  }
  function row(d, key, events, plan) {
    events.sort(function (a, b) { return weight(a) - weight(b); });
    var titles = events.slice(0, 3).map(function (e) {
      var result = e.kind === 'match' && /^[WDL]$/.test(e.res) ? ' class="i3dy-result i3dy-' + e.res + '"' : '';
      return '<span' + result + '>' + esc(e.title || e.text) + '</span>';
    }).join('');
    if (events.length > 3) titles += '<span class="i3dy-aux">+' + (events.length - 3) + '건</span>';
    var label = !key ? '날짜 미상' : (plan ? key.slice(2) : key.slice(5)).replace(/-/g, '.');
    var date = key ? '<time class="i3dy-date" datetime="' + key + '">' + label + '</time>' : '<span class="i3dy-date">' + label + '</span>';
    var contents = date + '<span class="i3dy-events">' + titles + '</span>';
    if (events.length <= 3 && !events.some(function (e) { return e.text || e.kind === 'own' || e.kind === 'transfer' || (e.kind === 'match' && !e.fixture); })) {
      return '<div class="i3dy-day i3dy-line">' + contents + '</div>';
    }
    return '<details class="i3dy-day"><summary class="i3dy-line">' + contents + '</summary>' +
      events.map(function (e) { return detail(d, e); }).join('') + '</details>';
  }
  api.diary = function (d, list, kind) {
    style();
    var today = day(d.gameDate), byDate = Object.create(null), missing = [], seen = new Set();
    function add(e) {
      var date = day(e.date);
      if (!date) { missing.push(e); return; }
      // past-only-v2 (PC 12-24 A16): after an older save is loaded, results and rank changes written for days the game has not reached
      //   are not listed (they showed under 예정 like fixtures). The manager's own notes and real fixtures stay. Nothing is deleted.
      if (today && date > today && e.kind !== 'own' && !e.fixture) return;
      if (e.kind === 'match') seen.add(date + '|' + e.opp);
      (byDate[date] || (byDate[date] = [])).push(e);
    }
    list.slice().reverse().forEach(add);
    // The active-injury list has no onset dates. Use only the dated medical log.
    if ((kind === 'all' || kind === 'injury') && Array.isArray(d.medical && d.medical.log)) {
      d.medical.log.forEach(function (i) {
        var date = i && day(i.date);
        if (!date || !i.player || (today && date > today)) return;
        var key = JSON.stringify([date, i.id, i.player, i.what]);
        if (seen.has(key)) return;
        seen.add(key);
        add({kind:'injury', date:date, title:i.player + ' 부상', text:[i.what, i.duration].filter(Boolean).join(' · ')});
      });
    }
    if (today && (kind === 'all' || kind === 'match') && Array.isArray(d.next)) {
      d.next.forEach(function (g) {
        var date = g && day(g.date);
        if (!date || date <= today || !g.opp || g.res || seen.has(date + '|' + g.opp)) return;
        var where = g.home === true ? ' (홈)' : g.home === false ? ' (원정)' : '';
        add({kind:'match', date:date, opp:g.opp, logo:g.logo, fixture:true, title:[g.comp, g.opp + where].filter(Boolean).join(' '), text:g.stage});
      });
    }
    var months = Object.create(null), future = [], html = '';
    Object.keys(byDate).sort().reverse().forEach(function (key) {
      if (today && key > today) future.push(key);
      else { var m = key.slice(0, 7); (months[m] || (months[m] = [])).push(key); }
    });
    if (future.length) {
      var plan = future.reverse().map(function (key) { return row(d, key, byDate[key], true); });
      html += '<section class="i3dy-plan"><div class="dy-mhead"><b>예정</b><span>가까운 날짜순</span></div>' +
        plan.slice(0, 2).join('') + (plan.length > 2 ? '<details><summary class="i3dy-more">나머지 일정</summary>' + plan.slice(2).join('') + '</details>' : '') + '</section>';
    }
    Object.keys(months).forEach(function (m) {
      var counts = {W:0, D:0, L:0};
      var rows = months[m].map(function (key) {
        byDate[key].forEach(function (e) { if (e.kind === 'match' && /^[WDL]$/.test(e.res)) counts[e.res]++; });
        return row(d, key, byDate[key], false);
      });
      var record = counts.W + counts.D + counts.L ? '<span>' + counts.W + '승 ' + counts.D + '무 ' + counts.L + '패</span>' : '';
      html += '<section class="dy-month"><div class="dy-mhead"><b>' + m.slice(0, 4) + '년 ' + Number(m.slice(5)) + '월</b>' + record + '</div>' + rows.join('') + '</section>';
    });
    missing.forEach(function (e) { html += row(d, '', [e], false); });
    return '<div class="dy-list i3dy">' + (html || '<p class="empty">표시할 날짜별 기록이 없습니다.</p>') + '</div>';
  };
})(window.YG);

// ideas3 · 0903 — present existing deck and shop data on demand.
(function (Y) {
  'use strict';
  var api = Y.mods.ideas3 = Y.mods.ideas3 || {};
  function sheet(id, rules) {
    if (document.getElementById(id)) return;
    var s = document.createElement('style');
    s.id = id;
    s.textContent = rules;
    document.head.appendChild(s);
  }

  api.deckScore = function (B, best) {
    sheet('i3-deck-css', [
      '#view-deck .i3-deck{padding:14px 18px;margin:0 0 14px;border:1px solid var(--hair);border-radius:12px;background:var(--panel);color:var(--ink);font-variant-numeric:tabular-nums}',
      '.i3-sum,.i3-more{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px}',
      '.i3-sum .ygrade{font-style:normal}.i3-sum .g-D{color:#fff;background:#4b5563}',
      '.i3-sum .pw-bar{flex:1 1 80px;min-width:60px;height:6px}',
      '.i3-sum b{font-size:clamp(19px,1.3vw,24px);letter-spacing:.015em}.i3-sum strong{font-size:1.1em;color:var(--ink)}',
      '.i3-sum span,.i3-more{font-size:13px}.i3-sum .i3-next{font-weight:700}',
      '.i3-more{margin-top:9px;padding-top:9px;border-top:1px solid var(--hair);color:var(--muted);gap:5px 18px;overflow-wrap:anywhere}',
      '.i3-more b{color:var(--ink);font-weight:700;margin-left:4px}.i3-more span:last-child{margin-left:auto}'
    ].join(''));
    var active = B.syn.filter(function (s) { return s.on; }).length;
    var pct = B.nextAt ? Math.max(0, Math.min(100, Math.round(B.score * 100 / B.nextAt))) : 100;
    var grade = Y.esc(B.grade);
    return '<section class="i3-deck" aria-label="시즌 덱 점수"><div class="i3-sum">'
      + '<i class="ygrade g-' + grade + '" aria-label="덱 등급 ' + grade + '">' + grade + '</i>'
      + '<span>팀 OVR + 시너지</span><b>' + B.ovr + ' + ' + B.bonus + ' = <strong>' + B.score + '</strong></b>'
      + '<span class="i3-next">· ' + (B.nextAt ? '다음 등급까지 ' + (B.nextAt - B.score) + '점' : '최고 등급') + '</span>'
      + '<span class="pw-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>'
      + (B.nextAt ? '<span>' + B.score + ' / ' + B.nextAt + '</span>' : '')
      + '</div><div class="i3-more"><span>평균 기준<b>' + (B.slots.length - B.empty) + '장</b></span>'
      + (B.empty ? '<span>빈 자리<b>' + B.empty + '곳</b></span>' : '')
      + '<span>시너지 발동<b>' + active + '개</b></span><span>직접 고른 자리<b>' + B.manual + '곳</b> · ' + (B.manual ? '나머지는 자동' : '전부 자동') + '</span>'
      + '<span>역대 최고 덱<b>' + (best ? Y.esc(best.score) + '점</b> · ' + Y.esc(best.season || '') : '시즌 종료 후 기록</b>') + '</span></div></section>';
  };

  // The wallet and its inputs are cumulative. Only ybS.net is a season total, already converted to Y.
  api.shopTotals = function (earned, spent, wallet, per, book) {
    if (!(per > 0)) return '';
    sheet('i3-coin-css', [
      '#ysk-shop,#ycl-ov .ycl-c{font-variant-numeric:tabular-nums}',
      '#ysk-shop .sh-m>b,.i3-coins b,#ycl-ov .ycl-t td.n,#ycl-ov h4 b{font-family:Consolas,ui-monospace,monospace;letter-spacing:0;font-variant-numeric:tabular-nums}',
      '#ysk-shop .sh-m>b{min-width:9ch;justify-content:flex-end}',
      '.i3-coins{display:flex;align-items:center;flex-wrap:wrap;gap:6px 18px;font-size:12px;color:var(--uin34,#cbd5e1)}',
      '.i3-coins span{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}',
      '.i3-coins b{min-width:8ch;text-align:right;font-size:14px;font-weight:700}',
      '#ycl-ov .i3-coins{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:6px 18px 12px}',
      '#ycl-ov .i3-coins span{display:grid;gap:4px;padding:8px 12px;border-radius:8px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.1)}',
      '#ycl-ov .i3-coins b{font-size:18px;min-width:0;white-space:normal;overflow-wrap:anywhere}',
      '#ycl-ov .i3-balance{color:var(--uic3_18_1,#ffd76a)}',
      '#ycl-ov .w,#ysk-shop .i3-coins .w{color:var(--uic5_17_1,#5ee59a)}',
      '#ycl-ov .l,#ysk-shop .i3-coins .l{color:var(--uic1_16_1,#fca5a5)}',
      '#ycl-ov .ycl-t td.o,#ycl-ov .ycl-t td:nth-child(4):not(.n){white-space:normal;overflow-wrap:anywhere;overflow:visible}',
      '#ycl-ov .ycl-h small,#ycl-ov .ycl-b h4,#ycl-ov .ycl-t th,#ycl-ov .ycl-e{color:var(--uin31,#aab4c5)}',
      '#ycl-ov .ycl-c{width:min(700px,94vw)}',
      // Let the actual shelves size the dialog. The independent preview must not force extra rows.
      'body #ysk-shop:has(.i3-coins){height:auto!important;max-height:min(1080px,calc(100vh - 40px));overflow-y:auto}',
      '#ysk-shop .sh-main,#ysk-shop .sh-split,#ysk-shop .sh-body{flex:1 1 auto}',
      '#ysk-shop .sh-main{overflow-y:auto}#ysk-shop .sh-main>*:not(.sh-split),#ysk-shop .sh-ft,#ysk-shop .sh-hd{flex-shrink:0}',
      '#ysk-shop .sh-split{grid-template-rows:minmax(0,1fr);min-height:min(224px,32vh)}',
      '#ysk-shop .sh-side{contain:size}#ysk-shop .sh-side>*{flex-shrink:0}',
      '#ysk-shop .sh-ft,#ysk-shop .sh-hd{flex-wrap:wrap}#ysk-shop .sh-ft{gap:6px 14px}',
      '#ysk-shop .sh-ft .i3-coins{margin-left:auto}'
    ].join(''));
    function cell(label, raw, sign) {
      var n = Math.round(Number(raw) / per);
      if (!Number.isFinite(n)) return '';
      var value = sign ? n * sign : n;
      var cls = !sign ? 'i3-balance' : value > 0 ? 'w' : value < 0 ? 'l' : 'd';
      return '<span>' + label + '<b class="' + cls + '">' + (value < 0 ? '−' : sign && value > 0 ? '+' : '') + Math.abs(value).toLocaleString('ko-KR') + '</b></span>';
    }
    return '<div class="i3-coins">' + (book ? cell('지갑', wallet, 0) : '')
      + cell('모은 것 · 누적', earned, 1) + cell('쓴 것 · 누적', spent, -1)
      + (book ? '' : '<span>Y코인 · 가상 화폐</span>') + '</div>';
  };
})(window.YG);

// 0904 · Local comparison. Only the four numbers and A/B are rendered before the reveal.
(function (Y) {
  'use strict';
  var api = Y.mods.ideas3 = Y.mods.ideas3 || {};
  var labels = ['출전 분', '키패스', '드리블', '유효슈팅'];
  var rounds = Object.create(null), ready = false;
  function n(x) { return x.toLocaleString('ko-KR'); }
  function count(x) { return Number.isSafeInteger(x) && x >= 0; }
  function unique(rows) {
    var index = new Map();
    rows.forEach(function (p) {
      var id = p && String(p.id);
      if (/^[1-9]\d*$/.test(id)) index.set(id, index.has(id) ? null : p);
    });
    return index;
  }
  function role(pos) {
    var k = String((Y.posName ? Y.posName(pos) : pos) || '').trim().toUpperCase();
    if (/^(LW|RW)$/.test(k)) return 'wing';
    if (/^(LB|RB)$/.test(k)) return 'back';
    if (/^(LWB|RWB)$/.test(k)) return 'wingback';
    if (/^(LM|RM)$/.test(k)) return 'wide';
    if (/^(ST|CF)$/.test(k)) return 'forward';
    return /^(CB|CDM|CM|CAM|SW)$/.test(k) ? k : '';
  }
  function pairs(d) {
    var stats = d && d.stats, pool = [], out = [];
    // The two sources must cover the same games. Never borrow today's rows for an archive.
    if (!stats || !Array.isArray(stats.players) || !Array.isArray(d.squad) ||
        (stats.club && stats.club !== d.club) || (stats.season && stats.season !== d.season) ||
        (stats.date && ((d.gameDate && stats.date > d.gameDate) ||
          (Array.isArray(d.recent) && d.recent.some(function (g) { return g && g.date > stats.date; }))))) return out;
    var records = unique(stats.players);
    unique(d.squad).forEach(function (p, id) {
      var r = records.get(id), s = r && r.s, group = p && role(p.pos);
      if (!group || p.keeper || typeof p.name !== 'string' || !p.name.trim() || !s ||
          !count(p.minutes) || p.minutes < 450 || ![s.kp, s.drb, s.sot].every(count)) return;
      var b = { group: group, name: p.name, v: [p.minutes, s.kp, s.drb, s.sot] };
      pool.forEach(function (a) {
        var gap = Math.abs(a.v[0] - b.v[0]);
        if (a.group !== group || gap * 10 > Math.max(a.v[0], b.v[0])) return;
        var up = false, down = false;
        for (var i = 1; i < 4; i++) {
          up = up || a.v[i] > b.v[i];
          down = down || a.v[i] < b.v[i];
        }
        if (up || down) out.push({ a: a, b: b, gap: gap, split: up && down });
      });
      pool.push(b);
    });
    return out.sort(function (a, b) { return (+b.split - +a.split) || a.gap - b.gap; }).slice(0, 12);
  }
  function reason(a, b) {
    var wins = [], ties = [];
    for (var i = 1; i < 4; i++) {
      if (a.v[i] > b.v[i]) wins.push(labels[i] + ' +' + n(a.v[i] - b.v[i]));
      if (a.v[i] === b.v[i]) ties.push(labels[i]);
    }
    return wins.join(' · ') || (ties.length ? ties.join(' · ') + ' 동률' : '세 기록 모두 상대가 앞섬');
  }
  function side(p, q, tag, reveal, picked) {
    return '<div class="i3b-side"><b>' + tag + '</b>' +
      (reveal ? '<div><strong>' + (picked === tag ? '<span>내 선택</span> ' : '') +
       Y.esc(p.name) + '</strong><small>' + reason(p, q) + '</small></div>' : '') + '</div>';
  }
  function button(action, label) {
    return '<button type="button" data-i3-pick="' + action + '">' + label + '</button>';
  }
  function body(data, index, picked) {
    var r = data.list[index], a = r.a, b = r.b, reveal = !!picked;
    var actions = reveal ? button('reset', '다시 가리기') + (data.list.length > 1 ? button('next', '다음 두 선수 →') : '') :
      data.review ? button('show', '두 선수의 이름 공개') : button('A', 'A 선택') + button('B', 'B 선택');
    var rows = labels.map(function (label, i) {
      var x = a.v[i], y = b.v[i], max = Math.max(x, y, 1);
      function bar(v) { return '<i aria-hidden="true"><u style="width:' + (100 * v / max).toFixed(2) + '%"></u></i>'; }
      return '<div class="i3b-row">' + bar(x) + '<b>' + n(x) + '</b><span>' + label + '</span><b>' + n(y) + '</b>' + bar(y) + '</div>';
    }).join('');
    return '<div class="i3b-grid" data-i3-index="' + index + '"><div class="i3b-intro"><div class="i3b-tag">선수 비교' +
      (data.list.length > 1 ? '　' + (index + 1) + ' / ' + data.list.length : '') + '</div>' +
      '<strong>이름을 가리면 누구를 고를까?</strong>' +
      '<small>같은 포지션군 · ' + (r.gap ? '출전 시간 차이 ' + n(r.gap) + '분' : '출전 시간 동일') + '</small>' +
      '<div class="i3b-actions">' + actions + '</div><small>' +
      (data.review ? '선택한 시즌의 전체 대회 기록' : '선택은 팬 투표에 반영되거나 저장되지 않아요.') + '</small></div>' +
      '<div class="i3b-chart"><div class="i3b-head" aria-live="polite">' + side(a, b, 'A', reveal, picked) +
      side(b, a, 'B', reveal, picked) + '</div>' + rows + '</div></div>';
  }
  function install() {
    if (ready) return;
    ready = true;
    document.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-i3-pick]'), host = btn && btn.closest('.i3-blind');
      if (!host) return;
      var data = rounds[host.dataset.i3Round], action = btn.dataset.i3Pick;
      var idx = +btn.closest('[data-i3-index]').dataset.i3Index;
      if (!data || !data.list[idx]) return;
      if (action === 'next') idx = (idx + 1) % data.list.length;
      host.innerHTML = body(data, idx, /^(A|B|show)$/.test(action) ? action : '');
      host.querySelector('button').focus({ preventScroll: true });
    });
    // Views are cached. Clear revealed names and the choice even if returning skips setView.
    window.addEventListener('yagobi:view', function () {
      document.querySelectorAll('.i3-blind').forEach(function (host) {
        var data = rounds[host.dataset.i3Round];
        if (data && (host.querySelector('[data-i3-pick="reset"]') || !host.querySelector('[data-i3-index="0"]')))
          host.innerHTML = body(data, 0, '');
      });
    });
    var style = document.createElement('style');
    style.id = 'i3-blind-css';
    style.textContent = `
.i3-blind{--i3b-line:var(--hair,var(--line));--i3b-a:var(--acc,#efb74b);--i3b-b:color-mix(in srgb,var(--ink) 70%,var(--panel));display:block;min-width:0;margin:12px 0;font:inherit;color:var(--ink);container-type:inline-size;font-variant-numeric:tabular-nums;line-height:1.45;word-break:keep-all;overflow-wrap:anywhere}
.i3-blind *{box-sizing:border-box;min-width:0}
.i3-blind .i3b-grid{display:grid;grid-template-columns:minmax(290px,1fr) minmax(0,2fr);align-items:center;gap:22px;background:var(--panel);border:1px solid var(--i3b-line);padding:16px 20px}
.i3-blind .i3b-intro{border-right:1px solid var(--i3b-line);padding-right:18px}
.i3-blind .i3b-tag{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:700;margin-bottom:5px}
.i3-blind .i3b-tag:before{content:"";width:14px;height:3px;background:var(--i3b-a)}
.i3-blind strong{display:block;font-size:18px;letter-spacing:-.35px;white-space:normal;color:var(--ink)}
.i3-blind small{display:block;font-size:12px;color:color-mix(in srgb,var(--muted) 70%,var(--ink));margin:2px 0 0;white-space:normal}
.i3-blind .i3b-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 6px}
.i3-blind button[data-i3-pick]{font:inherit;font-weight:700;font-size:14px;color:var(--ink);background:var(--soft,var(--panel));border:1px solid var(--i3b-b);border-radius:4px;line-height:1.5;min-height:34px;padding:5px 18px;white-space:normal;cursor:pointer}
.i3-blind button[data-i3-pick=A],.i3-blind button[data-i3-pick=show]{border-color:var(--i3b-a);background:color-mix(in srgb,var(--i3b-a) 12%,var(--panel))}
.i3-blind button[data-i3-pick]:hover,.i3-blind button[data-i3-pick]:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.i3-blind .i3b-head{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-bottom:6px}
.i3-blind .i3b-side{display:flex;align-items:center;gap:10px;padding:2px 0}
.i3-blind .i3b-side:last-child{flex-direction:row-reverse;text-align:right}
.i3-blind .i3b-side>b{font-size:17px;border-left:3px solid var(--i3b-a);padding:0 8px}
.i3-blind .i3b-side:last-child>b{border-left:0;border-right:3px solid var(--i3b-b)}
.i3-blind .i3b-side strong{font-size:15px}
.i3-blind .i3b-side strong span{font-size:12px;display:inline-block;padding:1px 4px;background:var(--ink);color:var(--panel)}
.i3-blind .i3b-row{display:grid;align-items:center;grid-template-columns:1fr minmax(48px,max-content) 72px minmax(48px,max-content) 1fr;gap:10px;padding:5px 0;border-top:1px solid var(--i3b-line);font-size:14px}
.i3-blind .i3b-row b{color:inherit;text-align:right}
.i3-blind .i3b-row b:last-of-type{text-align:left}
.i3-blind .i3b-row span{font-size:13px;text-align:center}
.i3-blind .i3b-row i{display:flex;justify-content:flex-end;height:6px;background:color-mix(in srgb,var(--ink) 9%,transparent)}
.i3-blind .i3b-row i:last-child{justify-content:flex-start}
.i3-blind .i3b-row u{height:100%;background:var(--i3b-a)}
.i3-blind .i3b-row i:last-child u{background:var(--i3b-b)}
@container (max-width:760px){
.i3-blind .i3b-grid{grid-template-columns:1fr;gap:12px;padding:14px}
.i3-blind .i3b-intro{border:0;padding:0}
.i3-blind .i3b-row{gap:4px;grid-template-columns:1fr minmax(42px,max-content) 56px minmax(42px,max-content) 1fr}
.i3-blind .i3b-side{gap:3px}
}
`;
    document.head.appendChild(style);
  }
  api.blind = function (d, review) {
    var list = pairs(d), key = review ? 'review' : 'fans';
    if (!list.length) { delete rounds[key]; return ''; }
    install();
    var data = rounds[key] = { list: list, review: !!review };
    return '<section class="i3-blind" data-i3-round="' + key + '">' + body(data, 0, '') + '</section>';
  };
})(window.YG);

// ideas3 · squad and the selected season. No cross-season lookups.
(function (Y) {
  'use strict';
  var api = Y.mods.ideas3 = Y.mods.ideas3 || {}, esc = Y.esc;
  function number(n) { return Number.isSafeInteger(n) && n >= 0; }
  function fmt(n) { return number(n) ? n.toLocaleString('ko-KR') : '–'; }
  function total(rows, key) {
    return rows.every(function (p) { return number(p[key]); })
      ? rows.reduce(function (n, p) { return n + p[key]; }, 0) : null;
  }
  function unique(d) {
    var ids = new Map();
    (d && Array.isArray(d.squad) ? d.squad : []).forEach(function (p) {
      if (!p || !/^[1-9]\d*$/.test(String(p.id))) return;
      var key = String(p.id);
      ids.set(key, ids.has(key) ? null : p);
    });
    return Array.from(ids.values()).filter(function (p) { return p && typeof p.name === 'string' && p.name.trim(); });
  }
  function sheet(id, text) {
    if (document.getElementById(id)) return;
    var el = document.createElement('style'); el.id = id; el.textContent = text; document.head.appendChild(el);
  }
  function card(cls, tag, title, meta, body, note) {
    sheet('i3-squad-css', `
.i3-sq{--i3-line:var(--hair,var(--line));--i3-hi:color-mix(in srgb,var(--acc) 67%,var(--ink));
  min-width:0;margin:12px 0;border:1px solid var(--i3-line);border-radius:4px;background:var(--panel);color:var(--ink);
  font-size:14px;line-height:1.5;font-variant-numeric:tabular-nums;word-break:keep-all;overflow-wrap:anywhere;container-type:inline-size}
.i3-sq .i3-title,.i3-sq .i3-fine{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 16px;padding:14px 18px}
.i3-sq .i3-title{border-bottom:1px solid var(--i3-line);font-size:13px}
.i3-sq .i3-title b{display:block;font-size:clamp(16px,1.2vw,20px);color:var(--ink);line-height:1.45}
.i3-sq .i3-title small{font-weight:750;letter-spacing:.12em;color:var(--i3-hi);font-size:11px}
.i3-sq .i3-fine{padding:10px 18px;border-top:1px solid var(--i3-line);color:color-mix(in srgb,var(--muted) 76%,var(--ink));font-size:13px}
.i3-sq summary{cursor:pointer;list-style:none}
.i3-sq summary:focus-visible{outline:2px solid var(--i3-hi);outline-offset:-3px}
.i3-sq summary:hover{background:var(--soft)}
.i3-sq summary::after{content:'＋';color:var(--i3-hi);font-weight:750}
.i3-sq details[open]>summary::after{content:'−'}
`);
    return '<section class="i3-sq ' + cls + '"><div class="i3-title"><div><small>' + tag + '</small><b>' + title
      + '</b></div><span>' + meta + '</span></div>' + body + '<div class="i3-fine">' + note + '</div></section>';
  }
  api.subMinutes = function (d) {
    // LiveHub coalesces Starts with LineupStarts. A reported zero for a player
    // with appearances cannot distinguish a genuine zero from absent lineups.
    var rows = unique(d).filter(function (p) {
      return number(p.apps) && number(p.starts) && p.starts <= p.apps &&
        (p.apps ? p.starts > 0 && number(p.minutes) && p.minutes > 0 :
          p.minutes === 0 && p.goals === 0 && p.assists === 0);
    });
    function subs(p) { return p.apps - p.starts; }
    var group = rows.filter(function (p) { return subs(p) > p.starts; }).sort(function (a,b) {
      return subs(b) - subs(a) || b.minutes - a.minutes || a.name.localeCompare(b.name, 'ko');
    });
    if (!group.length) return '';
    sheet('i3-min-css', `
.i3-sub .i3-bars{padding:10px 18px}
.i3-sub .i3-share{display:grid;grid-template-columns:70px minmax(60px,1fr) 168px 68px;align-items:center;gap:12px;min-height:36px}
.i3-sub .i3-share>span,.i3-sub .i3-share>strong{text-align:right}
.i3-sub .i3-share>strong{font-size:17px}
.i3-sub .i3-track{height:10px;background:color-mix(in srgb,var(--ink) 13%,var(--panel));position:relative}
.i3-sub .i3-track i{height:100%;display:block;background:var(--acc)}
.i3-sub .i3-track u{position:absolute;top:-4px;height:18px;width:2px;background:var(--ink);box-shadow:0 0 0 1px var(--panel)}
.i3-sub summary{display:flex;gap:10px;align-items:center;justify-content:space-between;border-top:1px solid var(--i3-line);padding:10px 18px;font-weight:650}
.i3-sub .i3-stat{display:grid;grid-template-columns:minmax(100px,1fr) repeat(3,minmax(40px,.21fr)) minmax(70px,.26fr) repeat(2,minmax(36px,.19fr));gap:8px;padding:8px 18px;align-items:center;text-align:right;border-top:1px solid var(--i3-line)}
.i3-sub .i3-stat>:first-child{text-align:left}
.i3-sub .i3-stat b{color:var(--i3-hi)}
.i3-sub .i3-stat:first-of-type{background:var(--soft);font-size:13px}
@container (max-width:580px){.i3-sub .i3-share{grid-template-columns:1fr auto 56px;gap:6px;padding:5px 0}.i3-sub .i3-track{grid-row:2;grid-column:1/-1}.i3-sub .i3-stat{grid-template-columns:minmax(65px,1fr) repeat(3,28px) 50px 22px 28px;font-size:12px;padding:6px;gap:4px}}
`);
    var pct = function (a,b) { return (a * 100 / b).toFixed(1); }, mark = pct(group.length, rows.length);
    var bars = [['minutes','출전 시간','분'],['goals','득점','골'],['assists','도움','도움']].map(function (m) {
      var a = total(group,m[0]), b = total(rows,m[0]), ok = b > 0, ratio = ok ? pct(a,b) : '';
      var label = b == null ? '기록 불완전' : fmt(a) + ' / ' + fmt(b) + m[2];
      return '<div class="i3-share"><b>' + m[1] + '</b><div class="i3-track" aria-hidden="true">'
        + (ok ? '<i style="width:' + ratio + '%"></i><u style="left:' + mark + '%"></u>' : '')
        + '</div><span>' + label + '</span><strong>' + (ok ? ratio + '%' : '–') + '</strong></div>';
    }).join('');
    var table = '<details><summary>선수별 기록 · ' + group.length + '명</summary>'
      + '<div class="i3-stat"><span>선수</span><span>경기</span><span>선발</span><span>교체</span><span>분</span><span>골</span><span>도움</span></div>'
      + group.map(function (p) {
        return '<div class="i3-stat"><strong>' + esc(p.name) + '</strong><span>' + fmt(p.apps) + '</span><span>' + fmt(p.starts)
          + '</span><b>' + fmt(subs(p)) + '</b><span>' + fmt(p.minutes) + '</span><span>' + fmt(p.goals) + '</span><span>' + fmt(p.assists) + '</span></div>';
      }).join('') + '</details>';
    var apps = total(group,'apps'), excluded = d.squad.length - rows.length;
    return card('i3-sub', '시즌 출전', '선발보다 교체 출전이 잦은 ' + group.length + '명',
      '총 ' + fmt(apps) + '회 출전 중 교체 ' + fmt(apps-total(group,'starts')) + '회　·　세로선은 인원 비중 ' + mark + '%',
      '<div class="i3-bars">' + bars + '</div>' + table,
      '<span>시즌 전체 기록 · 선발 출전 때의 골과 도움도 포함</span><span>집계 ' + rows.length + '명 중 ' + group.length + '명'
      + (excluded ? ' · 선발 여부 등 기록이 불확실한 ' + excluded + '명 제외' : '') + '</span>');
  };

  // 0906. Displayed nationality and preferred foot only, never birth or eligibility.
  function foot(p) {
    var s = String(p.foot || '').trim().toUpperCase();
    if (/^(왼발|왼발만|왼쪽|LEFT|LEFT FOOT|LEFT ONLY|LEFT FOOT ONLY)$/.test(s)) return 0;
    if (/^(오른발|오른발만|오른쪽|RIGHT|RIGHT FOOT|RIGHT ONLY|RIGHT FOOT ONLY)$/.test(s)) return 1;
    if (/^(양발|BOTH|EITHER|EITHER FOOT|BOTH FEET|TWO-FOOTED)$/.test(s)) return 2;
    return 3;
  }
  api.footMap = function (d, recap) {
    var rows = unique(d), by = new Map(), unknown = [], labels = ['왼발','오른발','양발','미상'];
    rows.forEach(function (p) {
      var n = typeof p.nation === 'string' ? p.nation.trim() : '';
      if (!n || /^(?:[-–—?]|N\/A|UNKNOWN|NONE|미상|알 수 없음|불명|국적 미상|없음)$/i.test(n)) { unknown.push(p); return; }
      var k = n.toUpperCase();
      if (!by.has(k)) by.set(k, { name:n, list:[] });
      by.get(k).list.push(p);
    });
    if (!by.size) return '';
    var groups = Array.from(by.values()).sort(function (a,b) {
      return b.list.length - a.list.length || a.name.localeCompare(b.name, 'ko');
    });
    if (recap) groups = groups.slice(0,3);
    else if (unknown.length) groups.push({name:'국적 미상', list:unknown});
    function time(list) {
      var minutes = total(list,'minutes');
      return minutes == null ? '출전 시간 아직 없음' : fmt(minutes) + '분';
    }
    function cell(k) { return '<i aria-hidden="true" class="i3-foot i3-foot-' + k + '"></i>'; }
    var legend = labels.map(function (label, k) {
      var list = rows.filter(function (p) { return foot(p) === k; });
      return list.length ? '<span>' + cell(k) + label + ' <b>' + list.length + '명</b> · ' + time(list) + '</span>' : '';
    }).join('');
    var body = groups.map(function (g) {
      var list = g.list.slice().sort(function (a,b) { return foot(a)-foot(b) || (b.minutes || 0)-(a.minutes || 0); });
      return '<details><summary><b>' + esc(g.name) + '</b><span>' + list.length + '명</span><span class="i3-mosaic">'
        + list.map(function (p) { return cell(foot(p)); }).join('') + '</span><strong>' + time(list) + '</strong></summary>'
        + list.map(function (p) { return '<div class="i3-person"><span>' + cell(foot(p)) + labels[foot(p)]
          + '</span><b>' + esc(p.name) + '</b><span>' + time([p]) + '</span></div>'; }).join('') + '</details>';
    }).join('');
    footSheet();
    return card('i3-map','선수단 구성', '국적 ' + by.size + '개 · 주발 지도',
      esc(d.season || '') + '　·　' + rows.length + '명' + (rows.length < d.squad.length ? ' · 못 알아본 선수 ' + (d.squad.length-rows.length) + '명 제외' : ''),
      '<div class="i3-legend">' + legend + '</div><div class="i3-atlas">' + body + '</div>',
      '<span>한 칸에 한 명 · 국적을 열면 선수별 주발과 출전 시간이 나옵니다.</span><span>'
      + (recap ? '인원 상위 ' + groups.length + '개 국적 · ' : '') + '국적 미상 ' + unknown.length + '명은 국적 수에서 제외</span>');
  };

  function footSheet() {
    sheet('i3-foot-css', `
.i3-map .i3-legend{display:flex;flex-wrap:wrap;gap:8px 28px;padding:12px 18px;font-size:13px;background:var(--soft)}
.i3-map .i3-legend span,.i3-map .i3-person span{display:flex;align-items:center;gap:6px}
.i3-map .i3-foot{display:inline-block;box-sizing:border-box;width:13px;height:14px;border-radius:2px;flex-shrink:0}
.i3-map .i3-foot-0{background:#ecad40;border:1px solid #ad7621}
.i3-map .i3-foot-1{background:#85888d;border:1px solid #73767d}
.i3-map .i3-foot-2{background:repeating-linear-gradient(135deg,var(--ink) 0 2px,transparent 2px 5px);border:1px solid var(--muted)}
.i3-map .i3-foot-3{border:1px solid var(--muted)}
.i3-map .i3-atlas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:24px;padding:0 18px}
.i3-map details{border-top:1px solid var(--i3-line);align-self:start;min-width:0}
.i3-map .i3-mosaic{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.i3-map summary{display:grid;grid-template-columns:minmax(85px,1fr) 44px minmax(100px,2fr) 86px 18px;align-items:center;gap:10px;min-height:44px;padding:9px 2px}
.i3-map summary strong,.i3-map summary:after{text-align:right}
.i3-map .i3-person{display:grid;grid-template-columns:72px 1fr auto;gap:10px;padding:7px 12px;background:var(--soft);align-items:center;font-size:13px}
.i3-map .i3-person+.i3-person{border-top:1px solid var(--i3-line)}
@container (min-width:1580px){.i3-map .i3-atlas{grid-template-columns:repeat(3,minmax(0,1fr))}}
@container (max-width:890px){.i3-map .i3-atlas{grid-template-columns:minmax(0,1fr)}}
@container (max-width:445px){.i3-map summary{grid-template-columns:1fr 38px 78px 16px;gap:4px}.i3-map .i3-mosaic{grid-row:2;grid-column:1/-1}}
`);
  }
})(window.YG);
