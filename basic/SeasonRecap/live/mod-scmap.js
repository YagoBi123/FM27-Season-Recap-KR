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
 const pos=k=>Y.DK_KO[k]||k||'자리 모름';
 const value=t=>!t||/^[-–—]$/.test(t)?'모름':esc(t);
 // These are FM display amounts, never raw wages or midpoints. Preserve the
 // written currency; moneyShown always chooses either £ or 원 for the save.
 // Round in hundredths before division so £1345000 shows as £1.35M.
 function shortMoney(text){
  const t=String(text??'').trim(),s=t.replace(/\s+/g,'');
  if(!s)return '모름';
  if(/^\d+$/.test(s))return value(Y.moneyText(c.d,t));
  const won=/[₩원조억만천]/.test(s)&&/^₩?\d[\d,.천백만억조]*원?$/.test(s);
  const m=!won&&s.match(/^([A-Z]{0,3}[$£€¥])(\d+(?:,\d{3})*(?:\.\d+)?|\d+,\d{1,2})(?:[KMB]|bn)?$/i);
  if(!won&&!m)return value(t);
  const n=Y.parseMoney(s);
  if(!Number.isFinite(n)||n<0)return value(t);
  const unit=(by,label)=>(Math.round(n/(by/100))/100).toLocaleString('en-US')+label;
  if(won)return n>=1e12?unit(1e12,'조 원'):n>=1e8?unit(1e8,'억 원'):n>=1e4?unit(1e4,'만 원'):n+'원';
  return esc(m[1])+(n>=1e9?unit(1e9,'B'):n>=1e6?unit(1e6,'M'):n>=1e3?unit(1e3,'K'):n);
 }
 const feeText=p=>Y.scFree(p)?'이적료 없음':Y.scMoneyText(p);
 function money(p){
  const [lo,hi]=String(feeText(p)).split(' ~ '),a=shortMoney(lo);
  if(!hi)return a;
  const b=shortMoney(hi);
  return a===b?'약 '+a:a+'~'+b;
 }
 const wage=p=>shortMoney(Y.scWageText(p).replace(/\s*p\/w$/i,''));
 const score=r=>r?.s?`<b class="sm-score">${r.s.v}</b>${r.s.tmp?'<small>잠정</small>':''}`:'우리 팀';
 const css=document.createElement('link');css.rel='stylesheet';
 css.addEventListener('error',()=>{cssFailed=true;},{once:true});
 css.href='/v6-scmap.css?'+(document.currentScript?.src.split('?')[1]||'');document.head.appendChild(css);
 let ui,c,cssPending=false,cssFailed=false,returnPitch;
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
 function ability(r){
  const p=r.pl,role=(c.mask?.get(p.key)||r.b)?.ev?.role;
  return `<button type="button" class="sc-ai" data-scai="${esc(p.key)}"${role?' data-scrole="'+esc(role)+'"':''}
   title="능력치 보기 · 누르면 고정" aria-label="${esc(p.name)} 능력치 보기">ⓘ</button>`;
 }
 // Only the scouting room needs the signing history and age labels.
 function scBoardOver(p){return !!(c.age && p.age>=c.age);}
 function scLoanIn(d){
  const players=new Set();
  for(const t of d.market?.arrivals||[])if(t?.loan&&t.player)players.add(Y.cleanName(t.player));
  return players;
 }
 function scNewIn(d){
  // sc-fill-v1: signed in the last 30 days
  const players=new Set(),now=Date.parse(String(d.gameDate||'').slice(0,10));
  for(const t of d.market?.arrivals||[]){
   if(!t?.player)continue;
   const at=Date.parse(String(t.date||'').slice(0,10));
   if(at&&now>=at&&now-at<=30*864e5)players.add(Y.cleanName(t.player));
  }
  return players;
 }
 function ageRule(p){
  return !p.mine&&scBoardOver(p)?'구단 방침 '+c.age+'세 이상':'';
 }
 function starterMark(p,pitch=false){
  if(!p)return '';
  const d=c.d, loan=p.raw?.loanedIn ?? (c.loanIn??=scLoanIn(d)).has(p.name);
  const leaving=loan?null:c.scLeave(d,p);
  let label,reason;
  if(leaving){
   const when=leaving.days?'계약 D-'+leaving.days:'계약 만료일';
   label=pitch?'만료':when;
   reason=when+(leaving.no?' · 재계약 거부':'');
  }else if(loan)label='임대';
  else if((c.newIn??=scNewIn(d)).has(p.name))label='새로 옴';
  else return '';
  return ` <span data-sm-status title="${esc(reason||label)}">${esc(label)}</span>`+
   (!pitch&&leaving?.no?' <small>재계약 거부</small>':'');
 }
 function recentHits(d){
  // Read this career's saved results only when pool is already available.
  // A single player can match several searches. A later save can have future hits.
  if(!m.pool?.load)return 0;
  const hits=m.pool.load(d)?.hits,now=Date.parse(d.gameDate);
  if(!hits||!Number.isFinite(now))return 0;
  const people=new Set();
  for(const k in hits){
   const dt=now-Date.parse(hits[k]),at=k.lastIndexOf('|');
   if(dt>=0&&dt<=7*864e5&&at>=0&&at<k.length-1)people.add(k.slice(at+1));
  }
  return people.size;
 }
 function nextClub(d){return [Y.careerKey(d,'scout'),d.club,d.clubJoined,d.season].join('|');}
 function resetFilter(){
  Object.assign(ui,{offset:0,axis:'auto',limit:12,q:'',key:null,group:'',stage:'',order:'score',advanced:false});
 }
 function jump(key){
  const p=c.index.get(key);if(!p)return;
  resetFilter();ui.paths=false;ui.key=key;ui.slot=S.scSlot='';ui.extra=key;ui.compare=false;ui.view='map';
  ui.focus=true;
 }
 function open(d,key){
  if(c&&S.view==='scout'&&v.querySelector('.sm')&&nextClub(d)===ui.id){jump(key);draw();return;}
  S.scMapJump=key;Y.navGo('scout@rank');
 }
 // Enter once. A subsequent "전체", a redraw or an explicit position wins.
 function firstPitch(ctx){
  if(ui.slot)return;
  const urgent=Y.urgList(ctx.slots).find(s=>s.lv==='bad');
  if(!urgent)return;
  const place=ctx.H.scLayout(ctx.slots).findIndex(o=>o.s.k===urgent.k&&!o.s.st?.[o.i]?.name);
  Object.assign(ui,{slot:urgent.k,place,axis:'auto',offset:0,limit:12,extra:null});
  S.scSlot=urgent.k;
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
   ui={id,slot:'',view:book.mapView==='pitch'?'pitch':'map',compare:false,tools:false,tryouts:{}};resetFilter();
   if(returnPitch?.id===id)Object.assign(ui,returnPitch);
   returnPitch=null;
  }
  // Enter a position once, without carrying over an old file exception
  // or search. Keep the search with the filters the back button restores.
  const incoming=tab==='rank'&&S.scAnsPrev?.openMap;
  if(incoming){
   delete S.scAnsPrev.openMap;
   if(ui.list==='rec')S.scAnsPrev.mapQuery??=ui.q;
  }
  const entering=ui.list!==list||ui.tab!==tab||incoming;
  if(entering){
   ui.view=book.mapView==='pitch'?'pitch':'map';
   ui.original=false;ui.fitMsg='';
   resetFilter();ui.hide=false;ui.slot='';ui.extra=null;ui.compare=tab==='cmp';ui.paths=false;ui.list=list;ui.tab=tab;if(list==='rec'&&ctx.purpose!=='now')ui.order='purpose';
  }
  if(tab==='rank')ui.slot=S.scSlot||'';
  if(S.scPathJump&&list==='rec'){
   const k=S.scPathJump;delete S.scPathJump;
   resetFilter();ui.extra=null;ui.slot=S.scSlot=k;ui.place=null;ui.paths=true;ui.compare=false;
  }
  if(list!=='rec'||!ui.slot||!slots.some(s=>s.k===ui.slot))ui.paths=false;
  if(!ui.extra&&book.mapView==='pitch')ui.view='pitch';
  if(ui.slot&&!slots.some(x=>x.k===ui.slot))ui.slot='';
  if(!d.club||S.noClub||d.jobless||d.unemployed){
   c=null;v.innerHTML='<section class="card"><h3>스카우팅</h3><p>맡은 구단이 생기면 우리 팀에 필요한 자리와 후보를 보여 드려요.</p></section>';return;
  }
  if(entering&&ui.view==='pitch'&&!S.scMapJump)firstPitch(ctx);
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
  const resume=c?.id===id&&c.d!==d&&c.tab===tab&&c.sel?.k===(ui.slot||undefined)?ui.key:null;
  c={...ctx,id,ui,index,follow,mine,model,starter,select,refresh:draw,score,money,resume};
  c.starterMark=starterMark;
  c.age=list==='rec'&&tab!=='pool'?ctx.scBoardAge(d):null;
  c.hits=recentHits(d);
  if(S.scMapJump){const key=S.scMapJump;delete S.scMapJump;jump(key);}
  if((S.scPurpose||'now')!==ui.purpose){
   ui.limit=12;ui.offset=0;ui.purpose=S.scPurpose||'now';
   if(ui.list==='rec')ui.order=ui.purpose==='now'?'score':'purpose';
  }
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
   const custom=new Map(manual().map((k,i)=>[k,i]));
   return [...mine].map(k=>model.row(c.index.get(k))).filter(Boolean)
    .filter(r=>!ui.stage||(board[r.pl.key]?.st||'watch')===ui.stage)
    .sort((a,b)=>ui.order==='manual'?custom.get(a.pl.key)-custom.get(b.pl.key):b.s.v-a.s.v);
  }
  if(ui.list==='free')return model.free.filter(r=>!ui.group||r.pre.k===ui.group);
  const wf=Y.scWorldF(d);
  return model.rows.filter(r=>!c.scWorldOut(r.pl,wf)&&(ui.tab==='pool'||
    (!r.pl.moved&&!r.pl.agreed&&!board[r.pl.key]?.easyGone&&(!r.pl.old||r.pl.sticky||S.scOld)&&(!r.pl.age||r.pl.age<36||S.scOld))));
 }
 function matches({pl:p,b},q){
  return norm([p.name,p.club,p.pos,pos(b.slot),p.lg].join(' ')).includes(q);
 }
 function ranking(d,slot,mode){
  let found=Y.scRank(d,slot,mode);
  if(S.scQ?.rank&&m.search)found=found.filter(r=>m.search.passMust(d,r));
  if(m.xai&&!c.matchOnNow())found=m.xai.hungryRank(d,slot,found,mode);
  return found;
 }
 // A selected pitch cell is the destination of a manual click. For a
 // multi-place plan apply the same list, search and filters to EACH vacancy.
 // Never include the extra row opened from a file outside the filters.
 function fitRows(){
  const q=norm(ui.q),rec=ui.list==='rec',mode=rec?c.purpose:'now';
  const rows=q?allRows().filter(r=>matches(r,q)):allRows();
  const advanced=rec&&(mode!=='now'||S.scUnder||S.scHungry||S.scQ?.rank);
  const masks=new Map();
  return {rows,accept(r,slot){
   if(!rec)return r.pl.groups.includes(slot.group);
   if(!advanced){
    const fit=c.model.forGroup(r.pl,slot.group);
    return !!fit&&!fit.ev.wb&&fit.ev.fit!=null;
   }
   if(!masks.has(slot.k)){
    const ids=new Set();
    for(const x of ranking(c.d,slot,mode)){
     if(x.ev.wb||x.ev.fit==null||S.scUnder&&!x.ev.under)continue;
     if(mode==='value'&&m.dbuy&&!x.dv?.n)continue;
     ids.add(x.pl.key);
    }
    masks.set(slot.k,ids);
   }
   return masks.get(slot.k).has(r.pl.key);
  }};
 }
 function filter(){
  const {d,slots}=c,q=norm(ui.q),s=c.sel=slots.find(x=>x.k===ui.slot);
  let rows=allRows(),mask;
  // Keep the purpose-specific eligibility rules. The displayed recommendation
  // always comes from the same model, including after a purpose change.
  const rec=ui.list==='rec',mode=rec?c.purpose:'now';
  if(!rec&&s)rows=rows.filter(r=>r.pl.groups.includes(s.group));
  if(rec&&(mode!=='now'||s||S.scUnder||S.scHungry||S.scQ?.rank)){
   mask=new Map();
   for(const slot of s?[s]:slots){
    for(const r of ranking(d,slot,mode)){
     if(S.scUnder&&!r.ev.under)continue;
     if(s&&ui.list==='rec'&&ui.tab!=='pool'&&mode!=='loan'&&Y.scOver(d,r.pl))continue;
     if(mode==='value'&&m.dbuy&&!r.dv?.n)continue;
     const prev=mask.get(r.pl.key);
     if(!prev||(mode==='value'?r.dv?.k>prev.dv?.k:r.ev.total>prev.ev.total))mask.set(r.pl.key,r);
    }
   }
   rows=rows.filter(r=>mask.has(r.pl.key));
   if(ui.order==='purpose'&&mode!=='now'){
    // Purpose changes eligibility and ordering, not the shared 0–100 score.
    const priority=r=>mode==='value'?r.dv?.k||0:r.ev.wb?-2:Y.scBlocked(r.pl)?-1:r.ev.total;
    rows.sort((a,b)=>priority(mask.get(b.pl.key))-priority(mask.get(a.pl.key)));
   }
  }
  if(q)rows=rows.filter(r=>matches(r,q));
  let hidden=0;
  // Each row already has scReach from freeag.model. Read the option once
  // for this draw, including the funnel, instead of reopening it per player.
  c.reachOn=Y.scReachOn();
  if(c.reachOn&&ui.list!=='mine')rows=rows.filter(r=>r.rch?.lv!==2||(++hidden,false));
  if(ui.order==='date')rows.sort((a,b)=>(a.pre?.dd??1e6)-(b.pre?.dd??1e6));
  else if(ui.order==='value')rows.sort((a,b)=>(a.pl.value??Infinity)-(b.pl.value??Infinity));
  else if(labels[ui.order])rows.sort((a,b)=>(stats(b.pl)[ui.order]??-Infinity)-(stats(a.pl)[ui.order]??-Infinity));
  // Preserve the order chosen by the user inside each group. An age
  // policy changes the order of the shortlist, never a player's score.
  if(c.age){
   const first=[],last=[];
   for(const r of rows)(scBoardOver(r.pl)?last:first).push(r);
   rows=first.concat(last);
  }
  const extra=c.index.get(ui.extra);
  if(extra){
   const i=rows.findIndex(x=>x.pl.key===extra.key);
   if(i<0)rows.unshift(extra.mine?{pl:extra,b:{slot:slots.find(s=>s.st.some(p=>Y.scId(p)===extra.key))?.k}}:c.model.row(extra));
   else ui.offset=Math.floor(i/60)*60;
  }
  if(c.resume){
   if(!ui.extra&&ui.key===c.resume&&rows.length>60){
    const at=rows.findIndex(r=>r.pl.key===c.resume);
    if(at>=0)ui.offset=Math.floor(at/60)*60;
   }
   c.resume=null;
  }
  if(ui.offset>=rows.length){ui.limit=12;ui.offset=0;}
  const page=rows.slice(ui.offset,ui.offset+60);
  const active=page.find(x=>x.pl.key===ui.key)||page[0];ui.key=active?.pl.key;
  Object.assign(c,{rows,page,active,hidden,mask});
 }
 // Same candidate subset as the switch, before paging. Don't rank all slots just for a counter.
 function underLabel(){
  const n=c.mask&&c.rows.reduce((n,r)=>n+(c.mask.get(r.pl.key)?.ev.under?1:0),0);
  return '저평가만'+(n==null?'':' '+n+'명');
 }
 function lessPlayed(){
  if(ui.list!=='rec'||c.matchOnNow()||!m.xai)return '';
  // No all-position scan until a filter is selected. An unknown count
  // must not appear as zero. null is reserved by hungryButton for loading.
  const n=c.mask?c.rows.reduce((n,r)=>n+(c.mask.get(r.pl.key)?.ev.xhChip?1:0),0):'';
  return m.xai.hungryButton(c.d,n);
 }
  function scAnsBar(d, sel) {
    var P = S.scAnsPrev; if (!P || !sel || P.k !== sel.k) return '';
    var back = P.pur !== 'now' || P.under || P.hungry || P.rank || P.mapQuery;
    if (!back && !P.why) return '';
    return '<div class="sc-ansbar">' + (P.why ? '<span>🚨 <b>' + esc(Y.scSlotName(d, sel.k)) + '</b> · ' + esc((sel.why || []).join(' · ') || P.why) + '</span>' : '<span>지금 주전감 기준으로 보고 있어요</span>') + (back ? '<button type="button" class="ghost sm" data-scansback>↩ 원래 조건: ' + esc([P.pur !== 'now' ? ((c.SC_PURPOSE.filter(function (x) { return x[0] === P.pur; })[0] || [])[1] || '') : '', P.under ? '저평가만' : '', P.hungry ? '적게 뛴 선수만' : '', P.rank ? '필수 조건' : '', P.mapQuery ? '검색어' : ''].filter(Boolean).join(' · ')) + '</button>' : '') + '</div>';
  }
 function tools(){
  const {d,S:book,M,sel}=c,LC=c.scLabCur(d),FO=book.form||'auto',lab=c.scLabX(d);
  const forms=['auto',...(LC?['lab']:[]),...Y.SC_FORM_LIST];
  return `<details class="sm-tools" data-sm-fold="tools" ${ui.tools?'open':''}>
   <summary>전술·후보 설정</summary><div class="sm-line">
   <label>우리 전술 <select data-scform>${forms.map(k=>opt(k,k==='auto'?'FM 지금 전술 · '+(Y.formNow(d)||'자동'):k==='lab'?'전술 연구실 계획 · '+(LC.name||LC.form):k,FO)).join('')}</select></label>
   ${!sel?'자리를 고르면 역할도 바꿀 수 있어요.':lab?lab.head(sel.k):`<label>역할 <select data-scrole="${esc(sel.k)}">${['',...c.scRolesFor(sel.group)].map(k=>opt(k,k?Y.SC_ROLES[k][0]:'자동',book.roles?.[sel.k]||'')).join('')}</select></label>`}
   ${e('intro','처음 사용 안내')}<button type="button" data-ndplan data-nav="nsp@plan">다음 시즌 기준 보기</button>
   ${tab('pool','전체 목록')}${tab('evidence','영입 분석실')}${tab('follow','팔로우 관리')}
   ${ui.list==='rec'?e('old','지난 후보 포함','',!!S.scOld)+e('under',underLabel(),'',!!S.scUnder):''}${lessPlayed()}${c.capaSeg(d)||''}
   </div><div class="sm-line sm-funnel">후보 ${M.list.length} · 주전보다 나음 ${c.model.rows.filter(r=>r.b.up>=12&&(!c.reachOn||r.rch?.lv!==2)&&!Y.scOver(d,r.pl)).length} · 내 명단 ${c.mine.size} · FM 읽기만</div>${c.scSrcBar(M)}<div class="sc-subt"></div></details>`;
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
  const badge=c.hits?`<button type="button" data-sctab="kw" data-sm-new title="저장한 검색에 새 후보 ${c.hits}명 · 이번 주">새 후보 ${c.hits}명</button>`:'';
  const links=tab('kw','조건으로 찾기')+tab('sim','닮은 선수')+tab('rec','비서에게 말로')+tab('world','전체 선수 훑기')+tab('young','유망주 50');
  return `<header class="sc-head" data-ez-room="${esc(c.tab)}">
   <div class="sm-nav"><nav aria-label="스카우팅 목록">${names}</nav><span>이적 예산 <b>${value(d.market?.transferBudget)}</b></span>${scan}</div>
   <div class="sm-line sm-slots">${e('slot','전체','',!ui.slot)}${slots.map(s=>e('slot',esc(pos(s.k))+(s.lv==='bad'?'<small>급함</small>':''),s.k,s.k===ui.slot,'title="'+esc((s.why||[]).join(' · '))+'"')).join('')}</div>
   <div class="sm-line sm-filters">
    <div class="sm-q"><input type="search" aria-label="선수, 구단, 자리 찾기" data-sm-find placeholder="선수, 구단, 자리 찾기" value="${esc(ui.q)}">${badge}<div>${links}</div></div>
    ${ui.list==='rec'?`<select aria-label="영입 목적" data-sm-purpose>${c.SC_PURPOSE.map(([k,t])=>opt(k,t,c.purpose)).join('')}</select>`:''}
    ${ui.list==='mine'?tab('follow','팔로우 관리'):`<label class="sm-reach"><input type="checkbox" role="switch" data-sm-reach ${c.reachOn?'checked':''}>올 만한 선수만${hidden?' · '+hidden+'명 숨김':''}</label>`}
    ${ui.list==='rec'&&c.sel?e('paths',ui.paths?'세 가지 길 접기':'살까 · 그냥 갈까 · 키울까','',ui.paths,'aria-expanded="'+!!ui.paths+'"'):''}
    ${tools()}<span class="sm-spacer"></span>
    <div class="sm-line sm-switch" role="group" aria-label="보기">
     ${e('view','지도','map',ui.view==='map')}${e('view','전술판','pitch',ui.view==='pitch')}</div>
    ${e('showcmp','비교 '+c.picks.length+'/3','',ui.compare)}${tab('blind','이름 가리기')}
   </div>
   ${ui.list==='rec'&&c.purpose!=='now'?e('order','목적에 맞는 순서','purpose',ui.order==='purpose'):''}
   ${ui.list==='rec'&&c.sel?scAnsBar(d,c.sel)||'':''}
   ${S.scMapGuide?'<div class="sm-line">자리와 선수를 골라 우리 주전과 비교해요. FM 선발은 바뀌지 않아요.'+e('guide','접기')+'</div>':''}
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
   <p>${ui.group?esc(f.groups[ui.group][1])+' · ':''}계약 가능일은 추정이에요. 실제 협상과 보상금은 FM에서 확인해 주세요.</p>`;
 }
 function manual(){
  const book=c.S,entered=[...c.mine].sort((a,b)=>(book.board[b]?.pr||0)-(book.board[a]?.pr||0));
  return [...new Set([...(Array.isArray(book.easyOrder)?book.easyOrder:[]),...entered])].filter(k=>c.mine.has(k));
 }
 function shift(k,dir){
  const order=manual(),i=order.indexOf(k),j=i+dir;
  if(i<0||!order[j])return;
  [order[i],order[j]]=[order[j],order[i]];
  const st=Y.scStore(c.d);st.easyOrder=order;Y.scSave(c.d,st);c.S=S.scS=st;
  ui.order='manual';ui.key=k;ui.extra=k;draw();
 }
 function mineNav(){
  const box=c.S.board;
  const count=k=>[...c.mine].filter(x=>box[x]?.st===k||!box[x]&&k==='watch').length;
  const gaps=[...c.mine].filter(x=>!c.index.has(x)||c.index.get(x)?.mine);
  return `<div class="sm-line sm-stage">${e('stage','전체','',!ui.stage)}
   ${Object.entries(status).map(([k,t])=>e('stage',t+' '+count(k),k,ui.stage===k)).join('')}
   ${e('order','내 순서','manual',ui.order==='manual')}${e('board','메모 · 자리별 · 단계별','',ui.board)}
   </div>${!gaps.length?'':`<details><summary>후보 목록에 없는 선수 ${gaps.length}명</summary>
    ${gaps.map(k=>'<p>'+esc(box[k]?.name||c.follow[k]?.n)+' · '+(status[box[k]?.st]||'팔로우')+' '+esc(box[k]?.memo)+'</p>').join('')}</details>`}`;
 }
 function stage(p,b){
  if(!b)return '';
  const k=esc(p.key);
  return `<div class="sm-line sm-step">
   ${ui.list==='mine'?e('up','위로',p.key)+e('down','아래로',p.key):''}
   <label>진행 단계 <select data-sm-move="${k}">${Object.entries(status).map(([v,t])=>opt(v,t,b.st)).join('')}</select></label>
   <button type="button" data-scpr="${k}" aria-label="우선순위 바꾸기">${'★'.repeat(Math.min(3,Math.max(0,b.pr||0)))||'☆'} 우선순위</button>
   </div>`;
 }
 function axes(){
  const q=questions[ui.slot]||W,skill=r=>r.s?.c[0];
  // The zero fee for a player without a club is known. A missing public
  // valuation or an unresolved negotiation rule supplies no coordinate.
  const price=p=>Y.scFree(p)?0:p.value>0?p.value:null;
  const opens=r=>r.pre&&r.pre.k!=='unk'&&Number.isFinite(r.pre.dd)?Math.max(0,r.pre.dd):null;
  const strength='실력';
  return [
   {id:'price',t:'실력과 가격',x:'몸값 중간값',y:strength,read:r=>[price(r.pl),skill(r)],cash:true},
   {id:'date',t:'언제 열리나',x:'협상까지 남은 날',y:strength,read:r=>[opens(r),skill(r)]},
   ...q.map(([t,x,y])=>({id:y+'-'+x,t,x:unit(x),y:unit(y),read:r=>[stats(r.pl)[x],stats(r.pl)[y]],metric:true,xk:x,yk:y})),
   {id:'base',t:'실력과 올 가능성',x:'올 가능성 · 추정',y:strength,
    read:r=>[r.rch?.unk||!r.rch?null:2-r.rch.lv,skill(r)]}
  ];
 }
 function graph(){
  const aa=axes(),time=aa[1];
  const auto=ui.list==='free'&&c.page.filter(r=>!r.pl.mine&&time.read(r).every(Number.isFinite)).length>=5?time:aa[0];
  const a=aa.find(x=>x.id===ui.axis)||auto,base=a.id==='base';
  const dots=[],missing=[];
  for(const r of c.page){
   if(r.pl.mine&&!a.metric)continue;
   const [x,y]=a.read(r);
   if(!Number.isFinite(y)||(!Number.isFinite(x)&&!base)){missing.push(r);continue;}
   dots.push({x,y,r,mine:!!r.pl.mine});
  }
  const mine=a.metric?starter(c.sel):null;
  if(mine&&dots.length&&dots.length<60&&!dots.some(o=>o.r.pl.key===mine.key)){
   const [x,y]=a.read({pl:mine});
   if([x,y].every(Number.isFinite))dots.push({x,y,r:{pl:mine},mine:true});
  }
  const xs=dots.map(o=>o.x).filter(Number.isFinite),ys=dots.map(o=>o.y);
  const lo=!a.metric&&xs.length?Math.min(...xs):0,hi=xs.length?Math.max(...xs):0;
  const min=ys.length?Math.min(...ys):0,max=ys.length?Math.max(...ys):0;
  const pad=Math.max(1,Math.ceil((max-min)*.09));
  const bot=a.metric?0:Math.max(0,min-pad),top=a.metric?Math.max(1,max):Math.min(40,max+pad);
  const axisX=n=>a.cash?(n===0?'0':Y.moneyShown?.(n)||Math.round(n).toLocaleString('ko-KR')):
   a.metric?fmt(a.xk,n):n===0?'오늘':n+'일';
  const axisY=n=>a.metric?fmt(a.yk,n):n;
  const cap=ui.slot?pos(ui.slot):lists[ui.list],count=c.rows.length;
  const keys={ok:'올 만함',hard:'어려움',dream:'꿈',unknown:'모름'};
  const kind=o=>o.mine?'own':(!o.r.rch||o.r.rch.unk?'unknown':['ok','hard','dream'][o.r.rch.lv]||'unknown');
  const legend=Object.keys(keys).filter(k=>k==='ok'||k==='hard'||dots.some(o=>kind(o)===k))
   .map(k=>`<span><i data-sm-chance="${k}" aria-hidden="true"></i>${keys[k]}</span>`).join('');
  const points=dots.map(o=>{
   // Keep a separate column for unknown reach. Equal numerical values in
   // a single-valued domain share the labelled centre, not a fake range.
   const xx=base?(o.x==null?0:.21+o.x*.395):hi===lo ? .5:(o.x-lo)/(hi-lo);
   const yy=1-(o.y-bot)/(top-bot),p=o.r.pl,k=p.key,me=o.mine,ch=kind(o);
   const xt=base?keys[ch]:a.cash?(Y.scFree(p)?'이적료 없음':axisX(o.x)):axisX(o.x);
   const tip=[p.name,me?'우리 팀':'추천도 '+o.r.s.v+(o.r.s.tmp?' 잠정':''),
    a.x+' '+xt,a.y+' '+axisY(o.y),!me&&!base?'올 가능성 '+keys[ch]+' (추정)':'',
    a.metric&&stats(p).low?'출전 적음':''].filter(Boolean).join(' · ');
   return `<button type="button" class="sm-dot${me?' sm-own':''}" data-sm-${me?'pick':'dot'}="${esc(k)}" data-sm-chance="${ch}" data-x="${xx}" data-y="${yy}" aria-label="${esc(tip)}" aria-pressed="${k===ui.key}" title="${esc(tip)}" style="left:${100*xx}%;top:${100*yy}%"><span>${me?'◆':o.r.s.v}</span></button>`;
  }).join('');
  const why=a.metric?'기록 없음':a.cash?'몸값 모름':base?'실력 모름':'협상일 모름';
  const low=a.metric?c.page.filter(r=>!r.pl.mine&&stats(r.pl).low).length:0;
  const notes=[missing.length?why+' '+missing.length+'명':'',low?'출전 적음 '+low+'명':''].filter(Boolean);
  const ticks=base?'<span>모름</span><span>꿈</span><span>어려움</span><span>올 만함</span>':
    hi===lo?`<span>${esc(axisX(hi))}</span>`:`<span>${esc(axisX(lo))}</span><span>${esc(axisX(hi))}</span>`;
  const current=dots.some(o=>o.r===c.active);
  // Nothing has been read from FM yet: there is no condition to clear.
  const none=!points&&ui.list==='rec'&&!c.model.rows.length;
  return `<section class="sm-map sm-card" data-sm-map-axis="${a.id}">
   <div class="sm-line"><h3>${esc(cap)} <b>${count}명</b></h3>${count>60?pager(true):''}</div>
   ${none?'':`<div class="sm-line sm-axes">${aa.map(x=>e('axis',x.t,x.id,x===a,'aria-pressed="'+(x===a)+'"')).join('')}</div>`}
   ${ui.list==='rec'&&c.purpose==='loan'?'<p>23세 이하 · 이번 시즌 덜 뛴 선수를 찾아요.</p>':''}
   ${points?`<div class="sm-chart">
     <div class="sm-scale"><div class="sm-y">${esc(a.y)}</div>
       <div class="sm-legend"><span>올 가능성 추정</span>${legend}${dots.some(o=>o.mine)?'<span>◆ 우리 팀</span>':''}</div></div>
     <div class="sm-plot">
      <span class="sm-max">${esc(axisY(top))}</span><span class="sm-min">${esc(axisY(bot))}</span>
      <div class="sm-dots">${points}</div>
      <div class="sm-ticks">${ticks}</div>
     </div><div class="sm-x">${esc(a.x)}</div>
    </div>`:
    none?`<div class="sm-blank"><b>아직 읽은 선수가 없어요</b><span>FM에서 선수 검색이나 스카우트 명단을 열거나, 전체 선수를 한 번 훑으면 추천이 채워져요.</span>${tab('world','전체 선수 훑기')}</div>`:
    `<div class="sm-blank">${c.page.length?'이 축의 두 값이 모두 확인된 후보가 없어요.':c.purpose==='loan'?'임대로 노려볼 23세 이하 후보가 아직 없어요.':c.purpose==='future'&&ui.slot==='GK'?'26세 이하 골키퍼 후보가 아직 없어요.':'이 조건에 맞는 후보가 없어요.'}
    ${e(c.page.length?'axis':'clear',c.page.length?'실력과 올 가능성 보기':'조건 초기화','base')}</div>`}
   ${points?`<div class="sm-tip" aria-live="polite">${current?'<b class="sm-name">'+esc(c.active.pl.name)+'</b> · ':''}숫자는 추천도예요. 점을 누르거나 방향키로 살펴보세요.</div>`:''}
   ${notes.length?'<p>'+notes.join(' · ')+(missing.length?' · 아래 표에서 확인해 주세요.':'')+'</p>':''}
  </section>`;
 }
 function pager(map=false){
  const next=Math.min(60,c.rows.length-ui.offset-60);
  return `<div class="sm-line sm-page">
   ${ui.offset?e('prev',map?'이전 60명':'이전'):''}<span>${ui.offset+1}–${ui.offset+c.page.length} / ${c.rows.length}</span>
   ${next>0?e('more',map?'다음 '+next+'명':'더 보기'):''}</div>`;
 }
 // Reserve non-overlapping observations at their exact coordinates first.
 // A nudged button must not force a later, unrelated point off its value.
 function arrange(){
  const area=v.querySelector('.sm-dots');
  if(!area||!css.sheet)return;
  const width=area.clientWidth,height=area.clientHeight;
  if(!width||!height)return;
  area.querySelectorAll('.sm-name').forEach(x=>x.remove());
  area.querySelector('svg')?.remove();
  const lines=[],placed=[],waiting=[],nodes=[...area.querySelectorAll('button')];
  const points=nodes.map((el,i)=>{
   const selected=el.getAttribute('aria-pressed')==='true',own=el.classList.contains('sm-own');
   const full=selected||own||i<4||nodes.length<=12;
   return {x:+el.dataset.x*width,y:+el.dataset.y*height,el,r:full?14:6,priority:selected?2:own?1:0};
  });
  // Use the same bounds for circles, squares and their focus rings.
  const gap=(a,b)=>a.r+b.r+1.5;
  const near=(p,q)=>Math.abs(p.x-q.x)<gap(p,q)&&Math.abs(p.y-q.y)<gap(p,q);
  for(const p of points)p.neighbors=points.filter(q=>q!==p&&near(p,q)).length;
  points.sort((a,b)=>b.priority-a.priority||a.neighbors-b.neighbors);
  for(const p of points)(placed.some(q=>near(p,q))?waiting:placed).push(p);
  // The nearest free point lies at an original coordinate or an occupied
  // edge. Only the 60 buttons in this page take part in this small search.
  for(const p of waiting){
   const {x,y}=p,columns=new Set([x]);
   for(const q of placed){
    columns.add(q.x-gap(p,q));columns.add(q.x+gap(p,q));
   }
   let best=Infinity,xx=x,yy=y;
   for(const u of columns){
    const cost=(x-u)**2;
    if(u<0||u>width||cost>=best)continue;
    const busy=placed.filter(q=>Math.abs(q.x-u)<gap(p,q)-.001);
    function tryY(t){
     const d=cost+(y-t)**2;
     if(t<0||t>height||d>=best)return;
     if(busy.some(q=>Math.abs(q.y-t)<gap(p,q)-.001))return;
     best=d;xx=u;yy=t;
    }
    tryY(y);
    if(best>cost)for(const q of busy){tryY(q.y-gap(p,q));tryY(q.y+gap(p,q));}
   }
   if(best<Infinity){
    lines.push(`<path d="M${x} ${y}L${xx} ${yy}"/>`);
    p.x=xx;p.y=yy;
   }
   placed.push(p);
  }
  for(const p of points){
   p.el.classList.toggle('sm-mini',p.r===6);
   p.el.style.left=p.x+'px';p.el.style.top=p.y+'px';
  }
  if(lines.length)area.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true" width="100%" height="100%" fill="none" stroke="currentColor">${lines.join('')}</svg>`);
  const taken=[];
  // Hover and keyboard selection always carry the complete player name.
  for(const p of points){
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
 // Only cite comparable, visible figures, at the precision shown on the card.
 function reason(p,vs,slot){
  const a=stats(p),b=stats(vs);
  const lead=vs&&a.minutes>=450&&b.minutes>=450?m.evidence.scKeys(p,slot).filter(k=>
   a[k]!=null&&b[k]!=null&&+a[k].toFixed(percent(k)?1:2)>+b[k].toFixed(percent(k)?1:2)).slice(0,2):[];
  const urgent=slot?.lv==='bad';
  if(lead.length)return lead.map(unit).join(' · ')+' 기록이 주전보다 높'+(urgent?'고, 보강이 급한 자리예요.':'아요.');
  if(urgent)return '지금 우리 팀에서 보강이 급한 자리예요.';
  if(a.low||b.low)return '출전 시간이 짧아 주전과 견줄 때는 더 지켜봐야 해요.';
  if(Y.scFree(p))return '소속 팀이 없어 이적료가 들지 않는 후보예요.';
  if(!vs)return '비교할 우리 주전이 없어 후보의 공개 정보만 봤어요.';
  return '이 자리에서 공개된 능력치와 영입 조건을 함께 봤어요.';
 }
 // Only the open file. scRoleFit is monotone for the same set of known
 // attributes. Require one role to win even at the least favourable endpoints.
 function roleLine(p,vs,slot){
  if(!slot?.group||!vs?.attrs||!p.attrs||p.mine)return '';
  function ends(x){
   let lo=x,hi=x;
   const ranges=x.attrR||x.raw?.attrR||x.raw?.arng;
   if(ranges)for(const [k,r] of Object.entries(ranges)){
    if(!Array.isArray(r)||r.length!==2||!Number.isInteger(r[0])||!Number.isInteger(r[1])||r[0]<1||r[1]>20||r[0]>r[1]||x.attrs[k]==null)return null;
    if(lo===x){lo={attrs:{...x.attrs}};hi={attrs:{...x.attrs}};}
    lo.attrs[k]=r[0];hi.attrs[k]=r[1];
   }
   return [lo,hi];
  }
  const a=ends(p),b=ends(vs);
  if(!a||!b)return '';
  let best='',lead=0,bestHigh=0,next=0;
  for(const k of c.scRolesFor(slot.group)){
   const x=Y.scRoleFit(a[0],k),y=Y.scRoleFit(b[1],k);
   if(x?.cov!==1||y?.cov!==1)return '';
   const low=x.fit-y.fit;
   const high=(a[0]===a[1]?x:Y.scRoleFit(a[1],k)).fit-(b[0]===b[1]?y:Y.scRoleFit(b[0],k)).fit;
   if(!Number.isFinite(low)||!Number.isFinite(high))return '';
   if(low>lead){next=Math.max(next,bestHigh);best=k;lead=low;bestHigh=high;}
   else next=Math.max(next,high);
  }
  if(!best||lead-next<=1e-8)return '';
  return '<p class="sm-role-line">'+esc(Y.ro(Y.SC_ROLES[best][0]))+' 쓰면 주전보다 가장 많이 앞서요.</p>';
 }
 function compareStarter(slot){return starter(slot,ui.view==='pitch'&&ui.slot===slot?.k?c.H.scLayout(c.slots)[ui.place]?.i||0:0);}
 function file(r){
  if(!r)return `<aside class="sm-card sm-file"><h3>선수 파일</h3><p>${ui.list==='mine'?'관심 있는 선수를 추천 후보에서 내 명단에 담아 보세요.':ui.list==='free'?'계약 기간이 알려진 후보가 없으면 이 목록이 비어 있어요.':'FM에서 선수나 스카우트 명단을 열어 본 뒤 새로고침해 보세요.'}</p>${ui.list==='rec'?tab('kw','조건으로 찾기'):e('tab','추천 후보 보기','rec')}</aside>`;
  const p=r.pl,k=p.key,slot=c.sel||r.slot||c.slots.find(x=>x.k===r.b.slot);
  const own=p.mine,vs=own?null:compareStarter(slot),b=c.S.board[k],f=m.freeag;
  const detail=`<div class="sm-id"><div class="sm-photo" aria-hidden="true">${Y.scFace({...p,clubId:null},'face')}<span>${esc(String(p.name||'?').trim().split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]).join('').toUpperCase())}</span></div><div><small>선수 파일 · ${esc(pos(slot?.k||p.pos))}</small>
   <div class="sm-file-name"><h3>${esc(p.name)}</h3>${ability(r)}</div><span>${esc([p.age?p.age+'세':'',p.club||(!own&&Y.scFree(p)?'소속 팀 없음':'소속 모름'),p.lg||p.raw.division].filter(Boolean).join(' · '))}</span>${c.scCapa(p)}</div>
   <div class="sm-grade">${own?'':'<small>추천도</small>'}${score(r)}</div></div>`;
  const why=own?'':`<div class="sm-parts">${f.parts.map(([t,n],i)=>`<span>${esc(t)}<b>${r.s.c[i]} <small>/ ${n}</small></b></span>`).join('')}</div>`;
  const note=r.pre?f.when(r,c.model.now):null;
  const term=note?`<p>${esc(f.groups[r.pre.k][0])} · ${esc(note.join(' · '))}${r.pre.comp?' · 보상금 가능':''}</p>`:'';
  const steps=own?'':`<div class="sm-line sm-actions">
    ${e('add',b?b.own&&b.st==='watch'&&!b.memo&&!b.pr?'명단에서 빼기':'내 명단 · '+status[b.st]:'+ 내 명단에 담기',k,!b)}
    ${compareButton(p)}${e('follow',c.follow[k]?'팔로우 해제':'팔로우',k)}
    <button type="button" data-scp="${esc(k)}">보고서·메모</button>${slot&&/^i[1-9]\d*$/.test(k)?`<button type="button" data-yejump="${esc(k)}" data-yeslot="${esc(slot.k)}">깊은 분석</button>`:''}
   </div>`;
  const reach=r.rch&&!r.rch.unk?r.rch.t:'올 가능성 모름';
  const flags=p.moved?'다른 팀으로 이적':p.agreed?'이적 합의':p.old?'이전 기록 · '+p.old:Y.scBlocked(p)?'영입 조건 확인':reach;
  const plan=slot?.why?.join(' · '),policy=ageRule(p);
  const known=r.s?.tmp?'공개 능력치가 부족해 잠정 추천도예요. ':'';
  return `<aside class="sm-card sm-file" tabindex="-1" aria-label="선수 파일" data-sm-key="${esc(k)}">
   ${detail}${why}${own?'':`<p class="sm-reason">${esc(reason(p,vs,slot))}</p>
   <details><summary>${esc(known+flags)} · 계산 근거</summary>
   <p>${esc(plan||'이 자리의 선수 수와 남은 계약을 봤어요.')}</p><p>${esc(r.rch?.tip||'협상 가능성은 FM에서 확인해 주세요.')}</p>
   <p>${r.pre?'계약을 기다린다고 보고 주급과 보상금을 봤어요.':'주급과 몸값을 남은 예산에 견줬어요.'} 실제 이적료와 주급은 협상에 따라 달라져요.</p></details>`}
   <div class="sm-money"><span>몸값 <b title="${esc(feeText(p))}">${money(p)}</b></span><span>주급 <b title="${esc(Y.scWageText(p))}">${wage(p)}</b></span><span>계약 만료 <b>${Y.scFree(p)?'해당 없음':value(p.raw.contract?.slice(0,10))}</b></span></div>${term}
   ${policy?`<p data-sm-age>${esc(policy)}은 영입할 수 없어요.</p>`:''}
   ${steps}${stage(p,b)}
   ${own?compareButton(p):chips(r)}
   ${b?.memo?'<details><summary>메모 읽기</summary><p>'+esc(b.memo)+'</p></details>':''}
   ${vs?`<h4>우리 주전 · ${esc(Y.jos(vs.name,"과","와"))} 비교${starterMark(vs)}</h4>`:''}
   ${m.evidence.scStats(c.d,p,vs,slot)}
   ${roleLine(p,vs,slot)}${!own?f.attrHtml(c.d,p,slot,vs):''}
  </aside>`;
 }
 function compareButton(p){
  const on=c.picks.includes(p.key);
  return e('compare',on?'비교에서 빼기':'비교 담기',p.key,on,'aria-label="'+esc(p.name)+(on?' 비교에서 빼기':' 비교 담기')+'" aria-pressed="'+on+'"');
 }
 function heat(){
  if(!c.page.length)return '';
  const cols=ui.slot==='GK'?['svp','rating','aer']:['g','kp','a','rating','tkp'];
  const max=cols.map(k=>Math.max(0,...c.page.map(r=>stats(r.pl)[k]??0)));
  const visible=c.page.slice(0,ui.limit),left=c.page.length-visible.length;
  const size=i=>i<2?'':' class="sm-col'+i+'"';
  const title=k=>k==='score'?'추천도':k==='value'?'몸값':unit(k);
  const body=visible.map((r,i)=>{
   const p=r.pl,st=stats(p),name=esc(p.name),key=esc(p.key),on=!!c.S.board[p.key];
   const info=[p.age?p.age+'세':'',p.club||(Y.scFree(p)?'무소속':''),pos(r.b.slot)].filter(Boolean).join('·');
   const tag=st.low?'출전 적음':p.old?'이전 기록':p.agreed?'합의':r.pre&&ui.list==='free'?m.freeag.when(r,c.model.now)[0]:'';
   // The existing display preference only. Never feed CA/PA to the map, scores or saved rows.
   const policy=ageRule(p);
   const mark=policy?`<em class="sc-ch" data-sm-age>${esc(policy)}</em>`:c.scCapa(p)||(c.mask?.get(p.key)?.ev?.xhChip?chips(r,true):tag?'<em class="sc-ch">'+esc(tag)+'</em>':chips(r,true));
   return `<tr data-sm-row="${key}" class="${p.key===ui.key?'sm-current':''}"><th scope="row">
    <div class="sm-who"><span class="sm-no">${ui.offset+i+1}</span>${e('pick',name,p.key,false,'title="'+name+'" aria-label="'+name+'"')}${ability(r)}${mark}</div><small>${esc(info)}</small></th>
    <td>${score(r)}${p.mine?'':e('add',on?'✓':'담기',p.key,false,'aria-label="'+name+' 내 명단" aria-pressed="'+on+'"')}</td>
    ${cols.map((k,i)=>`<td${size(i)} style="--weight:${max[i]&&st[k]!=null?Math.round(st[k]*15/max[i]):0}%">${fmt(k,st[k])}</td>`).join('')}
    <td class="sm-price">${money(p)}</td><td>${e('compare',c.picks.includes(p.key)?'✓':'＋',p.key,c.picks.includes(p.key),'aria-label="'+name+' 비교"')}</td></tr>`;
  }).join('');
  const order=['score',...cols,'value'];
  return `<section class="sm-card sm-table"><div class="sm-line"><h3>후보 기록</h3>
   <small>진할수록 높은 값 · 골, 도움, 키패스는 90분당</small>
   <select aria-label="후보 기록 정렬" data-sm-sort>${(ui.order==='purpose'?['purpose',...order]:order).map(k=>opt(k,k==='purpose'?'목적순':title(k)+(k==='value'?' ↑':' ↓'),ui.order)).join('')}</select></div>
   <table><thead><tr><th>선수</th>${order.map(k=>'<th'+size(cols.indexOf(k))+'>'+e('order',esc(labels[k]||title(k))+(ui.order===k?(k==='value'?' ↑':' ↓'):''),k)+'</th>').join('')}<th>비교</th></tr></thead><tbody>${body}</tbody></table>
   <div class="sm-line">${left?e('expand','표에서 '+Math.min(12,left)+'명 더 보기'):''}
    ${!left&&c.rows.length>60||ui.view==='pitch'&&c.rows.length>60?pager(true):''}</div></section>`;
 }
 // two-shapes-v1: would he start in this shape? He is put against the last of our men who would start at the
 // best place for him there. Same role fit as everywhere else. A range that could go either way stays open.
 function inShape(p,need){
  if(!p.attrs)return null;
  const side=Y.scSides(p.raw?.pos||p.pos||''), ends=p.attrR?[0,1].map(i=>({...p,attrs:Object.fromEntries(Object.entries(p.attrs).map(([k,n])=>[k,p.attrR[k]?.[i]??n]))})):[p];
  let best=null,place=false;
  for(const k of Object.keys(need)){
   const g=Y.SC_DK2G[k];
   if(!g||!p.groups?.includes(g)||/^[LR]/.test(k)&&side&&!side.includes(k[0]))continue;
   place=true;
   const fit=Y.scBestRole(p,g);if(!fit)continue;
   const ours=c.M.mine.filter(x=>{
    if(x.key===p.key||!x.groups.includes(g))return false;
    const s=Y.scSides(x.raw?.pos||x.pos||'');return !/^[LR]/.test(k)||!s||s.includes(k[0]);
   }).map(x=>({x,f:Y.scBestRole(x,g)?.fit})).filter(x=>x.f!=null).sort((a,b)=>b.f-a.f);
   const rival=ours[need[k]-1];
   const lift=rival?fit.fit-rival.f:99;
   if(!best||lift>best.lift){
    const range=rival?ends.map(x=>Y.scRoleFit(x,fit.key).fit-rival.f):[99];
    best={k,lift,rival:rival?.x,lo:Math.min(...range),hi:Math.max(...range)};
   }
  }
  return best||(place?null:{none:true});
 }
 function shapes(row){
  const now=Object.fromEntries(c.slots.map(s=>[s.k,s.n])), FO=Y.scFormOf(c.d);
  const name=FO==='auto'?Y.formNow(c.d)||'지금 모양':FO==='lab'?'전술 연구실 계획':FO;
  const bare=t=>String(t).match(/\d(?:-\d)+/)?.[0];
  const other=ui.shape||(bare(name)==='4-3-3'?'4-2-3-1':'4-3-3');
  const cell=need=>x=>{
   if(x.home)return '—';
   const s=inShape(x.p,need);
   if(!s)return '자료 부족';
   if(s.none)return '맞는 자리 없음';
   const open=s.rival&&(s.lo<12&&s.hi>=12||s.lo<=-12&&s.hi>-12);
   const [t,tone]=!s.rival?['자리 비어 있음','ahead']:open?['아직 몰라요','']:s.lift>=12?['앞섬','ahead']:s.lift<=-12?['뒤짐','behind']:['비슷',''];
   const n=Math.round(s.lift);
   return `<div class="sm-shape ${tone}"><b>${esc(pos(s.k))}</b> <span>${t}${s.rival&&!open?' '+(n>0?'+':n<0?'−':'')+Math.abs(n):''}</span>${s.rival?'<small>'+(ui.hide?'주전 이름 가림':esc(s.rival.name)+' 기준')+'</small>':''}</div>`;
  };
  const pick='<select data-sm-shape aria-label="견줘 볼 다른 전술">'+Y.SC_FORM_LIST.map(k=>opt(k,k,other)).join('')+'</select>';
  return row('shape-now','\0now',cell(now)).replace('\0now','우리 전술에서<small>'+esc(name)+'</small>')+
   row('shape-other','\0alt',cell(Y.scFormNeed(other)||now)).replace('\0alt','다른 전술에서'+pick);
 }
 function comparison(){
  const hidden=ui.hide, f=m.freeag;
  const head=`<div class="sm-line"><h3>선수 비교 · ${c.picks.length}/3</h3>
   ${c.picks.length?e('hide',hidden?'이름 보기':'이름 가리고 비교','',hidden,'aria-pressed="'+!!hidden+'"'):''}
   ${e('showcmp','닫기')}</div>`;
  if(!c.picks.length)return `<section class="sm-card sm-cmp">${head}<p>선수 파일이나 아래 표에서 비교할 선수를 세 명까지 담으세요.</p></section>`;
  // Resolve every pick independently. Opening a keeper's file must not
  // compare the winger already in the tray to the keeper.
  const roster=c.picks.map((k,i)=>{
   const p=c.index.get(k),r=c.model.row(p);
   const slot=c.sel&&p.groups?.includes(c.sel.group)?c.sel:r?.slot||c.slots.find(s=>s.st?.some(x=>Y.scId(x)===k));
   const ref=compareStarter(slot),vs=ref?.key===k?null:ref;
   const parts=f.attributes(c.d,p,slot,vs), role=Y.SC_ROLES[parts[0]?.role]?.[0];
   return {p,r,slot,i,role,vs,parts};
  });
  const first=roster[0], mixed=roster.some(x=>x.slot?.k!==first.slot?.k);
  const common=!mixed&&first.vs&&roster.every(x=>x.vs===first.vs)&&roster.some(x=>x.parts.some(a=>a.candidate&&a.starter));
  // One position, one yardstick: without this each man brings the attributes of
  // his own best role and half of the table is empty.
  if(!mixed&&new Set(roster.map(x=>x.parts[0]?.role)).size>1){
   const key=first.vs&&Y.scBestRole(first.vs,first.slot?.group)?.key||roster.find(x=>x.parts.length)?.parts[0].role;
   for(const x of roster){
    x.parts=f.attributes(c.d,x.p,x.slot,x.vs,key);
    x.role=Y.SC_ROLES[key]?.[0];
   }
  }
  const all=[...new Map(roster.flatMap(x=>x.parts.map(a=>[a.key,a]))).values()];
  const cols=common?[{p:first.vs,slot:first.slot,home:true},...roster]:roster;
  const names=cols.map(({p,vs,slot,i,role,home})=>{
   const id=home?'우리 주전':'후보 '+(i+1);
   const title=hidden?id:home?esc(p.name):e('pick',esc(p.name),p.key);
   const line=[hidden?'':id,pos(slot?.k||p.groups?.[0]),role].filter(Boolean);
   return `<th scope="col" class="${home?'sm-starter':'sm-candidate'}">${title}<small>${esc(line.join(' · '))}</small>
    ${mixed?'<small>'+(vs?'주전 · '+(hidden?'이름 가림':esc(vs.name)):'주전 모름')+'</small>':''}</th>`;
  }).join('');
  const row=(id,name,write)=>`<tr data-sm-field="${esc(id)}"><th scope="row">${esc(name)}</th>${cols.map(x=>'<td>'+write(x)+'</td>').join('')}</tr>`;
  const summary=row('summary','주전과 비교',x=>{
   if(x.home)return '비교 기준';
   if(!x.vs)return '주전 모름';
   if(!x.parts.length)return '역할 모름';
   return ['앞섬','같음','뒤짐','아직 몰라요'].map(t=>{
    const n=x.parts.filter(a=>a.verdict===t).length;
    return n?'<span>'+t+' '+n+'</span>':'';
   }).filter(Boolean).join(' · ');
  });
  // Only use the intervals and decisions shown in the file. Never
  // substitute the midpoint of an unknown range, even for drawing bars.
  const attrs=all.map(a=>row('attr-'+a.key,a.label,x=>{
   const cell=x.home?a:x.parts.find(z=>z.key===a.key);
   if(!cell)return '—';
   const range=x.home?cell.starter:cell.candidate;
   const tag=x.home?'':cell.verdict;
   const tone=tag==='앞섬'?'ahead':tag==='뒤짐'?'behind':tag==='아직 몰라요'?'unsure':'';
   const band=range?`<i aria-hidden="true" style="--lo:${range[0]*5}%;--hi:${range[1]*5}%"></i>`:'';
   return `<div class="sm-measure ${tone}">${band}<b>${f.rangeText(range)}</b>${tag?'<span>'+tag+'</span>':''}</div>`;
  })).join('');
  const keep=x=>x.slot?.group==='GK'||(!x.slot&&!!x.p.keeper);
  const measures=['rating','g','a','kp','int','tkp','aer','svp'].filter(k=>{
   if(k==='rating')return true;
   if(k==='svp')return cols.some(keep);
   return cols.some(x=>!keep(x)&&(k!=='int'&&k!=='tkp'&&k!=='aer'||/^(CB|RB|LB|CDM|CM|DM)$/.test(x.slot?.k||x.p.groups?.[0])));
  });
  const matches=row('minutes','출전 시간',({p})=>{
   const t=stats(p);return t.minutes==null?'기록 없음':t.minutes+'분'+(t.low?' · 출전 적음':'');
  })+measures.map(k=>row('stat-'+k,unit(k),x=>k!=='rating'&&keep(x)!==(k==='svp')?'—':fmt(k,stats(x.p)[k]))).join('');
  const fees=row('price','몸값',x=>money(x.p))+row('wage','주급',x=>wage(x.p))+
    row('contract','계약 만료',({p})=>Y.scFree(p)?'해당 없음':value(p.raw.contract?.slice(0,10)));
  const actions=row('actions','선택',({p,home,i})=>{
   if(home)return '—';
   const b=c.S.board[p.key], label=hidden?'후보 '+(i+1):p.name;
   const add=p.mine?'':e('add',b?'내 명단 · '+status[b.st]:'+ 내 명단',p.key,!b,'aria-label="'+esc(label)+' 내 명단"');
   return '<div class="sm-line">'+add+e('compare','비교에서 빼기',p.key,false,'aria-label="'+esc(label)+' 비교에서 빼기"')+'</div>';
  });
  const note=mixed?'자리마다 우리 주전과 견줬어요. — 는 그 역할에 쓰지 않는 항목이에요.':common?'빗금은 확인된 능력치 범위예요.':'비교할 주전이나 능력치 자료가 부족해 후보만 표시해요.';
  return `<section class="sm-card sm-cmp">${head}
   <div class="sm-scroll" tabindex="0" role="region" aria-label="선수 비교표">
    <table class="sm-compare" style="--players:${cols.length}">
     <thead><tr><th scope="col">${esc(mixed?'여러 자리':pos(first.slot?.k))}</th>${names}</tr></thead>
     <tbody>${summary}${row('score','추천도',x=>x.home?'기준 선수':score(x.r))}${shapes(row)}${attrs}${matches}${fees}${actions}</tbody>
    </table>
   </div><small>${note} 전술 줄의 숫자는 우리 선수와의 역할 적합도 차이고, 12점보다 작으면 비슷하다고 봐요.</small></section>`;
 }
 function chips(r,short=false){
  const row=c.mask?.get(r.pl.key)||r.b;
  if(!row?.ev)return '';
  const flags=(row.ev.flags||[]).map(x=>[x[1],x[2]]);
  const under=ui.list==='rec'&&row.ev.under;
  const cost=ui.list==='rec'&&c.purpose==='value'&&row.dv?.n&&row.ev.dvc?.[2];
  if(under)flags.unshift(['저평가',under]);
  if(cost)flags.unshift(['가성비 '+row.dv.n+'위',cost]);
  if(row.ev.loanWhy)flags.unshift(['✈️ 임대 후보',row.ev.loanWhy]);
  const hungry=ui.list==='rec'&&row.ev.xhChip;
  if(hungry)flags.unshift([hungry[1],hungry[2],true]);
  if(r.pl.moved)flags.unshift(['이적',r.pl.moved.to]);
  if(!flags.length)return '';
  const mark=([n,t,h])=>'<em class="sc-ch'+(h?' xh-chip':'')+'" title="'+esc(t||n)+'">'+esc(n)+'</em>';
  if(short)return mark(flags[0]);
  return '<div class="sm-chips">'+flags.slice(0,3).map(mark).join('')+
    (flags.length>3?`<span class="sc-rest" title="${esc(flags.slice(3).map(x=>x[0]).join(' · '))}">+${flags.length-3}</span>`:'')+'</div>'+
    [cost,under].filter(Boolean).map(t=>'<p class="sm-dbuy">'+esc(t)+'</p>').join('');
 }
 function watch(){
  if(ui.list!=='rec'||c.purpose!=='now')return '';
  const w=c.rows.slice(5).filter(r=>r.b.ev?.wb&&!Y.scBlocked(r.pl)).slice(0,3);
  if(!w.length)return '';
  return `<div class="sc-watch sm-card"><p class="sc-wbh">성적은 있지만 능력치를 몰라요. FM에서 스카우트를 보내 확인해 보세요.</p><ul>
    ${w.map(r=>'<li>'+e('pick',esc(r.pl.name),r.pl.key)+' '+esc(r.pl.lg||r.pl.club)+' · 추천도 '+score(r)+'</li>').join('')}</ul></div>`;
 }
 // Keep the existing snapshot key and tuple layout. Choosing a slot
 // limits snapshots to the ten candidates now visible at the top.
 function review(){
  if(!c.sel||ui.list!=='rec'||!ui.tools||c.matchOnNow())return '';
  const row=p=>[p.key,p.name,p.minutes||0,p.raw.apps||0,p.raw.goals||0,p.raw.assists||0,p.rating||null,p.club||''];
  return c.modPiece('desk10','review',[c.d,{slot:pos(ui.slot)+' ('+ui.slot+')',sk:ui.slot,
   purpose:c.SC_PURPOSE.find(([k])=>k===c.purpose)?.[1]||c.purpose,
   rows:c.rows.slice(0,10).map(r=>row(r.pl)),now:k=>c.index.has(k)?row(c.index.get(k)):null}]);
 }
 function bottom(){
  const {S:book,M,model,d}=c;
  const own=ui.list==='free'?`<section class="sm-card sm-risk"><h3>계약이 끝나 가는 우리 선수</h3>${model.own.map(o=>`<p>${e('pick',esc(o.x.name),o.x.key)} · ${esc(o.x.raw.contract.slice(0,10))} 만료 · 해외 구단 ${o.dd>0?'D-'+o.dd:'협상 가능'}</p>`).join('')||'1년 안에 계약이 끝나는 선수가 없어요.'}</section>`:'';
  const board=ui.list==='mine'&&ui.board?'<div class="sm-legacy">'+c.scBoardTab(d,M,book)+'</div>':'';
  const changes=m.scchg?.html(d,M,c)||'';
  const duel=ui.list==='rec'&&!c.matchOnNow()?c.modPiece('fun4','eyes',[d]):'';   // fun4-v1
  return own+review()+board+duel+changes+(ui.list==='mine'?c.modPiece('xfer','log',[d]):'');
 }
 // No extra request when opening the room or switching places.
 function paths(){
  if(!ui.paths||ui.list!=='rec'||!c.sel)return '';
  if(m.paths?.panel){
   try{return m.paths.panel(c);}catch(err){Y.diag('paths',err);}
  }else if(!ui.pathFail){
   if(!ui.pathWait){
    const target=ui;
    const finish=()=>{
     target.pathWait=false;target.pathFail=!m.paths?.panel;
     if(target===ui&&ui.paths&&S.view==='scout'&&v.querySelector('.sm'))draw();
    };
    ui.pathWait=true;
    Y.loadMod('paths',finish,finish);
   }
   if(!ui.pathFail)return '<p role="status">세 가지 길을 견주는 중이에요.</p>';
  }
  return '<p class="sm-path-fail" role="status">세 가지 길을 불러오지 못했어요. 아래에서 후보를 볼 수 있어요.</p>';
 }
 function draw(keep=false){
  if(!c)return;
  ui.fitMsg='';
  filter();
  c.picks=m.cmp.picks(c.d,c.M,c.H).filter(p=>c.index.has(p.key)).slice(0,3).map(p=>p.key);
  if(!ui.compare||!c.picks.length)ui.hide=false;
  // The file, search field, reports and list can all identify a blind pick.
  // Leave them out of both the visible and accessible trees until reveal.
  if(ui.hide){
   document.getElementById('sc-aipop')?.remove();
   observer?.disconnect();
   v.innerHTML=`<div class="sm" data-sm-list="${ui.list}"><div class="sm-main">${comparison()}</div></div>`;
   return;
  }
  const update=keep&&v.querySelector('.sm-main');
  const body=paths()+(ui.compare?comparison():'')+`<div class="sm-duo${ui.view==='map'?(c.page.length>8?' sm-many':' sm-few'):''}"><div class="sm-left">${ui.view==='pitch'?m.smpitch.render(c):graph()}${heat()}</div>${file(c.active)}</div>${bottom()}${watch()}`;
  if(update){
   update.innerHTML=body;
   const button=v.querySelector('[data-sm-under]');
   if(button)button.textContent=underLabel();
   const hungry=v.querySelector('.sm-tools [data-xhonly]');
   if(hungry)hungry.outerHTML=lessPlayed();
  }
  else v.innerHTML=`<div class="sm" data-sm-list="${ui.list}">${header()}<div class="sm-main">${body}</div></div>`;
  if(!update&&ui.tools)c.scPipe(c.d,v);
  const dots=v.querySelector('.sm-dots');
  observer?.disconnect();
  if(dots){if(observer)observer.observe(dots);else arrange();}
  watchTable();
  if(ui.focus){ui.focus=false;v.querySelector('.sm-file')?.focus({preventScroll:true});}
 }
 // Fit only overflowing labels, keeping both the full tooltip and accessible
 // name. Use the room's existing resize callback, with one batch of DOM writes.
 function fitNames(table){
  const updates=[];
  let pen;
  for(const b of table.querySelectorAll('.sm-who [data-sm-pick]')){
   if(!b.clientWidth||b.textContent===b.title&&b.scrollWidth<=b.clientWidth)continue;
   const row=b.parentElement,items=[...row.children];
   const width=row.clientWidth-items.reduce((n,x)=>x===b?n:n+x.offsetWidth,0)
     -(items.length-1)*parseFloat(getComputedStyle(row).columnGap)-2;
   pen??=document.createElement('canvas').getContext('2d');
   const style=getComputedStyle(b);
   pen.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
   const fits=t=>pen.measureText(t).width<=width;
   let text=b.title;
   if(!fits(text)){
    const last=Y.lastName(text);
    if(last&&fits(last))text=last;
    else{
     const chars=Array.from(last||text).slice(0,48);
     while(chars.length>1&&!fits(chars.join('')+'…'))chars.pop();
     text=chars.join('')+'…';
    }
   }
   if(text!==b.textContent)updates.push([b,text]);
  }
  for(const [b,text] of updates)b.textContent=text;
 }
 function watchTable(){
  const table=v.querySelector('.sm-table');
  if(table){if(observer)observer.observe(table);else fitNames(table);}
 }
 const observer=window.ResizeObserver?new ResizeObserver(entries=>{
  for(const {target} of entries){
   if(!v.contains(target))continue;
   if(target.matches('.sm-table'))fitNames(target);
   else arrange();
  }
 }):null;

 function select(k){
  if(c.page.some(r=>r.pl.key===k)){ui.key=k;if(ui.extra!==k)ui.extra=null;}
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
  if(!m.follow){const owner=ui;Y.loadMod('follow',()=>{if(c&&ui===owner)follow(k);});return;}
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
  if(ev.key==='Escape'&&document.getElementById('sc-aipop'))return;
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
  if(k==='tools'&&ui.tools&&!ev.target.querySelector('.slpipe')){
   c.scPipe(c.d,v);if(c.sel&&!v.querySelector('[data-sm-review]'))draw(true);
  }
 },true);
 v.addEventListener('input',ev=>{
  if(!c||!ev.target.matches('[data-sm-find]'))return;
  ui.q=ev.target.value;ui.limit=12;ui.offset=0;ui.extra=null;draw(true);
 });
 v.addEventListener('change',ev=>{
  if(!c)return;
  const a=ev.target.dataset;
  if('smSort'in a){ui.order=ev.target.value;ui.limit=12;ui.offset=0;ui.extra=null;draw();return;}
  if(a.smMove&&status[ev.target.value]){Y.scMove(a.smMove,ev.target.value);refresh();return;}
  if('smShape'in a){ui.shape=ev.target.value;draw(true);v.querySelector('[data-sm-shape]')?.focus();return;}
  if('smPurpose'in a){S.scPurpose=ev.target.value;ui.extra=null;refresh();}
  if('smReach'in a){c.scReachSet(ev.target.checked);ui.limit=12;ui.offset=0;ui.extra=null;draw();}
 });
 v.addEventListener('click',ev=>{
  const summary=ev.target.closest('details[data-sm-fold]>summary');
  if(summary)ui[summary.parentNode.dataset.smFold]=!summary.parentNode.open;
  if(ui&&ev.target.closest('[data-xhonly],[data-scansback],[data-sm-under]')){
   // A player opened from a lab card is allowed in an unfiltered list,
   // but must not bypass the next explicit filter.
   ui.extra=null;ui.limit=12;ui.offset=0;
   if(ev.target.closest('[data-scansback]'))ui.q=S.scAnsPrev?.mapQuery||'';
   if(ev.target.closest('[data-xhonly=world]'))ui.q='';
  }
  const b=ev.target.closest('.sm button');if(!c||!b)return;
  const a=b.dataset;
  if(a.smUp||a.smDown)return shift(a.smUp||a.smDown,a.smUp?-1:1);
  if('smPaths'in a){ui.paths=!ui.paths;ui.pathFail=false;draw();v.querySelector('[data-sm-paths]')?.focus({preventScroll:true});return;}
  if(a.smView){
   if(a.smView==='pitch'&&ui.view!=='pitch')firstPitch(c);
   ui.view=a.smView;ui.original=false;ui.fitMsg='';
   // Re-read the latest store so a new note from another view is kept.
   const s=Y.scStore(c.d);s.mapView=ui.view;Y.scSave(c.d,s);S.scS=c.S=s;
   draw();return;
  }
  if('smStage'in a){ui.stage=a.smStage;ui.limit=12;ui.offset=0;ui.extra=null;draw();return;}
  if('smPlace'in a||a.smTry||'smReset'in a||'smUndo'in a||'smFit'in a||a.smLine){
   m.smpitch.click(c,b);S.scSlot=ui.slot;return;
  }
  if(a.smTab){S.scTab=route[a.smTab];S.scSlot='';refresh();return;}
  if(a.smDot||a.smPick){
   const k=a.smDot||a.smPick;
   select(k);
   if(a.smDot)[...v.querySelectorAll('[data-sm-dot]')].find(x=>x.dataset.smDot===k)?.focus({preventScroll:true});
   else v.querySelector('.sm-file')?.scrollIntoView({block:'nearest'});
   return;
  }
  if('smIntro'in a){S.scMapGuide=true;ui.tools=false;draw();return;}
  if('smGuide'in a){S.scMapGuide=false;draw();return;}
  if(a.smAdd)return add(a.smAdd);
  if(a.smFollow)return follow(a.smFollow);
  if(a.smCompare)return toggleCompare(a.smCompare);
  if('smHide'in a){
   ui.hide=!ui.hide;
   draw();
   v.querySelector('.sm-cmp [data-sm-hide]')?.focus();
   return;
  }
  if('smShowcmp'in a)ui.compare=!ui.compare;
  else if('smBoard'in a)ui.board=!ui.board;
  else if(a.smAxis)ui.axis=a.smAxis;
  else if('smSlot'in a){if(!a.smSlot)ui.paths=false;ui.place=null;S.scSlot=ui.slot=a.smSlot;ui.axis='auto';ui.limit=12;ui.offset=0;ui.extra=null;}
  else if('smClear'in a){resetFilter();ui.slot=S.scSlot='';ui.extra=null;S.scPurpose='now';S.scUnder=S.scHungry=false;refresh();return;}
  else if('smExpand'in a){
   const index=ui.limit;ui.limit+=12;
   const table=v.querySelector('.sm-table');
   observer?.unobserve(table);
   table.outerHTML=heat();
   watchTable();
   v.querySelectorAll('.sm-table [data-sm-pick]')[index]?.focus({preventScroll:true});
   return;
  }
  else if('smMore'in a||'smPrev'in a){ui.limit=12;ui.offset+=('smMore'in a?60:-60);ui.extra=null;}
  else if(a.smOrder){ui.order=a.smOrder;ui.limit=12;ui.offset=0;ui.extra=null;}
  else if('smGroup'in a){ui.group=a.smGroup;ui.limit=12;ui.offset=0;ui.extra=null;}
  else if('smOld'in a)S.scOld=!S.scOld;
  else if('smUnder'in a){S.scUnder=!S.scUnder;refresh();return;}
  else return;
  draw();
  if('smShowcmp'in a)v.querySelector('.sm-cmp [data-sm-showcmp],.sm-filters [data-sm-showcmp]')?.focus();
  if('smMore'in a||'smPrev'in a)v.querySelector('.sm-map')?.scrollIntoView({block:'nearest'});
 });
 function leaveScout(){
  observer?.disconnect();
  // Keep only the last board's keys in memory, never player rows or a
  // reference to the save. A different team, season or formation resets it.
  if(ui) returnPitch=Object.keys(ui.tryouts).length?
   {id:ui.id,tryShape:ui.tryShape,tryouts:ui.tryouts,immediate:ui.immediate}:null;
  ui=c=null;
 }
 m.scmap={mount,open,leaveScout,fitRows,shortMoney};
})(window.YG);
(function(Y){
 // Only the scouting room uses this board. Trial picks stay in the room's
 // transient state, indexed by a place (never just "CB" or "ST").
 'use strict';
 const esc=x=>Y.esc(String(x??'')),pos=o=>o?(Y.DK_KO[o.s.k]||o.s.k)+(o.s.n>1?' '+(o.i+1):''):'모든 자리';
 const own=o=>Y.cleanName(o.s.st?.[o.i]?.name||'');
 const usable=r=>r?.pl&&!r.pl.mine&&!r.pl.moved&&!r.pl.agreed;
 function setup(c){
  const {ui}=c, layout=c.H.scLayout(c.slots);
  const shape=JSON.stringify([ui.id,c.S.form,layout.map(o=>[o.s.k,o.i])]);
  if(ui.tryShape!==shape){
   if(ui.tryShape)ui.place=null;
   ui.tryShape=shape;ui.tryouts={};ui.immediate={};ui.original=false;ui.fitMsg='';
  }
  const picks=new Map(),used=new Map();
  for(const [n,key] of Object.entries(ui.tryouts)){
   const p=c.index?.get(key),r=p?c.model.row(p):c.model.rows.find(x=>x.pl.key===key);
   if(!layout[n]||!usable(r)||used.has(key)){delete ui.tryouts[n];delete ui.immediate[n];ui.fitMsg="";continue;}
   picks.set(+n,r);used.set(key,+n);
  }
  if(layout[ui.place]?.s.k!==ui.slot)ui.place=layout.findIndex(o=>o.s.k===ui.slot);
  if(!picks.size)ui.original=false;
  return {layout,picks,used,here:layout[ui.place]};
 }
 function target(b,r){
  if(b.here)return b.layout.indexOf(b.here);
  // With no selected place the best fit is the default. Preserve an
  // earlier trial at the same position while there is a second spot free.
  const ids=b.layout.map((o,i)=>i).filter(i=>b.layout[i].s.k===r.b?.slot);
  if(!ids.length)b.layout.forEach((o,i)=>{if(r.pl.groups.includes(o.s.group))ids.push(i);});
  return ids.find(i=>!b.picks.has(i)&&!own(b.layout[i]))??ids.find(i=>!b.picks.has(i))??ids[0];
 }
 function field(c,b){
  // Follow scLayout's lines and widths, using an expanding grid row
  // instead of fixed-height labels. Long names can wrap in every skin.
  const lines=[],cells=[];
  b.layout.map((o,id)=>({...o,id})).sort((a,z)=>a.y-z.y||a.x-z.x).forEach(o=>{
   const left=Math.max(0,Math.round(o.x-o.w/2)),right=Math.min(100,Math.round(o.x+o.w/2));
   let row=lines[lines.length-1];
   if(!row||o.y-row.y>6||row.cards.some(([l,r])=>left<r&&right>l)){
    row={y:o.y,cards:[]};lines.push(row);
   }
   row.cards.push([left,right]);
   const trial=b.picks.get(o.id),p=c.ui.original?null:trial,name=own(o);
   const lv=p?'trial':!name?'bad':o.s.lv;
   const label=p?'추천도 '+p.s.v+(p.s.tmp?' 잠정':''):trial?'교체':({bad:'급함',warn:'주의',good:'탄탄'})[lv]||'확인 전';
   const title=[pos(o),p?p.pl.name+' · '+(name?name+' 대신':'빈자리에 넣음'):name,label,...(o.s.why||[])].filter(Boolean).join(' · ');
   cells.push(`<button type="button" class="sm-person" data-sm-place="${o.id}" data-need="${esc(lv)}" aria-pressed="${o.id===c.ui.place}" aria-label="${esc(title)}" title="${esc(title)}" style="grid-area:${lines.length}/${left+1}/auto/${right+1}">
    <small>${esc(o.s.k)}${o.s.n>1?' '+(o.i+1):''} · ${label}</small><b>${esc(p?p.pl.name:name||'빈자리')}${!p&&name?c.starterMark(c.starter(o.s,o.i),true):''}</b></button>`);
  });
  if(!cells.length)return '<p>아직 진형을 읽지 못했어요.</p>';
  return `<div class="sm-ground" role="group" aria-label="자리별 주전">
   <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke="currentColor">
    <path vector-effect="non-scaling-stroke" d="M3 3H97V97H3zM3 50H97M26 3V18H74V3M26 97V82H74V97M40 3V9H60V3M40 97V91H60V97"/>
    <circle vector-effect="non-scaling-stroke" cx="50" cy="50" r="12"/></svg>${cells.join('')}</div>`;
 }
 const valid=n=>n!==''&&n!=null&&Number.isFinite(+n);
 function budget(c){
  const market=c.d.market||{},rate=Y.moneyRate(),raw=market.wageLeftRaw;
  const currency=[market.transferBudget,market.wageBudget,market.wages].join(' ');
  const won=rate>0||/[원₩]/.test(currency),other=/[€$¥]/.test(currency);
  const visible=Y.parseMoney(market.transferBudget),limit=valid(raw)?+raw:null;
  const cap=valid(visible)?visible:rate&&valid(market.transferBudgetRaw)?market.transferBudgetRaw*rate:null;
  return {cap,limit,rate,won,other};
 }
 function cost({pl,pre},won,now){
  // A manual expiration trial retains its original join date. Automatic
  // purchases reserve the upper bound today, even for an expiring contract.
  const pay=!pl.wageOdd&&valid(pl.wage)&&pl.wage>0?+pl.wage:null;
  if(Y.scFree(pl)||pre&&!now)return {low:0,high:0,pay};
  const {valueMin:a,valueMax:z}=pl.raw,v=String(a)+' '+z,x=Y.parseMoney(a),y=Y.parseMoney(z);
  if(Y.scNoSale(pl)||/[€$¥]/.test(v)||(won?/£/.test(v):/[원₩]/.test(v))||
     !valid(x)||!valid(y)||x<0||y<x||!y)return {pay};
  return {low:x,high:y,pay};
 }
 function sum(c,b,wallet){
  let lo=0,hi=0,wage=0,noFee=0,noWage=0,expiry=0,comp=0;
  for(const [i,r] of b.picks){
   const now=c.ui.immediate?.[i]===r.pl.key;
   const {low,high,pay}=cost(r,wallet.won,now);
   if(high==null)noFee++;else{lo+=low;hi+=high;}
   if(pay==null)noWage++;else wage+=pay;
   if(!now&&r.pre&&r.pre.k!=='free')expiry++;
   if(!now&&r.pre?.comp)comp++;
  }
  return {lo,hi,wage,noFee,noWage,expiry,comp};
 }
 function fit(c,b){
  const funds=budget(c),{cap,limit,won,other,rate}=funds;
  const left=3-b.picks.size;
  if(left<=0)return '이미 세 자리 이상에 선수를 넣었어요.';
  if(cap==null||other)return '이적 예산을 아직 몰라요.';
  if(limit==null||won&&!rate)return '주급 예산을 아직 몰라요.';
  const spent=sum(c,b,funds);
  if(spent.noFee||spent.noWage)return '먼저 넣은 선수의 몸값이나 주급을 아직 몰라요.';
  const fee=cap-spent.hi,pay=limit-spent.wage;
  if(fee<0||pay<0)return '먼저 넣은 선수만으로 예산을 넘었어요.';
  const spots=[];
  for(const level of ['bad','warn']){
   b.layout.forEach(({s},at)=>{
    if(!b.picks.has(at)&&s.lv===level)spots.push({at,s,urgent:level==='bad'?1:0,choices:[]});
   });
  }
  if(!spots.length)return '더 채울 급한 자리나 주의 자리가 없어요.';
  const {rows,accept}=Y.mods.scmap.fitRows(),age=c.H.scBoardAge(c.d),options=[];
  for(const r of rows){
   const p=r.pl;
   if(!usable(r)||r.s.tmp||b.used.has(p.key)||r.rch?.lv===2||c.S.board[p.key]?.easyGone||
      p.raw.injured||p.raw.inj||p.raw.injDays>0||Y.scBlocked(p)||age&&p.age>=age)continue;
   const price=cost(r,won,true);
   if(price.high==null||price.high>fee||price.pay==null||price.pay>pay)continue;
   options.push({r,key:p.key,value:r.s.v,fee:price.high,pay:price.pay});
  }
  // Tie resolution is independent of the current table sort. A player may
  // be considered for two positions, but not occupy both in the same plan.
  options.sort((a,z)=>z.value-a.value||a.pay-z.pay||(a.key<z.key?-1:a.key>z.key?1:0));
  for(const x of spots){
   for(const opt of options){
    if(!accept(opt.r,x.s))continue;
    x.choices.push(opt);
    if(x.choices.length===8)break;
   }
  }
  const path=[],used=new Set();
  let best=[],urgent=-1,score=-1,wages=Infinity;
  function choose(start,n,value,cost,salary){
   if(n>urgent||n===urgent&&(value>score||value===score&&salary<wages)){
    urgent=n;score=value;wages=salary;best=path.slice();
   }
   if(path.length>=left)return;
   for(let i=start;i<spots.length;i++){
    const place=spots[i];
    for(const opt of place.choices){
     if(cost+opt.fee>fee||salary+opt.pay>pay||used.has(opt.key))continue;
     path.push([place.at,opt.key]);used.add(opt.key);
     choose(i+1,n+place.urgent,value+opt.value,cost+opt.fee,salary+opt.pay);
     used.delete(opt.key);path.pop();
    }
   }
  }
  choose(0,0,0,0,0);
  if(!best.length)return '두 예산에 모두 맞는 후보가 없어요.';
  for(const [at,key] of best)c.ui.tryouts[at]=c.ui.immediate[at]=key;
  const rest=Math.min(left,spots.length)-best.length;
  return best.length+'명을 넣었어요.'+(rest?' '+rest+'자리 남았어요.':'');
 }
 function totals(c,b){
  const funds=budget(c),{cap,limit,won,rate,other}=funds;
  const {lo,hi,wage,noFee,noWage,expiry,comp}=sum(c,b,funds);
  // The budget and estimates use FM's displayed money. Wages and
  // remaining payroll both use the same internal weekly units.
  function amount(n,pay=false){
   if(!valid(n)||other||(pay&&won&&!rate))return '모름';
   const v=Math.round(pay&&won?n*rate:n);
   return Y.mods.scmap.shortMoney((won?'':'£')+v.toLocaleString('en-GB')+(won?'원':''));   // as in the table: 12.3억원, not every digit
  }
  const count=b.picks.size;
  function tile(title,min,max,missing,left,pay=false){
   const a=amount(min,pay),z=amount(max,pay),budget=amount(left,pay);
   const value=(count&&missing===count)||z==='모름'?'모름':a===z?z:a+' ~ '+z;
   const state=!count?'':budget==='모름'||z==='모름'?'비교 전':min>left?'예산 초과':
    max>left?'상한 초과':missing||(!pay&&comp)?'확인 필요':'예산 안';
   return `<div><small>${title}</small><b>${value}</b>${missing?`<small>${missing}명 모름</small>`:''}
    <small>남은 예산 ${budget}</small>${state?`<strong data-over="${state.includes('초과')}">${state}</strong>`:''}</div>`;
  }
  return `<div class="sm-sums" data-sm-totals aria-live="polite">
   <div><small>넣어 본 선수</small><b>${count}명</b><button type="button" data-sm-reset ${count?'':'disabled'}>모두 되돌리기</button></div>
   ${tile('이적료 합계',lo,hi,noFee,cap)}${tile('주급 합계',wage,wage,noWage,limit,true)}</div>
   <p>공개 몸값과 현재 주급 기준이에요. 실제 계약 금액은 달라질 수 있어요.${expiry?' 계약 만료 뒤 합류 '+expiry+'명은 이적료를 뺐어요.':''}${comp?' 보상금 '+comp+'명은 확인이 필요해요.':''}</p>`;
 }
 function option(c,b,r){
  const p=r.pl,used=b.used.get(p.key),to=target(b,r);
  const remove=used!=null&&(!b.here||used===to),goal=b.layout[remove?used:to];
  const text=remove?'빼기':used!=null?'옮기기':'넣기';
  const action=remove?'data-sm-undo="'+used+'"':'data-sm-try="'+esc(p.key)+'"';
  const price=r.pre?Y.mods.freeag.when(r,c.model.now).map(esc).join(' · '):c.money(p);
  return `<div class="sm-option">
   <button type="button" data-sm-pick="${esc(p.key)}" aria-pressed="${p.key===c.ui.key}">
    <span><b>${esc(p.name)}</b><small>${esc(p.pos||'자리 모름')} · ${price}</small></span>
    <span><small>추천도</small>${c.score(r)}</span></button>
   ${goal?`<button type="button" ${action} aria-label="${esc(p.name+' · '+pos(goal)+' '+text)}">${text}${b.here?'':`<small>${esc(pos(goal))}</small>`}</button>`:'<small>자리 없음</small>'}</div>`;
 }
 function options(c,b){
  const cur=b.here,player=b.picks.get(c.ui.place);
  const total=c.rows.reduce((n,r)=>n+(usable(r)?1:0),0),list=(c.page||c.rows).filter(usable).slice(0,6);
  if(usable(c.active)&&!list.includes(c.active))list.unshift(c.active);
  const hint=cur?[own(cur)||'빈자리',...(cur.s.why||[])].join(' · '):'이름을 누르면 선수 파일이 열려요.';
  return `<section class="sm-card sm-options">
   <h3>${esc(pos(cur))} 후보 ${total}명</h3><p>${esc(hint)}</p>
   ${player?`<div class="sm-changing"><b>${esc(player.pl.name)} 넣어 봄</b>
    <button type="button" data-sm-undo="${c.ui.place}">원래대로</button></div>`:''}
   ${list.length?`<div class="sm-changes">${list.map(r=>option(c,b,r)).join('')}</div>`:
    '<p>조건에 맞는 후보가 없어요. 다른 자리를 고르거나 위의 조건을 줄여 보세요.</p>'}
   ${list.length&&list.length<total?'<p>아래 표에서 다른 선수를 고르면 여기에 보여요.</p>':''}</section>`;
 }
 function render(c){
  const b=setup(c),n=(c.d.lineup||[]).filter(x=>x?.name&&x.pos).length;
  const form=c.S.form,source=c.slots.summer?'새 시즌 계획':form==='lab'?'연구실 전술':
   form&&form!=='auto'?form+' · 자리별 주전':!n?'선발 기록 없음 · 자리별 주전':
   n<11?'선발 '+n+'명 확인 · 나머지는 자리별 주전':'선발 우선 · 자리별 주전';
  return `<section class="sm-card sm-pitch"><h3>우리 진형 <small>${esc(source)}</small></h3>
   <p>자리를 누르고 후보의 ‘넣기’를 눌러 보세요. FM에는 반영되지 않아요.</p>
   ${totals(c,b)}
   <div class="sm-fit">
    <button type="button" data-sm-fit>예산 안에서 맞춰 보기</button>
    ${b.picks.size?`<div role="group" aria-label="선발 비교">
     <button type="button" data-sm-line="now" aria-pressed="${!!c.ui.original}">지금</button>
     <button type="button" data-sm-line="after" aria-pressed="${!c.ui.original}">넣은 뒤</button>
    </div>`:''}
   </div>
   <p data-sm-fit-msg role="status">${esc(c.ui.fitMsg||'급함부터 최대 세 자리 · 소속 선수는 몸값 상한으로 계산해요.')}</p>
   ${field(c,b)}</section>${options(c,b)}`;
 }
 function click(c,button){
  const {ui}=c,b=setup(c),t=button.dataset;
  if('smFit'in t||t.smLine){
   if(t.smLine)ui.original=t.smLine==='now';
   else{ui.original=false;ui.fitMsg=fit(c,b);}
   // This action changes neither the list nor its active file.
   const host=button.closest('.sm-left');
   if(!host)return c.refresh();
   host.querySelector('.sm-options')?.remove();
   host.querySelector('.sm-pitch').outerHTML=render(c);
   host.querySelector(t.smLine?'[data-sm-line="'+t.smLine+'"]':'[data-sm-fit]')?.focus({preventScroll:true});
   return;
  }
  ui.fitMsg='';
  if(t.smPlace!=null){
   const i=+t.smPlace,o=b.layout[i];if(!o)return;
   Object.assign(ui,{place:i,slot:o.s.k,key:b.picks.get(i)?.pl.key,offset:0,limit:12,extra:null});
  }else if(t.smTry!=null){
   const i=c.rows.findIndex(x=>x.pl.key===t.smTry),r=c.rows[i];
   if(!usable(r))return;
   const n=target(b,r);
   if(n==null)return;
   const prior=b.used.get(r.pl.key),now=prior!=null&&ui.immediate[prior]===r.pl.key;
   if(prior!=null){delete ui.tryouts[prior];delete ui.immediate[prior];}
   ui.original=false;
   if(now)ui.immediate[n]=r.pl.key;else delete ui.immediate[n];
   ui.tryouts[n]=r.pl.key;
   ui.key=r.pl.key;ui.offset=Math.floor(i/60)*60;
  }else if(t.smUndo!=null){delete ui.tryouts[+t.smUndo];delete ui.immediate[+t.smUndo];}
  else if(t.smReset!=null){ui.tryouts={};ui.immediate={};}
  else return;
  c.refresh();
 }
 Y.mods.smpitch={render,click};
})(window.YG);
