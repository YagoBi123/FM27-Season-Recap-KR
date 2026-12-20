/* Match cards. Load data readers on the relevant page and never auto-open a dialog. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.round2) return;
  const names = {
    relay:'교체 따라가기', eye:'내 눈 평점', half:'후반만 보기', youth:'유스 도미노',
    vote:'내 한 표의 무게', fax:'마감일 팩스 정리', cup:'한 라운드도 안 빠진 얼굴', duel:'오늘의 세 판 승부'
  };
  const labels = {relay:'교체',eye:'내 평점',half:'후반',youth:'유스',vote:'한 표',fax:'팩스',cup:'컵 출전',duel:'세 판 승부'};
  const sections = {r2watch:['relay','half'],r2judge:['eye','vote','duel'],r2puzzle:['youth','fax'],r2cup:['cup']};
  const order = Object.keys(names);
  const routes = {game:sections.r2watch, cards:order, matches:['eye','vote','cup','duel'], youth:['youth'], market:['fax']};
  const products = {youth:['고리판',800], vote:['2인 심사',800], fax:['두 구단',300], duel:['여섯 판',800]};
  const load = key => new Promise(done => {
    if (Y.mods[key]) return done();
    Y.loadMod(key,done,done);
  });
  const money = x => x.toLocaleString('ko-KR',{maximumFractionDigits:3}) + 'Y';
  const X = () => Y.shop?.__x;
  const playing = d => {
    const m = d.liveMatch?.match;
    return !!(m && ((m.live && !m.done) || /^(?:true|1)$/i.test(m.replay)));
  };
  const scope = d => JSON.stringify([d.career,d.club,d.season]);
  const own = (s,id) => s?.x3?.r2?.[id] === 1;
  let modal, current, request = 0, pending = false;
  async function ready(ids = order) {
    Y.esCss('round2Css','v6-round2.css');
    const parts = Object.keys(sections).filter(k=>sections[k].some(id=>ids.includes(id)));
    if (ids.some(id=>products[id])) parts.push('fanchat');
    await Promise.all(parts.map(load));
  }
  function quote(ctx,id,eligible,stamp) {
    const x = X(), {s,d} = ctx;
    if (!products[id] || ctx.id !== id || !eligible || !stamp || !x || !s || !d.career && !d.club ||
        own(s,id) || d.archive || d.preview || x.ov || x.noPay() || playing(d) || Y.state.offline ||
        ![s.earned,s.spent].every(n=>Number.isSafeInteger(n) && n>=0) || s.spent>s.earned ||
        !Number.isSafeInteger(x.CUR.per) || x.CUR.per<=0) return null;
    const [label,cost] = products[id], key = x.bridge.key(), wallet = (s.earned-s.spent)/x.CUR.per;
    const token = JSON.stringify([id,key,scope(d),d.gameDate,s.rev,s.earned,s.spent,stamp]);
    return {label,cost,key,wallet,token};
  }
  function pay(ctx,id,eligible,stamp) {
    const q = quote(ctx,id,eligible,stamp);
    if (!q) return '';
    ctx.offer = q;
    const {label,cost,wallet} = q, low = wallet < cost;
    return '<div class="r2-check"><div><small>보유 ' + money(wallet) + '</small><b>' +
      (low ? money(cost-wallet)+' 부족' : '구매 후 '+money(wallet-cost))+'</b></div>' +
      '<div><span>다음 시즌에도 써요.</span><button type="button" data-r2buy="'+id+'" class="r2-btn r2-primary"'+
      (low || pending ? ' disabled' : '')+'>'+label+' 열기 · '+money(cost)+'</button></div></div>';
  }
  function context(id,v,s) {
    const d = Y.state.data, x = X();
    if (!d?.club || !d.season || !d.gameDate) return null;
    const ctx = {Y,d,id,v,cards:Y.cardsAll(d),s:s || (x?.ensure() ? x.shop() : null),say,close,refresh};
    ctx.owned = key=>own(ctx.s,key);
    ctx.pay = (key,valid,stamp)=>pay(ctx,key,valid,stamp);
    return ctx;
  }
  function items(ctx,ids = order) {
    const result = new Map();
    if (!ctx) return result;
    for (const [key,list] of Object.entries(sections)) {
      const mod = Y.mods[key];
      if (!mod || !list.some(id=>ids.includes(id))) continue;
      for (const row of mod.items(ctx)) if (row && ids.includes(row.id)) result.set(row.id,row);
    }
    return result;
  }
  async function buy(ctx,btn) {
    const {id,offer:q} = ctx, x = X();
    if (!q || !x || pending || btn.disabled || !ctx.root.isConnected || btn.dataset.r2buy !== id || q.wallet < q.cost) return;
    pending = true;
    btn.disabled = true;
    let ok = false;
    try {
      const edit = () => x.bridge.store(s=>{
        if (!ctx.root.isConnected || current?.id !== id || own(s,id)) return false;
        // Rebuild the same puzzle from the latest evidence inside the shop's detached transaction.
        const live = context(id,JSON.parse(JSON.stringify(ctx.v)),s);
        const item = items(live,[id]).get(id);
        if (!item) return false;
        item.render(live);
        if (!live.offer || live.offer.token !== q.token || live.offer.wallet < q.cost) return false;
        const ext = s.x3 || (s.x3={}), rights = ext.r2 || (ext.r2={}), log = ext.log || (ext.log=[]);
        if (typeof rights !== 'object' || Array.isArray(rights) || !Array.isArray(log)) return false;
        rights[id] = 1;
        const price = q.cost*x.CUR.per;
        s.spent += price;
        log.unshift({k:'r2.'+id, at:Date.now(), pr:price, nm:names[id]+' · '+q.label});
        if (log.length>40) log.length=40;
      });
      ok = navigator.locks?.request ? await navigator.locks.request('yagobi.t8.'+q.key,edit) : edit();
    } catch (_) { ok=false; }
    finally { pending=false; }
    if (ctx.root.isConnected) {
      refresh();
      say(ok ? q.label+'을 열었어요.' : '저장하지 않았어요. 기록과 잔액을 다시 확인해 주세요.');
    }
  }
  function say(msg) {
    const target = modal?.querySelector('.r2-status');
    if (target) target.textContent = msg || '';
  }
  function close() {
    ++request;
    if (modal) { modal.close(); modal.remove(); }
    modal=current=null;
  }
  function create() {
    const el = document.createElement('dialog');
    el.id = 'r2-stage';
    el.setAttribute('aria-labelledby','r2-heading');
    el.innerHTML = '<div class="r2-shell"><header class="r2-head"><div><small></small><h2 id="r2-heading"></h2></div>'+
      '<div role="status" class="r2-status"></div><button class="r2-close" type="button" aria-label="닫기" autofocus>×</button></header>'+
      '<nav aria-label="선수 카드 놀이" class="r2-tabs"></nav><div id="r2-body"></div></div>';
    el.addEventListener('cancel',ev=>{ ev.preventDefault(); close(); });
    el.addEventListener('click',ev=>{
      if (ev.target===el || ev.target.closest('.r2-close')) return close();
      const tab = ev.target.closest('[data-r2tab]');
      if (tab && tab.dataset.r2tab!==current?.id) open(tab.dataset.r2tab);
    });
    el.addEventListener('keydown',ev=>{
      ev.stopPropagation();
      if (ev.key==='Escape') { ev.preventDefault(); close(); }
    });
    document.body.append(el);
    return el;
  }
  function paint(ctx,rows,reset) {
    const {id,d} = ctx, item = rows.get(id);
    if (!item) return close();
    const el = modal || (modal=create());
    const find = sel=>el.querySelector(sel);
    el.dataset.page=id;
    find('.r2-head small').textContent = d.club+'   /   '+d.season+'   /   '+d.gameDate.replace(/-/g,'.');
    find('h2').textContent=names[id];
    const nav = find('.r2-tabs');
    nav.hidden = rows.size<=1;
    nav.innerHTML = order.filter(k=>rows.has(k)).map(k=>'<button type="button" aria-pressed="'+(k===id)+
      '" data-r2tab="'+k+'" title="'+names[k]+'">'+labels[k]+'</button>').join('');
    const body = find('#r2-body'), y=reset?0:body.scrollTop;
    const root = ctx.root = document.createElement('div');
    root.id = 'r2-content';
    root.innerHTML=item.render(ctx);
    ctx.refresh=()=>{if(root.isConnected)refresh();};
    root.addEventListener('click',ev=>{
      const btn = ev.target.closest('[data-r2buy]');
      if (btn) { ev.stopPropagation(); buy(ctx,btn); }
    },true);
    body.replaceChildren(root);
    say('');
    if (!el.open) el.showModal();
    item.bind?.(ctx);
    body.scrollTop=y;
    if (reset) find('.r2-close').focus({preventScroll:true});
    return true;
  }
  function refresh() {
    if (!current) return;
    const ctx = context(current.id,current.v);
    if (!ctx || scope(ctx.d)!==current.owner) return close();
    return paint(ctx,items(ctx),false);
  }
  async function open(id,v={}) {
    const n = ++request;
    await ready();
    if (n!==request) return false;
    const ctx = context(id,v), rows = items(ctx);
    if (!rows.has(id)) return false;
    current={id,v,owner:scope(ctx.d),playing:playing(ctx.d),day:ctx.d.gameDate};
    return paint(ctx,rows,true);
  }
  // A lazy renderer can replace the page a second time after the navigation event.
  // Observe the active page only and reattach the bar if that renderer discarded it.
  let watched, watch;
  function detach() {
    watch?.disconnect();
    watched=watch=null;
  }
  window.addEventListener('yagobi:view',detach);
  window.addEventListener('r2watchchange',()=>Y.mods.r2watch?.tick(Y.state.data));
  function summary(root,available) {
    const view=Y.state.view, ids=routes[view], footer=root?.querySelector('.ym-hero footer');
    if (!footer || (view!=='matches' && view!=='game')) return;
    const rows=available || items(context('',{}),ids);
    let b=footer.querySelector('[data-r2summary]');
    const target=view==='game' && rows.has('half') ? 'half' : ids.find(k=>rows.has(k));
    if (!target) { b?.remove(); return; }
    if (!b) {
      b=document.createElement('button');
      b.type='button';
      b.dataset.r2summary='';
      footer.querySelector('[data-ym-detail]')?.before(b);
    }
    b.textContent=(view==='game'?names[target]:'경기 카드')+' ↗';
    b.title=ids.filter(k=>rows.has(k)).map(k=>names[k]).join(' · ');
    b.onclick=()=>open(target);
  }
  async function mount() {
    const view = Y.state.view, ids=routes[view], host=document.getElementById('view-'+view);
    if (!ids || !host) return;
    await ready(ids);
    if (Y.state.view!==view || !host.isConnected) return;
    const rows=items(context('',{}),ids);
    summary(document.getElementById('y5Match'),rows);
    let bar=host.querySelector('[data-r2-door]');
    if (!rows.size) { bar?.remove(); return; }
    if (!bar) {
      bar=document.createElement('div');
      bar.dataset.r2Door=view;
      const entry=host.querySelector('[data-t8-door="cards"]');
      if (entry) entry.after(bar); else host.prepend(bar);
    }
    const html=ids.filter(id=>rows.has(id)).map(id=>'<button type="button" data-r2open="'+id+'">'+names[id]+'</button>').join('');
    if (bar.innerHTML!==html) bar.innerHTML=html;
    if (watched!==host) {
      detach();
      watched=host;
      watch=new MutationObserver(()=>{
        if (Y.state.view!==view) return detach();
        if (!host.querySelector('[data-r2-door]')) mount();
      });
      watch.observe(host,{childList:true});
    }
    bar.onclick=ev=>{ const b=ev.target.closest('[data-r2open]'); if(b)open(b.dataset.r2open); };
  }
  function tick(d) {
    if (current) {
      if (current.owner!==scope(d) || current.day!==d.gameDate || current.playing!==playing(d)) close();
      else if (sections.r2watch.includes(current.id)) refresh();
    }
    if (routes[Y.state.view]) queueMicrotask(mount);
  }
  Y.mods.round2={open,ready,close,mount,summary,tick,refresh};
})(window.YG);
