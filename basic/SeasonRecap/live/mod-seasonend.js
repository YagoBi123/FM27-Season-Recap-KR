/* award-show-v1 (jacob 12-27): the window that opens when a season ends, one thing large at a time: 시상식, 베스트 11, 숫자로 본 시즌, 칼럼.
   It lays out the page app.js wrote (seasonReviewHtml), so a page kept from an older version gets the same four tabs. The ceremony itself is mod-awards.js. */
(function () {
  'use strict';
  const CSS = `.srx-aw{margin:-12px -18px -14px}.srx-aw>.srx-w{padding:80px;text-align:center;color:var(--muted)}
.srx-six{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.srx-six .srv-aw{grid-template-columns:minmax(92px,38%) minmax(0,1fr);grid-template-rows:auto auto;align-content:center;gap:6px 22px;padding:18px 22px;min-height:min(400px,calc(50vh - 62px))}.srx-six .srv-aw>i,.srx-six .srv-aw>.srx-t{grid-column:1;grid-row:1/3;display:block;width:100%;height:min(300px,calc(50vh - 120px));object-fit:contain;font-size:44px}.srx-six .srv-aw>:is(.face,.initials){display:none}.srx-six .srv-aw span small{font-size:15px}.srx-six .srv-aw span b{font-size:25px;white-space:normal;line-height:1.35}.srx-six .srv-aw>span{align-self:end}.srx-six .srv-aw>strong{align-self:start}.srx-six .srv-aw em{font-size:14px;margin-top:2px;white-space:normal}.srx-six .srv-aw strong{font-size:34px}.srx-six .srv-aw strong .rt{font-size:28px;padding:5px 13px}
.srx-xi{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(330px,1fr);gap:14px;align-items:stretch}.srx-xi>.srv-xi{display:flex;flex-direction:column;padding:16px 18px}.srx-xi .srv-pitch{flex:1;padding:14px 10px;grid-template-columns:minmax(0,1fr);align-content:space-evenly;min-height:min(640px,calc(100vh - 230px))}.srx-xi .srv-pitch .sr-row.xy{height:112px}.srx-xi .srv-pitch .sr-row.xy.stagger{height:138px}.srx-xi .srv-pitch .sr-pl{width:124px}.srx-xi .srv-pitch .sr-pl :is(.face,.initials){width:62px;height:62px}.srx-xi .srv-pitch .sr-pl b{font-size:15px;max-width:124px}.srx-xi .srv-pitch .sr-pl small{font-size:13px}.srx-xi .srv-note{font-size:13px}
.srx-r{display:flex;flex-direction:column;gap:14px;min-width:0}.srx-r>.srv-c{padding:16px 18px}.srx-r>.srv-c:first-child{flex:1;display:flex;flex-direction:column}.srx-l{flex:1;display:flex;flex-direction:column;justify-content:space-evenly}.srx-l>div{display:grid;grid-template-columns:24px 38px minmax(0,1fr) auto auto;align-items:center;gap:12px;padding:4px 0;cursor:pointer;font-size:15px}.srx-l>div+div{border-top:1px solid var(--line)}.srx-l i{font-style:normal;font-weight:800;color:var(--muted);text-align:center}.srx-l :is(.face,.initials){width:36px;height:36px;border-radius:50%}.srx-l b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.srx-l small{font-size:13px;color:var(--muted)}.srx-l>div>span:last-child{font-weight:900}
.srx-r .srv-aw+.srv-aw{margin-top:8px}.srx-r .srv-aw small{font-size:12.5px}.srx-r .srv-aw span b{font-size:15px}.srx-r .srv-aw em{font-size:12.5px}
.srx-n{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(330px,1fr);gap:14px;margin-top:14px}.srx-n>.srv-c{padding:18px 20px}.srx-n .srv-nums{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.srx-n .srv-nums>div{padding:14px 14px}.srx-n .srv-nums span{font-size:13px}.srx-n .srv-nums b{font-size:19px}.srx-n .srv-h{font-size:17px}.srx-n .srv-chart{height:max(170px,calc(100vh - 560px))}.srx-n .srv-chart-k{font-size:13px}.srx-n .srv-ms{gap:10px}.srx-n .srv-m{padding:13px 14px;grid-template-columns:104px minmax(0,1fr) auto}.srx-n .srv-m span{font-size:13.5px}.srx-n .srv-m b{font-size:15.5px}.srx-n .srv-m em{font-size:21px}
@media(max-width:1250px){.srx-n .srv-nums{grid-template-columns:repeat(2,minmax(0,1fr))}.srx-six{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:940px){.srx-xi,.srx-n{grid-template-columns:minmax(0,1fr)}.srx-six{grid-template-columns:minmax(0,1fr)}.srx-xi .srv-pitch .sr-pl{width:86px}.srx-xi .srv-pitch .sr-pl b{max-width:86px;font-size:13px}}
@media(max-width:1100px){.srv .book .bk-tabs:has(>:nth-child(4)){position:static;transform:none;margin:0 0 10px;justify-content:center}}`;
  const box = (cls, ...L) => { const x = document.createElement('div'); x.className = cls; x.append(...L.filter(Boolean)); return x; };
  const head = t => { const h = document.createElement('h3'); h.className = 'srv-h'; h.textContent = t; return h; };
  window.YG.mods.seasonend = function (ov, d, o) {
    const book = ov.querySelector('.srv .book'), P = book && book.querySelectorAll(':scope > .bk-pages > .bk-page'), grid = P && P[0] && P[0].querySelector('.srv-grid1'); if (!grid || P.length < 2) return;
    if (!document.getElementById('srxCss')) { const s = document.createElement('style'); s.id = 'srxCss'; s.textContent = CSS; document.head.appendChild(s); }
    const hero = P[0].querySelector('.srv-hero'), xi = grid.querySelector('.srv-xi'), aws = grid.querySelector('.srv-aws'), side = grid.querySelector('.srv-side'), tabs = [];
    const rows = aws ? [...aws.querySelectorAll('.srv-aw')] : [], six = ['mvp', 'goal', 'assist', 'iron', 'young', 'sign'], key = r => r.getAttribute('data-aw') || '', cab = rows.filter(r => six.includes(key(r)) || !key(r)), rest = rows.filter(r => !cab.includes(r));
    // 시상식: the cabinet, or for a season kept as a page only the winners as they were written then
    if (rows.length) {
      const room = box('srx-aw'), list = () => { const g = box('srx-six', ...cab); room.replaceWith(g); o.load('awardart', () => { const A = window.YG.mods.awardart || {}; cab.forEach(r => { const a = A[key(r)], i = r.querySelector('i'); if (!a || !i) return; const m = new Image(); m.src = a[0]; m.alt = ''; m.className = 'srx-t'; i.replaceWith(m); }); }); };
      tabs.push(['시상식', room]); room.addEventListener('awfail', list);
      const m = (getComputedStyle(ov.querySelector('.sr-box')).backgroundColor.match(/[\d.]+/g) || [0, 0, 0]).map(Number); room.dataset.look = m[0] + m[1] + m[2] > 380 ? 'clean' : 'now';
      if (o.now) { room.append(box('srx-w', '시상식을 준비하고 있어요.')); setTimeout(() => o.mount(room, ok => { if (!ok) list(); }), 0); } else setTimeout(list, 0);
    }
    // 베스트 11: the pitch as large as the window allows, the same eleven in the order of their ratings, then the awards that have no trophy
    if (xi) {
      const L = [...xi.querySelectorAll('.sr-pl:not(.empty)')].map(p => { const s = (p.querySelector('small') || {}).textContent || '', r = p.querySelector('small .rtt, small .rt'), v = parseFloat((/([\d.]+)\s*$/.exec(s) || [])[1]) || 0; return { p, v, pos: s.split('·')[0].trim(), r }; }).sort((a, b) => b.v - a.v);
      const l = box('srx-l', ...L.map((q, i) => { const x = document.createElement('div'), f = q.p.querySelector('.face,.initials'); x.dataset.pid = q.p.dataset.pid; x.innerHTML = '<i>' + (i + 1) + '</i>'; if (f) x.append(f.cloneNode(true)); else x.append(document.createElement('span')); const b = document.createElement('b'), s = document.createElement('small'), v = document.createElement('span'); b.textContent = q.p.dataset.pid || ''; s.textContent = q.pos; v.append(q.r ? q.r.cloneNode(true) : q.v ? q.v.toFixed(2) : '–'); x.append(b, s, v); return x; }));
      tabs.push(['베스트 11', box('srx-xi', xi, box('srx-r', box('srv-c', head('평점이 높은 순서'), l), rest.length ? box('srv-c', head('그 밖에 눈에 띈 선수'), ...rest) : null))]);
    }
    if (side) { const ms = side.querySelector('.srv-ms'), h = ms && ms.previousElementSibling; tabs.push(['숫자로 본 시즌', box('', hero, box('srx-n', side, ms ? box('srv-c', h, ms) : null))]); }
    tabs.push(['칼럼', P[1].firstElementChild && box('', ...P[1].childNodes)]);
    const T = book.querySelector('.bk-tabs'), W = book.querySelector('.bk-pages'), at = Math.min(o.tab || 0, tabs.length - 1);
    T.replaceChildren(...tabs.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.bkgo = i; b.textContent = t[0]; if (i === at) b.className = 'on'; return b; }));
    W.replaceChildren(...tabs.map((t, i) => box('bk-page' + (i === at ? ' on' : ''), t[1]))); ov.srTab = at;
    T.addEventListener('click', e => { const b = e.target.closest('[data-bkgo]'); if (b) { ov.srTab = +b.dataset.bkgo; ov.querySelector('.sr-page').scrollTop = 0; } });
  };
})();
