// Preserve the order the user actually saw, including tied rows and table filters.
(function (Y) {
  'use strict';
  const key=p=>JSON.stringify([String(p.id??''),p.name]);
  function available(order,squad){
    const by=new Map();
    for(const p of squad){
      const k=key(p);
      by.set(k,by.has(k)?null:p);
    }
    return order.map(k=>by.get(k)).filter(Boolean);
  }
  function legacy(row,col){
    const table=row.closest('table'), head=table.tHead.rows[0].cells;
    const order=Array.from(row.parentNode.querySelectorAll('tr[data-pid]'),r=>key({name:r.dataset.pid,id:r.dataset.puid}));
    const sort=table.querySelector('th.sorted');
    return {order,title:sort?sort.textContent.trim()+(sort.classList.contains('asc')?' 오름차순':' 내림차순'):'현재 명단',
      tab:head[col]?.dataset.k==='contract'?1:0};
  }
  function mount(sp,p,close){
    const d=Y.state.data, w=sp.walk, esc=x=>Y.esc(String(x??'—'));
    if(w.row)Object.assign(w,legacy(w.row,w.col),{row:null});
    if(w.season===undefined)w.season=d.season;
    const list=available(w.order,d.squad),i=list.indexOf(p);
    if(i<0||w.season!==d.season){return Y.openPlayer({name:sp.name,id:sp.id,owner:sp.owner});}
    const drawer=document.getElementById('drawer'), card=document.getElementById('drawerCard');
    const control=(k,label,attr='')=>'<button type="button" data-rw="'+k+'" '+attr+'>'+esc(label)+'</button>';
    function neighbor(step){
      const q=list[i+step],dir=step<0?'이전':'다음',label=q?q.name.split(/\s+/).pop():dir;
      return control(step,step<0?'‹　'+label:label+'　›',q?'title="'+esc(q.name)+'" aria-label="'+dir+' 선수 '+esc(q.name)+'"':'disabled');
    }
    const active=Y.activeContract(d,p);
    const n=(v,unit)=>v!=null&&v!==''?v+unit:'—';
    const stats=w.tab?
      [['계약 만료',p.loanedIn?'임대 중':active?active.replaceAll('-','.'):'확인 필요'],['주급',p.wageText],['시즌 중 합류',p.joinedMid?'예':'아니요']]:
      [['출전 시간',p.minutes>0?p.minutes.toLocaleString('ko-KR')+'분':p.apps?'집계 대기':'—'],['선발 출전',p.apps&&p.minutes===0?'집계 대기':n(p.starts,'경기')],['평점',p.apps&&p.rating>0&&p.rating<=10?(+p.rating).toFixed(2):'—']];
    const html=`<div class="rw-head"><span>팀　/　명단　/　${esc(w.title)}</span><h2>선수 창</h2>${control('close','×','id="drawerClose" aria-label="닫기"')}</div>
      <div class="rw-nav">${neighbor(-1)}<b>${i+1} / ${list.length}명</b>${neighbor(1)}</div>
      <div class="rw-person"><strong>${esc(p.number!=null?'#'+p.number:'—')}</strong><div>
        <span>${esc([p.pos,n(p.age,'세')].filter(Boolean).join('　·　'))}</span><h2>${esc(p.name)}</h2>${esc(d.club)}</div></div>
      <div class="rw-tabs">${['득점과 출전','계약과 주급'].map((name,j)=>control('t'+j,name,'aria-pressed="'+(w.tab===j)+'"')).join('')}</div>
      <section><h3>${w.tab?'계약 정보':'시즌 기록'}　<small>${esc(d.season)}</small></h3>
      ${w.tab?'':'<div class="rw-kpi">'+[['출전',n(p.apps,'경기')],['득점',n(p.goals,'골')],['도움',n(p.assists,'개')]].map(([t,v])=>'<span>'+t+'<strong>'+esc(v)+'</strong></span>').join('')+'</div>'}
      ${stats.map(([t,v])=>'<div class="rw-line"><span>'+t+'</span><b>'+esc(v)+'</b></div>').join('')}</section>
      <div class="rw-foot"><span>넘겨도 같은 항목을 봐요.</span>${control('full','선수 상세 보기 ↗')}</div>`;
    const prev=card.querySelector('.rw-sheet'), focus=prev?.contains(document.activeElement)?document.activeElement.dataset.rw:null;
    drawer.hidden=false;
    drawer.classList.remove('dp-wide');
    const box=prev||document.createElement('div');
    if(!prev){box.className='rw-sheet';card.replaceChildren(box);card.scrollTop=0}
    if(box._html!==html){box.innerHTML=html;box._html=html;Y.charts?.popup?.(drawer);
      const shirt=document.querySelector('#y5Desk .y5-shirt')?.cloneNode(true);
      if(shirt&&p.number!=null&&shirt.querySelector('text')){
        shirt.querySelector('text').textContent=p.number;
        shirt.style.setProperty('--yd-club',/^#[0-9a-f]{6}$/i.test(d.color)?d.color:'#962b25');
        box.querySelector('.rw-person strong').replaceWith(shirt);
      }
    }
    box.onclick=e=>{
      const k=e.target.closest('[data-rw]')?.dataset.rw;
      if(!k||sp!==Y.state.player)return;
      if(k==='close')return close();
      const full=k==='full', idx=k==='1'||k==='-1'?i+Number(k):i;
      if(k==='t0'||k==='t1')w.tab=Number(k[1]);
      const q=list[idx];
      if(q)Y.openPlayer({name:q.name,id:q.id,owner:sp.owner,walk:full?null:w});
    };
    const target=focus&&box.querySelector('[data-rw="'+focus+'"]:enabled');
    if(target||!prev||focus) (target||box.querySelector('#drawerClose')).focus({preventScroll:true});
  }
  Y.mods.rosterwalk={mount,key,available,legacy};
  if(typeof document==='undefined')return;
  const style=document.createElement('style');
  style.textContent=`
  #drawer:has(.rw-sheet){backdrop-filter:none;background:linear-gradient(90deg,#08101633,#08101691)}
  #drawer #drawerCard:has(.rw-sheet){width:min(95vw,clamp(450px,34vw,640px));height:fit-content;max-height:calc(100% - 38px);align-self:center;margin-right:2vw;padding:0;border:1px solid var(--i-edge,var(--line));border-radius:var(--y5-radius,4px)}
  #drawerCard .rw-sheet{--rw:var(--i-gold,#f3c474);display:grid;gap:1em;padding:1.3em;color:var(--ink);font-size:clamp(14px,.87vw,18px);border-top:2px solid var(--rw);font-variant-numeric:tabular-nums}
  [data-uiskin=split-time] #drawerCard .rw-sheet{--rw:#91ddff}
  [data-theme=light] #drawerCard .rw-sheet{--rw:#653d04}
  #drawerCard .rw-sheet :is(h2,h3){font-size:1.42em;font-weight:800;line-height:1.4;font-family:var(--i-serif,sans-serif);margin:0;color:var(--ink);overflow-wrap:anywhere}
  #drawerCard .rw-sheet h3{font-size:1.15em}
  #drawerCard .rw-sheet :is(small,span){color:var(--muted);font-size:max(13px,.93em)}
  #drawerCard .rw-head{position:relative;border-bottom:1px solid var(--line);padding:0 44px .8em 0}
  #drawerCard .rw-head span,#drawerCard .rw-sheet strong{color:var(--rw);font-weight:750}
  #drawerCard .rw-sheet button{font:inherit;font-size:max(13px,.93em);font-weight:700;min-width:0;min-height:36px;padding:.5em .7em;background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:var(--y5-radius,4px);text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
  #drawerCard .rw-sheet button:is(:hover,:focus-visible,[aria-pressed=true]):enabled{border-color:var(--rw);color:var(--rw)}
  #drawerCard .rw-nav button:last-child:enabled{background:var(--rw);color:var(--bg);border-color:var(--rw)}
  #drawerCard .rw-sheet button:disabled{cursor:default;background:var(--bg);color:var(--muted)}
  #drawerCard .rw-sheet #drawerClose{position:absolute;inset:0 0 auto auto;font:20px Arial;padding:0;width:36px}
  .rw-nav,.rw-tabs,.rw-kpi{display:grid;align-items:center;gap:.8em;grid-template-columns:1fr auto 1fr}
  .rw-tabs{grid-template-columns:1fr 1fr}
  .rw-kpi{grid-template-columns:repeat(3,1fr);margin:1em 0}
  .rw-kpi strong{font-size:1.42em;display:block;margin-top:.3em}
  .rw-person,.rw-sheet section{padding:1.14em;border:1px solid var(--line);background:var(--panel)}
  #drawerCard .rw-person{display:flex;gap:1.2em;align-items:center;min-height:8em;background:var(--i-land,var(--panel));border-color:var(--i-edge,var(--line))}
  .rw-person .y5-shirt{width:5.9em;flex:none;color:#ffe5af}
  .rw-person strong{font-size:2.2em}
  .rw-foot,.rw-line{display:flex;align-items:center;justify-content:space-between;gap:.6em}
  .rw-line{border-top:1px solid var(--line);padding:.79em 0}
  .rw-line:last-child{padding-bottom:0}
  @media(max-height:785px){#drawerCard .rw-sheet{gap:.72em;padding:1em}.rw-line{padding:.55em 0}.rw-kpi{margin:.65em 0}}
  `;
  document.head.appendChild(style);
})(window.YG);
