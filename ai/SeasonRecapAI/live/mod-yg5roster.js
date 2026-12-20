(function(Y){
  'use strict';
  Y.mods.yg5roster=function({rows,num,points,md,fmt,plot,cell,bar,id,esc,box,btn,empty,pair,tile,go,leaders,redraw,pick,sort:setOrder}) {
  const grade=p=>p.apps>0&&p.rating>0&&p.rating<=10 ? (+p.rating).toFixed(2):'—';
  const chosen=root=>root.querySelector('.yd-person[aria-pressed=true]');
  const reveal=root=>chosen(root)?.scrollIntoView({block:'nearest'});
  let current=[],caption='',byContract=false,selected,hk='',hd=0;   // hk/hd: header sort (jacob 12-20: 기본 → 많은 게 위 → 적은 게 위 → 기본)
  function anchor(key) {
    return ()=>{
      const root=document.getElementById('y5Desk');
      if(!root?.classList.contains('yd-team'))return;
      const match=rows(Y.state.data.squad).filter(x=>x.id&&String(x.id)===key);
      if(match.length!==1)return;
      const row=()=>[...root.querySelectorAll('.yd-person[data-pick]')].filter(b=>b.dataset.pick===key);
      const found=row();
      if(found.length!==1)return;
      if(found[0].getAttribute('aria-pressed')!=='true'){pick(key);redraw();}
      const b=row()[0];
      b?.focus({preventScroll:true});
      b?.scrollIntoView({block:'center',behavior:'instant',container:'nearest'});
    };
  }
  function click(root,b,a,target) {
    if(a.pick){
      const cell=target?.closest('.yd-person>span');
      selected=cell?{id:a.pick,contract:cell===b.lastElementChild?true:cell===b.firstElementChild?byContract:false}:null;
      const one=current.filter(p=>p.id&&String(p.id)===a.pick);
      Y.mods.yg5.row=one.length===1?anchor(a.pick):null;
      pick(a.pick);
      const focus=document.activeElement===b;
      redraw();
      if(focus)chosen(root)?.focus({preventScroll:true});
      reveal(root);
    } else if(a.ydh){
      if(hk!==a.ydh){hk=a.ydh;hd=1;}else hd=(hd+1)%3;
      if(!hd)hk='';
      const key=a.ydh;redraw();
      root.querySelector('[data-ydh="'+key+'"]')?.focus({preventScroll:true});
    } else if(a.detail){
      const p=rows(Y.state.data.squad).find(x=>id(x)===a.detail);
      const tab=Number(selected?.id===a.detail?selected.contract:byContract);
      const order=current.map(x=>JSON.stringify([String(x.id??''),x.name]));
      if(p)Y.openPlayer({name:p.name,id:p.id,row:p,chosen:true,walk:{order,title:caption,tab}});
    }
  }
  function performance(d,p,ps) {
    try {
      const name=Y.cleanName||String, unique=ps.filter(x=>name(x.name)===name(p.name)).length===1;
      return rows(Y.perfAll(d)?.games).filter(g=>!g.multi&&!g.replay&&Array.isArray(g.ps)&&
        (!g.date||(!d.gameDate||g.date<=d.gameDate)&&(!d.clubJoined||g.date>=d.clubJoined))).slice(0,20).map(g=>{
        const r=g.ps.find(x=>x&&(Number(x.id)?String(p.id)===String(x.id):unique&&name(x.n||'')===name(p.name)));
        return r?.r>0&&r.r<=10?{label:md(g.date)+' '+(g.opp||''),val:+r.r}:null;
      }).filter(Boolean).slice(0,8).reverse();
    } catch (_) { return []; }
  }
  function draw(root,d,ps,choice,order) {
    if(!root.onkeydown){
      root.onkeydown=e=>{
        if(!e.target.matches('.yd-person')||e.altKey||e.ctrlKey||e.metaKey)return;
        const n=e.key==='ArrowDown'?e.target.nextElementSibling:e.key==='ArrowUp'?e.target.previousElementSibling:null;
        if(n?.dataset.pick){e.preventDefault();n.click();chosen(root)?.focus({preventScroll:true});}
      };
      root.oninput=e=>{
        if(!e.target.matches('.ds-roster-find'))return;
        const q=e.target.value.trim().toLowerCase();
        for(const b of root.querySelectorAll('.yd-person[data-pick]'))b.hidden=![...b.children].slice(0,2).some(x=>x.textContent.toLowerCase().includes(q));
      };
      root.onchange=e=>{
        if(!e.target.matches('.yd-sort'))return;
        hk='';hd=0;setOrder(e.target.value);
        redraw();
        reveal(root);
        root.querySelector('.yd-sort').focus({preventScroll:true});
      };
    }
    if(!ps.length)return box('roster',1,'1군 명단',btn('data-source','전체 표'),empty('명단을 기다리고 있어요.'));
    const active=p=>Y.activeContract(d,p);
    const expiry=p=>p.loanedIn?'임대 중':!p.contract?'—':active(p)?p.contract.replaceAll('-','.'):'확인 필요';
    const rank={
      apps:p=>num(p.apps),rating:p=>num(grade(p)),goals:p=>num(p.goals),
      points:p=>num(p.goals)==null&&num(p.assists)==null?null:points(p),
      minutes:p=>p.minutes>0?+p.minutes:null,
      contract:p=>active(p)?-Date.parse(p.contract):null
    }[order];
    const val=p=>rank(p)??-Infinity;
    const labels={apps:'출전 많은 순',rating:'평점 높은 순',goals:'득점 많은 순',points:'공격 P 높은 순',minutes:'출전 시간순',contract:'계약 만료순'};
    const sort='<select aria-label="명단 정렬" class="yd-sort">'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'"'+(order===k?' selected':'')+'>'+v+'</option>').join('')+'</select>';
    let sorted=ps.slice().sort((a,b)=>val(b)-val(a)||(+b.apps||0)-(+a.apps||0)||points(b)-points(a));
    const ed=Y.mods.edition,skin=document.documentElement.dataset.y7skin,percent=skin==='team-rank'&&ed?.rank(ps);
    const rich=skin==='yagobi-seven'||ed?.active();
    const head=['선수','위치','나이','출전','골','도움','출전 시간','평점','계약 만료',...rich?['선발','공격P/경기','주급']:[],...percent?['공격 P 백분위']:[]], keys=['','','age','apps','goals','assists','minutes','rating','contract'];
    const hv={age:p=>num(p.age),apps:p=>num(p.apps),goals:p=>num(p.goals),assists:p=>num(p.assists),minutes:p=>p.minutes>0?+p.minutes:null,rating:p=>num(grade(p)),contract:p=>active(p)?Date.parse(p.contract):null};
    if(hk&&hv[hk]){const f=hv[hk];sorted=sorted.sort((a,b)=>{const x=f(a),y=f(b);return x==null?(y==null?0:1):y==null?-1:hd===1?y-x:x-y;});}
    const capNow=hk?head[keys.indexOf(hk)]+(hd===1?' 많은 순':' 적은 순'):labels[order];
    if(caption!==capNow)selected=null;
    caption=capNow;current=sorted;byContract=order==='contract';
    const p=ps.find(x=>id(x)===choice)||sorted[0];
    const max=Math.max(1,...ps.map(x=>num(x.minutes)||0));
    const total=ps.reduce((n,x)=>n+Math.max(0,num(x.minutes)),0);
    const seven=document.documentElement.dataset.y7skin==='yagobi-seven';
    const cols={apps:3,goals:4,minutes:6,rating:7,contract:8}, on=hk?keys.indexOf(hk):cols[order];
    const grid=r=>r.map((x,i)=>'<span'+(i===on?' class="yd-order"':'')+'>'+x+'</span>').join('');
    const hcell=(t,i)=>!keys[i]?t:'<button type="button" class="yd-hs" data-ydh="'+keys[i]+'" aria-sort="'+(hk===keys[i]?hd===1?'descending':'ascending':'none')+'" title="누를 때마다 많은 순 → 적은 순 → 기본 순서">'+t+(hk===keys[i]?hd===1?' ▼':' ▲':'')+'</button>';
    const list='<div class="yd-person yd-label">'+grid(head.map(hcell))+'</div>'+sorted.map(x=>{
      const r=x===p,g=grade(x);
      return '<button type="button" class="yd-person" aria-pressed="'+r+'" data-pick="'+esc(id(x))+'" title="'+esc(x.name)+'">'+
        grid(['<i>'+esc(x.number)+'</i> '+esc(x.name)+(x.injured?' ✚':''),esc(x.pos),fmt(x.age),fmt(x.apps),fmt(x.goals),fmt(x.assists),
        '<span class="yd-min">'+bar(x.minutes,max)+(x.minutes>0?fmt(x.minutes):'—')+'</span>',seven&&g!=='—'?'<b class="g7-rate" style="--share:'+Math.round(x.rating*10)+'%">'+g+'</b>':g,esc(expiry(x)),...rich?[fmt(x.starts),x.apps>0&&num(x.goals)!=null&&num(x.assists)!=null?(points(x)/x.apps).toFixed(2):'—',esc(x.wageText)]:[],...percent?[ed.scale(percent.of(x),'공격 포인트')]:[]])+'</button>';
    }).join('');
    const left=box('roster',1,'1군 명단',(sorted.indexOf(p)+1)+' / '+ps.length+'명 '+(rich?'<input class="ds-roster-find" type="search" placeholder="이름·위치" aria-label="명단에서 찾기">':'')+sort+btn('data-source','전체 표'),list);
    const shirt='<svg class="y5-shirt" viewBox="0 0 126 125" aria-hidden="true"><path d="M42 5L11 16 1 48 25 57 29 45V119H97V45L101 57 125 48 115 16 84 5Q63 25 42 5Z" fill="var(--yd-club)" stroke="currentColor" stroke-width="2"/><path d="M32 9V113M47 12V113M79 12V113M94 9V113" stroke="#fff" opacity=".3" stroke-width="6"/><path d="M42 5Q63 35 84 5M4 43L25 51M122 43L101 51" fill="none" stroke="currentColor" stroke-width="4"/><text x="63" y="78" text-anchor="middle" fill="white" stroke="#151e2e" stroke-width="5" paint-order="stroke" font-size="45" font-weight="900">'+esc(p.number)+'</text></svg>';
    const bio='<div class="yd-bio">'+shirt+'<div><span>'+esc(d.club)+'　 /　'+esc(p.pos)+'</span><strong>'+esc(p.name)+'</strong><span>'+fmt(p.age)+'세　·　'+(p.injured?'부상 표시':'부상 표시 없음')+'</span>'+
      '<span class="yd-piece">공격 기여　'+(p.apps>0&&num(p.goals)!=null&&num(p.assists)!=null?(points(p)/p.apps).toFixed(2)+' P / 경기':'집계 대기')+'</span></div></div>';
    const history=performance(d,p,ps),year=+(d.gameDate||'').slice(0,4),end=+active(p).slice(0,4),years=Math.min(5,Math.max(1,end-year+1));
    const timeline=year>0&&end>0?'<div class="yd-years">'+Array.from({length:5},(_,i)=>'<span class="'+(i<years&&end>=year?'yd-term':'')+'">'+(year+i)+'</span>').join('')+'</div>':'';
    const avg=grade(p),sampled=history.length?[]:ps.map(grade).map(Number).filter(Number.isFinite);
    const levels=sampled.length&&[['6 미만',0,6],['6점대',6,7],['7점대',7,8],['8 이상',8,11]].map(([label,a,b])=>{
      const group=sampled.filter(x=>x>=a&&x<b);
      return cell(+avg>=a&&+avg<b?'<b title="선택한 선수">▸ '+label+'</b>':label,bar(group.length,sampled.length),group.length+'명');
    }).join('');
    const fallback=sampled.length?levels:empty('경기별 평점을 기다리고 있어요.');
    const mins=p.minutes>0?fmt(p.minutes)+'분':p.apps?'집계 대기':'—';
    return left+box('profile y5-hero',2,'선수 프로필',btn('data-detail="'+esc(id(p))+'"','선수 창 열기 ↗'),bio+(ed?.profile(p,ps)||'')+
      '<div class="yd-kpis">'+[['출전',p.apps],['득점',p.goals],['도움',p.assists],['공격 P',points(p)]].map(x=>tile(...x)).join('')+'</div>')+
      box('contract',3,'계약과 출전',go('desk@alert','계약'),pair('만료일',expiry(p))+timeline+pair('주급',p.wageText)+pair('출전 시간',mins)+(seven&&total&&p.minutes>0?pair('팀 출전 시간 비중',(100*p.minutes/total).toFixed(1)+'%'):'')+pair('선발',p.apps&&p.minutes===0?'집계 대기':fmt(p.starts)))+
      box('ratings',4,history.length?'경기별 평점':'선수단 평점 분포','개인　'+avg,history.length>1?plot(history):history.length?pair(history[0].label,history[0].val):fallback)+
      box('leaders',5,'공격 포인트',go('squad@now','한눈에'),leaders(ps));
  }
    return {draw,click,reveal};
  };
})(window.YG);
