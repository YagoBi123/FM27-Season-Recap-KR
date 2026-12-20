/* Settings workspace. Loaded after stprefs has made the original, delegated controls. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || !Y.mods || Y.mods.setv2) return;
  const one = (n, s) => n.querySelector(s);
  const many = (n, s) => Array.from(n.querySelectorAll(s));
  const meta = {
    home: ['설정 홈', 'SETTINGS', '경기 중에는 별도 창과 FM 안 그래픽을 함께 쓸 수 있습니다.'],
    basic: ['기본', 'GENERAL', '앱 시작과 업데이트, 경기 화면, 결산과 기록을 관리합니다.'],
    screen: ['화면', 'DISPLAY', '테마와 화면 배율을 고르고 글꼴과 색상 표시를 조정합니다.'],
    web: ['경기 중 별도 창', 'OVERLAY　/　WINDOWS', '야고비가 FM 위에 띄웁니다. 모드를 바꿔도 항목별 선택은 남습니다.'],
    fm: ['FM 안 그래픽', 'OVERLAY　/　IN-GAME', '경기 화면 안에 직접 표시합니다. 전체를 꺼도 항목별 선택과 배치는 남습니다.'],
    noti: ['알림 · 소리', 'NOTIFICATIONS', '큰 팝업과 오른쪽 아래 작은 알림을 따로 고릅니다.'],
    ai: ['AI', 'AI SETTINGS', '연결할 AI와 자동으로 작성할 글의 범위를 따로 고릅니다.'],
    advanced: ['고급', 'ADVANCED', '성능, 세부 표시와 실험 기능입니다. 필요한 항목만 펼쳐 보세요.']
  };
  const legacy = {look:'screen',match:'web',noti:'noti',fm:'basic',feat:'basic',about:'basic',lab:'advanced',cont:'basic',tools:'basic',player:'basic',perf:'advanced',infmset:'fm',pops:'noti',toasts:'noti',tactic:'advanced',arch:'basic',capa:'advanced',labf:'advanced'};
  const paths = {
    home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z', basic:'M3 6h6m4 0h8M3 12h10m4 0h4M3 18h4m4 0h10M9 4h4v4H9zM13 10h4v4h-4zM7 16h4v4H7z',
    screen:'M3 4h18v13H3zM12 17v4M7 21h10', web:'M8 8h13v12H8zM16 5V3H3v12h2M8 12h13', fm:'M2 4h20v16H2zM12 4v16M2 8h4v8H2M22 8h-4v8h4M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
    noti:'M10 4a2 2 0 1 1 4 0Q19 5 19 12l2 5H3l2-5Q5 5 10 4M10 20q2 3 4 0', ai:'M10 2Q10 11 2 11 10 11 10 20 10 11 18 11 10 11 10 2M19 2v5M16.5 4.5h5M19 16v5M16.5 18.5h5',
    advanced:'M4 17l3 3 8-8a5 5 0 0 0 5-6l-3 3-2-2 3-3a5 5 0 0 0-6 5Z', search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    arrow:'M3 12h18M14 5l7 7-7 7', right:'M9 5l7 7-7 7', reset:'M3 6v6h6M3 12a9 9 0 1 1 3 7M12 7v6l4 2',
    font:'M4 5h16M4 9V5M20 9V5M12 5v15M8 20h8', cap:'M2 5h20v14H2zM6 11h2M11 11h7M6 15h6M15 15h3'
  };
  function icon(k) {
    return '<svg class="sv-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[k] + '"/></svg>';
  }
  function read(key) { try { return localStorage.getItem('yagobi.' + key); } catch (_) { return null; } }
  function css(text, id) {
    if (document.getElementById(id)) return;
    const el = document.createElement('style');
    el.id = id; el.textContent = text; document.head.appendChild(el);
  }
  function pitch(fm) {
    const marker = (x, y, text) => '<g transform="translate('+x+' '+y+')"><rect width="108" height="36" fill="#191c1b" stroke="#eab146"/><path d="M8 6v10" stroke="#edb649" stroke-width="3"/><text x="15" y="15" fill="#fff" font-size="11" font-weight="600">'+text+'</text><path d="M7 23h83M7 29h58" stroke="#79857f" stroke-width="2"/></g>';
    return '<svg class="sv-pitch" viewBox="0 0 490 164" aria-hidden="true"><rect width="490" height="164" fill="#1c2925"/>'+
      Array.from({length:7}, (_,i)=>'<rect x="'+(i*70)+'" width="35" height="164" fill="#283832"/>').join('')+
      '<g fill="none" stroke="#a1b8ac" opacity=".45"><path d="M39 12h412v140H39zM245 12v140M39 43h56v78H39M451 43h-56v78h56M39 63h23v38H39M451 63h-23v38h23"/><circle cx="245" cy="82" r="26"/></g>'+
      [[70,84],[128,51],[142,104],[113,127],[107,22],[193,69],[203,122],[231,39],[226,88],[259,130],[281,71],[422,74],[363,41],[353,120],[351,75],[379,137],[324,51],[294,96],[306,133],[260,59],[272,111],[217,114]].map((p,i)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="'+(i<11?'#e5b95e':'#d6dfdf')+'" stroke="#17221f"/>').join('')+
      '<circle cx="226" cy="88" r="7" fill="none" stroke="#f2b134"/><circle cx="234" cy="85" r="2" fill="#fff"/>'+
      (fm?'<rect x="2" y="2" width="486" height="160" fill="none" stroke="#eab146" stroke-width="2"/><rect x="14" y="130" width="462" height="23" fill="#151918"/><text x="23" y="146" fill="#d5dfd7" font-size="11">FM 선수 줄</text><path d="M106 141h348" stroke="#435749" stroke-width="11" stroke-dasharray="26 6"/>'+marker(365,16,'선수 기록 판'):marker(191,10,'위쪽 정보창')+marker(14,114,'선수 기록 판')+marker(367,114,'팬 채팅'))+
      '<rect x="12" y="10" width="69" height="20" fill="#111915"/><text x="22" y="24" fill="#d0dbd3" font-size="11">배치 예시</text></svg>';
  }
  function section(el) { return el && el.closest('[data-sv-owner]'); }
  function mark(el, group, wide) {
    if (el) { el.dataset.svOwner = group; if (wide) el.classList.add('sv-wide'); }
    return el;
  }
  function arrange(ov) {
    const Q = s=>one(ov,s);
    // Keep each row under its original .st-sec, including its delegation and finder cache.
    function card(id, group, title, items, wide) {
      const box = Q('#st-'+id+' .st-cards') || Q('#st-'+id);
      const c = mark(document.createElement('div'),group,wide);
      c.className += ' st-card sv-card';
      c.innerHTML='<h4>'+title+'</h4><div class="st-cg"></div>';
      items.filter(Boolean).forEach(n=>c.lastElementChild.appendChild(n));
      if (c.lastElementChild.childElementCount) box.appendChild(c);
      return c;
    }
    const container = n=>n && n.closest('.st-opt,.st-tog,.st-link');
    for (const [key,g] of Object.entries({look:'screen',match:'web',fm:'basic',noti:'noti',feat:'basic'})) {
      many(Q('#st-'+key),'.st-card').forEach(c=>mark(c,g));
    }
    const sound=Q('.st-sound'), font=Q('[data-nsfont]');
    card('look','basic','업데이트',[container(Q('[data-nsauto]')),container(Q('[data-nshot]'))]);
    card('look','noti','소리',[sound,Q('[data-stsnd]')?.closest('details')]);
    const extra=card('look','screen','글꼴과 접근성',[font?.closest('details')]);
    if(font?.closest('details'))font.closest('details').open=true;
    const sounds=Q('[data-stsnd]')?.closest('details');if(sounds)sounds.open=true;
    const empty=Q('#st-look .st-cards');
    many(empty,'.st-cg').forEach(g=>{if(!g.childElementCount)g.parentNode.remove()});
    // Layout and accessibility rows may arrive in a microtask on a cached open.
    if (Q('#v6layrow') && !section(Q('#v6layrow'))) Q('.st-cscr .st-cg').appendChild(Q('#v6layrow'));
    const match=Q('#st-match');
    let fold=Q('#st-infmset'), bottom=container(Q('[data-fbot]')) || Q('[data-fbot]')?.closest('.st-gsx');
    const f=card('match','fm','FM 안 표시',fold?[fold]:[bottom],true);
    if (!fold) {
      f.lastElementChild.insertAdjacentHTML('afterbegin','<p class="sv-tip">별도 창의 항목별 설정입니다. 항목을 누르면 표시 설정으로 이동합니다. 실제 표시 여부는 모드에 따라 달라집니다.</p>');
      if(!f.isConnected) match.appendChild(f);
    } else {
      f.classList.add('sv-infm'); fold.classList.add('st-flat');
      one(fold,'summary small').textContent='표시 항목 · 위치 · 크기';
    }
    const quick = Q('.st-cck');
    if(quick) {
      // Move the original rows only. A build can omit a viewing-mode control or hide it in the lab.
      const tiles=[];
      for(const [title,ids] of [
        ['늘 떠 있는 것',['on','cap','pp','gslive']],
        ['골 · 큰 순간',['goal','gstrip']],
        ['보는 방식',['fj','gsq']]
      ]){
        const rows=ids.map(k=>container(one(match,'[data-stovt="'+k+'"]')||
          (k==='fj'&&one(match,'[data-fjmode]')))).filter(n=>n&&!n.closest('.st-fjhide,#st-match [hidden]'));
        if(!rows.length)continue;
        const heading=document.createElement('h5');
        heading.textContent=title;
        rows.forEach(n=>n.dataset.svMoment=title);
        tiles.push(heading,...rows);
      }
      const first=card('match','web','표시할 항목',tiles);
      first.classList.add('sv-first');
      one(quick,'h4').textContent='추가 표시와 정보 카드';
      const panel=mark(document.createElement('div'),'web');
      panel.dataset.svLayout=''; panel.className='sv-layout';panel.innerHTML='<div class="sv-well">'+pitch(false)+'<p>배치 예시 · 아래에서 모드와 위치를 바꿀 수 있습니다.</p></div>';
      quick.parentElement.prepend(first,panel);
      const jump=Q('[data-stwhen]'); if(jump)jump.textContent='창을 띄울 때 선택';
    }
    mark(Q('#st-perf')?.closest('.st-card'),'advanced')?.classList.add('sv-perf');
    card('feat','ai','연결과 사용량',[Q('[data-aisetup]')],true);
    const act=Q('[data-nstac="on"]');
    card('feat','advanced','전술과 평점',[container(act),container(Q('[data-nsysm]')),Q('#st-capa')]);
    mark(Q('.st-ctac'),'advanced',true);
    const lab=Q('#st-labf');
    if(lab){lab.classList.remove('st-flat');lab.open=false;mark(lab,'advanced',true)}
    many(Q('#st-about'),':scope > :not(.st-sh)').forEach(n=>mark(n,'basic',true));
    // Any later/unrecognised card stays visible in its old category.
    many(ov,'.st-sec').forEach(s=>{
      const g=legacy[s.dataset.stsec]||'basic';
      many(s,':scope > :not(.st-sh,.st-cards),:scope > .st-cards > *').forEach(n=>{if(!n.dataset.svOwner)mark(n,g)});
    });
    if(extra.isConnected && !Q('.st-lookx'))extra.classList.add('sv-wide');
  }
  let previewSeen=false;
  function mount(ov, hooks, goSec, query) {
    if (!ov.isConnected || ov.__sv || !ov.classList.contains('st-tabs')) return;
    const root=one(ov,'.st-box'),main=one(root,'.st-main'),q=one(root,'.st-q input'),esc=hooks.esc;
    const data=hooks.state.data||{};
    const basic=()=>true;
    css(BASE_STYLE,'sv2-style');
    arrange(ov);
    const nav=document.createElement('nav');nav.className='sv-nav';nav.setAttribute('aria-label','설정 메뉴');
    nav.innerHTML=Object.keys(meta).map(k=>'<button type="button" data-sv-go="'+k+'">'+icon(k)+meta[k][0]+(k==='fm'?'<small>실험</small>':'')+'</button>').join('')+
      '<button type="button" data-sv-help>'+icon('right')+'도움과 관리</button>';
    one(root,'.st-body').prepend(nav);
    const hd=one(root,'.st-hd');
    one(hd,'h2').textContent='설정';
    one(hd,'.st-q i').innerHTML=icon('search');
    q.setAttribute('aria-label','설정 검색');q.placeholder='설정 검색　·　자막, 글자 크기, 골';
    one(hd,'.st-q').insertAdjacentHTML('beforeend','<kbd>Ctrl F</kbd>');
    one(hd,'.tw-x').insertAdjacentHTML('beforebegin','<span class="sv-club">'+esc(data.club||'야고비')+'<small>'+esc([data.division,data.season].filter(Boolean).join('　'))+'</small></span>');
    const b=document.createElement('div');b.className='sv-body';
    many(main,':scope > .st-sec').forEach(s=>b.appendChild(s));
    main.appendChild(b);
    const title=document.createElement('div');title.className='sv-head';
    title.innerHTML='<div><div class="sv-kicker"></div><h2 tabindex="-1"></h2><p></p></div><button class="sv-btn" data-sv-reset hidden>'+icon('reset')+'권장 설정으로 복원</button>';
    const preview=document.createElement('button'), pageTitle=one(title,'h2');
    preview.type='button';preview.className='sv-btn';preview.textContent='첫 경기 미리 보기';
    preview.dataset.svPreview='';preview.setAttribute('aria-haspopup','dialog');
    const line=document.createElement('div');line.style.cssText='display:flex;align-items:center;gap:10px;flex-wrap:wrap';
    pageTitle.replaceWith(line);line.append(pageTitle,preview);
    function showPreview(auto) {
      if(auto && (previewSeen||read('firstMatchPreview')==='1'))return;
      hooks.loadMod('firstmatch',()=>{
        if(!ov.isConnected||title.hidden||preview.hidden||document.querySelector('dialog[open]'))return;
        if(!Y.mods.firstmatch?.open(ov,hooks.state))return;
        previewSeen=true;
        try{localStorage.setItem('yagobi.firstMatchPreview','1')}catch(_){}
      });
    }
    preview.onclick=()=>showPreview(false);
    const home=document.createElement('div');home.className='sv-home';
    const hero=(k,tag,desc)=>'<button type="button" data-sv-go="'+k+'" class="sv-well sv-hero"><span class="sv-bar">'+icon(k)+'<strong>'+meta[k][0]+'</strong><span data-sv-status="'+k+'"></span></span>'+pitch(k==='fm')+'<span class="sv-blurb"><b>'+tag+'</b>'+desc+icon('arrow')+'</span></button>';
    home.innerHTML='<div class="sv-duo">'+hero('web','야고비가 FM 위에 창을 따로 띄웁니다.','팬 채팅, 비서 자막, 선수 기록 판, 위쪽 정보창의 위치와 크기를 바꿔요.')+hero('fm','FM 화면 안에 직접 표시합니다.','선수 기록 판의 열과 득점자 카드 등 표시할 항목을 골라요.')+'</div><p class="sv-tip">기본판 · AI를 쓰려면 야고비 설치·관리 → 판 바꾸기 → AI판을 선택해 주세요. 세이브·기록·Y코인·카드는 유지돼요.</p><h3>자주 찾는 설정</h3><div class="sv-well sv-links"></div>';
    main.prepend(title,home);
    const api={ov,root,main,b,nav,q,home,title,icon,esc,hooks,basic,preview,group:()=>current,go,jump,refresh,openResult:null};
    let current='home';
    // Main settings and the in-match checklist share one owner and one event path.
    // Keep the old full editors as drill-downs, including the lab visibility checks.
    let combined=false, board=null, bar=null;
    const duo=one(home,'.sv-duo'), entry=one(nav,'[data-sv-go="web"]'), original=duo.innerHTML, titleWeb=entry.innerHTML;
    function leaveBoard() { if (board) Y.mods.ovck?.leaveSettings?.(board); }
    function openBoard() {
      if(!board)return;
      board.textContent='표시 항목을 읽는 중…';
      const ready=()=>ov.isConnected && current==='board' && !b.hidden;
      const fail=()=>{if(ready())board.textContent='목록을 열지 못했어요. 위의 상세 설정에서 창과 FM 안 표시를 각각 확인하세요.'};
      hooks.loadMod('ovck',()=>{
        if(!ready())return;
        if(!Y.ovck||!Y.mods.ovck?.mountSettings)return fail();
        Y.mods.ovck.mountSettings(board);
      },fail);
    }
    function setupDeck() {
      const enabled=document.body.classList.contains('yg5');
      if(!ov.isConnected || combined===enabled)return;
      combined=enabled;
      one(nav,'[data-sv-go="fm"]').hidden=combined;
      if(!combined) {
        leaveBoard();board.remove();bar.remove();bar=board=null;
        entry.innerHTML=titleWeb;duo.innerHTML=original;
        if(current==='board')go('web');
        else if(current==='home')shortcuts();
        return;
      }
      board=mark(document.createElement('section'),'board',true);
      bar=document.createElement('div');
      bar.hidden=!['board','web','fm'].includes(current);
      board.classList.add('sv-away');
      entry.innerHTML=icon('web')+'경기 오버레이';
      duo.innerHTML='<button type="button" data-sv-go="web" class="sv-well sv-hero sv-bridge">'+
        '<span class="sv-bar">'+icon('web')+'<strong>경기 오버레이</strong><span data-sv-status="web"></span><span data-sv-status="fm"></span></span>'+
        '<span class="sv-blurb"><b>FM 위 별도 창과 FM 안 빠른 설정</b>22개 항목에서 창을 켜고, 자막·선수 기록 판·골 연출을 어디에 띄울지 고르세요.'+icon('arrow')+'</span></button>';
      board.classList.add('sv-board');board.setAttribute('aria-label','경기 오버레이 통합 설정');
      bar.className='sv-wide sv-deck';
      bar.innerHTML=[['board','한눈에 보기'],['web','별도 창 상세'],['fm','FM 안 상세']].map(([k,label])=>
        '<button type="button" data-sv-deck="'+k+'">'+label+'</button>').join('');
      bar.onclick=e=>{const key=e.target.closest('button')?.dataset.svDeck;if(key)go(key,true)};
      title.appendChild(bar);b.prepend(board);

      css(`html[data-y7skin="yagobi-seven"] .sv-open.st-ov .st-box.sv2{
          --sv-bg:var(--seven-bg,#0b192b);--sv-p:var(--seven-panel,#12243a);--sv-f:var(--seven-ink,#f1f6ff);--sv-m:var(--seven-dim,#c0d1e3);
          --sv-a:var(--seven-hot,#f5b849);--sv-h:var(--seven-line,#31506a);--sv-x:var(--seven-soft,#1a3148);--bg2:var(--seven-bar,#0e2035)}
        .st-ov .sv2 .sv-deck{display:flex;gap:4px;flex-wrap:wrap;flex:none;margin-left:auto}
        .st-ov .sv2 .sv-head:has(.sv-deck:not([hidden])){flex-wrap:wrap}
        .st-ov .sv2 .sv-head:has(.sv-deck:not([hidden]))>div:first-child{flex:1 1 420px}
        .st-ov .sv2 .sv-deck button{padding:7px 11px;background:var(--sv-p);border:1px solid var(--sv-h);border-radius:8px;color:var(--sv-f);font:inherit;font-weight:650}
        .st-ov .sv2 .sv-deck button:hover{border-color:var(--sv-a)}
        html[data-y7skin=yagobi-seven] .st-ov.st-tabs .sv2:is([data-sv-page=board],[data-sv-page=web],[data-sv-page=fm]){
          & .sv-head{padding:8px 12px;background:linear-gradient(110deg,color-mix(in srgb,var(--g-club,var(--sv-a)) 22%,var(--sv-p)) 34%,var(--sv-x) 34.1%);border-left:5px solid var(--sv-a)}
          & .sv-head h2{border-left:0!important;box-shadow:none!important;padding-left:0!important}
          & .sv-deck button{border-radius:3px;min-height:32px}
          & .sv-body :is(.st-card,.ifs-set,.ifs-look,.sv-well){border-radius:4px}
          & .st-card>h4{border-left:4px solid var(--sv-a);padding-left:10px}
        }
        .st-ov .sv2 .sv-bridge{grid-column:1/-1}
        .st-ov .sv2 .sv-bridge .sv-bar{padding-bottom:0}
        .st-ov .sv2 .sv-bridge [data-sv-status=fm]{margin-left:0;border-left:1px solid var(--sv-h);padding-left:12px}
        .st-ov .sv2[data-sv-page=board] .sv-body{gap:9px}
        @media(max-height:760px){.st-ov .sv2[data-sv-page=board] .sv-kicker{display:none}.st-ov .sv2[data-sv-page=board] .sv-head{margin-bottom:7px}
        .st-ov.st-tabs .sv2[data-sv-page=board] .st-main{padding-top:8px;padding-bottom:6px}
        .st-ov.st-tabs .sv2[data-sv-page=board] .sv-head h2{font-size:22px;margin:2px 0}
        .st-ov.st-tabs .sv2[data-sv-page=board] .sv-head p{font-size:13px;line-height:1.4}}`,'sv2-deck');
      if(current==='home')shortcuts();
    }
    setupDeck();
    const layoutWatch=new MutationObserver(setupDeck);
    layoutWatch.observe(document.body,{attributes:true,attributeFilter:['class']});
    ov.addEventListener('sv2-close',()=>{layoutWatch.disconnect();leaveBoard()},{once:true});

    function shortcuts() {
      const opts=[
        ['screen','font','화면 배율','[data-nszoom]',one(root,'[data-nszoom].on')?.textContent],
        ['noti','noti','경기 뒤 팝업','#st-pops','알림별로 보기'],
        ['screen','screen','화면 테마','#uiskPick','테마 선택'],
        ['basic','reset','자동 업데이트','[data-nsauto]',hooks.autoUpdOn()?'켬':'끔'],
        ['web','cap','비서 자막','[data-stovt="cap"]',one(root,'[data-stovt="cap"]')?.checked?'별도 창 · 켬':'별도 창 · 끔'],
        ['ai','ai','AI 연결','[data-aisetup]','연결과 사용량'],
        ['basic','basic','FM과 앱 실행','[data-nsfm]','기본'],
        ['basic','right','단축키','[data-stkeys]','조정과 숨김'],
        ['screen','screen','글꼴','[data-nsfont]','접근성']
      ].filter(o=>one(root,o[3]) && !(o[0]==='ai'&&basic())).slice(0,6);
      const list=one(home,'.sv-links');
      list.innerHTML=opts.map(o=>'<button type="button">'+icon(o[1])+'<b>'+o[2]+'</b><span>'+esc(o[4]||'열기')+'</span>'+icon('right')+'</button>').join('');
      many(list,'button').forEach((btn,i)=>btn.onclick=()=>jump(opts[i][3],opts[i][0]));
      one(home,'[data-sv-status="web"]').textContent=({basic:'기본',minimal:'최소'})[read('ovmode')]||'방송';
      one(home,'[data-sv-status="fm"]').textContent=one(root,'#st-infmset')?'실험 설정':'사용 조건';
    }
    function refresh() {
      if(!ov.isConnected)return;
      one(nav,'[data-sv-go="ai"]').hidden=basic();
      if(current==='ai'&&basic())return go('home');
      if(current==='home')shortcuts();
      if(api.update)api.update();
      if(api.sync&&basic()&&one(main,'.sv-result[data-sv-at=ai]'))api.sync();
    }
    function go(k, focus) {
      const view=board && k==='board';
      if((!view&&!Object.hasOwn(meta,k))||k==='ai'&&basic())k='home';
      if(board){
        leaveBoard();
        bar.hidden=!['web','fm','board'].includes(k);
        many(bar,'button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.svDeck===k?'true':'false'));
      }
      current=k;ov.classList.remove('sv-legacy');
      many(root,'.sv-mark').forEach(n=>n.classList.remove('sv-mark'));
      if(api.hideResults)api.hideResults();
      if(q.value){q.value='';hooks.filter()}
      const heading=view?['경기 오버레이','MATCH DISPLAY','자막·선수 기록 판·골 연출은 별도 창과 FM 안 중 한쪽만 고르세요.']:meta[k];
      one(title,'h2').textContent=heading[0];one(title,'p').textContent=!view&&k==='fm'&&!one(root,'#st-infmset')?'이 PC에서는 FM 안 실험 설정을 열 수 없어요. 별도 창은 계속 쓸 수 있어요.':heading[2];one(title,'.sv-kicker').textContent=heading[1];
      home.hidden=k!=='home'; b.hidden=!home.hidden;
      root.dataset.svPage=k;
      many(nav,'[data-sv-go]').forEach(x=>x.setAttribute('aria-current',x.dataset.svGo===(board&&!bar.hidden?'web':k)?'page':'false'));
      many(b,'[data-sv-owner]').forEach(x=>x.classList.toggle('sv-away',x.dataset.svOwner!==k));
      const fold=one(root,'#st-infmset');
      if(fold)fold.open=k==='fm';
      if(view)openBoard();
      if(k==='fm'&&!fold){
        const left=one(b,'[data-sv-owner=fm] .st-cg'),items=[['on','팬 채팅'],['cap','비서 자막'],['pp','선수 기록 판'],['goal','골 연출']];
        if(left){
          let box=one(left,'.sv-fallback');
          if(!box){box=document.createElement('div');box.className='sv-fallback';left.append(box)}
          box.replaceChildren();
          for(const [key,label] of items){
            const target=one(b,'[data-stovt="'+key+'"]');
            if(!target)continue;
            const btn=document.createElement('button');btn.type='button';btn.className='sv-btn';
            btn.textContent=label+' · '+(target.checked?'선택됨':'선택 안 함')+'　→';
            btn.onclick=()=>jump(target,'web');box.append(btn);
          }
        }
      }
      if(api.onGroup)api.onGroup(k);
      refresh(); main.scrollTop=0;
      preview.hidden=k!=='web'&&!view;
      if(focus)pageTitle.focus({preventScroll:true});
      if(focus&&!preview.hidden)showPreview(true);
    }
    function jump(s,g) {
      const target=typeof s==='string'?one(root,s):s;
      if(target===preview){go(board?'board':'web');preview.focus();return showPreview(false)}
      if(board&&target===board)return go('board',true);
      const owner=section(target);
      go(owner?.dataset.svOwner||g||'home');
      if(!target||!target.isConnected)return;
      let d=target.closest('details');
      while(d){d.open=true;d=d.parentElement.closest('details')}
      const row=target.closest('[data-sttxt],.st-link')||target;
      row.classList.add('sv-mark');
      const f=target.matches('button,input,select,summary')?target:
        many(row,'button:not([disabled]),input:not([disabled]),summary').find(n=>n.getClientRects().length)||row;
      if(!f.matches('button,input,select,summary,[tabindex]'))f.tabIndex=-1;
      f.focus({preventScroll:true});row.scrollIntoView({block:'nearest'});
    }
    root.addEventListener('click',e=>{
      const t=e.target.closest('[data-sv-go]');
      if(t)go(combined&&['web','fm'].includes(t.dataset.svGo)?'board':t.dataset.svGo,true);
      if(e.target.closest('[data-sv-help]'))jump('[data-nshelp]','basic');
    });
    nav.addEventListener('keydown',e=>{
      if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
      const btns=many(nav,'button:not([hidden])'),i=btns.indexOf(e.target);
      btns[e.key==='Home'?0:e.key==='End'?btns.length-1:(i+(e.key==='ArrowDown'?1:-1)+btns.length)%btns.length].focus();e.preventDefault();
    });
    ov.addEventListener('sv2-goto',e=>{if(e.detail?.selector)jump(e.detail.selector,current)});
    root.classList.add('sv2');ov.classList.add('sv-open');ov.__sv=api;
    // The first open can precede kit's body observer. Reuse its guarded row factory.
    if(!one(root,'[data-yka11y]'))hooks.loadMod('kit',()=>{
      if(!ov.isConnected||!Y.mods.kit?.setRows)return;
      Y.mods.kit.setRows(ov);hooks.counts();if(api.sync)api.sync();
    });
    hooks.counts();
    installStatus(api);
    installSearch(api);
    installLayout(api);
    installNames(api);
    installAI(api);
    installReset(api);
    installWeight(api);
    api.onGroup = k => { one(title,'[data-sv-reset]').hidden=k==='home'||k==='board'||(k==='fm'&&!one(root,'#st-infmset')); };
    const name=typeof goSec==='string'&&Object.hasOwn(legacy,goSec)?goSec:'';
    go(board&&name==='match'?'board':legacy[name]||'home');
    if(name==='match'&&!query)showPreview(true);
    if(name==='about'||name==='tools')jump('[data-nshelp]','basic');
    else if(name==='lab')jump('#st-labf','advanced');
    else if(name==='fm')jump('[data-nsfm]','basic');
    else if(name==='feat')jump('[data-nskey="sgrow"]','basic');
    else if(/^[a-z]+$/.test(name)&&!['match','look','noti'].includes(name)){
      const n=one(root,'#st-'+name);
      if(n){
        jump(n,legacy[name]);
        if(n.hidden&&!query){
          const wait=new MutationObserver(()=>{
            if(n.hidden)return;
            wait.disconnect();
            if(ov.isConnected&&current===legacy[name]&&!q.value)jump(n,current);
          });
          wait.observe(n,{attributes:true,attributeFilter:['hidden']});
          ov.addEventListener('sv2-close',()=>wait.disconnect(),{once:true});
        }
      }
    }
    if(query&&api.search)api.search(query);
  }
  Y.mods.setv2={mount};
  function installStatus(api) {
    const {root,ov,hooks}=api;
    const first=one(root,'.sv-first');
    if(!first)return;
    const items=many(first,'[data-stovt]');
    const summary=document.createElement('span');
    summary.className='sv-total';summary.setAttribute('aria-live','polite');
    one(first,'h4').appendChild(summary);
    css(`.sv2 .sv-total{margin-left:auto;font-size:12px;font-weight:600;color:var(--sv-m)}
      .sv2 .sv-reason{font-weight:600;font-size:12px;line-height:1.5;color:var(--sv-a)}
      .sv2 .st-tog small .ns-igkey{display:inline!important;font:inherit!important}`,'sv2-state');
    const ig=one(root,'[data-nsig]')?.closest('label');
    if(ig){
      const k=one(ig,'.ns-igkey'),s=one(ig,'small');
      if(s&&k)s.replaceChildren('끄면 경기 중 그래픽과 결산 창이 함께 사라집니다. 결산 열기　',k);
    }
    function render(){
      if(!root.isConnected)return;
      const mode=read('ovmode'),mini=mode==='minimal',normal=mode==='basic';
      const only=read('infm.only')==='1'&&hooks.state.data?.liveMatch?.infm===true;
      const strip=items.find(n=>n.dataset.stovt==='gstrip');
      summary.textContent='선택 '+items.filter(n=>n.checked).length+' / '+items.length+'　·　'+(only?'FM 안에서만':mini?'최소':normal?'기본':'방송');
      items.forEach(n=>{
        const key=n.dataset.stovt,label=n.closest('label'),s=label&&one(label,'small');
        if(!s)return;
        const hidden=mini&&key!=='goal'||normal&&!['pp','on','goal'].includes(key);
        const reason=key==='gslive'&&strip&&!strip.checked?'골 순간 띠 꺼짐 · 정보창 숨김':!n.checked?'':only?'FM 안에 표시 중이라 별도 창은 숨깁니다.':
          hidden?(mini&&key==='cap'?'최소 모드에서는 긴급 자막만 보여요.':(mini?'최소':'기본')+' 모드에서 숨김'):
          key==='gslive'?'골 순간 띠 켜짐 · 경기 중 표시 가능':'';
        let r=one(label,'.sv-reason');
        if(!r&&reason){r=document.createElement('div');r.className='sv-reason';s.after(r)}
        if(r){r.textContent=reason;r.hidden=!reason}
      });
    }
    api.update=render;
    ['click','change','sv2-refresh'].forEach(type=>ov.addEventListener(type,()=>queueMicrotask(render)));
  }

  function installSearch(api) {
    const {ov,root,main,home,title,b,q,icon,esc}=api;
    const view=document.createElement('section'),back=document.createElement('button');
    view.className='sv-find';view.hidden=true;view.setAttribute('aria-label','검색 결과');main.prepend(view);
    back.className='sv-btn sv-back';back.type='button';back.hidden=true;main.insertBefore(back,title);
    css(`.sv2 .sv-find{max-width:1140px;margin:auto}
      .sv2 .sv-find h2{margin:4px 0 8px;font-size:23px;color:inherit;overflow-wrap:anywhere}
      .sv2 .sv-find small{font-size:12px;color:var(--sv-m)}
      .sv2 .sv-locs{display:flex;gap:6px;margin:20px 0 12px;flex-wrap:wrap}
      .st-ov .sv2 .sv-locs button{background:none;color:var(--sv-m);padding:8px 14px;border:1px solid var(--sv-h);border-radius:3px;font-size:13px}
      .st-ov .sv2 .sv-locs [aria-pressed=true]{background:var(--sv-p);color:var(--sv-f);box-shadow:inset 0 -2px var(--sv-a)}
      .st-ov .sv2 .sv-result{width:100%;display:grid;grid-template-columns:164px minmax(140px,1fr) minmax(125px,1.5fr) 24px;gap:16px;align-items:center;text-align:left;padding:17px 20px;margin:0;background:none;border-radius:0;color:var(--sv-f);font-size:15px;line-height:1.5;white-space:normal}
      .sv2 .sv-result+.sv-result{border-top:1px solid var(--sv-h)}
      .sv2 .sv-result>span{font-size:13px;font-weight:600;color:var(--sv-m);display:flex;align-items:center;gap:10px}
      .sv2 .sv-result>span svg,.sv2 .sv-result:hover>svg{color:var(--sv-a)}
      .st-ov .sv2 .sv-result:hover{background:var(--sv-x)}.sv2 .sv-back{margin-bottom:14px;position:sticky;top:0;z-index:4;background:var(--sv-p);max-width:100%;overflow:hidden;text-overflow:ellipsis}
      .sv2 .sv-find .sv-well:empty{display:none}`,'sv2-results');
    const norm=s=>String(s||'').toLowerCase().replace(/[^가-힣ㄱ-ㅎa-z0-9]/g,'');
    const caption=s=>String(s||'').replace(/^[^가-힣a-z0-9]+/i,'').replace(/\s+/g,' ').trim();
    // Use the original finder keywords, never input values, paths, account names or editor text.
    let index=[],location='',saved=null,observer=null,going=false,dirty=true;
    // Only the settings tree can invalidate this transient index. Results are outside it.
    const changes=new MutationObserver(list=>{
      if(list.some(m=>m.target!==b&&(m.type==='attributes'||
        [...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1))))dirty=true;
    });
    function scan(){
      const rows=[],seen=new Set();
      const add=(g,name,keys,t,desc,id,inner)=>{
        const k=g+'|'+norm(id||name);
        if(seen.has(k)||!meta[g]||!name||g==='ai'&&api.basic())return;
        seen.add(k);rows.push({g,name,t,desc,id,inner,words:norm(name+' '+keys+' '+meta[g][0])});
      };
      const desk=one(b,'.sv-board');
      if(desk)add('web','경기 오버레이 통합 설정','FM 안 빠른 설정 FM 위 표시 야고비 창 오버레이',desk,'22개 표시 항목');
      add('web',api.preview.textContent,'오버레이 위치 표시 설정 득점 첫 경기에는 뭐가 뜰까요',api.preview,'경기 중과 득점 때의 배치');
      for(const n of many(b,'[data-sttxt]')){
        const own=section(n);
        if(!own||n.closest('#st-infmset,.st-fjhide')||own.closest('.sv-layout')||n.closest('[hidden]')&&n.closest('[hidden]')!==b)continue;
        const g=own.dataset.svOwner,raw=n.dataset.sttxt.replace(/<[^>]*>/g,' ');
        if(api.basic()&&(n.matches('[data-aisetup]')||n.querySelector('[data-aisetup]')))continue;
        let name=caption(n.dataset.svName||n.dataset.stfull||one(n,'b')?.textContent);
        let more='';
        if(n.matches('[data-aarr]')||one(n,'[data-aarr]'))name='창 자동 정리';
        if(n.matches('.yg-ovmode'))name='오버레이 모드';
        if(n.matches('.st-olay')){name='위쪽 정보창 배치';more='A B C 위치 고정'}
        if(n.matches('[data-aisetup]')){name=n.dataset.svName||'AI 설정';more=one(own,'[data-sv-ai]')?'AI 설정 연결 모델 키 삭제':'연결 모델 사용량 한도 비용 강도 자동 작성 범위 요금제 메모 키 삭제'}
        if(n.matches('[data-stkeys]'))more='위치 조정 고정 숨기기 잠금';
        if(one(n,'[data-stovt="cap"]'))more='비서자막 캡션';
        if(one(n,'[data-stovt="gslive"]'))more='카드 넘김 멈추기 고정';
        if(one(n,'[data-stov="gop"]'))name='골 연출 진하기';
        if(one(n,'[data-nswn]')||n.matches('[data-nswn]'))more='업데이트 기록';
        if(one(n,'.ns-perfspk'))name='멈춤 원인과 작업별 시간';
        if(!name)name=caption(raw).split(' ').slice(0,3).join(' ');
        const group=caption(one(own,'h4')?.firstChild?.textContent||'').replace(/[\p{Extended_Pictographic}\uFE0F]/gu,'').trim();
        const moment=n.closest('[data-sv-moment]')?.dataset.svMoment;
        add(g,name,raw+' '+more+' '+(moment||''),n,moment||group||meta[g][0]);
      }
      for(const [s,name,keys] of [
        ['[data-gsz]','위쪽 정보창 크기','배율 작게 보통 크게'],
        ['[data-ppmg]','정보 카드 자리','선수 기록 판에 합치기'],
        ['[data-pplk]','선수 기록 판 모양','디자인 표'],
        ['[data-stmove]','직접 옮기기','실제 창 위치 조정 잠금 크기 이동'],
        ['[data-aarr]','창 자동 정리','오버레이 겹침 비켜 이동']
      ]){
        const el=one(b,s);if(el&&!el.closest('[hidden]:not(.sv-body)'))add('web',name,keys,el,'화면 배치');
      }
      const bare=one(b,'[data-fbot]');if(bare)add('fm','FM 아래 선수 줄 자동 숨김','하단 바 hidebottom',bare,'경기 화면');
      const fold=one(b,'#st-infmset');
      if(fold){
        // Route descriptors only. Do not fetch configuration, expand a panel or start polling to index it.
        const groups=[
          ['늘 떠 있는 것',{
            cap:'비서 자막|비서자막 FM 안 비서 유지 고정 긴급 강조 cap.urgent',
            pp:'선수 기록 판|열 순서 자리 체력 평점 포지션 pp cols',bar:'점수 띠',info:'경기 기록|정보창'
          }],
          ['골 · 큰 순간',{
            goal:'골 연출 (GOAL!)|골 GOAL 띠 득점 띠 득점 연출',scorer:'득점자 카드|골 넣은 선수',
            subcard:'교체 카드',othergoal:'다른 경기 골|타 구장 득점',pktrack:'승부차기'
          }],
          ['경기 전 · 하프타임 · 끝',{
            lineup:'선발 카드',mcard:'경기 카드|킥오프',ht:'하프타임 카드|전반',ft:'경기 끝 카드|자동 닫기'
          }],
          ['알림 · 기타',{
            notice:'짧은 알림',note:'이야기 카드',coin:'코인 후원|구독',recap:'결산 최근 경기|결산에 최근 경기 표시'
          }],
          ['표시 조건과 공통 설정',{
            master:'FM 안에 표시|그리기 전체',web:'함께 보기|FM 안에서만 별도 창 웹 오버레이와 같이 보기',
            bottom:'FM 아래 선수 줄 자동 숨김|hidebottom',common:'고급 설정|두 득점 연출 비교 얇게 hover fmmodal',
            looks:'중계 세트와 개별 장착|색 테마',file:'FM 득점 알림 읽기|파일 전용 nativegoal'
          }]
        ];
        const special={master:'[data-ifs-master]',web:'[data-ifs="web"]',bottom:'[data-ifs="ui"][data-v="bottom"]',
          common:'[data-ifs-fold="common"] summary',file:'[data-ifs-fold="common"] summary',looks:'[data-ifs-fold="looks"] summary'};
        for(const [title,targets] of groups){
          for(const [id,words] of Object.entries(targets)){
            const desc=id==='file'?'고급 설정 · 파일 전용':title;
            add('fm',words.split('|')[0],words+' '+id+' '+desc,fold,desc,id,special[id]||'[data-ifs="open"][data-k="'+id+'"]');
          }
        }
      }
      return rows;
    }
    function effect(x){
      if(x.g==='web'){
        const opt=one(x.t,'[data-stovt]');
        if(opt){
          const hint=one(x.t,'.sv-reason:not([hidden])')||one(x.t,'small');
          return (opt.checked?'켬':'끔')+(hint?' · '+hint.textContent:'');
        }
      }
      if(x.g==='fm'&&x.id){
        const sw=one(x.t,'[data-ifs-pon="'+x.id+'"]');
        const on=one(x.t,'[data-ifs-master]');
        if(sw&&on)return (sw.checked?'선택함':'선택 안 함')+' · '+(ov.dataset.sv2Panel==='off'?'결산 창 꺼짐':on.checked?'FM 안 설정':'전체 꺼짐');
        if(x.id==='cap')return '자막 유지 시간 · 긴급 강조';
        if(x.id==='pp')return '표시할 열과 순서';
      }
      return x.desc;
    }
    const stop=()=>{if(observer)observer.disconnect();observer=null};
    function reveal(r){
      const state={query:q.value,location,scroll:main.scrollTop,idx:many(view,'.sv-result').indexOf(document.activeElement)};
      going=true;
      try{
        if(!r.inner)api.jump(r.t,r.g);
        else{
          const wasOpen=r.t.open;api.go('fm');
          const find=()=>{
            const el=one(r.t,r.inner);
            if(!el)return false;
            stop();
            if(el.dataset.ifs==='open'&&el.getAttribute('aria-expanded')==='false')el.click();
            const dest=one(r.t,r.inner)||el;
            for(let d=dest.closest('details');d;d=d.parentElement.closest('details'))d.open=true;
            dest.focus({preventScroll:true});dest.scrollIntoView({block:'center'});
            return true;
          };
          if(!wasOpen || !find()){observer=new MutationObserver(find);observer.observe(r.t,{subtree:true,childList:true})}
        }
      }finally{going=false}
      saved=state;back.textContent='←  “'+state.query+'” 검색 결과로';back.hidden=false;
      // A sticky link also works for targets below the fold. Escape is the keyboard equivalent.
      if(main.scrollTop>0)main.scrollTop+=back.offsetHeight+14;
    }
    function restore(){
      if(!saved)return false;
      const s=saved;location=s.location;api.search(s.query,true);main.scrollTop=s.scroll;
      const item=many(view,'.sv-result')[s.idx];(item||q).focus({preventScroll:true});return true;
    }
    back.onclick=restore;
    api.hideResults=()=>{stop();view.hidden=true;title.hidden=false;back.hidden=true;saved=null;location=''};
    api.escape=()=>{
      if(!view.hidden){api.go(api.group());q.focus();return true}
      return restore();
    };
    api.search=(value,keep)=>{
      const val=String(value||'').trim(),key=norm(val);
      if(!val){api.go(api.group());return}
      if(!keep)location='';
      stop();saved=null;back.hidden=true;
      if(q.value!==value)q.value=value;
      const f=one(b,'#st-infmset');if(f)f.open=false;
      const desk=one(b,'.sv-board');
      if(desk)Y.mods.ovck?.leaveSettings?.(desk);
      b.hidden=home.hidden=title.hidden=true;view.hidden=false;
      if(dirty||changes.takeRecords().length){index=scan();dirty=false}
      const terms=val.split(/\s+/).map(norm).filter(Boolean);
      const results=index.filter(x=>(x.g!=='ai'||!api.basic())&&key&&(x.words.includes(key)||terms.length&&terms.every(t=>x.words.includes(t))))
        .sort((a,b)=>Number(norm(b.name)===key)-Number(norm(a.name)===key)||Number(norm(b.name).includes(key))-Number(norm(a.name).includes(key)));
      if(key.length>2&&results.some(x=>norm(x.name)===key&&x.g==='web')&&results.some(x=>norm(x.name)===key&&x.g==='fm'))
        for(let i=results.length-1;i>=0;i--)if(norm(results[i].name)!==key)results.splice(i,1);
      const groups=['',...new Set(results.map(x=>x.g))];
      if(!groups.includes(location))location='';

      const filtered=results.filter(x=>!location||x.g===location);
      view.innerHTML='<div class="sv-kicker">FIND SETTINGS</div><h2 aria-live="polite">“'+esc(val)+'”　'+filtered.length+'건</h2><small>'+
        (results.length?'결과를 누르면 해당 설정으로 이동합니다. Esc로 목록에 돌아옵니다.':'다른 이름으로 찾아보세요. 이 PC에서 쓸 수 있는 설정만 표시합니다.')+
        '</small><div class="sv-locs">'+groups.map(g=>'<button type="button" aria-pressed="'+(g===location)+'">'+(g?meta[g][0]:'전체')+'　'+(g?results.filter(x=>x.g===g).length:results.length)+'</button>').join('')+
        '</div><div class="sv-well">'+filtered.map(x=>'<button type="button" class="sv-result" data-sv-at="'+x.g+'"><span>'+icon(x.g)+meta[x.g][0]+'</span><b>'+esc(x.name)+'</b><small>'+esc(effect(x))+'</small>'+icon('right')+'</button>').join('')+'</div>';
      if(!results.length){
        const list=one(view,'.sv-locs');list.replaceChildren();
        for(const hint of ['자막','화면 배율','팝업','단축키']){
          const btn=document.createElement('button');btn.type='button';btn.textContent=hint;
          btn.onclick=()=>{api.search(hint);q.focus()};list.append(btn);
        }
        main.scrollTop=0;return;
      }
      many(view,'.sv-locs button').forEach((el,i)=>el.onclick=()=>{location=groups[i];api.search(q.value,true);one(view,'[aria-pressed=true]')?.focus()});
      many(view,'.sv-result').forEach((el,i)=>el.onclick=()=>reveal(filtered[i]));
      main.scrollTop=0;
    };
    api.sync=()=>{
      dirty=true;
      if(view.hidden||!q.value||going)return;
      const scroll=main.scrollTop,active=document.activeElement;
      const sel=active?.closest('.sv-result'),wasFilter=active?.closest('.sv-locs');
      api.search(q.value,true);
      if(sel){
        const el=many(view,'.sv-result').find(n=>n.dataset.svAt===sel.dataset.svAt&&one(n,'b').textContent===one(sel,'b').textContent);
        (el||q).focus({preventScroll:true});
      }else if(wasFilter)one(view,'[aria-pressed=true]')?.focus({preventScroll:true});
      main.scrollTop=scroll;
    };
    const capture=e=>{
      if(e.key!=='Escape'||e.shiftKey||!ov.isConnected||e.isComposing||document.querySelector('dialog[open]'))return;
      if(!view.hidden||saved){
        e.preventDefault();e.stopImmediatePropagation();api.escape();
      }
    };
    window.addEventListener('keydown',capture,true);
    ov.addEventListener('sv2-close',()=>window.removeEventListener('keydown',capture,true),{once:true});
    q.addEventListener('keydown',e=>{
      if(e.isComposing||view.hidden||!['Enter','ArrowDown'].includes(e.key))return;
      const r=one(view,'.sv-result');if(r){e.preventDefault();r.focus();if(e.key==='Enter')r.click()}
    });
    index=scan();dirty=false;
    changes.observe(b,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-sttxt','data-sv-name']});
    ov.addEventListener('sv2-close',()=>{changes.disconnect();stop()});
  }

  // 0504. This diagram has no host/AI dispatch. It never calls ovCfg (legacy migration)
  // or ppAside (may probe the DLL). Clicking a shortcut only reveals the real field.
  function installLayout(api) {
    var ov = api.ov, box = api.root.querySelector('[data-sv-layout]');
    if (!box || box.querySelector('.svl')) return;
    var modes = {broadcast:'방송', basic:'기본', minimal:'최소'};
    var layouts = {a:'A 위 가운데', b:'B 왼쪽 위', c:'C 아래 두 칸'};
    var savedMode, savedLayout, mode, layout;
    function read(k) { try { return localStorage.getItem('yagobi.' + k); } catch (e) { return null; } }
    function obj(k) { try { return JSON.parse(read(k)) || {}; } catch (e) { return {}; } }
    function segment(name, label, choices) {
      return '<div class="svl-pick" role="group" aria-label="' + label + ' 미리보기">' +
        Object.keys(choices).map(function (k) {
          return '<button type="button" data-svl-' + name + '="' + k + '">' + choices[k] + '</button>';
        }).join('') + '</div>';
    }
    function board(x, y, title, body, marker) {
      return '<g data-svl-tile="' + marker + '" transform="translate(' + x + ' ' + y + ')">' +
        '<rect width="118" height="42" fill="#151817" stroke="#deb259"/>' +
        '<path stroke="#f2b134" stroke-width="3" d="M9 7v9"/>' +
        '<text x="16" y="16">' + title + '</text>' + body + '</g>';
    }
    function squad(points, color) {
      return '<g fill="' + color + '" stroke="#192824">' + points.map(function (p) {
        return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.5"/>';
      }).join('') + '</g>';
    }
    var pitch = '<svg class="svl-pitch" role="img" aria-label="경기 중 별도 창의 배치 예시" viewBox="0 0 480 164">' +
        '<rect width="480" height="164" fill="#1e2e29"/>' +
        '<path stroke="#263932" stroke-width="33" d="M28 0v164M94 0v164M160 0v164M226 0v164M292 0v164M358 0v164M424 0v164"/>' +
        '<g stroke="#53685f" fill="none"><rect x="28" y="10" width="424" height="144"/>' +
        '<path d="M240 10v144M28 40h52v84H28M28 63h20v38H28M80 66Q99 82 80 98M452 40h-52v84h52M452 63h-20v38h20M400 66Q381 82 400 98"/>' +
        '<circle cx="240" cy="82" r="26"/></g>' +
        squad([[44,85],[106,38],[115,65],[107,104],[111,132],[171,90],[196,119],[200,48],[223,71],[244,136],[284,79]], '#e1b55d') +
        squad([[429,73],[343,46],[357,77],[370,93],[345,130],[310,54],[301,99],[304,126],[252,66],[284,123],[234,106]], '#e0e7e5') +
        '<circle cx="223" cy="71" r="8" fill="none" stroke="#dba649"/><circle cx="232" cy="67" r="2.4" fill="white"/>' +
        board(181, 8, '위쪽 정보창', '<path fill="#8da69b" d="M8 26h66v3H8zM8 33h46v2H8z"/><path fill="#f2b134" d="M84 26h25v3H84z"/>', 'info') +
        board(12, 112, '선수 기록 판', '<path fill="#93a59d" d="M8 24h58v3H8zM8 32h42v3H8z"/><path fill="#78be97" d="M78 24h30v3H78zM78 32h20v3H78z"/>', 'pp') +
        board(350, 112, '팬 채팅', '<path fill="#d4af6d" d="M8 23h5v5H8zM8 31h5v5H8z"/><path fill="#93a59d" d="M18 24h74v3H18zM18 32h59v3H18z"/>', 'chat') +
        '<g data-svl-tile="cap"><rect width="118" height="22" fill="#151817" stroke="#deb259"/><text x="9" y="16">비서 자막</text></g>' +
        '<g data-svl-tile="goal"><rect x="193" y="67" width="94" height="30" fill="#171914" stroke="#f2b134"/><text x="240" y="87" text-anchor="middle">GOAL</text></g></svg>';
    box.innerHTML = '<style>' +
      '.sv2 .svl{background:var(--panel,#1c1c1c);border:1px solid var(--line,#333);border-radius:4px;color:var(--ink,#ededed);font-size:13px;line-height:1.55;word-break:keep-all;overflow-wrap:anywhere}' +
      '.sv2 .svl-head,.sv2 .svl-foot{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 12px;padding:11px 14px}' +
      '.sv2 .svl-head b{font-size:15px;font-weight:800}.sv2 .svl-head span{font-size:12px;color:var(--acc-t,var(--acc,#f2b134));font-weight:600}' +
      '.sv2 .svl .svl-pitch{width:100%;height:auto;display:block;max-height:236px;background:#1e2e29}.sv2 .svl .svl-pitch text{font:700 13px Pretendard,"Malgun Gothic",sans-serif;fill:#f2f2f0;letter-spacing:0}' +
      '.sv2 .svl-body{padding:12px 14px;display:grid;gap:8px;grid-template-columns:minmax(0,1fr)}' +
      '.sv2 .svl-pick{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;background:var(--bg,#121212);border:1px solid var(--line,#333);border-radius:4px;padding:3px}' +
      '.sv2 .svl button{margin:0;color:inherit;background:transparent;min-width:0;font:inherit;font-weight:600;line-height:1.4;white-space:normal;letter-spacing:0;padding:6px 3px;border:0;border-radius:2px;box-shadow:none;cursor:pointer}' +
      '.sv2 .svl button:hover{background:var(--soft,#292929)}.sv2 .svl button:focus-visible{outline:2px solid currentColor;outline-offset:1px}' +
      '.sv2 .svl .svl-pick button[aria-pressed=true]{background:var(--acc,#f2b134);color:var(--on-acc,#14100a)}' +
      '.sv2 .svl .svl-note{color:var(--muted,#b4b4b4);font-size:12px}.sv2 .svl .svl-desc{font-size:13px;display:grid;gap:3px}' +
      '.sv2 .svl-foot{border-top:1px solid var(--line,#333);font-size:12px;justify-content:flex-start;padding-block:6px}.sv2 .svl-foot button:last-child{margin-left:auto;color:var(--acc-t,var(--acc,#f2b134))}' +
      '</style><section class="svl" aria-label="기본 배치 예시">' +
      '<div class="svl-head"><b>기본 배치 예시</b><span data-svl-current></span></div>' + pitch +
      '<div class="svl-body">' + segment('mode', '표시 모드', modes) + segment('layout', '위쪽 정보창 배치', layouts) +
      '<div class="svl-desc" role="status" aria-live="polite"></div>' +
      '<div class="svl-note">이 그림에서만 바뀝니다. 직접 옮긴 위치와 창 크기는 생략했습니다.</div></div>' +
      '<div class="svl-foot"><button type="button" data-svl-back>현재 값으로 보기</button>' +
      '<button type="button" data-svl-link="mode">모드 설정으로</button><button type="button" data-svl-link="layout">배치 설정으로</button></div></section>';
    var q = function (sel) { return box.querySelector(sel); };
    function tile(key, shown, x, y) {
      var node = q('[data-svl-tile="' + key + '"]');
      node.style.display = shown ? '' : 'none';
      if (x != null) node.setAttribute('transform','translate(' + x + ' ' + y + ')');
    }
    function sync(back) {
      var m = read('ovmode'), a = read('ovlay');
      if (m !== 'basic' && m !== 'minimal') m = 'broadcast';
      if (a !== 'b' && a !== 'c') a = 'a';
      if (back || m !== savedMode) mode = savedMode = m;
      if (back || a !== savedLayout) layout = savedLayout = a;
      paint();
    }
    function paint() {
      var c = obj('overlay'), fc = obj('fanchat');
      var full = mode === 'broadcast', mini = mode === 'minimal';
      var chat = c.on == null ? fc.ov !== false : c.on === true;
      var cap = c.cap == null ? c.on === true : c.cap === true;
      var pp = c.pp !== false, info = c.gslive !== false && c.gstrip !== false;
      var merge = /^(card|line)$/.test(read('ovmerge')) && pp;
      var state = api.hooks && api.hooks.state, live = state && state.data && state.data.liveMatch;
      var fmOnly = !!(live && live.infm === true && read('infm.only') === '1');
      var notice = ['직접 옮긴 위치와 크기는 예시에 반영되지 않아요.'];
      q('[data-svl-current]').textContent = '저장한 모드·배치　' + modes[savedMode] + ' · ' + layouts[savedLayout];
      [].forEach.call(box.querySelectorAll('[data-svl-mode],[data-svl-layout]'), function (btn) {
        btn.setAttribute('aria-pressed', String(btn.dataset.svlMode === mode || btn.dataset.svlLayout === layout));
      });
      var x = layout === 'a' ? 181 : 12, y = layout === 'c' ? (pp ? 63 : 112) : 8;
      if (merge) { x = 12; y = 63; }
      tile('info', full && info, x, y);
      tile('chat', !mini && chat);
      tile('pp', !mini && pp);
      tile('goal', c.goal !== false);
      var pinned = chat && fc.on !== false && fc.ov !== false && c.capStyle !== 'a' && c.capStyle !== 'c';
      tile('cap', full && cap, pinned || c.capStyle === 'c' ? 350 : 12, pinned ? 84 : x === 12 && y === 8 ? 58 : 8);
      q('.svl-pitch').setAttribute('aria-label', modes[mode] + ' 모드 · ' + layouts[layout] + ' 배치 예시. 골 연출 (GOAL!)은 득점할 때 보여요.');
      if (full) {
        notice.push('방송은 선택한 항목을 모두 허용합니다.');
        if (!info) notice.push(c.gstrip === false ? '골 순간 띠를 꺼서 위쪽 정보창도 숨겨져요.' : '위쪽 정보창을 켜면 배치가 보여요.');
        else if (merge) notice.push('선수 기록 판에 정보를 합치면 A·B·C보다 합친 위치가 우선해요.');
        else notice.push(layout === 'c' ? '선수 기록 판 위에 둬요. 겹치거나 지원되지 않으면 자리가 달라져요.' :
          layout === 'b' ? '왼쪽 위를 득점자 카드와 번갈아 써요.' : '위쪽 정보창은 위 가운데에 둬요.');
      } else {
        notice.push(mini ? '최소 모드에서는 골 연출과 긴급 자막만 보여요.' : '기본 모드에서는 팬 채팅, 선수 기록 판, 골 연출만 보여요.');
        notice.push('위쪽 정보창은 방송 모드에서 확인할 수 있어요.');
      }
      if (fmOnly) notice.push('FM 안에서만 표시 중입니다. 그림의 별도 창은 지금 숨겨집니다.');
      if (c.place === 'free') notice.push('직접 옮긴 채팅 위치는 유지돼요.');
      var desc = q('.svl-desc');
      desc.textContent = '';
      notice.forEach(function (line) { var n = document.createElement('div'); n.textContent = line; desc.appendChild(n); });
    }
    box.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button');
      if (!btn || !box.contains(btn)) return;
      ev.stopPropagation();
      var data = btn.dataset;
      if (data.svlLink) {
        btn.dispatchEvent(new CustomEvent('sv2-goto', { bubbles:true, detail:{
          selector: data.svlLink === 'layout' ? '[data-ovlay]' : '[data-ovmode]'
        }}));
      } else if (btn.hasAttribute('data-svl-back')) sync(true);
      else {
        if (data.svlLayout) layout = data.svlLayout;
        if (data.svlMode) mode = data.svlMode;
        paint();
      }
    });
    function changed(ev) {
      if (!ev.target.closest('[data-ovmode],[data-ovlay],[data-ovlayundo],[data-stovt],[data-stov],[data-ppmerge],[data-ppmg],[data-ifs]')) return;
      Promise.resolve().then(function () { if (box.isConnected) sync(false); });
    }
    ov.addEventListener('click', changed);
    ov.addEventListener('change', changed);
    ov.addEventListener('sv2-refresh', function () { sync(true); });
    sync(true);
  }

  function installNames(api){
    const {b}=api;
    // Preserve HTML labels (including lab badges) and the finder's original names.
    const rename=(key,name,help)=>{
      many(b,'['+key+']').map(n=>n.closest('[data-sttxt]')).filter((n,i,a)=>n&&a.indexOf(n)===i).forEach(n=>{
        const label=one(n,'b');
        if(!label)return;
        let small=one(label.parentElement,':scope>small');
        if(!small&&help){small=document.createElement('small');label.after(small)}
        const old=n.dataset.stfull||label.textContent;
        n.dataset.stfull=old;n.dataset.svName=name;n.dataset.sttxt+=' '+name+' '+(help||'');
        const text=Array.from(label.childNodes).find(x=>x.nodeType===3&&x.textContent.trim());
        if(text)text.textContent=name;
        if(help&&small&&!small.childElementCount){small.textContent=help;n.title=help}
      });
    };
    rename('data-nstheme','앱 바탕색','밝은 화면과 어두운 화면 중 고릅니다. 테마마다 색이 다릅니다.');
    rename('data-nszoom','화면 배율',window.__yagobiZoom?'글자와 버튼 크기를 조절해요. 자동은 창 크기에 맞춰요.':'글자와 버튼 크기를 함께 조절해요.');
    rename('data-nsclub','구단 색 강조','버튼과 선택 표시 등에 구단 색을 씁니다.');
    rename('data-nshot','FM 실행 중 업데이트 적용','경기 중이면 끝날 때까지 기다립니다. 끄면 FM을 다시 켤 때 적용합니다.');
    rename('data-nsig','FM 안 결산과 경기 표시 허용');
    rename('data-nscapa','현재·잠재 능력 공개 범위','기본은 다 끄기입니다. 선수단과 이적시장 표시만 바뀌며 추천과 점수에는 쓰지 않습니다.');
    rename('data-lightguard','끊길 때 효과 줄이기','끊김이 감지되면 잠시 화면 효과를 줄입니다.');
    rename('data-nsperf','경기 기록 갱신 빈도','자주 갱신할수록 경기 중 처리할 기록이 늘어납니다.');
    rename('data-stovt="on"','팬 채팅','경기 중 팬 반응을 야고비 창에 띄워요.');
    rename('data-stovt="cap"','비서 자막','비서의 한마디를 경기 화면 위에 띄워요.');
    rename('data-stovt="pp"','선수 기록 판','우리 선수의 평점과 체력을 보여 줘요.');
    rename('data-stovt="gslive"','위쪽 정보창','방송 모드에서 골 순간 띠를 함께 켜면 보여요. 누르면 카드 넘김을 멈춰요.');
    rename('data-stovt="goal"','골 연출 (GOAL!)','우리 팀이 골을 넣으면 GOAL!을 띄워요. 득점자 카드는 실험 기능에서 골라요.');
    rename('data-stovt="gstrip"','골 순간 띠','골과 퇴장을 알려요. 끄면 같은 창에 뜨는 위쪽 정보창도 숨겨요.');
    rename('data-stovt="fj"','방송 패널 카드');
    rename('data-fjmode','방송 패널 카드');
    rename('data-stovt="gsq"','큰 순간만 보기');
    rename('data-nslab="fjcard"','득점자 카드','우리 골 직후 선수 사진과 기록을 띄웁니다. 기본은 끔입니다.');
    rename('data-stov="capStyle"','자막 위치와 모양','팬 채팅과 함께 표시할지, 따로 띄울지 고릅니다.');
    rename('data-stov="hold"','자막 유지 시간','0초로 두면 다음 말이 나올 때까지 표시합니다.');
    rename('data-stov="op"','채팅·자막·선수 기록 판 진하기','위쪽 정보창과 골 연출에는 적용되지 않아요.');
    rename('data-stov="gop"','골 연출 진하기','골 연출과 득점자 카드가 같은 값을 써요.');
    rename('data-stov="when"','별도 창을 띄울 때','경기 전체 또는 3D 장면에만 표시합니다.');
    for(const btn of many(b,'[data-stmove]')){
      if(btn.classList.contains('st-link'))continue;
      btn.textContent='직접 옮기기';
      btn.title='실제 별도 창 위치를 옮깁니다. 미리보기는 위쪽 배치 그림에서 확인하세요.';
    }
    rename('data-sttempo','경기 뒤 소식 묶음 선택','큰 알림 13종을 함께 고릅니다. 이적 포스터와 패치 노트는 유지합니다.');
    rename('data-stpop','큰 알림 한 번에 고르기','큰 알림 15종과 한 줄 표시 방식을 함께 바꿉니다.');
    rename('data-nskey="program"','경기 전 프로그램','킥오프 전에 미리 볼 경기 소식을 팝업으로 띄웁니다.');
    rename('data-nskey="match"','경기 뒤 결과','경기가 끝난 뒤 결과를 팝업으로 띄웁니다.');
    rename('data-nskey="toast"','작은 알림 전체','오른쪽 아래에 뜨는 짧은 알림만 함께 켜거나 끕니다.');
    rename('data-nstsec','작은 알림 유지 시간','오른쪽 아래 소식이 사라질 때까지의 시간입니다.');
    rename('data-nskey="htpop"','하프타임 리포트','전반이 끝나면 경기 기록과 체력을 한 장에 보여 줍니다.');
    rename('data-nskey="ftpop"','경기 종료 리포트','경기가 끝나면 결과와 기록, 순위를 한 장에 보여 줍니다.');
    rename('data-nskey="autogame"','경기 시작 시 경기 화면 열기','킥오프 때 매치센터로 이동합니다. 보고 있는 화면이 있으면 기다립니다.');
    for(const h of many(b,'.st-card>h4')){
      for(const n of h.childNodes)if(n.nodeType===3)n.textContent=n.textContent.replace(/[\p{Extended_Pictographic}\uFE0F]+\s*/gu,'');
    }
    const cap=one(b,'#st-capa>summary b');if(cap)cap.textContent='현재·잠재 능력 공개 범위 (CA/PA · 실험)';
    for(const el of many(b,'.st-tog b,.st-ol>b,summary>b,.seg>button,.ns-themes button b')){
      for(const item of el.childNodes){
        if(item.nodeType!==3)continue;
        const s=item.textContent.replace(/^[\s\uFE0F\p{Extended_Pictographic}]+/u,'');
        if(s)item.textContent=s;
      }
    }
    for(const t of many(b,'label.st-tog input:not([aria-label])')){
      const label=one(t.closest('label'),'b');if(label)t.setAttribute('aria-label',label.textContent);
    }
  }

  function installAI(api) {
    const {b,ov,icon,hooks}=api;
    const link=one(b,'[data-aisetup]'),panel=section(link);
    if(!panel)return;
    const name=one(link,'b');
    if(name){link.dataset.stfull=name.textContent;link.dataset.svName='연결 · 모델';name.textContent='연결 · 모델'}
    one(panel,'h4').textContent='AI 설정';
    panel.classList.add('sv-ai');
    const group=link.parentElement;
    const topics=[
      ['usage','자동 작성 · 사용량','AI 강도 요금제 토큰 한도 예상 비용 기록','기능별 허용은 공통입니다. 이 커리어의 자동 작성 범위와 비용을 확인합니다.'],
      ['notes','공통 이야기 메모','메모 배경 세계관 내 설정 전송','여러 커리어에서 함께 씁니다. 작성한 내용은 AI에 보낼 수 있습니다.']
    ];
    link.insertAdjacentHTML('afterend',topics.map(([tab,t,keys,help])=>'<button type="button" class="st-link" data-sv-ai="'+tab+'" data-sttxt="'+t+' '+keys+'"><span><b>'+t+'</b><small>'+help+'</small></span>'+icon('right')+'</button>').join(''));
    group.addEventListener('click',e=>{
      const tab=e.target.closest('[data-sv-ai]')?.dataset.svAi;
      if(!tab||api.basic())return;
      hooks.loadMod('aisetup',()=>{
        if(!ov.isConnected||api.basic()||!Y.mods.aisetup?.open)return;
        ov.__svClose();Y.mods.aisetup.open('',tab);
      });
    });
    group.insertAdjacentHTML('beforeend','<div class="sv-ai-info"><h3>요청이 나가는 때</h3><p>모델이나 작성 범위를 둘러보는 동안에는 글을 생성하지 않습니다.</p><p>AI를 열면 모델 목록을 한 번 불러오고(무료), 연결 시험은 제공사에 접속합니다. 연결 시험에는 비용이 들 수 있습니다.</p><p>키 삭제와 사용량 기록 삭제는 따로 진행합니다.</p></div>');
    css(`.sv2 .sv-ai .st-link{display:flex;align-items:center;justify-content:space-between;text-align:left;width:100%;gap:16px}
      .st-ov .sv2 .sv-ai .st-link{padding:18px 8px!important}.sv2 .sv-ai .st-link .ns-ic{display:none}
      .sv2 .sv-ai .st-link:hover{box-shadow:inset 3px 0 var(--sv-a)}
      .sv2 .sv-ai-info{padding:16px;background:var(--sv-x);margin-block:20px;font-size:13px;color:var(--sv-m)}
      .sv2 .sv-ai-info h3{margin:0;color:var(--sv-f);font-size:14px}.sv2 .sv-ai-info p{margin:6px 0 0}`,'sv2-accounts');
  }

  // Only reversible app preferences belong here. Never replay a preset or a host action.
  function installReset(api) {
    var ov = api.ov, hooks = api.hooks;
    var info = {
      basic: ['기본', '경기 화면과 세이브 안내만 바꿉니다. 설치·연결·단축키·창 위치와 경기 조작은 유지합니다.'],
      screen: ['화면', '배율·표 간격·접근성만 바꿉니다. 테마와 꾸미기는 그대로 둡니다.'],
      web: ['경기 중 별도 창', '표시와 시간만 바꿉니다. 창 배치·장착품·채팅 참여와 예측은 유지합니다.'],
      fm: ['FM 안 그래픽', 'FM 안 설정과 위치 파일은 보호합니다. 바꾸려면 해당 항목에서 직접 선택하세요.'],
      noti: ['알림 · 소리', '앱 알림과 전체 음소거만 바꿉니다. 소리 장착·구매·기록과 FM 안 알림은 유지합니다.'],
      ai: ['AI', '연결 정보·한도·기록은 보호합니다. 작성 범위는 요청이 늘 수 있어 직접 선택해야 합니다.'],
      advanced: ['고급', '전술 화면의 표시와 계산만 바꿉니다. AI·FM 설정·자동 진행·실험 기능은 유지합니다.']
    };
    function plan(g) {
      var rows = [], skip = false, held = Object.create(null);
      function raw(key) {
        if (!(key in held)) held[key] = localStorage.getItem(key);
        return held[key];
      }
      function record(key, field, label, before, after, value, paint) {
        rows.push({ key: key, field: field, label: label, before: before, after: after, value: value, paint: paint });
      }
      // Keys with independent missing-value defaults. Leave inherited, unknown and already-default values alone.
      function scalar(name, label, names, target, paint) {
        var key = 'yagobi.' + name, v = raw(key);
        if (v !== null && v !== target && Object.prototype.hasOwnProperty.call(names, v))
          record(key, '', label, names[v], names[target], null, paint);
      }
      function mark(selector, value) {
        var field = ov.querySelector(selector);
        if (field) {
          field.checked = !!value;
          var parent = field.closest('.st-tog');
          if (parent) parent.classList.toggle('is-on', !!value);
        }
      }
      function pick(selector, attr, value) {
        [].forEach.call(ov.querySelectorAll(selector), function (b) {
          var yes = b.getAttribute(attr) === String(value);
          b.classList.toggle('on', yes);
          if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(yes));
        });
      }
      function popup(name, label, want) {
        scalar(name === 'ach' ? 'achpop' : 'pop.' + name, label, { on: '켬', off: '끔' }, want ? 'on' : 'off',
          function () { mark('[data-nskey="' + name + '"]', want); });
      }
      function fields(key, callback) {
        var s = raw(key), obj;
        if (s === null) return;
        try { obj = JSON.parse(s); } catch (e) { skip = true; return; }
        // Skip ambiguous imports (duplicate properties, numbers which cannot round-trip).
        if (!obj || typeof obj !== 'object' || Array.isArray(obj) ||
            JSON.stringify(obj) !== s.replace(/"(?:\\.|[^"\\])*"|\s+/g, function (p) { return p[0] === '"' ? p : ''; })) {
          skip = true; return;
        }
        callback(obj, function (k, label, names, val, paint) {
          var old = obj[k];
          if (old != null && old !== val && typeof old === typeof val && Object.prototype.hasOwnProperty.call(names, old))
            record(key, k, label, names[old], names[val], val, paint);
        });
      }
      if (g === 'basic') {
        popup('autogame', '경기 시작하면 경기 화면 열기', true);
        popup('gmfirst', '경기 화면 맨 위에 점수 고정', false);
        popup('htpop', '하프타임 리포트', true);
        popup('ftpop', '경기 종료 리포트', true);
        popup('gclip', '골 2D 다시 보기', true);
        popup('gcpass', '패스 순간 연출', true);
        scalar('linkoffer', '같은 커리어의 다른 세이브 안내', {0:'끔',1:'켬'}, '1', function () { mark('[data-stlkoffer]', true); });
      }
      if (g === 'screen') {
        var zooms = {auto:'자동'};
        for (var z = 90; z <= 130; z++) zooms[z] = z + '%';
        scalar('zoom', '화면 배율', zooms, '100', function () {
          pick('[data-nszoom]', 'data-nszoom', 100);
          document.body.style.zoom = '';
          document.body.classList.remove('zoom-narrow');
          if (window.__yagobiZoom && hooks.hostMessage) hooks.hostMessage('zoom:100');
        });
        scalar('layout', '표와 카드 간격', {lite:'Lite', yg:'야고비'}, 'yg', function () {
          pick('[data-v6lay]', 'data-v6lay', 'yg');
          document.body.classList.remove('yl');
        });
        ['cb','rm'].forEach(function (key) {
          scalar('a11y.' + key, key === 'cb' ? '색 구분 돕기' : '움직임 줄이기', {0:'끔',1:'켬'}, '0', function () {
            mark('[data-yka11y="' + key + '"]', false);
            document.body.classList.remove('yk-' + key);
          });
        });
      }
      if (g === 'web') {
        scalar('ovmode', '표시 모드', {basic:'기본',minimal:'최소',broadcast:'방송'}, 'broadcast', function () {
          if (hooks.state) hooks.state.ovLimited = null;
          var m = window.YG && window.YG.mods && window.YG.mods.ovmode;
          if (m) m.sync();
        });
        fields('yagobi.overlay', function (obj, add) {
          var toggles = {cap:'비서 자막', pp:'선수 기록 판', gslive:'위쪽 정보창', goal:'골 연출 (GOAL!)', gstrip:'골 순간 띠',
            gsq:'큰 순간만 보기', ck:'오버레이 버튼', strip:'채팅 위 경기 통계', concede:'실점 띠', preko:'킥오프 예고',
            subform:'교체 선수 성적 띠', goalseq:'골 연출 순서', racelive:'다른 경기 순위 알림'};
          // Never re-enable chat via ovckSet (it also edits fan settings). Removing an explicit off
          // is safe only when the legacy source is on. This keeps absent cap inherited as off.
          if (obj.on === false) {
            try {
              var host = JSON.parse(raw('yagobi.fanchat') || '{}');
              if (host && host.ov !== false && host.on !== false)
                record('yagobi.overlay', 'on', '팬 채팅', '끔', '켬', null, function () { mark('[data-stovt="on"]', true); });
              else skip = true;
            } catch (e) { skip = true; }
          }
          Object.keys(toggles).forEach(function (k) {
            var value = ['strip','concede','gsq','cap'].indexOf(k) === -1;
            add(k, toggles[k], {true:'켬',false:'끔'}, value, function () { mark('[data-stovt="' + k + '"]', value); });
          });
          function select(k, label, names, value) {
            add(k, label, names, value, function () {
              pick('[data-stov="' + k + '"]', 'data-v', value);
              if (k === 'when') {
                var hint = ov.querySelector('[data-stwhen]');
                if (hint) hint.textContent = names[value];
              }
            });
          }
          select('hold', '비서 자막 시간', {0:'다음 말까지',7:'7초',15:'15초',30:'30초'}, 15);
          select('when', '창을 띄울 때', {'3d':'하이라이트만',match:'경기 중 계속'}, 'match');
          select('top', '다른 창을 띄웠을 때', {any:'항상 맨 위',game:'게임 볼 때만'}, 'game');
          select('op', '채팅·자막·선수 기록 판 진하기', {1:'유리처럼',70:'70%',86:'86%',100:'100%'}, 100);
        });
      }
      if (g === 'noti') {
        var labels = {match:'경기 뒤 결과',ach:'업적',pack:'카드 팩',walk:'팩 개봉 연출',window:'이적시장 결산',tfpost:'이적 포스터',
          rewind:'시즌 리와인드',review:'시즌 결산',trophy:'트로피',challenge:'챌린지 완료',whatsnew:'패치 노트',bigmatch:'빅매치 특집',
          program:'경기 전 프로그램',lab:'데이터 카드',paper:'신문 · 칼럼',toast:'작은 알림 전체','t-market':'이적 소식 알림',
          't-cards':'카드 알림','t-club':'기자회견 알림','t-fans':'팬 투표 알림'};
        Object.keys(labels).forEach(function (k) { popup(k, labels[k], true); });
        function pm(k, label, names, value) {
          scalar(k, label, names, value, function () { pick('[data-stpm="' + k + '"]','data-v',value); });
        }
        pm('pmquiet', '큰 소식 표시', {quiet:'한 줄만',smart:'팝업으로'}, 'smart');
        pm('pmstyle', '경기 뒤 소식', {box:'같은 크기로',each:'하나씩',sum:'한눈 요약'}, 'sum');
        pm('pmpack', '카드 팩 순서', {first:'팩 먼저',last:'결과 먼저'}, 'last');
        scalar('toastsec', '작은 알림 유지 시간', {0:'안 닫음',3:'3초',5:'5초',7:'7초',10:'10초',30:'30초'}, '30',
          function () { pick('[data-nstsec]', 'data-nstsec', 30); });
        scalar('tempo', '경기 뒤 소식 묶음', {fast:'빠른',normal:'보통',deep:'몰입','':'미선택'}, '',
          function () { pick('[data-sttempo]', 'data-sttempo', ''); });
        scalar('mute', '전체 음소거', {0:'끔',1:'켬'}, '0', function () {
          pick('[data-stsnd3]', 'data-stsnd3', 'on');
          // Reuse the already displayed choices. Querying shop.sndOn can run shop migrations.
          function enabled(k) { return ov.querySelector('[data-stsnd="' + k + '"][data-v="on"].on') ? '켬' : '끔'; }
          var label = '알림 ' + enabled('alert') + ' · 골 ' + enabled('goal');
          var small = ov.querySelector('.st-sound small'), btn = document.getElementById('soundBtn');
          if (small) { small.textContent = label; small.closest('.st-sound').title = label; }
          [].forEach.call(ov.querySelectorAll('[data-stsnd]'), function (el) {
            var row = el.closest('.st-opt');
            if (row) row.classList.remove('st-dim');
          });
          if (btn) {
            btn.title = label + ' · 전체 음소거';
            btn.classList.add('on');
            if (btn.querySelector('span')) btn.querySelector('span').textContent = label;
            if (btn.querySelector('i')) btn.querySelector('i').textContent = '🔊';
          }
        });
      }
      if (g === 'advanced') {
        fields('yagobi.tac.cfg', function (obj, add) {
          var titles = {on:'전술 연구실',ti:'비서의 팀 지침 추천',roles:'선수별 역할 추천',pi:'개인 지침 추천',ab:'역할 이름 줄임말',
            zone:'자리별 약점 지도',pair:'호흡 짝꿍',subs:'교체 플랜',cmp:'전술 비교',move:'움직임 화살표',autoplay:'열 때 자동 재생',
            opp:'다음 상대 맞춤 카드',checks:'비서 체크',meta:'FM 메타 보이기',pool:'스카우팅 풀 후보',youth:'유스 후보',recruit:'비서 추천으로 이어 찾기'};
          Object.keys(titles).forEach(function (k) {
            var value = k === 'ab' || k === 'autoplay' ? 0 : 1;
            add(k, titles[k], {0:'끔',1:'켬'}, value, function () {
              mark('[data-nstac="' + k + '"]', value);
              if (k === 'on') document.documentElement.classList.remove('no-tactic');
            });
          });
          add('fit','자리 적합도',{50:'50 : 50',60:'60 : 40',70:'70 : 30'},60,function () { pick('[data-nstacv="fit"]','data-v',60); });
        });
      }
      return { rows: rows, held: held, skip: skip };
    }


    function persist(group, data, rows) {
      var writes = Object.create(null), done = [];
      rows.forEach(function (r) {
        if (!r.field) { writes[r.key] = null; return; }
        var obj = writes[r.key] || (writes[r.key] = JSON.parse(data.held[r.key]));
        if (r.value === null) delete obj[r.field];
        else obj[r.field] = r.value;
      });
      function store(k, v) {
        if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
      }
      var keys = Object.keys(writes);
      if (rows.some(function (r) { return r.field === 'on' && r.key === 'yagobi.overlay'; }))
        keys = keys.concat(['yagobi.fanchat']);
      var conflict = '설정이 바뀌었습니다. 닫고 다시 확인하세요.';
      try {
        if (!ov.isConnected || group !== api.group() || keys.some(function (k) { return localStorage.getItem(k) !== data.held[k]; })) return conflict;
        Object.keys(writes).forEach(function (k) {
          if (writes[k] !== null) writes[k] = JSON.stringify(writes[k]);
          store(k, writes[k]);
          done.push(k);
        });
      } catch (e) {
        var lost = false;
        done.reverse().forEach(function (k) {
          try {
            if (localStorage.getItem(k) === writes[k]) store(k, data.held[k]);
            else lost = true;
          } catch (err) { lost = true; }
        });
        return lost ? '일부 설정을 되돌리지 못했습니다. 창을 다시 열어 확인하세요.' : '저장할 수 없습니다. 저장 공간을 확인하세요.';
      }
      return '';
    }
    function after(group, rows) {
      // Refresh only the open controls. Reopening settings, dispatching clicks or calling
      // overlayHostTick would run unrelated modules, network reads and preset actions.
      rows.forEach(function (r) { try { r.paint(); } catch (e) { } });
      if (group === 'web') {
        var field = ov.querySelector('[data-stovt="gslive"]');
        if (field) {
          var cfg = JSON.parse(localStorage.getItem('yagobi.overlay') || '{}');
          field.checked = cfg.gslive !== false && cfg.gstrip !== false;
        }
      }
      var updates = group === 'noti' ? ['pmBoxSync','achPopButton','popPaint'] : [];
      updates.concat(['counts']).forEach(function (name) { try { if (hooks[name]) hooks[name](); } catch (e) { } });
      api.refresh();
      ov.dispatchEvent(new CustomEvent('sv2-refresh'));
    }
    function openReset(group) {
      var details = info[group], data;
      if (!details || ov.querySelector('.sv2-resetBox')) return;
      var d = document.createElement('dialog');
      d.className = 'sv2-resetBox';
      d.setAttribute('aria-labelledby','sv2-reset-heading');
      d.innerHTML = '<style>' +
        'dialog.sv2-resetBox{width:min(510px,92vw);max-height:88vh;overflow:auto;border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:4px;padding:0;box-shadow:0 20px 60px #0006;font-size:14px;line-height:1.5}' +
        'dialog.sv2-resetBox::backdrop{background:rgba(0,0,0,.6)}' +
        'dialog.sv2-resetBox header,dialog.sv2-resetBox footer{padding:16px 20px;background:var(--panel);border-bottom:1px solid var(--line)}' +
        'dialog.sv2-resetBox header{display:block}dialog.sv2-resetBox header b{font-size:18px}dialog.sv2-resetBox p{margin:6px 0 0;color:var(--muted);font-size:13px}' +
        'dialog.sv2-resetBox label{display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--line);padding:11px 20px;cursor:pointer}' +
        'dialog.sv2-resetBox label small{margin-left:auto;color:var(--muted);text-align:right;font-size:13px}dialog.sv2-resetBox label b{color:var(--acc-t,var(--acc))}' +
        'dialog.sv2-resetBox input{appearance:auto;accent-color:var(--acc);width:16px;height:16px;flex:none}' +
        'dialog.sv2-resetBox footer{display:flex;align-items:center;justify-content:flex-end;gap:8px;position:sticky;bottom:0;border-top:1px solid var(--line)}' +
        'dialog.sv2-resetBox footer span{margin-right:auto;font-size:13px;color:var(--muted)}dialog.sv2-resetBox button{background:var(--soft);color:var(--ink);border:1px solid var(--line);padding:8px 14px;white-space:nowrap;border-radius:3px;cursor:pointer;font-size:13px}' +
        'dialog.sv2-resetBox button:last-child{background:var(--acc);color:var(--on-acc,#17120a);font-weight:700}dialog.sv2-resetBox button:disabled{opacity:.55;cursor:default}dialog.sv2-resetBox button[hidden]{display:none}' +
        'dialog.sv2-resetBox :focus-visible{outline:2px solid var(--acc);outline-offset:2px}</style>' +
        '<header><b id="sv2-reset-heading"></b><p></p></header><div></div>' +
        '<footer><span role="status"></span><button type="button" autofocus>취소</button><button type="button" data-sv-apply>되돌리기</button></footer>';
      var list = d.querySelector('div'), cancel = d.querySelector('button'), apply = d.querySelector('[data-sv-apply]'), text = d.querySelector('[role="status"]');
      d.querySelector('header b').textContent = details[0] + ' · 권장 설정으로 복원';
      try { data = plan(group); } catch (e) { data = {rows: [], error: true}; }
      d.querySelector('p').textContent = details[1] + (data.skip ? ' 설정이 불명확하거나 연동된 일부 항목은 제외했습니다.' : '');
      function selected() { return data.rows.filter(function (r) { return r.input.checked; }); }
      function count() {
        var n = selected().length;
        apply.disabled = !n;
        text.textContent = data.error ? '저장된 값을 읽을 수 없습니다.' :
          data.rows.length ? '변경할 항목 ' + n + ' / ' + data.rows.length : '이 그룹에서 변경할 값이 없습니다.';
      }
      data.rows.forEach(function (r) {
        var label = document.createElement('label'), field = document.createElement('input'), desc = document.createElement('small'), end = document.createElement('b');
        r.input = field;
        field.type = 'checkbox'; field.checked = true;
        end.textContent = r.after;
        desc.append(r.before + ' → ', end);
        label.append(field, r.label, desc);
        list.appendChild(label);
      });
      if (!data.rows.length) { cancel.textContent = '닫기'; apply.hidden = true; }
      list.addEventListener('change', count);
      count();
      d.addEventListener('keydown', function (e) { e.stopPropagation(); });
      ['click','change','input'].forEach(function (event) { d.addEventListener(event, function (e) { e.stopPropagation(); }); });
      d.addEventListener('close', function () { d.remove(); }, {once:true});
      cancel.onclick = function () { d.close(); };
      apply.onclick = function () {
        var choices = selected();
        if (!choices.length || apply.disabled) return;
        apply.disabled = true;
        var failure = persist(group, data, choices);
        if (failure) {
          text.textContent = failure; cancel.textContent = '닫기'; apply.hidden = true;
          list.removeEventListener('change', count);
          data.rows.forEach(function (r) { r.input.disabled = true; });
          cancel.focus();
          return;
        }
        d.close();
        after(group, choices);
      };
      ov.appendChild(d);
      d.showModal();
    }
    api.root.addEventListener('click', function (e) {
      if (e.target.closest('[data-sv-reset]')) { e.preventDefault(); openReset(api.group()); }
    });
  }

  function installWeight(api){
    const {b}=api;
    for(const d of many(b,'#st-capa,#st-tactic')){
      d.classList.remove('st-flat');d.open=false;
    }
    const s=one(b,'.ns-perfspk');
    if(s){
      const tip=document.createElement('p');
      tip.className='sv-load';
      tip.textContent='실시간 평점과 순위표를 켜면 읽을 기록이 늘어납니다. 아래 수치는 지난 1분의 멈춤 기록이며 FM의 FPS는 제공되지 않습니다.';
      s.before(tip);
    }
    const art=one(b,'[data-nsart]')?.closest('label');
    if(art)art.title='배경 그림을 켜면 화면을 그릴 때 처리할 이미지가 늘어납니다.';
    css(`.sv2 .sv-load{font-size:12px;line-height:1.6;color:var(--sv-m);padding:10px;background:var(--sv-x);border-left:2px solid var(--sv-a)}
      .st-ov .sv2 .sv-body details:not([open]):is(#st-capa,#st-tactic,#st-labf)>.st-fbody{display:none!important}
      .st-ov .sv2 .sv-body :is(#st-capa,#st-tactic,#st-labf)>summary{display:flex;align-items:center;cursor:pointer;padding:12px 4px;gap:8px;min-height:44px}`,'sv2-perf');
  }
  const BASE_STYLE=`
.sv-open.st-ov{display:flex!important;flex-direction:row!important;padding:0!important;align-items:stretch!important;justify-content:center!important}
.sv-open.st-ov .st-box.sv2{translate:none!important;--sv-h:var(--hair,rgba(255,255,255,.1));--sv-f:var(--ink,#ededed);--sv-m:var(--muted,#bababa);--sv-a:var(--acc,#f2b134);--sv-s:clamp(188px,16.2vw,232px);--sv-bg:var(--bg,#121212);--sv-p:var(--panel,#1c1c1c);--sv-x:var(--soft,#242424);width:100%!important;height:100%!important;min-height:0!important;max-width:none!important;max-height:none!important;display:grid!important;grid-template-columns:minmax(0,1fr);grid-template-rows:56px minmax(0,1fr);container-type:inline-size;background:var(--sv-bg);color:var(--sv-f);border:0;border-radius:0;box-shadow:none;padding:0;margin:0;overflow:hidden;text-align:left;font-family:Pretendard,"Malgun Gothic",sans-serif;font-size:14px;line-height:1.48;letter-spacing:-.28px;font-variant-numeric:tabular-nums;word-break:keep-all}
.st-ov .sv2 :is(.sv-away,[hidden],.st-nav,.st-sh,.st-none,.st-hd .cb-kicker){display:none!important}
.st-ov .sv2 :is(button,summary,input,select,a,[tabindex]):focus-visible,.st-ov .sv2 .st-tog:focus-within{outline:2px solid var(--sv-a)!important;outline-offset:-2px}
.st-ov .sv2 .sv-mark{box-shadow:inset 3px 0 var(--sv-a);background:color-mix(in srgb,var(--sv-a) 9%,transparent);scroll-margin:20px}
.sv2 .sv-icon{height:18px;width:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.st-ov .sv2 .st-hd{min-width:0;background:var(--sv-p);color:inherit;display:flex;align-items:center;gap:24px;padding:0 20px 0 0;border-bottom:1px solid var(--sv-h);margin:0}
.st-ov .sv2 .st-hd h2{font-weight:600;font-size:14px;line-height:56px;margin:0;padding-left:20px;width:var(--sv-s);color:var(--sv-m);border-right:1px solid var(--sv-h);flex:none}
.st-ov .sv2 .st-hd h2:before{content:'YAGOBI';font:900 18px Arial;letter-spacing:-.4px;color:var(--sv-a);margin-right:15px}
.st-ov .sv2 .st-hd .st-q{background:var(--sv-bg);display:flex;align-items:center;flex:0 1 480px;min-width:200px;max-width:none;height:35px;margin:0;padding:0 10px;border:1px solid var(--sv-h);border-radius:4px;gap:10px;color:var(--sv-m)}
.st-ov .sv2 .st-q:focus-within{border-color:var(--sv-a)!important}
.st-ov .sv2 .st-q input{background:none;box-shadow:none;border:0;outline:0!important;font-size:13px;min-width:0;padding:0;color:var(--sv-f);flex:1}
.st-ov .sv2 .st-q i{display:flex;position:static;transform:none}.sv2 kbd{font-size:11px;border:1px solid var(--sv-h);padding:2px 5px;border-radius:3px;white-space:nowrap}
.st-ov .sv2 .st-hd .tw-x{position:static;color:var(--sv-f);height:32px;width:32px;padding:0;background:var(--sv-x);border:1px solid var(--sv-h);border-radius:3px;margin:0;flex:none}
.sv2 .sv-club{display:flex;align-items:center;gap:12px;font-weight:700;min-width:0;margin-left:auto;font-size:13px;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.sv2 .sv-club small{padding-left:12px;border-left:1px solid var(--sv-h);font-size:12px;font-weight:400;color:var(--sv-m)}
.st-ov.st-tabs .sv2 .st-body{display:grid;grid-template-columns:var(--sv-s) minmax(0,1fr);grid-template-rows:100%;height:100%;min-height:0;gap:0}
.sv2 .sv-nav{background:var(--bg2,var(--sv-p));padding:20px 12px;display:flex;flex-direction:column;gap:4px;border-right:1px solid var(--sv-h);overflow:auto}
.st-ov .sv2 button:is([data-sv-go],[data-sv-help],.sv-btn),.sv2 .sv-links button,.sv2 .sv-result{background:none;box-shadow:none;transform:none;font:inherit;color:inherit;border:0;text-align:left;display:flex;align-items:center;gap:10px;border-radius:3px;padding:10px 12px;min-width:0;white-space:normal;cursor:pointer}
.st-ov .sv2 .sv-nav button{border-left:2px solid transparent;font-size:14px;font-weight:600;color:var(--sv-m);padding:11px 9px;flex-shrink:0}
.sv2 .sv-nav>button:first-child{margin-bottom:15px}.sv2 .sv-nav button small{font-weight:500;margin-left:auto;font-size:10px;color:inherit;border:1px solid var(--sv-h);padding:0 3px}
.sv2 button[data-sv-help]{margin-top:auto}
.st-ov .sv2 button[aria-current=page]{color:var(--sv-a);background:color-mix(in srgb,var(--sv-a) 11%,transparent);border-color:var(--sv-a)}
.st-ov .sv2 .sv-nav button:hover,.sv2 .sv-links button:hover,.sv2 .sv-result:hover,.st-ov .sv2 button.sv-btn:hover{background:var(--sv-x);color:var(--sv-f)}
.st-ov.st-tabs .sv2 .st-main{display:block;padding:18px clamp(20px,2.3vw,40px) 20px;color:var(--sv-f);width:100%;max-width:1550px;margin:0 auto;overflow:auto;scroll-behavior:auto;background:var(--sv-bg);min-width:0;height:100%}
.sv2 :is(.sv-head,.sv-bar,.sv-links button){display:flex;align-items:center;gap:12px}
.sv2 .sv-head{margin-bottom:15px;justify-content:space-between}
.sv2 .sv-kicker{color:var(--sv-a);letter-spacing:1.6px;font:700 11px Arial;display:flex;align-items:center;gap:8px}
.sv2 .sv-kicker:before{content:'';width:22px;height:2px;background:currentColor}
.st-ov .sv2 .sv-head h2{font:bold 26px/1.3 Pretendard,"Malgun Gothic",sans-serif;color:var(--sv-f);letter-spacing:-1px;margin:6px 0 3px}
.st-ov .sv2 .sv-head p,.st-ov .sv2 .sv-tip,.sv2 .sv-well p{margin:0;font-size:13px;color:var(--sv-m);line-height:1.55}
.st-ov .sv2 button.sv-btn{border:1px solid var(--sv-h);padding:8px 12px;color:var(--sv-f);font-size:12px;flex:none}
.sv2 .sv-body,.sv2 .sv-duo,.sv2 .sv-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
.st-ov .sv2 .sv-well,.st-ov .sv2 button.sv-hero,.sv2 .sv-result{background:var(--sv-p);border:1px solid var(--sv-h);border-radius:4px;overflow:hidden}
.st-ov .sv2 button.sv-hero{display:block;min-width:0;padding:0;width:100%;text-align:left}
.st-ov .sv2 button.sv-hero:hover{border-color:var(--sv-a)}
.sv2 .sv-pitch{width:100%;display:block;max-height:258px;background:#1c2925}
.sv2 .sv-bar{padding:14px 16px;font-size:17px}.sv2 .sv-bar .sv-icon{color:var(--sv-a)}
.sv2 [data-sv-status]{margin-left:auto;font-size:12px;color:var(--sv-m)}
.sv2 .sv-blurb{display:block;position:relative;padding:13px 38px 14px 17px;font-size:13px;color:var(--sv-m);line-height:1.7}
.sv2 .sv-blurb b{display:block;font-size:14px;color:var(--sv-f)}
.sv2 .sv-blurb svg{position:absolute;right:15px;top:42%}
.st-ov .sv2 .sv-home h3{display:block;font-size:16px;margin:18px 0 9px;color:inherit}
.sv2 .sv-links{gap:0}.st-ov .sv2 .sv-links button{border-radius:0;font-size:13px;padding:13px 16px;color:var(--sv-f);height:100%}
.sv2 .sv-links button:nth-child(odd){border-right:1px solid var(--sv-h)}.sv2 .sv-links button:nth-child(n+3){border-top:1px solid var(--sv-h)}
.sv2 .sv-links span{font-size:12px;color:var(--sv-m);margin-left:auto}.sv2 .sv-links svg{width:16px;color:var(--sv-m)}
.st-ov.st-tabs .sv2 .sv-body>.st-sec:not([hidden]),.st-ov.st-tabs .sv2 .sv-body .st-sec>.st-cards{display:contents!important}
.sv2 .sv-body [data-sv-owner],.sv2 .sv-body .st-cg,.sv2 .sv-body .st-grid{min-width:0;max-width:100%}
.st-ov.st-tabs .sv2 .sv-body .st-card:not([hidden]){grid-column:auto;grid-row:auto;display:block;padding:0 16px;background:var(--sv-p);border-radius:4px;border:1px solid var(--sv-h)}
.st-ov .sv2 .sv-body .st-card>h4{display:flex;align-items:center;gap:7px;border-bottom:1px solid var(--sv-h);font-size:15px;line-height:1.4;color:var(--sv-f);padding:12px 0;margin:0;background:none}
.st-ov .sv2 .sv-body .st-card>.st-cg{display:block;padding:0;min-width:0}
.st-ov .sv2 .sv-body .sv-wide,.st-ov .sv2 .sv-body .st-cwide,.st-ov .sv2 .sv-body .st-csk{grid-column:1/-1!important}
.st-ov .sv2 .sv-body .st-card .st-tog,.st-ov .sv2 .sv-body .st-card .st-opt,.st-ov .sv2 .sv-body .st-link{min-width:0;min-height:44px;height:auto;margin:0;padding:10px 0;white-space:normal;overflow-wrap:anywhere;border-bottom:1px solid var(--sv-h);background:none}
.st-ov .sv2 .sv-body .st-card :is(.st-tog,.st-opt,.st-link) :is(small,b){max-height:none;display:block;white-space:normal;overflow:visible;text-overflow:clip;line-height:1.5}
.st-ov .sv2 .sv-body :is(.st-tog,.st-opt,.st-link) small{font-size:12px;color:var(--sv-m)}
.st-ov .sv2 .sv-body :is(.st-tog,.st-opt,.st-link) b{font-size:14px;color:var(--sv-f)}
.st-ov .sv2 .sv-body .st-card .st-opt{display:flex;flex-flow:row wrap!important;gap:8px;align-items:center;justify-content:space-between}
.st-ov .sv2 .sv-body .st-card .st-ol{min-width:0;flex:1 1 170px;text-align:left}
.st-ov .sv2 .sv-body .st-card .seg{max-width:100%;flex-wrap:wrap}
.st-ov .sv2 .sv-body .st-card .st-tog .ns-ic,.st-ov .sv2 .sv-body .st-ex{display:none}
.st-ov .sv2 .sv-body .st-card .st-tog{display:flex;align-items:center;gap:8px;justify-content:space-between}
.st-ov .sv2 .sv-body .st-card .st-tog>span:nth-child(2){flex:auto;min-width:0}
.st-ov .sv2 .sv-body .st-opt[hidden],.st-ov .sv2 .sv-body [hidden],.st-ov .sv2 .sv-body .sv-away{display:none!important}
.st-ov .sv2 .sv-body .sv-infm>h4,.st-ov .sv2 .sv-body .sv-infm #st-infmset>summary{display:none}
.sv2 .sv-layout .sv-well p{padding:14px}
.st-ov.st-tabs .sv2 .st-card.sv-first,.sv2 .sv-layout{order:-2}
.st-ov.st-tabs .sv2 .st-card.st-colay{order:-1}
.st-ov.st-tabs .sv2 .sv-body .sv-first h5{margin:12px 0 2px;font-size:13px;line-height:1.5;color:var(--sv-m)}
.st-ov.st-tabs .sv2 .sv-body .sv-first .st-tog{min-height:58px}
.st-ov .sv2 .sv-body .st-csk{order:2}.sv2 .sv-body #st-about>[data-sv-owner]{order:3}
.st-ov .sv2 .sv-body #st-labf:not([open])>.st-fbody{display:none}
@media(min-width:1640px){.st-ov.st-tabs .sv2 .st-main{padding-top:30px}.sv2 .sv-head{margin-bottom:24px}.sv2 .sv-bar{padding:17px 20px}.st-ov .sv2 .sv-links button{min-height:59px}.sv2 .sv-blurb{padding:18px 40px 18px 20px}}
@media(max-height:680px){.st-ov.st-tabs .sv2 .st-main{padding-top:10px}.sv2 .sv-head{margin-bottom:10px}.sv2 .sv-pitch{max-height:139px}.sv2 .sv-blurb{padding-block:9px}.sv2 .sv-bar{padding-block:9px}.st-ov .sv2 .sv-links button{padding-block:10px}}
@media(max-width:1060px){.st-ov .sv2 .sv-duo,.st-ov .sv2 .sv-links,.st-ov .sv2 .sv-body{grid-template-columns:minmax(0,1fr)}.sv2 .sv-club small{display:none}.st-ov .sv2 .sv-links button{border-top:1px solid var(--sv-h)}}

.sv-open.st-ov .sv2 .st-hd .sv-club{margin-right:98px}
@container (max-width:1100px){
  .st-ov .sv2 .st-hd,.st-ov.st-tabs .sv2 .st-body{--sv-s:174px}
  .st-ov .sv2 .st-hd{gap:12px}.sv2 .sv-club small{display:none}
  .st-ov .sv2 .ovk-desk .ovk-st{grid-template-columns:repeat(4,minmax(0,1fr));height:auto;grid-auto-rows:30px}
}
.st-ov.st-tabs .sv2 .st-hd .st-q input:focus-visible{outline:none!important}
.st-ov .sv2 .sv-body .st-card .st-link :is(span,small){white-space:normal;min-width:0;overflow-wrap:anywhere}
.st-ov.st-tabs .sv2 .sv-body .st-card>.st-cg{display:block!important;width:100%;margin:0;min-width:0}
.st-ov.st-tabs .sv2 .sv-body .st-card .st-tog{width:100%;max-width:100%;box-sizing:border-box}
.st-ov .sv2 .sv-body .st-card .st-tog>span:nth-child(2){flex:1 1 0}
.st-ov.st-tabs .sv2 .sv-body .st-card .st-opt.st-fjhide{display:none!important}
.st-ov .sv2 .sv-body .st-card .seg button{line-height:1.45;min-height:31px;height:auto}
.st-ov .sv2 .sv-body .st-card .st-opt .seg{white-space:normal;max-width:100%}
.st-ov .sv2 .sv-body .st-card .st-tog[hidden]{display:none!important}
.st-ov .sv2 .sv-body .st-card .st-tog small{overflow-wrap:anywhere}
.st-ov .sv2 .sv-head h2:focus{outline:none!important}
.st-ov.st-tabs .sv2 .sv-body .st-card.sv-perf,.st-ov.st-tabs .sv2 .sv-body .st-card.sv-card[data-sv-owner=advanced]{order:-1}
.st-ov.st-tabs .sv2 .sv-body .st-card .st-opt .st-ol{align-self:center;display:block;width:auto;max-width:100%;text-align:left}
.st-ov.st-tabs .sv2 .sv-body .st-card .st-opt .seg,.st-ov.st-tabs .sv2 .sv-body .st-card .st-opt .ns-themes{width:auto;flex:0 1 auto;flex-wrap:wrap}
.st-ov .sv2 .sv-body .st-card .st-opt .seg>button{min-width:36px}
.st-ov .sv2 .sv-body .st-card .st-link small,.st-ov .sv2 .sv-body .st-card .st-link b{line-height:1.55;white-space:normal!important}
.st-ov .sv2 .sv-body .st-card .st-opt .ns-themes button{white-space:normal}
.st-ov .sv2 .sv-body .st-card .st-link{max-width:100%;box-sizing:border-box}
.st-ov.st-tabs .sv2 .sv-body .st-card .st-opt .st-ol small{display:block!important}
.st-ov.st-tabs .sv2 .sv-body .st-card .st-opt .st-ol:first-child:last-child{flex:1}
.st-ov.st-tabs .sv2 .sv-body .st-card .st-tog .ns-sw{min-width:42px;flex:none}
.st-ov .sv2 .st-card .st-link>span:nth-child(2){flex:1 1 0;min-width:0}
.st-ov.st-tabs .sv2 .sv-nav button{gap:7px;white-space:nowrap;letter-spacing:-.5px}
.sv2 .sv-nav button small{white-space:nowrap;flex:none}
.st-ov.st-tabs .sv2 .sv-body[data-id]>.st-sec{min-width:0}
.st-ov.st-tabs .sv2[data-sv-page=advanced] .sv-body .st-card.sv-perf,.st-ov.st-tabs .sv2[data-sv-page=advanced] .sv-body .st-card.sv-card[data-sv-owner=advanced]{order:-10!important;grid-column:span 1!important}
.st-ov.st-tabs .sv2 .sv-body .st-card:has(#st-tactic)>h4{display:none}
.st-ov.st-tabs .sv2 .sv-body .st-card .om-map .om-b{font-size:11px}
.st-ov.st-tabs .sv2 .sv-body #st-about .st-link small{white-space:normal!important;overflow-wrap:anywhere;max-width:100%;text-overflow:clip}
.st-ov.st-tabs .sv2 .sv-body #st-about .st-link>span:nth-child(2){min-width:0;flex:1}
.st-ov.st-tabs .sv2 :is(.sv-kicker,.sv-nav button small,.sv-club small,kbd,button.sv-btn),
.st-ov.st-tabs .sv2[data-sv-page=screen] .sv-body :is(small,.st-fi,summary b,.seg button,.usk-mh,.usk-msg,.usk-now,.usk-seg button,.usk-act button,.st-skbtn,.ns-fmsg){font-size:clamp(13px,.72vw,14px)!important}
.st-ov.st-tabs .sv2 .sv-kicker,.st-ov.st-tabs .sv2 .sv-nav button[aria-current=page]{color:var(--sv-f)!important}
.st-ov .sv2 #uiskPick .usk-pv{min-height:54px}
.st-ov .sv2 #uiskPick .usk-mc.pt .usk-card{background:#30213d!important}
.st-ov .sv2 #uiskPick .usk-mc.pt .usk-card :is(b,small,.usk-t,.usk-by,em){color:#fff1cd!important}
.st-ov .sv2 #uiskPick .usk-big{height:auto;min-height:250px}
.st-ov .sv2 #uiskPick .ub-body{height:auto;min-height:220px}
.st-ov .sv2 #uiskPick .ub-side{width:92px}
.st-ov .sv2 #uiskPick .usk-big :is(.ub-side span,small,.ub-pill,.ub-top b,.ub-btn,.ub-ph b),.st-ov .sv2 #uiskPick .usk-big{font-size:13px!important}
.st-ov .sv2 #uiskPick .ub-time{color:var(--i)!important}
.st-ov .sv2 .ns-fcustom{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.st-ov .sv2 .ns-fcustom input{flex:1 1 180px;min-width:0}
.st-ov .sv2 .sv-fallback{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,260px));gap:10px;padding:12px 0 18px}
.st-ov .sv2 .sv-fallback .sv-btn{padding:14px;text-align:left;background:var(--sv-x);font-size:14px}
.st-ov.st-tabs .sv2 :is(.sv-find small,.sv-total,.sv-reason,.sv-links span,[data-sv-status],.sv-load,.svl-note,.svl-foot button,.svl-head span,.st-note,.st-ai),
.st-ov.st-tabs .sv2 .sv-body .st-card :is(.st-opt small,.st-tog small,.st-link small,.st-fi,.seg button,.st-tip li,.st-tip small,.st-acts button,summary b){font-size:13px!important}
.st-ov.st-tabs .sv2 .sv-deck button[aria-pressed=true]{background:var(--sv-x)!important;color:var(--sv-f)!important;box-shadow:inset 0 -3px var(--sv-a);border-color:var(--sv-a)}
.st-ov.st-tabs .sv2 .sv-body :is([data-stwhen],.st-ovgh button,.om-r button.on,.ovk-dt[aria-expanded=true]){background:var(--sv-x)!important;color:var(--sv-f)!important;box-shadow:inset 0 -2px var(--sv-a)}
.st-ov.st-tabs .sv2 .sv-body :is(summary small,summary b,summary .st-fi,.st-ovgh,.st-ovgh button,.om-ch button,.om-off,.om-r em,.st-labf small,.ifs-state b){font-size:13px!important}
.st-ov.st-tabs .sv2 .sv-body :is(.sv-reason,.st-warn,.om-r em,.om-r button.on,.om-off,.st-tip small,.ifs-state b,.st-gsx small){color:var(--sv-f)!important;font-weight:700}
@media(min-width:1061px){
.st-ov.st-tabs .sv2[data-sv-page=advanced] .sv-body:has(.sv-perf #st-perf:not([hidden])):not(:has(:is(#st-tactic,#st-labf)[open])){grid-template-rows:min-content min-content 1fr}
.st-ov.st-tabs .sv2[data-sv-page=advanced] .sv-body:has(.sv-perf #st-perf:not([hidden])):not(:has(:is(#st-tactic,#st-labf)[open])) .sv-perf{grid-column:1!important;grid-row:1/span 3!important}
.st-ov.st-tabs .sv2[data-sv-page=advanced] .sv-body:has(.sv-perf #st-perf:not([hidden])):not(:has(:is(#st-tactic,#st-labf)[open])) .st-ctac{grid-area:1/2!important}
.st-ov.st-tabs .sv2[data-sv-page=advanced] .sv-body:has(.sv-perf #st-perf:not([hidden])):not(:has(:is(#st-tactic,#st-labf)[open])) .sv-card[data-sv-owner=advanced]{grid-area:2/2!important}
.st-ov.st-tabs .sv2[data-sv-page=advanced] .sv-body:has(.sv-perf #st-perf:not([hidden])):not(:has(:is(#st-tactic,#st-labf)[open])) #st-labf{grid-area:3/2!important}
}
.st-ov.st-tabs .sv2 .sv-body .st-card:has(.st-omf[open]){grid-column:1/-1!important}
.st-ov .sv2 .st-omw .om-z:first-child{justify-content:flex-start}
.st-ov .sv2 .st-omw :is(.om-z.soft,.om-gs){align-items:flex-start}
.st-ov .sv2 .st-omw .om-goal span{color:white}
@container (min-width:790px){.st-ov .sv2 .st-omw .om-g{grid-template-columns:minmax(0,min(58%,590px)) minmax(0,1fr)}}
.st-ov .sv2 .st-omw .om-z.soft span{max-width:100%;white-space:normal;word-break:keep-all;overflow-wrap:anywhere}
.st-ov.st-tabs .sv2 .st-omw :is(.om-h small,.om-h button,.om-b span,.om-r b,.om-ch button,.om-ch i,.om-r .primary){font-size:13px!important}
.st-ov.st-tabs .sv2 #st-infmset :is(small,.ifs-state button,.ifs-ck,.ifs-pref small,.ifs-set,.ifs-look,.ifs-look span,.ifs-set span,.ifs-perf-data,.ifp-play,.ifp-foot span){font-size:13px!important}
.st-ov .sv2 .ns-fmsg:not(:empty){flex:1 0 100%;white-space:normal;overflow-wrap:anywhere}
`;
})();
