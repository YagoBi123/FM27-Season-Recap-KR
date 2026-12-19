/* Only the registered pre-match pitch uses squad injury flags. */
(function(Y) {
  'use strict';
  if(!Y?.mods || Y.mods.pitchcare) return;
  const esc=x=>Y.esc(String(x)), list=a=>Array.isArray(a)?a.filter(p=>p&&typeof p.name==='string'&&p.name.trim()):[];
  const id=p=>/^[1-9]\d*$/.test(p.id)&&Number.isSafeInteger(+p.id)?String(p.id):'';
  const pos=p=>typeof p.pos==='string'?Y.posName(p.pos.trim())||'':'';
  const shirt=p=>Number.isInteger(p.number)&&p.number>0?p.number:'–';
  const mins=p=>Number.isInteger(p.minutes)&&(p.minutes>0||p.minutes===0&&p.apps===0)?p.minutes:null;
  function unique(rows) {
    const index=new Map();
    for(const p of rows) if(id(p)) index.set(id(p),index.has(id(p))?null:p);
    return index;
  }
  function inspect(d) {
    const players=list(d?.squad), lineup=list(d?.lineup).slice(0,11);
    const squad=unique(players), slots=unique(lineup);
    const roster=players.filter(p=>!id(p)||squad.get(id(p))===p);
    // A name alone (even a unique one) cannot identify the player on a shirt.
    const exact=p=>slots.get(id(p))?.name===p.name&&squad.get(id(p))===p;
    const full=lineup.length===11&&slots.size===11&&[...slots.values()].every(p=>p&&squad.get(id(p))?.name===p.name);
    const injured=roster.filter(p=>p.injured===true).map(p=>({
      p, key:squad.get(id(p))===p?id(p):'', place:exact(p)?'in':full&&squad.get(id(p))===p?'out':'unknown'
    })).sort((a,b)=>Number(b.place==='in')-Number(a.place==='in'));
    const duplicateIds=[...squad.values()].filter(x=>!x).length;
    return {roster,injured,unknown:duplicateIds+roster.filter(p=>typeof p.injured!=='boolean').length};
  }
  const label={in:'배치 안',out:'배치 밖',unknown:'배치 미확인'};
  function check({injured,roster,unknown}) {
    if(!injured.length) return '<div><span>부상 표시</span><b>'+(unknown?'미확인 '+unknown+'명':!roster.length?'미확인':'없음')+'</b></div>';
    return '<div class="pc-list"><strong>부상 표시 '+injured.length+'명'+(unknown?' · 미확인 '+unknown+'명':'')+'</strong>'+
      injured.map(({p,key,place})=>{
        const who='<span class="pc-'+place+'">'+label[place]+'</span><b>'+shirt(p)+'　'+esc(p.name)+'</b><span>'+esc(pos(p)||'–')+'</span>';
        return key?'<button type="button" data-pc="'+key+'" title="'+esc(p.name)+' · 같은 위치 보기">'+who+' ›</button>':'<div>'+who+'</div>';
      }).join('')+'</div>';
  }
  function profile({p,place},roster) {
    const role=pos(p);
    const peers=role?roster.filter(q=>q!==p&&pos(q)===role)
      .sort((a,b)=>(mins(b)??-1)-(mins(a)??-1)):[];
    const row=q=>'<div><b title="'+esc(q.name)+'">'+esc(q.name)+'</b><span>'+
      (mins(q)==null?'미확인':mins(q).toLocaleString('ko-KR')+'분')+'</span><span>'+
      (q.injured===true?'<em>✚ 있음</em>':q.injured===false?'없음':'미확인')+'</span></div>';
    const info=peers.length?'<div class="pc-rows"><div><span>선수</span><span>출전 시간</span><span>부상 표시</span></div>'+
        peers.map(row).join('')+'</div>':'<div>'+(role?'명단에 같은 위치의 다른 선수가 없어요.':'명단에서 위치를 확인할 수 없어요.')+'</div>';
    return '<section class="y5-panel ym-panel ym-field pc-panel"><header><h3>명단에서 같은 위치 보기</h3>'+
      '<button type="button" data-pc="back">← 배치로 돌아가기</button></header><div class="pc-body">'+
      '<div class="pc-who"><div class="pc-shirt" aria-hidden="true">'+shirt(p)+'</div><div>'+
      '<button type="button" data-pid="'+esc(p.name)+'" data-puid="'+id(p)+'">'+esc(p.name)+' ↗</button>'+
      '<div><em>✚ 부상 표시</em>　'+esc(role||'위치 미확인')+(p.age>0?' · '+esc(p.age)+'세':'')+'</div>'+
      '최근 등록 '+label[place]+' · 선발 미확정</div></div>'+info+
      '<div class="pc-note">부상 표시가 없어도 출전 가능 여부는 따로 확인해 주세요.</div></div></section>';
  }
  function view({d},root) {
    Y.esCss('pcStyle','v6-pitchcare.css');
    const data=inspect(d), byId=new Map(data.injured.filter(x=>x.key).map(x=>[x.key,x]));
    const owner=JSON.stringify([d?.career,d?.careerRaw,d?.club,d?.season,d?.gameDate,!!d?.archive]);
    if(root.pcOwner!==owner||!byId.has(root.pcKey)) root.pcKey='';
    root.pcOwner=owner;
    const pin=p=>p&&byId.get(id(p))?.place==='in'&&byId.get(id(p)).p.name===p.name?'data-pc="'+id(p)+'" aria-label="'+esc(p.name)+' · 부상 표시 · 같은 위치 보기"':'';
    return {pin,check:check(data),detail:root.pcKey?profile(byId.get(root.pcKey),data.roster):''};
  }
  function pick(root,button,repaint) {
    const back=button.dataset.pc==='back', key=back?root.pcKey:button.dataset.pc;
    root.pcKey=back?'':key;
    repaint();
    root.querySelector('[data-pc="'+(back?key:'back')+'"]')?.focus({preventScroll:true});
    if(!back) root.querySelector('.pc-panel')?.scrollIntoView({block:'nearest'});
  }
  Y.mods.pitchcare={inspect,view,pick};
})(window.YG);
