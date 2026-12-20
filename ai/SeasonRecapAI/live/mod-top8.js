/* On-demand player cards and match keepsakes. No observers, timers or startup scans. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || Y.mods.top8) return;
  const pages = {
    swap: ['한 장 바꾸면?', '시즌 덱', 'M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4'],
    pair: ['두 경기 한 표', '홈과 원정', 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2'],
    duo: ['이번엔 내가 줄게', '두 선수의 골과 도움', 'M3 18 18 3m-6 0h6v6M21 14l-7 7m0-6v6h6M4 5l4 4'],
    ten: ['열 골을 쌓은 경기들', '시즌 10골', 'M3 20V5h18v15M3 9h18M8 9v10M16 9v10M2 20h20'],
    quiz: ['그때 그 11명', '지난 시즌 덱', 'M5 5V3h14v18H5V5M9 9a3 3 0 1 1 5 2l-2 2m0 3v.4'],
    stitch: ['승점 바느질', '리그 기록', 'M3 18 16 5c4-4 7-1 3 3L6 21zM15 6l3 3M3 4l4 4m-3 0 4-4m8 12 4 4m-4 0 4-4'],
    pick: ['그날의 선택, 그날의 골', 'YagoBet 기록', 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6']
  };
  const order = Object.keys(pages);
  const labels = {swap:'교체 비교', pair:'두 경기 한 표', duo:'골과 도움', ten:'시즌 10골', quiz:'덱 퀴즈', stitch:'승점 바느질', pick:'그날의 선택'};
  const areas = {deck:['swap','quiz'], cards:['swap','duo','ten','quiz','pick'], ach:['ten']};
  const modules = {t8deck:areas.deck, t8shop:['pair','stitch'], t8goals:['duo','ten','pick']};
  const esc = Y.esc;
  let modal = null, current = null, request = 0;
  const icon = id => '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+pages[id][2]+'"/></svg>';
  const load = name => new Promise(resolve => {
    if (Y.mods[name]) return resolve(true);
    Y.loadMod(name, () => resolve(!!Y.mods[name]), () => resolve(false));
  });
  async function ready(ids = order) {
    Y.esCss('t8Css','v6-top8.css');
    const needs = name => modules[name].some(id => ids.includes(id));
    const jobs = [];
    if (needs('t8deck')) jobs.push(load('t8deck'));
    if (needs('t8shop') || needs('t8goals')) {
      await load('fanchat');
      if (needs('t8shop') || ids.includes('duo')) jobs.push(load('t8shop'));
      if (needs('t8goals')) jobs.push(load('t8goals'));
    }
    await Promise.all(jobs);
  }
  function data(v) {
    const d = Y.state.data;
    if (!d?.club || !d.season) return null;
    const x = Y.shop?.__x;
    const s = x?.ensure() ? x.shop() : null;
    const career = x ? x.bridge.canon(d.career || d.club || '') : d.career || d.club;
    const cards = Y.cardsAll(d);
    return {Y, d, s, career, cards, v, close, go:open, say, refresh};
  }
  function items(ctx, ids = order) {
    const available = new Map();
    if (!ctx) return available;
    for (const name of Object.keys(modules)) {
      const mod = Y.mods[name];
      if (!mod || !modules[name].some(id => ids.includes(id))) continue;
      for (const it of mod.items(ctx)) if (it && ids.includes(it.id)) available.set(it.id, it);
    }
    return available;
  }
  function say(text) {
    const o = modal?.querySelector('.t8-status');
    if (o) o.textContent = text || '';
  }
  function close() {
    ++request;
    if (!modal) return;
    const el = modal;
    modal = current = null;
    el.close();
    el.remove();
  }
  function create() {
    const el = document.createElement('dialog');
    el.id = 't8-stage';
    el.setAttribute('aria-labelledby','t8-heading');
    el.innerHTML = '<div class="t8-shell"><header class="t8-header"><div class="t8-heading-block">' +
      '<div class="t8-crumb"></div><h2 id="t8-heading"></h2></div><div class="t8-status" role="status"></div>' +
      '<button aria-label="닫기" type="button" class="t8-x" autofocus>×</button></header>' +
      '<nav aria-label="카드와 기념품" class="t8-tabs"></nav><div id="t8-body"></div></div>';
    el.addEventListener('cancel',e => { e.preventDefault(); close(); });
    // A linked match report or player card belongs to the main window. Remove any
    // underlying overlay first, so it cannot cover the destination or trap Tab.
    el.addEventListener('click',e => {
      if (!e.target.closest('[data-ycard],[data-mcsel]')) return;
      Y.mods.ybrecord?.close();
      document.querySelector('.yc-ov .tw-x')?.click();
      document.querySelector('#ys2 [data-do="close"]')?.click();
    },true);
    el.addEventListener('click',e => {
      if (e.target === el || e.target.closest('.t8-x')) return close();
      const b = e.target.closest('[data-t8-tab]');
      if (b && b.dataset.t8Tab !== current.id) open(b.dataset.t8Tab);
    });
    el.addEventListener('keydown',e => {
      e.stopPropagation();
      if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); close(); }
    });
    document.body.append(el);
    return el;
  }
  function paint(ctx, available, reset) {
    const {id} = current, item = available.get(id);
    if (!item) return close();
    if (!modal) modal = create();
    const el = modal, find = s => el.querySelector(s);
    el.dataset.page = id;
    find('.t8-crumb').textContent = ctx.d.club + '   /   ' + ctx.d.season + '   /   ' + pages[id][1];
    find('#t8-heading').textContent = pages[id][0];
    find('.t8-tabs').innerHTML = order.filter(k => available.has(k)).map(k =>
      '<button type="button" data-t8-tab="'+k+'" aria-pressed="'+(k===id)+'" title="'+pages[k][0]+'">'+icon(k)+labels[k]+'</button>').join('');
    find('.t8-tabs').hidden = available.size < 2;
    const pane = find('#t8-body'), root = document.createElement('div');
    root.id = 't8-content';
    ctx.root = root;
    ctx.refresh = () => { if (root.isConnected) return refresh(); };
    say('');
    root.innerHTML = item.render(ctx);
    const pos = reset ? 0 : pane.scrollTop;
    pane.replaceChildren(root);
    if (!el.open) el.showModal();
    if (item.bind) item.bind(ctx);
    pane.scrollTop = pos;
    if (reset) find('.t8-x').focus({preventScroll:true});
    return true;
  }
  const owner = ctx => JSON.stringify([ctx.career,ctx.d.club,ctx.d.season]);
  function refresh() {
    if (!current) return;
    const ctx = data(current.v);
    if (!ctx || owner(ctx) !== current.owner) return close();
    return paint(ctx,items(ctx),false);
  }
  async function open(id, v = {}) {
    const token = ++request;
    await ready();
    if (token !== request) return false;
    const ctx = data(v), available = items(ctx), item = available.get(id);
    if (!item || (v.value != null && item.match && !item.match(v.value))) return false;
    current = {id,v,owner:owner(ctx)};
    return paint(ctx,available,true);
  }
  // Install a contextual action only when the backing player or receipt resolves.
  function connect(scope, available) {
    const ten = available.get('ten'), pick = available.get('pick');
    if (pick) scope.querySelectorAll('[data-t8-pick]').forEach(slot => {
      const key = slot.dataset.t8Pick;
      if (slot.firstChild || !pick.match(key)) return;
      const b = document.createElement('button');
      b.className = 't8-link';
      b.type = 'button';
      b.textContent = '득점 카드 보기';
      b.onclick = () => open('pick',{value:key});
      slot.append(b);
      slot.hidden = false;
    });
    if (ten) scope.querySelectorAll('[data-t8-ten]').forEach(count => {
      const name = count.dataset.t8Ten, card = count.closest('button.yu5-acard');
      if (!card || !ten.match(name)) return;
      // Keep the player route on the name. Split out the fraction into a separate real button.
      const container = document.createElement('div'), n = card.querySelector('.yu5-atop');
      if (!n) return;
      const b = document.createElement('button');
      container.className = card.className;
      const link = card.cloneNode(false);
      link.className = 'yu5-atop t8-player';
      link.append(...n.childNodes);
      n.replaceWith(link);
      b.textContent = count.textContent + '  ›';
      b.type = 'button';
      b.className = 't8-link';
      b.setAttribute('aria-label',name+' 시즌 득점 경기 보기');
      b.onclick = () => open('ten',{value:name});
      count.replaceChildren(b);
      container.append(...card.childNodes);
      card.replaceWith(container);
    });
  }
  async function links(scope) {
    const ids = scope?.id === 'view-ach' ? ['ten'] : ['pick'];
    await ready(ids);
    if (scope?.isConnected) connect(scope,items(data({}),ids));
  }
  async function player(slot, card) {
    await ready(['duo']);
    if (!slot.isConnected || slot.dataset.t8Card !== card.k) return;
    const row = items(data({}),['duo']).get('duo')?.forCard(card);
    if (!row) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'd9-btn';
    b.dataset.t8FromCard = '';
    b.textContent = row.kept ? '둘이 짠 머플러 보기' : '서로 도운 두 골 보기';
    b.onclick = () => open('duo',{value:row.key});
    slot.replaceChildren(b);
    slot.hidden = false;
  }
  async function door(el, ids) {
    if (!el || !ids) return;
    await ready(ids);
    if (!el.isConnected) return;
    const available = items(data({}),ids);
    const buttons = ids.filter(id => available.has(id));
    el.hidden = !buttons.length;
    el.classList.add('t8-doors');
    const shop = el.hasAttribute('data-t8-shop');
    el.innerHTML = buttons.map(id =>
      '<button type="button" data-t8-open="'+id+'">'+icon(id)+'<span>'+
      (shop && id === 'duo' ? '둘이 짠 머플러' : esc(pages[id][0]))+'</span></button>').join('');
    el.onclick = e => {
      const b = e.target.closest('[data-t8-open]');
      if (b) open(b.dataset.t8Open);
    };
    if (ids.includes('ten')) connect(document.getElementById('view-ach') || el,available);
  }
  function mount() {
    const view = Y.state.view, ids = areas[view];
    if (!ids) return;
    document.querySelectorAll('[data-t8-door="'+view+'"]').forEach(el => door(el,ids));
  }
  // Returning to a cached page does not call the original renderer again.
  window.addEventListener('yagobi:view', () => {
    if (areas[Y.state.view]) queueMicrotask(mount);
  });
  Y.mods.top8 = {mount,links,door,open,close,ready,player};
})();
