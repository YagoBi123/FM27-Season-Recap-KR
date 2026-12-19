/* Competition and opponent links. Loaded by 참가 대회 or a club search result only. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.matchlinks) return;
  const arr = a => Array.isArray(a) ? a.filter(Boolean) : [];
  const norm = s => String(s || '').replace(/\s+/g,'').toLowerCase();
  const day = x => String(x || '').slice(0,10);
  const score = x => /^\d+$/.test(x) && Number.isSafeInteger(+x);

  // A league flag must not pull another named competition's scores into this one.
  function rows(d) {
    const map = new Map(), today = day(d.gameDate);
    function add(g, comp, fixture, direct) {
      if (!g || !g.opp || (g.club && g.club !== d.club) || (g.season && g.season !== d.season)) return;
      const date = day(g.date), name = g.comp || comp || ((g.league || g.lg) ? d.division : '') || '';
      if (!fixture && date && today && date > today) return;
      // A report can omit the competition or venue. Only fill in a missing
      // field when the dated opponent has a single compatible match.
      const key = JSON.stringify([date,norm(g.opp)]);
      const bucket = map.get(key) || [];
      const matches = bucket.filter(x=>(norm(x.comp)===norm(name) || date && (!x.comp || !name)) &&
        (x.home===g.home || date && (x.home==null || g.home==null)));
      const prev = matches.length===1 ? matches[0] : matches.find(x=>norm(x.comp)===norm(name) && x.home===g.home);
      if (prev && !prev.fixture && fixture) return;
      const r = Object.assign({}, prev, { date, comp:(prev && prev.comp) || name, opp:g.opp, home:g.home == null && prev ? prev.home : g.home, fixture });
      if (g.stage || g.st) r.stage = g.stage || g.st;
      if (fixture) {
        r.pastDate = !!(date && today && date < today);
        if (direct && (!date || !today || date >= today)) r.fx = [g.date,g.opp,g.home,g.comp].join('|');
      } else {
        delete r.fx;
        if (score(g.gf) && score(g.ga)) r.result = g.gf + ' – ' + g.ga;
        if (g.penWin || g.penLoss || g.pen) r.pen = g.penWin ? 'W' : g.penLoss ? 'L' : g.pen;
        if (direct && g.id) r.id = g.id;
      }
      if (prev) bucket[bucket.indexOf(prev)] = r;
      else bucket.push(r);
      map.set(key,bucket);
    }
    const log = Y.loadJson?.('yagobi.matchlog.' + (d.career || d.club || ''), []);
    arr(log).filter(g => g.club === d.club && g.season === d.season).forEach(g => add(g,'',false));
    arr(d.recent).forEach(g => add(g,'',false));
    arr(d.next).forEach(g => add(g,'',true,true));
    arr(d.cupRuns).forEach(c => {
      arr(c.games).forEach(g => add(g,c.name,false));
      add(c.next,c.name,true);
    });
    arr(Y.mcSeason?.(d)).forEach(r => {
      const h = r.mineHome ?? (r.home === d.club);
      if ((h ? r.home : r.away) !== d.club || !score(r.hs) || !score(r.as)) return;
      add({date:r.date,comp:r.comp,home:h,opp:h?r.away:r.home,gf:h?r.hs:r.as,ga:h?r.as:r.hs,id:r.id},'',false,true);
    });
    return [...map.values()].flat().sort((a,b) => a.fixture - b.fixture || (a.fixture ? 1 : -1) * a.date.localeCompare(b.date));
  }
  function select(list, q) {
    return list.filter(g => (!q.comp || norm(q.comp) === norm(g.comp)) && (!q.opp || norm(q.opp) === norm(g.opp))
      && (!q.date || g.date === day(q.date)) && (q.home == null || g.home === q.home));
  }
  function row(g) {
    const e = Y.esc, where = g.home == null ? '장소 미정' : g.home ? '홈' : '원정';
    const scoreText = g.fixture ? (g.pastDate ? '결과 미수신' : '예정') : (g.result || '점수 미확인') + (g.pen === 'W' ? ' · PK승' : g.pen === 'L' ? ' · PK패' : '');
    const tag = g.id ? 'button' : 'div';
    return '<' + tag + ' class="ml-row"' + (g.id ? ' type="button" data-ysreport data-mcsel="' + e(g.id) + '"' : '') + '>' +
      '<span>' + e(g.date || '날짜 미정') + '<small>' + where + '</small></span><span><b>' + e(g.opp) +
      '</b><small>' + e([g.comp,g.stage].filter(Boolean).join(' · ') || '대회 미정') +
      '</small></span><b>' + e(scoreText) + '</b><small>' + (g.id ? '리포트 열기 ›' : g.fixture ? '일정' : '결과만') + '</small></' + tag + '>';
  }
  // Calendar buttons already select a report by ID, reset filters and reveal older rows.
  // In the five-room shell the full table also needs to be opened above that report.
  function reveal(id) {
    if (Y.state.view !== 'matches' || String(Y.state.mcSel) !== id) return;
    document.querySelector('#y5Match.ym-schedule [data-ym-detail][aria-expanded=false]')?.click();
    const report = document.querySelector('#view-matches .mtc-cols > .stack:last-child');
    report?.scrollIntoView({block:'start'});
  }
  function open(q) {
    const d = Y.state.data;
    if (!d || (!q.opp && !q.comp)) return;
    const list = select(rows(d),q), title = q.comp || q.opp;
    const past = list.filter(g => !g.fixture), next = list.filter(g => g.fixture);
    const desk = Y.mods.yg5desk, fx = next.find(g => g.fx);
    if (desk && fx && document.body.classList.contains('yg5')) desk.fx = fx.fx;
    Y.navGo('matches');
    Y.esCss('y7MatchLinksCss','v6-matchlinks.css');
    document.getElementById('y7MatchLinks')?.close();
    const box = document.createElement('dialog');
    box.id = 'y7MatchLinks';
    box.setAttribute('aria-labelledby','y7MatchesTitle');
    const group = (s,a) => a.length ? '<h3>' + s + ' · ' + a.length + '</h3>' + a.map(row).join('') : '';
    box.innerHTML = '<header><div><small>일정 · 리포트　/　' + Y.esc(d.season) +
      '</small><h2 id="y7MatchesTitle">' + Y.esc(title) + '</h2></div><button type="button" data-ml-close autofocus>닫기</button></header>' +
      '<div class="ml-body">' + group('경기 결과',past) + group('받은 일정',next) +
      (!list.length ? '<p>이 조건에 맞는 경기 자료가 아직 없어요.</p>' : '') + '</div>' +
      '<footer>' + (past.length ? '우리 팀 점수를 먼저 표시해요. 세부 기록이 있는 경기만 리포트를 열 수 있어요.' : '예정된 경기와 날짜는 바뀔 수 있어요.') + '</footer>';
    box.onclose = () => box.remove();
    box.onclick = e => {
      const button = e.target.closest('button');
      if (!button) return;
      const id = button.dataset.mcsel;
      box.close();
      if (!id) return;
      const cur=Y.state.data;
      if(!cur || cur.career!==d.career || cur.club!==d.club || cur.season!==d.season ||
        !!cur.archive!==!!d.archive || !select(rows(cur),q).some(g=>String(g.id)===id)) {
        e.stopPropagation();
        return Y.toast?.('⚽','경기 기록이 바뀌었어요','다시 열어 주세요.',false,true);
      }
      // Let app.js handle data-mcsel once, then use the existing summary/detail switch.
      const done = () => requestAnimationFrame(() => reveal(id));
      if (document.body.classList.contains('yg5')) Y.loadMod('yg5match',done);
      else done();
    };
    document.body.appendChild(box);
    box.showModal();
  }
  Y.mods.matchlinks = { open, rows, select };
})(window.YG);
