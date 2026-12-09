/* Club editions of the home screen, using the squad and scouting models unchanged. */
(function () {
  'use strict';
  const Y=window.YG, e=Y.esc;
  const btn=(text,attr,value)=>'<button type="button" '+attr+'="'+e(value)+'">'+e(text)+'</button>';
  function pitch(d,hero) {
    const lineup=(d.lineup||[]).filter(x=>x && x.name).slice(0,11);
    if(!lineup.length)return '';
    const rows=Y.xiLayout(lineup,x=>x);
    const numbers=new Map((d.squad||[]).map(player=>[player.name,player.number]));
    const markers=rows.map((row,i)=>row.map(slot=>{
      const name=slot.it.name, number=numbers.get(name), label=Number(number)>0?String(number):'•';
      const top=(i+.5)*100/rows.length;
      return '<button type="button" data-yc-player="'+e(name)+'" aria-label="'+e(name+' 선수 상세')+'" title="'+e(name)+'" style="left:'+slot.x+'%;top:'+top+'%"'+(hero===name?' class="star"':'')+'><span>'+e(label)+'</span></button>';
    }).join('')).join('');
    return '<figure class="yp-pitch"><figcaption><b>선발 배치</b><span>'+e(d.formation||'')+'</span></figcaption><div class="yp-grass">'+markers+'</div></figure>';
  }
  function ground(preview) {
    const asset=Y.mods.clubground;
    if (!asset) Y.loadMod('clubground',function () {
      const image=document.querySelector('#view-now .yp-ground');
      if (image && Y.mods.clubground) image.src=Y.mods.clubground.source(false);
    });
    return '<img class="yp-ground" alt=""'+(asset?' src="'+e(asset.source(preview))+'"':'')+'>';
  }
  function plusHome(d,p,start,ai,preview) {
    const next=(d.next||[])[0], last=(d.recent||[])[0], squad=d.squad||[], status=d.status||{};
    const score=last && last.gf!=null && last.ga!=null ?last.gf+' – '+last.ga:'결과 대기';
    const date=next ? [next.date,next.home?'홈':'원정',next.comp].filter(Boolean).join(' · '):'예정된 경기가 없어요.';
    const headline=p.title || (next && next.opp) || '다음 경기 대기';
    const note=p.title && next ? d.club+' vs '+next.opp : d.club;
    const sheet=pitch(d,p.hero);
    return start+'<div class="yp-grid"><article class="yp-match">'+ground(preview)+'<div><small>다음 경기</small><p class="yp-club">'+e(note)+'</p><h2>'+e(headline)+'</h2><p>'+e(date)+'</p><div class="yp-actions">'+btn('일정 · 리포트','data-yc-go','matches')+ai+'</div></div></article>'
      + (sheet || '<div class="yp-pitch"><b>선발 배치</b><p>선발 정보가 들어오면 여기에 표시돼요.</p></div>')
      + '</div><div class="yp-facts">'+[
        ['리그 순위',status.position?status.position+'위':'집계 전','predict'],
        ['부상 선수',squad.length?squad.filter(player=>player.injured).length+'명':'집계 전','squad'],
        ['지난 경기',score,'matches']
      ].map(([label,value,view])=>'<button type="button" data-yc-go="'+view+'"><span>'+e(label)+'</span><strong>'+e(value)+'</strong></button>').join('')+'</div></section>';
  }
  function front(d,id,theme,preview) {
    const p=theme || Y.clubLook() || {}, color=/^#[0-9a-f]{6}$/i.test(p.primary)?p.primary:d.color;
    const material=['steel','archive'].includes(p.material)?p.material:'oak';
    const motif=['stripe','band','hoops'].includes(p.pattern)?p.pattern:'solid';
    let priority='';
    if(p.focus){
      const st=d.status||{}, game=(d.next||[])[0];
      let name='다음 상대', value=game && game.opp || '일정 대기', dest='matches';
      if(p.focus==='depth'){const row=(d.squad||[]).length && Y.dkCheck(d).worst;name='먼저 점검할 자리';value=row?(Y.DK_KO[row.k]||row.k):'선수단 대기';dest='nsp';}
      if(p.focus==='race'){name='리그 순위';value=st.position?st.position+'위':'집계 전';dest='predict';}
      if(p.focus==='youth'){name='U21 선수';value=(d.squad||[]).filter(x=>x.age>0 && x.age<=21).length+'명';dest='youth';}
      priority='<div class="yc-priority">'+btn(name+' · '+value+' ↗','data-yc-go',dest)+(p.hero&&(d.squad||[]).some(x=>x.name===p.hero)?btn('주인공 · '+p.hero+' ↗','data-yc-player',p.hero):'')+'</div>';
    }
    const start='<section class="ycfront yc-'+material+' yc-'+motif+'" style="--thread:'+(/^#[0-9a-f]{6}$/i.test(color)?color:'#75313a')+'"><header><span>'+e(d.club)+'</span><span>'+e([d.season,d.division].filter(Boolean).join(' / '))+'</span></header>'+priority;
    const ai=Y.aiOn(d)&&!preview ?btn('AI 구단 스킨 ↗','data-yc-studio','1'):'';
    const hero=(d.squad || []).find(x=>x.name===p.hero) || (d.squad||[]).filter(x=>x.minutes).slice().sort((a,b)=>b.minutes-a.minutes)[0];
    if(id==='gpt-plus')return plusHome(d,p,start,ai,preview);
    if(id==='gpt-fanzine'){
      const recent=(d.recent||[])[0], next=(d.next||[])[0];
      const score=recent && recent.gf!=null && recent.ga!=null ? recent.gf+' – '+recent.ga:'';
      const headline=recent?'결과 대기':'시즌의 첫 장';
      return start+'<div class="yf-mast"><small>MATCHDAY EDITION</small><h2>'+e(p.title||'Sunday Football')+'</h2>'+ai+'</div><div class="yf-grid"><article><div class="yf-photo"></div><div class="yf-caption"><small>지난 경기</small><h3>'+e(score || headline)+'</h3><b>'+e(recent ? d.club+' vs '+recent.opp : d.club)+'</b></div></article><aside><small>다음 경기</small><h3>'+e(next && next.opp || '일정 대기')+'</h3><p>'+e(next?[next.date,next.home?'홈':'원정',next.comp].filter(Boolean).join(' · '):'')+'</p>'+btn('일정 · 리포트 ↗','data-yc-go','matches')+'<hr><small>이번 호의 선수</small><h4>'+e(hero?hero.name:'선수단 대기')+'</h4>'+(hero?btn('선수 기록 보기 ↗','data-yc-player',hero.name):'')+'</aside></div></section>';
    }
    const has=(d.squad||[]).length, depth=has ? Y.dkCheck(d) : {rows:[]};
    const rows=depth.rows.slice().sort((a,b)=>a.score-b.score).slice(0,3);
    function staff(players) {
      return players.length?players.map(player=>btn(player.name,'data-yc-player',player.name)).join(' '):'빈자리';
    }
    return start+'<div class="yd-cover"><div><small>RECRUITMENT DEPARTMENT</small><h2>'+e(p.title||'영입 회의 테이블')+'</h2><p>'+e(d.formation||'현재 포메이션')+' · 포지션별 보강 순서</p></div>'+ai+'</div><div class="yd-cards">'+rows.map((r,i)=>'<article><small>'+e(['1순위','2순위','3순위'][i])+' · '+e(r.k)+'</small><strong>'+e(Y.DK_KO[r.k]||r.k)+'</strong><p>'+e(r.why.join(' · ')||'뎁스 안정')+'</p><dl><dt>주전</dt><dd>'+staff(r.st)+'</dd><dt>후보</dt><dd>'+staff(r.bk.slice(0,2))+'</dd></dl></article>').join('')+(rows.length?'':'<p>선수단이 들어오면 보강할 자리가 표시돼요.</p>')+'</div><footer>'+btn('영입 후보 비교 ↗','data-yc-go','compare')+btn('다음 시즌 준비 ↗','data-yc-go','nsp')+(hero?btn(hero.name+' · 선수 상세','data-yc-player',hero.name):'')+'</footer></section>';
  }
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('.ycfront button'); if(!b)return;
    if(b.dataset.ycStudio){Y.loadMod('clubstudio',()=>Y.mods.clubstudio.open());return;}
    if(b.dataset.ycPlayer){Y.openPlayer(b.dataset.ycPlayer);return;}
    if(b.dataset.ycGo==='compare'){Y.navGo('scout@cmp');}
    else if(b.dataset.ycGo)Y.navGo(b.dataset.ycGo);
  });
  Y.mods.clubdesk={front};
})();
