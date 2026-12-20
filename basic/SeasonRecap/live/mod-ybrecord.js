/* YagoBet 기록 — read one shop snapshot when the dialog opens. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || !Y.mods || Y.mods.ybrecord) return;
  const esc = Y.esc;
  const number = n => (+n || 0).toLocaleString('ko-KR');
  const rate = s => s.slips ? (100 * s.hits / s.slips).toFixed(1) + '%' : '—';
  const delta = n => '<b class="' + (n > 0 ? 'ybr-win' : n < 0 ? 'ybr-loss' : '') + '">' +
    (n > 0 ? '+' : n < 0 ? '−' : '') + number(Math.abs(n)) + '</b>';
  const filters = {all:'전체', our:'우리 경기', other:'다른 경기', cup:'컵'};
  const results = {w:'적중', l:'실패', c:'조기 정산', v:'환불', x:'취소'};
  const heading = (title, extra) => '<div class="ybr-line"><h3>' + title + '</h3>' + extra + '</div>';
  const th = labels => '<thead><tr>' + labels.map(label => '<th scope="col">' + label + '</th>').join('') + '</tr></thead>';

  function rank(s, label) {
    const t = s.tier;
    const progress = t.to == null ? 100 : Math.max(0, Math.min(100, (t.points - t.from) * 100 / (t.to - t.from)));
    const goal = t.to == null ? '최고 등급이에요' : esc(t.next) + '까지 ' + number(t.to - t.points) + '점';
    return '<div class="ybr-rank" data-level="' + (+t.level) + '">' +
      '<span class="ybr-medal" aria-hidden="true">' + number(t.level) + '</span>' +
      '<div><div class="ybr-line"><span>' + label + '</span><b>' + esc(t.name) + '</b></div>' +
      '<div class="ybr-track"><i style="width:' + progress + '%"></i></div>' +
      '<div class="ybr-line"><span>' + number(t.points) + '점</span><span>' + goal + '</span></div></div></div>';
  }

  function summary(a) {
    const partial = a.legacy ? '*' : '';
    const metrics = [
      ['정산', number(a.slips) + '장'], ['적중', number(a.hits) + '장'], ['적중률', rate(a)], ['최장 연속 적중' + partial, number(a.run) + '장'],
      ['건 금액', number(a.staked)], ['환급액' + partial, number(a.won)], ['누적 손익' + partial, delta(a.net)], ['한 장 최고 수익' + partial, delta(a.best)]
    ];
    return '<section>' + heading('통산 기록', '<small>단위 · Y코인</small>') + '<dl>' +
      metrics.map(([label,value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('') + '</dl></section>';
  }

  function seasons(m) {
    const rows = m.seasons.map(s => '<tr' + (s.sea === m.current.sea ? ' class="ybr-now"' : '') + '><th scope="row">' + esc(s.sea) +
      '</th><td>' + number(s.slips) + '</td><td>' + number(s.hits) + '</td><td>' + rate(s) + '</td><td>' + delta(s.net) + (s.legacy ? '*' : '') + '</td></tr>').join('');
    return '<section class="ybr-seasons">' + heading('시즌별 기록','<small>단위 · 장 / Y코인</small>') +
      '<div class="ybr-scroll"><table aria-label="시즌별 기록">' + th(['시즌','정산','적중','적중률','손익']) +
      '<tbody>' + rows + '</tbody></table></div><div class="ybr-note"><b>통산 환불·취소 ' + number(m.all.refunds) + '장</b>' +
      '<p>환불과 취소는 통계에서 빼요. 환급액에는 돌려받은 원금이 포함돼요.</p>' +
      (m.all.legacy ? '<p>* 이전 시즌의 요약 기록도 포함해요. 환급액·손익·최고 수익·연속 적중은 확인할 수 있는 기록만 계산해요.</p>' : '') +
      '</div></section>';
  }

  function history(m) {
    const buttons = Object.keys(filters).map(k => '<button type="button" data-ybr-filter="' + k + '" aria-pressed="' +
      (k === 'all') + '">' + filters[k] + '</button>').join('');
    const options = m.seasons.map((s,i) => '<option value="' + i + '">' + esc(s.sea) + '</option>').join('');
    return '<section class="ybr-history">' +
      heading('최근 내역', '<div class="ybr-controls"><select aria-label="내역 시즌 선택"><option value="">전체 시즌</option>' +
      options + '</select><div class="ybr-toggle" role="group" aria-label="경기 필터">' + buttons + '</div></div>') +
      '<table id="ybrSlips" aria-label="최근 야고벳 내역">' + th(['날짜','경기','예측','결과','손익']) + '<tbody></tbody></table>' +
      '<p class="ybr-empty" hidden></p><div class="ybr-pager"><span aria-live="polite"></span>' +
      '<button type="button" data-ybr-page="-1">이전</button><button type="button" data-ybr-page="1">다음</button></div></section>';
  }

  function slip(q) {
    const color = q.res === 'w' ? 'ybr-win' : q.res === 'l' ? 'ybr-loss' : '';
    const odds = +q.odds > 0 ? '×' + (+q.odds).toFixed(2) : '—';
    const type = q.cup ? '컵' : q.kind === 'n' ? '다음 골' : q.kind === 's' ? '스코어 6' : q.kind === 't' ? '다른 경기' : '우리 경기';
    return '<tr><td>' + esc(q.day || '—') + '<small>' + type + '</small></td>' +
      '<td><b>' + esc(q.match || '—') + '</b><small>' + esc(q.comp || q.sea) + '</small></td>' +
      '<td>' + esc(q.pick || '—') + '<small>' + odds + '</small>' +
      (q.kind === 'b' && !q.cup && /^[wl]$/.test(q.res) ? '<span hidden data-t8-pick="' + esc(q.key) + '"></span>' : '') + '</td>' +
      '<td class="' + color + '">' + (results[q.res] || '—') + '</td><td>' + delta(q.net) +
      '<small>' + (q.amt ? '원금 ' + number(q.amt) : '무료') + '</small></td></tr>' +
      (q.why ? '<tr class="ybr-reason"><td colspan="5">' + esc(q.why) + '</td></tr>' : '');
  }

  function awards(m) {
    const ladder = m.tiers.map((t,i) => '<li data-level="' + (i + 1) + '"><span class="ybr-medal" aria-hidden="true">' + (i+1) +
      '</span><b>' + esc(t.name) + '</b><span>' + number(t.from) + '점</span></li>').join('');
    const items = m.achievements.map(a => '<li><span aria-hidden="true">' + esc(a.icon) + '</span><div><b>' + esc(a.name) +
      '</b>' + (a.got ? '<strong class="ybr-win">달성</strong>' : '<small>도전 중</small>') + '<p>' + esc(a.desc) + '</p></div></li>').join('');
    const count = m.achievements.filter(a => a.got).length;
    return '<section>' + heading('등급 기준', '<small>필요 점수</small>') + '<ol class="ybr-ladder">' + ladder + '</ol>' +
      '<p class="ybr-note">정산한 장수와 적중 횟수, 적중률, 순이익으로 점수를 계산해요. 시즌 등급은 매 시즌 새로 시작해요.</p></section>' +
      '<section>' + heading('야고벳 업적', '<b>' + count + ' / ' + m.achievements.length + ' 달성</b>') +
      '<ul class="ybr-badges">' + items + '</ul></section>';
  }

  function close() { document.querySelector('.ybr-ov')?.remove(); }
  function open() {
    if (document.getElementById('ybrDialog')) return;
    const model = Y.ybx_.records();
    if (!model) return;
    Y.esCss('ybrCss', 'v6-ybrecord.css');
    const ov = document.createElement('div');
    ov.className = 'ybr-ov';
    ov.innerHTML = '<div id="ybrDialog" role="dialog" aria-modal="true" aria-labelledby="ybrTitle" tabindex="-1">' +
      '<div class="ybr-bar"><h2 id="ybrTitle"><i>Yago<span>Bet</span></i> 기록</h2>' +
      '<div class="ybr-toggle" role="group" aria-label="기록 화면">' +
      '<button type="button" data-ybr-view="stats" aria-pressed="true">통계·내역</button>' +
      '<button type="button" data-ybr-view="awards" aria-pressed="false">등급·업적</button></div>' +
      '<button type="button" data-ybr-close aria-label="야고벳 기록 닫기">✕</button></div>' +
      '<div class="ybr-body"><div class="ybr-grid"><section class="ybr-ranks" aria-label="내 등급">' +
      rank(model.all,'통산 등급') + rank(model.current,esc(model.current.sea) + ' 시즌 등급') + '</section>' + summary(model.all) + '</div>' +
      '<div class="ybr-grid" id="ybrStats">' + seasons(model) + history(model) + '</div>' +
      '<div class="ybr-grid" id="ybrAwards" hidden></div></div></div>';
    const get = selector => ov.querySelector(selector);
    const select = get('select');
    let filter = 'all', page = 0;
    const size = window.innerHeight < 900 ? 4 : 6;
    function render() {
      const season = model.seasons[select.value];
      const rows = model.log.filter(q => {
        if (season && q.sea !== season.sea) return false;
        if (filter === 'cup') return q.cup;
        if (filter === 'our') return q.kind === 'b' || q.kind === 'n' || q.kind === 'p';
        if (filter === 'other') return q.kind === 's' || q.kind === 't';
        return true;
      });
      const start = page * size, end = Math.min(start + size, rows.length);
      get('#ybrSlips tbody').innerHTML = rows.slice(start,end).map(slip).join('');
      if (get('[data-t8-pick]')) Y.loadMod('top8', () => Y.mods.top8.links(ov));
      get('.ybr-empty').hidden = !!rows.length;
      get('.ybr-empty').textContent = model.log.length ? '조건에 맞는 최근 내역이 없어요.' : '예측이 정산되면 여기에 보여요.';
      get('.ybr-pager span').textContent = '최근 최대 120장 · ' + (rows.length ? (start + 1) + '–' + end + ' / ' : '') + rows.length + '장';
      get('[data-ybr-page="-1"]').disabled = !page;
      get('[data-ybr-page="1"]').disabled = end >= rows.length;
    }
    select.onchange = () => { page = 0; render(); };
    ov.onclick = e => {
      if (e.target === ov || e.target.closest('[data-ybr-close]')) return close();
      const button = e.target.closest('button');
      if (!button) return;
      const {ybrFilter, ybrView, ybrPage} = button.dataset;
      if (ybrFilter || ybrView) {
        button.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      }
      if (ybrView) {
        const pane = get('#ybrAwards');
        if (ybrView === 'awards' && !pane.firstChild) pane.innerHTML = awards(model);
        pane.hidden = ybrView !== 'awards';
        get('#ybrStats').hidden = !pane.hidden;
        get('.ybr-body').scrollTop = 0;
      } else if (ybrFilter || ybrPage) {
        if (ybrFilter) { filter = ybrFilter; page = 0; }
        else page += +ybrPage;
        render();
      }
    };
    ov.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Escape') close();
    };
    render();
    document.body.appendChild(ov);
    get('#ybrDialog').focus({preventScroll:true});
  }
  Y.mods.ybrecord = {open, close};
})();
