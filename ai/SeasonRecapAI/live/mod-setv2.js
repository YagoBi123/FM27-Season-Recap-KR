/* Settings workspace. Loaded after stprefs has made the original, delegated controls. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || !Y.mods || Y.mods.setv2) return;
  const one = (n, s) => n.querySelector(s);
  const many = (n, s) => Array.from(n.querySelectorAll(s));
  const meta = {
    home: ['설정 홈', 'SETTINGS', '경기 화면에 띄우는 것은 오버레이 설정 창 하나에서 바꿔요.'],
    basic: ['기본', 'GENERAL', '앱 시작과 업데이트, 경기 화면, 결산과 기록을 관리해요.'],
    screen: ['화면', 'DISPLAY', '테마와 화면 배율을 고르고 글꼴과 색상 표시를 조정해요.'],
    web: ['오버레이', 'OVERLAY', '모양, 켜고 끄기, 시간과 자리는 오버레이 설정 창에서 그림을 보며 바꿔요.'],
    fm: ['FM 안 세부 설정', 'OVERLAY　/　IN-GAME', '선수 기록 칸 순서, 창 동작, 성능 부담처럼 가끔 만지는 것들이에요.'],
    noti: ['알림 · 소리', 'NOTIFICATIONS', '큰 팝업과 오른쪽 아래 작은 알림을 따로 고릅니다.'],
    ai: ['AI', 'AI SETTINGS', '연결할 AI와 자동으로 작성할 글의 범위를 따로 고릅니다.'],
    advanced: ['고급', 'ADVANCED', '성능, 세부 표시와 실험 기능이에요. 필요한 항목만 펼쳐 보세요.']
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
      (fm?'<rect x="2" y="2" width="486" height="160" fill="none" stroke="#eab146" stroke-width="2"/><rect x="14" y="130" width="462" height="23" fill="#151918"/><text x="23" y="146" fill="#d5dfd7" font-size="11">FM 선수 줄</text><path d="M106 141h348" stroke="#435749" stroke-width="11" stroke-dasharray="26 6"/>'+marker(365,16,'경기 기록')+marker(245,16,'정보판')+marker(245,56,'비서 말')+marker(365,88,'팬 채팅')+marker(14,40,'득점 카드'):marker(367,114,'팬 채팅'))+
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
    const upd=card('look','basic','업데이트',[container(Q('[data-nsauto]')),container(Q('[data-nshot]')),container(Q('[data-nsback]'))]);
    if(upd.isConnected)Q('[data-nskey="autogame"]')?.closest('.st-card')?.classList.add('sv-tall');   // the short update card and FM과 같이 stack beside it, no hole between them
    card('look','noti','소리',[sound,Q('[data-stsnd]')?.closest('details')]);
    const extra=card('look','screen','글꼴과 접근성',[font?.closest('details')]);
    if(font?.closest('details'))font.closest('details').open=true;
    const sounds=Q('[data-stsnd]')?.closest('details');if(sounds)sounds.open=true;
    const empty=Q('#st-look .st-cards');
    many(empty,'.st-cg').forEach(g=>{if(!g.childElementCount)g.parentNode.remove()});
    // Layout and accessibility rows may arrive in a microtask on a cached open.
    if (Q('#v6layrow') && !section(Q('#v6layrow'))) Q('.st-cscr .st-cg').appendChild(Q('#v6layrow'));
    if (Q('#v6posrow') && !section(Q('#v6posrow'))) Q('.st-cscr .st-cg').appendChild(Q('#v6posrow'));
    const fold=Q('#st-infmset');
    if (fold) {
      const f=mark(fold.closest('.st-card'),'fm',true);
      f.classList.add('sv-infm');
      fold.classList.add('st-flat');
      one(fold,'summary small').textContent='표시 항목 · 위치 · 크기';
    }
    // ov-studio-v1: one window for everything over the match. The rows that are in it too stay here folded (search and 추천값 still find them).
    const quick = Q('.st-cck');
    if (quick) {
      quick.classList.add('sv-first','sv-wide');
      const d=document.createElement('details'),g=one(quick,'.st-cg');d.className='sv-same';d.innerHTML='<summary>팬 채팅만 여기서 바꾸기</summary>';
      one(quick,'h4').textContent='경기 화면에 띄우는 것';
      const b=document.createElement('div');b.className='sv-ovs';
      b.innerHTML='<button type="button" data-sv-ovs>'+icon('web')+'오버레이 설정 열기</button><p>팬 채팅, 정보판, 비서 말, 골 장면을 그림에서 눌러 바꿔요.</p><button type="button" class="sv-ovs2" data-sv-go="fm">FM 안 세부 설정 ›</button>';
      g.replaceWith(b,d);d.appendChild(g);
      ['op','when'].forEach(n=>{const x=container(Q('[data-stov="'+n+'"]'));if(x)g.appendChild(x)});
    }
    mark(Q('#st-perf')?.closest('.st-card'),'advanced')?.classList.add('sv-perf');
    card('feat','ai','연결과 사용량',[Q('[data-aisetup]')],true);
    const act=Q('[data-nstac="on"]');
    card('feat','advanced','전술과 평점',[container(act),container(Q('[data-nsysm]')),Q('#st-capa')]);
    mark(Q('.st-ctac'),'advanced',true);
    const lab=Q('#st-labf');
    if(lab){lab.classList.remove('st-flat');lab.open=false;mark(lab,'advanced',true)}
    many(Q('#st-about'),':scope > :not(.st-sh)').forEach(n=>mark(n,n.id==='st-advanced'?'advanced':'basic',true));
    // Any later/unrecognised card stays visible in its old category.
    many(ov,'.st-sec').forEach(s=>{
      const g=legacy[s.dataset.stsec]||'basic';
      many(s,':scope > :not(.st-sh,.st-cards),:scope > .st-cards > *').forEach(n=>{if(!n.dataset.svOwner)mark(n,g)});
    });
    if(extra.isConnected && !Q('.st-lookx'))extra.classList.add('sv-wide');
  }
  function mount(ov, hooks, goSec, query) {
    if (!ov.isConnected || ov.__sv || !ov.classList.contains('st-tabs')) return;
    const root=one(ov,'.st-box'),main=one(root,'.st-main'),q=one(root,'.st-q input'),esc=hooks.esc;
    const data=hooks.state.data||{};
    const basic=()=>ov.dataset.sv2Ai==='0' || data.ai?.edition===false || /기본/.test(hooks.state.upd?.edition||'');
    css(BASE_STYLE,'sv2-style');
    arrange(ov);
    const nav=document.createElement('nav');nav.className='sv-nav';nav.setAttribute('aria-label','설정 메뉴');
    nav.innerHTML=Object.keys(meta).filter(k=>k!=='fm').map(k=>'<button type="button" data-sv-go="'+k+'">'+icon(k)+meta[k][0]+'</button>').join('')+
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
    title.innerHTML='<div><div class="sv-kicker"></div><h2 tabindex="-1"></h2><p></p></div><button class="sv-btn" data-sv-reset hidden>'+icon('reset')+'추천값으로 되돌리기</button>';
    const home=document.createElement('div');home.className='sv-home';
    const hero=(k,tag,desc)=>'<button type="button" data-sv-ovs class="sv-well sv-hero"><span class="sv-bar">'+icon(k)+'<strong>'+meta[k][0]+'</strong><span data-sv-status="'+k+'"></span></span>'+'<span class="sv-pics">'+pitch(true)+'</span>'+'<span class="sv-blurb"><b>'+tag+'</b>'+desc+icon('arrow')+'</span></button>';
    home.innerHTML=hero('web','경기 화면에 띄우는 것을 한 창에서 바꿔요.','팬 채팅, 정보판, 비서 말, 골 장면을 그림에서 눌러 바꿔요.')+'<h3>자주 찾는 설정</h3><div class="sv-well sv-links"></div>';
    main.prepend(title,home);
    const api={ov,root,main,b,nav,q,home,title,icon,esc,hooks,basic,group:()=>current,go,jump,refresh,openResult:null};
    let current='home';
    function shortcuts() {
      const opts=[
        ['screen','font','화면 배율','[data-nszoom]',one(root,'[data-nszoom].on')?.textContent],
        ['noti','noti','경기 뒤 팝업','#st-pops','알림별로 보기'],
        ['screen','screen','화면 테마','#uiskPick','테마 선택'],
        ['basic','reset','자동 업데이트','[data-nsauto]',hooks.autoUpdOn()?'켬':'끔'],
        ['fm','cap','선수 기록 칸 · 창 동작','#st-infmset','FM 안 세부 설정'],
        ['ai','ai','AI 연결','[data-aisetup]','연결과 사용량'],
        ['basic','basic','FM과 앱 실행','[data-nsfm]','기본'],
        ['basic','right','단축키','[data-stkeys]','조정과 숨김'],
        ['screen','screen','글꼴','[data-nsfont]','접근성']
      ].filter(o=>one(root,o[3]) && !(o[0]==='ai'&&basic())).slice(0,6);
      const list=one(home,'.sv-links');
      list.innerHTML=opts.map(o=>'<button type="button">'+icon(o[1])+'<b>'+o[2]+'</b><span>'+esc(o[4]||'열기')+'</span>'+icon('right')+'</button>').join('');
      many(list,'button').forEach((btn,i)=>btn.onclick=()=>jump(opts[i][3],opts[i][0]));
      one(home,'[data-sv-status="web"]').textContent=one(root,'[data-stovt="on"]')?.checked?'팬 채팅 켬':'팬 채팅 끔';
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
      if(!Object.hasOwn(meta,k)||k==='ai'&&basic())k='home';
      current=k;ov.classList.remove('sv-legacy');
      many(root,'.sv-mark').forEach(n=>n.classList.remove('sv-mark'));
      if(api.hideResults)api.hideResults();
      if(q.value){q.value='';hooks.filter()}
      one(title,'h2').textContent=meta[k][0];one(title,'p').textContent=meta[k][2];one(title,'.sv-kicker').textContent=meta[k][1];
      home.hidden=k!=='home'; b.hidden=!home.hidden;
      root.dataset.svPage=k;
      many(nav,'[data-sv-go]').forEach(x=>x.setAttribute('aria-current',x.dataset.svGo===(k==='fm'?'web':k)?'page':'false'));
      many(b,'[data-sv-owner]').forEach(x=>x.classList.toggle('sv-away',x.dataset.svOwner!==k));
      const fold=one(root,'#st-infmset');
      if(fold)fold.open=k==='fm';
      if(api.onGroup)api.onGroup(k);
      refresh(); main.scrollTop=0;
      if(focus)one(title,'h2').focus({preventScroll:true});
    }
    function jump(s,g) {
      const target=typeof s==='string'?one(root,s):s;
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
      if(t)go(t.dataset.svGo,true);
      if(e.target.closest('[data-sv-ovs]')){one(root,'.tw-x').click();Y.loadMod('ovck',()=>Y.mods.ovck.toggleMc());}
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
    installNames(api);
    installAI(api);
    installReset(api);
    installWeight(api);
    api.onGroup = k => { one(title,'[data-sv-reset]').hidden=k==='home'; };
    const name=typeof goSec==='string'&&Object.hasOwn(legacy,goSec)?goSec:'';
    go(legacy[name]||'home');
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
    if(items.length>1)one(first,'h4').appendChild(summary);
    css(`.st-ov .sv2 .sv-body .st-card>.st-cg>.st-link{width:100%;box-sizing:border-box}.st-ov .sv2 .sv-body .st-card>.st-cg>.st-link>em{margin-left:auto}
      .st-ov .sv2 .sv-body .st-card[data-sv-owner=web] .st-link{grid-template-columns:minmax(0,1fr) 14px}.st-ov .sv2 .sv-body .st-card[data-sv-owner=web] .st-link>.ns-ic{display:none}
      .sv2 .sv-total{margin-left:auto;font-size:12px;font-weight:600;color:var(--sv-m)}
      .sv2 .sv-reason{font-weight:600;font-size:12px;line-height:1.5;color:var(--sv-a)}
      .sv2 .st-tog small .ns-igkey{display:inline!important;font:inherit!important}`,'sv2-state');
    const ig=one(root,'[data-nsig]')?.closest('label');
    if(ig){
      const k=one(ig,'.ns-igkey'),s=one(ig,'small');
      if(s&&k)s.replaceChildren('끄면 경기 중 그래픽과 결산 창이 함께 사라집니다. 결산 열기　',k);
    }
    function render(){
      if(!root.isConnected)return;
      summary.textContent='선택 '+items.filter(n=>n.checked).length+' / '+items.length;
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
      .st-ov .sv2 .sv-result:hover{background:var(--sv-x)}.st-ov .sv2 button.sv-btn.sv-back{margin-bottom:14px;position:sticky;top:0;z-index:4;background:var(--sv-p);max-width:100%;overflow:hidden;text-overflow:ellipsis}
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
      const says=window.YG.find?.words||{};
      const rows=[],seen=new Set();
      const add=(g,name,keys,t,desc,id,inner)=>{
        const k=g+'|'+norm(id||name);
        if(seen.has(k)||!meta[g]||!name||g==='ai'&&api.basic())return;
        seen.add(k);rows.push({g,name,t,desc,id,inner,words:norm(name+' '+keys+' '+meta[g][0]+' '+(says[name]||says[caption(t.dataset.stfull)]||''))});
      };
      for(const n of many(b,'[data-sttxt]')){
        const own=section(n);
        if(!own||n.closest('#st-infmset')||n.closest('[hidden]')&&n.closest('[hidden]')!==b)continue;
        const g=own.dataset.svOwner,raw=n.dataset.sttxt.replace(/<[^>]*>/g,' ');
        if(api.basic()&&(n.matches('[data-aisetup]')||n.querySelector('[data-aisetup]')))continue;
        let name=caption(n.dataset.svName||n.dataset.stfull||one(n,'b')?.textContent);
        let more='';
        if(n.matches('[data-aisetup]')){name=n.dataset.svName||'AI 설정';more=one(own,'[data-sv-ai]')?'AI 설정 연결 모델 키 삭제':'연결 모델 사용량 한도 비용 강도 자동 작성 범위 요금제 메모 키 삭제'}
        if(n.matches('[data-stkeys]'))more='위치 조정 고정 숨기기 잠금';
        if(one(n,'[data-nswn]')||n.matches('[data-nswn]'))more='업데이트 기록';
        if(one(n,'.ns-perfspk'))name='멈춤 원인과 작업별 시간';
        if(!name)name=caption(raw).split(' ').slice(0,3).join(' ');
        const group=caption(one(own,'h4')?.firstChild?.textContent||'').replace(/[\p{Extended_Pictographic}\uFE0F]/gu,'').trim();
        const moment=n.closest('[data-sv-moment]')?.dataset.svMoment;
        add(g,name,raw+' '+more+' '+(moment||''),n,moment||group||meta[g][0]);
      }
      for(const [s,name,keys] of [
        ['[data-stmove]','직접 옮기기','실제 창 위치 조정 잠금 크기 이동'],
      ]){
        const el=one(b,s);if(el&&!el.closest('[hidden]:not(.sv-body)'))add('web',name,keys,el,'화면 배치');
      }
      const fold=one(b,'#st-infmset');
      if(fold){
        // Route descriptors only. Do not fetch configuration, expand a panel or start polling to index it.
        const groups=[
          ['경기 중',{
            board:'정보판 (가운데 위)|정보창 순위 흐름 다른 경기 골 이야기 카드 넘김 고정 골 순간 띠 퇴장 큰 순간만 보기',
            info:'경기 기록 (오른쪽 위)|경기기록 xG 점유율 슈팅 유효 슛',
            cap:'비서 자막|비서자막 FM 안 비서 자리 정보판 아래 채팅 안 따로 긴급 cap.where',
            pp:'선수 기록 판|열 순서 자리 체력 평점 포지션 pp cols'
          }],
          ['골 · 큰 순간',{
            goal:'골 연출 (GOAL!)|골 GOAL 띠 득점 띠 득점 연출',scorer:'득점자 카드|골 넣은 선수',
            subcard:'교체 카드',pktrack:'승부차기'
          }],
          ['경기 전 · 알림 · 결산',{
            mcard:'경기 카드|킥오프',notice:'짧은 알림',recap:'결산 최근 경기|결산에 최근 경기 표시'
          }],
          ['표시 조건과 공통 설정',{
            master:'FM 안에 표시|그리기 전체',quick:'빠른 설정 패널',
            common:'고급 설정|얇게 hover fmmodal',
            looks:'중계 세트와 개별 장착|색 테마'
          }]
        ];
        const special={master:'[data-ifs-master]',quick:'[data-ifs="ui"][data-v="quick"]',bottom:'[data-ifs="ui"][data-v="bottom"]',
          common:'[data-ifs-fold="common"] summary',looks:'[data-ifs-fold="looks"] summary'};
        for(const [title,targets] of groups){
          for(const [id,words] of Object.entries(targets)){
            const desc=title;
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
        if(x.id==='cap')return '정보판 아래 · 채팅 안 · 따로';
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
        (results.length?'결과를 누르면 그 설정으로 이동해요. Esc로 목록에 돌아옵니다.':'다른 이름으로 찾아보세요. 이 PC에서 쓸 수 있는 설정만 표시해요.')+
        '</small><div class="sv-locs">'+groups.map(g=>'<button type="button" aria-pressed="'+(g===location)+'">'+(g?meta[g][0]:'전체')+'　'+(g?results.filter(x=>x.g===g).length:results.length)+'</button>').join('')+
        '</div><div class="sv-well">'+filtered.map(x=>'<button type="button" class="sv-result" data-sv-at="'+x.g+'"><span>'+icon(x.g)+meta[x.g][0]+'</span><b>'+esc(x.name)+'</b><small>'+esc(effect(x))+'</small>'+icon('right')+'</button>').join('')+'</div>';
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
    rename('data-nstheme','앱 바탕색',window.YG && window.YG.ownUi && window.YG.ownUi() ? '지금 테마는 화면 색이 하나예요.' : '밝은 화면과 어두운 화면 중 고릅니다. 테마마다 색이 다릅니다.');
    rename('data-nszoom','화면 배율','글자와 버튼을 함께 키웁니다. 자동은 창 크기에 맞춥니다.');
    rename('data-nsclub','구단 색 강조','버튼과 선택 표시 등에 구단 색을 씁니다.');
    rename('data-nshot','FM 실행 중 업데이트 적용','경기 중이면 끝날 때까지 기다립니다. 끄면 FM을 다시 켤 때 적용해요.');
    rename('data-nsig','FM 안 결산과 경기 표시 허용');
    rename('data-nscapa','현재·잠재 능력 공개 범위','기본은 다 끄기예요. 선수단과 이적시장 표시만 바뀌며 추천과 점수에는 쓰지 않아요.');
    rename('data-lightguard','끊길 때 효과 줄이기','끊김이 감지되면 잠시 화면 효과를 줄이에요.');
    rename('data-nsperf','경기 중 읽는 양','자주 갱신할수록 경기 중 처리할 기록이 늘어나요.');
    rename('data-stovt="on"','팬 채팅','경기 중 팬 반응을 야고비 창에 띄워요.');
    rename('data-stov="op"','채팅창 진하기','채팅창 배경의 진하기를 고릅니다.');
    rename('data-stov="when"','채팅창을 띄울 때','경기 전체 또는 3D 장면에만 표시해요.');
    for(const btn of many(b,'[data-stmove]')){
      if(btn.classList.contains('st-link'))continue;
      btn.textContent='직접 옮기기';
      btn.title='FM 위 팬 채팅을 끌어서 옮겨요.';
    }
    rename('data-sttempo','경기 뒤 소식 묶음 선택','큰 알림 13종을 함께 고릅니다. 이적 포스터와 패치 노트는 유지해요.');
    rename('data-stpop','큰 알림 한 번에 고르기','큰 알림 15종과 한 줄 표시 방식을 함께 바꿉니다.');
    rename('data-nskey="program"','경기 전 프로그램','킥오프 전에 미리 볼 경기 소식을 팝업으로 띄웁니다.');
    rename('data-nskey="match"','경기 뒤 결과','경기가 끝난 뒤 결과를 팝업으로 띄웁니다.');
    rename('data-nskey="toast"','작은 알림 전체','오른쪽 아래에 뜨는 짧은 알림만 함께 켜거나 끕니다.');
    rename('data-nstsec','작은 알림 유지 시간','오른쪽 아래 소식이 사라질 때까지의 시간이에요.');
    rename('data-nskey="htpop"','하프타임 리포트','전반이 끝나면 경기 기록과 체력을 한 장에 보여 줘요.');
    rename('data-nskey="ftpop"','경기 종료 리포트','경기가 끝나면 결과와 기록, 순위를 한 장에 보여 줘요.');
    rename('data-nskey="autogame"','경기 시작 시 경기 화면 열기','킥오프 때 매치센터로 이동해요. 보고 있는 화면이 있으면 기다립니다.');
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
      ['usage','자동 작성 · 사용량','AI 강도 요금제 토큰 한도 예상 비용 기록','기능별 허용은 공통이에요. 이 커리어의 자동 작성 범위와 비용을 확인해요.'],
      ['notes','공통 이야기 메모','메모 배경 세계관 내 설정 전송','여러 커리어에서 함께 씁니다. 작성한 내용은 AI에 보낼 수 있어요.']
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
    group.insertAdjacentHTML('beforeend','<div class="sv-ai-info"><h3>요청이 나가는 때</h3><p>모델이나 작성 범위를 둘러보는 동안에는 글을 생성하지 않아요.</p><p>AI를 열면 모델 목록을 한 번 불러오고(무료), 연결 시험은 제공사에 접속해요. 연결 시험에는 비용이 들 수 있어요.</p><p>키 삭제와 사용량 기록 삭제는 따로 진행해요.</p></div>');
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
      basic: ['기본', '경기 화면과 세이브 안내만 바꿉니다. 설치·연결·단축키·창 위치와 경기 조작은 유지해요.'],
      screen: ['화면', '배율·표 간격·접근성만 바꿉니다. 테마와 꾸미기는 그대로 둬요.'],
      web: ['팬 채팅', '표시와 시간만 바꿉니다. 창 배치·장착품·채팅 참여와 예측은 유지해요.'],
      fm: ['FM 안 그래픽', 'FM 안 설정과 위치 파일은 보호해요. 바꾸려면 그 항목에서 직접 선택하세요.'],
      noti: ['알림 · 소리', '앱 알림과 전체 음소거만 바꿉니다. 소리 장착·구매·기록과 FM 안 알림은 유지해요.'],
      ai: ['AI', '연결 정보·한도·기록은 보호해요. 작성 범위는 요청이 늘 수 있어 직접 선택해야 해요.'],
      advanced: ['고급', '전술 화면의 표시와 계산만 바꿉니다. AI·FM 설정·자동 진행·실험 기능은 유지해요.']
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
        popup('space', '공간 싸움', true);
        popup('gshot', '골 순간 사진', true);
        popup('gcpass', '패스 순간 연출', true);
        scalar('linkoffer', '같은 커리어의 다른 세이브 안내', {0:'끔',1:'켬'}, '1', function () { mark('[data-stlkoffer]', true); });
      }
      if (g === 'screen') {
        var zooms = {auto:'자동'};
        for (var z = 50; z <= 150; z++) zooms[z] = z + '%';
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
        scalar('menupos', '메뉴 자리', {top:'위쪽', left:'왼쪽'}, 'top', function () {
          pick('[data-v6pos]', 'data-v6pos', 'top');
          setTimeout(function () { window.YG.menuRedo?.(); }, 0);
        });
        ['cb','rm'].forEach(function (key) {
          scalar('a11y.' + key, key === 'cb' ? '색 구분 돕기' : '움직임 줄이기', {0:'끔',1:'켬'}, '0', function () {
            mark('[data-yka11y="' + key + '"]', false);
            document.body.classList.remove('yk-' + key);
          });
        });
      }
      if (g === 'web') {
        fields('yagobi.overlay', function (obj, add) {
          var toggles = {ck:'오버레이 버튼'};
          // Never re-enable chat via ovckSet (it also edits fan settings). Removing an explicit off
          // is safe only when the legacy source is on.
          if (Y.fresh7?.()) {
            raw('yagobi.fanchat'); // persist checks both keys before changing overlay.on.
            add('on', '팬 채팅 자동 열기', {true:'켬',false:'끔'}, false, function () { mark('[data-stovt="on"]', Y.ovck?.is('on')); });
          } else if (obj.on === false) {
            try {
              var host = JSON.parse(raw('yagobi.fanchat') || '{}');
              if (host && host.ov !== false && host.on !== false)
                record('yagobi.overlay', 'on', '팬 채팅', '끔', '켬', null, function () { mark('[data-stovt="on"]', true); });
              else skip = true;
            } catch (e) { skip = true; }
          }
          Object.keys(toggles).forEach(function (k) {
            var value = true;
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
          select('when', '창을 띄울 때', {'3d':'하이라이트만',match:'경기 중 계속'}, 'match');
          select('top', '다른 창을 띄웠을 때', {any:'항상 맨 위',game:'게임 볼 때만'}, 'game');
          select('op', '채팅창 진하기', {1:'유리처럼',70:'70%',86:'86%',100:'100%'}, 100);
        });
      }
      if (g === 'noti') {
        var labels = {match:'경기 뒤 결과',ach:'업적',pack:'카드 팩',walk:'팩 개봉 연출',window:'이적시장 결산',tfpost:'이적 포스터',
          rewind:'시즌 리와인드',review:'시즌 결산',trophy:'트로피',challenge:'챌린지 완료',whatsnew:'패치 노트',bigmatch:'빅매치 특집',
          program:'경기 전 프로그램',lab:'데이터 카드',paper:'신문 · 칼럼',toast:'작은 알림 전체','t-market':'이적 소식 알림',
          't-cards':'카드 알림','t-club':'기자회견 알림','t-fans':'팬 투표 알림'};
        if (Y.fresh7?.()) {
          delete labels.paper;
          popup('paper', '도착 알림 따로 받기', false);
          popup('round', '라운드 요약 따로 보기', false);
        }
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
      var conflict = '설정이 바뀌었어요. 닫고 다시 확인하세요.';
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
        return lost ? '일부 설정을 되돌리지 못했어요. 창을 다시 열어 확인하세요.' : '저장할 수 없어요. 저장 공간을 확인하세요.';
      }
      return '';
    }
    function after(group, rows) {
      // Refresh only the open controls. Reopening settings, dispatching clicks or calling
      // overlayHostTick would run unrelated modules, network reads and preset actions.
      rows.forEach(function (r) { try { r.paint(); } catch (e) { } });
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
        'dialog.sv2-resetBox footer span{margin-right:auto;font-size:12px;color:var(--muted)}dialog.sv2-resetBox button{background:var(--soft);color:var(--ink);border:1px solid var(--line);padding:8px 14px;white-space:nowrap;border-radius:3px;cursor:pointer;font-size:13px}' +
        'dialog.sv2-resetBox button:last-child{background:var(--acc);color:var(--on-acc,#17120a);font-weight:700}dialog.sv2-resetBox button:disabled{opacity:.55;cursor:default}dialog.sv2-resetBox button[hidden]{display:none}' +
        'dialog.sv2-resetBox :focus-visible{outline:2px solid var(--acc);outline-offset:2px}</style>' +
        '<header><b id="sv2-reset-heading"></b><p></p></header><div></div>' +
        '<footer><span role="status"></span><button type="button" autofocus>취소</button><button type="button" data-sv-apply>되돌리기</button></footer>';
      var list = d.querySelector('div'), cancel = d.querySelector('button'), apply = d.querySelector('[data-sv-apply]'), text = d.querySelector('[role="status"]');
      d.querySelector('header b').textContent = details[0] + ' · 추천값으로 되돌리기';
      try { data = plan(group); } catch (e) { data = {rows: [], error: true}; }
      d.querySelector('p').textContent = details[1] + (data.skip ? ' 설정이 불명확하거나 연동된 일부 항목은 제외했어요.' : '');
      function selected() { return data.rows.filter(function (r) { return r.input.checked; }); }
      function count() {
        var n = selected().length;
        apply.disabled = !n;
        text.textContent = data.error ? '저장된 값을 읽을 수 없어요.' :
          data.rows.length ? '변경할 항목 ' + n + ' / ' + data.rows.length : '이 그룹에서 변경할 값이 없어요.';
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
      tip.textContent='실시간 평점과 순위표를 켜면 읽을 기록이 늘어나요. 아래 수치는 지난 1분의 멈춤 기록이며 FM의 FPS는 제공되지 않아요.';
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
.sv-open.st-ov .st-box.sv2{translate:none!important;--sv-h:var(--hair,rgba(255,255,255,.1));--sv-f:var(--ink,#ededed);--sv-m:var(--muted,#bababa);--sv-a:var(--acc,#f2b134);--sv-s:clamp(188px,16.2vw,232px);--sv-bg:var(--bg,#121212);--sv-p:var(--panel,#1c1c1c);--sv-x:var(--soft,#242424);width:100%!important;height:100%!important;min-height:0!important;max-width:none!important;max-height:none!important;display:grid!important;grid-template-rows:56px minmax(0,1fr);background:var(--sv-bg);color:var(--sv-f);border:0;border-radius:0;box-shadow:none;padding:0;margin:0;overflow:hidden;text-align:left;font-family:YgLatin,Pretendard,"Malgun Gothic",sans-serif;font-size:14px;line-height:1.48;letter-spacing:-.28px;font-variant-numeric:tabular-nums;word-break:keep-all}
.st-ov .sv2 :is(.sv-away,[hidden],.st-nav,.st-sh,.st-none,.st-hd .cb-kicker){display:none!important}
.st-ov .sv2 :is(button,summary,input,select,a,[tabindex]):focus-visible,.st-ov .sv2 .st-tog:focus-within{outline:2px solid var(--sv-a)!important;outline-offset:-2px}
.st-ov .sv2 .sv-mark{border-radius:0!important;box-shadow:inset 3px 0 var(--sv-a);background:color-mix(in srgb,var(--sv-a) 9%,transparent);scroll-margin:20px}
.st-ov .sv2 .st-link.sv-mark{padding-inline-start:11px!important}
.st-ov .sv2 :is(.st-opt,.ifp-host).sv-mark{width:auto!important;max-width:none!important;margin-inline:-11px!important;padding-inline:11px!important}
.sv2 .sv-icon{height:18px;width:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.st-ov .sv2 .st-hd{background:var(--sv-p);color:inherit;display:flex;align-items:center;gap:24px;padding:0 20px 0 0;border-bottom:1px solid var(--sv-h);margin:0}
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
.st-ov .sv2 .sv-head h2{font:bold 26px/1.3 YgLatin,Pretendard,"Malgun Gothic",sans-serif;color:var(--sv-f);letter-spacing:-1px;margin:6px 0 3px}
.st-ov .sv2 .sv-head p,.st-ov .sv2 .sv-tip,.sv2 .sv-well p{margin:0;font-size:13px;color:var(--sv-m);line-height:1.55}
.st-ov .sv2 button.sv-btn{border:1px solid var(--sv-h);padding:8px 12px;color:var(--sv-f);font-size:12px;flex:none}
.sv2 .sv-body,.sv2 .sv-duo,.sv2 .sv-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
.st-ov .sv2 .sv-well,.st-ov .sv2 button.sv-hero,.sv2 .sv-result{background:var(--sv-p);border:1px solid var(--sv-h);border-radius:4px;overflow:hidden}
.sv2 .sv-pics{display:block;height:300px;overflow:hidden}.sv2 .sv-pics>svg{width:100%;height:100%;object-fit:contain;background:#1c2925}.sv2 .sv-ovs{display:flex;align-items:center;flex-wrap:wrap;gap:12px 16px;padding:14px 0 12px}.sv2 .sv-ovs p{flex:1 1 260px;margin:0;color:var(--muted)}.st-ov .sv2 .sv-ovs button{font:inherit;cursor:pointer}.st-ov .sv2 .sv-ovs [data-sv-ovs]{display:inline-flex;align-items:center;gap:8px;padding:11px 18px;border:0;border-radius:6px;background:var(--sv-a);color:#17130a;font-weight:800}.st-ov .sv2 .sv-ovs2{padding:9px 13px;border:1px solid var(--sv-h);border-radius:6px;background:none;color:inherit;font-weight:700}.sv2 .sv-same{border-top:1px solid var(--sv-h)}.sv2 .sv-same>summary{padding:12px 0;cursor:pointer;font-weight:700}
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
.st-ov.st-tabs .sv2 .sv-body .st-card.sv-tall:not([hidden]){grid-row:span 2}
.st-ov .sv2 .sv-body .st-card>h4{display:flex;align-items:center;gap:7px;border-bottom:1px solid var(--sv-h);font-size:15px;line-height:1.4;color:var(--sv-f);padding:12px 0;margin:0;background:none}
.st-ov .sv2 .sv-body .st-card>.st-cg{display:block;padding:0;min-width:0}
.st-ov .sv2 .sv-body .sv-wide,.st-ov .sv2 .sv-body .st-cwide,.st-ov .sv2 .sv-body .st-csk{grid-column:1/-1!important}
.st-ov .sv2 .sv-body .st-card .st-tog,.st-ov .sv2 .sv-body .st-card .st-opt,.st-ov .sv2 .sv-body .st-link{min-width:0;min-height:44px;height:auto;margin:0;padding:10px 0;white-space:normal;overflow-wrap:anywhere;border-bottom:1px solid var(--sv-h);background:none}
.st-ov .sv2 .sv-body .st-card :is(.st-tog,.st-opt,.st-link) :is(small,b){max-height:none;display:block;white-space:normal;overflow:visible;text-overflow:clip;line-height:1.5}
.st-ov .sv2 .sv-body :is(.st-tog,.st-opt,.st-link) small{font-size:12px;color:var(--sv-m)}
.st-ov .sv2 .sv-body :is(.st-tog,.st-opt,.st-link) b{font-size:14px;color:var(--sv-f)}
.st-ov .sv2 .sv-body .st-card .st-link small :is(b,span){display:inline;font-size:inherit}
.st-ov .sv2 .sv-body .st-card .st-opt{display:flex;flex-flow:row wrap!important;gap:8px;align-items:center;justify-content:space-between}
.st-ov .sv2 .sv-body .st-card .st-ol{min-width:0;flex:1 1 170px;text-align:left}
.st-ov .sv2 .sv-body .st-card .seg{max-width:100%;flex-wrap:wrap}
.st-ov .sv2 .sv-body .st-card .st-tog .ns-ic,.st-ov .sv2 .sv-body .st-ex{display:none}
.st-ov .sv2 .sv-body .st-card .st-tog{display:flex;align-items:center;gap:8px;justify-content:space-between}
.st-ov .sv2 .sv-body .st-card .st-tog>span:nth-child(2){flex:auto;min-width:0}
.st-ov .sv2 .sv-body .st-opt[hidden],.st-ov .sv2 .sv-body [hidden],.st-ov .sv2 .sv-body .sv-away{display:none!important}
.st-ov .sv2 .sv-body .sv-infm>h4,.st-ov .sv2 .sv-body .sv-infm #st-infmset>summary{display:none}
.st-ov.st-tabs .sv2 .st-card.sv-first{order:-2}
.st-ov.st-tabs .sv2 .st-card.st-colay{order:-1}
.st-ov.st-tabs .sv2 .sv-body .sv-first .st-tog{min-height:58px}
.st-ov .sv2 .sv-body .st-csk{order:2}.sv2 .sv-body #st-about>[data-sv-owner]{order:3}
.st-ov .sv2 .sv-body #st-labf:not([open])>.st-fbody{display:none}
@media(min-width:1640px){.st-ov.st-tabs .sv2 .st-main{padding-top:30px}.sv2 .sv-head{margin-bottom:24px}.sv2 .sv-bar{padding:17px 20px}.st-ov .sv2 .sv-links button{min-height:59px}.sv2 .sv-blurb{padding:18px 40px 18px 20px}}
@media(max-height:680px){.st-ov.st-tabs .sv2 .st-main{padding-top:10px}.sv2 .sv-head{margin-bottom:10px}.sv2 .sv-pitch{max-height:139px}.sv2 .sv-blurb{padding-block:9px}.sv2 .sv-bar{padding-block:9px}.st-ov .sv2 .sv-links button{padding-block:10px}}
@media(max-width:1060px){.st-ov .sv2 .sv-duo,.st-ov .sv2 .sv-links,.st-ov .sv2 .sv-body{grid-template-columns:minmax(0,1fr)}.sv2 .sv-club small{display:none}.st-ov .sv2 .sv-links button{border-top:1px solid var(--sv-h)}}

.sv-open.st-ov .sv2 .st-hd .sv-club{margin-right:98px}
.st-ov.st-tabs .sv2 .st-hd .st-q input:focus-visible{outline:none!important}
.st-ov .sv2 .sv-body .st-card .st-tog .ns-sw{min-width:42px;flex:0 0 42px}
.st-ov .sv2 .sv-body .st-card .st-link :is(span,small){white-space:normal;min-width:0;overflow-wrap:anywhere}
.st-ov.st-tabs .sv2 .sv-body .st-card>.st-cg{display:block!important;width:100%;margin:0;min-width:0}
.st-ov.st-tabs .sv2 .sv-body .st-card .st-tog{width:100%;max-width:100%;box-sizing:border-box}
.st-ov .sv2 .sv-body .st-card .st-tog>span:nth-child(2){flex:1 1 0}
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
.st-ov.st-tabs .sv2 .sv-body #st-about .st-link small{white-space:normal!important;overflow-wrap:anywhere;max-width:100%;text-overflow:clip}
.st-ov.st-tabs .sv2 .sv-body #st-about .st-link>span:nth-child(2){min-width:0;flex:1}
`;
})();
