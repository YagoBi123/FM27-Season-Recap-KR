/* 영입 현황 · 공개 관측과 직접 남긴 결정만 사용해요. */
(function (create) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = create;
  else window.YG.mods.slpipe = create(window.YG, document);
})(function (Y, doc) {
  'use strict';
  const slots = ['GK','RB','CB','LB','CDM','CM','CAM','RW','LW','ST'];
  const checks = ['스카우트 보고 받기','영상 확인','요구액 확인'];
  const names = {wide:'전체 후보',watch:'관찰 중',scout:'스카우팅 중',talk:'협상 중'};
  const active = ['watch','scout','talk'];
  const roles = Y.SC_ROLES;
  const attrKeys = [...new Set(Object.values(roles).flatMap(r=>r[3].concat(r[4])))];
  const phase = (k,t)=>Object.keys(roles).filter(a=>roles[a][1].includes(Y.SC_DK2G[k]) && roles[a][2]===t);
  const array = a=>Array.isArray(a)?a.filter(Boolean):[];
  const esc = x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clean = x=>typeof x==='string'?x.trim():'';
  const pid = p=>p && /^[1-9]\d{0,18}$/.test(String(p.id))?'i'+p.id:'';
  const sameName = (a,b)=>a && b && Y.cleanName(a)===Y.cleanName(b);
  const count = (v,m=12000)=>Number.isInteger(v)&&v>=0&&v<=m?v:null;
  const date = d=>clean(d.gameDate).slice(0,10);
  function day(v){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return null;
    const n=Date.parse(v);
    return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===v?n/86400000:null;
  }
  function days(from,to){const a=day(from),b=day(to);return a==null||b==null?null:b-a}
  function locked(d){
    const m=d?.liveMatch?.match;
    return !d || !d.club || !d.career || d.unemployed || d.jobless || Y.state.noClub || day(date(d))==null || Y.matchOn() ||
      !!(m&&!m.done&&(m.live!==false||m.period||m.minute)&&m.period!=='FullTime') ||
      !!d.liveMatch?.scores?.some(x=>x?.mine&&x.live&&!x.done) || !!doc?.body.classList.contains('hts-on');
  }
  const owner = d=>JSON.stringify([d.career,d.club,d.season,d.division,date(d)]);
  const key = (d,k)=>Y.careerKey(d,k);
  const moneyUnit = x=>clean(x).match(/[£€$₩]/)?.[0]||(/[원억만천]/.test(clean(x))?'₩':'');
  const fmt = (u,n)=>n==null?'미상':u+Math.round(n).toLocaleString('ko-KR');
  function quote(v){
    const s=clean(v).replace(/\s/g,''),unit=moneyUnit(s);
    if(s.length>40||!unit || !/^(?:[£€$₩](?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?)[KMB]?|₩?(?:\d+(?:,\d{3})*(?:[.]\d+)?[억만천]?){1,4}원?)$/i.test(s))return null;
    if(Y.mods.evidence)return Y.mods.evidence.money(s);
    const n=Y.parseMoney(s);
    return Number.isFinite(n)&&n>=0&&n<=1e15?{unit,n}:null;
  }
  function price(p,H){
    const [a,b]=H.scOriginalPrice?.get(p)||[p.valueMin,p.valueMax];
    const l=quote(a),u=quote(b);
    return l&&u&&l.unit===u.unit&&u.n>=l.n?{lo:l.n,hi:u.n,mid:(u.n+l.n)/2,unit:l.unit}:null;
  }
  function pay(d,p){
    const m=d.market||{}, unit=moneyUnit(p.wageText)||moneyUnit(m.wageLeft)||moneyUnit(m.transferBudget);
    const n=p.wage;
    if(!moneyUnit(p.wageText)&&moneyUnit(p.valueMin)&&moneyUnit(p.valueMin)!==unit)return null;
    if(!unit||!Number.isFinite(n)||n<100||p.age<=18&&n>=100000)return null;
    const rate=unit==='₩'&&/[원₩]/.test(m.transferBudget)?Y.moneyRate():1;
    return rate>0?{unit,n:Math.round(n*rate)}:null;
  }
  // Read both phases from the actual tactic slots. The existing scoutx.lab bridge exposes only ip.
  function labSlot(id){
    const [line,side]=id.split('_'),s=/^[LR]$/.test(side)?side:'';
    return ({GK:'GK',ST:'ST',D:s?s+'B':'CB',DM:s?s+'B':'CDM',M:s?s+'W':'CM',AM:s?s+'W':'CAM'})[line];
  }
  function propose(c,k){
    const lab=c.lab?.roles||{},l=Object.keys(lab).filter(x=>labSlot(x)===k).sort((a,b)=>+/_R/.test(a)- +/_R/.test(b));
    const take=t=>{
      const a=phase(k,t),chosen=c.store.roles?.[k],plan=lab[l[0]]?.[t];
      return (c.store.form==='lab'?[plan,chosen]:[chosen,plan]).find(x=>a.includes(x))||a[0];
    };
    const ip=take('ip'),oop=take('oop'),pairs=[roles[ip]?.[3]||[],roles[oop]?.[3]||[]];
    const must=[...new Set(pairs[0].flatMap((a,i)=>[a,pairs[1][i]]).concat(pairs[1]).filter(Boolean))].slice(0,5).map(a=>[a,10]);
    const m=c.d.market||{},unit=moneyUnit(m.transferBudget)||moneyUnit(m.wageLeft);
    const rate=unit==='₩'&&/[원₩]/.test(m.transferBudget)?Y.moneyRate():1;
    const budget=(raw,s)=>rate>0&&Number.isFinite(raw)&&raw>=0&&moneyUnit(s)===unit?Math.round(raw*rate):null;
    return {ip,oop,from:18,to:25,mins:450,unit,fee:budget(m.transferBudgetRaw,m.transferBudget),wage:budget(m.wageLeftRaw,m.wageLeft),must};
  }
  function valid(p,k){
    return p && phase(k,'ip').includes(p.ip)&&phase(k,'oop').includes(p.oop)&&
      count(p.from,60)>=14&&count(p.to,60)>=p.from&&count(p.mins)!=null&&
      ['','₩','£','$','€'].includes(p.unit)&&[p.fee,p.wage].every(n=>n===null||p.unit&&count(n,1e15)!=null)&&
      Array.isArray(p.must)&&p.must.length<=5&&p.must.every(t=>Array.isArray(t)&&attrKeys.includes(t[0])&&count(t[1],20)>0)&&
      new Set(p.must.map(t=>t[0])).size===p.must.length;
  }
  function profile(c,k){
    if(!c.profiles[k]){
      const saved=c.book.slots?.[k];
      c.profiles[k]=valid(saved,k)?saved:propose(c,k);
    }
    return c.profiles[k];
  }
  function attr(p,key){
    const r=p.arng?.[key];
    if(r!=null)return Array.isArray(r)&&r.length===2&&count(r[0],20)>0&&count(r[1],20)>=r[0]?r:null;
    const x=p.attrs?.[key];return count(x,20)>0?[x,x]:null;
  }
  // A range crossing the threshold is unconfirmed. Empty values never award a point.
  function match(c,x,k){
    const a=profile(c,k),p=x?.p||{},u=price(p,c.H),w=pay(c.d,p);
    const parts=a.must.map(([key,min])=>{
      const r=attr(p,key);
      return !r?null:r[0]>=min?true:r[1]<min?false:null;
    });
    const flags=[
      count(p.age,60)>0?p.age>=a.from&&p.age<=a.to:null,
      !u||u.unit!==a.unit||a.fee==null?null:u.hi<=a.fee?true:u.lo>a.fee?false:null,
      !w||w.unit!==a.unit||a.wage==null?null:w.n<=a.wage,
      count(p.minutes)==null?null:p.minutes>=a.mins,
      !parts.length?null:parts.includes(false)?false:parts.includes(null)?null:true
    ];
    const labels=['나이','시세 한도','주급','출전 시간','필수 능력치'];
    const hint=flags.map((v,i)=>labels[i]+' '+(v==null?'아직 없음':v?'충족':'미달')).join(' · ');
    return {n:flags.filter(Boolean).length,unknown:flags.filter(x=>x==null).length,hint,flags,parts};
  }
  function groupOf(c,x,k){
    const b=c.store.board[x.key];
    return [k,b?.slSlot,...slots].find(t=>slots.includes(t)&&x.slots.includes(t))||'';
  }
  const positionsByPlayer=new WeakMap();
  function catalog(d,H,world,age){
    const by=new Map(),clash=new Set(),own=new Set(array(d.squad).map(pid));
    function add(p,src){
      const k=pid(p);
      if(!k||!clean(p.name)||own.has(k))return;
      const prev=by.get(k);
      if(prev){
        if(!sameName(prev.p.name,p.name)||prev.p.clubId&&p.clubId&&String(prev.p.clubId)!==String(p.clubId))clash.add(k);
        else prev.src[src]=1;
        return;
      }
      const prevPos=positionsByPlayer.get(p);
      let positions=prevPos?.slots;
      if(!positions||prevPos.pos!==p.pos||prevPos.group!==p.group){
        const gs=H.scGroups(p.pos,p.group),sides=H.scSides(p.pos||'');
        positions=slots.filter(t=>gs.includes(Y.SC_DK2G[t])&&(!/^[LR][BW]$/.test(t)||sides.includes(t[0])));
        positionsByPlayer.set(p,{pos:p.pos,group:p.group,slots:positions});
      }
      by.set(k,{key:k,p,src:{[src]:1},slots:positions});
    }
    if(age!=null&&age>=0&&age<=14)world.forEach(p=>add(p,'world'));
    for(const [a,t] of [[d.scouting,'list'],[d.scouted,'report'],[d.scoutSearch,'search']])array(a).forEach(p=>add(p,t));
    const deep=Y.state.scDeep;
    if(deep?.owner===key(d,'rc')&&day(deep.date)!=null&&days(deep.date,date(d))>=0&&days(deep.date,date(d))<=7)
      array(deep.players).forEach(p=>add(p,'search'));
    for(const k of clash)by.delete(k);
    return by;
  }
  function starters(c){
    const {d,H}=c, xi=[],used=new Set(),squad=array(d.squad);
    for(const l of array(d.lineup)){
      const pos=Y.posName(l.pos),k=Y.dkPos(l.pos);
      if(![...slots,'SW','RWB','LWB','DM','LM','RM','CF'].includes(pos))continue;
      const hits=squad.filter(p=>pid(p)&&(pid(l)?pid(l)===pid(p)&&(!l.name||sameName(p.name,l.name)):sameName(p.name,l.name)));
      if(hits.length!==1||used.has(pid(hits[0])))continue;
      const p=hits[0],months=H.scMonths(d,p.contract);
      used.add(pid(p));
      if(count(p.age,60)>=30||months!=null&&months>=0&&months<=12&&days(date(d),p.contract)>=0&&day(p.contract)!=null)xi.push({k,p,months});
    }
    return {xi,bench:squad.filter(p=>pid(p)&&!used.has(pid(p))),size:used.size};
  }
  function lanes(c){
    const all=[];
    for(const [key,b] of Object.entries(c.store.board)){
      if(!b||!active.includes(b.st))continue;
      let x=c.by.get(key);
      if(x&&!sameName(x.p.name,b.name))x=null;
      const k=x?groupOf(c,x,b.slSlot):slots.includes(b.slSlot)?b.slSlot:'';
      const age=days(clean(b.t2||b.t).slice(0,10),date(c.d));
      if(age!=null&&age<0)continue;
      all.push({key,k,b,x,age});
    }
    return all.sort((a,b)=>(a.b.ord??999)-(b.b.ord??999)||(b.b.pr||0)-(a.b.pr||0)||a.key.localeCompare(b.key));
  }
  const externals=(c,k)=>c.rows.filter(t=>t.k===k&&t.x).slice(0,3);
  const due=(d,r,n)=>{
    const elapsed=days(r.date,date(d));
    return elapsed>=n&&(n===365||elapsed<365)&&!r.results?.[n];
  };
  function decisions(c){
    return array(c.desk.decisions).filter(r=>r.club===c.d.club&&day(r.date)!=null&&r.date<=date(c.d)&&slots.includes(r.slot)&&typeof r.key==='string');
  }
  let lastPool, ui={}, ctx, lastMarket;
  const emptyWorld=[];
  // The host keeps one immutable world array per read. Incoming scout lists may
  // be replaced even on a quiet tick, so compare only the public inputs used here.
  function poolStamp(d,H,meta,world){
    const deep=Y.state.scDeep;
    const list=rows=>array(rows).map(p=>[p.id,p.name,p.clubId,p.club,p.pos,p.group,p.lg,p.age,p.contract,p.minutes,
      p.wage,p.wageText,H.scOriginalPrice?.get(p)||[p.valueMin,p.valueMax],p.attrs,p.arng]);
    return JSON.stringify([owner(d),meta?.date,meta?.at,world.length,array(d.squad).map(pid),list(d.scouting),
      list(d.scouted),list(d.scoutSearch),deep?.at,deep?.date,deep?.owner,list(deep?.players)]);
  }
  function context(d,H){
    if(locked(d))return null;
    const store=Y.scStore(d),world=Y.scWorldRows(d)||emptyWorld,meta=Y.scWorldMeta(d),age=days(meta?.date,date(d)),sig=owner(d);
    const stamp=poolStamp(d,H,meta,world);
    if(lastPool?.world!==world||lastPool.stamp!==stamp){
      lastPool={stamp,world,by:catalog(d,H,world,age)};
      lastMarket=ui.market=null;
    }
    const c={d,H,store,world,meta,age,sig,pool:lastPool,by:lastPool.by,lab:H.scLabCur(d),profiles:{},
      book:Y.loadJson(key(d,'slprof'),{})||{},desk:Y.loadJson(key(d,'desk10'),{})||{}};
    // A board label from another player must never inherit the current holder's attributes.
    for(const [id,b] of Object.entries(store.board)){
      const found=c.by.get(id);
      if(found&&!sameName(found.p.name,b?.name)){
        if(c.by===lastPool.by)c.by=new Map(c.by);
        c.by.delete(id);
      }
    }
    c.rows=lanes(c); c.team=starters(c); c.cards=decisions(c);
    return c;
  }
  function median(a){
    const v=a.slice().sort((x,y)=>x-y),n=v.length;
    return n?(v[n>>1]+v[(n-1)>>1])/2:null;
  }
  // One position, one currency and one ceiling across leagues. Only local ranks enter the summary.
  function market(c,k,unit,limit,E){
    if(!c||locked(c.d))return {why:'경기 후 확인해 주세요.'};
    if(!unit||count(limit,1e15)==null)return {why:'같은 통화의 비교 금액을 먼저 정해 주세요.'};
    if(c.age==null||c.age<0||c.age>14||!c.world.length)return {why:'14일 안에 훑은 전체 선수 기록이 필요해요.'};
    const rows=[],group=Y.SC_DK2G[k];
    for(const x of c.by.values()){
      const p=x.p;
      if(!x.src.world||!x.slots.includes(k)||!clean(p.lg)||count(p.minutes)<450)continue;
      const u=price(p,c.H);
      if(u?.unit!==unit||!(u.lo>0))continue;
      rows.push({key:x.key,league:clean(p.lg),minutes:p.minutes,ageDays:c.age,price:u,stats:E.metrics(p,true,15),tries:{}});
    }
    const leagues=new Map(rows.map(r=>[r.league,[]]));
    for(const r of E.assess({group,rows,budget:{n:limit,unit}})){
      if(!Number.isFinite(r.form))continue;
      if(!leagues.has(r.league))leagues.set(r.league,[]);
      leagues.get(r.league).push(r);
    }
    const list=[];let small=0;
    for(const [league,all] of leagues){
      if(all.length<8){small++;continue;}
      const med=median(all.map(x=>x.price.mid)),base=median(all.map(x=>x.form));
      const batch=all.filter(x=>x.price.mid<=med&&x.price.hi<=limit);
      const form=median(batch.map(x=>x.form));
      list.push({league,n:all.length,med,base,form,size:batch.length,delta:form==null?null:form-base,
        best:batch.sort((a,b)=>b.form-a.form||a.price.mid-b.price.mid).slice(0,3).map(x=>x.key)});
    }
    list.sort((a,b)=>(b.delta??-999)-(a.delta??-999)||b.size-a.size||a.league.localeCompare(b.league,'ko'));
    return {list,top:list.filter(t=>t.size>0&&t.delta>0).slice(0,5),small,unit,limit,k,stamp:c.sig,world:c.world};
  }
  function distribution(c,x,k){
    const p=x?.p,u=p&&price(p,c.H),age=count(p?.age,60),months=p&&c.H.scMonths(c.d,p.contract);
    const signal=[age?age+'세':'나이 미상',months!=null&&months>=0&&day(p.contract)!=null&&p.contract>=date(c.d)?'계약 '+months+'개월 남음':'계약 미상'].join(' · ');
    if(!age||!u||!clean(p.lg))return {signal,why:'나이·리그·통화가 있는 시세가 필요해요.'};
    const a=[];
    for(const r of c.by.values()){
      if(!r.src.world||!r.slots.includes(k)||r.p.lg!==p.lg||!(count(r.p.age,60)>0)||Math.abs(r.p.age-age)>2)continue;
      const v=price(r.p,c.H);
      if(v?.unit===u.unit&&v.lo>0)a.push(v.mid);
    }
    if(a.length<8)return {signal,why:'같은 리그·자리, 나이 ±2세의 시세가 '+a.length+'명뿐이에요. 8명부터 보여 드려요.'};
    a.sort((a,b)=>a-b);
    const quant=q=>a[Math.round((a.length-1)*q)];
    return {signal,n:a.length,unit:u.unit,lo:quant(.25),median:median(a),hi:quant(.75)};
  }
  function successors(c,k,E){
    const a=profile(c,k), m={k,slot:{k,group:Y.SC_DK2G[k]},roles,I:a.ip,O:a.oop,squad:c.team.bench,options:[]};
    const h={groups:c.H.scGroups,sides:c.H.scSides};
    let rows;
    try {rows=Y.mods.slplayer?.successors?.(m,h);}catch(_){}
    if(!Array.isArray(rows))rows=E.successors(m,h);
    return rows.filter(x=>x?.name&&Number.isFinite(x.score)).slice(0,3);
  }
  // The observation date is explicit. A late review cannot stand in for a missed historical reading.
  function outcome(d,r){
    const exact=p=>pid(p)===r.key;
    const squad=array(d.squad).filter(exact),p=squad.length===1&&sameName(squad[0].name,r.name)?squad[0]:null;
    const arr=array(d.market?.arrivals).filter(a=>exact(a)&&sameName(a.player,r.name)&&day(a.date)!=null&&a.date>=r.date&&a.date<=date(d));
    const fee=arr.length===1?(arr[0].free?'자유 이적':clean(arr[0].fee)):'';
    return {at:date(d),season:d.season,minutes:count(p?.minutes),apps:count(p?.apps,500),
      goals:count(p?.goals,500),assists:count(p?.assists,500),fee,wage:clean(p?.wageText),identified:!!p};
  }
  function persist(c,family,fn){
    if(locked(Y.state.data)||owner(Y.state.data)!==c.sig)throw Error('게임 날짜와 구단을 다시 확인해 주세요.');
    const k=key(c.d,family),raw=localStorage.getItem(k),obj=JSON.parse(raw||'{}');
    if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('기존 기록 형식을 확인해 주세요.');
    if(family==='desk10'){
      if(obj.decisions==null)obj.decisions=[];
      if(!Array.isArray(obj.decisions)||obj.decisions.some(r=>!r||r.date>date(c.d)||Object.values(r.results||{}).some(t=>t.at>date(c.d))))
        throw Error('날짜를 되돌렸거나 이전 기록을 읽을 수 없어 저장을 멈췄어요.');
    }
    if(family==='slprof'&&obj.v!=null&&obj.v!==1)throw Error('다른 버전의 선수 조건이 있어요.');
    fn(obj);
    const txt=JSON.stringify(obj);
    if(localStorage.getItem(k)!==raw)throw Error('다른 창에서 기록이 바뀌었어요. 다시 열어 주세요.');
    localStorage.setItem(k,txt);
    if(localStorage.getItem(k)!==txt)throw Error('저장 공간을 확인해 주세요.');
  }
  const btn=(action,label,id='',extra='')=>`<button type="button" class="ghost sm" data-slp="${action}" data-id="${esc(id)}" ${extra}>${label}</button>`;
  const tab=(id,label)=>`<button type="button" class="ghost sm" data-sctab="${id}">${label}</button>`;
  const note=s=>`<p class="slpipe-note">${s}</p>`;
  const lack=s=>note('자료 부족 · '+s);
  const options=(a,val,name=v=>v)=>a.map(v=>`<option value="${esc(v)}"${v===val?' selected':''}>${esc(name(v))}</option>`).join('');
  const select=(n,title,opts)=>`<label>${title}<select name="${n}">${opts}</select></label>`;
  const input=(n,title,v,attrs='type="text" maxlength="35"')=>`<label>${title}<input name="${n}" value="${esc(v)}" ${attrs}></label>`;
  const num=(n,title,v,min,max)=>input(n,title,v,`type="number" min="${min}" max="${max}" required`);
  const slotLabel=k=>k?' '+k+' · '+(Y.DK_KO[k]||Y.SC_GKO[Y.SC_DK2G[k]]):'자리 모름';
  const pick=k=>select('slSlot','자리',options(slots,k,slotLabel));
  const rowOf=(c,id)=>c.rows.find(t=>t.key===id);
  const cell=(s,l)=>`<div><small>${s}</small><strong>${l}</strong></div>`;
  function badge(c,x,k){
    if(!x||!k)return '<span class="slp-fit slp-missing" role="img" aria-label="선수나 자리 확인 필요" title="선수나 자리 확인 필요">ⓘ</span>';
    const m=match(c,x,k);
    return `<span class="slp-fit" title="${esc(k+' · '+m.hint)}">${k} 조건 충족 ${m.n}/5${m.unknown?' · 모름 '+m.unknown:''}</span>`;
  }
  function strip(c){
    const counts=slots.map(k=>[k,c.rows.filter(r=>r.k===k).length]).filter(t=>t[1]);
    const missing=c.rows.filter(t=>!t.k).length;
    const free=c.team.xi.filter(t=>!externals(c,t.k).length).length;
    const wait=c.cards.filter(r=>due(c.d,r,180)||due(c.d,r,365)).length;
    return `<section class="slp-strip" aria-label="영입 현황"><b>영입 현황</b>${btn('funnel','진행 중 <strong>'+c.rows.length+'</strong>')}
      <div class="slp-counts">${counts.map(([k,n])=>btn('funnel',k+' '+n,k)).join('')}${missing?btn('funnel','자리 미확인 '+(missing===c.rows.length?'':missing),'?'):''}</div>
      ${btn('profile','원하는 선수 조건')}${btn('market','가성비 좋은 리그')}${btn('succ','대체 후보 없음 <strong>'+(c.team.size?free:'—')+'</strong>')}${btn('review','결과 확인 대기 <strong>'+wait+'</strong>')}</section>`;
  }
  function editor(c,k){
    const p=ui.suggest?propose(c,k):profile(c,k);
    const role=t=>select(t,t==='ip'?'공 소유 시':'공 비소유 시',options(phase(k,t),p[t],a=>roles[a][0]));
    const keys=attrKeys.slice().sort((a,b)=>c.H.scAttrKo(a).localeCompare(c.H.scAttrKo(b),'ko'));
    return `<form data-slform="profile"><div class="slp-line">${pick(k)}${role('ip')}${role('oop')}</div>
      <div class="slpipe-grid">${num('from','최소 나이',p.from,14,60)}${num('to','최대 나이',p.to,14,60)}${num('mins','최소 출전 분',p.mins,0,12000)}
      ${select('unit','통화',options(['','£','€','$','₩'],p.unit,a=>a||'미상'))}${input('fee','이적료 한도',p.fee)}${input('wage','주급 한도',p.wage)}</div>
      <h4>꼭 필요한 공개 능력치 <small>최대 5개 · 범위는 하한으로 확인해요</small></h4>
      <div class="slp-attrs">${Array.from({length:5},(_,i)=>{
        const [a,n]=p.must[i]||['',10];
        return '<div>'+select('a'+i,'항목 '+(i+1),options(['',...keys],a,v=>v?c.H.scAttrKo(v):'선택 안 함'))+num('n'+i,'하한',n,1,20)+'</div>';
      }).join('')}</div>
      ${note((!ui.suggest&&c.book.slots?.[k]?'저장한 선수 조건':'전술·선택 역할을 반영한 제안')+'이에요. 두 역할의 핵심 능력치를 먼저 골라요. 나이·시세·주급·출전·필수 능력치 묶음이 각 1점이에요. 빈칸과 미확인은 점수를 주지 않아요.')}
      <div class="slp-line"><button class="ghost" type="submit">선수 조건 저장</button>${btn('suggest','전술로 다시 제안')}${btn('funnel','이 자리 후보 보기',k)}</div></form>`;
  }
  const ratio=(value,max)=>max>0?Math.max(0,Math.min(100,value*100/max)):0;
  const bar=(v,max,mark=null)=>'<span class="slpf-meter" aria-hidden="true"><i style="width:'+ratio(v,max)+'%"></i>'+
    (mark==null?'':'<em style="left:'+ratio(mark,max)+'%"></em>')+'</span>';
  // One pass over all positions on the first funnel request for each membership stamp.
  // Cache keys, not rendered controls or board objects (checks can change between clicks).
  function funnelIndex(c){
    const stamp=JSON.stringify([Object.keys(c.store.board),c.rows.map(r=>[r.key,r.k,r.b.st,r.age])]);
    if(c.pool.index?.stamp===stamp)return c.pool.index;
    const lists=new Map([...slots,'?'].map(t=>[t,[[],[],[],[]]]));
    for(const x of c.by.values())if(!c.store.board[x.key])for(const t of x.slots)lists.get(t)[0].push(x.key);
    for(const r of c.rows.slice().sort((a,b)=>(b.age??-1)-(a.age??-1)))
      lists.get(r.k||'?')[active.indexOf(r.b.st)+1].push(r.key);
    const counts=[...lists].map(([t,g])=>[t,g.map(a=>a.length)]);
    return c.pool.index={stamp,lists,counts};
  }
  function flowChart(index,k,groups,stages,ix,info){
    // The left side counts everyone still at or beyond a stage. On the right, columns are exclusive.
    const current=groups.map(g=>g.length),n=current.map((_,i)=>current.slice(i).reduce((x,y)=>x+y,0));
    const chart=stages.map((s,i)=>{
      const p=ratio(n[i],n[0]),q=ratio(n[i+1]??n[i],n[0]);
      const shape=n[i]?`<polygon points="${50-p/2},1 ${50+p/2},1 ${50+q/2},19 ${50-q/2},19"/>`:'';
      return `<div class="slpf-rung"><span>${['전체','보드','조사 이상','협상'][i]}</span>
        <svg aria-hidden="true" viewBox="0 0 100 20" preserveAspectRatio="none">${shape}</svg><b>${n[i]}명</b></div>`;
    }).join('');
    const rows=index.counts.filter(([t,v])=>t===k||v.some(Boolean)),max=stages.map((_,i)=>Math.max(1,...rows.map(([,v])=>v[i])));
    const bySlot=rows.map(([t,v])=>`<div class="slpf-lane${t===k?' is-current':''}">
      ${btn('funnel',t==='?'?'자리 모름':t,t,'aria-pressed="'+(t===k)+'"')}
      ${v.map((a,i)=>`<span role="img" aria-label="${t} ${names[stages[i]]} ${a}명" style="--slpf-size:${ratio(a,max[i])}%">${a}</span>`).join('')}</div>`).join('');
    return `<div class="slpf-view">
      <div class="slpf-box"><b>${k==='?'?'자리 모름':k} · 단계별 인원</b>
        <small>그 단계와 다음 단계에 있는 선수까지 세요.</small>
        <div class="slpf-shape">${chart}</div>
        <small>띠 윗변은 전체 후보 중 그 인원의 비율이에요.</small>
        <div class="slp-steps">${stages.map((s,i)=>btn('stage',`<span>${i+1}　${names[s]}</span><strong>${current[i]}</strong>`,s,'aria-pressed="'+(i===ix)+'"')).join('')}</div>
        <small>${info}</small>
      </div>
      <div class="slpf-box"><b>자리별 현재 인원</b><small>열마다 가장 많은 자리를 기준으로 비교해요. 여러 자리에 뛸 수 있으면 각 자리에 한 번씩 세요.</small>
        <div class="slpf-lane slpf-labels"><b>자리</b><b>전체</b><b>관찰</b><b>조사</b><b>협상</b></div>${bySlot}
      </div>
    </div>`;
  }
  function trend(c,r){
    const target=count(r.targetMins),items=[180,365].map(n=>r.results?.[n]);
    const seen=items.map((t,i)=>t?.identified&&day(t.at)!=null&&t.at<=date(c.d)&&days(r.date,t.at)>=[180,365][i]?count(t.minutes):null);
    if(!seen.some(a=>a!=null))return '';
    const ceiling=Math.max(1,target||0,...seen),y=n=>62-.52*ratio(n,ceiling);
    const pair=seen.every(n=>n!=null);
    const line=pair?`<path class="slpf-actual" d="M20 ${y(seen[0])} L220 ${y(seen[1])}"/>`:'';
    const dots=seen.map((v,i)=>v==null?'':`<circle cx="${20+i*200}" cy="${y(v)}" r="4"/>`).join('');
    const goal=target>0?`<path class="slpf-target" d="M5 ${y(target)} H235"/>`:'';
    const legends=seen.map((v,i)=>`<span>${[180,365][i]}일 · ${v==null?'아직 없음':v+'분'}</span>`).join('');
    return `<div class="slpf-trend">
      <div><b>결정 후 출전 시간</b><small>점 · 각 확인일의 시즌 누계</small>
      <small>${goal?'점선 · 당시 선수 조건 최소 '+target+'분':'당시 저장한 최소 출전 기준이 없어요.'}</small></div>
      <div><svg aria-hidden="true" viewBox="0 0 240 70"><path class="slpf-gridline" d="M5 62 H235 M5 36 H235 M5 10 H235"/>
      ${goal}${line}${dots}</svg><div class="slpf-legend">${legends}</div></div>
      <small>${pair&&items[0].season!==items[1].season?'시즌이 달라 출전 분을 합치지 않아요.':'시점별 기록을 그대로 비교해요.'} 경기 출전 예측값은 없어요.</small></div>`;
  }

  const funnelNav=(c,k)=>`<div class="slp-line slpf-nav">${select('slSlot','자리',options([...slots,...(c.rows.some(t=>!t.k)?['?']:[])],k,v=>v==='?'?'자리 모름':slotLabel(v)))}
      ${tab('world','전체 선수 훑기')}${tab('kw','조건으로 찾기')}${tab('board','영입 보드')}${tab('evidence','영입 분석실')}</div>`;
  function funnel(c,k){
    const index=funnelIndex(c),groups=index.lists.get(k),stages=['wide',...active];
    const ix=stages.includes(ui.stage)?stages.indexOf(ui.stage):Math.max(0,groups.findIndex((g,i)=>i&&g.length));
    const data=groups[ix],start=Math.min(ui.page||0,Math.max(0,Math.ceil(data.length/8)-1))*8;
    const page=data.slice(start,start+8).map(key=>ix?rowOf(c,key):{key,x:c.by.get(key)});
    const stuck=c.rows.filter(r=>(r.k||'?')===k&&r.age>=30).length;
    const info='관찰 중 → 스카우팅 중 → 협상 중 순으로 보드와 연동돼요. 게임 명단·입찰·입단에 따라 자동으로 바뀌고, 직접 옮길 수도 있어요. 30일 이상 머문 후보가 '+stuck+'명이에요.';
    const head=flowChart(index,k,groups,stages,ix,info);
    const items=page.map(t=>{
      const {x,b,key,age}=t;
      const who=x?btn('detail',esc(x.p.name),key):esc(b?.name);
      const move=(to,label)=>btn('move',label,key,'data-to="'+to+'"');
      return `<div class="slpipe-row"><div>${who} ${badge(c,x,k==='?'?null:k)}
        ${b&&x?.slots.length>1?'<select aria-label="보드에서 검토할 자리" data-slassign="'+esc(key)+'">'+options(x.slots,k,slotLabel)+'</select>':''}
        <small>${esc(x?.p.club||'')} ${b?(age==null?'날짜 미상':(age>=30?'<b>30일 이상 · </b>':'')+age+'일째'):'전체 후보'}</small></div>
        ${b?`<div class="slp-line">${checks.map((s,i)=>`<label class="slp-check"><input type="checkbox" data-slcheck="${i}" data-id="${esc(key)}"${b.slChecks&(1<<i)?' checked':''}>${s}</label>`).join('')}</div>`:'<span>'+esc(x.p.lg||'리그 미상')+'</span>'}
        <div class="slp-line">${!b?btn('add','후보 명단에 담기',key):((ix>1?move(stages[ix-1],'이전 단계'):'')+(ix<3?move(stages[ix+1],names[stages[ix+1]]+' ▸'):btn('decide','결정 카드',key)))}${b?move('drop','포기'):''}</div></div>`;
    }).join('');
    return head+
      (items?'<div class="slpf-items">'+items+'</div>':(!c.by.size?lack('전체 선수·검색·명단에 확인 가능한 선수가 없어요.') :note('이 단계에 후보가 없어요. 다른 단계나 자리를 골라 보세요.')))+
      (data.length>8?`<div class="slp-line">${start?btn('page','이전',start/8-1):''} ${start+1}–${start+page.length} / ${data.length} ${start+8<data.length?btn('page','다음',start/8+1):''}</div>`:'');
  }
  function marketView(c,k){
    const p=profile(c,k),m=ui.market;
    const head=`<div class="slp-line">${pick(k)}${select('slUnit','통화',options(['','£','€','$','₩'],m?.unit||p.unit,v=>v||'선택'))}
      ${input('slLimit','공통 이적료 한도',m?.limit??p.fee)}${btn('compute','시장 계산')}${tab('world','전체 선수 훑기')}</div>`;
    const info=note('같은 리그·자리에서 경기 지수를 계산해요. 시세 중간값이 리그 중앙값 이하이고 최고 시세가 예산 안인 선수만 따로 봐요. 이들의 지수 중앙값과 리그 중앙값 차이로 정렬해요. 리그 수준은 환산하지 않아요.');
    if(!m)return head+info+note('전체 선수 확인 '+c.world.length+'명 · '+esc(c.meta?.date||'확인일 미상')+' · 계산할 때만 집계해요.');
    if(m.why)return head+info+lack(m.why);
    const cap=m.list.reduce((n,t)=>Math.max(n,t.med),0);
    const line=(t,i)=>`<div class="slp-market slpf-league">
        <div><small>${i?'탐색 '+i+'위':'리그'}</small><b>${esc(t.league)}</b><small>전체 ${t.n}명 · 조건 안 ${t.size}명</small></div>
        <div><small>시세 중앙값</small><b>${fmt(m.unit,t.med)}</b>${bar(t.med,cap)}<small>표시 리그 최고 중앙값 대비</small></div>
        <div><small>경기 지수 · 100점 기준</small><b>조건 안 ${t.form?.toFixed(1)??'—'} · 전체 ${t.base.toFixed(1)}</b>
        ${bar(t.form??0,100,t.base)}<small>세로선 · 전체 중앙값</small></div>
        <div><small>리그 안 차이</small><strong>${t.delta==null?'—':(t.delta>0?'+':'')+t.delta.toFixed(1)+'점'}</strong></div>
        ${t.best.length?`<div class="slp-line">${t.best.map(id=>btn('detail',esc(c.by.get(id)?.p.name||'정보 변경')+' '+badge(c,c.by.get(id),k),id)).join('')}</div>`:''}</div>`;

    return head+info+`<h4>같은 돈으로 살펴볼 시장 TOP 5 <small>${k} · ${fmt(m.unit,m.limit)} 이내</small></h4>`+
      (m.top.map((t,i)=>line(t,i+1)).join('')||lack('유효 표본 8명 이상에서 조건 안 지수가 리그 중앙값보다 높은 시장이 없어요.'))+
      (m.list.length>m.top.length?`<details open><summary>나머지 리그 ${m.list.length-m.top.length}개</summary>${m.list.filter(t=>!m.top.includes(t)).map(t=>line(t)).join('')}</details>`:'')+
      note('전체 선수 기준 '+esc(c.meta?.date)+' · 450분 이상, 공개 지표 2개 이상 · 유효 표본 8명 미만 리그 '+m.small+'개는 제외했어요. 조건 안 인원이 적으면 한 선수의 기록에 따라 순서가 바뀔 수 있어요.');
  }
  function detail(c,k){
    const x=c.by.get(ui.id);
    if(!x||!x.slots.includes(k))return lack('확인한 선수의 자리와 달라요.');
    const p=x.p,m=match(c,x,k),a=profile(c,k),u=price(p,c.H),w=pay(c.d,p),d=ui.dist;
    const attrs=a.must.map(([t,n],i)=>{
      const r=attr(p,t);
      return cell(esc(c.H.scAttrKo(t))+' ≥ '+n,(r?r[0]+(r[1]===r[0]?'':'–'+r[1]):'미상')+' '+(m.parts[i]==null?'?':m.parts[i]?'✓':'×'));
    }).join('');
    return `<div class="slp-line"><h3>${esc(p.name)}</h3>${badge(c,x,k)}${esc(p.club)} · ${esc(p.lg||'리그 미상')}
      ${btn('open','선수 카드',x.key)}${btn('evidence','근거 보기',x.key)}
      ${!c.store.board[x.key]?btn('add','후보 명단에 담기',x.key):btn('funnel','진행 중',k)}</div>
      ${note(esc(roles[a.ip][0])+' / '+esc(roles[a.oop][0])+' · '+m.hint)}
      <div class="slp-market">${cell('나이',p.age?esc(p.age)+'세':'미상')}${cell('출전',count(p.minutes)!=null?p.minutes+'분':'미상')}
      ${cell('시세',u?fmt(u.unit,u.lo)+' – '+fmt(u.unit,u.hi):'미상')}${cell('주급',w?fmt(w.unit,w.n):'미상')}${attrs}</div>
      <h4>재판매 관점 <small>참고 · 예측 아님</small></h4>
      ${note(esc(d?.signal||'나이·계약 정보 미상'))}${d?.n?`<div class="slp-market">${cell('같은 리그·자리, ±2세',d.n+'명')}${cell('하위 25% 경계',fmt(d.unit,d.lo))}${cell('현재 시세 중앙값',fmt(d.unit,d.median))}${cell('상위 25% 경계',fmt(d.unit,d.hi))}</div>`:lack(esc(d?.why||'현재 시세가 없어요.'))}
      ${btn('back','목록으로')}`;
  }
  function successionView(c){
    if(!c.team.size)return lack('주전 명단과 선수단에서 같은 선수를 확인할 수 없어요.');
    if(!c.team.xi.length)return note('확인된 주전 중 30세 이상이거나 계약이 12개월 이하인 선수가 없어요.');
    const rows='<div class="slpf-cards">'+c.team.xi.map(({p,k,months})=>{
      const internal=ui.inside?.[k]||[],ext=externals(c,k);
      const age=count(p.age,60),left=day(p.contract)!=null&&p.contract>=date(c.d)?count(months):null;
      const face=Y.faceHtml?.(pid(p)?p.id:null,p.name,'face slpf-portrait','me')||'<b>'+esc(clean(p.name).slice(0,1) || '?')+'</b>';
      return `<div class="slpf-box slpf-person">
        <div class="slpf-id"><div>${face}</div><b>${k} · ${esc(p.name)}</b><span class="slpf-chip">${ext.length?'외부 '+ext.length+'명':'다른 팀 후보 없음'}</span></div>
        <div class="slpf-gauges">
          <div><b>${age?age+'세':'나이 미상'}</b>${age?bar(age,40,30)+'<small>기준 30세 · 최대 40세</small>':''}</div>
          <div><b>${left!=null?'계약 '+left+'개월 남음':'계약 미상'}</b>${left!=null?bar(left,36,12)+'<small>기준 12개월 · 최대 36개월</small>':''}</div>
        </div>
        <details data-succ-id="${pid(p)}" ${ui.expanded?.has(pid(p))?'open':''}><summary>내부 후보와 영입 보드</summary>
        <small>내부 후보 · 공이 있을 때와 없을 때 중 낮은 점수</small>
        <div class="slpf-tags">${internal.length?internal.map(t=>'<span class="slpf-chip">'+esc(t.name)+' '+t.score.toFixed(1)+'</span>').join(''):lack('같은 자리의 비주전 또는 공개 능력치가 부족해요.')}</div>
        <small>외부 후보 · 영입 보드 순서</small>
        <div class="slpf-tags">${[0,1,2].map(i=>ext[i]?btn('detail',(i+1)+' '+esc(ext[i].x.p.name)+' '+badge(c,ext[i].x,k),ext[i].key):btn('funnel',(i+1)+' 후보 찾기',k)).join('')}</div></details>
      </div>`;
    }).join('')+'</div>';

    return note('주전 중 30세 이상 또는 계약 12개월 이하를 살펴봐요. ‘대체 후보 없음’은 다른 팀에서 대체할 선수를 아직 찾지 못한 자리예요. 내부 후보는 자리별 대안이라 중복될 수 있어요.')+rows+
      `<div class="slp-line">${tab('sim','닮은 선수')}${tab('timing','자유계약')}${tab('board','보드 우선순위')}</div>`;
  }
  function decisionView(c,k){
    const b=c.store.board[ui.id],x=c.by.get(ui.id);
    if(!b)return lack('영입 보드에 후보를 먼저 담아 주세요.');
    const alts=[...new Set([...c.rows.map(t=>t.key),...c.by.keys()])].filter(id=>id!==ui.id&&c.by.get(id)?.slots.includes(k)&&!['drop','done'].includes(c.store.board[id]?.st));
    const alt=i=>select('alt'+i,'대안 '+(i+1),options(['',...alts],alts[i]||'',id=>id?c.by.get(id).p.name+' · '+(c.by.get(id).p.club||'소속 미상'):'자료 부족'));
    return `<form data-slform="decision"><div class="slp-line">${pick(k)}<b>${esc(b.name)}</b>${badge(c,x,k)}${date(c.d)}</div>
      <div class="slp-line">${alt(0)}${alt(1)}</div>${alts.length<2?lack('같은 자리에서 확인 가능한 대안만 남겨요.'):''}
      <div class="slp-line">${input('reason','결정 이유 한 줄','','maxlength="140" required placeholder="이 선수를 택한 이유를 적어 주세요"')}</div>
      <div class="slp-line"><button type="submit" class="ghost">${ui.finish?'카드 저장 · 영입 완료':'결정 카드 저장'}</button>${btn('funnel','취소',k)}</div></form>`;
  }
  const cardId=r=>JSON.stringify([r.club,r.date,r.key]);
  function resultView(c,r,n){
    const t=r.results?.[n],age=days(r.date,date(c.d));
    if(!t&&n===180&&age>=365)return lack('180~364일 사이에 남긴 결과가 없어요.');
    const wait=age<n?note((n-age)+'일 뒤 확인해요.'):btn('record','현재 결과 기록',cardId(r),'data-n="'+n+'"');
    if(!t||t.at>date(c.d))return '<div><small>'+n+'일 결과</small>'+(t?'날짜를 되돌려 기록을 숨겼어요.':wait)+'</div>';
    const a=v=>v==null?'—':esc(v);
    return `<div><small>${n}일 결과 · ${esc(t.at)} · ${esc(t.season)}</small>
      ${t.identified?`<strong>${a(t.apps)}경기 · ${a(t.minutes)}분 · ${a(t.goals)}골 ${a(t.assists)}도움</strong>`:lack('선수단에서 같은 ID와 이름을 찾지 못했어요.')}
      <small>이적료 ${esc(t.fee||'미상')} · 급여 ${esc(t.wage||'미상')}</small></div>`;
  }
  function reviewView(c){
    const cards=c.cards.map(r=>`<div class="slpipe-row"><div>${cell(esc(r.date)+' · '+r.slot,esc(r.name)+' · 조건 충족 '+(count(r.fit,5)??'—')+'/5')}
      <span>${esc(r.reason)}</span><small>대안 · ${[0,1].map(i=>esc(r.alts?.[i]?.name||'자료 부족')).join(' / ')}</small></div>${resultView(c,r,180)}${resultView(c,r,365)}${trend(c,r)}</div>`);
    return note('결정 후 180일·365일이 지나면 그날 확인한 시즌 누계와 실제 이적료·표시 급여를 기록해요. 이전 시즌과 합산하지 않아요. 늦게 열면 실제 확인 날짜도 남겨요.')+
      (cards.join('')||note('아직 결정 카드가 없어요. 진행 중인 후보의 협상 단계에서 이유와 대안을 남겨 보세요.'))+
      `<div class="slp-line">${btn('funnel','결정 후보 보기',ui.slot)}${btn('history','추천 복기로 이동')}</div>`;
  }
  const pages={profile:['원하는 선수 조건',editor],funnel:['자리별 영입 진행 상황',funnel],market:['가성비 좋은 리그',marketView],detail:['선수 조건과 현재 시세',detail],succ:['주전을 대신할 선수',successionView],decide:['결정 카드',decisionView],review:['추천 성적표 · 결정 결과',reviewView]};
  function panel(c){
    if(!pages[ui.view])return '';
    const [title,render]=pages[ui.view];
    const flow=ui.view==='funnel',status=`<div class="slp-status" role="status">${esc(ui.message)}</div>`;
    return `<section class="card slp-body" aria-label="${title}"><div class="slp-title"><h3>${title}</h3>
      ${flow?funnelNav(c,ui.slot)+status:''}${btn('close','접기')}</div>
      ${flow?'':status}${render(c,ui.slot)}</section>`;
  }
  const css=`
#view-scout :is(.slp-body,.slp-strip,.slp-fit),.sc-ov .slp-fit{--yg-ink:var(--ink);--yg-paper:var(--panel);--yg-key:var(--acc-t,var(--acc));--yg-rule:var(--line)}
body #view-scout .card.slp-body :is(button,select,small,summary,.slp-fit),body #view-scout .slp-strip :is(button,b,strong),body #view-scout .slp-fit{font-size:max(.88rem,14px)!important;line-height:1.45!important}
.slp-strip,.slp-body{box-sizing:border-box;font-family:var(--yg-sans);color:var(--yg-ink);background:var(--yg-paper);font-size:max(14px,1rem);line-height:1.5;min-width:0;max-width:100%;margin-block:.65rem 1rem}
.slp-strip,.slp-line,.slp-counts,.slp-title{display:flex;align-items:center;flex-wrap:wrap;gap:.45em}
.slp-strip{padding:.56em .8em;border-block:1px solid var(--yg-rule);border-inline-start:.3em solid var(--yg-key);gap:.35em .6em}
.slp-strip>b{margin-right:.25em;white-space:nowrap}
.slp-counts{flex:1 1 auto;gap:.25em}
.slp-strip button.ghost,.slp-body button.ghost{font:inherit;font-weight:600;line-height:1.4;white-space:normal;height:auto;padding:.36em .65em;color:var(--yg-ink);border:1px solid var(--yg-rule);overflow-wrap:anywhere;background:var(--yg-paper);max-width:100%}
.slp-counts button.ghost{border-color:transparent;padding:.25em .36em}
.slp-body button.ghost:hover,.slp-strip button.ghost:hover,.slp-strip button.ghost[aria-pressed=true],.slp-body button.ghost[aria-pressed=true],.slp-body button.ghost[type=submit]{background:color-mix(in srgb,var(--yg-key) 12%,var(--yg-paper));border-color:var(--yg-key)}
.slp-strip strong,.slp-body strong{font-variant-numeric:tabular-nums;font-weight:750}
.slp-body{padding:clamp(1em,2vw,1.65em);container-type:inline-size;overflow-wrap:anywhere}
.slp-body>*{max-width:none;margin-inline:0}
.slp-body .slp-title{justify-content:space-between;border-bottom:1px solid var(--yg-rule);padding-bottom:.8em;margin-bottom:1em}
.slp-body h3,.slp-body h4{font-size:1.12em;color:var(--yg-ink);margin:0;padding:0}
.slp-body h4{margin-block:1.15em .6em}
.slp-body small,.slpipe-note,.slp-status,.slp-fit{color:var(--yg-ink);font-size:max(14px,.92em);line-height:1.5}
.slp-body small{display:block;font-weight:500}
.slp-body h4 small{display:inline}
.slpipe-note,.slp-status:not(:empty){padding-block:.75em}
.slp-status:not(:empty){font-weight:700;border-inline-start:.25em solid var(--yg-key);padding-inline:.7em;margin-bottom:.7em}
.slp-fit.slp-missing{border:0;margin:0 .3em;line-height:1;cursor:help;white-space:nowrap}
#view-scout .slp-explain{font-size:max(14px,.92rem);line-height:1.5;margin:.4em 0 .75em;color:var(--ink)}
.slp-fit{display:inline-block;font-weight:650;white-space:normal;overflow-wrap:anywhere;max-width:100%;border-bottom:2px solid var(--yg-key);margin:.15em .2em;vertical-align:middle}
.slp-line{margin-block:.35em;align-items:end;gap:.65em}
.slp-body label{display:grid;gap:.3em;font-size:1em;flex:1 1 12em;min-width:0;font-weight:600}
.slp-body :is(input:not([type=checkbox]),select){font:inherit;min-width:0;max-width:100%;width:100%;padding:.5em;border:1px solid var(--yg-rule);color:var(--yg-ink);background:var(--yg-paper);box-sizing:border-box;height:auto}
.slp-body .slp-check{display:inline-flex;flex:none;align-items:center;font-weight:500;cursor:pointer}
.slp-check input{width:1.1em;height:1.1em;accent-color:var(--yg-key)}
.slpipe-grid,.slp-attrs,.slp-steps,.slp-market,.slpipe-row{display:grid;gap:.75em 1em;align-items:center;grid-template-columns:repeat(auto-fit,minmax(min(100%,10em),1fr));margin-block:.75em}
.slp-attrs{grid-template-columns:repeat(auto-fit,minmax(min(100%,14em),1fr))}
.slp-attrs>div{display:grid;gap:.4em;grid-template-columns:minmax(0,1fr) 4.6em}
.slp-steps{grid-template-columns:repeat(4,1fr)}
.slp-steps button.ghost{display:flex;justify-content:space-between;align-items:center;gap:.35em;padding:.7em;text-align:left}
.slp-steps strong{font-size:1.35em}
.slpipe-row,.slp-market{border-top:1px solid var(--yg-rule);padding-block:.7em;margin:0 auto;grid-template-columns:1fr 1.1fr 1.05fr}
.slp-market{grid-template-columns:repeat(auto-fit,minmax(min(100%,9.5em),1fr))}
.slp-market>div,.slpipe-row>div{min-width:0}
.slp-market>.slp-line{grid-column:1/-1}
.slp-body summary{cursor:pointer}
@container(max-width:62em){.slpipe-row{grid-template-columns:1fr 1fr}.slpipe-row>div:first-child{grid-column:1/-1}.slp-steps{grid-template-columns:1fr 1fr}}
@container(max-width:36em){.slpipe-row,.slp-steps{grid-template-columns:1fr}}
.slp-body{--slpf-tone:var(--yg-good,var(--ok,var(--yg-key)));--slpf-tint:color-mix(in srgb,var(--yg-key) 6%,var(--yg-paper))}
.slpf-view,.slpf-cards,.slpf-gauges,.slpf-trend,.slpf-id,.slpf-lane,.slpf-rung{display:grid;align-items:center;gap:.75em;font-variant-numeric:tabular-nums}
.slpf-view,.slpf-cards{align-items:stretch;margin-block:1em}
.slp-body:has(>.slpf-view)>*{max-width:none;margin-inline:0}
.slpf-view{grid-template-columns:minmax(0,9fr) minmax(0,11fr);align-items:start}
.slpf-view .slp-steps{grid-template-columns:repeat(2,minmax(0,1fr));gap:.45em;margin:.35em 0}
.slpf-view .slp-steps button.ghost{padding:.55em .7em;width:100%;aspect-ratio:4;min-height:3em}
@container(min-width:86em){.slpf-view .slp-steps{grid-template-columns:repeat(4,minmax(0,1fr))}}
@container(max-width:24em){.slpf-view .slp-steps{grid-template-columns:1fr}}
.slp-body .slpf-nav>label{display:flex;align-items:center;flex:0 1 auto}
.slp-body .slpf-nav select{width:auto;max-width:100%}
.slp-body:has(>.slpf-view) .slp-title{justify-content:flex-start;gap:.5em 1em;margin-bottom:.6em}
.slp-title .slp-status{margin:0;padding-block:.15em;flex:1 1 9em}
@container(max-width:60em){.slpf-nav{order:2;flex-basis:100%}}
.slp-title .slp-status:empty{display:none}
.slp-title [data-slp=close]{margin-inline-start:auto}
.slpf-items{display:grid;gap:0 1.8em;grid-template-columns:repeat(auto-fit,minmax(min(100%,49em),1fr))}
.slpf-items>.slpipe-row{margin:0;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr) auto}
@container(max-width:62em){.slpf-items>.slpipe-row{grid-template-columns:1fr auto}}
@container(max-width:36em){.slpf-items>.slpipe-row{grid-template-columns:1fr}}
.slpf-cards{grid-template-columns:repeat(auto-fit,minmax(min(100%,18em),1fr));align-items:start}
.slp-body{scroll-margin-block-start:4rem}
.slpf-box.slpf-person{padding:.7em}
.slpf-person .slpf-gauges{align-items:start;margin:.45em 0;padding:.45em 0}
.slpf-person summary{font-weight:650}
.slpf-person details[open] summary{margin-bottom:.6em}
#view-scout .slp-body:not(:has(.slpipe-row,.slpf-cards,.slpf-view,.slp-attrs,.slp-market,.slpipe-grid)){max-width:min(100%,54rem)}
.slpf-box,.slpf-trend{min-width:0;border-radius:.7em;border:1px solid var(--yg-rule);background:var(--slpf-tint);padding:.9em}
.slpf-view>.slpf-box:first-child{display:grid;align-self:stretch;grid-template-rows:auto auto 1fr auto auto auto;gap:.3em}
.slpf-view>.slpf-box:last-child{display:grid;grid-template-rows:auto auto auto;grid-auto-rows:minmax(min-content,1fr);align-self:stretch}
.slpf-shape{margin:.4em 0;display:grid;grid-template-rows:repeat(4,minmax(2em,1fr))}
.slpf-rung{grid-template-columns:4.25em minmax(0,1fr) minmax(4em,auto);gap:.4em}
.slpf-rung>b{text-align:right}
.slpf-rung svg{width:100%;height:100%;contain:size;min-height:2em;fill:var(--yg-key)}
.slpf-rung:first-child svg{opacity:.5}
.slpf-rung:nth-child(2) svg{opacity:.76}
.slpf-rung:last-child svg{fill:var(--slpf-tone)}
.slpf-lane{grid-template-columns:3.75em repeat(4,minmax(0,1fr));gap:.3em;text-align:center;margin-top:.28em}
.slpf-labels{margin-top:.8em}
.slpf-lane>span{--slpf-dye:var(--yg-key);font-weight:650;background-color:var(--yg-paper);background-image:linear-gradient(90deg,color-mix(in srgb,var(--slpf-dye) 22%,transparent) var(--slpf-size),transparent var(--slpf-size));border-radius:.32em;padding:.16em 0}
.slpf-lane>span:last-child{--slpf-dye:var(--slpf-tone)}
.slpf-lane.is-current>span{box-shadow:inset 0 0 0 1px var(--yg-key)}
.slp-body .slpf-lane button.ghost{padding:.16em .24em}
.slpf-meter{position:relative;display:block;height:.57em;max-width:24em;border-radius:.22em;background:color-mix(in srgb,var(--yg-ink) 14%,transparent);margin:.45em 0}
.slpf-meter>i{display:block;height:100%;background:var(--yg-key);border-radius:inherit}
.slpf-meter>em{position:absolute;width:2px;transform:translateX(-1px);height:166%;top:-33%;background:var(--yg-ink)}
.slpf-league.slp-market{grid-template-columns:1fr 1.25fr 1.25fr .58fr}
.slpf-league>div:nth-child(3) i,.slpf-gauges>div:first-child i{background:var(--slpf-tone)}
.slpf-id{grid-template-columns:3.3em minmax(0,1fr) auto}
.slp-body .slpf-portrait{width:3.25em;height:3.25em;max-width:100%;object-fit:contain;vertical-align:middle}
.slp-body .slpf-portrait[hidden]{display:none!important}
.slpf-gauges{grid-template-columns:1fr 1fr;border-block:1px solid var(--yg-rule);margin-block:.7em;padding:.6em 0}
.slpf-tags,.slpf-legend{display:flex;flex-wrap:wrap;gap:.4em;margin-block:.35em .7em}
.slpf-chip{border-radius:.4em;border:1px solid color-mix(in srgb,var(--slpf-tone) 65%,var(--yg-rule));background:color-mix(in srgb,var(--slpf-tone) 10%,var(--yg-paper));padding:.25em .5em;font-weight:650}
.slpf-trend{grid-column:1/-1;grid-template-columns:1fr minmax(0,20em) 1fr}
.slpf-trend svg{max-width:20em;display:block;width:100%;margin:auto}
.slpf-trend path{fill:none;stroke:var(--yg-rule);stroke-width:1}
.slpf-trend path.slpf-target{stroke:var(--yg-ink);stroke-width:1.5;stroke-dasharray:5 4}
.slpf-trend path.slpf-actual{stroke:var(--yg-key);stroke-width:3}
.slpf-trend circle{fill:var(--yg-key);stroke:var(--yg-paper);stroke-width:1.5}
.slpf-legend{justify-content:space-between;margin:0 auto;max-width:20em}
@container(max-width:39em){.slpf-view,.slpf-trend{grid-template-columns:1fr}.slpf-league.slp-market{grid-template-columns:1fr 1fr}}
@container(max-width:26em){.slpf-gauges,.slpf-league.slp-market{grid-template-columns:1fr}.slpf-box{padding:.55em}.slpf-id{grid-template-columns:3.3em minmax(0,1fr)}.slpf-id>.slpf-chip{grid-column:1/-1}.slpf-lane{gap:.15em}}

`;
  const marker='[data-scp],[data-slpid],[data-cmpdel],[data-cmppick],[data-fwk][data-fwon],[data-d10bp]';
  // Lazy modPiece replacements and live search results are inserted after the main render.
  let observer;
  function watchRows(v){
    if(!observer){
      observer=new MutationObserver(changes=>{
        if(!ready()||Y.state.data!==ctx.d)return;
        if(changes.some(m=>[...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&!n.matches('.slp-fit')&&
          (n.matches(marker)||n.querySelector(marker)))))decorate(ctx,v);
      });
      observer.observe(v,{childList:true,subtree:true});
    }
    observer.takeRecords();
  }
  function decorate(c,v){
    const sel=v.querySelector('[data-yev=slot]')?.value||Y.state.scSlot;
    for(const el of v.querySelectorAll(marker)){
      if(el.closest('.slp-body')||el.namespaceURI?.includes('svg')||el.matches('button[data-scp]:not(.d10-btn)'))continue;
      const key=el.dataset.scp||el.dataset.slpid||el.dataset.cmpdel||el.dataset.cmppick||el.dataset.fwk||el.dataset.d10bp;
      const x=c.by.get(key);
      if(!x&&!c.store.board[key]&&(!/^i[1-9]\d*$/.test(key)||array(c.d.squad).some(p=>pid(p)===key)))continue;
      const k=x?groupOf(c,x,el.dataset.scslot||el.querySelector('[data-yeslot]')?.dataset.yeslot||sel):'';
      const target=el.closest('.d10b-c')?.querySelector('.d10b-l')||(el.matches('[data-cmpdel],[data-fwon]')?el.parentElement:el.querySelector('.sc-ans .chips,.ye-id,.sc-who,.who,.bdwho span,.scu-who span,.sc-bc-top span,.ra-hd,.fw-pr>div,.sc-spot h3,td:nth-child(2)')||el);
      if(!target||target.querySelector('.slp-fit'))continue;
      target.insertAdjacentHTML('beforeend',badge(c,x,k));
    }
    const guide=v.querySelector('.slp-explain');
    if(!v.querySelector('.slp-missing'))guide?.remove();
    else if(!guide)v.querySelector('.slp-strip')?.insertAdjacentHTML('afterend',
      '<p class="slp-explain">ⓘ 표시가 있는 선수는 선수 정보나 자리를 확인할 수 없어 조건을 비교하지 못했어요.</p>');
  }
  function editing(d,v){
    return !!(ctx&&ui.view&&ctx.sig===owner(d)&&!locked(d)&&ui.tab===Y.state.scTab&&v?.querySelector('.slp-body')&&
      (ui.dirty||doc.activeElement?.closest('.slp-body')?.querySelector('input:focus,select:focus')));
  }
  function mount(d,v,H){
    if(d!==Y.state.data||Y.state.view!=='scout'||!v.isConnected)return;
    if(locked(d)){
      if(Y.state.noClub||!d.club)v.querySelector('.sc-head')?.insertAdjacentHTML('afterend',lack('맡은 구단이 없어 영입 현황을 표시할 수 없어요.'));
      return;
    }
    if(!doc.getElementById('slpipe-css')){
      const style=doc.createElement('style');style.id='slpipe-css';style.textContent=css;doc.head.appendChild(style);
    }
    if(ui.sig!==owner(d)){
      ui={sig:owner(d),slot:slots.includes(Y.state.scSlot)?Y.state.scSlot:'ST'};
      lastMarket=null;
    }
    const c=context(d,H);
    if(v.matches('.sc-ov')){
      v.dataset.slOwner=c.sig;ctx=c;
      const id=v.querySelector('[data-yejump],[data-scadd],[data-scmv]')?.dataset;
      const x=c.by.get(id?.yejump||id?.scadd||id?.scmv),k=x&&groupOf(c,x,id?.yeslot||ui.slot);
      if(x&&k)v.querySelector('.sc-dt-id h2')?.insertAdjacentHTML('afterend',badge(c,x,k)+btn('detail','선수 조건 · 다시 팔 때',x.key)+
        (active.includes(c.store.board[x.key]?.st)?btn('finish','결정 카드 · 영입 완료',x.key):''));
      return;
    }
    if(ui.tab!==Y.state.scTab){ui.view='';ui.tab=Y.state.scTab;ui.dirty=false;}
    ctx=c;
    if(ui.market&&(ui.market.world!==c.world||ui.market.k!==ui.slot))ui.market=null;
    const head=v.querySelector('.sc-subt')||v.querySelector('.sc-head');
    if(!head)return;
    v.querySelector('.slp-strip')?.remove();v.querySelector('.slp-body')?.remove();v.querySelector('.slp-explain')?.remove();
    head.insertAdjacentHTML('afterend',strip(c)+panel(c));
    if(ui.view)v.querySelector('.slp-strip [data-slp="'+ui.view+'"]')?.setAttribute('aria-pressed','true');
    const rv=v.querySelector('.d10-rv summary');
    if(rv&&!rv.querySelector('[data-slp]'))rv.insertAdjacentHTML('beforeend',btn('review','결정 결과 '+c.cards.length));
    decorate(c,v);watchRows(v);
  }
  function redraw(message='',focus=false){
    ui.message=message;ui.dirty=false;ui.tab=Y.state.scTab;
    const v=doc.getElementById('view-scout');
    if(!v||!ctx)return;
    if(focus||Y.state.data!==ctx.d)Y.renderScout();
    else mount(ctx.d,v,ctx.H);
    if(focus)v.querySelector('.slp-body')?.scrollIntoView({block:'nearest'});
  }
  function warning(err){
    const t=doc.querySelector('#view-scout .slp-status');
    if(t)t.textContent=err instanceof Error&&/[가-힣]/.test(err.message)?err.message:'저장 공간이나 자료 형식을 확인해 주세요. 변경을 마치지 못했어요.';
  }
  function withE(c,fn){
    const view=ui.view,slot=ui.slot;
    const run=()=>{
      if(locked(Y.state.data)||Y.state.view!=='scout'||owner(Y.state.data)!==c.sig||ui.view!==view||ui.slot!==slot)return;
      try{fn(Y.mods.evidence);}catch(e){warning(e);}
    };
    if(Y.mods.evidence)return run();
    Y.loadMod('evidence',run,()=>warning(Error('영입 분석실을 불러오지 못했어요. 다시 눌러 주세요.')));
  }
  function update(c,id,fn){
    const s=Y.scStore(c.d),b=s.board[id];
    if(!b||!sameName(b.name,c.store.board[id]?.name)||b.st!==c.store.board[id]?.st||clean(b.t2||b.t).slice(0,10)>date(c.d))throw Error('보드의 단계나 날짜가 달라졌어요. 다시 확인해 주세요.');
    fn(b);Y.scSave(c.d,s);
    const actual=Y.scStore(c.d);
    if(JSON.stringify(actual.board[id])!==JSON.stringify(b))throw Error('보드에 저장하지 못했어요.');
    Y.state.scS=actual;
  }
  function decide(c,id,finish){
    const x=c.by.get(id),b=c.store.board[id];
    if(!b)return;
    const saved=c.cards.find(r=>r.key===id&&sameName(r.name,b.name)&&r.date===b.slDecision);
    if(saved){
      if(finish)update(c,id,t=>{t.st='done';t.t2=date(c.d);});
      ui.view='review';Y.state.scTab='rank';redraw(finish?'기존 결정 카드에 연결해 영입 완료로 옮겼어요.':'이 선수의 결정 카드를 열었어요.',true);
      return;
    }
    ui.slot=(x&&groupOf(c,x,b.slSlot||ui.slot))||(slots.includes(b.slSlot)?b.slSlot:slots.includes(ui.slot)?ui.slot:'ST');
    ui.id=id;ui.view='decide';ui.finish=finish;
    redraw('',true);
  }
  function saveDecision(c,form){
    const id=ui.id,b=c.store.board[id],k=ui.slot,x=c.by.get(id),reason=clean(form.get('reason'));
    const alts=[form.get('alt0'),form.get('alt1')].filter(Boolean);
    if(!reason||reason.length>140||!b||!slots.includes(k)||x&&!x.slots.includes(k))throw Error('선수의 자리와 이유 한 줄을 확인해 주세요.');
    if(alts.length!==new Set(alts).size||alts.some(i=>i===id||!c.by.get(i)?.slots.includes(k))||form.getAll('alt0').length!==1)throw Error('같은 자리의 서로 다른 대안을 골라 주세요.');
    const available=[...c.by.values()].filter(t=>t.key!==id&&t.slots.includes(k)&&!['drop','done'].includes(c.store.board[t.key]?.st));
    if(alts.length<Math.min(available.length,2))throw Error('확인 가능한 대안을 두 명까지 골라 주세요.');
    const card={date:date(c.d),club:c.d.club,season:c.d.season,slot:k,key:id,name:b.name,reason,
      // Snapshot the manager’s explicitly saved minimum, never a guessed forecast.
      targetMins:valid(c.book.slots?.[k],k)&&c.book.slots[k].mins>0?c.book.slots[k].mins:undefined,
      fit:x?match(c,x,k).n:null,alts:alts.map(t=>({key:t,name:c.by.get(t).p.name})),results:{}};
    const current=Y.scStore(c.d).board[id];
    if(!current||current.st!==b.st||current.name!==b.name)throw Error('후보의 단계가 바뀌었어요. 다시 열어 주세요.');
    persist(c,'desk10',o=>{
      const prev=o.decisions.find(r=>cardId(r)===cardId(card));
      if(!prev)o.decisions.unshift(card);
      else if(!ui.finish)throw Error('오늘 같은 선수의 카드가 있어요. 추천 성적표에서 확인해 주세요.');
    });
    try{
      update(c,id,t=>{t.slDecision=card.date;t.slSlot=k;if(ui.finish){t.st='done';t.t2=date(c.d);}});
    }catch(_){throw Error('카드는 저장했지만 보드에 연결하지 못했어요. 보드를 다시 확인해 주세요.');}
    ui.view='review';Y.state.scTab='rank';redraw('결정 카드를 남겼어요.',true);
  }
  function submit(e){
    const f=e.target;
    if(!f.matches('[data-slform]'))return;
    e.preventDefault();e.stopPropagation();
    if(!ready())return;
    const c=ctx,k=ui.slot,form=new FormData(f);
    try{
      if(f.dataset.slform==='decision')return saveDecision(c,form);
      withE(c,E=>{
        const get=n=>form.get(n),unit=get('unit'),read=n=>clean(get(n))?E.amount(get(n),unit)??NaN:null;
        const p={ip:get('ip'),oop:get('oop'),from:+get('from'),to:+get('to'),mins:+get('mins'),unit,fee:read('fee'),wage:read('wage'),
          must:Array.from({length:5},(_,i)=>[get('a'+i),+get('n'+i)]).filter(a=>a[0])};
        if(!valid(p,k))throw Error('나이 범위, 금액과 통화, 능력치 중복을 확인해 주세요.');
        persist(c,'slprof',o=>{o.v=1;o.slots={...o.slots,[k]:p};});
        ui.suggest=false;ui.market=null;ui.inside=null;
        redraw('이 커리어에 '+k+' 선수 조건을 저장했어요.',true);
      });
    }catch(err){warning(err);}
  }
  function ready(){
    return ctx&&Y.state.view==='scout'&&!locked(Y.state.data)&&ctx.sig===owner(Y.state.data);
  }
  function change(e){
    const t=e.target;
    if(!t.closest?.('.slp-body')||!ready())return;
    const c=ctx;
    try{
      if(t.hasAttribute('data-slassign')){
        const id=t.dataset.slassign;
        if(!c.by.get(id)?.slots.includes(t.value))return;
        update(c,id,b=>{b.slSlot=t.value;});
        ui.slot=t.value;ui.page=0;redraw('후보의 자리를 바꿨어요.',true);
      }else if(t.hasAttribute('data-slcheck')){
        const mask=1<<+t.dataset.slcheck;
        update(c,t.dataset.id,b=>b.slChecks=t.checked?(b.slChecks||0)|mask:(b.slChecks||0)&~mask);
        redraw('확인한 일을 보드에 저장했어요.');
      }else if(t.name==='slSlot'){
        ui.slot=t.value;ui.suggest=false;ui.market=null;ui.page=0;ui.stage=null;
        redraw();
      }
    }catch(err){if(t.type==='checkbox')t.checked=!t.checked;warning(err);}
  }
  function click(e){
    const t=e.target.closest?.('button[data-slp],[data-sctab]');
    if(!t||!t.closest('#view-scout,.sc-ov'))return;
    if(t.hasAttribute('data-sctab')){ui.view='';ui.dirty=false;return;}
    const overlay=t.closest('.sc-ov');
    if(overlay?.dataset.slOwner&&(!ready()||overlay.dataset.slOwner!==ctx.sig)){
      e.preventDefault();e.stopPropagation();overlay.querySelector('.tw-x')?.click();return;
    }
    if(!ready())return;
    const c=ctx,{slp:a,id,to}=t.dataset;
    e.preventDefault();e.stopPropagation();
    if(t.closest('.sc-ov'))t.closest('.sc-ov').querySelector('.tw-x')?.click();
    try{
      if(a==='finish'||a==='decide')return decide(context(Y.state.data,c.H),id,a==='finish');
      if(a==='close'){ui.view='';redraw();return;}
      if(a==='open')return Y.scOpen(id);
      if(a==='evidence'){ui.dirty=false;ui.view='';Y.state.yeJump=[c.d.career,c.d.club,ui.slot,id];return Y.navGo('scout@evidence');}
      if(a==='history'){
        ui.view='';Y.state.scTab='rank';redraw('',true);
        const box=doc.querySelector('#view-scout .d10-rv');
        if(box){box.open=true;box.scrollIntoView({block:'center'});}
        else Y.toast?.('📋','자료 부족','추천 목록이 있어야 복기를 열 수 있어요.');
        return;
      }
      if(a==='detail'){
        const x=c.by.get(id),k=x&&groupOf(c,x,ui.view==='succ'?rowOf(c,id)?.k:ui.slot);
        if(!k)return;
        ui.prev=ui.view;ui.id=id;ui.slot=k;ui.view='detail';
        ui.dist=distribution(c,x,k);redraw('',true);return;
      }
      if(a==='back'){ui.view=ui.prev||'funnel';redraw();return;}
      if(a==='suggest'){ui.suggest=true;redraw('전술에서 제안한 값이에요. 저장하면 반영돼요.');return;}
      if(a==='add'){
        const x=c.by.get(id);
        if(!x||!x.slots.includes(ui.slot)||Y.scStore(c.d).board[id]||!c.H.scBoardAdd(c.d,id,ui.slot))throw Error('현재 명단에서 후보를 확인할 수 없어요.');
        const s=Y.scStore(c.d);
        if(!s.board[id])throw Error('후보를 저장하지 못했어요.');
        Y.state.scS=s;
        ui.view='funnel';ui.stage='watch';ui.page=0;redraw('후보 명단에 담았어요.',true);return;
      }
      if(a==='move'){
        if(![...active,'drop'].includes(to))return;
        update(c,id,b=>{b.st=to;b.t2=date(c.d);});
        if(to!=='drop')ui.stage=to;
        ui.page=0;redraw('보드에 반영했어요.',true);return;
      }
      if(a==='stage'){ui.stage=id;ui.page=0;redraw();return;}
      if(a==='page'){ui.page=+id;redraw();return;}
      if(a==='compute'){
        const box=t.closest('.slp-body'),unit=box.querySelector('[name=slUnit]').value,s=box.querySelector('[name=slLimit]').value;
        withE(c,E=>{
          const limit=E.amount(s,unit),k=ui.slot,now=context(Y.state.data,c.H);
          if(!now)return;
          if(!lastMarket||lastMarket.stamp!==now.sig||lastMarket.world!==now.world||lastMarket.k!==k||lastMarket.unit!==unit||lastMarket.limit!==limit)
            lastMarket={...market(now,k,unit,limit,E),stamp:now.sig,world:now.world,k,unit,limit};
          ui.market=lastMarket;redraw();
        });return;
      }
      if(a==='record'){
        const n=+t.dataset.n;
        if(![180,365].includes(n))return;
        persist(c,'desk10',o=>{
          const r=o.decisions.find(t=>cardId(t)===id&&t.club===c.d.club);
          if(!r||!due(c.d,r,n))throw Error('확인 날짜나 기존 기록을 확인해 주세요.');
          const result=outcome(c.d,r);
          if(!result.identified&&!result.fee)throw Error('자료 부족 · 같은 선수의 출전이나 이적 기록이 없어 다음에 다시 확인해 주세요.');
          (r.results||(r.results={}))[n]=result;
        });
        redraw(n+'일 후 결과를 저장했어요.');return;
      }
      if(!pages[a])return;
      ui.view=a;ui.page=0;ui.suggest=false;
      if(a==='funnel'){ui.stage=ui.tab==='rank'&&t.textContent.includes('결정 후보')?'talk':null;if(id)ui.slot=id;}
      if(!slots.includes(ui.slot)&&!(a==='funnel'&&ui.slot==='?'))ui.slot='ST';
      if(a==='succ'){
        withE(c,E=>{
          ui.inside=ui.inside||Object.fromEntries([...new Set(c.team.xi.map(t=>t.k))].map(k=>[k,successors(c,k,E)]));
          redraw('',true);
        });return;
      }
      if(a==='review')Y.state.scTab='rank';
      redraw('',true);
    }catch(err){warning(err);}
  }
  if(doc){
    doc.addEventListener('toggle',e=>{
      const el=e.target,id=el.dataset?.succId;
      if(!id||!el.isConnected||!el.closest('#view-scout .slpf-person'))return;
      ui.expanded ||= new Set();
      if(el.open)ui.expanded.add(id);else ui.expanded.delete(id);
    },true);
    doc.addEventListener('click',click,true);
    doc.addEventListener('change',change,true);
    doc.addEventListener('submit',submit,true);
    doc.addEventListener('input',e=>{if(e.target.closest?.('.slp-body')&&e.target.type!=='checkbox')ui.dirty=true;},true);
  }
  function leaveScout(){
    observer?.disconnect();
    observer=ctx=lastPool=lastMarket=null;
    ui={};
  }
  return {leaveScout,mount,editing,successors,context,propose,valid,match,market,distribution,outcome,due,locked};
});
