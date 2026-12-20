/* Display existing opinions separately. No score is computed here. */
(function(Y){
  'use strict';
  if(!Y||Y.mods.slwatch)return;
  const active=d=>!Y.state.noClub&&!d?.unemployed&&!d?.jobless&&d===Y.state.data&&Y.state.view==='scout'&&Y.state.scTab==='evidence'&&
    !Y.matchOn?.()&&!document.body.classList.contains('hts-on')&&!d.liveMatch?.scores?.some?.(x=>x?.mine&&x.live&&!x.done)&&
    !(d.liveMatch?.match&&!d.liveMatch.match.done&&d.liveMatch.match.period!=='FullTime'&&(d.liveMatch.match.live!==false||d.liveMatch.match.period||d.liveMatch.match.minute));
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const ko={Acceleration:'가속력',AerialReach:'공중 장악력',Aggression:'적극성',Agility:'민첩성',Anticipation:'예측력',Balance:'균형 감각',Bravery:'대담성',CommandOfArea:'페널티 지역 장악력',Communication:'의사소통',Composure:'침착성',Concentration:'집중력',Crossing:'크로스',Decisions:'판단력',Dribbling:'드리블',Finishing:'골 결정력',FirstTouch:'퍼스트 터치',Flair:'개인기',Handling:'볼 핸들링',Heading:'헤더',JumpingReach:'점프 거리',Kicking:'골킥',LongShots:'중거리 슛',Marking:'일대일 마크',Movement:'공격 위치 선정',OneOnOnes:'일대일 방어',Pace:'주력',Passing:'패스',Positioning:'수비 위치 선정',Reflexes:'반사 신경',RushingOut:'돌진',Stamina:'지구력',Strength:'몸싸움',Tackling:'태클',Teamwork:'팀워크',Technique:'기술',Throwing:'공 던지기',Vision:'시야',WorkRate:'활동량'};
  function css(){
    if(document.getElementById('slwatch-css'))return;
    const s=document.createElement('style');s.id='slwatch-css';s.textContent=`
      .yev .slopin,.yev .slwatch{font-size:max(14px,.93rem);line-height:1.55;overflow-wrap:anywhere;color:var(--yg-ink,inherit)}
      .yev .slopin{display:flex;gap:4px 16px;flex-wrap:wrap;align-items:baseline;padding:5px 10px;margin:4px 0;background:color-mix(in srgb,currentColor 4%,transparent);border-radius:7px}
      .yev .slopin b{background:color-mix(in srgb,#2eaa8e 17%,transparent);padding:1px 8px;border-radius:5px}
      .yev .slopin b.diff{background:color-mix(in srgb,#e29c33 19%,transparent)}
      .yev .slwatch p,.yev .slwatch span,.yev .slopin span,.yev .slopin b{font-size:inherit;white-space:normal}
      .yev .slwatch p{margin:6px 0}
      .yev .slwatch-row{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:6px 12px;align-items:center;border-top:1px solid var(--line);padding:9px 0}
      .yev .slwatch-row i{display:block;width:100%;height:6px;background:color-mix(in srgb,currentColor 9%,transparent);border-radius:6px}
      .yev .slwatch-row i:before{content:'';display:block;width:var(--sw);height:6px;border-radius:6px;background:#268e85}
      .yev .slwatch-row span:last-child i:before{background:#748aca}
      @media(max-width:650px){.yev .slwatch-row{grid-template-columns:1fr 1fr}.yev .slwatch-row b{grid-column:1/-1}}`;
    document.head.appendChild(s);
  }
  const cache=new WeakMap();
  function index(rows){
    if(!rows)return null;
    if(cache.has(rows))return cache.get(rows);
    const map=new Map();
    rows.forEach((r,i)=>{
      const key=r?.pl?.key;
      if(!/^i[1-9]\d*$/.test(key))return;
      map.set(key,map.has(key)?null:{place:i+1,n:rows.length,total:r.ev?.total,under:!!r.ev?.under,value:r.dv?.n,club:r.pl.club||r.pl.raw?.club});
    });
    cache.set(rows,map);
    return map;
  }
  function compare(d,k,r){
    if(!active(d))return '';
    css();
    const saved=Y.state.slRanks?.get(d);
    const read=type=>{
      const row=index(saved?.[k+type])?.get(r.key);
      return row&&(!row.club||!r.club||row.club===r.club)?row:null;
    };
    const rec=read('now'),value=read('value');
    const ok=Number.isFinite(rec?.total);
    const other=ok?'비서 추천 '+rec.place+'위 · '+Number(rec.total.toFixed(1))+'점':'비서 추천 미확인';
    const deal=value?.value?'가성비 '+value.value+'위':'가성비 미확인';
    const positive=ok&&rec.place<=5;
    const tag=positive&&r.status==='green'?'<b>둘 다 추천</b>':
      ok&&(positive&&r.status==='red'||!positive&&r.status==='green')?'<b class="diff">의견 갈림</b>':'';
    const under=rec?.under||value?.under?' · 저평가':'';
    const hint=!ok&&!value?'자료 부족 · 같은 자리의 추천이나 가성비 목록에서 확인한 값이 없어요.':other+' · '+deal+under;
    return '<div class="slopin"><span>공개 근거 · '+({green:'먼저 관찰',amber:'재검토',red:'조건 밖',gray:'정보 부족'})[r.status]+'</span><span>'+hint+'</span>'+tag+'</div>';
  }
  function contributions(a,roles){
    const items=new Map();
    for(let phase=0;phase<2;phase++){
      const role=roles[phase],w=new Map();
      for(const [names,weight] of [[role?.[3]||[],2],[role?.[4]||[],1]])for(const name of names)w.set(name,(w.get(name)||0)+weight);
      let observed=0;
      for(const [k,v] of w)if(a?.[k])observed+=v;
      if(!observed)continue;
      for(const [k,v] of w){
        const pair=a?.[k];
        if(!pair||pair[1]<=pair[0])continue;
        const entry=items.get(k)||{k,pair,delta:[null,null],core:0};
        if(v>=2)entry.core++;
        entry.delta[phase]=100*v*(pair[1]-pair[0])/(19*observed);
        items.set(k,entry);
      }
    }
    const sum=r=>(r.delta[0]||0)+(r.delta[1]||0);
    return [...items.values()].sort((a,b)=>Number(b.core===2)-Number(a.core===2)||sum(b)-sum(a)||a.k.localeCompare(b.k));
  }
  function watch(d,m,r){
    if(!active(d)||!r)return '';
    css();
    const list=contributions(r.visible,[m.roles[m.I],m.roles[m.O]]).slice(0,3);
    const pair=x=>x.delta.map((v,i)=>(i?'수비 ':'공격 ')+(v==null?'해당 없음':v.toFixed(2))).join(' · ');
    const label=x=>esc(ko[x.k]||x.k)+' '+x.pair.join('–')+(x.core===2?' · 공통 핵심':'');
    if(list.length && list.every(x=>pair(x)===pair(list[0]))){
      const prefix=['','','두 항목 모두 같은 폭 ','세 항목 모두 같은 폭 '][list.length];
      return '<div class="ye-box slwatch"><strong>다시 관찰할 항목 · '+esc(r.name)+'</strong><p>'+
        list.map(label).join(', ')+'</p><b>'+prefix+'('+pair(list[0])+')</b></div>';
    }
    const top=Math.max(.01,...list.flatMap(x=>x.delta));
    const content=list.map(x=>'<div class="slwatch-row"><b>'+label(x)+'</b>'+
      x.delta.map((v,i)=>'<span>'+(i?'수비':'공격')+' '+(v==null?'해당 없음':v.toFixed(2)+'점<i style="--sw:'+Math.min(100,100*v/top)+'%"></i>')+'</span>').join('')+'</div>').join('');
    return '<div class="ye-box slwatch"><strong>다시 관찰할 항목 · '+esc(r.name)+'</strong><p>'+
      (list.length?'범위가 한 값으로 확정될 때 줄어드는 역할 점수 폭이에요. 공개된 항목만 반영하고 두 역할의 공통 핵심부터 보여 드려요.':
      '자료 부족 · 두 역할에 공개된 범위가 없거나 이미 한 값으로 확인됐어요.')+'</p>'+content+'</div>';
  }
  Y.mods.slwatch={compare,watch,contributions};
})(window.YG);
