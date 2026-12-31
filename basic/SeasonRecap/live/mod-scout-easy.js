// Scouting room. Only the view loader and the original tab keys live in app.js.
(function (Y) {
  'use strict';
  const mods=Y.mods, state=Y.state, root=document.getElementById('view-scout');
  const e=v=>Y.esc(String(v??'')), miss='읽을 수 없음';
  const valid=t=>!t||/^[–—-]$/.test(t)?miss:e(t);
  const date=t=>e(String(t||'').slice(0,10));
  const button=(field,label,value='',cl='',attr='')=>`<button type="button" class="${cl}" data-${field}="${e(value)}" ${attr}>${label}</button>`;
  const action=(op,label,value='',cl='',attr='')=>button('ez',label,op,cl,`data-arg="${e(value)}" ${attr}`);
  const tabBtn=(tab,label,on=false)=>button('sctab',label,tab,on?'ez-on':'');
  const box=(id,t,body,cl='')=>`<details class="${cl}" data-ez-fold="${e(id)}" ${ui.open.has(id)?'open':''}><summary>${t}</summary>${body}</details>`;
  let ui={};
  function refresh(){if(state.view==='scout'&&state.data)Y.renderScout(state.data);}
  const ver=document.currentScript?.src.split('?')[1]||'';
  for(const file of ['easy','float']){
    const link=document.createElement('link');
    link.rel='stylesheet';link.href='/v6-scout-'+file+'.css?'+ver;
    document.head.appendChild(link);
  }
  let pending=false;
  function needTools(){
    if(pending)return;
    pending=true;
    Y.loadMod('scout-sheet');
    let count=3;
    const done=()=>{if(!--count)setTimeout(refresh,0);};
    for(const name of ['cmp','scout-float','dbuy'])Y.loadMod(name,done,done);
  }
  function reset(d){
    const career=Y.careerKey(d,'scout');
    if(career===ui.career)return;
    ui={career,open:new Set()};
  }
  function header(d,M,S,tab,LC,FO,tabs,sub,fresh,v6,scan){
    reset(d);
    const count=Object.values(S.board||{}).filter(b=>b&&b.st!=='done'&&b.st!=='drop').length;
    const find=tabs.find(x=>x[0]==='find')[2], isFind=find.includes(tab);
    const list=['board','follow','blind','evidence'].filter(x=>x!=='blind'||v6);
    const names={board:'내 명단',pool:'전체 후보 '+M.list.length,kw:'조건으로 찾기',rec:'말로 찾기',sim:'닮은 선수',
      world:'전체 선수 훑기',young:'유망주 50',follow:'계속 지켜보기'+(state.fwNew?' +'+e(state.fwNew):''),blind:'이름 가리고 비교'};
    const links=keys=>keys.map(k=>tabBtn(k,names[k]||sub[k],k===tab)).join('');
    const navigation=[['today','추천 후보'],['timing','자유계약'],['board','내 명단 <small>'+count+'</small>'],['kw','찾기'],['cmp','선수 비교']];   // tabs-49-v1: 선수 비교 is one press from here, no longer a room tab
    const menu=navigation.map(([k,t])=>tabBtn(k,t,tab===k||(k==='kw'&&isFind)||(k==='board'&&list.includes(tab)))).join('');
    const details=`<div class="ez-meta">${date(d.gameDate)}　·　${FO==='lab'?e(LC?.name||LC?.form):FO==='auto'?'실전 전술 '+e(Y.formNow(d)):e(FO)}　·　남은 주급 ${valid(d.market?.wageLeft)}
        ${action('guide','처음 사용 안내')}${action('how','이적시장 안내')}</div>
      <div class="sc-subt">${links([...find,...list])}</div>`;
    return `<div class="sc-head ez-head" data-ez-room="${tab}">
       <div class="ez ez-top"><nav class="sc-tabs">${menu}</nav><span class="ez-budget">이적 예산 <b>${valid(d.market?.transferBudget)}</b></span>
       ${!['today','rank','board'].includes(tab)?action('more','자세히 ▾','','','aria-expanded="'+ui.open.has('more')+'"'):''}</div>
       ${tab==='evidence'?'':`<div class="ez ez-scan"><div class="ez-scan-w">${scan||''}</div><div class="ez-scan-f">${fresh}</div></div>`}
       ${isFind||list.includes(tab)?'<nav class="ez ez-secondary">'+links(isFind?find:list)+'</nav>':''}
       ${box('more','세부 메뉴 · 영입 체계',details,'ez-more')}${tab==='today'?'':'<div class="ez"><div data-ez-toasts></div></div>'}</div>`;
  }
  function body(c,old){
    reset(c.d);
    needTools();
    return '<div class="ez"></div>'+old;
  }
  function portrait(p){
    const initial=t=>e((t||'').trim().split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase());
    const club=p.club||p.raw.club;
    const crest=p.clubId!=null&&/^\d+$/.test(String(p.clubId))?`<img src="/img/club/${Number(p.clubId)}" alt="" loading="lazy" onerror="this.hidden=true">`:'';
    const face=p.raw.id!=null&&/^\d+$/.test(String(p.raw.id))?`<img src="/img/face/${Number(p.raw.id)}" alt="" loading="lazy" onerror="this.hidden=true">`:'';
    return `<span class="ez-face" title="${e(club||miss)}"><span>${e((club||'–').slice(0,2).toUpperCase())}${crest}</span>${face}<i>${initial(p.name)}</i></span>`;
  }
  function check(p){return mods.scoutfloat?`<label class="ez-check">${mods.scoutfloat.check(p)}<small>비교</small></label>`:'';}
  function fold(id,open){
    const el=[...root.querySelectorAll('[data-ez-fold]')].find(x=>x.dataset.ezFold===id);
    if(!el)return;
    el.open=open??!el.open;
    if(el.open)ui.open.add(id);else ui.open.delete(id);
    if(id==='more')root.querySelectorAll('[data-ez="more"]').forEach(b=>b.setAttribute('aria-expanded',el.open));
    if(el.open)el.scrollIntoView({block:'nearest'});
  }
  root.addEventListener('toggle',ev=>{
    const el=ev.target,id=el.dataset.ezFold,g=el.dataset.ezGroup;
    if(id){if(el.open)ui.open.add(id);else ui.open.delete(id);}
    if(g){ui.closed||=new Set();if(el.open)ui.closed.delete(g);else ui.closed.add(g);}
  },true);
  function saveGuide(){
    try{
      const k='yagobi.v6.how', store=JSON.parse(localStorage.getItem(k)||'{}');
      store.easyScout=true;localStorage.setItem(k,JSON.stringify(store));localStorage.setItem('yagobi.scout.guide','1');
    }catch{}
  }
  root.addEventListener('click',ev=>{
    // auxiliary controls
    if(ev.target.closest('[data-slp]'))ui.open.add('more');
    const el=ev.target.closest('[data-ez]');
    if(!el||state.view!=='scout')return;
    const op=el.dataset.ez,v=el.dataset.arg;
    if(op==='more')return fold('more');
    if(op==='how'){document.querySelector('[data-v6how="buy"]')?.click();return;}
    if(op==='guide'||op==='dismiss'){
      ui.guide=state.scMapGuide=op==='guide';saveGuide();if(ui.guide)state.scTab='today';refresh();return;
    }
  });
  let toast=null;
  function notifications(){
    const target=root.querySelector('[data-ez-toasts]');
    if(state.view==='scout'&&target&&root.getClientRects().length){
      if(!toast)toast=Y.toastStack();
      if(toast.parentNode!==target)target.appendChild(toast);
    }else if(toast){document.body.appendChild(toast);toast=null;}
  }
  new MutationObserver(notifications).observe(root,{attributes:true,attributeFilter:['class','hidden','style'],childList:true});
  function sync(c,v){
    const {d,M,tab,S}=c;
    if(state.view!=='scout')return;
    mods.scoutfloat?.sync(d,c.sel?.k,c.H);
    const guide=document.querySelector('[data-v6how="buy"][aria-expanded="true"]');
    if(!ui.howHandled){ui.howHandled=true;guide?.click();}
    const px=document.querySelector('body[data-px-page="scout"] #pxStage:not(.folded) [data-px="fold"]');
    if(px&&!ui.px){ui.px=true;px.click();}
    // Keep the confirmed transfer in this career even after the 45-day ranking filter expires.
    let update=false;
    for(const p of M.pool||M.list){
      const b=S.board[p.key];
      if(!b||!p.moved)continue;
      const move={at:p.moved.at||'',to:p.moved.to||p.raw.club||''};
      if(b.easyGone?.at!==move.at||b.easyGone?.to!==move.to){b.easyGone=move;update=true;}
    }
    if(update)Y.scSave(d,S);
    if(tab!=='blind'&&tab!=='cmp'&&mods.scoutfloat){
      const byKey=new Map(M.all.map(p=>[p.key,p]));
      for(const node of v.querySelectorAll('[data-scp]')){
        const p=byKey.get(node.dataset.scp);
        if(!p||node.closest('.ez-main,.ez-old')||node.matches('button,a')||node.querySelector('[data-sfcmp]'))continue;
        const fallback=node.querySelector('.jback');
        if(fallback&&!fallback.hidden)fallback.outerHTML=portrait(p);
        if(node.tagName==='TR')(node.querySelector('.scu-who')||node.querySelector('td:nth-child(2)'))?.insertAdjacentHTML('beforeend',check(p));
        else if(node.tagName==='DIV')node.insertAdjacentHTML('beforeend',check(p));
      }
    }
    notifications();
  }
  var SC_TABS = [['today', '오늘 할 일', ['today']], ['rank', '자리별 추천', ['rank']], ['find', '찾기', ['kw', 'rec', 'sim', 'world', 'young']], ['pool', '후보 명단', ['pool', 'evidence', 'follow']], ['board', '영입 보드', ['board', 'cmp', 'blind']], ['free', '자유계약', ['timing']]];
  var SC_SUB = { pool: '전체 목록', evidence: '영입 분석실', kw: '🔑 조건으로 찾기', sim: '🧬 닮은 선수', follow: '★ 팔로우', rec: '🧑‍💼 비서에게 말로', world: '🌍 전체 선수 훑기', young: '🌟 유망주 50', board: '📋 자리별 1·2·3순위', cmp: '⚖️ 선수 비교', blind: '🙈 이름 가리고 비교', timing: '🆓 자유계약' };
  function scFreshHtml(d, M) {
    var G = (M.list || []).filter(x=>x.moved), msg = state.scFreshMsg && Date.now() - state.scFreshMsg.t < 12000 ? state.scFreshMsg.s : '';
    var tip = G.slice(0, 8).map(function (x) { return x.name + ' → ' + ((x.moved && x.moved.to) || (x.raw && x.raw.club) || '?'); }).join(' · ') + (G.length > 8 ? ' 외 ' + (G.length - 8) + '명' : '');
    // sc-scanbar-v1 (jacob 12-23 '전체선수훑기랑 새로고침은 잘보이는곳에나오게해줘'): right half of the bar under the scouting tabs
    return '<div class="ez-scan-c"><b>🔄 후보 목록</b>' + (msg ? '<span class="sc-fresh-ok" role="status">' + e(msg) + '</span>' : '')
      + '<span class="ez-scan-s">지금 후보 ' + ((M.list || []).length - G.length) + '명' + (G.length ? ' · <span class="sc-gone" title="' + e('다른 팀으로 간 선수는 추천에서 뺐어요 · 후보 명단엔 ✈️ 표시로 남아요\n' + tip) + '">✈️ 다른 팀 이적 ' + G.length + '명 뺌</span>' : ' · FM에서 새로 본 선수까지 다시 읽어요') + '</span></div>'
      + '<button type="button" class="sc-fresh" data-scfresh title="FM 목록을 지금 모습대로 다시 읽어요 · 전에 본 FM 화면에서 남겨 둔 후보는 빼고, 다른 팀으로 간 선수는 추천에서 빼요 · FM은 건드리지 않아요">새로고침</button>';
  }
  function primary(tab) {
    return ['today','rank','timing','pool','board'].includes(tab) ||
      (tab==='cmp' && state.v6rm!=='squad');
  }
  let waiting=false;
  function map(c,v){
    reset(c.d);
    if (mods.scmap && mods.freeag && mods.evidence && mods.cmp && mods.scoutx) {
      return mods.scmap.mount(c,v);
    }
    if(waiting)return;
    waiting=true;
    v.innerHTML='<p class="empty" role="status">선수와 기록을 모으고 있어요.</p>';
    const needed=['freeag','evidence','cmp','scoutx','scmap'];
    let left=needed.length;
    function done(){
      if(--left)return;
      waiting=false;
      if(!needed.every(k=>mods[k])){
        if(state.view==='scout'&&primary(state.scTab||'today'))v.innerHTML='<button type="button" data-sctab="today">스카우팅 다시 열기</button>';
        return;
      }
      refresh();
    }
    needed.forEach(k=>Y.loadMod(k,done,done));
  }
  mods.scoutEasy={header,body,sync,primary,map,SC_TABS,SC_SUB,fresh:scFreshHtml};
})(window.YG);
