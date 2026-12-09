/* Photo-led match programme. All names and statistics come from the active career. */
(function () {
  'use strict';
  const Y = window.YG;
  const esc = Y.esc;
  const present = v => v != null && v !== '' && Number.isFinite(Number(v));
  const button = (view, content, cls) =>
    '<button type="button" class="' + cls + '" data-mp-view="' + view + '">' + content + '</button>';

  function leaders(d, field) {
    const roster = (d.squad || []).filter(p =>
      p && p.name && present(p[field]) && Number(p[field]) > 0 &&
      (field !== 'rating' || Number(p.apps) > 0 || Number(p.minutes) > 0));
    // The roster order breaks ties. The displayed total remains the player's recorded figure.
    return roster.reduce((best, p) => !best || Number(p[field]) > Number(best[field]) ? p : best, null);
  }

  function kickoff(next) {
    if (!next) return '';
    const date = String(next.date || '');
    const embeddedTime = date.match(/[T ](\d{2}:\d{2})/);
    const time = [next.kickoff, next.time].find(v => typeof v === 'string' && /^\d{1,2}:\d{2}$/.test(v));
    const venue = next.home === true ? '홈' : next.home === false ? '원정' : '';
    return [date.split(/[T ]/)[0], time || (embeddedTime && embeddedTime[1]), venue, next.comp].filter(Boolean).join(' · ');
  }

  function facts(d) {
    const st = d.status || {};
    const strip = String(st.form || '').toUpperCase().split('').filter(x => /^[WDL]$/.test(x)).slice(-5);
    const names = { W: '승', D: '무', L: '패' };
    const form = strip.map(x => '<b class="mp-form-' + x + '">' + names[x] + '</b>').join('');
    return '<div class="mp-facts">' +
      button('predict', '<span>리그 순위</span><strong>' + (Number(st.position) > 0 ? esc(st.position) + '위' : '집계 전') + '</strong>', 'mp-fact') +
      button('predict', '<span>승점</span><strong>' + (present(st.points) ? esc(st.points) : '집계 전') + '</strong>', 'mp-fact') +
      button('matches', '<span>최근 리그 폼</span><strong class="mp-form">' + (form || '경기 대기') + '</strong>', 'mp-fact') +
      '</div>';
  }

  function cover(d) {
    const next = (d.next || [])[0], last = (d.recent || [])[0], player = leaders(d, 'goals');
    const score = last && present(last.gf) && present(last.ga) ? esc(last.gf) + ' – ' + esc(last.ga) : '결과 대기';
    const lastLabel = last && last.opp ? 'vs ' + last.opp : '완료된 경기 없음';
    const fixture = next && next.opp ? 'vs ' + next.opp : '다음 일정 대기';
    const heading = '<header class="mp-head"><h2 lang="en">MATCHDAY</h2><span>' +
      esc([d.season, d.division].filter(Boolean).join(' / ')) + '</span></header>';
    const crest = d.hasCrest ? '<img class="mp-crest" src="/img/crest" alt="" onerror="this.hidden=true">' : '';
    const clubColour = /^#[0-9a-f]{6}$/i.test(d.color || '') ? ' style="--mp-club:' + d.color + '"' : '';
    const hero = '<article class="mp-hero"><div class="mp-cover-copy"><span class="mp-flag">다음 경기</span>' +
      '<div class="mp-matchup"><span>' + crest + esc(d.club || '우리 팀') + '</span><h3>' + esc(fixture) + '</h3></div>' +
      '<p>' + esc(kickoff(next) || '일정이 등록되면 표시돼요') + '</p>' +
      button('matches', '경기 일정 <span aria-hidden="true">↗</span>', 'mp-cta') + '</div></article>';
    const result = button('matches', '<span class="mp-label">직전 경기</span><strong>' + score +
      '</strong><span class="mp-caption">' + esc(lastLabel) + '</span>', 'mp-tile mp-result');
    const feature = '<span class="mp-label">팀 내 최다 득점</span><strong>' +
      esc(player ? player.name : '기록 대기') + '</strong><span class="mp-caption">' +
      esc(player ? player.goals + '골' : '첫 득점 후 표시') + '</span>';
    const star = player ? '<button type="button" class="mp-tile mp-star" data-mp-player="' +
      esc(player.name) + '">' + feature + '</button>' : '<div class="mp-tile mp-star">' + feature + '</div>';
    return '<section class="mp-cover" aria-label="매치 포스터"' + clubColour + '>' + heading +
      '<div class="mp-spread">' + hero + '<div class="mp-aside">' + result + star +
      '</div></div>' + facts(d) + '</section>';
  }

  function squad(d) {
    const fields = [['goals', '최다 득점', '골'], ['assists', '최다 도움', '도움'], ['rating', '최고 평점', '']];
    const cards = fields.map(([key, label, unit]) => {
      const p = leaders(d, key);
      if (!p) return '<div class="mp-person mp-idle"><span>' + label + '</span><strong>기록 대기</strong></div>';
      const val = key === 'rating' ? Number(p.rating).toFixed(2) : p[key] + unit;
      return '<button type="button" class="mp-person" data-mp-player="' + esc(p.name) +
        '"><span class="mp-portrait">' + Y.faceHtml(Number(p.id) > 0 ? Number(p.id) : null, p.name, 'mp-face') +
        '</span><span class="mp-bio"><small>' + label + '</small><strong>' + esc(p.name) +
        '</strong></span><b class="mp-value">' + esc(val) + '</b></button>';
    }).join('');
    return '<section class="mp-squad" aria-label="선수단 시즌 기록"><header class="mp-head"><h2 lang="en">SQUAD</h2><span>' +
      esc(d.club || '') + ' / 시즌 기록</span></header><div class="mp-leaders">' + cards + '</div></section>';
  }

  document.addEventListener('click', ev => {
    const target = ev.target.closest('[data-mp-view], [data-mp-player]');
    if (!target || !target.closest('.mp-cover, .mp-squad')) return;
    if (target.dataset.mpPlayer) Y.openPlayer(target.dataset.mpPlayer);
    else Y.navGo(target.dataset.mpView);
  });
  Y.mods.matchposter = { cover, squad };
})();
