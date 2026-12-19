(function (Y) {
  'use strict';
  if(!Y?.mods||Y.mods.yg5desk)return;
  const S=Y.state,esc=x=>Y.esc(x??'—');
  const rows=a=>Array.isArray(a)?a.filter(Boolean):[];
  const num=x=>x==null||x===''||!Number.isFinite(+x)?null:+x;
  const fmt=x=>num(x)===null?'—':Number(x).toLocaleString('ko-KR');
  const gap=(a,b)=>a&&b?Math.round((Date.parse(a)-Date.parse(b))/86400000):NaN;
  const md=s=>String(s||'—').slice(5,10).replace('-','.')||'—';
  const points=p=>(num(p.goals)||0)+(num(p.assists)||0);
  const grade=p=>p.apps>0&&p.rating>0&&p.rating<=10 ? (+p.rating).toFixed(2):'—';
  const btn=(k,v,t='')=>'<button type="button" '+k+(t?' title="'+esc(t)+'"':'')+'>'+v+'</button>';
  const go=(k,v)=>btn('data-jump="'+k+'"',esc(v)+' <span aria-hidden="true">↗</span>');
  const spans=a=>a.map(x=>'<span>'+x+'</span>').join('');
  const cell=(...a)=>'<div class="yd-row">'+spans(a)+'</div>';
  const empty=t=>'<div class="yd-empty">'+t+'</div>';
  const pair=(s,v)=>cell(esc(s),'<b>'+esc(v)+'</b>');
  const form=f=>'<span class="yd-form">'+(String(f||'').toUpperCase().match(/[WDL]/g)||[]).slice(-5).map(x=>'<i data-res="'+x+'">'+({W:'승',D:'무',L:'패'})[x]+'</i>').join('')+'</span>';
  const bar=(v,m)=>'<span class="yd-track"><i style="width:'+Math.max(0,Math.min(100,m>0?100*v/m:0))+'%"></i></span>';
  const tile=(k,v)=>'<div class="yd-num"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>';
  function box(c,n,t,a,h) {
    return '<section class="y5-panel yd-'+c+'"><div class="y5-head"><i>'+String(n).padStart(2,'0')+'</i><strong>'+esc(t)+'</strong><div>'+(a||'')+'</div></div><div class="yd-body">'+h+'</div></section>';
  }
  function plot(a,reverse=false) {
    if(a.length<2)return empty('두 경기부터 그래프가 표시됩니다.');
    const vals=a.map(x=>+x.val),min=Math.min(...vals),max=Math.max(...vals);
    const pts=a.map((x,i)=>[+(5+390*i/(a.length-1)).toFixed(1),+(max===min?41:10+62*(reverse?x.val-min:max-x.val)/(max-min)).toFixed(1)]);
    return '<svg class="y5-chart" viewBox="0 0 400 82" preserveAspectRatio="none" role="img" aria-label="'+esc(a.map(x=>x.label+' '+x.val).join(', '))+'">'+
      '<path d="M4 10H396 M4 41H396 M4 72H396" stroke="var(--y5-line)" stroke-dasharray="4 4"/>'+
      '<polygon points="5,81 '+pts.join(' ')+' 395,81" fill="currentColor" opacity=".12"/>'+
      '<polyline points="'+pts.join(' ')+'" stroke="currentColor" stroke-width="2.4" vector-effect="non-scaling-stroke" fill="none"/>'+
      pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===pts.length-1?4.3:3.3)+'" fill="var(--y5-card)" stroke="currentColor" stroke-width="2"><title>'+esc(a[i].label+' · '+a[i].val)+'</title></circle>').join('')+'</svg>'+
      '<div class="yd-axis">'+a.map(x=>'<span title="'+esc(x.label)+'">'+esc(x.val)+'</span>').join('')+'</div>';
  }
  const id=p=>String(p.id||p.name), player=p=>btn('data-pick="'+esc(id(p))+'"',esc(p.name),p.name+' 프로필');
  function leaders(ps) {
    return cell('선수','골','도움','공격 P')+ps.slice().sort((a,b)=>points(b)-points(a)).slice(0,5).map(p=>
      cell(player(p),fmt(p.goals),fmt(p.assists),'<b>'+points(p)+'</b>')).join('');
  }
  function today(d,ps,live) {
    Y.mods.yg5desk.fx='';
    const early=Y.mods.yg5.beforeLeague(d);
    const ts=rows(d.table),find=t=>ts.find(x=>x.team===t),mine=ts.find(x=>x.mine)||find(d.club),s=d.status||{},m=mine||s;
    const date=d.gameDate,fixtures=rows(d.next).filter(x=>x.opp&&(!date||!x.date||x.date>=date.slice(0,10)));
    const g=fixtures[0],days=gap(g?.date,date),away=g?.home===false;
    const rounds=early?[]:rows(d.chart?.rounds).filter(x=>+x.pos>0).slice(-10).map(x=>({label:fmt(x.round)+'R',val:+x.pos}));
    const how=x=>x.home==null?'미정':x.home?'홈':'원정',team=(t,n=t===d.club?m:find(t))=>'<div><b>'+(Y.teamLogo&&t?Y.teamLogo(d,t,'yd-logo'):'')+esc(t)+'</b><span>'+(early?'개막 전':num(n?.pos??n?.position)>0?fmt(n.pos??n.position)+'위':'순위 미확인')+(!early&&num(n?.points)!=null?'　'+fmt(n.points)+'점':'')+'</span>'+form(n?.form)+'</div>';
    const h=g?'<div class="yd-vs">'+team(away?g.opp:d.club)+'<div><strong>'+(days>0?'D−'+days:days===0?'오늘':'VS')+'</strong><span>'+esc(md(g.date))+' · '+how(g)+'</span></div>'+team(away?d.club:g.opp)+'</div>':'';
    const past=a=>rows(a).filter(f=>f.date&&(!date||f.date<=date)&&!f.replay&&!f.multi&&num(f.gf)!=null&&num(f.ga)!=null)
      .sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    const prev=past(g?.meetings)[0];
    const leader=ts[0],rank=mine?.pos??s.position;
    const until=ps.filter(p=>!p.loanedIn && p.contract).map(p=>Y.activeContract(d,p)?gap(p.contract,date):-1),hurt=ps.filter(p=>p.injured);
    const gf=m.gf??m.goalsFor,ga=m.ga??m.goalsAgainst;
    const fx=fixtures.slice(0,6).map(f=>cell(esc(md(f.date)),btn('data-fx="'+esc([f.date,f.opp,f.home,f.comp].join('|'))+'"',esc(f.opp)+' ↗'),how(f),!early&&num(find(f.opp)?.pos)>0?fmt(find(f.opp).pos)+'위':'—')).join('');
    const all=ts.map(t=>'<div class="yd-standing'+(t===mine?' yd-mine':'')+'">'+spans([early?'—':fmt(t.pos),esc(t.team),form(t.form),fmt(t.won),fmt(t.drawn),fmt(t.lost),Y.mods.yg5.goalDiff(t,fmt),'<b>'+fmt(t.points)+'</b>'])+'</div>').join('');
    const feed=rows(d.news).filter(x=>x.title).slice(0,4);
    const results=past(d.recent).filter(x=>x.opp).slice(0,4-feed.length);
    const change=rounds[0]?.val-rounds.at(-1)?.val;
    const drift=rounds.length>1?(change>0?'▲ '+change:change<0?'▼ '+(-change):'변동 없음'):'';
    const played=results.map(f=>'<div class="yd-result">'+form(f.res)+'<span>'+esc(String(f.date).replaceAll('-','.'))+'</span><b>'+esc(f.opp)+'</b><strong>'+fmt(f.gf)+' − '+fmt(f.ga)+'</strong></div>').join('');
    return box('next y5-hero',1,g?.comp||'다음 경기',go('game',live?'라이브':'경기 준비'),g?h+pair('직전 맞대결 · 우리 팀 먼저',prev?[md(prev.date),prev.gf+' − '+prev.ga].join('　'):'기록 없음'):empty('다음 대진이 정해지면 여기에 표시됩니다.'))+
      box('alerts',2,'오늘 확인할 일',go('desk@alert','계약 보기')+(d.seasonComplete&&!live?go('nsp','여름 계획 열기'):''),(ps.length?pair('부상 표시',hurt.map(x=>x.name).join(' · ')||'없음')+pair('6개월 내 계약 만료',until.filter(v=>v>=0&&v<=183).length+'명')+pair('만료일 확인 필요',until.filter(v=>v<0).length+'명'):empty('선수 명단이 들어오면 부상과 계약을 확인해요.'))+pair('주급 여유',d.market?.wageLeft??'—'))+
      box('fx',3,'다음 일정',go('matches','전체 일정'),fx||empty('예정된 경기가 없습니다.'))+
      '<div class="yd-kpis">'+[['리그 순위',early?'개막 전':rank?rank+'위':'—'],['승점',fmt(m.points)],['경기',fmt(m.played)],['승 · 무 · 패',[m.won,m.drawn,m.lost].map(fmt).join(' · ')],['득점',fmt(gf)],['실점',fmt(ga)],['득실차',fmt(num(gf)!=null&&num(ga)!=null?gf-ga:null)],['경기당 승점',m.played>0&&num(m.points)!=null?(m.points/m.played).toFixed(2):'—']].map(x=>tile(...x)).join('')+'</div>'+
      box('league',4,'리그 순위',esc(d.division||'')+'　'+btn('data-source','홈 상세'),all?'<div class="yd-standing yd-label">'+spans('순위 구단 최근 승 무 패 득실 승점'.split(' '))+'</div>'+all:empty('첫 순위표를 기다리고 있습니다.'))+
      box('race',5,early?'리그 개막 전':'선두 경쟁',!early&&leader&&mine&&num(leader.points)!=null&&num(mine.points)!=null?'선두와 '+fmt(leader.points-mine.points)+'점 차':'승점',early?empty('첫 리그 경기 뒤에 선두와의 승점 차를 보여 줘요.'):ts.slice(0,5).map(t=>cell(esc(t.team),bar(t.points,leader.points),'<b>'+fmt(t.points)+'</b>')).join('')||empty('승점 기록 대기 중'))+
      box('trend',6,'순위 흐름',rounds.length?rounds[0].label+' – '+rounds.at(-1).label+'　'+drift:'',plot(rounds,true))+
      box('leaders',7,'공격 포인트',go('squad@list','명단'),ps.length?leaders(ps):empty('명단을 기다리고 있습니다.'))+
      box('paper',8,played?'구단 소식 · 경기 기록':'구단 소식',go('story','신문 읽기'),(feed.map(x=>pair(x.kicker||'기사',x.title)).join('')||pair('남은 리그 경기',fmt(s.remaining)))+played);
  }
  let showTeam,pending=false,order='apps';
  function squad(d,ps){
    if(showTeam)return showTeam(d,ps,choice,order);
    if(!pending){
      pending=true;
      const loaded=()=>{
        pending=false;
        if(Y.mods.yg5roster)showTeam=Y.mods.yg5roster({rows,grade,num,points,md,fmt,plot,cell,bar,id,esc,box,btn,empty,pair,tile,go,leaders});
        if(root&&key==='squad@list') {
          if(!showTeam)detail=true;
          redraw();
        }
      };
      Y.loadMod('yg5roster',loaded,loaded);
    }
    return empty('명단을 여는 중…');
  }
  let root,host,key,choice,scope,markup,detail=false;
  const memory=new Map(), listSel='.yd-roster .yd-body,.yd-league .yd-body';
  const $=s=>root.querySelector(s);
  const chosen=()=>$('.yd-person[aria-pressed=true]');
  const reveal=()=>chosen()?.scrollIntoView({block:'nearest'});
  function off(){
    if(root){
      const list=$(listSel);
      if(list)memory.set(key,list.scrollTop);
      root.remove();
    }
    host?.classList.remove('yd-under'); root=host=markup=key=null; detail=false;
  }
  const shell=Y.mods.yg5,redraw=()=>draw(shell.route());
  function clicked(e){
    const b=e.target.closest('button');if(!b)return;
    const a=b.dataset;
    if(a.fx){Y.mods.yg5desk.fx=a.fx;shell.go('matches');}
    else if(a.jump) {
      if(a.jump==='nsp') S.nspOpenPlan=true;
      shell.go(a.jump);
    }
    else if(a.pick){
      choice=a.pick;
      if(key==='now'){memory.delete('squad@list');shell.go('squad@list');}
      else {
        const focus=document.activeElement===b;
        redraw();
        if(focus)chosen()?.focus({preventScroll:true});
        reveal();
      }
    } else if(a.detail){
      const p=rows(S.data.squad).find(x=>id(x)===a.detail);if(p)Y.openPlayer({name:p.name,id:p.id,row:p,chosen:true});
    } else if('source' in a){
      if (!detail) host.y5Open?.();
      detail=!detail;redraw();
      $('[data-source]')?.focus({preventScroll:true});window.scrollTo(0,0);
    }
  }
  function draw(r) {
    const d=S.data;
    if(!r.host||!['now','squad@list'].includes(r.key)||!d?.club)return off();
    const stamp=JSON.stringify([d.club,d.season,d.career?.id??d.career?.name]);
    if(stamp!==scope){off();scope=stamp;choice=null;order='apps';memory.clear();}
    if(host!==r.host||key!==r.key||!root?.isConnected){
      off();key=r.key;host=r.host;root=document.createElement('div');root.id='y5Desk';
      root.onclick=clicked;host.before(root);
      root.onkeydown=e=>{
        if(!e.target.matches('.yd-person')||e.altKey||e.ctrlKey||e.metaKey)return;
        const n=e.key==='ArrowDown'?e.target.nextElementSibling:e.key==='ArrowUp'?e.target.previousElementSibling:null;
        if(n?.dataset.pick){e.preventDefault();n.click();chosen()?.focus({preventScroll:true});}
      };
      root.onchange=e=>{
        if(!e.target.matches('.yd-sort'))return;
        order=e.target.value;
        redraw();
        reveal();
        $('.yd-sort').focus({preventScroll:true});
      };
    }
    if(key==='squad@list' && S.squad?.openContractList) {
      delete S.squad.openContractList;
      detail=true;
    }
    const ps=rows(d.squad).filter(x=>x.name);
    const html=detail?btn('data-source','← 요약으로 돌아가기'):key==='now'?today(d,ps,r.live):squad(d,ps);
    if(markup!==html){
      const y=$(listSel)?.scrollTop??memory.get(key)??0;
      memory.set(key,y);
      root.className=detail?'yd-detail':key==='now'?'yd-home':'yd-team';
      root.style.setProperty('--yd-club',/^#[a-f0-9]{6}$/i.test(d.color)?d.color:'var(--y5-accent)');
      root.innerHTML=markup=html;
      const list=$(listSel);if(list){
        list.scrollTop=y;
        if(key==='squad@list'&&choice&&!y)reveal();
      }
    }
    host.classList.toggle('yd-under',!detail);
  }
  Y.mods.yg5desk={draw,off};
})(window.YG);
