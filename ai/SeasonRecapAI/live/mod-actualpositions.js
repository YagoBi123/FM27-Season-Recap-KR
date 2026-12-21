/* 실제 자리. Lazy, only in 전술 › 내 전술. All averages, vectors and distances come from Core. */
(function () {
  'use strict';
  const Y = window.YG, esc = s => Y.esc(String(s == null ? '' : s));
  const root = '#view-tactic [data-actual-board]';
  let state, serial = 0;
  const key = d => JSON.stringify([d.career, d.club, d.season, d.gameDate, d.lastMatch?.date,
    d.lastMatch?.hs, d.lastMatch?.as, d.vizFm?.id, d.vizFm?.gcRun, d.vizFm?.raw?.us?.att?.length, d.vizFm?.raw?.us?.def?.length]);

  // Only suggest a change for a repeated displacement and an explicit, current instruction.
  function advice(board, tactic, word) {
    const form = board.forms.find(f => f.id === board.form);
    if (!form || !tactic?.ti || board.n < 2) return [];
    const att = board.phase === 'att', shape = att ? tactic.ip : tactic.oop;
    if (String(shape || '').match(/\d(?:-\d){1,5}/)?.[0] !== form.label.split(' ')[0]) return [];
    const ti = k => tactic.ti[k] == null ? '' : word(k, tactic.ti[k]);
    const seen = new Set(), notes = [];
    function add(k, message) {
      if (!seen.has(k) && notes.length < 3) { seen.add(k); notes.push(message); }
    }
    for (const r of board.rows) {
      if (!r.hot || r.n < 2) continue;
      const wide = /^(LB|RB|LWB|RWB|LM|RM|LW|RW|DL|DR|WBL|WBR|ML|MR|AML|AMR)$/.test(r.pos);
      const fullback = /^(LB|RB|LWB|RWB|DL|DR|WBL|WBR)$/.test(r.pos);
      const outside = (r.bx < .5 ? -1 : 1) * r.right;
      if (att && wide && outside >= 4 && /^(매우 )?넓게$/.test(ti('TacticWidth')))
        add('width', '공격 폭을 좁히면 → ' + r.role + '의 위치가 중앙에 가까워져요.');
      if (att && fullback && r.forward >= 6 && ti('SupportingRuns') === '양쪽 측면 오버랩')
        add('overlap', '양쪽 오버랩을 끄면 → 풀백이 윙어를 덜 자주 앞질러요.');
      if (!att && /^(CB|LCB|RCB|DC|DCL|DCR|LB|RB|DL|DR)$/.test(r.pos) && r.forward >= 6 &&
          /^(매우 )?높게$/.test(ti('DefensiveLine')))
        add('line', '수비 라인을 내리면 → 수비진이 물러서서 뒷공간을 줄여요.');
    }
    return notes;
  }

  function pitch(rows) {
    const coord = v => Math.max(0, Math.min(1, Number(v) || 0));
    let lines = '', spots = '', dots = '';
    for (const r of rows) {
      const x = 18 + coord(r.y) * 504, y = 18 + coord(r.x) * 326;
      const bx = 18 + coord(r.by) * 504, by = 18 + coord(r.bx) * 326;
      const color = r.hot ? '#ffce69' : '#adf7e3';
      lines += '<path d="M' + bx + ' ' + by + 'L' + x + ' ' + y + '" stroke="' + color + '" stroke-width="2.5"/>';
      spots += '<circle cx="' + bx + '" cy="' + by + '" r="7" fill="#bad9d4" fill-opacity=".36" stroke="#d6eeec" stroke-width="1.4"/>';
      dots += '<g transform="translate(' + x + ' ' + y + ')"><title>' + esc(r.line) + ' · ' + r.n + '경기</title>'
        + '<circle r="13.5" fill="' + color + '" stroke="#102f2c" stroke-width="2"/>'
        + '<text y="5" text-anchor="middle" fill="#102723" font-size="14" font-weight="850">' + esc(r.no || r.pos) + '</text></g>';
    }
    return '<svg viewBox="0 0 540 362" role="img" aria-label="왼쪽에서 오른쪽으로 공격합니다. 흐린 점은 포메이션, 진한 점은 실제 평균 위치입니다.">'
      + '<rect width="540" height="362" rx="13" fill="#113a36"/>'
      + '<path d="M18 18h504v326H18zM270 18v326M18 84h79v194H18M522 84h-79v194h79M18 137h26v88H18M522 137h-26v88h26M97 146a44 44 0 0 1 0 70M443 146a44 44 0 0 0 0 70" fill="none" stroke="#658f85" stroke-width="1.5"/>'
      + '<circle cx="270" cy="181" r="44" fill="none" stroke="#658f85" stroke-width="1.5"/>'
      + '<path d="M18 181h504" stroke="#a4d6c8" stroke-opacity=".2" stroke-dasharray="2 7"/>'
      + lines + spots + dots + '</svg>';
  }

  function buttons(k, choices) {
    return '<div class="ap-toggle" role="group" aria-label="' + (k === 'range' ? '경기 범위' : '공 소유 여부') + '">' +
      choices.map(([value, title]) => '<button type="button" data-ap="' + k + '" value="' + value +
        '" aria-pressed="' + (state[k] === value) + '">' + title + '</button>').join('') + '</div>';
  }
  function markup() {
    const b = state.board;
    const hint = t => '<p class="ap-empty"><strong>실제 자리</strong> ' + t + '</p>';
    if (state.failed) return hint('지금은 위치 기록을 열 수 없어요. <button type="button" data-ap="retry">다시 보기</button>');
    if (!b) return hint('경기 기록을 불러오고 있어요.');
    if (!b.forms.length && !state.form && state.range === 'five') return hint('선발 11명의 평균 위치가 기록되면 여기에 표시해요.');
    const options = b.forms.map(f => '<option value="' + esc(f.id) + '"' + (f.id === b.form ? ' selected' : '') + '>' +
        esc(f.label) + ' · ' + f.n + '경기</option>').join('');
    const head = '<div class="ap-head"><strong>실제 자리</strong>' + (options ?
      '<select aria-label="포메이션 선택" data-ap="form">' + options + '</select>' : '') +
      buttons('range', [['five', '최근 5경기'], ['season', '시즌']]) + buttons('phase', [['att', '공 소유 시'], ['def', '공 미소유 시']]) + '</div>';
    if (!b.rows.length) return head + '<p class="ap-none">' + (b.pending ? '위치 기록을 불러오고 있어요.' : '이 조건에 맞는 평균 위치가 없어요. 다른 형태나 경기 범위를 골라 보세요.') + '</p>';
    const hot = b.rows.filter(r => r.hot), notes = advice(b, state.tactic(), state.word);
    function line(r) {
      return '<li><b>' + esc(r.no || r.pos) + '</b><span>' + esc(r.line) + '</span><small>' + r.n + '경기</small></li>';
    }
    const summary = '<div class="ap-list"><h4>자리에서 6m 이상 벗어난 선수 <em>' + hot.length + '명</em></h4>' +
      (hot.length ? '<ol>' + hot.slice(0, 4).map(line).join('') + '</ol>' : '<p>모두 기준 자리에서 6m 안에 있었어요.</p>') +
      (hot.length > 4 ? '<details><summary>나머지 ' + (hot.length - 4) + '명 보기</summary><ol>' + hot.slice(4).map(line).join('') + '</ol></details>' : '') + '</div>';
    const more = notes.length ? '<div class="ap-tips"><h4>지금 지침을 바꾸면</h4>' + notes.map(note => '<p>' + esc(note) + '</p>').join('') + '</div>' : '';
    const close = b.rows.filter(r => !r.hot);
    const others = close.length ? '<div class="ap-near"><h4>기준 자리에서 6m 미만</h4><div>' + close.map(r =>
      '<span title="' + esc(r.line) + '"><b>' + esc(r.no || r.pos) + '</b> ' + esc(r.name) + '</span>').join('') + '</div></div>' : '';
    return head + '<div class="ap-grid"><div class="ap-field">' + pitch(b.rows) +
      '<div class="ap-key"><span>○ 기준 자리</span><span>● 평균 위치</span><span>● 6m 이상</span><b>공격 →</b></div></div>' +
      '<div class="ap-body">' + summary + more + others + '<div class="ap-foot">이 형태의 최근 선발 11명 · 같은 자리에서 뛴 경기만 평균' +
      (state.range === 'season' ? ' · 이번 시즌 최대 38경기' : '') + '</div></div></div>';
  }
  function paint(focus) {
    const el = document.querySelector(root);
    if (!el || Y.state.view !== 'tactic' || key(Y.state.data || {}) !== state.key) return;
    el.innerHTML = markup();
    if (focus) el.querySelector(focus)?.focus({ preventScroll: true });
  }
  function request(focus) {
    const ticket = ++serial, s = state;
    const url = '/api/tactics/positions?range=' + s.range + '&phase=' + s.phase + '&form=' + encodeURIComponent(s.form);
    fetch(url, {cache:'no-store'}).then(r => {
      if (!r.ok) throw Error();
      return r.json();
    }).then(b => {
      if (ticket !== serial || state !== s || key(Y.state.data || {}) !== s.key) return;
      const d = Y.state.data;
      if (!Array.isArray(b.rows) || !Array.isArray(b.forms) ||
          (b.career && (b.career !== d.career || b.club !== d.club || b.season !== d.season || b.day !== String(d.gameDate || '').slice(0,10)))) throw Error();
      s.board = b; s.failed = false;
      if (b.rows.length) s.form = b.form;
      paint(focus);
    }).catch(() => { if (ticket === serial && state === s) { s.failed = true; paint(); } });
  }
  function change(el) {
    if (!state || !el || !el.closest(root)) return;
    const k = el.dataset.ap;
    if (k === 'retry') { state.failed = false; request(); return; }
    if (state[k] === el.value) return;
    state[k] = el.value;
    if (k === 'range') state.form = '';
    const focus = k === 'form' ? 'select' : 'button[data-ap="' + k + '"][value="' + el.value + '"]';
    // Keep controls responsive during a slow read, without showing a previous phase under the new label.
    if (state.board) {
      state.board = {...state.board, form:state.form, rows:[], pending:true};
      paint(focus);
    }
    request(focus);
  }
  document.addEventListener('click', e => change(e.target.closest('button[data-ap]')));
  document.addEventListener('change', e => change(e.target.closest('select[data-ap]')));
  Y.mods.actualpositions = {
    html(d, tactic, word) {
      const id = key(d);
      if (!state || id !== state.key) {
        state = {key:id, tactic, word, range:'five', phase:'att', form:''};
        request();
      } else { state.tactic = tactic; state.word = word; }
      return '<section data-actual-board class="ap-board" aria-label="실제 자리">' + markup() + '</section>';
    }
  };
  const css = document.createElement('style');
  css.textContent = [
    '.ap-near{display:none}.ap-near div{display:flex;flex-wrap:wrap;gap:6px 14px}.ap-near span{display:inline-flex;gap:6px;align-items:center;overflow-wrap:anywhere;font-size:14px}.ap-near b{color:var(--ap-teal);font-weight:800}.ap-board .ap-near h4{color:var(--ap-soft);font-size:15px}@media(min-width:1500px){.ap-near{display:block}.ap-board .ap-list li,.ap-board .ap-tips p{font-size:16px}.ap-board .ap-body{gap:18px}}',
    '.ap-board{--ap-ink:#f3f6fb;--ap-soft:#bdcbda;--ap-border:#364456;--ap-bg:#17212f;--ap-gold:#ffcf76;--ap-teal:#8de8d2;background:var(--ap-bg);border:1px solid var(--ap-border);border-radius:14px;padding:16px 20px;color:var(--ap-ink);font-size:15px;min-width:0;line-height:1.55}',
    'html[data-theme=light] .ap-board{--ap-ink:#142538;--ap-soft:#485c70;--ap-border:#d4dfe8;--ap-bg:#fff;--ap-gold:#865000;--ap-teal:#006b5a}',
    '.ap-head,.ap-empty,.ap-toggle,.ap-key{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.ap-board .ap-empty{margin:0;color:var(--ap-soft)}.ap-board strong{color:var(--ap-ink);font-size:20px;letter-spacing:-.04em}.ap-head strong{margin-right:4px}.ap-toggle:first-of-type{margin-left:auto}',
    '.ap-toggle{gap:3px;background:color-mix(in srgb,var(--ap-soft) 9%,transparent);padding:3px;border-radius:9px}.ap-board button,.ap-board select{background:var(--ap-bg);border:1px solid var(--ap-border);color:var(--ap-ink);font:inherit;font-size:14px;font-weight:700;padding:6px 12px;border-radius:7px;cursor:pointer}.ap-board .ap-toggle button{border:none;background:transparent;color:var(--ap-soft)}.ap-board button[aria-pressed=true]{background:var(--ap-ink);color:var(--ap-bg)}.ap-board button:hover,.ap-board select:hover{outline:1px solid var(--ap-teal)}',
    '.ap-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);gap:clamp(18px,2vw,40px);margin-top:14px}.ap-field{min-width:0;align-self:start}.ap-field svg{width:100%;display:block}.ap-key{font-size:14px;color:var(--ap-soft);gap:16px;padding:8px 3px 0}.ap-key span:nth-child(2){color:var(--ap-teal)}.ap-key span:nth-child(3){color:var(--ap-gold)}.ap-key b{margin-left:auto}',
    '.ap-body{min-width:0;display:flex;flex-direction:column;gap:14px}.ap-board h4{margin:0 0 6px;font-size:17px;font-weight:800;color:var(--ap-ink)}.ap-board h4 em{font-style:normal;color:var(--ap-gold);margin-left:5px}.ap-list ol{padding:0;margin:0;list-style:none}.ap-list li{display:flex;gap:10px;align-items:center;border-bottom:1px solid var(--ap-border);padding:9px 0;word-break:keep-all;overflow-wrap:anywhere}.ap-list li b{font-size:14px;text-align:center;min-width:28px;background:#ffcf76;color:#192533;border-radius:7px;padding:2px}.ap-list li small{margin-left:auto;white-space:nowrap;color:var(--ap-soft);font-size:14px}.ap-list summary{color:var(--ap-soft);cursor:pointer;padding:6px 0}',
    '.ap-board .ap-tips{background:color-mix(in srgb,var(--ap-teal) 8%,transparent);border-radius:10px;padding:12px 16px}.ap-tips h4{color:var(--ap-teal);font-size:16px}.ap-board .ap-tips p{margin:4px 0 0;color:var(--ap-ink);overflow-wrap:anywhere;word-break:keep-all}.ap-board .ap-foot,.ap-board .ap-none{font-size:14px;color:var(--ap-soft);margin-top:auto}.ap-board .ap-none{margin:12px 0 0}',
    '@media(max-width:1100px){.ap-grid{grid-template-columns:minmax(0,.93fr) minmax(0,1.07fr)}.ap-board{padding:12px}.ap-key{gap:8px}.ap-head{gap:6px}.ap-board button,.ap-board select{padding:5px 8px}}@media(max-width:850px){.ap-grid{grid-template-columns:1fr}.ap-toggle:first-of-type{margin-left:0}}'
  ].join('\n');
  document.head.appendChild(css);
})();
