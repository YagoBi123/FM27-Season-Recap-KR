/* 영입 분석실 · 두 자리 예산. Only loaded on user request. */
(function(Y){
  'use strict';
  if(!Y?.mods||Y.mods.slbudget)return;
  Y.mods.slbudget=function({id,str,esc,select,btn,pair,box,small,title,labelled,stats,empty,
    poses,contractUnit,summaryOf,draft,cash,price,money,amount,offerScope,project,wageBudget,remember,focus}){
  // Two places, one budget. No scTick, cartModel, sale markup or storage writes here.
  function duoIdentity(r){
    return r?JSON.stringify([r.key,r.name,r.clubKey,r.club]):'';
  }
  function duoScope(m){
    const d=m.d,b=m.p.budget,w=wageBudget(d.market);
    return JSON.stringify([offerScope(m),d.division,b?.unit,b?.n,w.unit,w.period,w.n]);
  }
  function duoReset(m){
    const first=m.k,second=m.valid.find(s=>s.k===(first==='ST'?'CB':'ST'))?.k||
      m.valid.find(s=>s.k!==first)?.k||'';
    return {scope:duoScope(m),slots:[first,second],ids:[duoIdentity(m.r),''],rule:'lo',
      seller:'',credit:'',include:false};
  }
  const budgets=new WeakMap();
  function duoBuyers(ctx,m,k){
    // A fresh projection for the other place keeps the original source priority and exclusions.
    const slot=m.valid.find(s=>s.k===k);
    if(!slot)return [];
    const eligible=ctx.eligible??=(ctx.liveRows||[]).filter(x=>!x.moved&&!x.agreed&&!x.old&&!x.sticky).map(x=>x.key).join(',');
    const scope=JSON.stringify([duoScope(m),ctx.enabled,ctx.worldAge,ctx.d.version])+eligible;
    let cache=budgets.get(m.d);
    if(!cache||cache.scope!==scope||cache.world!==ctx.world){
      cache={scope,world:ctx.world,lists:new Map()};budgets.set(m.d,cache);
    }
    if(cache.lists.has(k))return cache.lists.get(k);
    const rows=k===m.k?m.all:project({...ctx,slot,role:m.roles[m.I],opposite:m.roles[m.O]}).rows;
    const list=rows.filter(r=>!r.blocked).map(({key,clubKey,club,name,sideCheck,price})=>({key,clubKey,club,name,sideCheck,price}))
      .sort((a,b)=>a.name.localeCompare(b.name,'ko')||a.key.localeCompare(b.key));
    cache.lists.set(k,list);
    return list;
  }
  function duoSales(ctx,m){
    const d=m.d,seen=new Map(),joined=new Map(),sq=m.squad;
    for(const p of sq)seen.set(id(p.id),(seen.get(id(p.id))||0)+1);
    const left=(d.market?.departures||[]).filter(t=>t&&!t.pending&&(!t.date||t.date<=d.gameDate));
    function add(p,source){
      const key=id(p.id);
      if(!key||!str(p.name)||p.loanedIn||seen.get(key)!==1||left.some(t=>t.id?id(t.id)===key:t.player===p.name))return;
      const x=joined.get(key);
      if(x){x.sources.push(source);return;}
      const a=money(p.valueMin),b=money(p.valueMax),bad=!!(a&&b&&(a.unit!==b.unit||a.n>b.n))||
        !!((a||b)&&(a||b).unit!==m.p.budget?.unit);
      const quote=!bad&&a&&b&&a.n>0?{lo:a.n,hi:b.n,unit:a.unit}:null;
      joined.set(key,{key,name:str(p.name),sources:[source],quote,bad,
        signature:JSON.stringify([key,p.name,p.valueMin,p.valueMax])});
    }
    // mod-xai uses dbuy.sellRows for its sell / renew check. sell() itself also persists a recap.
    const db=Y?.mods?.dbuy;
    let active=false;
    if(db?.sellRows)try{
      for(const x of db.sellRows(d).rows)add(x.p,'팔 때 체크 · '+x.lab[1]);
      active=true;
    }catch(_){}
    if(ctx.dkVets){
      const on=(d.squad||[]).filter(p=>p?.age).map(p=>({p,age:p.age}));
      const max=on.reduce((a,x)=>Math.max(a,x.p.minutes||0),90);
      for(const row of ctx.dkVets(on,max))add(row.p,'세대교체');
    }
    return {items:[...joined.values()],active};
  }
  function duoQuote(r,unit){
    if(!r||r.blocked)return null;
    if(/팀\s*없음|무소속|free\s*agent|자유\s*계약/i.test(r.club)&&Y?.scFree?.({raw:{club:r.club}}))
      return {unit,lo:0,hi:0,free:true};
    return r.price?.unit===unit?r.price:null;
  }
  function duoCash(unit,n){
    // Round-trip amounts stay visible on wide and narrow screens alike.
    return cash(unit,n);
  }
  function duoSaleState(plan,sales){
    const item=sales.items.find(t=>t.signature===plan.seller);
    if(!item){plan.include=false;plan.credit='';plan.seller='';}
    return item;
  }
  function duoRead(ctx,m){
    const q=m.q,base=m.p.budget;
    if(!q.two||q.two.scope!==duoScope(m))q.two=duoReset(m);
    const plan=q.two,choices=plan.slots.map(k=>duoBuyers(ctx,m,k));
    const players=choices.map((list,i)=>list.find(r=>duoIdentity(r)===plan.ids[i]));
    for(let i=0;i<2;i++)if(!players[i])plan.ids[i]='';
    const sales=duoSales(ctx,m),seller=duoSaleState(plan,sales),unit=base?.unit;
    const credit=!seller||seller.bad||!base?null:
      str(plan.credit)?amount(plan.credit,unit):seller.quote?.lo??null;
    if(credit==null)plan.include=false;
    const limit=base?base.n+(plan.include?credit:0):null;
    return {plan,base,unit,limit,sales,seller,credit,choices,players};
  }
  function duoStatus(unit,n){
    if(n==null)return '확인 필요';
    return '<span class="ye-cost-'+(n<0?'over':'ok')+'">'+duoCash(unit,Math.abs(n))+(n<0?' 부족':' 남음')+'</span>';
  }
  function duoSeller(s){
    const {plan,sales,seller,credit,unit}=s;
    const heading='<div class="ye-flex">'+title('팔면 생기는 예산')+
      '<b>'+(plan.include?'+ '+duoCash(unit,credit):'반영 안 함')+'</b></div>';
    const list=[['','매각 후보 선택'],...sales.items.map(x=>[x.key,x.name+' · '+x.sources.join(' · ')])];
    const options=labelled('우리 선수',select('two.sell','매각 후보',list,seller?.key||''));
    return '<section class="ye-bsale">'+heading+(sales.items.length?options:small('자료 부족 · 지금 확인할 매각 후보가 없어요.'))+
      (!sales.active?small('자료 부족 · 팔 때 체크를 불러오지 못했어요.'):'')+
      (seller?'<div class="ye-bsale-row"><span>'+esc(seller.name)+'</span>'+small(esc(seller.sources.join(' · ')))+'</div>'+
      (seller.bad?small('자료 부족 · 통화가 다르거나 시세 범위가 맞지 않아요.'):
        !unit?small('자료 부족 · 이적 예산과 통화를 확인해 주세요.'):
        '<div class="ye-flex">'+small(seller.quote?'선수 시세 '+price({price:seller.quote}):credit==null?'자료 부족 · 선수 시세가 없어요.':'직접 입력한 금액이에요.')+
        '<b>반영액 '+(credit==null?'미정':duoCash(unit,credit))+'</b></div>'+
        '<div class="ye-bsale-form"><label>구단에 들어올 금액 ('+esc(unit)+')'+
        '<input type="text" maxlength="36" aria-label="매각 예산 반영액" autocomplete="off" data-ye="two.cash" value="'+esc(plan.credit)+
        '" placeholder="'+(seller.quote?'비우면 시세 하한':'금액을 입력해 주세요')+'"></label>'+
        btn('two.include',plan.include?'가정 빼기':'예산에 더하기',plan.include,'',credit==null)+'</div>'+
        (str(plan.credit)&&credit==null?small('입력 통화와 금액을 확인해 주세요.','ye-cost-over'):'')+
        small('두 자리 계산에만 더해요. 매각이 확정되면 갱신된 예산을 확인해 주세요.')):small('팔 때 체크와 세대교체에서 가져와요. 선택만으로는 예산이 바뀌지 않아요.'))+'</section>';
  }
  function duoChoice(m,s,i){
    const {players,plan,choices,unit}=s,r=players[i],other=players[1-i],letter=i?'B':'A';
    const slots=m.valid.filter(t=>t.k!==plan.slots[1-i]).map(t=>[t.k,t.k+' · '+poses[t.k]]);
    const candidates=choices[i].filter(x=>!other||x.key!==other.key);
    const items=[['',candidates.length?'검토 후보 선택':'확인된 후보 없음'],
      ...candidates.map(x=>[x.key,x.name+' · '+(x.club||'소속 미상')])];
    const quote=duoQuote(r,unit);
    return '<section class="ye-bchoice"><div class="ye-binputs"><b>'+letter+'</b>'+
      select('two.slot'+i,letter+' 자리',slots,plan.slots[i])+select('two.pick'+i,letter+' 후보',items,r?.key||'')+'</div>'+
      (r?'<div class="ye-flex"><span><strong>'+esc(r.name)+'</strong> '+small(esc(r.club||'소속 미상'))+'</span>'+
        btn('two.edit'+i,'계약 계산',null)+'</div>'+
        pair('시세'+(r.sideCheck?' · 좌우 확인':''),quote?.free?'자유계약 · '+duoCash(unit,0):price(r)):
        small(candidates.length?'같은 선수를 두 번 고를 수 없어요.':'자료 부족 · 다른 자리나 후보 출처를 확인해 주세요.'))+'</section>';
  }
  function duoScenarios(m,s){
    const {players:[a,b],unit,plan,limit}=s;
    if(!s.base)return empty('자료 부족 · 이적 예산과 통화가 확인되면 한도를 계산해요.');
    if(!a||!b||a.key===b.key)return empty('서로 다른 두 자리에서 한 명씩 골라 주세요.');
    const A=duoQuote(a,unit),B=duoQuote(b,unit);
    if(!A||!B)return empty('자료 부족 · '+[a,b].filter(p=>!duoQuote(p,unit)).map(p=>
      esc(p.name)+(p.price?' · 예산과 통화가 달라요.':' · 시세 범위를 확인해 주세요.')).join('<br>'));
    const held=B[plan.rule],left=limit-held,max=Math.max(limit,A.hi+held,1);
    const pct=n=>(100*n/max).toFixed(5)+'%';
    const spend=n=>n<0?duoStatus(unit,n):duoCash(unit,n)+'까지';
    function scenario(k,label){
      const fee=A[k],total=fee+held,rem=limit-total;
      return '<div class="ye-bcase" data-budget-case="'+k+'">'+
        pair('A '+label+' '+duoCash(unit,fee),duoStatus(unit,rem))+
        '<div aria-hidden="true" class="ye-btrack"><i style="width:'+pct(fee)+'"></i><i style="width:'+pct(held)+'"></i>'+
        (rem<0?'<i class="ye-bexcess" style="left:'+pct(limit)+';width:'+pct(-rem)+'"></i>':'')+
        '<i class="ye-bcap" style="left:'+pct(limit)+'"></i></div>'+
        '<div class="ye-flex"><span>두 선수 합계 '+duoCash(unit,total)+'</span><b>B '+spend(limit-fee)+'</b></div></div>';
    }
    const wage=wageBudget(m.d.market),annual=wage.period==='pa',pay=annual?'연봉':'주급';
    const drafts=[a,b].map(r=>draft({...m,r})),salaries=drafts.map(v=>amount(v.wage,unit));
    const unused=wage.period&&unit===wage.unit&&wage.n!=null&&salaries.every(n=>n!=null)?
      wage.n-salaries[0]-salaries[1]:null;
    const deals=[a,b].map(r=>summaryOf(m,r));
    const fixed=deals.every(x=>x)?deals[0].fixed+deals[1].fixed:null;
    return '<div class="ye-flex">'+title('두 선수의 이적료')+
      labelled('B 기준 ',select('two.rule','B 시세 기준',[['lo','하한'],['hi','상한']],plan.rule))+'</div>'+
      '<div class="ye-breserve">'+pair('B에 '+duoCash(unit,held)+' 배정','A '+spend(left))+'</div>'+
      scenario('lo','하한')+scenario('hi','상한')+
      '<div class="ye-bkey">'+small('A · '+esc(a.name))+small('B · '+esc(b.name))+small('세로선 · 가용 예산')+'</div>'+
      small('시세로 본 이적료만 비교해요. 실제 요구액과 다를 수 있어요.')+
      '<div class="ye-bseparate">'+pair('두 선수 '+pay+' 차감 후',duoStatus(unit,unused))+
      pair('첫해 보장 지출 합계',fixed==null?'확인 필요':duoCash(unit,fixed))+
      small((unused==null||fixed==null?'자료 부족 · 두 선수의 계약 조건과 급여 예산을 확인해 주세요. ':'입력한 계약 조건만 써요. ')+'옵션·매각 수입은 제외해요.')+'</div>';
  }
  function duoPanel(ctx,m){
    const s=duoRead(ctx,m),w=wageBudget(m.d.market);
    const pay=w.period==='pa'?'연봉':'주급';
    m.duo=s;
    const top='<div class="ye-flex ye-bhead">'+title('두 자리 예산')+
      '<div class="ye-actions">'+btn('two.swap','A · B 맞바꾸기',null)+btn('two.reset','처음부터',null)+btn('two.close','한 선수 계약으로',null)+'</div></div>';
    return '<section class="ye-bplan" aria-label="두 자리 동시 영입 예산">'+top+
      stats([['이적 예산',s.base?duoCash(s.unit,s.base.n):'자료 부족 · 금액 미상'],
       [s.plan.include?'매각 가정 후 예산':'매각 가정',s.plan.include?duoCash(s.unit,s.limit):'반영 안 함'],
       [pay+' 여유',w.n==null?'자료 부족 · 급여 미상':duoCash(w.unit,w.n)]])+
      '<div class="ye-bgrid">'+box(duoChoice(m,s,0)+duoChoice(m,s,1)+duoSeller(s))+
        box(duoScenarios(m,s))+'</div></section>';
  }

  function duoHandle(ctx,e,input){
    const m=ctx.current.m,action=input.dataset.ye,key=action.slice(4);
    const kind=input.tagName==='SELECT'?'change':key==='cash'?'input':'click';
    if(e.type!==kind||input.disabled||e.isComposing||!m||m.q.tab!=='cost')return;
    const q=m.q,value=input.value;
    const repaint=()=>{
      Y.renderScout();
      if(kind!=='input')focus(document.getElementById('view-scout'),action);
    };
    const s=m.duo;
    if(!q.twoOpen||!s||s.plan!==q.two||s.plan.scope!==duoScope(m))return;
    const plan=s.plan;
    if(key==='close'){q.twoOpen=false;delete q.two;}
    else if(key==='reset')delete q.two;
    else if(key==='swap'){plan.ids.reverse();plan.slots.reverse();}
    else if(key==='sell'){
      const x=s.sales.items.find(t=>t.key===value);
      plan.seller=x?.signature||'';plan.include=false;plan.credit='';
    }else if(key==='cash'){
      plan.credit=value.slice(0,36);plan.include=false;
    }else if(key==='include'){
      if(s.credit!=null&&s.seller)plan.include=!plan.include;
    }else if(key==='rule'){
      plan.rule=value==='hi'?'hi':'lo';
    }else if(/^(slot|pick|edit)[01]$/.test(key)){
      const i=Number(key.slice(-1));
      if(key.startsWith('slot')){
        if(plan.slots[1-i]===value||!m.valid.some(t=>t.k===value))return;
        plan.slots[i]=value;plan.ids[i]='';
      }else if(key.startsWith('pick')){
        if(value&&s.players[1-i]?.key===value)return;
        plan.ids[i]=duoIdentity(s.choices[i].find(r=>r.key===value));
      }else{
        const r=s.players[i];if(!r)return;
        if(q.slot!==plan.slots[i]){delete q.base;delete q.ip;delete q.op;delete q.role;}
        Object.assign(q,{slot:plan.slots[i],key:r.key,age:'all',league:'',contract:'all',
          filter:'all',search:'',page:0,computed:false,twoOpen:false});
        remember();
      }
    }else return;
    repaint();
    if(key==='close')focus(document.getElementById('view-scout'),'two.open');
    else if(key.startsWith('edit'))focus(document.getElementById('view-scout'),'money.fee');
  }

  if(!document.getElementById('slbudget-css')){
    const style=document.createElement('style');
    style.id='slbudget-css';
    style.textContent="\n.yev .ye-bplan{font-variant-numeric:tabular-nums}\n.yev .ye-bgrid{display:grid;gap:.9em;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);align-items:start;margin-top:.9em}\n.yev .ye-bplan .ye-stats{padding:.7em 1em;background:var(--yg-inset);border:var(--yg-line);border-radius:var(--yg-r);justify-content:space-between}\n.yev .ye-bplan .ye-stats>div{flex:1 1 auto;display:grid;gap:.12em}\n.yev .ye-bplan .ye-stats b{font-size:1.16em}\n.yev .ye-bplan .ye-flex{gap:.4em .8em;margin:.5em 0}\n.yev .ye-bhead>.ye-actions{margin:0}\n.yev .ye-bplan :is(small,input,select,button){font:inherit;min-width:0;max-width:100%;overflow-wrap:anywhere}\n.yev .ye-bplan small{display:block;line-height:1.4}\n.yev .ye-binputs{display:grid;grid-template-columns:auto minmax(7em,1fr) minmax(0,1.6fr);gap:.55em;align-items:center}\n.yev .ye-binputs>b{background:var(--yg-key);color:var(--yg-paper);width:1.7em;text-align:center;padding:.18em;border-radius:var(--yg-r)}\n.yev .ye-bchoice+.ye-bchoice .ye-binputs>b{background:var(--yg-good)}\n.yev .ye-bchoice+.ye-bchoice,.yev .ye-bsale,.yev .ye-bseparate{margin-top:.72em;padding-top:.72em;border-top:var(--yg-line)}\n.yev .ye-bplan .ye-binputs select,.yev .ye-bsale select,.yev .ye-bsale input{width:100%;min-height:2.55em;font:inherit;color:var(--yg-ink);border-radius:var(--yg-r);border:var(--yg-line);background:var(--yg-paper);padding:.4em .55em}\n.yev .ye-bsale :is(.ye-label,.ye-bsale-form label){display:grid;gap:.36em}\n.yev .ye-bsale-row,.yev .ye-bsale-form,.yev .ye-bkey{display:flex;gap:.4em 1em;align-items:center;flex-wrap:wrap;margin:.55em 0}\n.yev .ye-bsale-form{align-items:flex-end}\n.yev .ye-bsale-form label{flex:1 1 11em}\n.yev .ye-bsale input::placeholder{color:var(--yg-sub)}\n.yev .ye-bcase{margin-top:.95em}\n.yev .ye-breserve{border:var(--yg-line);border-radius:var(--yg-r);background:var(--yg-paper);padding:.2em .75em}\n.yev .ye-btrack{display:flex;position:relative;height:1.12em;background:var(--yg-track);margin:.54em 2px .82em}\n.yev .ye-btrack i{display:block;flex:none}\n.yev .ye-btrack i:first-child,.yev .ye-bkey small:first-child::before{background:var(--yg-key)}\n.yev .ye-btrack i:nth-child(2),.yev .ye-bkey small:nth-child(2)::before{background:var(--yg-good)}\n.yev .ye-btrack .ye-bexcess{position:absolute;height:100%;background:repeating-linear-gradient(135deg,var(--yg-bad) 0 4px,transparent 4px 7px)}\n.yev .ye-btrack .ye-bcap{position:absolute;top:-.28em;bottom:-.28em;width:3px;transform:translateX(-50%);background:var(--yg-ink);box-shadow:0 0 0 1px var(--yg-paper)}\n.yev .ye-bkey small::before{content:\"\";display:inline-block;width:.74em;height:.74em;margin-right:.35em;background:var(--yg-ink)}\n.yev .ye-bkey small:last-child::before{width:3px}\n@container (max-width:50em){.yev .ye-bgrid{grid-template-columns:minmax(0,1fr)}}\n@container (max-width:26em){.yev .ye-binputs{grid-template-columns:auto minmax(0,1fr)}.yev .ye-binputs select:last-child{grid-column:1/-1}}\n";
    document.head.appendChild(style);
  }
  return {panel:duoPanel,handle:duoHandle};
  };
})(window.YG);
