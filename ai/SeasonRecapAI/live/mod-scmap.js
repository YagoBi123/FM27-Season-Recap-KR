// The scouting room is loaded only on entry. Other rooms keep their own
// ranking and the four-player squad comparison. No new history or FM writes.
(function(Y){
 'use strict';
 const S=Y.state,m=Y.mods,v=document.getElementById('view-scout');
 if(!v||m.scmap)return;
 const esc=x=>Y.esc(String(x??'')), norm=x=>String(x||'').trim().normalize('NFC').toLocaleLowerCase();
 const e=(k,t,x='',on=false,a='')=>`<button type="button" data-sm-${k}="${esc(x)}"${on?' class="sm-on"':''} ${a}>${t}</button>`;
 const tab=(k,t)=>`<button type="button" data-sctab="${k}">${t}</button>`;
 const opt=(k,t,cur)=>`<option value="${esc(k)}"${cur===k?' selected':''}>${esc(t)}</option>`;
 const status={watch:'지켜보기',scout:'스카우트',talk:'협상',done:'영입',drop:'포기'};
 const lists={rec:'추천 후보',free:'자유계약',mine:'내 명단'},route={rec:'today',free:'timing',mine:'board'};
 const labels={g:'골',a:'도움',kp:'키패스',int:'가로채기',tkp:'태클 성공률',aer:'공중볼 성공률',svp:'선방률',rating:'평점'};
 const G=['골과 기회','kp','g'],D=['수비와 기회','int','kp'],W=[G,['마무리와 도움','a','g']];
 const questions={LW:W,RW:W,CAM:[G,['기회와 수비','int','kp']],ST:[G,['골과 공중볼','aer','g']],
   CM:[D,['수비 정확도','int','tkp']],CB:[['공중볼과 가로채기','int','aer'],['태클과 공중볼','tkp','aer']],
   RB:[D,['도움과 태클','tkp','a']],GK:[['선방과 평점','svp','rating']]};
 questions.CDM=questions.CM;questions.LB=questions.RB;
 const unit=k=>['g','a','kp','int'].includes(k)?'90분당 '+labels[k]:labels[k];
 const percent=k=>['tkp','aer','svp'].includes(k);
 const fmt=(k,n)=>n==null?'기록 없음':percent(k)?Math.round(n)+'%':Number(n).toFixed(2);
 const pos=k=>Y.DK_KO[k]||k||'자리 미확인';
 const value=t=>!t||/^[-–—]$/.test(t)?'미확인':esc(t);
 const money=p=>Y.scFree(p)?'이적료 없음':value(Y.scMoneyText(p));
 const wage=p=>value(Y.scWageText(p).replace(/\s*p\/w$/i,''));
 const score=r=>r?.s?`<b class="sm-score">${r.s.v}</b>${r.s.tmp?'<small>잠정</small>':''}`:'우리 팀';
 const css=document.createElement('link');css.rel='stylesheet';
 css.addEventListener('error',()=>{cssFailed=true;},{once:true});
 css.href='/v6-scmap.css?'+(document.currentScript?.src.split('?')[1]||'');document.head.appendChild(css);
 let ui,c,cssPending=false,cssFailed=false;
 const metrics=new WeakMap();
 function stats(pl){
  if(!pl)return {};
  if(!metrics.has(pl))metrics.set(pl,m.evidence.scMetrics(c.d,pl));
  return metrics.get(pl);
 }
 function starter(slot,i=0){
  const raw=slot?.st?.[i];if(!raw)return null;
  const id=Y.scId(raw),own=c.M.mine;
  const p=own.find(x=>x.key===id);if(p)return p;
  const matches=own.filter(x=>x.name===Y.cleanName(raw.name));
  return matches.length===1?matches[0]:null;
 }
 function nextClub(d){return [Y.careerKey(d,'scout'),d.club,d.clubJoined,d.season].join('|');}
 function resetFilter(){
  Object.assign(ui,{offset:0,axis:'base',q:'',key:null,group:'',stage:'',order:'score',advanced:false});
 }
 function jump(key){
  const p=c.index.get(key);if(!p)return;
  resetFilter();ui.key=key;ui.slot='';ui.extra=key;ui.compare=false;ui.view='map';
  ui.focus=true;
 }
 function open(d,key){
  if(c&&S.view==='scout'&&v.querySelector('.sm')&&nextClub(d)===ui.id){jump(key);draw();return;}
  S.scMapJump=key;Y.navGo('scout@rank');
 }
 function mount(ctx){
  if(!css.sheet&&!cssFailed){
   if(!cssPending){
    cssPending=true;
    css.onload=()=>{cssPending=false;refresh();};
    css.onerror=()=>{cssPending=false;cssFailed=true;refresh();};
   }
   return;
  }
  const {d,S:book,M,tab,slots}=ctx;
  const id=nextClub(d),list=tab==='board'?'mine':tab==='timing'?'free':'rec';
  if(!ui||ui.id!==id){
   ui={id,slot:'',view:'map',compare:false,tools:false,tryouts:{}};resetFilter();
  }
  if(ui.list!==list||ui.tab!==tab){
   resetFilter();ui.slot='';ui.extra=null;ui.compare=tab==='cmp';ui.list=list;ui.tab=tab;
  }
  if(tab==='rank'&&S.scSlot)ui.slot=S.scSlot;
  if(ui.slot&&!slots.some(x=>x.k===ui.slot))ui.slot='';
  if(!d.club||S.noClub||d.jobless||d.unemployed){
   c=null;v.innerHTML='<section class="card"><h3>스카우팅</h3><p>맡은 구단이 생기면 우리 팀에 필요한 자리와 후보를 보여 드려요.</p></section>';return;
  }
  const model=m.freeag.model(d,M,slots),index=new Map(M.all.map(p=>[p.key,p]));
  const follow=Y.loadJson(Y.careerKey(d,'follow'),{})?.p||{};
  const mine=new Set([...Object.keys(book.board),...Object.keys(follow)]);
  // Keep confirmed transfers after the 45-day filter expires. A name
  // alone must never attach an old memo to a different player.
  let changed=false;
  for(const p of M.pool||M.list){
   const b=book.board[p.key];if(!b||!p.moved)continue;
   const move={at:p.moved.at||'',to:p.moved.to||p.raw.club||''};
   if(b.easyGone?.at!==move.at||b.easyGone?.to!==move.to){b.easyGone=move;changed=true;}
  }
  if(changed)Y.scSave(d,book);
  c={...ctx,id,ui,index,follow,mine,model,starter,select,refresh:draw,score,money};
  if(S.scMapJump){const key=S.scMapJump;delete S.scMapJump;jump(key);}
  if((S.scPurpose||'now')!==ui.purpose){ui.offset=0;ui.purpose=S.scPurpose||'now';}
  const pending=[];
  for(const key of ['world','scchg','follow'])if(!m[key])pending.push(key);
  if(!m.scoutsheet)Y.loadMod('scout-sheet');
  if(!m.dbuy)pending.push('dbuy');
  if(S.scQ?.rank&&!m.search)pending.push('search');
  if(!c.matchOnNow()&&!m.xai)pending.push('xai');
  draw();
  if(pending.length){
   let left=pending.length;
   const again=()=>{if(!--left&&S.view==='scout'&&v.querySelector('.sm')&&c?.d===d)draw();};
   pending.forEach(k=>Y.loadMod(k,again,again));
  }
 }
 function allRows(){
  const {model,M,mine,d}=c,board=c.S.board;
  if(ui.list==='mine'){
   return [...mine].map(k=>model.row(c.index.get(k))).filter(Boolean)
    .filter(r=>!ui.stage||board[r.pl.key]?.st===ui.stage).sort((a,b)=>b.s.v-a.s.v);
  }
  if(ui.list==='free')return model.free.filter(r=>!ui.group||r.pre.k===ui.group);
  const wf=Y.scWorldF(d);
  return model.rows.filter(r=>!c.scWorldOut(r.pl,wf)&&(ui.tab==='pool'||
    (!r.pl.moved&&!r.pl.agreed&&!board[r.pl.key]?.easyGone&&(!r.pl.old||r.pl.sticky||S.scOld)&&(!r.pl.age||r.pl.age<36||S.scOld))));
 }
 function filter(){
  const {d,slots}=c,q=norm(ui.q),s=c.sel=slots.find(x=>x.k===ui.slot);
  let rows=allRows(),mask;
  // Keep the purpose-specific eligibility rules. The displayed recommendation
  // always comes from the same model, including after a purpose change.
  const mode=ui.list==='rec'?c.purpose:'now';
  if(mode!=='now'||s||S.scUnder||S.scHungry||S.scQ?.rank){
   mask=new Map();
   for(const slot of s?[s]:slots){
    let found=Y.scRank(d,slot,mode);
    if(S.scQ?.rank&&m.search)found=found.filter(r=>m.search.passMust(d,r));
    if(m.xai&&!c.matchOnNow())found=m.xai.hungryRank(d,slot,found,mode);
    for(const r of found){
     if(S.scUnder&&!r.ev.under)continue;
     if(s&&ui.list==='rec'&&ui.tab!=='pool'&&mode!=='loan'&&Y.scOver(d,r.pl))continue;
     mask.set(r.pl.key,r);
    }
   }
   rows=rows.filter(r=>mask.has(r.pl.key)||ui.list!=='rec'&&s&&r.pl.groups.includes(s.group));
  }
  if(q)rows=rows.filter(({pl:p,b})=>norm([p.name,p.club,p.pos,pos(b.slot),p.lg].join(' ')).includes(q));
  let hidden=0;
  if(Y.scReachOn()&&ui.list!=='mine')rows=rows.filter(r=>!Y.scDream(d,r.pl)||(++hidden,false));
  if(ui.order==='date')rows.sort((a,b)=>(a.pre?.dd??1e6)-(b.pre?.dd??1e6));
  else if(ui.order==='value')rows.sort((a,b)=>(a.pl.value??Infinity)-(b.pl.value??Infinity));
  else if(labels[ui.order])rows.sort((a,b)=>(stats(b.pl)[ui.order]??-Infinity)-(stats(a.pl)[ui.order]??-Infinity));
  const extra=c.index.get(ui.extra);
  if(extra){
   const i=rows.findIndex(x=>x.pl.key===extra.key);
   if(i<0)rows.unshift(extra.mine?{pl:extra,b:{slot:slots.find(s=>s.st.some(p=>Y.scId(p)===extra.key))?.k}}:c.model.row(extra));
   else ui.offset=Math.floor(i/60)*60;
  }
  if(ui.offset>=rows.length)ui.offset=0;
  const page=rows.slice(ui.offset,ui.offset+60);
  const active=page.find(x=>x.pl.key===ui.key)||page[0];ui.key=active?.pl.key;
  Object.assign(c,{rows,page,active,hidden,mask});
 }
 function tools(){
  const {d,S:book,M,sel}=c,LC=c.scLabCur(d),FO=book.form||'auto',lab=c.scLabX(d);
  const forms=['auto',...(LC?['lab']:[]),...Y.SC_FORM_LIST];
  return `<details class="sm-tools" data-sm-fold="tools" ${ui.tools?'open':''}>
   <summary>전술·후보 설정</summary><div class="sm-line">
   <label>우리 전술 <select data-scform>${forms.map(k=>opt(k,k==='auto'?'FM 지금 전술 · '+(Y.formNow(d)||'자동'):k==='lab'?'전술 연구실 계획 · '+(LC.name||LC.form):k,FO)).join('')}</select></label>
   ${!sel?'자리를 고르면 역할도 바꿀 수 있어요.':lab?lab.head(sel.k):`<label>역할 <select data-scrole="${esc(sel.k)}">${['',...c.scRolesFor(sel.group)].map(k=>opt(k,k?Y.SC_ROLES[k][0]:'자동',book.roles?.[sel.k]||'')).join('')}</select></label>`}
   ${tab('pool','전체 목록')}${tab('evidence','영입 분석실')}${tab('follow','팔로우 관리')}
   ${e('old','지난 후보 포함','',!!S.scOld)}${e('under','저평가만','',!!S.scUnder)}${!c.matchOnNow()&&m.xai?m.xai.hungryButton(d,c.rows.filter(r=>c.mask?.get(r.pl.key)?.ev.xhChip).length):''}${c.capaSeg(d)||''}
   </div><div class="sm-line sm-funnel">후보 ${M.list.length} · 주전보다 나음 ${c.model.rows.filter(r=>r.b.up>0).length} · 내 명단 ${c.mine.size} · FM 읽기만</div>${c.scSrcBar(M)}<div class="sc-subt"></div></details>`;
 }
 function header(){
  const {d,M,slots,hidden}=c,wm=Y.scWorldMeta(d);
  const wa=wm?.date?String(wm.date).slice(0,10):'아직 안 읽음';
  const names=Object.entries(lists).map(([k,t])=>e('tab',t+(k==='mine'?' <small>'+c.mine.size+'</small>':''),k,k===ui.list,'aria-pressed="'+(k===ui.list)+'"')).join('');
  const busy=c.matchOnNow();
  const scan=`<details class="sm-scan" data-sm-fold="scan" ${ui.scan?'open':''}>
    <summary>전체 선수 훑기 · 새로고침 <small>${esc(wa)}</small></summary>
    <div class="ez ez-scan"><div class="ez-scan-w">${m.world?.mini(d)||'훑기 준비 중'}</div>
     <div class="ez-scan-f">${m.scoutEasy.fresh(d,M)}</div></div>
    ${busy?'<small>경기가 끝나면 전체 선수를 읽을 수 있어요.</small>':''}${tab('world','훑을 범위와 기록')}</details>`;
  const links=tab('kw','조건으로 찾기')+tab('sim','닮은 선수')+tab('rec','비서에게 말로')+tab('world','전체 선수 훑기');
  return `<header class="sc-head" data-ez-room="${esc(c.tab)}">
   <div class="sm-nav"><nav aria-label="스카우팅 목록">${names}</nav><span>이적 예산 <b>${value(d.market?.transferBudget)}</b></span>${scan}</div>
   <div class="sm-line sm-slots">${e('slot','전체','',!ui.slot)}${slots.map(s=>e('slot',esc(pos(s.k))+(s.lv==='bad'?'<small>급함</small>':''),s.k,s.k===ui.slot,'title="'+esc((s.why||[]).join(' · '))+'"')).join('')}</div>
   <div class="sm-line sm-filters">
    <div class="sm-q"><input type="search" aria-label="선수, 구단, 자리 찾기" data-sm-find placeholder="선수, 구단, 자리 찾기" value="${esc(ui.q)}"><div>${links}</div></div>
    ${ui.list==='rec'?`<select aria-label="영입 목적" data-sm-purpose>${c.SC_PURPOSE.map(([k,t])=>opt(k,t,c.purpose)).join('')}</select>`:''}
    ${ui.list==='mine'?tab('follow','팔로우 관리'):`<label class="sm-reach"><input type="checkbox" role="switch" data-sm-reach ${Y.scReachOn()?'checked':''}>올 만한 선수만${hidden?' · '+hidden+'명 숨김':''}</label>`}
    ${tools()}<span class="sm-spacer"></span>
    ${e('showcmp','비교 '+c.picks.length+'/3','',ui.compare)}${tab('blind','이름 가리기')}
   </div>
   ${c.sel?c.scAnsBar(d,c.sel)||'':''}
   ${ui.list==='free'?freeNav():''}
   ${ui.list==='rec'&&ui.slot&&ui.tab!=='pool'&&c.purpose!=='loan'?'<div class="sm-line"><small>예산이 넘는 선수는 전체 목록에 있어요.</small>'+tab('pool','전체 목록')+'</div>':''}
   ${ui.list==='mine'?mineNav():''}
   ${ui.tab==='pool'?'<p>전체 목록 · 다른 팀으로 간 선수와 지난 후보도 여기에만 남겨요.</p>':''}
  </header>`;
 }
 function freeNav(){
  const f=m.freeag;
  return `<div class="sm-line" data-fa>${e('group','전체 계약','',!ui.group)}
   ${f.order.map(k=>e('group',esc(f.groups[k][0])+' '+c.model.free.filter(r=>r.pre.k===k).length,k,ui.group===k,'title="'+esc(f.groups[k][1])+'"')).join('')}
   ${e('order','가까운 날짜순','date',ui.order==='date')}</div>
   <p>${ui.group?esc(f.groups[ui.group][1])+' · ':''}계약 가능일은 추정이에요. 실제 협상과 보상금은 FM에서 확인하세요.</p>`;
 }
 function mineNav(){return '<div class="sm-line">'+e('board','메모 · 자리별 · 단계별','',ui.board)+'</div>';}
 function axes(){
  const q=questions[ui.slot]||W;
  return [
   {id:'base',t:'실력과 올 가능성',x:'올 가능성 · 추정',y:'실력 / 40',read:r=>[r.rch?.unk||!r.rch?null:2-r.rch.lv,r.s?.c[0]],range:[0,2,0,40],ends:['꿈','올 만함']},
   ...q.map(([t,x,y])=>({id:y+'-'+x,t,x:unit(x),y:unit(y),read:r=>[stats(r.pl)[x],stats(r.pl)[y]],metric:true})),
   {id:'price',t:'실력과 가격',x:'몸값',y:'실력 / 40',read:r=>[Y.scFree(r.pl)?0:r.pl.value,r.s?.c[0]],cash:true},
   {id:'date',t:'언제 열리나',x:'협상까지 · 일',y:'실력 / 40',read:r=>[r.pre&&r.pre.k!=='unk'?Math.max(0,r.pre.dd):null,r.s?.c[0]]}
  ];
 }
 function graph(){
  const aa=axes(),a=aa.find(x=>x.id===ui.axis)||aa[0];
  const dots=[],other=[];
  for(const r of c.page){
   const [x,y]=a.read(r);
   if(!Number.isFinite(y)||!Number.isFinite(x)&&a.id!=='base'){other.push(r);continue;}
   dots.push({x,y,r});
  }
  const mine=a.metric?starter(c.sel):null;
  if(mine&&!dots.some(o=>o.r.pl===mine)){
   const [x,y]=a.read({pl:mine});
   if([x,y].every(Number.isFinite))dots.push({x,y,r:{pl:mine},mine:true});
  }
  const x=dots.map(o=>o.x).filter(Number.isFinite),y=dots.map(o=>o.y);
  const [lo,hi,bot,top]=a.range||[0,Math.max(1,...x),0,a.metric?Math.max(1,...y):40];
  const high=a.cash?Y.moneyShown?.(hi)||Math.round(hi).toLocaleString('ko-KR'):Number(hi.toFixed(2));
  const ends=a.ends||['0',high];
  const cap=ui.slot?pos(ui.slot):lists[ui.list];
  const missing=other.length?`<p>${other.length}명은 ${a.metric?'기록이나 출전이 부족해요':a.cash?'몸값이 없어요':'협상 가능일을 확인해야 해요'}. 아래 표에서는 모두 볼 수 있어요.</p>`:'';
  const points=dots.map(o=>{
   // A separate unknown column avoids presenting an absent estimate as low.
   const xx=o.x==null?0:(a.id==='base'?.21:0)+(o.x-lo)/(hi-lo)*(a.id==='base'?.79:1);
   const yy=1-(o.y-bot)/(top-bot),p=o.r.pl,k=p.key,me=o.mine;
   const tip=[p.name,me?'우리 주전':'추천도 '+o.r.s.v+(o.r.s.tmp?' 잠정':''),a.x+' '+(a.id==='base'?o.r.rch?.unk?'미확인':o.r.rch?.t:a.cash?Y.scMoneyText(p):+o.x.toFixed(2)),a.y+' '+(+o.y.toFixed(2))].join(' · ');
   return `<button type="button" class="sm-dot${me?' sm-own':''}" data-sm-${me?'pick':'dot'}="${esc(k)}" data-x="${xx}" data-y="${yy}" aria-label="${esc(tip)}" aria-pressed="${k===ui.key}" title="${esc(tip)}" style="left:${100*xx}%;top:${100*yy}%"><span>${me?'◆':o.r.s.v}</span></button>`;
  }).join('');
  const count=c.rows.length;
  return `<section class="sm-map sm-card">
   <div class="sm-line"><h3>${esc(cap)} <b>${count}명</b></h3>${count>60?pager():''}</div>
   <div class="sm-line sm-axes">${aa.map(x=>e('axis',x.t,x.id,x===a)).join('')}</div>
   ${ui.list==='rec'&&c.purpose==='loan'?'<p>23세 이하 · 이번 시즌 덜 뛴 선수를 찾아요.</p>':''}
   ${points?`<div class="sm-chart"><div class="sm-y">${esc(a.y)}</div><div class="sm-plot">
     <span class="sm-max">${+top.toFixed(2)}</span><span class="sm-min">${bot}</span>
     <div class="sm-dots">${points}</div>
     <div class="sm-ticks">${a.id==='base'?'<span>미확인</span><span>꿈</span><span>어려움</span><span>올 만함</span>':`<span>${esc(ends[0])}</span><span>${esc(ends[1])}</span>`}</div>
    </div><div class="sm-x">${esc(a.x)}</div></div>`:
    `<div class="sm-blank">${c.page.length?'이 축에서 두 값이 확인되는 후보가 없어요.':c.purpose==='loan'?'임대로 노려볼 23세 이하 후보가 아직 없어요.':c.purpose==='future'&&ui.slot==='GK'?'26세 이하 골키퍼 후보가 아직 없어요.':'이 조건에 맞는 후보가 없어요.'}
    ${e(c.page.length?'axis':'clear',c.page.length?'실력과 올 가능성 보기':'조건 초기화','base')}</div>`}
   <div class="sm-tip" aria-live="polite">${points?'<b class="sm-name">'+esc(c.active?.pl.name)+'</b> · 숫자는 추천도예요. 점을 누르거나 방향키로 살펴보세요.':''}</div>${missing}
  </section>`;
 }
 function pager(){return `<div class="sm-line sm-page">
   ${ui.offset?e('prev','이전'):''}<span>${ui.offset+1}–${ui.offset+c.page.length} / ${c.rows.length}</span>
   ${ui.offset+60<c.rows.length?e('more','더 보기'):''}</div>`;}
 // Move labels away from one another without changing the underlying value.
 // A leader joins each displaced point to its original coordinate.
 function arrange(){
  const area=v.querySelector('.sm-dots');
  if(!area||!css.sheet||!area.clientWidth)return;
  const width=area.clientWidth,height=area.clientHeight,placed=[],lines=[];
  area.querySelectorAll('.sm-name').forEach(x=>x.remove());
  area.querySelector('svg')?.remove();
  const nodes=[...area.querySelectorAll('button')];
  // Keep coincident points near their real position. Fill short horizontal
  // rows first within each reach band. The active value has first choice.
  if(!height||height>600||width>2000)return;
  const distance=(a,b,x,y)=>(x-a)**2+((y-b)*1.4)**2;
  const fits=(x,y,r)=>placed.every(p=>(p.x-x)**2+(p.y-y)**2>=(r+p.r+1.25)**2);
  const ordered=nodes.slice().sort((a,b)=>Number(b.matches('[aria-pressed=true],.sm-own'))-Number(a.matches('[aria-pressed=true],.sm-own')));
  for(let n=0;n<ordered.length;n++){
   const el=ordered[n],x=+el.dataset.x*width,y=+el.dataset.y*height;
   const featured=n<5||el.matches('.sm-own')||ordered.length<=12;
   let r=featured?14:6,xx=x,yy=y;
   if(!fits(x,y,r)){
    let best=Infinity;
    const step=r*2+2;
    // Search outwards and stop as soon as another ring cannot win.
    for(let a=1;a<=24&&(step*a)**2<=best;a++){
     for(let i=-a;i<=a;i++)for(let j=-a;j<=a;j++){
      if(Math.max(Math.abs(i),Math.abs(j))!==a)continue;
      const u=x+i*step,t=y+j*step;
      if(u<0||u>width||t<0||t>height)continue;
      const dd=distance(x,y,u,t);
      if(dd<best&&fits(u,t,r)){xx=u;yy=t;best=dd;}
     }
    }
    lines.push(`<path d="M${x} ${y}L${xx} ${yy}"/>`);
   }
   el.classList.toggle('sm-mini',!featured);
   el.style.left=xx+'px';el.style.top=yy+'px';
   placed.push({x:xx,y:yy,el,r});
  }
  if(lines.length)area.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true" width="100%" height="100%" fill="none" stroke="currentColor">${lines.join('')}</svg>`);
  const taken=[];
  // Even a dense cluster needs a readable, keyboard-reachable name.
  // Omit a label here if it would hide another point. The caption
  // under the plot carries the current selection independently.
  for(const p of placed){
   if(taken.length>=5)break;
   const el=p.el,k=el.dataset.smDot||el.dataset.smPick;
   const name=c.index.get(k)?.name;if(!name)continue;
   const w=Array.from(name).reduce((s,x)=>s+(/[^\x00-\xff]/.test(x)?14:9),4);
   const y=p.y;
   for(const x of [p.x+p.r+5,p.x-p.r-5-w]){
    if(x<0||x+w>width||placed.some(q=>Math.abs(y-q.y)<q.r+11&&q.x+q.r>=x&&q.x-q.r<=x+w)||
      taken.some(q=>Math.abs(q.y-y)<24&&q.x<=x+w+3&&q.x+q.w+3>=x))continue;
    const label=document.createElement('span');label.className='sm-name';label.setAttribute('aria-hidden','true');
    label.textContent=name;label.style.cssText='left:'+x+'px;top:'+y+'px';area.appendChild(label);
    taken.push({x,y,w});break;
   }
  }
 }
 function file(r){
  if(!r)return `<aside class="sm-card sm-file"><h3>선수 파일</h3><p>${ui.list==='mine'?'관심 있는 선수를 추천 후보에서 내 명단에 담아 보세요.':ui.list==='free'?'계약 기간이 알려진 후보가 없으면 이 목록이 비어 있어요.':'FM에서 선수나 스카우트 명단을 열어 본 뒤 새로고침해 보세요.'}</p>${ui.list==='rec'?tab('kw','조건으로 찾기'):e('tab','추천 후보 보기','rec')}</aside>`;
  const p=r.pl,k=p.key,slot=c.sel||r.slot||c.slots.find(x=>x.k===r.b.slot);
  const own=p.mine,vs=own?null:starter(slot),b=c.S.board[k],f=m.freeag;
  const detail=`<div class="sm-id"><div><small>선수 파일 · ${esc(pos(slot?.k||p.pos))}</small>
   <h3>${esc(p.name)}</h3><span>${esc([p.age?p.age+'세':'',p.club||(!own&&Y.scFree(p)?'소속 팀 없음':'소속 미확인'),p.lg||p.raw.division].filter(Boolean).join(' · '))}</span></div>
   <div class="sm-grade">${own?'':'<small>추천도</small>'}${score(r)}</div></div>`;
  const why=own?'':`<div class="sm-parts">${f.parts.map(([t,n],i)=>`<span>${esc(t)}<b>${r.s.c[i]} <small>/ ${n}</small></b></span>`).join('')}</div>`;
  const note=r.pre?f.when(r,c.model.now):null;
  const term=note?`<p>${esc(f.groups[r.pre.k][0])} · ${esc(note.join(' · '))}${r.pre.comp?' · 보상금 가능':''}</p>`:'';
  const steps=own?'':`<div class="sm-line sm-actions">
    ${e('add',b?b.own&&b.st==='watch'&&!b.memo&&!b.pr?'명단에서 빼기':'내 명단 · '+status[b.st]:'+ 내 명단에 담기',k,!b)}
    ${compareButton(p)}${slot&&/^i[1-9]\d*$/.test(k)?`<button type="button" data-yejump="${esc(k)}" data-yeslot="${esc(slot.k)}">깊은 분석</button>`:''}
   </div>`;
  const reach=r.rch&&!r.rch.unk?r.rch.t:'올 가능성 미확인';
  const flags=p.moved?'다른 팀으로 이적':p.agreed?'이적 합의':p.old?'이전 기록 · '+p.old:Y.scBlocked(p)?'영입 조건 확인':reach;
  const plan=slot?.why?.join(' · ');
  const known=r.s?.tmp?'공개 능력치가 부족해 잠정 추천도예요. ':'';
  return `<aside class="sm-card sm-file" tabindex="-1" aria-label="선수 파일" data-sm-key="${esc(k)}">
   ${detail}${why}${own?'':`<details><summary>${esc(known+flags)} · 계산 근거</summary>
   <p>${esc(plan||'이 자리의 선수 수와 남은 계약을 봤어요.')}</p><p>${esc(r.rch?.tip||'협상 가능성은 FM에서 확인하세요.')}</p>
   <p>${r.pre?'계약을 기다린다고 보고 주급과 보상금을 봤어요.':'주급과 몸값을 남은 예산에 견줬어요.'} 실제 이적료와 주급은 협상에 따라 달라져요.</p></details>`}
   <div class="sm-money"><span>몸값 <b>${money(p)}</b></span><span>주급 <b>${wage(p)}</b></span><span>계약 만료 <b>${Y.scFree(p)?'해당 없음':value(p.raw.contract?.slice(0,10))}</b></span></div>${term}
   ${steps}
   ${!own?`<div class="sm-line sm-links">${e('follow',c.follow[k]?'팔로우 해제':'팔로우',k)}
    <button type="button" data-scp="${esc(k)}">보고서·메모</button>${b?.memo?'<span>'+esc(b.memo)+'</span>':''}</div>`:compareButton(p)}
   ${vs?`<h4>우리 주전 · ${esc(vs.name)}과 비교</h4>`:''}
   ${m.evidence.scStats(c.d,p,vs,slot)}
   ${!own?f.attrHtml(c.d,p,slot,vs):''}
  </aside>`;
 }
 function compareButton(p){
  const on=c.picks.includes(p.key);
  return e('compare',on?'비교에서 빼기':'비교 담기',p.key,on,'aria-label="'+esc(p.name)+(on?' 비교에서 빼기':' 비교 담기')+'" aria-pressed="'+on+'"');
 }
 function heat(){
  if(!c.page.length)return '';
  const cols=ui.slot==='GK'?['svp','aer','rating']:['g','a','kp','tkp','rating'];
  const max=cols.map(k=>Math.max(0,...c.page.map(r=>stats(r.pl)[k]??0)));
  const body=c.page.map((r,i)=>{
   const p=r.pl,st=stats(p);
   const sub=[p.age?p.age+'세':'',p.club||'',p.lg||p.raw.division||'',pos(r.b.slot),p.old?'이전 기록':'',p.moved?'이적':'',p.agreed?'합의':''].filter(Boolean).join(' · ');
   return `<tr data-sm-row="${esc(p.key)}" class="${p.key===ui.key?'sm-current':''}"><th scope="row">
    <span class="sm-no">${ui.offset+i+1}</span> ${e('pick',esc(p.name),p.key)}<small>${esc(sub)}${st.low?' · 출전 적음':''}</small>
    ${chips(r)}${r.pre&&ui.list==='free'?'<small>'+esc(m.freeag.when(r,c.model.now).join(' · '))+'</small>':''}</th>
    <td>${score(r)}${p.mine?'':e('add',c.S.board[p.key]?'✓ 내 명단':'+ 담기',p.key)}</td>${cols.map((k,i)=>`<td style="--weight:${max[i]&&st[k]!=null?Math.round(st[k]*15/max[i]):0}%">${fmt(k,st[k])}</td>`).join('')}
    <td>${money(p)}</td><td>${e('compare',c.picks.includes(p.key)?'✓':'＋',p.key,c.picks.includes(p.key),'aria-label="'+esc(p.name)+' 비교"')}</td></tr>`;
  }).join('');
  return `<section class="sm-card sm-table"><div class="sm-line"><h3>후보 기록</h3><span>항목을 누르면 정렬돼요. 진할수록 이 표에서 높은 값이에요.</span></div>
   <table><thead><tr><th>선수</th>${['score',...cols,'value'].map(k=>'<th>'+e('order',esc(k==='score'?'추천도':k==='value'?'몸값':unit(k))+(ui.order===k?(k==='value'?' ↑':' ↓'):''),k)+'</th>').join('')}<th>비교</th></tr></thead><tbody>${body}</tbody></table>
   ${c.rows.length>60?pager():''}</section>`;
 }
 function comparison(){
  const cards=c.picks.map(k=>{
   const p=c.index.get(k),r=c.model.row(p);
   return `<section>${e('pick',esc(p.name),k)} ${score(r)}
    <p>${esc([p.club,p.pos].filter(Boolean).join(' · '))} · ${money(p)} · 주급 ${wage(p)}</p>
    ${Object.entries(labels).map(([id])=>`<div><span>${unit(id)}</span><b>${fmt(id,stats(p)[id])}</b></div>`).join('')}
    ${compareButton(p)}</section>`;
  }).join('');
  return `<section class="sm-card sm-cmp"><div class="sm-line"><h3>선수 비교 · ${c.picks.length}/3</h3>
   ${tab('blind','이름 가리고 비교')}${e('showcmp','닫기')}</div>
   ${cards?'<div>'+cards+'</div>':'선수 파일이나 아래 표에서 비교할 선수를 세 명까지 담으세요.'}</section>`;
 }
 function chips(r){
  const row=c.mask?.get(r.pl.key)||r.b;
  if(!row?.ev)return '';
  const flags=(row.ev.flags||[]).map(x=>[x[1],x[2]]);
  if(row.ev.loanWhy)flags.unshift(['✈️ 임대 후보',row.ev.loanWhy]);
  if(r.pl.moved)flags.unshift(['이적',r.pl.moved.to]);
  if(!flags.length)return '';
  return '<div class="sm-chips">'+flags.slice(0,3).map(([n,t])=>`<em class="sc-ch" title="${esc(t||n)}">${esc(n)}</em>`).join('')+
    (flags.length>3?`<span class="sc-rest" title="${esc(flags.slice(3).map(x=>x[0]).join(' · '))}">+${flags.length-3}</span>`:'')+'</div>';
 }
 function watch(){
  if(ui.list!=='rec'||c.purpose!=='now')return '';
  const w=c.rows.slice(5).filter(r=>r.b.ev?.wb&&!Y.scBlocked(r.pl)).slice(0,3);
  if(!w.length)return '';
  return `<div class="sc-watch sm-card"><p class="sc-wbh">성적은 있지만 능력치를 몰라요. FM에서 스카우트를 보내 확인해 보세요.</p><ul>
    ${w.map(r=>'<li>'+e('pick',esc(r.pl.name),r.pl.key)+' '+esc(r.pl.lg||r.pl.club)+' · 추천도 '+score(r)+'</li>').join('')}</ul></div>`;
 }
 function bottom(){
  const {S:book,M,model,d}=c;
  const own=ui.list==='free'?`<section class="sm-card"><h3>계약이 끝나 가는 우리 선수</h3>${model.own.map(o=>`<p>${e('pick',esc(o.x.name),o.x.key)} · ${esc(o.x.raw.contract.slice(0,10))} 만료 · 해외 구단 ${o.dd>0?'D-'+o.dd:'협상 가능'}</p>`).join('')||'1년 안에 계약이 끝나는 선수가 없어요.'}</section>`:'';
  const board=ui.list==='mine'&&ui.board?'<div class="sm-legacy">'+c.scBoardTab(d,M,book)+'</div>':'';
  const changes=m.scchg?.html(d,M,c)||'';
  return board+own+changes+(ui.list==='mine'?c.modPiece('xfer','log',[d]):'');
 }
 function draw(keep=false){
  if(!c)return;
  filter();
  c.picks=m.cmp.picks(c.d,c.M,c.H).filter(p=>c.index.has(p.key)).slice(0,3).map(p=>p.key);
  const update=keep&&v.querySelector('.sm-main');
  const body=(ui.compare?comparison():'')+`<div class="sm-duo">${graph()}${file(c.active)}</div>${watch()}${heat()}${bottom()}`;
  if(update)update.innerHTML=body;
  else v.innerHTML=`<div class="sm" data-sm-list="${ui.list}">${header()}<div class="sm-main">${body}</div></div>`;
  if(!update&&ui.tools)c.scPipe(c.d,v);
  const dots=v.querySelector('.sm-dots');
  observer?.disconnect();
  if(dots){if(observer)observer.observe(dots);else arrange();}
  if(ui.focus){ui.focus=false;v.querySelector('.sm-file')?.focus({preventScroll:true});}
 }
 const observer=window.ResizeObserver?new ResizeObserver(arrange):null;

 function select(k){
  if(c.page.some(r=>r.pl.key===k)){ui.key=k;ui.extra=null;}
  else jump(k);
  draw();
 }
 function refresh(){if(S.view==='scout'&&S.data)Y.renderScout(S.data);}
 function toggleCompare(k){
  const saved=(S.scCmp||[]).filter(x=>x&&x!=='-');
  const rm=saved.includes(k);
  if(!rm&&(c.picks.length>=3||saved.length>=4)){
   Y.toast('비교','세 명까지 비교해요','비교에서 한 명을 뺀 뒤 담아 주세요. 선수단에서는 네 명까지 볼 수 있어요.');return;
  }
  m.cmp.setPicks(c.d,c.H,rm?saved.filter(x=>x!==k):[...saved,k]);
  draw();
 }
 function add(k){
  const d=c.d,book=Y.scStore(d),b=book.board[k];
  if(!b)c.scBoardAdd(d,k,c.sel?.k);
  else if(b.own&&b.st==='watch'&&!b.memo&&!b.pr){delete book.board[k];Y.scSave(d,book);S.scS=book;}
  else {ui.board=true;S.scTab='board';}
  refresh();
 }
 function follow(k){
  if(!m.follow){Y.loadMod('follow',()=>follow(k));return;}
  const p=c.index.get(k);
  if(c.follow[k])m.follow.unfollow(c.d,'p',k);
  else if(p)m.follow.follow(c.d,'p',k,{...p.raw,name:p.name});
  refresh();
 }
 function tip(el){
  if(!el?.matches('.sm-dot'))return;
  const box=v.querySelector('.sm-tip');if(box)box.textContent=el.title;
 }
 v.addEventListener('focusin',ev=>tip(ev.target));
 v.addEventListener('pointerover',ev=>tip(ev.target));
 v.addEventListener('keydown',ev=>{
  if(!c||!ev.target.closest('.sm'))return;
  if(ev.key==='Escape'&&ui.compare){ui.compare=false;draw();v.querySelector('[data-sm-showcmp]')?.focus();return;}
  if(!ev.target.matches('.sm-dot')||!/^Arrow(Left|Up|Right|Down)$/.test(ev.key))return;
  ev.preventDefault();
  const dots=[...v.querySelectorAll('.sm-dot')],step=/Left|Up/.test(ev.key)?-1:1;
  dots[(dots.indexOf(ev.target)+dots.length+step)%dots.length].focus();
 });
 v.addEventListener('toggle',ev=>{
  const k=ev.target.dataset?.smFold;
  if(!c||!k||!v.contains(ev.target))return;
  ui[k]=ev.target.open;
  if(k==='tools'&&ui.tools&&!ev.target.querySelector('.slpipe'))c.scPipe(c.d,v);
 },true);
 v.addEventListener('input',ev=>{
  if(!c||!ev.target.matches('[data-sm-find]'))return;
  ui.q=ev.target.value;ui.offset=0;ui.extra=null;draw(true);
 });
 v.addEventListener('change',ev=>{
  if(!c)return;
  const a=ev.target.dataset;
  if('smPurpose'in a){S.scPurpose=ev.target.value;ui.extra=null;refresh();}
  if('smReach'in a){c.scReachSet(ev.target.checked);ui.offset=0;ui.extra=null;draw();}
 });
 v.addEventListener('click',ev=>{
  const summary=ev.target.closest('details[data-sm-fold]>summary');
  if(summary)ui[summary.parentNode.dataset.smFold]=!summary.parentNode.open;
  const b=ev.target.closest('.sm button');if(!c||!b)return;
  const a=b.dataset;
  if(a.smTab){S.scTab=route[a.smTab];S.scSlot='';refresh();return;}
  if(a.smDot||a.smPick){
   const k=a.smDot||a.smPick;
   select(k);
   if(a.smDot)[...v.querySelectorAll('[data-sm-dot]')].find(x=>x.dataset.smDot===k)?.focus({preventScroll:true});
   else v.querySelector('.sm-file')?.scrollIntoView({block:'nearest'});
   return;
  }
  if(a.smAdd)return add(a.smAdd);
  if(a.smFollow)return follow(a.smFollow);
  if(a.smCompare)return toggleCompare(a.smCompare);
  if('smShowcmp'in a)ui.compare=!ui.compare;
  else if('smBoard'in a)ui.board=!ui.board;
  else if(a.smAxis)ui.axis=a.smAxis;
  else if('smSlot'in a){S.scSlot=ui.slot=a.smSlot;ui.axis='base';ui.offset=0;ui.extra=null;}
  else if('smClear'in a){resetFilter();ui.slot=S.scSlot='';ui.extra=null;S.scPurpose='now';S.scUnder=S.scHungry=false;refresh();return;}
  else if('smMore'in a||'smPrev'in a){ui.offset+=('smMore'in a?60:-60);ui.extra=null;}
  else if(a.smOrder){ui.order=a.smOrder;ui.offset=0;ui.extra=null;}
  else if('smGroup'in a){ui.group=a.smGroup;ui.offset=0;ui.extra=null;}
  else if('smOld'in a)S.scOld=!S.scOld;
  else if('smUnder'in a){S.scUnder=!S.scUnder;refresh();return;}
  else return;
  draw();
  if('smShowcmp'in a)v.querySelector('.sm-cmp [data-sm-showcmp],.sm-filters [data-sm-showcmp]')?.focus();
  if('smMore'in a||'smPrev'in a)v.querySelector('.sm-map')?.scrollIntoView({block:'nearest'});
 });
 m.scmap={mount,open};
})(window.YG);
