// Season-by-season club yearbook. No report loads until the user opens a season.
(function (Y) {
  'use strict';
  const arr = a => Array.isArray(a) ? a.filter(Boolean) : [];
  const text = a => typeof a === 'string' ? a.trim() : '';
  const id = p => p && /^[1-9]\d*$/.test(String(p.id)) ? String(p.id) : '';
  const stat = n => Number.isSafeInteger(n) && n >= 0 ? n : null;
  const stats = a => a.map(stat);
  const owner = d => JSON.stringify([d.career,d.club,d.season,!!d.pastOff]);
  const esc = v => Y.esc(String(v == null ? '' : v));
  function archive(d) {
    const a = d.past;
    return !d.pastOff && a && text(d.club) && a.club === d.club &&
      (!a.season || a.season === d.season) ? arr(a.players) : [];
  }
  function roster(d) {
    const players = arr(d.squad), seen = new Set(), duplicates = new Set();
    for (const p of players) {
      if (seen.has(id(p))) duplicates.add(id(p));
      seen.add(id(p));
    }
    const known = new Set(archive(d).map(p => id(p) + '|' + text(p.name)));
    const linked = p => known.has(id(p) + '|' + text(p.name));
    return players.filter(p => id(p) && text(p.name) && !duplicates.has(id(p)))
      .sort((a, b) => linked(b) - linked(a) || a.name.localeCompare(b.name, 'ko'));
  }
  function history(p, year, club) {
    if (!p) return null;
    // c contains other clubs and youth teams as well. s is the older club-only format.
    const records = arr(p.c).filter(Array.isArray);
    const rows = records.length ? records.filter(a => a[0] === year && a[2] === club) :
      arr(p.s).filter(a => Array.isArray(a) && a[0] === year);
    if (rows.length !== 1) return null;
    const r = rows[0], start = records.length ? 4 : 2;
    if (r[1] != null && /^\d{4}/.test(year) && String(r[1]) !== year.slice(0,4)) return null;
    return stats([r[start],r[start+1],r[start+2]]);
  }
  function timeline(d, playerId) {
    const p = roster(d).find(q => id(q) === String(playerId));
    const matches = p ? archive(d).filter(q => id(q) === id(p)) : [];
    const past = matches.length === 1 && text(matches[0].name) === text(p.name) ? matches[0] : null;
    const byYear = new Map();
    if (text(d.club)) for (const y of arr(d.careerSeasons)) {
      if (y.club !== d.club || !text(y.season) || y.season === d.season) continue;
      byYear.set(y.season,byYear.has(y.season) ? null : y);
    }
    const rows = Array.from(byYear.keys()).sort().map(season => {
      const y = byYear.get(season);
      return { season, division:y && y.division, position:y && y.position,
        result:y ? y.outcome || '시즌 종료' : '기록 중복', numbers:y && history(past,season,d.club) };
    });
    const st = d.status || {}, pre = d.phase === 'preseason';
    if (text(d.club) && text(d.season)) rows.push({
      season:d.season, live:true, division:d.division,
      position:!pre && +st.position > 0 ? st.position + '위' : null,
      result:pre ? '시즌 준비 중' : d.seasonComplete || d.phase === 'review' ? '시즌 종료' : '진행 중',
      numbers:p && !pre ? stats([p.apps,p.goals,p.assists]) : null
    });
    return {p, rows, past:!!past};
  }

  function open(trophy) {
    const d = Y.state.data, anchor = document.querySelector('[data-lbgo="years"]');
    if (!d || !anchor || !anchor.getClientRects().length || document.getElementById('yr71')) return;
    Y.esCss('yr71css','v6-years.css');
    const key = owner(d), players = roster(d);
    const el = document.createElement('dialog');
    el.id = 'yr71';
    el.setAttribute('aria-labelledby','yr-title');
    el.innerHTML = '<header><div><small>' + esc(d.club || '구단 미확인') + ' · 구단 연감</small>' +
      '<h2 id="yr-title">선수와 함께한 시즌</h2></div>' +
      (players.length ? '<label>선수 선택<select>' + players.map((p,i) =>
        '<option value="' + i + '">' + esc(p.name) + ' · ' + esc(p.pos || '포지션 미확인') +
        (p.number ? ' #' + esc(p.number) : '') + '</option>').join('') + '</select></label>' : '') +
      '<button type="button" data-yr="close" aria-label="닫기">닫기</button></header><div class="yr-body"></div>';
    const body = el.querySelector('.yr-body'), select = el.querySelector('select');
    function draw(index, focus) {
      if (!players.length) { body.textContent = '이름과 식별 정보를 확인한 선수가 아직 없어요.'; return; }
      const {p,rows,past} = timeline(d,id(players[+select.value]));
      if (!rows.length) { body.textContent = '아직 구단 연감에 연결할 시즌이 없어요.'; return; }
      const active = index == null ? rows.length-1 : index, y = rows[active];
      const celebrate = /승격|우승/.test(y.result);
      const num = (row,i) => row.numbers && row.numbers[i] != null ? row.numbers[i] : '—';
      const cols = a => a.map((v,i) => '<span' + (i === 0 ? ' class="yr-when"' : '') + '>' +
        esc(v == null || v === '' ? '—' : v) + '</span>').join('');
      body.innerHTML =
        '<section aria-live="polite"><div class="yr-season">' + (celebrate ? trophy() : '') +
        '<div><small>' + esc(y.season) + ' · ' + esc(y.division || '리그 미확인') + '</small><div>' +
        '<strong>' + esc(y.position || '순위 미정') + '</strong> ' + esc(y.result) + '</div></div></div>' +
        '<div class="yr-player"><b>' + esc(p.name) + '</b><div class="yr71-stats">' +
        ['경기','골','도움'].map((s,i) => '<div><strong>' + num(y,i) + '</strong> ' + s + '</div>').join('') +
        '</div></div></section><div class="yr-grid">' + cols(['시즌','리그','순위','결과','출전','골','도움']) + '</div>' +
        rows.map((row,i) => '<button type="button" class="yr-grid" data-year="' + i + '" aria-pressed="' + (i === active) + '">' +
          cols([row.season,row.division,row.position,row.result,num(row,0),num(row,1),num(row,2)]) + '</button>').join('') +
        '<footer><div>' + (d.pastOff ? '과거 기록이 꺼져 있어요. ' : !past ? '이 선수와 일치하는 구단 이력이 없어요. ' : '') +
        '확인되지 않은 값은 —로 표시해요.<br>시즌마다 집계한 대회가 다를 수 있어요.</div>' +
        '<button type="button" data-yr="player">선수 기록 열기</button>' +
        (y.result !== '기록 중복' ? '<button type="button" data-yr="season">이 시즌 기록 보기 ›</button>' : '') + '</footer>';
      if (focus) body.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      body.onclick = e => {
        const t = e.target.closest('button');
        if (!t) return;
        if (t.hasAttribute('data-year')) return draw(+t.dataset.year,true);
        const current = Y.state.data;
        el.close();
        if (!current || owner(current) !== key) return;
        if (t.dataset.yr === 'player') {
          const now = roster(current).find(q => id(q) === id(p) && q.name === p.name);
          if (now) Y.openPlayer({id:now.id,name:now.name,row:now});
        } else if (t.dataset.yr === 'season') Y.reviewOpen('home',y.live ? 'live' : 'past|' + d.club + '|' + y.season);
      };
    }
    if (select) select.onchange = () => draw();
    el.querySelector('[data-yr="close"]').onclick = () => el.close();
    el.addEventListener('keydown',e => e.stopPropagation());
    draw();
    document.body.appendChild(el);
    el.showModal();
    const watch = setInterval(() => {
      if (!Y.state.data || owner(Y.state.data) !== key || !document.querySelector('[data-lbgo="years"]')?.getClientRects().length) el.close();
    },750);
    el.onclose = () => { clearInterval(watch); el.remove(); };
  }
  Y.mods.years = {open,timeline};
})(window.YG);
