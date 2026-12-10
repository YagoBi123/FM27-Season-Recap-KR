/* Club Edition reuses the live app's routes, player drawers, career data and depth model. */
(function () {
  'use strict';
  const Y = window.YG, e = Y.esc;
  const $ = id => document.getElementById(id);
  const roomInfo = {
    today: ['DIRECTOR’S OFFICE', '감독 브리핑', 'tunnel'],
    match: ['MATCH CENTRE', '경기 일정', 'ground'],
    squad: ['FIRST TEAM', '선수단', 'tactics'],
    buy: ['RECRUITMENT', '영입 데스크', 'scout'],
    rec: ['CLUB ARCHIVE', '시즌 기록', 'archives'],
    play: ['PRESS ROOM', '클럽하우스', 'media']
  };
  const positions = { '골키퍼':['GK'], '수비':['RB','CB','LB'], '중원':['CDM','CM','CAM'], '공격':['LW','RW','ST'] };
  const num = v => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
  const score = m => m && num(m.gf) && num(m.ga) ? m.gf + ' – ' + m.ga : '집계 전';
  const venue = m => m && m.home === true ? '홈' : m && m.home === false ? '원정' : '';
  const date = m => String(m && m.date || '').split(/[T ]/)[0].replace(/-/g, '.');
  const list = a => Array.isArray(a) ? a.filter(Boolean) : [];
  const words = (...a) => a.filter(v => v !== undefined && v !== null && v !== '').join(' · ');
  function button(to, title) {
    return '<button type="button" class="ed-link" data-v6tab="' + e(to) + '">' + e(title) + ' <span aria-hidden="true">↗</span></button>';
  }
  function people(players, withPhoto) {
    return players.length ? players.map(p => '<button type="button" class="ed-person" data-ed-player="' + e(p.name) + '">' +
      (withPhoto ? Y.faceHtml(Number(p.id) > 0 ? Number(p.id) : null, p.name, 'face xs') : '') + e(p.name) + '</button>').join(' ') : '<span class="ed-dim">빈자리</span>';
  }
  function stat(name, value) {
    return '<div class="ed-stat"><dt>' + e(name) + '</dt><dd>' + e(value == null || value === '' ? '집계 전' : value) + '</dd></div>';
  }
  function photo(name, label) {
    return '<div class="ed-photo ed-photo-' + name + '" aria-hidden="true">' + (label ? '<span>' + e(label) + '</span>' : '') + '</div>';
  }
  function title(k, heading, meta) {
    return '<div class="ed-title"><small lang="en">' + roomInfo[k][0] + '</small><h1>' + e(heading) + '</h1>' + (meta ? '<p>' + e(meta) + '</p>' : '') + '</div>';
  }
  function nextEntry(d) {
    const m = list(d.next)[0];
    if (!m) return { name:'다음 일정 대기', detail:'경기 일정이 등록되면 표시됩니다.' };
    const time = [m.time, m.kickoff, String(m.date || '').split(/[T ]/)[1]].find(v => typeof v === 'string' && /^\d{1,2}:\d\d/.test(v));
    return { name:m.opp || '상대 미정', detail:words(date(m), time && time.slice(0,5), venue(m), m.comp) };
  }
  function home(d) {
    const st=d.status || {}, next=nextEntry(d), last=list(d.recent)[0];
    return '<div class="ed-front"><article class="ed-cover ed-photo-tunnel">' +
      '<small lang="en">THE MATCH PREVIEW</small><div><span>다음 상대</span><h1>' + e(next.name) + '</h1><p>' + e(next.detail) + '</p>' +
      button('game','매치센터 열기') + '</div></article><aside class="ed-ticket">' +
      title('today',d.club || '감독 브리핑',words(d.division,d.season)) +
      '<dl class="ed-stats">' + stat('리그 순위',st.position > 0 ? st.position+'위' : null) + stat('승점',st.points) + '</dl>' +
      '<div class="ed-last"><small>직전 경기</small><strong>' + e(last ? last.opp || '상대 미정' : '경기 대기') + '</strong><b>' + e(score(last)) + '</b></div></aside></div>' +
      '<div class="ed-tiles">' + [['squad','tactics','주전 · 후보'],['scout','scout','보강 우선순위'],['story','media','구단 신문']].map(([to,img,t])=>
        '<button type="button" data-v6tab="'+to+'" class="ed-tile ed-photo-'+img+'"><b>'+t+'</b><span aria-hidden="true">↗</span></button>').join('')+'</div>';
  }
  let line = '수비', lastCareer = '', scope, nav, desk, marker, menu, savedSide, lastHTML, cachedD, cachedDepth, lastRoute;
  function depths(d) {
    if (d !== cachedD) { cachedDepth = list(d.squad).length ? (Y.dkUrgent || Y.dkCheck)(d).rows : []; cachedD = d; }
    return cachedDepth;
  }
  function squad(d) {
    const all=depths(d), rows=all.filter(r=>positions[line].includes(r.k));
    return '<div class="ed-squad"><div class="ed-squad-side ed-photo-tactics">' + title('squad','주전 · 후보',words(d.formation,d.club)) +
      '</div><div class="ed-lineboard"><div class="ed-lines" aria-label="포지션 그룹">'+Object.keys(positions).map(v=>
        '<button type="button" data-ed-line="'+v+'" aria-pressed="'+(v===line)+'">'+v+'</button>').join('')+'</div>' +
      '<div class="ed-tablewrap"><table><thead><tr><th>포지션</th><th>주전</th><th>후보</th></tr></thead><tbody>'+rows.map(r=>
        '<tr><th><b>'+e(r.k)+'</b> '+e(Y.DK_KO[r.k])+'</th><td>'+people(r.st,true)+'</td><td>'+people(r.bk,true)+'</td></tr>').join('')+
        '</tbody></table></div>'+(!rows.length?'<p>이 라인의 선수 데이터가 없습니다.</p>':'')+'</div></div>';
  }
  function slotLink(key) {
    const slot=Array.from(document.querySelectorAll('#view-scout [data-scslot]')).find(b=>b.dataset.scslot===key);
    return slot ? '<button type="button" class="ed-link ed-position" data-ed-slot="'+e(key)+'">이 자리 후보 보기 ↗</button>' : '';
  }
  function recruitment(d) {
    const ranked=depths(d).slice().sort((a,b)=>a.score-b.score), urgent=ranked.filter(r=>r.lv!=='good').slice(0,3), m=d.market || {};
    return '<div class="ed-recruit"><div>'+title('buy','보강 우선순위',words(d.club,d.formation))+
      '<dl class="ed-stats">'+stat('이적료 지출',m.paid)+stat('이적료 수입',m.received)+'</dl></div>'+photo('scout','SCOUTING DEPARTMENT')+'</div>'+
      '<div class="ed-ranks">'+(urgent.length ? urgent.map((r,i)=>
        '<article><header><small>보강 '+(i+1)+'순위</small><b>'+e(r.k)+'</b></header><h2>'+e(Y.DK_KO[r.k] || r.k)+'</h2><p>'+e((r.why||[]).join(' · ') || '포지션 뎁스 점검')+
        '</p><dl><dt>주전</dt><dd>'+people(r.st,false)+'</dd><dt>후보</dt><dd>'+people(r.bk,false)+'</dd></dl>'+slotLink(r.k)+'</article>').join('')
        : '<p>'+ (ranked.length?'현재 스쿼드 진단에서 보강이 시급한 포지션은 없습니다.':'선수단이 연결되면 보강 순위를 계산합니다.') +'</p>')+'</div>'+
      '<div class="ed-actions">'+button('scout@cmp','영입 후보 비교')+button('nsp','다음 시즌 준비')+button('desk@ledger','이적 장부')+'</div>';
  }
  function fixtureRows(matches, past) {
    const rows=list(matches).slice(0,3);
    return rows.length ? '<ol class="ed-fixtures">'+rows.map(m=>'<li><time>'+e(date(m))+'</time><strong>'+e(m.opp||'상대 미정')+'</strong><span>'+e(venue(m))+'</span><b>'+e(past?score(m):m.comp || '대회 미정')+'</b></li>').join('')+'</ol>'
      : '<p class="ed-empty">'+(past?'완료된 경기가 없습니다.':'등록된 다음 경기가 없습니다.')+'</p>';
  }
  function match(d) {
    return '<div class="ed-match">'+photo('ground','FIXTURE LIST')+'<div>'+title('match','다가오는 경기',d.club)+fixtureRows(d.next,false)+'</div></div>';
  }
  function records(d) {
    const st=d.status || {};
    return '<div class="ed-archive"><div>'+title('rec','시즌 기록',words(d.season,d.division))+
      '<dl class="ed-stats">'+stat('득점',st.goalsFor)+stat('실점',st.goalsAgainst)+'</dl></div>'+photo('archives','SEASON ARCHIVE')+
      '<div class="ed-recent"><h2>최근 경기 결과</h2>'+fixtureRows(d.recent,true)+button('matches','경기 기록 전체')+'</div></div>';
  }
  function press(d) {
    const p=d.paper || {}, news=list(d.news), next=news.find(x=>x.title && x.title!==p.headline);
    return '<div class="ed-press">'+photo('media','THE PRESS BOX')+'<article>'+title('play',p.headline || (next && next.title) || '구단 신문',p.subhead || words(d.club,d.gameDate))+
      '<div class="ed-actions">'+button('club','기자회견')+button('fans','팬 반응')+button('cards','카드 앨범')+'</div></article></div>';
  }
  // Short department headers leave room for detailed tools on secondary pages.
  function detail(d,r,key,live,rooms) {
    const item=rooms.flatMap(o=>o.tabs.flatMap(t=>[t].concat(t[3]||[]))).find(t=>t[0]===key);
    const label=(key==='scout' && Y.state.scTab==='cmp' ? '영입 후보 비교' : (item && item[1] || r.n)).replace(/^[^가-힣A-Za-z0-9]+/,'');
    const highlights={
      tactic:d.formation, desk:d.formation, training:list(d.injuries).length+'명 부상', youth:d.youth && d.youth.previewTitle,
      market:words(d.market && d.market.net ? '순지출 '+d.market.net : '',d.market && d.market.wages ? '총 주급 '+d.market.wages : ''),
      stats:d.division, trophy:d.trophyTotal != null ? '트로피 '+d.trophyTotal+'개' : '', 'desk@ledger':d.market && d.market.net ? '순지출 '+d.market.net : '',
      fans:d.club, matches:nextEntry(d).detail, nsp:d.season, club:d.board && d.board.overall
    };
    const meta=words(d.club,highlights[key]===d.club?'':highlights[key] || d.season);
    if(key==='game' && live) return '<div class="ed-air"><small>ON AIR</small><strong>경기 중계</strong><span>'+e(d.liveMatch.match.comp || d.club)+'</span></div>';
    const jump = key==='@report' ? reportPages() : '';
    return '<div class="ed-section">'+title(r.k,label,meta)+photo(roomInfo[r.k][2],'')+'</div>'+jump;
  }
  // Pair neighbouring short native panels in reading order and index the actual headings.
  // Native nodes keep their parents, listeners and data bindings.
  let indexPanel, indexedView, indexedFirst, indexedKey, indexLabels = '', indexTargets = [], paired = [], pairObs = null;
  const PAIR_KEYS=['records','stats','training','fans','story','diary','lab','youth','nsp','ach','yach'];
  // ed-pair-v1 (Fable): renderers replace the view's children, so re-pair whenever they change (class edits are not childList → no loop)
  function pair(view,key) {
    for(const node of paired) node.classList.remove('ed-pair');
    paired=[];
    if(PAIR_KEYS.includes(key)){
      const cardTypes='.card:not(.sfa):not(.pitch-card),.mk-sec,.pg-sec';
      let pending=null;
      for(const child of view.children){
        if(child.hidden || !child.matches(cardTypes)){pending=null;continue;}
        if(pending){paired.push(pending,child);pending=null;}else pending=child;
      }
      for(const child of paired)child.classList.add('ed-pair');
    }
    view.classList.toggle('ed-spread',paired.length>0);
  }
  function clearIndex() {
    if(pairObs) pairObs.disconnect();
    for(const node of paired) node.classList.remove('ed-pair');
    paired=[];
    if(indexedView) indexedView.classList.remove('ed-spread');
    indexedFirst=indexedView=indexedKey=null;indexTargets=[];indexLabels='';
    if(indexPanel) indexPanel.remove();
    indexPanel=null;
  }
  function indexPage(key,live) {
    const view=document.querySelector('main .view.on');
    if(!view || key==='game' && live){if(indexPanel || indexedView)clearIndex();return;}
    const route=key+'|'+(Y.state.rvPage || '')+'|'+(Y.state.scTab || '');
    const same=view===indexedView && indexedKey===route;
    if(same && live) return;   // ed-toc-v1: no re-index mid-match unless the page changed
    if(same && view.firstElementChild===indexedFirst && indexTargets.every(h=>h.isConnected))return;
    if(!same){
      clearIndex();indexedView=view;indexedKey=route;
      pair(view,key);
      if(!pairObs) pairObs=new MutationObserver(()=>{ if(indexedView && scope) pair(indexedView,scope.key); });
      pairObs.observe(view,{childList:true});
    }
    indexedFirst=view.firstElementChild;
    const names=new Set(), labels=[], targets=[];
    for(const h of view.querySelectorAll('h2,h3,.sec-title,.mk-sec>summary,.pg-sec>summary,.rvx-hero h1')){
      if(h.closest('[hidden]') || !h.getClientRects().length)continue;
      const copy=h.cloneNode(true);
      for(const aux of copy.querySelectorAll('button,small,em,kbd,svg,.tag,select'))aux.remove();
      const name=(copy.textContent || '').replace(/\s+/g,' ').trim();
      if(!name || names.has(name) || name.length>48)continue;
      names.add(name);targets.push(h);labels.push(name);
      if(labels.length===18)break;
    }
    const sig=labels.join('\n');
    indexTargets=targets;
    if(indexPanel && sig===indexLabels && indexPanel.isConnected)return;   // same headings: keep the panel (and its open state)
    const wasOpen=!!(indexPanel && indexPanel.open);
    if(indexPanel){indexPanel.remove();indexPanel=null;}
    indexLabels=sig;
    if(labels.length<2)return;
    indexPanel=document.createElement('details');indexPanel.className='ed-toc';
    indexPanel.innerHTML='<summary>이 화면 목차 <b>'+labels.length+'</b></summary><div>'+labels.map((t,i)=>
      '<button type="button" data-ed-jump="'+i+'">'+e(t)+'</button>').join('')+'</div>';
    if(wasOpen)indexPanel.open=true;
    view.before(indexPanel);
  }
  function reportPages() {
    const links=Array.from(document.querySelectorAll('#rsubs [data-rv]'));
    return '<label class="ed-reportnav">결산 페이지 <select data-ed-report>'+links.map(a=>'<option value="'+e(a.dataset.rv)+'"'+(a.classList.contains('on')?' selected':'')+'>'+e(a.querySelector('span').textContent)+'</option>').join('')+'</select></label>';
  }
  function mount(rooms) {
    const side=document.querySelector('.layout > aside.side'), layout=document.querySelector('.layout'), bar=$('v6bar');
    if (!side || !layout || !bar) return false;
    marker=document.createComment('original side navigation'); side.before(marker); savedSide=side;
    nav=document.createElement('nav'); nav.id='ed-nav'; nav.setAttribute('aria-label','클럽 에디션');
    nav.innerHTML='<button type="button" class="ed-wordmark" data-v6room="today" aria-label="클럽 에디션 홈">Club Edition<span>.</span></button><div class="ed-sections">'+rooms.map(r=>
      '<button type="button" data-v6room="'+e(r.k)+'">'+e(r.n)+'</button>').join('')+'</div><button type="button" class="ed-set" title="설정 · 화면 스킨">⚙ 설정</button><details class="ed-menu"><summary>전체 메뉴</summary></details>';
    layout.before(nav); menu=nav.querySelector('details');menu.appendChild(side);
    nav.querySelector('.ed-set').addEventListener('click',()=>{closeMenu(false);if(Y.openSettings)Y.openSettings();});   // ed-set-v1 (PC 12-10): 설정 always one click away
    desk=document.createElement('section');desk.id='ed-desk';bar.before(desk);
    document.body.classList.add('ed-shell');
    return true;
  }
  function closeMenu(refocus) {
    if (!menu || !menu.open) return;
    menu.open=false; if(refocus) menu.querySelector('summary').focus();
  }
  function show(rooms,room,key,live) {
    if (!nav && !mount(rooms)) return;
    const d=Y.state.data || {}, career=words(d.career,d.club,d.season);
    if(career!==lastCareer){line='수비';cachedD=null;lastCareer=career;}
    const route=room && room.k;
    if(lastRoute!==key){closeMenu(false);lastRoute=key;}
    for(const b of nav.querySelectorAll('.ed-sections button')){
      if(b.dataset.v6room===route) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
      b.classList.toggle('ed-live',b.dataset.v6room==='match' && live);
    }
    if (!room) { desk.hidden=true; clearIndex(); return; }
    scope={rooms,room,key,live}; desk.hidden=false; desk.dataset.room=room.k;desk.dataset.page=key;
    let html;
    if (key==='now') html=home(d);
    else if (key==='squad') html=squad(d);
    else if (key==='scout' && (!Y.state.scTab || Y.state.scTab==='rank')) html=recruitment(d);
    else if (key==='game' && !live || key==='matches') html=match(d);
    else if (key==='predict' || key==='records') html=records(d);
    else if (key==='story') html=press(d);
    else html=detail(d,room,key,live,rooms);
    if(html!==lastHTML){
      const focus=document.activeElement, attr=focus && ['data-ed-line','data-ed-player','data-v6tab','data-ed-report','data-ed-slot'].find(k=>focus.hasAttribute(k) && desk.contains(focus));
      const value=attr && focus.getAttribute(attr);desk.innerHTML=html;lastHTML=html;
      if(attr) { const dest=Array.from(desk.querySelectorAll('['+attr+']')).find(b=>b.getAttribute(attr)===value); if(dest)dest.focus({preventScroll:true}); }
    }
    desk.setAttribute('aria-label',room.n+' 요약');
    indexPage(key,live);
  }
  function unmount() {
    if(!nav)return;
    clearIndex();
    marker.replaceWith(savedSide);nav.remove();desk.remove();document.body.classList.remove('ed-shell');
    nav=desk=scope=marker=menu=savedSide=cachedD=lastHTML=lastRoute=null;cachedDepth=[];lastCareer='';
  }
  document.addEventListener('click',ev=>{
    if(!nav)return;
    const at=ev.target;
    if(menu.open && (!menu.contains(at) || at.closest('[data-v6room],[data-v6tab],[data-rv],#notiBtn')))closeMenu(false);
    if(indexPanel && indexPanel.contains(at)){
      const b=at.closest('[data-ed-jump]'),target=b && indexTargets[Number(b.dataset.edJump)];
      if(target && target.isConnected){
        indexPanel.open=false;
        const fold=target.closest('details'); if(fold)fold.open=true;
        target.scrollIntoView({block:'start'}); if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
        target.focus({preventScroll:true});
      }
      return;
    }
    if(!desk.contains(at))return;
    const b=at.closest('button');if(!b)return;
    if(b.hasAttribute('data-ed-player'))Y.openPlayer(b.dataset.edPlayer);
    if(b.hasAttribute('data-ed-slot')){
      const key=b.dataset.edSlot,view=$('view-scout');
      const pos=Array.from(view.querySelectorAll('[data-scslot]')).find(x=>x.dataset.scslot===key);
      if(pos){
        pos.click();
        const active=view.querySelector('.sc-slot.on') || view.querySelector('.sc-head');
        if(active)active.scrollIntoView({block:'center'});
      }
    }
    if(b.hasAttribute('data-ed-line') && positions[b.dataset.edLine]){
      line=b.dataset.edLine;show(scope.rooms,scope.room,scope.key,scope.live);
    }
  });
  document.addEventListener('change',ev=>{
    if(desk && desk.contains(ev.target) && ev.target.matches('[data-ed-report]')){
      const b=Array.from(document.querySelectorAll('#rsubs [data-rv]')).find(a=>a.dataset.rv===ev.target.value);
      if(b)b.click();
    }
  });
  document.addEventListener('keydown',ev=>{ if(ev.key==='Escape' && menu && menu.open)closeMenu(true); });
  Y.mods.clubedition={show,unmount};
})();
