/* Five-room shell */
(function (Y) {
  'use strict';
  if (!Y?.mods?.rooms || Y.mods.yg5) return;
  const R=Y.mods.rooms, B=R.bridge, S=Y.state, doc=document, body=doc.body;
  const $=s=>doc.querySelector(s), esc=Y.esc, cls=body.classList;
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
    game:'경기 준비','squad@list':'명단','squad@xi':'베스트 11',
    'squad@mins':'출전','squad@grow':'성장',youth:'유스','desk@check':'뎁스','desk@value':'주급 · 방출',
    market:'이적시장','desk@ledger':'장부',
    lobby:'기록 홈',trophy:'명예의 전당',story:'신문',cards:'카드',bingo:'빙고'
  };
  const catalogue=new Map(), ordered=Object.values(order).flat(), keys=Object.keys(order);
  for (const r of R.ROOMS) for (const group of r.tabs) for (const t of group[3] || [group]) {
    catalogue.set(t[0], t);
    if (!ordered.includes(t[0])) order[r.k === 'buy' ? 'team' : (keys.find(k=>origins[k]===r.k)||'today')].push(t[0]);
  }
  const roomFor = k => keys.find(r => order[r].includes(k)) || 'today';
  const title=(k,live)=>{
    if (k === 'game' && live) return '라이브';
    const t=catalogue.get(k), text=t&&B.label(t);
    return String((t && text !== t[1] && text) || labels[k] || text || k).replace(/^[^가-힣A-Za-z0-9]+/u,'');
  };
  const aliases = {home:'now',today:'now',match:'game',team:'squad@list',buy:'scout',rec:'lobby',play:'story',lounge:'story',
    'team@list':'squad@list','team@roster':'squad@list','match@prep':'game','match@live':'game','match@schedule':'matches',
    'team@transfer':'market','lounge@paper':'story','rec@report':'@report','today@home':'now',report:'@report'};
  function alias(key) {
    const raw = String(key || '').replace(/^#/,'');
    if (Object.hasOwn(aliases,raw)) return aliases[raw];
    if (catalogue.has(raw)) return raw;
    const [r,t] = raw.split('@');
    if (Object.hasOwn(rooms,r) || R.ROOMS.some(o=>o.k===r)) {
      const nested = raw.slice(r.length+1);
      if (t && catalogue.has(nested)) return nested;
    }
    if (/^(squad|desk|club|trophy|cards|scout|ach|yach|pledge|track)(@[a-z0-9_-]+)?$/.test(raw) && B.has(raw)) return raw;
    return '';
  }
  const usable = key => B.has(key) && !B.hidden(key);
  function read(key) {
    const v=Y.loadJson(key,null);
    return v&&typeof v==='object'?v:{};
  }
  const lastKey='yagobi.yg5.last', last=read(lastKey), trail=[], positions=new Map();
  let enabled=false,current=null,returning=null,pending=0,nav,rail,seen,scope;
  const active = () => enabled && R.on() && !!S.data?.club && !S.data.archive;
  function route() {
    const key = B.key(), view = S.mode === 'report' ? 'review' : S.view, feed = S.data?.liveMatch,
      m = feed?.match || feed?.scores?.find?.(g=>g?.mine && g.live && !g.done);
    return {key, room:roomFor(key), view, live:!!(m?.live && !m.done && !/^full[ -]?time$/i.test(m.period || '')),
      host:doc.getElementById('view-'+view)};
  }
  const scrolled = new Set();
  doc.addEventListener('scroll', e=>{ if (active() && current?.host?.contains(e.target)) scrolled.add(e.target); },{capture:true,passive:true});
  function point() {
    const r=current, el=doc.activeElement;
    const p = {key:r.key, y:window.scrollY, x:window.scrollX, focus:r.host?.contains(el) ? el : null, inner:[]};
    for (const e of scrolled) {
      const {scrollTop:y,scrollLeft:x}=e;
      if((x||y)&&r.host?.contains(e)) p.inner.push([e,x,y]);
    }
    scrolled.clear(); positions.set(r.key,p);
  }
  function restore(p) {
    if (current?.key !== p.key) return;
    if (p.focus?.isConnected) p.focus.focus({preventScroll:true});
    for (const [el,x,y] of p.inner) if (el.isConnected) el.scrollTo(x,y);
    window.scrollTo({left:p.x,top:p.y,behavior:'instant'});
  }
  function go(raw) {
    const key = alias(raw);
    if (!active() || !key || !B.has(key)) return false;
    if(key==='shop') Y.navGo(key); else B.go(key);
    sync(); return true;
  }
  const detailBtn = () => $('#y5Desk.yd-detail [data-source], #y5Match [data-ym-detail][aria-expanded=true]');
  function closeTown(){cls.remove('y5-town'); $('#y5Exit')?.remove();}
  function back() {
    if (!active()) return false;
    const btn=detailBtn();
    if(btn){btn.click();return true;}
    if (cls.contains('y5-town')) { closeTown(); return true; }
    while (trail.length) {
      const p = trail.pop(); if (!p || !usable(p.key) || p.key === current?.key) continue;
      returning = p; if (go(p.key)) return true;
      returning = null;
    }
    return false;
  }
  function room(k) {
    if (!Object.hasOwn(order,k)) return;
    const target=[last[k],read('yagobi.v6.last')[origins[k]],...order[k]].find(t=>order[k].includes(t) && t!=='shop' && t!=='@report' && usable(t));
    if (target) go(target);
  }
  function step(dir) {
    const r = route(), tabs = order[r.room].filter(k=>k!=='shop' && usable(k));
    if (tabs.length) go(tabs[(Math.max(0,tabs.indexOf(r.key))+dir+tabs.length)%tabs.length]);
  }
  function hash() {
    if (!active() || !location.hash) return;
    try { const key = alias(decodeURIComponent(location.hash)); if (key && key !== B.key()) go(key); } catch {}
  }
  function view() {
    if (!active()) return;
    closeTown();
    if (current && current.key !== B.key() && !returning) point();
    sync();
  }
  function bar(id, label, before) {
    const n=doc.createElement('nav');
    n.id='y5'+id; n.className='y5-'+id.toLowerCase();
    n.setAttribute('aria-label',label); $(before).before(n); return n;
  }
  const button = (prop, text, on=false, tip='') => '<button type="button" '+prop+(on ? ' aria-current="page"' : '')+
    (tip ? ' title="'+esc(tip)+'"' : '')+'>'+text+'</button>';
  function show(r) {
    if(!nav?.isConnected) nav=bar('Nav','야고비 방','header.top .state');
    if(!rail?.isConnected) rail=bar('Rail','화면 선택','#v6bar');
    const html = keys.map(k => {
      const badge = k==='match' && r.live ? '<small>LIVE</small>' : '';
      return button('data-y5room="'+k+'"',B.icon(origins[k])+rooms[k]+badge,k===r.room);
    }).join('') + button('data-y5settings','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg>설정');
    if (nav._html!==html) nav.innerHTML=nav._html=html;
    const pins=Y.loadJson('yagobi.pins',[]);
    const tabs = order[r.room].filter(k=>k===r.key || usable(k));
    const pinned = Array.isArray(pins) ? pins.map(alias).filter(k=>k && usable(k) && !tabs.includes(k)) : [];
    const link=(k,t,on)=>button('class="y5-tab" data-y5tab="'+esc(k)+'"',t,on);
    const tab=k=>link(k,esc(title(k,r.live)),k===r.key);
    const home = r.room==='today' ?
      (button('data-y5news aria-expanded="'+cls.contains('y5-news')+'"','구단 소식') +
      link('squad@now','선수단 점검') +
      link('predict','시즌 전망') +
      (doc.documentElement.dataset.uiskin==='pixel-town'?button('data-y5map','마을 지도'):'')) : '';
    const controls = '<button type="button" data-y5back '+(trail.length || detailBtn() ? '' : 'disabled')+' title="이전 화면 (Esc)" aria-label="이전 화면"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>';
    const tools = button('data-y5find','찾기 <kbd>Ctrl K</kbd>') +
      button('data-y5more aria-expanded="'+cls.contains('y5-tools')+'"','화면 도구','', '이 방 안내 및 화면 배치');
    const utility = '<div class="y5-util">'+[['menuBtn','메뉴 관리 <small>이름 · 숨김 · 단축키</small>'],['backupBtn','기록 백업'],['plugBtn','플러그인 점검'],['helpBtn','도움말']].map(([id,t])=>button('data-y5action="'+id+'"',t)).join('')+button('data-y5legacy','이전 메뉴로')+'</div>';
    const links = utility+controls+'<div class="y5-tabs">'+tabs.map(tab).join('')+home+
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
  const loading=new Set(), panels=['yg5desk','yg5match','yg5lounge'];
  function panel(name,r) {
    const mod=Y.mods[name];
    if(name==='yg5match'&&!['game','matches'].includes(r.view)) return mod?.off();
    if(mod) return mod.draw(r);
    if(loading.has(name)) return;
    if(name==='yg5desk'&&!['now','squad@list'].includes(r.key)) return;
    if(name==='yg5lounge'){
      if(seen==null)try{seen=localStorage.getItem('yagobi.yg5.guide')==='1'}catch{}
      if(seen&&r.key!=='story'&&!$('.st-ov'))return;
    }
    loading.add(name); B.sheet('v6-'+name,true);
    const clear=()=>loading.delete(name);
    Y.loadMod(name,()=>{clear(); if(active()&&Y.mods[name]) panel(name,route());},clear);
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
      cls.remove('y5-tools','y5-town','y5-news');
      if (current && !returning) {
        trail.push(positions.get(current.key) || {key:current.key,y:0,x:0,inner:[]});
        if (trail.length>40) trail.shift();
      }
      returning=null;
      if (next.key!=='@report' && order[next.room].includes(next.key)) {
        last[next.room] = next.key;
        try {localStorage.setItem(lastKey,JSON.stringify(last));} catch {}
      }
    }
    current=next;
    cls.add('yg5'); body.dataset.y5key=next.key; body.dataset.y5section=next.room;
    B.reviewTabs(); show(next);
    for(const name of panels) panel(name,next);
    if (changed && dest) requestAnimationFrame(()=>restore(dest));
  }
  function sync() {
    if (enabled && !pending) pending=requestAnimationFrame(draw);
  }
  function off() { enabled=false; suspend(); }
  function suspend() {
    cancelAnimationFrame(pending); pending=0;
    if (!nav && !rail) return;
    cls.remove('yg5','y5-town','y5-tools','y5-news');
    delete body.dataset.y5section; delete body.dataset.y5key;
    $('#y5Exit')?.remove(); nav?.remove(); rail?.remove(); nav=rail=null;
    current=returning=null; positions.clear(); scrolled.clear(); trail.length=0;
    for(const name of panels) Y.mods[name]?.off();
    window.YgTown?.draw();
  }
  function set(on) {
    try {localStorage.setItem('yagobi.yg5',on?'1':'0');} catch {}
    B.prefs();
    if (!on) {off(); R.draw(); return;}
    enabled=true; if (!R.on()) return suspend();
    $('#v6tour')?.remove();
    B.sheet('v6-yg5',true); hash(); sync();
  }
  window.addEventListener('hashchange',hash);
  window.addEventListener('yagobi:view',view);
  doc.addEventListener('click',e=>{
    if (!active()) return;
    const b=e.target.closest('#y5Nav button,#y5Rail button');
    if (!b) {
      if (e.target.closest('[data-source],[data-ym-detail]')) sync();
      return;
    }
    const a=b.dataset;
    if ('y5legacy' in a) B.choose7('yg6-legacy');
    else if (a.y5action) doc.getElementById(a.y5action)?.click();
    else if (a.y5room) room(a.y5room);
    else if (a.y5tab) go(a.y5tab);
    else if ('y5back' in a) back();
    else if ('y5settings' in a) Y.openSettings();
    else if ('y5find' in a) Y.loadMod('find',()=>$('#yfBtn')?.click());
    else if ('y5news' in a || 'y5more' in a) {
      b.setAttribute('aria-expanded',String(cls.toggle('y5news' in a?'y5-news':'y5-tools')));
      rail._html=null;
    }
    else if ('y5map' in a) {cls.add('y5-town'); window.YgTown?.draw();
      const exit = doc.createElement('button'); exit.id='y5Exit'; exit.type='button'; exit.textContent='오늘로 돌아가기';
      exit.onclick=closeTown; body.append(exit);}
  });
  window.addEventListener('keydown', e=>{
    if (!active() || e.defaultPrevented || e.repeat || e.key!=='Escape' || e.isComposing ||
      e.target.closest?.('input,textarea,select,[contenteditable=true]')) return;
    const layers = doc.querySelectorAll('dialog[open],[aria-modal=true],[role=dialog],#drawer:not([hidden]),.modal:not([hidden]),body>[class*="-ov"],.fb-pop,.rs-card,#v6morep:not([hidden]),#thqPop,.tw-ov,.yf-ov');
    if ([...layers].some(n=>n.getClientRects().length && getComputedStyle(n).visibility!=='hidden')) return;
    const open=['y5-tools','y5-news'].find(k=>cls.contains(k));
    if(open){ cls.remove(open); sync(); }
    else if (!back()) return;
    e.preventDefault(); e.stopImmediatePropagation();
  },true);
  // Flag inconsistent goal differences without reordering.
  function goalDiff(row,fmt) {
    const {gf,ga,gd}=row||{};
    const valid=x=>x!=null && String(x).trim()!=='' && Number.isInteger(+x);
    if (!valid(gf)||!valid(ga)||gf<0||ga<0) return fmt(gd);
    const value=gf-ga, text=fmt(value);
    if (!valid(gd) || +gd===value) return text;
    const tip='득점 '+(+gf)+' − 실점 '+(+ga)+' = '+value+' · 순위표 원본 '+(+gd)+' 확인 필요';
    return '<abbr title="'+tip+'" aria-label="'+tip+'">'+text+'<sup>*</sup></abbr>';
  }
  // Pre-season positions may reflect registration order.
  function beforeLeague(d) {
    const rows=Array.isArray(d?.table)?d.table:[];
    return !Number(d?.status?.played) && !rows.some(t=>+t?.played>0) &&
      (d?.phase==='preseason' || (rows.length>0 && rows.every(t=>t?.played!=null && +t.played===0)));
  }
  Y.mods.yg5={go,back,room,route,set,off,step,sync,goalDiff,suspend,beforeLeague};
})(window.YG);
