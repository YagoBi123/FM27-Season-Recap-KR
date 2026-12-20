/* Read the running shell only when Ctrl+K opens. The search words survive a menu change. */
(function (Y) {
  'use strict';
  if (!Y?.mods || Y.mods.findrooms) return;
  // Room names also land on each room's first tab, so typing a room name opens its first screen.
  const split = {lab:'시즌 데이터', lobby:'결산·커리어'};
  const names = {
    now:['홈'], game:['매치센터','경기 준비','라이브'], matches:['일정 · 리포트','경기 리포트'], stats:['선수 기록'],
    lobby:['기록 홈','기록 로비','기록실'], lab:['데이터 랩','데이터 카드'], trophy:['명예의 전당'],
    nsp:['보강 계획','여름 계획','다음 시즌 준비'], xfer:['영입 센터','이적 일기'], 'squad@list':['명단','선수단'], story:['클럽하우스'],
    'desk@check':['뎁스','스쿼드 플랜'], 'squad@now':['선수단 점검'], '@report':['결산 책','시즌 결산']
  };
  const base = {squad:'squad@list',desk:'desk@check'};
  const clean = t=>String(t||'').replace(/^[^가-힣A-Za-z0-9]+/u,'').trim();
  const cache=new WeakMap();
  function clubs(d) {
    if(cache.has(d))return cache.get(d);
    // Use the same current-club, current-season filter as 참가 대회.
    const set=new Map();
    try {
      for(const {opp} of Y.mods.matchlinks?.rows(d)||[]) {
        if(typeof opp==='string' && opp.trim() && opp!==d.club)set.set(opp.replace(/\s+/g,'').toLowerCase(),opp);
      }
    } catch {}
    const list=[...set.values()];
    cache.set(d,list);
    return list;
  }
  Y.mods.findrooms = (legacy,d,norm)=>{
    const S=Y.mods.yg5, R=Y.mods.rooms, five=document.body.classList.contains('yg5') && S;
    if(d.archive)return legacy;
    if(!R?.ROOMS || !R.on())return withClubs(legacy.slice(),d,'경기',norm);
    const list=[], meta=new Map(), links=new Map(), groups=new Map(), seen=new Set();
    const owner={}, first={}, menu=Y.loadJson?.('yagobi.menu',{})?.name||{};
    // The original sidebar includes renamed items, key bindings and icons.
    for(const it of legacy)links.set(base[it.id]||it.id,it);
    for(const room of R.ROOMS)for(const group of room.tabs) {
      if(group[3])groups.set(group[0],clean(group[1]));
      for(const tab of group[3]||[group]){
        meta.set(tab[0],tab);owner[tab[0]]=room.n;
        first[room.n]??=tab[0];
      }
    }
    const roomNames=five&&S.rooms, labels=five&&S.labels, order=five&&S.order;
    if(order)for(const [room,keys] of Object.entries(order)) {
      const n=roomNames[room];
      for(const key of keys)owner[key]=n;
      first[n]=keys[0];
    }
    const live=five && S.route().live;
    function include(key) {
      if(seen.has(key))return;
      seen.add(key);
      const old=links.get(key), tab=meta.get(key), button=old?.id||key;
      if(!old&&!R.bridge.has(key))return;
      const original=clean(tab?.[1]), label=labels?.[key]||original;
      const t=(five && tab && S.title?.(key,live)) || (tab && clean(R.bridge.label(tab))) || old?.t || label;
      const room=owner[key] || owner[key==='track'||key==='pledge'?'ach':key.split('@')[0]] || '';
      const alias=split[key], s=alias&&alias!==room?room+' › '+alias:room;
      const was=[old?.old,old?.t,menu[button],menu[key],original,label,groups.get(key),alias,...(names[key]||[])].filter(Boolean);
      // Hub labels are often different from the menu caption for exactly the same route.
      for(const hub of Object.values(Y.hubs||{}))for(const [id,text] of hub)if(id===key)was.push(clean(text));
      if(first[room]===key)was.push(room);
      const exact=was.concat(t).map(norm);
      const k=[key,...was,room,old?.k].filter(Boolean).join(' ');
      const go=()=>{if(five&&S.go(key))return; if(old&&button===key)old.go();else Y.navGo(key);};
      list.push({g:'화면',id:key,stable:'#'+key,was,t,s:s||old?.s||'',k,exact,go,
        icon:old?.icon||'📄',kbd:five&&!String(button).startsWith('room:')&&/^[1-6]$/.test(old?.kbd)?'':old?.kbd});
    }
    if(order)Object.values(order).flatMap(R.bridge.strip).forEach(include);
    else meta.forEach((_,key)=>include(key));
    links.forEach((_,key)=>include(key));
    return withClubs(list,d,owner.matches||'경기',norm);
  };
  function withClubs(list,d,room,norm){
    list.push({g:'화면',id:'ybrecord',stable:'#ybrecord',icon:'🎫',t:'야고벳 기록',s:'라운지 › YagoBet',
      k:'YagoBet 야고뱃 야고벳 기록 통산 시즌별 등급 적중 업적',exact:['야고벳 기록','YagoBet'].map(norm),
      go:()=>Y.loadMod('fanchat',()=>Y.ybRecords())});
    for(const opp of clubs(d))list.push({
      g:'상대 전적',icon:'⚽',t:opp,s:room+' › 일정 · 리포트',
      k:'상대 구단 맞대결',exact:[norm(opp)],go:()=>{
        const cur=Y.state.data;
        if(cur?.club===d.club && cur?.season===d.season && cur?.career===d.career && !cur?.archive)Y.mods.matchlinks.open({opp});
        else Y.toast?.('⚽','구단이나 시즌이 바뀌었어요','다시 검색해 주세요.',false,true);
      }
    });
    return list;
  }
  Y.mods.findrooms.filters=(ov,update)=>{
    if(ov._ranges)return;
    const scope=()=>{const d=Y.state.data;return JSON.stringify([d?.club,d?.career,d?.season]);};
    const owner=scope();
    ov.stale=()=>scope()!==owner;
    const node=ov._ranges=document.createElement('div');
    const ranges={'전체':null,'경기':['경기','상대 전적'],'선수':['우리 선수'],'후보':['스카우트 · 영입 후보','유스'],'화면':['화면'],'설정':['설정','바로 하기'],'상점':['상점']};
    node.className='yf-ranges';
    node.setAttribute('role','group');
    node.setAttribute('aria-label','검색 결과 종류');
    node.innerHTML=Object.keys(ranges).map((k,i)=>'<button type="button" data-yfrange="'+k+'" aria-pressed="'+(!i)+'">'+k+'</button>').join('');
    const style=document.createElement('style');
    style.textContent='.yf-ranges{display:flex;gap:5px;flex-wrap:wrap;border-bottom:1px solid var(--line);padding:10px 14px}.yf-ranges button{font:inherit;font-size:14px;font-weight:700;min-height:30px;min-width:56px;border-radius:6px;padding:4px 12px;background:var(--soft);border:1px solid var(--line);color:var(--ink)}.yf-ranges button:is(:hover,:focus-visible){outline:1px solid var(--acc)}.yf-ranges [aria-pressed=true]{background:color-mix(in srgb,var(--acc) 17%,var(--panel));border-color:var(--acc);box-shadow:inset 0 -2px var(--acc)}';
    node.append(style);
    ov.querySelector('.yf-list').before(node);
    node.onclick=e=>{
      const button=e.target.closest('[data-yfrange]');
      if(!button)return;
      const allowed=ranges[button.dataset.yfrange];
      ov.filter=allowed?it=>allowed.includes(it.g):null;
      for(const b of node.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));
      ov.querySelector('input').focus({preventScroll:true});update();
    };
  };
  Y.mods.findrooms.prepare=show=>{
    if(Y.state?.data)cache.delete(Y.state.data);
    Y.loadMod('matchlinks',show,show);
  };
})(window.YG);
