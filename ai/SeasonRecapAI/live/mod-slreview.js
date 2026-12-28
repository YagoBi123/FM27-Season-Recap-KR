
(function(){
  'use strict';
  const Y=window.YG;if(!Y||Y.mods?.slreview)return;
  const D=()=>Y.state.data,esc=Y.esc,cn=Y.cleanName||String;
  const day=x=>String(x||'').slice(0,10),dt=x=>day(x).replace(/-/g,'.');
  const key=d=>Y.careerKey(d,'desk10');
  function st(d){const s=Y.loadJson(key(d),null);return s&&Array.isArray(s.rv)?s:{rv:[]};}
  function css(){
    if(document.getElementById('b2-style'))return;
    const node=document.createElement('style');node.id='b2-style';node.textContent="\n.d10-score{margin:12px 0;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}.d10-score select,.d10-score button{font:inherit;font-weight:600;cursor:pointer;padding:6px 10px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink)}.d10-score .d10-btn.p{background:var(--acc);color:var(--acc-ink, var(--on-acc, #fff))}\n.d10-score,.d10-rv{min-width:0;max-width:100%;box-sizing:border-box;color:var(--ink);overflow-wrap:anywhere;font-variant-numeric:tabular-nums}\n.d10-rv summary small,.d10-rv .d10-btn,.d10-rv .d10-note,.d10-rv .d10v-tb :is(td,small,th),.d10-rv select,.d10-score,.d10-score :is(small,span,p,b,button,select){font-size:max(14px,.94rem)!important;line-height:1.5;white-space:normal}\n.d10-rv .d10v-tb{table-layout:fixed;max-width:none}.d10-rv .d10v-tb .l{width:30%}.d10-rv select,.d10-score select{min-width:0;max-width:100%}\n.d10-score{display:grid;gap:10px;container-type:inline-size}.d10-score p{margin:0}.d10-score button{font-family:inherit}\n.d10-score .b2-top,.d10-score .b2-tabs,.d10-score .b2-stats,.d10-rv .b2-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}\n.d10-score .b2-title{font-size:max(16px,1.04rem)!important}.d10-score .b2-top select{max-width:min(100%,32rem)}\n.d10-score .b2-pill{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:7px;background:var(--soft);border:1px solid var(--line)}\n.d10-score button[aria-pressed=true],.d10-score .b2-pill:first-child{border-color:var(--acc);box-shadow:inset 0 -2px var(--acc)}\n.d10-score .b2-row{display:grid;align-items:center;gap:10px;padding:8px 2px;border-top:1px solid var(--line);grid-template-columns:minmax(0,1.25fr) minmax(0,1.8fr) minmax(0,.85fr)}\n.d10-score .b2-row>span{min-width:0;display:grid;gap:1px;justify-items:start}\n.d10-score .b2-note,.d10-rv .b2-note{font-size:max(14px,.94rem)!important;line-height:1.55;color:var(--ink);margin:6px 0 0}\n.d10-score .b2-track{height:5px;border-radius:5px;overflow:hidden;background:var(--line);width:100%}.d10-score .b2-track i{display:block;height:100%;background:var(--acc)}\n.d10-score .b2-row small{color:var(--ink)}.d10-score button:focus-visible,.d10-rv button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}\n@container(max-width:570px){.d10-score .b2-row{grid-template-columns:minmax(0,1fr) auto}.d10-score .b2-evidence{grid-column:1/-1;grid-row:2}}\n";document.head.appendChild(node);
  }
  function controls(d,X,lock,rv,at){
    css();b2Rev=b2Stamp(d);
    if(b2Off(d))return '<p class="b2-note">경기 밖에서 구단과 게임 날짜가 확인되면 다시 열어 주세요.</p>';
    const future=b2Future({rv},d),empty=!X.rows.length;
    const note=future?'시간을 되돌렸어요. 나중 기록은 숨기고 저장을 잠시 멈춰요.':empty?'자료 부족 · 이 자리의 추천이 아직 없어요.':b2Note(X.purpose);
    return '<div class="b2-top">'+(future||empty?'':lock)+b2Link(at)+'</div><p class="b2-note" data-b2note role="status">'+esc(note)+'</p>';
  }
  // B2. Keep the existing 10-row recommendation lock. The scorecard stores
  // only row indexes, fixed thresholds and up to three compact observations.
  const B2D=[90,180,365],B2ERR='저장하지 못했어요. 저장 공간과 백업을 확인해 주세요.';
  let b2View={},b2Selected='',b2Span=0,b2Order=0,b2Busy=false,b2Rev='',b2Confirm='';let b2Came=false;   // came here from '성적표 보기': show it open

  const b2Stamp=d=>JSON.stringify([d.career,d.club,d.season,d.gameDate]);
  const b2Id=r=>JSON.stringify([r.club,r.at,r.sk,r.purpose]);
  const b2Num=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
  const b2Pid=r=>r&&/^i[1-9]\d{0,18}$/.test(r[0])?r[0].slice(1):null;
  const b2Day=x=>{
    const s=day(x),n=Date.parse(s);
    return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n/864e5:null;
  };
  const b2Fmt=n=>n==null?'미상':n.toLocaleString('ko-KR');
  function b2Off(d){
    const m=d?.liveMatch?.match;
    return !d||!d.career||!d.club||!d.season||d.unemployed||d.jobless||Y.state.noClub||b2Day(d.gameDate)==null
      ||Y.matchOn?.()||document.body.classList.contains('hts-on')
      ||!!(m&&!m.done&&(m.live!==false||m.period||m.minute)&&!/^FullTime$/i.test(String(m.period||'')))
      ||d.liveMatch?.scores?.some(x=>x&&x.mine&&x.live&&!x.done);
  }
  function b2Future(s,d){
    return s.rv.some(r=>r&&(day(r.at)>day(d.gameDate)||Object.values(r.b2?.obs||{}).some(o=>o&&o[0]>day(d.gameDate))));
  }
  function b2Target(p){
    return /유망주/.test(p)?[180,450,6.6]:/되팔기|키워서 팔기/.test(p)?[270,600,6.7]:/임대/.test(p)?[270,540,6.7]:/가성비/.test(p)?[360,720,6.8]:[450,900,6.8];
  }
  function b2Note(p){
    const t=b2Target(p);
    return '90일은 부상 없이 출전, 180일은 '+t[0]+'분과 같은 포지션, 365일은 '+t[1]+'분·평점 '+t[2].toFixed(1)+' 이상과 당시 이적 예산 이내를 확인해요.';
  }
  function b2Link(at){return '<button type="button" class="d10-btn" data-b2go="'+esc(at?.b2?b2Id(at):'')+'">이적 장부에서 성적표 보기 ›</button>';}
  function b2Today(d,X){
    const rows=X.rows.slice(0,10), model=Y.state.scM, ix=new Map();
    if(model?.d===d)for(const pl of model.all||[])ix.set(pl.key,pl);
    const target=b2Target(X.purpose), group=Y.SC_DK2G?.[X.sk]||X.sk;
    const role=Y.state.scS?.roles?.[X.sk], label=Y.SC_ROLES?.[role]?.[0]||'자리 기준';
    const budget=b2Num(d.market?.transferBudgetRaw);
    const ranked=(values,sign)=>values.map((v,i)=>[i,v]).filter(x=>x[1]!=null)
      .sort((a,b)=>sign*(a[1]-b[1])||a[0]-b[0]).slice(0,5).map(x=>x[0]);
    const prices=rows.map(r=>{
      const x=ix.get(r[0])?.raw, v=String(x?.valueMin??'').trim(),hi=String(x?.valueMax??'').trim();
      if(Object.keys(ix.get(r[0])?.src||{}).length>1)return null;
      if(!/^[£€$₩\d]/.test(v)||/[-−~]/.test(v))return null;
      const won=/[원₩억만천]/.test(v),mark=won?'원':v.match(/[£€$]/)?.[0];
      if(!mark||hi&&(won?!/[원₩억만천]/.test(hi):!hi.includes(mark)))return null;
      const n=b2Num(Y.parseMoney(v)),upper=hi?b2Num(Y.parseMoney(hi)):null;
      if(n==null||hi&&(upper==null||upper<n))return null;
      return {mark,n};
    });
    const units=new Set(prices.filter(Boolean).map(x=>x.mark));
    // Keep only references to archived observations with matching owner/date/slot/id.
    const links=[];
    const j=Y.loadJson(Y.careerKey(d,'scobs'),[]);
    if(Array.isArray(j))for(const a of j.slice(0,60)){
      if(!Array.isArray(a)||a[0]!==2||a[1]!==JSON.stringify([d.career,d.club,d.season])||a[2]!==day(d.gameDate)||a[3]!==X.sk)continue;
      const i=rows.findIndex(r=>b2Pid(r)&&r[0]===a[7]);
      if(i>=0&&!links.includes(i))links.push(i);
    }
    return {v:1,group,role:label,target,budget,links,obs:{},
      rank:[rows.slice(0,5).map((_,i)=>i),ranked(rows.map(r=>r[6]>0&&r[6]<=10?r[6]:null),-1),
        units.size===1?ranked(prices.map(p=>p?.n??null),1):[]]};
  }
  async function b2Write(d,stamp,edit,done,button){
    if(b2Busy||b2Off(d)||stamp!==b2Stamp(d))return;
    const k=key(d), root=button.closest('.d10');
    function note(msg){const el=root?.querySelector('[data-b2note]');if(el)el.textContent=msg;}
    if(!navigator.locks?.request)return note('창 간 잠금을 지원하지 않아 이 기록은 읽기만 가능해요.');
    b2Busy=true;
    try{
      await navigator.locks.request(k,()=>{
        if(!button.isConnected||b2Off(D())||stamp!==b2Stamp(D()))return;
        if(Object.hasOwn(JSON.parse(localStorage.getItem('yagobi.park.idx')||'{}'),d.career))return note('창고에서 돌아온 다음에 저장해 주세요.');
        const raw=localStorage.getItem(k), s=raw===null?{}:JSON.parse(raw);
        if(!s||typeof s!=='object'||Array.isArray(s)||('rv' in s&&!Array.isArray(s.rv)))throw Error();
        s.rv=s.rv||[];
        if(b2Future(s,d))return note('시간을 되돌렸어요. 나중 기록은 숨기고 저장을 잠시 멈춰요.');
        const issue=edit(s);
        if(issue)return note(issue);
        const size=JSON.stringify(s.rv.map(r=>r?.b2||null));
        if(s.rv.length>12||Math.max(size.length*2,new TextEncoder().encode(size).length)>60*1024)
          return note('성적표 저장 한도에 닿았어요. 이전 기록은 그대로예요.');
        const value=JSON.stringify(s);
        if(localStorage.getItem(k)!==raw)throw Error();
        localStorage.setItem(k,value);
        if(localStorage.getItem(k)!==value)throw Error();
        done();
      });
    }catch(_){note(B2ERR);}finally{b2Busy=false;}
  }
  function b2Lock(d,X,button,refresh){
    if(!X?.rows?.length||!d||b2Rev!==b2Stamp(d)||b2Off(d))return;
    const rec={at:d.gameDate,sea:d.season,club:d.club,slot:X.slot,sk:X.sk,purpose:X.purpose,rows:X.rows.slice(0,10),b2:b2Today(d,X)};
    b2Write(d,b2Rev,s=>{
      const others=s.rv.filter(r=>!r||b2Id(r)!==b2Id(rec));
      if(others.length>=12){
        const check=JSON.stringify([b2Rev,b2Id(rec),others[others.length-1]?.at]);
        if(b2Confirm!==check){b2Confirm=check;return '12회를 보관 중이에요. 한 번 더 누르면 마지막 회차를 지우고 오늘 추천을 잠가요.';}
      }
      s.rv=[rec,...others.slice(0,11)];
    },()=>{
      b2Selected=b2Id(rec);b2Span=b2Order=0;b2Confirm='';refresh();
      const root=document.querySelector('.d10-rv'),note=root?.querySelector('[data-b2note]');
      if(note)note.textContent='추천 '+rec.rows.length+'명을 잠갔어요. 이적 장부에서 상위 '+Math.min(5,rec.rows.length)+'명을 다시 봐요.';
      root?.querySelector('[data-d10rvlock]')?.focus({preventScroll:true});
    },button);
  }
  function b2Row(d,r,i,R){
    const id=b2Pid(r.rows[i]);
    if(!id||r.rows.filter(x=>b2Pid(x)===id).length!==1)return null;
    const same=R.filter(x=>x.t==='in'&&String(x.id)===id);
    if(same.length!==1)return null;
    const a=same[0],n=b2Day(a.date);
    if(n==null||n<=b2Day(r.at)||n>b2Day(d.gameDate)||R.filter(x=>x.k===a.k).length!==1)return null;
    // A same-name arrival with another explicit ID cannot corroborate this ledger row.
    if((d.market?.arrivals||[]).some(t=>t&&day(t.date)===day(a.date)&&cn(t.player)===cn(a.n)&&t.id!=null&&String(t.id)!==id))return null;
    return a;
  }
  function b2Read(d,r,i,R,h){
    const id=b2Pid(r.rows[i]),l=b2Row(d,r,i,R);
    if(!l)return [null,null,null,null,null,null,0];
    const players=(d.squad||[]).filter(p=>p&&String(p.id)===id);
    const p=players.length===1?players[0]:null;
    if(!p||p.onLoan||l.here===false)return [null,null,null,null,null,null,1];
    const m=Y.state.scM, current=m?.d===d&&m.mine?.find(x=>String(x.raw?.id)===id);
    const position=current?.groups?.length&&p.pos?current.groups.includes(r.b2.group):null;
    const healthy=typeof p.injured==='boolean'?!p.injured:null;
    const rating=p.rating>0&&p.rating<=10?b2Num(p.rating):null;
    const fee=l.loan?null:l.free?0:l.amt>0?b2Num(l.amt):null;
    // Only credit confirmed minutes. A contest crossing seasons can reach its
    // target, but a missing season cannot turn a shortfall into a negative.
    let minutes=b2Num(p.minutes),full=l.sea===d.season;
    if(minutes!=null&&(!Number.isInteger(minutes)||minutes>12000))minutes=null;
    if(!full&&l.sea&&minutes!=null){
      const prior=b2Num(l.seas?.[l.sea]?.m);
      if(prior!=null&&prior<=12000&&Number.isInteger(prior)
        &&Number(String(l.sea).slice(0,4))+1===Number(String(d.season).slice(0,4))
        &&(d.squad||[]).filter(x=>cn(x.name)===cn(p.name)).length===1)minutes+=prior;
    }
    const target=r.b2.target,above=n=>minutes==null?null:minutes>=n?true:full?false:null;
    const ok=h===90?[healthy,above(1)]:h===180?[position,above(target[0])]:
      [above(target[1]),rating==null?null:rating>=target[2],fee==null||r.b2.budget==null?null:fee<=r.b2.budget];
    const status=ok.includes(false)?false:ok.includes(null)?null:true;
    return [status,minutes,rating,fee,healthy,position,full?2:3];
  }
  function b2Summary(ids,vals){
    let yes=0,no=0;
    for(const i of ids){const x=vals[i]?.[0];if(x===true)yes++;if(x===false)no++;}
    const n=ids.length,u=n-yes-no;
    return n?yes+'/'+n+(u?'~'+(yes+u)+'/'+n+' · 미상 '+u:''):'자료 없음';
  }

  function scorecard(d,R){
    css();
    const title='<b class="b2-title">추천 상위 5명 성적표</b>';
    const blank=msg=>'<section class="d10 d10-score"><div class="b2-top">'+title+'</div><p>'+msg+'</p></section>';
    if(b2Off(d))return blank('경기 밖에서 구단과 게임 날짜가 확인되면 볼 수 있어요.');
    const s=st(d),locks=s.rv.filter(r=>r&&r.club===d.club&&b2Day(r.at)!=null&&day(r.at)<=day(d.gameDate)
      &&r.b2?.v===1&&Array.isArray(r.rows)&&r.rows.length&&Array.isArray(r.b2.rank)&&r.b2.rank.length===3&&r.b2.rank.every(Array.isArray)
      &&Array.isArray(r.b2.target)&&Array.isArray(r.b2.links));
    if(!locks.length)return blank('스카우팅 › 자리별 추천에서 오늘 추천을 잠그면 여기서 90·180·365일 결과를 확인해요. <button type="button" class="d10-btn" data-b2rank>자리별 추천 열기 ›</button>');
    const r=locks.find(x=>b2Id(x)===b2Selected)||locks[0], b=r.b2, elapsed=b2Day(d.gameDate)-b2Day(r.at);
    const stamp=b2Stamp(d);
    if(b2View.stamp!==stamp||b2Selected!==b2Id(r)){b2Span=0;b2Order=0;}
    b2Selected=b2Id(r);
    const h=b2Span||B2D.filter(x=>x<=elapsed).pop()||90,
      held=b.obs?.[h],saved=Array.isArray(held)&&held[0]<=day(d.gameDate)&&Array.isArray(held[1]),
      due=elapsed>=h&&elapsed<=h+14, pending=elapsed<h, rewound=b2Future(s,d);
    const vals=saved?held[1]:due?r.rows.map((x,i)=>b2Read(d,r,i,R,h)):null;
    const rows=b.rank[b2Order],sorts=['추천순','평점순','가격 하한순'];
    b2View={d,R,stamp,locks,r,h,vals,can:due&&!saved&&!rewound};
    const pick='<select data-b2pick aria-label="추천 잠금 회차">'+locks.map((x,i)=>'<option value="'+i+'"'+(x===r?' selected':'')+'>'+esc(dt(x.at)+' · '+x.slot+' · '+x.purpose)+'</option>').join('')+'</select>';
    const button=(attr,n,on,label)=>'<button type="button" class="d10-btn" data-'+attr+'="'+n+'" aria-pressed="'+on+'">'+esc(label)+'</button>';
    const heading='<div class="b2-top">'+title+pick+'<span>잠근 지 '+elapsed+'일</span></div>';
    const periods='<div class="b2-tabs">'+B2D.map(n=>button('b2span',n,n===h,n+'일'+(b.obs?.[n]?.[0]<=day(d.gameDate)?' · 기록됨':''))).join('')+
      '<span>'+esc(saved?dt(held[0])+' 결과':pending?'확인까지 '+(h-elapsed)+'일':due?'오늘 기준 미리보기':'당시 기록이 없어요')+'</span>'+
      (b2View.can?'<button type="button" class="d10-btn p" data-b2save>오늘 결과 고정</button>':'')+'</div>';
    const comparators='<div class="b2-stats">'+b.rank.map((ids,i)=>button('b2sort',i,b2Order===i,sorts[i]+' · '+(vals?b2Summary(ids,vals):ids.length+'명'))).join('')+'</div>';
    const note=rewound?'시간을 되돌렸어요. 나중 기록은 숨기고 저장을 잠시 멈춰요.':
      saved?'당시 확인한 값이에요. 장부 연결은 오늘 기록을 사용해요.':
      due?'기준일 이후 14일까지 한 번만 고정해요. 확인하지 못한 선수는 미상이에요.':
      pending?'기준일부터 14일 안에 다시 열어 결과를 고정해 주세요.':'기준일에서 14일이 지났어요. 오늘 수치로 과거를 채우지 않아요.';
    const list=rows.map((i,j)=>{
      const a=r.rows[i],x=vals?.[i],l=b2Row(d,r,i,R),pid=b2Pid(a);
      const status=x?.[0]===true?'✓ 충족':x?.[0]===false?'× 미달':vals?'? 미상':pending?'확인 전':'기록 없음';
      let why=!pid?'선수 ID 없음':!vals?'당시 평점 '+(a[6]>0?Number(a[6]).toFixed(2):'미상')+' · '+(a[7]||'구단 미상'):
        !x?.[6]?'자료 부족 · 같은 ID의 영입 모름':x[6]===1?'자료 부족 · 우리 선수단 관측 없음':
        (x[6]===3?'시즌 변경 · 확인분 ':'')+(x[1]==null?'출전 미상':b2Fmt(x[1])+'분')+' · '+
        (h===90?x[4]==null?'부상 미상':x[4]?'부상 없음':'부상 중':
         h===180?x[5]==null?'포지션 미상':x[5]?'같은 포지션':'다른 포지션':
         '평점 '+(x[2]==null?'미상':Number(x[2]).toFixed(2))+' · 이적료 '+(x[3]==null?'미상':Y.moneyRawD(x[3])));
      const link=l?'<button type="button" class="d10-btn" data-b2row="'+i+'" aria-label="'+esc(a[1]+' 이적 장부 열기')+'">장부 보기 ›</button>':'';
      const pct=x?.[1]!=null&&h!==90?Math.round(Math.min(100,x[1]/b.target[h===180?0:1]*100)):null;
      return '<div class="b2-row"><span><b>'+(j+1)+' · '+esc(a[1])+'</b><small>'+esc(pid?'ID '+pid:'ID 미상')+(b.links.includes(i)?' · 관찰 일지':'')+'</small></span>'+
        '<span class="b2-evidence">'+esc(why)+(pct==null?'':'<span class="b2-track" aria-hidden="true"><i style="width:'+pct+'%"></i></span>')+'</span>'+
        '<span><b>'+status+'</b>'+link+'</span></div>';
    }).join('');
    const rule=h===90?'부상 없이 우리 팀에서 출전':h===180?'같은 포지션 · '+b.target[0]+'분 이상':
      b.target[1]+'분 이상 · 현재 평점 '+Number(b.target[2]).toFixed(1)+' 이상 · 이적료 상한 '+(b.budget==null?'미상':Y.moneyRawD(b.budget));
    return '<section class="d10 d10-score'+(b2View.can||b2Came?' b2-due':'')+'">'+heading+periods+
      '<p>'+esc(b.role+' · '+rule)+'</p>'+comparators+'<div>'+(list||'<p>자료 부족 · 같은 기준으로 비교할 수 없어요.</p>')+'</div>'+
      '<p class="b2-note" role="status" data-b2note>'+esc(note)+'</p>'+
      '<details><summary>판정과 비교 기준</summary><p class="b2-note">당시 추천 '+r.rows.length+'명 중 지표별 최대 5명이에요. 평점이나 가격 하한이 없는 선수는 그 비교에서만 빼요. 같은 선수가 여러 출처에 있으면 가격을 제외하고 통화가 다르면 가격순을 보류해요. 동률은 추천순이에요. 범위는 미상을 빼고 셌을 때와 모두 충족했을 때의 차이예요.</p>'+
      '<p class="b2-note">영입 뒤 같은 선수 ID로 확인한 우리 팀 시즌 기록만 봐요. 포지션은 선수단에 표시된 자리예요. 실제 전술 역할은 확인할 수 없어요. 시즌을 넘기면 이전 장부와 지금 확인한 분만 더해요. 비용은 당시 이적 예산과 장부 이적료만 비교해요. 임대료·급여·분할 조건은 확인하지 않아요.</p></details></section>';
  }
  function b2Action(b){
    const q=b2View,d=D();
    if(b.hasAttribute('data-b2go')){if(!b2Off(d)&&b2Rev===b2Stamp(d)){b2Selected=b.dataset.b2go;b2Came=true;b2Span=b2Order=0;Y.navGo('desk@ledger');}return;}
    if(b.hasAttribute('data-b2rank')){if(!b2Off(d))Y.navGo('scout@rank');return;}
    const root=b.closest('.d10-score');
    if(!root||!q.r||b2Off(d)||q.stamp!==b2Stamp(d))return;
    const repaint=selector=>{
      const t=document.createElement('div');t.innerHTML=scorecard(d,q.R);const n=t.firstElementChild;root.replaceWith(n);
      n.querySelector(selector)?.focus({preventScroll:true});
    };
    if(b.hasAttribute('data-b2pick')){
      b2Selected=b2Id(q.locks[+b.value]);b2Span=b2Order=0;repaint('[data-b2pick]');
    }else if(b.hasAttribute('data-b2span')){
      b2Span=+b.dataset.b2span;repaint('[data-b2span="'+b2Span+'"]');
    }else if(b.hasAttribute('data-b2sort')){
      b2Order=+b.dataset.b2sort;repaint('[data-b2sort="'+b2Order+'"]');
    }else if(b.hasAttribute('data-b2row')){
      const row=b2Row(d,q.r,+b.dataset.b2row,q.R);
      if(row){
        Y.mods.ledger?.openReview?.(row);
        const active=document.querySelector('.lgx-page .lgx-row.on');
        if(active){active.tabIndex=-1;active.focus({preventScroll:true});active.scrollIntoView({block:'center'});}
        else document.querySelector('.lgx-page .lgx-dt')?.scrollIntoView({block:'start'});
      }
    }else if(b.hasAttribute('data-b2save')&&q.can){
      b2Write(d,q.stamp,s=>{
        const record=s.rv.find(r=>b2Id(r)===b2Id(q.r));
        if(!record?.b2||record.b2.obs[q.h]||JSON.stringify(record)!==JSON.stringify(q.r))
          return '다른 창에서 잠금이 바뀌었어요. 장부를 다시 열어 주세요.';
        record.b2.obs[q.h]=[day(d.gameDate),q.vals];
      },()=>repaint('[data-b2span="'+q.h+'"]'),b);
    }
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-b2go],[data-b2rank],[data-b2span],[data-b2sort],[data-b2save],[data-b2row]');
    if(b)b2Action(b);
  });
  document.addEventListener('change',e=>{if(e.target.hasAttribute?.('data-b2pick'))b2Action(e.target);});
  Y.mods.slreview={controls,lock:b2Lock,scorecard};
})();
