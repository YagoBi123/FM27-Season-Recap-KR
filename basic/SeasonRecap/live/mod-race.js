/* 7.1 · 시즌 전망 › 만약에 계산기. Read only. No simulation or persistence. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || Y.mods.race) return;
  var labels = { W: '승', D: '무', L: '패' }, esc = Y.esc;
  function hold(reason) { return { ok: false, state: 'hold', reason: reason }; }
  function count(n) { return Number.isSafeInteger(n) && n >= 0; }
  function peak(a, b) { return b.max - a.max || b.min - a.min || a.pos - b.pos; }

  // Shared with 데이터 랩. pick['YYYY-MM-DD|team'] = 'W' / 'D' / 'L', from our side.
  // fx is the same league fixtures shown in the calculator. No mutation of the live snapshot.
  function calc(d, pick, fx) {
    var st = d && d.status || {}, table = d && d.table;
    if (!Array.isArray(table) || table.length < 2 || st.size !== table.length)
      return hold('리그 순위표가 완전하지 않아요.');
    var mine = table.filter(r => r && r.mine);
    if (/^(preseason|pre)$/.test(d.phase) || mine.length !== 1 || !count(st.remaining) || !count(mine[0].played) || !mine[0].played ||
        (st.played != null && st.played !== mine[0].played))
      return hold('우리 팀의 리그 경기 수를 확인할 수 없어요.');
    var total = mine[0].played + st.remaining, byName = new Map(), rows = [], slots = 0, up = false, adjusted = false, me;
    for (var r of table) {
      if (!r || r.pos !== rows.length + 1 || typeof r.team !== 'string' || !r.team.trim() || byName.has(r.team.trim()))
        return hold('순위표에서 구단을 구분할 수 없어요.');
      if (!count(r.played) || !r.played || r.played > total || !Number.isSafeInteger(r.points) || !count(r.won) || !count(r.drawn) ||
          !count(r.lost) || r.played !== r.won + r.drawn + r.lost|| r.points > 3 * r.won + r.drawn)
        return hold('경기 수와 승점을 확인할 수 없어요.');
      if (r.points < 3 * r.won + r.drawn) adjusted = true;
      if (r.zone === 'champion' || r.zone === 'up') {
        slots++;
        if (r.zone === 'up') up = true;
        if (r.pos !== slots || (r.zone === 'champion' && slots !== 1))
          return hold('순위표에서 우승·승격 순위를 확인할 수 없어요.');
      }
      var row = { team: r.team, pos: r.pos, logo: r.logo, points: r.points, rem: total - r.played, add: 0, used: 0 };
      if (r.mine) me = row;
      byName.set(r.team.trim(), row);
      rows.push(row);
    }
    // Choose the target from the unmodified standings so a pinned scenario and a new one use the same cut.
    var po = table.findIndex(x => x.zone === 'playoff'), down = table.findIndex(x => x.zone === 'down');
    var upper = slots > 0 && po === slots && !table.some(x => /^europe/.test(x.zone));
    var goal = up || upper ? '자동 승격' : '우승', others = rows.filter(x => x !== me);
    var stay = down;
    if (!upper) while (stay > 0 && table[stay - 1].zone === 'playoff') stay--;
    var blocked = !slots || others.filter(x => x.points > me.points + 3 * me.rem).length >= slots;
    if (blocked && stay > 0 && table.slice(down).every(x => x.zone === 'down') &&
        (me.pos > stay || others.filter(x => x.points + 3 * x.rem >= me.points).length >= stay)) {
      slots = stay;
      goal = stay === down ? '잔류' : '승강 플레이오프 회피';
    } else if (blocked && upper) {
      while (table[slots]?.zone === 'playoff') slots++;
      goal = '플레이오프 진출';
    }
    if (!slots || slots >= rows.length) return hold('순위표에서 목표 순위를 확인할 수 없어요.');
    if (fx == null) fx = (Array.isArray(d.next) ? d.next : []).filter(g => g && g.league !== false && !g.friendly &&
      !g.playoff && !g.playOff && !/플레이오프|승강전|play[ -]?off/i.test([g.stage,g.comp].join(' ')));
    var uncertain = '잔여 일정과 순위표에서 맞대결을 확인할 수 없어요.';
    if (!Array.isArray(fx) || fx.length > st.remaining) return hold(uncertain);
    var days = new Set(), scheduled = new Map(), games = [];
    for (var g of fx) {
      var day = String(g && g.date || '').slice(0, 10), opp = g && byName.get(String(g.opp || '').trim());
      if (!opp || opp === me || g.league === false || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0,10) !== day || days.has(day) ||
          (g.logo > 0 && opp.logo > 0 && g.logo !== opp.logo) || (d.gameDate && day < String(d.gameDate).slice(0, 10)))
        return hold(uncertain);
      days.add(day);
      scheduled.set(opp, (scheduled.get(opp) || 0) + 1);
      if (scheduled.get(opp) > opp.rem + opp.used) return hold(uncertain);
      var result = pick && pick[day + '|' + g.opp];
      if (!result) continue;
      if (!['W', 'D', 'L'].includes(result)) return hold(uncertain);
      games.push({ day: day, team: g.opp, result: result });
      me.used++; me.rem--; me.add += result === 'W' ? 3 : result === 'D' ? 1 : 0;
      opp.used++; opp.rem--; opp.add += result === 'L' ? 3 : result === 'D' ? 1 : 0;
    }
    if (pick && Object.keys(pick).filter(k => pick[k]).length !== games.length) return hold(uncertain);
    for (var x of rows) {
      x.min = x.points + x.add;
      x.max = x.min + 3 * x.rem;
    }
    rows.sort(peak);
    var rivals = rows.filter(x => x !== me);
    // Independent upper bounds. A tie across the cut cannot be resolved from points alone.
    var cut = rivals[slots - 1].max, rank = 1 + rivals.filter(x => x.max >= me.min).length;
    var floors = rivals.map(x => x.min).sort((a, b) => b - a);
    var state = me.min > cut ? 'safe' : me.max < floors[slots - 1] ? 'out' :
      (me.min === cut && me.rem === 0) || me.max === floors[slots - 1] ? 'tie' : 'open';
    var official = !!(d.seasonComplete || d.phase === 'review') && !games.length && rows.every(x => !x.rem);
    if (official) { rank = me.pos; state = rank <= slots ? 'safe' : 'out'; }
    var start = Math.max(0, slots - 2), near = rivals.slice(start, start + 4);
    return { ok: true, state: state, slots: slots, goal: goal, me: me, adjusted: adjusted,
      rows: rows, rivals: rivals, near: near, rank: rank, games: games, cut: cut, official: official };
  }

  function summary(p) {
    var m = p.me, first = p.rivals[0];
    if (p.official) return '최종 순위표에서 우리 팀은 승점 ' + m.points + '점으로 ' + m.pos + '위예요.';
    if (p.state === 'safe') {
      if (p.rank === 1) return '다른 팀의 최대 승점보다 높아 1위예요.';
      if (p.rank === 2 && first.rem && first.max === m.min + 1)
        return first.team + '의 남은 ' + first.rem + '경기 중 한 번이라도 무승부나 패배가 나오면 우리가 1위예요.';
      return '다른 팀의 최대 승점을 따져도 ' + p.slots + '위 안에 들어요.';
    }
    if (p.state === 'tie') return '경계선에서 동률이 가능해요. 득실과 맞대결 등 순위 규정을 확인해 주세요.';
    if (p.state === 'out') return '우리 팀의 최대 승점보다 높은 팀이 이미 ' + p.slots + '팀 이상이에요.';
    // A sufficient target, using only reachable W/D/L totals. UI calls this with at most 6 games left.
    var need = Infinity;
    for (var w = 0; w <= m.rem; w++) for (var dr = 0; dr <= m.rem - w; dr++)
      if (m.min + 3 * w + dr > p.cut) need = Math.min(need, 3 * w + dr);
    if (isFinite(need)) return '아직 고르지 않은 ' + m.rem + '경기에서 승점 ' + need + '점 이상을 더하면 ' + p.slots + '위 안이에요.';
    var contenders = p.rivals.filter(x => x.max >= m.max);
    if (contenders.length === 2 && p.slots === 2 && !m.rem && contenders[1].max > m.max)
      return contenders.map(x => x.team).join('·') + ' 두 팀 모두 ' + m.max + '점을 넘을 수 있어요. 두 팀 중 적어도 한 팀보다 앞서야 해요.';
    return '승점 ' + m.max + '점으로 ' + p.slots + '위 안에 들려면 경쟁 ' + contenders.length +
      '팀 중 ' + (contenders.length - p.slots + 1) + '팀 이상이 우리보다 낮게 마치거나 동률에서 밀려야 해요.';
  }
  function record(p) {
    return Object.keys(labels).map(function (k) {
      var n = p.games.filter(g => g.result === k).length;
      return n ? n + labels[k] : '';
    }).filter(Boolean).join(' ') || '선택 전';
  }
  function points(p) { return p.me.min + (p.me.rem ? '–' + p.me.max : '') + '점'; }
  function verdict(p) {
    if (p.official) return '최종 순위 ' + p.rank + '위';
    return p.state === 'safe' ? '승점 기준 ' + p.rank + '위 이내' : p.state === 'tie' ? '동률 가능 · 판정 보류' :
      p.state === 'out' ? p.slots + '위 진입 불가' : '다른 결과 확인 필요';
  }
  function panel(p, label, top) {
    var games = p.games.map(g => '<div class="r71-match"><span>' + g.day.slice(5).replace('-', '.') + '</span><b>' +
      esc(g.team) + '</b><strong class="r71-' + g.result + '">' + labels[g.result] + '</strong></div>').join('');
    var bars = p.near.slice(0, 2).sort((a, b) => a.pos - b.pos).map(x =>
      '<div class="r71-bar"><span>' + esc(x.team) + ' 최대 <b>' + x.max + '점</b></span><i><i style="width:' +
      (100 * Math.max(0, x.max) / top).toFixed(2) + '%"></i></i></div>').join('');
    return '<div class="r71-plan r71-' + p.state + '"><div class="r71-lead"><div class="r71-cap"><b>' + record(p) + '</b>' + label +
      '</div><strong class="r71-points">' + points(p) + '</strong><b>' + verdict(p) + '</b></div>' +
      (games ? '<div class="r71-games">' + games + '</div>' : '') + '<div class="r71-bars">' + bars + '</div></div>';
  }
  function explain(p, saved) {
    var prior = saved && new Map(saved.rows.map(x => [x.team, x.max]));
    return '<div class="r71-scroll" tabindex="0" role="region" aria-label="구단별 승점 계산 근거"><table><thead><tr><th>구단</th>' +
      '<th>현재</th><th>맞대결</th><th>잔여</th><th>최대</th>' + (prior ? '<th>고정안 최대</th>' : '') + '</tr></thead><tbody>' +
      p.rows.map(x => '<tr' + (x === p.me ? ' class="r71-us"' : '') + '><th scope="row">' + esc(x.team) + '</th><td>' +
        x.points + '</td><td>' + (x.used ? '+' + x.add : '—') + '</td><td>' + x.rem + '경기</td><td><b>' + x.max +
        '</b></td>' + (prior ? '<td>' + prior.get(x.team) + '</td>' : '') + '</tr>').join('') +
      '</tbody></table></div><div class="r71-note">현재 승점에 고른 맞대결 승점과 나머지 경기당 3점을 더했어요. — 표시는 고른 맞대결이 없다는 뜻이에요.</div>';
  }
  function html(d, wi, fx) {
    Y.esCss('race71Css', 'v6-race.css');
    var p = calc(d, wi.pick, fx);
    if (!p.ok) return '<div class="d8r" role="status"><b>승점 계산 보류</b> · ' + p.reason + '</div>';
    var saved = wi.pin && calc(d, wi.pin, fx);
    if (saved && !saved.ok) saved = null;
    var top = Math.max(1, p.rows[0].max, saved ? saved.rows[0].max : 0);
    var pin = saved || p.games.length ? '<button type="button" data-r71="pin" aria-pressed="' + !!saved + '">' +
      (saved ? '고정 해제' : '이 가정 고정') + '</button>' : '';
    return '<div class="d8r"><div class="r71-head"><h4>' + p.goal + ' 경우의 수</h4>' + pin +
      '<button type="button" data-r71="why" aria-expanded="' + !!wi.why + '">' + (wi.why ? '비교로 돌아가기' : '왜? · 계산 근거') +
      '</button></div><div class="r71-note">순위표 기준 ' + p.slots + '위 이내 · 승 3점 / 무 1점 / 패 0점 · ' +
      (p.games.length ? '맞대결 ' + p.games.length + '경기를 양쪽에 반영했어요.' : !p.me.rem ? '우리 팀의 리그 일정이 끝났어요.' : '위에서 승·무·패를 골라 두 가정을 비교해 보세요.') +
      (p.adjusted ? ' 승·무 기록과 다른 승점은 순위표에 나온 값을 썼어요.' : '') +
      '</div><div role="status">' + (wi.why ? '<b>현재 가정 · ' + record(p) + ' · ' + points(p) + ' · ' + verdict(p) + '</b>' + explain(p, saved) :
      '<div class="r71-grid' + (saved ? ' pair' : '') + '">' + (saved ? panel(saved, '고정한 가정', top) : '') + panel(p, '현재 가정', top) + '</div>') +
      '<div class="r71-line">' + esc(summary(p)) + '</div></div><div class="r71-note">다른 팀끼리의 대진은 제외하고 각 팀의 최대 승점을 따로 계산해요. 실제 순위는 달라질 수 있어요.</div></div>';
  }
  Y.mods.race = { calc: calc, html: html };
})();
