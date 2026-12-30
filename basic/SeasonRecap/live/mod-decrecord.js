/* 시즌 기록 · 결정으로 나눈 성적. Use the same boundaries as 결정의 전과 후,
   but count the entire league season on either side, including short runs. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.decrecord) return;
  const view = document.getElementById('view-records'), esc = Y.esc;
  if (!view) return;
  const counts = new WeakMap();
  let scope, season, expanded = false;

  function css() {
    if (document.getElementById('dcr-css')) return;
    const el = document.createElement('style');
    el.id = 'dcr-css';
    el.textContent = `
#view-records .dcr{margin-bottom:14px;container-type:inline-size;font-size:14px;line-height:1.55;color:var(--ink);overflow-wrap:anywhere}
.dcr summary{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;list-style:none;cursor:pointer;font-size:16px;font-weight:800}
.dcr summary::-webkit-details-marker{display:none}
.dcr summary::after{content:'펼치기';margin-left:auto;font-size:13px;font-weight:700;color:var(--muted)}
.dcr[open] summary::after{content:'접기'}
.dcr summary span,.dcr p,.dcr .dcr-n,.dcr time{font-size:13px;font-weight:500;color:var(--muted)}
.dcr p{margin:0}
.dcr .dcr-top{display:flex;align-items:center;gap:8px 22px;flex-wrap:wrap;margin:14px 0}
.dcr .dcr-top p{flex:1 1 340px}
.dcr select{font:inherit;font-weight:700;background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:6px 10px;max-width:100%}
.dcr :is(summary,button,select):focus-visible{outline:2px solid var(--acc);outline-offset:3px}
.dcr table{table-layout:fixed;width:100%;font-variant-numeric:tabular-nums}
#view-records .dcr :is(th,td){text-align:center;white-space:normal;padding:10px 8px;font-size:14px;color:var(--ink);border-bottom:1px solid var(--line)}
#view-records .dcr th:first-child{text-align:left;width:38%}
#view-records .dcr thead th{background:var(--soft);font-size:13px}
.dcr tbody tr:is(:hover,:focus-within){background:rgba(var(--acc-rgb),.07)}
.dcr button{display:block;max-width:100%;color:inherit;font:inherit;white-space:normal;overflow-wrap:anywhere;cursor:pointer;border:0;padding:0;text-align:left;background:none}
.dcr button strong{display:block;font-size:15px;text-decoration:underline;text-decoration-color:var(--muted);text-underline-offset:4px}
.dcr td .dcr-score{display:inline-flex;flex-wrap:wrap;justify-content:center;gap:2px 10px;font-size:16px;font-weight:700}
.dcr td .dcr-n{display:block}
.dcr td .dcr-side{display:none}
.dcr table+p{margin-top:12px}
@container (max-width:650px){
  .dcr thead{display:none}
  .dcr tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
  #view-records .dcr tbody th:first-child{grid-column:1/-1;width:auto;border:none;padding-bottom:0}
  .dcr td .dcr-side{display:inline;font-weight:700;color:var(--ink)}
}`;
    document.head.appendChild(el);
  }

  // A new snapshot supplies new arrays. Reopening this card only reads the totals.
  function score(games, side) {
    let t = counts.get(games);
    if (!t) {
      t = { W: 0, D: 0, L: 0 };
      for (const g of games) if (g.res === 'W' || g.res === 'D' || g.res === 'L') t[g.res]++;
      counts.set(games, t);
    }
    const n = t.W + t.D + t.L;
    return '<td><span class="dcr-n"><span class="dcr-side">' + side + ' · </span>' + n + '경기</span> '
      + (n ? '<span class="dcr-score"><span>' + t.W + '승</span> <span>' + t.D + '무</span> <span>' + t.L + '패</span></span>'
           : '<span class="dcr-n">기록 없음</span>') + '</td> ';
  }

  function table(d, M) {
    const years = M.seasons(d);
    if (!years.includes(season)) season = d.season;
    const { games, events: every } = M.read(d, season), events = every.filter(e => e.before.length);
    const picker = years.length > 1 ? '<select aria-label="결정으로 나눈 성적 시즌" data-dcr-year>'
      + years.map(y => '<option value="' + esc(y) + '"' + (y === season ? ' selected' : '') + '>' + esc(y) + ' 시즌</option>').join('') + '</select>'
      : season ? '<b>' + esc(season) + ' 시즌</b>' : '';
    const note = '데이터 화면은 앞뒤 경기 수를 맞춰요. 여기서는 그 시즌의 리그 경기를 모두 세요.';
    const empty = games.length ? '이 시즌에는 기록에서 찾은 결정이 없어요.' : '아직 이 시즌의 리그 경기 기록이 없어요.';
    const top = '<div class="dcr-top">' + picker + '<p>' + (events.length ? note : empty) + '</p></div>';
    if (!events.length) return top;
    return top + '<table aria-label="결정 전후의 리그 승무패"><thead><tr><th scope="col">결정 · 누르면 자세히 볼 수 있어요</th>'
      + '<th scope="col">결정 전</th><th scope="col">결정 후</th></tr></thead><tbody>'
      + events.map(e => '<tr><th scope="row"><button type="button" data-dcr-jump="' + esc(e.id) + '"><time>' + (+String(e.date).slice(5, 7) + '월 ' + +String(e.date).slice(8, 10) + '일')
        + '</time><strong>' + esc(e.title) + '</strong></button></th>' + score(e.before, '전') + score(e.after, '후') + '</tr>').join('')
      + '</tbody></table><p>시즌 첫 경기 전에 한 결정은 나눌 수 없어 뺐어요. 포메이션과 새 주전은 바뀐 첫 경기를 결정 후에 넣어요. 다른 결정은 같은 날 치른 경기를 빼요.</p>';
  }

  function card(d) {
    css();
    const k = JSON.stringify([d.career, d.club, d.season]);
    if (scope !== k) { scope = k; season = d.season; expanded = false; }
    return '<details class="card dcr"' + (expanded ? ' open' : '') + '><summary>결정으로 나눈 성적<span>리그 경기 수와 승무패</span></summary>'
      + '<div data-dcr-body></div></details>';
  }

  function refresh(box, focusYear) {
    const body = box.querySelector('[data-dcr-body]');
    function visible() {
      if (!box.isConnected || !box.open || !Y.state.data) return false;
      if (Y.state.view === 'records') return true;
      (Y.state.dirty || (Y.state.dirty = {})).records = true;
      return false;
    }
    if (!visible()) return;
    body.innerHTML = '<p role="status">경기 기록을 모으고 있어요.</p>';
    Y.loadDecide(M => {
      if (!visible()) return;
      body.innerHTML = table(Y.state.data, M);
      if (focusYear) body.querySelector('[data-dcr-year]')?.focus({ preventScroll: true });
    }, () => {
      if (visible()) body.innerHTML = '<p role="status">기록을 불러오지 못했어요. 잠시 뒤 다시 펼쳐 주세요.</p>';
    });
  }
  view.addEventListener('toggle', e => {
    const box = e.target;
    if (!box.matches('details.dcr') || !box.isConnected) return;
    expanded = box.open;
    if (expanded) refresh(box);
  }, true);
  view.addEventListener('change', e => {
    if (!e.target.matches('[data-dcr-year]')) return;
    season = e.target.value;
    refresh(e.target.closest('details.dcr'), true);
  });
  view.addEventListener('click', e => {
    const b = e.target.closest('[data-dcr-jump]');
    if (b && Y.state.view === 'records') Y.mods.decide.open(season, b.getAttribute('data-dcr-jump'));
  });
  Y.mods.decrecord = { card };
})(window.YG);
