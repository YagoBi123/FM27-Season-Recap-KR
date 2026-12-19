/* Contract centre. All assumptions are transient and concern this projection only. */
(function(Y) {
  'use strict';
  if(!Y?.mods||Y.mods.expiry)return;
  const iso=t=>typeof t==='string'&&/^[1-9]\d{3}-\d\d-\d\d$/.test(t)&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString().slice(0,10)===t;
  const id=p=>/^[1-9]\d*$/.test(p.id)&&Number.isSafeInteger(+p.id)?String(p.id):'';
  const ratio=(n,total)=>n==null||!total?null:100*n/total;
  function project(g,kept) {
    const pending=g.players.filter(p=>!p.id||!kept.has(p.id));
    const known=pending.filter(p=>p.minutes!=null);
    const sum=known.reduce((n,p)=>n+p.minutes,0);
    const remaining=pending.length>known.length&&!sum?null:sum;
    return {...g,remaining,remainingPct:ratio(remaining,g.total),retained:g.players.length-pending.length};
  }
  // Shared with other read-only surfaces. Percentages are 0..100, null means unavailable.
  // The denominator is time played in ALL roles by squad members with this listed position.
  function calculate(d,date,keptIds=[]) {
    const day=String(d?.gameDate||'').slice(0,10);
    const squad=Array.isArray(d?.squad)?d.squad.filter(p=>typeof p?.name==='string'&&p.name.trim()):[];
    const result={day,dates:[],date:null,groups:[],expired:0,unknown:0,loans:0,duplicates:0,count:0};
    if(!iso(day)||!squad.length)return result;
    const ids=new Map(), rows=[], dates=new Set();
    for(const p of squad) if(id(p))ids.set(id(p),(ids.get(id(p))||0)+1);
    for(const p of squad) {
      if(ids.get(id(p))>1){result.duplicates++;continue;}
      if(p.loanedIn){result.loans++;continue;}
      const end=iso(p.contract)?p.contract:null;
      if(end&&end<day){result.expired++;continue;}
      if(end)dates.add(end);else result.unknown++;
      const raw=[p.pos,p.bestPos].find(x=>typeof x==='string'&&x.trim()), role=raw?Y.posName(raw.trim())||'':'';
      const minutes=Number.isSafeInteger(p.minutes)&&(p.minutes>0||p.minutes===0&&p.apps===0)?p.minutes:null;
      // LiveHub.wage is weekly GBP. wageText uses the user's display currency.
      const wage=typeof p.wageText==='string'&&p.wageText.trim().replace(/\s*(?:p\/w|per week|\/wk|\/week)$/i,'')||(
        Number.isFinite(p.wage)&&p.wage>0?'£'+p.wage.toLocaleString('ko-KR'):'미확인');
      rows.push({id:id(p),name:p.name,pos:role,end,minutes,wage});
    }
    result.dates=[...dates].sort();
    const selected=date??result.dates[0];
    if(!dates.has(selected))return result;
    result.date=selected;
    const kept=new Set(Array.from(keptIds||[],String)), groups=new Map();
    for(const p of rows) {
      if(!groups.has(p.pos))groups.set(p.pos,{pos:p.pos,players:[],total:null,missing:0,due:null});
      const g=groups.get(p.pos);
      if(p.minutes==null)g.missing++;
      else if(p.pos)g.total=(g.total??0)+p.minutes;
      if(p.end!==selected)continue;
      result.count++;
      g.players.push(p);
      if(p.minutes!=null)g.due=(g.due??0)+p.minutes;
    }
    for(const g of groups.values())if(g.players.length) {
      g.players.sort((a,b)=>(b.minutes??-1)-(a.minutes??-1));
      if(!g.due&&g.players.some(p=>p.minutes==null))g.due=null;
      g.pct=ratio(g.due,g.total);
      result.groups.push(project(g,kept));
    }
    result.groups.sort((a,b)=>(b.pct??-1)-(a.pct??-1)||(b.due??-1)-(a.due??-1));
    return result;
  }

  const esc=x=>Y.esc(String(x)), fmt=n=>n==null?'미확인':n.toLocaleString('ko-KR')+'분';
  const pct=n=>n==null?'–':n.toFixed(1)+'%';
  const kept=new Set();
  let owner='',model,index=0;
  function group(g,i) {
    const active=index===i;
    return '<button type="button" data-ex-group="'+i+'" aria-pressed="'+active+'">'+
      '<b>'+esc(g.pos||'미확인')+'</b><span><span>'+fmt(g.due)+' / '+fmt(g.total)+
      (g.missing?' · 시간 미확인 '+g.missing+'명':'')+'</span>'+
      '<i><i style="width:'+(g.pct??0)+'%"></i></i></span><strong>'+pct(g.pct)+'</strong></button>';
  }
  function row(p) {
    const on=kept.has(p.id);
    const action=p.id?'<button type="button" data-ex-keep="'+p.id+'" aria-pressed="'+on+'" aria-label="'+esc(p.name)+' 잔류 가정">'+
      (on?'✓ 잔류':'＋ 잔류')+'</button>':'<span>식별 불가</span>';
    return '<div><b title="'+esc(p.name)+'">'+esc(p.name)+'</b><span>'+fmt(p.minutes)+'</span><span>'+esc(p.wage)+'</span>'+action+'</div>';
  }
  function content() {
    const {date,dates,day,count,groups,expired,unknown,duplicates,loans}=model;
    const title='<strong class="ex-title">같은 날 끝나는 계약</strong>';
    const notes=[expired&&'지난 만료일 '+expired+'명 제외',loans&&'임대 영입 '+loans+'명 제외',
      unknown&&'만료일 미확인 '+unknown+'명',duplicates&&'중복된 선수 정보 '+duplicates+'건 제외'].filter(Boolean);
    if(!date) return title+'<p>'+(!iso(day)?'게임 날짜가 확인되면 만료일을 비교할 수 있어요.':'확인된 만료 예정 계약이 없어요.')+'</p>'+notes.join(' · ');
    const g=groups[index], role=g.pos&&Object.hasOwn(Y.DK_KO||{},g.pos)?Y.DK_KO[g.pos]:g.pos||'위치 미확인';
    const days=(Date.parse(date)-Date.parse(day))/86400000;
    const options=dates.map(x=>'<option value="'+x+'"'+(x===date?' selected':'')+'>'+x.replaceAll('-','.')+'</option>').join('');
    const foot=g.missing?'확인된 시간 기준이에요. '+g.missing+'명의 출전 시간을 몰라요.':
      !g.pos?'명단 위치가 없어 비중을 계산할 수 없어요.':!g.total?'출전 시간이 쌓이면 비중을 보여 드려요.':'잔류 가정은 이 화면에서만 적용돼요.';
    return '<div class="ex-top">'+title+'<select data-ex-date aria-label="계약 만료일">'+options+'</select>'+
      '<b>만료 '+count+'명　·　'+(days?'D−'+days:'오늘')+'</b><button type="button" data-nav="nsp@plan">보강 계획 보기 →</button></div>'+
      '<div class="ex-grid"><div class="ex-chart"><div class="ex-cap"><strong>만료 선수의 출전 비중</strong><span>위치를 선택하세요</span></div>'+
      '<div class="ex-scroll">'+groups.map(group).join('')+'</div></div>'+
      '<div class="ex-what"><div class="ex-cap"><strong>'+esc(role)+'　'+g.players.length+'명</strong>'+
      '<button type="button" data-ex-reset>가정 초기화</button></div>'+
      '<div class="ex-head"><span>선수</span><span>출전 시간</span><span>주급</span><span>잔류 가정</span></div>'+
      '<div class="ex-scroll">'+g.players.map(row).join('')+'</div>'+
      '<div class="ex-result" aria-live="polite"><b>'+(g.retained?g.retained+'명 잔류 가정':'선택 전')+'　·　아직 미정인 출전 시간</b>'+
      '<strong>'+fmt(g.remaining)+' ('+pct(g.remainingPct)+')'+'</strong></div><div>'+foot+'</div></div></div>'+
      '<div class="ex-note">명단상 같은 위치인 선수들이 모든 자리에서 뛴 시간을 합산해요.'+(notes.length?'　'+notes.join(' · '):'')+'</div>';
  }
  const keyOf=d=>JSON.stringify([d?.career,d?.careerRaw,d?.club,d?.season,d?.gameDate,!!d?.archive]);
  function panel(d) {
    Y.esCss('exStyle','v6-expiry.css');
    const key=keyOf(d);
    if(key!==owner){owner=key;model=null;kept.clear();}
    const role=model?.groups[index]?.pos;
    model=calculate(d,model?.date,kept);
    if(!model.date&&model.dates.length){kept.clear();model=calculate(d);}
    index=Math.max(0,model.groups.findIndex(g=>g.pos===role));
    return '<section id="expiry71">'+content()+'</section>';
  }
  function update(e) {
    const el=e.target.closest?.('[data-ex-date],[data-ex-keep],[data-ex-group],[data-ex-reset]');
    const root=el?.closest('#expiry71');
    if(!root||!model?.date||keyOf(Y.state?.data)!==owner)return;
    const a=el.dataset;
    if((e.type==='change')!==('exDate' in a))return;
    let focus='[data-ex-date]';
    const scrolls=Array.from(root.querySelectorAll('.ex-scroll'),x=>x.scrollTop);
    if('exDate' in a) {
      const next=calculate(Y.state.data,el.value);
      if(!next.date)return;
      kept.clear();index=0;scrolls.fill(0);
      model=next;
    } else if('exGroup' in a) {
      index=+a.exGroup;scrolls[1]=0;
      focus='[data-ex-group="'+index+'"]';
    } else if(a.exKeep) {
      const key=a.exKeep;
      kept.has(key)?kept.delete(key):kept.add(key);
      model.groups[index]=project(model.groups[index],kept);
      focus='[data-ex-keep="'+key+'"]';
    } else {
      kept.clear();
      model.groups=model.groups.map(g=>project(g,kept));
      focus='[data-ex-reset]';
    }
    root.innerHTML=content();
    root.querySelectorAll('.ex-scroll').forEach((x,i)=>{x.scrollTop=scrolls[i];});
    root.querySelector(focus)?.focus({preventScroll:true});
  }
  document.addEventListener('click',update);
  document.addEventListener('change',update);
  Y.mods.expiry={calculate,panel};
})(window.YG);
