/* 원정 승리 기념표 · loaded by the shop's commemorative ticket button only. */
(function () {
  'use strict';
  const Y=window.YG, price=800, esc=Y.esc;
  const fmt=n=>n.toLocaleString('ko-KR')+' Y';
  const id=t=>JSON.stringify([t.career,t.club,t.date,t.opp]);
  const valid=t=>t && typeof t.opp==='string' && t.opp.trim() && t.opp!==t.club &&
    /^\d{4}-\d\d-\d\d$/.test(t.date) && Number.isFinite(Date.parse(t.date)) &&
    new Date(t.date).toISOString().slice(0,10)===t.date &&
    Number.isSafeInteger(t.gf) && Number.isSafeInteger(t.ga) && t.ga>=0 &&
    (t.penWin===true ? t.gf===t.ga : t.gf>t.ga);
  const colour=c=>/^#[a-f0-9]{6}$/i.test(c)?c:'#943320';
  function band(c){
    // Preserve dark club colours. Darken bright kits until white text is readable.
    const rgb=colour(c).slice(1).match(/../g).map(v=>parseInt(v,16));
    const linear=x=>x<=10?x/3294.6:((x/255+.055)/1.055)**2.4;
    while(rgb.reduce((v,x,i)=>v+linear(x)*[.2126,.7152,.0722][i],0)>.18)
      rgb.forEach((x,i)=>rgb[i]=Math.floor(x*.9));
    return 'rgb('+rgb.join(',')+')';
  }

  // Meetings carry the opponent on the parent fixture. A recent result also
  // has shoot-out flags. Never infer a win from an undecided level score.
  function games(d,s,career){
    const rows=new Map(), saved=s.x3?.away||{};
    if(!career||!d.club)return [];
    function add(m,opp){
      if(!m||m.home!==false||m.penLoss||m.friendly||!d.season||!d.gameDate||m.date>d.gameDate||
         (d.clubJoined&&m.date<d.clubJoined))return;
      if(m.penWin!==true?m.res!=='W':!['D','W'].includes(m.res))return;
      const t={career,club:d.club,season:d.season,opp,date:m.date,gf:m.gf,ga:m.ga,penWin:!!m.penWin,color:colour(d.color)};
      if(valid(t))rows.set(id(t),t);
    }
    for(const f of Array.isArray(d.fixtures)?d.fixtures:[])
      if(f?.r==='W')add({date:f.d,home:f.h,res:f.r,gf:f.gf,ga:f.ga},f.o);
    for(const g of Array.isArray(d.next)?d.next:[])
      for(const m of Array.isArray(g?.meetings)?g.meetings:[])add(m,g.opp);
    for(const g of Array.isArray(d.recent)?d.recent:[])add(g,g?.opp);
    // A keepsake survives season rollover and the limited recent-results window.
    for(const [key,t] of Object.entries(saved)){
      if(t?.career===career && t.club===d.club && valid(t) && key===id(t))rows.set(key,t);
    }
    return [...rows.values()].sort((a,b)=>b.date.localeCompare(a.date));
  }

  // Called inside the shop's detached-copy transaction, including its revision check.
  function buy(s,d,career,expected,per){
    const t=games(d,s,career).find(g=>id(g)===id(expected)), cost=price*per;
    if(!t || JSON.stringify(t)!==JSON.stringify(expected) || s.x3?.away?.[id(t)] ||
       ![s.earned,s.spent,cost].every(n=>Number.isSafeInteger(n)&&n>=0) || !cost || s.earned-s.spent<cost)return false;
    const x=s.x3||(s.x3={}), book=x.away||(x.away={}), log=x.log||(x.log=[]);
    if(Array.isArray(book)||typeof book!=='object'||!Array.isArray(log))return false;
    book[id(t)]=t;
    log.unshift({k:'away',at:Date.now(),pr:cost,nm:'원정 승리 기념표 · '+t.opp+' · '+t.date});
    if(log.length>40)log.length=40;
    s.spent+=cost;
    return true;
  }
  function ticket(t){
    const club=esc(t.club), opp=esc(t.opp), day=t.date.replaceAll('-','.');
    return '<div class="aw-pass" style="--aw-club:'+colour(t.color)+';--aw-band:'+band(t.color)+'">'+
      '<div class="aw-main"><div class="aw-band"><b>'+club+'</b><span>AWAY</span></div>'+
      '<div class="aw-ground"><div><span>'+esc(t.season)+'</span><strong>'+opp+' 원정</strong></div>'+
      '<svg aria-hidden="true" viewBox="0 0 80 78" width="80" height="78">'+
      '<path fill="var(--aw-club)" stroke="#fff5da" stroke-width="1.4" d="M28 4Q40 16 52 4L70 11 78 32 63 38 60 31V74H20V31L17 38 2 32 10 11Z"/>'+
      '<path d="M26 6V73M33 10V73M47 10V73M54 6V73" stroke="#fff5da" stroke-width="3" opacity=".32"/>'+
      '<path d="M28 5Q40 20 52 5M4 29L17 34M63 34L76 29" fill="none" stroke="#fff5da" stroke-width="2"/></svg></div>'+
      '<div class="aw-copy"><div class="aw-score"><div><b>'+club+'</b><div>우리 팀 먼저</div></div>'+
      '<strong>'+t.gf+' – '+t.ga+'</strong><b>'+opp+'</b></div>'+
      '<div class="aw-meta"><b>'+day+'　/　'+esc(t.season)+'</b><b>원정 승리 기념표</b></div></div></div>'+
      '<div class="aw-stub"><span>AWAY WIN</span><b>'+(t.penWin?'승부차기 승':'승리')+'</b>'+
      '<div><strong>'+day.slice(5)+'</strong>'+day.slice(0,4)+'</div><span>'+club+'</span></div></div>';
  }
  function view(d,s,career,v,blocked){
    const list=games(d,s,career), own=t=>!!s.x3?.away?.[id(t)];
    const t=list.find(g=>id(g)===v.awayId)||list[0], held=t&&own(t);
    const look=held&&v.awayLook, cash=v.wallet, short=price-cash;
    const button=(op,label,attrs='')=>'<button type="button" data-do="away-'+op+'" '+attrs+'>'+label+'</button>';
    const label=g=>esc(g.opp)+' 원정';
    let picker='';
    if(list.length>3 || new Set(list.map(g=>g.opp)).size!==list.length)
      picker='<select aria-label="원정 경기 선택" data-do="away-pick">'+list.map(g=>'<option value="'+esc(id(g))+'"'+(g===t?' selected':'')+'>'+g.date+' · '+label(g)+(own(g)?' · 보유':'')+'</option>').join('')+'</select>';
    else picker=list.map(g=>button('pick',label(g)+(own(g)?' · 보유':''),'data-val="'+esc(id(g))+'" aria-pressed="'+(t===g)+'"')).join('');
    const head='<div class="aw-head"><div><b>라운지　/　Y코인 상점　/　구단 기념물</b><h2>'+
      (look?label(t):'원정 승리를 한 장에 담아요')+'</h2></div>'+button(look?'list':'home',look?'목록으로':'상점 홈')+'</div>';
    const row=(k,x)=>'<div class="aw-row"><span>'+k+'</span><b>'+x+'</b></div>';
    const info=held?'이미 만든 기념표예요. 다시 볼 때는 무료예요.':blocked?'지금은 미리 보기만 할 수 있어요.':
      short>0?'기념표를 만들려면 '+fmt(short)+'가 더 필요해요.':'같은 경기는 한 번만 만들어요. 다시 꺼내 볼 때는 무료예요.';
    const body=!t?'<p>아직 기록된 원정 승리가 없어요. 원정에서 이기면 여기서 기념표를 만들 수 있어요.</p>':
      look?ticket(t):'<div class="aw-grid"><div><div class="aw-choose"><h3><i>01</i>기념표 미리 보기</h3><div>'+picker+'</div></div>'+ticket(t)+'</div>'+
      '<div class="aw-bill"><h3><i>02</i>표 한 장 만들기</h3>'+row('선택한 경기',label(t))+row('보유 코인',fmt(cash))+
      row('제작비',held?'보유 중':fmt(price))+row('제작 뒤',held?fmt(cash):short>0?'잔액 부족':fmt(cash-price))+
      '<p>'+info+'</p></div></div><div class="aw-foot"><span>'+(held?'기념표를 간직하고 있어요.':'이번 시즌 원정에서 이긴 경기를 골라 보세요.')+'</span>'+
      (held?button('look','다시 보기'):button('make',fmt(price)+'로 만들기','data-val="'+esc(id(t))+'"'+(blocked||short>0?' disabled':'')))+'</div>';
    return '<section class="away-book'+(look?' aw-look':'')+'">'+head+body+'</section>';
  }
  function load(){
    Y.esCss('awayTicketCss','v6-awayticket.css');
    try{if(localStorage.getItem('yagobi.art')!=='off')Y.esCss('mga-home2','v6-art-home2.css');}catch(_){}
  }
  Y.mods.awayticket={load,view,games,id,buy,price};
})();
