// Scouting room. Only the view loader and the original tab keys live in app.js.
(function (Y) {
  'use strict';
  const mods=Y.mods, state=Y.state, root=document.getElementById('view-scout');
  const e=v=>Y.esc(String(v??'')), miss='읽을 수 없음';
  const stages={watch:'관심',scout:'스카우트',talk:'협상',done:'영입',drop:'포기'};
  const colors=['#80e5dc','#ccadff','#ffb483'];
  const last=p=>p?e(Y.lastName(p.name)):miss;
  const money=p=>p?e(Y.scMoneyText(p).replace(/\s*~\s*/,'~').replace(/^[–—-]$/,miss)):miss;
  const valid=t=>!t||/^[–—-]$/.test(t)?miss:e(t);
  const date=t=>e(String(t||'').slice(0,10));
  const button=(field,label,value='',cl='',attr='')=>`<button type="button" class="${cl}" data-${field}="${e(value)}" ${attr}>${label}</button>`;
  const action=(op,label,value='',cl='',attr='')=>button('ez',label,op,cl,`data-arg="${e(value)}" ${attr}`);
  const tabBtn=(tab,label,on=false)=>button('sctab',label,tab,on?'ez-on':'');
  const label=(n,t,extra='')=>`<div class="ez-title"><b><i>${n}</i>${t}</b>${extra}</div>`;
  const row=(a,b,cl='')=>`<div class="ez-line ${cl}">${a}${b}</div>`;
  const box=(id,t,body,cl='')=>`<details class="${cl}" data-ez-fold="${e(id)}" ${ui.open.has(id)?'open':''}><summary>${t}</summary>${body}</details>`;
  let ui={}, active=null;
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
    ui={career,open:new Set(),choice:{},swap:{},sort:'',dir:0,stage:'',board:'',group:false,side:0};
  }
  function header(d,M,S,tab,LC,FO,tabs,sub,fresh,v6,scan){
    reset(d);
    const count=Object.values(S.board||{}).filter(b=>b&&b.st!=='done'&&b.st!=='drop').length;
    const find=tabs.find(x=>x[0]==='find')[2], isFind=find.includes(tab);
    const list=['board','follow','blind','evidence'].filter(x=>x!=='blind'||v6);
    const names={board:'내 명단',pool:'전체 후보 '+M.list.length,kw:'조건으로 찾기',rec:'말로 찾기',sim:'닮은 선수',
      world:'전체 선수 훑기',follow:'계속 지켜보기'+(state.fwNew?' +'+e(state.fwNew):''),blind:'이름 가리고 비교'};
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
    const tab=c.tab;
    active=c;
    needTools();
    if(!['today','rank','board'].includes(c.tab)||!c.sel||(!c.M.list.length&&c.tab!=='board'))return '<div class="ez">'+(tab==='today'?'<div data-ez-toasts></div>':'')+(['today','rank','board'].includes(tab)?action('more','자세히 ▾'):'')+'</div>'+old;
    try {
      prepare(c);
      const three=c.tab==='today'?threeWays(c):'';
      if(three)return three+box('old-today','오늘의 할 일 · 추천 근거와 후보 범위',old,'ez-old');
      const part=c.tab==='today'?today(c):c.tab==='rank'?rankPage(c):boardPage(c);
      const title={today:'오늘의 할 일 · 추천 근거와 후보 범위',rank:'추천 상세 · 저평가, 출전 부족, 복기',board:'자리별 1·2·3순위 · 메모와 결정 기록'}[c.tab];
      return `<div class="ez ez-main" data-ez-page="${c.tab}">${part}</div>`+box('old-'+c.tab,title,old,'ez-old');
    }catch(err){Y.diag('scout-easy',err);return old;}
  }

  function prepSlot(c,slot,i){
    const {d,cache,SC_UP}=c, mode=c.mode;
    const one=slot.n>1?{...slot,st:slot.st.slice(i,i+1)}:slot;
    let rs=one===slot&&mode===c.purpose&&cache[slot.k]||Y.scRank(d,one,mode);
    if(c.tab==='rank'){
      if(state.scQ?.rank&&mods.search)rs=rs.filter(r=>mods.search.passMust(d,r));
      if(state.scHungry&&mods.xai)rs=mods.xai.hungryRank(d,one,rs,mode);
      if(state.scUnder)rs=rs.filter(r=>r.ev.under);
    }
    // reach-v1 (#380): while '올 만한 선수만' is on, the men marked 꿈 leave the list (the board keeps everybody)
    let dream=0;
    if(c.tab!=='board'&&Y.scReachOn()){const all=rs.length;rs=rs.filter(r=>!Y.scDream(d,r.pl));dream=all-rs.length;}
    const shown=Y.scShownOrder(d,rs,mode);
    const under=shown.filter(r=>r.ev.under).length;
    const eligible=r=>!r.pl.moved&&!r.pl.agreed&&!Y.scBlocked(r.pl)&&!r.ev.wb;
    const top=Y.scTop5(shown.filter(eligible),mode,one);
    const main=[...new Set([...top,...shown,...rs])];
    const better=(one.st.length?shown:[]).filter(r=>eligible(r)&&r.up!=null&&r.up>=SC_UP);
    const ref=one.st[0], mine=c.M.mine.find(p=>p.name===c.H.cleanName(ref?.name||''));
    const compare=mode==='now'?main:Y.scRank(d,one,'now');
    const vs=compare.find(r=>r.up!=null&&r.vs&&(!ref||r.vs===mine));
    const score=ref&&vs?Math.round(vs.ev.total-vs.up):null;
    return {top,main,under,dream,better,mine:ref?(mine||vs?.vs):null,score,ref,slot,i};
  }
  function prepare(c){
    c.mode=c.tab==='rank'?c.purpose:'now';
    c.urgent=Y.urgList(c.slots);
    c.layout=c.H.scLayout(c.slots);
    const {sel}=c;
    const pos=ui.sideKey===sel.k&&ui.side<sel.n?ui.side:0;
    c.ident=sel.k+'_'+pos+'_'+c.mode;
    c.sites=new Map();
    for(const {s,i} of c.layout){
      if(c.tab!=='board'||(s.k===sel.k&&i===pos))c.sites.set(s.k+i,prepSlot(c,s,i));
    }
    c.site=c.sites.get(sel.k+pos)||prepSlot(c,sel,pos);
    const {main,top}=c.site;
    c.cards=top.slice(0,3);
    const swaps=ui.swap[c.ident]||[];
    for(let i=1;i<=2;i++){
      const r=main.find(r=>r.pl.key===swaps[i]);
      if(!r||!c.cards[0]||r===c.cards[0])continue;
      const j=c.cards.indexOf(r);
      if(j!==-1)c.cards[j]=c.cards[i];
      c.cards[i]=r;
    }
    c.pick=main.find(r=>r.pl.key===ui.choice[c.ident])||c.cards[0]||main[0];
    c.inside=insideOptions(c);
  }
  const signs={bad:'!',warn:'△',good:'✓'};
  const needs={bad:'보강 먼저',warn:'주의',good:'탄탄'};
  const grade=v=>v==null?'–':e(Y.scGrade(v));
  function field(c){
    const {d,slots,sel,site}=c;
    const pitchSvg=`<svg viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor">
      <rect x="7" y="7" width="286" height="386" rx="3"/><path d="M7 200h286M73 7v58h154V7M112 7v21h76V7M73 393v-58h154v58M112 393v-21h76v21"/>
      <circle cx="150" cy="200" r="36"/><circle fill="currentColor" cx="150" cy="200" r="2"/>
      <path d="M7 18q11 0 11-11M282 7q0 11 11 11M7 382q11 0 11 11M282 393q0-11 11-11M129 65q21 21 42 0M129 335q21-21 42 0"/></svg>`;
    const pins=c.layout.map(({x,y,s,i,w})=>{
      const a=c.sites.get(s.k+i),n=a.better.length;
      const text=`<b>${signs[s.lv]||''} ${e(s.k)} ${grade(a.score)}</b>${n?'<small>▲ 나은 '+n+'명</small>':''}`;
      const title=Y.scSlotName(d,s.k)+' · '+(needs[s.lv]||'')+' · '+e(a.ref?.name||'주전 없음')+(a.score!=null?' '+a.score+'점':'');
      return action('slot',text,s.k+':'+i,`ez-pin ez-${s.lv} ${c.urgent[0]===s?'ez-first':''} ${a===site?'ez-sel':''}`,
        `title="${title}" aria-label="${title}" aria-pressed="${a===site}" style="left:${x}%;top:${y}%;--w:${w}%"`);
    }).join('');
    const list=c.urgent.map((s,i)=>action('slot',`${i+1} · ${e(s.k)}`,s.k+':0','ez-'+s.lv+(s===sel?' ez-on':''),`title="${e((s.why||[]).join(' · '))}"`)).join('');
    return `<div class="ez-pitch">${pitchSvg}${pins}</div>
      <div class="ez-key"><span class="ez-bad">! 보강 먼저</span><span class="ez-warn">△ 주의</span><span class="ez-good">✓ 탄탄</span></div>
      <div class="ez-short"><b>보강 순서</b> ${list||'급한 자리 없음'}</div>
      ${box('reason','선정 기준 · '+Y.scSlotName(d,sel.k),`<p>${e((sel.why||[]).join(' · '))}</p><p>▲는 예산과 조건에 맞고 주전보다 ${c.SC_UP}점 이상 앞서는 후보예요. 등급은 현재 주전 기준이에요.</p>`)}`;
  }
  const pitch=c=>`<section class="ez-panel ez-ground">${label(1,'어디가 비었나',action('conditions','조건 바꾸기 ›'))}${field(c)}</section>`;
  function conditions(c){
    const options=(keys,ch,name)=>keys.map(k=>`<option value="${e(k)}" ${k===ch?'selected':''}>${e(name(k))}</option>`).join('');
    const {d,sel,LC,FO,S}=c;
    const roles=['',...c.scRolesFor(sel.group)];
    const forms=[...(LC?['lab']:[]),'auto',...Y.SC_FORM_LIST];
    const lx=c.scLabX(d);
    return `<div class="ez-controls">
      <select data-ez-slot aria-label="추천 자리">${options(c.slots.map(s=>s.k),sel.k,k=>k)}</select>
      <select data-scform aria-label="전술">${options(forms,FO,k=>k==='lab'?'연구실 · '+(LC.name||LC.form):k==='auto'?'자동 · '+(Y.formNow(d)||'현재 전술'):k)}</select>
      ${lx?lx.head(sel.k):`<select data-scrole="${sel.k}" aria-label="역할">${options(roles,S.roles[sel.k]||'',k=>k?Y.SC_ROLES[k][0]:'역할 자동')}</select>`}
      ${c.SC_PURPOSE.map(([k,t])=>button('scpur',e(t),k,k===c.mode?'ez-on on':'')).join('')}
      ${button('scunder','저평가만 '+c.site.under,'',state.scUnder?'ez-on':'')}${button('screach','올 만한 선수만'+(c.site.dream?' · '+c.site.dream+'명 숨김':''),'',Y.scReachOn()?'ez-on':'','title="몸값 · 주급 · 리그 수준으로 보아 우리 팀에 오기 어려운 선수를 빼요. 다시 누르면 모두 보여요 (추정)"')}${action('reset','기본값')}${action('legacy','추가 조건 ›')}</div>`;
  }

  function insideOptions(c){
    const {d,sel,slots,M,H}=c, starters=new Map(), own=new Set();
    slots.forEach(s=>s.st.forEach(p=>{const n=H.cleanName(p.name);starters.set(n,s.k);if(s.k===sel.k)own.add(n);}));
    const pool=new Map();
    function add(raw,player,academy){
      if(!raw?.name)return;
      const name=H.cleanName(raw.name), at=starters.get(name);
      if(own.has(name))return;
      const loan=raw.path==='onloan'||raw.loanedOut||raw.loanClub;
      const old=pool.get(name);
      const direct=raw.group===sel.group||player?.groups.includes(sel.group)||Y.dkPos(raw.pos)===sel.k;
      if(!direct&&!old)return;
      const p=player||old?.p||Y.scMk(d,{...raw},true);
      const tag=loan?'임대 중':at?'다른 자리 주전 · '+at:academy?'유스':'1군 후보';
      const score=(!p.raw.injured?8:0)+(loan?0:2)+(academy?2:0)+(!at?1:0);
      pool.set(name,{p,tag,score,loan,academy,pos:raw.pos||p.pos});
    }
    M.mine.forEach(p=>add(p.raw,p,false));
    (d.youth?.players||[]).forEach(p=>add(p,null,true));
    return [...pool.values()].sort((a,b)=>b.score-a.score||b.p.minutes-a.p.minutes);
  }
  function inside(c){
    const options=c.inside, info=x=>e([x.tag,x.pos,x.p.age?x.p.age+'세':'',x.p.raw.injured?'부상 중':''].filter(Boolean).join(' · '));
    return `<div class="ez-first4"><b>우리 팀에서 먼저</b>${options.slice(0,2).map(x=>`<span><strong>${e(x.p.name)}</strong>${info(x)}</span>`).join('')||'<span>내부 대안 '+miss+'</span>'}${action('inside','가능한 이유 ›')}</div>
      ${box('internal','내부 대안 더 보기',options.map(x=>`<p><b>${e(x.p.name)}</b> · ${info(x)} · ${term(x.p)}${x.loan?' · 복귀일 '+miss:''}</p>`).join('')+'<p>등록 자리와 유스 분류 기준이에요. FM 전술에서 익숙도와 빈자리를 확인하세요.</p>','ez-internal')}`;
  }
  function paths(c){
    const youth=c.inside.find(x=>x.p.age&&x.p.age<=23&&!x.loan);
    function path(t,p,fee){
      return `<div><b>${e(t)} · ${p?last(p):'아직 없음'}</b><strong>${fee?money(p):'주급 '+wage(c,p)}</strong><small>${p?term(p):'기간 '+miss}</small></div>`;
    }
    return `<div class="ez-paths" title="현 계약과 주급 기준이에요. 새 계약 조건과 육성 기간은 FM에서 확인하세요.">${path('영입',c.pick?.pl,true)}${path('재계약',c.site.mine)}${path('육성',youth?.p)}</div>`;
  }
  function portrait(p){
    const initial=t=>e((t||'').trim().split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase());
    const club=p.club||p.raw.club;
    const crest=p.clubId!=null&&/^\d+$/.test(String(p.clubId))?`<img src="/img/club/${Number(p.clubId)}" alt="" loading="lazy" onerror="this.hidden=true">`:'';
    const face=p.raw.id!=null&&/^\d+$/.test(String(p.raw.id))?`<img src="/img/face/${Number(p.raw.id)}" alt="" loading="lazy" onerror="this.hidden=true">`:'';
    return `<span class="ez-face" title="${e(club||miss)}"><span>${e((club||'–').slice(0,2).toUpperCase())}${crest}</span>${face}<i>${initial(p.name)}</i></span>`;
  }
  function check(p){return mods.scoutfloat?`<label class="ez-check">${mods.scoutfloat.check(p)}<small>비교</small></label>`:'';}
  function attributes(c,players){
    return mods.cmp?.rows?.(players,mods.cmp.slotKeys(c.sel),c.H)||[];
  }
  function facts(c,p,n=3){
    return attributes(c,[p]).sort((a,b)=>b.values[0]-a.values[0]).slice(0,n).map(x=>e(x.label)+' '+e(x.cells[0].text)).join(' · ')||'핵심 능력치 '+miss;
  }
  function delta(c,r){
    if(!r)return '';
    if(r.pl.moved)return '다른 구단 이적';
    if(r.pl.agreed)return '영입 합의';
    if(Y.scBlocked(r.pl))return '영입 제한 확인';
    if(!r.pl.attrs||r.ev.wb)return '보고서 필요';
    if(c.mode!=='now'||r.up==null)return '주전 비교 보류';
    return Math.abs(r.up)<c.SC_UP?'주전과 비슷':(r.up>0?'+':'')+Math.round(r.up)+'점';
  }
  function bar(c,r){
    if(!r||r.ev.wb)return '<small>점수 비교 보류</small>';
    const score=Math.round(Y.scPick(r,c.mode)), val=c.mode==='now'?c.site.score:null;
    if(!Number.isFinite(score))return miss;
    const mark=val!=null?`<i style="left:${Math.min(100,Math.max(0,val))}%"></i>`:'';
    return `<span class="ez-score"><span class="ez-track"><span style="width:${score}%"></span>${mark}</span><b>${score}</b><strong>${grade(score)}</strong></span>`;
  }
  function profile(c,r,p=r?.pl){
    if(!p)return '<p>선수 자료를 읽을 수 없어요.</p>';
    const s=p.src||{},desc=s.list?'FM 영입 명단':s.scouted||s.focus?'FM 스카우트 보고':s.world?'전체 선수 훑기':s.search?'야고비 찾기':p.mine?'우리 팀':miss;
    const age=p.age,dir=a=>a<24?'↗':a>=((p.groups||[]).includes('GK')?33:30)?'↘':'→';
    const confidence=!p.attrs?'보고서 필요':p.attrR?'범위 추정':attributes(c,[p]).length===6?'핵심 6개 확인':'일부 확인';

    return `<section class="ez-profile">
      ${row(`${portrait(p)}<div><strong>${e(p.name)}</strong><small>${valid(p.club)} · ${valid(p.pos)} · ${age?age+'세':miss}</small></div>`,check(p))}
      ${r?bar(c,r):''}<p><b>${r?delta(c,r)+'　':''}</b>${facts(c,p)}</p>
      <p>확신도 · ${confidence}　출처 · ${desc}</p>
      <p>계약 · ${term(p)}　${preContract(p)}</p>
      <p>나이 흐름 · ${age?'지금 '+dir(age)+'　2년 뒤 '+dir(age+2)+'　(연령대 기준)':miss}</p>
      ${funds(c,p)}${route(c,p)}
      <div class="ez-controls">${button('scp','선수 창 열기',p.key,'ez-openwin')}${tabBtn('sim','닮은 선수')}${tabBtn('evidence','영입 분석실')}
        ${c.S.board[p.key]?tabBtn('board','우리 보드'):button('scadd','명단에 담기',p.key)}</div>
    </section>`;
  }

  function term(p){
    const dt=date(p.raw.contract);
    return p.months==null?valid(Y.scContract(p)):p.months<0?'계약 끝남 · '+dt:dt?dt+' 만료':valid(Y.scContract(p));
  }
  function preContract(p){
    if(!p||p.months==null)return '계약 일정 '+miss;
    if(p.months<0)return '계약 경과 · 현재 소속 확인';
    const pre=Y.scPre(state.data,p);
    if(!pre)return '계약 '+p.months+'개월 남음';
    return (pre.k==='free'?'지금 자유계약':pre.k==='pre'?'지금 사전 계약 가능':pre.k==='unk'?'사전 계약 가능 여부는 FM에서 확인':'사전 계약까지 '+pre.dd+'일')+(pre.k==='free'?'':' · 계약 끝까지 '+pre.left+'일');
  }
  function wage(c,p){
    return p&&!p.wageOdd?valid(c.H.scWageText(p).replace(/ p\/w$/i,'')):miss;
  }
  function ranges(c,p,pay=false){
    const mk=c.d.market||{}, txt=pay?wage(c,p):money(p);
    let cap=pay?Y.parseMoney(mk.wageLeft):c.H.scBudget(c.d);
    if(pay&&cap>0&&/^\s*[-−]/.test(mk.wageLeft))cap=-cap;   // over the wage limit already: parseMoney drops the sign, so '예산 안' was shown
    const a=Y.parseMoney(pay?txt:p.raw.valueMin), b=pay?a:Y.parseMoney(p.raw.valueMax);
    const lo=a??b, hi=b??a, budget=valid(pay?mk.wageLeft:mk.transferBudget);
    const known=lo!=null&&cap!=null;
    const flag=!known?'정보 부족':hi<=cap?'✓ 예산 안':lo<=cap?'△ 상한 초과 가능':'! 예산 넘음';
    const cl=!known?'info':hi<=cap?'good':lo<=cap?'warn':'bad';
    return {lo,hi,cap,known,budget,txt,flag,cl};
  }
  function meter(c,p,pay){
    const {lo,hi,cap,known,budget,txt,flag,cl}=ranges(c,p,pay);
    const scale=Math.max(cap||0,hi||0,1)*1.12, pct=n=>Math.max(0,n/scale*100)+'%';
    const axis=known?`<div class="ez-track"><span style="width:${pct(lo)}"></span><u style="left:${pct(lo)};width:${pct(hi-lo)}"></u><i style="left:${pct(cap)}"></i></div>`:'';
    return `<div class="ez-meter ez-${cl}">${row(`<b>${pay?'현 주급':'이적료'}</b><b>${txt}</b>`,'<strong>'+flag+'</strong>')}
      ${axis}<small>${known?'흰 선 · ':''}${pay?'남은 주급':'이적 예산'} ${budget}</small></div>`;
  }
  function sale(c,p){
    const r=ranges(c,p);
    if(!r.known||r.hi<=r.cap)return '';
    const gap=r.hi-r.cap;
    const sale=mods.dbuy?.sellRows?.(c.d,true), item=sale?.rows.find(x=>x.sh<.35&&x.v!=null&&x.v>=gap&&x.lab[0]!=='renew');
    const text=item?`${e(item.n)} · ${item.p.minutes||0}분 출전 · 예상 ${e(Y.moneyShown(item.v))}. 이 금액이 모두 예산에 반영되면 상한까지 가능해요.`:
      sale?.sq.some(x=>x.valueMax||x.valueMin)?'출전이 적고 차액을 채울 만한 매각 후보가 없어요.':'우리 선수 몸값 '+miss;
    return box('sale-'+p.key,'팔아서 사기 · 상한 기준 '+e(Y.moneyShown(gap))+' 부족','<p>'+text+'</p>','ez-sale');
  }
  function funds(c,p){
    return `<div class="ez-funds">${row('<strong>예산에 맞을까</strong>','<b>'+last(p)+'</b>')}
      ${meter(c,p,false)}${meter(c,p,true)}${sale(c,p)}</div>`;
  }
  function route(c,p){
    const name=last(p),reason=p.moved?'다른 구단으로 옮겼어요. 새 소속과 계약을 확인하세요.':p.months<0?'계약일이 지났어요. 현재 소속과 새 계약을 확인하세요.':
      'FM에서 '+Y.scSlotName(c.d,c.sel.k)+' 적응도와 예상 이적료를 확인하세요.';
    return `<div class="ez-route"><small>${e(p.name)} · ${valid(p.club)}</small><strong>FM › 선수 검색 › ${name} › 스카우트 보고서</strong>${reason}</div>`;
  }
  function steps(c){
    const w=Y.wrWindow(c.d);
    const market=w?.left!=null?`${e(w.n)} ${w.open?'마감':'개장'} D−${w.left}${w.to?'':' (추정)'}`:'시장 일정 '+miss;
    const items=Object.values(c.S.board).filter(Boolean);
    const buttons=Object.entries(stages).map(([k,t])=>action('stage',`${t} <b>${items.filter(b=>b.st===k).length}</b>`,k,ui.stage===k?'ez-on':'')).join('');
    return `<section class="ez-panel ez-steps">
      ${row('<strong>영입 진행</strong>',tabBtn('timing','자유계약 ›'))}
      <p class="ez-clock">${market}</p>
      ${c.pick?'<p>'+last(c.pick.pl)+' · '+preContract(c.pick.pl)+'</p>':''}
      <div>${buttons}</div>
      ${row(action('stage','전체 '+items.length+'명 ›'),tabBtn('pool','후보 명단 ›'))}
    </section>`;
  }

  function answer(c,headline,explain){
    return `<div class="ez-answer sc-anss"><svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" stroke="currentColor" stroke-width="2" fill="none"><circle cx="14" cy="18" r="11"/><circle cx="14" cy="18" r="6"/><path d="M14 18 28 4M24 2v6h6"/></svg>
      <div><h2>${headline}</h2><span>${explain}</span></div>
      ${action('more','자세히 ▾','','ez-primary')}</div>`;
  }
  function hero(c){
    const {mine,score,better,top,slot}=c.site;
    const first=top[0], spot=Y.scSlotName(c.d,slot.k);
    const head=slot.lv==='bad'?spot+' 보강이 급해요.':slot.lv==='warn'?spot+' 보강을 검토하세요.':spot+' 자리는 탄탄해요.';
    const msg=better.length?'주전보다 나은 후보는 <em>'+last(better[0].pl)+(better.length>1?' 외 '+(better.length-1)+'명':' 한 명')+'</em>이에요.':
      mine?'주전을 유지하고 후보를 더 살펴보세요.':first?'<em>'+last(first.pl)+'</em>부터 확인하세요.':'선수 검색에서 후보를 추가하세요.';
    const vs=mine?'주전 '+last(mine)+(score==null?'':' '+score+'점'):'주전 확인 필요';
    return answer(c,head+' '+msg,vs+(first?' → 후보 '+last(first.pl)+' '+Math.round(first.ev.total)+'점':'')+' · FM에서 '+spot+' 적응도와 이적료를 확인하세요.');
  }
  function price(c,p){
    const {txt,cl,flag}=ranges(c,p);
    return `<span class="ez-price">${txt}<small class="ez-${cl}">${flag}</small></span>`;
  }
  function compareCall(){return '<button type="button" data-sfcmp-open>비교 창 <b data-sfcmp-count>0</b></button>';}
  function compareBox(c){
    const cards=c.cards.filter(Boolean), picks=cards.map(r=>r.pl);
    if(picks.length<2)return '';
    const legend=picks.map((p,i)=>`<div style="--pc:${colors[i]}"><b>${i+1}　${e(p.name)}</b><small>${p.age?p.age+'세':miss} · ${money(p)} · ${valid(Y.scContract(p))}</small></div>`).join('');
    const plot=attributes(c,picks).map(x=>`<div><b>${e(x.label)}</b>${x.cells.map((v,i)=>`<div class="ez-axis" style="--pc:${colors[i]}"><i><u style="width:${Math.min(100,Math.max(0,v.value*5))}%"></u></i><span>${v.mark}${e(v.text)}</span></div>`).join('')}</div>`).join('');
    return `<section class="ez-panel ez-graph">${row('<strong>자리 핵심 능력치 <small>20점 기준</small></strong>',action('compare','이 선수들로 비교 창 열기 ›'))}
      <div class="ez-legend">${legend}</div><div class="ez-plot">${plot||miss}</div></section>`;
  }
  // ez-lay4-v1 (jacob 12-23 '화면정리는 다하고'): one man a row (face · six attributes · money · grade), three steps for FM beside it,
  //   contract length, the three ways to fill the place and what changed since last time below. The 훑기 · 새로고침 bar stays on top.
  const jos=(w,a,b)=>{const n=w.charCodeAt(w.length-1)-0xac00;return w+(n>=0&&n<11172&&n%28?a:b);};
  const h4=(t,note='',link='')=>`<div class="ez-h4"><b>${t}</b>${note?`<span>${note}</span>`:''}${link}</div>`;
  function note(c,r,at,i){
    if(r.ev.flags?.some(f=>f[0]==='near'))return '옆 자리에서 전환 · 적응 확인';
    if(at.length>1&&!r.ev.wb){const own=at.find(x=>x.best===i);if(own)return jos(own.label,'이','가')+' 가장 좋아요';}
    return '';
  }
  function people(c){
    const list=c.cards.filter(Boolean), at=attributes(c,list.map(r=>r.pl));
    const lines=at.map(x=>{const v=x.cells.map(k=>Number.isFinite(k.value)?k.value:-1),m=Math.max(...v),n=v.filter(k=>k===m).length;return {label:x.label,cells:x.cells,max:list.length>1&&n<v.length?m:null,best:list.length>1&&n===1?v.indexOf(m):-1};});
    return list.map((r,i)=>{
      const p=r.pl, w=ranges(c,p,true), f=ranges(c,p), score=r.ev.wb?null:Math.round(Y.scPick(r,c.mode)), say=[delta(c,r),note(c,r,lines,i)].filter(Boolean).join(' · ');
      const attrs=lines.map(x=>{const v=x.cells[i];return `<span><i>${e(x.label)}</i><u><s style="width:${Math.min(100,Math.max(0,(v.value||0)*5))}%"></s></u><b class="${x.max!=null&&v.value===x.max?'ez-top1':''}">${e(v.text)}</b></span>`;}).join('');
      const body=`${portrait(p)}<span class="ez-who4"><strong>${i+1}. ${e(p.name)}</strong><small>${valid(p.club)}${p.age?' · '+p.age+'세':''}</small><small class="ez-say">${say}</small></span>
        <span class="ez-at">${attrs||'<small>핵심 능력치 '+miss+'</small>'}</span>
        <span class="ez-mo"><b>주급 ${w.txt}</b><small class="ez-${w.known?w.cl:'info'}">${w.known?w.flag:''}</small><small>이적료 ${f.txt}${f.known?' · <em class="ez-'+f.cl+'">'+f.flag+'</em>':''}</small></span>
        <span class="ez-gr"><b>${score==null?'–':grade(score)}</b><small>${score==null?'보류':score+'점'}</small></span>`;
      return `<div class="ez-choice" style="--pc:${colors[i]}">${action('pick',body,p.key,'ez-person '+(c.pick===r?'ez-active':''),`aria-pressed="${c.pick===r}"`)}${check(p)}</div>`;
    }).join('');
  }
  function todo(c){
    const p=c.pick?.pl;
    if(!p)return `<p>FM › 선수 검색에서 ${Y.scSlotName(c.d,c.sel.k)} 후보를 찾아보세요.</p>`;
    const name=last(p), f=ranges(c,p), w=ranges(c,p,true), spot=Y.scSlotName(c.d,c.sel.k);
    const gone=p.moved?'다른 구단으로 옮겼어요. 새 소속과 계약부터 확인하세요.':p.months<0?'계약일이 지났어요. 지금 소속과 새 계약을 확인하세요.':'스카우트 보고서를 요청해요.';
    const fee=!f.known?'지금은 이적료를 읽을 수 없어요.':'이적료 '+f.txt+' · <em class="ez-'+f.cl+'">'+f.flag+'</em>. 이적 예산은 '+f.budget+'이에요.';
    const pay=!w.known?'현 주급 '+w.txt+' · 남은 주급 '+w.budget:w.cap<0?'남은 주급이 '+w.budget+'이라 먼저 줄여야 해요.':'현 주급 '+w.txt+' · <em class="ez-'+w.cl+'">'+w.flag+'</em>. 남은 주급은 '+w.budget+'이에요.';
    const li=(n,t,x)=>`<li><i>${n}</i><div><strong>${t}</strong>${x}</div></li>`;
    return `<ol class="ez-steps4">${li(1,'선수 검색에서 '+name+' 열기',gone)}${li(2,spot+' 적응도와 예상 이적료 보기',fee)}${li(3,'주급이 예산 안인지 보기',pay)}</ol>${sale(c,p)}`;
  }
  function flow(c){
    const w=Y.wrWindow(c.d), items=Object.values(c.S.board).filter(Boolean);
    const line=(t,v)=>`<div class="ez-line"><span>${t}</span>${v}</div>`;
    const st=Object.entries(stages).filter(([k])=>k!=='drop').map(([k,t])=>line(t,action('stage',items.filter(b=>b.st===k).length+'명',k))).join('');
    return st+line('이적시장',`<b>${w?.left!=null?e(w.n)+' '+(w.open?'마감':'개장')+' D−'+w.left+(w.to?'':' (추정)'):miss}</b>`);
  }
  function contracts(c){
    const list=c.cards.filter(Boolean).map((r,i)=>({p:r.pl,i})), top=Math.max(12,...list.map(x=>x.p.months||0));
    return list.map(({p,i})=>`<div class="ez-ct" style="--pc:${colors[i]}" title="${term(p)} · ${preContract(p)}"><span>${e(p.name)}</span><u><s style="width:${Math.max(0,(p.months||0)/top*100)}%"></s></u><b>${p.months==null?miss:p.months<0?'계약 끝남':p.months+'개월'}</b></div>`).join('')||'<p>비교할 후보가 없어요.</p>';
  }
  // mod-paths.js (살까, 그냥 갈까, 키울까) answers first; the pitch and the three men stand in a fold under it. Without it the page is as before.
  let pathsOff=false;
  function threeWays(c){
    const m=mods.paths;
    if(pathsOff||!c.site.mine&&!c.pick&&!c.inside.length)return '';
    if(!m){Y.loadMod('paths',()=>setTimeout(refresh,0),()=>{pathsOff=true;setTimeout(refresh,0);});return '<div data-ez-toasts></div><p class="empty">세 가지 길을 견주는 중이에요.</p>';}
    let top='';
    try{top=m.today(c,{money,wage,term,ranges,action,tabBtn});}catch(err){Y.diag('paths',err);pathsOff=true;return '';}
    const more=c.cards.filter(Boolean).length>1?action('compare','셋을 나란히 비교 ›'):'';
    return `<div class="ez ez-main" data-ez-page="today">${guideBox()}<div data-ez-toasts></div>${summerBox(c)}</div>${top}<div class="ez ez-main ez-fold5">${box('paths','포메이션과 후보 셋 보기',`<div class="ez-today">
      <section class="ez-col4 ez-map4">${h4('어디가 비었나','',tabBtn('rank','조건 바꾸기 ›'))}${field(c)}</section>
      <section class="ez-col4 ez-picks4">${h4('누구를 볼까','',more)}${inside(c)}<div class="ez-choices">${people(c)||'<p>지금 조건에 맞는 추천이 없어요. '+tabBtn('rank','전체 후보 보기 ›')+'</p>'}</div>
        ${row(action('profile','선수 자세히 · '+last(c.pick?.pl)+' ›'),compareCall(),'ez-pfoot')}${box('profile','선수 자세히 · '+last(c.pick?.pl),profile(c,c.pick),'ez-expanded')}
        ${h4('남은 계약','짧을수록 데려오기 쉬워요',tabBtn('timing','자유계약 ›'))}${contracts(c)}</section></div>`)}
      <section class="ez-news">${h4('지난번 이후')}<div class="ez-news4" data-ez-changes></div></section></div>`;
  }
  function guideBox(){
    let was=false;
    try{was=!!localStorage.getItem('yagobi.scout.guide')||!!JSON.parse(localStorage.getItem('yagobi.v6.how')||'{}').easyScout;}catch{}
    return was&&!ui.guide?'':`<div class="ez-guide4">① 우리 팀 확인　② 후보 비교　③ FM에서 확인 ${action('dismiss','접기')}</div>`;
  }
  const summerBox=c=>c.slots.summer?'<div class="ez-summer">다음 시즌 기준　<button type="button" data-ndplan data-nav="nsp@plan">보강 계획에서 보기 ›</button></div>':'';
  function today(c){
    const {site,sel}=c, spot=Y.scSlotName(c.d,sel.k), some=c.cards.some(Boolean);
    const guide=guideBox();
    const base=site.mine?`지금 주전 <b>${last(site.mine)}</b>${site.score==null?'':' '+site.score+'점 ('+grade(site.score)+')'}`:'주전 확인 필요';
    return hero(c)+guide+'<div data-ez-toasts></div>'+summerBox(c)+`<div class="ez-today">
      <section class="ez-col4 ez-map4">${h4('어디가 비었나','',tabBtn('rank','조건 바꾸기 ›'))}${field(c)}</section>
      <section class="ez-col4 ez-picks4">${h4('누구를 볼까',base+(some?'<em class="ez-more4"> · 색 숫자는 셋 중 가장 높은 값</em>':''),(c.cards.filter(Boolean).length>1?action('compare','셋을 나란히 비교 ›'):'')+tabBtn('rank',e(sel.k)+' 추천 전체 ›'))}
        ${inside(c)}<div class="ez-choices">${people(c)||'<p>지금 조건에 맞는 추천이 없어요. '+tabBtn('rank','전체 후보 보기 ›')+'</p>'}</div>
        ${row(action('profile','선수 자세히 · '+last(c.pick?.pl)+' ›'),compareCall(),'ez-pfoot')}
        ${box('profile','선수 자세히 · '+last(c.pick?.pl),profile(c,c.pick),'ez-expanded')}</section>
      <section class="ez-col4 ez-do4">${h4('지금 FM에서 할 일')}<div>${todo(c)}</div>${action('stage','계약과 영입 단계 보기　→','','ez-primary')}
        <div class="ez-flow4">${h4('영입 진행','',tabBtn('pool','후보 명단 ›'))}${flow(c)}</div></section>
      </div><div class="ez-under"><section>${h4('남은 계약','짧을수록 데려오기 쉬워요',tabBtn('timing','자유계약 ›'))}${contracts(c)}</section>
        <section>${h4('세 가지 길',spot+' 자리를 채우는 다른 방법')}${paths(c)}</section>
        <section class="ez-news">${h4('지난번 이후')}<div class="ez-news4" data-ez-changes></div></section></div>`;
  }
  function rankCard(c,r,i,attrs){
    if(!r)return `<div class="ez-blank">${i+1}번 칸 · ${i?'아래 표에서 후보를 고르세요.':'추천할 선수 없음'}</div>`;
    const p=r.pl;
    const info=attrs.map(x=>{const v=x.cells.find(k=>k.id===p.key);return `<span>${e(x.label)} <b>${v?.mark||''}${e(v?.text||'–')}</b></span>`;}).join('');
    return `<article class="ez-card sc-r2" style="--pc:${colors[i]}">
      ${row('<b>'+(i?i+1+'번 칸 · 교체 가능':'1위 · 고정')+'</b>',button('cmpadd','비교에 담기',p.key,'cmp-add'))}
      ${row(portrait(p)+action('pick','<strong>'+e(p.name)+'</strong><small>'+valid(p.club)+'</small>',p.key),check(p))}
      ${bar(c,r)}<div class="ez-attrs">${info||miss}</div>
      ${row('<b>'+delta(c,r)+'</b>'+Y.scReachTag(c.d,p),price(c,p))}
      <p>${r.ev.flags?.some(f=>f[0]==='near')?'옆 자리에서 전환 · 적응 확인':facts(c,p,1)+' · '+valid(Y.scContract(p))}</p>
    </article>`;
  }
  function rankPage(c){
    const attrs=attributes(c,c.cards.filter(Boolean).map(r=>r.pl)).slice(0,3);
    const cards=[0,1,2].map(i=>rankCard(c,c.cards[i],i,attrs)).join('');
    const first=c.cards[0], base=c.site.score;
    const d0=c.d;
    const list=c.site.main.map((r,i)=>{
      const p=r.pl;
      const swap=[1,2].map(n=>action('swap'+n,n+1+'번',p.key,'',r===first||!first||r===c.cards[n]?'disabled':'')).join('');
      return `<div class="ez-entry ${c.pick===r?'ez-current':''}">
        <b>${i+1}</b>${check(p)}${action('pick',e(p.name)+'<small>'+valid(p.pos)+' · '+delta(c,r)+'</small>'+Y.scReachTag(d0,p),p.key)}
        <b>${grade(r.ev.total)}</b>${price(c,p)}<div>${action('open','i',p.key,'ez-i',`aria-label="${e(p.name)} 선수 창 열기" title="능력치 · 기록 보기"`)}${swap}</div></div>`;
    }).join('');
    return answer(c,Y.scSlotName(c.d,c.sel.k)+' · '+(first?'추천 1위 <em>'+e(first.pl.name)+'</em>':'추천 조건을 확인하세요'),
      (base!=null?'주전 '+last(c.site.mine)+' '+base+'점 · ':'')+'2·3번 칸은 아래 목록에서 바꿀 수 있어요.')+
      conditions(c)+`<div class="ez-cards">${cards}</div>
      <div class="ez-rank">${pitch(c)}<section class="ez-panel ez-list">
        ${label(2,Y.scSlotName(c.d,c.sel.k)+' · '+c.site.main.length+'명',compareCall())}
        <div class="ez-scroll">${list||tabBtn('kw','조건으로 찾기')}</div></section>
        <section class="ez-panel ez-side">${label(3,'선수 자세히')}${profile(c,c.pick)}</section>
      </div>${compareBox(c)}`;
  }

  // Manual order belongs to this career. A temporary table sort never overwrites it.
  function boardRows(c){
    const {S,M}=c, index=new Map((M.all||[]).map(p=>[p.key,p]));
    for(const p of M.pool||[])index.set(p.key,p);
    // sl-open-v1: a man who has joined us leaves FM's lists, so find him in our own squad by name.
    const ours=new Map((M.mine||[]).map(p=>[p.name,p]));
    const initial=Object.keys(S.board).filter(k=>S.board[k]).sort((a,b)=>(S.board[a].pr||99)-(S.board[b].pr||99));
    const order=Array.from(new Set([...(Array.isArray(S.easyOrder)?S.easyOrder:[]),...initial])).filter(k=>Object.hasOwn(S.board,k)&&S.board[k]);
    return order.map((k,i)=>{
      const b=S.board[k], p=index.get(k)||ours.get(String(b.name||'').replace(/\s+/g,' ').trim()), gone=p?.mine?null:p?.moved||b.easyGone;
      return {k,p,b,i,gone,joined:!gone&&!!(p?.mine||b.st==='done'),name:p?.name||b.name||miss,group:b.slSlot||p?.groups[0]||'미정',
        age:p?.age,fee:p?.value,months:p?.months,st:b.st};
    });
  }
  function sorted(rows){
    const col=ui.sort;
    if(!ui.dir||!col)return rows;
    return rows.slice().sort((a,b)=>{
      const x=a[col],y=b[col];
      if(x==null||y==null)return (x==null)-(y==null);
      return (typeof x==='string'?x.localeCompare(y,'ko'):x-y)*ui.dir;
    });
  }
  function boardPage(c){
    const rows=boardRows(c),moved=rows.filter(x=>x.gone);
    const filtered=rows.filter(x=>!ui.stage||ui.stage===x.st);
    const split=!ui.stage;   // a stage filter shows its own men in the list
    const visible=sorted(filtered.filter(x=>!x.gone&&!(split&&x.joined))), away=sorted(filtered.filter(x=>x.gone)), joined=split?sorted(filtered.filter(x=>x.joined)):[];
    const item=filtered.find(x=>x.k===ui.board)||visible[0]||joined[0]||away[0];
    const head=(k,t)=>action('sort',t+(ui.sort!==k||!ui.dir?' ↕':ui.dir===1?' ↑':' ↓'),k);
    const header=`<div class="ez-tr ez-th"><span>순위</span><span>비교</span>${head('name','선수')}${head('group','자리')}${head('age','나이')}${head('fee','몸값')}${head('months','계약')}<b>단계</b></div>`;
    const slotOf={GK:'GK',CB:'CB',FB:'RB',DM:'CDM',CM:'CM',AM:'CAM',W:'RW',ST:'ST'};
    function under(x){
      const {p,gone}=x;
      if(gone)return `<small>→ ${e(gone.to||p?.raw.club||miss)} · ${date(gone.at)||miss}</small>`;
      if(!p)return '<small>지금 FM 명단에 없어 자료를 못 읽어요</small>';
      const keys=mods.cmp?.slotKeys?.(slotOf[p.groups[0]]||'CM')||[];
      const top=p.attrs&&keys.length?(mods.cmp.rows?.([p],keys,c.H)||[]).sort((a,b)=>b.values[0]-a.values[0]).slice(0,3).map(a=>e(a.label)+' '+e(a.cells[0].text)).join(' · '):'';
      const played=p.raw.apps>0?p.raw.apps+'경기'+(p.rating?' · 평점 '+p.rating.toFixed(2):''):'';
      return `<small>${e(p.mine?'우리 팀':p.club||'소속 '+miss)}${top?' · '+top:played?' · '+played:p.mine?'':' · 능력치는 스카우트 보고 뒤'}</small>`;
    }
    function entry(x){
      const {k,p,i,name,gone}=x;
      // sl-open-v1: the name and the ⓘ both open the player window (our men: squad drawer, others: scout sheet)
      const open=!p?'':p.mine?`data-pid="${e(p.name)}"${p.raw.id!=null?` data-puid="${e(p.raw.id)}"`:''}`:`data-ez="open" data-arg="${e(p.key)}"`;
      const label=gone?`<s>${e(name)}</s>`:e(name);
      const who=p?`<button type="button" class="ez-name" ${open} title="${e(name)} 선수 창 열기">${label}</button><button type="button" class="ez-i" ${open} aria-label="${e(name)} 선수 창 열기" title="능력치 · 기록 보기">i</button>`:`<b class="ez-name">${label}</b>`;
      const arrows=(down,t)=>action(down?'down':'up',t,k,'',`aria-label="${e(name)} ${down?'내리기':'올리기'}" ${(down?i===rows.length-1:!i)?'disabled':''}`);
      const stage=Object.entries(stages).map(([a,t])=>`<option value="${a}" ${x.st===a?'selected':''}>${t}</option>`).join('');
      const fee=p&&money(p)!==miss?money(p):`<small title="FM이 이 선수 몸값을 알려 주지 않았어요. 막 팀을 옮겼거나 스카우트 보고가 없을 때 그래요.">${p?'몸값 미공개':'–'}</small>`;
      return `<div class="ez-tr ${x===item?'ez-current':''} ${gone?'ez-moved':''}" data-ez-id="${e(k)}">
        <span><b>${i+1}</b>${arrows(false,'▲')}${arrows(true,'▼')}</span>
        ${p&&!p.mine?check(p):'<span>–</span>'}<div class="ez-who">${p?portrait(p):''}<div><span>${who}</span>${under(x)}</div></div>
        <span>${e(x.group)}</span><span>${x.age||'–'}</span><b>${fee}</b>
        <span>${p?valid(Y.scContract(p)):'–'}</span>
        <select data-ez-move="${e(k)}" aria-label="${e(name)} 진행 단계">${stage}</select>
      </div>`;
    }
    let table=visible.map(entry).join('');
    if(ui.group){
      const grouped=new Map();
      for(const x of visible){if(!grouped.has(x.group))grouped.set(x.group,[]);grouped.get(x.group).push(x);}
      table=[...grouped].map(([k,group])=>`<details data-ez-group="${e(k)}" ${ui.closed?.has(k)?'':'open'}><summary>${e(k)} · ${group.length}명</summary>${group.map(entry).join('')}</details>`).join('');
    }
    // Finished business sits folded under the live list: men we signed, then men another club took.
    const done=joined.length?box('sl-joined','영입 완료 · '+joined.length+'명',joined.map(entry).join(''),'ez-joined'):'';
    const transfer=away.length?box('sl-moved','다른 구단 이적 · '+away.length+'명',away.map(entry).join(''),'ez-transfers'):'';
    const selected=item?.p, r=c.site.main.find(r=>r.pl.key===item?.k);
    const detail=selected?profile(c,r,selected):'<p>'+e(item?.name||'목록에서 선수를 선택하세요.')+(item?' · 최신 자료 '+miss:'')+'</p>';
    return answer(c,'우리 보드 · 관심 순위 <em>'+rows.length+'명</em>', '이름이나 ⓘ를 누르면 선수 창이 열려요. ▲▼로 순서를 저장하세요. 영입한 선수와 다른 구단으로 간 '+moved.length+'명은 아래에 접혀 있어요.')+
      `<div class="ez-board"><section class="ez-panel">
        <div class="ez-controls">${action('stage','전체','',ui.stage?'':'ez-on')}${Object.keys(stages).map(k=>action('stage',stages[k]+' '+rows.filter(x=>x.st===k).length,k,ui.stage===k?'ez-on':'')).join('')}
          ${action('group',ui.group?'순위순':'자리별 묶기')}${button('sclview','단계별','stage')}${button('sclview','자리별 1·2·3','lane')}${action('legacy','메모 ›')}${compareCall()}</div>
        <div class="ez-boardtable"><div>${header}${table||'<p>이 단계에 남아 있는 선수가 없어요.</p>'}${done}${transfer}</div></div></section>
        <aside>${detail}${steps(c)}</aside></div>`;
  }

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
  function selectSlot(k,i){
    state.scSlot=k;state.scMore=false;state.scAnsPrev=null;
    ui.sideKey=k;ui.side=Number(i||0);refresh();
  }
  root.addEventListener('change',ev=>{
    const el=ev.target;
    if(el.hasAttribute('data-ez-slot'))selectSlot(el.value,0);
    if(el.hasAttribute('data-ez-move')){Y.scMove(el.dataset.ezMove,el.value);refresh();}
  });
  function sameView(){return state.view==='scout'&&state.data&&active&&Y.careerKey(state.data,'scout')===ui.career;}
  root.addEventListener('click',ev=>{
    if(ev.target.closest('.ez [data-sclview]')){
      ui.open.add('old-board');
      requestAnimationFrame(()=>root.querySelector('.ez-old')?.scrollIntoView({block:'start'}));
    }
    if(ev.target.closest('[data-slp]'))ui.open.add('more');
    const el=ev.target.closest('[data-ez]');
    if(!el||state.view!=='scout')return;
    const op=el.dataset.ez,v=el.dataset.arg;
    if(op==='more')return fold('more');
    if(op==='how'){document.querySelector('[data-v6how="buy"]')?.click();return;}
    if(op==='guide'||op==='dismiss'){
      ui.guide=state.scMapGuide=op==='guide';saveGuide();if(ui.guide)state.scTab='today';refresh();return;
    }
    if(!sameView())return;
    const c=active;
    const {d,ident,sel}=c;
    switch(op){
      case 'slot': return selectSlot(...v.split(':'));
      case 'conditions':return root.querySelector('[data-ez-slot]')?.focus();
      case 'legacy':fold('old-'+c.tab,true);root.querySelector('.ez-old')?.scrollIntoView({block:'start'});return;
      case 'inside':return fold('internal');
      case 'profile':return fold('profile');
      case 'stage':ui.stage=v;state.scTab='board';ui.board='';window.scrollTo(0,0);break;
      case 'reset':{
        const s=Y.scStore(d);s.form='auto';delete s.roles[sel.k];Y.scSave(d,s);
        state.scPurpose='now';state.scUnder=state.scHungry=false;state.scSlot=null;
        if(state.scQ)state.scQ.rank=false;
        ui.swap={};ui.choice={};ui.sideKey='';break;
      }
      case 'compare':mods.scoutfloat?.open(c.cards.filter(Boolean).map(r=>r.pl.key),sel.k);return;
      case 'pick':ui.choice[ident]=v;break;
      case 'swap1':case 'swap2':{
        const i=+op.slice(-1),order=c.cards.map(r=>r?.pl.key),j=order.indexOf(v);
        if(j===0)return;
        if(j>0)order[j]=order[i];
        order[i]=v;ui.swap[ident]=order;ui.choice[ident]=v;break;
      }
      case 'board':ui.board=v;break;
      case 'open':if(c.tab==='board')ui.board=v;refresh();Y.touchScoutOpen?.(v);return;
      case 'sort':ui.dir=v!==ui.sort?-1:ui.dir===-1?1:ui.dir===1?0:-1;ui.sort=v;break;
      case 'group':ui.group=!ui.group;break;
      case 'up':case 'down':{
        const s=Y.scStore(d), order=boardRows({...c,S:s}).map(x=>x.k);
        const i=order.indexOf(v),j=i+(op==='up'?-1:1);
        if(i<0||!order[j])return;
        [order[i],order[j]]=[order[j],order[i]];
        s.easyOrder=order;Y.scSave(d,s);ui.dir=0;ui.board=v;ui.group=false;ui.stage='';break;
      }
      default:return;
    }
    refresh();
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
    const changed=v.querySelector('[data-ez-changes]');
    if(changed){
      const updates=v.querySelector('.scg-card');
      if(updates)changed.appendChild(updates);
      else changed.textContent='지난번 이후 바뀐 후보 없음';
    }
    const guide=document.querySelector('[data-v6how="buy"][aria-expanded="true"]');
    if(!ui.howHandled){ui.howHandled=true;guide?.click();}
    const px=document.querySelector('body[data-px-page="scout"] #pxStage:not(.folded) [data-px="fold"]');
    if(px&&!ui.px){ui.px=true;px.click();}
    if(tab==='today'&&changed&&!ui.visited){ui.visited=true;ui.guide=!!v.querySelector('.ez-guide4');saveGuide();}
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
  var SC_TABS = [['today', '오늘 할 일', ['today']], ['rank', '자리별 추천', ['rank']], ['find', '찾기', ['kw', 'rec', 'sim', 'world']], ['pool', '후보 명단', ['pool', 'evidence', 'follow']], ['board', '영입 보드', ['board', 'cmp', 'blind']], ['free', '자유계약', ['timing']]];
  var SC_SUB = { pool: '전체 목록', evidence: '영입 분석실', kw: '🔑 조건으로 찾기', sim: '🧬 닮은 선수', follow: '★ 팔로우', rec: '🧑‍💼 비서에게 말로', world: '🌍 전체 선수 훑기', board: '📋 자리별 1·2·3순위', cmp: '⚖️ 선수 비교', blind: '🙈 이름 가리고 비교', timing: '🆓 자유계약' };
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
    active=null;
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
