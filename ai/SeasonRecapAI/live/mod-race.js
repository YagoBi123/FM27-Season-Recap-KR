/* 결산의 순위와 대회. Only an explicit play advances the round. No polling or network. */
(function () {
  'use strict';
  const Y=window.YG;
  if(!Y || Y.mods.race)return;
  const esc=Y.esc, date=s=>String(s||'').slice(0,10), clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const key=S=>JSON.stringify([S.careerRaw||S.career,S.career,S.club,S.division,S.season,date(S.gameDate),
    (S.table||[]).reduce((sum,t)=>sum+(t?.played||0),0)]);
  const zone=z=>({champion:'우승',up:'승격',promotion:'승격',playoff:'플레이오프',down:'강등',relegation:'강등',safe:'잔류'})[z]||'';
  const alone='우리 팀 순위만으로는 레이스를 재생할 수 없어요. 리그 전체 기록이 필요해요. 이번 시즌이라면 위쪽 ‘모양 바꾸기’에서 데이터 그래픽으로 한 번 열어 주세요.';
  function model(S,T,F) {
    const us=T.find(t=>t.mine || t.team===S.club);
    if(!us || T.length<2 || !F?.all || !F.cum || !Number.isInteger(F.n) || F.n<2)return {reason:alone};
    const n=F.n, frames=[], error={reason:'순위표와 라운드별 기록이 맞지 않아 재생할 수 없어요.'};
    if(n!==us.played || T.some((t,i)=>t.pos!==i+1 || !t.team || F.all[t.pos]?.length!==n || F.cum[t.pos]?.length!==n))return error;
    for(let i=0;i<n;i++){
      const rows=new Array(T.length), prev=Math.max(0,i-5);
      for(const t of T){
        const r=F.all[t.pos][i], p=F.cum[t.pos][i];
        if(!Number.isInteger(r)||r<1||r>T.length||rows[r-1]||!Number.isFinite(p))return error;
        rows[r-1]={rank:r,id:t.pos,team:t.team,us:t===us,pts:p,move:F.all[t.pos][prev]-r};
      }
      const max=Math.max(1,...rows.map(t=>t.pts));
      frames.push({rows,max,rank:F.all[us.pos][i],pts:F.cum[us.pos][i]});
    }
    if(T.some(t=>F.all[t.pos][n-1]!==t.pos || t.points!=null && +t.points!==F.cum[t.pos][n-1]))return error;
    return {n,frames,T,club:S.club,season:S.season,division:S.division||'',size:Math.min(10,T.length)};
  }
  let memo;
  function fromReview(S) {
    const d=Y.state.data, T=(S.table||[]).filter(t=>t?.pos>0).sort((a,b)=>a.pos-b.pos);
    const me=T.find(t=>t.mine||t.team===S.club);
    if(!me||!d||(!S._rvArchived&&(S.club!==d.club||S.season!==d.season))||
      (S.careerRaw&&d.careerRaw&&S.careerRaw!==d.careerRaw)||date(S.gameDate)>date(d.gameDate)||
      parseInt(S.season,10)>parseInt(d.season,10))return {reason:'이 시즌의 전체 순위표가 없어요.'};
    const k=key(S),cached=Y.seasonFlow,lab=Y.state.labLeagueDay;
    const shared=cached?.key===k&&cached.teams?.length===T.length&&T.every((t,i)=>cached.teams[i]===t.team)?cached.f:null;
    const teams=S._rvArchived?null:Y.seasonTeams?.key===k?Y.seasonTeams.teams:lab?.key===k?lab.teams:null;
    const fingerprint=JSON.stringify([k,T.map(t=>[t.team,t.points,t.zone,t.played]),!!S._rvArchived]);
    if(memo?.fingerprint===fingerprint && memo.shared===shared && memo.teams===teams)return memo.value;
    // Flow can use the existing table cache or decode the archived graph. Never call its read() method.
    const kit=Y.mods.seasondata({state:Y.state,final:()=>false});
    // A partially decoded team list must never drop the whole chapter or treat a missing score as zero.
    const usable=teams==null || Array.isArray(teams)&&teams.length===T.length&&teams.every(t=>{
      if(!Array.isArray(t)||!Array.isArray(t[3]))return false;
      const row=(t[1]!=null&&T.find(r=>r.logo===t[1])) || T.find(r=>r.team===t[0]) || (t[2]&&me);
      return row && (row.played==null||row.played===t[3].length) &&
        t[3].every(g=>Array.isArray(g)&&g.length>=4&&Number.isInteger(g[0])&&g[0]>0&&
          Number.isInteger(g[2])&&g[2]>=0&&Number.isInteger(g[3])&&g[3]>=0);
    });
    const F=usable&&shared || kit.flow(S,me,T,{teams:usable?teams:null});
    const value=!usable&&!F?.all ? {reason:'리그 전체 기록에서 빠진 팀이나 점수가 있어 아직 재생할 수 없어요.'} : model(S,T,F);
    memo={fingerprint,shared:F?.all?F:null,teams,value};
    return value;
  }
  function view(m,i,follow) {
    const f=m.frames[i], n=m.size;
    const start=follow?clamp(f.rank-1-Math.floor(n/2),0,m.T.length-n):0;
    const list=f.rows.slice(start,start+n);
    if(!follow && f.rank>n)list[n-1]=f.rows[f.rank-1];
    return list.map((row,j)=>{
      const label=zone(m.T[row.rank-1].zone), next=zone(m.T[row.rank]?.zone);
      const cut=label!==next && (!!label || next==='강등');
      return {...row,slot:j,cut,zone:label || (next==='강등'?'잔류선':''),
        pin:j>0&&row.rank!==list[j-1].rank+1,scale:clamp(row.pts/f.max,0,1)};
    });
  }
  const css=`.race-none{flex:none;margin:8px auto 12px;padding:0 20px;font:600 clamp(14px,.85vw,19px)/1.5 "Malgun Gothic",sans-serif;text-align:center;word-break:keep-all}.race-box,.race-box *{box-sizing:border-box}.race-box{display:block;width:min(100%,1420px);margin:18px auto 24px;flex:none;border:1px solid var(--line);background:var(--panel);border-radius:12px;padding:24px clamp(14px,3vw,42px);color:var(--ink);text-align:left;font:15px/1.5 "Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;container-type:inline-size;--race-h:41px;--race-zone:94px;--race-d:98px}
.race-box .race-head,.race-box .race-actions,.race-box .race-kpi,.race-box .race-caps{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.race-head{justify-content:space-between;margin-bottom:16px}.race-head b{display:block;font-size:26px;font-weight:850;letter-spacing:-.04em}.race-box .race-info{font-size:14px;color:var(--muted);margin:4px 0}
.race-kpi{font-weight:700;font-size:16px}.race-kpi strong{color:var(--acc);font-size:26px}.race-kpi span{border-left:1px solid var(--line);padding:2px 0 2px 14px}
.race-caps{padding:10px 0;border-top:1px solid var(--line);color:var(--muted);font-size:13px;justify-content:space-between}
.race-track{position:relative;isolation:isolate;margin:0 0 12px;overflow:hidden}
.race-row{display:grid;grid-template-columns:var(--race-zone) 42px 1fr 62px var(--race-d);position:absolute;align-items:center;top:0;left:0;width:100%;height:var(--race-h);font-size:16px;gap:0;border-bottom:1px solid transparent}
.race-row[hidden]{display:none!important}.race-row.mine{z-index:2;font-weight:800}.race-row.mine .race-rank{color:var(--acc)}
.race-row.cut{border-bottom-color:color-mix(in srgb,var(--acc) 46%,transparent)}.race-row.pin{border-top:1px dashed var(--muted)}
.race-rank{font-weight:700;color:var(--muted);text-align:center}.race-pts{text-align:right;font-weight:750}
.race-band{min-width:0;position:relative;display:flex;height:calc(var(--race-h) - 8px);align-items:center;background:var(--soft);border-radius:4px;overflow:hidden}
.race-band i{position:absolute;inset:0;transform-origin:left center;background:color-mix(in srgb,var(--muted) 24%,var(--soft));border-radius:4px}
.race-row.mine .race-band i{background:color-mix(in srgb,var(--acc) 46%,var(--soft))}
.race-row.mine .race-band{box-shadow:inset 4px 0 var(--acc)}.race-band b{position:relative;padding:0 14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:680}
.race-row.mine .race-band b{font-weight:850}.race-zone,.race-diff{color:var(--muted);font-size:13px;font-weight:600}
.race-zone{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.race-diff{text-align:right}.race-diff.gain{color:var(--ok,#65bf96)}.race-diff.drop{color:var(--loss,#ed907f)}
.race-box .race-path{position:relative;overflow:hidden;background:var(--soft);height:72px;border-radius:7px;padding:12px;margin:12px 0 4px}
.race-path svg{display:block;width:100%;height:100%;overflow:visible}.race-path .race-pin{position:absolute;left:12px;right:12px;top:12px;bottom:12px;pointer-events:none}
.race-pin i{display:block;width:100%;height:100%}.race-pin i:before{content:'';display:block;width:11px;height:11px;border:2px solid var(--panel);border-radius:100%;background:var(--acc);transform:translate(-50%,-50%)}
.race-box .race-range{width:100%;margin:4px 0;accent-color:var(--acc);cursor:pointer;display:block;height:22px}
.race-box .race-actions{margin:16px 0 8px;gap:8px}.race-actions button{font:inherit;font-size:14px;font-weight:700;cursor:pointer;border-radius:6px;border:1px solid var(--line);background:var(--soft);color:var(--ink);padding:9px 15px;min-height:40px}
.race-actions button[data-race=play],.race-actions button[aria-pressed=true]{color:var(--ink);border-color:var(--acc);background:color-mix(in srgb,var(--acc) 20%,var(--panel))}
.race-actions button[data-race=save]{margin-left:auto}.race-actions button:disabled{opacity:.52;cursor:default}
.race-box .race-msg{font-size:13px;color:var(--muted);line-height:1.6;margin-top:10px}
.race-export .race-box{margin:0;width:100%}.race-export :is(.race-actions,.race-range,.race-msg){display:none}
@container(max-width:700px){.race-row{grid-template-columns:60px 32px 1fr 44px 66px;font-size:14px}.race-band b{padding:0 8px}.race-box .race-actions button{padding:7px 9px}.race-box .race-head{gap:4px}.race-kpi strong{font-size:20px}}
`;
  function html(m) {
    const paths=m.frames.map((f,i)=>[1000*i/(m.n-1),50*(f.rank-1)/(m.T.length-1)].map(k=>k.toFixed(2)).join(',')).join(' ');
    const button=(id,label)=>'<button type="button" data-race="'+id+'">'+label+'</button>';
    return '<div class="race-head"><div><b>순위 레이스</b><div class="race-info">'+esc([m.club,m.season,m.division].filter(Boolean).join(' · '))+'</div></div>'+
      '<div class="race-kpi"><strong></strong><span></span></div></div><div class="race-caps"><span>순위표 구간　　순위　　구단</span><span></span></div>'+
      '<div class="race-track" style="height:calc('+m.size+' * var(--race-h))" role="list">'+
      m.T.map(()=>'<div class="race-row" role="listitem" hidden><span class="race-zone"></span><span class="race-rank"></span><div class="race-band"><i></i><b></b></div><span class="race-pts"></span><span class="race-diff"></span></div>').join('')+
      '</div><div class="race-info">우리 팀 순위 · 1라운드부터 '+m.n+'라운드까지</div>'+
      '<div class="race-path"><svg viewBox="0 0 1000 50" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+paths+'" fill="none" stroke="var(--muted)" stroke-opacity=".55" stroke-width="2" vector-effect="non-scaling-stroke"/>'+
      '<polyline points="" fill="none" stroke="var(--acc)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><div class="race-pin"><i></i></div></div>'+
      '<input class="race-range" type="range" aria-label="라운드 이동" min="1" max="'+m.n+'" step="1" value="1">'+
      '<div class="race-actions">'+button('play','재생')+button('prev','이전 라운드')+button('next','다음 라운드')+button('speed','빠르게')+button('follow','우리 따라가기')+button('save','그림으로 저장')+'</div>'+
      '<div class="race-msg" role="status"></div>';
  }
  function snapshot(el,m,i,png) {
    const msg=el.querySelector('.race-msg'), host=document.createElement('div'), copy=el.cloneNode(true), cs=getComputedStyle(el);
    host.style.cssText='position:fixed;left:-20000px;top:0;width:1150px';
    const page=document.createElement('div');page.className='race-export';
    for(const key of ['--panel','--ink','--line','--soft','--ok','--loss','--muted','--acc'])copy.style.setProperty(key,cs.getPropertyValue(key));
    copy.querySelectorAll('[hidden],.race-actions,.race-range,.race-msg').forEach(e=>e.remove());
    page.append(copy);host.append(page);document.body.append(host);
    const done=blob=>{
      host.remove();
      if(!blob){msg.textContent='그림을 만들지 못했어요.';return;}
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download=('Yagobi_순위레이스_'+m.club+'_'+m.season+'_'+(i+1)+'R').replace(/[\\/:*?"<>|]/g,'-')+'.png';
      document.body.append(link);link.click();link.remove();URL.revokeObjectURL(link.href);
      msg.textContent=(i+1)+'라운드 그림을 만들었어요.';
    };
    try{png(page,done,1.5,css);}catch(_){done(null);}
  }
  function mount(el,S,png) {
    el._raceStop?.();
    const m=fromReview(S);
    if(!document.getElementById('race-css')){
      const style=document.createElement('style');style.id='race-css';style.textContent=css;document.head.appendChild(style);
    }
    if(m.reason){   // a note, not a card: the colour is the look's own (its menu), the app's is unreadable on light looks
      const nav=el.parentElement?.querySelector(':scope > nav .ch button:not([aria-current])');
      el.className='race-none';el.textContent='순위 레이스: '+m.reason;if(nav)el.style.color=getComputedStyle(nav).color;
      return;
    }
    el.className='race-box';el.innerHTML=html(m);
    const q=s=>el.querySelector(s), button=id=>q('[data-race="'+id+'"]'), range=q('.race-range'), marker=q('.race-pin i');
    const rows=[...el.querySelectorAll('.race-row')], path=q('.race-path polyline').getAttribute('points').split(' ');
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let i=0,fast=false,follow=false,playing=false,watch=null,visibility=null,abort=null;
    function buttons(){
      const reduce=motion.matches;
      button('play').textContent=reduce?'한 라운드씩':playing?'멈추기':i===m.n-1?'다시 재생':'재생';
      button('prev').disabled=i===0;button('next').disabled=i===m.n-1;
      button('follow').setAttribute('aria-pressed',String(follow));button('speed').setAttribute('aria-pressed',String(fast));
      button('speed').disabled=reduce;
      q('.race-msg').textContent=reduce?'동작 줄이기가 켜져 있어요. 한 번에 한 라운드씩 볼 수 있어요.':
        '우리 팀 경기일 기준이에요. '+(fast?'두 배속으로 약 20초':'처음부터 약 40초')+' 걸려요. 중간 순위는 승점, 골 차, 득점 순으로 다시 셌어요.';
    }
    function draw(){
      const f=m.frames[i],active=view(m,i,follow), shown=new Set(active.map(r=>r.id));
      q('.race-kpi strong').textContent=(i+1)+'라운드';
      q('.race-kpi span').textContent='우리 팀 '+f.rank+'위 · 승점 '+f.pts;
      q('.race-caps span:last-child').textContent='승점　　'+(i?Math.min(i,5)+'라운드 전과 비교':'순위 변화');
      rows.forEach((row,j)=>{row.hidden=!shown.has(j+1);});
      for(const r of active) {
        const row=rows[r.id-1];
        row.className='race-row'+(r.us?' mine':'')+(r.pin?' pin':'')+(r.cut?' cut':'');
        row.style.transform='translateY('+(r.slot*100)+'%)';
        row.setAttribute('aria-posinset',r.rank);row.setAttribute('aria-setsize',m.T.length);
        const [zone,rank,bar,pts,move]=row.children;
        zone.textContent=r.zone;rank.textContent=r.rank;
        bar.firstChild.style.transform='scaleX('+r.scale+')';bar.lastChild.textContent=r.team;bar.title=r.team;
        pts.textContent=r.pts;
        move.className='race-diff'+(r.move>0?' gain':r.move<0?' drop':'');
        move.textContent=!i?'첫 경기':r.move?(Math.abs(r.move)+'계단 '+(r.move>0?'위로':'아래로')):'그대로';
      }
      q('.race-path polyline:last-child').setAttribute('points',path.slice(0,i+1).join(' '));
      marker.style.transform='translate('+100*i/(m.n-1)+'%,'+100*(f.rank-1)/(m.T.length-1)+'%)';
      range.value=i+1;range.setAttribute('aria-valuetext',(i+1)+'라운드');
      buttons();
    }
    // The compositor ends each leg. Only a round change updates the DOM.
    let animations=[];
    function cancel(){for(const a of animations)a.cancel();animations=[];}
    function stop(){
      playing=false;cancel();watch?.disconnect();visibility?.disconnect();abort?.abort();
      watch=visibility=abort=null;
      if(el.isConnected)buttons();
    }
    function visible(){
      return el.isConnected&&!document.hidden && !el.closest('[hidden]') && el.getClientRects().length>0 &&
        getComputedStyle(el).visibility==='visible' && (!el.closest('#view-review')||Y.state.mode==='report'&&Y.state.rvPage==='table');
    }
    function advance(){
      if(!playing||!visible()||motion.matches||i===m.n-1){stop();return;}
      const moving=[marker,...rows.filter(r=>!r.hidden).flatMap(r=>[r,r.children[2].firstChild])];
      const prev=moving.map(n=>n.style.transform);
      i++;draw();
      const duration=40000/(m.n-1);
      moving.forEach((n,j)=>{
        if(n.closest('[hidden]'))return;
        animations.push(n.animate([{transform:prev[j]},{transform:n.style.transform,offset:.62},{transform:n.style.transform}],
          {duration,easing:'ease-in-out'}));
      });
      if(fast)for(const a of animations)a.playbackRate=2; const leg=animations[0];
      leg.onfinish=()=>{if(playing&&animations[0]===leg){cancel();advance();}};
    }
    function play(){
      if(!visible()||motion.matches)return;
      if(i===m.n-1){i=0;draw();}
      playing=true;abort=new AbortController();
      for(const [where,event] of [[document,'visibilitychange'],[window,'pagehide'],[window,'blur'],[motion,'change']])
        where.addEventListener(event,stop,{signal:abort.signal});
      watch=new MutationObserver(()=>{if(!visible())stop();});
      for(let node=el;node;node=node.parentElement)
        watch.observe(node,{childList:node!==el,attributes:true,attributeFilter:['hidden','class','style']});
      visibility=new IntersectionObserver(entries=>{if(entries.some(x=>!x.isIntersecting))stop();});
      visibility.observe(el);advance();
    }
    const jump=n=>{stop();i=clamp(n,0,m.n-1);draw();};
    range.oninput=()=>jump(+range.value-1);
    el._raceStop=stop;
    el.onclick=e=>{
      const id=e.target.closest('[data-race]')?.dataset.race;
      if(id==='play'){if(motion.matches)jump((i+1)%m.n);else if(playing)stop();else play();}
      if(id==='prev')jump(i-1);
      if(id==='next')jump(i+1);
      if(id==='follow'){follow=!follow;const resume=playing;stop();draw();if(resume&&i<m.n-1)play();}
      if(id==='speed'){fast=!fast;for(const a of animations)a.updatePlaybackRate(fast?2:1);buttons();}
      if(id==='save'){stop();snapshot(el,m,i,png);}
    };
    draw();
  }
  Y.mods.race={model,view,fromReview,mount,html};
})();
