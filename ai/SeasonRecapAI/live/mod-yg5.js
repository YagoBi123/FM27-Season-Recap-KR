/* Five-room shell */
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.yg5 || !Y.mods.rooms) return;
  const R = Y.mods.rooms, B = R.bridge, S = Y.state, body = document.body;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rooms = {today:'오늘',match:'경기',team:'팀',rec:'기록',lounge:'라운지'};
  const origins = {today:'today',match:'match',team:'squad',rec:'rec',lounge:'play'};
  const order = {
    today:['now'],
    match:['game','matches','comps'],
    team:['squad@list','squad@now','squad@xi','squad@mins','squad@grow','tactic','training','youth','desk@check','desk@alert','desk@value','nsp','scout','market','desk@ledger','xfer'],
    rec:['lobby','predict','stats','records','rival','lab','trophy','recap','diary','mcard','ach','bingo','@report'],
    lounge:['story','stand','club','fans','club@shirts','cards','deck','shop']
  };
  const labels = {
    now:'오늘',game:'경기 준비',matches:'일정 · 리포트',comps:'참가 대회','squad@list':'명단','squad@now':'한눈에','squad@xi':'베스트 11',
    'squad@mins':'출전','squad@grow':'성장',youth:'유스','desk@check':'뎁스','desk@alert':'계약','desk@value':'주급 · 방출',
    nsp:'여름 계획',scout:'스카우팅',market:'이적시장','desk@ledger':'장부',xfer:'이적 일기',
    lobby:'기록 홈',predict:'시즌 전망',trophy:'명예의 전당',story:'신문',club:'기자회견',cards:'카드',bingo:'빙고'
  };
  const catalogue = new Map(), ordered = Object.values(order).flat();
  for (const r of R.ROOMS) for (const group of r.tabs) for (const t of group[3] || [group]) {
    catalogue.set(t[0], t);
    if (!ordered.includes(t[0])) order[r.k === 'buy' ? 'team' : (Object.keys(origins).find(k=>origins[k]===r.k)||'today')].push(t[0]);
  }
  const roomFor = k => Object.keys(order).find(r => order[r].includes(k)) || 'today';
  const title = (k, live) => {
    if (k === 'game' && live) return '라이브';
    const t = catalogue.get(k), text = t && B.label(t);
    return String((t && text !== t[1] && text) || labels[k] || text || k).replace(/^[^가-힣A-Za-z0-9]+/u,'');
  };
  const aliases = {home:'now',today:'now',match:'game',team:'squad@list',buy:'scout',rec:'lobby',play:'story',lounge:'story',
    'team@list':'squad@list','team@roster':'squad@list','match@prep':'game','match@live':'game','match@schedule':'matches',
    'team@transfer':'market','lounge@paper':'story','rec@report':'@report','today@home':'now',report:'@report'};
  function alias(key) {
    const raw = String(key || '').replace(/^#/,'');
    if (Object.prototype.hasOwnProperty.call(aliases,raw)) return aliases[raw];
    if (catalogue.has(raw)) return raw;
    const [r,t] = raw.split('@');
    if (Object.prototype.hasOwnProperty.call(rooms,r) || R.ROOMS.some(o=>o.k===r)) {
      const nested = raw.slice(r.length+1);
      if (t && catalogue.has(nested)) return nested;
    }
    if (/^(squad|desk|club|trophy|cards|scout|ach|yach|pledge|track)(@[a-z0-9_-]+)?$/.test(raw) && B.has(raw)) return raw;
    return '';
  }
  const usable = key => B.has(key) && !B.hidden(key);
  function read(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); if (v && typeof v === 'object') return v; } catch (_) {}
    return fallback;
  }
  const last = read('yagobi.yg5.last',{});
  const trail = [], positions = new Map();
  let enabled = false, current = null, returning = null, pending = 0, nav, rail, loading = false, scope = '';
  const active = () => enabled && R.on() && !!S.data && !!S.data.club && !S.data.archive;
  function route() {
    const key = B.key(), view = S.mode === 'report' ? 'review' : S.view, feed = S.data?.liveMatch,
      m = feed?.match || feed?.scores?.find?.(g=>g?.mine && g.live && !g.done);
    return {key, room:roomFor(key), view, live:!!(m && m.live && !m.done && !/^full[ -]?time$/i.test(m.period || '')),
      host:document.getElementById('view-'+view)};
  }
  const scrolled = new Set();
  document.addEventListener('scroll', e=>{ if (active() && current?.host?.contains(e.target)) scrolled.add(e.target); },{capture:true,passive:true});
  function point() {
    const r = current; if (!r) return null;
    const el = document.activeElement;
    const p = {key:r.key, y:window.scrollY, x:window.scrollX, focus:r.host?.contains(el) ? el : null, inner:[]};
    for (const e of scrolled) {
      if (r.host?.contains(e) && (e.scrollTop || e.scrollLeft)) p.inner.push([e,e.scrollLeft,e.scrollTop]);
    }
    scrolled.clear(); positions.set(r.key,p); return p;
  }
  function restore(p) {
    if (!p || !current || current.key !== p.key) return;
    if (p.focus?.isConnected) p.focus.focus({preventScroll:true});
    for (const [el,x,y] of p.inner) if (el.isConnected) el.scrollTo(x,y);
    window.scrollTo({left:p.x,top:p.y,behavior:'instant'});
  }
  function go(raw) {
    const key = alias(raw);
    if (!active() || !key || !B.has(key)) return false;
    if (key === 'shop') {
      Y.navGo('shop');
    } else B.go(key);
    sync(); return true;
  }
  const detailButton = () => $('#y5Desk.yd-detail [data-source], #y5Match [data-ym-detail][aria-expanded=true]');
  function back() {
    if (!active()) return false;
    const detail=detailButton();
    if (detail) {detail.click();return true;}
    if (body.classList.contains('y5-town')) { body.classList.remove('y5-town'); $('#y5Exit')?.remove(); return true; }
    while (trail.length) {
      const p = trail.pop(); if (!p || !usable(p.key) || p.key === current?.key) continue;
      returning = p; if (go(p.key)) return true;
      returning = null;
    }
    return false;
  }
  function room(k) {
    if (!Object.prototype.hasOwnProperty.call(order,k)) return;
    const previous = last[k], prefs = read('yagobi.v6.last',{}), original = prefs[origins[k]];
    const choices = [previous, original, ...order[k]];
    const target = choices.find(t=>order[k].includes(t) && t!=='shop' && t!=='@report' && usable(t));
    if (target) go(target);
  }
  function step(dir) {
    const r = route(), tabs = order[r.room].filter(k=>k!=='shop' && usable(k));
    if (tabs.length) go(tabs[(Math.max(0,tabs.indexOf(r.key))+dir+tabs.length)%tabs.length]);
  }
  function hash() {
    if (!active() || !location.hash) return;
    try { const key = alias(decodeURIComponent(location.hash)); if (key && key !== B.key()) go(key); } catch (_) {}
  }
  function view() {
    if (!active()) return;
    body.classList.remove('y5-town'); $('#y5Exit')?.remove();
    if (current && current.key !== B.key() && !returning) point();
    sync();
  }
  function node(tag, id, cls, before) {
    const n = document.createElement(tag); n.id = id; n.className = cls; before.before(n); return n;
  }
  const button = (prop, text, on=false, tip='') => '<button type="button" '+prop+(on ? ' aria-current="page"' : '')+
    (tip ? ' title="'+esc(tip)+'"' : '')+'>'+text+'</button>';
  function show(r) {
    if (!nav?.isConnected) {
      nav = node('nav','y5Nav','y5-nav',$('header.top .state'));
      nav.setAttribute('aria-label','야고비 방');
    }
    if (!rail?.isConnected) {
      rail = node('nav','y5Rail','y5-rail',$('#v6bar'));
      rail.setAttribute('aria-label','화면 선택');
    }
    const html = Object.keys(rooms).map(k => {
      const icon = B.icon(origins[k]);
      const badge = k==='match' && r.live ? '<small>LIVE</small>' : '';
      return button('data-y5room="'+k+'"',icon+rooms[k]+badge,k===r.room);
    }).join('') + button('data-y5settings','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg>설정');
    if (nav._html!==html) nav.innerHTML=nav._html=html;
    const pins = read('yagobi.pins',[]);
    const tabs = order[r.room].filter(k=>k===r.key || usable(k));
    const pinned = Array.isArray(pins) ? pins.map(alias).filter(k=>k && usable(k) && !tabs.includes(k)) : [];
    const tab = k => button('class="y5-tab" data-y5tab="'+esc(k)+'"',esc(title(k,r.live)),k===r.key);
    const homeExtras = r.room==='today' ?
      (button('data-y5news aria-expanded="'+body.classList.contains('y5-news')+'"','구단 소식') +
      button('class="y5-tab" data-y5tab="squad@now"','선수단 점검') +
      button('class="y5-tab" data-y5tab="predict"','시즌 전망')) : '';
    const extra = r.room==='today' && document.documentElement.dataset.uiskin === 'pixel-town' ? button('data-y5map','마을 지도') : '';
    const controls = '<button type="button" data-y5back '+(trail.length || detailButton() ? '' : 'disabled')+' title="이전 화면 (Esc)" aria-label="이전 화면"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>';
    const tools = button('data-y5find','찾기 <kbd>Ctrl K</kbd>') +
      button('data-y5more aria-expanded="'+body.classList.contains('y5-tools')+'"','화면 도구','', '이 방 안내 및 화면 배치');
    const utility = '<div class="y5-util">'+[['menuBtn','메뉴 관리'],['backupBtn','기록 백업'],['plugBtn','플러그인 점검'],['helpBtn','도움말']].map(([id,t])=>button('data-y5action="'+id+'"',t)).join('')+button('data-y5legacy','구버전으로 돌아가기')+'</div>';
    const links = utility+controls+'<div class="y5-tabs">'+tabs.map(tab).join('')+homeExtras+extra+
      (pinned.length ? '<span class="y5-star">★ 고정</span>'+pinned.map(tab).join('') : '')+'</div>'+tools;
    if (rail._html!==links) {
      rail.innerHTML=rail._html=links;
      const selected = rail.querySelector('[aria-current]');
      if (selected) {
        const row = selected.parentNode;
        row.scrollLeft = Math.max(0,selected.offsetLeft - row.clientWidth + selected.clientWidth + 10);
      }
    }
  }
  let loadingMatch=false;
  function drawMatch(r) {
    if (!['game','matches'].includes(r.view)) {Y.mods.yg5match?.off();return;}
    if (Y.mods.yg5match) return Y.mods.yg5match.draw(r);
    if (loadingMatch) return;
    loadingMatch=true; B.sheet('v6-yg5match',true);
    Y.loadMod('yg5match',()=>{loadingMatch=false;if(active() && Y.mods.yg5match) drawMatch(route());},()=>{loadingMatch=false;});
  }
  let loadingLounge=false,seen;
  function drawLounge(r) {
    if (Y.mods.yg5lounge) return Y.mods.yg5lounge.draw(r);
    if (loadingLounge) return;
    if(seen==null)try{seen=localStorage.getItem('yagobi.yg5.guide')==='1'}catch{}
    if(seen&&r.key!=='story'&&!$('.st-ov'))return;
    loadingLounge=true; B.sheet('v6-yg5lounge',true);
    Y.loadMod('yg5lounge',()=>{loadingLounge=false;if (active()) Y.mods.yg5lounge?.draw(route());},()=>{loadingLounge=false;});
  }
  function draw() {
    pending=0; if (!active()) return suspend();
    if (!$('#v6bar') || !$('header.top .state')) return;
    const next=route();
    const id = JSON.stringify([S.data.club,S.data.career,S.data.season]);
    if (scope!==id) {scope=id; trail.length=0; positions.clear(); current=returning=null;}
    const changed = next.key !== current?.key;
    const dest = returning || positions.get(next.key);
    if (changed) {
      body.classList.remove('y5-tools','y5-town','y5-news');
      if (current && !returning) {
        trail.push(positions.get(current.key) || {key:current.key,y:0,x:0,inner:[]});
        if (trail.length>40) trail.shift();
      }
      returning=null;
      if (next.key!=='@report' && order[next.room].includes(next.key)) {
        last[next.room] = next.key;
        try {localStorage.setItem('yagobi.yg5.last',JSON.stringify(last));} catch (_) {}
      }
    }
    current=next;
    body.classList.add('yg5'); body.dataset.y5key=next.key; body.dataset.y5section=next.room;
    B.reviewTabs(); show(next);
    if (Y.mods.yg5desk) Y.mods.yg5desk.draw(next);
    else if (!loading && (next.key==='now'||next.key==='squad@list')) {
      loading=true; B.sheet('v6-yg5desk',true);
      Y.loadMod('yg5desk',()=>{loading=false; if (active() && Y.mods.yg5desk) Y.mods.yg5desk.draw(route());},()=>{loading=false;});
    }
    drawMatch(next);
    drawLounge(next);
    if (changed && dest) requestAnimationFrame(()=>restore(dest));
  }
  function sync() {
    if (enabled && !pending) pending=requestAnimationFrame(draw);
  }
  function off() { enabled=false; suspend(); }
  function suspend() {
    cancelAnimationFrame(pending); pending=0;
    if (!nav && !rail) return;
    body.classList.remove('yg5','y5-town','y5-tools','y5-news');
    delete body.dataset.y5section; delete body.dataset.y5key;
    $('#y5Exit')?.remove(); nav?.remove(); rail?.remove(); nav=rail=null;
    current=returning=null; positions.clear(); scrolled.clear(); trail.length=0;
    if (Y.mods.yg5desk) Y.mods.yg5desk.off();
    Y.mods.yg5match?.off();
    Y.mods.yg5lounge?.off();
    window.YgTown?.draw();
  }
  function set(on) {
    try {localStorage.setItem('yagobi.yg5',on?'1':'0');} catch (_) {}
    B.prefs();
    if (!on) {off(); R.draw(); return;}
    enabled=true; if (!R.on()) return suspend();
    $('#v6tour')?.remove();
    B.sheet('v6-yg5',true); hash(); sync();
  }
  window.addEventListener('hashchange',hash);
  window.addEventListener('yagobi:view',view);
  document.addEventListener('click',e=>{
    if (!active()) return;
    const b=e.target.closest('#y5Nav button,#y5Rail button');
    if (!b) {
      if (e.target.closest('[data-source],[data-ym-detail]')) sync();
      return;
    }
    const a=b.dataset;
    if ('y5legacy' in a) B.choose7('yg6-legacy');
    else if (a.y5action) document.getElementById(a.y5action)?.click();
    else if (a.y5room) room(a.y5room);
    else if (a.y5tab) go(a.y5tab);
    else if ('y5back' in a) back();
    else if ('y5settings' in a) Y.openSettings();
    else if ('y5find' in a) Y.loadMod('find',()=>$('#yfBtn')?.click());
    else if ('y5news' in a || 'y5more' in a) {
      b.setAttribute('aria-expanded',String(body.classList.toggle('y5news' in a?'y5-news':'y5-tools')));
      rail._html=null;
    }
    else if ('y5map' in a) {body.classList.add('y5-town'); window.YgTown?.draw();
      const exit = document.createElement('button'); exit.id='y5Exit'; exit.type='button'; exit.textContent='오늘로 돌아가기';
      exit.onclick=()=>{body.classList.remove('y5-town');exit.remove();}; body.append(exit);}
  });
  window.addEventListener('keydown', e=>{
    if (!active() || e.defaultPrevented || e.repeat || e.key!=='Escape' || e.isComposing ||
      e.target.closest?.('input,textarea,select,[contenteditable=true]')) return;
    const layers = document.querySelectorAll('dialog[open],[aria-modal=true],[role=dialog],#drawer:not([hidden]),.modal:not([hidden]),body>[class*="-ov"],.fb-pop,.rs-card,#v6morep:not([hidden]),#thqPop,.tw-ov,.yf-ov');
    if (Array.from(layers).some(n=>n.getClientRects().length && getComputedStyle(n).visibility!=='hidden')) return;
    if (body.classList.contains('y5-tools')) {body.classList.remove('y5-tools'); sync();}
    else if (body.classList.contains('y5-news')) {body.classList.remove('y5-news'); sync();}
    else if (!back()) return;
    e.preventDefault(); e.stopImmediatePropagation();
  },true);
  // Keep table position and points. Show the source discrepancy on the affected value.
  function goalDiff(row,format) {
    const valid=x=>x!=null && String(x).trim()!=='' && Number.isInteger(+x);
    if (!row || !valid(row.gf) || !valid(row.ga) || row.gf<0 || row.ga<0) return format(row?.gd);
    const value=row.gf-row.ga, text=format(value);
    if (!valid(row.gd) || +row.gd===value) return text;
    const tip='득점 '+(+row.gf)+' − 실점 '+(+row.ga)+' = '+value+' · 순위표 원본 '+(+row.gd)+' 확인 필요';
    return '<abbr tabindex="0" title="'+tip+'" aria-label="'+tip+'">'+text+'</abbr>';
  }
  // A pre-season table may already be numbered in registration order.
  function beforeLeague(d) {
    const rows=Array.isArray(d?.table)?d.table:[];
    return !Number(d?.status?.played) && !rows.some(t=>+t?.played>0) &&
      (d?.phase==='preseason' || (rows.length>0 && rows.every(t=>t?.played!=null && +t.played===0)));
  }
  Y.mods.yg5={go,back,room,route,set,off,step,sync,goalDiff,suspend,beforeLeague};
})(window.YG);
