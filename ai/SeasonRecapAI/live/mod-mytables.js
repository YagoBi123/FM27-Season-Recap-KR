/* 내 기록표 (jacob 12-24 "3"): say what you want to see, the AI turns it into conditions once, 야고비 counts them
   from its own records (mod-recq.js) every time the screen is drawn. Without an AI: ready-made tables and the same editor. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.mytables) return;
  const esc = Y.esc, KEY = d => Y.careerKey(d, 'mytab'), MAX = 12;
  const READY = [
    { title: '원정에서 먼저 실점한 경기', season: 'this', venue: 'away', first: 'them' },
    { title: '교체로 들어와 넣은 골', season: 'this', show: 'subs' },
    { title: '한 골 차로 이긴 경기', season: 'this', result: 'W', margin: 1 },
    { title: '마지막 15분', season: 'this', from: 76, to: 90, show: 'window' }];
  let ST = { car: '', cur: null, edit: false, said: '', wait: '', err: '', more: false };
  const load = d => { const s = Y.loadJson(KEY(d), null); return s && Array.isArray(s.list) ? s.list : []; };
  const save = (d, l) => Y.saveJson(KEY(d), { list: l.slice(0, MAX) });
  const ai = d => { const A = Y.mods.ai; return A && A.can && A.can(d) ? A : null; };

  function css() {
    if (document.getElementById('mytCss')) return;
    const e = document.createElement('style'); e.id = 'mytCss';
    e.textContent = `.card.myt{margin-bottom:14px;max-width:1300px}.myt-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(240px,320px);gap:12px 28px}.myt-in{display:flex;gap:8px;margin:2px 0 14px;max-width:760px}.myt-in input{flex:1;min-width:0;padding:10px 12px;border:1px solid var(--line);border-radius:6px;background:var(--soft);color:var(--ink);font:inherit}.myt-in button{white-space:nowrap}
.myt-h{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:8px 24px;margin-bottom:8px}.myt-h h4{margin:0 0 6px;font-size:18px}.myt-c{display:flex;flex-wrap:wrap;gap:5px}.myt-c span{background:var(--soft);border:1px solid var(--line);border-radius:4px;padding:2px 8px;font-size:13px}
.myt-b{text-align:right}.myt-b b{display:block;font-size:26px;line-height:1.2;color:var(--acc-t,var(--acc));white-space:nowrap}.myt-b span,.myt-n{font-size:13px;color:var(--muted)}.myt-n{margin:8px 0 0;line-height:1.55}
.myt-a{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.myt-l h4{margin:0 0 4px;font-size:14px;color:var(--muted);font-weight:600}.myt-l h4:not(:first-child){margin-top:16px}
.myt-l button{all:unset;box-sizing:border-box;display:flex;justify-content:space-between;gap:12px;width:100%;padding:9px 0;border-top:1px solid var(--line);cursor:pointer;font-size:14px;line-height:1.4}.myt-l button b{font-weight:600;min-width:0}.myt-l button span{white-space:nowrap}.myt-l button[aria-pressed=true] b{color:var(--acc-t,var(--acc))}.myt-l button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.myt-e{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:12px 0 4px}.myt-e label{display:grid;gap:4px;font-size:12px;color:var(--muted)}.myt-e :is(input,select){min-width:0;padding:7px 8px;border:1px solid var(--line);border-radius:6px;background:var(--panel);color:var(--ink);font:inherit;font-size:14px}
@media(max-width:1100px){.myt-g{grid-template-columns:1fr}}`;
    document.head.appendChild(e);
  }
  const opt = (v, cur, t) => '<option value="' + esc(v) + '"' + (String(cur == null ? '' : cur) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
  function editor(d, R, q) {
    const sel = (k, name, os) => '<label>' + name + '<select data-myt-f="' + k + '">' + os.map(o => opt(o[0], q[k], o[1])).join('') + '</select></label>';
    const men = [['', '아무나']].concat((d.squad || []).map(p => [p.name, Y.cleanName(p.name)]));
    const one = k => Array.isArray(q[k]) ? q[k][0] : q[k], man = (k, name) => '<label>' + name + '<select data-myt-f="' + k + '">' + men.map(o => opt(o[0], one(k), o[1])).join('') + '</select></label>';
    const opps = [...new Set(R.rows(d).map(x => x.opp))].sort((a, b) => a.localeCompare(b, 'ko')).map(o => [o, o]);
    const span = q.from != null ? q.from + '-' + q.to : '', spans = [['', '경기 전체'], ['1-15', '첫 15분'], ['1-45', '전반'], ['46-90', '후반'], ['76-90', '마지막 15분']]; if (span && !spans.some(s => s[0] === span)) spans.push([span, q.from + '분~' + q.to + '분']);
    return '<div class="myt-e"><label>이름<input data-myt-f="title" maxlength="40" value="' + esc(q.title || '') + '"></label>'
      + sel('season', '시즌', [['this', '이번 시즌'], ['last', '지난 시즌'], ['all', '모든 시즌']].concat(R.seasons(d).map(s => [s, s]))) + sel('comp', '대회', [['', '전부'], ['league', '리그'], ['cup', '컵 대회']])
      + sel('venue', '장소', [['', '전부'], ['home', '홈'], ['away', '원정']]) + sel('opp', '상대', [['', '전부']].concat(opps)) + sel('result', '결과', [['', '전부'], ['W', '승'], ['D', '무'], ['L', '패'], ['WD', '승·무'], ['DL', '무·패']])
      + sel('margin', '골 차이', [['', '전부'], [1, '1골 차'], [2, '2골 차'], [3, '3골 차']]) + sel('first', '첫 골', [['', '전부'], ['us', '우리'], ['them', '상대']])
      + man('starters', '선발에 있는 선수') + man('without', '안 뛴 선수') + man('player', '이 선수의 기록') + '<label>시간대<select data-myt-f="span">' + spans.map(o => opt(o[0], span, o[1])).join('') + '</select></label>'
      + sel('last', '경기 수', [['', '전부'], [3, '최근 3경기'], [5, '최근 5경기'], [10, '최근 10경기']]) + '<label>교체 선수의 골만<select data-myt-f="subs">' + opt('', q.show === 'subs' ? 1 : '', '아니요') + opt(1, q.show === 'subs' ? 1 : '', '예') + '</select></label></div>';
  }
  function edited(d, R, box) {
    const v = {}; box.querySelectorAll('[data-myt-f]').forEach(e => { if (e.value !== '') v[e.getAttribute('data-myt-f')] = e.value; });
    const q = Object.assign({}, ST.cur, v); ['comp', 'venue', 'opp', 'result', 'margin', 'first', 'player', 'last'].forEach(k => { if (v[k] == null) delete q[k]; });
    ['starters', 'without'].forEach(k => { const had = [].concat(ST.cur[k] || []); if (!v[k]) delete q[k]; else q[k] = had[0] === v[k] ? had : [v[k]]; });
    delete q.from; delete q.to; delete q.head; delete q.show;
    if (v.span) { q.from = +v.span.split('-')[0]; q.to = +v.span.split('-')[1]; q.show = 'window'; } delete q.span;
    if (v.subs) q.show = 'subs'; delete q.subs; if (v.player) q.show = 'player';
    return R.clean(d, q).q;
  }
  function inner(d) {
    css(); const R = Y.mods.recq; if (!R) return '';
    const car = KEY(d); if (ST.car !== car) ST = { car, cur: null, edit: false, said: '', wait: '', err: '', more: false };
    const A = ai(d), mine = load(d), all = R.rows(d);
    const quick = q => { const o = R.run(d, q); return o.games.length ? R.total(o)[0] : '없음'; }, item = (q, i, kind) => '<button type="button" data-myt="' + kind + '" data-i="' + i + '" aria-pressed="' + (ST.kind === kind && ST.i === i) + '"><b>' + esc(q.title) + '</b><span>' + esc(quick(q)) + '</span></button>';
    if (!ST.cur) { ST.kind = mine.length ? 'mine' : 'ready'; ST.i = mine.length ? 0 : Math.max(0, READY.findIndex(q => R.run(d, q).games.length)); ST.cur = R.clean(d, mine[0] || READY[ST.i]).q; }
    if (!all.length) return '<h3>내 기록표</h3><p class="empty">경기를 치르면 여기서 원하는 기록만 골라 볼 수 있어요.</p>';
    const o = R.run(d, ST.cur), t = o.games.length ? R.total(o) : ['없음', '맞는 경기 0'], saved = ST.kind === 'mine';
    const ask = !A ? '' : ST.wait ? '<p class="myt-n" role="status">「' + esc(ST.said) + '」 조건을 만드는 중이에요. 다른 화면을 보고 와도 돼요.</p>'
      : '<form class="myt-in"><input maxlength="200" aria-label="보고 싶은 기록" placeholder="예: 원정에서 먼저 실점한 경기만 모아서 몇 점 땄는지" value="' + esc(ST.err ? ST.said : '') + '"><button type="submit" class="primary">만들기</button></form>';
    const lim = ST.more ? 99 : 6, more = o.games.length > lim;
    return '<h3>내 기록표<small>' + (A ? '보고 싶은 기록을 말로 적으면 표가 돼요' : '원하는 조건만 모아 보세요') + '</small></h3>' + ask + (ST.err ? '<p class="myt-n" role="status">' + esc(ST.err) + '</p>' : '')
      + '<div class="myt-g"><div><div class="myt-h"><div><h4>' + esc(o.title) + '</h4><div class="myt-c">' + R.chips(d, o.q).map(c => '<span>' + esc(c) + '</span>').join('') + '</div></div><div class="myt-b"><b>' + esc(t[0]) + '</b><span>' + esc(t[1]) + '</span></div></div>'
      + (ST.edit ? editor(d, R, ST.cur) : '') + (R.html(o, lim) || '<p class="myt-n">' + (o.miss.length ? esc(o.miss.join(', ')) + ' 이름을 기록에서 찾지 못했어요.' : '아직 이 조건에 맞는 경기가 없어요.') + '</p>')
      + (o.skip ? '<p class="myt-n">골 시간이나 선수 기록이 없는 ' + o.skip + '경기는 뺐어요.</p>' : '')
      + '<div class="myt-a">' + (saved ? '' : '<button type="button" class="primary" data-myt="save">저장</button>') + '<button type="button" class="ghost" data-myt="edit">' + (ST.edit ? '조건 닫기' : '조건 고치기') + '</button>' + (more ? '<button type="button" class="ghost" data-myt="more">' + o.games.length + '경기 모두 보기</button>' : '') + (saved ? '<button type="button" class="ghost" data-myt="del">지우기</button>' : '') + '</div></div>'
      + '<div class="myt-l">' + (mine.length ? '<h4>저장한 표</h4>' + mine.map((q, i) => item(q, i, 'mine')).join('') : '') + '<h4>바로 보기</h4>' + READY.map((q, i) => item(q, i, 'ready')).join('') + '<p class="myt-n">표의 숫자는 야고비가 내 경기 기록에서 세요. 경기가 끝나면 저절로 바뀌어요.</p></div></div>';
  }
  function draw() { const d = Y.state.data, b = document.querySelector('[data-mytab]'); if (d && b) b.innerHTML = inner(d); }
  function card(d) {
    if (!Y.mods.recq) Y.loadMod('recq', draw);
    return '<div class="card myt" data-mytab>' + inner(d) + '</div>';
  }
  function make(d, said) {
    const A = ai(d), R = Y.mods.recq; if (!A || !said) return;
    const id = 'mytab.' + Date.now().toString(36); ST.said = said; ST.wait = id; ST.err = '';
    A.ask(d, id, '감독의 말을 경기 기록을 고르는 조건으로 바꿔. 숫자는 세지 마(야고비가 세). 아래 조건으로 표현할 수 없는 말이면 "cant"에 이유를 한 문장으로 쓰고 나머지는 비워. 이름은 자료의 철자 그대로 써. 시즌을 말하지 않으면 this.\n출력은 JSON 하나만.\n' + R.shape(d).replace('{ "title"', '{ "cant": "", "title"'),
      '[감독의 말] ' + said + '\n[우리 선수] ' + (d.squad || []).map(p => p.name).join(', ') + '\n[상대 팀] ' + [...new Set(R.rows(d).map(x => x.opp))].join(', '), '내 기록표');
    draw(); setTimeout(watch, 4000);
  }
  // The queue drops a failed request with a toast of its own; the box must not wait for ever.
  function watch() { const A = Y.mods.ai; if (!ST.wait) return; if (A.chatState(ST.wait)) return void setTimeout(watch, 3000); ST.wait = ''; ST.err = 'AI가 답하지 못했어요. 다시 눌러 주세요.'; draw(); }
  function hook() {
    const A = Y.mods.ai; if (!A || !A.onDone || A.onDone.mytab) return;
    A.onDone.mytab = (d, id, o) => {
      if (id !== ST.wait) return; ST.wait = '';
      const c = Y.mods.recq.clean(d, o);
      if (o.cant || c.miss.length) { ST.err = c.miss.length ? c.miss.join(', ') + ' 이름을 기록에서 찾지 못했어요. 다르게 적어 주세요.' : String(o.cant).slice(0, 160); }
      else { if (!c.q.title) c.q.title = ST.said.slice(0, 40); Object.assign(ST, { cur: c.q, kind: 'new', i: -1, edit: false, more: false, err: '' }); }
      draw();
    };
  }
  document.addEventListener('submit', e => { const f = e.target; if (!f.classList || !f.classList.contains('myt-in')) return; e.preventDefault(); hook(); make(Y.state.data, f.querySelector('input').value.trim()); });
  document.addEventListener('change', e => { const b = e.target.closest && e.target.closest('.myt-e'), d = Y.state.data; if (!b || !d) return; const nq = edited(d, Y.mods.recq, b), f = e.target.getAttribute('data-myt-f');
    ST.cur = nq; if (ST.kind === 'mine') { const l = load(d); if (l[ST.i]) { l[ST.i] = nq; save(d, l); } } else { ST.kind = 'new'; ST.i = -1; }
    draw(); const n = document.querySelector('[data-mytab] [data-myt-f="' + f + '"]'); if (n) n.focus({ preventScroll: true }); });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-mytab] [data-myt]'), d = Y.state.data; if (!b || !d) return; const k = b.getAttribute('data-myt'), i = +b.getAttribute('data-i'), l = load(d);
    if (k === 'mine' || k === 'ready') { const q = (k === 'mine' ? l : READY)[i]; if (q) Object.assign(ST, { kind: k, i, cur: Y.mods.recq.clean(d, q).q, edit: false, more: false, err: '' }); }
    else if (k === 'edit') ST.edit = !ST.edit; else if (k === 'more') ST.more = true;
    else if (k === 'save') { if (l.length >= MAX) { Y.toast('', '표는 ' + MAX + '개까지 저장돼요', '안 보는 표를 지우고 다시 눌러 주세요.'); return; } const q = Object.assign({}, ST.cur); if (!q.title) q.title = Y.mods.recq.label(d, q).slice(0, 40); l.push(q); save(d, l); Object.assign(ST, { kind: 'mine', i: l.length - 1, cur: q, edit: false }); }
    else if (k === 'del') { l.splice(ST.i, 1); save(d, l); ST.cur = null; ST.edit = false; }
    draw();
  });
  Y.mods.mytables = { card };
})();
