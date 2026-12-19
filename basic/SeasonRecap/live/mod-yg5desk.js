/* Today and squad. Projections only. Keep the real view mounted as the detail page. */
(function (Y) {
  'use strict';
  if (!Y?.mods || Y.mods.yg5desk) return;
  const S=Y.state, esc=x=>String(x??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rows=a=>Array.isArray(a)?a.filter(Boolean):[];
  const num=x=>x==null || x==='' || !Number.isFinite(+x)?null:+x;
  const fmt=x=>num(x)===null?'—':Number(x).toLocaleString('ko-KR');
  const gap=(a,b)=>a&&b?Math.round((Date.parse(a)-Date.parse(b))/86400000):NaN;
  const md=s=>String(s||'—').slice(5,10).replace('-','.')||'—';
  const points=p=>(num(p.goals)||0)+(num(p.assists)||0);
  const grade=p=>p.apps>0 && p.rating>0 && p.rating<=10 ? (+p.rating).toFixed(2):'—';
  const btn=(k,v,t='')=>'<button type="button" '+k+(t?' title="'+esc(t)+'"':'')+'>'+v+'</button>';
  const go=(k,v)=>btn('data-jump="'+k+'"',esc(v)+' <span aria-hidden="true">↗</span>');
  const cell=(...a)=>'<div class="yd-row">'+a.map(x=>'<span>'+x+'</span>').join('')+'</div>';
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
      pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="3.3" fill="var(--y5-card)" stroke="currentColor" stroke-width="2"><title>'+esc(a[i].label+' · '+a[i].val)+'</title></circle>').join('')+'</svg>'+
      '<div class="yd-axis">'+a.map(x=>'<span title="'+esc(x.label)+'">'+esc(x.val)+'</span>').join('')+'</div>';
  }
  const id=p=>String(p.id || p.name), player=p=>btn('data-pick="'+esc(id(p))+'"',esc(p.name),p.name+' 프로필');
  function leaders(ps) {
    return cell('선수','골','도움','공격 P')+ps.slice().sort((a,b)=>points(b)-points(a)).slice(0,5).map(p=>
      cell(player(p),fmt(p.goals),fmt(p.assists),'<b>'+points(p)+'</b>')).join('');
  }
  function today(d,ps,live) {
    const ts=rows(d.table), mine=ts.find(x=>x.mine)||ts.find(x=>x.team===d.club),s=d.status||{},m=mine||s;
    const fixtures=rows(d.next),g=fixtures[0],other=ts.find(x=>x.team===g?.opp),days=gap(g?.date,d.gameDate);
    const rounds=rows(d.chart?.rounds).filter(x=>+x.pos>0).slice(-10).map(x=>({label:fmt(x.round)+'R',val:+x.pos}));
    const how=x=>x.home?'홈':'원정',team=(t,n)=>'<div><b>'+(Y.teamLogo&&t?Y.teamLogo(d,t,'yd-logo'):'')+esc(t)+'</b><span>'+esc(n?.pos??n?.position??'—')+'위　'+fmt(n?.points)+'점</span>'+form(n?.form)+'</div>';
    const h=g?'<div class="yd-vs">'+team(d.club,m)+'<div><strong>'+(days>0?'D−'+days:days===0?'오늘':esc(md(g.date)))+'</strong><span>'+esc(md(g.date))+' · '+how(g)+'</span></div>'+team(g.opp,other)+'</div>':'';
    const prev=rows(g?.meetings).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
    const leader=ts[0],race=ts.slice(0,5),rank=mine?.pos??s.position;
    const until=ps.filter(p=>!p.loanedIn).map(p=>gap(p.contract,d.gameDate)),hurt=ps.filter(p=>p.injured);
    const gf=m.gf??m.goalsFor,ga=m.ga??m.goalsAgainst;
    const fx=fixtures.slice(0,6).map(f=>cell(esc(md(f.date)),esc(f.opp),how(f),esc(ts.find(t=>t.team===f.opp)?.pos??'—')+'위')).join('');
    const all=ts.map(t=>'<div class="yd-standing'+(t===mine?' yd-mine':'')+'">'+[fmt(t.pos),esc(t.team),form(t.form),fmt(t.won),fmt(t.drawn),fmt(t.lost),fmt(t.gd),'<b>'+fmt(t.points)+'</b>'].map(x=>'<span>'+x+'</span>').join('')+'</div>').join('');
    const market=d.market||{},slack=market.wageLeft||'—';
    const feed=rows(d.news).filter(x=>x.title).slice(0,4);
    return box('next y5-hero',1,g?g.comp||'다음 경기':'다음 경기',go('game',live?'라이브':'경기 준비'),g?h+pair('직전 맞대결',prev?[md(prev.date),prev.gf+' − '+prev.ga].join('　'):'기록 없음'):empty('다음 대진이 정해지면 여기에 표시됩니다.'))+
      box('alerts',2,'오늘 확인할 일',go('desk@alert','계약 보기'),pair('부상 표시',hurt.map(x=>x.name).join(' · ')||'없음')+pair('6개월 내 계약 만료',until.filter(v=>v>=0&&v<=183).length+'명')+pair('만료일 지난 계약',until.filter(v=>v<0).length+'명')+pair('주급 여유',slack))+
      box('fx',3,'다음 일정',go('matches','전체 일정'),fx||empty('예정된 경기가 없습니다.'))+
      '<div class="yd-kpis">'+[['리그 순위',rank?rank+'위':'—'],['승점',fmt(m.points)],['경기',fmt(m.played)],['승 · 무 · 패',[m.won,m.drawn,m.lost].map(fmt).join(' · ')],['득점',fmt(gf)],['실점',fmt(ga)],['득실차',num(gf)!=null&&num(ga)!=null?fmt(gf-ga):'—'],['경기당 승점',m.played>0&&num(m.points)!=null?(m.points/m.played).toFixed(2):'—']].map(x=>tile(...x)).join('')+'</div>'+
      box('league',4,'리그 순위',esc(d.division||'')+'　'+btn('data-source','홈 상세'),all?'<div class="yd-standing yd-label"><span>순위</span><span>구단</span><span>최근</span><span>승</span><span>무</span><span>패</span><span>득실</span><span>승점</span></div>'+all:empty('첫 순위표를 기다리고 있습니다.'))+
      box('race',5,'선두 경쟁',leader&&mine?'선두와 '+fmt(leader.points-mine.points)+'점 차':'승점',race.map(t=>cell(esc(t.team),bar(t.points,leader.points),'<b>'+fmt(t.points)+'</b>')).join('')||empty('승점 기록 대기 중'))+
      box('trend',6,'순위 흐름',rounds.length?rounds[0].label+' – '+rounds.at(-1).label:'',plot(rounds,true))+
      box('leaders',7,'공격 포인트',go('squad@list','명단'),ps.length?leaders(ps):empty('명단을 기다리고 있습니다.'))+
      box('paper',8,'구단 소식',go('story','신문 읽기'),feed.map(x=>pair(x.kicker||'기사',x.title)).join('')||pair('남은 리그 경기',fmt(s.remaining)));
  }
  function performance(d,p,ps) {
    // Same identity rule and exclusion of replays as gfx61's player chart.
    try {
      const name=Y.cleanName||String, unique=ps.filter(x=>name(x.name)===name(p.name)).length===1;
      return rows(Y.perfAll(d)?.games).filter(g=>!g.multi&&!g.replay&&Array.isArray(g.ps)&&
        (!g.date||(!d.gameDate||g.date<=d.gameDate)&&(!d.clubJoined||g.date>=d.clubJoined))).slice(0,20).map(g=>{
        const r=g.ps.find(x=>x&&(Number(x.id)?String(p.id)===String(x.id):unique&&name(x.n||'')===name(p.name)));
        return r?.r>0&&r.r<=10?{label:md(g.date)+' '+(g.opp||''),val:+r.r}:null;
      }).filter(Boolean).slice(0,8).reverse();
    } catch (_) { return []; }
  }
  function squad(d,ps) {
    const sorted=ps.slice().sort((a,b)=>(+b.apps||0)-(+a.apps||0)||points(b)-points(a));
    const p=ps.find(x=>id(x)===choice)||sorted[0];
    const max=Math.max(1,...ps.map(x=>num(x.minutes)||0));
    const head=['선수','위치','나이','출전','골','도움','출전 시간','평점','계약 만료'];
    const grid=r=>r.map(x=>'<span>'+x+'</span>').join('');
    const list='<div class="yd-person yd-label">'+grid(head)+'</div>'+sorted.map(x=>{
      const r=x===p;
      return '<button type="button" class="yd-person" aria-pressed="'+r+'" data-pick="'+esc(id(x))+'" title="'+esc(x.name)+'">'+
        grid(['<i>'+esc(x.number)+'</i> '+esc(x.name)+(x.injured?' ✚':''),esc(x.pos),fmt(x.age),fmt(x.apps),fmt(x.goals),fmt(x.assists),
        '<span class="yd-min">'+bar(x.minutes,max)+(x.minutes>0?fmt(x.minutes):'—')+'</span>',grade(x),esc(x.contract?.replaceAll('-','.')||'—')])+'</button>';
    }).join('');
    let left=box('roster',1,'1군 명단',sorted.length+'명　·　출전순　'+btn('data-source','전체 표'),list||empty('선수 명단이 없습니다.'));
    if(!p)return left;
    const shirt='<svg class="y5-shirt" viewBox="0 0 126 125" aria-hidden="true"><path d="M42 5L11 16 1 48 25 57 29 45V119H97V45L101 57 125 48 115 16 84 5Q63 25 42 5Z" fill="var(--yd-club)" stroke="currentColor" stroke-width="2"/><path d="M32 9V113M47 12V113M79 12V113M94 9V113" stroke="#fff" opacity=".3" stroke-width="6"/><path d="M42 5Q63 35 84 5M4 43L25 51M122 43L101 51" fill="none" stroke="currentColor" stroke-width="4"/><text x="63" y="78" text-anchor="middle" fill="white" stroke="#151e2e" stroke-width="5" paint-order="stroke" font-size="45" font-weight="900">'+esc(p.number)+'</text></svg>';
    const bio='<div class="yd-bio">'+shirt+'<div><span>'+esc(d.club)+'　 /　'+esc(p.pos)+'</span><strong>'+esc(p.name)+'</strong><span>'+fmt(p.age)+'세　·　'+(p.injured?'부상 표시':'부상 표시 없음')+'</span></div></div>';
    const history=performance(d,p,ps),year=+(d.gameDate||'').slice(0,4),end=+(p.contract||'').slice(0,4),years=Math.min(5,Math.max(1,end-year+1));
    const timeline=year>0&&end>0?'<div class="yd-years">'+Array.from({length:5},(_,i)=>'<span class="'+(i<years&&end>=year?'yd-term':'')+'">'+(year+i)+'</span>').join('')+'</div>':'';
    const sampled=ps.filter(x=>grade(x)!=='—');
    const levels=[['6 미만',0,6],['6점대',6,7],['7점대',7,8],['8 이상',8,11]].map(([label,a,b])=>{
      const count=sampled.filter(x=>x.rating>=a&&x.rating<b).length;
      return cell(label,bar(count,sampled.length),count+'명');
    }).join('');
    const fallback=pair('경기별 기록','수집 대기')+(sampled.length?'<div class="yd-caption">선수단 평균 평점 분포</div>'+levels:'');
    const mins=p.minutes>0?fmt(p.minutes)+'분':p.apps?'집계 대기':'—';
    return left+box('profile y5-hero',2,'선수 프로필',btn('data-detail="'+esc(id(p))+'"','선수 창 열기 ↗'),bio+
      '<div class="yd-kpis">'+[['출전',p.apps],['득점',p.goals],['도움',p.assists],['공격 P',points(p)]].map(x=>tile(...x)).join('')+'</div>')+
      box('contract',3,'계약과 출전',go('desk@alert','계약'),pair('만료일',p.contract)+timeline+pair('주급',p.wageText)+pair('출전 시간',mins)+pair('선발',p.apps&&p.minutes===0?'집계 대기':fmt(p.starts)))+
      box('ratings',4,'경기별 평점','평균　'+grade(p),history.length>1?plot(history):history.length?pair(history[0].label,history[0].val):fallback)+
      box('leaders',5,'공격 포인트',go('squad@now','한눈에'),leaders(ps));
  }
  let root, host, key, choice, scope, markup, detail=false;
  const memory=new Map();
  function off(){
    if(root){
      const list=root.querySelector('.yd-roster .yd-body,.yd-league .yd-body');
      if(list)memory.set(key,list.scrollTop);
      root.remove();
    }
    host?.classList.remove('yd-under'); root=host=markup=key=null; detail=false;
  }
  function clicked(e){
    const b=e.target.closest('button');if(!b)return;
    const a=b.dataset;
    if(a.jump)Y.mods.yg5.go(a.jump);
    else if(a.pick){
      choice=a.pick;
      if(key==='now')Y.mods.yg5.go('squad@list');
      else {
        const focus=document.activeElement===b;
        draw(Y.mods.yg5.route());
        if(focus)root.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      }
    } else if(a.detail){
      const p=rows(S.data.squad).find(x=>id(x)===a.detail);if(p)Y.openPlayer({name:p.name,id:p.id,row:p,chosen:true});
    } else if('source' in a){
      detail=!detail;draw(Y.mods.yg5.route());
      root.querySelector('[data-source]')?.focus({preventScroll:true});window.scrollTo(0,0);
    }
  }
  function draw(r) {
    const d=S.data;
    if(!r.host || !['now','squad@list'].includes(r.key)||!d?.club)return off();
    const stamp=JSON.stringify([d.club,d.season,d.career?.id??d.career?.name]);
    if(stamp!==scope){off();scope=stamp;choice=null;memory.clear();}
    if(host!==r.host||key!==r.key||!root?.isConnected){
      off();key=r.key;host=r.host;root=document.createElement('div');root.id='y5Desk';
      root.addEventListener('click',clicked);host.before(root);
    }
    const ps=rows(d.squad).filter(x=>x.name);
    const html=detail?btn('data-source','← 요약으로 돌아가기'):key==='now'?today(d,ps,r.live):squad(d,ps);
    if(markup!==html){
      const sel='.yd-roster .yd-body,.yd-league .yd-body';
      const y=root.querySelector(sel)?.scrollTop??memory.get(key)??0;
      memory.set(key,y);
      root.className=detail?'yd-detail':key==='now'?'yd-home':'yd-team';
      root.style.setProperty('--yd-club',/^#[a-f0-9]{6}$/i.test(d.color)?d.color:'var(--y5-accent)');
      root.innerHTML=markup=html;
      const list=root.querySelector(sel);if(list)list.scrollTop=y;
    }
    host.classList.toggle('yd-under',!detail);
  }
  Y.mods.yg5desk={draw,off};
})(window.YG);
